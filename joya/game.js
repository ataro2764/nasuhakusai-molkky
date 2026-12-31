'use strict';
{
const $ = id => document.getElementById(id);
const URL_ = 'https://ataro2764.github.io/nasuhakusai-molkky/joya/';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 調整用の数値 ---------- */
const MODES = [
  { id: 'easy', name: '見習い', time: 150, k: 1.05 },
  { id: 'norm', name: '住職', time: 108, k: 1.45 },
  { id: 'hell', name: '地獄', time: 88, k: 1.5 },
];
const WEAPONS = [
  { name: '撞木', col: '#8d52d8', need: 4 },   // どこでも連打
  { name: '木魚', col: '#e0a431', need: 3.4 }, // 左右交互
  { name: '一喝', col: '#e5432d', need: 2 },   // 玉を狙う
];
// shift: 弱点が変わる間隔(秒) / tempt: 誘惑の間隔(秒) / stop: 「手を止めろ」の間隔(秒)
const FOES = [
  { id: 'smoke', name: '喫煙', hp: 8, shift: 9, tempt: 6, smoke: 1, lines: ['一服だけ…', '明日から禁煙'], btn: '吸う', bye: '禁煙成功' },
  { id: 'pachi', name: 'パチンコ', hp: 10, shift: 7, tempt: 5, stop: 5.5, stopT: '激アツ', lines: ['あと千円だけ…', '次で絶対に出る'], btn: '打つ', bye: '出玉ゼロ' },
  { id: 'horse', name: '競馬', hp: 11, shift: 5.5, tempt: 5, run: 1, lines: ['最終レースで取り返す', 'この馬は固い'], btn: '全額賭ける', bye: '落馬' },
  { id: 'ramen', name: '夜食ラーメン', hp: 10, shift: 5, tempt: 4, steam: 1, heal: 1, lines: ['スープまで飲む', '替え玉いける'], btn: '食べる', bye: '完食せず' },
  { id: 'mahjong', name: '徹夜麻雀', hp: 11, shift: 2.8, tempt: 5, lines: ['あと半荘だけ…', '始発まで打とう'], btn: '打つ', bye: '飛び終了' },
  { id: 'phone', name: 'ガチャ課金', hp: 12, shift: 4.5, tempt: 2.6, multi: 2, lines: ['期間限定！', '今なら石2倍', '天井まであと少し'], btn: '引く', bye: '強制退会' },
  { id: 'boxes', name: '衝動買い', hp: 12, shift: 4, tempt: 4, shuffle: 1, lines: ['残り1点です', '自分へのごほうび', '送料無料まで少し'], btn: '買う', bye: '返品完了' },
  { id: 'beer', name: '住職のビール', hp: 12, shift: 3.6, tempt: 4, sway: 1, noBeer: 1, lines: ['とりあえず一杯', '休肝日は明日から'], btn: '飲む', bye: '断酒（三日間）' },
  { id: 'chef', name: '尻痛の喫煙コック', boss: 1, hp: 22, shift: 3.2, tempt: 3.4, stop: 6.5, stopT: '尻に激痛', smoke: 1, shuffle: 0, lines: ['座れないから一服…', '薬より煙草だ', '厨房で吸わせろ'], btn: '火をつける', bye: 'お大事に' },
];

/* ---------- 画像 ---------- */
const IMG = {}, names = ['bg.jpg', 'bell.webp', 'nasu.webp', 'rope.webp', 'monk_idle.webp', 'monk_drink.webp', 'monk_katsu.webp', 'i_moku.webp', 'i_beer.webp', ...FOES.map(f => f.id + '.webp')];
let loaded = 0;
const loadImg = n => new Promise((ok, ng) => {
  const i = new Image();
  i.onload = () => { IMG[n.split('.')[0]] = i; $('pct').textContent = Math.round(++loaded / names.length * 100); ok(); };
  i.onerror = () => ng(new Error(n));
  i.src = 'img/' + n;
});

/* ---------- 音 ---------- */
let AC, out, muted = false, lastBell;
try { muted = localStorage.getItem('joya.mute') === '1'; } catch {}
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return; }
  const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
  AC = new K(); out = AC.createGain(); out.gain.value = muted ? 0 : .8;
  const comp = AC.createDynamicsCompressor(); out.connect(comp); comp.connect(AC.destination);
}
function tone(f, d, v, type = 'sine', to = 0, dest = out, at = 0) {
  if (!AC) return; const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .02);
}
let nbuf;
function noise(d, v, freq, q = 1, type = 'bandpass') {
  if (!AC) return; if (!nbuf) { nbuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = nbuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d);
}
function gong(big) {
  if (!AC) return; const t = AC.currentTime;
  if (lastBell) { lastBell.gain.cancelScheduledValues(t); lastBell.gain.setTargetAtTime(.0, t, .18); }
  const b = lastBell = AC.createGain(); b.gain.value = 1; b.connect(out);
  const L = big ? 7 : 2.6, F = 98;
  [[1, .34, 1], [1.006, .26, 1], [1.98, .2, .7], [2.52, .13, .5], [2.99, .1, .4], [4.17, .08, .25], [5.43, .05, .16], [6.8, .03, .1]].forEach(([r, v, d]) => tone(F * r, L * d, v, 'sine', 0, b));
  noise(.05, .35, 500, .7); tone(150, .09, .4, 'triangle', 60);
}
const sfx = {
  tap: () => tone(170 + Math.random() * 30, .05, .16, 'triangle', 90),
  moku: s => { tone(s ? 520 : 430, .09, .42, 'sine', s ? 380 : 310); tone(s ? 1040 : 860, .03, .12); },
  katsu: () => { tone(210, .16, .2, 'sawtooth', 110); noise(.1, .22, 900, .8); },
  bad: () => tone(90, .1, .2, 'square', 70),
  lose: () => { tone(330, .4, .2, 'sawtooth', 90); noise(.25, .2, 300); },
  shift: () => { tone(880, .07, .13, 'square'); tone(1320, .1, .13, 'square', 0, out, .07); },
  stop: () => { for (let i = 0; i < 3; i++) tone(1200, .07, .16, 'square', 0, out, i * .1); },
  gulp: () => { for (let i = 0; i < 4; i++) tone(240, .11, .3, 'sine', 420, out, i * .16); },
};
const ICON = ['<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/></svg>', '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/></svg>'];
function drawMute() { $('mute').innerHTML = ICON[+muted]; $('mute').setAttribute('aria-pressed', muted); }
drawMute();
$('mute').onclick = () => { muted = !muted; if (out) out.gain.value = muted ? 0 : .8; drawMute(); try { localStorage.setItem('joya.mute', muted ? '1' : '0'); } catch {} };

