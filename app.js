'use strict';
{
/* =========================================================
   SharkGuitars – PWA za učenje basa (početnici) i gitare (napredni)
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
// Svaki instrument ima svoj profil (napredak, kalibracija…); postavke su zajedničke.
const DEFAULTS = {
  done: {}, days: {}, last: null, pTab: 'note', aiVoice: false,
  quiz: { right: 0, total: 0, best: 0 },
  find: { right: 0, total: 0, best: 0 },
  ear: { right: 0, total: 0, best: 0 },
  earc: { right: 0, total: 0, best: 0 },
  settings: { strings: 4, hName: false, small: false },
  metro: { bpm: 80, beats: 4, sub: 1, accent: true, trainer: false, tStep: 5, tBars: 4, tMax: 140 },
  fb: { mode: 'tap', root: 9, scale: 'molpent', qual: '' },
  rec: { mode: 'hp', cal: { hp: null, sp: null }, best: {} },
  jam: { prog: 'blues', key: 9, bpm: 90 },
  inv: { tab: 'inv', root: 0, q: '', grp: 0, lab: 'iv', cq: '', prog: 'C Am F G', pgrp: 0 },
  invq: { right: 0, total: 0, best: 0 },
  chords: { root: 0, fam: 'dur', off: [] }
};
const INSTRUMENTS = ['bass', 'guitar', 'hyper'];
let R, S;
function mergeProfile(raw) {
  const d = JSON.parse(JSON.stringify(DEFAULTS)); delete d.settings;
  if (raw && typeof raw === 'object') {
    for (const k of Object.keys(d)) {
      if (raw[k] === undefined) continue;
      if (d[k] && typeof d[k] === 'object') Object.assign(d[k], raw[k]);
      else d[k] = raw[k];
    }
  }
  return d;
}
function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* bez pohrane */ }
  R = { v: 2, inst: null, settings: JSON.parse(JSON.stringify(DEFAULTS.settings)), profiles: {} };
  if (raw && raw.v === 2) {
    Object.assign(R.settings, raw.settings || {});
    R.inst = INSTRUMENTS.includes(raw.inst) ? raw.inst : null;
    INSTRUMENTS.forEach(k => { R.profiles[k] = mergeProfile(raw.profiles && raw.profiles[k]); });
  } else {
    // stara verzija (samo bas): sav dosadašnji napredak postaje profil basa
    if (raw && typeof raw === 'object' && raw.settings) Object.assign(R.settings, raw.settings);
    R.profiles.bass = mergeProfile(raw);
  }
  INSTRUMENTS.forEach(k => { if (!R.profiles[k]) R.profiles[k] = mergeProfile(null); });
  bind();
}
function save() {
  try {
    const out = { v: 2, inst: R.inst, settings: R.settings, profiles: {} };
    INSTRUMENTS.forEach(k => { const p = Object.assign({}, R.profiles[k]); delete p.settings; out.profiles[k] = p; });
    localStorage.setItem(KEY, JSON.stringify(out));
  } catch (e) { /* ignoriraj */ }
}
const isGtr = () => R && (R.inst === 'guitar' || R.inst === 'hyper');
const isHyper = () => R && R.inst === 'hyper';
const INST = () => isHyper()
  ? { key: 'hyper', name: 'Hiper gitara', gen: 'gitare', loc: 'gitari', acc: 'gitaru', level: 'akordi i boje', frets: 15 }
  : isGtr()
  ? { key: 'guitar', name: 'Gitara', gen: 'gitare', loc: 'gitari', acc: 'gitaru', level: 'napredni', frets: 15 }
  : { key: 'bass', name: 'Bas', gen: 'basa', loc: 'basu', acc: 'bas', level: 'početnik', frets: 12 };
// poveži aktivni instrument: profil, žice, lekcije
function bind() {
  S = R.profiles[R.inst || 'bass']; S.settings = R.settings;
  LETTER_MIDI = isGtr() ? { E: 40, A: 45, D: 50, G: 55, B: 59, e: 64 } : { B: 23, E: 28, A: 33, D: 38, G: 43 };
  MIDI_LETTER = {}; Object.entries(LETTER_MIDI).forEach(([l, m]) => { MIDI_LETTER[m] = l; });
  const B = nn(11), mat = x => JSON.parse(JSON.stringify(x).replaceAll('{B}', B));
  LESSONS = isHyper() ? [] : mat(isGtr() ? GTR_LESSONS : BASS_LESSONS);
  UNITS = isHyper() ? [] : mat(isGtr() ? GTR_UNITS : BASS_UNITS);
  GOALS = isHyper() ? {} : mat(isGtr() ? GTR_GOALS : BASS_GOALS);
  applyTone();
}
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
const TUNING = () => isGtr() ? [40, 45, 50, 55, 59, 64] : S.settings.strings === 5 ? [23, 28, 33, 38, 43] : [28, 33, 38, 43];
let LETTER_MIDI = {}, MIDI_LETTER = {}, LESSONS = [], UNITS = [], GOALS = {};
const siOf = letter => TUNING().indexOf(LETTER_MIDI[letter]);
const strLabel = m => isGtr() && m === 64 ? 'e' : nn(m);
const strName = si => strLabel(TUNING()[si]);
const chordLabel = n => String(n || '').replace(/^B/, () => nn(11)).replace(/b(\d)/g, '♭$1');
const SCALES = {
  dur: { n: 'Dur', iv: [0, 2, 4, 5, 7, 9, 11] },
  mol: { n: 'Prirodni mol', iv: [0, 2, 3, 5, 7, 8, 10] },
  molpent: { n: 'Mol pentatonika', iv: [0, 3, 5, 7, 10] },
  durpent: { n: 'Dur pentatonika', iv: [0, 2, 4, 7, 9] },
  blues: { n: 'Blues', iv: [0, 3, 5, 6, 7, 10] },
  dorski: { n: 'Dorski', iv: [0, 2, 3, 5, 7, 9, 10] },
  miks: { n: 'Miksolidijski', iv: [0, 2, 4, 5, 7, 9, 10] },
  harmmol: { n: 'Harmonijski mol', iv: [0, 2, 3, 5, 7, 8, 11] },
  lid: { n: 'Lidijski', iv: [0, 2, 4, 6, 7, 9, 11] }
};
// akordi: intervali od korijena i oznake tonova
const QUALS = {
  '': { n: 'Dur', iv: [0, 4, 7] }, m: { n: 'Mol', iv: [0, 3, 7] }, dim: { n: 'Smanjeni', iv: [0, 3, 6] }, aug: { n: 'Povećani', iv: [0, 4, 8] },
  '7': { n: '7 (dominantni)', iv: [0, 4, 7, 10] }, maj7: { n: 'maj7', iv: [0, 4, 7, 11] }, m7: { n: 'm7', iv: [0, 3, 7, 10] }, m7b5: { n: 'm7♭5', iv: [0, 3, 6, 10] },
  '6': { n: '6', iv: [0, 4, 7, 9] }, '69': { n: '6/9', iv: [0, 4, 7, 9, 2] }, maj9: { n: 'maj9', iv: [0, 4, 7, 11, 2] }, add9: { n: 'add9', iv: [0, 4, 7, 2] },
  m6: { n: 'm6', iv: [0, 3, 7, 9] }, m9: { n: 'm9', iv: [0, 3, 7, 10, 2] }, m11: { n: 'm11', iv: [0, 3, 7, 10, 2, 5] },
  '9': { n: '9', iv: [0, 4, 7, 10, 2] }, '13': { n: '13', iv: [0, 4, 7, 10, 9] }, '7sus4': { n: '7sus4', iv: [0, 5, 7, 10] },
  '7b9': { n: '7♭9', iv: [0, 4, 7, 10, 1] }, '7s9': { n: '7#9', iv: [0, 4, 7, 10, 3] }
};
const IV_LABEL = { 0: '1', 2: '9', 3: '♭3', 4: '3', 5: '11', 6: '♭5', 7: '5', 8: '#5', 9: '6', 10: '♭7', 11: '7' };
// raspored akorda za pratnju: bas ispod, tonovi akorda u srednjem registru
function voicing(root, iv) {
  const pcs = iv.map(i => (root + i) % 12), out = [];
  let b = 40 + ((root - 40) % 12 + 12) % 12; if (b > 51) b -= 12; out.push(b);
  pcs.forEach(pc => { let m = 52 + ((pc - 52) % 12 + 12) % 12; if (m <= b) m += 12; out.push(m); });
  return out.sort((x, y) => x - y);
}

/* ---------------- Zvuk (Web Audio) ---------------- */
let ctx = null, master = null, toneF = null, bodyF = null;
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
    const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 160; body.Q.value = 1.1; body.gain.value = 3; bodyF = body;
    const air = ctx.createBiquadFilter(); air.type = 'peaking'; air.frequency.value = 900; air.Q.value = 0.8; air.gain.value = -2;
    toneF.connect(body); body.connect(air); air.connect(master); master.connect(comp); comp.connect(ctx.destination);
    applyTone();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
