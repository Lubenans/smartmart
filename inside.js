/* ============================================================================
   SMARTMART — INSIDE THE STORE
   An animated cross-section of the shop. Every stream's particle count and
   every number is taken from the SAME verified engine that drives the rest of
   the application (engine.js, checked hour by hour against
   SMARTMART_Calculations.xlsx). Nothing here is decorative invention: a stream
   is dense because its watts are large.

   Labels do NOT live in the drawing — eleven of them cannot fit without
   colliding. They live in the list beneath it, which doubles as the legend and
   as the focus control. Picking one dims every other stream and prints a
   single large caption in the clear top-left corner.
   ========================================================================== */
(function (root) {
"use strict";

/* ── drawing constants ───────────────────────────────────────────────────── */
const VW = 980, VH = 470;
const FLOOR = 404;              // floor level, px
const MPV   = 62;               // vertical px per metre
const Y     = m => FLOOR - m * MPV;
const CEIL  = Y(4.0);           // 156 — underside of roof
const ROOFT = CEIL - 20;        // 136 — top of roof slab
const XL    = 150;              // inside face of the storefront glass
const GLASS = 132;              // outside face of the glass
const XR    = 876;              // inside face of the east wall
const EASTO = 896;

const C = {
  ink:"#120F18", dim:"#523E69", rule:"#AFAAB6", fill:"#D1CFD3",
  cold:"#4F2276", warm:"#EA7406", paper:"#FBF0CB", card:"#FCF3D6",
  sun:"#F9871C", out:"#938D9B", slab:"#C7C4CB", sky:"#D7D5D9", glass:"#EDB8E3"
};

const NS = "http://www.w3.org/2000/svg";
function el(p, n, a) {
  const e = document.createElementNS(NS, n);
  if (a) for (const k in a) e.setAttribute(k, a[k]);
  p.appendChild(e); return e;
}
function tx(p, x, y, t, a) {
  const e = el(p, "text", Object.assign({ x, y }, a || {}));
  e.textContent = t; return e;
}
function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
const fmt = (v, d = 0) => Number(v).toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });

/* small dim caption used for the fixed parts of the building */
function anchor(g, x, y, ar, en, an) {
  tx(g, x, y, ar, { "text-anchor":an||"middle", "font-size":10.5, fill:C.dim,
    "font-family":"var(--sans)", "paint-order":"stroke", stroke:C.paper, "stroke-width":3 });
  tx(g, x, y + 10, en, { "text-anchor":an||"middle", "font-size":7.5, fill:C.rule,
    "letter-spacing":"0.1em", "paint-order":"stroke", stroke:C.paper, "stroke-width":2.5 });
}

/* ── the two marks: a snowflake for cold, a rising wisp for heat ─────────────
   Drawn as unit-size paths and placed with a transform, so one string is
   reused by every particle and only the transform changes per frame. */
const FLAKE_D = (() => { let d = "";
  for (let k = 0; k < 6; k++) {
    const a = k*Math.PI/3, ax = Math.cos(a), ay = Math.sin(a);
    d += `M0 0L${ax.toFixed(3)} ${ay.toFixed(3)}`;
    const bx = ax*0.56, by = ay*0.56;
    for (const t of [0.75, -0.75])
      d += `M${bx.toFixed(3)} ${by.toFixed(3)}L${(bx+Math.cos(a+t)*0.34).toFixed(3)} ${(by+Math.sin(a+t)*0.34).toFixed(3)}`;
  }
  return d; })();
const WISP_D = (() => { let d = "";
  for (let i = 0; i <= 20; i++) {
    const t = i/20, y = 1.7 - t*3.4, x = Math.sin(t*4*Math.PI)*0.30;
    d += (i ? "L" : "M") + x.toFixed(3) + " " + y.toFixed(3);
  }
  return d; })();
const MARK = { cold:{ d:FLAKE_D, w:0.15, r:7.4 }, warm:{ d:WISP_D, w:0.21, r:6.2 } };

/* ── a sampled polyline a particle rides along ───────────────────────────── */
function track(pts) {
  const len = [0]; let L = 0;
  for (let i = 1; i < pts.length; i++) {
    L += Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]);
    len.push(L);
  }
  return { L, at(t) {
    const d = (t - Math.floor(t)) * L;
    let i = 1; while (i < len.length - 1 && len[i] < d) i++;
    const f = (d - len[i-1]) / ((len[i] - len[i-1]) || 1);
    return [pts[i-1][0] + (pts[i][0] - pts[i-1][0]) * f,
            pts[i-1][1] + (pts[i][1] - pts[i-1][1]) * f];
  } };
}

