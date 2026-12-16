// Each catalog entry creates two adjacent stops on the horizontal rail.
const games = [{
  title:'Putar.', cover:'putar.svg', url:'../../Putar./',
  description:'Spend an evening above Kuala Lumpur. Drop the needle on a jazz record, play your own music or connect Spotify in a 3D listening room.'
}];
const $ = selector => document.querySelector(selector);
const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kuala_Lumpur',hour:'2-digit',minute:'2-digit'});
function updateTime(){ $('time').textContent=clock.format(new Date())+' MYT' }
updateTime(); setInterval(updateTime,15000);

const rack=$('.rack'),flip=$('#flip'),sides=$('#sides');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const end=games.length*2-1;
const clamp=value=>Math.max(0,Math.min(end,value));
let extensionLimit=0.515,stop=0,position=0,motion=0,drag=null,settleTimer,blocked=false;
const records=games.map((game,index)=>{
  const card=$('#record').content.firstElementChild.cloneNode(true);
  const cover=card.querySelector('.cover'),back=card.querySelector('.back');
  cover.setAttribute('aria-label','Open '+game.title+' game sleeve');
  cover.querySelector('img').src=game.cover;
  cover.onclick=()=>go(index*2+1,true);
  back.querySelector('.catalog span').textContent='MI — '+String(index+1).padStart(3,'0');
  back.querySelector('h2').textContent=game.title;
  back.querySelector('p').textContent=game.description;
  const play=back.querySelector('a');
  play.href=game.url;play.setAttribute('aria-label','Play '+game.title);
  $('#items').append(card);
  return {card,cover,back,play,jacket:card.querySelector('.jacket'),disc:card.querySelector('.vinyl')};
});
function render(value){
  position=clamp(value);
  records.forEach(({card,jacket,disc},index)=>{
    const relative=position-index*2;
    const turn=Math.min(1,Math.max(0,relative)),travel=relative-turn;
    card.hidden=Math.abs(travel)>=1;
    if(card.hidden)return;
    const arc=Math.sin(Math.PI*turn);
    const extension=(.295+turn*(extensionLimit-.295))*(1-arc*.77);
    card.style.transform='translateX('+(-extension*50-travel*160)+'%)';
    jacket.style.transform='translateY('+(-arc*9)+'%) rotateY('+(-180*turn+travel*46)+'deg) rotateZ('+(arc*3)+'deg)';
    disc.style.transform='translateX('+(extension*104)+'%) rotate('+(turn*42)+'deg)';
  });
}
function syncFaces(focus){
  const index=Math.floor(stop/2),isBack=stop%2===1;
  records.forEach(({cover,back},i)=>{
    cover.inert=i!==index||isBack;
    back.inert=i!==index||!isBack;
  });
  flip.querySelector('span').textContent=isBack?'Close sleeve':'Open sleeve';
  sides.textContent='Side '+(isBack?'B':'A')+'  ·  '+String(index+1).padStart(2,'0')+' / '+String(games.length).padStart(2,'0');
  if(games.length>1){
    for(const step of [-1,1]){
      const btn=document.createElement('button');
      btn.textContent=step<0?'←':'→';btn.setAttribute('aria-label',step<0?'Previous game':'Next game');
      btn.disabled=index+step<0 || index+step>=games.length;
      btn.onclick=()=>go((index+step)*2,true);
      if(step<0)sides.prepend(btn);else sides.append(btn);
    }
  }
  if(focus)(isBack?records[index].play:records[index].cover).focus({preventScroll:true});
}
function go(next,focus=false){
  clearTimeout(settleTimer);cancelAnimationFrame(motion);
  stop=clamp(next);
  const from=position,start=performance.now();
  const duration=reduced.matches||from===stop?0:Math.min(680,240+440*Math.abs(stop-from));
  function tick(now){
    const t=duration?Math.min((now-start)/duration,1):1;
    render(from+(stop-from)*(1-Math.cos(Math.PI*t))*.5);
    if(t<1)motion=requestAnimationFrame(tick);
    else {motion=0;syncFaces(focus)}
  }
  tick(start);
}
flip.onclick=()=>go(stop%2?stop-1:stop+1);
rack.addEventListener('click',e=>{
  if(e.target.closest('.vinyl'))go(stop%2?stop-1:stop+1);
});
rack.addEventListener('pointerdown',e=>{
  if(!e.isPrimary || e.button!==0 || e.target.closest('a'))return;
  blocked=false;
  drag={id:e.pointerId,x:e.clientX,from:position,moved:false};
});
rack.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=drag.x-e.clientX;
  if(!drag.moved&&Math.abs(dx)<6)return;
  if(!drag.moved){
    rack.setPointerCapture(e.pointerId);drag.moved=true;
    clearTimeout(settleTimer);cancelAnimationFrame(motion);
  }
  const distance=Math.max(155,rack.clientHeight*.83);
  render(drag.from+dx/distance);
});
function release(e){
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.moved){
    blocked=true;
    const delta=position-drag.from;
    go(Math.abs(delta)>.16?(delta>0?Math.ceil(position):Math.floor(position)):Math.round(position));
    setTimeout(()=>blocked=false,350);
  }
  drag=null;
}
window.addEventListener('pointerup',release);
window.addEventListener('pointercancel',release);
rack.addEventListener('click',e=>{if(blocked&&e.detail){e.preventDefault();e.stopPropagation()}},true);
rack.addEventListener('wheel',e=>{
  if(e.ctrlKey||drag)return;
  const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY);
  if(!horizontal && document.documentElement.scrollHeight>innerHeight+1)return;
  e.preventDefault();
  const delta=(horizontal?e.deltaX:e.deltaY)*(e.deltaMode===1?20:e.deltaMode===2?400:1);
  cancelAnimationFrame(motion);clearTimeout(settleTimer);
  render(position+delta/Math.min(460,innerWidth*.72));
  settleTimer=setTimeout(()=>go(Math.round(position)+(Math.abs(position-stop)>.13&&Math.round(position)===stop?Math.sign(position-stop):0)),105);
},{passive:false});
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();go(stop+(e.key==='ArrowRight'?1:-1),true);
  }else if(e.key==='Escape'&&stop%2)go(stop-1,true);
});
new ResizeObserver(()=>{
  extensionLimit=Math.min(.515,.974*rack.clientWidth/rack.clientHeight-1);
  render(position);
}).observe(rack);
syncFaces(false);render(0);
