from pathlib import Path
src=Path('index.html').read_text()
def seg(a,b):return src[src.index(a):src.index(b,src.index(a))]
s="""'use strict';
// Game rules and pixel art run in the standalone JavaScriptCore runtime.
// GTK owns the window, input, persistence and all rendering.
const """+seg('round=Math.round','function set(id')+seg('function clock(t)','function encode(buf)')
s=s.replace("matchMedia('(prefers-reduced-motion: reduce)').matches?2:30","30").replace('syncOptions()','').replace("let pages=new Map(),storageOK=true,lastSaveOK=false;","const pages=new Map();let archive=[];").replace("function pageKey(i,epoch=s.epoch){return KEY+'.'+epoch+'.'+i}",'')
s+="""const symbols='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function encode(buf){
 const bytes=new Uint8Array(buf);let out='';
 for(let i=0;i<bytes.length;i+=3){
  const n=bytes[i]<<16|bytes[i+1]<<8|bytes[i+2];
  out+=symbols[n>>>18]+symbols[n>>>12&63]+symbols[n>>>6&63]+symbols[n&63];
 }
 return out;
}
function decode(str){
 if(typeof str!=='string'||str.length!==BLOCK*STRIDE*4/3||/[^a-zA-Z0-9+/]/.test(str))throw Error('Invalid save page');
 const bytes=new Uint8Array(BLOCK*STRIDE);
 for(let i=0,j=0;i<str.length;i+=4){
  const v=symbols.indexOf(str[i])<<18|symbols.indexOf(str[i+1])<<12|symbols.indexOf(str[i+2])<<6|symbols.indexOf(str[i+3]);
  bytes[j++]=v>>>16;bytes[j++]=v>>>8;bytes[j++]=v;
 }
 return new DataView(bytes.buffer);
}
function getPage(i){
 if(pages.has(i))return pages.get(i);
 if(pages.size>=4)flushPages();
 const b={d:archive[i]?decode(archive[i]):new DataView(new ArrayBuffer(BLOCK*STRIDE)),dirty:false};
 pages.set(i,b);return b;
}
"""+seg('function storeRecord','function flushPages()')+"""
function flushPages(){
 for(const [i,p] of pages){
   if(p.dirty){archive[i]=encode(p.d.buffer);p.dirty=false}
   if(pages.size>2)pages.delete(i);
 }
}
function checkpoint(){tickClock();flushPages();s.saved=wall;return {game:s,archive}}
"""+seg('function validate(o)','function exportSave()')+"""
function validateSave(data){
 const o=validate(data.game);
"""+seg(' if(!Array.isArray(data.archive)','function useBackup(data)')+"""
function overtake(o){s=o;pages.clear();archive=[];logPos=logCount=0;eventID=-1;nextEvent=s.clock+70;}
function loadGame(data,imported=false){
 if(data){
  validateSave(data);overtake(data.game);archive=data.archive;catchUp(imported);
 }else{overtake(fresh());wall=Date.now();newBuild(true)}
 nextEvent=s.clock+70;lastThought=s.clock;
 log('Workspace ready / '+model(tier()));
}
"""+seg('function prestige()','function eventsTick()').replace('newBuild();save();if(lastSaveOK)clearArchive(old);refreshAll();','newBuild();')+"""
let message='',until=0,lastThought=-1;
function notice(title,msg,ms=3800){message=title+(msg?'  ·  '+msg.replaceAll('\\n','  ·  '):'');until=s.clock+ms/1000}
function advanceLive(){
 tickClock();
 if(!s.notices||s.clock>=expires)eventID=-1;
 if(s.notices&&s.clock>=nextEvent){
  eventID=floor(Math.random()*4);expires=s.clock+35;nextEvent=s.clock+94+Math.random()*106;
 }
 if(s.clock-lastThought>7){
  lastThought=s.clock;
  const thoughts=['Checking type constraints','Linking components','Rebuilding the asset cache','Profiling render time','Running regression tests','Resolving imports','Checking memory use','Compiling changes'];
  log(ready()?'Build staged / waiting for release':thoughts[hash(floor(s.clock))%thoughts.length]+' · '+integer(s.p.done/12)+' LOC');
 }
}
"""+seg('function claim()','// Sprite atlas.').replace("hide('event',true);",'')+"""
// Display lists. Static buffers are transferred to Cairo once per sprite generation.
let generation=0,serial=0,created=[];
class Paint {
 constructor(w,h,id){this.w=w;this.h=h;this.id=id;this.ops=[];this.globalAlpha=1}
 fillRect(x,y,w,h){this.ops.push([0,x,y,w,h,this.fillStyle,this.globalAlpha])}
 strokeRect(x,y,w,h){this.ops.push([1,x,y,w,h,this.strokeStyle,this.globalAlpha])}
 drawImage(image,x,y,w=image.w,h=image.h){this.ops.push([2,image.id,x,y,w,h,this.globalAlpha])}
 fillText(t,x,y){this.ops.push([3,t,x,y,this.fillStyle,this.globalAlpha])}
 strokeText(t,x,y){this.ops.push([4,t,x,y,this.strokeStyle,this.globalAlpha])}
 createRadialGradient(...a){return gradient(a)}
 createLinearGradient(...a){return gradient(a)}
}
function gradient(a){return {a,stops:[],addColorStop(p,color){this.stops.push([p,color])}}}
function surface(w,h){const b=new Paint(w,h,++serial);created.push([b.id,w,h,b.ops]);return b}
function context(b){return b}
const sc=new Paint(202,158,0),gc=new Paint(180,71,-1);
"""+seg('function rect(c,x','function paintIcons()')+seg('const palettes=','// HUD and panels.')
s=s.replace("if(lastX!==botX){$('robot').style.transform='translate3d('+botX+'px,0,0)';lastX=botX}","").replace('performance.now()/1000','s.clock').replace('c.clearRect(0,0,202,158);','')
s=s.replace('let generation=0,serial=0,created=[];', 'let serial=0,created=[];')
s=s.replace('let logPos=0,logCount=0,logDirty=true;', 'let logPos=0,logCount=0;').replace('logDirty=true;','')
s=s.replace('const old=s,next=fresh();','const next=fresh();')
Path('engine.js').write_text(s)
