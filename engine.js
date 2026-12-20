'use strict';
const round=Math.round, floor=Math.floor, min=Math.min, max=Math.max,
 abs=Math.abs, exp=Math.exp, ln=Math.log, log2=Math.log2, sin=Math.sin, cos=Math.cos, sqrt=Math.sqrt,
 clamp=(x,lo=0,hi=1)=>max(lo,min(hi,x)), pad=(x,n=2)=>String(floor(x)).padStart(n,'0');
function clock(t){return pad(t/3600)+':'+pad(t/60%60)}
function duration(t){t=max(0,Math.ceil(t));return (t>=3600?floor(t/3600)+'h ':'')+pad(t/60%60)+'m '+pad(t%60)+'s'}
function hash(x){x=Math.imul(x^x>>>16,0x7feb352d);x=Math.imul(x^x>>>15,0x846ca68b);return (x^x>>>16)>>>0}
function rng(seed){let k=seed;return ()=>hash(k+=0x9e3779b9)/4294967296}
const Z=-1e100, TEN=Math.LN10, SUF=['','K','M','B','T','Qa','Qi','Sx','Sp','Oc','No','Dc','Ud','Dd','Td'];
function add(a,b){if(a<b){const t=a;a=b;b=t}return a-b>38?a:a+Math.log1p(exp(b-a))}
function sub(a,b){return a<=b?Z:a-b>38?a:a+ln(-Math.expm1(b-a))}
function cost(t){return t<2010?ln(floor(50*Math.pow(1.42,t-1))):ln(50)+(t-1)*ln(1.42)}
function burn(t){return t===1?Z:t<2300?ln(.05*Math.pow(1.36,t-2)):ln(.05)+(t-2)*ln(1.36)}
function fmt(l,money=false){
 if(l< -29)return money?'0.00':'0';
 let e=floor(l/TEN+1e-11);
 if(e<3){
  const n=exp(l);
  if(money&&n<.01)return n<.005?'0.00':'0.01';
  if(n<999.995)return money?n.toFixed(2):String(round(n));
  e=3;
 }
 let g=floor(e/3),m=exp(l-3*g*TEN);
 if(m>=999.95){g++;e=3*g;m=1}
 return g<SUF.length?Number(m.toFixed(m<10?2:1))+SUF[g]:Number(exp(l-e*TEN).toFixed(2))+'e'+e;
}
const usd=l=>'$'+fmt(l,true), num=n=>n<=0?'0':fmt(ln(n)), integer=n=>n<1e6?floor(n).toLocaleString('en-US'):num(n);
const families=['Local-Tiny','NanoCode','Llama-Dev','Qwen-Coder','Mistral-Large','DeepSeek-R','Grok-4','Codex-Pro','GPT-5','Gemini-Pro','Gemini-Ultra','Claude-Sonnet','Claude-Architect','Opus-5.5','Orion-X','Astra-5','Astra-6','Astra-6.3','Astra-Omega','Nova-Core','Hyperion-AI','Aether-9','Titan-AGI','Singularity-Core'],
 scales=['0.5B','3B','7B','32B','70B','405B','10T','∞-Qubit'],tags=['Quantized','Flash','Thinking','Reasoning','Agentic','6.3'];
function model(t){if(t===1)return 'Local-Tiny 0.5B';const i=t-1;return families[i%24]+' '+scales[floor(i/2)%8]+' '+tags[(i+floor(i/24))%6]+(i>=1152?' R'+(1+floor(i/1152)):'')}
const codes=['Local','Nano','Llama','Qwen','Mistral','DeepSeek','Grok','Codex','GPT5','GemPro','Gemini','Sonnet','Claude','Opus5.5','Orion','Astra5','Astra6','Astra6.3','Astra-Ω','Nova','Hyperion','Aether','Titan','Core'];
function shortModel(t){
 if(t===1)return model(t);
 const f=(t-1)%24,tag=tags[(t-1+floor((t-1)/24))%6],label=families[f]+' '+tag;
 return label.length<16?label:families[f];
}
const genres=['2D Platformer','Cyber Runner','Space Shooter','SaaS Analytics','Crypto DEX','Pixel RPG','Neural Visualizer'],
 prefixes=['Neon','Cobalt','Midnight','Hyper','Nova','Arc','Lunar','Flux','Azure','Echo','Nexus','Ember','Drift','Jade','Prism','Astro','Zen','Vector','Volt','Retro','Dusk','Solar','Ion','Orbit','Frost','Aero','Pulse','Pixel','Ruby','Helix','Coral','Indigo'],
 nouns=['Runner Leap Quest Ascent Rush Dash Trail Valley','Drive Runner Sprint Racer Rush Drift Alley Dash','Wing Armada Sector Strike Orbit Fleet Patrol Skies','Metrics Cloud Signal Atlas Scope Pulse Stack Labs','Swap Ledger Pool Vault Chain Curve Market Trade','Keep Quest Vale Relic Rune Wilds Castle Isles','Mind Net Cortex Synapse Wave Graph Node Brain'].map(x=>x.split(' ')),
 channels=['Local Repo','Itch.io','AppStore','Steam','Global Cloud'], gates=[1,2,5,12,25], reach=[1,1.15,1.32,1.5,1.75],
 scopes=[1,.94,1.06,1.16,1.22,1.3,1.12], tau=56, KEY='codefoundry.v1', AUTO=12;
function nameOf(p){return p.seed===hash(1)?'Neon Runner':prefixes[p.seed%32]+' '+nouns[p.g][(p.seed>>>7)%8]}
function fresh(){
 return {v:1,saved:Date.now(),clock:0,run:0,cash:ln(24),live:Z,gross:Z,spent:Z,top:1,pick:1,serial:0,count:0,epoch:Date.now().toString(36),
  up:[0,0,0,0,0,0,0],rule:false,cascade:false,cheap:1,autoBuy:false,auto:true,genre:-1,channel:-1,
  bugs:0,loc:0,savedTK:0,shipped:0,trained:0,rounds:0,burst:0,over:0,cool:0,viral:0,
  motion:30,scale:1,notices:true,p:null};
}
let s=fresh(),catching=false,offlineCash=Z,offlineBill=Z,offlineSwitches=0;
const trend=()=> (floor(s.clock/900)*3+2)%7,trendLeft=()=>900-s.clock%900;
function platform(){let i=4;while(gates[i]>s.top)i--;return s.channel<0?i:min(i,s.channel)}
const savings=()=>min(.9,.2*s.up[0]+.18*s.up[1]+.17*s.up[2]+.2*s.up[3]+.015*s.up[4]),
 compute=(b=s.trained)=>1+.22*Math.log10(1+b/10000),baseQ=(b=s.trained)=>min(24,3.8*Math.log10(1+b/10000)),
 starter=(b=s.trained)=>min(10,floor(Math.log10(1+b/1000))),power=t=>1+.13*log2(t)+.012*sqrt(t-1);
const tier=()=>s.cascade&&s.p.done<s.p.total*.8?min(s.cheap,s.pick):s.pick,
 speed=t=>240*power(t)*(1+(t===1?.15:.025)*s.up[4])*(1+.125*s.up[5])*compute()*(s.clock<s.burst?1.55:1)*(s.clock<s.over?1.8:1)/(1+.035*s.p.bugs),
 bill=t=>t===1?Z:burn(t)+Math.log1p(-savings()),
 quality=()=>clamp(s.p.quality-2*s.p.bugs,1,100),
 fraction=()=>s.p.done/s.p.total,ready=()=>s.p.end>=0;
const journal=Array.from({length:40},()=>({time:0,text:''}));
let logPos=0,logCount=0;
function log(str){
 if(catching)return;
 const item=journal[logPos];item.time=s.clock;item.text=str;logPos=(logPos+1)%journal.length;logCount=min(logCount+1,journal.length);
}
function newBuild(first=false){
 const seed=hash(++s.serial),g=first?0:s.genre===-2?trend():s.genre===-1?seed%7:s.genre;
 const size=first?1:scopes[g]*(.91+((seed>>>12)%19)/100);
 const scope=(1+.004*(s.top-1)+.07*sqrt(s.count)+.00085*s.count)*size;
 const total=12*round(3500*power(s.top)*scope),faults=max(2,7+floor(log2(scope+1))-floor(log2(s.top)/3)-s.up[2]);
 s.p={seed,g,total,done:0,end:-1,quality:18+baseQ()+min(30,3.4*log2(tierForStart())),bugs:0,faults,next:1,
  promo:0,work:Z,origin:s.top,start:s.clock};
 if(!catching)log('Scaffolding '+nameOf(s.p)+' / '+genres[g]);
}
function tierForStart(){return s.cascade?min(s.cheap,s.pick):s.pick}
function bugAt(p){return p.next>p.faults?Infinity:p.total*(p.next-.63+hash(p.seed+p.next)%46/100)/(p.faults+.28)}
function afford(l){return s.cash>=l-1e-12}
function pay(l){if(!afford(l))return false;s.cash=sub(s.cash,l);return true}
function failover(){
 if(s.pick===1)return;
 s.pick=1;s.cascade=false;
 if(catching)offlineSwitches++;else{log('Budget depleted. Local-Tiny online.');notice('Auto-local enabled','Your free model will finish the build.')}
}
function unlock(automatic=false){
 if(!pay(cost(s.top+1)))return;
 s.pick=++s.top;
 if(!catching){log('Unlocked '+model(s.top));notice('Tier '+s.top+' online',model(s.top));spark(152,94,'UP',1);}
 if(automatic&&s.cash===Z)failover();
}
function launchValue(){
 const p=s.p,t=platform(),q=quality(),trendFactor=trend()===p.g?3.5:1;
 const factor=(.17+.0135*q)*reach[t]*trendFactor*(1+.31*p.promo)*(1+.1*s.up[6])*(s.clock<s.viral?2:1)
  *(.86+.03*p.g)*min(1.2,1.07/Math.pow(1+log2(p.origin)/2.8,.57));
 return (p.done?p.work-ln(p.done):cost(tier()+1))+ln(factor);
}

