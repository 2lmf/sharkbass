'use strict';
{
/* =========================================================
   Bas škola – PWA za učenje bas gitare
   ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hz = f => f.toFixed(1).replace('.', ',');
const ICON = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  rec: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="#ff3b30"/></svg>',
  speak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg>',
  replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>'
};

/* ---------------- Pohrana ---------------- */
const KEY = 'basskola-v1';
const DEFAULTS = {
  done: {}, days: {}, last: null, pTab: 'note', aiVoice: false,
  quiz: { right: 0, total: 0, best: 0 },
  find: { right: 0, total: 0, best: 0 },
  ear: { right: 0, total: 0, best: 0 },
  settings: { strings: 4, hName: false, small: false },
  metro: { bpm: 80, beats: 4, sub: 1, accent: true, trainer: false, tStep: 5, tBars: 4, tMax: 140 },
  fb: { mode: 'tap', root: 9, scale: 'molpent' },
  rec: { mode: 'hp', cal: { hp: null, sp: null }, best: {} }
};
let S;
function load() {
  const d = JSON.parse(JSON.stringify(DEFAULTS));
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') {
      for (const k of Object.keys(d)) {
        if (raw[k] === undefined) continue;
        if (d[k] && typeof d[k] === 'object') Object.assign(d[k], raw[k]);
        else d[k] = raw[k];
      }
    }
  } catch (e) { /* bez pohrane */ }
  S = d;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignoriraj */ } }
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function practiced() { const k = dayKey(); if (!S.days[k]) { S.days[k] = 1; save(); } }
function streak() {
  let n = 0; const d = new Date();
  if (!S.days[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (S.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ---------------- Glazbena teorija ---------------- */
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const nn = m => { const n = NAMES[((m % 12) + 12) % 12]; return S.settings.hName && n === 'B' ? 'H' : n; };
const octOf = m => Math.floor(m / 12) - 1;
const freq = m => 440 * Math.pow(2, (m - 69) / 12);
const TUNING = () => S.settings.strings === 5 ? [23, 28, 33, 38, 43] : [28, 33, 38, 43];
const LETTER_MIDI = { B: 23, E: 28, A: 33, D: 38, G: 43 };
const MIDI_LETTER = { 23: 'B', 28: 'E', 33: 'A', 38: 'D', 43: 'G' };
const siOf = letter => TUNING().indexOf(LETTER_MIDI[letter]);
const strName = si => nn(TUNING()[si]);
const SCALES = {
  dur: { n: 'Dur', iv: [0, 2, 4, 5, 7, 9, 11] },
  mol: { n: 'Prirodni mol', iv: [0, 2, 3, 5, 7, 8, 10] },
  molpent: { n: 'Mol pentatonika', iv: [0, 3, 5, 7, 10] },
  durpent: { n: 'Dur pentatonika', iv: [0, 2, 4, 7, 9] },
  blues: { n: 'Blues', iv: [0, 3, 5, 6, 7, 10] }
};

/* ---------------- Zvuk (Web Audio) ---------------- */
let ctx = null, master = null, toneF = null;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { toast('Ovaj preglednik ne podržava zvuk.'); return null; }
    ctx = new AC({ latencyHint: 'interactive' });
    // lanac: note → toplina (lowpass) → tijelo (rezonancija) → glasnoća → blagi limiter
    master = ctx.createGain(); master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -6; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.25;
    toneF = ctx.createBiquadFilter(); toneF.type = 'lowpass'; toneF.frequency.value = 3200; toneF.Q.value = 0.5;
    const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 160; body.Q.value = 1.1; body.gain.value = 3;
    const air = ctx.createBiquadFilter(); air.type = 'peaking'; air.frequency.value = 900; air.Q.value = 0.8; air.gain.value = -2;
    toneF.connect(body); body.connect(air); air.connect(master); master.connect(comp); comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
// Aditivna sinteza trzane žice akustičnog basa: zbroj alikvota koji
// trnu – viši brže od nižih – plus mekani "udarac" jagodice prsta.
const toneCache = new Map();
function bassBuffer(f) {
  const key = Math.round(f * 10);
  if (toneCache.has(key)) return toneCache.get(key);
  const sr = ctx.sampleRate, dur = 2.6, len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, len, sr), out = buf.getChannelData(0);
  const T1 = Math.min(2.4, Math.max(0.9, 2.0 * Math.pow(55 / f, 0.35))); // niže note zvone duže
  const B = 0.00012, pos = 0.19;                                        // blaga neharmoničnost, mjesto trzanja
  for (let k = 1; k <= 14; k++) {
    const fk = k * f * Math.sqrt(1 + B * k * k);
    if (fk > 4200) break;
    let amp = Math.abs(Math.sin(Math.PI * k * pos)) / Math.pow(k, 1.15);
    if (k === 2 || k === 3) amp *= 1.15;                                // čujnost na malim zvučnicima
    const tau = T1 / (1 + 0.55 * Math.pow(k - 1, 1.35));
    const w = 2 * Math.PI * fk / sr, dec = Math.exp(-1 / (tau * sr)), ph = Math.random() * 0.3;
    // prigušeni rezonator: y[n] = 2r·cos(w)·y[n-1] − r²·y[n-2] (brže od Math.sin)
    const c1 = 2 * dec * Math.cos(w), c2 = dec * dec;
    const n = Math.min(len, Math.ceil(tau * sr * 11.5));
    let y2 = amp * Math.sin(ph), y1 = amp * dec * Math.sin(w + ph);
    out[0] += y2; out[1] += y1;
    for (let i = 2; i < n; i++) { const y = c1 * y1 - c2 * y2; out[i] += y; y2 = y1; y1 = y; }
  }
  // udarac prsta: kratki, prigušeni šum
  let lp = 0;
  const nLen = Math.floor(sr * 0.03);
  for (let i = 0; i < nLen; i++) { lp += 0.08 * ((Math.random() * 2 - 1) - lp); out[i] += lp * 0.9 * Math.exp(-i / (sr * 0.006)); }
  // mekani početak (bez klika) i normalizacija na siguran nivo
  const att = Math.floor(sr * 0.003);
  let peak = 0;
  for (let i = 0; i < len; i++) { if (i < att) out[i] *= i / att; const a = Math.abs(out[i]); if (a > peak) peak = a; }
  const g = peak > 0 ? 0.45 / peak : 1;
  for (let i = 0; i < len; i++) out[i] *= g;
  toneCache.set(key, buf);
  if (toneCache.size > 90) toneCache.delete(toneCache.keys().next().value);
  return buf;
}
// jednoglasno: nova nota priguši prethodnu, kao što basist prigušuje rukom
let lastVoice = null;
function pluck(m, when, dur = 1.2, vel = 0.8) {
  const c = audio(); if (!c) return;
  const t = Math.max(when == null ? c.currentTime : when, c.currentTime);
  if (S.settings.small) m += 12;
  if (lastVoice && lastVoice.end > t) {
    const pg = lastVoice.g.gain;
    try { if (pg.cancelAndHoldAtTime) pg.cancelAndHoldAtTime(t); else pg.cancelScheduledValues(t); } catch (e) { /* */ }
    pg.setTargetAtTime(0, t, 0.012);
    try { lastVoice.src.stop(t + 0.1); } catch (e) { /* */ }
  }
  const src = c.createBufferSource(); src.buffer = bassBuffer(freq(m));
  const g = c.createGain();
  g.gain.setValueAtTime(vel, t);
  g.gain.setValueAtTime(vel, t + Math.max(0.02, dur - 0.08));
  g.gain.setTargetAtTime(0, t + Math.max(0.02, dur - 0.08), 0.05);
  src.connect(g); g.connect(toneF);
  const end = t + dur + 0.35;
  src.start(t); src.stop(end);
  lastVoice = { g, src, end };
}
function click(when, level, dest) {
  const c = ctx; if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'sine';
  o.frequency.value = level === 2 ? 1760 : level === 1 ? 1180 : 880;
  const v = level === 2 ? 0.55 : level === 1 ? 0.35 : 0.16;
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(v, when + 0.001);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.05);
  o.connect(g); g.connect(dest || master); o.start(when); o.stop(when + 0.06);
}
class Clock {
  constructor(tick) { this.tick = tick; this.timer = null; }
  start() { this.stop(); this.timer = setInterval(() => this.tick(), 25); this.tick(); }
  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
}
// vizualni događaji sinkronizirani sa satom zvuka
const visQ = []; let rafOn = false;
function vis(time, fn) {
  let i = visQ.length; while (i > 0 && visQ[i - 1].time > time) i--;
  visQ.splice(i, 0, { time, fn });
  if (!rafOn) { rafOn = true; requestAnimationFrame(visLoop); }
}
function visLoop() {
  const now = ctx ? ctx.currentTime : 0;
  while (visQ.length && visQ[0].time <= now) { try { visQ.shift().fn(); } catch (e) { console.error(e); } }
  if (visQ.length) requestAnimationFrame(visLoop); else rafOn = false;
}
function clearVis() { visQ.length = 0; }

let wakeLock = null;
async function wake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}

/* ---------------- Tablatura: zapis i reprodukcija ----------------
   "E5" = žica E, 5. prag, četvrtinka; ":8" osminka, ":2" polovinka, ":1" cijela
   "r" = pauza; "*4" ponovi notu; "( ... )*2" ponovi skupinu; "|" crta takta (samo radi čitljivosti) */
function parseTab(src) {
  src = src.replace(/\(([^()]+)\)\*(\d+)/g, (_, g, n) => Array(+n).fill(g).join(' '));
  const out = [];
  for (const tok of src.split(/\s+/)) {
    if (!tok || tok === '|') continue;
    const [body, rep] = tok.split('*');
    const [n, dur] = body.split(':');
    const d = { '1': 4, '2': 2, '4': 1, '8': 0.5 }[dur || '4'];
    for (let r = 0; r < (+rep || 1); r++) out.push(n === 'r' ? { rest: true, d } : { s: n[0], f: +n.slice(1), d });
  }
  return out;
}
const evMidi = e => LETTER_MIDI[e.s] + e.f;

function playTab(events, o) {
  const c = audio(); if (!c) return null;
  const spb = 60 / o.bpm;
  events.forEach(e => { if (!e.rest) bassBuffer(freq(evMidi(e) + (S.settings.small ? 12 : 0))); }); // pripremi tonove unaprijed
  const total = events.reduce((a, e) => a + e.d, 0);
  const t0 = c.currentTime + 0.12;
  for (let i = 0; i < 4; i++) { click(t0 + i * spb, i === 0 ? 2 : 1); const k = 4 - i; vis(t0 + i * spb, () => o.onNote(-1, k)); }
  let passStart = t0 + 4 * spb, i = 0, beatAt = 0, clickBeat = 0, ended = false;
  const clock = new Clock(() => {
    for (let guard = 0; guard < 2; guard++) {
      const horizon = c.currentTime + 0.15;
      while (clickBeat < total && passStart + clickBeat * spb < horizon) {
        if (o.clickOn()) click(passStart + clickBeat * spb, clickBeat % 4 === 0 ? 2 : 1);
        clickBeat++;
      }
      while (i < events.length && passStart + beatAt * spb < horizon) {
        const ev = events[i], at = passStart + beatAt * spb;
        if (!ev.rest) pluck(evMidi(ev), at, Math.min(ev.d * spb * 0.92, 1.8));
        const k = i; vis(at, () => o.onNote(k));
        beatAt += ev.d; i++;
      }
      if (i >= events.length && clickBeat >= total) {
        const end = passStart + total * spb;
        if (o.loop()) { passStart = end; i = 0; beatAt = 0; clickBeat = 0; continue; }
        if (!ended) { ended = true; clock.stop(); vis(end, () => o.onEnd()); }
      }
      break;
    }
  });
  clock.start();
  return { stop() { clock.stop(); clearVis(); } };
}

function makeTab(el, events) {
  let hi = -1, lastW = 0, res = {};
  function draw() {
    const W = Math.max(260, el.clientWidth || 320); lastW = W;
    const tun = TUNING().slice().reverse();               // visoka žica gore
    const letters = tun.map(m => MIDI_LETTER[m]);
    const gap = 17, beatW = W < 420 ? 30 : 38, pad = 28, barW = 4 * beatW;
    const perRow = Math.max(1, Math.floor((W - pad - 6) / barW));
    let beat = 0;
    const items = events.map((e, i) => { const it = Object.assign({ i, beat }, e); beat += e.d; return it; });
    const bars = Math.max(1, Math.ceil(beat / 4 - 1e-9));
    const rows = Math.ceil(bars / perRow);
    const rowH = gap * (tun.length - 1) + 34, H = rows * rowH + 4;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Tablatura">`;
    for (let r = 0; r < rows; r++) {
      const y0 = r * rowH + 16, nb = Math.min(perRow, bars - r * perRow), x1 = pad + nb * barW;
      tun.forEach((m, k) => {
        const y = y0 + k * gap;
        s += `<line class="sl" x1="${pad}" y1="${y}" x2="${x1}" y2="${y}"/><text class="lbl" x="6" y="${y + 4.5}">${esc(nn(m))}</text>`;
      });
      for (let b = 0; b <= nb; b++) { const x = pad + b * barW; s += `<line class="bl" x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + gap * (tun.length - 1)}"/>`; }
    }
    for (const it of items) {
      const bar = Math.floor(it.beat / 4 + 1e-9), row = Math.floor(bar / perRow), col = bar % perRow;
      const y0 = row * rowH + 16;
      const x = pad + col * barW + (it.beat - bar * 4) * beatW + Math.min(beatW * it.d, beatW) / 2 + 2;
      if (it.rest) {
        const y = y0 + (tun.length - 1) * gap / 2;
        s += `<g class="tn rest" data-i="${it.i}"><rect x="${x - 7}" y="${y - 9}" width="14" height="18" rx="4"/><text x="${x}" y="${y + 5.5}">–</text></g>`;
      } else {
        const k = letters.indexOf(it.s); if (k < 0) continue;
        const y = y0 + k * gap, w = it.f > 9 ? 22 : 15;
        s += `<g class="tn" data-i="${it.i}"><rect x="${x - w / 2}" y="${y - 9}" width="${w}" height="18" rx="4"/><text x="${x}" y="${y + 5.5}">${it.f}</text></g>`;
      }
    }
    el.innerHTML = s + '</svg>';
    mark();
  }
  const RC = ['ok', 'close', 'miss', 'wrong'];
  function mark() { $$('.tn', el).forEach(g => { const i = +g.dataset.i; g.classList.toggle('on', i === hi); RC.forEach(c => g.classList.toggle('r-' + c, res[i] === c)); }); }
  const ro = new ResizeObserver(() => { if (Math.abs((el.clientWidth || 0) - lastW) > 4) draw(); });
  ro.observe(el); draw();
  return { hi(i) { hi = i; mark(); }, paint(r) { res = r || {}; mark(); }, draw };
}

/* ---------------- Vrat (fretboard) ---------------- */
function makeFretboard(el, o) {
  const opt = Object.assign({ frets: 12, orient: 'auto', compact: false, rowH: 46, marks: () => [], onTap: null }, o);
  let lastW = 0;
  function layout() {
    const W = Math.max(280, el.clientWidth || 320);
    const tun = TUNING(), ns = tun.length, F = opt.frets;
    const vert = opt.orient === 'v' || (opt.orient === 'auto' && W < 560);
    const spans = []; for (let k = 1; k <= F; k++) spans.push(Math.pow(0.96, k - 1));
    const tot = spans.reduce((a, b) => a + b, 0);
    const g = { vert, ns, F, tun, W };
    let start, len;
    if (!vert) {
      const gap = opt.compact ? 24 : 36, top = 8, open = opt.compact ? 26 : 34, x0 = open + 8;
      start = x0; len = W - 8 - x0;
      g.gap = gap; g.c0 = top; g.c1 = top + ns * gap; g.H = g.c1 + (opt.compact ? 18 : 24);
      g.openPos = x0 - open / 2 - 3;
      g.cross = si => top + (ns - 1 - si) * gap + gap / 2;
    } else {
      const Wv = Math.min(W, 420), left = (W - Wv) / 2 + 30, right = (W - Wv) / 2 + Wv - 8, gap = (right - left) / ns;
      start = 50; len = opt.rowH * F;
      g.gap = gap; g.c0 = left; g.c1 = left + ns * gap; g.H = start + len + 10;
      g.openPos = start - 24;
      g.cross = si => left + si * gap + gap / 2;
    }
    g.fx = [start]; let acc = start; spans.forEach(sp => { acc += sp / tot * len; g.fx.push(acc); });
    g.along = f => f === 0 ? g.openPos : (g.fx[f - 1] + g.fx[f]) / 2;
    g.pt = (si, f) => vert ? { x: g.cross(si), y: g.along(f) } : { x: g.along(f), y: g.cross(si) };
    g.R = Math.min(g.gap * 0.38, vert ? 15 : 14);
    return g;
  }
  function draw() {
    const g = layout(), v = g.vert; lastW = el.clientWidth;
    const P = (a, c) => v ? `${c.toFixed(1)},${a.toFixed(1)}` : `${a.toFixed(1)},${c.toFixed(1)}`;
    const XY = (a, c) => v ? `x="${c}" y="${a}"` : `x="${a}" y="${c}"`;
    const line = (a1, c1, a2, c2, cls, extra = '') => { const p1 = P(a1, c1).split(','), p2 = P(a2, c2).split(','); return `<line class="${cls}" x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" ${extra}/>`; };
    const a0 = g.fx[0], a1 = g.fx[g.F], cm = (g.c0 + g.c1) / 2;
    let s = `<svg viewBox="0 0 ${g.W} ${g.H}" width="${g.W}" height="${g.H}" role="img" aria-label="Vrat bas gitare">
      <defs><linearGradient id="woodg" x1="0" y1="0" x2="${v ? 1 : 0}" y2="${v ? 0 : 1}"><stop offset="0" stop-color="#55331f"/><stop offset=".5" stop-color="#4a2b1f"/><stop offset="1" stop-color="#2f1b13"/></linearGradient></defs>`;
    s += v ? `<rect class="wood" x="${g.c0}" y="${a0}" width="${g.c1 - g.c0}" height="${a1 - a0}" rx="3"/>`
           : `<rect class="wood" x="${a0}" y="${g.c0}" width="${a1 - a0}" height="${g.c1 - g.c0}" rx="3"/>`;
    const ir = Math.max(3.5, g.gap * 0.13);
    for (const f of [3, 5, 7, 9, 15]) if (f <= g.F) { const [x, y] = P(g.along(f), cm).split(','); s += `<circle class="inl" cx="${x}" cy="${y}" r="${ir}"/>`; }
    if (g.F >= 12) for (const c of [g.c0 + g.gap, g.c1 - g.gap]) { const [x, y] = P(g.along(12), c).split(','); s += `<circle class="inl" cx="${x}" cy="${y}" r="${ir}"/>`; }
    for (let k = 1; k <= g.F; k++) s += line(g.fx[k], g.c0, g.fx[k], g.c1, 'fret');
    s += line(a0, g.c0 + 1, a0, g.c1 - 1, 'nut');
    for (let si = 0; si < g.ns; si++) {
      const c = g.cross(si), w = (1 + (g.ns - 1 - si) * 0.6).toFixed(2);
      s += line(a0 - 2, c, a1, c, 'str', `stroke-width="${w}"`);
      s += `<text class="sn" ${XY(g.openPos, c + 5)}>${esc(strName(si))}</text>`;
    }
    const nums = opt.compact ? [3, 5, 7, 9, 12] : [1, 3, 5, 7, 9, 12];
    for (const f of nums) if (f <= g.F) {
      s += v ? `<text class="fn" x="${g.c0 - 16}" y="${g.along(f) + 4.5}">${f}</text>`
             : `<text class="fn" x="${g.along(f)}" y="${g.c1 + 17}">${f}</text>`;
    }
    for (const m of opt.marks()) {
      if (m.si < 0 || m.si >= g.ns || m.f < 0 || m.f > g.F) continue;
      const p = g.pt(m.si, m.f);
      s += `<g class="mk ${m.cls || ''}" transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})"><circle r="${g.R}"/>${m.label ? `<text y="4.5">${esc(m.label)}</text>` : ''}</g>`;
    }
    if (opt.onTap) {
      for (let si = 0; si < g.ns; si++) for (let f = 0; f <= g.F; f++) {
        const aA = f === 0 ? g.openPos - 18 : g.fx[f - 1], aB = f === 0 ? a0 : g.fx[f];
        const cA = g.cross(si) - g.gap / 2;
        s += v ? `<rect class="hit" data-s="${si}" data-f="${f}" x="${cA}" y="${aA}" width="${g.gap}" height="${aB - aA}"/>`
               : `<rect class="hit" data-s="${si}" data-f="${f}" x="${aA}" y="${cA}" width="${aB - aA}" height="${g.gap}"/>`;
      }
    }
    el.innerHTML = s + '</svg>';
  }
  if (opt.onTap) el.addEventListener('pointerdown', e => {
    const h = e.target.closest('.hit'); if (!h) return;
    e.preventDefault(); opt.onTap(+h.dataset.s, +h.dataset.f);
  });
  const ro = new ResizeObserver(() => { if (Math.abs((el.clientWidth || 0) - lastW) > 4) draw(); });
  ro.observe(el); draw();
  return { draw };
}

/* ---------------- Sadržaj lekcija ---------------- */
const UNITS = ['Prvi koraci', 'Ritam', 'Note na vratu', 'Ljestvice', 'Prvi grooveovi'];
const LESSONS = [
  { id: 1, u: 0, title: 'Upoznaj svoj bas', short: 'Dijelovi basa i imena žica',
    body: `<p>Bas gitara najčešće ima <b>četiri žice</b>. Od najdeblje (najdublji ton) prema najtanjoj zovu se <b>E – A – D – G</b>. Zapamti ih rečenicom: <i>„<b>E</b>to <b>A</b>na <b>D</b>anas <b>G</b>leda.”</i></p>
      <p>Glavni dijelovi su <b>glava</b> s ključevima za štimanje, <b>vrat</b> s metalnim <b>pragovima</b> i <b>tijelo</b> na kojem su <b>magneti</b> (pickupi) te potenciometri za glasnoću i boju tona.</p>
      <p>Kad odsviraš žicu ne pritišćući nijedan prag, to je <b>prazna žica</b>. Prazne žice su tvoje prve četiri note.</p>`,
    tips: ['Prije svakog vježbanja naštimaj bas – u kartici <b>Štimer</b> su i referentni tonovi.', 'Cilj nije brzina nego čist, ujednačen ton svake note.'],
    ex: [{ t: 'Prazne žice', d: 'Svaku žicu odsviraj četiri puta. Broji naglas: 1, 2, 3, 4.', bpm: 60, n: 'E0*4 | A0*4 | D0*4 | G0*4' }] },
  { id: 2, u: 0, title: 'Držanje i trzanje', short: 'Desna ruka: prsti i i m',
    body: `<p>Sjedni uspravno, bas osloni na desno bedro, a vrat lagano podigni prema gore. Palac desne ruke odmori na magnetu ili na E žici kad je ne sviraš.</p>
      <p>Žice trzaš <b>kažiprstom (i)</b> i <b>srednjim prstom (m)</b> – <b>naizmjence</b>: i, m, i, m… Trzaj jagodicom, ne noktom, i povuci prst preko žice prema sebi.</p>
      <p>Nakon trzaja prst se <b>odmori na susjednoj debljoj žici</b>. Ta tehnika (eng. <i>rest stroke</i>) daje pun ton i usput prigušuje žicu ispod.</p>`,
    tips: ['Nikad ne sviraj istim prstom dvaput zaredom – izmjenjuj i i m.', 'Ramena i zapešće neka budu opušteni. Ako nešto boli, stani i odmori.'],
    ex: [
      { t: 'Izmjena prstiju', d: 'Pazi da se i i m stalno izmjenjuju.', bpm: 60, n: 'E0*4 | E0*4 | A0*4 | A0*4' },
      { t: 'Skakanje po žicama', d: 'Mijenjaj žice bez zastoja. Gledaj desnu ruku, ne lijevu.', bpm: 60, n: 'E0 A0 E0 A0 | A0 D0 A0 D0 | D0 G0 D0 G0 | G0 D0 A0 E0' }
    ] },
  { id: 3, u: 0, title: 'Čitanje tablature', short: 'Tab: crte su žice, brojevi pragovi',
    body: `<p><b>Tablatura</b> (tab) je najjednostavniji zapis za bas. Svaka vodoravna crta je jedna žica: <b>gornja crta je G</b> (najtanja), <b>donja je E</b> (najdeblja) – kao da gledaš bas u krilu odozgo.</p>
      <p>Broj na crti govori <b>koji prag pritisnuti</b>. <b>0</b> znači praznu žicu. Čitaš s lijeva na desno, a okomite crte dijele glazbu na <b>taktove</b>.</p>
      <p>Pauzu u našim tabovima označava crtica <b>–</b>. Dodirni <b>Sviraj</b> i prati koja se nota upravo svira – ispod taba vidiš i gdje je na vratu.</p>`,
    tips: ['Prvo pročitaj tab polako bez basa, pa ga tek onda odsviraj.'],
    ex: [{ t: 'Prvi tab', d: 'Samo prazne žice, ali zapisane tabom.', bpm: 66, n: 'E0 A0 D0 G0 | G0 D0 A0 E0 | E0 E0 A0 A0 | D0 D0 G0 G0' }] },
  { id: 4, u: 0, title: 'Lijeva ruka: prst po pragu', short: 'Prsti 1–2–3–4 i čist ton',
    body: `<p>Prsti lijeve ruke imaju brojeve: <b>1</b> kažiprst, <b>2</b> srednji, <b>3</b> prstenjak, <b>4</b> mali. Palac je iza vrata, otprilike nasuprot srednjem prstu.</p>
      <p>Pravilo za početak: <b>jedan prst – jedan prag</b>. Prst 1 svira 1. prag, prst 2 drugi, prst 3 treći, prst 4 četvrti.</p>
      <p>Pritisni žicu <b>tik iza metalnog praga</b> (na strani prema tijelu), ne na samom pragu i ne u sredini polja. Pritišći samo onoliko jako koliko treba da ton ne zuji.</p>`,
    tips: ['Zujanje znači da si predaleko od praga ili da premalo pritišćeš.', 'Ostavi prste blizu žica i kad ih ne koristiš.'],
    ex: [
      { t: 'Kromatska vježba 1-2-3-4', d: 'Na svakoj žici pragovi 1, 2, 3, 4 – svaki svojim prstom.', bpm: 60, n: 'E1 E2 E3 E4 | A1 A2 A3 A4 | D1 D2 D3 D4 | G1 G2 G3 G4' },
      { t: 'I natrag', d: 'Ista vježba unatrag, od G žice prema E.', bpm: 60, n: 'G4 G3 G2 G1 | D4 D3 D2 D1 | A4 A3 A2 A1 | E4 E3 E2 E1' }
    ] },
  { id: 5, u: 1, title: 'Četvrtinke i brojanje', short: 'Takt, doba i metronom',
    body: `<p>Glazba je podijeljena na <b>taktove</b>, a većina pjesama je u mjeri <b>4/4</b>: četiri <b>dobe</b> u taktu. <b>Četvrtinka</b> traje jednu dobu.</p>
      <p>Dok sviraš, broji naglas: <b>„1, 2, 3, 4”</b>. Metronom ti daje ujednačen puls – prvi klik u taktu je glasniji.</p>
      <p>Basist i bubnjar zajedno čine <b>ritam sekciju</b>. Tvoj najvažniji posao je da sviraš <b>točno na vrijeme</b> – važnije je od broja nota.</p>`,
    tips: ['Počni sporije nego što misliš da trebaš.', 'Kad vježbu odsviraš 3 puta zaredom bez greške, digni tempo za 5 BPM.'],
    ex: [{ t: 'Četvrtinke s metronomom', d: 'Pokušaj da ton i klik zvuče kao jedan udarac.', bpm: 72, n: 'A0*4 | A0*4 | D0*4 | E0*4' }] },
  { id: 6, u: 1, title: 'Osminke', short: 'Dvije note na svaku dobu',
    body: `<p><b>Osminka</b> traje pola dobe, pa na svaku dobu dolaze dvije. Broji: <b>„1 i 2 i 3 i 4 i”</b>.</p>
      <p>Ravne osminke na jednoj noti temelj su rock basa. Ovdje je izmjena prstiju <b>i–m</b> posebno važna – bez nje ćeš se brzo umoriti.</p>`,
    tips: ['Note neka budu jednako glasne – i one na „i”.'],
    ex: [
      { t: 'Rock osminke', d: 'Osam nota u taktu, ujednačeno.', bpm: 70, n: 'E0:8*8 | E0:8*8 | A0:8*8 | A0:8*8' },
      { t: 'Četvrtinke i osminke', d: 'Dvije četvrtinke pa četiri osminke.', bpm: 70, n: 'E0 E0 E0:8*4 | A0 A0 A0:8*4 | D0 D0 D0:8*4 | E0:8*8' }
    ] },
  { id: 7, u: 1, title: 'Pauze i prigušivanje', short: 'Tišina je dio groovea',
    body: `<p><b>Pauza</b> je tišina koja traje kao i nota. Na basu žica zvoni dugo, pa pauzu moraš <b>napraviti</b>: lagano dotakni žicu prstima lijeve ruke (samo popusti pritisak) ili prstom desne ruke.</p>
      <p>Prazne žice posebno vole zvoniti – priguši ih prstom desne ruke na kraju note.</p>`,
    tips: ['Kratke note s jasnim pauzama zvuče „funky” – to je cilj.'],
    ex: [
      { t: 'Nota – pauza', d: 'Na svakoj pauzi potpuno utišaj žicu.', bpm: 70, n: 'E0 r E0 r | A0 r A0 r | D0 r D0 r | E0 r r r' },
      { t: 'Kratke osminke', d: 'Osminka, pauza, osminka, pauza – pa dvije četvrtinke.', bpm: 70, n: 'E0:8 r:8 E0:8 r:8 E0 E0 | A0:8 r:8 A0:8 r:8 A0 A0 | E0:8 r:8 E0:8 r:8 E0 E0 | A0 r D0 r' }
    ] },
  { id: 8, u: 2, title: 'Note na E i A žici', short: 'Glazbena abeceda na vratu',
    body: `<p>Prirodne note su <b>C D E F G A {B}</b>. Između većine susjednih nota su <b>dva praga</b> (cijeli ton), a samo između <b>E–F</b> i <b>{B}–C</b> je <b>jedan prag</b> (pola tona).</p>
      <p><b>E žica:</b> E (0), F (1), G (3), A (5), {B} (7), C (8), D (10), E (12).<br><b>A žica:</b> A (0), {B} (2), C (3), D (5), E (7), F (8), G (10), A (12).</p>
      <p>Na <b>12. pragu</b> (dvije točkice) note se ponavljaju – oktavu više od prazne žice.</p>`,
    tips: ['Vježbaj u kartici <b>Vježbe → Koja nota?</b> – 5 minuta dnevno je dovoljno.'],
    ex: [
      { t: 'Note na E žici', d: 'Gore do 12. praga i natrag. Izgovaraj imena nota.', bpm: 60, n: 'E0 E1 E3 E5 | E7 E8 E10 E12 | E12 E10 E8 E7 | E5 E3 E1 E0' },
      { t: 'Note na A žici', d: 'Isto na A žici.', bpm: 60, n: 'A0 A2 A3 A5 | A7 A8 A10 A12 | A12 A10 A8 A7 | A5 A3 A2 A0' }
    ] },
  { id: 9, u: 2, title: 'Oktave', short: 'Ista nota, viša visina',
    body: `<p><b>Oktava</b> je ista nota, ali viša. Najlakši oblik: <b>dvije žice više i dva praga dalje</b>. Na primjer G na E žici (3. prag) → G na D žici (5. prag).</p>
      <p>Donju notu sviraj prstom 1, gornju prstom 3 ili 4. Oktave su temelj disco i funk basa.</p>`,
    tips: ['Desna ruka preskače jednu žicu – priguši onu između.'],
    ex: [
      { t: 'Oktavni oblik', d: 'Nota, pa ista nota oktavu više.', bpm: 70, n: 'E3 E3 D5 D5 | A3 A3 G5 G5 | E5 E5 D7 D7 | E3 r D5 r' },
      { t: 'Disco oktave', d: 'Skakanje u osminkama – drži ruku na mjestu.', bpm: 80, n: '(E3:8 D5:8)*4 | (A3:8 G5:8)*4 | (E5:8 D7:8)*4 | (E3:8 D5:8)*4' }
    ] },
  { id: 10, u: 3, title: 'Dur ljestvica', short: 'Vesela ljestvica od 7 nota',
    body: `<p><b>Ljestvica</b> je niz nota po određenom razmaku. <b>Dur</b> zvuči vedro, a razmaci su: <b>cijeli – cijeli – pola – cijeli – cijeli – cijeli – pola</b> (2-2-1-2-2-2-1 prag).</p>
      <p><b>C-dur</b> od A žice: C (A3, prst 2), D (A5, prst 4), E (D2, prst 1), F (D3, prst 2), G (D5, prst 4), A (G2, prst 1), {B} (G4, prst 3), C (G5, prst 4).</p>
      <p>Isti oblik možeš pomaknuti bilo kamo: krene li s E žice na 3. pragu, dobiješ <b>G-dur</b>.</p>`,
    tips: ['Na kartici <b>Vrat</b> odaberi Ljestvica → Dur i vidi cijeli raspored.'],
    ex: [
      { t: 'C-dur gore i dolje', d: 'Pazi na prste: 2-4, 1-2-4, 1-3-4.', bpm: 60, n: 'A3 A5 D2 D3 | D5 G2 G4 G5 | G5 G4 G2 D5 | D3 D2 A5 A3' },
      { t: 'G-dur (isti oblik)', d: 'Isti prsti, jednu žicu niže.', bpm: 60, n: 'E3 E5 A2 A3 | A5 D2 D4 D5 | D5 D4 D2 A5 | A3 A2 E5 E3' }
    ] },
  { id: 11, u: 3, title: 'Mol pentatonika', short: '5 nota za rock i blues',
    body: `<p><b>Pentatonika</b> ima pet nota i zvuči dobro preko gotovo svake rock ili blues pjesme. <b>A-mol pentatonika</b>: A, C, D, E, G.</p>
      <p>Oblik je jednostavan – <b>dvije note po žici</b>: E5 i E8, A5 i A7, D5 i D7, G5 i G7. Prst 1 je stalno na 5. pragu.</p>`,
    tips: ['Ovo je „kutija” iz koje nastaju bezbrojni riffovi – zapamti je.'],
    ex: [
      { t: 'A-mol pentatonika', d: 'Gore i dolje, prst 1 na 5. pragu.', bpm: 60, n: 'E5 E8 A5 A7 | D5 D7 G5 G7 | G7 G5 D7 D5 | A7 A5 E8 E5' },
      { t: 'Mali riff', d: 'Prvi riff iz pentatonike.', bpm: 80, n: 'E5 E8:8 E5:8 A5 A7 | E5 E8:8 E5:8 A7 A5 | E5 E8:8 E5:8 A5 A7 | D5 A7 E8 E5' }
    ] },
  { id: 12, u: 4, title: 'Korijen i kvinta', short: 'Najčešći bas obrazac',
    body: `<p>Većina bas linija kreće od <b>korijena</b> akorda – na akordu A sviraš notu A. Druga najkorisnija nota je <b>kvinta</b>: <b>jedna žica više, dva praga dalje</b>.</p>
      <p>A (E5) → E (A7). Ovaj oblik pomičeš po vratu za svaki akord.</p>`,
    tips: ['Korijen na prvu dobu takta – gotovo uvijek dobar izbor.'],
    ex: [
      { t: 'Korijen–kvinta', d: 'Akordi A i D.', bpm: 70, n: 'E5 E5 A7 A7 | E5 E5 A7 A7 | A5 A5 D7 D7 | E5 r A7 r' },
      { t: 'Country stil', d: 'Korijen i kvinta naizmjence: A, D, E, A.', bpm: 90, n: 'E5 A7 E5 A7 | A5 D7 A5 D7 | E0 A2 E0 A2 | E5 A7 E5 r' }
    ] },
  { id: 13, u: 4, title: 'Korijen–kvinta–oktava', short: 'Oblik za rock i pop',
    body: `<p>Dodaj oktavu i dobit ćeš jedan od najkorištenijih oblika: <b>korijen (prst 1) – kvinta (prst 3) – oktava (prst 4)</b>. Za A: E5, A7, D7.</p>
      <p>Oblik je pomičan: korijen može biti na E ili na A žici – sve se samo pomakne jednu žicu više.</p>`,
    tips: ['Druga vježba je poznata pop progresija C – G – Am – F: čut ćeš je u stotinama pjesama.'],
    ex: [
      { t: 'R-5-8 u A', d: 'Korijen, kvinta, oktava, kvinta.', bpm: 80, n: 'E5 A7 D7 A7 | E5 A7 D7 A7 | A5 D7 G7 D7 | E5 A7 D7 r' },
      { t: 'Pop progresija C–G–Am–F', d: 'Isti oblik na četiri akorda.', bpm: 80, n: 'A3 D5 G5 D5 | E3 A5 D5 A5 | E5 A7 D7 A7 | E1 A3 D3 A3' }
    ] },
  { id: 14, u: 4, title: 'Prva pjesma: blues u A', short: '12 taktova bluesa',
    body: `<p><b>Blues od 12 taktova</b> temelj je rock’n’rolla. Akordi idu ovako: <b>A</b> (4 takta), <b>D</b> (2), <b>A</b> (2), <b>E</b> (1), <b>D</b> (1), <b>A</b> (1), <b>E</b> (1).</p>
      <p>Na svakom akordu sviraš <b>korijen – kvintu – sekstu – kvintu</b>. Za A: E5, A7, A9, A7. Za D: A5, D7, D9, D7. Za E: E0, A2, A4, A2.</p>
      <p>Kad ovo odsviraš bez zastoja, sviraš svoju prvu pravu bas dionicu. Čestitam!</p>`,
    tips: ['Smanji tempo na 60 i uključi Ponavljaj – vrti dok ne ide samo od sebe.'],
    ex: [{ t: 'Blues u A (12 taktova)', d: 'Prati promjene akorda: A A A A | D D A A | E D A E.', bpm: 90,
      n: '(E5 A7 A9 A7)*4 | (A5 D7 D9 D7)*2 | (E5 A7 A9 A7)*2 | E0 A2 A4 A2 | A5 D7 D9 D7 | E5 A7 A9 A7 | E0 A2 A4 A2' }] }
];
const fmt = h => h.replaceAll('{B}', nn(11));

/* ---------------- Usmjeravanje ---------------- */
let cleanup = null;
const ROUTES = { lekcije: viewLessons, vrat: viewFretboard, metronom: viewMetronome, stimer: viewTuner, vjezbe: viewPractice };
function route() {
  voice.stop(); if (chatClose) chatClose(); stopAllPlayback = () => {};
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  const h = location.hash.slice(1) || 'lekcije';
  const v = $('#view'); v.innerHTML = '';
  let tab = 'lekcije', res;
  const m = h.match(/^lekcija-(\d+)$/);
  if (m) res = viewLesson(v, +m[1]);
  else { tab = ROUTES[h] ? h : 'lekcije'; res = ROUTES[tab](v); }
  cleanup = typeof res === 'function' ? res : null;
  $$('#tabs a').forEach(a => { const on = a.dataset.tab === tab; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  window.scrollTo(0, 0);
}

/* ---------------- Pogled: popis lekcija ---------------- */
function viewLessons(v) {
  const done = LESSONS.filter(l => S.done[l.id]).length;
  const next = LESSONS.find(l => !S.done[l.id]);
  const target = next || LESSONS[LESSONS.length - 1];
  const acc = S.quiz.total ? Math.round(S.quiz.right / S.quiz.total * 100) + '%' : '–';
  const lead = done === 0 ? 'Dobrodošao u Bas školu!' : next ? 'Nastavi gdje si stao' : 'Sve lekcije su savladane – svaka čast!';
  v.innerHTML = `
    <section class="hero">
      <p class="lead">${lead}</p>
      <h1>${esc(target.title)}</h1>
      <p>Lekcija ${target.id} · ${esc(target.short)}</p>
      <a class="btn primary" href="#lekcija-${target.id}">${done === 0 ? 'Kreni s prvom lekcijom' : next ? 'Nastavi lekciju' : 'Ponovi blues'}</a>
      ${heroNeck()}
    </section>
    <div class="stats">
      <div><b>${streak()}</b><span>dana zaredom</span></div>
      <div><b>${done}/${LESSONS.length}</b><span>lekcija</span></div>
      <div><b>${acc}</b><span>točnost nota</span></div>
    </div>
    <section class="coach home-coach" id="homeCoach" hidden>
      <div class="coach-top">${AVATAR}<div><b>Imaš pitanje?</b><p>Instruktor ti objašnjava sve o basu – tehniku, ritam, vježbanje.</p></div></div>
      <button class="btn" id="hAsk">Pitaj instruktora</button>
    </section>
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${LESSONS.length}" aria-valuenow="${done}" aria-label="Napredak kroz lekcije"><i style="width:${done / LESSONS.length * 100}%"></i></div>
    ${UNITS.map((u, ui) => {
      const ls = LESSONS.filter(l => l.u === ui), d = ls.filter(l => S.done[l.id]).length;
      return `<section class="unit"><div class="unit-head"><h2>${esc(u)}</h2><small>${d}/${ls.length}</small></div>
        ${ls.map(l => `<a class="lrow ${S.done[l.id] ? 'done' : next && l.id === next.id ? 'next' : ''}" href="#lekcija-${l.id}">
          <span class="num">${S.done[l.id] ? '✓' : l.id}</span><span><b>${esc(l.title)}</b><small>${esc(l.short)}</small></span></a>`).join('')}
      </section>`;
    }).join('')}`;
  mountHomeCoach(v);
}
function mountHomeCoach(v) {
  $('#hAsk', v).addEventListener('click', () => openChat(0));
  capsReady.then(() => { if (v.isConnected && caps.sample) $('#homeCoach', v).hidden = false; });
}
function heroNeck() {
  let s = '<svg class="neck" viewBox="0 0 400 110" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3622"/><stop offset="1" stop-color="#2a170f"/></linearGradient></defs><rect width="400" height="110" fill="url(#hw)"/>';
  let x = 30; for (let k = 0; k < 9; k++) { s += `<line x1="${x}" y1="0" x2="${x}" y2="110" stroke="#c9ccd1" stroke-width="2.2" opacity=".8"/>`; x += 52 * Math.pow(0.94, k); }
  s += '<circle cx="132" cy="55" r="5" fill="#e9e1d2" opacity=".7"/><circle cx="226" cy="55" r="5" fill="#e9e1d2" opacity=".7"/>';
  const ys = [18, 43, 68, 93], ws = [1.4, 2, 2.7, 3.4];
  ys.forEach((y, i) => { s += `<line x1="0" y1="${y}" x2="400" y2="${y}" stroke="#ddd7ca" stroke-width="${ws[i]}"/>`; });
  s += `<line class="vib" x1="0" y1="68" x2="400" y2="68" stroke="#fff" stroke-opacity=".55" stroke-width="2.7"/>`;
  s += '<circle cx="104" cy="68" r="11" fill="#ff5a36" stroke="#fff" stroke-width="2"/></svg>';
  return s;
}

/* ---------------- Pogled: lekcija ---------------- */
function viewLesson(v, id) {
  const L = LESSONS.find(l => l.id === id);
  if (!L) { location.hash = 'lekcije'; return null; }
  S.last = id; save();
  const idx = LESSONS.indexOf(L), prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
  v.innerHTML = `
    <a class="back" href="#lekcije">← Sve lekcije</a>
    <p class="unit-label">${esc(UNITS[L.u])} · lekcija ${L.id} od ${LESSONS.length}</p>
    <h1 data-say="h">${esc(L.title)}</h1>
    <section class="coach">
      <div class="coach-top">${AVATAR}<div><b>Instruktor</b><p data-say="gi">Evo što radimo u ovoj lekciji:</p></div></div>
      <ol class="goals">${GOALS[L.id].map((g, i) => `<li data-say="g${i}">${esc(g)}</li>`).join('')}</ol>
      <div class="coach-btns">
        <button class="btn primary" id="cListen" hidden>${ICON.speak}<span>Poslušaj lekciju</span></button>
        <button class="btn" id="cAsk" hidden>Pitaj instruktora</button>
      </div>
      <p class="hint" id="cNote" hidden>Glas i razgovor s instruktorom dostupni su kad aplikaciju otvoriš u Claudeu ili na uređaju s hrvatskim glasom.</p>
    </section>
    <div class="prose">${(() => { let i = 0; return fmt(L.body).replace(/<p>/g, () => `<p data-say="p${i++}">`); })()}</div>
    ${L.tips.length ? `<aside class="tips" data-say="tp"><h2>Savjeti</h2><ul>${L.tips.map(t => `<li>${fmt(t)}</li>`).join('')}</ul></aside>` : ''}
    <h2 class="sec">Vježbe</h2>
    ${L.ex.map((e, k) => `
      <div class="ex">
        <div class="ex-head"><h3 data-say="e${k}">${esc(e.t)}</h3><small>preporuka ${e.bpm} BPM</small></div>
        <button class="ex-say" data-k="${k}" hidden>${ICON.speak}<span>Objasni</span></button>
        <p class="ex-desc">${esc(e.d)}</p>
        <div class="tabwrap"><div class="tab"></div><div class="bigcount" hidden></div></div>
        <div class="mini-fb fb"></div>
        <div class="ex-ctrl">
          <button class="btn primary play" aria-label="Sviraj vježbu">${ICON.play}<span>Sviraj</span></button>
          <label class="tempo"><input type="range" min="40" max="160" step="5" value="${e.bpm}" aria-label="Tempo vježbe"><output>${e.bpm}</output></label>
          <div class="chks">
            <label class="chk"><input type="checkbox" class="c-click" checked> Metronom</label>
            <label class="chk"><input type="checkbox" class="c-loop"> Ponavljaj</label>
          </div>
        </div>
        <p class="countin" aria-live="polite"></p>
        <div class="rec">
          <div class="rec-bar">
            <button type="button" class="btn rec-btn">${ICON.rec}<span>Snimaj me</span></button>
            <div class="seg rec-mode" role="group" aria-label="Način snimanja"><button type="button" data-v="hp">Slušalice</button><button type="button" data-v="sp">Bez slušalica</button></div>
          </div>
          <p class="rec-msg" aria-live="polite"></p>
          <div class="rec-res" hidden></div>
        </div>
      </div>`).join('')}
    <div class="done-row" data-say="x"><button class="btn big wide" id="btnDone"></button></div>
    <nav class="pager">${prev ? `<a href="#lekcija-${prev.id}">← ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="#lekcija-${next.id}">${esc(next.title)} →</a>` : ''}</nav>`;

  let cur = null; const recs = [];
  $$('.ex', v).forEach((el, k) => {
    const e = L.ex[k], events = parseTab(e.n);
    const tab = makeTab($('.tab', el), events);
    const used = []; const seen = new Set();
    events.forEach(ev => { if (!ev.rest) { const key = ev.s + ev.f; if (!seen.has(key)) { seen.add(key); used.push(ev); } } });
    let on = -1;
    const fb = makeFretboard($('.mini-fb', el), {
      orient: 'h', compact: true,
      marks: () => {
        const cu = on >= 0 && !events[on].rest ? events[on] : null;
        return used.map(p => {
          const isOn = cu && cu.s === p.s && cu.f === p.f;
          return { si: siOf(p.s), f: p.f, cls: isOn ? 'on' : 'ghost', label: isOn ? nn(evMidi(p)) : '' };
        });
      }
    });
    const btn = $('.play', el), rng = $('input[type=range]', el), out = $('output', el), cnt = $('.countin', el);
    const setOn = i => { on = i; tab.hi(i); fb.draw(); };
    const stop = () => {
      if (cur && cur.k === k) { cur.p.stop(); cur = null; wake(false); }
      setOn(-1); btn.classList.remove('on'); btn.innerHTML = ICON.play + '<span>Sviraj</span>'; cnt.textContent = '';
    };
    const start = () => {
      if (cur) cur.stopUI();
      stopRec(); recs.forEach(r => r.stop());
      if (!audio()) return;
      voice.stop();
      practiced(); wake(true);
      const p = playTab(events, {
        bpm: +rng.value, loop: () => $('.c-loop', el).checked, clickOn: () => $('.c-click', el).checked,
        onNote: (i, c) => { if (i === -1) { cnt.textContent = 'Odbrojavanje… ' + c; } else { cnt.textContent = ''; setOn(i); } },
        onEnd: stop
      });
      if (!p) return;
      cur = { k, p, stopUI: stop };
      btn.classList.add('on'); btn.innerHTML = ICON.stop + '<span>Stani</span>';
    };
    btn.addEventListener('click', () => { if (cur && cur.k === k) stop(); else start(); });
    rng.addEventListener('input', () => { out.textContent = rng.value; });
    rng.addEventListener('change', () => { if (cur && cur.k === k) { stop(); start(); } });
    recs.push(mountRec(el, L, k, e, events, tab));
  });

  const bd = $('#btnDone', v);
  const paint = () => { const d = !!S.done[id]; bd.className = 'btn big wide ' + (d ? 'ok' : 'primary'); bd.textContent = d ? '✓ Savladano' : 'Označi kao savladano'; };
  paint();
  bd.addEventListener('click', () => {
    if (S.done[id]) delete S.done[id]; else { S.done[id] = Date.now(); practiced(); toast(next ? 'Bravo! Sljedeća: ' + next.title : 'Bravo! Završio si sve lekcije.'); }
    save(); paint();
  });
  stopAllPlayback = () => { if (cur) cur.stopUI(); stopRec(); recs.forEach(r => r.stop()); };
  const unCoach = mountCoach(v, L);
  return () => { if (cur) cur.stopUI(); recs.forEach(r => r.destroy()); mic.close(); wake(false); unCoach(); };
}

/* ---------------- Pogled: vrat ---------------- */
function viewFretboard(v) {
  const st = S.fb;
  v.innerHTML = `
    <h1 class="vh">Vrat</h1>
    <div class="seg wide" id="fbMode" role="group" aria-label="Prikaz">
      <button data-v="tap">Dodir</button><button data-v="all">Sve note</button><button data-v="scale">Ljestvica</button>
    </div>
    <div class="scale-opts" id="scaleOpts">
      <label>Tonika<select id="sRoot">${NAMES.map((_, i) => `<option value="${i}">${esc(nn(i + 60))}</option>`).join('')}</select></label>
      <label>Ljestvica<select id="sType">${Object.entries(SCALES).map(([k, s]) => `<option value="${k}">${esc(s.n)}</option>`).join('')}</select></label>
      <button class="btn" id="sPlay">${ICON.play}<span>Sviraj ljestvicu</span></button>
    </div>
    <p class="scale-notes" id="sNotes"></p>
    <p class="fb-info" id="fbInfo">Dodirni bilo koji prag i poslušaj ton.</p>
    <div class="fb" id="fb"></div>`;
  const info = $('#fbInfo', v);
  let hit = null, playing = null, timers = [], clock = null;
  const scalePcs = () => SCALES[st.scale].iv.map(i => (st.root + i) % 12);
  const fb = makeFretboard($('#fb', v), {
    onTap: (si, f) => {
      const m = TUNING()[si] + f; pluck(m, null, 1.6);
      hit = { si, f };
      info.innerHTML = `<b>${esc(nn(m))}</b> · žica ${esc(strName(si))}, ${f === 0 ? 'prazna žica' : f + '. prag'} · ${hz(freq(m))} Hz`;
      fb.draw();
    },
    marks: () => {
      const tun = TUNING(), ms = [];
      if (st.mode !== 'tap') {
        const pcs = st.mode === 'scale' ? scalePcs() : null;
        tun.forEach((o, si) => { for (let f = 0; f <= 12; f++) {
          const pc = (o + f) % 12;
          if (pcs && !pcs.includes(pc)) continue;
          ms.push({ si, f, cls: pcs && pc === st.root ? 'root' : '', label: nn(o + f) });
        } });
      }
      if (playing) ms.push({ si: playing.si, f: playing.f, cls: 'on', label: nn(tun[playing.si] + playing.f) });
      if (hit) ms.push({ si: hit.si, f: hit.f, cls: 'hit', label: nn(tun[hit.si] + hit.f) });
      return ms;
    }
  });
  const paint = () => {
    $$('#fbMode button', v).forEach(b => b.classList.toggle('on', b.dataset.v === st.mode));
    $('#scaleOpts', v).hidden = st.mode !== 'scale';
    $('#sRoot', v).value = st.root; $('#sType', v).value = st.scale;
    const sn = $('#sNotes', v);
    sn.hidden = st.mode !== 'scale';
    sn.innerHTML = `Note: <b>${scalePcs().map(pc => esc(nn(pc + 60))).join(' · ')}</b> — crveno je tonika.`;
    fb.draw();
  };
  $('#fbMode', v).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.mode = b.dataset.v; save(); paint(); });
  $('#sRoot', v).addEventListener('change', e => { st.root = +e.target.value; save(); paint(); });
  $('#sType', v).addEventListener('change', e => { st.scale = e.target.value; save(); paint(); });
  const stopScale = () => { if (clock) clock.stop(); clock = null; clearVis(); playing = null; $('#sPlay', v).innerHTML = ICON.play + '<span>Sviraj ljestvicu</span>'; fb.draw(); };
  $('#sPlay', v).addEventListener('click', () => {
    if (clock) { stopScale(); return; }
    const c = audio(); if (!c) return;
    practiced();
    const tun = TUNING(), rootFret = ((st.root - tun[0] % 12) + 12) % 12, base = tun[0] + rootFret;
    const up = SCALES[st.scale].iv.map(i => base + i).concat([base + 12]);
    const seq = up.concat(up.slice(0, -1).reverse());
    const pos = seq.map(m => {
      let best = null;
      tun.forEach((o, si) => { const f = m - o; if (f < 0 || f > 12) return; const sc = Math.abs(f - (rootFret + 1.5)) + si * 0.01; if (!best || sc < best.sc) best = { si, f, sc }; });
      return best;
    });
    const t0 = c.currentTime + 0.1, step = 0.38; let idx = 0;
    clock = new Clock(() => {
      while (idx < pos.length && t0 + idx * step < c.currentTime + 0.15) {
        const p = pos[idx], at = t0 + idx * step;
        if (p) { pluck(tun[p.si] + p.f, at, 0.5); vis(at, () => { playing = p; fb.draw(); }); }
        idx++;
      }
      if (idx >= pos.length) { clock.stop(); vis(t0 + pos.length * step, stopScale); }
    });
    clock.start();
    $('#sPlay', v).innerHTML = ICON.stop + '<span>Stani</span>';
  });
  paint();
  return () => { stopScale(); timers.forEach(clearTimeout); };
}

/* ---------------- Pogled: metronom ---------------- */
const TEMPO_NAMES = [[60, 'Largo'], [76, 'Adagio'], [108, 'Andante'], [120, 'Moderato'], [168, 'Allegro'], [999, 'Presto']];
function viewMetronome(v) {
  const M = S.metro;
  v.innerHTML = `
    <h1 class="vh">Metronom</h1>
    <section class="metro">
      <div class="beats" id="beats"></div>
      <div class="bpm">
        <button class="round" data-d="-1" aria-label="Sporije">−</button>
        <div><output id="bpmOut"></output><span id="tName"></span></div>
        <button class="round" data-d="1" aria-label="Brže">+</button>
      </div>
      <input type="range" id="bpmRange" min="30" max="220" aria-label="Tempo u BPM">
      <div class="quick">
        <button data-d="-5">−5</button><button id="tap">Tap tempo</button><button data-d="5">+5</button>
      </div>
      <button class="btn primary big" id="mStart">${ICON.play}<span>Start</span></button>
    </section>
    <section class="card">
      <div class="row"><span>Mjera</span><div class="seg" id="mBeats">${[2, 3, 4, 6].map(n => `<button data-v="${n}">${n}/${n === 6 ? 8 : 4}</button>`).join('')}</div></div>
      <div class="row"><span>Klik</span><div class="seg" id="mSub"><button data-v="1">Dobe</button><button data-v="2">Osminke</button></div></div>
      <label class="row"><span>Naglasi prvu dobu</span><input type="checkbox" class="switch" id="mAcc"></label>
      <label class="row"><span>Trener brzine<small>Tempo sam raste dok vježbaš.</small></span><input type="checkbox" class="switch" id="mTr"></label>
      <div class="row tr-opts" id="trOpts">
        <label>Povećaj za<select id="tStep">${[2, 5, 10].map(n => `<option value="${n}">+${n} BPM</option>`).join('')}</select></label>
        <label>Svakih<select id="tBars">${[2, 4, 8].map(n => `<option value="${n}">${n} takta</option>`).join('')}</select></label>
        <label>Do<select id="tMax">${[100, 120, 140, 160, 180].map(n => `<option value="${n}">${n} BPM</option>`).join('')}</select></label>
      </div>
    </section>
    <p class="hint">Pravilo tri puta: kad vježbu odsviraš tri puta zaredom bez greške, digni tempo za 5 BPM. Razmaknica pokreće i zaustavlja metronom.</p>`;
  const out = $('#bpmOut', v), rng = $('#bpmRange', v), beatsEl = $('#beats', v), startBtn = $('#mStart', v);
  let running = false, next = 0, beat = 0, sub = 0, bar = 0, clock = null;
  const setBpm = b => {
    M.bpm = Math.max(30, Math.min(220, Math.round(b))); out.textContent = M.bpm; rng.value = M.bpm;
    $('#tName', v).textContent = TEMPO_NAMES.find(t => M.bpm < t[0])[1]; save();
  };
  const drawBeats = () => { beatsEl.innerHTML = Array.from({ length: M.beats }, (_, i) => `<i class="${i === 0 && M.accent ? 'acc' : ''}"></i>`).join(''); };
  const flash = b => $$('i', beatsEl).forEach((d, i) => d.classList.toggle('on', i === b));
  const paint = () => {
    $$('#mBeats button', v).forEach(b => b.classList.toggle('on', +b.dataset.v === M.beats));
    $$('#mSub button', v).forEach(b => b.classList.toggle('on', +b.dataset.v === M.sub));
    $('#mAcc', v).checked = M.accent; $('#mTr', v).checked = M.trainer; $('#trOpts', v).hidden = !M.trainer;
    $('#tStep', v).value = M.tStep; $('#tBars', v).value = M.tBars; $('#tMax', v).value = M.tMax;
    drawBeats(); setBpm(M.bpm);
  };
  const sched = () => {
    while (next < ctx.currentTime + 0.12) {
      let level;
      if (sub > 0) level = 0;
      else if (M.beats === 6) level = beat === 0 ? (M.accent ? 2 : 1) : beat === 3 ? 1 : 0;
      else level = beat === 0 && M.accent ? 2 : 1;
      click(next, level);
      if (sub === 0) { const b = beat; vis(next, () => flash(b)); }
      next += 60 / M.bpm / M.sub; sub++;
      if (sub >= M.sub) {
        sub = 0; beat++;
        if (beat >= M.beats) {
          beat = 0; bar++;
          if (M.trainer && bar % M.tBars === 0 && M.bpm < M.tMax) { const nb = Math.min(M.tMax, M.bpm + M.tStep); vis(next, () => { setBpm(nb); toast('Tempo: ' + nb + ' BPM'); }); M.bpm = nb; }
        }
      }
    }
  };
  const start = () => {
    const c = audio(); if (!c) return;
    running = true; next = c.currentTime + 0.08; beat = 0; sub = 0; bar = 0;
    clock = new Clock(sched); clock.start(); practiced(); wake(true);
    startBtn.innerHTML = ICON.stop + '<span>Stop</span>'; startBtn.classList.remove('primary'); startBtn.classList.add('on');
  };
  const stop = () => {
    running = false; if (clock) clock.stop(); clock = null; clearVis(); flash(-1); wake(false);
    startBtn.innerHTML = ICON.play + '<span>Start</span>'; startBtn.classList.add('primary'); startBtn.classList.remove('on');
  };
  startBtn.addEventListener('click', () => running ? stop() : start());
  $$('[data-d]', v).forEach(b => b.addEventListener('click', () => setBpm(M.bpm + +b.dataset.d)));
  rng.addEventListener('input', () => setBpm(+rng.value));
  let taps = [];
  $('#tap', v).addEventListener('click', () => {
    const t = performance.now(); if (taps.length && t - taps[taps.length - 1] > 2000) taps = [];
    taps.push(t); if (taps.length > 5) taps.shift();
    if (taps.length >= 2) { const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); setBpm(60000 / iv); }
  });
  $('#mBeats', v).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; M.beats = +b.dataset.v; beat = 0; save(); paint(); });
  $('#mSub', v).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; M.sub = +b.dataset.v; sub = 0; save(); paint(); });
  $('#mAcc', v).addEventListener('change', e => { M.accent = e.target.checked; save(); paint(); });
  $('#mTr', v).addEventListener('change', e => { M.trainer = e.target.checked; save(); paint(); });
  for (const id of ['tStep', 'tBars', 'tMax']) $('#' + id, v).addEventListener('change', e => { M[id] = +e.target.value; save(); });
  const onKey = e => { if (e.code === 'Space' && !/INPUT|SELECT|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); running ? stop() : start(); } };
  document.addEventListener('keydown', onKey);
  paint();
  return () => { stop(); document.removeEventListener('keydown', onKey); };
}

