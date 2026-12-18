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

const ink='#131613', paper='#ffefc9';

// A small, repeatable grain screen, drawn once rather than recalculated per frame.
function grain(g,w,h,weight) {
  const rand=random(1957);
  const plate=surface(223,223,1,p=>{
    const img=p.createImageData(223,223);
    for(let i=0;i<img.data.length;i+=4){
      const light=rand()>.48;
      img.data[i]=light?255:77;
      img.data[i+1]=light?249:42;
      img.data[i+2]=light?225:15;
      img.data[i+3]=Math.floor(rand()*weight);
    }
    p.putImageData(img,0,0);
  });
  g.fillStyle=g.createPattern(plate,'repeat');
  g.fillRect(0,0,w,h);
}

// A single profile for every landmark, from the title illustration to the hit area.
// The origin is the centre line at the very tip of the roof.
function tower(g,kind,color=ink,bounds=null) {
  const {box,path,oval}=pen(g);
  function solid(x,y,w,h){
    box(x,y,w,h,color);
    if(bounds)bounds.push({x,y,w,h});
  }
  function span(y,w,h,x=0){solid(x-w/2,y,w,h)}
  if(kind===0){
    // The Exchange 106, with a square lantern and inset crown.
    span(0,73,35);
    span(34,88,12);
    span(45,96,265);
    span(308,106,210);
  }else if(kind===1){
    for(const x of [-36,36]){
      span(0,3,26,x);
      span(21,5,10,x);
      oval(x,32,6,7,color);
      for(const [y,w,h] of [[29,9,10],[36,16,6],[41,21,8],[48,25,14],[61,32,19],[79,37,22],[100,44,42],[141,49,55],[195,55,325]])span(y,w,h,x);
    }
    span(146,30,10);
    path('M-16 187L0 152L16 187',null,color,3.2);
    if(bounds)bounds.push({x:-15,y:153,w:30,h:365});
  }else if(kind===2){
    // Menara KL's stepped antenna and observation pod.
    for(const [y,w,h] of [[0,3,34],[32,6,22],[53,12,9],[61,27,7],[67,34,8],[74,63,6],[79,90,7],[85,102,6],[90,94,18]])span(y,w,h);
    path('M-48 106L-37 120L-18 131L-13 144H13L18 131L37 120L48 106Z',color);
    if(bounds)for(let i=0;i<6;i++)bounds.push({x:-46+i*6,y:107+i*6,w:92-i*12,h:6});
    span(142,26,11);span(152,23,368);
  }else {
    // The angled crown of Merdeka 118.
    solid(-36,0,3.3,61);
    path('M-36 51L32 88L55 520H-55Z',color);
    if(bounds){
      for(let i=0;i<8;i++)bounds.push({x:-36,y:51+5*i,w:8.5*(i+1),h:5});
      for(let i=0;i<44;i++)bounds.push({x:-37-.43*i,y:89+10*i,w:69+.95*i,h:10});
    }
  }
}