/* ---------- 画面 ---------- */
const cv = $('c'), g = cv.getContext('2d'), app = $('app');
let W = 0, H = 0, S = 1, OX = 0, dpr = 1;            // 540x1000 の舞台座標を画面へ
function size() {
  const r = app.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); S = Math.max(W / 540, H / 1000); OX = (W - 540 * S) / 2;
}
new ResizeObserver(size).observe(app); size();
const toWorld = e => { const r = app.getBoundingClientRect(); return [(e.clientX - r.left - OX) / S, (e.clientY - r.top) / S]; };

/* ---------- 状態 ---------- */
let mode = 1, st = 'load', G = null, T = 0;
const fx = { nasu: 0, nv: 0, hit: 0, bell: 0, bv: 0, shake: 0, flash: 0, rings: [], bits: [], words: [], foeHit: 0, foeIn: 1, dead: null, pose: 'idle', poseT: 0 };
const snowN = calm ? 20 : 55, snow = Array.from({ length: snowN }, () => ({ x: Math.random() * 540, y: Math.random() * 520, r: 1 + Math.random() * 2.2, v: 18 + Math.random() * 34, p: Math.random() * 6 }));
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const best = () => { try { return JSON.parse(localStorage.getItem('joya.best') || '{}') || {}; } catch { return {}; } };

function say(t) { const e = $('say'); e.textContent = t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); }
function word(t, x, y, col = '#fff', s = 34) { if (fx.words.length > 14) fx.words.shift(); fx.words.push({ t, x, y, col, s, a: 1 }); }
function pose(p, t) { fx.pose = p; fx.poseT = t; }

