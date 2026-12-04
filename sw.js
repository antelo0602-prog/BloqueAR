/* BLOQUES: guarda el juego en el dispositivo para abrirlo al instante y sin señal.
   v100 · Antes cada página esperaba a internet (hasta 3,5 s con mala señal) y recién después abría.
   Ahora abre siempre desde lo guardado en el teléfono, al instante, y la versión nueva llega sola así:
   cada publicación cambia este archivo (número de versión y huella de las páginas), el navegador lo nota en la
   próxima apertura, baja todo lo nuevo en segundo plano y desde la apertura siguiente ya se usa lo nuevo.
   · Nada se borra hasta que lo nuevo está guardado: si algo no se pudo bajar, se conserva la copia anterior.
   · Las partidas, el progreso y lo que se juega en línea no pasan por acá (eso va a la planilla). */
const CACHE='bloques-v121';
const HUELLA='c93fcf42ef14';           // la pone armar.py: cambia si cambia cualquier página
const ARTE='estancia-arte-v74';   // aparte: no se borra con cada versión (cambia sólo si cambia el arte)
// v100 · Los dibujos de FortinAR y los de cada juego (para la imagen de compartir) también van aparte: su nombre lleva la huella
// de esos dibujos, así una versión nueva no obliga a bajarlos de nuevo (FortinAR son 3,4 MB) y siguen andando sin señal.
const DIBUJOS='bloques-dibujos-aa4a34f5';
const JUEGOS_ARTE=['./juegos_arte/ajedrez.svg','./juegos_arte/bloquear.svg','./juegos_arte/buscaminas.svg','./juegos_arte/estancia.webp','./juegos_arte/fortinar.webp','./juegos_arte/invasores.svg','./juegos_arte/laberinto.svg','./juegos_arte/ludo.svg','./juegos_arte/marcar.webp','./juegos_arte/pampa.webp','./juegos_arte/poblar.svg','./juegos_arte/pool.svg','./juegos_arte/solitario.svg','./juegos_arte/sudoku.svg','./juegos_arte/truco.svg','./juegos_arte/uno.svg'];
const FILES=['./','./index.html','./sonidos.html','./poblar.html','./estancia.html','./pampa.html','./truco.html','./uno.html','./ludo.html','./ajedrez.html','./pool.html','./sudoku.html','./solitario.html','./buscaminas.html','./laberinto.html','./invasores.html','./marcar.html','./fortinar.html','./comun.23fc3472.css','./comun.9fa5b33e.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./fuentes/bricolage-800.woff2','./fuentes/atkinson-400.woff2','./fuentes/atkinson-700.woff2'];
const COMUN_RE=/comun\.[0-9a-f]{8}\.(?:css|js)/g, ES_COMUN=/\/comun\.[0-9a-f]{8}\.(?:css|js)$/;
async function deAntes(req){   // una copia guardada por una versión anterior (antes de borrarla)
  for(const k of await caches.keys()){if(k===CACHE||k===ARTE||k===DIBUJOS)continue;const c=await caches.open(k);const r=await c.match(req,{ignoreSearch:true});if(r)return r;}
  return null;
}
self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    // Uno por uno: si falta algún archivo, se usa la copia de la versión anterior y el resto igual queda guardado.
    await Promise.all(FILES.map(async f=>{
      try{const r=await fetch(new Request(f,{cache:'reload'}));if(!r.ok||r.redirected)throw Error(r.status);await c.put(f,r);}
      catch(_){const v=await deAntes(f);if(v)await c.put(f,v).catch(()=>{});}
    }));
    // Cada página guardada tiene que tener guardado SU código común (el del mismo nombre que pide).
    for(const k of await c.keys()){
      if(!/\.html$|\/$/.test(new URL(k.url).pathname))continue;
      const t=await (await c.match(k)).text().catch(()=>'');
      for(const n of new Set(t.match(COMUN_RE)||[])){
        if(await c.match('./'+n))continue;
        try{const r=await fetch('./'+n,{cache:'reload'});if(r.ok)await c.put('./'+n,r);else throw 0;}
        catch(_){const v=await deAntes('./'+n);if(v)await c.put('./'+n,v).catch(()=>{});}
      }
    }
    // Los dibujos de cada juego (chiquitos): se guardan ya, si no estaban.
    const d=await caches.open(DIBUJOS);
    await Promise.all(JUEGOS_ARTE.map(async f=>{if(await d.match(f))return;try{const r=await fetch(f,{cache:'reload'});if(r.ok)await d.put(f,r);}catch(_){}}));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k!==CACHE&&k!==ARTE&&k!==DIBUJOS)await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message',e=>{if(e.data==='version')e.source&&e.source.postMessage({version:CACHE,huella:HUELLA});});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  const nav=req.mode==='navigate';
  // El arte de EstanciAR (estancia_arte/…) no se baja al instalar: cada imagen se guarda la primera vez que se usa
  // y desde ahí sale del celular (si una versión trae arte nuevo, se cambia ARTE y se renueva).
  // v74: los paquetes llevan el hash de su contenido en el nombre (arte_<grupo>.<hash>.bin). Al guardar uno nuevo se borran
  // los otros del mismo grupo (y los viejos sin hash). «?fresco=…» = bajarlo de la red y reemplazar lo guardado.
  if(/\/estancia_arte\//.test(url.pathname)){e.respondWith((async()=>{const c=await caches.open(ARTE),limpio=url.origin+url.pathname,fresco=url.searchParams.has('fresco');
    if(!fresco){const hit=await c.match(limpio);if(hit)return hit;}
    const res=await fetch(fresco?new Request(limpio,{cache:'reload'}):req);
    if(res.ok){await c.put(limpio,res.clone()).catch(()=>{});
      const m=url.pathname.match(/\/(arte_[A-Za-z0-9_]+)\.[0-9a-f]{8}\.bin$/);
      if(m)for(const k of await c.keys()){const pn=new URL(k.url).pathname;if(pn!==url.pathname&&(pn.endsWith('/'+m[1]+'.bin')||new RegExp('/'+m[1]+'\\.[0-9a-f]{8}\\.bin$').test(pn)||/\.webp$/.test(pn)))c.delete(k).catch(()=>{});}}
    return res;})());return;}
  if(url.pathname.endsWith('/sw.js'))return;
  if(/\/(fortinar_arte|juegos_arte)\//.test(url.pathname)){e.respondWith((async()=>{const d=await caches.open(DIBUJOS),limpio=url.origin+url.pathname;
    const hit=await d.match(limpio);if(hit)return hit;
    const res=await fetch(req);if(res.ok&&res.type==='basic')await d.put(limpio,res.clone()).catch(()=>{});return res;})());return;}
  // Cada página se guarda por su dirección, sin el #… ni el ?… (así los links viejos con ?… o #… siguen andando).
  const page=nav?(/\/(index\.html)?$/.test(url.pathname)?'./':url.origin+url.pathname):null;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    // 1) Lo guardado, al instante.
    const hit=nav?(await c.match(page,{ignoreSearch:true})):(await c.match(req,{ignoreSearch:!ES_COMUN.test(url.pathname)}));
    if(hit)return hit;
    // 2) Si no estaba guardado: de internet, y se guarda para la próxima.
    try{
      const res=await fetch(req);
      if(res.ok&&!res.redirected&&res.type==='basic')c.put(nav?page:req,res.clone()).catch(()=>{});
      return res;
    }catch(err){
      // 3) Sin señal y sin copia: el Inicio guardado (o la copia de una versión anterior).
      const alt=nav?(await c.match('./')||await c.match('./index.html')||await deAntes(page)):await deAntes(req);
      if(alt)return alt;
      throw err;
    }
  })());
});