function paintSky(g,W,portrait,tile) {
  const {box,path,grad}=pen(g);
  const sx=W*(tile ? .555 : portrait ? .51 : .679);
  const sy=tile?444:portrait?475:354;
  const r=tile?204:portrait?min(151,.376*W):min(218,.201*W);
  box(0,0,W,H,grad(0,0,0,H,['#fff1ce','#fbe6bb','#fad497','#efa466']));
  // Four flat inks on the sun, with negative space between the lower bands.
  g.save();g.translate(sx,sy);
  g.beginPath();g.arc(0,0,r,0,tau);g.clip();
  const bands=[[-1,-.24,'#f7b541'],[-.225,.02,'#f69531'],[.036,.25,'#ed722c'],[.27,.5,'#df4726'],[.525,1,'#bb3721']];
  for(const [a,b,c] of bands)box(-r,r*a,2*r,r*(b-a),c);
  g.restore();
  function cloud(x,y,w,h,c) {
    g.save();g.translate(x,y);g.scale(w/200,h/25);
    path('M0 0L37 -4Q40 -10 56 -8Q68 -25 87 -21Q100 -21 111 -10Q135 -16 143 -6L200 0Z',c);
    path('M49 5L120 3L151 5Z',c);
    g.restore();
  }
  cloud(sx-r*1.79,sy-.39*r,r*1.10,r*.094,'#fff4d5');
  cloud(sx+r*.55,sy-.63*r,r*1.58,r*.145,'#fff4d5');
  cloud(sx+r*.62,sy+.36*r,r*1.18,r*.078,'#ffedc8');
  if(!portrait&&!tile)cloud(-.058*W,116,.25*W,17,'#fff4d5');
  if(!tile){
    for(const [x,y,z] of [[.92,-.83,.96],[1.15,-.91,.68],[1.31,-.76,.52]]){
      g.save();g.translate(sx+x*r,sy+y*r);
      g.scale(z*r/220,z*r/220);g.rotate(-.16);
      path('M-15 -4Q-5 -4 0 2Q6 -5 16 -5Q5 -2 0 6Q-5 -1 -15 -4',ink);
      g.restore();
    }
  }
  grain(g,W,H,22);
}

function mountains(g,W) {
  const rand=random(901);
  for(const [base,c] of [[535,'#d88c50'],[576,'#b85934'],[613,'#863e2c']]){
    g.fillStyle=c;g.beginPath();g.moveTo(0,H);
    for(let i=0;i<=W+24;i+=24) {
      const y=base+15*sin(i*.024+base)+29*sin(i*.008+base*.16)+rand()*14;
      g.lineTo(i,y);
    }
    g.lineTo(W,H);g.fill();
  }
  grain(g,W,H,15);
}
function landmarkRow(g,W,portrait,tile) {
  const rand=random(861);
  function place(kind,x,y,k) {
    g.save();g.translate(W*x,y);g.scale(k,k);tower(g,kind);g.restore();
  }
  if(tile){
    place(1,.842,314,.98);
    place(2,.142,403,.87);
    place(3,.305,495,.68);
  }else if(portrait){
    place(1,.864,409,min(.77,W/555));
    place(2,.139,435,min(.68,W/545));
    place(3,.35,547,.41);
  }else {
    place(1,.877,234,min(1.03,W/1030));
    place(2,.462,325,.91);
    place(3,.355,422,.77);
    place(0,.974,470,.66);
  }
  // Low roofs stay below the player. Leave clear space around the spires.
  function blocks(base,variation,w,color){
    let x=0;
    while(x<W){
      const width=w*(.6+rand());
      const y=base-variation*rand();
      g.fillStyle=color;g.fillRect(x,y,width+.8,H-y);
      if(rand()>.4)g.fillRect(x+.25*width,y-6,width*.53,9);
      if(rand()>.88)g.fillRect(x+width*.75,y-17,1.5,20);
      x+=width;
    }
  }
  blocks(621,60,25,ink);
  blocks(662,30,46,ink);
}
// A carved palm silhouette at each edge of the print.
function palms(g,W,small) {
  const {path}=pen(g);
  for(const [x,y,h,d] of [[.003,516,1.18,1],[.067,602,.64,1],[.994,541,1.1,-1]]) {
    g.save();g.translate(x*W,y);g.scale(d*h*(small ? .57 : 1),h);
    path('M-28 230Q-4 69 0 1Q3 68 -8 230Z',ink);
    for(let i=0;i<7;i++){
      g.save();g.rotate(-2+i*.71);
      g.scale(.9+.12*cos(i),.78+.18*sin(i*4));
      path('M0 0Q20 -66 99 -39Q78 -42 62 -33L65 -39L59 -33L59 -40L52 -31L52 -37L46 -30L45 -36L38 -27L39 -33L30 -22L31 -29L20 -15L22 -21L13 -10L15 -17Z',ink);
      g.restore();
    }
    g.restore();
  }
}
function scenery(W,scale,portrait=false,tile=false) {
  const sky=surface(W,H,scale,g=>paintSky(g,W,portrait,tile));
  const hills=surface(W,H,scale,g=>mountains(g,W));
  const line=surface(W,H,scale,g=>landmarkRow(g,W,portrait,tile));
  const edge=tile?null:surface(W,290,scale,g=>{g.translate(0,-430);palms(g,W,portrait)});
  function drawSky(g,flight){
    g.drawImage(sky,0,0,W,H);
    // Keep the sky quieter behind the black obstacles.
    if(flight){
      g.globalAlpha=.5*flight;g.fillStyle=paper;g.fillRect(0,0,W,H);g.globalAlpha=1;
    }
    g.drawImage(hills,0,flight*50,W,H);
  }
  function skyline(g,meters,flight){
    const offset=-round((meters*.071%W)*scale)/scale;
    const top=flight*407, height=H-flight*385;
    g.globalAlpha=1-.62*flight;
    g.drawImage(line,offset,top,W,height);
    if(offset<0)g.drawImage(line,offset+W-.3,top,W+.3,height);
    g.globalAlpha=1;
    if(edge&&flight<1)g.drawImage(edge,0,430+flight*244,W,290);
    g.fillStyle=ink;g.fillRect(0,655,W,H-655);
  }
  // Composite once per view. Only separate the layers for takeoff and parallax.
  let plate,printed;
  return (g,meters,time,flight)=>{
    if(flight===0||flight===1){
      if(printed!==flight){
        plate=surface(W,H,scale,b=>{
          drawSky(b,flight);
          if(!flight)skyline(b,0,0);
        });
        printed=flight;
      }
      g.drawImage(plate,0,0,W,H);
      if(!flight)return;
    }else{
      plate=printed=null;
      drawSky(g,flight);
    }
    skyline(g,meters,flight);
  };
}

