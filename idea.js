/* ============================================================================
   سمارت مارت — الفكرة الكبيرة / THE BIG IDEA
   «السوبرماركت الذي لا يهدر حرارته»
   Four beats. The shop pays three times for heat, and the third payment is
   the absurd one: it buys heat in winter while the refrigeration throws heat
   at the sky all year. Beat four closes the loop.
   Every number spoken here comes from engine.js.
   ========================================================================== */
(function (root) {
"use strict";

let FAM_SANS = 'system-ui, sans-serif', FAM_DISP = 'Georgia, serif';
function initFonts(){
  try{
    const cs = getComputedStyle(document.documentElement);
    const a = cs.getPropertyValue("--sans").trim();
    const b = cs.getPropertyValue("--disp").trim();
    if (a) FAM_SANS = a + ", system-ui, sans-serif";
    if (b) FAM_DISP = b + ", Georgia, serif";
  }catch(e){}
}

const PAL = {
  sky:"#DCDAD7", skyW:"#EAAFDF", ground:"#C1BEC6",
  shell:"#D8D6DA", shellD:"#BDB9C2", ink:"#120F18", dim:"#523E69",
  rule:"#AFAAB6", warm:"#EA7406", warmL:"#F6BE4D", cold:"#4F2276",
  coldL:"#8669A7", food:"#898392", glass:"#E8A1DA", metal:"#A09BA7",
  bad:"#EA7406", good:"#52237A"
};

/* geometry, designed at 900 × 504 then scaled */
const G = {
  W:900, H:504,
  cap:{y:0,h:64},
  gnd:372, roof:176,
  shop:{x0:148,x1:646},
  fridge:{x0:196,x1:268,y0:238,y1:366},
  cond:{x0:430,x1:548,y0:130,y1:172},
  ahu:{x0:560,x1:628,y0:300,y1:366},
  meters:{y:412,h:80}
};

const BEATS = [
  { k:"one",
    ar:"الدفعة الأولى — تبريد الطعام",
    en:"Payment one — cooling the food",
    ar2:"تسحب الثلاجة الحرارة من الحليب واللحم، وترفعها إلى المكثّف على السطح، وتطردها في الجو.",
    en2:"The case pulls heat out of the milk and the meat, lifts it to the condenser on the roof, and throws it at the sky.",
    dur:7.0 },
  { k:"two",
    ar:"الدفعة الثانية — تبريد الهواء",
    en:"Payment two — cooling the air",
    ar2:"الشمس والناس والإضاءة والباب تسخّن هواء المحل، فيسحب المكيّف الحرارة ويطردها في الجو نفسه: ٢٥.٦ كيلوواط عند الذروة.",
    en2:"Sun, people, lighting and the door heat the shop's air. The air conditioning pulls that heat out and throws it at the same sky. 25.6 kW at the peak.",
    dur:7.0 },
  { k:"three",
    ar:"الدفعة الثالثة — وهنا الهدر",
    en:"Payment three — and here is the absurdity",
    ar2:"في يناير تنخفض حرارة القصيم إلى ٥ درجات، فيُشترى الدفء للمحل: ٢٦.٦ كيلوواط. وفي اللحظة نفسها يطرد مكثّف الثلاجات على السطح الحرارة في الهواء البارد.",
    en2:"In January Al-Qassim drops to 5 °C, so you buy heat for the shop: 26.6 kW. At that same moment the refrigeration condenser stands on the roof throwing heat into the cold air.",
    dur:8.5 },
  { k:"loop",
    ar:"سمارت مارت يُغلق الدائرة",
    en:"SMARTMART closes the loop",
    ar2:"أنبوب واحد يعيد حرارة المكثّف إلى وحدة المناولة بدل الجو، فيغطّي ٣٢.٨٪ من حمل التدفئة التصميمي: ٨.٧ كيلوواط لا يُدفع ثمنها.",
    en2:"One pipe sends the condenser's heat to the air-handling unit instead of the sky. It covers 32.8% of the design heating load — 8.7 kW you stop paying for.",
    dur:9.5 }
];

/* ── particles ────────────────────────────────────────────────────────────── */
function spawn(S, path, col, size, spd){
  S.P.push({ path, t:0, col, size, spd:spd||1, life:1 });
}
/* a path is a list of [x,y]; position is piecewise-linear along it */
function at(path, u){
  const n = path.length - 1, f = Math.min(0.9999, Math.max(0, u)) * n;
  const i = Math.floor(f), g = f - i;
  const a = path[i], b = path[i+1] || path[i];
  return [a[0] + (b[0]-a[0])*g, a[1] + (b[1]-a[1])*g];
}

/* ── paths, in design units ───────────────────────────────────────────────── */
const F = G.fridge, C = G.cond, A = G.ahu;
const P_food = () => {                       // food → coil → roof → sky
  const y = F.y0 + 26 + Math.random()*76;
  return [[F.x0+18+Math.random()*26, y], [F.x1-10, y],
          [F.x1-10, F.y0-8], [C.x0+14, C.y1-6],
          [C.x0+18+Math.random()*80, C.y0-4],
          [C.x0+10+Math.random()*100, C.y0-120]];
};
const P_air = () => {                        // shop air → AHU → roof → sky
  const x = 290 + Math.random()*250;
  return [[x, 300 + Math.random()*50], [x, 250], [A.x0+8, A.y0+20],
          [A.x0+30, A.y0-8], [A.x0+34, C.y1+4], [C.x1-20, C.y1-8],
          [C.x1-40+Math.random()*50, C.y0-110]];
};
const P_gain = () => {                       // sun / people / lights → air
  const r = Math.random();
  if (r < 0.4) return [[700, 118], [600, 180], [430+Math.random()*120, 300]];
  if (r < 0.7) return [[320+Math.random()*200, 200], [330+Math.random()*180, 300]];
  return [[G.shop.x0+6, 300], [330, 310]];
};
const P_heat = () => {                       // heater → shop air
  const x = A.x0 + 6 + Math.random()*50;
  return [[x, A.y0+14], [x-40, 300], [300+Math.random()*220, 250+Math.random()*60]];
};
const P_loop = () => {                       // condenser → down the pipe → AHU → air
  const y0 = C.y1 - 10;
  return [[C.x0+30+Math.random()*80, y0], [C.x1+6, C.y1+10],
          [C.x1+6, A.y0-30], [A.x1-14, A.y0+10], [A.x0+8, A.y0+30],
          [340+Math.random()*240, 260+Math.random()*60]];
};

/* ── drawing helpers ──────────────────────────────────────────────────────── */
function rr(c,x,y,w,h,r){
  c.beginPath();
  c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
}
let BIG = 1;                                  // label scale, larger on a phone
const ENi = () => (typeof window !== "undefined" && window.LANG === "en");
const capS = (t=>{const s=t.replace(/[A-Z][A-Z'’]+/g,w=>w.toLowerCase());return s.charAt(0).toUpperCase()+s.slice(1);});
function lab(c,x,y,ar,en,sc,align){
  c.textAlign = align || "center";
  c.fillStyle = PAL.dim;
  c.font = `${(10.5*BIG).toFixed(1)}px ${FAM_SANS}`;
  c.direction = ENi() ? "ltr" : "rtl"; c.fillText(ENi() ? capS(en) : ar, x, y + 4*BIG);
  c.direction = "inherit";
}
function arrowTo(c,a,b,w,col,dash){
  c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash||[]);
  c.beginPath(); c.moveTo(a[0],a[1]); c.lineTo(b[0],b[1]); c.stroke();
  c.setLineDash([]);
  const an = Math.atan2(b[1]-a[1], b[0]-a[0]), s = w*3.1;
  c.fillStyle = col; c.beginPath();
  c.moveTo(b[0],b[1]);
  c.lineTo(b[0]-s*Math.cos(an-0.42), b[1]-s*Math.sin(an-0.42));
  c.lineTo(b[0]-s*Math.cos(an+0.42), b[1]-s*Math.sin(an+0.42));
  c.closePath(); c.fill();
}

/* ── public ───────────────────────────────────────────────────────────────── */
function make(canvas){
  initFonts();
  return { canvas, i:0, t:0, P:[], playing:true, spark:0, pipe:0 };
}
function jump(S, k){
  S.i = Math.max(0, Math.min(BEATS.length-1, k));
  S.t = 0; S.P.length = 0;
  S.pipe = S.i === 3 ? 0 : 0;
}
function tick(S, dt){
  if (!S.playing) { drawFrame(S); return; }
  S.t += dt;
  const B = BEATS[S.i];
  if (S.t > B.dur) { S.i = (S.i + 1) % BEATS.length; S.t = 0; S.P.length = 0; }
  if (S.i === 3) S.pipe = Math.min(1, S.pipe + dt/1.4); else S.pipe = 0;

  /* spawn by beat */
  S.spark += dt;
  const every = 0.085;
  while (S.spark > every){
    S.spark -= every;
    const b = S.i;
    if (b === 0){ spawn(S, P_food(), PAL.warm, 3.1, 0.30); }
    if (b === 1){ spawn(S, P_gain(), PAL.warmL, 2.7, 0.42);
                  if (Math.random()<0.8) spawn(S, P_air(), PAL.warm, 3.1, 0.30); }
    if (b === 2){ if (Math.random()<0.55) spawn(S, P_food(), PAL.warm, 3.1, 0.30);
                  spawn(S, P_heat(), PAL.warmL, 3.4, 0.33); }
    if (b === 3){ if (S.pipe > 0.6) spawn(S, P_loop(), PAL.warm, 3.4, 0.26);
                  if (Math.random()<0.35) spawn(S, P_food(), PAL.warm, 3.1, 0.30); }
  }
  for (let k = S.P.length - 1; k >= 0; k--){
    const p = S.P[k];
    p.t += dt * p.spd;
    if (p.t >= 1) S.P.splice(k,1);
  }
  drawFrame(S);
}

function drawFrame(S){
  const cv = S.canvas, c = cv.getContext("2d");
  const sc = cv.width / G.W, H = G.H * sc;
  const cssW = cv.width / Math.min(2, root.devicePixelRatio || 1);
  BIG = cssW < 640 ? Math.min(2.1, 640 / cssW * 1.05) : 1;
  const B = BEATS[S.i], winter = S.i >= 2;
  c.save(); c.scale(sc, sc); c.translate(0, -56);
  const w = G.W, h = G.H;

  /* sky and ground */
  const sky = c.createLinearGradient(0, G.cap.h, 0, G.gnd);
  sky.addColorStop(0, winter ? "#E79FD8" : "#D5D4D7");
  sky.addColorStop(1, winter ? "#DCDCDB" : "#E5E1DA");
  c.fillStyle = sky; c.fillRect(0, G.cap.h, w, G.gnd - G.cap.h);
  c.fillStyle = PAL.ground; c.fillRect(0, G.gnd, w, G.meters.y - G.gnd);

  /* sun or snow */
  if (!winter){
    c.fillStyle = "#F6C35C"; c.beginPath(); c.arc(712, 116, 19, 0, 7); c.fill();
    c.strokeStyle = "#F6C35C"; c.lineWidth = 1.6;
    for (let k=0;k<10;k++){ const a=k*0.628;
      c.beginPath(); c.moveTo(712+Math.cos(a)*25, 116+Math.sin(a)*25);
      c.lineTo(712+Math.cos(a)*33, 116+Math.sin(a)*33); c.stroke(); }
    lab(c, 712, 160, "٤٦ درجة في الخارج", "46 °C OUTSIDE", 1);
  } else {
    c.strokeStyle = "#8568A6"; c.lineWidth = 1.5;
    for (let k=0;k<6;k++){ const x=676+((k*37)%86), y=96+((k*29)%54);
      for (let a=0;a<3;a++){ const an=a*1.047;
        c.beginPath(); c.moveTo(x-Math.cos(an)*7, y-Math.sin(an)*7);
        c.lineTo(x+Math.cos(an)*7, y+Math.sin(an)*7); c.stroke(); } }
    lab(c, 712, 168, "٥ درجات في الخارج", "5 °C OUTSIDE", 1);
  }

  /* shop shell */
  const sx0 = G.shop.x0, sx1 = G.shop.x1;
  c.fillStyle = PAL.shell; c.fillRect(sx0, G.roof, sx1-sx0, G.gnd-G.roof);
  c.fillStyle = PAL.shellD; c.fillRect(sx0, G.roof-9, sx1-sx0+14, 9);
  c.strokeStyle = PAL.rule; c.lineWidth = 1.2;
  c.strokeRect(sx0, G.roof, sx1-sx0, G.gnd-G.roof);
  /* glass shopfront on the left */
  c.fillStyle = PAL.glass; c.globalAlpha = 0.55;
  c.fillRect(sx0+2, 250, 26, G.gnd-252); c.globalAlpha = 1;
  c.strokeStyle = PAL.rule; c.strokeRect(sx0+2, 250, 26, G.gnd-252);
  /* shelves, to read as a shop */
  c.fillStyle = PAL.metal;
  [[300,318],[300,286],[372,318],[372,286]].forEach(([x,y])=>c.fillRect(x,y,58,4));
  c.fillStyle = PAL.food;
  for (let k=0;k<12;k++) c.fillRect(302+(k%4)*14, (k<4?306:k<8?274:306)+(k>=8?32:0), 10, 11);
  lab(c, 352, 352, "صالة البيع", "SALES FLOOR", 1);

  /* fridge */
  c.fillStyle = "#D8D5D2"; c.fillRect(F.x0, F.y0, F.x1-F.x0, F.y1-F.y0);
  c.strokeStyle = PAL.rule; c.strokeRect(F.x0, F.y0, F.x1-F.x0, F.y1-F.y0);
  c.fillStyle = PAL.metal;
  for (let k=0;k<3;k++) c.fillRect(F.x0+8, F.y0+32+k*30, F.x1-F.x0-18, 3.5);
  c.fillStyle = PAL.food;
  for (let k=0;k<9;k++) c.fillRect(F.x0+12+(k%3)*18, F.y0+20+Math.floor(k/3)*30, 13, 11);
  /* the coil at the back */
  c.strokeStyle = PAL.cold; c.lineWidth = 2;
  c.beginPath(); for (let k=0;k<7;k++){ const y=F.y0+10+k*17;
    c.moveTo(F.x1-9, y); c.lineTo(F.x1-3, y); } c.stroke();
  lab(c, (F.x0+F.x1)/2, F.y1+16, "ثلاجة مفتوحة", "OPEN CASE", 1);

  /* rooftop condenser */
  c.fillStyle = "#C6C3CA"; rr(c, C.x0, C.y0, C.x1-C.x0, C.y1-C.y0, 3); c.fill();
  c.strokeStyle = PAL.rule; c.lineWidth = 1.2; c.stroke();
  c.strokeStyle = PAL.metal; c.lineWidth = 1.4;
  for (let k=0;k<3;k++){ const cx=C.x0+22+k*38;
    c.beginPath(); c.arc(cx, (C.y0+C.y1)/2, 13, 0, 7); c.stroke(); }
  lab(c, (C.x0+C.x1)/2, C.y0-14, "مكثّف على السطح", "ROOFTOP CONDENSER", 1);

  /* air handler / heater inside */
  c.fillStyle = "#CECCD0"; c.fillRect(A.x0, A.y0, A.x1-A.x0, A.y1-A.y0);
  c.strokeStyle = PAL.rule; c.lineWidth = 1.2;
  c.strokeRect(A.x0, A.y0, A.x1-A.x0, A.y1-A.y0);
  c.fillStyle = winter ? PAL.warm : PAL.cold;
  c.fillRect(A.x0+8, A.y0+10, A.x1-A.x0-16, 7);
  c.fillStyle = PAL.metal;
  for (let k=0;k<4;k++) c.fillRect(A.x0+10, A.y0+26+k*9, A.x1-A.x0-20, 3);
  lab(c, (A.x0+A.x1)/2, A.y1+16,
      winter ? "وحدة المناولة · تدفئة" : "وحدة المناولة · تبريد",
      winter ? "AIR HANDLER · HEATING" : "AIR HANDLER · COOLING", 1);

  /* the reclaim pipe, drawn growing in beat four */
  if (S.i === 3 && S.pipe > 0){
    const u = S.pipe;
    c.strokeStyle = PAL.good; c.lineWidth = 5; c.lineCap = "round";
    c.beginPath();
    const pts = [[C.x1-6, C.y1-6], [C.x1+16, C.y1+18], [C.x1+16, A.y0-26], [A.x1-10, A.y0+8]];
    const total = 3, lim = u*total;
    c.moveTo(pts[0][0], pts[0][1]);
    for (let k=0;k<3;k++){
      const f = Math.min(1, Math.max(0, lim - k));
      if (f <= 0) break;
      c.lineTo(pts[k][0] + (pts[k+1][0]-pts[k][0])*f,
               pts[k][1] + (pts[k+1][1]-pts[k][1])*f);
    }
    c.stroke(); c.lineCap = "butt";
    if (u > 0.92){
      c.fillStyle = PAL.good; c.font = `600 ${(11*BIG).toFixed(1)}px ${FAM_SANS}`;
      c.textAlign = "left"; c.font = `${(12.5*BIG).toFixed(1)}px ${FAM_SANS}`;
      c.direction = ENi() ? "ltr" : "rtl";
      c.fillText(ENi() ? "Heat reclaim" : "استرجاع الحرارة", C.x1+26, A.y0-44-7*BIG); c.direction = "inherit";
    }
  }

  /* struck-out sky arrow: what an ordinary shop does with the heat */
  if (S.i === 3 && S.pipe > 0.5){
    const a=[C.x0+40, C.y0-16], b=[C.x0+40, C.y0-74];
    arrowTo(c, a, b, 2, PAL.rule, [5,5]);
    c.strokeStyle = PAL.bad; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(C.x0+20, C.y0-56); c.lineTo(C.x0+60, C.y0-34); c.stroke();
  } else if (S.i <= 2){
    arrowTo(c, [C.x0+56, C.y0-20], [C.x0+56, C.y0-76], 2.2,
            S.i===2 ? PAL.bad : PAL.warm);
  }

  /* particles */
  S.P.forEach(p=>{
    const [x,y] = at(p.path, p.t);
    const fade = p.t > 0.86 ? (1 - p.t)/0.14 : 1;
    c.globalAlpha = Math.max(0, Math.min(1, fade)) * 0.9;
    c.fillStyle = p.col;
    c.beginPath(); c.arc(x, y, p.size, 0, 7); c.fill();
  });
  c.globalAlpha = 1;

  /* three meters */
  const my = G.meters.y, mw = (w - 48 - 2*14)/3;
  const MET = [
    [ENi()?"1":"١", "تبريد الطعام", "COOLING THE FOOD", S.i>=0],
    [ENi()?"2":"٢", "تبريد الهواء", "COOLING THE AIR", S.i>=1],
    [ENi()?"3":"٣", "تدفئة المحل", "HEATING THE SHOP", S.i>=2]
  ];
  MET.forEach((m,k)=>{
    const x = 24 + k*(mw+14), on = m[3], killed = (k===2 && S.i===3 && S.pipe>0.8);
    c.fillStyle = on ? (killed ? "#F1E2F1" : "#FCF3D6") : "#D8D6DA";
    c.fillRect(x, my, mw, 64);
    c.strokeStyle = killed ? PAL.good : (on ? PAL.ink : PAL.rule);
    c.lineWidth = killed || on ? 1.6 : 1; c.strokeRect(x, my, mw, 64);
    c.textAlign = "center";
    c.fillStyle = killed ? PAL.good : (on ? PAL.warm : PAL.rule);
    c.font = `${(26*Math.min(BIG,1.25)).toFixed(1)}px ${FAM_DISP}`;
    c.direction = "ltr"; c.fillText(killed ? "−32.8%" : m[0], x+mw/2, my+31); c.direction = "inherit";
    c.fillStyle = on ? PAL.ink : PAL.rule;
    c.font = `${(12*Math.min(BIG,1.4)).toFixed(1)}px ${FAM_SANS}`; c.fillText(ENi() ? capS(m[2]) : m[1], x+mw/2, my+34+16*Math.min(BIG,1.4));
  });

  c.restore();
}

function wrapTo(c, text, x, y, max, lh, align){
  const words = text.split(" ");
  let line = "", yy = y;
  c.textAlign = align;
  words.forEach(wd=>{
    const t = line ? line+" "+wd : wd;
    if (c.measureText(t).width > max && line){ c.fillText(line, x, yy); yy += lh; line = wd; }
    else line = t;
  });
  if (line) c.fillText(line, x, yy);
}

root.IDEA = { make, tick, jump, BEATS };

})(window);
