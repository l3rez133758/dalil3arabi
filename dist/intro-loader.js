/* Home-only, session-scoped wrapper for the supplied Connecting Worlds animation. */
(()=>{
  'use strict';
  const key='connecting-worlds-seen-v1',root=document.documentElement;
  try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1')}catch{return}
  const asset=new URL('connecting-worlds.html',document.currentScript.src);
  asset.search='?v=3';
  const style=document.createElement('style');
  style.textContent='html.cw-pending::after{content:"";position:fixed;inset:0;z-index:9998;background:#061711}html.cw-playing{overflow:hidden}#connecting-worlds{position:fixed;inset:0;z-index:9999;background:#061711;opacity:1;transition:opacity .7s ease}#connecting-worlds.cw-leaving{opacity:0;pointer-events:none}#connecting-worlds iframe{display:block;border:0;width:100%;height:100%}@media(prefers-reduced-motion:reduce){#connecting-worlds{transition:none}}';
  document.head.append(style);root.classList.add('cw-pending');
  let expired=false;
  let cleanup=()=>{expired=true;root.classList.remove('cw-pending','cw-playing')};
  const watchdog=setTimeout(()=>cleanup(),10000);
  addEventListener('DOMContentLoaded',()=>{
    if(expired)return;
    const host=document.createElement('div');host.id='connecting-worlds';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-label','Россия рядом / روسيا معك — Connecting Worlds');
    const frame=document.createElement('iframe');frame.title='Вступительная анимация / الرسوم الافتتاحية';frame.src=asset.href;
    const previous=document.activeElement;
    const siblings=[...document.body.children];
    const inertBefore=siblings.map(node=>node.inert);
    siblings.forEach(node=>node.inert=true);host.append(frame);document.body.append(host);root.classList.add('cw-playing');root.classList.remove('cw-pending');
    let finished=false;
    cleanup=()=>{
      if(finished)return;finished=true;clearTimeout(watchdog);removeEventListener('message',message);removeEventListener('keydown',escape);removeEventListener('pagehide',cleanup);
      host.classList.add('cw-leaving');root.classList.remove('cw-pending');
      const remove=()=>{host.remove();siblings.forEach((node,index)=>node.inert=inertBefore[index]);root.classList.remove('cw-playing');if(previous&&previous!==document.body)previous.focus({preventScroll:true});else document.querySelector('.wordmark')?.focus({preventScroll:true})};
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)remove();else setTimeout(remove,720);
    };
    const message=event=>{if(event.origin!==location.origin||event.source!==frame.contentWindow)return;if(event.data?.type==='connecting-worlds-choice')clearTimeout(watchdog);if(event.data?.type==='connecting-worlds-playing'){clearTimeout(watchdog);setTimeout(()=>cleanup(),12000)}if(event.data?.type==='connecting-worlds-finished')cleanup()};
    const escape=event=>{if(event.key==='Escape')cleanup()};
    addEventListener('message',message);addEventListener('keydown',escape);addEventListener('pagehide',cleanup);frame.addEventListener('error',cleanup);
  },{once:true});
})();
