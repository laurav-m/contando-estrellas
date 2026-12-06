const $ = id => document.getElementById(id);
const canvas = $('c');
const g = canvas.getContext('2d');
const W = 960, H = 540;              // resolución interna; el CSS escala el canvas
const rnd = Math.random;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isTouch = matchMedia('(pointer:coarse)').matches;

const FORK_TEXT = 'HECHO DE MENOS ESE ....';   // mensaje antes de los dos arbustos del nivel 2
const FORK_TIME = 4.2;                        // segundos que se queda en pantalla

/* ---------- estado ---------- */
let state = 'menu';                  // menu | play | over | win
let level = 0;
let lives = 3, stars = 0, starsAtStart = 0;
let paused = false;
let time = 0, levelTime = 0;
let camX = 0, camY = 0;
let msg = '', msgTimer = 0;
let transition = null;
let platforms = [], pickups = [], checkpoints = [], goal = null;
let particles = [], meteors = [];
let player, respawn;
let waterY = 0, meteorTimer = 0;
let invul = 0, jumpBuffer = 0, coyote = 0;
let bottomLimit = 800, finishTimer = 0, beat = 0;
let fork = null, forkHint = 0;       // bifurcación del nivel 2 y su mensaje
const keys = {};
const bgStars = [...Array(140)].map(() => [rnd() * W, rnd() * H, rnd() * 1.6 + .5]);

const LEVELS = [
  { name: 'ROTO', color: '#d6212b', deathText: 'Roto me dejas al no pasar de nivel', notes: [196, 233, 262, 294, 175] },
  { name: 'RAYITO DE LUZ', color: '#fff', deathText: 'Ahora solo veo lo rojo que están mis ojos desde que no estás tú', notes: [330, 392, 440, 523, 587] },
  { name: 'SI FUERA POR MÍ', color: '#fff', deathText: 'Si fuera x mí no terminaría tu partida aquí', notes: [262, 311, 349, 392, 466] },
  { name: 'FUGAZ', color: '#ff4a55', deathText: 'Entiéndelo, somos iguales: hasta nuestro amor fue fugaz', notes: [220, 247, 294, 330, 392] },
  { name: 'CONTANDO ESTRELLAS', color: '#ffe27a', deathText: 'Las estrellas siguen esperándote', notes: [262, 330, 392, 494, 523] }
];

/* ---------- utilidades de dibujo ---------- */
const hexToRgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));

// mezcla dos colores hex (t va de 0 a 1)
function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join() + ')';
}

function gradient(top, bottom) {
  const q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, top);
  q.addColorStop(1, bottom);
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
}

// camino de una estrella de 5 puntas (r = radio exterior, ir = interior)
function starPath(c, x, y, r, ir, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + i * Math.PI / 5;
    const q = i % 2 ? ir : r;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
}

// rectángulo redondeado a mano (roundRect no existe en navegadores viejos)
function roundBox(x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    particles.push({ x, y, vx: (rnd() - .5) * 320, vy: -rnd() * 320, life: .9, color });
  }
}

/* ---------- audio ---------- */
let audioCtx;

// los navegadores solo dejan arrancar el audio tras un toque o clic
function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state == 'suspended') audioCtx.resume();
}

function tone(freq, dur, type = 'sine', vol = .08, freqEnd) {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const amp = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
  amp.gain.setValueAtTime(vol, t);
  amp.gain.exponentialRampToValueAtTime(.0001, t + dur);
  osc.connect(amp);
  amp.connect(audioCtx.destination);
  osc.start();
  osc.stop(t + dur);
}

const SFX = {
  jmp: () => tone(300, .15, 'square', .04, 620),
  star: () => { tone(880, .1, 'triangle', .08); setTimeout(() => tone(1320, .15, 'triangle', .08), 90); },
  brk: () => tone(1000, .3, 'sawtooth', .05, 90),
  die: () => tone(420, .5, 'sawtooth', .06, 60),
  cp: () => tone(520, .25, 'sine', .08, 780),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .35, 'triangle', .08), i * 140))
};
const sfx = name => SFX[name]();

// música ambiente: notas sueltas de cada nivel, una cada medio segundo
setInterval(() => {
  if (!audioCtx) return;
  const notes = LEVELS[state == 'menu' ? 1 : level].notes;
  beat++;
  tone(notes[(beat * 3 + (beat >> 2)) % notes.length], 1.3, 'sine', .03);
  if (beat % 4 == 0) tone(notes[0] / 2, 1.8, 'triangle', .035);
}, 520);

