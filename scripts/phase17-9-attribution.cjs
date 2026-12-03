'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/', cc='https://creativecommons.org/licenses/by/4.0/';
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [390,1366]){
   const context=await browser.newContext({viewport:{width,height:850}});
   await context.route('**/*', r=>r.request().url().startsWith(base)?r.continue():r.abort());
   const page=await context.newPage(), faults=[];
   page.on('pageerror',e=>faults.push(e.message));
   await page.goto(base+'projects.html');
   const data=page.locator('#dib-dataset-license'), figures=page.locator('#dib-figure-attribution'), dengue=page.locator('#dng-reuse-notice');
   await data.waitFor();
   assert.match(await data.innerText(), /10\.17632\/fn6yhzjz83\.2/);
   assert.equal(await data.getByRole('link',{name:'Mendeley Data V2'}).getAttribute('href'),'https://data.mendeley.com/datasets/fn6yhzjz83/2');
   assert.equal(await data.getByRole('link',{name:'CC BY 4.0'}).getAttribute('href'),cc);
   assert.match(await figures.innerText(),/WebP conversions/);
   assert.match(await figures.innerText(),/10\.1016\/j\.dib\.2026\.113262/);
   assert.equal(await figures.getByRole('link',{name:'CC BY 4.0'}).getAttribute('href'),cc);
   assert.equal(await page.locator('#dib-food-dataset-project .dib-image-link').count(),7);
   await dengue.waitFor();
   assert.match(await dengue.innerText(),/does not establish rights to code or surveillance data/);
   assert.equal(await dengue.getByRole('link',{name:'separate Zenodo deposit'}).getAttribute('href'),'https://doi.org/10.5281/zenodo.23928401');
   assert.equal(await dengue.getByRole('link',{name:'CC BY 4.0'}).getAttribute('href'),cc);
   for (const notice of [data,figures,dengue]){
    const href=await notice.getByRole('link',{name:'Reuse details'}).getAttribute('href');
    const path=new URL(href,base);
    const body=await (await context.request.get(path.href)).text();
    assert(body.includes('id="'+path.hash.substring(1)+'"'),href);
   }
   await page.goto(base+'scientific-figures/');
   const chart=page.locator('#figure-attribution');
   assert.match(await chart.innerText(),/portfolio redraw/);
   assert.match(await chart.innerText(),/not patient-level data/);
   assert.equal(await chart.getByRole('link',{name:'CC BY 4.0'}).getAttribute('href'),cc);
   const dataHref=await page.getByRole('link',{name:'Download data (CSV)'}).getAttribute('href');
   const csv=await context.request.get(new URL(dataHref,page.url()).href);
   assert.equal(csv.status(),200);
   assert.equal(await csv.text(),fs.readFileSync('scientific-figures/dengue-wmape.csv','utf8'));
   const svgHref=await page.getByRole('link',{name:'Download figure (SVG)'}).getAttribute('href');
   const svg=await context.request.get(new URL(svgHref,page.url()).href);
   assert.equal(svg.status(),200);
   assert.match(await svg.text(),/<metadata>[^<]+10\.1186\/s12889-026-30204-3[^<]*<\/metadata>/);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth<=2));
   assert.deepEqual(faults,[]);
   await context.close();
   console.log('PASS '+width+': separate licenses, source/credits, correct destinations and downloadable data/figure');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
