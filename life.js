// Yuanhome interiors. The table lies in XZ, with Y up and the window at -Z.
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const music = window.listening;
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
  let page = 0;
  const flat=dir=>{ page=Math.max(0,Math.min(entries.length-1,page+dir)); announce(); };
  $('#pagePrev').onclick=()=>flat(-1);
  $('#pageNext').onclick=()=>flat(1);
  const pad = i=>String(i).padStart(2,'0');
  function announce(){
    const e=entries[page];
    $('#folio').textContent=pad(page+1)+'　/　'+pad(entries.length);
    $('#pagePrev').disabled=page===0;
    $('#pageNext').disabled=page===entries.length-1;
    $('#transcript').innerHTML='<h2>'+e.title+'</h2><p>'+e.lines.join('<br>')+'</p><i>♫　'+e.song+'</i>';
  }
  announce();
  const T=window.THREE;
  const ctx=T && canvas.getContext('webgl2',{alpha:false,antialias:true});
  if(!ctx)return;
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
  const views={};
  const ready=Promise.all(Object.entries(window.lakeViews).map(async ([name,uri])=>{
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
  let width,height,portrait,reading,active=false,started=false,frameId=0,last=0;
  const sky=new T.HemisphereLight(0xfff6e1,0xe9c498,1.12);
  const sun=new T.DirectionalLight(0xffdda5,2.15);
  sun.position.set(5.6,7,-6.9);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:.35,far:25});
  sun.shadow.mapSize.set(1536,1536);
  sun.shadow.normalBias=.007;
  sun.shadow.bias=-.00026;
  const bulb=new T.PointLight(0xffbd68,11,6.4);
  bulb.position.set(-3.65,2.4,.25);
  scene.add(sun,sky,bulb);
  const tableMats=[0xe3baa2,0xf3d0ae,0xecc29a,0xebc6a6].map(v=>wood(oak,v));
  function table(parent){
    for(let i=-5;i<=6;i++){
      box(parent,tableMats[(i+8)%4],25,.22,1.243,0,-.11,i*1.25);
    }
  }
  let outside;
  function buildWindow(){
    const plaster=texture(512,512,(c,w,h)=>{
      c.fillStyle='#566056';c.fillRect(0,0,w,h);tooth(c,w,h,14);
    });
    const wall=wood(plaster);
    box(room,wall,16,12,.25,-9.25,3,-3.36);
    box(room,wall,11,12,.25,11.75,3,-3.36);
    box(room,wall,7.5,.95,.25,2.5,.055,-3.36);
    box(room,wall,7.5,4,.25,2.5,7.7,-3.36);
    for (const x of [-1.28,1.27,4.8,6.25]){
      box(room,dark,.15,7,.31,x,3.4,-3.14);
      box(room,wood(oak),.045,7,.15,x-.074,3.4,-3.04);
    }
    for(const y of [.65,3.65,5.6])box(room,dark,7.8,.105,.25,2.49,y,-3.15);
    box(room,wood(oak),8.18,.145,.67,2.46,.526,-3.04);
    box(room,dark,8,.13,.4,2.48,.404,-3.14);
    box(room,dark,22,.24,.21,0,.13,-3.17);
    for(let i=0;i<7;i++){
      const slat=box(room,wood(oak,0xb7976e),7.4,.055,.31,2.5,4.95-i*.187,-2.87);
      slat.rotation.x=.45;
    }
    for(const x of [-.75,4.22]){
      cyl(room,bronze,.009,1.7,x,4.25,-2.67);
      cyl(room,brass,.038,.14,x,3.4,-2.67);
    }
    // A distant landscape behind the window mullions creates real parallax.
    outside=plane(room,basic(0xffffff),23,11.5,1.3,2.72,-9);
    // A narrow floating shelf and cloth-bound spines.
    box(room,dark,6.5,.11,.61,-4.75,2.95,-2.95);
    const covers=[0x81452e,0xb5a17b,0x243833,0xd9bc86,0x56443d];
    for(let i=0;i<13;i++){
      const x=-5.54+i*.207, h=.98+rand()*.7;
      box(room,paint(covers[i%5]),.2,h,.49,x,3+h/2,-2.96);
      box(room,brass,.13,.024,.01,x,3.22,-2.71);
    }
  }
  function windowView(key){
    outside.material.map?.dispose();
    outside.material.map=texture(1536,768,(c,w,h)=>{
      picture(c,views[key],0,0,w,h);
      c.fillStyle='#ffce7770';c.fillRect(0,0,w,h);
      const light=c.createLinearGradient(0,0,w,h*.4);
      light.addColorStop(0,'#fff7db11');light.addColorStop(.75,'#fff0b955');light.addColorStop(1,'#ffdc8cbb');
      c.fillStyle=light;c.fillRect(0,0,w,h);
    });
    outside.material.needsUpdate=true;
  }

  function plant(){
    const pot=group(room,3.85,0,-1.69);
    ao(pot,1.85,1.6,0,0);
    const clay=paint(0xa6583c);
    lathe(pot,clay,[[0,0],[.39,0],[.56,.89],[.58,1.03],[.5,1.03],[.48,.81],[0,.81]],0,0,0);
    ring(pot,clay,.54,.036,0,.93,0);
    cyl(pot,coal,.49,.11,0,.94,0);
    const greens=[0x2f5036,0x5f823a,0x6c883e,0x486435,0x839747].map(color=>paint(color,{side:T.DoubleSide}));
    for(let i=0;i<12;i++){
      const a=i*2.39, h=1.12+rand()*1.37, length=.45+rand()*.83;
      const branch=group(pot,0,.97,0);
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
  }
  let lampOn=true;
  function lamp(){
    const g=group(room,-3.95,0,.16);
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
    deck=group(room,-.81,0,.87);
    deck.scale.setScalar(.94);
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
    cyl(record,brass,.047,.098,0,.049,0);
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
    sleeve=group(room,-1.74,0,-1.54);
    sleeve.userData.hit='sleeve';
    sleeve.rotation.y=.128;
    const album=group(sleeve);
    album.rotation.x=-.111;
    box(album,ivory,2.82,2.82,.075,0,1.41,0);
    sleeveMat=paint(0xffffff);
    plane(album,sleeveMat,2.81,2.81,0,1.41,.042);
    // Home is the picture on this same standing sleeve. Its local frame supplies
    // both the focus position and the viewing normal of the close-up.
    const image=plane(album,basic(0xffffff,{map:inkFor(document.body.dataset.season)}),1,1,0,1.48,.046);
    const blend=plane(album,basic(0xffffff,{transparent:true,depthWrite:false}),1,1,0,1.48,.0466);
    blend.visible=false;
    lake={id:'home',paper:album,image,blend,w:2.47};
    ao(sleeve,4.2,.65,0,0);
    // Speaker and woven grille.
    const speaker=group(room,.89,0,-1.88);
    speaker.rotation.y=-.15;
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
    speaker.userData.hit='play';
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
    post=makeEnvelope(4.585,1.68);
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
      card.center=vec(card.paper.position.x+dx,.092,card.paper.position.z+card.z+dy);
      const text=$('#letter textarea').getBoundingClientRect();
      card.lines.scale.set(text.width/r.width,text.height/r.height,1);
      card.lines.position.x=(text.left-r.left+text.width/2)/r.width-.5;
      card.lines.position.y=.5-(text.top-r.top+text.height/2)/r.height;
      card.alignLines();
    }
  }
  function setSeason(){
    const key=document.body.dataset.season;
    if(key===artKey)return;
    if(artKey&&!reduce.matches&&view==='home'){
      lake.blend.material.map=inkFor(artKey);
      lake.blend.material.needsUpdate=true;
      lake.blend.material.opacity=1;
      lake.blend.visible=true;
      seasonFade=0;
    }
    artKey=key;
    lake.image.material.map=inkFor(key);
    windowView(key);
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
      if(isLeft){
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
    obj.material.map=printPage(i,side);
    obj.material.needsUpdate=true;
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
    desk.position.set(deskX,0,deskZ);
    for(let i=0;i<3;i++){
      const print=group(desk,-4.42,.04+i*.032,.3-i*.49);
      print.rotation.y=.19-i*.275;
      print.userData.hit='print';
      box(print,ivory,1.81,.023,2.21,0,0,0);
      const image=texture(512,512,(c,w,h)=>picture(c,views[entries[i+1].view],0,0,w,h,.7));
      plane(print,wood(image),1.63,1.63,0,.014,-.173,true);
      ao(print,2.85,3.13,0,0,-.025);
    }
  }

  let yaw=-.04,rise=0,zoom=1,pan=0,lookX=0,lookY=0,targetX=0,targetY=0,lights,coffee;
  let view=null,destination=null,travel=null,accentFade=0;
  const mix=(a,b,k)=>a+(b-a)*k;
  function ease(n){const k=clamp(n);return k*k*(3-2*k);}
  const bookSize=.535,deskX=.56,deskZ=4.58;
  const penOffset={x:0,z:0};
  // Position as a function of progress, so redirects can reverse the same path.
  function arrange(book,mail){
    const slide=ease(book/.49),opening=ease((book-.38)/.61);
    journal.userData.hit='book';
    journal.position.set(mix(1.61,deskX,slide),.014*Math.sin(PI*slide),mix(1.48,deskZ,slide));
    journal.rotation.y=-.097*(1-slide);
    journal.scale.setScalar(bookSize);
    foldSpine(opening);
    closedShadow.scale.x=.54+.46*opening;
    closedShadow.position.x=1.35*(1-opening);
    const writing=ease((mail-.18)/.55);
    const penZ=mix(1.59,post.center.z+.57,writing);
    foilPen.position.set(mix(3.53,deskX+1.877+penOffset.x,slide),.049-.021*slide,mix(penZ,deskZ+.28+penOffset.z,slide));
    foilPen.rotation.y=mix(-.055+.15*writing,-.16,slide);
    foilPen.scale.setScalar(1-slide*(1-bookSize));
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
  function hubPose(){
    const dist=Math.max(10.38,portrait?6.35*height/width:12.24*height/width)/zoom;
    const az=yaw+.056*lookX,el=.49+rise+lookY*.028;
    const x=portrait?-.64+pan:0;
    return {x,y:1.03,z:.4,az,el,dist,fov:37};
  }
  function destinationPose(id){
    if(id==='about'){
      const full=(portrait?Math.max(5.32,3.34*height/width):Math.max(5.42,7.48*height/width))*bookSize;
      const fov=20;
      return {x:deskX+(portrait?1.43*bookSize:0),y:.13,z:deskZ-.02,
        dist:full/(2*Math.tan(fov*PI/360)),az:.19*lookX,el:1.463-.022*lookY,fov};
    }
    const card=id==='home'?lake:post;
    const upright=card===lake;
    const {x,y,z}=upright?card.paper.localToWorld(card.center.clone()):card.center;
    const fov=26;
    return {x,y,z,dist:card.unit*height/(2*Math.tan(fov*PI/360)),
      az:upright?sleeve.rotation.y:0,el:upright?-card.paper.rotation.x:PI/2,fov};
  }
  const travelTime={home:2.15,about:2.85,contact:2.95};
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
    renderer.shadowMap.needsUpdate=true;
  }
  function setResolution(){
    // Keep a single drawing buffer through camera moves. Resizing clears WebGL.
    const ratio=Math.min(2,Math.max(devicePixelRatio,1.32),Math.sqrt(2800000/(width*height)));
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
    const reach=view==='about'?.59:upright?.84:.72;
    const over=ease(p/reach),pitch=ease(p/.82);
    const target=vec(mix(hub.x,end.x,over),mix(hub.y,end.y,over),mix(hub.z,end.z,over));
    if(view==='contact')target.z-=.29*ease((p-.51)/.22)*(1-ease((p-.78)/.19));
    const az=mix(hub.az,end.az,pitch),el=mix(hub.el,end.el,pitch);
    const d=mix(hub.dist,end.dist,ease(view==='contact'?(p-.22)/.78:p));
    lens.fov=mix(hub.fov,end.fov,pitch);
    // Reserve precision for thin layers on the record, sleeve, book and letter.
    lens.near=clamp(d*.12,.04,1.1);
    lens.far=Math.max(40,d+22);
    lens.updateProjectionMatrix();
    lens.position.set(target.x+Math.sin(az)*Math.cos(el)*d,target.y+d*Math.sin(el),target.z+Math.cos(az)*Math.cos(el)*d);
    if(upright)lens.up.set(0,1,0);
    else lens.up.set(0,1-pitch,-pitch);
    lens.lookAt(target);lens.updateMatrixWorld();
    sky.intensity=mix(1.39,1.68,book);
    sun.color.set(0xffdc9c).lerp(readingTint,book);
    sun.intensity=mix(2.81,1.49,book);
    bulb.intensity=lampOn?11*(1-book):0;
    accentFade=ease((p-.84)/.16);
    accents.visible=accentFade>0&&view==='home';
    if(accents.visible){
      const u=lake.unit;
      accents.quaternion.copy(lens.quaternion);
      accents.position.set(-width*u/2,-height*u/2,.001).applyQuaternion(lens.quaternion).add(target);
      accents.scale.set(u,u,.000006);
    }
  }
  const readingTint=new T.Color(0xffefdb);
  const hitPoint=e=>{
    ray.setFromCamera(new T.Vector2(e.clientX/width*2-1,1-e.clientY/height*2),lens);
    if(reading){
      if(ray.intersectObject(foilPen,true).length)return {type:'pen'};
      const item=ray.intersectObjects(desk.children,true).find(h=>!h.object.material.transparent && h.object.material.colorWrite);
      let movable=item?.object;
      while(movable&&!movable.userData.hit)movable=movable.parent;
      if(movable)return {type:'move',object:movable};
      const point=ray.ray.intersectPlane(new T.Plane(vec(0,1,0),-.13),vec());
      if(point)journal.worldToLocal(point);
      if(!point || Math.abs(point.x)>W+.14||Math.abs(point.z)>H/2+.14)return {type:'desk'};
      const dir=portrait ? (point.x<W*.27?-1:1) : Math.sign(point.x)||1;
      return {type:'page',dir,z:point.z};
    }
    const hit=ray.intersectObjects([room,journal],true).find(h=>!h.object.material.transparent);
    let obj=hit?.object;
    while(obj&&!obj.userData.hit)obj=obj.parent;
    return {type:obj?.userData.hit||'room'};
  };
  function platterAngle(){
    const point=ray.ray.intersectPlane(new T.Plane(vec(0,1,0),-.77*deck.scale.y),vec());
    if(!point)return 0;
    const local=deck.worldToLocal(point);
    return Math.atan2(local.z,local.x+.412);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(grab||turn||travel||e.button!==0)return;
    const hit=hitPoint(e);
    canvas.setPointerCapture(e.pointerId);
    grab={...hit,pan,origin:hit.object?.position.clone(),id:e.pointerId,x:e.clientX,y:e.clientY,yaw,rise,angle:platterAngle(),time:music.audio.currentTime,moved:false,
      penX:penOffset.x,penZ:penOffset.z,cupX:coffee.position.x,cupZ:coffee.position.z};
    canvas.style.cursor='grabbing';
    wake();
  });
  canvas.addEventListener('pointermove',e=>{
    if(travel)return;
    if(!grab){
      const hit=hitPoint(e);
      canvas.style.cursor=({page:'grab',desk:'default',room:'grab',record:'grab',cup:'grab',pen:'grab',move:'grab',sleeve:'ew-resize'})[hit.type]||'pointer';
      if(!reduce.matches){
        targetX=e.clientX/width*2-1;
        targetY=e.clientY/height*2-1;
        wake();
      }
      return;
    }
    if(grab.id!==e.pointerId)return;
    const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
    if(!grab.moved&&Math.hypot(dx,dy)<5)return;
    grab.moved=true;
    if(grab.type==='pen'){
      const unit=Math.max(5.42/height,7.48/width)*bookSize;
      penOffset.x=clamp(grab.penX+dx*unit,-.13,Math.min(.64,unit*width*.5-2.04));
      penOffset.z=clamp(grab.penZ+dy*unit,-1.02,.45);
    }else if(grab.type==='move'){
      const {object,origin}=grab;
      const offset=(portrait?3.34:Math.max(5.39*width/height,7.48))/width;
      const edge=4.32;
      const sign=Math.sign(origin.x);
      object.position.x=sign*clamp(sign*(origin.x+dx*offset),edge,Math.max(edge+.7,offset*width*.5));
      object.position.z=clamp(origin.z+dy*offset,-2,2);
      object.rotation.y=clamp(object.rotation.y+e.movementX*.001,-.36,.36);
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
    }else if(grab.type==='cup'){
      coffee.position.x=clamp(grab.cupX+dx/height*6,2.43,2.87);
      coffee.position.z=clamp(grab.cupZ+dy/height*5,-.855,-.37);
    }else if(grab.type==='sleeve'){
      sleeve.rotation.y=.128+clamp(dx/width*2,-.27,.21);
    }else if(!reading){
      if(portrait)pan=clamp(grab.pan-dx/width*6.1,-2.29,3.18);
      else yaw=clamp(grab.yaw-dx/width*1.12,-.49,.49);
      rise=clamp(grab.rise+dy/height*.82,-.18,.39);
    }
    wake();
  });
  function release(e){
    if(!grab||e.pointerId!==grab.id)return;
    const {type,moved,x,dir}=grab;
    const cancelled=e.type!=='pointerup';
    grab=null;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    canvas.style.cursor='grab';
    if(type==='sleeve')sleeve.rotation.y=.128;
    renderer.shadowMap.needsUpdate=true;
    if(turn)releasePage(!cancelled&&(turn.dir>0?turn.p>.29:turn.p<.71));
    else if(!cancelled){
      if(type==='sleeve'){
        if(!moved)location.hash='home';
        else if(Math.abs(x-e.clientX)>30)music.skip(e.clientX-x>30?-1:1);
      }else if(!moved){
        if(type==='page')flip(dir);
        if(type==='play'||type==='record')music.toggle();
        if(type==='lamp')lights();
        if(type==='book')location.hash='about';
        if(type==='contact')location.hash='contact';
      }
    }
    wake();
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>canvas.addEventListener(name,release));
  canvas.addEventListener('wheel',e=>{
    if(reading||travel||view!=='works')return;
    e.preventDefault();
    zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.86,1.4);wake();
  },{passive:false});
  canvas.addEventListener('dblclick',e=>{
    if(!travel&&!reading&&hitPoint(e).type==='room'){zoom=1;pan=yaw=rise=0;wake();}
  });
  canvas.onkeydown=e=>{
    if(reading)return;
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
    last=now;
    const follow=1-Math.exp(-dt*6);
    lookX+=(targetX-lookX)*follow;
    lookY+=(targetY-lookY)*follow;
    if((travel&&(view==='about'||view==='contact'))||turn||grab)renderer.shadowMap.needsUpdate=true;
    advanceRoute(dt);
    setResolution();
    if(travel)sleeve.position.y=0;
    camera();
    if(!travel&&reading)updatePage(dt);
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
      if(!reduce.matches&&grab?.type!=='record')record.rotation.y-=spinning*dt*3.49;
      const progress=music.audio.currentTime/(music.audio.duration||1);
      arm.rotation.y=-.02-spinning*(.36+progress*.31);
      arm.rotation.x=-.025*spinning-.09*Math.sin(spinning*PI);
      changing=Math.max(0,changing-dt*1.75);
      sleeve.position.y=travel?0:.28*Math.sin(changing*PI);
    }
    renderer.render(scene,lens);
    const roomMoving=view==='works'&&(changing>0||Math.abs(spinning-Number(playing))>.001||(playing&&!reduce.matches));
    if(travel||turn?.target!=null||seasonFade<1||roomMoving||
      (accents.visible&&!reduce.matches)||
      Math.abs(targetX-lookX)+Math.abs(targetY-lookY)>.001)wake();
  }
  function wake(){
    if(active&&!frameId)frameId=requestAnimationFrame(draw);
  }
  function resize(){
    if(!started)return;
    const id=document.body.dataset.scene;
    const redirected=destination!==id;
    active=true;canvas.hidden=false;
    reading=id==='about';
    if(redirected){
      if(grab?.type==='sleeve')sleeve.rotation.y=.128;
      grab=null;turn=null;
      targetX=targetY=0;last=0;
    }
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!width||!height)return;
    const narrow=width/height<1.06;
    if(narrow!==portrait){
      portrait=narrow;turn=null;grab=null;
      for(const tex of pageTextures.values())tex.dispose();
      pageTextures.clear();
    }
    lens.aspect=width/height;
    framePrint(lake);framePrint(post);
    setSeason();
    refreshPages();
    startRoute(id);
    effects.size(view,width,height);
    renderer.shadowMap.needsUpdate=true;
    canvas.tabIndex=reading||id==='works'?0:-1;
    canvas.ariaLabel=reading?'拖动书页或按左右键翻页':id==='works'?'拖动环视，滚轮缩放。点击唱盘播放，转动唱片调整进度，拖动封套换歌。':id==='contact'?'书桌上的信纸和信封':'湖畔插画';
    wake();
  }
  ready.then(()=>{
    table(room);buildWindow();plant();
    lights=lamp();
    recordPlayer();coffee=mug(room,2.55,-.66);
    stationery();readingTable();
    $('#pagePrev').onclick=()=>flip(-1);
    $('#pageNext').onclick=()=>flip(1);
    started=true;
    window.addEventListener('framed',resize);
    document.addEventListener('visibilitychange',wake);
    reduce.addEventListener('change',wake);
    music.bus.addEventListener('change',wake);
    canvas.addEventListener('webglcontextlost',()=>document.body.classList.remove('has-room','three-ready','travelling'));
    canvas.addEventListener('webglcontextrestored',()=>{document.body.classList.add('has-room','three-ready');resize();});
    resize();
    // Paint the first WebGL frame before hiding the HTML fallback.
    cancelAnimationFrame(frameId);
    draw(performance.now());
    document.body.classList.add('has-room','three-ready');
  });
})();