/* ── the eleven streams ──────────────────────────────────────────────────── */
const STREAMS = [
  { mark:"warm", id:"door", ar:"هواء حار يدخل من الباب", en:"HOT AIR IN AT THE DOOR", col:"#EA7406", kind:"in",
    note_ar:"كل زبون يفتح الباب يدخل معه هواء بدرجة ٤٢، وهذا أكبر حمل منفرد في المتجر، ولهذا أضفنا غرفة مدخل.",
    note_en:"Every customer who opens the door lets in air at 42 °C. It is the largest single load in the shop, which is why there is a vestibule.",
    w:(r,i)=>r.zones[0].hrs[i].inf_s + r.zones[0].hrs[i].inf_l,
    trk:()=>[[[GLASS-26,Y(1.5)],[XL+30,Y(1.2)],[250,Y(1.8)],[380,Y(2.3)]],
             [[GLASS-26,Y(0.8)],[XL+30,Y(0.6)],[270,Y(1.0)],[410,Y(1.6)]],
             [[GLASS-26,Y(2.1)],[XL+30,Y(1.9)],[240,Y(2.5)],[350,Y(3.0)]]] },

  { id:"people", ar:"حرارة من الناس", en:"HEAT FROM PEOPLE", col:"#EA7406", kind:"in",
    note_ar:"كل شخص يشعّ حرارة جسمه ويُخرج رطوبةً مع أنفاسه، ويفرض أيضًا إدخال هواء خارجي ليتنفّسه.",
    note_en:"Each person gives off body heat and moisture with every breath — and also obliges us to bring in outdoor air for them.",
    w:(r,i)=>r.zones.reduce((a,z)=>a + z.hrs[i].people_s + z.hrs[i].people_l, 0),
    trk:()=>[] },

  { mark:"warm", id:"fresh", ar:"هواء خارجي للتهوية", en:"FRESH AIR BROUGHT IN", col:"#F97E0A", kind:"in",
    note_ar:"يُدخَل هواء من الخارج ليتنفّس الناس، ويحدّد كود البناء السعودي كميته بحسب عدد الناس والمساحة.",
    note_en:"Outdoor air is brought in for people to breathe. The Saudi code sets the amount from the number of people and the floor area.",
    w:(r,i)=>r.bld[i].vent_s + r.bld[i].vent_l,
    trk:()=>[[[VW-10,96],[726,96]],[[VW-10,112],[726,112]]] },

  { mark:"warm", id:"roof", ar:"حرارة من السقف", en:"HEAT THROUGH THE ROOF", col:"#EA7406", kind:"in",
    note_ar:"يخزّن السقف حرارة الشمس طوال النهار ويُطلقها بعد المغرب؛ ولهذا تكون الذروة الساعة ٨ مساءً لا عند الظهر.",
    note_en:"The roof stores the day's sun and keeps releasing it after sunset — which is why the peak is at 20:00 and not at noon.",
    w:(r,i)=>r.env[i].roof,
    trk:()=>[230,330,430,530,760,820].map(x=>[[x,ROOFT-14],[x,CEIL+52]]) },

  { mark:"warm", id:"glass", ar:"حرارة عبر الزجاج والباب", en:"CONDUCTION, GLASS AND DOOR", col:"#F98213", kind:"in",
    note_ar:"حتى بلا شمس مباشرة، يسخّن الزجاج الحارّ الهواء الملاصق له، والزجاج منخفض الانبعاثية يقلّل ذلك.",
    note_en:"Even with no direct sun on it, hot glass warms the air against it. Low-e glass cuts this down.",
    w:(r,i)=>r.env[i].glassSF + r.env[i].glassOF + r.env[i].door,
    trk:()=>[Y(3.3),Y(2.6)].map(y=>[[GLASS-18,y],[XL+76,y]]) },

  { id:"sun", ar:"شمس تدخل من الزجاج", en:"SOLAR THROUGH THE GLASS", col:"#FA8E28", kind:"in",
    note_ar:"يعبر ضوء الشمس الزجاج فيتحوّل حرارةً في الداخل، والمظلة والزجاج منخفض الانبعاثية يمنعان أغلبه.",
    note_en:"Sunlight passes through the glass and turns into heat inside. The canopy and the low-e coating stop most of it.",
    w:(r,i)=>r.env[i].solarSF + r.env[i].solarOF,
    ray:true, trk:()=>[] },

  { mark:"warm", id:"lights", ar:"إضاءة وأجهزة", en:"LIGHTS AND EQUIPMENT", col:"#F97F0C", kind:"in",
    note_ar:"كل واط يدخل المصباح يتحوّل حرارةً في النهاية، والإضاءة بالصمّامات الضوئية تقلّل الحمل مرتين: كهرباء أقل وحرارة أقل.",
    note_en:"Every watt that enters a lamp ends up as heat. LED lighting saves twice: less electricity and less cooling.",
    w:(r,i)=>r.zones.reduce((a,z)=>a + z.hrs[i].lights + z.hrs[i].equip, 0),
    trk:()=>[260,440,620,790].map(x=>[[x,CEIL+14],[x,Y(2.6)]]) },

  { mark:"warm", id:"wall", ar:"حرارة من الجدران", en:"HEAT THROUGH THE WALLS", col:"#FA9434", kind:"in",
    note_ar:"تمرّر الجدران المعزولة حرارةً أقل بكثير من الزجاج: المساحة نفسها تقريبًا وحمل أقل بأضعاف.",
    note_en:"The insulated walls let through far less heat than the glass — similar area, a fraction of the load.",
    w:(r,i)=>r.env[i].wallN + r.env[i].wallE + r.env[i].wallS + r.env[i].wallW,
    trk:()=>[Y(3.2),Y(2.2)].map(y=>[[EASTO+12,y],[XR-70,y]]) },

  { mark:"warm", id:"out", ar:"هواء يخرج إلى الخارج", en:"AIR PUSHED BACK OUT", col:C.out, kind:"out",
    note_ar:"لا بدّ أن تخرج كمية الهواء التي دخلت نفسها، من الباب ومن الفتحات، وإلا ارتفع ضغط المبنى.",
    note_en:"Whatever air comes in has to leave again, through the door and the leaks.",
    w:(r,i)=>r.bld[i].vent_s + r.bld[i].vent_l,
    trk:()=>[[[XL+96,Y(3.55)],[GLASS-34,Y(3.75)]]] },

  { mark:"cold", id:"cases", ar:"برودة من الثلاجات المفتوحة", en:"COLD SPILLING FROM THE OPEN CASES", col:"#5A4473", kind:"help",
    note_ar:"تسحب الثلاجات المفتوحة الحرارة من الممر وتطردها في الخارج عند المكثّف، فتساعد التكييف بدل أن تُتعبه.",
    note_en:"The open cases pull heat out of the aisle and throw it outdoors at the condenser — they help the air conditioning instead of loading it.",
    w:(r,i)=>-(r.zones[1].hrs[i].credit_s + r.zones[1].hrs[i].credit_l),
    trk:()=>[[[820,Y(1.5)],[790,Y(0.8)],[720,Y(0.22)],[610,Y(0.16)]],
             [[820,Y(1.0)],[792,Y(0.5)],[730,Y(0.18)],[650,Y(0.14)]]] },

  { mark:"cold", id:"supply", ar:"التكييف يُزيل الحرارة", en:"THE AIR CONDITIONING REMOVES", col:"#4F2276", kind:"out",
    note_ar:"يخرج الهواء من الملف بدرجة ١٣، فينزل ويسحب كل الحرارة السابقة، ثم يعود إلى الوحدة.",
    note_en:"Air leaves the coil at 13 °C, falls, picks up all the heat above and returns to the unit.",
    w:(r,i)=>r.bld[i].coil,
    trk:()=>[250,400,550,700].map(x=>[[x,Y(3.25)],[x,Y(1.3)],[x+30,Y(0.45)]]) }
];

