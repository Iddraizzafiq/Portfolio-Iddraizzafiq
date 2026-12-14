// Lestari 2050. Coordinates follow the portfolio's avenues and chapter cameras.
function buildLestari(city, lots, menara, lights, beacon) {
    const T = THREE, V = T.Vector3, {sin, cos, PI} = Math, tau = PI * 2;
    const batches = new Map();
    function finish(color, glow = 0) {
        const m = new T.MeshStandardMaterial({color, roughness:.44, metalness:.12, side:T.DoubleSide});
        if (glow) { m.emissive.setHex(glow); lights.push(m); }
        return m;
    }
    const pearl = finish(0xfff9e9), ink = finish(0x172441), gold = finish(0xffb538, 0xb14b08);
    const neon = finish(0xa6ccda,0x296d85), pink = finish(0xae94a5,0x5a2e40);
    const blue = finish(0x0657b8,0x001b55);
    const foliage = [0x13814b,0x48bb49,0x9dd635,0x046046].map(c=>finish(c));
    const glass = [0x36798b,0x416888,0x407c79,0x48597b].map(c=>finish(c,0x031639));
    // Combine static surfaces per material, including all small metal ribs.
    function add(geo, mat, x=0,y=0,z=0, sx=1,sy=1,sz=1) {
        if (!batches.has(mat)) batches.set(mat,{p:[],n:[],i:[]});
        const {p,n,i} = batches.get(mat), offset=p.length/3;
        geo.scale(sx,sy,sz).translate(x,y,z);
        const {position,normal}=geo.attributes;
        p.push(...position.array); n.push(...normal.array);
        if (geo.index) for (const j of geo.index.array) i.push(j+offset);
        else for(let j=0;j<position.count;j++) i.push(j+offset);
    }
    const disk=(x,y,z,r,h,m,top=r)=>add(new T.CylinderGeometry(top,r,h,32),m,x,y,z);
    const tube=(points,r,m,closed=false,segments=points.length*2)=>{
        add(new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),segments,r,6,closed),m);
    };
    const sample=(count,fn)=>Array.from({length:count},(_,i)=>fn(i/count,i));
    const leaf=new T.IcosahedronGeometry(1,0);
    function shrub(p,r,i) {
        add(leaf.clone(),foliage[i%4],p.x,p.y,p.z,r,r*(.8+.32*sin(i*13)),r);
    }
    function surface(rows,mat,wrap=true) {
        const p=[], idx=[], w=rows[0].length;
        rows.forEach((row,j)=>row.forEach((v,k)=>{
            p.push(v.x,v.y,v.z);
            if(j && (wrap || k<w-1)) {
                const a=j*w+k,b=j*w+(k+1)%w;
                idx.push(a-w,a,b,b,b-w,a-w);
            }
        }));
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(p,3));
        g.setIndex(idx); g.computeVertexNormals(); add(g,mat);
    }
    const office=finish(0x395270,0xffc475);
    const skylight=finish(0x648da8,0x7fd9ff);
    lots.forEach(([x,z,w,height,d,type],id)=>{
        const h=height*(z < -22 ? 1.45 : .9+.21*sin(id*5)), r=Math.min(w,d)*.46;
        const twist=[1.12,-.75,.48,-1.2][type], sides=type===2?6:4;
        const point=(a,t,extra=0)=>{
            const radial=r*(.91+.085*cos(sides*a)+.09*sin(t*tau+id)) + extra;
            const angle=a+twist*t;
            return new V(x+radial*cos(angle),.16+h*t+.48*t*t*sin(a),z+radial*sin(angle));
        };
        const rim=(t,e=0)=>sample(32,u=>point(tau*u,t,e));
        const rows=sample(25,(_,i)=>rim(i/24));
        surface(rows,glass[(id+2*type)%4]);
        for(let i=0;i<12;i++){
            const a=tau*i/12;
            tube(sample(13,(_,j)=>point(a,j/12,.015)),i%3===0?.083:.021,i%3===0?pearl:ink,false,16);
        }
        for(let j=1;j<h*1.45;j++) tube(rim(j/(h*1.45),.015),.024,j%5?ink:neon,true,32);
        // Individual panes follow the changing radius and twist at every floor.
        const floors=Math.floor(h*1.45);
        for(let f=2; f<floors; f++){
            const t=f/(1.45*h);
            if(Math.abs(t-.48)<.04 || t>.9)continue;
            for(let col=0;col<24;col++){
                const seed=sin(374.1*id+f*71.9+col*113.31)*412.78;
                if(seed-Math.floor(seed)>.34)continue;
                const pane=v=>[.15,.5,.85].map(u=>point(tau*(col+u)/24,v,.048));
                surface([pane(t+.11/h),pane(t+.5/h)],seed>0?office:skylight,false);
            }
        }
        for(const t of [.07,.48,.94]){
            tube(rim(t,.04),.146,pearl,true,40);
            tube(rim(t-.012,.17),.027,gold,true,40);
            sample(34,(u,i)=>shrub(point(tau*u,t+.014,.085),.18+.075*sin(i*4),i+id));
        }
        surface([rim(1),rim(1).map(()=>new V(x,h+.16,z))],ink);
        tube(rim(1),.065,neon,true,40);
        disk(x,h+.39,z,r*.59,.38,foliage[3]);
        sample(18,(u,i)=>shrub(new V(x+r*.44*cos(tau*u),h+.57,z+r*.44*sin(tau*u)),.37+.17*cos(7*i),i+id));
        if(h>19) {
            disk(x,h+1.53,z,.064,2,pearl,.022);
            beacon(city,x,h+2.58,z,id);
        }
    });
    // The observation saucer on Menara KL.
    const {x:mx,z:mz}=menara.position;
    disk(mx,16.34,mz,2.12,.44,pearl,3.08);
    disk(mx,16.63,mz,3.08,.14,ink);
    disk(mx,16.77,mz,3.09,.14,pink);
    disk(mx,17.23,mz,3.06,.78,pearl,.73);
    disk(mx,18.14,mz,.75,1.06,pearl,.15);
    // Gardens on the high street and the river promenade.
    for(const z of [-22.12,-4.48,14.4,22.6]){
        for(let j=0;j<115;j++){
            const x=-36+j*.63;
            if(z===14.4 && Math.abs(x-.5)<2.6)continue;
            if([-20,-5.5,6.5,21].some(v=>Math.abs(x-v)<1.6))continue;
            shrub(new V(x,.34,z),.35+.095*sin(j*17),j);
        }
    }
    // Paired garden arches with a suspended upper walkway.
    for (const [x,z,y] of [[-25,-33,23],[29,31,16],[30,9.8,18],[-30,10,19]]) {
        const arc=(u,offset)=>new V(x+5.6*cos(PI*u),.14+y*sin(PI*u),z+offset);
        for(const s of [-1,1]){
            tube(sample(33,(_,i)=>arc(i/32,s*1.25)),.28,pearl);
            tube(sample(33,(_,i)=>arc(i/32,s*1.52)),.048,neon);
        }
        surface([sample(33,(_,i)=>arc(i/32,-1.25)),sample(33,(_,i)=>arc(i/32,1.25))],foliage[3],false);
        sample(65,(u,i)=>shrub(arc(u,1.2*sin(i*3.7)),.48,i));
        add(new T.BoxGeometry(6.6,.42,2.25),ink,x,y*.82,z);
        add(new T.BoxGeometry(6.6,.085,2.31),gold,x,y*.82+.21,z);
    }
    // A closed line across the front of KLCC, returning along the river.
    const route=new T.CatmullRomCurve3([
        [-20,2],[-19,-1],[-16,-2.5],[-9,-2.5],[0,-2.5],[10,-2.5],[17,-2.5],
        [20,-1],[21,2],[21,9],[20,12],[17,13.1],[9,13.1],[0,13.1],[-10,13.1],
        [-16,13.1],[-19,12],[-20,9]
    ].map(([x,z])=>new V(x,5.25,z)),true);
    route.arcLengthDivisions=900;
    const length=route.getLength();
    function rail(u,side,height){
        const t=(1+u%1)%1, dir=route.getTangentAt(t);
        return route.getPointAt(t).add(new V(-dir.z*side,height,dir.x*side));
    }
    add(new T.TubeGeometry(route,260,.46,10,true),pearl,0,0,0);
    for(const s of [-1,1]){
        tube(sample(150,u=>rail(u,s*.41,.15)),.105,ink,true,240);
        tube(sample(150,u=>rail(u,s*.49,.18)),.042,neon,true,240);
    }
    for(let i=0;i<19;i++){
        const u=i/19, p=rail(u,0,0);
        if(p.z>12 && Math.abs(p.x-.5)<6.25)continue;
        if(Math.abs(p.z+2.5)<1 && [-5.5,6.5].some(x=>Math.abs(x-p.x)<1.6))continue;
        const edge=p.z<0? -1.65 : p.z>11 ? .85 : 0;
        const base=rail(u,edge,-5.1);
        if(!edge)base.x+=Math.sign(p.x)*1.7;
        tube([base,base.clone().add(new V(0,2.5,0)),rail(u,0,-.35)],.205,pearl);
        disk(base.x,.38,base.z,.43,.5,ink,.26);
    }
    // One cross-axis runs from Merdeka's lobby through the atrium to the train.
    const dx=.5, dz=8.5, trackZ=13.1, platformY=5.25;
    const satin=finish(0xb6c7ce), slate=finish(0x294254,0x06101e);
    const glazing=finish(0x446778,0x254251), roofGlass=finish(0x49768e,0x16364b);
    const lilac=finish(0x6a7290,0x2b263e), skylit=finish(0x8095ac,0x272b44);
    const block=(x,y,z,w,h,d,m)=>add(new T.BoxGeometry(w,h,d),m,x,y,z);
    // A single foundation and curtain wall run under the entire station and
    // around the tower. Shared coordinates keep the roof and storeys aligned.
    const back=.58, lobbyFront=11.51, centerZ=(back+lobbyFront)/2, depth=lobbyFront-back;
    block(dx,.37,6.12,6.65,.46,11.74,satin);
    block(dx,2.72,centerZ,5.67,4.28,depth,glazing);
    for(const y of [1.06,2.62,4.78])block(dx,y,centerZ,5.84,.125,depth+.14,satin);
    block(dx,4.97,centerZ,6.05,.34,depth+.25,pearl);
    for(const s of [-1,1]){
        for(let k=0;k<=14;k++)block(dx+s*2.856,2.76,back+depth*k/14,.075,4.3,.069,satin);
        block(dx+s*3.1,2.25,8.76,.78,.13,4.9,pearl);
        for(let i=0;i<3;i++)block(dx+s*(3.36+.23*i),.51-.15*i,8.75,.29,.18,2.8,satin);
    }
    for(let k=-4;k<=4;k++)block(dx+.69*k,2.73,back-.035,.07,4.28,.08,satin);
    // Street entrance below the station, with a recessed glazed vestibule.
    const door=finish(0x21394b,0x143043), warm=finish(0xe4ded1,0xffce8f);
    // Side entrances align with the existing stair flights.
    for(const s of [-1,1]){
        const x=dx+s*2.944;
        block(x,1.39,8.75,.11,1.6,2.43,door);
        for(const leaf of [-1,1]){
            block(x+s*.06,1.415,8.75+leaf*.564,.046,1.42,1.055,roofGlass);
            block(x+s*.1,1.36,8.75+leaf*.136,.045,.37,.046,warm);
            block(x+s*.12,1.4,8.75+leaf*1.21,.31,1.6,.094,satin);
        }
        block(x+s*.38,2.17,8.75,.075,.035,2.42,warm);
    }
    const front=11.55;
    block(dx,.156,14.14,4.58,.032,3.05,satin);
    for(let j=-4;j<=4;j++)block(dx+.651*j,3.61,front,.045,2.38,.08,satin);
    for(const side of [-1,1]){
        block(dx+side*1.83,1.57,front,1.48,1.94,.08,roofGlass);
        block(dx+side*1.84,1.59,front+.05,.048,1.97,.065,satin);
        block(dx+side*.52,1.55,front+.07,1.03,1.9,.11,door);
        block(dx+side*.52,1.65,front+.136,.91,1.56,.04,glazing);
        block(dx+side*.12,1.41,front+.175,.038,.37,.06,satin);
        block(dx+side*1.08,1.58,front+.17,.11,2.0,.47,pearl);
        for(const k of [-1,1])block(dx+side*4.18+.21*k,1.26,14.28,.36,2.22,.068,slate);
        block(dx+side*4.18,2.48,14.31,.7,.083,.06,warm);
    }
    block(dx,2.69,front+.29,5.7,.15,1.11,satin);
    block(dx,2.598,front+.78,4.97,.04,.06,warm);
    for(let i=0;i<3;i++)block(dx,.52-i*.15,12.07+i*.28,4.58,.17,.32,satin);
    function stationSign(x,y,z,w,h){
        const canvas=document.createElement('canvas');
        canvas.width=768;canvas.height=100;
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='#19303c';ctx.fillRect(0,0,768,100);
        ctx.fillStyle='#91c7c7';ctx.fillRect(14,16,74,68);
        ctx.fillStyle='#19303c';ctx.font='bold 46px Arial';ctx.fillText('M',32,66);
        ctx.fillStyle='#ecf2f5';ctx.font='bold 50px Arial';ctx.fillText('MERDEKA 118',120,68);
        ctx.fillStyle='#9bc1ca';ctx.font='38px Arial';ctx.fillText('STESEN',559,65);
        const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas)}));
        sign.position.set(x,y,z);city.add(sign);
    }
    stationSign(dx,3.24,11.71,4.1,.535);
    stationSign(dx,6.83,14.91,3.8,.495);
    // The upper concourse wraps the faceted tower before entering the dome.
    // Its full-width floor closes the former gap underneath the overhang.
    const rear=.86, throat=6.85, mid=(rear+throat)/2, run=throat-rear;
    block(dx,platformY-.12,centerZ,5.96,.24,depth+.19,satin);
    block(dx,platformY-.15,11.67,4.25,.30,.94,pearl);
    block(dx,6.12,mid,4.76,1.74,run,glazing);
    block(dx,5.37,mid,4.93,.14,run+.09,slate);
    block(dx,7.015,mid,5.13,.17,run+.31,satin);
    block(dx,7.113,mid,4.86,.045,run+.08,roofGlass);
    for(let k=-3;k<=3;k++)block(dx+k*.77,6.11,rear-.021,.073,1.8,.07,satin);
    for(const s of [-1,1]){
        for(let k=0;k<=7;k++)block(dx+s*2.41,6.10,rear+k*run/7,.085,1.76,.073,satin);
        block(dx+s*2.7,5.34,3.56,.4,.18,5.06,satin);
        block(dx+s*2.7,5.46,3.56,.33,.105,5,foliage[3]);
        for(let k=0;k<23;k++)shrub(new V(dx+s*2.70,5.53,1.16+.217*k),.154+.034*sin(k*2.2),k);
        block(dx+s*1.91,6.12,11.13,.08,1.74,2.11,glazing);
        for(let k=0;k<3;k++)block(dx+s*1.99,6.11,10.82+k*.58,.085,1.8,.072,satin);
    }
    block(dx,7.02,11.03,4.3,.18,2.06,satin);
    block(dx,7.135,11.03,3.55,.07,2,roofGlass);
    // A low glazed dome stands on the shared concourse, clear of the track.
    disk(dx,5.05,dz,3.16,.42,satin);
    // Leave open portals on both ends of the passenger route.
    for(const a of [0,PI]){
        const wall=y=>sample(17,(_,k)=>new V(dx+2.9*cos(a+(k-8)*PI/24),y,dz+2.9*sin(a+(k-8)*PI/24)));
        surface([wall(5.25),wall(6.92)],glazing,false);
    }
    disk(dx,6.96,dz,3.02,.16,slate);
    disk(dx,7.09,dz,3.08,.15,pearl);
    for(let k=0;k<24;k++) {
        const a=k*tau/24;
        if(Math.abs(cos(a))<.49)continue;
        disk(dx+2.9*cos(a),6.1,dz+2.9*sin(a),.045,1.75,satin);
    }
    const dome=(a,t)=>new V(dx+2.95*cos(t*PI/2)*cos(a),7.16+2.53*sin(t*PI/2),dz+2.95*cos(t*PI/2)*sin(a));
    for(let k=0;k<4;k++){
        const ring=j=>sample(24,u=>dome(tau*(u+j/48),j/4));
        surface([ring(k),ring(k+1)],k%2?skylit:lilac);
        tube(ring(k),.035,slate,true,24);
        for(let j=0;j<24;j++)for(const s of [-1,1]){
            const a=(j+k/2)*tau/24;
            tube([dome(a,k/4),dome(a+s*PI/24,(k+1)/4)],.026,slate,false,1);
        }
    }
    // The long edge facing the atrium is open at the centre. The canopy runs
    // into the gallery roof and the walkable deck stays outside the train path.
    block(dx,5.04,trackZ,12.5,.42,3.56,pearl);
    block(dx,4.86,trackZ,12.54,.12,3.6,slate);
    for(const s of [-1,1]){
        block(dx,5.235,trackZ+s*1.24,12.46,.04,.98,satin);
        block(dx,5.265,trackZ+s*.79,12.46,.03,.055,pearl);
        for(let k=0;k<=8;k++){
            if(s<0&&Math.abs(k-4)<2)continue;
            block(dx+(k-4)*1.53,6.16,trackZ+s*1.65,.09,1.82,.10,slate);
        }
        block(dx,6.98,trackZ+s*1.65,12.5,.14,.18,satin);
        block(dx,4.93,trackZ+s*1.78,12.5,.17,.1,slate);
        for(let j=0;j<45;j++)shrub(new V(dx-6.05+j*.275,4.75,trackZ+s*1.74),.14+.032*sin(j),j);
    }
    const arch=u=>sample(25,(_,i)=>{
        const a=i*PI/24;
        return new V(dx+12.5*(u-.5),7.03+(1.04+.09*cos(u*tau*4))*sin(a),trackZ+1.84*cos(a));
    });
    surface(sample(49,(_,i)=>arch(i/48)),roofGlass,false);
    for(let k=0;k<=8;k++)tube(arch(k/8),k%2?.025:.064,satin);
    for(const s of [-1,1]){
        block(dx+s*4.18,2.49,trackZ,1.02,4.7,2.33,glazing);
        block(dx+s*4.18,4.62,trackZ,1.66,.38,2.8,satin);
        for(const side of [-1,1])block(dx+s*4.18+side*.49,2.49,trackZ,.13,4.65,2.42,satin);
    }
    // A distant second belt keeps the city continuous beyond the central blocks.
    for(let j=0;j<86;j++){
        const a=j*tau/86, radius=55+7*sin(j*21), x=radius*cos(a),z=radius*sin(a);
        if(Math.abs(z+18)<6 || Math.abs(x)<3 || Math.abs(z)<3)continue;
        const h=4+10*(.5+.5*sin(j*6.63)),r=1.35+.48*cos(j*19);
        disk(x,h/2,z,r,h,glass[j%4],r*.78);
        disk(x,h,z,r*.85,.23,pearl);
        disk(x,h+.27,z,r*.66,.33,foliage[0]);
        for(let k=1;k<6;k++)disk(x,h*k/6,z,r*(1.05-.22*k/6),.085,k===4?neon:ink);
    }
    for(const [m,{p,n,i}] of batches){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(p,3));
        g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
        g.setIndex(i);
        const obj=new T.Mesh(g,m);
        obj.castShadow=m===pearl||glass.includes(m);
        obj.receiveShadow=true;
        city.add(obj);
    }
    function pod(parent,mat,x,y,z,w,h,d) {
        const mesh=new T.Mesh(new T.SphereGeometry(1,16,10),mat);
        mesh.scale.set(w,h,d); mesh.position.set(x,y,z); parent.add(mesh);
        return mesh;
    }
    const train=sample(4,()=>{
        const car=new T.Group();
        pod(car,pearl,0,0,0,1.58,.59,.61);
        pod(car,ink,0,.14,0,1.53,.36,.63);
        pod(car,neon,0,-.13,0,1.49,.08,.62);
        for(const x of [-.88,0,.88]) pod(car,pearl,x,.18,0,.055,.39,.62*Math.sqrt(1-x*x/2.5));
        city.add(car); return car;
    });
    const scarlet=finish(0xaa4342,0x220805);
    const flyers=sample(3,(_,i)=>{
        const car=new T.Group(), paint=[scarlet,pearl,blue,scarlet,pearl][i];
        pod(car,paint,0,0,0,1.48,.42,.78);
        pod(car,ink,-.12,.26,0,1.06,.52,.69);
        pod(car,glass[0],-.13,.34,0,.94,.46,.65);
        pod(car,paint,-.22,.72,0,.59,.1,.48);
        for(const s of [-1,1]){
            pod(car,gold,1.27,.01,.32*s,.18,.09,.17);
            for(const x of [-.78,.78]){
                const ring=new T.Mesh(new T.TorusGeometry(.36,.083,6,18),ink);
                ring.rotation.x=PI/2; ring.position.set(x,-.19,s*.78); car.add(ring);
                pod(car,neon,x,-.22,s*.78,.31,.045,.31);
            }
        }
        car.scale.setScalar(.54); city.add(car); return car;
    });
    function traffic(seconds){
        train.forEach((car,i)=>{
            const u=(seconds*5.5-i*3.04+10)/length;
            car.position.copy(rail(u,0,1));
            const dir=route.getTangentAt((1+u%1)%1);
            car.rotation.y=-Math.atan2(dir.z,dir.x);
        });
        flyers.forEach((car,i)=>{
            const u=(seconds*(3.3+.22*i)/length+i*.21+.08)%1;
            const dir=route.getTangentAt(u), a=u*tau;
            car.position.copy(rail(u,.5*sin(a),6.3+i*2.1+.45*sin(3*a)));
            car.rotation.set(-.13,-Math.atan2(dir.z,dir.x),.075*cos(3*a),'YZX');
        });
    }
    traffic(0);
    return traffic;
}

