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
