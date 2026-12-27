/* Kora: abre sem internet. Página: rede primeiro (até 4 s), depois a cópia. Arquivos com versão: cópia primeiro. Dados da conta nunca passam por aqui. */
const C="kora-@V@", BASE=["./","app.js?v=@V@","app.css?v=@V@","supabase.js?v=@V@","inter.woff2","space-grotesk.woff2","manifest.webmanifest","icone.svg","icone-192.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("kora-")&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{ const u=new URL(e.request.url); if(e.request.method!=="GET"||u.origin!==location.origin) return;
  if(e.request.mode==="navigate"){ const casa=u.pathname===new URL("./",location).pathname||u.pathname.endsWith("/index.html");
    e.respondWith((async()=>{ const c=await caches.open(C); try{ const r=await Promise.race([fetch(e.request),new Promise((_,n)=>setTimeout(()=>n(new Error("prazo")),4000))]); if(casa&&r.ok) c.put("./",r.clone()); return r; }catch(x){ return (casa&&await c.match("./"))||fetch(e.request); } })()); return; }
  e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request))); });
