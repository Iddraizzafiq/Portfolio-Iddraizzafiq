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
    // All the buildings use the landmarks' curtain wall and the same floor scale.
    const skins=[0,1,2].map(kind=>({material:skylineGlass(lights,kind),p:[],n:[],uv:[],idx:[]}));
    const silver=finish(0xbacbd2), stone=finish(0x859eac), ledge=finish(0x476576);
    function shell(x,z,w,d,base,h,style,kind){
        const count=40, rows=style===1?6:2;
        const {p,n,uv,idx}=skins[kind];
        const ring=(t,pad=0)=>sample(count,u=>{
            const a=tau*u, power=style===1?3.5:7;
            const rad=1/Math.pow(Math.abs(cos(a))**power+Math.abs(sin(a))**power,1/power);
            const taper=style===1?1-.085*sin(t*PI):1-.03*style*t;
            const tx=(w*.5*taper+pad)*cos(a)*rad,tz=(d*.5*taper+pad)*sin(a)*rad;
            const turn=style===1?.24*t:0;
            return new V(x+tx*cos(turn)-tz*sin(turn),base+t*h,z+tz*cos(turn)+tx*sin(turn));
        });
        const bays=4*Math.round((w+d)*1.9);
        for(let j=0;j<=rows;j++){
            const row=ring(j/rows);
            for(let k=0;k<=count;k++){
                const v=row[k%count], delta=row[(k+1)%count].clone().sub(row[(k+count-1)%count]);
                const a=p.length/3;
                p.push(...v.toArray()); n.push(delta.z,0,-delta.x);
                uv.push(bays*k/count,Math.round(h*3.75)*j/rows);
                if(k&&j)idx.push(a-count-2,a-1,a,a-count-2,a,a-count-1);
            }
        }
        surface([ring(1),ring(1).map(()=>new V(x,base+h,z))],ledge);
        function ribbon(y,m,thick,extra){
            const edge=ring(y,extra);
            surface([edge.map(v=>v.clone().add(new V(0,-thick,0))),edge],m);
            surface([edge,ring(y,-.015)],m);
        }
        ribbon(1,silver,.116,.079);
        if(h>7){
            ribbon(.47,stone,.102,.05);
            for(const k of [5,15,25,35])tube(sample(rows+1,(_,i)=>ring(i/rows,.016)[k]),.026,silver,false,rows*2);
        }
        return ring;
    }
    function roofGarden(ring,scale){
        const path=ring(1,-.24);
        for(let i=0;i<40;i+=2){
            if(i>4&&i<12)continue;
            shrub(path[i].clone().add(new V(0,.11,0)),scale*(.83+.15*cos(i*4)),i/2);
        }
    }
    lots.forEach(([x,z,w,h,d,style],i)=>{
        const podium=h>7?1.76:0,kind=(i+style)%3;
        if(podium)shell(x,z,w+.48,d+.48,.15,podium,0,2);
        const terrace=h>6 && style!==1 && i%3!==0;
        const lowTop=terrace?h*.66:h;
        const ring=shell(x,z,w,d,.15+podium,lowTop-podium,style,kind);
        if(terrace){
            roofGarden(ring,.295);
            shell(x,z,w*.74,d*.73,.15+lowTop,h-lowTop,0,kind);
        } else if(i%3!==1)roofGarden(ring,.29);
        if(i%3===1)disk(x,h+.28,z,w*.23,.26,stone);
        else add(new T.BoxGeometry(w*.37,.29,d*.4),stone,x,h+.29,z);
        if(h>15){
            disk(x,h+1.02,z,.042,1.12,silver,.019);
            beacon(city,x,h+1.62,z,i);
        }
    });
    for(const [x,z,w,d,h] of [[.5,2.62,6.15,5.6,1.55],[12.8,-9.63,7.3,6.75,1.36],[-12,-9.5,9.36,7.8,1.34],[12.8,5.5,5.8,5.35,1.32]]){
        roofGarden(shell(x,z,w,d,.15,h,0,2),.22);
        add(new T.BoxGeometry(2.84,.12,1.13),silver,x,1.16,z+d/2+.24);
    }
    for(const {material,p,n,uv,idx} of skins){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
        geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));
        geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
        const mesh=new T.Mesh(geo,material);mesh.castShadow=true;city.add(mesh);
    }

    // Short enclosed walks run between adjacent buildings on the same block.
    for(const [x1,x2,z,y] of [[-16.35,-12.1,-26.15,6.7],[9.6,13.6,-25.7,6.1],[24.28,28.04,-10.8,5.7],[-26.9,-23.1,-10.4,4.6],[10,14.12,26.23,3.3],[24.27,28.01,2.7,5.8]]){
        const mid=(x1+x2)/2,w=x2-x1;
        add(new T.BoxGeometry(w,.68,.91),glass[0],mid,y,z);
        for(const side of [-1,1])add(new T.BoxGeometry(w,.11,1.04),silver,mid,y+.36*side,z);
    }
    // The observation saucer on Menara KL.
    const {x:mx,z:mz}=menara.position;
    disk(mx,16.34,mz,2.12,.44,pearl,3.08);
    disk(mx,16.63,mz,3.08,.14,ink);
    disk(mx,16.77,mz,3.09,.14,pink);
    disk(mx,17.23,mz,3.06,.78,pearl,.73);
    disk(mx,18.14,mz,.75,1.06,pearl,.15);
    // Gardens on the high street and the river promenade.
    for(const z of [-22.12,-4.48,14.4,22.6]){
        for(let j=0;j<95;j++){
            const x=-29.6+j*.63;
            if(z===-22.12 && Math.abs(x+2.35)<1.8)continue;
            if([-20,-5.5,6.5,21].some(v=>Math.abs(x-v)<1.6))continue;
            shrub(new V(x,.34,z),.35+.095*sin(j*17),j);
        }
    }
    // Paired garden arches with a suspended upper walkway.
    for (const [x,z,y] of [[26.1,11.55,14],[-25.5,11.65,15]]) {
        const arc=(u,offset)=>new V(x+3.35*cos(PI*u),.14+y*sin(PI*u),z+offset);
        for(const s of [-1,1]){
            tube(sample(33,(_,i)=>arc(i/32,s*1.25)),.28,pearl);
            tube(sample(33,(_,i)=>arc(i/32,s*1.52)),.048,neon);
        }
        surface([sample(33,(_,i)=>arc(i/32,-1.25)),sample(33,(_,i)=>arc(i/32,1.25))],foliage[3],false);
        sample(65,(u,i)=>shrub(arc(u,1.2*sin(i*3.7)),.48,i));
        add(new T.BoxGeometry(3.85,.42,2.25),ink,x,y*.82,z);
        add(new T.BoxGeometry(3.85,.085,2.31),gold,x,y*.82+.21,z);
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
    // Faceted orchid conservatory and scalloped blue station roof.
    const azure=finish(0x1358ac,0x031639),iceBlue=finish(0x80fcff,0x1edbff),orchidEdge=finish(0xff79ce,0xe827a1);
    const dx=.5,dz=9.28, violet=finish(0x65117f,0x540565), orchid=finish(0xa027a1,0x731752);
    disk(dx,.83,dz,2.87,1.4,pearl,3.03);
    disk(dx,1.65,dz,3.04,.36,ink);
    disk(dx,1.84,dz,3.04,.08,pink);
    const dome=(a,t)=>new V(dx+3.02*cos(t*PI/2)*cos(a),1.88+6.92*sin(t*PI/2),dz+3.02*cos(t*PI/2)*sin(a));
    for(let k=0;k<6;k++){
        const ring=j=>sample(16,u=>dome(tau*(u+j/32),j/6));
        surface([ring(k),ring(k+1)],k%2?violet:orchid);
        tube(ring(k),.042,ink,true,16);
        for(let j=0;j<16;j++)for(const s of [-1,1]){
            const a=(j+k/2)*tau/16;
            tube([dome(a,k/6),dome(a+s*PI/16,(k+1)/6)],.039,s<0?orchidEdge:ink,false,1);
        }
    }

    // Only the dome joins the platform. The garden path separates it from 118.
    add(new T.BoxGeometry(3.48,.34,1.95),pearl,dx,5.08,11.43);
    add(new T.BoxGeometry(3.42,.17,2.12),ink,dx,4.84,11.38);
    for(const s of [-1,1]){
        add(new T.BoxGeometry(.12,1.22,1.62),silver,dx+s*1.57,5.84,11.35);
        add(new T.BoxGeometry(.16,.08,1.32),iceBlue,dx+s*1.57,6.47,11.51);
        add(new T.BoxGeometry(.43,.18,4.73),silver,dx+s*3.46,.22,9.21);
        for(let j=0;j<16;j++)shrub(new V(dx+s*3.46,.435,7.04+j*.29),.21,j);
    }
    add(new T.BoxGeometry(8.85,.036,.65),stone,dx,.16,5.86);
    add(new T.BoxGeometry(12,.34,3.15),pearl,.5,5.08,13.1);
    add(new T.BoxGeometry(12,.065,3.2),gold,.5,4.95,13.1);
    for(let k=0;k<5;k++){
        const arch=t=>sample(21,(_,i)=>{
            const a=i*PI/20, r=1.57+.43*sin(t*PI);
            return new V(-5.5+2.4*(k+t)+.41*sin(a)*sin(t*PI),5.23+1.52*r*sin(a),13.1+r*cos(a));
        });
        surface(sample(9,(_,i)=>arch(i/8)),k%2?blue:azure,false);
        tube(arch(0),.084,ink); tube(arch(.09),.046,iceBlue); tube(arch(.48),.035,pearl);
        if(k===4)tube(arch(1),.075,gold);
    }
    // The station concourse and its hanging gardens sit below the rail.
    for (const x of [-3.27,4.27]) {
        disk(x,2.53,13.1,.56,4.8,pearl,.29);
        disk(x,4.53,13.1,.3,.76,pearl,1.18);
    }
    for (const s of [-1,1]){
        add(new T.BoxGeometry(12,.28,.22),ink,.5,4.89,13.1+s*1.53);
        for(let j=0;j<53;j++){
            const x=-5.36+j*.225;
            for(let k=0;k<2+2*sin(j*8);k++)
                shrub(new V(x,4.77-k*.15,13.1+s*1.58),.155,j+k);
        }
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
