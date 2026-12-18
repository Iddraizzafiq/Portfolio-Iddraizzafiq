// Langit shares its sprites and skyline with the live preview on the Play shelf.
window.LangitArt=(()=>{
'use strict';
const {sin,min,max,round,floor,abs}=Math;
const ink='#0c0c19', outline='#191433', cream='#fffadd';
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
  k:'#16132c',d:'#242042',b:'#383967',v:'#62629a',t:'#378a9d',a:'#78d3ce',
  w:'#fff9df',s:'#ffcfaf',o:'#ff8b24',y:'#ffcf36',l:'#fff284',r:'#eb5131',
  p:'#fc8970'
};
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
    for(const [x,y] of rows)block(p,x-2,y-2,6,10,outline);
    for(const [x,y] of rows)block(p,x,y+3,2,2,'#b93a37');
    for(const [x,y] of rows)block(p,x,y+2,2,2,'#ee6334');
    for(const [x,y] of rows){
      const c=y<11?'#ffffe8':y<15?'#fff5ae':y<19?'#ffde68':'#ffbf41';
      block(p,x,y,2,2,c);
      if(y===3)block(p,x,y,2,1,'#ffffff');
      if(y===21)block(p,x,y+1,2,1,'#ff9935');
    }
  });
}
function shine(g,x,y,size,c){
  const r=max(1,round(size));
  block(g,x-r,y,r*2+1,1,c);block(g,x,y-r,1,r*2+1,c);
  if(r>=3)block(g,x-1,y-1,3,3,c);
}
function heading(g,w,time,tile=false){
  wordmark??=logo();
  const width=min(w*(tile ? .64 : w<212 ? .79 : .54),tile?216:194);
  const y=tile?58:65;
  stamp(g,wordmark,w*.5,y,width);
  for(const [side,dy,delay] of [[-1,6,0],[1,-7,2]]){
    const x=w*.5+side*(width*.5+width*.055);
    shine(g,x,y+dy,2.4+sin(time*3+delay),cream);
    shine(g,x-side*width*.04,y+dy*2.15,1,'#fff1a1');
  }
}
const starColors={k:'#492740',o:'#f08528',y:'#ffce2c',l:'#fff69c',w:'#ffffff'};
const starImage=()=>{
  const rows=['......kk......','.....kyyk.....','.....kyyk.....','....kyllyk....','kkkkylwwlykkkk','kylwwwlyyyyyok','.kylwlyyyyook.','..kylyyyyook..','...kyyyyyok...','..koyyyyyook..','..koyykkyook..','..kyyk..kyok..','..kkk....kkk..'];
  return sheet(14,13,p=>print(p,rows,starColors));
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
  });
  return {img,columns};
}

