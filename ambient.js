/* Ambient air: a soft, synthesized sound of conditioned air leaving the
   diffusers, with a low unit hum under it. Nothing is downloaded. It starts
   only after the visitor clicks a language (browsers require a gesture),
   fades in slowly, stays very quiet, steps aside for any other sound on the
   page, pauses when the tab is hidden, and can follow the cooling load. */
(function (root) {
"use strict";
const KEY = "smartmart_air";
let AC = null, master = null, air = null, airF = null, hum = null, humG = null, lfo = null;
let on = true, duck = 0, level = 0.5, started = false;
try { on = localStorage.getItem(KEY) !== "off"; } catch (e) {}

const BASE = 0.07;                    // the whole bed, deliberately very low

function noiseBuffer(ctx) {
  /* steady air: white noise shaped later by filters. A long buffer with a
     cross-faded seam, so the sound never swells, gusts or drops out. */
  const sec = 12, n = ctx.sampleRate * sec, f = Math.floor(ctx.sampleRate * 1.5);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch), raw = new Float32Array(n + f);
    for (let i = 0; i < n + f; i++) raw[i] = Math.random() * 2 - 1;
    for (let i = 0; i < n; i++) d[i] = raw[i];
    // equal-power blend of the tail into the head, so the loop point is inaudible
    for (let i = 0; i < f; i++) { const t = i / f; d[i] = raw[n + i] * Math.cos(t * Math.PI / 2) + raw[i] * Math.sin(t * Math.PI / 2); }
  }
  return b;
}

function build() {
  AC = new (root.AudioContext || root.webkitAudioContext)();
  master = AC.createGain(); master.gain.value = 0; master.connect(AC.destination);
  // airflow
  air = AC.createBufferSource(); air.buffer = noiseBuffer(AC); air.loop = true;
  airF = AC.createBiquadFilter(); airF.type = "lowpass"; airF.frequency.value = 1100; airF.Q.value = 0.5;
  const lp2 = AC.createBiquadFilter(); lp2.type = "lowpass"; lp2.frequency.value = 2400; lp2.Q.value = 0.5;
  const hp = AC.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 140; hp.Q.value = 0.5;
  const airG = AC.createGain(); airG.gain.value = 1;
  air.connect(hp); hp.connect(airF); airF.connect(lp2); lp2.connect(airG); airG.connect(master);
  // a slow breath in the airflow, so it never sounds like a flat hiss
  lfo = AC.createOscillator(); lfo.frequency.value = 0.04;
  const lfoG = AC.createGain(); lfoG.gain.value = 0.05; lfo.connect(lfoG); lfoG.connect(airG.gain);
  // the unit's hum, far below the air
  hum = AC.createOscillator(); hum.type = "sine"; hum.frequency.value = 58;
  const hum2 = AC.createOscillator(); hum2.type = "sine"; hum2.frequency.value = 116.4;
  humG = AC.createGain(); humG.gain.value = 0.02;
  const h2G = AC.createGain(); h2G.gain.value = 0.35;
  hum.connect(humG); hum2.connect(h2G); h2G.connect(humG); humG.connect(master);
  air.start(); lfo.start(); hum.start(); hum2.start();
}

function target() {
  if (!on || document.hidden) return 0;
  return BASE * (0.75 + 0.5 * level) * (duck > 0 ? 0.25 : 1);
}
function apply(sec) {
  if (!AC) return;
  const t = AC.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(target(), t, Math.max(0.05, (sec == null ? 0.6 : sec) / 3));
  airF.frequency.setTargetAtTime(900 + 500 * level, t, 1.5);
}

function start() {
  if (started) { if (AC && AC.state === "suspended") AC.resume(); return; }
  started = true;
  try { build(); } catch (e) { return; }
  apply(3.0);                           // a slow fade-in, never a sudden sound
  paintBtn();
}
function setOn(v) {
  on = !!v;
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {}
  if (on) start();
  if (AC && AC.state === "suspended") AC.resume();
  apply(on ? 1.2 : 0.4); paintBtn();
}
/* 0..1, for a page that wants the air to follow the load */
function setLevel(v) { const n = Math.max(0, Math.min(1, v)); if (Math.abs(n - level) < 0.03) return; level = n; apply(1.5); }

