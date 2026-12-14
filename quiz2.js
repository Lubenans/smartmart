/* ============================================================================
   سمارت مارت — اختبر نفسك / TEST YOURSELF
   A game-show quiz. Ten questions drawn from a bank, every one of them from
   the course chapters (Pita, 4th ed.: Ch. 2 physical principles, Ch. 3
   heating loads, Ch. 6 cooling loads, Ch. 7 psychrometrics) or from this
   project's own numbers, which are read from the engine at the design case.
   Three kinds of question: four choices, true or false, and a slider where
   you estimate a number. A clock on every question, points for speed, a
   streak multiplier, two helps per game, sound, and a review at the end.
   ========================================================================== */
(function (root) {
"use strict";

const AD = s => String(s).replace(/[0-9]/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const f = (v, d = 1) => Number(v).toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
const isAr = () => (root.LANG || "ar") === "ar";
const escN = t => String(t || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const who = () => root.UNAME ? `<bdi class="uname">${escN(root.UNAME)}</bdi>` : "";
const T = (ar, en) => isAr() ? ar : en;
const N = (v, d = 1) => isAr() ? AD(f(v, d)) : f(v, d);

/* facts from the engine, always at the design case (not the what-if inputs) */
function facts() {
  const S = (root.SM && root.SM.SMARTMART) || root.SM, R = S.run(S.DEFAULTS), pk = R.peak, i = pk.h - 1;
  const z1 = R.zones[0].hrs[i], e = R.env[i];
  const sum = k => R.zones.reduce((s, z) => s + z.hrs[i][k], 0);
  return {
    coil: pk.coil / 1000, h: pk.h, tons: pk.coil / 3517,
    door: (z1.inf_s + z1.inf_l) / 1000,
    roof: e.roof / 1000,
    glass: (e.glassSF + e.glassOF + e.solarSF + e.solarOF) / 1000,
    lights: sum("lights") / 1000,
    rshr: R.coil.RSHR, Wo: R.psy.Wo, Wr: R.psy.Wr,
    wallU: R.U.wall, wallR: R.U.wallRtot, heat: R.heating.total / 1000,
    noCredit: S.run(Object.assign({}, S.DEFAULTS, { creditUse: 0 })).peak.coil / 1000
  };
}

/* ── the bank ──────────────────────────────────────────────────────────────
   t: "mc" four choices · "tf" true/false · "sl" slider estimate
   a: index of the right choice (mc), true/false (tf), or the value (sl)    */
function bank(F) {
  return [
  { t:"mc", ch:[ "الفصل ٦ · أحمال التبريد", "CH. 6 · COOLING LOADS" ],
    q:[ "بقالة في القصيم واجهتها زجاجية جنوبية. في أيّ ساعة يبلغ حمل تبريدها ذروته؟", "A grocery in Al-Qassim with a glass south front. At what hour does its cooling load peak?" ],
    o:[ ["١٢:٠٠ ظهرًا","12:00 noon"], ["١٦:٠٠ عصرًا","16:00"], ["٢٠:٠٠ مساءً","20:00"], ["٠٢:٠٠ فجرًا","02:00"] ], a:2,
    hint:[ "فكّر في متى يزدحم المحل، ومتى يُطلق السقف حرارة النهار.", "Think about when the shop is busiest and when the roof gives back the day's heat." ],
    why:[ `الذروة ${N(F.coil,1)} كيلوواط الساعة ${AD(F.h)}:٠٠. الزبائن في أكثر عددهم بعد العشاء، والسقف الخرساني يُطلق حرارة النهار المخزّنة متأخرًا، والباب لا يتوقّف.`,
          `The peak is ${f(F.coil,1)} kW at ${F.h}:00. Customers are most numerous after the evening prayer, the concrete roof gives back the day's stored heat late, and the door never stops.` ] },

  { t:"mc", ch:[ "الفصل ٦ · أحمال التبريد", "CH. 6 · COOLING LOADS" ],
    q:[ "ما أكبر مصدر منفرد للحرارة في المحل ساعة الذروة؟", "What is the single largest heat source in the shop at the peak hour?" ],
    o:[ ["السقف","The roof"], ["الهواء الداخل من الباب مع الزبائن","Outdoor air entering with customers at the door"], ["الزجاج والشمس","The glass and the sun"], ["الإضاءة","The lighting"] ], a:1,
    hint:[ "كل زبون يفتح الباب يُدخل معه هواءً حرارته فوق الأربعين.", "Every customer who opens the door brings in air at over forty degrees." ],
    why:[ `التسرّب من الباب ${N(F.door,2)} كيلوواط، والسقف ${N(F.roof,2)}، والزجاج مع الشمس ${N(F.glass,2)}، والإضاءة ${N(F.lights,2)}. ولهذا كانت غرفة المدخل أكبر إجراء توفير.`,
          `Door infiltration ${f(F.door,2)} kW, the roof ${f(F.roof,2)}, the glass and sun ${f(F.glass,2)}, the lighting ${f(F.lights,2)}. That is why the vestibule is the biggest single measure.` ] },

  { t:"mc", ch:[ "الفصل ٢ · المبادئ الفيزيائية", "CH. 2 · PHYSICAL PRINCIPLES" ],
    q:[ "جدار من عدّة طبقات. كيف يُحسب معامل انتقال الحرارة الكلي؟", "A wall of several layers. How is its overall heat-transfer coefficient U found?" ],
    o:[ ["المعامل = مجموع المقاومات","U = ΣR"], ["المعامل = ١ ÷ مجموع المقاومات","U = 1 / ΣR"], ["المعامل = الموصلية × السماكة","U = k × L"], ["المعامل = مجموع المقاومات ÷ المساحة","U = ΣR / A"] ], a:1,
    hint:[ "المقاومات المتتالية تُجمع، والمعامل مقلوبها.", "Resistances in series add; the coefficient is the inverse." ],
    why:[ `تُجمع مقاومات الطبقات وغشائي الهواء، ثم يُقلب المجموع. جدارنا مقاومته ${N(F.wallR,2)} م²·كلفن/واط، فمعامله ${N(F.wallU,3)} واط/م²·كلفن.`,
          `The resistances of the layers and the two air films add, and U is the inverse. Our wall's total R is ${f(F.wallR,2)} m²K/W, so U = ${f(F.wallU,3)} W/m²K.` ] },

  { t:"sl", ch:[ "الفصل ٢ · المبادئ الفيزيائية", "CH. 2 · PHYSICAL PRINCIPLES" ],
    q:[ `مقاومة جدار سمارت مارت الكلية ${AD(f(F.wallR,2))} م²·كلفن/واط. قدّر معامل انتقال الحرارة فيه.`, `SMARTMART's wall has a total R of ${f(F.wallR,2)} m²K/W. Estimate its U-value.` ],
    min:0, max:1.2, step:0.01, a:F.wallU, tol:0.15, unit:"W/m²·K", d:2,
    hint:[ "اقسم الواحد على المقاومة.", "Divide one by the resistance." ],
    why:[ `المعامل = ١ ÷ ${AD(f(F.wallR,2))} = ${N(F.wallU,3)} واط/م²·كلفن، وهو أقل من حدّ الكود السعودي ١.١٩١.`,
          `U = 1 ÷ ${f(F.wallR,2)} = ${f(F.wallU,3)} W/m²K, well under the Saudi code limit of 1.191.` ] },

  { t:"mc", ch:[ "الفصل ١ · الوحدات", "CH. 1 · UNITS" ],
    q:[ "طنّ التبريد الواحد يساوي:", "One ton of refrigeration equals:" ],
    o:[ ["١ كيلوواط","1 kW"], ["٣.٥١٧ كيلوواط","3.517 kW"], ["١٢ كيلوواط","12 kW"], ["٠.٢٩٣ كيلوواط","0.293 kW"] ], a:1,
    hint:[ "الطن ١٢٬٠٠٠ وحدة حرارية بريطانية في الساعة.", "A ton is 12,000 BTU per hour." ],
    why:[ `١٢٬٠٠٠ وحدة حرارية في الساعة = ٣.٥١٧ كيلوواط. وذروتنا ${N(F.coil,1)} كيلوواط تساوي ${N(F.tons,2)} طن تبريد.`,
          `12,000 BTU/h = 3.517 kW. Our ${f(F.coil,1)} kW peak is ${f(F.tons,2)} tons of refrigeration.` ] },

  { t:"tf", ch:[ "الفصل ٦ · الأحمال الداخلية", "CH. 6 · INTERNAL LOADS" ],
    q:[ "الإضاءة تضيف إلى الغرفة حملًا محسوسًا وحملًا كامنًا.", "Lighting adds both a sensible and a latent load to the room." ], a:false,
    hint:[ "الكامن رطوبة. هل يُطلق المصباح بخار ماء؟", "Latent means moisture. Does a lamp give off water vapour?" ],
    why:[ "خطأ. الإضاءة لا تُطلق رطوبة، فحملها محسوس فقط. أما الناس فيضيفون الاثنين: ٢٥٠ و٢٠٠ وحدة حرارية في الساعة للشخص في المتجر.",
          "False. Lamps give off no moisture, so their load is sensible only. People add both: 250 and 200 BTU/h per person in a shop." ] },

  { t:"mc", ch:[ "الفصل ٦ · أحمال التبريد", "CH. 6 · COOLING LOADS" ],
    q:[ "لماذا يبلغ حمل السقف الخرساني ذروته قرب السادسة مساءً لا عند الظهر؟", "Why does the concrete roof's load peak near 6 pm rather than at noon?" ],
    o:[ ["لأن الشمس أقوى مساءً","The sun is stronger in the evening"], ["لأن الكتلة الحرارية تخزّن الحرارة وتؤخّر وصولها","Thermal mass stores the heat and delays it"], ["لأن الرياح تهدأ مساءً","The wind drops in the evening"], ["لأن الإضاءة تُشغَّل مساءً","The lights come on in the evening"] ], a:1,
    hint:[ "هذا ما تأخذه جداول فرق درجة حرارة حمل التبريد في الحسبان.", "This is exactly what the CLTD tables account for." ],
    why:[ "الخرسانة تمتصّ حرارة الشمس طوال النهار ثم تُطلقها بعد ساعات، ولهذا تختلف قيم فرق درجة حرارة حمل التبريد من ساعة إلى أخرى.",
          "The concrete soaks up the sun all day and releases it hours later, which is why the CLTD values change hour by hour." ] },

  { t:"mc", ch:[ "الفصل ٦ · الكسب الشمسي", "CH. 6 · SOLAR GAIN" ],
    q:[ "أيّ معادلة تعطي الكسب الشمسي عبر الزجاج؟", "Which equation gives the solar gain through glass?" ],
    o:[ ["معامل الانتقال × المساحة × فرق درجة حرارة حمل التبريد","Q = U × A × CLTD"], ["معامل الكسب الشمسي × المساحة × معامل التظليل × معامل حمل التبريد","Q = SHGF × A × SC × CLF"], ["١.٢٣ × كمية الهواء × فرق الحرارة","Q = 1.23 × V × ΔT"], ["الكتلة × الحرارة النوعية × فرق الحرارة","Q = m × cp × ΔT"] ], a:1,
    hint:[ "فيها معامل الكسب الشمسي ومعامل التظليل.", "It has the solar heat gain factor and the shading coefficient." ],
    why:[ "معامل الكسب الشمسي الأقصى × المساحة × معامل التظليل × معامل حمل التبريد. أما معامل الانتقال × المساحة × فرق درجة الحرارة فهو للتوصيل عبر الزجاج والجدران.",
          "Maximum solar heat gain factor × area × shading coefficient × cooling load factor. U × A × CLTD is the conduction part." ] },

  { t:"sl", ch:[ "الفصل ٦ · التظليل", "CH. 6 · SHADING" ],
    q:[ "مظلّة بعمق ١.٥ م فوق الواجهة الجنوبية في القصيم، في يوليو. كم في المئة من الزجاج تُظلّل؟", "A 1.5 m canopy over the south front in Al-Qassim, in July. What percentage of the glass does it shade?" ],
    min:0, max:100, step:1, a:100, tol:35, unit:"%", d:0,
    hint:[ "الشمس في يوليو عند خط عرض ٢٦ شمالًا عالية جدًا.", "In July at 26°N the sun is very high." ],
    why:[ "١٠٠٪. معامل خط الظل عند الظهر ٣.٢٣، فظلّ المظلّة ٣.٢٣ × ١.٥ = ٤.٨ م، أطول من الزجاج (٣ م). يبقى الإشعاع المنتشر فقط.",
          "100%. The noon shade-line factor is 3.23, so the shadow is 3.23 × 1.5 = 4.8 m — longer than the 3 m glass. Only diffuse light gets in." ] },

  { t:"mc", ch:[ "الفصل ٣ · التسرّب", "CH. 3 · INFILTRATION" ],
    q:[ "غرفة المدخل تخفض الهواء الداخل مع كل زبون من ٩٠٠ إلى ٥٥٠ قدمًا مكعبة. بكم في المئة؟", "A vestibule cuts the air entering with each customer from 900 to 550 ft³. By what percentage?" ],
    o:[ ["١٠٪","10%"], ["٢٥٪","25%"], ["٣٩٪","39%"], ["٦١٪","61%"] ], a:2,
    hint:[ "(٩٠٠ − ٥٥٠) ÷ ٩٠٠", "(900 − 550) ÷ 900" ],
    why:[ "(٩٠٠ − ٥٥٠) ÷ ٩٠٠ = ٣٩٪. والقيمتان من جدول معدّلات التسرّب للأبواب كثيرة الاستعمال في الفصل الثالث.",
          "(900 − 550) ÷ 900 = 39%. Both values come from the Chapter 3 table for frequently used doors." ] },

  { t:"mc", ch:[ "الفصل ٣ · أحمال التدفئة", "CH. 3 · HEATING LOADS" ],
    q:[ "لماذا لا يُطرح كسب الناس والإضاءة من حمل التدفئة التصميمي؟", "Why are people and lights not subtracted from the design heating load?" ],
    o:[ ["لأنها صغيرة جدًا","They are too small to matter"], ["لأنها قد تغيب في أبرد ساعة، كالليل","They may be absent at the coldest hour, such as at night"], ["لأن الكود يمنع ذلك","The code forbids it"], ["لأنها حمل كامن","They are latent loads"] ], a:1,
    hint:[ "متى تكون أبرد ساعة؟ وهل المحل ممتلئ حينها؟", "When is the coldest hour, and is the shop full then?" ],
    why:[ `أبرد ساعة قبل الفجر والمحل مغلق، فيُصمَّم على الحالة الأسوأ. وحمل التدفئة التصميمي ${N(F.heat,2)} كيلوواط.`,
          `The coldest hour is before dawn, with the shop closed, so the design takes the worst case. The design heating load is ${f(F.heat,2)} kW.` ] },

  { t:"mc", ch:[ "الفصل ٧ · السيكرومترية", "CH. 7 · PSYCHROMETRICS" ],
    q:[ "كمية هواء التغذية لكل وحدة تُحسب من:", "The supply airflow of each unit is worked out from:" ],
    o:[ ["حمل الملف الكلي","The total coil load"], ["الحمل المحسوس للغرف","The room sensible load"], ["حمل الهواء الخارجي","The outdoor-air load"], ["الحمل الكامن","The latent load"] ], a:1,
    hint:[ "حمل الهواء الخارجي يُزال في الملف قبل أن يصل الهواء إلى الغرفة.", "The outdoor-air load is removed at the coil before the air reaches the room." ],
    why:[ "كمية الهواء = الحمل المحسوس للغرفة ÷ (١.٢٣ × (٢٤ − ١٣)). الهواء يدخل الغرفة على ١٣ درجة ويسخن إلى ٢٤ بامتصاص حمل الغرفة المحسوس وحده.",
          "V = room sensible load ÷ (1.23 × (24 − 13)). The air enters at 13 °C and warms to 24 °C by taking up the room's sensible load only." ] },

  { t:"mc", ch:[ "الفصل ٧ · السيكرومترية", "CH. 7 · PSYCHROMETRICS" ],
    q:[ "الخارج ٤٦ درجة ورطوبة ١٥٪، والداخل ٢٤ درجة ورطوبة ٥٠٪. ماذا تتوقّع لحمل التهوية الكامن؟", "Outside 46 °C at 15%, inside 24 °C at 50%. What do you expect of the ventilation latent load?" ],
    o:[ ["كبير جدًا","Very large"], ["صغير جدًا","Very small"], ["سالب دائمًا","Always negative"], ["يساوي المحسوس","Equal to the sensible"] ], a:1,
    hint:[ "قارن نسبة الرطوبة بالغرام لكل كيلوغرام، لا الرطوبة النسبية.", "Compare the humidity ratio in g/kg, not the relative humidity." ],
    why:[ `نسبة الرطوبة في الخارج ${N(F.Wo,2)} غ/كغ وفي الداخل ${N(F.Wr,2)}. الفرق ضئيل، فالحمل الكامن صغير جدًا مع أن الرطوبتين النسبيتين مختلفتان كثيرًا.`,
          `The humidity ratio is ${f(F.Wo,2)} g/kg outside and ${f(F.Wr,2)} inside. The difference is tiny, so the latent load is very small even though the relative humidities differ a lot.` ] },

  { t:"sl", ch:[ "الفصل ٧ · السيكرومترية", "CH. 7 · PSYCHROMETRICS" ],
    q:[ "قدّر نسبة الحمل المحسوس للغرف عند الذروة.", "Estimate the room sensible heat ratio at the peak." ],
    min:0.5, max:1, step:0.01, a:F.rshr, tol:0.12, unit:"", d:2,
    hint:[ "الهواء جافّ، والحمل الكامن من الناس وحدهم تقريبًا.", "The air is dry, and the latent load comes almost only from people." ],
    why:[ `${N(F.rshr,3)}. الحمل شبه محسوس بالكامل لأن هواء القصيم جافّ.`, `${f(F.rshr,3)}. The load is almost all sensible because Al-Qassim's air is dry.` ] },

  { t:"tf", ch:[ "المشروع · الثلاجات المفتوحة", "THE PROJECT · OPEN CASES" ],
    q:[ "الثلاجات المفتوحة التي مكثّفها على السطح ترفع حمل تكييف المحل.", "Open display cases with a rooftop condenser raise the shop's cooling load." ], a:false,
    hint:[ "أين يذهب ما تسحبه من حرارة؟", "Where does the heat they take go?" ],
    why:[ `خطأ، بل تخفضه: تسحب الحرارة من هواء الممر وتطردها على السطح. وبدون هذا الخصم تصير الذروة ${N(F.noCredit,1)} بدل ${N(F.coil,1)} كيلوواط.`,
          `False — they lower it: they take heat out of the aisle air and reject it on the roof. Without that credit the peak would be ${f(F.noCredit,1)} kW instead of ${f(F.coil,1)}.` ] },

  { t:"mc", ch:[ "الفصل ٦ · أحمال التبريد", "CH. 6 · COOLING LOADS" ],
    q:[ "في تصحيح فرق درجة حرارة حمل التبريد يدخل متوسّط الحرارة الخارجية اليومي. كيف يُحسب؟", "The CLTD correction uses the daily mean outdoor temperature, ta. How is it found?" ],
    o:[ ["هو أعلى حرارة خارجية","It is the maximum outdoor temperature"], ["الحرارة التصميمية ناقص نصف المدى اليومي","Design temperature minus half the daily range"], ["متوسّط حرارة الغرفة والخارج","The average of room and outdoor temperature"], ["حرارة الهواء الخارج من الملف","The air leaving the coil"] ], a:1,
    hint:[ "يتعلّق بالمدى اليومي لدرجة الحرارة.", "It involves the daily temperature range." ],
    why:[ "متوسّط الحرارة الخارجية في اليوم هو الحرارة التصميمية ناقص نصف المدى اليومي. في مشروعنا ٤٦ − ٦.٩٥ = ٣٩ درجة تقريبًا.",
          "ta is the daily mean outdoor temperature: the design temperature minus half the daily range. Here 46 − 6.95 ≈ 39 °C." ] },

  { t:"tf", ch:[ "الفصل ٣ · التسرّب", "CH. 3 · INFILTRATION" ],
    q:[ "الحمل المحسوس للهواء الداخل = ١.٢٣ × كمية الهواء × فرق الحرارة، حيث كمية الهواء باللتر في الثانية والناتج بالواط.", "The sensible load of entering air is Q = 1.23 × V × ΔT, with V in L/s and Q in watts." ], a:true,
    hint:[ "هذه الصيغة بالوحدات الدولية لصيغة ١.١ بالوحدات الإنجليزية.", "It is the SI form of 1.1 × CFM × ΔT." ],
    why:[ "صحيح. والمعامل ١.٢٣ يجمع كثافة الهواء وحرارته النوعية. وللحمل الكامن: ٣.٠١ × كمية الهواء × فرق نسبة الرطوبة.",
          "True. The 1.23 combines the air's density and specific heat. For the latent load, Q = 3.01 × V × ΔW." ] },

  { t:"sl", ch:[ "المشروع · الحمل الكلي", "THE PROJECT · TOTAL LOAD" ],
    q:[ "خمّن حمل الملف عند ذروة سمارت مارت بالكيلوواط.", "Guess SMARTMART's peak coil load, in kW." ],
    min:5, max:60, step:0.5, a:F.coil, tol:12, unit:"kW", d:1,
    hint:[ "المحل ٣٥٠ مترًا مربعًا، وكل متر يحتاج نحو ٧٠ إلى ٨٠ واطًا.", "The shop is 350 m², and each square metre needs around 70 to 80 W." ],
    why:[ `${N(F.coil,2)} كيلوواط الساعة ${AD(F.h)}:٠٠، أي ${N(F.tons,2)} طن تبريد، بعد أن كان ٣٧.٤ في مواصفات المشروع الأساسية.`,
          `${f(F.coil,2)} kW at ${F.h}:00, i.e. ${f(F.tons,2)} tons, down from 37.4 kW in the brief's baseline.` ] }
  ];
}

/* ── sound: soft synthesised cues with a small room around them ────────── */
let AC = null, OUT = null, MUTE = false;
function audio() {
  if (AC) return AC;
  AC = new (root.AudioContext || root.webkitAudioContext)();
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
  const dry = AC.createGain(); dry.gain.value = 0.85;
  const wet = AC.createGain(); wet.gain.value = 0.28;
  /* a short synthetic hall: decaying stereo noise as the impulse */
  const len = AC.sampleRate * 1.6, ir = AC.createBuffer(2, len, AC.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  const rev = AC.createConvolver(); rev.buffer = ir;
  OUT = AC.createGain(); OUT.gain.value = 0.9;
  OUT.connect(dry).connect(comp); OUT.connect(rev).connect(wet).connect(comp); comp.connect(AC.destination);
  return AC;
}
/* a bell: a few inharmonic partials, each fading at its own rate */
function bell(freq, when = 0, vol = 0.16, dur = 1.4) {
  if (MUTE) return;
  try {
    const A = audio(), t = A.currentTime + when;
    [[1, 1, 1], [2.0, 0.42, 0.6], [3.01, 0.18, 0.4], [4.2, 0.08, 0.25]].forEach(([r, g0, d]) => {
      const o = A.createOscillator(), g = A.createGain();
      o.type = "sine"; o.frequency.value = freq * r;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * g0, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * d);
      o.connect(g).connect(OUT); o.start(t); o.stop(t + dur * d + 0.05);
    });
  } catch (e) {}
}
function soft(freq, when = 0, vol = 0.12, dur = 0.35, to = null, type = "sine") {
  if (MUTE) return;
  try {
    const A = audio(), t = A.currentTime + when, o = A.createOscillator(), g = A.createGain(), lp = A.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 1800;
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(OUT); o.start(t); o.stop(t + dur + 0.05);
  } catch (e) {}
}
const SFX = {
  good() { bell(659.25, 0, 0.14); bell(987.77, 0.09, 0.12); },
  bad() { soft(330, 0, 0.11, 0.32, 247, "triangle"); soft(262, 0.14, 0.09, 0.42, 196, "triangle"); },
  tick() { soft(1320, 0, 0.035, 0.06); },
  click() { soft(880, 0, 0.05, 0.08, 660); },
  start() { bell(523.25, 0, 0.1, 1); bell(783.99, 0.07, 0.09, 1); },
  end() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, k) => bell(f, k * 0.11, 0.12, 2)); }
};

/* ── confetti ───────────────────────────────────────────────────────────── */
function confetti(host, n = 90) {
  if (root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = document.createElement("canvas"); cv.className = "qz-conf";
  host.appendChild(cv);
  const W = cv.width = host.clientWidth * 1.5, H = cv.height = host.clientHeight * 1.5, c = cv.getContext("2d");
  const cols = ["#F98921", "#E186CF", "#FCF4DA", "#EA7406", "#F7C96D", "#4F2276"];
  const P = Array.from({ length: n }, () => ({ x: W / 2, y: H * 0.45, vx: (Math.random() - 0.5) * 22, vy: -Math.random() * 20 - 6,
    r: Math.random() * 6 + 4, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4, col: cols[(Math.random() * cols.length) | 0] }));
  let t = 0;
  (function fr() {
    c.clearRect(0, 0, W, H); t++;
    P.forEach(p => { p.vy += 0.6; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
      c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.col; c.globalAlpha = Math.max(0, 1 - t / 90);
      c.fillRect(-p.r, -p.r / 2.5, p.r * 2, p.r / 1.25); c.restore(); });
    if (t < 90) requestAnimationFrame(fr); else cv.remove();
  })();
}

/* ── the game ───────────────────────────────────────────────────────────── */
const ROUND = 10, TIME = { mc: 20, tf: 12, sl: 25 };
function pickRound(B) {
  const sh = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const sl = sh(B.filter(q => q.t === "sl")).slice(0, 2), tf = sh(B.filter(q => q.t === "tf")).slice(0, 2);
  const mc = sh(B.filter(q => q.t === "mc")).slice(0, ROUND - sl.length - tf.length);
  /* the opening question is always the peak-hour one: it frames the whole project */
  const first = mc.find(q => q.a === 2 && q.o && q.o[2][1] === "20:00");
  const rest = sh(mc.filter(q => q !== first).concat(sl, tf));
  return first ? [first].concat(rest) : rest;
}

function make(host) {
  const S = { host, stage: "intro", B: null, Q: [], i: 0, score: 0, shown: 0, streak: 0, best: 0, right: 0,
    log: [], help5050: true, helpHint: true, timer: null, left: 0, answered: false, hidden: [] };
  render(S);
  return S;
}
function start(S) {
  const F = facts(); S.B = bank(F); S.Q = pickRound(S.B);
  Object.assign(S, { stage: "q", i: 0, score: 0, shown: 0, streak: 0, best: 0, right: 0, log: [], help5050: true, helpHint: true });
  ask(S);
}
function ask(S) {
  const q = S.Q[S.i];
  S.answered = false; S.hidden = []; S.hintOn = false; S.left = TIME[q.t]; S.t0 = performance.now();
  S.slv = q.t === "sl" ? +((q.min + q.max) / 2).toFixed(q.d) : null;
  render(S); clock(S);
}
function clock(S) {
  clearInterval(S.timer);
  S.timer = setInterval(() => {
    if (!document.body.contains(S.host)) { clearInterval(S.timer); return; }
    const q = S.Q[S.i], tot = TIME[q.t];
    S.left = Math.max(0, tot - (performance.now() - S.t0) / 1000);
    const ring = S.host.querySelector(".qz-ring i"), num = S.host.querySelector(".qz-ring b");
    if (ring) ring.style.setProperty("--p", (S.left / tot).toFixed(4));
    if (num) { const s = Math.ceil(S.left); if (num.dataset.s !== String(s)) { num.dataset.s = s; num.textContent = isAr() ? AD(s) : s; if (s <= 5 && s > 0) SFX.tick(); } }
    if (S.left <= 5) S.host.querySelector(".qz-ring")?.classList.add("hot");
    if (S.left <= 0) { clearInterval(S.timer); answer(S, null); }
  }, 100);
}
function answer(S, pick) {
  if (S.answered) return;
  S.answered = true; clearInterval(S.timer);
  const q = S.Q[S.i], tot = TIME[q.t], speed = Math.max(0, S.left) / tot;
  let ok = false, pts = 0, close = 0;
  if (pick !== null) {
    if (q.t === "sl") { const err = Math.abs(pick - q.a); close = Math.max(0, 1 - err / q.tol); ok = err <= q.tol / 3; pts = close * 1000 * (0.5 + 0.5 * speed); }
    else { ok = q.t === "tf" ? pick === q.a : pick === q.a; pts = ok ? 500 + 500 * speed : 0; }
  }
  if (ok) { S.streak++; S.best = Math.max(S.best, S.streak); S.right++; } else S.streak = 0;
  const mult = ok ? 1 + 0.1 * Math.min(S.streak - 1, 5) : 1;
  pts = Math.round(pts * mult / 10) * 10;
  S.score += pts;
  S.log.push({ q, pick, ok, pts, close, time: tot - S.left });
  S.last = { pick, ok, pts, mult, close };
  render(S);
  if (ok || close > 0.5) { SFX.good(); confetti(S.host.querySelector(".qz-card") || S.host, ok ? 90 : 40); }
  else { SFX.bad(); S.host.querySelector(".qz-card")?.classList.add("shake"); }
  countUp(S);
}
function countUp(S) {
  const el = S.host.querySelector(".qz-score b"); if (!el) return;
  const from = S.shown, to = S.score, t0 = performance.now();
  (function fr(t) {
    const k = Math.min(1, (t - t0) / 700), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
    el.textContent = isAr() ? AD(v.toLocaleString("en")) : v.toLocaleString("en");
    if (k < 1) requestAnimationFrame(fr); else S.shown = to;
  })(t0);
}
function next(S) {
  if (S.i < S.Q.length - 1) { S.i++; ask(S); }
  else { S.stage = "end"; clearInterval(S.timer); render(S); SFX.end(); setTimeout(() => confetti(S.host.querySelector(".qz-end") || S.host, 140), 300); }
}
function use5050(S) {
  const q = S.Q[S.i]; if (!S.help5050 || q.t !== "mc" || S.answered) return;
  S.help5050 = false;
  const wrong = [0, 1, 2, 3].filter(k => k !== q.a).sort(() => Math.random() - 0.5);
  S.hidden = wrong.slice(0, 2); SFX.click(); render(S, true);
}
function useHint(S) { if (!S.helpHint || S.answered) return; S.helpHint = false; S.hintOn = true; SFX.click(); render(S, true); }


/* line icons instead of emoji */
const IC = {
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
  chain: '<path d="M4 17l5-5-5-5M12 17l5-5-5-5M20 7v10"/>',
  half: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  on: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  off: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  share: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  down: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>',
  again: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'
};
const STAR = (on) => `<svg class="qz-star ${on ? "on" : ""}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>`;
const stars = (n, of = 3) => `<span class="qz-starrow">${Array.from({ length: of }, (_, k) => STAR(k < n)).join("")}</span>`;
const ico = (k, cls = "qz-ic") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;

/* ── drawing ─────────────────────────────────────────────────────────────── */
const LETTERS = () => isAr() ? ["أ", "ب", "ج", "د"] : ["A", "B", "C", "D"];
function rank(p) {
  return p >= 0.85 ? ["أداء خبير", "Expert level", 3]
       : p >= 0.6 ? ["أداء متقدّم", "Advanced", 2]
       : p >= 0.35 ? ["بداية جيدة", "A good start", 1]
       : ["المحاضرات بانتظارك", "The lectures are waiting", 0];
}
function render(S, keepClock) {
  const h = S.host, D = isAr() ? "rtl" : "ltr";
  if (S.stage === "intro") {
    h.innerHTML = `<div class="qz qz-intro" dir="${D}">
      <div class="qz-glow"></div>
      <div class="qz-badge">${T("١٠ أسئلة · من المحاضرات ومن أرقام مشروعنا", "10 QUESTIONS · FROM THE LECTURES AND OUR OWN NUMBERS")}</div>
      ${root.UNAME ? `<div class="qz-hi">${T("دورك، ", "Your turn, ")}${who()}</div>` : ""}
      <h3 class="qz-title">${T("اختبـــر نفسك", "Test yourself")}</h3>
      <p class="qz-sub">${T("هل تعرف لماذا تقع ذروة البقالة ليلًا؟ وما الذي يُدخل الحرارة أكثر من الشمس؟ أجب بسرعة لتكسب نقاطًا أكثر.", "Do you know why a grocery peaks at night, and what lets in more heat than the sun? Answer fast to score more.")}</p>
      <div class="qz-rules">
        <div>${ico("clock")}<b>${T("الوقت", "The clock")}</b><span>${T("كل ثانية تبقى ترفع نقاطك.", "Every second left adds points.")}</span></div>
        <div>${ico("chain")}<b>${T("السلسلة", "The streak")}</b><span>${T("الإجابات المتتالية الصحيحة تضاعف النقاط حتى ١.٥.", "Right answers in a row multiply points up to ×1.5.")}</span></div>
        <div>${ico("half")}<b>${T("حذف إجابتين", "50 : 50")}</b><span>${T("مرة واحدة في اللعبة.", "Once per game.")}</span></div>
        <div>${ico("bulb")}<b>${T("تلميح", "A hint")}</b><span>${T("مرة واحدة في اللعبة.", "Once per game.")}</span></div>
      </div>
      <button class="qz-go" data-act="start">${T("ابدأ", "Start")}</button>
    </div>`;
  } else if (S.stage === "q") {
    const q = S.Q[S.i], L = S.last, A = S.answered, ar = isAr() ? 0 : 1;
    const dots = S.Q.map((_, k) => `<i class="${k < S.i ? (S.log[k].ok ? "ok" : "no") : k === S.i ? "now" : ""}"></i>`).join("");
    let body = "";
    if (q.t === "mc") body = `<div class="qz-opts">${q.o.map((o, k) => {
        const cls = ["qz-o", "c" + k, S.hidden.includes(k) ? "gone" : "", A && k === q.a ? "right" : "", A && L.pick === k && k !== q.a ? "wrong" : "", A && k !== q.a && L.pick !== k ? "dim" : ""].join(" ");
        return `<button class="${cls}" data-pick="${k}" ${A || S.hidden.includes(k) ? "disabled" : ""}><span class="sh">${LETTERS()[k]}</span><span class="tx">${o[ar]}</span></button>`; }).join("")}</div>`;
    else if (q.t === "tf") body = `<div class="qz-opts tf">${[true, false].map((v, k) => {
        const cls = ["qz-o", k ? "c3" : "c1", A && v === q.a ? "right" : "", A && L.pick === v && v !== q.a ? "wrong" : "", A && v !== q.a && L.pick !== v ? "dim" : ""].join(" ");
        return `<button class="${cls}" data-tf="${v}" ${A ? "disabled" : ""}><span class="tx">${v ? T("صح", "True") : T("خطأ", "False")}</span></button>`; }).join("")}</div>`;
    else {
      const val = A && L.pick !== null ? L.pick : S.slv;
      const pos = v => ((v - q.min) / (q.max - q.min) * 100).toFixed(2);
      body = `<div class="qz-sl ${A ? "done" : ""}">
        <div class="qz-slv"><b dir="ltr">${isAr() ? AD(f(val, q.d)) : f(val, q.d)}</b> <small>${q.unit}</small></div>
        <div class="qz-track" dir="ltr">
          <input type="range" min="${q.min}" max="${q.max}" step="${q.step}" value="${val}" ${A ? "disabled" : ""} aria-label="${T("قيمتك", "Your value")}">
          ${A ? `<span class="qz-ans" style="left:${pos(q.a)}%"><em>${T("الصحيح", "Answer")}<br><b>${isAr() ? AD(f(q.a, q.d)) : f(q.a, q.d)}</b></em></span>
                 <span class="qz-band" style="left:${pos(Math.max(q.min, q.a - q.tol / 3))}%;width:${(2 * q.tol / 3) / (q.max - q.min) * 100}%"></span>` : ""}
        </div>
        <div class="qz-ends" dir="ltr"><span>${isAr() ? AD(q.min) : q.min}</span><span>${isAr() ? AD(q.max) : q.max}</span></div>
        ${A ? "" : `<button class="qz-lock" data-act="lock">${T("ثبّت إجابتي", "Lock it in")}</button>`}
      </div>`;
    }
    const fb = A ? `<div class="qz-fb ${L.ok ? "ok" : L.close > 0.5 ? "mid" : "no"}">
        <div class="qz-verdict">${L.pick === null ? T("انتهى الوقت", "Time's up") : L.ok ? T("إجابة صحيحة", "Correct") : q.t === "sl" && L.close > 0 ? T("قريب", "Close") : T("ليست هذه", "Not this one")}
          ${L.pts ? `<span class="qz-plus">+${isAr() ? AD(L.pts.toLocaleString("en")) : L.pts.toLocaleString("en")}</span>` : ""}
          ${L.ok && L.mult > 1 ? `<span class="qz-mult">${T("مضاعِف السلسلة", "Streak bonus")} ×${isAr() ? AD(f(L.mult, 1)) : f(L.mult, 1)}</span>` : ""}</div>
        <p>${q.why[ar]}</p>
        <button class="qz-next" data-act="next">${S.i < S.Q.length - 1 ? T("السؤال التالي", "Next question") : T("النتيجة", "See my score")}</button>
      </div>` : "";
    h.innerHTML = `<div class="qz qz-q" dir="${D}">
      <div class="qz-top">
        <div class="qz-dots">${dots}</div>
        <div class="qz-score"><b>${isAr() ? AD(S.shown.toLocaleString("en")) : S.shown.toLocaleString("en")}</b><small>${T("نقطة", "pts")}</small></div>
        ${S.streak > 1 ? `<div class="qz-streak">${T("سلسلة", "Streak")} ${isAr() ? AD(S.streak) : S.streak}</div>` : ""}
        <button class="qz-mute" data-act="mute" aria-label="${T("الصوت", "Sound")}">${ico(MUTE ? "off" : "on")}</button>
      </div>
      <div class="qz-card">
        <div class="qz-head">
          <span class="qz-ch">${q.ch[ar]}</span>
          <div class="qz-ring ${A ? "stop" : ""}"><i style="--p:${(S.left / TIME[q.t]).toFixed(3)}"></i><b data-s="${Math.ceil(S.left)}">${isAr() ? AD(Math.ceil(S.left)) : Math.ceil(S.left)}</b></div>
        </div>
        <div class="qz-n">${T("السؤال", "Question")} ${isAr() ? AD(S.i + 1) : S.i + 1} ${T("من", "of")} ${isAr() ? AD(S.Q.length) : S.Q.length}</div>
        <h4 class="qz-qt">${q.q[ar]}</h4>
        ${S.hintOn ? `<div class="qz-hint">${ico("bulb")}<span>${q.hint[ar]}</span></div>` : ""}
        ${body}
        ${A ? "" : `<div class="qz-helps">
          <button data-act="5050" ${S.help5050 && q.t === "mc" ? "" : "disabled"}>${ico("half")}${T("احذف إجابتين", "50 : 50")}</button>
          <button data-act="hint" ${S.helpHint ? "" : "disabled"}>${ico("bulb")}${T("تلميح", "Hint")}</button></div>`}
        ${fb}
      </div>
    </div>`;
  } else {
    const max = S.Q.length * 1500, p = S.right / S.Q.length, r = rank(p), ar = isAr() ? 0 : 1;
    const avg = S.log.reduce((s, x) => s + x.time, 0) / S.log.length;
    h.innerHTML = `<div class="qz qz-end" dir="${D}">
      <div class="qz-glow"></div>
      <div class="qz-stars">${stars(r[2])}</div>
      ${root.UNAME ? `<div class="qz-hi">${who()}</div>` : ""}
      <div class="qz-rank">${T(r[0], r[1])}</div>
      <div class="qz-final"><b>0</b><small>${T("نقطة", "points")}</small></div>
      <div class="qz-stats">
        <div><b>${isAr() ? AD(S.right) : S.right}/${isAr() ? AD(S.Q.length) : S.Q.length}</b><span>${T("إجابات صحيحة", "correct")}</span></div>
        <div><b>${isAr() ? AD(S.best) : S.best}</b><span>${T("أطول سلسلة", "best streak")}</span></div>
        <div><b>${isAr() ? AD(f(avg, 1)) : f(avg, 1)} ${T("ث", "s")}</b><span>${T("متوسّط زمن الإجابة", "average answer time")}</span></div>
      </div>
      <div class="qz-review">${S.log.map((x, k) => `<details><summary><i class="${x.ok ? "ok" : "no"}"></i>${x.q.q[ar]}</summary><p>${x.q.why[ar]}</p></details>`).join("")}</div>
      <div class="qz-share">
        <div class="qz-sh-h">${T("شاركنا نتيجتك", "Share your result")}</div>
        <p>${T("اكتب اسمك لنصنع لك بطاقة نتيجة تنشرها، ولا تنسَ أن تذكرنا فيها.", "Type your name and we will make you a result card to post — and do tag us.")}</p>
        <div class="qz-sh-row"><input class="qz-name" maxlength="28" value="${escN(root.UNAME || "")}" placeholder="${T("اسمك", "Your name")}" aria-label="${T("اسمك", "Your name")}">
          <button class="qz-btn" data-act="card">${T("اصنع بطاقتي", "Make my card")}</button></div>
        <div class="qz-card-out"></div>
      </div>
      <button class="qz-btn ghost" data-act="start">${ico("again")}${T("العب مرة أخرى", "Play again")}</button>
      <p class="qz-note">${T("كل لعبة تختار عشرة أسئلة مختلفة من بنك الأسئلة.", "Each game draws a different ten from the question bank.")}</p>
    </div>`;
    const el = h.querySelector(".qz-final b"), t0 = performance.now(), to = S.score;
    (function fr(t) { const k = Math.min(1, (t - t0) / 1400), v = Math.round(to * (1 - Math.pow(1 - k, 3)));
      el.textContent = isAr() ? AD(v.toLocaleString("en")) : v.toLocaleString("en"); if (k < 1) requestAnimationFrame(fr); })(t0);
  }
  wire(S);
}
function wire(S) {
  const h = S.host;
  h.querySelectorAll("[data-act]").forEach(b => b.onclick = () => {
    const a = b.dataset.act;
    if (a === "start") { SFX.start(); S.cardBlob = null; start(S); }
    else if (a === "next") { SFX.click(); next(S); }
    else if (a === "5050") use5050(S);
    else if (a === "hint") useHint(S);
    else if (a === "mute") { MUTE = !MUTE; b.innerHTML = ico(MUTE ? "off" : "on"); }
    else if (a === "lock") answer(S, S.slv);
    else if (a === "card") makeCard(S);
    else if (a === "share") shareCard(S);
    else if (a === "save") saveCard(S);
  });
  h.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => answer(S, +b.dataset.pick));
  h.querySelectorAll("[data-tf]").forEach(b => b.onclick = () => answer(S, b.dataset.tf === "true"));
  const r = h.querySelector(".qz-sl input");
  if (r) r.oninput = () => { const q = S.Q[S.i]; S.slv = +r.value; h.querySelector(".qz-slv b").textContent = isAr() ? AD(f(S.slv, q.d)) : f(S.slv, q.d); };
  const nm = h.querySelector(".qz-name"); if (nm) nm.onkeydown = e => { if (e.key === "Enter") makeCard(S); };
  h.onkeydown = e => {
    if (S.stage !== "q") return;
    const q = S.Q[S.i];
    if (!S.answered && q.t === "mc" && /^[1-4]$/.test(e.key) && !S.hidden.includes(+e.key - 1)) answer(S, +e.key - 1);
    else if (S.answered && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); next(S); }
  };
  h.tabIndex = -1;
}

