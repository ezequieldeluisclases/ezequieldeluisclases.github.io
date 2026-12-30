import { FIREBASE, PROFE, WHATSAPP } from './config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, onSnapshot, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const DIAS_SIN_INTERNET = 14, GUARDADO = 'cancionero-copia', $ = i => document.getElementById(i);
const app = initializeApp(FIREBASE), auth = getAuth(app), db = getFirestore(app);
let yo = null, abierto = false, dejarDeMirar = null, dejarDeEsperar = null, elegido = '';

function puerta(texto, ...ver) {
  $('puerta').hidden = false; $('libro').hidden = true; $('panel').hidden = true; $('msj').textContent = texto;
  for (const b of ['entrar', 'pedir', 'wsp', 'otra', 'salir1']) $(b).hidden = !ver.includes(b);
}
const leerCopia = () => { try { return JSON.parse(localStorage.getItem(GUARDADO)); } catch { return null; } };
const guardarCopia = c => { try { localStorage.setItem(GUARDADO, JSON.stringify(c)); } catch { /* sin lugar: se usa con internet */ } };
const borrarCopia = () => { try { localStorage.removeItem(GUARDADO); } catch { /* nada */ } };

function mostrar(texto) {
  $('puerta').hidden = true; $('panel').hidden = true; $('libro').hidden = false; $('irpanel').hidden = !esProfe();
  if (esProfe()) mirar();
  document.documentElement.dataset.profe = esProfe() ? '1' : '';
  if (!abierto) { abierto = true; iniciarLibro(JSON.parse(texto)); if (esProfe()) window.avisarEleccion?.(); }
  dispatchEvent(new Event('resize'));
}
const esProfe = () => yo?.email === PROFE;

async function traer() {
  const v = await getDoc(doc(db, 'libro', 'indice'));
  if (!v.exists()) return null;
  const { version, partes } = v.data(), c = leerCopia();
  if (c?.version === version && c.uid === yo.uid) { guardarCopia({ ...c, visto: Date.now() }); return c.texto; }
  const p = await Promise.all([...Array(partes)].map((_, i) => getDoc(doc(db, 'libro', `${version}-${i}`))));
  const texto = p.map(d => d.data().texto).join('');
  guardarCopia({ version, uid: yo.uid, visto: Date.now(), texto });
  return texto;
}

async function revisar() {
  dejarDeEsperar?.(); dejarDeEsperar = null;
  const pide = /^#aprobar=([\w-]+)$/.exec(location.hash);
  if (pide) { history.replaceState(null, '', location.pathname); if (esProfe()) return panel(pide[1]); }
  puerta('Un momento…');
  try {
    if (!esProfe()) {
      const p = await getDoc(doc(db, 'pedidos', yo.uid)), e = p.exists() ? p.data().estado : null;
      if (e !== 'aprobado') borrarCopia();
      if (!e) return puerta(`Hola, ${yo.displayName || yo.email}. Este cancionero es para alumnos. Pedí acceso y el profe te habilita.`, 'pedir', 'salir1');
      if (e === 'pendiente') return esperando();
      if (e !== 'aprobado') { $('wsp').href = enlaceWsp(); return puerta('Tu cuenta no tiene acceso. Si lo querés de nuevo, escribile al profe.', 'wsp', 'otra', 'salir1'); }
    }
    const t = await traer();
    if (t) mostrar(t); else if (esProfe()) panel(); else puerta('Todavía no hay canciones cargadas. Probá más tarde.', 'otra', 'salir1');
  } catch (err) {
    console.log('revisar', err.code || err.message);
    const c = leerCopia();
    if (err.code === 'permission-denied') { borrarCopia(); return puerta('Tu cuenta no tiene acceso.', 'otra', 'salir1'); }
    if (c?.uid === yo.uid && Date.now() - c.visto < DIAS_SIN_INTERNET * 864e5) return mostrar(c.texto);
    puerta('No me pude conectar. Fijate si tenés internet y volvé a probar.', 'otra', 'salir1');
  }
}
const enlaceWsp = () => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola, profe. Soy ${yo.displayName || ''} y te pido acceso al cancionero con el correo ${yo.email}.\n\nPara aprobarme, tocá acá:\n${location.origin}${location.pathname}#aprobar=${yo.uid}`)}`;
function esperando() {
  $('wsp').href = enlaceWsp();
  puerta('Tu pedido quedó guardado. Mandale el aviso al profe por WhatsApp. Cuando lo apruebe, el cancionero se abre solo.', 'wsp', 'otra', 'salir1');
  let primera = true;
  dejarDeEsperar?.();
  dejarDeEsperar = onSnapshot(doc(db, 'pedidos', yo.uid), d => { if (!primera || d.data()?.estado === 'aprobado') { if (d.data()?.estado !== 'pendiente') revisar(); } primera = false; }, () => {});
}

