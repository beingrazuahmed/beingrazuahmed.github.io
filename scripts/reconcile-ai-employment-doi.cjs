'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const receiptFile=path.join(__dirname,'../quality-artifacts/phase20-2-identifier-receipt.json'),receipt=JSON.parse(fs.readFileSync(receiptFile,'utf8'));
const id='10.3329/ijss.v26i2.95596',p=receipt.pendingDois?.[id];
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/\./g,'').trim().replace(/\s+/g,' ');
(async()=>{
 if(!p){assert.equal(receipt.dois[id]?.provider,'Crossref');console.log('Already reconciled');return;}
 assert.deepEqual(Object.keys(receipt.pendingDois),[id]);
 assert.equal(p.verification,'pending-independent-registry-check');
 const endpoint='https://api.crossref.org/works/'+id;
 const response=await fetch(endpoint,{headers:{'Accept':'application/json','User-Agent':'AcademicPortfolioMetadataAudit/1.0 (https://beingrazuahmed.github.io/)'},signal:AbortSignal.timeout(30000)});
 assert(response.ok,'Crossref HTTP '+response.status);
 const m=(await response.json()).message;
 assert.equal(m.DOI?.toLowerCase(),id);
 assert.equal(m.type,'journal-article');
 assert.equal(norm(m.title?.[0]),norm(p.title),'Registry title discrepancy');
 const authors=m.author.map(a=>({name:a.name||[a.given,a.family].filter(Boolean).join(' '),...(a.ORCID?{orcid:a.ORCID.replace(/^https?:\/\/orcid.org\//,'')}: {})}));
 assert.deepEqual(authors.map(a=>norm(a.name)),p.authors.map(a=>norm(a.name)),'Registry author-order discrepancy');
 for(const a of authors)if(a.orcid){assert(receipt.orcidPublicNames[a.orcid],'Unreconciled deposited ORCID');assert.equal(norm(receipt.orcidPublicNames[a.orcid]).replace(/^(?:dr|prof) /,''),norm(a.name));}
 receipt.dois[id]={authors,provider:'Crossref',title:m.title[0],type:m.type,checkedOnUtc:new Date().toISOString(),source:endpoint};
 delete receipt.pendingDois[id];if(!Object.keys(receipt.pendingDois).length)delete receipt.pendingDois;
 fs.writeFileSync(receiptFile,JSON.stringify(receipt,null,2)+'\n');
 console.log('Crossref DOI, title, article type and ordered byline verified.');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
