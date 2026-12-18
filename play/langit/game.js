(() => {
'use strict';
const {scenery,bird,star,obstacle,towerCount,postcard,atlas}=window.LangitArt;
const {min,max,sin,cos,PI,abs,round}=Math;
const $=id=>document.getElementById(id);
const canvas=$('sky'),ctx=canvas.getContext('2d',{alpha:false});
const H=720, clamp=(v,l=0,h=1)=>max(l,min(h,v)), smooth=t=>t*t*(3-2*t);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const compact=matchMedia('(pointer:coarse)');


const sprites=Array.from({length:towerCount},(_,kind)=>obstacle(kind));
const citySeed=Math.floor(Math.random()*4294967296);

const player={x:0,y:0,vy:0,boost:0};
const save=(key,val)=>{try{localStorage.setItem('langit.'+key,val)}catch{}};
function read(key){try{return localStorage.getItem('langit.'+key)}catch{return null}}


let mode='ready',W,unit,sy,bg,gliding;
let points=0,cleared=0,stars=0,best=Number(read('best'))||0;
$('best').textContent=String(best).padStart(3,'0');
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

const intro=postcard($('night'));
document.querySelector('.scene').onclick=()=>{if(mode==='ready')act()};
function resize() {
  if(mode==='ready'){intro.resize();return}

  const oldUnit=unit,oldX=player.x;
  const {width,height}=canvas.getBoundingClientRect();
  if(!width||!height)return;
  W=width*H/height;
  const scale=min(2.5,devicePixelRatio*height/H,2600/W);
  canvas.width=round(W*scale);canvas.height=round(H*scale);
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  ctx.imageSmoothingEnabled=false;
  unit=clamp(W/1070,.48,1.06);
  sy=clamp(unit,.82,1);
  player.x=W*.235;
  if(oldUnit)for(const gate of gates)gate.x=player.x+(gate.x-oldX)*unit/oldUnit;
  bg=scenery(W,citySeed);

  $('hint').textContent=compact.matches?'Tap to flap':'Tap or press Space to flap';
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
// Draw without replacement so a short run sees a variety of rooftops.
// Bound the change in height so even adjacent high rises leave a way through.
let bag=[];
function pickKind(previous){
  if(!bag.length){
    bag=Array.from({length:towerCount},(_,i)=>i);
    for(let i=bag.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [bag[i],bag[j]]=[bag[j],bag[i]];
    }
    if(bag[bag.length-1]===previous)bag.reverse();
  }
  return bag.pop();
}
const overhead=[0,4,5,6,7,8,9,10,11];
function addGate(x){
  const number=nextKind++,last=gates[gates.length-1];
  const change=min(100,67+number*3);
  let y=346;
  if(last){
    const lower=max(224,last.y-change),upper=min(465,last.y+change);
    y=round(lower+Math.random()*(upper-lower));
  }
  const half=max(103,138-1.4*number);
  const kind=pickKind(last?.kind);
  const choices=overhead.filter(id=>id!==last?.top&&id!==kind);
  const top=choices[Math.floor(Math.random()*choices.length)];
  gates.push({x,y,half,kind,top,got:false,passed:false});
}
function addAhead(){
  while(gates[gates.length-1].x<W+318*unit){
    const distance=252+Math.random()*44;
    addGate(gates[gates.length-1].x+distance*unit);
  }
}
function begin(){
  if(performance.now()-lastEnd<490)return;
  unlockAudio();
  points=cleared=stars=meters=elapsed=nextKind=0;
  $('score').textContent='0';
  gates=[];effects=[];bag=[];
  const first=mode==='ready';
  launch=first&&!reduced.matches?0:1;
  modeTo(launch?'play':'launch');
  Object.assign(player,{y:346,vy:0,boost:1});
  if(first){intro.stop();resize()}
  addGate(player.x+351*unit);addAhead();
  gliding=true;
  $('status').textContent='Flight started. One point per gap, one extra per star.';
  note(294,587,.28);note(440,880,.34,.05,.13);
}
function boost() {
  gliding=false;
  player.vy=-316;player.boost=1;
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
  $('again').textContent=paused?'Resume':'Fly again';
  $('tips').textContent=!paused&&!cleared?$('instructions').textContent:'1 point per gap, plus 1 for every star.';
  $('status').textContent=$('caption').textContent+'. '+$('result-title').textContent+'. '+$('tally').textContent;
  $('again').focus({preventScroll:true});
  draw();
}
function resume() {
  if(mode!=='paused')return;
  unlockAudio();modeTo('play');
  // Ease a fast descent when control returns without moving the bird.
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
    stars++;burst(x,y,'#000');note(784,880,.21,.046);note(1175,1175,.32,.04,.075);
  }else{
    cleared++;note(523,659,.24,.054);
  }
  effects.push({x,y:y-40,vx:20,vy:-81,life:.51,text:'+1',color:'#fff'});
}
// The bird's head and breast matter. Feather tips and the end of the bill
// can skim the scenery. Columns are measured in the sprite's pixel grid.
const birdParts=[[-4,9,9,12],[6,7,14,8],[14,5,8,1]];
function hits(gate){
  const dx=(player.x-gate.x)/unit;
  if(abs(dx)>96)return false;
  const bottom=gate.y+gate.half,top=gate.y-gate.half;
  function intersects(kind,x,r,lo,hi){
    if(hi<=0)return false;
    for(const [left,right,y,end] of sprites[kind].columns){
      if(x+r>left && x-r<right && hi>y && lo<end)return true;
    }
    return false;
  }
  for(const [offset,r,up,down] of birdParts){
    const x=(dx+offset)/3;
    const a=player.y-up*unit,b=player.y+down*unit;
    if(intersects(gate.kind,x,r/3,(a-bottom)/(3*sy),(b-bottom)/(3*sy))||
       intersects(gate.top,x,r/3,(top-b)/(3*sy),(top-a)/(3*sy)))return true;
  }
  return false;
}
function step(dt) {
  elapsed+=dt;
  // Brief level flight gives the player time to find the bird. Any tap takes over.
  if(elapsed>.78)gliding=false;
  if(!gliding)player.vy=min(480,player.vy+1030*dt);
  player.y+=player.vy*dt;
  player.boost=max(0,player.boost-4*dt);
  const travel=(182+min(cleared*1.5,42))*dt;
  meters+=travel;
  if(player.y+12*unit>=654||player.y-14*unit<=0){report(false);return}
  for(const gate of gates){
    gate.x-=travel*unit;
    if(hits(gate)){report(false);return}
    if(!gate.got && abs(gate.x-player.x)<29*unit && abs(gate.y-player.y)<16+10*unit) {
      gate.got=true;score(gate.x,gate.y,true);
    }
    if(!gate.passed && gate.x<player.x-89*unit){
      gate.passed=true;score(player.x,player.y,false);
    }
  }
  if(gates[0].x< -140*unit)gates.shift();
  addAhead();
  for(const e of effects){e.x+=e.vx*dt;e.y+=e.vy*dt;e.life-=dt}
  effects=effects.filter(e=>e.life>0);
}

function drawGate(gate){
  const {x,y,half,kind,top,got}=gate;
  if(x>W+90*unit||x< -90*unit)return;
  ctx.save();ctx.translate(x,y);ctx.scale(unit*3,sy*3);
  const edge=half/(3*sy);
  ctx.drawImage(sprites[kind].img,-30,edge);
  ctx.scale(1,-1);
  ctx.drawImage(sprites[top].img,-30,edge);
  ctx.restore();
  if(!got)star(ctx,x,y,clamp(unit,.75,1)*38,time+x/90);
}

function draw(){
  if(!bg)return;
  const k=smooth(launch);
  bg(ctx,meters,time,k);
  ctx.save();
  if(launch<1)ctx.translate((1-k)*W*.56,0);
  for(const gate of gates)drawGate(gate);
  ctx.restore();
  for(const e of effects) {
    ctx.globalAlpha=clamp(e.life*4);ctx.fillStyle=e.color;
    if(e.text){
      ctx.font='bold 24px monospace' ;ctx.textAlign='center';ctx.lineWidth=3;
      ctx.strokeStyle='#000';ctx.strokeText(e.text,e.x,e.y);ctx.fillText(e.text,e.x,e.y);
    }else ctx.fillRect(e.x-2,e.y-2,4,4);
    ctx.globalAlpha=1;
  }
  const midX=W*.5+sin(time*1.7)*7,midY=350+sin(time*3.4)*10;
  const span=min(W*.29,149);
  bird(ctx,midX+(player.x-midX)*k,midY+(player.y-midY)*k-38*sin(PI*k),
       span+(max(36,57*unit)-span)*k,time,player.boost*k,player.vy*k);
}
let last=0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt=last?min(.065,(now-last)/1000):0; last=now;
  if(document.hidden||mode==='paused'||mode==='over')return;
  if(mode==='ready')return;
  time+=dt;

  if(mode==='launch') {
    launch=min(1,launch+dt/.65);
    if(launch===1)modeTo('play');
  }else if(mode==='play'){
    carry+=dt;
    const tick=1/120;
    while(carry>=tick&&mode==='play'){carry-=tick;step(tick)}
    const hideHint=mode!=='play'||elapsed>2.5;
    if($('hint').hidden!==hideHint)$('hint').hidden=hideHint;
  }
  draw();
}
let resizeTimer;
window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(resize,80);
});
$('instructions').textContent=compact.matches?'Tap to flap':'Tap or press Space to flap';
atlas.addEventListener('load',()=>{if(mode!=='ready')resize()});
resize();
requestAnimationFrame(frame);
})();

