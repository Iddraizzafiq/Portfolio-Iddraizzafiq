// Lestari Bay. The buildings, water and sky are painted once per size.
// A separate strip of elevated rail, train and beacons animates above it.
const Bay = (() => {
  const themes = [
    ['#071429','#113052','#216785','#65b4be','#ffc99a','#ffdf9e'],
    ['#10254d','#214c76','#54749a','#ff9272','#ffdf9c','#ffdc8d'],
    ['#101438','#353573','#645a9e','#f78b9a','#ffbd90','#ffdcba'],
    ['#08132d','#232558','#403f88','#4dbfba','#f3b4c7','#9effe3'],
    ['#2c1940','#673552','#c75f5b','#ff9d63','#ffebb0','#ffefb8']
  ];
  const ink='#06192d', aqua='#71f0df', butter='#ffdc88';
  function scene(w,h,index=0,wide=false) {
    const sheet=document.createElement('canvas');
    sheet.width=w;sheet.height=h;
    const g=sheet.getContext('2d'), p=themes[index], lamps=[],stars=[];
    let seed=1735;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const r=n=>Math.floor(rand()*n);
    const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),Math.ceil(a),Math.ceil(b))};
    const grad=(x,y,X,Y,stops)=>{
      const cg=g.createLinearGradient(x,y,X,Y);
      stops.forEach(([pos,c])=>cg.addColorStop(pos,c));return cg;
    };
    function glow(x,y,r,c) {
      const a=g.createRadialGradient(x,y,0,x,y,r);
      a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00');
      rect(x-r,y-r,r*2,r*2,a);
    }
    function circle(x,y,r,c) {
      for(let d=-r;d<=r;d++){const a=Math.round(Math.sqrt(r*r-d*d));rect(x-a,y+d,2*a+1,1,c)}
    }
    const base=Math.round(h*.867), unit=Math.min(h/350,w/(wide?455:355));
    const origin=Math.round(w*(wide?.707:.555));
    const X=off=>Math.round(origin+unit*off);
    rect(0,0,w,h,grad(0,0,0,base,[[0,p[0]],[.36,p[1]],[.7,p[2]],[.89,p[3]],[1,p[4]]]));
    glow(X(18),base,195*unit,p[4]+'90');
    for(let i=0;i<w*h/780;i++){
      let x=r(w),y=r(base*.76);
      rect(x,y,1,1,'rgba(222,247,255,'+(.13+rand()*.6)+')');
      if(i%15===0)stars.push([x,y,rand()*6]);
    }
    // Low ivory moon and scattered pixel clouds.
    const mx=X(-81),my=base-Math.round(209*unit),mr=Math.round(20*unit);
    glow(mx,my,mr*4,p[5]+'3f');glow(mx,my,mr*1.7,p[5]+'4a');
    circle(mx,my,mr,p[5]);
    for(let i=0;i<23;i++){
      const x=(rand()-.5)*mr*1.4,y=(rand()-.5)*mr*1.32;
      circle(mx+x,my+y,r(3)+1,i%3?'#ffe5a842':'#ecaa7038');
    }
    function cloud(x,y,s,l) {
      const a=Math.round(s*unit),n=10+r(14);
      for(let i=0;i<n;i++){
        let u=rand(),hh=Math.round((1-Math.abs(u-.46)*1.68)*a*(.045+rand()*.096));
        let xx=x+(u-.5)*a,ww=2+r(a*.27);
        rect(xx,y-hh,ww,hh+1,l);
        if(i%5===0)rect(xx,y+2+r(4),ww*1.7,1,'#ffd49e42');
      }
    }
    for(let i=0;i<17;i++)cloud(r(w),base-(40+r(148))*unit,36+r(78),'#253d6296');
    cloud(mx-mr*.96,my+mr*.65,61,'#395975');
    cloud(X(135),base-200*unit,92,'#304e6c');
    for(let i=0;i<2;i++){
      g.beginPath();g.moveTo(0,base);
      for(let x=0;x<=w+2;x+=2) {
        const y=(27-i*9)+Math.sin(x*.025+i*3)*7+Math.sin(x*.072)*2+r(3);
        g.lineTo(x,base-y*unit);
      }
      g.lineTo(w,base);g.fillStyle=i?'#163550':'#386581';g.fill();
    }
    function tower(x,y,a,b,layer) {
      const shades=[['#28516a','#2b5971','#31647a'],['#102a46','#173752','#204866'],['#091b33','#0f2944','#133451']][layer];
      const side=Math.max(3,Math.floor(a*.35)), bright=rand()>.5?butter:'#88cfe1';
      rect(x,y,a,b,shades[0]);rect(x,y,side,b,shades[1]);
      if(rand()>.33)rect(x+2,y-3,a*.53,4,shades[1]);
      if(rand()>.7)rect(x+4,y-9,1,9,shades[2]);
      if(layer){
        const step=3+r(3);
        rect(x,y,side,1,'#6f98a4');
        for(let j=3;j<b-2;j+=step){
          for(let k=2;k<a-1;k+=3){
            rect(x+k,y+j,step>3?2:1,1+r(2),rand()>(layer===2?.79:.91)?bright:shades[2]);
          }
        }
        if(a>17&&rand()>.55)rect(x+a-3,y+2,1,b-2,rand()>.5?'#37aaaf':'#cf8567');
      }
    }
    function blocks(layer,low,high) {
      for(let x=-5;x<w;){
        const a=Math.max(5,Math.round(unit*(8+r(18))));
        const b=Math.round(unit*(low+r(high-low))*(.7+.3*Math.sin(x*.067)));
        tower(x,base-b,a,b,layer);
        x+=a+r(3);
      }
    }
    blocks(0,29,96);blocks(1,27,111);
    function beacon(x,y){lamps.push([x,y]);rect(x-1,y,3,2,'#ff8463')}
    function twins(center) {
      // The two star-plan silver towers and their suspended skybridge.
      for(const x of [center-24,center+24]){
        const y=base-226;
        rect(x,y,1,29,'#a5d6de');beacon(x,y);
        for(let row=0;row<173;row++){
          const rad=row<12?Math.floor(row*.32)+1:row<29?6:row<41?9:row<71?11:row<92?13:row<128?15:17;
          let edge=row%5===0?1:0;
          const yy=y+17+row;
          rect(x-rad-edge,yy,rad*2+edge*2+1,1,row%3===0?'#8fd5df':'#1c5375');
          rect(x-rad+2,yy,rad*.5,1,row%3===0?'#ddf8eb':'#497e99');
          rect(x+2,yy,rad*.49,1,row%3===0?'#468aa5':'#122f55');
          if(row%3===1&&rand()>.35)rect(x+r(rad*2)-rad,yy,2,1,'#fff1a8');
          if([12,29,41,71,92,128].includes(row)){
            rect(x-rad-1,yy,rad*2+3,1,'#fff4d1');rect(x-rad-1,yy+1,rad*2+3,1,'#59f7dc');
          }
        }
        rect(x-13,y+157,29,70,'#143550');
        rect(x-13,y+157,4,70,'#206585');
      }
      rect(center-12,base-114,25,7,'#225477');rect(center-12,base-114,25,2,'#ffe6aa');
      rect(center-12,base-109,25,1,aqua);
      for(let j=0;j<11;j++){rect(center-j,base-108+j,1,1,'#83c5ce');rect(center+j,base-108+j,1,1,'#83c5ce')}
    }
    function menara(x) {
      const y=base-182;
      beacon(x,y);rect(x,y+2,1,35,'#bdd6dc');
      for(let i=0;i<7;i++)rect(x-1,y+12+i*3,3,2,i%2?'#ff775a':'#e8f5e0');
      rect(x-3,y+38,7,144,'#9ec1c3');rect(x+1,y+38,3,144,'#215577');
      for(let j=0;j<32;j++){
        const a=j<8?Math.round(2+j*1.8):j<20?15-Math.floor((j-8)*.23):Math.max(4,13-Math.floor((j-20)*.9));
        const c=j<8?'#ffecd1':j===9||j===17?'#ffd179':j<16?'#1b425c':j%3?'#83dddb':'#21647a';
        rect(x-a,y+31+j,2*a,1,c);
        if(j>9&&j<16)for(let n=-a+3;n<a;n+=4)rect(x+n,y+31+j,2,1,'#ffd896');
      }
    }
    function petals(x) {
      // Paired twisting fins from the Lestari 2050 island.
      for(let side of [-1,1]){
        let tip=side===1?245:211;
        beacon(x+side*8,base-tip-8);
        for(let row=0;row<tip;row++){
          const f=row/tip,yy=base-tip+row;
          const m=x+side*(9+Math.sin(f*5.7)*9+f*7);
          const a=Math.ceil(1+Math.sin(f*Math.PI*.72)*15);
          rect(m-a,yy,a*2,1,row%3?'#123c72':'#17588a');
          rect(m-a+2,yy,a*.6,1,row%3?'#164780':'#226ba1');
          if(row%4===1)rect(m-a+r(a*1.6),yy,2,1,'#f8c35a');
          rect(m-a,yy,1,1,'#6fbfef');rect(m+a,yy,2,1,'#3894d4');
          rect(m+Math.sin(f*9+side)*a*.9,yy,2,1,'#bcffff');
        }
      }
    }
    function terrace(x,ht,c) {
      let y=base-ht;
      for(let j=0;j<ht;j+=33){
        let a=11+Math.floor(j/15);
        rect(x-a,y+j,a*2,36,'#0c3856');rect(x-a,y+j,a,36,'#15566a');
        for(let yy=4;yy<33;yy+=4)for(let dx=2;dx<2*a-1;dx+=3)rect(x-a+dx,y+j+yy,2,2,r(5)?'#1a6982':'#feb777');
        rect(x-a-2,y+j,2*a+4,3,c);
        for(let k=-a;k<a;k+=4)circle(x+k,y+j-r(2),1+r(2),r(2)?'#489474':'#80cd64');
      }
    }
    g.save();
    g.translate(origin,base);g.scale(unit,unit);g.translate(0,-base);
    menara(-139);twins(-21);petals(72);
    terrace(131,143,'#8de6c5');terrace(-194,97,'#6bb8eb');
    terrace(172,101,'#ff9e70');terrace(-92,78,'#ebaf83');
    // Round station pavilion and the blue undulating covered walkway.
    const dx=28;
    for(let j=-26;j<=26;j++){
      const d=Math.round(Math.sqrt(676-j*j));
      rect(dx+j,base-d-27,1,d+2,j%5?'#964e99':'#ed77b4');
      rect(dx+j,base-d-27,1,2,'#ff9adb');
    }
    g.restore();
    blocks(2,14,52);
    for(let i=0;i<15;i++){
      const y=base-(24+Math.sin(i/2.5)*5)*unit;
      rect(X(-81+i*6),y,7*unit,15*unit,'#164371');
      rect(X(-81+i*6),y,6*unit,2,'#7ecffe');rect(X(-81+i*6),y,1,12*unit,'#447fc8');
    }
    // Waterfront, with horizontal glints in the distance.
    rect(0,base-3,w,5,ink);
    for(let x=0;x<w;x+=4+r(5))rect(x,base-2,2,1,rand()>.45?p[5]:aqua);
    rect(0,base+2,w,h-base,grad(0,base,0,h,[[0,'#113653'],[1,'#041529']]));
    for(let i=0;i<w*.95;i++){
      let x=r(w),y=base+2+r(h-base),a=(1-(y-base)/(h-base))*.4;
      g.globalAlpha=a*rand();
      rect(x,y,1+r(11),1,[aqua,p[4],p[3],'#90c2ed'][r(4)]);
    }
    g.globalAlpha=1;
    // Elevated track across the bay. Its train is animated separately.
    const rail=base-Math.round(13*unit);
    for(let x=13;x<w;x+=Math.floor(69*unit)){
      rect(x,rail,5*unit,base-rail+2,ink);rect(x-3,rail,11*unit,6,ink);
    }
    rect(0,rail,w,3*unit+1,ink);rect(0,rail,w,1,'#60b8ca');
    for(let x=0;x<w;x+=15)rect(x,rail+1,2,1,butter);
    function palm(x,y,s,dir) {
      const green='#071c2a',top=y-s;
      for(let i=0;i<s;i++)rect(x+dir*i*i/(s*7),top+i,1+i/s*2,1,green);
      for(let j=0;j<9;j++){
        let sign=j%2===0?-1:1;
        let length=(.15+rand()*.38)*s;
        for(let i=0;i<length;i++){
          const f=i/length;
          const bend=(j-4)*.056*s*f+(.42*f*f-.46*f)*s;
          rect(x+sign*i,top+bend,2,1+(1-f)*s*.085+r(3),green);
        }
      }
    }
    for(let side of [0,1])for(let i=0;i<3;i++)palm(side?w-12-i*16:12+i*16,h,(87+r(40)-i*26)*unit,side?1:-1);
    return {sheet,w,h,unit,stars,lamps,origin,base,rail};
  }
  function draw(g,b,t) {
    const {sheet,w,h,unit,stars,lamps,origin,base,rail}=b;
    g.drawImage(sheet,0,0);
    g.fillStyle='#ffffdb';
    for(const [x,y,n] of stars){
      g.globalAlpha=.47+.46*Math.sin(t*1.3+n);
      g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3);
    }
    g.fillStyle='#ff8f66';
    lamps.forEach(([x,y],i)=>{
      g.globalAlpha=.55+.45*Math.cos(i+t*2.5);
      g.fillRect(Math.round(origin+unit*x)-1,Math.round(base+(y-base)*unit),3,2);
    });
    g.globalAlpha=1;
    const a=Math.round((w+150*unit)*((t/21+.71)%1)-105*unit);
    g.save();g.translate(a,rail);g.scale(unit,unit);
    for(let i=0;i<4;i++){
      const x=i*25;
      g.fillStyle='#d8f6eb';g.fillRect(x,-8,24,7);
      g.fillStyle='#f4b34d';g.fillRect(x,-3,24,2);
      g.fillStyle='#16314a';g.fillRect(x+1,-7,22,4);
      g.fillStyle='#fff5b5';for(let k=x+2;k<x+22;k+=4)g.fillRect(k,-6,3,2);
    }
    g.fillStyle='#fff6b5';g.fillRect(99,-4,2,2);g.restore();
  }
  return {scene,draw};
})();
