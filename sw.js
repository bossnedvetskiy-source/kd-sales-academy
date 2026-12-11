/* Scope-isolated, content-verified offline cache. No automatic mid-lesson reload. */
const VERSION='17.0-pwa-public-1';
const FILES={
  "index.html": "dcdcf282f92847d6890a0ca977ce928842d2c135f5a62143cbfdd70ae59c571f",
  "manifest.webmanifest": "5fb543ea7548533046d1efe9be4a523e99a8a762848563f5c56a8412826b5c0d",
  "pwa.js": "814dfb6ddf9f9d0aa9497e4336675e603a1cccbfd02d520ae65697da793f765b",
  "icon.svg": "9d45ff3f1a081338c16b6ddb212ff079413c74da79676163b09ce6900d7a2cc7",
  "icon-192.png": "943100dd870a3a26f2847a7ab1e5ae15faa04120eacc89b4fb5d23682baf2f1b",
  "icon-512.png": "c091c80fb7620ca550fa612cc87dac77ae57d6002a98c42e2094d7cda4b83ae1",
  "icon-180.png": "5035e172a30f1467760394c4d4f14e058a7dfde91342e1e0c5f7f8fd94eef780"
};
const SCOPE=self.registration.scope;
const PREFIX='kd-academy-pwa:'+SCOPE+':';
const CACHE=PREFIX+VERSION;
const URLS=Object.fromEntries(Object.entries(FILES).map(([name,hash])=>[new URL(name,SCOPE).href,hash]));
const INDEX=new URL('index.html',SCOPE).href;
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
async function verified(url,hash){const res=await fetch(url,{cache:'no-store',credentials:'same-origin'});if(!res.ok||res.redirected)throw Error('Asset not available: '+url);if(hex(await crypto.subtle.digest('SHA-256',await res.clone().arrayBuffer()))!==hash)throw Error('Asset version mismatch: '+url);return res;}
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);try{const responses=await Promise.all(Object.entries(URLS).map(async([url,hash])=>[url,await verified(url,hash)]));for(const [url,res] of responses)await cache.put(url,res);}catch(e){await caches.delete(CACHE);throw e;}})()));
// No skipWaiting: an update activates only after the previous version is no longer in use.
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{const req=event.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==new URL(SCOPE).origin||!u.href.startsWith(SCOPE))return;
 const url=u.origin+u.pathname;let key;if(req.mode==='navigate'&&(url===SCOPE||url===INDEX))key=INDEX;else if(Object.hasOwn(URLS,url))key=url;else return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);let hit=await cache.match(key);if(hit)return hit;try{const res=await verified(key,URLS[key]);await cache.put(key,res.clone());return res;}catch{return new Response('Учебный файл недоступен. Подключитесь к интернету и откройте приложение снова.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}})());});
self.addEventListener('message',event=>{if(event.data?.type!=='KD_CHECK_OFFLINE'||!event.source)return;event.waitUntil((async()=>{try{const cache=await caches.open(CACHE);const hits=await Promise.all(Object.keys(URLS).map(u=>cache.match(u)));event.source.postMessage({type:'KD_OFFLINE_STATUS',ready:hits.every(Boolean),version:VERSION});}catch{event.source.postMessage({type:'KD_OFFLINE_STATUS',ready:false});}})());});
