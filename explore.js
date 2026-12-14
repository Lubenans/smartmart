/* Explorable pages, after the best teaching sites on the web:
   - "A day in the life" (neal.fun, The Pudding): scroll from dawn to midnight.
   - Guess before you see (Brilliant): the visitor commits to a guess first.
   - The story of the load (The Pudding) with a small live model inside the
     text (Bartosz Ciechanowski).
   - Guided challenges over the what-if controls (Nicky Case).
   Every number comes from the engine at the design inputs; nothing is typed in.
   Uses the page's globals: SM, R, IN, L, fmt, hh, storeSVG, recompute,
   showGroup, inView, TICKS, LANG, UNAME, nameHTML. */
(function (root) {
"use strict";
const XN = x => `<span dir="ltr" class="xn">${x}</span>`;
const KW = (v, d = 1) => XN(fmt(v / 1000, d) + " kW");
let DES = null;                                   // the design case, fixed
const des = () => DES || (DES = SM.run({}));
const ar = () => LANG === "ar";
const CL = { warm: "#EA7406", cold: "#4F2276", ink: "#18131F", dim: "#523E69", rule: "#AFAAB6" };

/* where the heat comes from at hour index i, summed over the zones */
function comps(r, i) {
  const Z = r.zones.map(z => z.hrs[i]), s = k => Z.reduce((a, z) => a + z[k], 0), b = r.bld[i];
  return [
    { k: "env",  ar: "الجدران والسقف والزجاج", en: "Walls, roof and glass", v: s("envelope"), c: "#FA9231" },
    { k: "ppl",  ar: "الناس",                  en: "People",                v: s("people_s") + s("people_l"), c: "#EA7406" },
    { k: "lit",  ar: "الإضاءة",                en: "Lighting",              v: s("lights"), c: "#FA8E28" },
    { k: "eq",   ar: "الأجهزة",                en: "Equipment",             v: s("equip"), c: "#8E7B6A" },
    { k: "door", ar: "الهواء الداخل من الباب",  en: "Air through the door",  v: s("inf_s") + s("inf_l"), c: "#EA7406" },
    { k: "vent", ar: "الهواء النقي",            en: "Fresh air",             v: b.vent_s + b.vent_l, c: "#FA973A" },
    { k: "duct", ar: "مجاري الهواء",            en: "Ducts",                 v: b.duct, c: "#A9A4B0" },
    { k: "cr",   ar: "الثلاجات المفتوحة تسحب",   en: "Open cases remove",     v: s("credit_s") + s("credit_l"), c: "#4F2276" }
  ];
}
/* one horizontal bar: positive sources stacked, the cases' credit shown as
   a cold block taken back off the end, and a mark at the net coil load */
function stackBar(list, scale, show) {
  const pos = list.filter(x => x.v > 0 && (!show || show.includes(x.k)));
  const cr = list.find(x => x.k === "cr");
  const tot = pos.reduce((a, x) => a + x.v, 0);
  const useCr = cr && (!show || show.includes("cr")) ? -cr.v : 0;
  const pct = v => (v / scale * 100).toFixed(2) + "%";
  return `<div class="xbar">${pos.map(x => `<i style="width:${pct(x.v)};background:${x.c}" title="${ar() ? x.ar : x.en}"></i>`).join("")}
    ${useCr ? `<b class="xcr" style="width:${pct(useCr)};inset-inline-start:${pct(tot - useCr)}"></b>` : ""}</div>`;
}
function legend(list, show) {
  return `<div class="xleg">${list.filter(x => !show || show.includes(x.k)).map(x =>
    `<span><i style="background:${x.c}"></i>${ar() ? x.ar : x.en} ${KW(Math.abs(x.v))}</span>`).join("")}</div>`;
}

/* ═════════ shared styles ═════════ */
const CSS = `
.xn{unicode-bidi:isolate;display:inline-block}
.xwrap{max-width:1180px;margin:0 auto}
.xkick{font-size:11px;letter-spacing:.14em;color:var(--cold);font-weight:500;margin-bottom:8px}
.xh{font-family:var(--disp);font-size:clamp(28px,5vw,46px);line-height:1.15;margin:0 0 10px}
.xlead{font-family:var(--text);font-size:16.5px;line-height:1.75;color:var(--dim);max-width:62ch}
.xbar{position:relative;display:flex;height:16px;border-radius:3px;overflow:hidden;background:#F1F0F2}
.xbar i{display:block;height:100%;transition:width .5s cubic-bezier(.2,.7,.2,1)}
.xbar .xcr{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(135deg,rgba(79,34,118,.92) 0 5px,rgba(79,34,118,.55) 5px 9px);transition:all .5s}
.xleg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--dim);margin-top:8px}
.xleg i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-inline-end:5px;vertical-align:-1px}
.xbtn{font:inherit;font-size:13px;padding:9px 16px;border-radius:999px;border:1.4px solid var(--ink);background:var(--ink);color:#FFFFFF;cursor:pointer;transition:transform .2s,background .2s}
.xbtn:hover{transform:translateY(-1px)}
.xbtn.g{background:transparent;color:var(--ink)}
.xbtn[disabled]{opacity:.4;cursor:default;transform:none}
/* guess */
.xg{border:1px solid var(--rule);border-radius:14px;padding:18px 18px 16px;background:#FFFFFF;margin:14px 0}
.xg .q{font-family:var(--disp);font-size:20px;line-height:1.35;margin-bottom:12px}
.xg .row{display:flex;align-items:center;gap:14px}
.xg input[type=range]{flex:1;accent-color:var(--cold)}
.xg .gv{font-family:var(--disp);font-size:26px;min-width:4.4em;text-align:center}
.xg .trk{position:relative;height:34px;margin:6px 6px 0}
.xg .trk .ln{position:absolute;top:16px;left:0;right:0;height:2px;background:var(--rule)}
.xg .trk .dt{position:absolute;top:9px;width:16px;height:16px;border-radius:50%;margin-inline-start:-8px;transition:inset-inline-start 1.1s cubic-bezier(.2,.8,.2,1)}
.xg .trk .dt.u{background:#FFFFFF;border:2.5px solid var(--dim)}
.xg .trk .dt.a{background:var(--warm);box-shadow:0 0 0 5px rgba(234,116,6,.18)}
.xg .trk .gap{position:absolute;top:16px;height:2px;background:var(--warm);transition:all 1.1s}
.xg .res{margin-top:12px;display:none}
.xg.done .res{display:block;animation:xUp .6s both}
.xg .verdict{font-weight:700;color:var(--warm);margin-bottom:4px}
.xg .exp{font-family:var(--text);font-size:15px;line-height:1.75;color:var(--ink)}
.xg .ch{display:flex;flex-wrap:wrap;gap:8px}
.xg .ch button{font:inherit;font-size:14px;padding:9px 14px;border-radius:10px;border:1.3px solid var(--rule);background:#FFFFFF;cursor:pointer}
.xg .ch button[aria-pressed=true]{border-color:var(--ink);background:#F5F5F6}
.xg .ch button.ok{border-color:var(--warm);background:#FDF7E2}
.xg .golink{color:var(--cold);font-size:13px;text-decoration:underline;cursor:pointer}
@keyframes xUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
/* scrolly */
.xs{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:28px;margin-top:22px}
.xs .stage{position:sticky;top:52px;align-self:start;height:calc(100vh - 70px);display:flex;flex-direction:column;justify-content:center;gap:10px}
.xs .steps{padding:30vh 0 40vh}
.xs .st{min-height:72vh;display:flex;align-items:center}
.xs .st>div{background:rgba(255,255,255,.94);border:1px solid var(--rule);border-radius:14px;padding:18px 18px;font-family:var(--text);font-size:16px;line-height:1.8;box-shadow:0 10px 30px rgba(24,19,31,.07);opacity:.35;transition:opacity .5s,transform .5s;transform:translateY(10px)}
.xs .st.on>div{opacity:1;transform:none}
.xs .st .t{font-family:var(--disp);font-size:19px;margin-bottom:6px;color:var(--ink)}
.xs .st b{color:var(--warm)}
@media (max-width:860px){
  .xs{display:block}
  .xs .stage{height:auto;top:44px;z-index:1;background:rgba(255,255,255,.96);padding:8px 0 10px;border-bottom:1px solid var(--rule)}
  .xs .steps{position:relative;z-index:2;padding:6vh 0 30vh}
  .xs .st{min-height:62vh;align-items:flex-end}
  .xs .st:not(.on)>div{opacity:0}
}
/* day */
.xd .sky{position:relative;height:74px;border-radius:12px;overflow:hidden;transition:background 1s}
.xd .sky svg{position:absolute;inset:0;width:100%;height:100%}
.xd .clock{position:absolute;inset-inline-start:14px;top:10px;color:#FFFFFF;font-family:var(--disp);font-size:30px;text-shadow:0 1px 8px rgba(0,0,0,.25)}
.xd .temp{position:absolute;inset-inline-end:14px;top:14px;color:#FFFFFF;font-size:13px;text-align:end;text-shadow:0 1px 6px rgba(0,0,0,.3)}
.xd .store{position:relative}
.xd .store svg{width:100%;height:auto;max-height:36vh;display:block}
.xd .meter{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}
.xd .meter .big{font-family:var(--disp);font-size:clamp(34px,6vw,54px);line-height:1}
.xd .meter .big small{font-size:.38em;color:var(--dim);margin-inline-start:6px}
.xd .meter .eq{font-size:13px;color:var(--dim)}
.xd .spark{width:100%;height:64px;display:block;direction:ltr}
.xd .end{margin:10px 0 30px}
.xd .facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:16px 0}
.xd .fact{border:1px solid var(--rule);border-radius:14px;padding:16px;background:#FFFFFF}
.xd .fact .v{font-family:var(--disp);font-size:34px;line-height:1.1;color:var(--warm)}
.xd .fact .s{font-family:var(--text);font-size:14.5px;line-height:1.7;color:var(--ink);margin-top:6px}
.xd .fact svg{display:block;margin-bottom:6px;color:var(--cold)}
@media (max-width:860px){ .xd .store svg{max-height:24vh} .xd .sky{height:56px} .xd .clock{font-size:24px} .xd .spark{height:44px} }
/* story */
.xst .stage .card{border:1px solid var(--rule);border-radius:14px;padding:12px;background:#15111C}
.xst .stage svg.sto{width:100%;height:auto;max-height:42vh;display:block}
.xst .tot{display:flex;align-items:baseline;gap:10px;margin-top:4px}
.xst .tot .big{font-family:var(--disp);font-size:clamp(30px,5vw,46px);line-height:1}
.xst .tot .lbl{font-size:13px;color:var(--dim)}
@keyframes xPulse{0%{r:6;opacity:.9}100%{r:26;opacity:0}}
.xpulse{animation:xPulse 1.6s ease-out infinite}
@media (max-width:860px){ .xst .stage svg.sto{max-height:26vh} }
/* mini model inside a paragraph */
.xm{margin:12px 0 4px;border-top:1px dashed var(--rule);padding-top:12px;font-family:var(--sans);font-size:13px;line-height:1.5}
.xm svg{width:100%;max-width:440px;margin:0 auto;height:auto;display:block;direction:ltr}
.xm .ctl{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:6px 10px;margin-top:8px}
.xm input[type=range]{width:100%;accent-color:var(--warm)}
.xm .o{font-family:var(--disp);font-size:16px;min-width:3.6em;text-align:center}
.xm .read{display:flex;gap:16px;flex-wrap:wrap;margin-top:8px;color:var(--dim)}
.xm .read b{font-family:var(--disp);font-size:18px;color:var(--ink);font-weight:700}
.xm .cap{font-size:12px;color:var(--dim);margin-top:6px}
/* challenges */
.xc{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
.xc .c{border:1px solid var(--rule);border-radius:14px;background:#FFFFFF;padding:16px;display:flex;flex-direction:column;gap:8px;transition:border-color .4s,box-shadow .4s}
.xc .c.act{border-color:var(--ink);box-shadow:0 8px 24px rgba(24,19,31,.1)}
.xc .c.ok{border-color:var(--warm)}
.xc .n{display:flex;align-items:center;gap:8px;font-size:11px;letter-spacing:.12em;color:var(--dim)}
.xc .n .ck{margin-inline-start:auto;color:var(--warm);opacity:0;transition:opacity .4s}
.xc .c.ok .ck{opacity:1}
.xc .t{font-family:var(--disp);font-size:18.5px;line-height:1.35}
.xc .g{font-family:var(--text);font-size:14.5px;line-height:1.7}
.xc .live{font-size:12.5px;color:var(--dim);border-top:1px dashed var(--rule);padding-top:8px}
.xc .live b{font-family:var(--disp);font-size:16px;color:var(--ink)}
.xc .hint,.xc .why{display:none;font-family:var(--text);font-size:14px;line-height:1.7;color:var(--dim)}
.xc .c.hn .hint{display:block}
.xc .c.ok .why{display:block;color:var(--ink);animation:xUp .6s both}
.xc .bt{display:flex;gap:8px;flex-wrap:wrap;margin-top:auto}
.xc .bt button{font-size:12.5px;padding:7px 13px}
.xprog{display:flex;align-items:center;gap:10px;margin:4px 0 14px;font-size:13px;color:var(--dim)}
.xprog .tr{flex:1;max-width:240px;height:6px;border-radius:9px;background:#F1F0F2;overflow:hidden}
.xprog .tr i{display:block;height:100%;background:var(--warm);transition:width .6s}
`;
function injectCSS() { if (document.getElementById("xcss")) return;
  const s = document.createElement("style"); s.id = "xcss"; s.textContent = CSS; document.head.appendChild(s); }

/* ═════════ guess before you see ═════════ */
const GS = {};                                  // guesses survive a redraw
function guessHTML(id, o) {
  const st = GS[id] || (GS[id] = { v: o.start, done: false });
  if (o.choices) return `<div class="xg${st.done ? " done" : ""}" data-g="${id}">
      <div class="q">${o.q()}</div>
      <div class="ch">${o.choices().map((c, k) => `<button data-c="${k}" aria-pressed="${st.v === k}" class="${st.done && k === o.right ? "ok" : ""}">${c}</button>`).join("")}</div>
      <div class="res"><div class="verdict"></div><div class="exp">${o.explain()}</div></div></div>`;
  return `<div class="xg${st.done ? " done" : ""}" data-g="${id}">
    <div class="q">${o.q()}</div>
    <div class="row"><input type="range" min="${o.min}" max="${o.max}" step="${o.step}" value="${st.v}" aria-label="${ar() ? "تخمينك" : "Your guess"}">
      <span class="gv">${XN(o.show(st.v))}</span>
      <button class="xbtn" data-a="rev">${ar() ? "اكشف" : "Reveal"}</button></div>
    <div class="trk"><div class="ln"></div><div class="gap"></div><div class="dt u"></div><div class="dt a"></div></div>
    <div class="res"><div class="verdict"></div><div class="exp">${o.explain()}</div></div></div>`;
}
function guessWire(host, id, o) {
  const box = host.querySelector(`[data-g="${id}"]`); if (!box) return;
  const st = GS[id];
  const verdict = () => {
    const v = box.querySelector(".verdict");
    if (o.choices) { v.textContent = st.v === o.right ? (ar() ? "إجابة صحيحة" : "Right") : (ar() ? "ليست هذه، والجواب الصحيح محدّد أعلاه" : "Not this one; the right answer is marked above"); return; }
    const a = o.answer(), e = Math.abs(st.v - a) / (o.tol || Math.max(1e-9, Math.abs(a)));
    v.textContent = e <= 0.1 ? (ar() ? "تخمين دقيق" : "Spot on")
      : e <= 0.25 ? (ar() ? "قريب جدًا" : "Very close")
      : (ar() ? "بعيد، وهذا متوقّع: الحدس هنا يخدع أغلب الناس" : "Far off, and that is normal: intuition misleads most people here");
  };
  const place = () => {
    if (o.choices) return;
    const pc = v => ((v - o.min) / (o.max - o.min) * 100) + "%";
    const u = box.querySelector(".dt.u"), a = box.querySelector(".dt.a"), g = box.querySelector(".gap");
    u.style.insetInlineStart = pc(st.v);
    const av = st.done ? o.answer() : st.v;
    a.style.insetInlineStart = pc(av); a.style.opacity = st.done ? 1 : 0;
    const l = Math.min(st.v, av), r = Math.max(st.v, av);
    g.style.insetInlineStart = pc(l); g.style.width = st.done ? `calc(${pc(r)} - ${pc(l)})` : "0";
  };
  if (o.choices) {
    box.querySelectorAll(".ch button").forEach(b => b.onclick = () => {
      if (st.done) return; st.v = +b.dataset.c; st.done = true;
      box.querySelectorAll(".ch button").forEach(x => { x.setAttribute("aria-pressed", +x.dataset.c === st.v); if (+x.dataset.c === o.right) x.classList.add("ok"); });
      box.classList.add("done"); verdict(); if (o.onDone) o.onDone();
    });
    if (st.done) verdict();
    return;
  }
  const inp = box.querySelector("input"), gv = box.querySelector(".gv"), btn = box.querySelector("[data-a=rev]");
  inp.oninput = () => { if (st.done) { inp.value = st.v; return; } st.v = +inp.value; gv.innerHTML = XN(o.show(st.v)); place(); };
  btn.onclick = () => { if (st.done) return; st.done = true; box.classList.add("done"); btn.disabled = true; inp.disabled = true;
    place(); verdict(); if (o.onDone) o.onDone(); };
  if (st.done) { btn.disabled = true; inp.disabled = true; verdict(); }
  place();
  if (st.done) requestAnimationFrame(place);
}

/* ═════════ A DAY IN THE LIFE OF THE GROCERY ═════════ */
const STEPS_DAY = [4, 8, 12, 16, 18, 20, 22, 24];
let dayBuilt = "", dayH = 4, dayDrawnH = -1;
function dayText(h) {
  const r = des(), b = r.bld[h - 1], pk = r.peak, P = Math.round(b.people), T = XN(fmt(b.to, 1) + "°");
  const door = comps(r, h - 1).find(x => x.k === "door").v;
  const A = {
    4: [`الرابعة فجرًا`, `المحل مغلق، والإضاءة على عُشرها. ومع ذلك لا يصل الحمل إلى الصفر: ${KW(b.coil)}، لأن الجدران والسقف ما زالت تُطلق حرارة الأمس. في الخارج ${T}.`],
    8: [`الثامنة صباحًا`, `يُفتح الباب، وتشتغل الإضاءة كاملة، ويدخل أول الزبائن. يقفز الحمل من ${KW(r.bld[6].coil)} إلى <b>${KW(b.coil)}</b> في ساعة واحدة.`],
    12: [`الظهر`, `الشمس فوق السقف تمامًا، لكن السقف ثقيل يخزّن الحرارة ولا يُطلقها فورًا. الحمل ${KW(b.coil)}، والحرارة في الخارج ${T}.`],
    16: [`الرابعة عصرًا`, `أحرّ ساعة في اليوم: ${T} في الخارج. يتوقّع أغلب الناس الذروة هنا، لكن الحمل <b>${KW(b.coil)}</b> فقط، لأن المحل شبه خالٍ: ${XN(P)} أشخاص.`],
    18: [`السادسة مساءً`, `يعود الناس من أعمالهم، والباب يُفتح أكثر فأكثر. الشمس تغيب، والحمل يرتفع رغم ذلك إلى ${KW(b.coil)}.`],
    20: [`الثامنة مساءً`, `بعد صلاة العشاء يمتلئ المحل: ${XN(P)} شخصًا، والباب لا يهدأ، والسقف يُطلق حرارة النهار. هذه هي الذروة: <b>${KW(b.coil)}</b>. الهواء الحار الداخل من الباب وحده ${KW(door)}.`],
    22: [`العاشرة ليلًا`, `الزحام يخفّ، والحرارة في الخارج تنزل إلى ${T}. الحمل ${KW(b.coil)}.`],
    24: [`منتصف الليل`, `يُغلق المحل. ينزل الحمل إلى ${KW(b.coil)}، وتبدأ الدورة من جديد.`]
  };
  const E = {
    4: [`4 a.m.`, `The shop is closed and the lights are at a tenth. Still the load is not zero: ${KW(b.coil)}, because the walls and roof are still giving back yesterday's heat. Outside: ${T}.`],
    8: [`8 a.m.`, `The door opens, the lights come fully on, the first customers walk in. The load jumps from ${KW(r.bld[6].coil)} to <b>${KW(b.coil)}</b> in one hour.`],
    12: [`Noon`, `The sun is straight over the roof, but a heavy roof stores heat before it releases it. The load is ${KW(b.coil)}; outside it is ${T}.`],
    16: [`4 p.m.`, `The hottest hour of the day: ${T} outside. Most people expect the peak here, yet the load is only <b>${KW(b.coil)}</b>, because the shop is nearly empty: ${XN(P)} people.`],
    18: [`6 p.m.`, `People come home from work and the door opens more and more. The sun is setting, and still the load climbs to ${KW(b.coil)}.`],
    20: [`8 p.m.`, `After the evening prayer the shop fills: ${XN(P)} people, the door never rests, the roof releases the day's heat. This is the peak: <b>${KW(b.coil)}</b>. Hot air through the door alone: ${KW(door)}.`],
    22: [`10 p.m.`, `The crowd thins and the outdoor air falls to ${T}. The load is ${KW(b.coil)}.`],
    24: [`Midnight`, `The shop closes. The load falls to ${KW(b.coil)}, and the cycle begins again.`]
  };
  return (ar() ? A : E)[h];
}
function skyCol(h) {
  const stops = [[0, "#110E17", "#231C2D"], [5, "#201A2A", "#8E6F86"], [6.5, "#DB77C7", "#F7E19B"], [12, "#883DCA", "#EC9FDD"],
    [17, "#8840C7", "#F8CD77"], [19, "#4E3B64", "#F98315"], [20.5, "#1B1623", "#543F6B"], [24, "#110E17", "#231C2D"]];
  let a = stops[0], b = stops[stops.length - 1];
  for (let k = 0; k < stops.length - 1; k++) if (h >= stops[k][0] && h <= stops[k + 1][0]) { a = stops[k]; b = stops[k + 1]; break; }
  const t = (h - a[0]) / Math.max(1e-6, b[0] - a[0]);
  const mixc = (x, y) => { const p = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16)); const A = p(x), B = p(y);
    return "rgb(" + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",") + ")"; };
  return `linear-gradient(180deg,${mixc(a[1], b[1])},${mixc(a[2], b[2])})`;
}
function drawDay() {
  injectCSS();
  const host = document.getElementById("dayBody"); if (!host) return;
  const key = LANG + "|" + (UNAME || "");
  if (dayBuilt !== key) { dayBuilt = key; dayDrawnH = -1; buildDay(host); }
}
function buildDay(host) {
  const r = des(), pk = r.peak;
  host.setAttribute("dir", ar() ? "rtl" : "ltr");
  const hook = {
    q: () => ar() ? `قبل أن تبدأ: في أي ساعة تتوقّع أن يحتاج المحل أقوى تبريد في يوم ٢١ يوليو؟` : `Before you start: at what hour do you think the shop needs the most cooling on 21 July?`,
    min: 1, max: 24, step: 1, start: 14, show: v => hh(v), answer: () => pk.h, tol: 24,
    explain: () => ar() ? `الذروة عند الساعة ${XN(hh(pk.h))}، لا عند الظهر. مرّر الصفحة إلى الأسفل لترى السبب ساعةً بساعة.`
                        : `The peak comes at ${hh(pk.h)}, not at noon. Scroll down to watch why, hour by hour.`
  };
  host.innerHTML = `<div class="xd xwrap">
    <div class="xkick">${ar() ? "يوم واحد · ٢١ يوليو · القصيم" : "ONE DAY · 21 JULY · AL-QASSIM"}</div>
    <h2 class="xh">${ar() ? "يوم في حياة البقالة" : "A day in the life of the grocery"}</h2>
    <p class="xlead">${ar() ? "من الرابعة فجرًا إلى منتصف الليل. مع كل تمريرة تمضي ساعات، فترى الشمس تتحرّك والزبائن يدخلون، وعدّاد الحمل يصعد وينزل." : "From four in the morning to midnight. Each scroll moves the clock: watch the sun travel, the customers arrive, and the load meter rise and fall."}</p>
    ${guessHTML("dayHour", hook)}
    <div class="xs">
      <div class="stage">
        <div class="sky"><svg viewBox="0 0 600 74" preserveAspectRatio="none"><circle class="sun" r="11" fill="#FFEBA8"/><circle class="moon" r="8" fill="#FCF4DA"/></svg>
          <div class="clock">${XN("04:00")}</div><div class="temp"></div></div>
        <div class="store"><svg viewBox="40 20 560 380" class="dsv"></svg></div>
        <div class="meter"><span class="big"></span><span class="eq"></span></div>
        <svg class="spark" viewBox="0 0 600 64" preserveAspectRatio="none"></svg>
        <div class="bars"></div>
      </div>
      <div class="steps">${STEPS_DAY.map(h => { const t = dayText(h);
        return `<div class="st" data-h="${h}"><div><div class="t">${t[0]}</div>${t[1]}</div></div>`; }).join("")}</div>
    </div>
    <div class="end">${dayFacts()}</div>
  </div>`;
  guessWire(host, "dayHour", hook);
  dayScroll();
}
function dayFacts() {
  const r = des(), pk = r.peak, coil = pk.coil, kettles = Math.round(coil / 2000);
  const doorW = comps(r, pk.h - 1).find(x => x.k === "door").v;
  const years = r.annual.cool / 2 / 8760;
  const ic = p => `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const K = ic('<path d="M7 9h9l-1 11H8z"/><path d="M16 11h2a2 2 0 0 1 0 4h-2.4"/><path d="M9 6c0-1 1-1 1-2M12 6c0-1 1-1 1-2"/>');
  const D = ic('<rect x="6" y="3" width="12" height="18" rx="1"/><path d="M15 12h.01"/><path d="M2 8h3M2 12h3M2 16h3"/>');
  const Y = ic('<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>');
  const T = ic('<path d="M12 3v12"/><circle cx="12" cy="17" r="3"/><path d="M9 3h6"/>');
  const f = (i, v, s) => `<div class="fact">${i}<div class="v">${v}</div><div class="s">${s}</div></div>`;
  return `<h3 class="xh" style="font-size:clamp(22px,3.6vw,32px)">${ar() ? "لتتخيّل الرقم" : "To picture the number"}</h3>
   <div class="facts">
    ${f(K, XN(kettles), ar() ? `غلاية كهربائية بقدرة ${XN("2 kW")} تعمل في اللحظة نفسها: هذا ما يعادل الحرارة التي يُخرجها المكيّف من المحل عند الذروة (${KW(coil)}).`
                              : `electric kettles of ${XN("2 kW")} boiling at once: that is the heat the system removes from the shop at the peak (${KW(coil)}).`)}
    ${f(D, XN(Math.round(doorW / coil * 100) + "%"), ar() ? `من حمل الذروة يأتي من الهواء الحار الذي يدخل كلّما فُتح الباب. لهذا كانت الردهة عند المدخل من أنفع القرارات.`
                              : `of the peak load comes from hot air entering each time the door opens. That is why the entrance vestibule was one of the best decisions.`)}
    ${f(Y, XN(fmt(years, 1)), ar() ? `سنوات تقريبًا تحتاجها غلاية واحدة تعمل بلا توقّف ليُطلق حرارة تعادل ما يُزيله التكييف في سنة كاملة (${XN(fmt(r.annual.cool, 0) + " kWh")}).`
                              : `years, roughly, that one kettle would need to boil non-stop to give off the heat the system removes in a whole year (${XN(fmt(r.annual.cool, 0) + " kWh")}).`)}
    ${f(T, XN(fmt(coil / 3517, 1)), ar() ? `طن تبريد عند الذروة، وهي الوحدة التي تُباع بها المكيّفات في السوق.`
                              : `tons of refrigeration at the peak, the unit air conditioners are sold in.`)}
   </div>
   <div style="display:flex;gap:10px;flex-wrap:wrap">
     <button class="xbtn" onclick="showGroup('quiz');scrollTo({top:0,behavior:'smooth'})">${ar() ? "اختبر نفسك في المسابقة" : "Test yourself in the quiz"}</button>
     <button class="xbtn g" onclick="showGroup('compare');scrollTo({top:0,behavior:'smooth'})">${ar() ? "جرّب أن تغيّر التصميم" : "Try changing the design"}</button>
   </div>`;
}
let dayRAF = 0;
function dayScroll() {
  if (dayRAF) return;
  dayRAF = requestAnimationFrame(() => { dayRAF = 0; dayUpdate(); });
}
addEventListener("scroll", () => { if (typeof inView === "function" && inView("day")) dayScroll(); if (typeof inView === "function" && inView("story")) storyScroll(); }, { passive: true });
addEventListener("resize", () => { if (typeof inView === "function" && inView("day")) dayScroll(); });
function dayUpdate() {
  const host = document.getElementById("dayBody"); if (!host || !host.firstChild) return;
  const steps = [...host.querySelectorAll(".st")]; if (!steps.length) return;
  const mid = innerHeight * (innerWidth <= 860 ? 0.72 : 0.55);
  const ys = steps.map(s => { const b = s.getBoundingClientRect(); return b.top + b.height / 2; });
  let h;
  if (mid <= ys[0]) h = STEPS_DAY[0];
  else if (mid >= ys[ys.length - 1]) h = STEPS_DAY[STEPS_DAY.length - 1];
  else for (let k = 0; k < ys.length - 1; k++) if (mid >= ys[k] && mid <= ys[k + 1]) {
    const t = (mid - ys[k]) / (ys[k + 1] - ys[k]); h = STEPS_DAY[k] + (STEPS_DAY[k + 1] - STEPS_DAY[k]) * t; break; }
  dayH = h;
  let on = 0, best = 1e9; ys.forEach((y, k) => { const d = Math.abs(y - mid); if (d < best) { best = d; on = k; } });
  steps.forEach((s, k) => s.classList.toggle("on", k === on));
  paintDay(host, h);
}
function paintDay(host, h) {
  const r = des(), pk = r.peak;
  const lo = Math.max(1, Math.floor(h)), hi = Math.min(24, lo + 1), t = h - lo;
  const coil = r.bld[lo - 1].coil + (r.bld[hi - 1].coil - r.bld[lo - 1].coil) * t;
  const to = r.bld[lo - 1].to + (r.bld[hi - 1].to - r.bld[lo - 1].to) * t;
  const hr = Math.min(24, Math.max(1, Math.round(h)));
  // sky and clock
  const sky = host.querySelector(".sky"); sky.style.background = skyCol(h);
  const hm = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60 / 15) * 15;
  host.querySelector(".clock").innerHTML = XN(String(h >= 24 ? 0 : hm).padStart(2, "0") + ":" + String(h >= 24 ? 0 : mm).padStart(2, "0"));
  host.querySelector(".temp").innerHTML = (ar() ? "في الخارج " : "Outside ") + XN(fmt(to, 1) + " °C") + "<br>" + (ar() ? "في الداخل " : "Inside ") + XN("24 °C");
  const rise = 5.4, set = 18.9, sun = host.querySelector(".sun"), moon = host.querySelector(".moon");
  const day = h > rise && h < set, f = day ? (h - rise) / (set - rise) : ((h - set + 24) % 24) / (24 - set + rise);
  const X = (ar() ? 1 - f : f) * 300 + 150, Y = 66 - Math.sin(Math.PI * f) * 50;   // the middle of the strip, clear of the clock and the temperatures
  sun.setAttribute("cx", X); sun.setAttribute("cy", Y); sun.style.opacity = day ? 1 : 0;
  moon.setAttribute("cx", X); moon.setAttribute("cy", Y); moon.style.opacity = day ? 0 : .9;
  // the shop, redrawn only when the hour changes
  if (hr !== dayDrawnH) { dayDrawnH = hr;
    const night = hr >= 19 || hr <= 5;
    const hold = R; R = r;
    try { storeSVG(host.querySelector(".dsv"), { i: hr - 1, night, layer: "light", pf: "dy" }); } finally { R = hold; }
    host.querySelector(".bars").innerHTML = stackBar(comps(r, hr - 1), Math.max(...r.bld.map((b, i) =>
      comps(r, i).filter(x => x.v > 0).reduce((a, x) => a + x.v, 0)))) + legend(comps(r, hr - 1));
    paintSpark(host.querySelector(".spark"), r);
  }
  host.querySelector(".meter .big").innerHTML = XN(fmt(coil / 1000, 1)) + "<small>kW</small>";
  const share = coil / pk.coil;
  host.querySelector(".meter .eq").innerHTML = ar() ? `${XN(Math.round(share * 100) + "%")} من الذروة · ما يعادل ${XN(Math.max(0, Math.round(coil / 2000)))} غلاية تعمل معًا`
    : `${Math.round(share * 100)}% of the peak · the heat of ${Math.max(0, Math.round(coil / 2000))} kettles at once`;
  const m = host.querySelector(".spark .mk"); if (m) { const x = 10 + (Math.min(24, Math.max(1, h)) - 1) / 23 * 580;
    m.setAttribute("x1", x); m.setAttribute("x2", x); }
  if (root.AIR) AIR.setLevel(share);
}
function paintSpark(s, r) {
  const mx = r.peak.coil, x = i => 10 + i / 23 * 580, y = v => 58 - v / mx * 50;
  const pts = r.bld.map((b, i) => x(i) + "," + y(b.coil)).join(" ");
  const pi = r.peak.h - 1;
  s.innerHTML = `<polygon points="${pts} ${x(23)},58 ${x(0)},58" fill="rgba(234,116,6,.13)"/>
    <polyline points="${pts}" fill="none" stroke="${CL.warm}" stroke-width="2" vector-effect="non-scaling-stroke"/>
    <line x1="10" x2="590" y1="58" y2="58" stroke="${CL.rule}" stroke-width="1" vector-effect="non-scaling-stroke"/>
    <circle cx="${x(pi)}" cy="${y(r.peak.coil)}" r="3.5" fill="${CL.warm}"/>
    <line class="mk" y1="4" y2="60" stroke="${CL.ink}" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
}