function newGame() {
  audio(); G = { time: MODES[mode].time, done: 0, fi: -1, hp: 0, ch: 0, w: 0, weak: 0, beer: 0, fever: 0, drunk: 0, smoke: 0, side: -1, orbs: [], taps: 0, lost: 0, tShift: 0, tTempt: 0, tStop: 0, stop: 0, stopWarn: 0, idle: 0, intro: 0, tl: [] };
  $('pops').replaceChildren(); order([0, 1, 2]); setW(0); nextFoe(); show('play'); st = 'play';
}
function show(id) { for (const k of ['play', 'title', 'help', 'paused', 'end', 'load']) $(k).hidden = !(k === id || (k === 'play' && id === 'paused')); }
function order(a) { a.forEach((w, i) => { document.querySelector(`[data-w="${w}"]`).style.order = i; }); $('beer').style.order = 9; }
function setW(w) {
  if (!G) return; if (G.w !== w) { G.ch = 0; G.side = -1; } G.w = w;
  document.querySelectorAll('[data-w]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.w === w));
  $('charge').style.setProperty('--c', WEAPONS[w].col); $('pads').hidden = w !== 1; G.orbs = []; if (w === 2) { orb(); orb(); }
}
function setWeak(w, quiet) {
  G.weak = w; const e = $('weak'); e.textContent = '弱点　' + WEAPONS[w].name; e.style.background = WEAPONS[w].col; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop');
  if (!quiet) sfx.shift();
}
function nextFoe() {
  G.fi++; const f = FOES[G.fi]; G.hp = f.hp; G.ch = 0; G.intro = f.boss ? 1.6 : 1; fx.foeIn = 0; G.stop = G.stopWarn = 0; G.smoke = 0;
  G.tShift = f.shift; G.tTempt = f.tempt * .7; G.tStop = f.stop || 0; order([0, 1, 2]); $('pops').replaceChildren();
  $('fname').textContent = f.name; setWeak(G.fi === 0 ? 0 : pick([0, 1, 2].filter(x => x !== G.weak)), true);
  say(f.boss ? '最後の煩悩\n' + f.name : f.name); if (f.boss) { fx.shake = 14; tone(60, 1.2, .5, 'sawtooth', 35); }
}
const foePos = () => {
  const f = FOES[G.fi]; let x = 345, y = 610;
  if (f.run) { x += Math.sin(T * 2.6) * 62; y -= Math.abs(Math.sin(T * 7.8)) * 16; }
  else { x += Math.sin(T * 1.3) * 8; y += Math.sin(T * 1.9) * 7; }
  return [x, y];
};
function orb() {
  if (!G) return; const boss = FOES[G.fi].boss; let o, n = 0;
  do o = boss ? { dx: rnd(35, 125), dy: rnd(-55, 65), a: 0 } : { dx: rnd(-135, 125), dy: rnd(-115, 120), a: 0 }; while (n++ < 20 && G.orbs.some(p => Math.hypot(p.dx - o.dx, p.dy - o.dy) < 62));
  G.orbs.push(o);
}
const orbXY = o => { const [x, y] = foePos(); return [x + o.dx, y + o.dy]; };

/* ---------- 攻撃 ---------- */
function tap(x, y, side) {
  if (st !== 'play' || G.intro > 0) return; audio(); G.taps++; G.idle = 0; G.tl.push(T);
  if (G.stop > 0) { if (G.stopGrace <= 0) { G.stop = 0; lose(2, FOES[G.fi].boss ? '尻に響いた' : '連チャンの罠'); if (FOES[G.fi].smoke) G.smoke = 1; } return; }
  let add = 1; const w = G.w;
  if (w === 0) { sfx.tap(); fx.nv -= 60; }
  else if (w === 1) {
    const s = side ?? (x < 270 ? 0 : 1); const i = $('pads').children; i[s].classList.add('on'); i[1 - s].classList.remove('on'); setTimeout(() => i[s].classList.remove('on'), 90);
    if (s === G.side) { sfx.bad(); return; } G.side = s; sfx.moku(s);
  } else {
    const k = G.orbs.findIndex(o => { const [a, b] = orbXY(o); return Math.hypot(a - x, b - y) < 56; });
    if (k < 0) { sfx.bad(); return; } const [a, b] = orbXY(G.orbs[k]); burst(a, b, '#ff6a3c', 8); G.orbs.splice(k, 1); orb(); sfx.katsu(); pose('katsu', .5);
  }
  const fever = G.fever > 0;
  if (!fever && w !== G.weak) { add = .16; if (G.taps % 5 === 0) word('効かぬ', 345 + rnd(-60, 60), 520, '#b9b4c8', 30); }
  if (fever) add = 2;
  G.smoke = Math.max(0, G.smoke - .035); G.ch += add / (WEAPONS[w].need * MODES[mode].k);
  if (G.ch >= 1) { G.ch = Math.min(G.ch - 1, .5); strike(); }
}
function strike() {
  G.done++; G.hp--; if (!FOES[G.fi].noBeer && G.fever <= 0) G.beer = Math.min(1, G.beer + 1 / 15);
  const last = G.done >= 108; gong(last); fx.hit = 1; fx.nasu = 34; fx.nv = -260; fx.bv += 3.2; fx.foeHit = 1; fx.shake = Math.max(fx.shake, calm ? 0 : 5);
  if (fx.rings.length < 6) fx.rings.push({ r: 30, a: 1 }); const [x, y] = foePos(); burst(x + rnd(-50, 50), y + rnd(-60, 40), WEAPONS[G.w].col, 7);
  word(String(G.done), x + rnd(-70, 70), y - 90, '#ffe7b0', 40);
  if (G.hp <= 0) {
    const f = FOES[G.fi]; fx.dead = { id: f.id, x, y, a: 1 }; burst(x, y, '#ffcf7a', 34); fx.flash = calm ? 0 : .6; fx.shake = calm ? 0 : 13; noise(.5, .35, 260, .6, 'lowpass');
    if (last) return finish(true); word(f.bye, 330, 470, '#ffd27a', 44); nextFoe();
  }
}
function lose(s, t) { G.time -= s; G.lost += s; G.ch = 0; sfx.lose(); word(`−${s}秒`, 440, 200, '#ff6a4d', 46); say(t); fx.shake = calm ? 0 : 10; }
function burst(x, y, col, n) { if (calm) n = n >> 1; for (let i = 0; i < n && fx.bits.length < 130; i++) { const a = rnd(0, 6.28), v = rnd(60, 380); fx.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, a: 1, r: rnd(2, 6), col }); } }
function drink() {
  if (st !== 'play' || G.intro > 0) return; const f = FOES[G.fi];
  if (f.noBeer) { say('今はそいつが敵'); return; } if (G.beer < 1) return;
  G.beer = 0; G.fever = 4; pose('drink', 1.5); sfx.gulp(); say('般若湯！'); fx.flash = calm ? 0 : .4;
}
function tempt() {
  const f = FOES[G.fi], box = $('pops'), n = f.multi || 1;
  for (let i = 0; i < n && box.children.length < 3; i++) {
    const e = document.createElement('button'); e.type = 'button'; e.className = 'tempt'; e.tabIndex = -1; e.textContent = pick(f.lines); const b = document.createElement('b'); b.textContent = f.btn; e.append(b); box.append(e);
    const w = e.offsetWidth, h = e.offsetHeight; e.style.left = rnd(8, Math.max(9, W - w - 8)) + 'px'; e.style.top = rnd(H * .42, Math.max(H * .43, H - 165 - h)) + 'px'; e.style.width = w + 'px';
    e._t = rnd(1.5, 2.3); e._g = .38;
    e.addEventListener('pointerdown', ev => { ev.stopPropagation(); ev.preventDefault(); if (e._g > 0 || st !== 'play') return; e.remove(); lose(3, '誘惑に負けた'); });
  }
}