/* ---------------- Pogled: štimer ---------------- */
function yin(b, sr) {
  let rms = 0; for (let i = 0; i < b.length; i++) rms += b[i] * b[i];
  rms = Math.sqrt(rms / b.length); if (rms < 0.006) return -1;
  const ds = 4, n = Math.floor(b.length / ds), x = new Float32Array(n);
  for (let i = 0; i < n; i++) { const j = i * ds; x[i] = (b[j] + b[j + 1] + b[j + 2] + b[j + 3]) * 0.25; }
  const sr2 = sr / ds, tMin = Math.max(2, Math.floor(sr2 / 500)), tMax = Math.min(Math.floor(sr2 / 27), Math.floor(n / 2));
  const W = n - tMax, d = new Float32Array(tMax + 2);
  d[0] = 1; let run = 0;
  for (let t = 1; t <= tMax; t++) {
    let s = 0; for (let j = 0; j < W; j++) { const q = x[j] - x[j + t]; s += q * q; }
    run += s; d[t] = run > 0 ? s * t / run : 1;
  }
  let tau = -1;
  for (let t = tMin; t <= tMax; t++) { if (d[t] < 0.15) { while (t + 1 <= tMax && d[t + 1] < d[t]) t++; tau = t; break; } }
  if (tau < 0) {
    let best = 1, bt = -1; for (let t = tMin; t <= tMax; t++) if (d[t] < best) { best = d[t]; bt = t; }
    if (best < 0.3) tau = bt; else return -1;
  }
  let bt = tau;
  if (tau > 1 && tau < tMax) { const a = d[tau - 1], m = d[tau], c = d[tau + 1], den = a - 2 * m + c; if (den !== 0) bt = tau + 0.5 * (a - c) / den; }
  return sr2 / bt;
}
function viewTuner(v) {
  const tun = TUNING();
  let ticks = '';
  for (let c = -50; c <= 50; c += 10) {
    const a = (c * 1.8 - 90) * Math.PI / 180, r1 = 118, r2 = c % 50 === 0 ? 100 : 108;
    ticks += `<line class="tick" x1="${150 + r1 * Math.cos(a)}" y1="${160 + r1 * Math.sin(a)}" x2="${150 + r2 * Math.cos(a)}" y2="${160 + r2 * Math.sin(a)}"/>`;
  }
  const arc = (c1, c2, r) => { const a1 = (c1 * 1.8 - 90) * Math.PI / 180, a2 = (c2 * 1.8 - 90) * Math.PI / 180; return `M${150 + r * Math.cos(a1)} ${160 + r * Math.sin(a1)} A${r} ${r} 0 0 1 ${150 + r * Math.cos(a2)} ${160 + r * Math.sin(a2)}`; };
  v.innerHTML = `
    <h1 class="vh">Štimer</h1>
    <section class="tuner">
      <svg class="gauge" viewBox="0 0 300 175" aria-hidden="true">
        <path class="arc" d="${arc(-50, 50, 130)}"/><path class="zone" d="${arc(-5, 5, 130)}"/>
        ${ticks}
        <text class="tl" x="34" y="172">−50</text><text class="tl" x="266" y="172">+50</text>
        <g id="needle"><line x1="150" y1="160" x2="150" y2="40"/><circle cx="150" cy="160" r="8"/></g>
      </svg>
      <div class="tnote" id="tNote">–</div>
      <div class="thz" id="tHz">Odsviraj jednu praznu žicu</div>
      <p class="tstate" id="tState" aria-live="polite"></p>
      <button class="btn primary big" id="tStart">Uključi mikrofon</button>
      <p class="tmsg" id="tMsg" hidden></p>
    </section>
    <section class="card">
      <h2>Referentni tonovi</h2>
      <p class="hint">Dodirni žicu i poslušaj kako treba zvučati. Okreći ključ dok tvoja žica ne zvuči jednako.</p>
      <div class="strings" id="tStrings">${tun.map((m, si) => `<button data-si="${si}"><b>${esc(nn(m))}</b><small>${hz(freq(m))} Hz</small></button>`).join('')}</div>
    </section>
    <aside class="tips"><h2>Kako štimati</h2><ul>
      <li>Zatezanjem žice ton raste, otpuštanjem pada.</li>
      <li>Ako je ton previsok, prvo ga spusti ispod, pa polako dođi gore do točne visine – tako žica bolje drži štim.</li>
      <li>Drži mobitel blizu basa i sviraj jednu po jednu žicu, ostale priguši rukom.</li>
    </ul></aside>`;
  $('#tStrings', v).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pluck(tun[+b.dataset.si], null, 2.6); });
  let stream = null, an = null, timer = null, hist = [], silent = 0;
  const needle = $('#needle', v), noteEl = $('#tNote', v), hzEl = $('#tHz', v), stEl = $('#tState', v), msg = $('#tMsg', v), btn = $('#tStart', v);
  const showIdle = () => { needle.style.transform = 'rotate(0deg)'; noteEl.textContent = '–'; hzEl.textContent = 'Odsviraj jednu praznu žicu'; stEl.textContent = ''; stEl.className = 'tstate'; $$('#tStrings button', v).forEach(b => b.classList.remove('on')); };
  const show = f => {
    const m = 69 + 12 * Math.log2(f / 440), mr = Math.round(m), cents = (m - mr) * 100;
    needle.style.transform = `rotate(${Math.max(-50, Math.min(50, cents)) * 1.8}deg)`;
    noteEl.innerHTML = `${esc(nn(mr))}<sub>${octOf(mr)}</sub>`;
    hzEl.textContent = `${hz(f)} Hz · ${cents >= 0 ? '+' : '−'}${Math.abs(Math.round(cents))} centi`;
    if (Math.abs(cents) <= 5) { stEl.textContent = 'Točno! ✓'; stEl.className = 'tstate ok'; }
    else if (cents < 0) { stEl.textContent = 'Prenisko – lagano zategni'; stEl.className = 'tstate low'; }
    else { stEl.textContent = 'Previsoko – lagano otpusti'; stEl.className = 'tstate high'; }
    $$('#tStrings button', v).forEach(b => b.classList.toggle('on', tun[+b.dataset.si] === mr));
  };
  const buf = new Float32Array(8192);
  const loop = () => {
    an.getFloatTimeDomainData(buf);
    const f = yin(buf, ctx.sampleRate);
    if (f > 0) { silent = 0; hist.push(f); if (hist.length > 5) hist.shift(); show(hist.slice().sort((a, b) => a - b)[hist.length >> 1]); }
    else if (++silent > 14) { hist = []; showIdle(); }
  };
  const stopMic = () => {
    if (timer) clearInterval(timer); timer = null;
    if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; wake(false);
    btn.textContent = 'Uključi mikrofon'; btn.classList.add('primary'); showIdle();
  };
  btn.addEventListener('click', async () => {
    if (stream) { stopMic(); return; }
    const c = audio(); if (!c) return;
    msg.hidden = true;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('x'), { name: 'NotSupported' });
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const src = c.createMediaStreamSource(stream);
      an = c.createAnalyser(); an.fftSize = 8192; src.connect(an);
      timer = setInterval(loop, 70); wake(true);
      btn.textContent = 'Isključi mikrofon'; btn.classList.remove('primary');
    } catch (e) {
      stream = null; msg.hidden = false;
      msg.innerHTML = e && e.name === 'NotAllowedError'
        ? '<b>Pristup mikrofonu je odbijen.</b> Dopusti mikrofon u postavkama preglednika za ovu stranicu pa pokušaj ponovno. U međuvremenu štimaj po referentnim tonovima ispod.'
        : '<b>Mikrofon ovdje nije dostupan.</b> Unutar pregleda u Claudeu mikrofon je blokiran – otvori aplikaciju s vlastite HTTPS adrese ili je instaliraj. Do tada štimaj po referentnim tonovima ispod.';
    }
  });
  return stopMic;
}

