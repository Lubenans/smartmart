/* isotour.js — the tour on the cut-away model.
   The same model as the opening scene (storeSVG in index.html). Each chapter
   frames one part of the store, lights it, and states its number at the
   20:00 peak. Recorded narration, where it exists, sets the pace. */
const TOUR_VOICE={ar:[1,2,3,4,5,6,7,8,9].map(n=>"voice/ar/0"+n+".mp3"),en:[]};
/* English narration: spoken by the page's voice capability (a natural Claude
   voice), or by the device's own English voice when that is not available. */
const IT_EN=["This is a three-hundred-and-fifty square metre grocery in Al-Qassim, with a south front made entirely of glass: sixty square metres of it. Glass is the weakest point in the building envelope, so we put a one-and-a-half metre canopy over it. Its shadow keeps the sun from striking the glass directly.", "Every customer who opens the door lets in air at forty-two degrees. That air alone is more than eight thousand watts, over a quarter of the whole load, and the largest single source of heat in the shop. So we added a vestibule, two doors instead of one, which cuts the load by about five and a half kilowatts.", "At the peak hour, thirty-three people are inside the shop. Each one gives off body heat, and moisture with every breath. And the Saudi Building Code requires us to bring in outdoor air for them: two hundred and twenty-three litres every second.", "The roof stores the whole day's sun and releases it after sunset. That is why the peak does not come at noon, but at eight in the evening. And every watt that goes into a lamp comes out as heat, so we chose LED lighting, which cuts the lighting heat by thirty-five percent.", "This is the system: two units hidden in the ceiling of the sales floor, each with a main duct and branches over the aisles, and a third unit serving the store room and the office. Air leaves the coil at thirteen degrees and comes back at twenty-four.", "Here is what most people get wrong: an open refrigerated case does not heat the shop. It cools it. It pulls nearly five thousand watts out of the aisle air, and its condenser rejects that heat on the roof, outside the building. It helps the air conditioning instead of burdening it.", "Behind the wall is a zone with different conditions. The store room is sixty square metres, with lighter lighting, fewer people and a smaller load. It does not need to be as cool as the sales floor, so it has a zone of its own.", "We step into the office and the door closes. A small room of sixteen square metres, with one person seated at a computer and screens, and every watt the equipment uses becomes heat in the room. Because its load is different from the sales floor, it has its own diffuser and its own thermostat.", "Everything you have seen comes down to one number: twenty-five point six kilowatts, about seven point three tons of refrigeration, at eight in the evening on the twenty-first of July. That is about a third less than the original specification would have needed."];
const itCanSpeakEn=()=>!!((window.claude&&claude.use)||window.speechSynthesis);
const IT={k:0,playing:true,t:0,vb:null,vbFrom:null,vbTo:null,tw:1,voice:false,au:null,speaking:false,raf:null,fx:[],ppl:[],last:0};
const IT_HOLD=9;
const itP=(x,y,z)=>isoMaker(16.2,300,118)(x,14-y,z);
function glowP(s,P,pts,pf){
  const p=pts.map(q=>P(...q).join(",")).join(" ");
  el(s,"polygon",{points:p,fill:"none",stroke:"#F9EAB9","stroke-width":7,"stroke-opacity":.55,filter:`url(#${pf}Blur)`,"stroke-linejoin":"round"});
  el(s,"polygon",{points:p,fill:"none",stroke:"#FCF3D7","stroke-width":1.8,"stroke-linejoin":"round"});
}
function boxGlow(s,P,x0,y0,x1,y1,z0,z1,pf){
  glowP(s,P,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],pf);
  glowP(s,P,[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],pf);
  glowP(s,P,[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],pf);
}
const ITC=[
 {ar:"الواجهة",en:"The shopfront",reg:[-1,-2,21,2,0,3.6],layer:"light",
  hi:(s,P,pf)=>{glowP(s,P,[[0,0,0],[20,0,0],[20,0,3],[0,0,3]],pf);glowP(s,P,[[0,0,3.2],[20,0,3.2],[20,-1.5,3.2],[0,-1.5,3.2]],pf);},
  k_ar:"الزجاج والشمس الساعة ٢٠:٠٠",k_en:"Glass and sun at 20:00",
  val:(R,i)=>(R.env[i].glassSF+R.env[i].glassOF+R.env[i].solarSF+R.env[i].solarOF)/1000,
  s_ar:"٦٠ م² من الزجاج المزدوج منخفض الانبعاثية، تظلّله مظلة بعرض ١٫٥ م.",s_en:"60 m² of double low-e glass, shaded by a 1.5 m canopy."},
 {ar:"الباب",en:"The doorway",reg:[1.5,-4,9.5,3.5,0,3],layer:"light",fx:"door",
  hi:(s,P,pf)=>boxGlow(s,P,4,0,7,2,0,2.6,pf),
  k_ar:"الهواء الداخل من الباب",k_en:"Air coming in at the door",
  val:(R,i)=>(R.zones[0].hrs[i].inf_s+R.zones[0].hrs[i].inf_l)/1000,
  s_ar:"أكبر مصدر منفرد للحرارة. وغرفة المدخل وحدها توفّر ٥٫٤٥ كيلوواط.",s_en:"The largest single source of heat. The vestibule alone saves 5.45 kW."},
 {ar:"الممر",en:"The aisle",reg:[0,0,20,10,0,2],layer:"light",fx:"people",
  hi:(s,P,pf)=>glowP(s,P,[[0,0,.05],[20,0,.05],[20,10,.05],[0,10,.05]],pf),
  k_ar:"حرارة الناس في المحل",k_en:"Heat from the people",
  val:(R,i)=>R.zones.reduce((a,z)=>a+z.hrs[i].people_s+z.hrs[i].people_l,0)/1000,
  s_ar:"٣٣ شخصًا في الذروة، ويفرض الكود لهم ٢٢٣ لترًا في الثانية من الهواء الخارجي.",s_en:"33 people at the peak, and the code requires 223 litres per second of outdoor air for them."},
 {ar:"السقف والإضاءة",en:"Roof and lighting",reg:[0,0,25,14,0,5.4],layer:"light",fx:"roof",
  hi:(s,P,pf)=>{const z=5.0, pts=[[0,0,z],[25,0,z],[25,14,z],[0,14,z]];
    el(s,"polygon",{points:pts.map(q=>P(...q).join(",")).join(" "),fill:"rgba(249,214,143,.16)"});glowP(s,P,pts,pf);},
  k_ar:"حرارة السقف المخزّنة",k_en:"Stored heat from the roof",val:(R,i)=>R.env[i].roof/1000,
  s_ar:"يُطلق السقف حرارة النهار بعد المغرب، والإضاءة بالصمّامات الضوئية أقل حرارة بـ ٣٥٪.",s_en:"The roof releases the day's heat after sunset; LED lighting runs 35% cooler."},
 {ar:"نظام التكييف",en:"The system",reg:[0,1,22,14,0,4.4],layer:"hvac",fx:"air",
  hi:(s,P,pf)=>[[4.2,9.05,1.6,.8],[13.7,9.05,1.6,.8],[12.4,10.8,1.2,.6]].forEach(([x,y,w,d])=>boxGlow(s,P,x,y,x+w,y+d,2.85,3.45,pf)),
  k_ar:"هواء التغذية ← الراجع",k_en:"Supply → return air",valTxt:()=>"13 → 24 °C",
  s_ar:"وحدتان بسعة ٦٠ ألف BTU/h لصالة البيع، ووحدة بسعة ١٨ ألف للمخزن والمكتب.",s_en:"Two 60,000 BTU/h units for the sales floor and an 18,000 unit for the store room and office."},
 {ar:"الثلاجات المفتوحة",en:"The open cases",reg:[20.5,-.5,25.5,10.5,0,2.4],layer:"light",fx:"cases",
  hi:(s,P,pf)=>boxGlow(s,P,23.6,.1,24.9,9.95,0,1.9,pf),
  k_ar:"ما تسحبه الثلاجات من هواء المحل",k_en:"Heat the cases pull from the shop",
  val:(R,i)=>(R.zones[1].hrs[i].credit_s+R.zones[1].hrs[i].credit_l)/1000,
  s_ar:"حمل سالب: تبرّد المحل، ويطرد مكثّفها الحرارة على السطح خارج المبنى.",s_en:"A negative load: they cool the shop, and their condenser rejects the heat on the roof."},
 {ar:"المخزن",en:"The store room",reg:[0,10,15,14,0,3],layer:"light",
  hi:(s,P,pf)=>glowP(s,P,[[0,10,.05],[15,10,.05],[15,14,.05],[0,14,.05]],pf),
  k_ar:"حمل المخزن",k_en:"Store-room load",val:(R,i)=>R.zones[2].hrs[i].total/1000,
  s_ar:"٦٠ م² بإضاءة أخف وناس أقل، في منطقة خاصة به.",s_en:"60 m² with lighter lighting and fewer people, in a zone of its own."},
 {ar:"المكتب",en:"The office",reg:[14,9,20,15,0,3],layer:"light",
  hi:(s,P,pf)=>glowP(s,P,[[15,10,.05],[19,10,.05],[19,14,.05],[15,14,.05]],pf),
  k_ar:"حمل المكتب",k_en:"Office load",val:(R,i)=>R.zones[3].hrs[i].total/1000,
  s_ar:"١٦ م² بفتحة هواء ومنظّم حرارة خاصّين.",s_en:"16 m² with its own diffuser and thermostat."},
 {ar:"الحصيلة",en:"The result",reg:[-1,-2,26,15,0,4],layer:"zones",
  hi:(s,P,pf)=>glowP(s,P,[[0,0,.05],[25,0,.05],[25,14,.05],[0,14,.05]],pf),
  k_ar:"حمل التبريد الأقصى",k_en:"Peak cooling load",val:R=>R.peak.coil/1000,
  s_ar:"٧٫٣ أطنان تبريد، الساعة ٨ مساءً في ٢١ يوليو، أقل بنحو الثلث من المواصفة الأصلية.",s_en:"7.3 tons of refrigeration, at 8 pm on 21 July, about a third below the original specification."}];

