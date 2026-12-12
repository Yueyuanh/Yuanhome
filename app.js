(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const scenes = all('main section');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const cycle = (i, length) => (i + length) % length;
  const address = '3117144922@qq.com';
  let scene = 0, toastTimer;
  function toast(message) {
    const output = $('output');
    ($('dialog[open]') || document.body).append(output);
    output.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => output.textContent = '', 2400);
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
  function display() {
    const index = scenes.findIndex(el => '#' + el.id === location.hash);
    scene = Math.max(0,index);
    const id = scenes[scene].id;
    $('dialog[open]')?.close();
    document.body.dataset.scene = id;
    scenes.forEach((el,i) => {
      el.inert = i !== scene;
      el.classList.toggle('active', i === scene);
    });
    all('nav a').forEach((link,i) => {
      if (scene === i) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    document.title = ['YueYuanhao','窗边听歌','四季手记','联系我'][scene] + ' · Yuanhome';
    window.dispatchEvent(new Event('framed'));
  }
  const step = dir => location.hash = scenes[cycle(scene + dir,scenes.length)].id;
  $('.back').onclick = () => step(-1);
  $('.forward').onclick = () => step(1);
  window.addEventListener('hashchange', display);
  window.addEventListener('resize',layout);
  let start;
  $('main').addEventListener('touchstart', e => {
    start = e.touches.length === 1 && !e.target.closest('button, a, input, canvas') ? e.touches[0] : null;
  },{passive:true});
  $('main').addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX-start.clientX, dy = e.changedTouches[0].clientY-start.clientY;
    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy)*1.7) step(dx<0 ? 1 : -1);
    start = null;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') showPlayer(false);
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,textarea')) return;
    const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!dir) return;
    if ($('dialog[open]') || e.defaultPrevented) return;
    if (scene === 2 && !e.target.closest('.side')) $(dir > 0 ? '#pageNext' : '#pagePrev').click();
    else step(dir);
  });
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
  const tracks = {
    spring: ['春/默认/花束みたいな恋を.mp3','春/遇见.mp3'],
    summer: ['夏/默认/我心永恒.mp3','夏/first love.mp3','夏/那些花儿-Piano.mp3','form the beginning to the beginning.mp3'],
    autumn: ['秋/默认/三葉のテーマ.mp3','秋/《你不要担心》李笛.mp3','秋/友谊地久天长-爱尔兰民谣风·大提琴_钢琴.mp3'],
    winter: ['冬/默认/情书-片尾曲-Small Happiness.mp3']
  };
  const seasons = Object.keys(tracks), playlist = Object.values(tracks).flat();
  // Normalized web copies follow the playlist order. Keep the source MP3s intact.
  const fileOf = name => 'assets/audio/' + String(playlist.indexOf(name)+1).padStart(2,'0') + '.mp3';
  const bus = new EventTarget();
  const channels = new Set();
  let season='summer', song=tracks.summer[0], auto, loading=0, master=.44;
  let live, requested=false, nextSong=song, pending=null, mixer, output, ticker;
  const notify=()=>bus.dispatchEvent(new Event('change'));
  function showPlayer(open) {
    $('.player').hidden = !open;
    $('#sound').ariaExpanded = String(open);
    $('#track').textContent = room.title;
  }
  function musicState(){
    $('#sound').classList.toggle('playing',requested);
    $('#sound').ariaLabel=$('#sound').title=requested?'暂停音乐':'播放音乐';
    $('#playBtn').ariaLabel=requested?'暂停':'播放';
    $('#playBtn use').setAttribute('href',requested?'#pause':'#play');
    $('#track').textContent=room.title;
    syncRecord();
    notify();
  }
  function newChannel(name){
    const audio=new Audio();
    audio.volume=0;
    audio.preload='auto';
    const c={name,audio,level:0,fade:null,node:null};
    // file:// media cannot reliably be routed through a Web Audio source.
    if(location.protocol!=='file:' && window.AudioContext){
      if(!mixer){
        mixer=new AudioContext();
        output=mixer.createGain();
        output.gain.value=master;
        output.connect(mixer.destination);
      }
      if(mixer.state==='suspended')mixer.resume().catch(()=>{});
      c.node=mixer.createGain();
      c.node.gain.value=0;
      mixer.createMediaElementSource(audio).connect(c.node).connect(output);
      audio.volume=1;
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
    const f=c.fade={from:c.level,to,start:performance.now(),ms,done};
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
    const c=!name && live?.name===song ? live : newChannel(name||song);
    pending=c;
    nextSong=c.name;
    requested=true;
    if(mixer?.state==='suspended')mixer.resume().catch(()=>{});
    if(c===live && c.fade)fade(c,1,360);
    musicState();
    try{
      await c.audio.play();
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
      requested=!!live && !live.audio.paused;
      nextSong=song;
      musicState();
      toast('音乐暂时无法播放，请试试下一曲');
    }
  }
  function pause(){
    cancelLoad();requested=false;nextSong=song;
    for(const c of channels)fade(c,0,320,()=>c===live?c.audio.pause():discard(c));
    musicState();
  }
  const toggle=()=>requested?pause():play();
  const skip=d=>play(playlist[cycle(playlist.indexOf(nextSong)+d,playlist.length)]);
  function advance(){
    const pool=auto?playlist.filter(k=>k!==song):tracks[season];
    const next=pool[auto?Math.floor(Math.random()*pool.length):(pool.indexOf(song)+1)%pool.length];
    play(next,1750);
  }
  // Load the next track just before the end, including a single-track loop.
  setInterval(()=>{
    const a=live?.audio;
    if(requested&&!pending&&a&&!a.paused&&!a.seeking&&a.duration>5&&a.duration-a.currentTime<1.98)advance();
  },180);
  $('#sound').onclick=()=>{toggle();showPlayer(true);};
  $('#playBtn').onclick=toggle;
  $('#last').onclick=()=>skip(-1);
  $('#next').onclick=()=>skip(1);
  $('#volume').oninput=e=>{
    master=e.target.value/100;
    if(output)output.gain.setTargetAtTime(master,mixer.currentTime,.026);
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
    image.src = 'assets/site/'+key+'.webp';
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
    document.body.dataset.season = season = key;
    all('[data-key]').forEach(b => b.ariaPressed = String(b.dataset.key===season));
    if (!cycling) {
      if(requested) play(tracks[key][0]);
      else {
        nextSong=song=tracks[key][0];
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

  // Mail
  function openDialog(dialog) {
    if (dialog.open) return;
    $('dialog[open]')?.close();
    dialog.showModal();
  }
  all('dialog').forEach(dialog => {
    dialog.querySelector('.close').onclick = () => dialog.close();
    dialog.onclick = e => {
      const r = dialog.getBoundingClientRect();
      if (e.target === dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dialog.close();
    };
  });
  async function copy(text,message) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const field = document.createElement('textarea');
      field.value = text;
      ($('dialog[open]')||document.body).append(field);
      field.select();
      const ok = document.execCommand('copy');
      field.remove();
      if (!ok) { window.prompt('请手动复制', text); return; }
    }
    toast(message);
  }
  $('#copy').onclick = () => copy(address,'邮箱地址已复制');
  $('.post').onclick = $('.write').onclick = () => openDialog($('#letter'));
  const form = $('#letter form');
  $('#copyDraft').onclick = () => {
    const draft = [form.subject.value,form.message.value].join('\n\n').trim();
    if (draft) copy(draft,'草稿已复制');
    else toast('先写点什么吧');
  };
  form.onsubmit = e => {
    e.preventDefault();
    const subject = encodeURIComponent(form.subject.value.trim());
    const body = encodeURIComponent(form.message.value.trim());
    if (!subject || !body) { toast('请填写主题和正文'); return; }
    location.href = 'mailto:'+address+'?subject='+subject+'&body='+body;
    toast('请在邮件应用中确认发送');
  };
  // The physical turntable and the persistent music player use one audio source.
  const idle={paused:true,currentTime:0,duration:0};
  const room = window.listening = {
    get audio(){return live?.audio || idle;}, get playing(){return requested;}, bus, toggle, skip, get index(){ return playlist.indexOf(song); },
    get season(){ return seasons.find(k=>tracks[k].includes(song)); },
    get title(){ return song.split('/').pop().replace(/\.mp3$/,'').split('-爱尔兰')[0].replace(/^form the beginning/, 'From the beginning'); },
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