/* ---------------- Pogled: vježbe ---------------- */
function viewPractice(v) {
  const TABS = [['note', 'Note'], ['find', 'Pronađi'], ['ear', 'Sluh'], ['stats', 'Napredak']];
  v.innerHTML = `<h1 class="vh">Vježbe</h1>
    <div class="seg wide" id="pTabs" role="tablist">${TABS.map(([k, n]) => `<button data-v="${k}" role="tab">${n}</button>`).join('')}</div>
    <div id="pBody"></div>`;
  let sub = null;
  const show = k => {
    if (sub) { try { sub(); } catch (e) { console.error(e); } }
    S.pTab = k; save();
    $$('#pTabs button', v).forEach(b => { const on = b.dataset.v === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    const b = $('#pBody', v); b.innerHTML = '';
    sub = ({ note: quizNote, find: quizFind, ear: quizEar, stats: statsView })[k](b) || null;
  };
  $('#pTabs', v).addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.v); });
  show(TABS.some(t => t[0] === S.pTab) ? S.pTab : 'note');
  return () => { if (sub) sub(); };
}
const rnd = n => Math.floor(Math.random() * n);
function scoreLine(st) { return `${st.score}/${st.total} · niz ${st.run}`; }
function record(bucket, ok, st) {
  st.total++; S[bucket].total++;
  if (ok) { st.score++; st.run++; S[bucket].right++; S[bucket].best = Math.max(S[bucket].best, st.run); }
  else { st.run = 0; if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { /* */ } }
  practiced(); save();
}