const BLOCK=48,STRIDE=44;
const pages=new Map();let archive=[];

const symbols='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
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
function storeRecord(i,r){
 const page=getPage(floor(i/BLOCK)),d=page.d,j=(i%BLOCK)*STRIDE;
 d.setUint32(j,r.seed);d.setUint8(j+4,r.g);d.setUint8(j+5,r.channel);d.setUint8(j+6,r.q);d.setUint8(j+7,r.version);
 d.setUint32(j+8,r.tier);d.setFloat64(j+12,r.when);d.setFloat64(j+20,r.rate);d.setFloat64(j+28,r.banked);d.setFloat64(j+36,r.launch);
 page.dirty=true;
 if(i%BLOCK===BLOCK-1&&catching)flushPages();
}
function record(i){
 const d=getPage(floor(i/BLOCK)).d,j=(i%BLOCK)*STRIDE;
 return {seed:d.getUint32(j),g:d.getUint8(j+4),channel:d.getUint8(j+5),q:d.getUint8(j+6),version:d.getUint8(j+7),
  tier:d.getUint32(j+8),when:d.getFloat64(j+12),rate:d.getFloat64(j+20),banked:d.getFloat64(j+28),launch:d.getFloat64(j+36)};
}

function flushPages(){
 for(const [i,p] of pages){
   if(p.dirty){archive[i]=encode(p.d.buffer);p.dirty=false}
   if(pages.size>2)pages.delete(i);
 }
}
function checkpoint(){tickClock();flushPages();s.saved=wall;return {game:s,archive}}
function validate(o){
 const bounded=(a,b,c)=>Number.isFinite(a)&&a>=b&&a<=c;
 const int=(a,b,c)=>Number.isInteger(a)&&bounded(a,b,c);
 if(!o||o.v!==1||!o.p||!/^[a-z0-9]{1,24}$/.test(o.epoch)||!int(o.top,1,1e7)||!int(o.pick,1,o.top)||!int(o.cheap,1,o.top)||
 !int(o.genre,-2,6)||!int(o.channel,-1,4)||!int(o.count,0,1e6)||!int(o.serial,1,4294967295)||!int(o.p.g,0,6)||
 !int(o.p.seed,0,4294967295)||!bounded(o.p.total,12,1e18)||!bounded(o.p.done,0,o.p.total)||!int(o.p.origin,1,o.top)||
 !int(o.p.faults,1,100)||!int(o.p.next,1,o.p.faults+1)||!int(o.p.bugs,0,101)||!bounded(o.p.end,-1,o.clock)||
 (o.p.end>=0)!==(o.p.done===o.p.total)||!bounded(o.saved,0,Date.now()+86400000)||!bounded(o.clock,0,1e12)||
 ![.85,1,1.25,1.5].includes(o.scale)||![2,15,30,60].includes(o.motion)||
 !Array.isArray(o.up)||o.up.length!==7||o.up.some((n,i)=>!int(n,0,[1,1,1,1,10,8,6][i])))throw Error('Invalid save');
 const schema=fresh();
 for(const key of Object.keys(schema))if(key!=='p'&&(typeof o[key]!==typeof schema[key]||typeof schema[key]==='number'&&!bounded(o[key],Z,1e30)))throw Error('Invalid values');
 for(const k of ['quality','work','promo','start'])if(!Number.isFinite(o.p[k]))throw Error('Invalid build');
 if(!bounded(o.trained,0,1e28)||!bounded(o.run,0,o.clock)||!int(o.p.promo,0,3))throw Error('Invalid progress');
 return o;
}

function validateSave(data){
 const o=validate(data.game);
 if(!Array.isArray(data.archive)||data.archive.length!==Math.ceil(o.count/BLOCK))throw Error('Incomplete archive');
 data.archive.forEach((v,k)=>{
  const d=decode(v);
  for(let i=0;i<min(BLOCK,o.count-k*BLOCK);i++){
   const j=i*STRIDE;
   if(d.getUint8(j+4)>6||d.getUint8(j+5)>4||d.getUint8(j+6)>100)throw Error('Invalid release');
   for(let z=12;z<=36;z+=8)if(!Number.isFinite(d.getFloat64(j+z)))throw Error('Invalid income');
  }
 });
 return data;
}

function overtake(o){s=o;pages.clear();archive=[];logPos=logCount=0;eventID=-1;nextEvent=s.clock+70;}
function loadGame(data,imported=false){
 if(data){
  validateSave(data);overtake(data.game);archive=data.archive;catchUp(imported);
 }else{overtake(fresh());wall=Date.now();newBuild(true)}
 nextEvent=s.clock+70;lastThought=s.clock;
 log('Workspace ready / '+model(tier()));
}
function prestige(){
 if(s.top<50)return;
 const next=fresh();
 for(const k of ['clock','loc','savedTK','shipped','bugs','gross','spent','serial','scale','motion','notices','auto'])next[k]=s[k];
 next.trained=s.loc;next.rounds=s.rounds+1;next.up[4]=starter(next.trained);
 overtake(next);newBuild();
 notice('Foundation model trained','Compute ×'+compute().toFixed(2)+' · GPU level '+s.up[4]);
}
function integral(rate,dt){return dt<=0||rate===Z?Z:rate+ln(-tau*Math.expm1(-dt/tau))}
function publish(){
 if(!ready())return;
 const p=s.p,launch=launchValue(),rate=launch-ln(tau),ch=platform();
 storeRecord(s.count,{seed:p.seed,g:p.g,channel:ch,q:round(quality()),version:1,tier:p.origin,when:s.clock,rate,banked:Z,launch});
 s.live=add(s.live,rate);s.count++;s.shipped++;
 if(!catching){log(nameOf(p)+' → '+channels[ch]+' / +'+usd(rate)+'/s');notice('Shipped · '+nameOf(p),channels[ch]+'  ·  +'+usd(rate)+'/s launch spike');spark(135,91,'SHIP',1)}
 if(s.autoBuy&&s.cash>=cost(s.top+1)+ln(1.12))unlock(true);
 newBuild();
}
function reviveCost(r,update){return r.launch+ln(update?.26:.14)}
function revive(i,update){
 if(i<0||i>=s.count)return;
 const r=record(i),price=reviveCost(r,update),dt=s.clock-r.when;
 if((update&&r.version>=2)||(!update&&dt<90)||!pay(price))return;
 r.banked=add(r.banked,integral(r.rate,dt));
 const spike=r.launch-ln(tau)+ln((update?.92:.4)*(trend()===r.g?1.32:1));
 r.rate=add(r.rate-dt/tau,spike);r.when=s.clock;if(update)r.version=2;
 storeRecord(i,r);s.live=add(s.live,spike);
 notice(nameOf(r)+(update?' v2.0 released':' · Ads running'),'+'+usd(spike)+'/s · hype renewed');log('Renewed demand for '+nameOf(r));
}
function promotePrice(){return cost(s.p.origin+1)+ln(.08*Math.pow(1.65,s.p.promo))}
function promote(){
 if(s.p.promo===3){notice('Fully promoted','This project has all three launch bonuses.');return}
 const price=promotePrice();
 if(!pay(price)){notice('Promotion needs '+usd(price),'Release apps to earn more cash.');return}
 s.p.promo++;spark(146,92,'-'+usd(price),2);log('Launch reach +31%');
 notice('Campaign '+s.p.promo+' / 3','Launch bonus +'+31*s.p.promo+'% · spent '+usd(price));
}
function debug(){
 const p=s.p;
 if(!p.bugs){notice('No open bugs','Watch for ERR! to debug and accelerate your build.');return}
 const n=p.bugs;s.bugs+=n;p.bugs=0;p.quality+=5.5*n;s.burst=s.clock+12;
 spark(botX+44,65,'+'+n+' FIX',1);log('Patched '+n+' fault'+(n>1?'s':'')+' / 12s turbo');
}
function overclock(){
 if(s.cool>s.clock){notice('Cooling down','Overclock available in '+Math.ceil(s.cool-s.clock)+'s.');return}
 s.over=s.clock+20;s.cool=s.clock+65;spark(150,90,'1.8x',0);log('Thermals stabilized / 20s overclock');
 notice('Overclock · 1.8× speed','Cooling boost active for 20 seconds.');
}
function advance(seconds){
 const until=s.clock+max(0,seconds);
 while(s.clock<until){
  const p=s.p,busy=!ready(),t=tier(),rate=busy?speed(t):0,drain=busy?bill(t):Z;
  if(busy&&t>1&&s.cash===Z){failover();continue}
  let dt=until-s.clock,limit=Infinity;
  if(busy){
   limit=min(p.total,bugAt(p),p.done<.8*p.total?.8*p.total:Infinity);
   dt=min(dt,(limit-p.done)/rate);
   if(s.burst>s.clock)dt=min(dt,s.burst-s.clock);
   if(s.over>s.clock)dt=min(dt,s.over-s.clock);
  }else if(s.auto)dt=min(dt,max(0,p.end+AUTO-s.clock));
  let broke=false;
  if(drain!==Z&&dt>0&&add(s.cash,integral(s.live,dt))<=drain+ln(dt)){
   let lo=0,hi=dt;
   for(let j=0;j<52;j++){const m=(lo+hi)*.5;if(add(s.cash,integral(s.live,m))>drain+ln(m))lo=m;else hi=m}
   dt=hi;broke=true;
  }
  const revenue=integral(s.live,dt),expense=drain===Z||dt<=0?Z:drain+ln(dt);
  s.cash=broke?Z:sub(add(s.cash,revenue),expense);
  s.gross=add(s.gross,revenue);s.spent=add(s.spent,expense);
  if(catching){offlineCash=add(offlineCash,revenue);offlineBill=add(offlineBill,expense)}
  if(s.live!==Z)s.live-=dt/tau;
  const before=s.clock;s.clock+=dt;s.run+=dt;
  if(busy){
   const prev=p.done,polish=prev>=p.total*.8;
   p.done=min(limit,prev+rate*dt);
   if(limit-p.done<max(1e-7,rate*1e-8))p.done=limit;
   const work=p.done-prev;
   if(work>0){
    p.work=add(p.work,ln(work)+add(cost(t+1)+ln(.73),cost(p.origin+1)+ln(.27)));
    s.loc+=work/12;s.savedTK+=work*savings();
    if(s.cascade&&!polish&&t<s.pick)s.savedTK+=work*(1-savings())*(1-exp(burn(t)-burn(s.pick)));
    p.quality+=work/p.total*(24+min(34,3*log2(t))+(polish?min(80,10*log2(t)):0)+s.up[2]*4);
   }
   if(p.done>=bugAt(p)){p.next++;p.bugs++;if(s.auto&&s.up[2]>=1){debug();}else if(!catching){log('ERR! Test failed / debug to patch');spark(botX+42,62,'ERR!',3)}}
   if(s.auto&&s.up[4]>=3&&s.clock>=s.cool){overclock();}
   if(p.done===p.total){p.end=s.clock;if(!catching)log('Build complete / ready to publish')}
  }else if(s.auto&&s.clock>=p.end+AUTO-1e-7)publish();
  if(broke)failover();
  if(before===s.clock&&dt>0&&until-before<1e-8)break;
 }
}
let wall=Date.now();
function catchUp(imported=false){
 const now=Date.now(),gap=max(0,(now-s.saved)/1000),previous=s.shipped,lines=s.loc;
 catching=true;offlineCash=offlineBill=Z;offlineSwitches=0;advance(gap);catching=false;wall=now;
 if(gap>2||imported){
  notice(imported?'Save restored':'Welcome Back — Offline Summary',
    duration(gap)+'  ·  '+(s.shipped-previous)+' shipped  ·  +'+integer(s.loc-lines)+' LOC\nEarned '+usd(offlineCash)+'  ·  Spent '+usd(offlineBill)+(offlineSwitches?'  ·  Auto-local ×'+offlineSwitches:'')+(ready()?'  ·  Ready to publish':''),9000);
  log('Restored '+duration(gap)+' / '+(s.shipped-previous)+' new releases');
 }
}
function tickClock(){
 const now=Date.now(),elapsed=(now-wall)/1000;wall=now;
 if(elapsed>25){s.saved=now-elapsed*1000;catchUp()}else if(elapsed>0)advance(elapsed);
}
const perks=[
 ['Prompt Caching','Reuse repeated prompts · −20% burn',1,12],
 ['Context Compression','Pack context windows · −18% burn',1,42],
 ['Spec-Driven Prompts','Fewer bugs, +4 quality · −17% burn',1,125],
 ['Local GPU Clusters','Batch inference · −20% burn',1,460],
 ['Local GPU','+15% local speed, +2.5% API speed and −1.5% burn per level',10,22],
 ['Parallel agents','+12.5% throughput per level on all models',8,65],
 ['Marketing studio','+10% launch payout per level across all genres',6,85]
];
const perkPrice=i=>ln(perks[i][3])+s.up[i]*ln([1,1,1,1,2.7,3.8,4.2][i]);
function buyPerk(i){if(s.up[i]>=perks[i][2]||!pay(perkPrice(i)))return;s.up[i]++;log(perks[i][0]+' online');notice(perks[i][0],'Installed · '+perks[i][1]);spark(146,88,'UP',1)}
const events=['Viral Post · Claim 2× launch hype','Zero-Day Exploit · Patch & boost quality','GPU Thermal Spike · Restore overclock','Angel Investor Offer · Accept funding','AI Hackathon · +55% speed for 45s','Tech Media Feature · +15 quality & hype'];
let eventID=-1,nextEvent=0,expires=0;

