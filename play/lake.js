// A still, seeded panorama. Repaint only when the sky changes size.
const sky = document.querySelector('#lake');
function paintLake() {
  const w=sky.clientWidth,h=sky.clientHeight,d=Math.min(devicePixelRatio,1.6);
  sky.width=w*d; sky.height=h*d;
  const c=sky.getContext('2d');
  c.scale(d,d);
  let seed=19;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const horizon=h*.61;
  const wash=c.createLinearGradient(0,0,0,h);
  ['#cbe5f0','#e2eff1','#fff3de','#fce4c7','#9fc5cf','#d0e2df','#f9f4e8'].forEach((v,i)=>wash.addColorStop([0,.26,.48,.609,.61,.77,1][i],v));
  c.fillStyle=wash;c.fillRect(0,0,w,h);
  const sunX=w*.812,sunY=h*.31,r=Math.min(w*.053,h*.078);
  const light=c.createRadialGradient(sunX,sunY,r,sunX,sunY,r*4);
  light.addColorStop(0,'#fff1bf9c');light.addColorStop(1,'#ffdf9900');
  c.fillStyle=light;c.fillRect(0,0,w,h);
  c.fillStyle='#fff9de';c.beginPath();c.arc(sunX,sunY,r,0,Math.PI*2);c.fill();
  for(let i=0;i<15;i++){
    const x=random()*w,y=h*(.08+random()*.36);
    const width=Math.min(w*.23,h*.54)*(.5+random());
    const haze=c.createRadialGradient(x,y,0,x,y,width*.5);
    haze.addColorStop(0,'#fffefa8a');haze.addColorStop(1,'#fffefa00');
    c.fillStyle=haze;
    for(let j=0;j<25;j++){
      c.beginPath();c.ellipse(x+(random()-.5)*width,y-random()*width*.035,width*random()*.25,random()*width*.021,0,0,Math.PI*2);c.fill();
    }
  }
  c.strokeStyle='#315665a1';c.lineWidth=1.4;
  for (const [x,y,size] of [[.13,.27,10],[.17,.22,8],[.196,.25,6],[.87,.18,7],[.89,.16,4]]){
    const a=x*w,b=y*h,s=size*Math.min(w/900,1.25);
    c.beginPath();c.moveTo(a-s,b-s*.35);c.quadraticCurveTo(a-s*.3,b-s*.32,a,b+s*.24);
    c.quadraticCurveTo(a+s*.27,b-s*.48,a+s,b-s*.6);c.stroke();
  }
  const hills=['#b4bec2','#92aeb7','#7093a1','#537d8b','#376478'];
  hills.forEach((color,i)=>{
    const edge=horizon+i*i*h*.004;
    let jitter=0;
    c.beginPath();c.moveTo(0,edge);
    for(let x=0;x<=w+2;x+=2){
      const t=x/w;
      jitter=jitter*.92+random()*2-1;
      const rise=(.186-i*.029)*(.36+Math.abs(.5-t)*1.3)+.024*Math.sin(t*17+5*i)+.012*Math.cos(t*45+i)+.005*Math.sin(t*118+i*7);
      c.lineTo(x,edge-h*rise+jitter);
    }
    c.lineTo(w+2,edge);c.closePath();
    const mist=c.createLinearGradient(0,edge-h*.135,0,edge);
    mist.addColorStop(0,color);mist.addColorStop(1,color+'80');c.fillStyle=mist;c.fill();
    c.fillStyle='#fff4d93d';c.fillRect(0,edge,w,1);
  });
  for(let i=0;i<1250;i++){
    const t=random(),x=random()*w,y=horizon+h*.36*t;
    c.fillStyle=Math.abs(x-sunX)<r*(.3+2*t)*random()?'#fff9dca6':random()<.66?'#fffefb46':'#29688714';
    c.fillRect(x,y,random()*(3+50*t),.45+random()*t*1.5);
  }
  const veil=c.createLinearGradient(0,h*.65,0,h);
  veil.addColorStop(0,'#faf4e800');veil.addColorStop(.99,'#faf4e8');
  c.fillStyle=veil;c.fillRect(0,h*.65,w,h*.35);
}
new ResizeObserver(paintLake).observe(sky);
