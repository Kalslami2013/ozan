// أوزان — يعمل دون إنترنت. الصفحة تُجلب حديثة حين يتوفر الاتصال، والأصوات تُحفظ بعد أول تشغيل.
const VERSION='ozan-v36';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./sounds.json','./dlg.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ozan-')&&x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// mp3 from the cache, answering Range requests with 206 so the iPhone can seek in the long «استمع واسترخِ» files (2 Jan 2027)
async function mp3(req){
  const key=req.url.split('#')[0]; const c=await caches.open(VERSION);
  let h=await c.match(key,{ignoreSearch:false});
  if(!h){ try{ const r=await fetch(key); if(r.ok&&r.status===200){ await c.put(key,r.clone()); h=r; } else return r; }catch(e){ return fetch(req); } }
  const rg=req.headers.get('range'); if(!rg) return h;
  const b=await h.clone().arrayBuffer(), n=b.byteLength, m=/bytes=(\d*)-(\d*)/.exec(rg)||[];
  let a=m[1]?+m[1]:0, z=m[2]?+m[2]:n-1; if(!m[1]&&m[2]){a=Math.max(0,n-+m[2]); z=n-1;} z=Math.min(z,n-1);
  if(a>=n) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
  return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${a}-${z}/${n}`,'Content-Length':String(z-a+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(/\.mp3$/.test(u.pathname)){e.respondWith(mp3(e.request));return}
  e.respondWith(fetch(u.href,{cache:'no-cache',credentials:'same-origin'}).then(r=>{const c=r.clone();caches.open(VERSION).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(h=>h||caches.match('./index.html'))))});