// boja zvuka po instrumentu: bas topao i taman, gitara svjetlija
function applyTone() {
  if (!toneF) return;
  toneF.frequency.value = isGtr() ? 7000 : 3200;
  bodyF.frequency.value = isGtr() ? 220 : 160; bodyF.gain.value = isGtr() ? 2 : 3;
}
// Aditivna sinteza trzane žice akustične gitare: više alikvota, kraći rep, trzalica
function guitarBuffer(f) {
  const key = 'g' + Math.round(f * 10);
  if (toneCache.has(key)) return toneCache.get(key);
  const sr = ctx.sampleRate, dur = 2.4, len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, len, sr), out = buf.getChannelData(0);
  const T1 = Math.min(2.2, Math.max(0.7, 2.0 * Math.pow(110 / f, 0.45)));
  const B = 0.00008, pos = 0.13;
  for (let k = 1; k <= 24; k++) {
    const fk = k * f * Math.sqrt(1 + B * k * k);
    if (fk > 7500) break;
    const amp = Math.abs(Math.sin(Math.PI * k * pos)) / Math.pow(k, 1.05);
    const tau = T1 / (1 + 0.75 * Math.pow(k - 1, 1.2));
    const w = 2 * Math.PI * fk / sr, dec = Math.exp(-1 / (tau * sr)), ph = Math.random() * 0.3;
    const c1 = 2 * dec * Math.cos(w), c2 = dec * dec, n = Math.min(len, Math.ceil(tau * sr * 11.5));
    let y2 = amp * Math.sin(ph), y1 = amp * dec * Math.sin(w + ph);
    out[0] += y2; out[1] += y1;
    for (let i = 2; i < n; i++) { const y = c1 * y1 - c2 * y2; out[i] += y; y2 = y1; y1 = y; }
  }
  // trzalica: kratak, svijetao šum
  let lp = 0; const nLen = Math.floor(sr * 0.012);
  for (let i = 0; i < nLen; i++) { lp += 0.35 * ((Math.random() * 2 - 1) - lp); out[i] += lp * 0.5 * Math.exp(-i / (sr * 0.0025)); }
  const att = Math.floor(sr * 0.002); let peak = 0;
  for (let i = 0; i < len; i++) { if (i < att) out[i] *= i / att; const a = Math.abs(out[i]); if (a > peak) peak = a; }
  const g = peak > 0 ? 0.36 / peak : 1;
  for (let i = 0; i < len; i++) out[i] *= g;
  toneCache.set(key, buf);
  if (toneCache.size > 120) toneCache.delete(toneCache.keys().next().value);
  return buf;
}
const toneBuffer = (m, kind) => (kind || (isGtr() ? 'gtr' : 'bass')) === 'gtr' ? guitarBuffer(freq(m)) : bassBuffer(freq(m));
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
// bas je jednoglasan (nova nota priguši prethodnu, kao što basist prigušuje rukom);
// gitara prigušuje samo istu žicu, pa akordi i legato zvone.
const voices = new Map();
function pluck(m, when, dur = 1.2, vel = 0.8, voiceKey, kind) {
  const c = audio(); if (!c) return;
  const t = Math.max(when == null ? c.currentTime : when, c.currentTime);
  const k = kind || (isGtr() ? 'gtr' : 'bass');
  if (S.settings.small && k === 'bass' && !isGtr()) m += 12;
  const vk = k === 'gtr' ? 'g:' + (voiceKey || 'mono') : 'b:mono';
  const lastVoice = voices.get(vk);
  if (lastVoice && lastVoice.end > t) {
    const pg = lastVoice.g.gain;
    try { if (pg.cancelAndHoldAtTime) pg.cancelAndHoldAtTime(t); else pg.cancelScheduledValues(t); } catch (e) { /* */ }
    pg.setTargetAtTime(0, t, 0.012);
    try { lastVoice.src.stop(t + 0.1); } catch (e) { /* */ }
  }
  const src = c.createBufferSource(); src.buffer = toneBuffer(m, k);
  const g = c.createGain();
  g.gain.setValueAtTime(vel, t);
  g.gain.setValueAtTime(vel, t + Math.max(0.02, dur - 0.08));
  g.gain.setTargetAtTime(0, t + Math.max(0.02, dur - 0.08), 0.05);
  src.connect(g); g.connect(toneF);
  const end = t + dur + 0.35;
  src.start(t); src.stop(end);
  voices.set(vk, { g, src, end });
}
// akord: trzaj od najdeblje prema najtanjoj žici
function strum(notes, when, dur, vel = 0.5, kind) {
  notes.forEach((n, j) => pluck(n.m, when + j * 0.014, dur, vel, n.key != null ? n.key : 's' + j, kind));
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
   "r" = pauza; "*4" ponovi notu; "( ... )*2" ponovi skupinu; "|" crta takta (samo radi čitljivosti)
   Akord (gitara): "Am[x-0-2-2-1-0]:2" – pragovi od najdeblje prema najtanjoj žici, x = ne svira */
function parseTab(src) {
  src = src.replace(/\(([^()]+)\)\*(\d+)/g, (_, g, n) => Array(+n).fill(g).join(' '));
  const out = [];
  for (const tok of src.split(/\s+/)) {
    if (!tok || tok === '|') continue;
    const [body, rep] = tok.split('*');
    const ci = body.indexOf('[');
    let head = body, dur;
    if (ci >= 0) { const close = body.indexOf(']'); const after = body.slice(close + 1); dur = after.startsWith(':') ? after.slice(1) : undefined; head = body.slice(0, close + 1); }
    else [head, dur] = body.split(':');
    const d = { '1': 4, '2': 2, '4': 1, '8': 0.5 }[dur || '4'];
    let ev;
    if (ci >= 0) {
      const name = head.slice(0, ci), frets = head.slice(ci + 1, -1).split('-'), tun = TUNING(), notes = [];
      frets.forEach((f, j) => { if (f !== 'x' && f !== '' && j < tun.length && !isNaN(+f)) notes.push({ s: MIDI_LETTER[tun[j]], f: +f }); });
      ev = { chord: notes, name, frets, d };
    } else if (head === 'r') ev = { rest: true, d };
    else ev = { s: head[0], f: +head.slice(1), d };
    for (let r = 0; r < (+rep || 1); r++) out.push(Object.assign({}, ev));
  }
  return out;
}
const evMidi = e => LETTER_MIDI[e.s] + e.f;
const evNotes = e => e.rest ? [] : e.chord ? e.chord : [e];

function playTab(events, o) {
  const c = audio(); if (!c) return null;
  const spb = 60 / o.bpm;
  events.forEach(e => evNotes(e).forEach(n => toneBuffer(evMidi(n) + (S.settings.small && !isGtr() ? 12 : 0)))); // pripremi tonove unaprijed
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
        const dd = Math.min(ev.d * spb * 0.92, 1.8);
        if (ev.chord) strum(ev.chord.map(n => ({ m: evMidi(n), key: n.s })), at, dd, 0.5);
        else if (!ev.rest) pluck(evMidi(ev), at, dd, 0.8, ev.s);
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
    const gap = tun.length > 5 ? 15 : 17, beatW = W < 420 ? 30 : 38, pad = 28, barW = 4 * beatW;
    const top = events.some(e => e.chord && e.name) ? 30 : 16;
    const perRow = Math.max(1, Math.floor((W - pad - 6) / barW));
    let beat = 0;
    const items = events.map((e, i) => { const it = Object.assign({ i, beat }, e); beat += e.d; return it; });
    const bars = Math.max(1, Math.ceil(beat / 4 - 1e-9));
    const rows = Math.ceil(bars / perRow);
    const rowH = gap * (tun.length - 1) + 18 + top, H = rows * rowH + 4;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Tablatura">`;
    for (let r = 0; r < rows; r++) {
      const y0 = r * rowH + top, nb = Math.min(perRow, bars - r * perRow), x1 = pad + nb * barW;
      tun.forEach((m, k) => {
        const y = y0 + k * gap;
        s += `<line class="sl" x1="${pad}" y1="${y}" x2="${x1}" y2="${y}"/><text class="lbl" x="6" y="${y + 4.5}">${esc(strLabel(m))}</text>`;
      });
      for (let b = 0; b <= nb; b++) { const x = pad + b * barW; s += `<line class="bl" x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + gap * (tun.length - 1)}"/>`; }
    }
    for (const it of items) {
      const bar = Math.floor(it.beat / 4 + 1e-9), row = Math.floor(bar / perRow), col = bar % perRow;
      const y0 = row * rowH + top;
      const x = pad + col * barW + (it.beat - bar * 4) * beatW + Math.min(beatW * it.d, beatW) / 2 + 2;
      if (it.rest) {
        const y = y0 + (tun.length - 1) * gap / 2;
        s += `<g class="tn rest" data-i="${it.i}"><rect x="${x - 7}" y="${y - 9}" width="14" height="18" rx="4"/><text x="${x}" y="${y + 5.5}">–</text></g>`;
      } else if (it.chord) {
        let g = `<g class="tn" data-i="${it.i}">`;
        if (it.name && (it.i === 0 || events[it.i - 1].name !== it.name)) g += `<text class="cn" x="${x}" y="${y0 - 12}">${esc(chordLabel(it.name))}</text>`;
        it.chord.forEach(n => { const k = letters.indexOf(n.s); if (k < 0) return; const y = y0 + k * gap, w = n.f > 9 ? 20 : 13; g += `<rect x="${x - w / 2}" y="${y - 8}" width="${w}" height="16" rx="4"/><text x="${x}" y="${y + 5}">${n.f}</text>`; });
        s += g + '</g>';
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

/* ---------------- Dijagram akorda ---------------- */
function chordBox(name, frets, fing) {
  const nums = frets.map(f => f === 'x' ? null : +f), played = nums.filter(f => f != null && f > 0);
  const lo = played.length ? Math.min(...played) : 1, hi = played.length ? Math.max(...played) : 1;
  const base = hi <= 4 ? 1 : lo, ns = frets.length, nf = Math.max(4, hi - base + 1), big = !!fing;
  const W = big ? 108 : 84, x0 = 12, gap = (W - 30) / (ns - 1), y0 = 28, fh = big ? 19 : 14, H = y0 + nf * fh + 6, x1 = x0 + gap * (ns - 1);
  const dr = big ? 7.4 : 4.8;
  let s = `<svg class="cbox" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Akord ${esc(chordLabel(name))}"><text class="cbn" x="${(x0 + x1) / 2}" y="12">${esc(chordLabel(name))}</text>`;
  s += base === 1 ? `<line class="cbnut" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}"/>` : `<text class="cbf" x="${x1 + 5}" y="${y0 + fh * 0.75}">${base}</text>`;
  for (let k = 0; k <= nf; k++) s += `<line class="cbl" x1="${x0}" y1="${y0 + k * fh}" x2="${x1}" y2="${y0 + k * fh}"/>`;
  for (let j = 0; j < ns; j++) s += `<line class="cbl" x1="${x0 + j * gap}" y1="${y0}" x2="${x0 + j * gap}" y2="${y0 + nf * fh}"/>`;
  // barre: isti prst na istom pragu na više žica
  if (fing) {
    const bars = {};
    nums.forEach((f, j) => { if (f && fing[j] !== 'x') { const k = fing[j] + ':' + f; (bars[k] = bars[k] || []).push(j); } });
    Object.entries(bars).forEach(([k, js]) => { if (js.length < 2) return; const f = +k.split(':')[1], a = Math.min(...js), b = Math.max(...js), y = y0 + (f - base + 0.5) * fh;
      s += `<rect class="cbbar" x="${x0 + a * gap - dr}" y="${y - dr}" width="${(b - a) * gap + 2 * dr}" height="${2 * dr}" rx="${dr}"/>`; });
  }
  for (let j = 0; j < ns; j++) {
    const x = x0 + j * gap, f = nums[j];
    if (f == null) s += `<text class="cbx" x="${x}" y="${y0 - 5}">×</text>`;
    else if (f === 0) s += `<circle class="cbo" cx="${x}" cy="${y0 - 8}" r="3.2"/>`;
    else {
      const y = y0 + (f - base + 0.5) * fh;
      s += `<circle class="cbd" cx="${x}" cy="${y}" r="${dr}"/>`;
      if (fing && fing[j] !== 'x') s += `<text class="cbfn" x="${x}" y="${y + 3.8}">${fing[j]}</text>`;
    }
  }
  return s + '</svg>';
}

/* ---------------- Vrat (fretboard) ---------------- */
function makeFretboard(el, o) {
  const opt = Object.assign({ frets: INST().frets, orient: 'auto', compact: false, rowH: isGtr() ? 40 : 46, marks: () => [], onTap: null }, o);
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
    let s = `<svg viewBox="0 0 ${g.W} ${g.H}" width="${g.W}" height="${g.H}" role="img" aria-label="Vrat instrumenta">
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
    const nums = opt.compact ? [3, 5, 7, 9, 12, 15] : [1, 3, 5, 7, 9, 12, 15];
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
const BASS_UNITS = ['Prvi koraci', 'Ritam', 'Note na vratu', 'Ljestvice', 'Prvi grooveovi'];
const BASS_LESSONS = [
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
/* ---------------- Sadržaj: gitara (napredni – soliranje, inverzije, progresije) ----------------
   Zapis taba za gitaru: žice E A D G B e (e = visoka E). Akord: Ime[x-3-2-0-1-0] – pragovi od debele
   prema tankoj žici, x = ne svira. Trajanje i ponavljanje kao kod nota (":2", "*4"). */
const fit = src => { const b = parseTab(src).reduce((a, e) => a + e.d, 0), r = (4 - (b % 4)) % 4; return r ? src + ' ' + ({ 0.5: 'r:8', 1: 'r', 1.5: 'r r:8', 2: 'r:2', 2.5: 'r:2 r:8', 3: 'r:2 r', 3.5: 'r:2 r r:8' })[r] : src; };
const GTR_UNITS = ['Karta vrata', 'Pentatonika do kraja', 'Dur, mol i modusi', 'Akordi i obrati', 'Progresije i solo'];
const GTR_LESSONS = [
  { id: 1, u: 0, title: 'Note i oktave na cijelom vratu', short: 'Brzo pronađi bilo koji ton',
    body: `<p>Za soliranje moraš u sekundi znati gdje je <b>korijen</b> – ton oko kojeg se vrte ljestvica i akord. Note na <b>E i A žici</b> već poznaješ iz barre akorda: korijen E-oblika je na E žici, a A-oblika na A žici.</p>
      <p>Odatle ga prenosiš <b>oktavnim oblicima</b>: s E žice dvije žice više i dva praga dalje (na D žicu), s A žice isto tako na G žicu. Kad oblik prelazi na <b>{B} žicu</b>, pomakne se <b>prag više</b> – jer je {B} žica naštimana veliku tercu iznad G, a ne kvartu.</p>
      <p>Tako bilo koji ton nađeš na svih šest žica, u svakoj poziciji.</p>`,
    tips: ['Pravilo {B} žice vrijedi za sve oblike: ljestvice, akorde i oktave.', 'Izgovaraj imena nota naglas dok sviraš.'],
    ex: [
      { t: 'Oktave tona G', d: 'Isti ton u četiri oktavna oblika – primijeti pomak na {B} žici.', bpm: 70, n: 'E3:2 D5:2 | A10:2 G12:2 | D5:2 B8:2 | G12:2 e15:2' },
      { t: 'Svi A tonovi', d: 'Ton A na svakoj žici, od najdublje prema najvišoj.', bpm: 70, n: 'E5 A12 D7 G2 | G14 B10 e5 r' }
    ] },
  { id: 2, u: 0, title: 'CAGED: jedan akord, pet oblika', short: 'Karta vrata kroz poznate akorde',
    body: `<p>Otvoreni akordi <b>C, A, G, E i D</b> nisu samo pet akorda – to je pet <b>oblika</b> koje možeš pomicati po vratu, kao što već radiš s barre akordima (E- i A-oblik).</p>
      <p>Odsviraš li isti akord C redom u svih pet oblika, prođeš cijeli vrat: C-oblik u otvorenoj poziciji, A-oblik na 3. pragu, G-oblik oko 5., E-oblik na 8. i D-oblik na 10. pragu. Oblici se <b>preklapaju</b> – kraj jednoga je početak drugoga.</p>
      <p>Svaka pozicija pentatonike i dur ljestvice „sjedi” oko jednog od tih oblika. Zato je CAGED najbolja karta za soliranje.</p>`,
    tips: ['G-oblik visoko na vratu je težak za uhvatiti – dovoljno je odsvirati tri do četiri žice.', 'Na kartici <b>Vrat → Akordi</b> odaberi C dur i vidi kako se oblici spajaju.'],
    ex: [{ t: 'C dur u pet oblika', d: 'Polako, oblik po oblik. U svakom obliku pronađi korijen C.', bpm: 60,
      n: 'C[x-3-2-0-1-0]:2 C[x-3-5-5-5-3]:2 | C[8-7-5-5-5-8]:2 C[8-10-10-9-8-8]:2 | C[x-x-10-12-13-12]:2 C[x-3-5-5-5-3]:2 | C[x-3-2-0-1-0]:1' }] },
  { id: 3, u: 1, title: 'Pentatonika: 1. pozicija i fraziranje', short: 'Kutija koju znaš – ali muzikalno',
    body: `<p><b>A-mol pentatonika</b> (A C D E G) u 1. poziciji vjerojatno ti je poznata. Ovdje je cilj svirati je <b>muzikalno</b>: kratke fraze, pauze i završetak na <b>korijenu</b>.</p>
      <p>Korijeni u ovoj poziciji su na <b>E5, D7 i e5</b>. Fraza koja završi na njima zvuči „riješeno”.</p>
      <p>Fraza je kao rečenica: kreneš, kažeš nešto i staneš. Pauza je jednako važna kao note.</p>`,
    tips: ['Na osminkama trzaj izmjenično dolje–gore (alternate picking).', 'Snimi se – ritam fraze važniji je od brzine.'],
    ex: [
      { t: '1. pozicija u osminkama', d: 'Gore i dolje bez zastoja, izmjenično trzanje.', bpm: 80, n: 'E5:8 E8:8 A5:8 A7:8 D5:8 D7:8 G5:8 G7:8 | B5:8 B8:8 e5:8 e8:8 e5:8 B8:8 B5:8 G7:8 | G5:8 D7:8 D5:8 A7:8 A5:8 E8:8 E5' },
      { t: 'Klasična fraza', d: 'Silazna fraza koja završava na korijenu A.', bpm: 80, n: 'e8:8 e5:8 B8:8 B5:8 G7:8 G5:8 D7 | B5:8 G7:8 G5:8 D7:8 D5:2 | E8:8 E5:8 A7:8 A5:8 D7:8 D5:8 G7 | D7:1' }
    ] },
  { id: 4, u: 1, title: 'Pentatonika: 2. i 3. pozicija', short: 'Izađi iz kutije',
    body: `<p>Pentatonika ima <b>pet pozicija</b> koje se nastavljaju jedna na drugu i pokrivaju cijeli vrat. <b>2. pozicija</b> počinje na gornjoj noti 1. pozicije (E8), a <b>3. pozicija</b> na gornjoj noti 2. pozicije (E10).</p>
      <p>Korijen A je u 2. poziciji na <b>D7 i {B}10</b>, a u 3. na <b>A12 i {B}10</b>.</p>
      <p>Najkorisniji trik: <b>klizi</b> (slide) iz jedne pozicije u drugu po istoj žici. Tako solo putuje vratom umjesto da stoji na mjestu.</p>`,
    tips: ['Odsviraj frazu iz 1. pozicije pa je ponovi u 2. – iste note, nova boja.'],
    ex: [
      { t: '2. pozicija', d: 'Gore pa pauza.', bpm: 80, n: 'E8:8 E10:8 A7:8 A10:8 D7:8 D10:8 G7:8 G9:8 | B8:8 B10:8 e8:8 e10:8 r:2' },
      { t: '3. pozicija', d: 'Od najviše note prema dolje.', bpm: 80, n: 'e12:8 e10:8 B13:8 B10:8 G12:8 G9:8 D12:8 D10:8 | A12:8 A10:8 E12:8 E10:8 r:2' }
    ] },
  { id: 5, u: 1, title: 'Pentatonika: 4. i 5. pozicija', short: 'Cijeli vrat u jednoj ljestvici',
    body: `<p><b>4. pozicija</b> je oko 12.–15. praga, a <b>5. pozicija</b> ispod 1. – oko 3. praga (oktavu niže od 4.). Kad ih spojiš s ostalima, imaš A-mol pentatoniku od praznih žica do 15. praga.</p>
      <p>Vježba za cijeli vrat: na <b>jednoj žici</b> sviraj samo note ljestvice od najnižeg do najvišeg praga. Tako vidiš kako se pozicije slažu jedna na drugu.</p>`,
    tips: ['Na kartici <b>Vrat → Ljestvica</b> odaberi A i Mol pentatonika – vidjet ćeš svih pet pozicija odjednom.'],
    ex: [
      { t: '5. pozicija', d: 'Gore pa pauza.', bpm: 80, n: 'E3:8 E5:8 A3:8 A5:8 D2:8 D5:8 G2:8 G5:8 | B3:8 B5:8 e3:8 e5:8 r:2' },
      { t: 'Ljestvica uzduž G žice', d: 'Samo G žica, od 2. do 14. praga i natrag.', bpm: 80, n: 'G2:8 G5:8 G7:8 G9:8 G12:8 G14:8 G12:8 G9:8 | G7:8 G5:8 G2:8 r:8 r:2' }
    ] },
  { id: 6, u: 1, title: 'Blues ljestvica i blue nota', short: 'Jedna nota koja mijenja sve',
    body: `<p><b>Blues ljestvica</b> je mol pentatonika s dodanom <b>♭5</b> (u A: D# / E♭). Ta „blue nota” je napeta i zvuči dobro samo u prolazu – ne zadržavaj se na njoj.</p>
      <p>U 1. poziciji nalazi se na <b>A6</b> i <b>G8</b>. Druga blues tajna: molsku tercu (C) lagano povuci (bend) prema velikoj terci – to je zvuk bluesa.</p>`,
    tips: ['Blue nota uvijek ide dalje – na E ili na D.'],
    ex: [
      { t: 'Blues ljestvica, 1. pozicija', d: 'Šest nota u oktavi umjesto pet.', bpm: 80, n: 'E5:8 E8:8 A5:8 A6:8 A7:8 D5:8 D7:8 r:8 | G5:8 G7:8 G8:8 B5:8 B8:8 e5:8 e8:8 r:8' },
      { t: 'Blues fraza', d: 'Prolaz kroz blue notu i završetak na korijenu.', bpm: 80, n: 'G7:8 G8:8 G7:8 G5:8 D7 r | A5:8 A6:8 A7:8 E8:8 E5:2' }
    ] },
  { id: 7, u: 2, title: 'Dur ljestvica: 3 note po žici', short: 'Brži i ravnomjerniji prsti',
    body: `<p>Za brže fraze najbolji je raspored <b>tri note po žici</b>: ruka se pomiče ravnomjerno, a trzanje je pravilno.</p>
      <p><b>G-dur</b> od E žice na 3. pragu: G A {B} | C D E | F# G A | {B} C D | E F# G | A {B} C. Pazi na <b>{B} žicu</b> – ondje se oblik pomakne prag više.</p>
      <p>Dur ljestvica je temelj svih modusa koji dolaze: svaki modus je ista ljestvica s drugim središtem.</p>`,
    tips: ['Počni sporo s metronomom i diži tempo po 5 BPM.', 'Uključi snimanje i provjeri jesu li sve osminke jednake.'],
    ex: [{ t: 'G-dur, 3 note po žici', d: 'Dvije oktave gore u osminkama, pa natrag.', bpm: 70,
      n: fit('E3:8 E5:8 E7:8 A3:8 A5:8 A7:8 D4:8 D5:8 | D7:8 G4:8 G5:8 G7:8 B5:8 B7:8 B8:8 e5:8 | e7:8 e8:8 e7:8 e5:8 B8:8 B7:8 B5:8 G7:8 | G5:8 G4:8 D7:8 D5:8 D4:8 A7:8 A5:8 A3:8 | E7:8 E5:8 E3:2') }] },
  { id: 8, u: 2, title: 'Prirodni mol i relativni odnos', short: 'Iste note, drugo središte',
    body: `<p><b>E-mol</b> ima iste note kao G-dur – to su <b>relativne</b> ljestvice. Razlika je samo u tome koji ton osjećaš kao „dom”.</p>
      <p>Svaki dur ima relativni mol tri polutona niže (G → E, C → A). Kad soliraš u molu, misli: ista dur ljestvica, ali fraze završavaju na molskom korijenu.</p>
      <p>Mol pentatonika je prirodni mol bez 2. i 6. stupnja – zato se savršeno uklapa.</p>`,
    tips: ['Korijen E je ovdje na A7, G9 i e12 – na njima završavaj fraze.'],
    ex: [{ t: 'E-mol od A žice', d: 'Tri note po žici, gore i dolje.', bpm: 70,
      n: 'A7:8 A9:8 A10:8 D7:8 D9:8 D10:8 G7:8 G9:8 | G11:8 B8:8 B10:8 B12:8 e8:8 e10:8 e12 | e10:8 e8:8 B12:8 B10:8 B8:8 G11:8 G9:8 G7:8 | D10:8 D9:8 D7:8 A10:8 A9:8 A7:8 r' }] },
  { id: 9, u: 2, title: 'Dorski modus', short: 'Mol s dozom svjetla',
    body: `<p><b>Dorski</b> je mol s <b>velikom sekstom</b>. A-dorski: A {B} C D E <b>F#</b> G – iste note kao G-dur, ali s A kao središtem.</p>
      <p>Zvuči „funky” i manje tužno od prirodnog mola – Santana, Pink Floyd, mnogo funka. Koristi ga na molskim akordima koji dugo traju ili na progresiji <b>Am7 – D7</b>.</p>
      <p>Najbrži put do njega: A-mol pentatonika plus dvije note, {B} i <b>F#</b>.</p>`,
    tips: ['Isprobaj u <b>Vježbe → Pratnja → Dorski vamp</b>.'],
    ex: [
      { t: 'A-dorski, 3 note po žici', d: 'Dvije oktave gore i dolje.', bpm: 70, n: 'E5:8 E7:8 E8:8 A5:8 A7:8 A9:8 D5:8 D7:8 | D9:8 G5:8 G7:8 G9:8 B7:8 B8:8 B10:8 e7:8 | e8:8 e10:8 e8:8 e7:8 B10:8 B8:8 B7:8 G9:8 | G7:8 G5:8 D9:8 D7:8 D5:8 A9:8 A7:8 A5:8 | E8:8 E7:8 E5:2 r' },
      { t: 'Dorski lick', d: 'Ističe F# – notu po kojoj se dorski prepoznaje.', bpm: 80, n: 'A7:8 A9:8 D7 D5:8 A9:8 A7 | E8:8 E5:8 A9:8 A7:8 E5:2' }
    ] },
  { id: 10, u: 2, title: 'Miksolidijski modus', short: 'Zvuk rocka i dominantnog akorda',
    body: `<p><b>Miksolidijski</b> je dur s <b>malom septimom</b>. A-miksolidijski: A {B} <b>C#</b> D E F# <b>G</b>. Savršeno pristaje uz dominantne akorde (A7) i rock progresije poput <b>A – G – D – A</b>.</p>
      <p>U bluesu ga miješaj s mol pentatonikom: mala terca (C) daje napetost, velika terca (C#) razrješenje.</p>`,
    tips: ['Isprobaj u <b>Vježbe → Pratnja → Miksolidijski vamp</b>.'],
    ex: [
      { t: 'A-miksolidijski', d: 'Dvije oktave gore i dolje.', bpm: 70, n: 'E5:8 E7:8 E9:8 A5:8 A7:8 A9:8 D5:8 D7:8 | D9:8 G6:8 G7:8 G9:8 B7:8 B8:8 B10:8 e7:8 | e9:8 e10:8 e9:8 e7:8 B10:8 B8:8 B7:8 G9:8 | G7:8 G6:8 D9:8 D7:8 D5:8 A9:8 A7:8 A5:8 | E9:8 E7:8 E5:2 r' },
      { t: 'Mala ili velika terca?', d: 'C prema C# – napetost i razrješenje.', bpm: 80, n: 'G5:8 G6:8 D7 G5:8 G6:8 G7 | B5:8 G7:8 G6:8 D7:8 D7:2' }
    ] },
  { id: 11, u: 3, title: 'Trozvuci na G-{B}-e žicama', short: 'Akordi na tri žice, tri položaja',
    body: `<p>Puni barre akordi u bendu često smetaju. <b>Trozvuci na tri najtanje žice</b> zvuče čisto i ostavljaju prostor basu i ostalim instrumentima.</p>
      <p>Svaki trozvuk (npr. C: C E G) ima tri rasporeda: <b>temeljni položaj</b> (korijen dolje), <b>1. obrat</b> (terca dolje) i <b>2. obrat</b> (kvinta dolje). Na istim trima žicama ta tri oblika slijede jedan za drugim uz vrat.</p>
      <p>Najveća vrijednost: između akorda prelaziš s minimalnim pomakom prstiju – to je <b>vođenje glasova</b>.</p>`,
    tips: ['Na kartici <b>Vrat → Akordi</b> vidiš sve tonove akorda označene brojevima 1, 3 i 5.'],
    ex: [
      { t: 'C dur – svi položaji', d: '2. obrat, temeljni položaj, 1. obrat i 2. obrat oktavu više.', bpm: 60, n: 'C[x-x-x-0-1-0]:2 C[x-x-x-5-5-3]:2 | C[x-x-x-9-8-8]:2 C[x-x-x-12-13-12]:2' },
      { t: 'C – F – G – C uz minimalni pomak', d: 'Ruka ostaje oko 5. praga.', bpm: 70, n: 'C[x-x-x-5-5-3]*2 F[x-x-x-5-6-5]*2 | G[x-x-x-4-3-3]*2 C[x-x-x-5-5-3]*2' }
    ] },
  { id: 12, u: 3, title: 'Trozvuci na D-G-{B} i molski obrati', short: 'Druga grupa žica, molski akordi',
    body: `<p>Isti princip na <b>D, G i {B} žici</b> daje toplije akorde iz sredine. Molski trozvuk ima <b>malu tercu</b> – na vratu je to jedan prag niže od dura.</p>
      <p><b>A-mol</b> (A C E) u četiri oblika: 2. obrat oko 2. praga, temeljni oko 5., 1. obrat oko 9. i 2. obrat oktavu više oko 13. praga.</p>
      <p>Progresija <b>Am – Dm – Em – Am</b> ovdje se svira gotovo na mjestu.</p>`,
    tips: ['Odsviraj svaki obrat i poslušaj koji ton je najviši – to je melodija akorda.'],
    ex: [
      { t: 'A-mol uz vrat', d: 'Isti akord u četiri oblika.', bpm: 60, n: 'Am[x-x-2-2-1-x]:2 Am[x-x-7-5-5-x]:2 | Am[x-x-10-9-10-x]:2 Am[x-x-14-14-13-x]:2' },
      { t: 'Am – Dm – Em – Am', d: 'Minimalni pomak između akorda.', bpm: 70, n: 'Am[x-x-7-5-5-x]*2 Dm[x-x-7-7-6-x]*2 | Em[x-x-5-4-5-x]*2 Am[x-x-7-5-5-x]*2' }
    ] },
  { id: 13, u: 3, title: 'Septakordi drop-2', short: 'maj7, 7, m7 i m7♭5 na četiri žice',
    body: `<p><b>Drop-2</b> akordi su septakordi na četiri susjedne žice – standard jazz, soul i funk gitare. Ovdje su na žicama <b>D-G-{B}-e</b>, s korijenom na D žici (10. prag = C).</p>
      <p>Između četiri vrste mijenja se samo jedan prst: <b>Cmaj7 → C7</b> (septima pola tona niže) → <b>Cm7</b> (i terca niže) → <b>Cm7♭5</b> (i kvinta niže).</p>
      <p>Tako točno čuješ koji ton akordu daje boju.</p>`,
    tips: ['Isti oblici pomaknuti na 5. prag daju G akorde, na 12. prag D akorde.'],
    ex: [{ t: 'Četiri boje akorda C', d: 'Prati koji se prst pomiče.', bpm: 60, n: 'Cmaj7[x-x-10-12-12-12]:2 C7[x-x-10-12-11-12]:2 | Cm7[x-x-10-12-11-11]:2 Cm7b5[x-x-10-11-11-11]:2' }] },
  { id: 14, u: 4, title: 'I – vi – IV – V s obratima', short: 'Pop progresija bez skakanja',
    body: `<p>Najpoznatija progresija: <b>I – vi – IV – V</b>. U G-duru to je <b>G – Em – C – D</b>. S otvorenim akordima ruka skače, a s <b>trozvucima na G-{B}-e</b> ostaje oko 2.–5. praga.</p>
      <p>Druga vježba je ista progresija kao <b>arpeggio</b> – tonovi akorda jedan po jedan. Arpeggia su most između akorda i sola: kad soliraš, ciljaj tonove akorda koji upravo svira.</p>`,
    tips: ['U Pratnji odaberi I–vi–IV–V i improviziraj samo tonovima akorda.'],
    ex: [
      { t: 'G – Em – C – D trozvucima', d: 'Četiri udarca po taktu.', bpm: 80, n: 'G[x-x-x-4-3-3]*4 | Em[x-x-x-4-5-3]*4 | C[x-x-x-5-5-3]*4 | D[x-x-x-2-3-2]*4' },
      { t: 'Arpeggio progresije', d: 'Tonovi akorda na istim žicama.', bpm: 80, n: 'G4:8 B3:8 e3:8 B3:8 G4:8 B3:8 e3 | G4:8 B5:8 e3:8 B5:8 G4:8 B5:8 e3 | G5:8 B5:8 e3:8 B5:8 G5:8 B5:8 e3 | G2:8 B3:8 e2:8 B3:8 G2:8 B3:8 e2' }
    ] },
  { id: 15, u: 4, title: 'ii – V – I u duru', short: 'Srce jazza i soula',
    body: `<p><b>ii – V – I</b> u C-duru: <b>Dm7 – G7 – Cmaj7</b>. Tri septakorda, a glasovi se pomiču minimalno: septima jednoga akorda padne pola tona u tercu sljedećeg.</p>
      <p>Za solo sviraj <b>arpeggio</b> svakog akorda dok on traje. Tako solo prati harmoniju umjesto da samo ide gore-dolje po ljestvici.</p>`,
    tips: ['U Pratnji odaberi ii–V–I i pokušaj na svakoj promjeni pogoditi tercu novog akorda.'],
    ex: [
      { t: 'Dm7 – G7 – Cmaj7', d: 'Akordi oko 3.–5. praga.', bpm: 70, n: 'Dm7[x-5-7-5-6-x]:1 | G7[3-x-3-4-3-x]:1 | Cmaj7[x-3-5-4-5-x]:1 | Cmaj7[x-3-5-4-5-x]:1' },
      { t: 'Arpeggia ii – V – I', d: 'Gore i dolje po tonovima svakog akorda.', bpm: 70, n: 'A5:8 D3:8 D7:8 G5:8 D7:8 D3:8 A5 | E3:8 A2:8 A5:8 D3:8 A5:8 A2:8 E3 | A3:8 D2:8 D5:8 G4:8 D5:8 D2:8 A3 | A3:1' }
    ] },
  { id: 16, u: 4, title: 'Molski ii – V – i i harmonijski mol', short: 'Napetost koja traži razrješenje',
    body: `<p>U molu je ii – V – i: <b>{B}m7♭5 – E7 – Am</b>. E7 sadrži <b>G#</b> – ton kojeg nema u prirodnom A-molu. Zato preko njega sviraš <b>harmonijski mol</b>: A {B} C D E F <b>G#</b>.</p>
      <p>Skok F → G# (tri polutona) daje ovoj ljestvici prepoznatljiv „orijentalni” zvuk – od flamenca do neoklasičnog metala.</p>`,
    tips: ['Preko Am sviraj prirodni mol, a preko E7 prebaci na G#.'],
    ex: [
      { t: '{B}m7♭5 – E7 – Am', d: 'Po jedan akord u taktu.', bpm: 70, n: 'Bm7b5[x-2-3-2-3-x]:1 | E7[0-2-0-1-0-0]:1 | Am[x-0-2-2-1-0]:1 | Am[x-0-2-2-1-0]:1' },
      { t: 'A harmonijski mol', d: '5. pozicija – pazi na G# (D6 i e4).', bpm: 70, n: 'E5:8 E7:8 E8:8 A5:8 A7:8 A8:8 D6:8 D7:8 | G4:8 G5:8 G7:8 B5:8 B6:8 e4:8 e5 | e4:8 B6:8 B5:8 G7:8 G5:8 G4:8 D7:8 D6:8 | A8:8 A7:8 A5:8 E8:8 E7:8 E5:8 r' }
    ] },
  { id: 17, u: 4, title: 'Blues u A: akordi i solo', short: 'Sve zajedno – pravi solo',
    body: `<p><b>Blues od 12 taktova</b> sa septakordima: <b>A7</b> (4 takta) – <b>D7</b> (2) – <b>A7</b> (2) – <b>E7</b> – <b>D7</b> – <b>A7</b> – <b>E7</b>.</p>
      <p>Za solo kombiniraj <b>A blues ljestvicu</b> (napetost) i <b>miksolidijski</b> (C# na A7, F# na D7). Ciljaj <b>tercu</b> svakog akorda kad se akord promijeni – to je razlika između „sviranja ljestvice” i pravog bluesa.</p>
      <p>Na kraju uključi <b>Vježbe → Pratnja → Blues</b> i improviziraj.</p>`,
    tips: ['Manje je više: tri dobro odsvirane note bolje su od trideset brzih.'],
    ex: [
      { t: 'Blues pratnja', d: 'Dva udarca po taktu, barre septakordi.', bpm: 90, n: 'A7[5-7-5-6-5-5]:2*8 | D7[x-5-7-5-7-5]:2*4 | A7[5-7-5-6-5-5]:2*4 | E7[0-2-0-1-0-0]:2*2 | D7[x-5-7-5-7-5]:2*2 | A7[5-7-5-6-5-5]:2*2 | E7[0-2-0-1-0-0]:2*2' },
      { t: 'Blues solo fraza', d: 'Pentatonika + C# na A7, pa F# na D7.', bpm: 90, n: 'G5:8 G6:8 D7 r B5:8 e5:8 | B8:8 B5:8 G7:8 G6:8 D7:2 | B7:8 B5:8 G7:8 G5:8 B7 r | D7:1' }
    ] }
];
const GTR_GOALS = {
  1: ['Pronaći ćeš bilo koji ton na svih šest žica.', 'Naučit ćeš oktavne oblike i pravilo {B} žice.', 'Brzo ćeš nalaziti korijen za solo.'],
  2: ['Upoznat ćeš pet CAGED oblika.', 'Odsvirat ćeš akord C na pet mjesta uz vrat.', 'Vidjet ćeš kako oblici povezuju cijeli vrat.'],
  3: ['Ponovit ćeš 1. poziciju pentatonike u osminkama.', 'Naučit ćeš gdje su korijeni u poziciji.', 'Odsvirat ćeš frazu koja završava na korijenu.'],
  4: ['Naučit ćeš 2. i 3. poziciju pentatonike.', 'Spojit ćeš pozicije klizanjem.', 'Izaći ćeš iz „kutije”.'],
  5: ['Naučit ćeš 4. i 5. poziciju.', 'Povezat ćeš pentatoniku na cijelom vratu.', 'Svirat ćeš ljestvicu uzduž jedne žice.'],
  6: ['Dodat ćeš blue notu pentatonici.', 'Naučit ćeš gdje je ♭5 u 1. poziciji.', 'Odsvirat ćeš blues frazu.'],
  7: ['Naučit ćeš raspored tri note po žici.', 'Odsvirat ćeš G-dur kroz dvije oktave.', 'Postavit ćeš temelj za moduse.'],
  8: ['Shvatit ćeš odnos dura i relativnog mola.', 'Odsvirat ćeš E-mol s tri note po žici.', 'Osjetit ćeš novo tonalno središte.'],
  9: ['Upoznat ćeš zvuk dorskog modusa.', 'Odsvirat ćeš A-dorski kroz dvije oktave.', 'Odsvirat ćeš lick koji ističe veliku sekstu.'],
  10: ['Upoznat ćeš miksolidijski modus.', 'Odsvirat ćeš A-miksolidijski.', 'Naučit ćeš igru male i velike terce u bluesu.'],
  11: ['Naučit ćeš trozvuke na G-{B}-e žicama.', 'Upoznat ćeš temeljni položaj i obrate.', 'Svirat ćeš C – F – G – C uz minimalni pomak.'],
  12: ['Prenijet ćeš trozvuke na D-G-{B} žice.', 'Naučit ćeš molske obrate.', 'Svirat ćeš Am – Dm – Em – Am na jednom mjestu.'],
  13: ['Naučit ćeš drop-2 septakorde.', 'Čut ćeš razliku između maj7, 7, m7 i m7♭5.', 'Vidjet ćeš koji ton mijenja boju akorda.'],
  14: ['Svirat ćeš I – vi – IV – V trozvucima.', 'Odsvirat ćeš progresiju kao arpeggio.', 'Naučit ćeš ciljati tonove akorda u solu.'],
  15: ['Upoznat ćeš progresiju ii – V – I.', 'Svirat ćeš septakorde s vođenjem glasova.', 'Odsvirat ćeš arpeggio svakog akorda.'],
  16: ['Upoznat ćeš molski ii – V – i.', 'Naučit ćeš harmonijski mol.', 'Čut ćeš zašto E7 traži G#.'],
  17: ['Svirat ćeš blues od 12 taktova sa septakordima.', 'Spojit ćeš blues ljestvicu i miksolidijski.', 'Improvizirat ćeš uz pratnju.']
};

const fmt = h => h.replaceAll('{B}', nn(11));

/* ---------------- Usmjeravanje ---------------- */
let cleanup = null;
function setInst(k) {
  if (!INSTRUMENTS.includes(k)) return;
  voice.stop(); R.inst = k; bind(); save(); paintHeader();
  toast(k === 'hyper' ? 'Hiper gitara – akordi preko vrata' : k === 'guitar' ? 'Gitara – napredni program' : 'Bas – program za početnike');
  const home = k === 'hyper' ? 'akordi' : 'lekcije';
  if (location.hash === '#' + home) route(); else location.hash = home;
}
function paintHeader() {
  document.body.classList.toggle('gtr', isGtr());
  document.body.classList.toggle('hyper', isHyper());
  const b = $('#btnInst'); if (!b) return;
  $('span', b).textContent = R.inst ? (isHyper() ? 'Hiper' : INST().name) : 'Instrument';
  b.setAttribute('aria-label', 'Instrument: ' + (R.inst ? INST().name : 'nije odabran') + ' – promijeni');
}
function viewPicker(v) {
  v.innerHTML = `
    <section class="picker">
      <h1>Što sviraš?</h1>
      <p class="hint">Odaberi instrument. Kasnije ga mijenjaš jednim dodirom u gornjoj traci, a napredak se pamti posebno za svaki.</p>
      <button class="pick ${R.inst === 'bass' ? 'cur' : ''}" data-k="bass">
        <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="27" y="4" width="10" height="34" rx="2" fill="#4a2b1f"/><path d="M20 36c-8 4-10 14-4 20 5 5 14 5 19 1 4 3 11 2 13-4 2-7-4-12-9-12l-3-6z" fill="#ff5a36"/><path d="M29 4v48M32 4v48M35 4v48" stroke="#ddd7ca" stroke-width="1.2"/><rect x="25" y="40" width="14" height="4" rx="1" fill="#111316"/></svg>
        <span><b>Bas</b><small>Za početnike · 14 lekcija – od prvih nota do bluesa</small></span>
      </button>
      <button class="pick ${R.inst === 'guitar' ? 'cur' : ''}" data-k="guitar">
        <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="28" y="2" width="8" height="34" rx="2" fill="#4a2b1f"/><path d="M18 38c-6 4-7 13-2 18 5 5 14 6 20 2 6 4 14 1 15-6 1-6-4-10-8-10l-3-5c-5 3-15 3-22 1z" fill="#2a64c9"/><circle cx="32" cy="46" r="4" fill="#111316"/><path d="M29.5 2v52M31 2v52M32.5 2v52M34 2v52" stroke="#ddd7ca" stroke-width=".8"/></svg>
        <span><b>Gitara</b><small>Za napredne · 17 lekcija – ljestvice za soliranje, obrati, progresije i pratnja za improvizaciju</small></span>
      </button>
      <button class="pick ${R.inst === 'hyper' ? 'cur' : ''}" data-k="hyper">
        <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="8" width="48" height="48" rx="10" fill="#1d1410"/><g stroke="#ddd7ca" stroke-width="1.3"><path d="M16 16v32M22.4 16v32M28.8 16v32M35.2 16v32M41.6 16v32M48 16v32"/></g><g stroke="#c9ccd1" stroke-width="2"><path d="M16 16h32M16 26.7h32M16 37.3h32"/></g><circle cx="22.4" cy="21.3" r="4.2" fill="#ff5a36"/><circle cx="35.2" cy="32" r="4.2" fill="#f0b429"/><circle cx="41.6" cy="32" r="4.2" fill="#2a64c9"/><circle cx="28.8" cy="42.7" r="4.2" fill="#3fcf8a"/></svg>
        <span><b>Hiper gitara</b><small>Akordi preko cijelog vrata · jazz i soul boje s prstima, obrati, šetnje uz metronom, tonaliteti i ljestvice</small></span>
      </button>
    </section>`;
  $('.picker', v).addEventListener('click', e => { const b = e.target.closest('.pick'); if (b) setInst(b.dataset.k); });
}
const ROUTES = { lekcije: viewLessons, akordi: viewChords, obrati: viewInversions, vrat: viewFretboard, metronom: viewMetronome, stimer: viewTuner, vjezbe: viewPractice };
function route() {
  voice.stop(); if (chatClose) chatClose(); stopAllPlayback = () => {};
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  let h = location.hash.slice(1) || 'lekcije';
  if (!R.inst) h = 'instrument';
  else if (isHyper() && (h === 'lekcije' || /^lekcija-/.test(h))) h = 'akordi';
  else if (!isHyper() && h === 'akordi') h = 'lekcije';
  const v = $('#view'); v.innerHTML = '';
  let tab = 'lekcije', res;
  const m = h.match(/^lekcija-(\d+)$/);
  if (h === 'instrument') { res = viewPicker(v); tab = ''; }
  else if (m) res = viewLesson(v, +m[1]);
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
  const lead = (done === 0 ? `Dobrodošao u SharkGuitars!` : next ? 'Nastavi gdje si stao' : 'Sve lekcije su savladane – svaka čast!') + ` · ${INST().name}, ${INST().level}`;
  v.innerHTML = `
    <section class="hero">
      <p class="lead">${lead}</p>
      <h1>${esc(target.title)}</h1>
      <p>Lekcija ${target.id} · ${esc(target.short)}</p>
      <a class="btn primary" href="#lekcija-${target.id}">${done === 0 ? 'Kreni s prvom lekcijom' : next ? 'Nastavi lekciju' : 'Ponovi zadnju lekciju'}</a>
      ${heroNeck()}
    </section>
    <div class="stats">
      <div><b>${streak()}</b><span>dana zaredom</span></div>
      <div><b>${done}/${LESSONS.length}</b><span>lekcija</span></div>
      <div><b>${acc}</b><span>točnost nota</span></div>
    </div>
    <section class="coach home-coach" id="homeCoach" hidden>
      <div class="coach-top">${AVATAR}<div><b>Imaš pitanje?</b><p>Instruktor ti objašnjava sve o ${INST().loc} – tehniku, ${isGtr() ? 'ljestvice, soliranje' : 'ritam'} i vježbanje.</p></div></div>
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
  const ys = isGtr() ? [12, 29, 46, 63, 80, 97] : [18, 43, 68, 93], ws = isGtr() ? [0.9, 1.1, 1.4, 1.8, 2.2, 2.6] : [1.4, 2, 2.7, 3.4];
  ys.forEach((y, i) => { s += `<line x1="0" y1="${y}" x2="400" y2="${y}" stroke="#ddd7ca" stroke-width="${ws[i]}"/>`; });
  const vy = ys[ys.length - 2], vw = ws[ws.length - 2];
  s += `<line class="vib" x1="0" y1="${vy}" x2="400" y2="${vy}" stroke="#fff" stroke-opacity=".55" stroke-width="${vw}"/>`;
  s += `<circle cx="104" cy="${vy}" r="${isGtr() ? 9 : 11}" fill="#ff5a36" stroke="#fff" stroke-width="2"/></svg>`;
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
        <div class="chordboxes"></div>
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
    events.forEach(ev => evNotes(ev).forEach(n => { const key = n.s + n.f; if (!seen.has(key)) { seen.add(key); used.push(n); } }));
    const boxes = $('.chordboxes', el), shapes = new Map();
    events.forEach(ev => { if (ev.chord) { const key = ev.name + ev.frets.join('-'); if (!shapes.has(key)) shapes.set(key, ev); } });
    if (shapes.size) boxes.innerHTML = [...shapes.values()].map(ev => chordBox(ev.name, ev.frets)).join(''); else boxes.remove();
    let on = -1;
    const fb = makeFretboard($('.mini-fb', el), {
      orient: 'h', compact: true,
      marks: () => {
        const cu = on >= 0 ? evNotes(events[on]) : [];
        return used.map(p => {
          const isOn = cu.some(c => c.s === p.s && c.f === p.f);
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


/* ---------------- Najbliži oblik akorda oko dodirnutog korijena ----------------
   Korijen je najniži ton; na višim žicama traže se tonovi akorda unutar 4 praga (najviše jedna
   prigušena žica u sredini). Obavezni su svi tonovi osim čiste kvinte. Prsti se biraju pretragom:
   viši prag = viši prst, isti prst na više žica samo na istom pragu (barre), bez nemogućih istezanja. */
function autoFingers(f6) {
  const notes = f6.map((f, si) => (f === 'x' || f === 0) ? null : { si, f }).filter(Boolean);
  if (!notes.length) return f6.map(() => 'x');
  if (notes.length > 6) return null;
  const lo = Math.min(...notes.map(n => n.f));
  let best = null; const g = [];
  const ok = () => {
    for (let i = 0; i < notes.length; i++) for (let j = 0; j < notes.length; j++) {
      const a = notes[i], b = notes[j], ga = g[i], gb = g[j];
      if (a.f < b.f && ga >= gb) return false;                    // viši prag – viši prst
      if (ga === gb && a.f !== b.f) return false;                 // isti prst samo na istom pragu
      if (a.f === b.f && a.si < b.si && ga > gb) return false;    // na istom pragu deblja žica nižim prstom
    }
    // barre: između žica istog prsta ne smije biti prazna žica, a za prste 2–4 ni drugi prst
    for (let k = 1; k <= 4; k++) {
      const idx = notes.map((n, i) => g[i] === k ? n.si : -1).filter(x => x >= 0); if (idx.length < 2) continue;
      for (let si = Math.min(...idx) + 1; si < Math.max(...idx); si++) {
        if (f6[si] === 0) return false;
        if (k > 1) { const ni = notes.findIndex(n => n.si === si); if (ni < 0 || g[ni] !== k) return false; }
      }
    }
    return true;
  };
  const cost = () => {
    let c = 0; const used = new Set(g);
    for (let k = 1; k <= 4; k++) { const m = g.filter(x => x === k).length; if (m > 1) c += (k === 1 ? 0.12 : 0.6) * (m - 1); }   // barre kažiprstom je prirodan, ostalim prstima manje
    notes.forEach((n, i) => { const want = n.f - lo + 1; c += Math.abs(g[i] - want) * 0.5; });
    if (!g.includes(1)) c += 1.5;
    return c;
  };
  const rec = i => {
    if (i === notes.length) { if (ok()) { const c = cost(); if (!best || c < best.c) best = { c, g: g.slice() }; } return; }
    for (let k = 1; k <= 4; k++) { g[i] = k; rec(i + 1); }
  };
  rec(0);
  if (!best) return null;
  const out = f6.map(() => 'x'); notes.forEach((n, i) => { out[n.si] = best.g[i]; });
  return out;
}
function nearestShape(root, iv, si0, f0) {
  const tun = TUNING(), ns = tun.length, rel = m => ((m - root) % 12 + 12) % 12;
  const req = iv.filter(i => i !== 0 && i !== 7);
  const cands = [], cur = [f0];
  const opts = si => { const o = []; for (let f = Math.max(0, f0 - 3); f <= Math.min(15, f0 + 3); f++) if (iv.includes(rel(tun[si] + f)) && (f > 0 || f0 <= 4)) o.push(f); o.push('x'); return o; };
  const consider = () => {
    let last = cur.length - 1; while (last > 0 && cur[last] === 'x') last--;
    const sh = cur.slice(0, last + 1);
    if (sh.filter(f => f !== 'x').length < 3 || sh.length !== cur.length) return;
    if (sh.filter(f => f === 'x').length > 1) return;                         // najviše jedna prigušena žica u sredini
    const pressed = sh.filter(f => f !== 'x' && f > 0), span = pressed.length ? Math.max(...pressed) - Math.min(...pressed) : 0;
    if (span > 3) return;
    const rels = sh.filter(f => f !== 'x').map((f, j, arr) => null);
    const rr = []; sh.forEach((f, j) => { if (f !== 'x') rr.push(rel(tun[si0 + j] + f)); });
    if (req.some(r => !rr.includes(r))) return;
    const f6 = tun.map((_, si) => si < si0 || si >= si0 + sh.length ? 'x' : sh[si - si0]);
    const dup = rr.length - new Set(rr).size, minP = pressed.length ? Math.min(...pressed) : f0;
    const score = rr.length * 1.2 + (rr.includes(7) ? 0.8 : 0) - span * 0.4 - dup * 0.7
      - (sh.includes('x') ? 0.8 : 0) - Math.max(0, f0 - minP) * 0.6 - (sh.includes(0) && f0 > 0 ? 0.5 : 0);
    cands.push({ score, f6, rr });
  };
  const dfs = si => {
    consider();
    if (si >= ns) return;
    for (const f of opts(si)) { cur.push(f); dfs(si + 1); cur.pop(); }
  };
  dfs(si0 + 1);
  cands.sort((a, b) => b.score - a.score);
  for (const c of cands) {
    const fing = autoFingers(c.f6);
    if (fing) return { score: c.score, frets6: c.f6, fing6: fing.map((g, i) => c.f6[i] === 0 ? 'x' : g), rels: c.rr };
  }
  return null;
}

/* ---------------- Pogled: vrat ---------------- */
function viewFretboard(v) {
  const st = S.fb;
  v.innerHTML = `
    <h1 class="vh">Vrat</h1>
    <div class="seg wide" id="fbMode" role="group" aria-label="Prikaz">
      <button data-v="tap">Dodir</button><button data-v="all">Note</button><button data-v="scale">Ljestvica</button><button data-v="chord">Akordi</button>
    </div>
    <div class="scale-opts" id="scaleOpts">
      <label>Tonika<select id="sRoot">${NAMES.map((_, i) => `<option value="${i}">${esc(nn(i + 60))}</option>`).join('')}</select></label>
      <label id="sTypeL">Ljestvica<select id="sType">${Object.entries(SCALES).map(([k, s]) => `<option value="${k}">${esc(s.n)}</option>`).join('')}</select></label>
      <label id="sQualL">Akord<select id="sQual">${Object.entries(QUALS).map(([k, q]) => `<option value="${k}">${esc(q.n)}</option>`).join('')}</select></label>
      <button class="btn" id="sPlay">${ICON.play}<span>Sviraj ljestvicu</span></button>
      <button class="btn" id="sShapes" hidden aria-pressed="false">Pokaži oblike</button>
    </div>
    <div class="scale-notes" id="sNotes"></div>
    <p class="fb-info" id="fbInfo">Dodirni bilo koji prag i poslušaj ton.</p>
    <div class="shape-box" id="shapeBox" hidden></div>
    <div class="fb" id="fb"></div>`;
  const info = $('#fbInfo', v);
  let hit = null, playing = null, timers = [], clock = null, shapeMode = false, shape = null;
  const box = $('#shapeBox', v);
  const chordName = () => nn(st.root + 60) + (QSUF[st.qual] != null ? QSUF[st.qual] : st.qual);
  const showShape = sh => {
    shape = sh;
    if (!sh) { box.hidden = true; box.innerHTML = ''; return; }
    const tun = TUNING(), opens = sh.frets6.map((f, si) => f === 0 ? strName(si) : null).filter(Boolean);
    const tones = sh.frets6.map((f, si) => f === 'x' ? null : `${nn(tun[si] + f)} (${qLabel(st.qual, ((tun[si] + f - st.root) % 12 + 12) % 12)})`).filter(Boolean);
    box.hidden = false;
    box.innerHTML = `${chordBox(chordName(), sh.frets6, sh.fing6)}
      <div><b>${esc(chordName())}</b> <span class="en">(${esc(sh.frets6.join('-'))})</span>
      <p>Tonovi od debele prema tankoj žici: ${tones.map(esc).join(' · ')}.</p>
      <p>Prsti: ${esc(fingerText(sh.frets6, sh.fing6))}${opens.length ? ' ' + esc((opens.length === 1 ? 'Žica ' + opens[0] + ' svira prazna.' : 'Žice ' + opens.join(' i ') + ' sviraju prazne.')) : ''}</p>
      <button class="btn" id="shAgain">${ICON.play}<span>Odsviraj opet</span></button></div>`;
    const play = () => { if (audio()) strum(sh.frets6.map((f, si) => f === 'x' ? null : { m: tun[si] + f, key: 's' + si }).filter(Boolean), ctx.currentTime + 0.03, 2, 0.5, 'gtr'); };
    $('#shAgain', box).addEventListener('click', play);
    play();
  };
  if (!SCALES[st.scale]) st.scale = 'molpent';
  if (!QUALS[st.qual]) st.qual = '';
  const scalePcs = () => SCALES[st.scale].iv.map(i => (st.root + i) % 12);
  const chordIv = () => QUALS[st.qual].iv;
  const playLabel = () => st.mode === 'chord' ? 'Sviraj akord' : 'Sviraj ljestvicu';
  const fb = makeFretboard($('#fb', v), {
    onTap: (si, f) => {
      const m = TUNING()[si] + f, rel = ((m - st.root) % 12 + 12) % 12, inChord = st.mode === 'chord' && chordIv().includes(rel);
      const where = `žica ${esc(strName(si))}, ${f === 0 ? 'prazna žica' : f + '. prag'}`;
      if (st.mode === 'chord' && shapeMode) {
        if (rel === 0) {
          const sh = nearestShape(st.root, chordIv(), si, f);
          hit = null;
          if (sh) { showShape(sh); info.innerHTML = `Najbliži oblik oko korijena <b>${esc(nn(m))}</b> (${where}). Označen je na vratu.`; }
          else { showShape(null); pluck(m, null, 1.2); info.innerHTML = `Oko ovog korijena (${where}) nema oblika koji se lako svira – probaj drugu crvenu 1.`; }
          fb.draw(); return;
        }
        pluck(m, null, 1.2); hit = { si, f };
        info.innerHTML = `Dodirnuto: <b>${esc(nn(m))}</b> (${where})${inChord ? ' – ton akorda ' + esc(qLabel(st.qual, rel)) : ' – nije ton akorda'}. Za oblik dodirni <b>crvenu 1</b>.`;
        fb.draw(); return;
      }
      pluck(m, null, 1.6);
      hit = { si, f };
      info.innerHTML = `Dodirnuto: <b>${esc(nn(m))}</b> · ${where} · ${hz(freq(m))} Hz${st.mode === 'chord' ? (inChord ? ' – ton akorda ' + esc(qLabel(st.qual, rel)) : ' – nije ton akorda') : ''}`;
      fb.draw();
    },
    marks: () => {
      const tun = TUNING(), ms = [];
      if (st.mode === 'chord') {
        const iv = chordIv();
        tun.forEach((o, si) => { for (let f = 0; f <= INST().frets; f++) {
          const rel = ((o + f - st.root) % 12 + 12) % 12;
          if (!iv.includes(rel)) continue;
          const inShape = shape && shape.frets6[si] === f;
          ms.push({ si, f, cls: (rel === 0 ? 'root' : 'ct') + (shape ? (inShape ? ' sel' : ' dim') : ''), label: qLabel(st.qual, rel) });
        } });
      } else if (st.mode !== 'tap') {
        const pcs = st.mode === 'scale' ? scalePcs() : null;
        tun.forEach((o, si) => { for (let f = 0; f <= INST().frets; f++) {
          const pc = (o + f) % 12;
          if (pcs && !pcs.includes(pc)) continue;
          ms.push({ si, f, cls: pcs && pc === st.root ? 'root' : '', label: nn(o + f) });
        } });
      }
      if (playing) ms.push({ si: playing.si, f: playing.f, cls: 'on', label: nn(tun[playing.si] + playing.f) });
      if (hit) ms.push({ si: hit.si, f: hit.f, cls: 'hit', label: nn(tun[hit.si] + hit.f) });
      return ms.sort((a, b) => (a.cls.includes('sel') ? 1 : 0) - (b.cls.includes('sel') ? 1 : 0));
    }
  });
  const paint = () => {
    $$('#fbMode button', v).forEach(b => b.classList.toggle('on', b.dataset.v === st.mode));
    $('#scaleOpts', v).hidden = st.mode !== 'scale' && st.mode !== 'chord';
    $('#sTypeL', v).hidden = st.mode !== 'scale'; $('#sQualL', v).hidden = st.mode !== 'chord';
    $('#sRoot', v).value = st.root; $('#sType', v).value = st.scale; $('#sQual', v).value = st.qual;
    if (!clock) $('#sPlay', v).innerHTML = ICON.play + '<span>' + playLabel() + '</span>';
    const sn = $('#sNotes', v);
    sn.hidden = st.mode !== 'scale' && st.mode !== 'chord';
    const vert = ($('#fb', v).clientWidth || 0) < 560;
    $('#sShapes', v).hidden = st.mode !== 'chord' || !isGtr();
    sn.innerHTML = st.mode === 'chord'
      ? `<p><b>Karta svih tonova akorda ${esc(chordName())} na vratu</b> – ne sviraš ih sve odjednom, nego od njih složiš oblik.</p>
         <p>Brojevi su tonovi akorda: ${chordIv().map(i => `<b>${esc(qLabel(st.qual, i % 12))}</b> = ${esc(nn(st.root + i + 60))} (${esc(INT_NAME[qLabel(st.qual, i % 12)] || '')})`).join(' · ')}. Korijen (1) je crven.</p>
         <p>${vert ? 'Lijevo je debela E žica, desno tanka; gore su prazne žice.' : 'Gornji red je najtanja žica, donji najdeblja; lijevo su prazne žice.'}</p>
         <p><b>Kako složiti akord:</b> uzmi jednu crvenu 1 i u blizini – unutar 3–4 praga, na susjednim žicama – pokupi ostale brojeve.${isGtr() ? ' Ili uključi <b>Pokaži oblike</b> i dodirni crvenu 1.' : ''}</p>`
      : `Note: <b>${scalePcs().map(pc => esc(nn(pc + 60))).join(' · ')}</b> — crveno je tonika.`;
    $('#sShapes', v).classList.toggle('on', shapeMode); $('#sShapes', v).setAttribute('aria-pressed', shapeMode);
    $('#sShapes', v).textContent = shapeMode ? 'Pokaži oblike: uključeno' : 'Pokaži oblike';
    fb.draw();
  };
  $('#fbMode', v).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.mode = b.dataset.v; save(); hit = null; showShape(null); if (st.mode !== 'chord') shapeMode = false; paint(); });
  $('#sShapes', v).addEventListener('click', () => {
    shapeMode = !shapeMode; hit = null; showShape(null);
    info.innerHTML = shapeMode ? 'Dodirni <b>crvenu 1</b> (korijen) – pokazat ću najbliži oblik koji se može odsvirati, s prstima.' : 'Dodirni bilo koji prag i poslušaj ton.';
    paint();
  });
  $('#sRoot', v).addEventListener('change', e => { st.root = +e.target.value; save(); showShape(null); paint(); });
  $('#sType', v).addEventListener('change', e => { st.scale = e.target.value; save(); paint(); });
  $('#sQual', v).addEventListener('change', e => { st.qual = e.target.value; save(); showShape(null); paint(); });
  const stopScale = () => { if (clock) clock.stop(); clock = null; clearVis(); playing = null; $('#sPlay', v).innerHTML = ICON.play + '<span>' + playLabel() + '</span>'; fb.draw(); };
  $('#sPlay', v).addEventListener('click', () => {
    if (clock) { stopScale(); return; }
    const c = audio(); if (!c) return;
    practiced();
    if (st.mode === 'chord') { strum(voicing(st.root, chordIv()).map((m, j) => ({ m, key: 's' + j })), c.currentTime + 0.05, 2.2, 0.5, 'gtr'); return; }
    const tun = TUNING(), rootFret = ((st.root - tun[0] % 12) + 12) % 12, base = tun[0] + rootFret;
    const up = SCALES[st.scale].iv.map(i => base + i).concat([base + 12]);
    const seq = up.concat(up.slice(0, -1).reverse());
    const pos = seq.map(m => {
      let best = null;
      tun.forEach((o, si) => { const f = m - o; if (f < 0 || f > INST().frets) return; const sc = Math.abs(f - (rootFret + 1.5)) + si * 0.01; if (!best || sc < best.sc) best = { si, f, sc }; });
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
function yin(b, sr, fmax = 500, fmin = 27) {
  let rms = 0; for (let i = 0; i < b.length; i++) rms += b[i] * b[i];
  rms = Math.sqrt(rms / b.length); if (rms < 0.006) return -1;
  const ds = 4, n = Math.floor(b.length / ds), x = new Float32Array(n);
  for (let i = 0; i < n; i++) { const j = i * ds; x[i] = (b[j] + b[j + 1] + b[j + 2] + b[j + 3]) * 0.25; }
  const sr2 = sr / ds, tMin = Math.max(2, Math.floor(sr2 / fmax)), tMax = Math.min(Math.floor(sr2 / fmin), Math.floor(n / 2));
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
      <div class="strings" id="tStrings">${tun.map((m, si) => `<button data-si="${si}"><b>${esc(strLabel(m))}</b><small>${hz(freq(m))} Hz</small></button>`).join('')}</div>
    </section>
    <aside class="tips"><h2>Kako štimati</h2><ul>
      <li>Zatezanjem žice ton raste, otpuštanjem pada.</li>
      <li>Ako je ton previsok, prvo ga spusti ispod, pa polako dođi gore do točne visine – tako žica bolje drži štim.</li>
      <li>Drži mobitel blizu ${INST().gen} i sviraj jednu po jednu žicu, ostale priguši rukom.</li>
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
  const TABS = [['note', 'Note'], ['find', 'Pronađi'], ['ear', 'Sluh'], ['jam', 'Pratnja'], ['stats', 'Napredak']];
  v.innerHTML = `<h1 class="vh">Vježbe</h1>
    <div class="seg wide" id="pTabs" role="tablist">${TABS.map(([k, n]) => `<button data-v="${k}" role="tab">${n}</button>`).join('')}</div>
    <div id="pBody"></div>`;
  let sub = null;
  const show = k => {
    if (sub) { try { sub(); } catch (e) { console.error(e); } }
    S.pTab = k; save();
    $$('#pTabs button', v).forEach(b => { const on = b.dataset.v === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    const b = $('#pBody', v); b.innerHTML = '';
    sub = ({ note: quizNote, find: quizFind, ear: quizEar, jam: jamView, stats: statsView })[k](b) || null;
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
  if (!isGtr()) return quizInterval(b);
  b.innerHTML = `<div class="seg wide sub-seg" id="eMode"><button data-v="iv">Intervali</button><button data-v="ch">Akordi</button></div><div id="eBody"></div>`;
  let sub = null;
  const show = m => {
    if (sub) sub(); S.earMode = m; save();
    $$('#eMode button', b).forEach(x => x.classList.toggle('on', x.dataset.v === m));
    const body = $('#eBody', b); body.innerHTML = '';
    sub = (m === 'ch' ? quizChord : quizInterval)(body);
  };
  $('#eMode', b).addEventListener('click', e => { const x = e.target.closest('button'); if (x) show(x.dataset.v); });
  show(S.earMode === 'ch' ? 'ch' : 'iv');
  return () => { if (sub) sub(); };
}
const CHORD_Q = [
  { n: 'Dur', q: '', h: 'stabilno, vedro' }, { n: 'Mol', q: 'm', h: 'tužno, mekano' },
  { n: 'Smanjeni', q: 'dim', h: 'napeto, nestabilno' }, { n: 'Povećani', q: 'aug', h: 'lebdeće, kao u snu' },
  { n: 'Dominantni 7', q: '7', h: 'traži razrješenje – blues i rock' }, { n: 'maj7', q: 'maj7', h: 'mekano, sanjivo – jazz i soul' },
  { n: 'm7', q: 'm7', h: 'opušteno molsko – funk i soul' }
];
function quizChord(b) {
  const st = { score: 0, total: 0, run: 0 };
  let q = null, lock = false, timer = null;
  b.innerHTML = `
    <div class="card">
      <p class="qprompt">Poslušaj akord. Koje je vrste?</p>
      <p class="hint">Akord se prvo svira ton po ton, pa zajedno. Kad soliraš, ovo ti govori koja ljestvica pristaje.</p>
      <button class="btn primary big wide" id="cP">${ICON.replay}<span>Ponovi</span></button>
      <p class="feedback" id="cF" aria-live="polite"></p>
      <div class="answers ivs" id="cA">${CHORD_Q.map((c, i) => `<button class="wide" data-i="${i}">${esc(c.n)}</button>`).join('')}</div>
      <span class="qscore" id="cS">${scoreLine(st)}</span>
    </div>
    <aside class="tips"><h2>Kako zvuče</h2><ul>${CHORD_Q.map(c => `<li><b>${esc(c.n)}</b> – ${esc(c.h)}</li>`).join('')}</ul></aside>`;
  const play = () => {
    const c = audio(); if (!c || !q) return;
    const t = c.currentTime + 0.05, ms = QUALS[q.c.q].iv.map(i => q.root + i);
    ms.forEach((m, j) => pluck(m, t + j * 0.3, 0.5, 0.7, 'a' + j, 'gtr'));
    strum(ms.map((m, j) => ({ m, key: 'b' + j })), t + ms.length * 0.3 + 0.2, 1.8, 0.5, 'gtr');
  };
  const newQ = autoplay => {
    let c; do { c = CHORD_Q[rnd(CHORD_Q.length)]; } while (q && c === q.c && Math.random() < 0.6);
    q = { root: 48 + rnd(8), c }; lock = false;
    $$('#cA button', b).forEach(x => x.className = 'wide');
    $('#cF', b).textContent = ''; $('#cF', b).className = 'feedback';
    if (autoplay) play();
  };
  $('#cP', b).addEventListener('click', () => { if (!q) newQ(false); play(); });
  $('#cA', b).addEventListener('click', e => {
    const btn = e.target.closest('button'); if (!btn || lock || !q) return;
    lock = true;
    const c = CHORD_Q[+btn.dataset.i], ok = c === q.c;
    record('earc', ok, st);
    btn.classList.add(ok ? 'ok' : 'bad');
    if (!ok) $(`#cA button[data-i="${CHORD_Q.indexOf(q.c)}"]`, b).classList.add('ok');
    const fe = $('#cF', b); fe.className = 'feedback ' + (ok ? 'ok' : 'bad');
    fe.textContent = ok ? 'Točno! Sljedeći…' : `To je bio ${q.c.n}. Poslušaj još jednom.`;
    $('#cS', b).textContent = scoreLine(st);
    if (!ok) play();
    timer = setTimeout(() => newQ(true), ok ? 1400 : 4200);
  });
  newQ(false);
  $('#cF', b).textContent = 'Dodirni Ponovi za prvi primjer.';
  return () => clearTimeout(timer);
}
function quizInterval(b) {
  const st = { score: 0, total: 0, run: 0 };
  let q = null, lock = false, timer = null;
  b.innerHTML = `
    <div class="card">
      <p class="qprompt">Poslušaj dva tona. Koji je to interval?</p>
      <p class="hint">Prvi ton je uvijek niži. Interval je razmak između dva tona – ${isGtr() ? 'na njima se grade akordi i fraze' : 'basisti ga stalno koriste'}.</p>
      <button class="btn primary big wide" id="eP">${ICON.replay}<span>Ponovi</span></button>
      <p class="feedback" id="eF" aria-live="polite"></p>
      <div class="answers ivs" id="eA">${INTERVALS.map((iv, i) => `<button class="wide" data-i="${i}">${esc(iv.n)}</button>`).join('')}</div>
      <span class="qscore" id="eS">${scoreLine(st)}</span>
    </div>
    <aside class="tips"><h2>Kako zvuče</h2><ul>${INTERVALS.map(iv => `<li><b>${esc(iv.n)}</b> – ${esc(iv.h)}</li>`).join('')}</ul></aside>`;
  const play = () => { const c = audio(); if (!c || !q) return; const t = c.currentTime + 0.05; pluck(q.root, t, 0.75); pluck(q.root + q.iv.s, t + 0.8, 1.1); };
  const newQ = autoplay => {
    let iv; do { iv = INTERVALS[rnd(INTERVALS.length)]; } while (q && iv === q.iv && Math.random() < 0.6);
    q = { root: (isGtr() ? 45 : 33) + rnd(12), iv }; lock = false;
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

/* ---------------- Učitelj uz akorde (Hiper gitara i Obrati) ----------------
   Objašnjenje se slaže iz onoga što je trenutno odabrano na ekranu: vidi se kao tekst,
   može se poslušati (glas), a razgovor s AI instruktorom dobiva isti kontekst. */
const pragova = n => { const a = Math.abs(n) % 10, b = Math.abs(n) % 100; return n + ' ' + (a === 1 && b !== 11 ? 'prag' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'praga' : 'pragova'); };
// engleski izrazi: u tekstu ⟦…⟧ – prikazuje se u zagradi, a glas ih preskače
const enHtml = h => h.replace(/⟦([^⟧]*)⟧/g, '<span class="en">($1)</span>');
const en = t => `<span class="en">(${t})</span>`;
const GLOSSARY = [
  ['Boje akorda, proširenja', 'chord extensions, color chords', 'dodani tonovi (6, 7, 9, 11, 13) iznad osnovnog akorda'],
  ['Raspored (oblik) akorda', 'voicing', 'kako su tonovi akorda složeni na vratu'],
  ['Obrat, inverzija', 'inversion', 'najniži ton akorda nije korijen'],
  ['Temeljni položaj', 'root position', 'korijen je najniži ton'],
  ['1. / 2. / 3. obrat', '1st / 2nd / 3rd inversion', 'u basu je terca / kvinta / septima'],
  ['Akord s basom', 'slash chord', 'npr. C/E – C-dur s E u basu'],
  ['Trozvuk / septakord', 'triad / seventh chord', 'akord od tri / četiri različita tona'],
  ['Korijen, terca, kvinta, septima', 'root, third, fifth, seventh', 'tonovi akorda: 1, 3, 5, 7'],
  ['Seksta, nona, undecima, tercdecima', 'sixth, ninth, eleventh, thirteenth', '6, 9, 11, 13'],
  ['Dur / mol / dominantni', 'major / minor / dominant', 'vrste akorda'],
  ['Smanjeni / povećani / polusmanjeni', 'diminished / augmented / half-diminished (m7♭5)', 'dim, aug, m7♭5'],
  ['Vođenje glasova', 'voice leading', 'prijelaz između akorda uz najmanje pomicanja tonova'],
  ['Grupa žica', 'string set', 'npr. G-H-e – tri susjedne žice'],
  ['Drop-2 raspored', 'drop 2 voicing', 'septakord na četiri susjedne žice'],
  ['Sustav CAGED', 'CAGED system', 'pet oblika punog akorda uz vrat'],
  ['Progresija', 'chord progression', 'niz akorda'],
  ['Kadenca / kadencijski 6/4', 'cadence / cadential 6/4', 'završetak fraze; I⁶₄ – V – I'],
  ['Frigijska polukadenca', 'Phrygian half cadence', 'u molu: iv⁶ – V'],
  ['Bas linija', 'bass line', 'niz najnižih tonova'],
  ['Ljestvica / modus / tonalitet', 'scale / mode / key', 'skup tonova / ljestvica s drugim središtem / „dom” pjesme'],
  ['Tonika / subdominanta / dominanta', 'tonic / subdominant / dominant', 'I, IV i V stupanj'],
  ['Prstomet', 'fingering', 'koji prst ide na koji ton'],
  ['Pratnja (jazz)', 'comping', 'sviranje akorda ispod solista']
];
const glossaryHtml = () => `<details class="card glossary"><summary><h2>Pojmovnik ${en('glossary')}</h2></summary>
  <table class="stack"><thead><tr><th>Hrvatski</th><th>Engleski</th><th>Značenje</th></tr></thead><tbody>
  ${GLOSSARY.map(([h, e, d]) => `<tr><td><b>${esc(h)}</b></td><td>${esc(e)}</td><td>${esc(d)}</td></tr>`).join('')}</tbody></table></details>`;
const INV_EN = ['root position', '1st inversion', '2nd inversion', '3rd inversion'];
const INT_NAME = { '1': 'korijen', '3': 'velika terca', '♭3': 'mala terca', '5': 'kvinta', '♭5': 'smanjena kvinta', '#5': 'povećana kvinta', '7': 'velika septima', '♭7': 'mala septima', '6': 'seksta', '9': 'nona', '♭9': 'mala nona', '#9': 'povišena nona', '11': 'undecima', '13': 'tercdecima', '4': 'kvarta' };
const FNAME = { 1: 'kažiprst', 2: 'srednji prst', 3: 'prstenjak', 4: 'mali prst' };
const FIG3 = ['', '⁶', '⁶₄'], FIG4 = ['⁷', '⁶₅', '⁴₃', '⁴₂'];
const FIG_SAY = { '': '', '⁶': 'šest', '⁶₄': 'šest-četiri', '⁷': 'sedam', '⁶₅': 'šest-pet', '⁴₃': 'četiri-tri', '⁴₂': 'četiri-dva' };
const figOf = (n, bass) => (n === 4 ? FIG4 : FIG3)[bass] || '';
const INV_USE = [
  'Temeljni položaj je najstabilniji – korijen u basu. Dobar je za početak i kraj fraze.',
  'Prvi obrat ima tercu u basu, pa zvuči mekše i manje stabilno. Najviše se koristi za glatku bas liniju korak po korak, npr. C – C/E – F – G.',
  'Drugi obrat ima kvintu u basu i najnestabilniji je. Klasična upotreba je kadencijski 6/4: C/G pa G pa C – bas ostaje na G, a gornji glasovi se razriješe.',
  'Treći obrat ima septimu u basu. Ona želi pasti za pola tona ili ton, npr. C7/B♭ prirodno ide na F/A.'
];
const SUF_SAY = { 'm7♭5': ' mol sedam s malom kvintom', maj9: ' maj devet', maj7: ' maj sedam', m11: ' mol jedanaest', m9: ' mol devet', m7: ' mol sedam', m6: ' mol šest', '6/9': ' šest-devet', add9: ' add devet', '7sus4': ' sedam sus četiri', '7♭9': ' sedam, mala nona', '7#9': ' sedam, povišena nona', '13': ' trinaest', '9': ' devet', '7': ' sedam', '6': ' šest', m: ' mol', dim: ' smanjeni', aug: ' povećani' };
const noteSay = (L, a) => a === '#' ? L + 'is' : a === '♭' ? (L === 'B' ? 'B' : (L === 'E' || L === 'A') ? L + 's' : L + 'es') : L;
const toSpeech = t => sayClean(String(t).replace(/\s*⟦[^⟧]*⟧/g, '')
  .replace(/\b([A-H])(#|♭)?(m7♭5|maj9|maj7|m11|m9|m7|m6|6\/9|add9|7sus4|7♭9|7#9|13|9|7|6|m|dim|aug)?(?:\/([A-H])(#|♭)?)?(?![\wčćšđžČĆŠĐŽ])/g,
    (all, L, a, suf, bl, ba) => (!a && !suf && !bl) ? all : noteSay(L, a) + (suf ? SUF_SAY[suf] : '') + (bl ? ' s basom ' + noteSay(bl, ba) : ''))
  .replace(/[⁶⁷⁴][₄₅₃₂]?/g, m => ' ' + (FIG_SAY[m] || ''))
  .replace(/×/g, '')).replace(/\s{2,}/g, ' ');
function fingerText(f6, g6) {
  const groups = {}, muted = [];
  f6.forEach((f, si) => { if (f === 'x') { muted.push(strName(si)); return; } if (f === 0) return; const k = g6[si] + ':' + f; (groups[k] = groups[k] || []).push(strName(si)); });
  const parts = Object.entries(groups).sort((a, b) => +a[0].split(':')[0] - +b[0].split(':')[0]).map(([k, names]) => {
    const [g, f] = k.split(':');
    return names.length > 1 ? `${FNAME[g]} preko žica ${names.join(' i ')} na ${f}. pragu (barre)` : `${FNAME[g]} na žici ${names[0]}, ${f}. prag`;
  });
  return parts.join('; ') + '.' + (muted.length === 1 ? ` Žicu ${muted[0]} ne sviraš – priguši je.` : muted.length ? ` Žice ${muted.join(' i ')} ne sviraš – priguši ih.` : '');
}
function ctxCoach(host, o) {
  host.innerHTML = `
    <section class="coach ctx-coach">
      <div class="coach-top">${AVATAR}<div><b>Instruktor</b><p>${esc(o.intro)}</p></div></div>
      <div class="say-text"></div>
      <div class="coach-btns">
        <button class="btn primary cc-listen" hidden>${ICON.speak}<span>Objasni mi naglas</span></button>
        <button class="btn cc-ask" hidden>Pitaj instruktora</button>
      </div>
    </section>`;
  const txt = $('.say-text', host), lb = $('.cc-listen', host), ab = $('.cc-ask', host);
  let lines = [];
  const refresh = () => { lines = o.lines() || []; txt.innerHTML = lines.map(l => `<p data-cs="${l.id}">${enHtml(esc(l.text))}</p>`).join(''); };
  const onLine = id => $$('[data-cs]', txt).forEach(p => p.classList.toggle('say', !!id && p.dataset.cs === id));
  const onState = on => { lb.innerHTML = on ? ICON.stop + '<span>Zaustavi</span>' : ICON.speak + '<span>Objasni mi naglas</span>'; if (!on) onLine(null); };
  voice.subs.add(onState); voice.lineSubs.add(onLine);
  lb.addEventListener('click', () => { if (voice.on) { voice.stop(); return; } stopAllPlayback(); voice.speak(lines.map(l => ({ id: l.id, text: toSpeech(l.text) }))); });
  ab.addEventListener('click', () => { voice.stop(); openChat(0, null, o.topic()); });
  const reveal = () => { if (!host.isConnected) return; lb.hidden = !voice.available(); ab.hidden = !caps.sample; };
  capsReady.then(reveal); document.addEventListener('voicesready', reveal); reveal();
  refresh();
  return { refresh, destroy() { voice.subs.delete(onState); voice.lineSubs.delete(onLine); document.removeEventListener('voicesready', reveal); } };
}

/* ---------------- Obrati akorda (gitara) ----------------
   Svi oblici se računaju: za odabrani akord i grupu susjednih žica traže se rasporedi u kojima
   je na svakoj žici po jedan ton akorda, svaki ton točno jednom, unutar 4 praga. Najniži ton određuje obrat. */
const INV_GROUPS3 = [{ n: 'G-{B}-e', s: [3, 4, 5] }, { n: 'D-G-{B}', s: [2, 3, 4] }, { n: 'A-D-G', s: [1, 2, 3] }, { n: 'E-A-D', s: [0, 1, 2] }];
const INV_GROUPS4 = [{ n: 'D-G-{B}-e', s: [2, 3, 4, 5] }, { n: 'A-D-G-{B}', s: [1, 2, 3, 4] }, { n: 'E-A-D-G', s: [0, 1, 2, 3] }];
const INV_NAMES = ['Temeljni položaj', '1. obrat', '2. obrat', '3. obrat'];
const INV_TYPES = ['', 'm', 'dim', 'aug', '7', 'maj7', 'm7', 'm7b5'];
const gname = g => g.n.replaceAll('{B}', nn(11));
function findShapes(root, iv, strings, maxFret = 15) {
  const tun = TUNING(), pcs = iv.map(i => (root + i) % 12), k = strings.length, res = [];
  const opts = strings.map(si => { const o = []; for (let f = 0; f <= maxFret; f++) { const idx = pcs.indexOf((tun[si] + f) % 12); if (idx >= 0) o.push({ f, idx }); } return o; });
  const cur = [];
  const rec = j => {
    if (j === k) {
      if (new Set(cur.map(c => c.idx)).size !== iv.length) return;   // svi tonovi akorda (na 4 žice trozvuk ima jedan udvojen)
      const fr = cur.map(c => c.f), pressed = fr.filter(f => f > 0);
      const lo = pressed.length ? Math.min(...pressed) : 0, hi = pressed.length ? Math.max(...pressed) : 0;
      if (hi - lo > 3) return;                         // najviše 4 praga raspona
      if (fr.includes(0) && hi > 4) return;            // prazna žica samo uz niske pragove
      res.push({ frets: fr, tones: cur.map(c => c.idx), bass: cur[0].idx, lo, hi, avg: fr.reduce((a, b) => a + b, 0) / k });
      return;
    }
    for (const o of opts[j]) { cur.push(o); rec(j + 1); cur.pop(); }
  };
  rec(0);
  return res.sort((a, b) => a.avg - b.avg || a.lo - b.lo);
}
// pet CAGED oblika punog akorda (dur i mol): pomaci od korijena na referentnoj žici
const CAGED = {
  '': [
    { n: 'C-oblik', ref: 1, off: [null, 0, -1, -3, -2, -3] }, { n: 'A-oblik', ref: 1, off: [null, 0, 2, 2, 2, 0] },
    { n: 'G-oblik', ref: 0, off: [0, -1, -3, -3, -3, 0] }, { n: 'E-oblik', ref: 0, off: [0, 2, 2, 1, 0, 0] },
    { n: 'D-oblik', ref: 2, off: [null, null, 0, 2, 3, 2] }],
  m: [
    { n: 'Cm-oblik', ref: 1, off: [null, 0, -2, -3, -2, null] }, { n: 'Am-oblik', ref: 1, off: [null, 0, 2, 2, 1, 0] },
    { n: 'Gm-oblik', ref: 0, off: [0, -2, -3, -3, 0, 0] }, { n: 'Em-oblik', ref: 0, off: [0, 2, 2, 0, 0, 0] },
    { n: 'Dm-oblik', ref: 2, off: [null, null, 0, 2, 3, 1] }]
};
function cagedShapes(root, q) {
  const tun = TUNING(), out = [];
  (CAGED[q] || []).forEach(t => {
    const r0 = ((root - tun[t.ref]) % 12 + 12) % 12;
    for (const r of [r0, r0 + 12]) {
      const fr = t.off.map(o => o == null ? null : r + o);
      if (fr.some(f => f != null && (f < 0 || f > 15))) continue;
      const pressed = fr.filter(f => f != null && f > 0);
      out.push({ n: t.n, frets6: fr.map(f => f == null ? 'x' : f), lo: pressed.length ? Math.min(...pressed) : 0, avg: fr.filter(f => f != null).reduce((a, b) => a + b, 0) / fr.filter(f => f != null).length });
    }
  });
  return out.sort((a, b) => a.avg - b.avg);
}
const frets6 = (shape, strings) => { const a = TUNING().map(() => 'x'); strings.forEach((si, j) => { a[si] = shape.frets[j]; }); return a; };
const shapeMidis = f6 => f6.map((f, si) => f === 'x' ? null : TUNING()[si] + f).filter(m => m != null);
// pravopis tona akorda po intervalu (terca od D je F#, septima od C je B♭); neobične oznake (E#, C♭, ##) izbjegavamo
const LETS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'], LETPC = [0, 2, 4, 5, 7, 9, 11];
const DEG_OF = { 0: 1, 1: 2, 2: 2, 3: 3, 4: 3, 5: 4, 6: 5, 7: 5, 8: 5, 9: 6, 10: 7, 11: 7 };
const toDisplay = intl => { let n = intl; if (S.settings.hName) { if (n === 'B') n = 'H'; else if (n === 'Bb') n = 'B'; } return n.replace(/(.)b$/, '$1♭'); };
function spellTone(root, semis, flat) {
  const rootIntl = flat ? FLATS[((root % 12) + 12) % 12] : NAMES[((root % 12) + 12) % 12];
  const li = LETS.indexOf(rootIntl[0]), deg = DEG_OF[((semis % 12) + 12) % 12];
  const L = LETS[(li + deg - 1) % 7], target = ((root + semis) % 12 + 12) % 12, d = (target - LETPC[LETS.indexOf(L)] + 12) % 12;
  const acc = d === 0 ? '' : d === 1 ? '#' : d === 11 ? 'b' : null, nm = acc == null ? null : L + acc;
  if (!nm || ['E#', 'B#', 'Cb', 'Fb'].includes(nm)) return nName(target, flat);
  return toDisplay(nm);
}
const slash = (root, q, iv, bassIdx, flat) => nName(root, flat) + QSUF[q] + (bassIdx ? '/' + spellTone(root, iv[bassIdx], flat) : '');
const notePc = (L, a) => { let pc = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: S.settings.hName ? 10 : 11, H: 11 }[L.toUpperCase()]; if (a === '#') pc++; if (a === 'b' || a === '♭') pc--; return (pc + 12) % 12; };
function parseChordSym(sym) {
  const m = String(sym).trim().match(/^([A-Ha-h])(#|b|♭)?(maj7|m7b5|m7♭5|m7|dim|aug|m|7)?(?:\/([A-Ha-h])(#|b|♭)?)?$/);
  if (!m) return null;
  const pc = notePc(m[1], m[2]), q = (m[3] || '').replace('♭', 'b');
  const bass = m[4] ? notePc(m[4], m[5]) : null;
  const flat = m[2] === 'b' || m[2] === '♭' || m[5] === 'b' || m[5] === '♭' || (S.settings.hName && /^b$/i.test(m[1]));
  return { root: pc, q, bass, flat, name: nName(pc, flat) + QSUF[q] + (bass != null && bass !== pc ? '/' + nName(bass, flat) : '') };
}
// najbliži obrati kroz progresiju (dinamičko programiranje):
// „ruka” = najmanje pomicanja prstiju, „bas” = najglađa bas linija (najmanji skokovi najnižeg tona)
function leadPath(chords, strings, mode = 'hand', inv = 1) {
  // „C C/E”: ako je uz isti akord zadan obrat, neoznačeni susjed je u temeljnom položaju
  chords = chords.map((c, i) => {
    const nb = [chords[i - 1], chords[i + 1]].find(d => d && d.root === c.root && d.q === c.q && d.bass != null && d.bass !== d.root);
    return c.bass == null && nb ? Object.assign({}, c, { bass: c.root }) : c;
  });
  const lists = chords.map(c => {
    let iv = QUALS[c.q].iv;
    if (iv.length > strings.length) iv = [iv[0], iv[1], iv[3]];   // septakord na 3 žice: 1 – 3 – 7
    let l = findShapes(c.root, iv, strings).map(s => Object.assign({ iv, c }, s));
    if (c.bass != null) l = l.filter(s => (c.root + iv[s.bass]) % 12 === c.bass);   // zadani bas, npr. C/E
    else if (mode === 'root') l = l.filter(s => s.bass === 0);
    else if (mode === 'same') l = l.filter(s => s.bass === Math.min(inv, iv.length - 1));
    return l;
  });
  if (lists.some(l => !l.length)) return null;
  const low = s => TUNING()[strings[0]] + s.frets[0];
  const hand = (a, b) => a.frets.reduce((t, f, j) => t + Math.abs(f - b.frets[j]), 0);
  const move = mode === 'bass' ? (a, b) => 3 * Math.abs(low(a) - low(b)) + hand(a, b) : hand;
  // kod glatkog basa akord bez zadanog basa najradije je u temeljnom položaju
  const pen = s => mode === 'bass' && s.c.bass == null && s.bass !== 0 ? 5 : 0;
  // „isti obrat”: kreni nisko i penji se uz vrat (silazak je skup)
  const step = mode === 'same' ? (a, b) => hand(a, b) + (b.avg < a.avg - 0.01 ? 25 : 0) : move;
  const start = s => pen(s) + (mode === 'same' ? s.avg : 0);
  let best = lists[0].map(s => ({ cost: start(s), path: [s] }));
  for (let i = 1; i < lists.length; i++) {
    best = lists[i].map(s => { let m = null; best.forEach(p => { const c = p.cost + step(p.path[p.path.length - 1], s) + pen(s); if (!m || c < m.cost) m = { cost: c, path: p.path.concat([s]) }; }); return m; });
  }
  const res = best.reduce((a, b) => (b.cost < a.cost ? b : a));
  res.hand = res.path.slice(1).reduce((t, s, i) => t + hand(res.path[i], s), 0);
  res.bassLine = res.path.map(s => (s.c.root + s.iv[s.bass]) % 12);
  return res;
}
const walkStops = new Set();
// gotove progresije: obrasci iz literature o obratima (bas linije, kadence, jazz standard)
function leadPresets() {
  const fl = p => nName(p, true), H = nn(11);
  const autumn = [[0, 'm7'], [5, '7'], [10, 'maj7'], [3, 'maj7'], [9, 'm7b5'], [2, '7'], [7, 'm7'], [7, 'm7']].map(([p, q]) => fl(p) + (q === 'm7b5' ? 'm7b5' : QSUF[q])).join(' ');
  return [
    { t: 'C Am F G' },
    { t: 'C C/E F G', mode: 'bass', note: 'Bas se penje C – E – F – G; isti obrazac (I – I⁶ – IV – V) čuje se u pjesmi „Thinking Out Loud”.' },
    { t: 'G C D/F# G', mode: 'bass', note: 'D/F# je 1. obrat: F# je samo pola tona ispod G, pa bas glatko „upada” u G.' },
    { t: `C G/${H} Am F`, mode: 'bass', note: 'Silazni bas C – ' + H + ' – A: jedan od najčešćih pop i balada obrazaca.' },
    { t: 'C/G G C', mode: 'bass', note: 'Kadencijski 6/4: C/G i G dijele bas G, a gornji glasovi se razriješe na G pa na C.' },
    { t: 'Am Dm/F E', mode: 'bass', note: 'Frigijska polukadenca u molu: bas pada pola tona (F – E) i fraza stane na E.' },
    { t: `C Dm Em F G Am ${H}dim C`, mode: 'same', inv: 1, grp: 1, label: 'Akordi C-dura u 1. obratu', note: 'Akordi ljestvice u istom obratu: isti oblik se penje uz vrat. Ponovi u temeljnom i 2. obratu.' },
    { t: 'Dm7 G7 Cmaj7', grp: 4, label: 'ii – V – I (septakordi)', note: `Usporedi s „Bez obrata”. S obratima terca Dm7 (F) ostaje i postaje septima G7, a septima Dm7 (C) padne pola tona na tercu G7 (${H}); zatim septima G7 (F) padne na tercu Cmaj7 (E), a terca G7 (${H}) ostaje kao septima Cmaj7.` },
    { t: autumn, grp: 4, label: 'Autumn Leaves (8 taktova)', note: 'Jazz standard: cijelih osam taktova u jednom dijelu vrata, samo najbližim obratima.' }
  ];
}

function viewInversions(v) {
  if (!isGtr()) { location.hash = 'lekcije'; return null; }
  const I = S.inv;
  v.innerHTML = `
    <h1 class="vh">Obrati akorda ${en('chord inversions')}</h1>
    <details class="explain"><summary>Što je obrat (inverzija)? ${en('inversion')}</summary>
      <p><b>C-dur</b> čine tri tona: <b>C, E i G</b>. Obrat (inverzija) su <b>isti tonovi drugim redom</b> – ovisno o tome koji je najniži. <b>Temeljni položaj</b> ${en('root position')}: C dolje. <b>1. obrat</b> ${en('1st inversion')}: E (terca) dolje. <b>2. obrat</b> ${en('2nd inversion')}: G (kvinta) dolje. Septakordi ${en('seventh chords')} imaju i <b>3. obrat</b> ${en('3rd inversion')} – septima dolje.</p>
      <p><b>Oznake:</b> obrat se piše kao akord s basom ${en('slash chord')} iza kose crte – <b>C/E</b>, <b>C/G</b>, <b>C7/B♭</b> – ili brojkama uz stupanj ${en('figured bass')}: <b>I⁶</b> (1. obrat), <b>I⁶₄</b> (2. obrat), a kod septakorda <b>V⁶₅</b>, <b>V⁴₃</b> i <b>V⁴₂</b>.</p>
      <p><b>Zašto obrati?</b> Obrnuti akordi su manje stabilni od temeljnog položaja, pa daju osjećaj kretanja. Omogućuju vođenje glasova ${en('voice leading')} i glatku bas liniju ${en('bass line')} – korak po korak umjesto skokova – i osvježe akord koji dugo traje.</p>
      <p><b>Česti obrasci</b> (probaj ih u kartici Progresija): <b>C – C/E – F – G</b> – bas se penje korak po korak, kao u „Thinking Out Loud”; <b>C/G – G – C</b> – kadencijski 6/4 ${en('cadential 6/4')}, bas stoji na G; <b>Am – Dm/F – E</b> – frigijska polukadenca ${en('Phrygian half cadence')} u molu, bas pada pola tona na E.</p>
      <p>Na gitari se svaki obrat svira na drugom mjestu vrata – zato isti akord možeš uhvatiti na 4–7 mjesta i birati onaj najbliži ruci. I otvoreni akordi (npr. E-dur) zapravo su sastavljeni od manjih obrnutih trozvuka ${en('inverted triads')} s udvojenim tonovima.</p>
      <p><b>Obrat ili CAGED?</b> Obrat govori <b>koji je ton u basu</b>; CAGED ${en('CAGED system')} govori <b>gdje je na vratu</b> oblik punog akorda. Isti oblik može biti i jedno i drugo.</p>
      <p><b>Kako vježbati:</b> 1) akorde ljestvice u istom obratu, jedan za drugim uz vrat; 2) cijelu progresiju ili standard (npr. „Autumn Leaves”) u jednom dijelu vrata, samo najbližim obratima; 3) ii – V – I s obratima pa bez njih – i usporedi zvuk.</p>
    </details>
    <div class="seg wide" id="invTabs" role="tablist"><button data-v="inv">Obrati</button><button data-v="caged">CAGED</button><button data-v="lead">Progresija</button><button data-v="quiz">Kviz</button></div>
    <div id="invBody"></div>
    ${glossaryHtml()}`;
  let sub = null;
  const show = k => {
    if (sub) { try { sub(); } catch (e) { console.error(e); } }
    I.tab = k; save();
    $$('#invTabs button', v).forEach(b => b.classList.toggle('on', b.dataset.v === k));
    const b = $('#invBody', v); b.innerHTML = '';
    sub = ({ inv: invShapesView, caged: invCagedView, lead: invLeadView, quiz: invQuizView })[k](b) || null;
  };
  $('#invTabs', v).addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.v); });
  show(['inv', 'caged', 'lead', 'quiz'].includes(I.tab) ? I.tab : 'inv');
  stopAllPlayback = () => walkStops.forEach(f => f());
  return () => { if (sub) sub(); mic.close(); };
}
// zajednički dijelovi prikaza
const rootSel = (id, val) => `<label>Akord<select id="${id}">${NAMES.map((_, i) => `<option value="${i}" ${i === val ? 'selected' : ''}>${esc(nn(i + 60))}</option>`).join('')}</select></label>`;
const ivLabel = (root, iv, idx, mode) => mode === 'note' ? nn(root + iv[idx] + 60) : IV_LABEL[iv[idx]];
const toneCls = (iv, idx) => iv[idx] === 0 ? 'root' : (iv[idx] === 3 || iv[idx] === 4) ? 'ct' : (iv[idx] >= 9) ? 'c7' : '';
function shapeStrip(host, items, onPick) {
  host.innerHTML = items.map((it, i) => `<button type="button" class="shape" data-i="${i}">${chordBox(it.name, it.frets6, it.fing6)}<span>${esc(it.cap)}</span><small>${esc(it.sub || '')}</small></button>`).join('');
  host.onclick = e => { const b = e.target.closest('.shape'); if (b) onPick(+b.dataset.i); };
  return i => $$('.shape', host).forEach(b => {
    const on = +b.dataset.i === i; b.classList.toggle('on', on);
    if (on) { const l = b.offsetLeft - host.offsetLeft, r = l + b.offsetWidth; if (l < host.scrollLeft || r > host.scrollLeft + host.clientWidth) host.scrollTo({ left: l - 8, behavior: 'smooth' }); }
  });
}
// kartica „prošetaj vratom”: tab + metronom + snimanje (isti alati kao u lekcijama)
function walkCard(host, o) {
  const seq = o.items.map(it => `[${it.frets6.join('-')}]:2`); // imena su na dijagramima iznad
  if (seq.length % 2) seq.push('r:2');
  const events = parseTab(seq.join(' '));
  host.innerHTML = `
    <div class="ex walk">
      <div class="ex-head"><h3>${esc(o.title)}</h3><small>dvije dobe po obliku</small></div>
      <p class="ex-desc">${esc(o.desc)}</p>
      <div class="tabwrap"><div class="tab"></div><div class="bigcount" hidden></div></div>
      <div class="ex-ctrl">
        <button class="btn primary play" aria-label="Sviraj">${ICON.play}<span>Sviraj</span></button>
        <label class="tempo"><input type="range" min="40" max="140" step="5" value="${o.bpm || 60}" aria-label="Tempo"><output>${o.bpm || 60}</output></label>
        <div class="chks"><label class="chk"><input type="checkbox" class="c-click" checked> Metronom</label><label class="chk"><input type="checkbox" class="c-loop"> Ponavljaj</label></div>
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
    </div>`;
  const el = $('.ex', host), tab = makeTab($('.tab', el), events);
  const btn = $('.play', el), rng = $('input[type=range]', el), out = $('output', el), cnt = $('.countin', el);
  let p = null;
  const stop = () => { if (p) { p.stop(); p = null; wake(false); } tab.hi(-1); o.onStep(-1); btn.classList.remove('on'); btn.innerHTML = ICON.play + '<span>Sviraj</span>'; cnt.textContent = ''; };
  const start = () => {
    stopRec(); rec.stop(); if (!audio()) return; voice.stop(); practiced(); wake(true);
    p = playTab(events, {
      bpm: +rng.value, loop: () => $('.c-loop', el).checked, clickOn: () => $('.c-click', el).checked,
      onNote: (i, c) => { if (i === -1) cnt.textContent = 'Odbrojavanje… ' + c; else { cnt.textContent = ''; tab.hi(i); o.onStep(i < o.items.length ? i : -1); } },
      onEnd: stop
    });
    btn.classList.add('on'); btn.innerHTML = ICON.stop + '<span>Stani</span>';
  };
  btn.addEventListener('click', () => p ? stop() : start());
  rng.addEventListener('input', () => { out.textContent = rng.value; });
  rng.addEventListener('change', () => { if (p) { stop(); start(); } });
  const rec = mountRec(el, { id: 'obrati' }, o.recKey, { t: o.title }, events, tab);
  walkStops.add(stop);
  return () => { walkStops.delete(stop); stop(); rec.destroy(); };
}
function wideFb(host, marks, onTap) {
  host.classList.add('fbscroll');
  host.innerHTML = '<div class="fbwide fb"></div>';
  return makeFretboard($('.fbwide', host), { orient: 'h', frets: 15, marks, onTap });
}

function invShapesView(b) {
  const I = S.inv;
  b.innerHTML = `
    <div class="inv-ctl">
      ${rootSel('iRoot', I.root)}
      <label>Vrsta<select id="iQ">${INV_TYPES.map(q => `<option value="${q}" ${q === I.q ? 'selected' : ''}>${esc(QUALS[q].n)}</option>`).join('')}</select></label>
      <label>Oznake<span class="seg" id="iLab"><button type="button" data-v="iv">1-3-5</button><button type="button" data-v="note">Note</button></span></label>
    </div>
    <div class="seg wide grp" id="iGrp"></div>
    <p class="hint small-hint">Grupa žica ${en('string set')}:</p>
    <p class="inv-sum" id="iSum"></p>
    <div class="shapes" id="iStrip"></div>
    <div class="legend"><span><i class="lg-root2"></i>korijen (1)</span><span><i class="lg-ct"></i>terca (3)</span><span><i class="lg-sc"></i>kvinta (5)</span><span><i class="lg-7"></i>septima (7)</span></div>
    <div id="iFb"></div>
    <div id="iCoach"></div>
    <div id="iWalk"></div>`;
  let shapes = [], sel = -1, group = null, iv = [], fb = null, markStrip = () => {}, unWalk = null;
  const cname = () => nn(I.root + 60) + QSUF[I.q];
  const coach = ctxCoach($('#iCoach', b), {
    intro: 'Objasnit ću ti odabrani obrat: koji je ton u basu, kako zvuči i kada se koristi.',
    lines: () => {
      if (!group) return [];
      const L = [{ id: 'i1', text: `${cname()} čine tonovi ${iv.map(i => nn(I.root + i + 60)).join(', ')} – ${iv.map(i => INT_NAME[IV_LABEL[i]]).join(', ')}. Na žicama ${gname(group)} ima ${shapes.length} oblika, od nižih prema višim pragovima.` }];
      const sh = shapes[sel];
      if (sh) {
        const fig = figOf(iv.length, sh.bass), nm = slash(I.root, I.q, iv, sh.bass);
        L.push({ id: 'i2', text: `Odabran je ${INV_NAMES[sh.bass].toLowerCase()} ⟦${INV_EN[sh.bass]}⟧ – ${nm}${fig ? ', oznaka ' + fig : ''}. Najniži ton je ${nn(I.root + iv[sh.bass] + 60)} (${INT_NAME[IV_LABEL[iv[sh.bass]]]}), ${sh.lo ? 'oko ' + sh.lo + '. praga' : 'u otvorenom položaju'}.` });
        L.push({ id: 'i3', text: INV_USE[sh.bass] });
      } else L.push({ id: 'i2', text: 'Dodirni bilo koji dijagram pa ću ti objasniti taj obrat.' });
      L.push({ id: 'i4', text: 'Kad uz metronom prošetaš sve oblike, prešao si isti akord preko cijelog vrata. U kartici Progresija vidi kako obrati spajaju različite akorde.' });
      return L;
    },
    topic: () => ({ key: `inv-${I.root}-${I.q}-${I.grp}`, title: `${cname()} – obrati na ${gname(group)}`,
      chips: ['Objasni mi ovaj obrat', 'Kada se koristi koji obrat?', 'Daj mi progresiju s obratima', 'Kako zapamtiti ove oblike?'],
      ctx: () => `UČENIK GLEDA: obrate akorda ${cname()} (${iv.map(i => nn(I.root + i + 60)).join(' ')}) na žicama ${gname(group)}. Oblici (pragovi od debele žice): ${shapes.map(s => slash(I.root, I.q, iv, s.bass) + ' [' + frets6(s, group.s).join('-') + '] ' + INV_NAMES[s.bass]).join('; ')}.${shapes[sel] ? ' Odabran: ' + slash(I.root, I.q, iv, shapes[sel].bass) + ' [' + frets6(shapes[sel], group.s).join('-') + '].' : ''}` })
  });
  const groups = () => QUALS[I.q].iv.length === 4 ? INV_GROUPS4 : INV_GROUPS3;
  const marks = () => {
    const ms = [], seen = new Map();
    shapes.forEach((sh, k) => sh.frets.forEach((f, j) => {
      const key = group.s[j] + ':' + f, idx = sh.tones[j], selNow = k === sel;
      if (seen.has(key) && !selNow) return;
      seen.set(key, true);
      ms.push({ si: group.s[j], f, cls: toneCls(iv, idx) + (selNow ? ' sel' : sel >= 0 ? ' dim' : ''), label: ivLabel(I.root, iv, idx, I.lab) });
    }));
    return ms.sort((a, c) => (a.cls.includes('sel') ? 1 : 0) - (c.cls.includes('sel') ? 1 : 0));
  };
  const pick = (i, sound = true) => {
    sel = i; markStrip(i); fb.draw(); coach.refresh();
    if (i >= 0 && sound) strum(shapeMidis(frets6(shapes[i], group.s)).map((m, j) => ({ m, key: 's' + j })), audio() ? ctx.currentTime + 0.03 : 0, 1.6, 0.5, 'gtr');
  };
  const build = () => {
    const gs = groups(); if (I.grp >= gs.length) I.grp = 0;
    group = gs[I.grp]; iv = QUALS[I.q].iv;
    $('#iGrp', b).innerHTML = gs.map((g, i) => `<button type="button" data-v="${i}" class="${i === I.grp ? 'on' : ''}">${esc(gname(g))}</button>`).join('');
    $$('#iLab button', b).forEach(x => x.classList.toggle('on', x.dataset.v === I.lab));
    shapes = findShapes(I.root, iv, group.s); sel = -1;
    const name = nn(I.root + 60) + QSUF[I.q];
    $('#iSum', b).innerHTML = `<b>${esc(name)}</b> = ${iv.map(i => esc(nn(I.root + i + 60))).join(' · ')}. Na žicama <b>${esc(gname(group))}</b> ima <b>${shapes.length}</b> ${shapes.length === 1 ? 'oblik' : shapes.length < 5 ? 'oblika' : 'oblika'} – dodirni dijagram da ga čuješ i vidiš na vratu.`;
    const items = shapes.map(sh => ({ name: slash(I.root, I.q, iv, sh.bass), frets6: frets6(sh, group.s), cap: INV_NAMES[sh.bass] + (figOf(iv.length, sh.bass) ? ' · ' + figOf(iv.length, sh.bass) : ''), sub: sh.lo ? `od ${sh.lo}. praga` : 'otvoreno' }));
    markStrip = shapeStrip($('#iStrip', b), items, i => pick(i));
    if (!fb) fb = wideFb($('#iFb', b), marks); else fb.draw();
    if (unWalk) unWalk();
    unWalk = walkCard($('#iWalk', b), { title: `Šetnja: ${name} na ${gname(group)}`, desc: 'Svi obrati redom uz vrat. Prati dijagram koji se označava.', items, bpm: 60, recKey: `inv-${I.root}-${I.q}-${I.grp}`, onStep: i => pick(i, false) });
    coach.refresh();
  };
  $('#iRoot', b).addEventListener('change', e => { I.root = +e.target.value; save(); build(); });
  $('#iQ', b).addEventListener('change', e => { I.q = e.target.value; save(); build(); });
  $('#iGrp', b).addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; I.grp = +x.dataset.v; save(); build(); });
  $('#iLab', b).addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; I.lab = x.dataset.v; save(); $$('#iLab button', b).forEach(y => y.classList.toggle('on', y === x)); fb.draw(); });
  build();
  return () => { if (unWalk) unWalk(); coach.destroy(); };
}