/* ── static scene ────────────────────────────────────────────────────────── */
function hatch(defs) {
  const p = el(defs, "pattern", { id:"ins-hatch", width:7, height:7,
    patternUnits:"userSpaceOnUse", patternTransform:"rotate(45)" });
  el(p, "rect", { width:7, height:7, fill:C.slab });
  el(p, "line", { x1:0, y1:0, x2:0, y2:7, stroke:C.rule, "stroke-width":1.3 });
}

/* sun climbs an arc through the day; nothing is drawn at night */
/* The sun stays to the LEFT of the building: a ray from it to the storefront
   then reaches the glass without crossing the roof, which is what actually
   happens. The south glass only sees the sun at a shallow angle, which is why
   the solar gain through it is modest even at noon. */
function sunAt(hour) {
  if (hour < 6 || hour > 19) return null;
  const t = (hour - 6) / 13;
  return [24 + t * 62, 110 - 74 * Math.sin(t * Math.PI)];
}

function scene(g, R, i, hour) {
  el(g, "rect", { x:0, y:0, width:VW, height:VH, fill:C.sky });
  el(g, "rect", { x:GLASS, y:CEIL, width:EASTO - GLASS, height:FLOOR - CEIL, fill:C.paper });

  // sun or night marker
  const s = sunAt(hour);
  if (s) {
    el(g, "circle", { cx:s[0], cy:s[1], r:15, fill:C.sun });
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      el(g, "line", { x1:s[0] + Math.cos(a) * 20, y1:s[1] + Math.sin(a) * 20,
        x2:s[0] + Math.cos(a) * 27, y2:s[1] + Math.sin(a) * 27, stroke:C.sun, "stroke-width":2 });
    }
    anchor(g, s[0], s[1] + 46, "الشمس", "SUN");
  } else {
    el(g, "path", { d:`M 58,52 a 15,15 0 1,1 -13,-14 a 12,12 0 1,0 13,14 z`, fill:C.rule });
    anchor(g, 50, 92, "ليل", "NIGHT");
  }

  // slab, roof, east wall
  el(g, "rect", { x:GLASS - 40, y:FLOOR, width:EASTO - GLASS + 80, height:18, fill:"url(#ins-hatch)", stroke:C.ink, "stroke-width":1 });
  el(g, "rect", { x:GLASS - 40, y:ROOFT, width:EASTO - GLASS + 80, height:20, fill:"url(#ins-hatch)", stroke:C.ink, "stroke-width":1.2 });
  el(g, "rect", { x:XR, y:ROOFT, width:EASTO - XR, height:FLOOR - ROOFT, fill:"url(#ins-hatch)", stroke:C.ink, "stroke-width":1.2 });

  // storefront glass, full height, with the entrance door picked out at its foot
  el(g, "rect", { x:GLASS, y:CEIL, width:XL - GLASS, height:FLOOR - CEIL, fill:C.glass, stroke:C.ink, "stroke-width":1.2 });
  [1,2,3].forEach(m => el(g, "line", { x1:GLASS, y1:Y(m), x2:XL, y2:Y(m), stroke:C.ink, "stroke-width":.5, "stroke-opacity":.45 }));
  el(g, "rect", { x:GLASS, y:Y(2.1), width:XL - GLASS, height:FLOOR - Y(2.1), fill:"#E8A0D9", stroke:C.ink, "stroke-width":1.4 });
  el(g, "path", { d:`M ${GLASS},${FLOOR} A 46,46 0 0,0 ${GLASS-44},${FLOOR-44}`, fill:"none", stroke:C.ink, "stroke-width":.8, "stroke-dasharray":"3 3" });
  anchor(g, GLASS - 50, Y(0.5), "الباب", "DOOR", "middle");

  // canopy
  el(g, "rect", { x:GLASS - 54, y:Y(3.0) - 9, width:58, height:9, fill:C.fill, stroke:C.ink, "stroke-width":1 });
  anchor(g, GLASS - 25, Y(3.0) - 22, "مظلة", "CANOPY");

  // vestibule
  el(g, "rect", { x:XL, y:Y(2.1), width:66, height:FLOOR - Y(2.1), fill:"#FBF0CD", stroke:C.warm, "stroke-width":1, "stroke-dasharray":"4 3" });
  el(g, "line", { x1:XL + 66, y1:Y(2.1), x2:XL + 66, y2:FLOOR, stroke:C.ink, "stroke-width":1.6 });
  anchor(g, XL + 33, Y(2.1) - 22, "غرفة مدخل", "VESTIBULE");

  // rooftop unit and the drop into the ceiling
  el(g, "rect", { x:586, y:72, width:140, height:64, fill:"#261F32", stroke:C.ink, "stroke-width":1.2 });
  el(g, "rect", { x:624, y:136, width:44, height:CEIL - 136, fill:"#261F32", stroke:C.ink, "stroke-width":1 });
  anchor(g, 580, 50, "وحدة التكييف", "AIR CONDITIONING UNIT", "end");

  // supply duct and diffusers
  el(g, "rect", { x:196, y:Y(3.5), width:560, height:Y(3.25) - Y(3.5), fill:C.fill, stroke:C.ink, "stroke-width":1 });
  [250,400,550,700].forEach(x => el(g, "polygon",
    { points:`${x-17},${Y(3.25)} ${x+17},${Y(3.25)} ${x+11},${Y(3.05)} ${x-11},${Y(3.05)}`,
      fill:C.fill, stroke:C.ink, "stroke-width":1 }));
  anchor(g, 250, Y(2.74), "فتحة هواء", "DIFFUSER");

  // return grille
  el(g, "rect", { x:790, y:Y(3.45), width:58, height:24, fill:"none", stroke:C.ink, "stroke-width":1 });
  for (let k = 0; k < 5; k++) el(g, "line", { x1:794 + k*12, y1:Y(3.45), x2:794 + k*12, y2:Y(3.45)+24, stroke:C.rule, "stroke-width":1.3 });
  anchor(g, 819, Y(3.45) - 8, "هواء راجع", "RETURN");

  // gondolas
  [300,470,640].forEach(x => {
    el(g, "rect", { x, y:Y(1.6), width:44, height:FLOOR - Y(1.6), fill:C.fill, stroke:C.ink, "stroke-width":1 });
    for (let k = 1; k <= 3; k++) el(g, "line", { x1:x, y1:Y(1.6)+k*25, x2:x+44, y2:Y(1.6)+k*25, stroke:C.rule, "stroke-width":.8 });
  });

  // open refrigerated case against the east wall
  el(g, "rect", { x:828, y:Y(1.9), width:44, height:FLOOR - Y(1.9), fill:C.glass, stroke:C.ink, "stroke-width":1.2 });
  el(g, "rect", { x:828, y:Y(1.55), width:28, height:FLOOR - Y(1.55) - 8, fill:"#D673C2", stroke:C.ink, "stroke-width":.8 });
  anchor(g, 798, Y(1.9) - 24, "ثلاجات مفتوحة", "OPEN CASES");

  // ground line outside
  el(g, "line", { x1:0, y1:FLOOR + 18, x2:VW, y2:FLOOR + 18, stroke:C.rule, "stroke-width":1 });

  // outdoor temperature, as a fact of the hour
  tx(g, 24, VH - 20, "إلى الخارج " + fmt(R.bld[i].to, 1) + " درجة",
    { "font-size":14, fill:C.ink, "font-family":"var(--sans)", "font-weight":"500" });
  tx(g, 24, VH - 7, "OUTSIDE " + fmt(R.bld[i].to, 1) + " °C",
    { "font-size":8.5, fill:C.dim, "letter-spacing":"0.1em" });
  tx(g, VW - 24, VH - 20, "في الداخل ٢٤ درجة",
    { "text-anchor":"end", "font-size":14, fill:C.ink, "font-family":"var(--sans)", "font-weight":"500" });
  tx(g, VW - 24, VH - 7, "INSIDE 24 °C",
    { "text-anchor":"end", "font-size":8.5, fill:C.dim, "letter-spacing":"0.1em" });
}

