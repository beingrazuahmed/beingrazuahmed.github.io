'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),crypto=require('node:crypto'),cp=require('node:child_process');
const publicPaths=['index.html','publications.html','dashboard-live.html','network.html','projects.html','dengue-bmc-project.js','v2-app.js','v2-app.home.optimized.js','v2-app.publications.optimized.js','scientific-figures/index.html','scientific-figures/figure.css','scientific-figures/dengue-wmape.svg','scientific-figures/dengue-wmape.csv','scientific-figures/density-surface/index.html','scientific-figures/density-surface/contours.svg','scientific-figures/density-surface/density-model.js','scientific-figures/density-surface/surface.js','scientific-figures/density-surface/surface.css'];
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const local='http://127.0.0.1:8765/',live='https://beingrazuahmed.github.io/',out='quality-artifacts';
async function manifest(){
 const revision=cp.execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const values=Object.fromEntries(await Promise.all(publicPaths.map(async p=>[p,hash(await fs.readFile(p))])));
 return {revision,files:values};
}
async function browser(){
 const {chromium,firefox,webkit}=require('playwright'),e=process.env.PHASE1618_ENGINE,p=process.env.PHASE1618_PROFILE;
 const engines={chromium,firefox,webkit};assert(Object.hasOwn(engines,e));
 const compact=['touch','slow-touch'].includes(p),forced=p==='forced-keyboard';
 const br=await engines[e].launch();try{
  const c=await br.newContext({viewport:compact?{width:390,height:844}:{width:1440,height:900},hasTouch:compact,forcedColors:forced?'active':'none',reducedMotion:'reduce'});
  await c.route('**/*',r=>new URL(r.request().url()).origin===new URL(local).origin?r.continue():r.abort());
  const page=await c.newPage();
  const go=async path=>{const response=await page.goto(local+path,{waitUntil:'load'});assert.equal(response.status(),200);};
  const press=async link=>{if(compact)await link.tap();else{await link.focus();await page.keyboard.press('Enter');}};
  await go('projects.html#dengue-bmc-project');
  await press(page.getByRole('link',{name:'Compare forecast results'}));
  await page.waitForURL('**/scientific-figures/');
  assert(await page.getByRole('table',{name:'Reported national forecast errors'}).isVisible());
  await press(page.getByRole('link',{name:'Try the bivariate normal density demo'}));
  await page.waitForURL('**/scientific-figures/density-surface/');
  assert(await page.getByRole('table',{name:'Selected density values'}).isVisible());
  await go('scientific-figures/dengue-wmape.svg');
  await page.evaluate(()=>document.fonts.ready);
  const geometry=await page.locator('text[data-model-label]').evaluateAll(labels=>labels.map(l=>{const b=l.getBBox();return {id:l.dataset.modelLabel,right:b.x+b.width,top:b.y,height:b.height};}));
  assert.equal(geometry.length,4);
  for(const l of geometry)assert(l.right<=283&&l.height>0,'A label overlaps the chart bars: '+JSON.stringify(l));
  await fs.mkdir(out,{recursive:true});
  await fs.writeFile(out+'/release-chart-labels.json',JSON.stringify(geometry,null,2)+'\n');
  await page.screenshot({path:out+'/release-chart.png',scale:'css',fullPage:false});
 }finally{await br.close();}
}
(async()=>{
 const mode=process.argv[2],m=await manifest();
 if(mode==='manifest'){await fs.mkdir(out,{recursive:true});await fs.writeFile(out+'/phase1619-release-manifest.json',JSON.stringify(m,null,2)+'\n');return;}
 if(mode==='browser')return browser();
 if(mode==='live'){
  assert.equal(process.env.PHASE1619_EXPECTED_SHA,m.revision,'Live check must use the exact release checkout');
  const urls=[...Object.entries(m.files),['',m.files['index.html']],['scientific-figures/',m.files['scientific-figures/index.html']],['scientific-figures/density-surface/',m.files['scientific-figures/density-surface/index.html']]];
  for(const [p,expected] of urls){
   const actual=cp.execFileSync('curl',['-fsS','--compressed','--retry','2','--max-time','20','-H','Cache-Control: no-cache',live+p+'?release='+m.revision],{maxBuffer:8*1024*1024});
   assert.equal(hash(actual),expected,'Live bytes differ from release for '+(p||'/'));console.log('MATCH '+(p||'/'));
  }
  return;
 }
 throw Error('Expected manifest, browser, or live mode');
})().catch(e=>{console.error(e);process.exitCode=1;});
