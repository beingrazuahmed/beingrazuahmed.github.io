'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs/promises');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/',pageName='research-evidence-graph.html';
(async()=>{
  const b=await chromium.launch();
  try{
    for(const [width,javaScriptEnabled] of [[320,false],[390,true],[1440,false],[1440,true]]){
      const p=await b.newPage({viewport:{width,height:880},javaScriptEnabled,acceptDownloads:true});
      const outside=[];
      await p.route('**/*', r=>{
        if(r.request().url().startsWith(base))return r.continue();
        outside.push(r.request().url());return r.abort();
      });
      assert((await p.goto(base+'research-relationships.html')).ok());
      await p.getByRole('link',{name:'Explore the evidence graph',exact:true}).press('Enter');
      await p.waitForURL(base+pageName);
      assert(await p.getByRole('heading',{name:'Research Evidence Graph'}).isVisible());
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.equal(await p.locator('[data-edge-type]').count(),16);
      assert.equal(await p.locator('[data-edge-type] .record-meta').count(),16);
      const ai=p.locator('[data-edge-type=creditsContributor]').filter({has:p.locator('a[href="https://doi.org/10.3329/ijss.v26i2.95596"]')});
      assert.equal(await ai.count(),1);
      assert.match(await ai.innerText(),/byline position 1/);
      await p.getByRole('navigation',{name:'Cases and bylines'}).getByRole('link',{name:'Cafeteria image dataset'}).press('Enter');
      await p.waitForURL(base+pageName+'#graph-cafeteria');
      const edge=p.locator('[data-edge-type=hasDataCompanion]');
      assert.match(await edge.innerText(),/version 2/);
      assert.equal(await edge.getByRole('link',{name:'Versioned dataset DOI'}).getAttribute('href'),'https://doi.org/10.17632/fn6yhzjz83.2');
      const caseLink=edge.getByRole('link',{name:'Case lists the article and dataset together'});
      assert.equal(await caseLink.getAttribute('href'),'https://beingrazuahmed.github.io/research-relationships.html#case-cafeteria');
      await p.goto(base+'research-relationships.html#case-cafeteria');
      assert(await p.locator('#case-cafeteria').isVisible());
      await p.goto(base+pageName+'#graph-dengue');
      const code=p.locator('[data-edge-type=hasCodeCompanion]');
      assert.match(await code.innerText(),/version 1\.0\.0/);
      assert.equal(await code.getByRole('link',{name:'Versioned code DOI'}).getAttribute('href'),'https://doi.org/10.5281/zenodo.23928401');
      const pending=p.waitForEvent('download');
      await p.getByRole('link',{name:'Download the evidence graph (.json)'}).press('Enter');
      const download=await pending;
      const file='research-evidence-graph-v1.json';
      assert.equal(download.suggestedFilename(),file);
      assert((await fs.readFile(await download.path())).equals(await fs.readFile('documents/'+file)));
      assert.deepEqual(outside,[]);
      await p.close();
      console.log(`Phase 20.4: ${width}px JS=${javaScriptEnabled}; keyboard entry, anchors, explicit evidence and exact download passed.`);
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
