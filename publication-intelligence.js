(function(root){
'use strict';
const registry={
'BMC Public Health':{q:'Q1',category:'Public Health, Environmental and Occupational Health',url:'https://www.scimagojr.com/journalsearch.php?q=19621&tip=sid',publisher:'Springer Nature'},
'Data in Brief':{q:'Q1',category:'Multidisciplinary',url:'https://www.scimagojr.com/journalsearch.php?q=21100372856&tip=sid',publisher:'Elsevier'},
'Engineering Reports':{q:'Q2',category:'Computer Science (miscellaneous); best SJR quartile',url:'https://www.scimagojr.com/journalsearch.php?q=21101101247&tip=sid',publisher:'Wiley'},
'International Journal of Statistical Sciences':{q:null,other:true,category:'Quartile not established',url:'https://www.ru.ac.bd/stat/ijss/',publisher:'University of Rajshahi',coverage:['ICI World of Journals (ICV 2024: 68.51)','Eurasian Scientific Journal Index (ESJI)','Statistical Theory and Method Abstract (International Statistical Institute)','BanglaJOL','BANSDOC']}
};
const groups=['Q1','Q2','Q3','Q4','Other indexed','Not classified'];
function build(d={},year){
const seen=new Set(),records=(d.outputs||[]).filter(x=>x.bucket==='published'&&x.type==='Journal Article'&&x.outputKind!=='dataset'&&(!year||Number(x.year)===Number(year))).filter(x=>{const k=x.doi||x.id;if(!k||seen.has(k))return false;seen.add(k);return true;}).map(x=>{
const j=registry[x.venue||x.journal]||{},m=x.journalStanding||{};return {id:x.id,title:x.title,journal:x.venue||x.journal,year:x.year,role:x.role,doi:x.doi,group:j.q||(j.other?'Other indexed':'Not classified'),ranking:j,metrics:m,publisher:j.publisher||m.publisher||x.publisher||'Not recorded',scopus:/\bScopus\b/i.test(m.indexing||''),wos:/\b(?:Web of Science|SCIE|ESCI)\b/i.test(m.indexing||'')};});
const counts=Object.fromEntries(groups.map(g=>[g,records.filter(r=>r.group===g).length]));
const total=records.length,q12=counts.Q1+counts.Q2,years=[...new Set(records.map(r=>r.year))].sort().map(year=>({year,counts:Object.fromEntries(groups.map(g=>[g,records.filter(r=>r.year===year&&r.group===g).length]))}));
const journals=[...new Set(records.map(r=>r.journal))].map(j=>{const a=records.filter(r=>r.journal===j);return {...a[0],count:a.length};});
const publishers=[...new Set(records.map(r=>r.publisher))].map(name=>({name,count:records.filter(r=>r.publisher===name).length}));
return {records,counts,total,q12,share:total?100*q12/total:0,first:records.filter(r=>/^first author$/i.test(r.role||'')).length,scopus:records.filter(r=>r.scopus).length,wos:records.filter(r=>r.wos).length,years,journals,publishers};}
function csv(d){const q=s=>'"'+String(s??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';return [['Title','Journal','Year','Authorship','Classification','Ranking system','Ranking year','Category','Source','DOI'],...build(d).records.map(r=>[r.title,r.journal,r.year,r.role,r.group,r.ranking.q?'SCImago SJR':'Journal-reported coverage',r.ranking.q?2025:'',r.ranking.category,r.ranking.url,r.doi])].map(a=>a.map(q).join(',')).join('\r\n');}
const api={build,csv,groups,registry};if(typeof module==='object'&&module.exports)module.exports=api;else root.MRA_PUBLICATION_INTELLIGENCE=api;
})(typeof window!=='undefined'?window:globalThis);
