/* ============================================================================
   SMARTMART — THE JOURNEY OF ONE PARCEL OF AIR
   One breath of air followed all the way round: out of the coil, down a
   diffuser, across the aisle picking up everybody's heat, into the return,
   mixed with hot outdoor air, back through the coil where its moisture drips
   out. The same parameter drives the parcel in the room AND the dot on the
   psychrometric chart, so Chapter 7's four state points stop being letters on
   a chart and become one thing moving.

   Every state point comes from the engine's own coil solution.
   ========================================================================== */
(function (root) {
"use strict";

const NS = "http://www.w3.org/2000/svg";
function el(p,n,a){const e=document.createElementNS(NS,n);if(a)for(const k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e;}
function tx(p,x,y,t,a){const e=el(p,"text",Object.assign({x,y},a||{}));e.textContent=t;return e;}
function clear(n){while(n.firstChild)n.removeChild(n.firstChild);}
const fmt=(v,d=0)=>Number(v).toLocaleString("en",{minimumFractionDigits:d,maximumFractionDigits:d});

const C={ink:"#120F18",dim:"#523E69",rule:"#AFAAB6",fill:"#D1CFD3",paper:"#FBF0CB",
  card:"#FCF3D6",cold:"#4F2276",warm:"#EA7406",slab:"#C7C4CB",glass:"#EDB8E3"};

/* ── the four state points, straight out of the engine ───────────────────── */
function states(R){
  const SMx=root.SM.SMARTMART, i=R.peak.h-1, c=R.coil;
  const D=SMx.DESIGN, I=SMx.DEFAULTS;
  const tr=D.tR;                                      // room dry bulb, 24 °C
  const ts=I.tsSupply;                                // supply dry bulb, a design input
  const to=R.bld[i].to, Wo=R.psy.Wo;
  const oaf=Math.min(1,R.peak.Vbz/c.V);               // outdoor-air fraction by volume
  const tm=tr+(to-tr)*oaf, Wm=c.roomW+(Wo-c.roomW)*oaf;
  return {
    S  :{t:ts,     W:c.Wsupply, ar:"هواء بارد يخرج من الملف", en:"COLD AIR LEAVING THE COIL",
         note_ar:"يخرج الهواء من الملف باردًا شبه مشبع بالرطوبة، ويسري في المجرى إلى الفتحات.",
         note_en:"Air leaves the coil cold and almost saturated, and travels along the duct to the diffusers."},
    R  :{t:tr,     W:c.roomW,   ar:"يسخن في الممر", en:"WARMING UP IN THE AISLE",
         note_ar:"يسحب حرارة الناس والإضاءة والجدران فترتفع حرارته إلى درجة الغرفة، وترتفع رطوبته قليلًا من أنفاس الناس.",
         note_en:"It picks up the heat of the people, the lights and the walls and rises to room temperature; its moisture creeps up from people's breath."},
    M  :{t:tm,     W:Wm,        ar:"يختلط بهواء خارجي", en:"MIXED WITH OUTDOOR AIR",
         note_ar:"عند الوحدة يختلط الهواء الراجع بهواء خارجي حار، وهنا تقفز الحرارة والرطوبة فجأة.",
         note_en:"At the unit the return air is mixed with hot outdoor air, and both its temperature and its moisture jump."},
    A  :{t:I.adp,  W:c.Wadp,    ar:"يمر على الملف ويتكثف منه ماء", en:"THROUGH THE COIL, WATER DRIPS OUT",
         note_ar:"يلامس الملف البارد فتنخفض حرارته إلى نقطة الندى، ويتكثّف جزء من رطوبته ماءً يُصرَّف إلى الخارج.",
         note_en:"Against the cold coil it falls to the apparatus dew point, and part of its moisture condenses out as water and drains away."},
    O  :{t:to,     W:Wo},
    oaf
  };
}

/* ── keyframes: one parameter drives the room AND the chart ──────────────── */
const KEY=[[0,"S"],[0.30,"S"],[0.56,"R"],[0.70,"R"],[0.80,"M"],[0.93,"A"],[1,"S"]];
function stateAt(S,t){
  for(let k=1;k<KEY.length;k++){
    if(t<=KEY[k][0]){
      const a=S[KEY[k-1][1]], b=S[KEY[k][1]];
      const f=(t-KEY[k-1][0])/((KEY[k][0]-KEY[k-1][0])||1);
      return {t:a.t+(b.t-a.t)*f, W:a.W+(b.W-a.W)*f, key:KEY[k][1], f};
    }
  }
  return {t:S.S.t,W:S.S.W,key:"S",f:0};
}
/* which caption is showing */
function legAt(t){ return t<0.30?"S" : t<0.70?"R" : t<0.86?"M" : "A"; }

/* ── the room loop ───────────────────────────────────────────────────────── */
const LW=520, LH=360;
/* the floor leg sweeps through the aisle at head height, dipping past each
   shopper — that dip is where the parcel actually collects their heat */
const LOOP=[[432,96],[180,96],[180,150],[150,150],[150,232],
            [196,250],[240,232],[286,250],[332,232],[378,250],[414,234],
            [432,224],[440,200],[440,150],[466,150],[466,96],[432,96]];
function path(pts){
  const len=[0];let L=0;
  for(let i=1;i<pts.length;i++){L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);len.push(L);}
  return {L,at(t){const d=(t-Math.floor(t))*L;let i=1;while(i<len.length-1&&len[i]<d)i++;
    const f=(d-len[i-1])/((len[i]-len[i-1])||1);
    return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f, pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f];}};
}
const TRACK=path(LOOP);

function room(g,S){
  clear(g);
  el(g,"rect",{x:0,y:0,width:LW,height:LH,fill:C.paper});
  // shell
  el(g,"rect",{x:60,y:70,width:400,height:14,fill:C.slab,stroke:C.ink,"stroke-width":1});
  el(g,"rect",{x:60,y:300,width:400,height:12,fill:C.slab,stroke:C.ink,"stroke-width":1});
  el(g,"rect",{x:60,y:84,width:12,height:216,fill:C.glass,stroke:C.ink,"stroke-width":1});
  el(g,"rect",{x:448,y:70,width:12,height:242,fill:C.slab,stroke:C.ink,"stroke-width":1});
  // the unit, with the coil drawn inside it
  el(g,"rect",{x:418,y:60,width:64,height:52,fill:"#261F32",stroke:C.ink,"stroke-width":1});
  for(let k=0;k<4;k++) el(g,"line",{x1:426+k*8,y1:66,x2:426+k*8,y2:106,stroke:C.cold,"stroke-width":2.4});
  tx(g,450,52,"الملف",{"text-anchor":"middle","font-size":10.5,fill:C.ink,"font-family":"var(--sans)"});
  tx(g,450,42,"COIL",{"text-anchor":"middle","font-size":7.5,fill:C.rule,"letter-spacing":"0.11em"});
  // outdoor air joining
  el(g,"line",{x1:LW-6,y1:132,x2:470,y2:132,stroke:C.warm,"stroke-width":2.4});
  el(g,"polygon",{points:"470,132 480,127 480,137",fill:C.warm});
  tx(g,LW-10,122,"هواء خارجي",{"text-anchor":"end","font-size":9.5,fill:C.warm,"font-family":"var(--sans)"});
  // duct and diffuser
  el(g,"rect",{x:176,y:90,width:258,height:12,fill:C.fill,stroke:C.ink,"stroke-width":.9});
  el(g,"polygon",{points:"138,102 168,102 162,118 144,118",fill:C.fill,stroke:C.ink,"stroke-width":.9});
  tx(g,153,132,"فتحة",{"text-anchor":"middle","font-size":9,fill:C.dim,"font-family":"var(--sans)"});
  // return grille
  el(g,"rect",{x:424,y:214,width:30,height:30,fill:"none",stroke:C.ink,"stroke-width":.9});
  for(let k=0;k<3;k++) el(g,"line",{x1:429+k*9,y1:214,x2:429+k*9,y2:244,stroke:C.rule,"stroke-width":1.3});
  tx(g,439,258,"راجع",{"text-anchor":"middle","font-size":9,fill:C.dim,"font-family":"var(--sans)"});
  // shoppers in the aisle the parcel sweeps through (no shelves here: this
  // panel is about the air path, and racks would only sit across it)
  [196,286,378].forEach(x=>{
    el(g,"circle",{cx:x,cy:264,r:6,fill:C.ink});
    el(g,"path",{d:`M ${x},${264+6} L ${x},${286} M ${x},${286} L ${x-6},${300} M ${x},${286} L ${x+6},${300}`,
      stroke:C.ink,"stroke-width":3.6,"stroke-linecap":"round",fill:"none"});});
  // the path itself, faint
  el(g,"polyline",{points:LOOP.map(p=>p.join(",")).join(" "),fill:"none",stroke:C.rule,
    "stroke-width":1.4,"stroke-dasharray":"3 4"});
  void S;
}

/* ── psychrometric chart ─────────────────────────────────────────────────── */
const PW=520, PH=360, PL=46, PR=22, PT=18, PB=40;
const T0=8, T1=46, W0=0, W1=22;
const PX=t=>PL+(t-T0)/(T1-T0)*(PW-PL-PR);
const PY=w=>PH-PB-(w-W0)/(W1-W0)*(PH-PT-PB);

function chart(g,S){
  clear(g);
  el(g,"rect",{x:0,y:0,width:PW,height:PH,fill:C.card});
  const SM=root.SM.SMARTMART;
  // saturation and RH curves, computed, not traced
  [1,.8,.6,.4,.2].forEach(rh=>{
    const pts=[];
    for(let t=T0;t<=T1;t+=1){const w=SM.W_of(t,rh,SM.DESIGN.P); if(w<=W1+1) pts.push([PX(t),PY(Math.min(w,W1))]);}
    el(g,"polyline",{points:pts.map(p=>p.join(",")).join(" "),fill:"none",
      stroke:rh===1?C.ink:C.rule,"stroke-width":rh===1?1.6:.8});
    const te=pts.length?T0+(pts.length-1):T1;
    if(rh<1&&pts.length) tx(g,pts[pts.length-1][0]-3,pts[pts.length-1][1]-4,
      Math.round(rh*100)+"%",{"text-anchor":"end","font-size":8,fill:C.rule});
    void te;
  });
  // axes
  el(g,"line",{x1:PL,y1:PH-PB,x2:PW-PR,y2:PH-PB,stroke:C.ink,"stroke-width":1});
  el(g,"line",{x1:PL,y1:PT,x2:PL,y2:PH-PB,stroke:C.ink,"stroke-width":1});
  for(let t=10;t<=45;t+=5){
    el(g,"line",{x1:PX(t),y1:PH-PB,x2:PX(t),y2:PH-PB+4,stroke:C.ink,"stroke-width":.8});
    tx(g,PX(t),PH-PB+15,String(t),{"text-anchor":"middle","font-size":9,fill:C.dim});}
  for(let w=0;w<=20;w+=5){
    el(g,"line",{x1:PL-4,y1:PY(w),x2:PL,y2:PY(w),stroke:C.ink,"stroke-width":.8});
    tx(g,PL-7,PY(w)+3,String(w),{"text-anchor":"end","font-size":9,fill:C.dim});}
  tx(g,(PL+PW-PR)/2,PH-8,"درجة الحرارة · DRY-BULB °C",
    {"text-anchor":"middle","font-size":9,fill:C.dim,"letter-spacing":"0.08em"});
  tx(g,PL-6,PT-5,"g/kg",{"text-anchor":"end","font-size":9,fill:C.dim});
  // the process line S → R → M → A → S
  const ring=["S","R","M","A","S"].map(k=>[PX(S[k].t),PY(S[k].W)]);
  el(g,"polyline",{points:ring.map(p=>p.join(",")).join(" "),fill:"none",stroke:C.dim,
    "stroke-width":1.2,"stroke-dasharray":"5 4"});
  el(g,"circle",{cx:PX(S.O.t),cy:PY(S.O.W),r:4,fill:C.warm});
  tx(g,PX(S.O.t)-8,PY(S.O.W)+4,"O",{"text-anchor":"end","font-size":12,fill:C.ink,"font-family":"var(--disp)"});
  [["S",-9,-8],["R",9,-8],["M",9,14],["A",-9,14]].forEach(([k,dx,dy])=>{
    el(g,"circle",{cx:PX(S[k].t),cy:PY(S[k].W),r:4,fill:C.ink});
    tx(g,PX(S[k].t)+dx,PY(S[k].W)+dy,k,{"text-anchor":dx<0?"end":"start","font-size":12,
      fill:C.ink,"font-family":"var(--disp)","paint-order":"stroke",stroke:C.card,"stroke-width":3});});
}

/* ── build / update / tick ───────────────────────────────────────────────── */
function make(roomSvg,chartSvg){
  clear(roomSvg); clear(chartSvg);
  roomSvg.setAttribute("viewBox",`0 0 ${LW} ${LH}`);
  chartSvg.setAttribute("viewBox",`0 0 ${PW} ${PH}`);
  const V={
    gRoom:el(roomSvg,"g"), gParcel:el(roomSvg,"g"),
    gChart:el(chartSvg,"g"), gDot:el(chartSvg,"g"),
    t:0, S:null, playing:true
  };
  return V;
}

function update(V,R){
  V.S=states(R);
  room(V.gRoom,V.S);
  chart(V.gChart,V.S);
  clear(V.gParcel); clear(V.gDot);
  V.parcel=el(V.gParcel,"circle",{r:9,fill:C.cold,stroke:C.ink,"stroke-width":1});
  V.trail=[];
  for(let k=0;k<7;k++) V.trail.push(el(V.gParcel,"circle",{r:4.4,fill:C.cold,opacity:.26}));
  V.drop=el(V.gParcel,"circle",{r:3,fill:C.cold,opacity:0});
  V.dot=el(V.gDot,"circle",{r:7,fill:C.cold,stroke:C.ink,"stroke-width":1.2});
  return V.S;
}

/* parcel colour by its own temperature, cold blue to warm orange */
function colAt(t){
  const f=Math.max(0,Math.min(1,(t-10)/26));
  const a=[10,126,155], b=[201,116,27];
  return `rgb(${a.map((v,k)=>Math.round(v+(b[k]-v)*f)).join(",")})`;
}

function tick(V,dt){
  if(!V.S||!V.parcel) return null;
  if(V.playing) V.t=(V.t+dt*0.085)%1;
  const p=TRACK.at(V.t), s=stateAt(V.S,V.t), col=colAt(s.t);
  V.parcel.setAttribute("cx",p[0]); V.parcel.setAttribute("cy",p[1]);
  V.parcel.setAttribute("fill",col);
  V.trail.forEach((e,k)=>{const q=TRACK.at(V.t-(k+1)*0.008);
    e.setAttribute("cx",q[0]); e.setAttribute("cy",q[1]);
    e.setAttribute("fill",colAt(stateAt(V.S,(V.t-(k+1)*0.008+1)%1).t));});
  V.dot.setAttribute("cx",PX(s.t)); V.dot.setAttribute("cy",PY(s.W));
  V.dot.setAttribute("fill",col);
  /* water leaving the air at the coil: only while it is actually condensing */
  if(V.t>0.86&&V.t<0.97){
    const f=(V.t-0.86)/0.11;
    V.drop.setAttribute("opacity",0.9-f*0.6);
    V.drop.setAttribute("cx",452); V.drop.setAttribute("cy",112+f*26);
  } else V.drop.setAttribute("opacity",0);
  return {leg:legAt(V.t), t:s.t, W:s.W};
}

root.JOURNEY={make,update,tick,states};

})(window);
