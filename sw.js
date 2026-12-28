/* Sangan service worker: lets the installed app open without a connection.
   Own files: network first, so a new version shows up on the next open; the saved copy is only the fallback.
   Fonts and the MP3 encoder: saved after first use. Everything else (lyrics search, stem model) goes straight to the network. */
const CACHE="sangan-app-v1";
const SHELL=["./","manifest.webmanifest","apple-touch-icon.png","icon-512.png"];
const LIBS=["fonts.googleapis.com","fonts.gstatic.com","cdnjs.cloudflare.com"];

self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});

/* Only removes old app caches. "sangan-models" (the 172 MB stem model) belongs to index.html and stays. */
self.addEventListener("activate",e=>{e.waitUntil(caches.keys()
  .then(ks=>Promise.all(ks.filter(k=>k.startsWith("sangan-app-")&&k!==CACHE).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim()));});

async function save(req,res){if(res.ok){const c=await caches.open(CACHE);await c.put(req,res);}}

async function own(e){
  const page=e.request.mode==="navigate",key=page?"./":e.request;
  const net=fetch(e.request).then(r=>{e.waitUntil(save(key,r.clone()));return r;});
  const cached=()=>caches.match(key,{cacheName:CACHE});
  // On a very slow connection, open the saved copy after 4 s; the new version still downloads for next time.
  const slow=new Promise(r=>setTimeout(r,4000)).then(cached).then(r=>r||net);
  e.waitUntil(net.catch(()=>{}));
  try{return await Promise.race([net,slow]);}
  catch(err){const hit=await cached();if(hit)return hit;throw err;}
}

async function lib(e){
  const hit=await caches.match(e.request.url,{cacheName:CACHE});if(hit)return hit;
  const r=await fetch(e.request.url,{mode:"cors",credentials:"omit"});
  e.waitUntil(save(e.request.url,r.clone()));return r;
}

self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||e.request.headers.has("range"))return;
  const u=new URL(e.request.url);
  if(u.origin===location.origin){if(u.href.startsWith(self.registration.scope))e.respondWith(own(e));}
  else if(LIBS.includes(u.hostname))e.respondWith(lib(e));
});
