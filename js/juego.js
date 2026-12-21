'use strict';
const $ = s => document.querySelector(s);
const NIVELES = { facil: [9, 9, 10, 120], medio: [16, 16, 40, 420], dificil: [16, 30, 99, 900] };
const TEMAS = {
  oceano: { tapa: '#127c8a', abierta: '#d9f1ee', fondo: '#06283a', acento: '#ffb547' },
  coral:  { tapa: '#d9536f', abierta: '#ffe9e3', fondo: '#3a1030', acento: '#ffd166' },
  alga:   { tapa: '#3f8f4f', abierta: '#eef6d8', fondo: '#0d2b20', acento: '#d6f25a' },
  perla:  { tapa: '#6c6fc4', abierta: '#f4f2ff', fondo: '#1d1b45', acento: '#7ff0e0' }
};
const LOGROS = { primera: 'Primera inmersión: gana una partida', puro: 'Instinto: gana sin banderas', solo: 'A pulmón: gana sin usar el sónar', rayo: 'Torpedo: gana en menos de 30 s' };

// localStorage puede fallar (modo privado), así que va protegido
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let colores = leer('colores', TEMAS.oceano);
let datos = leer('datos', { jugadas: 0, ganadas: 0, records: {}, logros: [] });
let sonido = leer('sonido', true);
let p; // partida actual

/* Colores y sonido */
function pintar() {
  for (const [k, v] of Object.entries(colores)) {
    document.documentElement.style.setProperty('--' + k, v);
    $(`[data-color=${k}]`).value = v;
  }
  guardar('colores', colores);
}
let audio;
function tono(freq, dur = .08, tipo = 'sine') {
  if (!sonido) return;
  audio ??= new AudioContext();
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = tipo; o.frequency.value = freq;
  g.gain.setValueAtTime(.08, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + dur);
  o.connect(g).connect(audio.destination);
  o.start(); o.stop(audio.currentTime + dur);
}

/* Partida */
function nueva() {
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  const dif = $('#dif').value, modo = $('#modo').value;
  let [f, c, m, limite] = NIVELES[dif] || [];
  if (!f) {
    const num = (id, min, max) => Math.min(max, Math.max(min, Math.floor(+$(id).value) || min));
    f = num('#f', 5, 30); c = num('#c', 5, 40); m = num('#m', 1, f * c - 9);
    limite = Math.max(60, m * 10);
  }
  p = { f, c, m, limite, dif, modo, t: 0, vidas: modo === 'vidas' ? 3 : 1, sonar: 3,
        iniciada: false, fin: false, marco: false, usoSonar: false, usoBandera: false,
        celdas: Array.from({ length: f * c }, () => ({})) };

  $('#inicio').hidden = true; $('#juego').hidden = false;
  const t = $('#tablero');
  t.style.setProperty('--s', Math.max(28, Math.min(56, Math.floor((innerWidth - 80) / c) - 3, Math.floor((innerHeight - 260) / f) - 3)) + 'px');
  t.style.gridTemplateColumns = `repeat(${c}, var(--s))`;
  t.replaceChildren(...p.celdas.map((x, i) => {
    x.el = document.createElement('button');
    x.el.className = 'celda';
    x.el.dataset.i = i;
    x.el.setAttribute('aria-label', `Fila ${Math.floor(i / c) + 1}, columna ${i % c + 1}`);
    return x.el;
  }));
  $('#bbandera').setAttribute('aria-pressed', false);
  hud();
}

function vecinas(i) {
  const r = Math.floor(i / p.c), k = i % p.c, v = [];
  for (let y = r - 1; y <= r + 1; y++)
    for (let x = k - 1; x <= k + 1; x++)
      if (y >= 0 && y < p.f && x >= 0 && x < p.c && (y !== r || x !== k)) v.push(y * p.c + x);
  return v;
}

// Las minas se colocan tras el primer clic: nunca se pierde de entrada
function sembrar(inicio) {
  const libres = new Set([inicio, ...vecinas(inicio)]);
  const posibles = p.celdas.map((_, i) => i).filter(i => !libres.has(i));
  for (let n = 0; n < p.m; n++) {
    const [i] = posibles.splice(Math.floor(Math.random() * posibles.length), 1);
    p.celdas[i].mina = true;
  }
  p.celdas.forEach((x, i) => x.n = vecinas(i).filter(v => p.celdas[v].mina).length);
  p.iniciada = true;
}