/* ---------- el personaje ---------- */
// o.sil = silueta negra, o.w = fase de caminar, o.air = en el aire, o.d = dirección,
// o.m = estado de ánimo (n, happy, sad, hurt), o.up = brazos arriba, o.re = ojos rojos
function drawHero(c, x, y, scale, o = {}) {
  const sil = o.sil;
  const col = f => sil ? '#000' : f;
  const swing = o.air ? 0 : Math.sin(o.w || 0) * 6;
  const spread = o.air ? 4 : 0;
  const mood = o.m || 'n';

  c.save();
  c.translate(x, y);
  c.scale(scale * (o.d || 1), scale);

  const rect = (rx, ry, rw, rh, f) => { c.fillStyle = col(f); c.fillRect(rx, ry, rw, rh); };
  const ball = (bx, by, r, f) => { c.fillStyle = col(f); c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill(); };

  // piernas y zapatillas
  rect(-9 + swing - spread, -20, 8, 18, '#3b3a52');
  rect(1 - swing + spread, -20, 8, 18, '#3b3a52');
  rect(-10 + swing - spread, -3, 11, 4, '#f4f4f4');
  rect(-swing + spread, -3, 11, 4, '#f4f4f4');
  if (sil) rect(-11, -20, 22, 6, '#000');

  // torso
  rect(-12, -46, 24, 28, '#e9dcc0');
  rect(-4, -46, 8, 14, '#fff');
  rect(-6, -48, 12, 4, '#4a2c1a');

  // brazos
  if (o.up) {
    rect(-17, -72, 5, 26, '#e9dcc0'); rect(12, -72, 5, 26, '#e9dcc0');
    rect(-17, -74, 5, 4, '#4a2c1a'); rect(12, -74, 5, 4, '#4a2c1a');
  } else {
    rect(-16, -46, 5, 24, '#e9dcc0'); rect(11, -46, 5, 24, '#e9dcc0');
    rect(-16, -26, 5, 4, '#4a2c1a'); rect(11, -26, 5, 4, '#4a2c1a');
    rect(-12, -20, 24, 2, '#4a2c1a');
  }

  // detalles de la camiseta
  rect(5, -40, 5, 5, '#c8242c');
  rect(-1, -34, 2, 2, '#fff6e0'); rect(-1, -28, 2, 2, '#fff6e0');
  rect(-1, -44, 2, 3, '#cfd3da');

  // cabeza y pelo
  ball(0, -56, 10, '#f0cfae');
  [[-8, -63, 6], [0, -68, 7], [8, -63, 6], [-11, -57, 4], [11, -57, 4], [4, -63, 5], [-4, -63, 5]]
    .forEach(q => ball(q[0], q[1], q[2], '#3a2216'));

  // cara (en silueta no se pinta)
  if (!sil) {
    const eye = o.re ? '#d22' : '#2a1a10';
    const sad = mood == 'sad' ? 1 : 0;

    c.strokeStyle = '#2a1a10'; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-8, -61 + sad); c.lineTo(-2, -60 - sad);
    c.moveTo(2, -60 - sad); c.lineTo(8, -61 + sad);
    c.stroke();
    ball(-4, -56, 1.8, eye);
    ball(4, -56, 1.8, eye);

    c.strokeStyle = '#c9a98a'; c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-6, -53); c.lineTo(-2, -53);
    c.moveTo(2, -53); c.lineTo(6, -53);
    c.stroke();

    c.strokeStyle = '#7a4a3a'; c.lineWidth = 1.5;
    c.beginPath();
    if (mood == 'happy') c.arc(0, -52, 4, .1, 3);
    else if (mood == 'sad') c.arc(0, -48, 3, 3.3, 6.1);
    else if (mood == 'hurt') c.arc(0, -49, 2, 0, 7);
    else { c.moveTo(-3, -49); c.lineTo(3, -49); }
    c.stroke();

    if (mood == 'sad') { ball(-5, -51, 1.2, '#7ec8ff'); ball(5, -50, 1.2, '#7ec8ff'); }
  }
  c.restore();
}

/* ---------- niveles ---------- */
function addPlatform(o) {
  const p = Object.assign({ h: 14, ox: o.x, oy: o.y }, o);
  platforms.push(p);
  return p;
}

function loadLevel(i) {
  level = i;
  platforms = []; pickups = []; checkpoints = []; particles = []; meteors = [];
  goal = null; fork = null;
  finishTimer = 0; levelTime = 0; msgTimer = 0; forkHint = 0;
  starsAtStart = stars;
  let lastX = 0, lastY = 0;

  if (i < 2) {
    // niveles 0 y 1: se avanza hacia la derecha
    addPlatform({ x: -200, y: 420, w: 500, k: i ? 'bush' : 'chain' });
    let x = 300;
    const count = i ? 30 : 32;
    const swap = rnd() < .5;     // sortea en qué arbusto queda la opción correcta

    for (let j = 1; j <= count; j++) {
      const w = i ? 150 : (j % 3 == 1 ? 110 : 130);
      let y = 420 + Math.sin(j * .8) * (i ? 55 : 70);
      const kind = i ? 'bush' : (j % 3 == 1 ? 'glass' : 'chain');
      x += 95;
      if (i && j >= 14 && j <= 15) y = 420;   // tramo plano después de la bifurcación
      if (i && j == 13) y = 360;              // plataforma de salida, un poco más alta

      if (i && j == 14) {
        // bifurcación: el arbusto de abajo se alcanza bajando andando desde la plataforma anterior
        // (sin saltar) y el de arriba está más alto, así que hay que saltar. Uno de los dos es el
        // equivocado y te cuesta una vida.
        fork = { x, shown: false };
        addPlatform({ x, y: 290, w, k: 'bush', opt: 1, fake: !swap,
          lab: swap ? ['Rayito de luz'] : ['Esas noches contigo'] });
        addPlatform({ x: x - 95, y: 420, w: w + 95, k: 'bush', opt: 1, fake: swap,
          lab: swap ? ['Esas noches contigo'] : ['Rayito de luz'] });
      } else {
        addPlatform({ x, y, w, k: kind });
      }

      if (j % 2 == 0) pickups.push({ x: x + w / 2, y: y - 55 });
      if (j % 9 == 0) checkpoints.push({ x: x + w / 2, y });
      lastX = x + w / 2; lastY = y;
      x += w;
    }
    goal = { x: lastX + (i ? 60 : 0), y: lastY };
    if (i) addPlatform({ x: lastX + 40, y: lastY, w: 140, k: 'bush' });
    bottomLimit = 800;
    player = { x: 60, y: 420, vx: 0, vy: 0, d: 1, on: null, w: 0 };
  } else {
    // niveles 2, 3 y 4: se sube hacia arriba (y negativa)
    addPlatform({ x: 0, y: 0, w: 960, k: i == 2 ? 'sand' : 'cloud' });
    bottomLimit = 120;

    if (i < 4) {
      const c = i == 2
        ? { n: 22, dy: 85, w: 140, k: 'bar', cp: [7, 14], st: .9 }
        : { n: 24, dy: 85, w: 120, k: 'rbar', cp: [8, 16], st: .95 };
      for (let j = 1; j <= c.n; j++) {
        const x = 480 + Math.sin(j * c.st) * 250 - c.w / 2;
        const y = -j * c.dy;
        addPlatform({ x, y, w: c.w, k: c.k });
        if (j % 3 == 2) pickups.push({ x: x + c.w / 2, y: y - 45 });
        if (c.cp.includes(j)) checkpoints.push({ x: x + c.w / 2, y });
        lastX = x + c.w / 2; lastY = y;
      }
      if (i == 2) {
        // avión que sube y baja hasta la última plataforma
        addPlatform({ x: 420, y: -2155, w: 120, h: 12, k: 'plane', my: 325, per: 8, ph: 0 });
        addPlatform({ x: 380, y: -2440, w: 200, k: 'bar' });
        goal = { x: 480, y: -2440 };
        waterY = 160;
      } else {
        goal = { x: lastX, y: lastY - 45 };
      }
    } else {
      // nivel final: una estrella por canción
      const names = ['ROTO', 'RAYITO DE LUZ ft. Paula Koops', 'LUNES X MARTES', 'HASTA LOS HUESOS', 'MIL NOCHES',
        'SOY FAN', 'FONDO DE PANTALLA', 'SI FUERA POR MÍ', 'CONTACTO CERO', 'FUGAZ', 'CONTANDO ESTRELLAS'];
      for (let j = 1; j <= 11; j++) {
        const w = j == 11 ? 210 : 130;
        const x = 480 + Math.sin(j * 1.1) * 220 - w / 2;
        addPlatform({ x, y: -j * 95, w, k: 'star', lab: [names[j - 1]],
          mx: j % 2 && j < 11 ? 70 : 0, per: 4, ph: j, last: j == 11 });
      }
    }
    player = { x: 480, y: 0, vx: 0, vy: 0, d: 1, on: null, w: 0 };
  }

  respawn = { x: player.x, y: player.y };
  invul = 0;
  camX = i < 2 ? -60 : 0;
  camY = i < 2 ? 0 : -420;
}

