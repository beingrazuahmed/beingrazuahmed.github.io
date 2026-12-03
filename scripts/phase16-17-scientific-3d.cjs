'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),m=require('../scientific-figures/density-surface/density-model.js');
const route='scientific-figures/density-surface/';
const tests=[[0,0],[1,1],[1,-1],[2,2],[2,-2]];
async function staticCheck(){
 assert.equal(m.rho,.65);
 assert.equal(m.value(0,0),m.peak);
 assert(m.value(1,1)>m.value(1,-1));assert(m.value(2,2)>m.value(2,-2));
 const text=await fs.readFile(route+'index.html','utf8');
 const values=[...text.matchAll(/<td>([0-9.]+)<\/td>/g)].map(x=>x[1]);
 assert.deepEqual(values,tests.map(([x,y])=>m.value(x,y).toFixed(5)));
 const contours=await fs.readFile(route+'contours.svg','utf8');
 for(const match of contours.matchAll(/data-density="([.0-9]+)" cx="240" cy="184" rx="([.0-9]+)" ry="([.0-9]+)"/g)){
  const d=45*Math.sqrt(-2*Math.log(Number(match[1])/m.peak));
  assert(Math.abs(Number(match[2])-d*Math.sqrt(1+m.rho))<.01);
  assert(Math.abs(Number(match[3])-d*Math.sqrt(1-m.rho))<.01);
 }
 assert.equal((contours.match(/<ellipse /g)||[]).length,4);
 const vertices=m.mesh();assert.equal(vertices.length,7200);assert(vertices.every(x=>Number.isFinite(x)&&x>=-1&&x<=1));
}
(async()=>{
 await staticCheck();if(process.env.PHASE1617_STATIC==='1')return;
 const engines=require('playwright'),engine=process.env.PHASE1617_ENGINE,profile=process.env.PHASE1617_PROFILE;
 const gpu=profile==='gpu',nojs=profile==='no-js',args=gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[];
 const b=await engines[engine].launch({args});
 try{
  const p=await b.newPage({viewport:{width:gpu?960:390,height:gpu?840:844},javaScriptEnabled:!nojs});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  const response=await p.goto('http://127.0.0.1:8765/'+route+(profile==='fallback'?'?mode=2d':''));assert.equal(response.status(),200);
  const table=p.getByRole('table',{name:'Selected density values'});assert.equal(await table.isVisible(),true);assert.equal(await table.getByRole('row').count(),6);
  const img=p.getByRole('img',{name:/Density contours elongated/});assert(await img.isVisible());
  assert(await img.evaluate(e=>e.complete&&e.getBoundingClientRect().width>0));
  assert((await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth))<=2);
  const panel=p.locator('#surface-panel');assert.equal(await panel.isVisible(),false);
  if(!gpu){
   assert.equal(await p.getByRole('button',{name:'Open 3D view'}).count(),0);
  }else{
   const open=p.getByRole('button',{name:'Open 3D view'});await open.focus();await p.keyboard.press('Enter');
   await panel.waitFor({state:'visible',timeout:10000});
   assert.equal(await p.locator('#density-canvas').getAttribute('data-angle'),'35');
   const rotate=p.getByRole('button',{name:'Rotate right'});await rotate.focus();await p.keyboard.press('Enter');
   assert.equal(await p.locator('#density-canvas').getAttribute('data-angle'),'50');
   await p.getByRole('button',{name:'Reset angle'}).click();assert.equal(await p.locator('#density-canvas').getAttribute('data-angle'),'35');
   await fs.mkdir('quality-artifacts',{recursive:true});
   await p.locator('#density-canvas').screenshot({path:'quality-artifacts/surface.png'});
   await p.locator('#density-canvas').dispatchEvent('webglcontextlost',{cancelable:true});
   assert.equal(await panel.isVisible(),false);assert(await table.isVisible());
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({engine,profile,visibleTable:true,gpuExercised:gpu}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