function invCagedView(b) {
  const I = S.inv; if (I.cq !== 'm') I.cq = '';
  b.innerHTML = `
    <div class="inv-ctl">
      ${rootSel('cRoot', I.root)}
      <label>Vrsta<span class="seg" id="cQ"><button type="button" data-v="">Dur</button><button type="button" data-v="m">Mol</button></span></label>
    </div>
    <p class="inv-sum" id="cSum"></p>
    <div class="shapes" id="cStrip"></div>
    <div class="legend"><span><i class="lg-root2"></i>korijen</span><span><i class="lg-ct"></i>terca</span><span><i class="lg-sc"></i>kvinta</span></div>
    <div id="cFb"></div>
    <div id="cWalk"></div>`;
  let shapes = [], sel = -1, fb = null, markStrip = () => {}, unWalk = null;
  const marks = () => {
    const iv = QUALS[I.cq].iv, ms = [], seen = new Set(), tun = TUNING();
    const add = (sh, selNow) => sh.frets6.forEach((f, si) => {
      if (f === 'x') return; const key = si + ':' + f; if (seen.has(key) && !selNow) return; seen.add(key);
      const rel = ((tun[si] + f - I.root) % 12 + 12) % 12, idx = iv.indexOf(rel);
      ms.push({ si, f, cls: toneCls(iv, idx) + (selNow ? ' sel' : sel >= 0 ? ' dim' : ''), label: IV_LABEL[rel] });
    });
    shapes.forEach((sh, k) => { if (k !== sel) add(sh, false); });
    if (sel >= 0) add(shapes[sel], true);
    return ms;
  };
  const pick = (i, sound = true) => { sel = i; markStrip(i); fb.draw(); if (i >= 0 && sound && audio()) strum(shapeMidis(shapes[i].frets6).map((m, j) => ({ m, key: 's' + j })), ctx.currentTime + 0.03, 1.8, 0.45, 'gtr'); };
  const build = () => {
    $$('#cQ button', b).forEach(x => x.classList.toggle('on', x.dataset.v === I.cq));
    shapes = cagedShapes(I.root, I.cq); sel = -1;
    const name = nn(I.root + 60) + QSUF[I.cq];
    $('#cSum', b).innerHTML = `Sustav CAGED ${en('CAGED system')}: puni akord <b>${esc(name)}</b> u ${shapes.length} oblika uz vrat. To su oblici otvorenih akorda C, A, G, E i D, pomaknuti tako da daju ${esc(name)} – kao barre akordi koje već znaš.`;
    const items = shapes.map(sh => ({ name, frets6: sh.frets6, cap: sh.n, sub: sh.lo ? `od ${sh.lo}. praga` : 'otvoreno' }));
    markStrip = shapeStrip($('#cStrip', b), items, i => pick(i));
    if (!fb) fb = wideFb($('#cFb', b), marks); else fb.draw();
    if (unWalk) unWalk();
    unWalk = walkCard($('#cWalk', b), { title: `Šetnja: ${name} kroz CAGED`, desc: 'Isti akord u svakom obliku, od dna prema vrhu vrata.', items, bpm: 60, recKey: `caged-${I.root}-${I.cq}`, onStep: i => pick(i, false) });
  };
  $('#cRoot', b).addEventListener('change', e => { I.root = +e.target.value; save(); build(); });
  $('#cQ', b).addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; I.cq = x.dataset.v; save(); build(); });
  build();
  return () => { if (unWalk) unWalk(); };
}