/* ── a little person ─────────────────────────────────────────────────────── */
/* currentColor, so the thermal lens can make the bodies glow without rebuilding them */
function person(g, x, flip) {
  const q = el(g, "g", { transform:`translate(${x},${FLOOR}) scale(${flip?-1:1},1)` });
  el(q, "circle", { cx:0, cy:-92, r:10, fill:"currentColor" });
  el(q, "path", { d:"M 0,-82 L 0,-42", stroke:"currentColor", "stroke-width":8.5, "stroke-linecap":"round" });
  el(q, "path", { d:"M 0,-75 L -12,-56 M 0,-75 L 13,-60", stroke:"currentColor", "stroke-width":5.5, "stroke-linecap":"round", fill:"none" });
  el(q, "path", { d:"M 0,-42 L -9,0 M 0,-42 L 10,0", stroke:"currentColor", "stroke-width":6.5, "stroke-linecap":"round", fill:"none" });
  return q;
}
/* Shoppers stand in the free floor, never inside a shelf run or the vestibule.
   Positions are spread evenly across whatever space is left. */
const BLOCK = [[300,344],[470,514],[640,684]];
function standing(n) {
  if (n <= 0) return [];
  const free = [];
  for (let x = 232; x <= 796; x += 4)
    if (!BLOCK.some(b => x > b[0] - 18 && x < b[1] + 18)) free.push(x);
  const out = [];
  for (let k = 0; k < n; k++)
    out.push(free[Math.min(free.length - 1, Math.round((k + 0.5) * free.length / n))]);
  return out;
}