/* ── the shareable result card: a 1080 × 1350 image drawn on a canvas ──── */
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
async function makeCard(S) {
  const inp = S.host.querySelector(".qz-name"), out = S.host.querySelector(".qz-card-out");
  const name = (inp.value || "").trim().slice(0, 28) || T("زائر سمارت مارت", "A SMARTMART visitor");
  try { await document.fonts.ready; } catch (e) {}
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"), ar = isAr(), dir = ar ? "rtl" : "ltr";
  const DISP = '"Thmanyah Display", Georgia, serif', SANS = '"Thmanyah Sans", system-ui, sans-serif';
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#261F31"); g.addColorStop(0.55, "#18131F"); g.addColorStop(1, "#0F0C13");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const glow = (x, y, r, col) => { const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = rg; c.fillRect(0, 0, W, H); };
  glow(180, 160, 620, "rgba(250,154,65,.38)"); glow(960, 1220, 560, "rgba(225,134,207,.22)");
  for (let k = 0; k < 90; k++) { c.fillStyle = `rgba(244,237,226,${0.15 + (k % 4) * 0.12})`; c.beginPath(); c.arc((k * 397) % W, (k * 211) % 520, k % 5 ? 1.6 : 2.6, 0, 7); c.fill(); }
  c.direction = dir; c.textAlign = "center"; c.textBaseline = "alphabetic";
  c.fillStyle = "#FCF4DA"; c.font = `700 64px ${DISP}`; c.fillText(ar ? "سمـــارت مارت" : "SMARTMART", W / 2, 170);
  c.fillStyle = "#F7C96D"; c.font = `500 30px ${SANS}`; c.fillText(T("اختبار الأحمال الحرارية", "Thermal-load challenge"), W / 2, 222);
  rr(c, 90, 290, W - 180, 860, 44); c.fillStyle = "rgba(255,255,255,.06)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.18)"; c.lineWidth = 2; c.stroke();
  c.fillStyle = "#B9B4C1"; c.font = `500 30px ${SANS}`; c.fillText(T("نتيجة", "Result for"), W / 2, 370);
  let fs = 84; c.font = `700 ${fs}px ${DISP}`; while (c.measureText(name).width > W - 280 && fs > 40) { fs -= 4; c.font = `700 ${fs}px ${DISP}`; }
  c.fillStyle = "#FFFFFF"; c.fillText(name, W / 2, 470);
  const p = S.right / S.Q.length, r = rank(p);
  for (let k = 0; k < 3; k++) { const cx = W / 2 + (k - 1) * 96, cy = 552, R = 38, ir = 16;
    c.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, rad = j % 2 ? ir : R; c.lineTo(cx + rad * Math.cos(a), cy + rad * Math.sin(a)); } c.closePath();
    c.fillStyle = k < r[2] ? "#F7C96D" : "rgba(255,255,255,.14)"; c.fill(); }
  c.fillStyle = "#FCF4DA"; c.font = `700 46px ${DISP}`; c.fillText(T(r[0], r[1]), W / 2, 670);
  const sg = c.createLinearGradient(0, 700, 0, 860); sg.addColorStop(0, "#FFFFFF"); sg.addColorStop(1, "#F7C96D");
  c.fillStyle = sg; c.font = `700 170px ${DISP}`; c.fillText(ar ? AD(S.score.toLocaleString("en")) : S.score.toLocaleString("en"), W / 2, 860);
  c.fillStyle = "#B9B4C1"; c.font = `500 30px ${SANS}`; c.fillText(T("نقطة", "points"), W / 2, 910);
  const stats = [[`${ar ? AD(S.right) : S.right}/${ar ? AD(S.Q.length) : S.Q.length}`, T("إجابات صحيحة", "correct")], [ar ? AD(S.best) : String(S.best), T("أطول سلسلة", "best streak")]];
  stats.forEach(([v, l], k) => { const x = W / 2 + (k ? 1 : -1) * 190 * (ar ? -1 : 1);
    rr(c, x - 160, 960, 320, 140, 26); c.fillStyle = "rgba(255,255,255,.07)"; c.fill();
    c.fillStyle = "#FFFFFF"; c.font = `700 56px ${DISP}`; c.fillText(v, x, 1035); c.fillStyle = "#B9B4C1"; c.font = `500 26px ${SANS}`; c.fillText(l, x, 1078); });
  c.fillStyle = "#EAB5DF"; c.font = `500 30px ${SANS}`;
  c.fillText(T("هل تستطيع أن تتفوّق على هذه النتيجة؟", "Can you beat this score?"), W / 2, 1218);
  c.fillStyle = "#9F9AA7"; c.font = `500 24px ${SANS}`;
  c.fillText(T("لبنى البصير ورتاج الحميد · جامعة القصيم · مقرّر ME 327", "Lubna Albusayr & Ritaj Alhumaid · Qassim University · ME 327"), W / 2, 1290);
  S.cardBlob = await new Promise(res => cv.toBlob(res, "image/png"));
  S.cardName = "SMARTMART_" + (name.replace(/[^\p{L}\p{N}]+/gu, "_") || "result") + ".png";
  const url = cv.toDataURL("image/png");
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [new File([S.cardBlob], S.cardName, { type: "image/png" })] }));
  out.innerHTML = `<img class="qz-cardimg" alt="">
    <div class="qz-sh-row">${canShare ? `<button class="qz-btn" data-act="share">${ico("share")}${T("شارك البطاقة", "Share the card")}</button>` : ""}
      <button class="qz-btn ghost" data-act="save">${ico("down")}${T("احفظ الصورة", "Save the image")}</button></div>
    <p class="qz-note qz-msg">${T("على الجوال يمكنك أيضًا الضغط مطوّلًا على الصورة لحفظها.", "On a phone you can also press and hold the image to save it.")}</p>`;
  out.querySelector("img").src = url;
  wire(S); SFX.good();
}
async function shareCard(S) {
  try { await navigator.share({ files: [new File([S.cardBlob], S.cardName, { type: "image/png" })],
    text: T("جرّبت اختبار الأحمال الحرارية في سمارت مارت.", "I took the SMARTMART thermal-load challenge.") }); } catch (e) {}
}
async function saveCard(S) {
  const msg = S.host.querySelector(".qz-msg");
  try {
    const D = root.claude && root.claude.use ? await root.claude.use("downloads") : null;
    if (D) { await D.save({ filename: S.cardName, data: S.cardBlob }); if (msg) msg.textContent = T("حُفظت الصورة.", "Image saved."); return; }
  } catch (e) { if (e && e.code === "declined") return; }
  try { const a = document.createElement("a"); a.href = URL.createObjectURL(S.cardBlob); a.download = S.cardName; document.body.appendChild(a); a.click(); a.remove(); }
  catch (e) { if (msg) msg.textContent = T("اضغط مطوّلًا على الصورة لحفظها.", "Press and hold the image to save it."); }
}

function relang(S) { if (S && !(S.stage === "end" && S.cardBlob)) render(S, true); }

root.QUIZ2 = { make, relang, facts, bank, SFX, confetti, ico, stars, mute: () => MUTE, setMute: v => { MUTE = v; } };
})(window);