/* ---------- flujo del juego ---------- */
function die() {
  if (invul > 0 || state != 'play' || finishTimer > 0) return;
  lives--;
  sfx('die');
  if (lives <= 0) {
    state = 'over';
    $('op').textContent = '«' + LEVELS[level].deathText + '»';
    $('ob').textContent = level ? 'REINICIAR NIVEL' : 'REINICIAR PARTIDA';
    show('over');
    return;
  }
  // volver al último checkpoint y recomponer las plataformas rotas
  player.x = respawn.x;
  player.y = respawn.y - 2;
  player.vx = player.vy = 0;
  player.on = null;
  invul = 1.4;
  platforms.forEach(p => { p.gone = 0; p.tm = null; });
  if (fork) fork.shown = false;
  if (level == 2) waterY = respawn.y + 260;
  meteors = [];
}

function again() {
  initAudio();
  lives = 3;
  stars = level ? starsAtStart : 0;
  loadLevel(level);
  state = 'play';
  show(null);
}

// en móvil/tablet pedimos pantalla completa para que desaparezca la barra del navegador
// (iPhone no lo permite: ahí hay que usar "Añadir a pantalla de inicio")
function goFullscreen() {
  if (!isTouch || document.fullscreenElement) return;
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) return;
  try { const r = req.call(el); if (r && r.catch) r.catch(() => {}); } catch (e) { /* si no deja, seguimos igual */ }
}

function play() {
  initAudio();
  goFullscreen();
  stars = 0;
  lives = 3;
  loadLevel(0);
  state = 'play';
  show(null);
}

// muestra una pantalla de las del HTML (o ninguna si id es null)
function show(id) {
  document.querySelectorAll('.scr').forEach(e => e.classList.remove('on'));
  if (id) $(id).classList.add('on');
  $('tc').style.display = (state == 'play' && isTouch) ? 'flex' : 'none';
  // si se oculta un botón con el dedo puesto, no llega el "pointerup": limpiamos a mano
  keys.l = keys.r = keys.j = 0;
  document.querySelectorAll('#tc button').forEach(b => b.classList.remove('down'));
}

function startTransition(cb) { transition = { t: 0, cb, done: 0 }; }

function landed(p) {
  if (p.k == 'glass' && p.tm == null) p.tm = 5;          // el cristal se rompe a los 5 s
  if (p.fake) { burst(p.x + p.w / 2, p.y, '#ff4a55', 20); die(); }   // arbusto equivocado: pierdes una vida
  if (p.k == 'star' && !p.got) {
    p.got = 1;
    stars++;
    sfx('star');
    burst(p.x + p.w / 2, p.y, '#ffe27a', 12);
    if (p.last) {
      finishTimer = 2.6;
      sfx('win');
      for (let i = 0; i < 60; i++) burst(p.x + p.w / 2, p.y - 20, '#ffe27a', 1);
    }
  }
}

function completeLevel() {
  if (finishTimer > 0 || transition) return;
  sfx('win');
  startTransition(() => loadLevel(level + 1));
}

function showWin() {
  state = 'win';
  $('wp').textContent = 'Lograste ' + stars + ' contar estrellas';
  show('win');
}