function quizNote(b) {
  const st = { score: 0, total: 0, run: 0 };
  let q = null, reveal = null, lock = false, sharps = false, timer = null;
  b.innerHTML = `
    <div class="qhead"><p class="qprompt" id="qP">Koja je ovo nota?</p><span class="qscore" id="qS">${scoreLine(st)}</span></div>
    <div class="fb" id="qFb"></div>
    <div class="answers" id="qA"></div>
    <label class="chk"><input type="checkbox" id="qSh"> Uključi povisilice (#)</label>`;
  const fb = makeFretboard($('#qFb', b), { orient: 'h', marks: () => q ? [{ si: q.si, f: q.f, cls: reveal ? reveal.cls : 'target', label: reveal ? reveal.label : '?' }] : [] });
  const pcs = () => sharps ? NAMES.map((_, i) => i) : NATURAL;
  const drawAnswers = () => { $('#qA', b).innerHTML = pcs().map(pc => `<button data-pc="${pc}">${esc(nn(pc + 60))}</button>`).join(''); };
  const newQ = () => {
    const tun = TUNING(); let n;
    do { n = { si: rnd(tun.length), f: rnd(13) }; }
    while ((!sharps && !NATURAL.includes((tun[n.si] + n.f) % 12)) || (q && n.si === q.si && n.f === q.f));
    q = n; reveal = null; lock = false;
    $('#qP', b).textContent = 'Koja je ovo nota?'; $$('#qA button', b).forEach(x => x.className = '');
    fb.draw();
  };
  $('#qA', b).addEventListener('click', e => {
    const btn = e.target.closest('button'); if (!btn || lock || !q) return;
    lock = true;
    const m = TUNING()[q.si] + q.f, ok = m % 12 === +btn.dataset.pc;
    record('quiz', ok, st);
    reveal = { cls: ok ? 'ok' : 'bad', label: nn(m) };
    btn.classList.add(ok ? 'ok' : 'bad');
    if (!ok) { const r = $(`#qA button[data-pc="${m % 12}"]`, b); if (r) r.classList.add('ok'); }
    $('#qP', b).innerHTML = ok ? `Točno! To je <b>${esc(nn(m))}</b>.` : `Ne baš – to je <b>${esc(nn(m))}</b> (žica ${esc(strName(q.si))}, ${q.f === 0 ? 'prazna' : q.f + '. prag'}).`;
    $('#qS', b).textContent = scoreLine(st);
    pluck(m, null, 1); fb.draw();
    timer = setTimeout(newQ, ok ? 900 : 1900);
  });
  $('#qSh', b).addEventListener('change', e => { sharps = e.target.checked; drawAnswers(); clearTimeout(timer); newQ(); });
  drawAnswers(); newQ();
  return () => clearTimeout(timer);
}