let message='',until=0,lastThought=-1;
function notice(title,msg,ms=3800){message=title+(msg?'  ·  '+msg.replaceAll('\n','  ·  '):'');until=s.clock+ms/1000}
function advanceLive(){
 tickClock();
 if(!s.notices||s.clock>=expires)eventID=-1;
 if(s.notices&&s.clock>=nextEvent){
  eventID=floor(Math.random()*events.length);expires=s.clock+35;nextEvent=s.clock+94+Math.random()*106;
 }
 if(s.clock-lastThought>7){
  lastThought=s.clock;
  const g=genres[s.p.g],m=shortModel(tier());
  const thoughts=['Checking type constraints','Linking '+g+' components','Rebuilding the asset cache','Profiling '+g+' render time','Running regression tests',m+': resolving imports','Checking memory use',m+': compiling changes'];
  log(ready()?'Build staged / waiting for release':thoughts[hash(floor(s.clock))%thoughts.length]+' · '+integer(s.p.done/12)+' LOC');
 }
}
function claim(){
 if(eventID<0||s.clock>expires)return;
 const i=eventID;eventID=-1;
 if(i===0){s.viral=s.clock+max(240,(s.p.total-s.p.done)/speed(tier())*1.5+30);notice('Viral post shared','2× hype for launches over the next '+duration(s.viral-s.clock))}
 if(i===1){if(s.p.bugs)debug();s.p.quality+=9;notice('Security patch shipped','+9 project quality')}
 if(i===2){s.cool=s.clock;overclock();s.over+=15;notice('Thermal spike resolved','35 seconds of overclock')}
 if(i===3){const amount=cost(s.top+1)+ln(.32);s.cash=add(s.cash,amount);notice('Funding secured','+'+usd(amount));spark(122,98,'+'+usd(amount),1)}
 if(i===4){s.burst=max(s.burst,s.clock+45);notice('AI Hackathon','+55% build speed for 45 seconds');spark(botX+44,65,'HACK',1)}
 if(i===5){s.p.quality+=15;s.viral=max(s.viral,s.clock+180);notice('Tech Media Feature','+15 quality & 2× hype for 3m');spark(146,88,'HYPE',1)}
 log(events[i].split(' ·')[0]+' resolved');
}