/* ---------- actualización ---------- */
function update(d) {
  levelTime += d;
  invul -= d;
  msgTimer -= d;
  forkHint -= d;

  // plataformas móviles y las que se rompen
  platforms.forEach(p => {
    p.dx = p.dy = 0;
    if (p.mx || p.my) {
      const s = Math.sin(time * 6.283 / p.per + p.ph);
      const nx = p.ox + s * (p.mx || 0);
      const ny = p.oy + s * (p.my || 0);
      p.dx = nx - p.x; p.dy = ny - p.y;
      p.x = nx; p.y = ny;
    }
    if (p.tm != null && !p.gone) {
      p.tm -= d;
      if (p.tm <= 0) {
        p.gone = 1;
        if (p.k == 'glass') { sfx('brk'); burst(p.x + p.w / 2, p.y, '#9fd8ff', 16); }
      }
    }
  });
  if (player.on && !player.on.gone) { player.x += player.on.dx; player.y += player.on.dy; }

  // movimiento horizontal
  const dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
  player.vx += (dir * 250 - player.vx) * Math.min(1, d * 14);
  if (dir) player.d = dir;
  player.x += player.vx * d;
  player.x = level < 2 ? Math.max(-190, player.x) : clamp(player.x, 12, 948);

  // salto: coyote time (deja saltar justo después de caer) y buffer (recuerda el toque)
  coyote = player.on ? .1 : coyote - d;
  jumpBuffer -= d;
  if (jumpBuffer > 0 && coyote > 0) {
    player.vy = -640;
    coyote = 0; jumpBuffer = 0;
    player.on = null;
    sfx('jmp');
  }

  // gravedad y aterrizaje
  player.vy = Math.min(900, player.vy + 1800 * d);
  const prevY = player.y;
  player.y += player.vy * d;
  player.on = null;
  if (player.vy >= 0) {
    for (const p of platforms) {
      if (!p.gone && player.x + 9 > p.x && player.x - 9 < p.x + p.w && prevY <= p.y + 6 && player.y >= p.y) {
        player.y = p.y; player.vy = 0; player.on = p;
        landed(p);
        break;
      }
    }
  }
  player.w += player.on ? Math.abs(player.vx) * d * .06 : 0;
  if (player.y > bottomLimit) die();

  // mensaje antes de los dos arbustos (nivel 2)
  if (fork && !fork.shown && player.x > fork.x - 420 && player.x < fork.x + 200) {
    fork.shown = true;
    forkHint = FORK_TIME;
  }

  // nivel 3: el agua sube
  if (level == 2) {
    waterY -= 26 * d;
    if (player.y - 18 > waterY) die();
  }

  // nivel 4: estrellas fugaces que hay que esquivar
  if (level == 3) {
    meteorTimer -= d;
    if (meteorTimer <= 0) {
      meteorTimer = 1.2 + rnd() * .6;
      meteors.push({ x: W + 40, y: camY + rnd() * H, vx: -(260 + rnd() * 320), vy: 60 + rnd() * 110 });
    }
    meteors.forEach(s => {
      s.x += s.vx * d; s.y += s.vy * d;
      if (Math.hypot(player.x - s.x, player.y - 22 - s.y) < 20) die();
    });
    meteors = meteors.filter(s => s.x > -80 && s.y < camY + H + 100);
  }

  // estrellas sueltas
  pickups.forEach(s => {
    if (!s.got && Math.hypot(player.x - s.x, player.y - 22 - s.y) < 26) {
      s.got = 1; stars++; sfx('star'); burst(s.x, s.y, '#ffe27a', 10);
    }
  });

  // checkpoints
  checkpoints.forEach(c => {
    if (!c.on && Math.abs(player.x - c.x) < 28 && Math.abs(player.y - c.y) < 70) {
      checkpoints.forEach(o => o.on = 0);
      c.on = 1;
      respawn = { x: c.x, y: c.y };
      msg = '¡Checkpoint!'; msgTimer = 1.5;
      sfx('cp');
    }
  });

  // meta (el nivel 5 termina con la última estrella)
  if (goal && level < 4 && Math.abs(player.x - goal.x) < (level >= 2 ? 50 : 28)
      && Math.abs(player.y - goal.y) < (level == 3 ? 70 : 60)) completeLevel();

  // cámara
  if (level < 2) camX = Math.max(-60, player.x - 380);
  else camY += (Math.min(player.y - 360, -420) - camY) * Math.min(1, d * 6);
}

function updateParticles(d) {
  particles.forEach(p => { p.x += p.vx * d; p.y += p.vy * d; p.vy += 700 * d; p.life -= d; });
  particles = particles.filter(p => p.life > 0);
}

/* ---------- dibujo: fondo ---------- */
function drawBackground() {
  if (level == 0) {
    gradient('#0b0306', '#2e0b12');
    g.fillStyle = '#17171c'; g.strokeStyle = '#4a4a52'; g.lineWidth = 3; g.setLineDash([10, 6]);
    for (let i = 0; i < 14; i++) {
      const x = ((i * 170 - camX * .3) % 2380 + 2380) % 2380 - 200;
      g.fillRect(x, 0, 24, H);
      g.beginPath(); g.moveTo(x + 90, 0); g.lineTo(x + 90, 200 + (i % 3) * 60); g.stroke();
    }
    g.setLineDash([]);
  } else if (level == 1) {
    gradient('#8fd6ff', '#fff3c4');
    g.fillStyle = '#fff6a8'; g.beginPath(); g.arc(780, 110, 50, 0, 7); g.fill();
    // dos capas de colinas con parallax
    [['#7cc47a', .2, 320, 50], ['#4fa95a', .4, 380, 40]].forEach(q => {
      g.fillStyle = q[0];
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) g.lineTo(x, q[2] + Math.sin((x + camX * q[1]) * .01) * q[3]);
      g.lineTo(W, H); g.fill();
    });
    for (let i = 0; i < 8; i++) {
      const x = ((i * 260 - camX * .5) % 2080 + 2080) % 2080 - 100;
      g.fillStyle = '#6b4a2b'; g.fillRect(x, 390, 10, 50);
      g.fillStyle = '#2f8a44'; g.beginPath(); g.arc(x + 5, 380, 30, 0, 7); g.fill();
    }
  } else if (level == 2) {
    // el cielo se oscurece a medida que se sube
    const t = clamp(-camY / 1800, 0, 1);
    gradient(mix('#ff8a5c', '#02030d', t), mix('#ffc2a1', '#0b1230', t));
    bgStars.forEach(s => { g.fillStyle = 'rgba(255,255,255,' + (t * .9) + ')'; g.fillRect(s[0], s[1], s[2], s[2]); });
    if (t < .8) {
      g.fillStyle = 'rgba(255,240,200,' + (1 - t) + ')';
      g.beginPath(); g.arc(480, 360 - camY * .3, 60, 0, 7); g.fill();
    }
    const horizon = -60 - camY;
    if (horizon < H) {
      g.fillStyle = '#2c6fa8'; g.fillRect(0, horizon, W, H);
      g.strokeStyle = '#bfe4ff'; g.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        for (let x = 0; x <= W; x += 16) g.lineTo(x, horizon + 14 + i * 18 + Math.sin(x * .03 + time * 2 + i) * 4);
        g.stroke();
      }
    }
  } else {
    gradient(level == 3 ? '#03061a' : '#02030d', level == 3 ? '#0b1640' : '#0a1440');
    bgStars.forEach((s, i) => {
      const x = ((s[0] - camX * .2) % W + W) % W;
      const y = ((s[1] - camY * .25) % H + H) % H;
      g.fillStyle = 'rgba(255,255,255,' + (.5 + .5 * Math.sin(time * 2 + i)) + ')';
      g.fillRect(x, y, s[2], s[2]);
    });
    if (level == 3) {
      g.fillStyle = 'rgba(20,26,60,.8)';
      for (let i = 0; i < 6; i++) {
        const x = (i * 190 + time * 8) % 1100 - 100;
        const y = ((i * 97 - camY * .5) % 700 + 700) % 700 - 80;
        g.beginPath(); g.ellipse(x, y, 90, 24, 0, 0, 7); g.fill();
      }
    }
  }
}

