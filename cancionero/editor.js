// Editor de canciones: lo ve solo el profe. Prof. Ezequiel de Luis.
// Trabaja siempre sobre la canción guardada, en su tono original.
function crearEditor({ ritmos, notas, probar, volver, guardar }) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const st = document.createElement('style');
  st.textContent = `
#ed{position:fixed;left:0;right:0;top:0;height:100dvh;z-index:20;background:var(--bg);color:var(--ink);display:flex;flex-direction:column}
#ed .ar{display:flex;gap:8px;align-items:center;padding:8px 12px;background:var(--barra);border-bottom:2px solid var(--lin)}#ed .ar b{flex:1;font-size:19px;line-height:1.15}#ed .ar button{padding:0 12px;font-size:16px}
#ed .cu{flex:1;overflow:auto;padding:12px 12px 40px;overscroll-behavior:contain}
#ed .da{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:640px;margin-bottom:14px}#ed .da label{font-size:15px;color:var(--sua);line-height:1.3}#ed .da .an{grid-column:1/3}#ed .da input,#ed .da select{width:100%;padding:0 10px;color:var(--ink);font-size:18px;font-weight:700}
#ed .ho{font:700 17px/1.2 Inconsolata,Flechas,Consolas,monospace;white-space:pre;width:max-content;min-width:100%}
#ed .ho div{min-height:1.35em;padding:1px 0;border-radius:4px;cursor:pointer}#ed .ho .e{min-height:1.1em}#ed .ho .a{color:var(--ac);padding-top:6px;cursor:default}#ed .ho .t{color:var(--verde)}
#ed .ho .ac1{position:relative;cursor:pointer}#ed .ho .ac1::after{content:'';position:absolute;inset:-9px -4px -3px}#ed .ho .ac1.on{background:var(--ac);color:var(--bg);border-radius:4px}
#ed .ho .on2{background:var(--barra);box-shadow:-6px 0 0 var(--verde)}#ed .ho u{text-decoration:none;background:var(--verde);color:var(--bg);border-radius:3px}
#ed .ho .cp{background:color-mix(in srgb,var(--verde) 24%,transparent)}#ed .ho .nu{background:light-dark(#ffe08a,#5a4a12)}
#ed .co2{border-top:2px dashed var(--lin);margin:16px 0 8px;padding-top:6px;color:var(--sua);font:italic 15px Alegreya,serif;cursor:default}
#ed .pa{background:var(--barra);border-top:2px solid var(--verde);padding:10px 12px calc(10px + env(safe-area-inset-bottom));max-height:62%;overflow:auto}
#ed .pa p{margin:0 0 8px;line-height:1.3}#ed .fi{display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap}#ed .fi:first-child{margin-top:0}#ed .fi>button{padding:0 13px;font-size:16px}#ed .fi .gd{flex:1;font-size:18px}#ed .fi input{flex:1 1 130px;padding:0 10px;color:var(--ink);font-weight:700;font-size:18px}
#ed .ch{display:flex;gap:8px;overflow-x:auto;margin-top:8px;padding-bottom:2px}#ed .ch button{flex:none;padding:0 14px;font:700 18px Inconsolata,monospace}
#ed .mal{color:var(--ac);font-weight:700}
#asi{position:fixed;inset:auto 0 0;z-index:7;background:var(--barra);border-top:2px solid var(--verde);padding:10px 14px calc(10px + env(safe-area-inset-bottom));display:flex;gap:8px;align-items:center}#asi b{flex:1;line-height:1.2}#asi button{padding:0 13px;font-size:16px}#eli{position:fixed;inset:auto 0 0;z-index:7;background:var(--barra);border-top:2px solid var(--verde);padding:10px 14px calc(10px + env(safe-area-inset-bottom))}#eli p{margin:0 0 8px;line-height:1.3}#eli div{display:flex;gap:8px}#eli button{flex:1;padding:0 8px;font-size:16px}.dif{background:light-dark(#ffe08a,#5a4a12)}#ed[hidden],#asi[hidden],#eli[hidden]{display:none}`;
  document.head.append(st);
  const ed = document.createElement('div'), asi = document.createElement('div');
  ed.id = 'ed'; ed.hidden = true; ed.setAttribute('role', 'dialog'); ed.setAttribute('aria-label', 'Editar la canción');
  ed.innerHTML = '<div class="ar"><b></b><button type="button" data-q="atras">Deshacer</button><button type="button" data-q="salir">Salir</button><button type="button" class="lleno" data-q="ver">Ver</button></div><div class="cu"><div class="da"></div><div class="ho"></div></div><div class="pa"></div>';
  asi.id = 'asi'; asi.hidden = true; asi.innerHTML = '<b>Así queda</b><button type="button" data-q="seguir">Seguir editando</button><button type="button" class="lleno" data-q="guardar">Guardar</button>';
  document.body.append(ed, asi);
  const $e = s => ed.querySelector(s), copia = o => JSON.parse(JSON.stringify(o));
  const RAIZ = '(?:DO|RE|MI|FA|SOL|LA|SI)', BIEN = new RegExp(`^[↓↑↘(]*${RAIZ}(?:#|b)?(?:maj7|m9|m7|m4|m|dim7|dim|ø|7sus4|sus4|9|7)?(?:/${RAIZ}(?:#|b)?)?[↓↑↘)]*$`);
  const IGUAL = { 'LA#': 'SIb', REb: 'DO#', MIb: 'RE#', SOLb: 'FA#', LAb: 'SOL#', DOb: 'SI', FAb: 'MI', 'MI#': 'FA', 'SI#': 'DO' };
  // «lam» pasa a «LAm», sin tildes, y los bemoles a sostenidos (menos SIb)
  const prolijo = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').split('/').map(p => {
    const m = /^([↓↑↘(]*)(do|re|mi|fa|sol|la|si)(#|b)?(.*)$/i.exec(p); if (!m) return p;
    const r = m[2].toUpperCase() + (m[3] || '').toLowerCase(); return m[1] + (IGUAL[r] || r) + m[4].toLowerCase(); }).join('/');

  let previas = [], iPrev = 0, id = '', O = null, D = null, sel = null, pila = [];
  const cambio = () => JSON.stringify(O) !== JSON.stringify(D);
  const BOR = 'guitarrero-borrador';
  const borrador = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem(BOR)); v ? localStorage.setItem(BOR, JSON.stringify(v)) : localStorage.removeItem(BOR); } catch { return null; } };
  let junta = '';
  function antes(clave = '') { if (clave && clave === junta) return; junta = clave; pila.push(copia(D)); if (pila.length > 60) pila.shift(); }
  function listo() { borrador(cambio() ? { id, base: O, D } : null); hoja(); }

  const trozos = s => [...s.matchAll(/\S+/g)].map(m => ({ p: m.index, t: m[0] }));
  function armar(T) { T.sort((a, b) => a.p - b.p); let s = ''; for (const x of T) { const p = Math.max(x.p, s ? s.length + 1 : 0); s = s.padEnd(p) + x.t; x.q = p; } return s; }
  const usados = () => [...new Set(D.c.flat().filter(q => q[0] == 'a' || q[0] == 't').flatMap(q => q[1].split(/[\s-]+/)).filter(t => BIEN.test(t)).map(t => t.replace(/[↓↑↘()]/g, '')))];

  function hoja() {
    $e('.ar b').textContent = D.n; $e('[data-q=atras]').disabled = !pila.length;
    $e('.ho').innerHTML = D.c.map((c, k) => (k ? '<div class="co2">Segunda parte de la hoja</div>' : '') + c.map((q, i) => {
      const en = sel && sel.k == k && sel.i == i, at = `data-k="${k}" data-i="${i}"`, mc = nuevos.has(q) ? ' nu' : marca.has(q) ? ' cp' : '';
      if (q[0] == 'a') { let s = '', f = 0; trozos(q[1]).forEach((x, j) => { s += ' '.repeat(x.p - f) + `<span class="ac1${en && sel.j == j ? ' on' : ''}" data-j="${j}" role="button">${esc(x.t)}</span>`; f = x.p + x.t.length; }); return `<div class="a${mc}" ${at}>${s}</div>`; }
      let s = esc(q[1]); if (en && q[0] == 'l' && sel.x != null) { const t = q[1].padEnd(sel.x + 1); s = esc(t.slice(0, sel.x)) + '<u>' + esc(t[sel.x]) + '</u>' + esc(t.slice(sel.x + 1)); }
      return `<div class="${q[0]}${en ? ' on2' : mc}" ${at}>${s}</div>`;
    }).join('')).join('');
    panel();
  }
  const fichas = () => `<div class="ch">${usados().map(a => `<button type="button" data-ac="${esc(a)}">${esc(a)}</button>`).join('')}</div>`;
  let forma = '';
  // ---- Copiar y pegar dentro de la misma canción ----
  // cop: lo copiado; rango: primer renglón elegido, mientras se espera el último; marca: los renglones copiados; nuevos: los recién pegados
  let cop = null, rango = null, marca = new Set(), nuevos = new Set(), aviso = '';
  const suelta = () => { cop = rango = null; marca = new Set(); nuevos = new Set(); aviso = ''; };
  // La parte entera: de espacio a espacio, y un título empieza siempre una parte nueva
  function parte(c, i) { if (c[i][0] == 'e') return null; let a = i, b = i;
    while (a && c[a - 1][0] != 'e' && !(c[a][0] == 't' && c[a - 1][0] != 't')) a--;
    while (c[b + 1] && c[b + 1][0] != 'e' && !(c[b + 1][0] == 't' && c[b][0] != 't')) b++;
    return [a, b]; }
  // Un verso va siempre con su renglón de acordes
  const conAcordes = (c, a, b) => [c[a][0] == 'l' && c[a - 1]?.[0] == 'a' ? a - 1 : a, c[b][0] == 'a' && c[b + 1]?.[0] == 'l' ? b + 1 : b];
  const versos = (c, a, b) => { const v = []; for (let i = a; i <= b; i++) if (c[i][0] == 'l') v.push({ q: c[i], a: i > a && c[i - 1][0] == 'a' ? c[i - 1] : null }); return v; };
  function copiar(k, a, b, entera) { const c = D.c[k].slice(a, b + 1); cop = { c: copia(c), entera }; marca = new Set(c); nuevos = new Set(); rango = sel = null; forma = ''; aviso = ''; hoja(); }
  function pegar(abajo) {
    const c = D.c[sel.k], i = sel.i, esp = c[i][0] == 'e', [a, b] = esp ? [i, i] : cop.entera ? parte(c, i) : conAcordes(c, i, i), n = copia(cop.c); let d = abajo ? b + 1 : a;
    antes(); nuevos = new Set(n);
    if (cop.entera || esp) { if (d && c[d - 1][0] != 'e') n.unshift(['e', '']); if (c[d] && c[d][0] != 'e') n.push(['e', '']); }
    c.splice(d, 0, ...n); aviso = 'Pegado. Si no era ahí, tocá «Deshacer».'; terminar(); }
  function pegarAcordes() {
    const c = D.c[sel.k], [a, b] = parte(c, sel.i), de = versos(cop.c, 0, cop.c.length - 1), desde = cop.entera ? a : conAcordes(c, sel.i, sel.i)[0], van = versos(c, desde, b), m = Math.min(de.length, van.length), marg = t => t.search(/\S|$/);
    antes(); nuevos = new Set();
    for (let j = 0; j < m; j++) { if (!de[j].a) continue; const dif = marg(van[j].q[1]) - marg(de[j].q[1]), T = trozos(de[j].a[1]); T.forEach(x => { x.p = Math.max(0, x.p + dif); }); const s = armar(T);
      if (van[j].a) { van[j].a[1] = s; nuevos.add(van[j].a); } else { const f = ['a', s]; c.splice(c.indexOf(van[j].q), 0, f); nuevos.add(f); } }
    aviso = 'Acordes puestos. Si alguno no cae en su sílaba, tocalo y movelo.' + (de.length != van.length ? ` Ojo: lo copiado tiene ${de.length} ${de.length == 1 ? 'verso' : 'versos'} y acá hay ${van.length}.` : ''); terminar(); }
  function terminar() { sel = null; forma = ''; listo(); requestAnimationFrame(() => $e('.ho .nu')?.scrollIntoView({ block: 'center', inline: 'nearest' })); }
  const barraCopiar = q => q[0] == 'e' ? '' : '<div class="fi"><span>Copiar:</span><button type="button" data-q="parte">La parte entera</button><button type="button" data-q="rango">Elegir renglones</button></div>';
  function barraPegar(q) { if (!cop) return ''; const p = parte(D.c[sel.k], sel.i), ac = p && versos(D.c[sel.k], ...p).length && versos(cop.c, 0, cop.c.length - 1).some(v => v.a);
    return `<div class="fi"><button type="button" class="lleno" data-q="parr">Pegar arriba</button><button type="button" class="lleno" data-q="paba">Pegar abajo</button>${ac ? '<button type="button" data-q="paco">Solo los acordes</button>' : ''}</div>`; }
  function panel() {
    const P = $e('.pa'), q = sel && D.c[sel.k]?.[sel.i], f = !q ? '' : q[0] == 'a' ? 'a' : [q[0], sel.k, sel.i, sel.x].join();
    if (f && f === forma && f != 'a') return; // no se redibuja mientras se escribe
    forma = f;
    if (rango) { P.innerHTML = `<p>${aviso || 'Ahora tocá el <b>último renglón</b> que querés copiar. Si es uno solo, tocá el mismo.'}</p><div class="fi"><button type="button" data-q="soltar">Cancelar</button></div>`; return; }
    if (!q && cop) { P.innerHTML = `<p>${aviso || '<b>Copiado.</b> Ahora tocá el renglón donde va y elegí «Pegar arriba» o «Pegar abajo».'}</p><div class="fi"><button type="button" data-q="soltar">Terminar de pegar</button></div>`; return; }
    if (!q) { P.innerHTML = '<p style="margin:0">Tocá un <b>acorde</b> para moverlo o cambiarlo. Tocá una <b>sílaba</b> para corregir la letra o ponerle un acorde arriba. Para <b>copiar</b> una estrofa, tocá cualquiera de sus renglones.</p>' + (previas.length ? `<div class="fi"><button type="button" data-q="previa">${iPrev ? 'Ir a una más vieja' : 'Volver a como estaba antes'}</button></div>` : ''); return; }
    if (q[0] == 'a') {
      const t = trozos(q[1])[sel.j]?.t || '';
      P.innerHTML = barraPegar(q) + `<div class="fi"><button type="button" class="gd" data-q="izq" aria-label="Mover a la izquierda">◀ Mover</button><button type="button" class="gd" data-q="der" aria-label="Mover a la derecha">Mover ▶</button></div><div class="fi"><input id="edac" aria-label="Acorde" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(t)}"><button type="button" class="lleno" data-q="cam">Cambiar</button><button type="button" data-q="qui">Quitar</button></div><p class="mal" hidden style="margin:8px 0 0"></p>${fichas()}` + barraCopiar(q); return; }
    if (cop) { P.innerHTML = barraPegar(q) + '<div class="fi"><button type="button" data-q="soltar">Terminar de pegar</button></div>'; return; }
    const nom = { l: 'Letra', t: 'Renglón verde', e: 'Espacio' }[q[0]];
    P.innerHTML = (q[0] == 'e' ? '<p style="margin:0">Renglón vacío.</p>' : `<div class="fi"><input id="edle" aria-label="${nom}" autocomplete="off" value="${esc(q[1])}"></div>`) +
      (q[0] == 'l' && sel.x != null ? '<p style="margin:8px 0 0">Acorde arriba de la sílaba marcada:</p><div class="fi" style="margin-top:4px"><input id="edac" aria-label="Acorde nuevo" placeholder="Otro acorde" autocomplete="off" autocapitalize="characters" spellcheck="false"><button type="button" class="lleno" data-q="pon">Poner</button></div><p class="mal" hidden style="margin:8px 0 0"></p>' + fichas() : '') +
      barraCopiar(q) + '<div class="fi"><span>Agregar abajo:</span><button type="button" data-n="l">Verso</button><button type="button" data-n="t">Título</button><button type="button" data-n="e">Espacio</button></div><div class="fi"><button type="button" data-q="bor">Borrar este renglón</button></div>';
  }
  function datos() {
    const R = [...new Set([...ritmos, D.r])].sort((a, b) => a.localeCompare(b, 'es')), K = [...new Set([...notas.flatMap(n => [n, n + 'm']), D.k])];
    $e('.da').innerHTML = `<label class="an">Título<input data-d="n" value="${esc(D.n)}"></label><label class="an">Autor<input data-d="au" value="${esc(D.au)}"></label><label>Ritmo<select data-d="r">${R.map(r => `<option${r == D.r ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></label><label>Tono<select data-d="k">${K.map(r => `<option${r == D.k ? ' selected' : ''}>${r}</option>`).join('')}</select></label>`;
  }
  $e('.da').oninput = e => { const d = e.target.dataset.d; if (!d) return; antes('d' + d); D[d] = e.target.value; listo(); };

  function mover(d) { const c = D.c[sel.k], T = trozos(c[sel.i][1]), x = T[sel.j], a = T[sel.j - 1], b = T[sel.j + 1], p = x.p + d;
    if (p < 0 || a && p <= a.p + a.t.length || b && p + x.t.length >= b.p) return;
    antes('m' + [sel.k, sel.i, sel.j]); x.p = p; c[sel.i][1] = armar(T); listo(); }
  function valido(t) { const a = prolijo(t), m = $e('.mal'), ok = BIEN.test(a); if (m) { m.hidden = ok; m.textContent = `No reconozco «${t || 'vacío'}». Escribilo así: SOL, LAm, RE7, FA#m.`; } return ok ? a : ''; }
  function cambiar(t) { const a = valido(t); if (!a) return; antes(); const c = D.c[sel.k], T = trozos(c[sel.i][1]); T[sel.j].t = a; c[sel.i][1] = armar(T); listo(); }
  function poner(t) {
    const a = valido(t); if (!a) return; antes(); const c = D.c[sel.k], x = sel.x;
    if (c[sel.i - 1]?.[0] != 'a') { c.splice(sel.i, 0, ['a', '']); sel.i++; }
    const T = trozos(c[sel.i - 1][1]).filter(q => q.p != x), n = { p: x, t: a }; T.push(n); c[sel.i - 1][1] = armar(T);
    sel = { k: sel.k, i: sel.i - 1, j: T.indexOf(n) }; listo(); }
  function quitar() { antes(); const c = D.c[sel.k], T = trozos(c[sel.i][1]); T.splice(sel.j, 1); if (T.length) c[sel.i][1] = armar(T); else c.splice(sel.i, 1); sel = null; listo(); }
  // Al corregir la letra, los acordes que están después de la corrección se corren con su sílaba
  function escribir(v) {
    const c = D.c[sel.k], q = c[sel.i], u = q[1]; if (v === u) return; antes('l' + [sel.k, sel.i]);
    let a = 0; while (a < u.length && a < v.length && u[a] == v[a]) a++;
    let b = 0; while (b < u.length - a && b < v.length - a && u[u.length - 1 - b] == v[v.length - 1 - b]) b++;
    const dif = v.length - u.length; q[1] = v; sel.x = null; forma = [q[0], sel.k, sel.i, null].join();
    if (q[0] == 'l' && dif && c[sel.i - 1]?.[0] == 'a') { const T = trozos(c[sel.i - 1][1]); T.forEach(x => { if (x.p >= u.length - b && x.p >= a) x.p = Math.max(a, x.p + dif); }); c[sel.i - 1][1] = armar(T); }
    listo(); }

  $e('.ho').onclick = e => {
    const d = e.target.closest('[data-k]'); if (!d) return; junta = ''; forma = '';
    const k = +d.dataset.k, i = +d.dataset.i, t = D.c[k][i][0], s = e.target.closest('.ac1');
    if (rango) { if (k != rango.k) { aviso = 'Tienen que ser renglones de la misma parte de la hoja. Tocá el <b>último renglón</b>.'; return hoja(); }
      const [a, b] = conAcordes(D.c[k], Math.min(i, rango.i), Math.max(i, rango.i)); return copiar(k, a, b, false); }
    nuevos = new Set(); aviso = '';
    if (t == 'a') { if (!s) return; sel = { k, i, j: +s.dataset.j }; }
    else { let x = null; if (t == 'l') { const g = document.createRange(); g.selectNodeContents(d); const m = document.createElement('span'); m.textContent = '0'.repeat(20); d.append(m); const w = m.getBoundingClientRect().width / 20; m.remove(); x = Math.max(0, Math.floor((e.clientX - d.getBoundingClientRect().left) / w)); if (x >= D.c[k][i][1].length + 8) x = D.c[k][i][1].length; } sel = { k, i, x }; }
    hoja(); requestAnimationFrame(() => (ed.querySelector('.ac1.on') || ed.querySelector('.on2'))?.scrollIntoView({ block: 'nearest', inline: 'nearest' })); };
  $e('.pa').oninput = e => { if (e.target.id == 'edle') escribir(e.target.value); };
  $e('.pa').onkeydown = e => { if (e.key != 'Enter') return; e.preventDefault(); if (e.target.id == 'edac') D.c[sel.k][sel.i][0] == 'a' ? cambiar(e.target.value) : poner(e.target.value); else e.target.blur(); };
  ed.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const q = b.dataset.q;
    if (b.dataset.ac) return D.c[sel.k][sel.i][0] == 'a' ? cambiar(b.dataset.ac) : poner(b.dataset.ac);
    if (b.dataset.n) { antes(); const n = b.dataset.n; D.c[sel.k].splice(sel.i + 1, 0, [n, n == 't' ? '   Estribillo' : n == 'l' ? '   ' : '']); sel = { k: sel.k, i: sel.i + 1, x: null }; forma = ''; listo(); return $e('#edle')?.focus(); }
    if (q == 'izq') mover(-1); else if (q == 'der') mover(1); else if (q == 'cam') cambiar($e('#edac').value); else if (q == 'pon') poner($e('#edac').value); else if (q == 'qui') quitar();
    else if (q == 'bor') { antes(); const c = D.c[sel.k], a = c[sel.i][0] == 'l' && c[sel.i - 1]?.[0] == 'a'; c.splice(sel.i - (a ? 1 : 0), a ? 2 : 1); sel = null; listo(); }
    else if (q == 'parte') { const [a, b] = parte(D.c[sel.k], sel.i); copiar(sel.k, a, b, true); }
    else if (q == 'rango') { document.activeElement?.blur(); suelta(); rango = { k: sel.k, i: sel.i }; const [a, b] = conAcordes(D.c[sel.k], sel.i, sel.i); marca = new Set(D.c[sel.k].slice(a, b + 1)); sel = null; forma = ''; hoja(); }
    else if (q == 'parr' || q == 'paba') pegar(q == 'paba'); else if (q == 'paco') pegarAcordes();
    else if (q == 'soltar') { suelta(); forma = ''; hoja(); }
    else if (q == 'atras') { rango = null; nuevos = new Set(); aviso = ''; D = pila.pop(); junta = ''; forma = ''; sel = null; datos(); listo(); }
    else if (q == 'salir') history.back();
    else if (q == 'previa') { suelta(); antes(); D = copia(previas[iPrev]); iPrev = (iPrev + 1) % previas.length; forma = ''; sel = null; datos(); listo(); }
    else if (q == 'ver') { document.activeElement?.blur(); donde = $e('.cu').scrollTop; ed.hidden = true; asi.hidden = false; document.body.style.overflow = ''; asi.querySelector('[data-q=guardar]').disabled = !cambio(); asi.querySelector('b').textContent = cambio() ? 'Así queda' : 'Sin cambios'; probar(limpia()); } };
  const limpia = () => { const o = copia(D); o.n = o.n.trim(); o.au = o.au.trim(); o.c = o.c.map(c => { c = c.map(q => [q[0], q[1].trimEnd()]).map(q => q[1] || q[0] == 'e' ? q : ['e', '']).filter((q, i, z) => q[0] != 'e' || i && z[i - 1][0] != 'e'); while (c.length && c[c.length - 1][0] == 'e') c.pop(); return c; }); return o; };
  asi.onclick = async e => {
    const q = e.target.dataset?.q; if (q == 'seguir') { asi.hidden = true; ed.hidden = false; document.body.style.overflow = 'hidden'; volver(id); hoja(); $e('.cu').scrollTop = donde; }
    if (q == 'guardar') { e.target.disabled = true; asi.querySelector('b').textContent = 'Guardando…'; const r = await guardar(id, limpia(), O); if (r === true) { borrador(null); cerrar(); if (history.state?.editar) history.back(); } else { e.target.disabled = false; asi.querySelector('b').textContent = r || 'No pude guardar. Probá de nuevo.'; } } };
  // En «Ver» la página se puede mover
  let donde = 0;
  function cerrar() { ed.hidden = asi.hidden = true; document.body.style.overflow = ''; D = null; }
  addEventListener('popstate', () => { if (!D) return; if (cambio() && !confirm('¿Salir sin guardar los cambios?')) { history.pushState({ editar: 1 }, ''); return; } borrador(null); const i = id; cerrar(); volver(i); });
  addEventListener('beforeunload', e => { if (D && cambio()) e.preventDefault(); });
  const alto = () => { const v = visualViewport; if (v && !ed.hidden) { ed.style.height = v.height + 'px'; ed.style.top = v.offsetTop + 'px'; } };
  visualViewport?.addEventListener('resize', alto); visualViewport?.addEventListener('scroll', alto);
  // Cambió en la aplicación y en el documento: se miran las dos versiones y se elige una
  const el = document.createElement('div'); el.id = 'eli'; el.hidden = true; document.body.append(el);
  let Q = null, cual = 'app';
  function mostrarVersion() {
    const o = cual == 'app' ? 'doc' : 'app', filas = v => new Set(v.c.flat().map(q => q[1].trimEnd())), otras = filas(Q[o]), mias = filas(Q[cual]), igual = x => mias.has(x) ? otras.has(x) : [...otras].some(y => y.includes(x.trim()));
    el.innerHTML = `<p><b>${cual == 'app' ? 'Como la dejaste en la aplicación' : 'Como está en el documento'}</b>. Lo que cambia va marcado.</p><div><button type="button" data-q="otra">Ver ${cual == 'app' ? 'la del documento' : 'la de la aplicación'}</button><button type="button" class="lleno" data-q="esta">Queda esta</button></div>`;
    probar(Q[cual], Q.id); document.querySelectorAll('#letra .v,#letra .a,#letra .t').forEach(d => d.classList.toggle('dif', !igual(d.textContent.trimEnd())));
    for (const [i, k] of [['tit', 'n'], ['aut', 'au'], ['rit', 'r']]) document.getElementById(i).classList.toggle('dif', Q.app[k] !== Q.doc[k]);
    document.querySelector('#letra .dif')?.scrollIntoView({ block: 'center' }); }
  el.onclick = async e => { const q = e.target.dataset?.q; if (q == 'otra') { cual = cual == 'app' ? 'doc' : 'app'; mostrarVersion(); }
    if (q == 'esta') { e.target.disabled = true; el.querySelector('p').textContent = 'Guardando…'; const r = await elegirVersion(Q.id, Q, cual); el.querySelector('p').textContent = r === true ? 'Listo, queda esa.' : r; e.target.disabled = r === true; } };
  return { elegir(q) { Q = q; cual = 'app'; el.hidden = false; mostrarVersion(); }, abrir(i, s) {
    suelta(); id = i; O = copia(s); D = copia(s); pila = []; previas = []; iPrev = 0;
    window.anteriores?.(i).then(v => { if (id == i && D) { previas = v; if (!sel) { forma = ''; panel(); } } }).catch(() => {}); sel = null; forma = junta = '';
    const b = borrador(); if (b?.id == i && JSON.stringify(b.base) == JSON.stringify(O) && confirm('Tenías cambios sin guardar en esta canción. ¿Seguimos con esos cambios?')) D = b.D;
    history.pushState({ editar: 1 }, ''); ed.hidden = false; asi.hidden = true; document.body.style.overflow = 'hidden'; datos(); hoja(); $e('.cu').scrollTop = 0; alto(); }, abierto: () => !!D };
}
