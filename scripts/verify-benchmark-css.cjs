#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base=process.env.PORTFOLIO_TEST_ORIGIN||'http://127.0.0.1:8766/';
const manifest=JSON.parse(fs.readFileSync(path.join(root,'optimized-assets-manifest.json'),'utf8'));
const files=manifest.routeStyles;
assert.equal(files.length,2);
const css=files.map(f=>fs.readFileSync(path.join(root,f.canonical),'utf8'));
const screens=[['mobile',390,844],['tablet-portrait',768,1024],['tablet-landscape',1024,768],['compact-notebook',1280,720],['laptop',1366,768],['desktop',1440,900]];
const routes=[['index.html','home'],['publications.html','publications'],['dashboard-live.html','dashboard']];
async function main(){
 const browser=await chromium.launch({headless:true}),results=[];
 try{
  for(const [name,width,height] of screens){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',deviceScaleFactor:width<=1080?2:1,hasTouch:width<=1080,isMobile:width<=1080});
   try{
    await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
    for(const [route,routeName] of routes){
     const page=await context.newPage();
     await page.goto(new URL(route,base).href,{waitUntil:'load',timeout:30000});
     await page.waitForFunction(name=>window.__MRA_PAGE_RENDERED__===name,routeName,{timeout:20000});
     await page.waitForFunction(()=>window.__MRA_FULL_STYLES_READY__===true,null,{timeout:20000});
     await page.evaluate(()=>document.fonts.ready);
     const result=await page.evaluate(({files,css})=>{
      const links=files.map(f=>Array.from(document.querySelectorAll('link[data-mra-href]')).find(l=>l.dataset.mraHref.startsWith(f.output+'?')&&l.media==='all'));
      if(links.some(l=>!l?.sheet))throw Error('Benchmark full stylesheet inactive');
      const props=['display','position','visibility','opacity','color','backgroundColor','fontFamily','fontSize','fontWeight','lineHeight','padding','margin','borderRadius','borderWidth','gridTemplateColumns','gap','alignItems','justifyContent','overflow','boxShadow','transform'];
      const nodes=[document.documentElement,document.body,...document.querySelectorAll('header,main,footer,header *,main *,footer *')].filter(e=>e instanceof HTMLElement||e instanceof SVGElement);
      const snapshot=()=>nodes.map(el=>{const c=getComputedStyle(el),r=el.getBoundingClientRect();return {v:props.map(k=>c[k]),r:[r.x,r.y,r.width,r.height].map(n=>Math.round(n*2)/2)};});
      const restoreMode=document.documentElement.dataset.mode,restoreScheme=document.documentElement.style.colorScheme;
      const styles=css.map((s,i)=>{const st=document.createElement('style');st.media='not all';st.textContent=s;links[i].after(st);return st;});
      const out=[];
      for(const mode of ['light','dark']){
       document.documentElement.dataset.mode=mode;document.documentElement.style.colorScheme=mode;
       links.forEach(l=>l.media='all');styles.forEach(st=>st.media='not all');
       const actual=snapshot();
       links.forEach(l=>l.media='not all');styles.forEach(st=>st.media='all');
       const reference=snapshot();
       const mismatches=[];
       for(let i=0;i<nodes.length;i++)if(JSON.stringify(actual[i])!==JSON.stringify(reference[i])){mismatches.push({element:nodes[i].tagName+' '+String(nodes[i].getAttribute('class')||'').slice(0,120),actual:actual[i],reference:reference[i]});if(mismatches.length===3)break;}
       out.push({mode,nodes:nodes.length,mismatches});
      }
      links.forEach(l=>l.media='all');styles.forEach(st=>st.remove());
      document.documentElement.dataset.mode=restoreMode;document.documentElement.style.colorScheme=restoreScheme;
      return out;
     },{files,css});
     for(const x of result){assert.equal(x.mismatches.length,0,name+' '+route+' '+x.mode+' CSS mismatch '+JSON.stringify(x.mismatches));results.push({screen:name,route,mode:x.mode,nodes:x.nodes});}
     await page.close();
    }
   }finally{await context.close();}
  }
 }finally{await browser.close();}
 const out={checks:results.length,passed:results.length,results};fs.mkdirSync(path.join(root,'quality-artifacts'),{recursive:true});fs.writeFileSync(path.join(root,'quality-artifacts','benchmark-css-parity.json'),JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
