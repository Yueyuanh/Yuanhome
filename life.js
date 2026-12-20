// Yuanhome interiors. The table lies in XZ, with Y up and the window at -Z.
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const music = window.listening;
  // The journal and frame work independently of the optional private feed.
  const offline=location.protocol==='file:';
  const hasFeed=offline||document.documentElement.hasAttribute('data-public-moments')||
    (document.documentElement.hasAttribute('data-preview')&&location.hostname==='127.0.0.1');
  let feedStatus=hasFeed?'正在加载近况…':'本月日历';
  let moments={
    sheets:[],warm(){},stop(){},position(){},paginate(){},pick(){},
    drawFrame(c){
      const {width:w,height:h}=c.canvas;
      c.fillStyle='#fff9e9';c.fillRect(0,0,w,h);
      const today=new Date(), year=today.getFullYear(), month=today.getMonth();
      const first=new Date(year,month,1).getDay(), days=new Date(year,month+1,0).getDate();
      c.save();
      c.scale(w/600,h/692);
      c.fillStyle='#863f2e';c.textAlign='center';c.textBaseline='middle';
      c.font='italic 30px Georgia';c.fillText('Yuanhome',300,73);
      c.font='56px Georgia';c.fillText(year+'  /  '+pad(month+1),300,143);
      c.fillRect(40,198,520,2);
      c.font='23px sans-serif';
      [...'日一二三四五六'].forEach((day,i)=>c.fillText(day,78+i*74,237));
      c.font='34px Georgia';
      for(let day=1;day<=days;day++){
        const slot=first+day-1, col=slot%7, x=78+col*74, y=301+Math.floor(slot/7)*63;
        c.fillStyle=col===0||col===6?'#a75640':'#493b31';
        if(day===today.getDate()){
          c.fillStyle='#a74733';c.beginPath();c.arc(x,y,27,0,Math.PI*2);c.fill();
          c.fillStyle='#fff9e9';
        }
        c.fillText(day,x,y);
      }
      c.restore();
    }
  };
  const drawCalendar=moments.drawFrame;
  const compact=matchMedia('(pointer:coarse), (max-width:760px)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = $('#interior');
  $('main').prepend(canvas);
  const entries = [
    {view:'spring', en:'Spring', title:'窗子开了一条缝', song:'遇见',
      lines:['想听清前奏，就把窗推上了。','听了一会儿，又开了一条缝。','','风吹过树梢，沙沙的那几秒，','刚好落在两句钢琴之间。']},
    {view:'summer', en:'Summer', title:'把下午听完', song:'那些花儿',
      lines:['唱片转到第二面，','杯子里的冰已经化得差不多了。','','阳光慢慢爬过桌沿。','等它碰到唱针，再起身吧。']},
    {view:'autumn', en:'Autumn', title:'再走一段', song:'友谊地久天长',
      lines:['耳机里，大提琴又响起来了。','刚好走到路口。','','要是现在拐弯，','到家的时候，这首曲子还没放完。','','那就再走一段。']},
    {view:'winter', en:'Winter', title:'雪落下来以后', song:'Small Happiness',
      lines:['关掉音乐，才听见水壶的声音。','','隔着一层薄薄的水汽，','远处的山、湖岸，还有那间小屋，','都只剩下了轮廓。','','只有屋顶还是红的。']},
    {view:'contact', en:'Dusk', title:'留给明天的信', song:'First Love',
      lines:['写到「最近好吗」，停了很久。','','后来在信纸背面画了一扇窗，','窗外有湖，有山，还有晚霞。','','翻过来想想，','这几笔倒像是我自己的近况。']}
  ];
  const firstMoment=entries.length;
  let page = 0, selectedSheet=null;
  const flat=dir=>{ page=Math.max(0,Math.min(entries.length-1,page+dir)); announce(); };
  $('#pagePrev').onclick=()=>flat(-1);
  $('#pageNext').onclick=()=>flat(1);
  const pad = i=>String(i).padStart(2,'0');
  function announce(){
    const e=entries[page];
    if(e.moment)moments.warm(e.left||e.right);
    const folio=$('#folio');
    folio.disabled=!moments.sheets.length;
    folio.textContent=pad(page+1)+' / '+pad(entries.length);
    folio.ariaLabel=folio.textContent+(e.moment&&e.left?'，双页显示':'')+'，按日期查看动态';
    $('#pagePrev').disabled=page===0;
    $('#pageNext').disabled=page===entries.length-1;
    const title=document.createElement('h2'),text=document.createElement('p'),foot=document.createElement('i');
    title.textContent=e.title;text.textContent=e.lines.join('\n');foot.textContent=e.song?'♫　'+e.song:'';
    $('#transcript').replaceChildren(title,text,foot);
    $('#journalJump').hidden=!moments.sheets.length||!!e.moment;
    $('#bookNote').hidden=!e.moment;
  }
  announce();
  const T=window.THREE;
  const ctx=T && (canvas.getContext('webgl2',{alpha:false,antialias:true})||
    canvas.getContext('webgl2',{alpha:false,antialias:false}));
  if(!ctx){window.sceneStatus(T?'当前浏览器无法显示三维场景':'场景资源加载失败');return;}
  const renderer=new T.WebGLRenderer({canvas,context:ctx,antialias:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const TAU=Math.PI*2, PI=Math.PI;
  const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
  const vec=(...p)=>new T.Vector3(...p);
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group(); parent.add(g); g.position.set(x,y,z); return g;
  };
  const basic=(color,opts)=>new T.MeshBasicMaterial({color,...opts});
  const paint=(color,opts)=>new T.MeshStandardMaterial({color,roughness:.74,...opts});
  const wood=(map,color=0xffffff)=>paint(color,{map});
  const brass=paint(0xba8841,{roughness:.38,metalness:.28});
  const coal=paint(0x242426);
  const ivory=paint(0xf6e8ca);
  const bronze=paint(0x68432b);
  const metal=paint(0xb3aca2,{metalness:.35,roughness:.36});
  const unitBox=new T.BoxGeometry();
  function put(parent,geo,mat,x,y,z){
    const obj=new T.Mesh(geo,mat);
    obj.position.set(x,y,z);
    obj.castShadow=obj.receiveShadow=!mat.isMeshBasicMaterial;
    parent.add(obj);
    return obj;
  }
  function box(g,m,w,h,d,x,y,z){
    const o=put(g,unitBox,m,x,y,z); o.scale.set(w,h,d); return o;
  }
  function cyl(g,m,r,h,x,y,z,bot=r,n=48){
    return put(g,new T.CylinderGeometry(r,bot,h,n),m,x,y,z);
  }
  function ring(g,m,r,t,x,y,z){
    const obj=put(g,new T.TorusGeometry(r,t,8,72),m,x,y,z);
    obj.rotation.x=PI/2;
    return obj;
  }
  function tube(g,m,r,points){
    const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)));
    return put(g,new T.TubeGeometry(path,18,r,9,false),m,0,0,0);
  }
  function plane(g,m,w,h,x,y,z,flat=false){
    const o=put(g,new T.PlaneGeometry(w,h),m,x,y,z);
    if(flat)o.rotation.x=-PI/2;
    o.castShadow=false;
    return o;
  }
  function lathe(g,m,profile,x,y,z){
    return put(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),56),m,x,y,z);
  }
  function texture(w,h,draw){
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    draw(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return map;
  }
  let seed=799;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  function tooth(c,w,h,strength){
    const img=c.getImageData(0,0,w,h);
    for(let i=0;i<img.data.length;i+=4){
      const delta=(rand()-.5)*strength;
      for(let k=0;k<3;k++)img.data[i+k]+=delta;
    }
    c.putImageData(img,0,0);
  }
  function timber(base){
    return texture(1536,512,(c,w,h)=>{
      c.fillStyle=base;c.fillRect(0,0,w,h);
      for(let i=0;i<1900;i++){
        const y=rand()*h,x=rand()*w*.9-w*.3;
        c.beginPath();
        c.moveTo(x,y);
        c.bezierCurveTo(x+w*.34,y+Math.sin(y*.075)*16,x+w*.57,y+Math.sin(y*.04)*13,x+w*(.4+rand()),y);
        c.lineWidth=rand()*2.25;
        c.strokeStyle=rand()<.64?'#36150718':'#ffdf9f24';
        c.stroke();
      }
      tooth(c,w,h,12);
    });
  }
  const walnut=timber('#ae6940'), oak=timber('#c78c59');
  const dark=wood(walnut,0x986848);
  const pool=texture(128,128,c=>{
    const grad=c.createRadialGradient(64,64,1,64,64,64);
    grad.addColorStop(0,'#1d0906df');grad.addColorStop(.53,'#1d09067a');grad.addColorStop(1,'#1d090600');
    c.fillStyle=grad;c.fillRect(0,0,128,128);
  });
  function ao(g,w,h,x,z,y=.008,amount=.7){
    return plane(g,basic(0xffffff,{map:pool,transparent:true,opacity:amount,depthWrite:false}),w,h,x,y,z,true);
  }
  // Decorations are independent of camera, geometry and input.
  const decorationImages={desk:[],posters:[]};
  const decorations={desk:['desk-photos','deskPhotos'],posters:['posters','filmPosters']};
  const loadingDecorations=new Set();
  function loadDecoration(key){
    if(loadingDecorations.has(key))return;
    loadingDecorations.add(key);
    const [file,global]=decorations[key],script=document.createElement('script');
    script.src='assets/site/'+file+'.js';
    script.onerror=()=>loadingDecorations.delete(key);
    script.onload=()=>decorationImages[key].forEach((image,i)=>{
      if(window[global]?.[i])image.src=window[global][i];
    });
    document.head.append(script);
  }
  function loadRoomDetails(){
    const route=document.body.dataset.scene;
    if(route==='home')return;
    if(route==='hobbies'||route==='work')loadDecoration('posters');
    loadDecoration('desk');
    loadDecoration('posters');
    music.loadCovers();
  }
  const views={};
  const ready=Promise.all(Object.entries(window.printViews).map(async ([name,uri])=>{
    const image=new Image();
    image.src=uri;
    await image.decode();
    views[name]=image;
  }));
  function picture(c,img,x,y,w,h,focus=.5){
    const s=Math.max(w/img.width,h/img.height);
    const sw=w/s, sh=h/s;
    c.drawImage(img,(img.width-sw)*focus,(img.height-sh)*.5,sw,sh,x,y,w,h);
  }
  const scene=new T.Scene();
  scene.background=new T.Color(0x422820);
  const lens=new T.PerspectiveCamera(37,1,.35,48);
  const ray=new T.Raycaster();
  const room=group(scene), desk=group(scene), journal=group(scene);
  // Apply saved offsets around each prop's own pivot. Its original animation stays local.
  const props=new Map();
  let editor;
  function prop(id,label,model,x=model.position.x,z=model.position.z){
    const pivot=group(model.parent,x,0,z);
    group(pivot,-x,0,-z).add(model);
    model.userData.prop=id;
    const base=pivot.getWorldPosition(vec());
    const initial=[base.x,base.z,0];
    const pose=window.deskLayout?.[id]||initial;
    props.set(id,{label,model,pivot,x,z,base,initial,pose:[...pose]});
  }
  // Guest drags never change the saved layout or the editor's draft.
  const offsets=new Map(),photoOrder=[];
  function placeProps(){
    for(const [id,{pivot,x,z,base,pose,model}] of props){
      const scale=model.userData.hit==='print'?bookSize:1;
      const delta=offsets.get(id);
      pivot.position.x=x+(pose[0]-base.x+(delta?.x||0))/scale;
      pivot.position.z=z+(pose[1]-base.z+(delta?.z||0))/scale;
      pivot.rotation.y=pose[2]*PI/180;
    }
  }
  function stackPhoto(id,top){
    photoOrder.splice(photoOrder.indexOf(id),1);
    if(top)photoOrder.push(id);else photoOrder.unshift(id);
    layerPhotos();
  }
  function layerPhotos(){
    photoOrder.forEach((key,i)=>props.get(key).model.position.y=.04+i*.032);
  }
  // Keep a reachable part of each object exposed. Prints may overlap one another.
  const footprint={
    book:[.78,1],pen:[.06,.91],cup:[.64,.64],letter:[.85,.5],
    lamp:[.44,.44],plant:[.46,.46],deck:[1.84,1.2],speaker:[.8,.6],
    album:[1.36,.22],laptop:[1.6,1],phone:[.4,.74],robot:[.45,.41],photo:[.43,.51]
  };
  function clearSpot(id,x,z){
    const kind=id.replace(/\d+$/,''),size=footprint[kind];
    for(const [key,{pose}] of props){
      const other=key.replace(/\d+$/,''),pad=footprint[other];
      if(id===key||!pad||(kind==='photo'&&other==='photo'))continue;
      const delta=offsets.get(key);
      const dx=x-pose[0]-(delta?.x||0),dz=z-pose[1]-(delta?.z||0);
      if(Math.abs(dx)<size[0]+pad[0]&&Math.abs(dz)<size[1]+pad[1])return false;
    }
    return true;
  }
  let width,height,portrait,reading,active=false,started=false,frameId=0,last=0;
  const sky=new T.HemisphereLight(0xfff6e1,0xe9c498,1.12);
  const sun=new T.DirectionalLight(0xffdda5,2.15);
  sun.position.set(5.6,7,-6.9);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-12,right:12,top:10,bottom:-10,near:.35,far:25});
  sun.shadow.mapSize.setScalar(compact?1024:2048);
  sun.shadow.normalBias=.007;
  sun.shadow.bias=-.00026;
  const lampX=-5.38,lampZ=-.88;
  const bulb=new T.PointLight(0xffbd68,11,6.4);
  bulb.position.set(lampX+.3,2.4,lampZ+.09);
  sun.target.position.x=3;scene.add(sun,sky,bulb,sun.target);
  const ceiling=new T.HemisphereLight(0xffefd8,0xffdbb5,0);
  const overhead=new T.PointLight(0xffebc9,0,20);
  overhead.position.set(3,6.4,2.4);
  scene.add(ceiling,overhead);
  let mainOn=false,brightness=0,greeted=false;
  const welcome=$('#welcome'),switcher=$('#mainLight');
  function switchLight(on){
    greeted=true;
    if(mainOn!==on)music.lightSound(on);
    mainOn=on;
    switcher.setAttribute('aria-pressed',String(on));
    switcher.title=switcher.ariaLabel=on?'关闭主灯':'打开主灯';
    if(welcome.open)welcome.close();
    wake();
  }
  switcher.onclick=()=>switchLight(!mainOn);
  $('#yesLight').onclick=()=>switchLight(true);
  $('#noLight').onclick=()=>switchLight(false);
  let visiting=false,visit=0,helloTimer;
  function sayHello(){
    const h=new Date().getHours();
    const ask=daylight<.55&&!mainOn;
    $('#hello').textContent=(h<5?'夜深了':h<11?'早上好':h<14?'中午好':h<18?'下午好':'晚上好')+'，欢迎来坐坐。';
    welcome.querySelector('p').hidden=welcome.querySelector('div').hidden=!ask;
    clearTimeout(helloTimer);
    welcome.show();
    helloTimer=setTimeout(()=>{if(welcome.open)welcome.close();wake()},ask?15000:4200);
  }
  function greet(){
    const indoors=view==='works'&&!travel&&!glide;
    if(!indoors){
      visiting=false;
      if(welcome.open)welcome.close();
      return;
    }
    if(!greeted&&!document.hidden){
      greeted=visiting=true;
    }
    if(visiting&&visit===1&&$('#musicPanel').hidden&&!$('#songbook').open){visiting=false;sayHello()}
    if(!welcome.open)return;
    const head=bots[0].head;
    const anchor=head.localToWorld(vec(0,.86,0)).project(lens);
    const x=(1+anchor.x)*width/2,y=(1-anchor.y)*height/2;
    if(x<0||x>width||y<60||y>height){welcome.close();return}
    const left=clamp(x-welcome.offsetWidth*.6,12,width-welcome.offsetWidth-12);
    welcome.style.left=left+'px';
    welcome.style.top=Math.max(12,y-welcome.offsetHeight-14)+'px';
    welcome.style.setProperty('--tip',clamp(x-left,19,welcome.offsetWidth-19)+'px');
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&welcome.open){welcome.close();wake()}
  });
  const tableMats=[0xe3baa2,0xf3d0ae,0xecc29a,0xebc6a6].map(v=>wood(oak,v));
  function table(parent){
    for(let i=-5;i<=6;i++){
      box(parent,tableMats[(i+8)%4],35,.22,1.243,0,-.11,i*1.25);
    }
  }
  let outside,windowSeason;
  const slats=[],pulls=[],cordZ=-2.64;
  let blind=0,blindGoal=0;
  function positionBlind(value){
    blind=value;
    const bottom=3.83-3.02*blind;
    slats.forEach((slat,i)=>{
      slat.position.y=mix(5.48,bottom,i/(slats.length-1));
      slat.rotation.x=.45+.28*blind;
    });
    for(const {cord,knob} of pulls){
      const y=mix(3.4,.86,blind);
      cord.scale.y=5.58-y;
      cord.position.y=y+cord.scale.y/2;
      knob.position.y=y;
    }
    renderer.shadowMap.needsUpdate=true;
  }
  function toggleBlind(){blindGoal=blindGoal<.5?1:0;wake();}
  function buildWindow(){
    const plaster=texture(512,512,(c,w,h)=>{
      c.fillStyle='#566056';c.fillRect(0,0,w,h);tooth(c,w,h,14);
    });
    const wall=wood(plaster);
    box(room,wall,16,12,.25,-9.25,3,-3.36);
    box(room,wall,25.2,12,.25,16.65,3,-3.36);
    box(room,wall,7.5,.95,.25,2.5,.055,-3.36);
    box(room,wall,7.5,4,.25,2.5,7.7,-3.36);
    for (const x of [-1.28,1.27,4.05]){
      box(room,dark,.15,7,.31,x,3.4,-3.14);
      box(room,wood(oak),.045,7,.15,x-.074,3.4,-3.04);
    }
    for(const y of [.65,3.65,5.6])box(room,dark,5.5,.105,.25,1.39,y,-3.15);
    box(room,wood(oak),5.9,.145,.67,1.36,.526,-3.04);
    box(room,dark,5.8,.13,.4,1.38,.404,-3.14);
    box(room,dark,42,.24,.21,0,.13,-3.17);
    const shade=group(room),bamboo=wood(oak,0xb7976e);
    shade.userData.hit='blind';
    for(let i=0;i<24;i++)slats.push(box(shade,bamboo,5.2,.045,.31,1.39,0,-2.87));
    for(const x of [-.75,3.62]){
      const cord=cyl(shade,bronze,.012,1,x,0,cordZ);
      const knob=cyl(shade,brass,.042,.17,x,0,cordZ,.059);
      pulls.push({cord,knob});
    }
    positionBlind(0);
    // A distant landscape behind the window mullions creates real parallax.
    outside=plane(room,basic(0xffffff),23,11.5,1.3,2.72,-9);
    // A narrow floating shelf and cloth-bound spines.
    box(room,dark,6.5,.11,.61,-4.75,2.95,-2.95);
    const covers=[0x81452e,0xb5a17b,0x243833,0xd9bc86,0x56443d];
    for(let i=0;i<13;i++){
      const h=.98+rand()*.7;
      makeBook(i,h,covers[i%5]);
    }
  }
  function windowView(key){
    outside.material.map?.dispose();
    outside.material.map=texture(1536,768,(c,w,h)=>{
      picture(c,views[key],0,0,w,h);
      c.fillStyle='#ffce7730';c.fillRect(0,0,w,h);
      const light=c.createLinearGradient(0,0,w,h*.4);
      light.addColorStop(0,'#fff7db11');light.addColorStop(.75,'#fff0b955');light.addColorStop(1,'#ffdc8cbb');
      c.fillStyle=light;c.fillRect(0,0,w,h);
      c.fillStyle='rgba(15,33,73,'+(.82*(1-daylight))+')';c.fillRect(0,0,w,h);
      c.fillStyle='rgba(249,119,61,'+(.37*dusk)+')';c.fillRect(0,0,w,h);
      c.globalAlpha=1-daylight;c.fillStyle='#fff1c2';
      for(let i=0;i<140;i++)c.fillRect(i*173%w,i*313%350,1+i%3,1+i%3);
      c.beginPath();c.arc(832,366,21,0,TAU);c.fill();
    });
    outside.material.needsUpdate=true;
  }

  let framed,leaf,verso,wallTurn=null,wallIndex=-1,focused=false; // -1 is the calendar cover, 0 is the newest post.
  const drawWall=(c,index)=>index<0?drawCalendar(c):moments.drawFrame(c,moments.sheets[index]);
  const framePrintMap=()=>texture(1000,1154,c=>drawWall(c,wallIndex));
  // Only animate while the calendar is visible. Sleep between gusts.
  let cornerBack,cornerNote,windTimer=0,windStart=0;
  function calendarBreeze(now){
    const available=view==='works'&&!travel&&!glide&&!area&&!focused&&!photoFocus&&
      wallIndex===-1&&moments.sheets.length&&!reduce.matches&&!document.hidden;
    if(!available){
      clearTimeout(windTimer);
      windTimer=windStart=0;
      if(cornerBack.visible)bendCorner(0);
      return false;
    }
    if(!windStart){
      if(!windTimer)scheduleWind(1800);
      return false;
    }
    const t=(now-windStart)/1000;
    if(t>=3.6){
      bendCorner(0);
      windStart=0;
      scheduleWind(8500+Math.random()*5500);
      return false;
    }
    const lift=ease(t/.95)*ease((3.6-t)/1.15);
    bendCorner(lift*(.975+.025*Math.sin(6*t)));
    return true;
  }
  function scheduleWind(delay){
    windTimer=setTimeout(()=>{windTimer=0;windStart=performance.now();wake()},delay);
  }
  function bendCorner(lift){
    // Bend along a diagonal cylinder, then extend the free edge tangentially.
    const geo=framed.geometry,{position:pos,uv}=geo.attributes;
    const k=Math.SQRT1_2,angle=lift*2.83, radius=.095;
    for(let i=0;i<pos.count;i++){
      const x=(uv.getX(i)-.5)*1.82,y=(uv.getY(i)-.5)*2.1;
      const d=Math.max(0,(x-y-1.96+1.15*lift)*k);
      const a=Math.min(angle,d/radius),tail=d-radius*a;
      const shift=(d-radius*Math.sin(a)-tail*Math.cos(a))*k;
      pos.setXYZ(i,x-shift,y+shift,radius*(1-Math.cos(a))+tail*Math.sin(a));
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
    cornerBack.visible=cornerNote.visible=lift>0;
  }
  function hangFrame(){
    const g=group(room,5.37,1.60,-3.135);
    g.userData.hit='frame';
    box(g,dark,2.05,2.34,.16,0,0,0);
    box(g,brass,1.88,2.16,.03,0,0,.09);
    const paper=new T.PlaneGeometry(1.82,2.1,40,46);
    framed=put(g,paper,wood(framePrintMap()),0,0,.124);
    cornerBack=put(g,paper,paint(0xffebbd,{side:T.BackSide}),0,0,.124);
    const note=texture(520,480,c=>{
      const wash=c.createLinearGradient(0,0,440,450);
      wash.addColorStop(0,'#b79360');wash.addColorStop(1,'#ffe5aa');
      c.fillStyle=wash;c.fillRect(0,0,520,480);
      c.fillStyle='#773e25';c.font='bold 108px "Microsoft YaHei", sans-serif';
      c.textAlign='right';c.fillText('动态 ↗',499,433,360);
    });
    cornerNote=plane(g,basic(0xffffff,{map:note}),1.04,.96,.39,-.57,.116);
    framed.castShadow=cornerBack.castShadow=false;
    cornerNote.visible=cornerBack.visible=false;
    for(let i=0;i<12;i++){
      ring(g,brass,.074,.009,(.091+i*.818/11-.5)*1.82,1.051,.11).rotation.set(0,PI/2,0);
    }
    const geo=new T.PlaneGeometry(1.82,2.1,12,48);
    leaf=put(g,geo,wood(framePrintMap()),0,0,.135);
    verso=put(g,geo,paint(0xfff3d7,{side:T.BackSide}),0,0,.135);
    leaf.visible=verso.visible=leaf.frustumCulled=verso.frustumCulled=false;
    leaf.castShadow=verso.castShadow=false;
    for(const s of [-1,1]){
      box(g,wood(walnut),.074,2.31,.05,s*.98,0,.103);
      box(g,wood(walnut),1.89,.074,.05,0,s*1.13,.103);
      tube(g,bronze,.012,[[s*.7,1.09,0],[s*.35,1.29,-.035],[0,1.49,-.07]]);
    }
    cyl(g,brass,.045,.09,0,1.49,-.05).rotation.x=PI/2;
  }
  function repaint(obj,index){
    const map=obj.material.map;
    drawWall(map.image.getContext('2d'),index);
    map.needsUpdate=true;
  }
  function frameControls(){
    $('#frameTools').hidden=!focused;
    if(focused&&moments.sheets.length)moments.warm(moments.sheets[Math.max(0,wallIndex)]);
    $('#newer').hidden=$('#older').hidden=!moments.sheets.length;
    document.body.classList.toggle('viewing-frame',focused);
    $('#frameCount').textContent=!moments.sheets.length?feedStatus:wallIndex<0?'翻页查看动态':pad(wallIndex+1)+'  /  '+pad(moments.sheets.length);
    $('#frameCount').disabled=!moments.sheets.length;
    $('#wallNote').hidden=wallIndex<0;
    $('#frameCount').ariaLabel=$('#frameCount').textContent+'，按日期查看动态';
    $('#newer').disabled=wallIndex<0;
    $('#older').disabled=wallIndex>=moments.sheets.length-1;
  }
  function focusFrame(value){
    if(focused===value)return;
    focused=value;
    if(value)repaint(framed,wallIndex);
    if(value&&document.body.dataset.scene!=='works')location.hash='works';
    else resize();
  }
  const changedMedia=new Set();
  function mediaChanged(url){
    if(!framed)return;
    changedMedia.add(url);
    wake();
  }
  function updatePrints(){
    // Coalesce downloads and avoid rerasterizing paper during a camera move.
    const matches=s=>s&&(changedMedia.has(undefined)||s.media.some(item=>changedMedia.has(item.photo)));
    const lower=wallTurn?.lower??wallIndex;
    if(matches(moments.sheets[lower]))repaint(framed,lower);
    if(wallTurn&&matches(moments.sheets[wallTurn.upper]))repaint(leaf,wallTurn.upper);
    let changed=false;
    for(const [key,tex] of pageTextures){
      const e=entries[parseInt(key,10)];
      if(matches(e?.left)||matches(e?.right)){
        pageTextures.delete(key);tex.dispose();changed=true;
      }
    }
    if(changed)refreshPages();
    changedMedia.clear();
  }
  // Pin the upper edge to the rings. Integrate each vertical strip to keep
  // its length constant while the free edge curls towards the viewer.
  function curlCalendar(t){
    const geom=leaf.geometry,pos=geom.attributes.position;
    const lift=clamp(t/.72),fold=clamp((t-.72)/.28);
    for(let i=0;i<=12;i++){
      let y=1.05,z=0;
      for(let j=0;j<=48;j++){
        if(j){
          const u=(j-.5)/48;
          // As the edge clears the rings, roll the back into the stack.
          const over=clamp((u-1+fold)/.09);
          const angle=PI*(lift+over)+Math.sin(PI*lift)*(.98*(u-.5)+.09*(i/12-.5));
          y-=2.1/48*Math.cos(angle);
          z+=2.1/48*Math.sin(angle);
        }
        pos.setXYZ(j*13+i,(i/12-.5)*1.82,y,z);
      }
    }
    pos.needsUpdate=true;geom.computeVertexNormals();
    framed.material.color.setScalar(1-.24*Math.sin(PI*t));
  }
  function startWallTurn(dir,drag=false){
    const next=wallIndex+dir;
    if(!focused||travel||wallTurn||next< -1||next>=moments.sheets.length||!moments.sheets.length)return;
    moments.stop();
    const upper=Math.min(next,wallIndex),lower=upper+1;
    repaint(framed,lower);repaint(leaf,upper);
    leaf.visible=verso.visible=true;
    wallTurn={upper,lower,dir,t:dir>0?0:1};
    if(!drag)settleCalendar(true);
    wake();
  }
  function settleCalendar(commit){
    const a=wallTurn;
    a.from=a.t;a.to=Number(commit===(a.dir>0));a.elapsed=0;
    a.duration=reduce.matches?0:.21+.93*Math.abs(a.to-a.t);
    wake();
  }
  function updateCalendar(dt){
    const a=wallTurn;
    if(a.to!=null){
      a.elapsed+=dt;
      const q=a.duration?clamp(a.elapsed/a.duration):1;
      a.t=mix(a.from,a.to,ease(q));
      if(q===1){
        wallIndex=a.to?a.lower:a.upper;
        wallTurn=null;leaf.visible=verso.visible=false;
        framed.material.color.set(0xffffff);
        repaint(framed,wallIndex);frameControls();return;
      }
    }
    curlCalendar(a.t);
  }
  let posts=[];
  const noteDialog=$('#momentNote'), noteForm=$('#noteForm'), targetPost=$('#noteTarget');
  const noteBody=$('#noteBody'),noteName=$('#noteName'),noteReply=$('#noteReply'),noteStatus=$('#noteStatus');
  const drafts=new Map();
  let activePost=null;
  const draftKey=time=>'yuanhome:moment-note:'+time;
  function saveDraft(){
    if(!activePost)return;
    const key=draftKey(activePost.time);
    drafts.set(key,noteBody.value);
    try{
      if(noteBody.value)sessionStorage.setItem(key,noteBody.value);
      else sessionStorage.removeItem(key);
    }catch{/* Storage may be unavailable in private browsing. */}
  }
  noteBody.oninput=saveDraft;
  function showPost(){
    saveDraft();
    const sheet=moments.sheets[Number(targetPost.value)];
    activePost=posts[sheet.index];
    const videos=activePost.media.filter(item=>item.movie).length;
    const photos=activePost.media.length-videos;
    const media=[photos&&photos+' 张图片',videos&&videos+' 段视频'].filter(Boolean).join(' · ');
    $('#noteDate').textContent=sheet.day+'　'+sheet.clock;
    $('#noteExcerpt').textContent=[activePost.text,media].filter(Boolean).join(' · ');
    const key=draftKey(activePost.time);
    noteBody.value=drafts.get(key)||'';
    if(!drafts.has(key)){
      try{noteBody.value=sessionStorage.getItem(key)||''}catch{}
    }
    noteStatus.textContent='';
  }
  function openNote(){
    if(travel||turn||wallTurn||grab)return;
    const visible=focused?[moments.sheets[wallIndex]]:[entries[page].left,entries[page].right];
    const choices=visible.filter((s,i)=>s&&visible.findIndex(v=>v?.index===s.index)===i);
    if(!choices.length)return;
    targetPost.replaceChildren(...choices.map((s,i)=>new Option(
      (i?'右页':'左页')+' · '+s.day+' '+s.clock,s.order)));
    $('#noteChoice').hidden=choices.length===1;
    if(choices.includes(selectedSheet))targetPost.value=selectedSheet.order;
    showPost();
    noteDialog.showModal();
  }
  $('#wallNote').onclick=$('#bookNote').onclick=openNote;
  targetPost.onchange=showPost;
  $('#closeNote').onclick=()=>noteDialog.close();
  noteDialog.onkeydown=e=>e.stopPropagation();
  noteDialog.oncancel=e=>{if($('#noteFields').disabled)e.preventDefault()};
  noteDialog.onclose=saveDraft;
  noteForm.onsubmit=async e=>{
    e.preventDefault();
    const fields=$('#noteFields'),send=$('#sendNote'),close=$('#closeNote');
    if(fields.disabled||!activePost)return;
    const message=noteBody.value.trim(),signature=noteName.value.trim(),replyTo=noteReply.value.trim();
    if(!message){noteBody.focus();noteStatus.textContent='请先填写留言';return}
    if(replyTo&&!signature){noteName.focus();noteStatus.textContent='请同时填写署名';return}
    if(offline||document.documentElement.hasAttribute('data-preview')){
      noteStatus.textContent='本地预览不会寄送，请在正式网站留言';return;
    }
    saveDraft();
    if(navigator.onLine===false){noteStatus.textContent='网络已断开，留言尚未发送';return}
    const endpoint=new URL('moment-note',$('#letter').dataset.endpoint);
    const payload={moment:activePost.time,message,signature,mode:signature?'signed':'anonymous'};
    if(replyTo)payload.replyTo=replyTo;
    fields.disabled=send.disabled=close.disabled=true;
    noteStatus.textContent='正在寄送…';
    const waiting=setTimeout(()=>{noteStatus.textContent='等待邮件服务确认，请勿重复发送'},4000);
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),18000);
    try{
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        credentials:'omit',redirect:'error',signal:controller.signal,body:JSON.stringify(payload)});
      if(!response.ok){
        noteStatus.textContent=({400:'请检查留言、署名和邮箱格式',404:'动态已更新，请刷新后重试',429:'发送太频繁，请稍后再试'})[response.status]||'暂时无法寄送，留言已保留';
        return;
      }
      const result=await response.json();
      if(!result.ok)throw Error();
      const key=draftKey(activePost.time);
      drafts.delete(key);
      try{sessionStorage.removeItem(key)}catch{}
      activePost=null;
      noteForm.reset();
      noteDialog.close();
      const status=$('#mediaStatus');
      status.textContent='留言已提交 · 编号 '+result.receipt;
      const text=status.textContent;
      setTimeout(()=>{if(status.textContent===text)status.textContent=''},5000);
    }catch{
      const reason=controller.signal.aborted?'等待回执超时':'未收到邮件服务回执';
      noteStatus.textContent=reason+'，可能已寄出。草稿仍在，请勿重复发送。';
    }finally{
      clearTimeout(waiting);
      clearTimeout(timeout);
      fields.disabled=send.disabled=close.disabled=false;
    }
  };
  const dateIndex=$('#dateIndex'), dateYear=$('#dateYear'), dateList=$('#dateList');
  function bookAnchor(){
    const {left,right}=entries[page];
    return selectedSheet&&(selectedSheet===left||selectedSheet===right)?selectedSheet:left||right;
  }
  function gotoMoment(sheet){
    if(turn||wallTurn||travel||grab)return;
    dateIndex.close();
    if(focused){
      moments.stop();
      wallIndex=sheet.order;
      repaint(framed,wallIndex);
      frameControls();
      wake();
    }else if(reading){
      // Find the physical leaf in the current layout, including right-hand pages.
      const index=entries.findIndex(e=>e.left===sheet||e.right===sheet);
      if(index<0)return;
      selectedSheet=sheet;
      jumpTo(index);
    }
  }
  function openDates(){
    if(!moments.sheets.length||turn||wallTurn||travel||grab)return;
    const current=focused?moments.sheets[wallIndex]:bookAnchor();
    const days=new Map(), years=new Set();
    let total=0;
    for(const sheet of moments.sheets){
      if(sheet.part)continue;
      const {day}=sheet;
      years.add(day.slice(0,4));
      if(!days.has(day))days.set(day,[]);
      days.get(day).push(sheet);
      total++;
    }
    dateYear.replaceChildren(new Option('全部年份',''),...[...years].map(y=>new Option(y+' 年',y)));
    $('#dateSummary').textContent=total+' 条动态 · '+days.size+' 天　选择日期或发布时间跳转';
    function renderDates(){
      dateList.replaceChildren();
      let month='';
      for(const [day,posts] of days){
        if(!day.startsWith(dateYear.value))continue;
        const [y,m,d]=day.split('-');
        if(month!==day.slice(0,7)){
          month=day.slice(0,7);
          const h=document.createElement('h3');
          h.textContent=y+' 年 '+Number(m)+' 月';
          dateList.append(h);
        }
        const row=document.createElement('div');
        const label=document.createElement('button');
        label.textContent=Number(m)+' 月 '+Number(d)+' 日';
        label.ariaLabel=day+'，'+posts.length+' 条动态';
        label.onclick=()=>gotoMoment(posts[0]);
        const times=document.createElement('div');
        for(const sheet of posts){
          const button=document.createElement('button');
          button.textContent=sheet.clock;
          button.ariaLabel=day+' '+sheet.clock;
          if(sheet.index===current?.index)button.setAttribute('aria-current','true');
          button.onclick=()=>gotoMoment(sheet);
          times.append(button);
        }
        row.append(label,times);
        dateList.append(row);
      }
      dateList.scrollTop=0;
      dateList.querySelector('[aria-current]')?.scrollIntoView({block:'center'});
    }
    dateYear.onchange=renderDates;
    dateIndex.showModal();
    renderDates();
  }
  $('#folio').onclick=$('#frameCount').onclick=openDates;
  $('#dateClose').onclick=()=>dateIndex.close();
  dateIndex.onkeydown=e=>e.stopPropagation();
  dateIndex.onclick=e=>{
    const rect=dateIndex.getBoundingClientRect();
    if(e.target===dateIndex&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))dateIndex.close();
  };
  window.addEventListener('hashchange',()=>dateIndex.close());
  $('#newer').onclick=()=>startWallTurn(-1);
  $('#older').onclick=()=>startWallTurn(1);
  $('#leaveFrame').onclick=()=>focusFrame(false);
  $('nav a[href="#works"]').addEventListener('click',()=>focusFrame(false));
  document.addEventListener('keydown',e=>{
    if(dateIndex.open||noteDialog.open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,video'))return;
    if((reading||(focused&&moments.sheets.length))&&!travel&&!turn&&!grab&&!wallTurn&&['Home','End'].includes(e.key)){
      e.preventDefault();e.stopPropagation();
      const lastPage=e.key==='End';
      if(reading)jumpTo(lastPage?entries.length-1:0);
      else{
        moments.stop();
        wallIndex=lastPage?moments.sheets.length-1:-1;
        repaint(framed,wallIndex);frameControls();wake();
      }
      return;
    }
    if(!focused)return;
    if(e.key==='Escape')focusFrame(false);
    else if(e.target.tagName!=='VIDEO'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))
      startWallTurn(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1);
    else return;
    e.preventDefault();e.stopPropagation();
  },true);
  function jumpTo(index){
    if(travel||turn)return;
    moments.stop();page=index;refreshPages();announce();wake();
    renderer.shadowMap.needsUpdate=true;
  }
  // Combine rigid, untextured parts only within a single movable object.
  // Keep its parent as the picking target and preserve curved surface normals.
  function batchParts(root){
    root.updateWorldMatrix(true,true);
    const inverse=root.matrixWorld.clone().invert(),batches=new Map();
    root.traverse(obj=>{
      if(!obj.isMesh||obj.material.map||obj.material.transparent||!obj.castShadow)return;
      if(!batches.has(obj.material))batches.set(obj.material,[]);
      batches.get(obj.material).push(obj);
    });
    for(const [material,parts] of batches){
      if(parts.length<2)continue;
      const positions=[],normals=[];
      for(const part of parts){
        const geo=part.geometry.clone().applyMatrix4(inverse.clone().multiply(part.matrixWorld));
        const {position,normal}=geo.attributes;
        for(let i=0;i<(geo.index?.count??position.count);i++){
          const j=geo.index?geo.index.getX(i):i;
          positions.push(position.getX(j),position.getY(j),position.getZ(j));
          normals.push(normal.getX(j),normal.getY(j),normal.getZ(j));
        }
        part.parent.remove(part);
      }
      const combined=new T.BufferGeometry();
      combined.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      combined.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      put(root,combined,material,0,0,0);
    }
  }
  let watering,steam;
  function plant(){
    const pot=group(room,2.85,0,-1.99);
    prop('plant','盆栽',pot);
    pot.userData.hit='plant';
    pot.scale.setScalar(.76);
    ao(pot,1.85,1.6,0,0);
    const clay=paint(0xa6583c);
    lathe(pot,clay,[[0,0],[.39,0],[.56,.89],[.58,1.03],[.5,1.03],[.48,.81],[0,.81]],0,0,0);
    ring(pot,clay,.54,.036,0,.93,0);
    cyl(pot,coal,.49,.11,0,.94,0);
    const greens=[0x2f5036,0x5f823a,0x6c883e,0x486435,0x839747].map(color=>paint(color,{side:T.DoubleSide}));
    const foliage=group(pot,0,.97,0);
    for(let i=0;i<12;i++){
      const a=i*2.39, h=1.12+rand()*1.37, length=.45+rand()*.83;
      const branch=group(foliage);
      branch.rotation.y=a;
      const path=[[0,0,0],[length*.18,h*.6,0],[length*.68,h*.96,0],[length,h,0]];
      tube(branch,greens[0],.013,path);
      for(let j=0;j<4;j++){
        const sign=j%2?1:-1;
        const leaf=group(branch,length*(.15+.27*j),h*[.59,.82,.96,1][j],0);
        leaf.rotation.y=sign*(.42+rand()*1.05);
        leaf.rotation.z=.28+rand()*.63;
        const geo=new T.PlaneGeometry(1,1,12,4);
        const pos=geo.attributes.position;
        for(let k=0;k<pos.count;k++){
          const u=pos.getX(k)+.5,v=pos.getY(k);
          pos.setXYZ(k,u*.78,.16*Math.sin(u*PI)-.28*u*u+Math.abs(v)*.14*Math.sin(PI*u),v*.4*Math.sin(PI*u));
        }
        geo.computeVertexNormals();
        put(leaf,geo,greens[(i+j)%greens.length],0,0,0);
      }
    }
    batchParts(foliage);
    // Pivot the can around the spout so the stream always meets its tip.
    const can=group(pot,-.42,3.78,.54);
    const enamel=paint(0x427771,{roughness:.38,metalness:.2});
    cyl(can,enamel,.45,.86,-1.44,-.18,0,.52);
    ring(can,brass,.46,.035,-1.44,.25,0);
    ring(can,brass,.51,.025,-1.44,-.57,0);
    cyl(can,coal,.415,.018,-1.44,.254,0);
    tube(can,brass,.054,[[-1.78,.11,0],[-2.28,.17,0],[-2.36,-.24,0],[-1.85,-.48,0]]);
    tube(can,enamel,.085,[[-1.11,-.43,0],[-.85,-.42,0],[-.34,-.16,0],[0,0,0]]);
    cyl(can,brass,.156,.17,0,0,0,.086).rotation.z=-1.13;
    batchParts(can);
    can.traverse(o=>{
      o.castShadow=false;
      o.raycast=()=>{};
    });
    const rain=new T.InstancedMesh(new T.SphereGeometry(1,8,6),
      basic(0xadeaff,{transparent:true,opacity:.86,depthWrite:false}),36);
    rain.frustumCulled=false;
    rain.raycast=()=>{};
    pot.add(rain);
    const drop=new T.Object3D();
    can.visible=rain.visible=false;
    watering=deskEffect(3.1,(t,still)=>{
      const presence=ease(t/.42)*ease((3.1-t)/.52);
      const tilt=ease((t-.32)/.43)*ease((2.64-t)/.45);
      can.visible=rain.visible=t>0;
      can.scale.setScalar(.82*presence);
      can.rotation.z=-.72*tilt;
      foliage.rotation.z=still?0:.032*Math.sin(10*t)*ease(t-.7)*ease((3.1-t)/.75);
      let count=0;
      for(let i=0;i<36;i++){
        const age=(t-.69-i*.016)%.576;
        if(age<0||age>.5||t-age>2.1)continue;
        const p=age/.5,angle=i*2.4;
        const dx=.28+.26*Math.cos(angle),dz=-.38+.22*Math.sin(angle);
        drop.position.set(can.position.x+p*dx,can.position.y-2.78*p*p,can.position.z+p*dz);
        drop.scale.set(.024,.043+.074*p,.024);
        drop.rotation.z=Math.atan2(dx,5.56*p);
        drop.updateMatrix();
        rain.setMatrixAt(count++,drop.matrix);
      }
      rain.count=count;
      rain.instanceMatrix.needsUpdate=true;
    });
  }

  // Reuse each effect across taps, and give the render loop back to idle when done.
  function deskEffect(duration,drawEffect){
    let start=null;
    return {
      play(){start=performance.now();wake();},
      update(now){
        if(start===null)return false;
        const still=reduce.matches,age=(now-start)/1000;
        if(view!=='works'||travel||glide||age>=(still?1.2:duration)){
          start=null;
          drawEffect(0,true);
          return false;
        }
        drawEffect(still?1.54:Math.max(.001,age),still);
        return true;
      }
    };
  }

  function coffeeSteam(cup){
    // A soft cross-section on three curved strips rising from the liquid.
    const mist=texture(64,128,(c,w,h)=>{
      const across=c.createLinearGradient(0,0,w,0);
      for(const [offset,alpha] of [[0,0],[.34,.26],[.5,1],[.66,.26],[1,0]])
        across.addColorStop(offset,'rgba(255,255,255,'+alpha+')');
      c.fillStyle=across;c.fillRect(0,0,w,h);
      c.globalCompositeOperation='destination-in';
      const along=c.createLinearGradient(0,0,0,h);
      along.addColorStop(0,'transparent');along.addColorStop(.68,'white');along.addColorStop(1,'transparent');
      c.fillStyle=along;c.fillRect(0,0,w,h);
    });
    const wisps=Array.from({length:3},(_,i)=>{
      const material=basic(0xfff9ea,{map:mist,transparent:true,side:T.DoubleSide,depthWrite:false});
      const strip=put(cup,new T.PlaneGeometry(1,1,1,32),material,(i-1)*.165,.72,(i%2)*.12);
      strip.visible=strip.frustumCulled=false;
      strip.raycast=()=>{};
      return strip;
    });
    return deskEffect(4.6,t=>{
      wisps.forEach((strip,i)=>{
        const lift=t-i*.22;
        strip.visible=lift>0;
        if(!strip.visible)return;
        strip.material.opacity=.62*ease(lift/.45)*ease((4.6-t)/1.3);
        const pos=strip.geometry.attributes.position;
        for(let row=0;row<=32;row++){
          const u=1-row/32,phase=8*u-3.2*lift+i*2.2;
          const x=(.025+.092*u)*Math.sin(phase)+.12*u*u;
          const y=u*(1.33+.19*Math.sin(i*4))*ease(lift/1.55)+.42*ease(t-3.48);
          const z=.064*u*Math.cos(phase);
          const r=.05+.17*u;
          pos.setXYZ(row*2,x-r,y,z);
          pos.setXYZ(row*2+1,x+r,y,z);
        }
        pos.needsUpdate=true;
      });
    });
  }
  let lampOn=true;
  function lamp(){
    const g=group(room,lampX,0,lampZ);
    prop('lamp','台灯',g);
    g.add(bulb);
    bulb.position.set(.3,2.4,.09);
    g.userData.hit='lamp';
    ao(g,2,1.4,0,0);
    cyl(g,bronze,.51,.09,0,.06,0,.59);
    cyl(g,brass,.44,.06,0,.135,0,.5);
    cyl(g,brass,.042,2.14,0,1.18,0);
    const silk=texture(512,128,(c,w,h)=>{
      c.fillStyle='#ffdb9e'; c.fillRect(0,0,w,h);
      for(let i=0;i<40;i++){
        const shade=c.createLinearGradient(i*12.8,0,i*12.8+12.8,0);
        shade.addColorStop(0,'#73462630');shade.addColorStop(.5,'#ffc85216');shade.addColorStop(1,'#64381642');
        c.fillStyle=shade; c.fillRect(i*12.8,0,13,h);
      }
      tooth(c,w,h,14);
    });
    const shade=paint(0xffe4ab,{emissive:0xffc275,emissiveMap:silk,emissiveIntensity:1.05,map:silk,side:T.DoubleSide});
    put(g,new T.CylinderGeometry(.52,.93,1.07,80,1,true),shade,0,2.43,0);
    ring(g,brass,.932,.018,0,1.895,0);
    ring(g,brass,.52,.015,0,2.97,0);
    cyl(g,brass,.048,.62,.4,1.64,0);
    const haze=texture(192,192,c=>{
      const light=c.createRadialGradient(96,96,8,96,96,96);
      light.addColorStop(0,'#fff3a95a');light.addColorStop(.5,'#ffb04120');light.addColorStop(1,'#ffb04100');
      c.fillStyle=light;c.fillRect(0,0,192,192);
    });
    const halo=plane(g,basic(0xffffff,{map:haze,transparent:true,depthWrite:false}),4.12,3.3,.2,2.5,.7);
    return ()=>{halo.visible=!lampOn;lampOn=!lampOn; bulb.intensity=lampOn?11:0;shade.emissiveIntensity=lampOn?1.05:0;};
  }
  function mug(parent,x,z,scale=1){
    const g=group(parent,x,0,z);
    g.scale.setScalar(scale);
    g.userData.hit='cup';
    const glaze=paint(0xe4d6ad,{roughness:.36});
    ao(g,1.8,1.75,0,0);
    cyl(g,glaze,.72,.04,0,.038,0,.6);
    ring(g,glaze,.687,.03,0,.065,0);
    lathe(g,glaze,[[0,.064],[.31,.064],[.368,.137],[.435,.78],[.392,.802],[.364,.25],[0,.25]],0,0,0);
    cyl(g,paint(0x371c12,{roughness:.24}),.38,.04,0,.698,0);
    ring(g,bronze,.423,.008,0,.781,0);
    tube(g,glaze,.064,[[.401,.63,0],[.671,.65,0],[.658,.338,0],[.35,.208,0]]);
    return g;
  }

  // The platter can also be scrubbed by rotating it under the needle.
  let record,arm,sleeve,sleeveMat,labelMat,deck,previousSong=-1,changing=0,spinning=0;
  const labels=['#9f492c','#485f56','#365467','#b46a3d','#5f535f'];
  function recordPlayer(){
    deck=group(room,-3.86,0,1.86);
    deck.scale.setScalar(.88);
    deck.rotation.y=-.072;
    deck.userData.hit='play';
    ao(deck,6.1,4.8,0,0);
    for(const x of [-1.72,1.72])for(const z of [-1.32,1.32])cyl(deck,coal,.24,.146,x,.073,z);
    box(deck,wood(walnut),4.24,.348,3.38,0,.296,0);
    box(deck,bronze,4.24,.04,3.38,0,.49,0);
    box(deck,paint(0xcebea3),4.08,.05,3.22,0,.526,0);
    const patina=texture(256,64,(c,w,h)=>{
      c.fillStyle='#332c26'; c.fillRect(0,0,w,h);
      c.fillStyle='#d3ac76';c.font='italic 32px Georgia'; c.fillText('Yuanhome',43,43);
    });
    plane(deck,wood(patina),.79,.21,1.5,.306,1.696);
    cyl(deck,coal,1.457,.118,-.412,.62,0);
    cyl(deck,metal,1.46,.065,-.412,.7,0);
    cyl(deck,coal,1.446,.023,-.412,.742,0);
    record=group(deck,-.412,.758,0);
    record.userData.hit='record';
    const vinyl=texture(1024,1024,(c,w,h)=>{
      const grad=c.createConicGradient(.4,512,512);
      for(let j=0;j<2;j++){
        for(const [d,color] of [[0,'#171514'],[.11,'#424040'],[.155,'#776e62'],[.196,'#343436'],[.34,'#15151a'],[.68,'#1b1815'],[.86,'#343633'],[1,'#171514']])grad.addColorStop((j+d)/2,color);
      }
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(let i=168;i<510;i+=2){
        c.beginPath();c.arc(512,512,i,0,TAU);c.strokeStyle=i%48===0?'#0c0a09ee':'#00000065';c.stroke();
      }
    });
    const disc=put(record,new T.CircleGeometry(1.415,128),basic(0xffffff,{map:vinyl}),0,.007,0);
    disc.rotation.x=-PI/2;
    labelMat=paint(0xffffff);
    const label=put(record,new T.CircleGeometry(.475,80),labelMat,0,.014,0);
    label.rotation.x=-PI/2;
    cyl(deck,coal,.221,.165,1.472,.633,-1.018);
    cyl(deck,brass,.152,.19,1.472,.777,-1.018);
    arm=group(deck,1.472,.882,-1.018);
    arm.userData.hit='play';
    tube(arm,metal,.038,[[0,0,-.49],[0,0,1.13],[-.116,0,1.51],[-.271,-.041,1.727]]);
    const weight=cyl(arm,coal,.15,.283,0,0,-.29);
    weight.rotation.x=PI/2;
    box(arm,coal,.19,.122,.406,-.303,-.057,1.736).rotation.y=-.51;
    box(arm,brass,.052,.057,.22,-.3,-.115,1.756).rotation.y=-.51;
    const marks=texture(256,256,c=>{
      c.translate(128,128);c.fillStyle='#402a18';
      for(let i=-11;i<=11;i++){
        c.save();c.rotate(i*.2);c.fillRect(-1.7,-123,3.4,i%5?12:24);c.restore();
      }
    });
    plane(deck,basic(0xffffff,{map:marks,transparent:true,depthWrite:false}),.487,.487,1.63,.554,1.26,true);
    box(deck,coal,.018,.006,.081,1.63,.698,1.204);
    cyl(deck,bronze,.159,.095,1.63,.595,1.26);
    cyl(deck,metal,.135,.065,1.63,.663,1.26);
    cyl(deck,brass,.08,.061,1.19,.591,1.265);
    sleeve=group(room,-3.69,0,-1.54);
    sleeve.userData.hit='sleeve';
    sleeve.rotation.y=.128;
    const album=group(sleeve);
    album.rotation.x=-.111;
    box(album,ivory,2.82,2.82,.075,0,1.41,0);
    sleeveMat=paint(0xffffff);
    plane(album,sleeveMat,2.81,2.81,0,1.41,.042);
    // Home is the picture on this same standing sleeve. Its local frame supplies
    // both the focus position and the viewing normal of the close-up.
    const ink=inkFor(document.body.dataset.season);
    const image=plane(album,paint(0xffffff,{map:ink,emissiveMap:ink,emissive:0xffffff,roughness:1}),1,1,0,1.48,.046);
    const blend=plane(album,basic(0xffffff,{transparent:true,depthWrite:false}),1,1,0,1.48,.0466);
    blend.visible=false;
    lake={id:'home',paper:album,image,blend,w:2.47};
    ao(sleeve,4.2,.65,0,0);
    // Speaker and woven grille.
    const speaker=group(room,-7.24,0,-1.62);
    prop('speaker','音响',speaker);
    speaker.rotation.y=.22;
    ao(speaker,3.23,2.2,0,0);
    box(speaker,dark,1.53,2.41,1.42,0,1.21,0);
    box(speaker,coal,1.391,2.276,.04,0,1.21,.714);
    const fabric=texture(420,696,(c,w,h)=>{
      c.fillStyle='#82613e';c.fillRect(0,0,w,h);
      for(let i=0;i<h;i+=5){
        c.fillStyle='#352c23';c.fillRect(0,i,w,2);
        for(let j=0;j<w;j+=6){c.fillStyle='#c6a37d';c.fillRect(j+i%2*3,i,2,4);}
      }
      for(const [y,r] of [[192,101],[462,168]]){
        const shadow=c.createRadialGradient(210,y,r*.1,210,y,r);
        shadow.addColorStop(0,'#130f0aad');shadow.addColorStop(.89,'#21181487');shadow.addColorStop(1,'#29170716');
        c.fillStyle=shadow;c.fillRect(0,y-r,w,r*2);
      }
    });
    plane(speaker,wood(fabric),1.34,2.22,0,1.21,.74);
    box(speaker,brass,.26,.1,.026,.45,.249,.759);
    speaker.userData.hit='songs';
    updateCover();
  }
  function updateCover(){
    if(previousSong===music.index)return;
    if(previousSong!==-1)changing=reduce.matches?0:1;
    previousSong=music.index;
    const tint=labels[music.index%5], name=music.title;
    sleeveMat.map?.dispose();
    sleeveMat.map=texture(768,768,(c,w,h)=>{
      c.fillStyle='#fff4db';c.fillRect(0,0,w,h);
      c.fillStyle='#363733'; c.font='italic 64px Georgia'; c.fillText('Side '+(music.index%2?'B':'A'),46,95);
      c.font='20px Georgia'; c.fillText('YUANHOME    /    '+pad(music.index+1),505,87);
      c.font='44px Georgia, SimSun, serif';c.fillText(name,48,679,662);
      c.font='18px Georgia'; c.fillStyle=tint;c.fillText('S T E R E O      •      3 3   ⅓   R P M',51,728);
      tooth(c,w,h,13);
    });
    labelMat.map?.dispose();
    labelMat.map=texture(384,384,(c,w,h)=>{
      c.fillStyle=tint;c.fillRect(0,0,w,h);c.strokeStyle='#f8dca8';c.lineWidth=3;
      c.beginPath();c.arc(192,192,175,0,TAU);c.stroke();c.textAlign='center';c.fillStyle='#ffeaca';
      c.font='italic 46px Georgia';c.fillText('Yuanhome',192,113);
      c.font='24px Georgia, SimSun';c.fillText(name,192,273,238);
    });
    sleeveMat.needsUpdate=labelMat.needsUpdate=true;
    const artwork=window.albumCovers?.get(music.fileId);
    if(artwork){
      const map=labelMat.map, image=new Image();
      image.onload=()=>{
        if(labelMat.map!==map)return;
        const c=map.image.getContext('2d');
        c.save();
        c.beginPath();c.arc(192,192,172,0,TAU);c.clip();
        c.drawImage(image,0,0,384,384);
        c.restore();
        map.needsUpdate=true;
        wake();
      };
      image.src=artwork;
    }
  }
  function pencil(g,x,z,angle){
    const p=group(g,x,.049,z);
    p.userData.hit="pencil";
    p.rotation.y=angle;
    cyl(p,paint(0x274438),.042,1.77,0,0,0,.042,6).rotation.x=PI/2;
    cyl(p,brass,.047,.15,0,0,.864).rotation.x=PI/2;
    cyl(p,wood(oak),.045,.119,0,0,-.942,.012).rotation.x=PI/2;
    cyl(p,coal,.013,.04,0,0,-1.02,.001).rotation.x=PI/2;
    return p;
  }
  const cloth=texture(512,512,(c,w,h)=>{
    c.fillStyle='#33564c'; c.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=3){c.fillStyle='#ffde9b0c';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1);}
    tooth(c,w,h,22);
  });
  // This book, its desk accessories, the envelope and the postcard are never
  // swapped for separate room scenes. Every view uses the same world coordinates.
  let closedShadow;
  const pivot=.254;
  const hinge=group(journal,0,pivot,0);
  const binding=group(hinge,0,-pivot,0);
  const accents=group(scene);
  accents.rotation.x=-PI/2;
  const effects=window.cardAccents(T,accents);
  let lake,post,sealLid,pocket,seal,foilPen,artKey,seasonFade=1;
  const inks=new Map();
  function inkFor(view){
    if(!inks.has(view)){
      const tex=new T.CanvasTexture(views[view]);
      tex.colorSpace=T.SRGBColorSpace;
      tex.anisotropy=4;
      inks.set(view,tex);
    }
    return inks.get(view);
  }
  function makeEnvelope(x,z){
    const paper=group(room,x,0,z);
    paper.userData.hit='contact';
    box(paper,paint(0xc8a573),1.76,.044,1.04,0,.022,0);
    const stock=texture(1024,1024,(c,w,h)=>{
      const light=c.createLinearGradient(0,0,w,h);
      light.addColorStop(0,'#fff9e6');light.addColorStop(.74,'#fff5db');light.addColorStop(1,'#f3dfb9');
      c.fillStyle=light;c.fillRect(0,0,w,h);
      tooth(c,w,h,13);
    });
    const sheet=plane(paper,basic(0xffffff,{map:stock}),1,1,0,.05,0,true);
    const rule=texture(8,128,(c,w,h)=>{
      c.fillStyle='#657d8655';c.fillRect(0,h-4,w,4);
    });
    rule.wrapT=T.RepeatWrapping;
    const lines=plane(sheet,basic(0xffffff,{map:rule,transparent:true,depthWrite:false}),1,1,0,0,.001);
    const message=$('#letter textarea');
    function alignLines(){
      const lineHeight=parseFloat(getComputedStyle(message).lineHeight);
      const rows=message.clientHeight/lineHeight;
      rule.repeat.y=rows;
      rule.offset.y=1-rows-message.scrollTop/lineHeight;
      wake();
    }
    message.addEventListener('scroll',alignLines);
    const shadow=ao(paper,1.91,1.27,0,0,.065,.86);
    ao(paper,2.53,1.66,0,0);
    return {paper,sheet,shadow,w:1.54,lines,alignLines};
  }
  function stationery(){
    post=makeEnvelope(4.585,.95);
    const half=.88;
    function panel(parent,vertices,color){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geo.computeVertexNormals();
      const panel=put(parent,geo,paint(color,{side:T.DoubleSide}),0,0,0);
      return panel;
    }
    sealLid=group(post.paper,0,.073,-.52);
    pocket=group(post.paper,0,.06,.52);
    pocket.scale.z=1.04;
    // A triangular letter flap overlaps two lower folds when shut.
    panel(sealLid,[-half,0,0, 0,0,.69, half,0,0],0xf1d7aa);
    panel(pocket,[-half,0,0, -half,0,-1, 0,0,-.37],0xe3c398);
    panel(pocket,[half,0,0, 0,0,-.37, half,0,-1],0xefd2a6);
    panel(pocket,[-half,0,0, 0,0,-.37, half,0,0],0xe8c597);
    const edging=texture(1200,32,(c,w,h)=>{
      c.fillStyle='#f6dfb3';c.fillRect(0,0,w,h);
      for(let i=0;i<28;i++){
        c.save();c.translate(i*46-15,0);c.transform(1,0,-.62,1,0,0);
        c.fillStyle=i%2?'#ab4937':'#456063';c.fillRect(0,0,24,h);c.restore();
      }
      tooth(c,w,h,14);
    });
    plane(post.paper,wood(edging),1.7,.026,0,.063,.49,true);
    seal=group(post.paper,0,.075,.05);
    const wax=paint(0x972e21,{roughness:.43});
    cyl(seal,wax,.119,.034,0,.017,0,.128,32);
    ring(seal,wax,.096,.013,0,.035,0);
    ring(seal,paint(0xb24c2d),.077,.002,0,.036,0);
    const stamp=texture(128,128,c=>{
      c.font='italic 88px Georgia';c.fillStyle='#ffbf82';c.fillText('Y',32,94);
    });
    plane(seal,basic(0xffffff,{map:stamp,transparent:true,depthWrite:false}),.17,.17,0,.038,0,true);
    foilPen=pencil(room,3.56,1.64,-.065);
  }
  function framePrint(card){
    // Project the paper exactly under the native text fields at the final pose.
    const r=$(card===lake?'#home .painting':'#letter').getBoundingClientRect();
    const scale=card.w/r.width,h=r.height*scale;
    card.unit=scale;
    const dx=((width-r.width)/2-r.left)*scale;
    const dy=((height-r.height)/2-r.top)*scale;
    if(card===lake){
      card.image.scale.set(card.w,h,1);
      card.blend.scale.copy(card.image.scale);
      card.center=card.image.position.clone().add(vec(dx,-dy,0));
    }else{
      card.h=h;
      card.z=.204-h/2;
      card.center=vec(dx,.092,card.z+dy);
      const text=$('#letter textarea').getBoundingClientRect();
      card.lines.scale.set(text.width/r.width,text.height/r.height,1);
      card.lines.position.x=(text.left-r.left+text.width/2)/r.width-.5;
      card.lines.position.y=.5-(text.top-r.top+text.height/2)/r.height;
      card.alignLines();
    }
  }
  function setSeason(){
    const current=window.calendarSeason();
    if(windowSeason!==current)windowView(windowSeason=current);
    const key=document.body.dataset.season;
    if(painted){
      if(document.body.dataset.scene==='home'||reading)upgradePrint(key);
      if(reading)upgradePrint(entries[page].view);
    }
    if(key===artKey)return;
    if(artKey&&!reduce.matches&&view==='home'){
      lake.blend.material.map=inkFor(artKey);
      lake.blend.material.needsUpdate=true;
      lake.blend.material.opacity=1;
      lake.blend.visible=true;
      seasonFade=0;
    }
    artKey=key;
    lake.image.material.map=lake.image.material.emissiveMap=inkFor(key);
  }
  function coverLettering(){
    const foil=texture(540,760,(c,w,h)=>{
      c.fillStyle='#345449';c.fillRect(0,0,w,h);
      c.textAlign='center';c.fillStyle='#f4d49b';
      c.font='italic 75px Georgia';c.fillText('Journal',270,310);
      c.font='23px Georgia';c.fillText('Y U A N H A O',270,385);
      c.strokeStyle='#c4ac72';c.lineWidth=2;c.strokeRect(26,24,488,712);
      tooth(c,w,h,24);
    });
    const face=plane(binding,wood(foil),W-.04,H+.14,-W/2-.06,.01,0,true);
    face.rotation.y=PI;
  }

  // Two stationary leaves and one double-sided, deformable sheet.
  const W=2.85,H=3.85,N=54,M=22;
  const paperColor=0xfff9eb;
  const paper=()=>paint(paperColor,{roughness:1,side:T.FrontSide});
  const pageTextures=new Map();
  let left,right,front,back,turn=null,grab=null;
  function printPage(index,isLeft){
    if(painted&&reading)upgradePrint(entries[index].view);
    const entry=entries[index], key=[index,isLeft,portrait].join('-');
    if(pageTextures.has(key))return pageTextures.get(key);
    const tex=texture(1024,1384,(c,w,h)=>{
      c.fillStyle='#fffbed';c.fillRect(0,0,w,h);
      c.fillStyle='#473e31';
      const folio=pad(index*2+(isLeft?1:2));
      const ink='#3c3930',sepia='#856043';
      function type(text,x,y,font,color=ink,align='left'){
        c.font=font;c.fillStyle=color;c.textAlign=align;c.fillText(text,x,y);
      }
      const cn='Georgia, "Songti SC", "Noto Serif SC", SimSun, serif';
      const cap='25px Georgia,serif';
      const view=views[entry.view];
      if(entry.moment){
        moments.drawPage(c,entry,isLeft);
      }else if(isLeft){
        picture(c,view,84,94,849,1058,index===4?.56:[.21,.18,.88,.37][index]);
        type(entry.en,88,1263,'italic 73px Georgia');
        type('PLATE    '+pad(index+1),933,1254,cap,sepia,'right');
      }else{
        const x=portrait?93:130;
        type('Y U A N H O M E     /     J O U R N A L',x,119,cap,sepia);
        type(folio,920,119,cap,sepia,'right');
        c.fillStyle='#b6a382';c.fillRect(x,158,920-x,1.7);
        if(portrait) picture(c,view,x,195,920-x,310,.5);
        const top=portrait?621:366;
        type(entry.title,x,top,'62px '+cn);
        if(!portrait){
          type(entry.en+'   /   '+pad(index+1),x+3,258,'italic 38px Georgia',sepia);
          c.fillStyle='#ad6846';c.fillRect(x+3,443,66,4);
        }
        entry.lines.forEach((line,i)=>type(line,x,top+(portrait?105:190)+i*(portrait?71:84),'43px '+cn));
        type('♩   '+entry.song,x,1276,'italic 34px '+cn,sepia);
        type('Yuanhao',904,1276,'italic 40px Georgia',sepia,'right');
      }
      const crease=c.createLinearGradient(isLeft?w:0,0,isLeft?w-154:154,0);
      crease.addColorStop(0,'#51311c52');crease.addColorStop(.23,'#7857361d');crease.addColorStop(1,'#ffe9c500');
      c.fillStyle=crease;c.fillRect(0,0,w,h);
      tooth(c,w,h,9);
    });
    pageTextures.set(key,tex);
    return tex;
  }
  function assign(obj,i,side){
    const map=printPage(i,side);
    if(!obj.material.map)obj.material.needsUpdate=true;
    obj.material.map=map;
  }
  function sheet(reverse=false){
    const geo=new T.PlaneGeometry(W,H,N,M);
    const mat=paper();
    if(reverse){
      const uv=geo.attributes.uv;
      for(let i=0;i<uv.count;i++) uv.setX(i,1-uv.getX(i));
      mat.side=T.BackSide;
    }
    const obj=put(journal,geo,mat,0,.24,0);
    obj.frustumCulled=false;
    return obj;
  }
  let foldSpine;
  function makeSpine(){
    // Sweep the cloth between the two cover edges about the same pivot as the boards.
    const radius=pivot-.0135;
    const wrap=texture(256,1280,(c,w,h)=>{
      c.fillStyle='#24463c';c.fillRect(0,0,w,h);
      for(let i=0;i<w;i+=4){c.fillStyle='#ffdf9c11';c.fillRect(i,0,1,h);}
      c.fillStyle='#c5a575';
      for(const y of [72,89,242,1038,1191,1208]) c.fillRect(0,y,w,6);
      c.translate(w*.5,h*.5);c.rotate(PI/2);
      c.textAlign='center';c.font='italic 74px Georgia';c.fillText('Journal',0,23);
      tooth(c,w,h,19);
    });
    const bound=new T.CylinderGeometry(radius,radius,H+.21,36,1,false,PI,PI);
    const spine=put(journal,bound,wood(wrap),0,pivot,0);
    spine.rotation.x=-PI/2;
    spine.frustumCulled=false;
    const pos=bound.attributes.position;
    const arc=Array.from({length:pos.count},(_,i)=>{
      const x=pos.getX(i),z=pos.getZ(i);
      return x||z ? Math.atan2(Math.abs(x),-z) : null;
    });
    // The recessed stitching remains visible between the open leaves.
    const seam=group(journal);
    box(seam,paint(0x5b4835),.064,.032,H+.02,0,.221,0);
    const thread=paint(0xd6b884);
    for(let i=-6;i<=6;i++){
      const z=i*.29;
      tube(seam,thread,.007,[[-.037,.247,z-.012],[0,.25,z],[.037,.247,z+.012]]);
    }
    let previous=-1;
    return opening=>{
      if(previous===opening)return;
      previous=opening;
      hinge.rotation.z=-PI*(1-opening);
      spine.visible=opening<.999;
      seam.visible=opening>.88;
      // Flatten the leaves before the two halves of the text block meet.
      left.scale.y=right.scale.y=.045+.955*ease(opening/.42);
      if(!spine.visible)return;
      arc.forEach((angle,i)=>{
        if(angle===null)return;
        const a=angle*(1-opening);
        pos.setX(i,-radius*Math.sin(a));
        pos.setZ(i,-radius*Math.cos(a));
      });
      pos.needsUpdate=true;
      bound.computeVertexNormals();
    };
  }
  function buildBook(){
    closedShadow=ao(journal,8.7,5.6,0,0,.014,.91);
    const edgeMap=texture(64,192,(c,w,h)=>{
      c.fillStyle='#dfc79b';c.fillRect(0,0,w,h);
      for(let i=0;i<h;i+=3){
        c.fillStyle=rand()>.5?'#fff5d898':'#50361937';c.fillRect(0,i,w,1);
      }
    });
    const edge=wood(edgeMap);
    for(const s of [-1,1]){
      const block=s<0?binding:journal;
      const cover=box(block,wood(cloth),W+.105,.087,H+.21,s*(W+.105)/2,.057,0);
      cover.receiveShadow=true;
      box(block,edge,W-.018,.126,H-.012,s*(W/2+.014),.16,0);
      for(let i=0;i<4;i++)box(block,ivory,W,.006,H+.008*i,s*(W/2+.006*i),.229-i*.026,0);
    }
    foldSpine=makeSpine();
    coverLettering();
    box(journal,paint(0xab412a),.148,.015,.58,.22,.13,H/2+.21);
    left=sheet(true);right=sheet();front=sheet();back=sheet(true);
    binding.add(left);
    left.castShadow=right.castShadow=false;
    front.material.shadowSide=T.DoubleSide;
    back.castShadow=false;
    bend(left,1,0);bend(right,0,0);
    refreshPages();
  }
  function refreshPages(){
    const i=turn?turn.base:page;
    for(const [key,tex] of pageTextures){
      if(Math.abs(parseInt(key,10)-i)>2){tex.dispose();pageTextures.delete(key)}
    }
    assign(left,i,true);
    assign(right,turn?i+1:i,false);
    front.visible=back.visible=!!turn;
    if(turn){assign(front,i,false);assign(back,i+1,true);}
  }
  // Integrate the tangent along each row to preserve paper length. The outer
  // edge follows the grabbed corner, while the hinge stays on the spine.
  function bend(obj,p,corner,lift=0){
    const geo=obj.geometry,pos=geo.attributes.position;
    const wave=Math.sin(PI*p);
    for(let j=0;j<=M;j++){
      const v=j/M;
      let x=.026*Math.cos(PI*p),y=.002+lift;
      for(let i=0;i<=N;i++){
        const u=i/N;
        if(i>0){
          // Integrate at segment midpoints so the outer edge returns to its
          // original height instead of cutting through the underlying paper.
          const slope=.108*Math.cos(PI*(i-.5)/N)*Math.cos(PI*p);
          const curl=wave*(1.16*(.52-u)+corner*(v-.5)*u*.81);
          const angle=PI*p+curl+slope;
          x+=Math.cos(angle)*(W-.026)/N;
          y+=Math.sin(angle)*(W-.026)/N;
        }
        pos.setXYZ(j*(N+1)+i,x,y,(v-.5)*H+.084*corner*wave*u*u);
      }
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
  }
  function beginTurn(dir,corner=0){
    if(turn||page+dir<0||page+dir>=entries.length)return false;
    moments.stop();
    turn={base:dir>0?page:page-1,dir,corner,p:dir>0?0:1,target:null};
    refreshPages();
    return true;
  }
  function releasePage(commit){
    last=0;
    if(!turn)return;
    turn.from=turn.p;
    turn.target=Number(commit===(turn.dir>0));
    turn.duration=reduce.matches?0:.34+.92*Math.abs(turn.target-turn.from);
    turn.elapsed=0;
    wake();
  }
  function flip(dir){
    if(ctx.isContextLost())return flat(dir);
    if(!started||travel||!reading||!beginTurn(dir,.78))return;
    releasePage(true);
  }
  function updatePage(dt){
    if(!turn)return;
    if(turn.target!==null){
      turn.elapsed+=dt;
      const q=turn.duration?clamp(turn.elapsed/turn.duration):1;
      turn.p=turn.from+(turn.target-turn.from)*q*q*(3-2*q);
      if(q===1){
        page=turn.base+turn.target;
        turn=null;refreshPages();announce();
        return;
      }
    }
    bend(front,turn.p,turn.corner,.012);
    bend(back,turn.p,turn.corner,.012);
  }
  function readingTable(){
    buildBook();
    desk.scale.setScalar(bookSize);
    desk.position.set(1.9,0,2.59);
    journal.userData.hit='book';
    journal.position.set(1.61,0,1.48);
    journal.rotation.y=-.097;
    journal.scale.setScalar(bookSize);
    for(let i=0;i<3;i++){
      const print=group(desk,-4.42,.04+i*.032,.3-i*.49);
      print.rotation.y=.19-i*.275;
      print.userData.hit='print';
      photoOrder.push('photo'+i);
      // Saved slots run bottom to top. File numbers run top to bottom.
      const number=3-i;
      prop('photo'+i,'照片 '+number,print);
      const paper=box(print,ivory,1.81,.023,2.21,0,0,0);
      const shade=ao(print,2.85,3.13,0,0,-.025);
      const image=new Image();
      image.onload=()=>{
        // Print directly on the box's +Y face. A separate photograph plane
        // competes with the paper for depth on lower-precision mobile GPUs.
        const w=1.63,h=w*image.naturalHeight/image.naturalWidth;
        const height=h+.58, scale=Math.min(image.naturalWidth/w,renderer.capabilities.maxTextureSize/Math.max(1.81,height));
        const map=texture(Math.floor(1.81*scale),Math.floor(height*scale),c=>{
          c.fillStyle='#f6e8ca';
          c.fillRect(0,0,c.canvas.width,c.canvas.height);
          c.drawImage(image,.09*scale,.117*scale,w*scale,h*scale);
        });
        print.userData.paperHeight=height;
        paper.scale.z=height;
        shade.scale.y=(h+1.5)/3.13;
        const face=wood(map);
        face.emissiveMap=map;
        face.emissive.set(0xffffff);
        face.emissiveIntensity=0;
        print.userData.face=face;
        paper.material=[ivory,ivory,face,ivory,ivory,ivory];
        paper.castShadow=false;
        renderer.shadowMap.needsUpdate=true;
        wake();
      };
      decorationImages.desk[number-1]=image;
    }
  }

  let yaw=-.04,rise=0,zoom=1,pan=0,lookX=0,lookY=0,targetX=0,targetY=0,lights,coffee;
  let view=null,destination=null,travel=null,accentFade=0;
  const mix=(a,b,k)=>a+(b-a)*k;
  function ease(n){const k=clamp(n);return k*k*(3-2*k);}
  const bookSize=.535;
  function arrange(book,mail){
    placeProps();
    const opening=ease((book-.53)/.47);
    foldSpine(opening);
    closedShadow.scale.x=.54+.46*opening;
    closedShadow.position.x=1.35*(1-opening);
    const unseal=ease((mail-.13)/.18),flap=ease((mail-.21)/.30);
    seal.position.z=mix(.05,.344,unseal);
    seal.position.y=mix(.075,.062,unseal)+.083*Math.sin(unseal*PI);
    seal.rotation.y=-.18*unseal;
    sealLid.rotation.x=-flap*PI;
    sealLid.position.y=.073-.036*ease((mail-.45)/.06);
    // Pull the letter out through the top, lift it clear, then settle it over
    // the pocket. Leave the folded sides, airmail border and seal in view.
    const pull=ease((mail-.5)/.18),lift=ease((mail-.68)/.07),settle=ease((mail-.74)/.26);
    const length=mix(.87,post.h,settle);
    post.sheet.scale.set(post.w,length,1);
    post.sheet.position.z=mix(-.99*pull,post.z,settle);
    post.sheet.position.y=.05+.042*lift+.042*Math.sin(settle*PI);
    post.shadow.visible=lift>.45;
    post.shadow.scale.y=length/.91;
    post.shadow.position.z=post.sheet.position.z+.025;
    post.shadow.material.opacity=.84*lift;
    if(destination!=='contact')music.paperSound(-1);
    else if(view==='contact')music.paperSound(mail);
  }
  // Three sight lines across one continuous desktop.
  const zones=['works','hobbies','work'];
  let area=0, glide=null, daylight=1, dusk=0, manualLamp=false, lastMinute=-1;
  let laptop,lid,phone,screen,phoneFace,handset,litGlass,darkGlass,isOpen=false,phoneOn=false,openingAngle=0;
  const volumes=[],bots=[],prints=[],sparks=[];
  // Keep magnification independent from the horizontal pan between posters.
  let posterZoom=0, posterX=0, panStart=0, panTarget=0, panProgress=1;
  let selected=5, darkSince=0, poster=-1,photoFocus=null;
  function clockLight(){
    const date=new Date(), minute=date.getHours()*60+date.getMinutes();
    if(minute===lastMinute)return;
    lastMinute=minute;
    const hour=minute/60;
    daylight=ease((hour-5)/2.8)*ease((20-hour)/3);
    dusk=4*daylight*(1-daylight);
    outdoorTint.set(0xa6bff8).lerp(new T.Color(0xffdc9c),daylight).lerp(new T.Color(0xffaa66),dusk);
    const arc=clamp((hour-6)/12);
    sun.position.set(4+8*Math.cos(PI*arc),4.2+6*Math.sin(PI*arc),-7);
    sky.color.set(0x93b6ef).lerp(new T.Color(0xfff6e1),daylight);
    sky.groundColor.set(0xb09093).lerp(new T.Color(0xe9c498),daylight);
    if(!manualLamp&&lampOn!==(daylight<.55))lights();
    if(outside)windowView(windowSeason=window.calendarSeason());
    for(const face of [screen,phoneFace]){
      const c=face.image.getContext('2d'),mobile=face===phoneFace;
      const w=mobile?480:1024,h=mobile?960:640;
      c.fillStyle='#121419';
      c.fillRect(0,0,face.image.width,face.image.height);
      c.save();
      c.translate(mobile?24:26,mobile?36:31);
      picture(c,views[windowSeason],0,0,w,h);
      c.fillStyle='rgba(14,27,41,'+(.24+.33*(1-daylight))+')';c.fillRect(0,0,w,h);
      c.textAlign='center';c.fillStyle='#fff6dd';c.font='94px Georgia';
      c.fillText(pad(date.getHours())+':'+pad(date.getMinutes()),w/2,h*.36);
      c.font='24px serif';c.fillText((date.getMonth()+1)+' 月 '+date.getDate()+' 日   ·   星期'+'日一二三四五六'[date.getDay()],w/2,h*.45);
      if(mobile){
        c.fillStyle='#0a0b0e';
        c.beginPath();c.roundRect(173,21,134,33,16);c.fill();
      }
      c.restore();
      face.needsUpdate=true;
    }
    renderer.shadowMap.needsUpdate=true;wake();
  }
  function makeBook(i,h,color){
    const g=group(room,-5.54+i*.207,3.012,-2.96);
    g.userData.hit='volume';g.userData.index=i;
    const cloth=paint(color);
    box(g,ivory,.164,h-.047,.45,0,h/2,0);
    for(const x of [-.09,.09])box(g,cloth,.018,h,.49,x,h/2,0);
    box(g,cloth,.198,h,.035,0,h/2,.234);
    for(const y of [.09,.14,h-.09])box(g,brass,.19,.014,.009,0,y,.252);
    const title=['远山','海风','夜航','光影','花事','湖畔','小城','雨声','林间','来信','岛屿','星图','冬日'][i];
    const label=(cover)=>texture(cover?320:128,640,(c,w,H)=>{
      c.fillStyle='#'+color.toString(16);c.fillRect(0,0,w,H);
      c.fillStyle=c.strokeStyle='#ffdf9e';c.textAlign='center';
      c.strokeRect(8,8,w-16,H-16);c.font='62px serif';
      [...title].forEach((v,k)=>c.fillText(v,w/2,135+k*88));
      c.font='38px Georgia';c.fillText(pad(i+1),w/2,580);
      if(cover)for(let r=0;r<12;r++){c.beginPath();c.ellipse(w/2,391,90,34,r*.26,0,TAU);c.stroke()}
    });
    plane(g,wood(label(false)),.15,h-.34,0,h/2+.03,.253);
    plane(g,wood(label(true)),.47,h-.03,-.101,h/2,0).rotation.y=-PI/2;
    batchParts(g);
    volumes.push({g,h,t:0});
  }
  // Rounded metal shells. Keep the top and bottom planar for inset displays.
  function shellBox(parent,material,w,h,d,x,y,z,r=.065){
    const geo=new T.BoxGeometry(w,h,d,20,1,20);
    const points=geo.attributes.position;
    for(let i=0;i<points.count;i++){
      const u=points.getX(i),v=points.getZ(i);
      const cx=clamp(u,r-w/2,w/2-r),cz=clamp(v,r-d/2,d/2-r);
      const k=Math.min(1,r/Math.hypot(u-cx,v-cz));
      points.setXYZ(i,cx+(u-cx)*k,points.getY(i),cz+(v-cz)*k);
    }
    geo.computeVertexNormals();
    return put(parent,geo,material,x,y,z);
  }
  function studio(){
    const silver=paint(0xf1f5ff,{metalness:.13,roughness:.4}), black=paint(0x191d21);
    for(let i=0;i<3;i++){
      const g=group(room,7.56+1.81*i,2.22,-3.14);
      g.userData.hit='poster';g.userData.index=i;
      box(g,dark,1.69,2.42,.122,0,0,0);
      box(g,ivory,1.59,2.32,.02,0,0,.067);
      const posterImage=new Image();
      posterImage.onload=()=>{
        const {naturalWidth:w,naturalHeight:h}=posterImage;
        const map=texture(w,h,c=>c.drawImage(posterImage,0,0));
        const paper=paint(0xffffff,{map,roughness:1,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.22});
        plane(g,paper,1.5,1.5*h/w,0,0,.08);
        wake();
      };
      decorationImages.posters[i]=posterImage;
      prints.push(g);
    }
    const fill=new T.PointLight(0xffedd5,17,9.6);
    fill.position.set(7.92,3.7,2.2);
    scene.add(fill);
    // Leather writing mat with a fine stitched border.
    const mat=texture(1024,640,(c,w,h)=>{
      c.fillStyle='#374e46';c.fillRect(0,0,w,h);tooth(c,w,h,17);
      c.setLineDash([5,4]);c.strokeStyle='#c49a6e';c.strokeRect(9,9,w-18,h-18);
    });
    plane(room,wood(mat),5.09,3.18,9.34,.011,1.04,true);
    laptop=group(room,9.48,.02,1.03);laptop.userData.hit='computer';
    ao(laptop,4.6,2.9,0,.06);
    // Use the shell's existing faces so the insets cannot fight for depth.
    const deckFinish=silver.clone();
    deckFinish.map=texture(1272,840,c=>{
      c.fillStyle='#fff';c.fillRect(0,0,1272,840);
      c.beginPath();c.roundRect(412,555,448,252,23);
      c.fillStyle='#edf0f5';c.fill();
      c.lineWidth=4;c.strokeStyle='#818999';c.stroke();
    });
    shellBox(laptop,[silver,silver,deckFinish,silver,silver,silver],3.18,.09,2.1,0,.057,0);
    const keys=texture(1400,500,c=>{
      c.textAlign='center';c.fillStyle='#cec8b9';c.font='28px sans-serif';
      ['·1234567890−=⌫','⇥QWERTYUIOP[]|','⇪ASDFGHJKL:’↵','⇧ZXCVBNM,./↑⇧','fn  ⌘      ←↓→'].forEach((row,j)=>{
        [...row].forEach((key,i)=>c.fillText(key,i*100+50,j*100+59));
      });
    });
    plane(laptop,basic(0xffffff,{map:keys,transparent:true,depthWrite:false}),2.8,1.04,0,.128,-.332,true);
    const caps=group(laptop);
    for(let j=0;j<5;j++)for(let i=0;i<14;i++){
      if(j===4&&i>3&&i<10)continue;
      const space=j===4&&i===3;
      box(caps,black,space?1.38:.18,.022,.175,(i-6.5+(space?3:0))*.2,.115,-.748+j*.208);
    }
    batchParts(caps);
    lid=group(laptop,0,.156,-1.02);
    screen=texture(1076,702,()=>{});
    const display=basic(0xffffff,{map:screen});
    shellBox(lid,[silver,silver,silver,display,silver,silver],3.18,.052,2.06,0,.004,1.03);
    for(const side of [-1,1]){
      cyl(laptop,metal,.056,.44,side*1.12,.125,-1.018).rotation.z=PI/2;
    }
    ring(lid,metal,.136,.014,0,.033,1.03);
    cyl(lid,metal,.033,.006,.133,.034,.93);
    phone=group(room,7.36,.024,1.43);phone.rotation.y=-.17;phone.userData.hit='phone';
    ao(phone,1,1.64,0,0);
    phoneFace=texture(528,1032,()=>{});
    darkGlass=black;
    litGlass=basic(0xffffff,{map:phoneFace});
    handset=shellBox(phone,[metal,metal,darkGlass,metal,metal,metal],.593,.08,1.18,0,.045,0);
    box(phone,metal,.018,.028,.143,.298,.045,-.21);
    box(phone,metal,.018,.028,.18,-.298,.045,-.16);
    for(let i=0;i<2;i++){
      const g=group(room,6.69+i*1.09,0,-.77-i*.44);
      g.userData.hit='robot';g.userData.index=i;
      g.scale.setScalar(i?.7:1);
      g.rotation.y=i?-.18:.12;
      const shell=i?paint(0xc45332):ivory;
      ao(g,1.63,1.08,0,0);
      for(const side of [-1,1]){
        box(g,black,.22,.29,.39,side*.2,.16,0);
        box(g,shell,.25,.13,.45,side*.2,.092,.046);
        cyl(g,brass,.078,.375,side*.42,.54,0);
        cyl(g,black,.096,.14,side*.42,.35,0);
      }
      shellBox(g,shell,.67,.53,.47,0,.527,0);
      box(g,bronze,.34,.17,.03,0,.55,.238);
      for(let k=-1;k<=1;k++)box(g,brass,.056,.098,.015,k*.095,.55,.259);
      cyl(g,bronze,.158,.091,0,.822,0);
      const head=group(g,0,.85,0);
      shellBox(head,shell,.94,.55,.61,0,.27,0);
      shellBox(head,black,.81,.385,.06,0,.28,.3,.021);
      for(const s of [-1,1]){
        cyl(head,brass,.115,.085,.494*s,.25,0).rotation.z=PI/2;
        cyl(head,basic(i?0xffcc73:0x83e0d4),.063,.024,.18*s,.29,.34).rotation.x=PI/2;
      }
      cyl(head,brass,.015,.24,.26,.65,0);cyl(head,bronze,.053,.075,.26,.79,0);
      bots.push({g,head,t:0});
    }
    const glow=texture(96,96,c=>{
      const grad=c.createRadialGradient(48,48,0,48,48,48);
      grad.addColorStop(0,'#fffde1');grad.addColorStop(.11,'#ffeb9c');grad.addColorStop(.29,'#ffb94170');grad.addColorStop(1,'#ffbf3300');
      c.fillStyle=grad;c.fillRect(0,0,96,96);
    });
    for(let i=0;i<26;i++)sparks.push(plane(room,basic(0xffffff,{map:glow,transparent:true,depthWrite:false}),.27,.27,0,0,0));
  }

  function moveStudio(dt,now){
    let moving=false;
    if(glide){
      glide.t+=dt/glide.duration;
      if(glide.t>=1||reduce.matches){area=glide.to;glide=null}
    }
    const approach=(v,end,speed)=>{
      const next=reduce.matches?end:v+clamp(end-v,-dt*speed,dt*speed);
      if(v!==next){moving=true;renderer.shadowMap.needsUpdate=true}
      return next;
    };
    if(blind!==blindGoal)positionBlind(approach(blind,blindGoal,1.35));
    openingAngle=approach(openingAngle,Number(isOpen),.86);
    lid.rotation.x=-1.91*ease(openingAngle);
    handset.material[2]=phoneOn?litGlass:darkGlass;
    const speaking=visiting||welcome.open;
    const daily=area===0&&!glide;
    visit=approach(visit,speaking?1:0,1.15);
    bots.forEach(({head,g},i)=>{
      const b=bots[i];b.t=approach(b.t,0,.72);
      head.rotation.y=.23-i*.63+Math.sin(b.t*TAU)*1.12;
      head.rotation.z=.085-i*.19+Math.sin(b.t*PI)*.22;
      g.position.y=.19*Math.sin(b.t*PI)**2;
      if(i===0){
        const t=ease(visit),hop=Math.sin(visit*PI);
        const shift=daily&&speaking;
        if(shift||!visit)b.guest=shift;
        if(b.guest){
          g.position.x=mix(6.69,portrait?.23:Math.min(3.45,width/height*1.92),t);
          g.position.z=mix(-.77,3.08,ease(visit*1.55));
          g.position.y+=hop*.81;
          g.scale.setScalar(1-.21*t);
        }else{
          g.position.set(6.69,g.position.y,-.77);g.scale.setScalar(1);
        }
        head.rotation.x=-.31*t;
        head.rotation.y-=t*(b.guest?.62:.2);
        head.rotation.z-=.24*t;
      }
    });
    if(poster>=0){
      const x=prints[poster].position.x;
      if(x!==panTarget){
        panStart=posterX;
        panTarget=x;
        panProgress=posterZoom?0:1;
      }
      panProgress=approach(panProgress,1,1.65);
      posterX=mix(panStart,panTarget,ease(panProgress));
    }
    posterZoom=approach(posterZoom,poster>=0?1:0,.83);
    if(photoFocus){
      photoFocus.t=approach(photoFocus.t,photoFocus.closing?0:1,1/travelTime.frame);
      if(!photoFocus.t&&photoFocus.closing){
        stackPhoto(photoFocus.id,false);
        photoFocus=null;
      }
    }
    for(const [i,{g,h}] of volumes.entries()){
      const v=volumes[i];
      v.t=approach(v.t,view==='shelf'&&destination==='shelf'&&i===selected&&!volumes.some(other=>other!==v&&other.t>.05)?1:0,1.52);
      const t=ease(v.t),k=ease((v.t-.48)/.52);
      g.position.z=-2.96+t*.99;
      g.position.y=3.012+k*(.91-h*.5);
      g.rotation.y=k*PI/2;
    }
    const glow=darkSince&&!lampOn&&!mainOn&&view==='works'&&now-darkSince>3600;
    sparks.forEach((s,i)=>{
      s.visible=!!glow;
      if(!glow)return;
      const t=reduce.matches?2:(now-darkSince-3600)/1000;
      s.position.set(-4.6+i*.61+.12*Math.cos(t+i),.22+.19*Math.sin(t*.61+i*34),2.93+.47*Math.sin(i*12+t*.43));
      s.quaternion.copy(lens.quaternion);
      s.material.opacity=ease(t/1.6)*(.56+.44*Math.sin(i*76+t*1.68));
    });
    return moving||glide||(glow&&!reduce.matches);
  }
  function chooseArea(id){
    const next=Math.max(0,zones.indexOf(id));
    if(next===(glide?.to??area))return;
    // Start at the actual dragged/zoomed pose, including interrupted glides.
    const from=view?hubPose():null;
    yaw=-.04;pan=rise=0;zoom=1;poster=-1;
    if(!view||reduce.matches||document.hidden){area=next;glide=null}
    else{
      const duration=1.35+.72*clamp(Math.abs(from.x-[0,8.72,9.32][next])/8);
      // Carry velocity into a new destination when another tab is clicked mid-flight.
      glide={t:0,from,to:next,duration,initial:glide?.velocity||{},velocity:{}};
    }
  }
  function handleObject(type,index){
    if(type==='plant')watering.play();
    if(type==='cup')steam.play();
    if(type==='computer')isOpen=!isOpen;
    if(type==='phone')phoneOn=!phoneOn;
    if(type==='robot'){
      bots[index].t=1;
      if(index===0&&welcome.open)welcome.close();
    }
    if(type==='poster'){
      if(poster!==index)music.playFilm(index);
      if(document.body.dataset.scene==='works')location.hash='hobbies';
      else poster=poster===index?-1:index;
    }else poster=-1;
    if(type==='volume'){
      if(view==='shelf'&&selected===index)location.hash='works';
      else {selected=index;location.hash='shelf'}
    }else if(view==='shelf')location.hash='works';
    if(type==='lamp'){
      manualLamp=true;lights();music.lightSound(lampOn,true);
      darkSince=lampOn?0:performance.now();
      if(!lampOn)setTimeout(wake,3680);
    }
  }
  document.addEventListener('keydown',e=>{
    if(e.target.closest('#music,#songbook,#dateIndex,#momentNote'))return;
    if(photoFocus&&e.key==='Escape'){photoFocus.closing=true;wake()}
    if(poster!==-1&&e.key==='Escape'){poster=-1;wake()}
    if(document.body.dataset.scene!=='shelf')return;
    if(e.key==='Escape')location.hash='works';
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();selected=(selected+(e.key==='ArrowLeft'?12:1))%13;wake();
    }
  },true);

  function hubPose(){
    const dist=Math.max(12.6,portrait?10.4*height/width:(18.3+1.85*ease((1.91-width/height)/.34))*height/width)/zoom;
    const az=yaw+.056*lookX,el=.49+rise+lookY*.028;
    const x=portrait?-.12+pan:-.22-.21*ease((1.87-width/height)/.38);
    const poses=[{x,y:1.22,z:.4,az,el,dist,fov:37},
      {x:8.72,y:1.1,z:-.54,az:az-.18,el:el-.105,dist:Math.max(9.64,9.12*height/width)/zoom,fov:38},
      {x:9.32,y:.81,z:.88,az:az+.12,el:el+.234,dist:Math.max(6.92,6.8*height/width)/zoom,fov:36}];
    if(!glide&&area!==0){
      if(posterZoom>0){
        const t=ease(posterZoom);
        for(const pose of poses.slice(1)){
          const close={x:posterX,y:2.22,z:prints[0].position.z+.08,az:0,el:0,dist:Math.max(4.65,3.69*height/width),fov:36};
          for(const k in pose)pose[k]=mix(pose[k],close[k],t);
        }
      }
    }
    for(const id of photoOrder){
      const {face}=props.get(id).model.userData;
      if(!face)continue;
      const focus=photoFocus?.id===id?ease(photoFocus.t):0;
      face.color.setScalar(1-focus);
      face.emissiveIntensity=focus;
    }
    if(photoFocus){
      const {model,pivot}=props.get(photoFocus.id);
      const {x,y,z}=model.getWorldPosition(vec());
      const span=Math.max((model.userData.paperHeight||2.21)*bookSize*1.48,1.23*height/width);
      const close={x,y,z,az:model.rotation.y+pivot.rotation.y,el:PI/2,dist:span/(2*Math.tan(PI/12)),fov:30};
      for(const k in close)poses[0][k]=mix(poses[0][k],close[k],ease(photoFocus.t));
    }
    const zone=glide?.to??area;
    const pose=poses[zone];
    if(portrait&&zone)pose.x+=clamp(pan,-1.8,1.8);
    if(glide){
      const t=glide.t,s=ease(t);
      for(const k in pose){
        const start=glide.from[k],delta=pose[k]-start;
        const tangent=(glide.initial[k]||0)*glide.duration;
        // Fade incoming speed quickly on reversals so the lens stays above the desk.
        const slope=delta*tangent<0?.22:1;
        const v=tangent*slope;
        pose[k]=start+delta*s+v*t*(1-t)**2;
        glide.velocity[k]=(6*delta*t*(1-t)+v*(1-t)*(1-3*t))/glide.duration;
      }
    }
    return pose;
  }
  function destinationPose(id){
    if(id==='shelf')return {x:-4.3,y:3.8,z:-2.52,el:.065,az:0,dist:Math.max(4.47,5.45*height/width),fov:34};
    if(id==='frame'){
      const {x,y,z}=framed.getWorldPosition(vec()),fov=31;
      const span=Math.max(3.18,2.41*height/width);
      return {x,y,z,dist:span/(2*Math.tan(fov*PI/360)),az:0,el:0,fov};
    }
    if(id==='about'){
      const full=(portrait?Math.max(5.32,3.34*height/width):Math.max(5.42,7.48*height/width))*bookSize;
      const fov=20;
      const {x,y,z}=journal.localToWorld(vec(portrait?W/2:0,.13/bookSize,-.02/bookSize));
      return {x,y,z,
        dist:full/(2*Math.tan(fov*PI/360)),az:journal.rotation.y+props.get('book').pivot.rotation.y,el:1.463,fov};
    }
    const card=id==='home'?lake:post;
    const upright=card===lake;
    const {x,y,z}=card.paper.localToWorld(card.center.clone());
    const fov=26;
    return {x,y,z,dist:card.unit*height/(2*Math.tan(fov*PI/360)),
      az:upright?sleeve.rotation.y+props.get('album').pivot.rotation.y:props.get('letter').pivot.rotation.y,
      el:upright?-card.paper.rotation.x:PI/2,fov};
  }
  const travelTime={shelf:1.75,frame:1.85,home:2.15,about:2.85,contact:2.95};
  function startRoute(next){
    // Each close-up has a path to the listening position. Switching between
    // two close-ups first returns to that position, even mid-gesture.
    if(next===destination&&view)return;
    destination=next;
    const first=!view||reduce.matches||document.hidden;
    if(first){view=next;travel=null;}
    else{
      const from=travel?.amount??(view==='works'?0:1);
      if(!from||view==='works')view=next;
      const to=view===next&&next!=='works'?1:0;
      travel=from===to?null:{from,to,amount:from,elapsed:0,duration:Math.abs(to-from)*travelTime[view]};
    }
    document.body.classList.toggle('travelling',!!travel);
  }
  function setResolution(){
    // Use native density for the print and a smaller buffer during camera travel.
    const steady=!travel&&!glide&&(!grab||grab.type==='print'||grab.type==='photoZoom');
    const detail=steady&&(compact||view==='home'||photoFocus?.t===1);
    const mobileBudget=view==='home'?3100000:2400000;
    const pixels=detail?(compact?mobileBudget:7000000):(compact?1450000:2800000);
    const ratio=Math.min(detail?3:2,Math.max(devicePixelRatio,1.2),Math.sqrt(pixels/(width*height)));
    if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio)){
      renderer.setDrawingBufferSize(width,height,ratio);
    }
  }
  function advanceRoute(dt){
    if(!travel)return;
    travel.elapsed+=dt;
    const p=reduce.matches?1:clamp(travel.elapsed/travel.duration);
    travel.amount=mix(travel.from,travel.to,p);
    if(p<1)return;
    if(travel.to===0&&destination!=='works'){
      view=destination;
      travel={from:0,to:1,amount:0,elapsed:0,duration:travelTime[view]};
      effects.size(view,width,height);
    }else{
      view=destination;
      travel=null;
      document.body.classList.remove('travelling');
      effects.size(view,width,height);
    }
  }
  function camera(){
    const p=travel?.amount??(view==='works'?0:1);
    const book=view==='about'?p:0,mail=view==='contact'?p:0;
    arrange(book,mail);
    const hub=hubPose(),end=view==='works'?hub:destinationPose(view);
    // Rise above the taller props before traversing the table.
    const upright=view==='home';
    const closeup=upright?ease((p-.48)/.45):0;
    lake.image.material.color.set(0xf3e4d4).multiplyScalar(1-closeup);
    lake.image.material.emissiveIntensity=closeup;
    const reach=view==='about'?.59:upright?.84:.72;
    const over=ease(p/reach),pitch=ease(p/.82);
    const target=vec(mix(hub.x,end.x,over),mix(hub.y,end.y,over),mix(hub.z,end.z,over));
    if(view==='contact')target.z-=.29*ease((p-.51)/.22)*(1-ease((p-.78)/.19));
    const az=mix(hub.az,end.az,pitch),el=mix(hub.el,end.el,pitch);
    const d=mix(hub.dist,end.dist,ease(view==='contact'?(p-.22)/.78:p));
    lens.fov=mix(hub.fov,end.fov,pitch);
    // Reserve precision for thin layers on the record, sleeve, book and letter.
    lens.near=clamp(d*.12,.04,1.1);
    // Look beneath overhanging leaves once the envelope is fully open.
    if(mail>.72)lens.near=mix(lens.near,Math.max(lens.near,d-.45),ease((mail-.72)/.25));
    lens.far=Math.max(40,d+22);
    lens.updateProjectionMatrix();
    lens.position.set(target.x+Math.sin(az)*Math.cos(el)*d,target.y+d*Math.sin(el),target.z+Math.cos(az)*Math.cos(el)*d);
    if(photoFocus&&view==='works'){
      const t=ease(photoFocus.t);
      lens.up.set(-Math.sin(az)*t,1-t,-Math.cos(az)*t);
    }else if(upright||view==='frame'||view==='shelf')lens.up.set(0,1,0);
    else lens.up.set(-Math.sin(az)*pitch,1-pitch,-Math.cos(az)*pitch);
    lens.lookAt(target);lens.updateMatrixWorld();
    const readable=view==='contact'||view==='shelf'?ease(p):book;
    const shade=blind*(1-readable)*mix(1,.25,ease((hub.x-3)/5));
    sky.intensity=mix(.93+.46*daylight,1.85,readable)*(1-.16*shade)+(view==='frame'?1.05*ease(p):0);
    sun.color.copy(outdoorTint).lerp(readingTint,readable);
    sun.intensity=mix(.64+2.17*daylight,1.49,readable)*(1-.62*shade);
    bulb.intensity=lampOn?11*(1-book):0;
    const power=brightness*(1-.57*readable)*(1-.55*daylight);
    ceiling.intensity=1.55*power;
    overhead.intensity=44*power;
    accentFade=ease((p-.84)/.16);
    accents.visible=accentFade>0&&view==='home';
    if(accents.visible){
      const u=lake.unit;
      accents.quaternion.copy(lens.quaternion);
      accents.position.set(-width*u/2,-height*u/2,.001).applyQuaternion(lens.quaternion).add(target);
      accents.scale.set(u,u,.000006);
    }
  }
  const readingTint=new T.Color(0xffefdb),outdoorTint=new T.Color();
  function projectPoint(surface,u,v){
    let point;
    if(surface===framed)point=vec((u-.5)*1.82,(.5-v)*2.10,0);
    else{
      const attr=surface.geometry.attributes.position;
      const i=(surface===left?1-u:u)*N,j=v*M;
      const col=Math.min(N-1,Math.floor(i)),line=Math.min(M-1,Math.floor(j));
      const k=line*(N+1)+col;
      const vertex=n=>vec().fromBufferAttribute(attr,n);
      const row=n=>vertex(n).lerp(vertex(n+1),i-col);
      point=row(k).lerp(row(k+N+1),j-line);
    }
    surface.localToWorld(point).project(lens);
    return {x:(point.x+1)*width/2,y:(1-point.y)*height/2};
  }
  function selectMedia({box,sheet,surface}){
    moments.stop();
    if(box?.item.movie){
      moments.play(box,(u,v)=>projectPoint(surface,u,v));return;
    }
    if(sheet?.large||box&&sheet.media.length>1){
      sheet.large=sheet.large?null:box.item;mediaChanged();
    }
  }
  const hitPoint=e=>{
    ray.setFromCamera(new T.Vector2(e.clientX/width*2-1,1-e.clientY/height*2),lens);
    if(focused){
      const hit=ray.intersectObject(framed)[0],sheet=moments.sheets[wallIndex];
      if(!hit)return {type:'outside'};
      return {type:'calendar',sheet,surface:framed,box:moments.pick(sheet,hit.uv.x,1-hit.uv.y,true)};
    }
    if(photoFocus)return {type:'photoZoom'};
    if(reading){
      const item=ray.intersectObjects([desk,foilPen,journal],true).find(h=>!h.object.material.transparent&&h.object.visible);
      let movable=item?.object;
      while(movable&&!movable.userData.prop)movable=movable.parent;
      if(movable&&movable!==journal)return {type:movable.userData.hit,key:movable.userData.prop};
      const point=ray.ray.intersectPlane(new T.Plane(vec(0,1,0),-.13),vec());
      if(point)journal.worldToLocal(point);
      if(!point || Math.abs(point.x)>W+.14||Math.abs(point.z)>H/2+.14)return {type:'desk'};
      const dir=portrait ? (point.x<W*.27?-1:1) : Math.sign(point.x)||1;
      const hit=ray.intersectObjects([left,right])[0],surface=hit?.object;
      const sheet=surface===left?entries[page].left:entries[page].right;
      return {type:'page',dir,z:point.z,sheet,surface,box:hit&&moments.pick(sheet,hit.uv.x,1-hit.uv.y,false)};
    }
    const editing=editor?.active();
    const hit=ray.intersectObjects([room,journal,desk],true)
      .find(h=>!h.object.material.transparent&&h.object.visible);
    let obj=hit?.object;
    if(editing){
      while(obj&&!obj.userData.prop)obj=obj.parent;
      if(obj)return {type:'layout',key:obj.userData.prop};
    }
    obj=hit?.object;
    while(obj&&!obj.userData.hit)obj=obj.parent;
    // Enlarge the pulls for touch without stealing taps on the foreground plant.
    if(!obj&&view==='works'&&!area){
      for(const {knob} of pulls){
        const p=knob.getWorldPosition(vec()).project(lens);
        if(Math.abs(p.z)<=1&&Math.hypot((p.x+1)*width/2-e.clientX,(1-p.y)*height/2-e.clientY)<22)
          return {type:'blind'};
      }
    }
    return {type:obj?.userData.hit||'room',index:obj?.userData.index,key:obj?.userData.prop};
  };
  function pullHeight(){
    return ray.ray.intersectPlane(new T.Plane(vec(0,0,1),-cordZ),vec())?.y;
  }
  function platterAngle(){
    const point=ray.ray.intersectPlane(new T.Plane(vec(0,1,0),-.77*deck.scale.y),vec());
    if(!point)return 0;
    const local=deck.worldToLocal(point);
    return Math.atan2(local.z,local.x+.412);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(grab||turn||travel||glide||wallTurn||(e.button!==0&&!(editor?.active()&&e.button===2)))return;
    const hit=hitPoint(e);
    canvas.setPointerCapture(e.pointerId);
    grab={...hit,pan,id:e.pointerId,x:e.clientX,y:e.clientY,yaw,rise,angle:platterAngle(),time:music.audio.currentTime,moved:false};
    if(['book','print','pencil','cup'].includes(hit.type)&&!editor?.editing()){
      const {pose}=props.get(hit.key);
      const delta=offsets.get(hit.key)||vec();
      grab.plane=new T.Plane(vec(0,1,0),-({book:.25,print:.03,pencil:.05,cup:.35})[hit.type]);
      grab.start=ray.ray.intersectPlane(grab.plane,vec());
      grab.origin=vec(pose[0]+delta.x,0,pose[1]+delta.z);
      grab.previous=delta;
      targetX=lookX;targetY=lookY;
    }
    if(hit.type==='blind'){
      grab.pullY=pullHeight();
      grab.level=blindGoal=blind;
      targetX=lookX;targetY=lookY;
    }
    if(hit.type==='layout'){
      targetX=lookX;targetY=lookY;
      editor.begin(hit.key,e,ray.ray);
    }
    canvas.style.cursor=hit.type==='blind'?'ns-resize':'grabbing';
    wake();
  });
  const speakerHint=$('#speakerHint');
  const hideSpeakerHint=()=>{speakerHint.hidden=true;};
  canvas.addEventListener('pointerleave',hideSpeakerHint);
  canvas.addEventListener('pointerdown',hideSpeakerHint);
  window.addEventListener('blur',hideSpeakerHint);
  window.addEventListener('hashchange',hideSpeakerHint);
  canvas.addEventListener('pointermove',e=>{
    if(travel||glide)return hideSpeakerHint();
    if(!grab){
      const hit=hitPoint(e);
      speakerHint.hidden=hit.type!=='songs'||e.pointerType==='touch';
      if(!speakerHint.hidden){
        speakerHint.style.left=Math.min(e.clientX+14,width-speakerHint.offsetWidth-8)+'px';
        speakerHint.style.top=Math.max(8,e.clientY-42)+'px';
      }
      canvas.style.cursor=hit.box?'pointer':({layout:'grab',blind:'ns-resize',calendar:'grab',page:'grab',desk:'default',room:'grab',record:'grab',cup:'grab',pencil:'grab',book:'grab',print:'grab',photoZoom:'zoom-out',sleeve:'ew-resize'})[hit.type]||'pointer';
      if(!reading&&!reduce.matches&&!editor?.active()){
        targetX=e.clientX/width*2-1;
        targetY=e.clientY/height*2-1;
        wake();
      }
      return;
    }
    if(grab.id!==e.pointerId)return;
    const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
    if(!grab.moved&&Math.hypot(dx,dy)<5)return;
    if(!grab.moved&&grab.type==='print'&&grab.start)stackPhoto(grab.key,true);
    grab.moved=true;
    if(view==='shelf')return;
    if(focused){
      const distance=Math.abs(dy)>Math.abs(dx)?-dy:-dx;
      if(!wallTurn)startWallTurn(distance>0?1:-1,true);
      if(wallTurn){
        const amount=clamp(distance*wallTurn.dir/Math.min(height*.56,width*.8));
        wallTurn.t=wallTurn.dir>0?amount*.84:1-amount*.84;
      }
    }else if(grab.type==='layout'){
      ray.setFromCamera(new T.Vector2(e.clientX/width*2-1,1-e.clientY/height*2),lens);
      editor.drag(ray.ray,dx);
    }else if(grab.type==='photoZoom'){
      return;
    }else if(grab.start){
      ray.setFromCamera(new T.Vector2(e.clientX/width*2-1,1-e.clientY/height*2),lens);
      const point=ray.ray.intersectPlane(grab.plane,vec());
      if(!point)return;
      const {key,origin,start}=grab,{pose}=props.get(key);
      const x=clamp(origin.x+point.x-start.x,-9,13);
      const z=clamp(origin.z+point.z-start.z,-1.65,5.1);
      if(clearSpot(key,x,z))offsets.set(key,vec(x-pose[0],0,z-pose[1]));
    }else if(grab.type==='page'){
      if(!turn){
        const dir=portrait?(dx<0?1:-1):grab.dir;
        if(!beginTurn(dir,clamp(grab.z/(H*.5),-1,1)))return;
      }
      const drag=clamp(-dx*turn.dir/(portrait?width*.8:Math.min(width*.73,height*1.07)));
      turn.p=turn.dir>0?drag:1-drag;
      turn.corner=clamp(grab.z*2/H+dy/height,-1,1);
    }else if(grab.type==='record'){
      ray.setFromCamera(new T.Vector2(e.clientX/width*2-1,1-e.clientY/height*2),lens);
      const a=platterAngle();
      const delta=Math.atan2(Math.sin(a-grab.angle),Math.cos(a-grab.angle));
      record.rotation.y-=delta;
      grab.angle=a;
      grab.time+=delta*5;
      music.seek(grab.time);
    }else if(grab.type==='blind'){
      ray.setFromCamera(new T.Vector2(e.clientX/width*2-1,1-e.clientY/height*2),lens);
      const y=pullHeight();
      if(y!=null&&grab.pullY!=null)positionBlind(blindGoal=clamp(grab.level+(grab.pullY-y)/2.54));
    }else if(grab.type==='sleeve'){
      sleeve.rotation.y=.128+clamp(dx/width*2,-.27,.21);
    }else if(!reading){
      if(portrait)pan=clamp(grab.pan-dx/width*6.1,-5.32,6.12);
      else yaw=clamp(grab.yaw-dx/width*1.12,-.49,.49);
      rise=clamp(grab.rise+dy/height*.82,-.18,.39);
    }
    wake();
  });
  function release(e){
    if(!grab||e.pointerId!==grab.id)return;
    const held=grab,{type,moved,x,dir,box,sheet}=held;
    const cancelled=e.type!=='pointerup';
    grab=null;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    canvas.style.cursor='grab';
    if(type==='sleeve')sleeve.rotation.y=.128;
    renderer.shadowMap.needsUpdate=true;
    if(cancelled&&held.start)offsets.set(held.key,held.previous);
    if(type==='photoZoom'){
      if(!cancelled&&photoFocus)photoFocus.closing=true;
    }else if(type==='print'&&!moved&&!cancelled&&!editor?.editing()&&!reading){
      stackPhoto(held.key,true);
      photoFocus={id:held.key,t:0};
    }else if(type==='layout'){
      editor.end(cancelled);
    }else if(type==='blind'){
      if(!cancelled&&!moved)toggleBlind();
    }else if(focused){
      if(wallTurn)settleCalendar(!cancelled&&(wallTurn.dir>0?wallTurn.t>.22:wallTurn.t<.78));
      else if(!moved&&!cancelled){
        if(type==='outside')focusFrame(false);
        else if(box?.item.movie||sheet?.large||(box&&sheet.media.length>1))selectMedia(held);
        else startWallTurn(wallIndex<0||x>width/2?1:-1);
      }
    }else if(turn)releasePage(!cancelled&&(turn.dir>0?turn.p>.29:turn.p<.71));
    else if(!cancelled){
      if(view==='shelf'){
        if(!moved)handleObject(type==='volume'?type:'room',held.index);
        else if(Math.abs(e.clientX-x)>30)selected=(selected+(e.clientX<x?1:12))%13;
      }else if(type==='sleeve'){
        if(!moved)location.hash='home';
        else if(Math.abs(x-e.clientX)>30)music.skip(e.clientX-x>30?-1:1);
      }else if(!moved){
        if(type==='page'){
          if(box?.item.movie||sheet?.large||(box&&sheet.media.length>1))selectMedia(held);
          else flip(dir);
        }
        if(type==='songs')music.openSongs();
        if(type==='play'||type==='record')music.toggle();
        handleObject(type,held.index);
        if(type==='book')location.hash='about';
        if(type==='frame')focusFrame(true);
        if(type==='contact')location.hash='contact';
      }
    }
    wake();
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>canvas.addEventListener(name,release));
  canvas.addEventListener('wheel',e=>{
    if(focused){e.preventDefault();if(Math.abs(e.deltaY)>12)startWallTurn(Math.sign(e.deltaY));return}
    if(photoFocus||reading||travel||glide||view!=='works')return;
    e.preventDefault();
    zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.86,1.4);wake();
  },{passive:false});
  canvas.addEventListener('dblclick',e=>{
    if(!travel&&!glide&&!reading&&hitPoint(e).type==='room'){zoom=1;pan=yaw=rise=0;wake();}
  });
  canvas.onkeydown=e=>{
    if(reading)return;
    if(e.code==='KeyB'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&view==='works'&&!area&&!travel&&!glide)toggleBlind();
    if(e.key==='Enter'&&zones.indexOf(document.body.dataset.scene)>0){isOpen=!isOpen;wake();return}
    if(e.key==='Enter'&&!travel&&view==='works'){focusFrame(true);return}
    if(e.key===' '){e.preventDefault();music.toggle();}
    if(e.key==='Home'){zoom=1;pan=yaw=rise=0;}
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault();zoom=clamp(zoom+(e.key==='ArrowUp'?.08:-.08),.86,1.4);
    }
    wake();
  };
  function draw(now){
    frameId=0;
    if(!active||document.hidden||ctx.isContextLost())return;
    const dt=last?clamp((now-last)/1000,0,.08):.016;
    const cameraDt=Math.min(dt,.034);
    last=now;
    const follow=1-Math.exp(-dt*6);
    lookX+=(targetX-lookX)*follow;
    lookY+=(targetY-lookY)*follow;
    if((travel&&(view==='about'||view==='contact'))||turn||grab)renderer.shadowMap.needsUpdate=true;
    advanceRoute(cameraDt);
    const studioMotion=moveStudio(cameraDt,now);
    const breeze=calendarBreeze(now);
    const pouring=watering.update(now),steaming=steam.update(now);
    const goal=Number(mainOn);
    brightness+=clamp(goal-brightness,-cameraDt*1.7,cameraDt*1.7);
    if(reduce.matches)brightness=goal;
    if(!travel&&!glide&&changedMedia.size)updatePrints();
    setResolution();
    if(travel)sleeve.position.y=0;
    camera();
    greet();
    if(!travel&&reading)updatePage(dt);
    if(wallTurn)updateCalendar(dt);
    moments.position();
    if(seasonFade<1){
      seasonFade=Math.min(1,seasonFade+dt/1.15);
      lake.blend.material.opacity=1-ease(seasonFade);
      lake.blend.visible=seasonFade<1;
    }
    if(accents.visible)effects.tick(dt,accentFade);
    const playing=music.playing;
    if(!accents.visible && (travel||view!=='contact')){
      updateCover();
      if(changing>0 || Math.abs(Number(playing)-spinning)>.001)renderer.shadowMap.needsUpdate=true;
      spinning+=(Number(playing)-spinning)*(reduce.matches?1:follow);
      if(!reduce.matches&&grab?.type!=='record')record.rotation.y-=spinning*dt*TAU/6; // One visual revolution every six seconds.
      const progress=music.audio.currentTime/(music.audio.duration||1);
      arm.rotation.y=-.02-spinning*(.36+progress*.31);
      arm.rotation.x=-.025*spinning-.09*Math.sin(spinning*PI);
      changing=Math.max(0,changing-dt*1.75);
      sleeve.position.y=travel?0:.28*Math.sin(changing*PI);
    }
    renderer.render(scene,lens);
    if(!document.body.classList.contains('has-room')){
      document.body.classList.add('has-room','three-ready');
      window.sceneStatus();
      if(!painted)requestAnimationFrame(()=>requestAnimationFrame(afterPaint));
    }
    const roomMoving=view==='works'&&(changing>0||Math.abs(spinning-Number(playing))>.001||(playing&&!reduce.matches));
    if(breeze||visiting||brightness!==goal||studioMotion||pouring||steaming||travel||wallTurn?.to!=null||turn?.target!=null||seasonFade<1||roomMoving||
      (accents.visible&&!reduce.matches)||
      Math.abs(targetX-lookX)+Math.abs(targetY-lookY)>.001)wake();
  }
  function wake(){
    if(active&&!frameId)frameId=requestAnimationFrame(draw);
  }
  function resize(){
    if(!started)return;
    if(document.body.dataset.scene!=='works')focused=false;
    const route=document.body.dataset.scene;
    loadRoomDetails();
    if(photoFocus&&route!=='works')photoFocus.closing=true;
    chooseArea(route);
    const id=focused?'frame':zones.includes(route)?'works':route;
    frameControls();
    const redirected=destination!==id||!!glide;
    active=true;canvas.hidden=false;
    reading=id==='about';
    const resized=width!==canvas.clientWidth||height!==canvas.clientHeight;
    if(redirected||resized){
      if(turn&&!resized){turn=null;refreshPages()}
      moments.stop();
      if(wallTurn){
        wallTurn=null;leaf.visible=verso.visible=false;framed.material.color.set(0xffffff);
        repaint(framed,wallIndex);
      }
      if(grab?.type==='layout')editor.end(true);
      if(grab?.type==='sleeve')sleeve.rotation.y=.128;
      grab=null;turn=null;
      targetX=targetY=0;last=0;
    }
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!width||!height)return;
    const narrow=width/height<1.06;
    if(narrow!==portrait){
      const anchor=bookAnchor();
      selectedSheet=anchor;
      portrait=narrow;turn=null;grab=null;
      page=moments.paginate(entries,firstMoment,portrait,anchor)??page;
      announce();
      for(const tex of pageTextures.values())tex.dispose();
      pageTextures.clear();
    }
    lens.aspect=width/height;
    if(resized){
      framePrint(lake);framePrint(post);
      refreshPages();
    }
    setSeason();
    startRoute(id);
    effects.size(view,width,height);
    if(resized||reduce.matches)renderer.shadowMap.needsUpdate=true;
    canvas.tabIndex=id==='shelf'||focused||reading||id==='works'?0:-1;
    canvas.ariaLabel=id==='shelf'?'点选书脊或左右切换，按 Esc 返回日常':area||glide?'点击电脑开合，点击手机亮屏，点击机器人或海报互动':focused?(moments.sheets.length?'向上翻页或用左右键浏览，按 Esc 回到书桌':'挂历，按 Esc 回到书桌'):reading?'拖动书页或按左右键翻页':id==='works'?'拖动环视，滚轮缩放。拖动照片、手记或笔，轻点照片放大，再点返回，轻点手记翻阅。上下拖动拉绳或按 B 开合百叶帘。点击盆栽浇水，轻点咖啡杯冒热气，拖动可移杯。点击音响打开歌单，点击唱盘播放，点击墙上的挂历或按 Enter 放大查看。':id==='contact'?'书桌上的信纸和信封':'湖畔插画';
    wake();
  }
  let painted=false;
  const requested=new Set();
  async function upgradePrint(key){
    if(requested.has(key)||!key||key==='contact')return;
    if(location.protocol==='file:'&&!window.lakeViews)return;
    requested.add(key);
    let image;
    try{image=await window.originalPrint(key)}catch{requested.delete(key);return}
    views[key]=image;
    whenIdle(()=>{
      if(entries[page].view!==key)return;
      for(const [id,map] of pageTextures){
        if(entries[parseInt(id,10)]?.view===key){map.dispose();pageTextures.delete(id)}
      }
      refreshPages();wake();
    });
    const tex=inks.get(key);
    // WebGL allocates immutable storage on first upload. A larger image
    // needs a fresh texture, including both surfaces of a seasonal dissolve.
    if(tex){
      inks.delete(key);
      const full=inkFor(key);
      const face=lake.image.material;
      if(face.map===tex)face.map=face.emissiveMap=full;
      if(lake.blend.material.map===tex)lake.blend.material.map=full;
      tex.dispose();
    }
    wake();
  }
  function whenIdle(task){
    const run=()=>{
      if(document.hidden||travel||glide||turn||grab||ctx.isContextLost()){
        setTimeout(run,400);return;
      }
      task();
    };
    if(window.requestIdleCallback)window.requestIdleCallback(run,{timeout:1500});
    else setTimeout(run,80);
  }
  function afterPaint(){
    if(painted||!document.body.classList.contains('has-room'))return;
    painted=true;
    if(location.protocol==='file:'){
      const originals=document.createElement('script');
      originals.src='assets/site/views.js';
      originals.onload=()=>upgradePrint(artKey);
      document.head.append(originals);
    }else{
      if(view==='home')upgradePrint(artKey);
      if(reading)upgradePrint(entries[page].view);
    }
    if(!hasFeed)return;
    const failed=()=>{feedStatus='近况加载失败，请刷新重试';frameControls()};
    whenIdle(()=>{
      const script=document.createElement('script');
      script.onerror=failed;
      script.src='moments.js?v=dates1';
      script.onload=async()=>{
        const feed=window.moments;
        const rows=offline?window.offlinePosts:await feed.feed();
        if(!rows.length)return failed();
        whenIdle(()=>{
          posts=rows;
          feed.init(rows,mediaChanged);
          moments=feed;
          moments.paginate(entries,firstMoment,portrait);
          announce();frameControls();wake();
          const link=new URL(location.href);
          if(link.searchParams.has('moment')&&location.hash==='#works'){
            const time=Number(link.searchParams.get('moment'));
            const sheet=moments.sheets.find(s=>posts[s.index].time===time);
            if(sheet){
              wallIndex=sheet.order;
              repaint(framed,wallIndex);
              focusFrame(true);
              frameControls();
            }
          }
        });
      };
      if(offline){
        const local=document.createElement('script');
        local.src=(document.documentElement.hasAttribute('data-public-moments')?'../':'')+'archive/offline-posts.js';
        local.onerror=()=>{feedStatus='本月日历';frameControls()};
        local.onload=()=>document.head.append(script);
        document.head.append(local);
      }else document.head.append(script);
    });
  }
  // Reuse the decoded home image for the first texture. Bound the wait on slow links.
  async function firstPrint(){
    await ready;
    if(document.body.dataset.scene!=='home'||offline)return;
    const key=document.body.dataset.season;
    const image=await Promise.race([
      window.originalPrint(key).catch(()=>null),
      new Promise(resolve=>setTimeout(()=>resolve(null),1300))
    ]);
    if(image){
      views[key]=image;
      requested.add(key);
    }
  }
  firstPrint().then(()=>{
    window.addEventListener('coversready',()=>{previousSong=-1;updateCover();wake()});
    $('#journalJump').onclick=()=>jumpTo(firstMoment);
    announce();
    table(room);buildWindow();plant();
    lights=lamp();studio();clockLight();
    setInterval(clockLight,30000);
    recordPlayer();coffee=mug(room,3.72,3.74);
    steam=coffeeSteam(coffee);
    stationery();readingTable();hangFrame();
    prop('deck','唱机',deck);
    prop('album','唱片套',sleeve);
    prop('cup','咖啡杯',coffee);
    prop('book','手记',journal,2.37,1.55);
    prop('pen','铅笔',foilPen);
    foilPen.position.set(3.53,.049,1.59);
    foilPen.rotation.y=-.055;
    prop('letter','信封',post.paper);
    prop('laptop','笔记本电脑',laptop);
    prop('phone','手机',phone);
    bots.forEach(({g},i)=>prop('robot'+i,'机器人 '+(i+1),g));
    if(window.installDeskEditor){
      greeted=true;
      mainOn=true;brightness=1;
      switcher.setAttribute('aria-pressed','true');
      switcher.title=switcher.ariaLabel='关闭主灯';
      editor=window.installDeskEditor({props,canvas,T,resetTrial(){
        offsets.clear();
        photoFocus=null;
        photoOrder.sort();
        layerPhotos();
        renderer.shadowMap.needsUpdate=true;wake();
      },refresh(){
        renderer.shadowMap.needsUpdate=true;wake();
      },available:()=>view==='works'&&!travel&&!glide&&!focused});
    }
    $('#pagePrev').onclick=()=>flip(-1);
    $('#pageNext').onclick=()=>flip(1);
    started=true;
    window.addEventListener('framed',resize);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){clockLight();setSeason();wake()}});
    reduce.addEventListener('change',wake);
    music.bus.addEventListener('change',wake);
    canvas.addEventListener('webglcontextlost',()=>{
      document.body.classList.remove('has-room','three-ready','travelling');
      window.sceneStatus('场景中断，正在恢复…');
    });
    canvas.addEventListener('webglcontextrestored',resize);
    resize();
    // Paint the first WebGL frame before hiding the HTML fallback.
    cancelAnimationFrame(frameId);
    draw(performance.now());
  }).catch(error=>{
    console.error('Scene initialization failed',error);
    canvas.hidden=true;
    window.sceneStatus('场景加载失败');
  });
})();