function abrir(i) {
  const cola = [i];
  while (cola.length && !p.fin) {
    const j = cola.pop(), x = p.celdas[j];
    if (x.abierta || x.bandera) continue;
    x.abierta = true;
    x.el.classList.add('abierta');
    if (x.mina) {
      x.el.classList.add('mina'); x.el.textContent = '💣';
      p.vidas--; tono(90, .5, 'sawtooth');
      if (!p.vidas) return terminar(false, 'Has tocado una mina.');
      continue;
    }
    x.el.textContent = x.n || '';
    if (x.n) x.el.classList.add('n' + x.n);
    else cola.push(...vecinas(j));
  }
}

function comprobar() {
  if (!p.fin && p.celdas.every(x => x.mina || x.abierta)) terminar(true);
  hud();
}

function jugar(i) {
  if (p.fin) return;
  const x = p.celdas[i];
  if (p.marco && !x.abierta) return bandera(i);
  if (x.bandera) return;
  if (!p.iniciada) sembrar(i);
  if (!x.abierta) { tono(520); abrir(i); }
  else if (x.n) { // abrir vecinas si las banderas (y minas ya vistas) cuadran
    const v = vecinas(i);
    const marcadas = v.filter(j => p.celdas[j].bandera || (p.celdas[j].abierta && p.celdas[j].mina)).length;
    if (marcadas === x.n) v.forEach(abrir);
  }
  comprobar();
}

function bandera(i) {
  const x = p.celdas[i];
  if (p.fin || x.abierta) return;
  x.bandera = !x.bandera;
  p.usoBandera = true;
  x.el.textContent = x.bandera ? '🚩' : '';
  tono(x.bandera ? 760 : 360);
  hud();
}

function sonar() {
  if (p.fin || !p.iniciada || !p.sonar) return;
  const seguras = p.celdas.map((x, i) => i).filter(i => !p.celdas[i].mina && !p.celdas[i].abierta && !p.celdas[i].bandera);
  if (!seguras.length) return;
  p.sonar--; p.usoSonar = true;
  tono(1200, .6);
  abrir(seguras[Math.floor(Math.random() * seguras.length)]);
  comprobar();
}

function hud() {
  const marcadas = p.celdas.filter(x => x.bandera || (x.abierta && x.mina)).length;
  const s = Math.max(0, Math.ceil(p.modo === 'crono' ? p.limite - p.t : Math.floor(p.t)));
  $('#minas').textContent = '💣 ' + (p.m - marcadas);
  $('#tiempo').textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  $('#vidas').textContent = p.modo === 'vidas' ? '❤️'.repeat(p.vidas) : '';
  $('#bsonar').textContent = `📡 Sónar ${p.sonar}`;
}

function terminar(gana, motivo) {
  p.fin = true;
  datos.jugadas++;
  let extra = motivo;
  if (gana) {
    datos.ganadas++;
    extra = `Campo despejado en ${p.t.toFixed(1)} s.`;
    const clave = `${p.modo} / ${p.dif}`;
    if (p.dif !== 'libre' && !p.usoSonar && !(datos.records[clave] <= p.t)) {
      datos.records[clave] = +p.t.toFixed(1);
      extra += ' ¡Nuevo récord!';
    }
    const nuevos = { primera: true, puro: !p.usoBandera, solo: !p.usoSonar, rayo: p.t < 30 };
    for (const k in nuevos)
      if (nuevos[k] && !datos.logros.includes(k)) datos.logros.push(k);
    [523, 659, 784, 1047].forEach((n, i) => setTimeout(tono, i * 120, n, .2));
    confeti();
  }
  p.celdas.filter(x => x.mina && !x.bandera).forEach(x => x.el.textContent = '💣');
  guardar('datos', datos);
  const partida = p;
  setTimeout(() => { if (p === partida && !$('#juego').hidden) info(gana ? '¡Victoria!' : 'Hundido', extra, true); }, 700);
}

function info(titulo, html, repetir) {
  $('#titulo').textContent = titulo;
  $('#texto').innerHTML = html;
  $('#otra').hidden = !repetir;
  $('#info [data-a=salir]').hidden = !repetir;
  $('#info').showModal();
}