/* ── build ───────────────────────────────────────────────────────────────── */
function make(svg) {
  clear(svg);
  svg.setAttribute("viewBox", `0 0 ${VW} ${VH}`);
  const defs = el(svg, "defs"); hatch(defs);
  const V = {
    svg,
    gScene : el(svg, "g"),
    gRay   : el(svg, "g"),
    gPeople: el(svg, "g"),
    gFlow  : el(svg, "g"),
    gCap   : el(svg, "g"),
    state  : { R:null, i:19, streams:{}, people:[] }
  };
  STREAMS.forEach(s => {
    V.state.streams[s.id] = { g: el(V.gFlow, "g", { "data-s":s.id }), trk: s.trk().map(track), dots: [] };
  });
  return V;
}

/* magnitude is carried by particle COUNT, so a denser stream really is more watts */
const countFor = (w, big) => Math.max(0, Math.min(24, Math.round(w / big * 24)));

function update(V, R, hour, focus, thermal) {
  const st = V.state, i = hour - 1;
  st.R = R; st.i = i;

  clear(V.gScene);
  if (thermal) thermalScene(V.gScene, R, i, hour); else scene(V.gScene, R, i, hour);

  const vals = STREAMS.map(s => Math.max(0, s.w(R, i)));
  /* Incoming heat and the air conditioning's own output are scaled separately.
     The coil alone is bigger than every gain put together, so sharing one scale
     would squeeze all the gains down to one or two dots each. */
  const bigIn  = Math.max(1, ...STREAMS.map((s,k)=> s.kind === "out" ? 0 : vals[k]));
  const bigOut = Math.max(1, ...STREAMS.map((s,k)=> s.kind === "out" ? vals[k] : 0));

  STREAMS.forEach((s, k) => {
    const S = st.streams[s.id];
    const n = S.trk.length ? countFor(vals[k], s.kind === "out" ? bigOut : bigIn) : 0;
    while (S.dots.length > n) S.g.removeChild(S.dots.pop().e);
    while (S.dots.length < n) {
      const m = MARK[s.mark] || MARK.warm;
      const e = el(S.g, "path", { d:m.d, fill:"none", stroke:s.col,
        "stroke-width":m.w, "stroke-linecap":"round" });
      S.dots.push({ e, t:Math.random(), lane:S.dots.length % S.trk.length,
                    sp:0.08 + Math.random()*0.05, ph:Math.random()*360, m });
    }
    S.g.setAttribute("opacity", (focus !== "all" && focus !== s.id) ? 0.06 : 1);
  });

  /* one figure per three people in the store, placed in the aisles */
  const np = Math.round(R.bld[i].people);
  const want = np === 0 ? 0 : Math.max(1, Math.min(8, Math.round(np / 4)));
  clear(V.gPeople); st.people = [];
  standing(want).forEach((x, k) => {
    const g = person(V.gPeople, x, k % 2 === 1);
    const halo = el(g, "circle", { cx:0, cy:-58, r:21, fill:"none", stroke:C.warm, "stroke-width":2, opacity:.5 });
    st.people.push({ halo, ph:Math.random() });
  });
  V.gPeople.setAttribute("opacity", (focus !== "all" && focus !== "people") ? 0.1 : 1);
  V.gPeople.setAttribute("color", thermal ? "#F98111" : C.ink);

  /* Sunlight is drawn as rays, not dots: travelling in a straight line from the
     sun, through the glass, to the floor is what sunlight visibly does, and gold
     dots were impossible to tell apart from the lighting stream. */
  clear(V.gRay); st.rays = [];
  const sp = sunAt(hour), solar = Math.max(0, STREAMS.find(x=>x.id==="sun").w(R, i));
  if (sp && solar > 1) {
    const f = Math.min(1, solar / Math.max(1, bigIn));
    [Y(3.85), Y(3.6), Y(3.35)].forEach((ey, k) => {   /* above the canopy, which shades the glass below it */
      const dx = GLASS - sp[0], dy = ey - sp[1];
      const t  = dy > 4 ? (FLOOR - ey) / dy : 6;        // carry on at the same slope
      const fx = GLASS + dx * t, fy = FLOOR;
      const e = el(V.gRay, "polyline", {
        points:`${sp[0]},${sp[1]} ${GLASS},${ey} ${Math.min(fx, XR-10)},${fy}`,
        fill:"none", stroke:"#FA8E28", "stroke-width":2 + f * 5, "stroke-linecap":"round",
        "stroke-dasharray":"13 11", opacity:0.32 + f * 0.58 });
      st.rays.push({ e, ph:k * 8 });
    });
  }
  V.gRay.setAttribute("opacity", (focus !== "all" && focus !== "sun") ? 0.08 : 1);

  /* one caption, in the clear top-left corner, only when a stream is isolated */
  /* The caption sits top-RIGHT: the sun and moon own the top-left corner. */
  clear(V.gCap);
  if (focus !== "all") {
    const s = STREAMS.find(x => x.id === focus);
    if (s) {
      const w = Math.round(Math.abs(s.w(R, i))), X = VW - 24;
      const halo = { "paint-order":"stroke", stroke:thermal ? "#18131F" : C.paper, "stroke-width":5, "text-anchor":"end" };
      tx(V.gCap, X, 36, s.ar, Object.assign({ "font-size":19, fill:thermal ? "#FBF0CB" : C.ink,
        "font-family":"var(--sans)", "font-weight":"700" }, halo));
      tx(V.gCap, X, 51, s.en, Object.assign({ "font-size":9.5, fill:C.dim, "letter-spacing":"0.12em" }, halo));
      tx(V.gCap, X, 82, fmt(w) + " W", Object.assign({ "font-size":30, fill:s.col,
        "font-family":"var(--disp)" }, halo));
    }
  }
  return { vals, bigIn, bigOut, people:np };
}

