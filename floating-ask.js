(()=> {
  'use strict';
  const launch=document.getElementById('floatingAskLaunch');
  const panel=document.getElementById('floatingAskPanel');
  const close=document.getElementById('floatingAskClose');
  if(!launch||!panel||!close||typeof panel.showModal!=='function')return;
  launch.setAttribute('aria-haspopup','dialog');
  launch.setAttribute('aria-controls',panel.id);
  launch.setAttribute('aria-expanded','false');
  launch.addEventListener('click',event=>{
    if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(panel.open){event.preventDefault();return;}
    try{panel.showModal();}catch{return;}
    event.preventDefault();
    launch.setAttribute('aria-expanded','true');
    close.focus();
  });
  close.addEventListener('click',()=>panel.close());
  panel.addEventListener('close',()=>{
    launch.setAttribute('aria-expanded','false');
    launch.focus({preventScroll:true});
  });
})();
