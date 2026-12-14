/* ============================================================================
   سمارت مارت — أنزِل الذروة / BRING THE PEAK DOWN
   A puzzle with one clear goal. The shop starts as the brief specified it
   (37.4 kW at the evening peak). Six real measures are dealt as cards; each
   level gives you a limited number of card slots and a target. Every pick
   reruns the full hourly calculation, so the gauge, the heat arrows in the
   section and the breakdown bar are the engine's own numbers, interactions
   between measures included. Three stars for the best possible hand.
   ========================================================================== */
(function (root) {
"use strict";

const AD = s => String(s).replace(/[0-9]/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const f = (v, d = 1) => Number(v).toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
const isAr = () => (root.LANG || "ar") === "ar";
const T = (ar, en) => isAr() ? ar : en;
const N = (v, d = 1) => isAr() ? AD(f(v, d)) : f(v, d);
const escN = t => String(t || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const who = () => root.UNAME ? `<bdi class="uname">${escN(root.UNAME)}</bdi>` : "";
const SMX = () => (root.SM && root.SM.SMARTMART) || root.SM;

const BASE = { envelope: "B", glazing: "B", canopy: 0, useLed: 0, useVestibule: 0, dcv: 0 };
const CARDS = [
  { id: "ves", ch: ["الفصل ٣ · التسرّب", "CH. 3 · INFILTRATION"], ic: "door", chg: { useVestibule: 1 },
    n: ["غرفة مدخل", "Entrance vestibule"], d: ["بابان بينهما ممر قصير: الهواء الداخل مع كل زبون ينخفض من ٩٠٠ إلى ٥٥٠ قدمًا مكعبة.", "Two doors with a short lobby: air entering with each customer drops from 900 to 550 ft³."] },
  { id: "ins", ch: ["الفصل ٢ · المقاومة الحرارية", "CH. 2 · THERMAL RESISTANCE"], ic: "wall", chg: { envelope: "C" },
    n: ["عزل أسمك", "Thicker insulation"], d: ["١٠٠ مم بولي يوريثان في السقف و١٠٠ مم بوليسترين في الجدران.", "100 mm polyurethane on the roof and 100 mm polystyrene in the walls."] },
  { id: "glz", ch: ["الفصل ٦ · الكسب الشمسي", "CH. 6 · SOLAR GAIN"], ic: "glass", chg: { glazing: "C" },
    n: ["زجاج منخفض الانبعاثية", "Low-e glazing"], d: ["زجاج مزدوج معامل كسبه الشمسي ٠.٢٥ بدل الزجاج الشفاف.", "Double glazing with a solar heat gain coefficient of 0.25 instead of clear glass."] },
  { id: "led", ch: ["الفصل ٦ · الأحمال الداخلية", "CH. 6 · INTERNAL LOADS"], ic: "bulb", chg: { useLed: 1 },
    n: ["إضاءة بالصمامات الضوئية", "LED lighting"], d: ["قدرة إضاءة أقل بـ ٣٥٪ من الحد الأقصى في الكود السعودي.", "Lighting power 35% below the Saudi code maximum."] },
  { id: "can", ch: ["الفصل ٦ · التظليل", "CH. 6 · SHADING"], ic: "sun", chg: { canopy: 1.5 },
    n: ["مظلّة بعمق ١.٥ م", "A 1.5 m canopy"], d: ["فوق الواجهة الجنوبية: تحجب الشمس المباشرة عن الزجاج في الصيف.", "Over the south front: keeps direct summer sun off the glass."] },
  { id: "dcv", ch: ["التهوية حسب الكود", "VENTILATION BY CODE"], ic: "fan", chg: { dcv: 1 },
    n: ["تهوية حسب الإشغال", "Demand-controlled ventilation"], d: ["الهواء الخارجي يتبع عدد الناس الفعلي بدل أقصى عدد طوال اليوم.", "Outdoor air follows the actual number of people instead of the maximum all day."] }
];
const ICON = {
  door: '<path d="M7 21V4h10v17M4 21h16"/><circle cx="14" cy="12.5" r="1"/>',
  wall: '<path d="M3 6h18M3 12h18M3 18h18M8 6v6M16 6v6M12 12v6M5 18v3M19 18v3"/>',
  glass: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M12 3v18M8 8l3-3M14 14l4-4"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  sun: '<path d="M3 9h18l-2-3H5z"/><circle cx="12" cy="16" r="3"/><path d="M12 11v1M7 16H6M18 16h-1M8.5 12.5l.7.7M15.5 12.5l-.7.7"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 1-7 4-7 2 0 2 3 0 5M14 12c4 0 7 1 7 4 0 2-3 2-5 0M12 14c0 4-1 7-4 7-2 0-2-3 0-5M10 12c-4 0-7-1-7-4 0-2 3-2 5 0"/>'
};

function run(ids) {
  const S = SMX(), o = Object.assign({}, S.DEFAULTS, BASE);
  ids.forEach(id => Object.assign(o, CARDS.find(c => c.id === id).chg));
  const R = S.run(o), pk = R.peak, i = pk.h - 1, e = R.env[i], Z = R.zones.map(z => z.hrs[i]);
  const sum = k => Z.reduce((s, z) => s + z[k], 0);
  const env = sum("envelope"), roof = e.roof * 326 / 350, glass = e.glassSF + e.glassOF + e.solarSF + e.solarOF;
  return { coil: pk.coil / 1000, h: pk.h, to: pk.to, parts: {
    door: (Z[0].inf_s + Z[0].inf_l) / 1000, oa: (pk.vent_s + pk.vent_l) / 1000, roof: roof / 1000,
    glass: glass / 1000, walls: (env - roof - glass) / 1000, lights: sum("lights") / 1000,
    people: (sum("people_s") + sum("people_l")) / 1000, equip: sum("equip") / 1000,
    cases: (sum("credit_s") + sum("credit_l")) / 1000, duct: pk.duct / 1000 } };
}
let CACHE = {};
const key = ids => ids.slice().sort().join("+");
const runC = ids => CACHE[key(ids)] || (CACHE[key(ids)] = run(ids));

function levels() {
  const best = {};
  for (let m = 0; m < 64; m++) {
    const ids = CARDS.filter((_, k) => m >> k & 1).map(c => c.id), r = runC(ids), n = ids.length;
    if (!best[n] || r.coil < best[n].coil) best[n] = { coil: r.coil, ids };
  }
  const up = v => Math.round(v * 10) / 10;
  return [
    { k: 2, target: up(best[2].coil + 0.8), best: best[2] },
    { k: 3, target: up(best[3].coil + 0.6), best: best[3] },
    { k: 4, target: up(best[4].coil + 0.4), best: best[4] },
    { k: 5, target: up(best[5].coil + 0.15), best: best[5] }
  ];
}

const PARTS = [
  ["door", "الباب", "Door", "#F98921"], ["oa", "الهواء الخارجي", "Outdoor air", "#F7C96D"],
  ["roof", "السقف", "Roof", "#EA7406"], ["walls", "الجدران", "Walls", "#EA7406"],
  ["glass", "الزجاج والشمس", "Glass & sun", "#FA973B"], ["lights", "الإضاءة", "Lights", "#F9D388"],
  ["people", "الناس", "People", "#FA973A"], ["equip", "الأجهزة", "Equipment", "#8E7A6B"], ["duct", "المجاري", "Ducts", "#7B7670"]
];

function make(host) {
  CACHE = {};
  const G = { host, L: levels(), lv: 0, pick: [], stage: "intro", stars: [0, 0, 0, 0], shown: null };
  render(G);
  return G;
}

function scene(r, base) {
  /* a section through the shop; each arrow is drawn at the width of its kW */
  const p = r.parts, w = v => Math.max(1.2, Math.min(16, v * 2.1)).toFixed(1);
  const op = v => Math.max(0.25, Math.min(1, v / 3)).toFixed(2);
  const people = Array.from({ length: 6 }, (_, k) => { const x = 250 + k * 46;
    return `<g transform="translate(${x},228)"><circle cy="-34" r="6" fill="#FCF4DA"/><path d="M-7 0v-22a7 7 0 0 1 14 0V0" fill="#FCF4DA"/></g>`; }).join("");
  return `<svg viewBox="0 0 640 300" class="pk-scene" aria-hidden="true">
    <defs><marker id="pkA" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="2.2" markerHeight="2.2" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker>
      <linearGradient id="pkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F1928"/><stop offset="1" stop-color="#4D4756"/></linearGradient></defs>
    <rect width="640" height="300" fill="url(#pkSky)" rx="16"/>
    <circle cx="70" cy="48" r="18" fill="#F7C96D" opacity="${r.h >= 7 && r.h <= 18 ? 1 : 0.25}"/>
    <rect x="120" y="90" width="460" height="150" fill="#261F31" stroke="#D673C2" stroke-width="2"/>
    <rect x="120" y="80" width="460" height="12" fill="#513D68"/>
    <rect x="130" y="110" width="40" height="130" fill="#E186CF" opacity=".28" stroke="#E186CF"/>
    <path d="M120 92 h-${(base.canopy ? 40 : 0)}" stroke="#FCF4DA" stroke-width="4"/>
    <!-- roof heat -->
    ${[200, 300, 400, 500].map(x => `<line x1="${x}" y1="40" x2="${x}" y2="78" stroke="#EA7406" stroke-width="${w(p.roof / 2)}" opacity="${op(p.roof)}" marker-end="url(#pkA)" class="pk-ar"/>`).join("")}
    <!-- door -->
    <line x1="20" y1="200" x2="125" y2="200" stroke="#F98921" stroke-width="${w(p.door)}" opacity="${op(p.door)}" marker-end="url(#pkA)" class="pk-ar pk-flow"/>
    <!-- glass & sun -->
    <line x1="88" y1="70" x2="140" y2="140" stroke="#FA973B" stroke-width="${w(p.glass)}" opacity="${op(p.glass)}" marker-end="url(#pkA)" class="pk-ar"/>
    <!-- outdoor air through the unit -->
    <rect x="430" y="50" width="70" height="28" rx="4" fill="#FCF4DA" opacity=".9"/><circle cx="452" cy="64" r="8" fill="none" stroke="#18131F" stroke-width="2"/><path d="M468 58h22M468 64h22M468 70h22" stroke="#18131F" stroke-width="2"/>
    <line x1="560" y1="64" x2="505" y2="64" stroke="#F7C96D" stroke-width="${w(p.oa)}" opacity="${op(p.oa)}" marker-end="url(#pkA)" class="pk-ar pk-flow"/>
    <!-- lights -->
    ${[220, 320, 420, 520].map(x => `<circle cx="${x}" cy="104" r="${(3 + p.lights * 1.4).toFixed(1)}" fill="#F9D388" opacity="${op(p.lights + 0.5)}" class="pk-ar"/>`).join("")}
    <!-- people -->
    <g opacity="${op(p.people)}">${people}</g>
    <!-- open cases pull heat out -->
    <rect x="540" y="150" width="32" height="88" fill="#70548F" stroke="#E186CF"/>
    <line x1="530" y1="196" x2="470" y2="196" stroke="#E186CF" stroke-width="${w(-p.cases)}" opacity=".8" marker-start="url(#pkA)" class="pk-ar"/>
  </svg>`;
}

function gauge(v, target, lo = 20, hi = 40) {
  const a = x => Math.PI * (1 - (Math.min(hi, Math.max(lo, x)) - lo) / (hi - lo));
  const pt = (x, r) => [160 + r * Math.cos(a(x)), 160 - r * Math.sin(a(x))];
  const [tx1, ty1] = pt(target, 108), [tx2, ty2] = pt(target, 146);
  const ok = v <= target + 1e-9;
  const arc = (x0, x1, col) => { const [x, y] = pt(x0, 128), [X, Y] = pt(x1, 128);
    return `<path d="M${x} ${y} A128 128 0 0 1 ${X} ${Y}" stroke="${col}" stroke-width="22" fill="none"/>`; };
  return `<svg viewBox="0 0 320 190" class="pk-gauge ${ok ? "ok" : ""}" dir="ltr">
    ${arc(lo, target, "rgba(123,197,154,.55)")}${arc(target, hi, "rgba(250,146,48,.45)")}
    <line x1="${tx1}" y1="${ty1}" x2="${tx2}" y2="${ty2}" stroke="#FFFFFF" stroke-width="3"/>
    <g class="pk-needle" data-deg="${(90 - a(v) * 180 / Math.PI).toFixed(2)}"><line x1="160" y1="160" x2="160" y2="48" stroke="#FCF4DA" stroke-width="5" stroke-linecap="round"/></g>
    <circle cx="160" cy="160" r="10" fill="#FCF4DA"/>
    <text x="${(32).toFixed(0)}" y="182" fill="#B9B4C1" font-size="12" text-anchor="middle">${isAr() ? AD(lo) : lo}</text>
    <text x="288" y="182" fill="#B9B4C1" font-size="12" text-anchor="middle">${isAr() ? AD(hi) : hi}</text>
  </svg>`;
}

function render(G) {
  const h = G.host, D = isAr() ? "rtl" : "ltr", ar = isAr() ? 0 : 1, Q = root.QUIZ2;
  if (G.stage === "intro") {
    const b = runC([]);
    h.innerHTML = `<div class="qz pk pk-intro" dir="${D}"><div class="qz-glow"></div>
      <div class="qz-badge">${T("لغز من أربع مراحل · بأرقام المشروع الحقيقية", "A FOUR-LEVEL PUZZLE · WITH THE PROJECT'S REAL NUMBERS")}</div>
      ${root.UNAME ? `<div class="qz-hi">${T("دورك، ", "Your turn, ")}${who()}</div>` : ""}
      <h3 class="qz-title">${T("أنزِل الـــذروة", "Bring the peak down")}</h3>
      <p class="qz-sub">${T(`المحل كما وصفه المشروع يحتاج إلى ${N(b.coil, 1)} كيلوواط من التبريد الساعة ${AD(b.h)}:٠٠. معك ست بطاقات، كل واحدة إجراء حقيقي. في كل مرحلة عدد محدود من البطاقات وهدف تنزل إليه. اختر الأذكى.`,
        `The shop as the brief describes it needs ${f(b.coil, 1)} kW of cooling at ${b.h}:00. You hold six cards, each a real measure. Every level gives you a few card slots and a target to get under. Choose well.`)}</p>
      <div class="pk-how">
        <div><b>١</b><span>${T("اختر البطاقات", "Pick cards")}</span></div><i>←</i>
        <div><b>٢</b><span>${T("يُعاد الحساب فورًا", "The load recalculates")}</span></div><i>←</i>
        <div><b>٣</b><span>${T("انزل تحت الهدف", "Get under the target")}</span></div>
      </div>
      <button class="qz-go" data-act="go">${T("ابدأ المرحلة الأولى", "Start level 1")}</button></div>`;
    h.querySelectorAll(".pk-how b").forEach((b, k) => { if (!isAr()) b.textContent = k + 1; });
    if (!isAr()) h.querySelectorAll(".pk-how i").forEach(i => i.textContent = "→");
  } else if (G.stage === "play" || G.stage === "won") {
    const Lv = G.L[G.lv], r = runC(G.pick), b = runC([]), ok = r.coil <= Lv.target + 1e-9;
    const full = G.pick.length >= Lv.k, saved = b.coil - r.coil;
    const marg = id => { const w = G.pick.includes(id) ? G.pick.filter(x => x !== id) : G.pick.concat(id);
      return Math.abs(runC(G.pick).coil - runC(w).coil); };
    const total = PARTS.reduce((s, p) => s + Math.max(0, r.parts[p[0]]), 0);
    const bar = PARTS.map(p => `<i style="flex:${Math.max(0, r.parts[p[0]]).toFixed(3)};background:${p[3]}" title="${p[ar + 1]}"></i>`).join("");
    const legend = PARTS.slice(0, 7).map(p => `<span><i style="background:${p[3]}"></i>${p[ar + 1]} <b dir="ltr">${N(r.parts[p[0]], 1)}</b></span>`).join("");
    h.innerHTML = `<div class="qz pk pk-play" dir="${D}"><div class="qz-glow"></div>
      <div class="pk-top">
        <div class="pk-lv">${G.L.map((l, k) => `<i class="${k < G.lv ? "done" : k === G.lv ? "now" : ""}">${isAr() ? AD(k + 1) : k + 1}<small>${G.stars[k] && Q ? Q.stars(G.stars[k]) : ""}</small></i>`).join("")}</div>
        <button class="qz-mute" data-act="mute" aria-label="${T("الصوت", "Sound")}">${Q ? Q.ico(Q.mute() ? "off" : "on") : ""}</button>
      </div>
      <div class="pk-goal">${T(`المرحلة ${AD(G.lv + 1)}: أنزِل الذروة إلى <b>${N(Lv.target, 1)} كيلوواط</b> أو أقل، بـ <b>${AD(Lv.k)}</b> بطاقات فقط.`,
        `Level ${G.lv + 1}: get the peak to <b>${f(Lv.target, 1)} kW</b> or less with only <b>${Lv.k}</b> cards.`)}</div>
      <div class="pk-main">
        <div class="pk-left">
          ${gauge(r.coil, Lv.target)}
          <div class="pk-num ${ok ? "ok" : ""}"><b dir="ltr">${N(r.coil, 2)}</b> <small>kW</small></div>
          <div class="pk-meta">${T(`الذروة الساعة ${AD(r.h)}:٠٠ · وفّرت ${N(saved, 2)} كيلوواط`, `Peak at ${r.h}:00 · saved ${f(saved, 2)} kW`)}</div>
          <div class="pk-slots ${full ? "full" : ""}">${Array.from({ length: Lv.k }, (_, k) => `<i class="${k < G.pick.length ? "on" : ""}"></i>`).join("")}<span>${T(`${AD(G.pick.length)} من ${AD(Lv.k)} بطاقات`, `${G.pick.length} of ${Lv.k} cards`)}</span></div>
        </div>
        <div class="pk-right">${scene(r, { canopy: G.pick.includes("can") })}
          <div class="pk-bar">${bar}</div><div class="pk-leg">${legend}<span><i style="background:#70548F"></i>${T("الثلاجات تسحب", "Cases remove")} <b dir="ltr">${N(r.parts.cases, 1)}</b></span></div>
        </div>
      </div>
      <div class="pk-cards">${CARDS.map((c, k) => { const on = G.pick.includes(c.id), m = marg(c.id);
        return `<button class="pk-card ${on ? "on" : ""} ${G.hintId === c.id ? "hint" : ""}" data-card="${c.id}" style="--d:${k * 0.05}s" ${G.stage === "won" ? "disabled" : ""}>
          <svg viewBox="0 0 24 24" class="pk-ic" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[c.ic]}</svg>
          <span class="pk-ch">${c.ch[ar]}</span><b>${c.n[ar]}</b><span class="pk-d">${c.d[ar]}</span>
          ${on ? `<em class="pk-save">−${N(m, 2)} kW</em>` : ""}</button>`; }).join("")}</div>
      <div class="pk-actions">
        <button class="qz-helps-b" data-act="hint">${Q ? Q.ico("bulb") : ""}${T("أيّ بطاقة أنفع الآن؟", "Which card helps most now?")}</button>
        <button class="qz-helps-b" data-act="reset">${Q ? Q.ico("again") : ""}${T("أعد المرحلة", "Reset level")}</button>
      </div>
      ${G.stage === "won" ? won(G, r, Lv) : ""}
    </div>`;
  } else {
    const d = runC(CARDS.map(c => c.id)), b = runC([]);
    h.innerHTML = `<div class="qz pk pk-end" dir="${D}"><div class="qz-glow"></div>
      <div class="qz-stars">${Q ? Q.stars(G.stars.reduce((a, s) => a + s, 0) >= 11 ? 3 : G.stars.reduce((a, s) => a + s, 0) >= 8 ? 2 : 1) : ""}</div>
      ${root.UNAME ? `<div class="qz-hi">${T("عمل رائع، ", "Well played, ")}${who()}</div>` : ""}
      <h3 class="qz-title">${T("هذا هو سمـــارت مارت", "This is SMARTMART")}</h3>
      <p class="qz-sub">${T(`بالبطاقات الست كلها تنزل الذروة من ${N(b.coil, 1)} إلى ${N(d.coil, 1)} كيلوواط: هذا تصميمنا. والمظلّة والتهوية حسب الإشغال صغيرتان عند الساعة ٢٠:٠٠ لأن الشمس غابت، لكنهما توفّران على مدار السنة.`,
        `With all six cards the peak falls from ${f(b.coil, 1)} to ${f(d.coil, 1)} kW: that is our design. The canopy and demand-controlled ventilation do little at 20:00, when the sun has set, but they save through the year.`)}</p>
      <div class="qz-stats">${G.L.map((l, k) => `<div><b>${Q ? Q.stars(G.stars[k]) : ""}</b><span>${T("المرحلة", "Level")} ${isAr() ? AD(k + 1) : k + 1}</span></div>`).join("")}</div>
      <button class="qz-go" data-act="again">${T("العب مرة أخرى", "Play again")}</button></div>`;
  }
  wire(G);
  /* the needle swings from where it was, and the number counts to its new value */
  const nd = h.querySelector(".pk-needle");
  if (nd) { const to = +nd.dataset.deg, from = G.prevDeg ?? -90; nd.style.transform = `rotate(${from}deg)`;
    requestAnimationFrame(() => requestAnimationFrame(() => { nd.style.transform = `rotate(${to}deg)`; })); G.prevDeg = to; }
  const nb = h.querySelector(".pk-num b");
  if (nb && G.stage !== "intro") { const to = runC(G.pick).coil, from = G.prevV ?? to, t0 = performance.now();
    (function fr(t) { const k = Math.min(1, (t - t0) / 650), v = from + (to - from) * (1 - Math.pow(1 - k, 3));
      nb.textContent = N(v, 2); if (k < 1) requestAnimationFrame(fr); })(t0); G.prevV = to; }
}
function won(G, r, Lv) {
  const st = G.stars[G.lv], last = G.lv >= G.L.length - 1, Q = root.QUIZ2;
  return `<div class="pk-won"><div class="pk-wbox">
    <div class="qz-stars">${Q ? Q.stars(st) : ""}</div>
    <h4>${T("نجحت!", "Done!")}</h4>
    <p>${st === 3 ? T("أفضل اختيار ممكن بهذا العدد من البطاقات.", "The best possible hand for this many cards.")
      : T(`نزلت تحت الهدف. أفضل يد ممكنة تصل إلى ${N(Lv.best.coil, 2)} كيلوواط: جرّب للنجمة الثالثة.`, `Under the target. The best possible hand reaches ${f(Lv.best.coil, 2)} kW — try for the third star.`)}</p>
    <div class="pk-wbtn">${st < 3 ? `<button class="qz-next pk-ghost" data-act="retry">${T("حاول مرة أخرى", "Try again")}</button>` : ""}
      <button class="qz-next" data-act="next">${last ? T("النتيجة النهائية", "Final result") : T("المرحلة التالية", "Next level")}</button></div>
  </div></div>`;
}
function wire(G) {
  const h = G.host, Q = root.QUIZ2;
  const sfx = k => Q && Q.SFX[k] && Q.SFX[k]();
  h.querySelectorAll("[data-card]").forEach(b => b.onclick = () => {
    const id = b.dataset.card, Lv = G.L[G.lv]; G.hintId = null;
    if (G.pick.includes(id)) { G.pick = G.pick.filter(x => x !== id); sfx("click"); }
    else if (G.pick.length >= Lv.k) { h.querySelector(".pk-slots")?.classList.remove("bump"); void h.offsetWidth; h.querySelector(".pk-slots")?.classList.add("bump"); sfx("bad"); return; }
    else { G.pick.push(id); sfx("click"); }
    const r = runC(G.pick);
    if (r.coil <= Lv.target + 1e-9 && G.pick.length <= Lv.k) {
      const st = r.coil <= Lv.best.coil + 0.005 ? 3 : 2;
      G.stars[G.lv] = Math.max(G.stars[G.lv], st); G.stage = "won"; render(G); sfx("good");
      const wb = h.querySelector(".pk-wbox"); if (wb && wb.scrollIntoView) wb.scrollIntoView({ block: "center", behavior: "smooth" });
      Q && Q.confetti(h.querySelector(".pk-wbox") || h, st === 3 ? 120 : 60);
    } else render(G);
  });
  h.querySelectorAll("[data-act]").forEach(b => b.onclick = () => {
    const a = b.dataset.act;
    if (a === "go") { G.stage = "play"; G.lv = 0; G.pick = []; sfx("start"); render(G); }
    else if (a === "reset" || a === "retry") { G.pick = []; G.stage = "play"; G.hintId = null; render(G); }
    else if (a === "next") { if (G.lv >= G.L.length - 1) { G.stage = "end"; render(G); sfx("end"); Q && Q.confetti(h.querySelector(".pk-end") || h, 150); } else { G.lv++; G.pick = []; G.stage = "play"; G.hintId = null; render(G); } }
    else if (a === "again") { G.stage = "intro"; G.stars = [0, 0, 0, 0]; render(G); }
    else if (a === "mute") { Q && Q.setMute(!Q.mute()); b.innerHTML = Q.ico(Q.mute() ? "off" : "on"); }
    else if (a === "hint") {
      const Lv = G.L[G.lv]; let best = null, bv = Infinity;
      if (G.pick.length < Lv.k) CARDS.filter(c => !G.pick.includes(c.id)).forEach(c => { const v = runC(G.pick.concat(c.id)).coil; if (v < bv) { bv = v; best = c.id; } });
      else { const wrong = G.pick.find(id => !Lv.best.ids.includes(id)); best = wrong || null; }
      G.hintId = best; render(G);
    }
  });
}
function relang(G) { if (G) render(G); }
root.PEAK = { make, relang, levels, run };
})(window);
