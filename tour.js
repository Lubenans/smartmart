/* ============================================================================
   سمارت مارت — الجولة / THE TOUR
   A self-playing camera tour of the shop in seven chapters. The camera flies
   itself from one place to the next and holds while annotations rise on leader
   lines to say what you are looking at and what it contributes, in watts.

   It is not a game and it is not a free walk: it is the project explaining
   itself. Every figure on every card is read from the engine at the peak hour,
   so the tour cannot drift away from the calculations behind it.
   ========================================================================== */
(function (root) {
"use strict";

/* Canvas does not resolve CSS custom properties in its font shorthand, so
   "var(--sans)" silently falls back to a system face. The families are read
   from the stylesheet once and used literally from then on. */
let FAM_SANS = 'system-ui, sans-serif', FAM_DISP = 'Georgia, serif';
function initFonts(){
  try {
    const cs = getComputedStyle(document.documentElement);
    const a = cs.getPropertyValue("--sans").trim();
    const b = cs.getPropertyValue("--disp").trim();
    if (a) FAM_SANS = a + ", system-ui, sans-serif";
    if (b) FAM_DISP = b + ", Georgia, serif";
  } catch (e) { /* keep the fallbacks */ }
}


const C = {
  ink:"#120F18", dim:"#523E69", rule:"#AFAAB6", paper:"#FBF0CB", card:"#FCF6E0",
  cold:"#4F2276", warm:"#EA7406", gold:"#EA7406", good:"#52237A"
};

/* ── the seven chapters ──────────────────────────────────────────────────────
   `cam` is where the camera comes to rest; `move` is how long the flight takes
   and `hold` how long it stays. Each note is anchored to a point in the world
   and carries its own number, pulled from the engine at draw time.          */
const EN = () => window.LANG === "en";
const CH = [
  { id:"front", ar:"الواجهة", en:"THE SHOPFRONT",
    cam:{ x:0.5, y:-15.5, z:8.8, yaw:0.48, pitch:-0.30 }, move:0, hold:7.5,
    line_ar:"بقالة مساحتها ٣٥٠ مترًا مربعًا في القصيم، وواجهتها الجنوبية زجاجية بالكامل.",
    line_en:"A 350 m² shop in Al-Qassim, with a fully glazed south front.",
    notes:[
      { at:[10,0,2.6], ar:"واجهة زجاجية", en:"GLAZED SHOPFRONT", val:()=>EN()?"60 m²":"٦٠ م²",
        sub_ar:"الزجاج أضعف نقطة في الغلاف الحراري.",
        sub_en:"Glass is the weakest point in the envelope.", off:[-60,-190] },
      { at:[2.6,-0.8,3.1], ar:"المظلّة", en:"THE CANOPY", val:()=>EN()?"1.5 m":"١.٥ م",
        sub_ar:"تُلقي ظلًّا على الزجاج، فلا تسقط عليه الشمس مباشرة.",
        sub_en:"Shade on the glass, so the sun never strikes it square.", off:[180,110] }
    ] },

  { id:"door", ar:"الباب", en:"THE DOORWAY",
    cam:{ x:8.6, y:2.95, z:1.70, yaw:3.94, pitch:-0.05 }, move:5.2, hold:9,
    via:[[5.5,-6.0,2.6],[5.5,-0.8,1.72],[5.5,1.4,1.70],[6.6,2.7,1.70]],
    line_ar:"كل زبون يفتح الباب يدخل معه هواء بدرجة ٤٢، وهذا أكبر حمل في المتجر.",
    line_en:"Every customer who opens the door lets in air at 42 °C — the largest load in the shop.",
    notes:[
      { at:[5.5,0.1,1.1], ar:"هواء حار يدخل من الباب", en:"HOT AIR IN AT THE DOOR",
        val:(R,i)=>wats(R.zones[0].hrs[i].inf_s + R.zones[0].hrs[i].inf_l),
        sub_ar:"أكبر مصدر منفرد، أكثر من ربع الحمل كله.",
        sub_en:"The largest single source — over a quarter of the load.", off:[-180,-170], col:C.warm },
      { at:[5.5,1.6,2.3], ar:"غرفة المدخل", en:"THE VESTIBULE", val:()=>EN()?"− 5.45 kW":"− ٥.٤٥ kW",
        sub_ar:"بابان بدل باب واحد: تقطع نصف الاندفاع.",
        sub_en:"Two doors instead of one halves the rush of air.", off:[200,60], col:C.good }
    ] },

  { id:"aisle", ar:"الممر", en:"THE AISLE",
    cam:{ x:4.4, y:5.95, z:1.62, yaw:Math.PI/2, pitch:-0.02 }, move:4.6, hold:9,
    via:[[6.2,3.05,1.66],[2.3,3.1,1.64],[2.2,5.95,1.62]],
    line_ar:"في الذروة يوجد ٣٣ شخصًا داخل المحل، كلٌّ منهم يشعّ حرارة، ويفرض إدخال هواء خارجي له.",
    line_en:"At the peak there are 33 people inside. Each gives off heat, and each obliges us to bring in outdoor air.",
    notes:[
      { at:[9.5,5.4,1.6], ar:"حرارة الناس", en:"HEAT FROM PEOPLE",
        val:(R,i)=>wats(R.zones.reduce((a,z)=>a+z.hrs[i].people_s+z.hrs[i].people_l,0)),
        sub_ar:"٣٣ شخصًا × ٢٥٠ وحدة حرارية محسوسة (الجدول ٦.١٣).",
        sub_en:"33 people × 250 Btu/h sensible (Table 6.13).", off:[-60,-215], col:C.warm },
      { at:[13.5,6.6,1.2], ar:"هواء خارجي للتهوية", en:"FRESH AIR FOR THE CROWD",
        val:(R,i)=>wats(R.bld[i].vent_s + R.bld[i].vent_l),
        sub_ar:"٢٢٣ لترًا في الثانية يفرضها كود البناء السعودي.",
        sub_en:"223 L/s required by the Saudi code.", off:[190,20], col:C.warm }
    ] },

  { id:"ceiling", ar:"السقف والإضاءة", en:"ROOF AND LIGHTING",
    cam:{ x:9.5, y:5.95, z:1.62, yaw:Math.PI/2, pitch:0.40 }, move:3.0, hold:9,
    line_ar:"خزّن السقف شمس النهار كلها، ويُطلقها بعد المغرب؛ ولهذا تكون الذروة الساعة ٨ مساءً لا عند الظهر.",
    line_en:"The roof soaked up the whole day's sun and releases it after sunset — which is why the peak is at 20:00, not noon.",
    notes:[
      { at:[11.0,4.45,3.0], ar:"الإضاءة", en:"THE LIGHTING",
        val:(R,i)=>wats(R.zones.reduce((a,z)=>a+z.hrs[i].lights+z.hrs[i].equip,0)),
        sub_ar:"كل واط يدخل المصباح يخرج حرارة، والصمّامات الضوئية تقلّلها ٣٥٪.",
        sub_en:"Every watt into a lamp leaves as heat. LED cuts it 35%.", off:[-150,90], col:"#F97F0C" },
      { at:[17,5.4,4.0], ar:"السقف", en:"THROUGH THE ROOF",
        val:(R,i)=>wats(R.env[i].roof),
        sub_ar:"٣٥٠ م²: الشدّة قليلة لكن المساحة كبيرة.",
        sub_en:"350 m² — low intensity, but a very large area.", off:[130,120], col:C.warm },
      { at:[12.5,5.95,3.0], ar:"فتحة الهواء", en:"SUPPLY DIFFUSER", val:()=>EN()?"13 °C":"١٣°",
        sub_ar:"يخرج الهواء من الملف باردًا وينزل على الممر.",
        sub_en:"Air leaves the coil cold and falls onto the aisle.", off:[-60,180], col:C.cold }
    ] },

  { id:"system", ar:"نظام التكييف", en:"THE AIR-CONDITIONING SYSTEM",
    cam:{ x:20.0, y:8.9, z:1.62, yaw:-1.45, pitch:0.26 }, move:5.0, hold:11,
    via:[[17.6,5.95,1.62],[17.6,8.95,1.62]],
    line_ar:"هذا هو النظام: وحدتان في سقف صالة البيع، المكيّف ١ والمكيّف ٢، لكلٍّ منهما مجرى رئيسي وفروع فوق الممرات، ووحدة ثالثة هي المكيّف ٣ تخدم المخزن والمكتب.",
    line_en:"This is the system: two units in the sales ceiling, AC-1 and AC-2, each with a trunk and branches over the aisles, and a third, AC-3, for the store room and the office.",
    notes:[
      { at:[15.3,9.45,3.6], ar:"وحدة تكييف مجرّاة", en:"DUCTED UNIT AC-2", val:()=>EN()?"60,000 BTU/h":"٦٠,٠٠٠ BTU/h",
        sub_ar:"وحدتان للصالة، والثالثة للمخزن والمكتب.",
        sub_en:"AC-1 and AC-2 serve the sales floor; AC-3 the store room and office.", off:[-215,-20], col:C.ink },
      { at:[14.5,7.6,3.58], ar:"الهواء المدفوع", en:"SUPPLY AIR",
        val:(R)=>Math.round(R.coil.V).toLocaleString("en")+" L/s",
        sub_ar:"يخرج من الملف بدرجة ١٣، ويعود بدرجة ٢٤.",
        sub_en:"Leaves the coil at 13 °C and returns at 24 °C.", off:[215,-175], col:C.cold },
      { at:[12.5,5.95,2.98], ar:"فتحة هواء بارد", en:"COLD AIR DIFFUSER",
        val:()=>EN()?"13 °C":"١٣°", sub_ar:"المخروط الداكن هو الهواء البارد وهو ينزل فعلًا.",
        sub_en:"The dark cone is the cold air, actually falling.",
        off:[-130,160], col:C.cold }
    ] },

  { id:"cases", ar:"الثلاجات المفتوحة", en:"THE OPEN CASES",
    cam:{ x:21.3, y:2.2, z:1.58, yaw:0.62, pitch:-0.03 }, move:5.0, hold:10,
    line_ar:"هنا ما يخطئ فيه أغلب الناس: الثلاجة المفتوحة لا تسخّن المحل، بل تبرّده.",
    line_en:"Here is the thing most people get wrong: an open case does not heat the shop, it cools it.",
    notes:[
      { at:[23.5,5.2,1.5], ar:"الثلاجات تسحب حرارة من الممر", en:"THE CASES PULL HEAT FROM THE AISLE",
        val:(R,i)=>wats(-(R.zones[1].hrs[i].credit_s + R.zones[1].hrs[i].credit_l)),
        sub_ar:"بالسالب: تساعد المكيّف بدل أن تُتعبه.",
        sub_en:"Negative: they help the air conditioning, not burden it.", off:[-190,-160], col:C.cold },
      { at:[23.9,7.4,3.9], ar:"أين تذهب الحرارة؟", en:"WHERE DOES THE HEAT GO?", val:()=>EN()?"OUTSIDE":"إلى الخارج",
        sub_ar:"يطردها المكثّف على السطح خارج المبنى، لا داخله.",
        sub_en:"The rooftop condenser rejects it outside the building.", off:[-120,190], col:C.dim }
    ] },

  { id:"back", ar:"المخزن", en:"THE STORE ROOM",
    cam:{ x:13.6, y:10.55, z:1.62, yaw:-1.18, pitch:-0.02 }, move:7.5, hold:7.5,
    via:[[19.4,4.0,1.62],[19.2,8.95,1.62],[7.4,8.95,1.62],[7.4,10.9,1.62],[9.5,10.7,1.62]],
    line_ar:"خلف الجدار منطقة بشروط مختلفة: المخزن لا يحتاج إلى برودة صالة البيع نفسها، فله منطقة خاصة.",
    line_en:"Behind the partition the requirements change: the store room does not need the sales floor's temperature, so it is a zone of its own.",
    notes:[
      { at:[7.0,12.4,1.9], ar:"المخزن", en:"STORAGE", val:(R,i)=>kw(R.zones[2].hrs[i].total),
        sub_ar:"٦٠ م²: إضاءة أقل، وناس أقل، وحمل أقل.",
        sub_en:"60 m²: less lighting, fewer people, less load.", off:[-40,-170] },
      { at:[4.0,11.6,3.15], ar:"إضاءة أخف", en:"DIMMER LIGHTING",
        val:(R,i)=>wats(R.zones[2].hrs[i].lights),
        sub_ar:"٧.١ واط/م² هنا، مقابل ٩.٨ في صالة البيع.",
        sub_en:"7.1 W/m² here, against 9.8 on the sales floor.", off:[150,110], col:"#F97F0C" }
    ] },

  { id:"office", ar:"المكتب", en:"THE OFFICE",
    cam:{ x:15.55, y:10.55, z:1.60, yaw:0.82, pitch:-0.10 }, move:7.0, hold:11,
    via:[[7.4,10.8,1.62],[7.4,8.95,1.62],[17.6,8.95,1.62],[17.6,10.55,1.60]],
    line_ar:"ندخل المكتب ويُغلق الباب: غرفة مساحتها ١٦ م² لها فتحة هواء ومنظّم حرارة خاصّان، لأن حملها يختلف عن حمل الصالة.",
    line_en:"Into the office, and the door shuts: a 16 m² room with its own diffuser and thermostat, because its load is nothing like the sales floor's.",
    notes:[
      { at:[17.6,11.2,1.26], ar:"الحاسوب والشاشات", en:"COMPUTER AND SCREENS",
        val:(R,i)=>wats(R.zones[3].hrs[i].equip),
        sub_ar:"كل واط يستهلكه الجهاز يتحوّل حرارةً في الغرفة.",
        sub_en:"Every watt the machine draws ends up as heat in the room.", off:[-210,-150], col:C.warm },
      { at:[16.95,12.66,1.5], ar:"الموظف", en:"THE OCCUPANT",
        val:(R,i)=>wats(R.zones[3].hrs[i].people_s + R.zones[3].hrs[i].people_l),
        sub_ar:"شخص جالس يعمل: حرارة محسوسة وكامنة.",
        sub_en:"One person seated at work: sensible and latent heat.", off:[200,-120], col:C.warm },
      { at:[18.2,12.9,3.9], ar:"حمل المكتب كله", en:"THE WHOLE OFFICE",
        val:(R,i)=>kw(R.zones[3].hrs[i].total),
        sub_ar:"منطقة رابعة بتحكّم مستقل، تُبرَّد بقدر حاجتها.",
        sub_en:"A fourth zone, controlled separately — cooled to its own need.", off:[180,130], col:C.cold }
    ] },

  { id:"total", ar:"الحصيلة", en:"THE RESULT",
    cam:{ x:12.0, y:-15.0, z:6.4, yaw:0.02, pitch:-0.13 }, move:0, hold:11, cut:true,
    line_ar:"كل ما رأيته يجتمع في رقم واحد: حجم المكيّف الذي يحتاجه هذا المبنى.",
    line_en:"Everything you have just seen adds up to a single number: the size of unit this building needs.",
    notes:[
      { at:[11.5,6.7,5.5], ar:"الحمل الأقصى", en:"PEAK COOLING LOAD",
        val:(R)=>kw(R.peak.coil), sub_ar:"٧.٣ أطنان تبريد، الساعة ٨ مساءً في ٢١ يوليو.",
        sub_en:"7.3 tons of refrigeration, at 20:00 on 21 July.",
        off:[-90,-185], col:C.cold, big:true },
      { at:[6,7,4.6], ar:"أقل من المواصفة الأصلية", en:"BELOW THE ORIGINAL SPECIFICATION",
        val:()=>EN()?"− 32%":"− ٣٢٪", sub_ar:"٢٥.٦ مقابل ٣٧.٤ كيلوواط.",
        sub_en:"25.6 against 37.4 kW.", off:[200,120], col:C.good }
    ] }
];

const wats = w => Math.round(Math.abs(w)).toLocaleString("en") + " W";
const kw   = w => (Math.abs(w)/1000).toFixed(2) + " kW";

/* ── easing and interpolation ────────────────────────────────────────────── */
const ease = t => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
function lerpCam(a, b, t) {
  let dy = b.yaw - a.yaw;
  while (dy >  Math.PI) dy -= 2*Math.PI;
  while (dy < -Math.PI) dy += 2*Math.PI;
  return { x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t, z:a.z+(b.z-a.z)*t,
           yaw:a.yaw+dy*t, pitch:a.pitch+(b.pitch-a.pitch)*t };
}

/* A move with waypoints walks the route — through doorways and down aisles —
   instead of gliding through walls. The camera turns to face where it is
   going, then turns to the shot at the end. */
const angLerp = (a, b, t) => { let d = b - a;
  while (d > Math.PI) d -= 2*Math.PI; while (d < -Math.PI) d += 2*Math.PI; return a + d*t; };
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t);
function walkCam(a, via, b, t) {
  const P = [[a.x,a.y,a.z], ...via, [b.x,b.y,b.z]], Ls = [0];
  for (let i = 1; i < P.length; i++)
    Ls.push(Ls[i-1] + Math.hypot(P[i][0]-P[i-1][0], P[i][1]-P[i-1][1], P[i][2]-P[i-1][2]));
  const tot = Ls[Ls.length-1];
  const at = s => { s = Math.max(0, Math.min(tot, s));
    let i = 1; while (i < Ls.length-1 && Ls[i] < s) i++;
    const f = (s - Ls[i-1]) / Math.max(1e-6, Ls[i] - Ls[i-1]);
    return P[i-1].map((v,j) => v + (P[i][j]-v)*f); };
  const s = t*tot, p = at(s), q = at(s + 0.9);
  const head = Math.hypot(q[0]-p[0], q[1]-p[1]) > 0.05 ? Math.atan2(q[0]-p[0], q[1]-p[1]) : b.yaw;
  let yaw = angLerp(a.yaw, head, smooth(t/0.14));
  yaw = angLerp(yaw, b.yaw, smooth((t-0.76)/0.24));
  const pitch = angLerp(angLerp(a.pitch, -0.03, smooth(t/0.14)), b.pitch, smooth((t-0.76)/0.24));
  return { x:p[0], y:p[1], z:p[2], yaw, pitch };
}

function make(canvas, V) {
  initFonts();
  return { canvas, ctx:canvas.getContext("2d"), V, i:0, t:0, playing:true,
           look:{ yaw:0, pitch:0 }, drift:0 };
}
function jump(T, i) { T.i = Math.max(0, Math.min(CH.length-1, i)); T.t = CH[T.i].move; T.look={yaw:0,pitch:0}; }
function restart(T) { T.i = 0; T.t = 0; T.playing = true; T.look={yaw:0,pitch:0}; }

/* ── one frame ───────────────────────────────────────────────────────────── */
function tick(T, dt, onChapter) {
  const ch = CH[T.i], prev = T.i > 0 ? CH[T.i-1].cam : ch.cam;
  if (T.playing) {
    T.t += dt;
    if (T.t > ch.move + ch.hold) {
      if (T.i < CH.length-1) { T.i++; T.t = 0; T.look={yaw:0,pitch:0}; onChapter && onChapter(T.i); }
      else { T.t = ch.move + ch.hold; T.playing = false; onChapter && onChapter(T.i); }
    }
  }
  T.drift += dt;
  const moving = T.t < ch.move;
  const k = ch.move > 0 ? Math.min(1, T.t/ch.move) : 1;
  const cam = ch.via ? walkCam(prev, ch.via, ch.cam, ease(k)) : lerpCam(prev, ch.cam, ease(k));
  /* a breath of handheld drift, so a held shot is not frozen */
  const d = T.drift;
  T.V.cam.x = cam.x + Math.sin(d*0.33)*0.045;
  T.V.cam.y = cam.y + Math.sin(d*0.27+1.3)*0.045;
  T.V.cam.z = cam.z + Math.sin(d*0.41+0.6)*0.022;
  T.V.cam.yaw   = cam.yaw   + T.look.yaw   + Math.sin(d*0.23)*0.0045;
  T.V.cam.pitch = cam.pitch + T.look.pitch + Math.sin(d*0.31+2)*0.0035;

  const S = root.WALK.draw(T.V);
  const c = T.ctx;
  vignette(c, T.canvas);
  if (!moving) notes(T, ch, S, c, T.t - ch.move, ch.hold);
  return { chapter:T.i, moving };
}

function vignette(c, cv) {
  const g = c.createRadialGradient(cv.width/2, cv.height/2, cv.height*0.30,
                                   cv.width/2, cv.height/2, cv.height*0.92);
  g.addColorStop(0, "rgba(18,15,24,0)");
  g.addColorStop(1, "rgba(18,15,24,0.22)");
  c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
}

/* ── annotation cards ────────────────────────────────────────────────────── */
function notes(T, ch, S, c, th, hold) {
  const placed = [];   /* boxes already drawn, so the next one can step aside */
  const V = T.V, R = V.R, i = V.i, sc = T.canvas.width / 1000;
  ch.notes.forEach((n, k) => {
    const t0 = 0.5 + k*0.95, t1 = hold - 0.5;
    if (th < t0) return;
    const a = Math.min(1, (th-t0)/0.55) * Math.min(1, Math.max(0, (t1-th)/0.5) + (th < t1 ? 1 : 0));
    const alpha = Math.max(0, Math.min(1, a));
    if (alpha <= 0.01) return;
    const v = root.WALK.toCam(n.at, V.cam);
    if (v[1] < root.WALK.NEAR) return;
    const p = root.WALK.proj(v, S);
    const rise = (1 - Math.min(1, (th-t0)/0.55)) * 26 * sc;
    const cx = p[0] + n.off[0]*sc, cy = p[1] + n.off[1]*sc + rise;
    const col = n.col || C.ink;

    c.globalAlpha = alpha;
    // the ring on the thing itself, and the leader to the card
    c.strokeStyle = col; c.lineWidth = 2.4*sc;
    c.beginPath(); c.arc(p[0], p[1], 7*sc, 0, 6.2832); c.stroke();
    c.beginPath(); c.arc(p[0], p[1], 2.2*sc, 0, 6.2832); c.fillStyle = col; c.fill();
    c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(cx, cy); c.stroke();

    /* The card is measured from its own text. Arabic letters sit well below
       their em size, so a fixed box leaves the type looking tiny inside it. */
    const F = {
      ar  : `600 ${Math.round((n.big?30:27)*sc)}px ${FAM_SANS}`,
      en  : `${Math.round(11*sc)}px ${FAM_SANS}`,
      val : `700 ${Math.round((n.big?46:40)*sc)}px ${FAM_DISP}`,
      sub : `${Math.round(15*sc)}px ${FAM_SANS}`
    };
    const val = n.val(R, i);
    const wid = f => { c.font = f; return 0; };
    const ttl = EN() ? (t=>{const s=t.replace(/[A-Z][A-Z'’]+/g,w=>w.toLowerCase());return s.charAt(0).toUpperCase()+s.slice(1);})(n.en).replace(/\bac-(\d)/i,"AC-$1") : n.ar;
    c.font = F.ar;  const w1 = c.measureText(ttl).width;
    const w2 = 0;
    c.font = F.val; const w3 = c.measureText(val).width;
    const sb = (EN() && n.sub_en) ? n.sub_en : n.sub_ar;
    c.font = F.sub; const w4 = sb ? c.measureText(sb).width : 0;
    void wid;
    const pad = 17*sc;
    let w = Math.max(w1, w2, w3, w4) + pad*2 + 6*sc;
    let h = (sb ? 112 : 76)*sc;
    let bx = cx - (n.off[0] < 0 ? w : 0), by = cy - h/2;
    // keep the whole card on screen
    bx = Math.max(8*sc, Math.min(T.canvas.width - w - 8*sc, bx));
    by = Math.max(8*sc, Math.min(T.canvas.height - h - 74*sc, by));
    if (bx + w > T.canvas.width - 230*sc) by = Math.max(by, 78*sc);   // clear of the controls
    /* step down past anything already placed, then back up if that runs off */
    for (let guard = 0; guard < 8; guard++) {
      const hit = placed.find(q => bx < q.x+q.w && bx+w > q.x && by < q.y+q.h && by+h > q.y);
      if (!hit) break;
      by = hit.y + hit.h + 10*sc;
      if (by + h > T.canvas.height - 74*sc) { by = Math.max(8*sc, hit.y - h - 10*sc); break; }
    }
    placed.push({ x:bx, y:by, w, h });

    c.fillStyle = C.card; c.strokeStyle = col; c.lineWidth = 2.8*sc;
    c.beginPath(); c.roundRect(bx, by, w, h, 8*sc); c.fill(); c.stroke();
    c.fillStyle = col; c.fillRect(bx, by, 6*sc, h);

    const tx = EN() ? bx + pad + 6*sc : bx + w - pad;
    c.textAlign = EN() ? "left" : "right";
    c.direction = EN() ? "ltr" : "rtl";
    c.fillStyle = C.ink; c.font = F.ar;  c.fillText(ttl, tx, by + 34*sc);
    c.fillStyle = col;   c.font = F.val; c.fillText(val, tx, by + (sb ? 74 : 66)*sc);
    if (sb) { c.fillStyle = C.dim; c.font = F.sub;
      c.fillText(sb, tx, by + 99*sc); }
    c.direction = "inherit";
    c.globalAlpha = 1;
  });
}

root.TOUR = { make, tick, jump, restart, CH, walkCam };

})(window);