// Open cockpit biplane. The static airframe is cached at print resolution.
function airframe(g) {
  const {box,path,oval}=pen(g);
  const red='#d7331c', scarlet='#ed4c24', shade='#922719', yellow='#ffc24d';
  g.lineJoin='round';g.lineCap='round';
  // Far landing gear and elevator.
  path('M48 8L81 55L89 55L81 12Z',ink);
  oval(83,54,10,13,ink);
  path('M-104 1L-97 -31L-74 -30L-84 -1Z',shade,ink,2);
  // Leather helmet, brass goggles, fluttering scarf and windscreen.
  path('M-50 -26L-53 -52Q-35 -49 -30 -32L-28 -15Z',ink);
  path('M-41 -29Q-45 -50 -30 -52Q-15 -53 -14 -41L-10 -34L-16 -33L-17 -24Z',yellow,ink,2.5);
  path('M-42 -28Q-48 -45 -37 -51Q-24 -59 -15 -46L-24 -41L-26 -29Z','#563022',ink,2);
  path('M-43 -41H-19',null,'#f6ad44',3);
  oval(-19,-41,6.3,7,ink);oval(-17,-42,3.9,4.9,'#bcd6c9');
  oval(-16,-44,1.3,1.9,paper);
  path('M-44 -34L-21 -29L-20 -19H-47Z',red,ink,1.8);
  path('M-8 -20Q-14 -50 -3 -44Q7 -40 12 -24Z','#fff5cb',ink,2.8);
  // Tapered fuselage and rudder.
  path('M-135 1L-148 -39Q-152 -54 -133 -54Q-121 -54 -117 -47L-91 -13L-49 -21Q-20 -13 -7 -24Q45 -42 104 -29L116 -20L116 18L103 27Q67 43 -18 28L-126 10Z',red,ink,3.5);
  path('M-123 7L-22 12Q62 26 105 11L107 25Q58 45 -20 27Z',shade);
  path('M-135 -27H-105L-100 -20H-133ZM-140 -39H-114L-109 -32H-138Z',paper);
  path('M-107 -3L88 -14L89 -2L-78 3Z',paper);
  path('M-126 5L-145 11Q-150 14 -152 9L-150 3L-128 -5L-96 -5L-88 -2L-98 4Z',scarlet,ink,2.8);
  path('M-42 -19Q-21 -10 -8 -23L14 -29',null,ink,4);
  oval(-57,0,13.5,13.5,paper,ink,1.8);
  path('M-57 -11L-54 -4L-46 -4L-52 1L-50 9L-57 4L-64 9L-62 1L-68 -4L-60 -4Z',red);
  // Engine cowling.
  path('M82 -32H100Q112 -31 115 -22L115 21Q112 27 99 29L82 30Z',yellow,ink,3);
  path('M93 -32H108Q121 -31 125 -17V15Q121 28 107 29H93Z',scarlet,ink,2.7);
  oval(116,-1,11,26,ink);
  oval(119,-1,5,18,'#493122');
  for(let i=0;i<4;i++)box(65+i*4,-8,2.6,15,ink,1);
  // Two sets of trusses.
  path('M18 -23L35 -57L56 -28M62 -31L74 -57',null,ink,3.8);
  path('M-27 25L-10 -61L60 28L72 -60Z',null,ink,1.7);
  path('M-25 25L-10 -58M59 25L72 -60',null,ink,4);
  path('M29 27L55 59L81 23M51 24L55 59',null,ink,5);
  oval(55,57,14,15,ink);oval(55,57,7,8,yellow);oval(55,57,3.3,4,ink);
  // Upper and lower airfoils.
  path('M-42 -62L72 -71Q85 -72 96 -63L99 -58L-21 -53Q-42 -54 -42 -62Z',scarlet,ink,3);
  path('M-35 -60L86 -65L95 -60L-26 -55Z',shade);
  path('M-46 22L46 13L68 14L82 22L83 28L-24 36L-50 32Q-60 26 -46 22Z',red,ink,3);
  path('M-52 26L47 16L65 17L77 22L-42 29Z',scarlet);
  path('M-46 30L75 23L82 26L-22 34Z',shade);
  path('M-35 22L-25 21L-10 27L-20 28Z',paper);
}

