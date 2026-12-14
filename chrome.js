/* The header and the footer.
   Header: a night sky with currents of air drifting through it, the brand,
   and a live thermostat: today's load curve with a dot running round the
   day. Footer: a strip of cold and warm air passing each other, a large
   line, four columns, and the name set very large, its colour moving from
   warm to cold as the system takes the heat away. */
(function (root) {
"use strict";
const RM = root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

const CSS = `
/* ═════ header ═════ */
header.top{background:#0D0B11!important;isolation:isolate}
header.top::before{z-index:0;background:radial-gradient(60% 140% at 8% -10%,rgba(250,154,65,.34),transparent 62%),radial-gradient(50% 160% at 100% 120%,rgba(142,71,205,.28),transparent 64%),linear-gradient(180deg,#110E16,#15111B)!important}
header.top::after{content:"";position:absolute;inset:auto 0 0 0;height:1px;background:linear-gradient(90deg,transparent,rgba(250,154,65,.7),rgba(225,134,207,.7),transparent);z-index:2}
.hsky{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;opacity:.95}
.hbar{z-index:3;padding:16px 22px!important}
.hmark{width:44px!important;height:44px!important;animation:hmB 5s ease-in-out infinite}
@keyframes hmB{0%,100%{filter:drop-shadow(0 4px 12px rgba(0,0,0,.35)) drop-shadow(0 0 0 rgba(250,154,65,0))}50%{filter:drop-shadow(0 4px 12px rgba(0,0,0,.35)) drop-shadow(0 0 12px rgba(250,154,65,.45))}}
header.top .brand{font-size:25px!important;background:linear-gradient(100deg,#FFFFFF 0%,#FFFFFF 40%,#F8E29A 50%,#FFFFFF 60%,#FFFFFF 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;animation:hShine 7s ease-in-out infinite}
@keyframes hShine{0%,70%{background-position:120% 0}100%{background-position:-30% 0}}
.hlive{gap:12px!important;padding:6px 8px 6px 14px!important;background:linear-gradient(135deg,rgba(255,255,255,.10),rgba(255,255,255,.03))!important;border:1px solid rgba(255,255,255,.16)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 10px 30px -12px rgba(0,0,0,.6)}
html[dir=rtl] .hlive{padding:6px 14px 6px 8px!important}
.hspark{width:118px;height:34px;flex:none;direction:ltr;overflow:visible}
.hspark .ln{fill:none;stroke:url(#hsG);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.hspark .ar{fill:url(#hsA)}
.hspark .dt{fill:#FFFFFF;filter:drop-shadow(0 0 4px rgba(255,255,255,.9))}
.hspark .pk{fill:#FA9A41}
.hclock{font-family:var(--disp);font-size:15px;color:#FFFFFF;min-width:42px;text-align:center;direction:ltr;font-variant-numeric:tabular-nums}
@media(max-width:760px){.hspark{width:92px}.hbar{padding:12px 14px!important}}

/* ═════ thermal-camera signature: the ironbow scale, used sparingly ═════ */
header.top::after{height:2px!important;background:linear-gradient(90deg,#2D0B59,#7B1FA2 25%,#B5179E 45%,#F77F00 72%,#FCE38A)!important}
html[dir=rtl] header.top::after{background:linear-gradient(270deg,#2D0B59,#7B1FA2 25%,#B5179E 45%,#F77F00 72%,#FCE38A)!important}
.scrollLine{background:linear-gradient(90deg,#2D0B59,#B5179E,#F77F00,#FCE38A)!important}
.xkick{background:linear-gradient(90deg,#7B1FA2,#B5179E 40%,#F77F00);-webkit-background-clip:text;background-clip:text;color:transparent!important;display:inline-block}
.xbtn:not(.g):hover{background:linear-gradient(120deg,#2D0B59,#7B1FA2 55%,#B5179E)!important;border-color:#7B1FA2!important}
.xbar{box-shadow:inset 0 0 0 1px rgba(45,11,89,.08)}
::selection{background:#FCE38A;color:#18131F}

/* ═════ the tabs: a liquid pill that stretches as it travels, a ghost pill that follows the pointer ═════ */
nav#nav{scroll-behavior:smooth;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%)}
nav#nav button{transition:color .35s,transform .25s cubic-bezier(.2,.9,.3,1.4)!important}
nav#nav button:hover{background:transparent!important}
nav#nav button:active{transform:scale(.94)}
nav#nav button[aria-selected="true"]{animation:navPop .45s cubic-bezier(.2,.9,.3,1.4)}
@keyframes navPop{0%{transform:scale(.92)}60%{transform:scale(1.05)}100%{transform:scale(1)}}
.navInd{background:linear-gradient(135deg,#18131F,#2B1840)!important;overflow:hidden;
  box-shadow:0 10px 24px -10px rgba(45,11,89,.75),inset 0 1px 0 rgba(255,255,255,.08)!important;
  transition:left .5s cubic-bezier(.16,1,.3,1),width .5s cubic-bezier(.16,1,.3,1)!important}
.navInd::after{content:"";position:absolute;left:14%;right:14%;bottom:3px;height:2px;border-radius:2px;
  background:linear-gradient(90deg,#7B1FA2,#B5179E,#F77F00,#FCE38A);opacity:.95;transition:left .4s,right .4s}
.navInd.go{transition:left .2s cubic-bezier(.4,0,.6,1),width .2s cubic-bezier(.4,0,.6,1)!important}
.navInd.go::after{left:4%;right:4%}
.navHov{position:absolute;top:8px;height:calc(100% - 16px);border-radius:999px;background:#F3EAF6;z-index:0;opacity:0;pointer-events:none;
  transition:left .35s cubic-bezier(.16,1,.3,1),width .35s cubic-bezier(.16,1,.3,1),opacity .25s}
@media(prefers-reduced-motion:reduce){.navInd,.navHov,nav#nav button{transition:none!important;animation:none!important}}

/* ═════ the names in the footer: plain, set like a book's credit ═════ */
.f2-team{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;margin-top:24px;padding-top:16px;border-top:1px solid rgba(255,255,255,.1);max-width:46ch}
.f2-by{font-size:12px;color:#8E86A0;margin-inline-end:4px}
.f2-nm{font-family:var(--disp);font-weight:700;font-size:clamp(19px,1.8vw,23px);color:#F4F0EA;letter-spacing:.005em}
.f2-amp{width:5px;height:5px;border-radius:50%;background:#F77F00;align-self:center}
/* ═════ footer ═════ */
footer.fx{background:#0D0B11!important;color:#EAB5DF;margin-top:46px!important}
footer.fx::before{display:none}
.f2 *{box-sizing:border-box}
.f2-strip{position:relative;height:110px;overflow:hidden;border-top:1px solid rgba(255,255,255,.08);
  -webkit-mask-image:linear-gradient(90deg,transparent,#000000 12%,#000000 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000000 12%,#000000 88%,transparent)}
.f2-strip i{position:absolute;left:0;top:50%;width:200%;height:34px;transform:translateY(-50%)}
.f2-strip .c{margin-top:-16px;opacity:.85;background-image:radial-gradient(circle,rgba(225,134,207,.75) 1.5px,transparent 2px),radial-gradient(circle,rgba(225,134,207,.4) 1px,transparent 1.5px);
  background-size:64px 34px,104px 34px;background-position:0 6px,30px 20px;animation:f2L 22s linear infinite}
.f2-strip .w{margin-top:16px;opacity:.8;background-image:radial-gradient(circle,rgba(250,154,65,.75) 1.5px,transparent 2px),radial-gradient(circle,rgba(250,154,65,.4) 1px,transparent 1.5px);
  background-size:78px 34px,126px 34px;background-position:0 10px,40px 24px;animation:f2R 26s linear infinite}
@keyframes f2L{from{transform:translate3d(0,-50%,0)}to{transform:translate3d(-50%,-50%,0)}}
@keyframes f2R{from{transform:translate3d(-50%,-50%,0)}to{transform:translate3d(0,-50%,0)}}
.f2-strip b{position:absolute;inset-inline:0;top:50%;height:1px;background:linear-gradient(90deg,rgba(225,134,207,0),rgba(225,134,207,.5),rgba(250,154,65,.5),rgba(250,154,65,0))}
.f2-in{position:relative;width:min(100% - 64px,1340px);margin:0 auto;padding:clamp(28px,4vw,60px) 0 0}
.f2-top{display:grid;grid-template-columns:minmax(280px,1.3fr) repeat(3,minmax(150px,.5fr));gap:clamp(26px,4vw,64px)}
.f2-h{font-family:var(--disp);font-weight:700;font-size:clamp(30px,3.4vw,54px);line-height:1.15;color:#FFFFFF;margin:0}
.f2-h em{font-style:normal;background:linear-gradient(90deg,#FA9A41,#F8E29A);-webkit-background-clip:text;background-clip:text;color:transparent}
.f2-h + p{margin:14px 0 0;color:#9F9AA7;font-size:14px;line-height:1.8;max-width:46ch}
.f2-col h5{margin:0 0 14px;font-size:11.5px;font-weight:600;letter-spacing:.08em;color:#E186CF}
.f2-col a,.f2-col span.it{display:block;color:rgba(255,255,255,.86)!important;text-decoration:none;font-size:14.5px;font-weight:500;line-height:1.35;padding:6px 0;transition:color .18s,transform .18s;cursor:pointer}
.f2-col a:hover{color:#F8E29A!important;transform:translateX(3px)}
html[dir=rtl] .f2-col a:hover{transform:translateX(-3px)}
.f2-col span.it{cursor:default;color:rgba(255,255,255,.7)!important;font-weight:400;font-size:13.5px}
.f2-ppl{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.f2-ppl b{font-weight:500;color:#FCF4DA;padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);font-size:12.5px}
.f2-brand{display:flex;align-items:center;gap:clamp(14px,1.6vw,28px);margin-top:clamp(30px,4vw,60px);color:#FFFFFF;text-decoration:none;cursor:pointer;overflow:hidden}
.f2-mark{position:relative;flex:0 0 clamp(54px,6vw,112px);aspect-ratio:1;border-radius:50%;overflow:hidden;
  background:conic-gradient(from 200deg,#F77F00,#FCE38A,#B5179E,#2D0B59,#F77F00);animation:f2Spin 14s linear infinite}
.f2-mark::before{content:"";position:absolute;inset:-18%;background:#0D0B11;
  clip-path:polygon(0 20%,100% 8%,100% 19%,0 31%,0 43%,100% 31%,100% 42%,0 54%,0 66%,100% 54%,100% 65%,0 77%)}
@keyframes f2Spin{to{transform:rotate(360deg)}}
.f2-word{display:block;flex:1 1 auto;min-width:0;white-space:nowrap;font-family:var(--disp);font-weight:700;line-height:1.02;
  font-size:clamp(54px,10.6vw,206px);letter-spacing:-.01em;
  background:linear-gradient(90deg,#FCE38A 0%,#F77F00 25%,#B5179E 52%,#7B1FA2 74%,#3B1270 100%);background-size:220% 100%;
  -webkit-background-clip:text;background-clip:text;color:transparent;animation:f2Flow 9s ease-in-out infinite alternate;
  clip-path:inset(0 100% 0 0);transition:clip-path 1.4s cubic-bezier(.7,0,.2,1)}
html[dir=rtl] .f2-word{clip-path:inset(0 0 0 100%)}
.f2.in .f2-word{clip-path:inset(0 0 0 0)!important}
html[lang=en] .f2-word{letter-spacing:-.05em}
@keyframes f2Flow{from{background-position:0% 0}to{background-position:100% 0}}
.f2-legal{display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px;margin-top:clamp(14px,1.6vw,24px);padding:16px 0 22px;border-top:1px solid rgba(255,255,255,.09);font-size:12px;color:rgba(255,255,255,.5)}
.f2-up{margin-inline-start:auto;display:inline-flex;align-items:center;gap:8px;color:#FCF4DA!important;text-decoration:none;font-size:12.5px;padding:8px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.18);transition:background .2s,border-color .2s}
.f2-up:hover{background:rgba(255,255,255,.08);border-color:rgba(250,154,65,.6)}
.f2-up svg{transition:transform .3s}.f2-up:hover svg{transform:translateY(-3px)}
.f2-floor{height:64px;background:repeating-linear-gradient(180deg,#13101A 0 7px,#191521 7px 9px,#1F1928 9px 14px);
  -webkit-mask-image:linear-gradient(180deg,transparent,#000000 70%);mask-image:linear-gradient(180deg,transparent,#000000 70%);opacity:.9}
.f2 .rv2{opacity:0;transform:translateY(16px);transition:opacity .8s,transform .8s cubic-bezier(.2,.8,.2,1)}
.f2.in .rv2{opacity:1;transform:none}
@media(max-width:980px){.f2-top{grid-template-columns:1fr 1fr}.f2-top>div:first-child{grid-column:1/-1}}
@media(max-width:560px){.f2-in{width:min(100% - 32px,1340px)}.f2-top{grid-template-columns:1fr 1fr}.f2-word{font-size:10.5vw}html[lang=en] .f2-word{font-size:13vw}}
@media(prefers-reduced-motion:reduce){.f2-strip i,.f2-mark,.f2-word,header.top .brand,.hmark{animation:none!important}.f2-word{clip-path:none!important}}
`;

const A = (ar, en) => `<span class="lgA">${ar}</span><span class="lgE">${en}</span>`;
function footerHTML() {
  const G = [["idea", "الفكرة", "The idea"], ["tour", "الجولة", "The tour"], ["day", "يوم كامل", "A full day"], ["walk", "امشِ داخل", "Walk inside"],
             ["compare", "المقارنة", "Compare"], ["numbers", "الأرقام", "The numbers"], ["quiz", "المسابقة", "Quiz"], ["files", "الملفات", "Files"]];
  return `<div class="f2">
   <div class="f2-strip" aria-hidden="true"><i class="c"></i><i class="w"></i><b></b></div>
   <div class="f2-in">
    <div class="f2-top">
     <div class="rv2"><h3 class="f2-h">${A("كل ساعة لها حملها، <em>وكل رقم له مصدره.</em>", "Every hour has its load. <em>Every number has its source.</em>")}</h3>
      <p>${A("بقالة مساحتها ٣٥٠ مترًا مربعًا في القصيم، حُسب حملها ساعةً بساعة، وصُمّم تكييفها واختيرت أجهزتها بأسعار حقيقية.", "A 350 square-metre grocery in Al-Qassim, its load computed hour by hour, its air conditioning designed and its units chosen at real prices.")}</p>
      <div class="f2-team"><span class="f2-by">${A("إعداد", "Made by")}</span>
        <span class="f2-nm">${A("لبنى البصير", "Lubna Albusayr")}</span><span class="f2-amp" aria-hidden="true"></span><span class="f2-nm">${A("رتاج الحميد", "Ritaj Alhumaid")}</span></div></div>
     <div class="f2-col rv2" style="transition-delay:.08s"><h5>${A("الأقسام", "SECTIONS")}</h5>
      ${G.map(([g, a, e]) => `<a data-go2="${g}">${A(a, e)}</a>`).join("")}</div>
     <div class="f2-col rv2" style="transition-delay:.16s"><h5>${A("المشروع", "THE PROJECT")}</h5>
      <span class="it">${A("مشروع الأحمال الحرارية · مقرّر ME 327", "Thermal loads project · ME 327")}</span>
      <span class="it">${A("كلية الهندسة · جامعة القصيم", "College of Engineering · Qassim University")}</span>
      <span class="it">${A("الحسابات منقولة من ملف الحسابات ومطابقة له ساعةً بساعة.", "Calculations ported from the workbook and checked against it hour by hour.")}</span></div>
     <div class="f2-col rv2" style="transition-delay:.24s"><h5>${A("المصادر", "SOURCES")}</h5>
      <span class="it">${A("بيتا، «مبادئ تكييف الهواء وأنظمته»، الطبعة 4", "Pita, <i>Air Conditioning Principles and Systems</i>, 4th ed.")}</span>
      <span class="it">${A("كود البناء السعودي 601", "Saudi Building Code SBC 601")}</span>
      <span class="it">${A("نشرة بيانات ثلاجات هوسمان", "Hussmann case data")}</span>
      <span class="it">${A("المواصفة السعودية 2663 لكفاءة الطاقة", "SASO 2663 minimum EER")}</span>
      <span class="it">${A("تعرفة الكهرباء السعودية من 1 يناير 2027", "Saudi electricity tariff from 1 Jan 2027")}</span></div>
    </div>
    <a class="f2-brand" data-go2="idea" aria-label="SMARTMART"><span class="f2-mark" aria-hidden="true"></span><span class="f2-word">${A("سمـــارت مـــارت", "SMARTMART")}</span></a>
    <div class="f2-legal"><span id="fThanks" class="fthanks"></span><span>${A("جامعة القصيم · 2026", "Qassim University · 2026")}</span>
      <a class="f2-up" href="#" onclick="window.scrollTo({top:0,behavior:'smooth'});return false"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>${A("إلى الأعلى", "Back to top")}</a></div>
   </div>
   <div class="f2-floor" aria-hidden="true"></div></div>`;
}

function headerSky() {
  const h = document.querySelector("header.top"); if (!h || h.querySelector(".hsky")) return;
  const cv = document.createElement("canvas"); cv.className = "hsky"; cv.setAttribute("aria-hidden", "true"); h.prepend(cv);
  const c = cv.getContext("2d"); let W = 0, Hh = 0, dpr = 1;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = h.clientWidth; Hh = h.clientHeight; cv.width = W * dpr; cv.height = Hh * dpr; };
  size(); addEventListener("resize", size);
  const P = Array.from({ length: 70 }, (_, k) => ({ x: Math.random(), y: Math.random(), s: 0.25 + Math.random() * 0.9, r: 0.6 + Math.random() * 1.3,
    warm: k % 6 === 0, ph: Math.random() * 6.28 }));
  const stars = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random() * 0.8, r: Math.random() * 1.1 + .2, t: Math.random() * 6 }));
  let last = 0;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    if (h.getBoundingClientRect().bottom > 0 && W) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, Hh);
      for (const s of stars) { const a = .25 + .25 * Math.sin(ts / 900 + s.t); c.fillStyle = `rgba(246,241,232,${a})`; c.beginPath(); c.arc(s.x * W, s.y * Hh, s.r, 0, 6.283); c.fill(); }
      for (const p of P) {
        if (!RM) { p.x += p.s * dt * 0.035 * (p.warm ? -1 : 1); p.y += Math.sin(ts / 1400 + p.ph) * dt * 0.02; }
        if (p.x > 1.05) p.x = -0.05; if (p.x < -0.05) p.x = 1.05; if (p.y < 0) p.y = 1; if (p.y > 1) p.y = 0;
        const x = p.x * W, y = p.y * Hh;
        const g = c.createLinearGradient(x - 26 * p.s, y, x, y);
        const col = p.warm ? "240,138,75" : "143,193,227";
        g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${.55 * p.s})`);
        c.strokeStyle = g; c.lineWidth = p.r; c.lineCap = "round";
        c.beginPath(); c.moveTo(x - (p.warm ? -26 : 26) * p.s, y); c.lineTo(x, y); c.stroke();
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* the thermostat in the header: the design day's curve, a dot running round it */
function headerSpark() {
  const live = document.querySelector(".hlive"); if (!live || live.querySelector(".hspark")) return;
  const NS = "http://www.w3.org/2000/svg";
  const sv = document.createElementNS(NS, "svg"); sv.setAttribute("class", "hspark"); sv.setAttribute("viewBox", "0 0 118 34");
  sv.innerHTML = `<defs><linearGradient id="hsG" x1="0" x2="1"><stop offset="0" stop-color="#E186CF"/><stop offset="1" stop-color="#FA9A41"/></linearGradient>
    <linearGradient id="hsA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(250,154,65,.35)"/><stop offset="1" stop-color="rgba(250,154,65,0)"/></linearGradient></defs>
    <path class="ar"/><path class="ln"/><circle class="pk" r="2.4"/><circle class="dt" r="2.8"/>`;
  const clk = document.createElement("span"); clk.className = "hclock";
  live.querySelector(".hdot") && live.querySelector(".hdot").remove();
  live.prepend(clk); live.prepend(sv);
  let pts = null;
  const build = () => {
    if (typeof R === "undefined" || !R) return false;
    const v = R.bld.map(b => b.coil), mx = Math.max(...v);
    pts = v.map((q, i) => [3 + i / 23 * 112, 31 - q / mx * 27]);
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    sv.querySelector(".ln").setAttribute("d", d);
    sv.querySelector(".ar").setAttribute("d", d + " L115 33 L3 33 Z");
    const k = v.indexOf(mx); sv.querySelector(".pk").setAttribute("cx", pts[k][0]); sv.querySelector(".pk").setAttribute("cy", pts[k][1]);
    return true;
  };
  let lastR = null;
  function frame(ts) {
    if (typeof R !== "undefined" && R !== lastR) { lastR = R; build(); }
    if (pts) {
      const t = RM ? 19 / 23 : ((ts / 9000) % 1), f = t * 23, i = Math.floor(f), u = f - i, a = pts[i], b = pts[Math.min(23, i + 1)];
      const dt = sv.querySelector(".dt"); dt.setAttribute("cx", a[0] + (b[0] - a[0]) * u); dt.setAttribute("cy", a[1] + (b[1] - a[1]) * u);
      clk.textContent = String(i + 1).padStart(2, "0") + ":00";
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function footer() {
  const f = document.querySelector("footer.fx"); if (!f || f.querySelector(".f2")) return;
  const keep = document.getElementById("fThanks"); const thanks = keep ? keep.innerHTML : "";
  f.innerHTML = footerHTML();
  const t = document.getElementById("fThanks"); if (t) t.innerHTML = thanks;
  f.querySelectorAll("[data-go2]").forEach(a => a.addEventListener("click", e => { e.preventDefault();
    if (typeof showGroup === "function") showGroup(a.dataset.go2); scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" }); }));
  const box = f.querySelector(".f2");
  if ("IntersectionObserver" in root && !RM) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { box.classList.add("in"); io.disconnect(); } }), { threshold: 0.12 });
    io.observe(box);
  } else box.classList.add("in");
}


/* the tabs: stretch the pill across its journey, then settle; a ghost pill follows the pointer */
function navLiquid() {
  const nav = document.getElementById("nav"); if (!nav || nav.__liquid) return; nav.__liquid = true;
  const hov = document.createElement("span"); hov.className = "navHov"; nav.prepend(hov);
  nav.addEventListener("pointerover", e => { const b = e.target.closest("button"); if (!b || b.getAttribute("aria-selected") === "true") { hov.style.opacity = 0; return; }
    hov.style.left = b.offsetLeft + "px"; hov.style.width = b.offsetWidth + "px"; hov.style.opacity = 1; });
  nav.addEventListener("pointerleave", () => hov.style.opacity = 0);
  const orig = root.navPill; if (typeof orig !== "function") return;
  let last = null, tm = 0;
  root.navPill = function () {
    const ind = nav.querySelector(".navInd"), b = nav.querySelector('button[aria-selected="true"]');
    if (!ind || !b || RM || !last || last === b) { last = b; hov.style.opacity = 0; return orig.apply(this, arguments); }
    const a0 = last.offsetLeft, a1 = a0 + last.offsetWidth, b0 = b.offsetLeft, b1 = b0 + b.offsetWidth;
    ind.classList.add("go"); ind.style.left = Math.min(a0, b0) + "px"; ind.style.width = (Math.max(a1, b1) - Math.min(a0, b0)) + "px";
    clearTimeout(tm); tm = setTimeout(() => { ind.classList.remove("go"); orig(); }, 200);
    last = b; hov.style.opacity = 0;
  };
}
function init() {
  if (!document.getElementById("chcss")) { const s = document.createElement("style"); s.id = "chcss"; s.textContent = CSS; document.head.appendChild(s); }
  footer(); headerSky(); headerSpark(); navLiquid();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})(window);