/* ── thermal lens: surfaces coloured by their own heat flux ──────────────── */
function thermalScene(g, R, i, hour) {
  const e = R.env[i], SC = 55;                    // W/m² at full colour
  const mixer = b => f => {
    const t = Math.max(0, Math.min(1, f / SC)), a = [228,225,219];
    return `rgb(${a.map((v,k)=>Math.round(v+(b[k]-v)*t)).join(",")})`;
  };
  const hot = mixer([201,116,27]), cool = mixer([10,126,155]);
  /* each surface is labelled with its OWN flux, which is the point of the lens:
     the roof looks cool per square metre yet matters because it is 350 of them */
  const marks = [];
  const flux = (x, y, w, a, ar, en) => { marks.push([x, y, w / a, ar, en]); return w / a; };

  el(g, "rect", { x:0, y:0, width:VW, height:VH, fill:"#18131F" });
  el(g, "rect", { x:GLASS, y:CEIL, width:EASTO-GLASS, height:FLOOR-CEIL, fill:"#E5E1DA" });
  el(g, "rect", { x:GLASS-40, y:ROOFT, width:EASTO-GLASS+80, height:20,
    fill:hot(flux(430, ROOFT-12, e.roof, 350, "السقف", "ROOF")), stroke:"#4D2274", "stroke-width":1 });
  el(g, "rect", { x:XR, y:ROOFT, width:EASTO-XR, height:FLOOR-ROOFT,
    fill:hot(flux(EASTO+34, Y(2.4), e.wallE, 56, "جدار", "WALL")), stroke:"#4D2274", "stroke-width":1 });
  el(g, "rect", { x:GLASS, y:CEIL, width:XL-GLASS, height:Y(2.1)-CEIL,
    fill:hot(flux(GLASS-48, Y(2.9), e.glassSF+e.solarSF, 60, "زجاج", "GLASS")), stroke:"#4D2274", "stroke-width":1 });
  const inf = R.zones[0].hrs[i].inf_s + R.zones[0].hrs[i].inf_l;
  el(g, "rect", { x:GLASS, y:Y(2.1), width:XL-GLASS, height:FLOOR-Y(2.1),
    fill:hot(flux(GLASS-48, Y(0.9), inf, 9, "الباب", "DOOR")), stroke:"#4D2274", "stroke-width":1 });
  const cr = -(R.zones[1].hrs[i].credit_s + R.zones[1].hrs[i].credit_l);
  el(g, "rect", { x:828, y:Y(1.9), width:44, height:FLOOR-Y(1.9),
    fill:cool(flux(790, Y(2.15), cr, 13, "ثلاجات", "CASES")), stroke:"#4D2274", "stroke-width":1 });
  el(g, "rect", { x:GLASS-40, y:FLOOR, width:EASTO-GLASS+80, height:18, fill:"#292236", stroke:"#4D2274", "stroke-width":1 });
  [300,470,640].forEach(x => el(g, "rect", { x, y:Y(1.6), width:44, height:FLOOR-Y(1.6), fill:"#CBC8CE", stroke:"#847D8D", "stroke-width":.8 }));
  el(g, "rect", { x:586, y:72, width:140, height:64, fill:cool(SC), stroke:"#4D2274", "stroke-width":1.2 });

  marks.forEach(([x, y, f, ar, en]) => {
    tx(g, x, y, ar, { "text-anchor":"middle", "font-size":11, fill:"#120F18",
      "font-family":"var(--sans)", "paint-order":"stroke", stroke:"#E5E1DA", "stroke-width":3.5 });
    tx(g, x, y + 14, fmt(f, 1) + " W/m²", { "text-anchor":"middle", "font-size":12, fill:"#120F18",
      "font-family":"var(--sans)", "font-weight":"700", "paint-order":"stroke", stroke:"#E5E1DA", "stroke-width":3.5 });
    void en;
  });

  // colour scale
  const sx = 24, sy = VH - 58, sw = 190;
  for (let k = 0; k < 38; k++)
    el(g, "rect", { x:sx + k * (sw/38), y:sy, width:sw/38 + .6, height:11, fill:hot(k/37*SC) });
  el(g, "rect", { x:sx, y:sy, width:sw, height:11, fill:"none", stroke:"#847D8D", "stroke-width":.8 });
  tx(g, sx, sy - 5, "واط لكل متر مربع · WATTS PER SQUARE METRE",
    { "font-size":8.5, fill:"#9E99A6", "letter-spacing":"0.1em" });
  tx(g, sx, sy + 23, "0", { "font-size":9, fill:"#9E99A6" });
  tx(g, sx + sw, sy + 23, String(SC) + "+", { "text-anchor":"end", "font-size":9, fill:"#9E99A6" });

  tx(g, VW-24, VH-26, "عدسة حرارية · الساعة " + String(hour).padStart(2,"0") + ":00 · في الخارج " + fmt(R.bld[i].to,1) + " درجة",
    { "text-anchor":"end", "font-size":13, fill:"#FBF0CB", "font-family":"var(--sans)" });
  tx(g, VW-24, VH-12, "THERMAL LENS", { "text-anchor":"end", "font-size":8.5, fill:"#9E99A6", "letter-spacing":"0.14em" });
}

