// Langit shares its sprites and skyline with the live preview on the Play shelf.
window.LangitArt=(()=>{
'use strict';
const {sin,min,max,round,floor,abs}=Math;
const ink='#000', cream='#fff';
function random(seed){
  return ()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}
function sheet(w,h,paint){
  const a=document.createElement('canvas');
  a.width=w;a.height=h;
  const p=a.getContext('2d');p.imageSmoothingEnabled=false;paint(p);
  return a;
}
function block(g,x,y,w,h,color){
  g.fillStyle=color;g.fillRect(round(x),round(y),w,h);
}
function print(g,picture,palette,x=0,y=0){
  picture.forEach((row,j)=>{
    for(let i=0;i<row.length;i++){
      const color=palette[row[i]];
      if(color)block(g,x+i,y+j,1,1,color);
    }
  });
}
function stamp(g,s,x,y,w){
  const h=w*s.height/s.width;
  g.drawImage(s,round(x-w/2),round(y-h/2),w,h);
}

// A miniature rhinoceros hornbill. Its crest and long bill are one silhouette.
// The wing is drawn as four frames, with a separate blink for the title screen.
const colors={
  k:ink,d:ink,b:ink,v:cream,t:ink,a:cream,w:cream,s:cream,
  o:cream,y:cream,l:cream,r:ink,p:ink
};
function rim(p) {
  const source=sheet(p.canvas.width,p.canvas.height,q=>q.drawImage(p.canvas,0,0));
  p.clearRect(0,0,source.width,source.height);
  for(const [x,y] of [[1,0],[-1,0],[0,-1],[0,1]])p.drawImage(source,x,y);
  p.globalCompositeOperation='source-in';
  block(p,0,0,source.width,source.height,cream);
  p.globalCompositeOperation='source-over';
  p.drawImage(source,0,0);
}
const body=[
  '...................................',
  '........................kkk........',
  '....................kkkkyyk........',
  '................kkkkyyyyork........',
  '..............kkbbbbkyoorkkkk......',
  '.............kbvvbbbkkkkklllyk.....',
  '............kbbbbddwwdkklyyyyyk....',
  '...........kbbbdddwwwwklyyyyyyyk...',
  '...........kbbdddwwwkkwyyyyyyyork..',
  '..........kbdddddwwkkwkyyooooooork.',
  '..........kddddddwwwwkkookkkkkkork.',
  '.........kddddddppwwdkkrrrook.kkrk.',
  '.........kddddddpppwwwkkkkkk...kkk.',
  '.kkk....kdddddddddwwwwwk...........',
  '.kbbkkkkdddddddddwwwwwwk...........',
  '..kbbwsdkdddddddwwwwwwk............',
  '...kdwwddddddddwwwwwwsk............',
  '..kkwwddkkddddwwwwwssk.............',
  '.kdwsdkk..kkwwwwwsskk..............',
  '.kkkkk......kkkkkkk................',
  '...................................'
];
const wings=[
  [2,3,['kkkkk.........','kvaatkkkk.....','.kbttttbbkk...','.kdbbaattbbk..','..kdbbbbtbbbk.','..kddbbbvbbbk.','...kkdbbbbbbdk','.....kddbbbddk','......kkddddk.','........kkkk..']],
  [2,8,['kkkkkkk.......','kvaaaatkkkk...','.kbbtttttbbkk.','..kdbbaattbbbk','...kdbbbbbbdbk','....kkdbbbbbdk','......kkddddk.','........kkkk..']],
  [2,11,['......kkkkkk..','..kkkkttaabbkk','kkvtttttbbbbdk','kbbbbbbbbbbddk','.kkdbbbbdddk..','...kkkkkkkk...']],
  [5,12,['.....kkkkk..','...kkbbbbbk.','..ktatbbbdk.','.kttbbbbddk.','.ktbbvbbdk..','kabbdbddk...','kbddkdkk....','kdk.kk......','kk..........']]
];
let frames;
function bird(g,x,y,w,time,boost=0,vy=0){
  if(!frames)frames=Array.from({length:8},(_,i)=>sheet(36,22,p=>{
    print(p,body,colors);
    const [u,v,map]=wings[i%4];
    print(p,map,colors,u,v);
    if(i>=4){
      block(p,17,6,5,5,colors.d);block(p,19,11,2,1,colors.d);block(p,18,9,4,1,colors.w);
    }
    rim(p);
  }));
  const pose=boost>.01?floor((1-boost)*5):floor(time*10);
  const index=[0,1,2,3,2,1][pose%6]+(time%4.6>4.43?4:0);
  g.save();g.translate(round(x),round(y));
  if(vy)g.rotate(round(max(-.24,min(.3,vy/1600))*12)/12);
  stamp(g,frames[index],0,0,w);
  g.restore();
}
const glyphs=[
 ['1110000','1110000','1110000','1110000','1110000','1110000','1110000','1110000','1111111','1111111'],
 ['00111100','01111110','11100111','11100111','11100111','11111111','11111111','11100111','11100111','11100111'],
 ['11100011','11110011','11110011','11111011','11111011','11011111','11011111','11001111','11001111','11000111'],
 ['00111110','01111111','11100000','11100000','11101111','11101111','11100111','11100111','01111111','00111110'],
 ['111','111','111','111','111','111','111','111','111','111'],
 ['1111111','1111111','0011100','0011100','0011100','0011100','0011100','0011100','0011100','0011100']
];
let wordmark;
function logo(){
  // Build the block lettering at two pixels per cell for the bevelled edge.
  const w=glyphs.reduce((a,c)=>a+2*c[0].length+3,0)+1;
  return sheet(w,28,p=>{
    let x=2;
    const rows=[];
    for(const letter of glyphs){
      letter.forEach((row,j)=>{
        for(let i=0;i<row.length;i++)if(row[i]==='1')rows.push([x+i*2,3+j*2]);
      });
      x+=letter[0].length*2+3;
    }
    for(const [x,y] of rows)block(p,x-2,y-2,6,10,ink);
    for(const [x,y] of rows)block(p,x,y,2,2,cream);
    rim(p);
  });
}
function shine(g,x,y,size,c){
  const r=max(1,round(size));
  block(g,x-r,y,r*2+1,1,c);block(g,x,y-r,1,r*2+1,c);
  if(r>=3)block(g,x-1,y-1,3,3,c);
}
const starColors={k:ink,o:ink,y:cream,l:cream,w:cream};
const starImage=()=>{
  const rows=['......kk......','.....kyyk.....','.....kyyk.....','....kyllyk....','kkkkylwwlykkkk','kylwwwlyyyyyok','.kylwlyyyyook.','..kylyyyyook..','...kyyyyyok...','..koyyyyyook..','..koyykkyook..','..kyyk..kyok..','..kkk....kkk..'];
  return sheet(16,15,p=>{print(p,rows,starColors,1,1);rim(p)});
};
let pickup;
function star(g,x,y,width,t){
  pickup??=starImage();
  stamp(g,pickup,x,y+sin(t*3)*2,width);
  if(t%2<.63){
    const u=width/14;
    block(g,x+width*.47,y-5*u,u,3*u,cream);
    block(g,x+width*.47-u,y-4*u,u*3,u,cream);
  }
}


// Profiles are made from columns of solid pixels. The same columns are used
// to test collisions against spires, bridge decks and sloping roofs.
function building(g,kind,cx,y,scale,c,columns){
  const rect=(u,v,w,h=196)=>{
    const l=round(cx+u*scale),r=max(l+1,round(cx+(u+w)*scale));
    const top=round(y+v*scale),height=h===196?200:max(1,round(y+(v+h)*scale)-top);
    block(g,l,top,r-l,height,c);
    if(columns)columns.push([l-cx,r-cx,top,top+height]);
  };
  const tier=(v,w,h=196,x=0)=>rect(x-w/2,v,w,h);
  switch(kind){
    case 0: // Exchange 106
      tier(0,16);tier(3,20);tier(11,23);tier(14,28);tier(65,33);break;
    case 1: // Twin towers
      for(const x of [-11,11]){
        tier(0,1,9,x);tier(7,3,3,x);tier(10,5,4,x);
        for(const [v,w] of [[13,7],[17,9],[22,11],[29,13],[40,15],[55,17],[76,18]])tier(v,w,196,x);
      }
      tier(46,14,3);for(let i=0;i<5;i++)tier(48+i,2+2*i,1);
      break;
    case 2: // KL Tower
      tier(0,1,14);tier(10,3,8);tier(17,6,3);tier(19,10,3);tier(21,18,3);
      tier(23,27,3);tier(26,24,5);tier(31,20,2);tier(33,14,2);
      tier(35,10,3);tier(38,6);tier(91,10);break;
    case 3: // Merdeka 118
      rect(-10,0,1,20);for(let i=0;i<11;i++)rect(-10,15+i,2+i*2);
      tier(26,24);tier(52,26);tier(74,28);tier(96,30);break;
    case 4: // setbacks
      rect(5,0,1,11);rect(-8,9,16);tier(14,21);tier(24,27);tier(43,34);break;
    case 5: // two linked office blocks
      rect(-16,0,12);rect(-18,4,15);rect(3,11,13);rect(6,9,6);tier(25,13,4);tier(42,15,4);tier(62,36);break;
    case 6: // staggered penthouse
      rect(-11,7,27);rect(-5,3,14);rect(1,0,7);rect(-17,19,11);tier(60,38);break;
    case 7: // fluted crown
      for(let i=0;i<7;i++)rect(i*4-14,abs(i-3)*3,4);tier(18,30);tier(48,34);break;
    case 8: // rooftop garden and water tank
      rect(-11,0,7);rect(3,3,8);tier(6,27);tier(9,22);tier(13,30);tier(48,33);break;
    case 9:
      rect(5,0,1);rect(-9,8,16);rect(-10,9,21);rect(-17,18,29);rect(-17,30,34);break;
    case 10:
      tier(0,7);tier(3,14);tier(7,18);tier(11,22);tier(15,26);tier(33,30);tier(60,36);break;
    default:
      tier(0,18);rect(-14,4,22);tier(7,31);tier(56,37);
  }
}
const towerCount=12;
function obstacle(kind){
  const columns=[];
  const img=sheet(60,200,g=>{
    building(g,kind,30,0,1,ink,columns);
    // Shorter annexes overlap the base to keep the skyline continuous.
    for(const side of [-1,1]){
      const x=side===-1?-25:10,y=38+(kind*17+side*13+30)%35;
      block(g,30+x,y,15,200,ink);columns.push([x,x+15,y,200]);
      block(g,30+x+3,y-3,7,4,ink);columns.push([x+3,x+10,y-3,y+1]);
    }
    // Windows are clipped to the collision silhouette.
    const rand=random(kind+573);
    g.globalCompositeOperation='source-atop';
    for(let y=6;y<200;y+=4)for(let x=4;x<56;x+=3){
      if(rand()<.18)block(g,x,y,1,1,cream);
    }
    g.globalCompositeOperation='source-over';
    rim(g);
  });
  return {img,columns};
}

// One sheet shared by the guide, the library and the flight.
const atlas=new Image();
atlas.src=new URL('night.webp',document.currentScript.src).href;
const horizon=438;
function skyline(g,w,h) {
  block(g,0,0,w,h,ink);
  if(!atlas.naturalWidth)return;
  const width=atlas.naturalWidth,height=atlas.naturalHeight-horizon;
  const scale=max(w/width,h/height);
  g.drawImage(atlas,0,horizon,width,height,(w-width*scale)/2,0,width*scale,height*scale);
}

// Keep the fine ink work still and animate only the sprite and glints.
function postcard(canvas,library=false) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=!library,stop=false,back,raf,last=0;
  function paint(t=0) {
    if(stop||!visible||document.hidden||!back)return;
    const motion=!reduced.matches&&(!library||document.documentElement.classList.contains('allow-motion'));
    if(motion)raf=requestAnimationFrame(paint);
    if(t&&t-last<55)return;
    last=t;
    const w=canvas.width,h=canvas.height,time=motion?t/1000:0;
    ctx.drawImage(back,0,0);
    ctx.imageSmoothingEnabled=false;
    const size=min(w*.56,h*.92);
    wordmark??=logo();
    stamp(ctx,wordmark,w*.5,h*.43,size);
    for(const [x,y,k] of [[.27,.096,0],[.65,.2,2],[.16,.56,4],[.86,.36,5]]){
      shine(ctx,w*x,h*y,(.008+.005*sin(3*time+k))*h,cream);
    }
    const x=w*.5+sin(time*1.8)*w*.017,y=h*.69+sin(time*3)*h*.015;
    bird(ctx,x,y,size*.28,time);
  }
  function sync(){
    cancelAnimationFrame(raf);
    last=0;paint();
  }
  function resize(){
    if(stop)return;
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const scale=min(devicePixelRatio,2,1254/rect.width);
    canvas.width=round(rect.width*scale);
    canvas.height=round(rect.height*scale);
    back=sheet(canvas.width,canvas.height,g=>{
      g.imageSmoothingEnabled=true;
      skyline(g,canvas.width,canvas.height);
    });
    sync();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  atlas.addEventListener('load',resize,{once:true});
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  if(library){
    new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
  }
  resize();
  return {resize,stop(){
    stop=true;cancelAnimationFrame(raf);observer.disconnect();back=null;
    reduced.removeEventListener('change',sync);
    document.removeEventListener('visibilitychange',sync);
  }};
}

// Screen the city once at load time. Black gates remain distinct from the
// distant skyline, including where the two silhouettes cross.
function scenery(W,seed){
  const rand=random(seed);
  const h=360,w=max(554,round(W/2));
  const city=sheet(w,h,g=>{
    g.imageSmoothingEnabled=true;
    skyline(g,w,h);
    const pixels=g.getImageData(0,0,w,h),a=pixels.data;
    const matrix=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=4*(x+y*w);
      const level=8.5+7.5*a[i]/255;
      a[i]=a[i+1]=a[i+2]=matrix[(x&3)+4*(y&3)]<level?255:164;
    }
    g.putImageData(pixels,0,0);
  });
  const ground=sheet(w,33,g=>{
    block(g,0,0,w,33,ink);
    block(g,0,1,w,1,cream);
    for(let i=0;i<w;i+=8)for(let j=5;j<33;j+=5)
      if(rand()<.45)block(g,i,j,3,2,cream);
  });
  return (g,distance,t,flight)=>{
    g.save();g.scale(2,2);
    const shift=floor(distance*.048)+floor((w-W/2)/2);
    for(let i=0;i<=1;i++){
      const x=w*i-shift%w;
      g.save();g.translate(x,0);
      if((floor(shift/w)+i)%2){g.translate(w,0);g.scale(-1,1)}
      g.drawImage(city,0,0);g.restore();
      g.drawImage(ground,w*i-floor(distance*.5)%w,327);
    }
    g.restore();
  };
}
return {scenery,bird,star,obstacle,towerCount,postcard,atlas};
})();
