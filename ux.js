/* Visual and reading layer, on top of the site as built. It changes no
   number, formula, assumption or text of the project: it adds a short
   plain-language opening to the content pages with a map of their
   sections, explains technical terms on tap, lets the key numbers count up
   once, tidies cards, tables and controls, and adds a way back to the top.
   Colours stay the site's own; the type stays Thmanyah. */
(function (root) {
"use strict";
const RM = root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
const ar = () => (typeof LANG !== "undefined" ? LANG : "ar") !== "en";
const curGroup = () => { try { return GROUPS.find(x => x.id === view); } catch (e) { return null; } };
const T = (a, e) => ar() ? a : e;

/* ── the opening of each content page ── */
const INTRO = {
  inside:  { t: ["من الداخــل", "Inside"], d: ["مقطع في المحل يُظهر الحرارة وهي تتحرّك. كل سهم حجمه بقدر ما ينقله من حرارة، فترى من النظرة الأولى أين الحمل الأكبر.", "A cut through the shop with the heat moving. Each arrow is sized by the heat it carries, so the biggest loads show at a glance."], i: "cut", q: ["أيّ سهم هو الأكبر عند الساعة ٨ مساءً، ولماذا؟", "Which arrow is the biggest at 8 pm, and why?"], a: ["سهم الباب: ٨٫٢ كيلوواط. الزحام بعد صلاة العشاء يُبقي الباب يُفتح والهواء خارجه ما زال ٤٢٫٥ درجة.", "The door’s: 8.2 kW. The evening crowd keeps it opening while the air outside is still 42.5 °C."] },
  compare: { t: ["المقــارنة", "Compare"], d: ["ماذا لو صُمّم المحل بطريقة أخرى؟ هنا تغيّر القرارات بنفسك، وترى الحمل يتغيّر أمامك.", "What if the shop were designed another way? Change the decisions yourself and watch the load change."], i: "scale", q: ["ماذا يحدث للذروة لو اتّجهت الواجهة الزجاجية إلى الغرب؟", "What happens to the peak if the glazed front faces west?"], a: ["ترتفع بنحو ٢٫٧ كيلوواط، لأن شمس العصر تضرب الزجاج مباشرة. ولهذا اتّجهت الواجهة إلى الجنوب تحت المظلة.", "It rises by about 2.7 kW, because the afternoon sun strikes the glass directly. That is why the front faces south under the canopy."] },
  air:     { t: ["الهــواء والتبريد", "Air and cold"], d: ["تتبّع رحلة الهواء: يمرّ على ملف التبريد فيبرد ويجفّ، ثم يدخل المحل، ثم يعود. وترى كيف تساعد الثلاجات المفتوحة في التبريد.", "Follow the air: it passes the cooling coil, cools and dries, enters the shop, then returns. And see how the open cases help."], i: "air", q: ["لماذا يخرج الهواء من ملف التبريد بدرجة ١٣ لا ٢٤؟", "Why does the air leave the coil at 13 °C, not 24 °C?"], a: ["ليحمل حرارة المحل معه: ١٣٧٥ لترًا في الثانية أبرد من الغرفة بإحدى عشرة درجة تحمل ١٨٫٦ كيلوواط، وهي الحمل المحسوس كله.", "To carry the shop’s heat away: 1,375 L/s at 11 K below the room removes 18.6 kW, the whole sensible load."] },
  numbers: { t: ["الأرقــام", "The numbers"], d: ["كل حرارة تدخل المحل لها مصدر: الشمس والجدران والناس والإضاءة والهواء. هنا كل مصدر برقمه، ساعةً بساعة.", "Every bit of heat has a source: the sun, the walls, people, lights, air. Here each source has its number, hour by hour."], i: "bars", q: ["أيّ مصدر حرارة يُخفض بأقل تكلفة وأكبر أثر؟", "Which source of heat is cut most cheaply and most effectively?"], a: ["الباب. غرفة المدخل وحدها تخفض الذروة ٥٫٥ كيلوواط، أكثر من أي إجراء آخر، وثمنها باب ثانٍ.", "The door. A vestibule alone cuts the peak by 5.5 kW, more than any other measure, for the price of a second door."] },
  decision:{ t: ["القــرار", "The decision"], d: ["بعد معرفة الحمل نختار أجهزة التكييف التي تكفيه، ونرسم توزيعها في المحل.", "Once the load is known, we choose units that cover it and lay them out in the shop."], i: "unit", q: ["لماذا لم يُختر النظام الأرخص؟", "Why was the cheapest system not chosen?"], a: ["المكيّفات الجدارية أرخص، لكنها لا تُدخل هواء التهوية الذي يشترطه الكود، ولا تُقسَّم إلى مناطق، ولا تسترجع حرارة الثلاجات.", "Wall splits cost less, but they cannot bring in the outdoor air the code requires, cannot be zoned, and cannot reclaim the cases’ heat."] },
  files:   { t: ["المــلفات", "Files"], d: ["كل ما سُلّم في المشروع للتنزيل: المخططات، وملف الحسابات، وورقة نشاط للمحاضرة.", "Everything delivered, to download: the drawings, the calculation workbook and a classroom activity sheet."], i: "file" }
};
const ICON = {
  cut: '<path d="M3 20h18"/><path d="M5 20V9l7-5 7 5v11"/><path d="M9 14h6M12 11v6"/>',
  scale: '<path d="M12 4v16M5 20h14"/><path d="M5 8h14"/><path d="M5 8l-3 6h6zM19 8l-3 6h6z"/>',
  air: '<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h16a3 3 0 1 1-3 3"/><path d="M3 16h8"/>',
  bars: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  unit: '<rect x="3" y="6" width="18" height="10" rx="2"/><path d="M7 12h10M8 20l1-4M16 20l-1-4"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'
};
const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

function sectionTitle(el) {
  const h = el.querySelector(".panel>h2, .xh, h2, h3"); if (!h) return "";
  let t = h.innerText || h.textContent || "";
  h.querySelectorAll(".n,.r").forEach(x => { const s = (x.innerText || "").trim(); if (s) t = t.replace(s, ""); });
  return t.replace(/\s+/g, " ").replace(/^[\d٠-٩]+\s*/, "").trim().slice(0, 34);
}
/* ── the visitor's own trail: their name, the pages they have seen ── */
const who = () => (typeof UNAME !== "undefined" && UNAME) ? UNAME : "";
const whoH = () => who() ? `<bdi class="uname">${who().replace(/[<>&"]/g, "")}</bdi>` : "";
const SEENK = "smartmart_seen";
const seen = () => { try { return JSON.parse(localStorage.getItem(SEENK) || "[]"); } catch (e) { return []; } };
function markSeen(id) { try { const a = seen(); if (!a.includes(id)) { a.push(id); localStorage.setItem(SEENK, JSON.stringify(a)); } } catch (e) {} }
root.UXSEEN = seen;
function trail(cur) {
  const G = (typeof GROUPS !== "undefined") ? GROUPS : []; if (!G.length) return "";
  const s = seen(), n = G.filter(g => s.includes(g.id)).length;
  const dots = G.map(g => `<i class="${g.id === cur ? "now" : s.includes(g.id) ? "ok" : ""}" title="${T(g.ar, g.en)}"></i>`).join("");
  const lab = who() ? T(`محطات ${whoH()}`, `${whoH()}'s trail`) : T("محطاتك في الموقع", "Your trail");
  const cnt = ar() ? `${n.toLocaleString("ar-EG")} من ${G.length.toLocaleString("ar-EG")}` : `${n} of ${G.length}`;
  return `<div class="gi-trail"><span class="gl2">${lab}</span><span class="gd">${dots}</span><span class="gc">${cnt}</span></div>`;
}
let introIO = null;
function intro(g) {
  const host = document.getElementById("gIntro"); if (!host) return;
  const c = INTRO[g.id];
  if (!c) { host.innerHTML = ""; host.hidden = true; return; }
  host.hidden = false; host.setAttribute("dir", ar() ? "rtl" : "ltr");
  const secs = g.s.map(v => ({ v, el: document.getElementById("v-" + v) })).filter(x => x.el && !x.el.hidden && x.el.offsetHeight > 30);
  const chips = secs.length > 1 ? `<div class="gi-map" role="navigation" aria-label="${T("أقسام هذه الصفحة", "Sections on this page")}">
      <span class="gi-lbl">${T("في هذه الصفحة", "On this page")}</span>
      ${secs.map((x, k) => `<button data-v="${x.v}"><b>${(k + 1).toLocaleString(ar() ? "ar-EG" : "en")}</b>${sectionTitle(x.el) || x.v}</button>`).join("")}</div>` : "";
  host.innerHTML = `<div class="gi">
    <div class="gi-ic">${svg(ICON[c.i])}</div>
    <div class="gi-tx"><h1 class="gi-t">${T(c.t[0], c.t[1])}</h1><p class="gi-d">${T(c.d[0], c.d[1])}</p>${trail(g.id)}</div></div>
    ${c.q ? `<div class="gi-q"><div class="gi-qh">${who() ? T(`سؤال لـ${whoH()}`, `A question for ${whoH()}`) : T("سؤال للتفكير", "Something to think about")}</div>
      <div class="gi-qq">${T(c.q[0], c.q[1])}</div>
      <button class="gi-qb" aria-expanded="false">${T("فكّر ثم اكشف الجواب", "Think, then reveal the answer")}</button>
      <div class="gi-qa" hidden>${T(c.a[0], c.a[1])}</div></div>` : ""}${chips}`;
  const qb = host.querySelector(".gi-qb"); if (qb) qb.onclick = () => { const a = host.querySelector(".gi-qa"); const o = a.hidden; a.hidden = !o; qb.setAttribute("aria-expanded", String(o)); qb.textContent = o ? T("أخفِ الجواب", "Hide the answer") : T("فكّر ثم اكشف الجواب", "Think, then reveal the answer"); };
  host.querySelectorAll(".gi-map button").forEach(b => b.onclick = () => {
    const el = document.getElementById("v-" + b.dataset.v); if (!el) return;
    const y = el.getBoundingClientRect().top + scrollY - 118;
    scrollTo({ top: y, behavior: RM ? "auto" : "smooth" });
  });
  // where am I: light the chip of the section in view
  if (introIO) introIO.disconnect();
  if (secs.length > 1 && "IntersectionObserver" in root) {
    introIO = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) host.querySelectorAll(".gi-map button").forEach(b => b.classList.toggle("on", b.dataset.v === e.target.id.slice(2))); });
    }, { rootMargin: "-35% 0px -55% 0px" });
    secs.forEach(x => introIO.observe(x.el));
  }
}