/* ---------- 進行 ---------- */
function tick(dt) {
  const f = FOES[G.fi], ui = G;
  if (G.intro > 0) { G.intro -= dt; return; }
  G.time -= dt; G.idle += dt; G.fever = Math.max(0, G.fever - dt);
  if (ui.fever > 0) ui._f = 1; else if (ui._f) { ui._f = 0; G.drunk = 4; }
  G.drunk = Math.max(0, G.drunk - dt); if (G.idle > .35) G.ch = Math.max(0, G.ch - dt * .5);
  G.orbs.forEach(o => { o.a = Math.min(1, o.a + dt * 7); });
  if ((G.tShift -= dt) <= 0 && G.stop <= 0) { G.tShift = f.shift * rnd(.8, 1.2); setWeak(pick([0, 1, 2].filter(x => x !== G.weak))); if (f.shuffle) order([0, 1, 2].sort(() => Math.random() - .5)); }
  if ((G.tTempt -= dt * (G.drunk > 0 ? 1.7 : 1)) <= 0) { G.tTempt = f.tempt * rnd(.8, 1.25); tempt(); }
  if (f.stop) { if (G.stop > 0) { G.stop -= dt; G.stopGrace -= dt; } else if ((G.tStop -= dt) <= 0) { G.tStop = f.stop * rnd(.85, 1.2); G.stop = 1.5; G.stopGrace = .45; say(f.stopT + '\n手を止めろ'); sfx.stop(); } }
  if (f.smoke) G.smoke = Math.min(1, G.smoke + dt * .2);
  if (f.heal && G.idle > 1.3 && G.hp < f.hp) { G.idle = .3; G.hp++; G.done--; word('おかわり', 345, 500, '#ffb27a', 36); }
  for (const e of [...$('pops').children]) { e._g -= dt; if ((e._t -= dt) <= 0) e.remove(); }
  if (G.time <= 0) { G.time = 0; finish(false); }
}
function hud() {
  $('left').textContent = 108 - G.done; $('time').textContent = G.time.toFixed(1); $('time').classList.toggle('low', G.time < 15);
  $('hp').firstChild.style.transform = `scaleX(${Math.max(0, G.hp / FOES[G.fi].hp)})`; $('charge').firstChild.style.transform = `scaleX(${Math.min(1, G.ch)})`;
  const b = $('beer'); b.classList.toggle('ready', G.beer >= 1 && !FOES[G.fi].noBeer); b.querySelector('.fill').style.transform = `translateY(${100 - (G.fever > 0 ? G.fever / 4 : G.beer) * 100}%)`;
  $('beerT').textContent = G.fever > 0 ? '無双中' : FOES[G.fi].noBeer ? '敵です' : G.beer >= 1 ? '飲む' : 'ビール';
}
function finish(win) {
  st = 'end'; $('pops').replaceChildren(); G.win = win; const m = MODES[mode]; let mx = 0;
  for (let i = 0, j = 0; i < G.tl.length; i++) { while (G.tl[i] - G.tl[j] > 1) j++; mx = Math.max(mx, i - j + 1); } G.mx = mx;
  const jan = new Date().getMonth() === 0;
  G.rank = !win ? (G.done >= 86 ? '副住職' : G.done >= 54 ? '修行僧' : G.done >= 25 ? '見習い' : '煩悩まみれ') : G.time > 20 ? '大僧正' : G.time > 8 ? '名僧' : '住職';
  const B = best(), old = B[m.id] || { done: 0, left: 0 }; if (G.done > old.done || (win && G.time > old.left)) { B[m.id] = { done: G.done, left: win ? +G.time.toFixed(1) : 0 }; try { localStorage.setItem('joya.best', JSON.stringify(B)); } catch {} }
  setTimeout(() => {
    $('end').classList.toggle('win', win); $('eH').textContent = win ? '煩悩退散' : '煩悩に負けた';
    $('eP').textContent = win ? (jan ? '清らかな心で、あけましておめでとうございます。' : '清らかな心で、よいお年を。') : `「${FOES[G.fi].name}」に阻まれました。残る煩悩は${108 - G.done}。`;
    $('eD').replaceChildren(...[['位', G.rank], win ? ['残り', G.time.toFixed(1) + '秒'] : ['突いた数', G.done], ['最高連打', mx + '打/秒']].map(([a, b]) => { const d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = a; v.textContent = b; d.append(t, v); return d; }));
    $('share').textContent = '結果を送る'; show('end'); if (win) { gong(true); pose('drink', 9e9); } else { sfx.lose(); }
  }, win ? 1500 : 500);
}

