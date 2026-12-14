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
    const neon = finish(0x80fcff,0x1edbff), pink = finish(0xff79ce,0xe827a1);
    const blue = finish(0x0657b8,0x001b55), violet = finish(0x65117f,0x540565);
    const foliage = [0x13814b,0x48bb49,0x9dd635,0x046046].map(c=>finish(c));
    const glass = [0x0794bb,0x1358ac,0x169992,0x2c387d].map(c=>finish(c,0x031639));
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
        if(h>17) {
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
        if(Math.abs(p.z+2.5)<1 && [-5.5,6.5].some(x=>Math.abs(x-p.x)<1.6))continue;
        const edge=p.z<0? -1.65 : p.z>11 ? .85 : 0;
        const base=rail(u,edge,-5.1);
        if(!edge)base.x+=Math.sign(p.x)*1.7;
        tube([base,base.clone().add(new V(0,2.5,0)),rail(u,0,-.35)],.205,pearl);
        disk(base.x,.38,base.z,.43,.5,ink,.26);
    }
    // Faceted orchid conservatory and scalloped blue station roof.
    const dx=-1.35,dz=9.55, orchid=finish(0xa027a1,0x731752);
    disk(dx,.83,dz,3.16,1.4,pearl,3.45);
    disk(dx,1.65,dz,3.5,.36,ink);
    disk(dx,1.84,dz,3.5,.08,pink);
    const dome=(a,t)=>new V(dx+3.44*cos(t*PI/2)*cos(a),1.88+7.2*sin(t*PI/2),dz+3.44*cos(t*PI/2)*sin(a));
    for(let k=0;k<6;k++){
        const ring=j=>sample(16,u=>dome(tau*(u+j/32),j/6));
        surface([ring(k),ring(k+1)],k%2?violet:orchid);
        tube(ring(k),.042,ink,true,16);
        for(let j=0;j<16;j++)for(const s of [-1,1]){
            const a=(j+k/2)*tau/16;
            tube([dome(a,k/6),dome(a+s*PI/16,(k+1)/6)],.039,s<0?pink:ink,false,1);
        }
    }

    add(new T.BoxGeometry(12,.34,3.15),pearl,4,5.08,13.1);
    add(new T.BoxGeometry(12,.065,3.2),gold,4,4.95,13.1);
    for(let k=0;k<5;k++){
        const arch=t=>sample(21,(_,i)=>{
            const a=i*PI/20, r=1.57+.43*sin(t*PI);
            return new V(-2+2.4*(k+t)+.41*sin(a)*sin(t*PI),5.23+1.52*r*sin(a),13.1+r*cos(a));
        });
        surface(sample(9,(_,i)=>arch(i/8)),k%2?blue:glass[1],false);
        tube(arch(0),.084,ink); tube(arch(.09),.046,neon); tube(arch(.48),.035,pearl);
        if(k===4)tube(arch(1),.075,gold);
    }
    // The station concourse and its hanging gardens sit below the rail.
    for (const x of [-1.4,3.4,9.4]) {
        disk(x,2.53,13.1,.56,4.8,pearl,.29);
        disk(x,4.53,13.1,.3,.76,pearl,1.18);
    }
    for (const s of [-1,1]){
        add(new T.BoxGeometry(12,.28,.22),ink,4,4.89,13.1+s*1.53);
        for(let j=0;j<53;j++){
            const x=-1.86+j*.225;
            for(let k=0;k<2+2*sin(j*8);k++)
                shrub(new V(x,4.77-k*.15,13.1+s*1.58),.155,j+k);
        }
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
    const scarlet=finish(0xe41830,0x420209);
    const flyers=sample(5,(_,i)=>{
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
        car.scale.setScalar(.78); city.add(car); return car;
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
function skylineLab(parent, windows, isTrx, span=0) {
    const T=THREE,V=T.Vector3,{PI,cos,sin,pow}=Math, tau=2*PI;
    const root=new T.Group();
    root.name=isTrx?'Prism Exchange':'Petronas Lotus';
    parent.add(root);
    const night={value:getActiveSkyPreset().emissiveBoost};
    windows.push({set emissiveIntensity(v){night.value=v;}});
    const glass=new T.ShaderMaterial({
        side:T.DoubleSide,extensions:{derivatives:true},uniforms:{night,prism:{value:isTrx?1:0}},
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
            uniform float night,prism;
            float hash(vec2 p){return fract(sin(dot(p,vec2(13.413,72.57)))*4375.21);}
            void main(){
                vec3 N=normalize(n), R=reflect(-normalize(eye),N);
                float shade=smoothstep(.16,.94,night);
                float sky=smoothstep(-.7,.45,R.y+.26*sin(R.x*6.));
                vec3 base=mix(vec3(.028,.15,.32),vec3(.14,.04,.29),prism);
                vec3 light=mix(vec3(.16,.87,1.),vec3(.68,.42,1.),prism);
                float streak=pow(abs(sin(R.x*4.+R.z*3.2+bay.y*.014)),9.);
                float fresnel=pow(1.-clamp(abs(dot(N,normalize(eye))),0.,1.),3.);
                vec3 col=mix(base,light,.22+.61*sky+.16*sin(R.x*11.));
                col+=vec3(.4,.49,.55)*fresnel;
                float cloud=smoothstep(.65,.92,.5+.32*cos(R.x*9.+R.y*4.)+.24*sin(R.y*18.-R.z*6.));
                col+=vec3(.34,.33,.29)*cloud;
                col+=vec3(.48,.69,.8)*streak*.66;
                vec2 cell=floor(bay), f=fract(bay), aa=min(fwidth(bay),vec2(.44));
                col*=.76+.24*hash(vec2(cell.x,0.));
                vec2 edge=min(f,1.-f);
                vec2 borders=smoothstep(vec2(.026,.054)-.45*aa,vec2(.045,.083)+.45*aa,edge);
                float panel=borders.x*borders.y;
                col+=light*.16*(1.-f.y);
                float lit=step(.73,hash(vec2(floor(cell.x/2.),cell.y)));
                col*=1.-.79*shade;
                col+=lit*shade*mix(vec3(.23,.85,1.),vec3(1.,.72,.38),step(.6,hash(cell)))*.84;
                col=mix(mix(base*.72,col,.21),col,panel);
                col+=.32*light*(1.-smoothstep(.01,.04+aa.y,abs(f.y-.06)))*(1.-step(1.,mod(cell.y,5.)));
                gl_FragColor=vec4(col,1.);
            }`
    });
    const metal=new T.MeshStandardMaterial({color:isTrx?0xffcf87:0xddeefb,metalness:.31,roughness:.24,side:T.DoubleSide});
    const dark=new T.MeshStandardMaterial({color:0x102144,roughness:.25,side:T.DoubleSide});
    const led=new T.MeshBasicMaterial({color:isTrx?0xffbf51:0x62ffff,side:T.DoubleSide});
    const ice=new T.MeshBasicMaterial({color:isTrx?0xff7cfa:0xe1ffff,side:T.DoubleSide});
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
            if(![metal,dark,glass,ice,led].includes(m))continue;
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
            const lotus=(a,y,r)=>new V(cx+r*cos(a),y,r*sin(a));
            const radius=t=>1.64-.57*t+.24*cos(t*PI*2.6)-.26*t*t*t;
            const shell=(a,t,off=0)=>lotus(a+sign*t*.56,21.3*t,(radius(t)+off)*(1+.084*cos(8*a)));
            skin((u,t)=>shell(tau*u,t),96,64,glass,48,88);
            for(let i=0;i<8;i++){
                const a=tau*i/8;
                const blade=(u,t)=>{
                    const wave=sin(PI*t),y=t*(i%2?22.4:24.55),h=Math.min(1,y/21.3);
                    const r=(radius(h)*1.08+.12+.51*pow(sin(t*PI*1.68),2)+.14*sin(PI*u))*Math.min(1,(1-t)*7);
                    return lotus(a+sign*(h*.56+.19*sin(t*tau))+(u-.5)*(.1+.27*wave),y,r);
                };
                skin(blade,6,64,metal);
                line(t=>blade(.5,t),.038,i%2?led:ice);
                line(t=>blade(0,t),.037,dark);
            }
            for(const t of [.105,.46,.67,.87]){
                skin((u,v)=>shell(u*tau,t+.014*v,.085),80,1,metal);
                line(u=>shell(u*tau,t+.014,.11),.038,led,80);
            }
            const mast=put(new T.CylinderGeometry(.035,.86,4.15,16),metal);
            mast.position.set(cx,22.92,0);
            for(let i=0;i<5;i++)line(u=>lotus(tau*u,21.38+i*.54,.82-i*.108),.046,led);
        }
        // Lens-shaped twin deck with diverging structural arches.
        skin((u,t)=>new V((t-.5)*span,10.11+.53*cos(tau*u),.64*sin(tau*u)),32,12,glass,9,21);
        for(const s of [-1,1]){
            for(const k of [-1,1]){
                const arch=t=>new V((t-.5)*span,10.12+k*(.54+1.61*pow(2*t-1,2)),s*(.54+.24*sin(t*PI)));
                line(arch,.14,metal);line(t=>arch(t).add(new V(0,0,.13*s)),.049,led);
            }
            line(t=>new V((t-.5)*span,10.12,s*.66),.043,ice);
        }
        return batch();
    }
    // A rotated, chamfered square waist expands into the open jewel crown.
    const prism=(a,y,r)=>new V(cos(a)*r,y,sin(a)*r);
    const face=(u,t,off=0)=>{
        const a=tau*u, ang=a+1.05*t-.33;
        const r=(2.84-.95*sin(PI*t)+.22*sin(2*PI*t)+off)/pow(pow(Math.abs(cos(a)),6)+pow(Math.abs(sin(a)),6),1/6);
        return prism(ang,t*17.4,r);
    };
    skin((u,t)=>face(u,t),80,50,glass,64,76);
    for(let i=0;i<4;i++){
        const at=i*.25+.125;
        for(const s of [-1,1]){
            const edge=(t,f=0)=>face(at+s*(.098*pow(sin(t*PI),2)+.008+f),t,.085);
            skin((u,t)=>edge(t,u*.012),3,50,metal);
            line(t=>edge(t),.056,led);
            line(t=>edge(t,.012),.042,dark);
        }
        const peak=(u,t)=>{
            const a=tau*at+.72+(u-.5)*1.54*(1-t);
            return prism(a,17.4+t*4.6,2.7+.48*sin(PI*t)-.65*t);
        };
        skin(peak,12,16,glass,13,17);
        for(const u of [0,1]){line(t=>peak(u,t),.096,metal);line(t=>peak(u,t).multiply(new V(1.03,1,1.03)),.036,led);}
        line(t=>peak(.5,t),.04,ice);
    }
    for(const t of [.055,.51,.985]){
        skin((u,v)=>face(u,t+.015*v,.1),80,2,metal);
        line(u=>face(u,t,.15),.044,ice,80);
    }
    batch();
    const jewel=put(new T.OctahedronGeometry(1.39),new T.MeshStandardMaterial({color:0xf6caff,emissive:0xaa36ef,flatShading:true}));
    jewel.position.y=19.97;jewel.scale.y=1.5;
    root.add(new T.LineSegments(new T.EdgesGeometry(jewel.geometry),new T.LineBasicMaterial({color:0xffffff})));
    const edges=root.children[root.children.length-1];
    edges.position.copy(jewel.position);edges.scale.copy(jewel.scale);
}