function quizFind(b) {
  const st = { score: 0, total: 0, run: 0 };
  let q = null, marks = [], lock = false, timer = null;
  b.innerHTML = `
    <div class="qhead"><p class="qprompt" id="fP"></p><span class="qscore" id="fS">${scoreLine(st)}</span></div>
    <p class="feedback" id="fF" aria-live="polite"></p>
    <div class="fb" id="fFb"></div>`;
  const fb = makeFretboard($('#fFb', b), {
    rowH: 36, marks: () => marks,
    onTap: (si, f) => {
      if (lock || !q) return;
      const tun = TUNING(), m = tun[si] + f, fe = $('#fF', b);
      if (si !== q.si) { fe.className = 'feedback'; fe.textContent = `To je žica ${nn(tun[si])} – traži na žici ${nn(tun[q.si])}.`; return; }
      const ok = m % 12 === q.pc; lock = true;
      record('find', ok, st);
      pluck(m, null, 1);
      marks = [{ si, f, cls: ok ? 'ok' : 'bad', label: nn(m) }];
      if (!ok) for (let k = 0; k <= 12; k++) if ((tun[si] + k) % 12 === q.pc) marks.push({ si, f: k, cls: 'ok', label: nn(tun[si] + k) });
      fe.className = 'feedback ' + (ok ? 'ok' : 'bad');
      fe.textContent = ok ? `Točno! ${f === 0 ? 'Prazna žica' : f + '. prag'}.` : `To je ${nn(m)}. ${nn(q.pc + 60)} je označen zeleno.`;
      $('#fS', b).textContent = scoreLine(st);
      fb.draw();
      timer = setTimeout(newQ, ok ? 900 : 2200);
    }
  });
  const newQ = () => {
    const tun = TUNING(); let n;
    do { n = { si: rnd(tun.length), pc: NATURAL[rnd(7)] }; } while (q && n.si === q.si && n.pc === q.pc);
    q = n; marks = []; lock = false;
    $('#fP', b).innerHTML = `Pronađi <b>${esc(nn(q.pc + 60))}</b> na žici <b>${esc(strName(q.si))}</b>`;
    $('#fF', b).textContent = 'Dodirni prag na vratu.'; $('#fF', b).className = 'feedback';
    fb.draw();
  };
  newQ();
  return () => clearTimeout(timer);
}

const INTERVALS = [
  { n: 'Mala terca', s: 3, h: 'tužno, mekano' },
  { n: 'Velika terca', s: 4, h: 'vedro, sretno' },
  { n: 'Čista kvarta', s: 5, h: 'otvoreno, kao poziv' },
  { n: 'Čista kvinta', s: 7, h: 'snažno, prazno – korijen i kvinta' },
  { n: 'Oktava', s: 12, h: 'ista nota, više' }
];
function quizEar(b) {
  const st = { score: 0, total: 0, run: 0 };
  let q = null, lock = false, timer = null;
  b.innerHTML = `
    <div class="card">
      <p class="qprompt">Poslušaj dva tona. Koji je to interval?</p>
      <p class="hint">Prvi ton je uvijek niži. Interval je razmak između dva tona – basisti ga stalno koriste.</p>
      <button class="btn primary big wide" id="eP">${ICON.replay}<span>Ponovi</span></button>
      <p class="feedback" id="eF" aria-live="polite"></p>
      <div class="answers ivs" id="eA">${INTERVALS.map((iv, i) => `<button class="wide" data-i="${i}">${esc(iv.n)}</button>`).join('')}</div>
      <span class="qscore" id="eS">${scoreLine(st)}</span>
    </div>
    <aside class="tips"><h2>Kako zvuče</h2><ul>${INTERVALS.map(iv => `<li><b>${esc(iv.n)}</b> – ${esc(iv.h)}</li>`).join('')}</ul></aside>`;
  const play = () => { const c = audio(); if (!c || !q) return; const t = c.currentTime + 0.05; pluck(q.root, t, 0.75); pluck(q.root + q.iv.s, t + 0.8, 1.1); };
  const newQ = autoplay => {
    let iv; do { iv = INTERVALS[rnd(INTERVALS.length)]; } while (q && iv === q.iv && Math.random() < 0.6);
    q = { root: 33 + rnd(12), iv }; lock = false;
    $$('#eA button', b).forEach(x => x.className = 'wide');
    $('#eF', b).textContent = ''; $('#eF', b).className = 'feedback';
    if (autoplay) play();
  };
  $('#eP', b).addEventListener('click', () => { if (!q) newQ(false); play(); });
  $('#eA', b).addEventListener('click', e => {
    const btn = e.target.closest('button'); if (!btn || lock || !q) return;
    lock = true;
    const iv = INTERVALS[+btn.dataset.i], ok = iv === q.iv;
    record('ear', ok, st);
    btn.classList.add(ok ? 'ok' : 'bad');
    if (!ok) $(`#eA button[data-i="${INTERVALS.indexOf(q.iv)}"]`, b).classList.add('ok');
    const fe = $('#eF', b); fe.className = 'feedback ' + (ok ? 'ok' : 'bad');
    fe.textContent = ok ? 'Točno! Sljedeći…' : `To je bila ${q.iv.n.toLowerCase()}. Poslušaj još jednom.`;
    $('#eS', b).textContent = scoreLine(st);
    if (!ok) play();
    timer = setTimeout(() => newQ(true), ok ? 1100 : 3400);
  });
  newQ(false);
  $('#eF', b).textContent = 'Dodirni Ponovi za prvi primjer.';
  return () => clearTimeout(timer);
}

function statsView(b) {
  const today = new Date(); const cells = [];
  const start = new Date(today); start.setDate(today.getDate() - 27);
  for (let i = 0; i < 28; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const k = dayKey(d);
    cells.push(`<i class="${S.days[k] ? 'on' : ''} ${k === dayKey(today) ? 'today' : ''}" title="${d.getDate()}.${d.getMonth() + 1}.">${d.getDate()}</i>`);
  }
  const pct = o => o.total ? Math.round(o.right / o.total * 100) + '%' : '–';
  const doneN = LESSONS.filter(l => S.done[l.id]).length;
  b.innerHTML = `
    <section class="card">
      <div class="unit-head"><h2>Niz vježbanja</h2><small>zadnja 4 tjedna</small></div>
      <div class="bignum">${streak()} <small>${streak() === 1 ? 'dan' : 'dana'} zaredom</small></div>
      <div class="days">${cells.join('')}</div>
      <p class="hint">Dan se računa kad pokreneš vježbu, metronom ili kviz. Bolje 10 minuta svaki dan nego sat vremena jednom tjedno.</p>
    </section>
    <section class="card">
      <div class="unit-head"><h2>Lekcije</h2><small>${doneN}/${LESSONS.length}</small></div>
      <div class="bar"><i style="width:${doneN / LESSONS.length * 100}%"></i></div>
      <ul class="ulist">${UNITS.map((u, ui) => { const ls = LESSONS.filter(l => l.u === ui); return `<li><span>${esc(u)}</span><span>${ls.filter(l => S.done[l.id]).length}/${ls.length}</span></li>`; }).join('')}</ul>
    </section>
    <section class="card">
      <div class="unit-head"><h2>Snimke</h2><small>najbolji rezultat ritma</small></div>
      ${(() => { const rows = Object.values(S.rec.best).filter(r => r && LESSONS.find(l => l.id === r.lesson)).sort((p, q) => q.at - p.at);
        return rows.length ? `<ul class="ulist">${rows.map(r => { const l = LESSONS.find(x => x.id === r.lesson), ex = l.ex[r.ex]; return `<li><span>${esc(ex ? ex.t : l.title)} <small>· lekcija ${l.id}</small></span><span>${r.score}% · ${r.tries}×</span></li>`; }).join('')}</ul>`
          : '<p class="hint">Još nema snimki. U bilo kojoj vježbi dodirni <b>Snimaj me</b> i aplikacija će ti ocijeniti ritam i note.</p>'; })()}
    </section>
    <section class="card">
      <h2>Kvizovi</h2>
      <ul class="ulist">
        <li><span>Koja nota? – točnost</span><span>${pct(S.quiz)} · najbolji niz ${S.quiz.best}</span></li>
        <li><span>Pronađi – točnost</span><span>${pct(S.find)} · najbolji niz ${S.find.best}</span></li>
        <li><span>Sluh – točnost</span><span>${pct(S.ear)} · najbolji niz ${S.ear.best}</span></li>
      </ul>
    </section>`;
}

/* ---------------- Postavke ---------------- */
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
function openSettings() {
  const sh = $('#sheet');
  sh.innerHTML = `<div class="sheet-back"></div>
    <div class="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="stT">
      <h2 id="stT">Postavke</h2>
      <div class="row"><span>Broj žica<small>4 (E A D G) ili 5 (B E A D G)</small></span><div class="seg" id="stStr"><button data-v="4">4</button><button data-v="5">5</button></div></div>
      <div class="row"><span>Naziv note B / H<small>U hrvatskoj tradiciji nota B zove se H.</small></span><div class="seg" id="stH"><button data-v="0">B</button><button data-v="1">H</button></div></div>
      <label class="row"><span>Zvuk za mali zvučnik<small>Tonovi oktavu više – bolje se čuju na mobitelu.</small></span><input type="checkbox" class="switch" id="stSmall"></label>
      ${installEvt ? '<div class="row"><span>Instaliraj aplikaciju<small>Radi i bez interneta.</small></span><button class="btn primary" id="stInst">Instaliraj</button></div>' : ''}
      <p class="hint">Na iPhoneu aplikaciju instaliraš preko <b>Dijeli → Dodaj na početni zaslon</b>. Ako ne čuješ zvuk, provjeri prekidač za tihi način rada.</p>
      <div class="row"><span>Kalibracija snimanja<small>${S.rec.cal.hp != null || S.rec.cal.sp != null ? 'Spremljena – obriši ako promijeniš slušalice ili mobitel.' : 'Još nije napravljena.'}</small></span><button class="btn" id="stCal">Obriši</button></div>
      <div class="row"><span>Napredak<small>Briše lekcije, niz i rezultate.</small></span><button class="btn" id="stReset">Obriši</button></div>
      <button class="btn primary wide" id="stClose" style="margin-top:12px">Gotovo</button>
    </div>`;
  sh.hidden = false;
  const paint = () => {
    $$('#stStr button', sh).forEach(x => x.classList.toggle('on', +x.dataset.v === S.settings.strings));
    $$('#stH button', sh).forEach(x => x.classList.toggle('on', +x.dataset.v === (S.settings.hName ? 1 : 0)));
    $('#stSmall', sh).checked = S.settings.small;
  };
  let changed = false;
  $('#stStr', sh).addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; S.settings.strings = +x.dataset.v; changed = true; save(); paint(); });
  $('#stH', sh).addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; S.settings.hName = x.dataset.v === '1'; changed = true; save(); paint(); });
  $('#stSmall', sh).addEventListener('change', e => { S.settings.small = e.target.checked; save(); pluck(33, null, 1); });
  const inst = $('#stInst', sh);
  if (inst) inst.addEventListener('click', async () => { installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { /* */ } installEvt = null; inst.closest('.row').remove(); });
  $('#stCal', sh).addEventListener('click', e => { S.rec.cal = { hp: null, sp: null }; save(); changed = true; e.target.textContent = 'Obrisano'; e.target.disabled = true; });
  let armed = false;
  $('#stReset', sh).addEventListener('click', e => {
    if (!armed) { armed = true; e.target.textContent = 'Sigurno? Dodirni opet'; e.target.classList.add('primary'); return; }
    const keep = S.settings, keepCal = S.rec.cal; S = JSON.parse(JSON.stringify(DEFAULTS)); S.settings = keep; S.rec.cal = keepCal; save(); changed = true;
    e.target.textContent = 'Obrisano'; e.target.disabled = true; e.target.classList.remove('primary');
  });
  const close = () => { sh.hidden = true; sh.innerHTML = ''; document.removeEventListener('keydown', onEsc); $('#btnSettings').focus(); if (changed) route(); };
  const onEsc = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onEsc);
  $('.sheet-back', sh).addEventListener('click', close);
  $('#stClose', sh).addEventListener('click', close);
  paint(); $('#stClose', sh).focus();
}