/* ---------- dibujo: plataformas, checkpoints y meta ---------- */
// etiqueta de una plataforma; en los arbustos de la bifurcación el nombre va dentro del propio arbusto
function drawLabel(p) {
  const isStar = p.k == 'star';
  const x = p.x + p.w / 2;
  g.textAlign = 'center';
  g.lineWidth = 3; g.strokeStyle = '#000'; g.fillStyle = '#fff';

  if (p.opt) {
    g.font = 'bold 14px sans-serif';
    const two = p.lab.length > 1;
    p.lab.forEach((t, i) => {
      const yy = p.y + (two ? 17 + i * 14 : 19);
      g.strokeText(t, x, yy); g.fillText(t, x, yy);
    });
    return;
  }

  g.font = 'bold ' + (isStar ? 11 : 13) + 'px sans-serif';
  p.lab.forEach((t, i) => {
    const yy = isStar ? p.y + 4 + i * 12 : p.y - 12 - (p.lab.length - 1 - i) * 14;
    g.strokeText(t, x, yy); g.fillText(t, x, yy);
  });
}

function drawPlatform(p) {
  if (p.gone) return;
  g.save();
  const x = p.x, y = p.y, w = p.w;

  if (p.k == 'chain') {
    g.fillStyle = '#3a3a40'; g.fillRect(x, y, w, 8);
    g.strokeStyle = '#9a9aa4'; g.lineWidth = 2;
    for (let a = x + 2; a < x + w - 12; a += 16) g.strokeRect(a, y - 3, 14, 12);
  } else if (p.k == 'glass') {
    const breaking = p.tm != null;
    g.fillStyle = breaking && p.tm < 2 ? 'rgba(255,120,120,.6)' : 'rgba(170,220,255,.55)';
    g.fillRect(x, y, w, 12);
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x, y, w, 12);
    if (breaking) {
      g.beginPath();
      for (let i = 0; i < (5 - p.tm) * 2; i++) { g.moveTo(x + 10 + i * 10, y); g.lineTo(x + 16 + i * 10, y + 12); }
      g.stroke();
      g.fillStyle = '#fff'; g.font = 'bold 14px sans-serif'; g.textAlign = 'center';
      g.fillText(Math.ceil(p.tm), x + w / 2, y - 8);
    }
  } else if (p.k == 'bush') {
    g.fillStyle = '#3f9b4a'; g.fillRect(x, y + 4, w, p.opt ? (p.lab.length > 1 ? 36 : 24) : 10);
    g.fillStyle = '#55bd5e';
    for (let a = x + 14; a < x + w; a += 26) { g.beginPath(); g.arc(a, y + 4, 14, Math.PI, 0); g.fill(); }
    g.fillStyle = '#ffd36b'; g.fillRect(x + 30, y - 2, 3, 3);
    g.fillStyle = '#ff9ec4'; g.fillRect(x + w - 40, y - 3, 3, 3);
  } else if (p.k == 'bar' || p.k == 'rbar') {
    g.shadowBlur = 12;
    g.shadowColor = p.k == 'bar' ? '#fff' : '#f22';
    g.fillStyle = p.k == 'bar' ? '#fff' : '#e0242f';
    g.fillRect(x, y, w, 8);
    g.shadowBlur = 0;
  } else if (p.k == 'sand' || p.k == 'cloud') {
    g.fillStyle = p.k == 'sand' ? '#e7c48e' : '#1a2350';
    g.fillRect(x, y, w, 200);
  } else if (p.k == 'plane') {
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + w / 2, y - 4, w / 2, 9, 0, 0, 7); g.fill();
    g.fillStyle = '#ff8a5c'; g.fillRect(x + 10, y - 2, w - 20, 3);
    g.beginPath(); g.moveTo(x + w / 2 - 10, y - 6); g.lineTo(x + w / 2 + 16, y - 30); g.lineTo(x + w / 2 + 24, y - 6); g.fill();
    g.fillStyle = '#9fd8ff'; g.fillRect(x + w - 28, y - 10, 10, 5);
  } else if (p.k == 'star') {
    const r = w * .5;
    g.shadowBlur = p.got ? 18 : 6;
    g.shadowColor = '#ffe27a';
    g.fillStyle = p.got ? '#ffd36b' : '#c9b37a';
    starPath(g, x + w / 2, y + r * .22, r * (p.last ? 1 : .8), r * .4, -Math.PI / 2 + p.ph * .05);
    g.fill();
    g.shadowBlur = 0;
  }

  if (p.lab) drawLabel(p);
  g.restore();
}

