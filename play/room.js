const games = [{
  title: 'Putar.', cover: 'putar.svg', url: '../../Putar./?from=desk',
  genre: 'Music · Simulation',
  description: 'Spin a jazz record, play local tracks or connect Spotify.'
}];
const $ = id => document.getElementById(id);
const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kuala_Lumpur',hour:'2-digit',minute:'2-digit'});
function updateClock(){document.querySelector('time').textContent=clock.format(new Date())+' MYT'}
updateClock();
setInterval(updateClock,15000);
const room=$('room'),library=$('library');
let current=0;
function showGame(step){
  current=(current+step+games.length)%games.length;
  const game=games[current];
  $('title').textContent=game.title;
  $('count').textContent=[current+1,games.length].map(n=>String(n).padStart(2,'0')).join(' / ');
  $('description').textContent=game.description;
  $('genre').textContent=game.genre;
  $('cover').src=game.cover;
  $('play').href=game.url;
  $('play').setAttribute('aria-label','Play '+game.title);
  $('flip').setAttribute('aria-pressed','false');
  $('pages').hidden=games.length<2;
}
showGame(0);
$('next').onclick=()=>showGame(1);
$('prev').onclick=()=>showGame(-1);
$('flip').onclick=()=>{
  const btn=$('flip');
  btn.setAttribute('aria-pressed',String(btn.getAttribute('aria-pressed')!=='true'));
};
let touch=null;
library.addEventListener('touchstart',e=>touch=e.touches.length===1?e.touches[0].clientX:null,{passive:true});
library.addEventListener('touchcancel',()=>touch=null,{passive:true});
library.addEventListener('touchend',e=>{
  if(touch==null)return;
  const dx=e.changedTouches[0].clientX-touch;
  if(Math.abs(dx)>40)games.length>1?showGame(dx<0?1:-1):$('flip').click();
  touch=null;
},{passive:true});
function setView(open,animate=true){
  moveCamera(open,animate);
  room.dataset.view=open?'games':'desk';
  library.inert=!open;
  $('computer').inert=open;
  $('enter').hidden=open;
  $('back').hidden=!open;
  if(animate)$(open?'play':'enter').focus({preventScroll:true});
}
function toggle(open){
  history.replaceState(null,'',location.pathname+location.search+(open?'#games':''));
  setView(open);
}
$('computer').onclick=$('enter').onclick=()=>toggle(true);
$('back').onclick=$('minimize').onclick=()=>toggle(false);

// Ignore momentum from a previous gesture and leave browser zoom shortcuts alone.
let lastWheel=-Infinity;
room.addEventListener('wheel',event=>{
  if(event.ctrlKey||event.metaKey||Math.abs(event.deltaY)<=Math.abs(event.deltaX))return;
  const now=performance.now();
  const fresh=now-lastWheel>180;
  lastWheel=now;
  if(fresh && (event.deltaY>0)!==(room.dataset.view==='games'))toggle(event.deltaY>0);
},{passive:true});
window.addEventListener('keydown',event=>{
  if(event.altKey||event.metaKey||event.ctrlKey||event.repeat)return;
  if(room.dataset.view==='games'){
    if(event.key==='Escape')toggle(false);
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();
      if(games.length===1)$('flip').click();
      else showGame(event.key==='ArrowRight'?1:-1);
    }
  }
  if(event.key==='Enter'&&!event.target.closest('a,button')){
    event.preventDefault();
    if(room.dataset.view==='games')$('play').click();else toggle(true);
  }
});
window.addEventListener('hashchange',()=>setView(location.hash==='#games'));
setView(location.hash==='#games',false);
