/* BloqueAR · código común de todas las páginas (lo arma armar.py; no se edita a mano: la fuente está en fuente/comun/) */
/* ── 01_sonido.js ── */
try{

/* ───────── v77 · El sonido de la app no corta la música del celular ─────────
   Pedido del 25/10: «no se puede escuchar música en el celular mientras se juega».
   · En iOS (Safari 16.4+ y la app instalada) el sonido de una página usa por defecto una «sesión de audio» que pausa a
     Spotify/Apple Music. Con navigator.audioSession.type = 'ambient' la app SE MEZCLA con la música de otras apps.
     Contra: en 'ambient' el sonido de la app respeta el interruptor de silencio (con el celu en silencio, la app no suena).
   · Va antes que todo (es el primer script de cada página) y además envuelve AudioContext para volver a ponerlo justo antes
     de crear cada contexto (iOS a veces lo resetea al volver de segundo plano).
   · En Android y en la compu no hace falta: Chrome ya mezcla el audio de la página con el de otras apps.
   · iOS más viejo (sin audioSession): no hay forma desde una página web de no pausar la otra música si la app suena;
     ahí lo único que se puede hacer es no crear audio hasta que haga falta (los juegos ya lo crean recién con el primer
     sonido) y bajar el sonido de la app desde sus menús. */
(function(){
'use strict';
function ambient(){try{const s=navigator.audioSession;if(s&&s.type!=='ambient')s.type='ambient';}catch(_){}}
ambient();
for(const k of ['AudioContext','webkitAudioContext']){
  const C=window[k];if(!C||C.__ambient)continue;
  const W=function(...a){ambient();return new C(...a);};
  W.prototype=C.prototype;W.__ambient=true;try{Object.setPrototypeOf(W,C);}catch(_){}
  try{window[k]=W;}catch(_){}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)ambient();});
window.addEventListener('pageshow',ambient);
window.SONIDO={ambient,tipo:()=>{try{return navigator.audioSession?navigator.audioSession.type:null;}catch(_){return null;}}};
})();


}catch(e){setTimeout(function(){throw e;});}
/* ── 03_comun.js ── */
try{

/* ───────── v89 · Lo común de toda la app (interfaz «A · Pampa al atardecer») ─────────
   Lo inyectan build.sh y package.sh en TODAS las páginas, justo después de chat/sonido.js (antes que cualquier juego
   cree su sonido). Va con comun/comun.css. Pedido del 09/11: «rediseñar la interfaz de la app… algo que la gente
   quiera usar» → opción A. Etapa 1: lo mismo en los 16 juegos, sin tocar cómo se juega cada uno.

   API (window.BLQ_UI):
     icono(nombre, tam)            SVG de línea: casa, grilla, estancia, gente, persona, buscar, ayuda, mas, volver,
                                   charla, cerrar, sonido, mesa, partidas
     hoja({titulo, html|el, alCerrar, clase, sinX}) → {el, cuerpo, cerrar}   hoja de abajo (se cierra tocando afuera,
                                   arrastrando para abajo, con ✕ o Escape)
     comoSeJuega({juego, pasos, reglas, prueba, completas})   la hoja «Cómo se juega» (3 pasos + reglas plegadas)
     finPartida({juego, resultado, detalle, icono, ganado:{oro,xp,racha,pesos}, objeto:{icono,nombre,nota},
                 revancha, otro, estancia, nivel:{lv,into,need}}) → hoja con el fin de partida común
     aviso({titulo, texto, icono, tipo:'info'|'amigo'|'alerta', accion:{texto,fn}, urgente, ms})
                                   cola ÚNICA: de a uno, arriba, 5 s, sin aceptar toques los primeros 500 ms (TOQUE).
                                   Dentro de una partida sólo pasan 'amigo' y urgente; lo demás queda en pendientes()
     pendientes() → [{…, t}]       lo que no se mostró (para «Hoy»), quitarPendiente(i)
     volumen() / volumen(v)        volumen general 0..1 de TODO el sonido de la app (música y efectos de cada juego)
     volumenHtml()                 la fila con la barrita (la usan el menú ⋯ de cada juego y Vos › Ajustes)
     cabecera({juego, titulo, alVolver, ayuda, menu:[{texto,fn}], el})   cabecera común para páginas sin barra .top;
                                   en las que ya tienen .top, comun.js la rearma solo
     enPartida(bool)               el juego avisa que hay una partida en curso (los avisos esperan)
     juego()                       id del juego de esta página
   Datos guardados (sólo de este aparato, no viajan): 'bloques-volumen', 'bloques-csj-visto' (juegos cuyo «?» ya se abrió).
   Llave de emergencia: localStorage 'bloques-piel-a'='0' apaga la piel A en los juegos (queda la vieja). */
(function(){
'use strict';
if(window.BLQ_UI)return;
const ls={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(_){}},
  json(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')??d;}catch(_){return d;}}};
/* v90 · Color de la app: 'azul' (predeterminado) o 'verde'. Se guarda en blq-ajustes-v89.tema y se pone en
   <html data-tema> acá mismo (comun.js va en el <head> de todas las páginas: no hay parpadeo). */
const TEMA_COLOR={azul:'#0E1626',verde:'#1B2E24'};
function temaLeer(){try{const o=JSON.parse(localStorage.getItem('blq-ajustes-v89')||'{}')||{};return o.tema==='verde'?'verde':'azul';}catch(_){return 'azul';}}
function temaPoner(t){const h=document.documentElement;h.setAttribute('data-tema',t);
  try{let m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',TEMA_COLOR[t]);}catch(_){}}
temaPoner(temaLeer());
window.BLQ_tema={get:temaLeer,set(t){t=t==='verde'?'verde':'azul';let o={};try{o=JSON.parse(localStorage.getItem('blq-ajustes-v89')||'{}')||{};}catch(_){}
  o.tema=t;try{localStorage.setItem('blq-ajustes-v89',JSON.stringify(o));}catch(_){}temaPoner(t);
  try{dispatchEvent(new CustomEvent('blq-ajustes',{detail:{k:'tema',v:t}}));}catch(_){}return t;}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const quieto=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches||localStorage.getItem('bloques-efectos')==='0'||document.documentElement.classList.contains('blq-sin-anim');}catch(_){return false;}};
const PAG=((location.pathname.split('/').pop()||'').replace(/\.html$/,'').replace(/-armado$/,'')||'index').toLowerCase();
const JUEGO=({index:'bloquear',bloques:'bloquear',bloqueAR:'bloquear'})[PAG]||PAG;

/* ── Volumen general: un «GainNode» delante del parlante de cada AudioContext ──
   Todos los juegos hacen su sonido con Web Audio (nadie usa <audio>), así que alcanza con envolver AudioContext: cada
   contexto nuevo conecta todo a ctx.destination, que pasa a ser una perilla común. Con 1 (lo de siempre) no cambia nada. */
const VK='bloques-volumen';
const volGuardado=()=>{const v=parseFloat(ls.get(VK));return isFinite(v)?Math.min(1,Math.max(0,v)):1;};
let VOL=volGuardado();
const PERILLAS=[];
const NIVEL={truco:1.5,uno:3.5,ludo:5,ajedrez:2.6,poblar:0.85,invasores:1.8,marcar:0.24,fortinar:0.7,laberinto:2.2,index:0.42,estancia:3};   // v98: lo que no figura queda en 1
function aplicarVol(){for(let i=PERILLAS.length-1;i>=0;i--){const r=PERILLAS[i],g=r.deref?r.deref():r;if(!g){PERILLAS.splice(i,1);continue;}
  try{const c=g.context;g.gain.cancelScheduledValues(c.currentTime);g.gain.setTargetAtTime(VOL*VOL,c.currentTime,.03);}catch(_){try{g.gain.value=VOL*VOL;}catch(__){}}}}   // curva cuadrática: la barrita se siente pareja al oído
for(const k of ['AudioContext','webkitAudioContext']){
  const C=window[k];if(!C||C.__perilla)continue;
  const W=function(...a){const ctx=new C(...a);
    try{const real=ctx.destination,g=ctx.createGain();g.gain.value=VOL*VOL;g.connect(real);
      // v98 · Volumen parejo entre juegos: antes de la perilla general, cada juego pasa por su «nivel» (medido con
      // pruebas/auditoria/sonido.py: los más callados suben, los más fuertes bajan) y por un tope que no deja saturar.
      // Los toques de interfaz y la música de mesa (__BLQ_SIN_NIVEL) van directo. Llave: 'bloques-nivel'='0'.
      let entrada=g;
      try{if(!window.__BLQ_SIN_NIVEL&&ls.get('bloques-nivel')!=='0'){const pg=(location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')||'index';
          const tr=ctx.createGain();tr.gain.value=NIVEL[pg]||1;const tope=ctx.createDynamicsCompressor();
          tope.threshold.value=-9;tope.knee.value=6;tope.ratio.value=12;tope.attack.value=0.003;tope.release.value=0.12;tr.connect(tope);tope.connect(g);entrada=tr;}}catch(_){entrada=g;}
      Object.defineProperty(ctx,'destination',{configurable:true,get(){return entrada;}});
      PERILLAS.push(typeof WeakRef==='function'?new WeakRef(g):g);}catch(_){}
    return ctx;};
  W.prototype=C.prototype;W.__perilla=true;W.__ambient=C.__ambient;try{Object.setPrototypeOf(W,C);}catch(_){}
  try{window[k]=W;}catch(_){}
}
function volumen(v){if(v===undefined)return VOL;VOL=Math.min(1,Math.max(0,Number(v)||0));ls.set(VK,String(Math.round(VOL*100)/100));aplicarVol();
  document.querySelectorAll('.bq-vol input').forEach(i=>{if(+i.value!==Math.round(VOL*100)){i.value=Math.round(VOL*100);}const o=i.parentNode.querySelector('output');if(o)o.textContent=Math.round(VOL*100)+'%';});
  try{dispatchEvent(new CustomEvent('bloques-volumen',{detail:VOL}));}catch(_){}return VOL;}
addEventListener('storage',e=>{if(e.key===VK){VOL=volGuardado();aplicarVol();}});

/* ── Íconos de línea (2 px, puntas redondeadas) ── */
const P={
  casa:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  grilla:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  estancia:'<path d="M2 21h20M4 21V11l8-6 8 6v10"/><path d="M9 21v-5h6v5"/><path d="M12 5V2"/>',
  gente:'<circle cx="9" cy="8" r="4"/><path d="M1 21c0-4 3.5-6 8-6s8 2 8 6"/><path d="M16 4a4 4 0 0 1 0 8M23 21c0-3-2-5-5-5.6"/>',
  persona:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-7 8-7s8 3 8 7"/>',
  buscar:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  ayuda:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/>',
  mas:'<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  volver:'<path d="M15 5l-7 7 7 7"/>',
  charla:'<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
  mesa:'<path d="M3 6h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-4 3v-3H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z"/><path d="M19 9h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1v3l-3-3h-4"/>',
  partidas:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  cerrar:'<path d="M6 6l12 12M18 6L6 18"/>',
  sonido:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  mudo:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 10l4 4M21 10l-4 4"/>',
  amigo:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M19 8v6M16 11h6"/>'
};
/* ───────── v97b · Íconos propios, rellenos (estilo 2, elegido por el usuario el 13/11) ─────────
   Un solo juego de dibujos para toda la app, en lugar de emojis (que se ven distintos en cada teléfono).
   · BLQ_UI.icono(nombre) devuelve el dibujo relleno cuando existe (la barra de arriba y las pestañas usan los mismos).
   · En botones, links y renglones de menú, el emoji del principio se cambia solo por su dibujo (EMO, abajo). No se toca el texto
     ni lo que hace el botón; los emojis que son parte del juego (el mate, los animales, las caritas del chat) quedan como están.
   · Llave de emergencia: localStorage 'bloques-iconos'='0' vuelve a los emojis. Un botón con data-sin-ico no se toca. */
const BQI_SPRITE='<svg xmlns="http://www.w3.org/2000/svg" id="bqi-sprite" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden" stroke-linecap="round" stroke-linejoin="round"><symbol id="bqi-chat" viewBox="0 0 24 24"><mask id="bqm-chat" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M8 11h.01M12 11h.01M16 11h.01" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-chat)"><path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-mesa" viewBox="0 0 24 24"><path d="M3 6h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-4 3v-3H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M19 9h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1v3l-3-3h-4" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-amigos" viewBox="0 0 24 24"><path d="M9 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M1.5 21c0-4 3.3-6 7.5-6s7.5 2 7.5 6z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M16 4.2a4 4 0 0 1 0 7.6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M22.5 21c0-3-1.8-4.9-4.6-5.6" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-amigo" viewBox="0 0 24 24"><path d="M9 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M19 8v6M16 11h6" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-juegos" viewBox="0 0 24 24"><mask id="bqm-juegos" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M7.5 10v3M6 11.5h3" fill="none" stroke="#000" stroke-width="2.1"/><path d="M15.5 10.5h.01M18 12.5h.01" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-juegos)"><path d="M7 7h10a5 5 0 0 1 5 5v2.5a3 3 0 0 1-5.6 1.5L15.5 15h-7l-.9 1.5A3 3 0 0 1 2 14.5V12a5 5 0 0 1 5-5z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-tablas" viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M8 5.5H5a3 3 0 0 0 3 3.6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16 5.5h3a3 3 0 0 1-3 3.6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 13v4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M8.5 20h7" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M10 17h4" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-vos" viewBox="0 0 24 24"><path d="M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M4 21c0-4 3.5-7 8-7s8 3 8 7z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></symbol><symbol id="bqi-estancia" viewBox="0 0 24 24"><mask id="bqm-estancia" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M9.5 21v-5h5v5" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-estancia)"><path d="M4 21V11l8-6 8 6v10z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g><path d="M2 21h20" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 5V2" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-casa" viewBox="0 0 24 24"><mask id="bqm-casa" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M10 21v-6h4v6" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-casa)"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-grilla" viewBox="0 0 24 24"><path d="M5 3h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M16 3h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M5 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M16 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></symbol><symbol id="bqi-ayuda" viewBox="0 0 24 24"><mask id="bqm-ayuda" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14" fill="none" stroke="#000" stroke-width="2.1"/><path d="M12 17.5v.01" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-ayuda)"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-logros" viewBox="0 0 24 24"><mask id="bqm-logros" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M12 12.5l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-logros)"><path d="M12 9a6 6 0 1 0 0 12a6 6 0 0 0 0-12z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g><path d="M8.5 9.5L6 3h4l2 4 2-4h4l-2.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-sonido" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M17 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M19.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-mudo" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M17 10l4 4M21 10l-4 4" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-megafono" viewBox="0 0 24 24"><path d="M3 10v4h3l8 5V5l-8 5z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M18 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-compartir" viewBox="0 0 24 24"><path d="M12 15V4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M8 8l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-instalar" viewBox="0 0 24 24"><path d="M12 4v11" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M8 11l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M5 20h14" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-ajustes" viewBox="0 0 24 24"><path d="M16 5a2 2 0 1 0 0 4a2 2 0 0 0 0-4z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M8 15a2 2 0 1 0 0 4a2 2 0 0 0 0-4z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M4 7h10M18 7h2" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M4 17h2M10 17h10" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-salir" viewBox="0 0 24 24"><path d="M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M14 8l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M18 12H9" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-duelo" viewBox="0 0 24 24"><path d="M5 4l9.5 9.5M4 4h3.5M4 4v3.5M12.5 17.5l5-5M16 16l4 4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M19 4L9.5 13.5M20 4h-3.5M20 4v3.5M11.5 17.5l-5-5M8 16l-4 4" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-mapa" viewBox="0 0 24 24"><mask id="bqm-mapa" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M9 4v14M15 6v14" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-mapa)"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-compu" viewBox="0 0 24 24"><mask id="bqm-compu" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M8.5 13v.01M15.5 13v.01" fill="none" stroke="#000" stroke-width="2.1"/><path d="M9 17h6" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-compu)"><path d="M5 8h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g><path d="M12 8V4.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 3.6v.01" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-calendario" viewBox="0 0 24 24"><mask id="bqm-calendario" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M3.5 10h17" fill="none" stroke="#000" stroke-width="2.1"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-calendario)"><path d="M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g><path d="M8 3v3M16 3v3" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-mundo" viewBox="0 0 24 24"><mask id="bqm-mundo" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M3 12h18" fill="none" stroke="#000" stroke-width="2.1"/><path d="M12 3c3.2 3 3.2 15 0 18" fill="none" stroke="#000" stroke-width="2.1"/><path d="M12 3c-3.2 3-3.2 15 0 18" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-mundo)"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-dado" viewBox="0 0 24 24"><mask id="bqm-dado" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-dado)"><path d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-link" viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-lista" viewBox="0 0 24 24"><mask id="bqm-lista" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M8 8h8M8 12h8M8 16h5" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-lista)"><path d="M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-repetir" viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.6-5.9" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-blanco" viewBox="0 0 24 24"><mask id="bqm-blanco" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 0 0 0-9z" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-blanco)"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-tutorial" viewBox="0 0 24 24"><path d="M12 4L2 9l10 5 10-5z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M6 13v4c2 2 10 2 12 0v-4l-6 3z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M22 9v5" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-correo" viewBox="0 0 24 24"><mask id="bqm-correo" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M4 8l8 5 8-5" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-correo)"><path d="M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-apariencia" viewBox="0 0 24 24"><mask id="bqm-apariencia" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M7.5 12.5h.01M9.5 8.5h.01M14 7.5h.01M17 11h.01" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-apariencia)"><path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.3.3-2.8 1.8-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-sumar" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-reloj" viewBox="0 0 24 24"><mask id="bqm-reloj" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M12 7.5V12l3 2" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-reloj)"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-ropa" viewBox="0 0 24 24"><path d="M8.5 3L3 6l2 4 2-1v11h10V9l2 1 2-4-5.5-3c-1 2-4 2-5 0z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></symbol><symbol id="bqi-caja" viewBox="0 0 24 24"><mask id="bqm-caja" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M3.5 8.3l8.5 3.7 8.5-3.7" fill="none" stroke="#000" stroke-width="2.1"/><path d="M12 12v8.5" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-caja)"><path d="M3 8l9-4 9 4v9l-9 4-9-4z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-buscar" viewBox="0 0 24 24"><path d="M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14z" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M20 20l-4-4" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-pausa" viewBox="0 0 24 24"><path d="M7 5h3v14H7z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M14 5h3v14h-3z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></symbol><symbol id="bqi-herramienta" viewBox="0 0 24 24"><path d="M13 5l2-2 6 6-2 2z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M14.5 9.5L5 19" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-borrar" viewBox="0 0 24 24"><mask id="bqm-borrar" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M10 11v6M14 11v6" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-borrar)"><path d="M6 7h12l-1 13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g><path d="M4 7h16" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M9.5 6.5V4h5v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-pin" viewBox="0 0 24 24"><mask id="bqm-pin" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M12 9v.01" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-pin)"><path d="M12 3a6 6 0 0 0-6 6c0 4.5 6 12 6 12s6-7.5 6-12a6 6 0 0 0-6-6z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-tienda" viewBox="0 0 24 24"><path d="M5 7h15l-1.5 8h-12z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M2 4h2.5L5 7" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M8.5 19.5v.01M16.5 19.5v.01" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-pantalla" viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-camara" viewBox="0 0 24 24"><mask id="bqm-camara" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M12 10a3 3 0 1 0 0 6a3 3 0 0 0 0-6z" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-camara)"><path d="M4 7h3l2-2h6l2 2h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-rayo" viewBox="0 0 24 24"><path d="M13 2L4 14h6l-1 8 9-12h-6z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></symbol><symbol id="bqi-bandera" viewBox="0 0 24 24"><path d="M6 4h12l-3 4 3 4H6z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M6 3v18" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol><symbol id="bqi-carpeta" viewBox="0 0 24 24"><path d="M3 6h6l2 2h10v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></symbol><symbol id="bqi-lapiz" viewBox="0 0 24 24"><mask id="bqm-lapiz" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M13.5 7.5l3 3" fill="none" stroke="#000" stroke-width="2.1"/></mask><g mask="url(#bqm-lapiz)"><path d="M4 20l1-4L16 5l3 3L8 19z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></g></symbol><symbol id="bqi-destello" viewBox="0 0 24 24"><path d="M12 3l2 6 6 3-6 3-2 6-2-6-6-3 6-3z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></symbol><symbol id="bqi-vibrar" viewBox="0 0 24 24"><path d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/><path d="M3 9v6M21 9v6" fill="none" stroke="currentColor" stroke-width="2.4"/></symbol></svg>';
const BQI_EMO={"💬": "chat", "💭": "mesa", "👥": "amigos", "🎮": "juegos", "🏆": "tablas", "👤": "vos", "🏡": "estancia", "❓": "ayuda", "🏅": "logros", "🔊": "sonido", "🔇": "mudo", "📣": "megafono", "📲": "compartir", "⚙": "ajustes", "🚪": "salir", "⚔": "duelo", "🗺": "mapa", "🤖": "compu", "📅": "calendario", "🌐": "mundo", "🌎": "mundo", "🎲": "dado", "🔗": "link", "📜": "lista", "📋": "lista", "📖": "lista", "🔁": "repetir", "🎯": "blanco", "🎓": "tutorial", "📮": "correo", "🎨": "apariencia", "➕": "sumar", "⬇": "instalar", "⏱": "reloj", "⏳": "reloj", "⏲": "reloj", "🕘": "reloj", "👕": "ropa", "🎒": "caja", "📦": "caja", "🔍": "buscar", "⏸": "pausa", "🛠": "herramienta", "🧑": "vos", "🙂": "vos", "🏠": "casa", "📨": "correo", "🗑": "borrar", "📌": "pin", "🛒": "tienda", "⛶": "pantalla", "📷": "camara", "⚡": "rayo", "📳": "vibrar", "🚩": "bandera", "🏁": "bandera", "🏳": "bandera", "📤": "compartir", "🧭": "mapa", "📂": "carpeta", "📝": "lapiz", "✏": "lapiz", "✨": "destello"},BQI_NOM={"chat": "Chat", "mesa": "Chat de la mesa", "amigos": "Amigos", "juegos": "Juegos", "tablas": "Tablas", "vos": "Perfil", "estancia": "Estancia", "ayuda": "Ayuda", "logros": "Logros", "sonido": "Sonido", "mudo": "Sin sonido", "megafono": "Avisos", "compartir": "Compartir", "ajustes": "Ajustes", "salir": "Salir", "duelo": "Duelo", "mapa": "Mapa", "compu": "Compu", "calendario": "Calendario", "mundo": "En línea", "dado": "Dados", "link": "Link", "lista": "Lista", "repetir": "Repetir", "blanco": "Objetivo", "tutorial": "Tutorial", "correo": "Correo", "apariencia": "Apariencia", "sumar": "Agregar", "instalar": "Instalar", "reloj": "Tiempo", "ropa": "Ropa", "caja": "Guardado", "buscar": "Buscar", "pausa": "Pausa", "herramienta": "Construir", "borrar": "Borrar", "pin": "Fijar", "tienda": "Tienda", "pantalla": "Pantalla completa", "camara": "Cámara", "rayo": "En vivo", "bandera": "Bandera", "carpeta": "Guardadas", "lapiz": "Anotar", "destello": "Efectos", "vibrar": "Vibración", "casa": "Inicio"};
const BQI_DE={charla:'chat',gente:'amigos',persona:'vos',partidas:'lista'};   // nombres viejos de icono() → dibujo relleno
const bqiOn=()=>ls.get('bloques-iconos')!=='0';
function bqiSprite(){if(document.getElementById('bqi-sprite')||!document.body)return;const d=document.createElement('div');d.innerHTML=BQI_SPRITE;document.body.insertBefore(d.firstChild,document.body.firstChild);}
function bqi(n,t){const s=t?` width="${t}" height="${t}"`:'';return `<svg class="bq-ico bqi"${s} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#bqi-${n}"/></svg>`;}
const BQI_RE=new RegExp('^\\s*('+Object.keys(BQI_EMO).join('|')+')\\uFE0F?\\s*','u');
const BQI_SEL='button,a,summary,[role="menuitem"],[role="tab"]';
function bqiUno(el){
  if(!el||el.nodeType!==1||el.hasAttribute('data-sin-ico')||el.closest('.topbar,[data-sin-ico],.cx-msgs,.cx-burb,[contenteditable]'))return;
  let n=el.firstChild;while(n&&((n.nodeType===3&&!n.nodeValue.trim())||n.nodeType===8))n=n.nextSibling;
  if(n&&n.nodeType===1&&n.tagName==='SPAN'&&n.childNodes.length===1&&n.firstChild.nodeType===3&&!n.className)n=n.firstChild;   // <span>💬</span> Texto
  if(!n||n.nodeType!==3)return;let m=n.nodeValue.match(BQI_RE);
  if(!m){const k=n.nodeValue.match(/^\s*(🧩|🃏|🎱|🎴|♟)\uFE0F?\s*(?=\S.*\bnuev[oa]\b)/iu);if(k){m=[k[0],'➕'];}}if(!m)return;
  const nom=BQI_EMO[m[1]],resto=n.nodeValue.slice(m[0].length),t=document.createElement('template');t.innerHTML=bqi(nom);const sv=t.content.firstChild;
  const solo=!resto.trim()&&!n.nextSibling;if(!solo)sv.classList.add('bqi-t');
  n.nodeValue=resto;n.parentNode.insertBefore(sv,n);
  if(solo&&n.parentNode===el&&!el.getAttribute('aria-label')&&!el.title)el.setAttribute('aria-label',BQI_NOM[nom]||nom);}
function bqiTodo(raiz){try{if(!raiz||raiz.nodeType!==1)return;if(raiz.matches(BQI_SEL))bqiUno(raiz);raiz.querySelectorAll(BQI_SEL).forEach(bqiUno);}catch(_){}}
function bqiArrancar(){if(!bqiOn()||!document.body)return;bqiSprite();document.documentElement.classList.add('bqi-on');bqiTodo(document.body);
  let cola=new Set(),T=0;const correr=()=>{T=0;const c=cola;cola=new Set();c.forEach(e=>{if(e.isConnected)bqiTodo(e);});};
  try{new MutationObserver(ms=>{for(const m of ms){if(m.type!=='childList'||!m.addedNodes.length)continue;const tg=m.target;if(tg.nodeType!==1)continue;
      const b=tg.closest(BQI_SEL);if(b)cola.add(b);else for(const a of m.addedNodes)if(a.nodeType===1&&!(a.classList&&a.classList.contains('bqi')))cola.add(a);}
    if(cola.size&&!T)T=setTimeout(correr,0);}).observe(document.body,{childList:true,subtree:true});}catch(_){}}
function icono(n,t){const rn=BQI_DE[n]||n;if(bqiOn()&&BQI_SPRITE.indexOf('id="bqi-'+rn+'"')>0){bqiSprite();return bqi(rn,t||22);}const p=P[n]||P.ayuda,s=t||22;return `<svg class="bq-ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`;}

/* ── Textos de «Cómo se juega»: 3 pasos cortos y las reglas que importan, para los 16 ── */
const N={bloquear:'BloqueAR',poblar:'PoblAR',estancia:'EstanciAR',pampa:'La Gran Pampa',truco:'TrucAR',uno:'UnoAR',ludo:'LudAR',pool:'PoolAR',ajedrez:'AjedrezAR',
  laberinto:'LaberintAR',invasores:'InvasorAR',marcar:'MarcAR',fortinar:'FortinAR',sudoku:'SudokAR',solitario:'SolitARio',buscaminas:'BuscaminAR'};
const AY={
  bloquear:{p:['Las piezas caen de a una: movelas y girálas para que encajen.','Cada fila completa se borra y suma puntos; varias juntas suman mucho más.','Si las piezas llegan arriba, se termina. Con un amigo, las filas que borrás le suben a él.'],
    r:['En el celular: deslizá para mover, tocá para girar y deslizá para abajo para bajarla rápido.','En la compu: flechas para mover, ↑ para girar, espacio para tirarla de golpe.','La pieza que viene se ve al costado: pensá la jugada antes.']},
  poblar:{p:['Tirás los dados: cada terreno con ese número le da su recurso a los ranchos que lo tocan.','Con los recursos hacés caminos, ranchos y pueblos; cambiás con los demás o con el puerto.','Gana el primero que llega a los puntos de la partida (15 de a dos, 10 de a tres o cuatro).'],
    r:['Al empezar cada uno pone dos ranchos y dos caminos, en serpiente.','Un rancho da 1 carta y un pueblo 2.','Con un 7 sale el malón: quien tenga muchas cartas pierde la mitad.']},
  estancia:{p:['Sembrá en tus parcelas y cosechá cuando estén listas.','Vendé en el almacén, comprá animales y cosas, y mejorá el casco.','Jugando a los otros juegos ganás oro y premios para tu estancia.'],
    r:['Los animales hay que alimentarlos; dan productos que se venden.','De noche puede caer un malón: armá defensas y avisá a tus amigos.','Tus amigos pueden visitar tu estancia y vos la de ellos.']},
  pampa:{p:['Cada lunes hay un mapa nuevo: sumate mientras esté abierta la inscripción (el mapa te dice hasta cuándo).','Jugando a cualquier juego ganás leguas; con leguas reclamás parajes pegados a los tuyos.','Cada paraje da puntos por día. El domingo a la medianoche gana el que más juntó.'],
    r:['Si un paraje es de otro, lo podés desafiar: se resuelve con un cruce.','Laguna riega, sierra deja reclamar más lejos, monte se defiende solo.','Con muchos jugadores se abre otra liga con su propio mapa y su copa.']},
  truco:{p:['Cada mano se juega a tres bazas: gana la carta más alta según el orden del truco.','Antes de jugar podés cantar envido; en cualquier momento, truco, para que la mano valga más.','Gana el primero que llega a 30 (o a 15 si elegís partida corta).'],
    r:['Orden: ancho de espadas, ancho de bastos, 7 de espadas, 7 de oros, los 3, los 2, anchos falsos, 12, 11, 10, 7 falsos, 6, 5 y 4.','Envido: dos cartas del mismo palo suman 20 más sus números (las figuras valen 0).','Si no querés, el que cantó se lleva lo anterior.']},
  uno:{p:['Tirá una carta del mismo color o del mismo número que la de arriba del pozo.','Si no tenés, robás una. Las especiales saltan, invierten o hacen robar al que sigue.','Cuando te queda una, ¡UNO! El primero que se queda sin cartas gana la mano.'],
    r:['Los comodines van siempre y te dejan pedir color.','Si te olvidás de cantar UNO y te agarran, robás 2.','Se juega de 2 a 6.']},
  ludo:{p:['Tirás el dado y movés una ficha esa cantidad de casillas.','Con un 6 sacás una ficha de la base y volvés a tirar.','Gana el primero que lleva sus cuatro fichas a la meta del centro.'],
    r:['Si caés donde hay otra ficha, la mandás a su base y tirás otra vez.','En las salidas y en las estrellas no se come.','A la meta se entra con el número justo.']},
  pool:{p:['Apuntá deslizando el dedo; la fuerza la marcás con la barra.','Meté tus bolas (lisas o rayadas) sin meter la blanca.','En Bola 8, cuando metiste las tuyas, cantás tronera y metés la negra para ganar.'],
    r:['Si metés la blanca o tocás primero una bola ajena, es falta: el otro pone la blanca donde quiere.','Bola 9: hay que tocar primero la más baja de la mesa; gana quien mete la 9.','Carambola: sumás tocando las otras dos bolas con la tuya.']},
  ajedrez:{p:['Tocá una pieza y después la casilla adonde va (o arrastrala).','Cada uno mueve una por turno.','Gana el que le da jaque mate al rey del otro.'],
    r:['Se puede jugar contra la compu, en vivo con un amigo o en distendida: una jugada por día.','Enroque, captura al paso y coronación funcionan como siempre.','Tablas: rey ahogado, triple repetición, 50 jugadas o acuerdo.']},
  laberinto:{p:['Deslizá (o usá las flechas) para moverte por el laberinto.','Juntá todas las semillas para pasar de nivel.','Que no te agarren: con las semillas grandes, por un rato los corrés vos a ellos.'],
    r:['Cada laberinto es más rápido que el anterior.','Las frutas que aparecen dan puntos extra.','Hay desafío del día con tabla.']},
  invasores:{p:['Movete de costado y disparale a la fila que baja.','Escondete detrás de los escudos, que se gastan con los tiros.','Si llegan abajo o te quedás sin vidas, se termina. Contra un amigo, gana quien aguante más.'],
    r:['La nave de arriba vale muchos puntos.','En el taller mejorás tu nave con lo que juntás.','En Historia cada nivel trae enemigos nuevos.']},
  marcar:{p:['Moverte con el stick izquierdo (o WASD) y apuntar con el derecho (o el mouse).','Al empezar cada ronda comprás armas en tu base con la plata que ganaste.','En Bomba un equipo la planta y el otro la desactiva; en Zombis aguantan oleadas juntos.'],
    r:['Ganar rondas da más plata; perder también da algo para no quedarse sin nada.','A la mitad de la partida se cambia de lado.','Las partidas «Normal» son las de siempre; hay modos más cortos y más largos.']},
  fortinar:{p:['Tus peones juntan comida, madera y piedra: elegilos y mandalos a trabajar.','Con eso hacés casas, cuarteles y tropas.','En Asalto ganás si tumbás el fortín del rival o si juntás más gloria peleando; Conquista y Express tienen sus propias metas.'],
    r:['Cada facción tiene tropas y una ventaja propia.','Arrastrá para seleccionar a varios; tocá el piso para moverlos.','La compu tiene niveles: empezá en Fácil.']},
  sudoku:{p:['Completá la grilla con números del 1 al 9.','No se pueden repetir en la misma fila, columna ni cuadro de 3×3.','Uno nuevo cada día, con tabla: cuanto más rápido, mejor.'],
    r:['Tocá una casilla y después el número.','Con el lápiz anotás candidatos chiquitos.','Las pistas existen, pero suman tiempo.']},
  solitario:{p:['Ordená las cartas por palo, del 1 al 12, en las cuatro pilas de arriba.','En la mesa se apilan de mayor a menor, alternando palos.','Si te trabás, sacá del mazo.'],
    r:['Tocá una carta y se va sola adonde puede, o arrastrala.','Sólo un rey (12) puede ir a un lugar vacío.','Se puede deshacer.']},
  buscaminas:{p:['Tocá una casilla para destaparla.','El número dice cuántas minas tiene alrededor.','Marcá las minas con la banderita y destapá todo lo demás.'],
    r:['Mantené apretado (o usá el modo banderita) para marcar.','Tocar un número con todas sus minas marcadas destapa lo de alrededor.','Hay desafío del día contra reloj.']}
};
/* Para «Reglas completas»: la ayuda larga que ya tiene cada juego (función global de su página). */
const COMPLETAS=['openHelp','comoSeJuega','reglas','abrirAyuda','verAyuda'];

/* ── Hoja de abajo ── */
const HOJAS=[];
function hoja(o){o=o||{};
  const velo=document.createElement('div');velo.className='bq-velo'+(o.clase?' '+o.clase:'');
  velo.innerHTML=`<div class="bq-hoja" role="dialog" aria-modal="true"${o.titulo?` aria-label="${esc(o.titulo)}"`:''}><button type="button" class="bq-asa" aria-label="Cerrar" tabindex="-1"></button>${o.titulo||!o.sinX?`<div class="bq-hoja-cab">${o.titulo?`<h2>${esc(o.titulo)}</h2>`:'<span style="flex:1"></span>'}${o.sinX?'':`<button type="button" class="bq-x" aria-label="Cerrar">${icono('cerrar',20)}</button>`}</div>`:''}<div class="bq-cuerpo"></div></div>`;
  const h=velo.firstChild,cuerpo=velo.querySelector('.bq-cuerpo');
  if(o.el)cuerpo.appendChild(o.el);else if(o.html)cuerpo.innerHTML=o.html;
  let cerrada=false;const antes=document.activeElement;
  function cerrar(){if(cerrada)return;cerrada=true;velo.classList.remove('on');const i=HOJAS.indexOf(api);if(i>=0)HOJAS.splice(i,1);
    setTimeout(()=>velo.remove(),quieto()?0:260);try{antes&&antes.focus&&antes.focus({preventScroll:true});}catch(_){}try{o.alCerrar&&o.alCerrar();}catch(e){console.error(e);}}
  velo.addEventListener('click',e=>{if(e.target===velo||e.target.closest('.bq-x')||e.target.closest('.bq-asa'))cerrar();});
  // Arrastrar para abajo desde arriba de la hoja la cierra.
  let y0=null;h.addEventListener('pointerdown',e=>{if(h.scrollTop>0||e.target.closest('input,select,textarea,button:not(.bq-asa),a,summary'))return;y0=e.clientY;},{passive:true});
  h.addEventListener('pointermove',e=>{if(y0==null)return;const d=Math.max(0,e.clientY-y0);if(d>4)h.style.transform=`translateY(${d}px)`;},{passive:true});
  const suelta=e=>{if(y0==null)return;const d=e.clientY-y0;y0=null;h.style.transform='';if(d>90)cerrar();};
  h.addEventListener('pointerup',suelta);h.addEventListener('pointercancel',()=>{y0=null;h.style.transform='';});
  document.body.appendChild(velo);
  try{window.TOQUE&&TOQUE.proteger(velo,450);}catch(_){}
  requestAnimationFrame(()=>requestAnimationFrame(()=>velo.classList.add('on')));
  setTimeout(()=>{const f=velo.querySelector('.bq-x')||h;try{f.focus({preventScroll:true});}catch(_){}},60);
  const api={el:velo,hoja:h,cuerpo,cerrar};HOJAS.push(api);return api;}
addEventListener('keydown',e=>{if(e.key==='Escape'&&HOJAS.length){e.stopPropagation();HOJAS[HOJAS.length-1].cerrar();}},true);

/* ── Cómo se juega ── */
function comoSeJuega(o){o=o||{};const j=o.juego||JUEGO,a=AY[j]||{p:[],r:[]},pasos=o.pasos||a.p,reglas=o.reglas||a.r;
  /* v92 (pedido del 11/11): «Cómo se juega» ya no se abre solo la primera vez. Los juegos que lo abrían al entrar
     (con alCerrar = seguir a «Partida nueva») ahora siguen directo; las reglas quedan detrás del «?» y en la entrada.
     El punto del «?» sigue avisando que hay algo para leer. Para forzarlo: o.forzar=true. */
  if(o.alCerrar&&!o.forzar){setTimeout(()=>{try{o.alCerrar();}catch(err){console.error(err);}},0);return null;}
  marcarVisto(j);
  const fn=o.completas||o.alCompletas||(()=>{for(const n of (a.f?[a.f]:COMPLETAS))if(typeof window[n]==='function'&&window[n]!==comoSeJuega)return window[n];return null;})();
  const G=window.BLQ_GUIADA&&window.BLQ_GUIADA.juego===j&&!o.prueba?window.BLQ_GUIADA:null;   // v115: el juego ofrece aprender jugando
  const html=`<ol class="bq-tres">${pasos.map(t=>`<li><span>${esc(t)}</span></li>`).join('')}</ol>
    ${G?`<div class="bq-botones" style="margin-bottom:8px"><button type="button" class="bq-btn borde ancho" data-a="guiada">${esc(G.texto)}</button></div>`:''}
    <div class="bq-botones">${o.prueba?'<button type="button" class="bq-btn prim ancho" data-a="prueba">Jugar una de prueba</button>':`<button type="button" class="bq-btn prim ancho" data-a="ok"${o.alCerrar?' id="h-ok"':''}>Entendido</button>`}</div>
    ${reglas&&reglas.length||fn?`<details class="bq-reglas"><summary>Reglas completas</summary>${reglas&&reglas.length?`<ul>${reglas.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}${fn?'<button type="button" class="bq-btn borde ancho" data-a="todo">Ver la ayuda entera del juego</button>':''}</details>`:''}`;
  let sigue=true;   // o.alCerrar (p. ej. «Partida nueva» la primera vez) corre al cerrar, salvo que se vaya a la ayuda entera
  const H=hoja({titulo:'Cómo se juega',html,clase:'bq-csj',alCerrar:()=>{if(sigue&&o.alCerrar)try{o.alCerrar();}catch(err){console.error(err);}}});
  // La primera vez (con alCerrar) la hoja va «atada» a la capa de hojas del juego (#modal): si el juego (o una prueba)
  // la manda a cerrar, se va también, sin seguir a «Partida nueva».
  const capa=o.alCerrar&&document.getElementById(o.atar||'modal');
  if(capa&&window.MutationObserver){const mo=new MutationObserver(()=>{if(capa.hidden||capa.style.display==='none'){sigue=false;mo.disconnect();H.cerrar();}});
    mo.observe(capa,{attributes:true,attributeFilter:['hidden','style']});const c0=H.cerrar;H.cerrar=()=>{mo.disconnect();c0();};}
  H.cuerpo.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a2=b.dataset.a;if(a2==='todo'||a2==='prueba'||a2==='guiada')sigue=false;H.cerrar();
    if(a2==='guiada'&&G){try{window.BLQ_UI.cerrarEntrada&&window.BLQ_UI.cerrarEntrada();}catch(_){}setTimeout(()=>{try{G.fn();}catch(err){console.error(err);}},quieto()?0:200);}
    if(a2==='prueba')try{o.prueba();}catch(err){console.error(err);}
    if(a2==='todo'&&fn)setTimeout(()=>{try{fn();}catch(err){console.error(err);}},quieto()?0:200);});
  return H;}
function vistos(){const v=ls.json('bloques-csj-visto',[]);return Array.isArray(v)?v:[];}   // v90: si el dato está roto, no rompe la página
function marcarVisto(j){const v=vistos();if(!v.includes(j)){v.push(j);ls.set('bloques-csj-visto',JSON.stringify(v));}document.querySelectorAll('.bq-ayuda .bq-punto').forEach(p=>p.remove());}

/* ── Fin de partida ── */
function finPartida(o){o=o||{};const g=o.ganado||{},R=o.resultado,tit=R==='gano'?'¡Ganaste!':R==='perdio'?'Perdiste':R==='empate'?'Empate':String(R||'Fin de la partida');
  const ico=o.icono||(R==='gano'?'🏆':R==='perdio'?'🌧️':R==='empate'?'🤝':'🏁');
  const cajas=[];if(g.oro)cajas.push([`+${g.oro}`,'🪙 oro']);if(g.pesos)cajas.push([`+${g.pesos}`,'pesos']);if(g.xp)cajas.push([`+${g.xp}`,'experiencia']);if(g.racha)cajas.push([String(g.racha),g.racha===1?'día de racha':'días de racha']);
  const ob=o.objeto;let nv=o.nivel;
  if(!nv&&window.RANGOS&&RANGOS.levelInfo&&RANGOS.xp)try{const L=RANGOS.levelInfo(RANGOS.xp(o.juego||JUEGO));nv={lv:L.lv,into:L.into,need:L.need};}catch(_){}
  const html=`<div class="bq-fin"><div class="bq-fin-ico" aria-hidden="true">${ico}</div><div class="bq-res">${esc(tit)}</div>${o.detalle?`<p class="bq-tanteo">${esc(o.detalle)}</p>`:''}
    ${cajas.length?`<div class="bq-ganado">${cajas.map(c=>`<div><b>${esc(c[0])}</b><small>${esc(c[1])}</small></div>`).join('')}</div>`:''}
    ${ob?`<div class="bq-objeto"><span class="bq-oi" aria-hidden="true">${ob.icono||'🎁'}</span><span><b>${esc(ob.nombre||'')}</b><small>${esc(ob.nota||'Nuevo para tu estancia · ya está en Lo mío')}</small></span></div>`:''}
    ${nv?`<div class="bq-nivel"><small><span>Nivel ${nv.lv}</span><span>${nv.into} / ${nv.need}</span></small><div class="bq-barra"><i></i></div></div>`:''}
    <div class="bq-botones">${o.revancha?'<button type="button" class="bq-btn prim ancho" data-a="revancha">Revancha</button>':''}
      <div class="bq-botones dos" style="margin-top:0"><button type="button" class="bq-btn" data-a="otro">Otro juego</button><button type="button" class="bq-btn" data-a="estancia">Ir a la estancia</button></div></div></div>`;
  const H=hoja({html,clase:'bq-finh',sinX:false,alCerrar:o.alCerrar});
  const b=H.el.querySelector('.bq-barra i');if(b&&nv){const pct=Math.round(100*nv.into/Math.max(1,nv.need));if(quieto())b.style.width=pct+'%';else setTimeout(()=>b.style.width=pct+'%',60);}
  H.cuerpo.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a;H.cerrar();
    if(a==='revancha'&&o.revancha)return o.revancha();
    if(a==='otro')return o.otro?o.otro():(location.href='./#juegos');
    if(a==='estancia')return o.estancia?o.estancia():(location.href='estancia.html');});
  return H;}

/* ── Avisos: una sola cola para toda la app ── */
const AV={cola:[],el:null,actual:null,timer:0,partida:false,sesion:0};
const PK='bloques-avisos-pend';
function pendientes(){return ls.json(PK,[]);}
function guardarPend(a){const L=pendientes();L.push({titulo:a.titulo||'',texto:a.texto||'',icono:a.icono||'',tipo:a.tipo||'info',t:Date.now()});ls.set(PK,JSON.stringify(L.slice(-20)));}
function quitarPendiente(i){const L=pendientes();if(i==null)L.length=0;else L.splice(i,1);ls.set(PK,JSON.stringify(L));}
const jugando=()=>{if(AV.partida)return true;try{return !!(window.CHAT&&CHAT.ocupado&&CHAT.ocupado());}catch(_){return false;}};   // cada juego ya le dice al chat si hay partida (busy)
function aviso(o){o=o||{};const pasa=o.urgente||o.tipo==='amigo'||o.tipo==='alerta';
  if(jugando()&&!pasa){guardarPend(o);return false;}
  if(!pasa&&AV.sesion>=3){guardarPend(o);return false;}    // máximo 3 por sesión que no sean de amigos
  if(!pasa)AV.sesion++;
  AV.cola.push(o);if(!AV.actual)siguiente();return true;}
function siguiente(){const o=AV.cola.shift();if(!o){AV.actual=null;return;}AV.actual=o;
  const mostrar=()=>{let el=AV.el;if(!el){el=AV.el=document.createElement('div');el.className='bq-aviso';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.appendChild(el);}
    el.className='bq-aviso'+(o.tipo==='alerta'?' alerta':'');
    try{const cab=document.querySelector('.bq-cab');const r=cab&&cab.getBoundingClientRect();el.style.top=(r&&r.height>0&&r.bottom<160)?(r.bottom+6)+'px':'';}catch(_){}   // v89: debajo de la cabecera, así no tapa ← ni ⋯
    el.innerHTML=`${o.icono?`<span class="bq-av-i" aria-hidden="true">${esc(o.icono)}</span>`:''}<span class="bq-av-t">${o.titulo?`<b>${esc(o.titulo)}</b>`:''}${esc(o.texto||'')}</span>${o.accion?`<button type="button" data-a="ir">${esc(o.accion.texto||'Ver')}</button>`:''}<button type="button" class="bq-av-x" data-a="x" aria-label="Cerrar">${icono('cerrar',18)}</button>`;
    el.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;fuera();if(a==='ir')try{o.accion.fn&&o.accion.fn();}catch(err){console.error(err);}};
    requestAnimationFrame(()=>{el.classList.add('on');el.classList.remove('listo');setTimeout(()=>el.classList.add('listo'),500);});   // 500 ms sin aceptar toques
    clearTimeout(AV.timer);AV.timer=setTimeout(fuera,o.ms||5000);};
  if(window.TOQUE&&!o.urgente)TOQUE.cuando(mostrar,700,4000);else mostrar();}
function fuera(){clearTimeout(AV.timer);const el=AV.el;if(el){el.classList.remove('on','listo');}setTimeout(siguiente,quieto()?0:300);}
function enPartida(v){AV.partida=!!v;}

/* ── Volumen: la fila ── */
function volumenHtml(){const v=Math.round(VOL*100);return `<div class="bq-vol"><span aria-hidden="true">${icono(v?'sonido':'mudo')}</span><label for="bq-vol-${++volN}">Volumen</label><input id="bq-vol-${volN}" type="range" min="0" max="100" step="5" value="${v}" aria-label="Volumen general de la app"><output>${v}%</output></div>`;}
let volN=0;
document.addEventListener('input',e=>{const i=e.target;if(!i||!i.closest||!i.closest('.bq-vol'))return;volumen(i.value/100);
  const ic=i.closest('.bq-vol').querySelector('span');if(ic)ic.innerHTML=icono(+i.value?'sonido':'mudo');},true);

/* ── Cabecera común ── */
function botonAyuda(j){const b=document.createElement('button');b.type='button';b.className='icon-btn bq-ayuda';b.id='bq-ayuda';b.setAttribute('aria-label','Cómo se juega');b.title='Cómo se juega';
  b.innerHTML=icono('ayuda')+(vistos().includes(j)?'':'<span class="bq-punto" aria-hidden="true"></span>');
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(typeof window.BLQ_AYUDA_PROPIA==='function'){marcarVisto(j);const p=b.querySelector('.bq-punto');if(p)p.remove();window.BLQ_AYUDA_PROPIA();return;}comoSeJuega({juego:j});});return b;}
const ICONO_DE={'btn-chat':'charla','btn-mesa':'mesa','btn-partidas':'partidas','btn-menu':'mas','btn-friend':'amigo'};
function ponerIcono(b,n){if(!b||b.dataset.bqIco)return;b.dataset.bqIco='1';
  const extra=[...b.querySelectorAll('.badge,.cx-badge,.cx-ondot')];b.innerHTML=icono(n);extra.forEach(x=>b.appendChild(x));}
function rearmarTop(top,j){if(!top||top.classList.contains('bq-cab'))return;top.classList.add('bq-cab');
  const atras=top.querySelector('#btn-games');
  if(atras){atras.innerHTML=icono('volver',24);atras.setAttribute('aria-label','Volver a Juegos');atras.title='Volver a Juegos';atras.classList.add('bq-volver');}
  const marca=top.querySelector('.brand');if(marca&&N[j]&&!marca.querySelector('img,svg,canvas')){marca.textContent=N[j];marca.setAttribute('aria-label',N[j]);}
  // A la derecha: los botones propios del juego (chat de la mesa, partidas, chat) + ? + ⋯ (el ☰ de siempre, con otro dibujo).
  const der=document.createElement('div');der.className='bq-der';
  const herr=top.querySelector('.top-tools');const btns=[...(herr||top).querySelectorAll(':scope>.icon-btn:not(#btn-games)')];
  for(const b of btns){if(b.id==='btn-help'){b.hidden=true;b.classList.add('bq-oculto');continue;}const n=ICONO_DE[b.id];if(n)ponerIcono(b,n);der.appendChild(b);}
  const menu=der.querySelector('#btn-menu');der.insertBefore(botonAyuda(j),menu||null);
  if(menu){menu.setAttribute('aria-label','Partida y opciones');menu.title='Partida y opciones';}
  if(herr)herr.appendChild(der);else top.appendChild(der);
  // El título queda centrado: a la izquierda se reserva lo mismo que ocupa la derecha.
  const izq=document.createElement('div');izq.className='bq-izq';if(atras&&atras.parentNode){atras.parentNode.insertBefore(izq,atras);izq.appendChild(atras);}
  // Si así no entra el nombre, se corre a la izquierda (al lado de ←) en vez de cortarse por los dos lados.
  const centrar=()=>{try{const w=der.getBoundingClientRect().width,wi=atras?atras.getBoundingClientRect().width:0;top.classList.remove('bq-angosta');izq.style.minWidth=Math.max(wi,w)+'px';
    if(marca&&marca.scrollWidth>marca.clientWidth+1){izq.style.minWidth='';top.classList.add('bq-angosta');}}catch(_){}};
  centrar();addEventListener('resize',centrar);try{new MutationObserver(centrar).observe(der,{subtree:true,attributes:true,attributeFilter:['hidden'],childList:true});}catch(_){}
}
function cabecera(o){o=o||{};const j=o.juego||JUEGO,el=o.el||document.createElement('header');el.className='top bq-cab bq-cab-sola';
  el.innerHTML=`<div class="bq-izq"><button type="button" class="bq-cab-b" data-a="volver" aria-label="Volver">${icono('volver',24)}</button></div><div class="brand">${esc(o.titulo||N[j]||'')}</div><div class="bq-der"></div>`;
  const der=el.querySelector('.bq-der');der.appendChild(botonAyuda(j));
  if(o.menu&&o.menu.length){const m=document.createElement('button');m.type='button';m.className='icon-btn';m.setAttribute('aria-label','Partida y opciones');m.innerHTML=icono('mas');
    m.onclick=()=>{const H=hoja({titulo:'Partida',html:volumenHtml()+`<div class="bq-botones">${o.menu.map((x,i)=>`<button type="button" class="bq-btn ancho" data-i="${i}">${esc(x.texto)}</button>`).join('')}</div>`});
      H.cuerpo.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;H.cerrar();try{o.menu[+b.dataset.i].fn();}catch(err){console.error(err);}});};der.appendChild(m);}
  el.querySelector('[data-a=volver]').onclick=()=>{if(o.alVolver)o.alVolver();else location.href='./#juegos';};
  if(o.ayuda)der.querySelector('.bq-ayuda').onclick=e=>{e.preventDefault();o.ayuda();};
  document.documentElement.classList.add('bq-piel');return el;}

/* ── Menú ⋯ de cada juego: arriba de todo, el volumen general ── */
function volEnMenu(){const p=document.getElementById('side-panel');if(!p||p.querySelector('.bq-vol'))return;const d=document.createElement('div');d.className='bq-vol-fila';d.innerHTML=volumenHtml();
  const h=p.querySelector(':scope>header,:scope>.side-head,:scope>h2,:scope>.sp-head');if(h&&h.nextSibling)p.insertBefore(d,h.nextSibling);else p.insertBefore(d,p.firstChild);}

/* ── Ajustes de la app (Vos › Ajustes, de I3): 'blq-ajustes-v89' = {anim, letra, vibrar}. Se aplican en TODAS las páginas:
   animaciones apagadas = lo mismo que 'bloques-efectos' '0' (JUGO ya deja todo instantáneo y sin partículas), letra más
   grande en hojas, menús y carteles, y sin vibración. Si la página ya trae BLQ_AJUSTES (el inicio), se usa ese. */
const AJK='blq-ajustes-v89';
function ajustes(){let o={};try{o=JSON.parse(localStorage.getItem(AJK)||'{}')||{};}catch(_){}return {anim:o.anim!==false,letra:!!o.letra,vibrar:o.vibrar!==false};}
let vib0=null;
function aplicarAjustes(){const a=ajustes(),h=document.documentElement;temaPoner(temaLeer());h.classList.toggle('blq-sin-anim',!a.anim);h.classList.toggle('blq-letra-grande',a.letra);
  if(!a.anim&&ls.get('bloques-efectos')!=='0'){try{window.JUGO&&JUGO.setEfectos?JUGO.setEfectos(false):ls.set('bloques-efectos','0');}catch(_){ls.set('bloques-efectos','0');}}
  try{if(!vib0&&navigator.vibrate&&!navigator.vibrate.__bq){vib0=navigator.vibrate.bind(navigator);const f=function(p){return ajustes().vibrar?vib0(p):false;};f.__bq=true;navigator.vibrate=f;}}catch(_){}}
// Cuando se cambia desde Ajustes: también 'bloques-efectos' (el interruptor viejo de Animaciones) en los dos sentidos.
addEventListener('blq-ajustes',e=>{try{if(e.detail&&e.detail.k==='anim'&&window.JUGO&&JUGO.setEfectos)JUGO.setEfectos(!!e.detail.v);}catch(_){}aplicarAjustes();});
addEventListener('storage',e=>{if(e.key===AJK)aplicarAjustes();});
aplicarAjustes();

/* ── Arranque: rearmar lo que ya tienen las páginas ── */
const CAB_SOLA=new Set(['estancia']);
const SIN_CARTEL=new Set(['invasores']);   // su cartel de inicio es parte del arte del juego (arcade)
const CON_PIEL=new Set(['truco','uno','ludo','pool','ajedrez','laberinto','invasores','marcar','sudoku','solitario','buscaminas','pampa','poblar']);
function arrancar(){
  try{bqiArrancar();}catch(_){}
  const piel=CON_PIEL.has(JUEGO)&&ls.get('bloques-piel-a')!=='0';
  // v97: EstanciAR lleva la misma cabecera que los juegos (← nombre · chat · ? · ⋯) sin cambiarle el resto de la pantalla.
  //       Va con la madera y el dorado de la estancia (opción B). 'estancia-cab' = 'comun' la deja azul; 'vieja' vuelve a la de antes.
  if(!piel&&CAB_SOLA.has(JUEGO)&&ls.get('estancia-cab')!=='vieja'){const h=document.documentElement,top=document.querySelector('.app>.top');h.classList.add('bq-cabz');
    rearmarTop(top,JUEGO);if(ls.get('estancia-cab')!=='comun'){   /* v97b: el usuario eligió la B (campo) el 13/11; 'comun' deja la azul */h.classList.add('bq-cab-campo');const m=top&&top.querySelector('.brand');if(m)m.innerHTML='Estanci<span>AR</span>';}}
  if(piel){document.documentElement.classList.add('bq-piel','bq-avisos');if(SIN_CARTEL.has(JUEGO))document.documentElement.classList.add('bq-sin-cartel');rearmarTop(document.querySelector('.app>.top,body>.top,.app .top'),JUEGO);}
  const side=document.getElementById('side');
  if(side&&(CON_PIEL.has(JUEGO)||JUEGO==='estancia')){const mo=new MutationObserver(()=>{if(!side.hidden)volEnMenu();});mo.observe(side,{attributes:true,attributeFilter:['hidden']});
    const sp=document.getElementById('side-panel');if(sp)new MutationObserver(()=>{if(!side.hidden)volEnMenu();}).observe(sp,{childList:true});}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar);else arrancar();

window.BLQ_UI={bqi,iconosEn:bqiTodo,icono,hoja,comoSeJuega,finPartida,aviso,pendientes,quitarPendiente,volumen,volumenHtml,cabecera,enPartida,juego:()=>JUEGO,nombre:j=>N[j||JUEGO],
  ayudaDe:j=>AY[j||JUEGO]||null,cerrarHojas(){HOJAS.slice().forEach(h=>h.cerrar());}};
})();

/* v90 · comun/entrada.js — la pantalla de entrada simple de cada juego (fork C2; la reusa C3).
   Pedido del usuario (10/11): «entrás a un juego y te encontrás con un millón de botones; mucha gente entra y juega sin ver todo eso».
   Va DESPUÉS de comun.js (build.sh/package.sh incluyen comun/comun.js y después todos los comun/*.js en orden).

   API · window.BLQ_UI.entrada(o) → {el, cerrar, pintar}
     o.juego       clave del juego ('truco', 'uno', …) — para el nombre, la racha y el nivel
     o.titulo      (opcional) nombre a mostrar; por defecto BLQ_UI.nombre(juego)
     o.arte        emoji o html chico del juego (ej. '🃏')
     o.lema        (opcional) una línea de qué es
     o.resumen     string o fn()→string: lo elegido, «Normal · contra la compu · a 30». Tocarlo llama a o.cambiar.
     o.jugar       fn: arranca con lo último elegido (la entrada se cierra antes)
     o.jugarTexto  (opcional) 'Jugar'   ·  o.jugarSub (opcional) texto chico debajo del botón (o fn)
     o.amigos      fn|null: botón secundario «Con amigos» (o.amigosTexto para cambiarlo)
     o.cambiar     fn: abre la hoja completa de opciones del juego (la «Partida nueva» de siempre)
     o.mas         (opcional) [{texto, fn, sub}] renglones extra para «Más opciones» (campaña, práctica, tablas, …).
                   Si hay o.mas, «Más opciones» abre una hoja con: «Modo, nivel y reglas» (o.cambiar) + estos renglones.
                   Si no, «Más opciones» es o.cambiar directo.
     o.atajos      (opcional) [{texto, sub, fn}] hasta 2 botones chicos a la vista debajo de Jugar (ej. «Del día»)
     o.fija        true: no se cierra tocando afuera (juegos sin mesa vacía detrás, como los solitarios)
     o.alCerrar    (opcional) fn cuando se cierra sin jugar
   Devuelve null si BLQ_entradaOn() es false (llave bloques-entrada='0', o prueba automática sin bloques-entrada='1'): el juego entonces abre su hoja completa.
   Además: BLQ_UI.entradaAbierta() → la api abierta o null · BLQ_UI.cerrarEntrada().
   Racha y nivel: usa window.BLQ_rachaJuego(juego) → {dias, hoy} y window.BLQ_nivelJuego(juego) → {nivel, xp, falta}
   (comun/rachas.js, de C4); si no están, el nivel sale de RANGOS y la racha no se muestra.
   Si el juego abre su propia hoja (#modal visible: una invitación, «Seguir la partida», etc.) la entrada se cierra sola. */
(function(){'use strict';
if(!window.BLQ_UI||BLQ_UI.entrada)return;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CSS=`
.bq-ent .bq-hoja{padding-bottom:max(18px,env(safe-area-inset-bottom));position:relative}
.bq-ent .bq-hoja-cab{position:absolute;top:10px;right:12px;margin:0;z-index:1}
.bq-ent .bq-hoja-cab h2{display:none}
.bq-ent-top{padding-right:44px}
.bq-ent-top{display:flex;align-items:center;gap:14px;margin:4px 0 10px}
.bq-ent-arte{flex:none;width:58px;height:58px;border-radius:16px;background:var(--mate-claro);display:grid;place-items:center;font-size:32px;line-height:1;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)}
.bq-ent-arte img{width:100%;height:100%;object-fit:cover;border-radius:16px}
.bq-ent-tit{min-width:0;flex:1}
.bq-ent-tit h2{margin:0;font:800 28px/1.05 var(--f-titulo);letter-spacing:-.4px;color:var(--cal)}
.bq-ent-tit p{margin:3px 0 0;font-size:14px;color:var(--pasto-seco)}
.bq-ent-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.bq-ent-chip{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:var(--hondo,rgba(0,0,0,.2));color:var(--cal);font:600 13px/1.3 var(--f-texto)}
.bq-ent-chip.apag{opacity:.7}
.bq-ent-go{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;min-height:66px;border:0;border-radius:18px;background:var(--maiz);color:var(--maiz-osc);
  font:800 24px/1.1 var(--f-titulo);cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.28);-webkit-tap-highlight-color:transparent}
.bq-ent-go small{font:600 13px/1.3 var(--f-texto);opacity:.8;margin-top:2px}
.bq-ent-go:active{transform:translateY(1px)}
.bq-ent-res{display:flex;align-items:center;gap:8px;width:100%;margin:10px 0 0;padding:11px 14px;border:1px solid var(--alambre);border-radius:14px;background:transparent;color:var(--cal);font:500 15px/1.3 var(--f-texto);text-align:left;cursor:pointer}
.bq-ent-res span{flex:1;min-width:0}
.bq-ent-res b{font-weight:700;color:var(--maiz);white-space:nowrap}
.bq-ent-fila{display:flex;gap:8px;margin-top:10px}
.bq-ent-fila .bq-btn{flex:1;min-height:48px}
.bq-ent-sec{flex:1;min-height:48px;border:1px solid var(--alambre);border-radius:14px;background:var(--mate-claro);color:var(--cal);font:700 15px/1.2 var(--f-texto);cursor:pointer;padding:8px 10px}
.bq-ent-sec small{display:block;font:500 12px/1.3 var(--f-texto);color:var(--pasto-seco);margin-top:2px}
.bq-ent-pie{display:flex;justify-content:center;gap:22px;margin-top:14px}
.bq-ent-pie button{border:0;background:none;color:var(--pasto-seco);font:600 15px/1.2 var(--f-texto);text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:8px 4px;min-height:40px}
.bq-ent :focus-visible{outline:3px solid var(--cielo);outline-offset:2px}
.bq-mas-lista{display:flex;flex-direction:column;gap:8px;margin-top:6px}
.bq-mas-lista button{display:block;width:100%;text-align:left;padding:13px 14px;border:1px solid var(--alambre);border-radius:14px;background:var(--mate-claro);color:var(--cal);font:700 16px/1.25 var(--f-texto);cursor:pointer;min-height:52px}
.bq-mas-lista button small{display:block;font:500 13px/1.3 var(--f-texto);color:var(--pasto-seco);margin-top:2px}
@media (min-width:1024px) and (hover:hover){.bq-ent .bq-hoja{width:min(520px,100%)}}
@media (orientation:landscape) and (max-height:500px){
  .bq-ent .bq-hoja{width:min(720px,100%)}
  .bq-ent-cuerpo{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;align-items:start}
  .bq-ent-top{grid-column:1;grid-row:1/4;flex-direction:column;align-items:flex-start;margin:0}
  .bq-ent-go,.bq-ent-res,.bq-ent-fila,.bq-ent-pie{grid-column:2}
  .bq-ent-go{min-height:56px;width:calc(100% - 52px)}   /* la ✕ queda arriba a la derecha, sin taparlo */
}`;
function css(){if(document.getElementById('bq-ent-css'))return;const s=document.createElement('style');s.id='bq-ent-css';s.textContent=CSS;document.head.appendChild(s);}
/* ¿Se muestra la entrada? (una sola para todos los juegos; C3 la usaba igual en cada juego)
   No con la llave bloques-entrada='0' (emergencia). En pruebas automáticas (navigator.webdriver) tampoco, salvo bloques-entrada='1':
   así las pruebas viejas siguen recorriendo la hoja completa y las nuevas la prenden a propósito. */
window.BLQ_entradaOn=function(){try{const v=localStorage.getItem('bloques-entrada');if(v==='0')return false;return !(navigator.webdriver&&v!=='1');}catch(_){return false;}};
let ABIERTA=null;
function racha(j){try{if(typeof window.BLQ_rachaJuego==='function'){const r=BLQ_rachaJuego(j);if(r&&r.dias>0)return `<span class="bq-ent-chip${r.hoy?'':' apag'}" title="Días seguidos jugando">🔥 ${r.dias} ${r.dias===1?'día':'días'}</span>`;}}catch(_){}return '';}
function nivel(j){try{if(typeof window.BLQ_nivelJuego==='function'){const n=BLQ_nivelJuego(j);if(n&&n.nivel)return `<span class="bq-ent-chip">Nivel ${n.nivel}</span>`;}
    if(window.RANGOS&&RANGOS.level){const l=RANGOS.level(j);const n=l&&(l.lv||l.nivel||l);if(typeof n==='number'&&n>0)return `<span class="bq-ent-chip">Nivel ${n}</span>`;}}catch(_){}return '';}
function entrada(o){o=o||{};
  if(!BLQ_entradaOn())return null;   // llave de emergencia y pruebas automáticas: la hoja completa de siempre
  css();if(ABIERTA)ABIERTA.cerrar(true);
  const j=o.juego||(BLQ_UI.juego&&BLQ_UI.juego())||'';const tit=o.titulo||(BLQ_UI.nombre&&BLQ_UI.nombre(j))||j;
  const val=v=>typeof v==='function'?v():v;
  let jugo=false;
  const H=BLQ_UI.hoja({clase:'bq-ent',sinX:!!o.fija,alCerrar:()=>{if(ABIERTA===api)ABIERTA=null;mo&&mo.disconnect();if(!jugo&&o.alCerrar)try{o.alCerrar();}catch(e){console.error(e);}}});
  H.hoja.setAttribute('aria-label',tit);
  if(o.fija){H.el.addEventListener('click',e=>{if(e.target===H.el)e.stopImmediatePropagation();},true);const a=H.el.querySelector('.bq-asa');if(a)a.remove();}
  const pintar=()=>{const res=val(o.resumen),sub=val(o.jugarSub),ch=racha(j)+nivel(j);
    H.cuerpo.innerHTML=`<div class="bq-ent-cuerpo">
      <div class="bq-ent-top"><div class="bq-ent-arte" aria-hidden="true">${o.arte||'🎲'}</div><div class="bq-ent-tit"><h2>${esc(tit)}</h2>${o.lema?`<p>${esc(o.lema)}</p>`:''}${ch?`<div class="bq-ent-chips">${ch}</div>`:''}</div></div>
      <button type="button" class="bq-ent-go" data-e="jugar">${esc(o.jugarTexto||'Jugar')}${sub?`<small>${esc(sub)}</small>`:''}</button>
      ${res&&o.cambiar?`<button type="button" class="bq-ent-res" data-e="cambiar" aria-label="${esc(res)}. Cambiar"><span>${esc(res)}</span><b>Cambiar ›</b></button>`:''}
      ${o.amigos||(o.atajos&&o.atajos.length)?`<div class="bq-ent-fila">${o.amigos?`<button type="button" class="bq-ent-sec" data-e="amigos">👥 ${esc(o.amigosTexto||'Con amigos')}</button>`:''}${(o.atajos||[]).slice(0,2).map((a,i)=>`<button type="button" class="bq-ent-sec" data-e="at${i}">${esc(a.texto)}${a.sub?`<small>${esc(val(a.sub))}</small>`:''}</button>`).join('')}</div>`:''}
      <div class="bq-ent-pie">${o.cambiar||o.mas?'<button type="button" data-e="mas">Más opciones</button>':''}<button type="button" data-e="ayuda">Cómo se juega</button></div></div>`;};
  pintar();
  const ir=fn=>{jugo=true;H.cerrar();if(fn)setTimeout(()=>{try{fn();}catch(e){console.error(e);}},0);};
  H.cuerpo.addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(!b)return;const k=b.dataset.e;
    if(k==='jugar')ir(o.jugar);
    else if(k==='cambiar')ir(o.cambiar);
    else if(k==='amigos')ir(o.amigos);
    else if(k.startsWith('at')){const a=(o.atajos||[])[+k.slice(2)];if(a)ir(a.fn);}
    else if(k==='ayuda'){try{BLQ_UI.comoSeJuega({juego:j});}catch(err){console.error(err);}}
    else if(k==='mas'){if(!o.mas||!o.mas.length){ir(o.cambiar);return;}
      const L=[...(o.cambiar?[{texto:'Modo, nivel y reglas',sub:'Todo lo de la partida',fn:o.cambiar}]:[]),...o.mas];
      const M=BLQ_UI.hoja({titulo:'Más opciones',html:`<div class="bq-mas-lista">${L.map((x,i)=>`<button type="button" data-m="${i}">${esc(x.texto)}${x.sub?`<small>${esc(val(x.sub))}</small>`:''}</button>`).join('')}</div>`});
      M.cuerpo.addEventListener('click',ev=>{const c=ev.target.closest('[data-m]');if(!c)return;const x=L[+c.dataset.m];M.cerrar();ir(x&&x.fn);});}});
  // si el juego abre su propia hoja (#modal) o su cartel, la entrada se va (no quedan dos capas)
  const capa=document.getElementById('modal');let mo=null;
  if(capa&&window.MutationObserver){mo=new MutationObserver(()=>{if(!capa.hidden&&capa.style.display!=='none'){jugo=true;H.cerrar();}});mo.observe(capa,{attributes:true,attributeFilter:['hidden','style']});}
  if(matchMedia('(hover:hover) and (pointer:fine)').matches)setTimeout(()=>{const g=H.cuerpo.querySelector('.bq-ent-go');try{g&&g.focus({preventScroll:true});}catch(_){}},80);   // con mouse/teclado: Enter juega; en el celular, sin anillo de foco
  else setTimeout(()=>{try{const a=document.activeElement;if(a&&H.el.contains(a))a.blur();}catch(_){}},90);
  const api={el:H.el,pintar,cerrar:(sin)=>{if(sin)jugo=true;H.cerrar();}};ABIERTA=api;return api;}
BLQ_UI.entrada=entrada;BLQ_UI.entradaAbierta=()=>ABIERTA;BLQ_UI.cerrarEntrada=()=>{if(ABIERTA)ABIERTA.cerrar(true);};
})();

/* ── v90 · RACHAS 🔥 y NIVEL de cada juego (comun/rachas.js; va en todas las páginas, después de comun.js) ──
   Pedido del 10/11: «Chequeemos que todos los juegos tengan racha (los fueguitos), leaderboard y etc a medida de cada juego.
   Racha de app está bueno también».
   · La racha 🔥 de un juego = días seguidos en los que jugaste ese juego (hasta hoy o ayer, como la de BloqueAR).
     Se arma con lo que ya existía (no se pierde nada) más una lista nueva de «días jugados» por juego:
       blq-jugado-v90            {juego: ['AAAA-MM-DD', …]}  (viaja con la cuenta: regla 'dias' = unión de fechas)
       bloques-progress-v1.playDays (BloqueAR, de siempre)
       bloques-dias-v81[juego]   (los «del día» de v81)
       <juego>-dias-v1           (sudoku, solitario, buscaminas, laberinto: el del día)
       invasores-dia             (la oleada del día)
     Se anota sola: cuando un juego da XP o premio (RANGOS.addXp / premio / resultado / diaHecho), al terminar una
     partida de BloqueAR, y en EstanciAR / La Gran Pampa al pasar un rato en tu campo o en el mapa.
   · Nivel de cada juego: el de RANGOS (XP por juego; BloqueAR, su propio perfil).
   API (la usan las pantallas de entrada de C2/C3 y el Inicio):
     BLQ_rachaJuego(j)  → {dias, hoy:bool, mejor}
     BLQ_nivelJuego(j)  → {nivel, xp, falta, into, need}
     BLQ_rachas = {marcar(j), dias(j), jugadoHoy(j), todos(), fuego(j) (html chico), css()}  */
(function(){
'use strict';
if(window.BLQ_rachas)return;
const K='blq-jugado-v90';
const lsg=k=>{try{return localStorage.getItem(k);}catch(_){return null;}};
const lss=(k,v)=>{try{localStorage.setItem(k,v);}catch(_){}};
const jsn=(k,d)=>{try{const v=JSON.parse(lsg(k)||'null');return v==null?d:v;}catch(_){return d;}};
// Fecha de la Argentina (UTC−3), como «el del día» de todos los juegos.
const diaAR=(t=Date.now())=>new Date(t-3*3600e3).toISOString().slice(0,10);
const menos=(f,n)=>new Date(new Date(f+'T12:00:00Z').getTime()-n*864e5).toISOString().slice(0,10);
const okF=f=>typeof f==='string'&&/^\d{4}-\d\d-\d\d$/.test(f);
const JUEGOS=['bloquear','truco','uno','ludo','ajedrez','pool','sudoku','buscaminas','solitario','laberinto','invasores','marcar','poblar','fortinar','pampa','estancia'];
const ALIAS={tetris:'bloquear',bloques:'bloquear',solitario:'solitario',solitar:'solitario'};
const norm=j=>{j=String(j||'').toLowerCase();return ALIAS[j]||j;};

function marcar(j,t){
  j=norm(j);if(!/^[a-z]{2,16}$/.test(j))return;const f=diaAR(t);
  const o=jsn(K,{});const L=Array.isArray(o[j])?o[j]:[];if(L.includes(f))return;
  L.push(f);L.sort();o[j]=L.slice(-400);lss(K,JSON.stringify(o));
  try{window.dispatchEvent(new CustomEvent('blq-racha',{detail:{juego:j,fecha:f}}));}catch(_){}
}
// Todas las fechas en que jugaste j (Set), juntando lo viejo y lo nuevo.
function fechas(j){
  j=norm(j);const S=new Set(),pon=f=>{if(okF(f))S.add(f);};
  const o=jsn(K,{});if(o&&Array.isArray(o[j]))o[j].forEach(pon);
  const D=jsn('bloques-dias-v81',{});if(D&&Array.isArray(D[j]))D[j].forEach(pon);
  if(['sudoku','solitario','buscaminas','laberinto'].includes(j)){const d=jsn(j+'-dias-v1',{});if(d&&typeof d==='object')Object.keys(d).forEach(pon);}
  if(j==='invasores'){const I=jsn('invasores-dia',{});if(I&&typeof I==='object')for(const [f,v] of Object.entries(I))if(v&&(v.hecho||v.pts!=null||v.j))pon(f);}
  if(j==='bloquear'){const P=jsn('bloques-progress-v1',{});if(P&&Array.isArray(P.playDays))P.playDays.forEach(pon);}
  return S;
}
function contar(S){let f=diaAR();const hoy=S.has(f);if(!hoy)f=menos(f,1);let n=0;while(S.has(f)&&n<3650){n++;f=menos(f,1);}return {dias:n,hoy};}
function mejorDe(S){const L=[...S].sort();let b=0,c=0,ant='';for(const f of L){c=ant&&menos(f,1)===ant?c+1:1;if(c>b)b=c;ant=f;}return b;}
function rachaJuego(j){const S=fechas(j),r=contar(S);return {dias:r.dias,hoy:r.hoy,mejor:Math.max(r.dias,mejorDe(S))};}
function todos(){const R={};for(const j of JUEGOS)R[j]=rachaJuego(j);return R;}

// Nivel: el mismo cálculo que RANGOS.levelInfo (120 XP el primero, +60 cada nivel).
function levelInfo(x){let lv=1,acc=0,need=120;while(x>=acc+need){acc+=need;lv++;need=120+60*(lv-1);}return {lv,into:x-acc,need};}
function nivelJuego(j){
  j=norm(j);let x=0;
  try{if(window.RANGOS&&RANGOS.xp)x=RANGOS.xp(j)||0;else if(j==='bloquear')x=(jsn('bloques-progress-v1',{}).xp)||0;else x=(jsn('bloques-xpjuegos-v1',{})[j])||0;}catch(_){}
  if(j==='estancia'){try{const E=jsn('estancia-v2',null);if(E&&E.lv)return {nivel:E.lv|0,xp:E.xp|0,falta:0,into:0,need:0};}catch(_){}}
  const L=levelInfo(x);return {nivel:L.lv,xp:x,falta:Math.max(0,L.need-L.into),into:L.into,need:L.need};
}

// El fueguito chico: «🔥 4» (encendido si ya jugaste hoy; apagadito si falta jugar hoy para no cortarla).
const CSS=`.bq-fuego{display:inline-flex;align-items:center;gap:3px;padding:2px 8px 2px 6px;border-radius:999px;font:700 13px/1.4 var(--f-texto,system-ui);
  background:rgba(242,193,78,.16);color:var(--maiz,#F2C14E);white-space:nowrap}
.bq-fuego.apagado{background:rgba(255,255,255,.07);color:var(--pasto-seco,#B7C4AE)}
.bq-fuego.apagado .bq-fuego-i{filter:grayscale(1);opacity:.7}
.bq-fuego small{font-weight:600;opacity:.85}`;
function css(){if(document.getElementById('bq-fuego-css'))return;const s=document.createElement('style');s.id='bq-fuego-css';s.textContent=CSS;(document.head||document.documentElement).appendChild(s);}
function fuego(j,o){
  o=o||{};css();const r=rachaJuego(j);if(!r.dias&&!o.siempre)return '';
  const tit=r.dias?(r.hoy?`${r.dias} ${r.dias===1?'día':'días'} seguidos jugando`:`${r.dias} ${r.dias===1?'día':'días'} seguidos: jugá hoy para no cortarla`):'Jugá hoy y arrancás una racha';
  return `<span class="bq-fuego${r.hoy?'':' apagado'}" title="${tit}" aria-label="Racha: ${tit}"><span class="bq-fuego-i" aria-hidden="true">🔥</span>${r.dias}${o.texto&&r.dias?` <small>${r.dias===1?'día':'días'}</small>`:''}</span>`;
}

window.BLQ_rachaJuego=rachaJuego;
window.BLQ_nivelJuego=nivelJuego;
window.BLQ_rachas={marcar,dias:j=>rachaJuego(j).dias,jugadoHoy:j=>rachaJuego(j).hoy,todos,fuego,css,fechas,JUEGOS,clave:K};

/* ── Anotar solo ── */
// v90 · Logros de MarcAR y FortinAR (chat/logros.js): se cuentan con lo que el juego ya manda a RANGOS.premio.
const CON_LOGROS90={marcar:1,fortinar:1};
function logrosPartida(j,info){
  const L=window.LOGROS;if(!CON_LOGROS90[j]||!L||!L.evento||!info)return;
  const res=String(info.res||''),gano=res==='g'||res==='gana',rival=String(info.rival||''),pers=rival==='p'||rival==='personas',dif=String(info.dif||''),key=info.key?String(info.key):'';
  const ev=[['partidas',1]];
  if(gano){ev.push(['ganadas',1]);if(!pers&&dif==='dificil')ev.push(['ganadas_dif',1]);if(!pers&&(dif==='normal'||dif==='dificil'))ev.push(['ganadas_nd',1]);if(pers)ev.push(['ganadas_online',1]);}
  for(const [k,n] of ev)L.evento(j,k,n,key?key+':'+k:undefined);
}
function marcarLogroRacha(j){try{if(CON_LOGROS90[j]&&window.LOGROS&&LOGROS.marca)LOGROS.marca(j,'racha_dias',rachaJuego(j).dias);}catch(_){}}
window.addEventListener('blq-racha',e=>{const j=e&&e.detail&&e.detail.juego;if(j)setTimeout(()=>marcarLogroRacha(j),0);});
// 1 · RANGOS (se carga después de este archivo): cada vez que un juego da XP, premio o anota un resultado, ese juego se jugó hoy.
function engancharRangos(){
  const R=window.RANGOS;if(!R||R.__rachas90)return !!R;R.__rachas90=1;
  const id={};try{for(const [k,n] of Object.entries(Object.assign({},R.GAMES||{},R.SOLOS||{})))id[String(n).toLowerCase()]=k;}catch(_){}
  const deNombre=n=>{n=String(n||'');return id[n.toLowerCase()]||norm(n);};
  const envolver=(f,quien)=>{const v=R[f];if(typeof v!=='function')return;R[f]=function(){try{const j=quien.apply(null,arguments);if(j)marcar(j);}catch(_){}return v.apply(this,arguments);};};
  envolver('addXp',(g,n)=>(Number(n)||0)>0?g:'');
  envolver('premio',(de,xp,ranked,info)=>{const j=(info&&info.j)||deNombre(de);try{logrosPartida(j,info);}catch(_){}return j;});
  envolver('resultado',j=>j);
  envolver('diaHecho',(j,f)=>f?j:'');
  return true;
}
if(!engancharRangos()){let n=0;const t=setInterval(()=>{if(engancharRangos()||++n>60)clearInterval(t);},250);document.addEventListener('DOMContentLoaded',engancharRangos);}

// 2 · BloqueAR: su perfil ya anota playDays al terminar cada partida (eso cuenta para su 🔥, ver fechas()).
// 3 · EstanciAR y La Gran Pampa no tienen «partidas»: cuenta pasar un rato (20 s con la pantalla a la vista) en tu campo o en el mapa.
const pag=(location.pathname.split('/').pop()||'').toLowerCase();
function estarUnRato(j,ok){let ms=0,last=Date.now();const t=setInterval(()=>{const now=Date.now();if(document.visibilityState==='visible')ms+=Math.min(2000,now-last);last=now;
  if(ms>=20000){try{if(ok())marcar(j);}catch(_){}clearInterval(t);}},1000);}
const hash0=location.hash||'';
if(/^estancia/.test(pag))estarUnRato('estancia',()=>{if(/visitar=/.test(hash0)||/visitar=/.test(location.hash))return false;try{if(typeof VISIT!=='undefined'&&VISIT)return false;}catch(_){}return true;});
if(/^pampa/.test(pag))estarUnRato('pampa',()=>true);
})();


/* ───────── v92 · Configuración de los juegos: BLQ_UI.config ─────────
   Pedido del 11/11: «el menú que aparece al inicio de cada juego está bien, pero la configuración también tiene que
   mejorar! No es solo cuestión de ocultarlo». Una sola pieza para «Cambiar ›», «Más opciones» y «Partida nueva» de
   todos los juegos: arriba una línea con lo elegido («Vas a jugar: …»), grupos con título, controles grandes
   (segmentos, chips, interruptores, deslizador o lista) con el valor a la vista, lo avanzado plegado y un botón fijo
   abajo («Jugar así»). Usa la piel común (azul/verde) y en PC va en ventana centrada (la hoja común ya lo hace).

   API · window.BLQ_UI.config(o) → {el, pintar(), cerrar(), valor(id)}
     o.juego       'truco', 'uno'… (para recordar qué grupos plegados abriste)
     o.titulo      título si se abre como hoja propia (sin o.en). Por defecto «Partida nueva».
     o.en          elemento donde dibujarla (p. ej. un <div> dentro de la hoja #sheet del juego). Sin o.en, abre BLQ_UI.hoja.
     o.grupos      [{titulo, nota?, plegado?:true (va en «Más reglas…», cerrado), visible?:fn, campos:[campo…]}]
     campo         {id, etiqueta?, tipo:'seg'|'chips'|'switch'|'rango'|'lista',
                    opciones:[{v, t, sub?, icono?}]   (seg/chips/lista; para switch no hace falta: v true/false)
                    valor: valor o fn() → valor actual (los juegos guardan su estado en sus variables),
                    alCambiar(v): guardá ahí (ls.set…). Después la pieza se vuelve a pintar sola.
                    ayuda?: texto o fn(v) → una línea debajo (sólo si hace falta),
                    dato?: 'np' → cada botón lleva data-np="valor" (compatibilidad con pruebas viejas),
                    visible?:fn, min/max/paso/unidad (rango), textoSi/textoNo (switch)}
     o.resumen     fn() → texto de la línea de arriba («Mano a mano · Normal · a 30»)
     o.jugar       {texto:'Jugar así', sub?, id?, fn}   botón principal fijo abajo
     o.otros       [{texto, sub?, id?, icono?, fn}]    botones secundarios (Con amigos, En este aparato…)
     o.alCerrar    fn (sólo hoja propia)
   Todo lo que la pieza dibuja usa clases .bq-cfg*; los botones de opción llevan .on y aria-checked. */
(function(){'use strict';
if(!window.BLQ_UI||BLQ_UI.config)return;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ABIERTOS={};   // juego → {grupo:true} plegados que la persona abrió (sólo mientras dura la página)
const val=c=>typeof c.valor==='function'?c.valor():c.valor;
const vis=x=>!x.visible||!!x.visible();
const tx=x=>typeof x==='function'?x():x;   // textos que pueden depender del estado (p. ej. «En línea» / «Con amigos»)
const ops=c=>(typeof c.opciones==='function'?c.opciones():c.opciones)||[];   // las opciones pueden depender de otra elección
const igual=(a,b)=>a===b||String(a)===String(b);
function textoDe(c){const v=val(c);
  if(c.tipo==='switch')return v?(c.textoSi||'Sí'):(c.textoNo||'No');
  if(c.tipo==='rango')return v+(c.unidad?' '+c.unidad:'');
  const o=ops(c).find(o=>igual(o.v,v));return o?o.t:'';}
function campoHtml(c,k){
  const v=val(c),dato=c.dato?` data-${c.dato}`:'';const ay=typeof c.ayuda==='function'?c.ayuda(v):c.ayuda;
  const et=c.etiqueta?`<div class="bq-cfg-et"><span>${esc(c.etiqueta)}</span>${c.tipo==='switch'?'':`<b class="bq-cfg-val">${esc(textoDe(c))}</b>`}</div>`:'';
  let ctl='';
  if(c.tipo==='switch'){
    ctl=`<button type="button" class="bq-cfg-sw${v?' on':''}" role="switch" aria-checked="${!!v}" data-cfg="${k}" data-v="${v?0:1}"${dato?`${dato}="${v?0:1}"`:''}><span class="bq-cfg-sw-t"><b>${esc(c.etiqueta||'')}</b>${c.sub?`<small>${esc(c.sub)}</small>`:''}</span><span class="bq-cfg-sw-k" aria-hidden="true"><i></i></span></button>`;
    return `<div class="bq-cfg-c" data-c="${esc(c.id)}">${ctl}${ay?`<p class="bq-cfg-ay">${esc(ay)}</p>`:''}</div>`;}
  if(c.tipo==='rango'){
    ctl=`<div class="bq-cfg-rg"><input type="range" min="${c.min}" max="${c.max}" step="${c.paso||1}" value="${esc(v)}" data-cfg="${k}" aria-label="${esc(c.etiqueta||c.id)}"></div>`;}
  else{
    const cls=c.tipo==='chips'?'bq-cfg-chips':c.tipo==='lista'?'bq-cfg-lista':'bq-cfg-seg';
    ctl=`<div class="${cls}" role="radiogroup"${c.etiqueta?` aria-label="${esc(c.etiqueta)}"`:''}${c.tipo==='seg'?` style="--n:${ops(c).length}"`:''}>${ops(c).map((o,i)=>{const on=igual(o.v,v);
      return `<button type="button" role="radio" aria-checked="${on}" class="${on?'on':''}" data-cfg="${k}" data-i="${i}"${dato?`${dato}="${esc(o.v)}"`:''}>${o.icono?`<span class="bq-cfg-ic" aria-hidden="true">${o.icono}</span>`:''}<span class="bq-cfg-t">${esc(o.t)}</span>${o.sub?`<small>${esc(o.sub)}</small>`:''}${c.tipo==='lista'?'<i class="bq-cfg-rd" aria-hidden="true"></i>':''}</button>`;}).join('')}</div>`;}
  return `<div class="bq-cfg-c" data-c="${esc(c.id)}">${et}${ctl}${ay?`<p class="bq-cfg-ay">${esc(ay)}</p>`:''}</div>`;}
function config(o){o=o||{};const juego=o.juego||'juego';ABIERTOS[juego]=ABIERTOS[juego]||{};
  let H=null,root;
  // o.hojaJuego: usa la hoja propia del juego (sheet(título, html) → #sheet), así siguen andando sus ids y su cierre.
  if(!o.en&&o.hojaJuego&&typeof window.sheet==='function'){window.sheet(esc(o.titulo||'Partida nueva'),'<div class="bq-cfg-raiz"></div>');o.en=document.querySelector('#sheet .bq-cfg-raiz');}
  if(o.en){root=o.en;}else{H=BLQ_UI.hoja({titulo:o.titulo||'Partida nueva',html:'',clase:'bq-cfg-hoja',alCerrar:o.alCerrar});root=H.cuerpo;}
  root.classList.add('bq-cfg');
  const CAMPOS=[];
  function pintar(){
    const sc=(root.closest('.body')||root.closest('#sheet')||root.closest('.bq-hoja')||root),top=sc.scrollTop;
    const act=document.activeElement&&root.contains(document.activeElement)?document.activeElement:null;
    const foco=act&&act.dataset.cfg!=null?[act.dataset.cfg,act.dataset.i||act.dataset.v]:null;
    CAMPOS.length=0;let h='';
    const res=o.resumen?o.resumen():'';
    if(res)h+=`<div class="bq-cfg-res" aria-live="polite"><span>Vas a jugar</span><b>${esc(res)}</b></div>`;
    const normales=[],plegados=[];(o.grupos||[]).filter(vis).forEach(g=>(g.plegado?plegados:normales).push(g));
    const grupo=g=>{const cs=(g.campos||[]).filter(vis);if(!cs.length)return '';
      return cs.map(c=>{CAMPOS.push(c);return campoHtml(c,CAMPOS.length-1);}).join('')+(g.nota?`<p class="bq-cfg-ay">${esc(typeof g.nota==='function'?g.nota():g.nota)}</p>`:'');};
    normales.forEach((g,gi)=>{const c=grupo(g);if(c)h+=`<section class="bq-cfg-g">${g.titulo?`<h3>${esc(g.titulo)}</h3>`:''}${c}</section>`;});
    plegados.forEach(g=>{const c=grupo(g);if(!c)return;const k=g.titulo||'Más';
      const vals=(g.campos||[]).filter(vis).map(textoDe).filter(Boolean).join(' · ');
      h+=`<details class="bq-cfg-g bq-cfg-mas" data-g="${esc(k)}"${ABIERTOS[juego][k]?' open':''}><summary><span class="bq-cfg-mas-t">${esc(k)}</span><small>${esc(vals)}</small></summary>${c}</details>`;});
    const otros=(o.otros||[]).filter(vis);
    h+=`<div class="bq-cfg-pie">${o.jugar?`<button type="button" class="bq-btn prim ancho bq-cfg-jugar"${o.jugar.id?` id="${esc(o.jugar.id)}"`:''} data-cfgj="1">${esc(tx(o.jugar.texto)||'Jugar así')}${o.jugar.sub?`<small>${esc(tx(o.jugar.sub))}</small>`:''}</button>`:''}${otros.length?`<div class="bq-cfg-otros">${otros.map((b,i)=>`<button type="button" class="bq-btn borde"${b.id?` id="${esc(b.id)}"`:''} data-cfgo="${i}">${b.icono?`<span aria-hidden="true">${b.icono}</span> `:''}${esc(tx(b.texto))}${b.sub?`<small>${esc(tx(b.sub))}</small>`:''}</button>`).join('')}</div>`:''}</div>`;
    root.innerHTML=h;sc.scrollTop=top;
    if(foco){const b=root.querySelector(`[data-cfg="${foco[0]}"]${foco[1]!=null?(act.dataset.i!=null?`[data-i="${foco[1]}"]`:''):''}`);try{b&&b.focus({preventScroll:true});}catch(_){}}
  }
  function cambiar(c,v){try{c.alCambiar&&c.alCambiar(v);}catch(e){console.error(e);}pintar();}
  root.addEventListener('click',e=>{
    const j=e.target.closest('[data-cfgj]');if(j&&root.contains(j)){if(o.jugar&&o.jugar.fn){if(H)H.cerrar();o.jugar.fn();}return;}
    const ot=e.target.closest('[data-cfgo]');if(ot&&root.contains(ot)){const b=(o.otros||[]).filter(vis)[Number(ot.dataset.cfgo)];if(b&&b.fn){if(H)H.cerrar();b.fn();}return;}
    const b=e.target.closest('button[data-cfg]');if(!b||!root.contains(b))return;const c=CAMPOS[Number(b.dataset.cfg)];if(!c)return;
    if(c.tipo==='switch')cambiar(c,!val(c));else{const op=ops(c)[Number(b.dataset.i)];if(op&&!igual(op.v,val(c)))cambiar(c,op.v);}});
  root.addEventListener('input',e=>{const r=e.target.closest('input[type=range][data-cfg]');if(!r)return;const c=CAMPOS[Number(r.dataset.cfg)];if(!c)return;
    const v=Number(r.value);const et=r.closest('.bq-cfg-c').querySelector('.bq-cfg-val');if(et)et.textContent=v+(c.unidad?' '+c.unidad:'');});
  root.addEventListener('change',e=>{const r=e.target.closest('input[type=range][data-cfg]');if(!r)return;const c=CAMPOS[Number(r.dataset.cfg)];if(c)cambiar(c,Number(r.value));});
  root.addEventListener('toggle',e=>{const d=e.target.closest&&e.target.closest('details[data-g]');if(d)ABIERTOS[juego][d.dataset.g]=d.open;},true);
  // Flechas para moverse entre las opciones de un mismo grupo (teclado).
  root.addEventListener('keydown',e=>{if(!/^Arrow(Left|Right|Up|Down)$/.test(e.key))return;const b=e.target.closest('[role=radio]');if(!b)return;
    const hs=[...b.parentNode.querySelectorAll('[role=radio]')],i=hs.indexOf(b),d=/Right|Down/.test(e.key)?1:-1,n=hs[(i+d+hs.length)%hs.length];
    if(n){e.preventDefault();n.focus();n.click();}});
  pintar();
  return {el:root,pintar,cerrar:()=>{if(H)H.cerrar();},valor:id=>{const c=(o.grupos||[]).flatMap(g=>g.campos||[]).find(c=>c.id===id);return c?val(c):undefined;}};
}
BLQ_UI.config=config;
})();

}catch(e){setTimeout(function(){throw e;});}
/* ── 04_latido.js ── */
try{

/* ───────── Latido (v76): UNA sola consulta periódica a la planilla para toda la página ─────────
   Antes cada parte preguntaba por su lado (el chat cada 4 s, el buzón del juego cada 5–8 s, los amigos del menú
   cada 4 s, la lista de gente cada 25–30 s, la estancia cada 90 s). Ahora pregunta sólo esto, con la acción «latido»
   de la planilla, y reparte la respuesta a cada parte.
   Cada cuánto (los topes que pidió el usuario):
     · con una charla abierta: cada 2 s, siempre;
     · con el chat cerrado y la app a la vista: arranca en 4 s y, si no pasa nada, sube de a 1 s hasta 9 s
       (así el primer mensaje después de un rato llega en menos de 10 s, contando lo que tarda la red);
     · vuelve a 4 s apenas llega algo, al tocar la pantalla o al volver a la app (en ese caso pregunta enseguida);
     · en segundo plano: cada 30 s;
     · con una mesa armándose o conectándose: cada 3 s como mucho.
   El chat de la mesa durante la partida va directo entre los teléfonos (WebRTC): no pasa por acá.
   Si la planilla es vieja (no conoce «latido»), se apaga solo y cada parte vuelve a preguntar como antes.
   v102: si la planilla no contesta dos veces seguidas, espera más (8 s → 1 min) hasta que vuelve; los tiempos de siempre no cambian.
   API: LATIDO.registrar(nombre, {armar(p), recibir(j), ms(), error(e)}) · LATIDO.activo() · LATIDO.ahora() · LATIDO.buzon()
        LATIDO.ultimo() → la última respuesta · LATIDO.espera(t0) → cuánto esperar entre consultas del buzón
        mientras se conecta una mesa (0,7 s los primeros 90 s; después 2 s) · evento «bloques-latido» con la respuesta. */
(function(){
'use strict';
if(window.LATIDO)return;
const LB_DEF='https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec';
const ls={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},json(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')??d;}catch(_){return d;}}};
const acct=()=>{const a=ls.json('bloques-acct-v1',null);return a&&a.usuario&&a.token?a:null;};
const lbUrl=()=>ls.get('bloques-lb-url-v1')||LB_DEF;
const MIN=4000,MAX=9000,PASO=1000,FONDO=30000,MESA=3000;
const L={parts:{},timer:0,prox:0,ult:0,enCurso:false,otra:false,quietos:0,viejo:false,ok:false,fallas:0,malas:0,j:null,jAt:0,mesaHasta:0,tocadoAt:0,limpiado:false,
  sig:{t:0,inv:'',pr:'',eg:null,pa:null,am:''},n:0};
async function call(p,ms=15000){
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),ms);
  try{
    const r=await fetch(lbUrl(),{method:'POST',body:JSON.stringify(p),headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',signal:ctl.signal,redirect:'follow'});
    const j=await r.json();
    if(!j||!j.ok){const e=new Error(j&&j.error||'No se pudo conectar. Probá de nuevo en un rato.');e.planilla=true;throw e;}
    return j;
  }catch(e){
    if(e.name==='AbortError')throw new Error('La conexión tardó demasiado.');
    if(e instanceof TypeError)throw new Error('Sin conexión. ¿Hay internet?');
    throw e;
  }finally{clearTimeout(to);}
}
function intervalo(){
  if(document.hidden)return FONDO;
  let ms=Math.min(MAX,MIN+L.quietos*PASO);
  if(Date.now()<L.mesaHasta)ms=Math.min(ms,MESA);
  for(const k in L.parts){try{const m=L.parts[k].ms&&L.parts[k].ms();if(m>0)ms=Math.min(ms,m);}catch(_){}}
  // v102: si la planilla no contesta (o está saturada), se espera más entre consultas: 8 s, 16 s, 32 s… hasta 1 minuto,
  // con un poco de azar para que no pregunten todos juntos. Cuando vuelve a contestar, vuelve el paso de siempre.
  if(L.malas>=2)ms=Math.max(ms,Math.round(Math.min(60000,8000*Math.pow(2,L.malas-2))*(0.8+Math.random()*0.4)));
  return ms;
}
function programar(ms){
  if(L.viejo||L.pausa||!acct()||!Object.keys(L.parts).length)return;
  if(ms===undefined)ms=Math.max(0,L.ult+intervalo()-Date.now());
  const cuando=Date.now()+ms;
  if(L.timer&&L.prox&&L.prox<=cuando)return;   // ya hay uno antes
  clearTimeout(L.timer);L.prox=cuando;L.timer=setTimeout(tick,ms);
}
function reprogramar(){clearTimeout(L.timer);L.timer=0;L.prox=0;programar();}
async function tick(){
  L.timer=0;L.prox=0;
  if(L.viejo||L.pausa)return;
  const a=acct();if(!a)return;
  if(L.enCurso){L.otra=true;return;}
  L.enCurso=true;L.ult=Date.now();
  const p={accion:'latido',usuario:a.usuario,token:a.token,q:{bz:{}}};
  for(const k in L.parts){try{L.parts[k].armar&&L.parts[k].armar(p);}catch(_){}}
  let j=null,err=null;
  try{j=await call(p);L.n++;}catch(e){err=e;}
  if(j){
    L.ok=true;L.fallas=0;L.malas=0;L.j=j;L.jAt=Date.now();
    const nuevo=novedad(j);L.quietos=nuevo||L.n<=1?0:Math.min(L.quietos+1,20);
    for(const k in L.parts){try{const r=L.parts[k].recibir&&L.parts[k].recibir(j);if(r&&r.then)await r.catch(()=>{});}catch(_){}}
    try{window.dispatchEvent(new CustomEvent('bloques-latido',{detail:j}));}catch(_){}
    if(j.lp&&!L.limpiado){L.limpiado=true;call({accion:'limpieza',usuario:a.usuario,token:a.token},60000).catch(()=>{});}   // una vez por día, la hace el primero
  }else{
    const m=String(err&&err.message||err),satur=/ocupad|demasiad|too many|simult|lock|bloqueo|tiempo|timeout|servic|quota|cuota/i.test(m);
    if(/desconocida/i.test(m)){apagar();}
    else if(err&&err.planilla&&!satur&&!/sesión venció/i.test(m)&&++L.fallas>=3){apagar();}   // algo anda mal con «latido»: mejor como antes (si está saturada, no: esperar)
    if(!/sesión venció|desconocida/i.test(m)&&++L.malas===2){try{window.dispatchEvent(new CustomEvent('blq-falla'));}catch(_){}}   // v102: para los contadores (una vez por tanda)
    for(const k in L.parts){try{L.parts[k].error&&L.parts[k].error(err);}catch(_){}}
  }
  L.enCurso=false;
  if(L.otra){L.otra=false;programar(0);}else programar();
}
function novedad(j){
  // Novedad = algo para vos: un mensaje, una invitación, amigos/solicitudes, tu estancia o La Gran Pampa.
  // (Que otro se conecte o cambie de juego no cuenta: con mucha gente pasaría todo el tiempo y nunca se iría más lento.)
  const S=L.sig,am=j.amigos?JSON.stringify(j.amigos):S.am;
  const ch=(Number(j.t)||0)!==S.t||String(j.inv||'')!==S.inv||(j.eg!==undefined&&j.eg!==S.eg)||(j.pa!==undefined&&j.pa!==S.pa)||am!==S.am||(j.bz&&j.bz.invitacion);
  const primera=!L.n||L.n===1;
  S.t=Number(j.t)||0;S.inv=String(j.inv||'');S.am=am;if(j.eg!==undefined)S.eg=j.eg;if(j.pa!==undefined)S.pa=j.pa;
  return ch&&!primera;
}
function apagar(){
  if(L.viejo)return;L.viejo=true;L.ok=false;clearTimeout(L.timer);
  try{window.dispatchEvent(new CustomEvent('bloques-latido-viejo'));}catch(_){}
}
function despertar(){if(L.viejo)return;L.quietos=0;programar(0);}
// Tocar la pantalla: vuelve al paso rápido (sin preguntar de más: como mucho a los 4 s de la anterior).
function tocado(){
  if(L.viejo||document.hidden)return;const t=Date.now();if(t-L.tocadoAt<1500)return;L.tocadoAt=t;
  if(L.quietos>0){L.quietos=0;clearTimeout(L.timer);L.timer=0;L.prox=0;programar(Math.max(150,L.ult+MIN-t));}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)despertar();else reprogramar();});
for(const ev of ['pointerdown','keydown'])document.addEventListener(ev,tocado,{passive:true,capture:true});
window.addEventListener('online',despertar);
window.addEventListener('storage',e=>{if(e.key==='bloques-acct-v1'){L.sig={t:0,inv:'',pr:'',eg:null,pa:null,am:''};L.n=0;programar(300);}});
window.LATIDO={
  registrar(n,o){L.parts[n]=o||{};programar(L.ult?undefined:1200);},
  quitar(n){delete L.parts[n];},
  activo:()=>!L.viejo&&!!acct()&&L.ok,                 // ya respondió bien: las demás partes no preguntan por su lado
  usable:()=>!L.viejo&&!!acct(),                       // todavía no sabemos si la planilla lo conoce, pero se intenta
  get viejo(){return L.viejo;},
  ahora(){if(L.viejo)return;programar(L.enCurso?0:Math.max(0,Math.min(250,L.ult+500-Date.now())));},   // «preguntá ya» (de a una)
  despertar,
  ultimo:()=>L.j,ultimoAt:()=>L.jAt,
  // Lo del buzón que trajo el latido recién (si es de hace menos de 2,5 s): el juego lo usa en vez de preguntar otra vez.
  buzon(){return L.j&&L.j.bz&&Date.now()-L.jAt<2500?Object.assign({ok:true},L.j.bz):null;},
  espera(t0){L.mesaHasta=Date.now()+10000;return Date.now()-(t0||0)<90000?700:2000;},
  mesa(seg){L.mesaHasta=Date.now()+(seg||10)*1000;programar();},
  // v77: la estancia abre un juego en una ventanita adentro (un iframe con su propio latido): mientras tanto el de la estancia
  // se calla, para que no pregunten los dos ni salgan dos veces las invitaciones. Al cerrar la ventanita, pregunta enseguida.
  pausar(v){v=!!v;if(v===!!L.pausa)return;L.pausa=v;if(v){clearTimeout(L.timer);L.timer=0;L.prox=0;}else programar(0);},
  get pausado(){return !!L.pausa;},
  intervalo,
  get estado(){return {quietos:L.quietos,ms:intervalo(),n:L.n,ok:L.ok,viejo:L.viejo,malas:L.malas};}
};
})();

/* ───────── Toque (v88): los avisos no se comen el toque que estás haciendo ─────────
   Un cartel que aparece solo justo donde tocás se llevaba el toque (era el «dedo fantasma» de la estancia).
   API, para toda la app:
     TOQUE.libre(ms=1500)  → true si no hay ningún dedo apoyado y nadie tocó/tecleó en los últimos ms
     TOQUE.cuando(fn,ms=1500,max=12000) → corre fn cuando la pantalla está quieta (o a los max ms, igual)
     TOQUE.proteger(el,ms=600) → durante ms, el (y lo de adentro) deja pasar los toques a lo de abajo: un toque que ya
                                 venía no cae en su botón
     TOQUE.aparecer(el,ms=600) → el.hidden=false + proteger(el)
   Los avisos automáticos (carteles «Nuevo», toasts, hojas que se abren solas) deberían salir con TOQUE.cuando y/o
   TOQUE.proteger. Lo que abre el usuario con su propio toque no necesita nada. */
(function(){
'use strict';
if(window.TOQUE)return;
const T={t:0,abajo:new Set()};
const ahora=()=>Date.now();
try{
  addEventListener('pointerdown',e=>{T.t=ahora();T.abajo.add(e.pointerId);},true);
  const fin=e=>{T.t=ahora();T.abajo.delete(e.pointerId);};
  addEventListener('pointerup',fin,true);addEventListener('pointercancel',fin,true);
  addEventListener('keydown',()=>{T.t=ahora();},true);
  addEventListener('wheel',()=>{T.t=ahora();},{capture:true,passive:true});
  addEventListener('blur',()=>{T.abajo.clear();});
}catch(_){}
let css=false;
function estilo(){if(css)return;css=true;try{const s=document.createElement('style');s.textContent='.tq-prot,.tq-prot *{pointer-events:none!important}';(document.head||document.documentElement).appendChild(s);}catch(_){}}
window.TOQUE={
  libre(ms=1500){return !T.abajo.size&&ahora()-T.t>=ms;},
  ultimo(){return T.t;},
  cuando(fn,ms=1500,max=12000){const t0=ahora();const f=()=>{if(window.TOQUE.libre(ms)||ahora()-t0>=max){try{fn();}catch(e){console.error(e);}}else setTimeout(f,200);};f();},
  proteger(el,ms=600){if(!el)return el;estilo();el.classList.add('tq-prot');clearTimeout(el._tqT);el._tqT=setTimeout(()=>el.classList.remove('tq-prot'),ms);return el;},
  aparecer(el,ms=600){if(!el)return el;el.hidden=false;return window.TOQUE.proteger(el,ms);}
};
})();


}catch(e){setTimeout(function(){throw e;});}
/* ── 05_sync.js ── */
try{

/* ───────── SYNCRO: tu progreso en todos los dispositivos (v63) ─────────
   Va en todas las páginas. Con la cuenta abierta, lo que cada juego guarda en este dispositivo (preferencias,
   partidas en curso contra la compu, récords, rangos, XP, logros, regalos para la estancia…) también se guarda en
   la planilla (accion=sync, hoja «Partes»), y al abrir cualquier juego —o al volver a él— se trae lo del otro
   dispositivo y se junta con lo de acá:
   · cada clave guarda cuándo cambió por última vez: gana la más nueva (una partida en curso, una preferencia);
   · las listas se unen (partidas ya contadas), los récords se quedan con lo mejor, los contadores con lo mayor;
   · «rk» (rangos, XP y logros de todos los juegos) se junta con RANGOS.importData (que también trae LOGROS).
   Los cambios se notan solos (se envuelve localStorage.setItem): se suben a los pocos segundos y al salir.
   Cuando se trae algo nuevo, avisa con el evento «bloques-sync» {detail:{claves:[…], partes:[…]}} para que cada
   juego lo muestre (p. ej. retomar la partida del otro dispositivo).
   BloqueAR (su progreso, medallas, récords y apariencia) sigue con su sincronización de siempre (src/688_cuenta.js),
   y EstanciAR con la suya (hoja EstPriv). API: window.SYNCRO = {ahora(), estado(), html(), onEstado(fn), partes}. */
(function(){
'use strict';
if(window.SYNCRO)return;
const LB_DEF='https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec';
let ST;try{ST=window.localStorage;}catch(_){ST=null;}
const rawSet=ST?Storage.prototype.setItem:null,rawDel=ST?Storage.prototype.removeItem:null;
const ls={get(k){try{return ST.getItem(k);}catch(_){return null;}},set(k,v){try{v==null?rawDel.call(ST,k):rawSet.call(ST,k,v);}catch(_){}},
  json(k,d){try{const v=JSON.parse(ST.getItem(k)||'null');return v??d;}catch(_){return d;}}};
const acct=()=>{const a=ls.json('bloques-acct-v1',null);return a&&a.usuario&&a.token?a:null;};
const lbUrl=()=>ls.get('bloques-lb-url-v1')||LB_DEF;
const me=()=>{const a=acct();return a?String(a.usuario).toLowerCase():'';};
const dev=(()=>{let d=ls.get('sync-dev');if(!d){d=Math.random().toString(36).slice(2,10);ls.set('sync-dev',d);}return d;})();
const pruebas=/[?#&]sync-off\b/.test(location.href);

/* ── Qué se guarda de cada juego ──
   [clave, regla]: 'nuevo' (por defecto) · 'union' (lista) · 'min' / 'max' (objeto de números) · 'claves' (objeto: se
   suman las claves) · 'maxnum' (número) · 'recsol' (récords del solitario) · 'recs' (récords v81, v83). «{me}» es tu usuario. */
const PARTES={
  truco:['truco-np','truco-meta','truco-dif','truco-lg-dif','truco-ayuda','truco-partida-v1','truco-eq-v1',['truco-xp-hechas','union']],
  uno:['uno-meta','uno-especial','uno-dif','uno-bots','uno-apilar','uno-ayuda','uno-mesa-n','uno-partida-v1',['uno-xp-hechas','union']],
  pool:['pool-modo','pool-dif','pool-serie','pool-meta','pool-guia','pool-reloj','pool-reloj-on','pool-n','pool-sonido','pool-vibrar','pool-zurdo','pool-soltar','pool-sens','pool-efecto-fijo','pool-ayuda','pool-tutorial-ok','pool-partida-v1',['pool-xp-hechas','union']],
  ludo:['ludo-dif','ludo-bots','ludo-color','ludo-eq','ludo-reglas','ludo-auto1','ludo-ayuda','ludo-mesa-n','ludo-partida-v1',['ludo-xp-hechas','union']],
  poblar:['poblar-dificultad','poblar-jugadores','poblar-jugadores-online','poblar-ayuda','poblar-partida-v2',['poblar-xp-hechas','union']],
  solos:['sudoku-dif','sudoku-errores','sudoku-choques','sudoku-zona','sudoku-iguales','sudoku-notasAuto','sudoku-faltan','sudoku-ayuda','sudoku-partida-v1','sudoku-dia-curso-v1',['sudoku-records-v1','min'],['sudoku-dias-v1','claves'],['sudoku-xp-hechas','union'],
    'solitario-robo','solitario-consol','solitario-nivel','solitario-ayuda','solitario-partida-v1','solitario-dia-curso-v1','solitario-racha',['solitario-records-v1','recsol'],['solitario-dias-v1','claves'],['solitario-xp-hechas','union'],
    'buscaminas-dif','buscaminas-resaltar','buscaminas-listos','buscaminas-chord','buscaminas-mantener','buscaminas-vibrar','buscaminas-ayuda','buscaminas-partida-v1','buscaminas-dia-curso-v1',['buscaminas-records-v1','min'],['buscaminas-dias-v1','claves'],['buscaminas-stats-v1','nuevo'],['buscaminas-xp-hechas','union']],
  laberinto:['laberinto-pref','laberinto-dif','laberinto-libre','laberinto-ayuda','laberinto-sonido','laberinto-partida-v1',['laberinto-records-v1','max'],['laberinto-campana-v1','max'],['laberinto-dias-v1','claves'],['laberinto-xp-hechas','union']],   // v73
  invasores:['invasores-ajustes','invasores-cfg','invasores-taller','invasores-tut','invasores-partida-v1',['invasores-records','max'],['invasores-dia','claves'],['invasores-xp-hechas','union'],['invasores-historia','max']],   // v73 InvasorAR · v77 progreso de Historia
  marcar:['marcar-ajustes','marcar-cfg','marcar-tienda-auto','marcar-ultima-compra','marcar-visto',['marcar-rec','max'],['marcar-xp-hechas','union']],   // v83 MarcAR
  bloquear:['bloques-resume-v1'],   // v77: la partida Solo de BloqueAR que quedó a medias (el resto de BloqueAR sincroniza aparte)
  ajedrez:['ajedrez-dif','ajedrez-color','ajedrez-tc','ajedrez-ayuda','ajedrez-sonido','ajedrez-partida-v1',['ajedrez-xp-hechas','union']],   // v77: la partida contra la compu sigue en otro dispositivo
  // v81: «pampa-resultado» y «pampa-cruce» ya no viajan: son de este aparato (el resultado de un cruce lo anota el aparato
  // donde se jugó; si viajaba, otro aparato lo volvía a mandar). Los avisos de la Pampa ya vistos sí viajan (una vez por cuenta).
  pampa:['pampa-visto','pampa-resumen','pampa-copas','pampa-ayuda-9',['pampa-avisos-vistos','union']],
  gen:[['bloques-novedades','maxnum'],['bloques-chat-read-{me}','max'],['bloques-chat-borr-{me}','max'],'bloques-chat-frase','bloques-chat-modo',
    'bloques-ranked-bloquear','bloques-ranked-poblar','bloques-ranked-truco','bloques-ranked-uno','bloques-ranked-ludo','bloques-ranked-pool','bloques-ranked-invasores','bloques-ranked-estancia',
    'bloques-favoritos-v1','bloques-orden-v1','bloques-efectos',   // v67: juegos fijados y orden propio del menú de juegos
    ['bloques-evento-v99','claves'],['bloques-pase-v106','max'],['bloques-dias-v81','dias'],['bloques-ganchos-v81','ganchos'],['bloques-citas-vistas','union'],['bloques-records-v81','recs'],['blq-jugado-v90','dias']]   // v90: días jugados de cada juego (la racha 🔥 de cada uno, comun/rachas.js)   // v82: rachas (días seguidos del del día y ganadas seguidas) con la cuenta
};
// v75: también el oro. Antes, el oro que ganabas sin que cambiara otra cosa de «rk» (el cofre al subir de nivel la estancia,
// la pulpería, una compra con oro) no se marcaba para subir: si cerrabas la app, el otro dispositivo nunca lo veía.
const RK_CLAVES=['bloques-rangos-v1','bloques-xpjuegos-v1','bloques-logros-v1','bloques-partidas-v1','bloques-oro-v1'];
const clavesDe=n=>(PARTES[n]||[]).map(x=>{const [k,r]=Array.isArray(x)?x:[x,'nuevo'];return [k.replace('{me}',me()),r];});
let MAPA=null,MAPA_U='';
function parteDe(k){
  if(!MAPA||MAPA_U!==me()){MAPA=new Map();MAPA_U=me();for(const x of RK_CLAVES)MAPA.set(x,'rk');MAPA.set('estancia-premios','premios');MAPA.set('pampa-act','act');
    for(const n of Object.keys(PARTES))for(const [x] of clavesDe(n))MAPA.set(x,n);}
  return MAPA.get(k)||'';
}
// JSON con las claves ordenadas, para comparar sin falsos «cambió».
function canon(o){if(Array.isArray(o))return '['+o.map(canon).join(',')+']';if(o&&typeof o==='object')return '{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}';return JSON.stringify(o===undefined?null:o);}

/* ── Cuándo cambió cada clave (por dispositivo) ── */
const META_K='sync-meta-v1';
// Otra cuenta en este dispositivo: se arranca de cero y lo que quedó acá de la otra cuenta no se le sube a ésta
// (lo de la cuenta nueva gana; lo que sólo está acá se queda acá hasta que se vuelva a tocar).
function metaCargar(){let M=ls.json(META_K,{});if(M.u&&M.u!==me())M={ajena:true};return M;}
let META=metaCargar();
function metaSave(){META.u=me();ls.set(META_K,JSON.stringify(META));}
function hash(s){if(s==null)return '∅';let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36)+':'+s.length;}
// Mira si cambió algo desde la última vez. «t» = ahora; lo que nunca se miró en este dispositivo arranca en t=1
// (así, si la cuenta tiene algo más nuevo, gana la cuenta).
function revisar(n){const M=(META[n]=META[n]||{});let ch=false;
  for(const [k] of clavesDe(n)){const v=ls.get(k),h=hash(v),m=M[k];
    if(!m){M[k]={h,t:v==null?0:1};}else if(m.h!==h){M[k]={h,t:Date.now()};ch=true;}}
  return ch;}
function exportar(n){revisar(n);const M=META[n]||{},k={};
  for(const [x] of clavesDe(n)){const m=M[x];if(!m)continue;const v=ls.get(x);if(v==null&&!m.t)continue;k[x]=[v,m.t||0];}
  return {k};}
const J=s=>{try{return JSON.parse(s);}catch(_){return null;}};
/* v82 · Rachas con la cuenta (la misma regla en tabla/Codigo.gs, syncValJuntar):
   · 'dias' {juego:[fechas]}: se unen las fechas de los dos aparatos → la racha de días seguidos sale de la unión.
   · 'ganchos' {'juego:c-dif'|'juego:p': {c, b, t}, 'h:juego': {d, g, p, e}}: la racha vigente (c) es la del que la cambió
     último (t); la mejor (b) es la mayor de las dos, nunca baja. Lo de «hoy»: el mismo día, lo mayor de cada número. */
function juntarRacha(regla,A,B){
  if(!A||!B||typeof A!=='object'||typeof B!=='object'||Array.isArray(A)||Array.isArray(B))return null;const o={};
  if(regla==='dias'){for(const k of new Set([...Object.keys(A),...Object.keys(B)])){const L=[...new Set([...(Array.isArray(A[k])?A[k]:[]),...(Array.isArray(B[k])?B[k]:[])])].filter(x=>typeof x==='string').sort();o[k]=L.slice(-400);}return JSON.stringify(o);}
  for(const k of new Set([...Object.keys(A),...Object.keys(B)])){const a=A[k],b=B[k];
    if(!a||typeof a!=='object'){o[k]=b;continue;}if(!b||typeof b!=='object'){o[k]=a;continue;}
    if(k.startsWith('h:')){if(a.d!==b.d){o[k]=String(a.d||'')>String(b.d||'')?a:b;continue;}o[k]={d:a.d};for(const f of ['g','p','e'])o[k][f]=Math.max(Number(a[f])||0,Number(b[f])||0);continue;}
    const ta=Number(a.t)||0,tb=Number(b.t)||0,w=ta>tb||(ta===tb&&(Number(a.c)||0)>=(Number(b.c)||0))?a:b,c=Number(w.c)||0;
    o[k]={c,b:Math.max(Number(a.b)||0,Number(b.b)||0,c),t:Math.max(ta,tb)};}
  return JSON.stringify(o);}
function juntarValor(regla,a,b){   // a = lo de acá, b = lo de la cuenta (strings)
  if(a==null)return b;if(b==null)return a;
  const A=J(a),B=J(b);
  if(regla==='union'&&Array.isArray(A)&&Array.isArray(B)){const o=[...A];for(const x of B)if(!o.includes(x))o.push(x);return JSON.stringify(o.slice(-120));}
  if((regla==='min'||regla==='max')&&A&&B&&typeof A==='object'&&typeof B==='object'){const o={...A};
    for(const [x,v] of Object.entries(B))if(Number.isFinite(v)&&(!Number.isFinite(o[x])||(regla==='min'?v<o[x]:v>o[x])))o[x]=v;return JSON.stringify(o);}
  if(regla==='claves'&&A&&B&&typeof A==='object'&&typeof B==='object')return JSON.stringify({...B,...A});
  if(regla==='maxnum'){const x=Number(a),y=Number(b);return Number.isFinite(x)&&Number.isFinite(y)?String(Math.max(x,y)):a;}
  if(regla==='dias'||regla==='ganchos'){const j=juntarRacha(regla,A,B);if(j!=null)return j;}
  // v83 · 'recs' {'juego:clave': número, _min: {'juego:clave': 1}}: récords personales; gana el mayor, o el menor en las
  // claves de «_min» (tiempos). Nunca empeora un récord.
  if(regla==='recs'&&A&&B&&typeof A==='object'&&typeof B==='object'){const mn={...(B._min&&typeof B._min==='object'?B._min:{}),...(A._min&&typeof A._min==='object'?A._min:{})},o={...A};
    for(const [x,v] of Object.entries(B)){if(x==='_min'||!Number.isFinite(Number(v)))continue;const a=Number(o[x]),b=Number(v);o[x]=!Number.isFinite(a)?b:(mn[x]?Math.min(a,b):Math.max(a,b));}
    if(Object.keys(mn).length)o._min=mn;return JSON.stringify(o);}
  if(regla==='recsol'&&A&&B){const o={...A};for(const [x,r] of Object.entries(B)){const q=o[x]||{};o[x]={t:q.t&&r.t?Math.min(q.t,r.t):(q.t||r.t),p:Math.max(q.p||0,r.p||0)};}return JSON.stringify(o);}
  return null;   // 'nuevo': decide la fecha
}
function importar(n,R){const out=[];if(!R||!R.k)return out;revisar(n);const M=META[n]=META[n]||{},ajena=!!META.ajena;
  for(const [x,regla] of clavesDe(n)){const r=R.k[x];if(!Array.isArray(r))continue;const [rv,rt]=r,lv=ls.get(x),m=M[x]||{h:hash(lv),t:0};
    let nv=lv,nt=m.t||0;
    if(ajena){if(rv!==lv){nv=rv;nt=rt||1;}}   // lo de acá es de otra cuenta: gana la cuenta
    else if(regla!=='nuevo'&&lv!=null&&rv!=null){const j=juntarValor(regla,lv,rv);if(j!=null){nv=j;nt=Math.max(nt,rt||0);}}
    else if((rt||0)>(m.t||0)){nv=rv;nt=rt;}
    if(nv!==lv){ls.set(x,nv);out.push(x);}
    M[x]={h:hash(nv),t:nt};}
  metaSave();return out;}

/* ── Partes especiales ── */
// Rangos, XP y logros de todos los juegos.
const RK={exportar(){try{return window.RANGOS?RANGOS.exportData():null;}catch(_){return null;}},
  importar(d){try{return window.RANGOS&&d?!!RANGOS.importData(d):false;}catch(_){return false;}}};
// Regalos para la estancia (los deja cada juego; los cobra EstanciAR). Se juntan las colas de los dos dispositivos
// y lo que ya se cobró en uno no se vuelve a cobrar en el otro.
const PRC='sync-premios-c';
const idP=x=>String(x&&x.t)+'|'+String(x&&x.de);
const PREM={exportar(){return {q:ls.json('estancia-premios',[]),c:ls.json(PRC,[])};},
  importar(d){if(!d)return false;const c=new Set([...ls.json(PRC,[]),...(d.c||[])]),q=[],ids=new Set();
    for(const x of [...ls.json('estancia-premios',[]),...(d.q||[])]){const id=idP(x);if(ids.has(id)||c.has(id))continue;ids.add(id);q.push(x);}
    const antes=ls.get('estancia-premios')||'[]',nuevo=JSON.stringify(q.slice(-40));
    ls.set(PRC,JSON.stringify([...c].slice(-200)));if(nuevo!==antes){ls.set('estancia-premios',nuevo);return true;}return false;}};
// Lo que jugaste hoy para La Gran Pampa: cada dispositivo cuenta lo suyo y en «pampa-act» queda la suma.
const ACT={hoy(){return new Date(Date.now()-3*3600e3).toISOString().slice(0,10);},   // el mismo día que RANGOS.pampaAct (hora argentina)
  F:['b','p','e','t','u','a','l','k','s','o','m','r','v','w'],   // v73: v y w, InvasorAR
    // v70: también ajedrez, pool, ludo, los del día y los retos
  mio(){const L=ls.json('pampa-act',null),O=ls.json('sync-act-otros',null),h=this.hoy(),o={};
    for(const f of this.F)o[f]=L&&L.d===h?Math.max(0,(L[f]|0)-(O&&O.d===h?(O.s[f]|0):0)):0;return o;},
  exportar(){const h=this.hoy(),P=ls.json('sync-act-por',null),por=P&&P.d===h?{...P.por}:{};por[dev]=this.mio();return {d:h,por};},
  importar(d){const h=this.hoy();if(!d||d.d!==h)return false;const mio=this.mio(),P=ls.json('sync-act-por',null),por=P&&P.d===h?{...P.por}:{};
    for(const [dv,x] of Object.entries(d.por||{})){if(dv===dev)continue;const y=por[dv]||{};por[dv]={};for(const f of this.F)por[dv][f]=Math.max(x[f]|0,y[f]|0);}
    const s={};for(const f of this.F)s[f]=Object.entries(por).reduce((a,[dv,x])=>dv===dev?a:a+(x[f]|0),0);
    ls.set('sync-act-por',JSON.stringify({d:h,por}));ls.set('sync-act-otros',JSON.stringify({d:h,s}));
    const L={d:h};for(const f of this.F)L[f]=mio[f]+s[f];const antes=ls.get('pampa-act'),nuevo=JSON.stringify(L);
    if(antes!==nuevo){ls.set('pampa-act',nuevo);return true;}return false;}};
const ESPECIALES={rk:RK,premios:PREM,act:ACT};
const TODAS=[...Object.keys(PARTES),'rk','premios','act'];
function datosDe(n){return ESPECIALES[n]?ESPECIALES[n].exportar():exportar(n);}

/* ── Red ── */
async function call(p,ms=15000,keep=false){
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),ms);
  try{const r=await fetch(lbUrl(),{method:'POST',body:JSON.stringify(p),headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',signal:ctl.signal,redirect:'follow',keepalive:keep});
    const j=await r.json();if(!j||!j.ok)throw new Error(j&&j.error||'No se pudo conectar. Probá de nuevo en un rato.');return j;}
  finally{clearTimeout(to);}
}

/* ── Estado (para el indicador del menú) ── */
const E={st:'',t:Number(ls.get('sync-ultimo')||0),err:'',sub:new Set()};
function setSt(st,err){E.st=st;E.err=err||'';if(st==='ok'){E.t=Date.now();ls.set('sync-ultimo',String(E.t));}for(const f of E.sub)try{f(E);}catch(_){}pintar();}
function hace(t){if(!t)return '';const s=(Date.now()-t)/1000;return s<60?'recién':s<3600?`hace ${Math.round(s/60)} min`:s<86400?`hace ${Math.round(s/3600)} h`:`hace ${Math.round(s/86400)} días`;}
function texto(){if(!acct())return '';if(E.st==='busy')return '☁️ Guardando en tu cuenta…';if(E.st==='off')return '☁️ Sin conexión: se guarda cuando vuelva';
  if(E.st==='err')return '☁️ No se pudo guardar en tu cuenta';return E.t?`☁️ ✓ Guardado en tu cuenta · ${hace(E.t)}`:'☁️ Se guarda en tu cuenta';}
function html(){const t=texto();return t?`<div class="sync-st" data-sync-st>${t}</div>`:'';}
function pintar(){const t=texto();document.querySelectorAll('[data-sync-st]').forEach(el=>{el.textContent=t;});}
// Si el menú del juego se abre, el renglón aparece solo debajo del rango (rk-mine) o al principio del menú.
function css(){if(document.getElementById('sync-css'))return;const s=document.createElement('style');s.id='sync-css';
  s.textContent='.sync-st{font:500 12px/1.3 system-ui,-apple-system,sans-serif;color:#93a1b6;opacity:.9;margin:-4px 0 10px;text-align:left}';(document.head||document.documentElement).appendChild(s);}
function engancharMenu(){if(!acct())return;
  const box=document.getElementById('side-panel');if(!box)return;const L=box.querySelector('.menu-list');   // sólo en el menú principal del juego
  if(!L||box.querySelector('[data-sync-st]'))return;css();
  const d=document.createElement('div');d.className='sync-st';d.dataset.syncSt='';d.textContent=texto();L.before(d);}

/* ── El ciclo: traer, juntar, subir ── */
const SUC={busy:false,again:false,dirty:new Set(),timer:0,last:0,pullT:0,primero:true};
// v91: antes cada guardado reiniciaba la espera; si algo guardaba seguido (la partida de BloqueAR cada 2 s detrás del
// Inicio), la subida no llegaba nunca y los favoritos, rangos, etc. no pasaban al otro aparato hasta volver a abrir.
// Ahora la primera marca programa la subida y las siguientes se suman a esa misma.
function marcar(n){if(!n||pruebas)return;SUC.dirty.add(n);if(SUC.timer)return;
  const espera=Math.max(4000,20000-(Date.now()-SUC.last));SUC.timer=setTimeout(()=>{SUC.timer=0;ahora(false);},espera);}
async function ahora(bajar=true,keep=false){
  const a=acct();if(!a||pruebas)return;
  if(SUC.busy){SUC.again=true;return;}SUC.busy=true;clearTimeout(SUC.timer);SUC.timer=0;setSt('busy');
  try{
    let traidos=[],partes=[];const ajena=!!META.ajena;
    if(bajar||SUC.primero){
      const j=await call({accion:'sync',usuario:a.usuario,token:a.token,bajar:true},15000,keep);
      SUC.pullT=Date.now();SUC.primero=false;
      if(j.version!==undefined&&!j.partes)throw new Error('vieja');
      const P=j.partes||{};
      if(ajena){for(const k of RK_CLAVES)ls.set(k,null);partes.push('rk');}   // otra cuenta: los rangos y logros de acá no se mezclan
      for(const n of TODAS){const r=P[n];if(!r)continue;const d=J(r.d);if(!d)continue;
        if(ESPECIALES[n]){if(ESPECIALES[n].importar(d))partes.push(n);}
        else{const ch=importar(n,d);if(ch.length){traidos.push(...ch);partes.push(n);}}}
      // lo que acá es distinto de la cuenta, se sube
      for(const n of TODAS){const r=P[n];const mio=datosDe(n);if(!mio)continue;
        const vacio=ESPECIALES[n]?(n==='rk'?false:n==='premios'?!(mio.q.length||mio.c.length):!Object.values(mio.por).some(x=>Object.values(x).some(v=>v))):!Object.keys(mio.k).length;
        if(vacio&&!r)continue;if(ajena&&!r)continue;if(!r||canon(mio)!==canon(J(r.d)))SUC.dirty.add(n);}
      if(ajena){META.ajena=false;metaSave();}
    }
    const subir=[...SUC.dirty].map(n=>{const d=datosDe(n);return d?{n,d:JSON.stringify(d),t:Date.now()}:null;}).filter(x=>x&&x.d.length<45000);
    SUC.dirty.clear();
    // v73: de a 10 partes por pedido (la planilla toma hasta 12 y ya hay más partes que eso)
    for(let i=0;i<subir.length;i+=10){await call({accion:'sync',usuario:a.usuario,token:a.token,subir:subir.slice(i,i+10)},15000,keep);SUC.last=Date.now();}
    setSt('ok');
    if(partes.length)try{window.dispatchEvent(new CustomEvent('bloques-sync',{detail:{claves:traidos,partes}}));}catch(_){}
  }catch(e){
    const m=String(e&&e.message||e);
    if(/sesión venció/i.test(m)){setSt('err','Tu sesión venció.');}
    else if(m==='vieja'||/Acción desconocida/.test(m)){setSt('err','Falta una actualización del juego.');}
    else{setSt(navigator.onLine===false||e instanceof TypeError||e.name==='AbortError'?'off':'err',m);for(const n of TODAS)if(n)SUC.dirty.add(n);}
  }finally{SUC.busy=false;if(SUC.again){SUC.again=false;setTimeout(()=>ahora(true),300);}}
}

/* ── Notar los cambios: cada vez que un juego guarda algo de una parte, se programa la subida ── */
if(ST&&!pruebas){
  Storage.prototype.setItem=function(k,v){
    if(this===ST&&k==='estancia-premios'){   // lo que desaparece de la cola es lo que la estancia ya cobró
      try{const antes=J(ST.getItem(k))||[],ahoraL=J(String(v))||[],quedan=new Set(ahoraL.map(idP)),cob=antes.filter(x=>!quedan.has(idP(x))).map(idP);
        if(cob.length){const c=ls.json(PRC,[]);for(const x of cob)if(!c.includes(x))c.push(x);rawSet.call(ST,PRC,JSON.stringify(c.slice(-200)));}}catch(_){}}
    const igual=this===ST&&ST.getItem(k)===String(v);   // v91: guardar lo mismo no programa una subida
    rawSet.call(this,k,v);if(this===ST&&!igual){const n=parteDe(k);if(n)marcar(n);}};
  Storage.prototype.removeItem=function(k){rawDel.call(this,k);if(this===ST){const n=parteDe(k);if(n)marcar(n);}};
}
function arrancar(){
  if(!acct()||pruebas)return;
  setTimeout(()=>ahora(true),600);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(SUC.dirty.size)ahora(true,true);}
    else if(Date.now()-SUC.pullT>15000)ahora(true);});
  window.addEventListener('focus',()=>{if(!document.hidden&&Date.now()-SUC.pullT>15000)ahora(true);});   // v91: en la PC, volver a la ventana (sin cambiar de pestaña) también trae lo de la cuenta
  window.addEventListener('pagehide',()=>{if(!SUC.dirty.size||SUC.primero)return;const a=acct();if(!a)return;   // al cerrar: se manda lo que falta, sin esperar · v81: sólo si ya se trajo lo de la cuenta (si no, un aparato con datos viejos o vacíos podía pisar tu progreso)
    const subir=[...SUC.dirty].map(n=>{const d=datosDe(n);return d?{n,d:JSON.stringify(d),t:Date.now()}:null;}).filter(Boolean);
    for(let i=0;i<subir.length;i+=10)try{fetch(lbUrl(),{method:'POST',body:JSON.stringify({accion:'sync',usuario:a.usuario,token:a.token,subir:subir.slice(i,i+10)}),headers:{'Content-Type':'text/plain;charset=utf-8'},keepalive:true});}catch(_){}});
  window.addEventListener('online',()=>{if(SUC.dirty.size)ahora(true);});
  // Cuando se abre un menú lateral, se muestra el renglón del guardado.
  try{const sp=()=>{const b=document.getElementById('side-panel');if(b)new MutationObserver(()=>engancharMenu()).observe(b,{childList:true});};if(document.getElementById('side-panel'))sp();else document.addEventListener('DOMContentLoaded',sp);}catch(_){}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar);else arrancar();
// Al entrar con la cuenta (o cambiar de cuenta) en esta página, se trae todo.
window.addEventListener('storage',e=>{if(e.key==='bloques-acct-v1'&&acct()){META=metaCargar();SUC.primero=true;ahora(true);}});

// Para lo que un juego guarda solo al abrir (p. ej. reparte una partida nueva porque no había ninguna):
// queda como «de antes», así una partida que venías jugando en otro dispositivo le gana.
function auto(k){const n=parteDe(k);if(!n||ESPECIALES[n])return;const M=(META[n]=META[n]||{});M[k]={h:hash(ls.get(k)),t:1};metaSave();}
window.SYNCRO={ahora,auto,html,texto,estado:()=>({...E,sub:undefined}),onEstado(f){E.sub.add(f);},partes:PARTES,
  cuenta(){META=metaCargar();SUC.primero=true;ahora(true);},_dev:dev,_canon:canon};
})();


}catch(e){setTimeout(function(){throw e;});}
/* ── 06_recon.js ── */
try{

/* ───────── RECON: volver a la partida después de un corte (v63) ─────────
   Para todos los juegos en línea. Cuando alguien se corta (se le fue la señal, subió al micro, cerró la app sin
   querer), no se lo da por ido enseguida: hay RECON.GRACIA (60 s) para que vuelva. Mientras tanto la mesa muestra
   «X se cortó · esperándolo… 0:42»; si le toca jugar, juega la compu por él (TrucAR de a 4/6, UnoAR, PoblAR) o el
   juego espera (TrucAR de a 2, el duelo de BloqueAR). Si vuelve, recupera su lugar y su mano.
   Cómo vuelve: el que lleva la mesa le manda solo una invitación nueva por la planilla (con «re»: el id de la mesa,
   así no deja tarjeta en el chat) y el que se cortó la acepta solo, sin preguntar, porque reconoce la mesa
   (RECON.recordar la guarda en este dispositivo mientras dura la partida: así funciona también si reabre la app).
   API (window.RECON):
   · GRACIA                         ms de espera (60.000).
   · recordar(juego, info) / recuerdo(juego) / olvidar(juego)   la mesa en la que estás (info: {mesa, host, seat, …}).
     recuerdo() devuelve null si pasó más de GRACIA desde el último recordar() (la partida ya no te espera).
   · cartel(id, texto, hasta, onFin)   un renglón arriba con cuenta regresiva: «texto · 0:42». Al llegar a 0 llama onFin.
     quitar(id)                       lo saca.  ·  mmss(ms) → «0:42».
   · reinvitar({prefijo, para, oferta, onRespuesta, hasta, vivo})  (el que lleva la mesa) manda la invitación de
     vuelta y espera la respuesta; reintenta si no hay red. «oferta» es un objeto: se le agrega re. Devuelve
     {cancelar()}. onRespuesta(sdp, id, crudo) cuando el otro aceptó. «re» (opcional): el id de la mesa (si no, oferta.mesa). vivo() → false para dejar de esperar.
   · buscarVuelta({prefijo, mesa, de, hasta, onInv, vivo})  (el que se cortó) consulta el buzón cada 2,5 s hasta
     encontrar la invitación de vuelta de esa mesa y llama onInv(inv). Devuelve {cancelar()}.
   · esVuelta(inv, prefijo, mesa)   ¿es la invitación de vuelta de esa mesa?

   v67 · SEGUNDO PLANO: salir a contestar un WhatsApp y volver.
   · Al pasar a segundo plano (visibilitychange / pagehide / freeze) se manda por TODAS las conexiones abiertas un aviso
     chiquito («\u0001fondo:1»); al volver, «\u0001fondo:0». Los juegos no lo ven: se filtra antes de que llegue a su
     onmessage. Del otro lado, mientras alguien avisó que se fue un momento, RECON.GRACIA vale RECON.GRACIA_FONDO
     (5 minutos; o 3 veces la gracia de las pruebas) en vez de la normal, y el cartel dice «salió un momento de la app».
   · El que volvió: recuerdo() acepta hasta GRACIA_FONDO desde que la página se fue a segundo plano.
   · RECON.fondo() → {yo: ms desde que me fui (0 si estoy), otro: ms desde que el otro avisó (0 si nadie)}.
   v67 · RED: mejor conexión.
   · Toda RTCPeerConnection (de cualquier juego) suma servidores STUN públicos de respaldo (Google 1 y 2, Cloudflare),
     sin repetir los que ya trae el juego.
   · RED.gathered(pc, max=6000): espera los candidatos ICE, pero termina antes si ya hay salida directa (srflx) y relé
     (relay) y no llega nada nuevo en 400 ms, o a los 2,5 s si ya hay alguno de los dos. Sin internet de verdad (sólo
     candidatos locales) espera como antes, hasta «complete» o max. */
(function(){
'use strict';
if(window.RECON)return;
const LB_DEF='https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec';
const ls={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(_){}},
  json(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')??d;}catch(_){return d;}}};
const acct=()=>{const a=ls.json('bloques-acct-v1',null);return a&&a.usuario&&a.token?a:null;};
const lbUrl=()=>ls.get('bloques-lb-url-v1')||LB_DEF;
const GRACIA_BASE=Number(ls.get('recon-gracia'))||60000;   // (las pruebas la pueden achicar)
const GRACIA_FONDO=Number(ls.get('recon-gracia'))?GRACIA_BASE*3:300000;
/* ── Segundo plano (v67) ── */
const FONDO={yoDesde:0};
const MARCA='\u0001fondo:';
const CANALES=new Set(),FUERA=new Map();
const PING='\u0001ping:',PONG='\u0001pong:',RTT=new WeakMap();
setInterval(()=>{if(document.hidden)return;const t=String(Date.now());for(const ch of CANALES){try{if(ch.readyState==='open')ch.send(PING+t);}catch(_){}}},5000);
function rtt(ch){const v=ch&&RTT.get(ch);return v==null?Infinity:v;}
/* v77 · RELEVO: si el que lleva la mesa se va, la sigue otro (el «suplente»).
   · El que lleva la mesa elige el suplente: el jugador con mejor conexión (menor RTT medido con los ping de arriba) y,
     a igualdad, el primero. Le manda a él solo el estado completo de la partida (también en los juegos con cartas tapadas:
     así, si la mesa se cae, nadie pierde la mano) y a todos quién es el suplente. Lo hace cada juego (uno, truco, ludo, pool).
   · Si la mesa se cae y no vuelve en RELEVO_MS (o se fue a propósito: enseguida), el suplente pasa a llevarla: arma la mesa
     con ese estado, la compu ocupa los lugares de los que faltan y les manda a todos la invitación de vuelta de la misma mesa
     (los demás ya la están buscando y aceptan la del suplente igual que la del que llevaba la mesa).
   · El que llevaba la mesa, si vuelve, queda como uno más: busca la invitación del suplente. */
function elegirSuplente(lugares,excluir){let mejor=-1,r=Infinity;
  (lugares||[]).forEach((L,i)=>{if(i===excluir||!L||L.tipo!=='humano'||!L.ch||L.ch.readyState!=='open')return;const x=rtt(L.ch);if(mejor<0||x<r){mejor=i;r=x;}});return mejor;}
function relevoMs(){return Number(ls.get('recon-relevo'))||(fondoOtro()?45000:20000);}
function registrar(ch){
  if(!ch||CANALES.has(ch))return;CANALES.add(ch);
  // Primer oyente del canal: lo nuestro no le llega al juego.
  // Cada conexión lleva su propio «se fue un momento» (se borra con el «volví» o a los GRACIA_FONDO).
  ch.addEventListener('message',e=>{if(typeof e.data!=='string'||e.data.charCodeAt(0)!==1)return;
    if(e.data.startsWith(MARCA)){e.stopImmediatePropagation();if(e.data.endsWith('1'))FUERA.set(ch,Date.now());else FUERA.delete(ch);return;}
    // v77 · RTT: «ping» de un lado, «pong» del otro; cuánto tarda cada conexión (para elegir quién sigue la mesa si el que la lleva se va)
    if(e.data.startsWith(PING)){e.stopImmediatePropagation();try{if(ch.readyState==='open')ch.send(PONG+e.data.slice(PING.length));}catch(_){}return;}
    if(e.data.startsWith(PONG)){e.stopImmediatePropagation();const ms=Date.now()-Number(e.data.slice(PONG.length));if(ms>=0&&ms<60000){const v=RTT.get(ch);RTT.set(ch,v==null?ms:Math.round(v*.7+ms*.3));}return;}});
  ch.addEventListener('close',()=>CANALES.delete(ch));
}
function avisarFondo(si){for(const ch of CANALES){try{if(ch.readyState==='open')ch.send(MARCA+(si?'1':'0'));}catch(_){}}}
let ocultoT=0,cerrando=false;
function alOcultar(){if(!FONDO.yoDesde){FONDO.yoDesde=Date.now();ls.set('recon-fondo',String(FONDO.yoDesde));}avisarFondo(true);}
// Al ocultarse se espera un cuarto de segundo: si en ese rato la página se cierra de verdad, no es «un momento».
function alOcultarLuego(){clearTimeout(ocultoT);ocultoT=setTimeout(()=>{if(!cerrando&&document.hidden)alOcultar();},250);}
// Cerrar la app de verdad (no es «un momento»): se avisa que no, así la mesa espera lo de siempre.
function alCerrar(e){if(e&&e.persisted){alOcultar();return;}cerrando=true;clearTimeout(ocultoT);avisarFondo(false);}
function alVolver(){const ya=FONDO.yoDesde;FONDO.yoDesde=0;if(ya)avisarFondo(false);}
try{
  document.addEventListener('visibilitychange',()=>{document.hidden?alOcultarLuego():(clearTimeout(ocultoT),alVolver());});
  window.addEventListener('pagehide',alCerrar);document.addEventListener('freeze',alOcultar);document.addEventListener('resume',alVolver);
}catch(_){}
function ultimoFuera(){let t=0;for(const [ch,x] of FUERA){if(Date.now()-x>GRACIA_FONDO)FUERA.delete(ch);else if(x>t)t=x;}return t;}
const fondoOtro=()=>!!ultimoFuera();
const fondo=()=>{const t=ultimoFuera();return {yo:FONDO.yoDesde?Date.now()-FONDO.yoDesde:0,otro:t?Date.now()-t:0};};
/* ── RED (v67): STUN de respaldo y espera de candidatos más corta ── */
const STUN_EXTRA=['stun:stun1.l.google.com:19302','stun:stun2.l.google.com:19302','stun:stun.cloudflare.com:3478'];
function sumarIce(cfg){
  cfg=cfg&&typeof cfg==='object'?{...cfg}:{};const L=Array.isArray(cfg.iceServers)?cfg.iceServers.slice():[];
  const ya=new Set();for(const x of L)for(const u of [].concat(x&&x.urls||[]))ya.add(String(u));
  const nuevos=STUN_EXTRA.filter(u=>!ya.has(u));if(nuevos.length)L.push({urls:nuevos});cfg.iceServers=L;return cfg;
}
try{
  const PC=window.RTCPeerConnection;
  if(PC&&!PC.__bloques){
    const W=class extends PC{constructor(cfg,...r){super(sumarIce(cfg),...r);try{this.addEventListener('datachannel',e=>registrar(e.channel));}catch(_){}}};
    W.__bloques=true;
    const cdc=PC.prototype.createDataChannel;
    PC.prototype.createDataChannel=function(...a){const ch=cdc.apply(this,a);registrar(ch);return ch;};
    window.RTCPeerConnection=W;
  }
}catch(_){}
function gathered(pc,max=6000){
  return new Promise(res=>{
    if(!pc||pc.iceGatheringState==='complete')return res();
    const t0=Date.now();let ult=t0,n=-1,listo=false;
    const fin=()=>{if(listo)return;listo=true;clearInterval(iv);clearTimeout(to);res();};
    const to=setTimeout(fin,max);
    try{pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete')fin();});}catch(_){}
    const iv=setInterval(()=>{
      if(pc.iceGatheringState==='complete')return fin();
      const sdp=(pc.localDescription&&pc.localDescription.sdp)||'',c=(sdp.match(/a=candidate/g)||[]).length,ahora=Date.now();
      if(c!==n){n=c;ult=ahora;}
      const srflx=/ typ srflx/.test(sdp),relay=/ typ relay/.test(sdp),quieto=ahora-ult>=400,t=ahora-t0;
      if(srflx&&relay&&quieto&&t>=600)fin();
      else if((srflx||relay)&&quieto&&t>=2500)fin();
    },150);
  });
}
window.RED={gathered,sumarIce,STUN_EXTRA};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function call(p,ms=12000){
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),ms);
  try{const r=await fetch(lbUrl(),{method:'POST',body:JSON.stringify(p),headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',signal:ctl.signal,redirect:'follow'});
    const j=await r.json();if(!j||!j.ok)throw new Error(j&&j.error||'No se pudo conectar. Probá de nuevo en un rato.');return j;}
  finally{clearTimeout(to);}
}
/* ── La mesa en la que estás ── */
function recordar(juego,info){ls.set('recon-'+juego,JSON.stringify({...info,t:Date.now()}));}
// (v67) Si la página se fue a segundo plano después del último recordar(), la partida te espera más (GRACIA_FONDO).
// v77 · BUG «a los demás les aparece que puedo volver, pero yo no puedo»: la página que se abre de nuevo calculaba su espera
// con t + RECON.GRACIA, y en una página recién abierta GRACIA vale 60 s aunque la mesa te espere 5 min (saliste «un momento»).
// Ahora recuerdo() devuelve t corrido para que t + GRACIA sea justo hasta cuándo te espera la mesa (t0: el original; hasta).
function limite(o){const f=Number(ls.get('recon-fondo'))||0;return f&&f>=(o.t||0)-5000?Math.max(GRACIA_BASE,GRACIA_FONDO):GRACIA_BASE;}
function recuerdo(juego){const o=ls.json('recon-'+juego,null);if(!o)return null;const lim=limite(o),t0=o.t||0;
  if(Date.now()-t0>=lim||ls.get('recon-ab-'+juego+'-'+o.mesa))return null;const hasta=Math.max(t0+lim,Date.now()+15000);   // (al menos 15 s para buscar: la mesa cuenta su espera desde el corte, que pudo ser después)
  return {...o,t0,t:hasta-GRACIA_BASE,hasta};}
function olvidar(juego){ls.set('recon-'+juego,null);try{quitar('recon-aviso');}catch(_){}}
/* ── Cartel con cuenta regresiva ── */
const CART=new Map();
function mmss(ms){const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;}
function css(){if(document.getElementById('recon-css'))return;const s=document.createElement('style');s.id='recon-css';
  s.textContent=`.recon-bar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 64px);transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:min(92vw,420px)}
.recon-bar>div{pointer-events:auto;display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:rgba(20,26,34,.92);color:#f4f1e8;border:1px solid rgba(242,193,78,.55);box-shadow:0 6px 20px rgba(0,0,0,.35);font:600 13.5px/1.3 system-ui,-apple-system,sans-serif;max-width:100%}
.recon-bar>div i{font-style:normal}.recon-bar>div b{font-variant-numeric:tabular-nums;color:#f2c14e;margin-left:auto}
.recon-bar .recon-sp{width:12px;height:12px;border-radius:50%;border:2px solid #f2c14e;border-right-color:transparent;animation:recon-g 1s linear infinite;flex:none}
.recon-bar>div.recon-aviso{border-radius:16px;flex-wrap:wrap}.recon-bar>div.recon-aviso .recon-t{flex:1 1 150px}
@keyframes recon-g{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.recon-bar .recon-sp{animation:none}}`;
  (document.head||document.documentElement).appendChild(s);}
function barra(){let b=document.querySelector('.recon-bar');if(!b){css();b=document.createElement('div');b.className='recon-bar';b.setAttribute('role','status');b.setAttribute('aria-live','polite');document.body.appendChild(b);}return b;}
function cartel(id,texto,hasta,onFin){quitar(id);
  if(fondoOtro()&&/se cort|desconect/i.test(String(texto)))texto=String(texto).replace(/se cortó|se desconectó/i,'salió un momento de la app');const el=document.createElement('div');el.dataset.recon=id;
  el.innerHTML='<span class="recon-sp" aria-hidden="true"></span><span class="recon-t"></span><b></b>';el.querySelector('.recon-t').textContent=texto;barra().appendChild(el);
  if(/^Volviendo a la partida/i.test(String(texto)))setTimeout(()=>{try{if(CART.get(id)&&CART.get(id).el===el)abandonarDesdeCartel(id,el);}catch(_){}},0);
  const pinta=()=>{const r=hasta-Date.now();el.querySelector('b').textContent=mmss(r);if(r<=0){quitar(id);try{onFin&&onFin();}catch(e){console.warn(e);}}};
  pinta();const iv=setInterval(pinta,500);CART.set(id,{el,iv,texto:String(texto),onFin});return el;}
function quitar(id){const c=CART.get(id);if(!c)return;clearInterval(c.iv);c.el.remove();CART.delete(id);}
/* ── El que lleva la mesa: manda la invitación de vuelta y espera ── */
function reinvitar(o){
  let vivo=true,id='';const fin=()=>!vivo||Date.now()>o.hasta||(o.vivo&&!o.vivo());
  (async()=>{
    const a=acct();if(!a)return;
    while(!fin()&&!id){try{const j=await call({accion:'invitar',usuario:a.usuario,token:a.token,para:o.para,oferta:o.prefijo+JSON.stringify({...o.oferta,re:String(o.re||o.oferta.mesa||'')})});id=j.id;}catch(_){await sleep(2500);}}
    const t0=Date.now();   // v76: mientras se reconecta, cada 0,7 s (los primeros 90 s)
    while(!fin()){await sleep(window.LATIDO?LATIDO.espera(t0):2000);if(fin())break;
      let r;try{r=await call({accion:'buzon',usuario:a.usuario,token:a.token,id});}catch(_){continue;}
      if(r.estado==='aceptada'&&r.respuesta){vivo=false;let sdp='';try{sdp=JSON.parse(r.respuesta).sdp||'';}catch(_){}o.onRespuesta(sdp,id,r.respuesta);return;}   // (raw: para respuestas que no son JSON, como las de BloqueAR)
      if(r.estado==='rechazada'){vivo=false;dejoLaMesa(o.para);return;}   // v77: abandonó («Abandonar»): no se lo espera más
      if(r.estado==='cancelada'||r.estado==='vencida')break;}
    if(id){try{await call({accion:'cancelar',usuario:a.usuario,token:a.token,id});}catch(_){}}
  })();
  return {cancelar(){vivo=false;},get id(){return id;}};
}
/* v77 · El que se cortó apretó «Abandonar»: se terminan ya los carteles «X se cortó · esperándolo…» de esa persona
   (su onFin es lo mismo que pasa cuando se acaba la espera: la compu ocupa su lugar o la partida termina) y se avisa. */
function dejoLaMesa(nom){const n=String(nom||'').toLowerCase();if(!n)return;let hubo=false;
  for(const [id,c] of [...CART]){if(String(c.texto||'').toLowerCase().includes(n)&&/cort|momento|esperándol|desconect/i.test(c.texto)){hubo=true;quitar(id);try{c.onFin&&c.onFin();}catch(e){console.warn(e);}}}
  aviso(`${nom} abandonó la partida.`);return hubo;}
function aviso(txt){try{if(typeof window.toast==='function'){window.toast(txt);return;}}catch(_){}
  try{css();const el=document.createElement('div');el.textContent=txt;el.style.cssText='opacity:1;transition:opacity .4s';barra().appendChild(el);setTimeout(()=>{el.style.opacity='0';setTimeout(()=>el.remove(),450);},3800);}catch(_){}}
/* ── El que se cortó: busca la invitación de vuelta ── */
function esVuelta(inv,prefijo,mesa){const of=String(inv&&inv.oferta||'');if(!of.startsWith(prefijo))return false;
  try{const o=JSON.parse(of.slice(prefijo.length));return !!o.re&&String(o.re)===String(mesa);}catch(_){return false;}}
function buscarVuelta(o){
  let vivo=true;const fin=()=>!vivo||Date.now()>o.hasta||(o.vivo&&!o.vivo());
  (async()=>{const a=acct();if(!a)return;
    while(!fin()){
      try{const j=await call({accion:'buzon',usuario:a.usuario,token:a.token});const inv=j.invitacion;
        if(inv&&esVuelta(inv,o.prefijo,o.mesa)&&(!o.de||String(inv.de).toLowerCase()===String(o.de).toLowerCase())){vivo=false;o.onInv(inv);return;}}catch(_){}
      await sleep(2500);}
  })();
  return {cancelar(){vivo=false;}};
}
/* ── v77 · «Tenés una partida en curso: Volver / Abandonar» en TODAS las páginas ──
   Antes, volver sólo pasaba si abrías la página de ese juego; si reabrías la app en el inicio (o en otro juego) no había forma
   de volver aunque la mesa te estuviera esperando. Ahora cualquier página muestra el renglón con la cuenta regresiva:
   · Volver → abre el juego, que acepta solo la invitación de vuelta (como siempre).
   · Abandonar → avisa a la planilla (accion «abandonar»): la invitación de vuelta (la que está y las que vengan) se rechaza
     sola, la mesa deja de esperarte enseguida y la compu ocupa tu lugar. En la página del juego, el cartel «Volviendo a la
     partida…» también trae «Abandonar». */
const JUEGOS={uno:['uno.html','UnoAR'],truco:['truco.html','TrucAR'],'truco-eq':['truco.html','TrucAR'],ludo:['ludo.html','LudoAR'],pool:['pool.html','PoolAR'],poblar:['poblar.html','PoblAR'],'invasores-co':['invasores.html','InvasorAR'],'invasores-du':['invasores.html','InvasorAR']};   // v85: también el Versus (cada uno su campo: al volver, el tuyo sigue como estaba)   // (InvasorAR: sólo De a dos y En contra — v82; el duelo Versus no: cada uno juega su campo en su aparato)
const pagina=()=>{try{return (location.pathname.split('/').pop()||'index.html').toLowerCase();}catch(_){return '';}};
function enCurso(){const out=[];for(const j of Object.keys(JUEGOS)){const rc=recuerdo(j);if(rc&&rc.rol!=='host'&&rc.mesa&&rc.host)out.push([j,rc]);}return out;}
async function abandonar(juego){const o=ls.json('recon-'+juego,null);olvidar(juego);if(!o||!o.mesa)return false;
  ls.set('recon-ab-'+juego+'-'+o.mesa,'1');const a=acct();if(!a||!o.host)return false;
  for(let i=0;i<4;i++){try{await call({accion:'abandonar',usuario:a.usuario,token:a.token,mesa:String(o.mesa),de:String(o.host)});return true;}catch(_){await sleep(1500);}}
  return false;}
function boton(txt,fn,fuerte){const b=document.createElement('button');b.type='button';b.textContent=txt;
  b.style.cssText='font:700 12.5px/1 system-ui,sans-serif;border-radius:999px;padding:6px 11px;cursor:pointer;border:1px solid rgba(242,193,78,.7);'+(fuerte?'background:#f2c14e;color:#1a1f27':'background:transparent;color:#f4f1e8');
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn();});return b;}
let AV_T=0;
function avisoEnCurso(){
  if(CART.has('recon-aviso'))return;const L=enCurso();if(!L.length)return;
  const pag=pagina(),[j,rc]=L[0],[url,nom]=JUEGOS[j];
  if(pag===url)return;   // en la página del juego se encarga el juego (y su cartel trae «Abandonar»)
  if(Date.now()-rc.t0<8000){clearTimeout(AV_T);AV_T=setTimeout(arrancarAviso,8200-(Date.now()-rc.t0));return;}   // ¿todavía estás jugando (en otra pestaña)? se mira de nuevo en un rato
  const el=cartel('recon-aviso',`Tenés una partida de ${nom} en curso con ${rc.host}`,rc.hasta,()=>{});
  el.classList.add('recon-aviso');el.querySelector('.recon-sp').remove();
  el.insertBefore(boton('Volver',()=>{location.href=url;},true),el.querySelector('b'));
  el.insertBefore(boton('Abandonar',()=>{quitar('recon-aviso');abandonar(j).then(()=>aviso(`Abandonaste la partida de ${nom}.`));}),el.querySelector('b'));
}
// En la página del juego: «Volviendo a la partida de X…» + «Abandonar» (recarga la página sin esa mesa).
function abandonarDesdeCartel(id,el){
  const pag=pagina(),j=Object.keys(JUEGOS).find(k=>JUEGOS[k][0]===pag&&ls.get('recon-'+k));if(!j)return;
  el.insertBefore(boton('Abandonar',()=>{const c=CART.get(id);if(c)c.onFin=null;quitar(id);abandonar(j).finally(()=>{try{location.replace(location.pathname);}catch(_){location.reload();}});}),el.querySelector('b'));
}
function arrancarAviso(){try{avisoEnCurso();}catch(e){console.warn(e);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(arrancarAviso,1200));else setTimeout(arrancarAviso,1200);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(arrancarAviso,1500);});
window.RECON={get GRACIA(){return fondoOtro()?Math.max(GRACIA_BASE,GRACIA_FONDO):GRACIA_BASE;},GRACIA_BASE,GRACIA_FONDO,fondo,recordar,recuerdo,olvidar,cartel,quitar,mmss,reinvitar,buscarVuelta,esVuelta,abandonar,enCurso,dejoLaMesa,avisoEnCurso,JUEGOS,rtt,elegirSuplente,relevoMs};
})();


}catch(e){setTimeout(function(){throw e;});}
/* ── 07_gestos.js ── */
try{

/* ───────── Gestos y animaciones de salida para paneles (v67) ─────────
   Va en todas las páginas (lo inyectan build.sh y package.sh, como rangos.js). Dos cosas:

   · GESTOS.salida(el, op)  Anima la salida de un panel que se va a cerrar. Llamala JUSTO ANTES de ocultarlo
       (el.hidden=true): copia el panel tal como se ve, lo pone en el mismo lugar y lo hace salir (desliza y se
       desvanece) mientras el original ya está oculto. Así la lógica y las pruebas no esperan a ninguna animación.
       op = {panel:'selector del panel adentro del fondo' (opcional), dir:'derecha'|'abajo'|'nada', ms:180,
             keepId:true si el estilo del panel depende de su id (la copia lo conserva unos 180 ms)}

   · GESTOS.deslizar(panel, op)  Deslizar para cerrar: hacia la derecha un panel lateral o hacia abajo una hoja.
       op = {dir:'derecha'|'abajo', cerrar:()=>{…}, fondo:elementoQueSeOscurece (opcional), umbral:70}
       Sólo se activa si el gesto empieza adentro del panel, va claramente en esa dirección y no empieza en un campo
       de texto, un control deslizante, algo con desplazamiento horizontal o algo marcado con class="no-gesto".
       Nunca toca los controles de un juego: se engancha sólo al panel que le pasás.

   Respeta «reducir movimiento» del sistema (sin animaciones, pero el gesto anda igual). Todo con transform y
   opacity; will-change sólo mientras dura. */
(function(){
'use strict';
const quieto=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches||localStorage.getItem('bloques-efectos')==='0';}catch(_){return false;}};   // v85: también con «Animaciones» apagadas
const visible=el=>el&&!el.hidden&&el.isConnected&&getComputedStyle(el).display!=='none';
function salida(el,op={}){
  try{
    if(quieto()||!visible(el)||!el.animate)return;
    const ms=op.ms||180,dir=op.dir||'derecha';
    const c=el.cloneNode(true);
    if(!op.keepId)c.removeAttribute('id');c.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
    c.setAttribute('aria-hidden','true');c.inert=true;c.classList.add('gx-salida');c.style.pointerEvents='none';
    // Se copia lo que da estilo por id (p. ej. #menu.sheet): posición y tamaño fijos.
    if(el.id&&!op.keepId){const r=el.getBoundingClientRect(),cs=getComputedStyle(el);
      if(cs.position==='fixed'||cs.position==='absolute')Object.assign(c.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',right:'auto',bottom:'auto',margin:'0',
        zIndex:cs.zIndex,background:cs.backgroundColor,borderLeft:cs.borderLeft,borderRadius:cs.borderRadius,boxShadow:cs.boxShadow,padding:cs.padding,boxSizing:'border-box',overflow:'hidden'});}
    c.scrollTop=el.scrollTop;
    el.after(c);
    const p=op.panel?c.querySelector(op.panel):c,pOrig=op.panel?el.querySelector(op.panel):el;
    if(p&&pOrig)p.scrollTop=pOrig.scrollTop;
    const desde=(p&&p.style.transform)||'none';
    const hacia=dir==='abajo'?'translateY(60px)':dir==='nada'?'scale(.97)':'translateX(60px)';
    const anims=[];
    if(p)anims.push(p.animate([{transform:desde,opacity:1},{transform:hacia,opacity:0}],{duration:ms,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'}));
    if(op.panel)anims.push(c.animate([{opacity:1},{opacity:0}],{duration:ms,easing:'linear',fill:'forwards'}));
    let listo=false;const fin=()=>{if(listo)return;listo=true;c.remove();};
    (anims[0]?anims[0].finished:Promise.resolve()).then(fin,fin);setTimeout(fin,ms+120);
  }catch(_){}
}
const NO='input,textarea,select,[contenteditable],.no-gesto,[type=range]';
function scrollHoriz(t,panel){for(let n=t;n&&n!==panel;n=n.parentElement){const cs=getComputedStyle(n);if(/auto|scroll/.test(cs.overflowX)&&n.scrollWidth>n.clientWidth+2)return true;}return false;}
function deslizar(panel,op={}){
  if(!panel||panel.dataset.gxDesliza)return;panel.dataset.gxDesliza='1';
  const dir=op.dir||'derecha',umbral=op.umbral||70;
  // v91: se recalcula cuando cambia el contenido. Antes se decidía una sola vez al engancharlo: una hoja que nacía vacía
  // (el Inicio arma la hoja y después la llena) quedaba en «none» para siempre y su lista larga no se podía desplazar.
  const ta=()=>{panel.style.touchAction=dir==='derecha'?'pan-y':(panel.scrollHeight>panel.clientHeight+4?'pan-y':'none');};ta();
  try{new MutationObserver(ta).observe(panel,{childList:true,subtree:true});}catch(_){}
  try{new ResizeObserver(ta).observe(panel);}catch(_){}
  let G=null;
  panel.addEventListener('pointerdown',e=>{
    if(e.button>0||(e.pointerType==='mouse'&&!op.mouse))return;
    const t=e.target;if(t.closest&&t.closest(NO))return;if(dir==='derecha'&&scrollHoriz(t,panel))return;
    if(dir==='abajo'&&panel.scrollTop>2)return;
    G={x:e.clientX,y:e.clientY,t:performance.now(),on:false,id:e.pointerId,d:0};
  });
  panel.addEventListener('pointermove',e=>{
    if(!G||e.pointerId!==G.id)return;const dx=e.clientX-G.x,dy=e.clientY-G.y;
    if(!G.on){
      const ok=dir==='derecha'?(dx>12&&Math.abs(dx)>Math.abs(dy)*1.4):(dy>12&&Math.abs(dy)>Math.abs(dx)*1.4);
      if(!ok){if(Math.abs(dx)>14||Math.abs(dy)>14)G=null;return;}
      G.on=true;panel.style.transition='none';panel.style.willChange='transform';try{panel.setPointerCapture(G.id);}catch(_){}
      panel.classList.add('gx-arrastrando');
    }
    const d=Math.max(0,dir==='derecha'?dx:dy);G.d=d;
    panel.style.transform=dir==='derecha'?`translateX(${d}px)`:`translateY(${d}px)`;
    if(op.fondo)op.fondo.style.opacity=String(Math.max(.35,1-d/(dir==='derecha'?panel.offsetWidth:panel.offsetHeight)));
  });
  const soltar=e=>{
    if(!G||e.pointerId!==G.id)return;const g=G;G=null;if(!g.on)return;
    panel.classList.remove('gx-arrastrando');
    const v=g.d/Math.max(1,performance.now()-g.t),cierra=g.d>umbral||v>.6;
    if(cierra)try{op.cerrar&&op.cerrar();}catch(_){}
    // Que el toque que termina el gesto no haga clic en lo que quedó abajo del dedo (después de cerrar, para no
    // tragarse un clic que haga el propio «cerrar»).
    const tragar=ev=>{if(!ev.isTrusted)return;ev.stopPropagation();ev.preventDefault();};panel.addEventListener('click',tragar,{capture:true,once:true});setTimeout(()=>panel.removeEventListener('click',tragar,{capture:true}),350);
    if(cierra){
      panel.style.transform='';panel.style.transition='';panel.style.willChange='';if(op.fondo)op.fondo.style.opacity='';return;}
    if(quieto()||!panel.animate){panel.style.transform='';}
    else{const a=panel.animate([{transform:panel.style.transform},{transform:'none'}],{duration:160,easing:'ease-out'});panel.style.transform='';a.finished.catch(()=>{});}
    panel.style.transition='';panel.style.willChange='';if(op.fondo)op.fondo.style.opacity='';
  };
  panel.addEventListener('pointerup',soltar);panel.addEventListener('pointercancel',soltar);
}
window.GESTOS={salida,deslizar};
})();


}catch(e){setTimeout(function(){throw e;});}
/* ── 08_rangos.js ── */
try{

/* ───────── Rangos y niveles de todos los juegos ─────────
   · Nivel de cada juego: sale de la experiencia (XP) que ganás jugando ese juego.
   · Nivel general: la suma de la XP de todos los juegos.
   · Rango de cada juego (Hierro → Maestro): sólo se mueve en partidas «ranked». Ganar suma puntos de
     rango (PR) y perder resta, como en los juegos competitivos. En «amistoso» no se gana ni se pierde.
   · Rango general: el promedio de tus 3 mejores juegos. Si tenés rango en uno solo, cuenta como si los
     otros estuvieran en cero: para ser Diamante general hay que ser bueno en varios juegos. */
(function(){
'use strict';
const TIERS=[
  {id:'hierro',n:'Hierro',c:'#9aa3ad',e:'⚙️'},{id:'bronce',n:'Bronce',c:'#c98b5a',e:'🥉'},{id:'plata',n:'Plata',c:'#cfd8e3',e:'🥈'},
  {id:'oro',n:'Oro',c:'#f2c14e',e:'🥇'},{id:'platino',n:'Platino',c:'#6fe0d0',e:'💠'},{id:'diamante',n:'Diamante',c:'#8ab8ff',e:'💎'},{id:'maestro',n:'Maestro',c:'#d9a6ff',e:'👑'}];
const GAMES={bloquear:'BloqueAR',poblar:'PoblAR',estancia:'EstanciAR',truco:'TrucAR',uno:'UnoAR',ajedrez:'AjedrezAR',ludo:'LudAR',pool:'PoolAR',invasores:'InvasorAR',marcar:'MarcAR',fortinar:'FortinAR'};   // v88: FortinAR con XP, nivel y tabla como los demás
// Solitarios (v62): no tienen rango (no son competitivos), pero su XP suma al nivel general.
const SOLOS={sudoku:'SudokAR',solitario:'SolitARio',buscaminas:'BuscaminAR',laberinto:'LaberintAR'};   // v73: LaberintAR (arcade para uno solo, sin rango)
const DIV=100,PER=3,MAX=(TIERS.length-1)*DIV*PER; // Maestro arranca en 1800 PR y no tiene techo
const RKEY='bloques-rangos-v1',XKEY='bloques-xpjuegos-v1',PKEY='bloques-progress-v1',DONE='bloques-rangos-hechas-v1';
const ls={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(_){}},json(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')||d;}catch(_){return d;}}};
const ROMAN=['III','II','I'];
function info(v){
  v=Math.max(0,Math.round(v||0));
  if(v>=MAX){const t=TIERS[TIERS.length-1];return {v,t,tier:TIERS.length-1,name:t.n,div:'',pr:v-MAX,label:`${t.n}`,short:t.n,next:null,pct:1};}
  const tier=Math.floor(v/(DIV*PER)),d=Math.floor((v%(DIV*PER))/DIV),t=TIERS[tier];
  return {v,t,tier,name:t.n,div:ROMAN[d],pr:v%DIV,label:`${t.n} ${ROMAN[d]}`,short:`${t.n} ${ROMAN[d]}`,next:DIV-v%DIV,pct:(v%DIV)/DIV};
}
function all(){const o=ls.json(RKEY,{});o.j=o.j||{};return o;}
function get(g){const o=all().j[g]||{};return {v:o.v||0,w:o.w||0,l:o.l||0,n:o.n||0,hist:o.hist||[]};}
function save(o){o.at=Date.now();ls.set(RKEY,JSON.stringify(o));}
function isRanked(g){return ls.get('bloques-ranked-'+g)!=='0';}
function setRanked(g,on){ls.set('bloques-ranked-'+g,on?'1':'0');}
// Cuánto da o saca cada resultado. «kind»: compu-facil, compu-normal, compu-dificil, amigo, solo.
const TABLE={'compu-facil':[10,-16],'compu-normal':[18,-14],'compu-dificil':[25,-10],amigo:[25,-15],solo:[20,-15],malon:[16,-10]};
function apply(g,res){
  // res: {key (para no contar dos veces), win, kind, extra}
  if(!isRanked(g)||!res||!TABLE[res.kind])return null;
  const done=ls.json(DONE,[]);if(res.key&&done.includes(g+':'+res.key))return null;
  const o=all(),r=o.j[g]||{v:0,w:0,l:0,n:0,hist:[]},before=info(r.v);
  const [up,down]=TABLE[res.kind];
  let d=res.win?up+(res.extra||0):down;
  if(!res.win&&before.tier===0&&r.v<DIV)d=Math.round(d/2);        // en Hierro III se pierde la mitad
  if(res.win&&r.n<5)d=Math.round(d*1.5);                            // las primeras partidas ubican más rápido
  const nv=Math.max(0,r.v+d);
  r.v=nv;r.n=(r.n||0)+1;if(res.win)r.w=(r.w||0)+1;else r.l=(r.l||0)+1;
  r.hist=(r.hist||[]).concat([{t:Date.now(),d:nv-before.v,k:res.kind}]).slice(-30);
  o.j[g]=r;save(o);
  if(res.key){done.push(g+':'+res.key);ls.set(DONE,JSON.stringify(done.slice(-80)));}
  const after=info(nv);
  return {delta:nv-before.v,before,after,up:after.tier>before.tier||(after.tier===before.tier&&after.div!==before.div&&nv>before.v),down:nv<before.v&&(after.tier<before.tier||after.div!==before.div)};
}
// Meta de líneas en Maratón por el rango según tu rango (Hierro 10 … Maestro 100).
function soloTarget(g){const t=info(get(g).v).tier;return [10,20,30,45,60,80,100][t];}
// XP por juego. La de BloqueAR vive en su progreso; la de los demás, acá.
function xp(g){if(g==='bloquear'){const p=ls.json(PKEY,{});return p.xp||0;}return (ls.json(XKEY,{})[g])||0;}
const XP_MAX=100;
function addXp(g,n){if(g==='bloquear')return;n=Math.min(XP_MAX,Math.max(0,Math.round(Number(n)||0)));const o=ls.json(XKEY,{});o[g]=(o[g]||0)+n;o.at=Date.now();ls.set(XKEY,JSON.stringify(o));}   // v88: hasta 100 de XP por partida
// Premios para EstanciAR: jugar los otros juegos deja trigo y pesos para la estancia.
// ranked: sólo las partidas por el rango (las que mueven el rango) dan leguas para La Gran Pampa (pedido del usuario, v56).
// v70: «info» (opcional) dice cómo fue la partida, para que las leguas dependan del rival y del resultado, para los
// contadores del perfil y para las tablas de cada juego:
//   info = {j: 'truco' (id del juego), res: 'g' ganó | 'e' empate | 'p' perdió, rival: 'p' personas | 'c' compu | 's' solo,
//           dif: 'facil'|'normal'|'dificil'|'maestro', esf: true si la partida tuvo «esfuerzo» (cada juego dice cuánto
//           es: perder en 20 segundos no cuenta), key (para no anotarla dos veces), x: {…datos para las tablas}}
const NOM_ID={BloqueAR:'bloquear',PoblAR:'poblar',TrucAR:'truco',UnoAR:'uno',AjedrezAR:'ajedrez',PoolAR:'pool',LudAR:'ludo',SudokAR:'sudoku',SolitARio:'solitario',BuscaminAR:'buscaminas',LaberintAR:'laberinto',InvasorAR:'invasores',MarcAR:'marcar',FortinAR:'fortinar'};
const ACT_DE={bloquear:'b',poblar:'p',truco:'t',uno:'u',ajedrez:'a',pool:'l',ludo:'k',invasores:'v'};
function premio(de,xp,ranked,info,extra){
  const n=Math.max(0,Math.round(xp||0));
  if(info&&window.ORO)info=ORO.norm(info,de);   // v70: acepta {rival:'compu'|'personas', res:'gana'|…}; los solitarios van como «solo»
  try{dispatchEvent(new CustomEvent('blq-premio',{detail:{de,xp:n,info:info||null}}));}catch(_){}   // v114: el torneo cuenta la experiencia de cada partida
  // (otra forma de decir lo mismo: {ok} = {esf}, {extra} = {x}; si no dicen el esfuerzo, se calcula con cuenta())
  if(info){info={...info};if(info.esf===undefined&&info.ok!==undefined)info.esf=!!info.ok;if(!info.x&&info.extra&&typeof info.extra==='object')info.x=info.extra;
    if(info.esf===undefined)info.esf=cuenta(info.j||NOM_ID[de],info).ok;}
  const j=(info&&info.j)||NOM_ID[de];
  if(info&&j&&info.rival!=='s')try{contar(j,info);}catch(_){}          // (el Maratón por el rango sólo da leguas: no es una partida contra nadie)
  if(info&&j&&info.rival!=='s')try{ganchoAnotar(j,info);}catch(_){}     // v81: rachas y «hoy» para el cartel final
  if(info&&j&&ranked&&info.rival!=='s')try{anotarPartida(j,info);}catch(_){}
  // v88: FortinAR no anotaba XP (no tenía nivel, títulos ni cofres): si el juego no lo hace, lo anota acá
  if(j==='fortinar'&&n>0&&!(info&&info.xpHecho))try{addXp('fortinar',n);}catch(_){}
  if(!n)return null;
  // v70 (dos monedas): lo que dan los juegos es ORO (ORO.premio, con su tabla y su tope del día). Para la estancia queda «un
  // poquito» de pesos: un décimo de la XP (mínimo 2), hasta 30 por partida y hasta 150 por día. Iguales a ECO.premio de EstanciAR.
  // v88: el tope de 150 por día es POR CUENTA (ORO.pesosHoy suma todos tus dispositivos)
  const d=new Date(Date.now()),dia=`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`,PD=ls.json('estancia-premios-dia',{}),ya0=PD.d===dia?PD.n||0:0;
  let ya=ya0;try{if(window.ORO&&ORO.pesosHoy)ya=Math.max(ya0,ORO.pesosHoy());}catch(_){}
  const mx111=(()=>{try{return window.BLQ_ECO?BLQ_ECO.mult('pesos'):1;}catch(_){return 1;}})(),pd111=(()=>{try{return window.BLQ_ECO?BLQ_ECO.n('pesosDia'):150;}catch(_){return 150;}})()*mx111;   // v111
  const pesos=Math.max(0,Math.min(30*mx111,Math.max(2,Math.round(n*.1))*mx111,pd111-ya));
  const p={de,trigo:0,pesos,t:Date.now()};
  if(pesos){ls.set('estancia-premios-dia',JSON.stringify({d:dia,n:ya0+pesos}));try{window.ORO&&ORO.pesosSumar&&ORO.pesosSumar(pesos);}catch(_){}const L=ls.json('estancia-premios',[]);L.push(p);ls.set('estancia-premios',JSON.stringify(L.slice(-40)));}
  let oro=0;try{if(window.ORO)oro=ORO.premio(de,info,extra);}catch(_){}
  let leguas=0,nota='';
  if(ranked){const q=ACT_DE[j]||(de==='PoblAR'?'p':de==='TrucAR'?'t':de==='UnoAR'?'u':de==='AjedrezAR'?'a':'b');
    const quiere=info?leguasDe(info):1;leguas=pampaAct(q,quiere,!!info&&info.rival==='c');
    const a=ls.json('bloques-acct-v1',null);
    if(a&&a.usuario&&info&&!leguas)nota=!info.esf?'Partida muy corta: no da leguas':quiere?'Ya juntaste el tope de leguas de hoy en este juego':info.res==='p'&&info.rival==='c'?'Perder contra la compu no da leguas':info.res==='e'&&info.rival==='c'?'Empatarle a la compu da leguas sólo en Difícil':'';
    else if(a&&a.usuario&&leguas<quiere)nota='Llegaste al tope de leguas de hoy';}
  return {...p,oro,ranked:!!ranked,leguas,nota};
}
/* ── Leguas de La Gran Pampa (v70) ──
   Cuánto da una partida por el rango, según contra quién y cómo terminó. Sin «esfuerzo» (perder en 20 segundos, abandonar
   enseguida) no da nada. Contra personas da más que contra la compu.
                     compu Normal   compu Difícil   personas
     Ganar                1               2             3
     Empate (ajedrez)     0               1             2
     Perder peleando      0               0             1
   Solo (Maratón por el rango de BloqueAR): 1 si llegás a la meta. En Fácil y en las amistosas: nada.
   Topes por día: cada juego hasta 4 leguas (y de esas, hasta 2 contra la compu); EstanciAR 1 por cosecha (hasta 4);
   Sudoku del día 1; Partida del día de SolitARio 1; los 3 retos de la semana de un juego, 1 (una vez por semana cada juego).
   Entre todo, hasta 12 por día (más las 3 de entrar al mapa). La planilla pone los mismos topes. */
const LEG_TABLA={c:{g:1,e:0,p:0},cd:{g:2,e:1,p:0},p:{g:3,e:2,p:1},s:{g:1,e:0,p:0}};
/* ── ¿La partida cuenta? (v70) ── Una sola regla para las leguas, el oro y todo lo que premie una partida.
   RANGOS.cuenta(juego, {rival: 'p' personas | 'c' compu | 's' solo, res: 'g'|'e'|'p', dif, dur (ms), jugadas (las tuyas),
     tantos: [tuyos, de ellos], meta, pts, manos, n (jugadores), salieron (cartas en el pozo)})
   → {ok: tuvo esfuerzo (perder en 20 segundos o abandonar enseguida no cuenta), mult: cuánto vale frente a una partida
      normal contra la compu (personas 2, compu Difícil 1.5, Normal 1, Fácil 0.5, solo 1; 0 si no cuenta)}.
   Si falta el dato que mira un juego, se da por bueno. */
const ESF={
  ajedrez:d=>d.jugadas==null||(d.res==='g'?d.jugadas>=6:d.jugadas>=15),
  truco:d=>{const t=d.tantos,m=d.meta||15;return !t||(d.res==='g'?t[0]+t[1]>=m/2:t[0]>=m/3);},
  uno:d=>d.res==='g'||(d.manos||1)>=2||d.salieron==null||d.salieron>=4*(d.n||2),
  poblar:d=>d.res==='g'||d.pts==null||!d.meta||d.pts>=Math.ceil(d.meta/2),
  bloquear:d=>d.rival==='s'?d.res==='g':d.dur==null||d.dur>=45000};
function cuenta(j,d){d=d||{};const f=ESF[j],ok=!!(f?f(d):d.dur==null||d.dur>=(d.res==='g'?30000:90000));
  const mult=!ok?0:d.rival==='p'?2:d.rival==='s'?1:d.dif==='facil'?.5:(d.dif==='dificil'||d.dif==='maestro')?1.5:1;
  return {ok,mult};}
// El pedacito del cartel final: « · 🚩 +2 leguas en La Gran Pampa» o por qué no dio.
function leguasTxt(pr){if(!pr)return '';return pr.leguas?` · 🚩 +${pr.leguas} ${pr.leguas===1?'legua':'leguas'} en La Gran Pampa`:pr.nota?` · 🚩 ${pr.nota}`:'';}
function leguasDe(i){
  if(!i||!i.esf)return 0;
  const k=i.rival==='p'?'p':i.rival==='s'?'s':i.dif==='facil'?null:(i.dif==='dificil'||i.dif==='maestro')?'cd':'c';
  return k?(LEG_TABLA[k][i.res]||0):0;
}
// La Gran Pampa: lo que jugás cada día da leguas para el mapa (las cobra el mapa al abrirse; la planilla pone los topes).
// «pampa-act» guarda, por día, cuántas leguas juntaste en cada cosa (b BloqueAR, p PoblAR, t TrucAR, u UnoAR, a AjedrezAR,
// l PoolAR, k LudAR, e EstanciAR, s Sudoku del día, o SolitARio del día, m BuscaminAR del día, r retos de la semana).
const PAMPA_ACT={b:{tope:4,v:1},p:{tope:4,v:1},t:{tope:4,v:1},u:{tope:4,v:1},a:{tope:4,v:1},l:{tope:4,v:1},k:{tope:4,v:1},
  e:{tope:4,v:1},s:{tope:1,v:1},o:{tope:1,v:1},m:{tope:1,v:1},r:{tope:3,v:1},
  f:{tope:1,v:1},h:{tope:1,v:1},
  v:{tope:1,v:1},w:{tope:1,v:1}};   // v73 InvasorAR: v el primer intento que vale del día (o un duelo), w el desafío del día   // v73 LaberintAR: f el primer intento que vale del día, h el desafío del día
const PAMPA_COMPU=2,PAMPA_DIA=12;
function pampaAct(q,n=1,compu=false){
  const A=PAMPA_ACT[q];n=Math.max(0,Math.floor(n||0));if(!A||!n)return 0;
  const a=ls.json('bloques-acct-v1',null);if(!a||!a.usuario)return 0;
  // día en hora argentina, como la planilla
  const dia=new Date(Date.now()-3*3600e3).toISOString().slice(0,10),X=ls.json('pampa-act',{}),o=X.d===dia?X:{d:dia};
  const tot=Object.keys(PAMPA_ACT).reduce((s,k)=>s+Math.min(PAMPA_ACT[k].tope,o[k]|0),0);
  let g=Math.min(n,A.tope-(o[q]|0),PAMPA_DIA-tot);
  // de la compu, hasta 2 por juego y por día (se cuenta en cada dispositivo)
  if(compu&&g>0){const C=ls.json('pampa-act-c',{}),c=C.d===dia?C:{d:dia};g=Math.min(g,PAMPA_COMPU-(c[q]|0));if(g>0){c[q]=(c[q]|0)+g;ls.set('pampa-act-c',JSON.stringify(c));}}
  if(g<=0)return 0;
  o[q]=(o[q]|0)+g;ls.set('pampa-act',JSON.stringify(o));
  return g;
}
/* ── Partidas de cada juego, para el perfil (v70) ──
   «bloques-partidas-v1»: {j: {truco: {n jugadas, w ganadas, e empates, np contra personas, wp ganadas a personas}}}.
   Viaja con la cuenta (exportData) y la planilla lo muestra en el perfil público. */
const PTKEY='bloques-partidas-v1';
function contar(j,i){const o=ls.json(PTKEY,{});o.j=o.j||{};const r=o.j[j]=o.j[j]||{n:0,w:0,e:0,np:0,wp:0};
  r.n++;if(i.res==='g')r.w++;if(i.res==='e')r.e++;if(i.rival==='p'){r.np++;if(i.res==='g')r.wp++;}
  o.at=Date.now();ls.set(PTKEY,JSON.stringify(o));}
function partidas(j){const o=ls.json(PTKEY,{});return j?((o.j||{})[j]||{n:0,w:0,e:0,np:0,wp:0}):(o.j||{});}
/* ── Resultados para las tablas de cada juego (v70) ──
   Cada resultado va a la planilla (acción «resultado», hoja «Resultados»): {juego, tipo, valor, extra, clave}.
   tipo «partida»: valor 1 ganó, 0.5 empate, 0 perdió; extra {r: 'p'|'c', d: nivel, cu: 1 si cuenta para las tablas,
   pts, a, ritmo, op (rival)…}. tipo «dia» (Sudoku y SolitARio del día) y «mano» (Mano del día de UnoAR): valor y extra
   {fecha, …} (cada juego dice qué). Si no hay internet queda en una cola y sale después. */
const RQ='bloques-res-cola';
function anotarPartida(j,i){
  const x={r:i.rival==='p'?'p':i.rival==='s'?'s':'c',d:i.dif||'',cu:(i.rival==='p'||i.dif==='dificil'||i.dif==='maestro')?1:0,...(i.x||{})};
  resultado(j,'partida',i.res==='g'?1:i.res==='e'?.5:0,x,i.key?String(i.key):'');
}
function resultado(juego,tipo,valor,extra,clave){
  const a=ls.json('bloques-acct-v1',null);if(!a||!a.usuario||!a.token)return Promise.resolve(null);
  const it={juego,tipo,valor,extra:extra||{},clave:clave||(juego+':'+tipo+':'+Date.now()),u:a.usuario.toLowerCase(),t:Date.now()};
  const Q=ls.json(RQ,[]);if(!Q.some(q=>q.clave===it.clave&&q.u===it.u)){Q.push(it);ls.set(RQ,JSON.stringify(Q.slice(-40)));}
  return enviarCola(it.clave);
}
let ENV=null;
async function enviarCola(esta){
  if(ENV){await ENV.catch(()=>{});}
  let res=null;
  ENV=(async()=>{
    const a=ls.json('bloques-acct-v1',null);if(!a||!a.token)return;
    const url=ls.get('bloques-lb-url-v1')||(typeof LB_DEF!=='undefined'?LB_DEF:'https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec');
    for(const it of ls.json(RQ,[]).slice()){
      if(it.u!==a.usuario.toLowerCase()||Date.now()-it.t>3*864e5){sacar(it);continue;}   // de otra cuenta o muy viejo
      let j=null;
      try{const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),15000);
        const r=await fetch(url,{method:'POST',body:JSON.stringify({accion:'resultado',usuario:a.usuario,token:a.token,juego:it.juego,tipo:it.tipo,valor:it.valor,extra:it.extra,clave:it.clave}),headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',signal:ctl.signal,redirect:'follow'});
        clearTimeout(to);j=await r.json();}catch(_){return;}   // sin internet: queda para después
      sacar(it);   // salió (o la planilla no lo quiso: no se reintenta)
      if(it.clave===esta)res=j;
    }
  })();
  await ENV.catch(()=>{});ENV=null;return res;
}
function sacar(it){ls.set(RQ,JSON.stringify(ls.json(RQ,[]).filter(q=>!(q.clave===it.clave&&q.u===it.u))));}
try{if(typeof window!=='undefined'&&ls.json(RQ,[]).length)setTimeout(()=>enviarCola(),4000);}catch(_){}
/* ── Para los perfiles: partidas y récords de cada juego ── */
const PJ=[['poblar','🏘️','PoblAR'],['truco','🃏','TrucAR'],['uno','🎴','UnoAR'],['ajedrez','♟️','AjedrezAR'],['bloquear','🧱','BloqueAR (duelos)'],['pool','🎱','PoolAR'],['ludo','🎲','LudAR'],['invasores','👾','InvasorAR (duelos)']];
function juegosHtml(d){
  css();const P=(d&&d.juegos)||{},X=(d&&d.destacados)||[],f=n=>Number(n||0).toLocaleString('es-AR');
  const filas=PJ.filter(([g])=>P[g]&&P[g].n).map(([g,e,nm])=>{const r=P[g],pc=r.n?Math.round(r.w/r.n*100):0;
    return `<div class="rk-pj"><span class="rk-pj-n">${e} ${nm}</span><span class="rk-pj-v"><b>${f(r.w)}</b> ${r.w===1?'ganada':'ganadas'} de ${f(r.n)}<small>${pc}%${r.np?` · ${f(r.wp)} de ${f(r.np)} contra personas`:''}${r.e?` · ${f(r.e)} ${r.e===1?'empate':'empates'}`:''}</small></span></div>`;}).join('');
  const dest=X.map(x=>`<div class="rk-pj"><span class="rk-pj-n">${x.e||'⭐'} ${String(x.n||'').replace(/[<>&]/g,'')}</span><span class="rk-pj-v"><b>${String(x.v||'').replace(/[<>&]/g,'')}</b>${x.s?`<small>${String(x.s).replace(/[<>&]/g,'')}</small>`:''}</span></div>`).join('');
  if(!filas&&!dest)return '';
  return `<div class="rk-pjs">${filas?`<b class="rk-pj-h">Partidas por juego</b>${filas}`:''}${dest?`<b class="rk-pj-h">Récords</b>${dest}`:''}</div>`;
}
function levelInfo(x){let lv=1,acc=0,need=120;while(x>=acc+need){acc+=need;lv++;need=120+60*(lv-1);}return {lv,into:x-acc,need};}
function general(){
  const games=Object.keys(GAMES),tot=games.reduce((a,g)=>a+xp(g),0)+Object.keys(SOLOS).reduce((a,g)=>a+xp(g),0);
  const vals=games.map(g=>get(g).v).sort((a,b)=>b-a),best=[0,1,2].map(i=>vals[i]||0);
  return {xp:tot,level:levelInfo(tot),rank:info((best[0]+best[1]+best[2])/3),games:games.map(g=>({g,name:GAMES[g],xp:xp(g),level:levelInfo(xp(g)),rank:info(get(g).v),rec:get(g)})),count:vals.filter(v=>v>0).length};
}
// Lo mismo, pero con los datos del perfil público de otro jugador.
function generalFrom(d){
  const games=Object.keys(GAMES),X=d.xp||{},Rk=d.rangos||{},xpOf=g=>Number(X[g]||0),vOf=g=>Number((Rk[g]||{}).v||0);
  const tot=games.reduce((a,g)=>a+xpOf(g),0)+Object.keys(SOLOS).reduce((a,g)=>a+xpOf(g),0),vals=games.map(vOf).sort((a,b)=>b-a);
  return {xp:tot,level:levelInfo(tot),rank:info(((vals[0]||0)+(vals[1]||0)+(vals[2]||0))/3),games:games.map(g=>({g,name:GAMES[g],xp:xpOf(g),level:levelInfo(xpOf(g)),rank:info(vOf(g))}))};
}
// Para la cuenta: se suben y se bajan junto con el progreso de BloqueAR.
function exportData(){const o={r:ls.json(RKEY,{}),x:ls.json(XKEY,{}),pt:ls.json(PTKEY,{})};try{if(window.LOGROS)o.lg=window.LOGROS.exportData();}catch(_){}try{if(window.ORO)o.o=window.ORO.exportData();}catch(_){}return o;}
function importData(d){
  if(!d||typeof d!=='object')return false;let ch=false;
  // Rangos (v63): juego por juego, para no perder lo que jugaste en el otro dispositivo: queda el que tiene más
  // partidas por el rango; si empatan, el de la última partida más nueva.
  const r=ls.json(RKEY,{});
  if(d.r&&typeof d.r==='object'){const L=r.j||{},R=d.r.j||{},J={...L};let rc=false;
    const ult=x=>{const h=(x&&x.hist)||[];return h.length?Number(h[h.length-1].t||0):0;};
    for(const [g,x] of Object.entries(R)){if(!x||typeof x!=='object')continue;const y=L[g];
      if(!y||(x.n||0)>(y.n||0)||((x.n||0)===(y.n||0)&&ult(x)>ult(y))){if(JSON.stringify(x)!==JSON.stringify(y)){J[g]=x;rc=true;}}}
    if(rc){ls.set(RKEY,JSON.stringify({...r,j:J,at:Math.max(r.at||0,d.r.at||0)}));ch=true;}}
  const x=ls.json(XKEY,{});if(d.x){const o={...x};for(const [k,v] of Object.entries(d.x))if(k!=='at'&&Number.isFinite(v)&&v>(o[k]||0)){o[k]=v;ch=true;}if(ch){o.at=Date.now();ls.set(XKEY,JSON.stringify(o));}}
  // Partidas por juego (v70): juego por juego, queda la cuenta con más partidas.
  if(d.pt&&d.pt.j&&typeof d.pt.j==='object'){const P=ls.json(PTKEY,{}),J={...(P.j||{})};let pc=false;
    for(const [g,x] of Object.entries(d.pt.j)){if(!x||typeof x!=='object')continue;const y=J[g];if(!y||(x.n|0)>(y.n|0)){J[g]={n:x.n|0,w:x.w|0,e:x.e|0,np:x.np|0,wp:x.wp|0};pc=true;}}
    if(pc){ls.set(PTKEY,JSON.stringify({j:J,at:Date.now()}));ch=true;}}
  // Oro (v70): de cada dispositivo lo mayor y las claves se unen (ver ORO.importData).
  try{if(window.ORO&&d.o&&window.ORO.importData(d.o))ch=true;}catch(_){}
  // Logros y retos (v60): se unen; si acá hay algo que la planilla no tiene, se avisa que cambió para que se suba.
  try{if(window.LOGROS){const L=window.LOGROS.importData(d.lg||{});if(L.ch||L.falta)ch=true;}}catch(_){}
  return ch;
}
function badge(v,small){const i=info(v);return `<span class="rk-badge${small?' sm':''}" style="--rk:${i.t.c}" title="${i.label}${i.next!=null?` · ${i.pr}/${DIV} PR`:''}"><i>${i.t.e}</i>${i.short}</span>`;}
const CSS=`.rk-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 8px 2px 5px;border-radius:999px;border:1px solid color-mix(in srgb,var(--rk) 60%,transparent);background:color-mix(in srgb,var(--rk) 16%,#0c131e);color:var(--rk);font:800 11.5px/1.3 system-ui,-apple-system,sans-serif;white-space:nowrap;vertical-align:middle}
.rk-badge i{font-style:normal;font-size:12px}.rk-badge.sm{font-size:10.5px;padding:1px 7px 1px 4px}
.rk-res{display:flex;align-items:center;gap:8px;justify-content:center;flex-wrap:wrap;margin:8px 0 2px;font-weight:800}
.rk-res .rk-d{font-size:15px}.rk-res .rk-d.up{color:#57d49b}.rk-res .rk-d.down{color:#ff8a6b}
.rk-bar{height:6px;border-radius:3px;background:#283345;overflow:hidden;margin-top:4px}.rk-bar i{display:block;height:100%;background:var(--rk,#7ce9e5)}
.rk-mine{display:flex;align-items:center;gap:10px;padding:10px 12px;margin:0 0 10px;border-radius:12px;border:1px solid color-mix(in srgb,var(--rk) 35%,#283345);background:color-mix(in srgb,var(--rk) 7%,#0f1622);font:500 13px/1.3 system-ui,-apple-system,sans-serif;color:#f4f7fe}
.rk-mine>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;text-align:left}.rk-mine b{font-size:14px;display:block}.rk-mine small{color:#93a1b6;font-size:12px;display:block}
.rk-mine>.rk-badge{display:inline-flex!important;flex-direction:row!important;flex:none!important;width:auto!important;min-height:0!important;margin:0!important;padding:2px 8px 2px 5px!important;font-size:11.5px!important;background:color-mix(in srgb,var(--rk) 16%,#0c131e)!important;border:1px solid color-mix(in srgb,var(--rk) 60%,transparent)!important;color:var(--rk)!important}
.rk-mine>.rk-badge i{font-size:12px!important;display:inline!important}
.rk-mine .rk-bar{width:100%}
.rk-pjs{display:flex;flex-direction:column;gap:2px;margin:10px 0;padding:10px 12px;border-radius:12px;border:1px solid #283345;background:#0f1622;font:500 13px/1.3 system-ui,-apple-system,sans-serif;color:#f4f7fe;text-align:left}
.rk-pj-h{font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:#93a1b6;margin:6px 0 2px}.rk-pj-h:first-child{margin-top:0}
.rk-pj{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid #1d2635}.rk-pj-h+.rk-pj{border-top:0}
.rk-pj-n{flex:none;font-weight:700}.rk-pj-v{text-align:right;min-width:0}.rk-pj-v small{display:block;color:#93a1b6;font-size:11.5px}`;
// El rango de un juego, para el menú de ese juego.
function mine(g){if(!GAMES[g])return '';const r=get(g),i=info(r.v),L=levelInfo(xp(g));
  return `<div class="rk-mine" style="--rk:${i.t.c}"><div><b>Tu rango en ${GAMES[g]}</b><small>Nivel ${L.lv}${r.n?` · ${r.n} ${r.n===1?'partida por el rango':'partidas por el rango'}`:' · todavía sin partidas por el rango'}</small>${i.next!=null?`<div class="rk-bar"><i style="width:${i.pct*100}%"></i></div>`:''}</div>${badge(r.v)}</div>`;}
function css(){if(document.getElementById('rk-css'))return;const s=document.createElement('style');s.id='rk-css';s.textContent=CSS;(document.head||document.documentElement).appendChild(s);}
function resultHtml(r){if(!r)return '';const sign=r.delta>0?'+':'';return `<div class="rk-res">${badge(r.after.v)}<span class="rk-d ${r.delta>=0?'up':'down'}">${sign}${r.delta} PR</span>${r.up?'<span>¡Subiste!</span>':r.down?'<span>Bajaste</span>':''}</div>`;}
/* ── v81 · GANCHOS de los juegos contra alguien (lo que engancha de BloqueAR, adaptado): la racha de ganadas seguidas
   (contra la compu en cada dificultad, y contra personas), tu mejor racha, cómo vas hoy y, si venís arrasando, el
   empujón a subir de dificultad. RANGOS.premio lo anota solo; el cartel final lo muestra con RANGOS.ganchoHtml(juego). */
const GK='bloques-ganchos-v81';let GANCHO=null;
const DIFT={facil:'Fácil',normal:'Normal',dificil:'Difícil',maestro:'Maestro'};
function ganchoAnotar(j,i){
  const res=i.res==='g'||i.res==='gana'?'g':i.res==='e'||i.res==='empate'?'e':'p',pers=i.rival==='p'||i.rival==='personas',dif=pers?'':String(i.dif||'normal');
  const o=ls.json(GK,{}),k=j+':'+(pers?'p':'c-'+dif),r=o[k]=o[k]||{c:0,b:0},hoy=new Date(Date.now()-3*3600e3).toISOString().slice(0,10);
  const d=o['h:'+j]&&o['h:'+j].d===hoy?o['h:'+j]:(o['h:'+j]={d:hoy,g:0,p:0,e:0});
  const antes=r.c;if(res==='g'){r.c++;if(r.c>r.b)r.b=r.c;}else if(res==='p')r.c=0;d[res]++;r.t=Date.now();   // v82: «t» = cuándo cambió (al juntar dos aparatos gana la racha vigente más reciente)
  ls.set(GK,JSON.stringify(o));
  const contra=pers?'contra personas':`contra la compu en ${DIFT[dif]||dif}`,hoyT=`Hoy: ${d.g} ${d.g===1?'ganada':'ganadas'}${d.p?` · ${d.p} ${d.p===1?'perdida':'perdidas'}`:''}${d.e?` · ${d.e} ${d.e===1?'empate':'empates'}`:''}`;
  let t='';
  if(res==='g'&&r.c>=2)t=`🔥 <b>${r.c} ganadas seguidas</b> ${contra}${r.c>=r.b&&r.c>=3?' · ¡tu mejor racha!':r.b>r.c?` · tu mejor: ${r.b}`:''}`;
  else if(res==='g')t=`${hoyT} · ganá la próxima y arrancás una racha 🔥`;
  else if(res==='p'&&antes>=2)t=`Se cortó tu racha de ${antes} 🔥 · tu mejor: ${r.b} · ${hoyT}`;
  else t=hoyT+(res==='p'?' · la revancha está a un toque':'');
  const sube=!pers&&res==='g'&&r.c>=3&&(dif==='facil'||dif==='normal')?`<br><small>Vas arrasando en ${DIFT[dif]}: ¿probás en ${dif==='facil'?'Normal':'Difícil'}?</small>`:'';
  GANCHO={j,t:Date.now(),html:`<p class="cap gancho">${t}${sube}</p>`};
}
function ganchoHtml(j){try{podioCss();}catch(_){}return GANCHO&&GANCHO.j===j&&Date.now()-GANCHO.t<120000?GANCHO.html:'';}
/* ── v81 · LA TABLA EN EL CARTEL FINAL (pedido del 31/10: «leaderboards en todos los juegos… como en Tetris») ──
   RANGOS.podio(host, {juego, tabla, per, titulo, esperar, dif}) llena host con una tablita: tu puesto, el podio, los que
   tenés cerca, tus amigos y «te faltan N para pasar a X». Una sola consulta (rankings del juego, que la planilla ya guarda
   60 s); si le pasás «esperar» (la promesa del resultado que acabás de mandar), espera a que se anote.
   · Arcade (InvasorAR, LaberintAR): al terminar cualquier partida. · Los demás: sólo la partida del día.
   RANGOS.record(juego, clave, valor, mayor) → {prev, nuevo, falta}: tu récord personal en este aparato.
   RANGOS.diaHecho(juego, fecha) y RANGOS.rachaDia(juego): días seguidos haciendo el del día (en este aparato). */
const PODIO_C={};
function lbUrl(){return ls.get('bloques-lb-url-v1')||'https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec';}
async function rankingsDe(juego,fresco){
  const c=PODIO_C[juego];if(c&&!fresco&&Date.now()-c.t<20000)return c.j;
  const u=new URL(lbUrl());u.searchParams.set('accion','rankings');u.searchParams.set('juego',juego);u.searchParams.set('_',Date.now());
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),15000);
  try{const r=await fetch(u.toString(),{cache:'no-store',signal:ctl.signal,redirect:'follow'}),j=await r.json();if(!j||!j.ok)throw new Error(j&&j.error||'error');PODIO_C[juego]={j,t:Date.now()};return j;}
  finally{clearTimeout(to);}
}
const escP=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function amigosSetP(){try{if(window.CHAT&&typeof CHAT.amigos==='function')return new Set((CHAT.amigos()||[]).map(x=>String(x&&x.usuario||x).toLowerCase()));}catch(_){}return new Set();}
async function podio(host,o){
  if(!host)return null;o=o||{};podioCss();const a=ls.json('bloques-acct-v1',null),me=a&&a.usuario?String(a.usuario).toLowerCase():'';
  const link=`./#tablas=${o.juego}${o.tabla?':'+o.tabla:''}`;
  host.classList.add('pd-box');host.innerHTML=`<div class="pd-h">🏆 ${escP(o.titulo||'Tabla')}</div><p class="pd-msg">Cargando la tabla…</p>`;
  if(o.esperar){try{await o.esperar;}catch(_){}}
  let j=null;try{j=await rankingsDe(o.juego,!!o.esperar);}catch(_){}
  if(!host.isConnected)return null;
  const T=j&&(j.tablas||[]).find(t=>t.id===o.tabla);
  if(!T){host.innerHTML=`<div class="pd-h">🏆 ${escP(o.titulo||'Tabla')}</div><p class="pd-msg">${navigator.onLine===false?'Sin internet: la tabla se ve cuando vuelva la conexión.':'No se pudo traer la tabla.'} <a href="${link}">Ver tabla</a></p>`;return null;}
  const per=o.per&&T.filas[o.per]?o.per:T.per[0],L=T.filas[per]||[],pn=(T.perN&&T.perN[per])||per,am=amigosSetP();
  const yo=me?L.findIndex(r=>String(r.u).toLowerCase()===me):-1;
  const show=new Set([0,1,2]);if(yo>=0){show.add(yo-1);show.add(yo);show.add(yo+1);}
  const idx=[...show].filter(i=>i>=0&&i<L.length).sort((x,y)=>x-y);
  let rows='',prev=-1;
  for(const i of idx){if(prev>=0&&i>prev+1)rows+='<li class="pd-gap">⋯</li>';prev=i;const r=L[i],k=String(r.u).toLowerCase();
    rows+=`<li class="${i===yo?'me':''}${am.has(k)?' am':''}"><i>${i<3?['🥇','🥈','🥉'][i]:(i+1)+'°'}</i><span class="pd-av" style="background:${escP(r.col||'#7ce9e5')}">${escP(r.av||'🙂')}</span><b>${escP(r.u)}${(j.rachas||{})[k]>=2?` <small class="pd-fu" title="${(j.rachas||{})[k]} días seguidos jugando">🔥${(j.rachas||{})[k]}</small>`:''}${am.has(k)&&i!==yo?' <small>🤝</small>':''}</b><em>${escP(r.vd)}</em></li>`;}
  const fuera=L.map((r,i)=>({r,i})).filter(x=>!show.has(x.i)&&am.has(String(x.r.u).toLowerCase())).slice(0,4);
  let msg='';
  if(!me)msg=`Con una cuenta entrás en esta tabla. <a href="./#cuenta">Crear cuenta</a>`;
  else if(yo<0)msg=o.sinMi||`Todavía no estás en la tabla de ${escP(String(pn).toLowerCase())}.`;
  else if(yo===0)msg=`<b>¡Vas primero${L.length>1?` de ${L.length}`:''}!</b>`;
  else{let f='';try{if(o.dif){const d=o.dif(L[yo-1],L[yo]);if(d)f=` · ${d} para pasar a <b>${escP(L[yo-1].u)}</b>`;}}catch(_){}
    msg=`Vas <b>${yo+1}°</b> de ${L.length}${f}`;}
  host.innerHTML=`<div class="pd-h">🏆 ${escP(o.titulo||T.n)} <span>· ${escP(pn)}</span></div><p class="pd-msg">${msg}</p>${L.length?`<ol class="pd-list">${rows}</ol>`:'<p class="pd-msg">Todavía no hay nadie. ¡Sé el primero!</p>'}
    ${fuera.length?`<p class="pd-am">🤝 ${fuera.map(x=>`${escP(x.r.u)} <b>${x.i+1}°</b>`).join(' · ')}</p>`:''}<a class="pd-link" href="${link}">Ver tabla completa</a>`;
  return {T,per,puesto:yo+1,de:L.length};
}
// Para «te faltan N»: la diferencia del primer criterio de orden (puntos en las de máximo, segundos en las de tiempo…).
// (la planilla no manda el orden interno: se lee del valor que muestra, «9.000 pts» o «4:05»)
const numDe=r=>{const v=String(r&&r.vd||'').replace(/\./g,'').match(/-?\d+/);return v?Number(v[0]):NaN;};
const segDe=r=>{const m=String(r&&r.vd||'').match(/(\d+):(\d{2})(?::(\d{2}))?/);if(!m)return NaN;return m[3]!=null?Number(m[1])*3600+Number(m[2])*60+Number(m[3]):Number(m[1])*60+Number(m[2]);};
function difPts(a,b){const d=Math.abs(numDe(a)-numDe(b));return d>0&&isFinite(d)?`te faltan ${Math.round(d).toLocaleString('es-AR')} puntos`:'';}
function difSeg(a,b){const d=Math.abs(segDe(a)-segDe(b));if(!(d>0)||!isFinite(d))return '';const s=Math.round(d);return `te faltan ${s>=60?Math.floor(s/60)+' min '+(s%60)+' s':s+' s'}`;}
const PODIO_CSS=`.pd-box{margin:10px 0 4px;padding:10px 12px;border-radius:14px;border:1px solid color-mix(in srgb,currentColor 22%,transparent);background:color-mix(in srgb,currentColor 6%,transparent);color:inherit;text-align:left;font:500 13px/1.35 system-ui,-apple-system,sans-serif}
.pd-h{font-weight:800;font-size:13.5px}.pd-h span{font-weight:600;opacity:.65}.pd-msg{margin:4px 0 6px;font-size:13px}.pd-msg a,.pd-link{color:inherit;font-weight:700;text-decoration:underline;text-underline-offset:2px}
.pd-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.pd-list li{display:grid;grid-template-columns:30px 24px 1fr auto;align-items:center;gap:6px;padding:4px 6px;border-radius:8px}
.pd-list li i{font-style:normal;text-align:center;font-weight:800;font-size:12.5px;opacity:.7}.pd-list li b{font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pd-list li em{font-style:normal;font-weight:800;font-variant-numeric:tabular-nums}
.pd-list li.me{background:color-mix(in srgb,#2fb9b3 22%,transparent);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,#2fb9b3 70%,transparent)}
.pd-list .pd-gap{display:block;text-align:center;opacity:.6;padding:0;line-height:1}
.pd-av{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:13px}
.pd-am{margin:6px 0 0;font-size:12.5px}.pd-link{display:inline-block;margin-top:6px;font-size:12.5px}
.gancho{margin:6px auto;font-size:13.5px;line-height:1.35;text-align:center}.gancho b{font-weight:800}.gancho small{opacity:.8}`;
function podioCss(){if(document.getElementById('pd-css'))return;const s=document.createElement('style');s.id='pd-css';s.textContent=PODIO_CSS;(document.head||document.documentElement).appendChild(s);}
const RECK='bloques-records-v81',DIASK='bloques-dias-v81';
// v83: viajan con la cuenta (regla «recs» de chat/sync.js). En «_min» quedan las claves donde gana el menor (tiempos).
function record(juego,clave,valor,mayor=true){const o=ls.json(RECK,{}),k=juego+':'+clave,prev=o[k]==null?null:Number(o[k]),v=Number(valor);
  const nuevo=prev==null?v>0:(mayor?v>prev:v<prev);let ch=false;if(!mayor){o._min=o._min&&typeof o._min==='object'?o._min:{};if(!o._min[k]){o._min[k]=1;ch=true;}}
  if(nuevo){o[k]=v;ch=true;}if(ch)ls.set(RECK,JSON.stringify(o));
  return {prev,nuevo,falta:prev!=null&&!nuevo?Math.abs(prev-v):0};}
function verRecord(juego,clave){const o=ls.json(RECK,{}),v=o[juego+':'+clave];return v==null?null:Number(v);}
function diaHecho(juego,fecha){if(!fecha)return rachaDia(juego);const o=ls.json(DIASK,{}),L=Array.isArray(o[juego])?o[juego]:[];if(!L.includes(fecha)){L.push(fecha);L.sort();o[juego]=L.slice(-400);ls.set(DIASK,JSON.stringify(o));}return rachaDia(juego,fecha);}
function rachaDia(juego,hasta){const o=ls.json(DIASK,{}),S=new Set(Array.isArray(o[juego])?o[juego]:[]);
  const f=d=>d.toISOString().slice(0,10);let d=new Date((hasta||new Date(Date.now()-3*3600e3).toISOString().slice(0,10))+'T12:00:00Z');
  if(!S.has(f(d)))d=new Date(d.getTime()-864e5);let n=0;while(S.has(f(d))&&n<999){n++;d=new Date(d.getTime()-864e5);}return n;}
window.RANGOS={TIERS,GAMES,SOLOS,info,get,mine,generalFrom,isRanked,setRanked,apply,soloTarget,xp,addXp,general,exportData,importData,badge,resultHtml,css,levelInfo,premio,pampaAct,PAMPA_ACT,PAMPA_DIA,PAMPA_COMPU,LEG_TABLA,leguasDe,leguasTxt,cuenta,partidas,resultado,enviarCola,juegosHtml,DIV,podio,rankingsDe,difPts,difSeg,record,verRecord,diaHecho,rachaDia,ganchoHtml};
})();
/* v69: MEDALLAS de La Gran Pampa, para mostrar al lado del nombre en todos los juegos.
   La planilla las manda en «usuarios» (med: {o, p, b, g, d}) y en «perfil» (perfil.pampa.med); el mapa de la Pampa
   las manda en jugadores[].med. Se guardan en el celular («bloques-medallas-v1») así cualquier juego las muestra
   sin pedir nada: MEDALLAS.de(usuario) → la mejor ('🥇', '🥈', '🥉', '🤠' Gran Estanciero, '🐎' Domador o '');
   MEDALLAS.html(usuario) → un <span class="med-pampa"> con título; MEDALLAS.lista(med o usuario) → todas con su
   cantidad (para un perfil); MEDALLAS.guardarLista(lista de usuarios) y MEDALLAS.poner(usuario, med) las guardan. */
window.MEDALLAS=(function(){
  const K='bloques-medallas-v1',ORDEN='opbgd',EM={o:'🥇',p:'🥈',b:'🥉',g:'🤠',d:'🐎'},
    NOM={o:'Ganó La Gran Pampa',p:'Segundo en La Gran Pampa',b:'Tercero en La Gran Pampa',g:'Gran Estanciero (más parajes de la semana)',d:'Domador (domó una tropilla salvaje)'};
  let M=null;
  const load=()=>{if(M)return M;try{M=JSON.parse(localStorage.getItem(K)||'{}')||{};}catch(_){M={};}return M;};
  const save=()=>{try{localStorage.setItem(K,JSON.stringify(M||{}));}catch(_){}};
  const limpio=m=>{const o={};if(m&&typeof m==='object')for(const q of ORDEN)if(Number(m[q])>0)o[q]=Math.floor(Number(m[q]));return o;};
  function poner(u,m,guardar=true){load();const k=String(u||'').toLowerCase();if(!k)return;const o=limpio(m);if(Object.keys(o).length)M[k]=o;else delete M[k];if(guardar)save();}
  function guardarLista(L){if(!Array.isArray(L))return;load();for(const x of L)poner(x.usuario||x.n,x.med,false);save();}
  const medDe=u=>typeof u==='object'&&u?limpio(u):load()[String(u||'').toLowerCase()]||null;
  function de(u){const m=medDe(u);if(!m)return '';for(const q of ORDEN)if(m[q])return EM[q];return '';}
  function lista(u){const m=medDe(u)||{};return ORDEN.split('').filter(q=>m[q]).map(q=>({q,e:EM[q],n:m[q],t:NOM[q]}));}
  function titulo(u){return lista(u).map(x=>x.t+(x.n>1?` ×${x.n}`:'')).join(' · ');}
  function html(u){const e=de(u);return e?`<span class="med-pampa" title="${titulo(u).replace(/"/g,'&quot;')}" aria-label="${titulo(u).replace(/"/g,'&quot;')}">${e}</span>`:'';}
  return {de,lista,html,titulo,poner,guardarLista,EM,NOM};
})();
/* ───────── ORO (v70): la moneda de los juegos ─────────
   Dos monedas (pedido del 24/10): los PESOS salen de la estancia y sirven para lo común; el ORO sale de jugar cualquier juego
   y sirve para lo lindo (apariencias, ropa y caballos especiales, adornos únicos, gestos y marcos). Las mejoras grandes de
   la estancia piden las dos. En la pulpería se puede cambiar oro por pesos (1 → 8, hasta 50 de oro por día) y, desde la v88, pesos por oro (1.000 → 8, hasta 80 por semana).
   · Cuánto da cada juego: ORO_TABLA (abajo), por partida ganada contra la compu; contra personas ×2, empate ×0,6, perder con
     esfuerzo ×0,5, abandonar 0; contra la compu en Fácil ×0,5 y en Difícil ×1,3, personas ×1,6 (v88). Tope del día por cuenta: 120 enteros, hasta 240 a la mitad, después un cuarto.
   · Se guarda en «bloques-oro-v1» y viaja con la cuenta dentro de RANGOS.exportData() («o»). Para que dos dispositivos no se
     pisen, el saldo no se guarda: se CALCULA. Cada dispositivo anota lo suyo (d[dev] = {g ganado suelto, s gastado suelto}) y lo
     que tiene nombre va aparte: k = premios con clave (cofres de nivel, puestos de La Gran Pampa…: cuentan una sola vez aunque
     se cobren en los dos) y p = compras con clave (una apariencia, un adorno: se pagan una sola vez). Al juntar: de cada
     dispositivo lo mayor y las claves se unen. Saldo = Σ(g − s) + Σk − Σp.
   · Niveles: ORO.niveles() revisa el nivel general y el de cada juego, cobra los cofres y avisa con un cartel lo que ganaste
     (títulos, apariencias, adornos para la estancia, ropa). La primera vez (v70) marca los niveles que ya pasaste y da UN cofre
     de bienvenida (hasta 500).
   · Títulos: el que elegís se ve en tu perfil y al lado de tu nombre en el chat y en las mesas (TITULOS, más abajo). */
window.ORO=(function(){
'use strict';
const K='bloques-oro-v1';
const ls={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(_){}},json(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')||d;}catch(_){return d;}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const fmt=n=>Math.floor(Number(n)||0).toLocaleString('es-AR');
const dev=()=>{let d=ls.get('sync-dev');if(!d){d=Math.random().toString(36).slice(2,10);ls.set('sync-dev',d);}return d;};
const diaAR=(t=Date.now())=>new Date(t-3*3600e3).toISOString().slice(0,10);

/* ── Cuánto da cada juego (partida ganada contra la compu, duración normal) ── */
const NIVEL_DIF=s=>({facil:1,principiante:1,normal:2,medio:2,intermedio:2,dificil:3,experto:3,maestro:3})[s]||2;
// v88 (economía unificada): el oro sale de los MINUTOS jugados con esfuerzo, ≈0,6 de oro por minuto ganándole a la compu
// Normal, parecido en todos los juegos (antes iba de 0,2 a 1,6 por minuto). Cada número = minutos típicos × 0,6.
const ORO_TABLA={
  poblar:13,                                       // ~22 min
  truco:i=>((i.x&&i.x.a)||15)>=30?10:5,           // a 30 (~18 min): 10 · a 15 (~9 min): 5
  ajedrez:i=>i.x&&i.x.ritmo==='bala'?2:8,         // ~14 min · bala ~3 min
  uno:4,                                           // ~6 min
  ludo:8,                                          // ~14 min
  pool:4,                                          // por mesa de Bola 8 (~6 min)
  bloquear:(i,ex)=>Math.min(10,Math.floor(((ex&&ex.lin)||(i.x&&i.x.lin)||0)/10)),   // 1 cada 10 líneas, hasta 10
  sudoku:i=>i.extra&&i.extra.delDia?6:NIVEL_DIF(i.extra&&i.extra.dificultad),
  solitario:i=>i.extra&&i.extra.delDia?6:(i.extra&&i.extra.dificultad==='dificil'?3:2),
  buscaminas:i=>i.extra&&i.extra.delDia?6:NIVEL_DIF(i.extra&&i.extra.dificultad),
  laberinto:i=>i.extra&&i.extra.delDia?6:Math.min(6,3+Math.min(3,(i.extra&&i.extra.mapas)||0)),   // ~5 min: 3, +1 por mapa limpio (hasta 6); el del día 6
  invasores:i=>{const x=i.x||i.extra||{};if(x.modo==='dia')return 6;if(x.modo==='duelo')return 4;return Math.min(6,2+Math.floor((x.olas||0)/2))*(x.dif==='tranquila'?.6:1);},   // ~7 min
  marcar:i=>{const x=i.x||i.extra||{};return x.modo==='carrera'?5:x.modo==='zombis'?Math.min(14,4+Math.floor((x.ronda||0)/2)):11;},   // Bomba ~18 min
  fortinar:i=>{const x=i.x||i.extra||{};return x.modo==='conquista'?14:x.modo==='express'?12:8;},   // Asalto ~13 · Express ~20 · Conquista 25–45 min
  reto:5                                           // cada reto de la semana cumplido
};
const ORO_DEF=4;   // un juego que todavía no está en la tabla
const MULT_RES={g:1,e:.7,p:.5,a:0},MULT_RIVAL={p:1.6,c:1,s:1};   // v88: empate ×0,7, perder peleando ×0,5; personas ×1,6
const MULT_DIF=d=>d==='facil'?.5:(d==='dificil'||d==='maestro')?1.3:1;   // v88: Difícil ×1,3
const ORO_MAX=20;   // v88: lo más que da una partida
const TOPE=[120,240];   // v88: del día, POR CUENTA (todos tus dispositivos juntos): hasta 120 enteros, hasta 240 a la mitad, después un cuarto
const CAMBIO={tasa:8,dia:50};
const NOM_ID={BloqueAR:'bloquear',PoblAR:'poblar',TrucAR:'truco',UnoAR:'uno',AjedrezAR:'ajedrez',PoolAR:'pool',LudAR:'ludo',SudokAR:'sudoku',SolitARio:'solitario',BuscaminAR:'buscaminas',LaberintAR:'laberinto',InvasorAR:'invasores',MarcAR:'marcar',FortinAR:'fortinar'};
const SOLOS=new Set(['sudoku','solitario','buscaminas','laberinto']);

// «info» de cada juego, en la forma corta que usa RANGOS ({res:'g'|'e'|'p'|'a', rival:'p'|'c'|'s', esf}); también acepta la larga
// ({rival:'compu'|'personas', res:'gana'|'empata'|'pierde'|'abandona', ok, extra}). Los solitarios van como «solo».
function norm(info,de){if(!info||typeof info!=='object')return info;const o={...info};
  const R={compu:'c',personas:'p',amigos:'p',solo:'s',h:'p',humano:'p'},S={gana:'g',empata:'e',pierde:'p',abandona:'a'};   // v88: «h» (FortinAR en línea) = personas
  if(R[o.rival])o.rival=R[o.rival];if(S[o.res])o.res=S[o.res];if(o.esf===undefined&&o.ok!==undefined)o.esf=!!o.ok;
  if(!o.j&&de)o.j=NOM_ID[de]||NOM_ID[String(de).replace(/ \(reto\)$/,'')]||'';
  if(SOLOS.has(o.j))o.rival='s';
  if(o.extra&&o.extra.dificultad&&!o.dif)o.dif=o.extra.dificultad;
  return o;}
// Cuánto vale (sin el tope del día). Sin «info» (la forma vieja): como una partida ganada sin rival.
function calc(de,info,extra){
  if(/\(reto\)$/.test(String(de||'')))return ORO_TABLA.reto;
  const i=norm(info||{},de)||{},j=i.j||NOM_ID[de]||'';
  const b=ORO_TABLA[j],base=typeof b==='function'?b(i,extra):b!=null?b:ORO_DEF;
  if(!info)return Math.round(base);
  const res=i.res||'g';if(res==='a'||i.esf===false)return 0;   // sin esfuerzo (perder en 20 segundos, ganar sin jugar) no da
  // contra quién: la misma regla que las leguas (RANGOS.cuenta: personas 2, compu Difícil 1,5, Normal 1, Fácil 0,5, solo 1)
  // v88: contra quién, propio del oro: personas ×1,6, compu Fácil ×0,5 / Normal ×1 / Difícil ×1,3, solo ×1
  const rv=SOLOS.has(j)?1:(i.rival==='p'?MULT_RIVAL.p:(i.rival||'c')==='c'?MULT_DIF(i.dif):1);
  return Math.min(ORO_MAX,Math.round(base*(MULT_RES[res]??1)*rv));}

/* ── Datos ── */
function load(){const o=ls.json(K,{});o.d=o.d&&typeof o.d==='object'?o.d:{};o.k=o.k&&typeof o.k==='object'?o.k:{};o.p=o.p&&typeof o.p==='object'?o.p:{};o.h=Array.isArray(o.h)?o.h:[];return o;}
function save(o){o.at=Date.now();ls.set(K,JSON.stringify(o));aviso();}
let SUB=new Set();function aviso(){for(const f of SUB)try{f(saldo());}catch(_){}try{document.querySelectorAll('[data-oro-saldo]').forEach(el=>{el.textContent=fmt(saldo());});}catch(_){}}
function saldoDe(o){let s=0;for(const x of Object.values(o.d))s+=(Number(x&&x.g)||0)-(Number(x&&x.s)||0);for(const x of Object.values(o.k))s+=Number(Array.isArray(x)?x[0]:0)||0;for(const x of Object.values(o.p))s-=Number(Array.isArray(x)?x[0]:0)||0;return Math.max(0,Math.round(s));}
function saldo(){return saldoDe(load());}
function hist(o,n,de){o.h.unshift({t:Date.now(),n:Math.round(n),de:String(de||'').slice(0,40)});if(o.h.length>25)o.h.length=25;}
function mio(o){const d=dev();return (o.d[d]=o.d[d]||{g:0,s:0});}
// Ganar oro suelto (una partida). Devuelve lo que entró.
function ganar(n,de,sinAnim){n=Math.round(Number(n)||0);if(n<=0)return 0;const o=load();mio(o).g+=n;hist(o,n,de);save(o);if(!sinAnim)anim(n);return n;}
// Un premio con nombre (cuenta una sola vez, aunque se cobre en dos dispositivos).
function cobrar(key,n,de,sinAnim){key=String(key);n=Math.max(0,Math.round(Number(n)||0));const o=load();if(o.k[key])return 0;o.k[key]=[n,Date.now()];if(n)hist(o,n,de);save(o);if(n&&!sinAnim)anim(n);return n;}
function cobrado(key){return !!load().k[String(key)];}
// Comprar algo con nombre (se paga una vez). true si ya era tuyo o si alcanzó.
function tiene(id){return !!load().p[String(id)];}
function comprar(id,n,que){id=String(id);n=Math.max(0,Math.round(Number(n)||0));const o=load();if(o.p[id])return true;if(saldoDe(o)<n)return false;o.p[id]=[n,Date.now()];hist(o,-n,que||id);save(o);return true;}
// Gastar suelto (lo que se usa, como el cambio en la pulpería).
function gastar(n,que){n=Math.max(0,Math.round(Number(n)||0));const o=load();if(saldoDe(o)<n)return false;mio(o).s+=n;hist(o,-n,que);save(o);return true;}
// Pulpería: oro → pesos (1 → 8), hasta 50 de oro por día en cada dispositivo. Devuelve los pesos (0 si no se pudo).
// v81 · Administración: multiplicadores globales que pone el admin (bloques-cfg-v1, lo trae chat/admin.js). Por defecto 1.
const ecoN=(k,d)=>{try{return window.BLQ_ECO?BLQ_ECO.n(k):d;}catch(_){return d;}},ecoX=t=>{try{return window.BLQ_ECO?BLQ_ECO.mult(t):1;}catch(_){return 1;}};   // v111
function topeDia(){const a=ecoN('oroDia',TOPE[0])*ecoX('oro');return [a,a*2];}
function admMul(k){try{const c=JSON.parse(localStorage.getItem('bloques-cfg-v1')||'null'),v=Number(c&&c.eco&&c.eco[k]);return v>=.1&&v<=10?v:1;}catch(_){return 1;}}
function cambioDia(){return Math.max(0,Math.round(CAMBIO.dia*admMul('cambio')));}
/* v88 · Contadores POR CUENTA (antes cada dispositivo tenía su tope y con dos se duplicaba). Cada contador del día (o de la
   semana) guarda lo de cada dispositivo: {d: día, n: {dispositivo: cuánto}}; viaja con la cuenta (exportData) y al juntar
   queda, de cada dispositivo, lo mayor. Lo que «llevás hoy» es la suma de todos. */
function cuentaDe(c,per){return c&&c.d===per?Object.values(c.n||{}).reduce((a,v)=>a+(typeof v==='number'?v:0),0):0;}
function cuentaSumar(o,campo,per,n){const d=dev();if(!o[campo]||o[campo].d!==per)o[campo]={d:per,n:{}};o[campo].n[d]=(Number(o[campo].n[d])||0)+n;}
// de cada juego (tope propio, como MarcAR): {d, n: {dispositivo: {juego: cuánto}}}
function cuentaJDe(c,per,j){return c&&c.d===per?Object.values(c.n||{}).reduce((a,v)=>a+(v&&typeof v==='object'?Number(v[j])||0:0),0):0;}
function cuentaJSumar(o,campo,per,j,n){const d=dev();if(!o[campo]||o[campo].d!==per)o[campo]={d:per,n:{}};const m=o[campo].n[d]=o[campo].n[d]||{};m[j]=(Number(m[j])||0)+n;}
function juntarCont(a,b){if(!b||typeof b!=='object'||!b.d)return a;if(!a||!a.d||b.d>a.d)return JSON.parse(JSON.stringify(b));if(b.d<a.d)return a;
  const r={d:a.d,n:{...(a.n||{})}};for(const [dv,v] of Object.entries(b.n||{})){const y=r.n[dv];
    if(typeof v==='number')r.n[dv]=Math.max(Number(y)||0,v);else if(v&&typeof v==='object'){const m={...(y&&typeof y==='object'?y:{})};for(const [j,x] of Object.entries(v))m[j]=Math.max(Number(m[j])||0,Number(x)||0);r.n[dv]=m;}}
  return r;}
// lo que había antes de la v88 (un solo número por dispositivo) cuenta como de este dispositivo
function migrarCont(o){const hoy=diaAR(),sw=semAR();let ch=false;
  if(o.dia&&o.dia.d===hoy&&!(o.dd&&o.dd.d===hoy)){o.dd={d:hoy,n:{[dev()]:o.dia.n|0}};ch=true;}
  if(o.cam&&o.cam.d===hoy&&!(o.cd&&o.cd.d===hoy)){o.cd={d:hoy,n:{[dev()]:o.cam.n|0}};ch=true;}
  if(o.tj&&o.tj.d===hoy&&!(o.tjd&&o.tjd.d===hoy)){o.tjd={d:hoy,n:{[dev()]:{...(o.tj.n||{})}}};ch=true;}
  if(o.tw&&o.tw.s===sw&&!(o.twd&&o.twd.d===sw)){o.twd={d:sw,n:{[dev()]:{...(o.tw.n||{})}}};ch=true;}
  return ch;}
function cambioHoy(){const o=load();migrarCont(o);return Math.max(0,cambioDia()-cuentaDe(o.cd,diaAR()));}
// v81 · Un ajuste del admin: suma (o resta) oro una sola vez aunque se aplique en dos dispositivos (va como premio o compra con nombre).
function ajustar(key,delta,de){key=String(key);delta=Math.round(Number(delta)||0);const o=load();if(o.k[key]||o.p[key])return 0;
  if(delta>0)o.k[key]=[delta,Date.now()];else if(delta<0)o.p[key]=[-delta,Date.now()];else o.k[key]=[0,Date.now()];
  if(delta)hist(o,delta,de||'Ajuste de la administración');save(o);return delta;}
function cambiar(n){n=Math.floor(Number(n)||0);if(n<=0||n>cambioHoy())return 0;const o=load();if(saldoDe(o)<n)return 0;
  mio(o).s+=n;cuentaSumar(o,'cd',diaAR(),n);hist(o,-n,'Cambio en la pulpería');save(o);return n*CAMBIO.tasa;}
/* v88 · Al revés: pesos → oro en la pulpería (para que los pesos de sobra tengan destino y el que juega sólo la estancia
   pueda juntar oro). 1.000 pesos → 8 de oro, hasta 80 de oro por semana (por cuenta). Los pesos los descuenta la estancia:
   esto sólo anota el oro. Devuelve el oro que entró (0 si no se pudo). */
const COMPRA={pesos:1000,oro:8,semana:80};
function compraSemana(){return Math.max(0,Math.round(COMPRA.semana*admMul('cambio')));}
function compraHoy(){const o=load();migrarCont(o);return Math.max(0,compraSemana()-cuentaDe(o.co,semAR()));}
function comprarOro(n){n=Math.floor(Number(n)||0);if(n<=0||n%COMPRA.oro||n>compraHoy())return 0;const o=load();
  cuentaSumar(o,'co',semAR(),n);o.k['pc:'+dev()+':'+Date.now()]=[n,Date.now()];hist(o,n,'Compra en la pulpería');save(o);anim(n);return n;}
/* v88 · Los pesos que dan los juegos para la estancia (hasta 150 por día), también por cuenta. */
const PESOS_DIA=150;
function pesosHoy(){const o=load();return cuentaDe(o.pd,diaAR());}
function pesosSumar(n){n=Math.max(0,Math.round(Number(n)||0));if(!n)return;const o=load();cuentaSumar(o,'pd',diaAR(),n);save(o);}

/* ── Lo que da una partida (lo llama RANGOS.premio): con el tope del día ── */
// v85: tope propio de algunos juegos (MarcAR: 50 de oro por día y 200 por semana, biblia de MarcAR cap. 25), además del tope general
const TOPE_J={marcar:[60,240]};   // v88: 60 por día y 240 por semana (MarcAR paga por minuto como los demás)
const semAR=(t=Date.now())=>{const d=new Date(t-3*3600e3);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10);};
function topeJuego(j){const T=TOPE_J[j];if(!T)return null;const o=load();migrarCont(o);const h=cuentaJDe(o.tjd,diaAR(),j),w=cuentaJDe(o.twd,semAR(),j);
  return {dia:T[0],semana:T[1],hoy:h,sem:w,queda:Math.max(0,Math.min(T[0]-h,T[1]-w))};}
function premio(de,info,extra){
  let v=calc(de,info,extra);if(v<=0)return 0;v=Math.max(1,Math.round(v*admMul('oro')*ecoX('oro')));const TD=topeDia();   // v81: multiplicador del admin
  const o=load(),hoy=diaAR();migrarCont(o);const ya=cuentaDe(o.dd,hoy);   // v88: lo de todos tus dispositivos
  v=Math.max(1,Math.round(v*(ya<TD[0]?1:ya<TD[1]?.5:.25)));
  {const j=(norm(info||{},de)||{}).j||NOM_ID[de]||'',tj=topeJuego(j);if(tj){v=Math.min(v,tj.queda);if(v<=0)return 0;
    cuentaJSumar(o,'tjd',hoy,j,v);cuentaJSumar(o,'twd',semAR(),j,v);}}
  cuentaSumar(o,'dd',hoy,v);o.dia={d:hoy,n:(o.dia&&o.dia.d===hoy?o.dia.n|0:0)+v};mio(o).g+=v;hist(o,v,String(de||'').replace(/ \(reto\)$/,' · reto'));save(o);
  anim(v);
  try{setTimeout(()=>niveles(true),1600);}catch(_){}
  return v;}
function hoy(){const o=load();migrarCont(o);return cuentaDe(o.dd,diaAR());}

/* ── Cuenta: viaja dentro de RANGOS.exportData() como «o» ── */
const CONT=['dd','cd','tjd','twd','pd','co'];   // v88: contadores por cuenta (ver cuentaDe)
function exportData(){const o=load();migrarCont(o);const r={d:o.d,k:o.k,p:o.p,ti:o.ti||null,mc:o.mc||null,r70:o.r70||0,at:o.at||0};for(const c of CONT)if(o[c])r[c]=o[c];return r;}
function importData(d){if(!d||typeof d!=='object')return false;const o=load();let ch=false;
  for(const [dv,x] of Object.entries(d.d||{})){if(!x||typeof x!=='object')continue;const y=o.d[dv]||{g:0,s:0},g=Math.max(Number(y.g)||0,Number(x.g)||0),s=Math.max(Number(y.s)||0,Number(x.s)||0);if(g!==(y.g||0)||s!==(y.s||0)||!o.d[dv]){o.d[dv]={g,s};ch=true;}}
  for(const M of ['k','p'])for(const [key,x] of Object.entries(d[M]||{})){if(!Array.isArray(x))continue;const y=o[M][key];
    if(!y){o[M][key]=[Number(x[0])||0,Number(x[1])||0];ch=true;}else if((Number(x[0])||0)>(Number(y[0])||0)){o[M][key]=[Number(x[0])||0,Math.min(Number(y[1])||0,Number(x[1])||0)];ch=true;}}
  if(Array.isArray(d.ti)&&(!Array.isArray(o.ti)||(Number(d.ti[2])||0)>(Number(o.ti[2])||0))){o.ti=d.ti;ch=true;}
  if(Array.isArray(d.mc)&&(!Array.isArray(o.mc)||(Number(d.mc[1])||0)>(Number(o.mc[1])||0))){o.mc=d.mc;ch=true;}
  if(d.r70&&!o.r70){o.r70=d.r70;ch=true;}
  for(const c of CONT)if(d[c]){const x=juntarCont(o[c],d[c]);if(JSON.stringify(x)!==JSON.stringify(o[c]||null)){o[c]=x;ch=true;}}
  if(ch){const at=o.at;ls.set(K,JSON.stringify({...o,at:Math.max(at||0,d.at||0)}));aviso();}
  return ch;}

/* ── Dibujo: una pepita de oro (los pesos son de plata) ── */
const SVG="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M3.6 14.6 6.4 8.4l5-3.3 6 1.5 3.6 5-.9 6-5 3.2-7.1-.6z' fill='%239c6d12'/><path d='M6.4 8.4l5-3.3 6 1.5-2.4 3.7-5.5.4z' fill='%23ffe68c'/><path d='M15 10.3l2.4-3.7 3.6 5-.9 6-3.6-2.9z' fill='%23e5ad2c'/><path d='M3.6 14.6 6.4 8.4l3.1 2.4.3 5z' fill='%23f2c64a'/><path d='M9.8 15.8l-.3-5 5.5-.4 1.5 4.7-3.1 3.3z' fill='%23f9d968'/><path d='M3.6 14.6l6.2 1.2 3.6 2.6-.6 2.4-7.1-.6z' fill='%23c58f1e'/><path d='M13.4 18.4l3.1-3.3 3.6 2.9-5 3.2z' fill='%238f6210'/><path d='M8.7 8.1l1.9-1.3M17.6 9.9l.8 1.1' stroke='%23fffbe2' stroke-width='1.3' stroke-linecap='round'/></svg>";
const CSS=`.oro-i{display:inline-block;width:1.05em;height:1.05em;vertical-align:-.16em;background:url("data:image/svg+xml,${SVG}") center/contain no-repeat;filter:drop-shadow(0 .5px .5px rgba(60,40,0,.45))}
.oro-chip{display:inline-flex;align-items:center;gap:3px;padding:0 7px 0 4px;border-radius:999px;background:#2a2108;border:1px solid rgba(215,165,49,.55);font-weight:800;color:#ffd866;white-space:nowrap;line-height:1.5}
.oro-fly{position:fixed;right:max(14px,env(safe-area-inset-right,0px));top:calc(env(safe-area-inset-top,0px) + 112px);z-index:2147483000;display:flex;align-items:center;gap:6px;padding:7px 13px 7px 9px;border-radius:999px;
  background:linear-gradient(180deg,#3b2c0c,#211906);border:1px solid #d7a531;color:#ffe08a;font:800 15px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 8px 22px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,230,150,.25);
  pointer-events:none;opacity:0;transform:translateY(10px) scale(.9);transition:opacity .22s ease,transform .32s cubic-bezier(.2,1.4,.4,1)}
.oro-fly.on{opacity:1;transform:none}.oro-fly.off{opacity:0;transform:translateY(-16px) scale(.96);transition:opacity .45s ease,transform .5s ease}
.oro-fly .oro-i{width:22px;height:22px;animation:oro-gira .9s ease-out}
.oro-fly .brillo{position:absolute;inset:0;border-radius:inherit;overflow:hidden}.oro-fly .brillo::after{content:"";position:absolute;top:0;bottom:0;width:40%;left:-50%;background:linear-gradient(100deg,transparent,rgba(255,240,190,.45),transparent);animation:oro-brillo 1s .15s ease-out}
@keyframes oro-gira{0%{transform:rotate(-30deg) scale(.4)}60%{transform:rotate(12deg) scale(1.2)}100%{transform:none}}
@keyframes oro-brillo{to{left:120%}}
.oro-lv{position:fixed;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 66px);z-index:2147482990;display:flex;justify-content:center;padding:0 14px;pointer-events:none;opacity:0;transition:opacity .25s ease}
.oro-lv.on{opacity:1}
html.zn-on .oro-fly{top:var(--zn-top);right:auto;left:var(--zn-c);min-height:42px;box-sizing:border-box;max-width:var(--zn-w);transform:translate(-50%,10px) scale(.9);z-index:92}
html.zn-on .oro-fly.on{transform:translate(-50%,0)}html.zn-on .oro-fly.off{transform:translate(-50%,-16px) scale(.96)}
.oro-lvp{position:fixed;top:var(--zn-top);left:var(--zn-c);z-index:92;max-width:var(--zn-w);box-sizing:border-box;min-height:42px;display:flex;align-items:center;gap:8px;padding:5px 14px 5px 10px;border-radius:14px;cursor:pointer;
  background:linear-gradient(180deg,#3b2c0c,#211906);border:1px solid #d7a531;color:#ffe08a;font:800 13.5px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 6px 18px #0009;white-space:nowrap;overflow:hidden;
  opacity:0;transform:translate(-50%,-8px);transition:opacity .22s ease,transform .25s ease}
.oro-lvp.on{opacity:1;transform:translate(-50%,0)}.oro-lvp small{font-weight:600;opacity:.82;overflow:hidden;text-overflow:ellipsis;min-width:0}.oro-lvp>i{font-style:normal;font-size:18px;flex:none}
@media (prefers-reduced-motion:reduce){.oro-lvp{transition:none}}
.oro-lv-c{pointer-events:none;width:min(360px,100%);max-height:calc(100vh - 90px);overflow:hidden;border-radius:20px;padding:22px 18px 16px;text-align:center;color:#f6efdc;font:500 14px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  background:radial-gradient(120% 70% at 50% 0%,#4a3510 0%,#1d1608 55%,#120e07 100%);border:1px solid #b8892a;box-shadow:0 24px 60px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,220,140,.2);transform:scale(.92);transition:transform .35s cubic-bezier(.2,1.4,.4,1)}
.oro-lv.on .oro-lv-c{transform:none}
.oro-lv-n{font:900 44px/1 system-ui,-apple-system,sans-serif;color:#ffd866;text-shadow:0 2px 0 #6b4a0c,0 0 24px rgba(255,200,80,.35);margin:2px 0 4px}
.oro-lv-c h2{margin:0;font:800 15px/1.2 system-ui,-apple-system,sans-serif;letter-spacing:.02em;color:#e9d7a8}
.oro-lv-c ul{list-style:none;margin:14px 0 12px;padding:0;display:flex;flex-direction:column;gap:7px;text-align:left}
.oro-lv-c li{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:12px;background:rgba(255,230,160,.07);border:1px solid rgba(215,170,70,.35)}
.oro-lv-c li>i{font-style:normal;font-size:20px;width:26px;text-align:center;flex:none}.oro-lv-c li .oro-i{width:22px;height:22px}
.oro-lv-c li span{display:flex;flex-direction:column;min-width:0}.oro-lv-c li b{font-size:14px}.oro-lv-c li small{font-size:12px;opacity:.75}
.oro-lv-c button{pointer-events:auto;width:100%;min-height:46px;border-radius:13px;border:0;background:linear-gradient(180deg,#f3c54b,#c8921d);color:#2a1d05;font:800 15px/1 system-ui,-apple-system,sans-serif;cursor:pointer}
.tit-chip{display:inline-block;margin-left:5px;padding:1px 7px;border-radius:999px;font:700 10.5px/1.5 system-ui,-apple-system,sans-serif;color:#e9cf8a;background:rgba(215,170,70,.13);border:1px solid rgba(215,170,70,.4);vertical-align:middle;white-space:nowrap;max-width:14em;overflow:hidden;text-overflow:ellipsis}
.tit-chip.cau{color:#ffe08a;background:rgba(255,200,60,.2);border-color:#d7a531}
.av-mc-dorado{box-shadow:0 0 0 2px #1a1408,0 0 0 4px #e6b43a,0 0 12px rgba(230,180,58,.55)!important}
.av-mc-patrio{box-shadow:0 0 0 2px #fff,0 0 0 4px #74acdf,0 0 0 5px #fff!important}
.av-mc-fogon{box-shadow:0 0 0 2px #2a0e04,0 0 0 4px #f07a22,0 0 14px rgba(255,120,30,.6)!important}
.av-mc-filete{box-shadow:0 0 0 2px #10241a,0 0 0 4px #1d7a45,0 0 0 6px #f2c14e!important}
@media (prefers-reduced-motion:reduce){.oro-fly,.oro-fly.off,.oro-lv,.oro-lv-c{transition:none}.oro-fly .oro-i,.oro-fly .brillo::after{animation:none}}`;
function css(){if(typeof document==='undefined'||document.getElementById('oro-css'))return;const s=document.createElement('style');s.id='oro-css';s.textContent=CSS;(document.head||document.documentElement).appendChild(s);}
const ico=()=>{css();return '<i class="oro-i" aria-hidden="true"></i>';};
const txt=n=>{css();return `<span class="oro-chip">${ico()}+${fmt(n)} de oro</span>`;};
// Para el cartel final de cada juego: « · ◆+8 de oro · 🎁 +$ 3 para tu estancia».
function premioTxt(pr){if(!pr)return '';const p=[];if(pr.oro)p.push(txt(pr.oro));if(pr.pesos)p.push(`🎁 +$${fmt(pr.pesos)} para tu estancia`);return p.join(' · ');}
let FLY=null,FLYN=0,FLYT=0;
/* v82 (pendientes aprobados del 31/10): en los juegos con la zona de avisos de la v81 (arriba, en la barra), el «+N de oro» y el
   «¡Subiste de nivel!» van ahí: de a uno, sin tapar el tablero ni frenar toques. En el inicio (hub) siguen como antes. */
function enZona(){try{const Z=window.ZONA_AVISOS;if(!Z)return false;Z.calc();if(!Z.on)return false;const h=document.getElementById('hub');return !(h&&!h.hidden&&h.getClientRects().length>0);}catch(_){return false;}}
function zonaOcupada(){return !!document.querySelector('.cx-toasts .cx-toast:not(.out),.lg-aviso.on,.oro-lvp');}
function anim(n,_e){if(typeof document==='undefined'||!document.body||!(n>0))return;css();
  if(!(FLY&&FLY.isConnected&&!FLY.classList.contains('off'))&&enZona()&&zonaOcupada()&&(_e|0)<12){setTimeout(()=>anim(n,(_e|0)+1),420);return;}   // espera su turno en la zona (hasta ~5 s)
  if(FLY&&FLY.isConnected&&!FLY.classList.contains('off')){FLYN+=n;FLY.querySelector('b').textContent='+'+fmt(FLYN);clearTimeout(FLYT);FLYT=setTimeout(fuera,2200);return;}
  FLYN=n;FLY=document.createElement('div');FLY.className='oro-fly';FLY.setAttribute('role','status');FLY.innerHTML=`<span class="brillo"></span>${ico()}<b>+${fmt(n)}</b><span style="font-weight:700;font-size:13px;opacity:.85">de oro</span>`;
  document.body.appendChild(FLY);requestAnimationFrame(()=>requestAnimationFrame(()=>FLY&&FLY.classList.add('on')));
  try{if(window.SFX_ORO)window.SFX_ORO();}catch(_){}
  FLYT=setTimeout(fuera,2200);}
function fuera(){const el=FLY;if(!el)return;el.classList.add('off');setTimeout(()=>el.remove(),520);FLY=null;}

/* ── Recompensas por nivel ── */
// Nivel general: cofre en cada nivel (20 + 5 × nivel); cada 5, un título y un adorno exclusivo para la estancia; cada 10, ropa.
const TIT_GEN={5:'Peón de campo',10:'Puestero',15:'Baqueano',20:'Rastreador',25:'Domador',30:'Payador',35:'Capataz',40:'Tropero',45:'Mayordomo',50:'Estanciero',55:'Patrón',60:'Caudillo',65:'Gaucho de ley',70:'Leyenda de la pampa'};
const ADORNO_GEN={5:['farol_bronce','Farol de bronce'],10:['banco_tallado','Banco tallado'],15:['aljibe_azulejos','Aljibe de azulejos'],20:['carreta_pintada','Carreta pintada'],25:['fuente_plata','Fuente de plata'],
  30:['ombu_otono','Ombú de otoño'],35:['estatua_bronce','Estatua de bronce'],40:['glorieta_nevada','Glorieta blanca'],45:['molino_plata','Molino de plata'],50:['calesita_oro','Calesita de oro'],55:['capilla_rosa','Capilla rosada'],60:['estatua_oro','Estatua de oro']};
const ROPA_GEN={10:['ropa:gala','Poncho de gala'],20:['som:dorado','Chambergo dorado'],30:['ropa:patrio','Poncho celeste y blanco'],40:['ropa:caudillo','Saco de caudillo'],50:['ropa:vicuna','Poncho de vicuña']};
const cofreGen=L=>20+5*Math.min(L,20);   // v88: crece hasta el nivel 20 (120) y después queda en 120 (antes crecía sin tope)
// Nivel de cada juego: 5/10/20/30 una apariencia exclusiva (las declara LOGROS con lv); 10 y 30, un título.
const TIT_J={bloquear:['Apilador','Gran arquitecto'],poblar:['Colono','Fundador de pueblos'],truco:['Gaucho del truco','Mano de oro del truco'],uno:['Cantor del uno','Rey de la mesa'],
  ajedrez:['Alfil del pago','Gran maestro'],ludo:['Fichero','Patrón del ludo'],pool:['Taquero','Mago del paño'],sudoku:['Numerero','Sabio de los números'],solitario:['Paciente','Maestro del solitario'],
  buscaminas:['Rastreador de minas','Desactivador'],invasores:['Defensor de la llanura','Azote de la Nodriza'],marcar:['Recluta de la Estación','Leyenda del Mercado'],fortinar:['Comandante de posta','Señor de la frontera'],estancia:['Chacarero','Gran estanciero']};
const JNOM={bloquear:'BloqueAR',poblar:'PoblAR',truco:'TrucAR',uno:'UnoAR',ajedrez:'AjedrezAR',ludo:'LudAR',pool:'PoolAR',sudoku:'SudokAR',solitario:'SolitARio',buscaminas:'BuscaminAR',invasores:'InvasorAR',marcar:'MarcAR',fortinar:'FortinAR',estancia:'EstanciAR'};
const cofreEst=L=>L>=8?10+2*L:0;   // EstanciAR: desde el nivel 8, un cofre chico por nivel (lo cobra la estancia)
function R(){return window.RANGOS||null;}
function lvGen(){try{return R().general().level.lv;}catch(_){return 1;}}
function lvJ(j){try{return R().levelInfo(R().xp(j)).lv;}catch(_){return 1;}}
function juegos(){const r=R();return r?[...Object.keys(r.GAMES||{}),...Object.keys(r.SOLOS||{})]:[];}
// Todos los títulos que tenés: [{id, n, de}]
function titulos(){const out=[],g=lvGen();
  for(const [L,n] of Object.entries(TIT_GEN))if(g>=+L)out.push({id:'g'+L,n,de:`Nivel general ${L}`});
  for(const j of juegos()){const T=TIT_J[j];if(!T)continue;const l=lvJ(j);if(l>=10)out.push({id:'j:'+j+':10',n:T[0],de:`${JNOM[j]||j} nivel 10`});if(l>=30)out.push({id:'j:'+j+':30',n:T[1],de:`${JNOM[j]||j} nivel 30`});}
  const o=load(),camp=Object.keys(o.k).filter(k=>/^pm:\d{4}-\d\d-\d\d:\d+:1$/.test(k)).length;
  {const tn=Object.keys(o.k).filter(k=>/^tn:\d{4}-\d\d-\d\d:1$/.test(k)).length;if(tn)out.push({id:'tn:campeon',n:'Campeón de torneo',de:tn===1?'Ganaste un torneo del fin de semana':`Ganaste ${tn} torneos del fin de semana`});}   // v114
  if(camp)out.push({id:'pm:campeon',n:'Campeón de La Gran Pampa',de:camp===1?'Ganaste una semana':`Ganaste ${camp} semanas`});
  if(Object.keys(o.k).some(k=>/^tp:\d+:1$/.test(k)))out.push({id:'pm:temporada',n:'Campeón de temporada',de:'Ganaste una temporada de La Gran Pampa'});
  try{if(window.BLQ_PASE)for(const t of BLQ_PASE.titulos())out.push(t);}catch(_){}   // v106: pases completos
  try{if(window.BLQ_EVENTO&&BLQ_EVENTO.titulos)for(const t of BLQ_EVENTO.titulos())out.push(t);}catch(_){}   // v112: semanas patrias completas
  return out;}
function titulo(){const o=load(),ti=Array.isArray(o.ti)?o.ti:null;if(!ti||!ti[0])return null;const t=titulos().find(x=>x.id===ti[0]);return t||null;}
function ponerTitulo(id){const o=load();const t=id?titulos().find(x=>x.id===id):null;if(id&&!t)return false;o.ti=[t?t.id:'',t?t.n:'',Date.now()];save(o);
  try{if(window.TITULOS){const a=ls.json('bloques-acct-v1',null);if(a&&a.usuario)TITULOS.poner(a.usuario,t?t.n:'');}}catch(_){}
  subirPerfil();return true;}
/* Marcos para tu foto y gestos para el chat (150 de oro cada uno) */
const MARCOS={dorado:{n:'Aro de oro',p:150},patrio:{n:'Celeste y blanco',p:150},fogon:{n:'Fogón',p:150},filete:{n:'Fileteado',p:150}};
const GESTOS_ORO=[['🧉','Un mate'],['🤠','Gaucho'],['🐎','Al galope'],['🏆','Copa'],['💃','A bailar'],['🥩','Asado']];
function marco(){const o=load(),m=Array.isArray(o.mc)?o.mc[0]:'';if(m&&MARCOS[m]&&o.p['mc:'+m]){css();return m;}return '';}
function ponerMarco(id){const o=load();if(id&&!(MARCOS[id]&&o.p['mc:'+id]))return false;o.mc=[id||'',Date.now()];save(o);subirPerfil();return true;}
function gestos(){const o=load();return GESTOS_ORO.filter(g=>o.p['ge:'+g[0]]).map(g=>g[0]);}
// El título y el marco viajan a la planilla (columna «titulo» de Usuarios) para que los demás los vean.
function subirPerfil(){const t=titulo();return subirTitulo(t?t.n:'',marco());}
async function subirTitulo(n,mc){const a=ls.json('bloques-acct-v1',null);if(!a||!a.usuario||!a.token)return;
  const url=ls.get('bloques-lb-url-v1')||(typeof LB_DEF!=='undefined'?LB_DEF:'https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec');
  try{await fetch(url,{method:'POST',body:JSON.stringify({accion:'perfil',usuario:a.usuario,token:a.token,titulo:String(n||''),marco:String(mc||'')}),headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',redirect:'follow'});}catch(_){}}

// Revisa los niveles. «mostrar»: si hay algo nuevo, el cartel. Devuelve la lista de lo nuevo.
let REV=false;
function niveles(mostrar){if(REV||!R())return [];REV=true;try{
  const o=load(),g=lvGen(),nuevos=[];
  if(!o.r70){   // primera vez: lo que ya pasaste queda marcado y va UN cofre de bienvenida
    let tot=0;for(let L=2;L<=g;L++){const k='lv:'+L;if(!o.k[k]){o.k[k]=[0,Date.now()];tot+=cofreGen(L);}}
    o.r70=Date.now();const bien=Math.min(500,tot);if(bien>0&&!o.k.bienvenida){o.k.bienvenida=[bien,Date.now()];hist(o,bien,'Cofre de bienvenida');nuevos.push({e:'oro',b:`Cofre de bienvenida: +${fmt(bien)} de oro`,s:'Por los niveles que ya tenías'});}
    {const ad=[];for(const L of Object.keys(ADORNO_GEN))if(g>=+L)regalarAdorno(o,+L,ad,true);
      if(ad.length)nuevos.push({e:'🏡',b:ad.length===1?ad[0].b:`${ad.length} adornos para tu estancia`,s:(ad.length>1?ad.map(x=>x.b).join(', ')+'. ':'')+'Están en la estancia, en Tienda › Guardados'});}
    for(const j of juegos()){const T=TIT_J[j];if(!T)continue;const l=lvJ(j);for(const L of [10,30])if(l>=L)o.k['tj:'+j+':'+L]=o.k['tj:'+j+':'+L]||[0,Date.now()];}
    const ts=titulos();if(ts.length)nuevos.push({e:'🎖️',b:ts.length===1?`Título: ${ts[0].n}`:`${ts.length} títulos para elegir`,s:'Elegí cuál se ve en tu perfil, en Mi cuenta'});
    save(o);if(mostrar&&nuevos.length)cartel(g,nuevos,true);return nuevos;}
  for(let L=2;L<=g;L++){const k='lv:'+L;if(o.k[k])continue;const n=cofreGen(L);o.k[k]=[n,Date.now()];hist(o,n,`Cofre del nivel ${L}`);
    nuevos.push({e:'oro',b:`Cofre del nivel ${L}: +${fmt(n)} de oro`});
    if(TIT_GEN[L])nuevos.push({e:'🎖️',b:`Título: ${TIT_GEN[L]}`,s:'Elegilo en Mi cuenta'});
    if(ADORNO_GEN[L])regalarAdorno(o,L,nuevos);
    if(ROPA_GEN[L])nuevos.push({e:'🧥',b:ROPA_GEN[L][1],s:'Para tu personaje: ponétela en la estancia (Personaje)'});}
  // títulos de cada juego (10 y 30)
  for(const j of juegos()){const T=TIT_J[j];if(!T)continue;const l=lvJ(j);for(const [L,n] of [[10,T[0]],[30,T[1]]]){const k='tj:'+j+':'+L;if(l>=L&&!o.k[k]){o.k[k]=[0,Date.now()];nuevos.push({e:'🎖️',b:`Título: ${n}`,s:`Por llegar al nivel ${L} en ${JNOM[j]||j}`});}}}
  if(nuevos.length){save(o);if(mostrar)cartel(g,nuevos);}
  return nuevos;}finally{REV=false;}}
// Adorno exclusivo de la estancia: va a la cola de regalos («estancia-premios»), una sola vez.
function regalarAdorno(o,L,nuevos,retro){const A=ADORNO_GEN[L];if(!A)return;const k='adn:'+L;if(o.k[k])return;o.k[k]=[0,Date.now()];
  try{const Q=ls.json('estancia-premios',[]);Q.push({de:`Nivel ${L}`,trigo:0,pesos:0,obj:[A[0]],t:Date.now()+L});ls.set('estancia-premios',JSON.stringify(Q.slice(-40)));}catch(_){}
  nuevos.push({e:'🏡',b:A[1],s:'Para tu estancia: está en Tienda › Guardados'});}
// El cartel lindo de «¡Subiste de nivel!»
const COLA_LV=[];let LV_ON=false;
function cartel(lv,items,bienvenida){if(typeof document==='undefined')return;COLA_LV.push({lv,items,bienvenida});if(!LV_ON)otroCartel();}
function otroCartel(){const c=COLA_LV.shift();if(!c){LV_ON=false;return;}if(!document.body){LV_ON=false;return;}LV_ON=true;css();
  if(enZona()){pildoraNivel(c);return;}
  cartelGrande(c);}
// v82: en un juego, primero una píldora chica en la zona («¡Subiste al nivel 12! · +80 de oro»); tocándola se ve el cartel con todo.
function pildoraNivel(c,n=0){
  if((zonaOcupada()||document.querySelector('.oro-fly.on'))&&n<12){setTimeout(()=>pildoraNivel(c,n+1),420);return;}
  const it=c.items[0],el=document.createElement('button');el.type='button';el.className='oro-lvp';el.setAttribute('role','status');
  el.innerHTML=`<i>${c.bienvenida?'✨':'⬆️'}</i><span>${c.bienvenida?'Llegó el oro a BloqueAR':`¡Subiste al nivel ${c.lv}!`}</span>${it?`<small>· ${esc(it.b)}${c.items.length>1?` y ${c.items.length-1} más`:''}</small>`:''}`;
  el.setAttribute('aria-label',(c.bienvenida?'Llegó el oro':'Subiste al nivel '+c.lv)+'. Tocá para ver los premios');
  document.body.appendChild(el);{const sm=el.querySelector('small');if(sm&&el.scrollWidth>el.clientWidth+2)sm.remove();}   // si no entra el detalle, queda sólo «¡Subiste al nivel N!»
  requestAnimationFrame(()=>el.classList.add('on'));try{if(window.SFX_ORO)window.SFX_ORO();}catch(_){}
  let ido=false;const fin=(ver)=>{if(ido)return;ido=true;clearTimeout(to);el.classList.remove('on');setTimeout(()=>{el.remove();if(ver)cartelGrande(c);else otroCartel();},230);};
  const to=setTimeout(()=>fin(false),4800);el.onclick=()=>fin(true);}
function cartelGrande(c){
  const el=document.createElement('div');el.className='oro-lv';el.setAttribute('role','status');el.setAttribute('aria-label',c.bienvenida?'Llegó el oro':'Subiste de nivel');
  el.innerHTML=`<div class="oro-lv-c">${c.bienvenida?`<div class="oro-lv-n">${ico()}</div><h2>Llegó el oro a BloqueAR</h2><p style="margin:8px 0 0;opacity:.82;font-size:13px">Jugando cualquier juego ganás oro: sirve para apariencias, ropa y adornos únicos. Los pesos siguen siendo de la estancia.</p>`:`<h2>¡Subiste de nivel!</h2><div class="oro-lv-n">Nivel ${c.lv}</div>`}
    <ul>${c.items.map(x=>`<li>${x.e==='oro'?ico():`<i>${x.e}</i>`}<span><b>${esc(x.b)}</b>${x.s?`<small>${esc(x.s)}</small>`:''}</span></li>`).join('')}</ul><button type="button">¡Buenísimo!</button></div>`;
  document.body.appendChild(el);requestAnimationFrame(()=>el.classList.add('on'));
  // No tapa nada: deja pasar los toques (salvo el botón), se va con cualquier toque en la pantalla y solo a los 8 segundos.
  let ido=false;const cerrar=()=>{if(ido)return;ido=true;clearTimeout(to);document.removeEventListener('pointerdown',fuera,true);el.classList.remove('on');setTimeout(()=>{el.remove();otroCartel();},260);};
  const fuera=e=>{if(!el.contains(e.target))cerrar();},to=setTimeout(cerrar,8000);
  el.querySelector('button').onclick=cerrar;setTimeout(()=>document.addEventListener('pointerdown',fuera,true),400);}

/* ── La Gran Pampa: oro por el puesto de la semana ── */
const PAMPA_ORO=p=>p===1?300:p===2?200:p===3?120:40;
// v114: premio del torneo del fin de semana (una vez por semana y puesto)
function torneoPuesto(pr){if(!pr||!pr.semana||!pr.puesto)return 0;return cobrar('tn:'+pr.semana+':'+pr.puesto,pr.oro,'Torneo del fin de semana');}
function pampaPuesto(pr){if(!pr||!pr.semana)return 0;return cobrar('pm:'+pr.semana+':'+(pr.liga||1)+':'+(pr.puesto||0),PAMPA_ORO(pr.puesto),'La Gran Pampa');}

/* ── Hoja «¿Cómo gano oro?» ── */
function hojaHtml(){css();const o=load(),h=o.h.slice(0,8),y=hoy();
  const filas=[['🏘️','PoblAR (~22 min)','13'],['🏰','FortinAR: Asalto / Express / Conquista','8 / 12 / 14'],['🎯','MarcAR: Bomba (Carrera 5)','11'],['🃏','TrucAR a 30 (a 15: 5)','10'],['♟️','AjedrezAR (bala: 2)','8'],['🎲','LudAR','8'],['🎴','UnoAR · 🎱 PoolAR (por mesa)','4'],['🧱','BloqueAR','1 cada 10 líneas, hasta 10'],['👾','InvasorAR (del día: 6)','2 + 1 cada 2 oleadas, hasta 6'],['🌀','LaberintAR (del día: 6)','3 + 1 por mapa limpio, hasta 6'],
    ['🧩','Sudoku, Solitario o Buscaminas del día','6'],['🧩','Sudoku, Solitario o Buscaminas común','1 a 3'],['🎯','Cada reto de la semana','5'],['⭐','Cada nivel general','20 + 5 × nivel (hasta 120)'],['🗺️','La Gran Pampa: 1.º / 2.º / 3.º','300 / 200 / 120'],['🗺️','Terminar la semana de La Gran Pampa jugando','40']];
  return `<div class="oro-hoja"><p class="oro-saldo">${ico()}<b data-oro-saldo>${fmt(saldoDe(o))}</b><span>de oro</span></p>
  <p>El <b>oro</b> sale de jugar cualquier juego y sirve para lo lindo: apariencias de los juegos, ropa y caballos especiales, adornos únicos para la estancia, gestos y marcos. Los <b>pesos</b> salen de la estancia y sirven para lo de todos los días. Las mejoras grandes de la estancia piden las dos.</p>
  <h4>Cuánto da cada juego</h4><p class="note">Por partida ganada contra la compu en Normal: cada juego da parecido por minuto jugado (unos 0,6 de oro por minuto). En Fácil, la mitad; en Difícil, un 30 % más; contra personas, un 60 % más. Empatar da el 70 % y perder peleando, la mitad; abandonar no da nada.</p>
  <div class="oro-tabla">${filas.map(f=>`<div><i>${f[0]}</i><span>${f[1]}</span><b>${f[2]}</b></div>`).join('')}</div>
  <p class="note">Hoy juntaste ${fmt(y)} jugando (contando todos tus dispositivos). Los primeros ${topeDia()[0]} del día van enteros; hasta ${topeDia()[1]}, a la mitad; después, un cuarto.${window.BLQ_ECO&&BLQ_ECO.evTexto()?' 🎉 '+BLQ_ECO.evTexto()+'.':''}</p>
  <h4>En la pulpería</h4><p class="note">En tu estancia podés cambiar oro por pesos (1 de oro = ${CAMBIO.tasa} pesos, hasta ${cambioDia()} de oro por día) y también pesos por oro (${fmt(COMPRA.pesos)} pesos = ${COMPRA.oro} de oro, hasta ${compraSemana()} de oro por semana).</p>
  ${h.length?`<h4>Últimos movimientos</h4><div class="oro-tabla">${h.map(x=>`<div><i>${x.n>0?'＋':'－'}</i><span>${esc(x.de||'')}</span><b>${x.n>0?'+':''}${fmt(x.n)}</b></div>`).join('')}</div>`:''}</div>`;}
const HOJA_CSS=`.oro-hoja{display:flex;flex-direction:column;gap:8px;text-align:left}.oro-hoja p{margin:0}.oro-hoja h4{margin:8px 0 0;font-size:14px}
.oro-saldo{display:flex;align-items:center;gap:8px;font-size:15px}.oro-saldo .oro-i{width:30px;height:30px}.oro-saldo b{font-size:28px;color:#f5c94c}
.oro-tabla{display:flex;flex-direction:column;border:1px solid rgba(215,170,70,.3);border-radius:12px;overflow:hidden}
.oro-tabla>div{display:grid;grid-template-columns:24px 1fr auto;gap:8px;align-items:center;padding:7px 10px;font-size:13px}.oro-tabla>div+div{border-top:1px solid rgba(255,255,255,.07)}
.oro-tabla i{font-style:normal;text-align:center}.oro-tabla b{color:#f5c94c;text-align:right}`;
function hojaCss(){css();if(document.getElementById('oro-hoja-css'))return;const s=document.createElement('style');s.id='oro-hoja-css';s.textContent=HOJA_CSS;(document.head||document.documentElement).appendChild(s);}

return {ORO_TABLA,MULT_RES,MULT_RIVAL,TOPE,TOPE_J,topeJuego,CAMBIO,COMPRA,compraSemana,compraHoy,comprarOro,PESOS_DIA,pesosHoy,pesosSumar,juntarCont,cuentaDe,norm,calc,premio,saldo,ganar,cobrar,cobrado,tiene,comprar,gastar,cambiar,cambioHoy,cambioDia,ajustar,admMul,hoy,exportData,importData,
  MARCOS,GESTOS_ORO,marco,ponerMarco,gestos,subirPerfil,
  ico,txt,premioTxt,anim,css,niveles,cartel,titulos,titulo,ponerTitulo,TIT_GEN,TIT_J,ADORNO_GEN,ROPA_GEN,cofreGen,cofreEst,PAMPA_ORO,pampaPuesto,torneoPuesto,hojaHtml,hojaCss,
  sub(f){SUB.add(f);},_load:load,_K:K};
})();
/* TÍTULOS de los demás (v70): la planilla los manda en «usuarios» (ti, y cau = los campeones de la última semana de La Gran
   Pampa: «Caudillo de la semana» durante la semana siguiente) y en el perfil. Se guardan en «bloques-titulos-v1».
   TITULOS.html(usuario) → <span class="tit-chip"> discreto (o ''), para poner al lado del nombre. */
window.TITULOS=(function(){
  const K='bloques-titulos-v1';let M=null;
  const load=()=>{if(M)return M;try{M=JSON.parse(localStorage.getItem(K)||'{}')||{};}catch(_){M={};}M.u=M.u||{};M.cau=Array.isArray(M.cau)?M.cau:[];return M;};
  const save=()=>{try{localStorage.setItem(K,JSON.stringify(M));}catch(_){}};
  const limpio=t=>String(t||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,32);
  function poner(u,t,guardar=true){load();const k=String(u||'').toLowerCase();if(!k)return;const v=limpio(t);if(v)M.u[k]=v;else delete M.u[k];if(guardar)save();}
  function caudillos(L,sem){load();M.cau=(Array.isArray(L)?L:[]).map(x=>String(x||'').toLowerCase()).filter(Boolean);M.sem=sem||'';save();}
  function guardarLista(L,cau){if(!Array.isArray(L))return;load();for(const x of L)if(x&&x.usuario!==undefined)poner(x.usuario,x.ti,false);if(Array.isArray(cau))M.cau=cau.map(x=>String(x||'').toLowerCase());save();}
  function de(u){load();const k=String(u||'').toLowerCase();if(M.cau.includes(k))return {t:'Caudillo de la semana',cau:true};
    if(window.ORO){try{const a=JSON.parse(localStorage.getItem('bloques-acct-v1')||'null');if(a&&String(a.usuario).toLowerCase()===k){const t=ORO.titulo();return t?{t:t.n}:null;}}catch(_){}}
    return M.u[k]?{t:M.u[k]}:null;}
  function html(u){const x=de(u);if(!x)return '';try{ORO.css();}catch(_){}const e=String(x.t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);return `<span class="tit-chip${x.cau?' cau':''}" title="${e}">${x.cau?'🏆 ':''}${e}</span>`;}
  return {poner,caudillos,guardarLista,de,html};
})();


}catch(e){setTimeout(function(){throw e;});}
/* ── 09_logros.js ── */
try{

/* ───────── Logros, retos de la semana y apariencias de TrucAR, UnoAR, PoblAR, EstanciAR, La Gran Pampa, SudokAR, SolitARio y BuscaminAR ─────────
   (BloqueAR tiene sus medallas y su desafío del día aparte, en su progreso.)

   API (window.LOGROS):
   · evento(juego, clave, n=1, key?)  suma n al contador «clave» del juego (y al de la semana). Con «key» no se cuenta dos veces
                                      lo mismo (reanudar, revancha, el mismo estado que llega dos veces). Avisa con un cartelito
                                      arriba si se consigue un logro o se cumple un reto. Devuelve los logros nuevos.
   · marca(juego, clave, valor, key?) guarda el máximo (p. ej. puntos en una mano, nivel de la estancia).
   · fin(juego, datos, key)           al terminar una partida: datos = {gano, modo:'compu'|'online', dif, n (jugadores), ...}.
                                      Devuelve {nuevos, retos, html}: «html» es un renglón para la pantalla final (no avisa aparte).
   · abrir(juego, {side, volver})     abre el panel «Logros y retos» en el menú lateral del juego (side = openSide del juego).
   · panelHtml(juego) / cablear(raíz, juego, opciones)   lo mismo, en dos pasos.
   · aplicar(juego)                   pone la apariencia elegida (atributos data-lg-<tipo> en <html> y su CSS).
   · apariencia(juego, tipo) / elegir(juego, tipo, id)
   · retos(juego)                     los 3 retos de esta semana con su progreso.
   · contar()                         → {truco:{tiene,total}, uno:{…}, poblar:{…}, estancia:{…}, pampa:{…}}
   · resumenHtml()                    resumen compacto de todos los juegos (para el menú de juegos o Mi cuenta).
   · exportData() / importData(d)     viaja con la cuenta dentro de RANGOS.exportData() como «lg»:
                                      lg = {g:{<juego>:{<idLogro>:timestamp}}, c:{<juego>:{<clave>:n}}, s:{w:'AAAA-MM-DD', c:{…}, h:{<juego>:[idReto]}}, ap:{<juego>:{<tipo>:id}}, at}
                                      La planilla cuenta Object.keys(lg.g[juego]).length para la tabla de logros.
   · ocultar([juegos])                el paquete sin EstanciAR esconde esos juegos del resumen.
   · hoja(juego)                      (v72) hoja «🎨 Apariencia» de ese juego, encima del juego: tocás una y la ves puesta
                                      (vista previa), la elegís, la comprás con oro o ves cómo se destraba. Al cerrar vuelve lo elegido.
                                      Cualquier botón con data-ap-hoja="<juego>" la abre. Se agrega sola al menú ☰ (al lado de
                                      «Logros y retos»), a la pantalla «La mesa está lista» (#mv-new) y al final de cada partida.
                                      Mientras se prueba, apariencia(juego,tipo) devuelve la que se está probando (para los lienzos)
                                      y se avisa con el evento «lg-apariencia» en window.
   Los retos se eligen con el lunes de la semana en hora argentina: son los mismos para todos y cambian el lunes. */
(function(){
'use strict';
const KEY='bloques-logros-v1';
const ls={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(_){}},json(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')||d;}catch(_){return d;}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const fmt=n=>Math.floor(Number(n)||0).toLocaleString('es-AR');

/* ── Lo que hay en cada juego ──
   Logro: {id, e, n, d, k (contador), m (meta, 1 si no se dice), marca (si el contador es un máximo)}
   Reto:  {id, k, v:[metas posibles], t:meta→texto, xp}
   Apariencia: {id, n, sw (muestra), lv (nivel del juego) o logro (id), css} — la primera de cada tipo es la de siempre. */
const D={
truco:{n:'TrucAR',e:'🃏',
  logros:[
    {id:'primera',e:'🃏',n:'Primera partida',d:'Terminá una partida.',k:'partidas'},
    {id:'gane1',e:'🏆',n:'Primera victoria',d:'Ganá una partida.',k:'ganadas'},
    {id:'gane25',e:'🎩',n:'Tallador',d:'Ganá 25 partidas.',k:'ganadas',m:25},
    {id:'dificil',e:'🧠',n:'Más vivo que la compu',d:'Ganale a la compu en Difícil.',k:'ganadas_dif'},
    {id:'amigo',e:'🤝',n:'Mano a mano',d:'Ganale una partida en línea a alguien de verdad.',k:'ganadas_online'},
    {id:'vale4',e:'🔥',n:'Quiero vale cuatro',d:'Ganá una mano con el vale cuatro querido.',k:'vale4'},
    {id:'retruco',e:'💪',n:'Retrucador',d:'Ganá 10 manos con el retruco querido.',k:'retrucos',m:10},
    {id:'env33',e:'7️⃣',n:'Treinta y tres',d:'Que te toquen 33 de envido (el 7 y el 6 del mismo palo).',k:'env33'},
    {id:'falta',e:'💥',n:'Falta envido',d:'Ganá una falta envido querida.',k:'falta'},
    {id:'envidos',e:'🗣️',n:'Envidioso',d:'Ganá 50 envidos.',k:'envidos',m:50},
    {id:'zapatero',e:'👞',n:'Zapatero',d:'Ganá dejando al otro sin llegar a la mitad de los puntos.',k:'zapatero'},
    {id:'remontada',e:'📈',n:'Remontada',d:'Ganá una partida que ibas perdiendo por 10 o más.',k:'remontada'},
    {id:'parroquiano',e:'🍷',n:'Parroquiano del boliche',d:'Jugá 50 partidas.',k:'partidas',m:50},
    {id:'semana',e:'📅',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'p',k:'partidas',v:[3,5],t:n=>`Jugá ${n} partidas`,xp:40},
    {id:'g',k:'ganadas',v:[2,3],t:n=>`Ganá ${n} partidas`,xp:60},
    {id:'e',k:'envidos',v:[5,8],t:n=>`Ganá ${n} envidos`,xp:45},
    {id:'t',k:'trucos',v:[5,8],t:n=>`Ganá ${n} manos con truco querido`,xp:50},
    {id:'r',k:'retrucos',v:[1,2],t:n=>n===1?'Ganá una mano con retruco querido':`Ganá ${n} manos con retruco querido`,xp:50},
    {id:'m',k:'manos',v:[15,25],t:n=>`Ganá ${n} manos`,xp:45},
    {id:'n',k:'ganadas_nd',v:[1,2],t:n=>n===1?'Ganale a la compu en Normal o Difícil':`Ganale ${n} veces a la compu en Normal o Difícil`,xp:55},
    {id:'s',k:'tantos',v:[60,100],t:n=>`Sumá ${n} puntos`,xp:45}],
  ap:{
    pano:{n:'Paño',op:[
      {id:'verde',n:'Paño verde',sw:'#2e4a35'},
      {id:'azul',n:'Paño azul',sw:'#223a54',lv:2,f:['#2d4a66','#223a54','#182b40']},
      {id:'bordo',n:'Paño bordó',sw:'#552025',lv:5,f:['#6a2a2e','#552025','#3f171b']},
      {id:'cuero',n:'Cuero',sw:'#5e4329',lv:8,f:['#7a5a3a','#5e4329','#46311d']},
      {id:'negro',n:'Boliche de noche',sw:'#201e1b',logro:'vale4',f:['#2f2c27','#201e1b','#151412']}],
      css:(o,s)=>`${s} .felt{background:radial-gradient(90% 70% at 50% 45%,${o.f[0]} 0%,${o.f[1]} 55%,${o.f[2]} 100%)}`},
    dorso:{n:'Dorso de las cartas',op:[
      {id:'rojo',n:'Guarda roja',sw:'#7e2a21'},
      {id:'azul',n:'Guarda azul',sw:'#24457f',lv:3,f:['#1f3a6e','#24457f','#e8d3a6']},
      {id:'verde',n:'Guarda verde',sw:'#255c3b',lv:6,f:['#1f4d32','#255c3b','#e8d3a6']},
      {id:'oro',n:'Negro y oro',sw:'#221c16',logro:'gane25',f:['#1a1612','#221c16','#e0b553']}],
      css:(o,s)=>`${s} .card.back svg>rect:first-child{fill:${o.f[0]}}${s} #guarda rect{fill:${o.f[1]}}${s} #guarda path:nth-of-type(1),${s} #guarda path:nth-of-type(4){stroke:${o.f[2]}}${s} #guarda path:nth-of-type(2){fill:${o.f[2]}}${s} .card.back svg>rect:nth-of-type(n+2){stroke:${o.f[2]}}`}}},
uno:{n:'UnoAR',e:'🎴',
  logros:[
    {id:'primera',e:'🎴',n:'Primera partida',d:'Terminá una partida.',k:'partidas'},
    {id:'gane1',e:'🏆',n:'Primera victoria',d:'Ganá una partida.',k:'ganadas'},
    {id:'gane25',e:'🍀',n:'Mano bendita',d:'Ganá 25 partidas.',k:'ganadas',m:25},
    {id:'dificil',e:'🧠',n:'Más vivo que la compu',d:'Ganale a la compu en Difícil.',k:'ganadas_dif'},
    {id:'seis',e:'👥',n:'Mesa llena',d:'Ganá una partida de 6 jugadores.',k:'ganadas_6'},
    {id:'amigo',e:'🤝',n:'Con amigos',d:'Ganá una partida en línea con gente de verdad.',k:'ganadas_online'},
    {id:'cierre4',e:'➕',n:'Cierre con +4',d:'Quedate sin cartas tirando un +4.',k:'cierre4'},
    {id:'comodin',e:'🌈',n:'Comodín final',d:'Quedate sin cartas tirando un comodín.',k:'cierre_comodin'},
    {id:'uno50',e:'📣',n:'¡Uno!',d:'Decí «uno» 50 veces.',k:'uno_dicho',m:50},
    {id:'cantor',e:'👀',n:'Ojo de águila',d:'Cantale a 10 que se olvidaron del «uno».',k:'cantadas',m:10},
    {id:'cien',e:'💯',n:'Mano de cien',d:'Sumá 100 puntos o más en una sola mano.',k:'mano_max',m:100,marca:true},
    {id:'puntos',e:'🧮',n:'Juntapuntos',d:'Sumá 2.000 puntos en total.',k:'puntos',m:2000},
    {id:'semana',e:'📅',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'p',k:'partidas',v:[3,5],t:n=>`Jugá ${n} partidas`,xp:40},
    {id:'g',k:'ganadas',v:[2,3],t:n=>`Ganá ${n} partidas`,xp:60},
    {id:'m',k:'manos',v:[4,6],t:n=>`Quedate sin cartas ${n} veces`,xp:50},
    {id:'x',k:'mas4',v:[3,5],t:n=>`Tirá ${n} cartas +4`,xp:40},
    {id:'u',k:'uno_dicho',v:[5,8],t:n=>`Decí «uno» ${n} veces`,xp:40},
    {id:'c',k:'cantadas',v:[1,2],t:n=>n===1?'Cantale a uno que no dijo «uno»':`Cantales a ${n} que no dijeron «uno»`,xp:50},
    {id:'s',k:'puntos',v:[300,500],t:n=>`Sumá ${fmt(n)} puntos`,xp:50},
    {id:'n',k:'ganadas_nd',v:[1,2],t:n=>n===1?'Ganale a la compu en Normal o Difícil':`Ganale ${n} veces a la compu en Normal o Difícil`,xp:55}],
  ap:{
    pano:{n:'Paño',op:[
      {id:'petroleo',n:'Azul petróleo',sw:'#1f4250'},
      {id:'verde',n:'Paño verde',sw:'#244a35',lv:2,f:['#2f5a40','#244a35','#1a3828']},
      {id:'rojo',n:'Paño rojo',sw:'#552323',lv:4,f:['#6a2c2c','#552323','#3f1a1a']},
      {id:'pizarra',n:'Pizarra',sw:'#2f363d',lv:7,f:['#3c444c','#2f363d','#22282e']},
      {id:'noche',n:'Mesa de noche',sw:'#201b33',logro:'seis',f:['#2a2440','#201b33','#161226']}],
      css:(o,s)=>`${s} .felt{background:radial-gradient(90% 70% at 50% 45%,${o.f[0]} 0%,${o.f[1]} 55%,${o.f[2]} 100%)}`},
    dorso:{n:'Dorso de las cartas',op:[
      {id:'bordo',n:'Bordó',sw:'#5b1f2b'},
      {id:'petroleo',n:'Petróleo',sw:'#1f4a56',lv:3,f:['#1f4a56','#10303a']},
      {id:'violeta',n:'Violeta',sw:'#4a2a6a',lv:5,f:['#4a2a6a','#2c1840']},
      {id:'oro',n:'Negro y oro',sw:'#1c1a16',logro:'gane25',f:['#1c1a16','#0f0e0c']}],
      css:(o,s)=>`${s} .card.back pattern rect{fill:${o.f[0]}}${s} .card.back svg>rect:nth-of-type(2){stroke:${o.f[1]}}${s} .card.back svg>rect:nth-of-type(3){fill:${o.f[1]}}`}}},
poblar:{n:'PoblAR',e:'🏘️',
  logros:[
    {id:'primera',e:'🎲',n:'Primera partida',d:'Terminá una partida.',k:'partidas'},
    {id:'gane1',e:'🏆',n:'Primera victoria',d:'Ganá una partida.',k:'ganadas'},
    {id:'gane15',e:'🏛️',n:'Patrón de la isla',d:'Ganá 15 partidas.',k:'ganadas',m:15},
    {id:'dificil',e:'🧠',n:'Más vivo que la compu',d:'Ganale a la compu en Difícil.',k:'ganadas_dif'},
    {id:'diez',e:'🔟',n:'Diez puntos en Difícil',d:'Ganá una partida de a 3 o 4 a 10 puntos, en Difícil.',k:'diez_dif'},
    {id:'cuatro',e:'👥',n:'De a cuatro',d:'Ganá una partida de 4 jugadores.',k:'ganadas_4'},
    {id:'amigo',e:'🤝',n:'Con amigos',d:'Ganá una partida en línea con gente de verdad.',k:'ganadas_online'},
    {id:'camino',e:'🛣️',n:'Camino más largo',d:'Llevate el camino más largo.',k:'camino'},
    {id:'tropilla',e:'🐎',n:'Tropilla más grande',d:'Llevate la tropilla más grande.',k:'tropilla'},
    {id:'pueblos',e:'🏘️',n:'Fundador',d:'Armá 25 pueblos.',k:'pueblos',m:25},
    {id:'tramos',e:'🧱',n:'Caminero',d:'Hacé 100 tramos de camino.',k:'tramos',m:100},
    {id:'cambios',e:'⚖️',n:'Comerciante',d:'Hacé 30 cambios.',k:'cambios',m:30},
    {id:'semana',e:'📅',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'p',k:'partidas',v:[2,3],t:n=>`Jugá ${n} partidas`,xp:45},
    {id:'g',k:'ganadas',v:[1,2],t:n=>n===1?'Ganá una partida':`Ganá ${n} partidas`,xp:60},
    {id:'v',k:'pueblos',v:[3,5],t:n=>`Armá ${n} pueblos`,xp:45},
    {id:'c',k:'tramos',v:[10,15],t:n=>`Hacé ${n} tramos de camino`,xp:40},
    {id:'r',k:'ranchos',v:[5,8],t:n=>`Armá ${n} ranchos`,xp:40},
    {id:'x',k:'cambios',v:[4,6],t:n=>`Hacé ${n} cambios`,xp:40},
    {id:'l',k:'cuatrero',v:[3,5],t:n=>`Mandá al cuatrero ${n} veces`,xp:40},
    {id:'d',k:'cartas',v:[2,3],t:n=>`Jugá ${n} cartas`,xp:45}],
  ap:{
    mar:{n:'Mar',op:[
      {id:'mar',n:'Mar de siempre',sw:'#134a63'},
      {id:'laguna',n:'Laguna',sw:'#1a6660',lv:3,f:['#2a8f86','#1a6660','#0f433f']},
      {id:'atardecer',n:'Atardecer',sw:'#7e3f3a',lv:6,f:['#b8684a','#7e3f3a','#4a2430']},
      {id:'noche',n:'Noche',sw:'#141f40',logro:'gane15',f:['#1d2f5a','#141f40','#0b1228']}],
      css:(o,s)=>`${s} #g-mar stop:nth-child(1){stop-color:${o.f[0]}}${s} #g-mar stop:nth-child(2){stop-color:${o.f[1]}}${s} #g-mar stop:nth-child(3){stop-color:${o.f[2]}}${s} .boardwrap{background:${o.f[2]}}`}}},
estancia:{n:'EstanciAR',e:'🐎',
  logros:[
    {id:'cosecha1',e:'🌾',n:'Primera cosecha',d:'Cosechá algo.',k:'cosechas'},
    {id:'cosecha100',e:'🚜',n:'Chacarero',d:'Cosechá 100 veces.',k:'cosechas',m:100},
    {id:'junta200',e:'🥛',n:'Tambero',d:'Juntá lo que producen tus animales 200 veces.',k:'juntar',m:200},
    {id:'obras',e:'🔨',n:'Constructor',d:'Comprá o construí 30 cosas.',k:'compras',m:30},
    {id:'malon1',e:'⚔️',n:'Primer malón',d:'Ganá un malón.',k:'malones'},
    {id:'malon25',e:'🐎',n:'Malonero',d:'Ganá 25 malones.',k:'malones',m:25},
    {id:'tres',e:'⭐',n:'Tres estrellas',d:'Hacé un malón de 3 estrellas.',k:'tres'},
    {id:'aguante',e:'🛡️',n:'Aguante',d:'Rechazá un malón de otro jugador.',k:'aguantes'},
    {id:'nivel5',e:'🏡',n:'Estancia en marcha',d:'Llevá tu estancia a nivel 5.',k:'nivel',m:5,marca:true},
    {id:'nivel10',e:'🏰',n:'Gran estancia',d:'Llevá tu estancia a nivel 10.',k:'nivel',m:10,marca:true},
    {id:'pinta',e:'🤠',n:'Pinta de gaucho',d:'Vestí a tu personaje.',k:'pinta'},
    {id:'mascota',e:'🐾',n:'Compañero fiel',d:'Comprá una mascota.',k:'mascotas'},
    {id:'mimos50',e:'💛',n:'Malcriador',d:'Cuidá a tu mascota 50 veces.',k:'mimos',m:50},
    {id:'pedidos10',e:'📜',n:'Buen vecino',d:'Entregá 10 pedidos de los vecinos.',k:'pedidos',m:10},
    {id:'racha7',e:'🧰',n:'Siete de siete',d:'Abrí el cofre del día 7 días seguidos.',k:'racha',m:7,marca:true},
    {id:'latifundio',e:'🗺️',n:'Latifundista',d:'Ampliá tu campo a 24×24.',k:'casco',m:7,marca:true},
    {id:'visitas5',e:'🎸',n:'Casa de puertas abiertas',d:'Recibí 5 visitas.',k:'visitas',m:5},
    {id:'feria',e:'🎪',n:'De feria',d:'Comprá algo en la feria del fin de semana.',k:'feria'},
    {id:'mejoras',e:'⚒️',n:'Fortificado',d:'Mejorá defensas 5 veces.',k:'mejoras',m:5},
    {id:'anfitrion',e:'🏡',n:'Anfitrión',d:'Recibí en vivo la visita de otro jugador.',k:'anfitrion'},
    {id:'visitante',e:'👀',n:'De visita',d:'Visitá en vivo la estancia de otro jugador.',k:'visite'},
    {id:'payador',e:'🎸',n:'Payador',d:'Tocá la guitarra 5 veces en el rincón del guitarrero.',k:'guitarreadas',m:5},
    {id:'firmas',e:'✍️',n:'Firmón',d:'Firmá el libro de visitas de 3 estancias.',k:'firmas',m:3},
    {id:'semana',e:'📅',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'c',k:'cosechas',v:[10,20],t:n=>`Cosechá ${n} veces`,xp:50},
    {id:'j',k:'juntar',v:[15,25],t:n=>`Juntá lo de tus animales ${n} veces`,xp:45},
    {id:'m',k:'malones',v:[1,3],t:n=>n===1?'Ganá un malón':`Ganá ${n} malones`,xp:60},
    {id:'o',k:'compras',v:[2,4],t:n=>`Comprá o construí ${n} cosas`,xp:45},
    {id:'e',k:'estrellas',v:[3,6],t:n=>`Juntá ${n} estrellas en malones`,xp:55},
    {id:'p',k:'pedidos',v:[2,4],t:n=>`Entregá ${n} pedidos de los vecinos`,xp:50}],
  ap:{}},
pampa:{n:'La Gran Pampa',e:'🗺️',
  logros:[
    {id:'sumado',e:'🗺️',n:'A la pampa',d:'Sumate a una semana.',k:'semanas_jugadas'},
    {id:'sumado8',e:'🧭',n:'Baqueano',d:'Jugá 8 semanas.',k:'semanas_jugadas',m:8},
    {id:'paraje',e:'🚩',n:'Primer paraje',d:'Reclamá un paraje.',k:'parajes'},
    {id:'parajes50',e:'🏕️',n:'Poblador',d:'Reclamá 50 parajes.',k:'parajes',m:50},
    {id:'cruce',e:'⚔️',n:'Primer cruce',d:'Ganá un cruce.',k:'cruces'},
    {id:'cruces10',e:'🛡️',n:'Caudillo',d:'Ganá 10 cruces.',k:'cruces',m:10},
    {id:'podio',e:'🥉',n:'Al podio',d:'Terminá una semana entre los 3 primeros.',k:'podios'},
    {id:'copa',e:'🏆',n:'Dueño de la pampa',d:'Ganá una semana.',k:'copas'}],
  retos:[],ap:{}},
// Solitarios (v62): SudokAR y SolitARio. No son ranked: dan XP y nivel, logros, retos y apariencias.
sudoku:{n:'SudokAR',e:'🧩',
  logros:[
    {id:'primera',e:'🧩',n:'Primer sudoku',d:'Resolvé un sudoku.',k:'ganadas'},
    {id:'normal',e:'✏️',n:'Le agarraste la mano',d:'Resolvé uno en Normal.',k:'gan_normal'},
    {id:'dificil',e:'🧠',n:'Cabeza fría',d:'Resolvé uno en Difícil.',k:'gan_dificil'},
    {id:'experto',e:'🎓',n:'Experto',d:'Resolvé uno en Experto.',k:'gan_experto'},
    {id:'impecable',e:'🌟',n:'Impecable',d:'Resolvé uno sin errores ni pistas.',k:'limpios'},
    {id:'rapido',e:'⚡',n:'De taquito',d:'Resolvé uno Fácil en menos de 5 minutos.',k:'rapido_facil'},
    {id:'relampago',e:'⏱️',n:'Relámpago',d:'Resolvé uno Normal en menos de 8 minutos.',k:'rapido_normal'},
    {id:'lapiz',e:'📝',n:'Lápiz y papel',d:'Resolvé 10 sudokus usando notas.',k:'con_notas',m:10},
    {id:'dias7',e:'📅',n:'Uno por día',d:'Hacé 7 sudokus del día.',k:'dias',m:7},
    {id:'cuaderno',e:'📒',n:'Cuaderno lleno',d:'Resolvé 25 sudokus.',k:'ganadas',m:25},
    {id:'semana',e:'🗓️',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'g',k:'ganadas',v:[2,3,4],t:n=>`Resolvé ${n} sudokus`,xp:40},
    {id:'n',k:'gan_nd',v:[1,2],t:n=>n===1?'Resolvé uno en Normal o más difícil':`Resolvé ${n} en Normal o más difícil`,xp:50},
    {id:'d',k:'gan_de',v:[1],t:()=>'Resolvé uno en Difícil o Experto',xp:70},
    {id:'l',k:'limpios',v:[1,2],t:n=>n===1?'Resolvé uno sin errores ni pistas':`Resolvé ${n} sin errores ni pistas`,xp:50},
    {id:'i',k:'dias',v:[2,3],t:n=>`Hacé ${n} sudokus del día`,xp:45}],
  ap:{
    tema:{n:'Hoja',op:[
      {id:'papel',n:'Papel',sw:'#f4ecdc'},
      {id:'celeste',n:'Cuaderno celeste',sw:'#e3eef4',lv:2,v:['#e9f2f6','#d9e6ee','#a9bfcc','#2c4a5e','#1f2f3b','#1f6aa8','#5d7282','#f6dc8a','#d6e4ec','#bfe0ee']},
      {id:'pizarra',n:'Pizarrón',sw:'#2c3a33',lv:4,v:['#2c3a33','#26332c','#4c5f54','#c9d8cc','#f1f3ea','#f6d77a','#a9bcae','#5c6a3a','#35473d','#3f5f52']},
      {id:'noche',n:'De noche',sw:'#1b2130',lv:6,v:['#1d2433','#182030','#3a465c','#7c8db0','#dfe6f5','#8fc4ff','#8f9bb5','#4b4220','#232c3e','#2b3d58']},
      {id:'oro',n:'Tinta de oro',sw:'#2a2118',logro:'experto',v:['#2a2118','#221a12','#5e4a2c','#c9a45a','#f2e3bf','#f0c75e','#b39b74','#5a4320','#33281c','#4a3a1c']}],
      css:(o,s)=>`${s} body{--paper:${o.v[0]};--paper2:${o.v[1]};--grid:${o.v[2]};--grid2:${o.v[3]};--dado:${o.v[4]};--tinta:${o.v[5]};--nota:${o.v[6]};--sel:${o.v[7]};--zona:${o.v[8]};--mismo:${o.v[9]}}`}}},
solitario:{n:'SolitARio',e:'🂡',
  logros:[
    {id:'primera',e:'🂡',n:'Primera ganada',d:'Ganá un solitario.',k:'ganadas'},
    {id:'tres',e:'3️⃣',n:'De a tres',d:'Ganá robando de a 3.',k:'gan_3'},
    {id:'limpio',e:'✨',n:'Sin mirar atrás',d:'Ganá sin deshacer.',k:'limpios'},
    {id:'rapido',e:'⚡',n:'Mano rápida',d:'Ganá en menos de 3 minutos.',k:'rapido'},
    {id:'pocos',e:'🎯',n:'Justito',d:'Ganá con menos de 120 movidas.',k:'pocos'},
    {id:'racha',e:'🔥',n:'Racha',d:'Ganá 3 seguidas.',k:'racha',m:3,marca:true},
    {id:'diez',e:'🃏',n:'Paciente',d:'Ganá 10 partidas.',k:'ganadas',m:10},
    {id:'dias7',e:'📅',n:'Una por día',d:'Ganá 7 partidas del día.',k:'dias',m:7},
    {id:'cincuenta',e:'👑',n:'Paciencia de santo',d:'Ganá 50 partidas.',k:'ganadas',m:50},
    {id:'semana',e:'🗓️',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'g',k:'ganadas',v:[2,3,5],t:n=>`Ganá ${n} partidas`,xp:45},
    {id:'t',k:'gan_3',v:[1,2],t:n=>n===1?'Ganá una robando de a 3':`Ganá ${n} robando de a 3`,xp:60},
    {id:'l',k:'limpios',v:[1,2],t:n=>n===1?'Ganá una sin deshacer':`Ganá ${n} sin deshacer`,xp:50},
    {id:'d',k:'dias',v:[2,3],t:n=>`Ganá ${n} partidas del día`,xp:45},
    {id:'r',k:'rapido5',v:[1,2],t:n=>n===1?'Ganá una en menos de 5 minutos':`Ganá ${n} en menos de 5 minutos`,xp:50}],
  ap:{
    pano:{n:'Paño',op:[
      {id:'verde',n:'Verde de club',sw:'#215538'},
      {id:'azul',n:'Azul',sw:'#1f3f5f',lv:2,f:['#2b5379','#1f3f5f','#142a40']},
      {id:'bordo',n:'Bordó',sw:'#4f1f26',lv:4,f:['#69303a','#4f1f26','#36141a']},
      {id:'gris',n:'Grafito',sw:'#2f343a',lv:6,f:['#40464e','#2f343a','#1f2327']},
      {id:'noche',n:'Medianoche',sw:'#1e1a33',logro:'diez',f:['#2c2647','#1e1a33','#131022']}],
      css:(o,s)=>`${s} body{--f0:${o.f[0]};--f1:${o.f[1]};--f2:${o.f[2]}}`},
    dorso:{n:'Dorso de las cartas',op:[
      {id:'bordo',n:'Bordó',sw:'#7a2433'},
      {id:'azul',n:'Azul',sw:'#24497a',lv:3,f:['#24497a','#183459','#e3d8bd']},
      {id:'verde',n:'Verde',sw:'#2f6a45',lv:5,f:['#2f6a45','#214d31','#e3d8bd']},
      {id:'oro',n:'Negro y oro',sw:'#1c1a16',logro:'cincuenta',f:['#24211b','#14120e','#d9b25a']}],
      css:(o,s)=>`${s} body{--b0:${o.f[0]};--b1:${o.f[1]};--b2:${o.f[2]}}`}}},
buscaminas:{n:'BuscaminAR',e:'💣',
  logros:[
    {id:'primera',e:'💣',n:'Potrero limpio',d:'Ganá un buscaminas.',k:'ganadas'},
    {id:'inter',e:'🌾',n:'Medio campo',d:'Ganá uno en Intermedio.',k:'gan_intermedio'},
    {id:'experto',e:'🧨',n:'Desactivador',d:'Ganá uno en Experto.',k:'gan_experto'},
    {id:'rapido',e:'⚡',n:'Rayo',d:'Ganá uno Principiante en menos de 20 segundos.',k:'rapido_p'},
    {id:'galope',e:'🏇',n:'Al galope',d:'Ganá uno Intermedio en menos de 2 minutos.',k:'rapido_i'},
    {id:'sinband',e:'🤠',n:'Sin banderas',d:'Ganá uno sin poner ni una bandera.',k:'sin_band'},
    {id:'solito',e:'✨',n:'Solito',d:'Ganá uno Intermedio o Experto sin pistas.',k:'limpios_ie'},
    {id:'racha',e:'🔥',n:'Racha',d:'Ganá 5 seguidas.',k:'racha',m:5,marca:true},
    {id:'dias7',e:'📅',n:'Uno por día',d:'Limpiá 7 buscaminas del día.',k:'dias',m:7},
    {id:'cincuenta',e:'👑',n:'Ingeniero de campo',d:'Ganá 50 buscaminas.',k:'ganadas',m:50},
    {id:'semana',e:'🗓️',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'g',k:'ganadas',v:[3,5],t:n=>`Ganá ${n} buscaminas`,xp:40},
    {id:'i',k:'gan_ie',v:[1,2],t:n=>n===1?'Ganá uno en Intermedio o Experto':`Ganá ${n} en Intermedio o Experto`,xp:55},
    {id:'e',k:'gan_experto',v:[1],t:()=>'Ganá uno en Experto',xp:70},
    {id:'d',k:'dias',v:[2,3],t:n=>`Limpiá ${n} buscaminas del día`,xp:45},
    {id:'s',k:'sin_pistas',v:[2,3],t:n=>`Ganá ${n} sin usar pistas`,xp:45}],
  ap:{
    campo:{n:'Potrero',op:[
      {id:'pasto',n:'Pasto',sw:'#6fae4f'},
      {id:'clasico',n:'Clásico',sw:'#c0c0c0',lv:2,v:['#c0c0c0','#bababa','#ffffff','#7b7b7b','#d4d4d4','#cfcfcf','#a6a6a6']},
      {id:'nieve',n:'Nevado',sw:'#dfe9f2',lv:4,v:['#cfe0ee','#c3d7e8','#f4f9fd','#8aa6bd','#f7f9fb','#eef2f6','#c9d4de']},
      {id:'noche',n:'De noche',sw:'#34445e',lv:6,v:['#34445e','#2e3d55','#4e6284','#1c2638','#18202c','#1b2431','#2a3546'],nc:['#7fb2ff','#7ddc8a','#ff8a7a','#b9a2ff','#ffb36b','#6fe0d6','#e8e8e8','#9aa6b2']},
      {id:'oro',n:'Trigal dorado',sw:'#d9b25a',logro:'experto',v:['#d9b25a','#cfa64c','#f3d98f','#8a6a24','#f6ecd2','#efe2c2','#d6c08c']}],
      // (v72) los colores de los números van en «nc»: con «n» se pisaba el nombre y el CSS fallaba (no se veía ninguna).
      css:(o,s)=>`${s} body{--tp1:${o.v[0]};--tp2:${o.v[1]};--tpl:${o.v[2]};--tps:${o.v[3]};--ab1:${o.v[4]};--ab2:${o.v[5]};--abl:${o.v[6]}${Array.isArray(o.nc)?o.nc.map((c,i)=>`;--n${i+1}:${c}`).join(''):''}}`}}},
laberinto:{n:'LaberintAR',e:'🧉',
  logros:[
    {id:'primera',e:'🌾',n:'Primer recorrido',d:'Limpiá un mapa.',k:'limpios'},
    {id:'pulso',e:'🫡',n:'Pulso firme',d:'Limpiá un mapa sin perder ninguna vida.',k:'sin_morir'},
    {id:'mate',e:'🧉',n:'Mate justo',d:'Corré a los cuatro con un mismo mate.',k:'combo4'},
    {id:'baqueano',e:'🦊',n:'Baqueano',d:'Limpiá un mapa en Difícil.',k:'lim_dif'},
    {id:'torta',e:'🥯',n:'Tortas fritas',d:'Comé 10 tortas fritas (el bonus).',k:'bonus',m:10},
    {id:'vuelta',e:'🏇',n:'Vuelta de campo',d:'Limpiá los 10 mapas de una partida rápida.',k:'vuelta'},
    {id:'constancia',e:'📅',n:'Constancia',d:'Limpiá 7 laberintos del día (en días distintos).',k:'dias',m:7},
    {id:'cartografo',e:'🗺️',n:'Cartógrafo',d:'Limpiá las 15 etapas de la campaña.',k:'etapas',m:15},
    {id:'cielo',e:'✨',n:'Cielo completo',d:'Juntá las 45 estrellas de la campaña.',k:'estrellas',m:45},
    {id:'semana',e:'🗓️',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'l',k:'limpios',v:[3,5],t:n=>`Limpiá ${n} mapas`,xp:40},
    {id:'c',k:'capturas',v:[8,12],t:n=>`Corré a ${n} perseguidores con un mate`,xp:40},
    {id:'n',k:'sin_morir',v:[1,2],t:n=>n===1?'Limpiá un mapa sin perder vidas':`Limpiá ${n} mapas sin perder vidas`,xp:55},
    {id:'d',k:'dias',v:[2,3],t:n=>`Limpiá ${n} laberintos del día`,xp:45},
    {id:'b',k:'bonus',v:[2,3],t:n=>`Comé ${n} tortas fritas`,xp:35}],
  // Los dibuja el juego (canvas): acá van sólo para elegirlas, comprarlas y saber cuáles tenés. No cambian nada del juego.
  ap:{
    pj:{n:'Tu corredor',op:[
      {id:'semillero',n:'Semillero',sw:'#e8c45a'},
      {id:'panuelo',n:'Pañuelo rojo',sw:'#d9483b',logro:'primera'},
      {id:'boina',n:'Boina de campo',sw:'#22324a',lv:3},
      {id:'matero',n:'Mate viajero',sw:'#8a5a2b',lv:5},
      {id:'jacaranda',n:'Jacarandá',sw:'#b99be8',oro:120},
      {id:'fileteado',n:'Fileteado',sw:'#2a6b3a',oro:300},
      {id:'noche',n:'Noche pampeana',sw:'#3d4f7a',oro:800},
      {id:'poncho',n:'Poncho de fiesta',sw:'#b8402e',logro:'pulso'},
      {id:'luciernaga',n:'Luciérnaga',sw:'#d6f27a',logro:'cielo'}],
      css:()=>''},
    tema:{n:'Tablero',op:[
      {id:'campo',n:'Arcade de campo',sw:'#79c97b'},
      {id:'galpon',n:'Galpón ferroviario',sw:'#d98a52',lv:4},
      {id:'malvones',n:'Patio de malvones',sw:'#e07aa8',oro:120},
      {id:'faroles',n:'Noche de faroles',sw:'#f2c14e',oro:300},
      {id:'jacaranda',n:'Jacarandá en flor',sw:'#a98be8',lv:10},
      {id:'cielo',n:'Cielo de pampa',sw:'#8fd0ff',logro:'constancia'}],
      css:()=>''}}},
ajedrez:{n:'AjedrezAR',e:'♟️',
  logros:[
    {id:'primera',e:'♟️',n:'Primera partida',d:'Terminá una partida.',k:'partidas'},
    {id:'gane1',e:'🏆',n:'Primera victoria',d:'Ganá una partida.',k:'ganadas'},
    {id:'mate',e:'👑',n:'Jaque mate',d:'Ganá dando jaque mate.',k:'mates'},
    {id:'dificil',e:'🦊',n:'Más vivo que la compu',d:'Ganale a la compu en Difícil.',k:'ganadas_dif'},
    {id:'maestro',e:'🐲',n:'Le ganaste al Maestro',d:'Ganale a la compu en Maestro.',k:'gan_maestro'},
    {id:'amigo',e:'🤝',n:'Mano a mano',d:'Ganale a alguien de verdad.',k:'ganadas_online'},
    {id:'cafe',e:'☕',n:'Ajedrez de café',d:'Terminá 5 partidas distendidas.',k:'part_dist',m:5},
    {id:'cartero',e:'📮',n:'Por correspondencia',d:'Ganá una partida distendida.',k:'gan_dist'},
    {id:'rayo',e:'⚡',n:'Rayo',d:'Ganá una partida de 3 minutos o menos.',k:'gan_blitz'},
    {id:'negras',e:'⬛',n:'Con las negras',d:'Ganá 10 partidas con negras.',k:'gan_negras',m:10},
    {id:'corona',e:'✨',n:'Coronación',d:'Llevá un peón hasta el final y coronalo.',k:'corona'},
    {id:'mate20',e:'⏱️',n:'Mate rápido',d:'Dá mate en 20 jugadas o menos.',k:'mate20'},
    {id:'tablas',e:'🫱',n:'Tablas honrosas',d:'Hacé tablas 5 veces.',k:'tablas',m:5},
    {id:'veinte',e:'🎓',n:'Gran maestro de barrio',d:'Ganá 25 partidas.',k:'ganadas',m:25},
    {id:'semana',e:'📅',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'p',k:'partidas',v:[3,5],t:n=>`Jugá ${n} partidas`,xp:40},
    {id:'g',k:'ganadas',v:[2,3],t:n=>`Ganá ${n} partidas`,xp:60},
    {id:'m',k:'mates',v:[1,2],t:n=>n===1?'Ganá una dando jaque mate':`Ganá ${n} dando jaque mate`,xp:55},
    {id:'n',k:'ganadas_nd',v:[1,2],t:n=>n===1?'Ganale a la compu en Normal o más':`Ganale ${n} veces a la compu en Normal o más`,xp:55},
    {id:'c',k:'corona',v:[1,2],t:n=>n===1?'Coroná un peón':`Coroná ${n} peones`,xp:45},
    {id:'d',k:'jug_dist',v:[5,10],t:n=>`Jugá ${n} jugadas en partidas distendidas`,xp:40}],
  ap:{
    tablero:{n:'Tablero',op:[
      {id:'madera',n:'Madera',sw:'#a8784f'},
      {id:'marmol',n:'Mármol',sw:'#9aa1a8',lv:2,v:['#e9e7e2','#9aa1a8']},
      {id:'pano',n:'Paño de club',sw:'#6f8f5a',lv:3,v:['#e8ead2','#6f8f5a']},
      {id:'celeste',n:'Celeste y blanco',sw:'#8fb8d6',lv:5,v:['#f3f7f9','#8fb8d6']},
      {id:'noche',n:'De noche',sw:'#4a5468',lv:7,v:['#c9cdd8','#4a5468']},
      {id:'oro',n:'Ébano y oro',sw:'#3a2a1c',logro:'maestro',v:['#e8d29a','#3a2a1c']}],
      css:(o,s)=>`${s} body{--sq-l:${o.v[0]};--sq-d:${o.v[1]}}`},
    piezas:{n:'Piezas',op:[
      {id:'marfil',n:'Marfil y ébano',sw:'#f7f0e2'},
      {id:'madera',n:'Madera',sw:'#d9b47a',lv:2,v:['#e6c891','#3a2412','#3a2412','#6b3f22','#26150a','#f0d9b0']},
      {id:'bronce',n:'Plata y bronce',sw:'#c9d0d8',lv:4,v:['#dfe4ea','#2a3038','#2a3038','#9a5b2e','#3e220e','#f2d7b6']},
      {id:'celeste',n:'Celeste y negro',sw:'#9fd0f0',lv:6,v:['#bfe2f7','#173246','#173246','#1b1d22','#000000','#9fd0f0']},
      {id:'oro',n:'Oro',sw:'#f1cf6a',logro:'veinte',v:['#f3d77a','#5a3d10','#5a3d10','#2a2015','#0c0906','#f1cf6a']}],
      css:(o,s)=>`${s} body{--pw:${o.v[0]};--pws:${o.v[1]};--pwd:${o.v[2]};--pb:${o.v[3]};--pbs:${o.v[4]};--pbd:${o.v[5]}}`}}},
invasores:{n:'InvasorAR',e:'👾',   // v73
  logros:[
    {id:'primera',e:'👾',n:'Primer patrullaje',d:'Terminá una partida.',k:'partidas'},
    {id:'aprendiz',e:'🎓',n:'Cadete',d:'Completá el tutorial.',k:'aprendiz'},
    {id:'gane1',e:'🏆',n:'Defensor de la llanura',d:'Ganá una partida: completá el Arcade o el desafío del día, o ganá un duelo.',k:'ganadas'},
    {id:'centinela',e:'🛸',n:'Abajo el Centinela',d:'Derribá al Centinela.',k:'centinela'},
    {id:'nodriza',e:'🌑',n:'Cayó la Nodriza',d:'Derribá a la Nodriza.',k:'nodriza'},
    {id:'noche',e:'🌙',n:'Defensor de la noche',d:'Completá el Arcade en Normal o Experto sin perder ninguna vida.',k:'limpio'},
    {id:'experta',e:'🎖️',n:'Piloto experto',d:'Completá el Arcade en Experto.',k:'gan_experta'},
    {id:'racha',e:'🔥',n:'Racha ×4',d:'Llegá a ×4 en la cadena (18 bajas seguidas sin dejarla caer).',k:'max_combo',m:4,marca:true},
    {id:'racha8',e:'💥',n:'Cadena ×8',d:'Llegá a ×8 en la cadena (42 bajas seguidas).',k:'max_combo',m:8,marca:true},
    {id:'perfecto',e:'⭐',n:'Bonus perfecto',d:'Bajá a todos los dorados de una oleada bonus.',k:'perfectos'},
    {id:'duelo',e:'⚔️',n:'Duelo ganado',d:'Ganale un duelo a alguien de verdad.',k:'ganadas_online'},
    {id:'expedicion',e:'♾️',n:'Expedición larga',d:'Llegá a 15 oleadas limpias en Resistencia.',k:'olas_res',m:15,marca:true},
    {id:'contrabando',e:'📦',n:'Contrabandista',d:'Bajá 10 naves de suministros.',k:'suministros',m:10},
    {id:'muralla',e:'🛡️',n:'Muralla',d:'Atajá 50 tiros con el escudo.',k:'escudos',m:50},
    {id:'chatarrero',e:'🔧',n:'Chatarrero',d:'Derribá 500 invasores.',k:'bajas',m:500},
    {id:'centinela5',e:'🛰️',n:'Taller en órbita',d:'Derribá al Centinela 5 veces.',k:'centinela',m:5},
    {id:'gane10',e:'🦫',n:'Carpincho estelar',d:'Ganá 10 partidas.',k:'ganadas',m:10},
    {id:'constancia',e:'📅',n:'Constancia',d:'Jugá 5 desafíos del día (en días distintos).',k:'dias',m:5},
    {id:'desarmadero',e:'🏭',n:'Desarmadero',d:'Derribá 3000 invasores.',k:'bajas',m:3000},
    {id:'semana',e:'🗓️',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'p',k:'partidas',v:[3,5],t:n=>`Jugá ${n} partidas`,xp:40},
    {id:'o',k:'oleadas',v:[8,12],t:n=>`Limpiá ${n} oleadas`,xp:45},
    {id:'b',k:'bajas',v:[150,250],t:n=>`Derribá ${n} invasores`,xp:45},
    {id:'s',k:'suministros',v:[2,4],t:n=>`Bajá ${n} naves de suministros`,xp:40},
    {id:'c',k:'centinela',v:[1,2],t:n=>n===1?'Derribá al Centinela':`Derribá al Centinela ${n} veces`,xp:55},
    {id:'e',k:'escudos',v:[5,10],t:n=>`Atajá ${n} tiros con el escudo`,xp:40},
    {id:'d',k:'dias',v:[1,2],t:n=>n===1?'Jugá el desafío del día':`Jugá ${n} desafíos del día`,xp:45}],
  // Las dibuja el juego (canvas): la nave, el disparo y el fondo cambian sólo cómo se ven (el golpe y el tiro son los mismos).
  ap:{
    nave:{n:'Nave',op:[
      {id:'chispa',n:'Chispa',sw:'#e9f6ff'},
      {id:'lata',n:'Nave de lata',sw:'#c9ced3',lv:2},
      {id:'tractor',n:'Tractor orbital',sw:'#d9433b',lv:5},
      {id:'carpincho',n:'Carpincho estelar',sw:'#a8743e',logro:'gane10'},
      {id:'mate',n:'Mate volador',sw:'#7a9a3a',oro:300},
      {id:'faro',n:'Faro de la noche',sw:'#1c2a44',oro:800},
      {id:'dorada',n:'Chispa dorada',sw:'#ffd36b',lv:10}],css:()=>''},
    tiro:{n:'Disparo',op:[
      {id:'celeste',n:'Celeste',sw:'#7ce9e5'},
      {id:'ambar',n:'Ámbar de alto contraste',sw:'#ffb347',lv:3},
      {id:'verde',n:'Verde',sw:'#7ddc5a',oro:120},
      {id:'violeta',n:'Violeta',sw:'#b97cff',lv:20},
      {id:'arcoiris',n:'Arcoíris',sw:'linear-gradient(90deg,#ff6a5c,#ffd36b,#7ddc5a,#7ce9e5,#b97cff)',oro:800}],css:()=>''},
    fondo:{n:'Fondo',op:[
      {id:'molino',n:'Noche de molino',sw:'#1d2550'},
      {id:'taller',n:'Taller en órbita',sw:'#141a2c',logro:'centinela5'},
      {id:'aurora',n:'Aurora pampeana',sw:'linear-gradient(180deg,#0a1a2a,#2a8a6a,#0f2a35)',lv:8},
      {id:'tormenta',n:'Tormenta de verano',sw:'#1b1f2b',oro:300}],css:()=>''}}},
ludo:{n:'LudAR',e:'🎲',
  logros:[
    {id:'primera',e:'🎲',n:'Primera partida',d:'Terminá una partida.',k:'partidas'},
    {id:'gane1',e:'🏆',n:'Primera victoria',d:'Ganá una partida.',k:'ganadas'},
    {id:'dificil',e:'🧠',n:'Más vivo que la compu',d:'Ganale a la compu en Difícil.',k:'ganadas_dif'},
    {id:'amigo',e:'🤝',n:'Con amigos',d:'Ganá una partida en línea con gente de verdad.',k:'ganadas_online'},
    {id:'cuatro',e:'👥',n:'Contra todos',d:'Ganá una partida de 4, todos contra todos.',k:'ganadas_4'},
    {id:'equipo',e:'🫂',n:'Buena yunta',d:'Ganá una partida 2 contra 2.',k:'ganadas_eq'},
    {id:'limpio',e:'🛡️',n:'Intocable',d:'Ganá sin que te coman ninguna ficha.',k:'limpio'},
    {id:'cazador',e:'🎯',n:'Cazador',d:'Comé 4 fichas en una sola partida.',k:'max_comidas',m:4,marca:true},
    {id:'comilon',e:'🍖',n:'Comilón',d:'Comé 50 fichas.',k:'comidas',m:50},
    {id:'llegadas',e:'🏁',n:'Puerto seguro',d:'Meté 100 fichas en la meta.',k:'llegadas',m:100},
    {id:'seises',e:'⚅',n:'Mano de seis',d:'Sacá 100 seises.',k:'seises',m:100},
    {id:'gane15',e:'👑',n:'Patrón del ludo',d:'Ganá 15 partidas.',k:'ganadas',m:15},
    {id:'semana',e:'📅',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'p',k:'partidas',v:[2,3],t:n=>`Jugá ${n} partidas`,xp:40},
    {id:'g',k:'ganadas',v:[1,2],t:n=>n===1?'Ganá una partida':`Ganá ${n} partidas`,xp:60},
    {id:'c',k:'comidas',v:[5,8],t:n=>`Comé ${n} fichas`,xp:45},
    {id:'l',k:'llegadas',v:[8,12],t:n=>`Meté ${n} fichas en la meta`,xp:45},
    {id:'s',k:'sacadas',v:[8,12],t:n=>`Sacá ${n} fichas de la base`,xp:40},
    {id:'x',k:'seises',v:[10,15],t:n=>`Sacá ${n} seises`,xp:40},
    {id:'n',k:'ganadas_nd',v:[1,2],t:n=>n===1?'Ganale a la compu en Normal o Difícil':`Ganale ${n} veces a la compu en Normal o Difícil`,xp:55}],
  ap:{
    tablero:{n:'Tablero',op:[
      {id:'carton',n:'Cartón pintado',sw:'#f4ecda'},
      {id:'madera',n:'Madera',sw:'#d9b98a',lv:2,v:['#ecd6ab','#a8804c','#6b4426','#3f2714','#dcc08e','#f3e3c2','#9a7346']},
      {id:'pampa',n:'Pasto de la pampa',sw:'#dfe9c8',lv:4,v:['#e3edcc','#a3b986','#3d5a2e','#24391a','#d4e2b4','#f1f6e4','#8ea86c']},
      {id:'pizarra',n:'Pizarra',sw:'#3a444e',lv:6,v:['#3a444e','#56636f','#1d242a','#11161a','#4a5561','#2c343c','#7d8a96']},
      {id:'oro',n:'Marfil y oro',sw:'#f3e2a8',logro:'gane15',v:['#fbf3dc','#c9a54a','#1c1a16','#0d0c0a','#f3e2a8','#fff8e6','#c9a54a']}],
      css:(o,s)=>`${s}{--tb-casilla:${o.v[0]};--tb-raya:${o.v[1]};--tb-marco:${o.v[2]};--tb-marco2:${o.v[3]};--tb-centro:${o.v[4]};--tb-base-in:${o.v[5]};--tb-estrella:${o.v[6]}}`},
    fichas:{n:'Fichas',op:[
      {id:'clasicas',n:'Clásicas',sw:'#d6453a'},
      {id:'brillo',n:'Con brillo',sw:'#ff6a5c',lv:3,css:'.pz .brillo{fill:rgba(255,255,255,.8)}.pz .tapa{stroke:#fff;stroke-width:.09}'},
      {id:'madera',n:'De madera',sw:'#a8754a',lv:5,css:'.pz .in{filter:sepia(.5) saturate(.85)}.pz .tapa{stroke:rgba(70,40,12,.6)}'},
      {id:'oro',n:'Con aro de oro',sw:'#f1cf6a',logro:'cazador',css:'.pz .tapa{stroke:#f1cf6a;stroke-width:.1}.pz .cuerpo{stroke:#8a6a1e}'},
      {id:'gemas',n:'Gemas',sw:'#7fd6ff',logro:'comilon',css:'.pz .cuerpo{stroke:rgba(255,255,255,.7);stroke-width:.08}.pz .tapa{fill:rgba(255,255,255,.35);stroke:#fff}.pz .brillo{fill:#fff}'}],
      css:(o,s)=>o.css.replace(/(^|\})\s*\./g,`$1${s} .`)}}},
// v90 · MarcAR y FortinAR no tenían logros (pedido del 10/11: «que todos los juegos tengan racha, leaderboard y etc»).
// Se cuentan solos con lo que el juego ya manda a RANGOS.premio (ganó / perdió, contra quién, dificultad), desde comun/rachas.js.
// «racha_dias» = la 🔥 de días seguidos jugando ese juego (comun/rachas.js la marca con LOGROS.marca).
marcar:{n:'MarcAR',e:'🎯',
  logros:[
    {id:'primera',e:'🎯',n:'Primer operativo',d:'Terminá una partida.',k:'partidas'},
    {id:'gane1',e:'🏆',n:'Misión cumplida',d:'Ganá una partida.',k:'ganadas'},
    {id:'dificil',e:'🧠',n:'Más vivo que los bots',d:'Ganá contra la compu en Difícil.',k:'ganadas_dif'},
    {id:'online',e:'🤝',n:'Escuadra de verdad',d:'Ganá una partida en línea con personas.',k:'ganadas_online'},
    {id:'gane10',e:'🎖️',n:'Veterano',d:'Ganá 10 partidas.',k:'ganadas',m:10},
    {id:'gane50',e:'⭐',n:'Comandante',d:'Ganá 50 partidas.',k:'ganadas',m:50},
    {id:'habitue',e:'🧉',n:'De la casa',d:'Jugá 50 partidas.',k:'partidas',m:50},
    {id:'racha3',e:'🔥',n:'Tres días al hilo',d:'Jugá 3 días seguidos.',k:'racha_dias',m:3,marca:true},
    {id:'racha7',e:'🔥',n:'Semana de servicio',d:'Jugá 7 días seguidos.',k:'racha_dias',m:7,marca:true},
    {id:'semana',e:'📅',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'p',k:'partidas',v:[3,5],t:n=>`Jugá ${n} partidas`,xp:40},
    {id:'g',k:'ganadas',v:[2,3],t:n=>`Ganá ${n} partidas`,xp:60},
    {id:'n',k:'ganadas_nd',v:[1,2],t:n=>n===1?'Ganá contra la compu en Normal o Difícil':`Ganá ${n} veces contra la compu en Normal o Difícil`,xp:55}]},
fortinar:{n:'FortinAR',e:'🏰',
  logros:[
    {id:'primera',e:'🏰',n:'Primer fortín',d:'Terminá una partida.',k:'partidas'},
    {id:'gane1',e:'🏆',n:'Fortín en pie',d:'Ganá una partida.',k:'ganadas'},
    {id:'dificil',e:'🧠',n:'Estratega',d:'Ganale a la compu en Difícil.',k:'ganadas_dif'},
    {id:'online',e:'🤝',n:'Frente a frente',d:'Ganale una partida en línea a alguien de verdad.',k:'ganadas_online'},
    {id:'gane10',e:'🎖️',n:'Comandante de frontera',d:'Ganá 10 partidas.',k:'ganadas',m:10},
    {id:'gane25',e:'⭐',n:'Señor de la frontera',d:'Ganá 25 partidas.',k:'ganadas',m:25},
    {id:'habitue',e:'🧉',n:'Fortinero',d:'Jugá 30 partidas.',k:'partidas',m:30},
    {id:'racha3',e:'🔥',n:'Tres días al hilo',d:'Jugá 3 días seguidos.',k:'racha_dias',m:3,marca:true},
    {id:'racha7',e:'🔥',n:'Guardia de la semana',d:'Jugá 7 días seguidos.',k:'racha_dias',m:7,marca:true},
    {id:'semana',e:'📅',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'p',k:'partidas',v:[2,3],t:n=>`Jugá ${n} partidas`,xp:45},
    {id:'g',k:'ganadas',v:[1,2],t:n=>n===1?'Ganá una partida':`Ganá ${n} partidas`,xp:60},
    {id:'n',k:'ganadas_nd',v:[1,2],t:n=>n===1?'Ganale a la compu en Normal o Difícil':`Ganale ${n} veces a la compu en Normal o Difícil`,xp:55}]},
pool:{n:'PoolAR',e:'🎱',
  logros:[
    {id:'primera',e:'🎱',n:'Primera mesa',d:'Terminá una partida.',k:'partidas'},
    {id:'gane1',e:'🏆',n:'Primer triunfo',d:'Ganá una partida.',k:'ganadas'},
    {id:'aprendiz',e:'🎓',n:'Aprendiz del club',d:'Completá el tutorial.',k:'aprendiz'},
    {id:'seguidas',e:'🔥',n:'Tres al hilo',d:'Meté tres bolas tuyas en el mismo turno.',k:'seguidas3'},
    {id:'banda',e:'↩️',n:'Banda y adentro',d:'Meté una bola que antes pegó en una banda.',k:'banda_adentro'},
    {id:'negra',e:'🎱',n:'Negra cantada',d:'Ganá una de Bola 8 metiendo la 8 en la tronera cantada.',k:'negra'},
    {id:'dificil',e:'🧠',n:'Más vivo que la compu',d:'Ganale a la compu en Difícil.',k:'ganadas_dif'},
    {id:'amigo',e:'🤝',n:'Mano a mano',d:'Ganale una partida en línea a alguien de verdad.',k:'ganadas_online'},
    {id:'companeros',e:'👥',n:'Compañeros de club',d:'Ganá una partida de Dobles (2 contra 2).',k:'dobles_gan'},
    {id:'carambola',e:'⚪',n:'Primera carambola',d:'Hacé una carambola.',k:'carambolas'},
    {id:'tresbandas',e:'📐',n:'Tres bandas',d:'Hacé un punto en Tres bandas.',k:'tresbandas'},
    {id:'limpia',e:'✨',n:'Mesa limpia',d:'Ganá un rack sin que el otro llegue a tirar.',k:'limpia'},
    {id:'cincuenta',e:'🎯',n:'Buen pulso',d:'Meté 100 bolas (sin falta).',k:'embocadas',m:100},
    {id:'amigos5',e:'🧉',n:'Mate y charla',d:'Jugá 5 partidas en línea.',k:'online_part',m:5},
    {id:'gane25',e:'🥇',n:'Campeón del club',d:'Ganá 25 partidas.',k:'ganadas',m:25},
    {id:'gane50',e:'👑',n:'La mesa del campeón',d:'Ganá 50 partidas.',k:'ganadas',m:50},
    {id:'habitue',e:'🍺',n:'Habitué del boliche',d:'Jugá 50 partidas.',k:'partidas',m:50},
    {id:'semana',e:'📅',n:'Semana redonda',d:'Cumplí los 3 retos de una semana.',k:'semanas'}],
  retos:[
    {id:'p',k:'partidas',v:[3,5],t:n=>`Jugá ${n} partidas`,xp:40},
    {id:'g',k:'ganadas',v:[2,3],t:n=>`Ganá ${n} partidas`,xp:60},
    {id:'e',k:'embocadas',v:[15,25],t:n=>`Meté ${n} bolas sin falta`,xp:45},
    {id:'n',k:'ganadas_nd',v:[1,2],t:n=>n===1?'Ganale a la compu en Normal o Difícil':`Ganale ${n} veces a la compu en Normal o Difícil`,xp:55},
    {id:'c',k:'carambolas',v:[3,5],t:n=>`Hacé ${n} carambolas`,xp:45},
    {id:'s',k:'seguidas3',v:[1,2],t:n=>n===1?'Meté tres bolas en un mismo turno':`Meté tres bolas en un mismo turno ${n} veces`,xp:50},
    {id:'b',k:'banda_adentro',v:[1,3],t:n=>n===1?'Meté una bola de banda':`Meté ${n} bolas de banda`,xp:45}],
  // Paños y tacos: sólo cambian cómo se ven (pool/base.js los dibuja); todos juegan igual. Se destraban por nivel, por logro
  // o con oro (los que el documento del pool ponía con precio: común 120, especial 300, legendaria 800).
  ap:{
    pano:{n:'Paño de la mesa',op:[
      {id:'club',n:'Club verde',sw:'#226440'},
      {id:'azul',n:'Paño azul',sw:'#224f78',logro:'aprendiz'},
      {id:'boliche',n:'Boliche de campo',sw:'linear-gradient(90deg,#3a2a1c 0 22%,#2c552c 22% 78%,#3a2a1c 78%)',lv:4},
      {id:'jacaranda',n:'Jacarandá',sw:'#4b3a72',oro:120},
      {id:'ferroviario',n:'Galpón ferroviario',sw:'linear-gradient(90deg,#3a3a3c 0 22%,#3b4a52 22% 78%,#3a3a3c 78%)',oro:300},
      {id:'faroles',n:'Patio con faroles',sw:'linear-gradient(90deg,#7a4e28 0 22%,#1f5d5a 22% 78%,#7a4e28 78%)',oro:800},
      {id:'cielo',n:'Cielo pampeano',sw:'linear-gradient(90deg,#e0d6c2 0 22%,#3d78a6 22% 78%,#e0d6c2 78%)',lv:13},
      {id:'campeon',n:'Mesa del campeón',sw:'linear-gradient(90deg,#2a2118 0 22%,#641d29 22% 78%,#d9b25a 78%)',logro:'gane50'}],
      css:()=>''},
    taco:{n:'Taco',op:[
      {id:'club',n:'Club',sw:'linear-gradient(90deg,#f0dcb4 0 55%,#5a3a22 55%)'},
      {id:'criolla',n:'Madera criolla',sw:'linear-gradient(90deg,#f0dcb4 0 55%,#7a4a26 55%)',logro:'aprendiz'},
      {id:'guarda',n:'Guarda pampa',sw:'repeating-linear-gradient(135deg,#2d2a26 0 6px,#d9a441 6px 9px)',lv:3},
      {id:'jacaranda',n:'Jacarandá',sw:'linear-gradient(90deg,#f0dcb4 0 55%,#5e3a7a 55%)',lv:5},
      {id:'fileteado',n:'Fileteado',sw:'repeating-linear-gradient(90deg,#1f1c19 0 8px,#e0634f 8px 10px,#f1cf6a 10px 12px)',oro:120},
      {id:'noche',n:'Noche de campo',sw:'radial-gradient(circle at 30% 40%,#f3e3a0 0 2px,transparent 3px),radial-gradient(circle at 70% 60%,#f3e3a0 0 2px,transparent 3px),#16213a',oro:300},
      {id:'ferroviario',n:'Ferroviario',sw:'repeating-linear-gradient(90deg,#3a3a3c 0 10px,#d9a441 10px 14px)',oro:300},
      {id:'mate',n:'Mate y charla',sw:'repeating-linear-gradient(135deg,#4b6b2a 0 6px,#2c3f16 6px 9px)',logro:'amigos5'},
      {id:'carpincho',n:'Carpincho',sw:'radial-gradient(ellipse at 30% 50%,#5a4128 0 5px,transparent 6px),#8a6a44',logro:'banda'},
      {id:'campeon',n:'Campeón del club',sw:'repeating-linear-gradient(90deg,#141210 0 10px,#f1cf6a 10px 13px)',logro:'gane25'},
      {id:'estrellas',n:'Estrellas del sur',sw:'radial-gradient(circle at 25% 35%,#9fd0f0 0 2px,transparent 3px),radial-gradient(circle at 65% 65%,#fff 0 2px,transparent 3px),#1b3f6e',lv:15},
      {id:'fundador',n:'Fundador de la mesa',sw:'repeating-linear-gradient(90deg,#5e1f22 0 8px,#f1cf6a 8px 10px)',logro:'primera'}],
      css:()=>''}}}
};
/* ── v70: apariencias nuevas ──
   · Con «oro»: se compran con el oro de los juegos (común 120, especial 300, legendaria 800). Son sólo de pinta.
   · Con «lv» 10, 20 o 30: exclusivas por nivel de ese juego, no se venden.
   Las de siempre (por nivel o por logro) siguen gratis. Van al final de cada tipo para no mover las que ya había. */
const AP_V70={
  truco:{pano:[{id:'celeste',n:'Paño celeste',sw:'#2f5d73',oro:120,f:['#3d7590','#2f5d73','#214556']},{id:'malbec',n:'Malbec',sw:'#4a1830',oro:300,f:['#5e2140','#4a1830','#351022']},
      {id:'pulperia',n:'Mesa de pulpería',sw:'#6e4a2a',lv:10,f:['#8a6038','#6e4a2a','#4f341c']},{id:'tiento',n:'Tiento criollo',sw:'#3e2f22',lv:20,f:['#5a4430','#3e2f22','#2a2017']},{id:'gala',n:'Paño de gala',sw:'#14283a',lv:30,f:['#1d3a55','#14283a','#0b1824']}],
    dorso:[{id:'celeste',n:'Guarda celeste',sw:'#2a6f9a',oro:120,f:['#24618a','#2a6f9a','#f4f1e6']},{id:'bordooro',n:'Bordó y oro',sw:'#5e1a28',oro:300,f:['#4a1420','#5e1a28','#e0b553']},{id:'filete',n:'Fileteado porteño',sw:'#1d6b3a',oro:800,f:['#14110d','#1d6b3a','#f2c14e']}]},
  uno:{pano:[{id:'celeste',n:'Celeste',sw:'#2c6178',oro:120,f:['#3a7a94','#2c6178','#1e4556']},{id:'ciruela',n:'Ciruela',sw:'#45213f',oro:300,f:['#5a2d52','#45213f','#30162c']},
      {id:'cancha',n:'Cancha de club',sw:'#2a5a2e',lv:10,f:['#36703a','#2a5a2e','#1d4020']},{id:'arena',n:'Arena',sw:'#7a6440',lv:20,f:['#957b50','#7a6440','#5a492e']},{id:'aurora',n:'Aurora',sw:'#1d3f4a',lv:30,f:['#2a6a6a','#1d3f4a','#2a1d4a']}],
    dorso:[{id:'naranja',n:'Naranja',sw:'#a0461c',oro:120,f:['#a0461c','#6a2c10']},{id:'menta',n:'Menta',sw:'#2a8a74',oro:300,f:['#2a8a74','#175848']},{id:'galaxia',n:'Galaxia',sw:'#1a1240',oro:800,f:['#1a1240','#e0b553']}]},
  poblar:{mar:[{id:'caribe',n:'Mar caribe',sw:'#1a8796',oro:120,f:['#2fb3c2','#1a8796','#0e5a66']},{id:'tormenta',n:'Tormenta',sw:'#3c4a55',oro:300,f:['#5a6b78','#3c4a55','#232d35']},{id:'aurora',n:'Aurora austral',sw:'#1d5a73',oro:800,f:['#3fb08a','#1d5a73','#1a2350']},
      {id:'esmeralda',n:'Esmeralda',sw:'#14614f',lv:10,f:['#22866c','#14614f','#0b3f33']},{id:'rio',n:'Río de la Plata',sw:'#6b5a3a',lv:20,f:['#8c7650','#6b5a3a','#4a3e28']},{id:'abismo',n:'Abismo',sw:'#0d1a2e',lv:30,f:['#16304d','#0d1a2e','#060c18']}]},
  sudoku:{tema:[{id:'arena',n:'Arena',sw:'#f3e6cc',oro:120,v:['#f3e6cc','#ead9b8','#c9b48c','#6b5532','#3a2c18','#9a5a1e','#8a7656','#f3c96a','#e9dcc0','#f0d9a6']},
      {id:'menta',n:'Menta',sw:'#e6f4ee',oro:300,v:['#e6f4ee','#d6ece3','#9cc8b6','#2f5e4c','#1e3a30','#1f8a64','#5e8273','#f6dc8a','#d6ece3','#bfe8d6']},
      {id:'portena',n:'Noche porteña',sw:'#16233a',oro:800,v:['#16233a','#121d31','#2e4566','#8fb1e0','#eaf1fb','#ffd166','#9fb3cf','#5a4a1c','#1b2a44','#24406a']},
      {id:'rivadavia',n:'Cuaderno Rivadavia',sw:'#fbfaf4',lv:10,v:['#fbfaf4','#f2f0e6','#c7cbd6','#3d4a66','#20283a','#c23b3b','#7a8296','#ffe08a','#efeee4','#f6d6d6']},
      {id:'pergamino',n:'Pergamino',sw:'#efe3c4',lv:20,v:['#efe3c4','#e5d6b0','#b59f72','#5e4a26','#2e2414','#7a3b10','#8c7a58','#e8c070','#e2d3a8','#e6c98a']},
      {id:'jade',n:'Jade',sw:'#0f2a24',lv:30,v:['#0f2a24','#0c231e','#235246','#7fd0b4','#e6f6ef','#f2c14e','#86b3a3','#4f4a1a','#133229','#1d4a3e']}]},
  solitario:{pano:[{id:'celeste',n:'Celeste',sw:'#2a5f78',oro:120,f:['#387893','#2a5f78','#1c4356']},{id:'ciruela',n:'Ciruela',sw:'#47223f',oro:300,f:['#5d2e53','#47223f','#30162b']},
      {id:'casino',n:'Casino',sw:'#0f4a2a',lv:10,f:['#17603a','#0f4a2a','#08331c']},{id:'cuero',n:'Cuero',sw:'#5e4329',lv:20,f:['#7a5a3a','#5e4329','#46311d']},{id:'gala',n:'De gala',sw:'#14283a',lv:30,f:['#1d3a55','#14283a','#0b1824']}],
    dorso:[{id:'naranja',n:'Naranja',sw:'#a0461c',oro:120,f:['#a0461c','#6a2c10','#f1e3c4']},{id:'filete',n:'Fileteado',sw:'#1d6b3a',oro:800,f:['#14110d','#1d6b3a','#f2c14e']}]},
  buscaminas:{campo:[{id:'arena',n:'Médanos',sw:'#e3c993',oro:120,v:['#e3c993','#d8bb80','#f4e2b8','#a8884e','#f7efdc','#efe4c8','#d2bf94']},
      {id:'otono',n:'Otoño',sw:'#c7743a',oro:300,v:['#c7743a','#b8662e','#e59a5e','#7a3e16','#f6e8d6','#efdcc4','#d9bd9c']},
      {id:'lava',n:'Volcán',sw:'#3a1c1a',oro:800,v:['#3a1c1a','#321715','#5a2a24','#1a0c0b','#2a1a18','#24161a','#3a2624'],nc:['#ff9d5c','#ffd36b','#ff6a5c','#f29bd6','#ffb36b','#ffe0a0','#ffffff','#c9a0a0']},
      {id:'menta',n:'Menta',sw:'#8fd4b2',lv:10,v:['#8fd4b2','#82c9a6','#bdeed6','#4a8a6a','#f2fbf6','#e6f6ee','#bfdccc']},
      {id:'pizarra',n:'Pizarra',sw:'#56636f',lv:20,v:['#56636f','#4c5864','#76838f','#2c343c','#2a3138','#262c33','#3a434c'],nc:['#8fc4ff','#7ddc8a','#ff8a7a','#c7a5ff','#ffb36b','#6fe0d6','#e8e8e8','#9aa6b2']},
      {id:'aurora',n:'Aurora',sw:'#2a4a6a',lv:30,v:['#2a4a6a','#243f5c','#3f6a8f','#142638','#16202c','#131c27','#22303e'],nc:['#7fffd4','#a0ff7f','#ff9ad5','#c7a5ff','#ffd36b','#6fe0d6','#ffffff','#9aa6b2']}]},
  ajedrez:{tablero:[{id:'arena',n:'Arena',sw:'#b8935a',oro:120,v:['#f0e2c0','#b8935a']},{id:'menta',n:'Menta',sw:'#6fa58a',oro:300,v:['#e6f2ea','#6fa58a']},{id:'mate',n:'Calabaza y bombilla',sw:'#7a4a28',oro:800,v:['#efe0c4','#7a4a28']},
      {id:'coral',n:'Coral',sw:'#c46a5a',lv:10,v:['#f6e6e0','#c46a5a']},{id:'lavanda',n:'Lavanda',sw:'#8a76b8',lv:20,v:['#ece6f6','#8a76b8']},{id:'gala',n:'Oro y azabache',sw:'#1c1a16',lv:30,v:['#f2d98a','#1c1a16']}],
    piezas:[{id:'jade',n:'Jade y rubí',sw:'#bff0d8',oro:300,v:['#bff0d8','#1f5a44','#1f5a44','#7a2a22','#2a0e0a','#f0b8a8']}]},
  ludo:{tablero:[{id:'celeste',n:'Celeste',sw:'#9cc4dc',oro:120,v:['#eaf4fb','#9cc4dc','#1e4a66','#123246','#d6eaf6','#f6fbff','#6fa8c8']},
      {id:'otono',n:'Otoño',sw:'#d99a5e',oro:300,v:['#f6e6d2','#d99a5e','#6a3a16','#42230c','#efd2b0','#fff4e6','#b8743a']},
      {id:'patio',n:'Patio de baldosas',sw:'#c9b8a0',lv:10,v:['#efe6d8','#c9b8a0','#5a4a3a','#3a2e22','#e2d6c2','#faf4ea','#a8957a']},
      {id:'noche',n:'Noche de campo',sw:'#2c3a52',lv:20,v:['#2c3a52','#4a5a78','#11182a','#080c16','#3a4a66','#22304a','#8a9ac0']},
      {id:'dorado',n:'Dorado',sw:'#e8c46a',lv:30,v:['#fbf0d0','#e8c46a','#3a2a0c','#1a1206','#f3dc9a','#fff8e0','#c99a2a']}],
    fichas:[{id:'neon',n:'Neón',sw:'#7fffd4',oro:800,css:'.pz .cuerpo{stroke:#7fffd4;stroke-width:.1}.pz .tapa{stroke:#ff6ad5;stroke-width:.08}.pz .brillo{fill:#fff}'}]}
};
for(const [j,T] of Object.entries(AP_V70))for(const [tipo,L] of Object.entries(T)){const A=D[j]&&D[j].ap&&D[j].ap[tipo];if(!A)continue;for(const op of L)if(!A.op.some(x=>x.id===op.id))A.op.push(op);}
// Cada apariencia sabe de qué juego y tipo es (para comprarla con oro: «ap:juego:tipo:id»).
for(const [j,G] of Object.entries(D))for(const [tipo,A] of Object.entries(G.ap||{}))for(const op of A.op)op.k_='ap:'+j+':'+tipo+':'+op.id;
const ORDEN=['truco','uno','poblar','ajedrez','pool','ludo','estancia','pampa','sudoku','solitario','buscaminas','laberinto','invasores','marcar','fortinar'];
let OCULTOS=[];

/* ── Datos guardados ── */
function lunesAR(t=Date.now()){const d=new Date(t-3*3600e3),dow=d.getUTCDay(),m=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-((dow+6)%7)*864e5);return m.toISOString().slice(0,10);}
function load(){const o=ls.json(KEY,{});o.g=o.g||{};o.c=o.c||{};o.ap=o.ap||{};o.k=Array.isArray(o.k)?o.k:[];
  const w=lunesAR();if(!o.s||o.s.w!==w)o.s={w,c:{},h:{}};o.s.c=o.s.c||{};o.s.h=o.s.h||{};return o;}
function save(o){o.at=Date.now();ls.set(KEY,JSON.stringify(o));}
const cnt=(o,j)=>(o.c[j]=o.c[j]||{});
const tiene=(o,j,id)=>!!(o.g[j]&&o.g[j][id]);

/* ── Retos de la semana: los mismos para todos ── */
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let a=seed>>>0||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function retosDe(j,w){const L=(D[j]&&D[j].retos)||[];if(!L.length)return [];const R=rng(hash(w+':'+j)),pool=L.slice(),out=[];
  while(out.length<3&&pool.length){const r=pool.splice(Math.floor(R()*pool.length),1)[0];const n=r.v[Math.floor(R()*r.v.length)];out.push({id:r.id+n,k:r.k,n,txt:r.t(n),xp:r.xp+(n===r.v[r.v.length-1]&&r.v.length>1?10:0)});}
  return out;}
function retos(j){const o=load(),c=o.s.c[j]||{},h=o.s.h[j]||[];return retosDe(j,o.s.w).map(r=>({...r,va:Math.min(r.n,c[r.k]||0),hecho:h.includes(r.id)}));}

/* ── Contar ── */
function revisar(o,j){
  const nuevos=[],cumplidos=[],Gd=D[j];if(!Gd)return {nuevos,cumplidos};
  // retos (antes que los logros: completar los 3 cuenta para «Semana redonda»)
  const sc=o.s.c[j]||{},sh=(o.s.h[j]=o.s.h[j]||[]),rs=retosDe(j,o.s.w);
  for(const r of rs)if(!sh.includes(r.id)&&(sc[r.k]||0)>=r.n){sh.push(r.id);cumplidos.push(r);premiar(j,r);}
  if(cumplidos.length&&rs.length&&rs.every(r=>sh.includes(r.id))){const c=cnt(o,j);c.semanas=(c.semanas||0)+1;
    try{if(window.RANGOS&&RANGOS.pampaAct)RANGOS.pampaAct('r',1);}catch(_){}}   // v70: los 3 retos de la semana de un juego dan 1 legua para La Gran Pampa
  const c=cnt(o,j);o.g[j]=o.g[j]||{};
  for(const L of Gd.logros)if(!o.g[j][L.id]&&(c[L.k]||0)>=(L.m||1)){o.g[j][L.id]=Date.now();nuevos.push(L);}
  return {nuevos,cumplidos};
}
function premiar(j,r){const R=window.RANGOS;if(!R)return;
  try{if(j!=='estancia'&&j!=='pampa'&&(R.GAMES[j]||(R.SOLOS&&R.SOLOS[j])))R.addXp(j,r.xp);}catch(_){}
  try{R.premio(`${D[j].n} (reto)`,r.xp,false);}catch(_){}}
function visto(o,key){if(!key)return false;if(o.k.includes(key))return true;o.k.push(key);if(o.k.length>300)o.k.splice(0,o.k.length-300);return false;}
function sumar(o,j,k,n){const c=cnt(o,j);c[k]=(c[k]||0)+n;const s=(o.s.c[j]=o.s.c[j]||{});s[k]=(s[k]||0)+n;}
function evento(j,k,n=1,key,quiet){
  if(!D[j]||!k||!(n>0))return [];const o=load();if(visto(o,key&&(j+':'+key+':'+k))){save(o);return [];}
  sumar(o,j,k,n);const r=revisar(o,j);save(o);if(!quiet)avisar(j,r);return r.nuevos;
}
function marca(j,k,v,key,quiet){
  if(!D[j]||!k||!Number.isFinite(v))return [];const o=load();if(visto(o,key&&(j+':'+key+':m:'+k))){save(o);return [];}
  const c=cnt(o,j);if(v>(c[k]||0))c[k]=v;const r=revisar(o,j);save(o);if(!quiet)avisar(j,r);return r.nuevos;
}
// Al terminar la partida. Cada juego pasa lo suyo en «datos»; acá se arman los contadores.
function finEventos(j,d){const E=[],win=!!d.gano,compu=d.modo==='compu',dif=d.dif||'';
  E.push(['partidas',1]);
  if(win){E.push(['ganadas',1]);if(compu&&dif==='dificil')E.push(['ganadas_dif',1]);if(compu&&(dif==='normal'||dif==='dificil'))E.push(['ganadas_nd',1]);if(d.modo==='online')E.push(['ganadas_online',1]);}
  if(j==='truco'&&win){if(d.meta&&d.tantos&&d.tantos[1]<d.meta/2)E.push(['zapatero',1]);if(d.remontada)E.push(['remontada',1]);}
  if(j==='uno'&&win&&d.n>=6)E.push(['ganadas_6',1]);
  if(j==='ludo'&&win){if(d.n>=4&&!d.eq)E.push(['ganadas_4',1]);if(d.eq)E.push(['ganadas_eq',1]);if(d.limpio)E.push(['limpio',1]);}
  if(j==='poblar'&&win){if(d.n>=4)E.push(['ganadas_4',1]);if(compu&&dif==='dificil'&&d.n>=3)E.push(['diez_dif',1]);}
  if(j==='ajedrez'){if(d.dist)E.push(['part_dist',1]);if(d.tablas)E.push(['tablas',1]);
    if(win){if(d.mate)E.push(['mates',1]);if(d.mate&&d.jugadas<=20)E.push(['mate20',1]);if(d.dist)E.push(['gan_dist',1]);if(d.blitz)E.push(['gan_blitz',1]);if(d.negras)E.push(['gan_negras',1]);if(compu&&dif==='maestro')E.push(['gan_maestro',1],['ganadas_dif',1]);if(compu&&dif==='maestro')E.push(['ganadas_nd',1]);}}
  if(j==='pool'){if(d.modo==='online')E.push(['online_part',1]);if(win&&d.dobles)E.push(['dobles_gan',1]);if(win&&d.limpia)E.push(['limpia',1]);}
  if(j==='sudoku'&&win){E.push(['gan_'+dif,1]);if(dif!=='facil')E.push(['gan_nd',1]);if(dif==='dificil'||dif==='experto')E.push(['gan_de',1]);
    if(d.limpio)E.push(['limpios',1]);if(d.notas)E.push(['con_notas',1]);if(d.diario)E.push(['dias',1]);
    if(dif==='facil'&&d.ms<300000)E.push(['rapido_facil',1]);if(dif==='normal'&&d.ms<480000)E.push(['rapido_normal',1]);}
  if(j==='solitario'&&win){if(d.robo===3)E.push(['gan_3',1]);if(d.limpio)E.push(['limpios',1]);if(d.diario)E.push(['dias',1]);
    if(d.ms<180000)E.push(['rapido',1]);if(d.ms<300000)E.push(['rapido5',1]);if(d.movidas<120)E.push(['pocos',1]);}
  if(j==='buscaminas'&&win){E.push(['gan_'+dif,1]);if(dif!=='principiante')E.push(['gan_ie',1]);if(d.diario)E.push(['dias',1]);if(d.sinBand)E.push(['sin_band',1]);
    if(d.limpio){E.push(['sin_pistas',1]);if(dif!=='principiante')E.push(['limpios_ie',1]);}
    if(dif==='principiante'&&d.ms<20000)E.push(['rapido_p',1]);if(dif==='intermedio'&&d.ms<120000)E.push(['rapido_i',1]);}
  if(j==='invasores'){if(d.olas)E.push(['oleadas',d.olas]);if(d.bajas)E.push(['bajas',d.bajas]);if(d.sum)E.push(['suministros',d.sum]);if(d.cen)E.push(['centinela',d.cen]);if(d.nod)E.push(['nodriza',d.nod]);if(d.perf)E.push(['perfectos',d.perf]);
    if(d.escudos)E.push(['escudos',d.escudos]);if(d.diario)E.push(['dias',1]);if(win&&d.limpio)E.push(['limpio',1]);if(win&&dif==='experta'&&d.modo==='solo')E.push(['gan_experta',1]);}
  if(j==='laberinto'){if(d.limpios)E.push(['limpios',d.limpios]);if(d.sinMorir)E.push(['sin_morir',d.sinMorir]);if(d.combo4)E.push(['combo4',1]);if(d.capturas)E.push(['capturas',d.capturas]);
    if(d.bonus)E.push(['bonus',d.bonus]);if(d.vuelta)E.push(['vuelta',1]);if(d.diario)E.push(['dias',1]);if(d.limDif)E.push(['lim_dif',d.limDif]);}
  return E;}
function fin(j,d,key){
  const out={nuevos:[],retos:[],html:''};if(!D[j]||!d)return out;const o=load();
  if(visto(o,key&&(j+':fin:'+key))){save(o);out.html=apBoton(j,'fin');return out;}
  for(const [k,n] of finEventos(j,d))sumar(o,j,k,n);
  const r=revisar(o,j);save(o);out.nuevos=r.nuevos;out.retos=r.cumplidos;
  const p=[...r.nuevos.map(L=>`<span class="lg-chip"><i>${L.e}</i>${esc(L.n)}</span>`),...r.cumplidos.map(x=>`<span class="lg-chip reto"><i>🎯</i>${esc(x.txt)} · +${x.xp} XP</span>`)];
  if(p.length){css();out.html=`<div class="lg-fin"><small>${r.nuevos.length?(r.nuevos.length===1?'Logro nuevo':'Logros nuevos'):''}${r.nuevos.length&&r.cumplidos.length?' y ':''}${r.cumplidos.length?(r.cumplidos.length===1?(r.nuevos.length?'reto cumplido':'Reto cumplido'):(r.nuevos.length?'retos cumplidos':'Retos cumplidos')):''}</small>${p.join('')}</div>`;}
  out.html+=apBoton(j,'fin');   // v72: la apariencia, a mano al terminar
  return out;
}

/* ── Cartelito: aparece debajo de la barra de arriba, chico, y se va solo ── */
const COLA=[];let MOSTRANDO=false;
function avisar(j,r){for(const L of r.nuevos)COLA.push({e:L.e,t:'Logro: '+L.n,s:L.d});for(const x of r.cumplidos)COLA.push({e:'🎯',t:'Reto cumplido',s:`${x.txt} · +${x.xp} XP`});if(!MOSTRANDO)siguiente();}
// Si el juego está mostrando su propio cartel (.toast), espera a que se vaya; y si aparece uno mientras se ve éste,
// se corre y vuelve después, para que nunca queden uno encima del otro.
// v81: con la zona de avisos (chat.js) también espera a que se vaya el aviso del chat, porque comparten el lugar.
const hayToast=()=>!!document.querySelector('.toast')||(document.documentElement.classList.contains('zn-on')&&!!document.querySelector('.cx-toasts .cx-toast:not(.out),.oro-lvp'));   // v82: también la píldora de nivel (el «+N de oro» le deja el lugar al logro)
function siguiente(espera=0){if(!COLA.length){MOSTRANDO=false;return;}MOSTRANDO=true;
  if(!document.body){MOSTRANDO=false;return;}
  if(hayToast()&&espera<25){setTimeout(()=>siguiente(espera+1),400);return;}
  const a=COLA.shift();css();
  if(document.documentElement.classList.contains('zn-on'))document.querySelectorAll('.oro-fly:not(.off)').forEach(f=>{f.classList.add('off');setTimeout(()=>f.remove(),520);});   // v82: en la zona va uno por vez: el logro gana
  const el=document.createElement('div');el.className='lg-aviso';el.setAttribute('role','status');el.innerHTML=`<i>${a.e}</i><span><b>${esc(a.t)}</b><small>${esc(a.s)}</small></span>`;
  document.body.appendChild(el);requestAnimationFrame(()=>el.classList.add('on'));
  let t=0;const iv=setInterval(()=>{t+=300;const corta=hayToast()&&t<3000;
    if(t>=3400||corta){clearInterval(iv);if(corta)COLA.unshift(a);el.classList.remove('on');setTimeout(()=>{el.remove();siguiente();},260);}},300);}

/* ── Apariencias ── */
function nivel(j){try{const R=window.RANGOS;return R?R.levelInfo(R.xp(j)).lv:1;}catch(_){return 1;}}
function libre(j,op,o){if(op.oro)return !!(window.ORO&&ORO.tiene(op.k_));if(!op.lv&&!op.logro)return true;if(op.logro)return tiene(o,j,op.logro);return nivel(j)>=op.lv;}
let PREV=null;   // v72: {j,tipo,id} mientras se prueba una en la hoja
function apariencia(j,tipo){const A=D[j]&&D[j].ap[tipo];if(!A)return '';if(PREV&&PREV.j===j&&PREV.tipo===tipo&&A.op.some(x=>x.id===PREV.id))return PREV.id;const o=load(),id=(o.ap[j]||{})[tipo],op=A.op.find(x=>x.id===id);return op&&libre(j,op,o)?op.id:A.op[0].id;}
function elegir(j,tipo,id){const A=D[j]&&D[j].ap[tipo];if(!A)return false;const o=load(),op=A.op.find(x=>x.id===id);if(!op||!libre(j,op,o))return false;
  (o.ap[j]=o.ap[j]||{})[tipo]=id;save(o);aplicar(j);return true;}
let PAGJ='';
function aplicar(j){const G=D[j];if(!G)return;css();if(!PAGJ)PAGJ=j;
  let st=document.getElementById('lg-ap-'+j);
  if(!st){let txt='';for(const [tipo,A] of Object.entries(G.ap))for(const op of A.op.slice(1))try{txt+=A.css(op,`html[data-lg-${tipo}="${op.id}"]`)+'\n';}catch(e){console.warn('apariencia',j,tipo,op.id,e);}
    st=document.createElement('style');st.id='lg-ap-'+j;st.textContent=txt;(document.head||document.documentElement).appendChild(st);}
  for(const tipo of Object.keys(G.ap)){const id=apariencia(j,tipo),A=G.ap[tipo];if(id===A.op[0].id)document.documentElement.removeAttribute('data-lg-'+tipo);else document.documentElement.setAttribute('data-lg-'+tipo,id);}
}

/* ── Panel ── */
function diasHastaLunes(){const w=lunesAR(),next=Date.parse(w+'T03:00:00Z')+7*864e5,ms=next-Date.now(),d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/3600e3);return d>=1?`${d} ${d===1?'día':'días'}`:`${Math.max(1,h)} ${h===1?'hora':'horas'}`;}
function panelHtml(j){const G=D[j];if(!G)return '';css();const o=load(),c=o.c[j]||{},rs=retos(j),tot=G.logros.length,got=G.logros.filter(L=>tiene(o,j,L.id)).length;
  const retH=rs.length?`<section class="lg-sec"><h3>Retos de la semana</h3><p class="lg-lead">Los mismos para todos. Se renuevan el lunes: faltan ${diasHastaLunes()}.</p>
    ${rs.map(r=>`<div class="lg-reto${r.hecho?' ok':''}"><div class="lg-rt"><b>${esc(r.txt)}</b><small>${r.hecho?'✅ Cumplido':`${fmt(r.va)} de ${fmt(r.n)}`} · +${r.xp} XP${window.ORO?` y ${ORO.ico()} ${ORO.ORO_TABLA.reto} de oro`:''}</small></div><div class="lg-bar"><i style="width:${(r.va/r.n*100).toFixed(1)}%"></i></div></div>`).join('')}</section>`:'';
  const logH=`<section class="lg-sec"><h3>Logros <small>${got} de ${tot}</small></h3><div class="lg-list">${G.logros.map(L=>{const on=tiene(o,j,L.id),m=L.m||1,v=Math.min(m,c[L.k]||0);
    return `<div class="lg-l${on?' on':''}"><i>${L.e}</i><div><b>${esc(L.n)}</b><small>${esc(L.d)}</small>${!on&&m>1?`<div class="lg-bar"><i style="width:${(v/m*100).toFixed(1)}%"></i></div><small>${fmt(v)} de ${fmt(m)}</small>`:''}</div>${on?'<em>✓</em>':''}</div>`;}).join('')}</div></section>`;
  const tipos=Object.entries(G.ap);
  const apH=tipos.length?`<section class="lg-sec"><h3>Apariencias</h3><p class="lg-lead">Se destraban subiendo de nivel en ${esc(G.n)} (vas por el ${nivel(j)}), con logros o con oro${window.ORO?` (tenés ${ORO.ico()}<b data-oro-saldo>${fmt(ORO.saldo())}</b>)`:''}. Las de nivel 10, 20 y 30 no se venden.</p>
    ${tipos.map(([tipo,A])=>{const cur=apariencia(j,tipo);return `<h4>${esc(A.n)}</h4><div class="lg-aps">${A.op.map(op=>{const ok=libre(j,op,o),req=op.logro?`Logro: ${(G.logros.find(L=>L.id===op.logro)||{}).n||''}`:op.lv?`Nivel ${op.lv}`:'';
      if(op.oro&&!ok&&window.ORO)return `<button type="button" class="lg-ap oro" data-lg-compra="${tipo}|${op.id}"><span class="lg-sw" style="background:${op.sw}"></span><b>${esc(op.n)}</b><small>${op.oro>=800?'Legendaria':op.oro>=300?'Especial':'Común'} · ${ORO.ico()} ${fmt(op.oro)}</small></button>`;
      return `<button type="button" class="lg-ap${cur===op.id?' on':''}" data-lg-tipo="${tipo}" data-lg-id="${op.id}" ${ok?'':'disabled'} aria-pressed="${cur===op.id}"><span class="lg-sw" style="background:${op.sw}"></span><b>${esc(op.n)}</b><small>${cur===op.id?'Puesta':ok?'Elegir':'🔒 '+esc(req)}</small></button>`;}).join('')}</div>`;}).join('')}</section>`:'';
  return `<div class="side-head"><button type="button" class="lg-back" id="lg-back" aria-label="Volver al menú">‹</button><h2>${rs.length?'Logros y retos':'Logros'}</h2><button class="side-x" id="lg-x" aria-label="Cerrar">✕</button></div><div class="lg-panel">${retH}${logH}${apH}</div>`;
}
function cablear(root,j,op={}){if(!root)return;
  const b=root.querySelector('#lg-back');if(b)b.onclick=()=>{op.volver?op.volver():op.cerrar&&op.cerrar();};
  const x=root.querySelector('#lg-x');if(x)x.onclick=()=>{op.cerrar?op.cerrar():(root.closest('.side')||{}).hidden=true;};
  root.querySelectorAll('[data-lg-tipo]').forEach(el=>el.onclick=()=>{if(elegir(j,el.dataset.lgTipo,el.dataset.lgId)){const top=root.scrollTop;abrir(j,op);root.scrollTop=top;}});
  // v70: comprar con oro (el primer toque pregunta; el segundo compra y la pone)
  root.querySelectorAll('[data-lg-compra]').forEach(el=>el.onclick=()=>{const [tipo,id]=el.dataset.lgCompra.split('|'),A=D[j]&&D[j].ap[tipo],ap=A&&A.op.find(x=>x.id===id);if(!ap||!window.ORO)return;
    const sm=el.querySelector('small');
    if(el.dataset.seguro!=='1'){root.querySelectorAll('[data-seguro]').forEach(x=>{delete x.dataset.seguro;x.classList.remove('preg');});el.dataset.seguro='1';el.classList.add('preg');
      if(sm)sm.innerHTML=ORO.saldo()>=ap.oro?`¿Comprar por ${ORO.ico()} ${fmt(ap.oro)}? Tocá de nuevo`:`Te faltan ${ORO.ico()} ${fmt(ap.oro-ORO.saldo())}`;return;}
    if(!ORO.comprar(ap.k_,ap.oro,`${D[j].n} · ${ap.n}`)){if(sm)sm.textContent='No te alcanza el oro';return;}
    try{if(window.SFX_ORO)SFX_ORO();}catch(_){}
    elegir(j,tipo,id);const top=root.scrollTop;(op.refrescar||(()=>{if(op.side)abrir(j,op);else{root.innerHTML=panelHtml(j);cablear(root,j,op);}}))();root.scrollTop=top;});
}
function abrir(j,op={}){if(!op.side)return;op.side(panelHtml(j));const root=document.getElementById('side-panel');cablear(root,j,{...op,cerrar:op.cerrar||(()=>{const s=document.getElementById('side');if(s)s.hidden=true;})});}

/* ── v72: hoja «🎨 Apariencia» de cada juego ── */
const tieneAp=j=>j==='bloquear'?typeof window.abrirAparienciaBloquear==='function':!!(D[j]&&Object.keys(D[j].ap||{}).length);
function apBoton(j,donde){if(!tieneAp(j))return '';css();return `<div class="lg-apfin"><button type="button" class="lg-apb" data-ap-hoja="${esc(j)}">🎨 Apariencia de ${esc(j==='bloquear'?'BloqueAR':D[j].n)}</button></div>`;}
function pagina(){return document.documentElement.dataset.apJuego||PAGJ||'';}
const avisarCambio=j=>{try{dispatchEvent(new CustomEvent('lg-apariencia',{detail:{j}}));}catch(_){}};
function prevPoner(j,tipo,id){const A=D[j].ap[tipo];PREV=id?{j,tipo,id}:null;
  for(const t of Object.keys(D[j].ap)){const v=apariencia(j,t);if(v===D[j].ap[t].op[0].id)document.documentElement.removeAttribute('data-lg-'+t);else document.documentElement.setAttribute('data-lg-'+t,v);}
  avisarCambio(j);}
function reqTxt(j,op,o){const G=D[j];if(op.oro)return `${op.oro>=800?'Legendaria':op.oro>=300?'Especial':'Común'} · se compra con oro`;if(op.logro)return 'Con el logro «'+((G.logros.find(L=>L.id===op.logro)||{}).n||op.logro)+'»';if(op.lv)return `Se destraba en el nivel ${op.lv} de ${G.n} (vas por el ${nivel(j)})${op.lv>=10&&!op.oro?' · no se vende':''}`;return 'La de siempre';}
function hoja(j){
  if(j==='bloquear'){try{window.abrirAparienciaBloquear();}catch(_){}return;}
  const G=D[j];if(!tieneAp(j))return;css();aplicar(j);
  let el=document.getElementById('lg-hoja');if(el)el.remove();
  el=document.createElement('div');el.id='lg-hoja';el.className='lgh';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Apariencia de '+G.n);
  const H={sel:null};
  const pintar=()=>{const o=load(),O=window.ORO;
    const cards=Object.entries(G.ap).map(([tipo,A])=>{const cur=apariencia(j,tipo),eq=(o.ap[j]||{})[tipo]||A.op[0].id,puesta=A.op.some(x=>x.id===eq&&libre(j,x,o))?eq:A.op[0].id;
      return `<h4>${esc(A.n)}</h4><div class="lgh-row" role="listbox" aria-label="${esc(A.n)}">${A.op.map(op=>{const ok=libre(j,op,o),sel=H.sel&&H.sel.tipo===tipo&&H.sel.id===op.id,on=puesta===op.id;
        const est=on?'✓ Puesta':ok?'Tuya':op.oro&&O?`${O.ico()} ${fmt(op.oro)}`:'🔒 '+(op.logro?'Logro':op.lv?'Nivel '+op.lv:'');
        return `<button type="button" class="lgh-c${on?' on':''}${sel?' sel':''}${ok?'':' lock'}${op.oro&&!ok?' oro':''}" data-t="${tipo}" data-id="${op.id}" aria-selected="${sel||(!H.sel&&on)}"><span class="lgh-sw" style="background:${op.sw}"></span><b>${esc(op.n)}</b><small>${est}</small></button>`;}).join('')}</div>`;}).join('');
    let act='';
    if(H.sel){const A=G.ap[H.sel.tipo],op=A.op.find(x=>x.id===H.sel.id),ok=libre(j,op,o),eq=apEquipada(j,H.sel.tipo,o);
      const tit=`<div class="lgh-sel"><span class="lgh-sw" style="background:${op.sw}"></span><span><b>${esc(op.n)}</b><small>${esc(A.n)} · ${eq===op.id?'la que tenés puesta':ok?'es tuya':esc(reqTxt(j,op,o))}</small></span></div>`;
      if(eq===op.id)act=tit+`<button type="button" class="lgh-go" disabled>✓ Puesta</button>`;
      else if(ok)act=tit+`<button type="button" class="lgh-go" data-a="poner">Ponérmela</button>`;
      else if(op.oro&&O){const sd=O.saldo();act=tit+(sd>=op.oro?`<button type="button" class="lgh-go oro" data-a="comprar">Comprar por ${O.ico()} ${fmt(op.oro)}</button>`:`<button type="button" class="lgh-go" disabled>Te faltan ${O.ico()} ${fmt(op.oro-sd)}</button>`);}
      else act=tit+`<button type="button" class="lgh-go" disabled>🔒 Todavía no</button>`;}
    else act=`<p class="lgh-tip">Tocá una para probarla en la mesa. Las de nivel 10, 20 y 30 no se venden.</p>`;
    el.innerHTML=`<div class="lgh-in"><header><b>🎨 Apariencia · ${esc(G.n)}</b>${window.ORO?`<span class="lgh-oro" title="Tu oro">${ORO.ico()} <b>${fmt(ORO.saldo())}</b></span>`:''}<button type="button" class="lgh-x" aria-label="Cerrar">✕</button></header>
      <div class="lgh-body">${cards}</div><footer class="lgh-act">${act}</footer></div>`;
    const x=el.querySelector('.lgh-x');x.onclick=cerrar;};
  const cerrar=()=>{PREV=null;el.remove();aplicar(j);avisarCambio(j);document.removeEventListener('keydown',tecla,true);};
  const tecla=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cerrar();}};
  el.addEventListener('click',e=>{
    if(e.target===el){cerrar();return;}
    const c=e.target.closest('.lgh-c');
    if(c){const sc=el.querySelector('.lgh-body').scrollTop,rows=[...el.querySelectorAll('.lgh-row')].map(r=>r.scrollLeft);
      H.sel={tipo:c.dataset.t,id:c.dataset.id};prevPoner(j,H.sel.tipo,H.sel.id);pintar();
      el.querySelector('.lgh-body').scrollTop=sc;el.querySelectorAll('.lgh-row').forEach((r,i)=>r.scrollLeft=rows[i]||0);return;}
    const a=e.target.closest('[data-a]');if(!a||!H.sel)return;
    const A=G.ap[H.sel.tipo],op=A.op.find(x=>x.id===H.sel.id);
    const sc=el.querySelector('.lgh-body').scrollTop,rows=[...el.querySelectorAll('.lgh-row')].map(r=>r.scrollLeft);
    if(a.dataset.a==='comprar'){if(!window.ORO||!ORO.comprar(op.k_,op.oro,`${G.n} · ${op.n}`))return;try{if(window.SFX_ORO)SFX_ORO();}catch(_){}}
    PREV=null;elegir(j,H.sel.tipo,H.sel.id);avisarCambio(j);pintar();
    el.querySelector('.lgh-body').scrollTop=sc;el.querySelectorAll('.lgh-row').forEach((r,i)=>r.scrollLeft=rows[i]||0);
  });
  ['pointerdown','touchstart','keydown','keyup','wheel'].forEach(ev=>el.addEventListener(ev,e=>e.stopPropagation(),{passive:ev!=='keydown'}));
  document.addEventListener('keydown',tecla,true);
  document.body.appendChild(el);pintar();try{el.querySelector('.lgh-x').focus({preventScroll:true});}catch(_){}
}
function apEquipada(j,tipo,o){const A=D[j].ap[tipo],id=(o.ap[j]||{})[tipo],op=A.op.find(x=>x.id===id);return op&&libre(j,op,o)?op.id:A.op[0].id;}
// Cualquier botón data-ap-hoja abre la hoja; si estaba dentro del menú ☰, el menú se cierra.
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ap-hoja]');if(!b)return;e.preventDefault();e.stopPropagation();
  const j=b.dataset.apHoja||pagina();if(b.closest('#side')){try{typeof window.closeSide==='function'?window.closeSide():(document.getElementById('side').hidden=true);}catch(_){}}
  hoja(j);},true);
// Se agrega sola al menú ☰ (junto a «Logros y retos») y a «La mesa está lista» de cada juego.
function inyectar(){const j=pagina();if(!j||!tieneAp(j)||j==='bloquear')return;
  const m=document.getElementById('m-logros');
  if(m&&!m.dataset.apOk){m.dataset.apOk='1';const P=m.parentNode;if(P&&!P.querySelector('[data-ap-hoja]')){const b=document.createElement('button');b.type='button';b.id='m-apariencia';b.dataset.apHoja=j;b.className=m.className;b.textContent='🎨 Apariencia';P.insertBefore(b,m.nextSibling);}}
  const n=document.getElementById('mv-new');
  if(n&&!n.dataset.apOk){n.dataset.apOk='1';const P=n.parentNode;if(P&&!P.querySelector('[data-ap-hoja]')){const b=document.createElement('button');b.type='button';b.className='btn';b.dataset.apHoja=j;b.textContent='🎨 Apariencia';P.appendChild(b);}}
}
let INY=0;
try{new MutationObserver(()=>{if(INY)return;INY=requestAnimationFrame(()=>{INY=0;try{inyectar();}catch(_){}});}).observe(document.documentElement,{childList:true,subtree:true});}catch(_){}

/* ── Para el menú de juegos y Mi cuenta ── */
function contar(){const o=load(),out={};for(const j of ORDEN){if(OCULTOS.includes(j))continue;out[j]={tiene:D[j].logros.filter(L=>tiene(o,j,L.id)).length,total:D[j].logros.length};}return out;}
function resumenHtml(){css();const C=contar(),o=load();
  return `<div class="lg-res">${Object.entries(C).map(([j,x])=>{const rs=retos(j),h=rs.filter(r=>r.hecho).length;
    return `<div class="lg-rr"><i>${D[j].e}</i><span><b>${esc(D[j].n)}</b><small>${x.tiene} de ${x.total} logros${rs.length?` · retos de la semana ${h}/${rs.length}`:''}</small></span><span class="lg-bar"><i style="width:${(x.tiene/x.total*100).toFixed(1)}%"></i></span></div>`;}).join('')}</div>`;}

/* ── Cuenta: viaja dentro de RANGOS.exportData() ── */
function exportData(){const o=load();return {g:o.g,c:o.c,s:{w:o.s.w,c:o.s.c,h:o.s.h},ap:o.ap,at:o.at||0};}
// Une lo de la planilla con lo de acá. Devuelve {ch: cambió algo acá, falta: acá hay algo que la planilla no tiene}.
function importData(d){
  const res={ch:false,falta:false};if(!d||typeof d!=='object')return res;const o=load();
  for(const [j,L] of Object.entries(d.g||{})){if(!D[j]||!L||typeof L!=='object')continue;o.g[j]=o.g[j]||{};
    for(const [id,t] of Object.entries(L))if(Number.isFinite(t)&&(!o.g[j][id]||t<o.g[j][id])){if(!o.g[j][id])res.ch=true;o.g[j][id]=t;}}
  for(const [j,L] of Object.entries(o.g))for(const id of Object.keys(L))if(!(d.g&&d.g[j]&&d.g[j][id]))res.falta=true;
  for(const [j,C] of Object.entries(d.c||{})){if(!D[j]||!C||typeof C!=='object')continue;const c=cnt(o,j);for(const [k,v] of Object.entries(C))if(Number.isFinite(v)&&v>(c[k]||0)){c[k]=v;res.ch=true;}}
  for(const [j,C] of Object.entries(o.c))for(const [k,v] of Object.entries(C))if(v>((d.c&&d.c[j]&&d.c[j][k])||0))res.falta=true;
  const s=d.s;if(s&&s.w===o.s.w){for(const [j,C] of Object.entries(s.c||{})){if(!D[j])continue;const sc=(o.s.c[j]=o.s.c[j]||{});for(const [k,v] of Object.entries(C||{}))if(Number.isFinite(v)&&v>(sc[k]||0)){sc[k]=v;res.ch=true;}}
    for(const [j,H] of Object.entries(s.h||{})){if(!D[j]||!Array.isArray(H))continue;const sh=(o.s.h[j]=o.s.h[j]||[]);for(const id of H)if(!sh.includes(id)){sh.push(id);res.ch=true;}}}
  // la apariencia: si acá no se eligió nada, la de la cuenta
  for(const [j,A] of Object.entries(d.ap||{})){if(!D[j]||!A)continue;o.ap[j]=o.ap[j]||{};for(const [t,id] of Object.entries(A))if(!o.ap[j][t]&&typeof id==='string'){o.ap[j][t]=id;res.ch=true;}}
  // Los retos que la planilla ya tenía cumplidos se marcan acá sin volver a dar el premio.
  if(res.ch)save(o);
  return res;
}
function ocultar(L){OCULTOS=Array.isArray(L)?L.slice():[];}

/* ── Estilos (propios: se ven bien sobre los menús oscuros de todos los juegos) ── */
const CSS=`.lg-panel{display:flex;flex-direction:column;gap:16px;font:500 13.5px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink,#eef1ea)}
.side-head .lg-back{min-width:40px;height:40px;border-radius:12px;border:1px solid var(--line,#33404d);background:rgba(255,255,255,.04);color:inherit;font-size:22px;line-height:1;margin-right:8px}
.side-head .lg-back+h2{flex:1}
.lg-sec h3{margin:0 0 6px;font:700 16px/1.25 system-ui,-apple-system,sans-serif;display:flex;align-items:baseline;gap:8px}.lg-sec h3 small{font-weight:600;font-size:12.5px;opacity:.7}
.lg-sec h4{margin:12px 0 6px;font:700 13.5px/1.2 system-ui,-apple-system,sans-serif;opacity:.9}
.lg-lead{margin:0 0 8px;font-size:12.5px;opacity:.72}
.lg-reto{padding:10px 12px;border-radius:12px;border:1px solid var(--line,#33404d);background:rgba(255,255,255,.035);margin-bottom:8px}
.lg-reto.ok{border-color:rgba(120,210,150,.55);background:rgba(87,212,155,.08)}
.lg-rt{display:flex;flex-direction:column;gap:2px;margin-bottom:7px}.lg-rt b{font-size:14px}.lg-rt small{font-size:12px;opacity:.75}
.lg-bar{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}.lg-bar>i{display:block;height:100%;background:#f2c14e;border-radius:3px}
.lg-reto.ok .lg-bar>i{background:#57d49b}
.lg-list{display:flex;flex-direction:column;gap:6px}
.lg-l{display:flex;align-items:flex-start;gap:10px;padding:9px 10px;border-radius:12px;border:1px solid var(--line,#33404d);background:rgba(255,255,255,.025)}
.lg-l>i{font-style:normal;font-size:20px;line-height:1.2;width:26px;text-align:center;flex:none;filter:grayscale(1);opacity:.45}
.lg-l>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.lg-l b{font-size:13.5px}.lg-l small{font-size:12px;opacity:.72}
.lg-l .lg-bar{margin-top:3px}.lg-l>em{font-style:normal;color:#57d49b;font-weight:800;font-size:15px;flex:none}
.lg-l.on{border-color:rgba(242,193,78,.45);background:rgba(242,193,78,.07)}.lg-l.on>i{filter:none;opacity:1}
.lg-aps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.lg-ap{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:9px;border-radius:12px;border:1px solid var(--line,#33404d);background:rgba(255,255,255,.035);color:inherit;font:inherit;text-align:left;min-height:84px;cursor:pointer}
.lg-ap b{font-size:13px;line-height:1.2}.lg-ap small{font-size:11.5px;opacity:.75}
.lg-ap.on{border-color:#f2c14e;box-shadow:inset 0 0 0 1px #f2c14e}
.lg-ap:disabled{cursor:default;opacity:.55}
.lg-ap.oro{border-style:dashed;border-color:rgba(215,165,49,.55)}.lg-ap.oro small{color:#f5c94c;opacity:1}.lg-ap.oro .oro-i{width:14px;height:14px;vertical-align:-2px}.lg-ap.preg{border-style:solid;border-color:#f5c94c;background:rgba(245,201,76,.1)}.lg-lead .oro-i{width:14px;height:14px;vertical-align:-2px}.lg-ap:disabled .lg-sw{filter:saturate(.4)}
.lg-sw{display:block;width:100%;height:24px;border-radius:7px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.15)}
.lg-aviso{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 62px);z-index:40;transform:translate(-50%,-14px);opacity:0;transition:transform .24s ease,opacity .24s ease;
  display:flex;align-items:center;gap:10px;max-width:min(360px,calc(100vw - 24px));padding:9px 14px 9px 10px;border-radius:14px;background:rgba(18,20,24,.94);border:1px solid rgba(242,193,78,.6);
  box-shadow:0 10px 28px rgba(0,0,0,.45);color:#f4f1e8;font:500 13px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;pointer-events:none}
.lg-aviso.on{transform:translate(-50%,0);opacity:1}
.lg-aviso>i{font-style:normal;font-size:22px;flex:none}.lg-aviso span{display:flex;flex-direction:column;min-width:0}.lg-aviso b{font-size:13.5px}.lg-aviso small{opacity:.78;font-size:12px}
.lg-fin{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:6px 0 2px}.lg-fin>small{flex-basis:100%;text-align:center;font-size:12px;opacity:.75}
.lg-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px 4px 7px;border-radius:999px;background:rgba(242,193,78,.16);border:1px solid rgba(190,145,40,.55);font:700 12.5px/1.25 system-ui,-apple-system,sans-serif}
.lg-chip i{font-style:normal}.lg-chip.reto{background:rgba(87,212,155,.14);border-color:rgba(60,160,110,.55)}
.lg-res{display:flex;flex-direction:column;gap:8px}
.lg-rr{display:grid;grid-template-columns:26px 1fr 64px;align-items:center;gap:8px}.lg-rr>i{font-style:normal;font-size:19px;text-align:center}.lg-rr span{display:flex;flex-direction:column;min-width:0}
.lg-rr b{font-size:13.5px}.lg-rr small{font-size:12px;opacity:.72}
.lg-apfin{display:flex;justify-content:center;margin:8px 0 2px}
.lg-apb{min-height:40px;padding:0 14px;border-radius:12px;border:1px solid rgba(242,193,78,.55);background:rgba(242,193,78,.1);color:inherit;font:700 13.5px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;cursor:pointer}
.lgh{position:fixed;inset:0;z-index:95;display:flex;align-items:flex-end;justify-content:center;background:rgba(4,7,12,.28)}
.lgh-in{width:min(560px,100%);max-height:min(72vh,620px);display:flex;flex-direction:column;background:#141b22f7;color:#eef1ea;border:1px solid #33404d;border-bottom:0;border-radius:20px 20px 0 0;box-shadow:0 -16px 40px rgba(0,0,0,.45);font:500 13.5px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding-bottom:env(safe-area-inset-bottom)}
@media (min-width:900px) and (min-height:560px){.lgh{align-items:center;justify-content:flex-end;padding-right:24px;background:rgba(4,7,12,.18)}.lgh-in{width:400px;max-height:88vh;border-radius:20px;border-bottom:1px solid #33404d}}
.lgh-in header{display:flex;align-items:center;gap:10px;padding:12px 14px 8px}.lgh-in header>b{flex:1;font-size:16px}
.lgh-oro{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;background:rgba(242,193,78,.12);border:1px solid rgba(242,193,78,.4);font-size:13px}.lgh-oro .oro-i{width:15px;height:15px}
.lgh-x{width:40px;height:40px;border-radius:12px;border:0;background:#222b33;color:#eef1ea;font-size:16px;cursor:pointer}
.lgh-body{overflow-y:auto;padding:0 14px 6px;-webkit-overflow-scrolling:touch}
.lgh-body h4{margin:8px 0 6px;font:700 13px/1.2 system-ui,sans-serif;opacity:.85}
.lgh-row{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x proximity;scrollbar-width:thin}
.lgh-c{flex:none;width:112px;scroll-snap-align:start;display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:8px;border-radius:14px;border:1px solid #33404d;background:rgba(255,255,255,.035);color:inherit;font:inherit;text-align:left;cursor:pointer}
.lgh-c b{font-size:12.5px;line-height:1.2;min-height:30px}.lgh-c small{font-size:11.5px;opacity:.75}
.lgh-c.on{border-color:#57d49b}.lgh-c.on small{color:#57d49b;opacity:1}
.lgh-c.sel{border-color:#f2c14e;box-shadow:inset 0 0 0 2px #f2c14e}
.lgh-c.lock .lgh-sw{filter:saturate(.6) brightness(.85)}.lgh-c.oro{border-style:dashed;border-color:rgba(215,165,49,.6)}.lgh-c.oro small{color:#f5c94c;opacity:1}.lgh-c .oro-i{width:13px;height:13px;vertical-align:-2px}
.lgh-sw{display:block;width:100%;height:46px;border-radius:9px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}
.lgh-act{display:flex;align-items:center;gap:10px;padding:10px 14px 12px;border-top:1px solid #26303a;min-height:64px}
.lgh-sel{flex:1;min-width:0;display:flex;align-items:center;gap:10px}.lgh-sel .lgh-sw{width:44px;height:36px;flex:none}.lgh-sel>span:last-child{display:flex;flex-direction:column;min-width:0}.lgh-sel small{font-size:12px;opacity:.75}
.lgh-go{flex:none;min-height:44px;padding:0 16px;border-radius:12px;border:0;background:#e0a93b;color:#2a1f12;font:800 14px/1.1 system-ui,sans-serif;cursor:pointer;max-width:55%}
.lgh-go:disabled{background:#26303a;color:#b6c2cc;cursor:default}.lgh-go .oro-i{width:15px;height:15px;vertical-align:-3px}
.lgh-tip{margin:0;font-size:12.5px;opacity:.75}
@media (prefers-reduced-motion:reduce){.lg-aviso{transition:none}}`;
function css(){if(document.getElementById('lg-css'))return;const s=document.createElement('style');s.id='lg-css';s.textContent=CSS;(document.head||document.documentElement).appendChild(s);}

window.LOGROS={hoja,apBoton,D,evento,marca,fin,abrir,panelHtml,cablear,aplicar,apariencia,elegir,retos,contar,resumenHtml,exportData,importData,ocultar,css,lunesAR,_retosDe:retosDe};
})();


}catch(e){setTimeout(function(){throw e;});}
/* ── 10_chat.js ── */
try{

/* ───────── Chat de BloqueAR (versión 5 de la planilla) ─────────
   Es el mismo en BloqueAR, PoblAR y el menú de juegos. Charlas de a dos, reacciones, zumbidos,
   «escribiendo…» y «visto». Los mensajes salen cifrados de este dispositivo (AES-GCM con una llave
   ECDH por par de usuarios); la planilla sólo guarda texto ilegible. La llave secreta de cada uno se
   guarda en la planilla cerrada con su PIN, así el chat se lee en cualquier dispositivo con la cuenta.
   Mientras hay una partida en juego no aparece ningún cartel: suena un «tic» cortito y sube el numerito del 💬 (v67).
   v67: amigos con solicitudes (pestañas Charlas / Amigos / Global), grupos de juego (Jugar con el grupo, partidas
   del grupo, archivar solos los que nadie usa) y selector de emojis.
   API para los juegos y el menú de juegos: CHAT.amigos() → [nombres], CHAT.solicitudes() → {in, out},
   CHAT.esAmigo(n), CHAT.usuarios() → [{usuario, avatar, color, enLinea, estado}], CHAT.conectados() → {amigos, global}
   (usuarios conectados ahora), CHAT.pedirAmistad(n), CHAT.responderAmistad(n, si), CHAT.quitarAmigo(n).
   Evento «bloques-amigos» en window cuando cambian los amigos, las solicitudes o la gente conectada.
   Grupos de juego: CHAT.grupoJuego() → {gid, j} si tocaste «Jugar» en un grupo (lo usa el chat de la mesa para avisar
   solo al armar la mesa), CHAT.grupoPartida(gid, {j, id, n}, quitar) para dejar una partida guardada en el grupo. */
(function(){
'use strict';
const LB_DEF='https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec';
const REACS=['❤️','😂','😮','😢','👍','🔥'];
const DIAS=21;   // v76: la planilla guarda 21 días (antes 30)
const ls={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(_){}},
  json(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')??d;}catch(_){return d;}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const $=(sel,root=document)=>root.querySelector(sel);
const acct=()=>{const a=ls.json('bloques-acct-v1',null);return a&&a.usuario&&a.token?a:null;};
const lbUrl=()=>ls.get('bloques-lb-url-v1')||LB_DEF;
const lc=s=>String(s||'').toLowerCase();
const H={busy:()=>false,account:()=>{location.href='./';},onOpen:()=>{},onClose:()=>{},game:()=>'',invite:null,play:null,inbox:null};
const GAMES={fortinar:'FortinAR',bloquear:'BloqueAR',poblar:'PoblAR',estancia:'EstanciAR',pampa:'La Gran Pampa',truco:'TrucAR',uno:'UnoAR',sudoku:'SudokAR',solitario:'SolitARio',buscaminas:'BuscaminAR',laberinto:'LaberintAR',ajedrez:'AjedrezAR',ludo:'LudAR',pool:'PoolAR',invasores:'InvasorAR',marcar:'MarcAR'};
// Mi estado, como en el MSN: conectado, ausente o no molestar (y «ausente» solo si no tocás nada por 5 minutos).
const ST={m:ls.get('bloques-chat-modo')||'on',lastInput:Date.now()};
function effMode(){if(ST.m==='dnd')return 'dnd';if(ST.m==='aus'||Date.now()-ST.lastInput>5*60e3)return 'aus';return 'on';}
function estTxt(u){const e=u&&u.estado;if(!u||!u.enLinea)return 'Desconectado';if(!e)return 'Conectado';
  if(e.g&&GAMES[e.j])return '🎮 Jugando '+GAMES[e.j];if(e.m==='dnd')return '⛔ No molestar';if(e.m==='aus')return '🌙 Ausente';return GAMES[e.j]?'Conectado en '+GAMES[e.j]:'Conectado';}
function dotCls(u){const e=u&&u.estado;if(!u||!u.enLinea)return '';if(e&&e.g)return ' play';if(e&&e.m==='dnd')return ' dnd';if(e&&e.m==='aus')return ' aus';return ' on';}
const S={users:[],usersAt:0,msgs:[],last:0,read:{},vistos:{},typing:[],open:false,view:'list',con:null,key:null,keys:{},plain:{},ver:0,pinAsk:false,
  borr:{},grupos:[],am:{a:[],in:[],out:[]},amOk:false,tab:ls.get('bloques-chat-tab')||'charlas',gq:'',emo:false,gtipo:'',gdias:0,verArch:false,espero:null,gsel:{},gnom:'',gconf:false,delFor:null,timer:0,polling:false,prof:null,profData:null,card:null,invFor:null,invSt:{},invBusy:{},unsupported:false,err:'',pending:[],typedAt:0,lastSeenSent:{},inited:false,me:'',zbAt:0,errAt:0,pickFor:null};

/* ── Red ── */
async function call(p,post=true,ms=15000){
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),ms);
  try{
    let r;
    if(post)r=await fetch(lbUrl(),{method:'POST',body:JSON.stringify(p),headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',signal:ctl.signal,redirect:'follow'});
    else{const u=new URL(lbUrl());for(const [k,v] of Object.entries(p))u.searchParams.set(k,String(v));u.searchParams.set('_',Date.now());r=await fetch(u,{cache:'no-store',signal:ctl.signal,redirect:'follow'});}
    const j=await r.json();
    if(!j||!j.ok)throw new Error(j&&j.error||'No se pudo conectar. Probá de nuevo en un rato.');
    return j;
  }catch(e){
    if(e.name==='AbortError')throw new Error('La conexión tardó demasiado.');
    if(e instanceof TypeError)throw new Error('Sin conexión. ¿Hay internet?');
    throw e;
  }finally{clearTimeout(to);}
}
const auth=o=>{const a=acct();return {usuario:a.usuario,token:a.token,...o};};

/* ── Cifrado ── */
const cs=window.crypto&&window.crypto.subtle;
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=u=>{let s='';const b=new Uint8Array(u);for(let i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const unb64=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const r=atob(s),o=new Uint8Array(r.length);for(let i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o;};
async function pinKey(pin,sal){const base=await cs.importKey('raw',enc.encode(String(pin)),'PBKDF2',false,['deriveKey']);
  return cs.deriveKey({name:'PBKDF2',salt:sal,iterations:250000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function newKeyPair(pin){
  const kp=await cs.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']);
  const pub=await cs.exportKey('jwk',kp.publicKey),priv=await cs.exportKey('jwk',kp.privateKey);
  const sal=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await cs.encrypt({name:'AES-GCM',iv},await pinKey(pin,sal),enc.encode(JSON.stringify(priv)));
  return {local:{pub:JSON.stringify(pub),priv},remote:{pub:JSON.stringify(pub),priv:b64(ct),sal:b64(sal),iv:b64(iv),v:1}};
}
async function openRemote(r,pin){
  const k=await pinKey(pin,unb64(r.sal));
  const pt=await cs.decrypt({name:'AES-GCM',iv:unb64(r.iv)},k,unb64(r.priv));
  return {pub:r.pub,priv:JSON.parse(dec.decode(pt))};
}
async function myPriv(){if(!S.key)return null;if(!S.key.ck)S.key.ck=await cs.importKey('jwk',S.key.priv,{name:'ECDH',namedCurve:'P-256'},false,['deriveKey']);return S.key.ck;}
async function convKey(name){
  const u=userOf(name);if(!u||!u.pub)return null;
  const c=S.keys[lc(name)];if(c&&c.pub===u.pub)return c.k;
  const pub=await cs.importKey('jwk',JSON.parse(u.pub),{name:'ECDH',namedCurve:'P-256'},false,[]);
  const k=await cs.deriveKey({name:'ECDH',public:pub},await myPriv(),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  S.keys[lc(name)]={pub:u.pub,k};return k;
}
async function seal(name,obj){const k=await convKey(name);if(!k)throw new Error(`${name} todavía no abrió su chat: cuando lo abra, le podés escribir.`);
  const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await cs.encrypt({name:'AES-GCM',iv},k,enc.encode(JSON.stringify(obj)));return b64(iv)+'.'+b64(ct);}
async function unseal(name,cont){const k=await convKey(name);if(!k)return null;const [iv,ct]=String(cont).split('.');
  try{return JSON.parse(dec.decode(await cs.decrypt({name:'AES-GCM',iv:unb64(iv)},k,unb64(ct))));}catch(_){return null;}}

/* ── Datos guardados en este dispositivo ── */
const kMsgs=()=>'bloques-chat-msgs-'+lc(S.me),kRead=()=>'bloques-chat-read-'+lc(S.me),kKey='bloques-chatkey-v1';
// Un nombre de usuario de verdad (nunca null, vacío ni el texto «null»/«undefined» que deja un error).
function nombreOk(n){return typeof n==='string'&&n.trim()!==''&&!/^(null|undefined)$/i.test(n.trim());}
function loadLocal(){
  const a=acct();S.me=a?a.usuario:'';S.msgs=[];S.last=0;S.read={};S.plain={};S.keys={};S.key=null;
  try{socLocal();}catch(_){}
  if(!a)return;
  const m=ls.json(kMsgs(),null);if(m&&Array.isArray(m.list)){S.msgs=m.list;S.last=m.last||0;}
  // v63: limpieza de charlas «null» que quedaron guardadas. Esos mensajes sí llegaron a la planilla (con el nombre
  // bien): se borran de acá y se vuelven a pedir desde un poco antes, así reaparecen en la charla correcta.
  const malos=S.msgs.filter(x=>!x||!nombreOk(x.de)||!nombreOk(x.para));
  if(malos.length){S.msgs=S.msgs.filter(x=>x&&nombreOk(x.de)&&nombreOk(x.para));const t0=Math.min(...malos.map(x=>Number(x&&x.t)||0).filter(Boolean));
    if(t0)S.last=Math.min(S.last,t0-60000);ls.set(kMsgs(),JSON.stringify({last:S.last,list:S.msgs}));}
  // Lo que se estaba mandando cuando se cerró la página queda como «No se mandó» (se puede reintentar).
  for(const x of S.msgs)if(x.tmp){x.sending=false;x.fail=true;if(typeof x.p==='string'){try{S.plain[x.id]=JSON.parse(x.p);}catch(_){}}}
  const B=ls.json(kBorr(),{});S.borr=B&&typeof B==='object'?B:{};
  S.invSt=ls.json(kInvSt(),{})||{};
  {const G=ls.json(kGrupos(),[]);S.grupos=Array.isArray(G)?G:[];}S.am=amLimpio(ls.json(kAm(),null));S.amOk=false;try{S.espero=JSON.parse(sessionStorage.getItem('bloques-chat-espero')||'null');}catch(_){S.espero=null;}
  S.read=ls.json(kRead(),{});
  const k=ls.json(kKey,null);if(k&&lc(k.usuario)===lc(S.me)&&k.priv)S.key={pub:k.pub,priv:k.priv};
  prune();
}
function prune(){const corte=Date.now()-DIAS*864e5;S.msgs=S.msgs.filter(m=>m.t>corte&&!borradoLocal(m)).slice(-3000);}
/* ── Borrar chats (v63): sólo para vos. La planilla guarda «borrado hasta tal hora» por charla y no te devuelve
   lo anterior; si el otro te escribe de nuevo, la charla vuelve con lo nuevo. ── */
const kBorr=()=>'bloques-chat-borr-'+lc(S.me);
function borradoLocal(m){const o=conv(m),h=S.borr&&S.borr[o];return !!h&&m.t<=h&&!m.tmp;}
function aplicarBorrados(B){let ch=false;for(const [k,t] of Object.entries(B||{})){const v=Number(t)||0;if(v>(S.borr[lc(k)]||0)){S.borr[lc(k)]=v;ch=true;}}
  if(ch){ls.set(kBorr(),JSON.stringify(S.borr));const n=S.msgs.length;S.msgs=S.msgs.filter(m=>!borradoLocal(m));if(S.msgs.length!==n)saveMsgs();}return ch;}
async function borrarChat(name){
  // La marca usa la hora de la planilla (la de los mensajes), no el reloj de este dispositivo.
  if(!nombreOk(name))return;const k=lc(name),t=lastAny(name);
  if(t>(S.borr[k]||0)){S.borr[k]=t;ls.set(kBorr(),JSON.stringify(S.borr));}S.msgs=S.msgs.filter(m=>!(conv(m)===k&&m.tmp)&&!borradoLocal(m));saveMsgs();
  S.delFor=null;if(lc(S.con)===k){S.con=null;S.view='list';}$('.cx-panel').dataset.sig='';render();badges();
  try{const j=await call(auth({accion:'chatBorrar',con:name}));if(j.hasta)aplicarBorrados({[k]:j.hasta});}
  catch(e){S.err=/desconocida/i.test(String(e.message))?'En este dispositivo quedó borrado. Para borrarlo en los demás falta una actualización del juego.':String(e.message||e);render();}
}
const lastAny=n=>{let t=0;for(const m of S.msgs)if(conv(m)===lc(n)&&m.t>t)t=m.t;return t;};
function saveMsgs(){ls.set(kMsgs(),JSON.stringify({last:S.last,list:S.msgs}));}
function saveRead(){ls.set(kRead(),JSON.stringify(S.read));}
const userOf=n=>S.users.find(u=>lc(u.usuario)===lc(n));
const other=m=>lc(m.de)===lc(S.me)?m.para:m.de;
/* ── Grupos (v66): los mensajes de un grupo van con para = «g:<id>». La charla de un mensaje es el grupo o el otro. ── */
const esGK=k=>/^g:/i.test(String(k||''));
const esG=m=>esGK(m&&m.para);
const conv=m=>esG(m)?lc(m.para):lc(other(m));
const grupoDe=k=>{const id=lc(k).replace(/^g:/,'');return S.grupos.find(g=>lc(g.id)===id)||null;};
const conNombre=k=>esGK(k)?((grupoDe(k)||{}).n||'Grupo'):k;
const kGrupos=()=>'bloques-chat-grupos-'+lc(S.me);
/* ── Amigos (v67) ── */
const kAm=()=>'bloques-chat-amigos-'+lc(S.me);
const amLimpio=o=>({a:Array.isArray(o&&o.a)?o.a.filter(nombreOk):[],in:Array.isArray(o&&o.in)?o.in.filter(nombreOk):[],out:Array.isArray(o&&o.out)?o.out.filter(nombreOk):[]});
function amEstado(n){const k=lc(n);if(S.am.a.some(x=>lc(x)===k))return 'amigo';if(S.am.in.some(x=>lc(x)===k))return 'te-pidio';if(S.am.out.some(x=>lc(x)===k))return 'pediste';return '';}
function avisarAmigos(){try{window.dispatchEvent(new CustomEvent('bloques-amigos',{detail:{amigos:S.am.a.slice(),in:S.am.in.slice(),out:S.am.out.slice()}}));}catch(_){}}
function guardarAmigos(o,primera){
  const n=amLimpio(o),antes=S.am,a=JSON.stringify(n),ch=a!==JSON.stringify(antes);S.am=n;S.amOk=true;
  if(!ch)return false;ls.set(kAm(),a);
  // Una solicitud nueva: un aviso chico (en partida, sólo el «tic»).
  if(!primera){const nuevas=n.in.filter(x=>!antes.in.some(y=>lc(y)===lc(x)));for(const x of nuevas){if(H.busy())beep('soft');else{beep('msg');toast(x,'Te mandó una solicitud de amistad 🤝',x);}}}
  avisarAmigos();return true;}
async function amAccion(accion,p,ok){
  if(SOC.c&&!p.pin&&(accion==='amigoPedir'||(accion==='amigoResponder'&&p.si))){S.pinPara={accion,p,ok,de:S.view==='pin107'?'list':S.view};S.view='pin107';S.err='';p0().dataset.sig='';render();setTimeout(()=>$('#cx-pin107')?.focus(),60);return;}
  try{const j=await call(auth({accion,...p}));if(j.amigos)guardarAmigos(j.amigos);if(ok)S.err='';poll();return j;}
  catch(e){S.err=/desconocida/i.test(String(e.message))?'Agregar amigos todavía no está disponible: falta una actualización del juego.':String(e.message||e);}
  finally{p0().dataset.sig='';render();}
}
const pedirAmistad=n=>amAccion('amigoPedir',{para:n},true);
const responderAmistad=(n,si)=>amAccion('amigoResponder',{de:n,si:si?1:0},true);
const cancelarAmistad=n=>amAccion('amigoCancelar',{para:n},true);
const quitarAmigo=n=>amAccion('amigoQuitar',{con:n},true);
function guardarGrupos(L){if(!Array.isArray(L))return false;const a=JSON.stringify(L),ch=a!==JSON.stringify(S.grupos);S.grupos=L;if(ch)ls.set(kGrupos(),a);return ch;}
function unreadFrom(n){const r=S.read[lc(n)]||0;if(oc(n))return 0;if(esGK(n))return S.msgs.filter(m=>conv(m)===lc(n)&&lc(m.de)!==lc(S.me)&&!oc(m.de)&&m.tipo!=='reac'&&m.t>r).length;return S.msgs.filter(m=>lc(m.de)===lc(n)&&lc(m.para)===lc(S.me)&&m.tipo!=='reac'&&m.t>r).length;}
function unreadTotal(){const seen=new Set();let n=0;for(const m of S.msgs){if(oc(m.de))continue;if(esG(m)){if(lc(m.de)!==lc(S.me)&&m.tipo!=='reac'&&m.t>(S.read[conv(m)]||0))n++;continue;}if(lc(m.para)!==lc(S.me)||m.tipo==='reac')continue;const r=S.read[lc(m.de)]||0;if(m.t>r)n++;seen.add(lc(m.de));}return n;}

/* ── Consultas periódicas ──
   v76: si está el «latido» (chat/latido.js), la consulta la hace él para toda la página: el chat sólo le dice qué
   necesita (armarChat) y procesa la respuesta (recibirChat). Si la planilla es vieja, vuelve a preguntar solo, como antes. */
const conLatido=()=>!!(window.LATIDO&&LATIDO.usable());
const msChat=()=>document.hidden?30000:S.open&&S.view==='conv'?2000:S.open?3000:0;
function schedule(){
  clearTimeout(S.timer);if(!acct()||S.unsupported)return;
  if(conLatido()){LATIDO.registrar('chat',PARTE);return;}   // el latido ajusta su paso (2 s con una charla abierta)
  // v57: más seguido (los mensajes tardaban). Con la charla abierta, cada 2 s.
  const ms=document.hidden?30000:S.open&&S.view==='conv'?2000:S.open?3000:4000;
  S.timer=setTimeout(poll,ms);
}
function cuentaAlDia(){const a=acct();if(!a){if(S.me){loadLocal();render();}return null;}if(lc(a.usuario)!==lc(S.me)){loadLocal();render();}return a;}
function armarChat(p){
  Object.assign(p,{estado:{m:effMode(),j:String(H.game()||''),g:!!H.busy()},desde:S.last});
  const pend=invPendientes();if(pend.length)p.invs=pend;
  if(S.open&&S.view==='conv'&&S.con&&!esGK(S.con)&&Date.now()-S.typedAt<4000)p.escribe=S.con;
  if(S.open&&S.view==='conv'&&S.con&&!esGK(S.con)&&!document.hidden){const t=lastFrom(S.con);if(t&&S.lastSeenSent[lc(S.con)]!==t){p.leido={con:S.con,t};S.lastSeenSent[lc(S.con)]=t;}}
  if(conLatido())p.q.pr=1;   // quién está conectado viene en el latido (la lista entera, cada 5 minutos)
  return p;
}
// v76: lo de «en línea» que trae el latido se aplica a la lista que ya tenemos (sin bajarla entera).
function aplicarPresencia(pr){
  if(!Array.isArray(pr)||!S.users.length)return false;
  const M=new Map(pr.map(x=>[lc(x[0]),x[1]]));let falta=false;
  for(const k of M.keys())if(!S.users.some(u=>lc(u.usuario)===k))falta=true;
  const on=a=>a.filter(u=>u.enLinea).map(u=>lc(u.usuario)).sort().join(',');const antes=on(S.users);
  S.users=S.users.map(u=>{const k=lc(u.usuario),en=M.has(k);return en===u.enLinea&&JSON.stringify(u.estado||null)===JSON.stringify(en?M.get(k):null)?u:{...u,enLinea:en,estado:en?M.get(k):null};});
  S.users.sort((a,b)=>(b.enLinea-a.enLinea)||a.usuario.localeCompare(b.usuario));
  if(on(S.users)!==antes)avisarAmigos();
  try{revisarConexiones();}catch(_){}
  return falta;
}
async function recibirChat(j){
    if(!cuentaAlDia())return;
    S.ver=Number(j.version)||S.ver;S.err='';S.typing=j.escribiendo||[];S.vistos=j.vistos||{};
    const falta=j.latido?aplicarPresencia(j.pr):false;
    const ugCambio=j.latido&&j.ug&&S.ug&&j.ug!==S.ug;if(j.latido&&j.ug)S.ug=j.ug;   // v76: la planilla avisa cuando cambió la lista (frase, estado, avatar…)
    if(ugCambio||Date.now()-S.usersAt>(j.latido&&Array.isArray(j.pr)?300000:30000)||falta||(j.t>S.last&&!S.users.length)){await loadUsers();await decryptAll();}
    // Planilla v11: si hay mensajes nuevos vienen en la misma respuesta (una consulta menos), y avisa si te invitaron.
    if(j.inv&&H.inbox&&j.inv!==S.lastInv){S.lastInv=j.inv;try{H.inbox(j.inv);}catch(_){}}
    const invCh=j.invs?invGuardarSt(j.invs):false;if(invCh&&$('.cx-panel'))$('.cx-panel').dataset.sig='';
    if(j.borr&&aplicarBorrados(j.borr)&&S.open){$('.cx-panel').dataset.sig='';render();badges();}
    if(j.amigos)guardarAmigos(j.amigos,!S.amOk);
    if(Array.isArray(j.grupos)){S.grSup=true;S.pollOk=Date.now();const gch=guardarGrupos(j.grupos);if(S.open&&(gch||(S.view==='conv'&&esGK(S.con)&&S.gPido&&S.gPido.k===S.con))){$('.cx-panel').dataset.sig='';render();}}
    if(j.t>S.last)await fetchNew(Array.isArray(j.mensajes)?j:null);
    else if(S.open)render();
    checkDeferred();invCorregir();
}
function errorChat(e){
    const m=String(e&&e.message||e);
    if(/desconocida/i.test(m)){if(conLatido()||(window.LATIDO&&LATIDO.viejo&&/latido/.test(m)))return;S.unsupported=true;S.err='El chat todavía no está disponible: falta una actualización del juego.';}
    else if(/sesión venció/i.test(m)){S.err='Tu sesión venció: volvé a entrar con tu usuario y PIN.';}
    else S.err=m;
    if(S.open)render();
}
const PARTE={armar:p=>{if(cuentaAlDia())armarChat(p);},recibir:j=>recibirChat(j),ms:msChat,error:e=>{if(!/desconocida/i.test(String(e&&e.message||e)))errorChat(e);}};
async function poll(){
  if(conLatido()){LATIDO.registrar('chat',PARTE);LATIDO.ahora();return;}   // v76: la consulta la hace el latido
  const a=cuentaAlDia();if(!a)return;
  if(S.polling){schedule();return;}S.polling=true;
  try{
    const j=await call(auth(armarChat({accion:'chat'})));
    await recibirChat(j);
  }catch(e){errorChat(e);
  }finally{S.polling=false;schedule();}
}
// Si la planilla no conoce «latido», el chat vuelve a preguntar por su cuenta (como en la v75).
window.addEventListener('bloques-caras',()=>{try{const p=$('.cx-panel');if(p&&S.open){p.dataset.sig='';render();}}catch(_){}});   // v82: llegaron caras de gauchos
window.addEventListener('bloques-latido-viejo',()=>{S.err='';schedule();if(!S.polling)setTimeout(poll,200);});
async function loadUsers(){try{const j=await call({accion:'usuarios'},false);if(Array.isArray(j.usuarios)){try{if(window.TITULOS)TITULOS.guardarLista(j.usuarios,j.cau);}catch(_){}try{if(window.CARAS)CARAS.ver(j.usuarios);}catch(_){}const on=a=>a.filter(u=>u.enLinea).map(u=>lc(u.usuario)).sort().join(',');const ch=on(j.usuarios)!==on(S.users);S.users=j.usuarios;S.usersAt=Date.now();if(ch)avisarAmigos();try{revisarConexiones();}catch(_){}}}catch(_){}}
const lastFrom=n=>{let t=0;if(esGK(n)){for(const m of S.msgs)if(conv(m)===lc(n)&&lc(m.de)!==lc(S.me)&&m.t>t)t=m.t;return t;}for(const m of S.msgs)if(!esG(m)&&lc(m.de)===lc(n)&&m.t>t)t=m.t;return t;};
async function fetchNew(pre){
  const j=pre||await call(auth({accion:'mensajes',desde:S.last}));
  const known=new Set(S.msgs.map(m=>m.id)),fresh=[];
  for(const m of j.mensajes||[]){if(m.t>S.last)S.last=m.t;if(known.has(m.id)||!nombreOk(m.de)||!nombreOk(m.para)||borradoLocal(m))continue;
    // Si un «No se mandó» en realidad sí llegó (se cortó la respuesta), se reemplaza por el de la planilla.
    if(lc(m.de)===lc(S.me)&&typeof m.p==='string'){const i=S.msgs.findIndex(x=>x.tmp&&lc(x.para)===lc(m.para)&&x.p===m.p&&Math.abs(x.t-m.t)<5*60e3);if(i>=0){delete S.plain[S.msgs[i].id];S.msgs.splice(i,1);}}
    S.msgs.push(m);fresh.push(m);}
  const first=!S.inited;S.inited=true;
  if(!fresh.length){saveMsgs();if(S.open)render();return;}
  prune();saveMsgs();await decryptAll();
  esperoRevisar(fresh);try{citaRevisar(fresh,first);}catch(_){}
  if(!first){for(const m of fresh)if(lc(m.de)!==lc(S.me))arrived(m);}
  else{// Al abrir la app: si te escribieron mientras no estabas, un aviso con el resumen.
    const r=S.read,nuevos=fresh.filter(m=>(esG(m)?lc(m.de)!==lc(S.me):lc(m.para)===lc(S.me))&&m.tipo!=='reac'&&m.t>(r[conv(m)]||0)&&!(S.open&&S.view==='conv'&&lc(S.con)===conv(m)));
    if(nuevos.length){S.pending.push(...nuevos);checkDeferred();}}
  render();badges();
}
async function decryptAll(){
  for(const m of S.msgs){if(S.plain[m.id]||m.tipo==='zumbido'||(m.tmp&&typeof m.p!=='string'))continue;
    if(typeof m.p==='string'){try{S.plain[m.id]=JSON.parse(m.p);}catch(_){S.plain[m.id]=null;}continue;}
    if(S.key&&cs)S.plain[m.id]=await unseal(other(m),m.cont).catch(()=>null);}
}
// Mensajes viejos (v5–v11) que este dispositivo no puede abrir sin el PIN.
const viejoCerrado=m=>m.tipo!=='zumbido'&&!m.tmp&&typeof m.p!=='string'&&!S.plain[m.id];
// Desde la planilla v12 el chat anda con la cuenta: el texto se manda y la planilla lo guarda cerrado.
function sinV12(e){const t=String(e&&e.message||e);return S.ver&&S.ver<12&&/vacío|cifrado|inválido/i.test(t)?'Para escribir sin PIN hay que actualizar la planilla a la versión 12 (pegar el Codigo.gs nuevo y publicar una Nueva versión).':t;}

/* ── Avisos ── */
let AC=null;
function beep(kind){
  try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
    const t0=AC.currentTime,notes=kind==='zumbido'?[[90,.06],[110,.06],[90,.06],[110,.06],[90,.06],[110,.06]]:kind==='soft'?[[880,.08]]:[[784,.1],[1175,.18]];
    let t=t0;for(const [f,d] of notes){const o=AC.createOscillator(),g=AC.createGain();o.type=kind==='zumbido'?'sawtooth':'sine';o.frequency.value=f;o.connect(g).connect(AC.destination);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(kind==='zumbido'?.08:.12,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o.stop(t+d+.02);o.onended=()=>{try{o.disconnect();g.disconnect();}catch(_){}};t+=d*.9;}
  }catch(_){}
}
/* ── Invitaciones que quedan en el chat (planilla v15) ──
   Cada invitación llega como una tarjeta {card:{inv,j,t,d}}. El estado (esperando, aceptada, rechazada, cancelada,
   vencida, vieja) se pide junto con la consulta periódica, sólo de las que todavía pueden cambiar. */
// «vencida» puede volver a «esperando» si el que invita estuvo sin señal un rato: se sigue preguntando hasta 2 horas.
const INV_FIN=['aceptada','rechazada','cancelada','vieja'];
const kInvSt=()=>'bloques-chat-invst-'+lc(S.me);
function invCard(m){const o=S.plain[m.id];return o&&o.card&&o.card.inv?o.card:null;}
function invPendientes(){const out=[];for(let i=S.msgs.length-1;i>=0&&out.length<20;i--){const m=S.msgs[i],c=invCard(m),e=c&&S.invSt[c.inv];if(c&&!oc(m.de)&&!INV_FIN.includes(e)&&!(e==='vencida'&&Date.now()-m.t>2*3600e3))out.push(c.inv);}return out;}
function invGuardarSt(o){let ch=false;for(const [id,e] of Object.entries(o||{}))if(S.invSt[id]!==e){S.invSt[id]=e;ch=true;}
  if(ch){const keep={};for(const m of S.msgs){const c=invCard(m);if(c&&S.invSt[c.inv])keep[c.inv]=S.invSt[c.inv];}S.invSt=keep;ls.set(kInvSt(),JSON.stringify(keep));}return ch;}
const INV_URL={bloquear:'./',truco:'truco.html',uno:'uno.html',poblar:'poblar.html',ajedrez:'ajedrez.html',ludo:'ludo.html',pool:'pool.html',invasores:'invasores.html',marcar:'marcar.html',fortinar:'fortinar.html'},INV_KEY={bloquear:'blq-accept',truco:'truco-accept',uno:'uno-accept',poblar:'poblar-accept',ajedrez:'ajedrez-accept',ludo:'ludo-accept',pool:'pool-accept',invasores:'invasores-accept',marcar:'marcar-accept',fortinar:'fortinar-accept'};
function invCardHtml(c,m){
  const mine=lc(m.de)===lc(S.me),otro=mine?m.para:m.de,e=S.invSt[c.inv]||(Date.now()-m.t>6*3600e3?'vieja':'esperando'),busy=S.invBusy[c.inv];
  const ic={bloquear:'🧱',poblar:'🏘️',truco:'🃏',uno:'🎴',ajedrez:'♟️',ludo:'🎲',pool:'🎱',invasores:'👾',marcar:'🎯',fortinar:'🏰'}[c.j]||'🎮',nom=GAMES[c.j]||'jugar';
  const est={esperando:mine?'Esperando que entre…':'Te está esperando',aceptada:mine?'✓ Entró':'✓ Entraste',rechazada:mine?'Dijo «ahora no»':'Dijiste «ahora no»',
    cancelada:mine?'La cancelaste':'La canceló',vencida:mine?'Venció':'Ya no está esperando',vieja:'Invitación anterior'}[e]||'';
  let btn='';
  if(busy)btn=`<span class="cx-inv-b"><i class="cx-spin"></i></span>`;
  else if(e==='esperando')btn=mine?`<span class="cx-inv-b"><button type="button" class="cx-inv-x" data-a="invcancel" data-id="${esc(c.inv)}">Cancelar invitación</button></span>`
    :`<span class="cx-inv-b"><button type="button" class="cx-inv-no" data-a="invno" data-id="${esc(c.inv)}">Ahora no</button><button type="button" class="cx-cplay" data-a="inventrar" data-id="${esc(c.inv)}" data-j="${esc(c.j)}">▶ Entrar</button></span>`;
  else if(e==='vencida'&&!mine)btn=`<span class="cx-inv-msg">Ya no está esperando. ¿Le mandás un mensaje o lo invitás vos?</span><span class="cx-inv-b"><button type="button" class="cx-cplay" data-a="invitar" data-u="${esc(otro)}">🎮 Invitarlo vos</button></span>`;
  return `<b>${ic} ${mine?`Invitaste a ${esc(otro)}`:`${esc(otro)} te invitó`} a ${esc(nom)}</b>${c.d?`<span>${esc(c.d)}</span>`:''}<span class="cx-inv-st st-${e}">${esc(est)}</span>${btn}`;
}
async function invAccion(a,id,j){
  const ac=acct();if(!ac)return;
  if(a==='inventrar'){S.invBusy[id]=true;render();
    try{sessionStorage.setItem(INV_KEY[j]||'blq-accept',id);}catch(_){}
    close();location.href=INV_URL[j]||'./';return;}
  S.invBusy[id]=true;$('.cx-panel').dataset.sig='';render();
  try{await call(auth({accion:a==='invno'?'rechazar':'cancelar',id}));invGuardarSt({[id]:a==='invno'?'rechazada':'cancelada'});}
  catch(e){S.err=String(e.message||e);}
  delete S.invBusy[id];$('.cx-panel').dataset.sig='';render();
}
function preview(m){if(m.tipo==='zumbido')return '📳 ¡Te mandó un zumbido!';const o=S.plain[m.id];if(o&&o.sys)return '👥 '+o.sys;if(o&&o.card&&o.card.am)return o.card.am==='si'?'🤝 Ahora son amigos':'🤝 Te mandó una solicitud de amistad';if(o&&o.card&&o.card.ll)return '📣 '+(o.card.t||'¿Quién se prende?');if(o&&o.card&&o.card.inv)return '🎮 Te invitó a '+(GAMES[o.card.j]||'jugar');if(o&&o.card&&o.card.cita)return o.card.t||'🔗 Entró por tu link';if(o&&o.card)return '🃏 '+(o.card.t||'Compartió una partida')+(o.x?' · '+o.x:'');return o&&o.x?o.x:'💬 Mensaje nuevo';}
function arrived(m){
  if(m.tipo==='reac'||oc(m.de))return;
  try{if(lc(m.de)!==lc(S.me)){const ver=()=>{const o=S.plain[m.id];if(o&&o.card&&o.card.rg)window.dispatchEvent(new CustomEvent('blq-regalo',{detail:{de:m.de}}));return !!o;};if(!ver())setTimeout(()=>{if(!ver())setTimeout(ver,4000);},1200);}}catch(_){}   // v108: llegó un regalo para la estancia (el texto puede tardar un instante en abrirse)
  const from=m.de,key=esG(m)?m.para:from,viewing=S.open&&S.view==='conv'&&lc(S.con)===lc(key)&&!document.hidden;
  if(viewing){if(m.tipo==='zumbido')shake();else beep('soft');markRead(key);return;}
  if(ST.m==='dnd'){badges();return;}
  if(document.hidden){sysNotify(m);flashTitle();}
  if(H.busy()){beep(m.tipo==='zumbido'?'soft':'soft');FP.ms.push(m);badges();return;}   // v77: se cuentan para «Recibiste X mensajes»
  notice(m);
}
function notice(m){
  if(m.tipo==='zumbido'){shake();beep('zumbido');try{navigator.vibrate&&navigator.vibrate([120,60,120,60,200]);}catch(_){}}
  else beep('msg');
  if(esG(m))toast(conNombre(m.para),`${m.de}: ${preview(m)}`,m.para);else toast(m.de,preview(m));
}
function checkDeferred(){
  if(!S.pending.length||H.busy())return;
  if(ST.m==='dnd'){S.pending.length=0;return;}
  // (v67) Lo que ya leíste —acá o en otro dispositivo— no vuelve a avisar.
  const list=S.pending.splice(0).filter(m=>!(S.open&&S.view==='conv'&&lc(S.con)===conv(m))&&m.t>(S.read[conv(m)]||0));if(!list.length)return;
  const keys=[...new Set(list.map(m=>esG(m)?m.para:m.de))],names=keys.map(conNombre);
  if(list.some(m=>m.tipo==='zumbido'))beep('zumbido');else beep('msg');
  if(list.length===1){const m=list[0];if(esG(m))toast(conNombre(m.para),`${m.de}: ${preview(m)}`,m.para);else toast(m.de,preview(m));return;}
  toast(names.length===1?names[0]:names.slice(0,3).join(', '),`Te ${list.length===1?'escribió':'escribieron'}: ${list.length} mensajes nuevos.`,keys.length===1?keys[0]:null);
}
function shake(){const el=S.open?$('.cx-panel'):document.body;if(!el)return;el.classList.remove('cx-shake');void el.offsetWidth;el.classList.add('cx-shake');setTimeout(()=>el.classList.remove('cx-shake'),800);}
let baseTitle=document.title,titleTimer=0;
function flashTitle(){if(titleTimer)return;baseTitle=document.title.replace(/^\(\d+\) /,'');let on=false;titleTimer=setInterval(()=>{const n=unreadTotal();if(!document.hidden||!n){clearInterval(titleTimer);titleTimer=0;document.title=baseTitle;return;}on=!on;document.title=on?`(${n}) 💬 Mensaje nuevo`:baseTitle;},1200);}
function sysNotify(m){
  try{if(!('Notification' in window)||Notification.permission!=='granted')return;
    const g=esG(m),u=userOf(m.de),n=new Notification(g?`👥 ${conNombre(m.para)}`:`${u?u.avatar+' ':''}${m.de}`,{body:g?`${m.de}: ${preview(m)}`:preview(m),tag:'bloques-chat-'+conv(m),silent:false});
    n.onclick=()=>{window.focus();open(g?m.para:m.de);n.close();};}catch(_){}
}
/* v77: avisos chiquitos arriba (una píldora, no un cartel) — «Recibiste X mensajes» al terminar la partida y «Se conectó…».
   Mientras jugás se guardan; cuando la partida termina (H.busy() pasa a falso) sale un solo aviso con todo junto. */
const FP={ms:[],cola:[],busy:false,k:'bloques-am-on-v77'};
function avisoAmigosOn(){return ls.get('bloques-aviso-amigos')!=='0';}
/* v81 · ZONA DE AVISOS (pedido del 31/10: «que los mensajes y notificaciones no tapen elementos importantes de la partida»).
   Todos los avisos pasajeros (mensajes del chat, píldoras, logros, globito del chat de la mesa y los carteles .toast de los
   juegos de mesa y cartas) van a UN solo lugar: la barra de arriba de cada juego, entre el botón «Juegos» y los botones de
   la derecha (tapan el título, nunca el tablero ni los botones). Si en un celular angosto no entra (menos de 180 px), van
   justo debajo de la barra, que en todos los juegos es la franja de los jugadores. Uno por vez: el nuevo reemplaza al anterior
   y los del chat esperan a que se vaya el cartel del juego. */
const ZN={on:false,modo:'',w:0};
const ZN_JUEGO=/(truco|uno|ludo|ajedrez|pool|poblar|sudoku|solitario|buscaminas)\.html$/.test(location.pathname)||/\/(truco|uno|ludo|ajedrez|pool|poblar|solos)\//.test(location.pathname);
function zonaCalc(){
  const root=document.documentElement,off=()=>{if(ZN.on){ZN.on=false;root.classList.remove('zn-on','zn-bajo','zn-juego');}};
  try{
    const bs=[...document.querySelectorAll('[data-chat-btn]')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<140;});
    if(!bs.length)return off();
    let hd=bs[0];while(hd.parentElement&&hd.parentElement!==document.body&&hd.getBoundingClientRect().width<innerWidth*0.8)hd=hd.parentElement;
    const R=hd.getBoundingClientRect();if(R.height<30||R.height>110||R.top>60)return off();
    // el hueco más ancho entre los botones de la barra (el título se puede tapar un ratito; los botones no)
    const iv=[...hd.querySelectorAll('button,a[href],[role=button],select,input')].map(e=>e.getBoundingClientRect()).filter(q=>q.width&&q.height&&q.bottom>R.top&&q.top<R.bottom).map(q=>[q.left,q.right]).sort((a,b)=>a[0]-b[0]);
    let x=R.left+4,l=x,r=x;for(const [a,b] of iv.concat([[R.right-4,R.right-4]])){if(a-6-(x+6)>r-l){l=x+6;r=a-6;}x=Math.max(x,b);}
    const w=r-l,barra=w>=180,s=root.style;
    s.setProperty('--zn-top',Math.round(barra?R.top+Math.max(3,(R.height-42)/2):R.bottom+6)+'px');
    s.setProperty('--zn-c',Math.round(barra?(l+r)/2:innerWidth/2)+'px');
    s.setProperty('--zn-w',Math.round(barra?Math.min(w,520):Math.min(420,innerWidth-20))+'px');
    ZN.on=true;ZN.modo=barra?'barra':'bajo';ZN.w=w;root.classList.add('zn-on');root.classList.toggle('zn-bajo',!barra);root.classList.toggle('zn-juego',ZN_JUEGO);
  }catch(_){off();}
}
addEventListener('resize',()=>setTimeout(zonaCalc,60));addEventListener('orientationchange',()=>setTimeout(zonaCalc,300));
setInterval(()=>{if(!document.hidden)zonaCalc();},2000);setTimeout(zonaCalc,400);
const znCartel=()=>[...document.querySelectorAll('.toast')].some(t=>t.offsetParent!==null&&getComputedStyle(t).opacity!=='0'&&t.textContent.trim());
const znLogro=()=>!!document.querySelector('.lg-aviso.on,.oro-fly.on,.oro-lvp');   // v82: también el «+N de oro» y «¡Subiste de nivel!»
// En la zona: espera (hasta ~5 s) si hay un cartel del juego o un logro, y saca el aviso anterior (uno por vez).
function znPoner(box,el,ms,n=0){
  zonaCalc();
  if(ZN.on&&n<12&&(znCartel()||znLogro())){setTimeout(()=>znPoner(box,el,ms,n+1),420);return;}
  if(ZN.on)box.querySelectorAll('.cx-toast').forEach(x=>x.remove());
  box.appendChild(el);while(box.children.length>3)box.firstChild.remove();
  // el tiempo corre desde que se ve (no desde que llegó), y en la zona se va un poco antes
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),400);},ZN.on?Math.min(ms,4800):ms);}
window.ZONA_AVISOS={calc:zonaCalc,get on(){return ZN.on;},get modo(){return ZN.modo;}};
// v89: en las páginas con la interfaz nueva (html.bq-avisos), los avisos chicos van por la cola única de BLQ_UI (de a uno, arriba,
// 500 ms sin aceptar toques). En el resto (el inicio de siempre) siguen como antes.
function porCola(){try{return !!(window.BLQ_UI&&BLQ_UI.aviso&&document.documentElement.classList.contains('bq-avisos'));}catch(_){return false;}}
function mini(txt,sub,onTap,cls){
  if(porCola()){BLQ_UI.aviso({titulo:txt,texto:sub||'',tipo:'amigo',accion:onTap?{texto:'Ver',fn:onTap}:null});return null;}
  const box=$('.cx-toasts');if(!box)return null;const el=document.createElement('button');el.type='button';el.className='cx-toast cx-mini'+(cls?' '+cls:'');
  el.innerHTML=`<span><b>${esc(txt)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>`;
  el.onclick=()=>{el.remove();try{onTap&&onTap();}catch(_){}};
  znPoner(box,el,5200);return el;}
function finPartida(){
  const L=FP.ms.splice(0).filter(m=>m.t>(S.read[conv(m)]||0)&&!(S.open&&S.view==='conv'&&lc(S.con)===conv(m)));
  if(!L.length||ST.m==='dnd')return;
  const keys=[...new Set(L.map(m=>esG(m)?m.para:m.de))],names=keys.map(conNombre),n=L.length;
  FP.msgT=Date.now();mini(`💬 Recibiste ${n} ${n===1?'mensaje':'mensajes'}`,(names.length>3?names.slice(0,3).join(', ')+'…':names.join(', ')),()=>open(keys.length===1?keys[0]:undefined),'cx-msgs');}
function revisarConexiones(){
  if(!S.users.length||!S.me)return;const now=Date.now();let D=ls.json(FP.k,null);if(!D||typeof D!=='object')D={t:0,v:{},a:{}};D.v=D.v||{};D.a=D.a||{};
  // Recién abrís (o volvés después de un rato): no avisa de los que ya estaban; sólo de los que se conectan desde ahora.
  const calla=!D.t||now-D.t>180000,A=new Set(S.am.a.map(lc)),me=lc(S.me);
  for(const u of S.users){const k=lc(u.usuario);if(!u.enLinea||!A.has(k)||k===me)continue;
    // Sin repetir: no avisa si estuvo conectado en los últimos 10 minutos (entra y sale) ni más de una vez cada media hora.
    if(!calla&&now-(D.v[k]||0)>600000&&now-(D.a[k]||0)>1800000&&avisoAmigosOn()){D.a[k]=now;if(!FP.cola.some(x=>lc(x)===k))FP.cola.push(u.usuario);}
    D.v[k]=now;}
  for(const o of [D.v,D.a])for(const k in o)if(now-o[k]>2*864e5)delete o[k];
  D.t=now;ls.set(FP.k,JSON.stringify(D));soltarConexiones();badges();}
function soltarConexiones(){
  if(!FP.cola.length||H.busy()||Date.now()-(FP.msgT||0)<5600)return;   // durante la partida espera (y no se apila con «Recibiste…»)
  const L=FP.cola.splice(0).filter(n=>{const u=userOf(n);return u&&u.enLinea&&!S.msgs.some(m=>!esG(m)&&lc(m.de)===lc(n)&&Date.now()-m.t<600000&&!(S.plain[m.id]&&S.plain[m.id].card&&S.plain[m.id].card.am));});   // si te acaba de escribir, ya sabés que está
  if(!L.length||ST.m==='dnd'||!avisoAmigosOn())return;
  const t=L.length===1?`🟢 ${L[0]} se conectó`:`🟢 Se conectaron ${L.length>3?L.slice(0,3).join(', ')+'…':L.slice(0,-1).join(', ')+' y '+L[L.length-1]}`;
  const u=L.length===1?userOf(L[0]):null,j=u&&u.estado&&GAMES[u.estado.j]?'en '+GAMES[u.estado.j]:'';
  mini(t,j?j+' · tocá para ver tus amigos':'Tocá para ver tus amigos',verAmigos,'cx-amon');}
function verAmigos(){S.tab='amigos';ls.set('bloques-chat-tab','amigos');S.view='list';S.con=null;open();const p=$('.cx-panel');if(p){p.dataset.sig='';render();}}
setInterval(()=>{if(S.open)return;   // con el chat abierto (que pausa el juego) no cuenta como «terminó la partida»
  let b=false;try{b=!!H.busy();}catch(_){}if(FP.busy&&!b)finPartida();FP.busy=b;if(!b)soltarConexiones();},1500);
function toast(who,txt,openWho=who){
  if(S.open)return;   // v91: con el chat abierto el mensaje ya se ve en la lista; no se encima el aviso «te escribieron»
  if(porCola()){const u=esGK(openWho)?{avatar:'👥'}:userOf(who),av=u&&typeof u.avatar==='string'&&u.avatar.length<=4?u.avatar:'💬';
    BLQ_UI.aviso({icono:av,titulo:who,texto:String(txt||'').slice(0,140),tipo:'amigo',accion:{texto:'Abrir',fn:()=>open(openWho||undefined)}});return;}
  const box=$('.cx-toasts');if(!box)return;const u=esGK(openWho)?{avatar:'👥',color:'#8b7cff'}:userOf(who);
  const el=document.createElement('button');el.type='button';el.className='cx-toast';
  el.innerHTML=`${u?avatar(u):'<span class="cx-av">💬</span>'}<span><b>${esc(who)}</b><small>${esc(txt).slice(0,140)}</small></span>`;
  el.onclick=()=>{el.remove();open(openWho||undefined);};
  znPoner(box,el,6500);
}
function badges(){
  const n=unreadTotal();
  document.querySelectorAll('[data-chat-btn]').forEach(b=>{let s=b.querySelector('.cx-badge');if(!n){if(s)s.remove();return;}if(!s){s=document.createElement('span');s.className='cx-badge';b.appendChild(s);}s.textContent=n>9?'9+':String(n);});
  // v77: puntito verde cuando hay amigos conectados · v79 (pedido del 26/10): va sobre «Gente» del inicio, no sobre el 💬 (parecía un mensaje nuevo); en los juegos no va.
  const A=new Set(S.am.a.map(lc)),on=S.users.filter(u=>u.enLinea&&A.has(lc(u.usuario))&&lc(u.usuario)!==lc(S.me)).length;
  document.querySelectorAll('[data-chat-btn] .cx-ondot').forEach(d=>d.remove());
  const g=document.getElementById('hub-gente');
  if(g){let d=g.querySelector('.cx-ondot');if(!on){if(d)d.remove();g.title='Gente';}else{if(!d){d=document.createElement('span');d.className='cx-ondot';d.setAttribute('aria-hidden','true');g.appendChild(d);}if(getComputedStyle(g).position==='static')g.style.position='relative';g.title=`Gente · ${on} ${on===1?'amigo conectado':'amigos conectados'}`;}}
  if(!document.hidden)document.title=baseTitle;
}

/* ── Vista ── */
const avatar=(u,big)=>`<span class="cx-av${big?' big':''}${u&&u.avatar==='🧑‍🌾'&&u.usuario&&window.CARAS&&CARAS.url(u.usuario)?' cara82-on':''}${(()=>{const m=u&&(u.marco||u.mc)||(u&&window.ORO&&lc(u.usuario||'')===lc(S.me||'')?ORO.marco():'');if(!/^[a-z]{2,12}$/.test(m||''))return '';try{ORO.css();}catch(_){}return ' av-mc-'+m;})()}" style="--avc:${/^#[0-9a-fA-F]{6}$/.test(u&&u.color||'')?u.color:'#7ce9e5'}"${u&&u.avatar==='🧑‍🌾'&&u.usuario?` data-cara-u="${esc(u.usuario)}"`:''}>${(()=>{const c=u&&u.avatar==='🧑‍🌾'&&u.usuario&&window.CARAS?CARAS.url(u.usuario):'';return c?`<img class="cara82" src="${c}" alt="">`:esc(u&&u.avatar||'🙂');})()}</span>`;   // v82: la cara del gaucho
const hora=t=>{const d=new Date(t),n=new Date();const hm=d.toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'});if(d.toDateString()===n.toDateString())return hm;const y=new Date(n-864e5);if(d.toDateString()===y.toDateString())return 'ayer '+hm;return d.toLocaleDateString('es-AR',{day:'numeric',month:'short'});};
const dia=t=>{const d=new Date(t),n=new Date();if(d.toDateString()===n.toDateString())return 'Hoy';if(d.toDateString()===new Date(n-864e5).toDateString())return 'Ayer';return d.toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'long'});};
function ensureDom(){
  if($('#cx-root'))return;
  const r=document.createElement('div');r.id='cx-root';
  r.innerHTML=`<div class="cx-scrim" hidden></div><aside class="cx-panel" hidden role="dialog" aria-modal="true" aria-label="Chat"></aside><div class="cx-toasts" aria-live="polite"></div>`;
  document.body.appendChild(r);
  $('.cx-scrim').onclick=close;
  const p=$('.cx-panel');
  p.addEventListener('click',onClick);
  p.addEventListener('focusout',e=>{if(e.target.id==='cx-frase')saveFrase(e.target.value);});
  p.addEventListener('input',e=>{if(e.target.id==='cx-in'){S.typedAt=Date.now();autoGrow(e.target);}
    if(e.target.id==='cx-gq'){S.gq=e.target.value;const l=$('.cx-list');if(l)l.innerHTML=filasGlobal();}
    if(e.target.id==='cx-aq'){S.aq=e.target.value;const l=$('.cx-list');if(l)l.innerHTML=filasAmigos();}});
  p.addEventListener('keydown',e=>{
    if(e.target.id==='cx-in'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send();}
    if(e.target.id==='cx-pin'&&e.key==='Enter'){e.preventDefault();activate();}
    if(e.target.id==='cx-frase'&&e.key==='Enter'){e.preventDefault();e.target.blur();}
    e.stopPropagation();
  });
  document.addEventListener('keydown',e=>{if(S.open&&e.key==='Escape'){e.preventDefault();e.stopPropagation();if(S.invFor){S.invFor=null;$('.cx-panel').dataset.sig='';render();}else if(S.pickFor){S.pickFor=null;render();}else if((S.view==='perfil'||S.view==='gop')&&S.con){S.view='conv';$('.cx-panel').dataset.sig='';render();}else if(S.view==='conv'||S.view==='perfil'||S.view==='share'||S.view==='gnuevo'){S.view='list';S.card=null;$('.cx-panel').dataset.sig='';render();}else close();}},true);
}
function autoGrow(t){t.style.height='auto';t.style.height=Math.min(t.scrollHeight,120)+'px';}
function convList(){
  const me=lc(S.me),by={};
  for(const m of S.msgs){const n=esG(m)?m.para:other(m);if(!nombreOk(n))continue;const o=lc(n);if(m.tipo==='reac'&&esG(m))continue;if(!by[o]||m.t>by[o].t)by[o]=m;}
  const users=S.users.filter(u=>nombreOk(u.usuario)&&lc(u.usuario)!==me&&!oc(u.usuario));   // v107: ni bloqueados ni silenciados
  for(const k of Object.keys(by))if(!esGK(k)&&!oc(k)&&!users.some(u=>lc(u.usuario)===k)){const m=by[k];users.push({usuario:other(m),avatar:'🙂',color:'#93a1b6',enLinea:false});}
  const gs=S.grupos.map(g=>({g,m:by['g:'+lc(g.id)]||null,k:'g:'+g.id}));
  return gs.concat(users.map(u=>({u,m:by[lc(u.usuario)]||null}))).sort((a,b)=>((b.m?b.m.t:0)-(a.m?a.m.t:0))||((b.g?1:0)-(a.g?1:0))||((b.u&&b.u.enLinea?1:0)-(a.u&&a.u.enLinea?1:0))||String(a.u?a.u.usuario:a.g.n).localeCompare(b.u?b.u.usuario:b.g.n));
}
function render(){
  const p=$('.cx-panel');if(!p||!S.open)return;
  const a=acct();
  if(!a){p.innerHTML=head('Chat')+`<div class="cx-empty"><p>Para chatear con tus amigos necesitás una cuenta (la misma de los juegos).</p><button type="button" class="cx-primary" data-a="cuenta">Crear cuenta o entrar</button></div>`;return;}
  if(S.unsupported){p.innerHTML=head('Chat')+`<div class="cx-empty"><p>${esc(S.err)}</p><p class="cx-dim">Es la misma planilla de la tabla: Extensiones › Apps Script, pegar el código nuevo e Implementar › Nueva versión.</p></div>`;return;}
  if(S.view==='conv'&&nombreOk(S.con)){renderConv(p);return;}
  if(S.view==='perfil'&&S.prof){p.dataset.sig='';renderProfile(p);return;}
  if(S.view==='gente'){p.dataset.sig='';renderGente(p);return;}
  if(S.view==='pin107'&&S.pinPara){p.dataset.sig='';renderPin107(p);return;}
  if(S.view==='gnuevo'){renderGrupoNuevo(p);return;}
  if(S.view==='gop'&&grupoDe(S.con)){renderGrupoOp(p);return;}
  if(S.view==='share'&&S.card){if(p.dataset.sig!=='share'){p.dataset.sig='share';renderShare(p);}else{const l=$('#cx-slist');if(l)l.innerHTML=shareRows();}return;}
  const tab=['charlas','amigos','global'].includes(S.tab)?S.tab:'charlas';
  const rows=(S.citaPick&&tab!=='global'?citaSheet():'')+(tab==='amigos'?filasAmigos():tab==='global'?filasGlobal():filasCharlas());
  if(p.dataset.sig==='list:'+tab&&$('#cx-frase')){$('.cx-list').innerHTML=rows;modeBtns();return;}   // (el elegidor del link va dentro de la lista)
  p.dataset.sig='list:'+tab;
  const a2=acct(),mine=userOf(S.me)||{},canAsk='Notification' in window&&Notification.permission==='default'&&!/iPhone|iPad/.test(navigator.userAgent);
  const nIn=S.am.in.length;
  // v91 · piel A: tu fila compacta (cara, nombre, «● estado · frase»); al tocarla se abren la frase y los tres estados.
  p.innerHTML=head('Charlas')+`<div class="cx-yo${S.yoOn?' on':''}"><button type="button" class="cx-yo-b" data-a="yo" aria-expanded="${!!S.yoOn}" aria-label="Tu estado y tu frase">${avatar({avatar:a2.avatar,color:a2.color})}<span class="cx-yo-t"><b>${esc(S.me)}</b><small>${yoTxt(mine)}</small></span><span class="cx-yo-c" aria-hidden="true">▾</span></button>
    <div class="cx-yo-x"><div class="cx-me"><div class="cx-me-r">
      <input id="cx-frase" maxlength="60" placeholder="Tu frase (la ven tus amigos)" value="${esc(ST.frase??mine.frase??'')}"></div></div>
    <div class="cx-modes" role="group" aria-label="Mi estado"><button type="button" data-a="modo" data-m="on">🟢 Conectado</button><button type="button" data-a="modo" data-m="aus">🌙 Ausente</button><button type="button" data-a="modo" data-m="dnd">⛔ No molestar</button></div><button type="button" class="cx-ask cx-gente-b" data-a="gente" data-sin-ico>🛡️ Gente y cuidado <small>bloqueados, silenciados y modo cuidado</small></button></div></div>`+
    `<div class="cx-tabs" role="tablist" aria-label="Listas">${[['charlas','Charlas'],['amigos','Amigos'],['global','Buscar']].map(([k,t])=>`<button type="button" role="tab" data-a="tab" data-t="${k}" aria-selected="${k===tab}" class="${k===tab?'on':''}">${t}${k==='amigos'&&nIn?` <span class="cx-n">${nIn}</span>`:''}</button>`).join('')}</div>`+
    (S.err?`<p class="cx-err cx-pad">${esc(S.err)}</p>`:'')+(tab!=='global'&&a2?`<button type="button" class="cx-ask cx-citab" data-a="citaPick">🔗 Invitar con un link <small>para WhatsApp, sin abrir un juego</small></button>`:'')+(tab==='charlas'?`<button type="button" class="cx-ask cx-gnew" data-a="gnuevo">👥 Armar un grupo</button>`+(canAsk?`<button type="button" class="cx-ask" data-a="permiso">🔔 Avisarme en la compu cuando me escriben</button>`:''):'')+
    (tab==='amigos'&&S.am.a.length>3?`<div class="cx-pad cx-gqw"><input id="cx-aq" type="search" placeholder="Buscar entre tus amigos" value="${esc(S.aq||'')}" autocomplete="off"></div>`:'')+
    (tab==='global'?`<div class="cx-pad cx-gqw"><input id="cx-gq" type="search" placeholder="Buscar a alguien por su nombre" value="${esc(S.gq)}" autocomplete="off"></div>`+(SOC.c?'<p class="cx-dim cx-pad">🛡️ Modo cuidado: sólo podés escribirte y jugar con tus amigos. Para sumar un amigo hace falta el PIN de un adulto.</p>':''):'')+
    `<div class="cx-list">${rows}</div>`;
  modeBtns();
}
// Una fila de persona. extra: botón de la derecha (agregar, aceptar…); conDel: con «⋯» para borrar la charla.
function filaUsuario(u,m,extra,conDel,subX){
    const n=unreadFrom(u.usuario),typing=S.typing.some(x=>lc(x)===lc(u.usuario)),am=amEstado(u.usuario)==='amigo';
    const sub=typing?'<i class="cx-typing">escribiendo…</i>':m?esc((lc(m.de)===lc(S.me)?'Vos: ':'')+(m.tipo==='zumbido'?'📳 Zumbido':m.tipo==='reac'?'Reaccionó a un mensaje':previewOwn(m))):esc(subX||u.frase||estTxt(u));
    const row=`<button type="button" class="cx-row${n?' unread':''}" data-con="${esc(u.usuario)}">${avatar(u)}<span class="cx-mid"><b>${esc(u.usuario)}<i class="cx-dot${dotCls(u)}" title="${esc(estTxt(u))}"></i>${am?'<em class="cx-st" title="Amigo">🤝</em>':''}${u.estado&&u.estado.g?'<em class="cx-st">🎮</em>':''}</b><small>${sub}</small></span><span class="cx-end">${m?`<small>${hora(m.t)}</small>`:''}${n?`<span class="cx-n">${n}</span>`:''}</span></button>`;
    if(extra)return `<div class="cx-rw">${row}${extra}</div>`;
    // v63: «⋯» para borrar la charla (sólo aparece si hay mensajes).
    if(!m||!conDel)return row;
    const del=lc(S.delFor)===lc(u.usuario)?`<div class="cx-del" role="group" aria-label="Borrar el chat con ${esc(u.usuario)}"><span>¿Borrar el chat con <b>${esc(u.usuario)}</b>? Se borra sólo para vos.</span><button type="button" class="cx-del-si" data-a="borrarsi" data-u="${esc(u.usuario)}">Borrar</button><button type="button" class="cx-del-no" data-a="borrarno">Cancelar</button></div>`:'';
    return `<div class="cx-rw">${row}<button type="button" class="cx-more" data-a="borrar" data-u="${esc(u.usuario)}" aria-label="Opciones del chat con ${esc(u.usuario)}">⋯</button></div>${del}`;
}
const userOrX=n=>userOf(n)||{usuario:n,avatar:'🙂',color:'#93a1b6',enLinea:false};
const porConexion=(a,b)=>((b.enLinea?1:0)-(a.enLinea?1:0))||String(a.usuario).localeCompare(b.usuario);
// Charlas: los grupos y la gente con la que hablaste (los grupos archivados, abajo y plegados).
function filasCharlas(){
  const L=convList().filter(x=>x.g||x.m),act=L.filter(x=>!(x.g&&x.g.arch)),arch=L.filter(x=>x.g&&x.g.arch);
  const fila=({u,m,g,k})=>g?filaGrupo(g,m,k):filaUsuario(u,m,'',true);
  let h=act.map(fila).join('');
  // Abajo, la gente con la que todavía no hablaste: tus amigos y los conectados; y los demás si no son tantos.
  const ya=new Set(L.filter(x=>x.u).map(x=>lc(x.u.usuario))),me=lc(S.me),A=new Set(S.am.a.map(lc));
  const resto=S.users.filter(u=>nombreOk(u.usuario)&&lc(u.usuario)!==me&&!ya.has(lc(u.usuario))&&!oc(u.usuario));
  const prim=resto.filter(u=>A.has(lc(u.usuario))||u.enLinea).sort(porConexion),otros=resto.filter(u=>!(A.has(lc(u.usuario))||u.enLinea)).sort(porConexion);
  if(prim.length)h+=`<p class="cx-sec-t">${L.length?'Para empezar a charlar':'Tus amigos y los que están conectados'}</p>`+prim.map(u=>filaUsuario(u,null,'',false)).join('');
  if(otros.length&&otros.length<=40)h+=`<p class="cx-sec-t">${prim.length||L.length?'Los demás':'Gente con cuenta'}</p>`+otros.map(u=>filaUsuario(u,null,'',false)).join('');
  else if(otros.length)h+=`<button type="button" class="cx-ask" data-a="tab" data-t="global">🌎 Ver a todos (${otros.length+prim.length})</button>`;
  if(arch.length)h+=`<button type="button" class="cx-ask cx-arch" data-a="verarch" aria-expanded="${S.verArch}">🗄️ Grupos archivados (${arch.length}) ${S.verArch?'▴':'▾'}</button>`+(S.verArch?arch.map(fila).join(''):'');
  return h||`<p class="cx-dim cx-pad">Todavía no hay otras cuentas. Cuando tus amigos se creen una, aparecen acá.</p><p class="cx-dim cx-pad">Todavía no hablaste con nadie. Buscá a tus amigos en 🤝 Amigos o a cualquiera en 🌎 Global.</p><p class="cx-dim cx-pad">Para chatear alcanza con tu cuenta. Los mensajes se guardan protegidos en el juego y se borran a los 30 días. No mandes contraseñas ni datos de tarjetas.</p>`;
}
function filasAmigos(){
  const last={};for(const m of S.msgs){if(esG(m))continue;const o=lc(other(m));if(!last[o]||m.t>last[o].t)last[o]=m;}
  let h='';
  if(S.am.in.length)h+=`<p class="cx-sec-t">Te quieren agregar</p>`+S.am.in.map(n=>filaUsuario(userOrX(n),null,`<span class="cx-amb"><button type="button" class="cx-cplay" data-a="amSi" data-u="${esc(n)}">Aceptar</button><button type="button" class="cx-ghost" data-a="amNo" data-u="${esc(n)}" aria-label="Rechazar la solicitud de ${esc(n)}">✕</button></span>`)).join('');
  // v77: arriba los conectados, con en qué juego están, 🎮 invitar a tu mesa y 🏡 visitar su estancia; buscador si son muchos.
  const q=lc(S.aq||'').trim(),A=S.am.a.map(userOrX).filter(u=>!q||lc(u.usuario).includes(q)).sort(porConexion),on=A.filter(u=>u.enLinea).length;
  if(S.invFor)h=invSheet()+h;
  const acc=u=>{const n=esc(u.usuario);return `<span class="cx-amb">${H.invite?`<button type="button" class="cx-amadd" data-a="invitar" data-u="${n}" aria-label="Invitar a ${n} a jugar" title="Invitar a jugar">🎮</button>`:''}<button type="button" class="cx-amadd" data-a="visitarEst" data-u="${n}" aria-label="Visitar la estancia de ${n}" title="Visitar su estancia">🏡</button></span>`;};
  if(on)h+=`<p class="cx-sec-t">Tus amigos · 🟢 Conectados ahora · ${on}</p>`+A.filter(u=>u.enLinea).map(u=>filaUsuario(u,null,acc(u),false,estTxt(u))).join('');
  const off=A.filter(u=>!u.enLinea);
  if(off.length||!on)h+=`<p class="cx-sec-t">${on?'Los demás':'Tus amigos'}${S.am.a.length&&!on&&!q?' · nadie conectado':''}</p>`;
  h+=q&&!A.length?'<p class="cx-dim cx-pad">Ningún amigo con ese nombre.</p>':off.length?off.map(u=>filaUsuario(u,last[lc(u.usuario)]||null,'',false)).join(''):A.length?'':`<p class="cx-dim cx-pad">Todavía no tenés amigos. Mandá una solicitud desde 🌎 Global (＋👤); cuando la acepte, aparece acá.</p>`;
  if(S.am.out.length)h+=`<p class="cx-sec-t">Esperando que acepten</p>`+S.am.out.map(n=>filaUsuario(userOrX(n),null,`<span class="cx-amb"><button type="button" class="cx-ghost" data-a="amCancelar" data-u="${esc(n)}">Cancelar</button></span>`)).join('');
  h+=`<button type="button" class="cx-ask" data-a="tab" data-t="global">🌎 Buscar gente para agregar</button>`;
  h+=`<button type="button" class="cx-ask" data-a="avAm" aria-pressed="${avisoAmigosOn()}">${avisoAmigosOn()?'🔔 Te aviso cuando se conecta un amigo · tocá para apagarlo':'🔕 No te aviso cuando se conecta un amigo · tocá para prenderlo'}</button>`;
  return h;
}
// v68: en Global, un ícono chico: ＋👤 agregar · ⏳ pedido (tocarlo pide confirmar y lo cancela) · ✓ aceptar. Con los amigos, nada
// (se quitan desde su perfil).
function amBoton(n){const st=amEstado(n),u=esc(n);
  if(st==='amigo')return '';
  if(st==='te-pidio')return `<span class="cx-amb"><button type="button" class="cx-amadd si" data-a="amSi" data-u="${u}" aria-label="Aceptar la solicitud de ${u}" title="Aceptar su solicitud">✓</button></span>`;
  if(st==='pediste')return S.cancConf===lc(n)?`<span class="cx-amb"><button type="button" class="cx-ghost" data-a="amCancelar" data-u="${u}">¿Cancelar?</button></span>`:`<span class="cx-amb"><button type="button" class="cx-amadd" data-a="amCancelarQ" data-u="${u}" aria-label="Solicitud enviada a ${u}: tocá para cancelarla" title="Solicitud enviada · tocá para cancelarla">⏳</button></span>`;
  return `<span class="cx-amb"><button type="button" class="cx-amadd" data-a="amPedir" data-u="${u}" aria-label="Agregar a ${u} como amigo" title="Agregar como amigo">＋👤</button></span>`;}
// Global: todos los que tienen cuenta (conectados primero), para jugar con cualquiera.
function filasGlobal(){
  const me=lc(S.me),q=lc(S.gq).trim(),L=S.users.filter(u=>nombreOk(u.usuario)&&lc(u.usuario)!==me&&!SOC.b.has(lc(u.usuario))&&(!q||lc(u.usuario).includes(q))).sort(porConexion);
  const on=S.users.filter(u=>u.enLinea&&lc(u.usuario)!==me).length;
  return `<p class="cx-sec-t">${on} ${on===1?'persona conectada':'personas conectadas'} · ${S.users.filter(u=>lc(u.usuario)!==me).length} con cuenta</p>`+(L.map(u=>filaUsuario(u,null,amBoton(u.usuario))).join('')||'<p class="cx-dim cx-pad">Nadie con ese nombre.</p>');
}
function modeBtns(){document.querySelectorAll('.cx-modes [data-m]').forEach(b=>{const on=b.dataset.m===ST.m;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});const t=document.querySelector('.cx-yo-t small');if(t)t.innerHTML=yoTxt(userOf(S.me)||{});}
// v91: el renglón de tu estado dentro de tu fila compacta
function yoTxt(mine){const m=ST.m||'on',e=m==='aus'?['aus','Ausente']:m==='dnd'?['dnd','No molestar']:['on','Conectado'],fr=String(ST.frase??(mine&&mine.frase)??'').trim();return `<i class="cx-yo-d ${e[0]}" aria-hidden="true"></i>${e[1]}${fr?' · '+esc(fr):''}`;}
function previewOwn(m){const o=S.plain[m.id];if(o&&o.sys)return o.sys;if(o&&o.card&&o.card.am)return o.card.am==='si'?'🤝 Ahora son amigos':lc(m.de)===lc(S.me)?'🤝 Le mandaste una solicitud de amistad':'🤝 Te mandó una solicitud de amistad';if(o&&o.card&&o.card.ll)return '📣 '+(o.card.t||'¿Quién se prende?');if(o&&o.card&&o.card.inv)return '🎮 Lo invitaste a '+(GAMES[o.card.j]||'jugar');if(o&&o.card&&o.card.cita)return lc(m.de)===lc(S.me)?'🔗 Entraste por su link':(o.card.t||'🔗 Entró por tu link');if(o&&o.card)return '🃏 '+(o.card.t||'Partida');return o&&o.x||'💬 Mensaje de antes';}
async function saveFrase(v){v=String(v||'').replace(/\s+/g,' ').trim().slice(0,60);if(v===(ST.frase??'')&&ST.saved)return;ST.frase=v;ls.set('bloques-chat-frase',v);modeBtns();
  try{await call(auth({accion:'perfil',frase:v}));ST.saved=true;const me=userOf(S.me);if(me)me.frase=v;}catch(e){S.err=String(e.message||e);}}
/* Perfil de un jugador: nivel, rangos, medallas y récords. */
async function openProfile(name){S.view='perfil';S.prof=name;S.profData=null;render();
  try{const j=await call({accion:'perfil',usuario:name},false);S.profData=j.perfil;}catch(e){S.profData={error:String(e.message||e)};}
  if(S.view==='perfil'&&lc(S.prof)===lc(name))render();}
function renderProfile(p){
  const u=userOf(S.prof)||{usuario:S.prof},d=S.profData,R=window.RANGOS,me=lc(S.prof)===lc(S.me);
  let body='<p class="cx-dim cx-pad">Cargando…</p>';
  if(d&&d.error)body=`<p class="cx-err cx-pad">${esc(/desconocida|existe/i.test(d.error)?'Los perfiles todavía no están disponibles: falta una actualización del juego.':d.error)}</p>`;
  else if(d){
    const g=R?R.generalFrom(d):null,fmt=n=>Number(n||0).toLocaleString('es-AR'),sp=ms=>ms?`${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}.${Math.floor(ms%1000/100)}`:'—';
    body=`<div class="cx-prof">${avatar(d,true)}<b class="cx-pn">${esc(d.usuario)}</b>${(()=>{if(!window.TITULOS)return '';if(d.titulo!==undefined)TITULOS.poner(d.usuario,d.titulo);const h=TITULOS.html(d.usuario);return h?`<p class="cx-pf" style="margin-top:2px">${h}</p>`:'';})()}${d.frase?`<p class="cx-pf">“${esc(d.frase)}”</p>`:''}<p class="cx-ps">${esc(estTxt({...u,...d}))}</p></div>
      ${g?`<div class="cx-pcard"><div class="cx-prow"><b class="cx-pnm">Nivel general ${g.level.lv}</b>${R.badge(g.rank.v)}</div>${g.games.map(x=>`<div class="cx-prow"><span class="cx-pnm">${x.name}</span><small>Nivel ${x.level.lv}</small>${R.badge(x.rank.v,true)}</div>`).join('')}</div>`:''}
      ${d.camino&&(d.camino.g||d.camino.c||d.camino.v)?`<div class="cx-pcard"><div class="cx-prow"><b class="cx-pnm">🏡 ${d.camino.g||d.camino.c?'Su camino en EstanciAR':'Su estancia'}</b></div>${d.camino.v?`<div class="cx-prow"><span class="cx-pnm">💰 Valor de su estancia</span><small>$${fmt(d.camino.v)}</small></div>`:''}${d.camino.g?`<div class="cx-prow"><span class="cx-pnm">🌾 ${esc(d.camino.tg||'Granjero')}</span><small>Granjero · rango ${d.camino.g|0}</small></div>`:''}${d.camino.c?`<div class="cx-prow"><span class="cx-pnm">⚔️ ${esc(d.camino.tc||'Caudillo')}</span><small>Caudillo · rango ${d.camino.c|0}</small></div>`:''}</div>`:''}
      ${R&&R.juegosHtml?R.juegosHtml(d):''}
      <div class="cx-stats"><div><b>${fmt(d.partidas)}</b><small>partidas</small></div><div><b>${fmt(d.medallas)}</b><small>medallas</small></div><div><b>${fmt(d.mejores&&d.mejores.maraton)}</b><small>mejor Maratón</small></div><div><b>${sp(d.mejores&&d.mejores.sprint)}</b><small>mejor Sprint 40</small></div></div>`;
  }
  p.innerHTML=`<div class="cx-head cx-chead"><button type="button" class="cx-back" data-a="volver" aria-label="Volver">‹</button><span class="cx-who"><b>Perfil</b></span><button type="button" class="cx-x" data-a="cerrar" aria-label="Cerrar">✕</button></div>
    <div class="cx-list">${body}${me?'':`<div class="cx-pact"><button type="button" class="cx-primary" data-con="${esc(S.prof)}">💬 Escribirle</button>${H.invite?`<button type="button" class="cx-sec" data-a="invitar" data-u="${esc(S.prof)}">🎮 Invitar a jugar</button>`:''}${d&&d.estancia===false?'<p class="cx-dim" data-g="estancia">🏡 Todavía no armó su estancia</p>':`<button type="button" class="cx-sec" data-g="estancia" data-a="visitarEst" data-u="${esc(S.prof)}">🏡 Visitar su estancia</button>`}${SOC.b.has(lc(S.prof))?'':amPerfilBtn(S.prof)}${socPerfilBtn(S.prof)}</div>`}</div>
    ${S.invFor?invSheet():''}`;
}
function amPerfilBtn(n){const st=amEstado(n),u=esc(n);
  if(st==='amigo')return S.quitarConf===lc(n)?`<button type="button" class="cx-sec cx-gx" data-a="amQuitar" data-u="${u}">¿Seguro? Tocá de nuevo para dejar de ser amigos</button>`:`<button type="button" class="cx-sec" data-a="amQuitar" data-u="${u}">🤝 Son amigos · quitar</button>`;
  if(st==='te-pidio')return `<button type="button" class="cx-primary" data-a="amSi" data-u="${u}">🤝 Aceptar su solicitud</button><button type="button" class="cx-sec" data-a="amNo" data-u="${u}">Ahora no</button>`;
  if(st==='pediste')return `<button type="button" class="cx-sec" data-a="amCancelar" data-u="${u}">⏳ Solicitud enviada · cancelar</button>`;
  return `<button type="button" class="cx-sec" data-a="amPedir" data-u="${u}">➕ Agregar como amigo</button>`;}
function invSheet(){return `<div class="cx-sheet"><b>¿A qué jugamos con ${esc(S.invFor)}?</b><button type="button" data-a="inv" data-g="bloquear">🧱 BloqueAR</button><button type="button" data-a="inv" data-g="poblar">🏘️ PoblAR</button><button type="button" data-a="inv" data-g="truco">🃏 TrucAR</button><button type="button" data-a="inv" data-g="uno">🎴 UnoAR</button><button type="button" data-a="inv" data-g="ludo">🎲 LudAR</button><button type="button" data-a="inv" data-g="pool">🎱 PoolAR</button><button type="button" data-a="inv" data-g="invasores">👾 InvasorAR (duelo)</button><button type="button" data-a="inv" data-g="marcar">🎯 MarcAR (2 a 8)</button><button type="button" data-a="inv" data-g="fortinar">🏰 FortinAR (1 contra 1)</button><button type="button" data-a="inv" data-g="ajedrez">♟️ AjedrezAR</button><button type="button" data-a="inv" data-g="estancia">🐎 Malón en EstanciAR</button><button type="button" class="cx-ghost" data-a="invx">Cancelar</button></div>`;}
/* Compartir una partida: elegís a quién y le llega como tarjeta con un botón para jugar. */
function shareRows(){return convList().map(({u,g,k})=>g?`<button type="button" class="cx-row" data-a="sharecon" data-u="${esc(k)}">${avatar({avatar:'👥',color:'#8b7cff'})}<span class="cx-mid"><b>${esc(g.n)}</b><small>${esc(grupoSub(g))}</small></span></button>`:`<button type="button" class="cx-row" data-a="sharecon" data-u="${esc(u.usuario)}">${avatar(u)}<span class="cx-mid"><b>${esc(u.usuario)}<i class="cx-dot${dotCls(u)}"></i></b><small>${esc(estTxt(u))}</small></span></button>`).join('');}
function renderShare(p){
  const c=S.card;
  p.innerHTML=head('Compartir')+`<div class="cx-pad"><div class="cx-card big">${cardHtml(c,false)}</div>
    <input id="cx-snote" maxlength="200" placeholder="Agregale algo (opcional): ¿me superás?"></div>
    <p class="cx-dim cx-pad" style="padding-top:0">Elegí a quién mandársela:</p><div class="cx-list" id="cx-slist">${shareRows()}</div>`;
}
function cardHtml(c,btn,id){const ic={bloquear:'🧱',poblar:'🏘️',estancia:'🐎',pampa:'🗺️',truco:'🃏',uno:'🎴',ajedrez:'',ludo:'🎲',pool:'🎱',invasores:'👾',marcar:'🎯',fortinar:'🏰'}[c.j]??'🎮';
  return `<b>${c.rg?'':ic+' '}${esc(c.t||'')}</b>${c.d?`<span>${esc(c.d)}</span>`:''}${c.r?`<span class="cx-cr">${esc(c.r)}</span>`:''}${btn&&(H.play||c.ve||c.pg)?`<button type="button" class="cx-cplay" data-a="cardplay" data-id="${esc(id)}">${c.pg?'🏘️ Ver la invitación':c.ve?'🏡 Ir':c.rg?'🎁 Ir a recibirlo':'▶ Jugar'}</button>`:''}`;}
function head(t,extra=''){return `<div class="cx-head"><h2>${t}</h2>${extra}<button type="button" class="cx-x" data-a="cerrar" aria-label="Cerrar">✕</button></div>`;}
function renderConv(p){
  const sig=[S.msgs.filter(x=>x.tmp).map(x=>x.id+(x.fail?'f':x.sending?'s':'')).join(','),JSON.stringify(S.invSt),JSON.stringify(S.invBusy),S.con,S.msgs.length,S.typing.join(','),JSON.stringify(S.vistos),S.err,S.pickFor,S.invFor,S.pinAsk,!!S.key,Object.keys(S.plain).length,JSON.stringify(grupoDe(S.con)),JSON.stringify(S.espero),(userOf(S.con)||{}).enLinea,JSON.stringify((userOf(S.con)||{}).estado),(userOf(S.con)||{}).pub?1:0].join('|');
  if(p.dataset.sig===sig&&$('#cx-msgs'))return;p.dataset.sig=sig;
  const u=userOf(S.con)||{usuario:S.con,avatar:'🙂',color:'#93a1b6'},me=lc(S.me),con=lc(S.con),grp=esGK(S.con)?grupoDe(S.con):null;
  // Un grupo que todavía no conocemos (te acaban de sumar): se pregunta una vez antes de volver a la lista.
  if(esGK(S.con)&&!grp){const gp=S.gPido;if(!S.grSup||!gp||gp.k!==S.con||!(S.pollOk>gp.t)){if(S.grSup&&(!gp||gp.k!==S.con)){S.gPido={k:S.con,t:Date.now()};setTimeout(poll,0);}p.innerHTML=head('Grupo')+'<p class="cx-dim cx-pad">Cargando el grupo…</p>';p.dataset.sig='';return;}
    S.gPido=null;S.view='list';S.con=null;p.dataset.sig='';render();return;}
  const list=grp?S.msgs.filter(m=>conv(m)===con):S.msgs.filter(m=>!esG(m)&&((lc(m.de)===me&&lc(m.para)===con)||(lc(m.de)===con&&lc(m.para)===me)));
  const reacs={};for(const m of list)if(m.tipo==='reac'&&m.ref){const o=S.plain[m.id];(reacs[m.ref]=reacs[m.ref]||{})[lc(m.de)]=o&&o.e||'';}
  const typing=!grp&&S.typing.some(x=>lc(x)===con),status=grp?grupoSub(grp):typing?'escribiendo…':estTxt(u);
  let html='',lastDay='',lastMine=null,prevDe='';
  for(const m of list){if(m.tipo==='reac')continue;if(grp&&oc(m.de))continue;   // v107: en un grupo no se ven los mensajes de quien bloqueaste o silenciaste
    const d=dia(m.t);if(d!==lastDay){html+=`<div class="cx-day">${esc(d)}</div>`;lastDay=d;}
    const mine=lc(m.de)===me;if(mine)lastMine=m;
    {const o0=S.plain[m.id];if(o0&&o0.sys){html+=`<div class="cx-sys">${esc(o0.sys)}</div>`;prevDe='';continue;}}
    const quien=grp&&!mine&&prevDe!==lc(m.de)?(()=>{const w=userOf(m.de)||{avatar:'🙂',color:'#93a1b6'};return `<div class="cx-gde">${avatar(w)}<b>${esc(m.de)}</b>${window.TITULOS?TITULOS.html(m.de):''}</div>`;})():'';prevDe=grp?lc(m.de):'';
    if(m.tipo==='zumbido'){html+=`<div class="cx-zb">${mine?'Le mandaste un zumbido':esc(m.de)+' te mandó un zumbido'} 📳 <small>${hora(m.t)}</small></div>`;continue;}
    const o=S.plain[m.id],txt=o&&o.card&&o.card.am?`<div class="cx-card cx-inv">${amCardHtml(o.card,m)}</div>`:o&&o.card&&o.card.ll?`<div class="cx-card cx-inv">${llamadoHtml(o.card,m)}</div>${o.x?esc(o.x).replace(/\n/g,'<br>'):''}`:o&&o.card&&o.card.cita?`<div class="cx-card cx-inv">${citaCardHtml(o.card,m)}</div>`:o&&o.card&&o.card.inv?`<div class="cx-card cx-inv">${invCardHtml(o.card,m)}</div>`:o&&o.card?`<div class="cx-card">${cardHtml(o.card.rg&&mine?{...o.card,t:String(o.card.t||'').replace(/^Te regaló/,'Le regalaste').replace(/^Te convidó/,'Le convidaste'),d:''}:o.card,!(o.card.rg&&mine),m.id)}</div>${o.x&&!o.card.rg?esc(o.x).replace(/\n/g,'<br>'):''}`:o&&typeof o.x==='string'?esc(o.x).replace(/\n/g,'<br>'):noLeido(m);
    const R=reacs[m.id]||{},chips=Object.entries(R).filter(([,e])=>e).map(([who,e])=>`<span title="${esc(who)}">${esc(e)}</span>`).join('');
    if(m.tmp){html+=`<div class="cx-msg me${m.fail?' cx-fail':' cx-sending'}" data-id="${esc(m.id)}"><div class="cx-bub">${txt}<small>${m.fail?'⚠️ No se mandó':'Mandando…'}</small></div>${m.fail?`<div class="cx-retry">${m.why?`<span>${esc(m.why)}</span>`:''}<button type="button" data-a="reintentar" data-id="${esc(m.id)}">Reintentar</button><button type="button" data-a="descartar" data-id="${esc(m.id)}">Borrar</button></div>`:''}</div>`;continue;}
    html+=quien+`<div class="cx-msg${mine?' me':''}" data-id="${esc(m.id)}"><div class="cx-bub" data-a="reac" data-id="${esc(m.id)}">${txt}<small>${hora(m.t)}</small></div>${chips?`<div class="cx-reacs">${chips}</div>`:''}${S.pickFor===m.id?`<div class="cx-pick">${[...REACS,...(window.ORO?ORO.gestos():[])].map(e=>`<button type="button" data-a="dar" data-id="${esc(m.id)}" data-e="${e}">${e}</button>`).join('')}</div>`:''}</div>`;
  }
  if(!grp&&lastMine&&(S.vistos[u.usuario]||S.vistos[S.con]||0)>=lastMine.t)html+=`<div class="cx-seen">Visto</div>`;
  if(typing)html+=`<div class="cx-msg"><div class="cx-bub cx-dots"><i></i><i></i><i></i></div></div>`;
  const can=true;// v12: alcanza con la cuenta (antes hacía falta que el otro hubiera abierto su chat con el PIN)
  const keep=$('#cx-in');const draft=keep?keep.value:'';const focused=document.activeElement===keep;
  p.innerHTML=`<div class="cx-head cx-chead"><button type="button" class="cx-back" data-a="volver" aria-label="Volver a la lista">‹</button>${grp?`<button type="button" class="cx-whob" data-a="gop" aria-label="Datos del grupo ${esc(grp.n)}">${avatar({avatar:'👥',color:'#8b7cff'})}<span class="cx-who"><b>${esc(grp.n)}</b><small>${esc(status)}</small></span></button>
    ${grp.tipo==='juego'?'<button type="button" class="cx-zbtn" data-a="gop" aria-label="Jugar con el grupo" title="Jugar con el grupo">🎮</button>':''}<button type="button" class="cx-zbtn" data-a="gop" aria-label="Opciones del grupo" title="Opciones del grupo">⋯</button><button type="button" class="cx-x" data-a="cerrar" aria-label="Cerrar">✕</button></div>`:`<button type="button" class="cx-whob" data-a="perfil" data-u="${esc(u.usuario)}" aria-label="Ver el perfil de ${esc(u.usuario)}">${avatar(u)}<span class="cx-who"><b>${esc(u.usuario)}${window.TITULOS?TITULOS.html(u.usuario):''}</b><small class="${typing?'cx-typing':''}">${esc(status)}</small></span></button>
    ${H.invite?`<button type="button" class="cx-zbtn" data-a="invitar" data-u="${esc(u.usuario)}" aria-label="Invitar a jugar" title="Invitar a jugar">🎮</button>`:''}<button type="button" class="cx-zbtn" data-a="zumbido" aria-label="Mandar un zumbido" title="Mandar un zumbido">📳</button><button type="button" class="cx-x" data-a="cerrar" aria-label="Cerrar">✕</button></div>`}
    <div class="cx-msgs" id="cx-msgs">${html||`<p class="cx-dim cx-pad">${grp?'Mandale el primer mensaje al grupo.':can?`Mandale el primer mensaje a ${esc(u.usuario)}.`:`${esc(u.usuario)} todavía no entró con su cuenta desde que existe el chat. Cuando entre, le vas a poder escribir. Mientras, le podés mandar un zumbido 📳.`}</p>`}</div>
    ${S.err?`<p class="cx-err cx-pad">${esc(S.err)}</p>`:''}
    ${S.pinAsk?`<div class="cx-sheet cx-pinask"><b>Mensajes anteriores</b><span class="cx-dim">Los mensajes de las primeras versiones del chat se abren con tu PIN, una sola vez en este dispositivo. Los nuevos no lo necesitan.</span><input id="cx-pin" type="password" inputmode="numeric" maxlength="6" placeholder="PIN" autocomplete="current-password"><button type="button" class="cx-primary" data-a="activar">Ver</button><button type="button" class="cx-ask" data-a="pinx">Ahora no</button></div>`:''}
    ${S.invFor?invSheet():''}
    <div class="cx-bar"><button type="button" class="cx-emob" data-a="emo" aria-label="Emojis" aria-expanded="false" title="Emojis">😊</button><textarea id="cx-in" rows="1" maxlength="1000" placeholder="${can?'Escribí un mensaje':'Todavía no te puede leer'}"${can?'':' disabled'}></textarea><button type="button" class="cx-send" data-a="enviar" aria-label="Enviar"${can?'':' disabled'}>➤</button></div>`;
  const box=$('#cx-msgs');box.scrollTop=box.scrollHeight;
  const ta=$('#cx-in');ta.value=draft;autoGrow(ta);if(focused)ta.focus();
  if(S.emo)emoDibujar();
  markRead(S.con);
}
// Un mensaje que todavía no se pudo abrir: se está abriendo («…»), viene roto, o es de antes de la v12 (sin la llave
// de antes en este dispositivo). No se dice nada del PIN: se ofrece recuperarlo sólo si hay algo para recuperar.
function noLeido(m){
  if(typeof m.p==='string')return '<i class="cx-dim">No se pudo leer este mensaje.</i>';
  if(S.key&&cs)return '<i class="cx-dim">…</i>';
  return '<i class="cx-dim">Mensaje de una versión anterior del chat.</i> <button type="button" class="cx-lnk" data-a="verpin">Recuperarlo</button>';
}
function markRead(n){const t=lastFrom(n);if(t>(S.read[lc(n)]||0)){S.read[lc(n)]=t;saveRead();badges();}}
async function onClick(e){
  const b=e.target.closest('[data-a],[data-con]');if(!b)return;
  if(b.dataset.con&&!b.dataset.a){if(!nombreOk(b.dataset.con))return;S.delFor=null;S.con=b.dataset.con;S.view='conv';S.pickFor=null;S.invFor=null;S.err='';render();poll();return;}
  const a=b.dataset.a;
  if(a==='cerrar')close();
  else if(a==='volver'){S.delFor=null;S.pinPara=null;S.cuiForm=null;S.bloqConf=null;if(S.view==='gop'&&S.con){S.view='conv';}else if(S.view==='perfil'&&S.con){S.view='conv';}else{S.view='list';S.con=null;}S.pickFor=null;S.invFor=null;S.card=null;render();}
  else if(a==='modo'){ST.m=b.dataset.m;ls.set('bloques-chat-modo',ST.m);modeBtns();poll();}
  else if(a==='yo'){S.yoOn=!S.yoOn;const w=document.querySelector('.cx-yo');if(w){w.classList.toggle('on',S.yoOn);b.setAttribute('aria-expanded',String(S.yoOn));if(S.yoOn){const i=document.getElementById('cx-frase');if(i&&matchMedia('(hover:hover)').matches)i.focus();}}}
  else if(a==='perfil')openProfile(b.dataset.u);
  else if(a==='invitar'){S.invFor=b.dataset.u;$('.cx-panel').dataset.sig='';render();}
  else if(a==='invx'){S.invFor=null;$('.cx-panel').dataset.sig='';render();}
  else if(a==='citaPick'||a==='citaX'){S.citaPick=a==='citaPick'&&!S.citaPick;render();}
  else if(a==='citaJ')citaArmar(b.dataset.g);
  else if(a==='citair'){close();citaIr(b.dataset.j,b.dataset.u);}
  else if(a==='inv'){const who=S.invFor,g=b.dataset.g;S.invFor=null;close();if((g==='ajedrez'||g==='ludo'||g==='pool'||g==='invasores'||g==='marcar'||g==='fortinar')&&H.game()!==g){location.href=g+'.html#invitar='+encodeURIComponent(who);return;}try{H.invite&&H.invite(g,who);}catch(_){}}
  else if(a==='sharecon')shareTo(b.dataset.u);
  else if(a==='inventrar'||a==='invno'||a==='invcancel')invAccion(a,b.dataset.id,b.dataset.j);
  else if(a==='cardplay'){const o=S.plain[b.dataset.id];if(o&&o.card&&o.card.pg){close();if(H.game()!=='estancia')location.href='estancia.html#pago';else{try{window.ESTANCIA.pago110Abrir();}catch(_){}}return;}   /* v110: invitación a un pago */
    if(o&&o.card&&o.card.rg){close();if(H.game()!=='estancia')location.href='estancia.html';return;}   /* v108: un regalo se recibe en la estancia */
    if(o&&o.card&&o.card.j==='estancia'&&o.card.ve&&H.game()!=='estancia'){close();location.href='estancia.html#visitar='+encodeURIComponent(o.card.ve);return;}   /* v77: invitación a una estancia */
    if(o&&o.card&&o.card.j==='ajedrez'&&H.game()!=='ajedrez'){close();location.href='ajedrez.html'+(o.card.aj?'#partida='+encodeURIComponent(o.card.aj):'');return;}if(o&&o.card&&['ludo','pool','buscaminas','sudoku','solitario','laberinto','invasores','marcar','fortinar'].includes(o.card.j)&&H.game()!==o.card.j){close();location.href=o.card.j+'.html';return;}if(o&&o.card&&H.play){close();try{H.play(o.card);}catch(_){}}}
  else if(a==='cuenta'){close();H.account();}
  else if(a==='activar')activate();
  else if(a==='verpin'){S.pinAsk=true;$('.cx-panel').dataset.sig='';render();setTimeout(()=>$('#cx-pin')?.focus(),50);}
  else if(a==='pinx'){S.pinAsk=false;S.err='';$('.cx-panel').dataset.sig='';render();}
  else if(a==='enviar')send();
  else if(a==='zumbido')buzz();
  else if(a==='permiso'){try{await Notification.requestPermission();}catch(_){}render();}
  else if(a==='reac'){if(window.getSelection&&String(window.getSelection()).length)return;S.pickFor=S.pickFor===b.dataset.id?null:b.dataset.id;render();}
  else if(a==='dar')react(b.dataset.id,b.dataset.e);
  else if(a==='borrar'){S.delFor=lc(S.delFor)===lc(b.dataset.u)?null:b.dataset.u;render();}
  else if(a==='borrarno'){S.delFor=null;render();}
  else if(a==='borrarsi')borrarChat(b.dataset.u);
  else if(a==='reintentar')reintentar(b.dataset.id);
  else if(a==='gnuevo'){S.view='gnuevo';S.gsel={};S.gnom='';S.err='';p0().dataset.sig='';render();loadUsers().then(()=>{if(S.view==='gnuevo'){p0().dataset.sig='';render();}});}
  else if(a==='gsel'){const k=lc(b.dataset.u);if(S.gsel[k])delete S.gsel[k];else S.gsel[k]=b.dataset.u;guardarNombreG();p0().dataset.sig='';render();}
  else if(a==='gcrear')grupoCrearAcc();
  else if(a==='gop'){S.view='gop';S.gsel={};S.gconf=false;S.err='';p0().dataset.sig='';render();}
  else if(a==='gvolver'){S.view='conv';S.gconf=false;p0().dataset.sig='';render();}
  else if(a==='gagregar')grupoAgregarAcc();
  else if(a==='gsalir'){if(!S.gconf){S.gconf=true;p0().dataset.sig='';render();return;}grupoSalirAcc();}
  else if(a==='gborrar'){const k=S.con;S.view='list';borrarChat(k);}
  else if(a==='meprendo')mePrendo(b.dataset.id);
  else if(a==='tab'){S.tab=b.dataset.t;ls.set('bloques-chat-tab',S.tab);S.delFor=null;S.err='';p0().dataset.sig='';render();if(S.tab!=='charlas'&&Date.now()-S.usersAt>10000)loadUsers().then(()=>{p0().dataset.sig='';render();});}
  else if(a==='verarch'){S.verArch=!S.verArch;render();}
  else if(a==='amPedir'){b.disabled=true;pedirAmistad(b.dataset.u);}
  else if(a==='amSi'){b.disabled=true;responderAmistad(b.dataset.u,true);}
  else if(a==='amNo'){b.disabled=true;responderAmistad(b.dataset.u,false);}
  else if(a==='amCancelar'){b.disabled=true;S.cancConf=null;cancelarAmistad(b.dataset.u);}
  else if(a==='amCancelarQ'){S.cancConf=lc(b.dataset.u);p0().dataset.sig='';render();setTimeout(()=>{if(S.cancConf===lc(b.dataset.u)){S.cancConf=null;p0().dataset.sig='';render();}},4000);}
  else if(a==='visitarEst'){const h='#visitar='+encodeURIComponent(b.dataset.u);if(H.game()==='estancia'){location.hash=h;location.reload();}else location.href='estancia.html'+h;}
  else if(a==='avAm'){ls.set('bloques-aviso-amigos',avisoAmigosOn()?'0':'1');p0().dataset.sig='';render();}
  else if(a==='amQuitar'){if(S.quitarConf!==lc(b.dataset.u)){S.quitarConf=lc(b.dataset.u);render();return;}S.quitarConf=null;quitarAmigo(b.dataset.u);}
  else if(a==='emo'){emoToggle();}
  else if(a==='emoT'){S.emoCat=b.dataset.c;emoDibujar();}
  else if(a==='emoP'){emoPoner(b.dataset.e);}
  else if(a==='gtipo'){guardarNombreG();S.gtipo=b.dataset.v;p0().dataset.sig='';render();}
  else if(a==='gdias'){guardarNombreG();S.gdias=Number(b.dataset.v)||0;p0().dataset.sig='';render();}
  else if(a==='gjugar')jugarConGrupo(S.con,b.dataset.j);
  else if(a==='gretomar')retomarPartida(b.dataset.j,b.dataset.id);
  else if(a==='gpquitar')grupoPartida(S.con.replace(/^g:/i,''),{j:b.dataset.j,id:b.dataset.id},true).then(()=>{p0().dataset.sig='';render();}).catch(e=>{S.err=String(e.message||e);render();});
  else if(a==='descartar')descartar(b.dataset.id);
  else if(/^(gente|soc[A-Z]\w*|pin107\w*)$/.test(a))socClick(a,b);
}
// Chat viejo (v5–v11): abre con el PIN la llave que ya existía, sólo para leer los mensajes de antes.
// Ya no se crean llaves nuevas: desde la v12 alcanza con la cuenta. (Al entrar a la cuenta se llama sola con el PIN.)
async function ensureKey(pin){
  if(!cs||!acct())return false;
  loadLocal();if(S.key)return true;
  const j=await call(auth({accion:'llave'}));
  if(!j.llave)return false;
  const local=await openRemote(JSON.parse(j.llave),pin);
  S.key={pub:local.pub,priv:local.priv};ls.set(kKey,JSON.stringify({usuario:S.me,pub:local.pub,priv:local.priv}));
  return true;
}
async function activate(){
  const pin=String(($('#cx-pin')||{}).value||'').trim();
  if(!/^\d{4,6}$/.test(pin)){S.err='El PIN tiene de 4 a 6 números.';$('.cx-panel').dataset.sig='';render();return;}
  try{
    let okk=false;try{okk=await ensureKey(pin);}catch(e){if(e&&e.name==='OperationError'){S.err='PIN incorrecto.';$('.cx-panel').dataset.sig='';render();return;}throw e;}
    S.err=okk?'':'No hay mensajes anteriores para abrir con el PIN.';S.pinAsk=false;$('.cx-panel').dataset.sig='';await loadUsers();await decryptAll();render();
  }catch(e){S.err=String(e.message||e);$('.cx-panel').dataset.sig='';render();}
}
/* v63: el chat «null». La respuesta de la planilla tarda unos segundos; si mientras tanto volvías a la lista
   (S.con=null) el mensaje se guardaba con para=null y aparecía una charla llamada «null». Ahora el destinatario
   se toma una sola vez al tocar Enviar, y si no se pudo mandar queda en su charla con «No se mandó · Reintentar». */
async function send(){
  const ta=$('#cx-in'),para=S.con;if(!ta||!nombreOk(para))return;const txt=ta.value.trim();if(!txt)return;
  ta.value='';autoGrow(ta);ta.focus();
  const pl=JSON.stringify({x:txt}),tmp={id:'tmp'+Date.now()+Math.random().toString(36).slice(2,6),de:S.me,para,tipo:'msg',cont:'',p:pl,ref:'',t:Date.now(),tmp:true};
  S.plain[tmp.id]={x:txt};S.msgs.push(tmp);saveMsgs();render();
  await mandar(tmp);
}
async function mandar(tmp){
  tmp.fail=false;tmp.sending=true;$('.cx-panel')&&($('.cx-panel').dataset.sig='');render();
  try{
    const j=await call(auth({accion:'enviar',para:tmp.para,tipo:'msg',p:tmp.p}));S.ver=Number(j.version)||S.ver;
    const i=S.msgs.indexOf(tmp);if(i>=0)S.msgs.splice(i,1);
    if(!S.msgs.some(x=>x.id===j.id)){const m={id:j.id,de:S.me,para:tmp.para,tipo:'msg',cont:'',p:tmp.p,ref:'',t:j.t};S.msgs.push(m);S.plain[m.id]=S.plain[tmp.id];}
    delete S.plain[tmp.id];saveMsgs();if(lc(S.con)===lc(tmp.para))S.err='';
  }catch(e){tmp.sending=false;tmp.fail=true;tmp.why=sinV12(e);saveMsgs();}
  if($('.cx-panel'))$('.cx-panel').dataset.sig='';render();
}
function reintentar(id){const m=S.msgs.find(x=>x.id===id&&x.tmp);if(m&&!m.sending)mandar(m);}
function descartar(id){const i=S.msgs.findIndex(x=>x.id===id&&x.tmp);if(i>=0){S.msgs.splice(i,1);delete S.plain[id];saveMsgs();$('.cx-panel').dataset.sig='';render();}}
async function shareTo(name){
  const c=S.card;if(!c||!nombreOk(name))return;const note=String(($('#cx-snote')||{}).value||'').trim().slice(0,200);
  try{const pl=JSON.stringify({x:note,card:c}),j=await call(auth({accion:'enviar',para:name,tipo:'msg',p:pl}));
    const m={id:j.id,de:S.me,para:name,tipo:'msg',cont:'',p:pl,ref:'',t:j.t};S.msgs.push(m);S.plain[m.id]={x:note,card:c};saveMsgs();
    S.card=null;S.con=name;S.view='conv';S.err='';$('.cx-panel').dataset.sig='';render();}
  catch(e){S.err=sinV12(e);const el=$('.cx-panel');if(el){el.dataset.sig='';}render();}
}
function share(card){ensureDom();S.card=card;S.view='share';S.open=true;$('.cx-panel').hidden=false;$('.cx-scrim').hidden=false;$('.cx-panel').dataset.sig='';try{H.onOpen();}catch(_){}render();loadUsers().then(()=>{if(S.view==='share')render();});}
async function buzz(){
  const para=S.con;if(!nombreOk(para))return;if(Date.now()-S.zbAt<8000){S.err='Esperá un poquito para mandar otro zumbido.';render();return;}
  S.zbAt=Date.now();shake();beep('zumbido');
  try{const j=await call(auth({accion:'enviar',para,tipo:'zumbido'}));S.msgs.push({id:j.id,de:S.me,para,tipo:'zumbido',cont:'',ref:'',t:j.t});saveMsgs();S.err='';}
  catch(e){if(lc(S.con)===lc(para))S.err=String(e.message||e);}
  render();
}
async function react(id,e){
  S.pickFor=null;const m=S.msgs.find(x=>x.id===id);if(!m)return;const para=esG(m)?m.para:other(m);if(!nombreOk(para))return;
  const mine=S.msgs.filter(x=>x.tipo==='reac'&&x.ref===id&&lc(x.de)===lc(S.me)).pop(),cur=mine&&S.plain[mine.id]&&S.plain[mine.id].e;
  const val=cur===e?'':e;
  try{const pl=JSON.stringify({e:val}),j=await call(auth({accion:'enviar',para,tipo:'reac',p:pl,ref:id}));
    const r={id:j.id,de:S.me,para,tipo:'reac',cont:'',p:pl,ref:id,t:j.t};S.msgs.push(r);S.plain[r.id]={e:val};saveMsgs();S.err='';}
  catch(err){if(lc(S.con)===lc(para))S.err=sinV12(err);}
  render();
}
function open(name){
  ensureDom();S.open=true;S.err=S.unsupported?S.err:'';
  if(nombreOk(name)){S.con=name;S.view='conv';}else if(S.view!=='conv'||!nombreOk(S.con)){S.view='list';S.con=null;}
  $('.cx-panel').hidden=false;$('.cx-scrim').hidden=false;document.documentElement.classList.add('cx-on');
  try{H.onOpen();}catch(_){}
  try{socTraer();}catch(_){}
  render();(conLatido()&&S.users.length&&Date.now()-S.usersAt<60000?Promise.resolve():loadUsers()).then(render);poll();
}
function close(){
  S.open=false;S.pickFor=null;S.emo=false;const p=$('.cx-panel');if(p){p.hidden=true;$('.cx-scrim').hidden=true;}document.documentElement.classList.remove('cx-on');
  try{H.onClose();}catch(_){}schedule();
}

/* ── Grupos (v66) ── */
const p0=()=>$('.cx-panel')||{dataset:{}};
function grupoSub(g){const me=lc(S.me),otros=g.m.filter(x=>lc(x)!==me);return `${g.m.length} ${g.m.length===1?'persona':'personas'}: vos${otros.length?', '+otros.slice(0,4).join(', ')+(otros.length>4?'…':''):''}`;}
function filaGrupo(g,m,k){
  const n=unreadFrom(k),sub=m?esc((lc(m.de)===lc(S.me)?'Vos: ':(S.plain[m.id]&&S.plain[m.id].sys?'':m.de+': '))+previewOwn(m)):esc(grupoSub(g));
  const row=`<button type="button" class="cx-row${n?' unread':''}" data-con="${esc(k)}">${avatar({avatar:'👥',color:'#8b7cff'})}<span class="cx-mid"><b>${esc(g.n)}</b><small>${sub}</small></span><span class="cx-end">${m?`<small>${hora(m.t)}</small>`:''}${n?`<span class="cx-n">${n}</span>`:''}</span></button>`;
  if(!m)return row;
  const del=lc(S.delFor)===lc(k)?`<div class="cx-del" role="group" aria-label="Borrar el chat del grupo"><span>¿Borrar el chat de <b>${esc(g.n)}</b>? Se borra sólo para vos (seguís en el grupo).</span><button type="button" class="cx-del-si" data-a="borrarsi" data-u="${esc(k)}">Borrar</button><button type="button" class="cx-del-no" data-a="borrarno">Cancelar</button></div>`:'';
  return `<div class="cx-rw">${row}<button type="button" class="cx-more" data-a="borrar" data-u="${esc(k)}" aria-label="Opciones del chat del grupo ${esc(g.n)}">⋯</button></div>${del}`;
}
function guardarNombreG(){const i=$('#cx-gnom');if(i)S.gnom=i.value;}
function filasElegir(excluir){const me=lc(S.me),ex=new Set((excluir||[]).map(lc));
  const L=S.users.filter(u=>nombreOk(u.usuario)&&lc(u.usuario)!==me&&!ex.has(lc(u.usuario))).sort((a,b)=>((b.enLinea?1:0)-(a.enLinea?1:0))||a.usuario.localeCompare(b.usuario));
  return L.map(u=>{const on=!!S.gsel[lc(u.usuario)];return `<button type="button" class="cx-row cx-gpick${on?' on':''}" data-a="gsel" data-u="${esc(u.usuario)}" aria-pressed="${on}">${avatar(u)}<span class="cx-mid"><b>${esc(u.usuario)}<i class="cx-dot${dotCls(u)}"></i></b><small>${esc(estTxt(u))}</small></span><span class="cx-chk">${on?'✓':''}</span></button>`;}).join('')||'<p class="cx-dim cx-pad">No hay más gente para sumar.</p>';}
function renderGrupoNuevo(p){
  const n=Object.keys(S.gsel).length;
  p.innerHTML=`<div class="cx-head cx-chead"><button type="button" class="cx-back" data-a="volver" aria-label="Volver">‹</button><span class="cx-who"><b>Armar un grupo</b><small>Hasta 12 personas</small></span><button type="button" class="cx-x" data-a="cerrar" aria-label="Cerrar">✕</button></div>
    <div class="cx-pad"><input id="cx-gnom" maxlength="30" placeholder="Nombre del grupo (por ejemplo: Los primos)" value="${esc(S.gnom)}"></div>
    <div class="cx-pad cx-gopt"><span class="cx-dim">Para qué es:</span><div class="cx-seg"><button type="button" data-a="gtipo" data-v="" class="${S.gtipo?'':'on'}">💬 Charlar</button><button type="button" data-a="gtipo" data-v="juego" class="${S.gtipo?'on':''}">🎮 Grupo de juego</button></div>
      <span class="cx-dim">Si nadie lo usa, se archiva solo:</span><div class="cx-seg">${[[0,'Nunca'],[7,'A la semana'],[30,'Al mes']].map(([v,t])=>`<button type="button" data-a="gdias" data-v="${v}" class="${S.gdias===v?'on':''}">${t}</button>`).join('')}</div></div>
    ${S.err?`<p class="cx-err cx-pad">${esc(S.err)}</p>`:''}
    <p class="cx-dim cx-pad" style="padding-top:0">Elegí quiénes están${n?` · ${n} ${n===1?'elegida':'elegidas'}`:''}:</p>
    <div class="cx-list">${filasElegir([])}</div>
    <div class="cx-bar"><button type="button" class="cx-primary cx-gok" data-a="gcrear"${n?'':' disabled'}>Crear el grupo${n?` con ${n+1}`:''}</button></div>`;
}
async function grupoCrearAcc(){
  guardarNombreG();const nombre=S.gnom.trim(),miembros=Object.values(S.gsel);
  if(!nombre){S.err='Ponele un nombre al grupo.';p0().dataset.sig='';render();return;}
  if(!miembros.length){S.err='Elegí al menos a una persona.';p0().dataset.sig='';render();return;}
  try{const j=await call(auth({accion:'grupoCrear',nombre,miembros,tipo:S.gtipo||'',dias:S.gdias||0}));S.gtipo='';S.gdias=0;if(!j.grupo)throw new Error('Los grupos todavía no están disponibles: falta una actualización del juego.');
    guardarGrupos(S.grupos.filter(g=>g.id!==j.grupo.id).concat([j.grupo]));S.con='g:'+j.grupo.id;S.view='conv';S.err='';S.gsel={};S.gnom='';p0().dataset.sig='';render();poll();}
  catch(e){S.err=/desconocida/i.test(String(e.message))?'Los grupos todavía no están disponibles: falta una actualización del juego.':String(e.message||e);p0().dataset.sig='';render();}
}
function renderGrupoOp(p){
  const g=grupoDe(S.con),me=lc(S.me),soyC=lc(g.c)===me,n=Object.keys(S.gsel).length;
  const miembros=g.m.map(x=>{const u=userOf(x)||{usuario:x,avatar:'🙂',color:'#93a1b6'};return `<div class="cx-row cx-gm">${avatar(u)}<span class="cx-mid"><b>${esc(x)}${lc(x)===me?' <em class="cx-st">vos</em>':''}${lc(x)===lc(g.c)?' <em class="cx-st">armó el grupo</em>':''}</b><small>${esc(estTxt(u))}</small></span></div>`;}).join('');
  p.innerHTML=`<div class="cx-head cx-chead"><button type="button" class="cx-back" data-a="gvolver" aria-label="Volver al grupo">‹</button><span class="cx-who"><b>${esc(g.n)}</b><small>${g.m.length} ${g.m.length===1?'persona':'personas'}</small></span><button type="button" class="cx-x" data-a="cerrar" aria-label="Cerrar">✕</button></div>
    ${S.err?`<p class="cx-err cx-pad">${esc(S.err)}</p>`:''}
    <div class="cx-list">${miembros}
      ${soyC&&g.m.length<12?`<p class="cx-dim cx-pad">Sumar gente${n?` · ${n} ${n===1?'elegida':'elegidas'}`:''}:</p>${filasElegir(g.m)}${n?`<div class="cx-pad"><button type="button" class="cx-primary" data-a="gagregar">Sumar ${n===1?'a 1 persona':`a ${n} personas`}</button></div>`:''}`:soyC?'':`<p class="cx-dim cx-pad">Sólo ${esc(g.c)}, que armó el grupo, puede sumar gente.</p>`}
      ${grupoJuegoHtml(g)}
      <div class="cx-pad cx-gacts"><button type="button" class="cx-sec" data-a="gborrar">🧹 Borrar el chat (sólo para vos)</button>
      <button type="button" class="cx-sec cx-gx" data-a="gsalir">${S.gconf?'¿Seguro? Tocá de nuevo para salir':'🚪 Salir del grupo'}</button></div></div>`;
}
// Jugar con el grupo: se elige el juego, se abre su mesa en línea y, cuando la armás, se le avisa solo al grupo
// («¿Quién se prende?»): los que tocan «Me prendo» entran solos.
const JG=[['truco','🃏 TrucAR','De a 4 o 6, en equipos'],['uno','🎴 UnoAR','De 2 a 6'],['poblar','🏘️ PoblAR','De 2 a 4'],['ludo','🎲 LudAR','De 2 a 4'],['pool','🎱 PoolAR','Mano a mano o de a 4'],['invasores','👾 InvasorAR','Duelo de a 2'],['marcar','🎯 MarcAR','De 2 a 8, en vivo'],['ajedrez','♟️ AjedrezAR','De a 2'],['bloquear','🧱 BloqueAR','Duelo de a 2']];
const JURL={truco:'truco.html#grupo=',uno:'uno.html#mesa&grupo=',poblar:'poblar.html#amigos&grupo=',ajedrez:'ajedrez.html#grupo=',ludo:'ludo.html#mesa&grupo=',pool:'pool.html#mesa&grupo=',invasores:'invasores.html#duelo&grupo=',marcar:'marcar.html#sala&grupo=',bloquear:'./#grupo='};
const NOMJ={truco:'TrucAR',uno:'UnoAR',poblar:'PoblAR',ajedrez:'AjedrezAR',ludo:'LudAR',pool:'PoolAR',invasores:'InvasorAR',marcar:'MarcAR',bloquear:'BloqueAR',estancia:'EstanciAR'};
function grupoJuegoHtml(g){
  const P=(g.p||[]).filter(x=>x&&x.j&&x.id);
  return `<p class="cx-sec-t">${g.tipo==='juego'?'🎮 Grupo de juego':'🎮 Jugar con el grupo'}</p><div class="cx-pad cx-gjugar">${JG.map(([j,t,d])=>`<button type="button" class="cx-sec" data-a="gjugar" data-j="${j}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>
    <p class="cx-dim cx-pad" style="padding-top:0">Abrís la mesa en línea y se le avisa al grupo: los que se prendan entran solos.</p>
    ${P.length?`<p class="cx-sec-t">Partidas del grupo</p>${P.map(x=>`<div class="cx-rw"><button type="button" class="cx-row" data-a="gretomar" data-j="${esc(x.j)}" data-id="${esc(x.id)}"><span class="cx-av" style="--avc:#3b5866">${{truco:'🃏',uno:'🎴',poblar:'🏘️',ajedrez:'♟️',bloquear:'🧱'}[x.j]||'🎮'}</span><span class="cx-mid"><b>${esc(x.n||NOMJ[x.j]||x.j)}</b><small>${esc(NOMJ[x.j]||x.j)} · ${x.de?esc(x.de)+' · ':''}${hora(x.t||0)}</small></span><span class="cx-end"><small>Retomar ▶</small></span></button><button type="button" class="cx-more" data-a="gpquitar" data-j="${esc(x.j)}" data-id="${esc(x.id)}" aria-label="Sacar esta partida del grupo">✕</button></div>`).join('')}`:''}
    ${g.arch?'<p class="cx-dim cx-pad">🗄️ Está archivado porque nadie lo usó. Vuelve solo apenas alguien escriba.</p>':g.d?`<p class="cx-dim cx-pad">Se archiva solo si nadie lo usa por ${g.d===7?'una semana':g.d===30?'un mes':g.d+' días'}.</p>`:''}`;
}
const kGJ='bloques-grupo-juego';
function jugarConGrupo(k,j){
  const g=grupoDe(k);if(!g||!JURL[j])return;
  try{sessionStorage.setItem(kGJ,JSON.stringify({gid:g.id,n:g.n,j,t:Date.now()}));}catch(_){}
  close();
  if(String(H.game()||'')===j){try{window.dispatchEvent(new CustomEvent('bloques-grupo-juego',{detail:{gid:g.id,j}}));}catch(_){}toast(g.n,`Abrí la mesa en línea de ${NOMJ[j]}: cuando la armes, le avisamos al grupo.`,k);return;}
  location.href=JURL[j]+encodeURIComponent(g.id);
}
// Lo que dejó «Jugar» del grupo (20 minutos): lo usa el chat de la mesa para avisarle solo al grupo.
function grupoJuego(){try{const o=JSON.parse(sessionStorage.getItem(kGJ)||'null');return o&&Date.now()-o.t<20*60e3?o:null;}catch(_){return null;}}
function grupoJuegoListo(){try{sessionStorage.removeItem(kGJ);}catch(_){}}
async function grupoPartida(gid,o,quitar){
  const j=await call(auth({accion:'grupoPartida',id:gid,j:o.j,pid:o.id,n:o.n||'',quitar:quitar?1:0}));
  guardarGrupos(S.grupos.map(x=>x.id===gid?{...x,p:j.partidas||[]}:x));return j.partidas||[];
}
function retomarPartida(j,id){const base={truco:'truco.html',uno:'uno.html',poblar:'poblar.html',ajedrez:'ajedrez.html',pool:'pool.html',bloquear:'./'}[j];if(!base)return;close();location.href=`${base}#partida=${encodeURIComponent(id)}&grupo=${encodeURIComponent(String(S.con||'').replace(/^g:/i,''))}`;}
async function grupoAgregarAcc(){
  const g=grupoDe(S.con);if(!g)return;const miembros=Object.values(S.gsel);if(!miembros.length)return;
  try{const j=await call(auth({accion:'grupoAgregar',id:g.id,miembros}));guardarGrupos(S.grupos.map(x=>x.id===g.id?j.grupo:x));S.gsel={};S.err='';poll();}
  catch(e){S.err=String(e.message||e);}
  p0().dataset.sig='';render();
}
async function grupoSalirAcc(){
  const g=grupoDe(S.con);if(!g)return;
  try{await call(auth({accion:'grupoSalir',id:g.id}));const k='g:'+lc(g.id);guardarGrupos(S.grupos.filter(x=>x.id!==g.id));S.msgs=S.msgs.filter(m=>conv(m)!==k);saveMsgs();S.con=null;S.view='list';S.err='';S.gconf=false;}
  catch(e){S.err=String(e.message||e);}
  p0().dataset.sig='';render();badges();
}
/* Tarjeta de amistad (v67): «Ana te mandó una solicitud» con Aceptar / Ahora no mientras siga pendiente. */
function amCardHtml(c,m){
  const mine=lc(m.de)===lc(S.me),otro=mine?m.para:m.de,st=amEstado(otro);
  if(c.am==='si')return `<b>🤝 Ahora ${mine?`sos amigo de ${esc(otro)}`:`${esc(otro)} y vos son amigos`}</b><span>Aparece primero en tus listas para invitar a jugar.</span>`;
  let pie='';
  if(mine)pie=st==='amigo'?'<span class="cx-inv-st st-aceptada">✓ Aceptó</span>':st==='pediste'?`<span class="cx-inv-st st-esperando">Esperando que acepte</span><span class="cx-inv-b"><button type="button" class="cx-ghost" data-a="amCancelar" data-u="${esc(otro)}">Cancelar la solicitud</button></span>`:'<span class="cx-inv-st st-vieja">Ya no está pendiente</span>';
  else pie=st==='amigo'?'<span class="cx-inv-st st-aceptada">✓ Son amigos</span>':st==='te-pidio'?`<span class="cx-inv-b"><button type="button" class="cx-cplay" data-a="amSi" data-u="${esc(otro)}">Aceptar</button><button type="button" class="cx-ghost" data-a="amNo" data-u="${esc(otro)}">Ahora no</button></span>`:'<span class="cx-inv-st st-vieja">Ya no está pendiente</span>';
  return `<b>🤝 ${mine?`Le mandaste una solicitud de amistad`:`${esc(otro)} te mandó una solicitud de amistad`}</b>${pie}`;
}
/* Emojis (v67): una grilla liviana arriba del cuadro de texto, por grupos, con los últimos que usaste. */
const EMO={rec:'',caras:'😀😃😄😁😆😅😂🤣😊😇🙂😉😌😍🥰😘😋😛😜🤪😎🤩🥳😏😒😞😔😟😕🙁😣😖😫😩🥺😢😭😤😠😡🤯😳🥵🥶😱😨😰🤗🤔🤭🤫🤥😶😐😑😬🙄😯😴🤤😪😵🤐🥴🤢🤮🤧😷🤒🤕🤑🤠😈👻💀🤡💩',
  manos:'👍👎👌🤌✌️🤞🤟🤘🤙👈👉👆👇☝️✋🤚🖐️👋🤏✍️👏🙌👐🤲🙏💪🫶🤝',cora:'❤️🧡💛💚💙💜🖤🤍🤎💔❣️💕💞💓💗💖💘💝✨⭐🌟💫🔥💯💥💢💦',
  juego:'🎮🕹️🎲♟️🃏🀄🎴🧩🏆🥇🥈🥉🎯🎉🎊🎈🎁⚽🏀🏈⚾🎾🏐🏓🥊🏁🚩📣⏰⌛',comida:'🧉☕🍺🍷🥂🍕🍔🌭🥩🍖🥟🥐🥖🧀🍟🍿🍩🍪🎂🍰🍫🍦🍉🍎🍌🍓🍇🥑🌶️',
  bichos:'🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🐦🐤🦆🦉🐴🦄🐝🐛🦋🐌🐢🐍🦖🐙🦀🐬🐳🦈🐊🦓🦒🐘🦘🐎🐑🐐🦙'};
const EMO_T=[['rec','🕘'],['caras','😀'],['manos','👍'],['cora','❤️'],['juego','🎮'],['comida','🧉'],['bichos','🐶']];
const emoSplit=t=>{try{return [...new Intl.Segmenter('es',{granularity:'grapheme'}).segment(t)].map(x=>x.segment).filter(x=>x.trim());}catch(_){return Array.from(t).filter(x=>x.trim()&&x!=='\ufe0f');}};
const kEmo='bloques-emo-rec';
function emoRec(){const r=ls.json(kEmo,[]);return Array.isArray(r)?r:[];}
function emoToggle(){S.emo=!S.emo;emoDibujar();}
function emoDibujar(){
  const bar=$('.cx-bar');let el=$('#cx-emo');if(!bar)return;
  if(!S.emo){if(el)el.remove();const b=$('.cx-emob');if(b)b.setAttribute('aria-expanded','false');return;}
  if(!el){el=document.createElement('div');el.id='cx-emo';el.className='cx-emo';el.setAttribute('role','dialog');el.setAttribute('aria-label','Emojis');bar.parentNode.insertBefore(el,bar);}
  const rec=emoRec(),cat=S.emoCat||(rec.length?'rec':'caras'),L=cat==='rec'?rec:emoSplit(EMO[cat]||'');
  el.innerHTML=`<div class="cx-emo-t" role="tablist">${EMO_T.map(([k,i])=>`<button type="button" data-a="emoT" data-c="${k}" class="${k===cat?'on':''}" aria-label="${k}" aria-selected="${k===cat}">${i}</button>`).join('')}</div>
    <div class="cx-emo-g">${L.length?L.map(e=>`<button type="button" data-a="emoP" data-e="${esc(e)}">${esc(e)}</button>`).join(''):'<p class="cx-dim">Los que uses van a aparecer acá.</p>'}</div>`;
  const b=$('.cx-emob');if(b)b.setAttribute('aria-expanded','true');
}
function emoPoner(e){
  const ta=$('#cx-in');if(!ta||!e)return;const a=ta.selectionStart??ta.value.length,z=ta.selectionEnd??a;
  ta.value=ta.value.slice(0,a)+e+ta.value.slice(z);const q=a+e.length;try{ta.setSelectionRange(q,q);}catch(_){}autoGrow(ta);S.typedAt=Date.now();
  const r=[e,...emoRec().filter(x=>x!==e)].slice(0,24);ls.set(kEmo,JSON.stringify(r));if(S.emoCat==='rec')emoDibujar();
}
/* «¿Quién se prende?» (v66): el que armó una mesa la avisa en un grupo (card.ll). El que toca «Me prendo» le pide lugar
   (pedirLugar); el juego del que armó la mesa lo invita como siempre y acá se entra solo a esa invitación. */
function llamadoHtml(c,m){
  const mine=lc(m.de)===lc(S.me),ic={truco:'🃏',uno:'🎴',poblar:'🏘️',bloquear:'🧱',ajedrez:'♟️',ludo:'🎲',pool:'🎱',invasores:'👾',marcar:'🎯',fortinar:'🏰'}[c.j]||'🎮',viejo=Date.now()-m.t>30*60e3;
  const yo=S.espero&&S.espero.mid===m.id,vencio=yo&&Date.now()-S.espero.t>150000;
  let pie='';
  if(mine)pie=`<span class="cx-inv-st st-esperando">Avisaste al grupo: los que se prenden te llegan solos a la mesa.</span>`;
  else if(viejo)pie=`<span class="cx-inv-st st-vieja">Ya pasó un rato: puede que la mesa ya esté jugando.</span>`;
  else if(yo&&!vencio)pie=`<span class="cx-inv-st st-esperando"><i class="cx-spin"></i> Esperando que ${esc(c.host||m.de)} te haga lugar…</span>`;
  else if(yo&&vencio)pie=`<span class="cx-inv-msg">No te llegó lugar: puede que la mesa ya se haya llenado.</span><span class="cx-inv-b"><button type="button" class="cx-cplay" data-a="meprendo" data-id="${esc(m.id)}">Probar de nuevo</button></span>`;
  else pie=`<span class="cx-inv-b"><button type="button" class="cx-cplay" data-a="meprendo" data-id="${esc(m.id)}">🙋 Me prendo</button></span>`;
  return `<b>${ic} ${esc(c.t||'¿Quién se prende?')}</b>${c.d?`<span>${esc(c.d)}</span>`:''}${pie}`;
}
async function mePrendo(mid){
  const m=S.msgs.find(x=>x.id===mid),o=m&&S.plain[mid],c=o&&o.card;if(!c||!c.ll)return;
  S.espero={host:c.host||m.de,j:c.j,mesa:c.mesa||'',t:Date.now(),mid};try{sessionStorage.setItem('bloques-chat-espero',JSON.stringify(S.espero));}catch(_){}
  p0().dataset.sig='';render();
  try{await call(auth({accion:'pedirLugar',para:S.espero.host,j:c.j,mesa:c.mesa||''}));}
  catch(e){S.err=String(e.message||e);S.espero=null;try{sessionStorage.removeItem('bloques-chat-espero');}catch(_){}}
  p0().dataset.sig='';render();poll();
  setTimeout(()=>{if(S.open){p0().dataset.sig='';render();}},152000);
}
// Llegó la invitación del que armó la mesa: se entra solo (es la que pediste con «Me prendo»).
// v70.1: la planilla 19 no conoce LudAR ni PoolAR: su tarjeta dice «BloqueAR · Duelo en línea». Se mira esa invitación
// (una sola vez por tarjeta) y se corrige el juego que muestra la tarjeta y adónde lleva «Entrar».
const INV_PREF={TRUCO:'truco',UNO:'uno',POBLAR:'poblar',AJEDREZ:'ajedrez',LUDO:'ludo',POOL:'pool',INVASOR:'invasores',MARCAR:'marcar',FORTINAR:'fortinar'};
// v88: UNA sola tabla de juegos para las invitaciones (prefijo de la oferta, página, nombre, emoji). La usan los carteles
// «Te invitan» de todos los juegos (antes cada uno tenía su lista y no conocían MarcAR/FortinAR: decían «BloqueAR»).
// Al aceptar se va DIRECTO a la página del juego con «<pag>-accept» (sin pasar por el menú).
window.BLQ_JUEGOS_INV=[['TRUCO:','truco','TrucAR','🃏'],['UNO:','uno','UnoAR','🎴'],['LUDO:','ludo','LudAR','🎲'],['POOL:','pool','PoolAR','🎱'],
  ['AJEDREZ:','ajedrez','AjedrezAR','♟️'],['POBLAR:','poblar','PoblAR','🏘️'],['INVASOR:','invasores','InvasorAR','👾'],['MARCAR:','marcar','MarcAR','🎯'],['FORTINAR:','fortinar','FortinAR','🏰']];
window.BLQ_invInfo=function(oferta){const of=String(oferta||'');for(const r of window.BLQ_JUEGOS_INV)if(of.startsWith(r[0]))return{pref:r[0],pag:r[1],nom:r[2],emo:r[3],html:'<b>'+r[2]+'</b> '+r[3]};
  return{pref:'',pag:'',nom:'BloqueAR',emo:'🧱',html:'<b>BloqueAR</b> 🧱'};};
window.BLQ_invIr=function(inv){const i=window.BLQ_invInfo(inv&&inv.oferta);try{sessionStorage.setItem(i.pag?i.pag+'-accept':'blq-accept',inv.id);}catch(_){}location.href=i.pag?i.pag+'.html':'./';};
async function invCorregir(){
  if(!(S.ver&&S.ver<20))return;S.invFix=S.invFix||{};
  for(const m of S.msgs.slice(-40)){const c=invCard(m);
    if(!c||c.j!=='bloquear'||S.invFix[c.inv]||lc(m.de)===lc(S.me)||(S.invSt[c.inv]&&S.invSt[c.inv]!=='esperando'))continue;
    S.invFix[c.inv]=1;
    try{const j=await call(auth({accion:'buzon',ver:c.inv})),iv=j.invitacion,of=String(iv&&iv.id===c.inv&&iv.oferta||''),k=(/^([A-Z]+):/.exec(of)||[])[1],g=k&&INV_PREF[k];
      if(!g)continue;let o=null;try{o=JSON.parse(of.slice(of.indexOf(':')+1));}catch(_){}
      c.j=g;c.t='Invitación a '+GAMES[g];c.d=o&&o.re?'Volver a la partida':g==='pool'?(({b8:'Bola 8',b9:'Bola 9',b10:'Bola 10',caram:'Carambola',tres:'Tres bandas'}[o&&o.modo]||'Pool')+(o&&Number(o.n)===4?' · Dobles (2 contra 2)':' · mano a mano')):o&&Number(o.n)>2?'Mesa de '+o.n:'Mano a mano';
      if($('.cx-panel'))$('.cx-panel').dataset.sig='';if(S.open)render();badges();
      if(S.espero)esperoRevisar([m]);}catch(_){}}
}
function esperoRevisar(fresh){
  const e=S.espero;if(!e||Date.now()-e.t>(e.cita?20*60e3:180000))return;   // v82: por un link del chat se espera más (el que invitó tiene que llegar a la mesa)
  // v70.1: una planilla vieja no conoce los juegos nuevos (LudAR, PoolAR…) y marca su tarjeta como «bloquear»: también vale.
  for(const m of fresh){const c=invCard(m);if(!c||lc(m.de)!==lc(e.host)||(e.j&&c.j!==e.j&&!(c.j==='bloquear'&&INV_URL[e.j])))continue;
    S.espero=null;try{sessionStorage.removeItem('bloques-chat-espero');}catch(_){}
    invAccion('inventrar',c.inv,c.j==='bloquear'&&e.j&&INV_URL[e.j]?e.j:c.j);return;}
}
// Para los juegos: avisar en un grupo que hay lugar en la mesa.
async function llamar(gid,card){
  const g=grupoDe(gid);if(!g)throw new Error('No encontramos ese grupo.');
  const pl=JSON.stringify({x:'',card:{...card,ll:1,host:S.me}}),para='g:'+g.id;
  const j=await call(auth({accion:'enviar',para,tipo:'msg',p:pl}));
  const m={id:j.id,de:S.me,para,tipo:'msg',cont:'',p:pl,ref:'',t:j.t};if(!S.msgs.some(x=>x.id===j.id)){S.msgs.push(m);S.plain[m.id]=JSON.parse(pl);saveMsgs();}
  return g;
}

/* ── Estilos ── */
const CSS=`
.cx-tabs{display:flex;gap:6px;padding:8px 12px 2px;flex:none}.cx-tabs button{flex:1;min-height:38px;border-radius:12px;border:1px solid #283345;background:#141e2c;color:#9fb0c6;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;gap:5px}
.cx-tabs button.on{background:#1f3047;color:#f4f7fe;border-color:#3b5170}.cx-tabs .cx-n{position:static;transform:none}
.cx-sec-t{margin:10px 16px 2px;font-size:12px;font-weight:800;color:#9fb0c6;text-transform:none;letter-spacing:.2px}
.cx-amb{display:flex;align-items:center;gap:6px;flex:none;padding-right:10px}.cx-amb button{min-height:36px;border-radius:10px;padding:0 10px;font-weight:700;font-size:13px}
.cx-amadd{min-width:40px;width:auto;height:40px;border-radius:12px;border:1px solid #2f4a63;background:#14273a;color:#7ce9e5;font-size:15px!important;padding:0 6px!important;white-space:nowrap}.cx-amadd.si{color:#57d49b;font-size:20px!important;font-weight:800}
.cx-amok{font-size:18px;padding:0 6px}
.cx-gqw{padding-top:4px;padding-bottom:0}.cx-gqw input{width:100%;box-sizing:border-box;min-height:42px;border-radius:12px;border:1px solid #334056;background:#0c131e;color:#f4f7fe;padding:0 12px;font-size:16px}
.cx-arch{opacity:.85}
.cx-gopt{display:flex;flex-direction:column;gap:6px;padding-top:0}.cx-seg{display:flex;gap:6px}.cx-seg button{flex:1;min-height:38px;border-radius:10px;border:1px solid #283345;background:#141e2c;color:#c9d4e3;font-size:13px;font-weight:700}
.cx-seg button.on{background:#1f3047;border-color:#4b6a8f;color:#fff}
.cx-gjugar{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding-top:4px}.cx-gjugar button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;min-height:52px}.cx-gjugar small{color:#9fb0c6;font-size:12px}
.cx-emob{width:42px;height:42px;flex:none;border:0;border-radius:12px;background:#1a2536;font-size:20px;display:grid;place-items:center}
.cx-emo{flex:none;border-top:1px solid #1f2a3b;background:#111a27;max-height:min(40vh,260px);display:flex;flex-direction:column}
.cx-emo-t{display:flex;flex:none;min-height:42px;align-items:center;gap:2px;padding:4px 8px 2px;overflow-x:auto;scrollbar-width:none}.cx-emo-t button{flex:none;width:40px;height:34px;border:0;border-radius:10px;background:none;font-size:18px;opacity:.6}.cx-emo-t button.on{background:#1f3047;opacity:1}
.cx-emo-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(40px,1fr));gap:2px;padding:4px 8px 8px;overflow-y:auto;-webkit-overflow-scrolling:touch}
.cx-emo-g button{height:40px;border:0;border-radius:10px;background:none;font-size:23px;line-height:1}.cx-emo-g button:active{background:#1f3047}.cx-emo-g p{grid-column:1/-1;margin:6px 4px}
.cx-lnk{border:0;background:none;color:#7ce9e5;font:inherit;font-size:12px;text-decoration:underline;padding:0;cursor:pointer}
.cx-pinask{gap:8px}.cx-pinask input{min-height:44px;border-radius:12px;border:1px solid #334056;background:#0c131e;color:#f4f7fe;padding:0 12px;font-size:16px}
#cx-root{font:500 14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#f4f7fe}
.cx-scrim{position:fixed;inset:0;z-index:80;background:#05080dcc}.cx-scrim[hidden],.cx-panel[hidden]{display:none}
.cx-panel{position:fixed;top:0;right:0;bottom:0;z-index:81;width:min(420px,100vw);box-sizing:border-box;background:#0f1724;border-left:1px solid #283345;box-shadow:-24px 0 60px #000b;display:flex;flex-direction:column;
  padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);animation:cxIn .2s ease-out;font:500 14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#f4f7fe}
@keyframes cxIn{from{transform:translateX(40px);opacity:.3}}
@media (prefers-reduced-motion:reduce){.cx-panel,.cx-toast{animation:none!important}}
.cx-panel button{font:inherit;color:inherit;cursor:pointer}
.cx-head{display:flex;align-items:center;gap:10px;padding:12px 12px 10px 16px;border-bottom:1px solid #1f2a3b;flex:none}
.cx-head h2{margin:0;font-size:20px;flex:1}
.cx-x,.cx-back,.cx-zbtn{width:44px;height:44px;border-radius:14px;border:0;background:#1a2536;font-size:18px;flex:none;display:grid;place-items:center}
.cx-back{font-size:30px;line-height:1;background:none;width:36px}
.cx-zbtn:disabled{opacity:.35}
.cx-who{flex:1;min-width:0;display:flex;flex-direction:column}.cx-who b{font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cx-who small{color:#93a1b6;font-size:12px}
.cx-av{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;border:2px solid var(--avc,#7ce9e5);background:color-mix(in srgb,var(--avc,#7ce9e5) 25%,#0c131e);font-size:21px;flex:none;line-height:1}
.cx-list{overflow-y:auto;flex:1;overscroll-behavior:contain}
.cx-row{display:flex;align-items:center;gap:12px;width:100%;padding:10px 16px;border:0;border-bottom:1px solid #18222f;background:none;text-align:left;min-height:64px}
.cx-row:active{background:#162133}
.cx-mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.cx-mid b{font-size:15px}.cx-mid small{color:#93a1b6;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cx-row.unread .cx-mid small{color:#f4f7fe;font-weight:700}
.cx-end{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none}.cx-end small{color:#93a1b6;font-size:11px}
.cx-n{min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:10px;background:#c7a5ff;color:#1b1030;font-size:12px;font-weight:900;display:grid;place-items:center}
.cx-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#57d49b;box-shadow:0 0 6px #57d49b;margin-left:6px;vertical-align:1px}
.cx-typing{color:#7ce9e5!important;font-style:normal}
.cx-msgs{flex:1;overflow-y:auto;padding:12px 12px 6px;display:flex;flex-direction:column;gap:6px;overscroll-behavior:contain}
.cx-day{align-self:center;font-size:11px;color:#93a1b6;background:#162133;border-radius:10px;padding:3px 10px;margin:8px 0 2px;text-transform:capitalize}
.cx-msg{display:flex;flex-direction:column;align-items:flex-start;max-width:82%;position:relative}
.cx-msg.me{align-self:flex-end;align-items:flex-end}
.cx-bub{background:#1d2a3d;border-radius:18px 18px 18px 6px;padding:8px 12px 6px;font-size:15px;line-height:1.35;overflow-wrap:anywhere;cursor:pointer;-webkit-user-select:text;user-select:text}
.cx-msg.me .cx-bub{background:#7ce9e5;color:#062a2a;border-radius:18px 18px 6px 18px}
.cx-bub small{display:block;font-size:10.5px;opacity:.6;margin-top:2px;text-align:right}
.cx-reacs{display:flex;gap:2px;margin-top:-6px;background:#0f1724;border:1px solid #283345;border-radius:12px;padding:1px 6px;font-size:14px;z-index:1}
.cx-pick{display:flex;flex-wrap:wrap;max-width:min(296px,78vw);gap:4px;margin-top:4px;background:#1a2536;border:1px solid #334056;border-radius:22px;padding:4px 6px;box-shadow:0 8px 20px #0008}
.cx-pick button{width:38px;height:38px;border:0;border-radius:50%;background:none;font-size:22px}
.cx-pick button:active{background:#283345}
.cx-sys{align-self:center;font-size:12px;color:#b9c3d6;background:#1a2436;border-radius:10px;padding:4px 10px;margin:4px 0;text-align:center;max-width:90%}
.cx-gde{display:flex;align-items:center;gap:6px;margin:6px 0 -2px;font-size:12px;color:#b9c3d6}.cx-gde .cx-av{width:22px;height:22px;font-size:12px}.cx-gde b{font-weight:700}
.cx-gnew{margin-top:2px}
#cx-gnom{width:100%;box-sizing:border-box;min-height:44px;border-radius:12px;border:1px solid #334056;background:#0c131e;color:#f4f7fe;padding:0 12px;font-size:16px}
.cx-gpick .cx-chk{flex:none;width:26px;height:26px;border-radius:8px;border:1.5px solid #46546b;display:grid;place-items:center;color:#06221f;font-weight:900}
.cx-gpick.on .cx-chk{background:#7ce9e5;border-color:#7ce9e5}
.cx-gok{width:100%;min-height:46px}.cx-gok:disabled{opacity:.45}
.cx-gm{cursor:default}.cx-gacts{display:flex;flex-direction:column;gap:8px}.cx-gacts .cx-sec{min-height:44px}.cx-gx{color:#ff9a9a!important;border-color:#5a2a2a!important}
.cx-zb{align-self:center;font-size:13px;color:#ffd166;background:#2a2410;border:1px solid #4a3d12;border-radius:12px;padding:5px 12px;margin:4px 0}.cx-zb small{color:#a99550;margin-left:4px}
.cx-seen{align-self:flex-end;font-size:11px;color:#93a1b6;margin:-2px 4px 0}
.cx-dots{display:flex;gap:4px;padding:12px 14px}.cx-dots i{width:7px;height:7px;border-radius:50%;background:#93a1b6;animation:cxDot 1s infinite}.cx-dots i:nth-child(2){animation-delay:.15s}.cx-dots i:nth-child(3){animation-delay:.3s}
@keyframes cxDot{0%,60%,100%{opacity:.3;transform:none}30%{opacity:1;transform:translateY(-3px)}}
.cx-bar{display:flex;align-items:flex-end;gap:8px;padding:8px 10px 10px;border-top:1px solid #1f2a3b;flex:none}
.cx-bar textarea{flex:1;resize:none;min-height:44px;max-height:120px;box-sizing:border-box;border-radius:22px;border:1px solid #334056;background:#141e2c;color:#f4f7fe;font:500 16px/1.35 system-ui,-apple-system,sans-serif;padding:11px 16px;outline:none}
.cx-bar textarea:focus{border-color:#7ce9e5}
.cx-send{width:44px;height:44px;border-radius:50%;border:0;background:#7ce9e5;color:#062a2a!important;font-size:18px;flex:none}
.cx-send:disabled,.cx-bar textarea:disabled{opacity:.4}
.cx-empty{padding:20px 18px;display:flex;flex-direction:column;gap:10px}.cx-empty p{margin:0;color:#cbd6e3;line-height:1.45}
.cx-lbl{font-size:12px;color:#93a1b6;font-weight:700}
#cx-pin{height:48px;border-radius:14px;border:1px solid #334056;background:#141e2c;color:#f4f7fe;font:700 22px system-ui;letter-spacing:.3em;padding:0 16px;outline:none}
#cx-pin:focus{border-color:#7ce9e5}
.cx-primary{min-height:50px;border-radius:14px;border:0;background:#7ce9e5;color:#062a2a!important;font-weight:900!important;font-size:15px}
.cx-dim{color:#93a1b6!important;font-size:12.5px}.cx-pad{padding:12px 16px;margin:0}
.cx-err{color:#ff8a6b!important;font-size:13px;min-height:1em}
.cx-ask{margin:10px 16px 4px;min-height:40px;border-radius:12px;border:1px dashed #334056;background:none;color:#cbd6e3!important;font-size:13px!important}
.cx-toasts{position:fixed;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:90;display:flex;flex-direction:column;gap:8px;width:min(400px,calc(100vw - 20px));pointer-events:none}
.cx-toast{pointer-events:auto;display:flex;align-items:center;gap:12px;width:100%;padding:10px 14px;border-radius:18px;border:1px solid #3a4a60;background:#141e2cf2;color:#f4f7fe;text-align:left;box-shadow:0 14px 40px #000a;cursor:pointer;animation:cxDrop .28s ease-out;font:500 14px/1.35 system-ui,-apple-system,sans-serif;backdrop-filter:blur(8px)}
.cx-toast span{display:flex;flex-direction:column;min-width:0}.cx-toast b{font-size:14px}.cx-toast small{color:#cbd6e3;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cx-toast.out{opacity:0;transform:translateY(-10px);transition:.35s}
.cx-ondot{position:absolute;left:3px;bottom:3px;width:9px;height:9px;border-radius:50%;background:#57d49b;box-shadow:0 0 0 2px #0c131e;pointer-events:none}
.cx-toast.cx-mini{width:auto;max-width:100%;align-self:center;padding:7px 14px;border-radius:999px;gap:8px;font-size:13px;box-shadow:0 8px 24px #0008}.cx-mini b{font-size:13px!important}.cx-mini small{font-size:12px!important}.cx-mini span{align-items:center;text-align:center}
/* v81: en TrucAR, UnoAR, LudAR e InvasorAR los botones 💬 y ☰ quedaban pegados al título (el que los empujaba a la derecha era el
   botón de la mesa, que está oculto fuera de línea): el título empuja y los botones van siempre al borde derecho, como en los demás */
.top>.brand{margin-right:auto}
/* v81: los botones de la barra de arriba (40 px) se pueden tocar un poco más afuera (46 px, sin cambiar cómo se ven) y con teclado se ve el foco */
.top .icon-btn{position:relative}.top .icon-btn::before{content:"";position:absolute;inset:-3px;border-radius:15px}
.top .icon-btn:focus-visible,.top a:focus-visible{outline:3px solid #fff;outline-offset:2px}
/* v81 · zona de avisos: en la barra de arriba del juego (o justo debajo en celulares angostos), de a uno, en una línea */
html.zn-on .cx-toasts{top:var(--zn-top);left:var(--zn-c);width:var(--zn-w);max-width:calc(100vw - 16px);gap:0}
html.zn-on .cx-toast{min-height:42px;padding:5px 12px 5px 6px;gap:8px;border-radius:14px;box-shadow:0 6px 18px #0009;font-size:13px}
html.zn-on .cx-toast .cx-av{width:28px;height:28px;font-size:15px;border-width:1.5px}
html.zn-on .cx-toast span{flex-direction:row;align-items:baseline;gap:6px;min-width:0;overflow:hidden;white-space:nowrap}
html.zn-on .cx-toast b{font-size:13px;flex:none}html.zn-on .cx-toast small{font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
html.zn-on .cx-toast.cx-mini{padding:5px 14px;align-self:center;max-width:100%}html.zn-on .cx-mini span{flex-direction:row;justify-content:center}
html.zn-on .lg-aviso{top:var(--zn-top)!important;left:var(--zn-c)!important;max-width:var(--zn-w)!important;min-height:42px;padding:4px 12px 4px 8px!important;gap:8px!important;z-index:91!important;box-sizing:border-box}
html.zn-on .lg-aviso>i{font-size:18px!important}html.zn-on .lg-aviso span{flex-direction:column!important;align-items:flex-start;gap:0;white-space:nowrap;overflow:hidden;min-width:0;line-height:1.15}
html.zn-on .lg-aviso b{font-size:12.5px!important;max-width:100%;overflow:hidden;text-overflow:ellipsis}html.zn-on .lg-aviso small{font-size:11px!important;max-width:100%;overflow:hidden;text-overflow:ellipsis;min-width:0}
/* v94: en la barra, el aviso de logro va en dos renglones (antes el detalle quedaba cortado: «Logro: Primera cosecha C…»),
   y mientras hay un aviso el título del juego se desvanece en vez de quedar pisado a medias. */
html.zn-on:not(.zn-bajo) .top .brand{transition:opacity .18s ease}
html.zn-on:not(.zn-bajo) body:has(.lg-aviso.on,.oro-fly.on:not(.off),.oro-lvp,.cx-toasts .cx-toast:not(.out)) .top .brand{opacity:0!important}
@media (prefers-reduced-motion:reduce){html.zn-on:not(.zn-bajo) .top .brand{transition:none}}
html.zn-on .mc-burb.mc-zona{top:var(--zn-top)!important;right:auto!important;left:var(--zn-c)!important;max-width:var(--zn-w)!important;transform:translate(-50%,-6px)!important;border-radius:14px!important;overflow:hidden;box-sizing:border-box;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;padding:6px 14px!important;line-height:1.3!important;z-index:89!important}
html.zn-on .mc-burb.mc-zona.on{transform:translate(-50%,0)!important}
html.zn-on.zn-juego .toast{top:var(--zn-top)!important;bottom:auto!important;left:var(--zn-c)!important;transform:translateX(-50%)!important;max-width:var(--zn-w)!important;width:max-content;min-height:42px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:7px 14px!important;font-size:13.5px!important;line-height:1.25!important;border-radius:14px!important;z-index:92!important;pointer-events:none!important;box-shadow:0 6px 18px rgba(0,0,0,.5)!important}
html.zn-on.zn-bajo .cx-toast,html.zn-on.zn-bajo .lg-aviso,html.zn-on.zn-bajo.zn-juego .toast{opacity:.97}
@media (prefers-reduced-motion:no-preference){html.zn-on .cx-toast{animation:znIn .22s ease-out}}
@keyframes znIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@keyframes cxDrop{from{transform:translateY(-16px);opacity:0}}
.cx-badge{position:absolute;top:-5px;right:-5px;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:9px;background:#ff5d73;color:#fff;font:900 11px/18px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #0b1019;pointer-events:none}
[data-chat-btn]{position:relative}
.cx-me{display:flex;align-items:center;gap:12px;padding:12px 16px 6px}.cx-me .cx-av{width:46px;height:46px;font-size:24px}.cx-me-r{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.cx-me-r b{font-size:15px}
#cx-frase,#cx-snote{width:100%;box-sizing:border-box;height:38px;border-radius:12px;border:1px solid #283345;background:#141e2c;color:#f4f7fe;font:500 14px system-ui,-apple-system,sans-serif;padding:0 12px;outline:none}#cx-frase:focus,#cx-snote:focus{border-color:#7ce9e5}
#cx-snote{height:44px;margin-top:10px}
.cx-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:6px 16px 10px;border-bottom:1px solid #1f2a3b}
.cx-modes button{min-height:36px;border-radius:10px;border:1px solid #283345;background:#111a27;font-size:12.5px!important;font-weight:700!important;padding:0 4px}.cx-modes button.on{border-color:#7ce9e5;background:#173540}
.cx-dot.on{background:#57d49b;box-shadow:0 0 6px #57d49b}.cx-dot.aus{background:#ffd166;box-shadow:0 0 6px #ffd16688}.cx-dot.dnd{background:#ff5d73;box-shadow:0 0 6px #ff5d7388}.cx-dot.play{background:#4fc3f7;box-shadow:0 0 6px #4fc3f7}.cx-dot:not(.on):not(.aus):not(.dnd):not(.play){background:#4a5568;box-shadow:none}
.cx-st{font-style:normal;font-size:12px;margin-left:4px}
.cx-whob{flex:1;min-width:0;display:flex;align-items:center;gap:10px;border:0;background:none;padding:0;text-align:left}
.cx-prof{display:flex;flex-direction:column;align-items:center;gap:6px;padding:20px 16px 8px;text-align:center}.cx-av.big{width:84px;height:84px;font-size:46px;border-width:3px}
.cx-pn{font-size:22px}.cx-pf{margin:0;color:#cbd6e3;font-style:italic}.cx-ps{margin:0;color:#93a1b6;font-size:13px}
.cx-pcard{margin:10px 16px;padding:12px 14px;border-radius:16px;background:#1a2536;display:flex;flex-direction:column;gap:8px}.cx-prow{display:flex;align-items:center;gap:8px}.cx-prow .cx-pnm{flex:1}.cx-prow small{color:#93a1b6}
.cx-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 16px}.cx-stats div{padding:10px 12px;border-radius:14px;background:#141e2c;border:1px solid #283345;display:flex;flex-direction:column}.cx-stats b{font-size:18px}.cx-stats small{color:#93a1b6;font-size:12px}
.cx-pact{display:flex;flex-direction:column;gap:8px;padding:16px}.cx-sec{min-height:48px;border-radius:14px;border:1px solid #334056;background:#1a2536;font-weight:800!important;font-size:15px}
.cx-sheet{margin:0 10px 8px;padding:12px;border-radius:16px;background:#1a2536;border:1px solid #334056;display:flex;flex-direction:column;gap:8px;box-shadow:0 10px 30px #000a}.cx-sheet b{font-size:14px}
.cx-sheet button{min-height:46px;border-radius:12px;border:1px solid #334056;background:#141e2c;font-weight:800!important;font-size:15px}.cx-sheet .cx-ghost{border:0;background:none;color:#93a1b6!important;min-height:36px;font-size:13px!important}
.cx-card{display:flex;flex-direction:column;gap:3px;padding:10px 12px;border-radius:14px;background:#0f1724;border:1px solid #334056;color:#f4f7fe;margin-bottom:4px;min-width:200px;text-align:left}
.cx-inv .cx-inv-st{font-size:13px;font-weight:700;color:#ffd166}.cx-inv .st-aceptada{color:#57d49b}.cx-inv .st-rechazada,.cx-inv .st-cancelada,.cx-inv .st-vencida,.cx-inv .st-vieja{color:#93a1b6}
.cx-inv-b{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px}.cx-inv-b .cx-cplay{margin-top:0;font-size:14px!important;flex:1}.cx-inv-b button{min-height:40px;padding:0 14px;border-radius:12px;font:inherit;font-size:14px;font-weight:700}
.cx-inv-no,.cx-inv-x{border:1px solid #3a4a62;background:#1a2536;color:#f4f7fe}.cx-inv-msg{font-size:13px;color:#cbd6e3;line-height:1.35}
.cx-spin{display:inline-block;width:16px;height:16px;border-radius:50%;border:2px solid #7ce9e555;border-top-color:#7ce9e5;animation:cxspin .8s linear infinite}@keyframes cxspin{to{transform:rotate(360deg)}}
.cx-msg.me .cx-card{background:#0a3a3a;border-color:#1f6b6b}.cx-card b{font-size:15px}.cx-card span{font-size:13px;color:#cbd6e3}.cx-card .cx-cr{color:#ffd166}.cx-card.big{min-width:0}
.cx-cplay{margin-top:6px;min-height:36px;border-radius:10px;border:0;background:#7ce9e5;color:#062a2a!important;font-weight:900!important;font-size:13px!important}
.cx-row:disabled{opacity:.45}
.cx-rw{display:flex;align-items:stretch}.cx-rw .cx-row{flex:1;min-width:0}
.cx-more{flex:none;width:40px;border:0;background:none;color:#93a1b6;font-size:20px!important;border-radius:10px}.cx-more:hover,.cx-more:focus-visible{background:#1a2536;color:#f4f7fe}
.cx-del{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:2px 10px 8px;padding:10px 12px;border-radius:14px;background:#2a1620;border:1px solid #5a2a3a}.cx-del span{flex:1 1 100%;font-size:13px;color:#f4d6de}
.cx-del button{min-height:40px;padding:0 16px;border-radius:12px;font-weight:800!important}.cx-del-si{border:0;background:#ff5d73;color:#2a0610!important}.cx-del-no{border:1px solid #5a2a3a;background:none}
.cx-msg.cx-sending .cx-bub{opacity:.65}.cx-msg.cx-fail .cx-bub{opacity:.8;outline:1px dashed #ff5d73}
.cx-retry{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:6px;margin-top:4px}.cx-retry span{flex:1 1 100%;text-align:right;font-size:12px;color:#ff9aa8}
.cx-retry button{min-height:34px;padding:0 12px;border-radius:10px;border:1px solid #5a2a3a;background:#1a2536;font-size:13px!important;font-weight:700!important}
.cx-shake{animation:cxShake .7s cubic-bezier(.36,.07,.19,.97)}
@keyframes cxShake{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(4px)}30%,50%,70%{transform:translateX(-8px)}40%,60%{transform:translateX(8px)}}
@media (min-width:900px){.cx-msg{max-width:72%}}

/* ───────── v91 · piel A: el chat igual en todos lados (Inicio y juegos), con el color de Vos › Ajustes › Color ───────── */
#cx-root{--cx-f:var(--f-texto,'Atkinson Hyperlegible',system-ui,sans-serif);--cx-t:var(--f-titulo,'Bricolage Grotesque',system-ui,sans-serif);
  --cx-bg:var(--monte,#0E1626);--cx-m:var(--mate,#16233A);--cx-mc:var(--mate-claro,#1F2F4A);--cx-al:var(--alambre,#3B5280);--cx-cal:var(--cal,#F2F4FA);
  --cx-ps:var(--pasto-seco,#A9B6CD);--cx-mz:var(--maiz,#F2C14E);--cx-mzo:var(--maiz-osc,#3A2E0A);--cx-ln:var(--mate-claro,#1F2F4A);font-family:var(--cx-f);color:var(--cx-cal)}
#cx-root button,#cx-root input,#cx-root textarea{font-family:var(--cx-f)}
#cx-root .cx-panel{background:var(--cx-bg);border-left:1px solid var(--cx-ln);color:var(--cx-cal);font-family:var(--cx-f)}
#cx-root .cx-scrim{background:var(--velo,rgba(3,7,16,.6))}
#cx-root .cx-head{border-bottom:0;padding:14px 14px 8px 18px}
#cx-root .cx-head h2{font-family:var(--cx-t);font-weight:800;font-size:24px;letter-spacing:-.01em}
#cx-root .cx-x{width:40px;height:40px;border-radius:50%;border:1px solid var(--cx-ln);background:var(--cx-m);color:var(--cx-cal)}
/* tu fila compacta */
#cx-root .cx-yo{margin:2px 12px 6px;border-radius:var(--r-m,16px);background:var(--cx-m);flex:none}
#cx-root .cx-yo-b{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:8px 12px;border:0;background:none;color:inherit;text-align:left;border-radius:inherit}
#cx-root .cx-yo-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
#cx-root .cx-yo-t b{font-size:15px}
#cx-root .cx-yo-t small{color:var(--cx-ps);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cx-root .cx-yo-d{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;vertical-align:1px;background:#5fd38a}
#cx-root .cx-yo-d.aus{background:var(--cx-mz)}#cx-root .cx-yo-d.dnd{background:var(--ceibo,#E8606A)}
#cx-root .cx-yo-c{color:var(--cx-ps);transition:transform .2s}
#cx-root .cx-yo.on .cx-yo-c{transform:rotate(180deg)}
#cx-root .cx-yo-x{display:none;padding:0 12px 12px}
#cx-root .cx-yo.on .cx-yo-x{display:block}
#cx-root .cx-yo .cx-me{padding:0;border:0;background:none}
#cx-root .cx-yo .cx-me-r{flex:1}
#cx-root #cx-frase{width:100%;box-sizing:border-box;min-height:44px;border-radius:999px;border:1px solid var(--cx-ln);background:var(--cx-bg);color:var(--cx-cal);padding:0 16px;font-size:15px}
#cx-root .cx-yo .cx-modes{padding:8px 0 0;gap:6px}
#cx-root .cx-modes button{border-radius:999px;border:1px solid var(--cx-ln);background:var(--cx-bg);color:var(--cx-ps);min-height:40px}
#cx-root .cx-modes button.on{background:var(--cx-cal);color:var(--cx-bg);border-color:var(--cx-cal)}
/* pestañas como las de Gente */
#cx-root .cx-tabs{gap:6px;padding:6px 12px 8px}
#cx-root .cx-tabs button{border-radius:999px;border:1px solid var(--cx-ln);background:transparent;color:var(--cx-ps);min-height:40px;font-size:14px}
#cx-root .cx-tabs button.on{background:var(--cx-cal);color:var(--cx-bg);border-color:var(--cx-cal)}
#cx-root .cx-n{background:var(--cx-mz);color:var(--cx-mzo)}
/* filas en tarjetas */
#cx-root .cx-list{padding:0 12px 16px}
#cx-root .cx-row{border:0;border-radius:var(--r-m,16px);background:var(--cx-m);margin:0 0 6px;padding:10px 12px;color:inherit}
#cx-root .cx-rw{display:flex;align-items:stretch;gap:6px;margin:0 0 6px}
#cx-root .cx-rw>.cx-row{margin:0;flex:1}
#cx-root .cx-row:active{background:var(--cx-mc)}
#cx-root .cx-mid small{color:var(--cx-ps)}
#cx-root .cx-row.unread .cx-mid small{color:var(--cx-cal)}
#cx-root .cx-more{border-radius:var(--r-m,16px);background:var(--cx-m);border:0;color:var(--cx-ps);min-width:44px}
#cx-root .cx-sec-t{margin:14px 4px 6px;color:var(--cx-ps);font-family:var(--cx-t);font-size:13px}
#cx-root .cx-panel>.cx-ask{margin:4px 12px;width:calc(100% - 24px)}
#cx-root .cx-ask{margin:6px 0;width:100%;border-radius:var(--r-m,16px);border:1px dashed var(--cx-al);color:var(--cx-cal)!important;background:none}
#cx-root .cx-gqw input,#cx-root .cx-gqw input:focus{border-radius:999px;border:1px solid var(--cx-ln);background:var(--cx-m);color:var(--cx-cal)}
#cx-root .cx-gqw{padding:0 12px 6px}
#cx-root .cx-av{border-color:var(--avc,var(--cx-mz))}
/* botones */
#cx-root .cx-primary{border-radius:999px;background:var(--cx-mz);color:var(--cx-mzo)!important}
#cx-root .cx-seg button{border-radius:999px;border-color:var(--cx-ln);background:var(--cx-m);color:var(--cx-ps)}
#cx-root .cx-seg button.on{background:var(--cx-cal);color:var(--cx-bg);border-color:var(--cx-cal)}
/* la charla */
#cx-root .cx-msg .cx-bub{background:var(--cx-mc);color:var(--cx-cal);border-radius:18px 18px 18px 6px}
#cx-root .cx-msg.me .cx-bub{background:var(--cx-mz);color:var(--cx-mzo);border-radius:18px 18px 6px 18px}
#cx-root .cx-bar{border-top:1px solid var(--cx-ln);background:var(--cx-bg)}
#cx-root .cx-bar textarea{border-radius:22px;border:1px solid var(--cx-ln);background:var(--cx-m);color:var(--cx-cal);font-family:var(--cx-f)}
#cx-root .cx-bar textarea:focus{border-color:var(--cx-mz);outline:0}
#cx-root .cx-send{background:var(--cx-mz);color:var(--cx-mzo)!important}
#cx-root .cx-emob{background:var(--cx-m)}
#cx-root .cx-emo{background:var(--cx-bg);border-top:1px solid var(--cx-ln)}
#cx-root .cx-card,#cx-root .cx-inv{border-color:var(--cx-ln)!important;background:var(--cx-m)}
#cx-root .cx-toast{background:var(--mate-t,rgba(22,35,58,.92));border-color:var(--cx-ln)}
#cx-root :focus-visible{outline:3px solid var(--cx-mz);outline-offset:2px}
/* celular parado: pantalla completa · acostado: lo de arriba se desplaza con la lista */
@media (max-width:640px){#cx-root .cx-panel{width:100vw;border-left:0}}
@media (max-height:500px){#cx-root .cx-panel{overflow-y:auto}#cx-root .cx-panel .cx-list{overflow:visible;flex:none}}
/* PC: panel a la derecha, redondeado y separado del borde */
@media (min-width:1024px) and (hover:hover) and (pointer:fine){
  #cx-root .cx-panel{top:12px;right:12px;bottom:12px;width:440px;border:1px solid var(--cx-ln);border-radius:var(--r-l,24px);overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.45)}
  #cx-root .cx-row:hover{background:var(--cx-mc)}
  #cx-root .cx-tabs button:hover:not(.on){border-color:var(--cx-al);color:var(--cx-cal)}}
@media (prefers-reduced-motion:reduce){#cx-root .cx-yo-c{transition:none}}
`;
function injectCss(){if($('#cx-css'))return;const s=document.createElement('style');s.id='cx-css';s.textContent=CSS;document.head.appendChild(s);}

/* ── Arranque ── */
function bindButtons(){document.querySelectorAll('[data-chat-btn]').forEach(b=>{if(!b.dataset.cxOn){b.dataset.cxOn='1';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();S.open?close():open();});}});badges();}
function init(opts={}){
  Object.assign(H,opts);injectCss();ensureDom();loadLocal();
  bindButtons();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){ST.lastInput=Date.now();document.title=baseTitle;poll();}});
  for(const ev of ['pointerdown','keydown'])document.addEventListener(ev,()=>{ST.lastInput=Date.now();},{passive:true,capture:true});
  ST.frase=ls.get('bloques-chat-frase');
  window.addEventListener('storage',e=>{if(e.key==='bloques-acct-v1'||e.key===kKey){loadLocal();render();badges();}});
  // (v67) Lo que leíste en otro dispositivo llega con SYNCRO: se suma acá, así no vuelve a aparecer como no leído.
  window.addEventListener('bloques-sync',()=>{if(!S.me)return;let ch=false;const R=ls.json(kRead(),{})||{};
    for(const [k,t] of Object.entries(R)){const v=Number(t)||0;if(v>(S.read[k]||0)){S.read[k]=v;ch=true;}}
    if(aplicarBorrados(ls.json(kBorr(),{})||{}))ch=true;if(ch){badges();if(S.open){p0().dataset.sig='';render();}}});
  badges();
  setTimeout(()=>{try{socTraer();}catch(_){}},2500);
  if(conLatido())LATIDO.registrar('chat',PARTE);   // v76: arranca el latido (pregunta en 1,2 s)
  else if(acct())setTimeout(poll,1200);
}
/* ── v81 · INVITAR CON UN LINK (pedido del 31/10: «poder mandar invitaciones como links para copiar y compartir por WhatsApp»)
   El juego invita a CHAT.LINK (un lugar «por link») y la planilla guarda la invitación sin destinatario (acción invitar con
   abierta: 1). CHAT.linkCompartir(id, juego) muestra el link para copiar, mandar por WhatsApp o compartir. El que lo abre:
   con cuenta, entra solo a la mesa (es la misma invitación de siempre, la acepta como si tocara «Entrar» en el chat);
   sin cuenta, la crea (o entra) y después lo lleva a la mesa. Vale mientras el que invita espera, como cualquier invitación. */
const LINK_U=Object.freeze({usuario:'Alguien con el link',avatar:'🔗',color:'#25d366',link:true});
const PAG_J={bloquear:'',truco:'truco.html',uno:'uno.html',poblar:'poblar.html',ajedrez:'ajedrez.html',ludo:'ludo.html',pool:'pool.html',invasores:'invasores.html',marcar:'marcar.html',fortinar:'fortinar.html'};
function paginaJ(){const f=(location.pathname.split('/').pop()||'').toLowerCase();for(const k in PAG_J)if(PAG_J[k]&&PAG_J[k]===f)return k;return /^(|index\.html|bloques\.html)$/.test(f)?'bloquear':'';}
function linkDe(id,j){const a=acct(),base=location.href.replace(/[#?].*$/,'').replace(/[^/]*$/,''),pg=PAG_J[j]||(location.protocol==='file:'?'index.html':'');
  return `${base}${pg}#unirse=${id}${a?'&de='+encodeURIComponent(a.usuario):''}`;}
function linkBoton(txt){linkCss();return `<button type="button" class="cx-linkb" data-link-inv><span>🔗</span><b>${esc(txt||'Invitar con un link')}<small>Para mandar por WhatsApp o donde quieras</small></b></button>`;}
function linkCerrar(){const e=document.getElementById('cx-lk');if(e)e.remove();}
function linkCompartir(id,j,det){
  linkCss();linkCerrar();const url=linkDe(id,j),nom=GAMES[j]||'BloqueAR',txt=`¡Vení a jugar ${nom} conmigo${det?' ('+det+')':''}! Entrá con este link: ${url}`;
  const el=document.createElement('div');el.id='cx-lk';el.className='cx-lk';el.setAttribute('role','dialog');el.setAttribute('aria-label','Invitar con un link');
  el.innerHTML=`<div class="cx-lk-c"><h3>🔗 Invitá con un link</h3><p>Mandale este link a quien quieras: entra el primero que lo abra con su cuenta (si no tiene, se la crea en un toque). Vale mientras esperás.</p>
    <input class="cx-lk-u" readonly value="${esc(url)}" aria-label="Link de la invitación">
    <a class="cx-lk-wa" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">WhatsApp</a>
    <div class="cx-lk-r"><button type="button" data-lk="copiar">📋 Copiar link</button>${navigator.share?'<button type="button" data-lk="share">📤 Compartir…</button>':''}</div>
    <button type="button" class="cx-lk-x" data-lk="x">Listo, espero acá</button></div>`;
  document.body.appendChild(el);
  el.addEventListener('click',async e=>{const b=e.target.closest('[data-lk]');if(e.target===el){linkCerrar();return;}if(!b)return;const k=b.dataset.lk;
    if(k==='x')linkCerrar();
    else if(k==='copiar'){let ok=false;try{await navigator.clipboard.writeText(url);ok=true;}catch(_){try{const i=el.querySelector('.cx-lk-u');i.select();ok=document.execCommand('copy');}catch(_){}}b.textContent=ok?'✓ Copiado':'Copialo de arriba';setTimeout(()=>{b.textContent='📋 Copiar link';},2200);}
    else if(k==='share'){try{await navigator.share({title:'Jugá '+nom+' conmigo',text:txt.replace(url,'').trim(),url});}catch(_){}}});
  return url;}
// Para el juego: con quién quedó (la planilla dice quién entró por el link) → {usuario, avatar, color} o null.
function linkQuien(r){return r&&r.quien&&r.quien.usuario?{usuario:String(r.quien.usuario),avatar:r.quien.avatar||'🙂',color:r.quien.color||'#7ce9e5'}:null;}
const LK_K='bloques-unirse';
function linkLlegada(){
  let P=null;const m=/[#&]unirse=([A-Za-z0-9]{6,16})(?:&de=([^&#]*))?/.exec(location.hash);
  if(m){let de='';try{de=decodeURIComponent(m[2]||'').slice(0,20);}catch(_){}P={id:m[1],de,j:paginaJ()||'bloquear',t:Date.now()};
    try{history.replaceState(null,'',location.href.replace(/#.*$/,''));}catch(_){}ls.set(LK_K,JSON.stringify(P));}
  else{P=ls.json(LK_K,null);if(P&&(!P.id||Date.now()-P.t>20*60e3)){ls.set(LK_K,null);P=null;}}
  if(!P)return;
  const ir=()=>{const a=acct();if(!a)return false;ls.set(LK_K,null);linkCerrar();
    try{sessionStorage.setItem(INV_KEY[P.j]||'blq-accept',P.id);}catch(_){}
    if(paginaJ()!==P.j){location.href=(PAG_J[P.j]||'./');}return true;};
  if(ir())return;
  // sin cuenta: lo invitamos a crearla y, apenas la tenga, lo llevamos a la mesa
  const mostrar=()=>{if(acct()||document.getElementById('cx-lk'))return;linkCss();const el=document.createElement('div');el.id='cx-lk';el.className='cx-lk';el.setAttribute('role','dialog');
    el.innerHTML=`<div class="cx-lk-c"><h3>🎮 ${esc(P.de||'Un amigo')} te invitó a jugar ${esc(GAMES[P.j]||'BloqueAR')}</h3><p>Para entrar a la mesa necesitás una cuenta de BloqueAR: es gratis, con un usuario y un PIN. Apenas la tengas, te llevamos a la mesa.</p>
      <a class="cx-lk-wa" href="./#cuenta" data-lk="cuenta">Crear cuenta o entrar</a><button type="button" class="cx-lk-x" data-lk="x">Ahora no</button></div>`;
    document.body.appendChild(el);el.addEventListener('click',e=>{const b=e.target.closest('[data-lk]');if(b&&b.dataset.lk==='x'){ls.set(LK_K,null);linkCerrar();}});};
  if(!/#cuenta/.test(location.hash)){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(mostrar,400));else setTimeout(mostrar,400);}
  const t=setInterval(()=>{if(!ls.json(LK_K,null)){clearInterval(t);return;}if(ir())clearInterval(t);},1500);
}
const LK_CSS=`.cx-linkb{display:flex;align-items:center;gap:10px;width:100%;margin:8px 0;padding:10px 12px;border-radius:14px;border:1px dashed #25d366;background:rgba(37,211,102,.1);color:inherit;font:600 14px/1.25 system-ui,-apple-system,sans-serif;text-align:left;cursor:pointer;min-height:48px}
.cx-linkb>span{font-size:20px}.cx-linkb b{display:flex;flex-direction:column}.cx-linkb small{font-weight:500;opacity:.75;font-size:12px}
.cx-lk{position:fixed;inset:0;z-index:2147482000;background:rgba(5,8,14,.72);display:flex;align-items:center;justify-content:center;padding:16px}
.cx-lk-c{width:min(400px,100%);background:#141e2c;color:#f4f7fe;border:1px solid #283345;border-radius:20px;padding:18px 16px;display:flex;flex-direction:column;gap:10px;font:500 14.5px/1.4 system-ui,-apple-system,sans-serif;box-shadow:0 20px 60px #0009}
.cx-lk-c h3{margin:0;font-size:19px}.cx-lk-c p{margin:0;color:#c6d1e0;font-size:13.5px}
.cx-lk-u{width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #3b5170;background:#0c131e;color:#7ce9e5;font:600 13px ui-monospace,monospace}
.cx-lk-wa{display:flex;align-items:center;justify-content:center;min-height:50px;border-radius:14px;background:#25d366;color:#05210f;font-weight:800;font-size:16px;text-decoration:none}
.cx-lk-r{display:flex;gap:8px}.cx-lk-r button{flex:1;min-height:46px;border-radius:12px;border:1px solid #3b5170;background:#1f3047;color:#f4f7fe;font-weight:700;font-size:14px}
.cx-lk-x{min-height:44px;border-radius:12px;border:0;background:none;color:#9fb0c6;font-weight:700;font-size:14px}
.cx-lk button.cx-lk-wa{border:0;width:100%;cursor:pointer;font-family:inherit}.cx-lk-esp{display:flex;align-items:center;gap:8px;color:#7ce9e5!important;font-weight:700}
.cx-citab small{display:block;font-weight:500;opacity:.7;font-size:12px;margin-top:1px}
/* v84: «Invitar con un link» y «Armar un grupo» más bajos y en un renglón cada uno (antes, dos renglones grandes) */
.cx-citab,.cx-gnew{min-height:40px;margin:6px 16px 2px;padding:4px 10px}.cx-citab small{display:none}.cx-citas small{display:block;margin:2px 0 6px;font-size:12.5px}`;
function linkCss(){if(document.getElementById('cx-lk-css'))return;const s=document.createElement('style');s.id='cx-lk-css';s.textContent=LK_CSS;(document.head||document.documentElement).appendChild(s);}
try{linkLlegada();}catch(_){}
/* ── v82 · LINK DESDE EL CHAT («cita»; pedido: «invitar por link directo desde el chat, sin abrir un juego»)
   En 💬 › «🔗 Invitar con un link» elegís el juego y sale el link (WhatsApp, copiar, compartir); no hace falta esperar en la
   mesa. El primero que lo abre con su cuenta queda anotado (citaUnirse) y espera en ese juego; al que invitó le llega
   «🔗 X entró por tu link» con «Ir a la mesa», que abre el juego y lo invita como siempre (#invitar=X). El que entró
   acepta solo esa invitación (S.espero, como «Me prendo»). La cita vale 6 horas y la usa una sola persona. */
const CITA_J=[['bloquear','🧱'],['truco','🃏'],['uno','🎴'],['poblar','🏘️'],['ludo','🎲'],['pool','🎱'],['ajedrez','♟️'],['invasores','👾'],['marcar','🎯']];
function citaSheet(){return `<div class="cx-sheet cx-citas"><b>¿A qué juego invitás con el link?</b><small class="cx-dim">Lo mandás por WhatsApp y seguís en lo tuyo: cuando alguien entre, te avisamos para ir a la mesa.</small>${CITA_J.map(([g,e])=>`<button type="button" data-a="citaJ" data-g="${g}">${e} ${esc(GAMES[g])}</button>`).join('')}<button type="button" class="cx-ghost" data-a="citaX">Cancelar</button></div>`;}
function citaUrl(id,j){const a=acct(),base=location.href.replace(/[#?].*$/,'').replace(/[^/]*$/,''),pg=PAG_J[j]||(location.protocol==='file:'?'index.html':'');
  return `${base}${pg}#cita=${id}${a?'&de='+encodeURIComponent(a.usuario):''}`;}
async function citaArmar(j){
  if(!acct()||!GAMES[j])return;S.citaPick=false;S.err='';render();
  let r=null;try{r=await call(auth({accion:'citaCrear',j}));}
  catch(e){S.err=/desconocida/i.test(String(e.message||e))?'Invitar con un link todavía no está disponible: falta una actualización del juego.':String(e.message||e);if(S.open){p0().dataset.sig='';render();}return;}
  const url=citaUrl(r.id,j),nom=GAMES[j],txt=`¡Vení a jugar ${nom} conmigo! Entrá con este link: ${url}`;
  linkCss();linkCerrar();const el=document.createElement('div');el.id='cx-lk';el.className='cx-lk';el.setAttribute('role','dialog');el.setAttribute('aria-label','Invitar con un link');
  el.innerHTML=`<div class="cx-lk-c"><h3>🔗 Link para jugar ${esc(nom)}</h3><p>Mandalo a quien quieras. No hace falta que esperes: cuando alguien entre, te llega un aviso para ir a la mesa. Lo usa una sola persona y vale 6 horas.</p>
    <input class="cx-lk-u" readonly value="${esc(url)}" aria-label="Link de la invitación">
    <a class="cx-lk-wa" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">WhatsApp</a>
    <div class="cx-lk-r"><button type="button" data-lk="copiar">📋 Copiar link</button>${navigator.share?'<button type="button" data-lk="share">📤 Compartir…</button>':''}</div>
    <button type="button" class="cx-lk-x" data-lk="x">Listo</button></div>`;
  document.body.appendChild(el);
  el.addEventListener('click',async e=>{const b=e.target.closest('[data-lk]');if(e.target===el){linkCerrar();return;}if(!b)return;const k=b.dataset.lk;
    if(k==='x')linkCerrar();
    else if(k==='copiar'){let ok=false;try{await navigator.clipboard.writeText(url);ok=true;}catch(_){try{const i=el.querySelector('.cx-lk-u');i.select();ok=document.execCommand('copy');}catch(_){}}b.textContent=ok?'✓ Copiado':'Copialo de arriba';setTimeout(()=>{b.textContent='📋 Copiar link';},2200);}
    else if(k==='share'){try{await navigator.share({title:'Jugá '+nom+' conmigo',text:txt.replace(url,'').trim(),url});}catch(_){}}});
  return url;}
// Ir a la mesa e invitar al que entró por el link (en este juego, si ya estás; si no, abriéndolo).
function citaIr(j,u){if(!u||!GAMES[j])return;linkCerrar();
  try{if(H.invite&&H.game&&H.game()===j){H.invite(j,u);return;}}catch(_){}
  location.href=(INV_URL[j]||'./')+'#invitar='+encodeURIComponent(u);}
function citaCardHtml(c,m){
  const mine=lc(m.de)===lc(S.me),viejo=Date.now()-m.t>30*60e3;
  if(mine)return `<b>🔗 Entraste por el link de ${esc(m.para)}</b><span>${esc(c.d||GAMES[c.j]||'')}</span><span class="cx-inv-st st-esperando">${viejo?'Ya pasó un rato: si no te llegó la invitación, escribile.':'Esperando que te invite a la mesa…'}</span>`;
  return `<b>${esc(c.t||'🔗 Entró por tu link')}</b><span>${esc(c.d||GAMES[c.j]||'')}</span>${viejo?'<span class="cx-inv-st st-vieja">Ya pasó un rato: puede que ya no esté esperando.</span>':''}<span class="cx-inv-b"><button type="button" class="cx-cplay" data-a="citair" data-j="${esc(c.j)}" data-u="${esc(m.de)}">▶ Ir a la mesa</button></span>`;}
// Al que invitó: apenas llega «entró por tu link», un aviso para ir a la mesa (en partida, chiquito; si no, un cartelito).
const CITA_VK='bloques-citas-vistas';
function citaRevisar(fresh){
  const V=ls.json(CITA_VK,[]),vistos=new Set(Array.isArray(V)?V:[]);let ch=false;
  for(const m of fresh){const o=S.plain[m.id],c=o&&o.card;if(!c||!c.cita||lc(m.para)!==lc(S.me)||lc(m.de)===lc(S.me)||vistos.has(c.cita)||Date.now()-m.t>20*60e3)continue;
    vistos.add(c.cita);ch=true;const u=m.de,j=c.j;
    let ocupado=false;try{ocupado=!!H.busy();}catch(_){}
    if(ocupado||document.getElementById('cx-lk')){try{mini(`🔗 ${u} entró por tu link`,`${GAMES[j]||''} · tocá para ir a la mesa`,()=>citaIr(j,u),'cx-cita');}catch(_){}continue;}
    linkCss();const el=document.createElement('div');el.id='cx-lk';el.className='cx-lk';el.setAttribute('role','dialog');el.setAttribute('aria-label','Entró por tu link');
    el.innerHTML=`<div class="cx-lk-c"><h3>🔗 ${esc(u)} entró por tu link</h3><p>Te espera para jugar <b>${esc(GAMES[j]||'')}</b>. Vamos a la mesa y lo invitamos.</p>
      <button type="button" class="cx-lk-wa" data-lk="ir">▶ Ir a la mesa</button><button type="button" class="cx-lk-x" data-lk="x">Después (queda en el chat)</button></div>`;
    document.body.appendChild(el);
    el.addEventListener('click',e=>{const b=e.target.closest('[data-lk]');if(e.target===el||(b&&b.dataset.lk==='x')){linkCerrar();return;}if(b&&b.dataset.lk==='ir'){close();citaIr(j,u);}});}
  if(ch)ls.set(CITA_VK,JSON.stringify([...vistos].slice(-60)));
}
// El que abre el link: queda anotado y espera en ese juego la invitación de quien lo invitó.
const CITA_K='bloques-cita';
function citaEspera(de,j){
  linkCss();linkCerrar();const el=document.createElement('div');el.id='cx-lk';el.className='cx-lk';el.setAttribute('role','dialog');el.setAttribute('aria-label','Esperando la invitación');
  el.innerHTML=`<div class="cx-lk-c"><h3>🔗 Entraste por el link de ${esc(de)}</h3><p>Ya le avisamos. Apenas arme la mesa de <b>${esc(GAMES[j]||'')}</b>, te llega la invitación y entrás solo.</p>
    <p class="cx-lk-esp"><i class="cx-spin"></i> Esperando a ${esc(de)}…</p>
    <button type="button" class="cx-lk-wa" data-lk="x">Esperar jugando acá</button><button type="button" class="cx-lk-x" data-lk="no">Cancelar</button></div>`;
  document.body.appendChild(el);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-lk]');if(!b)return;if(b.dataset.lk==='no'){S.espero=null;try{sessionStorage.removeItem('bloques-chat-espero');}catch(_){}}linkCerrar();});}
function citaError(msg){linkCss();linkCerrar();const el=document.createElement('div');el.id='cx-lk';el.className='cx-lk';el.setAttribute('role','dialog');
  el.innerHTML=`<div class="cx-lk-c"><h3>🔗 No se pudo entrar con el link</h3><p>${esc(msg)}</p><button type="button" class="cx-lk-x" data-lk="x">Entendido</button></div>`;
  document.body.appendChild(el);el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-lk]'))linkCerrar();});}
function citaLlegada(){
  let P=null;const m=/[#&]cita=([A-Za-z0-9]{6,16})(?:&de=([^&#]*))?/.exec(location.hash);
  if(m){let de='';try{de=decodeURIComponent(m[2]||'').slice(0,20);}catch(_){}P={id:m[1],de,j:paginaJ()||'bloquear',t:Date.now()};
    try{history.replaceState(null,'',location.href.replace(/#.*$/,''));}catch(_){}ls.set(CITA_K,JSON.stringify(P));}
  else{P=ls.json(CITA_K,null);if(P&&(!P.id||Date.now()-P.t>30*60e3)){ls.set(CITA_K,null);P=null;}}
  if(!P)return;
  let yendo=false;
  const unirse=async()=>{const a=acct();if(!a||yendo)return !!a;yendo=true;ls.set(CITA_K,null);linkCerrar();
    try{const r=await call(auth({accion:'citaUnirse',id:P.id}));
      S.espero={host:r.de,j:r.j,mesa:'',t:Date.now(),mid:'cita:'+P.id,cita:1};try{sessionStorage.setItem('bloques-chat-espero',JSON.stringify(S.espero));}catch(_){}
      if(paginaJ()!==r.j&&PAG_J[r.j]!=null){location.href=PAG_J[r.j]||'./';return true;}
      citaEspera(r.de,r.j);try{poll();}catch(_){}}
    catch(e){citaError(/desconocida/i.test(String(e.message||e))?'El juego de quien te invitó todavía no tiene esta función. Pedile que te invite desde la mesa.':String(e.message||e));}
    return true;};
  const go=()=>{if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(unirse,500));else setTimeout(unirse,500);};
  if(acct()){go();return;}
  const mostrar=()=>{if(acct()||document.getElementById('cx-lk'))return;linkCss();const el=document.createElement('div');el.id='cx-lk';el.className='cx-lk';el.setAttribute('role','dialog');
    el.innerHTML=`<div class="cx-lk-c"><h3>🎮 ${esc(P.de||'Un amigo')} te invitó a jugar ${esc(GAMES[P.j]||'BloqueAR')}</h3><p>Para entrar a la mesa necesitás una cuenta de BloqueAR: es gratis, con un usuario y un PIN. Apenas la tengas, le avisamos que llegaste.</p>
      <a class="cx-lk-wa" href="./#cuenta" data-lk="cuenta">Crear cuenta o entrar</a><button type="button" class="cx-lk-x" data-lk="x">Ahora no</button></div>`;
    document.body.appendChild(el);el.addEventListener('click',e=>{const b=e.target.closest('[data-lk]');if(b&&b.dataset.lk==='x'){ls.set(CITA_K,null);linkCerrar();}});};
  if(!/#cuenta/.test(location.hash)){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(mostrar,400));else setTimeout(mostrar,400);}
  const t=setInterval(()=>{const q=ls.json(CITA_K,null);if(!q){clearInterval(t);return;}if(acct()){clearInterval(t);
    if(paginaJ()!==q.j){location.href=PAG_J[q.j]||'./';return;}P=q;unirse();}},1500);
}
try{citaLlegada();}catch(_){}
// v89 (panel Gente de la interfaz nueva): las charlas con mensajes, la más nueva primero, con su vista previa ya descifrada.
const charlas=()=>convList().filter(x=>x.m).map(({u,g,m})=>({nombre:g?'g:'+g.id:u.usuario,grupo:g?g.n:'',avatar:g?'👥':u.avatar,color:g?'#8b7cff':u.color,enLinea:!!(u&&u.enLinea),
  t:m.t,txt:preview(m),mio:lc(m.de)===lc(S.me),sinLeer:unreadFrom(g?'g:'+g.id:u.usuario)}));
const conectados=()=>{const me=lc(S.me),on=S.users.filter(u=>u.enLinea&&lc(u.usuario)!==me&&nombreOk(u.usuario)),A=new Set(S.am.a.map(lc));return {amigos:on.filter(u=>A.has(lc(u.usuario))),global:on};};
/* ───────── v107 · Gente y cuidado: bloquear, silenciar y modo cuidado (sin «reportes») ─────────
   · SILENCIAR: es de este aparato; dejás de ver sus mensajes, invitaciones y firmas. La otra persona no se entera.
   · BLOQUEAR: lo guarda la planilla (37) y vale en todos tus aparatos: ninguno de los dos puede escribirle, invitar,
     pedir amistad, visitar ni firmar al otro. Con una planilla anterior, SOC.ok queda en false y sólo se ofrece silenciar.
   · MODO CUIDADO: lo prende un adulto con un PIN de 4 números. La cuenta sólo trata con sus amigos y sumar un amigo pide el PIN.
   Otros módulos preguntan con window.BLQ_SOCIAL.oculto(nombre). Aviso de cambios: evento «bloques-social». */
const SOC={b:new Set(),s:new Set(),nb:[],ns:[],c:0,o:0,ok:null,at:0};
const kSoc=()=>'bloques-social-'+lc(S.me),kSil=()=>'bloques-silenciados-'+lc(S.me);
const oc=n=>{const k=lc(n);return !!k&&(SOC.b.has(k)||SOC.s.has(k));};
function socLocal(){SOC.b=new Set();SOC.s=new Set();SOC.nb=[];SOC.ns=[];SOC.c=0;SOC.o=0;SOC.at=0;if(!S.me)return;
  const o=ls.json(kSoc(),null)||{};SOC.nb=Array.isArray(o.b)?o.b.filter(nombreOk):[];SOC.b=new Set(SOC.nb.map(lc));SOC.c=o.c?1:0;SOC.o=o.o?1:0;if(o.ok===false)SOC.ok=false;
  const L=ls.json(kSil(),[]);SOC.ns=Array.isArray(L)?L.filter(nombreOk):[];SOC.s=new Set(SOC.ns.map(lc));}
function socAviso(){try{window.dispatchEvent(new CustomEvent('bloques-social',{detail:socEstado()}));}catch(_){}badges();if(S.open){p0().dataset.sig='';render();}}
function socEstado(){return {bloqueados:SOC.nb.slice(),silenciados:SOC.ns.slice(),cuidado:!!SOC.c,oculto:!!SOC.o,disponible:SOC.ok!==false};}
function socAplicar(j){if(!j)return;const antes=JSON.stringify([SOC.nb,SOC.c,SOC.o,SOC.ok]);SOC.ok=true;SOC.nb=(j.bloqueados||[]).filter(nombreOk);SOC.b=new Set(SOC.nb.map(lc));SOC.c=j.cuidado?1:0;SOC.o=j.oculto?1:0;
  ls.set(kSoc(),JSON.stringify({b:SOC.nb,c:SOC.c,o:SOC.o}));if(antes!==JSON.stringify([SOC.nb,SOC.c,SOC.o,SOC.ok]))socAviso();}
async function socTraer(forzar){if(!acct()||S.unsupported)return;if(!forzar&&Date.now()-SOC.at<600000)return;SOC.at=Date.now();
  try{const j=await call(auth({accion:'social'}));socAplicar(j.social);}catch(e){if(/desconocida/i.test(String(e&&e.message))){const ch=SOC.ok!==false;SOC.ok=false;if(ch)socAviso();}else SOC.at=0;}}
async function socBloquear(n,si){const j=await call(auth({accion:si?'bloquear':'desbloquear',a:n}));if(j.amigos)guardarAmigos(j.amigos);socAplicar(j.social);socAviso();return j;}
function socSilenciar(n,si){const k=lc(n);SOC.ns=SOC.ns.filter(x=>lc(x)!==k);if(si)SOC.ns.push(n);SOC.s=new Set(SOC.ns.map(lc));ls.set(kSil(),JSON.stringify(SOC.ns));socAviso();}
async function socPoner(o){const j=await call(auth({accion:'socialPoner',...o}));socAplicar(j.social);socAviso();return j;}
function socPerfilBtn(n){const u=esc(n),k=lc(n),bl=SOC.b.has(k);
  let h=bl?'':SOC.s.has(k)?`<button type="button" class="cx-sec" data-a="socSilNo" data-u="${u}" data-sin-ico>🔊 Dejar de silenciar</button>`:`<button type="button" class="cx-sec" data-a="socSil" data-u="${u}" data-sin-ico>🔇 Silenciar</button>`;
  if(SOC.ok!==false)h+=bl?`<p class="cx-dim">🚫 Lo tenés bloqueado: no se pueden escribir, invitar ni visitar.</p><button type="button" class="cx-sec" data-a="socDesbloq" data-u="${u}" data-sin-ico>Desbloquear</button>`
    :S.bloqConf===k?`<button type="button" class="cx-sec cx-gx" data-a="socBloq" data-u="${u}" data-sin-ico>¿Seguro? No van a poder escribirse, invitarse ni visitarse. Tocá de nuevo para bloquear</button>`:`<button type="button" class="cx-sec" data-a="socBloq" data-u="${u}" data-sin-ico>🚫 Bloquear</button>`;
  return h+(bl?'':'<p class="cx-dim cx-soc-n">Silenciar: dejás de ver lo que escribe (no se entera). Bloquear: además no puede escribirte, invitarte ni entrar a tu estancia.</p>');}
function renderGente(p){const F=S.cuiForm,fila=(n,a,t)=>`<div class="cx-rw cx-soc-f"><span class="cx-row cx-gm">${avatar(userOf(n)||{avatar:'🙂',color:'#93a1b6',usuario:n})}<span class="cx-rt"><b>${esc(n)}</b></span></span><button type="button" class="cx-ghost" data-a="${a}" data-u="${esc(n)}" data-sin-ico>${t}</button></div>`;
  let cui='';
  if(SOC.ok===false)cui='<p class="cx-dim cx-pad">Bloquear y el modo cuidado van a estar disponibles cuando se actualice el juego. Mientras tanto podés silenciar.</p>';
  else{
    cui=`<p class="cx-sec-t">Tu estancia</p><label class="cx-soc-sw"><input type="checkbox" data-a="socOculto" ${SOC.o?'checked':''}><span>Que mi estancia <b>no</b> aparezca en «Conocer estancias»</span></label>
      <p class="cx-sec-t">Modo cuidado ${SOC.c?'· 🛡️ prendido':''}</p><p class="cx-dim cx-pad">Pensado para la cuenta de un chico. Con el modo cuidado, esta cuenta <b>sólo chatea, juega por invitación y recibe visitas de sus amigos</b>, y para sumar un amigo hace falta un PIN que pone un adulto. No se pide ningún dato personal.</p>`;
    if(F)cui+=`<div class="cx-soc-pin">${F==='on'?'<label>Elegí un PIN de 4 números (que el chico no sepa; no uses el de la cuenta)<input id="cx-cui1" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label><label>Repetilo<input id="cx-cui2" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label>':'<label>PIN del modo cuidado<input id="cx-cui1" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label>'}
      <div class="cx-soc-bt"><button type="button" class="cx-primary" data-a="socCuiOk" data-sin-ico>${F==='on'?'Prender modo cuidado':'Apagar modo cuidado'}</button><button type="button" class="cx-sec" data-a="socCuiX" data-sin-ico>Cancelar</button></div></div>`;
    else cui+=SOC.c?`<button type="button" class="cx-ask" data-a="socCuiOff" data-sin-ico>Apagar el modo cuidado (pide el PIN)</button><p class="cx-dim cx-pad">Si te olvidaste el PIN, pedile al administrador del juego que lo saque.</p>`:`<button type="button" class="cx-ask" data-a="socCuiOn" data-sin-ico>🛡️ Prender el modo cuidado</button>`;
  }
  p.innerHTML=`<div class="cx-head cx-chead"><button type="button" class="cx-back" data-a="volver" aria-label="Volver">‹</button><span class="cx-who"><b>Gente y cuidado</b></span><button type="button" class="cx-x" data-a="cerrar" aria-label="Cerrar">✕</button></div>
    <div class="cx-list cx-soc">${S.err?`<p class="cx-err cx-pad">${esc(S.err)}</p>`:''}
    ${SOC.ok===false?'':`<p class="cx-sec-t">Bloqueados · ${SOC.nb.length}</p>${SOC.nb.map(n=>fila(n,'socDesbloq','Desbloquear')).join('')||'<p class="cx-dim cx-pad">No bloqueaste a nadie. Para bloquear a alguien, abrí su perfil (tocá su cara en el chat).</p>'}`}
    <p class="cx-sec-t">Silenciados en este aparato · ${SOC.ns.length}</p>${SOC.ns.map(n=>fila(n,'socSilNo','Dejar de silenciar')).join('')||'<p class="cx-dim cx-pad">No silenciaste a nadie.</p>'}
    ${cui}<p class="cx-dim cx-pad cx-soc-n">Acá nadie «reporta» a nadie: cada uno decide con quién se cruza.</p></div>`;}
function renderPin107(p){const q=S.pinPara,quien=q.p.para||q.p.de||'';
  p.innerHTML=`<div class="cx-head cx-chead"><button type="button" class="cx-back" data-a="pin107x" aria-label="Volver">‹</button><span class="cx-who"><b>Modo cuidado</b></span><button type="button" class="cx-x" data-a="cerrar" aria-label="Cerrar">✕</button></div>
    <div class="cx-list cx-soc"><p class="cx-pad">🛡️ Para sumar a <b>${esc(quien)}</b> como amigo, un adulto tiene que poner el PIN del modo cuidado.</p>${S.err?`<p class="cx-err cx-pad">${esc(S.err)}</p>`:''}
    <div class="cx-soc-pin"><label>PIN del modo cuidado<input id="cx-pin107" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label>
    <div class="cx-soc-bt"><button type="button" class="cx-primary" data-a="pin107ok" data-sin-ico>Sumar amigo</button><button type="button" class="cx-sec" data-a="pin107x" data-sin-ico>Cancelar</button></div></div></div>`;}
async function socClick(a,b){const u=b.dataset.u,err=e=>{S.err=/desconocida/i.test(String(e&&e.message))?'Todavía no está disponible: falta una actualización del juego.':String(e&&e.message||e);p0().dataset.sig='';render();};
  try{
    if(a==='gente'){S.view='gente';S.err='';S.cuiForm=null;p0().dataset.sig='';render();socTraer(true);}
    else if(a==='socSil'||a==='socSilNo'){socSilenciar(u,a==='socSil');}
    else if(a==='socBloq'){if(S.bloqConf!==lc(u)){S.bloqConf=lc(u);render();setTimeout(()=>{if(S.bloqConf===lc(u)){S.bloqConf=null;if(S.open)render();}},6000);return;}S.bloqConf=null;b.disabled=true;await socBloquear(u,true);if(S.view==='conv'&&lc(S.con)===lc(u)){S.view='list';S.con=null;}p0().dataset.sig='';render();}
    else if(a==='socDesbloq'){b.disabled=true;await socBloquear(u,false);}
    else if(a==='socOculto'){await socPoner({oculto:b.checked?1:0});}
    else if(a==='socCuiOn'||a==='socCuiOff'){S.cuiForm=a==='socCuiOn'?'on':'off';S.err='';render();setTimeout(()=>$('#cx-cui1')?.focus(),60);}
    else if(a==='socCuiX'){S.cuiForm=null;S.err='';render();}
    else if(a==='socCuiOk'){const p1=String(($('#cx-cui1')||{}).value||'').trim(),p2=String(($('#cx-cui2')||{}).value||'').trim();
      if(!/^\d{4}$/.test(p1)){S.err='El PIN son 4 números.';render();return;}
      if(S.cuiForm==='on'&&p1!==p2){S.err='Los dos PIN no son iguales.';render();return;}
      b.disabled=true;await socPoner(S.cuiForm==='on'?{cuidado:1,pin:p1}:{cuidado:0,pin:p1});S.cuiForm=null;S.err='';render();}
    else if(a==='pin107x'){const q=S.pinPara;S.pinPara=null;S.err='';S.view=q&&q.de&&q.de!=='pin107'?q.de:'list';p0().dataset.sig='';render();}
    else if(a==='pin107ok'){const q=S.pinPara,pin=String(($('#cx-pin107')||{}).value||'').trim();if(!q)return;if(!/^\d{4}$/.test(pin)){S.err='El PIN son 4 números.';render();return;}
      b.disabled=true;let j=null;try{j=await call(auth({accion:q.accion,...q.p,pin}));}catch(e){S.err=String(e.message||e);render();return;}
      if(j&&j.amigos)guardarAmigos(j.amigos);S.pinPara=null;S.err='';S.view=q.de&&q.de!=='pin107'?q.de:'list';p0().dataset.sig='';render();poll();}
  }catch(e){err(e);}}
document.addEventListener('change',e=>{const b=e.target&&e.target.closest&&e.target.closest('#cx-root [data-a="socOculto"]');if(b)socClick('socOculto',b);});
(function(){const st=document.createElement('style');st.id='cx-soc-css';st.textContent=`#cx-root .cx-gente-b{display:block;width:calc(100% - 8px);margin:10px 4px 2px;text-align:left}#cx-root .cx-gente-b small{display:block;opacity:.75;font-weight:500}
#cx-root .cx-soc .cx-soc-f{align-items:center;gap:8px;margin-bottom:6px}#cx-root .cx-soc .cx-soc-f .cx-ghost{min-height:44px;padding:0 12px;white-space:nowrap}
#cx-root .cx-soc-sw{display:flex;align-items:center;gap:12px;min-height:48px;padding:8px 12px;margin:0 4px 6px;border-radius:14px;background:rgba(255,255,255,.06);cursor:pointer;font-size:14.5px;line-height:1.3}
#cx-root .cx-soc-sw input{width:22px;height:22px;flex:none;accent-color:#7ce9e5}
#cx-root .cx-soc-pin{display:flex;flex-direction:column;gap:10px;padding:10px 12px 14px}#cx-root .cx-soc-pin label{display:flex;flex-direction:column;gap:6px;font-size:14px}
#cx-root .cx-soc-pin input{min-height:48px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);color:inherit;font-size:22px;letter-spacing:.4em;text-align:center;font-family:inherit}
#cx-root .cx-soc-bt{display:flex;flex-direction:column;gap:8px}#cx-root .cx-soc-n{font-size:12.5px}#cx-root .cx-soc .cx-ask{display:block;width:calc(100% - 8px);margin:8px 4px;min-height:48px}#cx-root .cx-gente-b{min-height:48px}`;(document.head||document.documentElement).appendChild(st);})();
window.BLQ_SOCIAL={oculto:oc,bloqueado:n=>SOC.b.has(lc(n)),silenciado:n=>SOC.s.has(lc(n)),bloquear:socBloquear,silenciar:socSilenciar,poner:socPoner,traer:socTraer,estado:socEstado,
  abrir:()=>{open();S.view='gente';S.err='';S.cuiForm=null;p0().dataset.sig='';render();socTraer(true);}};
window.CHAT={conv:n=>{open();S.delFor=null;S.con=n;S.view='conv';S.pickFor=null;S.invFor=null;S.err='';try{p0().dataset.sig='';}catch(_){}render();poll();},grupos:()=>S.grupos.filter(g=>!g.arch).concat(S.grupos.filter(g=>g.arch)),amigos:()=>S.am.a.slice(),solicitudes:()=>({in:S.am.in.slice(),out:S.am.out.slice()}),esAmigo:n=>amEstado(n)==='amigo',
  usuarios:()=>S.users.slice(),conectados,charlas,pedirAmistad,responderAmistad,quitarAmigo,cancelarAmistad,cargarUsuarios:()=>loadUsers().then(()=>S.users.slice()),
  grupoJuego,grupoJuegoListo,grupoPartida,llamar,api:p=>call(auth(p)),share,ensureKey:(pin)=>ensureKey(pin).then(()=>{decryptAll().then(()=>{render();badges();});poll();return true;}).catch(()=>false),init,open,close,get unread(){return unreadTotal();},verAmigos,ocupado:()=>{try{return !!H.busy();}catch(_){return false;}},get state(){return S;},poll,bindButtons,LINK:LINK_U,linkBoton,linkCompartir,linkQuien,linkCerrar,linkDe,
  invitarJuego:(g,u)=>{if(!H.invite)return false;H.invite(g,u);return true;},
  // v108 · regalos de la estancia: viajan como una tarjeta (card.rg) dentro de un mensaje común
  regalos:()=>S.msgs.filter(m=>!m.tmp&&!esG(m)&&lc(m.para)===lc(S.me)&&lc(m.de)!==lc(S.me)&&!oc(m.de)&&S.plain[m.id]&&S.plain[m.id].card&&S.plain[m.id].card.rg).map(m=>({id:m.id,de:m.de,t:m.t,rg:S.plain[m.id].card.rg})),
  regalar:async(para,card,x)=>{const pl=JSON.stringify({x:String(x||'').slice(0,200),card}),j=await call(auth({accion:'enviar',para,tipo:'msg',p:pl}));const m={id:j.id,de:S.me,para,tipo:'msg',cont:'',p:pl,ref:'',t:j.t};S.msgs.push(m);S.plain[m.id]={x,card};saveMsgs();return j;}};   // v85: la mesa de la estancia invita sola a los que están sentados
})();


}catch(e){setTimeout(function(){throw e;});}
/* ── 11_mesa.js ── */
try{

/* ───────── Chat de la mesa (v66) ─────────
   El mismo chat chico para todos los juegos en línea (TrucAR de a 2 y por equipos, PoblAR, AjedrezAR y el duelo de
   BloqueAR; UnoAR tiene el suyo de antes). No usa la planilla: cada juego lo manda por la conexión que ya tiene
   (en estrella: el que armó la mesa se lo pasa a los demás). En AjedrezAR distendido, el juego lo guarda en la partida.

   API (window.MESA_CHAT):
   · montar(op)  op = {
       juego: 'truco',                    // para el lugar del botón y los textos
       activo: () => bool,                // ¿hay mesa en línea? (se mira cada segundo y muestra/oculta el botón)
       enviar: m => void,                 // manda {t:'mchat', txt, eq} por la red del juego
       equipos: () => bool,               // opcional: muestra «A todos / A mi equipo»
       chip: (de, txt) => void,           // opcional: globo al lado del jugador en el juego
       sonido: () => void,                // opcional: sonido al llegar un mensaje
       nota: 'Sólo lo ve la gente…'       // opcional: texto cuando no hay mensajes
     }
   · recibir({de, txt, eq})               lo que llegó de otro (o lo que repartió el que armó la mesa)
   · sistema(txt)                         un renglón gris («Ana se cortó»)
   · cargar([{de, txt, yo}])              reemplaza todo (partidas distendidas)
   · vaciar()                             mesa nueva
   · abrir() / cerrar() / abierto()
   · limpiar(txt)                         el texto tal como se manda (sin saltos, 120 letras)
   · espera(el, op)   (v67) el mismo chat, abierto y metido en la pantalla de espera de la mesa (mientras se suma la gente):
       el = el contenedor (un <div> de la pantalla de espera) o null para sacarlo. op (opcional) = {titulo, nota}.
       Mientras está puesto, los mensajes no suman al numerito ni salen como globo. Hay que tener montar() hecho
       (el envío usa op.enviar de montar). Ejemplo: MESA_CHAT.espera(document.getElementById('ms-chat'));
   · Grupos de juego (v67): si en el chat 💬 tocaste «Jugar» en un grupo, al abrir la pantalla de espera con el botón
     «Avisar a un grupo» (#ms-ll, #qm-ll o cualquier [data-mc-llamar]) se avisa solo a ese grupo, sin preguntar.
     Los juegos que quieran abrir su mesa en línea directo pueden mirar el «#grupo=<id>» de la dirección.
   · movible(el, juego, op)   (v72) hace arrastrable un panel de chat fijo (el de acá o el propio de UnoAR/LudAR) desde su
       <header>: con umbral (un toque sigue siendo un toque), se pega al borde izquierdo o derecho, nunca queda fuera de la
       pantalla y se recuerda por juego y por orientación (localStorage «mesa-chat-pos:<juego>:v|h»). Agrega «⟲» para
       volver a su lugar. Los globitos de mensajes nuevos salen del lado donde lo dejaste.
   · (v74) El panel queda chico (alto fijo, scroll adentro), tiene ▁ para minimizarlo a una barrita arrastrable y se mueve
     libre por toda la pantalla. movible(el, juego, {abrir, cerrar, btn, visible, ancla}) — abrir: cómo reabrirlo desde
     la barrita (si no, se muestra el mismo panel); btn: el botón del chat del juego (la barrita se ve mientras él se vea).
   · nuevo(juego, de, txt)  (v74) los chats propios (UnoAR, LudAR, InvasorAR) avisan cada mensaje que llega: si está
     minimizado, suma en la barrita y sale un globito arriba de ella (tocarlo abre el chat). Devuelve true si lo mostró.
   El mensaje en la red: {t:'mchat', de, txt, eq}. eq=1: sólo para el equipo del que lo manda. */
(function(){
'use strict';
const S={op:null,msgs:[],no:0,abierto:false,eq:false,ult:0,iv:0,btn:null,panel:null,burb:null,burbT:0,inl:null,inlOp:null,emo:false};
const EMOS=['😂','🤣','😅','😊','😍','😎','🤔','😮','😢','😡','🤯','🥳','😴','🙄','😬','🤞','👍','👎','👏','🙌','🙏','💪','🤝','✌️','❤️','💔','🔥','💯','⭐','🎉','🏆','🎲','🃏','🧉','🍕','🍺','⚽','👀','💀','🤡'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const limpiar=t=>String(t||'').replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,120);
const RAPIDOS=['👍','😂','😮','😡','🔥','🧉','¡Bien jugado!','Dale, apurate','¡Qué suerte!','Jaja','Uh, no…','¡Buena!'];
function css(){if(document.getElementById('mc-css'))return;const s=document.createElement('style');s.id='mc-css';s.textContent=`
.mc-inl{display:flex;flex-direction:column;background:#141b22;color:#e6ece6;border:1px solid #33404d;border-radius:14px;overflow:hidden;font:14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;max-height:min(46vh,340px);min-height:180px;text-align:left}
.mc-inl header{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #26303a}.mc-inl header b{flex:1;font-size:14px}
.mc-inl .mc-msgs{min-height:60px}
.mc-emo{display:flex;flex-wrap:wrap;gap:2px;padding:4px 8px;border-top:1px solid #26303a;max-height:120px;overflow-y:auto}.mc-emo[hidden]{display:none}
.mc-emo button{width:38px;height:36px;border:0;border-radius:8px;background:none;font-size:21px;line-height:1}
.mc-f .mc-eb{width:40px;flex:none;border:0;border-radius:10px;background:#222b33;font-size:19px}
.mc-btn{position:relative}.mc-btn[hidden]{display:none!important}
.mc-btn .mc-badge{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#e5484d;color:#fff;font:800 11px/18px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px rgba(0,0,0,.35)}
.mc-btn .mc-badge:empty{display:none}
.mc-btn.mc-flot{position:fixed;left:max(10px,env(safe-area-inset-left));bottom:calc(84px + env(safe-area-inset-bottom));z-index:40;width:46px;height:46px;border-radius:14px;border:1px solid #3a4654;background:#18212b;color:#fff;font-size:21px;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.mc-panel{position:fixed;right:max(10px,env(safe-area-inset-right));bottom:calc(10px + env(safe-area-inset-bottom));z-index:60;width:min(340px,calc(100% - 20px));max-height:min(62vh,440px);display:flex;flex-direction:column;background:#141b22;color:#e6ece6;border:1px solid #33404d;border-radius:16px;box-shadow:0 14px 40px rgba(0,0,0,.5);font:14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif}
.mc-panel[hidden]{display:none}
.mc-panel header{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #26303a}
.mc-panel header b{flex:1;font-size:15px}
.mc-panel header button{width:36px;height:36px;border-radius:10px;border:0;background:#222b33;color:#e6ece6;font-size:16px}
.mc-msgs{flex:1;overflow-y:auto;padding:8px 12px;display:flex;flex-direction:column;gap:6px;min-height:80px;-webkit-overflow-scrolling:touch}
.mc-m{font-size:13.5px;word-wrap:break-word}.mc-m b{color:#f3dc9a;margin-right:4px}.mc-m.yo b{color:#9fe3c0}.mc-m.sis{color:#93a1ad;font-size:12.5px}
.mc-m .mc-eq{font-size:11px;color:#7ce9e5;border:1px solid #7ce9e555;border-radius:6px;padding:0 4px;margin-right:4px}
.mc-vacio{color:#8f9ba3;font-size:13px}
.mc-rap{display:flex;gap:6px;padding:6px 10px 0;overflow-x:auto;scrollbar-width:none}.mc-rap::-webkit-scrollbar{display:none}
.mc-rap button{flex:none;height:34px;padding:0 10px;border-radius:10px;border:1px solid #3a4654;background:#1b232b;color:#e6ece6;font-size:13px;white-space:nowrap;cursor:pointer}
.mc-rap button.e{font-size:18px;padding:0;width:36px}
.mc-a{display:flex;gap:6px;padding:8px 10px 0}.mc-a button{flex:1;height:32px;border-radius:9px;border:1px solid #3a4654;background:#141b22;color:#b6c2cc;font-size:12.5px;font-weight:700}
.mc-a button.on{background:#25344a;color:#fff;border-color:#7ce9e588}
.mc-f{display:flex;gap:6px;padding:8px 10px 10px;margin:0}
.mc-f input{flex:1;min-width:0;height:40px;box-sizing:border-box;margin:0;border-radius:10px;border:1px solid #3a4654;background:#0f1419;color:#e6ece6;padding:0 10px;font:16px system-ui,-apple-system,"Segoe UI",sans-serif;outline:none;-webkit-appearance:none;appearance:none;-webkit-user-select:text;user-select:text}.mc-f input:focus{border-color:#e0a93b;box-shadow:0 0 0 2px #e0a93b44}.mc-f input::placeholder{color:#7d8b98}
.mc-f button[type=submit]{flex:none;height:40px;margin:0;border-radius:10px;border:0;background:#e0a93b;color:#2a1f12;font:800 14px system-ui,-apple-system,"Segoe UI",sans-serif;padding:0 14px;cursor:pointer;-webkit-appearance:none;appearance:none}.mc-f button[type=submit]:active{filter:brightness(.92)}
.mc-f .mc-eb{height:40px;margin:0;color:inherit;cursor:pointer}
.mc-fr{display:flex;flex-wrap:wrap;gap:6px;padding:6px 10px 0}.mc-fr[hidden]{display:none}.mc-fr button{height:32px;padding:0 10px;border-radius:10px;border:1px solid #3a4654;background:#1b232b;color:#e6ece6;font:13px system-ui,sans-serif;cursor:pointer}
.mc-rap .mc-frb{font-size:13px;font-weight:700;color:#f3dc9a;padding:0 10px}.mc-rap .mc-frb.on{background:#25344a;border-color:#7ce9e588}
.mc-burb{position:fixed;right:max(10px,env(safe-area-inset-right));top:calc(70px + env(safe-area-inset-top));z-index:55;max-width:min(270px,calc(100% - 20px));padding:8px 12px;border-radius:14px 14px 4px 14px;background:#141b22ee;color:#e6ece6;border:1px solid #33404d;font:13.5px/1.3 system-ui,sans-serif;box-shadow:0 8px 22px rgba(0,0,0,.4);pointer-events:none;opacity:0;transform:translateY(-6px);transition:opacity .2s,transform .2s}
.mc-burb.on{opacity:1;transform:none}
.mc-pick{position:fixed;inset:0;z-index:90;background:#05080dcc;display:grid;place-items:end center;padding:0 0 env(safe-area-inset-bottom)}
.mc-pick-in{width:min(420px,100%);max-height:80vh;overflow:auto;background:#141b22;color:#e6ece6;border:1px solid #33404d;border-radius:18px 18px 0 0;padding:6px 14px 16px;font:14px/1.4 system-ui,sans-serif}
.mc-pick header{display:flex;align-items:center;gap:8px;padding:8px 0}.mc-pick header b{flex:1;font-size:16px}
.mc-pick header button{width:38px;height:38px;border-radius:10px;border:0;background:#222b33;color:#e6ece6}
.mc-pn{color:#b6c2cc;margin:4px 0 10px}.mc-pl{display:flex;flex-direction:column;gap:8px}
.mc-pl button{display:flex;align-items:center;gap:10px;min-height:52px;padding:0 12px;border-radius:12px;border:1px solid #3a4654;background:#1b232b;color:#e6ece6;text-align:left;font:inherit}
.mc-pl button span{font-size:20px}.mc-pl button b{flex:1}.mc-pl button small{color:#93a1ad}.mc-pl button:disabled{opacity:.5}
.mc-mov>header{cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none}.mc-mov.mc-arr>header{cursor:grabbing}
.mc-mov.mc-arr{transition:none!important;box-shadow:0 22px 50px rgba(0,0,0,.6);opacity:.96}
.mc-grip{flex:none;width:18px;color:#7d8b98;font-size:15px;line-height:1;letter-spacing:-1px;text-align:center}
.mc-mov>header .mc-rst{width:36px;height:36px;border-radius:10px;border:0;background:#222b33;color:#e6ece6;font-size:16px}.mc-mov>header .mc-rst[hidden]{display:none}
.mc-flot.mc-arr{opacity:.85}
.mc-pchat{width:100%;min-height:46px;border-radius:12px;border:0;background:#e0a93b;color:#2a1f12;font-weight:800}.mc-burb b{color:#f3dc9a;margin-right:4px}
.mc-comp{height:clamp(196px,36vh,280px)!important;max-height:calc(100% - 16px)!important;overflow:hidden}
.mc-comp:has(.mc-a){height:clamp(236px,42vh,320px)!important}
.mc-comp>header{padding:6px 8px!important;gap:6px!important}.mc-comp>header b{font-size:14px!important}
.mc-comp>header button{width:34px!important;height:34px!important;flex:none}
.mc-comp .mc-msgs,.mc-comp .msgs{flex:1 1 auto!important;min-height:0!important;overflow-y:auto;overscroll-behavior:contain;padding:6px 10px!important}
.mc-comp>*:not(.mc-msgs):not(.msgs):not(.mc-nuevos){flex:none}.mc-comp .mc-emo{max-height:92px}
.mc-comp .mc-rap{padding-top:4px}.mc-comp .mc-rap button{height:30px}
.mc-comp form{padding:6px 8px 8px!important}.mc-comp form input,.mc-comp form button{height:38px!important}
@media (max-height:460px){.mc-comp,.mc-comp:has(.mc-a){height:min(206px,calc(100vh - 16px))!important}.mc-comp .mc-rap,.mc-comp .quick{display:none!important}}
.mc-minb{position:relative;width:34px;height:34px;border-radius:10px;border:0;background:#222b33;color:#e6ece6}.mc-minb i{position:absolute;left:10px;right:10px;bottom:11px;height:3px;border-radius:2px;background:currentColor}
.mc-nuevos{position:absolute;left:50%;transform:translateX(-50%);z-index:2;height:28px;padding:0 12px;border-radius:14px;border:1px solid #7ce9e588;background:#25344a;color:#fff;font:700 12.5px system-ui,sans-serif;box-shadow:0 4px 12px rgba(0,0,0,.4)}
.mc-mini{position:fixed;left:max(10px,env(safe-area-inset-left));bottom:calc(84px + env(safe-area-inset-bottom));z-index:58;display:flex;align-items:center;gap:6px;height:42px;padding:0 14px 0 8px;border-radius:21px;border:1px solid #3a4654;background:#18212bf2;color:#fff;font:600 14px system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.4);touch-action:none;-webkit-user-select:none;user-select:none}
.mc-mini[hidden]{display:none!important}.mc-mini b{font-weight:700}.mc-mini.mc-arr{opacity:.85}
.mc-mini-n{min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#e5484d;color:#fff;font:800 11px/18px system-ui,sans-serif;text-align:center}.mc-mini-n:empty{display:none}
.mc-mburb{position:fixed;z-index:59;max-width:min(260px,calc(100% - 20px));padding:8px 12px;border-radius:14px 14px 4px 14px;border:1px solid #33404d;background:#141b22f2;color:#e6ece6;font:13.5px/1.3 system-ui,sans-serif;text-align:left;box-shadow:0 8px 22px rgba(0,0,0,.4);opacity:0;transform:translateY(6px);transition:opacity .2s,transform .2s;pointer-events:none}
.mc-mburb.izq{border-radius:14px 14px 14px 4px}.mc-mburb.abajo{border-radius:4px 14px 14px 14px;transform:translateY(-6px)}.mc-mburb.abajo.izq{border-radius:14px 4px 14px 14px}
.mc-mburb.on{opacity:1;transform:none;pointer-events:auto}.mc-mburb b{color:#f3dc9a;margin-right:4px}
@media (prefers-reduced-motion:reduce){.mc-burb,.mc-mburb{transition:none}}
/* ───────── v91 · piel A: el chat de la mesa con las mismas piezas que el chat (color de Vos › Ajustes › Color) ───────── */
.mc-inl,.mc-panel,.mc-flot,.mc-burb,.mc-pick-in{--mc-bg:var(--monte,#0E1626);--mc-m:var(--mate,#16233A);--mc-mc:var(--mate-claro,#1F2F4A);--mc-ln:var(--mate-claro,#1F2F4A);
  --mc-cal:var(--cal,#F2F4FA);--mc-ps:var(--pasto-seco,#A9B6CD);--mc-mz:var(--maiz,#F2C14E);--mc-mzo:var(--maiz-osc,#3A2E0A);font-family:var(--f-texto,'Atkinson Hyperlegible',system-ui,sans-serif)}
.mc-inl,.mc-panel{background:var(--mc-bg)!important;color:var(--mc-cal)!important;border:1px solid var(--mc-ln)!important;border-radius:var(--r-l,24px)!important}
.mc-inl header,.mc-panel header{border-bottom:0!important}
.mc-inl header b,.mc-panel header b{font-family:var(--f-titulo,'Bricolage Grotesque',system-ui,sans-serif);font-weight:800}
.mc-panel header button,.mc-rst{border-radius:50%!important;background:var(--mc-m)!important;color:var(--mc-cal)!important;border:1px solid var(--mc-ln)!important}
.mc-m b,.mc-frb{color:var(--mc-mz)!important}
.mc-vacio,.mc-pn{color:var(--mc-ps)!important}
.mc-rap button{border-radius:999px!important;border:1px solid var(--mc-ln)!important;background:var(--mc-m)!important;color:var(--mc-cal)!important}
.mc-f input{border-radius:999px!important;border:1px solid var(--mc-ln)!important;background:var(--mc-m)!important;color:var(--mc-cal)!important;font-family:inherit!important}
.mc-f input:focus{border-color:var(--mc-mz)!important;box-shadow:0 0 0 2px color-mix(in srgb,var(--mc-mz) 30%,transparent)!important}
.mc-f input::placeholder{color:var(--mc-ps)!important}
.mc-f button[type=submit],.mc-pchat{border-radius:999px!important;background:var(--mc-mz)!important;color:var(--mc-mzo)!important;font-family:inherit!important}
.mc-f .mc-eb,.mc-eb{background:var(--mc-m)!important;border-radius:50%!important}
.mc-emo{border-top:1px solid var(--mc-ln)!important}
.mc-flot{border-radius:50%!important;border:1px solid var(--mc-ln)!important;background:var(--mc-m)!important;color:var(--mc-cal)!important}
.mc-badge{background:var(--mc-mz)!important;color:var(--mc-mzo)!important}
.mc-burb{background:var(--mate-t,rgba(22,35,58,.92))!important;color:var(--mc-cal)!important;border:1px solid var(--mc-ln)!important;border-radius:18px 18px 18px 6px!important}
.mc-pick-in{background:var(--mc-bg)!important;color:var(--mc-cal)!important;border-color:var(--mc-ln)!important;border-radius:var(--r-hoja,28px) var(--r-hoja,28px) 0 0!important}
.mc-eq{color:var(--mc-mz)!important;border-color:color-mix(in srgb,var(--mc-mz) 40%,transparent)!important}
.mc-inl :focus-visible,.mc-panel :focus-visible{outline:3px solid var(--mc-mz);outline-offset:2px}`;document.head.appendChild(s);}
function boton(){
  if(S.btn&&S.btn.isConnected)return S.btn;
  const b=document.createElement('button');b.type='button';b.className='icon-btn mc-btn';b.id='mc-btn';b.hidden=true;
  b.setAttribute('aria-label','Chat de la mesa');b.title='Chat de la mesa';b.innerHTML='💭<span class="mc-badge" id="mc-badge"></span>';
  const ref=document.querySelector(S.op.antes||'[data-chat-btn]');
  if(ref&&ref.parentNode)ref.parentNode.insertBefore(b,ref);
  else{b.classList.add('mc-flot');document.body.appendChild(b);b.style.touchAction='none';movible(b,S.op.juego,{q:'btn',handle:true});}
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();S.abierto?cerrar():abrir();});
  S.btn=b;return b;
}
function badge(){const el=document.getElementById('mc-badge');if(el)el.textContent=S.no?String(Math.min(S.no,99)):'';}
function quien(m){return m.yo?'Vos':m.de;}
function htmlMsgs(){return S.msgs.length?S.msgs.map(m=>m.sis?`<div class="mc-m sis">${esc(m.txt)}</div>`:`<div class="mc-m${m.yo?' yo':''}">${m.eq?'<span class="mc-eq">equipo</span>':''}<b>${esc(quien(m))}${!m.yo&&window.TITULOS?TITULOS.html(m.de||quien(m)):''}:</b>${esc(m.txt)}</div>`).join('')
    :`<div class="mc-vacio">${esc(S.inl&&S.inlOp&&S.inlOp.nota||nota())}</div>`;}
function dibujar(){
  badge();
  if(S.inl&&S.inl.isConnected){const b=S.inl.querySelector('.mc-msgs');if(b){b.innerHTML=htmlMsgs();b.scrollTop=b.scrollHeight;}}
  if(!S.abierto||!S.panel)return;
  const box=S.panel.querySelector('.mc-msgs');if(!box)return;
  box.innerHTML=htmlMsgs();
  box.scrollTop=box.scrollHeight;
}
const enEspera=()=>!!(S.inl&&S.inl.isConnected);
// El formulario (rápidos + emojis + texto) es el mismo en el panel y en la espera.
// v74: arriba, los emojis rápidos y «Frases ▾» (las frases se abren en un menú que se acomoda en varias filas: antes la
// fila se cortaba a la derecha en la PC).
function formHtml(ph){const E5=RAPIDOS.filter(r=>r.length<=2).slice(0,5),FR=RAPIDOS.filter(r=>r.length>2);
  return `<div class="mc-rap">${E5.map(r=>`<button type="button" class="e" data-r="${esc(r)}">${esc(r)}</button>`).join('')}<button type="button" class="mc-frb" aria-expanded="false">Frases ▾</button></div>
    <div class="mc-fr" hidden>${FR.map(r=>`<button type="button" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>
    <div class="mc-emo" hidden>${EMOS.map(e=>`<button type="button" data-e="${e}">${e}</button>`).join('')}</div>
    <form class="mc-f"><button type="button" class="mc-eb" aria-label="Emojis" title="Emojis">😊</button><input class="mc-t" maxlength="120" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="send" aria-label="Mensaje"><button type="submit">Mandar</button></form>`;}
function cablearForm(root,alCerrar){
  const f=root.querySelector('.mc-f'),t=root.querySelector('.mc-t'),em=root.querySelector('.mc-emo'),fr=root.querySelector('.mc-fr'),frb=root.querySelector('.mc-frb');
  root.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{if(mandar(b.dataset.r)&&fr&&!fr.hidden){fr.hidden=true;if(frb){frb.classList.remove('on');frb.setAttribute('aria-expanded','false');}}});
  if(frb)frb.onclick=()=>{fr.hidden=!fr.hidden;frb.classList.toggle('on',!fr.hidden);frb.setAttribute('aria-expanded',String(!fr.hidden));if(!fr.hidden)em.hidden=true;};
  f.onsubmit=e=>{e.preventDefault();if(mandar(t.value))t.value='';};
  root.querySelector('.mc-eb').onclick=()=>{em.hidden=!em.hidden;if(!em.hidden&&fr){fr.hidden=true;if(frb)frb.classList.remove('on');}};
  em.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{const a=t.selectionStart??t.value.length;t.value=(t.value.slice(0,a)+b.dataset.e+t.value.slice(a)).slice(0,120);try{t.setSelectionRange(a+b.dataset.e.length,a+b.dataset.e.length);}catch(_){}t.focus();});
  t.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'&&alCerrar){e.preventDefault();alCerrar();}});
}
function espera(el,op){
  if(!el){if(S.inl)S.inl.innerHTML='';S.inl=null;S.inlOp=null;badge();return;}
  css();S.inl=el;S.inlOp=op||{};S.no=0;
  el.innerHTML=`<div class="mc-inl" role="region" aria-label="Chat de la mesa"><header><b>💭 ${esc(S.inlOp.titulo||'Chat de la mesa')}</b></header><div class="mc-msgs" aria-live="polite"></div>${formHtml('Escribile a la mesa')}</div>`;
  ['pointerdown','touchstart','keydown','keyup','wheel'].forEach(ev=>el.addEventListener(ev,e=>e.stopPropagation(),{passive:ev!=='keydown'}));
  cablearForm(el.querySelector('.mc-inl'),null);dibujar();ocultarBurb();
}
/* ── (v72→v74) Mover, achicar y minimizar el chat ──
   v74 (pedido del 25/10: «que se mantenga chiquito, con scroll; un botón para minimizarlo; moverlo por toda la pantalla
   y que al abrirlo en cualquier lugar no se rompa ni quede afuera»):
   · El panel tiene alto fijo chico (clase mc-comp) y los mensajes se leen con scroll adentro. Si estás leyendo arriba,
     no te lo baja: aparece «↓ nuevos».
   · ▁ lo minimiza a una barrita que se puede llevar a cualquier lado; tocándola vuelve a abrirse ahí mismo. Con el chat
     minimizado, cada mensaje nuevo sale como globito arriba (o abajo, si no hay lugar) de la barrita.
   · Se arrastra libre por toda la pantalla. Se guarda el centro como fracción de la pantalla {cx, cy}, por juego y
     orientación; al poner el panel siempre se lo encierra en lo visible (también con el teclado del celular abierto:
     visualViewport). Las posiciones viejas {l, y} (v72) se siguen leyendo. */
const POSK=(j,q)=>'mesa-chat-'+(q||'pos')+':'+(j||'x')+':'+(innerWidth>innerHeight?'h':'v');
function posLeer(j,q){try{const o=JSON.parse(localStorage.getItem(POSK(j,q))||'null');if(!o)return null;
  if(isFinite(o.cx)&&isFinite(o.cy))return {cx:Math.max(0,Math.min(1,o.cx)),cy:Math.max(0,Math.min(1,o.cy))};
  if((o.l==='l'||o.l==='r')&&isFinite(o.y))return {cx:o.l==='l'?0:1,cy:o.y,viejo:1};return null;}catch(_){return null;}}
function posGuardar(j,q,o){try{if(o)localStorage.setItem(POSK(j,q),JSON.stringify({cx:+o.cx.toFixed(4),cy:+o.cy.toFixed(4)}));else localStorage.removeItem(POSK(j,q));}catch(_){}}
const MARG=8;
function topSeguro(){const t=document.querySelector('.topbar,header.top,.top,#topbar,.hdr');let y=MARG;try{const r=t&&t.getBoundingClientRect();if(r&&r.bottom>0&&r.bottom<innerHeight*.3)y=Math.max(y,Math.round(r.bottom)+4);}catch(_){}return y;}
// Lo que se ve de verdad (con el teclado del celular abierto, visualViewport es más chico que la ventana).
function vista(){const v=window.visualViewport;if(v&&v.height>0&&v.height<innerHeight-40)return {x:v.offsetLeft,y:v.offsetTop,w:v.width,h:v.height,tec:true};return {x:0,y:0,w:innerWidth,h:innerHeight,tec:false};}
// Encierra el elemento en lo visible (left/top en px).
function encerrar(el,left,top){const V=vista(),w=el.offsetWidth||300,h=el.offsetHeight||200;
  const minY=V.tec?V.y+MARG:Math.min(topSeguro(),Math.max(MARG,V.h-h-MARG)),maxY=Math.max(minY,V.y+V.h-h-MARG);
  const minX=V.x+MARG,maxX=Math.max(minX,V.x+V.w-w-MARG);
  el.style.left=Math.round(Math.max(minX,Math.min(maxX,left)))+'px';el.style.top=Math.round(Math.max(minY,Math.min(maxY,top)))+'px';
  el.style.right=el.style.bottom='auto';}
function ponerEn(el,o){
  // con el teclado abierto y poco lugar (celular acostado), el panel se achica a lo que se ve
  if(el.classList.contains('mc-comp')){const V=vista();el.style.removeProperty('height');if(V.tec&&el.offsetHeight>V.h-2*MARG)el.style.setProperty('height',Math.max(120,V.h-2*MARG)+'px','important');}
  if(!o){el.style.left=el.style.right=el.style.top=el.style.bottom='';
    // sin posición guardada: donde dice el CSS de cada juego, pero igual adentro de lo visible (teclado abierto)
    const V=vista();if(V.tec){const r=el.getBoundingClientRect();if(r.bottom>V.y+V.h-MARG||r.top<V.y)encerrar(el,r.left,r.top);}return;}
  const w=el.offsetWidth||300,h=el.offsetHeight||200;
  if(o.viejo){encerrar(el,o.cx<.5?MARG:innerWidth-w-MARG,o.cy*innerHeight);return;}
  encerrar(el,o.cx*innerWidth-w/2,o.cy*innerHeight-h/2);
}
const centro=el=>{const r=el.getBoundingClientRect();return {cx:(r.left+r.width/2)/innerWidth,cy:(r.top+r.height/2)/innerHeight};};
// Registro de paneles de chat (el de acá y los propios de UnoAR, LudAR e InvasorAR), por juego.
const REG={};
const MINK=j=>'mesa-chat-min:'+(j||'x');
function minLeer(j){try{return localStorage.getItem(MINK(j))==='1';}catch(_){return false;}}
function minGuardar(j,v){try{if(v)localStorage.setItem(MINK(j),'1');else localStorage.removeItem(MINK(j));}catch(_){}}
// Arrastrar con umbral: un toque sigue siendo un toque. op.handle: se agarra de cualquier lado (botón o barrita).
function arrastrable(el,j,q,handleAll,alSoltar){
  if(el._mcArr)return;el._mcArr=1;let D=null;
  el.addEventListener('pointerdown',e=>{
    if(e.button>0)return;
    if(!handleAll){const h=e.target.closest('header');if(!h||h.parentElement!==el||e.target.closest('button,input,a,select,textarea'))return;}
    const r=el.getBoundingClientRect();D={id:e.pointerId,x0:e.clientX,y0:e.clientY,ox:e.clientX-r.left,oy:e.clientY-r.top,mov:false};
  });
  addEventListener('pointermove',e=>{if(!D||e.pointerId!==D.id)return;
    if(!D.mov){if(Math.hypot(e.clientX-D.x0,e.clientY-D.y0)<8)return;D.mov=true;el.classList.add('mc-arr');try{el.setPointerCapture(e.pointerId);}catch(_){}}
    e.preventDefault();e.stopPropagation();
    const w=el.offsetWidth,h=el.offsetHeight,x=Math.max(0,Math.min(innerWidth-w,e.clientX-D.ox)),y=Math.max(0,Math.min(innerHeight-h,e.clientY-D.oy));
    el.style.left=x+'px';el.style.top=y+'px';el.style.right=el.style.bottom='auto';},{passive:false,capture:true});
  const fin=e=>{if(!D||(e&&e.pointerId!==D.id))return;const d=D;D=null;if(!d.mov)return;el.classList.remove('mc-arr');if(e)e.stopPropagation();
    const o=centro(el);posGuardar(j,q,o);ponerEn(el,o);try{alSoltar&&alSoltar(o);}catch(_){}
    // el clic que viene después de soltar no es un toque
    const no=ev=>{ev.stopPropagation();ev.preventDefault();};el.addEventListener('click',no,{capture:true,once:true});setTimeout(()=>el.removeEventListener('click',no,{capture:true}),400);};
  addEventListener('pointerup',fin,true);addEventListener('pointercancel',fin,true);
}
// «↓ nuevos»: si estás leyendo arriba, el juego no te baja la lista (sirve también para los chats propios, que la
// redibujan entera: se mira con un MutationObserver y se devuelve el scroll a donde estabas).
function seguirScroll(el){
  const box=el.querySelector('.mc-msgs,.msgs');if(!box||box._mcSc)return;box._mcSc={abajo:true,top:0};
  const st=box._mcSc,pill=()=>{let p=el.querySelector('.mc-nuevos');if(!p){p=document.createElement('button');p.type='button';p.className='mc-nuevos';p.textContent='↓ nuevos';
      p.onclick=e=>{e.stopPropagation();st.abajo=true;box.scrollTop=box.scrollHeight;p.remove();};
      box.parentNode.insertBefore(p,box.nextSibling);}p.style.top=Math.max(0,box.offsetTop+box.clientHeight-36)+'px';return p;};
  box.addEventListener('scroll',()=>{if(box._mcIgn)return;st.abajo=box.scrollTop+box.clientHeight>=box.scrollHeight-24;st.top=box.scrollTop;if(st.abajo){const p=el.querySelector('.mc-nuevos');if(p)p.remove();}},{passive:true});
  new MutationObserver(()=>{box._mcIgn=1;if(st.abajo)box.scrollTop=box.scrollHeight;else{box.scrollTop=st.top;pill();}requestAnimationFrame(()=>{box._mcIgn=0;});}).observe(box,{childList:true,subtree:true,characterData:true});
}
function movible(el,juego,op={}){
  if(!el)return;css();const j=juego||(S.op&&S.op.juego)||'x',q=op.q||'pos';el.classList.add('mc-mov');
  if(q==='btn'){arrastrable(el,j,q,true);ponerEn(el,posLeer(j,q));requestAnimationFrame(()=>ponerEn(el,posLeer(j,q)));
    if(!el._mcRz){el._mcRz=1;addEventListener('resize',()=>{if(el.isConnected&&posLeer(j,q))ponerEn(el,posLeer(j,q));});}return;}
  // un panel de chat
  el.classList.add('mc-comp');
  const R=REG[j]||(REG[j]={j,no:0,min:false});R.el=el;R.op=Object.assign(R.op||{},op);
  const hd=el.querySelector(':scope>header');
  if(hd&&!hd.querySelector('.mc-grip')){const g=document.createElement('span');g.className='mc-grip';g.textContent='⠿';g.setAttribute('aria-hidden','true');hd.insertBefore(g,hd.firstChild);
    hd.title='Arrastrá esta barra para mover el chat';
    const x=hd.querySelector('button:last-of-type');
    const r=document.createElement('button');r.type='button';r.className='mc-rst';r.setAttribute('aria-label','Volver el chat a su lugar');r.title='Volver a su lugar';r.textContent='⟲';
    hd.insertBefore(r,x||null);
    r.onclick=e=>{e.preventDefault();e.stopPropagation();posGuardar(j,q,null);ponerEn(el,null);r.hidden=true;};
    const m=document.createElement('button');m.type='button';m.className='mc-minb';m.setAttribute('aria-label','Minimizar el chat');m.title='Minimizar';m.innerHTML='<i></i>';
    hd.insertBefore(m,x||null);
    m.onclick=e=>{e.preventDefault();e.stopPropagation();minimizar(j);};
    // ✕ cierra del todo (sin barrita)
    if(x&&!x._mcX){x._mcX=1;x.addEventListener('click',()=>{R.min=false;minGuardar(j,false);miniOcultar(j);},true);}}
  const rst=hd&&hd.querySelector('.mc-rst');
  // se abrió (desde el botón del juego o desde la barrita): ya no está minimizado
  if(!el.hidden&&R.min){R.min=false;minGuardar(j,false);}
  miniOcultar(j);R.no=0;
  const aplicarPos=()=>{let o=posLeer(j,q);if(R.desde){o=R.desde;}ponerEn(el,o);if(rst)rst.hidden=!posLeer(j,q);};
  aplicarPos();requestAnimationFrame(()=>{aplicarPos();R.desde=null;});
  seguirScroll(el);
  arrastrable(el,j,q,false,()=>{if(rst)rst.hidden=false;});
  if(!el._mcRz){el._mcRz=1;
    const re=()=>{if(el.isConnected&&!el.hidden)ponerEn(el,posLeer(j,q));};addEventListener('resize',re);
    if(window.visualViewport){visualViewport.addEventListener('resize',re);visualViewport.addEventListener('scroll',re);}
    // al escribir, que el campo quede a la vista con el teclado abierto
    el.addEventListener('focusin',e=>{if(e.target.matches('input,textarea'))setTimeout(re,350);});}
}
/* ── La barrita del chat minimizado ── */
function miniEl(j){const R=REG[j];if(!R)return null;
  // si el juego tiene su botón flotante del chat (el de acá, sin lugar en la barra de arriba), ése hace de barrita
  if(R.op&&R.op.ancla){const a=R.op.ancla();if(a&&a.isConnected&&!a.hidden)return a;}
  if(R.mini&&R.mini.isConnected)return R.mini;
  css();const b=document.createElement('button');b.type='button';b.className='mc-mini';b.setAttribute('aria-label','Abrir el chat de la mesa');
  b.innerHTML='<span class="mc-grip" aria-hidden="true">⠿</span>💭 <b>Chat</b><span class="mc-mini-n"></span>';
  ['pointerdown','touchstart'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();restaurar(j);});
  document.body.appendChild(b);arrastrable(b,j,'mini',true,()=>miniBurbLugar(j));R.mini=b;return b;}
function miniPoner(j){const R=REG[j],b=R&&R.mini;if(!b||!b.isConnected)return;const o=posLeer(j,'mini');if(o)ponerEn(b,o);}
function miniOcultar(j){const R=REG[j];if(!R)return;if(R.mini)R.mini.hidden=true;if(R.mb)R.mb.classList.remove('on');}
function miniBadge(j){const R=REG[j];if(!R)return;if(R.mini){const n=R.mini.querySelector('.mc-mini-n');if(n)n.textContent=R.no?String(Math.min(R.no,99)):'';}}
function miniVisible(j){const R=REG[j];if(!R||!R.min)return false;let v=true;try{if(R.op.visible)v=!!R.op.visible();else if(R.op.btn){const b=typeof R.op.btn==='function'?R.op.btn():R.op.btn;v=!!(b&&!b.hidden);}}catch(_){}return v;}
function minimizar(j){const R=REG[j];if(!R||!R.el)return;
  const p=R.el,r=p.getBoundingClientRect(),abajo=r.top+r.height/2>innerHeight/2,izq=r.left+r.width/2<innerWidth/2;
  try{R.op.cerrar?R.op.cerrar():(p.hidden=true);}catch(_){p.hidden=true;}
  p.hidden=true;R.min=true;R.no=0;minGuardar(j,true);
  const b=miniEl(j);if(!b)return;
  if(b===R.mini){b.hidden=false;miniBadge(j);
    // la barrita queda donde estaba el panel: en su esquina de abajo (o de arriba) del lado donde estaba
    const w=b.offsetWidth||110,h=b.offsetHeight||40;encerrar(b,izq?r.left:r.right-w,abajo?r.bottom-h:r.top);posGuardar(j,'mini',centro(b));}
}
function restaurar(j){const R=REG[j];if(!R)return;const b=R.mini&&!R.mini.hidden?R.mini:null;
  // el panel se abre «hacia donde hay lugar», pegado a la barrita
  if(b){const r=b.getBoundingClientRect(),p=R.el,w=(p&&p.offsetWidth)||Math.min(340,innerWidth-20),h=(p&&p.offsetHeight)||260;
    const abajo=r.top+r.height/2>innerHeight/2,izq=r.left+r.width/2<innerWidth/2;
    const left=izq?r.left:r.right-w,top=abajo?r.bottom-h:r.top;
    R.desde={cx:Math.max(0,Math.min(1,(left+w/2)/innerWidth)),cy:Math.max(0,Math.min(1,(top+h/2)/innerHeight))};posGuardar(j,'pos',R.desde);}
  R.min=false;minGuardar(j,false);miniOcultar(j);R.no=0;
  try{if(R.op.abrir)R.op.abrir();else if(R.el){R.el.hidden=false;movible(R.el,j,R.op);}}catch(_){}
}
// Globito arriba de la barrita (o abajo si está pegada arriba); tocarlo abre el chat.
function miniBurb(j,de,txt){const R=REG[j];if(!R)return;css();
  if(!R.mb||!R.mb.isConnected){R.mb=document.createElement('button');R.mb.type='button';R.mb.className='mc-mburb';document.body.appendChild(R.mb);
    ['pointerdown','touchstart'].forEach(ev=>R.mb.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
    R.mb.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();restaurar(j);});}
  R.mb.innerHTML=`<b>${esc(de)}:</b>${esc(txt)}`;miniBurbLugar(j);
  requestAnimationFrame(()=>R.mb&&R.mb.classList.add('on'));clearTimeout(R.mbT);R.mbT=setTimeout(()=>{if(R.mb)R.mb.classList.remove('on');},4500);}
function miniBurbLugar(j){const R=REG[j];if(!R||!R.mb)return;const a=miniEl(j);if(!a)return;const r=a.getBoundingClientRect(),m=R.mb,w=m.offsetWidth||220,h=m.offsetHeight||44;
  const arriba=r.top-h-8>topSeguro();const izq=r.left+r.width/2<innerWidth/2;
  m.classList.toggle('abajo',!arriba);m.classList.toggle('izq',izq);
  encerrar(m,izq?r.left:r.right-w,arriba?r.top-h-8:r.bottom+8);}
// Un mensaje nuevo que llegó con el chat minimizado (los chats propios lo avisan con MESA_CHAT.nuevo).
function nuevo(j,de,txt){const R=REG[j];if(!R||!R.min||!miniVisible(j))return false;txt=limpiar(txt);if(!txt)return false;
  R.no++;const b=miniEl(j);if(b===R.mini){b.hidden=false;miniBadge(j);}miniBurb(j,String(de||'').slice(0,30),txt);return true;}
// Cada segundo: la barrita se ve sólo mientras el juego tenga mesa en línea.
setInterval(()=>{for(const j in REG){const R=REG[j];if(!R.min){if(R.mini&&!R.mini.hidden)miniOcultar(j);continue;}
  const v=miniVisible(j),b=miniEl(j);if(!b||b!==R.mini)continue;if(v&&b.hidden){b.hidden=false;miniPoner(j);miniBadge(j);}else if(!v&&!b.hidden)miniOcultar(j);}},1000);
addEventListener('resize',()=>{for(const j in REG){miniPoner(j);if(REG[j].mb&&REG[j].mb.classList.contains('on'))miniBurbLugar(j);}});
// Dónde sale el globito con el chat cerrado (no minimizado): del lado y a la altura donde dejaste el chat.
function burbLugar(){if(!S.burb)return;const o=posLeer(S.op&&S.op.juego,'pos');const b=S.burb.style;
  // v81: sin lugar elegido para el chat, el globito va a la zona de avisos (la barra de arriba); si moviste el chat, sale a su lado
  S.burb.classList.toggle('mc-zona',!o&&!!(window.ZONA_AVISOS&&ZONA_AVISOS.on));
  if(!o){b.left=b.right=b.top=b.bottom='';S.burb.style.borderRadius='';return;}
  const y=Math.max(topSeguro(),Math.min(innerHeight-120,o.cy*innerHeight-60));b.top=y+'px';b.bottom='auto';
  if(o.cx<.5){b.left=`max(${MARG}px, env(safe-area-inset-left))`;b.right='auto';S.burb.style.borderRadius='14px 14px 14px 4px';}else{b.right=`max(${MARG}px, env(safe-area-inset-right))`;b.left='auto';S.burb.style.borderRadius='';}}
function nota(){const n=S.op&&S.op.nota;try{return (typeof n==='function'?n():n)||'Sólo lo ve la gente de esta mesa y se borra al terminar.';}catch(_){return '';}}
function abrir(){
  if(!S.op)return;css();
  if(!S.panel||!S.panel.isConnected){S.panel=document.createElement('div');S.panel.className='mc-panel';S.panel.id='mc-panel';S.panel.setAttribute('role','dialog');S.panel.setAttribute('aria-label','Chat de la mesa');document.body.appendChild(S.panel);
    ['pointerdown','touchstart','keydown','keyup','wheel'].forEach(ev=>S.panel.addEventListener(ev,e=>e.stopPropagation(),{passive:ev!=='keydown'}));}
  const eqs=!!(S.op.equipos&&S.op.equipos());if(!eqs)S.eq=false;
  S.panel.innerHTML=`<header><b>Chat de la mesa</b><button type="button" class="mc-x" aria-label="Cerrar">✕</button></header><div class="mc-msgs" aria-live="polite"></div>
    ${eqs?`<div class="mc-a"><button type="button" data-a="0" class="${S.eq?'':'on'}">A todos</button><button type="button" data-a="1" class="${S.eq?'on':''}">A mi equipo</button></div>`:''}
    ${formHtml(eqs&&S.eq?'Escribile a tu equipo':'Escribile a la mesa')}`;
  S.panel.hidden=false;S.abierto=true;S.no=0;dibujar();ocultarBurb();
  movible(S.panel,S.op.juego,{abrir,cerrar,ancla:()=>S.btn&&S.btn.classList.contains('mc-flot')?S.btn:null,visible:()=>!!(S.btn&&!S.btn.hidden)});
  S.panel.querySelector('.mc-x').onclick=cerrar;
  S.panel.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{S.eq=b.dataset.a==='1';abrir();});
  cablearForm(S.panel,cerrar);
}
function cerrar(){S.abierto=false;if(S.panel)S.panel.hidden=true;badge();}
function mandar(txt){
  txt=limpiar(txt);if(!txt||!S.op)return false;
  const now=Date.now();if(now-S.ult<600)return false;S.ult=now;
  const eq=S.eq&&S.op.equipos&&S.op.equipos()?1:0;
  try{S.op.enviar({t:'mchat',txt,eq});}catch(_){}
  agregar({de:'Vos',txt,yo:true,eq});return true;
}
function agregar(m){S.msgs.push(m);if(S.msgs.length>80)S.msgs=S.msgs.slice(-80);if(!S.abierto&&!enEspera()&&!m.yo&&!m.sis)S.no++;dibujar();}
function ocultarBurb(){if(S.burb)S.burb.classList.remove('on');clearTimeout(S.burbT);}
function burbuja(m){
  if(S.abierto)return;css();
  if(!S.burb||!S.burb.isConnected){S.burb=document.createElement('div');S.burb.className='mc-burb';S.burb.setAttribute('role','status');document.body.appendChild(S.burb);}
  S.burb.innerHTML=`${m.eq?'<span style="color:#7ce9e5">(equipo) </span>':''}<b>${esc(m.de)}:</b>${esc(m.txt)}`;burbLugar();
  requestAnimationFrame(()=>S.burb&&S.burb.classList.add('on'));clearTimeout(S.burbT);S.burbT=setTimeout(ocultarBurb,4200);
}
function recibir(m){
  if(!m)return;const txt=limpiar(m.txt);if(!txt)return;const de=String(m.de||'Alguien').slice(0,30);
  const x={de,txt,eq:m.eq?1:0};agregar(x);
  try{S.op&&S.op.sonido&&S.op.sonido();}catch(_){}
  let chip=false;try{if(S.op&&S.op.chip){chip=S.op.chip(de,txt)!==false;}}catch(_){}
  if(!S.abierto&&!enEspera()&&S.op&&nuevo(S.op.juego,de,txt))return;   // v74: minimizado → globito arriba de la barrita
  if((!chip||!S.abierto)&&!enEspera())burbuja(x);
}
function sistema(txt){txt=limpiar(txt);if(txt)agregar({txt,sis:true});}
function cargar(L){S.msgs=(Array.isArray(L)?L:[]).slice(-80).map(m=>({de:String(m.de||''),txt:limpiar(m.txt),yo:!!m.yo,eq:m.eq?1:0})).filter(m=>m.txt);dibujar();}
function vaciar(){S.msgs=[];S.no=0;dibujar();}
// (v67) Si tocaste «Jugar» en un grupo del chat: apenas aparece el botón «Avisar a un grupo» de la mesa, se toca solo.
let GJ_HECHO='';
function grupoJuegoAuto(){
  const C=window.CHAT,gj=C&&C.grupoJuego&&C.grupoJuego();if(!gj)return;
  const b=document.querySelector('#ms-ll,#qm-ll,[data-mc-llamar]');if(!b||b.disabled||!b.offsetParent)return;
  const k=gj.gid+':'+(b.id||'x')+':'+gj.t;if(GJ_HECHO===k)return;GJ_HECHO=k;b.click();
}
function revisar(){
  try{grupoJuegoAuto();}catch(_){}
  if(!S.op)return;let on=false;try{on=!!S.op.activo();}catch(_){}
  const b=boton();if(b.hidden===on)b.hidden=!on;
  if(!on&&S.abierto)cerrar();
}
function montar(op){
  S.op=op||{};css();boton();clearInterval(S.iv);S.iv=setInterval(revisar,1000);revisar();clearInterval(S.ivg);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)revisar();});
}
/* «Avisar a un grupo» (v66): desde la mesa de espera de un juego, el que la armó avisa en un grupo del chat 💬
   («¿Quién se prende?»). Los que tocan «Me prendo» le piden lugar; acá se los va buscando y se los invita solos
   mientras haya lugar.  op = {j, mesa, t, d, libres: () => n, vivo: () => bool, invitar: u => void, ya: u => bool} */
const LL={op:null,iv:0,hasta:0,busy:false};
function cerrarPick(){const x=document.getElementById('mc-pick');if(x)x.remove();}
function llamar(op){
  css();cerrarPick();const C=window.CHAT;
  // (v67) Vino de «Jugar» en un grupo: se le avisa a ese grupo sin preguntar.
  {const gj=C&&C.grupoJuego&&C.grupoJuego();if(gj&&(!gj.j||gj.j===op.j)&&C.grupos().some(g=>g.id===gj.gid)){C.grupoJuegoListo();
    C.llamar(gj.gid,{j:op.j,mesa:op.mesa,t:op.t,d:op.d}).then(g=>{aviso(`📣 Le avisamos a «${g.n}». Los que se prendan entran solos.`);escuchar(op);}).catch(err=>aviso(String(err&&err.message||err)));return;}}
  const G=C&&C.grupos?C.grupos():[];
  const el=document.createElement('div');el.id='mc-pick';el.className='mc-pick';el.setAttribute('role','dialog');el.setAttribute('aria-label','Avisar a un grupo');
  el.innerHTML=`<div class="mc-pick-in"><header><b>📣 Avisar a un grupo</b><button type="button" class="mc-px" aria-label="Cerrar">✕</button></header>
    ${!C?'<p>El chat no está disponible acá.</p>':G.length?`<p class="mc-pn">Les llega «¿Quién se prende?» al grupo. Los que toquen «Me prendo» entran solos a tu mesa mientras haya lugar.</p><div class="mc-pl">${G.map(g=>`<button type="button" data-g="${esc(g.id)}"><span>👥</span><b>${esc(g.n)}</b><small>${g.m.length} personas</small></button>`).join('')}</div>`
      :'<p class="mc-pn">Todavía no estás en ningún grupo. Armá uno en el chat 💬 (👥 Armar un grupo) y volvé.</p><button type="button" class="mc-pchat">Abrir el chat</button>'}</div>`;
  ['pointerdown','touchstart','keydown'].forEach(ev=>el.addEventListener(ev,e=>e.stopPropagation(),{passive:ev!=='keydown'}));
  document.body.appendChild(el);
  el.addEventListener('click',async e=>{
    if(e.target===el||e.target.closest('.mc-px')){cerrarPick();return;}
    if(e.target.closest('.mc-pchat')){cerrarPick();try{C.open();}catch(_){}return;}
    const b=e.target.closest('[data-g]');if(!b||b.disabled)return;b.disabled=true;
    try{const g=await C.llamar(b.dataset.g,{j:op.j,mesa:op.mesa,t:op.t,d:op.d});cerrarPick();aviso(`📣 Le avisaste a «${g.n}». Los que se prendan entran solos.`);escuchar(op);}
    catch(err){b.disabled=false;aviso(String(err&&err.message||err));}
  });
}
function aviso(t){css();const x=document.createElement('div');x.className='mc-burb on';x.style.top='auto';x.style.bottom='calc(90px + env(safe-area-inset-bottom))';x.textContent=t;document.body.appendChild(x);setTimeout(()=>x.remove(),4200);}
function escuchar(op){
  LL.op=op;LL.hasta=Date.now()+30*60e3;clearInterval(LL.iv);
  LL.iv=setInterval(async()=>{
    const o=LL.op;if(!o||Date.now()>LL.hasta){clearInterval(LL.iv);return;}
    let vivo=false;try{vivo=!!o.vivo();}catch(_){}if(!vivo){clearInterval(LL.iv);LL.op=null;return;}
    if(LL.busy||document.hidden)return;let libres=0;try{libres=o.libres();}catch(_){}if(libres<=0)return;
    LL.busy=true;
    try{const r=await window.CHAT.api({accion:'pedidos',mesa:o.mesa});
      for(const p of r.pedidos||[]){let ya=false;try{ya=o.ya&&o.ya(p.de);}catch(_){}if(ya)continue;try{if(o.libres()<=0)break;}catch(_){break;}
        try{o.invitar({usuario:p.de,avatar:p.avatar||'🙂',color:p.color||'#7ce9e5'});aviso(`🙋 ${p.de} se prende: lo invitamos a la mesa.`);}catch(_){}}}
    catch(_){}
    LL.busy=false;
  },3500);
}
// (v67) Aunque el juego no monte el chat de la mesa (UnoAR tiene el suyo), igual se mira si hay que avisar al grupo.
S.ivg=setInterval(()=>{if(!S.op)try{grupoJuegoAuto();}catch(_){}},1000);
window.MESA_CHAT={movible,llamar,montar,espera,recibir,sistema,cargar,vaciar,abrir,cerrar,abierto:()=>S.abierto,limpiar,revisar,mandar,nuevo,minimizar,restaurar,minimizado:j=>!!(REG[j]&&REG[j].min)};
})();


}catch(e){setTimeout(function(){throw e;});}
/* ── 12_novedades.js ── */
try{

/* ───────── Novedades: un cartel por versión, una sola vez ─────────
   · Va en todas las páginas (BloqueAR, PoblAR, EstanciAR, La Gran Pampa, TrucAR) y comparte la marca
     «bloques-novedades» (la última versión que se mostró), así que se ve una vez en el juego que abras primero.
   · grande: true → cartel en el medio con la lista. Si no, un aviso chico abajo que se va solo.
   · Quien abre el juego por primera vez no ve nada (no hay "cambios" para él).
   · Para una versión nueva: agregar arriba {v, grande, titulo, items}. */
(function(){
'use strict';
const LISTA=[
  {v:122,titulo:'Novedades',items:[
    ['🎮','Inicio: los juegos van primero, apenas abrís, y cada miniatura lleva su nombre. Los avisos (cofre, pase, liga, torneo) quedaron debajo.'],
    ['🏡','EstanciAR: al mover o alejar la vista ya no queda media pantalla sin dibujar. En el menú hay una llave «Dibujo» por si en tu compu sigue pesada.']]},
  {v:121,titulo:'Novedades',items:[
    ['🗺️','La Gran Pampa, más fácil de entender: tres pasos al entrar y, arriba del mapa, «👉 Qué hago ahora» te dice siempre el próximo paso.']]},
  {v:120,titulo:'Novedades',items:[
    ['🏃','MarcAR y FortinAR andan más livianos: la niebla (lo que no ves) se dibuja de una forma mucho más barata y se ve igual.']]},
  {v:119,titulo:'Novedades',items:[
    ['🏁','LaberintAR e InvasorAR: desafío con link. Al terminar una partida, «Compartir» le manda a tu amigo la misma partida (mismo laberinto o mismas oleadas) y tus puntos para superar.']]},
  {v:118,titulo:'Novedades',items:[
    ['🧱','BloqueAR en el torneo: tu partida 1, 2, 3… del día trae las mismas piezas que la de tu rival. Gana el que mejor las juega.'],
    ['🏁','BloqueAR: desafío con link. Al terminar una partida, «Compartir» le manda a tu amigo las mismas piezas y tu puntaje para superar.']]},
  {v:117,titulo:'Novedades',items:[
    ['🕷️','SolitARio: un solitario nuevo, la Araña. Diez columnas, dos mazos, de 1 o de 2 palos. Está en «Partida nueva» y en el menú.'],
    ['🏁','BuscaminAR: desafío con link. Al limpiar un potrero, «Compartir» le manda a tu amigo el mismo potrero para ver quién lo hace más rápido.'],
    ['✨','SolitARio: al ganar ya no quedan números encima del cartel.']]},
  {v:116,titulo:'Novedades',items:[
    ['♚','AjedrezAR: «Mate del día». Un problema de mate en 2 por día, el mismo para todos, con pistas y racha. Está en la entrada del juego.'],
    ['⚡','LudAR: «Partida rápida», con 2 fichas por jugador. Dura menos de la mitad.'],
    ['🎱','PoolAR: «Mesa limpia», un reto para jugar solo (embocá las 15 en la menor cantidad de tiros). Y la compu ya no regala la bola 8: ahora Fácil es de verdad más fácil que Normal.']]},
  {v:115,titulo:'Novedades',items:[
    ['🎓','TrucAR: «Mano guiada». Cuatro manos cortas, explicadas paso a paso, para el que nunca jugó. Está en la entrada del juego y en «Cómo se juega».'],
    ['🔁','UnoAR: regla 7-0 (se prende en «Más reglas»). Con un 7 cambiás tus cartas con otro; con un 0, todas las manos pasan al que sigue.'],
    ['🃏','TrucAR: irse al mazo sin tirar ninguna carta y sin envido cantado ahora vale 2, como en el reglamento. Y con el celular acostado ya se puede elegir el envido.']]},
  {v:114,titulo:'Novedades',items:[
    ['🏆','Torneo del fin de semana: cada semana, un juego (TrucAR, BloqueAR o AjedrezAR). Anotate de lunes a jueves desde el Inicio.'],
    ['🗓️','Cuartos el viernes, semis el sábado y final el domingo, en cuadros de 8. No hace falta coincidir con tu rival: cuentan tus 3 mejores partidas del día contra la compu.'],
    ['🎖️','El campeón se lleva oro, un Podio para su estancia y el título «Campeón de torneo».']]},
  {v:113,titulo:'Novedades',items:[
    ['🏆','Liga semanal: jugando a cualquier juego sumás puntos en un grupo de hasta 20. Siete divisiones, de Bronce a Leyenda.'],
    ['⬆️','Cada lunes suben los primeros del grupo y bajan los últimos, y el podio cobra oro. La encontrás en el Inicio.']]},
  {v:112,titulo:'Novedades',items:[
    ['🇦🇷','Calendario argentino: Semana de Mayo, del fútbol, de la Independencia, vacaciones de invierno y de la Tradición. Siete días con una misión y un regalo por día.'],
    ['🎖️','El último día de cada semana trae un adorno para tu estancia y un título para tu perfil.'],
    ['🎄','Arreglo: los adornos grandes del Calendario de Navidad (días 8, 16 y 24) ahora sí llegan a tus Guardados.']]},
  {v:111,titulo:'Novedades',items:[
    ['🏆','La tabla de pagos ahora da premio: al cerrar la semana, oro para los tres primeros pagos y un premio chico para todo pago que llegue a 300 puntos.'],
    ['🎉','Cada tanto va a haber días de premios dobles (oro, pesos o los dos): te avisamos con un cartel al abrir.']]},
  {v:110,titulo:'Novedades',items:[
    ['🏘️','Llegaron los pagos: clubes de hasta 12 con chat propio. Fundá el tuyo o entrá por invitación, en tu estancia › Visitar.'],
    ['🌳','Cada pago tiene su plaza: donen adornos de sus Guardados y ármenla entre todos. Lo que donás sigue siendo tuyo.'],
    ['🏆','Tabla de pagos de la semana: lo que jugás en cualquier juego suma para el tuyo.']]},
  {v:109,titulo:'Novedades',items:[
    ['🃏','En tu estancia, las mesas arrancan solas: apenas se sientan dos, empieza una cuenta corta y la partida se arma con todos los que estén (2, 3, 4… hasta 6).'],
    ['⏳','Si querés esperar a alguien más, el que armó la mesa toca «Esperar». Si se sienta otro, entra también.'],
    ['🎁','Una Mesa de TrucAR de regalo para tu estancia: está en Tienda › Guardados.']]},
  {v:108,titulo:'Novedades',items:[
    ['🟢','En el Inicio: tus amigos conectados a la vista, y arriba un botón para compartir la app.'],
    ['🧉','Regalos entre amigos: convidá un mate por día, o regalá algo de tus Guardados. Está en «Regalos» de tu estancia y al visitar a un amigo.'],
    ['💛','Lista de deseos: marcá hasta 3 cosas que querés; tus amigos las ven al visitarte y te las pueden regalar.'],
    ['🧩','Conjuntos: juntá las cinco piezas de cada uno y cobrá el premio. Están en el Álbum de tu estancia.']]},
  {v:107,titulo:'Novedades',items:[
    ['⭐','Conocer estancias: en «Visitar» están las destacadas de la semana y un botón que te lleva a una al azar.'],
    ['🚫','Silenciar y bloquear: desde el perfil de cualquiera en el chat. El bloqueado no te puede escribir, invitar ni visitar.'],
    ['🛡️','Modo cuidado para la cuenta de un chico: sólo trata con sus amigos y sumar un amigo pide un PIN. Está en el chat, en «Gente y cuidado».'],
    ['📖','En tu libro de visitas podés sacar la firma que no te guste.']]},
  {v:106,titulo:'Novedades',items:[
    ['🎟️','Pase de temporada, gratis: 24 premios por mes. Se avanza terminando partidas de cualquier juego y con las tareas de tu estancia.'],
    ['🧥','Premios del pase: oro, pesos, adornos para la estancia, ponchos que sólo salen ahí y un título para tu perfil.'],
    ['📍','Lo encontrás en el Inicio, en el menú de cada juego y en «Hoy» de tu estancia.']]},
  {v:105,titulo:'Novedades',items:[
    ['🔥','«Hoy» en el Inicio: tu racha, el cofre del día y las tres tareas de tu estancia, a la vista.'],
    ['🧰','Si un día no podés entrar, la racha del cofre te espera un día (una vez por semana).'],
    ['🎹','Música nueva en los juegos de mesa: más alegre, tipo ascensor. La de antes se puede volver a elegir en Sonidos.']]},
  {v:104,titulo:'Novedades',items:[
    ['🧑‍🌾','EstanciAR: tu personaje, las mascotas y las visitas ahora se ven más grandes.']]},
  {v:103,titulo:'Novedades',items:[
    ['🏡','EstanciAR más fluida: con la estancia llena, la cámara y tu personaje se mueven mucho más suave.']]},
  {v:102,titulo:'Novedades',items:[
    ['🗺️','La Gran Pampa: ahora te sumás cualquier día de la semana, hasta el domingo a las 20. El que llega tarde arranca con más leguas, para emparejar.'],
    ['🛡️','Tablas más limpias: un puntaje imposible no entra, y uno que no cierra espera a que lo confirme el administrador. Sin reportes de nadie.'],
    ['📶','Si la planilla está muy ocupada, la app espera un poco más entre consultas en vez de insistir. No se pierde nada.'],
    ['📊','La app cuenta, sin saber quién, cuántas partidas se juegan y se terminan en cada juego, para saber qué mejorar. Se apaga en Vos › Ajustes.']]},
  {v:101,titulo:'Novedades',items:[
    ['🖥️','En la compu, los tableros más grandes: SudokAR y AjedrezAR con todo al costado, y BuscaminAR, SolitARio, LudAR, TrucAR y UnoAR aprovechan la pantalla.'],
    ['📱','Con el teléfono acostado, al elegir cómo jugar el botón «Jugar» queda a la derecha y se ven todas las opciones.'],
    ['🎨','Modo para daltónicos en Vos › Ajustes: colores que se distinguen y una figura en cada color en UnoAR, LudAR y BloqueAR, y el número de cada bola siempre a la vista en PoolAR.'],
    ['🔎','«Letra y botones más grandes» ahora también agranda los botones de la barra y los de jugar.']]},
  {v:100,titulo:'Novedades',items:[
    ['⚡','La app abre al instante: cada juego sale de lo guardado en tu teléfono, sin esperar a internet.'],
    ['📶','Sin señal también se juega: solo, contra la compu y BloqueAR. Lo de tu cuenta se guarda cuando vuelve la señal.'],
    ['🎵','La música de los juegos de mesa viene ahora en «Calma» y los botones suenan más suave. Se cambia en Vos › Ajustes.']]},
  {v:99,titulo:'Navidad de verano',items:[
    ['🎄','Calendario de Navidad: del 1 al 24 de diciembre, una misión chica y un regalo por día. Si te perdés uno, lo recuperás jugando.'],
    ['🎁','Los días 8, 16 y 24 hay un adorno especial para tu estancia.'],
    ['✨','Los juegos se visten de fiesta: guirnalda de luces y, en los de mesa, bichitos de luz. Se apaga en Vos › Ajustes › Temporada.']]},
  {v:98,titulo:'Novedades',items:[
    ['🎸','Música suave en los juegos de mesa. Elegí entre tres, o apagala, en el menú «⋯» de cada juego.'],
    ['🔉','Todos los juegos suenan al mismo volumen: ya no hay que subir y bajar al cambiar de juego.']]},
  {v:97.6,titulo:'Novedades',items:[
    ['🔉','Un toque suave al apretar los botones de los menús. Elegí cómo suena, o apagalo, en Vos › Ajustes.'],
    ['🏆','El fin de partida nuevo también en BloqueAR en línea y en «En contra» de InvasorAR.']]},
  {v:97.5,titulo:'Novedades',items:[
    ['🎨','Íconos propios en menús y botones: se ven igual en todos los teléfonos.'],
    ['🏡','EstanciAR estrena barra de arriba, con la madera y el dorado del campo.']]},
  {v:97,titulo:'Novedades',items:[
    ['🏆','El fin de partida a pantalla completa, con «Compartir», llegó a BloqueAR, PoblAR, FortinAR y MarcAR.'],
    ['🧭','La misma barra de arriba en toda la app: volver, chat, ayuda y menú siempre en el mismo lugar.'],
    ['🎱','PoolAR y La Gran Pampa arrancan como los demás juegos; la ayuda queda en el «?».']]},
  {v:96,grande:true,titulo:'Novedades',items:[
    ['🏆','Fin de partida nuevo: el resultado a pantalla completa, igual en todos los juegos.'],
    ['📤','«Compartir» arma una imagen con tu resultado para mandar por donde quieras.'],
    ['🏁','SudokAR y SolitARio: el link desafía a un amigo a jugar lo mismo y compara los tiempos.']]},
  {v:95,titulo:'Novedades',items:[
    ['🔎','Letra más grande en los marcadores y rótulos chicos de toda la app.'],
    ['💬','Mensajes más claros cuando algo no conecta, y «por el rango» en lugar de «ranked».']]},
  {v:94,titulo:'Novedades',items:[
    ['👓','Arreglado: al terminar SudokAR, BuscaminAR, SolitARio y LudAR ya se leen el tiempo, los récords y los puestos.'],
    ['🗺️','EstanciAR: el botón del mapa ya no tapa la tienda ni los pedidos, y en las visitas nada se encima.']]},
  {v:93,grande:true,titulo:'Novedades',items:[
    ['🎮','Inicio nuevo: los juegos primero. «Seguí jugando» con el dibujo grande, tus juegos y todos los juegos con filtros.'],
    ['💬','Amigos y charlas, en el botón de charla de arriba (con un puntito cuando te escriben).'],
    ['🧭','Abajo quedan tres lugares: Juegos, Estancia y Vos.']]},
  {v:92,grande:true,titulo:'Novedades',items:[
    ['💬','El chat es igual en todos lados, con la cara nueva: en el Inicio, en cada juego y en la mesa.'],
    ['🎚️','Configuración de cada juego rediseñada: todo agrupado, a la vista y con «Jugar así». «Cómo se juega» queda en el «?».'],
    ['🤠','EstanciAR: los gestos ahora se ven (saludar, bailar, mate…), tocar a alguien responde, y todo se mueve más fluido.'],
    ['🎯','MarcAR: tu vida y tus balas van alrededor de tu personaje (se cambia en Ajustes).']]},
  {v:91,titulo:'Novedades',items:[
    ['⭐','Tus favoritos y lo que cambiás pasan enseguida a tus otros aparatos (antes podía tardar hasta que volvías a abrir la app).'],
    ['👆','Arreglado: en el celular ya se puede deslizar la lista para elegir tus juegos favoritos.']]},
  {v:90,grande:true,titulo:'Novedades',items:[
    ['💙','Vuelve el azul: es el color de la app. Si te gustaba el verde, lo elegís en Vos › Ajustes › Color.'],
    ['▶️','Los juegos abren simple: un «Jugar» grande con lo último que elegiste. Todo lo demás está en «Más opciones».'],
    ['⭐','Tus juegos favoritos arriba de todo en el Inicio: tocá la ☆ de cualquier juego para fijarlo.'],
    ['🔥','Racha en cada juego y racha de la app, a la vista. En las tablas se ve la racha de cada uno.'],
    ['🖥️','En la compu, una pantalla pensada para la compu: menú al costado y todo más a mano.'],
    ['🏆','MarcAR y FortinAR estrenan logros y retos de la semana.']]},
  {v:89,grande:true,titulo:'Novedades',items:[
    ['🌅','Cara nueva: un Inicio con lo de hoy, tu estancia, «Seguí jugando» y tus amigos, y abajo las pestañas Inicio, Juegos, Gente y Vos.'],
    ['🧉','Todos los juegos con la misma cabecera, letra más clara, «Cómo se juega» en 3 pasos y un volumen general.'],
    ['🗺️','EstanciAR: mapita de todo tu campo con lo que está pendiente; tocás un punto y vas ahí.'],
    ['👋','Gente: amigos en línea, charlas y buscar gente en un solo lugar. En Vos: lo que tenés, logros y Ajustes ordenados.'],
    ['🎄','Para diciembre, la app se viste de Navidad de verano (se apaga en Vos › Ajustes).']]},
  {v:88,grande:true,titulo:'Novedades',items:[
    ['🧹','Gran revisión: arreglamos más de cien cosas en todos los juegos, sobre todo en el celular. Los avisos ya no te roban el toque.'],
    ['🌾','Tu estancia se ve como un solo campo: pasto de verdad, pampa alrededor, luciérnagas de noche y anda más fluida con todo puesto.'],
    ['💰','Economía pareja: el oro se gana igual en todos los juegos, los topes son por cuenta, hay obras del pueblo para invertir y se puede cambiar pesos por oro.'],
    ['🏰','FortinAR: la compu ahora tumba fortines y respeta el nivel, ya no se gana quedándose quieto, y aparece en Tablas y Logros.'],
    ['🎯','MarcAR: volver a una partida en línea funciona, cambio de lado a la mitad, ayuda corta y partidas en «Normal» por defecto.'],
    ['🌀','LaberintAR estrena 5 laberintos propios.']]},
  {v:87,grande:true,titulo:'Novedades',items:[
    ['🏰','FortinAR: cuatro facciones nuevas (Guardias de la Frontera, Milicias de la Confederación, Montoneras del Interior y Comerciantes del Litoral), el modo Express y partidas de 3 y 4 jugadores, todos contra todos o 2 contra 2, también en línea.'],
    ['🗺️','La Gran Pampa cambia cada semana: forma del mapa distinta, parajes nuevos (pueblo, pulpería, tapera, vado), una regla de la semana, tres objetivos y la Gaceta del día.'],
    ['🧟','MarcAR Zombis: El Ingenio, un mapa nuevo con luz, trampas y la Fragua; ventanas con tablas para tapar; la Noche del Familiar; y tabla de récords.'],
    ['🎯','MarcAR: compras arregladas, más balas que se reponen en la base, flash más fuerte, palanca más fina, vida y balas arriba en el celular, pasos nuevos y bots con más estrategia (misma puntería).'],
    ['🐄','EstanciAR: los animales vuelven a moverse, el piano vuelve a abrir el teclado, la cama y muchos muebles quedaron bien orientados y ahora se puede girar también afuera.']]},
  {v:86,grande:true,titulo:'Novedades',items:[
    ['🏰','FortinAR crece: 4 etapas para avanzar, el modo Conquista para partidas largas, y ya se juega en línea contra un amigo. El Asalto ahora se gana peleando, y la compu juega limpio según el nivel.'],
    ['🖱️','FortinAR más cómodo: el mapa se mueve con los bordes, las flechas o arrastrando; la tropa sigue elegida después de cada orden; grupos con Ctrl+número y un panel más chico en el celular.'],
    ['🧟','MarcAR: llegó el modo Zombis por oleadas para jugar de a 1 a 4, cuatro mapas nuevos, partidas Competitivas y sonidos más reales (¡la recarga suena a recarga!).'],
    ['🎨','EstanciAR con los dibujos nuevos de la biblia y mejor perspectiva: cercos y caminos que empalman, giros dibujados, mascotas en 4 vistas y pisos y paredes nuevos.'],
    ['🖼️','Miniaturas nuevas en el menú de juegos.']]},
  {v:85,grande:true,titulo:'Novedades',items:[
    ['🏰','Juego nuevo: FortinAR. Armá tu fortín, juntá recursos, entrená tu gente y tomá los puestos en el modo Asalto contra la compu.'],
    ['🎨','EstanciAR con dibujos nuevos: muebles, ropa, jardín, Navidad, premios y juegos. Tienda nueva donde también podés vender, gestos de verdad y el muro de logros en tu casa.'],
    ['🪑','Las mesas de la estancia arman la partida solas con todos los que están sentados, hasta de a 6 y por equipos.'],
    ['🎯','MarcAR: vuelve el disparo deslizando la palanca, el personaje camina de verdad, minimapa, armas en el piso, elegís bando con amigos y bots más justos.'],
    ['🧹','Menús más simples en todos los juegos (lo avanzado va en «Más reglas») y un botón para apagar las animaciones.']]},
  {v:84,grande:true,titulo:'Novedades',items:[
    ['🎯','MarcAR: llegaron Muerte por equipos, Todos contra todos y Captura la bandera, con 15 mapas. Y se juega mejor: palanca para mirar y botón para disparar, mira clara, humo que tapa, armas que se levantan y más sangre.'],
    ['🏘️','PoblAR renovado: el mapa ocupa toda la pantalla y se mueve con los dedos; en la compu, panel fijo a la derecha.'],
    ['🎁','EstanciAR: 139 objetos nuevos, de temporada (¡Navidad!) y con oro; editor de tu gaucho estilo Mii y el Pomberito que roba y hay que atraparlo.'],
    ['📱','Todo más ordenado en el celular, el Sudoku con un modo notas inconfundible y el Truco que reparte boca arriba.']]},
  {v:83,grande:true,titulo:'Novedades',items:[
    ['🎯','¡Juego nuevo! MarcAR: policías contra terroristas desde arriba. Bomba en Estación Vieja y Carrera de armas, contra la compu o en línea con amigos.'],
    ['👾','InvasorAR con más tensión (música que se acelera, alarma y latidos) y un Versus donde le mandás ataques al otro.'],
    ['🏡','EstanciAR: gestos, mesas y arcades para jugar juntos sin aceptar, ventana flotante, cadenas de producción, Liga del Caudillo y decenas de prendas y objetos nuevos.'],
    ['✨','Animaciones y festejos nuevos en toda la app, y la cara de tu gaucho en las mesas.'],
    ['🗺️','La Gran Pampa avisa los eventos con una píldora chiquita, una sola vez, y si te desafían te enterás enseguida.']]},
  {v:82,grande:true,titulo:'Novedades',items:[
    ['🏚️','EstanciAR: el Galpón junta pesos por hora — entrá a cobrarlo antes de que se llene.'],
    ['🧑‍🌾','Ahora todos ven la cara de tu gaucho, y los que visitan tu estancia ven tu título de «Tu camino».'],
    ['🔥','Tus rachas viajan con tu cuenta, y desde el chat podés invitar con un link a cualquier juego.'],
    ['👾','InvasorAR en línea: si se corta el otro, seguís jugando, y podés volver a la partida.'],
    ['👥','Las partidas en el mismo aparato se guardan si cerrás la app.']]},
  {v:81,grande:true,titulo:'Novedades',items:[
    ['👥','Jugá con amigos en el mismo aparato: Ajedrez, Pool, LudAR, UnoAR, PoblAR y TrucAR de a dos.'],
    ['🤖','La compu ahora juega según el nivel que elegís: Normal es un rival parejo, no un campeón.'],
    ['🔗','Invitá con un link por WhatsApp, y al terminar ves el ranking: tu puesto, tus amigos y cuánto te falta.'],
    ['🔥','Rachas de días seguidos y de partidas ganadas, y sudokus del día más accesibles.'],
    ['🏡','EstanciAR: «Tu camino» de Granjero o Caudillo con rangos, maestrías y premios; defensas nuevas, revancha, piano para tocar, asientos para varios y la plata más segura.'],
    ['🗺️','La Gran Pampa: te avisa cuando te desafían y cuando hay eventos, la ruleta abre al toque y varía más.'],
    ['💬','Los avisos ya no tapan la partida.']]},
  {v:80,grande:false,titulo:'Novedades',items:[
    ['👾','InvasorAR ocupa toda la pantalla del celular: el marcador arriba y abajo una franja para el dedo.'],
    ['🗺️','La Gran Pampa: la inscripción ahora cierra el martes a las 20, y cuando termina una semana te avisa quién ganó.']]},
  {v:79,grande:false,titulo:'Novedades',items:[
    ['⚔️','La Gran Pampa: los cruces ahora se pelean con juegos cortos y arcade: BloqueAR, InvasorAR a dos vidas, TrucAR, UnoAR y BuscaminAR contra reloj.']]},
  {v:78,grande:false,titulo:'Novedades',items:[
    ['🌾','EstanciAR: la granja da el doble — cultivos, animales y talleres pagan mucho más que antes.']]},
  {v:77,grande:true,titulo:'Novedades',items:[
    ['🎵','Jugar ya no corta la música de otras apps del celular.'],
    ['🔁','El sudoku, el solitario y el buscaminas del día siguen en otro aparato donde los dejaste. Y si te cortás de una partida, aparece «Volver» o «Abandonar»; si se va el que lleva la mesa, la partida sigue.'],
    ['🟢','Te avisa chiquito cuando se conecta un amigo y cuántos mensajes recibiste al terminar. Ves a tus amigos conectados desde cualquier juego, y podés usar la cara de tu gaucho como foto.'],
    ['👾','InvasorAR: Infinito, Historia de 100 niveles, de a dos con un amigo y el modo En contra, donde uno arma las oleadas y el otro se defiende.'],
    ['🎱','PoolAR: si no entra nada al romper, se sigue jugando, y la 8 va al agujero opuesto a tu última bola, sin ayuda.'],
    ['🏡','EstanciAR: jugás sin salir de la estancia, mirás las partidas de tus amigos, la mascota es mucho más jugable, mejoras que se notan, mochila con post-its, más caras y peinados, e invitar amigos a tu estancia.'],
    ['🗺️','La Gran Pampa avisa en su tarjeta cuando hay noticias.']]},
  {v:76,grande:true,titulo:'Novedades',items:[
    ['⚡','Por dentro, la app ahora le pregunta mucho menos a la planilla: más estable con mucha gente conectada, conexiones a las mesas más rápidas y los cambios de tu estancia llegan antes al otro aparato.'],
    ['🧹','Los mensajes viejos del chat se van limpiando solos; tus partidas, récords, rankings y tu estancia quedan como estaban.']]},
  {v:75,grande:true,titulo:'Novedades',items:[
    ['🐶','EstanciAR: la mascota ya no se muere por abrir la estancia en un aparato con datos viejos, y si se te murió por ese error, podés revivirla desde su ficha.'],
    ['💰','El oro ganado en un aparato ahora llega siempre al otro.'],
    ['🔔','Los avisos se van solos a los pocos segundos o al tocarlos, y ya no se amontonan.'],
    ['🐤','LaberintAR en el celular se maneja deslizando el dedo en cualquier parte de la pantalla.'],
    ['👾','InvasorAR sin barra abajo: arrastrá en cualquier parte. Y ahora Fácil, Normal y Experto se notan de verdad, cada una con su récord.']]},
  {v:74,grande:true,titulo:'Novedades',items:[
    ['🐤','LaberintAR rehecho: estilo maquinita, mucho más rápido y ágil, doblás al toque en las esquinas y 5 laberintos nuevos llenos de escapes.'],
    ['👾','InvasorAR rehecho: nave ágil, disparo seco, explosiones, rachas ×8, enemigos y poderes nuevos y oleadas cortas. ¡Otra!'],
    ['💬','El chat de la mesa ahora es chiquito, se minimiza a una barrita con los mensajes arriba y lo movés por toda la pantalla.'],
    ['🗺️','La Gran Pampa: el juego del cruce se sortea — salen 3, tachás uno y la suerte elige — y la Guardia también se sortea.'],
    ['🏡','EstanciAR: las luces iluminan de noche, mucha más ropa y caras para tu personaje, la ropa de las mascotas nueva y un botón para entrar a la casa. Y de vez en cuando, de noche, anda el Pomberito…'],
    ['🐎','EstanciAR: arreglamos la casa y la mascota que no se sincronizaban, y las cosas que dejaban de verse.'],
    ['🧩','Buscaminas Experto entra en el celular, PoblAR muestra la meta real y cuántas piezas te quedan, y en el pool la bola que define ya no tiene ayuda de más.']]},
  {v:73,grande:true,titulo:'Novedades',items:[
    ['🐤','LaberintAR en Arcade: juntá las semillas, escapale al zorro, la lechuza, el tero y el peludo, y con un mate dales vuelta la persecución. 15 mapas, campaña con estrellas y el laberinto del día.'],
    ['👾','InvasorAR en Arcade: frená las oleadas y los jefes, rompé y cuidá tus refugios, y desafiá a un amigo a un duelo en línea con las mismas oleadas. Y el desafío del día.'],
    ['🕹️','Los dos dan oro, leguas, logros y apariencias, y en EstanciAR hay un arcade de cada uno para poner en tu casa o en el patio.']]},
  {v:72,grande:true,titulo:'Novedades',items:[
    ['🃏','Las cartas ahora viajan y se apoyan en la mesa en TrucAR y UnoAR (también en la compu): ves quién jugó qué.'],
    ['💬','El chat de la mesa se puede arrastrar a otro lugar en todos los juegos, y cada juego tiene «🎨 Apariencia» a mano (por ejemplo, los tacos del pool).'],
    ['🎱','PoolAR: la bola en mano sólo cuando corresponde, el taco del otro se ve fluido y en la compu los controles van todos juntos al costado.'],
    ['🏡','EstanciAR: entrá a la casa de tus amigos, Ropero al tocar tu personaje, mudá la casa, baúl a mano al decorar, tienda más clara y 79 cosas nuevas. La huerta crece a la vista y la mascota se sincroniza bien.'],
    ['🐎','EstanciAR: en el malón, arrastrar mueve el mapa y un toque pone un gaucho. Y los precios de muebles y pisos ahora van con el resto de la estancia.'],
    ['🗺️','La Gran Pampa: cruces con PoolAR, LudAR, PoblAR y solitarios contra reloj, la Guardia para defender aunque no estés y el Refuerzo de un amigo.']]},
  {v:71,grande:true,titulo:'Novedades',items:[
    ['🎱','PoolAR: la mesa se ve más grande en el celular y en la compu el clic fija la puntería justo donde apuntabas.'],
    ['🎲','LudAR: el dado rueda bien a la vista y ya podés unirte a la mesa de un amigo aunque tengas la tuya abierta (también en UnoAR y PoolAR).'],
    ['🏘️','PoblAR: el historial de movimientos ya no muestra el numerito.'],
    ['🐦','EstanciAR: sonido de campo nuevo, más suave, como el de La Gran Pampa.']]},
  {v:70,grande:true,titulo:'Novedades',items:[
    ['🎱','PoolAR, en la sección nueva Casuales: Bola 8, Bola 9, Bola 10, Carambola y Tres bandas, contra la compu o en línea mano a mano y en Dobles 2 contra 2.'],
    ['💣','BuscaminAR en Solitarios: todos los tableros se resuelven con lógica, sin adivinar nunca. Y el buscaminas del día, igual para todos.'],
    ['🎲','LudAR en De mesa: de 2 a 4, contra la compu o con amigos, con equipos y reglas a tu gusto.'],
    ['💰','Llegó el oro: lo ganás jugando a todos los juegos (más contra personas) y subiendo de nivel, y lo gastás en apariencias, títulos y cosas especiales.'],
    ['🏆','Tablas a medida en cada juego, el Sudoku y el Solitario del día con ranking del día y de la semana, la Mano del día de UnoAR y tus partidas ganadas en el perfil.'],
    ['🗺️','La Gran Pampa: leguas más justas (contra personas valen más y perder sin pelear no da) y nuevas formas de ganarlas con los del día y los retos de la semana.']]},
  {v:69,grande:true,titulo:'Novedades',items:[
    ['🏡','EstanciAR con diseño nuevo, Píxel Suave: tu gaucho o gaucha (elegís género y silueta, sin bloquear ropa), animales con sus cuatro vistas, mesas con dos asientos, hamaca, mecedora y columpio.'],
    ['🛋️','Entrá a tu casa: decorala con pisos, paredes y muebles, y recibí a tus amigos adentro. En la mesa de ajedrez, «Jugar con» quien te esté visitando.'],
    ['🕊️','EstanciAR: modo pacífico (sin malones ni La Gran Pampa) o campo abierto. Lo cambiás tocando el chip de arriba.'],
    ['🗺️','La Gran Pampa estratégica: parajes de 1 a 5 ⭐, fortines, eventos de 24 h (tropilla salvaje, feria, tormenta, remate) y cruces que se juegan con BloqueAR, TrucAR, UnoAR o AjedrezAR.'],
    ['🏅','Medallas en tu perfil y premios para tu estancia al cerrar cada semana de La Gran Pampa.']]},
  {v:68,grande:true,titulo:'Novedades',items:[
    ['🏘️','PoblAR con diseño nuevo: el tablero ocupa la pantalla, en la compu con panel al costado, y «Movimientos de la mesa» muestra cada tirada y lo que recibió cada uno, con la cuenta de cuántas veces salió cada número.'],
    ['🤝','Agregá amigos con ＋👤 en la lista Global; la otra persona acepta. Y «Tu campo» quedó arriba de todo en el menú.'],
    ['🐎','EstanciAR: día y noche, lluvia y viento, sonido de campo, el alcance de tus defensas a la vista y un tope de gauchos por malón. Cuidá a tu mascota: si la descuidás mucho, se muere.'],
    ['🗺️','La Gran Pampa: te sumás hasta el martes a las 12, las fronteras se ven claras y tocando las leguas ves cómo ganar más.']]},
  {v:67,grande:true,titulo:'Novedades',items:[
    ['🗂️','Menú de juegos ordenado por secciones (Arcade, De mesa, De cartas, Solitarios, Tu campo). Ordenalos a tu gusto con ↕ y mirá cuántos pueden jugar y cuántos están jugando ahora.'],
    ['🤝','Amigos: mandá solicitudes y tené tu lista. Abajo ves amigos y gente conectada. En el chat, pestañas Charlas, Amigos y Global, y emojis 😊.'],
    ['🤖','La compu ahora tiene nombre, juega más como una persona y no ve tus cartas. Respeta el nivel que elegís.'],
    ['📱','Si salís un momento a contestar un WhatsApp, la partida te espera.'],
    ['🃏','TrucAR: con flor o sin flor, el anotador para jugar con cartas de verdad, animaciones y sonidos nuevos.'],
    ['🏘️','PoblAR: la compu ya no te llena de propuestas, en 1 contra 1 se juega a 15 y se descarta con 10 o más, y podés pausar una partida en línea y seguirla otro día.'],
    ['🎴','UnoAR: elegís las reglas también en línea (apilar +2/+4, terminar con especial) y hay animaciones y sonidos nuevos.'],
    ['🧩','SudokAR con sudokus de verdad (del banco público Sudoku Exchange) y las ayudas apagadas de entrada. SolitARio: repartos más naturales y deshacer no cuenta.'],
    ['🐎','EstanciAR: la plata ya no se duplica entre dispositivos, un cultivo distinto en cada parcela, historial del chat de globitos y dos juegos nuevos: Arreo y Pesca.'],
    ['🗺️','La Gran Pampa: un paraje en disputa no rinde hasta que se resuelve. AjedrezAR: un solo aviso por partida distendida y piezas que se mueven con animación.']]},
  {v:66,grande:true,titulo:'Novedades',items:[
    ['💬','Chat de la mesa en todos los juegos en línea (en TrucAR por equipos, también sólo con tu equipo). Y en el chat 💬 podés armar grupos con tus amigos.'],
    ['🤝','PoblAR: contraofertas. Si te proponen un cambio, podés devolver otro; y de a 3 o 4, ofrecer a todos y elegir con quién cerrar.'],
    ['🏡','EstanciAR: botón «Visitar» para entrar a la estancia de tus amigos y charlar con globitos.'],
    ['💡','SolitARio: la pista ahora te muestra qué mover y adónde (o que robes del mazo).']]},
  {v:65,grande:true,titulo:'Novedades',items:[
    ['🎲','PoblAR: dados parejos. Los números salen en la proporción justa (el 6 y el 8 son los más comunes) y no hay rachas raras del mismo número.'],
    ['🎴','UnoAR: reparto parejo, ya no te tocan manos casi todas del mismo color.'],
    ['🐎','EstanciAR: las cosas cuestan más y se gana menos: progresar lleva su esfuerzo. Lo que ya tenés queda igual.']]},
  {v:64,grande:true,titulo:'Novedades',items:[
    ['🎨','PoblAR: cada jugador tiene su color, el mismo en todos los celulares. Lo elegís al armar la partida.'],
    ['🧭','PoblAR: el tablero ya no se gira, y los avisos aparecen abajo del tablero sin taparlo.'],
    ['🛠️','PoblAR: si no podés construir, te dice por qué; y un cambio que llega tarde ya no deja a nadie con recursos en negativo.']]},
  {v:63,grande:true,titulo:'Novedades',items:[
    ['♟️','Nuevo: AjedrezAR. Con reloj (bala, blitz, rápida), sin reloj o distendido: cada uno mueve cuando puede, te avisa por el chat cuando te toca y podés tener varias partidas a la vez.'],
    ['📌','Fijá tus juegos favoritos arriba de todo (📌 Favoritos o mantené apretado un juego).'],
    ['☁️','Todo tu progreso se guarda en tu cuenta: niveles, logros, partidas guardadas y récords. Seguís en otro celu o en la compu.'],
    ['📶','Si a alguien se le corta la conexión, la partida lo espera un minuto (la compu lo cubre si hace falta) y vuelve a su lugar.'],
    ['💬','Chat: podés borrar una conversación, y se arregló el chat «null» (si un mensaje no sale, queda con «Reintentar»).'],
    ['🐎','EstanciAR: ahora mejorás el gallinero, el tambo, el molino y todo hasta nivel 5. Los precios se ajustaron para que dure más (tu plata y lo que tenés quedan igual).'],
    ['🗺️','La Gran Pampa: te sumás sólo lunes o martes; si nadie se sumó, esa semana no se juega.']]},
  {v:62,grande:true,titulo:'Novedades',items:[
    ['🧩','Nueva sección «Solitarios» para jugar solo: SudokAR (4 dificultades y el sudoku del día) y SolitARio (con solución, de a 1 o de a 3).'],
    ['📨','Las invitaciones quedan en el chat: si no la viste a tiempo, entrás mientras el otro siga esperando. Y las podés cancelar en todos los juegos.'],
    ['🏡','EstanciAR: se guarda en tu cuenta, así que lo que armás en la compu aparece en el celu.'],
    ['💬','EstanciAR: visitá la estancia de un amigo en vivo: caminás con tu personaje, chatean con globitos y usan el fogón, la hamaca o el tablado para bailar.'],
    ['🎴','UnoAR: te dice por qué no podés tirar una carta, y hay una regla nueva: «Terminar con especial: Sí o No». Y se arregló el táctil que a veces se trababa en UnoAR y TrucAR.']]},
  {v:61,grande:true,titulo:'Novedades',items:[
    ['🃏','TrucAR de a 2, 4 o 6, en dos equipos: contra la compu o con amigos, con señas entre compañeros.'],
    ['🐎','EstanciAR: tu gauchito camina por el campo y lo vestís como quieras. Ampliá el terreno, hay muchas cosas nuevas en la tienda, pedidos de los vecinos, cofre del día, visitas y feria el fin de semana.'],
    ['🐶','EstanciAR: comprá una mascota (perro, gato, carpincho, mulita o ñandú). Tocala para darle de comer, bañarla, jugar y hacerla dormir.'],
    ['🗺️','La Gran Pampa: cada semana arrancás con 5 leguas. Los terrenos se distinguen mejor y cada uno sirve para algo: la laguna riega la pastura, desde la sierra llegás más lejos y el monte cuesta más desafiarlo.'],
    ['📲','El QR y el enlace para pasarle la app a alguien abren el menú de juegos.']]},
  {v:60,grande:true,titulo:'Novedades',items:[
    ['🏅','Logros en todos los juegos: TrucAR, UnoAR, PoblAR, EstanciAR y La Gran Pampa. Y BloqueAR suma muchas medallas nuevas.'],
    ['🎯','Retos de la semana: 3 por juego, los mismos para todos. Cambian el lunes y dan XP y pesos para tu estancia.'],
    ['🎨','Apariencias para destrabar: paños y dorsos en TrucAR y UnoAR, el mar de PoblAR y bloques nuevos en BloqueAR.'],
    ['🏆','Tablas de cada juego (☰ › Tablas): quién va primero en rango, en nivel y en logros.'],
    ['🎴','UnoAR: el «¡UNO!» se canta sólo cuando de verdad podés quedarte con una carta.']]},
  {v:59,grande:true,titulo:'Novedades',items:[
    ['🏘️','PoblAR de a 2, 3 o 4: contra la compu o en línea, con una mesa donde invitás a varios amigos (los lugares vacíos los juega la compu). Con 3 o 4 se juega a 10 puntos.'],
    ['🤠','Con varios jugadores, cuando sale 7 cada uno elige qué descartar, y el cuatrero te deja elegir a quién robarle.'],
    ['👆','PoblAR responde mejor al tacto: los botones ya no quedan corridos y no se hace zoom solo.']]},
  // todos: el resumen completo; lo ven todos (también los que recién llegan o todavía no se crearon la cuenta).
  {v:58,grande:true,todos:true,titulo:'Todo lo que hay',items:[
    ['🎮','Juegos: BloqueAR, PoblAR, TrucAR (de a 2, 4 o 6), UnoAR, AjedrezAR y los solitarios SudokAR y SolitARio, de 2 a 6 jugadores con chat de la mesa. Abajo, «Tu campo»: EstanciAR y La Gran Pampa.'],
    ['👤','Creá tu cuenta gratis, con un nombre y un PIN: jugás en línea con tus amigos, cargás récords, entrás a La Gran Pampa y llevás tu progreso a otro celular.'],
    ['💬','Chat con tus amigos (el botón 💬 de arriba): ahora alcanza con la cuenta, ya no hace falta ingresar el PIN.'],
    ['👥','«Gente»: ves a todos, su perfil y sus rangos, les escribís o los invitás a jugar.'],
    ['🏅','Rangos y niveles en cada juego: jugá ranked (contra la compu o con amigos) para subir. Cada juego tiene logros, 3 retos por semana y apariencias para destrabar.'],
    ['🏆','Tablas de cada juego (☰ › Tablas): mirá quién va primero en rango, nivel y logros.'],
    ['🚩','La Gran Pampa: cada lunes un mapa nuevo con los que se suman (lunes o martes). Lo que ganás en partidas ranked te da leguas para crecer.'],
    ['🐎','EstanciAR: tu gauchito, tu mascota, sembrá, criá animales, ampliá el campo, cumplí pedidos de los vecinos y salí de malón.'],
    ['⚔️','BloqueAR: el versus es más parejo (las líneas que te mandan avisan antes de entrar), el tutorial está en el medio y explica cada gesto, y los bloques vienen en Ladrillo.'],
    ['🏘️','PoblAR: ahora de a 2, 3 o 4, contra la compu o en línea con amigos. Y el juego te cuenta lo que te hace el otro: el cuatrero camina, la carta que te sacan vuela y la carta que juega aparece sobre el tablero.'],
    ['📱','Anda mejor en el celular: menos memoria, gráficos livianos de entrada y el sonido se pausa cuando salís del juego.']]},
  {v:57,grande:true,titulo:'Novedades',items:[
    ['⚔️','Versus más parejo: las líneas que te mandan tardan unos segundos en entrar (la barra se pone naranja) y las podés atajar haciendo líneas. Cuatro líneas mandan 3.'],
    ['🎮','Al armar una partida en línea elegís a la vista: Versus o Por puntaje.'],
    ['💬','Los mensajes y las invitaciones llegan más rápido.'],
    ['🖥️','BloqueAR arranca con gráficos livianos (anda mejor en el celular). Se cambian en Ajustes › Gráficos.'],
    ['🎵','En línea suena Techno oscuro.'],
    ['🃏','TrucAR: al terminar la mano ya no se ven las cartas que el otro no tiró.'],
    ['🐎','EstanciAR: los malones se pueden ver a ×2, hay tapias para defender la estancia y en un malón también te llevás lo que estaba listo para juntar.'],
    ['🚩','La Gran Pampa: malones parejos. Tu estancia defiende al menos como una del nivel del que ataca, y si te sacan un paraje con un malón lo podés recuperar con un relámpago (gratis una vez por semana).'],
    ['🏘️','PoblAR: siempre se ve quién tiene el camino más largo y la tropilla. Y si te roban, te llevan un recurso o te descartan con un 7, te sale un aviso que explica qué pasó.']]},
  {v:56,grande:true,titulo:'Novedades',items:[
    ['📱','Arreglamos una pérdida de memoria de la música que crecía en partidas largas y duelos. Probablemente era lo que reiniciaba el juego con la pantalla en blanco: si te vuelve a pasar, avisanos.'],
    ['👥','Nuevo botón «Gente» en el menú de juegos: ves a todos, su perfil, les escribís o los invitás a jugar. Desde ahí también está la tabla.'],
    ['👤','«Mi cuenta» tiene su propio lugar: tu avatar, tu nivel y el rango de cada juego, sin abrir BloqueAR.'],
    ['🚩','La Gran Pampa: ahora te sumás a la semana (lunes o martes) y el mapa se arma según cuántos se suman. Las leguas salen sólo de partidas ranked.'],
    ['🔁','Revancha en línea (PoblAR y TrucAR): arranca cuando los dos dicen que sí.'],
    ['🎮','Al aceptar una invitación entrás directo a la partida, estés donde estés.'],
    ['🃏','TrucAR: al cerrar las reglas te ofrece empezar una partida.'],
    ['🎓','El tutorial de BloqueAR enseña a bajar la pieza más rápido.']]},
  {v:55,grande:true,titulo:'Novedades',items:[
    ['👤','Crear cuenta y entrar ahora tienen su propia ventana, con «Soy nuevo» y «Ya tengo cuenta».'],
    ['🏅','En el menú de juegos se ve sólo tu rango general: tocalo para ver el de cada juego. Y cada juego muestra su rango en su menú.'],
    ['🧱','Retos de BloqueAR: si te arrepentís, tocá «No, jugar normal» y jugás sin el reto.'],
    ['🃏','TrucAR: la mesa se acomoda a cada pantalla y las cartas ya no se salen del paño.'],
    ['🎮','El botón para volver a los juegos ahora dice «Juegos».'],
    ['🗺️','La Gran Pampa: las fichas de arriba (leguas, puesto y reloj) ya entran en los celulares chicos.'],
    ['📱','Si BloqueAR se cierra de golpe en tu celular, al volver pasa solo a gráficos livianos.']]},
];
const K='bloques-novedades';
const ls={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(_){}}};
const ULT=LISTA[0].v;
function esNuevo(){
  // Nada guardado de ningún juego: es la primera vez que entra.
  try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k!==K&&k!=='bloques-nv-force'&&/^(bloques-|poblar-|estancia-|pampa-|truco-)/.test(k))return false;}}catch(_){return false;}
  return true;
}
// Se mira al cargar el script (en el <head>), antes de que la página guarde sus cosas.
const NUEVO=esNuevo();
function pendientes(){
  const visto=Number(ls.get(K)||0),ps=LISTA.filter(n=>n.v>visto),todo=ps.find(n=>n.todos);
  if(todo)return [todo];                                   // el resumen completo reemplaza a los anteriores
  if(!visto&&NUEVO){ls.set(K,String(ULT));return [];}
  return ps;
}
const CSS=`.nv-scrim{position:fixed;inset:0;z-index:2147483000;background:#05080ee6;display:flex;align-items:center;justify-content:center;padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));font:500 15px/1.45 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#f4f7fe;-webkit-text-size-adjust:100%}
.nv-card{width:min(420px,100%);max-height:100%;overflow:auto;background:#141e2c;border:1px solid #283345;border-radius:20px;padding:22px 18px 16px;box-shadow:0 20px 60px #0009}
.nv-card h2{margin:0 0 2px;font-size:22px;line-height:1.2}
.nv-card .nv-v{margin:0 0 14px;color:#93a1b6;font-size:13px}
.nv-card ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
.nv-card li{display:flex;gap:12px;align-items:flex-start}
.nv-card li i{font-style:normal;font-size:20px;line-height:1.2;width:26px;flex:none;text-align:center}
.nv-card button{margin-top:18px;width:100%;min-height:50px;border:0;border-radius:14px;background:#7ce9e5;color:#06221f;font:800 16px system-ui,-apple-system,sans-serif;cursor:pointer}
.nv-pie{position:sticky;bottom:-16px;margin:0 -18px -16px;padding:4px 18px 16px;background:linear-gradient(#141e2c00,#141e2c 18px)}
.nv-card button.nv-alt{margin-top:8px;background:none;color:#cfe;border:1px solid #3a4a60;min-height:44px;font-weight:700}
.nv-card button:focus-visible,.nv-toast:focus-visible{outline:3px solid #fff;outline-offset:2px}
.nv-toast{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483000;max-width:min(420px,calc(100% - 24px));display:flex;gap:10px;align-items:center;padding:11px 14px;border-radius:14px;background:#141e2cf2;border:1px solid #283345;color:#f4f7fe;font:600 13.5px/1.35 system-ui,-apple-system,sans-serif;box-shadow:0 10px 30px #0008;cursor:pointer;text-align:left}
.nv-toast small{display:block;color:#93a1b6;font-weight:500}
@media (prefers-reduced-motion:no-preference){.nv-card{animation:nv-in .28s ease-out}.nv-toast{animation:nv-up .28s ease-out}}
@keyframes nv-in{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}
@keyframes nv-up{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translateX(-50%)}}`;
function css(){if(document.getElementById('nv-css'))return;const s=document.createElement('style');s.id='nv-css';s.textContent=CSS;document.head.appendChild(s);}
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// v121: hasta 16 (antes 10): las v115 a v121 salieron juntas con 14 novedades y las más viejas se quedaban afuera de la lista
function items(ns){return ns[0].todos?ns[0].items:ns.flatMap(n=>n.items).slice(0,16);}
function sinCuenta(){try{const a=JSON.parse(localStorage.getItem('bloques-acct-v1')||'null');return !(a&&a.usuario);}catch(_){return false;}}
function abrir(ns,alCerrar){
  css();const w=document.createElement('div');w.className='nv-scrim';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-labelledby','nv-t');
  const v=ns[0].todos?ULT:ns[0].v;
  w.innerHTML=`<div class="nv-card"><h2 id="nv-t">${esc(ns[0].titulo||'Novedades')}</h2><p class="nv-v">${ns[0].todos?`Versión ${v}: lo nuevo y todo lo que ya había`:`Versión ${v}${ns.length>1?(ns.length===2?' y la anterior':` y las ${ns.length-1} anteriores`):''}`}</p><ul>${items(ns).map(([e,t])=>`<li><i aria-hidden="true">${e}</i><span>${esc(t)}</span></li>`).join('')}</ul><div class="nv-pie">${ns[0].todos&&sinCuenta()?'<button type="button" id="nv-cta">Crear mi cuenta</button><button type="button" id="nv-ok" class="nv-alt">Ahora no</button>':'<button type="button" id="nv-ok">Dale</button>'}</div></div>`;
  const cerrar=()=>{w.remove();document.removeEventListener('keydown',tecla,true);alCerrar&&alCerrar();};
  const tecla=e=>{if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();e.stopPropagation();cerrar();}};
  w.addEventListener('click',e=>{if(e.target===w)cerrar();});
  document.body.appendChild(w);w.querySelector('#nv-ok').onclick=cerrar;
  const cta=w.querySelector('#nv-cta');if(cta)cta.onclick=()=>{cerrar();if(typeof window.openAcct==='function')window.openAcct('crear');else location.href='./#cuenta';};document.addEventListener('keydown',tecla,true);
  setTimeout(()=>(w.querySelector('#nv-cta')||w.querySelector('#nv-ok')).focus({preventScroll:true}),50);
}
function chico(ns){
  css();const its=items(ns),b=document.createElement('button');b.type='button';b.className='nv-toast';
  b.innerHTML=`<span aria-hidden="true">🔧</span><span>Versión ${ns[0].v}: ${esc(its.length===1?its[0][1]:`${its.length} arreglos chicos`)}${its.length>1?'<small>Tocá para verlos</small>':''}</span>`;
  b.setAttribute('role','status');
  let t=setTimeout(()=>b.remove(),7000);
  b.onclick=()=>{clearTimeout(t);b.remove();if(its.length>1)abrir(ns);};
  document.body.appendChild(b);
}
function mostrar(){
  if(window.top!==window)return;
  if(navigator.webdriver&&ls.get('bloques-nv-force')!=='1')return; // las pruebas automáticas no lo ven (salvo que lo pidan)
  const ns=pendientes();if(!ns.length)return;
  ls.set(K,String(ULT));
  if(ns.some(n=>n.grande))abrir(ns);else chico(ns);
}
function arrancar(){if(document.visibilityState==='hidden'){document.addEventListener('visibilitychange',function v(){if(document.visibilityState==='visible'){document.removeEventListener('visibilitychange',v);setTimeout(mostrar,700);}});return;}setTimeout(mostrar,900);}
if(document.readyState==='complete')arrancar();else window.addEventListener('load',arrancar,{once:true});
window.NOVEDADES={LISTA,abrir:()=>abrir(LISTA.slice(0,1)),chico:()=>chico(LISTA.slice(0,1)),pendientes};
})();

/* ───────── v80 · Aviso de La Gran Pampa: «terminó la semana, ganó X, ya podés sumarte» ─────────
   (pedido del 26/10). Una sola vez por semana y por aparato: la primera vez que se abre la app después de que
   cerró la semana. Le pide a la planilla «pampaAviso» (barato, en caché) el podio de la semana pasada.
   · No se encima con Novedades (espera a que se cierre) ni aparece en medio de una partida.
   · No sale en La Gran Pampa misma (ahí ya se ve el mapa nuevo), ni dentro de la ventanita de la estancia.
   · Si nadie jugó la semana pasada, no hay nada que contar: no sale. */
(function(){
'use strict';
const K='bloques-pampa-aviso';
const ls={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(_){}}};
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// El lunes (hora argentina, UTC−3) de la semana de hoy.
function lunesHoy(){const d=new Date(Date.now()-3*3600e3),w=(d.getUTCDay()+6)%7;return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-w)).toISOString().slice(0,10);}
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function rango(lun){const p=lun.split('-').map(Number),a=new Date(Date.UTC(p[0],p[1]-1,p[2])),b=new Date(a.getTime()+6*864e5);
  return a.getUTCMonth()===b.getUTCMonth()?`del ${a.getUTCDate()} al ${b.getUTCDate()} de ${MESES[b.getUTCMonth()]}`:`del ${a.getUTCDate()} de ${MESES[a.getUTCMonth()]} al ${b.getUTCDate()} de ${MESES[b.getUTCMonth()]}`;}
const CSS=`.pa-scrim{position:fixed;inset:0;z-index:2147482990;display:grid;place-items:center;padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));background:radial-gradient(ellipse at 50% 40%,rgba(64,44,20,.84),rgba(10,8,5,.95));font:500 15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%}
.pa-caja{position:relative;width:min(420px,100%);max-height:100%;overflow:auto;background:linear-gradient(#3d2d1b,#231910);border:2px solid #c4a265;border-radius:22px;box-shadow:0 0 0 4px #160f08,0 26px 60px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,230,170,.22);padding:32px 16px 16px;text-align:center;color:#efe6d2}
.pa-luces{position:absolute;left:18px;right:18px;top:12px;display:flex;justify-content:space-between;pointer-events:none}
.pa-luces i{width:9px;height:9px;border-radius:50%;background:#f6c453;box-shadow:0 0 8px #f6c453aa}
.pa-luces i:nth-child(odd){background:#c4a265;box-shadow:none}
.pa-caja h2{margin:2px 0 2px;font:700 24px/1.15 "Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif;color:#f6c453}
.pa-sem{margin:0 0 14px;color:#cdbb98;font-size:13.5px}
.pa-gana{background:linear-gradient(#f7f0de,#e7dcc4);color:#2a2118;border-radius:16px;padding:14px 12px 12px;box-shadow:inset 0 0 0 1px #cdbb98,0 6px 16px rgba(0,0,0,.35)}
.pa-copa{font-size:34px;line-height:1}
.pa-av{display:inline-grid;place-items:center;width:46px;height:46px;border-radius:50%;font-size:26px;margin:6px 0 4px;box-shadow:0 0 0 3px #f6c453}
.pa-nom{font:700 21px/1.2 "Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif}
.pa-det{color:#7d6d58;font-size:13px;margin-top:2px}
.pa-pod{display:flex;gap:8px;margin-top:10px}
.pa-pod div{flex:1;background:#2e2216;border:1px solid #5a4630;border-radius:12px;padding:8px 6px;font-size:13px;color:#eadcbe}
.pa-pod b{display:block;font:700 15px/1.2 "Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;color:#fff3d6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pa-ligas{margin:10px 0 0;font-size:13px;color:#cdbb98}
.pa-yo{margin:12px 0 0;font-size:14px;color:#fff3d6}
.pa-txt{margin:12px 0 14px;font-size:15px;line-height:1.4;color:#eadcbe}
.pa-txt b{color:#fff3d6}
.pa-caja button{display:block;width:100%;min-height:50px;border-radius:14px;font:800 16px system-ui,-apple-system,sans-serif;cursor:pointer}
.pa-go{border:0;background:#5f7a3a;color:#fff;box-shadow:inset 0 -3px 0 #4a6030}
.pa-no{margin-top:8px;background:none;border:1px solid #6b5a3e;color:#eadcbe;min-height:44px!important;font-weight:700!important}
.pa-caja button:focus-visible{outline:3px solid #f6c453;outline-offset:2px}
@media (prefers-reduced-motion:no-preference){.pa-caja{animation:pa-in .3s ease-out}.pa-copa{animation:pa-copa .9s ease-out .15s both}}
@keyframes pa-in{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
@keyframes pa-copa{0%{transform:scale(.4) rotate(-12deg);opacity:0}60%{transform:scale(1.15) rotate(4deg);opacity:1}100%{transform:none}}`;
function css(){if(document.getElementById('pa-css'))return;const s=document.createElement('style');s.id='pa-css';s.textContent=CSS;document.head.appendChild(s);}
function av(x){return `<span class="pa-av" style="background:${esc(x.col||'#c4a265')}" aria-hidden="true">${esc(x.av||'🤠')}</span>`;}
function abrir(r,sem){
  css();const top=r.top||[],l1=top.filter(x=>(x.liga||1)===1),g=l1.find(x=>x.puesto===1)||top[0];if(!g)return false;
  const otros=l1.filter(x=>x.puesto===2||x.puesto===3).sort((a,b)=>a.puesto-b.puesto),ligas=[...new Set(top.map(x=>x.liga||1))].filter(l=>l>1);
  let dc='martes';try{if(r.hasta)dc=new Date(r.hasta-60000).toLocaleDateString('es-AR',{weekday:'long',timeZone:'America/Argentina/Buenos_Aires'});}catch(_){}   // v102: el día de cierre lo dice la planilla (36: domingo)
  const yo=r.yo?`<p class="pa-yo">${r.yo.puesto===1?'🏆 <b>¡Ganaste vos!</b>':`Vos quedaste <b>${r.yo.puesto}.º de ${r.yo.de}</b>`}${r.yo.liga>1?` en la liga ${r.yo.liga}`:''}.</p>`:'';
  const w=document.createElement('div');w.className='pa-scrim';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-labelledby','pa-t');
  w.innerHTML=`<div class="pa-caja"><div class="pa-luces" aria-hidden="true">${'<i></i>'.repeat(12)}</div>
    <h2 id="pa-t">Terminó La Gran Pampa</h2><p class="pa-sem">Semana ${esc(rango(r.pasada))}</p>
    <div class="pa-gana"><div class="pa-copa" aria-hidden="true">🏆</div>${av(g)}<div class="pa-nom">${esc(g.n)}</div><div class="pa-det">ganó la semana · ${Number(g.tierras)||0} ${Number(g.tierras)===1?'paraje':'parajes'} · ${Number(g.pts)||0} puntos</div></div>
    ${otros.length?`<div class="pa-pod">${otros.map(x=>`<div>${x.puesto===2?'🥈':'🥉'} ${x.puesto}.º<b>${esc(x.n)}</b>${Number(x.pts)||0} puntos</div>`).join('')}</div>`:''}
    ${ligas.length?`<p class="pa-ligas">${ligas.map(l=>{const x=top.find(y=>(y.liga||1)===l&&y.puesto===1);return x?`Liga ${l}: ganó <b>${esc(x.n)}</b>`:'';}).filter(Boolean).join(' · ')}</p>`:''}
    ${yo}
    <p class="pa-txt">${r.abierta?`Ya arrancó una semana nueva, con mapa nuevo. <b>Sumate hasta el ${dc} a las 20.</b>`:`Ya arrancó la semana nueva, pero la inscripción cerró el ${dc} a las 20. Podés mirar el mapa y sumarte el lunes.`}</p>
    <button type="button" class="pa-go" id="pa-go">${r.abierta?'🚩 Sumarme':'🗺️ Ver La Gran Pampa'}</button><button type="button" class="pa-no" id="pa-no">Ahora no</button></div>`;
  const cerrar=()=>{w.remove();document.removeEventListener('keydown',tecla,true);};
  const tecla=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cerrar();}};
  w.addEventListener('click',e=>{if(e.target===w)cerrar();});
  document.body.appendChild(w);document.addEventListener('keydown',tecla,true);
  w.querySelector('#pa-no').onclick=cerrar;
  w.querySelector('#pa-go').onclick=()=>{cerrar();location.href='./pampa.html';};
  setTimeout(()=>{try{w.querySelector('#pa-go').focus({preventScroll:true});}catch(_){}},60);
  return true;
}
/* v81 (pedido del 31/10): avisos personales, una sola vez cada uno («pampa-avisos-vistos» viaja con la cuenta):
   · «te atacaron» al que defiende, la primera vez que abre la app después del ataque (en el inicio o en cualquier juego);
   · los eventos (remate, feria, tropilla, tormenta) sólo a los que juegan esta semana, y sólo en el inicio.
   Uno a la vez: espera a Novedades, al aviso semanal y a que no haya partida en curso. Le pregunta a la planilla
   («pampaNotis», en caché hasta que cambie algo) como mucho cada 2 minutos y sólo si te sumaste a esta semana. */
const KV='pampa-avisos-vistos',KT='pampa-notis-t';
function vistos(){try{const L=JSON.parse(localStorage.getItem(KV)||'[]');return Array.isArray(L)?L:[];}catch(_){return [];}}
function marcar(ids){const L=vistos(),S=new Set(L);ids.forEach(i=>S.add(i));ls.set(KV,JSON.stringify([...S].slice(-80)));}
/* v85 (pedido del 1/11: «el aviso de ataque sale repetido: buscá la causa»). La causa: la marca de «ya lo viste» vivía
   en este aparato y viajaba con la sincronización a los pocos segundos; otro aparato (o esta misma app recién abierta,
   antes de traer lo de la cuenta) le preguntaba a la planilla, que lo volvía a mandar, y salía de nuevo. Ahora, al
   mostrarlo, se le avisa a la planilla (pampaVisto) y pampaNotis ya no lo manda a ningún aparato. */
function avisarVisto(ids){try{if(ids&&ids.length&&window.CHAT&&typeof CHAT.api==='function')CHAT.api({accion:'pampaVisto',ids}).catch(()=>{});}catch(_){}}
function enInicio(){return /(^|\/)(index\.html)?$/.test(location.pathname)||/bloques\.html$/.test(location.pathname);}
function unido(){try{const r=JSON.parse(localStorage.getItem('pampa-resumen')||'null');return !!(r&&r.unido&&r.semana===lunesHoy());}catch(_){return false;}}
const fmtHasta=t=>{try{return new Date(t).toLocaleString('es-AR',{weekday:'long',hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'America/Argentina/Buenos_Aires'}).replace(/\.$/,'')+' h';}catch(_){return '';}};
const CSS2=`.pa-chico .pa-caja{padding-top:26px}.pa-ic{font-size:40px;line-height:1;margin:2px 0 6px}.pa-lista{list-style:none;margin:6px 0 12px;padding:0;display:flex;flex-direction:column;gap:8px;text-align:left}
.pa-lista li{background:#2e2216;border:1px solid #5a4630;border-radius:12px;padding:9px 11px;font-size:14px;line-height:1.35;color:#eadcbe}.pa-lista b{color:#fff3d6}
.pa-lista small{display:block;color:#cdbb98;font-size:12.5px;margin-top:2px}`;
function abrirNoti(n){
  css();if(!document.getElementById('pa-css2')){const st=document.createElement('style');st.id='pa-css2';st.textContent=CSS2;document.head.appendChild(st);}
  const w=document.createElement('div');w.className='pa-scrim pa-chico';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-labelledby','pa-t');
  w.innerHTML=`<div class="pa-caja"><div class="pa-luces" aria-hidden="true">${'<i></i>'.repeat(12)}</div><div class="pa-ic" aria-hidden="true">${n.ic}</div>
    <h2 id="pa-t">${esc(n.tit)}</h2>${n.sub?`<p class="pa-sem">${esc(n.sub)}</p>`:''}<ul class="pa-lista">${n.items.map(x=>`<li>${x}</li>`).join('')}</ul>
    <button type="button" class="pa-go" id="pa-go">${esc(n.go)}</button><button type="button" class="pa-no" id="pa-no">Ahora no</button></div>`;
  const cerrar=()=>{w.remove();document.removeEventListener('keydown',tecla,true);};
  const tecla=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cerrar();}};
  w.addEventListener('click',e=>{if(e.target===w)cerrar();});document.body.appendChild(w);document.addEventListener('keydown',tecla,true);
  w.querySelector('#pa-no').onclick=cerrar;w.querySelector('#pa-go').onclick=()=>{cerrar();location.href=n.url;};
  setTimeout(()=>{try{w.querySelector('#pa-go').focus({preventScroll:true});}catch(_){}},60);
}
function armarNotis(r){
  const V=new Set(vistos()),out=[];
  const at=(r.ataques||[]).filter(a=>!V.has('a:'+a.id));
  if(at.length){const turno=at.filter(a=>a.turno),L=at.slice(0,4);
    out.push({ids:at.map(a=>'a:'+a.id),ic:turno.length?'⚔️':at.some(a=>a.fin==='a')?'🛡️':'🏴',tit:turno.length?(turno.length>1?'¡Te atacaron!':'¡Te desafiaron!'):'Pasó algo en tu tierra',sub:'La Gran Pampa',
      items:L.map(a=>{const quien=`<b>${esc(a.de)}</b>${a.al?` (con <b>${esc(a.al)}</b>)`:''}`,lugar=a.lugar?` por tu paraje de ${esc(a.lugar)}`:'';
        if(a.malon)return `🐎 ${quien} te hizo un malón${lugar}. ${a.fin==='a'?'<b>Te defendiste</b>: el paraje sigue siendo tuyo.':a.fin==='marca'?'Era un fortín: te dejó su marca.':'<b>Se llevó el paraje.</b>'}`;
        if(a.turno)return `⚔️ ${quien} te desafió${lugar}. Defendelo con <b>${esc(a.jn||'su juego')}</b>.${a.hasta?`<small>Tenés hasta el ${esc(fmtHasta(a.hasta))}.</small>`:''}`;
        return `${a.fin==='a'?'🛡️':'⚔️'} ${quien} te desafió${lugar}: ${a.fin==='a'?'<b>tu paraje aguantó</b> (tu guardia o el mínimo).':a.fin==='marca'?'era un fortín: te dejó su marca.':'<b>no llegaste a defenderlo</b> y se lo llevó.'}`;}),
      go:turno.length?'🛡️ Defender':'🗺️ Ver el mapa',url:'./pampa.html'+(turno.length===1?'#duelo='+encodeURIComponent(turno[0].id):'')});}
  return out;
}
/* v83 (pedido del 31/10, tarde: «discreto y nada invasivo; no llenar la app de notificaciones ni repetir»): los eventos
   ya no son un cartel. Sólo a los que juegan esta semana, sólo en el inicio y una sola vez por evento (la marca viaja con
   la cuenta): una píldora chica arriba que se va sola a los 6 s; tocarla abre La Gran Pampa. */
function eventosNuevos(r){const V=new Set(vistos());return (r.eventos||[]).filter(e=>!V.has('e:'+r.semana+':'+e.id));}
const CSS3=`.pa-pil{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 66px);transform:translate(-50%,-8px);z-index:2147482900;width:max-content;max-width:min(380px,calc(100% - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:7px;padding:7px 13px;border-radius:999px;background:#2b2015f2;border:1px solid #6b5333;color:#f3e6c9;font:600 13.5px/1.3 system-ui,-apple-system,sans-serif;box-shadow:0 6px 18px #0007;cursor:pointer;opacity:0;transition:opacity .25s,transform .25s;text-align:left}
.pa-pil.in{opacity:1;transform:translate(-50%,0)}.pa-pil>span:last-child{overflow:hidden;text-overflow:ellipsis}.pa-pil small{color:#cdb98f;font-weight:500}.pa-pil:focus-visible{outline:3px solid #fff;outline-offset:2px}
@media (prefers-reduced-motion:reduce){.pa-pil{transition:none}}`;
function pildoraEventos(sem,ev){
  if(!ev.length||document.querySelector('.pa-pil'))return false;
  if(!document.getElementById('pa-css3')){const st=document.createElement('style');st.id='pa-css3';st.textContent=CSS3;document.head.appendChild(st);}
  const e=ev[0],b=document.createElement('button');b.type='button';b.className='pa-pil';
  b.innerHTML=`<span aria-hidden="true">${e.e}</span><span><b>${esc(ev.length>1?ev.length+' eventos':e.n)}</b> en La Gran Pampa</span>`;
  b.setAttribute('aria-label',(ev.length>1?ev.length+' eventos':e.n)+' en La Gran Pampa. Tocá para ir.');
  marcar(ev.map(x=>'e:'+sem+':'+x.id));avisarVisto(ev.map(x=>'e:'+sem+':'+x.id));
  const fuera=()=>{b.classList.remove('in');setTimeout(()=>b.remove(),300);};b._t=setTimeout(fuera,6000);
  b.onclick=()=>{fuera();location.href='./pampa.html';};
  document.body.appendChild(b);requestAnimationFrame(()=>b.classList.add('in'));return true;
}
let notiCorre=false;
// v83: si en este aparato no sabemos si jugás esta semana (nunca abriste el mapa acá), se le pregunta a la planilla
// cada 6 h como mucho; si dice que sí, queda anotado y se pregunta como siempre (cada 2 min). Un cambio en tus cruces
// llega con el latido («pat») y se pregunta en el momento, aunque no haya pasado ese tiempo.
const KU='pampa-notis-unido';
function unidoAca(){return unido()||ls.get(KU)===lunesHoy();}
async function notis(ya){
  if(notiCorre)return;if(!window.CHAT||typeof CHAT.api!=='function')return;
  try{const a=JSON.parse(localStorage.getItem('bloques-acct-v1')||'null');if(!(a&&a.usuario&&a.token))return;}catch(_){return;}
  const espera=unidoAca()?120000:6*3600000;
  if(ya!==true&&Date.now()-Number(ls.get(KT)||0)<espera&&!ls.get('bloques-pa-force'))return;
  notiCorre=true;ls.set(KT,String(Date.now()));let r=null;
  try{r=await CHAT.api({accion:'pampaNotis'});}catch(_){notiCorre=false;return;}
  if(!r||!r.ok){notiCorre=false;return;}
  if(!r.unido){try{localStorage.removeItem(KU);}catch(_){}notiCorre=false;return;}
  ls.set(KU,r.semana||lunesHoy());
  if(Array.isArray(r.vistos)&&r.vistos.length)marcar(r.vistos.map(String));   // v85: lo que ya viste en otro aparato (lo guarda la planilla)
  const cola=armarNotis(r),evs=enInicio()?eventosNuevos(r):[];
  const listo=()=>!document.querySelector('.nv-scrim,.nv-toast,.pa-scrim')&&document.visibilityState==='visible'&&!(window.CHAT&&CHAT.ocupado&&CHAT.ocupado())&&!corriendo;
  const sig=()=>{const n=cola.shift();if(!n){if(evs.length){const pil=()=>{if(!listo()||document.querySelector('.pa-pil')){setTimeout(pil,1500);return;}if(enInicio())pildoraEventos(r.semana,eventosNuevos(r));notiCorre=false;};pil();}else notiCorre=false;return;}
    const V=new Set(vistos());if(n.ids.every(i=>V.has(i))){sig();return;}   // ya lo vio en otro aparato o en el mapa
    const prob=()=>{if(!listo()){setTimeout(prob,1500);return;}if(n.ids.every(i=>new Set(vistos()).has(i))){sig();return;}marcar(n.ids);avisarVisto(n.ids);abrirNoti(n);esperar();};prob();};
  const esperar=()=>{if(document.querySelector('.pa-scrim')){setTimeout(esperar,800);return;}setTimeout(sig,600);};
  sig();
}
let corriendo=false;
async function mirar(){
  if(corriendo)return;const sem=lunesHoy();if(ls.get(K)===sem)return;
  if(!window.CHAT||typeof CHAT.api!=='function')return;
  corriendo=true;let r=null;
  try{r=await CHAT.api({accion:'pampaAviso'});}catch(_){corriendo=false;return;}   // sin conexión: la próxima vez
  if(!r||!r.ok){corriendo=false;return;}
  if(!r.pasada||!(r.top||[]).length){ls.set(K,sem);corriendo=false;return;}   // la semana pasada no se jugó: nada que contar
  // Espera a que no haya Novedades a la vista, ni una partida en curso, ni la pestaña escondida.
  const listo=()=>!document.querySelector('.nv-scrim,.nv-toast,.pa-scrim')&&document.visibilityState==='visible'&&!(window.CHAT&&CHAT.ocupado&&CHAT.ocupado());
  const intentar=()=>{if(ls.get(K)===sem){corriendo=false;return;}if(!listo()){setTimeout(intentar,1500);return;}if(abrir(r,sem))ls.set(K,sem);corriendo=false;};
  intentar();
}
function arrancar(){
  if(window.top!==window)return;                                     // dentro de la ventanita de la estancia
  if(/pampa\.html$/.test(location.pathname)){ls.set(K,lunesHoy());return;}   // en La Gran Pampa ya se ve todo
  if(navigator.webdriver&&ls.get('bloques-pa-force')!=='1')return;    // las pruebas automáticas no lo ven (salvo que lo pidan)
  setTimeout(mirar,2600);setTimeout(notis,3400);   // v81: después del semanal, los avisos personales
  // v83: el latido avisa si cambió algo en un cruce donde defendés («pat»): se pregunta enseguida
  const engancharLatido=(n)=>{if(window.LATIDO&&typeof LATIDO.registrar==='function'){LATIDO.registrar('pampa-at',{recibir(j){if(j&&j.pat&&String(j.pat)!==ls.get('pampa-pat')){ls.set('pampa-pat',String(j.pat));setTimeout(()=>notis(true),400);}}});return;}if(n<20)setTimeout(()=>engancharLatido(n+1),1000);};
  engancharLatido(0);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){setTimeout(mirar,1500);setTimeout(notis,2400);}});
}
if(document.readyState==='complete')arrancar();else window.addEventListener('load',arrancar,{once:true});
window.PAMPA_AVISO={mirar,abrir,lunesHoy,notis,armarNotis,abrirNoti,pildoraEventos,eventosNuevos};
})();


}catch(e){setTimeout(function(){throw e;});}
/* ── 13_admin.js ── */
try{

/* ───────── v81 · Administración, ajustes y anuncios ─────────
   Va en todas las páginas (después de rangos.js y novedades.js).
   · Lo que pone el admin para todos (multiplicadores de la economía y un anuncio) queda en «bloques-cfg-v1»; el latido
     trae el número de versión (cf) y, si cambió, se pide la configuración nueva. EstanciAR y el oro leen los
     multiplicadores de ahí (por defecto, 1: no cambia nada).
   · Ajustes para vos (pesos, oro, Historia de InvasorAR): el latido avisa (adj) y se traen una sola vez. El oro va como
     premio o compra con nombre (no se duplica entre aparatos); los pesos se aplican en la estancia (en otra página
     quedan esperando); la Historia sube el nivel (nunca baja).
   · Recuperar: en InvasorAR, una vez por día, se pregunta a la planilla lo más alto que sabe de tu Historia; si es más
     que lo que hay acá, se te devuelve (para el que perdió su progreso).
   · El panel «🛠️ Administración» (desde Mi cuenta, sólo para el admin; la planilla lo valida con la sesión).
   API: window.ADMIN = {es(), abrir(), tomar(), cfg()} */
(function(){
'use strict';
if(window.ADMIN)return;
const LB_DEF='https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec';
const ls={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(_){}},json(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')??d;}catch(_){return d;}}};
const acct=()=>{const a=ls.json('bloques-acct-v1',null);return a&&a.usuario&&a.token?a:null;};
const lbUrl=()=>ls.get('bloques-lb-url-v1')||LB_DEF;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const fmt=n=>Math.round(Number(n)||0).toLocaleString('es-AR');
const enMarco=(()=>{try{return window.top!==window;}catch(_){return true;}})();   // dentro de la ventanita de la estancia: lo hace la página de afuera
const CFG_K='bloques-cfg-v1',ADM_K='bloques-admin',AN_K='bloques-anuncio-visto',REC_K='bloques-recupero-dia',HIS_K='invasores-historia';
async function call(p,ms=20000){
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),ms);
  try{const r=await fetch(lbUrl(),{method:'POST',body:JSON.stringify(p),headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',signal:ctl.signal,redirect:'follow'});
    const j=await r.json();if(!j||!j.ok)throw new Error(j&&j.error||'No se pudo conectar. Probá de nuevo en un rato.');return j;}
  catch(e){if(e.name==='AbortError')throw new Error('La conexión tardó demasiado.');if(e instanceof TypeError)throw new Error('Sin conexión. ¿Hay internet?');throw e;}
  finally{clearTimeout(to);}
}
const auth=o=>{const a=acct();return Object.assign({usuario:a&&a.usuario,token:a&&a.token},o);};
const diaAR=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,10);

/* ── Avisito propio (chico, arriba; no tapa nada importante) ── */
function css(){if(document.getElementById('adm-css'))return;const s=document.createElement('style');s.id='adm-css';s.textContent=CSS;document.head.appendChild(s);}
function aviso(txt,ms=5200){css();const d=document.createElement('button');d.type='button';d.className='adm-toast';d.textContent=txt;d.onclick=()=>d.remove();document.body.appendChild(d);setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),400);},ms);}

/* ── Configuración para todos ── */
let pidiendoCfg=false;
async function traerCfg(){if(pidiendoCfg)return;pidiendoCfg=true;
  try{const j=await call({accion:'config'});const o={g:Number(j.g)||0,eco:j.eco||{},an:j.an||null,m:j.m||{},ev:j.ev||null,t:Date.now()};ls.set(CFG_K,JSON.stringify(o));anuncio();}catch(_){}
  finally{pidiendoCfg=false;}}
function cfg(){return ls.json(CFG_K,{g:0,eco:{},an:null});}

/* ── Anuncio: una sola vez por anuncio, cuando no hay partida ni otro cartel ── */
function anuncio(){if(enMarco)return;const c=cfg(),an=c.an;if(!an||!an.id||!an.txt)return;const vistos=ls.json(AN_K,[]);if(vistos.includes(an.id))return;
  const ocupado=()=>{try{if(document.querySelector('.nv-scrim,.nv-toast,.pa-aviso,.adm-an,#adm-p'))return true;if(window.CHAT&&CHAT.ocupado&&CHAT.ocupado())return true;}catch(_){}return false;};
  const mostrar=()=>{if(ocupado()){setTimeout(mostrar,2500);return;}if(ls.json(AN_K,[]).includes(an.id))return;css();
    const d=document.createElement('div');d.className='adm-an';d.setAttribute('role','dialog');d.setAttribute('aria-label','Anuncio');
    d.innerHTML=`<div class="adm-an-c"><b>📣 Anuncio</b><p>${esc(an.txt)}</p><button type="button" class="adm-ok">Entendido</button></div>`;
    const fin=()=>{d.remove();const v=ls.json(AN_K,[]);v.push(an.id);ls.set(AN_K,JSON.stringify(v.slice(-30)));};
    d.querySelector('.adm-ok').onclick=fin;d.onclick=e=>{if(e.target===d)fin();};document.body.appendChild(d);};
  setTimeout(mostrar,1800);}

/* ── Ajustes que hizo el admin para vos ── */
function hisSubir(n,porque){n=Math.max(0,Math.min(100,Math.floor(Number(n)||0)));if(!n)return false;
  let H=ls.json(HIS_K,{});if(!H||typeof H!=='object')H={};const antes=Number(H.max)||0;if(antes>=n)return false;
  for(let i=1;i<=n;i++)if(!(Number(H[i])>0))H[i]=1;H.max=n;ls.set(HIS_K,JSON.stringify(H));
  try{window.dispatchEvent(new CustomEvent('invasores-historia',{detail:{max:n,de:porque}}));}catch(_){}return true;}
let tomando=false;
async function tomar(){if(tomando||!acct()||enMarco)return;tomando=true;
  try{const E=window.ESTANCIA,conPesos=!!(E&&E.ajustarPesos&&E.E&&!E.VISIT&&E.SYNC&&E.SYNC.pulled&&!E.SYNC.eligiendo);   // los pesos, recién cuando la estancia ya se juntó con la cuenta (si no, el primer «juntar» los pisa)
    const j=await call(auth({accion:'admTomar',tipos:conPesos?['oro','his','pesos']:['oro','his']}));
    for(const a of j.ajustes||[]){const m=a.motivo?' · '+a.motivo:'';
      try{
        if(a.tipo==='oro'&&window.ORO&&ORO.ajustar){const d=a.modo==='poner'?a.n-ORO.saldo():a.n;const r=ORO.ajustar('adm:'+a.id,d,'Admin'+(a.motivo?': '+a.motivo:''));if(r)aviso(`🛠️ Ajuste de la administración: ${r>0?'+':'−'}${fmt(Math.abs(r))} de oro${m}`);}
        else if(a.tipo==='his'){if(hisSubir(a.n,'admin'))aviso(`🛠️ Tu Historia de InvasorAR quedó en el nivel ${a.n}${m}`);}
        else if(a.tipo==='pesos'&&conPesos){E.ajustarPesos(a.n,a.modo,a.motivo);}
      }catch(_){}}
  }catch(_){}finally{tomando=false;}}

/* ── Recuperar la Historia de InvasorAR (una vez por día, sólo en InvasorAR) ── */
async function recuperar(){if(!acct()||enMarco||!/invasores/i.test(location.pathname))return;
  const k=REC_K,hoy=diaAR()+':'+String(acct().usuario).toLowerCase();if(ls.get(k)===hoy)return;
  try{const j=await call(auth({accion:'recuperar'}));ls.set(k,hoy);const H=ls.json(HIS_K,{})||{},mio=Number(H.max)||0;
    if(Number(j.his)>mio&&hisSubir(j.his,'recuperar'))aviso(`☁️ Recuperamos tu progreso de la Historia: nivel ${j.his} superado`,7000);}catch(_){}}

/* ── El latido reparte: cf (configuración), adj (ajustes pendientes), ad (sos admin) ── */
window.addEventListener('bloques-latido',e=>{const j=e&&e.detail;if(!j||!j.latido)return;
  if(j.cf!==undefined&&Number(j.cf)!==Number(cfg().g||0))traerCfg();
  if(j.ad)ls.set(ADM_K,'1');else if(ls.get(ADM_K))ls.set(ADM_K,null);
  if(j.adj)tomar();});
function arrancar(){if(enMarco)return;anuncio();setTimeout(recuperar,2500);
  // en la estancia, si quedaron ajustes de pesos esperando, se traen cuando la estancia ya cargó
  if(/estancia/i.test(location.pathname)){let n=0;const t=setInterval(()=>{const E=window.ESTANCIA;if(++n>20||!acct()){clearInterval(t);return;}if(E&&E.SYNC&&E.SYNC.pulled){clearInterval(t);tomar();}},3000);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar);else arrancar();

/* ───────── El panel ───────── */
const ECO_DEF=[
  ['granja','🌾 Granja','Lo que dan cultivos, animales y talleres en EstanciAR.'],
  ['oro','🪙 Oro de los juegos','Lo que da cada partida (antes del tope del día).'],
  ['precios','🏷️ Precios de la tienda','Lo que cuesta todo en la tienda de EstanciAR (también ampliar el campo).'],
  ['leguas','🗺️ Leguas','Las leguas que da jugar cada día para La Gran Pampa.'],
  ['cambio','🔁 Tope de la pulpería','Cuánto oro se puede cambiar por pesos por día (hoy 50).']];
const P={tab:'eco',d:null,q:'',lista:null,ver:null,log:null,rev:null,ct:null,carga:null,msg:'',busy:false};
// v102 (planilla 36): «Revisar» (lo que la planilla apartó por las dudas) y «Uso» (qué se juega y cuánta carga tiene la planilla)
const NJ={inicio:'Inicio',bloquear:'BloqueAR',truco:'TrucAR',uno:'UnoAR',ludo:'LudAR',ajedrez:'AjedrezAR',pool:'PoolAR',sudoku:'SudokAR',buscaminas:'BuscaminAR',solitario:'SolitARio',laberinto:'LaberintAR',invasores:'InvasorAR',marcar:'MarcAR',poblar:'PoblAR',fortinar:'FortinAR',estancia:'EstanciAR',pampa:'La Gran Pampa'};
const MODOS={marathon:'Maratón',ultra:'Ultra 2:00',sprint:'Sprint 40',daily:'Del día',dig:'Excavación'};
const MOT={rapido:'Partidas demasiado seguidas','rapido-dia':'Mucho más rápido que el mejor del día',alto:'Muy por encima del mejor'};
const falta36=m=>/desconocid/i.test(String(m||''))?'Para esto falta publicar la planilla nueva (versión 36): Implementar › Gestionar implementaciones › Nueva versión.':m;
const cuando=t=>t?new Date(t).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'}):'';
const dec=(n,d)=>(Number(n)||0).toLocaleString('es-AR',{maximumFractionDigits:d==null?1:d});
function revHtml(){const R=P.rev;if(!R)return '<p class="adm-note">Cargando…</p>';
  const n=R.rec.length+R.res.length;
  return `<p class="adm-lead">La planilla aparta sola lo que no le cierra (sin «reportes» de nadie). No sale en las tablas hasta que lo apruebes; si es trampa, borralo.</p>
    ${n?'':'<p class="adm-note">✓ No hay nada para revisar.</p>'}
    ${R.rec.length?`<h3>Récords de BloqueAR</h3>${R.rec.map(r=>`<div class="adm-li"><span><b>${esc(r.u)}</b> · BloqueAR ${esc(MODOS[r.modo]||r.modo)}${r.reglas==='classic'?' (clásico)':''} · ${r.modo==='sprint'||r.modo==='dig'?dec(r.s)+' s':fmt(r.pts)+' pts'} · ${fmt(r.lin)} líneas<small>${cuando(r.t)} · Muy por encima del mejor</small></span><span class="adm-acc"><button type="button" class="adm-b adm-ap" data-ap="${r.fila}" data-hoja="Récords" data-quien="${esc(r.u)}"${P.busy?' disabled':''}>Aprobar</button><button type="button" class="adm-x" data-rb="${r.fila}" data-hoja="Récords" data-quien="${esc(r.u)}" aria-label="Borrar el récord de ${esc(r.u)}">🗑️</button></span></div>`).join('')}`:''}
    ${R.res.length?`<h3>Puntajes de los juegos</h3>${R.res.map(r=>`<div class="adm-li"><span><b>${esc(r.u)}</b> · ${esc(NJ[r.j]||r.j)} · ${esc(r.x&&r.x.pts!=null?fmt(r.x.pts)+' pts':r.x&&r.x.niv?'nivel '+r.x.niv:fmt(r.v))}<small>${cuando(r.t)} · ${esc(MOT[r.motivo]||r.motivo)}</small></span><span class="adm-acc"><button type="button" class="adm-b adm-ap" data-ap="${r.fila}" data-hoja="Resultados" data-quien="${esc(r.u)}"${P.busy?' disabled':''}>Aprobar</button><button type="button" class="adm-x" data-rb="${r.fila}" data-hoja="Resultados" data-quien="${esc(r.u)}" aria-label="Borrar el puntaje de ${esc(r.u)}">🗑️</button></span></div>`).join('')}`:''}
    ${R.rk.length?`<h3>Experiencia y rango frenados</h3><p class="adm-note">Subieron más de lo que se puede jugando sin parar: en las tablas cuenta sólo lo posible. Si alguien hace trampa seguido, podés suspenderlo del ranking en «Jugadores».</p>${R.rk.map(r=>`<div class="adm-li"><span><b>${esc(r.u)}</b><small>${esc(r.d)}</small></span><small>${cuando(r.t)}</small></div>`).join('')}`:''}
    <button type="button" class="adm-b" id="adm-rev-act"${P.busy?' disabled':''}>↻ Actualizar</button>`;}
function usoHtml(){const C=P.ct,H=P.carga;let h='';
  if(!C)h+='<p class="adm-note">Cargando…</p>';else{const J=C.juegos||{},ks=Object.keys(J).filter(k=>k!=='_app').sort((a,b)=>(J[b].e-J[a].e)||(J[b].a-J[a].a));
    const f=(J._app&&J._app.f)||0;
    h+=`<h3>Qué se juega <small class="adm-sub">del ${esc(C.desde.slice(8,10)+'/'+C.desde.slice(5,7))} al ${esc(C.hasta.slice(8,10)+'/'+C.hasta.slice(5,7))}</small></h3>
      <p class="adm-note">Sólo números, sin saber quién. «A mitad» son las partidas empezadas que no llegaron al final.</p>
      ${ks.length?`<div class="adm-tabla" role="table"><div role="row" class="adm-tr adm-th"><span role="columnheader">Juego</span><span role="columnheader">Abrieron</span><span role="columnheader">Partidas</span><span role="columnheader">Ganadas</span><span role="columnheader">A mitad</span></div>${ks.map(k=>{const o=J[k],e=o.e||0,mit=Math.max(0,e-(o.t||0));
        return `<div role="row" class="adm-tr"><span role="cell">${esc(NJ[k]||k)}</span><span role="cell">${fmt(o.a)}</span><span role="cell">${fmt(e)}</span><span role="cell">${fmt(o.g)}</span><span role="cell">${e?Math.round(mit/e*100)+'%':'—'}</span></div>`;}).join('')}</div>`:'<p class="adm-note">Todavía no llegó nada (cada teléfono manda lo suyo como mucho una vez por hora).</p>'}
      <p class="adm-note">${f?`La app no pudo hablar con la planilla <b>${fmt(f)}</b> ${f===1?'vez':'veces'} en estos días (cada tanda cuenta una vez).`:'La app no tuvo problemas para hablar con la planilla.'}</p>`;}
  if(!H)h+='<p class="adm-note">Cargando…</p>';else{const L=H.slice(-24).reverse(),pico=Math.max(0,...H.map(x=>x.pico||0)),prom=H.length?H.reduce((a,x)=>a+(x.n||0),0)/H.length:0;
    h+=`<h3>Carga de la planilla <small class="adm-sub">últimas horas</small></h3>
      <p class="adm-note">Google atiende hasta <b>30 consultas a la vez</b>. «A la vez» es cuántas estaban en curso, en promedio y en el peor minuto. Si el pico pasa de 20, conviene avisar: la app ya espera más sola cuando la planilla no contesta.</p>
      <div class="adm-kpi"><span><b>${dec(pico)}</b>a la vez (peor minuto)</span><span><b>${fmt(prom)}</b>consultas por hora</span><span><b>${Math.round(pico/30*100)}%</b>del tope de Google</span></div>
      ${L.length?L.map(x=>`<div class="adm-li"><span><b>${esc(String(x.h).replace(/^(\d{4})-(\d\d)-(\d\d) /,'$3/$2 '))}</b> · ${fmt(x.n)} consultas · ${dec((x.prom||0)/1000,2)} s cada una${x.e?` · ${fmt(x.e)} con error`:''}<small>A la vez: ${dec(x.vez,2)} (pico ${dec(x.pico,2)})${x.acc?' · '+esc(x.acc):''}</small></span></div>`).join(''):'<p class="adm-note">Todavía no hay horas medidas.</p>'}`;}
  return h+`<button type="button" class="adm-b" id="adm-uso-act"${P.busy?' disabled':''}>↻ Actualizar</button>`;}
function cargarRev(){return op({op:'revisar'},j=>{P.rev=j;});}
function cargarUso(){return op({op:'contadores',dias:14},j=>{P.ct=j.ct;return op({op:'carga'},k=>{P.carga=k.horas||[];});});}
function el(){return document.getElementById('adm-p');}
function cerrar(){const d=el();if(d)d.remove();document.removeEventListener('keydown',tecla);}
function tecla(e){if(e.key==='Escape')cerrar();}
async function abrir(){css();cerrar();const d=document.createElement('div');d.id='adm-p';d.className='adm-p';d.setAttribute('role','dialog');d.setAttribute('aria-label','Administración');
  document.body.appendChild(d);document.addEventListener('keydown',tecla);P.msg='Cargando…';pintar();
  try{P.d=await call(auth({accion:'admin',op:'yo'}));P.msg='';}catch(e){P.d=null;P.msg=e.message;}pintar();}
async function op(o,ok){P.busy=true;P.msg='';pintar();try{const j=await call(auth(Object.assign({accion:'admin'},o)));P.busy=false;if(ok)await ok(j);}catch(e){P.busy=false;P.msg=falta36(e.message);}pintar();}
function pintar(){const d=el();if(!d)return;
  const T=[['eco','Economía'],['gente','Jugadores'],['rev','Revisar'],['uso','Uso'],['log','Registro']];
  let cuerpo='';
  if(!P.d)cuerpo=`<p class="adm-msg">${esc(P.msg||'')}</p>`;
  else if(P.tab==='eco'){const e=P.d.eco||{};
    cuerpo=`<p class="adm-lead">Multiplicadores para todos: 1 es como viene el juego. Van de 0,1 a 10 y se aplican en cada aparato la próxima vez que abre el juego.</p>
      ${ECO_DEF.map(([k,n,t])=>`<label class="adm-row"><span><b>${n}</b><small>${t}</small></span><input type="number" inputmode="decimal" min="0.1" max="10" step="0.1" data-eco="${k}" value="${Number(e[k]||1)}"></label>`).join('')}
      <button type="button" class="adm-go" id="adm-eco-ok"${P.busy?' disabled':''}>Guardar la economía</button>
      ${P.d.montos&&window.BLQ_ECO?(()=>{const ev=P.d.ev,m=P.d.m||{},D=BLQ_ECO.DEF,fin=ev?new Date(ev.hasta).toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'numeric',timeZone:'America/Argentina/Buenos_Aires'}):'';
        return `<h3>🎉 Premios dobles</h3>
        ${ev?`<p class="adm-cur">Prendido: ${ev.pesos===2?'pesos dobles':''}${ev.pesos===2&&ev.oro===2?' y ':''}${ev.oro===2?'oro doble':''}, hasta el ${esc(fin)} a la medianoche.</p>`:'<p class="adm-cur">Apagado.</p>'}
        <p class="adm-lead">Oro doble: lo que dan las partidas (y su tope del día). Pesos dobles: el cofre del día, las tareas de «Hoy» y lo que dan las partidas. Todos lo ven con un cartel al abrir.</p>
        <label class="adm-row"><span><b>💵 Pesos dobles</b></span><input type="checkbox" id="adm-ev-p"${ev&&ev.pesos===2?' checked':''}></label>
        <label class="adm-row"><span><b>🪙 Oro doble</b></span><input type="checkbox" id="adm-ev-o"${ev&&ev.oro===2?' checked':''}></label>
        <label class="adm-row"><span><b>Cuántos días</b><small>Contando hoy. De 1 a 14.</small></span><input type="number" inputmode="numeric" min="1" max="14" step="1" id="adm-ev-d" data-eco-x value="2"></label>
        <div class="adm-2"><button type="button" class="adm-go" id="adm-ev-ok"${P.busy?' disabled':''}>Prender</button>${ev?`<button type="button" class="adm-b" id="adm-ev-x"${P.busy?' disabled':''}>Cortarlo ahora</button>`:''}</div>
        <h3>🎚️ Montos principales</h3>
        <p class="adm-lead">Los números clave de los premios. Entre paréntesis, el de fábrica y entre cuánto y cuánto se puede mover. Se aplican en cada aparato la próxima vez que abre el juego.</p>
        ${Object.keys(P.d.montos).filter(k=>D[k]).map(k=>{const d=P.d.montos[k],v=m[k]===undefined?d[0]:m[k];return `<label class="adm-row"><span><b>${D[k][3]}</b><small>${D[k][4]} (De fábrica ${d[0]}; de ${d[1]} a ${d[2]}.)</small></span><input type="number" inputmode="numeric" min="${d[1]}" max="${d[2]}" step="1" data-eco-x data-m111="${k}" value="${v}"${v!==d[0]?' style="border-color:#F2C14E"':''}></label>`;}).join('')}
        <div class="adm-2"><button type="button" class="adm-go" id="adm-m-ok"${P.busy?' disabled':''}>Guardar los montos</button><button type="button" class="adm-b" id="adm-m-def"${P.busy?' disabled':''}>Volver todo a fábrica</button></div>`;})():(P.d.montos?'':'<p class="adm-cur">Premios dobles y montos: hace falta la planilla 39.</p>')}
      <h3>📣 Anuncio para todos</h3>
      ${P.d.an?`<p class="adm-cur">Publicado: «${esc(P.d.an.txt)}»</p>`:'<p class="adm-cur">No hay ningún anuncio.</p>'}
      <textarea id="adm-an" maxlength="280" rows="3" placeholder="Lo ve cada uno una sola vez, la próxima vez que abre la app."></textarea>
      <div class="adm-2"><button type="button" class="adm-go" id="adm-an-ok"${P.busy?' disabled':''}>Publicar anuncio</button>${P.d.an?`<button type="button" class="adm-b" id="adm-an-x"${P.busy?' disabled':''}>Borrar el anuncio</button>`:''}</div>`;}
  else if(P.tab==='gente'){
    if(P.ver){const v=P.ver,h=v.his||{};
      cuerpo=`<button type="button" class="adm-b adm-back" id="adm-back">‹ Volver a la lista</button>
        <div class="adm-who"><span class="adm-av">${(()=>{const c=v.av==='🧑‍🌾'&&window.CARAS?CARAS.url(v.u):'';return c?`<img src="${c}" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover">`:esc(v.av);})()}</span><div><b>${esc(v.u)}</b><small>${v.ban?'⛔ Suspendido del ranking':'En el ranking'}</small></div></div>
        <div class="adm-kpi"><span><b>${v.oro==null?'—':fmt(v.oro)}</b>oro</span><span><b>${v.pesos==null?'—':'$'+fmt(v.pesos)}</b>pesos (última vez guardada)</span><span><b>${h.max||0}</b>Historia InvasorAR</span></div>
        <p class="adm-note">Historia según las tablas: nivel ${h.tablas||0} · según lo sincronizado: nivel ${h.sinc||0}.${(h.tablas||0)>(h.sinc||0)?' Se le va a recuperar sola la próxima vez que abra InvasorAR.':''}</p>
        <h3>Hacer un ajuste</h3>
        <div class="adm-form"><select id="adm-tipo"><option value="pesos">Pesos de la estancia</option><option value="oro">Oro</option><option value="his">Historia de InvasorAR (nivel)</option></select>
          <select id="adm-modo"><option value="sumar">Sumar (o restar con −)</option><option value="poner">Dejarlo en</option></select>
          <input id="adm-n" type="number" inputmode="numeric" placeholder="Cantidad">
          <input id="adm-mot" type="text" maxlength="120" placeholder="Motivo (lo ve el jugador)">
          <button type="button" class="adm-go" id="adm-aj"${P.busy?' disabled':''}>Aplicar el ajuste</button></div>
        <p class="adm-note">Se le aplica la próxima vez que abra la app (los pesos, cuando abra su estancia). Queda en el registro.</p>
        ${v.ajustes&&v.ajustes.length?`<h3>Ajustes</h3>${v.ajustes.map(a=>`<div class="adm-li"><span>${a.tipo==='his'?'📖 Historia':a.tipo==='oro'?'🪙 Oro':'💵 Pesos'} · ${a.modo==='poner'?'dejar en ':''}${fmt(a.n)}${a.motivo?' · '+esc(a.motivo):''}</span><small>${a.tomado?'✓ Aplicado':'⏳ Pendiente'}</small></div>`).join('')}`:''}
        <h3>💵 Plata de su estancia</h3>
        ${v.plata?`<p class="adm-note">En la cuenta: <b>${v.plata.plataAhora==null?'—':'$'+fmt(v.plata.plataAhora)}</b> (versión ${v.plata.gen||0}). Cuando la plata cae fuerte, la planilla guarda una copia de antes (las últimas 5).</p>
          ${v.plata.copias.length?v.plata.copias.map(c=>`<div class="adm-li"><span>$${fmt(c.antes)} → $${fmt(c.despues)}<small>${c.t?new Date(c.t).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'}):''} · copia con $${fmt(c.antes)}</small></span><button type="button" class="adm-b adm-rest" data-rest="${c.fila}" data-plata="${c.antes}"${P.busy?' disabled':''}>Restaurar</button></div>`).join(''):'<p class="adm-note">No tiene copias: su plata nunca cayó de golpe desde la v81.</p>'}`
          :`<button type="button" class="adm-b" id="adm-plata"${P.busy?' disabled':''}>Ver la plata y las copias de respaldo</button><button type="button" class="adm-b" id="adm-cui" style="margin-top:8px">🛡️ Sacarle el modo cuidado (si se olvidaron el PIN)</button>`}
        <h3>Ranking</h3><button type="button" class="adm-b" id="adm-ban"${P.busy?' disabled':''}>${v.ban?'Volver a mostrarlo en los rankings':'⛔ Suspenderlo de los rankings'}</button>
        <h3>Últimos puntajes</h3>
        ${(v.resultados||[]).length?v.resultados.map(r=>`<div class="adm-li"><span>${esc(r.j)} · ${esc(r.tipo)} · ${esc(r.x&&r.x.pts!=null?fmt(r.x.pts)+' pts':r.x&&r.x.niv?'nivel '+r.x.niv:fmt(r.v))}<small>${r.t?new Date(r.t).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'}):''}</small></span><button type="button" class="adm-x" data-borrar="${r.fila}" data-hoja="${esc(r.hoja)}" aria-label="Borrar este puntaje">🗑️</button></div>`).join(''):'<p class="adm-note">No tiene puntajes guardados.</p>'}`;}
    else cuerpo=`<div class="adm-2"><input id="adm-q" type="search" placeholder="Buscar un usuario" value="${esc(P.q)}" autocomplete="off"><button type="button" class="adm-go" id="adm-qb">Buscar</button></div>
      ${P.lista?P.lista.length?P.lista.map(x=>`<button type="button" class="adm-li adm-u" data-u="${esc(x.u)}"><span><span class="adm-av s">${esc(x.av)}</span> ${esc(x.u)}</span><small>›</small></button>`).join(''):'<p class="adm-note">No hay nadie con ese nombre.</p>':''}`;}
  else if(P.tab==='rev')cuerpo=revHtml();
  else if(P.tab==='uso')cuerpo=usoHtml();
  else if(P.tab==='log')cuerpo=P.log?P.log.length?P.log.map(l=>`<div class="adm-li"><span><b>${esc(l.acc)}</b>${l.u?' · '+esc(l.u):''}<small>${esc(l.d)}</small></span><small>${l.t?new Date(l.t).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'}):''} · ${esc(l.a)}</small></div>`).join(''):'<p class="adm-note">Todavía no hay nada.</p>':'<p class="adm-note">Cargando…</p>';
  d.innerHTML=`<div class="adm-c"><header><b>🛠️ Administración</b><button type="button" class="adm-xx" id="adm-cerrar" aria-label="Cerrar">✕</button></header>
    ${P.d?`<nav role="tablist">${T.map(([k,n])=>`<button type="button" role="tab" aria-selected="${P.tab===k}" data-tab="${k}">${n}</button>`).join('')}</nav>`:''}
    <div class="adm-body">${P.d&&P.msg?`<p class="adm-msg" role="status">${esc(P.msg)}</p>`:''}${cuerpo}</div></div>`;
  const $=id=>document.getElementById(id);
  $('adm-cerrar').onclick=cerrar;d.onclick=e=>{if(e.target===d)cerrar();};
  d.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{P.tab=b.dataset.tab;P.msg='';if(P.tab==='log')op({op:'log'},j=>{P.log=j.log;});else if(P.tab==='rev')cargarRev();else if(P.tab==='uso')cargarUso();pintar();});
  if($('adm-rev-act'))$('adm-rev-act').onclick=cargarRev;if($('adm-uso-act'))$('adm-uso-act').onclick=cargarUso;
  const reRev=async m=>{P.rev=await call(auth({accion:'admin',op:'revisar'}));P.msg=m;};   // la lista de nuevo, con el aviso
  d.querySelectorAll('[data-ap]').forEach(b=>b.onclick=()=>op({op:'aprobar',quien:b.dataset.quien,hoja:b.dataset.hoja,fila:Number(b.dataset.ap)},()=>reRev('Aprobado: ya sale en las tablas.')));
  d.querySelectorAll('[data-rb]').forEach(b=>b.onclick=()=>{if(!confirm(`¿Borrar este puntaje de ${b.dataset.quien}? No se puede deshacer.`))return;op({op:'borrar',quien:b.dataset.quien,fila:Number(b.dataset.rb),hoja:b.dataset.hoja},()=>reRev('Puntaje borrado.'));});
  if($('adm-eco-ok'))$('adm-eco-ok').onclick=()=>{const eco={};d.querySelectorAll('[data-eco]').forEach(i=>{eco[i.dataset.eco]=Number(String(i.value).replace(',','.'));});
    op({op:'eco',eco},j=>{P.d.eco=j.eco;P.msg='Listo: la economía quedó guardada.';ls.set(CFG_K,JSON.stringify({g:j.g,eco:j.eco,an:j.an,m:j.m||{},ev:j.ev||null,t:Date.now()}));});};
  // v111: premios dobles y montos principales
  const cfg111=j=>{P.d.eco=j.eco;P.d.m=j.m||{};P.d.ev=j.ev||null;ls.set(CFG_K,JSON.stringify({g:j.g,eco:j.eco,an:j.an,m:j.m||{},ev:j.ev||null,t:Date.now()}));};
  if($('adm-ev-ok'))$('adm-ev-ok').onclick=()=>{const ps=$('adm-ev-p').checked?2:1,or=$('adm-ev-o').checked?2:1,dias=Math.floor(Number($('adm-ev-d').value)||0);
    if(ps===1&&or===1){P.msg='Tildá qué va doble: pesos, oro o los dos.';pintar();return;}if(!(dias>=1&&dias<=14)){P.msg='Los días van de 1 a 14.';pintar();return;}
    op({op:'eco',ev:{pesos:ps,oro:or,dias}},j=>{cfg111(j);P.msg='Listo: premios dobles prendidos.';});};
  if($('adm-ev-x'))$('adm-ev-x').onclick=()=>op({op:'eco',ev:null},j=>{cfg111(j);P.msg='Listo: los premios dobles se cortaron.';});
  if($('adm-m-ok'))$('adm-m-ok').onclick=()=>{const m={};let mal='';d.querySelectorAll('[data-m111]').forEach(i=>{const v=Math.round(Number(String(i.value).replace(',','.'))),r=P.d.montos[i.dataset.m111];if(!(v>=r[1]&&v<=r[2]))mal=`«${BLQ_ECO.DEF[i.dataset.m111][3]}» va de ${r[1]} a ${r[2]}.`;m[i.dataset.m111]=v;});
    if(mal){P.msg=mal;pintar();return;}op({op:'eco',m},j=>{cfg111(j);P.msg='Listo: los montos quedaron guardados.';});};
  if($('adm-m-def'))$('adm-m-def').onclick=()=>{const m={};Object.keys(P.d.montos).forEach(k=>{m[k]=P.d.montos[k][0];});op({op:'eco',m},j=>{cfg111(j);P.msg='Listo: todos los montos volvieron a los de fábrica.';});};
  if($('adm-an-ok'))$('adm-an-ok').onclick=()=>{const t=$('adm-an').value.trim();if(!t){P.msg='Escribí el anuncio.';pintar();return;}op({op:'eco',an:{txt:t}},j=>{P.d.an=j.an;P.msg='Listo: el anuncio quedó publicado.';try{if(j.an&&j.an.id){const v=ls.json(AN_K,[]);v.push(j.an.id);ls.set(AN_K,JSON.stringify(v.slice(-30)));}ls.set(CFG_K,JSON.stringify({g:j.g,eco:j.eco,an:j.an,m:j.m||{},ev:j.ev||null,t:Date.now()}));}catch(_){}});};
  if($('adm-an-x'))$('adm-an-x').onclick=()=>op({op:'eco',an:null},j=>{P.d.an=null;P.msg='El anuncio se borró.';});
  const buscar=()=>{P.q=$('adm-q').value.trim();op({op:'buscar',q:P.q},j=>{P.lista=j.lista;});};
  if($('adm-qb')){$('adm-qb').onclick=buscar;$('adm-q').onkeydown=e=>{if(e.key==='Enter')buscar();};if(!P.lista)setTimeout(buscar,0);}
  d.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>op({op:'ver',quien:b.dataset.u},j=>{P.ver=j;}));
  if($('adm-back'))$('adm-back').onclick=()=>{P.ver=null;P.msg='';pintar();};
  const recargar=()=>op({op:'ver',quien:P.ver.u},j=>{P.ver=j;});
  if($('adm-aj'))$('adm-aj').onclick=()=>{const tipo=$('adm-tipo').value,modo=tipo==='his'?'poner':$('adm-modo').value,n=Number($('adm-n').value),mot=$('adm-mot').value.trim();
    if(!Number.isFinite(n)||$('adm-n').value===''){P.msg='Poné una cantidad.';pintar();return;}
    const que=tipo==='his'?`dejar su Historia de InvasorAR en el nivel ${n}`:`${modo==='poner'?'dejar':'sumarle'} ${fmt(n)} ${tipo==='oro'?'de oro':'pesos'}${modo==='poner'?' de saldo':''}`;
    if(!confirm(`¿${que[0].toUpperCase()+que.slice(1)} a ${P.ver.u}?`))return;
    op({op:'ajustar',quien:P.ver.u,tipo,modo,n,motivo:mot},()=>{P.msg='Listo: se le aplica la próxima vez que abra la app.';return recargar();});};
  if($('adm-tipo'))$('adm-tipo').onchange=()=>{$('adm-modo').disabled=$('adm-tipo').value==='his';};
  if($('adm-ban'))$('adm-ban').onclick=()=>{const on=!P.ver.ban;if(on&&!confirm(`¿Suspender a ${P.ver.u} de los rankings? Sus puntajes no se muestran hasta que lo vuelvas a habilitar.`))return;
    op({op:'ban',quien:P.ver.u,on},()=>recargar());};
  if($('adm-cui'))$('adm-cui').onclick=()=>{const u=P.ver.u;if(!confirm(`¿Sacarle el modo cuidado a ${u}? Hacelo sólo si te lo pide el adulto que lo puso.`))return;op({op:'cuidadoQuitar',quien:u},()=>{P.msg=`Listo: ${u} ya no tiene el modo cuidado. Queda en el registro.`;});};
  if($('adm-plata'))$('adm-plata').onclick=()=>{const u=P.ver.u;op({op:'plata',quien:u},j=>{if(P.ver&&P.ver.u===u)P.ver.plata=j;});};
  d.querySelectorAll('[data-rest]').forEach(b=>b.onclick=()=>{const u=P.ver.u,f=Number(b.dataset.rest),pl=Number(b.dataset.plata);
    if(!confirm(`¿Volver la estancia de ${u} a esta copia, con $${fmt(pl)}? Lo que hizo después de esa copia se pierde. Sus aparatos la traen solos.`))return;
    op({op:'restaurar',quien:u,fila:f},j=>{const m=`Listo: la estancia de ${u} volvió a la copia ($${fmt(j.plata)}). Sus aparatos la traen solos. Queda en el registro.`;return op({op:'plata',quien:u},k=>{if(P.ver&&P.ver.u===u)P.ver.plata=k;P.msg=m;});});});
  d.querySelectorAll('[data-borrar]').forEach(b=>b.onclick=()=>{if(!confirm('¿Borrar este puntaje? No se puede deshacer.'))return;op({op:'borrar',quien:P.ver.u,fila:Number(b.dataset.borrar),hoja:b.dataset.hoja},()=>{P.msg='Puntaje borrado.';return recargar();});});
}
const CSS=`.adm-toast{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);z-index:2147482000;max-width:min(92vw,440px);padding:10px 14px;border-radius:14px;border:1px solid #2c3a50;background:#141e2cf2;color:#f4f7fe;font:600 13.5px/1.35 system-ui,-apple-system,sans-serif;box-shadow:0 10px 30px #0008;cursor:pointer;text-align:left;transition:opacity .35s}
.adm-toast.out{opacity:0}
.adm-an{position:fixed;inset:0;z-index:2147482500;background:#05080ecc;display:flex;align-items:center;justify-content:center;padding:16px;font:500 15px/1.45 system-ui,-apple-system,sans-serif;color:#f4f7fe}
.adm-an-c{width:min(400px,100%);background:#141e2c;border:1px solid #283345;border-radius:20px;padding:20px 18px 16px;box-shadow:0 20px 60px #0009}
.adm-an-c b{font-size:18px}.adm-an-c p{margin:10px 0 0;white-space:pre-wrap}
.adm-ok,.adm-go{margin-top:16px;width:100%;min-height:48px;border:0;border-radius:14px;background:#7ce9e5;color:#06221f;font:800 15px system-ui,-apple-system,sans-serif;cursor:pointer}
.adm-go[disabled],.adm-b[disabled]{opacity:.5}
.adm-p{position:fixed;inset:0;z-index:2147482400;background:#05080ee0;display:flex;justify-content:center;align-items:stretch;padding:max(10px,env(safe-area-inset-top)) 10px max(10px,env(safe-area-inset-bottom));font:500 14.5px/1.4 system-ui,-apple-system,sans-serif;color:#f4f7fe}
.adm-c{width:min(560px,100%);display:flex;flex-direction:column;background:#0f1724;border:1px solid #243046;border-radius:20px;overflow:hidden}
.adm-c header{display:flex;align-items:center;justify-content:space-between;padding:14px 14px 10px 18px}.adm-c header b{font-size:18px}
.adm-xx{width:40px;height:40px;border-radius:12px;border:1px solid #2c3a50;background:#141e2c;color:#cfd8e6;font-size:16px;cursor:pointer}
.adm-c nav{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 10px}.adm-c nav button{flex:1 1 28%;padding:0 8px;min-height:40px;border-radius:12px;border:1px solid #2c3a50;background:#141e2c;color:#cfd8e6;font:700 14px system-ui,sans-serif;cursor:pointer}
.adm-c nav button[aria-selected=true]{background:#7ce9e5;color:#06221f;border-color:#7ce9e5}
.adm-body{flex:1;overflow:auto;padding:4px 16px 18px;-webkit-overflow-scrolling:touch}
.adm-body h3{margin:20px 0 8px;font-size:15px;color:#cfe}
.adm-lead,.adm-note,.adm-cur{color:#93a1b6;font-size:13px;margin:6px 0}.adm-msg{background:#1d2a3d;border-radius:12px;padding:10px 12px;margin:6px 0 10px}
.adm-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid #1e293b}
.adm-row small{display:block;color:#93a1b6;font-size:12.5px;font-weight:500}
.adm-row input[type=checkbox]{width:30px;height:30px;min-height:30px;accent-color:#F2C14E}
.adm-row input{width:84px;min-height:42px;border-radius:10px;border:1px solid #2c3a50;background:#0b121d;color:#fff;font:700 16px system-ui,sans-serif;text-align:center}
.adm-p textarea,.adm-p input[type=search],.adm-p input[type=text],.adm-p input[type=number]:not([data-eco]):not([data-eco-x]),.adm-p select{width:100%;box-sizing:border-box;min-height:44px;border-radius:12px;border:1px solid #2c3a50;background:#0b121d;color:#fff;font:500 16px system-ui,sans-serif;padding:8px 12px}
.adm-2{display:flex;gap:8px;align-items:center}.adm-2>*{flex:1}.adm-2 .adm-go{margin-top:8px}
.adm-b{min-height:44px;border-radius:12px;border:1px solid #2c3a50;background:#141e2c;color:#e7eef8;font:700 14px system-ui,sans-serif;padding:0 14px;cursor:pointer;margin-top:8px}
.adm-back{margin:0 0 10px}
.adm-li{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:10px 0;border:0;border-bottom:1px solid #1e293b;background:none;color:inherit;font:inherit;text-align:left}
.adm-li small{display:block;color:#93a1b6;font-size:12.5px}.adm-u{cursor:pointer;min-height:48px}
.adm-rest{margin-top:0;flex:none}
.adm-x{width:40px;height:40px;border-radius:10px;border:1px solid #3a2a33;background:#21151b;cursor:pointer;flex:none}
.adm-who{display:flex;gap:12px;align-items:center;margin:4px 0 10px}.adm-who small{display:block;color:#93a1b6}
.adm-av{display:inline-grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#1d2a3d;font-size:24px}.adm-av.s{width:30px;height:30px;font-size:17px;vertical-align:middle}
.adm-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.adm-kpi span{background:#141e2c;border:1px solid #243046;border-radius:14px;padding:10px;font-size:12px;color:#93a1b6}.adm-kpi b{display:block;font-size:18px;color:#fff}
.adm-form{display:grid;gap:8px}
.adm-acc{display:flex;gap:6px;align-items:center;flex:none}.adm-ap{margin-top:0;min-height:40px}
.adm-sub{font-weight:500;color:#93a1b6;font-size:12.5px;margin-left:4px}
.adm-tabla{display:grid;font-size:13.5px;border:1px solid #1e293b;border-radius:12px;overflow:hidden}
.adm-tr{display:grid;grid-template-columns:minmax(0,1.6fr) repeat(4,minmax(0,1fr));gap:4px;padding:8px 10px;border-top:1px solid #1e293b}.adm-tr span:not(:first-child){text-align:right;font-variant-numeric:tabular-nums}
.adm-th{border-top:0;background:#141e2c;color:#93a1b6;font-size:12px;font-weight:700}
.adm-p button:focus-visible,.adm-p input:focus-visible,.adm-p select:focus-visible,.adm-p textarea:focus-visible,.adm-ok:focus-visible{outline:3px solid #fff;outline-offset:2px}`;
window.ADMIN={es:()=>!!acct()&&ls.get(ADM_K)==='1',abrir,tomar,cfg,_hisSubir:hisSubir};
})();


}catch(e){setTimeout(function(){throw e;});}
/* ── 14_caras.js ── */
try{

/* ───────── v82 · La cara del gaucho como foto, para que la vean todos ─────────
   Va en todas las páginas (después de chat.js). Antes sólo vos veías tu cara; los demás veían 🧑‍🌾.
   · Subir: si usás la cara de tu gaucho (avatar 🧑‍🌾), la imagen que deja EstanciAR («bloques-cara-v1») se achica a
     48 px (~2 KB) y se sube una vez por cada cambio (accion «cara»). La planilla guarda la versión (cv).
   · Bajar: la lista de usuarios trae sólo la versión de cada cara (cv). Las que faltan o cambiaron se piden juntas, de a
     40 (accion «caras»), y quedan guardadas en este aparato («bloques-caras-v1»), así no se vuelven a bajar.
   · Mostrar: CARAS.url(nombre) da la imagen (o '' y la pide). Los que dibujan avatares ponen data-cara-u="nombre" en el
     círculo del 🧑‍🌾; cuando llega una cara, CARAS.pintar() la pone en todos los círculos que la esperan.
   API: window.CARAS = {GA, url(nombre), ver(usuarios), subir(forzar), pintar(raiz), img(nombre)} */
(function(){
'use strict';
if(window.CARAS)return;
const GA='🧑‍🌾',K='bloques-caras-v1',KS='bloques-cara-subida',KL='bloques-cara-v1';
const LB_DEF='https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec';
const ls={get(k){try{return localStorage.getItem(k);}catch(_){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(_){}},json(k,d){try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v;}catch(_){return d;}}};
const lc=s=>String(s||'').toLowerCase();
const acct=()=>{const a=ls.json('bloques-acct-v1',null);return a&&a.usuario&&a.token?a:null;};
const lbUrl=()=>ls.get('bloques-lb-url-v1')||LB_DEF;
const okUrl=u=>typeof u==='string'&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(u)&&u.length<=8000;
let C=ls.json(K,{});if(!C||typeof C!=='object')C={};
const pedidas=new Set();let cola=new Set(),tm=0;
async function call(p,ms=15000){const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),ms);
  try{const r=await fetch(lbUrl(),{method:'POST',body:JSON.stringify(p),headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',signal:ctl.signal,redirect:'follow'});
    const j=await r.json();if(!j||!j.ok)throw new Error(j&&j.error||'error');return j;}finally{clearTimeout(to);}}
function guardar(){const ks=Object.keys(C);if(ks.length>250){ks.sort((a,b)=>(C[a].t||0)-(C[b].t||0)).slice(0,ks.length-250).forEach(k=>delete C[k]);}ls.set(K,JSON.stringify(C));}
function prog(){if(!tm)tm=setTimeout(bajar,250);}
async function bajar(){tm=0;const L=[...cola].slice(0,40);cola=new Set([...cola].slice(40));if(!L.length)return;L.forEach(k=>pedidas.add(k));
  try{const j=await call({accion:'caras',nombres:L});const R=j.caras||{};let n=0;
    for(const k of Object.keys(R)){const x=R[k]||{};C[lc(k)]={v:String(x.v||''),url:okUrl(x.url)?x.url:'',t:Date.now()};n++;}
    if(n){guardar();pintar();try{window.dispatchEvent(new CustomEvent('bloques-caras'));}catch(_){}}}
  catch(_){L.forEach(k=>pedidas.delete(k));}   // sin conexión: se vuelve a pedir la próxima vez
  if(cola.size)prog();}
// La imagen de la cara de alguien (si la tenemos). Si no la tenemos, se pide (una vez por sesión).
function url(n){const k=lc(n);if(!k)return '';const me=acct();if(me&&lc(me.usuario)===k){const d=propia();if(d)return d;}
  const x=C[k];if(x&&x.url)return x.url;if(!x&&!pedidas.has(k)){cola.add(k);prog();}return '';}
// Con la lista de usuarios (que trae cv): pide las caras nuevas o que cambiaron.
function ver(L){if(!Array.isArray(L))return;let n=0;for(const u of L){if(!u||u.avatar!==GA||!u.cv)continue;const k=lc(u.usuario),x=C[k];if((!x||x.v!==u.cv)&&!pedidas.has(k+':'+u.cv)){pedidas.add(k+':'+u.cv);cola.add(k);n++;}}if(n)prog();}
function propia(){let d=ls.get(KL)||'';if(d[0]==='{'){try{d=JSON.parse(d).url||'';}catch(_){d='';}}return /^data:image\/(png|webp|jpeg);base64,/.test(d)&&d.length<200000?d:'';}
function img(n){const u=url(n);return u?`<img class="cara82" src="${u}" alt="">`:'';}
function css(){if(document.getElementById('cara82-css'))return;const s=document.createElement('style');s.id='cara82-css';
  s.textContent='.cara82-on{overflow:hidden!important;padding:0!important;font-size:0!important}.cara82-on>img.cara82{width:100%;height:100%;object-fit:cover;display:block;border-radius:inherit}';(document.head||document.documentElement).appendChild(s);}
// Pone la cara en los círculos que la esperan (los que tienen data-cara-u).
function pintar(root){root=root||document;try{css();root.querySelectorAll('[data-cara-u]').forEach(el=>{const k=lc(el.dataset.caraU),me=acct(),u=(me&&lc(me.usuario)===k&&propia())||(C[k]&&C[k].url);
  if(!u)return;const i=el.querySelector('img.cara82');if(i&&i.getAttribute('src')===u)return;el.innerHTML=`<img class="cara82" src="${u}" alt="">`;el.classList.add('cara82-on');});}catch(_){}}
// Subir la cara propia: sólo si usás el 🧑‍🌾 y la imagen cambió desde la última vez que se subió.
let subiendo=false;
function achicar(src,lado,q){return new Promise(res=>{const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=lado;const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.drawImage(im,0,0,lado,lado);
  let d=c.toDataURL('image/webp',q);if(!d.startsWith('data:image/webp'))d=c.toDataURL('image/png');res(d);}catch(_){res('');}};im.onerror=()=>res('');im.src=src;});}
function firma(s){let h=0;for(let i=0;i<s.length;i+=7)h=(h*31+s.charCodeAt(i))|0;return s.length+':'+h;}
async function subir(forzar){const a=acct();if(!a||a.avatar!==GA||subiendo)return false;const d=propia();if(!d)return false;
  const f=lc(a.usuario)+'|'+firma(d);if(!forzar&&ls.get(KS)===f)return false;subiendo=true;
  try{let s=await achicar(d,48,.82);if(s.length>6000)s=await achicar(d,40,.7);if(!s||s.length>6000)return false;
    const j=await call({accion:'cara',usuario:a.usuario,token:a.token,url:s});ls.set(KS,f);C[lc(a.usuario)]={v:String(j.cv||''),url:s,t:Date.now()};guardar();return true;}
  catch(_){return false;}finally{subiendo=false;}}
window.CARAS={GA,url,ver,subir,pintar,img,_cache:()=>C};
// Al abrir: subir si hace falta; y cuando EstanciAR cambia la cara (en esta u otra pestaña), de nuevo.
setTimeout(()=>{subir(false);pintar();},3500);
window.addEventListener('storage',e=>{if(e.key===KL||e.key==='bloques-acct-v1')setTimeout(()=>subir(false),800);});
setInterval(()=>{if(!document.hidden)subir(false);},90000);
/* ── v83 · La cara en los asientos de cada juego (TrucAR, UnoAR, LudAR, PoolAR, PoblAR, AjedrezAR): esos juegos dibujan
   el círculo del avatar sin el nombre (span.av con el 🧑‍🌾). Acá se busca el nombre que está al lado del círculo
   (el <b> del asiento; «Vos» = tu cuenta) y se le pone data-cara-u, así pintar() pone la cara cuando la tiene.
   Sólo mira los círculos con el 🧑‍🌾: los de la compu (🤖, 🦉…) ni se tocan. Barato: una pasada cada vez que cambia algo,
   como mucho cada 400 ms. */
const PAG83=((location.pathname.split('/').pop()||'').replace(/\.html$/,'')||'index').toLowerCase();
if(/^(truco|uno|ludo|ajedrez|pool|poblar)/.test(PAG83)){
  const nom=t=>{t=String(t||'').trim();if(/^vos\b/i.test(t)){const a=acct();return a&&a.usuario||'';}const m=/^[\wÁÉÍÓÚÑÜáéíóúñü][\wÁÉÍÓÚÑÜáéíóúñü.\-]{0,23}/.exec(t);return m&&!/^(compu|libre|esperando)$/i.test(m[0])?m[0]:'';};
  const cerca=el=>{let p=el.parentElement;for(let i=0;i<3&&p;i++,p=p.parentElement){const b=[...p.querySelectorAll('b,strong,.nm,.nombre,.name')].find(x=>!x.contains(el)&&!el.contains(x)&&(x.textContent||'').trim());if(b)return nom(b.textContent);}return '';};
  const pasada=()=>{try{let n=0;document.querySelectorAll('.av').forEach(el=>{const t=(el.textContent||'').trim();if(el.dataset.caraU||t!==GA)return;const u=cerca(el);if(!u)return;el.dataset.caraU=u;url(u);n++;});if(n)pintar();}catch(_){}};
  let tm83=0;const pedir=()=>{if(!tm83)tm83=setTimeout(()=>{tm83=0;pasada();},400);};
  const arrancar=()=>{pasada();try{new MutationObserver(pedir).observe(document.body,{childList:true,subtree:true});}catch(_){}window.addEventListener('bloques-caras',pedir);};
  if(document.body)arrancar();else addEventListener('DOMContentLoaded',arrancar);
}
})();


}catch(e){setTimeout(function(){throw e;});}
/* ── 15_jugo.js ── */
try{

/* ───────── v83 · Movimiento y «jugo» de los juegos (pedido del 31/10: «mejorar las animaciones de la app y de los
   juegos» y «que los juegos sean estimulantes, cada uno a su medida, sin ser abusivos») ─────────
   Va en todas las páginas (lo inyectan build.sh y package.sh, después de caras.js). En EstanciAR, InvasorAR y MarcAR no
   hace nada (tienen su propio movimiento); adentro de la ventanita de la estancia, los juegos sí lo usan.

   · Respuesta al tocar: los botones se hunden un poco al apretarlos y vuelven con un rebote chico (sólo los que no
     tienen ya una transformación propia, para no correr nada de lugar).
   · Paneles: la hoja (#modal), el menú ☰ (#side) y el cartel del final (#over) también SALEN animados (antes
     desaparecían de golpe). Usa GESTOS.salida: el original se oculta enseguida, así la lógica no espera nada.
   · Cartel del final: entra con un «pop», los números cuentan hasta su valor (con una copia encima: el texto real no
     cambia) y, si ganaste, cae papel picado una sola vez.
   · Jugo por juego: JUGO.ev(juego, evento, dato) lo llama el sfx() de cada juego (también con el sonido apagado).
     Chispas, polvo, estrellas, un temblor sutil, un «×2» cuando encadenás aciertos. Nada en bucle, nada que apure.
   · «Reducir movimiento» del sistema: sin partículas, sin temblores y sin rebotes (queda sólo lo necesario).
   API: window.JUGO = {ev, burst, confeti, temblor, pop, texto, contar, combo, quieto} */
(function(){
'use strict';
if(window.JUGO)return;
const PAG=((location.pathname.split('/').pop()||'').replace(/\.html$/,'')||'index').toLowerCase();
const FUERA=/^(estancia|invasores|marcar|estancia-armado|invasores-armado)/.test(PAG);
const quieto=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches||localStorage.getItem('bloques-efectos')==='0';}catch(_){return false;}};
const noop=()=>{};

/* ── v85 · «Animaciones» en ☰ › Ajustes › Gráficos (pedido del 1/11). Apagadas = 'bloques-efectos' '0' (viaja con la
   cuenta). En TODAS las páginas: sin partículas, temblores ni rebotes (quieto()), y las animaciones y transiciones de
   CSS quedan instantáneas (duran 1 ms, así los eventos de fin siguen llegando y nada se queda esperando). Las cartas que
   viajan (VUELO) pasan a la versión corta. No toca lo que se dibuja en los lienzos de los juegos (es el juego mismo). */
const EK='bloques-efectos';
const efectos=()=>{try{return localStorage.getItem(EK)!=='0';}catch(_){return true;}};
function aplicarEfectos(){const off=!efectos(),r=document.documentElement;if(!r)return;r.classList.toggle('sin-anim',off);
  if(off&&!document.getElementById('sin-anim-css')){const s=document.createElement('style');s.id='sin-anim-css';
    s.textContent='html.sin-anim *,html.sin-anim *::before,html.sin-anim *::after{animation-duration:1ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:1ms!important;transition-delay:0s!important;scroll-behavior:auto!important}';
    (document.head||r).appendChild(s);}}
function setEfectos(on){try{localStorage.setItem(EK,on?'1':'0');}catch(_){}aplicarEfectos();}
aplicarEfectos();
addEventListener('storage',e=>{if(e.key===EK)aplicarEfectos();});
addEventListener('bloques-sync',aplicarEfectos);
addEventListener('pageshow',aplicarEfectos);

/* ── v85 · «Más reglas» plegado en las hojas de «Partida nueva» (pedido del 1/11: «la selección de reglas y los menús
   están muy sobrecargados en TODOS los juegos»). Arriba quedan pocas decisiones (contra quién, cuántos, nivel); el resto
   va adentro de un renglón que dice lo elegido («A 30 · Sin flor · Ranked») y se abre al tocarlo. Recuerda si lo dejaste
   abierto (por juego, en este aparato: '<juego>-mas-reglas').
   MASREGLAS.html(juego, resumen, cuerpo) → HTML · MASREGLAS.cablear() → engancha los que haya en la página. */
const MR_CSS=`.mreg{margin:16px 0 4px;border-radius:12px;border:1px solid rgba(128,128,128,.32);border:1px solid color-mix(in srgb,currentColor 20%,transparent);background:rgba(128,128,128,.05)}
.mreg>summary{list-style:none;display:flex;align-items:center;gap:10px;padding:10px 14px;min-height:48px;box-sizing:border-box;cursor:pointer;font-weight:700;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.mreg>summary::-webkit-details-marker{display:none}
.mreg-t{flex:none}
.mreg-r{flex:1;min-width:0;text-align:right;font-weight:500;opacity:.68;font-size:.86em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mreg>summary::after{content:'';flex:none;width:7px;height:7px;border-right:2px solid;border-bottom:2px solid;transform:rotate(45deg);margin:-4px 2px 0 0;opacity:.55;transition:transform .2s}
.mreg[open]>summary::after{transform:rotate(-135deg);margin-top:4px}
.mreg[open]>summary .mreg-r{visibility:hidden}
.mreg>summary:focus-visible{outline:2px solid currentColor;outline-offset:2px;border-radius:12px}
.mreg-b{padding:0 12px 12px}
.mreg-b>h4:first-child,.mreg-b>h3:first-child{margin-top:2px}`;
function mrCss(){if(document.getElementById('mreg-css'))return;const s=document.createElement('style');s.id='mreg-css';s.textContent=MR_CSS;(document.head||document.documentElement).appendChild(s);}
const mrK=j=>String(j||'juego')+'-mas-reglas';
function mrAbierto(j){try{return localStorage.getItem(mrK(j))==='1';}catch(_){return false;}}
function mrHtml(j,resumen,cuerpo){mrCss();const r=(Array.isArray(resumen)?resumen.filter(Boolean).join(' · '):resumen)||'';
  return `<details class="mreg" data-mreg="${String(j).replace(/"/g,'')}"${mrAbierto(j)?' open':''}><summary><span class="mreg-t">Más reglas</span><span class="mreg-r">${r}</span></summary><div class="mreg-b">${cuerpo}</div></details>`;}
// «toggle» no burbujea, pero se escucha en captura: un solo oyente para todas las hojas (los juegos rehacen el HTML en cada toque).
// Sólo cuenta lo que hizo la persona: al dibujarse ya abierto también llega un «toggle», que no cambia nada.
document.addEventListener('toggle',e=>{const d=e.target;if(!d||!d.matches||!d.matches('details.mreg[data-mreg]'))return;
  try{localStorage.setItem(mrK(d.dataset.mreg),d.open?'1':'0');}catch(_){}},true);
function mrCablear(){}
window.MASREGLAS={html:mrHtml,cablear:mrCablear,abierto:mrAbierto};

if(FUERA){window.JUGO={ev:noop,burst:noop,confeti:noop,temblor:noop,pop:noop,texto:noop,contar:noop,combo:()=>0,quieto,efectos,setEfectos};return;}

/* ── Estilos comunes (variables de movimiento: los juegos y la app pueden usarlas) ── */
const css=`:root{--j-ease:cubic-bezier(.2,.8,.2,1);--j-ease-in:cubic-bezier(.4,0,1,1);--j-rebote:cubic-bezier(.34,1.56,.64,1);--j-rapido:120ms;--j-medio:220ms;--j-lento:360ms}
.j-fx{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147482500}
.j-txt{position:fixed;left:0;top:0;pointer-events:none;z-index:2147482600;font:900 22px/1 system-ui,-apple-system,"Segoe UI",sans-serif;color:#ffe08a;
  text-shadow:0 2px 0 #0008,0 0 14px #ffb84d88;white-space:nowrap;will-change:transform,opacity}
.j-cnt{position:fixed;pointer-events:none;z-index:2147482600;display:flex;align-items:center;justify-content:center;white-space:nowrap}`;
function ponerCss(){if(document.getElementById('jugo-css'))return;const s=document.createElement('style');s.id='jugo-css';s.textContent=css;(document.head||document.documentElement).appendChild(s);}
ponerCss();

/* ── Dónde tocó la persona por última vez (para que el jugo salga donde pasó la jugada) ── */
const ULT={x:innerWidth/2,y:innerHeight/2,t:0};
addEventListener('pointerup',e=>{ULT.x=e.clientX;ULT.y=e.clientY;ULT.t=performance.now();},{capture:true,passive:true});
const centro=el=>{const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};};
const q=s=>{if(!s)return null;if(s.nodeType)return s;for(const x of String(s).split('|')){const el=document.querySelector(x);if(el&&el.getClientRects().length)return el;}return null;};
// Punto para un evento: el último toque si fue hace poco (jugada propia); si no, el centro del elemento dado.
function punto(sel,recienteMs=1500){const el=q(sel);if(performance.now()-ULT.t<recienteMs)return {x:ULT.x,y:ULT.y};if(el){const c=centro(el);return {x:c.x,y:c.y};}return {x:innerWidth/2,y:innerHeight/2};}

/* ── Partículas: un lienzo que sólo existe mientras hay algo volando ── */
const FX={c:null,g:null,ps:[],raf:0,dpr:1,t:0};
function lienzo(){if(FX.c)return true;const c=document.createElement('canvas');c.className='j-fx';c.setAttribute('aria-hidden','true');
  FX.dpr=Math.min(2,devicePixelRatio||1);c.width=innerWidth*FX.dpr;c.height=innerHeight*FX.dpr;const g=c.getContext('2d');if(!g)return false;
  g.scale(FX.dpr,FX.dpr);document.body.appendChild(c);FX.c=c;FX.g=g;FX.t=performance.now();return true;}
function cuadro(now){const g=FX.g,dt=Math.min(40,now-FX.t)/16.67;FX.t=now;g.clearRect(0,0,innerWidth,innerHeight);
  FX.ps=FX.ps.filter(p=>{p.vida-=dt*16.67;if(p.vida<=0)return false;p.vx*=p.roce;p.vy=p.vy*p.roce+p.grav*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
    const k=Math.max(0,Math.min(1,p.vida/p.vida0)),a=p.tipo==='confeti'?Math.min(1,k*3):k;g.globalAlpha=a;g.fillStyle=p.col;
    if(p.tipo==='confeti'){g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.scale(1,Math.cos(p.rot*1.7));g.fillRect(-p.tam,-p.tam*.45,p.tam*2,p.tam*.9);g.restore();}
    else if(p.tipo==='estrella'){const s=p.tam*(.6+.4*k);g.beginPath();for(let i=0;i<8;i++){const r=i%2?s*.4:s,an=p.rot+i*Math.PI/4;g.lineTo(p.x+Math.cos(an)*r,p.y+Math.sin(an)*r);}g.closePath();g.fill();}
    else if(p.tipo==='polvo'){g.beginPath();g.arc(p.x,p.y,p.tam*(1.6-k*.6),0,7);g.fill();}
    else{g.beginPath();g.arc(p.x,p.y,p.tam*(.4+.6*k),0,7);g.fill();}
    return p.y<innerHeight+40;});
  g.globalAlpha=1;
  if(FX.ps.length)FX.raf=requestAnimationFrame(cuadro);else{FX.raf=0;FX.c.remove();FX.c=FX.g=null;}}
function soltar(){if(!FX.raf)FX.raf=requestAnimationFrame(cuadro);}
const TOPE=140;   // nunca más de esto en pantalla: cuida el celular
// burst(x, y, {n, col:[colores], vel, grav, vida, tipo:'chispa'|'estrella'|'polvo', tam, arriba})
function burst(x,y,o={}){if(quieto()||!document.body||!lienzo())return;const n=Math.min(o.n||14,TOPE-FX.ps.length),cols=o.col||['#ffe08a','#ffb84d','#fff'];
  for(let i=0;i<n;i++){const an=o.arriba?(-Math.PI/2+(Math.random()-.5)*1.6):Math.random()*Math.PI*2,v=(o.vel||3.2)*(.45+Math.random()*.75),vida=(o.vida||650)*(.7+Math.random()*.5);
    FX.ps.push({x,y,vx:Math.cos(an)*v,vy:Math.sin(an)*v,grav:o.grav==null?.1:o.grav,roce:o.roce||.95,vida,vida0:vida,col:cols[i%cols.length],tam:(o.tam||3)*(.7+Math.random()*.6),
      rot:Math.random()*6,vr:(Math.random()-.5)*.3,tipo:o.tipo||'chispa'});}
  soltar();}
// Papel picado desde arriba: una sola vez por festejo, cantidad moderada.
let ultConf=0;
function confeti(cols,n){if(quieto()||!document.body)return;const now=performance.now();if(now-ultConf<1800)return;ultConf=now;if(!lienzo())return;
  cols=cols||['#74b9e8','#ffffff','#f2c14e','#57d49b','#ef6f6c'];n=Math.min(n||46,TOPE-FX.ps.length);
  for(let i=0;i<n;i++){const vida=1700+Math.random()*900;FX.ps.push({x:Math.random()*innerWidth,y:-10-Math.random()*innerHeight*.25,vx:(Math.random()-.5)*2.4,vy:1+Math.random()*2.2,
    grav:.035,roce:.992,vida,vida0:vida,col:cols[i%cols.length],tam:3.2+Math.random()*2.6,rot:Math.random()*6,vr:(Math.random()-.5)*.25,tipo:'confeti'});}
  soltar();}

/* ── Temblor sutil (se suma a lo que ya tenga el elemento) ── */
function temblor(sel,amp=3,ms=240){if(quieto())return;const el=q(sel);if(!el||!el.animate)return;const a=amp,k=[0,-a,a*.8,-a*.55,a*.35,-a*.15,0].map((d,i)=>({transform:`translate(${d}px,${i%2?d*.35:0}px)`}));
  try{el.animate(k,{duration:ms,easing:'ease-out',composite:'add'});}catch(_){try{el.animate(k,{duration:ms,easing:'ease-out'});}catch(__){}}}
// Un «pop» de escala en un elemento (dado, botón, ficha…)
function pop(sel,s=1.14,ms=280){if(quieto())return;const el=q(sel);if(!el||!el.animate)return;const k=[{transform:'scale(1)'},{transform:`scale(${s})`,offset:.35},{transform:'scale(1)'}];
  try{el.animate(k,{duration:ms,easing:'cubic-bezier(.34,1.56,.64,1)',composite:'add'});}catch(_){try{el.animate(k,{duration:ms});}catch(__){}}}
// Texto que sube y se va («×3», «+1», «¡Flor!»)
function texto(t,x,y,o={}){if(quieto()||!document.body)return;const el=document.createElement('div');el.className='j-txt';el.textContent=t;el.setAttribute('aria-hidden','true');
  if(o.col)el.style.color=o.col;if(o.tam)el.style.fontSize=o.tam+'px';document.body.appendChild(el);const w=el.offsetWidth,h=el.offsetHeight;
  const X=Math.max(8,Math.min(innerWidth-w-8,x-w/2)),Y=Math.max(8,y-h/2);
  const an=el.animate([{transform:`translate(${X}px,${Y+8}px) scale(.6)`,opacity:0},{transform:`translate(${X}px,${Y-6}px) scale(1.12)`,opacity:1,offset:.25},{transform:`translate(${X}px,${Y-26}px) scale(1)`,opacity:1,offset:.7},{transform:`translate(${X}px,${Y-40}px) scale(.96)`,opacity:0}],{duration:o.ms||900,easing:'ease-out'});
  an.onfinish=()=>el.remove();setTimeout(()=>el.remove(),(o.ms||900)+200);}

/* ── Rachas cortas («combo»): aciertos seguidos dentro de una ventana de tiempo ── */
const CB={};
function combo(clave,ventana=4500){const now=performance.now(),c=CB[clave]||{n:0,t:0};c.n=now-c.t<=ventana?c.n+1:1;c.t=now;CB[clave]=c;return c.n;}

/* ── Números que cuentan hasta su valor (una copia encima: el texto real no cambia nunca) ── */
const NUM=/^([+\-−]?)(\d{1,3}(?:\.\d{3})+|\d+)(\s*(?:pts|puntos|XP|de oro|oro)?)$/;
function contar(el,ms=650,desde=0){if(quieto()||!el||!el.isConnected)return;const s=(el.textContent||'').trim(),m=NUM.exec(s);if(!m)return;const fin=parseInt(m[2].replace(/\./g,''),10);if(!(fin>=2)||fin>999999||desde>=fin)return;
  const r=el.getBoundingClientRect();if(!r.width||!r.height)return;
  const arriba=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!arriba||!(arriba===el||el.contains(arriba)||arriba.contains(el)))return;   // tapado por otra hoja: no se cuenta
  const cs=getComputedStyle(el),g=document.createElement('div');g.className='j-cnt';g.setAttribute('aria-hidden','true');
  Object.assign(g.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',font:cs.font,color:cs.color,letterSpacing:cs.letterSpacing,justifyContent:cs.textAlign==='left'||cs.textAlign==='start'?'flex-start':cs.textAlign==='right'||cs.textAlign==='end'?'flex-end':'center'});
  const prev=el.style.color;el.style.color='transparent';document.body.appendChild(g);const t0=performance.now(),fmt=n=>m[1]+n.toLocaleString('es-AR')+m[3];
  (function paso(now){const k=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-k,3);g.textContent=fmt(Math.round(desde+(fin-desde)*e));if(k<1&&el.isConnected)requestAnimationFrame(paso);else{g.remove();el.style.color=prev;}})(t0);}

/* ── Respuesta al tocar: se hunde y vuelve con un rebote chico ── */
const TOCABLE='button,[role="button"],.btn,.hub-game,.tool-btn,a.cta,label.chip';
let apretado=null;
function soltarBoton(){const el=apretado;apretado=null;if(!el||quieto())return;try{el.getAnimations().forEach(a=>{if(a.id==='j-press')a.cancel();});
  el.animate([{transform:'scale(.95)'},{transform:'scale(1.025)',offset:.55},{transform:'scale(1)'}],{duration:230,easing:'ease-out'});}catch(_){}}
addEventListener('pointerdown',e=>{if(quieto()||e.button>0)return;const el=e.target&&e.target.closest&&e.target.closest(TOCABLE);if(!el||el.disabled||el.closest('.no-press,canvas'))return;
  const r=el.getBoundingClientRect();if(r.width>420||r.height>220)return;   // nada grande (paneles, tableros)
  const cs=getComputedStyle(el);if(cs.transform!=='none'||cs.position==='fixed'&&r.width<60&&el.closest('.cx-toast'))return;
  try{const a=el.animate([{transform:'scale(1)'},{transform:'scale(.95)'}],{duration:90,easing:'ease-out',fill:'forwards'});a.id='j-press';apretado=el;}catch(_){}},{capture:true,passive:true});
['pointerup','pointercancel','dragstart'].forEach(t=>addEventListener(t,soltarBoton,{capture:true,passive:true}));
addEventListener('pointerout',e=>{if(apretado&&e.target===apretado&&!apretado.contains(e.relatedTarget))soltarBoton();},{capture:true,passive:true});

/* ── Paneles de los juegos: salida animada (#modal, #side, #over) y entrada del cartel final ── */
const PANELES={modal:{panel:'.sheet',dir:'abajo',ms:170},side:{panel:'.side-panel',dir:'derecha',ms:170},over:{dir:'nada',ms:160}};
const JUEGOS_PAG=/^(truco|uno|ludo|ajedrez|pool|poblar|sudoku|solitario|buscaminas|laberinto)/;
if(JUEGOS_PAG.test(PAG)){
  try{const D=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'hidden');
    if(D&&D.set&&D.get)Object.defineProperty(HTMLElement.prototype,'hidden',{configurable:true,enumerable:D.enumerable,get(){return D.get.call(this);},
      set(v){try{if(v&&!D.get.call(this)&&this.id&&PANELES[this.id]&&window.GESTOS&&!quieto())GESTOS.salida(this,PANELES[this.id]);}catch(_){}D.set.call(this,v);}});}catch(_){}
}
// El cartel del final: entra con pop, los números cuentan y, si ganaste, papel picado.
const GANE=/ganaste|le ganaste|te quedaste sin cartas|ganaron ustedes|ganamos|¡ganó tu equipo/i;
function overMostrado(el){const card=el.firstElementChild||el;if(!quieto()&&card.animate)try{card.animate([{transform:'translateY(14px) scale(.94)',opacity:0},{transform:'translateY(-2px) scale(1.015)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)'});}catch(_){}
  const h=(el.querySelector('h3,h2')||el).textContent||'',ic=(el.querySelector('.ic')||{}).textContent||'';
  if(/🏆/.test(ic)&&(GANE.test(h)||/en este aparato/i.test(el.textContent||'')))setTimeout(()=>confeti(),120);
  setTimeout(()=>{let n=0;el.querySelectorAll('b,strong,.num,.n,td,span').forEach(x=>{if(n<4&&x.children.length===0&&NUM.test((x.textContent||'').trim())){contar(x);n++;}});},90);}
function vigilarOver(){const el=document.getElementById('over');if(!el||el.__jugo)return;el.__jugo=1;let antes=el.hidden;
  new MutationObserver(()=>{const ahora=el.hidden;if(antes&&!ahora)overMostrado(el);antes=ahora;}).observe(el,{attributes:true,attributeFilter:['hidden']});}
if(JUEGOS_PAG.test(PAG)){if(document.readyState==='loading')addEventListener('DOMContentLoaded',vigilarOver);else vigilarOver();}

/* ── Inicio (BloqueAR): un solo momento al entrar (las tarjetas de los juegos aparecen escalonadas, una vez por
      sesión) y el oro que sube contando desde lo último que viste (si ganaste algo jugando). ── */
const SS={get(k){try{return sessionStorage.getItem(k);}catch(_){return null;}},set(k,v){try{sessionStorage.setItem(k,v);}catch(_){}}};
function hubMomento(){if(quieto()||SS.get('jugo-hub'))return;SS.set('jugo-hub','1');
  const L=[...document.querySelectorAll('#hub .hub-game, #ini .ini-hoy, #ini .ini-tarea, #ini .ini-viva, #ini .ini-mini, #ini .ini-amigo')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().top<innerHeight).slice(0,12);   // v89: también lo que se ve del inicio nuevo
  L.forEach((e,i)=>{try{e.animate([{opacity:0,transform:'translateY(12px) scale(.97)'},{opacity:1,transform:'none'}],{duration:320,delay:60+i*32,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});}catch(_){}});}
function hubOro(){const el=document.querySelector('#ini-oro [data-oro-saldo]')||document.querySelector('#hub-oro [data-oro-saldo]');   // v89: el oro del inicio nuevo
if(!el)return;const v=parseInt((el.textContent||'').replace(/\D/g,''),10);if(!(v>=0))return;
  const k='jugo-oro-visto',antes=parseInt(SS.get(k)||'',10);SS.set(k,String(v));
  if(antes>=0&&v>antes){setTimeout(()=>{contar(el,700,antes);const c=centro(el);burst(c.x,c.y,{n:10,col:C.oro,arriba:true,grav:-.01,vel:2,vida:650});},350);}}
if(/^(index|bloques)$/.test(PAG)){const mira=()=>{const h=document.getElementById('hub');if(!h)return;let antes=h.hidden;const ver=()=>{hubMomento();setTimeout(hubOro,60);};
  if(!h.hidden)setTimeout(ver,120);new MutationObserver(()=>{const ahora=h.hidden;if(antes&&!ahora)setTimeout(ver,60);antes=ahora;}).observe(h,{attributes:true,attributeFilter:['hidden']});};
  if(document.readyState==='loading')addEventListener('DOMContentLoaded',mira);else mira();}

/* ── Jugo por juego. Criterio: lo bueno se festeja en proporción (un acierto, chispitas; ganar, papel picado);
      lo malo se nota con un temblor chiquito y nada más; nada se repite solo ni apura a nadie. ── */
const C={oro:['#ffe08a','#ffb84d','#fff6d6'],celeste:['#74b9e8','#ffffff','#f2c14e'],uno:['#e5574a','#f6c453','#4fae6a','#3f86d6'],
  polvo:['#c9b38f','#a8916d','#e6d6b6'],rojo:['#ff6b5b','#ffb27a','#ffd7a8'],hoja:['#ff9fc0','#ffd1e1','#fff'],verde:['#57d49b','#bff2d8','#fff'],humo:['#3a3a3a','#6a5a4a','#8a7a6a']};
const H={
  truco(k,x){
    if(k==='truco')temblor('#felt|#eq-felt',2);else if(k==='retruco')temblor('#felt|#eq-felt',3);else if(k==='vale4'){temblor('#felt|#eq-felt',4,300);}
    else if(k==='flor'){const p=punto('#felt|#eq-felt',0);burst(p.x,p.y,{n:16,col:C.hoja,tipo:'estrella',tam:4,vel:2.6,grav:.03});}
    else if(k==='puntos'){const p=punto('#score|#eq-top',0);burst(p.x,p.y,{n:6+Math.min(6,x||1)*2,col:C.oro,arriba:true,grav:-.02,vel:2.2,vida:700});}
    else if(k==='gano')confeti(C.celeste);},
  uno(k){
    if(k==='uno'){const p=punto('#me',0);burst(p.x,p.y,{n:22,col:C.uno,vel:4,tam:3.4});temblor('#hand',2);}
    else if(k==='gano')confeti(C.uno);},
  ludo(k){
    if(k==='comer'){const p=punto('#tab');burst(p.x,p.y,{n:18,col:C.rojo,vel:3.6});temblor('#tabwrap|#tab',3);}
    else if(k==='comido')temblor('#tabwrap|#tab',2,200);
    else if(k==='meta'){const p=punto('#tab');burst(p.x,p.y,{n:14,col:C.oro,tipo:'estrella',tam:4.5,vel:2.8,grav:.02});}
    else if(k==='seis')pop('#dado',1.18);},
  ajedrez(k){
    const dest=()=>{const L=[...document.querySelectorAll('#board .sq.last')].find(s=>s.querySelector('.pz'));return L||null;};
    if(k==='comer'){const d=dest();const p=d?centro(d):punto('#board');burst(p.x,p.y,{n:12,col:C.polvo,tipo:'polvo',tam:3,vel:2,grav:.02,vida:520});}
    else if(k==='jaque'){const b=q('#bwrap|#board');if(b&&b.animate&&!quieto())try{b.animate([{boxShadow:'0 0 0 0 #ef6f6c00'},{boxShadow:'0 0 0 4px #ef6f6caa'},{boxShadow:'0 0 0 0 #ef6f6c00'}],{duration:520,easing:'ease-out'});}catch(_){}}
    else if(k==='enroque'){const d=dest();if(d){const p=centro(d);burst(p.x,p.y,{n:8,col:C.oro,tipo:'estrella',tam:3,vel:1.8,grav:0});}}
    else if(k==='gano')confeti(['#f4ead5','#2b2b2b','#f2c14e','#b07a3c']);},
  pool(k){if(k==='gano')confeti(['#1f7a4d','#f2c14e','#ffffff','#e5574a']);},
  solos(k){
    const juego=PAG;
    if((k==='palo'||k==='linea')&&juego==='sudoku')return;   // v84: el sudoku va sobrio, sin festejos por línea
    if(k==='palo'||k==='linea'){const n=combo(juego+':ok',k==='palo'?5000:9000),p=punto(juego==='sudoku'?'#tab':'#mesa');
      burst(p.x,p.y,{n:k==='linea'?18:10,col:k==='linea'?C.verde:C.oro,tipo:'estrella',tam:k==='linea'?4:3.2,vel:k==='linea'?3:2.3,grav:.02});
      if(n>=2)texto('×'+n,p.x,p.y-24,{col:n>=4?'#ffd36e':'#fff1c2',tam:Math.min(30,18+n*2)});}
    else if(k==='pum'){const p=punto('#tab');burst(p.x,p.y,{n:20,col:C.humo,tipo:'polvo',tam:4,vel:3,grav:-.01,vida:800});temblor('#tab|#vp',5,320);}
    else if(k==='gano'){try{document.querySelectorAll('.j-txt').forEach(e=>e.remove());}catch(_){}   // v117: los «×N» de la seguidilla quedaban un rato encima del cartel de fin (el «×52» de SolitARio)
      confeti(juego==='solitario'?['#e5574a','#2b2b2b','#ffffff','#f2c14e']:C.verde.concat(['#74b9e8']));}},
  poblar(k,x){   // v84: x = {x,y} de la pieza recién construida (PoblAR la calcula); si no viene, como antes
    const aca=()=>x&&isFinite(x.x)&&isFinite(x.y)?x:punto('#board|svg');
    if(k==='town'){const p=aca();burst(p.x,p.y,{n:18,col:C.oro,tipo:'estrella',tam:4,vel:2.8,grav:.02});}
    else if(k==='ranch'){const p=aca();burst(p.x,p.y,{n:10,col:C.oro,vel:2.2});}
    else if(k==='road'){const p=aca();burst(p.x,p.y,{n:6,col:C.polvo,tipo:'polvo',tam:2.4,vel:1.5,grav:0,vida:420});}
    else if(k==='robber')temblor('#board|svg',2);
    else if(k==='win')confeti(['#f2c14e','#b5512e','#57a35d','#3f86d6','#fff']);}
};
function ev(g,k,x){try{if(document.hidden)return;const f=H[g];if(f)f(k,x);}catch(_){}}

window.JUGO={ev,burst,confeti,temblor,pop,texto,contar,combo,quieto,punto,efectos,setEfectos};
})();


/* ───────── v96 · Fin de partida común (opción B, elegida el 12/11): el resultado a pantalla completa ─────────
   Cada juego sigue armando su cartel como siempre (over()/center() con .ccard). Al entrar a su función de fin avisa con
   BLQ_FIN.pend(); cuando el cartel aparece, acá se reacomoda: arriba el festejo (ícono, título, detalle), en el medio lo
   demás (casillas, premios, logros) y abajo, fijos, los botones del juego más «Compartir» y «Ver el tablero».
   No cambia qué botones hay ni lo que hacen, ni nada de lo que se guarda. Llave de emergencia: localStorage 'bloques-fin-b'='0'. */
(function(){
'use strict';
if(window.BLQ_FIN)return;
const ls=k=>{try{return localStorage.getItem(k);}catch(_){return null;}};
const N={truco:'TrucAR',uno:'UnoAR',ludo:'LudAR',ajedrez:'AjedrezAR',pool:'PoolAR',sudoku:'SudokAR',buscaminas:'BuscaminAR',solitario:'SolitARio',laberinto:'LaberintAR',invasores:'InvasorAR',marcar:'MarcAR',poblar:'PoblAR',fortinar:'FortinAR',bloquear:'BloqueAR'};
const ARTE={estancia:'webp',pampa:'webp',marcar:'webp',fortinar:'webp'};   // el resto son .svg (los arma armar.py desde el Inicio)
const COLOR={truco:['#2d6a4a','#10231a'],uno:['#1f5a66','#0c2026'],ludo:['#5a3b1f','#1c130a'],ajedrez:['#5a4630','#1a140d'],pool:['#1f6a4a','#0c2219'],sudoku:['#1d3a63','#0E1626'],buscaminas:['#3f6a2a','#12200c'],
  solitario:['#1f6a4a','#0c2219'],laberinto:['#1a2f7a','#070b1c'],invasores:['#3a1f6a','#0d0720'],marcar:['#5a3b1f','#140d06'],poblar:['#1f5a66','#0a1c22'],fortinar:['#4a5a1f','#12160a'],bloquear:['#1d3a63','#0E1626']};
let PEND=0,OBS=null;
const juego=()=>{try{return (window.BLQ_UI&&BLQ_UI.juego&&BLQ_UI.juego())||(location.pathname.match(/(\w+)\.html$/)||[])[1]||'bloquear';}catch(_){return 'bloquear';}};
function css(){if(document.getElementById('bq-fin-css'))return;const s=document.createElement('style');s.id='bq-fin-css';s.textContent=`
.bq-fin-on{position:fixed!important;inset:0!important;z-index:60!important;padding:0!important;display:block!important;background:var(--monte,#0E1626)!important;transition:opacity .2s ease}
.bq-fin-on[hidden]{display:none!important}
.bq-fin-on.bq-fin-mira{opacity:0;pointer-events:none}
html body .bq-fin-on .ccard.bq-fin,html.bq-piel:not(.bq-sin-cartel) .bq-fin-on .ccard.bq-fin{position:absolute!important;inset:0!important;width:auto!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border-radius:0!important;border:0!important;box-shadow:none!important;transform:none!important;display:flex!important;flex-direction:column!important;gap:0!important;overflow:hidden!important;text-align:center;background:linear-gradient(180deg,var(--mate-claro,#1F2F4A),var(--monte,#0E1626) 46%)!important;color:var(--cal,#F2F4FA)!important;animation:bqFinIn .3s ease both}
@keyframes bqFinIn{from{opacity:0;transform:scale(1.03)}to{opacity:1;transform:none}}
.bq-fin-arte{position:relative;flex:none;padding:calc(env(safe-area-inset-top,0px) + 30px) 20px 10px;overflow:hidden}
.bq-fin.bq-gane .bq-fin-arte{background:radial-gradient(80% 95% at 50% 0%,rgba(242,193,78,.42),transparent 72%)}
.bq-fin.bq-empate .bq-fin-arte{background:radial-gradient(80% 95% at 50% 0%,rgba(140,200,240,.26),transparent 72%)}
.bq-fin-rayos{position:absolute;left:50%;top:86px;width:560px;height:560px;margin:-280px 0 0 -280px;border-radius:50%;pointer-events:none;background:repeating-conic-gradient(rgba(255,255,255,.075) 0 8deg,transparent 8deg 20deg);-webkit-mask:radial-gradient(circle,#000 18%,transparent 68%);mask:radial-gradient(circle,#000 18%,transparent 68%);animation:bqFinGira 28s linear infinite}
.bq-fin:not(.bq-gane) .bq-fin-rayos{display:none}
@keyframes bqFinGira{to{transform:rotate(360deg)}}
html body .bq-fin .bq-fin-arte .ic{position:relative;font-size:84px!important;line-height:1.05!important;margin:0 0 6px!important;width:auto!important;height:auto!important;background:none!important;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45));animation:bqFinPop .5s cubic-bezier(.2,.9,.3,1.3) .08s both}
@keyframes bqFinPop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}
html body .bq-fin .bq-fin-arte h3,html body .bq-fin .bq-fin-arte h2,html.bq-piel:not(.bq-sin-cartel) .ccard.bq-fin .bq-fin-arte h3,html.bq-piel:not(.bq-sin-cartel) .ccard.bq-fin .bq-fin-arte h2{position:relative;font:800 38px/1.05 var(--f-titulo,system-ui)!important;margin:0!important;color:var(--cal,#F2F4FA)!important;letter-spacing:-.3px}
html body .bq-fin .bq-fin-arte p{position:relative;margin:6px 0 0!important;font-size:16px!important;color:var(--pasto-seco,#A9B6CD)!important}
html body .bq-fin .bq-fin-arte p.bq-fin-marcador{font:800 46px/1.1 var(--f-titulo,system-ui)!important;color:var(--cal,#F2F4FA)!important;margin-top:10px!important}
.bq-fin-cuerpo .lg-apb,.bq-fin-cuerpo>*:has(>.lg-apb){align-self:center}
.bq-fin-cuerpo{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:8px 18px 10px;display:flex;flex-direction:column;gap:12px;width:100%;max-width:560px;margin:0 auto;box-sizing:border-box}
.bq-fin-cuerpo>*{flex:none;margin-top:0!important;margin-bottom:0!important}
.bq-fin-pie{flex:none;display:flex;flex-direction:column;gap:8px;padding:10px 18px calc(14px + env(safe-area-inset-bottom,0px));width:100%;max-width:560px;margin:0 auto;box-sizing:border-box;background:linear-gradient(transparent,var(--monte,#0E1626) 22%)}
.bq-fin-pie .btn,.bq-fin-pie a.btn{width:100%;margin:0!important;box-sizing:border-box}
.bq-fin-pie .row,.bq-fin-fila{display:flex!important;gap:8px;margin:0!important}.bq-fin-pie .row>*,.bq-fin-fila>*{flex:1 1 0;min-width:0}
html body .bq-fin .bq-fin-pie .btn.go{min-height:54px;font-size:16.5px;box-shadow:0 4px 0 rgba(0,0,0,.28)}
.bq-fin-volver{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:61;min-height:48px;padding:0 20px;border-radius:999px;border:0;background:var(--maiz,#F2C14E);color:var(--maiz-osc,#3A2E0A);font:700 15px/1 var(--f-texto,system-ui);box-shadow:0 8px 22px rgba(0,0,0,.45);cursor:pointer}
/* lo de adentro, con el mismo material en todos los juegos (también en los que tienen su propia piel, como InvasorAR) */
html body .ccard.bq-fin .btn,html body .ccard.bq-fin a.btn{min-height:48px!important;border-radius:999px!important;border:0!important;background:var(--mate-claro,#1F2F4A)!important;color:var(--cal,#F2F4FA)!important;box-shadow:none!important;font:700 15.5px/1.1 var(--f-texto,system-ui)!important;text-decoration:none!important;display:inline-flex!important;align-items:center;justify-content:center;gap:6px;padding:0 14px!important}
html body .ccard.bq-fin .btn.go{background:var(--maiz,#F2C14E)!important;color:var(--maiz-osc,#3A2E0A)!important}
html body .ccard.bq-fin .btn:disabled{opacity:.5}
html body .ccard.bq-fin .lines,html body .ccard.bq-fin .stats>div,html body .ccard.bq-fin .posi,html body .ccard.bq-fin .recs{background:var(--mate-claro,#1F2F4A)!important;border:0!important;border-radius:var(--r-m,16px)!important;color:var(--cal,#F2F4FA)!important}
html body .ccard.bq-fin .lines div,html body .ccard.bq-fin .lines span,html body .ccard.bq-fin .lines b{color:var(--cal,#F2F4FA)!important}
html body .ccard.bq-fin .bq-fin-cuerpo>p,html body .ccard.bq-fin .bq-fin-cuerpo small,html body .ccard.bq-fin .cap{color:var(--pasto-seco,#A9B6CD)!important}
html body .ccard.bq-fin .bq-fin-cuerpo>p.cap,html body .ccard.bq-fin .bq-fin-cuerpo>.cap,html body .ccard.bq-fin .bq-fin-cuerpo>.note{background:transparent!important;border:0!important;padding:0!important;font-size:13.5px}
html body .ccard.bq-fin .rs-pts{color:var(--cal,#F2F4FA)!important;font-family:var(--f-titulo,system-ui)!important}html body .ccard.bq-fin .rs-pts small{color:var(--pasto-seco,#A9B6CD)!important}
html body .ccard.bq-fin .rs-rec{color:var(--pasto-seco,#A9B6CD)!important}html body .ccard.bq-fin .rs-rec b,html body .ccard.bq-fin .rs-rec.nuevo{color:var(--maiz,#F2C14E)!important}
html body .ccard.bq-fin .pd-h{color:var(--cal,#F2F4FA)!important}html body .ccard.bq-fin .pd-msg{color:var(--pasto-seco,#A9B6CD)!important}html body .ccard.bq-fin .pd-msg a,html body .ccard.bq-fin .bq-fin-cuerpo a:not(.btn){color:var(--cielo,#8CC8F0)!important}
html body .ccard.bq-fin .premios{background:transparent!important;border:0!important;padding:0!important}html body .ccard.bq-fin .premios>div,html body .ccard.bq-fin .premios span{color:var(--pasto-seco,#A9B6CD)!important}
.bq-fin-reto{background:rgba(242,193,78,.14);border:1px solid rgba(242,193,78,.45);border-radius:16px;padding:10px 14px;font:700 15px/1.3 var(--f-texto,system-ui);color:var(--cal,#F2F4FA)}.bq-fin-reto small{display:block;font-weight:400;color:var(--pasto-seco,#A9B6CD)}
html body .ccard.bq-fin .bq-fin-cuerpo table{width:100%;border-collapse:collapse;font-size:14px;color:var(--cal,#F2F4FA)!important;background:var(--mate-claro,#1F2F4A);border-radius:var(--r-m,16px);overflow:hidden}
html body .ccard.bq-fin .bq-fin-cuerpo th{font:700 11px/1.2 var(--f-texto,system-ui)!important;letter-spacing:.06em;text-transform:uppercase;color:var(--pasto-seco,#A9B6CD)!important;padding:9px 8px 5px!important;border:0!important}
html body .ccard.bq-fin .bq-fin-cuerpo td{padding:7px 8px!important;border:0!important;border-top:1px solid rgba(255,255,255,.08)!important;color:var(--cal,#F2F4FA)!important;font-weight:600}
html body .ccard.bq-fin .bq-fin-cuerpo tr.yo td{color:var(--maiz,#F2C14E)!important;font-weight:800}
html body .ccard.bq-fin .bq-fin-cuerpo td small{color:var(--pasto-seco,#A9B6CD)!important}
html body .ccard.bq-fin .bq-fin-cuerpo .premio{color:var(--maiz,#F2C14E)!important;font-weight:800;margin:0}
/* v97: casillas de números iguales en los juegos que no las traían (BloqueAR, PoblAR, FortinAR, MarcAR) */
html body .ccard.bq-fin .stats.s97{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%}
html body .ccard.bq-fin .stats.s97>div{padding:11px 4px 9px;display:flex;flex-direction:column;gap:3px;text-align:center;min-width:0}
html body .ccard.bq-fin .stats.s97 b{font:800 22px/1.1 var(--f-titulo,system-ui)!important;color:var(--cal,#F2F4FA)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html body .ccard.bq-fin .stats.s97 small{font:400 12px/1.2 var(--f-texto,system-ui)!important;color:var(--pasto-seco,#A9B6CD)!important}
/* con el cartel abierto, los avisos («+N de oro», logros) van arriba de todo y no pisan el festejo */
html.bq-fin-abierto .oro-fly,html.bq-fin-abierto .lg-aviso,html.bq-fin-abierto .oro-lvp{top:calc(env(safe-area-inset-top,0px) + 6px)!important;left:50%!important;z-index:95!important}
@media (min-height:700px){.bq-fin-arte{padding-top:calc(env(safe-area-inset-top,0px) + 58px)}.bq-fin-rayos{top:118px}}
@media (max-height:500px) and (orientation:landscape){
  html body .bq-fin-on .ccard.bq-fin,html.bq-piel:not(.bq-sin-cartel) .bq-fin-on .ccard.bq-fin{display:grid!important;grid-template-columns:minmax(0,40%) minmax(0,60%);grid-template-rows:minmax(0,1fr) auto}
  .bq-fin-arte{grid-row:1/3;display:flex;flex-direction:column;justify-content:center;padding:14px 16px}
  html body .bq-fin .bq-fin-arte .ic,html.bq-piel:not(.bq-sin-cartel) .ccard.bq-fin .bq-fin-arte .ic{font-size:56px!important;line-height:1.05!important}html body .bq-fin .bq-fin-arte h3,html.bq-piel:not(.bq-sin-cartel) .ccard.bq-fin .bq-fin-arte h3{font-size:26px!important}
  .bq-fin-rayos{top:50%}.bq-fin-cuerpo{padding:10px 14px 4px;gap:8px}
  .bq-fin-pie{padding:6px 14px 8px;display:grid!important;grid-template-columns:1fr 1fr;gap:6px;background:none}.bq-fin-pie .row,.bq-fin-pie .bq-fin-fila{display:contents!important}
  html body .ccard.bq-fin .bq-fin-pie .btn,html body .ccard.bq-fin .bq-fin-pie a.btn{min-height:40px!important;font-size:14.5px!important}html body .bq-fin .bq-fin-pie .btn.go{min-height:40px;box-shadow:none}
  html.bq-fin-abierto .oro-fly,html.bq-fin-abierto .lg-aviso,html.bq-fin-abierto .oro-lvp{left:20%!important}
}
@media (prefers-reduced-motion:reduce){.bq-fin-rayos,html body .bq-fin .bq-fin-arte .ic,html body .bq-fin-on .ccard.bq-fin{animation:none!important}}
html.sin-anim .bq-fin-rayos,html.blq-sin-anim .bq-fin-rayos{animation:none!important}`;
  (document.head||document.documentElement).appendChild(s);}
function resultado(card){let df=card.dataset&&card.dataset.fin;try{const hr=card.querySelector('h3[data-r],h2[data-r]');if(hr)df=hr.dataset.r;}catch(_){}if(df==='gane'||df==='perdi'||df==='empate')return df;const ic=((card.querySelector('.ic')||{}).textContent||''),t=((card.querySelector('h3,h2')||{}).textContent||'');
  if(/🤝/.test(ic)||/Tablas|Empate/i.test(t))return 'empate';
  if(/[🏆🌟🎉😎🤠🎓]/u.test(ic)||/Ganaste|Impecable|limpio|resuelto|Aguantaste|Le ganaste|Te quedaste sin cartas|Ganaron con/i.test(t))return 'gane';
  return 'perdi';}
const EXTRA=[];   // v97: carteles con otro armado (FortinAR: #resultado/#res-c; PoblAR: #modal/#sheet). La tarjeta es fija y se le cambia lo de adentro.
function cont(id,sel){if(!EXTRA.some(x=>x[0]===id)){EXTRA.push([id,sel]);if(OBS){const c=document.getElementById(id);if(c)OBS.observe(c,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});}}}
function conts(){const L=['over','center'].map(id=>document.getElementById(id)).filter(Boolean);for(const [id,sel] of EXTRA){const c=document.getElementById(id);if(c){c._finSel=sel;L.push(c);}}return L;}
const tarjeta=c=>c._finSel?c.querySelector(c._finSel):c.querySelector(':scope>.ccard');
const armada=k=>k.classList.contains('bq-fin')&&!!k.querySelector(':scope>.bq-fin-arte');
function vigilar(){if(OBS)return;OBS=new MutationObserver(mirar);for(const c of conts())OBS.observe(c,{childList:true,subtree:!!c._finSel,attributes:true,attributeFilter:['hidden']});}
function limpiar(c){c._finTit='';try{const k=tarjeta(c);if(k&&c._finSel){k.classList.remove('bq-fin','bq-gane','bq-perdi','bq-empate');if(k._finCc){k.classList.remove('ccard');k._finCc=0;}}}catch(_){}document.documentElement.classList.remove('bq-fin-abierto');c.classList.remove('bq-fin-on','bq-fin-mira');document.querySelectorAll('.bq-fin-volver').forEach(b=>b.remove());}
function mirar(){for(const c of conts()){const card=tarjeta(c);
  if(c.hidden||!card){if(c.classList.contains('bq-fin-on'))limpiar(c);continue;}
  if(armada(card)||(!c._finSel&&(card.classList.contains('bq-fin')||card===c._finViejo)))continue;   // un cartel que ya estaba antes del fin no es el del fin
  // el juego volvió a dibujar el mismo cartel (p. ej. al llegar la tabla): se reacomoda de nuevo; si es otro (p. ej. «Revancha»), no
  const h=card.querySelector(':scope>h3,:scope>h2'),mismo=!!(h&&c._finTit&&h.textContent.trim()===c._finTit&&Date.now()-c._finT<60000);
  if(c.classList.contains('bq-fin-on')&&!mismo)limpiar(c);
  if(mismo||(PEND&&Date.now()-PEND<9000))try{armar(c,card);}catch(_){}}}
function armar(c,card){
  const h=card.querySelector(':scope>h3,:scope>h2');if(!h||ls('bloques-fin-b')==='0')return;
  PEND=0;css();c._finTit=h.textContent.trim();c._finT=Date.now();
  const res=resultado(card),ic=card.querySelector(':scope>.ic');
  const arte=document.createElement('div');arte.className='bq-fin-arte';arte.innerHTML='<div class="bq-fin-rayos" aria-hidden="true"></div>';
  const cuerpo=document.createElement('div');cuerpo.className='bq-fin-cuerpo';
  const pie=document.createElement('div');pie.className='bq-fin-pie';
  let p1=h.nextElementSibling;if(!(p1&&p1.tagName==='P'&&!p1.classList.contains('cap')&&!p1.querySelector('button,a.btn')))p1=null;
  const esBoton=e=>e.matches('button,a.btn,.btn,.row,.btns,.acts')&&!e.matches('.lg-apb')||(e.children.length>0&&[...e.children].every(x=>x.matches('button,a.btn,.btn')));
  const hijos=[...card.children];
  if(ic)arte.appendChild(ic);arte.appendChild(h);if(p1)arte.appendChild(p1);
  if(p1&&/font/.test(p1.getAttribute('style')||'')){p1.removeAttribute('style');p1.classList.add('bq-fin-marcador');}   // el tanteador (TrucAR): grande
  for(const e of hijos){if(e===ic||e===h||e===p1)continue;(esBoton(e)&&!e.querySelector('.lg-apb')&&!e.classList.contains('lg-apb')?pie:cuerpo).appendChild(e);}
  // orden del pie: primero el botón principal; «Menú de juegos» va al final, al lado de «Ver el tablero»
  const go=pie.querySelector('.btn.go');if(go){const top=go.parentElement===pie?go:go.closest('.bq-fin-pie>*');if(top&&top!==pie.firstElementChild)pie.insertBefore(top,pie.firstElementChild);}
  const menu=[...pie.querySelectorAll('a,button')].find(e=>/^(Men[uú] de juegos|Volver a BloqueAR)/i.test(e.textContent.trim()));
  const chat=[...pie.querySelectorAll('button')].find(e=>/Compartir/i.test(e.textContent));
  // v96: si venías de un desafío («superá mi puntaje»), el juego dice cómo te fue contra el que te desafió
  try{const r=window.BLQ_FIN_RETO_TXT&&window.BLQ_FIN_RETO_TXT();if(r){const d=document.createElement('div');d.className='bq-fin-reto';d.innerHTML=r;cuerpo.insertBefore(d,cuerpo.firstChild);}}catch(_){}
  const titulo=h.textContent.trim(),detalle=p1?p1.textContent.trim():'';
  const stats=[...cuerpo.querySelectorAll('.stats>div')].slice(0,3).map(d=>[(d.querySelector('b')||{}).textContent||'',(d.querySelector('small')||{}).textContent||'']);
  const fila=document.createElement('div');fila.className='bq-fin-fila';
  const bc=document.createElement('button');bc.type='button';bc.className='btn';bc.dataset.fin='compartir';bc.textContent='Compartir';
  bc.onclick=()=>compartir({juego:juego(),res,titulo,detalle,stats},bc);fila.appendChild(bc);
  {const j=pie.querySelector('[data-fin-junto]');if(j&&!chat){const v=j.parentElement;fila.appendChild(j);if(v&&v!==pie&&!v.children.length)v.remove();}}   // v97: un botón del juego que va al lado de «Compartir»
  if(chat){chat.textContent='💬 Al chat';chat.setAttribute('aria-label','Compartir con un amigo por el chat');fila.appendChild(chat);}
  const fila2=document.createElement('div');fila2.className='bq-fin-fila';
  if(![...pie.querySelectorAll('button,a')].some(b=>/^\s*Ver (la|el|cómo)/i.test(b.textContent))){
    const bv=document.createElement('button');bv.type='button';bv.className='btn';bv.dataset.fin='ver';bv.textContent='Ver el tablero';
    bv.onclick=()=>{c.classList.add('bq-fin-mira');const v=document.createElement('button');v.type='button';v.className='bq-fin-volver';v.textContent='Volver al resultado';
      v.onclick=()=>{v.remove();c.classList.remove('bq-fin-mira');};document.body.appendChild(v);};fila2.appendChild(bv);}
  if(menu)fila2.appendChild(menu);
  if(menu)menu.textContent='Menú de juegos';
  for(const e of [...pie.children])if(e.tagName==='DIV'&&e.children.length&&[...e.children].every(x=>x.matches('button,a')))e.classList.add('bq-fin-fila');   // v97: las filas de botones de cada juego, todas con el mismo armado
  pie.appendChild(fila);if(fila2.children.length)pie.appendChild(fila2);
  for(const e of [...pie.children])if(e!==fila&&e!==fila2&&e.matches('.row,.btns,.acts,div')&&!e.querySelector('button,a'))e.remove();   // filas que quedaron vacías
  if(!card.classList.contains('ccard')){card.classList.add('ccard');card._finCc=1;}
  card.classList.remove('bq-gane','bq-perdi','bq-empate');card.append(arte,cuerpo,pie);card.classList.add('bq-fin','bq-'+res);
  try{dispatchEvent(new CustomEvent('blq-fin',{detail:{res,juego:(()=>{const p=(location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')||'index';return p==='index'?'bloquear':p;})()}}));}catch(_){}   // v99: lo usa el calendario de eventos
c.classList.add('bq-fin-on');document.documentElement.classList.add('bq-fin-abierto');c.classList.remove('bq-fin-mira');
  try{card.setAttribute('role','dialog');card.setAttribute('aria-label',titulo);const go=pie.querySelector('.btn.go');if(go&&matchMedia('(pointer:fine)').matches)go.focus({preventScroll:true});}catch(_){}
}
function pend(){if(ls('bloques-fin-b')==='0')return;PEND=Date.now();try{vigilar();for(const c of conts()){const k=tarjeta(c);c._finViejo=(k&&!c.hidden&&!k.classList.contains('bq-fin'))?k:null;}}catch(_){}for(const ms of [0,60,300,900,2000,4000,7000])setTimeout(mirar,ms);}

/* ── Imagen para compartir: se dibuja en el celular (sin servidores) y sale por el menú de compartir del teléfono ── */
function cuenta(){try{const a=JSON.parse(localStorage.getItem('bloques-acct-v1')||'null');return a&&a.usuario?a:null;}catch(_){return null;}}
function cargar(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src;setTimeout(()=>r(null),2500);});}
function partir(g,t,w){const out=[];let l='';for(const p of String(t).split(/\s+/)){const x=l?l+' '+p:p;if(g.measureText(x).width>w&&l){out.push(l);l=p;}else l=x;}if(l)out.push(l);return out;}
async function imagen(o){
  const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const col=COLOR[o.juego]||COLOR.bloquear,ft=getComputedStyle(document.documentElement).getPropertyValue('--f-titulo').trim()||'system-ui',fx=getComputedStyle(document.documentElement).getPropertyValue('--f-texto').trim()||'system-ui';
  try{await Promise.all([document.fonts.load('800 80px '+ft),document.fonts.load('700 40px '+fx)]);}catch(_){}
  let G=g.createLinearGradient(0,0,W*.4,H);G.addColorStop(0,col[0]);G.addColorStop(.62,col[1]);g.fillStyle=G;g.fillRect(0,0,W,H);
  const im=await cargar('juegos_arte/'+o.juego+'.'+(ARTE[o.juego]||'svg'));
  if(im){const s=Math.max(W/im.width,760/im.height),w=im.width*s,h=im.height*s;g.save();g.globalAlpha=.92;g.drawImage(im,(W-w)/2,0,w,h);g.restore();
    G=g.createLinearGradient(0,300,0,800);G.addColorStop(0,'rgba(0,0,0,0)');G.addColorStop(1,col[1]);g.fillStyle=G;g.fillRect(0,300,W,500);g.fillStyle=col[1];g.fillRect(0,799,W,H-799);
    G=g.createLinearGradient(0,0,0,220);G.addColorStop(0,'rgba(0,0,0,.55)');G.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=G;g.fillRect(0,0,W,220);}
  g.textBaseline='alphabetic';g.fillStyle='#F2F4FA';g.font='800 56px '+ft;g.fillText('Bloque',64,112);const bw=g.measureText('Bloque').width;g.fillStyle='#F2C14E';g.fillText('AR',64+bw,112);
  const a=cuenta();if(a){g.font='700 40px '+fx;const t=(a.avatar&&a.avatar.length<=4?a.avatar+' ':'')+a.usuario;const w=g.measureText(t).width;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.roundRect(W-64-w-44,60,w+44,72,36);g.fill();g.fillStyle='#F2F4FA';g.fillText(t,W-64-w-22,110);}
  let y=870;g.fillStyle=o.res==='gane'?'#F2C14E':'#8CC8F0';g.font='700 38px '+fx;g.fillText((N[o.juego]||'BloqueAR').toUpperCase(),64,y);y+=96;
  g.fillStyle='#F2F4FA';let tam=104;g.font='800 '+tam+'px '+ft;let L=partir(g,o.titulo,W-128);while(L.length>2&&tam>60){tam-=10;g.font='800 '+tam+'px '+ft;L=partir(g,o.titulo,W-128);}
  for(const l of L.slice(0,2)){g.fillText(l,64,y);y+=tam*1.08;}
  y+=4;g.fillStyle='rgba(242,244,250,.78)';g.font='400 40px '+fx;for(const l of partir(g,o.detalle,W-128).slice(0,2)){g.fillText(l,64,y);y+=52;}
  const st=(o.stats||[]).filter(s=>s[0]);if(st.length){y+=18;const n=st.length,gw=24,cw=(W-128-gw*(n-1))/n;st.forEach((s,i)=>{const x=64+i*(cw+gw);g.fillStyle='rgba(255,255,255,.1)';g.beginPath();g.roundRect(x,y,cw,132,28);g.fill();
      g.textAlign='center';g.fillStyle=/récord/i.test(s[1])?'#F2C14E':'#F2F4FA';g.font='800 58px '+ft;g.fillText(s[0],x+cw/2,y+70);g.fillStyle='rgba(242,244,250,.7)';g.font='400 30px '+fx;g.fillText(s[1],x+cw/2,y+110);g.textAlign='left';});}
  g.fillStyle='#F2C14E';g.beginPath();g.roundRect(64,H-196,W-128,132,36);g.fill();g.fillStyle='#3A2E0A';g.font='800 54px '+ft;g.fillText(o.reto||'¿Jugamos?',100,H-128);g.font='700 30px '+fx;g.fillText(o.retoSub||'Tocá el link y vení a jugar',100,H-88);
  return cv;}
async function compartir(o,boton){
  const txt0=boton?boton.textContent:'';if(boton){boton.disabled=true;boton.textContent='Armando…';}
  try{
    let reto=null;try{reto=window.BLQ_FIN_RETO?window.BLQ_FIN_RETO(o):null;}catch(_){}
    /* v115: en los juegos de mesa, si tenés cuenta, el link ya trae tu invitación («#invitar=vos», que esos juegos entienden
       desde antes): el que lo abre con su cuenta te invita a la mesa sin buscarte. Sin cuenta, abre el juego como siempre. */
    let inv='';if(!reto&&['truco','uno','ludo','ajedrez','poblar','pool'].includes(o.juego)){try{const a=JSON.parse(localStorage.getItem('bloques-acct-v1')||'null');if(a&&a.usuario&&a.token){inv='#invitar='+encodeURIComponent(a.usuario);o.retoSub='Tocá el link y sentate en mi mesa';}}catch(_){}}
    const url=location.origin+location.pathname+(reto&&reto.hash?reto.hash:inv);
    if(reto){o.reto=reto.titulo||'¿Me ganás?';o.retoSub=reto.sub||'Tocá el link y jugá lo mismo';}
    const cv=await imagen(o),blob=await new Promise(r=>cv.toBlob(r,'image/png'));
    const texto=`${o.titulo} ${o.detalle?'· '+o.detalle+' ':''}· ${N[o.juego]||'BloqueAR'}`;
    const file=blob?new File([blob],'bloquear-'+o.juego+'.png',{type:'image/png'}):null;
    if(file&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],text:texto+'\n'+url});return 'compartido';}catch(e){if(e&&e.name==='AbortError')return 'cancelado';}}
    if(navigator.share&&!file){try{await navigator.share({text:texto,url});return 'compartido';}catch(e){if(e&&e.name==='AbortError')return 'cancelado';}}
    // sin menú de compartir (PC): se baja la imagen y se copia el link
    if(blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='bloquear-'+o.juego+'.png';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);}
    try{await navigator.clipboard.writeText(texto+'\n'+url);}catch(_){}
    try{(window.toast||(()=>{}))('Imagen guardada y link copiado');}catch(_){}
    return 'bajado';
  }finally{if(boton){boton.disabled=false;boton.textContent=txt0;}}
}
window.BLQ_FIN={pend,mirar,imagen,compartir,resultado,cont,activo:()=>ls('bloques-fin-b')!=='0'};
})();

/* ───────── v97b · Sonidos y vibración de interfaz, iguales en toda la app (BLQ_TOQUE) ─────────
   Un toque corto y suave al apretar botones de la app (barra de arriba, menús, hojas, entrada, fin de partida, Inicio).
   NO suena en el tablero ni en los botones de juego: cada juego tiene ahí sus propios sonidos.
   · Tres juegos de sonidos para elegir: 'suave' (de fábrica desde la v100, elegido por el usuario: «leve»), 'madera' y 'cristal'. Se elige en la página de prueba
     (sonidos.html) y queda en 'blq-ajustes-v89'.son. Se apagan con «Sonidos de la app» en Vos › Ajustes (.toques=false).
   · Pasan por el volumen general (el AudioContext ya viene envuelto por 03_comun) y por la sesión 'ambient' de 01_sonido:
     no cortan la música del teléfono. Con el volumen en 0 no suenan.
   · Vibración: respeta «Vibración» de Ajustes. Android: navigator.vibrate. iPhone (iOS 18+): el truco del interruptor nativo.
   · Clases de toque: 'toque' (cualquier botón), 'pri' (el botón principal), 'atras' (cerrar, volver), 'cambio' (interruptores).
   · Un botón o zona con data-sin-toque queda afuera. window.BLQ_TOQUE.sonar(clase[, juego]) para probar. */
(function(){
  const AJK='blq-ajustes-v89';
  const aj=()=>{let o={};try{o=JSON.parse(localStorage.getItem(AJK)||'{}')||{};}catch(_){}return o;};
  const SETS={madera:1,cristal:1,suave:1};
  const juego=()=>{const s=aj().son;return SETS[s]?s:'suave';};
  const sonOn=()=>aj().toques!==false, vibOn=()=>aj().vibrar!==false;
  let AC=null;
  function ctx(){try{if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;window.__BLQ_SIN_NIVEL=1;try{AC=new C();}finally{window.__BLQ_SIN_NIVEL=0;}}if(AC.state==='suspended')AC.resume();return AC;}catch(_){return null;}}
  // un golpecito: onda `tipo` que baja de f0 a f1 en `d` segundos, con volumen pico `g`
  function nota(a,t,tipo,f0,f1,d,g){const o=a.createOscillator(),v=a.createGain();o.type=tipo;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d);
    v.gain.setValueAtTime(0.0001,t);v.gain.exponentialRampToValueAtTime(g,t+0.006);v.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(v);v.connect(a.destination);o.start(t);o.stop(t+d+0.02);}
  const RECETA={
    madera:{toque:a=>[[0,'triangle',300,170,.05,.085]],pri:a=>[[0,'triangle',360,200,.06,.10],[.045,'triangle',480,300,.07,.085]],atras:a=>[[0,'triangle',230,140,.06,.075]],cambio:a=>[[0,'triangle',420,330,.035,.085]]},
    cristal:{toque:a=>[[0,'sine',1250,1180,.07,.05],[0,'sine',2500,2400,.04,.014]],pri:a=>[[0,'sine',1180,1150,.08,.055],[.06,'sine',1770,1740,.12,.05],[.06,'sine',3540,3500,.06,.012]],atras:a=>[[0,'sine',940,880,.08,.045]],cambio:a=>[[0,'sine',1570,1560,.05,.05]]},
    suave:{toque:a=>[[0,'sine',210,150,.03,.04]],pri:a=>[[0,'sine',240,160,.045,.06]],atras:a=>[[0,'sine',180,130,.03,.035]],cambio:a=>[[0,'sine',260,220,.025,.045]]}};
  function sonar(clase,j){if(!sonOn()&&!j)return false;const a=ctx();if(!a)return false;const r=(RECETA[j||juego()]||RECETA.madera)[clase]||RECETA.madera.toque;
    try{const t=a.currentTime+0.004;for(const n of r(a))nota(a,t+n[0],n[1],n[2],n[3],n[4],n[5]);return true;}catch(_){return false;}}
  // vibración
  const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let lab=null;
  function vibrar(clase){if(!vibOn())return false;try{
      if(!isIOS){if(typeof navigator.vibrate==='function'){navigator.vibrate(clase==='pri'?12:clase==='cambio'?9:6);return true;}return false;}
      if(clase==='toque'||clase==='atras')return false;       // en iPhone sólo en el botón principal y los interruptores: el golpe del sistema es más fuerte
      if(!lab){const i=document.createElement('input');i.type='checkbox';i.setAttribute('switch','');i.id='blq-toque-h';i.tabIndex=-1;i.setAttribute('aria-hidden','true');
        lab=document.createElement('label');lab.htmlFor=i.id;lab.setAttribute('aria-hidden','true');lab.setAttribute('data-sin-toque','');
        for(const e of [i,lab])e.style.cssText='position:fixed;left:-200px;top:-200px;width:1px;height:1px;opacity:0;pointer-events:none';document.body.append(i,lab);}
      lab.click();return true;}catch(_){return false;}}
  // dónde suena: sólo la interfaz de la app
  const ZONAS='.top.bq-cab,.top,.topbar,#side,#side-panel,.side,.bq-hoja,.bq-ent,.ccard.bq-fin,.bq-fin-volver,.nv-card,.nv-chico,[class^="g9-"],[class*=" g9-"],.cx-panel,.cx-cab,#menu,.menu,.mode-pop,.sheet,#sheet,.vt-barra,.ini-tabs';
  const QUE='button,a,summary,[role="tab"],[role="radio"],[role="switch"],[role="menuitem"],input[type="checkbox"],input[type="radio"]';
  const NO='[data-sin-toque],[role="grid"],[role="gridcell"],.cx-msgs,.cx-envio,.cx-emo,.teclado,.pad,.keys,.numpad,#board,.board,.tablero,canvas,.mano,.cartas';
  let ult=0,JUGO_PROPIO=null;
  function clase(b){if(b.matches('[role="switch"],input[type="checkbox"],input[type="radio"],[role="radio"],[role="tab"]'))return 'cambio';
    if(b.matches('.go,.primary,.bq-ent-go,.pri,.bq-btn.pri,.bq-pri'))return 'pri';
    const al=(b.getAttribute('aria-label')||'')+' '+(b.id||'');if(/^(Cerrar|Volver)|sh-x|cerrar|btn-games|games-btn/i.test(al.trim())||b.matches('.x,.cerrar,.bq-hoja-x,.bq-fin-volver'))return 'atras';
    return 'toque';}
  function alTocar(e){try{const t=e.target;if(!t||!t.closest||e.isTrusted===false&&!window.__BLQ_TOQUE_PRUEBA)return;const b=t.closest(QUE);if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;
      if(b.closest(NO)||!b.closest(ZONAS))return;const ah=performance.now();if(ah-ult<45)return;ult=ah;const c=clase(b);API.ultimo=c;API.n++;sonar(c);vibrar(c);}catch(_){}}
  const API={sonar,vibrar,juego,juegos:Object.keys(SETS),elegir(j){if(!SETS[j])return;const o=aj();o.son=j;try{localStorage.setItem(AJK,JSON.stringify(o));}catch(_){}},
    prender(on){const o=aj();o.toques=!!on;try{localStorage.setItem(AJK,JSON.stringify(o));}catch(_){}},activo:sonOn,ultimo:'',n:0};
  window.BLQ_TOQUE=API;
  if(localStorage.getItem('bloques-toques')!=='0')document.addEventListener('click',alTocar,true);   // llave de emergencia
})();

/* ───────── v98 · Música suave para los juegos de mesa (BLQ_MUSICA) ─────────
   Música hecha en el momento (no hay archivos de audio): tres estilos para elegir, bajitos, que acompañan sin distraer.
   · 'ascensor' (de fábrica desde la v105): bossa suave en Do mayor, con piano eléctrico y un bajo liviano. El usuario pidió
     «música de ascensor» el 14/11 porque la de antes («calma», acordes largos y graves) le sonaba tétrica.
   · 'guitarra': milonga campera punteada, en La menor.  · 'vals': vals criollo en Sol, más luminoso.  · 'calma': acordes largos, sin ritmo.
     Viene prendida. El que ya había elegido otro estilo en sonidos.html lo conserva.
   · Suena sola en los juegos de mesa (MESA) después del primer toque, y se calla cuando salís de la pantalla.
   · Se prende y apaga con «Música» en el menú ⋯ y en Vos › Ajustes; el estilo se elige en sonidos.html.
     Guardado en 'blq-ajustes-v89': musica (false = apagada) y mus (estilo). Llave de emergencia: 'bloques-musica'='0'.
   · Pasa por el volumen general y por la sesión 'ambient' (01_sonido): se MEZCLA con la música del teléfono, no la corta.
     Por eso tiene interruptor a mano: quien escucha su música la apaga con un toque.
   · BloqueAR, EstanciAR, MarcAR y los demás juegos con música propia no se tocan. */
(function(){
  const AJK='blq-ajustes-v89',MESA={truco:1,uno:1,ludo:1,ajedrez:1,pool:1,sudoku:1,buscaminas:1,solitario:1};
  const aj=()=>{let o={};try{o=JSON.parse(localStorage.getItem(AJK)||'{}')||{};}catch(_){}return o;};
  const pon=(k,v)=>{const o=aj();o[k]=v;try{localStorage.setItem(AJK,JSON.stringify(o));}catch(_){}try{dispatchEvent(new CustomEvent('blq-musica',{detail:{k,v}}));}catch(_){}};
  const EST={ascensor:1,guitarra:1,vals:1,calma:1};
  const estilo=()=>{const s=aj().mus;return EST[s]?s:'ascensor';};
  const prendida=()=>aj().musica!==false&&localStorage.getItem('bloques-musica')!=='0';
  const pagina=()=>{try{return (location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')||'index';}catch(_){return '';}};
  let AC=null,SAL=null,T=0,sig=0,paso=0,cual='',NOTAS=0;
  function ctx(){try{if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;window.__BLQ_SIN_NIVEL=1;try{AC=new C();}finally{window.__BLQ_SIN_NIVEL=0;}
      SAL=AC.createGain();SAL.gain.value=0.0001;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=3200;SAL.connect(f);f.connect(AC.destination);}
    if(AC.state==='suspended')AC.resume();return AC;}catch(_){return null;}}
  // una cuerda punteada: triángulo que se apaga solo, con un brillo corto al principio
  function cuerda(t,f,g,dur){const o=AC.createOscillator(),o2=AC.createOscillator(),v=AC.createGain(),v2=AC.createGain();o.type='triangle';o.frequency.value=f;o2.type='sine';o2.frequency.value=f*2;
    v.gain.setValueAtTime(0.0001,t);v.gain.exponentialRampToValueAtTime(g,t+0.008);v.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    v2.gain.setValueAtTime(0.0001,t);v2.gain.exponentialRampToValueAtTime(g*0.35,t+0.006);v2.gain.exponentialRampToValueAtTime(0.0001,t+dur*0.35);
    o.connect(v);o2.connect(v2);v.connect(SAL);v2.connect(SAL);o.start(t);o2.start(t);o.stop(t+dur+0.05);o2.stop(t+dur*0.35+0.05);NOTAS++;}
  function colchon(t,f,g,dur){const o=AC.createOscillator(),v=AC.createGain();o.type='sine';o.frequency.value=f;v.gain.setValueAtTime(0.0001,t);v.gain.linearRampToValueAtTime(g,t+dur*0.4);v.gain.linearRampToValueAtTime(0.0001,t+dur);o.connect(v);v.connect(SAL);o.start(t);o.stop(t+dur+0.05);NOTAS++;}
  // una tecla de piano eléctrico: redonda, sin filo, que se apaga sola
  function tecla(t,f,g,dur){const o=AC.createOscillator(),o2=AC.createOscillator(),v=AC.createGain(),v2=AC.createGain();o.type='sine';o.frequency.value=f;o2.type='sine';o2.frequency.value=f*3;
    v.gain.setValueAtTime(0.0001,t);v.gain.exponentialRampToValueAtTime(g,t+0.012);v.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    v2.gain.setValueAtTime(0.0001,t);v2.gain.exponentialRampToValueAtTime(g*0.12,t+0.005);v2.gain.exponentialRampToValueAtTime(0.0001,t+0.18);
    o.connect(v);o2.connect(v2);v.connect(SAL);v2.connect(SAL);o.start(t);o2.start(t);o.stop(t+dur+0.05);o2.stop(t+0.25);NOTAS++;}
  const h=()=>0.85+Math.random()*0.3;   // que no suene a máquina
  // bossa: [bajo, quinta del bajo, acorde…]  Do mayor: Cmaj9 · Am7 · Dm9 · G13 · Em7 · A7 · Dm9 · G13
  const B_C=[130.8,196,329.6,392,493.9,587.3],B_Am=[110,164.8,392,523.3,659.3],B_Dm=[146.8,220,349.2,440,523.3,659.3],B_G=[98,146.8,349.2,493.9,659.3],B_Em=[164.8,246.9,392,493.9,587.3],B_A7=[110,164.8,392,554.4,659.3];
  const BOSSA=[B_C,B_Am,B_Dm,B_G,B_Em,B_A7,B_Dm,B_G];
  // acordes: [bajo, quinta del bajo, tres notas]
  const Am=[110,164.8,220,261.6,329.6],E7=[82.4,123.5,207.7,246.9,293.7],Dm=[146.8,110,220,293.7,349.2];
  const G=[98,146.8,246.9,293.7,392],D7=[146.8,110,220,261.6,370],C=[130.8,98,196,261.6,329.6];
  const PROG={guitarra:[Am,Am,E7,E7,E7,E7,Am,Am,Dm,Dm,Am,Am,E7,E7,Am,Am],vals:[G,G,D7,D7,D7,D7,G,G,C,C,G,G,D7,D7,G,G]};
  const CALMA=[[110,164.8,261.6],[98,146.8,246.9],[130.8,196,329.6],[87.3,130.8,220]];
  // devuelve cuánto dura el paso que acaba de programar
  function programar(t){
    if(cual==='guitarra'){const c=PROG.guitarra[(paso>>3)%16],i=paso&7,d=0.39;   // 8 corcheas por compás, acento 3-3-2
      if(i===0||i===3||i===6)cuerda(t,c[i===3?1:0],0.30*h(),1.3);else cuerda(t,c[2+((i+(paso>>3))%3)],0.13*h(),0.9);
      if(i===0&&((paso>>3)&1))cuerda(t+0.02,c[4],0.09*h(),1.1);return d;}
    if(cual==='vals'){const c=PROG.vals[Math.floor(paso/3)%16],i=paso%3,d=0.62;   // 3 negras por compás
      if(i===0)cuerda(t,c[(Math.floor(paso/3)&1)?1:0],0.30*h(),1.6);else{cuerda(t,c[2],0.10*h(),0.8);cuerda(t+0.012,c[3],0.10*h(),0.8);cuerda(t+0.024,c[4],0.08*h(),0.8);}return d;}
    if(cual==='ascensor'){const comp=paso>>3,c=BOSSA[comp%8],i=paso&7,d=0.3;   // 8 corcheas por compás, a 100 por minuto
      if(i===0||i===4)cuerda(t,c[0],0.20*h(),0.7);else if(i===3||i===7)cuerda(t,c[1],0.12*h(),0.45);          // el bajo: tónica y quinta
      if((comp&1)?(i===2||i===5):(i===0||i===3||i===6)){for(let k=2;k<c.length;k++)tecla(t+0.008*(k-2),c[k],0.075*h(),1.1);}   // el acorde, a contratiempo
      if((i===2||i===4||i===5)&&Math.random()<0.3)tecla(t,c[2+Math.floor(Math.random()*(c.length-2))]*2,0.06*h(),1.6);   // una notita arriba, cada tanto
      return d;}
    const c=CALMA[paso%4];colchon(t,c[0],0.16,9);colchon(t+0.4,c[1],0.11,8.5);colchon(t+0.9,c[2],0.08,8);if(paso%2)colchon(t+3,c[2]*1.5,0.04,5);return 6.5;}
  function tic(){if(!AC||!cual)return;const ah=AC.currentTime;if(sig<ah)sig=ah+0.08;while(sig<ah+0.45){sig+=programar(sig);paso++;}}
  function tocar(e){const a=ctx();if(!a)return false;const n=EST[e]?e:estilo();if(cual===n&&T)return true;cual=n;paso=0;sig=0;
    try{SAL.gain.cancelScheduledValues(a.currentTime);SAL.gain.setTargetAtTime(n==='calma'?0.4:0.32,a.currentTime,0.6);}catch(_){}
    clearInterval(T);T=setInterval(tic,120);tic();return true;}
  function parar(){clearInterval(T);T=0;cual='';try{if(AC&&SAL){SAL.gain.cancelScheduledValues(AC.currentTime);SAL.gain.setTargetAtTime(0.0001,AC.currentTime,0.15);}}catch(_){}}
  const API={tocar,parar,estilo,estilos:Object.keys(EST),prendida,sonando:()=>cual,notas:()=>NOTAS,
    elegir(e){if(!EST[e])return;pon('mus',e);if(T&&MESA[pagina()])tocar(e);},
    prender(on){pon('musica',!!on);if(on){if(MESA[pagina()])tocar();}else parar();},esMesa:()=>!!MESA[pagina()]};
  window.BLQ_MUSICA=API;
  // en los juegos de mesa arranca sola con el primer toque (los navegadores no dejan sonar antes) y se calla al salir
  if(MESA[pagina()]){
    const arr=()=>{if(prendida()&&!T&&!document.hidden)tocar();};
    addEventListener('pointerdown',arr,{passive:true});addEventListener('keydown',arr);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)parar();});
    addEventListener('pagehide',parar);
    addEventListener('storage',e=>{if(e.key===AJK){if(!prendida())parar();else if(T&&estilo()!==cual)tocar();}});
    // «Música» en el menú ⋯, debajo del volumen
    const fila=()=>{try{const p=document.getElementById('side-panel');if(!p||p.querySelector('.bq-mus-fila'))return;const v=p.querySelector('.bq-vol-fila');if(!v)return;
        const d=document.createElement('div');d.className='bq-mus-fila';d.innerHTML='<span class="bq-mus-tx"><b>Música</b><small>Suave, de fondo. <a href="sonidos.html#musica">Cambiar</a></small></span><button type="button" class="bq-mus-sw" role="switch" aria-label="Música" aria-checked="'+prendida()+'"></button>';
        v.parentNode.insertBefore(d,v.nextSibling);d.querySelector('button').onclick=e=>{const on=!prendida();API.prender(on);e.currentTarget.setAttribute('aria-checked',String(on));};}catch(_){}};
    const ob=()=>{fila();try{const p=document.getElementById('side-panel');if(p)new MutationObserver(fila).observe(p,{childList:true});}catch(_){}};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(ob,0));else setTimeout(ob,0);
    try{const st=document.createElement('style');st.textContent='.bq-mus-fila{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 2px 10px}.bq-mus-tx b{display:block;font-weight:700}.bq-mus-tx small{font-size:13px;opacity:.75}.bq-mus-tx a{color:var(--cielo,#8CC8F0)}'
      +'.bq-mus-sw{width:54px;min-width:54px;height:44px;min-height:44px;border:0;background:none;position:relative;padding:0;cursor:pointer}.bq-mus-sw::before{content:"";position:absolute;left:0;top:6px;width:54px;height:32px;border-radius:999px;background:var(--mate-claro,#1F2F4A);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}'
      +'.bq-mus-sw::after{content:"";position:absolute;top:10px;left:4px;width:24px;height:24px;border-radius:50%;background:var(--pasto-seco,#A9B6CD);transition:transform .2s}.bq-mus-sw[aria-checked="true"]::before{background:var(--maiz,#F2C14E)}.bq-mus-sw[aria-checked="true"]::after{transform:translateX(22px);background:var(--maiz-osc,#3A2E0A)}';
      (document.head||document.documentElement).appendChild(st);}catch(_){}
  }
})();

/* ───────── v99 · Motor de eventos por fecha y el primero: Calendario de Navidad (BLQ_EVENTO) ─────────
   Un evento = unas fechas, un calendario de días con misión y regalo, y una decoración. Hoy hay uno (Navidad); los demás
   (Día de la Tradición, 25 de Mayo…) se suman en EVENTOS sin tocar el resto.
   · Calendario de Navidad: del 1 al 24 de diciembre, un casillero por día. La misión del día se cumple jugando (cualquier
     juego avisa su final con el evento 'blq-fin' que dispara el cartel de fin común) o entrando a tu estancia. Regalo: oro,
     y los días 8, 16 y 24 un adorno especial que llega a la estancia por la cola de regalos de siempre ('estancia-premios').
   · No castiga: un día que se pasó se recupera solo, uno por cada partida que termines, hasta el 6 de enero.
   · Los días abiertos se guardan en 'bloques-evento-v99' y viajan entre tus aparatos (05_sync, regla «claves»: se juntan).
     El avance de la misión de hoy es de este aparato ('bloques-evento-prog').
   · Decoración: guirnalda de luces bajo la barra en todos los juegos; en los de mesa, además, luz cálida y bichitos de luz.
     Obedece a «Temporada» de Ajustes ('bloques-temporada' = si | no | auto) y a «Animaciones».
   · Para probar otra fecha: localStorage 'bloques-evento-hoy' = 'AAAA-MM-DD'. Llave de emergencia: 'bloques-evento' = '0'. */
(function(){
  const K='bloques-evento-v99',KP='bloques-evento-prog';
  const lg=k=>{try{return localStorage.getItem(k);}catch(_){return null;}},lp=(k,v)=>{try{localStorage.setItem(k,v);}catch(_){}};
  const js=(k,d)=>{try{const v=JSON.parse(lg(k)||'null');return v&&typeof v==='object'?v:d;}catch(_){return d;}};
  const pagina=()=>{try{const p=(location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')||'index';return p==='index'?'bloquear':p;}catch(_){return '';}};
  const NOM={truco:'TrucAR',uno:'UnoAR',ludo:'LudAR',ajedrez:'AjedrezAR',pool:'PoolAR',sudoku:'SudokAR',buscaminas:'BuscaminAR',solitario:'SolitARio',bloquear:'BloqueAR'};
  const HREF={bloquear:'./#bloquear'};
  // hoy, en hora de la Argentina (o la fecha de prueba)
  function hoy(){const f=lg('bloques-evento-hoy');if(f&&/^\d{4}-\d{2}-\d{2}$/.test(f))return f;return new Date(Date.now()-3*3600e3).toISOString().slice(0,10);}
  // misiones: J n = terminá n partidas · G = ganá una · D = jugá 2 juegos distintos · X juego = jugá ese juego · E = entrá a tu estancia
  const M=[null,['J',1],['X','truco'],['G'],['E'],['D'],['X','sudoku'],['J',2],['G'],['X','bloquear'],['E'],['X','ludo'],['D'],['J',3],['X','solitario'],['G'],['J',2],['X','uno'],['E'],['X','buscaminas'],['D'],['X','pool'],['G'],['J',3],['J',1]];
  const GRANDE={8:['arco_luces','Arco de luces','✨'],16:['trineo','Trineo de Papá Noel','🛷'],24:['arbolito_dorado','Arbolito dorado','🎄']};
  // v112 · Calendario argentino: cada evento = {id, nombre, e(moji), N días, M misiones, GRANDE {día:[objeto, nombre, emoji]}, colores de la
  // guirnalda, textos, y —salvo Navidad— mes/desde (primer día) y hasta (último día para recuperar) y un título al completar}.
  const M7=(a,b)=>[null,['J',1],['X',a],['G'],['E'],['X',b],['D'],['J',2]];   // el último día (el de la fecha) se cumple con cualquier juego
  const EV_NAV={id:'nav',nombre:'Calendario de Navidad',e:'🎄',N:24,M,GRANDE,cols:['#F2C14E','#E0565B','#9FD3EE','#7BD88F'],sub:'Un regalo por día hasta Nochebuena',hasta:'HASTA EL 6 DE ENERO',chau:'Felices fiestas.',vuelve:'Vuelve el 1 de diciembre.',tienda:'Los adornos de Navidad también están en la tienda de tu estancia, en «Temporada».',de:'Calendario de Navidad'};
  const EVENTOS=[EV_NAV,
    {id:'mayo',nombre:'Semana de Mayo',e:'🇦🇷',N:7,mes:5,desde:19,hasta_d:31,M:M7('truco','sudoku','ludo'),GRANDE:{7:['mastil','Mástil con bandera','🇦🇷']},titulo:'Patriota de Mayo',cols:['#74ACDF','#FFFFFF','#F6B40E','#FFFFFF'],sub:'Un regalo por día hasta el 25 de Mayo',hasta:'HASTA EL 31 DE MAYO',chau:'¡Viva la Patria!',de:'Semana de Mayo'},
    {id:'futbol',nombre:'Semana del fútbol',e:'⚽',N:7,mes:6,desde:14,hasta_d:26,M:M7('pool','bloquear','uno'),GRANDE:{7:['pelota_dorada','Pelota de oro','⚽']},titulo:'Crack del potrero',cols:['#74ACDF','#FFFFFF','#7BD88F','#F6B40E'],sub:'Un regalo por día hasta el 20 de junio',hasta:'HASTA EL 26 DE JUNIO',chau:'¡Vamos, vamos!',tienda:'Los adornos de fútbol también están en la tienda de tu estancia, en «Fiestas».',de:'Semana del fútbol'},
    {id:'julio',nombre:'Semana de la Independencia',e:'🎖️',N:7,mes:7,desde:3,hasta_d:15,M:M7('ajedrez','solitario','truco'),GRANDE:{7:['fogon_criollo','Fogón criollo','🔥']},titulo:'Congresal de Tucumán',cols:['#74ACDF','#FFFFFF','#74ACDF','#F6B40E'],sub:'Un regalo por día hasta el 9 de Julio',hasta:'HASTA EL 15 DE JULIO',chau:'¡Feliz Día de la Independencia!',de:'Semana de la Independencia'},
    {id:'invierno',nombre:'Vacaciones de invierno',e:'⛄',N:7,mes:7,desde:20,hasta_d:31,M:M7('ludo','buscaminas','uno'),GRANDE:{7:['pelota_gigante','Pelota gigante','🏐']},titulo:'Rey de las vacaciones',cols:['#9FD3EE','#FFFFFF','#B7A6F0','#F2C14E'],sub:'Un regalo por día, toda la semana',hasta:'HASTA EL 31 DE JULIO',chau:'¡A disfrutar!',de:'Vacaciones de invierno'},
    {id:'trad',nombre:'Semana de la Tradición',e:'🧉',N:7,mes:11,desde:4,hasta_d:15,M:M7('truco','pool','solitario'),GRANDE:{7:['guitarra_criolla_tr','Guitarra del payador','🎸']},titulo:'Paisano de ley',cols:['#C98B4A','#F2C14E','#7BD88F','#E0565B'],sub:'Un regalo por día hasta el 10 de noviembre',hasta:'HASTA EL 15 DE NOVIEMBRE',chau:'¡Aro, aro!',tienda:'Los adornos de la Tradición también están en la tienda de tu estancia, en «Fiestas».',de:'Semana de la Tradición'}];
  const oroDe=(n,ev)=>{ev=ev||EV_NAV;const m=ev.M[n];return ev.GRANDE[n]?(ev===EV_NAV?50:60):(m[0]==='G'||m[0]==='D'||(m[0]==='J'&&m[1]>=3))?40:30;};
  const txt=m=>m[0]==='J'?(m[1]===1?'Terminá una partida de cualquier juego':`Terminá ${m[1]} partidas de cualquier juego`):m[0]==='G'?'Ganá una partida de cualquier juego':m[0]==='D'?'Jugá dos juegos distintos':m[0]==='X'?`Jugá una partida de ${NOM[m[1]]||m[1]}`:'Entrá a tu estancia';
  // ¿en qué punto del evento estamos?
  function donde(){const f=hoy(),y=+f.slice(0,4),m=+f.slice(5,7),d=+f.slice(8,10);
    if(lg('bloques-evento')==='0')return null;
    if(m===12)return {ev:EV_NAV,anio:y,n:d<=24?d:0,fin:false,dia:f};
    if(m===1&&d<=6)return {ev:EV_NAV,anio:y-1,n:0,fin:false,dia:f};
    for(const ev of EVENTOS)if(ev.mes===m&&d>=ev.desde&&d<=ev.hasta_d)return {ev,anio:y,n:d<ev.desde+ev.N?d-ev.desde+1:0,fin:false,dia:f};   // v112
    return null;}
  const clave=(a,n,ev)=>a+'-'+((ev||EV_NAV).id)+'-'+n;
  const abiertos=()=>js(K,{});
  function estado(){const w=donde();if(!w)return {activo:false};const ev=w.ev,A=abiertos(),dias=[];let hechos=0;
    for(let n=1;n<=ev.N;n++){const ab=!!A[clave(w.anio,n,ev)],pas=w.n===0||n<w.n;if(ab)hechos++;dias.push({n,abierto:ab,hoy:n===w.n,perdido:!ab&&pas,grande:ev.GRANDE[n]||null,oro:oroDe(n,ev)});}
    const P=prog(w),m=w.n?ev.M[w.n]:null;let mis=null;
    if(m){const meta=m[0]==='J'?m[1]:m[0]==='D'?2:1,van=m[0]==='J'?P.j:m[0]==='G'?P.g:m[0]==='D'?P.x.length:m[0]==='X'?(P.x.includes(m[1])?1:0):(P.e?1:0);
      mis={texto:txt(m),van:Math.min(van,meta),meta,tipo:m[0],juego:m[0]==='X'?m[1]:'',lista:!!A[clave(w.anio,w.n,ev)]};}
    return {activo:true,anio:w.anio,hoy:w.n,dias,mision:mis,hechos,perdidos:dias.filter(x=>x.perdido).length,hastaReyes:w.n===0,id:ev.id,nombre:ev.nombre,e:ev.e,total:ev.N,titulo:ev.titulo||''};}
  function prog(w){const P=js(KP,{});if(P.d!==w.dia)return {d:w.dia,j:0,g:0,x:[],e:0};P.x=Array.isArray(P.x)?P.x:[];return P;}
  function abrir(w,n,recup){const ev=w.ev,A=abiertos(),k=clave(w.anio,n,ev);if(A[k])return false;A[k]=Date.now();lp(K,JSON.stringify(A));
    const oro=oroDe(n,ev),g=ev.GRANDE[n];try{window.ORO&&ORO.ganar&&ORO.ganar(oro,ev.de,true);}catch(_){}
    if(g)try{const Q=js('estancia-premios',null)||[];const L=Array.isArray(Q)?Q:[];L.push({de:ev.de+' · día '+n,trigo:0,pesos:0,obj:[g[0]],t:Date.now()+n});lp('estancia-premios',JSON.stringify(L.slice(-40)));}catch(_){}
    avisar(n,oro,g,recup,ev);try{dispatchEvent(new CustomEvent('blq-evento',{detail:{n,oro,obj:g?g[0]:'',recup:!!recup,id:ev.id}}));}catch(_){}pintarSiAbierta();return true;}
  // v112: completar una semana patria deja un título para siempre (se elige en Mi cuenta)
  function titulos(){const A=abiertos(),out=[];for(const ev of EVENTOS){if(!ev.titulo)continue;const k=Object.keys(A).find(x=>new RegExp('^\\d{4}-'+ev.id+'-'+ev.N+'$').test(x));if(k)out.push({id:'ev:'+ev.id,n:ev.titulo,de:'Completaste la '+ev.nombre.charAt(0).toLowerCase()+ev.nombre.slice(1)+' de '+k.slice(0,4)});}return out;}
  // lo que pasó: 'fin' (terminó una partida) o 'estancia' (entró a su estancia)
  function paso(tipo,d){const w=donde();if(!w)return;const P=prog(w);
    if(tipo==='fin'){P.j++;if(d&&d.res==='gane')P.g++;const jg=(d&&d.juego)||pagina();if(jg&&!P.x.includes(jg))P.x.push(jg);}
    else if(tipo==='estancia')P.e=1;
    lp(KP,JSON.stringify(P));
    const E=estado();if(E.mision&&!E.mision.lista&&E.mision.van>=E.mision.meta)abrir(w,w.n,false);
    if(tipo==='fin'){const per=estado().dias.find(x=>x.perdido);if(per)abrir(w,per.n,true);}   // una partida terminada recupera un día perdido
    pintarSiAbierta();}
  let ultFin=0;
  addEventListener('blq-fin',e=>{const t=Date.now();if(t-ultFin<4000)return;ultFin=t;try{paso('fin',e.detail||{});}catch(_){}});
  // ── aviso al abrir un día ──
  let css0=false;
  function css(){if(css0)return;css0=true;const s=document.createElement('style');s.id='ev99-css';s.textContent=CSS;(document.head||document.documentElement).appendChild(s);}
  function avisar(n,oro,g,recup,ev){try{ev=ev||EV_NAV;css();const a=document.createElement('button');a.type='button';a.className='ev-aviso';a.setAttribute('data-sin-ico','');
      a.innerHTML=`<span class="e" aria-hidden="true">${g?g[2]:ev.e}</span><span><b>${recup?'Recuperaste el día '+n:'Día '+n+' abierto'}</b><small>+${oro} de oro${g?' y «'+g[1]+'» para tu estancia':''}${ev.titulo&&n===ev.N?' · título «'+ev.titulo+'»':''}</small></span>`;
      a.onclick=()=>{a.remove();abrirHoja();};document.body.appendChild(a);requestAnimationFrame(()=>a.classList.add('on'));setTimeout(()=>{a.classList.remove('on');setTimeout(()=>a.remove(),400);},5200);}catch(_){}}
  // ── la hoja del calendario ──
  let HOJA=null;
  function htmlHoja(){const E=estado();if(!E.activo)return '<div class="ev-cab"><div class="e">🎄</div><h2>Calendario de Navidad</h2><p>Vuelve el 1 de diciembre.</p></div>';
    const ev=donde().ev,GR=ev.GRANDE,gk=Object.keys(GR).map(Number);
    const m=E.mision,dd=E.dias.map(x=>`<div class="ev-d${x.abierto?' ok':''}${x.hoy&&!x.abierto?' hoy':''}${x.perdido?' per':''}${x.grande?' gr':''}" title="Día ${x.n}">${x.abierto?'✓':x.n}</div>`).join('');
    const ir=m&&!m.lista?(m.tipo==='E'?(pagina()==='estancia'?'':'<a class="ev-ir" href="estancia.html">Ir a mi estancia</a>'):m.tipo==='X'&&m.juego!==pagina()?`<a class="ev-ir" href="${HREF[m.juego]||m.juego+'.html'}">Jugar ${NOM[m.juego]}</a>`:''):'';
    const caja=m?`<div class="ev-hoy${m.lista?' ok':''}"><small>${m.lista?'HOY · LISTO':'HOY · DÍA '+E.hoy}</small><b>${m.lista?'Ya abriste el regalo de hoy':m.texto}</b><span>${m.lista?'Volvé mañana por el siguiente.':'Regalo: '+E.dias[E.hoy-1].oro+' de oro'+(E.dias[E.hoy-1].grande?' y «'+E.dias[E.hoy-1].grande[1]+'»':'')}</span>${m.lista?'':`<div class="ev-bar"><i style="width:${Math.round(100*m.van/m.meta)}%"></i></div>${m.meta>1?`<span class="ev-van">${m.van} de ${m.meta}</span>`:''}`}${ir}</div>`
      :`<div class="ev-hoy"><small>${ev.hasta}</small><b>${E.perdidos?'Te quedan '+E.perdidos+' regalos por recuperar':'¡Abriste los '+ev.N+' regalos!'}</b><span>${E.perdidos?'Cada partida que termines abre uno.':ev.chau}</span></div>`;
    return `<div class="ev-cab"><div class="e" aria-hidden="true">${ev.e}</div><h2>${ev.nombre}</h2><p>${ev.sub} · ${E.hechos} de ${ev.N}</p></div>${caja}
      <div class="ev-gr" role="list"${ev.N===7?' style="grid-template-columns:repeat(7,1fr)"':''}>${dd}</div>
      <p class="ev-pie">${E.perdidos&&m?'En celeste: días que se te pasaron. <b>Cada partida que termines recupera uno.</b> ':''}Con borde rojo: regalo grande para tu estancia.</p>
      <div class="ev-pr">${gk.map(n=>`<div class="${E.dias[n-1].abierto?'ok':''}"><b aria-hidden="true">${GR[n][2]}</b>Día ${n}<br>${GR[n][1].replace(' de Papá Noel','')}</div>`).join('')}${ev.titulo?`<div class="${E.dias[ev.N-1].abierto?'ok':''}"><b aria-hidden="true">🎖️</b>Día ${ev.N}<br>Título «${ev.titulo}»</div>`:''}</div>
      ${ev.tienda?`<p class="ev-pie">${ev.tienda}</p>`:''}`;}
  function pintarSiAbierta(){if(HOJA&&HOJA.isConnected){const c=HOJA.querySelector('.ev-cu');if(c)c.innerHTML=htmlHoja();}}
  function abrirHoja(){css();if(HOJA&&HOJA.isConnected)return;HOJA=document.createElement('div');HOJA.className='ev-hoja';HOJA.setAttribute('role','dialog');HOJA.setAttribute('aria-label',(donde()||{ev:EV_NAV}).ev.nombre);
    HOJA.innerHTML='<div class="ev-pan"><button type="button" class="ev-x" aria-label="Cerrar" data-sin-ico>✕</button><div class="ev-cu"></div></div>';HOJA.querySelector('.ev-cu').innerHTML=htmlHoja();
    const cerrar=()=>{HOJA&&HOJA.remove();HOJA=null;};HOJA.addEventListener('click',e=>{if(e.target===HOJA||e.target.closest('.ev-x'))cerrar();});
    document.body.appendChild(HOJA);try{HOJA.querySelector('.ev-x').focus({preventScroll:true});}catch(_){}}
  // ── decoración ──
  const MESA={truco:1,uno:1,ludo:1,ajedrez:1,pool:1,sudoku:1,buscaminas:1,solitario:1,poblar:1,pampa:1};
  const SIN={bloquear:1,estancia:1,sonidos:1};   // el Inicio y la estancia ya tienen su Navidad
  function decoOn(){const t=lg('bloques-temporada');if(t==='no'||lg('bloques-evento')==='0')return false;return t==='si'||!!donde();}
  function decorar(){try{const pg=pagina(),wd=donde();if((SIN[pg]&&(!wd||wd.ev===EV_NAV||pg==='sonidos'))||!decoOn()||document.getElementById('ev-guir'))return;const top=document.querySelector('.app>.top,body>.top');if(!top)return;css();
      const w0=donde(),ev=w0?w0.ev:EV_NAV,nav=ev===EV_NAV;
      const h=document.documentElement;if(nav){h.classList.add('bq-navidad');if(MESA[pg])h.classList.add('bq-nav-fest');}else h.classList.add('bq-fiesta');
      const cols=ev.cols;let luces='';for(let i=0;i<16;i++){const x=12+i*24.4,y=5+Math.sin(x/390*Math.PI)*13;luces+=`<circle cx="${x.toFixed(1)}" cy="${(y+3).toFixed(1)}" r="3.4" fill="${cols[i%4]}"/>`;}
      const g=document.createElement('div');g.id='ev-guir';g.setAttribute('aria-hidden','true');
      g.innerHTML=`<svg viewBox="0 0 390 30" preserveAspectRatio="none"><path d="M0 4 Q195 32 390 4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.4"/>${luces}</svg>`+(nav&&MESA[pg]?'<div class="ev-calor"></div>'+Array.from({length:9},(_,i)=>`<i class="ev-bicho" style="left:${6+((i*37)%88)}%;top:${16+((i*53)%74)}%;animation-delay:-${(i*1.7).toFixed(1)}s;animation-duration:${7+(i%4)*2}s"></i>`).join(''):'');
      document.body.appendChild(g);const pos=()=>{try{g.style.setProperty('--ev-top',Math.round(top.getBoundingClientRect().bottom)+'px');}catch(_){}};pos();addEventListener('resize',pos);setTimeout(pos,800);}catch(_){}}
  // ── «Calendario de Navidad» en el menú ⋯ de cada juego ──
  function filaMenu(){try{if(!donde())return;const p=document.getElementById('side-panel');if(!p||p.querySelector('.ev-fila'))return;css();const E=estado();
      const b=document.createElement('button');b.type='button';b.className='ev-fila';b.setAttribute('data-sin-ico','');b.innerHTML=`<span aria-hidden="true">${E.e}</span><span><b>${E.nombre}</b><small>${E.mision&&!E.mision.lista?'Hoy: '+E.mision.texto.charAt(0).toLowerCase()+E.mision.texto.slice(1):E.perdidos?E.perdidos+' regalos por recuperar':E.hechos+' de '+E.total+' abiertos'}</small></span>`;
      b.onclick=abrirHoja;const v=p.querySelector('.bq-mus-fila,.bq-vol-fila');if(v&&v.parentNode)v.parentNode.insertBefore(b,v.nextSibling);else p.insertBefore(b,p.firstChild);}catch(_){}}
  const CSS=`.ev-aviso{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 62px);transform:translate(-50%,-20px);opacity:0;z-index:2147482000;display:flex;align-items:center;gap:10px;max-width:min(92vw,420px);text-align:left;padding:10px 16px 10px 12px;border:0;border-radius:18px;background:#16233A;color:#F2F4FA;box-shadow:0 0 0 2px #F2C14E,0 10px 30px rgba(0,0,0,.5);font:16px/1.25 var(--f-texto,system-ui);transition:transform .3s,opacity .3s;cursor:pointer}
.ev-aviso.on{transform:translate(-50%,0);opacity:1}.ev-aviso .e{font-size:28px}.ev-aviso b{display:block;font-weight:800}.ev-aviso small{font-size:13px;color:#A9B6CD}
.ev-hoja{position:fixed;inset:0;z-index:2147481000;background:rgba(5,8,14,.72);display:flex;align-items:flex-end;justify-content:center}
.ev-pan{position:relative;width:min(460px,100%);max-height:94%;overflow:auto;background:#0E1626;color:#F2F4FA;border-radius:28px 28px 0 0;padding:8px 16px calc(18px + env(safe-area-inset-bottom));font:15px/1.35 var(--f-texto,system-ui);animation:evSube .3s cubic-bezier(.2,.9,.3,1) both}
@media (min-width:700px){.ev-hoja{align-items:center}.ev-pan{border-radius:28px}}
@keyframes evSube{from{transform:translateY(40px);opacity:0}}
.ev-x{position:absolute;right:10px;top:10px;width:44px;height:44px;border-radius:50%;border:0;background:#1F2F4A;color:#F2F4FA;font-size:16px;cursor:pointer}
.ev-cab{text-align:center;padding:10px 44px 4px}.ev-cab .e{font-size:40px;line-height:1.1}.ev-cab h2{font:800 24px/1.15 var(--f-titulo,system-ui);margin:2px 0;color:#F2F4FA}.ev-cab p{margin:0;color:#A9B6CD;font-size:14px}
.ev-hoy{margin:12px 0 10px;background:#16233A;box-shadow:inset 0 0 0 2px #F2C14E;border-radius:18px;padding:12px 14px}.ev-hoy.ok{box-shadow:inset 0 0 0 2px #3f7a57}.ev-hoy small{color:#F2C14E;font:800 11px/1 var(--f-texto,system-ui);letter-spacing:.06em}.ev-hoy.ok small{color:#8fd6a8}
.ev-hoy b{display:block;font-size:17px;margin:4px 0 2px}.ev-hoy span{color:#A9B6CD;font-size:13px}.ev-bar{height:8px;background:#1F2F4A;border-radius:9px;margin-top:9px;overflow:hidden}.ev-bar i{display:block;height:100%;background:#F2C14E;border-radius:9px}.ev-van{display:block;margin-top:4px}
.ev-ir{display:flex;align-items:center;justify-content:center;min-height:46px;margin-top:10px;border-radius:999px;background:#F2C14E;color:#3A2E0A!important;font-weight:800;text-decoration:none}
.ev-gr{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}.ev-d{aspect-ratio:1;border-radius:12px;background:#16233A;display:grid;place-items:center;font:800 15px/1 var(--f-titulo,system-ui);color:#A9B6CD}
.ev-d.ok{background:#2c5a3f;color:#dff5e6}.ev-d.hoy{background:#F2C14E;color:#3A2E0A}.ev-d.per{box-shadow:inset 0 0 0 2px #8CC8F0;color:#8CC8F0}.ev-d.gr:not(.ok):not(.hoy){box-shadow:inset 0 0 0 2px #E0565B}.ev-d.gr.per{box-shadow:inset 0 0 0 2px #E0565B,inset 0 0 0 4px #8CC8F0}
.ev-pie{margin:10px 2px 0;color:#A9B6CD;font-size:13px}.ev-pie b{color:#F2F4FA}
.ev-pr{display:flex;gap:8px;margin-top:10px}.ev-pr div{flex:1;background:#16233A;border-radius:14px;padding:9px 4px;text-align:center;font-size:12px;color:#A9B6CD}.ev-pr div.ok{background:#2c5a3f;color:#dff5e6}.ev-pr b{display:block;font-size:24px;line-height:1.2}
.ev-fila{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;text-align:left;margin:2px 0 8px;padding:8px 12px;border:0;border-radius:14px;background:rgba(242,193,78,.14);box-shadow:inset 0 0 0 1px rgba(242,193,78,.5);color:inherit;font:inherit;cursor:pointer}.ev-fila>span:first-child{font-size:24px}.ev-fila b{display:block;font-weight:700}.ev-fila small{font-size:13px;opacity:.8}
#ev-guir{position:fixed;left:0;right:0;top:var(--ev-top,52px);bottom:0;z-index:4;pointer-events:none;overflow:hidden}#ev-guir svg{position:absolute;left:0;top:-2px;width:100%;height:26px}
#ev-guir circle{animation:evLuz 2.6s ease-in-out infinite}#ev-guir circle:nth-child(2n){animation-delay:1.3s}@keyframes evLuz{50%{opacity:.35}}
.ev-calor{position:absolute;inset:0;background:radial-gradient(120% 55% at 50% 0%,rgba(245,210,122,.13),transparent 62%)}
.ev-bicho{position:absolute;width:4px;height:4px;border-radius:50%;background:#ffe9a0;box-shadow:0 0 9px 3px rgba(255,225,130,.5);opacity:0;animation:evBicho 9s ease-in-out infinite}
@keyframes evBicho{0%,100%{opacity:0;transform:translate(0,0)}20%{opacity:.85}50%{opacity:.25;transform:translate(14px,-18px)}75%{opacity:.8;transform:translate(-8px,-30px)}}
html.blq-sin-anim #ev-guir circle,html.blq-sin-anim .ev-bicho{animation:none}html.blq-sin-anim .ev-bicho{display:none}
@media (prefers-reduced-motion:reduce){#ev-guir circle,.ev-bicho{animation:none}.ev-bicho{display:none}}
@media (max-height:500px){.ev-bicho,.ev-calor{display:none}#ev-guir svg{height:18px}}
body:has(.bq-fin-on) #ev-guir,body:has(.ev-hoja) #ev-guir{display:none}`;
  window.BLQ_EVENTO={estado,abrirHoja,paso,hoy,decorar,activo:()=>!!donde(),texto:txt,titulos,EVENTOS};
  function arr(){try{decorar();}catch(_){}try{if(pagina()==='estancia')setTimeout(()=>paso('estancia'),2500);}catch(_){}
    try{filaMenu();const p=document.getElementById('side-panel');if(p)new MutationObserver(filaMenu).observe(p,{childList:true});}catch(_){}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(arr,0));else setTimeout(arr,0);
})();

/* ───────── v100 · La app en todas las páginas: guardada en el teléfono e instalable desde cualquier juego (BLQ_PWA) ─────────
   Antes sólo el Inicio registraba el guardado sin señal (sw.js) y declaraba el ícono y el manifiesto: si alguien entraba
   directo a un juego por un link (un desafío, «Pasar el juego»), esa visita no dejaba nada guardado y, si instalaba desde
   ahí, en iPhone quedaba una captura de pantalla como ícono.
   · Registra sw.js (si ya estaba, no hace nada) y agrega manifiesto e íconos si la página no los tiene.
   · Guarda el aviso de instalar del navegador (Android y compu) para que cualquier página lo use: BLQ_PWA.instalar().
   · Sólo en la web publicada (https o localhost): abierto como archivo suelto no hace nada, igual que antes.
   · El Inicio sigue con lo suyo (setupOffline y su propio window.BLQ_APP, que es otra cosa): acá no se toca. */
(function(){
  if(window.BLQ_PWA)return;
  const web=location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const pag=(location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')||'index';
  const IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const instalada=()=>{try{return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;}catch(_){return false;}};
  let evt=null;
  addEventListener('beforeinstallprompt',e=>{evt=e;if(pag!=='index'){try{e.preventDefault();}catch(_){}}try{dispatchEvent(new CustomEvent('blq-instalable'));}catch(_){}});
  addEventListener('appinstalled',()=>{evt=null;});
  function link(rel,href,tipo){if(document.querySelector('link[rel="'+rel+'"]'))return;const l=document.createElement('link');l.rel=rel;l.href=href;if(tipo)l.type=tipo;(document.head||document.documentElement).appendChild(l);}
  if(web&&pag!=='index'){
    link('manifest','manifest.webmanifest');link('apple-touch-icon','icon-180.png');link('icon','icon-192.png','image/png');
    if('serviceWorker' in navigator){const reg=()=>navigator.serviceWorker.register('sw.js').catch(()=>{});if(document.readyState==='complete')setTimeout(reg,1500);else addEventListener('load',()=>setTimeout(reg,1500),{once:true});}
  }
  // Pasos a mano cuando el navegador no ofrece el botón (iPhone, o Android sin el aviso todavía).
  const PASOS=IOS?'Tocá <b>Compartir</b> abajo en Safari y elegí <b>«Agregar a inicio»</b>.'
    :/Android/i.test(navigator.userAgent)?'En el menú del navegador (⋮) elegí <b>«Instalar app»</b> o <b>«Agregar a la pantalla de inicio»</b>.'
    :'En Chrome o Edge: tocá el ícono de instalar a la derecha de la barra de direcciones.';
  async function instalar(){
    if(evt){const e=evt;evt=null;try{e.prompt();const r=await e.userChoice;return r&&r.outcome==='accepted'?'si':'no';}catch(_){return 'no';}}
    try{if(window.BLQ_UI&&BLQ_UI.hoja){BLQ_UI.hoja({titulo:'Instalar la app',html:'<p>'+PASOS+'</p><p>Queda en tu pantalla de inicio con el ícono de BloqueAR, abre al instante y anda sin señal.</p>'});return 'pasos';}}catch(_){}
    return 'pasos';
  }
  // Sin señal: un aviso tranquilo, una vez por página, para que se sepa qué se puede hacer (no es un error).
  let avisado=false;
  function sinSenal(){if(avisado||navigator.onLine!==false)return;avisado=true;
    try{if(window.BLQ_UI&&BLQ_UI.aviso)BLQ_UI.aviso({titulo:'Sin señal',texto:'Podés jugar solo o contra la compu. Lo de tu cuenta se guarda cuando vuelva.',tipo:'info',ms:5000});}catch(_){}}
  addEventListener('offline',()=>setTimeout(sinSenal,800));
  if(document.readyState==='complete')setTimeout(sinSenal,1500);else addEventListener('load',()=>setTimeout(sinSenal,1500),{once:true});
  window.BLQ_PWA={instalada,instalar,puede:()=>!!evt,pasos:()=>PASOS,ios:IOS,web,sinSenal:()=>avisado};
})();

/* ───────── v101 · «Se ve más grande parado» (LaberintAR e InvasorAR, teléfono acostado) ─────────
   El laberinto y la cancha de InvasorAR son más altos que anchos: con el teléfono acostado quedan en una franja angosta y
   no pueden crecer sin cambiar el juego. La primera vez que alguien los juega acostado, un aviso tranquilo se lo cuenta.
   Una sola vez por juego (localStorage 'bloques-parado-visto'). */
(function(){
  const pag=(location.pathname.split('/').pop()||'').replace(/\.html$/,'');
  if(!/^(laberinto|invasores)$/.test(pag))return;
  const K='bloques-parado-visto',mq=matchMedia('(orientation:landscape) and (max-height:520px)');
  const visto=()=>{try{return (JSON.parse(localStorage.getItem(K)||'[]')||[]).includes(pag);}catch(_){return true;}};
  function mirar(){if(!mq.matches||visto())return;
    try{const l=JSON.parse(localStorage.getItem(K)||'[]')||[];l.push(pag);localStorage.setItem(K,JSON.stringify(l));}catch(_){return;}
    try{BLQ_UI.aviso({titulo:'Se ve más grande parado',texto:pag==='laberinto'?'El laberinto es más alto que ancho: con el teléfono parado ocupa toda la pantalla.':'La cancha es más alta que ancha: con el teléfono parado ocupa toda la pantalla.',tipo:'info',ms:6000});}catch(_){}}
  const ir=()=>setTimeout(mirar,1800);
  if(document.readyState==='complete')ir();else addEventListener('load',ir,{once:true});
  try{mq.addEventListener('change',()=>{if(mq.matches)setTimeout(mirar,900);});}catch(_){}
})();

/* ───────── v101b · Modo para daltónicos (BLQ_DALT) ─────────
   Opción C, elegida por el usuario el 13/11: colores que se distinguen con daltonismo (paleta de Okabe e Ito) y, además,
   una figura por color: ▲ rojo, ● amarillo, ■ verde, ◆ azul. Lo usan UnoAR, LudAR y BloqueAR (cada pieza con su
   marca); PoolAR muestra el número de cada bola siempre derecho y a la vista.
   · Se prende en Vos › Ajustes › «Modo para daltónicos» y queda en 'blq-ajustes-v89'.dalt (viaja con la cuenta).
   · Pone html.bq-dalt. Cada juego lo lee al abrir (BLQ_DALT.activo()).
   · Llave de emergencia: localStorage 'bloques-dalt'='0' lo apaga en todos lados. */
(function(){
  if(window.BLQ_DALT)return;
  const AJK='blq-ajustes-v89';
  const activo=()=>{try{if(localStorage.getItem('bloques-dalt')==='0')return false;return !!(JSON.parse(localStorage.getItem(AJK)||'{}')||{}).dalt;}catch(_){return false;}};
  const FIG={r:'tri',a:'cir',v:'cua',z:'rom'};
  const COL={r:'#D55E00',a:'#F0E442',v:'#009E73',z:'#0072B2'},OSC={r:'#8a3c00',a:'#a39a1c',v:'#00664a',z:'#004a75'};
  const NOM={tri:'triángulo',cir:'círculo',cua:'cuadrado',rom:'rombo'};
  // una figura en SVG, centrada en (x,y), de radio r
  function svg(t,x,y,r,fill,stroke,sw){fill=fill||'#fff';stroke=stroke||'rgba(0,0,0,.55)';sw=sw==null?Math.max(.6,r*.2):sw;
    const n=v=>+v.toFixed(3);
    if(t==='tri')return `<path class="bq-fig" d="M${n(x)} ${n(y-r)}L${n(x+r*.95)} ${n(y+r*.75)}L${n(x-r*.95)} ${n(y+r*.75)}Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    if(t==='cir')return `<circle class="bq-fig" cx="${n(x)}" cy="${n(y)}" r="${n(r*.85)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    if(t==='cua')return `<rect class="bq-fig" x="${n(x-r*.78)}" y="${n(y-r*.78)}" width="${n(r*1.56)}" height="${n(r*1.56)}" rx="${n(r*.18)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    return `<path class="bq-fig" d="M${n(x)} ${n(y-r)}L${n(x+r)} ${n(y)}L${n(x)} ${n(y+r)}L${n(x-r)} ${n(y)}Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;}
  // la figura de un color de 4 (r, a, v, z), como ícono suelto para poner en un texto o un botón
  function icono(k,tam){const t=FIG[k];if(!t)return '';tam=tam||14;return `<svg class="bq-fig-ic" width="${tam}" height="${tam}" viewBox="0 0 20 20" aria-hidden="true" style="vertical-align:-2px;flex:none">${svg(t,10,10.5,8,'#fff','rgba(0,0,0,.6)',1.6)}</svg>`;}
  function aplicar(){try{document.documentElement.classList.toggle('bq-dalt',activo());}catch(_){}}
  aplicar();addEventListener('storage',e=>{if(e.key===AJK||e.key==='bloques-dalt')aplicar();});
  window.BLQ_DALT={activo,aplicar,FIG,COL,OSC,svg,icono,nombre:k=>NOM[FIG[k]]||''};
})();

/* ───────── v102 · Contadores anónimos (BLQ_CONT) ─────────
   Para saber qué se juega y dónde se traba la gente, sin saber quién: por día y por juego se cuenta cuántas veces se abrió,
   se empezó, se terminó y se ganó una partida, cuántas veces alguien se fue a mitad de partida y cuántas veces la app no
   pudo hablar con la planilla. Sólo números: no viaja el usuario, ni nada del aparato.
   · Se junta en el teléfono ('bloques-cont-v1') y se manda como mucho una vez por hora (acción «contar» de la planilla 36).
     Con la planilla vieja (35) no hace nada: lo intenta una vez por día.
   · «Empezó»: el botón de jugar de la entrada, de la configuración o «otra» del cartel de fin (BloqueAR: JUGAR); en los
     juegos que arrancan solos, cuando alguien tocó el tablero varias veces. «Terminó» y «ganó»: el cartel de fin común.
   · Para apagarlo en un aparato: localStorage 'bloques-contar'='0'. */
(function(){
  if(window.BLQ_CONT)return;
  const LB_DEF='https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec';
  const K='bloques-cont-v1',HORA=3600e3;
  const get=k=>{try{return localStorage.getItem(k);}catch(_){return null;}};
  const pag=((location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')||'index').toLowerCase();
  const JUEGOS=/^(index|truco|uno|ludo|ajedrez|pool|poblar|sudoku|solitario|buscaminas|laberinto|invasores|marcar|fortinar)$/;
  if(!JUEGOS.test(pag)&&!/^(estancia|pampa)$/.test(pag))return;
  const esJuego=JUEGOS.test(pag),jA=pag==='index'?'inicio':pag,jJ=pag==='index'?'bloquear':pag;
  const enMarco=(()=>{try{return window.top!==window;}catch(_){return true;}})();
  const apagado=()=>get('bloques-contar')==='0';
  const dia=()=>{try{return new Date().toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'});}catch(_){return new Date(Date.now()-3*HORA).toISOString().slice(0,10);}};
  function leer(){let o=null;try{o=JSON.parse(get(K)||'null');}catch(_){}if(!o||typeof o!=='object')o={};if(!o.d||typeof o.d!=='object')o.d={};return o;}
  function guardar(o){try{localStorage.setItem(K,JSON.stringify(o));}catch(_){}}
  function sumar(j,c,n){if(apagado())return;const o=leer(),d=dia(),D=o.d[d]=o.d[d]||{},J=D[j]=D[j]||{};J[c]=Math.min(500,(J[c]||0)+(n||1));
    const ks=Object.keys(o.d).sort();while(ks.length>8)delete o.d[ks.shift()];guardar(o);}
  // ── la partida de esta página ──
  const S={emp:0,taps:0,t0:Date.now(),ultFin:0};
  function empezar(){if(!esJuego)return;const t=Date.now();if(S.emp&&t-S.emp<20000)return;if(S.emp)sumar(jJ,'x');S.emp=t;S.taps=0;sumar(jJ,'e');}
  function terminar(res){if(!esJuego)return;const t=Date.now();if(t-S.ultFin<4000)return;S.ultFin=t;if(!S.emp)sumar(jJ,'e');S.emp=0;S.taps=0;S.t0=t;sumar(jJ,'t');if(res==='gane')sumar(jJ,'g');}
  if(esJuego){
    document.addEventListener('click',e=>{try{const b=e.target&&e.target.closest&&e.target.closest('.bq-ent-go,.bq-cfg-jugar,#overlay-btn,.bq-fin .btn.go');
      if(b&&!/continu|seguir|reanud|volver/i.test(b.textContent||''))empezar();}catch(_){}},true);
    // los que arrancan solos: varios toques en el juego (no en la barra de arriba ni en menús o carteles)
    document.addEventListener('pointerdown',e=>{try{if(S.emp)return;const x=e.target;if(!x||!x.closest||x.closest('header,nav,dialog,[role=dialog],.bq-cab,.bq-cfg,.bq-ent,.bq-fin,.ccard,button,a,input,select,textarea'))return;
      if(++S.taps>=6&&Date.now()-S.t0>=8000)empezar();}catch(_){}},{capture:true,passive:true});
    addEventListener('blq-fin',e=>{try{terminar(e.detail&&e.detail.res);}catch(_){}});
    addEventListener('pagehide',()=>{if(S.emp){S.emp=0;sumar(jJ,'x');}});
  }
  addEventListener('blq-falla',()=>sumar('_app','f'));
  // ── mandar (como mucho una vez por hora, desde la página de afuera) ──
  let enviando=false;
  async function enviar(forzar){
    if(apagado()||enviando||enMarco||navigator.onLine===false)return 'no';
    const o=leer(),t=Date.now();if(!forzar&&((o.off&&t<o.off)||(o.env&&t-o.env<HORA)))return 'espera';
    const env={},hoy=dia();let algo=false;for(const k in o.d){if(k>hoy||!o.d[k])continue;for(const g in o.d[k])if(Object.keys(o.d[k][g]||{}).length){env[k]=o.d[k];algo=true;}}
    if(!algo)return 'nada';
    enviando=true;let j=null;
    try{const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),15000);
      try{const r=await fetch(get('bloques-lb-url-v1')||LB_DEF,{method:'POST',body:JSON.stringify({accion:'contar',d:env}),headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',signal:ctl.signal,redirect:'follow'});j=await r.json();}
      finally{clearTimeout(to);}
    }catch(_){j=null;}
    const o2=leer();
    if(j&&j.ok&&!j.saltado){for(const k in env)for(const g in env[k])for(const c in env[k][g]){const D=o2.d[k]&&o2.d[k][g];if(D&&D[c]){D[c]=Math.max(0,D[c]-env[k][g][c]);if(!D[c])delete D[c];}}
      for(const k in o2.d){for(const g in o2.d[k])if(!Object.keys(o2.d[k][g]||{}).length)delete o2.d[k][g];if(!Object.keys(o2.d[k]).length)delete o2.d[k];}
      o2.env=Date.now();}
    else if(j&&/desconocida/i.test(String(j.error||''))){o2.off=Date.now()+24*HORA;o2.env=Date.now();}   // planilla 35: mañana se vuelve a probar
    else o2.env=Date.now()-HORA+10*60e3;   // no se pudo: en 10 minutos
    guardar(o2);enviando=false;return j&&j.ok?'ok':'error';
  }
  if(!apagado())sumar(jA,'a');
  const arr=()=>{setTimeout(()=>enviar(),9000);setInterval(()=>{if(!document.hidden)enviar();},20*60e3);};
  if(document.readyState==='complete')arr();else addEventListener('load',arr,{once:true});
  window.BLQ_CONT={sumar,empezar,terminar,enviar,estado:()=>leer(),apagado};
})();

/* ───────── v111 · Economía: una sola tabla para los premios ─────────
   BLQ_ECO.n('clave') da cada monto: el de fábrica (DEF) o el que puso el admin (viaja en la configuración, «bloques-cfg-v1».m;
   planilla 39). BLQ_ECO.mult('pesos'|'oro') es 2 mientras hay «premios dobles» (config.ev) y 1 si no. Lo usan el pase, el
   mate, los conjuntos, el cofre del día, las tareas y lo que dan las partidas. Llave: «bloques-eco»='0' (todo de fábrica). */
(function(){
  'use strict';
  if(window.BLQ_ECO)return;
  // clave: [de fábrica, mínimo, máximo, nombre, aclaración]   (los mismos topes que la planilla: ECO_M)
  const DEF={mateRec:[40,10,120,'🧉 Mate: lo que recibe','Pesos para el que recibe un mate.'],mateDar:[10,0,40,'🧉 Mate: lo que da mandarlo','Pesos para el que lo convida.'],
    conjPesos:[300,100,900,'🧩 Conjunto: pesos','Pesos por completar un conjunto de la estancia.'],conjOro:[30,10,90,'🧩 Conjunto: oro','Oro por completar un conjunto.'],
    paseFin:[20,10,60,'🎟️ Pase: por partida','Puntos del pase por terminar una partida.'],paseGane:[30,10,90,'🎟️ Pase: por ganar','Puntos del pase por ganar una partida.'],paseTope:[200,100,600,'🎟️ Pase: tope del día','Puntos del pase que se pueden juntar jugando, por día.'],
    cofre:[100,50,300,'🧰 Cofre del día (%)','100 es como viene. Lo que da el cofre de cada día en la estancia.'],
    oroDia:[120,60,360,'🪙 Oro de los juegos: tope del día','Hasta acá el oro de las partidas va entero; hasta el doble, a la mitad.'],pesosDia:[150,50,450,'💵 Pesos de los juegos: tope del día','Pesos que dan las partidas para la estancia, por día.'],
    pagoPodio:[60,0,180,'🏆 Pagos: oro al 1.º','Oro para cada miembro del pago que gana la semana (el 2.º, dos tercios; el 3.º, 40 %).'],pagoPart:[10,0,40,'🏘️ Pagos: por participar','Oro para cada miembro de un pago que llegó a 300 puntos en la semana.']};
  const cfg=()=>{try{if(localStorage.getItem('bloques-eco')==='0')return {};return JSON.parse(localStorage.getItem('bloques-cfg-v1')||'null')||{};}catch(_){return {};}};
  function n(k){const d=DEF[k];if(!d)return 0;const v=Number((cfg().m||{})[k]);return v>=d[1]&&v<=d[2]?Math.round(v):d[0];}
  function ev(){const e=cfg().ev;return e&&Number(e.hasta)>Date.now()?{pesos:e.pesos===2?2:1,oro:e.oro===2?2:1,hasta:Number(e.hasta)}:null;}
  const mult=t=>{const e=ev();return e?(e[t]===2?2:1):1;};
  function evTexto(){const e=ev();if(!e)return '';const q=e.pesos===2&&e.oro===2?'Pesos y oro dobles':e.oro===2?'Oro doble':'Pesos dobles';
    let h='';try{const d=new Date(e.hasta-3*3600e3),hoy=new Date(Date.now()-3*3600e3),f=Math.round((Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(hoy.getUTCFullYear(),hoy.getUTCMonth(),hoy.getUTCDate()))/864e5);
      h=f<=0?'sólo por hoy':f===1?'hasta mañana':'hasta el '+['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][d.getUTCDay()]+' '+d.getUTCDate();}catch(_){}
    return `${q} ${h}`.trim();}
  // Cartelito de «premios dobles»: una vez por día en cada página (no en las pruebas automáticas ni dentro de un marco)
  function avisar(){try{const t=evTexto();if(!t||window.top!==window||navigator.webdriver&&localStorage.getItem('bloques-eco-force')!=='1')return;
      const k='bloques-eco-visto',hoy=new Date(Date.now()-3*3600e3).toISOString().slice(0,10),e=ev(),id=hoy+':'+e.hasta+':'+location.pathname.split('/').pop();
      if(localStorage.getItem(k)===id)return;localStorage.setItem(k,id);
      const d=document.createElement('div');d.className='eco111-av';d.setAttribute('role','status');d.textContent='🎉 '+t;
      d.style.cssText='position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 64px);transform:translateX(-50%);z-index:9000;max-width:min(92vw,420px);padding:10px 16px;border-radius:999px;background:#F2C14E;color:#1a1408;font:800 14px/1.25 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45);text-align:center;pointer-events:none;transition:opacity .5s';
      document.body.appendChild(d);setTimeout(()=>{d.style.opacity='0';setTimeout(()=>d.remove(),600);},5200);}catch(_){}}
  if(document.readyState==='complete')setTimeout(avisar,2600);else addEventListener('load',()=>setTimeout(avisar,2600),{once:true});
  window.BLQ_ECO={n,ev,mult,evTexto,DEF,avisar};
})();

/* ───────── v106 · Pase de temporada (BLQ_PASE) ─────────
   Un pase GRATIS por mes (mes calendario, hora de la Argentina) con 24 premios. Se avanza con puntos; cada 100, un premio.
   · Puntos: terminar una partida de cualquier juego 20 (30 si la ganás), hasta 200 por día; en la estancia, cada tarea de
     «Hoy» cobrada 40, el cofre de la jornada 30 y el cofre del día 20.
   · Premios: oro (se da al cobrar), y pesos, adornos y ropa para la estancia, que la estancia entrega sola la próxima vez
     que se abre (compara lo cobrado con su lista E.pase106: no hay cola que se pueda llenar ni perder). El 24 da un título.
   · No se pierde nada: lo ganado y no cobrado de un mes anterior se cobra solo al empezar el siguiente.
   · Guardado: 'bloques-pase-v106' = {'AAAA-MM:p': puntos, 'AAAA-MM:cN': cuándo se cobró el premio N}. Viaja entre aparatos
     (05_sync, regla «max»). El tope del día es de este aparato ('bloques-pase-dia').
   · Para probar otra fecha: localStorage 'bloques-pase-hoy' = 'AAAA-MM-DD'. Llave de emergencia: 'bloques-pase' = '0'. */
(function(){
  const K='bloques-pase-v106',KD='bloques-pase-dia',POR=100,N=24;
  // v111: los montos principales salen de BLQ_ECO (los puede cambiar el admin)
  const ecoN=(k,d)=>{try{return window.BLQ_ECO?BLQ_ECO.n(k):d;}catch(_){return d;}};
  const PTS={get fin(){return ecoN('paseFin',20);},get gane(){return ecoN('paseGane',30);},tarea:40,jornada:30,cofre:20};
  const lg=k=>{try{return localStorage.getItem(k);}catch(_){return null;}},lp=(k,v)=>{try{localStorage.setItem(k,v);}catch(_){}};
  const js=(k,d)=>{try{const v=JSON.parse(lg(k)||'null');return v&&typeof v==='object'&&!Array.isArray(v)?v:d;}catch(_){return d;}};
  const pagina=()=>{try{const p=(location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')||'index';return p;}catch(_){return '';}};
  const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const apagado=()=>lg('bloques-pase')==='0';
  function hoy(){const f=lg('bloques-pase-hoy');if(f&&/^\d{4}-\d{2}-\d{2}$/.test(f))return f;return new Date(Date.now()-3*3600e3).toISOString().slice(0,10);}
  const mes=()=>hoy().slice(0,7);
  const nomMes=m=>MESES[(+String(m).slice(5,7)||1)-1];
  // ── los premios de cada mes (los mismos para todos; rotan según el mes) ──
  const ROPA=[['ropa:pase_ceibo','Poncho ceibo','#b3262e'],['ropa:pase_jacaranda','Poncho jacarandá','#6b4fa3'],['ropa:pase_yerba','Poncho yerba','#3f6b3a'],['ropa:pase_noche','Poncho de noche','#1f3f6e'],['ropa:pase_tierra','Poncho tierra colorada','#a8542c'],['ropa:pase_escarcha','Poncho escarcha','#cfd3d8']];
  const GRANDES=[['jacaranda','Jacarandá','💜'],['tanque','Tanque australiano','💧'],['portada','Portada de estancia','🚪'],['mastil','Mástil con bandera','🇦🇷'],['carpincho_tallado','Carpincho tallado','🦫'],['chatarra','Escultura de chatarra','🤖']];
  const CHICOS=[['ceibo','Ceibo','🌺'],['pino','Pino','🌲'],['cardon','Cardón','🌵'],['hornero','Nido de hornero','🐦'],['pajarera','Pajarera','🏠'],['campana','Campana de entrada','🔔'],['reloj_sol','Reloj de sol','☀️'],['palmera','Palmera yatay','🌴'],['bomba','Bomba de agua','🚰'],['arado','Arado antiguo','⚙️']];
  const ORO_N={1:40,4:50,7:50,10:60,13:60,16:70,19:70,22:80},PES_N={2:150,5:200,8:200,11:250,14:250,17:300,20:300,23:400};
  function premiosDe(m){const y=+String(m).slice(0,4)||2026,mm=+String(m).slice(5,7)||1,i=y*12+mm,out=[];
    for(let n=1;n<=N;n++){let p;
      if(ORO_N[n])p={tipo:'oro',n:ORO_N[n],e:'🪙',txt:ORO_N[n]+' de oro'};
      else if(PES_N[n])p={tipo:'pesos',n:PES_N[n],e:'💵',txt:PES_N[n]+' pesos'};
      else if(n===6||n===18){const r=ROPA[(i*2+(n===18?1:0))%ROPA.length];p={tipo:'ropa',k:r[0],e:'🧥',txt:r[1],col:r[2],grande:true};}
      else if(n===12){const g=GRANDES[i%GRANDES.length];p={tipo:'adorno',k:g[0],e:g[2],txt:g[1],grande:true};}
      else if(n===24){const g=GRANDES[(i+3)%GRANDES.length];p={tipo:'final',k:g[0],e:'🏅',txt:'Título del mes',oro:100,obj:g[1],grande:true};}
      else{const c=CHICOS[(i*4+[3,9,15,21].indexOf(n))%CHICOS.length];p={tipo:'adorno',k:c[0],e:c[2],txt:c[1]};}
      p.nivel=n;out.push(p);}
    return out;}
  const leer=()=>js(K,{});
  const guardar=o=>lp(K,JSON.stringify(o));
  const puntosDe=(o,m)=>Math.max(0,Math.round(Number(o[m+':p'])||0));
  const ganados=p=>Math.min(N,Math.floor(p/POR));
  function estado(){const m=mes(),o=leer(),p=puntosDe(o,m),g=ganados(p),f=hoy(),dm=new Date(+f.slice(0,4),+f.slice(5,7),0).getDate();
    const premios=premiosDe(m).map(x=>({...x,cobrado:!!o[m+':c'+x.nivel],listo:x.nivel<=g&&!o[m+':c'+x.nivel]}));
    return {activo:!apagado(),mes:m,nombre:nomMes(m),puntos:p,ganados:g,enNivel:g>=N?POR:p%POR,por:POR,total:N,premios,porCobrar:premios.filter(x=>x.listo).length,
      cobrados:premios.filter(x=>x.cobrado).length,quedan:dm-(+f.slice(8,10))+1,completo:g>=N,hoyPartidas:diaDe().g,tope:ecoN('paseTope',200)};}
  function diaDe(){const d=js(KD,{});return d.d===hoy()?{d:d.d,g:Math.max(0,+d.g||0)}:{d:hoy(),g:0};}
  // ── sumar puntos ──
  function sumar(tipo,d){if(apagado())return 0;let n=0;
    if(tipo==='fin'){const D=diaDe();n=Math.min((d&&d.res==='gane')?PTS.gane:PTS.fin,Math.max(0,ecoN('paseTope',200)-D.g));if(n<=0)return 0;D.g+=n;lp(KD,JSON.stringify(D));}
    else n=PTS[tipo]||0;
    if(!n)return 0;
    const m=mes(),o=leer(),antes=puntosDe(o,m),ahora=Math.min(N*POR,antes+n);if(ahora===antes)return 0;o[m+':p']=ahora;guardar(o);
    const g0=ganados(antes),g1=ganados(ahora);
    try{dispatchEvent(new CustomEvent('blq-pase',{detail:{tipo,suma:ahora-antes,puntos:ahora,ganados:g1,subio:g1>g0}}));}catch(_){}
    if(g1>g0)avisar(`Pase de ${nomMes(m)}: premio ${g1}`,premiosDe(m)[g1-1].txt+' · tocá para cobrarlo',premiosDe(m)[g1-1].e);
    pintar();return ahora-antes;}
  let ultFin=0;
  addEventListener('blq-fin',e=>{const t=Date.now();if(t-ultFin<4000)return;ultFin=t;try{if(/auto/i.test(location.hash||''))return;sumar('fin',e.detail||{});}catch(_){}});
  // ── cobrar ──
  function dar(m,x){if(x.tipo==='oro')try{window.ORO&&ORO.ganar&&ORO.ganar(x.n,'Pase de '+nomMes(m),true);}catch(_){}
    if(x.tipo==='final'){try{window.ORO&&ORO.ganar&&ORO.ganar(x.oro,'Pase de '+nomMes(m)+' completo',true);}catch(_){}}}
  function cobrar(n,callado){const m=mes(),o=leer(),g=ganados(puntosDe(o,m));n=+n;if(!(n>=1&&n<=g)||o[m+':c'+n])return null;o[m+':c'+n]=Date.now();guardar(o);
    const x=premiosDe(m)[n-1];dar(m,x);try{dispatchEvent(new CustomEvent('blq-pase',{detail:{tipo:'cobro',nivel:n,premio:x}}));}catch(_){}
    if(!callado)pintar();return x;}
  function cobrarTodo(){const E=estado(),L=[];for(const x of E.premios)if(x.listo){const r=cobrar(x.nivel,true);if(r)L.push(r);}pintar();return L;}
  // lo ganado y no cobrado de meses anteriores se cobra solo
  function cerrarViejos(){if(apagado())return;const m=mes(),o=leer();let n=0,cual='';
    for(const k of Object.keys(o)){const r=/^(\d{4}-\d{2}):p$/.exec(k);if(!r||r[1]>=m)continue;const g=ganados(puntosDe(o,r[1])),P=premiosDe(r[1]);
      for(let i=1;i<=g;i++)if(!o[r[1]+':c'+i]){o[r[1]+':c'+i]=Date.now();dar(r[1],P[i-1]);n++;cual=r[1];}}
    if(n){guardar(o);try{dispatchEvent(new CustomEvent('blq-pase',{detail:{tipo:'cierre',n}}));}catch(_){}
      setTimeout(()=>avisar(`Pase de ${nomMes(cual)}`,n===1?'Te cobramos un premio que había quedado':`Te cobramos ${n} premios que habían quedado`,'🎟️'),1500);}}
  // lo que la estancia tiene que entregar: todo lo cobrado que no sea oro, de cualquier mes
  function entregas(){const o=leer(),out=[];for(const k of Object.keys(o)){const r=/^(\d{4}-\d{2}):c(\d+)$/.exec(k);if(!r)continue;const x=premiosDe(r[1])[+r[2]-1];if(!x||x.tipo==='oro')continue;out.push({id:r[1]+':'+r[2],mes:r[1],...x});}
    return out.sort((a,b)=>a.id<b.id?-1:1);}
  // títulos ganados (para ORO.titulos)
  function titulos(){const o=leer(),out=[];for(const k of Object.keys(o)){const r=/^(\d{4}-\d{2}):c24$/.exec(k);if(r)out.push({id:'pase:'+r[1],n:`Pase de ${nomMes(r[1])} ${r[1].slice(0,4)}`,de:`Completaste el pase de ${nomMes(r[1])} de ${r[1].slice(0,4)}`});}return out;}
  // ── aviso ──
  let css0=false;
  function css(){if(css0)return;css0=true;const s=document.createElement('style');s.id='ps106-css';s.textContent=CSS;(document.head||document.documentElement).appendChild(s);}
  function avisar(t,sub,e){try{css();document.querySelectorAll('.ps-aviso').forEach(x=>x.remove());const a=document.createElement('button');a.type='button';a.className='ps-aviso';a.setAttribute('data-sin-ico','');
      a.innerHTML=`<span class="e" aria-hidden="true">${e||'🎟️'}</span><span><b>${t}</b><small>${sub}</small></span>`;
      a.onclick=()=>{a.remove();abrir();};document.body.appendChild(a);requestAnimationFrame(()=>a.classList.add('on'));setTimeout(()=>{a.classList.remove('on');setTimeout(()=>a.remove(),400);},5600);}catch(_){}}
  // ── la hoja: el boleto ──
  let HOJA=null,SEL=0,DICHO='';
  const donde=x=>x.tipo==='oro'?'Va directo a tu oro.':x.tipo==='pesos'?'Te esperan en tu estancia.':x.tipo==='ropa'?'Queda en el ropero de tu personaje, en tu estancia.':x.tipo==='final'?`Un título para tu perfil, ${x.oro} de oro y «${x.obj}» para tu estancia.`:'Queda en Tienda › Guardados de tu estancia, para ponerlo donde quieras.';
  function htmlHoja(){const E=estado();
    if(!E.activo)return '<div class="ps-cab"><h2>Pase de temporada</h2><p>Está apagado en este aparato.</p></div>';
    const sel=E.premios.find(x=>x.nivel===SEL)||E.premios.find(x=>x.listo)||E.premios[Math.min(E.ganados,N-1)];
    const gr=E.premios.map(x=>`<button type="button" data-sin-ico class="ps-c${x.cobrado?' ok':''}${x.listo?' listo':''}${x.grande?' gr':''}${x.nivel>E.ganados?' lejos':''}${sel&&sel.nivel===x.nivel?' sel':''}" data-ps="${x.nivel}" aria-label="Premio ${x.nivel}: ${x.txt}${x.cobrado?', cobrado':x.listo?', listo para cobrar':''}"><i>${x.nivel}</i><span class="e" aria-hidden="true"${x.col&&!x.cobrado?` style="filter:drop-shadow(0 0 0 ${x.col})"`:''}>${x.cobrado?'✓':x.e}</span>${x.col&&!x.cobrado?`<u style="background:${x.col}"></u>`:''}<small>${x.listo?'¡Cobrar!':x.cobrado?'':x.txt}</small></button>`).join('');
    const det=sel?`<div class="ps-det${sel.listo?' listo':''}"><span class="e" aria-hidden="true">${sel.e}</span><span class="t"><b>${sel.nivel} · ${sel.txt}</b><small>${sel.cobrado?'Ya lo cobraste. ':sel.listo?'':'Te faltan '+(sel.nivel*POR-E.puntos)+' puntos. '}${donde(sel)}</small></span>${sel.listo?`<button type="button" data-sin-ico class="ps-b" data-ps-cobrar="${sel.nivel}">Cobrar</button>`:''}</div>`:'';
    return `<div class="ps-cab"><div class="e" aria-hidden="true">🎟️</div><h2>Pase de ${E.nombre}</h2><p>Gratis · ${E.quedan===1?'último día':'quedan '+E.quedan+' días'}</p></div>
      <div class="ps-niv"><b>${E.ganados} de ${N} premios</b><span>${E.completo?'¡Pase completo!':E.enNivel+' de '+POR+' para el próximo'}</span></div><div class="ps-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${POR}" aria-valuenow="${E.enNivel}"><i style="width:${E.completo?100:Math.round(100*E.enNivel/POR)}%"></i></div>
      ${DICHO?`<p class="ps-dicho" role="status">${DICHO}</p>`:''}
      ${E.porCobrar>1?`<button type="button" data-sin-ico class="ps-b ps-todo" data-ps-todo>Cobrar los ${E.porCobrar} premios</button>`:''}
      ${det}<div class="ps-gr">${gr}</div>
      <p class="ps-pie">Con borde violeta: los premios grandes del mes.</p>
      <div class="ps-como"><b>Cómo se avanza</b><span>Terminar una partida de cualquier juego</span><em>+${PTS.fin}</em><span>Si además la ganás</span><em>+${PTS.gane-PTS.fin}</em><span>Cada tarea de «Hoy» de tu estancia</span><em>+${PTS.tarea}</em><span>Cofre de la jornada (las tres tareas)</span><em>+${PTS.jornada}</em><span>Cofre del día de tu estancia</span><em>+${PTS.cofre}</em>
      <small>Las partidas suman hasta ${ecoN('paseTope',200)} puntos por día${E.hoyPartidas?` (hoy llevás ${E.hoyPartidas})`:''}. Cada ${POR} puntos, un premio. Lo que ganes y no cobres se cobra solo cuando empieza el mes siguiente.</small></div>`;}
  function dicho(L){if(!L.length)return '';const est=L.some(x=>x.tipo!=='oro');return (L.length===1?`Cobraste: ${L[0].txt}.`:`Cobraste ${L.length} premios: ${L.map(x=>x.txt).join(', ')}.`)+(est&&pagina()!=='estancia'?' Lo de la estancia te espera allá.':'');}
  function pintar(){try{if(HOJA&&HOJA.isConnected){const c=HOJA.querySelector('.ps-cu');if(c)c.innerHTML=htmlHoja();}}catch(_){}try{filaMenu(true);}catch(_){}try{dispatchEvent(new CustomEvent('blq-pase-pinta'));}catch(_){}}
  function abrir(){css();if(apagado())return;if(HOJA&&HOJA.isConnected)return;SEL=0;DICHO='';HOJA=document.createElement('div');HOJA.className='ps-hoja';HOJA.setAttribute('role','dialog');HOJA.setAttribute('aria-modal','true');HOJA.setAttribute('aria-label','Pase de temporada');
    HOJA.innerHTML='<div class="ps-pan"><button type="button" class="ps-x" aria-label="Cerrar" data-sin-ico>✕</button><div class="ps-cu"></div></div>';HOJA.querySelector('.ps-cu').innerHTML=htmlHoja();
    const cerrar=()=>{removeEventListener('keydown',tecla,true);HOJA&&HOJA.remove();HOJA=null;};const tecla=e=>{if(e.key==='Escape'){e.stopPropagation();cerrar();}};addEventListener('keydown',tecla,true);
    HOJA.addEventListener('click',e=>{if(e.target===HOJA||e.target.closest('.ps-x'))return cerrar();
      const t=e.target.closest('[data-ps-todo]');if(t){DICHO=dicho(cobrarTodo());SEL=0;return pintar();}
      const c=e.target.closest('[data-ps-cobrar]');if(c){const x=cobrar(+c.dataset.psCobrar,true);DICHO=x?dicho([x]):'';return pintar();}
      const b=e.target.closest('[data-ps]');if(b){const n=+b.dataset.ps,E=estado(),x=E.premios[n-1];if(x&&x.listo){const r=cobrar(n,true);DICHO=r?dicho([r]):'';}else DICHO='';SEL=n;pintar();}});
    document.body.appendChild(HOJA);try{HOJA.querySelector('.ps-x').focus({preventScroll:true});}catch(_){}}
  // ── tarjeta para el Inicio y renglón del menú ⋯ de cada juego ──
  function tarjetaHtml(){const E=estado();if(!E.activo)return '';css();
    return `<button type="button" data-sin-ico class="ps-tj${E.porCobrar?' listo':''}" data-ps-abrir><span class="e" aria-hidden="true">🎟️</span><span class="t"><b>Pase de ${E.nombre} <em>${E.ganados} de ${N}</em></b><span class="ps-bar"><i style="width:${E.completo?100:Math.round(100*E.enNivel/POR)}%"></i></span><small>${E.porCobrar?(E.porCobrar===1?'Tenés un premio para cobrar':`Tenés ${E.porCobrar} premios para cobrar`):E.completo?'¡Lo completaste!':E.puntos?'':'Gratis: jugá a lo que quieras y ganá premios'}</small></span><span class="ps-ver">${E.porCobrar?'Cobrar':'Ver'}</span></button>`;}
  function tarjeta(el){try{if(!el)return;css();const h=tarjetaHtml();el.innerHTML=h;el.hidden=!h;if(!el.__ps){el.__ps=1;addEventListener('blq-pase-pinta',()=>tarjeta(el));}}catch(_){}}
  function filaMenu(soloTexto){try{if(apagado())return;const p=document.getElementById('side-panel');if(!p)return;const E=estado(),txt=E.porCobrar?(E.porCobrar===1?'Un premio para cobrar':E.porCobrar+' premios para cobrar'):`${E.ganados} de ${N} premios · ${E.completo?'completo':E.enNivel+' de '+POR}`;
      let b=p.querySelector('.ps-fila');if(b){const s=b.querySelector('small');if(s&&s.textContent!==txt)s.textContent=txt;return;}if(soloTexto===true)return;css();
      b=document.createElement('button');b.type='button';b.className='ps-fila';b.setAttribute('data-sin-ico','');b.innerHTML=`<span aria-hidden="true">🎟️</span><span><b>Pase de ${E.nombre}</b><small>${txt}</small></span>`;
      b.onclick=abrir;const v=p.querySelector('.ev-fila,.bq-mus-fila,.bq-vol-fila');if(v&&v.parentNode)v.parentNode.insertBefore(b,v.nextSibling);else p.insertBefore(b,p.firstChild);}catch(_){}}
  const CSS=`.ps-aviso{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 62px);transform:translate(-50%,-20px);opacity:0;z-index:2147482000;display:flex;align-items:center;gap:10px;max-width:min(92vw,420px);text-align:left;padding:10px 16px 10px 12px;border:0;border-radius:18px;background:#16233A;color:#F2F4FA;box-shadow:0 0 0 2px #F2C14E,0 10px 30px rgba(0,0,0,.5);font-size:16px;line-height:1.25;font-family:var(--f-texto,system-ui);transition:transform .3s,opacity .3s;cursor:pointer}
.ps-aviso.on{transform:translate(-50%,0);opacity:1}.ps-aviso .e{font-size:28px}.ps-aviso b{display:block;font-weight:800}.ps-aviso small{font-size:13px;color:#A9B6CD}
.ps-hoja{position:fixed;inset:0;z-index:2147481000;background:rgba(5,8,14,.72);display:flex;align-items:flex-end;justify-content:center}
.ps-pan{position:relative;width:min(460px,100%);max-height:94%;overflow:auto;background:#0E1626;color:#F2F4FA;border-radius:28px 28px 0 0;padding:8px 16px calc(18px + env(safe-area-inset-bottom));font-size:15px;line-height:1.35;font-family:var(--f-texto,system-ui);animation:psSube .3s cubic-bezier(.2,.9,.3,1) both}
@media (min-width:700px){.ps-hoja{align-items:center}.ps-pan{border-radius:28px}}
@media (max-height:500px) and (orientation:landscape){.ps-pan{width:min(720px,100%)}.ps-gr{grid-template-columns:repeat(8,1fr)!important}}
@keyframes psSube{from{transform:translateY(40px);opacity:0}}
html.blq-sin-anim .ps-pan{animation:none}@media (prefers-reduced-motion:reduce){.ps-pan{animation:none}.ps-aviso{transition:none}}
.ps-x{position:absolute;right:10px;top:10px;width:44px;height:44px;border-radius:50%;border:0;background:#1F2F4A;color:#F2F4FA;font-size:16px;cursor:pointer}
.ps-cab{text-align:center;padding:8px 44px 2px}.ps-cab .e{font-size:34px;line-height:1.1}.ps-cab h2{font-weight:800;font-size:23px;line-height:1.15;font-family:var(--f-titulo,system-ui);margin:2px 0;color:#F2F4FA}.ps-cab p{margin:0;color:#A9B6CD;font-size:14px}
.ps-niv{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:12px 2px 5px}.ps-niv b{color:#F2C14E;font-size:16px}.ps-niv span{color:#A9B6CD;font-size:13px}
.ps-bar{display:block;height:10px;background:#1F2F4A;border-radius:9px;overflow:hidden}.ps-bar i{display:block;height:100%;background:#F2C14E;border-radius:9px}
.ps-dicho{margin:10px 2px 0;padding:9px 12px;border-radius:12px;background:#1f3a2c;color:#dff5e6;font-size:14px}
.ps-b{min-height:44px;padding:0 18px;border:0;border-radius:999px;background:#F2C14E;color:#3A2E0A;font-weight:800;font-size:15px;font-family:inherit;cursor:pointer}.ps-todo{display:block;width:100%;min-height:48px;margin-top:12px}
.ps-gr{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:12px}
.ps-c{position:relative;min-height:76px;border:0;border-radius:14px;background:#16233A;color:#F2F4FA;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:14px 3px 5px;font-family:inherit;cursor:pointer}
.ps-c i{position:absolute;left:7px;top:5px;font-style:normal;font-weight:800;font-size:11px;color:#A9B6CD}.ps-c .e{font-size:25px;line-height:1.15}.ps-c small{font-size:11px;font-weight:700;line-height:1.1;text-align:center;color:#C9D3E6;min-height:12px}
.ps-c u{position:absolute;right:8px;top:8px;width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 2px #0E1626}
.ps-c.gr{box-shadow:inset 0 0 0 2px #B79CFF}.ps-c.lejos .e{opacity:.62}.ps-c.ok{background:#2c5a3f;color:#dff5e6}.ps-c.ok .e{font-size:22px}.ps-c.ok i{color:#bfe8cf}
.ps-c.listo{background:#F2C14E;color:#3A2E0A}.ps-c.listo i,.ps-c.listo small{color:#3A2E0A}.ps-c.sel{outline:2px solid #F2F4FA;outline-offset:1px}
.ps-det{display:flex;align-items:center;gap:11px;margin-top:10px;padding:10px 12px;border-radius:16px;background:#16233A}.ps-det.listo{box-shadow:inset 0 0 0 2px #F2C14E}.ps-det .e{font-size:28px}.ps-det .t{flex:1;min-width:0}.ps-det b{display:block;font-size:15.5px}.ps-det small{color:#A9B6CD;font-size:13px}
.ps-pie{margin:9px 2px 0;color:#A9B6CD;font-size:13px}
.ps-como{display:grid;grid-template-columns:1fr auto;gap:5px 10px;margin-top:12px;padding:12px 14px;border-radius:16px;background:#131d30;font-size:14px}.ps-como b{grid-column:1/-1;font-size:15px}.ps-como em{font-style:normal;font-weight:800;color:#F2C14E;text-align:right}.ps-como small{grid-column:1/-1;color:#A9B6CD;font-size:12.5px;margin-top:3px}
.ps-tj{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:9px 12px 9px 14px;border:0;border-radius:20px;background:#111A2B;color:#F2F4FA;box-shadow:inset 0 0 0 1px rgba(242,193,78,.3);font-family:inherit;cursor:pointer}.ps-tj.listo{box-shadow:inset 0 0 0 2px #F2C14E}
.ps-tj .e{font-size:26px}.ps-tj .t{flex:1;min-width:0}.ps-tj b{display:flex;justify-content:space-between;gap:8px;font-size:15.5px;line-height:1.15;margin-bottom:7px}.ps-tj b em{font-style:normal;font-weight:700;color:#A9B6CD;font-size:13.5px;white-space:nowrap}.ps-tj .ps-bar{height:8px}.ps-tj small{display:block;color:#A9B6CD;font-size:12.5px;margin-top:5px}.ps-tj small:empty{display:none}
.ps-ver{flex:none;display:flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;background:#F2C14E;color:#3A2E0A;font-weight:800;font-size:15px}
.ps-fila{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;text-align:left;margin:2px 0 8px;padding:8px 12px;border:0;border-radius:14px;background:rgba(183,156,255,.14);box-shadow:inset 0 0 0 1px rgba(183,156,255,.5);color:inherit;font:inherit;cursor:pointer}.ps-fila>span:first-child{font-size:24px}.ps-fila b{display:block;font-weight:700}.ps-fila small{font-size:13px;opacity:.8}`;
  window.BLQ_PASE={estado,sumar,cobrar,cobrarTodo,abrir,tarjeta,tarjetaHtml,entregas,titulos,premiosDe,hoy,mes,apagado,PTS};
  function arr(){try{cerrarViejos();}catch(_){}
    try{filaMenu();const p=document.getElementById('side-panel');if(p)new MutationObserver(()=>filaMenu()).observe(p,{childList:true});}catch(_){}}
  addEventListener('bloques-sync',()=>{try{pintar();}catch(_){}});
  document.addEventListener('click',e=>{try{if(e.target&&e.target.closest&&e.target.closest('[data-ps-abrir]'))abrir();}catch(_){}});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(arr,0));else setTimeout(arr,0);
})();

/* ───────── v110 · Pagos: lo que sumás jugando va a la tabla de tu pago ─────────
   Sólo si estás en un pago (la estancia deja su id en «bloques-pago-id»). Se junta en el teléfono y se manda de a
   poco (como mucho una vez cada 3 minutos); el tope del día lo pone la planilla. Llave: «bloques-pago»='0'. */
(function(){
  'use strict';
  if(window.BLQ_PAGO)return;
  const LB_DEF='https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec';
  const g=k=>{try{return localStorage.getItem(k);}catch(_){return null;}},p=(k,v)=>{try{localStorage.setItem(k,v);}catch(_){}},q=k=>{try{localStorage.removeItem(k);}catch(_){}};
  const KP='bloques-pago-pend',KI='bloques-pago-id',KT='bloques-pago-env',TOPE=200,CADA=3*60e3;
  const apagado=()=>g('bloques-pago')==='0';
  const cuenta=()=>{try{const a=JSON.parse(g('bloques-acct-v1')||'null');return a&&a.usuario&&a.token?a:null;}catch(_){return null;}};
  const hoy=()=>{try{return new Date(Date.now()-3*3600e3).toISOString().slice(0,10);}catch(_){return '';}};
  function pend(){try{const o=JSON.parse(g(KP)||'null');return o&&o.d===hoy()?Math.max(0,+o.n||0):0;}catch(_){return 0;}}
  // v113: los mismos puntos van también a la liga semanal (planilla 40, acción «puntosSem»). Con una planilla anterior se usa «pagoPuntos».
  const ligaOn=()=>!!cuenta()&&g('bloques-liga')!=='0'&&g('bloques-sem-viejo')!==hoy();
  function sumar(n){if(apagado()||!(g(KI)||ligaOn())||!(n>0))return 0;const v=Math.min(TOPE,pend()+Math.floor(n));p(KP,JSON.stringify({d:hoy(),n:v}));setTimeout(()=>enviar(),12000);return v;}
  let enviando=false;
  async function enviar(forzar){
    const a=cuenta(),n=pend();if(apagado()||enviando||!a||!(g(KI)||ligaOn())||!n||navigator.onLine===false)return 'no';
    const t=Date.now(),u=+g(KT)||0;if(!forzar&&t-u<CADA)return 'espera';
    enviando=true;p(KT,String(t));let j=null;
    const pedir=async accion=>{try{const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),15000);
      try{const r=await fetch(g('bloques-lb-url-v1')||LB_DEF,{method:'POST',body:JSON.stringify({accion,usuario:a.usuario,token:a.token,n}),headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',signal:ctl.signal,redirect:'follow'});return await r.json();}
      finally{clearTimeout(to);}
    }catch(_){return null;}};
    const vieja=x=>!!(x&&/desconocida/i.test(String(x.error||'')));
    if(ligaOn()){j=await pedir('puntosSem');if(vieja(j)){p('bloques-sem-viejo',hoy());j=g(KI)?await pedir('pagoPuntos'):{error:'Acción desconocida.'};}
      else if(j&&j.ok&&j.liga)try{dispatchEvent(new CustomEvent('blq-liga',{detail:j.liga}));}catch(_){}}
    else j=await pedir('pagoPuntos');
    enviando=false;
    if(j&&j.ok){const queda=Math.max(0,pend()-n);if(queda)p(KP,JSON.stringify({d:hoy(),n:queda}));else q(KP);
      if(!j.pago)q(KI);
      try{dispatchEvent(new CustomEvent('blq-pago',{detail:{sumo:j.sumo||0,pago:j.pago||null}}));}catch(_){}
      return 'ok';}
    if(j&&/desconocida/i.test(String(j.error||''))){q(KI);q(KP);}   // planilla anterior: no hay pagos
    return 'error';
  }
  let ult=0;
  addEventListener('blq-fin',e=>{const t=Date.now();if(t-ult<4000)return;ult=t;try{if(/auto/i.test(location.hash||''))return;sumar(e.detail&&e.detail.res==='gane'?30:20);}catch(_){}});
  addEventListener('blq-pase',e=>{try{const d=e.detail||{};if(['tarea','jornada','cofre'].includes(d.tipo))sumar(d.suma||0);}catch(_){}});
  const arr=()=>{setTimeout(()=>enviar(),10000);setInterval(()=>{if(!document.hidden)enviar();},5*60e3);};
  if(document.readyState==='complete')arr();else addEventListener('load',arr,{once:true});
  window.BLQ_PAGO={sumar,enviar,pend,apagado,poner:id=>{if(id)p(KI,String(id));else{q(KI);q(KP);}},id:()=>g(KI)||''};
})();

/* ───────── v113 · Liga semanal (BLQ_LIGA) ─────────
   Una liga general en grupos de hasta 20: siete divisiones, se suma jugando a cualquier juego (los puntos los manda
   BLQ_PAGO con «puntosSem»). Acá: traer mi grupo, la hoja con la tabla, la tarjeta del Inicio y el cobro del premio de la
   semana que cerró (una vez; lo anota la planilla). Planilla 40; con una anterior no aparece nada. Llave: «bloques-liga»='0'. */
(function(){
  'use strict';
  if(window.BLQ_LIGA)return;
  const LB_DEF='https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec';
  const g=k=>{try{return localStorage.getItem(k);}catch(_){return null;}},p=(k,v)=>{try{localStorage.setItem(k,v);}catch(_){}};
  const esc=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const fmt=n=>Math.floor(Number(n)||0).toLocaleString('es-AR');
  const cuenta=()=>{try{const a=JSON.parse(g('bloques-acct-v1')||'null');return a&&a.usuario&&a.token?a:null;}catch(_){return null;}};
  const hoy=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,10);
  const on=()=>!!cuenta()&&g('bloques-liga')!=='0'&&g('bloques-sem-viejo')!==hoy();
  const ICO=['🥉','🥈','🥇','💠','💎','👑','🌟'];
  let D=null,AT=0,trayendo=null,cobrando=false;
  async function pedir(accion){const a=cuenta();if(!a)return null;const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),15000);
    try{const r=await fetch(g('bloques-lb-url-v1')||LB_DEF,{method:'POST',body:JSON.stringify({accion,usuario:a.usuario,token:a.token}),headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',signal:ctl.signal,redirect:'follow'});return await r.json();}
    catch(_){return null;}finally{clearTimeout(to);}}
  function traer(force){if(!on()||navigator.onLine===false)return Promise.resolve(D);if(!force&&D&&Date.now()-AT<90000)return Promise.resolve(D);if(trayendo)return trayendo;
    // entre páginas se guarda 3 minutos, para no preguntarle a la planilla en cada apertura
    if(!force)try{const c=JSON.parse(sessionStorage.getItem('bloques-liga-c')||'null');if(c&&c.u===cuenta().usuario&&Date.now()-c.t<180000&&c.j&&!c.j.premio){D=c.j;AT=c.t;try{dispatchEvent(new CustomEvent('blq-liga-datos'));}catch(_){}return Promise.resolve(D);}}catch(_){}
    trayendo=(async()=>{const j=await pedir('ligaSem');
      if(j&&/desconocida/i.test(String(j.error||''))){p('bloques-sem-viejo',hoy());D=null;}
      else if(j&&j.ok&&j.liga){D=j;AT=Date.now();try{sessionStorage.setItem('bloques-liga-c',JSON.stringify({u:cuenta().usuario,t:AT,j}));}catch(_){}if(j.premio&&!j.premio.c)cobrar();}
      trayendo=null;try{dispatchEvent(new CustomEvent('blq-liga-datos'));}catch(_){}pintarSiAbierta();return D;})();
    return trayendo;}
  const movTxt=(pv,nom)=>pv.mov>0?`subís a ${nom}`:pv.mov<0?`bajás a ${nom}`:'seguís en '+nom;
  async function cobrar(){if(cobrando)return;cobrando=true;
    try{const j=await pedir('ligaSemCobrar');if(j&&j.ok&&!j.ya){const pv=j.premio||{};if(j.oro>0)try{window.ORO&&ORO.ganar&&ORO.ganar(j.oro,'Liga semanal · '+pv.puesto+'.º puesto',true);}catch(_){}
        if(D)D.premio=null;aviso(pv,j);}}catch(_){}finally{cobrando=false;}}
  function aviso(pv,j){try{css();const a=document.createElement('button');a.type='button';a.className='lg-aviso';a.setAttribute('data-sin-ico','');
      a.innerHTML=`<span class="e" aria-hidden="true">${pv.mov>0?'⬆️':pv.mov<0?'⬇️':'🏁'}</span><span><b>Liga: ${pv.puesto}.º de ${pv.n} · ${esc(movTxt(pv,j.nombre||''))}</b><small>La semana pasada sumaste ${fmt(pv.p)} puntos${j.oro>0?' · +'+j.oro+' de oro':''}</small></span>`;
      a.onclick=()=>{a.remove();abrir();};document.body.appendChild(a);requestAnimationFrame(()=>a.classList.add('on'));setTimeout(()=>{a.classList.remove('on');setTimeout(()=>a.remove(),400);},7000);}catch(_){}}
  const diaTxt=f=>{try{const d=new Date(f+'T12:00:00Z');return ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][d.getUTCDay()]+' '+d.getUTCDate();}catch(_){return '';}};
  function html(){const a=cuenta();if(!a)return '<div class="lg-cab"><div class="e">🏆</div><h2>Liga semanal</h2><p>Para jugar la liga necesitás tu cuenta de BloqueAR.</p></div>';
    if(!D)return '<div class="lg-cab"><div class="e">🏆</div><h2>Liga semanal</h2><p>'+(on()?'Cargando…':'La liga todavía no está disponible.')+'</p></div>';
    const L=D.liga,n=L.grupo.length,me=a.usuario.toLowerCase();
    const filas=L.grupo.map((x,i)=>{const z=i<L.sube&&x.p>0?' su':L.baja&&i>=n-L.baja?' ba':'';return `<div class="lg-f${z}${x.u.toLowerCase()===me?' yo':''}" role="listitem"><span class="lg-n">${i+1}</span><span class="lg-a" style="background:${esc(x.c)}33" aria-hidden="true">${esc(x.a)}</span><b>${esc(x.u)}</b><span class="lg-p">${fmt(x.p)}</span></div>`;}).join('');
    const pv=D.anterior;
    return `<div class="lg-cab"><div class="e" aria-hidden="true">${ICO[L.div]||'🏆'}</div><h2>Liga ${esc(L.nombre)}</h2><p>${n?`Cierra el ${esc(diaTxt(L.cierra))} · grupo de ${n}${n<L.max?' (entran hasta '+L.max+')':''}`:`La semana cierra el ${esc(diaTxt(L.cierra))}`}</p></div>
      <div class="lg-yo"><div><small>TU PUESTO</small><b>${L.puesto?L.puesto+'.º':'—'}</b></div><div><small>PUNTOS</small><b>${fmt(L.puntos)}</b></div><div><small>HOY</small><b>${fmt(L.hoy)} de ${fmt(L.tope)}</b></div></div>
      <div class="lg-divs" aria-label="Divisiones">${L.divs.map((d,i)=>`<span class="${i===L.div?'on':''}" title="${esc(d)}">${ICO[i]}</span>`).join('')}</div>
      ${n?`<div class="lg-l" role="list">${filas}</div>`:'<p class="lg-vacio">Todavía no sumaste esta semana. <b>Terminá una partida de cualquier juego</b> y entrás a un grupo de tu división.</p>'}
      <p class="lg-pie">${L.sube?`<i class="su"></i> Suben los ${L.sube} primeros${L.div+1<L.divs.length?' a '+esc(L.divs[L.div+1]):''} (hay que haber sumado algo).`:'Estás en la división más alta.'} ${L.baja?`<i class="ba"></i> Bajan los ${L.baja} últimos.`:L.div>0&&n<6?'Con menos de 6 en el grupo no baja nadie.':''}</p>
      <p class="lg-pie">Se suma jugando a cualquier juego (20 por partida, 30 si ganás) y con las tareas de tu estancia, hasta ${fmt(L.tope)} por día. Premio del grupo: ${L.oro[0]}, ${L.oro[1]} y ${L.oro[2]} de oro para los tres primeros.</p>
      ${pv?`<p class="lg-pie">La semana pasada: ${pv.puesto}.º de ${pv.n} en ${esc(L.divs[pv.div])}, con ${fmt(pv.p)} puntos${pv.mov>0?' (subiste)':pv.mov<0?' (bajaste)':''}.</p>`:''}`;}
  let HOJA=null;
  function pintarSiAbierta(){if(HOJA&&HOJA.isConnected){const c=HOJA.querySelector('.lg-cu');if(c)c.innerHTML=html();}}
  function abrir(){css();if(HOJA&&HOJA.isConnected)return;HOJA=document.createElement('div');HOJA.className='lg-hoja';HOJA.setAttribute('role','dialog');HOJA.setAttribute('aria-label','Liga semanal');
    HOJA.innerHTML='<div class="lg-pan"><button type="button" class="lg-x" aria-label="Cerrar" data-sin-ico>✕</button><div class="lg-cu"></div></div>';HOJA.querySelector('.lg-cu').innerHTML=html();
    const cerrar=()=>{HOJA&&HOJA.remove();HOJA=null;};HOJA.addEventListener('click',e=>{if(e.target===HOJA||e.target.closest('.lg-x'))cerrar();});
    document.body.appendChild(HOJA);try{HOJA.querySelector('.lg-x').focus({preventScroll:true});}catch(_){}traer(true);}
  // La tarjeta (Inicio): un botón que abre la hoja
  function tarjeta(el){if(!el)return;if(!on()||!D){el.hidden=true;return;}css();const L=D.liga;
    const s2=L.puesto?`${L.puesto}.º de ${L.grupo.length} · ${fmt(L.puntos)} puntos${L.sube&&L.puesto<=L.sube?' · en zona de ascenso':L.baja&&L.puesto>L.grupo.length-L.baja?' · en zona de descenso':''}`:'Jugá cualquier juego para sumar esta semana';
    el.className='lg-tj';el.setAttribute('data-sin-ico','');el.innerHTML=`<span class="e" aria-hidden="true">${ICO[L.div]||'🏆'}</span><span><b>Liga ${esc(L.nombre)}</b><small>${s2}</small></span>`;el.setAttribute('aria-label','Liga '+L.nombre+'. '+s2);el.hidden=false;el.onclick=abrir;}
  let css0=false;
  function css(){if(css0)return;css0=true;const st=document.createElement('style');st.id='lg113-css';st.textContent=CSS;(document.head||document.documentElement).appendChild(st);}
  const CSS=`.lg-hoja{position:fixed;inset:0;z-index:2147481000;background:rgba(5,8,14,.72);display:flex;align-items:flex-end;justify-content:center}
.lg-pan{position:relative;width:min(460px,100%);max-height:94%;overflow:auto;background:#0E1626;color:#F2F4FA;border-radius:28px 28px 0 0;padding:8px 16px calc(18px + env(safe-area-inset-bottom));font:15px/1.35 var(--f-texto,system-ui);animation:lgSube .3s cubic-bezier(.2,.9,.3,1) both}
@media (min-width:700px){.lg-hoja{align-items:center}.lg-pan{border-radius:28px}}@keyframes lgSube{from{transform:translateY(40px);opacity:0}}
.lg-x{position:absolute;right:10px;top:10px;width:44px;height:44px;border-radius:50%;border:0;background:#1F2F4A;color:#F2F4FA;font-size:16px;cursor:pointer}
.lg-cab{text-align:center;padding:10px 44px 4px}.lg-cab .e{font-size:40px;line-height:1.1}.lg-cab h2{font:800 24px/1.15 var(--f-titulo,system-ui);margin:2px 0;color:#F2F4FA}.lg-cab p{margin:0;color:#A9B6CD;font-size:14px}
.lg-yo{display:flex;gap:8px;margin:12px 0 8px}.lg-yo div{flex:1;background:#16233A;border-radius:14px;padding:9px 6px;text-align:center}.lg-yo small{display:block;color:#F2C14E;font:800 11px/1 var(--f-texto,system-ui);letter-spacing:.06em}.lg-yo b{display:block;font-size:17px;margin-top:4px}
.lg-divs{display:flex;justify-content:center;gap:6px;margin:0 0 10px}.lg-divs span{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#16233A;font-size:17px;opacity:.45}.lg-divs span.on{opacity:1;box-shadow:0 0 0 2px #F2C14E}
.lg-f{display:grid;grid-template-columns:26px 34px 1fr auto;align-items:center;gap:8px;min-height:44px;padding:4px 10px;border-radius:12px;font-size:15px}.lg-f+.lg-f{margin-top:3px}
.lg-f.su{background:rgba(63,122,87,.28)}.lg-f.ba{background:rgba(224,86,91,.2)}.lg-f.yo{box-shadow:inset 0 0 0 2px #F2C14E}
.lg-n{text-align:center;font-weight:800;color:#A9B6CD}.lg-a{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-size:17px}.lg-f b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}.lg-p{font-weight:800}
.lg-vacio{margin:6px 0;background:#16233A;border-radius:14px;padding:14px;text-align:center;color:#C9D6EA}.lg-vacio b{color:#F2F4FA}
.lg-pie{margin:10px 2px 0;color:#A9B6CD;font-size:13px}.lg-pie i{display:inline-block;width:10px;height:10px;border-radius:3px;vertical-align:middle;margin-right:2px}.lg-pie i.su{background:#3f7a57}.lg-pie i.ba{background:#E0565B}
button.lg-aviso{min-height:48px!important;height:auto!important}   /* en el Inicio, la zona de avisos (html.zn-on) les pone su letra compacta a todos los avisos: se respeta */
.lg-aviso{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 62px);transform:translate(-50%,-20px);opacity:0;z-index:2147482000;display:flex;align-items:center;gap:10px;max-width:min(92vw,420px);text-align:left;padding:10px 16px 10px 12px;border:0;border-radius:18px;background:#16233A;color:#F2F4FA;box-shadow:0 0 0 2px #F2C14E,0 10px 30px rgba(0,0,0,.5);font:16px/1.25 var(--f-texto,system-ui);transition:transform .3s,opacity .3s;cursor:pointer}
.lg-aviso.on{transform:translate(-50%,0);opacity:1}.lg-aviso .e{font-size:28px}.lg-aviso b{display:block;font-weight:800}.lg-aviso small{font-size:13px;color:#A9B6CD}
.lg-tj{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;margin:12px 0 0;padding:10px 14px;border:0;border-radius:20px;background:#16233A;box-shadow:inset 0 0 0 1.5px rgba(242,193,78,.55);color:#F2F4FA;text-align:left;font:inherit;cursor:pointer}.lg-tj[hidden]{display:none}.lg-tj .e{font-size:28px;flex:none}.lg-tj b{display:block;font-size:17px;font-weight:800}.lg-tj small{display:block;font-size:13px;color:#C9D6EA}`;
  addEventListener('blq-liga',e=>{try{const d=e.detail;if(D&&d){D.liga.puntos=d.puntos;D.liga.hoy=d.hoy;AT=0;}sessionStorage.removeItem('bloques-liga-c');}catch(_){}});
  window.BLQ_LIGA={traer,abrir,tarjeta,on,datos:()=>D,cobrar,css};
})();

/* ───────── v114 · Torneo del fin de semana (BLQ_TORNEO) ─────────
   Un torneo por semana de un juego que rota (TrucAR, BloqueAR, AjedrezAR), en cuadros de 8. Inscripción de lunes a jueves;
   cuartos el viernes, semis el sábado y final el domingo. Nadie juega en vivo contra su rival: en el día de la ronda cuentan
   las 3 mejores partidas de cada uno en ese juego contra la compu (la experiencia que da cada partida, que avisa RANGOS con
   'blq-premio') y pasa el que suma más. Planilla 41; con una anterior no aparece nada. Llave: «bloques-torneo»='0'. */
(function(){
  'use strict';
  if(window.BLQ_TORNEO)return;
  const LB_DEF='https://script.google.com/macros/s/AKfycbxSxfHSE3gMATJnPGXKEfyC3h2votf8IJBqdVsHfnllm_7Igsoh1lFqlfUJoW7s0lqy/exec';
  const g=k=>{try{return localStorage.getItem(k);}catch(_){return null;}},p=(k,v)=>{try{localStorage.setItem(k,v);}catch(_){}};
  const esc=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const fmt=n=>Math.floor(Number(n)||0).toLocaleString('es-AR');
  const cuenta=()=>{try{const a=JSON.parse(g('bloques-acct-v1')||'null');return a&&a.usuario&&a.token?a:null;}catch(_){return null;}};
  // hoy en hora argentina (para probar otra fecha: localStorage 'bloques-torneo-hoy' = 'AAAA-MM-DD')
  const hoy=()=>{const f=g('bloques-torneo-hoy');return f&&/^\d{4}-\d{2}-\d{2}$/.test(f)?f:new Date(Date.now()-3*3600e3).toISOString().slice(0,10);};
  const on=()=>!!cuenta()&&g('bloques-torneo')!=='0'&&g('bloques-torneo-viejo')!==hoy();
  const pagina=()=>{try{const x=(location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')||'index';return x==='index'?'bloquear':x;}catch(_){return '';}};
  const NOM={truco:'TrucAR',bloquear:'BloqueAR',ajedrez:'AjedrezAR'},HREF={truco:'truco.html',bloquear:'./#bloquear',ajedrez:'ajedrez.html'},RON=['','Cuartos','Semifinal','Final'],PUE={1:'campeón',2:'finalista',4:'semifinalista',8:'cuartos'};
  const KC='bloques-torneo-c',KX='bloques-torneo-xp';
  let D=null,AT=0,trayendo=null,mandando=false;
  async function pedir(accion,mas){const a=cuenta();if(!a)return null;const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),15000);
    try{const r=await fetch(g('bloques-lb-url-v1')||LB_DEF,{method:'POST',body:JSON.stringify(Object.assign({accion,usuario:a.usuario,token:a.token},mas||{})),headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',signal:ctl.signal,redirect:'follow'});return await r.json();}
    catch(_){return null;}finally{clearTimeout(to);}}
  function tomar(j){if(!j||!j.ok||!j.torneo)return;D=Object.assign(D&&j.anterior===undefined?{anterior:D.anterior}:{},j);if(j.anterior===undefined&&D.anterior===undefined)D.anterior=null;AT=Date.now();
    try{p(KC,JSON.stringify({u:cuenta().usuario,t:AT,j:D}));}catch(_){}
    if(D.anterior&&!D.anterior.c)premio(D.anterior);
    try{dispatchEvent(new CustomEvent('blq-torneo-datos'));}catch(_){}pintarSiAbierta();}
  function traer(force){if(!on()||navigator.onLine===false)return Promise.resolve(D);if(!force&&D&&Date.now()-AT<600000)return Promise.resolve(D);if(trayendo)return trayendo;
    if(!force)try{const c=JSON.parse(g(KC)||'null');if(c&&c.u===cuenta().usuario&&Date.now()-c.t<600000&&c.j&&c.j.torneo&&c.j.torneo.dias&&hoy()<=c.j.torneo.dias.r3&&hoyFase(c.j.torneo)===c.j.torneo.fase){D=c.j;AT=c.t;try{dispatchEvent(new CustomEvent('blq-torneo-datos'));}catch(_){}return Promise.resolve(D);}}catch(_){}
    trayendo=(async()=>{const j=await pedir('torneo');if(j&&/desconocida/i.test(String(j.error||''))){p('bloques-torneo-viejo',hoy());D=null;try{dispatchEvent(new CustomEvent('blq-torneo-datos'));}catch(_){}}else tomar(j);trayendo=null;return D;})();
    return trayendo;}
  const hoyFase=t=>{const h=hoy(),d=t.dias;return h<=d.insc?'insc':h===d.r1?'r1':h===d.r2?'r2':h===d.r3?'r3':'fin';};
  // premio del torneo pasado: una sola vez (clave de oro por semana y puesto); al campeón, además, un podio para su estancia
  let cobrando=false;
  async function premio(pr0){if(cobrando||!window.ORO||!ORO.torneoPuesto)return;cobrando=true;
    try{const j=await pedir('torneoCobrar');if(D&&D.anterior)D.anterior.c=1;try{p(KC,JSON.stringify({u:cuenta().usuario,t:AT,j:D}));}catch(_){}
      if(!j||!j.ok||j.ya||!j.premio)return;const pr=j.premio,n=ORO.torneoPuesto(pr);if(!(n>0))return;
      if(pr.puesto===1)try{const Q=JSON.parse(g('estancia-premios')||'[]'),L=Array.isArray(Q)?Q:[];L.push({de:'Torneo de '+(NOM[pr.juego]||pr.juego)+' · campeón',trigo:0,pesos:0,obj:['podio'],t:Date.now()});p('estancia-premios',JSON.stringify(L.slice(-40)));}catch(_){}
      aviso(pr.puesto===1?'🏆':'🎖️',`Torneo de ${NOM[pr.juego]||pr.juego}: ${pr.puesto===1?'¡campeón!':pr.puesto===2?'finalista':pr.puesto===4?'llegaste a semifinales':'jugaste los cuartos'}`,`+${n} de oro${pr.puesto===1?' y un Podio para tu estancia':''}`);}catch(_){}finally{cobrando=false;}}
  function aviso(e,b,s2){try{css();const a=document.createElement('button');a.type='button';a.className='lg-aviso tn-aviso';a.setAttribute('data-sin-ico','');try{window.BLQ_LIGA&&BLQ_LIGA.css&&BLQ_LIGA.css();}catch(_){}
      a.innerHTML=`<span class="e" aria-hidden="true">${e}</span><span><b>${esc(b)}</b><small>${esc(s2)}</small></span>`;a.onclick=()=>{a.remove();abrir();};document.body.appendChild(a);requestAnimationFrame(()=>a.classList.add('on'));setTimeout(()=>{a.classList.remove('on');setTimeout(()=>a.remove(),400);},6500);}catch(_){}}
  // ── mis puntos de la ronda: la suma de mis 3 mejores partidas de hoy en el juego del torneo, contra la compu ──
  function puntosLocales(t){try{const o=JSON.parse(g(KX)||'null'),k=t.semana+':'+t.ronda;return o&&o.k===k&&Array.isArray(o.l)?o:{k,l:[]};}catch(_){return {k:t.semana+':'+t.ronda,l:[]};}}
  const suma=l=>l.slice().sort((a,b)=>b-a).slice(0,3).reduce((a,b)=>a+b,0);
  async function partida(d){try{if(!on()||!d||!(d.xp>0)||!NOM[pagina()])return;if(!D)await traer(false);const t=D&&D.torneo;if(!t||!t.ronda||!t.vivo||hoyFase(t)!==t.fase)return;
      const inf=d.info||{};if((inf.j||pagina())!==t.juego||pagina()!==t.juego)return;if(inf.rival==='p'||inf.esf===false)return;if(/auto/i.test(location.hash||''))return;
      const o=puntosLocales(t);o.l.push(Math.min(200,Math.round(d.xp)));o.l=o.l.sort((a,b)=>b-a).slice(0,3);p(KX,JSON.stringify(o));
      const s=suma(o.l);if(t.cruce&&s<=t.cruce.mio)return;mandar(s);}catch(_){}}
  async function mandar(s){if(mandando)return;mandando=true;try{const j=await pedir('torneoPuntos',{p:s});if(j&&j.ok){tomar(j);const c=D.torneo.cruce;if(c)aviso('🏆',`${RON[D.torneo.ronda]} del torneo: llevás ${fmt(c.mio)}`,c.rival?`${c.rival.u} lleva ${fmt(c.suyo)}. Cuentan tus 3 mejores partidas de hoy.`:'Tenés pase libre en esta ronda.');}}catch(_){}finally{mandando=false;}}
  addEventListener('blq-premio',e=>{partida(e.detail);});
  async function anotar(salir){const j=await pedir('torneoAnotar',salir?{salir:1}:null);if(j&&j.ok)tomar(j);else if(j&&j.error)aviso('⚠️','Torneo',j.error);return j;}
  // ── la hoja ──
  const diaN=f=>{try{const d=new Date(f+'T12:00:00Z');return ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][d.getUTCDay()];}catch(_){return '';}};
  function cuadroHtml(t){const c=t.cuadro;if(!c)return '';const me=cuenta().usuario.toLowerCase(),P=c.pts||{};
    const jug=(x,k,gana)=>x?`<div class="tn-j${x.u.toLowerCase()===me?' yo':''}${gana&&gana.u===x.u?' ga':''}"><span aria-hidden="true">${esc(x.a)}</span><b>${esc(x.u)}</b><i>${P[x.u]?fmt(P[x.u][k-1]):''}</i></div>`:`<div class="tn-j li"><span aria-hidden="true">·</span><b>Pase libre</b><i></i></div>`;
    const col=(tit,L,k,W)=>{let h='';for(let i=0;i<L.length;i+=2){const w=W&&W[i/2];h+=`<div class="tn-x">${jug(L[i],k,w)}${jug(L[i+1],k,w)}</div>`;}return `<div class="tn-col"><small>${tit}</small>${h}</div>`;};
    const pend=n=>Array.from({length:n},()=>null);
    return `<div class="tn-cu" role="group" aria-label="El cuadro">${col('CUARTOS',c.lugares,1,c.w1.length?c.w1:null)}${col('SEMIS',c.w1.length?c.w1:pend(4),2,c.w2.length?c.w2:null).replace(/Pase libre/g,c.w1.length?'Pase libre':'—')}${col('FINAL',c.w2.length?c.w2:pend(2),3,c.w3.length?c.w3:null).replace(/Pase libre/g,c.w2.length?'Pase libre':'—')}</div>${c.w3.length&&c.w3[0]?`<p class="tn-camp">🏆 Campeón del cuadro: <b>${esc(c.w3[0].u)}</b></p>`:''}`;}
  function html(){const a=cuenta();if(!a)return '<div class="lg-cab"><div class="e">🏆</div><h2>Torneo del fin de semana</h2><p>Para jugar el torneo necesitás tu cuenta de BloqueAR.</p></div>';
    if(!D)return '<div class="lg-cab"><div class="e">🏆</div><h2>Torneo del fin de semana</h2><p>'+(on()?'Cargando…':'El torneo todavía no está disponible.')+'</p></div>';
    const t=D.torneo,nj=NOM[t.juego]||t.juego,F=[['insc','Anotarse','hasta el jueves'],['r1','Cuartos','viernes'],['r2','Semis','sábado'],['r3','Final','domingo']];
    let cuerpo='';
    if(t.fase==='insc')cuerpo=`<div class="tn-caja"><b>${t.anotado?'Estás anotado ✓':'Inscripción abierta'}</b><span>${t.inscriptos===1?'Hay 1 anotado':'Hay '+t.inscriptos+' anotados'}. El viernes se arman los cuadros de 8 y empiezan los cuartos.</span>
        <button type="button" class="tn-go${t.anotado?' no':''}" id="tn-anotar" data-sin-ico>${t.anotado?'Borrarme del torneo':'Anotarme'}</button></div>`;
    else if(t.desierto)cuerpo=`<div class="tn-caja"><b>Esta semana no hubo torneo</b><span>Hacían falta al menos 2 anotados. El lunes abre la inscripción del próximo.</span></div>`;
    else if(!t.cuadro)cuerpo=`<div class="tn-caja"><b>El torneo ya empezó</b><span>${t.anotado?'':'No te anotaste esta vez. '}El lunes abre la inscripción del próximo.</span></div>`;
    else{const c=t.cruce;
      cuerpo=(t.vivo&&c?`<div class="tn-caja on"><small>HOY · ${RON[t.ronda].toUpperCase()}</small><b>${c.rival?'Contra '+esc(c.rival.u):'Tenés pase libre'}</b>
          ${c.rival?`<div class="tn-vs"><span>Vos <b>${fmt(c.mio)}</b></span><span>${esc(c.rival.u)} <b>${fmt(c.suyo)}</b></span></div>`:''}
          <span>Cuentan tus 3 mejores partidas de hoy de ${nj} contra la compu. A la medianoche pasa el que sumó más.</span>
          ${t.juego==='bloquear'?'<span>🧱 Mismas piezas: tu partida 1, 2, 3… de cada modo trae las mismas piezas que la partida 1, 2, 3… de tu rival.</span>':''}
          ${pagina()===t.juego?'':`<a class="tn-go" href="${HREF[t.juego]}">Jugar ${nj}</a>`}</div>`
        :`<div class="tn-caja"><b>Quedaste afuera</b><span>Podés seguir el cuadro acá. El lunes abre la inscripción del próximo torneo.</span></div>`)+cuadroHtml(t);}
    const pr=D.anterior;
    return `<div class="lg-cab"><div class="e" aria-hidden="true">🏆</div><h2>Torneo de ${nj}</h2><p>Del fin de semana · cuadros de 8 · cada uno juega cuando puede</p></div>
      <div class="tn-fa">${F.map(f=>`<div class="${t.fase===f[0]?'on':''}"><b>${f[1]}</b><small>${f[2]}</small></div>`).join('')}</div>${cuerpo}
      <p class="lg-pie">No hace falta coincidir con tu rival: cada uno juega sus partidas de ${nj} contra la compu el día de la ronda, y gana el cruce el que suma más con sus 3 mejores. Si empatan, pasa el que llegó primero.</p>
      <p class="lg-pie">Premios: campeón ${t.oro[1]} de oro, un Podio para su estancia y el título «Campeón de torneo»; finalista ${t.oro[2]}; semifinalistas ${t.oro[4]}; por jugar los cuartos, ${t.oro[8]}.</p>
      ${pr?`<p class="lg-pie">Torneo pasado (${NOM[pr.juego]||pr.juego}): ${pr.puesto===1?'saliste campeón':pr.puesto===2?'fuiste finalista':pr.puesto===4?'llegaste a semifinales':'jugaste los cuartos'}.</p>`:''}`;}
  let HOJA=null;
  function wire(){const b=HOJA&&HOJA.querySelector('#tn-anotar');if(b)b.onclick=async()=>{b.disabled=true;await anotar(!!(D&&D.torneo.anotado));};}
  function pintarSiAbierta(){if(HOJA&&HOJA.isConnected){const c=HOJA.querySelector('.lg-cu');if(c){c.innerHTML=html();wire();}}}
  function abrir(){css();if(HOJA&&HOJA.isConnected)return;HOJA=document.createElement('div');HOJA.className='lg-hoja tn-hoja';HOJA.setAttribute('role','dialog');HOJA.setAttribute('aria-label','Torneo del fin de semana');
    HOJA.innerHTML='<div class="lg-pan"><button type="button" class="lg-x" aria-label="Cerrar" data-sin-ico>✕</button><div class="lg-cu"></div></div>';HOJA.querySelector('.lg-cu').innerHTML=html();wire();
    const cerrar=()=>{HOJA&&HOJA.remove();HOJA=null;};HOJA.addEventListener('click',e=>{if(e.target===HOJA||e.target.closest('.lg-x'))cerrar();});
    document.body.appendChild(HOJA);try{HOJA.querySelector('.lg-x').focus({preventScroll:true});}catch(_){}traer(true);}
  function tarjeta(el){if(!el)return;if(!on()||!D){el.hidden=true;return;}css();const t=D.torneo,nj=NOM[t.juego]||t.juego,c=t.cruce;
    const s2=t.fase==='insc'?(t.anotado?'Estás anotado · los cuartos son el viernes':'Anotate hasta el jueves · se juega el fin de semana'):t.desierto?'Esta semana no hubo anotados suficientes':!t.cuadro?'Ya empezó · el lunes abre el próximo':t.vivo&&c?`${RON[t.ronda]} hoy · ${c.rival?'vos '+fmt(c.mio)+' – '+fmt(c.suyo)+' '+c.rival.u:'tenés pase libre'}`:'Quedaste afuera · mirá cómo sigue el cuadro';
    el.className='lg-tj tn-tj';el.setAttribute('data-sin-ico','');el.innerHTML=`<span class="e" aria-hidden="true">🏆</span><span><b>Torneo de ${nj}</b><small>${esc(s2)}</small></span>`;el.setAttribute('aria-label','Torneo de '+nj+'. '+s2);el.hidden=false;el.onclick=abrir;}
  let css0=false;
  function css(){try{window.BLQ_LIGA&&BLQ_LIGA.css&&BLQ_LIGA.css();}catch(_){}if(css0)return;css0=true;const st=document.createElement('style');st.id='tn114-css';st.textContent=CSS;(document.head||document.documentElement).appendChild(st);}
  const CSS=`.tn-fa{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:12px 0 10px}.tn-fa div{background:#16233A;border-radius:12px;padding:8px 4px;text-align:center;opacity:.6}.tn-fa div.on{opacity:1;box-shadow:inset 0 0 0 2px #F2C14E}.tn-fa b{display:block;font-size:14px}.tn-fa small{display:block;font-size:12px;color:#A9B6CD}
.tn-caja{background:#16233A;border-radius:18px;padding:12px 14px;margin:0 0 10px}.tn-caja.on{box-shadow:inset 0 0 0 2px #F2C14E}.tn-caja small{color:#F2C14E;font:800 11px/1 var(--f-texto,system-ui);letter-spacing:.06em}.tn-caja>b{display:block;font-size:17px;margin:4px 0 2px}.tn-caja>span{display:block;color:#A9B6CD;font-size:13px}
.tn-vs{display:flex;gap:8px;margin:8px 0}.tn-vs span{flex:1;background:#0E1626;border-radius:12px;padding:8px;text-align:center;font-size:13px;color:#C9D6EA;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tn-vs b{display:block;font-size:20px;color:#F2F4FA}
.tn-go{display:flex;align-items:center;justify-content:center;width:100%;min-height:46px!important;margin-top:10px;border:0;border-radius:999px;background:#F2C14E;color:#3A2E0A!important;font:800 16px/1 var(--f-texto,system-ui)!important;text-decoration:none;cursor:pointer}.tn-go.no{background:#1F2F4A;color:#F2F4FA!important}
.tn-cu{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin:0 0 6px}.tn-col{display:flex;flex-direction:column;justify-content:space-around;gap:6px;min-width:0}.tn-col>small{text-align:center;color:#A9B6CD;font:800 11px/1 var(--f-texto,system-ui);letter-spacing:.06em}
.tn-x{background:#16233A;border-radius:10px;padding:3px}.tn-j{display:grid;grid-template-columns:18px 1fr auto;gap:4px;align-items:center;min-height:26px;padding:0 5px;border-radius:7px;font-size:12px;min-width:0}.tn-j b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.tn-j i{font-style:normal;font-weight:800;font-size:12px}.tn-j.ga{background:rgba(63,122,87,.4)}.tn-j.yo b{color:#F2C14E}.tn-j.li{opacity:.5}
.tn-camp{margin:6px 0 0;text-align:center;font-size:14px}`;
  function arr(){try{if(!on())return;const pg=pagina();if(pg==='bloquear'||pg==='truco'||pg==='ajedrez')setTimeout(()=>traer(false),2200);}catch(_){}}
  if(document.readyState==='complete')arr();else addEventListener('load',arr,{once:true});
  // v118: ¿hoy se juega una ronda de ese juego y yo estoy adentro? (BloqueAR lo usa para dar las mismas piezas a los dos)
  function enRonda(juego){try{if(!on())return null;if(!D){try{const c=JSON.parse(g(KC)||'null');if(c&&c.u===cuenta().usuario&&c.j&&c.j.torneo)D=c.j;}catch(_){}}
      const t=D&&D.torneo;return t&&t.juego===juego&&t.ronda&&t.vivo&&t.cruce&&t.dias&&hoyFase(t)===t.fase?{semana:t.semana,ronda:t.ronda}:null;}catch(_){return null;}}
  window.BLQ_TORNEO={traer,abrir,tarjeta,on,datos:()=>D,anotar,partida,suma,enRonda};
})();

}catch(e){setTimeout(function(){throw e;});}
window.__BLQ_COMUN='a07a125a';
