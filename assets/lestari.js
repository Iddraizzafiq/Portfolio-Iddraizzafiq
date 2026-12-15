// Load the Contact sky palette with the scene, including on the canvas fallback.
if (typeof document !== 'undefined' && document.currentScript?.src) {
    const palette = document.createElement('link');
    palette.rel = 'stylesheet';
    palette.href = new URL('contact-sky.css', document.currentScript.src).href;
    document.head.appendChild(palette);
}

// One travelling swell. Bend the crest along its length instead of adding
// crossing wave trains that form a repeating diamond pattern in the highlights.
const seaClock={value:0};
const swellGL = `
    float swellPhase(vec2 p,float t){
        float along=p.x-.14*p.y;
        float travel=.48*p.y+.0672*p.x-1.6*t;
        float bend=.54*sin(.157*along+.51*sin(.39*t)+.23*travel)
                  +.21*sin(.359*along-.47*t+.37*travel);
        return travel+bend+.31*sin(.59*travel+.067*along);
    }
`;
const surfaceGL = swellGL + `
    vec3 surface(vec2 p,float t,vec3 dir,float detail){
        float phase=swellPhase(p,t);
        float along=p.x-.14*p.y;
        float wind=sin(.32*along+.85*sin(.51*phase)+.43*t);
        float slope=cos(phase)+.14*detail*cos(2.73*phase+.73*wind+.8*t);
        float crest=smoothstep(.55,1.,sin(phase+.34+.12*wind));
        float gust=sin(.61*along+.73*wind-.49*t+.31*phase);
        float strength=.6+.25*wind+.15*gust;
        // Fine streaks follow the curved face and taper off in the distance.
        float streak=sin(4.23*phase+.92*gust+1.27*wind+.87*t);
        float sheen=detail*smoothstep(.63,1.,streak)*smoothstep(-.4,.9,slope);
        float spec=pow(max(0.,dot(normalize(dir.xz+vec2(.00001)),vec2(-.327,-.945))),36.);
        vec3 roll=vec3(.015,.03,.034)*slope + vec3(.028,.048,.052)*crest;
        return strength*(roll+vec3(.042,.057,.058)*sheen+vec3(.19,.16,.105)*spec*(crest+.4*sheen));
    }
`;

// The sky dome meets the lagoon at its perimeter. Keep both sides in phase
// and fade high frequencies out before the projected horizon.
const oceanFragment = `
    uniform sampler2D coast;
    uniform float waveTime,approach,brightness;
    varying vec3 ray;
    ${surfaceGL}
    void main(){
        vec3 dir=normalize(ray);
        float u=.5+atan(-dir.x,-dir.z)/6.2831853;
        float h=clamp(.52+(dir.y+.135)*1.14,0.,1.);
        vec3 col=texture2D(coast,vec2(u,h)).rgb;
        if(dir.y < -.001){
            vec2 p=cameraPosition.xz-dir.xz*(cameraPosition.y+1.18)/dir.y;
            float edge=max(abs(p.x),abs(p.y));
            float blend=smoothstep(48.,max(120.,(cameraPosition.y+1.18)*6.),edge);
            float visible=1.-smoothstep(.37,.52,h);
            if(visible>0. || blend<1.){
                float detail=1.-smoothstep(68.,155.,edge);
                vec3 swell=surface(p,waveTime,dir,detail);
                vec3 deep=(vec3(.025,.46,.71)+swell)*brightness;
                col=mix(deep,col+swell*.45*visible*brightness,blend);
            }
        }
        gl_FragColor=vec4(col,approach);
    }
`;