/* ── plain-language help for technical terms: tap or hover ── */
const GLOSS = [
  [/\bCLTD\b/, "فرق درجات الحرارة المكافئ: رقم من جداول الكتاب يحوّل حرارة الشمس والهواء على الجدار إلى حرارة تدخل المحل، مع تأخّر الجدار الثقيل.", "Cooling load temperature difference: a table value that turns sun and outdoor heat on a wall into heat entering the room, including the lag of heavy walls."],
  [/\bSHGC\b/, "نسبة حرارة الشمس التي تعبر الزجاج. كلما صغرت قلّت الشمس الداخلة.", "The share of the sun's heat that passes through the glass. Smaller means less sun gets in."],
  [/\bBTU\/h\b/, "وحدة قدرة التبريد في السوق. كل ١٢٠٠٠ منها تساوي طن تبريد واحد، أي ٣٫٥ كيلوواط تقريبًا.", "The unit air conditioners are sold in. 12,000 BTU/h is one ton of refrigeration, about 3.5 kW."],
  [/\bEER\b/, "كفاءة المكيّف: كم يبرّد مقابل كل واط كهرباء. كلما كبر الرقم كان أوفر.", "Efficiency: how much cooling per watt of electricity. Higher is cheaper to run."],
  [/\bCOP\b/, "كفاءة المضخة الحرارية: كم وحدة حرارة تنقلها مقابل وحدة كهرباء واحدة.", "How many units of heat the machine moves for each unit of electricity."],
  [/\bW\/m²K\b|\bW\/m²·K\b/, "معامل انتقال الحرارة: كم واطًا يعبر كل متر مربع لكل درجة فرق بين الداخل والخارج. الأصغر عزله أفضل.", "Heat transfer coefficient: watts through each square metre per degree of difference. Smaller insulates better."],
  [/طن تبريد|tons? of refrigeration/i, "وحدة سعة التكييف في السوق، وتساوي ٣٫٥ كيلوواط تقريبًا: الحرارة التي يمتصّها ذوبان طن من الثلج في يوم.", "The market unit of cooling capacity, about 3.5 kW: the heat taken in by a ton of ice melting over a day."],
  [/الحمل الكامن|latent load/i, "الحرارة المخزّنة في الرطوبة. يزيلها المكيّف بتكثيف بخار الماء، لا بخفض درجة الحرارة.", "Heat carried by moisture. The unit removes it by condensing water vapour, not by lowering the temperature."],
  [/الحمل المحسوس|sensible load/i, "الحرارة التي ترفع درجة حرارة الهواء، وتقيسها بميزان الحرارة.", "Heat that raises the air temperature, the kind a thermometer shows."],
  [/التسرّب|infiltration/i, "هواء خارجي حار يدخل المحل من الباب والشقوق دون أن نُدخله عمدًا.", "Hot outdoor air that leaks in through the door and gaps without being brought in on purpose."],
  [/معامل خط الظل|shade line factor/i, "رقم يحدّد طول ظل المظلة على الزجاج: طول الظل يساوي عمق المظلة مضروبًا فيه.", "Sets how far a canopy's shadow reaches down the glass: shadow length = canopy depth × the factor."]
];
const SKIP = "SCRIPT,STYLE,SVG,CANVAS,BUTTON,INPUT,TEXTAREA,SELECT,OPTION,A,ABBR,H1,H2,TH,LABEL";
function glossify(scope) {
  if (!scope) return;
  const used = new Set([...scope.querySelectorAll(".gl")].map(x => +x.dataset.k));
  const w = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, { acceptNode: n => {
    if (!n.nodeValue || n.nodeValue.length < 3) return NodeFilter.FILTER_REJECT;
    if (!n.parentElement || !n.parentElement.getClientRects().length) return NodeFilter.FILTER_REJECT;
    let p = n.parentElement;
    while (p && p !== scope) { if (SKIP.includes(p.tagName) || p.classList.contains("gl") || p.closest("[data-noglos],svg,.chips,.ctl,.gi-map,nav")) return NodeFilter.FILTER_REJECT; p = p.parentElement; }
    return NodeFilter.FILTER_ACCEPT; } });
  const nodes = []; let n; while ((n = w.nextNode())) nodes.push(n);
  for (const node of nodes) {
    for (let k = 0; k < GLOSS.length; k++) {
      if (used.has(k)) continue;
      const m = GLOSS[k][0].exec(node.nodeValue); if (!m) continue;
      used.add(k);
      const r = document.createRange(); r.setStart(node, m.index); r.setEnd(node, m.index + m[0].length);
      const s = document.createElement("span"); s.className = "gl"; s.tabIndex = 0; s.dataset.k = k;
      s.setAttribute("role", "button"); s.setAttribute("aria-label", m[0] + " — " + T(GLOSS[k][1], GLOSS[k][2]));
      try { r.surroundContents(s); } catch (e) {}
      break;   // one term per text node; the next pass of the loop sees the rest
    }
  }
}
let tipEl = null;
function showTip(s) {
  const k = +s.dataset.k; if (!GLOSS[k]) return;
  if (!tipEl) { tipEl = document.createElement("div"); tipEl.className = "gltip"; tipEl.setAttribute("role", "tooltip"); document.body.appendChild(tipEl); }
  tipEl.setAttribute("dir", ar() ? "rtl" : "ltr");
  tipEl.innerHTML = `<b>${s.textContent}</b>${T(GLOSS[k][1], GLOSS[k][2])}`;
  tipEl.classList.add("on");
  const r = s.getBoundingClientRect(), w = Math.min(300, innerWidth - 24);
  tipEl.style.width = w + "px";
  let x = r.left + r.width / 2 - w / 2; x = Math.max(12, Math.min(innerWidth - w - 12, x));
  const h = tipEl.offsetHeight; let y = r.top - h - 10; if (y < 60) y = r.bottom + 10;
  tipEl.style.left = x + "px"; tipEl.style.top = y + "px";
}
const hideTip = () => tipEl && tipEl.classList.remove("on");
document.addEventListener("click", e => { const s = e.target.closest && e.target.closest(".gl"); if (s) { e.stopPropagation(); showTip(s); } else hideTip(); }, true);
document.addEventListener("mouseover", e => { const s = e.target.closest && e.target.closest(".gl"); if (s && matchMedia("(hover:hover)").matches) showTip(s); });
document.addEventListener("mouseout", e => { if (e.target.closest && e.target.closest(".gl") && matchMedia("(hover:hover)").matches) hideTip(); });
document.addEventListener("focusin", e => { if (e.target.classList && e.target.classList.contains("gl")) showTip(e.target); });
document.addEventListener("focusout", hideTip);
addEventListener("scroll", hideTip, { passive: true });