/* ═════════ THE STORY OF THE LOAD, with a live model in the text ═════════ */
const STORY = ["env", "sun", "ppl", "lit", "door", "vent", "cr", "all"];
let stBuilt = "", stOn = -1;
function storyText(k) {
  const r = des(), i = r.peak.h - 1, c = comps(r, i), g = n => c.find(x => x.k === n).v, e = r.env[i];
  const sun = e.solarSF + e.solarOF, glassCond = e.glassSF + e.glassOF;
  const A = {
    env: ["الغلاف", `نبدأ من الثامنة مساءً، ساعة الذروة. أول مصدر هو الغلاف: السقف والجدران والزجاج تُدخل معًا ${KW(g("env"))}. السقف وحده ${KW(e.roof)}، لأنه خزّن شمس النهار كلّه وبدأ يُطلقها الآن.`],
    sun: ["الشمس على الزجاج", `من هذا الرقم ${KW(sun, 2)} فقط شمسٌ تعبر الزجاج مباشرة، والباقي (${KW(glassCond, 2)}) حرارة تنتقل خلال الزجاج لأن الخارج أحرّ. الواجهة جنوبية وفوقها مظلة. حرّك المظلة وشاهد الظل:`],
    ppl: ["الناس", `في الذروة ${XN(Math.round(r.peak.people))} شخصًا داخل المحل. كل واحد منهم يُطلق حرارة من جسمه ورطوبة من تنفّسه، والمجموع ${KW(g("ppl"))}.`],
    lit: ["الإضاءة والأجهزة", `الإضاءة ${KW(g("lit"))} بعد التحويل إلى مصابيح موفّرة، والأجهزة ${KW(g("eq"))}: المحاسبة والثلاجتان الصغيرتان للمشروبات ومعدّات المكتب.`],
    door: ["الباب", `هنا المفاجأة: كل زبون يدخل يفتح الباب، فيدخل معه هواء حار رطب. هذا المصدر وحده <b>${KW(g("door"))}</b>، أي أكبر من الغلاف كلّه.`],
    vent: ["الهواء النقي ومجاري الهواء", `المحل يحتاج هواءً نقيًّا من الخارج يتناسب مع عدد الناس، وتبريده يكلّف ${KW(g("vent"))}. وتكسب مجاري الهواء في السقف ${KW(g("duct"))} أخرى.`],
    cr: ["الثلاجات المفتوحة", `وفي الاتجاه المعاكس، تسحب الثلاجات المفتوحة الحرارة من الصالة، فتُطرح <b>${KW(-g("cr"))}</b>. احتسبنا نصف قدرتها فقط احتياطًا.`],
    all: ["المجموع", `النتيجة ${KW(r.peak.coil)} عند الساعة ${XN(hh(r.peak.h))}. على هذا الرقم اختيرت الوحدات، وكل رقم فيه يتغيّر إذا غيّرت التصميم.`]
  };
  const E = {
    env: ["The envelope", `Start at 8 p.m., the peak hour. The first source is the envelope: roof, walls and glass together let in ${KW(g("env"))}. The roof alone is ${KW(e.roof)}: it stored the whole day's sun and is releasing it now.`],
    sun: ["Sun on the glass", `Of that, only ${KW(sun, 2)} is sunlight passing straight through the glass; the rest (${KW(glassCond, 2)}) is heat conducted through it because outside is hotter. The storefront faces south under a canopy. Move the canopy and watch the shadow:`],
    ppl: ["People", `At the peak there are ${XN(Math.round(r.peak.people))} people in the shop. Each gives off body heat and moisture from breathing: ${KW(g("ppl"))} in all.`],
    lit: ["Lighting and equipment", `Lighting is ${KW(g("lit"))} after the switch to efficient lamps, and equipment ${KW(g("eq"))}: checkouts, the two drinks coolers and the office.`],
    door: ["The door", `Here is the surprise: every customer opens the door and lets hot, humid air in. This source alone is <b>${KW(g("door"))}</b>, more than the whole envelope.`],
    vent: ["Fresh air and ducts", `The shop needs outdoor air in proportion to its occupants, and cooling it costs ${KW(g("vent"))}. The ducts in the ceiling pick up another ${KW(g("duct"))}.`],
    cr: ["The open cases", `Working the other way, the open refrigerated cases pull heat out of the room: <b>${KW(-g("cr"))}</b> is subtracted. Only half their capacity was counted, to be safe.`],
    all: ["The total", `The result is ${KW(r.peak.coil)} at ${hh(r.peak.h)}. The units were chosen on this number, and every part of it moves when the design changes.`]
  };
  return (ar() ? A : E)[k];
}
const STORY_AT = { env: [12, 7, 4.0], sun: [10, 0, 1.6], ppl: [9, 6, 1.0], lit: [8, 4.45, 3.0], door: [5.5, 0.2, 1.2], vent: [5, 9.4, 3.5], cr: [24.2, 5, 1.4], all: null };
function drawStory() {
  injectCSS();
  const host = document.getElementById("stBody"); if (!host) return;
  if (stBuilt === LANG) return;
  stBuilt = LANG; stOn = -1;
  host.setAttribute("dir", ar() ? "rtl" : "ltr");
  host.innerHTML = `<div class="xst xwrap" style="margin-top:28px">
    <div class="xkick">${ar() ? "قصة الرقم" : "THE STORY OF ONE NUMBER"}</div>
    <h2 class="xh">${ar() ? `من أين جاءت الـ${XN(fmt(des().peak.coil / 1000, 1))} كيلوواط؟` : `Where do the ${fmt(des().peak.coil / 1000, 1)} kW come from?`}</h2>
    <p class="xlead">${ar() ? "مرّر ببطء. كل فقرة تُضيف مصدرًا واحدًا إلى الحساب، فتراه في المحل وفي الشريط." : "Scroll slowly. Each paragraph adds one source to the sum; you will see it in the shop and on the bar."}</p>
    <div class="xs">
      <div class="stage">
        <div class="card"><svg viewBox="40 20 560 380" class="sto"></svg></div>
        <div class="tot"><span class="big"></span><span class="lbl"></span></div>
        <div class="bars"></div>
      </div>
      <div class="steps">${STORY.map(k => { const t = storyText(k);
        return `<div class="st" data-k="${k}"><div><div class="t">${t[0]}</div>${t[1]}${k === "sun" ? miniHTML() : ""}${k === "all" ? `<div style="margin-top:12px"><button class="xbtn" onclick="showGroup('compare');scrollTo({top:0,behavior:'smooth'})">${ar() ? "جرّب بنفسك" : "Try it yourself"}</button></div>` : ""}</div></div>`; }).join("")}</div>
    </div></div>`;
  miniWire(host);
  storyScroll();
}
let stRAF = 0;
function storyScroll() { if (stRAF) return; stRAF = requestAnimationFrame(() => { stRAF = 0; storyUpdate(); }); }
function storyUpdate() {
  const host = document.getElementById("stBody"); if (!host || !host.firstChild) return;
  const steps = [...host.querySelectorAll(".st")], mid = innerHeight * (innerWidth <= 860 ? 0.72 : 0.55);
  let on = 0, best = 1e9;
  steps.forEach((s, k) => { const b = s.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - mid); if (d < best) { best = d; on = k; } });
  if (on === stOn) return; stOn = on;
  steps.forEach((s, k) => s.classList.toggle("on", k === on));
  const r = des(), i = r.peak.h - 1, all = comps(r, i), key = STORY[on];
  const order = { env: ["env"], sun: ["env"], ppl: ["env", "ppl"], lit: ["env", "ppl", "lit", "eq"], door: ["env", "ppl", "lit", "eq", "door"],
    vent: ["env", "ppl", "lit", "eq", "door", "vent", "duct"], cr: ["env", "ppl", "lit", "eq", "door", "vent", "duct", "cr"], all: null }[key];
  const shown = order || all.map(x => x.k);
  const scale = all.filter(x => x.v > 0).reduce((a, x) => a + x.v, 0);
  host.querySelector(".bars").innerHTML = stackBar(all, scale, shown) + legend(all, shown);
  const sum = all.filter(x => shown.includes(x.k)).reduce((a, x) => a + x.v, 0);
  host.querySelector(".tot .big").innerHTML = KW(sum);
  host.querySelector(".tot .lbl").innerHTML = key === "all" ? (ar() ? "حمل الذروة على وحدات التكييف" : "peak load on the units") : (ar() ? "المجموع حتى الآن" : "running total");
  const at = STORY_AT[key], hold = R; R = r;
  try {
    storeSVG(host.querySelector(".sto"), { i, night: true, layer: key === "vent" ? "hvac" : "light", pf: "sy",
      hi: at ? (s, P) => { const c = P(at[0], at[1], at[2]);
        const ns = "http://www.w3.org/2000/svg", mk = (n, a) => { const e = document.createElementNS(ns, n); for (const q in a) e.setAttribute(q, a[q]); s.appendChild(e); return e; };
        mk("circle", { cx: c[0], cy: c[1], r: 6, fill: "none", stroke: key === "cr" ? "#E288D0" : "#F9D489", "stroke-width": 2.5, class: "xpulse" });
        mk("circle", { cx: c[0], cy: c[1], r: 5, fill: key === "cr" ? "#E288D0" : "#F9D489" }); } : null });
  } finally { R = hold; }
}