function confeti() {
  for (let i = 0; i < 90; i++) {
    const e = document.createElement('i');
    e.className = 'confeti';
    e.style.cssText = `left:${Math.random() * 100}vw;background:hsl(${Math.random() * 360} 90% 65%);animation-delay:${Math.random()}s`;
    document.body.append(e);
    setTimeout(() => e.remove(), 3600);
  }
}

function pausar() {
  if (p && !p.fin && !$('#juego').hidden && !document.querySelector('dialog[open]')) $('#pausa').showModal();
}

/* Acciones de los botones */
const ACCIONES = {
  jugar: nueva, reiniciar: nueva, sonar, pausa: () => p.fin ? info('Partida terminada', '', true) : pausar(),
  seguir: () => $('#pausa').close(),
  ajustes: () => $('#ajustes').showModal(),
  cerrar: e => e.closest('dialog').close(),
  salir: () => {
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    $('#juego').hidden = true; $('#inicio').hidden = false;
  },
  bandera: e => { p.marco = !p.marco; e.setAttribute('aria-pressed', p.marco); },
  logros: () => info('Récords y logros',
    `<p>Ganadas: ${datos.ganadas} de ${datos.jugadas}</p><br>` +
    (Object.entries(datos.records).map(([k, v]) => `<p>${k}: ${v} s</p>`).join('') || '<p>Aún no hay récords. ¡Gana una partida!</p>') + '<br>' +
    Object.entries(LOGROS).map(([k, v]) => `<p>${datos.logros.includes(k) ? '🏆' : '🔒'} ${v}</p>`).join(''))
};

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.a) ACCIONES[b.dataset.a](b);
  if (b.dataset.tema) { colores = { ...TEMAS[b.dataset.tema] }; pintar(); }
});

/* Ratón y táctil */
const tablero = $('#tablero');
let espera, mantenida = false;
tablero.addEventListener('pointerdown', e => {
  mantenida = false;
  const i = e.target.dataset.i;
  if (i !== undefined && e.pointerType !== 'mouse')
    espera = setTimeout(() => { mantenida = true; bandera(+i); }, 400);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(n => tablero.addEventListener(n, () => clearTimeout(espera)));
$('#marco').addEventListener('scroll', () => clearTimeout(espera));
tablero.addEventListener('contextmenu', e => {
  e.preventDefault();
  clearTimeout(espera);
  if (!mantenida && e.target.dataset.i !== undefined) {
    bandera(+e.target.dataset.i);
    if (e.pointerType === 'touch') mantenida = true;
  }
});
tablero.addEventListener('click', e => {
  if (!mantenida && e.target.dataset.i !== undefined) jugar(+e.target.dataset.i);
  mantenida = false;
});

/* Teclado */
document.addEventListener('keydown', e => {
  if ($('#juego').hidden || document.querySelector('dialog[open]')) return;
  const k = e.key.toLowerCase(), i = document.activeElement.dataset.i;
  if (k === 'p' || k === 'escape') { e.preventDefault(); pausar(); }
  else if (k === 's') sonar();
  else if (k === 'f' && i !== undefined) bandera(+i);
  else if (k.startsWith('arrow')) {
    e.preventDefault();
    const paso = { arrowleft: -1, arrowright: 1, arrowup: -p.c, arrowdown: p.c }[k];
    p.celdas[i === undefined ? 0 : +i + paso]?.el.focus();
  }
});

/* Reloj: solo avanza sin ventanas abiertas */
let antes = performance.now();
setInterval(() => {
  const ahora = performance.now(), dt = (ahora - antes) / 1000;
  antes = ahora;
  if (!p || p.fin || !p.iniciada || $('#juego').hidden || document.querySelector('dialog[open]')) return;
  p.t += dt;
  if (p.modo === 'crono' && p.t >= p.limite) terminar(false, 'Te has quedado sin oxígeno.');
  hud();
}, 100);
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });

$('#dif').addEventListener('change', e => $('#libre').hidden = e.target.value !== 'libre');
document.querySelectorAll('[data-color]').forEach(el =>
  el.addEventListener('input', () => { colores = { ...colores, [el.dataset.color]: el.value }; pintar(); }));
$('#sonido').checked = sonido;
$('#sonido').addEventListener('change', e => { sonido = e.target.checked; guardar('sonido', sonido); });
pintar();