let serial=0,created=[];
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
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
function line(c,x,y,x1,y1,col,size=1){
 x=round(x);y=round(y);x1=round(x1);y1=round(y1);
 let dx=abs(x1-x),sx=x<x1?1:-1,dy=-abs(y1-y),sy=y<y1?1:-1,err=dx+dy;
 c.fillStyle=col;
 for(;;){c.fillRect(x,y,size,size);if(x===x1&&y===y1)break;const e2=err*2;if(e2>=dy){err+=dy;x+=sx}if(e2<=dx){err+=dx;y+=sy}}
}
function bevel(c,x,y,w,h,body,hi,lo,edge='#080f1c'){
 const r=(a,b,d,e,f)=>rect(c,x+a,y+b,d,e,f);
 r(2,0,w-4,h,edge);r(0,2,w,h-4,edge);r(1,1,w-2,h-2,edge);
 r(2,1,w-4,h-2,body);r(1,2,w-2,h-4,body);r(2,1,w-4,1,hi);r(1,2,1,h-4,hi);
 r(w-2,2,1,h-4,lo);r(2,h-2,w-4,1,lo);
}
const glyphs={A:'0e11111f111111',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',H:'1111111f111111',I:'0e04040404040e',K:'11121418141211',L:'1010101010101f',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e','!':'04040404040004'};
const states=['NULL','THINK','CODE','ERR!','IDLE','SHIP'];
function display(word,ink){
 const canvas=surface(52,32),c=context(canvas);c.fillStyle='#061521';c.fillRect(0,0,52,32);
 const g=c.createRadialGradient(25,15,2,25,15,29);g.addColorStop(0,ink+'39');g.addColorStop(1,'#0c182200');c.fillStyle=g;c.fillRect(0,0,52,32);
 const width=word.length===5?9:11,start=floor((53-width*word.length)/2);
 c.shadowColor=ink;c.shadowBlur=3;
 for(let j=0;j<word.length;j++){
  const rows=glyphs[word[j]];
  for(let y=0;y<7;y++)for(let x=0;x<5;x++)if(parseInt(rows.slice(y*2,y*2+2),16)&(16>>x)){
   const a=floor(x*width/6),b=floor((x+1)*width/6);
   rect(c,start+j*width+a,10+y*2,max(1,b-a),2,ink);
  }
 }
 c.shadowBlur=0;for(let i=1;i<32;i+=2)rect(c,0,i,52,1,'#06172c32');
 rect(c,2,2,6,1,'#ffffff3b');rect(c,2,3,1,3,'#ffffff3b');rect(c,47,27,3,1,'#ffffff21');
 return canvas;
}
const iconData={
 fix:['.......11..','......111..','......1111.','......11111','.....11111.','....11.....','...11......','..11.......','.111.......','111........','.1.........'],
 horn:['.........11','.......1111','....1111..1','.111111...1','111111....1','111111....1','.111111...1','..11..11111','..11.....11','...11......','...11......'],
 ship:['........111','......11111','.....111.11','....111111.','.11111111..','11111111...','..111111...','...11111...','.1...11....','11...1.....','1..........'],
 expand:['......11111','.........11','........111','.......11.1','......11..1','...........','1..11......','1.11.......','111........','11.........','11111......'],
 plus:['.....1.....','.....1.....','.....1.....','.....1.....','.....1.....','11111111111','.....1.....','.....1.....','.....1.....','.....1.....','.....1.....'],
 gear:['....111....','.1.11111.1.','..1111111..','.111...111.','111.....111','111.....111','111.....111','.111...111.','..1111111..','.1.11111.1.','....111....']
};
const palettes=[['#39495d','#667c93','#253144','#80f4cb','#5fd8ed'],['#303d5c','#7087aa','#1c233a','#79fff1','#76a5ff'],['#423660','#997ccc','#251e40','#b5ffff','#c582ff'],['#204953','#55a69f','#132d3c','#71ffcd','#ffcf75'],['#584056','#c58a98','#2e2339','#ffbde4','#77e8ff'],['#384061','#839edf','#1e2544','#fff083','#85caff']];
const edge='#0a111d',shade='#172030';
let stage=-1,bots=[],rack,displays=[],wire=[],accent,neon;
function makeBot(frame,pal,lv){
 const buf=surface(48,77),c=context(buf),[mid,light,low,a,b]=pal;
 const r=(x,y,w,h,col)=>rect(c,x,y,w,h,col),block=(x,y,w,h)=>bevel(c,x,y,w,h,mid,light,low);
 const path=[[23,23],[23,17],[16,13],[15,9],[17,5],[21,3],[26,3],[30,5],[32,9]];
 for(let i=1;i<path.length;i++){
  const v=path[i-1],z=path[i];line(c,v[0]-1,v[1]-1,z[0]-1,z[1]-1,edge,4);
 }
 for(let i=1;i<path.length;i++){
  const v=path[i-1],z=path[i];line(c,v[0],v[1],z[0],z[1],mid,2);line(c,v[0],v[1],z[0],z[1],light);
 }
 block(19,20,11,5);r(22,20,5,1,light);
 if(lv){r(31,8,4,4,low);r(32,9,2,2,a);r(11,14,2,7,b);r(10,13,4,3,low);r(11,13,2,2,b)}
 if(lv>=2){for(let i=0;i<2;i++){const x=i?37:7;r(x,59,3,10,b);r(x-1,61,5,6,light);r(x,62,3,4,a)}}
 for(let i=0;i<2;i++){
  const x=i?25:14,dy=frame===i+1?-2:0;
  if(lv<2){block(x,67,8,9+dy);r(x+1,73+dy,6,2,shade);r(x+2,74+dy,4,1,light);r(x+1,69,6,2,low)}
  else{block(x,66,8,6);r(x+1,70,6,1,b);r(x+2,71,4,1,a)}
  const ax=i?33:9,ay=57+(frame===i+1?1:0);
  block(ax,ay,6,8);block(ax+(i?2:-2),ay+4,6,7);r(ax+(i?3:-1),ay+9,4,2,shade);
  r(ax+(i?3:0),ay+5,3,1,light);
 }
 block(13,54,22,17);r(14,55,3,14,low);r(18,56,14,1,shade);r(16,54,16,3,shade);
 r(19,59,11,9,low);r(20,59,9,1,light);r(20,60,9,7,'#22364a');
 if(lv<2){
  r(23,60,5,1,b);r(21,62,1,4,b);r(28,61,1,4,b);r(22,66,5,1,b);r(22,61,1,1,b);r(27,65,1,1,b);
  line(c,21,67,29,60,b);r(26,62,1,1,'#d4ffff');
 }else{for(let k=0;k<5;k++)r(22+k,63-abs(k-2),1,1+abs(k-2)*2,b);r(23,62,3,3,a)}
 block(1,32,8,14);block(40,32,7,14);r(2,35,1,7,light);r(44,34,1,9,light);
 block(4,23,39,32);r(6,25,8,28,low);r(6,25,6,1,light);r(5,28,1,20,mid);
 block(10,22,34,33);r(11,25,1,25,light);r(13,23,27,1,'#94a9b8');
 r(12,25,30,26,shade);r(13,24,28,28,shade);r(14,25,26,26,edge);r(13,27,28,21,edge);
 r(14,51,27,1,mid);r(14,52,26,1,light);r(15,26,3,1,'#455a72');r(37,26,2,1,'#455a72');
 for(let i=0;i<4;i++)r(7,29+i*2,2,1,shade);
 if(lv===0){r(6,48,2,2,'#825548');r(7,49,2,2,'#674139');r(12,52,2,1,'#9b6c4a');r(38,53,2,1,'#8e6042')}
 else{r(7,30,1,15,b);r(14,23,14,1,a);r(40,49,1,3,b);r(35,52,5,1,a);r(14,69,4,1,a)}
 if(lv>=2){r(4,26,3,4,b);r(5,24,3,3,a);r(38,21,4,3,b);r(39,20,2,3,a);r(42,25,1,22,b)}
 return buf;
}
function makeRack(pal,lv){
 const buf=surface(36,41),c=context(buf),[mid,light,low,a,b]=pal;
 const r=(x,y,w,h,col)=>rect(c,x,y,w,h,col);
 r(2,38,5,3,edge);r(20,38,5,3,edge);r(30,38,4,3,edge);
 bevel(c,1,1,34,39,mid,light,low);r(2,2,31,1,light);r(3,3,20,35,shade);r(24,3,9,35,low);r(23,2,1,36,edge);
 for(let i=0;i<4;i++){
  const y=4+i*6;r(4,y,18,5,mid);r(4,y,18,1,light);r(5,y+1,16,3,low);r(6,y+2,8,1,edge);r(6,y+2,1,1,b);r(8,y+2,1,1,a);
  r(17,y+2,1,1,i%2?a:'#e4ae82');r(19,y+2,1,1,a);
 }
 r(4,28,18,9,mid);r(5,29,16,7,low);
 for(let i=0;i<6;i++)r(6+i*2,30,1,5,edge);
 r(18,30,2,1,b);r(18,33,2,1,'#faad78');
 for(let i=0;i<(lv?2:1);i++){
  const y=6+i*12;r(25,y,7,10,edge);r(26,y-1,5,12,edge);r(26,y+1,5,8,light);r(25,y+3,7,4,mid);
  r(27,y+2,3,6,shade);r(26,y+3,5,4,low);r(28,y+4,1,2,a);
 }
 for(let i=0;i<4;i++)r(26,29+i*2,6,1,edge);
 if(lv){r(2,2,20,1,b);r(33,4,1,32,a);r(5,37,17,1,b)}
 if(lv>=2){r(2,1,32,1,a);r(3,38,30,1,b);for(let y=3;y<38;y+=3)r(2,y,32,1,'#8cefff49')}
 return buf;
}
function machineStage(){
 const lv=floor(s.top/25);if(lv===stage)return;
 stage=lv;const pal=palettes[lv<2?lv:2+(lv-2)%4];accent=pal[3];neon=pal[4];
 bots=[0,1,2].map(n=>makeBot(n,pal,lv));rack=makeRack(pal,lv);
 displays=states.map((x,i)=>display(x,i===3?'#ff808c':i===5?'#ffdc84':accent));
 wire=Array.from({length:17},(_,j)=>{
  const buf=surface(66,33),c=context(buf);
  const pts=[[j,20],[j+4,25],[j+9,26],[j+14,23],[j+16,13],[23,9],[27,8]];
  for(let i=1;i<pts.length;i++)line(c,pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],edge,3);
  for(let i=1;i<pts.length;i++)line(c,pts[i-1][0]+1,pts[i-1][1]+1,pts[i][0]+1,pts[i][1]+1,lv?neon:'#495569');
  return buf;
 });
}
const fxColors=['#84f7ff','#8dffc1','#ffca78','#ff868e'],floaters=Array.from({length:12},()=>({start:-99,x:0,y:0,text:'',color:0})),
 bits=Array.from({length:64},()=>({start:-99,x:0,y:0,vx:0,vy:0,color:0}));