/* the small live model: a section through the storefront, its canopy, the
   shade line, and the sun on the glass from the engine */
let MC = null, mState = { c: 1.5, h: 14 };
function miniRuns() { if (MC) return MC; MC = {};
  for (let k = 0; k <= 30; k++) { const c = k / 10, r = SM.run({ canopy: c }); MC[k] = r.env.map(e => e.solarSF + e.solarOF); }
  return MC; }
function miniHTML() {
  return `<div class="xm" data-i18n-skip>
    <svg viewBox="0 0 340 190" class="msv"></svg>
    <div class="ctl">
      <span>${ar() ? "عمق المظلة" : "Canopy depth"}</span><input type="range" min="0" max="3" step="0.1" value="${mState.c}" data-m="c"><span class="o oc"></span>
      <span>${ar() ? "الساعة" : "Hour"}</span><input type="range" min="7" max="24" step="1" value="${mState.h}" data-m="h"><span class="o oh"></span>
    </div>
    <div class="read"><span>${ar() ? "الزجاج في الظل" : "Glass in shade"} <b class="rs"></b></span><span>${ar() ? "شمس على الزجاج" : "Sun on the glass"} <b class="rw"></b></span></div>
    <div class="cap">${ar() ? "الخط المتقطّع: بلا مظلة. زاوية الشمس هنا هي زاوية خط الظل ليوم التصميم، والطريقة تثبّتها طوال النهار كما في الكتاب المقرّر." : "Dashed: no canopy. The sun angle is the design day's shade-line angle, held through the day as the course method does."}</div>
  </div>`;
}
function miniWire(host) {
  const box = host.querySelector(".xm"); if (!box) return;
  box.querySelectorAll("input").forEach(inp => inp.oninput = () => { mState[inp.dataset.m] = +inp.value; miniPaint(box); });
  miniPaint(box);
}
function miniPaint(box) {
  const runs = miniRuns(), SLF = des().psy.SLF, c = mState.c, h = mState.h;
  const shadeH = Math.max(0, Math.min(3, SLF * c - 0.3)), frac = shadeH / 3;
  const W = runs[Math.round(c * 10)][h - 1], W0 = runs[0][h - 1];
  box.querySelector(".oc").innerHTML = XN(fmt(c, 1) + " m");
  box.querySelector(".oh").innerHTML = XN(hh(h));
  box.querySelector(".rs").innerHTML = XN(Math.round(frac * 100) + "%");
  box.querySelector(".rw").innerHTML = XN(fmt(W, 0) + " W") + (c > 0 ? ` <span style="font-size:12px">(${ar() ? "بلا مظلة" : "no canopy"} ${XN(fmt(W0, 0))})</span>` : "");
  // section: building to the right, outside to the left; 1 m = 34 px
  const s = box.querySelector(".msv"), m = 34, gx = 230, gy = 150;
  const Xo = v => gx - v * m, Z = v => gy - v * m;
  const ang = Math.atan(SLF), tipX = Xo(c), tipY = Z(3.3);
  const bx0 = tipX - tipY / SLF, rays = [];
  for (let k = 1; k <= 7; k++) { const x0 = bx0 - k * 24, xe = Math.min(gx, x0 + gy / SLF), ye = (xe - x0) * SLF;
    rays.push(`<line x1="${x0}" y1="0" x2="${xe}" y2="${ye}" stroke="#FA8E28" stroke-width="1.2" stroke-dasharray="3 4" opacity=".6"/>`); }
  // the dividing ray past the canopy tip
  const hitY = Math.min(gy, tipY + (gx - tipX) * SLF);
  const curve = q => { const mx = Math.max(...runs[0]); return runs[q].map((w, i) => (8 + i / 23 * 120) + "," + (184 - w / mx * 34)).join(" "); };
  s.innerHTML = `
    <rect x="0" y="0" width="340" height="${gy}" fill="#FDF9EC"/>
    ${rays.join("")}
    <line x1="${bx0}" y1="0" x2="${gx}" y2="${hitY}" stroke="#EA7406" stroke-width="1.6"/>
    <rect x="${gx}" y="${Z(4)}" width="80" height="${4 * m}" fill="#FBEFC9" stroke="#523E69" stroke-width="1"/>
    <rect x="${gx - 3}" y="${Z(3)}" width="6" height="${3 * m}" fill="#E79FD8" stroke="#4F2276" stroke-width="1"/>
    <rect x="${gx - 3}" y="${Z(3)}" width="6" height="${shadeH * m}" fill="#231C2D" opacity=".75" style="transition:height .3s"/>
    <rect x="${tipX}" y="${tipY - 4}" width="${gx - tipX}" height="5" fill="#523E69"/>
    <line x1="0" y1="${gy}" x2="340" y2="${gy}" stroke="#18131F" stroke-width="1.4"/>
    <text x="${gx + 40}" y="${Z(2)}" text-anchor="middle" font-size="11" fill="#523E69">${ar() ? "داخل المحل" : "inside"}</text>
    <text x="40" y="${gy - 8}" font-size="11" fill="#523E69">${ar() ? "الرصيف" : "pavement"}</text>
    <polyline points="${curve(0)}" fill="none" stroke="#AFAAB6" stroke-width="1.3" stroke-dasharray="3 3"/>
    <polyline points="${curve(Math.round(c * 10))}" fill="none" stroke="#EA7406" stroke-width="1.8"/>
    <circle cx="${8 + (h - 1) / 23 * 120}" cy="${184 - W / Math.max(...runs[0]) * 34}" r="3.2" fill="#18131F"/>
    <text x="134" y="182" font-size="10" fill="#523E69">${ar() ? "شمس الزجاج خلال اليوم" : "sun on glass over the day"}</text>`;
}

