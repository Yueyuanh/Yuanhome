(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const scenes = all('main section');
  const stops = all('nav a').map(link=>link.hash);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const cycle = (i, length) => (i + length) % length;
  let scene = 0, toastTimer;
  function toast(message) {
    const output = $('output');
    output.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => output.textContent = '', message.includes('编号')?7000:3000);
  }

  // Keep the art, interaction zones and WebGL anchors in the same frame.
  function layout() {
    const w = document.body.clientWidth, h = document.body.clientHeight;
    const ratio = w / h;
    for (const el of scenes) {
      const bg = el.querySelector('.painting');
      if (!bg) continue;
      const width = Math.max(w, h * (ratio < .8 ? 1.53 : 16/9));
      const height = Math.max(h, width/2.05);
      const home = el.id === 'home';
      const desired = home ? (ratio <= 1 ? w*.245-width*.283 : w*.53-width*.535) : w*(ratio<=1 ? .5 : .64)-width*.55;
      const x = Math.max(w-width,Math.min(0,desired));
      const y = (h-height)*(home ? .62 : .5);
      Object.assign(bg.style,{width:width+'px',height:height+'px',left:x+'px',top:y+'px'});
    }
    window.dispatchEvent(new Event('framed'));
  }
  function display(event) {
    const index = scenes.findIndex(el => '#' + el.id === location.hash);
    scene = Math.max(0,index);
    const id = scenes[scene].id;
    const detail=!stops.includes('#'+id);
    $('.back').ariaLabel=detail?'返回日常':'上一幕';
    if(id==='contact' && event) preparePaperSound();
    document.body.dataset.scene = id;
    $('.back').hidden=scene===0;
    $('.forward').hidden=detail||'#'+id===stops.at(-1);
    scenes.forEach((el,i) => {
      el.inert = i !== scene;
      el.classList.toggle('active', i === scene);
    });
    all('nav a').forEach(link => {
      if (link.hash==='#'+(detail?'works':id)) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    document.title = (scene?scenes[scene].ariaLabel:'YueYuanhao') + ' · Yuanhome';
    window.dispatchEvent(new Event('framed'));
  }
  function step(dir) {
    const index=stops.indexOf('#'+scenes[scene].id);
    const next=index<0?(dir<0?'#works':null):stops[index+dir];
    if(next)location.hash=next;
  }
  $('.back').onclick = () => step(-1);
  $('.forward').onclick = () => step(1);
  window.addEventListener('hashchange', display);
  window.addEventListener('resize',layout);
  let start;
  $('main').addEventListener('touchstart', e => {
    start = e.touches.length === 1 && !e.target.closest('button, a, input, textarea, canvas, video') ? e.touches[0] : null;
  },{passive:true});
  $('main').addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX-start.clientX, dy = e.changedTouches[0].clientY-start.clientY;
    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy)*1.7) step(dx<0 ? 1 : -1);
    start = null;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') showPlayer(false);
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,textarea,video')) return;
    const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!dir) return;
    if (e.defaultPrevented) return;
    if (scenes[scene].id === 'about' && !e.target.closest('.side')) $(dir > 0 ? '#pageNext' : '#pagePrev').click();
    else step(dir);
  });
  const install=$('#installApp');
  let installPrompt;
  const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  if('serviceWorker' in navigator&&window.isSecureContext&&location.protocol!=='file:'&&!document.documentElement.hasAttribute('data-preview')){
    const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    install.hidden=!ios||standalone();
    window.addEventListener('beforeinstallprompt',event=>{
      if(standalone())return;
      event.preventDefault();
      installPrompt=event;
      install.hidden=false;
    });
    window.addEventListener('appinstalled',()=>{install.hidden=true;installPrompt=null});
    install.onclick=async()=>{
      if(!installPrompt)return toast('请在 Safari 中点分享，选择「添加到主屏幕」');
      const prompt=installPrompt;
      installPrompt=null;
      install.hidden=true;
      try{await prompt.prompt()}catch{toast('请从浏览器菜单安装应用')}
    };
    window.addEventListener('load',()=>{
      navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
        .catch(()=>console.warn('离线缓存未启用'));
    },{once:true});
  }
  $('#full').hidden = !document.fullscreenEnabled;
  $('#full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { toast('当前浏览器无法全屏'); }
  };
  document.addEventListener('fullscreenchange', () => {
    const full = !!document.fullscreenElement;
    $('#full use').setAttribute('href',full?'#shrink':'#expand');
    $('#full').ariaLabel = $('#full').title = full?'退出全屏':'全屏';
  });

  // Seasons and local audio. A change of season respects a paused player.
  const seasons=['spring','summer','autumn','winter'];
  const defaults={spring:32,summer:35,autumn:7,winter:10};
  const catalog=new Map(window.musicCatalog.map(([id,title,credit,group,seconds,lufs])=>
    [id,{title,credit,group,seconds,lufs}]));
  const playlist=[...catalog.keys()];
  const targetLUFS=Math.min(...playlist.map(id=>catalog.get(id).lufs));
  const trackGain=id=>10**((targetLUFS-catalog.get(id).lufs)/20);
  const fileOf=id=>'assets/audio/'+String(id).padStart(2,'0')+'.mp3?v=original';
  const bus = new EventTarget();
  const channels = new Set();
  // Local calendar months, with December through February in winter.
  const calendarSeason=()=>seasons[Math.floor(((new Date().getMonth()+10)%12)/3)];
  let season=calendarSeason();
  window.calendarSeason=calendarSeason;
  let song=defaults[season], auto, loading=0, master=.44;
  function markSeason(key){
    document.body.dataset.season = season = key;
    $('.postage img').src=window.printViews[key];
    all('[data-key]').forEach(b => b.ariaPressed = String(b.dataset.key===season));
  }
  const originals=new Map();
  window.originalPrint=key=>{
    if(!originals.has(key)){
      const img=window.firstLake?.key===key?window.firstLake.image:new Image();
      window.firstLake=null;
      img.fetchPriority='high';
      if(!img.src)img.src=window.lakeViews?.[key]||'assets/site/'+key+'.webp';
      originals.set(key,img.decode().then(()=>img).catch(error=>{originals.delete(key);throw error}));
    }
    return originals.get(key);
  };
  function sharpen(key,art){
    if(location.protocol==='file:')return;
    window.originalPrint(key).then(img=>{
      if(key===season&&art.isConnected)art.src=img.src;
    }).catch(()=>{});
  }
  markSeason(season);
  $('#home .art').src = window.printViews[season];
  if(!location.hash||location.hash==='#home')sharpen(season,$('#home .art'));
  else window.addEventListener('hashchange',function loadHome(){
    if(scene!==0)return;
    window.removeEventListener('hashchange',loadHome);
    sharpen(season,$('#home .art:last-of-type'));
  });
  let live, requested=false, nextSong=song, pending=null, mixer, output, ticker;
  const notify=()=>bus.dispatchEvent(new Event('change'));
  function showPlayer(open) {
    $('.player').hidden = !open;
    $('#sound').ariaExpanded = String(open);
    $('#sound').ariaLabel=$('#sound').title=open?'收起音乐播放器':'打开音乐播放器';
    $('#track').textContent = room.title;
  }
  function musicState(){
    $('#sound').classList.toggle('playing',requested);
    $('#playBtn').ariaLabel=requested?'暂停':'播放';
    $('#playBtn use').setAttribute('href',requested?'#pause':'#play');
    $('#track').textContent=room.title;
    syncRecord();
    syncSongs();
    notify();
  }
  const book=$('#songbook'), search=$('#songSearch'), rows=$('#songRows');
  let songError='';
  function syncSongs(){
    const current=catalog.get(nextSong);
    const disc=$('.songFoot i');
    const artwork=(live||pending)&&window.albumCovers?.get(nextSong);
    const shown=live||pending?String(nextSong):'';
    if(disc.dataset.song!==shown){
      disc.dataset.song=shown;
      disc.replaceChildren();
      if(artwork){
        const image=new Image();
        image.alt='';
        image.onerror=()=>image.remove();
        image.src=artwork;
        disc.append(image);
      }
    }
    $('#nowTitle').textContent=shown?current.title:'选择一首歌';
    $('#nowTitle').title=shown?current.title+' · '+current.group:'';
    $('#songStatus').textContent=songError||(pending?'正在加载…':live?(requested?'正在播放':'已暂停'):'');
    book.classList.toggle('spinning',!!live&&requested&&!pending);
    $('#songsPlay').ariaLabel=requested?'暂停':'播放';
    $('#songsPlay use').setAttribute('href',requested?'#pause':'#play');
    for(const row of rows.querySelectorAll('button')){
      row.setAttribute('aria-current',String(!!live&&!pending&&Number(row.dataset.song)===song));
      row.classList.toggle('waiting',!!pending&&Number(row.dataset.song)===pending.name);
    }
  }
  const films={13:'天气之子',35:'泰坦尼克号',20:'夏洛特烦恼',21:'钢铁侠',23:'复仇者联盟'};
  function listSongs(){
    const normalize=s=>s.toLowerCase().replace(/\s/g,'');
    const query=normalize(search.value);
    rows.replaceChildren();
    let lastGroup='', count=0;
    for(const [id,{title,credit,group,seconds}] of catalog){
      if(!normalize([title,credit,group,films[id]].join('')).includes(query))continue;
      if(group!==lastGroup){
        const h=document.createElement('h3');
        h.textContent=lastGroup=group;
        rows.append(h);
      }
      const row=document.createElement('button');
      row.dataset.song=id;
      row.innerHTML='<i class="albumThumb" aria-hidden="true"></i><span></span><em></em><time></time>';
      const [thumb,caption,artist,duration]=row.children;
      const src=window.albumCovers?.get(id);
      if(src){
        const cover=new Image();
        cover.alt='';
        cover.onerror=()=>cover.remove();
        cover.src=src;
        thumb.append(cover);
      }
      caption.textContent=title;
      artist.textContent=credit;
      duration.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
      row.onclick=()=>{
        if(pending?.name===id)return;
        if(live?.name===id&&!live.audio.error){
          if(requested&&!pending&&!live.audio.paused){
            if(mixer&&mixer.state!=='running')mixer.resume().catch(()=>{});
            songError='';
            syncSongs();
            return;
          }
          play();
        }else play(id);
      };
      rows.append(row);
      count++;
    }
    if(!count)rows.textContent='没有找到这首歌，试试其他关键词';
    $('#songCount').textContent=count+' 首';
    rows.scrollTop=0;
    syncSongs();
  }
  let coversLoading=false;
  function loadCovers(){
    if(coversLoading||window.albumCovers)return;
    coversLoading=true;
    const script=document.createElement('script');
    script.src='assets/audio/covers.js';
    script.onerror=()=>{coversLoading=false};
    script.onload=()=>{
      delete $('.songFoot i').dataset.song;
      // Keep the pressed button alive if artwork finishes during a tap.
      for(const row of rows.querySelectorAll('button')){
        const src=window.albumCovers.get(Number(row.dataset.song));
        if(!src)continue;
        const image=new Image();
        image.alt='';
        image.onerror=()=>image.remove();
        image.src=src;
        row.querySelector('.albumThumb').replaceChildren(image);
      }
      syncSongs();
      window.dispatchEvent(new Event('coversready'));
    };
    document.head.append(script);
  }
  function openSongs(){
    loadCovers();
    showPlayer(false);
    search.value='';
    listSongs();
    pressInBook=false;
    book.showModal();
    const current=rows.querySelector('.waiting, [aria-current="true"]');
    if(current){
      const item=current.getBoundingClientRect(), list=rows.getBoundingClientRect();
      rows.scrollTop+=item.top-list.top+(item.height-rows.clientHeight)/2;
    }
  }
  function playFilm(index){
    const film=['你的名字','情书','花束般的恋爱'][index];
    const pool=playlist.filter(id=>catalog.get(id).group===film&&catalog.get(id).title!==catalog.get(nextSong).title);
    if(!pool.length)return;
    const id=pool[Math.floor(Math.random()*pool.length)];
    play(id);
    toast('♫  '+catalog.get(id).title);
  }
  // The speaker opens on pointerup. A mobile browser may then target the
  // synthesized click at a newly visible row under that same finger.
  let pressInBook=false;
  book.addEventListener('pointerdown',()=>{pressInBook=true;},true);
  book.addEventListener('pointercancel',()=>{pressInBook=false;},true);
  book.addEventListener('click',e=>{
    if(e.detail>0 && !pressInBook){
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    pressInBook=false;
  },true);
  search.oninput=listSongs;
  book.onkeydown=e=>e.stopPropagation();
  book.onclick=e=>{
    const r=book.getBoundingClientRect();
    if(e.target===book&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))book.close();
  };
  $('#openSongs').onclick=openSongs;
  $('#closeSongs').onclick=()=>book.close();
  $('#songsPrev').onclick=()=>skip(-1);
  $('#songsNext').onclick=()=>skip(1);
  $('#songsPlay').onclick=()=>toggle();
  let nativePlayback=false;
  function newChannel(name){
    const audio=new Audio();
    audio.volume=0;
    audio.preload='auto';
    const c={name,audio,level:0,fade:null,node:null};
    // file:// media cannot reliably be routed through a Web Audio source.
    if(!nativePlayback&&location.protocol!=='file:' && window.AudioContext){
      try{
      if(!mixer){
        mixer=new AudioContext();
        output=mixer.createGain();
        output.gain.value=master;
        output.connect(mixer.destination);
      }

      c.node=mixer.createGain();
      c.node.gain.value=0;
      mixer.createMediaElementSource(audio).connect(c.node).connect(output);
      audio.volume=1;
      }catch{
        nativePlayback=true;
        c.node=null;
      }
    }
    for(const event of ['loadedmetadata','timeupdate','durationchange','seeked']){
      audio.addEventListener(event,()=>{
        if(c===live){syncRecord(); if(event==='seeked')notify();}
      });
    }
    audio.onended=()=>{ if(c===live&&requested&&!pending)advance(); };
    audio.src=fileOf(name);
    channels.add(c);
    return c;
  }
  function discard(c){
    if(!c || !channels.delete(c))return;
    c.fade=null;
    c.audio.pause();
    c.audio.removeAttribute('src');
    c.audio.load();
    c.node?.disconnect();
  }
  function mixAt(f,u){
    // Interpolate power, with eased endpoints for both channels.
    const fraction=.5-.5*Math.cos(Math.PI*u);
    return Math.sqrt(f.from*f.from*(1-fraction)+f.to*f.to*fraction);
  }
  function fade(c,to,ms,done){
    const f=c.fade={from:c.level,to:to*trackGain(c.name),start:performance.now(),ms,done};
    if(c.node){
      const now=mixer.currentTime;
      const gain=c.node.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(c.level,now);
      for(let i=1;i<=60;i++)gain.linearRampToValueAtTime(mixAt(f,i/60),now+ms*i/60000);
    }
    if(!ticker)ticker=setInterval(pump,16);
  }
  function pump(){
    const now=performance.now();
    for(const c of channels){
      if(!c.fade)continue;
      const f=c.fade, p=Math.min(1,(now-f.start)/f.ms);
      c.level=mixAt(f,p);
      if(!c.node)c.audio.volume=master*c.level;
      if(p===1){ c.fade=null; f.done?.(); }
    }
    if(![...channels].some(c=>c.fade)){clearInterval(ticker);ticker=null;}
  }
  function cancelLoad(){
    if(pending && pending!==live)discard(pending);
    pending=null;
  }
  async function play(name,ms=1550){
    cancelLoad();
    songError='';
    const c=!name && live?.name===song&&!live.audio.error ? live : newChannel(name||song);
    pending=c;
    nextSong=c.name;
    requested=true;

    if(c===live && c.fade)fade(c,1,360);
    musicState();
    try{
      // Both starts must happen in the original tap, before any await.
      const resume=c.node&&mixer.state!=='running'?mixer.resume():null;
      const playing=c.audio.play();
      playing?.catch(()=>{});
      if(resume){
        await Promise.race([resume.catch(()=>{}),new Promise(resolve=>setTimeout(resolve,1200))]);
        if(pending!==c){playing?.catch(()=>{});return;}
        if(mixer.state!=='running'){
          playing?.catch(()=>{});
          nativePlayback=true;
          return play(c.name,ms);
        }
      }
      await playing;
      if(pending!==c || !requested)return;
      pending=null;
      const previous=live;
      live=c;
      song=c.name;
      const blending=previous && previous!==c && !previous.audio.paused;
      for(const old of channels){
        if(old!==live)fade(old,0,blending?ms:220,()=>discard(old));
      }
      fade(c,1,blending?ms:530);
      musicState();
    }catch(e){
      if(pending!==c)return;
      pending=null;
      if(c!==live)discard(c);
      songError='播放失败，请点歌曲重试';
      requested=!!live && !live.audio.paused;
      nextSong=song;
      musicState();
      toast('音乐暂时无法播放，请试试下一曲');
    }
  }
  function pause(){
    songError='';
    cancelLoad();requested=false;nextSong=song;
    for(const c of channels)fade(c,0,320,()=>c===live?c.audio.pause():discard(c));
    musicState();
  }
  const toggle=()=>requested?pause():play();
  const skip=d=>play(playlist[cycle(playlist.indexOf(nextSong)+d,playlist.length)]);
  function advance(){
    const pool=auto?playlist.filter(k=>k!==song):playlist;
    const next=pool[auto?Math.floor(Math.random()*pool.length):(pool.indexOf(song)+1)%pool.length];
    play(next,1750);
  }
  // Load the next track just before the end, including a single-track loop.
  setInterval(()=>{
    const a=live?.audio;
    if(requested&&!pending&&a&&!a.paused&&!a.seeking&&a.duration>5&&a.duration-a.currentTime<1.98)advance();
  },180);
  $('#sound').onclick=()=>showPlayer($('#musicPanel').hidden);
  $('#playBtn').onclick=toggle;
  $('#last').onclick=()=>skip(-1);
  $('#next').onclick=()=>skip(1);
  $('#volume').oninput=e=>{
    master=e.target.value/100;
    $('#volumeLevel').textContent=e.target.value+'%';
    if(output&&mixer.state!=='closed')output.gain.setTargetAtTime(master,mixer.currentTime,.026);
    for(const c of channels)if(!c.node)c.audio.volume=master*c.level;
  };
  document.addEventListener('pointerdown',e => { if(!e.target.closest('#music')) showPlayer(false); });
  $('#music').addEventListener('focusout', e => {
    if (e.relatedTarget && !$('#music').contains(e.relatedTarget)) showPlayer(false);
  });
  function setAuto(on) {
    clearInterval(auto);
    auto = on ? setInterval(() => {
      if (scene === 0 && !document.hidden) applySeason(seasons[(seasons.indexOf(season)+1)%4],true);
    },12000) : null;
    $('#auto').ariaPressed = String(on);
    if (on && !requested) play(playlist[Math.floor(Math.random()*playlist.length)]);
  }
  async function applySeason(key, cycling=false) {
    const request = ++loading;
    if (!cycling) setAuto(false);
    if (key === season) return;
    const image = new Image();
    image.src = window.printViews[key];
    try { await image.decode(); } catch { if (request===loading) toast('季节插画未能加载'); return; }
    if (request !== loading) return;
    const current = $('#home .art:last-of-type');
    image.className='art';
    image.alt = current.alt;
    current.after(image);
    if (!reduce.matches) {
      const dissolve = image.animate([{opacity:0},{opacity:1}],{duration:1150,easing:'ease-in-out'});
      dissolve.finished.then(()=>current.remove());
    } else current.remove();
    markSeason(key);
    sharpen(key,image);
    if (!cycling) {
      if(requested) play(defaults[key]);
      else {
        nextSong=song=defaults[key];
        for(const c of channels)fade(c,0,230,()=>discard(c));
        live=null;
        musicState();
      }
    }
    window.dispatchEvent(new Event('framed'));
  }
  all('[data-key]').forEach(b => b.onclick = () => applySeason(b.dataset.key));
  $('#auto').onclick = () => setAuto(!auto);
  let catTimer;
  $('.cat').onclick = () => {
    clearTimeout(catTimer);
    $('.cat').classList.add('happy');
    catTimer = setTimeout(()=>$('.cat').classList.remove('happy'),1700);
  };
  $('#fly').onclick = () => {
    if (reduce.matches) { location.hash = 'contact'; return; }
    const paper = $('.paper');
    if (paper.getAnimations().length) return;
    paper.animate([
      {transform:'rotate(-9deg)'},
      {transform:'translate(30vw,-14vh) rotate(5deg)',offset:.22},
      {transform:'translate(32vw,-55vh) scale(.45)',offset:.27},
      {transform:'translate(-105vw,-55vh) scale(.45)',offset:.29},
      {transform:'translate(-103vw,9vh) rotate(8deg) scale(.6)',offset:.32},
      {transform:'translate(-43vw,15vh) rotate(-19deg) scale(.75)',offset:.7},
      {transform:'rotate(-9deg)'}
    ],{duration:3300,easing:'ease-in-out'});
  };

  // Local paper sounds share the user's volume control, independently of playback.
  let paperContext, rustle, paperCue=0;
  function lightSound(on,desk=false){
    if(!window.AudioContext||!master)return;
    try{
      const ctx=paperContext ||= mixer || new AudioContext();
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      const source=ctx.createBufferSource();
      const clip=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.11),ctx.sampleRate);
      const samples=clip.getChannelData(0);
      const pitch=(on?990:735)*(desk?1.32:1);
      for(let i=0;i<samples.length;i++){
        const t=i/ctx.sampleRate;
        for(const delay of [0,on?.024:.033]){
          const u=t-delay;
          if(u<0)continue;
          samples[i]+=(delay?.55:1)*Math.min(1,u*2400)*(
            .16*(Math.random()*2-1)*Math.exp(-u*540)+
            .21*Math.sin(2*Math.PI*pitch*u)*Math.exp(-u*235)+
            .11*Math.sin(2*Math.PI*pitch*.36*u)*Math.exp(-u*97));
        }
      }
      const gain=ctx.createGain();gain.gain.value=master*.78;
      source.buffer=clip;source.connect(gain).connect(ctx.destination);source.start();
    }catch{}
  }
  function preparePaperSound(){
    if(!window.AudioContext || !master)return;
    try{
      const ctx=paperContext ||= mixer || new AudioContext();
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      if(!rustle){
        rustle=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.85),ctx.sampleRate);
        const data=rustle.getChannelData(0);
        // Uneven friction as the sheet slides across the envelope.
        let grain=1;
        for(let i=0;i<data.length;i++){
          if(i%Math.round(ctx.sampleRate*.006)===0)grain=.32+Math.random()*.9;
          data[i]=(Math.random()*2-1)*grain;
        }
      }
      paperCue=1;
      if(reduce.matches||!document.body.classList.contains('has-room'))paperSound(1);
    }catch{ paperCue=0; }
  }
  function paperSound(progress){
    if(!paperCue)return;
    if(progress<0||!master){paperCue=0;return;}
    const ctx=paperContext;
    function stroke(delay,duration,hz,level,rate){
      const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
      const t=ctx.currentTime+delay;
      source.buffer=rustle;
      source.playbackRate.value=rate;
      filter.type='bandpass'; filter.Q.value=.94;
      filter.frequency.setValueAtTime(hz,t);
      filter.frequency.exponentialRampToValueAtTime(hz*.44,t+duration);
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(level*master,t+duration*.13);
      gain.gain.exponentialRampToValueAtTime(Math.max(.00001,level*master*.29),t+duration*.53);
      gain.gain.exponentialRampToValueAtTime(.00001,t+duration);
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start(t,Math.random()*.08,duration);
    }
    if(paperCue===1&&progress>=.17){
      stroke(0,.063,1450,.28,1);
      stroke(.044,.115,3300,.23,1.12);
      stroke(.12,.56,2200,.19,.82);
      stroke(.26,.084,4200,.095,1.08);
      paperCue=2;
    }
    if(paperCue===2&&progress>=.54){
      stroke(.015,.69,2700,.18,.83);
      stroke(.14,.37,1350,.25,.75);
      stroke(.29,.09,3200,.072,1.05);
      stroke(.37,.32,4100,.08,1.05);
      paperCue=0;
    }
  }

  // The drawer waits for a confirmed send before opening the portal.
  function postLetter(){
    if(reduce.matches || !Element.prototype.animate)return;
    const scene=document.createElement('div');
    scene.className='mail-scene';
    scene.setAttribute('aria-hidden','true');
    scene.innerHTML=`<div class="mail-stage">
      <div class="mail-desk"><div class="mail-tray"><div class="mail-portal"></div></div></div>
      <div class="mail-envelope">
        <div class="mail-note"><span>Dear Yuanhao,</span><b>YUAN<br>✦<br>HOME</b></div>
        <div class="mail-pocket"></div><div class="mail-flap"></div><div class="mail-wax">Y</div>
      </div>
    </div>`;
    const part=name=>scene.querySelector('.mail-'+name);
    for(let i=0;i<12;i++){
      const ring=document.createElement('i');
      ring.style.animationDelay=(-i/10)+'s';
      part('portal').append(ring);
    }
    document.body.append(scene);
    const play=(name,frames,duration,delay=0)=>part(name).animate(frames,{
      duration,delay,fill:name==='envelope'?'forwards':'both',easing:'cubic-bezier(.35,0,.2,1)'
    });
    const pose=(y,scale,angle=0)=>({transform:`translateY(${y}%) scale(${scale}) rotate(${angle}deg)`});
    play('envelope',[pose(15,1.1,-4),pose(15,1.1,-4),pose(0,.84,3)],1350);
    play('note',[pose(-49,1),pose(-49,1),pose(-43,1),pose(0,.94)],1250);
    part('note').querySelector('b').animate([
      {...pose(-45,3,18),opacity:0},{...pose(0,.89,-17),opacity:1,offset:.72},pose(0,1,-14)
    ],{duration:390,delay:120,fill:'both'});
    play('flap',[{transform:'rotateX(180deg)'},{transform:'rotateX(0deg)'}],470,1180);
    play('wax',[pose(0,0),pose(0,1.16),pose(0,1)],250,1540);
    play('desk',[{opacity:0}, {opacity:1}],440,1460);
    play('tray',[pose(-85,1),pose(0,1)],660,1710);
    const loaded=play('envelope',[pose(0,.84,3),pose(-10,.78,-6),pose(116,.56,0)],850,2030);
    return {
      async deliver(){
        await loaded.finished;
        if(!scene.isConnected)return;
        scene.classList.add('in-flight');
        await play('envelope',[pose(116,.56),pose(108,.63,-7),pose(116,0,190)],990).finished;
        await play('tray',[pose(0,1),pose(-85,1)],370).finished;
      },
      close(){scene.remove();}
    };
  }

  const form=$('#letter');
  $('#sentDate').textContent=new Date().toLocaleDateString('sv-SE').replaceAll('-','.');
  form.onsubmit=async e=>{
    e.preventDefault();
    if(form.hasAttribute('aria-busy'))return;
    const mode=e.submitter?.value||'signed';
    const message=form.elements.message.value.trim();
    const signature=mode==='signed'?form.elements.signature.value.trim():'';
    const replyTo=mode==='signed'?form.elements.replyTo.value.trim():'';
    if(!message){form.elements.message.focus();return toast('先写几句话吧');}
    if(mode==='signed'&&!signature){form.elements.signature.focus();return toast('请留下署名，或选择匿名寄出');}
    // Preserve the existing hook without sending twice when an adapter takes over.
    const unhandled=form.dispatchEvent(new CustomEvent('yuanhome:send',{
      bubbles:true,cancelable:true,detail:{mode,message,signature,replyTo}
    }));
    if(!unhandled)return;
    const endpoint=form.dataset.endpoint;
    if(!endpoint)return toast('寄信功能尚未接通，信件未发送');
    const buttons=form.querySelectorAll('button');
    form.setAttribute('aria-busy','true');
    buttons.forEach(button=>button.disabled=true);
    form.elements.message.readOnly=form.elements.signature.readOnly=form.elements.replyTo.readOnly=true;
    toast(mode==='anonymous'?'正在匿名寄出，不附署名或邮箱':'正在寄出……');
    let animation;
    try{
      try{animation=postLetter();}catch{/* Motion is optional. */}
      const response=await fetch(endpoint,{
        method:'POST',headers:{'Content-Type':'application/json'},
        credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000),
        body:JSON.stringify({mode,message,signature,...(replyTo?{replyTo}:{})})
      });
      if(response.status===429)return toast('寄信太频繁，请稍后再试');
      if(response.status===400||response.status===413)return toast('请检查正文、署名或回信邮箱格式');
      if(!response.ok)return toast('暂时无法寄出，请稍后再试');
      const result=await response.json();
      if(result.ok!==true)throw new Error();
      form.reset();
      if(animation)await animation.deliver().catch(()=>{});
      if(location.hash==='#contact')location.replace('#works');
      toast(result.receipt?'已提交寄送 · 编号 '+result.receipt:'已提交寄送，谢谢你的留言');
    }catch{
      toast('无法确认寄送结果，内容已保留');
    }finally{
      animation?.close();
      buttons.forEach(button=>button.disabled=false);
      form.elements.message.readOnly=form.elements.signature.readOnly=form.elements.replyTo.readOnly=false;
      form.removeAttribute('aria-busy');
    }
  };
  // The physical turntable and the persistent music player use one audio source.
  const idle={paused:true,currentTime:0,duration:0};
  const room = window.listening = {
    get audio(){return live?.audio || idle;}, paperSound, lightSound, get playing(){return requested;}, bus, toggle, skip, get index(){ return playlist.indexOf(song); },
    openSongs,playFilm,loadCovers, get fileId(){return song;},
    get season(){ return season; },
    get title(){ return catalog.get(song).title; },
    seek(amount) {
      const audio=this.audio;
      if (audio.duration) audio.currentTime = Math.max(0, Math.min(audio.duration-.05,amount));
    }
  };
  function syncRecord() {
    const audio=room.audio;
    $('#spin use').setAttribute('href', !requested?'#play':'#pause');
    $('#spin').ariaLabel = !requested?'播放唱片':'暂停唱片';
    $('#recordTitle').textContent = room.title;
    $('#seek').value = audio.duration ? Math.round(audio.currentTime/audio.duration*1000) : 0;
    $('#seek').disabled = !audio.duration;
  }
  $('#spin').onclick = toggle;
  $('#songBack').onclick = ()=>skip(-1);
  $('#songForward').onclick = ()=>skip(1);
  $('#seek').oninput = e=>room.seek(e.target.value/1000*room.audio.duration);

  window.addEventListener('framed',syncRecord);
  layout();
  display();

})();