/* step aside for any other sound: quiz effects, the tour narration */
function duckFor(ms) { duck++; apply(0.25); setTimeout(() => { duck = Math.max(0, duck - 1); apply(1.2); }, ms); }
const mplay = root.HTMLMediaElement && HTMLMediaElement.prototype.play;
if (mplay) HTMLMediaElement.prototype.play = function () {
  const a = this; duck++; apply(0.3);
  const done = () => { a.removeEventListener("ended", done); a.removeEventListener("pause", done);
    duck = Math.max(0, duck - 1); apply(1.2); };
  a.addEventListener("ended", done); a.addEventListener("pause", done);
  return mplay.apply(this, arguments);
};
if (root.speechSynthesis) {
  const sp = speechSynthesis.speak.bind(speechSynthesis);
  speechSynthesis.speak = u => { duck++; apply(0.3);
    const done = () => { duck = Math.max(0, duck - 1); apply(1.2); };
    u.addEventListener("end", done); u.addEventListener("error", done); return sp(u); };
}
function hookQuiz() {
  const Q = root.QUIZ2; if (!Q || !Q.SFX || Q.SFX.__air) return;
  Object.keys(Q.SFX).forEach(k => { const f = Q.SFX[k];
    if (typeof f === "function") Q.SFX[k] = function () { duckFor(k === "end" ? 2600 : 900); return f.apply(this, arguments); }; });
  Q.SFX.__air = true;
}
/* coming back from another app or tab: the phone suspends (or interrupts) the
   audio while away, so wake it on return and, failing that, on the next touch */
function wake() {
  if (!on || !started || document.hidden) return;
  if (AC && AC.state === "closed") { started = false; start(); return; }
  if (AC && AC.state !== "running") {
    const p = AC.resume(); if (p && p.then) p.then(() => apply(1.0)).catch(() => {});
  } else apply(1.0);
}
document.addEventListener("visibilitychange", () => { if (document.hidden) apply(0.3); else wake(); });
root.addEventListener("pageshow", wake);
root.addEventListener("focus", wake);
["pointerdown", "touchend", "keydown"].forEach(ev => document.addEventListener(ev, () => { if (AC && AC.state !== "running") wake(); }, { passive: true, capture: true }));

/* the header button: a line icon, nothing more */
const ICON_ON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 8h10a3 3 0 1 0-3-3"/><path d="M3 12h15a3 3 0 1 1-3 3"/><path d="M3 16h7"/></svg>';
const ICON_OFF = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 8h10a3 3 0 1 0-3-3"/><path d="M3 12h15a3 3 0 1 1-3 3"/><path d="M3 16h7"/><path d="M4 3l16 18"/></svg>';
function paintBtn() {
  const b = document.getElementById("airBtn"); if (!b) return;
  const ar = root.LANG !== "en";
  b.innerHTML = on ? ICON_ON : ICON_OFF;
  b.setAttribute("aria-pressed", on ? "true" : "false");
  const t = on ? (ar ? "صوت الهواء: يعمل" : "Air sound: on") : (ar ? "صوت الهواء: متوقف" : "Air sound: off");
  b.title = t; b.setAttribute("aria-label", t);
}
function mount() {
  const sw = document.getElementById("langSw"); if (!sw || document.getElementById("airBtn")) return;
  const b = document.createElement("button");
  b.id = "airBtn"; b.className = "airBtn"; b.type = "button";
  b.onclick = () => setOn(!on);
  sw.parentNode.insertBefore(b, sw);
  paintBtn();
}

root.AIR = { _node: () => master, _ctx: () => AC, start, setOn, setLevel, duckFor, hookQuiz, mount, paintBtn, isOn: () => on };
})(window);
