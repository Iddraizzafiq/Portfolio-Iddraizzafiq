(() => {
'use strict';
const {pen,car,glow,surface,random,scenery}=window.LangitArt;
const {min,max,sin,cos,PI,abs,round}=Math;
const $=id=>document.getElementById(id);
const canvas=$('sky'),ctx=canvas.getContext('2d',{alpha:false});
const H=720, clamp=(v,l=0,h=1)=>max(l,min(h,v)), smooth=t=>t*t*(3-2*t);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const compact=matchMedia('(pointer:coarse)');
const ink='#101930', gold='#ffcd71', mint='#a1f9f0';

// The illuminated bottom of the sky deck is always the upper collision edge.
function deck(g) {
  const {box,path,oval,grad}=pen(g),rand=random(2050);
  box(-58,-520,116,491,grad(-60,0,60,0,['#20395d','#1b3055','#111b38','#354360']));
  for(let y=-490;y<-35;y+=13) {
    for(let i=-51;i<51;i+=11)box(i,y,7,6,rand()<.21?'#ffbc7b':rand()<.28?'#78a6b8':'#33506f');
    box(-58,y+8,116,3,ink);
  }
  for(const x of [-60,-31,23,54]){
    box(x,-520,6,490,ink);
    box(x,-520,1.4,490,'#62839b');
  }
  box(-60,-520,2,488,'#e89371');
  for(let y=-426;y<-57;y+=78) {
    box(-63,y,126,6,'#111b36');box(-63,y+5,126,1.4,'#93bfd1');
  }
  // Recessed transit concourse and planted balcony.
  box(-71,-54,142,9,ink,2);box(-70,-53,140,2,'#96e1ec');
  box(-66,-45,132,20,'#338597');
  for(let i=-63;i<62;i+=14) {
    box(i,-44,12,18,grad(0,-44,0,-28,['#bfc293','#51989f','#334067']));
    box(i+1,-42,10,2,'#fff9b0');
    if(rand()<.6){box(i+5,-35,4,8,ink);oval(i+7,-36,2,2,ink)}
  }
  for(let i=0;i<33;i++) {
    const x=(i%2?1:-1)*(46+rand()*22);
    oval(x,-26-rand()*5,rand()*5+2,rand()*6+2,i%3?'#146964':'#3fa982');
  }
  path('M-72 -29H72V-18L55 -1H-55L-72 -18Z',ink,ink,2);
  path('M-71 -27H71V-18H-71Z','#41627a');
  box(-71,-28,142,2,'#adcfcd');
  box(-53,-6,106,5,gold,2);
  for(let i=-1;i<2;i++)path('M'+(i*16-5)+' -16l5 4 5 -4',null,gold,2.3);
  for(let x of [-62,62]) {glow(g,x,-20,14,'#ff8549c9');box(x-5,-23,10,4,'#ffe89f',1)}
}

// Each solid piece contributes its own rectangle to the collision silhouette.
// Empty space either side of a spire stays flyable.
function building(g,kind,bounds) {
  const {box,path,oval,grad}=pen(g),rand=random(405+kind);
  const solid=(x,y,w,h)=>bounds.push({x,y,w,h});
  function crown(x,y,w) {
    box(x-w/2,y,w,6,gold,2);
    box(x-w/2+2,y,w-4,2,'#fff5bb');
    for(let s of [-1,1])glow(g,x+s*(w/2-4),y+1,11,'#ffb34c96');
    solid(x-w/2,y,w,6);
  }
  function beacon(x,h) {
    box(x-2,4,4,h,ink);box(x-1,5,1,h,'#ffdfb5');
    solid(x-2,0,4,h+4);
    glow(g,x,3,15,'#ff6959');oval(x,3,3.6,3.6,'#ff5747');oval(x,2,2,2,'#ffefa8');
  }
  function shaft(x,y,w,h,shade='#215477',windows=true) {
    const l=x-w/2,r=x+w/2;
    solid(l,y,w,h);
    box(l,y,w,h,grad(l,0,r,0,[shade,'#1d354f',shade,'#151e39']));
    box(l,y,2,h,'#fda078');box(r-2,y,2,h,'#80a8c5');
    if(windows){
      for(let j=y+6;j<y+h-4;j+=11) {
        for(let i=l+4;i<r-6;i+=9)
          box(i,j,5,5,rand()<.18?'#ffca85':rand()<.2?'#6cb1c8':'#315973');
        box(l+2,j+6,w-4,2,'#132747');
      }
    }
  }
  if(kind===0) {
    // Exchange 106. Faceted lantern above a squared glass shaft.
    shaft(0,7,100,497);
    for(let i=-42;i<=42;i+=14)box(i,60,2,445,'#8ed9df66');
    box(-49,5,98,61,grad(0,5,0,66,['#e73562','#842754','#38294b']));
    for(let x=-48;x<=32;x+=16) {
      path('M'+x+' 7l16 27 -16 27M'+(x+16)+' 7l-16 27 16 27',null,'#ff907e',1.6);
    }
    for(let y of [33,61,70])box(-50,y,100,2,'#fdd197');
    for(let y=151;y<510;y+=110)box(-50,y,100,3,'#95d4dc');
    crown(0,0,102);
  } else if(kind===1) {
    // Petronas. Ribbed setbacks, steel needles and the two-level bridge.
    for(let x of [-36,36]) {
      beacon(x,30);
      for(const [y,w,h] of [[25,12,11],[36,21,14],[50,29,18],[68,37,26],[94,44,36],[130,49,73],[203,54,325]]){
        shaft(x,y,w,h,'#387887',false);
        box(x-w/2,y,w,2.5,y<69?gold:mint);
        for(let j=y+5;j<y+h;j+=6){
          box(x-w/2,j,w,1.5,'#75aaba');
          if(rand()<.55) box(x-w*.39,j,w*.27,1.8,'#ffda95');
        }
        for(let s of [-1,1])box(x+w*.25*s,y,2,h,'#19224088');
      }
    }
    path('M-15 207L0 158L15 207',null,'#222949',5);
    box(-18,147,36,17,ink);box(-14,150,28,6,gold);
    solid(-13,147,26,360);
  } else if(kind===2) {
    // Menara KL. Broad observation deck, painted aerial, narrow concrete core.
    beacon(0,56);
    for(let y=15;y<55;y+=7)box(-2,y,4,3,'#ff6543');
    shaft(0,52,22,15,'#244867',false);
    shaft(0,64,61,20,'#243e60',false);
    crown(0,64,61);
    shaft(0,81,105,31,'#723769',false);
    crown(0,80,108);
    for(let i=-48;i<48;i+=9)box(i,89,6,13,i%4?'#ff936f':'#ffde95');
    box(-51,106,102,3,'#ffae93');
    path('M-52 111H52L18 147H-18Z','#1c2b4b');
    for(let i=-42;i<43;i+=12)path('M'+i+' 112L'+(i*.34)+' 142',null,'#598599',2);
    for(let i=0;i<6;i++)solid(-50+6*i,111+i*6,100-12*i,6);
    shaft(0,144,36,383,'#48869a',false);
    box(-21,143,42,6,mint);
    box(-11,151,3,361,'#aae4d641');
  } else {
    // Merdeka 118. The spire and folded glass planes have an asymmetric profile.
    beacon(-32,70);
    path('M-35 51L34 86L56 520H-56Z',grad(-48,0,49,0,['#32809b','#244568','#142343']),ink,2);
    for(let i=0;i<7;i++)solid(-35,51+5*i,10*(1+i),5);
    for(let i=0;i<44;i++)solid(-37-.47*i,86+10*i,72+.95*i,10);
    path('M-35 51L34 86L-8 179Z M-8 179L40 249L-45 325Z','#39799b');
    for(let i=-29;i<31;i+=7)for(let j=96;j<509;j+=8)
      if(rand()<.35)box(i,j,4,3,rand()<.36?'#ffd493':'#88c2d6');
    path('M-35 51L-8 179L34 86M-37 53L-46 325L40 249L-8 179L-46 325L48 401L-48 464',null,'#93dccd',2.1);
    path('M-35 52L34 86',null,gold,4);
  }
}

const sprites=[];
function prepareArt(scale) {
  const top=surface(176,528,scale,g=>{g.translate(88,516);deck(g)});
  for(let i=0;i<4;i++){
    const bounds=[];
    const bottom=surface(176,540,scale,g=>{g.translate(88,16);building(g,i,bounds)});
    sprites[i]={top,bottom,bounds};
  }
}

const player={x:0,y:0,vy:0,angle:0,boost:0};
const save=(key,val)=>{try{localStorage.setItem('langit.'+key,val)}catch{}};
function read(key){try{return localStorage.getItem('langit.'+key)}catch{return null}}
let mode='ready',W,unit,sy,bg,scale,portrait,gliding;
let points=0,cleared=0,stars=0,best=Number(read('best'))||0;
let gates=[],effects=[],elapsed=0,meters=0,time=0,launch=0,nextKind=0;
let lastTap=-1000, lastEnd=-1000, carry=0;
let audio,muted=read('muted')==='true';
function unlockAudio(){
  if(muted)return;
  try {
    const Context=window.AudioContext||window.webkitAudioContext;
    audio??=new Context();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
function note(hz,to,len,vol=.055,delay=0,type='sine'){
  if(!audio||muted||audio.state==='closed')return;
  const t=audio.currentTime+delay,o=audio.createOscillator(),a=audio.createGain();
  o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
  a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(vol,t+.012);
  a.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(a);a.connect(audio.destination);o.start(t);o.stop(t+len+.02);
}
function icon(id,switched,name) {
  const btn=$(id);
  btn.classList.toggle('switched',switched);btn.title=name;btn.setAttribute('aria-label',name);
}
function soundIcon(){icon('sound',muted,muted?'Enable sound':'Mute sound')}
soundIcon();
$('sound').onclick=()=>{
  muted=!muted;save('muted',muted);soundIcon();unlockAudio();note(523,784,.24);
  if(muted && audio?.state==='running')audio.suspend().catch(()=>{});
};
if(document.fullscreenEnabled){
  $('expand').hidden=false;
  $('expand').onclick=async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      const notice=$('status');
      notice.textContent='Full screen is unavailable in this browser.';
      notice.classList.add('notice');
      setTimeout(()=>notice.classList.remove('notice'),2600);
      $('expand').hidden=true;
    }
  };
  document.addEventListener('fullscreenchange',()=>icon('expand',!!document.fullscreenElement,document.fullscreenElement?'Exit full screen':'Full screen'));
}

function resize() {
  const oldUnit=unit,oldX=player.x;
  const {width,height}=canvas.getBoundingClientRect();
  if(!width||!height)return;
  W=width*H/height;
  portrait=W<=H;
  scale=min(2.5,devicePixelRatio*height/H,3000/W);
  canvas.width=round(W*scale);canvas.height=round(H*scale);
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  unit=clamp(W/1010,.53,1.1);
  sy=clamp(unit,.87,1);
  player.x=W*.235;
  if(oldUnit)for(const gate of gates)gate.x=player.x+(gate.x-oldX)*unit/oldUnit;
  bg=scenery(W,scale,portrait);
  prepareArt(max(1,scale));
  $('instructions').textContent=compact.matches?'Tap to climb. Keep tapping to fly.':'Tap or press Space to climb.';
  $('hint').textContent=compact.matches?'Tap to climb':'Tap or press Space to climb';
  draw();
}
function modeTo(next){
  mode=next;
  $('status').classList.remove('notice');
  document.body.dataset.mode=next;
  $('pause').hidden=next!=='play';
  $('score').hidden=next!=='play';
  $('hint').hidden=true;
  $('result').hidden=next!=='paused'&&next!=='over';
  document.querySelector('.intro').inert=next!=='ready';
  carry=0;
}
function addGate(x) {
  const number=nextKind++;
  const last=gates[gates.length-1];
  const change=(number<2?82:150+min(number,20)*2);
  let y=346;
  if(last){
    const lower=max(229,last.y-change),upper=min(460,last.y+change);
    y=round(lower+Math.random()*(upper-lower));
  }
  const half=max(96,136-1.6*number);
  gates.push({x,y,half,kind:[0,1,2,3,1,3,0,2][number%8],got:false,passed:false});
}
function addAhead() {
  while(gates[gates.length-1].x<W+475*unit)addGate(gates[gates.length-1].x+423*unit);
}
function begin(){
  if(performance.now()-lastEnd<490)return;
  unlockAudio();
  points=cleared=stars=meters=elapsed=nextKind=0;
  $('score').textContent='0';
  gates=[];effects=[];
  addGate(player.x+472*unit);addAhead();
  launch=mode==='ready'&&!reduced.matches?0:1;
  modeTo(launch?'play':'launch');
  gliding=true;
  Object.assign(player,{y:346,vy:0,boost:1,angle:-.06});
  $('status').textContent='Flight started. One point per gap, one extra per star.';
  note(294,587,.28);note(440,880,.34,.05,.13);
}
function boost() {
  gliding=false;
  player.vy=-332;player.boost=1;
  note(205,477,.145,.028,0,'triangle');
}
function act(){
  const now=performance.now();
  if(now-lastTap<65)return;
  lastTap=now;
  if(mode==='ready'||mode==='over')begin();
  else if(mode==='play'||mode==='launch')boost();
  else if(mode==='paused')resume();
}
function report(paused) {
  modeTo(paused?'paused':'over');
  const record=points>best;
  if(!paused) {
    lastEnd=performance.now();
    if(record){best=points;save('best',best)}
    note(260,81,.41,.075,0,'triangle');note(155,64,.52,.05,.11);
  }
  $('caption').textContent=paused?'Langit':record?'New best':'Flight over';
  $('result-title').textContent=paused?'Paused':points+(points===1?' point':' points');
  const stat=cleared+(cleared===1?' gap':' gaps')+'   ·   '+stars+(stars===1?' star':' stars');
  $('tally').textContent=paused?'Score '+points+'   ·   Best '+best:stat+'   ·   Best '+best;
  $('again').textContent=paused?'Resume flight':'Fly again';
  $('tips').textContent=!paused&&!cleared?$('instructions').textContent:'1 point per gap, plus 1 for every gold star.';
  $('status').textContent=$('caption').textContent+'. '+$('result-title').textContent+'. '+$('tally').textContent;
  $('again').focus({preventScroll:true});
  draw();
}
function resume() {
  if(mode!=='paused')return;
  unlockAudio();modeTo('play');
  // Ease a fast descent when control returns without moving the car.
  player.vy=min(110,player.vy);
  $('status').textContent='Flight resumed.';
}
function pause(){
  if(mode==='launch')launch=1;
  if(mode==='play'||mode==='launch')report(true);
}
$('pause').onclick=pause;
$('again').onclick=act;
$('start').onclick=act;
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  e.preventDefault();document.activeElement?.blur();act();
});
$('result').addEventListener('click',e=>{if(!e.target.closest('button'))act()});
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='Escape'||e.code==='KeyP'){
    if(!e.repeat){if(mode==='paused')resume();else pause()}
    return;
  }
  if(!['Space','ArrowUp','KeyW','Enter'].includes(e.code))return;
  if(e.target.closest('header') && (e.code==='Enter'||(e.code==='Space'&&mode!=='play')))return;
  e.preventDefault();
  if(!e.repeat)act();
});
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