function drawCheckpoint(c) {
  const x = c.x, y = c.y;
  g.globalAlpha = c.on ? 1 : .55;
  if (c.on) { g.shadowBlur = 14; g.shadowColor = '#fff'; }

  if (level == 0) {            // corazón roto
    g.fillStyle = '#d6212b';
    g.beginPath(); g.moveTo(x, y - 14);
    g.bezierCurveTo(x - 24, y - 40, x - 10, y - 60, x, y - 44);
    g.bezierCurveTo(x + 10, y - 60, x + 24, y - 40, x, y - 14);
    g.fill();
    g.strokeStyle = '#000'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y - 44); g.lineTo(x - 4, y - 34); g.lineTo(x + 4, y - 28); g.lineTo(x - 2, y - 20); g.stroke();
  } else if (level == 1) {     // huella
    g.fillStyle = '#6b4a2b';
    g.beginPath(); g.ellipse(x, y - 8, 9, 7, 0, 0, 7); g.fill();
    [[-10, -20], [-3, -26], [5, -26], [12, -20]].forEach(q => { g.beginPath(); g.arc(x + q[0], y + q[1], 3.5, 0, 7); g.fill(); });
  } else if (level == 3) {     // mensaje
    g.fillStyle = '#fff'; roundBox(x - 18, y - 42, 36, 24, 6); g.fill();
    g.fillStyle = '#4a90e2'; g.fillRect(x - 12, y - 36, 24, 3); g.fillRect(x - 12, y - 30, 16, 3);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 6, y - 18); g.lineTo(x - 10, y - 12); g.lineTo(x, y - 18); g.fill();
  } else {                     // banderín
    g.fillStyle = '#ffd36b'; g.fillRect(x - 1, y - 36, 3, 36);
    g.fillStyle = '#ff6a4a'; g.fillRect(x + 2, y - 36, 16, 10);
  }
  g.globalAlpha = 1;
  g.shadowBlur = 0;
}

function drawGoal() {
  if (!goal) return;
  const x = goal.x, y = goal.y;
  if (level == 0) {            // puerta azul
    g.fillStyle = '#e8f4ff'; g.fillRect(x - 24, y - 86, 48, 72);
    g.fillStyle = '#4aa8ff'; g.fillRect(x - 20, y - 82, 40, 64);
    g.fillStyle = '#fff'; g.fillRect(x - 1, y - 82, 2, 64); g.fillRect(x - 20, y - 52, 40, 2);
    g.shadowBlur = 20; g.shadowColor = '#4aa8ff'; g.strokeStyle = '#4aa8ff';
    g.strokeRect(x - 24, y - 86, 48, 72);
    g.shadowBlur = 0;
  } else if (level == 1) {     // arco de salida
    g.fillStyle = '#6b4a2b';
    g.fillRect(x - 30, y - 80, 8, 80); g.fillRect(x + 22, y - 80, 8, 80); g.fillRect(x - 34, y - 86, 68, 10);
    g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center';
    g.fillText('SALIDA', x, y - 60);
  } else if (level == 2) {
    g.fillStyle = 'rgba(255,226,122,' + (.5 + .3 * Math.sin(time * 4)) + ')';
    g.beginPath(); g.arc(x, y - 60, 34, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center';
    g.fillText('SUBE', x, y - 56);
  } else if (level == 3) {     // estrella que parpadea
    g.shadowBlur = 30; g.shadowColor = '#fff8c0'; g.fillStyle = '#fff6c8';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const q = (i % 2 ? 10 : 30) * (1 + .1 * Math.sin(i * 3 + time * 3)) * (1 + .06 * Math.sin(time * 5));
      g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    g.closePath(); g.fill();
    g.shadowBlur = 0;
  }
}

/* ---------- dibujo: pantallas ---------- */
function drawPlay() {
  drawBackground();
  g.save();
  g.translate(-camX, -camY);

  // intro del nivel 1: la puerta de "OT" se abre
  if (level == 0 && levelTime < 3) {
    const o = clamp(levelTime / 1.4, 0, 1);
    g.fillStyle = '#000'; g.fillRect(10, 330, 80, 90);
    g.fillStyle = '#a31a22'; g.fillRect(10, 330, 80 * (1 - o), 90);
    g.fillStyle = '#ffd36b'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center';
    g.fillText('OT', 10 + 40 * (1 - o), 380);
  }

  platforms.forEach(drawPlatform);
  drawGoal();
  checkpoints.forEach(drawCheckpoint);

  pickups.forEach(s => {
    if (s.got) return;
    g.shadowBlur = 10; g.shadowColor = '#ffe27a'; g.fillStyle = '#ffd84d';
    starPath(g, s.x, s.y + Math.sin(time * 3 + s.x) * 4, 11, 5, time + s.x);
    g.fill();
    g.shadowBlur = 0;
  });

  if (level == 2) {            // el agua que sube
    g.fillStyle = 'rgba(36,110,170,.78)';
    g.beginPath(); g.moveTo(-10, waterY + 900);
    for (let x = -10; x <= W + 10; x += 20) g.lineTo(x, waterY + Math.sin(x * .03 + time * 2) * 7);
    g.lineTo(W + 10, waterY + 900); g.fill();
    g.strokeStyle = '#e8f6ff'; g.lineWidth = 3;
    g.beginPath();
    for (let x = -10; x <= W + 10; x += 20) g.lineTo(x, waterY + Math.sin(x * .03 + time * 2) * 7);
    g.stroke();
  }

  meteors.forEach(s => {
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * .18, s.y - s.vy * .18); g.stroke();
    g.fillStyle = '#ffe27a'; starPath(g, s.x, s.y, 10, 4, time * 5); g.fill();
  });

  // el jugador parpadea mientras es invulnerable
  const blink = invul > 0 && Math.floor(time * 20) % 2;
  if (!blink && !(level == 0 && levelTime < .8)) {
    drawHero(g, player.x, player.y, .62, {
      w: player.w, d: player.d, air: !player.on,
      m: invul > .9 ? 'hurt' : finishTimer > 0 ? 'happy' : 'n',
      up: finishTimer > 0
    });
  }

  particles.forEach(p => { g.globalAlpha = clamp(p.life, 0, 1); g.fillStyle = p.color; g.fillRect(p.x, p.y, 4, 4); });
  g.globalAlpha = 1;
  g.restore();

  // destello al terminar el juego
  if (finishTimer > 0) {
    g.fillStyle = 'rgba(255,250,210,' + (.35 * Math.pow(Math.sin(time * 8), 2)) + ')';
    g.fillRect(0, 0, W, H);
  }

  // HUD
  g.textAlign = 'right'; g.fillStyle = '#ffd84d'; g.font = 'bold 26px sans-serif';
  g.shadowColor = '#000'; g.shadowBlur = 4;
  g.fillText('★ ' + stars, W - 18, 36);
  g.textAlign = 'left'; g.fillStyle = '#ff4a55'; g.font = '26px sans-serif';
  g.fillText('♥'.repeat(lives) + '♡'.repeat(3 - lives), 18, 36);
  g.textAlign = 'center'; g.fillStyle = '#fffc'; g.font = 'bold 14px sans-serif';
  g.fillText(LEVELS[level].name, W / 2, 26);
  if (msgTimer > 0) {
    g.fillStyle = 'rgba(255,255,255,' + clamp(msgTimer, 0, 1) + ')';
    g.font = 'bold 20px sans-serif';
    g.fillText(msg, W / 2, 70);
  }

  // título del nivel al empezar
  const titleAlpha = levelTime < .4 ? levelTime / .4 : levelTime < 2.2 ? 1 : Math.max(0, (2.6 - levelTime) / .4);
  if (titleAlpha > 0) {
    g.globalAlpha = titleAlpha;
    g.fillStyle = LEVELS[level].color;
    g.font = 'bold 60px "Arial Narrow",Arial,sans-serif';
    g.shadowBlur = 14;
    g.fillText(LEVELS[level].name, W / 2, 250);
    g.globalAlpha = 1;
  }
  g.shadowBlur = 0;

  // mensaje de la bifurcación del nivel 2
  if (forkHint > 0) {
    g.globalAlpha = clamp(Math.min(forkHint, (FORK_TIME - forkHint) * 4), 0, 1);
    g.font = 'bold 34px "Arial Narrow",Arial,sans-serif';
    g.textAlign = 'center';
    const tw = g.measureText(FORK_TEXT).width + 56;
    roundBox(W / 2 - tw / 2, 92, tw, 56, 14);
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fill();
    g.fillStyle = '#ffe27a';
    g.fillText(FORK_TEXT, W / 2, 130);
    g.globalAlpha = 1;
  }

  if (paused) {
    g.fillStyle = '#000a'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.font = 'bold 54px sans-serif';
    g.fillText('PAUSA', W / 2, H / 2);
    g.font = '18px sans-serif';
    g.fillText(isTouch ? 'Toca la pantalla para continuar' : 'ESC para continuar', W / 2, H / 2 + 36);
  }
}