/* ---------- 描画 ---------- */
const puff = document.createElement('canvas'); puff.width = puff.height = 128; { const q = puff.getContext('2d'), a = q.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(205,205,215,.85)'); a.addColorStop(.5, 'rgba(170,170,185,.4)'); a.addColorStop(1, 'rgba(150,150,170,0)'); q.fillStyle = a; q.fillRect(0, 0, 128, 128); }
const glow = {}; function glowOf(c) { if (!glow[c]) { const k = glow[c] = document.createElement('canvas'); k.width = k.height = 160; const q = k.getContext('2d'), a = q.createRadialGradient(80, 80, 0, 80, 80, 80); a.addColorStop(0, c); a.addColorStop(.45, c + '88'); a.addColorStop(1, c + '00'); q.fillStyle = a; q.fillRect(0, 0, 160, 160); } return glow[c]; }
function spr(i, cx, cy, w, rot = 0, sx = 1, sy = 1) { const h = w * i.height / i.width; g.save(); g.translate(cx, cy); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); }
function shadow(x, y, rx) { g.save(); g.translate(x, y); g.scale(1, .2); g.globalAlpha = .6; g.drawImage(glowOf('#000000'), -rx, -rx, rx * 2, rx * 2); g.restore(); }
function ropeTo(x0, y0, x1, y1) { const i = IMG.rope, L = Math.hypot(x1 - x0, y1 - y0), w = 14, seg = w * i.height / i.width * .92; g.save(); g.translate(x0, y0); g.rotate(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2); g.beginPath(); g.rect(-w, 0, w * 2, L); g.clip(); for (let y = 0; y < L; y += seg) g.drawImage(i, 0, i.height * .04, i.width, i.height * .92, -w / 2, y, w, seg + 1); g.restore(); }
function draw(dt) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#0b0a12'; g.fillRect(0, 0, W, H);
  g.translate(OX, 0); g.scale(S, S);
  const drunk = G && st === 'play' ? Math.max(G.drunk > 0 ? Math.min(1, G.drunk) : 0, FOES[G.fi].sway ? 1 : 0) : 0;
  if (drunk && !calm) { g.translate(270, 500); g.rotate(Math.sin(T * 1.7) * .035 * drunk); g.scale(1.05, 1.05); g.translate(-270 + Math.sin(T * 1.1) * 12 * drunk, -500); }
  if (fx.shake > .3) g.translate(rnd(-1, 1) * fx.shake, rnd(-1, 1) * fx.shake); fx.shake *= Math.exp(-dt * 9);
  g.drawImage(IMG.bg, -8, -8, 556, 1016 * 1.0);
  g.fillStyle = '#e9f0ff'; for (const s of snow) { s.y += s.v * dt; s.x += Math.sin(T + s.p) * 12 * dt; if (s.y > 640) { s.y = 250; s.x = rnd(90, 450); } if (s.x > 88 && s.x < 455 && s.y > 250) { g.globalAlpha = .7; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); } } g.globalAlpha = 1;
  // 鐘と撞木
  fx.bv += (-fx.bell * 60 - fx.bv * 2.2) * dt; fx.bell += fx.bv * dt * .35; const ba = Math.max(-.12, Math.min(.12, fx.bell * .12)) + Math.sin(T * .8) * .004;
  const BX = 385, BY = 122; g.fillStyle = '#17120f'; g.fillRect(BX - 5, 60, 10, BY - 46);
  g.save(); g.translate(BX, BY); g.rotate(-ba); if (fx.hit > .02) { g.globalAlpha = fx.hit * .8; g.drawImage(glowOf('#ffd98a'), -200, -60, 400, 400); g.globalAlpha = 1; } const bw = 232; g.drawImage(IMG.bell, -bw / 2, -10, bw, bw * IMG.bell.height / IMG.bell.width); g.restore(); fx.hit *= Math.exp(-dt * 6);
  const rest = -36 - (G && st === 'play' && G.w === 0 ? G.ch * 34 : 0); fx.nv += ((rest - fx.nasu) * 260 - fx.nv * 17) * dt; fx.nasu += fx.nv * dt; const nx = 22 + fx.nasu, nw = 276, nh = nw * IMG.nasu.height / IMG.nasu.width, ny = 262 - Math.abs(fx.nasu + 36) * .06;
  ropeTo(22 - 36 + nw * .417, 92, nx + nw * .417, ny + 6); ropeTo(22 - 36 + nw * .727, 92, nx + nw * .727, ny + 6); g.drawImage(IMG.nasu, nx, ny, nw, nh);
  // 音の波
  g.lineWidth = 5; for (const r of fx.rings) { r.r += dt * 720; r.a -= dt * 1.9; if (r.a > 0) { g.globalAlpha = r.a * .55; g.strokeStyle = '#ffe3a8'; g.beginPath(); g.ellipse(BX - 10, 290, r.r, r.r * .9, 0, 0, 7); g.stroke(); } } fx.rings = fx.rings.filter(r => r.a > 0); g.globalAlpha = 1;
  // 煩悩
  if (G && st !== 'title' && !(G.win && st === 'end')) {
    const f = FOES[G.fi], [x, y] = foePos(); fx.foeIn = Math.min(1, fx.foeIn + dt * 2.2); fx.foeHit *= Math.exp(-dt * 11); const k = fx.foeIn, e = 1 - (1 - k) ** 3, w = f.boss ? 400 : 330; shadow(x, y + 145, 150);
    g.globalAlpha = .5 + .15 * Math.sin(T * 5); g.drawImage(glowOf(G.stop > 0 ? '#ff2a2a' : WEAPONS[G.weak].col), x - 235, y - 235, 470, 470); g.globalAlpha = k;
    const sq = fx.foeHit * .1; let jx = fx.foeHit * rnd(-7, 7); if (G.stop > 0) jx += Math.sin(T * 70) * 4;
    spr(IMG[f.id], x + jx, y + (1 - e) * 130 - (f.boss ? 22 : 0), w * (.5 + .5 * e), Math.sin(T * 2.2) * .025 + fx.foeHit * .06, 1 + sq, 1 - sq);
    if (fx.foeHit > .05) { g.globalAlpha = fx.foeHit * .35; g.globalCompositeOperation = 'lighter'; spr(IMG[f.id], x + jx, y - (f.boss ? 22 : 0), w, 0, 1 + sq, 1 - sq); g.globalCompositeOperation = 'source-over'; }
    if (f.boss) { g.globalAlpha = .45 + .4 * Math.abs(Math.sin(T * 6)); g.globalCompositeOperation = 'lighter'; g.drawImage(glowOf('#ff2a10'), x + 10, y - 60, 140, 140); g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = 1;
    if (st === 'play' && G.w === 2) for (const o of G.orbs) { const [a, b] = orbXY(o), p = 1 + Math.sin(T * 14 + o.dx) * .08; g.globalAlpha = o.a; g.drawImage(glowOf('#ff3018'), a - 62 * p, b - 62 * p, 124 * p, 124 * p); g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(a, b, 25 * p, 0, 7); g.fill(); g.fillStyle = '#b3140a'; g.font = '30px "Yuji Boku",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('煩', a, b + 1); g.globalAlpha = 1; }
  }
  if (fx.dead) { const d = fx.dead; d.a -= dt * 2.2; if (d.a <= 0) fx.dead = null; else { g.globalAlpha = d.a; g.globalCompositeOperation = 'lighter'; spr(IMG[d.id], d.x, d.y - (1 - d.a) * 120, 330 * (1 + (1 - d.a) * .5), (1 - d.a) * .5); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } }
  // 住職
  if ((fx.poseT -= dt) <= 0 && fx.pose !== 'idle') fx.pose = 'idle'; const mi = IMG['monk_' + fx.pose], ti = st === 'title' || st === 'load', mw = ti ? 390 : 252, mx = ti ? 270 : 112, my = ti ? 565 : 660; shadow(mx, my + mw * .47, mw * .62);
  spr(mi, mx, my + Math.sin(T * 1.6) * 2, mw, G && G.drunk > 0 ? Math.sin(T * 3) * .05 : 0, 1, 1 + Math.sin(T * 1.6) * .006);
  if (G && G.fever > 0) { g.globalAlpha = .4 + .2 * Math.sin(T * 16); g.globalCompositeOperation = 'lighter'; g.drawImage(glowOf('#ffae30'), mx - 180, my - 180, 360, 360); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  for (const b of fx.bits) { b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a -= dt * 1.7; if (b.a > 0) { g.globalAlpha = b.a; g.fillStyle = b.col; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); } } fx.bits = fx.bits.filter(b => b.a > 0); g.globalAlpha = 1;
  // 煙・湯気
  if (G && st === 'play') { const f = FOES[G.fi], sm = Math.max(G.smoke, f.steam ? .45 : 0); if (sm > .02) for (let i = 0; i < 11; i++) { const p = (T * .11 + i / 11) % 1, r = 150 + 130 * p; g.globalAlpha = sm * Math.sin(p * Math.PI) * .9; g.drawImage(puff, 270 + Math.sin(i * 2.4 + T * .5) * 210 - r, 800 - p * 620 - r, r * 2, r * 2); } g.globalAlpha = 1; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const w of fx.words) { w.a -= dt * 1.25; w.y -= dt * 70; if (w.a > 0) { g.globalAlpha = Math.min(1, w.a * 2); g.font = /^\d/.test(w.t) ? `900 ${w.s}px "Zen Old Mincho",serif` : `${w.s}px "Yuji Boku",serif`; g.lineWidth = 6; g.strokeStyle = '#120a08cc'; g.strokeText(w.t, w.x, w.y); g.fillStyle = w.col; g.fillText(w.t, w.x, w.y); } } fx.words = fx.words.filter(w => w.a > 0); g.globalAlpha = 1;
  if (G && G.stop > 0 && st === 'play') { g.fillStyle = 'rgba(200,10,10,.28)'; g.fillRect(-60, -60, 660, 1120); }
  if (fx.flash > .02) { g.fillStyle = `rgba(255,236,196,${fx.flash})`; g.fillRect(-60, -60, 660, 1120); fx.flash *= Math.exp(-dt * 7); }
}
let prev = 0;
function frame(now) { const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now; if (st !== 'pause') { T += dt; if (st === 'play') tick(dt); draw(dt); if (G && st === 'play') hud(); } requestAnimationFrame(frame); }

/* ---------- 入力 ---------- */
cv.addEventListener('pointerdown', e => { e.preventDefault(); tap(...toWorld(e)); });
$('tray').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); if (G && G.w !== 2) tap(...toWorld(e)); });
document.querySelectorAll('[data-w]').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); if (st === 'play') setW(+b.dataset.w); }); b.addEventListener('click', () => { if (st === 'play' && G.w !== +b.dataset.w) setW(+b.dataset.w); }); });
$('beer').addEventListener('pointerdown', e => { e.preventDefault(); drink(); });
addEventListener('keydown', e => { if (st !== 'play' || e.repeat) return; const k = e.key.toLowerCase(); if (k === ' ') { e.preventDefault(); tap(270, 500, G.w === 1 ? 1 - Math.max(0, G.side) : undefined); } else if (k === 'f') tap(100, 500, 0); else if (k === 'j') tap(440, 500, 1); else if ('123'.includes(k)) setW(+k - 1); else if (k === '4') drink(); else if (k === 'escape') pause(); });
app.addEventListener('contextmenu', e => e.preventDefault()); app.addEventListener('dblclick', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (st === 'play') e.preventDefault(); }, { passive: false });
function pause() { if (st !== 'play') return; st = 'pause'; show('paused'); }
$('pauseB').onclick = pause; $('resume').onclick = () => { audio(); show('play'); st = 'play'; };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
function title() { st = 'title'; G = null; pose('idle', 0); fx.words = []; show('title'); modes(); }
function modes() {
  $('modes').replaceChildren(...MODES.map((m, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = m.name; const s = document.createElement('small'); s.textContent = m.time + '秒'; b.append(s); b.setAttribute('aria-pressed', i === mode); b.onclick = () => { mode = i; modes(); }; return b; }));
  const r = best()[MODES[mode].id]; $('best').textContent = r ? (r.done >= 108 ? `自己最高　残り${r.left}秒で達成` : `自己最高　${r.done}回`) : '';
}
$('start').onclick = newGame; $('again').onclick = () => { pose('idle', 0); newGame(); }; $('toT').onclick = title; $('quit').onclick = title;
$('how').onclick = () => show('help'); $('helpX').onclick = () => show('title');
$('share').onclick = async () => {
  const m = MODES[mode], t = `除夜の鐘 煩悩108連打【${m.name}】\n${G.win ? `煩悩退散！残り${G.time.toFixed(1)}秒` : `${G.done}回で力尽きた（残る煩悩${108 - G.done}）`}　位は「${G.rank}」　最高${G.mx}連打/秒`;
  try { if (navigator.share) { await navigator.share({ text: t, url: URL_ }); return; } await navigator.clipboard.writeText(t + '\n' + URL_); $('share').textContent = 'コピーしました'; } catch (e) { if (e.name !== 'AbortError') $('share').textContent = 'この画面では送れませんでした'; }
};
Promise.all(names.map(loadImg)).then(() => { title(); requestAnimationFrame(frame); }).catch(() => { $('load').textContent = '画像を読み込めませんでした。電波の良い場所で開き直してください。'; });
window.joya = { get g() { return G; }, get st() { return st; }, orbs: () => G.orbs.map(o => { const [x, y] = orbXY(o); return [x * S + OX, y * S]; }) };
}