let bi=0,fi=0,botX=0,lastX=-1,lastFloat=-1,renderTime=0;
function floating(x,y,text,color){
 const f=floaters[fi++%floaters.length];f.start=s.clock;f.x=x;f.y=y;f.text=text;f.color=color;
}
function spark(x,y,text,color){
 floating(x,y,text,color);
 for(let j=0;j<13;j++){
  const a=bits[bi++%bits.length];a.x=x;a.y=y;a.vx=90*Math.random()-45;a.vy=-20-60*Math.random();a.start=s.clock;a.color=color;
 }
}
function drawMachine(t){
 machineStage();const c=sc;
 const travel=t%22,phase=travel<4?0:travel<7?(travel-4)/3:travel<13?1:travel<16?(16-travel)/3:0;
 const index=round(14*phase),moving=phase>0&&phase<1;
 botX=2+2*index;
 
 const lev=stage>=2,dy=lev?-6+round(2*sin(t*3)):moving?floor(t*8)%2:round(sin(t*2)*.65),
  ry=lev?-6+round(2*sin(t*2.7)):0,atRack=index>11;
 rect(c,botX+10,151,72,4,'#06142139');rect(c,botX+19,150,51,5,'#08101b50');
 rect(c,119,151,76,4,'#06142142');
 if(!lev)c.drawImage(wire[index],74,98,132,66);
 else{for(let i=0;i<4;i++){rect(c,botX+26+i*7,140+dy+floor(t*24+i*3)%10,3,3,neon);rect(c,129+i*15,148+ry,7,1,accent)}}
 c.drawImage(bots[moving?1+floor(t*6)%2:0],botX,dy,96,154);
 const state=ready()?(s.auto||s.clock-s.p.end<5?5:4):s.p.bugs?3:s.clock-s.p.start<1.6?0:moving||atRack&&t%4<1?1:2;
 c.drawImage(displays[state],botX+28,60+dy);
 rect(c,botX+28,60+dy+floor(t*19)%31,52,1,'#acfff51a');
 if(t%1.3<.8||s.clock<s.over){
  const k=2*floor(t*5)%4;rect(c,botX+75+k,15+dy,5,2,'#fff99f');rect(c,botX+71,10+dy-k,2,3,accent);
  rect(c,botX+74,21+dy+k,2,2,neon);rect(c,botX+77,24+dy+k,2,2,neon);
 }
 c.drawImage(rack,120,72+ry,72,82);
 for(let j=0;j<4;j++){
  const x=156,y=84+12*j+ry;
  rect(c,x,y,4,2,floor(t*3.1+j*1.7)%4===1?'#253348':j===1?'#ffb485':accent);
 }
 for(let j=0;j<(stage?2:1);j++){
  const cx=176,cy=93+j*24+ry;
  for(let n=0;n<3;n++){const a=t*(s.over>s.clock?11:5)+n*2.094;line(c,cx,cy,cx+3*cos(a),cy+6*sin(a),stage?neon:'#7e94a9',2)}
 }
 const over=s.clock<s.over;
 rect(c,176,122+ry,3,3,over?accent:floor(t*4)%3?'#6ef5ff':'#276b85');
 if(over||lev){rect(c,122,74+ry,68,1,accent);rect(c,122,77+ry+floor(t*36)%70,68,1,'#7df6ffab')}
 for(let j=0;j<14;j++){
  const n=hash(j+16),y=(t*(10+n%15)+n%48)%42;
  c.globalAlpha=sin(y/42*Math.PI)*.8;
  rect(c,129+n%48,71-y,n%3?2:5+n%10,2,j%2?neon:accent);
 }
 c.globalAlpha=1;
 if(!ready()&&t-lastFloat>1.55){lastFloat=t;floating(129+hash(floor(t))%36,63,'+'+round(speed(tier())/12)+' LOC',1)}
 for(let i=0;i<bits.length;i++){
  const a=bits[i],d=t-a.start;if(d<0||d>1)continue;c.globalAlpha=1-d;
  rect(c,a.x+d*a.vx,a.y+d*a.vy+50*d*d,2,2,fxColors[a.color]);
 }
 c.font='bold 11px monospace';c.textAlign='center';c.lineWidth=2;
 for(let i=0;i<floaters.length;i++){
  const f=floaters[i],d=t-f.start;if(d<0||d>1.6)continue;
  const y=round(f.y-d*26);c.globalAlpha=min(1,(1.6-d)*1.5);c.strokeStyle='#142332a6';c.strokeText(f.text,f.x,y);
  c.fillStyle=fxColors[f.color];c.fillText(f.text,f.x,y);
 }
 c.globalAlpha=1;
}

const themes=[
 ['#19243f','#377092','#193854','#14273f','#72f7be','#9666b0','#ffcc57'],
 ['#231c4d','#74508c','#352d61','#201e47','#65f7ff','#b34da2','#ffe287'],
 ['#0f233e','#195579','#123554','#0d1f39','#64ddff','#5b66bd','#ffc878'],
 ['#3e213e','#b8625f','#623453','#2a1e3c','#ffc990','#a64f73','#85fbea'],
 ['#142c36','#3b807b','#275559','#102938','#c1f67e','#467da1','#ffbc78']];