// Tropical city model. The waterfront is built as one vertex-coloured mesh.
function buildCoast(group) {
    const T=THREE, V=T.Vector3, PI=Math.PI, tau=2*PI, {sin,cos,pow,abs}=Math;
    let seed=19317;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const points=[],colors=[],normals=[];
    const color=new T.Color();
    function face(a,b,c,tone,light=1) {
        const n=new V().subVectors(b,a).cross(new V().subVectors(c,a)).normalize();
        color.setHex(tone).multiplyScalar(light);
        for(const v of [a,b,c]){
            points.push(v.x,v.y,v.z); normals.push(n.x,n.y,n.z);
            colors.push(color.r,color.g,color.b);
        }
    }
    function quad(a,b,c,d,tone,light){face(a,b,c,tone,light);face(a,c,d,tone,light)}
    function pole(p,q,r,s,tone,num=8) {
        const up=q.clone().sub(p).normalize();
        const u=up.clone().cross(new V(.2,0,1)).normalize(),v=up.clone().cross(u);
        const at=(o,w,i)=>o.clone().addScaledVector(u,w*cos(i*tau/num)).addScaledVector(v,w*sin(i*tau/num));
        for(let j=0;j<num;j++)quad(at(p,r,j),at(p,r,j+1),at(q,s,j+1),at(q,s,j),tone);
    }
    const rockGeo=new T.IcosahedronGeometry(1,0).attributes.position;
    function pebble(x,y,z,w,h,d,tone){
        const pos=i=>new V(x+w*rockGeo.getX(i),y+h*rockGeo.getY(i),z+d*rockGeo.getZ(i));
        for(let i=0;i<rockGeo.count;i+=3)face(pos(i),pos(i+1),pos(i+2),tone);
    }
    function palm(x,z,h,turn) {
        const bend=1.1+rand()*1.35;
        const trunk=t=>new V(x+bend*cos(turn)*t*t,h*t-.09,z+bend*sin(turn)*t*t);
        for(let k=0;k<8;k++)pole(trunk(k/8),trunk((k+1)/8),.35-.018*k,.31-.018*k,k%2?0x996235:0xa67948,6);
        const top=trunk(1);
        for(let j=0;j<12;j++){
            const a=j*2.4+turn, length=(.42+.17*rand())*h, rise=j<7?.09:.26;
            const side=new V(cos(a+PI/2),0,sin(a+PI/2));
            const base=t=>top.clone().add(new V(length*t*cos(a), h*(rise*t+.155*sin(t*PI)-.19*t*t),length*t*sin(a)));
            const green=[0x338f38,0x267839,0x50aa28,0x419f2c,0x75ba2c,0x91c228][j%6];
            for(let k=0;k<7;k++){
                let t=k/7,u=(k+1)/7;
                const edge=(t,s)=>base(t).addScaledVector(side,s*h*.075*pow(sin(PI*t),.68)).add(new V(.038*h*sin(t*PI)*cos(a),-.044*h*sin(t*PI),.038*h*sin(t*PI)*sin(a)));
                for(const s of [-1,1]){
                    const e=edge(t,s),f=edge(u,s);
                    if(k>1)e.addScaledVector(side,-.09*s);
                    quad(base(t),base(u),f,e,green,s===1?.88:1);
                }
            }
        }
        for(let j=0;j<3;j++)pebble(top.x+.3*cos(2*j),h-.33,top.z+.3*sin(j*2),.24,.31,.24,0x896029);
    }
    function box(x,y,z,w,h,d,tone) {
        let corner=(a,b,c)=>new V(x+a*w*.5,y+b*h*.5,z+c*d*.5);
        for (const e of [1,-1]){
            quad(corner(-1,e,-1),corner(-1,e,1),corner(1,e,1),corner(1,e,-1),tone);
            quad(corner(e,-1,-1),corner(e,1,-1),corner(e,1,1),corner(e,-1,1),tone);
            quad(corner(-1,-1,e),corner(1,-1,e),corner(1,1,e),corner(-1,1,e),tone);
        }
    }
    // Cross-section of sandstone and coral.
    let bottom=-12;
    for(const [thickness,tint] of [[1.1,0x794432],[.7,0xc56934],[.84,0xedb96c],[.48,0x935133],[1.3,0xffda91],[.36,0xd99453],[.6,0xffe8b5]]) {
        box(0,bottom+thickness/2,0,96,thickness,96,tint);
        bottom+=thickness;
    }
    const coast=(a,t)=>{
        const dx=cos(a),dz=sin(a),extent=1/pow(abs(dx)**13+abs(dz)**13,1/13);
        const beach=33.4+t*(3.8+.72*sin(11*a)+.78*sin(7*a)+.7*cos(5*a));
        return new V(dx*extent*beach,.02-1.72*t*t,dz*extent*beach);
    };
    const origin=new V(0,.02,0);
    for(let j=0;j<192;j++) {
        const a=tau*j/192,b=tau*(j+1)/192;
        face(origin,coast(b,0),coast(a,0),0xe0c383);
        for(let i=0;i<4;i++){
            const t=i/4,u=(i+1)/4;
            quad(coast(a,t),coast(b,t),coast(b,u),coast(a,u),[0xffdea1,0xffe5b2,0xf9da91,0xd5b46a][i],.975+rand()*.025);
        }
    }
    // Keep the jetty, umbrellas and main water views clear.
    const palms=new Set([0,4,5,7,11,15,17,20,22,25,28,30]);
    for(let j=0;j<32;j++){
        const a=(j+.17)*tau/32;
        const p=coast(a,.035+rand()*.27);
        if(abs(abs(p.x)-33)<3&&abs(p.z-19.5)<3)continue;
        if(palms.has(j)) palm(p.x,p.z,5.3+rand()*4.1,a+rand()-.5);
        for(let k=0;k<9;k++){
            const r=.4+rand()*.92;
            pebble(p.x+rand()*4.8-2.4,.13,p.z+rand()*4.8-2.4,r,r*(.55+rand()*.55),r,[0x869345,0x478735,0x2b793b,0x7fa938,0x8ca837,0x5a9727,0x807061,0xaca08a,0xcdbb9a][k]);
        }
    }
    // Wooden jetty, strips of bleached decking and beach parasols.
    for(let j=0;j<16;j++)box(11.9,-.03,33.7+.57*j,2.7,.25,.535,j%2?0xc4834d:0xdfab75);
    for(let j=0;j<4;j++)for(const x of [10.55,13.25])pole(new V(x,-1.8,34+j*2.72),new V(x,.43,34+j*2.72),.12,.12,0x794226);
    function parasol(x,z,col){
        const tip=new V(x,2.24,z);
        pole(new V(x,-.9,z),tip,.073,.066,0xb0835c);
        const lip=a=>new V(x+1.62*cos(a),1.5,z+1.62*sin(a));
        for(let k=0;k<12;k++)face(tip,lip(k*tau/12),lip((k+1)*tau/12),k%2?col:0xfff6ed);
        for(const s of [-1,1])box(x+s*.81,-.12,z+.82,.69,.25,2.16,0xfff6eb);
    }
    parasol(-7,34.4,0xe65b34);parasol(-12,34.5,0xffad19);parasol(34,7,0x1597ae);
    for(const [x,z] of [[-22,41],[2,39],[32,39],[41,18],[-41,-7],[40,-20]]){
        pebble(x,-.98,z,.52,.57,.52,0xf04429);pebble(x,-.7,z,.45,.25,.45,0xffffff);
    }
    const beachMesh=new T.BufferGeometry();
    for(const [name,list] of [['position',points],['normal',normals],['color',colors]])beachMesh.setAttribute(name,new T.Float32BufferAttribute(list,3));
    const island=new T.Mesh(beachMesh,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));
    island.name='Palm beach'; island.receiveShadow=true;island.castShadow=true;group.add(island);
    // Use the same analytic coastline in the water material. Pale shallow water
    // gradually deepens toward the four polished sides of the model.
    const time=seaClock,sun={value:1};
    const waterMat=new T.ShaderMaterial({
        uniforms:{time,sun},vertexShader:`
            uniform float time;
            varying vec3 P;
            ${swellGL}
            void main(){
                P=position;
                vec3 pos=P;
                float rim=max(abs(P.x),abs(P.z));
                float lift=.059*sin(swellPhase(P.xz,time));
                pos.y+=lift*step(2.71,P.y)*(1.-smoothstep(45.,48.,rim));
                gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
            }`,
        fragmentShader:`
            uniform float time,sun;
            varying vec3 P;
            ${surfaceGL}
            void main(){
                vec2 p=P.xz;
                vec2 q=abs(p)*.025;
                float a=atan(p.y,p.x);
                float dist=40.*pow(pow(q.x,13.)+pow(q.y,13.),1./13.)-33.4-.82*(3.8+.72*sin(11.*a)+.78*sin(7.*a)+.7*cos(5.*a));
                float shore=dist+.19*sin(21.*a+.95*time)+.12*cos(37.*a-.81*time);
                vec3 c=mix(vec3(.85,.96,.77),vec3(.1,.86,.8),smoothstep(-.36,3.2,shore));
                c=mix(c,vec3(.025,.46,.71),smoothstep(2.,10.,shore));
                vec3 dir=normalize(vec3(p.x,-1.18,p.y)-cameraPosition);
                c+=surface(p,time,dir,1.);
                float wash=shore-.44-.15*sin(1.6*time+3.*a);
                c=mix(c,vec3(.88,.99,.97),.32*(1.-smoothstep(0.,.62,abs(wash))));
                if(P.y<2.718){
                    float t=clamp((P.y+2.72)*.186,0.,1.);
                    c=mix(vec3(.035,.37,.58),vec3(.29,.86,.93),t);
                    c+=.22*pow(t,34.);
                    c*=.85+.15*step(47.99,abs(p.x));
                }
                gl_FragColor=vec4(c*sun,1.);
            }`});
    const segments=window.innerWidth<768 ? 48 : 80;
    const sea=new T.Mesh(new T.BoxGeometry(96,5.44,96,segments,1,segments),waterMat);
    sea.position.y=-3.9;sea.name='Lagoon';group.add(sea);
    const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=384;
    const pen=shadeCanvas.getContext('2d');
    pen.shadowColor='#33200f';pen.shadowBlur=24;pen.fillStyle='#33200f';pen.fillRect(44,44,296,296);
    const contact=new T.Mesh(new T.PlaneGeometry(126,126),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,opacity:.27,depthWrite:false,fog:false}));
    contact.rotation.x=-PI/2;contact.position.set(1,-12.12,1);group.add(contact);
    // A small motor launch with a tapered hull and twin lines of wake.
    const launch=new T.Group();
    function part(geo,shade,x,y,z){
        const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:shade}));m.position.set(x,y,z);launch.add(m);return m;
    }
    part(new T.SphereGeometry(1,16,8),0xfff9e8,0,.08,0).scale.set(1.12,.57,2.6);
    part(new T.BoxGeometry(1.66,.87,2.15),0x173343,0,.69,-.33);
    part(new T.BoxGeometry(1.94,.22,2.38),0xfff9ed,0,1.19,-.33);
    part(new T.BoxGeometry(.13,.85,.17),0xffffff,0,.8,.76);
    for(const s of [-1,1]){
        const wake=new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new V(.7*s,0,-1),new V(1.45*s,.02,-3),new V(2.8*s,0,-7)),12,.094,4),new T.MeshBasicMaterial({color:0xf2fffb,transparent:true,opacity:.77}));
        launch.add(wake);
    }
    group.add(launch);
    let lastTime=0;
    return (elapsed,night)=>{
        if (!reduceFlight.matches && !(inFlight() && flightPaused)) time.value+=.58*Math.max(0,elapsed-lastTime);
        lastTime=elapsed;
        sun.value=1-.48*night;
        const u=elapsed*.036-.16;
        const x=24*sin(u),z=42.5+1.5*sin(2*u),t=time.value;
        // Match the vertex displacement at the launch.
        const along=x-.14*z, travel=.48*z+.0672*x-1.6*t;
        const bend=.54*sin(.157*along+.51*sin(.39*t)+.23*travel)+.21*sin(.359*along-.47*t+.37*travel);
        const lift=.059*sin(travel+bend+.31*sin(.59*travel+.067*along));
        launch.position.set(x,-1.14+lift,z);
        launch.rotation.y=Math.atan2(24*cos(u),3*cos(2*u));
        launch.rotation.z=.015*sin(elapsed*.86);
    };
}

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
    const skins=[0,1,2,4,6,8].map(kind=>({material:skylineGlass(lights,kind),p:[],n:[],uv:[],idx:[]}));
    const silver=finish(0xbacbd2), stone=finish(0x859eac), ledge=finish(0x476576);
    function shell(x,z,w,d,base,h,style,kind){
        const count=40, rows=style===1?16:4;
        const {p,n,uv,idx}=skins[kind];
        const ring=(t,pad=0)=>sample(count,u=>{
            const a=tau*u, power=style===1?2.65:style===2?4.3:8;
            const rad=1/Math.pow(Math.abs(cos(a))**power+Math.abs(sin(a))**power,1/power);
            const taper=style===1?1-.17*sin(t*PI)+.05*sin(t*tau):1-.03*style*t;
            const tx=(w*.5*taper+pad)*cos(a)*rad,tz=(d*.5*taper+pad)*sin(a)*rad;
            const turn=style===1?.61*t:0;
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
        const podium=h>7?1.76:0,kind=[2,0,3,1,4,2,0,1,5,2,3][i%11];
        if(podium)shell(x,z,w+.48,d+.48,.15,podium,0,2);
        const terrace=h>6 && style!==1 && i%3!==0;
        const lowTop=terrace?h*.66:h;
        const ring=shell(x,z,w,d,.15+podium,lowTop-podium,style,kind);
        if(terrace){
            roofGarden(ring,.295);
            shell(x,z,w*.74,d*.73,.15+lowTop,h-lowTop,0,kind);
        } else if(i%3!==1)roofGarden(ring,.29);
        if(i%5===1){
            add(new T.SphereGeometry(1,18,10,0,tau,0,PI/2),glass[i%4],x,h+.15,z,w*.33,w*.3,d*.32);
            disk(x,h+.18,z,w*.34,.08,neon);
        }else if(i%4===2){
            for(let j=-1;j<=1;j++)add(new T.BoxGeometry(.12,.94+.25*j,d*.42),silver,x+w*j*.15,h+.57,z);
        }else if(i%3===1)disk(x,h+.28,z,w*.23,.26,stone);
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
    // Light from stalls, lanterns, the train line and riverside promenade.
    const amber=finish(0xffbe63,0xff952e),rose=finish(0xee546c,0xfe2247);
    const jade=finish(0x23cac8,0x00b5ca),paisley=finish(0x8246a7,0x5721a3);
    const halos=[], tints=[], sizes=[];
    function light(p,c,r){
        halos.push(...p.toArray());tints.push(...new T.Color(c).toArray());sizes.push(r);
    }
    const street=(x,y,z,w,h,d,m)=>add(new T.BoxGeometry(w,h,d),m,x,y,z);
    for(const z of [-21.9,-14.11,-4.04,14.39,22.35]){
        for(let i=0;i<23;i++){
            const x=-28.6+i*2.61;
            if([-20,-5.5,6.5,21].some(ax=>Math.abs(ax-x)<1.6)||z<-12&&Math.abs(x+2.35)<2)continue;
            const side=z===-21.9?1:-1, h=z<-10?2.51:1.49;
            disk(x,h/2+.16,z,.045,h,ink,.033);
            street(x,h+.14,z+side*.21,.092,.075,.54,ledge);
            street(x,h+.08,z+side*.39,.14,.08,.22,amber);
            light(new V(x,h+.02,z+side*.39),0xffa757,1.52);
        }
    }
    for(let i=0;i<72;i++){
        for(const s of [-1,1]){
            const p=rail(i/72,.55*s,.19);
            light(p,i%7===0?0xffcc6b:0x35dcff,.75);
        }
    }
    for(let i=0;i<44;i++){
        const x=-29+i*1.34;
        if([-20,-5.5,6.5,21].some(k=>Math.abs(x-k)<1.58))continue;
        street(x,.26,17.15,.38,.13,.16,jade);
        light(new V(x,.34,17.17),0x00dfec,.88);
    }
    // Kampung stalls with angled awnings, tables and strings of lamps.
    const colours=[rose,amber,jade,paisley];
    function pedestrian(x,y,z,i){
        const h=.35+.04*cos(i*3);
        for(const side of [-1,1])disk(x+side*.036,y+h*.25,z,.031,h*.5,ink);
        disk(x,y+h*.77,z,.086,h*.54,[ink,glass[0],rose,pearl,amber][i%5],.07);
        add(new T.SphereGeometry(.071,6,4),stone,x,y+h+.057,z);
        add(new T.SphereGeometry(.074,6,4,0,tau,0,PI*.55),ink,x,y+h+.072,z);
        for(const s of [-1,1])disk(x+s*.075,y+h*.72,z,.023,.154,ink);
    }
    function pasar(x,z,count,spacing){
        for(let k=0;k<count;k++){
            const px=x+k*spacing, mat=colours[(k+count)%4];
            street(px,.43,z,1.26,.56,.75,ledge);
            street(px,.71,z,1.32,.09,.94,amber);
            for(const side of [-1,1]){
                street(px+side*.55,1.01,z,.06,.81,.07,ink);
                add(new T.BoxGeometry(1.41,.086,.68).rotateX(side*.46),mat,px,1.43,z+side*.288);
            }
            for(let u=0;u<4;u++){
                const vx=px-.44+u*.29;
                if(k%2){
                    disk(vx,.85,z+.23,.081,.18,colours[(u+1)%4],.097);
                    disk(vx,.945,z+.23,.1,.022,pearl);
                }else{
                    street(vx,.784,z+.23,.25,.035,.24,pearl);
                    for(let q=-1;q<=1;q++)add(new T.SphereGeometry(.058,6,4),[amber,rose,foliage[1],gold][u],vx+.06*q,.85,z+.23+.045*cos(q*3));
                }
            }
            pedestrian(px+.15,.595,z-.14,k+3);
            pedestrian(px-.22,.155,z+.84,k+2);
            if(k%2===0)pedestrian(px+.39,.155,z+.88,k+1);
            light(new V(px,1.22,z+.16),0xffb547,1.6);
        }
        const length=(count-1)*spacing+.92;
        const wire=t=>new V(x-.46+t*length,2.27-.42*sin(PI*t),z+.53);
        for(const t of [0,1]){
            const end=wire(t);disk(end.x,1.21,end.z,.042,2.15,ink);
        }
        tube(sample(17,(_,i)=>wire(i/16)),.02,ink,false,16);
        for(let k=1;k<2*count;k++){
            const p=wire(k/(2*count));disk(p.x,p.y-.1,p.z,.101,.19,k%2?rose:amber);
            light(p,k%2?0xff315d:0xffb344,1.22);
        }
    }
    pasar(-13.36,10.36,4,1.57);
    pasar(-2.29,23.27,4,1.68);
    pasar(8.99,12.11,3,1.6);
    for(let j=0;j<12;j++)pedestrian(-4.84+j*.91+.12*sin(j*13),.16,13.81+.23*cos(7*j),j);
    // Lettering and hibiscus marks face the streets on two sides of the block.
    function sign(x,y,z,w,h,angle,text,accent,background){
        const c=document.createElement('canvas');c.width=768;c.height=240;
        const ctx=c.getContext('2d');
        ctx.fillStyle=background;ctx.fillRect(0,0,768,240);
        ctx.strokeStyle=accent;ctx.lineWidth=9;ctx.strokeRect(8,8,752,224);
        ctx.save();ctx.translate(119,120);
        for(let i=0;i<5;i++){
            ctx.rotate(tau/5);ctx.fillStyle=accent;
            ctx.beginPath();ctx.ellipse(0,-42,26,43,.15,0,tau);ctx.fill();
        }
        ctx.fillStyle='#ffdd82';ctx.beginPath();ctx.arc(0,0,17,0,tau);ctx.fill();ctx.restore();
        ctx.font='bold 122px Arial';ctx.textAlign='center';ctx.fillStyle='#fff5cf';
        ctx.fillText(text,476,163,508);
        const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(c)}));
        panel.position.set(x,y,z);panel.rotation.y=angle;city.add(panel);
        add(new T.BoxGeometry(w+.1,h+.1,.14).rotateY(angle),ink,x-.081*sin(angle),y,z-.081*cos(angle));
        for(const u of [-.41,.41]){
            const px=x+w*u*cos(angle),pz=z-w*u*sin(angle);
            disk(px,y-h*.36,pz-.12,.052,h*.98,ink);
            light(new V(px,y+h*.51,pz),0xff9852,.96);
        }
    }
    sign(-16.39,4.35,11.12,3.83,1.1,0,'SENJA','#ff526c','#471930');
    sign(14.21,4.79,11.38,4.15,1.24,0,'2050','#51e7ff','#05324e');
    sign(1,4.14,-5.42,4.36,1.29,0,'LESTARI','#ffb05d','#183253');
    sign(-12.31,5.28,24.5,3.04,.96,PI,'PASAR','#ff645a','#411543');
    sign(2.49,5.65,24.6,3.59,1.06,PI,'MALAYSIA','#6deac9','#073539');
    sign(26.76,4.62,7.53,3.89,1.15,0,'KOPI','#ffad42','#512132');
    // A single GPU point layer gives each lamp a soft, depth-tested halo.
    const sparks=new T.BufferGeometry();
    sparks.setAttribute('position',new T.Float32BufferAttribute(halos,3));
    sparks.setAttribute('tint',new T.Float32BufferAttribute(tints,3));
    sparks.setAttribute('radius',new T.Float32BufferAttribute(sizes,1));
    const brightness={value:getActiveSkyPreset().emissiveBoost};
    lights.push({set emissiveIntensity(v){brightness.value=v;}});
    const haloMat=new T.ShaderMaterial({
        blending:T.AdditiveBlending,transparent:true,depthWrite:false,uniforms:{brightness},
        vertexShader:`attribute vec3 tint; attribute float radius;
            varying vec3 v; void main(){
                vec4 p=modelViewMatrix*vec4(position,1.);v=tint;
                gl_Position=projectionMatrix*p;gl_PointSize=clamp(radius*760./max(1.,-p.z),3.,92.);
            }`,
        fragmentShader:`uniform float brightness; varying vec3 v;
            void main(){float d=length(gl_PointCoord-.5)*2.;
                float a=(exp(-6.*d*d)*.54+exp(-75.*d*d)*.85)*(1.-smoothstep(.76,1.,d));
                gl_FragColor=vec4(v,a*.55*smoothstep(.09,.9,brightness));}`
    });
    city.add(new T.Points(sparks,haloMat));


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
    const scarlet=finish(0xe32236,0x6b0c10);
    const flyers=sample(3,(_,i)=>{
        const car=new T.Group(), paint=[scarlet,pearl,blue,scarlet,pearl][i];
        pod(car,paint,0,0,0,1.68,.36,.77);
        pod(car,ink,0,-.16,0,1.51,.26,.68);
        pod(car,iceBlue,-1.53,-.01,0,.2,.072,.52);
        pod(car,ink,-.12,.26,0,1.06,.52,.69);
        pod(car,glass[0],-.13,.34,0,.94,.46,.65);
        pod(car,paint,-.22,.72,0,.65,.1,.48);
        pod(car,ink,-.24,.45,0,.062,.36,.65);
        for(const s of [-1,1]){
            pod(car,gold,1.44,.055,.30*s,.19,.09,.14);
            for(const x of [-.94,.94]){
                const ring=new T.Mesh(new T.TorusGeometry(.36,.083,6,18),ink);
                ring.rotation.x=PI/2+s*.35; ring.position.set(x,-.19,s*.84); car.add(ring);
                pod(car,iceBlue,x,-.22,s*.84,.31,.045,.31).rotation.x=s*.35;
            }
        }
        car.scale.setScalar(i===0?.77:.58); city.add(car); return car;
    });
    function traffic(seconds,flightSeconds=seconds){
        train.forEach((car,i)=>{
            const u=(seconds*5.5-i*3.04+10)/length;
            car.position.copy(rail(u,0,1));
            const dir=route.getTangentAt((1+u%1)%1);
            car.rotation.y=-Math.atan2(dir.z,dir.x);
        });
        flyers.forEach((car,i)=>{
            const u=(flightSeconds*(3.3+.22*i)/length+i*.21+.08)%1;
            const dir=route.getTangentAt(u), a=u*tau;
            car.position.copy(rail(u,.5*sin(a),5.45+i*2.04+.45*sin(3*a)));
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
                // Distinct tints share a common sky reflection and mullion scale.
                if(kind>2.5){base=vec3(.14,.28,.41); light=vec3(.91,.96,1.);}
                if(kind>3.5){base=vec3(.02,.23,.28); light=vec3(.16,.86,.71);}
                if(kind>4.5){base=vec3(.014,.17,.46); light=vec3(.17,.82,.99);}
                if(kind>5.5){base=vec3(.09,.12,.29); light=vec3(.44,.57,.94);}
                if(kind>6.5){base=vec3(.09,.08,.37); light=vec3(.25,.55,.97);}
                if(kind>7.5){base=vec3(.21,.085,.23); light=vec3(.73,.43,.59);}
                float fresnel=pow(1.-clamp(abs(dot(N,normalize(eye))),0.,1.),3.);
                vec3 col=mix(base,light,.13+.66*sky+.12*cos(R.x*6.+R.z*4.));
                col+=vec3(.12,.13,.13)*fresnel;
                col+=vec3(.10,.12,.13)*pow(abs(sin(R.x*3.1+R.z*2.+bay.y*.006)),10.);
                vec2 cell=floor(bay), f=fract(bay), aa=min(fwidth(bay),vec2(.44));
                col*=.94+.06*hash(vec2(cell.x,0.));
                vec2 edge=min(f,1.-f);
                vec2 borders=smoothstep(vec2(.021,.04)-.5*aa,vec2(.046,.084)+.5*aa,edge);
                float panel=borders.x*borders.y;
                float lit=step(.846+.078*sin(cell.y*.7+kind),hash(vec2(floor(cell.x/2.),cell.y+kind)));
                col*=1.-(kind>2.5?.54:.67)*shade;
                float curtain=.5+.5*sin(R.x*5.+R.z*4.+bay.y*.038);
                col+=vec3(.04,.085,.12)*curtain*curtain;
                if(kind>2.5 && kind<3.5)col+=vec3(.22,.21,.18)*(1.-.79*shade)*(1.-smoothstep(.08,.34,f.y));
                col+=lit*shade*mix(vec3(.33,.72,.94),vec3(1.,.68,.31),step(.48,hash(cell)))*.62*panel;
                col*=.79+.21*borders.x;
                col=mix(col,kind<.5?vec3(.72,.78,.81)*(1.-.72*shade):col*.67,.68*(1.-borders.y));
                gl_FragColor=vec4(col,1.);
            }`
    });
    return glass;
}
function skylineLab(parent,windows,design,span=0){
    const T=THREE,V=T.Vector3,{PI,cos,sin,pow}=Math,tau=2*PI;
    const root=new T.Group();
    root.name={klcc:'Petronas Twin Towers',trx:'The Exchange 106',merdeka:'Merdeka Sails'}[design];
    parent.add(root);
    const glass=skylineGlass(windows,design==='klcc'?3:design==='trx'?4:5);
    const second=skylineGlass(windows,design==='trx'?6:design==='merdeka'?7:5);
    function finish(color,emissive=0,metalness=.16){
        const m=new T.MeshStandardMaterial({color,emissive,metalness,roughness:.34,side:T.DoubleSide,emissiveIntensity:.63*getActiveSkyPreset().emissiveBoost});
        if(emissive)windows.push(m);
        return m;
    }
    const metal=finish(0xc3d7e5,0x182e45,.31),pearl=finish(0xf6f4e6,0x234562);
    const glow=finish(0x95eeff,0x48daff),warm=finish(0xf0bc6b,0xffb43b);
    const pine=finish(0x168563,0x03331e),lime=finish(0x82be4b,0x173514),ink=finish(0x152f52);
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
    // Model the three proposals in their own local frames. The tip positions
    // are shared with the survey, chapter cameras and blinking lights.
    const radial=(a,y,x,z,r,d=r)=>new V(x+r*cos(a),y,z+d*sin(a));
    const flat=(y,rx,rz,x,z,m)=>put(new T.CylinderGeometry(1,1,.11,40).scale(rx,1,rz),m).position.set(x,y,z);
    const shaft=(x,z,y,top,r1,r2,m)=>put(new T.CylinderGeometry(r2,r1,top-y,16),m).position.set(x,(top+y)/2,z);
    function grove(point,num,size){
        for(let k=0;k<num;k++){
            const a=k*tau/num,h=size*(1+.32*cos(7*a+k*.8));
            const bush=put(new T.SphereGeometry(h,5,4),k%3?pine:lime);
            bush.position.copy(point(a)).y+=h*.69;
            bush.scale.y=.84+.42*sin(k*2);
        }
    }
    if(design==='klcc'){
        // Twin folded silver kites. The thin leading edges open out at the
        // shoulder and the two nested chevrons point toward the shared deck.
        for(const s of [-1,1]){
            const cx=s*span/2;
            const profile=(a,t,e=0)=>{
                const y=21.48*t, ang=a+s*(.13+.21*sin(PI*t));
                const r=(1.71-.33*sin(t*PI)+.14*sin(t*PI*3)-.29*t+e)/
                    pow(pow(Math.abs(cos(a)),5)+pow(Math.abs(sin(a)),5),.2);
                return radial(ang,y,cx+s*.38*sin(PI*t),0,r,r*.88);
            };
            skin((u,t)=>profile(tau*u,t),64,56,glass,40,75);
            for(let k=0;k<4;k++){
                const a=(k+.5)*PI/2;
                const fin=(u,t)=>profile(a+(u-.5)*(.18+.22*sin(t*PI)),t,.07+.15*sin(u*PI));
                skin(fin,4,40,metal);
                line(t=>fin(.48,t),.042,glow);
            }
            // A narrow band of gardens at the transfer floors.
            for(const t of [.31,.70,.977]){
                skin((u,v)=>profile(u*tau,t+.011*v,.12),64,2,metal);
                line(u=>profile(u*tau,t,.14),.035,glow,64);
                if(t<.9)grove(a=>profile(a,t+.011,.1),32,.13);
            }
            for(let k=0;k<8;k++){
                const start=profile(tau*k/8,1),end=profile(tau*(k+1)/8,1);
                const p=(u,t)=>start.clone().lerp(end,u).lerp(new V(cx,24.02,0),t);
                skin(p,1,1,k%2?metal:pearl);
                line(t=>p(0,t),.041,k%2?ink:glow,3);
            }
            flat(21.48,1.46,1.36,cx,0,metal);
            shaft(cx,0,23.88,25.05,.095,.022,metal);
        }
        // Two inhabited links, one an arched garden, the other a slim sky lobby.
        for(const [y,b,h] of [[10.3,.36,.55],[15.25,-.18,.32]]){
            const link=(u,t)=>new V(span*(u-.5),y+b*sin(PI*u)+h*cos(tau*t),.68*sin(tau*t));
            skin(link,20,20,second,26,6);
            for(const t of [.2,.8,.31,.69])line(u=>link(u,t),.058,t<.3?glow:metal,20);
            if(y<12){
                for(const s of [-1,1])line(u=>new V(span*(u-.5),y-.18-1.93*pow(2*u-1,2),s*.55),.102,metal);
                for(let j=-8;j<=8;j++){
                    const tree=put(new T.SphereGeometry(.14,6,4),j%3?pine:lime);
                    tree.position.set(j*.21,y+b*cos(j*.12)+.6,0);
                }
            }
        }
    }else if(design==='trx'){
        // Revolving terraces separated by open planting floors and a turquoise core.
        skin((u,t)=>radial(u*tau,20.82*t,0,0,1.15),48,2,second,26,68);
        for(let j=0;j<5;j++){
            const y0=1.22+j*3.84, turn=.43*j-.52, radius=[2.38,2.15,2.43,2.22,1.98][j];
            const point=(a,t,e=0)=>{
                const theta=a+turn+.18*t, r=(radius+e+.22*t)/
                    pow(pow(Math.abs(cos(a)),4)+pow(Math.abs(sin(a)),4),.25);
                return radial(theta,y0+t*3.14+.18*sin(a+turn),.31*cos(turn*3),.26*sin(turn*3),r,r*.84);
            };
            skin((u,t)=>point(u*tau,t),80,12,j%2?second:glass,52,11);
            for(const t of [0,1]){
                skin((u,v)=>point(u*tau,t,.16).lerp(new V(0,y0+t*3.14,0),v),80,2,metal);
                line(u=>point(u*tau,t,.13),.094,metal,80);
                line(u=>point(u*tau,t,.216),.042,t?warm:glow,80);
            }
            grove(a=>point(a,1,-.14),44,.205);
            for(let k=0;k<4;k++)line(t=>point((k+.5)*PI/2,t,.03),.047,metal,10);
        }
        // Fan-shaped sun shades surround a recessed circular viewing terrace.
        flat(20.47,2.01,2.01,0,0,metal);
        for(let i=0;i<12;i++){
            const shade=(u,t)=>radial(tau*(i+.96*u)/12+.2*t,20.43+1.32*t+.32*sin(PI*u)*t,0,0,2.02-1.76*t);
            skin(shade,6,5,i%3?pearl:second,6,4);
            line(t=>shade(.01,t),.031,warm,10);
        }
        shaft(0,0,21.4,22.08,.27,.04,metal);
    }else{
        // Two curved sails split around an opening high in the skyline.
        // Both envelopes have continuous glazing and their own sharp swept tip.
        for(const s of [-1,1]){
            const max=s===1?33.25:28.85;
            const sail=(a,t,e=0)=>{
                const y=t*max, q=y/33.25;
                const cut=Math.max(0,Math.min(1,(q-.43)/.47));
                const arch=pow(sin(cut*PI),2), bend=.44*sin(2.18*PI*q-.6);
                const x=bend+s*(.85+1.01*arch)+.38*q*q;
                const r=(1.44-.41*q+.17*cos(3*PI*q)+e)*(1-.986*pow(t,8));
                const z=.34*s*cos(PI*q*1.8);
                const a2=a+.23*s*sin(PI*t);
                return radial(a2,y,x,z,r,r*1.38);
            };
            skin((u,t)=>sail(u*tau,t),52,76,s===1?glass:second,34,Math.round(max*3.3));
            for(let k=0;k<3;k++){
                const ribbon=(u,t)=>{
                    const angle=k*tau/3+s*(.95*sin(t*tau-.4)+.82*t)+(u-.5)*(.18+.32*sin(t*PI));
                    return sail(angle,t,.085+.07*sin(PI*u));
                };
                skin(ribbon,4,76,k===2?metal:pearl);
                line(t=>ribbon(.5,t),.049,glow,72);
            }
            for(const t of [.298,.548,.796]){
                line(u=>sail(u*tau,t,.1),.065,metal,60);
                line(u=>sail(u*tau,t+.003,.12),.031,glow,60);
            }
            const apex=sail(0,1);
            if(s===1){
                const needle=t=>new V(apex.x+(.78-apex.x)*sin(PI*t/2),33.18+t*4.67,apex.z*(1-t)-.34*t);
                skin((u,t)=>needle(t).add(radial(u*tau,0,0,0,.23*(1-t)+.02)),16,18,metal);
                line(t=>needle(t).add(new V(0,0,.21*(1-t))),.032,glow);
            }else shaft(apex.x,apex.z,28.7,29.58,.093,.019,warm);
        }
        for(const y of [14.4,23.55]){
            flat(y,2.84,1.46,.23,0,metal);
            line(u=>radial(u*tau,y+.04,.23,0,2.86,1.47),.046,warm,64);
            grove(a=>radial(a,y+.01,.23,0,2.52,1.16),37,.21);
            skin((u,t)=>radial(u*tau,y-.45+t*.43,.23,0,2.55,1.22),64,2,second,36,2);
        }
    }
    batch();
}

// Install the chapter lighting after the page has defined its scene presets,
// before the load handler creates the renderer. The local MYT clock stays live.
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', function installChapterLight() {
    const { MORNING, DAY, GOLDEN, DUSK, NIGHT } = SKY_PRESETS;
    const afternoon = { ...DAY, top:'#477cad', upper:'#9ac6db', mid:'#f6c89d',
        bot:'#ffe5ad', fog:'#e6d8cc', sunColor:0xffe2b3, sunIntensity:1.09, emissiveBoost:.19 };
    const amber = { ...GOLDEN, top:'#65568d', upper:'#bd7294', mid:'#fe956b',
        bot:'#ffd99b', fog:'#e8af98', sunColor:0xffb76d, sunIntensity:1.06, emissiveBoost:.5 };
    const twilight = { ...DUSK, top:'#101937', upper:'#333c72', mid:'#835b87',
        bot:'#e49186', fog:'#4a456d', sunColor:0xec9ba4, sunIntensity:.68,
        hemiSky:0x9298d5, hemiGround:0x253351, emissiveBoost:.86 };
    const sunset = { ...GOLDEN, name:'SUNSET', top:'#583e82', upper:'#d96879',
        mid:'#ff9852', bot:'#ffdd93', fog:'#eba784', sunColor:0xffab55,
        sunIntensity:1.22, hemiSky:0xffd3a2, hemiGround:0x6b4652, emissiveBoost:.58, dot:'#ff883c' };
    const stages = new Map([
        ['meShowcaseStage', MORNING], ['glanceShowcaseStage', DAY],
        ['workShowcaseStage', DAY], ['experienceShowcaseStage', afternoon],
        ['skillsShowcaseStage', GOLDEN], ['credentialsShowcaseStage', amber],
        ['educationShowcaseStage', DUSK], ['activityShowcaseStage', twilight],
        ['notesShowcaseStage', NIGHT], ['contactShowcaseStage', NIGHT],
        ['cityFinaleStage', sunset]
    ]);

    let chapter = -1;
    const previousSelector = getActiveSkyPreset;
    getActiveSkyPreset = function chapterSky() {
        if (document.body.classList.contains('clean-view')) return previousSelector();
        if (isPortalIntroActive) {
            chapter = -1;
            return MORNING;
        }
        if (chapter !== activeChapterIdx) {
            chapter = activeChapterIdx;
            currentSkyModeIdx = 0;
        }
        const mode = SKY_MODE_ORDER[currentSkyModeIdx];
        return mode === 'AUTO' ? stages.get(STAGE_IDS[chapter]) || DAY : SKY_PRESETS[mode];
    };
    const button = document.getElementById('skyCycleBtn');
    button.title = 'Preview a sky until the next chapter';
    cycleSkyMode = function previewChapterSky() {
        const visible = getActiveSkyPreset().name;
        do {
            currentSkyModeIdx = (currentSkyModeIdx+1) % SKY_MODE_ORDER.length;
        } while (getActiveSkyPreset().name === visible);
        applyCurrentSky(true);
        syncActiveChapterUI();
    };

    // Share the golden-hour low sun and its warm reflections on both renderers.
    const panorama = coastalPanorama;
    coastalPanorama = function chapterPanorama(sky, wrap) {
        if (sky !== sunset) return panorama(sky,wrap);
        const canvas = panorama({...sunset,name:GOLDEN.name},wrap);
        // The flight starts facing slightly west. Centre the sun on the opening view.
        if (!threeCtx && wrap) {
            const ctx=canvas.getContext('2d'), copy=document.createElement('canvas');
            copy.width=canvas.width;
            copy.height=canvas.height;
            copy.getContext('2d').drawImage(canvas,0,0);
            const offset=Math.round(canvas.width*.067);
            // The software projection stretches the panorama vertically. Lower the
            // sun toward the ridge so it stays in frame as the camera pitches down.
            const horizon = Math.round(canvas.height*.48);
            const air = Math.round(horizon*.54);
            for (const x of [-offset,canvas.width-offset]) {
                ctx.drawImage(copy,x,0);
                ctx.drawImage(copy,0,0,canvas.width,horizon, x,horizon-air,canvas.width,air);
                ctx.fillStyle = sky.top;
                ctx.fillRect(x,0,canvas.width,horizon-air);
            }
        }
        return canvas;
    };

    // Keep the ridges and sky untouched. Cache only the sea and repaint moving
    // wave fronts beneath the projected buildings, using the existing flight clock.
    function seaPainter(canvas, sky, flight) {
        const ctx = canvas.getContext('2d'), w = canvas.width;
        const horizon = Math.round(canvas.height*(flight ? .48 : .44));
        const h = canvas.height-horizon;
        const base = document.createElement('canvas');
        base.width=w;
        base.height=h;
        base.getContext('2d').drawImage(canvas,0,-horizon);
        const night=sky.name==='NIGHT';
        const warm=['SUNSET','GOLDEN HOUR','DAWN','DUSK'].includes(sky.name);
        const sunX=w*(flight ? sky===sunset ? .486 : .553 : .748);
        const shade=warm?'#532f59':night?'#020c35':'#073b6b';
        const light=warm?'#ffe2b7':night?'#a6d6ff':'#bdf8ff';
        let seed=4321;
        const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
        const waves=[];
        for(let i=0;i<w*.078;i++){
            const x=random()*w;
            if(!flight && x>w*.3 && x<w*.82) continue;
            waves.push({x,depth:random(),span:22+random()*36,phase:random()*6.28,
                speed:.011+.003*random(),bend:random()-.5});
        }
        let last=-1;
        return function paint(t) {
            const tick=Math.floor(t*24);
            if(tick===last) return;
            last=tick;
            ctx.save();
            ctx.translate(0,horizon);
            ctx.drawImage(base,0,0);
            ctx.lineCap='round';
            for(const wave of waves){
                const {x,depth,span,phase,speed,bend}=wave;
                const d=(depth+t*speed)%1;
                const angle=phase+t*.46;
                const amp=.48+d*1.36;
                const y=2+d*d*(h-8);
                const size=span*(.55+1.15*d);
                const cx=x+size*.19*Math.sin(angle*.65);
                const glint=Math.max(0,1-Math.abs(cx-sunX)/(48+170*d*d));
                const fade=Math.min(1,d*11,(1-d)*9);
                const strength=fade*(.64+.36*Math.cos(angle));
                const lift=amp*(.82+.39*Math.sin(angle));
                const end=amp*bend*2;
                // A shaded trough and a narrowing, broken crest. Draw through
                // the wrap seam when the camera turns away from the sun.
                for(let i=cx+size>w?-1:0;i<=(cx-size<0?1:0);i++){
                    const a=cx+i*w;
                    ctx.globalAlpha=.11*strength;
                    ctx.fillStyle=shade;
                    ctx.beginPath();
                    ctx.moveTo(a-size,y);
                    ctx.quadraticCurveTo(a,y-lift*2,a+size,y+end);
                    ctx.quadraticCurveTo(a,y+lift*2,a-size,y);
                    ctx.fill();
                    ctx.fillStyle=glint>.2 ? night?'#effbff':'#fff9db' : light;
                    ctx.globalAlpha=(.25+.38*glint)*strength;
                    ctx.beginPath();
                    ctx.moveTo(a-size,y);
                    ctx.quadraticCurveTo(a,y-lift*2.7,a+size,y+end);
                    ctx.quadraticCurveTo(a,y-lift*.86,a-size,y);
                    ctx.fill();
                }
            }
            ctx.restore();
        };
    }
    const drawCoast = coastalPanorama;
    let flightWater, stillWater;
    coastalPanorama = function waterView(sky, wrap) {
        const canvas=drawCoast(sky,wrap);
        // Cover the old rectangular highlights completely with a clean water gradient.
        // Keep the sun's reflection narrow and fade it gently towards the viewer.
        const ctx=canvas.getContext('2d'), w=canvas.width;
        const y=Math.round(canvas.height*(wrap ? .48 : .44)), h=canvas.height-y;
        const night=sky.name==='NIGHT', warm=['SUNSET','GOLDEN HOUR','DAWN','DUSK'].includes(sky.name);
        const sunX=w*(wrap ? sky===sunset && !threeCtx ? .486 : .553 : .748);
        const colors=night ? ['#475887','#243e6a','#10325a','#092947'] :
            warm ? ['#f8b68e','#867e9e','#176fa2','#0877b0'] : ['#b4dfea','#559ebe','#176fa2','#0877b0'];
        const sea=ctx.createLinearGradient(0,y,0,y+h);
        colors.forEach((color,i)=>sea.addColorStop([0,.21,.62,1][i],color));
        ctx.save();
        ctx.globalAlpha=1;
        ctx.fillStyle=sea;
        ctx.fillRect(0,y,w,h);
        ctx.translate(sunX,y);
        ctx.scale(.18,1);
        const shine=ctx.createRadialGradient(0,0,0,0,0,h*.89);
        shine.addColorStop(0,night?'#bcdfff91':'#fff8cba6');
        shine.addColorStop(1,night?'#bcdfff00':'#fff8cb00');
        ctx.fillStyle=shine;
        ctx.fillRect(-h,0,2*h,h);
        ctx.restore();
        if (!threeCtx) {
            if (wrap) flightWater=seaPainter(canvas,sky,true);
            else stillWater=canvas;
        }
        return canvas;
    };
    const createFlight=buildFlightScene;
    buildFlightScene = function movingSea(sky) {
        const scene=createFlight(sky);
        const water=flightWater, render=scene.render;
        flightWater=null;
        scene.render=pose=>{
            water?.(flightSeconds);
            render(pose);
        };
        return scene;
    };

    // Only the outer water is visible in the non-WebGL chapter artwork.
    // Recompose these two strips behind the original transparent city cutout.
    let coastTimer;
    function animateCoast(sky) {
        clearTimeout(coastTimer);
        const light=sky.name==='NIGHT'?'night':['DAWN','GOLDEN HOUR','DUSK'].includes(sky.name)?'dusk':'day';
        coastalImages.get(light)?.then(layer=>{
            if(stillSky!==sky || threeCtx) return;
            const canvas=stillWater, paint=seaPainter(canvas,sky,false);
            stillWater=null;
            const ctx=coastalStill.getContext('2d');
            const w=canvas.width,h=canvas.height;
            function tick(){
                if(stillSky!==sky || threeCtx) return;
                const hidden=document.hidden || inFlight() || isPortalIntroActive ||
                    document.body.classList.contains('contact-showcase-view') ||
                    document.body.classList.contains('clean-view');
                if(!hidden){
                    paint(reduceFlight.matches ? 0 : performance.now()/1000);
                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(0,h*.44,w*.27,h*.56);
                    ctx.rect(w*.85,h*.44,w*.15,h*.56);
                    ctx.clip();
                    ctx.drawImage(canvas,0,0);
                    ctx.drawImage(layer,0,0,w,h);
                    ctx.restore();
                }
                coastTimer=setTimeout(tick,hidden || reduceFlight.matches ? 500 : 83);
            }
            tick();
        }).catch(()=>{ /* The original fallback handles missing artwork. */ });
    }

    // Crossfade the still renderer only after the new city artwork has decoded.
    const drawStill = paintFallback;
    let fadeLayer;
    paintFallback = function fadeStill(sky) {
        if (stillSky === sky) return;
        const fade = stillSky && !reduceFlight.matches && !document.hidden &&
            !document.body.classList.contains('portal-intro-active');
        fadeLayer?.remove();
        fadeLayer = null;
        drawStill(sky);
        animateCoast(sky);
        if (!fade) return;
        const layer = document.createElement('canvas');
        layer.width = coastalStill.width;
        layer.height = coastalStill.height;
        layer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none';
        layer.getContext('2d').drawImage(coastalStill,0,0);
        const light = sky.name === 'NIGHT' ? 'night' :
            ['DAWN','DUSK','GOLDEN HOUR'].includes(sky.name) ? 'dusk' : 'day';
        fadeLayer = layer;
        coastalImages.get(light)?.then(() => {
            if (layer !== fadeLayer || sky !== stillSky || inFlight()) return;
            coastalStill.after(layer);
            const animation = layer.animate([{opacity:1},{opacity:0}],{duration:540,easing:'ease-in-out'});
            animation.onfinish = animation.oncancel = () => {
                layer.remove();
                if (fadeLayer === layer) fadeLayer = null;
            };
        }).catch(()=>layer.remove());
    };

    // Blend two reusable sky textures on the GPU. No per-frame panorama rebuilds.
    let fadeId = 0, blend, prior, windowLight, shader;
    const applySky = applyCurrentSky;
    applyCurrentSky = function lightChapter(showNotification) {
        if (!threeCtx) return applySky(showNotification);
        const { scene, skyUniforms, lighting, sunLight, hemiLight, windowMaterials, cloudMaterials } = threeCtx;
        if (!shader) {
            shader = scene.children.find(o=>o.material?.uniforms === skyUniforms)?.material;
            if (shader) {
                skyUniforms.waveTime = seaClock;
                shader.fragmentShader = oceanFragment;
                shader.needsUpdate = true;
            }
        }
        const next = getActiveSkyPreset();
        if (lighting === next && !showNotification) return;
        if (lighting === next) { showToast('CITY SKY: '+next.name); return; }
        cancelAnimationFrame(fadeId);
        const shouldFade = lighting && !reduceFlight.matches && !isPortalIntroActive &&
            !document.body.classList.contains('clean-view') && !document.hidden;
        if (shouldFade && !blend) {
            const sample = 'texture2D(coast,vec2(u,h)).rgb';
            if (shader?.fragmentShader.includes(sample)) {
                blend = skyUniforms.skyBlend = {value:1};
                prior = skyUniforms.previousCoast = {value:new THREE.CanvasTexture()};
                prior.value.wrapS = THREE.RepeatWrapping;
                shader.fragmentShader = 'uniform sampler2D previousCoast; uniform float skyBlend;\n' +
                    shader.fragmentShader.replace(sample,
                        'mix(texture2D(previousCoast,vec2(u,h)).rgb,'+sample+',skyBlend)');
                shader.needsUpdate = true;
            }
        }
        if (blend) blend.value = 1;
        if (shouldFade && blend) {
            const map = skyUniforms.coast;
            [prior.value,map.value] = [map.value,prior.value];
        }
        const lights = [scene.fog.color, sunLight.color, hemiLight.color, hemiLight.groundColor];
        const start = lights.map(color=>color.clone());
        const intensity = sunLight.intensity, shade = threeCtx.shade || 0;
        const fromLight = windowLight ?? next.emissiveBoost;
        applySky(showNotification);
        if (next === sunset) cloudMaterials.forEach(material=>material.color.setHex(0xffbd92));
        if (next === sunset || next === twilight) threeCtx.shade = next === sunset ? .24 : .74;
        windowLight = next.emissiveBoost;
        if (!shouldFade || !blend) return;
        const end = lights.map(color=>color.clone());
        const endShade = threeCtx.shade;
        const started = performance.now();
        function update(now) {
            const k = smoothUnit((now-started)/600);
            blend.value = k;
            lights.forEach((color,i)=>color.copy(start[i]).lerp(end[i],k));
            sunLight.intensity = intensity + (next.sunIntensity-intensity)*k;
            threeCtx.shade = shade+(endShade-shade)*k;
            // Some window entries only have a setter that drives a shader uniform.
            windowLight = fromLight + (next.emissiveBoost-fromLight)*k;
            windowMaterials.forEach(material=>{
                material.emissiveIntensity=material.isMaterial ? .63*windowLight : windowLight;
            });
            if (k<1) fadeId = requestAnimationFrame(update);
        }
        update(started);
    };
}, {once:true});
