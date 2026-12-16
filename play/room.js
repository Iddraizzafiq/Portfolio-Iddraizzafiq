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
const room=$('room'),library=$('library'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
let current=0,finishMove=null;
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
library.addEventListener('touchstart',e=>touch=e.touches[0].clientX,{passive:true});
library.addEventListener('touchend',e=>{
  if(touch==null)return;
  const dx=e.changedTouches[0].clientX-touch;
  if(Math.abs(dx)>40)games.length>1?showGame(dx<0?1:-1):$('flip').click();
  touch=null;
},{passive:true});
function setView(open,animate=true){
  const view=open?'games':'desk';
  if(room.dataset.view===view)return;
  finishMove?.();
  const clip=$(open?'approach':'retreat');
  const instantly=!animate||reduce.matches||clip.error;
  room.dataset.view=view;
  library.inert=true;
  $('computer').inert=true;
  room.classList.add('moving');
  room.setAttribute('aria-busy','true');
  $('enter').hidden=open;
  $('back').hidden=!open;
  let timer,reveal;
  function finish(){
    if(finishMove!==finish)return;
    clearTimeout(timer);
    clearTimeout(reveal);
    room.classList.remove('entering','leaving');
    finishMove=null;
    clip.onended=clip.onerror=clip.onplaying=null;
    clip.pause();
    clip.classList.remove('running');
    room.classList.remove('moving');
    room.removeAttribute('aria-busy');
    library.inert=!open;
    $('computer').inert=open;
    if(animate)$(open?'play':'enter').focus({preventScroll:true});
    if(open && !reduce.matches)$('retreat').preload='auto';
  }
  finishMove=finish;
  if(instantly){finish();return}
  if(!open)room.classList.add('leaving');
  // Keep the still in place if inline video is blocked or too slow.
  timer=setTimeout(finish,650);
  clip.onplaying=()=>{
    if(finishMove!==finish)return;
    clearTimeout(timer);
    timer=setTimeout(finish,2000);
    clip.classList.add('running');
    if(open)reveal=setTimeout(()=>room.classList.add('entering'),960);
    else reveal=setTimeout(()=>room.classList.remove('leaving'),130);
  };
  clip.onended=clip.onerror=finish;
  clip.muted=true;
  clip.currentTime=0;
  clip.play().catch(finish);
}
function toggle(open){
  if(finishMove)return;
  history.replaceState(null,'',location.pathname+(open?'#games':''));
  setView(open);
}
$('computer').onclick=$('enter').onclick=()=>toggle(true);
$('back').onclick=()=>toggle(false);
window.addEventListener('keydown',event=>{
  if(event.altKey||event.metaKey||event.ctrlKey||event.repeat||finishMove)return;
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
window.addEventListener('pageshow',()=>finishMove?.());
setView(location.hash==='#games',false);
