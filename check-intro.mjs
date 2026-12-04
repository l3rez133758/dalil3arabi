import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const root=path.resolve(process.env.PORTAL_OUTPUT_ROOT || '.');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const loader=read('intro-loader.js');
function fixture(seen=false,reduced=false){
  const events={},timers=[],nodes=[],classes=new Set();
  const make=tag=>({tag,inert:false,style:{setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}},attrs:{},children:[],classList:{add(...x){x.forEach(v=>classes.add(v))},remove(...x){x.forEach(v=>classes.delete(v))}},setAttribute(k,v){this.attrs[k]=v},append(...x){this.children.push(...x)},remove(){this.removed=true},focus(){this.focused=true}});
  const body=make('body'),main=make('main'),head=make('head');body.children=[main];
  const document={documentElement:make('html'),head,body,currentScript:{src:'https://example.org/portal/intro-loader.js'},activeElement:body,createElement(tag){const n=make(tag);if(tag==='iframe'){n.contentWindow={};n.addEventListener=()=>{}}nodes.push(n);return n},querySelector(){return main}};
  const session=new Map(seen?[['connecting-worlds-seen-v1','1']]:[]);
  const context={document,URL,window:{scrollY:0},visualViewport:null,innerHeight:800,scrollTo(){},location:{origin:'https://example.org'},sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)},matchMedia:()=>({matches:reduced}),setTimeout(fn,ms){timers.push({fn,ms});return timers.length},clearTimeout(id){if(timers[id-1])timers[id-1].off=true},addEventListener(k,fn){events[k]=fn},removeEventListener(k){delete events[k]}};
  vm.runInNewContext(loader,context);
  return {events,timers,nodes,classes,main,session,document};
}
const repeat=fixture(true);assert.equal(repeat.nodes.length,0,'Repeat visits must not create a frame');
const fresh=fixture();fresh.events.DOMContentLoaded();
const frame=fresh.nodes.find(n=>n.tag==='iframe'),host=fresh.nodes.find(n=>n.id==='connecting-worlds');
assert.equal(frame.src,'https://example.org/portal/connecting-worlds.html?v=5');assert.equal(fresh.main.inert,true);
fresh.events.message({origin:'https://evil.example',source:frame.contentWindow,data:{type:'connecting-worlds-finished'}});assert(!fresh.classes.has('cw-leaving'));
fresh.events.message({origin:'https://example.org',source:frame.contentWindow,data:{type:'connecting-worlds-finished'}});
assert(fresh.classes.has('cw-leaving'));fresh.timers.find(t=>t.ms===720).fn();assert(host.removed);assert(!fresh.main.inert);assert(!fresh.classes.has('cw-playing'));
const reduced=fixture(false,true);reduced.events.DOMContentLoaded();reduced.events.keydown({key:'Escape'});assert(reduced.nodes.find(n=>n.id==='connecting-worlds').removed);
const failed=fixture();failed.events.DOMContentLoaded();failed.timers[0].fn();failed.timers.find(t=>t.ms===720).fn();assert(!failed.main.inert);
const html=read('connecting-worlds.html'),script=html.match(/<script>([\s\S]*)<\/script>/)[1];new vm.Script(script);
assert(!html.includes('id="site"'));assert(!script.includes('https://'));assert(html.includes('تخطّي'));assert(script.includes('fh=fw*.59'));
assert(script.includes('w<650?160:260'));assert(script.includes('w<650||!ready?1000/30:1000/60'));
assert(script.includes('function launch()'));
for(const prefix of ['', 'ar/']){
  assert(read(`${prefix}index.html`).includes('intro-loader.js?v=5'));
  assert(!read(`${prefix}maps/index.html`).includes('intro-loader.js'));
}
const delayed=fixture();delayed.timers[0].fn();delayed.events.DOMContentLoaded();assert(!delayed.nodes.some(n=>n.tag==='iframe'));
console.log('Session, exit, timeout and script checks passed. Animated modes require browser verification.');
