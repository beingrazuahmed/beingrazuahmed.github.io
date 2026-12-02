#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base=process.env.PORTFOLIO_TEST_ORIGIN||'http://127.0.0.1:8765/';
const screens=[{name:'desktop',width:1440,height:900,touch:false},{name:'laptop',width:1366,height:768,touch:false},{name:'compact-notebook',width:1280,height:720,touch:false},{name:'tablet-landscape',width:1024,height:768,touch:true},{name:'tablet-portrait',width:768,height:1024,touch:true},{name:'mobile',width:390,height:844,touch:true}];
const routes=[{path:'',name:'home',image:true},{path:'publications.html',name:'publications'},{path:'dashboard-live.html',name:'dashboard'}];
async function main(){
 const browser=await chromium.launch({headless:true}),results=[];
 try{for(const screen of screens){
  const context=await browser.newContext({viewport:{width:screen.width,height:screen.height},deviceScaleFactor:screen.touch?2:1,hasTouch:screen.touch,isMobile:screen.touch,reducedMotion:'no-preference'});
  try{
   await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   for(const route of routes){
    const page=await context.newPage();
    await page.addInitScript(()=>{
      const state=window.__mraHeroCapture={hero:null,heading:null,image:null,imageCapturedBeforeRender:false,header:null,directory:null,publicationCard:null,earlyFooter:false};
      const capture=()=>{
        const footer=document.querySelector('#site-footer .footer');const main=document.querySelector('#page-content');
        if(footer&&main&&!main.querySelector(':scope > section:not(.hero)'))state.earlyFooter=true;
        if(!state.header)state.header=document.querySelector('#site-header #primaryNav');
        if(!state.directory)state.directory=document.querySelector('.publication-directory');
        if(!state.publicationCard)state.publicationCard=document.querySelector('#published-articles .publication-group-grid > article');
        // Streaming HTML can deliver the heading before the portrait, especially at
        // an inline script boundary. Capture each first node independently, never
        // overwrite a captured reference with a subsequently hydrated node.
        const hero=document.querySelector('#page-content > .hero');
        const heading=hero?.querySelector('h1');
        if(!state.hero&&hero&&heading){state.hero=hero;state.heading=heading;}
        if(!state.image&&state.hero&&hero===state.hero){
          const image=state.hero.querySelector('img.hero-portrait');
          if(image){state.image=image;state.imageCapturedBeforeRender=!window.__MRA_PAGE_RENDERED__;}
        }
      };
      const observer=new MutationObserver(capture);
      observer.observe(document,{childList:true,subtree:true});
      document.addEventListener('DOMContentLoaded',capture,{once:true});
      capture();
    });
    const response=await page.goto(new URL(route.path,base).href,{waitUntil:'load',timeout:30000});
    assert(response&&response.status()>=200&&response.status()<400,screen.name+' '+route.name+' failed to load');
    await page.waitForFunction(()=>window.__MRA_FULL_STYLES_READY__===true,null,{timeout:20000});
    await page.waitForFunction(()=>window.__mraHeroCapture?.hero&&window.__mraHeroCapture?.heading,null,{timeout:20000});
    if(route.image)await page.waitForFunction(()=>{const el=document.querySelector('#homeHero .hero-impact');return !!el&&!el.hasAttribute('aria-hidden')&&el.children.length>0;},null,{timeout:15000});
    await page.waitForTimeout(150);
    const result=await page.evaluate(()=>({
      captured:!!window.__mraHeroCapture?.heading,
      earlyFooter:!!window.__mraHeroCapture?.earlyFooter,
      footerReady:!!document.querySelector('#site-footer .footer'),
      sameHeader:window.__mraHeroCapture?.header===document.querySelector('#site-header #primaryNav'),
      staticPublications:document.querySelector('#page-content')?.dataset.mraPrerendered==='publications',
      publicationAnimation:document.querySelector('#published-articles')?getComputedStyle(document.querySelector('#published-articles')).animationName:null,
      sameDirectory:!!window.__mraHeroCapture?.directory&&window.__mraHeroCapture.directory===document.querySelector('.publication-directory'),
      samePublicationCard:!!window.__mraHeroCapture?.publicationCard&&window.__mraHeroCapture.publicationCard===document.querySelector('#published-articles .publication-group-grid > article'),
      sameHero:window.__mraHeroCapture?.hero===document.querySelector('#page-content > .hero'),
      sameHeading:window.__mraHeroCapture?.heading===document.querySelector('#page-content > .hero h1'),
      imageCaptured:!!window.__mraHeroCapture?.image,
      imageCapturedBeforeRender:!!window.__mraHeroCapture?.imageCapturedBeforeRender,
      sameImage:window.__mraHeroCapture?.image===document.querySelector('#page-content > .hero img.hero-portrait'),
      portraitAnimation:document.querySelector('.portrait-float-editorial')?getComputedStyle(document.querySelector('.portrait-float-editorial')).animationName:null,
      impactReady:document.querySelector('.hero-impact')?(!document.querySelector('.hero-impact').hasAttribute('aria-hidden')&&document.querySelector('.hero-impact').children.length>0):null
    }));
    assert(result.captured,screen.name+' '+route.name+' initial hero was not captured');
    assert(!result.earlyFooter&&result.footerReady,screen.name+' '+route.name+' footer appeared before real page content or failed to render');
    assert(result.sameHero&&result.sameHeading,screen.name+' '+route.name+' replaced the first-painted hero or heading');
    assert(result.sameHeader,screen.name+' '+route.name+' replaced the static navigation');
    if(route.name==='publications'){assert(result.staticPublications&&result.sameDirectory&&result.samePublicationCard,screen.name+' publication directory or first record was replaced during hydration');assert.equal(result.publicationAnimation,'none',screen.name+' static publications must not restart an entrance animation');}
    if(route.image){
      assert(result.imageCaptured,screen.name+' initial portrait was never captured');
      assert(result.imageCapturedBeforeRender,screen.name+' portrait was not captured before renderer readiness');
      assert(result.sameImage,screen.name+' homepage replaced the first-painted portrait');
      if(screen.width<=1080)assert.equal(result.portraitAnimation,'none',screen.name+' portrait animation must not delay first paint');
      assert(result.impactReady,screen.name+' homepage impact metrics did not hydrate');
    }
    results.push({viewport:screen.name,route:route.name,...result});
    await page.close();
   }
  }finally{await context.close();}
 }}finally{await browser.close();}
 fs.mkdirSync(path.join(root,'quality-artifacts'),{recursive:true});
 fs.writeFileSync(path.join(root,'quality-artifacts','first-render-stability.json'),JSON.stringify({checks:results.length,passed:results.length,results},null,2)+'\n');
 console.log(JSON.stringify({checks:results.length,passed:results.length,results},null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