/* ---------------- Snimanje i ocjena sviranja ----------------
   Mikrofon → AudioWorklet (točno vrijeme svakog uzorka) → detekcija početka nota
   → usporedba s očekivanim trenucima (uz kalibraciju kašnjenja) → provjera visine tona. */
const mic = {
  stream: null, src: null, node: null, sink: null, onChunk: null, wl: false,
  async open() {
    if (this.stream && this.stream.active && this.node) return;
    const c = audio(); if (!c) throw new Error('noaudio');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('x'), { name: 'NotSupported' });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    this.src = c.createMediaStreamSource(this.stream);
    this.sink = c.createGain(); this.sink.gain.value = 0; this.sink.connect(c.destination);
    if (c.audioWorklet && window.AudioWorkletNode) {
      try {
        if (!this.wl) {
          const code = `class R extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0;this.t=0}
process(i){const ch=i[0]&&i[0][0];if(ch){if(this.n===0)this.t=currentTime;let k=0;while(k<ch.length){const m=Math.min(ch.length-k,2048-this.n);
this.b.set(ch.subarray(k,k+m),this.n);this.n+=m;k+=m;if(this.n===2048){this.port.postMessage({t:this.t,d:this.b.slice(0)});this.n=0;this.t=currentTime+k/sampleRate;}}}return true}}
registerProcessor('rec-tap',R);`;
          const url = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }));
          await c.audioWorklet.addModule(url); this.wl = true;
        }
        this.node = new AudioWorkletNode(c, 'rec-tap', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1 });
        this.node.port.onmessage = e => { if (this.onChunk) this.onChunk(e.data.t, e.data.d); };
      } catch (e) { this.node = null; }
    }
    if (!this.node) {
      const sp = c.createScriptProcessor(2048, 1, 1);
      sp.onaudioprocess = e => { if (this.onChunk) this.onChunk(e.playbackTime - 4096 / c.sampleRate, e.inputBuffer.getChannelData(0).slice(0)); };
      this.node = sp;
    }
    this.src.connect(this.node); this.node.connect(this.sink);
  },
  inLatency() { try { const s = this.stream.getAudioTracks()[0].getSettings(); return typeof s.latency === 'number' ? s.latency : 0.012; } catch (e) { return 0.012; } },
  close() {
    try { if (this.src) this.src.disconnect(); if (this.node) this.node.disconnect(); if (this.sink) this.sink.disconnect(); } catch (e) { /* */ }
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    this.stream = this.src = this.node = this.sink = null; this.onChunk = null;
  }
};
function micErr(err) {
  return err && err.name === 'NotAllowedError'
    ? '<b>Pristup mikrofonu je odbijen.</b> Dopusti mikrofon u postavkama preglednika za ovu stranicu.'
    : '<b>Mikrofon ovdje nije dostupan.</b> Snimanje radi na tvojoj stranici (npr. 2lmf.github.io/sharkbass) – unutar pregleda u Claudeu mikrofon je blokiran.';
}
function makeTake() {
  const chunks = [];
  return {
    push(t, d) { chunks.push({ t, d }); },
    build(sr) {
      if (!chunks.length) return null;
      const t0 = chunks[0].t, last = chunks[chunks.length - 1];
      const len = Math.round((last.t - t0) * sr) + last.d.length, x = new Float32Array(len);
      for (const c of chunks) { const i = Math.round((c.t - t0) * sr); if (i >= 0 && i + c.d.length <= len) x.set(c.d, i); }
      return { x, t0 };
    }
  };
}
// Snimanje uz odbrojavanje: zvučni klikovi (slušalice) ili samo vizualni puls (bez slušalica)
function capture(o) {
  const c = audio(), take = makeTake(), spb = 60 / o.bpm;
  const out = c.createGain(); out.connect(master);
  mic.onChunk = (t, d) => take.push(t, d);
  const T0 = c.currentTime + 0.4, start = T0 + 4 * spb;
  for (let k = 0; k < 4; k++) { if (o.clicks) click(T0 + k * spb, k === 0 ? 2 : 1, out); const n = 4 - k; vis(T0 + k * spb, () => o.onBeat(k, true, n)); }
  for (let b = 0; b < o.totalBeats; b++) { const t = start + b * spb; if (o.clicks) click(t, b % 4 === 0 ? 2 : 1, out); vis(t, () => o.onBeat(b, false)); }
  o.notes.forEach((nb, i) => vis(start + nb * spb, () => o.onNote(i)));
  const end = start + o.totalBeats * spb + 0.8;
  let cancelled = false, iv = null;
  const promise = new Promise(res => {
    iv = setInterval(() => {
      if (cancelled || c.currentTime > end) { clearInterval(iv); mic.onChunk = null; try { out.disconnect(); } catch (e) { /* */ } res({ take, start, spb, cancelled }); }
    }, 40);
  });
  return { promise, cancel() { cancelled = true; clearVis(); } };
}
// Detekcija početka nota: skok energije u niskom pojasu (<900 Hz, prozor 40 ms – dulji od perioda
// najdubljih nota) ili u visokom pojasu (druga derivacija – udarac prsta, prozor 10 ms). Okviri su indeksirani krajem prozora.
function detectOnsets(x, sr, noiseEnd) {
  const n = x.length, hop = Math.max(64, Math.round(sr * 0.005));
  const wH = Math.round(sr * 0.01);
  const a = Math.exp(-2 * Math.PI * 900 / sr);
  // niski pojas: kvadrat signala zaglađen dvjema kutijama od 20 ms (trokutasti prozor od 40 ms)
  // – tako energija ne "valja" ni na najdubljim notama
  const PH = new Float64Array(n + 1), B1 = new Float64Array(n + 1);
  const w1 = Math.round(sr * 0.02);
  let y1 = 0, y2 = 0; const P1 = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    y1 += (1 - a) * (x[i] - y1); y2 += (1 - a) * (y1 - y2);
    const h = i > 1 ? x[i] - 2 * x[i - 1] + x[i - 2] : 0; // druga derivacija: ističe udarac prsta, guši niske tonove
    P1[i + 1] = P1[i] + y2 * y2; PH[i + 1] = PH[i] + h * h;
  }
  for (let i = 1; i <= n; i++) B1[i] = B1[i - 1] + (i >= w1 ? (P1[i] - P1[i - w1]) / w1 : 0);
  const f0 = Math.ceil((2 * w1) / hop), nF = Math.floor(n / hop);
  if (nF - f0 < 10) return [];
  const EL = new Float32Array(nF), EH = new Float32Array(nF), tot = new Float32Array(nF);
  for (let f = f0; f < nF; f++) {
    const e = f * hop;
    EL[f] = Math.sqrt(Math.max(0, B1[e] - B1[e - w1]) / w1);
    EH[f] = Math.sqrt(Math.max(0, PH[e] - PH[e - wH]) / wH);
    tot[f] = EL[f] + EH[f];
  }
  const sorted = a2 => Array.from(a2).sort((p, q) => p - q);
  const nfEnd = Math.min(nF, Math.max(0, Math.floor(noiseEnd * sr / hop)));
  let floor = nfEnd - f0 > 20 ? sorted(tot.subarray(f0, nfEnd))[Math.floor((nfEnd - f0) * 0.9)] : sorted(tot.subarray(f0))[Math.floor((nF - f0) * 0.1)];
  floor = Math.max(floor || 0, 2e-4);
  let peakAll = 0, peakH = 0; for (let f = f0; f < nF; f++) { if (tot[f] > peakAll) peakAll = tot[f]; if (EH[f] > peakH) peakH = EH[f]; }
  const gate = Math.max(floor * 2.5, peakAll * 0.04), gateH = Math.max(floor * 2, peakH * 0.1);
  const lg = v => Math.log(v + floor * 0.5);
  const flux = new Float32Array(nF), fh = new Float32Array(nF);
  for (let f = f0 + 4; f < nF; f++) {
    const dl = lg(EL[f]) - lg(EL[f - 4]);
    fh[f] = EH[f] > gateH ? lg(EH[f]) - lg(EH[f - 2]) : 0;
    flux[f] = Math.max(0, dl, 0.8 * fh[f]);
  }
  const out = [], minGap = Math.round(0.08 * sr / hop), Lw = Math.round(0.25 * sr / hop);
  for (let f = f0 + 6; f < nF - 3; f++) {
    const v = flux[f];
    if (v < 0.5 || v < flux[f - 1] || v < flux[f + 1] || v < flux[f - 2] || v < flux[f + 2]) continue;
    const loc = sorted(flux.subarray(Math.max(0, f - Lw), Math.min(nF, f + Lw)));
    if (v < loc[loc.length >> 1] + 0.45) continue;
    let mx = 0; for (let k = f; k < Math.min(nF, f + 8); k++) if (tot[k] > mx) mx = tot[k];
    if (mx < gate) continue;
    let before = 1e9; for (let k = Math.max(f0, f - 6); k <= f - 1; k++) if (tot[k] < before) before = tot[k];
    if (mx < before * 1.3 && fh[f] < 1) continue;
    // vrijeme: oštar udarac prsta (visoki pojas) ako postoji, inače početak porasta energije
    let t, bh = -1, bv = 0.6;
    for (let k = Math.max(f0 + 4, f - 10); k <= Math.min(nF - 1, f + 2); k++) if (fh[k] > bv) { bv = fh[k]; bh = k; }
    if (bh >= 0) { let g = bh; while (g > bh - 3 && fh[g - 1] > 0.3) g--; t = (g * hop) / sr - 0.005; }
    else {
      let g = f; const lt = k => Math.log(tot[k] + floor * 0.5);
      while (g > f - 14 && g > f0 + 1 && lt(g) - lt(g - 1) > 0.03) g--;
      t = (g * hop) / sr;
    }
    const prev = out[out.length - 1];
    if (prev && f - prev.f < minGap) { if (v > prev.v) out[out.length - 1] = { f, t, v }; continue; }
    out.push({ f, t, v });
  }
  return out;
}
// Usporedba snimljenih nota s očekivanima
function scoreTake(onsets, exp, x, sr) {
  const used = new Set(), res = [];
  exp.forEach((e, j) => {
    const gp = j > 0 ? e.t - exp[j - 1].t : 1, gn = j < exp.length - 1 ? exp[j + 1].t - e.t : 1;
    const w = Math.min(0.18, Math.max(0.06, 0.5 * Math.min(gp, gn)));
    let best = -1, bd = 1e9;
    onsets.forEach((o, k) => { if (used.has(k)) return; const d = Math.abs(o.t - e.t); if (d <= w && d < bd) { bd = d; best = k; } });
    if (best < 0) { res.push({ i: e.i, bar: e.bar, cls: 'miss' }); return; }
    used.add(best);
    const o = onsets[best], dev = (o.t - e.t) * 1000;
    let cls = Math.abs(dev) <= 50 ? 'ok' : 'close', pitch = null;
    // visina tona: dva neovisna mjerenja; "kriva nota" samo ako se oba slažu
    const until = Math.min(gn, 0.45) - 0.03, votes = [];
    for (const [a0, a1] of [[0.035, 0.15], [0.1, 0.26]]) {
      const e1 = Math.min(a1, until); if (e1 - a0 < 0.06) continue;
      const s0 = Math.floor((o.t + a0) * sr), s1 = Math.floor((o.t + e1) * sr);
      if (s0 < 0 || s1 > x.length) continue;
      const seg = x.slice(s0, s1); let pk = 0;
      for (let i = 0; i < seg.length; i++) { const v = Math.abs(seg[i]); if (v > pk) pk = v; }
      if (!pk) continue;
      for (let i = 0; i < seg.length; i++) seg[i] *= 0.5 / pk;
      const f = yin(seg, sr);
      if (f > 0) { const md = 69 + 12 * Math.log2(f / 440), diff = ((md - e.midi) % 12 + 18) % 12 - 6; votes.push(Math.abs(diff) <= 0.7); }
    }
    if (votes.length) pitch = votes.length === 2 ? (votes[0] || votes[1]) : (votes[0] ? true : null);
    if (pitch === false) cls = 'wrong';
    res.push({ i: e.i, bar: e.bar, cls, dev, pitch });
  });
  const first = exp.length ? exp[0].t : 0, lastT = exp.length ? exp[exp.length - 1].t : 0;
  const extras = onsets.filter((o, k) => !used.has(k) && o.t > first - 0.2 && o.t < lastT + 0.4).length;
  const cnt = c => res.filter(r => r.cls === c).length;
  const ok = cnt('ok'), close = cnt('close'), miss = cnt('miss'), wrong = cnt('wrong'), N = res.length || 1;
  const devs = res.filter(r => r.dev != null && r.cls !== 'wrong').map(r => r.dev);
  const mean = devs.length ? devs.reduce((p, q) => p + q, 0) / devs.length : 0;
  const sd = devs.length > 1 ? Math.sqrt(devs.reduce((p, q) => p + (q - mean) ** 2, 0) / (devs.length - 1)) : 0;
  return { res, ok, close, miss, wrong, extras, N, mean, sd, score: Math.round(100 * (ok + 0.5 * close) / N) };
}
function defaultOffset(mode) {
  const c = ctx || {};
  return mode === 'sp' ? mic.inLatency() + 0.05 : (c.outputLatency || 0) + (c.baseLatency || 0) + mic.inLatency() + 0.01;
}
let activeRec = null;
function stopRec() { if (activeRec) activeRec.cancel(); }
function flash(el, acc) {
  el.classList.remove('flash', 'flash-acc'); void el.offsetWidth;
  el.classList.add(acc ? 'flash-acc' : 'flash');
  setTimeout(() => el.classList.remove('flash', 'flash-acc'), 120);
}
function tipText(sc, calibrated) {
  const t = [];
  if (sc.miss > sc.N * 0.3) t.push('Dosta nota nisam čuo – sviraj malo jače ili približi mobitel basu.');
  if (sc.mean < -20) t.push(`U prosjeku žuriš ${Math.round(-sc.mean)} ms – opusti se i pričekaj klik.`);
  else if (sc.mean > 20) t.push(`U prosjeku kasniš ${Math.round(sc.mean)} ms – sviraj odlučnije, točno na klik.`);
  else if (sc.ok + sc.close > 0) t.push('Tempo ti je stabilan – nema žurenja ni kasnjenja.');
  if (sc.sd > 45) t.push('Note su ti još neujednačene; probaj vježbu sporije.');
  if (sc.wrong) t.push(`${sc.wrong} ${sc.wrong === 1 ? 'nota zvuči' : 'note zvuče'} kao krivi ton – provjeri prag i štim.`);
  if (sc.extras > 2) t.push('Čujem i nekoliko viška nota – priguši žice koje ne sviraš.');
  if (!calibrated) t.push('Bez kalibracije ocjena ritma je okvirna.');
  return t.join(' ');
}
function problemBars(sc) {
  const m = new Map();
  sc.res.forEach(r => { if (r.cls !== 'ok') m.set(r.bar + 1, (m.get(r.bar + 1) || 0) + 1); });
  return [...m.entries()].sort((p, q) => q[1] - p[1]).slice(0, 4).map(([b, n]) => `takt ${b} (${n} ${n === 1 ? 'nota' : 'note'})`);
}

