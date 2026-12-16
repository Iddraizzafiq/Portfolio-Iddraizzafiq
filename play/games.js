// All cabinets use one 480 × 270 coordinate system, including touch input.
// Each demo uses the same rules and renderer as the playable version.
const Cabinet = (() => {
  const gold='#ffce74',mint='#70efdc',paper='#fff5d9',navy='#061a2e';
  const colors=[mint,gold,'#fb8c9b','#b8aeff'];
  const cache=new Map();
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const random=n=>Math.floor(Math.random()*n);
  const box=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  function text(g,word,x,y,size,c=paper,align='left'){
    g.textAlign=align;g.font='bold '+size+'px monospace';g.fillStyle=c;g.fillText(word,Math.round(x),Math.round(y));
  }
  function coin(g,x,y){
    box(g,x-4,y-6,8,12,'#bf7629');box(g,x-6,y-4,12,8,'#b6702d');
    box(g,x-3,y-5,6,9,gold);box(g,x-5,y-3,10,6,gold);
    box(g,x-2,y-3,2,6,'#fff6cc');box(g,x+1,y-3,2,6,'#bd7129');
  }
  function train(g,x,y,c,wide=42) {
    box(g,x+3,y-19,wide-6,19,c);
    box(g,x,y-15,wide,12,c);box(g,x+1,y-13,wide-2,8,navy);
    for(let j=4;j<wide-6;j+=8)box(g,x+j,y-12,6,5,'#fff2bc');
    box(g,x+6,y-1,6,4,navy);box(g,x+wide-12,y-1,6,4,navy);
    box(g,x+wide-3,y-6,3,3,paper);box(g,x+5,y-21,wide*.5,2,'#8cadb9');
  }
  function floor(g,x,y,w,n,loose=false){
    const roof=loose?gold:n%3===0?'#a6f1dc':'#88d8f3';
    const face=loose?'#c56438':n%3===0?'#158781':'#286691';
    box(g,x,y,w,18,navy);
    box(g,x,y,w,15,face);
    box(g,x,y,w,3,roof);box(g,x,y+14,w,2,loose?'#ffb448':'#34536b');
    for(let a=4;a+6<w;a+=12)box(g,x+a,y+6,6,5,(a+n*5)%7<3?'#ffdb8d':'#163e59');
    if(w>30){box(g,x,y+3,2,12,roof);box(g,x+w-13,y+3,13,11,'#07182755')}
  }
  class Game {
    constructor(id,demo,events={}) {
      this.id=id;this.demo=demo;this.events=events;
      if(!cache.has(id))cache.set(id,Bay.scene(480,270,[0,1,2,3,0][id]));
      this.bg=cache.get(id);
      this.reset();
    }
    reset(){
      this.t=0;this.score=0;this.done=false;this.lives=3;this.flash=0;this.combo=0;
      this.note='';this.blink=0;this.fx=[];this.age=0;
      if(this.id===0){
        this.floors=[{x:153,w:174}];this.phase=-1;this.fall=null;
        if(this.demo){
          this.floors.push({x:153,w:166},{x:158,w:161},{x:158,w:145});
          this.score=3;this.phase=.25;
        }
        this.slideY=0;
      }
      if(this.id===1){this.lane=1;this.destination=0;this.route=.12;this.locked=false}
      if(this.id===2){this.pos=0;this.v=0;this.x=350;this.coins=0;this.picked=false;this.waiting=!this.demo}
      if(this.id===3){this.pattern=[random(4),random(4)];this.repeat()}
      if(this.id===4){this.target=random(9);this.remaining=20;this.cooldown=0;this.waiting=!this.demo}
    }
    repeat(){this.phase='watch';this.age=0;this.input=0;this.light=-1}
    ping(kind,n=0){
      if(!this.demo)this.events.sound?.(kind,n);
    }
    inc(value,msg){
      this.score+=value;this.flash=.65;this.note=msg;this.ping('ok');
      if(!this.demo)this.events.score?.(this.score);
    }
    strike(){
      this.lives--;this.flash=.6;this.note='Miss';this.ping('miss');
      if(this.lives<=0)this.finish();
    }
    finish(){
      if(this.done)return;
      this.done=true;this.ping('end');
      if(!this.demo)this.events.end?.(this.score);
    }
    stackX(){
      const prev=this.floors.at(-1);
      return Math.round(240-this.floors.at(-1).w/2+Math.sin(this.phase)*(231-prev.w/2));
    }
    drop(){
      const prev=this.floors.at(-1),x=this.stackX();
      const perfect=Math.abs(prev.x-x)<5;
      const keep=perfect?prev.w:prev.w-Math.abs(x-prev.x);
      if(keep<=0)return this.finish();
      const y=212-this.floors.length*17+this.slideY;
      if(!perfect){
        const off=x<prev.x?x:prev.x+prev.w;
        this.fall={x:off,y,w:prev.w-keep,v:0};
      }
      const x0=perfect?prev.x:Math.max(x,prev.x);
      this.floors.push({x:x0,w:keep});
      this.combo=perfect?this.combo+1:0;
      this.inc(1,perfect?'Perfect!':'');
      if(perfect)this.burst(x0+keep/2,y);
      this.phase=this.score%2===1?Math.PI/2:-Math.PI/2;
    }
    burst(x,y) {
      for(let i=0;i<15;i++)this.fx.push({x,y,vx:random(150)-75,vy:-random(113),a:.6,c:colors[i%4]});
    }
    act(key,x,y) {
      if(this.done)return;
      if(this.id===0)this.drop();
      if(this.id===1&&!this.locked){
        if(key==='left'||key==='up')this.lane=(this.lane+2)%3;
        else if(key==='right'||key==='down')this.lane=(this.lane+1)%3;
        else if(Number.isInteger(key))this.lane=clamp(key,0,2);
        else this.lane=y===undefined?(this.lane+1)%3:clamp(Math.floor((y-32)/70),0,2);
        this.ping('tap',this.lane);
      }
      if(this.id===2&&this.pos===0){
        this.waiting=false;this.v=345;this.ping('tap');
      }
      if(this.id===3&&this.phase==='repeat'){
        const n=Number.isInteger(key)?key:x!==undefined?(y>=153?2:0)+(x>=240?1:0):-1;
        if(n<0||n>3)return;
        if(n!==this.pattern[this.input])return this.finish();
        this.light=n;this.blink=.23;this.input++;this.ping('tap',n);
        if(this.input===this.pattern.length){
          this.inc(1,'Matched!');this.phase='next';this.age=0;
        }
      }
      if(this.id===4){
        let n=Number.isInteger(key)?key:-1;
        if(x!==undefined){
          let col=Math.floor((x-93)/98),row=Math.floor((y-49)/69);
          if(col<0||col>2||row<0||row>2)return;
          n=col+row*3;
        }
        if(n<0||n>8)return;
        this.waiting=false;
        if(n===this.target){
          this.burst(142+(n%3)*98,78+69*Math.floor(n/3));
          this.inc(1,'');this.target=(this.target+1+random(8))%9;
        }else{this.remaining=Math.max(0,this.remaining-1);this.flash=.36;this.note='−1s';this.ping('miss')}
      }
    }
    step(dt){
      if(this.done){if(this.demo)this.reset();return}
      this.t+=dt;this.age+=dt;this.flash-=dt;this.blink-=dt;
      this.fx=this.fx.filter(f=>{f.x+=f.vx*dt;f.vy+=210*dt;f.y+=f.vy*dt;f.a-=dt;return f.a>0});
      if(this.id===0){
        this.phase+=dt*Math.min(2.35,1.02+this.score*.053);
        const target=Math.max(0,(this.floors.length-7)*17);
        this.slideY+=(target-this.slideY)*(1-Math.exp(-12*dt));
        if(this.fall){this.fall.v+=720*dt;this.fall.y+=dt*this.fall.v;if(this.fall.y>270)this.fall=null}
        if(this.demo&&Math.abs(this.stackX()-this.floors.at(-1).x)<9){
          this.drop();if(this.score===14)this.reset();
        }
      } else if(this.id===1){
        this.route+=dt*Math.min(.58,.215+.017*this.score);
        if(this.demo&&this.route>.26)this.lane=this.destination;
        if(this.route>=.51)this.locked=true;
        if(this.route>=1){
          if(this.lane===this.destination){this.burst(408,72+this.lane*69);this.inc(1,'On time!')}
          else this.strike();
          this.destination=(this.destination+1+random(2))%3;
          this.route=0;this.locked=false;
        }
      } else if(this.id===2&&!this.waiting){
        const speed=Math.min(272,155+this.score*6);
        if(this.demo&&this.x<114+speed*.28&&this.x>117&&this.pos===0)this.act('tap');
        this.x-=dt*speed;
        this.v-=887*dt;this.pos=Math.max(0,this.pos+this.v*dt);
        if(this.pos===0)this.v=0;
        if(!this.picked&&this.x>72&&this.x<132&&this.pos>48){
          this.coins++;this.picked=true;this.ping('ok');this.burst(110,150)
        }
        if(this.x<129&&this.x>68&&this.pos<20)return this.finish();
        if(this.x<-24){
          this.inc(1,'');this.x=475+random(78);this.picked=false;
        }
      } else if(this.id===3){
        if(this.phase==='watch'){
          const period=Math.max(.52,.78-this.score*.024);
          const i=Math.floor((this.age-.55)/period);
          if(i>=this.pattern.length){this.phase='repeat';this.light=-1;this.age=0}
          else if(i>=0){
            const l=(this.age-.55)%period<period*.68?this.pattern[i]:-1;
            if(l!==this.light&&l>=0)this.ping('tap',l);
            this.light=l;
          }
        }else{
          if(this.blink<=0)this.light=-1;
          if(this.phase==='next'&&this.age>.85){this.pattern.push(random(4));this.repeat()}
          else if(this.phase==='repeat'&&this.demo&&this.age>.43){
            this.act(this.pattern[this.input]);this.age=0;
            if(this.score>=4)this.reset();
          }
        }
      } else if(this.id===4&&!this.waiting){
        this.remaining-=dt;if(this.remaining<=0)this.finish();
      }
    }
    draw(canvas,best=0){
      const g=canvas.getContext('2d');
      g.setTransform(canvas.width/480,0,0,canvas.height/270,0,0);
      g.imageSmoothingEnabled=false;
      Bay.draw(g,this.bg,this.t);
      box(g,0,0,480,270,this.id===1||this.id===3?'#001127ad':'#0614333d');
      let heading='',info='';
      if(this.id===0){
        heading='FLOOR '+String(this.score).padStart(2,'0');
        info='BEST '+best;
        const foot=212+this.slideY;
        if(foot<276){
          box(g,0,foot+18,480,50,navy);box(g,0,foot+18,480,3,mint);
        }
        for(let i=Math.max(0,this.floors.length-13);i<this.floors.length;i++){
          const f=this.floors[i];floor(g,f.x,foot-i*17,f.w,i);
        }
        const prev=this.floors.at(-1),y=foot-this.floors.length*17-9;
        floor(g,this.stackX(),y,prev.w,0,true);
        if(this.fall)floor(g,this.fall.x,this.fall.y,this.fall.w,0,true);
      }
      if(this.id===1){
        heading='TRAINS '+this.score;info='♥ '.repeat(this.lives);
        for(let i=0;i<3;i++){
          let y=72+69*i,active=i===this.lane;
          g.beginPath();g.moveTo(0,141);g.lineTo(210,141);g.bezierCurveTo(274,141,295,y,365,y);g.lineTo(420,y);
          g.lineWidth=active?8:5;g.strokeStyle=navy;g.stroke();g.lineWidth=active?4:2;g.strokeStyle=active?colors[i]:'#678392';g.stroke();
          box(g,399,y-16,65,32,active?colors[i]:navy);
          text(g,['A','B','C'][i],430,y+7,20,active?navy:colors[i],'center');
          box(g,400,y+14,63,2,colors[i]);
        }
        const x=-25+425*this.route,k=clamp((x-186)/154,0,1);
        const y=141+(this.lane-1)*69*k*k*(3-2*k);
        train(g,x,y-2,colors[this.destination],53);
        box(g,x+16,y-51,24,24,colors[this.destination]);text(g,'ABC'[this.destination],x+28,y-33,17,navy,'center');
        box(g,201,148,5,28,navy);box(g,198,152,11,11,this.locked?'#fe7865':mint);
        text(g,this.locked?'LOCKED':'SWITCH',205,191,11,paper,'center');
      }
      if(this.id===2){
        heading='GATES '+this.score;info='COINS '+this.coins;
        box(g,0,219,480,51,navy);box(g,0,218,480,3,mint);
        for(let x=-Math.floor(this.t*120%36);x<480;x+=36)box(g,x,230,19,3,'#295776');
        const x=Math.round(this.x);
        box(g,x,196,20,22,'#243649');box(g,x,194,20,4,paper);
        for(let j=0;j<4;j++)for(let k=0;k<4;k++)if((k+j)%2===0)box(g,x+5*j,198+k*5,5,5,gold);
        if(!this.picked)coin(g,x+9,148+Math.sin(this.t*5)*4);
        train(g,84,215-this.pos,mint,46);
        if(this.waiting)text(g,'Tap to jump',240,253,14,gold,'center');
      }
      if(this.id===3){
        heading='ROUND '+(this.score+1);
        info=this.phase==='watch'?'WATCH':this.phase==='next'?'MATCHED':'YOUR TURN';
        for(let i=0;i<4;i++){
          const x=100+147*(i%2), y=55+97*(i>>1),active=this.light===i;
          box(g,x,y,132,86,colors[i]);
          if(!active)box(g,x+2,y+2,128,82,navy);
          for(let k=0;k<5;k++){
            let h=15+Math.abs(2-k)*9;
            box(g,x+9+23*k,y+81-h,21,h,active?'#062d50ad':colors[i]+'66');
            for(let n=0;n<h-5;n+=7)box(g,x+12+23*k,y+75-n,5,3,colors[i]);
          }
          text(g,i+1,x+66,y+42,29,active?navy:colors[i],'center');
        }
      }
      if(this.id===4){
        heading='LIGHTS '+this.score;info=Math.max(0,Math.ceil(this.remaining))+'s';
        box(g,91,43,298,227,'#07172c');
        for(let i=0;i<9;i++){
          const x=102+i%3*98,y=51+Math.floor(i/3)*69,on=this.target===i;
          box(g,x,y,80,60,'#2a5268');box(g,x+3,y+3,74,54,on?gold:'#143353');
          box(g,x+37,y,4,60,navy);box(g,x,y+45,80,5,navy);
          text(g,i+1,x+19,y+32,18,on?navy:'#6698aa','center');
        }
      }
      for(const f of this.fx)box(g,f.x,f.y,3,3,f.c);
      box(g,0,0,480,38,'#06182ce3');
      text(g,heading,16,25,16);text(g,info,464,25,15,gold,'right');
      if(this.flash>0&&this.note)text(g,this.note,240,25,15,this.note==='Miss'?'#ff8888':mint,'center');
    }
  }
  return Game;
})();