function invLeadView(b) {
  const I = S.inv;
  const ALLG = INV_GROUPS3.concat(INV_GROUPS4);
  if (!(I.pgrp >= 0 && I.pgrp < ALLG.length)) I.pgrp = 0;
  if (!['hand', 'bass', 'same', 'root'].includes(I.pmode)) I.pmode = 'hand';
  if (!(I.pinv >= 0 && I.pinv <= 3)) I.pinv = 1;
  const G = () => ALLG[I.pgrp];
  const presets = leadPresets();
  b.innerHTML = `
    <p class="hint">Upiši akorde (npr. <b>C Am F G</b>), a aplikacija za svaki odabere obrat prema cilju koji izabereš – najčešće <b>najbliži prethodnom</b>, da se ruka pomiče što manje. To je vođenje glasova ${en('voice leading')}.</p>
    <div class="chips" id="lPre">${presets.map((p, i) => `<button type="button" data-i="${i}">${esc(p.label || p.t)}</button>`).join('')}</div>
    <form class="inv-ctl" id="lForm"><label class="grow">Akordi<input id="lIn" type="text" autocomplete="off" spellcheck="false" value="${esc(I.prog)}"></label><button class="btn primary">Pronađi put</button></form>
    <div class="grp-wrap" id="lGrp">
      <span class="grp-l">Tri žice – trozvuci ${en('triads')}</span>${INV_GROUPS3.map((g, i) => `<button type="button" data-v="${i}">${esc(gname(g))}</button>`).join('')}
      <span class="grp-l">Četiri žice – septakordi, drop-2 ${en('drop 2 voicings')}</span>${INV_GROUPS4.map((g, i) => `<button type="button" data-v="${i + INV_GROUPS3.length}">${esc(gname(g))}</button>`).join('')}
    </div>
    <div class="inv-ctl">
      <label>Cilj<span class="seg" id="lMode"><button type="button" data-v="hand">Mirna ruka</button><button type="button" data-v="bass">Glatki bas</button><button type="button" data-v="same">Isti obrat</button><button type="button" data-v="root">Bez obrata</button></span></label>
      <label id="lInvL">Obrat<span class="seg" id="lInv">${INV_NAMES.map((n, i) => `<button type="button" data-v="${i}">${i ? i + '.' : 'Temeljni'}</button>`).join('')}</span></label>
    </div>
    <p class="hint small-hint">Možeš zadati i bas: <b>C/E</b> znači C-dur s E u basu (1. obrat). „Bez obrata” služi za usporedbu – poslušaj koliko je grublje.</p>
    <p class="inv-sum" id="lSum"></p>
    <div class="shapes" id="lStrip"></div>
    <div id="lFb"></div>
    <div id="lCoach"></div>
    <div id="lWalk"></div>`;
  let path = [], sel = -1, fb = null, markStrip = () => {}, unWalk = null, res = null, chords = [], flat = false;
  const sl = sh => slash(sh.c.root, sh.c.q, sh.iv, sh.bass, flat);
  const bassNames = () => path.map(sh => spellTone(sh.c.root, sh.iv[sh.bass], flat));
  const INV_LOC = ['temeljnom položaju', '1. obratu', '2. obratu', '3. obratu'];
  const MODE_TXT = {
    hand: () => `Cilj je mirna ruka: prsti se ukupno pomiču samo ${pragova(res.hand)}. Tonovi zajednički susjednim akordima ostaju na mjestu, a ostali se pomaknu za ton ili pola tona.`,
    bass: () => `Cilj je glatki bas: najniži ton ide ${bassNames().join(' – ')}, korak po korak umjesto skokova. Ruka se pritom pomiče ukupno ${pragova(res.hand)}.`,
    same: () => `Svaki akord je u ${INV_LOC[I.pinv]}. Tako jedan oblik vježbaš kroz cijelu progresiju – kod akorda ljestvice penješ se njime uz vrat.`,
    root: () => `Ovo su svi akordi u temeljnom položaju, bez obrata – ruka se pomiče ${pragova(res.hand)}. Usporedi sa „Mirnom rukom”: obrati zvuče glađe jer glasovi klize umjesto da skaču.`
  };
  const coach = ctxCoach($('#lCoach', b), {
    intro: 'Objasnit ću ti zašto su izabrani baš ovi obrati i što se događa s glasovima.',
    lines: () => {
      if (!res) return [{ id: 'l1', text: 'Upiši ili odaberi progresiju pa ću ti objasniti put kroz akorde.' }];
      const L = [{ id: 'l1', text: `Za ${chords.map(c => c.name).join(' – ')} na žicama ${gname(G())} izabrani su: ${path.map(sh => sl(sh) + ' (' + INV_NAMES[sh.bass].toLowerCase() + ')').join(', ')}.` }];
      L.push({ id: 'l2', text: MODE_TXT[I.pmode]() });
      const sh = path[sel];
      if (sh) L.push({ id: 'l3', text: `${sl(sh)}: ${INV_USE[sh.bass]}` });
      const pr = presets.find(p => p.t === I.prog);
      if (pr && pr.note) L.push({ id: 'l5', text: pr.note });
      L.push({ id: 'l4', text: 'Odsviraj šetnju uz metronom i slušaj najviši ton – on tvori melodiju koja klizi kroz progresiju.' });
      return L;
    },
    topic: () => ({ key: 'lead-' + I.prog + '-' + I.pgrp + '-' + I.pmode, title: `Progresija ${chords.map(c => c.name).join(' – ')}`,
      chips: ['Zašto baš ovi obrati?', 'Kako ovo zvuči u pjesmi?', 'Kako dodati bas liniju?', 'Daj mi sličnu progresiju'],
      ctx: () => `UČENIK GLEDA: obrate za progresiju ${chords.map(c => c.name).join(' – ')} na žicama ${gname(G())}, cilj: ${{ hand: 'najmanje pomicanja ruke', bass: 'glatki bas', same: 'svi u istom obratu (' + INV_NAMES[I.pinv] + ')', root: 'svi u temeljnom položaju (za usporedbu)' }[I.pmode]}. Put: ${path.map(sh => sl(sh) + ' [' + frets6(sh, G().s).join('-') + ']').join(' → ')}.` })
  });
  const marks = () => {
    const ms = [];
    path.forEach((sh, k) => { if (sel >= 0 && k !== sel) return; const g = G().s; sh.frets.forEach((f, j) => ms.push({ si: g[j], f, cls: toneCls(sh.iv, sh.tones[j]) + (k === sel ? ' sel' : ''), label: nn(sh.c.root + sh.iv[sh.tones[j]] + 60) })); });
    return ms;
  };
  const pick = (i, sound = true) => { sel = i; markStrip(i); fb.draw(); coach.refresh(); if (i >= 0 && sound && audio()) strum(shapeMidis(frets6(path[i], G().s)).map((m, j) => ({ m, key: 's' + j })), ctx.currentTime + 0.03, 1.6, 0.5, 'gtr'); };
  const build = () => {
    $$('#lGrp button', b).forEach(x => x.classList.toggle('on', +x.dataset.v === I.pgrp));
    $$('#lMode button', b).forEach(x => x.classList.toggle('on', x.dataset.v === I.pmode));
    $('#lInvL', b).hidden = I.pmode !== 'same';
    $$('#lInv button', b).forEach(x => { x.classList.toggle('on', +x.dataset.v === I.pinv); x.hidden = +x.dataset.v === 3 && G().s.length < 4; });
    if (I.pinv === 3 && G().s.length < 4) I.pinv = 2;
    const toks = I.prog.split(/[\s,–—]+/).filter(Boolean).slice(0, 16);
    chords = toks.map(parseChordSym);
    flat = chords.some(c => c && c.flat);
    chords = chords.map(c => c && Object.assign({}, c, { name: nName(c.root, flat) + QSUF[c.q] + (c.bass != null && c.bass !== c.root ? '/' + nName(c.bass, flat) : '') }));
    const bad = toks.filter((t, i) => !chords[i]);
    if (!toks.length || bad.length) {
      $('#lSum', b).innerHTML = bad.length ? `Ne prepoznajem: <b>${bad.map(esc).join(', ')}</b>. Piši npr. C, Am, F#m, G7, Cmaj7, Bm7b5, C/E.` : 'Upiši barem jedan akord.';
      $('#lStrip', b).innerHTML = ''; path = []; res = null; chords = []; if (fb) fb.draw(); if (unWalk) { unWalk(); unWalk = null; $('#lWalk', b).innerHTML = ''; }
      if (!fb) fb = wideFb($('#lFb', b), marks);
      coach.refresh();
      return;
    }
    const g = G(); res = leadPath(chords, g.s, I.pmode, I.pinv);
    path = res ? res.path : []; sel = -1;
    const shell = g.s.length === 3 && chords.some(c => QUALS[c.q].iv.length > 3), dbl = g.s.length === 4 && chords.some(c => QUALS[c.q].iv.length === 3);
    const bassTxt = res ? bassNames().map(esc).join(' – ') : '';
    $('#lSum', b).innerHTML = res
      ? ({ hand: `Put na žicama <b>${esc(gname(g))}</b>: ukupno <b>${pragova(res.hand)}</b> pomicanja prstiju; bas ide ${bassTxt}.`,
           bass: `Bas linija na žicama <b>${esc(gname(g))}</b>: <b>${bassTxt}</b>; ruka se pomiče ${pragova(res.hand)}.`,
           same: `Svi akordi su u <b>${esc(INV_LOC[I.pinv])}</b> na žicama <b>${esc(gname(g))}</b>; bas ide ${bassTxt}.`,
           root: `Bez obrata (za usporedbu): ruka se pomiče <b>${pragova(res.hand)}</b>.` })[I.pmode]
        + (shell ? ' Septakordi su na tri žice svirani kao 1 – 3 – 7 (bez kvinte).' : '')
        + (dbl ? ' Trozvuci na četiri žice imaju jedan ton udvojen.' : '')
      : (I.pmode === 'same' ? `Neki akord nema ${INV_NAMES[I.pinv].toLowerCase()} na ovim žicama – probaj drugi obrat ili grupu žica.` : 'Za ove akorde (ili zadani bas) nema oblika na odabranim žicama – probaj drugu grupu žica.');
    const items = path.map(sh => ({ name: sl(sh), frets6: frets6(sh, g.s), cap: sl(sh), sub: INV_NAMES[sh.bass] + (figOf(sh.iv.length, sh.bass) ? ' · ' + figOf(sh.iv.length, sh.bass) : '') }));
    markStrip = shapeStrip($('#lStrip', b), items, i => pick(i));
    if (!fb) fb = wideFb($('#lFb', b), marks); else fb.draw();
    if (unWalk) unWalk();
    unWalk = items.length ? walkCard($('#lWalk', b), { title: `Progresija: ${chords.map(c => c.name).join(' – ')}`, desc: 'Obrati jedan za drugim. Slušaj kako glasovi klize.', items, bpm: 70, recKey: `lead-${I.pgrp}-${I.prog}`, onStep: i => pick(i, false) }) : null;
    if (!items.length) $('#lWalk', b).innerHTML = '';
    coach.refresh();
  };
  $('#lForm', b).addEventListener('submit', e => { e.preventDefault(); I.prog = $('#lIn', b).value.trim(); if (I.prog.includes('/')) I.pmode = 'bass'; save(); build(); });
  $('#lPre', b).addEventListener('click', e => {
    const x = e.target.closest('button'); if (!x) return; const p = presets[+x.dataset.i];
    I.prog = p.t; $('#lIn', b).value = I.prog;
    I.pmode = p.mode || (p.t.includes('/') ? 'bass' : 'hand'); if (p.inv != null) I.pinv = p.inv; if (p.grp != null) I.pgrp = p.grp;
    save(); build();
  });
  $('#lGrp', b).addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; I.pgrp = +x.dataset.v; save(); build(); });
  $('#lMode', b).addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; I.pmode = x.dataset.v; save(); build(); });
  $('#lInv', b).addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; I.pinv = +x.dataset.v; save(); build(); });
  build();
  return () => { if (unWalk) unWalk(); coach.destroy(); };
}

