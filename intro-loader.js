/* Home-only, session-scoped wrapper for the supplied Connecting Worlds animation. */
(()=>{
  'use strict';
  const key='connecting-worlds-seen-v1',root=document.documentElement;
  try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1')}catch{return}
  const asset=new URL('connecting-worlds.html',document.currentScript.src);
  asset.search='?v=4';
  const style=document.createElement('style');
  style.textContent='html.cw-pending::after{content:"";position:fixed;inset:0;z-index:2147483646;background:#061711}html.cw-playing,html.cw-playing body{overflow:hidden!important;overscroll-behavior:none}body.cw-playing{position:fixed!important;inset:0!important;width:100%!important;touch-action:none}#connecting-worlds{position:fixed!important;inset:0!important;z-index:2147483647;background:#061711;opacity:1;overflow:hidden;isolation:isolate;width:100vw;width:100dvw;height:100vh;height:100dvh;min-height:100svh;transition:opacity .7s ease}#connecting-worlds.cw-leaving{opacity:0;pointer-events:none}#connecting-worlds iframe{display:block;border:0;width:100%;height:100%;min-height:100dvh}@media(prefers-reduced-motion:reduce){#connecting-worlds{transition:none}}';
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
    const scrollY=window.scrollY,bodyStyle={position:document.body.style.position,top:document.body.style.top,width:document.body.style.width};
    const setViewport=()=>root.style.setProperty('--cw-viewport-height',`${(visualViewport?.height||innerHeight)}px`);setViewport();visualViewport?.addEventListener('resize',setViewport);
    siblings.forEach(node=>node.inert=true);host.append(frame);document.body.append(host);document.body.classList.add('cw-playing');document.body.style.top=`-${scrollY}px`;root.classList.add('cw-playing');root.classList.remove('cw-pending');
    let finished=false;
    cleanup=()=>{
      if(finished)return;finished=true;clearTimeout(watchdog);removeEventListener('message',message);removeEventListener('keydown',escape);removeEventListener('pagehide',cleanup);
      host.classList.add('cw-leaving');root.classList.remove('cw-pending');
      const remove=()=>{host.remove();siblings.forEach((node,index)=>node.inert=inertBefore[index]);document.body.classList.remove('cw-playing');document.body.style.position=bodyStyle.position;document.body.style.top=bodyStyle.top;document.body.style.width=bodyStyle.width;visualViewport?.removeEventListener('resize',setViewport);root.style.removeProperty('--cw-viewport-height');root.classList.remove('cw-playing');scrollTo(0,scrollY);if(previous&&previous!==document.body)previous.focus({preventScroll:true});else document.querySelector('.wordmark')?.focus({preventScroll:true})};
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)remove();else setTimeout(remove,720);
    };
    const message=event=>{if(event.origin!==location.origin||event.source!==frame.contentWindow)return;if(event.data?.type==='connecting-worlds-choice')clearTimeout(watchdog);if(event.data?.type==='connecting-worlds-playing'){clearTimeout(watchdog);setTimeout(()=>cleanup(),12000)}if(event.data?.type==='connecting-worlds-finished')cleanup()};
    const escape=event=>{if(event.key==='Escape')cleanup()};
    addEventListener('message',message);addEventListener('keydown',escape);addEventListener('pagehide',cleanup);frame.addEventListener('error',cleanup);
  },{once:true});
})();
