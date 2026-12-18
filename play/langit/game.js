(() => {
'use strict';
const {pen,plane,surface,scenery,tower,ink}=window.LangitArt;
const {min,max,sin,cos,PI,abs,round}=Math;
const $=id=>document.getElementById(id);
const canvas=$('sky'),ctx=canvas.getContext('2d',{alpha:false});
const H=720, clamp=(v,l=0,h=1)=>max(l,min(h,v)), smooth=t=>t*t*(3-2*t);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const compact=matchMedia('(pointer:coarse)');
const gold='#f9b627';

// The upper silhouette is an overhanging, stepped ledge. The treads below
// describe both its inked outline and its clearance at the two corners.
const ledge=[[45,0],[55,6],[64,15],[70,22]];
function deck(g){
  g.fillStyle=ink;
  g.fillRect(-53,-516,106,487);
  for(const [r,y] of ledge)g.fillRect(-r,-36,2*r,36-y);
}
const sprites=[];
function prepareArt(scale) {
  const top=surface(176,528,scale,g=>{g.translate(88,516);deck(g)});
  for(let i=0;i<4;i++){
    const bounds=[];
    const bottom=surface(176,540,scale,g=>{g.translate(88,16);tower(g,i,ink,bounds)});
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
  const half=max(100,140-1.6*number);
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
  // Ease a fast descent when control returns without moving the plane.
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
  effects.push({x,y:y-40,vx:20,vy:-81,life:.51,text:'+1',color:star?gold:'#ffffff'});
}
// Slightly inset tail, wing/landing gear and engine. Ignore the scarf and propeller.
function hits(gate) {
  const dx=(player.x-gate.x)/unit;
  if(abs(dx)>115)return false;
  const cap=gate.y-gate.half,roof=gate.y+gate.half;
  for(const [offset,r,top,bottom] of airframeParts) {
    const x=dx+offset,y=player.y+offset*unit*sin(player.angle);
    for(const [width,step] of ledge){
      if(abs(x)<width+r && y-top*unit<cap-step*sy)return true;
    }
    const hi=(y+bottom*unit-roof)/sy;
    if(hi<=0)continue;
    const lo=(y-top*unit-roof)/sy;
    for(const b of sprites[gate.kind].bounds){
      if(x+r>b.x&&x-r<b.x+b.w&&hi>b.y&&lo<b.y+b.h)return true;
    }
  }
  return false;
}
const airframeParts=[[-26,6,8,2],[-13,7,7,4],[4,11,13,7],[13,4,12,13],[22,5,6,5]];
function step(dt) {
  elapsed+=dt;
  // Brief level flight gives the player time to find the plane. Any tap takes over.
  if(elapsed>.89)gliding=false;
  if(!gliding)player.vy=min(510,player.vy+1080*dt);
  player.y+=player.vy*dt;
  player.angle+=(clamp(player.vy/1960,-.155,.19)-player.angle)*min(1,dt*12);
  player.boost=max(0,player.boost-4*dt);
  const travel=(209+min(cleared*2.8,67))*dt;
  meters+=travel;
  if(player.y+13*unit>=655||player.y-13*unit<=0){report(false);return}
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
  const {path,oval}=pen(ctx);
  oval(0,0,16,16,'#ffcb54',ink,2);
  path('M0 -11L3 -3.7L11 -3L5 2L7 10L0 6L-7 10L-5 2L-11 -3L-3 -3.7Z','#8e351e');
  ctx.restore();
}

function draw(){
  const k=smooth(launch);
  bg(ctx,meters,time,k);
  const midX=W*(portrait ? .503 : .671),midY=(portrait ? 451 : 321)+sin(time*1.66)*5;
  const span=portrait ? min(215,W*.49) : min(363,W*.278);
  if(mode==='ready'){
    plane(ctx,midX,midY,span,-.125+.022*sin(time*1.66),time);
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
      ctx.strokeStyle='#161410cc';ctx.strokeText(e.text,e.x,e.y);ctx.fillText(e.text,e.x,e.y);
    }else ctx.fillRect(e.x-2,e.y-2,4,4);
    ctx.globalAlpha=1;
  }
  plane(ctx,midX+(player.x-midX)*k,midY+(player.y-midY)*k-44*sin(PI*k),
      span+(74*unit-span)*k,player.angle*k-.125*(1-k),time,player.boost);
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
