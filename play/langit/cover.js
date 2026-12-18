// The library tile uses the game's actual artwork. Sleep while Putar is in view.
(() => {
  const tile=document.getElementById('langit-cover');
  const ctx=tile.getContext('2d',{alpha:false});
  if(!ctx||!window.LangitArt)return;
  ctx.scale(.9,.9);
  const {scenery,car}=window.LangitArt;
  let backdrop,frame,visible=false,last=0,time=0;
  function paint(now) {
    if(!backdrop)backdrop=scenery(1050,.9,false,true);
    const moving=document.documentElement.classList.contains('allow-motion');
    if(moving)frame=requestAnimationFrame(paint);
    if(moving&&last&&now-last<56)return;
    if(last)time+=Math.min(.1,(now-last)/1000);
    last=now;
    backdrop(ctx,0,time+2,0);
    car(ctx,680,360+10*Math.sin(time*1.6),322,-.08+.024*Math.sin(time*1.6),time,.3);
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