$('entrar').onclick = async () => {
  const g = new GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' });
  try { await signInWithPopup(auth, g); }
  catch (e) { console.log('entrar', e.code); puerta(e.code === 'auth/popup-closed-by-user' ? 'Se cerró la ventana de Google. Probá de nuevo.' : 'No pude abrir la ventana de Google. Si llegaste desde WhatsApp o Instagram, abrí el enlace en Chrome o Safari.', 'entrar'); }
};
$('pedir').onclick = async () => {
  $('pedir').disabled = true;
  window.open(enlaceWsp(), '_blank'); // se abre en el mismo toque, para que el celular no lo bloquee
  try { await setDoc(doc(db, 'pedidos', yo.uid), { nombre: yo.displayName || '', correo: yo.email, estado: 'pendiente', fecha: serverTimestamp() }); esperando(); }
  catch (e) { console.log('pedir', e.code); puerta('No pude mandar el pedido. Probá de nuevo.', 'pedir', 'salir1'); }
  $('pedir').disabled = false;
};
$('otra').onclick = revisar;
const salir = async () => { dejarDeMirar?.(); borrarCopia(); await signOut(auth); location.hash = ''; location.reload(); };
$('salir1').onclick = salir; $('salir2').onclick = salir;

// ---- Pantalla del profe ----
const ENLACE = location.origin + location.pathname.replace(/index\.html$/, ''), INVITACION = `¡Hola! Te invito a mi Cancionero guitarrero, con letras, acordes y diagramas para guitarra, charango, ronroco y piano.

1. Abrí este enlace: ${ENLACE}
2. Entrá con tu cuenta de Gmail.
3. Tocá «Pedir acceso» y mandame el aviso por WhatsApp.

Cuando te apruebe, se abre solo. Si no te deja entrar desde WhatsApp, abrilo en Chrome o Safari.

Prof. Ezequiel de Luis`;
$('invita').value = INVITACION;
const decir = (b, t) => { const v = b.dataset.t ??= b.textContent; b.textContent = t; clearTimeout(b.reloj); b.reloj = setTimeout(() => { b.textContent = v; }, 2500); };
// Si le borraron el enlace al mensaje, se agrega al final
const mensaje = () => { const t = $('invita').value.trim() || INVITACION; return t.includes(ENLACE) ? t : `${t}\n\n${ENLACE}`; };
$('mandar').onclick = async () => {
  if (navigator.share) try { return await navigator.share({ text: mensaje() }); } catch (e) { if (e.name === 'AbortError') return; }
  window.open(`https://wa.me/?text=${encodeURIComponent(mensaje())}`, '_blank');
};
$('copiar').onclick = async () => {
  try { await navigator.clipboard.writeText(mensaje()); decir($('copiar'), 'Copiado'); }
  catch { $('invita').focus(); $('invita').select(); decir($('copiar'), 'Quedó marcado: copialo'); }
};
$('verqr').onclick = () => {
  const ver = $('cajaqr').hidden; $('cajaqr').hidden = !ver; $('verqr').textContent = ver ? 'Ocultar el código QR' : 'Mostrar el código QR'; $('verqr').setAttribute('aria-expanded', ver);
  if (ver) { $('imgqr').src = 'qr/invitacion.png'; $('cajaqr').scrollIntoView({ block: 'nearest' }); traerQr(); }
};
// Se trae antes de tocar «Mandar», porque el celular solo deja compartir en el mismo toque
let archivoQr = null;
const traerQr = async () => { try { archivoQr ??= new File([await (await fetch('qr/invitacion.png')).blob()], 'Invitacion al cancionero.png', { type: 'image/png' }); } catch { /* sin internet */ } };
$('mandarqr').onclick = async () => {
  if (archivoQr && navigator.canShare?.({ files: [archivoQr] })) try { return await navigator.share({ files: [archivoQr] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = 'qr/invitacion.png'; a.download = 'Invitacion al cancionero.png'; a.click();
};
function aviso(t) { $('aviso2').hidden = !t; $('aviso2').textContent = t; }
function panel(uid) {
  if (typeof uid === 'string') { elegido = uid; dejarDeMirar?.(); dejarDeMirar = null; }
  $('puerta').hidden = true; $('libro').hidden = true; $('panel').hidden = false; scrollTo(0, 0);
  mirar();
}
function mirar() {
  dejarDeMirar ??= onSnapshot(collection(db, 'pedidos'), s => {
    const t = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.nombre || a.correo).localeCompare(b.nombre || b.correo));
    const n = t.filter(p => p.estado === 'pendiente').length;
    $('hay').hidden = !n; $('hay').textContent = n === 1 ? '1 persona pide acceso: tocá para verla' : `${n} personas piden acceso: tocá para verlas`;
    for (const [e, vacio, botones] of [['pendiente', 'No hay pedidos nuevos.', [['Aprobar', 'aprobado'], ['Rechazar', 'cortado']]], ['aprobado', 'Todavía no aprobaste a nadie.', [['Quitar acceso', 'cortado']]], ['cortado', 'Nadie.', [['Dar acceso', 'aprobado']]]]) {
      const caja = $('l-' + e); caja.textContent = '';
      const de = t.filter(p => p.estado === e); if (!de.length) { caja.textContent = vacio; continue; }
      for (const p of de) {
        const f = document.createElement('div'), d = document.createElement('div'), n = document.createElement('b'); f.className = p.id === elegido ? 'per elegida' : 'per';
        n.textContent = p.nombre || 'Sin nombre'; d.append(n, document.createElement('br'), p.correo); f.append(d);
        botones.forEach(([txt, a], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; if (a === 'aprobado') b.className = 'lleno';
          b.onclick = async () => { b.disabled = true; try { await updateDoc(doc(db, 'pedidos', p.id), { estado: a }); aviso(a === 'aprobado' ? `Listo: ${p.nombre || p.correo} ya puede entrar.` : `${p.nombre || p.correo} no tiene acceso.`); } catch (e) { b.disabled = false; aviso('No pude guardar el cambio. Probá de nuevo.'); } }; f.append(b); });
        p.id === elegido ? (caja.prepend(f), f.scrollIntoView({ block: 'center' })) : caja.append(f);
      }
    }
  }, e => aviso('No pude leer los pedidos: ' + e.code));
}
$('irpanel').onclick = $('hay').onclick = panel;
addEventListener('hashchange', () => { if (yo && location.hash.startsWith('#aprobar=')) revisar(); });
$('volverp').onclick = revisar;
$('archivo').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const texto = await f.text(), d = JSON.parse(texto);
    if (!d.CANCIONES?.length || !d.FONDOS || !d.GLOSARIO) throw Error('archivo');
    aviso('Subiendo…');
    const version = 'v' + Date.now(), T = 250000, partes = Math.ceil(texto.length / T);
    for (let i = 0; i < partes; i++) await setDoc(doc(db, 'libro', `${version}-${i}`), { texto: texto.slice(i * T, (i + 1) * T) });
    await setDoc(doc(db, 'libro', 'indice'), { version, partes, fecha: serverTimestamp() });
    borrarCopia(); aviso(`Listo: se cargaron ${d.CANCIONES.length} canciones.`); abierto && setTimeout(() => location.reload(), 1500);
  } catch (err) { console.log('subir', err.code || err.message); aviso(err.message === 'archivo' || err instanceof SyntaxError ? 'Ese archivo no es el del cancionero. Elegí canciones.json.' : 'No pude subir las canciones. Probá de nuevo.'); }
  e.target.value = '';
};