function burst(x,y,color) {
  for(let i=0;i<9;i++){
    const angle=i/9*PI*2;
    effects.push({x,y,vx:125*cos(angle)-32,vy:125*sin(angle),life:.4,color});
  }
}
function score(x,y,star) {
  points++;
  $('score').textContent=points;
  if(star) {
    stars++;burst(x,y,gold);note(784,880,.21,.046);note(1175,1175,.32,.04,.075);
  }else{
    cleared++;note(523,659,.24,.054);
  }
  effects.push({x,y:y-18,vx:20,vy:-81,life:.51,text:'+1',color:star?gold:'#ffffff'});
}
// Compound hit boxes keep the roof, nose and rear fins distinct. Exhaust is safe.
function hits(gate) {
  const dx=(player.x-gate.x)/unit;
  if(abs(dx)>115)return false;
  const cap=gate.y-gate.half,roof=gate.y+gate.half;
  for(const [offset,r,top,bottom] of carParts) {
    const x=dx+offset,y=player.y+offset*unit*sin(player.angle);
    const corner=max(0,abs(x)-r-55);
    if(abs(x)<70+r && y-top*unit<cap-2-corner*sy)return true;
    const hi=(y+bottom*unit-roof)/sy;
    if(hi<=0)continue;
    const lo=(y-top*unit-roof)/sy;
    for(const b of sprites[gate.kind].bounds){
      if(x+r>b.x&&x-r<b.x+b.w&&hi>b.y&&lo<b.y+b.h)return true;
    }
  }
  return false;
}
const carParts=[[-22,9,4,8],[-4,14,10,7],[19,11,3,8]];
function step(dt) {
  elapsed+=dt;
  // Brief level flight gives the player time to find the car. Any tap takes over.
  if(elapsed>.89)gliding=false;
  if(!gliding)player.vy=min(510,player.vy+1080*dt);
  player.y+=player.vy*dt;
  player.angle+=(clamp(player.vy/1960,-.155,.19)-player.angle)*min(1,dt*12);
  player.boost=max(0,player.boost-4*dt);
  const travel=(209+min(cleared*2.8,67))*dt;
  meters+=travel;
  if(player.y+9*unit>=655||player.y-10*unit<=0){report(false);return}
  for(const gate of gates){
    gate.x-=travel*unit;
    if(hits(gate)){report(false);return}
    if(!gate.got && abs(gate.x-player.x)<36*unit && abs(gate.y-player.y)<16+10*unit) {
      gate.got=true;score(gate.x,gate.y,true);
    }
    if(!gate.passed && gate.x<player.x-103*unit){
      gate.passed=true;score(player.x,player.y,false);
    }
  }
  if(gates[0].x< -140*unit)gates.shift();
  addAhead();
  for(const e of effects){e.x+=e.vx*dt;e.y+=e.vy*dt;e.life-=dt}
  effects=effects.filter(e=>e.life>0);
}

