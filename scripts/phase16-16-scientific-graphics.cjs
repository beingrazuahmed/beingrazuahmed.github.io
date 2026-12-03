'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const {chromium,firefox,webkit}=process.env.PHASE1616_STATIC==='1'?{}:require('playwright');
const root='scientific-figures/',names=['dengue-wmape.csv','dengue-wmape.svg'];
const expected=['12.10','14.85','15.65','18.67'];
async function expectedFiles(){
 const [csv,svg]=await Promise.all(names.map(n=>fs.readFile(root+n,'utf8')));
 assert.deepEqual(csv.trim().split('\n').slice(1).map(r=>r.split(',')[1]),expected);
 assert(/<svg[^>]*width="640"[^>]*height="315"[^>]*viewBox="0 0 640 315"/.test(svg),'SVG intrinsic dimensions and viewBox changed');
 const bars=[...svg.matchAll(/<rect data-value="([^"]+)" x="290" y="\d+" height="26" width="([^"]+)"/g)];
 assert.deepEqual(bars.map(x=>x[1]),expected);for(const x of bars)assert(Math.abs(Number(x[2])-Number(x[1])*14)<.01);
 return [csv,svg];
}
(async()=>{
 const files=await expectedFiles();
 if(process.env.PHASE1616_STATIC==='1')return;
 const engine=process.env.PHASE1616_ENGINE,profile=process.env.PHASE1616_PROFILE;
 const env={desktop:{viewport:{width:1440,height:900},colorScheme:'light'},mobile:{viewport:{width:390,height:844},colorScheme:'dark',hasTouch:true},forced:{viewport:{width:1024,height:768},forcedColors:'active'}}[profile];
 assert(Object.hasOwn({chromium,firefox,webkit},engine)&&env);
 const b=await ({chromium,firefox,webkit}[engine]).launch();
 try{
  const c=await b.newContext({...env,javaScriptEnabled:false,acceptDownloads:true,reducedMotion:'reduce'});
  const p=await c.newPage();
  const errors=[];p.on('requestfailed',r=>errors.push(r.url()));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  const res=await p.goto('http://127.0.0.1:8765/'+root,{waitUntil:'load'});assert.equal(res.status(),200);
  assert.equal(await p.getByRole('heading',{level:1}).count(),1);
  assert.equal(await p.getByRole('table',{name:'Reported national forecast errors'}).count(),1);
  assert.equal(await p.getByRole('columnheader').count(),2);
  assert.equal(await p.getByRole('rowheader').count(),4);
  assert.deepEqual(await p.getByRole('cell').allTextContents(),expected);
  assert.equal(await p.getByRole('img').count(),1);
  const observed=await p.locator('figure img').evaluate(image=>{
   const root=document.documentElement,rect=image.getBoundingClientRect();
   const probe=document.createElement('canvas');probe.width=640;probe.height=315;
   let paintError=null,mark=null,paper=null;
   try{
    const ctx=probe.getContext('2d');
    ctx.drawImage(image,0,0,640,315);
    mark=[...ctx.getImageData(330,85,1,1).data];paper=[...ctx.getImageData(620,85,1,1).data];
   }catch(e){paintError=String(e);}
   return {overflow:root.scrollWidth-root.clientWidth,forced:matchMedia('(forced-colors: active)').matches,source:image.currentSrc||image.src,complete:image.complete,naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight,renderedWidth:rect.width,renderedHeight:rect.height,mark,paper,paintError};
  });
  await fs.mkdir('quality-artifacts',{recursive:true});
  await fs.writeFile('quality-artifacts/figure-geometry.json',JSON.stringify(observed,null,2)+'\n');
  assert(observed.overflow<=2,'Figure page has horizontal overflow: '+JSON.stringify(observed));
  assert(observed.complete&&!observed.paintError&&observed.mark?.[3]===255&&observed.paper?.[3]===255&&observed.mark.slice(0,3).some((v,i)=>Math.abs(v-observed.paper[i])>20),'SVG did not paint distinct figure and background pixels: '+JSON.stringify(observed));
  assert(observed.renderedWidth>0&&Math.abs(observed.renderedHeight-observed.renderedWidth*315/640)<=1.5,'SVG display aspect ratio changed: '+JSON.stringify(observed));
  assert.equal(observed.forced,profile==='forced');
  for(let i=0;i<names.length;i++){
   const link=p.getByRole('link',{name:i===0?'Download data (CSV)':'Download figure (SVG)'});
   await link.focus();assert(await link.evaluate(e=>e===document.activeElement&&e.matches(':focus-visible')));
   const [d]=await Promise.all([p.waitForEvent('download'),p.keyboard.press('Enter')]);
   assert.equal(d.suggestedFilename(),names[i]);assert.equal(await fs.readFile(await d.path(),'utf8'),files[i]);
  }
  assert.deepEqual(errors,[]);
  await fs.mkdir('quality-artifacts',{recursive:true});
  await p.screenshot({path:'quality-artifacts/'+profile+'.png',fullPage:true,scale:'css'});
  console.log(JSON.stringify({engine,profile,observed,downloads:names,lengths:files.map(s=>Buffer.byteLength(s))}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