/* ── animation tick ──────────────────────────────────────────────────────── */
function tick(V, dt) {
  const st = V.state; if (!st.R) return;
  STREAMS.forEach(s => {
    const S = st.streams[s.id];
    S.dots.forEach(d => {
      d.t += d.sp * dt;
      const p = S.trk[d.lane].at(d.t);
      d.ph += dt * (s.mark === "cold" ? 26 : 70);
      const rot = s.mark === "cold" ? d.ph : Math.sin(d.ph/57.3)*11;
      d.e.setAttribute("transform",
        `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${d.m.r}) rotate(${rot.toFixed(1)})`);
    });
  });
  (st.rays || []).forEach(r => {
    r.ph -= dt * 34;
    r.e.setAttribute("stroke-dashoffset", r.ph);
  });
  st.people.forEach(p => {
    p.ph += dt * 0.55;
    const a = 0.3 + 0.26 * (0.5 + 0.5 * Math.sin(p.ph * 2 * Math.PI));
    p.halo.setAttribute("opacity", a);
    p.halo.setAttribute("r", 19 + 3.5 * Math.sin(p.ph * 2 * Math.PI));
  });
}

/* ============================================================================
   FOUR CASES — the same shop drawn four times.
   Arrow widths and the size of the air-conditioning unit are proportional to
   the watts each case actually produces, so the comparison is something you
   see before you read it. Static, not animated: four moving pictures at once
   would be noise, and here the question is "which is bigger", not "what moves".
   ========================================================================== */
const MW = 470, MH = 318;
const mF = 252, mC = 112, mRT = 96, mXL = 54, mXR = 416, mG = 40;

function arrowAt(g, x1, y1, x2, y2, w, col) {
  const dx = x2-x1, dy = y2-y1, L = Math.hypot(dx,dy) || 1;
  const ux = dx/L, uy = dy/L, px = -uy, py = ux;
  const hl = Math.min(13, L*0.4), hw = Math.max(w*2.1, 7);
  const bx = x2-ux*hl, by = y2-uy*hl;
  const P = [[x1+px*w/2,y1+py*w/2],[bx+px*w/2,by+py*w/2],[bx+px*hw/2,by+py*hw/2],
             [x2,y2],[bx-px*hw/2,by-py*hw/2],[bx-px*w/2,by-py*w/2],[x1-px*w/2,y1-py*w/2]];
  el(g, "polygon", { points:P.map(p=>p.join(",")).join(" "), fill:col, stroke:C.ink, "stroke-width":.45 });
}