function drawGate(gate){
  const {x,y,half,kind,got}=gate;
  const art=sprites[kind];
  if(x>W+96*unit||x< -96*unit)return;
  ctx.drawImage(art.top,x-88*unit,y-half-516*sy,176*unit,528*sy);
  ctx.drawImage(art.bottom,x-88*unit,y+half-16*sy,176*unit,540*sy);
  if(got)return;
  ctx.save();ctx.translate(x,y+sin(time*3)*2);
  const r=clamp(unit,.8,1.1)*(1+.07*sin(time*5));
  ctx.scale(r,r);
  glow(ctx,0,0,32,'#ffb32aab');
  const {path,oval}=pen(ctx);
  oval(0,0,17,17,'#59315673','#ffe9a9a8',1);
  path('M0 -13Q2 -3 11 0Q2 3 0 13Q-2 3 -11 0Q-2 -3 0 -13Z','#ffcb4a','#fff9c4',1.7);
  ctx.restore();
}

function draw(){
  const k=smooth(launch);
  bg(ctx,meters,time,k);
  const midX=W*(portrait?.51:.658),midY=(portrait?443:355)+sin(time*1.8)*5;
  const carWidth=portrait?min(244,W*.46):min(332,W*.255);
  if(mode==='ready'){
    car(ctx,midX,midY,carWidth,-.075+.016*sin(time*1.8),time,.17);
    return;
  }
  ctx.save();
  if(launch<1)ctx.translate((1-k)*W*.56,0);
  for(const gate of gates)drawGate(gate);
  ctx.restore();
  for(const e of effects) {
    ctx.globalAlpha=clamp(e.life*4);ctx.fillStyle=e.color;
    if(e.text){
      ctx.font='bold 22px Inter,Arial,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;
      ctx.strokeStyle='#22133499';ctx.strokeText(e.text,e.x,e.y);ctx.fillText(e.text,e.x,e.y);
    }else ctx.fillRect(e.x-2,e.y-2,4,4);
    ctx.globalAlpha=1;
  }
  car(ctx,midX+(player.x-midX)*k,midY+(player.y-midY)*k-44*sin(PI*k),
      carWidth+(74*unit-carWidth)*k,player.angle,time,player.boost);
}
let last=0,painted=0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt=last?min(.065,(now-last)/1000):0; last=now;
  if(document.hidden||mode==='paused'||mode==='over')return;
  if(mode==='ready'&&reduced.matches)return;
  time+=dt;
  if(mode==='ready'&&now-painted<32)return;
  if(mode==='launch') {
    launch=min(1,launch+dt/.65);
    if(launch===1)modeTo('play');
  }else if(mode==='play'){
    carry+=dt;
    const tick=1/120;
    while(carry>=tick&&mode==='play'){carry-=tick;step(tick)}
    $('hint').hidden=mode!=='play'||elapsed>2.5;
  }
  painted=now;draw();
}
let resizeTimer;
window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(resize,80);
});
resize();
requestAnimationFrame(frame);
})();