function sky(w){
  const colors=['#5053a0','#8581c5','#c18ac5','#fca7a0','#ffbe86','#ffda8e','#ffe6a4'];
  const rand=random(505);
  return sheet(w,240,g=>{
    const gradient=g.createLinearGradient(0,0,0,205);
    colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c));
    block(g,0,0,w,240,gradient);
    // Few stars, short streaks near the horizon, and a soft pixel sun.
    for(let i=0;i<w*.27;i++){
      const x=floor(rand()*w),y=floor(rand()**1.35*94);
      block(g,x,y,1,1,rand()>.4?'#fff2cf95':'#f0d6f688');
    }
    const x=round(w*(w<210 ? .73:.67)),y=w<210?161:148,r=round(min(29,w*.114));
    for(let i=7;i>=0;i--){
      const radius=r+i*3;
      for(let j=-radius;j<=radius;j++){
        const l=round(Math.sqrt(radius*radius-j*j));
        block(g,x-l,y+j,2*l,1,i?'#ffdf7421':j<2?'#fff9c3':'#ffeb98');
      }
    }
    for(let i=0;i<w/8;i++){
      const u=rand()*w,v=115+rand()*65;
      block(g,u,v,round(2+rand()*22),1,'#ffe7ae66');
    }
  });
}
// Stepped lit edges on the banks of cumulus clouds.
function clouds(w){
  const rand=random(786);
  return sheet(w,180,g=>{
    function bank(cx,base,r,deep){
      const pale=deep?'#ffcd9d':'#ffd5aa',light=deep?'#ffafa0':'#ffbc99';
      const mid=deep?'#ec8fa3':'#ff9b92',shade=deep?'#cb7fa6':'#ed8b95';
      const lobes=[[-.78,.16,.66],[-.59,.26,.85],[-.32,.32,1],[-.08,.43,1.2],[.21,.31,.89],[.43,.25,.85],[.63,.20,.83],[.81,.18,.5]];
      const shapes=lobes.map(([x,k,h])=>[round(cx+r*x),round(r*k*(.86+.3*rand())),h*(.5+rand()*.6)]);
      for(let x=round(cx-r);x<=cx+r;x++){
        let height=0;
        for(const [u,b,h] of shapes){
          if(abs(x-u)<=b)height=max(height,Math.sqrt(b*b-(x-u)*(x-u))*h);
        }
        const top=base-round(height/2)*2;
        if(top>=base)continue;
        block(g,x,top,1,base-top,pale);
        const under=round(height*.81);
        if(under>0)block(g,x,base-under,1,under,light);
        const low=round(max(0,height*.56+sin(x*.19)*2-1));
        if(low)block(g,x,base-low,1,low,mid);
        if(low>3)block(g,x,base-2,1,2,shade);
      }
      block(g,cx-r,base-1,2*r,1,light);
      for(let i=0;i<7;i++)block(g,cx-r+rand()*r*1.5,base+2+floor(rand()*4),2+floor(rand()*r*.51),1,light);
    }
    const r=round(min(w*.2,83));
    bank(.016*w,73,r,true);bank(.948*w,60,r,true);
    bank(.21*w,98,round(.52*r),true);bank(.79*w,87,round(r*.7),true);
    bank(.37*w,125,round(r*.53),false);bank(.57*w,138,round(r*.58),false);
    bank(.11*w,132,r,false);bank(w,120,r,false);
  });
}

function city(w,seed){
  const rand=random(seed);
  const small=w<212;
  const back=sheet(w,240,g=>{
    for(const [h,c] of [[180,'#e9887c'],[193,'#b06479']]){
      for(let x=0;x<w;x++){
        const y=round(h+sin(x*.061)*4+sin(x*.12)+sin(x*.019)*8);
        block(g,x,y,1,240-y,c);
      }
    }
    for(const [y,c] of [[166,'#dc7c79'],[183,'#ad5c73'],[202,'#754971']]){
      for(let x=0;x<w;){
        const width=4+floor(rand()*11),top=y+floor(rand()*23);
        block(g,x,top,width,240-top,c);
        if(rand()<.6)block(g,x+1,top-2,width-3,3,c);
        if(rand()<.29)block(g,x+2,top-6,1,7,c);
        x+=width+floor(rand()*4);
      }
    }
  });
  const landmarks=[];
  const scale=small?min(.64,w/210):min(1,w/370);
  const layer=sheet(w,240,g=>{
    function place(kind,x,y,k){
      const pos=round(w*x);
      building(g,kind,pos,y,k*scale,'#27203e');
      const light=(dx=0)=>landmarks.push([pos+round(dx*k*scale),y-1]);
      if(kind===1){light(-11);light(11)}
      else if(kind===2)light();
      else if(kind===3)light(-10);
    }
    for(let x=0;x<w;){
      const p=abs(x/w-.5);
      const top=round((p<(small ? .25 : .18) ? 189 : 147)+rand()*37);
      const width=6+floor(rand()*14);
      block(g,x,top,width,240-top,'#55345f');
      block(g,x+1,top,2,240-top,'#6f4062');
      if(rand()<.6)block(g,x+2,top-3,width-4,4,'#55345f');
      x+=width+2+floor(rand()*6);
    }
    if(small){
      place(2,.12,121,.88);place(3,.26,158,.76);place(1,.853,107,.96);
    }else{
      place(3,.103,74,1);place(2,.211,106,.87);place(1,.808,83,1.06);place(0,.918,125,.88);
    }
    for(let x=1;x<w;){
      const margin=abs(x/w-.5);
      const top=round(198+rand()*14-max(0,margin-.15)*110);
      const kind=4+floor(rand()*8);
      building(g,kind,x,top,.42+rand()*.19,'#27203e');
      x+=16+floor(rand()*13);
    }
  });
  const near=sheet(w,90,g=>{
    for(let x=0;x<w;){
      const hr=abs(x/w-.5);
      const y=round(64+rand()*19-max(0,hr-.18)*97);
      const b=8+floor(rand()*18);
      block(g,x,y,b,90-y,ink);
      if(rand()<.5)block(g,x+2,y-3,b-6,5,ink);
      if(rand()<.4)block(g,x+4,y-6,1,6,ink);
      for(let i=0;i<b-3;i+=4)if(rand()<.43)block(g,x+2+i,y+4,2,1,rand()<.6?'#ef8c63':'#775169');
      x+=b+floor(rand()*6);
    }
    block(g,0,78,w,12,ink);
  });
  return {back,layer,near,landmarks};
}