/* ═════════ GUIDED CHALLENGES on the what-if controls ═════════ */
const CKEY = "smartmart_chal";
let CDONE = {}; try { CDONE = JSON.parse(localStorage.getItem(CKEY) || "{}"); } catch (e) {}
let cAct = null, cHint = {}, chBuilt = "";
const DEF = () => SM.DEFAULTS;
const same = (I, keys) => Object.keys(DEF()).every(k => keys.includes(k) || I[k] === DEF()[k]);
const CHAL = [
  { id: "west", start: { orient: "W", glazing: "B" },
    t: ["الواجهة الغربية", "West-facing storefront"],
    g: ["أُديرت الواجهة نحو الغرب وفيها زجاج مزدوج عادي. أعِد الذروة تحت ٣٠ كيلوواط دون أن تُقلّل الزبائن أو تُعيد الواجهة إلى الجنوب.", "The storefront now faces west with ordinary double glazing. Bring the peak below 30 kW without cutting customers or turning the front back south."],
    h: ["جرّب المظلة أولًا، ثم انظر إلى نوع الزجاج.", "Try the canopy first, then look at the glazing."],
    ok: (I, r) => I.orient === "W" && I.peakCust === DEF().peakCust && I.stay === DEF().stay && r.peak.coil < 30000,
    why: r => [`المظلة لا تنفع هنا مهما طالت، لأن شمس العصر على الواجهة الغربية منخفضة تدخل من تحتها. الحلّ في الزجاج نفسه: الزجاج منخفض الانبعاث أنزل الذروة إلى ${KW(r.peak.coil)}.`,
                `The canopy does nothing here at any depth: the low afternoon sun on a west front slips underneath it. The fix is in the glass itself: low-e glazing brings the peak to ${KW(r.peak.coil)}.`] },
  { id: "noon", start: {},
    t: ["ذروة عند النهار", "A daytime peak"],
    g: ["الذروة في التصميم عند الثامنة مساءً. اجعلها تقع قبل السادسة مساءً، والواجهة جنوبية كما هي.", "The design peak is at 8 p.m. Make it fall before 6 p.m., keeping the storefront south."],
    h: ["ما الذي يحدث في المساء ولا يحدث عند الظهر؟ ابحث عنه بين المدخلات.", "What happens in the evening that does not happen at noon? Find it among the inputs."],
    ok: (I, r) => I.orient === "S" && r.peak.h < 18,
    why: r => [`صارت الذروة عند ${XN(hh(r.peak.h))}. الذروة المسائية سببها الزبائن والباب، فإذا قلّ الناس عادت الشمس والغلاف يحكمان الحمل، وهما في أقصاهما بعد الظهر.`,
                `The peak is now at ${hh(r.peak.h)}. The evening peak is caused by customers and the door; with fewer people, the sun and the envelope take over, and they are strongest in the afternoon.`] },
  { id: "stay", start: {},
    t: ["الزيارة القصيرة", "The short visit"],
    g: ["دون أن تغيّر عدد الزبائن، ارفع الذروة فوق ٣٠ كيلوواط بتغيير مدّة بقاء الزبون فقط.", "Without changing the number of customers, push the peak above 30 kW by changing only how long each customer stays."],
    h: ["هل تطول الزيارة أم تقصر؟ فكّر في الباب.", "Longer or shorter visits? Think about the door."],
    ok: (I, r) => same(I, ["stay"]) && I.stay < DEF().stay && r.peak.coil > 30000,
    why: r => [`العدد داخل المحل ثابت، لكن الزيارة الأقصر تعني أن الناس يدخلون ويخرجون أكثر في الساعة، فيُفتح الباب أكثر. لهذا صار الحمل ${KW(r.peak.coil)}.`,
                `The number inside is the same, but shorter visits mean more people coming and going each hour, so the door opens more. That is why the load is now ${KW(r.peak.coil)}.`] },
  { id: "crowd", start: {},
    t: ["حدّ الازدحام", "The crowd limit"],
    g: ["زد عدد الزبائن في الذروة حتى يصل الحمل إلى ٣٠ كيلوواط. كم زبونًا يحتاج ذلك؟", "Raise the number of customers at the peak until the load reaches 30 kW. How many does it take?"],
    h: ["حرّك شريط الزبائن خطوة خطوة.", "Move the customer slider one step at a time."],
    ok: (I, r) => same(I, ["peakCust"]) && r.peak.coil >= 30000,
    why: r => { const a = SM.run({ peakCust: 30 }).peak.coil, b = SM.run({ peakCust: 40 }).peak.coil, per = (b - a) / 10;
      return [`عند ${XN(r.inputs.peakCust)} زبونًا. كل زبون إضافي يزيد الذروة نحو ${XN(fmt(per, 0) + " W")}: حرارة جسمه، وهواء الباب الذي يُدخله، وهواء التهوية المطلوب له.`,
              `At ${r.inputs.peakCust} customers. Each extra customer adds about ${fmt(per, 0)} W to the peak: their body heat, the door air they bring in, and the outdoor air required for them.`]; } },
  { id: "canopy", start: { canopy: 0 },
    t: ["أقصر مظلة كافية", "The shortest canopy that is enough"],
    g: ["ابدأ بلا مظلة. ابحث عن أقصر مظلة تعطي الذروة نفسها التي تعطيها مظلة بطول ٣ أمتار.", "Start with no canopy. Find the shortest canopy that gives the same peak as a 3 m canopy."],
    h: ["راقب رقم الذروة بعد الفاصلة، وتوقّف حين يكفّ عن النزول.", "Watch the peak's decimals and stop when it stops falling."],
    ok: (I, r) => { if (!same(I, ["canopy"]) || I.canopy <= 0) return false;
      const full = SM.run({ canopy: 3 }).peak.coil, less = SM.run({ canopy: Math.max(0, Math.round(I.canopy * 10 - 1) / 10) }).peak.coil;
      return Math.abs(r.peak.coil - full) < 0.5 && less - full > 0.5; },
    why: r => [`عند ${XN(fmt(r.inputs.canopy, 1) + " m")} يغطّي الظل الزجاج كلّه في يوم التصميم، وكل زيادة بعدها لا تُنقص شيئًا. المظلة في التصميم ${XN("1.5 m")}، فيبقى هامش للأشهر التي تكون فيها الشمس أخفض.`,
                `At ${fmt(r.inputs.canopy, 1)} m the shadow covers all the glass on the design day, and anything longer saves nothing more. The design uses ${"1.5 m"}, leaving a margin for months when the sun is lower.`] }
];
function drawChal() {
  injectCSS();
  const host = document.getElementById("chBody"); if (!host) return;
  if (chBuilt !== LANG) { chBuilt = LANG; buildChal(host); }
  liveChal(host);
}
function buildChal(host) {
  host.setAttribute("dir", ar() ? "rtl" : "ltr");
  const ck = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.6 2.5L16 9.5"/></svg>';
  host.innerHTML = `<div class="xwrap" style="margin:6px 0 18px">
    <div class="xkick">${ar() ? "تحديات" : "CHALLENGES"}</div>
    <h2 class="xh" style="font-size:clamp(24px,4vw,36px)">${ar() ? "خمسة أسئلة لا تُحلّ إلا بالتجربة" : "Five questions you can only answer by trying"}</h2>
    <p class="xlead">${ar() ? "اختر تحدّيًا واضغط «ابدأ». ينقلك إلى لوحة التحكّم تحته، ويتحقّق من الحلّ وأنت تحرّك المدخلات." : "Pick a challenge and press Start. It takes you to the controls below and checks the answer as you move the inputs."}</p>
    <div class="xprog"><span class="pt"></span><span class="tr"><i></i></span></div>
    <div class="xc">${CHAL.map((c, k) => `<div class="c" data-c="${c.id}">
      <div class="n">${ar() ? "التحدّي " : "CHALLENGE "}${XN(k + 1)}<span class="ck">${ck}</span></div>
      <div class="t">${ar() ? c.t[0] : c.t[1]}</div>
      <div class="g">${ar() ? c.g[0] : c.g[1]}</div>
      <div class="hint">${ar() ? c.h[0] : c.h[1]}</div>
      <div class="why"></div>
      <div class="live"></div>
      <div class="bt"><button class="xbtn" data-a="go">${ar() ? "ابدأ" : "Start"}</button><button class="xbtn g" data-a="hint">${ar() ? "تلميح" : "Hint"}</button></div>
    </div>`).join("")}</div></div>`;
  host.querySelectorAll(".c").forEach(card => {
    const c = CHAL.find(x => x.id === card.dataset.c);
    card.querySelector("[data-a=go]").onclick = () => {
      cAct = c.id; IN = Object.assign({}, c.start); recompute();
      const w = document.getElementById("v-what"); if (w) w.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    card.querySelector("[data-a=hint]").onclick = () => { cHint[c.id] = !cHint[c.id]; card.classList.toggle("hn", !!cHint[c.id]); };
  });
}
function liveChal(host) {
  const I = Object.assign({}, DEF(), IN);
  host.querySelectorAll(".c").forEach(card => {
    const c = CHAL.find(x => x.id === card.dataset.c), act = cAct === c.id;
    card.classList.toggle("act", act);
    card.classList.toggle("hn", !!cHint[c.id]);
    if (act && c.ok(I, R) && !CDONE[c.id]) {
      CDONE[c.id] = c.why(R); try { localStorage.setItem(CKEY, JSON.stringify(CDONE)); } catch (e) {}
      if (root.QUIZ2 && QUIZ2.SFX && QUIZ2.SFX.good) QUIZ2.SFX.good();
      if (root.QUIZ2 && QUIZ2.confetti) QUIZ2.confetti(card, 50);
    }
    const done = CDONE[c.id];
    card.classList.toggle("ok", !!done);
    if (done) card.querySelector(".why").innerHTML = ar() ? done[0] : done[1];
    card.querySelector(".live").innerHTML = act
      ? `${ar() ? "الآن" : "Now"}: <b>${KW(R.peak.coil)}</b> · ${ar() ? "الذروة عند" : "peak at"} ${XN(hh(R.peak.h))}`
      : (done ? (ar() ? "محلول" : "Solved") : (ar() ? "لم يبدأ بعد" : "Not started"));
  });
  const n = CHAL.filter(c => CDONE[c.id]).length;
  host.querySelector(".xprog .pt").innerHTML = ar() ? `${XN(n)} من ${XN(CHAL.length)}` : `${n} of ${CHAL.length}`;
  host.querySelector(".xprog .tr i").style.width = (n / CHAL.length * 100) + "%";
}

/* ═════════ GUESS BLOCK at the top of the numbers ═════════ */
let gsBuilt = "";
function drawGuess() {
  injectCSS();
  const host = document.getElementById("gsBody"); if (!host) return;
  if (gsBuilt === LANG) return; gsBuilt = LANG;
  const r = des(), pk = r.peak, door = comps(r, pk.h - 1).find(x => x.k === "door").v;
  const Q = {
    gPeak: { q: () => ar() ? "كم كيلوواط يحتاج المحل من التبريد في أحرّ ساعات السنة؟" : "How many kilowatts of cooling does the shop need at its worst hour of the year?",
      min: 0, max: 80, step: 1, start: 40, show: v => v + " kW", answer: () => pk.coil / 1000,
      explain: () => ar() ? `${KW(pk.coil)} عند الساعة ${XN(hh(pk.h))}، أي قرابة ${XN(fmt(pk.coil / 3517, 1))} طن تبريد، لمحل مساحته 350 مترًا مربعًا. <a class="golink" data-go="numbers" data-view="total">التفصيل في المجموع</a>`
                          : `${KW(pk.coil)} at ${hh(pk.h)}, about ${fmt(pk.coil / 3517, 1)} tons, for a shop of 350 square metres. <a class="golink" data-go="numbers" data-view="total">See the total</a>` },
    gDoor: { q: () => ar() ? "من حمل الذروة، ما النسبة التي تأتي من الهواء الحار الداخل من الباب؟" : "What share of the peak load comes from hot air entering through the door?",
      min: 0, max: 100, step: 1, start: 10, show: v => v + "%", answer: () => door / pk.coil * 100, tol: 100,
      explain: () => ar() ? `${XN(Math.round(door / pk.coil * 100) + "%")}، أي ${KW(door)}. هذا أكبر من الجدران والسقف والزجاج مجتمعة. <a class="golink" data-go="numbers" data-view="vent">التفصيل في التهوية والتسرّب</a>`
                          : `${Math.round(door / pk.coil * 100)}%, that is ${KW(door)}: more than the walls, roof and glass combined. <a class="golink" data-go="numbers" data-view="vent">See ventilation and infiltration</a>` },
    gHeat: { q: () => ar() ? "في ليلة باردة من يناير، كم يحتاج المحل من التدفئة مقارنةً بتبريد الصيف؟" : "On a cold January night, how much heating does the shop need compared with summer cooling?",
      choices: () => ar() ? ["أقل بكثير", "تقريبًا مثله", "أكثر بكثير"] : ["Much less", "About the same", "Much more"], right: 1, start: -1,
      explain: () => ar() ? `تقريبًا مثله، بل أكثر قليلًا: التدفئة ${KW(r.heating.total)} والتبريد ${KW(pk.coil)}. في الشتاء تعمل الثلاجات المفتوحة ضدّنا، والهواء الداخل من الباب بارد جدًا. <a class="golink" data-go="numbers" data-view="total">التفصيل في المجموع</a>`
                          : `About the same, in fact a little more: heating ${KW(r.heating.total)} against cooling ${KW(pk.coil)}. In winter the open cases work against us and the door air is very cold. <a class="golink" data-go="numbers" data-view="total">See the total</a>` }
  };
  host.setAttribute("dir", ar() ? "rtl" : "ltr");
  host.innerHTML = `<div class="xwrap" style="margin-bottom:18px">
    <div class="xkick">${ar() ? "خمّن قبل أن ترى" : "GUESS BEFORE YOU LOOK"}</div>
    <h2 class="xh" style="font-size:clamp(24px,4vw,36px)">${ar() ? "ثلاثة أرقام، خمّنها أولًا" : "Three numbers: guess them first"}</h2>
    <p class="xlead">${ar() ? "حرّك المؤشّر إلى تخمينك ثم اكشف الجواب. الأرقام تحت هذا القسم تشرح كل واحد منها." : "Move the marker to your guess, then reveal. The pages below explain each one."}</p>
    ${Object.keys(Q).map(k => guessHTML(k, Q[k])).join("")}</div>`;
  Object.keys(Q).forEach(k => guessWire(host, k, Q[k]));
}

/* when the visitor leaves the day page, the air returns to its usual level */
let lastDay = false;
function watch() {
  const d = typeof inView === "function" && inView("day");
  if (lastDay && !d && root.AIR) AIR.setLevel(0.5);
  lastDay = d;
  setTimeout(watch, 700);
}
setTimeout(watch, 1500);

root.EXP = { day: drawDay, story: drawStory, chal: drawChal, guess: drawGuess, comps };
})(window);
