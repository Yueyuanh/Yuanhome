// Cache only this site's public static resources. Keep media streams and messages online.
const scope=self.registration.scope;
const cacheName='yuanhome-static-v1';
const home=new URL('./',scope).href;
const core=['./','assets/site/house.svg','assets/site/layout.js','assets/vendor/three.min.js','manifest.webmanifest'];
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    await cache.addAll(core.map(path=>new Request(new URL(path,scope),{cache:'force-cache'})));
    const season=['spring','summer','autumn','winter'][Math.floor(((new Date().getMonth()+10)%12)/3)];
    const lake=new URL('assets/site/'+season+'.webp',scope);
    await cache.add(new Request(lake,{cache:'force-cache'})).catch(()=>{});
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith('yuanhome-static-')&&key!==cacheName)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(scope)||req.headers.has('range'))return;
  const path=req.url.slice(scope.length).split('?')[0];
  const page=req.mode==='navigate'&&(path===''||path==='index.html');
  if(!page&&!/^(?:assets\/(site|vendor)\/[\w.-]+\.(?:webp|js|svg|png)|assets\/audio\/(?:catalog|covers)\.js|manifest\.webmanifest|moments\.js)$/.test(path))return;
  const key=page?home:req;
  const response=fetch(req);
  event.waitUntil(response.then(async res=>{
    if(res.ok&&res.type==='basic'){
      const copy=res.clone();
      await (await caches.open(cacheName)).put(key,copy);
    }
  }).catch(()=>{}));
  event.respondWith(response.catch(async()=>await caches.match(key,{cacheName})||Response.error()));
});