function drawMenu() {
  gradient('#0a1440', '#ff8a3d');
  const q = g.createLinearGradient(0, 150, 0, H);
  q.addColorStop(0, 'rgba(168,50,90,0)');
  q.addColorStop(.6, 'rgba(214,70,60,.7)');
  q.addColorStop(1, 'rgba(255,140,60,.9)');
  g.fillStyle = q; g.fillRect(0, 150, W, H);

  // colina negra del fondo
  g.fillStyle = '#000';
  g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 20) g.lineTo(x, 450 + Math.sin(x * .012) * 14);
  g.lineTo(W, H); g.fill();

  // constelación
  const pts = [[300, 190], [390, 260], [330, 350], [480, 160], [600, 250], [650, 370], [740, 200], [560, 330]];
  g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.setLineDash([4, 7]);
  g.beginPath();
  [0, 1, 2, 1, 3, 4, 5, 4, 6, 4, 7].forEach(i => g.lineTo(pts[i][0], pts[i][1]));
  g.stroke(); g.setLineDash([]);
  pts.forEach((p, i) => {
    g.strokeStyle = '#fff'; g.lineWidth = 2;
    starPath(g, p[0], p[1] + Math.sin(time * 2 + i) * 3, 12, 5, i);
    g.stroke();
  });

  drawHero(g, 480, 452, 2.7, { sil: 1, w: time * 6, d: 1 });

  g.textAlign = 'center';
  g.save(); g.translate(W / 2, 92); g.rotate(-.04);
  g.fillStyle = '#fff'; g.font = 'italic 46px "Segoe Script","Bradley Hand","Brush Script MT",cursive';
  g.fillText('javicrespo', 0, 0);
  g.restore();
  g.fillStyle = '#fff'; g.font = 'bold 52px "Arial Narrow","Roboto Condensed",Arial,sans-serif';
  g.shadowColor = '#0008'; g.shadowBlur = 8;
  g.fillText('CONTANDO ESTRELLAS', W / 2, 148);
  g.shadowBlur = 0;
}

