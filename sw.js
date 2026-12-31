const CACHE='stdthub-hub-v4';
const FILES=['./','./index.html','./math.html','./thai.html','./style.css?v=4','./math-style.css?v=4','./thai-style.css?v=4','./data.js?v=4','./app.js?v=4','./math-data.js?v=4','./math-app.js?v=4','./thai-data.js?v=4','./thai-app.js?v=4','./hub-update.js?v=4','./manifest.json','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^(?:stdthub-(?:all|hub|science|math|thai)-v\d+|studyhub-science-v\d+)$/.test(k)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 const url=new URL(e.request.url);
 if(e.request.mode==='navigate'){
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('navigation');return r}).catch(async()=>{let c=await caches.open(CACHE);let match=await c.match(e.request,{ignoreSearch:true});if(match)return match;let name=url.pathname.split('/').pop();return c.match(name==='math.html'?'./math.html':name==='thai.html'?'./thai.html':'./index.html')}));
  return;
 }
 e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)));
});
