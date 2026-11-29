import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const loader=fs.readFileSync('dist/intro-loader.js','utf8');
function fixture(seen=false,reduced=false){
  const events={},timers=[],nodes=[],classes=new Set();
  const make=tag=>({tag,inert:false,style:{},attrs:{},children:[],classList:{add(...x){x.forEach(v=>classes.add(v))},remove(...x){x.forEach(v=>classes.delete(v))}},setAttribute(k,v){this.attrs[k]=v},append(...x){this.children.push(...x)},remove(){this.removed=true},focus(){this.focused=true}});
  const body=make('body'),main=make('main'),head=make('head');body.children=[main];
  const document={documentElement:make('html'),head,body,currentScript:{src:'https://example.org/portal/intro-loader.js'},activeElement:body,createElement(tag){const n=make(tag);if(tag==='iframe'){n.contentWindow={};n.addEventListener=()=>{}}nodes.push(n);return n},querySelector(){return main}};
  const session=new Map(seen?[['connecting-worlds-seen-v1','1']]:[]);
  const context={document,URL,location:{origin:'https://example.org'},sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)},matchMedia:()=>({matches:reduced}),setTimeout(fn,ms){timers.push({fn,ms});return timers.length},clearTimeout(id){if(timers[id-1])timers[id-1].off=true},addEventListener(k,fn){events[k]=fn},removeEventListener(k){delete events[k]}};
  vm.runInNewContext(loader,context);
  return {events,timers,nodes,classes,main,session,document};
}
const repeat=fixture(true);assert.equal(repeat.nodes.length,0,'Repeat visits must not create a frame');
const fresh=fixture();fresh.events.DOMContentLoaded();
const frame=fresh.nodes.find(n=>n.tag==='iframe'),host=fresh.nodes.find(n=>n.id==='connecting-worlds');
assert.equal(frame.src,'https://example.org/portal/connecting-worlds.html');assert.equal(fresh.main.inert,true);
fresh.events.message({origin:'https://evil.example',source:frame.contentWindow,data:{type:'connecting-worlds-finished'}});assert(!fresh.classes.has('cw-leaving'));
fresh.events.message({origin:'https://example.org',source:frame.contentWindow,data:{type:'connecting-worlds-finished'}});
assert(fresh.classes.has('cw-leaving'));fresh.timers.find(t=>t.ms===720).fn();assert(host.removed);assert(!fresh.main.inert);assert(!fresh.classes.has('cw-playing'));
const reduced=fixture(false,true);reduced.events.DOMContentLoaded();reduced.events.keydown({key:'Escape'});assert(reduced.nodes.find(n=>n.id==='connecting-worlds').removed);
const failed=fixture();failed.events.DOMContentLoaded();failed.timers[0].fn();failed.timers.find(t=>t.ms===720).fn();assert(!failed.main.inert);
const html=fs.readFileSync('dist/connecting-worlds.html','utf8'),script=html.match(/<script>([\s\S]*)<\/script>/)[1];new vm.Script(script);
assert(!html.includes('id="site"'));assert(!script.includes('https://'));assert(html.includes('تخطّي'));assert(script.includes('fh=fw*(k?1/2:2/3)'));
assert(script.includes('w<650?160:260'));assert(script.includes('w<650||!ready?1000/30:1000/60'));
assert(script.includes('if(REDUCED.matches){reduced()}else{init();'));
assert(fs.readFileSync('dist/index.html','utf8').includes('intro-loader.js?v=1'));
assert(!fs.readFileSync('dist/maps/index.html','utf8').includes('intro-loader.js'));
const delayed=fixture();delayed.timers[0].fn();delayed.events.DOMContentLoaded();assert(!delayed.nodes.some(n=>n.tag==='iframe'));
// Execute the supplied animation with WebGL unavailable and a small 2D canvas.
function animation(reducedMotion){
  const nodes=new Map(),calls={webgl:0,draw:0,messages:[]},images=[],raf=[],timers=[];
  const ctx=new Proxy({setTransform(){},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},getImageData(){return {width:4,height:2,data:new Uint8ClampedArray(32).fill(255)}},createRadialGradient(){return {addColorStop(){}}},drawImage(){calls.draw++}}, {get:(obj,key)=>obj[key]??(()=>{})});
  function node(){const classes=new Set();return {width:1,height:1,classList:{add(...x){x.forEach(v=>classes.add(v))},remove(...x){x.forEach(v=>classes.delete(v))},contains:x=>classes.has(x),toggle(x,on){if(on)classes.add(x);else classes.delete(x)}},setAttribute(){},focus(){},append(){},addEventListener(){},getContext(type){if(type==='webgl'){calls.webgl++;return null}return ctx}}}
  const doc={getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},createElement:node,addEventListener(){}};
  class Image {constructor(){this.width=4;this.height=2;this.naturalWidth=720;this.naturalHeight=480;this.complete=true;images.push(this)}set src(x){this.source=x}}
  vm.runInNewContext(script,{document:doc,Image,innerWidth:360,innerHeight:740,devicePixelRatio:3,performance:{now:()=>0},location:{origin:'https://example.org'},parent:{postMessage:m=>calls.messages.push(m)},console:{warn(){}},matchMedia:()=>({matches:reducedMotion,addEventListener(){}}),setTimeout:(fn,ms)=>{timers.push({fn,ms});return 1},clearTimeout(){},requestAnimationFrame:fn=>{raf.push(fn);return 1},cancelAnimationFrame(){},addEventListener(){},Float32Array,Math});
  images.forEach(im=>im.onload?.());
  if(!reducedMotion){for(const time of [100,2000,4000,5700]){raf.shift()?.(time)}}else timers.find(t=>t.ms===1400).fn();
  assert(calls.messages.some(m=>m.type==='connecting-worlds-finished'));
  if(reducedMotion)assert.equal(calls.webgl,0);else {assert(calls.webgl>0);assert(calls.draw>0)}
}
animation(false);animation(true);
console.log('Intro checks passed: session gate, scoped assets, trusted completion, fade and cleanup, Escape, timeout, reduced-motion path, CPU/mobile limits, local flag ratios.');
