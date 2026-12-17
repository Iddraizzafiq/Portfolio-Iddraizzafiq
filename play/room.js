// Fixed-camera illustration adapted from Putar's own canvas renderer.
// Paint once at display resolution. Only the label, steam and birds move in CSS.
(() => {
'use strict';
const art = document.querySelector('.art');
const canvas = document.querySelector('#view');
const g = canvas.getContext('2d');
if (!g) return;
const sleeve = document.querySelector('.fallback');
const {max, min, sin, cos, PI} = Math;
const tau = PI * 2, A = .16, E = .69;
const ca = cos(A), sa = sin(A), se = sin(E), ce = cos(E);
let dpr, S, W, H, ox, oy;
const clamp = n => max(0,min(n,1));
function seed(n) {
 return () => ((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}

const project=(x,y,z)=>[ox+S*(x*ca-z*sa),oy+S*((x*sa+z*ca)*se-y*ce)];
function plane(x,y,z,face=false){
 let [u,v]=project(x,y,z);
 if(face)g.setTransform(dpr*S*ca,dpr*S*sa*se,0,dpr*S*ce,u*dpr,v*dpr);
 else g.setTransform(dpr*S*ca,dpr*S*sa*se,-dpr*S*sa,dpr*S*ca*se,u*dpr,v*dpr)
}
function screenSpace(){g.setTransform(dpr,0,0,dpr,0,0)}
function grad(x,y,w,h,cols){let l=g.createLinearGradient(x,y,w,h);cols.forEach((c,i)=>l.addColorStop(i/(cols.length-1),c));return l}
function rect(x,y,w,h,c,r=0){g.fillStyle=c;if(!r)g.fillRect(x,y,w,h);else{g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}}
function circle(x,y,r,c,h=r){g.beginPath();g.ellipse(x,y,r,h,0,0,tau);g.fillStyle=c;g.fill()}
function ring(x,y,r,c,t=1){g.beginPath();g.arc(x,y,r,0,tau);g.strokeStyle=c;g.lineWidth=t;g.stroke()}
function line(points,c,t=1){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=c;g.lineWidth=t;g.lineCap='round';g.stroke()}
function poly(p,c){g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=c;g.fill()}
function label(t,x,y,n,c='#393735',font='Mono',align='center'){g.fillStyle=c;g.font=(font==='Groove'?'700 ':'')+n+'px '+(font==='Groove'?'Arial,sans-serif':'monospace');g.textAlign=align;g.fillText(t,x,y)}
function shade(x,y,w,h,alpha=.3){
 g.save();g.translate(x,y);g.scale(w,h);let gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,'rgba(46,17,6,'+alpha+')');gr.addColorStop(1,'rgba(48,17,4,0)');circle(0,0,1,gr);g.restore()
}
function box(x,y,z,w,h,d,top,front,side,r=0){
 const l=x-w/2,b=z-d/2;
 plane(x,y,z);rect(-w/2,-d/2,w,d,front,r);
 screenSpace();
 const X=sa>0?l+w:l;
 poly([[X,y,b],[X,y+h,b],[X,y+h,b+d],[X,y,b+d]].map(v=>project(...v)),side);
 plane(l,y+h,b+d,true);rect(0,0,w,h,front);
 // horizontal bevel
 for(let i=Math.ceil(r);i>0;i--){plane(x,y+h-i,z);rect(-w/2,-d/2,w,d,front,r)}
 plane(x,y+h,z);rect(-w/2,-d/2,w,d,top,r)
}
function cylinder(x,y,z,r,h,cs,top){
 screenSpace();let [u,v]=project(x,y,z),R=S*r,B=R*se,H=h*S*ce;
 let color=Array.isArray(cs)?grad(u-R,0,u+R,0,cs):cs;
 circle(u,v,R,color,B);rect(u-R,v-H,2*R,H,color);plane(x,y+h,z);circle(0,0,r,top)
}

// -- Skyline --
function sky(horizon) {
 screenSpace();
 const r=seed(321), unit=horizon/480;
 g.scale(unit,unit);
 const width=W/unit, center=ox/unit;
 const gap=max(202,min(width*.158,310));
 const sun=center-gap*.72;
 rect(0,0,width,520,grad(0,0,0,490,['#252550','#695b99','#d37e87','#ffb274','#ffcf89']));
 function glow(x,y,size,colors) {
   const fill=g.createRadialGradient(x,y,0,x,y,size);
   colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color));
   circle(x,y,size,fill);
 }
 for(let i=0;i<70;i++) {
   const x=r()*width, y=r()*194;
   circle(x,y,.35+r(),i%3?'#ffedd58a':'#fffbeabb');
   if(i%23===0) {
     circle(x,y,3.6,'#ffedd5aa',.5);
     circle(x,y,.5,'#ffedd5cc',4.4);
   }
 }
 glow(sun,235,295,['#fff5ac','#ffb55e73','#ffb86700']);
 glow(sun,235,105,['#fffac6','#ffce816b','#ffc66900']);
 circle(sun,235,54,'#fff6c8');

 // Long, warm wisps soften the setting sun and trail over the foothills.
 for(let i=0;i<19;i++){
   const x=r()*width, y=60+r()*252, l=40+r()*171;
   const color=grad(x-l,y,x+l,y,['#ffdeda00','#ffd9c632','#ffe0ba5e','#ffdaa800']);
   for(let j=0;j<8;j++) {
     circle(x+(r()-.5)*l,y-r()*7,l*(.1+r()*.36),color,.6+r()*2.5);
   }
 }
 for (let i=0;i<3;i++) {
   const ridge=[[0,500]];
   for (let x=0;x<=width+15;x+=12) {
     ridge.push([x,301+i*38+sin(x*.012+i*2)*21+cos(x*.025)*13+sin(x*.069)*4+r()*6]);
   }
   poly([...ridge,[width,500]],['#c4808277','#b0657988','#925c7daa'][i]);
 }
 // A different density of evening lights for each layer of the city.
 function district(count,level,range,w,wall,side,light) {
   for(let i=0;i<count;i++) {
     const x=r()*width, y=level+range*r(), block=w*(.52+r()*.7);
     rect(x,y,block,505-y,wall);
     rect(x+block*.7,y,block*.3,505-y,side);
     rect(x,y,block,1,'#ffe1b05a');
     if(i%3===0)rect(x+block*.15,y-5,block*.52,5,wall);
     if(i%7===0)rect(x+block*.75,y-22,1.4,22,side);
     if(!light)continue;
     for(let b=y+6;b<485;b+=7)for(let a=x+3;a<x+block-5;a+=7) {
       const chance=r();
       if(chance<.095)rect(a,b,3.6,2.9,light);
       else if(chance<.26)rect(a,b,3.6,2.9,'#ecd7f029');
     }
   }
 }
 district(width/14,296,99,28,'#ad7084','#9d6981');
 district(width/18,331,81,44,'#885e7b','#745677','#ffca8799');

 function beacon(x,y) {
   glow(x,y,10,['#ff9874bb','#ff605900']);
   circle(x,y,2.2,'#ffe8be');
 }

 // Communications tower
 const kl=center-gap*1.17, top=184;
 poly([[kl-13,490],[kl-5,top],[kl+5,top],[kl+13,490]],grad(kl-8,0,kl+8,0,['#685574','#a66365','#fdb674']));
 rect(kl-1,top-100,2,105,'#583e65');
 for(let j=0;j<4;j++)rect(kl-1.5-j*.55,top-80+j*20,3+j*1.1,19,'#865568');
 for(let i=0;i<9;i++) {
   const w=28-i*2.4;
   rect(kl-w,top+i*4,2*w,4.3,i%2?'#714b65':'#ffcc89');
 }
 circle(kl,top,29,'#814d62',6);
 poly([[kl-28,top],[kl-5,top-8],[kl+5,top-9],[kl+28,top]],'#f7b578');
 beacon(kl,top-100);

 // Faceted spire on the far side of the window
 const x=center+gap, t=107;
 poly([[x-35,495],[x-28,t+41],[x+15,t],[x+25,t+85],[x+35,495]],'#5c4b70');
 poly([[x+15,t],[x-28,t+41],[x-35,492],[x-4,t+163]],'#be7376');
 poly([[x+15,t],[x-4,t+163],[x+21,t+93]],'#965e72');
 poly([[x-4,t+163],[x+28,t+186],[x+24,t+350]],'#745374');
 line([[x-34,442],[x-28,t+41],[x+15,t],[x+15,36]],'#ffc180',2.3);
 line([[x+15,36],[x+16,t]],'#78526b',1.35);
 beacon(x+15,36);

 // Twin towers with warm western faces, stepped crowns and a two-level bridge
 const dx=max(49,min(63,gap*.25)), roof=55;
 for(const u of [center-dx,center+dx]){
   poly([[u-4,roof+55],[u,roof],[u+4,roof+55]],'#ffe2a8');
   rect(u,roof,1.6,60,'#724564');
   beacon(u,roof);
   for(let j=0;j<60;j++){
     const w=[5,10,16,22,28,34,39,43][min(7,Math.floor(j/4))];
     const y=roof+44+j*7;
     const face=grad(u-w,0,u+w,0,['#ffb979','#fcd198','#b46965','#7c4f68','#573e62','#94607a','#573864']);
     rect(u-w,y,w*2,7.2,face);
     rect(u-w-1,y,w*2+2,1.55,'#ffd9a6c2');
     if (j%4===0 && j<31)rect(u-w-2,y-1,w*2+4,2.6,'#ffe4ba');
     for(let k=-w+5;k<w-2;k+=5.1){
       if(r()<.18)rect(u+k,y+2.8,2.5,2.25,'#ffe09cb8');
     }
   }
 }
 const span=dx-34;
 line([[center-span-6,301],[center,269],[center+span+6,301]],'#825775',4);
 rect(center-span,257,2*span,14,'#815775');
 for(let j=0;j<3;j++)rect(center-span,257+j*6,span*2,2,'#ffda8b');

 district(width/28,364,90,54,'#574a70','#433c60','#ffcb7bd9');
 district(width/33,410,50,62,'#352f51','#282846','#ffcb85eb');
 rect(0,0,width,482,grad(0,190,0,480,['#ed966200','#f3926e1f','#3e234233']));
 Object.assign(document.querySelector('.birds').style,{
   width: min(gap*.43,115)*unit+'px', left:(center+gap*.43)*unit+'px', top:(horizon-386*unit)+'px'
 });
}

// -- Putar's listening room --
function table(){
 plane(0,0,0);let width=max(W/S*2,2400),r=seed(322);
 rect(-width,-345,width*2,2900,grad(0,-345,0,540,['#eea460','#f8bc78','#e7a160','#d88751','#ae5e37']));
 for(let i=0;i<820;i++){
  let z=-345+r()*1490,x=(r()-.5)*width,l=40+560*r();
  g.strokeStyle=r()>.41?'#8b360e18':'#fff2b630';g.lineWidth=.4+r()*1.6;g.beginPath();g.moveTo(x,z);g.quadraticCurveTo(x+l*.52,z+r()*10-5,x+l,z+1);g.stroke()
 }
 for(let i=-345;i<1500;i+=155){rect(-width,i,width*2,2,'#78381352');rect(-width,i+2,width*2,2,'#fff2bb73')}
 for(let x of [-1070,-546,108,810])poly([[x,-345],[x+50,-345],[x-480,1200],[x-557,1200]],'#67301c24');
 rect(-width,-345,width*2,17,'#a35930');rect(-width,-345,width*2,5,'#ffc980');
 shade(0,109,565,360,.55);
 // Ground the cabinet on the desk and let the feet interrupt its shadow.
 rect(-330,-174,734,491,'#522b1d40',21);
 rect(-337,-177,721,474,'#391c1652',16);
 shade(20,263,488,80,.51);
 for(let sign of [-1,1]){
  let p=[[sign*485,-210],[sign*329,-295],[sign*143,-289],[sign*198,-140]];
  g.beginPath();g.moveTo(...p[0]);g.bezierCurveTo(...p[1],...p[2],...p[3]);g.strokeStyle='#36251e';g.lineWidth=7;g.stroke();
  shade(sign*500,-31,218,194,.49)
 }
}
function speaker(x){
 let z=-129,y=10,w=210,h=322,d=185;
 plane(x,0,z);shade(14,40,180,154,.55);
 poly([[-106,-86],[104,-86],[242,164],[27,164],[-100,90]],'#65351838');
 box(x,0,z,185,12,154,'#332823','#271f1b','#241815');
 box(x,y,z,w,h,d,'#cb7847','#9c4927','#844729',5);
 let r=seed(8);for(let i=0;i<78;i++)rect(-100+r()*200,-88,.6+r()*1.4,175,r()>.45?'#ffde982c':'#6f281b23');
 rect(-99,87,198,4,'#f29f5e',2);
 plane(x,10+h,z+d/2+.1,true);
 rect(-100,4,200,314,'#5d301c',5);rect(-96,9,192,303,grad(-98,0,93,255,['#463c33','#292421','#312820']),5);
 for(let i=0;i<540;i++)circle(r()*183-92,16+r()*290,.7,'#fff1ce15');
 for(let [cy,R] of [[70,45],[202,83]]){
  let gr=(...cols)=>grad(-R,cy-R,R,cy+R,cols);
  circle(0,cy+4,R+1,'#1c1714');circle(0,cy,R,gr('#a5947f','#484039','#7a6956'));circle(0,cy,R-2,'#191818');
  circle(0,cy,R*.91,gr('#605751','#1a1718','#3f3934'));ring(0,cy,R*.79,'#151416',4);
  circle(0,cy,R*.76,gr('#1d1b1b','#383535','#675e50'));ring(0,cy,R*.72,'#222123',1.2);
  for(let k=.38;k<.72;k+=.04)ring(0,cy,R*k,'#00000020');
  circle(1,cy+3,R*.36,'#131211');let b=g.createRadialGradient(-R*.13,cy-R*.18,0,0,cy,R*.35);
  b.addColorStop(0,'#776c61');b.addColorStop(.55,'#363331');b.addColorStop(1,'#151415');circle(0,cy,R*.35,b);
  for(let a=.785;a<tau;a+=PI/2)circle(R*.95*cos(a),cy+R*.95*sin(a),2,'#b5a591')
 }
 rect(-25,290,50,13,'#c59857',2);label('P U T A R',0,300,8,'#3a2b22');

}
function mug(x,z){
 plane(x,0,z);shade(21,29,128,91,.35);circle(0,0,80,'#6d3923');circle(0,-3,79,'#ac6539');ring(0,-3,70,'#6b321b',2);
 plane(x,54,z,true);ring(-53,0,31,'#a78c62',15);ring(-53,-3,31,'#ffebbc',11);
 cylinder(x,5,z,57,93,['#fff2cc','#ffebc0','#e7c69b','#b59470'],'#ffefcd');circle(0,0,50,'#907055');circle(0,3,48,'#462019');ring(0,3,45,'#8e4b25',2);
 line([[-35,15],[-25,26],[-13,30]],'#ce8958',2);
}
const metal=['#514d4b','#c9c4b8','#f8f5e9','#a29a87','#585450','#e6ddc8','#948b7e','#484441'];
const darkMetal=['#191816','#464441','#2d2b2a','#0e0e0f','#282626'];
function knob(x,z,r){
 cylinder(x,86,z,r+3,5,darkMetal,'#191b1c');cylinder(x,91,z,r,18,metal,'#cbc4b9');
 circle(0,0,r-2,grad(-r,-r,r,r,['#fbf7e7','#aea9a3','#f8f5e8']));
 for(let i=3;i<r-1;i+=2)ring(0,0,i,'#6a5c4820',.5)
}
function deck(){
 for(let x of [-290,290])for(let z of [-161,221])cylinder(x,0,z,37,28,darkMetal,'#211c18');
 box(0,18,32,715,31,476,'#47322a','#44261c','#2e211b',8);
 box(0,33,32,728,41,486,'#a45734','#904c2d','#5b2f1e',7);
 plane(0,72,275,true);let r=seed(9);
 for(let i=0;i<100;i++)rect(-356+r()*470,r()*33,60+r()*183,1,r()<.5?'#ffc27828':'#471c1121');
 rect(-355,3,710,2,'#ffc78685');
 box(0,72,32,724,13,482,'#fff5db','#b2a48e','#968676',9);
 plane(0,86,32);rect(-359,-239,718,477,grad(-340,-235,240,257,['#fff4db','#efe5ce','#d6cbb6']),12);
 for(let i=0;i<1200;i++)rect(r()*695-350,r()*460-230,1,1,'#987e5b24');
 for(let x of [-342,342])for(let z of [-219,220]){circle(x,z,4,'#756e65');circle(x-.6,z-.8,3.5,'#ada99d');line([[x-2,z-1],[x+1,z+1]],'#444',1)}
 label('Putar.',-321,-193,23,'#242322','Groove','left');label('STEREO   /   KL–01',-321,-178,8,'#554b42','Mono','left');
 shade(-46,15,291,257,.45);
 // Shadows on the plinth from the platter, pivot, knob and switches.
 for(const [x,z,r,h] of [[-56,-1,219,25],[231,-140,61,40],[210,172,29,23],[-298,183,26,12]]){
  shade(x+h*.55,z+h*.85,r*1.24,r*1.22,.57);
  circle(x+h*.32,z+h*.65,r,'#4d2b162e');
  circle(x+h*.16,z+h*.36,r+2,'#29180e2e')
 }
 // pitch slider
 rect(295,-40,38,174,'#b3a994',5);rect(297,-39,34,170,'#333230',4);
 for(let k=0;k<=20;k++)rect(281,(-30+7.5*k),k%5?7:11,1.7,'#524c44');
 rect(310,-30,6,150,'#141313',3);label('PITCH',313,149,10);
 label('VOLUME',210,218,10);label('RPM',298,218,10);
 for(let k=0;k<15;k++){let a=2.4+k*.33;line([[210+34*cos(a),172+34*sin(a)],[210+38*cos(a),172+38*sin(a)]],'#5b544d',1.8)}
 label('START / STOP',-298,218,9);
 cylinder(-298,86,215,30,5,darkMetal,'#3c3431');cylinder(-298,91,215,25,7,['#c94923','#93341e'],'#f3622e');ring(0,0,22,'#ff9354',1);
 poly([[-6,-10],[10,0],[-6,10]],'#ffe2a6');

 knob(210,204,28);
 plane(0,86,32);rect(267,154,61,34,'#292623',5);
 label('33',281,202,9);label('45',313,202,9);

 cylinder(-56,86,31,220,6,'#292623','#171618');
 cylinder(-56,92,31,215,16,metal,'#dfdbd0');
 for(let row=0;row<3;row++){
  plane(-56,95+row*5,31);
  for(let a=.02;a<PI;a+=.032){let x=215*cos(a-A),z=215*sin(a-A);circle(x,z,1.7,'#292829')}
 }
 ring(0,0,211,'#191917',5);circle(0,0,207,'#272627');
 cylinder(231,86,-108,61,8,darkMetal,'#242320');ring(0,0,55,'#b5aa97',2);ring(0,0,51,'#777065',1);
 cylinder(231,94,-108,36,22,metal,'#bfbaab');
 cylinder(231,116,-108,27,9,darkMetal,'#282521');
 cylinder(214,86,65,14,4,darkMetal,'#443e3b');
 cylinder(214,90,65,8,38,metal,'#201f20');
 cylinder(214,128,65,13,5,darkMetal,'#302d2a');
 ring(0,0,11,'#766857',1.3);

}
function drawTonearm(){
 const arm=1,a=.55,c=cos(a),d=sin(a);
 const point=(x,z,h)=>[231+x*c-z*d,h,-108+x*d+z*c];
 const surface=(x,z,h)=>{plane(...point(x,z,h));g.rotate(a)};
 const height=140;
 const tube=(h,offset=0)=>{
  plane(231+offset,h,-108+offset);g.rotate(a);
  g.beginPath();g.moveTo(0,-38);g.lineTo(0,137);g.bezierCurveTo(0,171,-29,177,-29,212);g.lineTo(-29,229)
 };
 // Cast the lifted arm onto the record and the deck.
 tube(86+25*arm,17-7*arm);
 g.lineCap='round';g.strokeStyle='#25160e3b';g.lineWidth=17;g.stroke();
 rect(-46,202,35,60,'#190e0b45',6);
 // Machined pivot ring and spring collar.
 cylinder(231,124,-108,30,11,darkMetal,'#191818');
 ring(0,0,26,'#d4b98b',2);
 for(let i=0;i<24;i++){const t=i*tau/24;line([[22*cos(t),22*sin(t)],[25*cos(t),25*sin(t)]],'#fff2c0',1)}
 // The counterweight is a cylinder along the axis of the arm.
 const bands=32;
 screenSpace();
 for(let i=0;i<bands;i++){
  const t=i*PI/bands,u=(i+1)*PI/bands;
  const rim=(theta,z)=>project(...point(23*cos(theta),z,140+23*sin(theta)));
  const shine=clamp(.45+.24*sin(t)-.18*cos(t)+.36*Math.pow(max(0,cos(t-2.1-A*.55)),40));
  poly([rim(t,-82),rim(u,-82),rim(u,-34),rim(t,-34)],'hsl(38,13%,'+shine*94+'%)');
 }
 for(let z=-82;z<=-34;z+=6){
  const edge=[];
  for(let i=0;i<=24;i++)edge.push(project(...point(23*cos(i*PI/24),z,140+23*sin(i*PI/24))));
  line(edge,'#372e26aa',1.5*S)
 }
 const end=[];
 for(let i=0;i<40;i++)end.push(project(...point(23*cos(i*tau/40),-34,140+23*sin(i*tau/40))));
 poly(end,'#514942');
 for(const [h,w,col] of [[-5,15,'#1a1919'],[-3,14,'#615954'],[0,13,'#a29f9a'],[2,10,'#f4e5c4'],[3,6,'#fffbee'],[4,2,'#ffffff']]){
  tube(height+h);g.strokeStyle=col;g.lineWidth=w;g.stroke()
 }
 cylinder(231,139,-108,20,12,metal,'#292723');
 ring(0,0,17,'#776851',2);
 cylinder(231,151,-108,12,4,darkMetal,'#b2ac9b');ring(0,0,9,'#e5dbc6',1);
 circle(0,0,6,'#433931');line([[-4,-2],[4,2]],'#181411',2);
 // The cartridge has a stepped shell, an orange stylus and a finger lift.
 surface(-29,234,86+25*arm);shade(0,6,27,40,.5);
 screenSpace();
 line([project(...point(-29,252,height-25)),project(...point(-29,259,height-29))],'#191314',2*S);
 for(let i=-24;i<=0;i+=2){
  surface(-29,233,height+i);
  if(i<-13)rect(-12,-9,24,34,i<-19?'#822b12':'#fa5f22',3);
  else rect(-16,-26,32,50,i<-6?'#161515':'#37312e',5)
 }
 rect(-16,-26,32,50,grad(-16,-13,16,17,['#857e70','#413e39','#282625','#4a4441']),5);
 rect(-13,20,26,5,'#ff6d2d',1);
 for(const z of [-6,1,8]){rect(-10,z,20,4,'#151414',2);rect(-9,z+3,18,1,'#968c77')}
 for(const x of [-8,8]){circle(x,-17,3,'#171512');circle(x,-18,2.6,'#d0c8b6');rect(x-2,-18,4,1,'#474039')}
 line([[14,-15],[36,-15],[43,-18]],'#171615',7);
 line([[14,-16],[36,-16],[43,-19]],'#afa48e',2)
}

function vinyl(){
 cylinder(-56,108,31,205,3,['#171516','#4b4343','#141318','#353037','#09090a'],'#101012');
 plane(-56,111,31);
 circle(0,0,205,'#121112');ring(0,0,204,'#605955',1.3);
 let r=seed(20);
 for(let rad=65;rad<201;rad+=.71)ring(0,0,rad,'rgba(210,204,202,'+(.04+r()*.23)+')',.35+r()*.24);
 for(let rad of [70,84,121,162,196]){ring(0,0,rad,'#100f10',3);ring(0,0,rad+1.9,'#e5dfd43b',.6)}
 let l=g.createConicGradient(-.37,0,0);['#ffffff00','#97abdd22','#ffffff51','#c3b6aa0c','#00000017','#00000047','#a9a9c300','#f6ede923','#ffffff07','#00000005','#a49ecd11','#ffffff47','#ffe3c719','#ffffff00','#00000013','#00000062','#aaceed00','#ffffff21','#b7cbff00','#ffffff00'].forEach((c,i)=>l.addColorStop(i/19,c));circle(0,0,202,l);
 ring(0,0,64,'#080706',3);

 // The spinning label is a small independent layer on this plane.
 const size = 124 * S;
 const platter = document.querySelector('.platter');
 const [left, top] = project(-56-62,111,31-62);
 Object.assign(platter.style, {
   width: size+'px', height: size+'px', left: left+'px', top: top+'px',
   transform: 'matrix('+[ca,sa*se,-sa,ca*se,0,0].join(',')+')'
 });
 plane(0,86,32);circle(-298,150,5,'#f65117');
 rect(269,156,28,28,'#f55a1d',4);
 plane(210,109,204);line([[0,-11],[0,-25]],'#34312e',3);
 // Raised fader cap running in a recessed steel channel.
 const fader=75;
 plane(313,86,fader);shade(7,13,47,28,.64);
 box(313,87,fader,52,12,22,'#5b5753','#1a1918','#343331',3);
 rect(-26,-11,52,21,grad(0,-11,0,10,['#ded2b7','#827e75','#464444','#716e68','#272523']),3);
 rect(-25,-2,50,4,'#161412');rect(-24,-1.7,48,2.5,'#fff0c6');
 for(const y of [-7,-5,5,7])rect(-22,y,44,.8,'#191513aa');

 drawTonearm();
}

function jacket() {
 if (!sleeve.naturalWidth) return;
 const x=518, z=250, w=208;
 plane(x,0,z-74); shade(10,10,153,134,.5);
 box(x,0,z-6,198,11,24,'#be7444','#61301c','#512616',3);
 const [u,v]=project(x,11,z), tilt=.46;
 g.setTransform(dpr*S*ca,dpr*S*sa*se,-dpr*S*sa*cos(tilt),
    dpr*S*(ca*se*cos(tilt)+ce*sin(tilt)),dpr*u,dpr*v);
 rect(-w/2,-w,w,w+4,'#40251b',2);
 g.drawImage(sleeve,-w/2,-w,w,w);
 rect(-w/2,-w,7,w,grad(-w/2,0,7-w/2,0,['#311c1644','#fffcf450','#fff0']));
}

let lastRender;
function paint() {
 W=art.clientWidth; H=art.clientHeight;
 if (!W || !H) return;
 // Match the display on standard screens and cap the large static backing store.
 dpr=min(window.devicePixelRatio || 1,2,Math.sqrt(2600000/(W*H)),3840/W,2400/H);
 const key = [W, H, dpr, sleeve.naturalWidth].join('/');
 if (key === lastRender) return;
 canvas.width=Math.round(W*dpr);
 canvas.height=Math.round(H*dpr);
 const compact=matchMedia('(max-width:740px)').matches;
 S=compact ? min(W/1560,H/875) : min(W/2470,H/938);
 ox=W*(compact ? .515 : .70);
 const horizon=H-max(.37*H,S*511);
 oy=horizon+S*345*se;
 sky(horizon);
 table();
 speaker(-487);
 speaker(516);
 jacket();
 mug(-495,193);
 deck();
 vinyl();
 const [u,v]=project(-495,98,193);
 Object.assign(document.querySelector('.steam').style,{
   left:(u-30*S)+'px', top:v+'px', width:85*S+'px', height:91*S+'px'
 });
 art.classList.add('ready');
 lastRender = key;
}

let scheduled, resizeTimer;
function redraw() {
 if (!scheduled) scheduled = requestAnimationFrame(() => {
   scheduled=0;
   paint();
 });
}
function resize() {
 if (!lastRender) return redraw();
 // While the window moves, scale the existing drawing instead of rebuilding the skyline.
 clearTimeout(resizeTimer);
 resizeTimer=setTimeout(redraw,120);
}
if ('ResizeObserver' in window) new ResizeObserver(resize).observe(art);
else window.addEventListener('resize',resize);
if ('IntersectionObserver' in window) {
 const observer = new IntersectionObserver(entries=>{
   for (const entry of entries) entry.target.classList.toggle('offscreen',!entry.isIntersecting);
 });
 observer.observe(art);
 observer.observe(document.querySelector('.library'));
}
if (sleeve.complete) redraw();
else {
 // Give the small SVG one frame to arrive and avoid drawing the full scene twice.
 sleeve.addEventListener('load',redraw,{once:true});
 sleeve.addEventListener('error',redraw,{once:true});
 setTimeout(()=>{if(!lastRender)redraw()},100);
}
})();