// Snimanje unutar jedne vježbe
function mountRec(el, L, k, e, events, tab) {
  const box = $('.rec', el), btn = $('.rec-btn', box), msg = $('.rec-msg', box), resEl = $('.rec-res', box), big = $('.bigcount', el), seg = $('.rec-mode', box);
  const key = L.id + '-' + k;
  let last = null, playH = null, mine = false;
  const beatsOf = []; let tb = 0; events.forEach(ev => { beatsOf.push(tb); tb += ev.d; });
  const info = () => {
    const cal = S.rec.cal[S.rec.mode], best = S.rec.best[key];
    msg.innerHTML = (S.rec.mode === 'sp' ? 'Bez slušalica: metronom samo treperi, a aplikacija ništa ne svira dok snimaš.' : 'Sa slušalicama: čuješ metronom, a mikrofon čuje samo tvoj bas.')
      + (cal == null ? ' <b>Prvo napravi kalibraciju</b> (20 sekundi) za točan rezultat. <button type="button" class="linkbtn" data-a="cal">Kalibriraj</button>'
                     : ' Kalibrirano ✓ <button type="button" class="linkbtn" data-a="cal">Ponovi kalibraciju</button>')
      + (best ? ` · najbolje: <b>${best.score}%</b>` : '');
  };
  const paintMode = () => { $$('button', seg).forEach(b => b.classList.toggle('on', b.dataset.v === S.rec.mode)); if (!mine) info(); };
  seg.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b || mine) return; S.rec.mode = b.dataset.v; save(); document.dispatchEvent(new Event('recmode')); });
  const onMode = () => paintMode();
  document.addEventListener('recmode', onMode);
  msg.addEventListener('click', ev => { const b = ev.target.closest('[data-a=cal]'); if (b) run('cal'); });
  btn.addEventListener('click', () => { if (mine) { stopRec(); return; } run('take'); });

  const setBtn = rec => { btn.innerHTML = rec ? ICON.stop + '<span>Prekini</span>' : ICON.rec + '<span>Snimaj me</span>'; btn.classList.toggle('on', rec); };
  async function run(kind) {
    stopRec(); stopAllPlayback(); voice.stop(); stopPlay();
    if (!audio()) return;
    try { await mic.open(); } catch (err) { msg.innerHTML = micErr(err); return; }
    const isCal = kind === 'cal', mode = S.rec.mode;
    const bpm = isCal ? 80 : +$('input[type=range]', el).value, spb = 60 / bpm;
    const totalBeats = isCal ? 8 : Math.ceil(tb - 1e-9);
    resEl.hidden = true; tab.paint({}); mine = true; setBtn(true);
    try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e3) { /* */ }
    msg.textContent = isCal
      ? `Kalibracija: odsviraj praznu E žicu točno na svaki ${mode === 'sp' ? 'bljesak' : 'klik'} – 8 puta.`
      : `Snimam… sviraj zajedno s ${mode === 'sp' ? 'bljeskovima' : 'klikovima'}.`;
    const ctl = capture({
      bpm, totalBeats, clicks: mode === 'hp', notes: isCal ? [] : beatsOf,
      onBeat: (i, count, n) => { flash(el, i % 4 === 0); if (count) { big.hidden = false; big.textContent = n; } else big.hidden = true; },
      onNote: i => { if (!isCal) tab.hi(i); }
    });
    activeRec = { cancel: () => ctl.cancel() };
    practiced(); wake(true);
    const r = await ctl.promise;
    activeRec = null; mine = false; wake(false); big.hidden = true; tab.hi(-1); setBtn(false);
    if (r.cancelled) { info(); return; }
    const sr = ctx.sampleRate, rec = r.take.build(sr);
    if (!rec || rec.x.length < sr) { msg.textContent = 'Snimka je prazna – provjeri mikrofon.'; return; }
    msg.textContent = 'Analiziram…';
    await new Promise(res => setTimeout(res, 30));
    const rel = t => t - rec.t0;
    const onsets = detectOnsets(rec.x, sr, rel(r.start) - 0.15);
    if (isCal) {
      const ds = [];
      for (let i = 0; i < 8; i++) {
        const T = rel(r.start + i * spb);
        const o = onsets.find(o2 => o2.t - T > -0.08 && o2.t - T < 0.45);
        if (o) ds.push(o.t - T);
      }
      ds.sort((p, q) => p - q);
      const med = ds.length ? ds[ds.length >> 1] : 0;
      const mad = ds.length ? [...ds].map(d => Math.abs(d - med)).sort((p, q) => p - q)[ds.length >> 1] : 1;
      if (ds.length >= 5 && mad <= 0.035) {
        S.rec.cal[mode] = med; save(); info();
        msg.insertAdjacentHTML('afterbegin', `<b class="okc">Kalibracija gotova ✓ – kašnjenje ${Math.round(med * 1000)} ms.</b> `);
      } else {
        info();
        msg.insertAdjacentHTML('afterbegin', `<b class="badc">Kalibracija nije uspjela</b> (prepoznato ${ds.length} od 8). Sviraj jasno, jednom na svaki ${mode === 'sp' ? 'bljesak' : 'klik'}, i pokušaj ponovno. `);
      }
      return;
    }
    const calibrated = S.rec.cal[mode] != null;
    const off = calibrated ? S.rec.cal[mode] : defaultOffset(mode);
    const exp = [];
    events.forEach((ev, i) => { if (!ev.rest) exp.push({ i, t: rel(r.start + beatsOf[i] * spb) + off, midi: evMidi(ev), bar: Math.floor(beatsOf[i] / 4 + 1e-9) }); });
    const sc = scoreTake(onsets, exp, rec.x, sr);
    if (window.__basDebug) window.__basDebug({ onsets: onsets.map(o => o.t), exp: exp.map(x => x.t), res: sc.res });
    last = { rec, r, off, spb, exp, sc, bpm, mode, calibrated, totalBeats };
    const map = {}; sc.res.forEach(x => { map[x.i] = x.cls; }); tab.paint(map);
    const prev = S.rec.best[key];
    const rec2 = { score: Math.max(sc.score, prev ? prev.score : 0), tries: (prev ? prev.tries : 0) + 1, at: Date.now(), lesson: L.id, ex: k };
    S.rec.best[key] = rec2; save();
    if (prev && sc.score > prev.score) toast('Novi rekord: ' + sc.score + '%!');
    showResult();
    info();
  }
  function showResult() {
    const { sc, calibrated } = last;
    const col = sc.score >= 85 ? 'okc' : sc.score >= 60 ? 'midc' : 'badc';
    const pb = problemBars(sc);
    resEl.hidden = false;
    resEl.innerHTML = `
      <div class="rr-top"><div class="rr-score ${col}">${sc.score}%</div>
        <div><b>${sc.score >= 85 ? 'Odlično!' : sc.score >= 60 ? 'Dobro, još malo!' : 'Nastavi vježbati'}</b>
        <small>${sc.ok} točno · ${sc.close} malo izvan ritma · ${sc.miss} promašeno${sc.wrong ? ' · ' + sc.wrong + ' kriva nota' : ''}</small></div></div>
      <p class="rr-tip"></p>
      ${pb.length ? `<p class="rr-bars">Najviše problema: ${pb.join(', ')}</p>` : ''}
      <div class="legend"><span><i class="lg-ok"></i>točno</span><span><i class="lg-close"></i>malo izvan ritma</span><span><i class="lg-miss"></i>promašeno</span><span><i class="lg-wrong"></i>kriva nota</span></div>
      <div class="rr-btns">
        <button type="button" class="btn" data-a="play">${ICON.play}<span>Preslušaj snimku</span></button>
        <button type="button" class="btn" data-a="again">${ICON.rec}<span>Snimi ponovno</span></button>
        <button type="button" class="btn" data-a="ai" hidden>Pitaj instruktora</button>
      </div>`;
    $('.rr-tip', resEl).textContent = tipText(sc, calibrated);
    const aiB = $('[data-a=ai]', resEl);
    capsReady.then(() => { if (caps.sample) aiB.hidden = false; });
    $('[data-a=play]', resEl).addEventListener('click', playTake);
    $('[data-a=again]', resEl).addEventListener('click', () => run('take'));
    aiB.addEventListener('click', () => {
      const t = Math.round(last.sc.mean);
      const q = `Upravo sam snimio vježbu „${e.t}” na ${last.bpm} BPM (${last.mode === 'sp' ? 'bez slušalica, vizualni metronom' : 'sa slušalicama'}). Rezultat: ${sc.score}% – ${sc.ok} točno, ${sc.close} malo izvan ritma, ${sc.miss} promašeno${sc.wrong ? ', ' + sc.wrong + ' krivi ton' : ''}${sc.extras ? ', ' + sc.extras + ' viška nota' : ''}. Prosječno odstupanje ${t >= 0 ? '+' : ''}${t} ms (${t < -20 ? 'žurim' : t > 20 ? 'kasnim' : 'stabilno'}), raspršenost ${Math.round(sc.sd)} ms.${pb.length ? ' Najviše problema: ' + pb.join(', ') + '.' : ''} Daj mi konkretan savjet kako da to popravim.`;
      openChat(L.id, q);
    });
  }
  function playTake() {
    if (playH) { stopPlay(); return; }
    const { rec, r, off, spb, exp, totalBeats } = last, c = audio(); if (!c) return;
    stopAllPlayback(); voice.stop();
    const sr = c.sampleRate, buf = c.createBuffer(1, rec.x.length, sr), d = buf.getChannelData(0);
    let pk = 0; for (let i = 0; i < rec.x.length; i++) { const v = Math.abs(rec.x[i]); if (v > pk) pk = v; }
    const g = pk > 0 ? 0.6 / pk : 1; for (let i = 0; i < d.length; i++) d[i] = rec.x[i] * g;
    const rel = t => t - rec.t0, skip = Math.max(0, rel(r.start - 4 * spb) - 0.1), P = c.currentTime + 0.1;
    const out = c.createGain(); out.connect(master);
    const src = c.createBufferSource(); src.buffer = buf; src.connect(out); src.start(P, skip);
    const at = t => P + t - skip;
    for (let b = -4; b < totalBeats; b++) { const tt = at(rel(r.start + b * spb) + off); if (tt >= P) click(tt, b >= 0 && b % 4 === 0 ? 2 : 1, out); }
    exp.forEach(x => vis(at(x.t), () => tab.hi(x.i)));
    vis(at(rec.x.length / sr), stopPlay);
    playH = { src, out };
    const pb = $('[data-a=play]', resEl); if (pb) pb.innerHTML = ICON.stop + '<span>Stani</span>';
  }
  function stopPlay() {
    if (!playH) return;
    try { playH.src.stop(); } catch (e2) { /* */ } try { playH.out.disconnect(); } catch (e2) { /* */ }
    playH = null; clearVis(); tab.hi(-1);
    const pb = $('[data-a=play]', resEl); if (pb) pb.innerHTML = ICON.play + '<span>Preslušaj snimku</span>';
  }
  paintMode();
  return { stop() { if (mine) stopRec(); stopPlay(); }, destroy() { document.removeEventListener('recmode', onMode); if (mine) stopRec(); stopPlay(); } };
}

/* ---------------- AI instruktor ----------------
   Unutar Claudea: pravi AI razgovor (sample), Claudeov glas (tts) i diktiranje.
   Na vlastitom hostingu: hrvatski glas preglednika (ako postoji) za čitanje lekcija. */
const GOALS = {
  1: ['Upoznat ćeš dijelove basa.', 'Naučit ćeš imena četiri žice: E, A, D i G.', 'Odsvirat ćeš prve note na praznim žicama.'],
  2: ['Namjestit ćeš pravilno držanje basa.', 'Naučit ćeš trzati naizmjence kažiprstom i srednjim prstom.', 'Vježbat ćeš prelazak s jedne žice na drugu.'],
  3: ['Naučit ćeš čitati tablaturu.', 'Saznat ćeš što znače crte, brojevi i pauze.', 'Odsvirat ćeš svoj prvi tab.'],
  4: ['Naučit ćeš brojeve prstiju lijeve ruke.', 'Pritiskat ćeš žice tako da ton ne zuji.', 'Odsvirat ćeš kromatsku vježbu 1-2-3-4.'],
  5: ['Saznat ćeš što su takt i doba.', 'Brojat ćeš naglas dok sviraš četvrtinke.', 'Svirat ćeš točno uz metronom.'],
  6: ['Naučit ćeš osminke – dvije note na svaku dobu.', 'Brojat ćeš „1 i 2 i 3 i 4 i”.', 'Svirat ćeš ravne rock osminke.'],
  7: ['Saznat ćeš što je pauza.', 'Naučit ćeš prigušiti žicu lijevom i desnom rukom.', 'Svirat ćeš kratke note s jasnom tišinom između njih.'],
  8: ['Upoznat ćeš glazbenu abecedu.', 'Naučit ćeš gdje su note na E i A žici.', 'Svirat ćeš note i izgovarati njihova imena.'],
  9: ['Saznat ćeš što je oktava.', 'Naučit ćeš oblik oktave na vratu.', 'Odsvirat ćeš disco liniju u oktavama.'],
  10: ['Saznat ćeš kako je građena dur ljestvica.', 'Odsvirat ćeš C-dur s pravilnim prstima.', 'Pomaknut ćeš isti oblik i dobiti G-dur.'],
  11: ['Upoznat ćeš mol pentatoniku.', 'Naučit ćeš oblik s dvije note na svakoj žici.', 'Odsvirat ćeš svoj prvi riff.'],
  12: ['Saznat ćeš što su korijen i kvinta.', 'Naučit ćeš oblik kvinte na vratu.', 'Svirat ćeš bas liniju preko nekoliko akorda.'],
  13: ['Dodat ćeš oktavu korijenu i kvinti.', 'Naučit ćeš pomični oblik za rock i pop.', 'Odsvirat ćeš poznatu progresiju C – G – Am – F.'],
  14: ['Upoznat ćeš blues od 12 taktova.', 'Svirat ćeš obrazac korijen – kvinta – seksta – kvinta.', 'Odsvirat ćeš cijelu pjesmu od početka do kraja.']
};
const AVATAR = '<svg class="coach-av" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4c10 0 18 5 18 13 0 11-10 23-18 27C16 40 6 28 6 17 6 9 14 4 24 4z" fill="#ff5a36"/><circle cx="18" cy="19" r="2.6" fill="#111316"/><circle cx="30" cy="19" r="2.6" fill="#111316"/><path d="M17 27c4 4 10 4 14 0" stroke="#111316" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>';
const plain = h => String(h).replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const sayClean = t => plain(t)
  .replace(/\b([BEADG])(\d{1,2})\b/g, (_, s, f) => f === '0' ? `prazna ${s} žica` : `${s} žica, prag ${f}`)
  .replace(/BPM/g, 'otkucaja u minuti').replace(/4\/4/g, 'četiri četvrtine')
  .replace(/[„”"]/g, '').replace(/\s[–—]\s/g, ', ').replace(/(\w)–(\w)/g, '$1 $2').replace(/\s*→\s*/g, ', pa ');

const caps = { tts: null, sample: null, dict: null };
const capsReady = (async () => {
  let w = window.claude;
  for (let i = 0; i < 6 && !(w && typeof w.use === 'function'); i++) { await new Promise(r => setTimeout(r, 250)); w = window.claude; }
  if (!(w && typeof w.use === 'function')) return;
  const get = n => Promise.resolve().then(() => w.use(n)).catch(() => null);
  [caps.tts, caps.sample, caps.dict] = await Promise.all([get('tts'), get('sample'), get('dictation')]);
  try { if (caps.tts) { caps.tts.onState(({ state }) => voice._set(state === 'speaking' || state === 'paused')); caps.tts.onLine(({ id }) => voice._line(id || null)); } } catch (e) { /* */ }
  try { if (caps.dict) { caps.dict.onFinal(({ text }) => dictHooks.final(text)); caps.dict.onPartial(({ text }) => dictHooks.partial(text)); caps.dict.onState(({ state }) => dictHooks.state(state)); } } catch (e) { /* */ }
})();
const dictHooks = { final() {}, partial() {}, state() {} };

function webVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices();
  return vs.find(v => /^hr/i.test(v.lang)) || vs.find(v => /^bs/i.test(v.lang)) || null;
}
const voice = {
  on: false, subs: new Set(), lineSubs: new Set(),
  available() { return !!caps.tts || !!webVoice(); },
  _set(v) { this.on = v; this.subs.forEach(f => f(v)); },
  _line(id) { this.lineSubs.forEach(f => f(id)); },
  async speak(lines, own = true) {
    this.stop();
    lines = lines.map(l => typeof l === 'string' ? { text: l } : l).filter(l => l.text);
    if (!lines.length) return;
    if (caps.tts) {
      const mk = withLang => lines.map(l => Object.assign({ text: l.text.slice(0, 1900) }, l.id ? { id: l.id } : {}, withLang && own ? { language: 'hr' } : {}));
      try { await caps.tts.speak(mk(true)); }
      catch (e) {
        const c = e && e.code;
        if (c === 'rate_limited') toast('Glas je trenutno zauzet – pokušaj za par sekundi.');
        else if (c === 'not_granted') toast('Glas instruktora je isključen.');
        else if (c && c !== 'viewer_stopped' && c !== 'busy') { try { await caps.tts.speak(mk(false)); } catch (e2) { /* */ } }
      }
      this._line(null);
      return;
    }
    const v = webVoice(); if (!v) return;
    this._set(true);
    lines.forEach((l, i) => {
      const u = new SpeechSynthesisUtterance(l.text); u.voice = v; u.lang = v.lang; u.rate = 1;
      u.onstart = () => this._line(l.id || null);
      if (i === lines.length - 1) u.onend = u.onerror = () => { this._set(false); this._line(null); };
      speechSynthesis.speak(u);
    });
  },
  stop() {
    if (caps.tts) { try { caps.tts.stop(); } catch (e) { /* */ } }
    if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) { /* */ } }
    if (this.on) this._set(false);
    this._line(null);
  }
};
if ('speechSynthesis' in window) { try { speechSynthesis.getVoices(); speechSynthesis.addEventListener('voiceschanged', () => document.dispatchEvent(new Event('voicesready'))); } catch (e) { /* */ } }