/* refW scales the arrows and maxKW the unit, both shared across the four panels
   so they can be compared with each other and not just read one by one.
   minKW is the lowest of the four, which the others are measured against. */
function mini(svg, R, ar, en, refW, maxKW, minKW) {
  clear(svg);
  svg.setAttribute("viewBox", `0 0 ${MW} ${MH}`);
  const g = el(svg, "g");
  const i = R.peak.h - 1, e = R.env[i], kW = R.peak.coil/1000;
  el(g, "rect", { x:0, y:0, width:MW, height:MH, fill:C.sky });
  el(g, "rect", { x:mG, y:mC, width:mXR-mG+16, height:mF-mC, fill:C.paper });
  el(g, "rect", { x:mG-10, y:mF, width:mXR-mG+36, height:12, fill:C.slab, stroke:C.ink, "stroke-width":.8 });
  el(g, "rect", { x:mG-10, y:mRT, width:mXR-mG+36, height:16, fill:C.slab, stroke:C.ink, "stroke-width":.9 });
  el(g, "rect", { x:mXR, y:mRT, width:16, height:mF-mRT, fill:C.slab, stroke:C.ink, "stroke-width":.9 });
  el(g, "rect", { x:mG, y:mC, width:mXL-mG, height:mF-mC, fill:C.glass, stroke:C.ink, "stroke-width":.9 });

  const wOf = w => Math.max(1.4, Math.min(26, w / refW * 26));
  // heat in
  arrowAt(g, 150, mRT-16, 150, mC+30, wOf(e.roof), "#EA7406");
  arrowAt(g, 300, mRT-16, 300, mC+30, wOf(e.roof), "#EA7406");
  arrowAt(g, mXR+30, 150, mXR-34, 150, wOf(e.wallN+e.wallE+e.wallS+e.wallW), "#FA9434");
  arrowAt(g, mG-16, 150, mXL+36, 150, wOf(e.glassSF+e.glassOF+e.solarSF+e.solarOF+e.door), "#F98213");
  arrowAt(g, mG-16, 228, mXL+60, 228, wOf(R.zones[0].hrs[i].inf_s + R.zones[0].hrs[i].inf_l), "#EA7406");
  // cold out of the cases, if this case counts it
  const cr = -(R.zones[1].hrs[i].credit_s + R.zones[1].hrs[i].credit_l);
  if (cr > 1) arrowAt(g, 392, 214, 318, 240, wOf(cr), "#5A4473");

  // shoppers
  const np = Math.round(R.bld[i].people);
  const n = np === 0 ? 0 : Math.max(1, Math.min(7, Math.round(np/5)));
  for (let k = 0; k < n; k++) {
    const x = 150 + k * 38;
    el(g, "circle", { cx:x, cy:mF-34, r:5, fill:C.ink });
    el(g, "path", { d:`M ${x},${mF-29} L ${x},${mF-14} M ${x},${mF-14} L ${x-5},${mF} M ${x},${mF-14} L ${x+5},${mF}`,
      stroke:C.ink, "stroke-width":3.4, "stroke-linecap":"round", fill:"none" });
  }

  /* the unit's area is proportional to the load — the picture IS the number */
  const best = Math.abs(kW - minKW) < 1e-6;
  const sc = Math.sqrt(kW / maxKW);
  const uw = 40 + 120*sc, uh = 22 + 48*sc;
  el(g, "rect", { x:MW-40-uw, y:mRT-uh, width:uw, height:uh, fill:"#261F32", stroke:C.ink, "stroke-width":1 });
  tx(g, MW-40-uw/2, mRT-uh/2+5, fmt(kW,1)+" kW",
    { "text-anchor":"middle", "font-size":15, fill:"#FCF5DC", "font-family":"var(--disp)" });

  // title and verdict
  tx(g, 18, 26, ar, { "font-size":16, fill:C.ink, "font-family":"var(--sans)", "font-weight":"700" });
  tx(g, 18, 40, en, { "font-size":8, fill:C.dim, "letter-spacing":"0.11em" });
  tx(g, 18, MH-28, fmt(kW,2), { "font-size":32, fill:best?C.cold:C.ink, "font-family":"var(--disp)" });
  tx(g, 18, MH-12, "kW · ذروة الساعة " + String(R.peak.h).padStart(2,"0") + ":00",
    { "font-size":10, fill:C.dim, "font-family":"var(--sans)" });
  if (best) tx(g, MW-18, MH-12, "الأقل · LOWEST",
    { "text-anchor":"end", "font-size":10, fill:C.cold, "letter-spacing":"0.1em" });
  else tx(g, MW-18, MH-12, "+" + fmt((kW/minKW-1)*100, 0) + "٪ أكثر · MORE",
    { "text-anchor":"end", "font-size":11, fill:C.warm, "font-family":"var(--sans)" });
}

root.INSIDE = { make, update, tick, STREAMS, mini };

})(window);