function invQuizView(b) {
  const st = { score: 0, total: 0, run: 0 };
  let q = null, lock = false, timer = null;
  b.innerHTML = `
    <div class="qhead"><p class="qprompt" id="qqP"></p><span class="qscore" id="qqS">${scoreLine(st)}</span></div>
    <div class="quiz-shape" id="qqBox"></div>
    <div id="qqFb"></div>
    <p class="feedback" id="qqF" aria-live="polite"></p>
    <div class="answers ivs" id="qqA">${INV_NAMES.slice(0, 3).map((n, i) => `<button class="wide" data-i="${i}">${n}</button>`).join('')}</div>
    <p class="hint">Savjet: pogledaj koji je ton <b>najniži</b> (na najdebljoj žici oblika). Korijen dolje = temeljni, terca dolje = 1. obrat, kvinta dolje = 2. obrat.</p>`;
  let fb = null, reveal = false;
  const marks = () => q ? q.sh.frets.map((f, j) => ({ si: q.g.s[j], f, cls: reveal ? toneCls(q.iv, q.sh.tones[j]) : 'target', label: reveal ? IV_LABEL[q.iv[q.sh.tones[j]]] : '' })) : [];
  const newQ = () => {
    for (let guard = 0; guard < 20; guard++) {
      const root = rnd(12), qq = Math.random() < 0.6 ? '' : 'm', g = INV_GROUPS3[rnd(3)], iv = QUALS[qq].iv, list = findShapes(root, iv, g.s);
      if (!list.length) continue;
      const sh = list[rnd(list.length)];
      if (q && q.sh.bass === sh.bass && Math.random() < 0.5) continue;
      q = { root, qq, g, iv, sh }; break;
    }
    reveal = false; lock = false;
    const name = nn(q.root + 60) + QSUF[q.qq];
    $('#qqP', b).innerHTML = `Ovo je <b>${esc(name)}</b>. Koji je obrat?`;
    $('#qqBox', b).innerHTML = chordBox(name, frets6(q.sh, q.g.s));
    $$('#qqA button', b).forEach(x => { x.className = 'wide'; });
    $('#qqF', b).textContent = ''; $('#qqF', b).className = 'feedback';
    if (!fb) fb = wideFb($('#qqFb', b), marks); else fb.draw();
    if (audio()) strum(shapeMidis(frets6(q.sh, q.g.s)).map((m, j) => ({ m, key: 's' + j })), ctx.currentTime + 0.05, 1.4, 0.45, 'gtr');
  };
  $('#qqA', b).addEventListener('click', e => {
    const x = e.target.closest('button'); if (!x || lock || !q) return;
    lock = true; const ok = +x.dataset.i === q.sh.bass;
    record('invq', ok, st);
    x.classList.add(ok ? 'ok' : 'bad');
    if (!ok) $(`#qqA button[data-i="${q.sh.bass}"]`, b).classList.add('ok');
    reveal = true; fb.draw();
    const bassName = nn(q.root + q.iv[q.sh.bass] + 60);
    const fe = $('#qqF', b); fe.className = 'feedback ' + (ok ? 'ok' : 'bad');
    fe.textContent = (ok ? 'Točno! ' : 'Ne baš. ') + `Najniži ton je ${bassName} (${IV_LABEL[q.iv[q.sh.bass]]}) – ${INV_NAMES[q.sh.bass].toLowerCase()}.`;
    $('#qqS', b).textContent = scoreLine(st);
    timer = setTimeout(newQ, ok ? 1500 : 3200);
  });
  newQ();
  return () => clearTimeout(timer);
}

