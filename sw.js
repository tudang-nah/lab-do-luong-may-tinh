// Có mạng thì luôn lấy bản mới nhất, mất mạng thì dùng bản đã lưu.
const C='lab-ee3005';
const F=['./','style.css','wires.js','quiz.js','app.js','icon.svg','manifest.webmanifest',...['lm35','ntc','pt','tc','all','song','rpm','pos','dist','flow','pres','level','beam','ess'].map(k=>'img/'+k+'.svg')];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))))});