function lessonLines(L) {
  const lines = [{ id: 'h', text: `Lekcija ${L.id}: ${L.title}.` }, { id: 'gi', text: 'Evo što radimo u ovoj lekciji.' }];
  GOALS[L.id].forEach((g, i) => lines.push({ id: 'g' + i, text: sayClean(g) }));
  fmt(L.body).split('</p>').map(sayClean).filter(Boolean).forEach((p, i) => lines.push({ id: 'p' + i, text: p }));
  L.tips.forEach(t => lines.push({ id: 'tp', text: 'Savjet: ' + sayClean(fmt(t)) }));
  const n = L.ex.length;
  lines.push({ id: 'x', text: (n === 1 ? 'Imaš jednu vježbu.' : `Imaš ${n === 2 ? 'dvije' : n} vježbe.`) + ' Dodirni Sviraj, poslušaj četiri klika odbrojavanja i sviraj zajedno sa mnom. Kad sve ide bez greške, označi lekciju kao savladanu.' });
  return lines;
}
const exLine = (e, k) => ({ id: 'e' + k, text: sayClean(`${e.t}. ${e.d} Preporučeni tempo je ${e.bpm} BPM. Prvo ćeš čuti četiri klika za odbrojavanje, a ispod taba vidiš gdje je svaka nota na vratu.`) });

// kartica instruktora u lekciji; vraća funkciju za čišćenje
function mountCoach(v, L) {
  const lb = $('#cListen', v), ab = $('#cAsk', v), note = $('#cNote', v);
  const sayEls = () => $$('[data-say]', v);
  const onLine = id => sayEls().forEach(el => el.classList.toggle('say', !!id && el.dataset.say === id));
  const onState = on => { lb.innerHTML = on ? ICON.stop + '<span>Zaustavi</span>' : ICON.speak + '<span>Poslušaj lekciju</span>'; if (!on) onLine(null); };
  voice.subs.add(onState); voice.lineSubs.add(onLine);
  const reveal = () => {
    if (!v.isConnected) return;
    const va = voice.available();
    lb.hidden = !va; ab.hidden = !caps.sample;
    $$('.ex-say', v).forEach(b => { b.hidden = !va; });
    note.hidden = va || !!caps.sample;
  };
  lb.addEventListener('click', () => { if (voice.on) voice.stop(); else { stopAllPlayback(); voice.speak(lessonLines(L)); } });
  ab.addEventListener('click', () => openChat(L.id));
  $$('.ex-say', v).forEach(b => b.addEventListener('click', () => { const k = +b.dataset.k; stopAllPlayback(); voice.speak([exLine(L.ex[k], k)]); }));
  capsReady.then(reveal); document.addEventListener('voicesready', reveal); reveal();
  return () => { voice.subs.delete(onState); voice.lineSubs.delete(onLine); document.removeEventListener('voicesready', reveal); voice.stop(); };
}
let stopAllPlayback = () => {};

/* ---- razgovor s instruktorom ---- */
const chats = new Map();
let chatClose = null;
function aiContext(L) {
  const tun = TUNING().map(nn).join(' ');
  const done = LESSONS.filter(l => S.done[l.id]).map(l => l.id);
  let ctxT = `Ti si topao, strpljiv instruktor bas gitare u mobilnoj aplikaciji „Bas škola”. Učenik je potpuni početnik.
PRAVILA: Odgovaraj isključivo na hrvatskom. Budi jednostavan i ohrabrujuć, najviše oko 120 riječi, u kratkim odlomcima. Ne koristi markdown (bez zvjezdica, naslova i tablica); za popis koristi crticu na početku retka. Tekst će se možda čitati naglas, pa piši prirodnim rečenicama. Ako pitanje nije o basu ili glazbi, ljubazno vrati razgovor na bas. Ne postavljaj medicinske dijagnoze; kod boli savjetuj odmor i stručnu pomoć. Kad primjer pomaže, pokaži ga alatom pokazi_tab umjesto da pišeš tab u tekstu.
APLIKACIJA: kartice Lekcije (14 lekcija), Vrat (interaktivni vrat, prikaz ljestvica), Metronom (s trenerom brzine), Štimer (mikrofon i referentni tonovi), Vježbe (kvizovi „Note”, „Pronađi”, „Sluh” i napredak).
UČENIK: bas ima ${TUNING().length} žica (${tun}); notu B naziva „${nn(11)}”. Savladane lekcije: ${done.length ? done.join(', ') : 'još nijedna'}. Niz vježbanja: ${streak()} dana.
ZAPIS TABA u lekcijama: "E5" = žica E, 5. prag, četvrtinka; ":8" osminka, ":2" polovinka; "r" pauza; "*4" ponovi; "|" takt.`;
  if (L) ctxT += `
TRENUTNA LEKCIJA ${L.id}/${LESSONS.length}: ${L.title} (cjelina: ${UNITS[L.u]}).
Ciljevi: ${GOALS[L.id].join(' ')}
Sadržaj: ${plain(fmt(L.body))}
Savjeti: ${L.tips.map(t => plain(fmt(t))).join(' ')}
Vježbe:
${L.ex.map((e, i) => `${i + 1}. ${e.t} – ${e.d} Tempo ${e.bpm} BPM. Tab: ${e.n}`).join('\n')}`;
  else { const nx = LESSONS.find(l => !S.done[l.id]); ctxT += `\nUčenik je na početnoj stranici.${nx ? ` Sljedeća preporučena lekcija: ${nx.id}. ${nx.title}.` : ' Završio je sve lekcije.'}`; }
  return ctxT;
}
function tabTool(msg) {
  return {
    name: 'pokazi_tab',
    description: 'Prikaži učeniku kratak primjer bas linije koji može preslušati gumbom Sviraj. Zapis: tokeni odvojeni razmakom. "E5" = žica E, 5. prag, traje četvrtinku. Žice: ' + TUNING().map(m => MIDI_LETTER[m]).join(', ') + '; pragovi 0–12. Dodaj ":8" za osminku, ":2" za polovinku, ":1" za cijelu notu. "r" je pauza (npr. "r" ili "r:8"). "|" odvaja taktove. Mjera je 4/4: svaki takt ima točno 4 dobe. Najviše 4 takta.',
    inputSchema: { type: 'object', properties: { tab: { type: 'string', description: 'npr. "E5 E5 A7 A7 | E5 r A7 r"' }, bpm: { type: 'number', description: 'tempo, 50–120' }, naslov: { type: 'string', description: 'kratak naslov primjera' } }, required: ['tab'] },
    execute(input) {
      const src = String(input && input.tab || '').slice(0, 400);
      const ev = parseTab(src), tun = TUNING();
      if (!ev.length) throw new Error('Prazan zapis.');
      let beats = 0;
      for (const e of ev) {
        if (!e.d) throw new Error('Nepoznato trajanje u zapisu.');
        beats += e.d;
        if (!e.rest && (!(e.s in LETTER_MIDI) || !tun.includes(LETTER_MIDI[e.s]) || !(e.f >= 0 && e.f <= 12))) throw new Error('Neispravna nota: ' + e.s + e.f + '. Dopuštene žice: ' + tun.map(m => MIDI_LETTER[m]).join(', ') + ', pragovi 0–12.');
      }
      if (beats > 16.001) throw new Error('Primjer je predug – najviše 4 takta (16 doba).');
      const bpm = Math.max(50, Math.min(120, Math.round(+input.bpm || 70)));
      msg.tabs.push({ src, bpm, title: String(input.naslov || 'Primjer').slice(0, 60) });
      return 'Primjer je prikazan učeniku s gumbom Sviraj. U tekstu ga samo kratko spomeni.';
    }
  };
}
function openChat(lessonId, autoQ) {
  const L = LESSONS.find(l => l.id === lessonId) || null;
  const key = L ? L.id : 0;
  if (!chats.has(key)) chats.set(key, []);
  const msgs = chats.get(key);
  const sh = $('#sheet');
  const chips = L ? ['Objasni mi ovu lekciju jednostavnije', 'Kako da odsviram prvu vježbu?', 'Ne ide mi – što radim krivo?', 'Daj mi još jednu vježbu']
                  : ['Kako da počnem?', 'Koliko trebam vježbati dnevno?', 'Što je tablatura?', 'Kako da naštimam bas?'];
  sh.innerHTML = `<div class="sheet-back"></div>
    <div class="sheet-panel chat-panel" role="dialog" aria-modal="true" aria-labelledby="chT">
      <div class="chat-head">${AVATAR}<div><h2 id="chT">Instruktor</h2><small>${L ? 'Lekcija ' + L.id + ': ' + esc(L.title) : 'Opća pitanja o basu'}</small></div>
        <button class="icon-btn" id="chX" aria-label="Zatvori razgovor"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="msgs" id="chM"></div>
      <div class="chips" id="chC">${chips.map(c => `<button type="button">${esc(c)}</button>`).join('')}</div>
      <label class="chk" id="chVL"><input type="checkbox" id="chV"> Čitaj odgovore naglas</label>
      <form class="composer" id="chF">
        <button type="button" class="icon-btn mic" id="chMic" hidden aria-label="Postavi pitanje glasom">${ICON.mic}</button>
        <textarea id="chI" rows="1" placeholder="Pitaj nešto o basu…" aria-label="Tvoje pitanje"></textarea>
        <button class="btn primary" id="chS" aria-label="Pošalji">${ICON.send}</button>
      </form>
    </div>`;
  sh.hidden = false;
  const box = $('#chM', sh), inp = $('#chI', sh), sendB = $('#chS', sh), vChk = $('#chV', sh), mic = $('#chMic', sh);
  vChk.checked = !!S.aiVoice; $('#chVL', sh).hidden = !voice.available();
  vChk.addEventListener('change', () => { S.aiVoice = vChk.checked; save(); if (!vChk.checked) voice.stop(); });
  let ctrl = null, player = null, busy = false;
  const stopPlayer = () => { if (player) { player.p.stop(); player.btn.innerHTML = ICON.play + '<span>Sviraj</span>'; player = null; } };
  const render = () => {
    box.innerHTML = '';
    if (!msgs.length) {
      const d = document.createElement('div'); d.className = 'msg ai';
      d.textContent = L ? `Bok! Ja sam tvoj instruktor. Gledamo lekciju „${L.title}”. Pitaj me bilo što – kako držati ruku, zašto nešto zuji ili da ti objasnim vježbu.` : 'Bok! Ja sam tvoj instruktor basa. Pitaj me bilo što o sviranju, vježbanju ili opremi.';
      box.append(d);
    }
    msgs.forEach(m => {
      const d = document.createElement('div'); d.className = 'msg ' + (m.role === 'user' ? 'me' : 'ai') + (m.pending ? ' pending' : '');
      const t = document.createElement('div'); t.className = 'mt'; t.textContent = m.text || (m.pending ? 'Razmišljam…' : ''); d.append(t);
      (m.tabs || []).forEach(tb => {
        const w = document.createElement('div'); w.className = 'tabx';
        const h = document.createElement('b'); h.textContent = tb.title; w.append(h);
        const te = document.createElement('div'); te.className = 'tab'; w.append(te);
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn primary'; b.innerHTML = ICON.play + '<span>Sviraj</span>'; w.append(b);
        d.append(w);
        requestAnimationFrame(() => {
          const ev = parseTab(tb.src), tab = makeTab(te, ev);
          b.addEventListener('click', () => {
            if (player && player.btn === b) { stopPlayer(); tab.hi(-1); return; }
            stopPlayer(); voice.stop();
            const p = playTab(ev, { bpm: tb.bpm, loop: () => false, clickOn: () => true, onNote: i => tab.hi(i), onEnd: () => { stopPlayer(); tab.hi(-1); } });
            if (p) { player = { p, btn: b }; b.innerHTML = ICON.stop + '<span>Stani</span>'; }
          });
        });
      });
      if (m.role === 'assistant' && !m.pending && m.text && voice.available()) {
        const sb = document.createElement('button'); sb.type = 'button'; sb.className = 'say-btn'; sb.setAttribute('aria-label', 'Pročitaj naglas'); sb.innerHTML = ICON.speak;
        sb.addEventListener('click', () => voice.speak([m.text], false)); d.append(sb);
      }
      box.append(d);
    });
    box.scrollTop = box.scrollHeight;
  };
  const send = async q => {
    q = q.trim(); if (!q || busy) return;
    const sample = caps.sample; if (!sample) { toast('Instruktor ovdje nije dostupan.'); return; }
    busy = true; sendB.disabled = true; inp.value = ''; autoGrow();
    voice.stop();
    msgs.push({ role: 'user', text: q });
    const ai = { role: 'assistant', text: '', tabs: [], pending: true }; msgs.push(ai); render();
    const hist = msgs.filter(m => m !== ai && m.text).slice(-12);
    while (hist.length && hist[0].role !== 'user') hist.shift();
    const input = hist.map((m, i) => ({ role: m.role, content: i === 0 ? aiContext(L) + '\n\nUČENIKOVO PITANJE: ' + m.text : m.text }));
    ctrl = new AbortController();
    const bubble = () => { const last = box.lastElementChild; if (last) { const t = $('.mt', last); if (t) t.textContent = ai.text || 'Razmišljam…'; } box.scrollTop = box.scrollHeight; };
    try {
      const res = await sample(input, { signal: ctrl.signal, cache: false, tools: [tabTool(ai)], onText: ({ text }) => { ai.text = text.replace(/\*\*/g, ''); bubble(); } });
      ai.text = (res && res.text ? res.text : ai.text).replace(/\*\*/g, '').trim();
      ai.pending = false; practiced(); render();
      if (vChk.checked && ai.text) voice.speak([ai.text], false);
    } catch (e) {
      ai.pending = false;
      const c = e && e.code;
      ai.text = c === 'rate_limited' ? 'Malo previše pitanja odjednom – pričekaj nekoliko sekundi pa pitaj ponovno.'
        : c === 'not_granted' ? 'Instruktoru nije dopušten pristup. Možeš ga uključiti kad te aplikacija ponovno pita.'
        : e && e.name === 'AbortError' ? (ai.text || 'Prekinuto.')
        : (e && e.text) || 'Nešto je pošlo krivo. Pokušaj ponovno za trenutak.';
      render();
    } finally { busy = false; sendB.disabled = false; ctrl = null; }
  };
  const autoGrow = () => { inp.style.height = 'auto'; inp.style.height = Math.min(120, inp.scrollHeight) + 'px'; };
  inp.addEventListener('input', autoGrow);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(inp.value); } });
  $('#chF', sh).addEventListener('submit', e => { e.preventDefault(); send(inp.value); });
  $('#chC', sh).addEventListener('click', e => { const b = e.target.closest('button'); if (b) send(b.textContent); });
  // diktiranje
  let listening = false, base = '';
  if (caps.dict) {
    mic.hidden = false;
    dictHooks.partial = t => { inp.value = (base ? base + ' ' : '') + t; autoGrow(); };
    dictHooks.final = t => { base = (base ? base + ' ' : '') + t; inp.value = base; autoGrow(); };
    dictHooks.state = s => { listening = s === 'listening'; mic.classList.toggle('on', listening); };
    mic.addEventListener('click', () => {
      if (listening) { caps.dict.stop().catch(() => {}); return; }
      voice.stop(); base = inp.value.trim();
      caps.dict.start().catch(e => { if (e && e.code === 'not_granted') mic.hidden = true; });
    });
  }
  const close = () => {
    if (ctrl) ctrl.abort(); stopPlayer(); voice.stop();
    if (listening && caps.dict) caps.dict.stop().catch(() => {});
    dictHooks.final = dictHooks.partial = dictHooks.state = () => {};
    sh.hidden = true; sh.innerHTML = ''; document.removeEventListener('keydown', onEsc); chatClose = null;
  };
  const onEsc = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onEsc);
  $('.sheet-back', sh).addEventListener('click', close);
  $('#chX', sh).addEventListener('click', close);
  chatClose = close;
  render();
  if (autoQ) send(autoQ); else setTimeout(() => inp.focus(), 50);
}

/* ---------------- Toast ---------------- */
let toastT = null;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }

/* ---------------- Pokretanje ---------------- */
load();
$('#btnSettings').addEventListener('click', openSettings);
window.addEventListener('hashchange', route);
route();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* npr. sandbox */ }
}
}
