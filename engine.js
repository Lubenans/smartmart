/* SMARTMART calculation engine — a direct port of SMARTMART_Calculations.xlsx.
   Every table and constant below is traceable to the workbook sheet named in the comment. */
(function (root) {
"use strict";

/* ── Tables sheet (transcribed from Pita, 4th ed., Ch. 6) ─────────────── */
const T = {
  CLTD_ROOF12: [31,28,25,22,20,17,15,14,14,16,18,22,26,31,36,40,43,45,45,44,42,40,37,34],
  CLTD_WD_N:   [15,13,12,10,9,7,6,6,6,6,6,7,8,10,12,13,15,17,18,19,19,19,18,16],
  CLTD_WD_E:   [19,17,15,13,11,9,8,9,12,17,22,27,30,32,33,33,32,32,31,30,28,26,24,22],
  CLTD_WD_S:   [19,17,15,13,11,9,8,7,6,6,7,9,12,16,20,24,27,29,29,29,27,26,24,22],
  CLTD_WD_W:   [31,27,24,21,18,15,13,11,10,9,9,9,10,11,14,18,24,30,36,40,41,40,38,34],
  CLTD_GLASS:  [1,0,-1,-2,-2,-2,-2,0,2,4,7,9,12,13,14,14,13,12,10,8,6,4,3,2],
  CLF_N_H: [.24,.21,.19,.18,.16,.43,.48,.51,.56,.61,.66,.71,.73,.74,.73,.71,.71,.62,.52,.42,.36,.32,.29,.26],
  CLF_E_H: [.08,.08,.07,.06,.06,.24,.40,.50,.53,.50,.41,.33,.30,.28,.26,.24,.22,.19,.16,.14,.13,.11,.10,.09],
  CLF_S_H: [.13,.12,.10,.09,.09,.11,.14,.17,.25,.36,.47,.55,.58,.56,.49,.41,.36,.30,.25,.21,.19,.17,.16,.14],
  CLF_W_H: [.14,.13,.12,.11,.10,.10,.11,.12,.13,.14,.15,.16,.21,.33,.45,.54,.58,.52,.33,.26,.22,.19,.18,.16]
};
/* Table 6.4 CLTD correction LM, July (May/Jul row), at 24°N and 32°N */
const LM24 = {N:1, E:0, S:-6, W:0, HOR:1};
const LM32 = {N:1, E:0, S:-3, W:0, HOR:1};
/* Table 6.6 maximum SHGF, July, at 24°N and 28°N — [N, E/W, S, HOR] */
const SHGF24 = {N:45, EW:213, S:46, HOR:278};
const SHGF28 = {N:41, EW:215, S:57, HOR:276};
/* Table 6.11 shade-line factor, south facade, at 24°N and 32°N (9am, noon, 3pm) */
const SLF24 = [4.35,3.57,4.35], SLF32 = [2.63,2.38,2.63];

/* ── Materials sheet (Pita Tables A.4 / A.5), R in IP units ───────────── */
const M = {
  F_OUT_S:{fix:0.25}, F_OUT_W:{fix:0.17}, F_IN_V:{fix:0.68}, F_IN_DN:{fix:0.92}, F_IN_UP:{fix:0.61},
  CPL:{per:0.20}, GPL:{per:0.18}, XPS:{per:5.00}, PUR:{per:6.25},
  CMU8:{fix:1.11}, LWB8:{fix:2.00}, CONC:{per:0.08}, MORT:{per:0.20}, BUR:{fix:0.33}
};
const R_SI = 0.1761;                       // 1 hr·ft²·F/BTU → m²K/W
const perMM = id => M[id].per * R_SI / 25.4;
const fixR  = id => M[id].fix * R_SI;
const ASM = {
  "WALL-A": [["CPL",20],["CMU8",null],["GPL",15]],
  "WALL-B": [["CPL",20],["XPS",50],["CMU8",null],["GPL",15]],
  "WALL-C": [["CPL",20],["XPS",100],["LWB8",null],["GPL",15]],
  "ROOF-A": [["BUR",null],["MORT",50],["CONC",200],["GPL",15]],
  "ROOF-B": [["BUR",null],["MORT",50],["XPS",75],["CONC",200],["GPL",15]],
  "ROOF-C": [["BUR",null],["MORT",50],["PUR",100],["CONC",200],["GPL",15]]
};
function assemblyU(code){
  let R = 0;
  for (const [id, mm] of ASM[code]) R += (mm === null) ? fixR(id) : perMM(id) * mm;
  const inside = code.startsWith("ROOF") ? fixR("F_IN_DN") : fixR("F_IN_V");
  return { R: R, Rtot: R + fixR("F_OUT_S") + inside, U: 1 / (R + fixR("F_OUT_S") + inside) };
}
/* Tables A.8 / A.7, summer U in IP → W/m²K */
const GLASS_U = {A:1.01, B:0.56, C:0.45};          // summer, Table A.8
const GLASS_UW= {A:1.10, B:0.60, C:0.48};          // winter, Table A.8
const DOOR_U  = {A:0.58, B:0.46, C:0.39};          // summer, Table A.7
const DOOR_UW = {A:0.59, B:0.47, C:0.40};          // winter, Table A.7
const IP2SI_U = 5.678;
/* SBC 601 Table 5.1, Climate Zone 1, non-residential */
const SBC = { wall:1.191, roof:0.357, glassU:2.89, glassSHGC:0.25, door:5.9 };

/* ── Design_Conditions sheet ──────────────────────────────────────────── */
const D = {
  to:46, RHo:0.15, tR:24, RHr:0.50, lat:26.3, DR:13.9, P:94,
  toW:5, tRW:21.1
};
const ps = t => 0.61094 * Math.exp(17.625 * t / (t + 243.04));
const W_of = (t, rh, P) => 1000 * 0.622 * (rh * ps(t)) / (P - rh * ps(t));
/* Wet-bulb from dry-bulb and humidity ratio, by bisection on the adiabatic
   saturation relation. Al-Qassim's air is dry enough that the wet-bulb
   depression is over 20 K, which is what makes indirect evaporative
   pre-cooling worth doing here and pointless on a humid coast. */
const wetBulb = (t, W, P) => {
  let lo = -15, hi = t;
  for (let k = 0; k < 50; k++) {
    const wb = (lo + hi) / 2, Ws = W_of(wb, 1, P) / 1000;
    const Wc = ((2501 - 2.326*wb) * Ws - 1.006 * (t - wb)) / (2501 + 1.86*t - 4.186*wb);
    if (Wc > W / 1000) hi = wb; else lo = wb;
  }
  return (lo + hi) / 2;
};

/* ── Default inputs (Internal_Inputs sheet) ───────────────────────────── */
const DEFAULTS = {
  envelope:"C", glazing:"C", orient:"S", canopy:1.5,
  peakCust:30, staff:6, stay:20,
  qsCust:250, qlCust:200, qsOff:245, qlOff:155,
  lpdSales:15.1, lpdStore:7.1, lpdOff:9.7, ledFactor:0.65, useLed:1, bf:1.0,
  pos:450, officeEq:150, pluginN:2, pluginW:600,
  caseLen:10, caseQ:1245, ambFrac:0.80, latFrac:0.25, creditUse:0.5,
  doorBase:900, doorSmart:550, useVestibule:1, useIEC:0, iecEff:0.65,
  rpSales:3.8, raSales:0.3, rpOff:2.5, raOff:0.3, raStore:0.3, dcv:1,
  duct:0.05, shgcC:0.25, scA:0.94, scB:0.81,
  tsSupply:13, adp:11.5, bypass:0.12, ezHeat:0.8,
  tariff:0.35, vat:0.15, discount:0.05, years:10, derate:0.85
};
const SCHED = {
  cust: [0,0,0,0,0,0,0,.2,.3,.4,.5,.5,.4,.3,.3,.4,.5,.6,.7,.9,1,1,.8,.5],
  open: [0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  lite: [.1,.1,.1,.1,.1,.1,.1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
};
/* Buraydah monthly climate, weatherandclimate.eu station 40405 */
const CLIMATE = [
  ["Jan",31,13.3,20.1],["Feb",28,15.9,23.3],["Mar",31,20.2,27.7],["Apr",30,25.6,33.3],
  ["May",31,31.3,39.2],["Jun",30,34.8,42.9],["Jul",31,35.8,43.9],["Aug",31,36.0,44.3],
  ["Sep",30,33.1,41.7],["Oct",31,27.5,36.0],["Nov",30,19.9,27.2],["Dec",31,15.0,21.9]
];

/* ── Zones (floor plan v1) ────────────────────────────────────────────── */
const ZONES = [
  {id:"Z1", name:"Sales + checkout", area:200, custFrac:0.8, staff:4, lpd:"sales",
   env:{roof:200/350, wallS:20/40, wallW:40/56, glassSF:1, solarSF:1}},
  {id:"Z2", name:"Refrigerated display", area:50, custFrac:0.2, staff:0, lpd:"sales",
   env:{roof:50/350, wallE:40/56, wallS:20/40}},
  {id:"Z3", name:"Storage / receiving", area:60, custFrac:0, staff:1, lpd:"store",
   env:{roof:60/350, wallN:51/89, wallW:16/56, door:1}},
  {id:"Z4", name:"Office", area:16, custFrac:0, staff:1, lpd:"off",
   env:{roof:16/350, wallN:14/89, glassOF:1, solarOF:1}}
];

/* ── The model ────────────────────────────────────────────────────────── */
function run(userIn){
  const I = Object.assign({}, DEFAULTS, userIn || {});
  const lerp = (a,b,f) => a + (b - a) * f;
  const fLat32 = (I.lat !== undefined ? I.lat : D.lat - 0 , (D.lat - 24) / 8);   // 24↔32
  const fLat28 = (D.lat - 24) / 4;                                              // 24↔28

  /* U-values */
  const wall = assemblyU("WALL-" + I.envelope), roof = assemblyU("ROOF-" + I.envelope);
  const Uglass = GLASS_U[I.glazing] * IP2SI_U, Udoor = DOOR_U[I.envelope] * IP2SI_U;
  const SC = I.glazing === "A" ? I.scA : I.glazing === "B" ? I.scB : I.shgcC / 0.87;

  /* psychrometrics */
  const Wo = W_of(D.to, D.RHo, D.P), Wr = W_of(D.tR, D.RHr, D.P);
  const dW = Wo - Wr;

  /* CLTD correction constant, °F */
  const tR_F = D.tR*1.8+32, to_F = D.to*1.8+32, DR_F = D.DR*1.8;
  const ta_F = to_F - DR_F/2;
  const CONST_F = (78 - tR_F) + (ta_F - 85);
  const LM = {}; for (const k in LM24) LM[k] = lerp(LM24[k], LM32[k], fLat32);
  const SHGF = {}; for (const k in SHGF24) SHGF[k] = lerp(SHGF24[k], SHGF28[k], fLat28);
  const SLF = Math.min(...SLF24.map((v,i) => lerp(v, SLF32[i], fLat32)));

  /* shaded fraction of the storefront (Table 6.11) */
  const Fs = Math.max(0, Math.min(1, (SLF * I.canopy - 0.3) / 3.0));

  /* areas, m² — orientation S is the base case; W rotates the building 90° */
  const S = I.orient === "S";
  const A = {
    roof: 350,
    wallN: S ? 25*4 - 2 - 9 : 14*4,
    wallE: S ? 14*4 : 25*4,
    wallS: S ? 25*4 - 60 : 14*4 - 2 - 9,
    wallW: S ? 14*4 : 25*4 - 60,
    glassSF: 60, glassOF: 2, door: 9
  };

  /* hourly outdoor dry-bulb: sinusoid, max at 16:00, mean = to − DR/2 */
  const toH = h => D.to - D.DR/2 + D.DR/2 * Math.cos(2*Math.PI*(h-16)/24);
  const dT  = h => toH(h) - D.tR;

  /* envelope, W, per hour */
  const K = 5/9, SOL = 3.155;
  const env = [];
  for (let h = 1; h <= 24; h++){
    const i = h - 1;
    const e = {
      roof:   roof.U * A.roof  * (T.CLTD_ROOF12[i] + LM.HOR + CONST_F) * K,
      wallN:  wall.U * A.wallN * (T.CLTD_WD_N[i]   + LM.N   + CONST_F) * K,
      wallE:  wall.U * A.wallE * (T.CLTD_WD_E[i]   + LM.E   + CONST_F) * K,
      wallS:  wall.U * A.wallS * (T.CLTD_WD_S[i]   + LM.S   + CONST_F) * K,
      wallW:  wall.U * A.wallW * (T.CLTD_WD_W[i]   + LM.W   + CONST_F) * K,
      glassSF: Uglass * A.glassSF * (T.CLTD_GLASS[i] + CONST_F) * K,
      glassOF: Uglass * A.glassOF * (T.CLTD_GLASS[i] + CONST_F) * K,
      door:    Udoor  * A.door    * (T.CLTD_GLASS[i] + CONST_F) * K
    };
    const shgfSF = S ? (Fs * SHGF.N + (1 - Fs) * SHGF.S) : SHGF.EW;
    const clfSF  = S ? T.CLF_S_H[i] : T.CLF_W_H[i];
    e.solarSF = shgfSF * clfSF * SOL * A.glassSF * SC;
    e.solarOF = SHGF.N * T.CLF_N_H[i] * SOL * A.glassOF * SC;
    env.push(e);
  }

  /* zones, W, per hour */
  const BTU2W = 0.29307;
  const lpdOf = z => z.lpd === "sales" ? I.lpdSales * (I.useLed ? I.ledFactor : 1)
                   : z.lpd === "store" ? I.lpdStore : I.lpdOff;
  const creditTotal = I.caseLen * I.caseQ * I.ambFrac * I.creditUse;
  const doorFt3 = I.useVestibule ? I.doorSmart : I.doorBase;

  const zones = ZONES.map(z => {
    const hrs = [];
    for (let h = 1; h <= 24; h++){
      const i = h - 1, e = env[i];
      let envelope = 0;
      for (const k in z.env) envelope += e[k] * z.env[k];
      const nCust = I.peakCust * z.custFrac * SCHED.cust[i];
      const qs = z.id === "Z4" ? I.qsOff : I.qsCust, ql = z.id === "Z4" ? I.qlOff : I.qlCust;
      const people_s = (nCust * I.qsCust + z.staff * SCHED.open[i] * qs) * BTU2W;
      const people_l = (nCust * I.qlCust + z.staff * SCHED.open[i] * ql) * BTU2W;
      const lights = lpdOf(z) * z.area * I.bf * SCHED.lite[i];
      const equip = z.id === "Z1" ? I.pos * SCHED.open[i] + I.pluginN * I.pluginW
                  : z.id === "Z4" ? I.officeEq * SCHED.open[i] : 0;
      const credit_s = z.id === "Z2" ? -creditTotal * (1 - I.latFrac) : 0;
      const credit_l = z.id === "Z2" ? -creditTotal * I.latFrac : 0;
      let infV = 0;
      if (z.id === "Z1") infV = I.peakCust * SCHED.cust[i] * 60 / I.stay * doorFt3 / 60 * 0.4719;
      const inf_s = 1.23 * infV * dT(h), inf_l = 3.01 * infV * dW;
      const sens = envelope + people_s + lights + equip + credit_s + inf_s;
      const lat  = people_l + inf_l + credit_l;
      hrs.push({h, envelope, people_s, people_l, lights, equip, credit_s, credit_l,
                infV, inf_s, inf_l, sens, lat, total: sens + lat});
    }
    const peak = hrs.reduce((a,b) => b.total > a.total ? b : a);
    return {id:z.id, name:z.name, area:z.area, hrs, peak};
  });

  /* building + coil */
  const bld = [];
  for (let h = 1; h <= 24; h++){
    const i = h - 1;
    const sens = zones.reduce((s,z) => s + z.hrs[i].sens, 0);
    const lat  = zones.reduce((s,z) => s + z.hrs[i].lat, 0);
    const people = I.peakCust * SCHED.cust[i] + I.staff * SCHED.open[i];
    const Pz = I.dcv ? people : (I.peakCust + I.staff);
    const Vbz = (I.rpSales * Pz + I.raSales * 250 + I.raOff * 16 + I.raStore * 60) * SCHED.open[i];
    /* Indirect evaporative pre-cooling: the outdoor air is cooled sensibly
       toward its own wet-bulb before it reaches the coil. Indirect, so no
       moisture is added and the latent load is untouched. It can never do
       better than bringing the outdoor air down to room temperature, so the
       saving is capped there. */
    const toNow = toH(h);
    let tOA = toNow;
    if (I.useIEC) {
      const wb = wetBulb(toNow, Wo, D.P);
      tOA = Math.max(D.tR, toNow - I.iecEff * (toNow - wb));
    }
    const vent_s = 1.23 * Vbz * (tOA - D.tR), vent_l = 3.01 * Vbz * dW;
    const duct = I.duct * sens;
    bld.push({h, sens, lat, btcl: sens + lat, people, Vbz, vent_s, vent_l, duct,
              coil: sens + lat + vent_s + vent_l + duct, to: toH(h)});
  }
  const peak = bld.reduce((a,b) => b.coil > a.coil ? b : a);
  const peakZ = zones.map(z => z.hrs[peak.h - 1]);

  /* psychrometric check at the peak hour */
  const RSCL = peak.sens, RLCL = peak.lat;
  const V = RSCL / (1.23 * (D.tR - I.tsSupply));
  const Wadp = W_of(I.adp, 1, D.P);
  const Wsupply = Wadp + I.bypass * (Wr - Wadp);
  const supplyRH = (Wsupply/1000 * D.P / (0.622 + Wsupply/1000)) / ps(I.tsSupply);
  const roomW = Wsupply + RLCL / (3.01 * V);
  const roomRH = (roomW/1000 * D.P / (0.622 + roomW/1000)) / ps(D.tR);
  const RSHR = RSCL / (RSCL + RLCL);

  /* heating load (Chapter 3) */
  const wallW_U = 1 / (wall.R + fixR("F_OUT_W") + fixR("F_IN_V"));
  const roofW_U = 1 / (roof.R + fixR("F_OUT_W") + fixR("F_IN_UP"));
  const TDw = D.tRW - D.toW;
  const infW = I.peakCust * 60 / I.stay * doorFt3 / 60 * 0.4719;
  const VbzW = I.rpSales * (I.peakCust + I.staff) + I.raSales*250 + I.raOff*16 + I.raStore*60;
  const heatItems = [
    ["Roof", roofW_U * (350-24) * TDw],
    ["External walls", 1/(wall.R+fixR("F_OUT_W")+fixR("F_IN_V")) * (65+40+40+56) * TDw],
    ["Glazing", GLASS_UW[I.glazing]*IP2SI_U * 62 * TDw],
    ["Receiving door", DOOR_UW[I.envelope]*IP2SI_U * 9 * TDw],
    ["Slab edge", 0.48*1.731 * 68 * TDw],
    ["Door infiltration", 1.23 * infW * TDw],
    ["Ventilation", 1.23 * VbzW / I.ezHeat * TDw],   // Ez = 0.8: warm air from the ceiling, ASHRAE 62.1 Table 6-2
    ["Open-case credit", creditTotal * (1 - I.latFrac)]
  ];
  const heatSub = heatItems.reduce((s,x) => s + x[1], 0);
  const heating = heatSub * 1.15;

  /* annual energy — monthly balance point (Annual_Energy sheet) */
  const custAvg = SCHED.cust.slice(7).reduce((a,b)=>a+b,0) / 17;
  const avgPeople = I.peakCust * custAvg + I.staff;
  const gain = (avgPeople * (I.qsCust + I.qlCust) * BTU2W
             + (I.lpdSales*250*(I.useLed?I.ledFactor:1) + I.lpdStore*60 + I.lpdOff*16)
             + (I.pos + I.officeEq + I.pluginN*I.pluginW)
             + env.slice(7).reduce((s,e)=>s+e.solarSF+e.solarOF,0)/17
             - creditTotal) / 1000;
  const UA = (wall.U*(A.wallN+A.wallE+A.wallS+A.wallW) + roof.U*A.roof
            + Uglass*(A.glassSF+A.glassOF) + Udoor*A.door) / 1000;
  const Vvent = (I.dcv ? I.rpSales*avgPeople : I.rpSales*(I.peakCust+I.staff))
              + I.raSales*250 + I.raOff*16 + I.raStore*60;
  const Vinf = I.peakCust * custAvg * 60 / I.stay * doorFt3 / 60 * 0.4719;
  /* With indirect evaporative pre-cooling the outdoor air reaches the coil at
     its pre-cooled temperature, so its share of the balance-point coefficient
     shrinks. The factor is worked out month by month from that month's own
     operating temperature and wet-bulb, not assumed. */
  const iecFactor = (Top) => {
    if (!I.useIEC) return 1;
    const wb = wetBulb(Top, Wo, D.P);
    const tOA = Math.max(D.tR, Top - I.iecEff * (Top - wb));
    const dTo = Top - D.tR;
    return dTo <= 0 ? 1 : Math.max(0, (tOA - D.tR) / dTo);
  };
  const Bof = (Top) => UA + 1.23 * (Vvent * iecFactor(Top) + Vinf) / 1000;
  let annualCool = 0, annualHeat = 0;
  const months = CLIMATE.map(([m,days,mean,max]) => {
    const Top = (mean + max) / 2;
    const Bcoef = Bof(Top);
    const c = Math.max(0, gain + Bcoef * (Top - D.tR));
    const hh = Math.max(0, Bcoef * (D.tRW - Top) - gain);
    annualCool += c * 17 * days; annualHeat += hh * 17 * days;
    return {m, days, Top, cool:c, heat:hh};
  });

  return {
    inputs:I, U:{wall:wall.U, roof:roof.U, glass:Uglass, door:Udoor, wallR:wall.R, roofR:roof.R,
                 wallRtot:wall.Rtot, roofRtot:roof.Rtot, SC, SBC},
    psy:{Wo, Wr, dW, SLF, Fs, LM, SHGF, CONST_F},
    areas:A, env, zones, bld, peak, peakZ,
    coil:{RSCL, RLCL, RSHR, V, CFM:V*2.119, Wsupply, supplyRH, roomW, roomRH, Wadp},
    heating:{items:heatItems, subtotal:heatSub, total:heating,
             reclaim:{evap:I.caseLen*I.caseQ, cop:2.5,
                      reject:I.caseLen*I.caseQ*(1+1/2.5),
                      recovered:I.caseLen*I.caseQ*(1+1/2.5)*0.5}},
    annual:{months, cool:annualCool, heat:annualHeat, gain, Bcoef:Bof(D.to), UA}
  };
}

root.SMARTMART = {run, DEFAULTS, SCHED, ZONES, T, SBC, CLIMATE, assemblyU, ps, W_of, DESIGN:D,
  ASM, MAT:M, R_SI, GLASS_U, DOOR_U, IP2SI_U};
})(typeof module !== "undefined" ? module.exports : (window.SM = {}));