// ---- Guardar una canción corregida (solo el profe) ----
// Queda en el cancionero en el momento; «ediciones» le avisa a la conexión que la pase al documento
const CAMPOS = ['n', 'au', 'r', 'k', 'c'], lisa = s => JSON.parse(JSON.stringify(Object.fromEntries(CAMPOS.map(k => [k, s[k]])))), son = (a, b) => JSON.stringify(lisa(a)) === JSON.stringify(lisa(b));
const leerJson = async (nombre, t) => { const d = await (t ? t.get(doc(db, 'libro', nombre)) : getDoc(doc(db, 'libro', nombre))); return d.exists() ? JSON.parse(d.data().texto) : {}; };
async function libroActual() {
  const v = (await getDoc(doc(db, 'libro', 'indice'))).data();
  const p = await Promise.all([...Array(v.partes)].map((_, i) => getDoc(doc(db, 'libro', `${v.version}-${i}`))));
  return { version: v.version, datos: JSON.parse(p.map(d => d.data().texto).join('')) };
}
// Cambia una canción del cancionero. «anotar» recibe las correcciones pendientes y las deja como corresponda
async function cambiarCancion(id, d, base, anotar) {
  const L = await libroActual(), s = L.datos.CANCIONES.find(c => c.id === id);
  if (!s) return 'Esta canción ya no está en el cancionero.';
  const otra = base && !son(s, base) && !son(s, d) ? lisa(s) : null, previa = lisa(s), cambia = !otra && !son(s, d);
  const version = 'v' + Date.now(); let partes = 0;
  if (cambia) {
    Object.assign(s, lisa(d)); const texto = JSON.stringify(L.datos), T = 250000; partes = Math.ceil(texto.length / T);
    for (let i = 0; i < partes; i++) await setDoc(doc(db, 'libro', `${version}-${i}`), { texto: texto.slice(i * T, (i + 1) * T) });
  }
  await runTransaction(db, async t => {
    const v = (await t.get(doc(db, 'libro', 'indice'))).data(), E = await leerJson('ediciones', t), A = await leerJson('anteriores', t);
    if (v.version !== L.version) throw Error('cambio');
    anotar(E, otra);
    if (cambia) { A[id] = [previa, ...(A[id] || []).filter(x => !son(x, previa))].slice(0, 5); t.set(doc(db, 'libro', 'anteriores'), { texto: JSON.stringify(A) }); t.set(doc(db, 'libro', 'indice'), { version, partes, fecha: serverTimestamp() }); }
    t.set(doc(db, 'libro', 'ediciones'), { texto: JSON.stringify(E) });
  });
  borrarCopia(); setTimeout(() => location.reload(), 1200); return true;
}
const fallo = e => { console.log('guardar', e.code || e.message); return e.message === 'cambio' ? 'Justo se actualizó el cancionero. Tocá Guardar de nuevo.' : 'No pude guardar. Fijate si tenés internet y probá de nuevo.'; };
window.guardarCancion = (id, d, base) => cambiarCancion(id, d, base, (E, otra) => { const e = E[id]; E[id] = { base: e && !e.choque ? e.base : lisa(base), d: lisa(d), t: Date.now() }; if (otra || e?.choque) E[id].choque = otra || e.choque; }).catch(fallo);
window.anteriores = async id => (await leerJson('anteriores'))[id] || [];
window.porElegir = async () => Object.entries(await leerJson('ediciones')).filter(([, e]) => e.choque).map(([id, e]) => ({ id, app: e.d, doc: e.choque }));
window.elegirVersion = (id, q, cual) => cambiarCancion(id, q[cual], null, E => { if (cual === 'app') E[id] = { base: q.doc, d: q.app, t: Date.now() }; else delete E[id]; }).catch(fallo);

onAuthStateChanged(auth, u => { yo = u; if (u) revisar(); else puerta('Entrá con tu cuenta de Google (Gmail) para usar el cancionero.', 'entrar'); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
