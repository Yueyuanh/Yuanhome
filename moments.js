/* Separate local preview and opt-in published feeds. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const serif='Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", STSong, SimSun, serif';
  const bodyFont='41px '+serif;
  const segmenter=Intl.Segmenter && new Intl.Segmenter('zh',{granularity:'grapheme'});
  const pad=n=>String(n).padStart(2,'0');
  const measure=document.createElement('canvas').getContext('2d');
  function wrap(text,font,width){
    if(!text)return [];
    measure.font=font;
    const lines=[];
    for(const paragraph of text.split(/\r?\n/)){
      let line='';
      const glyphs=segmenter?Array.from(segmenter.segment(paragraph),s=>s.segment):[...paragraph];
      for(const ch of glyphs){
        if(measure.measureText(line+ch).width>width&&line){
          // Keep closing punctuation with its previous character and avoid splitting Latin words.
          const tail=line.match(/[a-z0-9]+$/i)?.[0];
          let carry='';
          if(tail && tail!==line && /[a-z0-9]/i.test(ch))carry=tail;
          else if(/[（《“‘【「『]$/.test(line)||/^[，。？！、；：）》”’】」』…]/.test(ch))
            carry=segmenter?Array.from(segmenter.segment(line),s=>s.segment).pop():[...line].pop();
          if(carry && carry!==line && measure.measureText(carry+ch).width<=width){
            lines.push(line.slice(0,-carry.length));line=carry;
          }else{lines.push(line);line=''}
        }
        line+=ch;
      }
      lines.push(line);
    }
    return lines;
  }

  const prints=new Map(),movies=new Map(),sheets=[];
  const pending=new Set();
  let loading=0;
  // Limit decoded images and video buffers even for multi-year exports.
  function trim(cache,max){
    for(const [key,value] of cache){
      if(cache.size<=max)break;
      if(cache===movies){
        if(value===playing?.video)continue;
        value.removeAttribute('src');value.load();
      }else if(!value.image&&!value.failed)continue;
      cache.delete(key);
    }
  }
  function remember(cache,key){
    const value=cache.get(key);
    if(value){cache.delete(key);cache.set(key,value)}
    return value;
  }
  let invalidate=()=>{},playing=null,timeout,notice;
  function thumbnail(url){
    if(!url)return Promise.resolve();
    if(prints.has(url))return remember(prints,url).promise;
    const record={};
    prints.set(url,record);
    record.promise=new Promise(resolve=>{
      const img=new Image();
      img.fetchPriority='low';img.decoding='async';
      img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';
      img.onload=()=>{
        const image=document.createElement('canvas');
        const k=Math.min(1,1100/Math.max(img.width,img.height));
        image.width=Math.round(img.width*k);image.height=Math.round(img.height*k);
        image.getContext('2d').drawImage(img,0,0,image.width,image.height);
        record.image=image;
        resolve();invalidate(url);trim(prints,42);
      };
      img.onerror=()=>{record.failed=true;resolve();invalidate(url);trim(prints,42)};
      img.src=url;
    });
    return record.promise;
  }
  function movieFor(item){
    if(!movies.has(item)){
      const video=document.createElement('video');
      video.preload='metadata';video.playsInline=true;video.controls=true;
      video.setAttribute('controlslist','nofullscreen nodownload noremoteplayback');
      video.disablePictureInPicture=true;
      video.src=item.movie;
      movies.set(item,video);
      trim(movies,4);
    }
    return remember(movies,item);
  }
  function drain(){
    while(loading<1&&pending.size){
      const url=pending.values().next().value;
      pending.delete(url);loading++;
      thumbnail(url).finally(()=>{loading--;drain()});
    }
  }
  function warm(sheet){
    if(!sheet)return;
    const i=sheet.order;
    pending.clear();
    const near=[i,i+1,i-1,i+2,i+3,i+4].flatMap(j=>sheets[j]?.media||[]).slice(0,6);
    for(const item of near)if(item.photo&&!prints.has(item.photo))pending.add(item.photo);
    drain();
    // Fetch video bytes only when the visitor presses play.
  }
  const feed=()=>document.documentElement.hasAttribute('data-preview')&&location.hostname==='127.0.0.1'
    ?fetch('/local-moments',{headers:{'X-Yuanhome':'preview'},cache:'no-store'}).then(r=>r.json()).catch(()=>[])
    :fetch('moments.json',{referrerPolicy:'no-referrer',signal:AbortSignal.timeout?.(60000)})
      .then(r=>r.ok?r.json():[]).catch(()=>[]);
  function init(rows,change){
    invalidate=change;
    const dates=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',day:'2-digit',month:'2-digit',year:'numeric'});
    for(const [i,m] of rows.entries()){
      const parts=dates.formatToParts(m.time);
      const d=Object.fromEntries(parts.map(p=>[p.type,p.value]));
      const date=d.year+' 年 '+d.month+' 月 '+d.day+' 日';
      const lines=wrap(m.text,bodyFont,790);
      let part=0;
      const remaining=m.media.slice();
      do{
        const media=remaining.splice(0,9);
        const count=media.length?6:13;
        const chunk=lines.splice(0,lines.length===count+1?count-1:count);
        if(part&&!media.length&&chunk.every(line=>!line))continue;
        sheets.push({order:sheets.length,index:i,date,lines:chunk,media,part:part++,boxes:[],large:null});
      }while(lines.length||remaining.length);
    }
    warm(sheets[0]);
    $('#journalJump').hidden=!sheets.length;
  }
  // One dated post per physical leaf. Keep the same leaf when the screen rotates.
  function paginate(entries,first,portrait,anchor){
    entries.length=first;
    const step=portrait?1:2;
    for(let i=0;i<sheets.length;i+=step){
      const left=portrait?null:sheets[i],right=portrait?sheets[i]:sheets[i+1];
      entries.push({moment:true,left,right,title:sheets[i].date,lines:[...(left?.lines||[]),...(right?.lines||[])]});
    }
    return anchor?first+Math.floor(sheets.indexOf(anchor)/step):null;
  }
  function text(c,s,x,y,font,color,align='left'){
    c.font=font;c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y);
  }
  function tile(c,item,x,y,w,h,fit,boxes){
    const record=remember(prints,item.photo),img=record?.image;
    if(!record)thumbnail(item.photo);
    c.save();
    if(img){
      const k=(fit?Math.min:Math.max)(w/img.width,h/img.height);
      const dw=img.width*k,dh=img.height*k;
      c.beginPath();c.rect(x,y,w,h);c.clip();
      c.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
      if(fit){x+=(w-dw)/2;y+=(h-dh)/2;w=dw;h=dh}
    }else{
      c.fillStyle='#dfd6c1';c.fillRect(x,y,w,h);
      if(!item.movie)text(c,record?.failed?'图片暂不可用':'·  ·  ·',x+w/2,y+h/2,'32px '+serif,'#917456','center');
    }
    boxes.push({item,x,y,w,h});
    if(item.movie){
      c.translate(x+w/2,y+h/2);
      const r=Math.min(65,w*.16,h*.16);
      c.fillStyle='#211d18a8';c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
      c.fillStyle='#fffaf1';c.beginPath();c.moveTo(-.24*r,-.42*r);c.lineTo(.45*r,0);c.lineTo(-.24*r,.42*r);c.fill();
    }
    c.restore();
  }
  function print(c,sheet,wall,left=false){
    const w=c.canvas.width,h=c.canvas.height;
    if(wall){c.fillStyle='#fff9e9';c.fillRect(0,0,w,h)}
    if(!sheet)return [];
    const boxes=[],x=wall?92:left?80:121,span=wall?w-184:798;
    const top=wall?128:144;
    text(c,'日  常  手  记',x,top,'29px '+serif,'#8b5038');
    text(c,sheet.date,x+span,top,'32px '+serif,'#755744','right');
    c.fillStyle='#b8a58a';c.fillRect(x,top+28,span,1.6);
    c.fillStyle='#97563b';c.fillRect(x,top+26,52,5);
    if(wall){
      for(let i=0;i<12;i++){
        c.fillStyle='#66503e';c.beginPath();c.arc(91+i*(w-182)/11,33,9,0,Math.PI*2);c.fill();
      }
    }
    const lines=sheet.lines,media=sheet.media;
    const step=wall?71:77;
    const hasMedia=media.length>0;
    const start=top+119;
    lines.forEach((line,i)=>text(c,line,x,start+i*step,bodyFont,'#342f29'));
    if(hasMedia){
      const y=lines.length?start+step*lines.length+12:top+88;
      const height=h-y-(wall?82:118);
      const visible=sheet.large?[sheet.large]:media,n=visible.length;
      const cols=n>4?3:Math.min(2,n),rows=Math.ceil(n/cols),gap=16;
      const ch=(height-gap*(rows-1))/rows;
      visible.forEach((item,i)=>{
        const row=Math.floor(i/cols),across=Math.min(cols,n-row*cols),cw=(span-gap*(across-1))/across;
        tile(c,item,x+(i%cols)*(cw+gap),y+row*(ch+gap),cw,ch,n===1,boxes);
      });
      if(sheet.large)text(c,'返回组图',x+span,h-36,'29px '+serif,'#876245','right');
    }
    if(sheet.part)text(c,'·  '+pad(sheet.part+1)+'  ·',w/2,h-46,'italic 30px Georgia','#987557','center');
    return boxes.map(b=>({...b,x:b.x/w,y:b.y/h,w:b.w/w,h:b.h/h}));
  }
  function drawPage(c,entry,left){
    const sheet=left?entry.left:entry.right;
    const boxes=print(c,sheet,false,left);
    if(sheet)sheet.boxes=boxes;
  }
  function drawFrame(c,sheet){
    if(sheet)sheet.wallBoxes=print(c,sheet,true);
    else{
      print(c,null,true);
      text(c,'Yuanhome',c.canvas.width/2,c.canvas.height/2,'italic 95px Georgia','#625040','center');
    }
  }
  function pick(sheet,u,v,wall){
    if(!sheet)return null;
    return (wall?sheet.wallBoxes:sheet.boxes)?.find(b=>u>=b.x&&u<=b.x+b.w&&v>=b.y&&v<=b.y+b.h);
  }
  function stop(){
    clearTimeout(timeout);clearTimeout(notice);
    $('#mediaStatus').textContent='';
    if(!playing)return;
    const {video}=playing;
    playing=null;video.onplaying=video.onerror=video.onended=null;
    video.pause();video.remove();
    if(video.readyState)video.currentTime=0;
  }
  function play(box,project){
    stop();
    const video=movieFor(box.item);
    const session={video,box,project};
    playing=session;
    video.className='on-paper';video.style.visibility='hidden';
    document.body.append(video);
    function unavailable(){
      if(playing!==session)return;
      stop();const status=$('#mediaStatus');
      status.textContent='视频暂时无法播放，点封面重试';
      notice=setTimeout(()=>status.textContent='',3200);
    }
    video.onerror=unavailable;video.onended=stop;
    video.onplaying=()=>{
      clearTimeout(timeout);clearTimeout(notice);
      $('#mediaStatus').textContent='';
      position();video.style.visibility='visible';
    };
    // Keep the printed cover visible while slow media is buffering.
    notice=setTimeout(()=>$('#mediaStatus').textContent='视频加载中…',1200);
    timeout=setTimeout(unavailable,75000);
    if(video.error)video.load();
    video.play().catch(unavailable);
  }
  // Project native video controls into the four corners of the printed cover.
  function position(){
    if(!playing)return;
    const {video,box:b,project}=playing;
    const [a,r,d,l]=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>project(b.x+u*b.w,b.y+v*b.h));
    const w=Math.hypot(r.x-a.x,r.y-a.y),h=Math.hypot(l.x-a.x,l.y-a.y);
    if(w<2||h<2)return;
    const dx=r.x-d.x,dy=r.y-d.y,ex=l.x-d.x,ey=l.y-d.y;
    const fx=a.x-r.x+d.x-l.x,fy=a.y-r.y+d.y-l.y,det=dx*ey-dy*ex;
    const g=(fx*ey-fy*ex)/det,k=(dx*fy-dy*fx)/det;
    const m=[(r.x*(1+g)-a.x)/w,(r.y*(1+g)-a.y)/w,0,g/w,
      (l.x*(1+k)-a.x)/h,(l.y*(1+k)-a.y)/h,0,k/h,0,0,1,0,a.x,a.y,0,1];
    Object.assign(video.style,{width:w+'px',height:h+'px',transform:'matrix3d('+m.join(',')+')'});
  }
  window.moments={feed,init,paginate,sheets,warm,drawFrame,drawPage,pick,play,position,stop};
})();
