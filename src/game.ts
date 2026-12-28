import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
const mat=(color:number,metalness=0,roughness=.8)=>new T.MeshStandardMaterial({color,metalness,roughness});
const dark=mat(0x08090c,.3,.4),chrome=mat(0xc8ccd4,1,.2),glass=mat(0x0b1624,.9,.05),red=new T.MeshBasicMaterial({color:0xff2030});
function mesh(g:T.BufferGeometry,m:T.Material,p:T.Object3D,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o}
// side profile (length, height) extruded across the width, bevelled
function shell(pts:number[][],w:number){const s=new T.Shape();s.moveTo(pts[0][0],pts[0][1]);s.splineThru(pts.slice(1).map(p=>new T.Vector2(p[0],p[1])));const g=new T.ExtrudeGeometry(s,{depth:w-.24,bevelSize:.1,bevelThickness:.12,bevelSegments:3});g.translate(0,0,-(w-.24)/2);g.rotateY(Math.PI/2);return g}
const sports=shell([[-2.2,.35],[-2.2,.95],[-1.6,1],[-.6,.95],[.6,.85],[1.6,.7],[2.25,.45],[2.1,.3],[-2.2,.35]],2);
const cabin=shell([[-1.3,.9],[-.8,1.35],[-.2,1.42],[.4,1.3],[1,.88],[-1.3,.9]],1.55);
const truck=shell([[-2.6,.5],[-2.6,2.4],[0,2.45],[1.4,2.3],[2.4,1.4],[2.5,.5],[-2.6,.5]],2.2);
const tyre=new T.CylinderGeometry(.44,.44,.38,24).rotateZ(Math.PI/2),rim=new T.BoxGeometry(.41,.56,.09),lamp=new T.BoxGeometry(.55,.09,.06);
function car(color:number,big=false){
  const g=new T.Group(),body=new T.Group(),wheels:T.Object3D[]=[];g.add(body);
  const paint=mat(color,.75,.22);mesh(big?truck:sports,paint,body);
  if(!big){mesh(cabin,glass,body);mesh(new T.BoxGeometry(2,.07,.4),dark,body,0,1.17,1.95)}
  for(const x of[-.65,.65])mesh(lamp,red,body,x,.82,big?2.73:2.33);
  for(const x of[-1,1])for(const z of[-1.45,1.45]){const w=new T.Group();w.position.set(x,.44,z);mesh(tyre,dark,w);for(let i=0;i<3;i++)mesh(rim,chrome,w).rotation.x=i*Math.PI/3;g.add(w);wheels.push(w)}
  return{g,body,wheels};
}
export type Stats={speed:number,dist:number,coins:number,near:boolean};
export type Mode='free'|'coin';
export function createGame(el:HTMLElement,onFrame:(s:Stats,dt:number)=>void,onCrash:(s:Stats)=>void,sfx:(near:boolean)=>void,onCoin:(n:number)=>void){
  const small=innerWidth<900,r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  r.setPixelRatio(Math.min(devicePixelRatio,small?1.3:1.75));r.shadowMap.enabled=true;r.toneMapping=T.ACESFilmicToneMapping;el.appendChild(r.domElement);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.1,600);
  const sky=document.createElement('canvas');sky.width=2;sky.height=256;const c=sky.getContext('2d')!,gr=c.createLinearGradient(0,0,0,256);
  [[0,'#111c4a'],[.3,'#6b4a86'],[.46,'#ff9a62'],[.52,'#c9788a']].forEach(([a,b])=>gr.addColorStop(a as number,b as string));c.fillStyle=gr;c.fillRect(0,0,2,256);
  const bg=new T.CanvasTexture(sky);bg.colorSpace=T.SRGBColorSpace;scene.background=bg;scene.fog=new T.Fog(0xc9788a,70,330);
  scene.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture;scene.environmentIntensity=.5;
  scene.add(new T.HemisphereLight(0xa9b8ff,0x35251f,1));
  const sun=new T.DirectionalLight(0xffb27a,2.6);sun.position.set(-20,22,8);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1024:2048);Object.assign(sun.shadow.camera,{left:-25,right:25,top:30,bottom:-30});scene.add(sun);
  const rc=document.createElement('canvas');rc.width=rc.height=512;const k=rc.getContext('2d')!;k.fillStyle='#2b2c33';k.fillRect(0,0,512,512);
  for(let i=0;i<7000;i++){k.fillStyle=Math.random()<.5?'#34353d':'#24252b';k.fillRect(Math.random()*512,Math.random()*512,2,3)}
  k.fillStyle='#ffc44d';k.fillRect(10,0,7,512);k.fillRect(495,0,7,512);k.fillStyle='#e8e8ee';for(const x of[134,253,372])k.fillRect(x,0,6,256);
  const road=new T.CanvasTexture(rc);road.colorSpace=T.SRGBColorSpace;road.wrapT=T.RepeatWrapping;road.repeat.y=50;road.anisotropy=8;
  const plane=(w:number,m:T.Material,y:number)=>{const p=mesh(new T.PlaneGeometry(w,600),m,scene,0,y,-250);p.rotation.x=-Math.PI/2;p.receiveShadow=true;p.castShadow=false};
  plane(17,new T.MeshStandardMaterial({map:road,roughness:.55,metalness:.15}),0);plane(500,mat(0x1d3326),-.05);
  for(const x of[-9,9])mesh(new T.BoxGeometry(.25,.5,600),chrome,scene,x,.6,-250);
  const props:T.Object3D[]=[],leaf=mat(0x17422f),trunk=mat(0x3b271c),cone=new T.ConeGeometry(1.7,5,8),stem=new T.CylinderGeometry(.25,.35,1.5),win=new T.MeshBasicMaterial({color:0xffd58a}),glow=new T.PlaneGeometry(.5,.7),pole=new T.CylinderGeometry(.08,.12,7);
  for(let i=0;i<60;i++){const s=i%2?1:-1,g=new T.Group();g.position.set(s*(14+Math.random()*7),0,-i*6);mesh(stem,trunk,g,0,.7);mesh(cone,leaf,g,0,3.8).scale.setScalar(.7+Math.random()*.6);
    if(i%5<2){mesh(pole,dark,g,s*10-g.position.x,3.5);mesh(lamp,win,g,s*9.6-g.position.x,7)}
    if(i%3===0){const h=10+Math.random()*24,x=s*(18+Math.random()*12);mesh(new T.BoxGeometry(9,h,9),mat(0x242a45,.4,.5),g,x,h/2);for(let j=0;j<12;j++)mesh(glow,win,g,x-3+(j%4)*2,2+Math.random()*(h-3),4.52)}
    scene.add(g);props.push(g)}
  const me=car(0xe0102f);scene.add(me.g);
  const lanes=[-5.6,-1.9,1.9,5.6];
  const traffic=Array.from({length:14},(_,i)=>{const big=i%4===3,v=car([0x2766d9,0xe9e9ee,0xf2a516,0x15a085][i%4],big);v.g.visible=false;scene.add(v.g);return{...v,big,v:0,passed:false}});
  let mode:'idle'|'run'|'crash'='idle',steer=0,speed=0,dist=0,coins=0,kind:Mode='free',paused=false,coinTimer=0,burst=0,timer=0,shake=0,near=0;
  const stats=()=>({speed:Math.round(speed*3.6),dist,coins,near:near>0});
  const resize=()=>{r.setSize(el.clientWidth,el.clientHeight);cam.aspect=el.clientWidth/el.clientHeight;cam.updateProjectionMatrix()};addEventListener('resize',resize);resize();
  const gold=new T.MeshStandardMaterial({color:0xffc62e,metalness:1,roughness:.25,emissive:0x8a5500});
  const gc=document.createElement('canvas');gc.width=gc.height=64;const q=gc.getContext('2d')!,rg=q.createRadialGradient(32,32,4,32,32,32);rg.addColorStop(0,'#ffd35ccc');rg.addColorStop(1,'#ffd35c00');q.fillStyle=rg;q.fillRect(0,0,64,64);
  const halo=new T.SpriteMaterial({map:new T.CanvasTexture(gc),blending:T.AdditiveBlending,depthWrite:false});
  const disc=new T.CylinderGeometry(.6,.6,.14,24).rotateX(Math.PI/2),ring=new T.TorusGeometry(.42,.06,8,24);
  const pool=Array.from({length:24},()=>{const m=new T.Group();mesh(disc,gold,m);mesh(ring,gold,m,0,0,.08);const h=new T.Sprite(halo);h.scale.setScalar(2.6);m.add(h);m.visible=false;scene.add(m);return{m,on:false}});
  const dots=new Float32Array(90),vel=Array.from({length:30},()=>new T.Vector3()),pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(dots,3));
  const sparks=new T.Points(pg,new T.PointsMaterial({color:0xffd35c,size:.22,transparent:true}));sparks.visible=false;sparks.frustumCulled=false;scene.add(sparks);
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,tail=new T.MeshBasicMaterial({color:0xaa1522});
  me.body.children.forEach(o=>{const k=o as T.Mesh;if(k.material===red)k.material=tail});
  const puffs=Array.from({length:10},(_,i)=>{const p=new T.Sprite(new T.SpriteMaterial({color:0x9aa0b0,map:halo.map,transparent:true,depthWrite:false}));p.userData.a=i/10;scene.add(p);return p});
  let vx=0,brake=false,camX=0;
  const clear=()=>{traffic.forEach(t=>t.g.visible=false);pool.forEach(c=>{c.on=c.m.visible=false});sparks.visible=false;paused=false;me.g.position.x=0};
  const clock=new T.Clock();
  r.setAnimationLoop(()=>{
    const dt=Math.min(clock.getDelta(),.05);onFrame(stats(),paused?0:dt);
    if(paused){r.render(scene,cam);return}
    if(mode==='run'){
      const goal=kind==='coin'?Math.min(75,24+coins*1.2):Math.min(55,30+dist/150);
      const old=speed;speed+=((brake?goal*.5:goal)-speed)*(1-Math.exp(-dt*(brake?2:speed<22?1.2:.7)));
      me.body.rotation.x+=(T.MathUtils.clamp((speed-old)/(dt||1)*.003,-.05,.05)-me.body.rotation.x)*(1-Math.exp(-dt*6));dist+=speed*dt;near-=dt;
      vx+=(steer*Math.min(13,speed*.45)-vx)*(1-Math.exp(-dt*10));
      me.g.position.x=T.MathUtils.clamp(me.g.position.x+vx*dt,-7.2,7.2);if(Math.abs(me.g.position.x)===7.2)vx=0;
      me.g.rotation.y=-vx*.007;me.body.rotation.z=vx*.0045;
      me.body.position.y=calm?0:Math.sin(performance.now()/45)*.012*speed/75;
      timer-=dt;const free=traffic.find(t=>!t.g.visible);
      if(timer<=0&&free){const lane=lanes[Math.random()*4|0];
        // skip a spawn that would wall off the road
        if(traffic.filter(t=>t.g.visible&&t.g.position.z<-190).length<2){free.g.position.set(lane,0,-240);free.g.visible=true;free.passed=false;free.v=lanes.indexOf(lane)*3+14}
        timer=kind==='coin'?Math.max(.5,1.7-(speed-24)/45):1.5}
      coinTimer-=dt;
      if(kind==='coin'&&coinTimer<=0){const lane=lanes[Math.random()*4|0];
        pool.filter(c=>!c.on).slice(0,4).forEach((c,i)=>{c.on=true;c.m.position.set(lane,1,-200-i*5)});coinTimer=1.3}
      for(const c of pool){if(!c.on)continue;const p=c.m.position;p.z+=speed*dt;c.m.rotation.y+=dt*4;
        c.m.visible=!traffic.some(t=>t.g.visible&&Math.abs(t.g.position.x-p.x)<1&&Math.abs(t.g.position.z-p.z)<4);
        if(c.m.visible&&Math.abs(p.z)<2.5&&Math.abs(p.x-me.g.position.x)<1.7){c.on=c.m.visible=false;coins++;onCoin(coins);
          if(coins%10===0)shake=.35;
          burst=.5;sparks.visible=true;vel.forEach((v,i)=>{v.set(Math.random()-.5,Math.random(),Math.random()-.5).multiplyScalar(9);dots.set([p.x,1,p.z],i*3)})}
        if(p.z>15)c.on=c.m.visible=false}
      for(const t of traffic){if(!t.g.visible)continue;const p=t.g.position;p.z+=(speed-t.v)*dt;
        const dx=Math.abs(p.x-me.g.position.x);
        if(dx<1.95&&Math.abs(p.z)<(t.big?4.7:4.2)){mode='crash';shake=1;onCrash(stats())}
        if(!t.passed&&p.z>2){t.passed=true;if(dx<3.6){sfx(dx<2.8);if(dx<2.8)near=.8}}
        if(p.z>25)t.g.visible=false}
    }
    if(burst>0){burst-=dt;vel.forEach((v,i)=>{v.y-=20*dt;dots[i*3]+=v.x*dt;dots[i*3+1]+=v.y*dt;dots[i*3+2]+=v.z*dt});pg.attributes.position.needsUpdate=true;sparks.visible=burst>0}
    const v=mode==='run'?speed:0;
    road.offset.y=(road.offset.y+v*dt/12)%1;
    for(const p of props){p.position.z+=v*dt;if(p.position.z>20)p.position.z-=360}
    for(const w of[...me.wheels,...traffic.flatMap(t=>t.wheels)])w.rotation.x-=v*dt/.44;
    shake=calm?0:Math.max(0,shake-dt);tail.color.setHex(brake?0xff4050:0xaa1522);
    for(const p of puffs){const a=p.userData.a=(p.userData.a+dt*2.5)%1;p.visible=mode==='run';p.position.set(me.g.position.x+.55,.45+a*.5,2.4+a*3);p.scale.setScalar(.2+a);p.material.opacity=(1-a)*.3}
    const x=me.g.position.x,tall=cam.aspect<1;
    if(mode==='idle'){const a=performance.now()/6000;cam.position.set(Math.sin(a)*3+5,2.2,tall?12:7);cam.lookAt(0,.8,0)}
    else{camX+=(x-camX)*(1-Math.exp(-dt*7));cam.position.set(camX*.8+(Math.random()-.5)*shake,3.6+(Math.random()-.5)*shake,(tall?13:8.5)+speed*.02);cam.lookAt(camX*.9,1.2,-8)}
    cam.fov=60+speed*.2;cam.updateProjectionMatrix();r.render(scene,cam);
  });
  return{
    start(k:Mode){clear();vx=camX=0;kind=k;speed=8;dist=coins=near=coinTimer=0;timer=1;mode='run'},
    brake(b:boolean){brake=b},
    pause(p:boolean){paused=p},
    idle(){clear();me.g.rotation.y=me.body.rotation.z=speed=0;mode='idle'},
    steer(s:number){steer=s},
    dispose(){r.setAnimationLoop(null);removeEventListener('resize',resize);r.dispose();r.domElement.remove()}
  };
}
