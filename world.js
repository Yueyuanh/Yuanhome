// Lake and sunset accents live a fraction above the printed cards.
window.cardAccents = (T,scene) => {
  'use strict';
  const group = parent => { const g = new T.Group(); parent.add(g); return g; };
  const garden = group(scene), dusk = group(scene);
  const plain = color => new T.MeshBasicMaterial({color,side:T.DoubleSide});
  function mesh(parent,geometry,material,x=0,y=0,z=0) {
    const object = new T.Mesh(geometry,material);
    object.position.set(x,y,z);
    parent.add(object);
    return object;
  }
  function shape(vertices,indices) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  // A folded dart. Its four faces share creases, with a separate underside.
  const plane=group(garden);
  const dart=(v,color)=>mesh(plane,shape(v,[0,1,2]),plain(color));
  const nose=[.54,.33,0], keel=[-.19,-.36,-.13], fold=[-.21,-.025,.02];
  dart([-.53,.24,.12,...nose,...fold],0xfff9e9);
  dart([...fold,...nose,...keel],0x89afc0);
  dart([...keel,...nose,-.07,-.12,.04],0xb6cfd5);
  dart([-.07,-.12,.04,...nose,.025,-.41,.15],0xfff7dc);
  let flight=null, planeX,planeY,planeSize;
  const fly=document.querySelector('#fly');
  const fallbackFlight=fly.onclick;
  fly.onclick=() => {
    if (!document.body.classList.contains('three-ready') || reduce.matches) return fallbackFlight();
    if (flight===null) flight=time;
  };
  function glide(t) {
    const f=flight===null?0:(t-flight)/4.6;
    if (f>=1) flight=null;
    let x=planeX, y=planeY, bank=0, yaw=0, pitch=0, size=1;
    if (f>0 && f<1) {
      // A circuit behind the frame returns to exactly the same point.
      const p=f*f*(3-2*f);
      const d=(width+planeSize*3)*p;
      x+=d;
      if (x>width+planeSize*1.5) x-=width+planeSize*3;
      y+=height*(.12*Math.sin(2*Math.PI*p)-.085*Math.sin(Math.PI*p));
      bank=Math.sin(p*4*Math.PI)*1.26;
      yaw=.48*Math.sin(p*Math.PI*2);
      pitch=-.75*Math.sin(Math.PI*p);
      size-=.53*Math.sin(Math.PI*p);
    }
    plane.position.set(x,y+Math.sin(t*1.5)*2,230);
    plane.rotation.set(bank,yaw,pitch+.045*Math.cos(t*1.55));
    plane.scale.setScalar(planeSize*size);
  }

  // Swaying meadow, leaves and petals are batched to keep the frame cost low.
  const dummy = new T.Object3D();
  function batch(parent,geometry,count,opacity=1) {
    const mat = plain(0xffffff);
    mat.transparent=opacity<1;
    mat.opacity=opacity;
    mat.depthWrite=opacity===1;
    const obj = new T.InstancedMesh(geometry,mat,count);
    obj.frustumCulled=false;
    parent.add(obj);
    return obj;
  }
  function set(obj,i,x,y,z,sx,sy,az=0,ay=0,ax=0) {
    dummy.position.set(x,y,z);
    dummy.scale.set(sx,sy,sx);
    dummy.rotation.set(ax,ay,az);
    dummy.updateMatrix();
    obj.setMatrixAt(i,dummy.matrix);
  }
  let seed=927;
  const random=()=>((seed=16807*seed%2147483647)/2147483647);
  const data = n => Array.from({length:n},()=>[random(),random(),random(),random()]);
  const oval=new T.SphereGeometry(1,8,5);
  const blade=shape([-.08,0,0, .1,0,0, .16,.58,0, .03,.58,.04, .29,1,0],[0,1,2,0,2,3,3,2,4]);
  const blades=batch(garden,blade,330);
  const shoots=data(blades.count);
  const flowers=data(15);
  const petals=batch(garden,oval,flowers.length*6);
  const leafGeo=shape([0,-1,0, -.45,-.08,0, 0,.14,.22, .45,.2,0, .2,1,0],[0,1,2,0,2,3,1,4,2,2,4,3]);
  const leaves=batch(garden,leafGeo,34,.84);
  const seeds=data(leaves.count);
  const reflections=batch(garden,new T.PlaneGeometry(),28,.64);
  const ripples=data(reflections.count);
  const palettes={
    summer:[[0x325539,0x51743b,0x779745,0x8aa34c],[0x6f903d,0x8eae51,0xb3c959]],
    spring:[[0x446f3c,0x608b48,0x82ac56,0x9cc665],[0xffc5ba,0xffebe2,0xffeccc]],
    autumn:[[0x77502b,0x9b662d,0xac803a,0xdcaa47],[0xe08a2e,0xf5b52d,0xb8572c]],
    winter:[[0x9bb3d0,0xb6cada,0xd6e1eb,0xeff1ff],[0xfdfefe,0xffffff,0xe3f5ff]]
  };
  function colors() {
    const [grass,fall]=palettes[season];
    for (const [obj,palette] of [[blades,grass],[leaves,fall],[petals,[0xfff8dc,0xfff8dc,0xfff8dc,0xfff8dc,0xfff8dc,0xf6bf45]]]) {
      for(let i=0;i<obj.count;i++) obj.setColorAt(i,new T.Color(palette[i%palette.length]));
      obj.instanceColor.needsUpdate=true;
    }
    petals.visible=season!=='winter';
    blades.visible=season!=='winter';
    leaves.geometry=season==='winter'?oval:leafGeo;
  }
  function meadow(t) {
    const unit=Math.min(width/1300,height/720);
    const wind=(x,y)=>.16*Math.sin(t*1.7+x*.014+y*2)+.42*Math.exp(-(((x-px)/100)**2))*(py>height*.76?1:0);
    shoots.forEach(([a,b,c,d],i)=>{
      const x=(i%2?width:0)+(i%2?-1:1)*a*a*width*.27;
      const h=(15+58*b)*(1-.82*a)*unit;
      set(blades,i,x,-4-d*6,20+c*24,h*.66,h,.89*c-.34+wind(x,b));
    });
    flowers.forEach(([a,b,c,d],i)=>{
      const x=width*(i%2?1-a*.19:a*.19), r=(1.2+2*b)*unit, y=(8+25*c)*(1-.45*a)*unit;
      for(let k=0;k<6;k++){
        const angle=k*1.257+d,rad=k===5?0:r;
        set(petals,i*6+k,x+wind(x,a)*y+Math.cos(angle)*rad,y+Math.sin(angle)*rad,60+k*.3,r*.76,r*.58,angle);
      }
    });
    seeds.forEach(([a,b,c,d],i)=>{
      const fall=(b+t*(.017+d*.022))%1;
      const snow=season==='winter';
      const x=((a+(snow?.04:.23)*fall)%1)*width+Math.sin(t*.7+b*11)*32;
      const y=height*(1.06-1.17*fall)+18*Math.sin(d*22+t);
      const drift=Math.max(0,1-Math.hypot(x-px,height-y-py)/130);
      const size=(snow?1.6:3.8)*(c+.48)*Math.min(1.5,height/720);
      const hide=(!snow && (i>18 || (x>width*.5 && y>height*.51)));
      set(leaves,i,x+drift*(x-px),y+drift*(y-height+py),d*160,size,hide?0:snow?size:size*1.53,b*9+t,Math.sin(t+c*9)*1.18,t*d);
    });
    ripples.forEach(([a,b,c,d],i)=>{
      const glint=Math.pow(Math.max(0,Math.sin(5*a+t*(1.1+c))),4);
      set(reflections,i,frame.left+frame.width*(.407+b*.252+t%500*.00001),height-frame.top-frame.height*(.673+c*.081),-2,glint*(5+d*26),glint*1.6);
    });
    for(const o of [leaves,blades,petals,reflections]) o.instanceMatrix.needsUpdate=true;
  }

  // Warm dust in the window light, and drifting dandelion seeds on the hill.
  const dust=batch(dusk,oval,90,.53), motes=data(dust.count);
  dust.material.color.set(0xffebb2);
  const fluff=batch(dusk,new T.PlaneGeometry(),14,.78), wisps=data(fluff.count);
  function seedTexture() {
    const c=document.createElement('canvas');
    c.width=c.height=128;
    const ctx=c.getContext('2d');
    ctx.strokeStyle=ctx.fillStyle='#fff9e2';
    ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(35,100);ctx.quadraticCurveTo(63,87,76,48);ctx.stroke();
    ctx.beginPath();ctx.ellipse(30,103,13,4,-.65,0,Math.PI*2);ctx.fill();
    for(let i=0;i<24;i++){
      const a=i*.118-2.75;
      ctx.beginPath();ctx.moveTo(76,48);ctx.lineTo(76+Math.cos(a)*33,48+Math.sin(a)*33);ctx.stroke();
    }
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    return map;
  }
  fluff.material.map=seedTexture();
  function atmosphere(t) {
    motes.forEach(([a,b,c,d],i)=>{
      const s=(.3+1.45*c)*(.6+.4*Math.sin(d*24+t));
      set(dust,i,width*a+Math.sin(t*.43+b*17)*27,((b+t*.012)%1)*height,70*d,s,s);
    });
    dust.instanceMatrix.needsUpdate=true;
    if (!dusk.visible) return;
    wisps.forEach(([a,b,c,d],i)=>{
      const s=9+28*d;
      const x=((a+t*.025)%1)*width;
      const y=height*(.1+((b+t*.016)%1)*.92)+Math.sin(t*.7+c*32)*24;
      const wind=Math.max(0,1-Math.hypot(x-px,height-y-py)/160);
      set(fluff,i,x+wind*40,y+wind*38,d*90,s,s,Math.sin(t*.9+b*33)*.47+wind,.42*Math.cos(t+a*8));
    });
    fluff.instanceMatrix.needsUpdate=true;
  }

  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let width,height,frame,season,time=0,px=-200,py=-200;
  function size(key,w,h){
    width=w;height=h;
    garden.visible=key==='home';
    dusk.visible=key==='contact';
    if(!garden.visible){flight=null;return;}
    frame=document.querySelector('#home .painting').getBoundingClientRect();
    const anchor=fly.querySelector('.paper').getBoundingClientRect();
    planeSize=anchor.width*.96;
    planeX=anchor.left+anchor.width*.5;
    planeY=height-anchor.top-anchor.height*.46;
    season=document.body.dataset.season;
    colors();
  }
  function tick(dt){
    if(!reduce.matches) time+=dt;
    if(garden.visible){meadow(time);glide(time);}
    if(dusk.visible)atmosphere(time);
  }
  window.addEventListener('pointermove',e=>{
    if (!reduce.matches) {px=e.clientX;py=e.clientY;}
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{px=py=-200;});
  return {size,tick};
};
