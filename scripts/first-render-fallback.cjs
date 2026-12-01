#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base=process.env.PORTFOLIO_TEST_ORIGIN||'http://127.0.0.1:8765/';
const screens=[{name:'desktop',width:1440,height:900,touch:false},{name:'laptop',width:1366,height:768,touch:false},{name:'compact-notebook',width:1280,height:720,touch:false},{name:'tablet-landscape',width:1024,height:768,touch:true},{name:'tablet-portrait',width:768,height:1024,touch:true},{name:'mobile',width:390,height:844,touch:true}];
const routes=[{path:'',selector:'#homeHero h1',text:'Md. Razu',image:'#homeHero img.hero-portrait'},{path:'publications.html',selector:'#page-content > .hero h1',text:'Publications & Research Outputs'},{path:'dashboard-live.html',selector:'#page-content > .hero h1',text:'Research & Impact Dashboard'}];
async function main(){
 const browser=await chromium.launch({headless:true}),results=[];
 try{for(const screen of screens){
  const context=await browser.newContext({viewport:{width:screen.width,height:screen.height},deviceScaleFactor:screen.touch?2:1,hasTouch:screen.touch,isMobile:screen.touch,javaScriptEnabled:false,reducedMotion:'reduce'});
  try{
   await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   for(const route of routes){
    const page=await context.newPage();
    const response=await page.goto(new URL(route.path,base).href,{waitUntil:'load',timeout:30000});
    assert(response&&response.status()>=200&&response.status()<400,screen.name+' '+route.path+' did not load');
    const heading=page.locator(route.selector);await heading.waitFor({state:'visible',timeout:8000});
    assert((await heading.innerText()).includes(route.text),screen.name+' '+route.path+' fallback heading mismatch');
    const metrics=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,bodyText:document.body.innerText.length}));
    assert(metrics.bodyText>40,screen.name+' '+route.path+' fallback content missing');
    assert(metrics.scroll-metrics.width<=8,screen.name+' '+route.path+' horizontal overflow '+(metrics.scroll-metrics.width));
    if(route.path==='publications.html'){assert(await page.locator('#published-articles .publication-group-grid > article').count()>0,'Published records must remain present without JavaScript');assert(await page.locator('#published-dataset a[href^="https://doi.org/"]').count()>0,'Dataset DOI must remain present without JavaScript');}
    if(route.image){const img=page.locator(route.image);await img.waitFor({state:'visible'});await img.evaluate(async el=>{await el.decode();if(!el.naturalWidth)throw Error('Homepage portrait failed to load');});}
    results.push({viewport:screen.name,route:route.path||'home',heading:(await heading.innerText()).replace(/\s+/g,' ').trim(),bodyText:metrics.bodyText,overflow:metrics.scroll-metrics.width});
    await page.close();
   }
  }finally{await context.close();}
 }}finally{await browser.close();}
 fs.mkdirSync(path.join(root,'quality-artifacts'),{recursive:true});
 fs.writeFileSync(path.join(root,'quality-artifacts','first-render-fallback.json'),JSON.stringify({javaScriptEnabled:false,results},null,2)+'\n');
 console.log(JSON.stringify({javaScriptEnabled:false,checks:results.length,passed:results.length,results},null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
