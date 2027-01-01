// Afinador Andino, de Ezequiel de Luis, incluido en el cancionero. El sonido se analiza en el aparato: no se graba ni se envía.
window.Afinador = (() => {
  const N = ['DO', 'DO#', 'RE', 'RE#', 'MI', 'FA', 'FA#', 'SOL', 'SOL#', 'LA', 'SIb', 'SI'];
  // Cuerda 1 = la más aguda. m = nota; o = la otra cuerda del par, en octava
  const INST = {
    guitarra: { n: 'Guitarra', c: 'cuerda', s: [{ m: 64 }, { m: 59 }, { m: 55 }, { m: 50 }, { m: 45 }, { m: 40 }] },
    charango: { n: 'Charango', c: 'par', s: [{ m: 76 }, { m: 69 }, { m: 76, o: 64 }, { m: 72 }, { m: 67 }] },
    ronroco: { n: 'Ronroco', c: 'par', s: [{ m: 71 }, { m: 64 }, { m: 71, o: 59 }, { m: 67 }, { m: 62 }] },
    cromatico: { n: 'Cromático' }
  };
  let A4 = 440, modo = 'guitarra', sel = 0, fija = false, d = null, $, ctx = null, flujo = null, an = null, buf = null, escucha = false, vez = 0, his = [], aguja = 0, meta = 0, color = 'var(--ink)', previo = 0, nivel = 0, pulso = 0, nueva = true, oida = 0, verde = false, luz = null, sordo = 0;
  try { A4 = Math.max(415, Math.min(466, +localStorage.getItem('afin_a4') || 440)); } catch (e) {}
  const nom = m => N[((m % 12) + 12) % 12], frec = m => A4 * 2 ** ((m - 69) / 12);
  const pt = (g, r) => { const a = (g - 90) * Math.PI / 180; return [(160 + r * Math.cos(a)).toFixed(1), (128 + r * Math.sin(a)).toFixed(1)]; };
  const arco = (a, b) => `M${pt(a, 112)}A112 112 0 0 1 ${pt(b, 112)}`, gra = c => Math.max(-1, Math.min(1, c / 50)) * 70;

  function armar() {
    const e = document.createElement('style');
    e.textContent = `#afi{width:min(520px,calc(100% - 20px));max-width:none;max-height:calc(100dvh - 20px);margin:auto;padding:14px 16px 16px;border:3px solid var(--ac);border-radius:16px;background:var(--bg);color:var(--ink);overflow:auto;overscroll-behavior:contain;font:17px/1.35 Alegreya,Georgia,serif}
#afi::backdrop{background:#000a}#afi header{display:flex;align-items:center;justify-content:space-between;gap:10px}#afi h2{font:400 23px/1.1 "Archivo Black",Impact,sans-serif;color:var(--ac)}
#afi button{padding:0 6px}#afi .x{width:46px;border:0;background:none;font-size:30px;line-height:1}
#afi .ins{display:flex;gap:6px;margin-top:8px}#afi .ins button{flex:1 1 auto;padding:0 2px;font-size:16px}#afi [aria-pressed=true]{background:var(--ac);color:var(--bg)}
#afi .med{text-align:center;margin-top:10px}#afi .not{font:400 clamp(56px,19vw,92px)/1 "Archivo Black",Impact,sans-serif;min-height:1em}#afi .cua{font-weight:700;color:var(--sua);min-height:1.35em}
#afi svg{display:block;width:100%;max-width:400px;margin:0 auto;height:auto}#afi .est{font-size:22px;font-weight:700;min-height:1.35em}
#afi .cu{display:flex;gap:6px;margin-top:10px}#afi .cu button{flex:1 1 0;min-height:58px;line-height:1.1;font-size:20px;border-color:var(--lin);color:var(--ink)}#afi .cu small{display:block;font-size:14px;color:var(--sua)}
#afi .cu .on{border-color:var(--ac);box-shadow:inset 0 0 0 2px var(--ac)}#afi .cu .ok{border-color:light-dark(#157a3c,#3dcb75);box-shadow:inset 0 0 0 2px light-dark(#157a3c,#3dcb75)}
#afi label{display:flex;align-items:center;gap:9px;min-height:44px}#afi input{min-height:0;width:20px;height:20px;accent-color:var(--ac)}
#afi .men{margin:8px 0 0}#afi .mic{width:100%;margin-top:8px;background:var(--ac);color:var(--bg)}
#afi .pie{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px;margin-top:8px;font-size:15px;color:var(--sua)}#afi .pie button{width:44px;min-height:44px;font-size:20px}
.afinar{white-space:nowrap}.insl:has(.afinar){display:flex;align-items:center;justify-content:space-between;gap:12px}.insl .afinar{padding:0 18px;background:var(--verde);color:var(--bg);border-color:var(--verde)}`;
    document.head.append(e);
    d = document.createElement('dialog'); d.id = 'afi'; d.setAttribute('aria-label', 'Afinador Andino');
    d.innerHTML = `<header><h2>Afinador Andino</h2><button class="x" type="button" aria-label="Cerrar el afinador">×</button></header>
<div class="ins" role="group" aria-label="Instrumento para afinar">${Object.keys(INST).map(k => `<button type="button" data-m="${k}">${INST[k].n}</button>`).join('')}</div>
<div class="med"><div class="not"></div><div class="cua"></div>
<svg viewBox="0 -14 320 152" aria-hidden="true"><path d="${arco(-70, 70)}" fill="none" stroke="var(--lin)" stroke-width="11" stroke-linecap="round"/><path d="${arco(gra(-5), gra(5))}" fill="none" stroke="light-dark(#157a3c,#3dcb75)" stroke-width="15" stroke-linecap="round"/>
<g fill="var(--sua)" font-size="15" text-anchor="middle"><text x="42" y="126">baja</text><text x="278" y="126">alta</text></g><line class="agu" x1="160" y1="128" x2="160" y2="28" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/><circle cx="160" cy="128" r="8" fill="var(--ink)"/></svg>
<div class="est" role="status"></div></div>
<div class="cu"></div><label><input type="checkbox"> Quedarme en la cuerda elegida</label>
<p class="men"></p><button class="mic" type="button" hidden>Activar el micrófono</button>
<div class="pie"><span>Creado por Ezequiel de Luis</span><span>LA = <b class="la"></b> Hz <button type="button" data-a="-1" aria-label="Bajar la referencia">−</button> <button type="button" data-a="1" aria-label="Subir la referencia">+</button></span></div>`;
    document.body.append(d);
    $ = s => d.querySelector(s);
    $('.x').onclick = () => d.close();
    d.onclick = ev => { if (ev.target === d) { const r = d.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) d.close(); } };
    d.addEventListener('close', cortar);
    $('.ins').onclick = ev => { const k = ev.target.dataset.m; if (k) elegir(k); };
    $('.cu').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; sel = +b.dataset.i; reposo(); sonar(); };
    $('input').onchange = ev => fija = ev.target.checked;
    $('.pie').onclick = ev => { const v = +ev.target.dataset.a; if (!v) return; A4 = Math.max(415, Math.min(466, A4 + v)); $('.la').textContent = A4; try { localStorage.setItem('afin_a4', A4); } catch (e) {} };
    $('.mic').onclick = encender;
    document.addEventListener('visibilitychange', () => { if (!d.open) return; if (document.hidden) cortar(); else encender(); });
  }

  function elegir(k) {
    modo = k; sel = 0; his = [];
    d.querySelectorAll('.ins button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === k));
    const I = INST[k];
    $('.cu').hidden = $('label').hidden = !I.s;
    $('.cu').innerHTML = I.s ? I.s.map((s, i) => `<button type="button" data-i="${i}" aria-label="Escuchar ${i + 1}${I.c === 'par' ? 'º par' : 'ª cuerda'}, ${nom(s.m)}"><small>${i + 1}${I.c === 'par' ? 'º' : 'ª'}</small>${nom(s.m)}</button>`).join('') : '';
    reposo();
  }
  const cual = () => { const I = INST[modo]; return `${sel + 1}${I.c === 'par' ? 'º par' : 'ª cuerda'}${I.s[sel].o ? ' (en octava)' : ''}`; };
  function marcar(ok) { d.querySelectorAll('.cu button').forEach((b, i) => { b.classList.toggle('on', i === sel); b.classList.toggle('ok', i === sel && !!ok); }); }
  // La aguja va suave hacia la nota: más despacio cuanto más cerca está, para que no tiemble
  function mover(dt) { const z = meta - aguja; aguja += z * (1 - Math.exp(-dt / (Math.abs(z) < 4 ? 220 : 110))); const [x, y] = pt(gra(aguja), 100), l = $('.agu'); l.setAttribute('x2', x); l.setAttribute('y2', y); l.setAttribute('stroke', color); }
  function reposo() {
    his = []; aguja = meta = 0; color = 'var(--ink)'; nueva = true; verde = false; mover(0); $('.not').style.color = ''; $('.est').textContent = ''; marcar();
    $('.not').textContent = INST[modo].s ? nom(INST[modo].s[sel].m) : '–'; $('.cua').textContent = INST[modo].s ? cual() : 'Tocá cualquier nota';
  }

  // Nota de referencia, para afinar de oído. Mientras suena, el micrófono no la toma en cuenta
  function audio() { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); return ctx; }
  function sonar() {
    const c = audio(), s = INST[modo].s[sel]; sordo = performance.now() + 2300;
    [s.m, s.o].filter(Boolean).forEach((m, i) => {
      const f = frec(m), t = c.currentTime + .03 + i * .012, o = c.createOscillator(), p = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; p.type = 'lowpass'; p.frequency.setValueAtTime(Math.min(9000, f * 9), t); p.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.5), t + 1.7);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.24, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + 2.1);
      o.connect(p); p.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 2.2);
    });
  }

  // Altura de la nota (método de McLeod)
  function altura(x, sr) {
    const n = x.length; let e = 0; for (let i = 0; i < n; i++) e += x[i] * x[i]; if (Math.sqrt(e / n) < .006) return 0;
    const mx = Math.min(Math.floor(sr / 60), n >> 1), mn = Math.floor(sr / 1400), q = new Float32Array(mx);
    for (let t = mn; t < mx; t++) { let a = 0, m = 0; for (let i = 0; i < n - t; i++) { const u = x[i], v = x[i + t]; a += u * v; m += u * u + v * v; } q[t] = m > 0 ? 2 * a / m : 0; }
    const P = []; let t = mn; while (t < mx && q[t] > 0) t++;
    while (t < mx - 1) { while (t < mx - 1 && q[t] <= 0) t++; let b = t; while (t < mx - 1 && q[t] > 0) { if (q[t] > q[b]) b = t; t++; } if (q[b] > 0) P.push(b); }
    const top = Math.max(0, ...P.map(p => q[p])); if (top < .6) return 0;
    const k = P.find(p => q[p] >= .9 * top), a = q[k - 1] || 0, c = q[k + 1] || 0, z = a - 2 * q[k] + c;
    return sr / (k + (z ? .5 * (a - c) / z : 0));
  }
  // La cuerda más parecida: manda el nombre de la nota y la octava desempata
  function cercana(v) { let bi = 0, bd = 1e9; INST[modo].s.forEach((s, i) => { for (const m of [s.m, s.o].filter(Boolean)) { const z = v - m, p = ((z % 12) + 18) % 12 - 6, q = Math.abs(p) + Math.abs(Math.round((z - p) / 12)) * .6; if (q < bd) { bd = q; bi = i; } } }); return bi; }

  function oir(yo) {
    if (!escucha || yo !== vez) return;
    requestAnimationFrame(() => oir(yo));
    if (performance.now() < sordo) return;
    const t = performance.now(), dt = Math.min(100, t - previo); previo = t; mover(dt);
    an.getFloatTimeDomainData(buf);
    // Recién pulsada, la cuerda suena con el ruido del dedo y algo más alta: se la deja asentar antes de mover la aguja
    let e = 0; for (let i = buf.length - 512; i < buf.length; i++) e += buf[i] * buf[i]; e = Math.sqrt(e / 512);
    if (e > .008 && e > nivel * 1.6 && t - pulso > 130) { pulso = t; nueva = true; }
    nivel += (e - nivel) * (1 - Math.exp(-dt / 70));
    if (t - pulso < 130) { his = []; return; }
    const f0 = altura(buf, ctx.sampleRate); if (!f0) { if (t - oida > 250) { his = []; nueva = true; } return; }
    oida = t; his.push({ t, f: f0 }); while (t - his[0].t > 200) his.shift();
    const o = his.map(h => h.f).sort((a, b) => a - b), n = o.length;
    if (nueva) { // primera lectura: solo cuando las últimas coinciden entre sí
      if (n < 4 || t - his[0].t < 80) return;
      const q = n >> 3; if (1200 * Math.log2(o[n - 1 - q] / o[q]) > 12 && t - pulso < 600) return;
      nueva = false;
    }
    const v = 69 + 12 * Math.log2(o[n >> 1] / A4);
    let m = Math.round(v), lejos = false;
    if (INST[modo].s) {
      if (!fija) sel = cercana(v);
      const s = INST[modo].s[sel]; m = s.m + 12 * Math.round((v - s.m) / 12); lejos = Math.abs(v - m) > 3;
      $('.cua').textContent = lejos ? `${cual()}: ahora suena ${nom(Math.round(v))}` : cual();
    } else $('.cua').textContent = '';
    const c = (v - m) * 100, a = Math.abs(c); verde = a <= (verde ? 6 : 5); const col = verde ? 'light-dark(#157a3c,#3dcb75)' : a <= 15 ? 'light-dark(#9a5b00,#e3a33a)' : 'light-dark(#b3261e,#ee6b55)';
    $('.not').textContent = nom(m); $('.not').style.color = $('.est').style.color = col; meta = Math.max(-55, Math.min(55, c)); color = col; marcar(verde);
    const tx = verde ? 'Afinada' : c < 0 ? 'Está baja: tensá de a poco' : 'Está alta: aflojá de a poco'; if ($('.est').textContent !== tx) $('.est').textContent = tx;
  }

  async function encender() {
    if (escucha) return;
    const yo = ++vez; $('.mic').hidden = true; $('.men').textContent = 'Encendiendo el micrófono…';
    try {
      try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) {}
      const c = audio(), f = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (yo !== vez || !d.open) { f.getTracks().forEach(t => t.stop()); return; }
      flujo = f; const p = c.createBiquadFilter(); p.type = 'highpass'; p.frequency.value = 50;
      an = c.createAnalyser(); an.fftSize = 2048; buf = new Float32Array(2048); c.createMediaStreamSource(f).connect(p); p.connect(an);
      if (c.state !== 'running') await c.resume(); if (yo !== vez) return;
      escucha = true; his = []; $('.men').textContent = INST[modo].s ? 'Tocá una cuerda al aire y dejala sonar. Si tocás una cuerda de acá arriba, escuchás cómo tiene que sonar.' : 'Tocá una nota y dejala sonar.';
      oir(yo); navigator.wakeLock?.request('screen').then(w => { if (yo === vez) luz = w; else w.release(); }).catch(() => {});
    } catch (e) {
      if (yo !== vez) return;
      $('.mic').hidden = false; $('.men').textContent = 'No pude usar el micrófono. Fijate que el navegador tenga permiso y volvé a probar. Mientras tanto podés afinar de oído: tocá una cuerda de acá arriba para escuchar su nota.';
    }
  }
  function cortar() {
    vez++; escucha = false; flujo?.getTracks().forEach(t => t.stop()); flujo = null; luz?.release?.().catch(() => {}); luz = null; sordo = 0;
    if (!d.open) { ctx?.close(); ctx = null; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} }
  }
  armar();
  return { abrir(k) { fija = $('input').checked = false; $('.la').textContent = A4; elegir(INST[k] ? k : 'cromatico'); d.showModal(); d.scrollTop = 0; encender(); } };
})();
