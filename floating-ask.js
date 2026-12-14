(()=> {
  'use strict';
  const launch=document.getElementById('floatingAskLaunch');
  const panel=document.getElementById('floatingAskPanel');
  const close=document.getElementById('floatingAskClose');
  if(!launch||!panel||!close||typeof panel.showModal!=='function'||launch.dataset.mraAskBound==='true')return;
  launch.dataset.mraAskBound='true';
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
  const start=document.getElementById('floatingAskStart');
  const conversation=document.getElementById('floatingAskConversation');
  const host=document.getElementById('floatingAskFrameHost');
  const status=document.getElementById('floatingAskLoadStatus');
  const back=document.getElementById('floatingAskBack');
  const intro=panel.querySelector('.mra-ask-intro');
  const topics=panel.querySelector('nav');
  let frame=null, watchdog=null;
  function resetConversation(restore=false){
    if(watchdog!==null){clearTimeout(watchdog);watchdog=null;}
    if(frame){frame.remove();frame=null;}
    if(!start||!conversation||!host||!status||!back||!intro||!topics)return;
    host.replaceChildren();status.textContent='';
    conversation.hidden=true;start.hidden=false;intro.hidden=false;topics.hidden=false;
    panel.classList.remove('is-conversation');
    if(restore)start.focus({preventScroll:true});
  }
  if(start&&conversation&&host&&status&&back&&intro&&topics&&!panel.hasAttribute('data-mra-full-page-only')){
    start.hidden=false;
    back.addEventListener('click',()=>resetConversation(true));
    start.addEventListener('click',()=>{
      if(frame)return;
      conversation.hidden=false;intro.hidden=true;topics.hidden=true;start.hidden=true;
      panel.classList.add('is-conversation');
      status.textContent='Loading the browser-based question interface…';
      back.focus({preventScroll:true});
      const child=document.createElement('iframe');
      child.title='Ask Razu AI — portfolio questions';
      child.setAttribute('sandbox','allow-scripts allow-same-origin');
      child.referrerPolicy='no-referrer';
      child.className='mra-ask-frame';
      child.hidden=true;
      frame=child;
      const fail=()=>{
        if(frame!==child)return;
        if(watchdog!==null){clearTimeout(watchdog);watchdog=null;}
        child.remove();frame=null;
        status.textContent='The embedded assistant is unavailable. Open the full assistant or return to the suggested questions.';
      };
      child.addEventListener('load',()=>{
        if(frame!==child)return;
        try{
          const doc=child.contentDocument;
          if(!doc||new URL(doc.URL).origin!==location.origin||new URL(doc.URL).pathname!==new URL('ask-razu.html',location.href).pathname)throw Error('Unexpected assistant route');
          const root=doc.documentElement;
          root.dataset.askEmbedded='true';
          for(const key of ['theme','mode','motion','textScale']){
            const value=document.documentElement.dataset[key];
            if(value)root.dataset[key]=value;
          }
          doc.addEventListener('keydown',event=>{
            if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();panel.close();}
          },true);
          // Source links are same-directory public HTML records. Do not
          // open arbitrary destinations, expose the question, or accept synthetic navigation.
          const publicDestination=link=>{
            const raw=link.getAttribute('href')||'';
            if(!/^[a-z0-9-]+\.html(?:\?(?:status=published|person=[a-z0-9-]+))?(?:#[a-z0-9-]+)?$/i.test(raw))return null;
            const url=new URL(raw,location.href);
            return url.origin===location.origin?url:null;
          };
          doc.addEventListener('click',event=>{
            const link=event.target.closest?.('a[href]');
            if(!link)return;
            event.preventDefault();
            if(!event.isTrusted||event.button!==0)return;
            const url=publicDestination(link);
            if(!url){
              status.textContent='This source is outside the embedded public record navigation scope. Open the full assistant to browse public records.';
              return;
            }
            location.assign(url.href);
          },true);
          doc.addEventListener('auxclick',event=>{
            if(event.target.closest?.('a[href]'))event.preventDefault();
          },true);
          const form=doc.getElementById('askForm');
          if(!form||form.dataset.ready!=='true')throw Error('Assistant not ready');
          // Keep native form submission prohibited by the sandbox. Forward only
          // user-initiated local UI events to the validated submit listener.
          const input=doc.getElementById('askInput');
          const send=doc.getElementById('askSend');
          if(!input||!send||send.disabled)throw Error('Question controls not ready');
          const reply=event=>{
            if(!event.isTrusted)return;
            event.preventDefault();
            if(!form.reportValidity())return;
            form.dispatchEvent(new child.contentWindow.Event('submit',{bubbles:true,cancelable:true}));
          };
          send.addEventListener('click',reply);
          input.addEventListener('keydown',event=>{
            if(event.key==='Enter'&&!event.isComposing&&event.keyCode!==229)reply(event);
          });
          // Derive context from the fixed page identifier, never the visitor URL.
          const pageId=document.body.dataset.page;
          child.contentWindow.MRA_ASK_SET_CONTEXT?.(pageId);
          clearTimeout(watchdog);watchdog=null;
          status.textContent='Ready. Answers use public portfolio records only.';
          child.hidden=false;
          doc.getElementById('askInput')?.focus({preventScroll:true});
        }catch{fail();}
      },{once:true});
      child.addEventListener('error',fail,{once:true});
      watchdog=setTimeout(fail,15000);
      child.src='ask-razu.html';
      host.append(child);
    });
  }
  close.addEventListener('click',()=>panel.close());
  panel.addEventListener('close',()=>{
    resetConversation();
    launch.setAttribute('aria-expanded','false');
    launch.focus({preventScroll:true});
  });
})();