let lastSeed=-1,theme,world=[],ledge=[],hero=[],coin=[],ship,enemy,tree,marketPlot,terrainY,span,layoutSeed;
const tinyPalette={'#':'#101529','b':'#583b39','h':'#96613b','s':'#f6b77c','w':'#ffeba2','x':'#382737','g':'#298594','r':'#ee6755','u':'#455983','m':'#202b48','f':'#9ce4f1'};
function sprite(rows,pal=tinyPalette){
 const buf=surface(rows[0].length,rows.length),c=context(buf);
 for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){const col=pal[rows[y][x]];if(col)rect(c,x,y,1,1,col)}
 return buf;
}
function makeHero(){
 const body=['....######.....','...#hhhhhb#....','..#hwhhhbbb#...','..#hhbbxxbb#...','..#bbswsssw#...','..#bss#ss#s#...','...#bssssss#...','...##gsssg#....','..#gffgggg#..#.','.#gg#ggggg###s#','.#ss#gguggg#ss#','..##xuuuuu#x##.'];
 const feet=[['...#uumm#uu#...','..#um##..#um#..','.#mm#....#xx#..','.#xx#....####..','..##...........'],
 ['....#ummuu#....','....#um#um#....','....#mm#mm#....','....#xx#xx#....','....###.###....'],
 ['...#um#.#um#...','...#um#..#um###','..#mm#....#xx##','.#xx#......##..','..##...........']];
 hero=feet.map(rows=>sprite(body.concat(rows)));
 coin=[0,1,2,3].map(i=>{
  const buf=surface(8,10),c=context(buf),w=[7,5,3,5][i],x=floor((8-w)/2);
  rect(c,x,2,w,6,'#a45232');rect(c,x+1,1,w-2,8,'#ce6d2a');rect(c,x+1,2,w-2,5,'#ffb331');
  rect(c,x+1,1,w-2,1,'#ffee83');rect(c,x+1,2,1,5,'#fff6a1');rect(c,x+2,3,1,3,'#ffdf55');return buf;
 });
 ship=sprite(['......f......','.....fwf.....','.....fwf.....','....fwwff....','....fgggf....','...ffgggff...','..ffruuurff..','.ffrruuurrff.','ffrrffwffrrff','gg..rwwwr..gg','....r.r.r....']);
 enemy=sprite(['..r.....r..','...r...r...','..rrrrrrr..','.rrwrrrwrr.','rrrrrrrrrrr','r.rrrrrrr.r','r.r.....r.r','...rr.rr...']);
 tree=sprite(['.....ggg.....','....gffgg....','...gffgggg...','..gffgggggm..','.gffgggggmgm.','gggggggmgmgmm','.ggggggmmmmm.','..gmmmmmmmm..','.....hbb.....','.....hbb.....','....hhbbb....']);
}
function createLayer(rand,layer,g){
 const buf=surface(180,71),c=context(buf),p=theme;
 if(!layer){
  const grad=c.createLinearGradient(0,0,0,71);grad.addColorStop(0,p[0]);grad.addColorStop(1,p[1]);c.fillStyle=grad;c.fillRect(0,0,180,71);
  for(let i=0;i<80;i++)rect(c,rand()*179,rand()*61,1,1,i%4?'#a1eeff76':'#ffffffae');
  if(g!==2){
   const mx=100+rand()*53,my=10+rand()*10;
   for(let j=-7;j<=7;j++){const w=sqrt(49-j*j);rect(c,mx-w,my+j,w*2,1,'#a2f5ff47')}
  }
 }else if(g===2){
  for(let i=0;i<26;i++)rect(c,rand()*179,rand()*70,1,layer,i%3?p[4]:'#fff9fb');
 }else if(g===5){
  for(let i=0;i<15;i++){
   const h=12+rand()*24;for(let j=0;j<h;j++)rect(c,i*13-j*.7,42+layer*7-h+j,j*1.45+1,1,p[layer+1]);
  }
 }else{
  let x=0;
  while(x<180){
   const w=round(8+rand()*21),y=round(4+layer*13+rand()*23),col=p[layer+1];
   rect(c,x,y,w,71-y,col);rect(c,x+1,y-2,w*.68,2,col);
   if(rand()>.5){rect(c,x+3,y-10,1,10,col);rect(c,x+3,y-10,1,1,p[5]);rect(c,x+2,y-5,4,3,col)}
   for(let i=x+2;i<x+w-2;i+=5)for(let j=y+3;j<68;j+=6)if(rand()>.55)rect(c,i,j,2,3,rand()>.88?p[4]+'91':'#93ccff2a');
   if(rand()>.5)rect(c,x+1,y+1,w-2,1,p[5]+'90');
   x+=w+floor(rand()*5);
  }
 }
 return buf;
}
function platformTile(w,h,rand){
 const buf=surface(w,h),c=context(buf),p=theme;
 rect(c,0,0,w,h,'#101327');rect(c,1,1,w-2,h-2,'#302342');
 for(let i=0;i<w;i+=4){
  const d=rand()*4;rect(c,i,4,3,d+1,p[5]);rect(c,i+1,5,2,d,'#634974');
  for(let y=9;y<h;y+=4)rect(c,i+rand()*3,y,2,2,rand()>.6?'#633c6b':'#473059');
  rect(c,i,0,4,2,p[4]);rect(c,i,1,3,1,'#f1ffffa3');rect(c,i,2,4,1,'#337b76');
  if(rand()>.5)rect(c,i+1,3,2,2,'#4ba77e');
 }
 return buf;
}
function initWorld(){
 const p=s.p,rand=rng(p.seed);lastSeed=p.seed;layoutSeed=p.seed>>>8;
 theme=themes[p.seed===hash(1)?0:p.seed%themes.length];
 world=[0,1,2].map(n=>createLayer(rand,n,p.g));
 terrainY=52+floor(rand()*6);span=55+floor(rand()*12);
 ledge=[platformTile(span,22,rand),platformTile(39,9,rand),platformTile(56,22,rand),platformTile(24,8,rand)];
 marketPlot=surface(180,71);const c=context(marketPlot);
 rect(c,0,0,180,71,'#0e1b30');rect(c,0,0,28,71,theme[2]);rect(c,5,6,6,6,theme[4]);rect(c,13,7,10,2,'#d3fbff');
 for(let i=0;i<6;i++)rect(c,5,20+i*8,10+rand()*10,2,i===1?theme[4]:'#7196ae');
 for(let i=0;i<3;i++){rect(c,33+i*49,5,44,16,theme[3]);rect(c,37+i*49,9,20,2,'#83a0be');rect(c,37+i*49,14,9+rand()*26,3,i===2?theme[6]:theme[4])}
 for(let i=0;i<5;i++)rect(c,34,27+i*9,141,1,'#26405b');
 for(let i=0;i<12;i++)rect(c,34+i*12,27,1,37,'#1b3148');
}
function parallax(c,idx,offset){const x=-floor(offset%180);c.drawImage(world[idx],x,0);c.drawImage(world[idx],x+180,0)}
function drawProject(t){
 if(s.p.seed!==lastSeed)initWorld();
 const c=gc,p=theme,g=s.p.g,q=quality()/100,noise=clamp(1-q/.52),a=hash(floor(t*6)+s.p.seed),
  glitch=noise*noise,dx=round(((a%9)-4)*glitch),dy=round((((a>>>5)%10)-5)*glitch),
  time=t*(.73+.27*q),k=layoutSeed;
 c.globalAlpha=1;c.drawImage(world[0],0,0);
 c.globalAlpha=.55+.45*q;
 if(g<3||g===5){parallax(c,1,time*(g===1?8:1));parallax(c,2,time*(g===1?16:2.5))}
 c.globalAlpha=1;
 if(g===0||g===1){
  const y=terrainY,x=35+round(10*sin(time*1.7)),jump=max(0,sin(time*2.35))*15,offset=floor(7*sin(time*.8));
  if(!g){
   const h=y-21-k%5;
   c.drawImage(ledge[0],0,y);c.drawImage(ledge[1],86+offset+dx,h+dy);c.drawImage(ledge[2],128,y+2);
   c.drawImage(ledge[3],0,0);c.drawImage(ledge[3],156,0);
   for(let i=0;i<8;i++){const u=span+2+i*7;for(let j=0;j<6;j++)rect(c,u-floor(j/2),63+j,1+floor(j/2)*2,1,j<3?'#eeecf5':'#aa92c7')}
   for(let i=0;i<3;i++)c.drawImage(coin[(floor(time*6)+i)%4],i<2?94+17*i+offset:148,(i<2?h-14:y-12)+round(2*sin(time*3+i)));
  }else{
   rect(c,0,y,180,20,'#251d44');rect(c,0,y,180,2,p[4]);rect(c,0,y+7,180,1,p[5]);
   for(let i=0;i<12;i++)rect(c,i*19-floor(time*50)%19,y+10,9,2,p[5]);
   for(let i=0;i<6;i++){const u=192-(floor(time*35)+i*36)%216;if(i%3)c.drawImage(coin[floor(time*6+i)%4],u,y-14-round(3*sin(time*4)));else{rect(c,u,y-9,9,9,p[5]);rect(c,u,y-9,9,2,'#f98593')}}
  }
  for(let i=0;i<7;i++)rect(c,x-3-i*3,y-2-jump*.5-i%3,2,1,i%2?p[4]:'#ffffffad');
  c.drawImage(hero[jump>3?0:floor(time*9)%3],x+dx,round(y-17-jump+dy));
 }else if(g===2){
  const x=83+round(37*sin(time*1.6));c.drawImage(ship,x,54+dy);
  for(let i=0;i<10;i++)c.drawImage(enemy,19+i%5*31+round(9*cos(time*1.85+i))+dx,7+floor(i/5)*14+round(3*sin(time*3+i)));
  for(let i=0;i<4;i++){const j=(time*48+i*14)%55;rect(c,89+37*sin((time-j/48)*1.6),54-j,2,5,p[4])}
  rect(c,x+5,65,3,3+(a%4),'#ffc36a');
 }else if(g===3||g===4){
  c.drawImage(marketPlot,0,0);
  let y=48;
  for(let i=0;i<27;i++){
   const x=36+i*5,h=round(49-8*sin(i*.36+time*.6+k)-i*.34+4*sin(i*1.93+time*.8+k));
   if(g===3){rect(c,x,h,4,65-h,p[5]+'74');line(c,x-4,y,x+1,h,p[4],2)}
   else{const col=h<y?p[4]:'#ff7085';rect(c,x,min(y,h)-3,1,abs(y-h)+6,col);rect(c,x-1,min(y,h),3,abs(y-h)+1,col)}
   y=h;
  }
 }else if(g===5){
  rect(c,0,46,180,25,'#296650');rect(c,0,46,180,2,p[4]);rect(c,0,56,180,8,'#c09865');
  for(let i=0;i<9;i++){c.drawImage(tree,i*22-6,36+i%3);if(i%3)c.drawImage(tree,i*22,61)}
  c.drawImage(hero[floor(time*7)%3],75+round(37*sin(time)),43+dy);c.drawImage(coin[floor(time*5)%4],138,45);
  for(let j=0;j<3;j++){rect(c,5+j*8,5,6,4,'#ff6679');rect(c,6+j*8,8,4,2,'#ff6679')}
 }else{
  for(let layer=0;layer<5;layer++)for(let i=0;i<5;i++){
   const x=20+layer*34,y=11+i*12+sin(time*2+layer+i+k)*4;
   if(layer<4)for(let j=0;j<5;j++)line(c,x,y,x+34,11+j*12+sin(time*2+layer+1+j+k)*4,(j+i+layer+floor(time*3))%5?p[4]+'4f':p[5]);
   rect(c,x-2,y-2,5,5,p[4]);rect(c,x-1,y-1,3,3,p[5]);
  }
 }
 for(let i=0;i<q*13;i++){const u=hash(i+k);rect(c,(u%160+time*8)%180,66-((u%53+time*13)%65),1,1,i%2?p[4]:'#fff')}
 if(q<.52){
  c.globalAlpha=.18+noise*.68;
  for(let i=0;i<floor(glitch*23);i++){const u=hash(a+i);rect(c,u%176,(u>>>8)%70,2+u%8,1+u%2,i%2?'#ee79cc':'#73f6ff')}
  if(q<=.2||a%8===0){
   c.strokeStyle=p[4];c.strokeRect(77.5+dx,26.5+dy,21,13);
   if(a%4===0||q<.13){c.fillStyle='#ff91a1';c.font='bold 9px monospace';c.fillText('NaN',80+dx,36+dy)}
  }
  c.globalAlpha=1;
 }
}

