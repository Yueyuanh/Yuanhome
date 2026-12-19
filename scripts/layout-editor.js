// Injected only by scripts/layout.cjs. All positions are in desk coordinates.
(() => {
  let version=document.currentScript.dataset.version;
  window.installDeskEditor=({props,canvas,T,refresh,available,resetTrial})=>{
    const bar=document.createElement('aside');
    bar.id='arranger';
    bar.innerHTML=`
      <style>
        #arranger{position:fixed;bottom:18px;left:50%;translate:-50% 0;z-index:20;
          max-width:96vw;padding:8px 12px;background:#29241def;border:1px solid #fff4;
          color:#fff0d6;box-shadow:0 5px 28px #1d0e0444;border-radius:16px;
          font:14px/1.45 "Microsoft YaHei",sans-serif;text-align:center;white-space:nowrap}
        #arranger div,#arranger label{display:flex;gap:8px;align-items:center;justify-content:center}
        #arranger button,#arranger select{font:inherit;color:inherit;background:#fff1;
          padding:7px 11px;border-radius:10px;border:1px solid #fff2;cursor:pointer}
        #arranger option{color:#33291d;background:#fff5e1}
        #arranger button:hover{background:#fff3}
        #arranger button:disabled{opacity:.5;cursor:default}
        #arranger #storeDesk{background:#efd3a0;color:#422e1c}
        #arranger input{width:120px;accent-color:#efcc92}
        #arranger span{width:42px;font-variant-numeric:tabular-nums}
        #arranger small{display:block;margin:5px 0 0;font-size:12px;color:#e2cfb0;white-space:normal}
        #arranger.preview :is(select,label,#undoDesk,#resetDesk,#storeDesk){display:none}
        body:has(#arranger:not([hidden])) .room-controls{visibility:hidden}
        @media(max-width:920px){#arranger{width:max-content;bottom:9px;font-size:12px}
          #arranger div{flex-wrap:wrap;gap:5px}#arranger input{width:88px}
          #arranger :is(button,select){padding:6px}
          body:has(#arranger:not([hidden])) :is(#sound,#full,#mainLight){visibility:hidden}}
      </style>
      <div><select aria-label="选择物件"></select>
      <label>旋转<input type="range" min="-180" max="180" value="0"><span></span></label>
      <button id="undoDesk">撤销</button><button id="resetDesk">还原此物</button>
      <button id="tryDesk">试用布局</button><button id="storeDesk">设为默认布局</button></div>
      <small role="status"></small>`;
    document.body.append(bar);
    const $=s=>bar.querySelector(s),select=$('select'),angle=$('input'),note=$('small');
    const hint='拖动物件移动 · 右键或 Shift 拖动旋转 · 可单选照片或整叠移动';
    const photos=['photo0','photo1','photo2'];
    const history=[];
    let storageKey='yuanhome-draft-'+version;
    let editing=true,gesture=null,busy=false;
    const snapshot=()=>Object.fromEntries([...props].map(([id,p])=>[id,[...p.pose]]));
    const defaults=snapshot();
    const apply=data=>{for(const [id,p] of props)p.pose=[...data[id]]};
    const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
    const wrap=a=>a>180?a-360:a< -180?a+360:a;
    const selected=()=>select.value==='photos'?photos:[select.value];
    const current=()=>props.get(selected()[0]);
    for(const [id,p] of props)select.add(new Option(p.label,id));
    select.add(new Option('整叠照片','photos'));
    select.value='deck';
    function sync(){
      angle.value=Math.round(current().pose[2]);
      $('span').textContent=angle.value+'°';
      $('#undoDesk').disabled=!history.length||busy;
      refresh();
    }
    function remember(before){
      if(JSON.stringify(before)===JSON.stringify(snapshot()))return;
      history.push(before);
      if(history.length>60)history.shift();
      draft();
    }
    function draft(){
      note.textContent='已暂存草稿 · 点击「设为默认布局」才会写入本地项目';
      try{localStorage.setItem(storageKey,JSON.stringify(snapshot()))}catch{note.textContent='草稿仅在本页有效，请及时保存'}
      sync();
    }
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey));
      if(saved&&[...props.keys()].every(id=>Array.isArray(saved[id])&&saved[id].length===3&&saved[id].every(Number.isFinite))){
        apply(saved);history.push(defaults);note.textContent='已恢复上次未保存的草稿';
      }
    }catch{}
    if(!note.textContent)note.textContent=hint;
    function rotate(before,degrees){
      const keys=selected(),r=degrees*Math.PI/180;
      const center=i=>keys.reduce((sum,k)=>sum+before[k][i],0)/keys.length;
      const cx=center(0),cz=center(1);
      for(const k of keys){
        const [x,z,a]=before[k],dx=x-cx,dz=z-cz;
        props.get(k).pose=[clamp(cx+dx*Math.cos(r)+dz*Math.sin(r),-10,14),
          clamp(cz+dz*Math.cos(r)-dx*Math.sin(r),-2.6,5.5),wrap(a+degrees)];
      }
      sync();
    }
    let turning;
    select.onchange=()=>{turning=null;sync();canvas.focus({preventScroll:true})};
    angle.oninput=()=>{
      turning??=snapshot();
      rotate(turning,Number(angle.value)-turning[selected()[0]][2]);
    };
    angle.onchange=()=>{if(turning)remember(turning);turning=null};
    $('#undoDesk').onclick=()=>{if(history.length){apply(history.pop());draft()}};
    $('#resetDesk').onclick=()=>{
      const before=snapshot();
      for(const id of selected())props.get(id).pose=[...defaults[id]];
      remember(before);sync();
    };
    $('#tryDesk').onclick=()=>{
      editing=!editing;
      if(editing)resetTrial();
      bar.classList.toggle('preview',!editing);
      $('#tryDesk').textContent=editing?'试用布局':'继续摆放';
      note.textContent=editing?hint:'可点击物件测试原有互动';
    };
    $('#storeDesk').onclick=async()=>{
      busy=true;
      bar.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);
      try{
        const data=snapshot();
        const response=await fetch('/layout',{method:'POST',headers:{'Content-Type':'application/json','If-Match':version},body:JSON.stringify(data)});
        if(!response.ok)throw Error(response.status===409?'默认布局已变更，请刷新核对':'写入失败，请检查本地预览服务');
        version=await response.text();
        Object.assign(defaults,data);
        try{localStorage.removeItem(storageKey)}catch{}
        storageKey='yuanhome-draft-'+version;
        note.textContent='已设为本地默认布局 · 尚未发布';
      }catch(e){note.textContent=e.message}
      finally{busy=false;bar.querySelectorAll('button,input,select').forEach(el=>el.disabled=false);sync()}
    };
    function visibility(){
      bar.hidden=!['#works','#hobbies','#work'].includes(location.hash);
    }
    window.addEventListener('hashchange',visibility);visibility();sync();
    const active=()=>editing&&available();
    // A selected prop can still be nudged out from under a larger one.
    window.addEventListener('keydown',e=>{
      if(!active()||busy||gesture||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select'))return;
      const vector={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!vector)return;
      e.preventDefault();e.stopPropagation();
      const before=snapshot(),step=e.shiftKey?.2:.04;
      for(const id of selected()){
        const p=props.get(id).pose;
        p[0]=clamp(p[0]+step*vector[0],-10,14);
        p[1]=clamp(p[1]+step*vector[1],-2.6,5.5);
      }
      remember(before);
    },true);
    canvas.addEventListener('contextmenu',e=>{if(active())e.preventDefault()});
    const plane=new T.Plane(new T.Vector3(0,1,0),0);
    const point=ray=>ray.intersectPlane(plane,new T.Vector3());
    return {active,editing:()=>editing,
      begin(id,e,ray){
        if(busy)return;
        if(!photos.includes(id)||select.value!=='photos')select.value=id;
        gesture={before:snapshot(),point:point(ray),rotate:e.shiftKey||e.button===2};
        sync();
      },
      drag(ray,dx){
        if(!gesture)return;
        const {before,point:start}=gesture;
        if(gesture.rotate)return rotate(before,clamp(Math.round(dx*.55),-360,360));
        const end=point(ray);
        if(!start||!end)return;
        for(const id of selected()){
          const [x,z,a]=before[id];
          props.get(id).pose=[clamp(x+end.x-start.x,-10,14),clamp(z+end.z-start.z,-2.6,5.5),a];
        }
        refresh();
      },
      end(cancel){
        if(!gesture)return;
        if(cancel)apply(gesture.before);else remember(gesture.before);
        gesture=null;sync();
      }
    };
  };
})();
