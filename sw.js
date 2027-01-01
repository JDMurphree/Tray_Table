// Keeps every file on the phone so the games run with no connection.
// When online it always asks the website first, so every launch gets the newest version; offline it uses the copy.
const C='tray-3.4-8579579553',F=["./", "arcade.js", "baked.js", "boards.js", "core.js", "craps.js", "fonts/barlow-condensed-latin-600-normal.woff2", "fonts/barlow-condensed-latin-700-normal.woff2", "fonts/barlow-latin-400-normal.woff2", "fonts/barlow-latin-600-normal.woff2", "friends.js", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "leader.js", "log.js", "logic.js", "logic2.js", "logic3.js", "manifest.json", "net.js", "party.js", "solo.js", "starts.js", "style.css", "update.js", "version.js", "web.js", "words.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const net=req=>new Promise((ok,no)=>{const t=setTimeout(no,3500);fetch(req,{cache:'no-cache'}).then(r=>{clearTimeout(t);r.ok?ok(r):no()},()=>{clearTimeout(t);no()})});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
  e.respondWith(net(q).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(q,c));return r},()=>caches.match(q,{ignoreSearch:true}).then(r=>r||fetch(q))))});
