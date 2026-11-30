(() => {
'use strict';
const I=window.MRA_INTELLIGENCE;if(!I)return;const $=s=>document.querySelector(s),e=I.esc;
const options=xs=>xs.map(x=>'<option value="'+e(x)+'">'+e(x)+'</option>').join('');
const link=(h,t)=>'<a href="'+e(I.safeHref(h)||'#')+'">'+e(t)+' ↗</a>';
function search(){
 const q=$('#q'),r=$('#results'),type=$('#searchType'),count=$('#searchCount');if(!q||!r||!type||q.dataset.riReady)return;q.dataset.riReady='true';
 const records=I.records();type.innerHTML='<option value="">All categories</option>'+options([...new Set(records.map(x=>x.type))].sort());
 q.value=new URLSearchParams(location.search).get('q')||'';
 function run(){const hits=I.rank(q.value,{type:type.value,limit:10000});count.textContent=hits.length+' matching records'+(hits.length>60?' · showing first 60':'');r.innerHTML=hits.slice(0,60).map(x=>'<a class="ri-result" href="'+e(x.href)+'"><span class="ri-meta">'+e(x.type)+(x.status?' · '+e(x.status):'')+'</span><h3>'+e(x.title)+'</h3><p>'+e(x.summary.slice(0,300))+'</p><span class="ri-link">Open record ↗</span></a>').join('')||'<p class="ri-note">No matching public record. Try a different search or category.</p>';}
 q.addEventListener('input',run);type.addEventListener('change',run);$('#searchClear')?.addEventListener('click',()=>{q.value='';type.value='';run();q.focus();});run();
}
function citations(){
 const root=$('#citation-export');if(!root)return;const list=I.citations(),sel=$('#citationRecord'),format=$('#citationFormat'),preview=$('#citationPreview'),status=$('#citationMessage');if(!sel||!format||!preview||sel.dataset.riReady)return;sel.dataset.riReady='true';
 sel.innerHTML='<option value="all">All published records ('+list.length+')</option>'+list.map(x=>'<option value="'+e(x.id)+'">'+e(x.title)+'</option>').join('');
 const output=()=>list.filter(x=>sel.value==='all'||x.id===sel.value).map(x=>I.citation(x,format.value)).join('\n\n');
 function run(){preview.value=output();status.textContent='';}
 sel.addEventListener('change',run);format.addEventListener('change',run);
 $('#citationCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(output());status.textContent='Copied to clipboard.';}catch{preview.select();status.textContent='Select and copy the citation text manually.';}});
 $('#citationDownload').addEventListener('click',()=>{const f=format.value,extension=f==='BibTeX'?'bib':f==='RIS'?'ris':'txt';const blob=new Blob([output()+'\n'],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='razu-'+sel.value+'-'+f.toLowerCase()+'.'+extension;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Export prepared.';});run();
}
function timeline(){
 const root=$('#academic-record-timeline');if(!root)return;const rows=I.timeline(),year=$('#riYear'),cat=$('#riCategory'),grid=$('#riTimelineRows'),count=$('#riTimelineCount');if(!year||!cat||!grid||year.dataset.riReady)return;year.dataset.riReady='true';
 year.innerHTML='<option value="">All years</option>'+options([...new Set(rows.map(x=>x.year))]);cat.innerHTML='<option value="">All categories</option>'+options([...new Set(rows.map(x=>x.category))].sort());
 function run(){const hits=rows.filter(x=>(!year.value||x.year===year.value)&&(!cat.value||x.category===cat.value));count.textContent=hits.length+' matching records';const years=[...new Set(hits.map(x=>x.year))];grid.innerHTML=years.map(y=>'<section class="ri-year"><h3>'+e(y)+'</h3><div>'+hits.filter(x=>x.year===y).map(x=>'<article class="ri-timeline-item"><span class="ri-meta">'+e(x.category)+' · '+e(x.date)+'</span><h4>'+e(x.title)+'</h4><p>'+e(x.description)+'</p>'+link(x.href,'Supporting record')+'</article>').join('')+'</div></section>').join('')||'<p class="ri-note">No records match these filters.</p>';}
 year.addEventListener('change',run);cat.addEventListener('change',run);run();
}
function activate(){search();citations();timeline();}
window.MRA_INTELLIGENCE_ACTIVATE=activate;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',activate,{once:true});else activate();
})();