/* ── the key numbers count up the first time they come into view ── */
const counted = new WeakSet();
let cuIO = null;
function countUp(el) {
  if (counted.has(el) || RM) return; counted.add(el);
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let tn = null, n;
  while ((n = w.nextNode())) if (/\d/.test(n.nodeValue)) { tn = n; break; }
  if (!tn) return;
  const m = /([\d,]*\.?\d+)/.exec(tn.nodeValue); if (!m) return;
  const raw = m[1], val = parseFloat(raw.replace(/,/g, "")), dec = (raw.split(".")[1] || "").length, comma = raw.includes(",");
  if (!isFinite(val) || val === 0) return;
  const pre = tn.nodeValue.slice(0, m.index), post = tn.nodeValue.slice(m.index + raw.length);
  const fmt = v => { let s = v.toFixed(dec); if (comma) { const [a, b] = s.split("."); s = a.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (b ? "." + b : ""); } return s; };
  const t0 = performance.now(), dur = 900;
  const step = now => { const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
    tn.nodeValue = pre + fmt(val * e) + post; if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function armCount(scope) {
  if (!("IntersectionObserver" in root) || RM) return;
  if (!cuIO) cuIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { countUp(e.target); cuIO.unobserve(e.target); } }), { threshold: 0.6 });
  scope.querySelectorAll(".ucards .v, .dh .card .v, .xd .fact .v").forEach(el => cuIO.observe(el));
}

