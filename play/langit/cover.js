// The library tile uses the game's actual artwork. Sleep while Putar is in view.
(() => {
  const tile=document.getElementById('langit-cover');
  const ctx=tile.getContext('2d',{alpha:false});
  if(!ctx||!window.LangitArt)return;
  const scale=tile.height/720,W=tile.width/scale;
  ctx.imageSmoothingEnabled=false;
  ctx.scale(scale,scale);
  const {scenery,mascot,title}=window.LangitArt;
  let backdrop,frame,visible=false,last=0,time=0;
  function paint(now) {
    if(!backdrop)backdrop=scenery(W);
    const moving=document.documentElement.classList.contains('allow-motion');
    if(moving)frame=requestAnimationFrame(paint);
    if(moving&&last&&now-last<56)return;
    if(last)time+=Math.min(.1,(now-last)/1000);
    last=now;
    backdrop(ctx,0,time+2,0);
    title(ctx,W,time,true);
    mascot(ctx,W,time,true);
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
