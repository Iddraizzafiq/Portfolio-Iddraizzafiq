const by=id=>document.getElementById(id);
let bay;
const still=matchMedia('(prefers-reduced-motion:reduce)');
let slide=0;
function paintHero(){
  const cv=by('bay'), phone=matchMedia('(max-width:710px)').matches;
  const scale=Math.max(.8,cv.clientHeight/(phone?275:355));
  cv.width=Math.round(cv.clientWidth/scale);cv.height=Math.round(cv.clientHeight/scale);
  bay=Bay.scene(cv.width,cv.height,slide,!phone);
  Bay.draw(cv.getContext('2d'),bay,1.2);
}
paintHero();
new ResizeObserver(paintHero).observe(by('bay'));

const games=[
  {name:'Skyline Builder',phrase:'the skyline.',color:'#135b58',tag:'Featured',
   intro:'Tap to drop each floor. Line up the edges and build a tower above Kuala Lumpur.',
   blurb:'Every overhang falls into the bay, leaving less room for the next floor. A perfect landing keeps the whole block.',
   help:'Drop the gold floor when it lines up. A complete miss ends the run.',
   keys:['Tap','Space'],buttons:['Drop'],unit:'floors'},
  {name:'Jalur Junction',phrase:'the rails.',color:'#32599b',
   intro:'Take the night shift. Switch the tracks and guide each train to its platform.',
   blurb:'Match the train’s letter to its platform before it reaches the switch. Three wrong turns end your shift.',
   help:'Pick A, B or C before the switch locks. Use keys 1–3 or tap a platform.',
   keys:['Tap','1','2','3'],buttons:['A','B','C'],unit:'trains'},
  {name:'Monorail Rush',phrase:'the rush.',color:'#853c37',
   intro:'Jump the gates and collect coins on a rooftop rail ride across Lestari.',
   blurb:'Lift the monorail over striped gates and grab coins as the train picks up speed.',
   help:'Tap or press Space to jump. Clear the striped gates.',
   keys:['Tap','Space'],buttons:['Jump'],unit:'gates'},
  {name:'City Lights',phrase:'the lights.',color:'#51427a',
   intro:'Watch the districts glow, then light them up again in the same order.',
   blurb:'Four neighbourhoods, one growing pattern. Watch the lights, then repeat the sequence.',
   help:'Watch first, then tap the tiles in order or use keys 1–4.',
   keys:['Tap','1–4'],buttons:['1','2','3','4'],unit:'rounds'},
  {name:'Putar.',phrase:'a record.',intro:'Settle into the Kuala Lumpur listening room. Drop the needle on a jazz record.'},
  {name:'Night Watch',help:'Tap lit windows or press keys 1–9. A wrong tap costs one second.',unit:'lights',buttons:[]}
];

const stamps=[
 ['First storey','Land your first floor.'],
 ['High rise','Stack 10 floors in one run.'],
 ['Station master','Route 3 trains correctly.'],
 ['Sky rider','Clear 5 gates in a row.'],
 ['Night lights','Repeat 2 full sequences.'],
 ['Record collector','Open Putar.'],
 ['After hours','Ring the service bell.'],
 ['Last one out','Switch off 8 lights.']
];
const storageKey='lestari.arcade.v1';
let stored={},canSave=true;
try{stored=JSON.parse(localStorage.getItem(storageKey))||{}}catch{canSave=false}
const earned=new Set(Array.isArray(stored.stamps)?stored.stamps.filter(n=>Number.isInteger(n)&&stamps[n]):[]);
const scores=games.map((_,i)=>Math.max(0,Number(stored.best?.[i])||0));
let sound=stored.sound===true, audio,toastTimer;
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify({stamps:[...earned],best:scores,sound}))}
  catch{canSave=false;by('progressText').textContent='Progress is available for this visit only.'}
}
function toast(msg){
  clearTimeout(toastTimer);
  by('toast').textContent=msg;by('toast').hidden=false;
  toastTimer=setTimeout(()=>by('toast').hidden=true,2400);
}
function stamp(i){
  if(earned.has(i))return;
  earned.add(i);save();refreshPass();
  if(!by('game').open)toast('Stamp earned · '+stamps[i][0]);
}

// A tiny bitmap typeface for the illuminated signs.
const glyphs={
 a:[0,0,14,1,15,17,15],c:[0,0,15,16,16,16,15],d:[1,1,15,17,17,17,15],
 e:[0,0,14,17,31,16,15],g:[0,0,15,17,17,17,15,1,14],h:[16,16,30,17,17,17,17],
 i:[4,0,12,4,4,4,14],k:[16,16,17,18,28,18,17],l:[12,4,4,4,4,4,14],
 n:[0,0,30,17,17,17,17],o:[0,0,14,17,17,17,14],r:[0,0,22,25,16,16,16],
 s:[0,0,15,16,14,1,30],t:[8,8,30,8,8,9,6],u:[0,0,17,17,17,17,15],
 y:[0,0,17,17,17,17,15,1,14],'.':[0,0,0,0,0,12,12],
 0:[14,17,17,17,17,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,6,8,16,31],3:[30,1,1,14,1,1,30]
};
function pixelType(el,label,numeral=false){
  let d='',x=0;
  for(const ch of label){
    (glyphs[ch]||[]).forEach((bits,y)=>{
      for(let col=0;col<5;col++)if(bits&(16>>col))d+='M'+(x+col)+' '+y+'h1v1h-1Z';
    });
    x+='il. '.includes(ch)?5:6;
  }
  el.innerHTML='<svg role="img" aria-label="'+label+'" viewBox="0 0 '+(x-1)+' '+(numeral?7:9)+'" shape-rendering="crispEdges"><path d="'+d+'"/></svg>';
}
document.querySelectorAll('.number').forEach(n=>pixelType(n,n.textContent,true));
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kuala_Lumpur',hour:'2-digit',minute:'2-digit'});
function tick(){document.querySelector('time').textContent=clock.format(new Date())+' MYT'}
tick();setInterval(tick,15000);