function drawGameOver() {
  g.fillStyle = ['#14060a', '#1f3a2a', '#2a1a40', '#050818', '#050818'][level];
  g.fillRect(0, 0, W, H);

  if (level == 2) {
    g.fillStyle = 'rgba(36,110,170,.7)';
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) g.lineTo(x, 430 + Math.sin(x * .03 + time * 2) * 8);
    g.lineTo(W, H); g.fill();
  }
  if (level == 3) {
    g.strokeStyle = '#fff6'; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const x = (time * 200 + i * 300) % 1200 - 100;
      g.beginPath(); g.moveTo(x, 60 + i * 40); g.lineTo(x - 120, 30 + i * 40); g.stroke();
    }
  }
  if (level == 0) {
    g.strokeStyle = '#d6212b55'; g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(300, 260); g.lineTo(420, 540);
    g.moveTo(960, 0); g.lineTo(700, 300); g.lineTo(780, 540);
    g.stroke();
  }
  drawHero(g, 480, 495, 3.3, { m: 'sad', re: level == 1, w: 0 });
}

function drawWin() {
  gradient('#02030d', '#0a1440');
  bgStars.forEach((s, i) => {
    g.fillStyle = i % 3 ? '#fff' : '#ffe27a';
    g.globalAlpha = .5 + .5 * Math.sin(time * 3 + i);
    g.fillRect(s[0], s[1], s[2] + 1, s[2] + 1);
  });
  g.globalAlpha = 1;
  for (let i = 0; i < 20; i++) {
    g.fillStyle = '#ffe27a88';
    g.fillRect((i * 97 + time * 30) % W, (i * 53 + time * 40) % H, 3, 3);
  }
  drawHero(g, 480, 500 - Math.abs(Math.sin(time * 5)) * 50, 3.3, { m: 'happy', up: 1, w: time * 8, air: 1 });
}

/* ---------- bucle principal ---------- */
let lastTs = 0;
function loop(ts) {
  const d = Math.min(.033, (ts - lastTs) / 1000 || 0);   // tope de 33 ms para que no pegue saltos si se pausa la pestaña
  lastTs = ts;
  time += d;
  g.setLineDash([]);
  g.shadowBlur = 0;

  if (state == 'menu') drawMenu();
  else if (state == 'play') {
    if (finishTimer > 0) {
      finishTimer -= d;
      updateParticles(d);
      if (finishTimer <= 0) showWin();
    } else if (!paused && !transition) {
      update(d);
      updateParticles(d);
    }
    drawPlay();
  }
  else if (state == 'over') drawGameOver();
  else if (state == 'win') drawWin();

  // fundido a negro entre niveles
  if (transition) {
    transition.t += d;
    if (!transition.done && transition.t > .5) { transition.done = 1; transition.cb(); }
    const a = transition.t < .5 ? transition.t / .5 : Math.max(0, (1 - transition.t) / .5);
    g.fillStyle = 'rgba(0,0,0,' + a + ')';
    g.fillRect(0, 0, W, H);
    if (transition.t > 1) transition = null;
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- entrada: teclado ---------- */
function onKey(e, down) {
  const k = e.key;
  if (k == 'a' || k == 'A' || k == 'ArrowLeft') keys.l = down;
  if (k == 'd' || k == 'D' || k == 'ArrowRight') keys.r = down;
  if (k == ' ' || k == 'w' || k == 'W' || k == 'ArrowUp') {
    keys.j = down;
    if (down && !e.repeat) jumpBuffer = .12;
    e.preventDefault();      // que el espacio no haga scroll ni pulse botones
  }
  if (down && k == 'Escape' && state == 'play') paused = !paused;
}
addEventListener('keydown', e => onKey(e, 1));
addEventListener('keyup', e => onKey(e, 0));

/* ---------- entrada: táctil (móvil y tablet) ---------- */
document.querySelectorAll('#tc button').forEach(btn => {
  const key = btn.dataset.k;

  const press = () => {
    keys[key] = 1;
    if (key == 'j') jumpBuffer = .12;
    btn.classList.add('down');
  };
  const release = () => {
    keys[key] = 0;
    btn.classList.remove('down');
  };

  btn.addEventListener('pointerdown', e => {
    e.preventDefault();
    // soltamos la captura del dedo para poder deslizar de ◀ a ▶ sin levantarlo
    if (btn.hasPointerCapture && btn.hasPointerCapture(e.pointerId)) btn.releasePointerCapture(e.pointerId);
    press();
  });
  btn.addEventListener('pointerenter', e => { if (e.buttons && key != 'j') press(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => btn.addEventListener(n, release));
});

// tocar la pantalla quita la pausa (en móvil no hay tecla ESC)
canvas.addEventListener('pointerdown', () => { if (paused) paused = false; });

// si se cambia de pestaña o app, pausa y suelta las teclas para que no se quede corriendo solo
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { keys.l = keys.r = keys.j = 0; if (state == 'play') paused = true; }
});
addEventListener('blur', () => { keys.l = keys.r = keys.j = 0; });
addEventListener('contextmenu', e => e.preventDefault());

// Safari de iPhone/iPad ignora user-scalable=no, así que bloqueamos el pellizco a mano
['gesturestart', 'gesturechange', 'gestureend'].forEach(n =>
  document.addEventListener(n, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

// ajusta el juego al área que de verdad se ve (descontando las barras del navegador)
// y recalcula el tamaño de letra de los menús, que depende del ancho del juego
function fit() {
  const vv = window.visualViewport;
  const h = Math.floor(Math.min(innerHeight, vv ? vv.height : innerHeight));
  const w = Math.floor(Math.min(innerWidth, vv ? vv.width : innerWidth));
  document.documentElement.style.height = h + 'px';
  document.body.style.height = h + 'px';
  const wrap = $('wrap');
  wrap.style.width = Math.min(w, h * 16 / 9) + 'px';
  wrap.style.fontSize = (wrap.clientWidth / 960 * 20) + 'px';
  scrollTo(0, 0);
}
addEventListener('resize', fit);
addEventListener('orientationchange', () => setTimeout(fit, 250));   // iOS tarda en actualizar el tamaño
if (window.visualViewport) visualViewport.addEventListener('resize', fit);
fit();