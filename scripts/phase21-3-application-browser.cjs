'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs/promises');
const {chromium}=require('playwright');
const root='http://127.0.0.1:8765/';
const {execFileSync}=require('node:child_process');
const snapshot=JSON.parse(execFileSync(process.execPath,['scripts/phase21-3-application-data.cjs'],{encoding:'utf8'}));
const packageDir='documents/application-'+new Date(snapshot.date+' UTC').toISOString().slice(0,10)+'/';
const checks=[['Academic CV PDF','academic-cv.pdf'],['Academic CV DOCX','academic-cv.docx'],
  ['Résumé PDF','ats-resume.pdf'],['Résumé DOCX','ats-resume.docx']];
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const [width,js] of [[390,false],[768,true],[1440,true]]){
   const p=await browser.newPage({viewport:{width,height:850},javaScriptEnabled:js,acceptDownloads:true});
   await p.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
   assert((await p.goto(root+'cv.html#academic-application-centre')).ok());
   const current=p.locator('#current-application-documents');
   assert(await current.isVisible());
   for(const [name,file] of checks){
    const waiting=p.waitForEvent('download');
    await current.getByRole('link',{name,exact:true}).press('Enter');
    const dl=await waiting;
    assert.equal(dl.suggestedFilename(),file);
    assert((await fs.readFile(await dl.path())).equals(await fs.readFile(packageDir+file)));
   }
   const review=p.locator('#application-review');
   await review.locator('summary').press('Enter');
   assert(await review.evaluate(el=>el.open));
   assert.equal(await review.locator('form').count(),0);
   assert.match(await review.innerText(),/Nothing is submitted/);
   if(js){
    await p.getByRole('link',{name:'Download 30 November archive ZIP',exact:true}).waitFor();
    assert.match(await p.locator('#applicationAvailability').innerText(),/30 November 2026/);
   }
   await current.getByRole('link',{name:'Online résumé',exact:true}).press('Enter');
   await p.waitForURL(root+'ats-resume.html');
   assert.match(await p.locator('main').innerText(),new RegExp(snapshot.date));
   assert(await p.getByRole('heading',{name:'Accepted / forthcoming (not yet published)',exact:true}).isVisible());
   assert.equal(await p.locator('main a[href^="https://doi.org/"]').count(),snapshot.dois.length);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await p.close();
   console.log(`Phase 21.3: ${width}px, JS=${js}, four exact downloads, checked archive/review, and current online résumé.`);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
