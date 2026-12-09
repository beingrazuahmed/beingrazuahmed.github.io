'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p), 'utf8');
const receipt = JSON.parse(read('quality-artifacts/phase20-2-identifier-receipt.json'));
const context = {window:{}};
const inputs = ['data.js','extra-data.js','coursework-data.js','v2-data.js'];
for (const name of inputs) vm.runInNewContext(read(name), context, {filename:name, timeout:5000});
const data = context.window.MRA_V2;
const names = receipt.orcidPublicNames;
const doi = url => url.replace(/^https:\/\/doi\.org\//,'').toLowerCase();
const orcid = url => url.replace(/^https:\/\/orcid\.org\//,'');
const norm = (label, person=false) => label.normalize('NFKC').toLowerCase()
  .replace(/[.]/g,'').replace(person ? /\b(?:prof|dr)\s+/g : /$^/g,'')
  .trim().replace(/\s+/g,' ');
function checkName(label, id) {
  assert.match(id,/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/);
  const chars = id.replaceAll('-','');
  const digit = (12 - [...chars.slice(0,15)].reduce((n,v)=>(n+Number(v))*2,0)%11)%11;
  assert.equal(chars[15],digit===10?'X':String(digit),id);
  assert(names[id], id + ': ORCID not reconciled');
  assert.equal(norm(label,true), norm(names[id],true),id);
}
const top = fs.readdirSync(root).filter(p=>/\.(html|js)$/.test(p)).map(read);
const hub = JSON.parse(read('documents/data-hub-v1.json'));
const currentDois = new Set(top.flatMap(text=>text.match(/https:\/\/doi\.org\/10\.\d{4,9}\/[\w./()-]+/gi)||[]).map(doi));
const currentOrcids = new Set(top.flatMap(text=>text.match(/https:\/\/orcid\.org\/\d{4}-\d{4}-\d{4}-\d{3}[\dX]/g)||[]).map(orcid));
const pending=receipt.pendingDois??{};
assert(Object.keys(pending).every(id=>!Object.hasOwn(receipt.dois,id)),'DOI cannot be pending and independently verified');
assert.deepEqual([...currentDois].sort(), [...Object.keys(receipt.dois),...Object.keys(pending)].sort(),'DOI scope changed; verify new registry evidence');
assert.deepEqual([...currentOrcids].sort(),Object.keys(names).sort(),'ORCID scope changed; verify new registry evidence');
const owner = data.profiles.filter(p=>p.label==='ORCID');
assert.equal(owner.length,1);
const ownerId = orcid(owner[0].url);
checkName(data.profile.name,ownerId);
const staticContact = read('contact.html');
assert(staticContact.includes('<main id="page-content" tabindex="-1">'));
assert(staticContact.includes('id="academic-profiles"'));
assert(staticContact.includes(`href="https://orcid.org/${ownerId}"`),'static contact identity drift');
for (const p of data.people) for(const l of p.links??[]) {
  if(l.label==='ORCID') checkName(p.name,orcid(l.url));
}
let ordered=0, deposited=0;
for (const work of data.outputs.filter(x=>x.bucket==='published')) {
  const recorded = receipt.dois[doi(work.doi)]??pending[doi(work.doi)];
  assert(recorded, work.id);
  assert.equal(norm(work.title),norm(recorded.title),work.id);
  const orderedNames = work.publicationAuthors ?? work.authors;
  assert.equal(orderedNames.length,recorded.authors.length,work.id);
  for (const [i,a] of orderedNames.entries()) {
    const expected = recorded.authors[i];
    assert.equal(norm(a.name,true),norm(expected.name,true),work.id);
    if (a.orcid) checkName(a.name,orcid(a.orcid));
    if (expected.orcid) {
      assert.equal(orcid(a.orcid),expected.orcid,work.id);
      deposited++;
    }
  }
  ordered++;
}
const localAuthors = context.window.PORTFOLIO_DATA.publications.flatMap(w=>Array.isArray(w.authors)?w.authors:[]);
for(const a of localAuthors) if(a.orcid) checkName(a.name,orcid(a.orcid));
const dataset = hub.records.find(r=>r.id==='mra:cafeteria-dataset-v2');
const article = hub.records.find(r=>r.id==='mra:cafeteria-public-article');
const code = hub.records.find(r=>r.id==='mra:dengue-code-deposit');
assert.notEqual(dataset.identifiers.doi,article.identifiers.doi);
assert.equal(receipt.dois[article.identifiers.doi].type,'journal-article');
const publishedDataset = receipt.dois[dataset.identifiers.doi];
assert.equal(publishedDataset.type,'Dataset');
assert.equal(dataset.identifiers.version,'2');
assert.deepEqual(publishedDataset.versionOf,['10.17632/fn6yhzjz83']);
assert.equal(publishedDataset.landing,dataset.lineage.sourceUrl);
const publishedCode = receipt.dois[code.identifiers.doi];
assert.equal(publishedCode.type,'Software');
assert.equal(publishedCode.version,code.identifiers.version);
assert.deepEqual(publishedCode.versionOf,['10.5281/zenodo.23928400']);
assert.equal(receipt.dois['10.24432/c5d612'].type,'Dataset');
assert(read('hcv-project.js').includes('Dataset DOI · 10.24432/C5D612'));
assert(!hub.records.some(r=>r.identifiers.doi==='10.24432/c5d612'),'external reference is not a portfolio output');
assert.throws(()=>checkName('Unrelated Researcher',ownerId));
assert.throws(()=>checkName(data.profile.name,ownerId.slice(0,-1)+'0'));
assert.equal(Object.keys(pending).length,0,'Independent registry verification pending: '+Object.keys(pending).join(', '));
console.log(`Phase 20.2: ${currentDois.size} DOI and ${currentOrcids.size} ORCID records; ${ordered} ordered bylines, ${deposited} registry-linked author ORCIDs and exact deposit versions verified against the dated receipt.`);