/* ── the end of the idea page: greet by name, tick what has been seen ── */
function personalNext() {
  const h = document.querySelector("#nxBody .nx h3"); if (!h) return;
  if (who()) h.innerHTML = T(`إلى أين الآن، ${whoH()}؟`, `Where next, ${whoH()}?`);
  const s = seen();
  document.querySelectorAll("#nxBody .nxc").forEach(c => { c.classList.toggle("done", s.includes(c.dataset.g));
    if (!c.querySelector(".nxd")) c.insertAdjacentHTML("beforeend", `<span class="nxd">${T("تمّت زيارتها", "Visited")}</span>`); });
}

/* ── back to the top, on long pages ── */
function topBtn() {
  if (document.getElementById("toTop")) return;
  const b = document.createElement("button"); b.id = "toTop"; b.type = "button";
  b.innerHTML = svg('<path d="M12 19V5M5 12l7-7 7 7"/>');
  b.onclick = () => scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" });
  document.body.appendChild(b);
  const up = () => { const on = scrollY > innerHeight * 1.4; b.classList.toggle("on", on); b.setAttribute("aria-label", T("إلى الأعلى", "Back to top")); };
  addEventListener("scroll", up, { passive: true }); up();
}

const CSS = `
/* the opening of each content page */
#gIntro{margin:6px 0 18px}
#gIntro[hidden]{display:none}
.gi{display:flex;gap:16px;align-items:center;padding:22px 24px;border-radius:20px;
  background:radial-gradient(120% 140% at 100% 0%,rgba(181,23,158,.10),transparent 55%),radial-gradient(90% 120% at 0% 100%,rgba(247,127,0,.10),transparent 60%),#FBF9FC;
  border:1px solid rgba(45,11,89,.08)}
.gi-ic{flex:none;width:56px;height:56px;border-radius:16px;display:grid;place-items:center;color:#fff;
  background:linear-gradient(135deg,#2D0B59,#7B1FA2 60%,#B5179E);box-shadow:0 10px 24px -12px rgba(123,31,162,.8)}
.gi-ic svg{width:28px;height:28px}
.gi-t{margin:0;font-family:var(--disp);font-weight:700;font-size:clamp(30px,5vw,44px);line-height:1.15;color:var(--ink);overflow-wrap:anywhere}
.gi-d{margin:6px 0 0;font-family:var(--text);font-size:15.5px;line-height:1.75;color:var(--dim);max-width:68ch}
.gi-map{position:sticky;top:50px;z-index:20;display:flex;gap:6px;align-items:center;overflow-x:auto;scrollbar-width:none;margin-top:10px;padding:8px 4px;
  background:rgba(255,255,255,.9);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.gi-map::-webkit-scrollbar{display:none}
.gi-lbl{flex:none;font-size:11px;color:var(--dim);margin-inline-end:4px}
.gi-map button{flex:none;display:inline-flex;align-items:center;gap:7px;font:inherit;font-size:12.5px;padding:6px 12px 6px 7px;border-radius:999px;
  border:1px solid rgba(45,11,89,.12);background:#fff;color:var(--ink);cursor:pointer;transition:background .25s,border-color .25s,color .25s,transform .2s}
html[dir=rtl] .gi-map button{padding:6px 7px 6px 12px}
.gi-map button b{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#F1EAF5;color:#7B1FA2;font-size:11px;font-weight:600}
.gi-map button:hover{border-color:#B5179E}
.gi-map button:active{transform:scale(.96)}
.gi-map button.on{background:#18131F;color:#fff;border-color:#18131F}
.gi-map button.on b{background:linear-gradient(135deg,#F77F00,#FCE38A);color:#18131F}
@media(max-width:600px){.gi{padding:16px;gap:12px;align-items:flex-start}.gi-ic{width:44px;height:44px;border-radius:13px}.gi-ic svg{width:22px;height:22px}.gi-d{font-size:14px}}

/* cards: soft, rounded, lifted; their title band tinted */
.panel{border:1px solid rgba(45,11,89,.09)!important;border-radius:18px!important;overflow:hidden;
  box-shadow:0 1px 0 rgba(45,11,89,.04),0 18px 40px -30px rgba(45,11,89,.45)}
.panel>h2{background:linear-gradient(180deg,#FBF9FC,#F7F3F9);border-bottom:1px solid rgba(45,11,89,.08)!important;padding-top:12px!important;padding-bottom:12px!important}
.panel>h2 .n{display:inline-grid;place-items:center;min-width:26px;height:20px;padding:0 6px;border-radius:999px;background:#F1EAF5;color:#7B1FA2!important;font-weight:600!important}
@media(hover:hover){.panel:hover{box-shadow:0 1px 0 rgba(45,11,89,.05),0 24px 48px -28px rgba(45,11,89,.55)}}

/* tables: header band, quiet rows, a highlight under the pointer */
.panel table th{background:#F7F3F9;padding-top:8px;padding-bottom:8px}
.panel table tbody tr:nth-child(even) td{background:rgba(247,243,249,.55)}
@media(hover:hover){.panel table tbody tr:hover td{background:#FFF6E6}}
.panel table td,.panel table th{padding-inline:8px}

/* controls: one clear focus ring, a press you can feel */
:focus-visible{outline:2px solid #B5179E;outline-offset:2px;border-radius:6px}
button{-webkit-tap-highlight-color:transparent}
button:not(:disabled):not(.qz-o):not(.qz-go):not(.pk-card):active{transform:scale(.97)}
.qz button,.pk button{touch-action:manipulation}
.chips button{border-radius:999px!important;transition:background .2s,color .2s,border-color .2s}
input[type=range]{accent-color:#7B1FA2}

/* explained terms */
.gl{border-bottom:1.5px dotted #B5179E;cursor:help;border-radius:2px;transition:background .2s}
.gl:hover,.gl:focus{background:#FBEFF8;outline:none}
.gltip{position:fixed;z-index:200;pointer-events:none;opacity:0;transform:translateY(6px);transition:opacity .2s,transform .2s;
  background:#18131F;color:#F4F0EA;border-radius:12px;padding:10px 13px;font-size:13px;line-height:1.65;box-shadow:0 14px 34px -10px rgba(0,0,0,.45)}
.gltip.on{opacity:1;transform:none}
.gltip b{display:block;color:#FCE38A;font-size:12px;margin-bottom:2px}

/* back to the top */
#toTop{position:fixed;z-index:70;bottom:18px;inset-inline-end:18px;width:44px;height:44px;border-radius:50%;border:0;cursor:pointer;
  display:grid;place-items:center;color:#fff;background:#18131F;box-shadow:0 10px 24px -8px rgba(24,19,31,.6);
  opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .3s,transform .3s}
#toTop svg{width:18px;height:18px}
#toTop.on{opacity:1;transform:none;pointer-events:auto}
@media(prefers-reduced-motion:reduce){.gi-map button,.gltip,#toTop{transition:none}}
/* the visitor's trail and the question for them */
.gi-trail{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px;font-size:12px;color:var(--dim)}
.gi-trail .gl2{font-weight:700;color:#7B1FA2}
.gi-trail .gd{display:inline-flex;gap:4px}
.gi-trail .gd i{width:9px;height:9px;border-radius:50%;background:#E4DCEA;display:inline-block}
.gi-trail .gd i.ok{background:linear-gradient(135deg,#7B1FA2,#B5179E)}
.gi-trail .gd i.now{background:#F77F00;box-shadow:0 0 0 3px rgba(247,127,0,.2)}
.gi-q{margin-top:12px;padding:16px 20px;border-radius:16px;background:#18131F;color:#F4F0EA;position:relative;overflow:hidden}
.gi-q::after{content:"";position:absolute;inset:auto -40px -60px auto;width:180px;height:180px;border-radius:50%;background:radial-gradient(circle,rgba(247,127,0,.35),transparent 70%);pointer-events:none}
.gi-qh{font-size:11px;letter-spacing:.14em;color:#FCE38A;font-weight:700}
.gi-qh .uname{letter-spacing:0;font-size:13px}
.gi-qq{font-family:var(--disp);font-size:clamp(18px,2.4vw,22px);line-height:1.4;margin:4px 0 10px;position:relative;z-index:1}
.gi-qb{position:relative;z-index:1;font:inherit;font-size:13px;border-radius:999px;padding:7px 14px;border:1px solid rgba(252,227,138,.5);background:rgba(255,255,255,.06);color:#FCE38A;cursor:pointer}
.gi-qb:hover{background:rgba(252,227,138,.14)}
.gi-qa{position:relative;z-index:1;margin-top:10px;font-size:14.5px;line-height:1.8;border-inline-start:3px solid #F77F00;padding-inline-start:12px;animation:qaIn .35s ease}
@keyframes qaIn{from{opacity:0;transform:translateY(4px)}}
.nxc .nxd{display:none;font-size:11px;font-weight:700;color:#7B1FA2;margin-top:4px}
.nxc.done .nxd{display:inline-block}
.nxc.done{border-color:rgba(123,31,162,.35)}
`;