let airplane;
function plane(g,x,y,width,angle,time,boost=0) {
  if(!airplane)airplane=surface(330,174,3,ctx=>{ctx.translate(165,87);airframe(ctx)});
  const {path,oval}=pen(g);
  g.save();g.translate(x,y);g.rotate(angle);g.scale(width/306,width/306);
  const wave=3*sin(time*7);
  if(boost>0) {
    g.save();g.globalAlpha=.8*boost;
    path('M-163 1L-248 4L-163 6ZM-174 14L-222 16L-174 17Z',paper);
    g.restore();
  }
  path('M-38 -32Q-58 -42 -72 '+(-38+wave)+'T-98 '+(-40-wave)+'L-93 '+(-34-wave)+'L-99 '+(-32-wave)+'Q-82 '+(-27+wave)+' -69 '+(-31+wave)+'T-38 -26Z','#b32e1a',ink,1.7);
  g.drawImage(airplane,-165,-87,330,174);
  // The two propeller blades are foreshortened around the engine's horizontal axis.
  g.translate(131,0);
  oval(0,0,11,57,'#ffefd439','#331c112c',1.2);
  g.save();
  const a=time*22;
  g.transform(1,0,.17*sin(a),cos(a),0,0);
  path('M-2 0Q-11 -58 1 -56Q8 -54 2 0Q11 58 -1 56Q-8 54 -2 0Z',ink);
  path('M-5 -47L5 -47L5 -43L-5 -43ZM-5 47L5 47L5 43L-5 43Z',paper);
  g.restore();
  oval(0,0,10,9,'#ee5224',ink,3);oval(4,-2,3,3,'#ffb53a');
  g.restore();
}
return {pen,plane,surface,random,scenery,tower,ink};
})();