/* ---------------- Hiper gitara: akordi preko cijelog vrata ----------------
   Standardni pomični jazz/soul oblici. off = pragovi od korijena na referentnoj žici (od debele prema tankoj,
   null = ne svira), fing = prsti (1 kažiprst … 4 mali; isti prst na istom pragu = barre). */
const VOICINGS = {
  maj7: [{ rs: 0, off: [0, null, 1, 1, 0, null], fing: [2, null, 3, 4, 1, null] }, { rs: 1, off: [null, 0, 2, 1, 2, null], fing: [null, 1, 3, 2, 4, null] }, { rs: 2, off: [null, null, 0, 2, 2, 2], fing: [null, null, 1, 2, 3, 4] }],
  '6': [{ rs: 0, off: [0, null, -1, 1, 0, null], fing: [2, null, 1, 4, 3, null] }, { rs: 1, off: [null, 0, 2, -1, 2, null], fing: [null, 2, 3, 1, 4, null] }],
  '69': [{ rs: 1, off: [null, 0, -1, -1, 0, 0], fing: [null, 2, 1, 1, 3, 4] }, { rs: 0, off: [0, -1, -1, -1, 0, 0], fing: [2, 1, 1, 1, 3, 4] }],
  maj9: [{ rs: 1, off: [null, 0, -1, 1, 0, null], fing: [null, 2, 1, 4, 3, null] }],
  add9: [{ rs: 2, off: [null, null, 0, -1, -2, 0], fing: [null, null, 3, 2, 1, 4] }],
  m7: [{ rs: 0, off: [0, null, 0, 0, 0, null], fing: [1, null, 1, 1, 1, null] }, { rs: 1, off: [null, 0, 2, 0, 1, 0], fing: [null, 1, 3, 1, 2, 1] }, { rs: 2, off: [null, null, 0, 2, 1, 1], fing: [null, null, 1, 4, 2, 3] }],
  m6: [{ rs: 1, off: [null, 0, -2, -1, 1, null], fing: [null, 3, 1, 2, 4, null] }, { rs: 0, off: [0, null, -1, 0, 0, null], fing: [2, null, 1, 3, 4, null] }],
  m9: [{ rs: 1, off: [null, 0, -2, 0, 0, null], fing: [null, 2, 1, 3, 4, null] }, { rs: 0, off: [0, -2, 0, -1, null, null], fing: [3, 1, 4, 2, null, null] }],
  m11: [{ rs: 1, off: [null, 0, 0, 0, 1, 0], fing: [null, 1, 1, 1, 2, 1] }],
  '7': [{ rs: 0, off: [0, null, 0, 1, 0, null], fing: [2, null, 3, 4, 1, null] }, { rs: 1, off: [null, 0, 2, 0, 2, 0], fing: [null, 1, 3, 1, 4, 1] }],
  '9': [{ rs: 1, off: [null, 0, -1, 0, 0, 0], fing: [null, 2, 1, 3, 3, 3] }, { rs: 0, off: [0, -1, 0, -1, null, null], fing: [3, 2, 4, 1, null, null] }],
  '13': [{ rs: 0, off: [0, null, 0, 1, 2, null], fing: [1, null, 2, 3, 4, null] }, { rs: 1, off: [null, 0, -1, 0, 2, 2], fing: [null, 2, 1, 3, 4, 4] }],
  '7sus4': [{ rs: 1, off: [null, 0, 2, 0, 3, 0], fing: [null, 1, 3, 1, 4, 1] }],
  '7b9': [{ rs: 1, off: [null, 0, -1, 0, -1, null], fing: [null, 2, 1, 3, 1, null] }],
  '7s9': [{ rs: 1, off: [null, 0, -1, 0, 1, null], fing: [null, 2, 1, 3, 4, null] }]
};
const FAMILIES = {
  dur: { n: 'Dur', base: '', types: ['maj7', '6', '69', 'maj9', 'add9'], intro: 'boje koje mogu zamijeniti obični dur akord – isti korijen i terca, a dodani tonovi daju jazz i soul zvuk.' },
  mol: { n: 'Mol', base: 'm', types: ['m7', 'm6', 'm9', 'm11'], intro: 'molske boje – mala terca ostaje, a septima, seksta ili nona daju mekši, „skuplji” zvuk.' },
  dom: { n: 'Dominantni', base: '7', types: ['7', '9', '13', '7sus4', '7b9', '7s9'], intro: 'boje dominantnog akorda – onog koji vuče natrag na tonalitet (V stupanj) ili nosi blues.' }
};
const TYPE_INFO = {
  maj7: 'mekano, sanjivo – jazz, soul, bossa nova', '6': 'toplo, „staro” – swing i blues', '69': 'otvoreno i moderno – omiljeni završni akord u jazzu',
  maj9: 'bogato i prozračno – neo-soul', add9: 'svijetlo – pop i rock boja bez septime',
  m7: 'opušteno molsko – funk i soul', m6: 'tamno, filmsko – bossa nova i gypsy jazz', m9: 'meko i bogato – neo-soul i R&B', m11: 'otvoreno, modalno – dorski zvuk',
  '7': 'osnovni dominantni – blues i rock', '9': 'funk i soul (James Brown)', '13': 'jazz i blues – zvuk big banda', '7sus4': 'lebdeće, prije razrješenja',
  '7b9': 'napeto – vuče prema molu', '7s9': '„Hendrix akord” – rock i funk'
};
const TYPE_EN = { maj7: 'major seventh', '6': 'sixth chord', '69': 'six-nine', maj9: 'major ninth', add9: 'added ninth', m7: 'minor seventh', m6: 'minor sixth', m9: 'minor ninth', m11: 'minor eleventh', '7': 'dominant seventh', '9': 'dominant ninth', '13': 'dominant thirteenth', '7sus4': 'seventh suspended fourth', '7b9': 'seventh flat nine', '7s9': 'seventh sharp nine' };
// oznake tonova po vrsti akorda (npr. u 13 je seksta „13”, u 7#9 mala terca „#9”)
const QLAB = { '13': { 9: '13' }, '7s9': { 3: '#9' }, '7b9': { 1: '♭9' }, '7sus4': { 5: '4' }, m11: { 5: '11' }, '69': { 9: '6', 2: '9' }, '6': { 9: '6' }, m6: { 9: '6' } };
const qLabel = (q, rel) => (QLAB[q] && QLAB[q][rel]) || IV_LABEL[rel];
// imena tonova s povisilicama ili snizilicama, ovisno o tonalitetu (u hrvatskom: B♭ = B, B = H)
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
function nName(pc, flat) {
  pc = ((pc % 12) + 12) % 12;
  if (!flat) return nn(pc + 60);
  let n = FLATS[pc];
  if (S.settings.hName) { if (n === 'B') n = 'H'; else if (n === 'Bb') n = 'B'; }
  return n.replace(/(.)b$/, '$1♭');
}
const flatMajor = pc => [5, 10, 3, 8, 1, 6].includes(((pc % 12) + 12) % 12);
const flatMinor = pc => [2, 7, 0, 5, 10, 3].includes(((pc % 12) + 12) % 12);