// Architectural skins follow the tower profiles. UVs count floors and glazing bays.
function skylineGlass(windows,kind) {
    const T=THREE;
    const night={value:getActiveSkyPreset().emissiveBoost};
    windows.push({set emissiveIntensity(v){night.value=v;}});
    const glass=new T.ShaderMaterial({
        side:T.DoubleSide,extensions:{derivatives:true},uniforms:{night,kind:{value:kind}},
        vertexShader:`
            varying vec2 bay; varying vec3 n; varying vec3 eye;
            void main(){
                bay=uv;
                vec4 p=modelViewMatrix*vec4(position,1.);
                n=normalMatrix*normal;
                eye=-p.xyz;
                gl_Position=projectionMatrix*p;
            }`,
        fragmentShader:`
            varying vec2 bay; varying vec3 n; varying vec3 eye;
            uniform float night,kind;
            float hash(vec2 p){return fract(sin(dot(p,vec2(13.413,72.57)))*4375.21);}
            void main(){
                vec3 N=normalize(n), R=reflect(-normalize(eye),N);
                float shade=smoothstep(.16,.94,night);
                float sky=smoothstep(-.65,.54,R.y+.18*sin(R.x*5.));
                vec3 base=kind<.5?vec3(.21,.37,.45):(kind<1.5?vec3(.13,.27,.32):vec3(.12,.24,.34));
                vec3 light=kind<.5?vec3(.83,.89,.91):(kind<1.5?vec3(.54,.73,.76):vec3(.51,.68,.80));
                float fresnel=pow(1.-clamp(abs(dot(N,normalize(eye))),0.,1.),3.);
                vec3 col=mix(base,light,.13+.66*sky+.12*cos(R.x*6.+R.z*4.));
                col+=vec3(.12,.13,.13)*fresnel;
                col+=vec3(.10,.12,.13)*pow(abs(sin(R.x*3.1+R.z*2.+bay.y*.006)),10.);
                vec2 cell=floor(bay), f=fract(bay), aa=min(fwidth(bay),vec2(.44));
                col*=.94+.06*hash(vec2(cell.x,0.));
                vec2 edge=min(f,1.-f);
                vec2 borders=smoothstep(vec2(.021,.04)-.5*aa,vec2(.046,.084)+.5*aa,edge);
                float panel=borders.x*borders.y;
                float lit=step(.79,hash(vec2(floor(cell.x/2.),cell.y)));
                col*=1.-.71*shade;
                col+=lit*shade*mix(vec3(.47,.66,.76),vec3(.91,.76,.52),step(.48,hash(cell)))*.71*panel;
                col*=.79+.21*borders.x;
                col=mix(col,kind<.5?vec3(.72,.78,.81)*(1.-.72*shade):col*.67,.68*(1.-borders.y));
                gl_FragColor=vec4(col,1.);
            }`
    });
    return glass;
}
function skylineLab(parent,windows,isTrx,span=0){
    const T=THREE,V=T.Vector3,{PI,cos,sin,pow}=Math,tau=2*PI;
    const root=new T.Group();
    root.name=isTrx?'The Exchange 106':'Petronas Twin Towers';
    parent.add(root);
    const glass=skylineGlass(windows,isTrx?1:0);
    const metal=new T.MeshStandardMaterial({color:0xb5c5cf,metalness:.24,roughness:.4,side:T.DoubleSide});
    const lantern=new T.MeshStandardMaterial({color:0x769295,roughness:.44,emissive:0x8bacae,emissiveIntensity:getActiveSkyPreset().emissiveBoost,side:T.DoubleSide});
    if(isTrx)windows.push(lantern);
    function put(g,m){
        const obj=new T.Mesh(g,m);
        obj.castShadow=m===glass||m===metal;
        root.add(obj);return obj;
    }
    function skin(fn,cols,rows,mat,bays=1,floors=1){
        const xyz=[],uv=[],idx=[];
        for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
            const u=i/cols,t=j/rows,k=xyz.length/3;
            xyz.push(...fn(u,t).toArray());uv.push(u*bays,t*floors);
            if(i&&j)idx.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        g.setIndex(idx);g.computeVertexNormals();put(g,mat);
    }
    const line=(fn,r,m,n=44)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:n+1},(_,j)=>fn(j/n))),n,r,6),m);
    // The shells and ribs are rigid. Submit one indexed mesh per finish.
    function batch(){
        const grouped=new Map();
        for(const obj of [...root.children]){
            if(!obj.isMesh||obj.material===undefined)continue;
            const m=obj.material;
            if(![metal,glass,lantern].includes(m))continue;
            if(!grouped.has(m))grouped.set(m,{p:[],n:[],uv:[],indices:[]});
            const {p,n,uv,indices}=grouped.get(m), offset=p.length/3;
            obj.updateMatrix();
            const g=obj.geometry.applyMatrix4(obj.matrix);
            p.push(...g.attributes.position.array);
            n.push(...g.attributes.normal.array);
            uv.push(...g.attributes.uv.array);
            for(const i of g.index.array)indices.push(offset+i);
            root.remove(obj);
            g.dispose();
        }
        for(const [m,{p,n,uv,indices}] of grouped){
            const g=new T.BufferGeometry();
            g.setAttribute('position',new T.Float32BufferAttribute(p,3));
            g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
            g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
            g.setIndex(indices);
            put(g,m);
        }
    }
    if(!isTrx){
        for(const sign of [-1,1]){
            const cx=sign*span/2;
            // Eight softly fluted bays with small setbacks, following the Petronas profile.
            const ring=(u,y,r)=>{
                const a=tau*u, radius=r*(1+.047*cos(8*a));
                return new V(cx+radius*cos(a),y,radius*sin(a));
            };
            const bands=[[0,1.76],[8.6,1.65],[14.85,1.47],[18.55,1.27],[20.58,1.03],[21.9,.76],[22.62,.49]];
            for(let j=1;j<bands.length;j++){
                const [y,r]=bands[j-1], [end,next]=bands[j],h=end-y;
                const e=r-.058;
                skin((u,t)=>ring(u,y+t*h,r+(e-r)*t),96,2,glass,48,Math.round(h*3.65));
                skin((u,t)=>ring(u,end-.12+t*.15,e+.025),96,1,metal);
                skin((u,t)=>ring(u,end+.03,(e+.025)*(1-t)+next*t),96,1,metal);
                for(let k=0;k<8;k++)line(t=>ring(k/8,y+h*t,r+(e-r)*t+.012),.022,metal,2);
            }
            const mast=put(new T.CylinderGeometry(.09,.49,1.03,16),metal);
            mast.position.set(cx,23.12,0);
            const tip=put(new T.CylinderGeometry(.024,.095,1.41,12),metal);
            tip.position.set(cx,24.325,0);
        }
        const deck=(width,height,depth,y,m)=>put(new T.BoxGeometry(width,height,depth),m).position.y=y;
        skin((u,t)=>new V((u-.5)*span,10.45+.42*cos(tau*t),.47*sin(tau*t)),1,16,glass,22,4);
        for(const y of [10.02,10.89])deck(span,.095,1.03,y,metal);
        for(const side of [-1,1]){
            line(t=>new V((t-.5)*span,10.45,side*.476),.025,metal,2);
            for(const s of [-1,1])line(t=>new V(s*(.08+t*(span/2-1.34)),10.01-2.04*t,side*.395),.079,metal,2);
        }
        return batch();
    }
    // The Exchange keeps its broad square plan, softened corners and a satin lantern.
    const face=(u,y,extra=0)=>{
        const a=u*tau, c=cos(a),s=sin(a);
        const r=(2.29-.019*y+extra)/pow(pow(Math.abs(c),9)+pow(Math.abs(s),9),1/9);
        return new V(r*c,y,r*s);
    };
    skin((u,t)=>face(u,19.55*t),128,4,glass,64,78);
    for(let k=0;k<4;k++)for(const s of [-1,1]){
        line(t=>face(k*.25+.125+s*.018,t*19.55,.008),.027,metal,4);
    }
    for(const y of [.95,9.64,19.48]){
        skin((u,t)=>face(u,y+.115*t,.025),104,1,metal);
    }
    skin((u,t)=>face(u,19.58+2.32*t,-.05-.07*t),96,2,lantern);
    // A shallow etched diamond screen, confined to the lantern.
    for(let j=0;j<20;j++)for(const s of [-1,1])
        line(t=>face((j+s*t)/20,19.59+2.3*t,-.025-.07*t),.024,metal,16);
    skin((u,t)=>face(u,21.89+.10*t,-.08),96,1,metal);
    skin((u,t)=>face(u,21.99,-.08).multiply(new V(1-t,1,1-t)),96,1,metal);
    batch();
}
