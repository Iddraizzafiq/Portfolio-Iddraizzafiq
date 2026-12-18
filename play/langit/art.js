// Shared, resolution-independent artwork for the game and Play library.
window.LangitArt = (() => {
'use strict';
const {sin,cos,PI,min,max,round} = Math;
const tau=2*PI, H=720;
function random(seed) {
  return () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}
function gradient(g,x,y,u,v,colors) {
  const fill=g.createLinearGradient(x,y,u,v);
  colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
  return fill;
}
function glow(g,x,y,r,c) {
  const fill=g.createRadialGradient(x,y,0,x,y,r);
  fill.addColorStop(0,c); fill.addColorStop(1,c.slice(0,7)+'00');
  g.fillStyle=fill; g.fillRect(x-r,y-r,2*r,2*r);
}
function surface(w,h,scale,paint) {
  const img=document.createElement('canvas');
  img.width=Math.ceil(w*scale); img.height=Math.ceil(h*scale);
  const g=img.getContext('2d');
  g.scale(img.width/w,img.height/h);
  paint(g);
  return img;
}
function pen(g) {
  function box(x,y,w,h,c,r=0) {
    g.fillStyle=c;
    if(!r) g.fillRect(x,y,w,h);
    else { g.beginPath(); g.roundRect(x,y,w,h,r); g.fill(); }
  }
  function path(d,c,line,size=1) {
    const p=new Path2D(d);
    if(c) {g.fillStyle=c;g.fill(p)}
    if(line) {g.strokeStyle=line;g.lineWidth=size;g.stroke(p)}
  }
  function oval(x,y,w,h,c,line,size=1) {
    g.beginPath();g.ellipse(x,y,w,h,0,0,tau);
    if(c) {g.fillStyle=c;g.fill()}
    if(line) {g.strokeStyle=line;g.lineWidth=size;g.stroke()}
  }
  return {box,path,oval,grad:(...args)=>gradient(g,...args)};
}

function paintSky(g,W,sx,sy,r) {
  const {box,path,oval,grad}=pen(g), rand=random(118);
  let sky=g.createLinearGradient(0,0,0,H);
  for(const [i,c] of [[0,'#111941'],[.17,'#343c78'],[.345,'#905a92'],[.47,'#e47886'],[.59,'#ffad77'],[.68,'#ffdb99'],[1,'#ad6990']])sky.addColorStop(i,c);
  box(0,0,W,H,sky);
  glow(g,sx,sy,r*2.6,'#ff9168a1');
  for(let i=0;i<W*.13;i++){
    const x=rand()*W,y=rand()*260,a=rand();
    const s=.4+.65*rand();
    oval(x,y,s,s,'rgba(255,251,227,'+a*.81+')');
    if(a>.965){box(x-.4,y-3, .8,6,'#fff5deae');box(x-2,y-.35,4,.7,'#fff5deae')}
  }
  // Long, sunlit banks of cloud, with a second offset curl for the lower rim.
  function cloud(x,y,w,h,dark,edge) {
    const d='M0 0 Q5 -6 18 -7 Q20 -15 30 -14 Q35 -30 47 -18 Q54 -23 63 -10 Q77 -9 77 -5 Q90 -6 100 0 L80 1 L60 3 L52 2 L34 4 L15 2Z';
    g.save();g.translate(x,y);g.scale(w/100,h/25);
    path(d,edge);g.translate(-1,-1.7);path(d,dark);
    box(23,6,39,1.4,edge);box(56,9,13,1,edge);
    g.restore();
  }
  cloud(-W*.15,163,W*.53,73,'#34316399','#d776a14f');
  cloud(.73*W,162,.49*W,69,'#514281b8','#f19cb17d');
  cloud(.47*W,236,.31*W,22,'#915891a6','#ffc99d8c');
  cloud(.21*W,272,.36*W,34,'#774b8d85','#ffb29a75');
  cloud(.80*W,278,.29*W,29,'#b06292bb','#ffc29e');
  glow(g,sx,sy,r*1.79,'#ffcd72');
  oval(sx,sy,r,r,grad(sx,sy-r,sx,sy+r,['#fffad6','#fff1a9','#ffb66b']));
  oval(sx,sy,r*1.085,r*1.085,null,'#fff9ba42',1);
  for(let i=0;i<5;i++) {
    const y=.33+i*.137,half=Math.sqrt(1-y*y)*r;
    box(sx-half,sy+y*r,2*half,1.3+i*1.3,'#fb906a9c');
  }
  for(let i=0;i<25;i++){
    const x=rand()*W,y=210+rand()*250;
    box(x,y,rand()*W*.16,1+rand()*1.9,'#ffe9bc30',2);
  }
  cloud(sx+r*.52,sy+r*.36,r*2.6,20,'#fd9979e6','#ffd396');
  cloud(sx-r*2.3,sy+r*.68,r*1.91,16,'#fc9874cd','#ffda96af');
  for(let i=0;i<3;i++){
    const y=444+i*32;
    g.beginPath(); g.moveTo(0,H);
    for(let x=0;x<W+10;x+=9)
      g.lineTo(x,y+10*sin(.04*x+i)+9*sin(.016*x+2*i)+16*cos(.009*x-2*i)+rand()*7);
    g.lineTo(W,H);g.closePath();g.fillStyle=['#ce707a88','#b15f80b8','#995987'][i];g.fill();
  }
  // A distant flock, drawn against the sun.
  for(const [x,y,s] of [[.35,.58,1],[.48,.65,.75],[.67,.49,.62],[.19,.47,.73],[.9,.58,.53]]){
    g.save();g.translate(sx+x*r,sy-y*r);g.scale(s,s);
    path('M-8 -2Q-2 -2 0 1Q3 -3 8 -4 Q2 0 0 3Z','#6b435e');g.restore();
  }
}

function city(g,W,compact) {
  const {box,path,oval,grad}=pen(g), rand=random(1957);
  const navy='#363461', light='#ffcf93';
  const edge=(x,y,c='#ff7b68')=>{glow(g,x,y,6,c+'b4');oval(x,y,1.8,1.8,'#ffb59b')};
  // Dense stepped horizon. Different façades share the same light direction.
  function blocks(base,high,wid,col,side) {
    let x=0;
    while(x<W) {
      const w=min(W-x,Math.ceil(wid*(.43+.75*rand()))),h=high*(.2+rand()*.8);
      const y=base-h;
      box(x,y,w,h+60,col);box(x+w*.71,y,w*.29,h+60,side);
      box(x+w*.18,y-5,w*.53,6,col);
      if(rand()<.32)box(x+.35*w,y-17,1,16,col);
      if(rand()<.2)box(x,y,w*.8,1.5,'#ffbb9069');
      for(let i=x+3;i<x+w-3;i+=4)for(let j=y+6;j<base;j+=6)
        if(rand()<.32) box(i,j,rand()<.5?1.3:2.7,1.8,rand()<.67?'#ffd99b9e':'#b6caff70');
      x+=w;
    }
  }
  blocks(573,117,30,'#995783','#854e7b');
  blocks(602,126,44,'#654579','#584171');
  function twin(x,y,u) {
    g.save();g.translate(x,y);g.scale(u,u);
    // Petronas skybridge and diagonal braces.
    path('M-32 209L0 169L32 209M-32 155L-24 169M32 155L24 169',null,'#49406a',3);
    box(-36,159,72,12,'#473860');box(-35,162,70,2,light);
    for(const cx of [-36,36]){
      g.save();g.translate(cx,0);
      box(-1,0,2,47,'#363865');box(-2,24,4,22,'#494375');edge(0,0);
      oval(0,45,6,11,'#484671');
      for(const [i,tier] of [[40,8,7],[48,11,10],[59,13,10],[69,16,15],[84,19,25],[109,22,43],[152,24,58],[210,26,65],[275,29,160]].entries()){
        const [top,r,h]=tier;
        box(-r,top,2*r,h+1,grad(-r,0,r,0,['#b57886','#544272','#373968','#655580','#2e335e']));
        for(let j=top+1;j<top+h;j+=4.7){
          box(-r,j,2*r,1.5,'#d3b0b97a');
          box(-r,j,r*.58,1.55,'#ffce98c2');
          for(let k=-r+1;k<r-1;k+=4.5)if(rand()<.24)box(k,j,2.8,1.8,'#ffe9af');
        }
        box(-r,top,2*r,2,i<6?'#ffe6b8':'#ffb98f');
        for(const z of [-.6,-.28,.28,.6])box(z*r,top,1.4,h,'#363461aa');
      }
      g.restore();
    }
    g.restore();
  }
  function menara(x,y,u) {
    g.save();g.translate(x,y);g.scale(u,u);
    box(-1.2,0,2.4,70,navy);box(-2.6,31,5.2,40,navy);edge(0,0);
    for(let j=32;j<65;j+=8)box(-2.7,j,5.4,3,'#ff987a');
    path('M-5 89L-10 365H10L5 89Z',navy);
    path('M-5 120L-9 365H-5L-3 120Z','#be7893');
    path('M-7 65L-16 78L-30 84L-24 103L-7 118H7L24 103L30 84L16 78L7 65Z',navy);
    for(let i=0;i<3;i++)box(-30+i*2,85+i*6,60-4*i,2.4,i===1?'#f7948b':light);
    for(let i=-24;i<=24;i+=6)box(i,89,2,5,light);
    box(-11,69,22,3,light);box(-19,104,38,2,'#ff806c');g.restore();
  }
  function merdeka(x,y,u) {
    g.save();g.translate(x,y);g.scale(u,u);
    box(-21,0,2,111,navy);edge(-20,0);
    path('M-21 67L20 95L37 360H-40Z','#363965');
    path('M-21 67L-2 152L20 95Z M-2 152L-32 276L20 207Z','#8b577d');
    path('M-19 70L-3 150L20 96M-3 150L22 207L-32 276L-19 71L17 96',null,'#edaf98',1.7);
    for(let j=114;j<330;j+=6)for(let i=-17;i<21;i+=4)if(rand()<.23)box(i,j,2,1.6,'#ffe3b077');
    g.restore();
  }
  if(compact) {
    twin(.858*W,368,min(.66,W/496));
    menara(.19*W,387,.76);merdeka(.42*W,421,.64);
  } else {
    twin(.866*W,178,min(1.08,W/920));menara(.479*W,219,.99);merdeka(.382*W,358,.88);
  }
  blocks(646,142,57,'#393767','#302f5d');
  for(let x=0;x<W;x+=52){
    if(rand()<.48) {
      const y=470+rand()*95;
      box(x,y,34,220,'#393564');box(x,y,5,220,'#81567a');
      for(let j=y+3;j<641;j+=6)box(x+2,j,31,1.3,rand()<.28?'#f2bd8a':'#736292');
      box(x-1,y,36,3,'#ef998d');if(rand()<.4)edge(x+17,y-3);
    }
  }
  blocks(690,136,79,'#292959','#22254e');
}

function viaduct(g,W) {
  const {box,path,oval}=pen(g),rand=random(27);
  // Saloma-inspired pedestrian bridge, behind the moving monorail.
  const offset=W*.624;
  for(let i=-12;i<=12;i++) {
    const x=offset+i*8.3,y=621-20*cos(i*.135), r=9+5*sin(i*.48);
    path('M'+(x-r)+' 659 L'+(x+r)+' '+y+' L'+(x+16)+' 659Z','#592d64b0',i%3?'#ce6298':'#ff9b99',2);
  }
  box(0,654,W,3,'#b77580');box(0,657,W,19,'#1a2145');box(0,660,W,2,'#474374');
  box(0,666,W,2,'#111836');
  for(let x=32;x<W;x+=170){
    path('M'+x+' 673h61l-21 18v40h-19v-40Z','#171e40');
    box(x+2,674,57,3,'#0e1733');
    box(x-30,624,2,31,'#222344');
    path('M'+(x-29)+' 627q3 -9 16 -7',null,'#20274c',2);
    glow(g,x-13,621,12,'#ffb962a1');oval(x-13,621,4,1.2,'#ffde9c');
  }
  for(let x=0;x<W;x+=5){
    const y=699+11*sin(.012*x)+rand()*14;
    oval(x,y,12,10,'#141e40');box(x,y,10,36,'#141e40');
    for(let i=0;i<4;i++)oval(x+rand()*12,y-8-rand()*6,4,5,'#141e40');
  }
  function palm(x,y,h) {
    g.save();g.translate(x,y);g.scale(h/100,h/100);
    path('M-8 110Q-10 55 0 0Q-2 60 2 110Z','#141b3d');
    for(let i=0;i<9;i++){
      g.save();g.rotate(i*.51-2.12);
      const a=.72+rand()*.36;g.scale(a,a);
      path('M0 0Q15 -50 52 -26Q39 -28 34 -24L36 -29L29 -24L30 -29L22 -21L22 -25L17 -17L16 -20L9 -10L8 -12Z','#141b3d');
      g.restore();
    }
    g.restore();
  }
  palm(14,606,135);palm(W-45,648,94);palm(W-5,610,123);
}
function train(g) {
  const {box,path}=pen(g);
  path('M0 17V10Q3 0 16 0H205Q216 1 224 15L225 21H0Z','#ded0ca','#392e51',1);
  path('M3 11V9Q5 2 16 2H204Q212 3 217 12Z','#282a53');
  for(let x=13;x<206;x+=12)box(x,4,9,6,x%5?'#ffcf88':'#ffc078',1);
  box(0,14,223,3,'#e45555');
  for(let i=1;i<=2;i++)box(i*74,0,4,21,'#292342');
  glow(g,223,16,12,'#fff8be8c');box(221,14,4,3,'#fff5c3');
  box(9,20,203,3,'#171835');
}

function scenery(W,scale,compact=false,tile=false) {
  const sx=W*(compact?.51:.658),sy=compact?443:355;
  const r=min(compact?109:114,W*(compact?.235:.128));
  const sky=surface(W,H,scale,g=>paintSky(g,W,sx,sy,r));
  const horizon=surface(W,H,scale,g=>city(g,W,compact));
  const rail=surface(W,186,scale,g=>{g.translate(0,-534);viaduct(g,W)});
  const tram=surface(245,32,scale,g=>{g.translate(4,5);train(g)});
  const haze=surface(1,H,1,g=>{
    g.fillStyle=gradient(g,0,0,0,H,['#14194b10','#f6aba32e','#ffccc247','#b589b44a','#29254b55']);
    g.fillRect(0,0,1,H);
  });
  function loop(g,img,offset,y,h) {
    const x=-round((offset%W)*scale)/scale;
    g.drawImage(img,x,y,W,h);
    if(x<0)g.drawImage(img,x+W-.3,y,W+.3,h);
  }
  return (g,meters,time,flight)=>{
    g.drawImage(sky,0,0,W,H);
    loop(g,horizon,meters*.076,0,H);
    const t=(time*64+W*.30)%(W+255)-245;
    g.drawImage(tram,t,626,245,32);
    loop(g,rail,meters*.23,534,186);
    if(flight>0) {
      g.globalAlpha=flight;g.drawImage(haze,0,0,W,H);g.globalAlpha=1;
    }
    if(tile)return;
    for(let i=0;i<7;i++) {
      const x=(.09+.135*i)*W,y=55+sin(i*2.162+3)*38+46;
      g.globalAlpha=.45+.38*sin(i*2+time*1.7);
      const {box}=pen(g);
      box(x-3,y,6,.85,'#fffed7');box(x-.45,y-3,1,6,'#fffed7');
    }
    g.globalAlpha=1;
  };
}

// A liftback with enclosed wheel hubs, four light bars and paired ion jets.
function paintCar(g) {
  const {box,path,oval,grad}=pen(g);
  const ink='#1b1839';
  g.lineJoin='round';g.lineCap='round';
  const metal=grad(0,-14,0,31,['#ffbc73','#ff483a','#e02637','#931b48']);
  path('M-114 4L-131 -27L-116 -28L-79 4Z','#b01d39',ink,3);
  path('M-133 -27H-89L-83 -22H-129Z','#ff583e',ink,2.6);
  path('M-96 -9Q-66 -48 -21 -47C23 -48 39 -33 73 -12L97 -6L52 4H-77Z','#f9563a',ink,3.2);
  path('M-80 -11Q-56 -43 -22 -42L-5 -42C18 -42 42 -25 57 -13Q-5 -6 -80 -11Z',grad(0,-43,0,-6,['#8ef8ff','#498cbe','#22264c']),ink,3);
  path('M-49 -35L-37 -39L-54 -13L-69 -12ZM-9 -40L2 -39L-14 -13L-25 -13ZM7 -36L12 -34L0 -14L-5 -13Z','#fff8db51');
  path('M-18 -42L-2 -10H-15L-28 -42ZM29 -29L48 -14L43 -14Z',ink);
  path('M-66 -27Q-48 -41 -20 -42Q10 -45 37 -26',null,'#fff3bf',2);
  path('M-117 13L-124 -12L-90 -17L-46 -10Q28 -8 65 -15L111 -6Q131 -1 131 13L119 27L64 32L-90 32Z',metal,ink,3.6);
  path('M-121 -10L-90 -15L-45 -8L-89 -10L-121 -5ZM-26 -7Q42 -8 66 -13L113 -4L75 -8L32 -1Z','#ffcc84');
  path('M-114 18L-42 9L-29 24L40 19L70 5L131 9L129 19L114 30L-90 35Z','#94183c');
  path('M-97 23L47 23L110 16L132 13L121 26L94 33H-87Z','#282340',ink,3);
  path('M-36 27H34L28 31H-30Z M96 23L126 17L116 23Z','#79eeff');
  path('M-52 -9L-34 21H28L46 -5',null,'#831b37',1.5);
  path('M-44 -3H32L16 5H-32Z','#ff7a49');
  path('M-30 0H-16',null,ink,2.6);
  path('M95 -2L123 2L129 9H103Z',ink);
  path('M104 2L124 4L127 7H107Z','#fff4bd');
  path('M-123 -7L-99 -6L-108 5L-121 4Z',ink);
  path('M-121 -4L-105 -3L-109 1H-120Z','#ff8758');
  box(-126,9,19,10,ink,3);box(-126,10,6,8,'#aafffd',2);
  for(const cx of [-77,74]) {
    g.save();g.translate(cx,18);
    oval(0,0,28,27,ink,'#ec3d39',3.5);
    oval(0,0,22,22,'#41517a','#100f2d',2);
    oval(0,0,17,17,'#1c2046','#79fbff',4);
    oval(0,0,11,11,'#34799d','#7dffff',1.5);
    oval(0,0,6,6,'#bfffff');
    path('M-28 1Q-26 -27 0 -28Q26 -27 28 1L19 -6Q0 -25 -21 -6Z',grad(0,-28,0,2,['#ffc374','#ff4934','#d22738']),ink,2);
    path('M-19 -17Q-5 -29 14 -21',null,'#fff0a1',2.6);
    glow(g,0,16,28,'#22ebff52');
    g.restore();
  }
  glow(g,124,5,19,'#fff59e94');
}
let sprite;
function car(g,x,y,width,angle,time,power=0) {
  if(!sprite)sprite=surface(312,130,3,c=>{c.translate(156,65);paintCar(c)});
  g.save();g.translate(x,y);g.rotate(angle);g.scale(width/270,width/270);
  const {oval,path,grad}=pen(g);
  // Transparent wake and downward lift jets have no hit area.
  const length=124+sin(time*17)*9+power*91;
  g.save();g.translate(-119,14);g.scale(length/130,1);
  path('M0 -8L-167 -1L0 8Z',grad(-157,0,0,0,['#68fdff00','#3de9ff85','#ccffff']));
  path('M0 -3L-110 0L0 4Z',grad(-120,0,0,0,['#27e9ff00','#e8ffff']));
  glow(g,0,0,22,'#a4fdffbd');
  g.restore();
  for(const hub of [-77,74]) {
    const h=15+power*31+2*sin(time*28+hub);
    oval(hub,41,32,6,'#68edff49');
    g.fillStyle=grad(0,38,0,44+h,['#bcffff','#42edff55','#58ceff00']);
    g.fillRect(hub-12,38,24,h+6);
  }
  g.drawImage(sprite,-156,-65,312,130);
  g.restore();
}
return {pen,car,scenery,glow,surface,random};
})();
