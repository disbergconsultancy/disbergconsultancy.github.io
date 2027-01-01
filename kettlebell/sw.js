// Offline support for the home-screen app. Each file is served from the cache at once and refreshed in the
// background, and VERSION must be bumped with every change so
// that open copies switch to the new files together.
// Caches are shared by every app on this domain, so only this app's own old ones are removed, and missing
// files are put back on each launch in case another app cleared them. The training log is not in here.
const PREFIX='kettlebell-', VERSION=PREFIX+'3';
const FILES=['./','index.html','manifest.webmanifest','awake.js','store.js','fonts/fonts.css','fonts/saira-latin.woff2','fonts/saira-extra-condensed-latin.woff2','icons/icon.svg','icons/icon-192.png','icons/apple-touch-icon-abc.png'];
const fill=async()=>{const c=await caches.open(VERSION);await Promise.all(FILES.map(async f=>{if(!await c.match(f))await c.add(new Request(f,{cache:'reload'}))}))};
self.addEventListener('install',e=>e.waitUntil(fill().then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 if(r.mode==='navigate')e.waitUntil(fill().catch(()=>{}));
 e.respondWith((async()=>{
  const c=await caches.open(VERSION),hit=await c.match(r,{ignoreSearch:true});
  const net=fetch(r.url,{cache:'no-cache'}).then(async x=>{if(x.ok)await c.put(r,x.clone());return x});
  if(hit){e.waitUntil(net.catch(()=>{}));return hit}
  return net;
 })());
});