function scenery(W,seed=1957) {
  const w=round(W/3),skyLayer=sky(w),cloudLayer=clouds(w);
  const {back,layer,near,landmarks}=city(w,seed);
  // Draw static layers once. Only their offsets and the beacons change.
  return (g,distance,t,flight)=>{
    g.save();g.scale(W/w,3);g.imageSmoothingEnabled=false;
    const slide=(image,offset,y)=>{
      const x=-floor(offset%w);
      g.drawImage(image,x,y);
      if(x)g.drawImage(image,x+w,y);
    };
    g.drawImage(skyLayer,0,0);
    for(let i=0;i<7;i++){
      const light=sin(t*1.8+i*3.6);
      if(light>-.6)shine(g,w*((i*.317+.109)%1),15+(i*61)%78,light>.8?2:1,'#ffefca');
    }
    // Ease from a centred title composition into the moving skyline.
    // Reverse the cloud bank at its edges to avoid seams on long runs.
    const shift=floor((2+sin(t*.46)*2+distance*.017)%(2*w));
    for(let i=0;i<=1;i++){
      const start=i*w-shift%w;
      g.save();
      g.translate(start,round(8*flight));
      if((floor(shift/w)+i)%2){g.translate(w,0);g.scale(-1,1)}
      g.drawImage(cloudLayer,0,0);
      g.restore();
    }
    slide(back,distance*.03,round(flight*6));
    g.globalAlpha=1-flight;
    const drop=round(flight*47);
    if(flight<1)slide(layer,distance*.057,drop);
    if(!flight)for(const [x,y] of landmarks){
      block(g,x,y,1,2,sin(t*3+x*.03)>.4?'#fff09d':'#f15251');
    }
    // Scenery between gates stays lighter than the solid rooftops.
    g.globalAlpha=1-flight*.36;
    slide(near,distance*.125,150+round(flight*8));
    g.globalAlpha=1;
    block(g,0,round(228-10*flight),w,24,ink);
    g.restore();
  };
}
function title(g,W,time,tile=false){
  const w=round(W/3);
  g.save();g.scale(W/w,3);heading(g,w,time,tile);g.restore();
}
function mascot(g,W,time,tile=false){
  const x=W*.5+sin(time*1.7)*(tile?25:7);
  const y=(tile?372:350)+sin(time*3.4)*10;
  const width=min(W*.29,tile?222:149);
  for(let i=0;i<3;i++){
    const d=(time*1.2+i/3)%1;
    block(g,x-(.51+d*.36)*width,y+(i%2)*9-5,round(width*.1*(1-d))+2,3,'#fffbd6');
  }
  bird(g,x,y,width,time);
}
return {scenery,random,bird,mascot,star,obstacle,towerCount,title,ink};
})();

