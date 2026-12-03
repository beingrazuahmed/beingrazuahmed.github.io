'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs/promises');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
const target=base+'research-discovery.html';
async function main(){
  const b=await chromium.launch();
  try{
    for(const opts of [{width:320,js:false},{width:390,js:true},{width:1440,js:true}]){
      const p=await b.newPage({viewport:{width:opts.width,height:850},javaScriptEnabled:opts.js,acceptDownloads:true,serviceWorkers:'block'});
      const outside=[], requests=[];
      await p.route('**/*',r=>{
        requests.push(r.request().url());
        if(r.request().url().startsWith(base))return r.continue();
        outside.push(r.request().url()); return r.abort();
      });
      assert((await p.goto(base+'research-catalogue.html')).ok());
      await p.getByRole('link',{name:'Open the Public Research Finder'}).press('Enter');
      await p.waitForURL(target);
      await p.waitForLoadState('load');
      assert(await p.getByRole('heading',{name:'Public Research Finder'}).isVisible());
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      const cards=p.locator('[data-discovery-id]:visible');
      assert.equal(await cards.count(),5);
      const exportFile='research-discovery-v1.json';
      const data=await fs.readFile('documents/'+exportFile);
      assert.deepEqual(JSON.parse(await p.locator('#discovery-data').textContent()),JSON.parse(data));
      if(opts.js){
        const begin=requests.length;
        const field=p.getByRole('searchbox',{name:'Topic or DOI'});
        const search=async(q,ids)=>{
          await field.fill(q); await field.press('Enter');
          const actual=await cards.evaluateAll(els=>els.map(e=>e.dataset.discoveryId));
          assert.deepEqual(actual,ids,q);
          assert.equal(p.url(),target);
        };
        await search('খাবারের ছবি',['mra:cafeteria-dataset-v2','mra:cafeteria-public-article']);
        assert.match(await cards.first().innerText(),/Matched: cafeteria food images/);
        await search('khabarer chobi dataset',['mra:cafeteria-dataset-v2']);
        assert.equal(await cards.getByRole('link',{name:'Data in Brief article'}).count(),1);
        assert.equal(await cards.getByRole('link',{name:'Why related?'}).getAttribute('href'),
          'https://beingrazuahmed.github.io/research-relationships.html#case-cafeteria');
        await search('ডেঙ্গু কোড',['mra:dengue-code-deposit']);
        assert.match(await cards.innerText(),/Version 1\.0\.0/);
        await search('https://doi.org/10.1016/j.dib.2026.113262',['mra:cafeteria-public-article']);
        assert.match(await cards.innerText(),/Exact DOI match/);
        await search('cafeteria code',[]);
        await search('unlisted probe phrase 568921',[]);
        assert(await p.getByText('No match in these five records.',{exact:false}).isVisible());
        assert.equal(await p.getByText('unlisted probe phrase 568921',{exact:true}).count(),0);
        await p.getByRole('button',{name:'Research overview'}).press('Enter');
        assert.equal(await cards.count(),1);
        await p.getByRole('button',{name:'Clear'}).press('Enter');
        assert.equal(await cards.count(),5);
        assert.equal(await field.inputValue(),'');
        assert.equal(requests.length,begin,'search must not send even local HTTP requests');
        assert(await p.evaluate(()=>localStorage.length===0&&sessionStorage.length===0));
      } else {
        assert(await p.locator('noscript p').isVisible());
        assert.match(await p.locator('noscript p').innerText(),/Search needs JavaScript/);
        assert.equal(await p.getByRole('searchbox').count(),0);
      }
      const pending=p.waitForEvent('download');
      await p.getByRole('link',{name:'Download finder metadata (.json)'}).press('Enter');
      const dl=await pending;
      assert.equal(dl.suggestedFilename(),exportFile);
      assert((await fs.readFile(await dl.path())).equals(data));
      assert.deepEqual(outside,[]);
      await p.close();
      console.log(`Phase 20.6: ${opts.width}px, JS=${opts.js}, entry, lookup/fallback and exact public export passed.`);
    }
  }finally{await b.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