function after(g) {
  markSeen(g.id);
  intro(g);
  if (g.id === "idea") setTimeout(personalNext, 80);
  setTimeout(() => {
    g.s.forEach(v => { const el = document.getElementById("v-" + v); if (el && !el.hidden) { glossify(el); armCount(el); } });
  }, 60);
}
function init() {
  if (!document.getElementById("uxcss")) { const s = document.createElement("style"); s.id = "uxcss"; s.textContent = CSS; document.head.appendChild(s); }
  const main = document.querySelector("main");
  if (main && !document.getElementById("gIntro")) { const d = document.createElement("div"); d.id = "gIntro"; d.hidden = true; main.prepend(d); }
  topBtn();
  const orig = root.showGroup;
  if (typeof orig === "function" && !orig.__ux) {
    const wrapped = function (id) { const r = orig.apply(this, arguments); const g = curGroup(); if (g) after(g); return r; };
    wrapped.__ux = true; root.showGroup = wrapped;
  }
  const od = root.draw;   // the page redraws content on every change: re-apply the term help
  if (typeof od === "function" && !od.__ux) {
    let tm = 0;
    const wd = function () { const r = od.apply(this, arguments); const g = curGroup();
      clearTimeout(tm); if (g) tm = setTimeout(() => g.s.forEach(v => { const el = document.getElementById("v-" + v); if (el && !el.hidden) { glossify(el); armCount(el); } }), 120); return r; };
    wd.__ux = true; root.draw = wd;
  }
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})(window);
