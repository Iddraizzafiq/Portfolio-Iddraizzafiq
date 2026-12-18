// The library tile uses the game's actual artwork. Sleep while Putar is in view.
(() => {
  const tile=document.getElementById('langit-cover');
  const ctx=tile.getContext('2d',{alpha:false});
  if(!ctx||!window.LangitArt)return;
  const scale=tile.width/720;
  ctx.scale(scale,scale);
  const {scenery,plane}=window.LangitArt;
  let backdrop,frame,visible=false,last=0,time=0;
  function paint(now) {
    if(!backdrop)backdrop=scenery(720,scale,false,true);
    const moving=document.documentElement.classList.contains('allow-motion');
    if(moving)frame=requestAnimationFrame(paint);
    if(moving&&last&&now-last<56)return;
    if(last)time+=Math.min(.1,(now-last)/1000);
    last=now;
    backdrop(ctx,0,time+2,0);
    plane(ctx,354,375+8*Math.sin(time*1.65),365,-.14+.018*Math.sin(time*1.65),time);
  }
  function sync(){
    cancelAnimationFrame(frame);
    last=0;
    if(visible&&!document.hidden)frame=requestAnimationFrame(paint);
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(tile);
  }else{visible=true;sync()}
  new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',sync);
})();