function prepareSound(){
  if(!sound)return;
  try{audio ||= new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function ping(kind,n=0){
  if(!sound||!audio||audio.state!=='running')return;
  const notes={ok:[660,880],miss:[190,135],end:[392,330,261],tap:[[330,440,523,659][n%4]],bell:[659,988,1318]};
  notes[kind].forEach((freq,i)=>{
    const t=audio.currentTime+i*.08,osc=audio.createOscillator(),gain=audio.createGain();
    osc.type=kind==='bell'?'sine':'triangle';osc.frequency.value=freq;
    gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.09,t+.012);
    gain.gain.exponentialRampToValueAtTime(.001,t+(kind==='bell'?.75:.17));
    osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+.8);
  });
}
function setSound(){
  document.querySelectorAll('button[aria-label="Game sound"]').forEach(b=>{
    b.setAttribute('aria-pressed',String(sound));b.title=sound?'Mute games':'Turn on sound';
    b.querySelector('use').setAttribute('href',sound?'#sound':'#muted');
    b.onclick=()=>{sound=!sound;setSound();save();prepareSound();ping('tap',2)};
  });
}
setSound();

const putar=by('putar');
putar.addEventListener('click',()=>stamp(5));
function feature(n){
  slide=(n+5)%5;
  const item=games[slide];
  pixelType(by('phrase'),item.phrase);
  by('intro').textContent=item.intro;
  by('featured').textContent=item.name;
  by('featured').setAttribute('aria-label','Play '+item.name);
  by('launchText').textContent=slide===4?'Open Putar':'Start game';
  [...by('dots').children].forEach((b,i)=>{
    if(slide===i)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
  });
  paintHero();
}
for(let i=0;i<5;i++){
  const b=document.createElement('button');
  b.setAttribute('aria-label','Feature '+games[i].name);
  b.onclick=()=>feature(i);by('dots').append(b);
}
by('previous').onclick=()=>feature(slide-1);
by('next').onclick=()=>feature(slide+1);
by('launch').onclick=by('featured').onclick=()=>openGame(slide);
feature(0);
let swipe;
const hero=document.querySelector('.hero');
hero.addEventListener('touchstart',e=>swipe=e.touches.length===1?e.touches[0]:null,{passive:true});
hero.addEventListener('touchend',e=>{
  if(!swipe)return;
  const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.4)feature(slide+(dx<0?1:-1));
  swipe=null;
},{passive:true});

const demos=[];
const visible=new Set();
const watcher=new IntersectionObserver(entries=>entries.forEach(e=>{
  if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target);
}));
watcher.observe(by('bay'));
for(let i=0;i<4;i++){
  const game=games[i],card=document.createElement('article');
  card.className='cabinet'+(i===0?' big':'');
  card.style.setProperty('--trim',game.color);
  card.innerHTML='<div class="cab-title"><span>'+game.name+'</span><span class="tag">'+(game.tag||'0'+(i+1))+'</span></div>'+
    '<div class="card-body"><button class="preview-btn" aria-label="Play '+game.name+'"><canvas class="preview" width="480" height="270"></canvas></button>'+
    '<div class="details">'+(i===0?'<h3>Build the skyline</h3>':'')+'<p>'+game.blurb+'</p>'+
    '<div class="key-row">'+game.keys.map(k=>'<kbd>'+k+'</kbd>').join('')+'</div>'+
    '<button class="btn dark">Play <svg aria-hidden="true"><use href="#play"/></svg></button></div></div>';
  card.querySelectorAll('button').forEach(b=>b.onclick=()=>openGame(i));
  by('cabinets').append(card);
  const cv=card.querySelector('canvas'),demo=new Cabinet(i,true);
  demos.push({cv,demo});watcher.observe(cv);demo.draw(cv,scores[i]);
}
function reveal(){
  by('secret').querySelector('h3').textContent='Night Watch';
  by('secret').querySelector('p').textContent='Switch off as many lit windows as you can in 20 seconds. A wrong tap costs a second.';
  by('unlock').firstChild.textContent='Play Night Watch ';
  by('secret').querySelector('strong').textContent='✦';
}
if(earned.has(6))reveal();
by('unlock').onclick=()=>{
  if(!earned.has(6)){prepareSound();ping('bell');stamp(6);reveal()}
  else openGame(5);
};