function frame(mini=false){
 const reset=s.p.seed!==lastSeed||stage!==floor(s.top/25);
 if(reset){serial=0;created=[];stage=-1;lastSeed=-1;makeHero()}
 sc.ops.length=0;gc.ops.length=0;
 drawMachine(s.clock);
 if(!mini||reset)drawProject(s.clock);
 const out=[created,sc.ops,gc.ops,botX];created=[];return out;
}
function command(key,v){
 advanceLive();
 switch(key){
  case 'debug':debug();break;
  case 'cool':overclock();break;
  case 'buy':unlock();break;
  case 'promote':promote();break;
  case 'publish':publish();break;
  case 'restart':if(v===s.p.seed)newBuild();break;
  case 'pick':if(Number.isInteger(v)&&v>0&&v<=s.top){s.pick=v;if(s.cheap>=v)s.cheap=1;log('Selected '+model(v))}break;
  case 'cheap':if(Number.isInteger(v)&&v>0&&v<=s.pick)s.cheap=v;break;
  case 'rule':if(!s.rule&&pay(ln(180))){s.rule=true;s.cascade=true;log('Auto-cascade online')}break;
  case 'perk':if(perks[v])buyPerk(v);break;
  case 'boost':revive(v,false);break;
  case 'update':revive(v,true);break;
  case 'prestige':prestige();break;
  case 'event':claim();break;
  case 'dismiss':until=0;break;
  case 'auto':case 'autoBuy':case 'notices':s[key]=!!v;break;
  case 'cascade':s.cascade=s.rule&&!!v;break;
  case 'genre':if(v>=-2&&v<7)s.genre=v;break;
  case 'channel':if(v===-1||s.top>=gates[v])s.channel=v;break;
  case 'scale':if([.85,1,1.25,1.5].includes(v))s.scale=v;break;
  case 'motion':if([2,15,30,60].includes(v))s.motion=v;break;
 }
 if(s.cash===Z&&tier()>1)failover();
}
function unlocked(page){
 const list=[],cheap=[[1,'Local-Tiny · $0/s']];
 const lo=page*50+1,hi=min(s.top,lo+49);
 if(s.pick<lo||s.pick>hi)list.push([s.pick,'T'+s.pick+' · '+model(s.pick)]);
 for(let i=hi;i>=lo;i--)list.push([i,'T'+i+' · '+model(i)]);
 for(let i=2;i<s.pick;i++)if(tags[(i-1+floor((i-1)/12))%6]==='Flash')cheap.push([i,'T'+i+' '+shortModel(i)]);
 return {list,cheap};
}
function summary(page=0,tab=null){
 const t=tier(),p=s.p,done=ready(),l=cost(s.top+1),funded=afford(l),pct=funded?100:min(99,floor(100*exp(s.cash-l))),
  f=fraction(),q=round(quality()),left=p.total-p.done,price=bill(t),perTK=price-ln(speed(t)),
  available=t===1?Infinity:s.cash-perTK,ok=t===1||!left||available>=ln(left)-1e-12;
 const ch=platform(),delay=max(0,Math.ceil(p.end+AUTO-s.clock));
 const releases=[],logs=[];
 if(tab===null||tab===0)for(let j=0;j<4;j++){
  const i=s.count-1-page*4-j;if(i<0)break;
  const r=record(i),dt=max(0,s.clock-r.when),v=r.version>=2,u=reviveCost(r,true),b=reviveCost(r,false);
  releases.push({index:i,title:'#'+pad(i+1,3)+'  '+nameOf(r),channel:channels[r.channel],q:r.q,hype:exp(-dt/tau),
   earned:usd(add(r.banked,integral(r.rate,dt))),rate:usd(r.rate-dt/tau)+'/s',
   update:v?'v2.0 ✓':'v2.0  '+usd(u),ads:dt<90?'ADS  '+Math.ceil(90-dt)+'s':'ADS  '+usd(b),
   canUpdate:!v&&afford(u),canBoost:dt>=90&&afford(b)});
 }
 if(tab===null||tab===3)for(let j=min(7,logCount);j>0;j--){
  const item=journal[(logPos-j+journal.length)%journal.length];
  logs.push('['+clock(item.time)+':'+pad(item.time%60)+']  '+item.text);
 }
 const compact=i=>(s.top>=100?codes:families)[(i-1)%24];
 const pressed=s.top>=20||funded;
 return {top:s.top,pick:s.pick,t,active:model(t),next:model(s.top+1),cost:usd(l),pct,funded,speed:integer(speed(t)),burn:usd(price)+'/s',
  activeLine:'Active: '+(pressed?'T':'Tier ')+t+' '+(pressed?compact(t):shortModel(t))+' ('+usd(price).replace('.00','')+'/s)',
  nextLine:'Next: '+(pressed?'T':'Tier ')+(s.top+1)+' '+(pressed?compact(s.top+1):shortModel(s.top+1))+' ('+usd(l).replace('.00','')+') — '+pct+'%',
  cash:usd(s.cash),tokens:t===1?'∞':fmt(available),left:num(Math.ceil(left)),ok,
  afk:'+'+usd(s.live)+'/s',q,bugs:p.bugs,apps:s.count,time:clock(s.clock),seed:p.seed,
  title:nameOf(p),g:genres[p.g],channel:s.channel,chosen:channels[ch],genre:s.genre,auto:s.auto,autoBuy:s.autoBuy,
  progress:f,done,build:done?(s.auto?'SHIP IN '+delay+'s':'READY 100%'):'BUILDING: '+min(99,floor(f*100))+'%',
  loc:integer(p.done/12)+'/'+integer(p.total/12)+' LOC',eta:done?(s.auto?'Publishing in '+delay+' s':'Ready to publish'):duration(left/speed(t)),
  total:integer(p.total),marketing:p.promo,estimate:usd(launchValue()),promotion:usd(promotePrice()),canPromote:p.promo<3&&afford(promotePrice()),
  trend:genres[trend()],rotation:duration(trendLeft()),notices:s.notices,scale:s.scale,motion:s.motion,rule:s.rule,canRule:afford(ln(180)),cascade:s.cascade,cheap:s.cheap,
  saved:round(100*savings()),perks:perks.map((v,i)=>[s.up[i],v[2],usd(perkPrice(i)),s.up[i]<v[2]&&afford(perkPrice(i))]),
  rack:(s.top<25?'CRT / Mini-tower':s.top<50?'Neon rig / Dual fan':'Quantum core / Holo server')+' · Mk '+(floor(s.top/25)+1),
  cooled:s.clock>=s.cool,cool:s.clock<s.over?'Turbo  '+Math.ceil(s.over-s.clock)+'s':s.clock<s.cool?'Cooldown  '+Math.ceil(s.cool-s.clock)+'s':'Overclock  ×1.8',
  trained:integer(s.trained),compute:compute().toFixed(2),qualityBase:baseQ().toFixed(1),starter:starter(),
  newCompute:compute(s.loc).toFixed(2),newQuality:baseQ(s.loc).toFixed(1),newGPU:starter(s.loc),
  stats:[integer(s.loc),integer(s.savedTK),integer(s.bugs),integer(s.shipped),usd(s.gross),usd(s.spent),clock(s.clock),String(s.rounds)],
  releases,logs:logs.join('\n'),message:s.clock<until?message:'',event:eventID<0?'':events[eventID]+'   ·   '+Math.ceil(expires-s.clock)+'s'};
}
function metadata(){return {genres,channels,gates,perks:perks.map(p=>p[0])}}