function familyVoicings(root, fam) {
  const tun = TUNING(), out = [];
  FAMILIES[fam].types.forEach(q => (VOICINGS[q] || []).forEach(v => {
    const r0 = ((root - tun[v.rs]) % 12 + 12) % 12;
    for (const r of [r0, r0 + 12]) {
      const fr = v.off.map(o => o == null ? null : r + o);
      if (fr.some(f => f != null && (f < 1 || f > 15))) continue;
      const used = fr.filter(f => f != null), lo = Math.min(...used);
      out.push({ q, rs: v.rs, frets6: fr.map(f => f == null ? 'x' : f), fing6: v.fing.map(f => f == null ? 'x' : f), lo, avg: used.reduce((a, b) => a + b, 0) / used.length });
    }
  }));
  return out.sort((a, b) => a.lo - b.lo || a.avg - b.avg);
}
// gdje se akord koristi: kratke kadence koje se mogu poslušati
function chordUses(root, fam) {
  const R = x => ((root + x) % 12 + 12) % 12;
  const row = (label, keyPc, flat, chords) => ({ label, flat, chords: chords.map(([p, q]) => ({ root: R(p), q, name: nName(R(p), flat) + QSUF[q] })) });
  const me = (fl) => nName(root, fl);
  if (fam === 'dur') return [
    row(`I u ${me(flatMajor(root))}-duru`, 0, flatMajor(root), [[0, 'maj7'], [9, 'm7'], [5, 'maj7'], [7, '7']]),
    row(`IV u ${nName(R(-5), flatMajor(R(-5)))}-duru`, -5, flatMajor(R(-5)), [[-5, 'maj7'], [0, 'maj7'], [2, '7'], [-5, 'maj7']]),
    row(`V u ${nName(R(-7), flatMajor(R(-7)))}-duru`, -7, flatMajor(R(-7)), [[-7, ''], [-2, ''], [0, ''], [-7, '']]),
    row(`III u ${nName(R(-3), flatMinor(R(-3)))}-molu`, -3, flatMinor(R(-3)), [[-3, 'm7'], [0, 'maj7'], [7, ''], [-3, 'm7']]),
    row(`VI u ${nName(R(4), flatMinor(R(4)))}-molu`, 4, flatMinor(R(4)), [[4, 'm'], [0, 'maj7'], [2, ''], [4, 'm']])
  ];
  if (fam === 'mol') return [
    row(`i u ${me(flatMinor(root))}-molu`, 0, flatMinor(root), [[0, 'm7'], [5, 'm7'], [7, '7'], [0, 'm7']]),
    row(`ii u ${nName(R(-2), flatMajor(R(-2)))}-duru`, -2, flatMajor(R(-2)), [[-2, 'maj7'], [0, 'm7'], [5, '7'], [-2, 'maj7']]),
    row(`vi u ${nName(R(3), flatMajor(R(3)))}-duru`, 3, flatMajor(R(3)), [[3, 'maj7'], [0, 'm7'], [8, 'maj7'], [10, '7']]),
    row(`iii u ${nName(R(-4), flatMajor(R(-4)))}-duru`, -4, flatMajor(R(-4)), [[-4, 'maj7'], [0, 'm7'], [1, 'maj7'], [3, '7']]),
    row(`iv u ${nName(R(7), flatMinor(R(7)))}-molu`, 7, flatMinor(R(7)), [[7, 'm7'], [0, 'm7'], [2, '7'], [7, 'm7']])
  ];
  return [
    row(`V7 u ${nName(R(5), flatMajor(R(5)))}-duru`, 5, flatMajor(R(5)), [[5, 'maj7'], [7, 'm7'], [0, '7'], [5, 'maj7']]),
    row(`V7 u ${nName(R(5), flatMinor(R(5)))}-molu`, 5, flatMinor(R(5)), [[5, 'm7'], [10, 'm7'], [0, '7'], [5, 'm7']]),
    row(`I7 u bluesu iz ${me(flatMajor(root))}`, 0, flatMajor(root), [[0, '7'], [5, '7'], [0, '7'], [7, '7']]),
    row(`II7 (dvostruka dominanta) u ${nName(R(-2), flatMajor(R(-2)))}-duru`, -2, flatMajor(R(-2)), [[-2, 'maj7'], [0, '7'], [5, '7'], [-2, 'maj7']])
  ];
}
const FAMILY_SCALES = {
  dur: [{ s: 'dur', w: 'osnovni izbor; izbjegavaj zadržavanje na 4. stupnju' }, { s: 'lid', w: 'zvuk modernog jazza i filmske glazbe (povišeni 4.)' }, { s: 'durpent', w: 'sigurno i melodično – nema „krivih” tonova' }],
  mol: [{ s: 'dorski', w: 'najčešći izbor za m7 i m9 – funk, jazz, Santana' }, { s: 'mol', w: 'tamniji zvuk – rock i balade' }, { s: 'molpent', w: 'jednostavno i sigurno – blues i rock' }],
  dom: [{ s: 'miks', w: 'osnovni izbor za 7, 9 i 13' }, { s: 'blues', w: 'blues i rock zvuk' }, { s: 'harmmol', w: 'za 7♭9: harmonijski mol od tonike (npr. F harm. mol preko C7♭9)', rel: 5 }]
};

function viewChords(v) {
  if (R.inst !== 'hyper') { location.hash = 'lekcije'; return null; }
  const C = S.chords;
  if (!FAMILIES[C.fam]) C.fam = 'dur';
  v.innerHTML = `
    <h1 class="vh">Boje akorda ${en('chord extensions')}</h1>
    <p class="hint">Odaberi akord i vidi njegove <b>boje</b> ili <b>proširenja</b> ${en('color chords, extensions')} – jazz i soul varijante – na cijelom vratu, od nižih prema višim pragovima. Svaki dijagram je jedan raspored ${en('voicing')}; brojevi u točkama su prsti ${en('fingering')}.</p>
    <div class="inv-ctl">
      ${rootSel('hRoot', C.root)}
      <label>Vrsta<span class="seg" id="hFam">${Object.entries(FAMILIES).map(([k, f]) => `<button type="button" data-v="${k}">${f.n}</button>`).join('')}</span></label>
    </div>
    <p class="hint small-hint">Dur ${en('major')} · Mol ${en('minor')} · Dominantni ${en('dominant')}</p>
    <p class="inv-sum" id="hSum"></p>
    <div class="chips type-chips" id="hTypes"></div>
    <div class="shapes" id="hStrip"></div>
    <div class="vdetail" id="hDet"></div>
    <div id="hCoachCtx"></div>
    <div id="hFb"></div>
    <div id="hWalk"></div>
    <section class="card"><h2>Gdje se koristi ${en('harmonic function')}</h2><p class="hint">Isti akord ima različitu ulogu u različitim tonalitetima. Dodirni ▶ i poslušaj ga u kratkoj progresiji.</p><ul class="ulist uses" id="hUses"></ul></section>
    <section class="card"><h2>Ljestvice preko akorda ${en('chord scales')}</h2><ul class="ulist uses" id="hScales"></ul></section>
    ${glossaryHtml()}
    `;
  let list = [], sel = -1, fb = null, markStrip = () => {}, unWalk = null, cadT = null;
  const vname = vc => nn(C.root + 60) + QSUF[vc.q];
  const coach = ctxCoach($('#hCoachCtx', v), {
    intro: 'Objasnit ću ti odabrani akord: što je, kako ga uhvatiti i gdje se koristi.',
    lines: () => {
      const vc = list[sel]; if (!vc) return [{ id: 'h1', text: 'Dodirni bilo koji dijagram pa ću ti ga objasniti.' }];
      const tun = TUNING(), ivs = QUALS[vc.q].iv;
      const uses = chordUses(C.root, C.fam), sc = FAMILY_SCALES[C.fam][0];
      const tones = ivs.map(i => nn(C.root + i + 60) + ' (' + (INT_NAME[qLabel(vc.q, i % 12)] || qLabel(vc.q, i % 12)) + ')');
      const L = [
        { id: 'h1', text: `${vname(vc)} – ${TYPE_INFO[vc.q] || ''}.` },
        { id: 'h2', text: `Tonovi akorda ⟦chord tones⟧: ${tones.join(', ')}.` },
        { id: 'h3', text: `Ovaj raspored ⟦voicing⟧ ima korijen ⟦root⟧ na ${6 - vc.rs}. žici, oko ${vc.lo}. praga. Prsti ⟦fingering⟧: ${fingerText(vc.frets6, vc.fing6)}` },
        { id: 'h4', text: `Gdje ga koristiš: na primjer kao ${uses[0].label} (${uses[0].chords.map(c => c.name).join(' – ')}) ili kao ${uses[1].label}.` },
        { id: 'h5', text: `Za solo preko njega ⟦chord scale⟧ probaj ${nn(C.root + (sc.rel || 0) + 60)} ${SCALES[sc.s].n.toLowerCase()} – ${sc.w}.` },
        { id: 'h6', text: C.fam === 'dur' ? `Trik: u pjesmi koju znaš zamijeni obični ${nn(C.root + 60)} s ${nn(C.root + 60)}maj7 ili ${nn(C.root + 60)}6 – odmah zvuči „jazzy”.`
          : C.fam === 'mol' ? `Trik: umjesto običnog ${nn(C.root + 60)}m probaj ${nn(C.root + 60)}m7 ili ${nn(C.root + 60)}m9 – zvuk postaje mekši, kao u soulu.`
          : `Trik: pred kraj fraze zamijeni ${nn(C.root + 60)}7 s ${nn(C.root + 60)}9 ili ${nn(C.root + 60)}13 – zvuči kao funk i jazz.` }
      ];
      return L;
    },
    topic: () => ({ key: `hy-${C.root}-${C.fam}`, title: `${nn(C.root + 60)}${QSUF[FAMILIES[C.fam].base]} – boje akorda`,
      chips: ['Objasni mi ovaj akord', 'Kako ga koristiti u pjesmi?', 'Što svirati prije i poslije?', 'Kako ga lakše uhvatiti?'],
      ctx: () => { const vc = list[sel]; return `UČENIK GLEDA: stranicu „Akordi preko vrata” za ${nn(C.root + 60)} (${FAMILIES[C.fam].n}). Varijante na ekranu: ${list.map(x => vname(x) + ' [' + x.frets6.join('-') + ']').join('; ')}.${vc ? ' Odabran: ' + vname(vc) + ' [' + vc.frets6.join('-') + '], prsti [' + vc.fing6.join('-') + '], korijen na ' + (6 - vc.rs) + '. žici.' : ''} Uloge: ${chordUses(C.root, C.fam).map(u => u.label + ': ' + u.chords.map(c => c.name).join(' – ')).join('; ')}.`; } })
  });
  const famTypes = () => FAMILIES[C.fam].types.filter(q => !C.off.includes(q));
  const marks = () => {
    if (sel < 0 || !list[sel]) return [];
    const vc = list[sel], tun = TUNING();
    return vc.frets6.map((f, si) => {
      if (f === 'x') return null;
      const rel = ((tun[si] + f - C.root) % 12 + 12) % 12;
      return { si, f, cls: (rel === 0 ? 'root' : (rel === 3 || rel === 4) ? 'ct' : (rel === 10 || rel === 11) ? 'c7' : '') + ' sel', label: qLabel(vc.q, rel) };
    }).filter(Boolean);
  };
  const detail = () => {
    const d = $('#hDet', v);
    if (sel < 0 || !list[sel]) { d.innerHTML = ''; return; }
    const vc = list[sel], tun = TUNING();
    const cells = vc.frets6.map((f, si) => f === 'x' ? '<span class="vx">×</span>' : `<span><b>${esc(nn(tun[si] + f))}</b><small>${esc(qLabel(vc.q, ((tun[si] + f - C.root) % 12 + 12) % 12))}</small></span>`).join('');
    d.innerHTML = `<div class="vd-head"><b>${esc(nn(C.root + 60) + QSUF[vc.q])}</b>${en(TYPE_EN[vc.q] || '')}<span>${esc(TYPE_INFO[vc.q] || '')}</span></div>
      <div class="vd-notes" aria-label="Tonovi od debele prema tankoj žici">${cells}</div>
      <small>Korijen na ${6 - vc.rs}. žici · od ${vc.lo}. praga · tonovi od debele (lijevo) prema tankoj žici</small>`;
  };
  const pick = (i, sound = true) => {
    sel = i; markStrip(i); detail(); fb.draw(); coach.refresh();
    if (i >= 0 && sound && audio()) strum(shapeMidis(list[i].frets6).map((m, j) => ({ m, key: 's' + j })), ctx.currentTime + 0.03, 2, 0.42, 'gtr');
  };
  const stopCad = () => { if (cadT) { cadT.forEach(clearTimeout); cadT = null; } $$('#hUses .playmini', v).forEach(b => { b.classList.remove('on'); b.innerHTML = ICON.play; }); };
  const playCad = (row, btn) => {
    const was = btn.classList.contains('on'); stopCad(); if (was) return;
    const c = audio(); if (!c) return; practiced();
    const spb = 60 / 90, t0 = c.currentTime + 0.08; cadT = [];
    btn.classList.add('on'); btn.innerHTML = ICON.stop;
    const names = $$('.cad b', btn.closest('li'));
    row.chords.forEach((ch, i) => {
      const t = t0 + i * 2 * spb;
      strum(voicing(ch.root, QUALS[ch.q].iv).map((m, j) => ({ m, key: 'c' + j })), t, 2 * spb * 0.95, 0.4, 'gtr');
      cadT.push(setTimeout(() => names.forEach((n, k) => n.classList.toggle('on', k === i)), (t - c.currentTime) * 1000));
    });
    cadT.push(setTimeout(() => { names.forEach(n => n.classList.remove('on')); stopCad(); }, (t0 - c.currentTime + row.chords.length * 2 * spb) * 1000));
  };
  const build = () => {
    $$('#hFam button', v).forEach(x => x.classList.toggle('on', x.dataset.v === C.fam));
    const F = FAMILIES[C.fam], name = nn(C.root + 60) + QSUF[F.base];
    $('#hTypes', v).innerHTML = F.types.map(q => `<button type="button" data-q="${q}" class="${C.off.includes(q) ? '' : 'on'}">${esc(nn(C.root + 60) + QSUF[q])}</button>`).join('');
    list = familyVoicings(C.root, C.fam).filter(x => famTypes().includes(x.q));
    $('#hSum', v).innerHTML = `<b>${esc(name)}</b>: ${esc(F.intro)} Ovdje ih je <b>${list.length}</b>, poredanih od nižih prema višim pragovima.`;
    const items = list.map(x => ({ name: nn(C.root + 60) + QSUF[x.q], frets6: x.frets6, fing6: x.fing6, cap: nn(C.root + 60) + QSUF[x.q], sub: `${x.lo}. prag · korijen ${6 - x.rs}. ž.` }));
    markStrip = shapeStrip($('#hStrip', v), items, i => pick(i));
    if (!fb) fb = wideFb($('#hFb', v), marks);
    pick(list.length ? 0 : -1, false);
    if (unWalk) unWalk();
    unWalk = items.length ? walkCard($('#hWalk', v), { title: `Šetnja: ${name} – boje uz vrat`, desc: 'Sve varijante redom od nižih prema višim pragovima. Prati dijagram koji se označava.', items, bpm: 60, recKey: `hyper-${C.root}-${C.fam}`, onStep: i => { if (i >= 0) pick(i, false); } }) : null;
    if (!items.length) $('#hWalk', v).innerHTML = '';
    stopCad();
    const uses = chordUses(C.root, C.fam);
    $('#hUses', v).innerHTML = uses.map((u, i) => `<li><span><b class="ul">${esc(u.label)}</b><span class="cad">${u.chords.map(c => `<b>${esc(c.name)}</b>`).join(' – ')}</span></span><button type="button" class="playmini" data-i="${i}" aria-label="Poslušaj progresiju">${ICON.play}</button></li>`).join('');
    $('#hUses', v).onclick = e => { const b = e.target.closest('.playmini'); if (b) playCad(uses[+b.dataset.i], b); };
    $('#hScales', v).innerHTML = FAMILY_SCALES[C.fam].map((x, i) => {
      const r = (C.root + (x.rel || 0)) % 12;
      return `<li><span><b class="ul">${esc(nn(r + 60))} ${esc(SCALES[x.s].n.toLowerCase())}</b><small>${esc(x.w)}</small><small>${SCALES[x.s].iv.map(k => esc(nn(r + k + 60))).join(' · ')}</small></span><button type="button" class="btn" data-i="${i}">Na vratu</button></li>`;
    }).join('');
    $('#hScales', v).onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = FAMILY_SCALES[C.fam][+b.dataset.i]; S.fb.mode = 'scale'; S.fb.root = (C.root + (x.rel || 0)) % 12; S.fb.scale = x.s; save(); location.hash = 'vrat'; };
  };
  $('#hRoot', v).addEventListener('change', e => { C.root = +e.target.value; save(); build(); });
  $('#hFam', v).addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; C.fam = x.dataset.v; save(); build(); });
  $('#hTypes', v).addEventListener('click', e => {
    const x = e.target.closest('button'); if (!x) return; const q = x.dataset.q;
    if (C.off.includes(q)) C.off = C.off.filter(y => y !== q); else if (famTypes().length > 1) C.off.push(q);
    save(); build();
  });
  build();
  stopAllPlayback = () => { walkStops.forEach(f => f()); stopCad(); };
  return () => { if (unWalk) unWalk(); stopCad(); coach.destroy(); mic.close(); };
}

