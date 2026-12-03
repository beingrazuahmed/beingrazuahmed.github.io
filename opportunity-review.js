'use strict';
(() => {
  function assess(states) {
    const entries=Object.entries(states);
    if (!entries.length || entries.some(([,v])=>!['unknown','verified','blocked'].includes(v))) {
      throw new TypeError('Unexpected review state.');
    }
    const blocked=entries.filter(([,v])=>v==='blocked').map(([k])=>k);
    const unknown=entries.filter(([,v])=>v==='unknown').map(([k])=>k);
    return {
      status:blocked.length?'blocked':unknown.length?'needs-review':'ready-for-your-review',
      blocked,unknown,
    };
  }
  if(typeof module==='object'&&module.exports)module.exports={assess};
  if(typeof document==='undefined')return;
  const form=document.getElementById('opportunity-fit');
  const report=document.getElementById('fit-result');
  const details=document.getElementById('fit-detail');
  const offline=document.getElementById('fit-offline');
  if(!form||!report||!details||!offline)return;
  const selects=[...form.querySelectorAll('select')];
  const labels=new Map(selects.map(s=>[s.id,s.labels[0].textContent.trim()]));
  const update=()=>{
    const result=assess(Object.fromEntries(selects.map(s=>[s.id,s.value])));
    if(result.status==='blocked')report.textContent='Pause: a requirement is not met.';
    else if(result.status==='needs-review')report.textContent='More evidence is needed.';
    else report.textContent='Ready for your own final review. This is not an eligibility decision.';
    details.replaceChildren();
    for(const [key,prefix] of [...result.blocked.map(k=>[k,'Not met']),...result.unknown.map(k=>[k,'Not verified'])]){
      const li=document.createElement('li');
      li.textContent=prefix+': '+labels.get(key);
      details.append(li);
    }
  };
  form.addEventListener('submit',e=>{e.preventDefault();update();});
  form.addEventListener('reset',e=>{e.preventDefault();for(const s of selects)s.value='unknown';update();selects[0].focus();});
  for(const select of selects)select.addEventListener('change',update);
  form.hidden=false;offline.hidden=true;update();
})();
