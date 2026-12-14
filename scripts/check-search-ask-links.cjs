'use strict';
const assert=require('node:assert/strict');
const commands=[
  ['datasets','/count datasets',/\bpublic dataset/],
  ['bibtex','/cite bibtex',/For BibTeX, open the export centre/],
  ['dengue','/search dengue',/dengue/i],
];
async function verifySearchAskLinks(page,base){
  const verified=new Set();
  for(const [fragment,prompt,answer] of commands){
    const response=await page.goto(new URL('search.html',base).href);
    assert.equal(response.status(),200);
    const href='ask-razu.html#command='+fragment;
    const link=page.locator('#search-main a[href="'+href+'"]');
    assert.equal(await link.count(),1,href);
    await link.click();
    const target=new URL(href,base);
    assert.equal(page.url(),target.href);
    await page.locator('#askAnswerPanel.has-answer').waitFor({state:'visible',timeout:12000});
    assert.equal(await page.locator('#askInput').inputValue(),prompt);
    assert.match(await page.locator('#askAnswer').innerText(),answer);
    verified.add(target.pathname+target.hash);
  }
  return verified;
}
module.exports={verifySearchAskLinks};