/* ---------------- Pratnja za improvizaciju ---------------- */
const JAMS = {
  blues: { n: 'Blues (12 taktova)', key: 9, scale: 'blues', bars: [['I', '7'], ['I', '7'], ['I', '7'], ['I', '7'], ['IV', '7'], ['IV', '7'], ['I', '7'], ['I', '7'], ['V', '7'], ['IV', '7'], ['I', '7'], ['V', '7']], tip: 'Blues ljestvica; na svakom akordu pogodi njegovu tercu.' },
  rock: { n: 'Mol rock (i – ♭VI – ♭VII – i)', key: 4, scale: 'molpent', bars: [['i', 'm'], ['bVI', ''], ['bVII', ''], ['i', 'm']], tip: 'Mol pentatonika – najlakši početak improvizacije.' },
  pop: { n: 'I – vi – IV – V', key: 7, scale: 'dur', bars: [['I', ''], ['vi', 'm'], ['IV', ''], ['V', '']], tip: 'Dur ljestvica ili dur pentatonika; ciljaj tonove akorda.' },
  iiVI: { n: 'ii – V – I', key: 0, scale: 'dur', bars: [['ii', 'm7'], ['V', '7'], ['I', 'maj7'], ['I', 'maj7']], tip: 'Dur ljestvica; na promjeni akorda pogodi tercu novog akorda.' },
  minor: { n: 'Molski ii – V – i', key: 9, scale: 'harmmol', bars: [['ii', 'm7b5'], ['V', '7'], ['i', 'm'], ['i', 'm']], tip: 'Harmonijski mol – posebno vodica (G# u A) preko V7.' },
  dorian: { n: 'Dorski vamp (i7 – IV7)', key: 9, scale: 'dorski', bars: [['i', 'm7'], ['i', 'm7'], ['IV', '7'], ['IV', '7']], tip: 'Dorski modus – istakni veliku sekstu.' },
  mixo: { n: 'Miksolidijski vamp (I – ♭VII – IV – I)', key: 9, scale: 'miks', bars: [['I', ''], ['bVII', ''], ['IV', ''], ['I', '']], tip: 'Miksolidijski – mala septima daje rock zvuk.' }
};
const DEG = { I: 0, i: 0, ii: 2, iii: 4, IV: 5, V: 7, vi: 9, bVI: 8, bVII: 10 };
const QSUF = { '': '', m: 'm', '7': '7', maj7: 'maj7', m7: 'm7', m7b5: 'm7♭5', dim: 'dim', aug: 'aug', '6': '6', '69': '6/9', maj9: 'maj9', add9: 'add9', m6: 'm6', m9: 'm9', m11: 'm11', '9': '9', '13': '13', '7sus4': '7sus4', '7b9': '7♭9', '7s9': '7#9' };
function jamView(b) {
  const J = S.jam; if (!JAMS[J.prog]) J.prog = 'blues';
  b.innerHTML = `
    <section class="card jam">
      <div class="jam-now">
        <div><small>Akord</small><b id="jNow">–</b></div>
        <div><small>Sljedeći</small><span id="jNext">–</span></div>
        <div><small>Takt</small><span id="jBar">–</span></div>
      </div>
      <div class="beats" id="jBeats"><i class="acc"></i><i></i><i></i><i></i></div>
      <button class="btn primary big wide" id="jGo">${ICON.play}<span>Pokreni pratnju</span></button>
      <div class="jam-opts">
        <label>Progresija<select id="jProg">${Object.entries(JAMS).map(([k, j]) => `<option value="${k}">${esc(j.n)}</option>`).join('')}</select></label>
        <label>Tonalitet<select id="jKey">${NAMES.map((_, i) => `<option value="${i}">${esc(nn(i + 60))}</option>`).join('')}</select></label>
        <label class="jtempo">Tempo<span><input type="range" id="jBpm" min="50" max="180" step="5" aria-label="Tempo pratnje"><output id="jBpmO"></output></span></label>
      </div>
      <p class="scale-notes" id="jTip"></p>
    </section>
    <div class="legend jam-legend"><span><i class="lg-root2"></i>korijen akorda</span><span><i class="lg-ct"></i>tonovi akorda</span><span><i class="lg-sc"></i>ostale note ljestvice</span></div>
    <div class="fb" id="jFb"></div>`;
  const prog = () => JAMS[J.prog];
  const chordAt = i => { const bars = prog().bars, [d, q] = bars[((i % bars.length) + bars.length) % bars.length], root = (J.key + DEG[d]) % 12; return { root, q, iv: QUALS[q].iv, name: nn(root + 60) + QSUF[q] }; };
  let cur = null, running = false, clock = null, next = 0, beat = 0, bar = 0;
  const fb = makeFretboard($('#jFb', b), {
    marks: () => {
      const sc = SCALES[prog().scale].iv.map(i => (J.key + i) % 12), tun = TUNING(), ms = [];
      const ch = cur || chordAt(0), cpcs = ch.iv.map(i => (ch.root + i) % 12);
      tun.forEach((o, si) => { for (let f = 0; f <= INST().frets; f++) {
        const pc = (o + f) % 12, inC = cpcs.includes(pc);
        if (!inC && !sc.includes(pc)) continue;
        ms.push({ si, f, cls: pc === ch.root ? 'root' : inC ? 'ct' : '', label: nn(o + f) });
      } });
      return ms;
    }
  });
  const paint = () => {
    $('#jProg', b).value = J.prog; $('#jKey', b).value = J.key; $('#jBpm', b).value = J.bpm; $('#jBpmO', b).textContent = J.bpm;
    const P = prog();
    $('#jTip', b).innerHTML = `Ljestvica: <b>${esc(nn(J.key + 60))} ${esc(SCALES[P.scale].n.toLowerCase())}</b> — ${esc(P.tip)}`;
    const ch = cur || chordAt(0), nx = chordAt(running ? bar + 1 : 1);
    $('#jNow', b).textContent = ch.name; $('#jNext', b).textContent = nx.name;
    $('#jBar', b).textContent = running ? `${(bar % P.bars.length) + 1} / ${P.bars.length}` : `– / ${P.bars.length}`;
    fb.draw();
  };
  const flashBeat = k => $$('#jBeats i', b).forEach((d, i) => d.classList.toggle('on', i === k));
  const tick = () => {
    while (next < ctx.currentTime + 0.15) {
      const spb = 60 / J.bpm, t = next, ch = chordAt(bar);
      click(t, beat === 0 ? 1 : 0);
      if (beat === 0 || beat === 2) strum(voicing(ch.root, ch.iv).map((m, j) => ({ m, key: 'j' + j })), t, spb * 1.85, beat === 0 ? 0.36 : 0.28, 'gtr');
      if (isGtr()) {
        const r = 28 + ((ch.root - 28) % 12 + 12) % 12, line = [r, r + 7, r + 12, r + 7];
        pluck(line[beat], t, spb * 0.9, 0.75, 'jb', 'bass');
      }
      const bb = beat, br = bar;
      vis(t, () => { flashBeat(bb); if (bb === 0) { cur = chordAt(br); bar = br; paint(); } });
      next += spb; beat++;
      if (beat >= 4) { beat = 0; bar++; }
    }
  };
  const stop = () => {
    running = false; if (clock) clock.stop(); clock = null; clearVis(); flashBeat(-1); wake(false);
    cur = null; bar = 0; $('#jGo', b).innerHTML = ICON.play + '<span>Pokreni pratnju</span>'; $('#jGo', b).classList.add('primary'); paint();
  };
  $('#jGo', b).addEventListener('click', () => {
    if (running) { stop(); return; }
    const c = audio(); if (!c) return;
    voice.stop(); practiced(); wake(true);
    running = true; next = c.currentTime + 0.12; beat = 0; bar = 0; cur = chordAt(0);
    clock = new Clock(tick); clock.start();
    $('#jGo', b).innerHTML = ICON.stop + '<span>Zaustavi</span>'; $('#jGo', b).classList.remove('primary');
    paint();
  });
  $('#jProg', b).addEventListener('change', e => { J.prog = e.target.value; J.key = prog().key; save(); paint(); });
  $('#jKey', b).addEventListener('change', e => { J.key = +e.target.value; save(); paint(); });
  $('#jBpm', b).addEventListener('input', e => { J.bpm = +e.target.value; $('#jBpmO', b).textContent = J.bpm; save(); });
  paint();
  return stop;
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
    <section class="card" ${LESSONS.length ? '' : 'hidden'}>
      <div class="unit-head"><h2>Lekcije</h2><small>${doneN}/${LESSONS.length || 1}</small></div>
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
        ${isGtr() ? `<li><span>Sluh za akorde – točnost</span><span>${pct(S.earc)} · najbolji niz ${S.earc.best}</span></li><li><span>Kviz obrata – točnost</span><span>${pct(S.invq)} · najbolji niz ${S.invq.best}</span></li>` : ''}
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
      <div class="row"><span>Instrument<small>${INST().name} · ${INST().level}. Svaki instrument ima svoj napredak.</small></span><button class="btn" id="stInstB">Promijeni</button></div>
      ${isGtr() ? '' : '<div class="row"><span>Broj žica<small>4 (E A D G) ili 5 (B E A D G)</small></span><div class="seg" id="stStr"><button data-v="4">4</button><button data-v="5">5</button></div></div>'}
      <div class="row"><span>Naziv note B / H<small>U hrvatskoj tradiciji nota B zove se H.</small></span><div class="seg" id="stH"><button data-v="0">B</button><button data-v="1">H</button></div></div>
      ${isGtr() ? '' : '<label class="row"><span>Zvuk za mali zvučnik<small>Tonovi oktavu više – bolje se čuju na mobitelu.</small></span><input type="checkbox" class="switch" id="stSmall"></label>'}
      ${installEvt ? '<div class="row"><span>Instaliraj aplikaciju<small>Radi i bez interneta.</small></span><button class="btn primary" id="stInst">Instaliraj</button></div>' : ''}
      <p class="hint">Na iPhoneu aplikaciju instaliraš preko <b>Dijeli → Dodaj na početni zaslon</b>. Ako ne čuješ zvuk, provjeri prekidač za tihi način rada.</p>
      <div class="row"><span>Kalibracija snimanja<small>${S.rec.cal.hp != null || S.rec.cal.sp != null ? 'Spremljena – obriši ako promijeniš slušalice ili mobitel.' : 'Još nije napravljena.'}</small></span><button class="btn" id="stCal">Obriši</button></div>
      <div class="row"><span>Napredak (${INST().name.toLowerCase()})<small>Briše lekcije, niz i rezultate samo za ${INST().acc}.</small></span><button class="btn" id="stReset">Obriši</button></div>
      <button class="btn primary wide" id="stClose" style="margin-top:12px">Gotovo</button>
    </div>`;
  sh.hidden = false;
  const paint = () => {
    $$('#stStr button', sh).forEach(x => x.classList.toggle('on', +x.dataset.v === S.settings.strings));
    $$('#stH button', sh).forEach(x => x.classList.toggle('on', +x.dataset.v === (S.settings.hName ? 1 : 0)));
    const sm = $('#stSmall', sh); if (sm) sm.checked = S.settings.small;
  };
  let changed = false;
  $('#stInstB', sh).addEventListener('click', () => { close(); location.hash = 'instrument'; });
  if ($('#stStr', sh)) $('#stStr', sh).addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; S.settings.strings = +x.dataset.v; changed = true; save(); paint(); });
  $('#stH', sh).addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; S.settings.hName = x.dataset.v === '1'; changed = true; save(); paint(); });
  if ($('#stSmall', sh)) $('#stSmall', sh).addEventListener('change', e => { S.settings.small = e.target.checked; save(); pluck(33, null, 1); });
  const inst = $('#stInst', sh);
  if (inst) inst.addEventListener('click', async () => { installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { /* */ } installEvt = null; inst.closest('.row').remove(); });
  $('#stCal', sh).addEventListener('click', e => { S.rec.cal = { hp: null, sp: null }; save(); changed = true; e.target.textContent = 'Obrisano'; e.target.disabled = true; });
  let armed = false;
  $('#stReset', sh).addEventListener('click', e => {
    if (!armed) { armed = true; e.target.textContent = 'Sigurno? Dodirni opet'; e.target.classList.add('primary'); return; }
    const keepCal = S.rec.cal; R.profiles[R.inst || 'bass'] = mergeProfile(null); bind(); S.rec.cal = keepCal; save(); changed = true;
    e.target.textContent = 'Obrisano'; e.target.disabled = true; e.target.classList.remove('primary');
  });
  const close = () => { sh.hidden = true; sh.innerHTML = ''; document.removeEventListener('keydown', onEsc); $('#btnSettings').focus(); if (changed) { bind(); route(); } };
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
// Spektralni detektor početka nota (za gitaru): novi ton donosi nove frekvencije
// čak i kad prethodne žice još zvone. Logaritamski spektralni tok (spectral flux).
function fftInPlace(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const a = i + k, b = a + h, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nc = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nc;
      }
    }
  }
}
function detectOnsetsSF(x, sr, noiseEnd) {
  const N = 1024, hop = Math.max(64, Math.round(sr * 0.005));
  const nF = Math.floor((x.length - N) / hop); if (nF < 20) return [];
  let pk = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > pk) pk = v; }
  const norm = pk > 0 ? 1 / pk : 1;
  const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
  const kMin = Math.max(1, Math.round(70 / sr * N)), kMax = Math.min(N / 2, Math.round(6000 / sr * N));
  const re = new Float64Array(N), im = new Float64Array(N);
  let prev = new Float32Array(kMax), cur = new Float32Array(kMax);
  const flux = new Float32Array(nF), en = new Float32Array(nF);
  for (let f = 0; f < nF; f++) {
    const s0 = f * hop;
    for (let i = 0; i < N; i++) { re[i] = x[s0 + i] * win[i] * norm; im[i] = 0; }
    fftInPlace(re, im);
    let fl = 0, e = 0;
    for (let k = kMin; k < kMax; k++) {
      const m = Math.log(1 + 400 * Math.hypot(re[k], im[k]) * 2 / N);
      cur[k] = m; const d = m - prev[k]; if (d > 0) fl += d; e += m;
    }
    flux[f] = f ? fl : 0; en[f] = e;
    const t = prev; prev = cur; cur = t;
  }
  // prag iz tišine prije prvog takta (odbrojavanje) i lokalni prosjek
  const nfEnd = Math.min(nF, Math.max(0, Math.floor((noiseEnd * sr - N / 2) / hop)));
  let mu = 0, sd = 0;
  if (nfEnd > 20) { for (let f = 1; f < nfEnd; f++) mu += flux[f]; mu /= nfEnd - 1; for (let f = 1; f < nfEnd; f++) sd += (flux[f] - mu) ** 2; sd = Math.sqrt(sd / (nfEnd - 1)); }
  const sortedF = Array.from(flux).sort((a, b) => a - b), p95 = sortedF[Math.floor(nF * 0.95)] || 0;
  const absT = Math.max(mu + 5 * sd, p95 * 0.2);
  const out = [], minGap = Math.round(0.05 * sr / hop), L2 = Math.round(1.5 * sr / hop);
  for (let f = 3; f < nF - 3; f++) {
    const v = flux[f];
    if (v < absT) continue;
    let isMax = true; for (let k = f - 3; k <= f + 3; k++) if (flux[k] > v) { isMax = false; break; }
    if (!isMax) continue;
    // izmjereno na sintetičkim snimkama: pravi početci su ≥2× jači od okoline
    // i ≥40 % najjačeg okidanja u blizini; lažni (zvonjenje, titranje) ispod toga
    let m = 0, c = 0; for (let k = Math.max(0, f - 20); k <= Math.min(nF - 1, f + 10); k++) { m += flux[k]; c++; }
    if (v < (m / c) * 2.0) continue;
    let lm = 0; for (let k = Math.max(0, f - L2); k <= Math.min(nF - 1, f + L2); k++) if (flux[k] > lm) lm = flux[k];
    if (v < lm * 0.3) continue;
    const t = (f * hop + N / 2) / sr;
    const prevO = out[out.length - 1];
    if (prevO && f - prevO.f < minGap) { if (v > prevO.v) out[out.length - 1] = { f, t, v }; continue; }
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
    // akord se trza preko više žica (~60 ms), pa ima širu toleranciju
    let cls = Math.abs(dev) <= (e.midi == null ? 75 : 50) ? 'ok' : 'close', pitch = null;
    const prevM = exp.slice(Math.max(0, j - 3), j).map(p => p.midi).filter(m => m != null);
    // visina tona: dva neovisna mjerenja; "kriva nota" samo ako se oba slažu
    const until = Math.min(gn, 0.45) - 0.03, votes = [], mds = [];
    for (const [a0, a1] of (e.midi == null ? [] : [[0.035, 0.15], [0.1, 0.26]])) {
      const e1 = Math.min(a1, until); if (e1 - a0 < 0.06) continue;
      const s0 = Math.floor((o.t + a0) * sr), s1 = Math.floor((o.t + e1) * sr);
      if (s0 < 0 || s1 > x.length) continue;
      const seg = x.slice(s0, s1); let pk = 0;
      for (let i = 0; i < seg.length; i++) { const v = Math.abs(seg[i]); if (v > pk) pk = v; }
      if (!pk) continue;
      for (let i = 0; i < seg.length; i++) seg[i] *= 0.5 / pk;
      const f = isGtr() ? yin(seg, sr, 1100, 75) : yin(seg, sr, 500);
      if (f > 0) {
        const md = 69 + 12 * Math.log2(f / 440), near = m => Math.abs(((md - m) % 12 + 18) % 12 - 6) <= 0.7;
        if (near(e.midi)) votes.push(true);
        else if (!prevM.some(near)) { votes.push(false); mds.push(md); } // ton prethodne note koja još zvoni nije dokaz krive note
      }
    }
    if (votes.length) pitch = votes.length === 2 ? (votes[0] || votes[1]) : (votes[0] ? true : null);
    // "kriva nota" samo ako su oba mjerenja isti, stabilan ton
    if (pitch === false && (mds.length < 2 || Math.abs(mds[0] - mds[1]) > 0.5)) pitch = null;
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
  if (sc.miss > sc.N * 0.3) t.push(`Dosta nota nisam čuo – sviraj malo jače ili približi mobitel ${INST().loc}.`);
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
    msg.innerHTML = (S.rec.mode === 'sp' ? 'Bez slušalica: metronom samo treperi, a aplikacija ništa ne svira dok snimaš.' : `Sa slušalicama: čuješ metronom, a mikrofon čuje samo ${isGtr() ? 'tvoju gitaru' : 'tvoj bas'}.`)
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
    const onsets = (isGtr() ? detectOnsetsSF : detectOnsets)(rec.x, sr, rel(r.start) - 0.15);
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
    events.forEach((ev, i) => { if (!ev.rest) exp.push({ i, t: rel(r.start + beatsOf[i] * spb) + off, midi: ev.chord ? null : evMidi(ev), bar: Math.floor(beatsOf[i] / 4 + 1e-9) }); });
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
const BASS_GOALS = {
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
  .replace(/\b([BEADGe])(\d{1,2})\b/g, (_, s, f) => { const n = s === 'e' ? 'visoka E' : s; return f === '0' ? `prazna ${n} žica` : `${n} žica, prag ${f}`; })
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
function aiContext(L, extra) {
  const tun = TUNING().map(strLabel).join(' ');
  const done = LESSONS.filter(l => S.done[l.id]).map(l => l.id);
  const who = isHyper()
    ? 'Ti si iskusan jazz i soul gitarist i instruktor u mobilnoj aplikaciji „SharkGuitars” (dio „Hiper gitara”). Učenik zna osnovne otvorene i barre akorde; zanimaju ga boje akorda (maj7, 6/9, 9, 13, m9…), oblici preko cijelog vrata, obrati i progresije. Objašnjavaj praktično: koji oblik, koji prst, gdje u pjesmi.'
    : isGtr()
    ? 'Ti si iskusan, topao instruktor električne i akustične gitare u mobilnoj aplikaciji „SharkGuitars”. Učenik je napredni gitarist: zna otvorene i barre akorde te power akorde (kvinte), a želi naučiti ljestvice da bolje solira, te obrate akorda i progresije. Smiješ koristiti glazbenu teoriju, ali je objasni kratko i praktično.'
    : 'Ti si topao, strpljiv instruktor bas gitare u mobilnoj aplikaciji „SharkGuitars”. Učenik je potpuni početnik.';
  let ctxT = `${who}
PRAVILA: Odgovaraj isključivo na hrvatskom. Budi jasan i ohrabrujuć, najviše oko 120 riječi, u kratkim odlomcima. Ne koristi markdown (bez zvjezdica, naslova i tablica); za popis koristi crticu na početku retka. Tekst će se možda čitati naglas, pa piši prirodnim rečenicama. Ako pitanje nije o ${INST().loc} ili glazbi, ljubazno vrati razgovor na ${INST().acc}. Ne postavljaj medicinske dijagnoze; kod boli savjetuj odmor i stručnu pomoć. Kad primjer pomaže, pokaži ga alatom pokazi_tab umjesto da pišeš tab u tekstu.
APLIKACIJA: kartice ${isHyper() ? 'Akordi (boje akorda preko vrata s prstima, šetnja uz metronom, tonaliteti i ljestvice),' : `Lekcije (${LESSONS.length} lekcija),`}${isGtr() ? ' Obrati (svi obrati bilo kojeg akorda po grupama žica, CAGED oblici, najbliži obrati kroz progresiju, kviz),' : ''} Vrat (interaktivni vrat: note, ljestvice i akordi s obratima), Metronom (s trenerom brzine), Štimer (mikrofon i referentni tonovi), Vježbe (kvizovi „Note”, „Pronađi”, „Sluh”, Pratnja za improvizaciju uz progresije i Napredak). U svakoj vježbi može se snimiti i dobiti ocjenu ritma.
UČENIK: ${INST().name.toLowerCase()} ima ${TUNING().length} žica (${tun}); notu B naziva „${nn(11)}”. Savladane lekcije: ${done.length ? done.join(', ') : 'još nijedna'}. Niz vježbanja: ${streak()} dana.
ZAPIS TABA u lekcijama: "E5" = žica E, 5. prag, četvrtinka; ":8" osminka, ":2" polovinka; "r" pauza; "*4" ponovi; "|" takt.${isGtr() ? ' "e" je visoka E žica. Akord: "Am[x-0-2-2-1-0]:2" – pragovi od najdeblje prema najtanjoj žici, x = ne svira.' : ''}`;
  if (L) ctxT += `
TRENUTNA LEKCIJA ${L.id}/${LESSONS.length}: ${L.title} (cjelina: ${UNITS[L.u]}).
Ciljevi: ${GOALS[L.id].join(' ')}
Sadržaj: ${plain(fmt(L.body))}
Savjeti: ${L.tips.map(t => plain(fmt(t))).join(' ')}
Vježbe:
${L.ex.map((e, i) => `${i + 1}. ${e.t} – ${e.d} Tempo ${e.bpm} BPM. Tab: ${e.n}`).join('\n')}`;
  else { const nx = LESSONS.find(l => !S.done[l.id]); ctxT += `\nUčenik je na početnoj stranici.${nx ? ` Sljedeća preporučena lekcija: ${nx.id}. ${nx.title}.` : ' Završio je sve lekcije.'}`; }
  if (extra) ctxT += '\n' + extra;
  return ctxT;
}
function tabTool(msg) {
  return {
    name: 'pokazi_tab',
    description: 'Prikaži učeniku kratak primjer ' + (isGtr() ? 'gitarske fraze ili akorda' : 'bas linije') + ' koji može preslušati gumbom Sviraj. Zapis: tokeni odvojeni razmakom. "E5" = žica E, 5. prag, traje četvrtinku. Žice od najdeblje: ' + TUNING().map(m => MIDI_LETTER[m]).join(', ') + '; pragovi 0–' + INST().frets + '. Dodaj ":8" za osminku, ":2" za polovinku, ":1" za cijelu notu. "r" je pauza (npr. "r" ili "r:8"). "|" odvaja taktove. Mjera je 4/4: svaki takt ima točno 4 dobe. Najviše 4 takta.' + (isGtr() ? ' Akord se piše kao "Am[x-0-2-2-1-0]:2" – ime, pa pragovi za svih 6 žica od najdeblje do najtanje (x = ne svira).' : ''),
    inputSchema: { type: 'object', properties: { tab: { type: 'string', description: 'npr. "E5 E5 A7 A7 | E5 r A7 r"' }, bpm: { type: 'number', description: 'tempo, 50–120' }, naslov: { type: 'string', description: 'kratak naslov primjera' } }, required: ['tab'] },
    execute(input) {
      const src = String(input && input.tab || '').slice(0, 400);
      const ev = parseTab(src), tun = TUNING();
      if (!ev.length) throw new Error('Prazan zapis.');
      let beats = 0;
      for (const e of ev) {
        if (!e.d) throw new Error('Nepoznato trajanje u zapisu.');
        beats += e.d;
        if (e.chord && (!isGtr() || e.frets.length !== tun.length || !e.chord.length)) throw new Error('Akord mora imati pragove za svih ' + tun.length + ' žica, npr. Am[x-0-2-2-1-0].');
        for (const n of evNotes(e)) if (!(n.s in LETTER_MIDI) || !tun.includes(LETTER_MIDI[n.s]) || !(n.f >= 0 && n.f <= INST().frets)) throw new Error('Neispravna nota: ' + n.s + n.f + '. Dopuštene žice: ' + tun.map(m => MIDI_LETTER[m]).join(', ') + ', pragovi 0–' + INST().frets + '.');
      }
      if (beats > 16.001) throw new Error('Primjer je predug – najviše 4 takta (16 doba).');
      const bpm = Math.max(50, Math.min(120, Math.round(+input.bpm || 70)));
      msg.tabs.push({ src, bpm, title: String(input.naslov || 'Primjer').slice(0, 60) });
      return 'Primjer je prikazan učeniku s gumbom Sviraj. U tekstu ga samo kratko spomeni.';
    }
  };
}
function openChat(lessonId, autoQ, topic) {
  const L = LESSONS.find(l => l.id === lessonId) || null;
  const key = topic ? 't:' + topic.key : L ? L.id : 0;
  if (!chats.has(key)) chats.set(key, []);
  const msgs = chats.get(key);
  const sh = $('#sheet');
  const chips = topic ? topic.chips : L ? ['Objasni mi ovu lekciju jednostavnije', 'Kako da odsviram prvu vježbu?', 'Ne ide mi – što radim krivo?', 'Daj mi još jednu vježbu']
                  : isGtr() ? ['Kako da bolje soliram?', 'Koja ljestvica preko kojeg akorda?', 'Kako vježbati brzinu?', 'Objasni mi CAGED']
                  : ['Kako da počnem?', 'Koliko trebam vježbati dnevno?', 'Što je tablatura?', 'Kako da naštimam bas?'];
  sh.innerHTML = `<div class="sheet-back"></div>
    <div class="sheet-panel chat-panel" role="dialog" aria-modal="true" aria-labelledby="chT">
      <div class="chat-head">${AVATAR}<div><h2 id="chT">Instruktor</h2><small>${topic ? esc(topic.title) : L ? 'Lekcija ' + L.id + ': ' + esc(L.title) : 'Opća pitanja o ' + INST().loc}</small></div>
        <button class="icon-btn" id="chX" aria-label="Zatvori razgovor"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="msgs" id="chM"></div>
      <div class="chips" id="chC">${chips.map(c => `<button type="button">${esc(c)}</button>`).join('')}</div>
      <label class="chk" id="chVL"><input type="checkbox" id="chV"> Čitaj odgovore naglas</label>
      <form class="composer" id="chF">
        <button type="button" class="icon-btn mic" id="chMic" hidden aria-label="Postavi pitanje glasom">${ICON.mic}</button>
        <textarea id="chI" rows="1" placeholder="Pitaj nešto o ${INST().loc}…" aria-label="Tvoje pitanje"></textarea>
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
      d.textContent = topic ? `Bok! Gledamo ${topic.title}. Pitaj me bilo što – što je to, kako to uhvatiti, gdje se koristi ili kako to spojiti s drugim akordima.` : L ? `Bok! Ja sam tvoj instruktor. Gledamo lekciju „${L.title}”. Pitaj me bilo što – ${isGtr() ? 'kako spojiti pozicije, koju ljestvicu preko kojeg akorda' : 'kako držati ruku, zašto nešto zuji'} ili da ti objasnim vježbu.` : `Bok! Ja sam tvoj instruktor ${INST().gen}. Pitaj me bilo što o sviranju, vježbanju ili opremi.`;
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
    const input = hist.map((m, i) => ({ role: m.role, content: i === 0 ? aiContext(L, topic && topic.ctx()) + '\n\nUČENIKOVO PITANJE: ' + m.text : m.text }));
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
$('#btnInst').addEventListener('click', () => { location.hash = 'instrument'; });
paintHeader();
window.addEventListener('hashchange', route);
route();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* npr. sandbox */ }
}
}