const ukrainian={
 "Language": "Мова",
 "Overlay mode": "Режим накладки",
 "Portfolio": "Портфоліо",
 "Models & pipeline": "Моделі й процеси",
 "Hardware & training": "Обладнання й навчання",
 "Stats & logs": "Статистика й журнал",
 "Settings": "Налаштування",
 "CURRENT PROJECT": "ПОТОЧНИЙ ПРОЄКТ",
 "NEXT PROJECT": "НАСТУПНИЙ ПРОЄКТ",
 "PUBLISHING PLATFORM": "ПЛАТФОРМА ПУБЛІКАЦІЇ",
 "Genre": "Жанр",
 "Platform": "Платформа",
 "Random genre": "Випадковий жанр",
 "Follow trend": "За трендом",
 "Auto-publish after 12 s": "Автопублікація через 12 с",
 "Start selected project": "Почати вибраний проєкт",
 "Your first project is in development": "Ваш перший проєкт у розробці",
 "Once you publish, track revenue, popularity and updates here.": "Після публікації тут можна відстежувати дохід, популярність та оновлення.",
 "Active model": "Активна модель",
 "Buy model": "Купити модель",
 "80/20 cascade": "Каскад 80/20",
 "Unlock for $180": "Відкрити за $180",
 "A cheaper model handles the first 80%. Your selected model finishes the last 20%.": "Дешевша модель виконує перші 80% роботи, а вибрана завершує решту 20%.",
 "Buy the next model after publishing when affordable": "Купувати наступну модель після публікації, якщо вистачає коштів",
 "TRAIN YOUR OWN MODEL": "НАВЧАННЯ ВЛАСНОЇ МОДЕЛІ",
 "Training resets your cash, projects, models and upgrades. You keep your stats and trained weights.": "Навчання скидає баланс, проєкти, моделі й поліпшення. Статистика та навчені ваги зберігаються.",
 "AI TERMINAL": "ТЕРМІНАЛ ШІ",
 "Copy Base64 save": "Копіювати збереження Base64",
 "Load from clipboard": "Завантажити з буфера обміну",
 "Exports include your portfolio. The game makes a backup before importing.": "Експорт охоплює й портфоліо. Перед імпортом гра створює резервну копію.",
 "DISPLAY": "ВІДОБРАЖЕННЯ",
 "Animation": "Анімація",
 "Overlay size": "Розмір накладки",
 "Show interactive events": "Показувати інтерактивні події",
 "OVERLAY MODE": "РЕЖИМ НАКЛАДКИ",
 "Expand the bar and click Details to return to the full window.": "Розгорніть панель і натисніть «Деталі», щоб повернутися до повного вікна.",
 "Show overlay": "Показати накладку",
 "Save and quit": "Зберегти й вийти",
 "Click the robot to fix bugs. Click the server to speed up.": "Натисніть на робота, щоб виправити помилки, або на сервер, щоб прискорити роботу.",
 "Robot, project and game controls": "Робот, проєкт і керування грою",
 "Close": "Закрити",
 "Save failed. Export a backup.": "Не вдалося зберегти гру. Експортуйте копію.",
 "Autosave every 5 s": "Автозбереження кожні 5 с",
 "Lines of code": "Рядки коду",
 "Tokens saved": "Заощаджено токенів",
 "Bugs fixed": "Виправлено помилок",
 "Apps released": "Випущено застосунків",
 "Revenue": "Дохід",
 "API cost": "Витрати на API",
 "Play time": "Час у грі",
 "Training runs": "Навчання",
 "Reuse repeated prompts to save tokens.": "Повторно використовуйте запити для економії токенів.",
 "Compress context.": "Стиснення контексту.",
 "Fewer bugs and +4 quality.": "Менше помилок і +4 до якості.",
 "Batch processing.": "Пакетна обробка.",
 "+15% local speed, +2.5% API speed and −1.5% cost per level.": "За рівень +15% локальної швидкості, +2,5% швидкості API і −1,5% витрат.",
 "+12.5% speed for all models per level.": "+12,5% швидкості всіх моделей за рівень.",
 "+10% launch revenue per level.": "+10% доходу від випуску за рівень.",
 "Estimated launch revenue": "Очікуваний дохід",
 "Publish on": "Опублікувати на",
 "Building project…": "Розробка проєкту…",
 "Promotion": "Просування",
 "Max": "Макс.",
 "Trend changes in": "Зміна тренду через",
 "Best unlocked": "Найкраща доступна",
 "Best": "Найкраща",
 "Published projects": "Опубліковані проєкти",
 "quality": "якості",
 "Hype": "Ажіотаж",
 "Total revenue": "Загальний дохід",
 "API costs": "Витрати на API",
 "Current": "Поточна",
 "Next": "Наступна",
 "Future models": "Наступні моделі",
 "TOKEN SAVINGS": "ЕКОНОМІЯ ТОКЕНІВ",
 "Done": "Готово",
 "Compute": "Потужність",
 "Quality": "Якість",
 "After training": "Після навчання",
 "compute": "потужності",
 "Train model": "Навчити модель",
 "Training unlocks at tier 50": "Навчання доступне з рівня 50",
 "Paste Base64 save": "Вставте збереження Base64",
 "Load": "Завантажити",
 "Replace current save?": "Замінити поточне збереження?",
 "Check your save and available storage.": "Перевірте збереження й вільне місце.",
 "Saved. You can close this tab.": "Збережено. Можна закрити вкладку.",
 "Replace the project? You will lose progress and promotions.": "Замінити проєкт? Ви втратите прогрес і просування.",
 "Train a model and reset your cash, projects, models and upgrades?": "Навчити модель і скинути баланс, проєкти, моделі й поліпшення?",
 "Tier": "Рівень",
 "Debug": "Виправити",
 "Publish": "Випустити",
 "Upgrade": "Поліпшити",
 "Promote": "Просувати",
 "Details": "Деталі",
 "Overlay": "Накладка",
 "bugs": "помилок",
 "bug": "помилка",
 "ADS": "Реклама",
 "Overclock": "Розгін",
 "Cooldown": "Охолодження",
 "Turbo": "Турбо",
 "Ready to publish": "Готово до публікації",
 "Publishing in": "Публікація через",
 "Local Repo": "Локальне сховище",
 "Global Cloud": "Глобальна хмара",
 "2D Platformer": "2D-платформер",
 "Cyber Runner": "Кіберранер",
 "Space Shooter": "Космічний шутер",
 "SaaS Analytics": "Аналітика SaaS",
 "Crypto DEX": "Криптобіржа DEX",
 "Pixel RPG": "Піксельна RPG",
 "Neural Visualizer": "Нейровізуалізатор",
 "Prompt Caching": "Кешування запитів",
 "Context Compression": "Стиснення контексту",
 "Spec-Driven Prompts": "Запити за специфікаціями",
 "Local GPU Clusters": "Локальні кластери GPU",
 "Local GPU": "Локальний GPU",
 "Parallel agents": "Паралельні агенти",
 "Marketing studio": "Маркетингова студія",
 "CRT / Mini-tower": "ЕПТ / Мінікорпус",
 "Neon rig / Dual fan": "Неонова станція / Два вентилятори",
 "Quantum core / Holo server": "Квантове ядро / Голографічний сервер",
 "Cancel": "Скасувати",
 "Confirm": "Підтвердити",
 "Save copied to clipboard.": "Збереження скопійовано до буфера обміну.",
 "The clipboard contains no text.": "У буфері обміну немає тексту.",
 "Invalid save. Your game is unchanged.": "Некоректне збереження. Гра залишилася без змін.",
 "Load save from clipboard?": "Завантажити збереження з буфера обміну?",
 "projects": "проєктів",
 "Your current game will be backed up.": "Буде створено резервну копію гри.",
 "Replace current project?": "Замінити поточний проєкт?",
 "will lose its progress and promotions. Your total lines of code will stay the same.": "втратить прогрес і просування. Загальна кількість рядків коду не зміниться.",
 "Train your own model?": "Навчити власну модель?",
 "Cash, projects, models and upgrades will reset. You keep your stats and training bonus.": "Баланс, проєкти, моделі й поліпшення буде скинуто. Статистика й бонус за навчання збережуться.",
 "Fix bugs": "Виправити помилки",
 "Publish project": "Опублікувати проєкт",
 "Promote project": "Просувати проєкт",
 "Full window": "Повне вікно",
 "Expand bar": "Розгорнути панель",
 "Collapse bar": "Згорнути панель",
 "Open full window": "Відкрити повне вікно",
 "Center at bottom": "Унизу по центру",
 "Save and close": "Зберегти й закрити",
 "This desktop does not support Wayland overlays.": "Це середовище не підтримує накладки Wayland.",
 "Save failed. Copy your save under": "Помилка збереження. Скопіюйте гру в розділі",
 "Scaffolding": "Створення структури",
 "Budget depleted. Local-Tiny online.": "Кошти вичерпано. Увімкнено Local-Tiny.",
 "Auto-local enabled": "Локальний режим увімкнено",
 "Your free model will finish the build.": "Безкоштовна модель завершить роботу.",
 "Unlocked": "Розблоковано",
 "online": "активовано",
 "Workspace ready": "Робоче середовище готове",
 "Foundation model trained": "Базову модель навчено",
 "GPU level": "рівень GPU",
 "Shipped": "Опубліковано",
 "launch spike": "початковий сплеск",
 "v2.0 released": "випущено v2.0",
 "Ads running": "Реклама активна",
 "hype renewed": "інтерес відновлено",
 "Renewed demand for": "Відновлено попит на",
 "Fully promoted": "Просування завершено",
 "This project has all three launch bonuses.": "Проєкт отримав усі три бонуси до випуску.",
 "Promotion needs": "Вартість просування",
 "Release apps to earn more cash.": "Випускайте застосунки, щоб заробити більше.",
 "Launch reach": "Охоплення під час випуску",
 "Campaign": "Кампанія",
 "Launch bonus": "Бонус за випуск",
 "spent": "витрачено",
 "No open bugs": "Помилок немає",
 "Watch for ERR! to debug and accelerate your build.": "Стежте за ERR!, щоб виправляти помилки й пришвидшувати розробку.",
 "Patched": "Виправлено",
 "faults": "помилок",
 "fault": "помилку",
 "12s turbo": "12 с турборежиму",
 "Cooling down": "Охолодження",
 "Overclock available in": "Розгін доступний через",
 "Thermals stabilized / 20s overclock": "Температуру стабілізовано / 20 с розгону",
 "Overclock · 1.8× speed": "Розгін · швидкість ×1,8",
 "Cooling boost active for 20 seconds.": "Посилене охолодження діє 20 секунд.",
 "ERR! Test failed / debug to patch": "ERR! Тест провалено / виправте помилки",
 "Build complete / ready to publish": "Розробку завершено / можна публікувати",
 "Save restored": "Збереження відновлено",
 "Welcome Back — Offline Summary": "З поверненням! Підсумки за час відсутності",
 "shipped": "випущено",
 "Earned": "Зароблено",
 "Spent": "Витрачено",
 "Auto-local": "Локальний режим",
 "Restored": "Відновлено",
 "new releases": "нових випусків",
 "Installed": "Установлено",
 "Reuse repeated prompts · −20% burn": "Повторні запити · −20% витрат",
 "Pack context windows · −18% burn": "Стиснення контексту · −18% витрат",
 "Fewer bugs, +4 quality · −17% burn": "Менше помилок, +4 до якості · −17% витрат",
 "Batch inference · −20% burn": "Пакетна обробка · −20% витрат",
 "+15% local speed, +2.5% API speed and −1.5% burn per level": "+15% локальної швидкості, +2,5% швидкості API і −1,5% витрат за рівень",
 "+12.5% throughput per level on all models": "+12,5% швидкості всіх моделей за рівень",
 "+10% launch payout per level across all genres": "+10% доходу від випуску за рівень для всіх жанрів",
 "Viral Post": "Вірусний допис",
 "Claim 2× launch hype": "Подвоїти інтерес до випуску",
 "Zero-Day Exploit": "Уразливість нульового дня",
 "Patch & boost quality": "Усунути й підвищити якість",
 "GPU Thermal Spike": "Перегрів GPU",
 "Restore overclock": "Відновити розгін",
 "Angel Investor Offer": "Пропозиція інвестора",
 "Accept funding": "Прийняти фінансування",
 "AI Hackathon": "Хакатон ШІ",
 "+55% speed for 45s": "+55% швидкості на 45 с",
 "Tech Media Feature": "Стаття в технічному виданні",
 "+15 quality & hype": "+15 до якості та інтересу",
 "Build staged / waiting for release": "Збірка готова / очікування публікації",
 "Checking type constraints": "Перевірка обмежень типів",
 "Linking": "Компонування",
 "components": "компонентів",
 "Rebuilding the asset cache": "Оновлення кешу ресурсів",
 "Profiling": "Профілювання",
 "render time": "часу відтворення",
 "Running regression tests": "Регресійне тестування",
 "resolving imports": "обробка імпортів",
 "Checking memory use": "Перевірка пам’яті",
 "compiling changes": "компіляція змін",
 "Viral post shared": "Вірусний допис опубліковано",
 "2× hype for launches over the next": "Подвоєний інтерес до випусків протягом",
 "Security patch shipped": "Виправлення безпеки випущено",
 "+9 project quality": "+9 до якості проєкту",
 "Thermal spike resolved": "Перегрів усунуто",
 "35 seconds of overclock": "35 секунд розгону",
 "Funding secured": "Фінансування отримано",
 "+45% build speed for 45 seconds": "+45% швидкості на 45 секунд",
 "+55% build speed for 45 seconds": "+55% швидкості на 45 секунд",
 "+15 quality & 2× hype for 3m": "+15 до якості й подвійний інтерес на 3 хв",
 "resolved": "завершено",
 "Selected": "Вибрано",
 "Auto-cascade online": "Автокаскад увімкнено"
};
function translations(){return ukrainian}