function itFrame(c){
  const [x0,y0,x1,y1,z0,z1]=c.reg, pts=[];
  [x0,x1].forEach(x=>[y0,y1].forEach(y=>[z0,z1].forEach(z=>pts.push(itP(x,y,z)))));
  let a=Math.min(...pts.map(p=>p[0])),b=Math.max(...pts.map(p=>p[0])),t=Math.min(...pts.map(p=>p[1])),u=Math.max(...pts.map(p=>p[1]));
  const pad=26; a-=pad;b+=pad;t-=pad;u+=pad; let w=b-a,h=u-t; const ar=640/430;
  if(w/h>ar){const nh=w/ar;t-=(nh-h)/2;h=nh;}else{const nw=h*ar;a-=(nw-w)/2;w=nw;}
  return [a,t,w,h];
}
const itNum=n=>LANG==="ar"?String(n).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]):String(n);
const itHasVoice=()=>LANG==="en"?itCanSpeakEn():(TOUR_VOICE[LANG]&&TOUR_VOICE[LANG].length===ITC.length);

function drawIsoTour(){
  const host=$("#itTour"); if(!host) return;
  const ar=LANG==="ar"; host.setAttribute("dir",ar?"rtl":"ltr");
  if(IT.lang&&IT.lang!==LANG) itStopVoice(); IT.lang=LANG;
  const stars=Array.from({length:40},(_,k)=>`<circle cx="${(k*37.7)%100}%" cy="${(k*53.3)%40}%" r="${k%5?0.8:1.3}" fill="#FDF6E1" opacity="${.25+(k%4)*.15}"/>`).join("");
  host.innerHTML=`<div class="sky n"></div><svg class="stars" width="100%" height="100%">${stars}</svg>
    <div class="itbar"><div class="t" id="itT"></div><div class="c" id="itC"></div>
      <div class="ctl"><button id="itBack" aria-label="${L("السابق","Back")}">${ar?"›":"‹"}</button><button id="itPlay" aria-label="${L("تشغيل وإيقاف","Play and pause")}"></button><button id="itFwd" aria-label="${L("التالي","Next")}">${ar?"‹":"›"}</button>
      <button class="vo" id="itVo" aria-pressed="${IT.voice}" aria-label="${L("الشرح الصوتي","Narration")}"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18.2 6.5a7.6 7.6 0 0 1 0 11"/></svg></button></div></div>
    <div class="itscene" id="itScene"><svg id="itSvg" viewBox="0 0 640 430"></svg></div>
    <div class="itcard" id="itCard"></div>
    <div class="itprog"><i id="itProg"></i></div>
    <div class="itchaps" id="itChaps">${ITC.map((c,k)=>`<button data-k="${k}">${itNum(k+1)} · ${L(c.ar,c.en)}</button>`).join("")}</div>`;
  itGLAttach();
  $("#itVo").classList.toggle("ready",itHasVoice());
  if(!itHasVoice()){ IT.voice=false; itStopVoice(); }
  $("#itBack").onclick=()=>itGo(Math.max(0,IT.k-1));
  $("#itFwd").onclick=()=>itGo(Math.min(ITC.length-1,IT.k+1));
  $("#itPlay").onclick=()=>{
    IT.playing=!IT.playing;
    if(IT.playing&&IT.k===ITC.length-1&&IT.t>=IT_HOLD){ itGo(0); return; }
    if(IT.voice){
      if(LANG==="en"){ if(IT.playing) itSay(IT.k); else itStopVoice(); }
      else if(IT.au){ IT.playing?IT.au.play().catch(()=>{}):IT.au.pause(); }
    }
    itUI();
  };
  $("#itVo").onclick=()=>{
    IT.voice=!IT.voice; $("#itVo").setAttribute("aria-pressed",IT.voice);
    if(IT.voice){ IT.playing=true; IT.t=0; itSay(IT.k); }
    else itStopVoice();
    itUI();
  };
  host.querySelectorAll("#itChaps button").forEach(b=>b.onclick=()=>itGo(+b.dataset.k));
  itGo(IT.k,true);
  if(!IT.raf){ IT.last=performance.now(); IT.raf=requestAnimationFrame(itLoop); }
}
function itStopVoice(){
  if(IT.au) IT.au.pause();
  if(IT.tts){ try{IT.tts.stop();}catch(e){} }
  if(window.speechSynthesis) try{speechSynthesis.cancel();}catch(e){}
  IT.speaking=false;
}
function itSayEn(k){
  itStopVoice(); const text=IT_EN[k]; if(!text) return; IT.speaking=true; const my=IT.sayId=(IT.sayId||0)+1;
  const done=()=>{ if(IT.sayId===my) IT.speaking=false; };
  const device=()=>{
    if(!window.speechSynthesis){ done(); return; }
    const u=new SpeechSynthesisUtterance(text); u.lang="en-GB"; u.rate=0.98;
    const vs=speechSynthesis.getVoices(), pick=vs.find(v=>/en-(GB|US)/i.test(v.lang)&&/(Daniel|Samantha|Karen|Serena|Google UK|Natural|Premium|Enhanced)/i.test(v.name))||vs.find(v=>/^en/i.test(v.lang));
    if(pick) u.voice=pick;
    u.onend=done; u.onerror=done; speechSynthesis.speak(u);
  };
  const viaClaude=t=>{ if(window.AIR) AIR.duckFor(30000);
    t.speak(text,{voice:"rounded",language:"en",rate:1}).then(done).catch(e=>{ IT.tts=null; IT.noTts=true; if(IT.sayId===my) device(); }); };
  if(IT.tts){ viaClaude(IT.tts); return; }
  if(!IT.noTts&&window.claude&&claude.use){
    claude.use("tts").then(t=>{ if(IT.sayId!==my) return; if(t){ IT.tts=t; viaClaude(t); } else { IT.noTts=true; device(); } })
      .catch(()=>{ IT.noTts=true; if(IT.sayId===my) device(); });
    return;
  }
  device();
}
function itSay(k){
  if(!IT.voice) return;
  if(LANG==="en"){ itSayEn(k); return; }
  const f=TOUR_VOICE[LANG]&&TOUR_VOICE[LANG][k]; if(!f) return;
  if(!IT.au){ IT.au=new Audio(); IT.au.preload="auto"; IT.au.onended=()=>{ IT.speaking=false; }; }
  IT.au.src=f; IT.speaking=true; IT.au.play().catch(()=>{ IT.speaking=false; });
}
function itGo(k,instant){
  IT.k=k; IT.t=0;
  const prev=IT.k3, c=ITC[k], i=R.peak.h-1, s=$("#itSvg"); if(!s) return;
  if(IT.gl) itRoute(k,prev,instant);
  IT.k3=k;
  if(!IT.gl) storeSVG(s,{i,night:true,layer:c.layer,pf:"it",hi:(sv,P)=>c.hi(sv,P,"it")});
  if(!IT.gl){ IT.dyn=el(s,"g",{}); itFx(c.fx); }
  const to=itFrame(c); IT.vbFrom=(instant||!IT.vb)?to:IT.vb.slice(); IT.vbTo=to; IT.tw=instant?1:0;
  const card=$("#itCard"); card.classList.add("out");
  setTimeout(()=>{
    const v=c.valTxt?c.valTxt():c.val(R,i), N=x=>`<span dir="ltr" style="unicode-bidi:isolate">${x}</span>`;
    card.innerHTML=`<div class="k">${L(c.k_ar,c.k_en)}</div>
      <div class="v">${typeof v==="string"?N(v):N((v<0?"−":"")+fmt(Math.abs(v),1))+'<small dir="ltr">kW</small>'}</div>
      <div class="s">${L(c.s_ar,c.s_en)}</div>`;
    card.classList.remove("out");
  },instant?0:350);
  itUI(); itSay(k);
}
function itUI(){
  const c=ITC[IT.k]; if(!$("#itT")) return;
  $("#itT").textContent=L(c.ar,c.en);
  $("#itC").textContent=`${itNum(IT.k+1)} / ${itNum(ITC.length)}`;
  $("#itPlay").textContent=IT.playing?"❚❚":"▶";
  document.querySelectorAll("#itChaps button").forEach(b=>b.setAttribute("aria-current",+b.dataset.k===IT.k));
}
function itFx(kind){
  IT.kind=kind; IT.fx=[];
  const n={door:26,roof:40,air:60,cases:36}[kind]||0;
  for(let j=0;j<n;j++) IT.fx.push({u:Math.random(),j:Math.random()});
  if(!IT.ppl.length){
    const lanes=[1.5,4.45,7.45,9.4], np=Math.round(R.bld[R.peak.h-1].people);
    IT.ppl=Array.from({length:np},(_,j)=>({x:1+Math.random()*18,y:lanes[j%4]+(Math.random()-.5)*.5,d:Math.random()<.5?-1:1,sp:.25+Math.random()*.35}));
  }
}
function itLoop(now){
  const dt=Math.min(IT.gl?.15:.05,(now-IT.last)/1000); IT.last=now;
  const s=$("#itSvg");
  if(!inView("tour")&&IT.speaking) itStopVoice();          // leaving the tour silences it
  if(!inView("tour")||!s||!IT.vbTo){ IT.raf=requestAnimationFrame(itLoop); return; }
  const HOLD=IT.gl?Math.max(IT_HOLD,(IT.rt?IT.rt.D:0)+6.5):IT_HOLD;
  if(IT.gl){
    if(IT.playing||IT.t<0.01||(IT.rt&&IT.rt.u<1)) itCam(dt);
    itRender(dt);
    if(IT.playing){ IT.t+=dt;
      if(IT.t>=HOLD&&!(IT.voice&&IT.speaking)){ if(IT.k<ITC.length-1) itGo(IT.k+1); else { IT.playing=false; itUI(); } } }
    const pr=$("#itProg"); if(pr) pr.style.width=Math.min(100,(IT.k+Math.min(1,IT.t/HOLD))/ITC.length*100)+"%";
    IT.raf=requestAnimationFrame(itLoop); return;
  }
  if(IT.tw<1) IT.tw=Math.min(1,IT.tw+dt/1.6);
  const e=IT.tw<.5?4*IT.tw**3:1-Math.pow(-2*IT.tw+2,3)/2;
  IT.vb=IT.vbFrom.map((v,j)=>v+(IT.vbTo[j]-v)*e);
  s.setAttribute("viewBox",IT.vb.map(v=>v.toFixed(1)).join(" "));
  if(IT.playing){
    IT.t+=dt;
    if(IT.t>=IT_HOLD&&!(IT.voice&&IT.speaking)){
      if(IT.k<ITC.length-1) itGo(IT.k+1); else { IT.playing=false; itUI(); }
    }
  }
  const pr=$("#itProg"); if(pr) pr.style.width=Math.min(100,(IT.k+Math.min(1,IT.t/IT_HOLD))/ITC.length*100)+"%";
  const g=IT.dyn, P=itP;
  if(g){ clear(g);
    IT.ppl.forEach(p=>{
      if(IT.playing){ p.x+=p.d*p.sp*dt; if(p.x<1||p.x>19) p.d*=-1; }
      const a=P(p.x,p.y,0.15), b=P(p.x,p.y,1.2);
      el(g,"line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1]+2.2,stroke:"#F8E4A5","stroke-width":2.1,"stroke-linecap":"round",opacity:.85});
      el(g,"circle",{cx:b[0],cy:b[1],r:1.7,fill:"#FBF1D0",opacity:.95});
    });
    const DIF=[[2.5,8.95],[7.5,8.95],[2.5,5.95],[7.5,5.95],[2.5,3],[7.5,3],[12.5,5.95],[17,5.95],[12.5,3],[17,3],[21.5,5]];
    IT.fx.forEach(f=>{
      if(IT.playing) f.u=(f.u+dt*(IT.kind==="air"?.45:.32))%1;
      let p,c;
      if(IT.kind==="door"){ p=P(5.5+(f.j-.5)*1.8,-3+f.u*7,.4+f.j*1.6); c="#F8D284"; }
      else if(IT.kind==="roof"){ p=P(1+f.j*23,1+((f.j*7.3)%1)*12,5-f.u*2); c="#F7E19A"; }
      else if(IT.kind==="air"){ const D=DIF[Math.floor(f.j*DIF.length)]; p=P(D[0]+((f.j*13)%1-.5)*.8,D[1]+((f.j*7)%1-.5)*.8,3.4-f.u*3.1); c="#E69AD6"; }
      else if(IT.kind==="cases"){ p=P(20.5+f.u*3,.5+f.j*9,.4+((f.j*5)%1)*1.3); c="#E69AD6"; }
      if(p) el(g,"circle",{cx:p[0],cy:p[1],r:2,fill:c,opacity:Math.max(0,1-Math.abs(f.u-.5)*1.6).toFixed(2)});
    });
  }
  IT.raf=requestAnimationFrame(itLoop);
}

/* ── Inside the shop ─────────────────────────────────────────────────────────
   Where the browser has WebGL 2, the tour walks through the shop at eye level
   instead of framing the model from outside. It uses the same 3D scene as the
   free walk (walk.js + walk3.js). Each chapter has an arrival pose `a`, a pose
   `b` that the camera drifts to while the chapter is told, and `via`: the
   points it walks through to get there from the chapter before, so it goes
   through doorways and along aisles rather than through shelves and walls.
   Poses are [x, y, z, yaw, pitch]; yaw 0 faces into the shop (north). */
const PI2=Math.PI/2;
const IT3=[
 {a:[13.2,-10.8,1.75,-0.24,0.05], b:[11.2,-6.6,1.72,-0.17,0.04]},
 {via:[[8.2,-4.6],[5.2,-3.3]], a:[4.85,-2.5,1.66,0.08,-0.01], b:[4.85,-1.2,1.65,0.03,-0.02]},
 {via:[[4.85,0.6],[5.2,2.95],[2.25,3.05],[2.25,5.95]], a:[2.7,5.95,1.62,PI2,-0.03], b:[8.2,5.95,1.62,PI2+0.1,-0.02]},
 {via:[[9.4,5.95]], a:[10.2,5.95,1.6,PI2+0.25,0.36], b:[12.2,5.95,1.6,PI2-0.45,0.4]},
 {via:[[17.6,5.95],[17.6,8.9]], a:[16.4,8.9,1.62,-PI2-0.15,0.2], b:[12.6,8.9,1.62,-PI2+0.05,0.17], mode:"airflow"},
 {via:[[18.2,8.9]], a:[20.5,8.6,1.64,2.2,-0.07], b:[20.5,3.2,1.64,1.95,-0.08]},
 {via:[[19.4,2.8],[18.2,8.9],[7,8.9],[7,10.5]], a:[6.4,11.25,1.62,-1.3,-0.04], b:[3.6,11.2,1.62,-1.15,-0.05]},
 {via:[[6.9,11.1],[7,8.9],[17.6,8.9],[17.6,10.45]], a:[15.6,10.55,1.6,0.82,-0.06], b:[15.7,10.6,1.6,1.32,-0.05]},
 {via:[[17.6,10.4],[17.6,8.9]], a:[20.4,9.2,2.3,-2.05,-0.13], b:[21.0,9.4,2.75,-1.92,-0.17]}
];
const itShort=a=>{ while(a>Math.PI)a-=2*Math.PI; while(a<-Math.PI)a+=2*Math.PI; return a; };
const itEase=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;

function itGLAttach(){
  const sc=$("#itScene"); if(!sc) return;
  if(IT.gl===false||!window.WALK||!window.WALK3) { IT.gl=false; return; }
  if(!IT.glc){
    const g=document.createElement("canvas"); g.id="itGL";
    g.style.cssText="position:absolute;inset:0;width:100%;height:100%;display:block";
    const V=WALK.make(Object.assign(document.createElement("canvas"),{width:2,height:2}));
    let W3=null; try{ W3=WALK3.make(g,V); }catch(e){ console.warn("tour3d",e); }
    if(!W3){ IT.gl=false; return; }
    V.render=()=>{};
    const a=IT3[0].a; Object.assign(V.cam,{x:a[0],y:a[1],z:a[2],yaw:a[3],pitch:a[4]});
    IT.glc=g; IT.V=V; IT.W3=W3; IT.gl=true;
  }
  sc.appendChild(IT.glc);
  $("#itSvg").style.display="none";
  sc.classList.add("in3d");
}

/* the walk from where the camera stands to chapter k */
function itRoute(k,prev,instant){
  const C=IT3[k], V=IT.V, c=V.cam;
  V.mode=C.mode||"normal";
  if(!V.R||V.R!==R) WALK.setR(V,R,R.peak.h);
  const seq=prev===k-1&&!instant;
  if(!seq){                                  // a jump: cut, with a short fade
    if(!instant&&IT.glc){ IT.glc.style.transition="none"; IT.glc.style.opacity="0";
      requestAnimationFrame(()=>{ IT.glc.style.transition="opacity .55s"; IT.glc.style.opacity="1"; }); }
    Object.assign(c,{x:C.a[0],y:C.a[1],z:C.a[2],yaw:C.a[3],pitch:C.a[4]});
    IT.rt={pts:null,D:0,u:1,t:0,from:null,C};
    return;
  }
  let pts=[[c.x,c.y]].concat(C.via||[],[[C.a[0],C.a[1]]]);
  for(let it=0;it<3;it++){                    // round the corners
    const o=[pts[0]];
    for(let j=0;j<pts.length-1;j++){ const p=pts[j],q=pts[j+1];
      o.push([p[0]*.75+q[0]*.25,p[1]*.75+q[1]*.25],[p[0]*.25+q[0]*.75,p[1]*.25+q[1]*.75]); }
    o.push(pts[pts.length-1]); pts=o;
  }
  const L=[0]; for(let j=1;j<pts.length;j++) L.push(L[j-1]+Math.hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]));
  const len=L[L.length-1];
  IT.rt={pts,L,len,D:len<.05?0.9:Math.max(1.6,len/2.4+0.8),u:0,t:0,from:{z:c.z,yaw:c.yaw,pitch:c.pitch},C};
}
function itAt(rt,s){
  const L=rt.L,P=rt.pts; s=Math.max(0,Math.min(rt.len,s));
  let j=1; while(j<L.length-1&&L[j]<s) j++;
  const f=(s-L[j-1])/Math.max(1e-6,L[j]-L[j-1]);
  return [P[j-1][0]+(P[j][0]-P[j-1][0])*f, P[j-1][1]+(P[j][1]-P[j-1][1])*f];
}
function itCam(dt){
  const rt=IT.rt; if(!rt||!IT.V) return;
  const c=IT.V.cam, C=rt.C;
  if(rt.u<1&&rt.pts){
    rt.u=Math.min(1,rt.u+dt/rt.D);
    const e=itEase(rt.u), s=e*rt.len, p=itAt(rt,s);
    c.x=p[0]; c.y=p[1];
    const ah=itAt(rt,s+1.4), hd=Math.hypot(ah[0]-p[0],ah[1]-p[1]);
    const walkYaw=hd>0.05?Math.atan2(ah[0]-p[0],ah[1]-p[1]):C.a[3];
    const w=Math.max(0,Math.min(1,(rt.u-.62)/.38)), w0=Math.max(0,1-rt.u/.18);   // turn from where it looked, toward the chapter's view
    let y=rt.from.yaw+itShort(walkYaw-rt.from.yaw)*(1-w0);
    y=y+itShort(C.a[3]-y)*itEase(w);
    c.yaw=y;
    c.pitch=rt.from.pitch+(C.a[4]-rt.from.pitch)*itEase(rt.u);
    const bob=Math.sin(s*5.2)*0.02*Math.sin(Math.PI*rt.u);
    c.z=rt.from.z+(C.a[2]-rt.from.z)*itEase(rt.u)+bob;
    if(rt.u>=1) rt.t=0;
    return;
  }
  // the slow drift while the chapter is told
  rt.t+=dt; const u=itEase(Math.min(1,rt.t/Math.max(4,(IT_HOLD+4))));
  const A=C.a,B=C.b;
  c.x=A[0]+(B[0]-A[0])*u; c.y=A[1]+(B[1]-A[1])*u; c.z=A[2]+(B[2]-A[2])*u;
  c.yaw=A[3]+itShort(B[3]-A[3])*u; c.pitch=A[4]+(B[4]-A[4])*u;
}
function itRender(dt){
  const g=IT.glc, V=IT.V; if(!g||!V||!V.R) return;
  for(const p of V.people||[]){                // shoppers keep shopping
    if(p.length<5) continue;
    if(p[4]>0){ p[4]-=dt; continue; }
    const nx=p[0]+p[2]*p[3]*dt;
    if(Math.hypot(nx-V.cam.x,p[1]-V.cam.y)<0.8){ p[4]=0.8; continue; }
    p[0]=nx;
    if(p[0]>19.2){p[0]=19.2;p[2]=-1;p[4]=1+Math.random()*2;}
    if(p[0]<1.6){p[0]=1.6;p[2]=1;p[4]=1+Math.random()*2;}
    if(Math.random()<dt*0.06) p[4]=1.5+Math.random()*3;
  }
  const W3=IT.W3, now=performance.now(), ft=now-(W3.lastT||now); W3.lastT=now;
  if(ft>0&&ft<400){ W3.ft=(W3.ft||16)*0.9+ft*0.1;
    if(W3.ft>48&&W3.sc>0.6){W3.sc=Math.max(0.6,W3.sc*0.9);W3.ft=30;}
    else if(W3.ft<20&&W3.sc<1){W3.sc=Math.min(1,W3.sc*1.08);W3.ft=24;} }
  const dpr=Math.min(2,window.devicePixelRatio||1), cw=g.clientWidth||640, ch=g.clientHeight||430;
  if(!W3.sc) W3.sc=Math.max(0.6,Math.min(1,1500*1000/(cw*ch*dpr*dpr)));
  const gw=Math.max(2,Math.round(cw*dpr*W3.sc)), gh=Math.max(2,Math.round(ch*dpr*W3.sc));
  if(g.width!==gw||g.height!==gh){ g.width=gw; g.height=gh; }
  try{ WALK3.draw(W3,V,g); }catch(e){ console.warn(e); }
}
