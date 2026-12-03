'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs/promises');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
const day=JSON.parse(require('node:fs').readFileSync('quality-artifacts/phase20-7-source-observations.json','utf8')).observedOn;
(async()=>{
  const b=await chromium.launch();
  try{
    for(const [width,locale,javaScriptEnabled] of [[320,'bn-BD',false],[390,'bn-BD',true],[1440,'en-GB',true]]){
      const p=await b.newPage({viewport:{width,height:870},locale,javaScriptEnabled,acceptDownloads:true});
      const outside=[];
      await p.route('**/*',r=>{
        if(r.request().url().startsWith(base))return r.continue();
        outside.push(r.request().url());return r.abort();
      });
      assert((await p.goto(base+'research-catalogue.html')).ok());
      await p.getByRole('link',{name:'View dated source checks'}).press('Enter');
      await p.waitForURL(base+'research-source-checks.html');
      assert.equal(await p.locator('time').getAttribute('datetime'),day);
      assert.equal(await p.locator('[data-observation=confirmed]').count(),4);
      const alternate=p.locator('[data-observation=alternate]');
      assert.equal(await alternate.count(),1);
      assert.match(await alternate.innerText(),/direct access was not confirmed/);
      assert.equal(await alternate.getByRole('link',{name:'Evidence checked'}).getAttribute('href'),
        'https://api.crossref.org/works/10.1016/j.dib.2026.113262');
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      const pending=p.waitForEvent('download');
      await p.getByRole('link',{name:'Download dated observations (.json)'}).press('Enter');
      const dl=await pending;
      assert.equal(dl.suggestedFilename(),'phase20-7-source-observations.json');
      assert((await fs.readFile(await dl.path())).equals(await fs.readFile('quality-artifacts/phase20-7-source-observations.json')));
      await p.getByRole('link',{name:'Public Research Finder'}).press('Enter');
      await p.waitForURL(base+'research-discovery.html');
      if(javaScriptEnabled){
        const pics=p.getByRole('button',{name:'খাবারের ছবি',exact:true});
        assert.equal(await pics.getAttribute('lang'),'bn');
        await pics.press('Enter');
        assert.equal(await p.locator('[data-discovery-id]:visible').count(),2);
        await p.getByRole('button',{name:'হাসপাতালে ভর্তি',exact:true}).press('Enter');
        assert.equal(await p.locator('[data-discovery-id="mra:bmc-dengue-article"]:visible').count(),1);
        await p.getByRole('button',{name:'khabarer chobi dataset',exact:true}).press('Enter');
        assert.equal(await p.locator('[data-discovery-id="mra:cafeteria-dataset-v2"]:visible').count(),1);
        assert.equal(await p.locator('[data-discovery-id]:visible').count(),1);
      }
      assert.deepEqual(outside,[]);
      await p.close();
      console.log(`Phase 20.7: ${width}px, ${locale}, JS=${javaScriptEnabled}; dated evidence and discovery entry verified.`);
    }
  }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
