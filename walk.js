/* ============================================================================
   SMARTMART — WALK INSIDE THE SHOP
   A first-person walkthrough of the real 25 × 14 × 4 m building, rendered with
   a hand-written perspective camera on a 2-D canvas. No 3-D library: this
   session has no network, so everything here — projection, near-plane
   clipping, depth sorting, billboards — is written out.

   The world is the project's own geometry: the 20 m storefront, the entrance
   and its vestibule, the gondola runs, the five open cases along the east
   wall, the storage room and the office behind their partitions. Every number
   that appears, and the number of shoppers standing in it, comes from the same
   verified engine as the rest of the application.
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


const W = 25, D = 14, H = 4;                 // the building, in metres
const NEAR = 0.18;                           // near plane, metres

const PAL = {
  floor:"#D3D7DD", roof:"#284777", officeCeil:"#F1EADF", wallN:"#E6E2DA", wallE:"#E6E2DA",
  wallS:"#E6E2DA", wallW:"#E6E2DA", partition:"#EDE6DB", glass:"#BADAEE",
  door:"#A1CBE8", case:"#88B9DD", caseLit:"#2D4F81", shelf:"#C5CBD5",
  shelfTop:"#DADBDD", duct:"#F6CBAA", diff:"#F7F2E9", desk:"#EA9358",
  lamp:"#FBF8F3", sign:"#466EA0", cart:"#A2AEC1", till:"#203964", wire:"#C9D0DB", tyre:"#1B2233", grip:"#E07A3A", wcFloor:"#E9ECEF", wcDoor:"#D9D2C5", wcSign:"#2E6E8E", wcTile:"#F3F5F7", porcelain:"#FBFBFA", seat:"#F0F0EE", chrome:"#C8CED6", mirror:"#BFD3E2", frame:"#4A5262", pavement:"#9C978F", asphalt:"#2B2F37", lane:"#E9E4DA", streetLamp:"#FFE3B8", carBody:"#B33A2E", carGlass:"#1E2733", tail:"#E0402F", townWall:"#C9B79C", winLit:"#FFD9A0", winDark:"#3A4253",
  duct2:"#A0CBE7", ductEnd:"#75A4CD", diff2:"#F9F5EE", vane:"#557FB0",
  ahu:"#1F3762", fan:"#172747", grille:"#C3C9D3", pipe:"#919FB5",
  coldair:"#4B75A8", caseTrim:"#C9CED7", iec:"#82B3D8", damper:"#AE3B1F", duct3:"#9DA9BD",
  lumBody:"#AFB9C8", lumCap:"#7D8DA7", lampDim:"#F7CEAF", glow:"#F7CFB0",
  rackUp:"#3A5F92", roller:"#99A6BA", wallIn:"#CED2D9", rackBeam:"#D36C30", carton:"#E78D51", cartonTop:"#F0A672",
  officeDoor:"#E48446", screen:"#99C7E6", paper:"#F9F4ED", mug:"#D56442",
  lampShade:"#E68A4D", chair:"#566989", monBack:"#6B7D9A", safe:"#2E4F81", visitor:"#557FB0", printer:"#CFD3DA",
  blind:"#ECE6DB", board:"#FAF7F2", clock:"#F7F2E9", calTop:"#AE3B1F",
  cctvA:"#3F5378", cctvB:"#687A98", pot:"#C96129", leaf:"#466EA0", rug:"#8B99B0",
  ink:"#0E1930", dim:"#3E5277", sky:"#ECE5DA", warm:"#BF5A25", cold:"#2A4A7B"
};
/* groceries: muted packaging colours, enough variety to read as a shop */
const GOODS = ["#D05C3A","#DD7738","#4C76A9","#4A74A7","#D56442","#E68A4D",
               "#677996","#C25C25","#EFA36D","#D25F3D","#E27E3F","#4870A3"];
let SEED = 20261201;
const rnd = () => (SEED = (SEED*1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

/* ── world building blocks ───────────────────────────────────────────────── */
const LIGHT = (()=>{const v=[0.34,-0.28,0.90],L=Math.hypot(...v);return v.map(x=>x/L);})();
function quad(out, p, surf, col, alpha) {
  /* tone comes from the face's own normal, so flat colours still read as a
     room: a ceiling cannot look the same as the wall it meets */
  const u=[p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2]];
  const w=[p[2][0]-p[0][0],p[2][1]-p[0][1],p[2][2]-p[0][2]];
  let n=[u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]];
  const L=Math.hypot(...n)||1; n=n.map(x=>x/L);
  const d=Math.abs(n[0]*LIGHT[0]+n[1]*LIGHT[1]+n[2]*LIGHT[2]);
  out.push({ p, surf, col, alpha, n, c:[(p[0][0]+p[2][0])/2,(p[0][1]+p[2][1])/2,(p[0][2]+p[2][2])/2], tone: -0.30 + 0.42*d });
}

/* an axis-aligned box: five faces (the underside is never visible) */
function box(out, x0, y0, z0, x1, y1, z1, surf, topSurf, skip) {
  /* Every box face gets its true outward normal and is marked solid, so only
     these are back-face culled. The winding alone gave the north and west
     faces inward normals, so they were culled exactly when you looked at them
     and boxes read as hollow shells. A box with a face skipped is open, so
     none of its faces may be culled. */
  const s = skip || "", open = s.length > 0;
  const f = (pts, sf, n) => { quad(out, pts, sf);
    const q = out[out.length-1]; q.n = n; q.solid = !open; };
  if (!s.includes("T")) f([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]], topSurf || surf, [0,0,1]);
  if (!s.includes("s")) f([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]], surf, [0,-1,0]);
  if (!s.includes("n")) f([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]], surf, [0,1,0]);
  if (!s.includes("w")) f([[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]], surf, [-1,0,0]);
  if (!s.includes("e")) f([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]], surf, [1,0,0]);
}

function buildWorld() {
  const F = [];
  /* floor, roof and outer walls stop at the store room: it has its own,
     dimmer surfaces, and a shop-sized plane sorted nearer would cover them */
  quad(F, [[0,0,0],[W,0,0],[W,10,0],[0,10,0]], "floor"); F[F.length-1].only = "out";
  quad(F, [[15,10,0],[W,10,0],[W,D,0],[15,D,0]], "floor"); F[F.length-1].only = "out";
  quad(F, [[0,0,H],[W,0,H],[W,10,H],[0,10,H]], "roof"); F[F.length-1].only = "out";
  quad(F, [[15,10,H],[W,10,H],[W,D,H],[15,D,H]], "roof"); F[F.length-1].only = "out";
  quad(F, [[0,10,H],[15,10,H],[15,D,H],[0,D,H]], "roof"); F[F.length-1].above = 1;   // seen only from outside

  // south face: 20 m of storefront with the entrance in it, then solid wall
  quad(F, [[0,0,0],[4,0,0],[4,0,H],[0,0,H]], "glass");
  quad(F, [[7,0,0],[20,0,0],[20,0,H],[7,0,H]], "glass");
  quad(F, [[4,0,2.1],[7,0,2.1],[7,0,H],[4,0,H]], "glass");
  quad(F, [[4,0,0],[7,0,0],[7,0,2.1],[4,0,2.1]], "door");
  box(F, 3.88, -0.06, 0, 4.12, 0.06, 2.22, "till");          // door frame posts
  box(F, 6.88, -0.06, 0, 7.12, 0.06, 2.22, "till");
  box(F, 3.88, -0.06, 2.10, 7.12, 0.06, 2.22, "till");       // and its lintel
  box(F, 5.38, -0.05, 0, 5.62, 0.05, 2.10, "till");          // the meeting stile
  quad(F, [[20,0,0],[W,0,0],[W,0,H],[20,0,H]], "wallS");

  quad(F, [[W,0,0],[W,D,0],[W,D,H],[W,0,H]], "wallE");
  quad(F, [[15,D,0],[W,D,0],[W,D,H],[15,D,H]], "wallN"); F[F.length-1].only = "out";
  quad(F, [[0,0,0],[0,10,0],[0,10,H],[0,0,H]], "wallW");
  quad(F, [[16,D,1.2],[18,D,1.2],[18,D,2.2],[16,D,2.2]], "glass"); F[F.length-1].only = "out";   // office window

  // partitions, with doorways left open
  quad(F, [[0,10,0],[6,10,0],[6,10,H],[0,10,H]], "partition");
  quad(F, [[8,10,0],[15,10,0],[15,10,H],[8,10,H]], "partition");
  quad(F, [[6,10,2.1],[8,10,2.1],[8,10,H],[6,10,H]], "partition");
  quad(F, [[15,10,0],[17,10,0],[17,10,H],[15,10,H]], "partition");
  quad(F, [[18.2,10,0],[19,10,0],[19,10,H],[18.2,10,H]], "partition");
  quad(F, [[17,10,2.1],[18.2,10,2.1],[18.2,10,H],[17,10,H]], "partition");
  quad(F, [[19,10,0],[21,10,0],[21,10,H],[19,10,H]], "partition");
  quad(F, [[22,10,0],[W,10,0],[W,10,H],[22,10,H]], "partition");
  quad(F, [[21,10,2.1],[22,10,2.1],[22,10,H],[21,10,H]], "partition");
  quad(F, [[22,10,0],[22,D,0],[22,D,H],[22,10,H]], "partition");              // WC | plant room
  quad(F, [[15,10,0],[15,D,0],[15,D,H],[15,10,H]], "partition");
  quad(F, [[19,10,0],[19,D,0],[19,D,H],[19,10,H]], "partition");

  /* the WC (12 m², not conditioned, so outside the load calculation):
     tiled floor and walls, a WC pan with its cistern, a basin and mirror */
  quad(F, [[19,10,0.004],[22,10,0.004],[22,D,0.004],[19,D,0.004]], "wcFloor");
  quad(F, [[19,10,3.995],[22,10,3.995],[22,D,3.995],[19,D,3.995]], "roof");
  [[[19.01,10,0],[19.01,D,0],[19.01,D,1.5],[19.01,10,1.5]],
   [[21.99,10,0],[21.99,D,0],[21.99,D,1.5],[21.99,10,1.5]],
   [[19,D-0.01,0],[22,D-0.01,0],[22,D-0.01,1.5],[19,D-0.01,1.5]],
   [[19,10.01,0],[21,10.01,0],[21,10.01,1.5],[19,10.01,1.5]]].forEach(q => quad(F, q, "wcTile"));
  box(F, 19.45, 13.05, 0, 19.95, 13.62, 0.40, "porcelain");                 // pan
  box(F, 19.42, 13.02, 0.40, 19.98, 13.62, 0.43, "seat");                   // seat
  box(F, 19.35, 13.62, 0.40, 20.05, 13.94, 0.82, "porcelain");              // cistern
  box(F, 19.62, 13.70, 0.82, 19.78, 13.78, 0.84, "chrome");                 // flush button
  box(F, 20.85, 13.98-0.45, 0.78, 21.5, 13.98, 0.90, "porcelain");           // basin
  box(F, 21.08, 13.70, 0, 21.27, 13.9, 0.78, "porcelain");                  // pedestal
  box(F, 21.14, 13.86, 0.90, 21.2, 13.92, 1.02, "chrome");                  // tap
  quad(F, [[20.9,13.97,1.15],[21.45,13.97,1.15],[21.45,13.97,1.85],[20.9,13.97,1.85]], "mirror");
  box(F, 20.2, 13.9, 1.1, 20.5, 13.98, 1.4, "chrome");                       // paper holder
  // its door: frame, and the leaf standing open against the wall, as on A-101
  box(F, 20.94, 9.9, 0, 21.0, 10.1, 2.12, "frame"); box(F, 22.0, 9.9, 0, 22.06, 10.1, 2.12, "frame");
  box(F, 20.94, 9.9, 2.06, 22.06, 10.1, 2.12, "frame");
  box(F, 21.0, 10.1, 0.02, 21.05, 11.05, 2.06, "wcDoor");
  box(F, 21.05, 10.95, 0.95, 21.1, 10.99, 1.05, "chrome");                     // handle
  box(F, 21.25, 9.885, 2.25, 21.75, 9.9, 2.75, "wcSign");                      // the sign over the door

  /* storefront frames: aluminium mullions, a transom and a base rail, so
     the glass reads as glass rather than an opening */
  for (let x = 0; x <= 20.01; x += 2) {
    if (x > 3.5 && x < 7.5) continue;
    box(F, x-0.04, -0.07, 0, x+0.04, 0.05, H, "frame");
  }
  [[0,3.9],[7.1,20]].forEach(([a0,a1]) => {
    box(F, a0, -0.07, 0, a1, 0.05, 0.10, "frame");                             // base rail
    box(F, a0, -0.07, 2.62, a1, 0.05, 2.70, "frame");                          // transom
  });
  box(F, 0, -0.07, H-0.08, 20, 0.05, H, "frame");                              // head
  /* the street outside: pavement, road with its markings, lamp posts,
     parked cars and the lit windows of the buildings opposite */
  quad(F, [[-30,-3,0.005],[55,-3,0.005],[55,-0.02,0.005],[-30,-0.02,0.005]], "pavement");
  quad(F, [[-30,-14,0.0],[55,-14,0.0],[55,-3,0.0],[-30,-3,0.0]], "asphalt");
  for (let x = -26; x < 55; x += 4) quad(F, [[x,-8.6,0.006],[x+2,-8.6,0.006],[x+2,-8.4,0.006],[x,-8.4,0.006]], "lane");
  quad(F, [[-30,-17,0.005],[55,-17,0.005],[55,-14,0.005],[-30,-14,0.005]], "pavement");
  for (let x = -12; x < 40; x += 9) {
    box(F, x-0.06, -2.66, 0, x+0.06, -2.54, 6.0, "frame");                      // post
    box(F, x-0.06, -3.4, 5.9, x+0.06, -2.54, 6.0, "frame");                     // arm
    box(F, x-0.18, -3.5, 5.78, x+0.18, -3.2, 5.9, "streetLamp");                // lantern
  }
  [[-6,-4.6,"#B33A2E"],[11,-4.6,"#E9E4DA"],[16.5,-4.6,"#2E4F81"],[24,-4.6,"#3A3F4A"],[13,-11.2,"#C9CFD8"]].forEach(([x,y,c]) => {
    box(F, x, y-0.9, 0.25, x+4.3, y+0.9, 0.95, "carBody", "carBody"); F[F.length-1].col = c;
    for (let k = F.length-6; k < F.length; k++) F[k].col = c;
    box(F, x+1.1, y-0.8, 0.95, x+3.2, y+0.8, 1.45, "carGlass");
    [[x+0.8,y-0.92],[x+3.4,y-0.92],[x+0.8,y+0.72],[x+3.4,y+0.72]].forEach(([wx,wy]) => box(F, wx-0.33, wy, 0, wx+0.33, wy+0.2, 0.62, "tyre"));
    box(F, x+4.28, y-0.8, 0.6, x+4.32, y-0.5, 0.75, "tail"); box(F, x+4.28, y+0.5, 0.6, x+4.32, y+0.8, 0.75, "tail");
  });
  [[-28,-30,7],[-14,-24,9],[-2,-26,6.5],[10,-27,8],[22,-24,10],[34,-28,7]].forEach(([x,y,h], k) => {
    box(F, x, y, 0, x+11, y+6.5, h, "townWall", "townWall");
    for (let fl = 1.2; fl < h - 1; fl += 2.6) for (let wx = x+1; wx < x+10.2; wx += 2.2) {
      const lit = ((k*7 + Math.round(fl*3) + Math.round(wx*5)) % 3) !== 0;
      quad(F, [[wx,y+6.52,fl],[wx+1.2,y+6.52,fl],[wx+1.2,y+6.52,fl+1.3],[wx,y+6.52,fl+1.3]], lit ? "winLit" : "winDark");
    }
  });

  // vestibule, glazed, inside the entrance
  quad(F, [[4,2,0],[7,2,0],[7,2,2.1],[4,2,2.1]], "glass");
  quad(F, [[4,0,0],[4,2,0],[4,2,2.1],[4,0,2.1]], "glass");
  quad(F, [[7,0,0],[7,2,0],[7,2,2.1],[7,0,2.1]], "glass");

  /* Five open vertical display cases. Built as a real cabinet: a carcass with
     a lit back, a front frame of mullions and rails, shelves set back from the
     opening, and stock standing on them. The earlier version was an open box
     with bare planks in it, which is what it looked like. */
  for (let k = 0; k < 5; k++) {
    const y0 = k*2 + 0.06, y1 = y0 + 1.88;
    box(F, 23.60, y0, 0, 24.90, y1, 1.90, "case", "case", "w");    // carcass
    quad(F, [[24.84,y0,0.05],[24.84,y1,0.05],[24.84,y1,1.84],[24.84,y0,1.84]], "caseLit");
    box(F, 23.56, y0, 0, 23.68, y1, 0.30, "caseTrim");                  // kick rail
    box(F, 23.56, y0, 1.78, 23.68, y1, 1.90, "caseTrim");               // head rail
    box(F, 23.56, y0, 0, 23.68, y0+0.09, 1.90, "caseTrim");             // mullions
    box(F, 23.56, y1-0.09, 0, 23.68, y1, 1.90, "caseTrim");
    for (let z = 0.34; z < 1.76; z += 0.36) {
      /* the board is split where the stock stands: the front strip sorts nearer
         than the goods and the back strip farther, so the painter draws them in
         the right order whichever shelf you look at */
      box(F, 23.78, y0+0.10, z, 24.10, y1-0.10, z+0.045, "shelfTop");
      box(F, 24.10, y0+0.10, z, 24.84, y1-0.10, z+0.045, "shelfTop");
      let y = y0 + 0.14, seed = 991 + k*37 + Math.round(z*100);
      while (y < y1 - 0.26) {                                       // stock on the shelf
        seed = (seed*1103515245 + 12345) & 0x7fffffff;
        const w = 0.10 + (seed % 9)/100, hgt = 0.17 + (seed % 7)/100;
        box(F, 24.10, y, z+0.045, 24.10 + 0.22, y + w, z + 0.045 + hgt,
            "prod", "prod");
        F[F.length-5].col = GOODS[seed % GOODS.length];
        F[F.length-4].col = GOODS[seed % GOODS.length];
        F[F.length-3].col = GOODS[seed % GOODS.length];
        F[F.length-2].col = GOODS[seed % GOODS.length];
        F[F.length-1].col = GOODS[seed % GOODS.length];
        y += w + 0.035;
      }
    }
  }
  // gondola runs and checkouts
  [[4.0,4.9],[7.0,7.9]].forEach(([a,b]) => {
    box(F, 3, a, 0, 17, b, 1.6, "shelf", "shelfTop");
    [0.52, 1.06].forEach(z => {            // shelf bands on both long faces
      box(F, 3, a-0.04, z, 17, a, z+0.07, "shelfTop");
      box(F, 3, b, z, 17, b+0.04, z+0.07, "shelfTop");
    });
  });
  // two checkout runs, with the entrance path left open between them
  box(F, 1, 1.4, 0, 3.6, 2.0, 1.0, "shelf", "shelfTop");
  box(F, 7.4, 1.4, 0, 11.5, 2.0, 1.0, "shelf", "shelfTop");
  /* ── THE OFFICE ─────────────────────────────────────────────────────────
     A room of its own. Everything built here is tagged, and once you are
     inside the door closes behind you and nothing outside the room is drawn:
     you are in a 16 m² office, not looking through it at the shop. */
  const o0 = F.length;
  const only = (k, tag) => { for (let i = k; i < F.length; i++) F[i].only = tag; };
  // its own floor, ceiling and north wall, so no shop-sized plane is sorted here
  let k = F.length;
  quad(F, [[15,10,0],[19,10,0],[19,14,0],[15,14,0]], "floor");
  quad(F, [[15,10,H],[19,10,H],[19,14,H],[15,14,H]], "officeCeil");
  quad(F, [[15,14,0],[16,14,0],[16,14,H],[15,14,H]], "wallN");
  quad(F, [[18,14,0],[19,14,0],[19,14,H],[18,14,H]], "wallN");
  quad(F, [[16,14,0],[18,14,0],[18,14,1.2],[16,14,1.2]], "wallN");
  quad(F, [[16,14,2.2],[18,14,2.2],[18,14,H],[16,14,H]], "wallN");
  // the door, shut behind you
  quad(F, [[17,10.03,0],[18.2,10.03,0],[18.2,10.03,2.1],[17,10.03,2.1]], "officeDoor");
  box(F, 17.98, 10.04, 1.00, 18.10, 10.09, 1.05, "pipe");               // handle
  only(k, "in");
  // seen from the shop, the same door stands open against the wall
  k = F.length;
  quad(F, [[17.02,10,0],[17.02,11.18,0],[17.02,11.18,2.1],[17.02,10,2.1]], "officeDoor");
  only(k, "out");

  // the desk and what is on it
  box(F, 15.9, 11.0, 0.70, 18.1, 12.1, 0.78, "desk");                    // top
  box(F, 16.0, 11.1, 0, 16.2, 12.0, 0.70, "desk");                       // legs
  box(F, 17.8, 11.1, 0, 18.0, 12.0, 0.70, "desk");
  box(F, 16.25, 11.08, 0.10, 17.75, 11.12, 0.66, "desk");                // modesty panel
  box(F, 17.30, 11.18, 0.86, 17.92, 11.22, 1.24, "monBack", "monBack");   // monitor, seen from behind
  box(F, 17.57, 11.22, 0.78, 17.65, 11.30, 0.86, "cart");                // its stand
  box(F, 17.50, 11.20, 0.78, 17.72, 11.42, 0.795, "cart");
  box(F, 17.20, 11.55, 0.78, 17.85, 11.78, 0.80, "diff2");               // keyboard
  box(F, 17.92, 11.60, 0.78, 18.0, 11.72, 0.81, "diff2");                // mouse
  box(F, 16.35, 11.40, 0.78, 16.77, 11.72, 0.795, "paper");              // papers
  box(F, 16.37, 11.44, 0.795, 16.75, 11.70, 0.80, "paper");
  box(F, 16.98, 11.62, 0.78, 17.05, 11.69, 0.87, "mug");                 // a mug
  box(F, 17.98, 11.90, 0.78, 18.03, 11.95, 1.10, "pipe");                // desk lamp stem
  box(F, 17.90, 11.82, 1.08, 18.08, 11.98, 1.13, "lampShade");          // and head
  box(F, 17.6, 11.2, 0, 18.0, 11.65, 0.48, "safe");                      // the safe, under it
  box(F, 17.88, 11.38, 0.20, 17.90, 11.48, 0.30, "pipe");                // its dial
  // the chair behind the desk, and one for a visitor
  box(F, 16.6, 12.3, 0.40, 17.3, 12.95, 0.47, "chair");
  box(F, 16.6, 12.9, 0.47, 17.3, 13.0, 1.10, "chair");
  box(F, 16.92, 12.55, 0, 16.98, 12.65, 0.40, "pipe");
  box(F, 18.15, 10.55, 0.42, 18.70, 11.05, 0.48, "visitor");
  box(F, 18.62, 10.55, 0.48, 18.70, 11.05, 0.92, "visitor");
  [[18.17,10.57],[18.62,10.57],[18.17,10.97],[18.62,10.97]].forEach(([x,y]) =>
    box(F, x, y, 0, x+0.05, y+0.05, 0.42, "pipe"));
  // filing cabinet with a printer on it
  box(F, 15.3, 13.3, 0, 16.1, 13.9, 1.35, "shelf", "shelfTop");
  [0.40,0.82].forEach(z => box(F, 16.10, 13.32, z, 16.12, 13.88, z+0.05, "cart"));
  box(F, 15.38, 13.40, 1.35, 16.02, 13.86, 1.58, "printer");
  box(F, 15.48, 13.38, 1.48, 15.92, 13.40, 1.51, "ahu");
  // a low credenza under the window, box files standing on it
  box(F, 16.05, 13.50, 0, 17.95, 13.95, 0.74, "shelf", "shelfTop");
  [16.55, 17.45].forEach(x => box(F, x, 13.48, 0, x+0.02, 13.50, 0.74, "cart"));
  { let x = 16.12, seed = 4211;
    while (x < 17.85) { seed = (seed*1103515245 + 12345) & 0x7fffffff;
      const w = 0.07 + (seed % 6)/100;
      box(F, x, 13.60, 0.74, x+w, 13.88, 0.98 - (seed%4)/100, "prod");
      for (let j = F.length-5; j < F.length; j++) F[j].col = GOODS[seed % GOODS.length];
      x += w + 0.012; } }
  // blinds drawn across the window
  for (let z = 1.22; z < 2.17; z += 0.11)
    quad(F, [[16,13.93,z],[18,13.93,z],[18,13.90,z+0.085],[16,13.90,z+0.085]], "blind");
  box(F, 15.96, 13.86, 2.18, 18.04, 13.98, 2.26, "cart");                // head rail
  // whiteboard on the west wall, with the load curve sketched on it
  box(F, 15.0, 11.0, 1.15, 15.04, 13.0, 2.25, "cart");
  quad(F, [[15.045,11.04,1.19],[15.045,12.96,1.19],[15.045,12.96,2.21],[15.045,11.04,2.21]], "board");
  // the clock and a calendar
  const clk = [];
  for (let j = 0; j < 14; j++) { const a = j/14*6.2832;
    clk.push([18.97, 12.6 + Math.cos(a)*0.19, 2.75 + Math.sin(a)*0.19]); }
  quad(F, clk, "clock"); F[F.length-1].c = [18.97, 12.6, 2.75];
  quad(F, [[18.97,11.6,1.55],[18.97,12.05,1.55],[18.97,12.05,2.15],[18.97,11.6,2.15]], "paper");
  quad(F, [[18.965,11.6,2.02],[18.965,12.05,2.02],[18.965,12.05,2.15],[18.965,11.6,2.15]], "calTop");
  // camera monitor on the east wall
  box(F, 18.90, 12.95, 1.55, 18.98, 13.75, 2.05, "ahu");
  [[0,0],[1,0],[0,1],[1,1]].forEach(([u,v]) => {
    const y = 12.99 + u*0.37, z = 1.59 + v*0.23;
    quad(F, [[18.895,y,z],[18.895,y+0.35,z],[18.895,y+0.35,z+0.21],[18.895,y,z+0.21]],
         u+v === 1 ? "cctvA" : "cctvB"); });
  // the zone's own thermostat beside the door
  box(F, 18.93, 10.45, 1.42, 18.98, 10.60, 1.55, "diff2");
  quad(F, [[18.925,10.48,1.47],[18.925,10.57,1.47],[18.925,10.57,1.52],[18.925,10.48,1.52]], "screen");
  // a plant in the corner and a bin
  box(F, 18.45, 13.45, 0, 18.85, 13.85, 0.38, "pot");
  box(F, 18.52, 13.52, 0.38, 18.78, 13.78, 0.95, "leaf");
  box(F, 18.40, 13.58, 0.72, 18.60, 13.72, 1.15, "leaf");
  box(F, 18.68, 13.48, 0.80, 18.88, 13.62, 1.22, "leaf");
  box(F, 15.3, 12.0, 0, 15.65, 12.35, 0.45, "cart");
  // a rug under the desk
  quad(F, [[15.8,11.7,0.006],[18.4,11.7,0.006],[18.4,13.3,0.006],[15.8,13.3,0.006]], "rug");
  // the ceiling: a light panel, a supply diffuser with its cold cone, a return
  box(F, 16.25, 11.45, 3.90, 17.75, 12.55, 3.99, "lumBody");
  quad(F, [[16.32,11.52,3.895],[17.68,11.52,3.895],[17.68,12.48,3.895],[16.32,12.48,3.895]], "lamp");
  box(F, 15.35, 13.0, 3.95, 15.95, 13.6, 3.99, "grille");
  for (let j = 0; j < 5; j++)
    box(F, 15.38, 13.04+j*0.11, 3.92, 15.92, 13.08+j*0.11, 3.95, "vane");
  void o0;

  // the receiving door in the north wall: a roller shutter, 2.4 m
  quad(F, [[11.5,13.98,0],[14.5,13.98,0],[14.5,13.98,3.0],[11.5,13.98,3.0]], "roller");
  for (let z = 0.2; z < 3.0; z += 0.2)
    quad(F, [[11.5,13.97,z],[14.5,13.97,z],[14.5,13.97,z+0.025],[11.5,13.97,z+0.025]], "rackUp");
  // its walls as seen from inside, so they take the dimmer light as well
  quad(F, [[0.13,10.10,0],[6,10.10,0],[6,10.10,4],[0.13,10.10,4]], "wallIn");
  quad(F, [[8,10.10,0],[14.93,10.10,0],[14.93,10.10,4],[8,10.10,4]], "wallIn");
  quad(F, [[6,10.10,2.2],[8,10.10,2.2],[8,10.10,4],[6,10.10,4]], "wallIn");
  quad(F, [[14.90,10.10,0],[14.90,13.93,0],[14.90,13.93,4],[14.90,10.10,4]], "wallIn");
  quad(F, [[0.06,10.10,0],[0.06,13.93,0],[0.06,13.93,4],[0.06,10.10,4]], "wallIn");
  quad(F, [[0.13,13.93,0],[11.5,13.93,0],[11.5,13.93,4],[0.13,13.93,4]], "wallIn");
  quad(F, [[14.5,13.93,0],[14.90,13.93,0],[14.90,13.93,4],[14.5,13.93,4]], "wallIn");
  quad(F, [[11.5,13.93,3.0],[14.5,13.93,3.0],[14.5,13.93,4],[11.5,13.93,4]], "wallIn");
  // the store room's own floor and ceiling, so they take its dimmer light
  quad(F, [[0,10,0.004],[15,10,0.004],[15,14,0.004],[0,14,0.004]], "floor");
  quad(F, [[0,10,3.995],[15,10,3.995],[15,14,3.995],[0,14,3.995]], "roof");
  /* store-room pallet racking: uprights, beams, and cartons on three levels,
     drawn as open steel rather than one grey block */
  for (let x = 1; x <= 11.01; x += 2) {
    box(F, x-0.04, 12.42, 0, x+0.04, 12.5, 2.2, "rackUp");
    box(F, x-0.04, 13.30, 0, x+0.04, 13.38, 2.2, "rackUp");
  }
  [0.12, 0.92, 1.72].forEach(z => {
    box(F, 1, 12.38, z, 11, 12.44, z+0.09, "rackBeam");
    box(F, 1, 13.36, z, 11, 13.42, z+0.09, "rackBeam");
    let seed = 913 + z*100;
    for (let x = 1.1; x < 10.8; ) {
      seed = (seed*1103515245 + 12345) & 0x7fffffff;
      const w = 0.45 + (seed % 30)/100, h = 0.35 + (seed % 25)/100;
      if (seed % 7 !== 0)
        box(F, x, 12.52, z+0.09, Math.min(x+w, 10.9), 13.28, z+0.09+h, "carton", "cartonTop");
      x += w + 0.06;
    }
  });
  /* ── the things that make it a shop rather than a room ─────────────────
     Shelf goods are single quads facing the aisle, grouped into blocks of one
     colour, which reads as rows of packaging without thousands of faces. */
  const goodsRow = (x0, x1, y, z, faceY) => {
    let x = x0 + 0.12;
    while (x < x1 - 0.25) {
      const w = 0.20 + rnd()*0.26, h = 0.21 + rnd()*0.09;
      const c = GOODS[Math.floor(rnd()*GOODS.length)];
      const xe = Math.min(x + w, x1 - 0.10);
      quad(F, [[x,faceY,z],[xe,faceY,z],[xe,faceY,z+h],[x,faceY,z+h]], "prod", c);
      x = xe + 0.035;
    }
    void y;
  };
  [[4.0,4.9],[7.0,7.9]].forEach(([a,b]) =>
    [0.14,0.58,1.12].forEach(z => { goodsRow(3,17,a,z,a-0.05); goodsRow(3,17,b,z,b+0.05); }));
  // shopping carts parked in the aisles
  /* real wire carts: wheels, an open basket of rails, a lower tray, an orange
     handle, a few groceries inside. (A solid grey block read as a unit that
     had fallen from the ceiling.) */
  [[9.5,6.35,0],[14,6.4,1],[6,8.5,2],[12,3.3,3]].forEach(([cx,cy,n]) => {
    const L = 0.95, W = 0.55, zb = 0.42, zt = 0.92, t = 0.018;
    const bar = (x0,y0,z0,x1,y1,z1) => box(F, Math.min(x0,x1), Math.min(y0,y1), Math.min(z0,z1), Math.max(x0,x1), Math.max(y0,y1), Math.max(z0,z1), "wire");
    [[cx+0.06,cy+0.06],[cx+L-0.06,cy+0.06],[cx+0.06,cy+W-0.06],[cx+L-0.06,cy+W-0.06]].forEach(([x,y]) => {
      box(F, x-0.035, y-0.02, 0, x+0.035, y+0.02, 0.07, "tyre");                 // wheels
      bar(x-t, y-t, 0.07, x+t, y+t, zb);                                       // legs
    });
    box(F, cx+0.04, cy+0.04, 0.16, cx+L-0.04, cy+W-0.04, 0.175, "wire");      // lower tray
    box(F, cx, cy, zb, cx+L, cy+W, zb+0.012, "wire");                         // basket floor
    [zb+0.12, zb+0.25, zb+0.38, zt].forEach(z => {                             // rails all round
      bar(cx, cy, z-t, cx+L, cy+t*2, z); bar(cx, cy+W-t*2, z-t, cx+L, cy+W, z);
      bar(cx, cy, z-t, cx+t*2, cy+W, z); bar(cx+L-t*2, cy, z-t, cx+L, cy+W, z); });
    for (let k = 1; k < 6; k++) { const x = cx + k*L/6;                         // uprights
      bar(x-t/2, cy, zb, x+t/2, cy+t*2, zt); bar(x-t/2, cy+W-t*2, zb, x+t/2, cy+W, zt); }
    bar(cx+L, cy+0.04, zt, cx+L+0.14, cy+0.08, zt+0.16); bar(cx+L, cy+W-0.08, zt, cx+L+0.14, cy+W-0.04, zt+0.16);
    box(F, cx+L+0.11, cy+0.02, zt+0.14, cx+L+0.17, cy+W-0.02, zt+0.2, "grip");   // handle
    const goods = [["carton",0.10,0.10,0.24,0.22,0.22],["mug",0.38,0.24,0.16,0.14,0.28],["screen",0.58,0.08,0.20,0.18,0.18],["cartonTop",0.20,0.30,0.20,0.16,0.12]];
    goods.slice(0, 2 + n % 3).forEach(([c,x,y,w,d,h]) => box(F, cx+x, cy+y, zb+0.012, cx+x+w, cy+y+d, zb+0.012+h, c));
  });
  // hanging aisle signs
  /* no hanging aisle signs: they sat right across the ductwork and the
     ductwork is the subject here */
  // checkout: conveyor, till and a screen
  box(F, 2.2, 1.45, 1.0, 7.4, 1.95, 1.06, "diff");
  box(F, 8.1, 1.5, 1.0, 8.9, 1.9, 1.35, "till");
  // ceiling light fixtures — the lighting load, made visible
  /* The lamps themselves are drawn as lamps (cord, shade, glowing bulb, a
     pool of light on the floor) in draw(), from LAMPS below. Here only the
     ceiling roses they hang from. */
  LAMPS.forEach(L => box(F, L.x-0.06, L.y-0.06, 3.96, L.x+0.06, L.y+0.06, 4.0, "pipe"));
  // storefront signage band, outside
  quad(F, [[2,-0.06,3.34],[18,-0.06,3.34],[18,-0.06,3.78],[2,-0.06,3.78]], "sign");

  /* ── THE AIR-CONDITIONING SYSTEM ────────────────────────────────────────
     Exactly the system on drawing M-101: AC-1 (west sales, six diffusers)
     and AC-2 (east sales and the case aisle, five) in the sales ceiling, and
     AC-3 (storage and the office, two) in the store-room ceiling. Each has
     its condensing unit on the roof; beside them, the cases' remote
     condensing unit and the evaporative pre-cooler on the outdoor-air intake.
     Floor-level returns at the foot of the cases recover the spilled cold. */
  const AHU = [[5.0, 9.45], [14.5, 9.45]];                 // AC-1, AC-2
  const AC3 = [13.0, 11.1];
  const DIFF = [[2.5,3.0],[7.5,3.0],[2.5,5.95],[7.5,5.95],[2.5,8.95],[7.5,8.95],
                [12.5,3.0],[17.0,3.0],[12.5,5.95],[17.0,5.95],[21.5,5.0]];
  const DIFF_BACK = [[8.0,11.1],[18.2,12.9]];
  const DZ0 = 3.40, DZ1 = 3.76;                            // duct underside / top
  const dx_ = (x0, x1, y, w) => box(F, Math.min(x0,x1), y-w, DZ0, Math.max(x0,x1), y+w, DZ1, "duct2", "duct2");
  const dy_ = (y0, y1, x, w) => box(F, x-w, Math.min(y0,y1), DZ0, x+w, Math.max(y0,y1), DZ1, "duct2", "duct2");
  const flanges = (x0, x1, y, w) => { for (let x = x0+1.2; x < x1-0.4; x += 2.4)
    box(F, x, y-w-0.05, DZ0-0.05, x+0.12, y+w+0.05, DZ1+0.05, "ductEnd"); };

  // rooftop: three condensing units, the cases' RCU, the IEC pre-cooler
  const roofUnit = (x, y, w, d, h) => {
    box(F, x-w/2-0.15, y-d/2-0.15, 4.0, x+w/2+0.15, y+d/2+0.15, 4.18, "cart");          // curb
    box(F, x-w/2, y-d/2, 4.18, x+w/2, y+d/2, 4.18+h, "ahu", "fan");
    quad(F, [[x-w/2+0.2,y-d/2+0.2,4.19+h],[x+w/2-0.2,y-d/2+0.2,4.19+h],
             [x+w/2-0.2,y+d/2-0.2,4.19+h],[x-w/2+0.2,y+d/2-0.2,4.19+h]], "grille");
  };
  roofUnit(5.0, 12.4, 1.6, 1.0, 0.95);                      // OU-1
  roofUnit(14.5, 12.4, 1.6, 1.0, 0.95);                     // OU-2
  roofUnit(11.0, 12.4, 1.1, 0.8, 0.75);                     // OU-3
  roofUnit(22.5, 12.0, 3.0, 1.0, 1.05);                     // RCU, for the cases
  box(F, 7.0, 11.9, 4.18, 9.4, 12.9, 4.9, "iec", "iec");    // IEC pre-cooler
  box(F, 7.0, 11.9, 4.0, 9.4, 12.9, 4.18, "cart");
  // refrigerant lines down through the roof to each indoor unit
  [[5.0,9.45],[14.5,9.45],[13.0,11.1]].forEach(([x,y]) => box(F, x+0.5, y-0.04, 3.70, x+0.58, y+0.04, 4.0, "pipe"));

  // AC-1 and AC-2: ducted indoor units in the sales ceiling
  AHU.forEach(([ax, ay]) => {
    box(F, ax-0.8, ay-0.4, 3.30, ax+0.8, ay+0.4, 3.92, "ahu", "ahu");
    quad(F, [[ax-0.65,ay-0.41,3.40],[ax+0.65,ay-0.41,3.40],[ax+0.65,ay-0.41,3.82],[ax-0.65,ay-0.41,3.82]], "grille");
  });
  // AC-1: trunk south, three branches west and east
  dy_(9.05, 2.75, 5.0, 0.30); flanges(2.75, 9.05, 5.0, 0);
  [8.95, 5.95, 3.0].forEach(y => { dx_(2.5, 7.5, y, 0.22); });
  // AC-2: trunk south, two branches, and a run to the case aisle
  dy_(9.05, 2.75, 14.5, 0.30);
  [5.95, 3.0].forEach(y => dx_(12.5, 17.0, y, 0.22));
  dx_(17.0, 21.5, 5.95, 0.18); dy_(5.95, 5.0, 21.5, 0.18);
  // AC-3 in the store-room ceiling: one diffuser there, one through the wall into the office
  box(F, AC3[0]-0.6, AC3[1]-0.3, 3.40, AC3[0]+0.6, AC3[1]+0.3, 3.92, "ahu", "ahu");
  dx_(8.0, 12.4, 11.1, 0.16);
  dx_(13.6, 14.4, 11.1, 0.16); dy_(11.1, 12.9, 14.4, 0.16); dx_(14.4, 18.2, 12.9, 0.16);
  box(F, 15.42, 12.72, DZ0-0.03, 15.68, 13.08, DZ1+0.03, "damper");      // zone damper

  // diffusers
  const diffuser = (dx, dy, sz, z) => {
    box(F, dx-0.22, dy-0.22, z+0.16, dx+0.22, dy+0.22, DZ0, "duct2");
    box(F, dx-sz, dy-sz, z, dx+sz, dy+sz, z+0.16, "diff2", "diff2");
    for (let k = 0; k < 3; k++) { const o = -sz*0.65 + k*sz*0.65;
      quad(F, [[dx-sz+0.04,dy+o,z-0.005],[dx+sz-0.04,dy+o,z-0.005],
               [dx+sz-0.04,dy+o+0.1,z-0.005],[dx-sz+0.04,dy+o+0.1,z-0.005]], "vane"); }
  };
  DIFF.forEach(([x,y]) => diffuser(x, y, 0.5, 3.0));
  DIFF_BACK.forEach(([x,y]) => diffuser(x, y, 0.32, 3.2));

  // returns: a ceiling grille at AC-1, floor-level returns at the foot of the cases
  const grille = (rx, ry, w, d, z) => {
    box(F, rx-w/2, ry-d/2, z, rx+w/2, ry+d/2, z+0.12, "grille", "grille");
    for (let k = 0; k < 5; k++) { const yy = ry-d/2+0.05+k*(d-0.1)/5;
      quad(F, [[rx-w/2+0.04,yy,z-0.004],[rx+w/2-0.04,yy,z-0.004],[rx+w/2-0.04,yy+0.05,z-0.004],[rx-w/2+0.04,yy+0.05,z-0.004]], "vane"); }
  };
  grille(3.2, 9.45, 0.8, 0.4, 3.2);
  [2.5, 7.5].forEach(y => {                                             // floor returns, set into the case base
    quad(F, [[23.585,y-0.42,0.05],[23.585,y+0.42,0.05],[23.585,y+0.42,0.33],[23.585,y-0.42,0.33]], "grille");
    for (let k = 0; k < 4; k++)
      quad(F, [[23.58,y-0.38,0.08+k*0.065],[23.58,y+0.38,0.08+k*0.065],[23.58,y+0.38,0.11+k*0.065],[23.58,y-0.38,0.11+k*0.065]], "vane");
  });
  dx_(23.2, 15.3, 9.3, 0.18);                                          // return run back to AC-2
  dy_(2.5, 9.3, 23.2, 0.18);

  /* the cold air itself: a translucent cone under every diffuser */
  DIFF.concat(DIFF_BACK).forEach(([dx, dy], k) => {
    const back = k >= DIFF.length;
    const r0 = back ? 0.3 : 0.45, r1 = back ? 0.75 : 1.0, zt = back ? 3.2 : 3.0, zb = back ? 1.9 : 1.45;
    const ring = (r, z) => [[dx-r,dy-r,z],[dx+r,dy-r,z],[dx+r,dy+r,z],[dx-r,dy+r,z]];
    const a = ring(r0, zt), b = ring(r1, zb);
    for (let j = 0; j < 4; j++) { const n = (j+1) % 4;
      quad(F, [a[j], a[n], b[n], b[j]], "coldair", PAL.coldair, 0.10); }
    quad(F, b, "coldair", PAL.coldair, 0.07);
  });
  WORLD_HVAC = { AHU: AHU.concat([AC3]), DIFF: DIFF.concat(DIFF_BACK) };
  return F;
}
let WORLD_HVAC = null;

/* Everything you should bump into. Walking through a gondola was the single
   thing that made the model feel like a drawing instead of a place. */
const SOLID = [
  [3,4.0,17,4.9], [3,7.0,17,7.9],              // gondola runs
  [1,1.4,3.6,2.0], [7.4,1.4,11.5,2.0],          // the two checkout runs
  [23.4,0,25,10],                               // the case run
  [15.9,11,18.1,12.1], [1,12.4,11,13.4],        // office desk, storage racking
  [16.55,12.25,17.35,13.05], [18.1,10.5,18.75,11.1], // office chairs
  [16.05,13.45,17.95,13.95],                      // credenza
  [15.3,13.3,16.1,13.9], [18.4,13.4,18.9,13.9],   // filing cabinet, plant
  [15.25,11.95,15.7,12.4],                        // the bin
  [9.5,6.35,10.45,6.9], [14,6.4,14.95,6.95],    // parked carts
  [6,8.5,6.95,9.05], [12,3.3,12.95,3.85],
  [0,9.88,6,10.12], [8,9.88,15,10.12],          // partitions, with their doorways left open
  [15,9.88,17,10.12], [18.2,9.88,21,10.12], [22,9.88,25,10.12], [21.88,10,22.12,14],
  [19.35,13.0,20.05,14], [20.85,13.5,21.5,14],   // WC pan, basin
  [20.94,10.05,21.12,11.08],                      // WC door leaf
  [14.88,10,15.12,14], [18.88,10,19.12,14],
  [3.92,0,4.08,2], [6.92,0,7.08,2]              // vestibule side panels
];
const R_WALK = 0.34;
function canStand(x, y) {
  if (x < R_WALK || x > W - R_WALK) return false;
  if (y > D - R_WALK) return false;
  if (y < R_WALK) {                              // outside only through the doorway
    if (y < -2.4) return false;
    if (!(x > 4.25 && x < 6.75)) return false;
  }
  for (const [x0,y0,x1,y1] of SOLID)
    if (x > x0-R_WALK && x < x1+R_WALK && y > y0-R_WALK && y < y1+R_WALK) return false;
  return true;
}

/* Floor lines at every metre, and heavier lines on the zone boundaries, so you
   can feel yourself moving and can see which zone you are standing in. */
function buildLines() {
  const L = [];
  /* the roof deck is painted dark and its steel shows: joists every 2.5 m
     and two girders, so the ceiling reads as one solid covered surface */
  for (let x = 2.5; x < 25; x += 2.5) {
    L.push([[x,0.15,3.97],[x,9.9,3.97],"rgba(14,25,48,.55)",2.2,"shop"]);
    L.push([[x,10.15,3.97],[x,13.85,3.97],"rgba(14,25,48,.55)",2.2]);
  }
  [4.6, 9.4].forEach(y => L.push([[0.15,y,3.95],[24.85,y,3.95],"rgba(14,25,48,.6)",3.2,"shop"]));
  for (let x = 15.5; x < 19; x += 0.5) L.push([[x,10,0.008],[x,14,0.008],"rgba(14,25,48,.09)",1,"office"]);
  for (let y = 10.5; y < 14; y += 0.5) L.push([[15,y,0.008],[19,y,0.008],"rgba(14,25,48,.09)",1,"office"]);
  L.push([[18.965,12.6,2.75],[18.965,12.6,2.88],"#0E1930",2,"office"],      // clock hands, 8 o'clock-ish
         [[18.965,12.6,2.75],[18.965,12.49,2.69],"#0E1930",2.4,"office"]);
  for (let x = 1; x < W; x++)  L.push([[x,0,0.004],[x,D,0.004],"rgba(14,25,48,.10)",1]);
  for (let y = 1; y < D; y++)  L.push([[0,y,0.004],[W,y,0.004],"rgba(14,25,48,.10)",1]);
  L.push([[20,0,0.012],[20,10,0.012],"rgba(42,74,123,.55)",3]);   // refrigerated zone
  L.push([[0,10,0.012],[20,10,0.012],"rgba(14,25,48,.35)",2]);     // back of house
  return L;
}

/* aisle signs: the panel is geometry, the wording is drawn as a billboard */
const SIGNS = [[8.5,5.95,"معلّبات وأرز","Tins and rice"],[14.5,5.95,"مشروبات","Drinks"]];

/* ── camera ──────────────────────────────────────────────────────────────── */
function toCam(p, c) {
  const dx = p[0]-c.x, dy = p[1]-c.y, dz = p[2]-c.z;
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
  const rx =  dx*cy - dy*sy;            // right
  const fy =  dx*sy + dy*cy;            // forward
  const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
  return [rx, fy*cp + dz*sp, dz*cp - fy*sp];
}
/* near-plane clip in camera space, so a wall you walk into does not invert */
function clipNear(v) {
  const out = [];
  for (let i = 0; i < v.length; i++) {
    const a = v[i], b = v[(i+1) % v.length];
    const ain = a[1] >= NEAR, bin = b[1] >= NEAR;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = (NEAR - a[1]) / (b[1] - a[1]);
      out.push([a[0]+(b[0]-a[0])*t, NEAR, a[2]+(b[2]-a[2])*t]);
    }
  }
  return out;
}
const proj = (v, S) => [S.cx + v[0]*S.f/v[1], S.cy - v[2]*S.f/v[1]];

/* Distance haze. Without it a long aisle reads as a flat pattern; with it the
   far end recedes and the shot gains depth. */
function fogged(rgb, d) {
  const t = Math.max(0, Math.min(0.30, (d - 10) / 42));
  if (t <= 0) return rgb;
  const m = rgb.match(/\d+/g);
  if (!m) return rgb;
  const a = [231,229,223];
  return `rgb(${m.map((v,i)=>Math.round(+v + (a[i]-+v)*t)).join(",")})`;
}

/* ── shading: one tone per face, plus the mode's own colour ──────────────── */
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n>>16)&255, g = (n>>8)&255, b = n&255, m = 1 + k;
  const c = v => Math.max(0, Math.min(255, Math.round(v*m)));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}
function mix(a, b, t) {
  const A = [a>>16&255, a>>8&255, a&255], B = [b>>16&255, b>>8&255, b&255];
  return `rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(",")})`;
}

/* ── the two marks: a snowflake for cold, a rising wisp for heat ─────────── */
function flake(c, x, y, r, col, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.strokeStyle = col; c.lineWidth = Math.max(0.9, r*0.15); c.lineCap = "round";
  c.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = k*Math.PI/3, ax = Math.cos(a), ay = Math.sin(a);
    c.moveTo(0, 0); c.lineTo(ax*r, ay*r);
    const bx = ax*r*0.56, by = ay*r*0.56;
    for (const d of [0.75, -0.75]) {
      c.moveTo(bx, by);
      c.lineTo(bx + Math.cos(a+d)*r*0.34, by + Math.sin(a+d)*r*0.34);
    }
  }
  c.stroke(); c.restore();
}
function wisp(c, x, y, r, col, ph) {
  c.save(); c.translate(x, y);
  /* tall and narrow, two waves over its height — the rising wisp of the icon,
     not a squiggle */
  c.strokeStyle = col; c.lineWidth = Math.max(1, r*0.20); c.lineCap = "round";
  c.beginPath();
  const h = r*3.4, w = r*0.30;
  for (let i = 0; i <= 20; i++) {
    const t = i/20, yy = h*0.5 - t*h, xx = Math.sin(t*4*Math.PI + ph)*w;
    if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy);
  }
  c.stroke(); c.restore();
}

/* ── particle tracks, in metres ──────────────────────────────────────────── */
function track(pts) {
  const len = [0]; let L = 0;
  for (let i = 1; i < pts.length; i++) {
    L += Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1], pts[i][2]-pts[i-1][2]);
    len.push(L);
  }
  return { L, at(t) {
    const d = (t - Math.floor(t)) * L;
    let i = 1; while (i < len.length-1 && len[i] < d) i++;
    const f = (d - len[i-1]) / ((len[i]-len[i-1]) || 1);
    return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,
            pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f,
            pts[i-1][2]+(pts[i][2]-pts[i-1][2])*f];
  } };
}
const STREAMS3 = [
  { id:"supply", col:"#385D8F", mark:"cold", n:40, trk:
      [[6,3.0],[6,8.4],[11,3.0],[11,8.4],[16,3.0],[16,8.4]].map(([x,y]) =>
        track([[x,y,2.85],[x,y,1.5],[x+(y<6?-1.3:1.3),y+(y<6?-0.7:0.7),0.35]])) },
  { id:"door", col:"#9E4519", mark:"warm", n:22, trk:[
      track([[5.5,-1.2,1.0],[5.5,1.0,1.1],[5.5,2.6,1.3],[7.5,4.5,1.6],[9,6.5,1.9]]),
      track([[5.0,-1.2,0.5],[5.0,1.0,0.6],[5.2,2.6,0.8],[4.0,4.5,1.2],[3,6.5,1.5]]),
      track([[6.2,-1.2,1.6],[6.2,1.0,1.7],[6.6,2.6,1.8],[8.5,4.0,2.0],[11,5.5,2.2]])] },
  { id:"cases", col:"#385D8F", mark:"cold", n:18, trk:[1,3,5,7,9].map(y =>
      track([[23.4,y,1.5],[22.6,y,0.7],[21.4,y,0.2],[19.5,y,0.14]])) },
  { id:"fresh", col:"#D36C30", mark:"warm", n:12, trk:[
      track([[26.5,7.0,3.8],[24.5,7.0,3.8],[20.5,7.2,3.5]]),
      track([[26.5,7.4,3.7],[24.5,7.4,3.7],[20.5,7.4,3.5]])] }
];

/* ── people ──────────────────────────────────────────────────────────────── */
const AISLE_Y = [5.9, 8.9, 3.2, 5.4];      /* the aisles between the gondola runs */
function shoppers(n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const y = AISLE_Y[k % AISLE_Y.length];
    const x = 2.4 + ((k * 5.3) % 16.4) + (k % 3) * 0.6;
    out.push([Math.min(x, 19), y, k % 2 ? 1 : -1, 0.45 + (k % 4) * 0.12, (k * 0.9) % 3]);
  }
  return out;
}

/* ── the viewer ──────────────────────────────────────────────────────────── */
const SPOTS = {
  entrance:{ x:5.5, y:2.9,  yaw:0.55,         ar:"المدخل",   en:"ENTRANCE" },
  aisle:   { x:5.0, y:5.95, yaw:Math.PI/2,    ar:"الممر",    en:"AISLE" },
  cases:   { x:20.8,y:1.1,  yaw:0.30,         ar:"الثلاجات", en:"CASES" },
  storage: { x:3.2, y:11.0, yaw:Math.PI/2.6,  ar:"المخزن",   en:"STORAGE" },
  office:  { x:15.55,y:10.55, yaw:0.82,         ar:"المكتب",   en:"OFFICE" },
  wc:      { x:21.5, y:8.6,  yaw:-0.35,        ar:"دورة المياه", en:"WC" }
};

function make(canvas) {
  initFonts();
  const V = {
    canvas, ctx: canvas.getContext("2d"),
    faces: dimStore(buildWorld()), lines: buildLines(), baseLines: null,
    cam: { x:5.5, y:2.9, z:1.62, yaw:0.55, pitch:-0.03 },
    mode: "normal", R: null, people: [], parts: [], labels: [],
    walk: 0, turn: 0, t: 0, dpr: 1
  };
  V.baseLines = V.lines;
  STREAMS3.forEach(s => {
    s.dots = [];
    for (let k = 0; k < s.n; k++)
      s.dots.push({ t: Math.random(), lane: k % s.trk.length,
                    sp: 0.1 + Math.random()*0.06, ph: Math.random()*6.28 });
  });
  return V;
}

/* The office whiteboard carries the day's real load curve, sketched in
   marker: axes, the 24 hours, and a ring at the peak. */
function boardLines(R) {
  const L = [], X = 15.06, y0 = 11.22, y1 = 12.80, z0 = 1.34, z1 = 2.06;
  const ink = "rgba(23,39,71,.85)", red = "rgba(174,59,31,.9)";
  L.push([[X,y0,z0],[X,y1,z0],ink,1.6,"office"], [[X,y0,z0],[X,y0,z1],ink,1.6,"office"]);
  const v = R.bld.map(b => b.coil !== undefined ? b.coil : b.btcl);
  const mx = Math.max(...v), mn = Math.min(0, ...v);
  const P = v.map((q,i) => [X, y0 + (i/23)*(y1-y0), z0 + 0.04 + (q-mn)/(mx-mn)*(z1-z0-0.08)]);
  for (let i = 0; i < 23; i++) L.push([P[i], P[i+1], "rgba(42,74,123,.95)", 2.2, "office"]);
  const k = v.indexOf(mx), c = P[k];
  for (let j = 0; j < 12; j++) { const a = j/12*6.2832, b = (j+1)/12*6.2832;
    L.push([[X, c[1]+Math.cos(a)*0.06, c[2]+Math.sin(a)*0.06],
            [X, c[1]+Math.cos(b)*0.06, c[2]+Math.sin(b)*0.06], red, 1.6, "office"]); }
  for (let h = 0; h <= 24; h += 6) { const y = y0 + (h/24)*(y1-y0);
    L.push([[X,y,z0-0.03],[X,y,z0],ink,1.2,"office"]); }
  return L;
}
function setR(V, R, hour) {
  if (V.R !== R) V.lines = V.baseLines.concat(boardLines(R));
  V.R = R; V.hour = hour;
  const i = hour - 1;
  const np = Math.round(R.bld[i].people);
  const want = Math.max(0, Math.min(14, Math.round(np / 2.8)));
  if (!V.people || V.people.length !== want) V.people = shoppers(want);
  V.i = i;
}

function flyTo(V, key) {
  const s = SPOTS[key]; if (!s) return;
  V.fly = { from:{ x:V.cam.x, y:V.cam.y, yaw:V.cam.yaw }, to:s, t:0 };
}

/* thermal colour for each surface, from that surface's own flux */
function thermalTone(V, surf) {
  const R = V.R, i = V.i, e = R.env[i];
  const SCL = 55;
  const hot  = f => mix(0xE4E1DB, 0xC9741B, Math.max(0, Math.min(1, f/SCL)));
  const cool = f => mix(0xE4E1DB, 0x0A7E9B, Math.max(0, Math.min(1, f/SCL)));
  const inf = R.zones[0].hrs[i].inf_s + R.zones[0].hrs[i].inf_l;
  const cr  = -(R.zones[1].hrs[i].credit_s + R.zones[1].hrs[i].credit_l);
  switch (surf) {
    case "roof":      return hot(e.roof/350);
    case "wallE": case "wallN": case "wallS": case "wallW":
                      return hot((e.wallN+e.wallE+e.wallS+e.wallW)/224);
    case "glass":     return hot((e.glassSF+e.glassOF+e.solarSF+e.solarOF)/69);
    case "door":      return hot(inf/9);
    case "case": case "caseLit": return cool(cr/13);
    case "floor":     return "#1C3056";
    default:          return "#29497A";
  }
}

/* Pendant lamps over the aisles and the case aisle; the store room has two,
   dimmer, at its lower lighting power density (SBC 601 Table 9.2). */
const LAMPS = [];
[4.45, 7.45].forEach(y => [3.8, 7.8, 11.0, 16.4].forEach(x => LAMPS.push({ x, y, z:3.0 })));
[2.5, 9.5, 12.0, 17.5].forEach(x => LAMPS.push({ x, y:1.5, z:3.0 }));
LAMPS.push({ x:20.5, y:12.0, z:3.0 });   // the WC
[10.0, 18.6].forEach(x => LAMPS.push({ x, y:9.2, z:3.0 }));
[2.4, 7.9].forEach(y => LAMPS.push({ x:21.7, y, z:3.0 }));
LAMPS.push({ x:4.0, y:11.6, z:3.15, dim:1 }, { x:10.0, y:11.6, z:3.15, dim:1 });

/* The store room is lit to a lower power density than the sales floor, so
   everything in it is drawn darker: walk in and the lights drop. */
function dimStore(F) {
  for (const q of F) {
    const [x, y] = q.c;
    if (x > 0 && x < 14.98 && y > 10.04 && y < 14 && q.surf !== "lampDim" && q.surf !== "glow")
      q.dim = q.c[2] > 3.9 ? -0.50 : -0.44;
  }
  return F;
}

/* ── the office as a room ────────────────────────────────────────────────── */
const inOfficeBox = (x, y) => x > 14.9 && x < 19.1 && y > 9.9 && y < 14.1;
const inOffice = cam => cam.x > 15.05 && cam.x < 18.95 && cam.y > 10.06 && cam.y < 13.95;
const OFFICE_PEOPLE = [[16.95, 12.66, 1]];

/* Heat rising off the three things that make it — the screens, the person,
   the light — and cold falling out of the room's own diffuser. */
function officeAir(V, S, items) {
  const t = V.t;
  const push = (p, mark, col, ph) => {
    const v = toCam(p, V.cam); if (v[1] < NEAR) return;
    const sp = proj(v, S);
    items.push({ d:v[1], kind:"dot", x:sp[0], y:sp[1], r:0.075*S.f/v[1], col, mark, ph });
  };
  for (let j = 0; j < 9; j++) {                       // cold out of the diffuser
    const u = (t*0.32 + j/9) % 1, a = j*2.4;
    push([18.2 + Math.cos(a)*0.55*u, 12.9 + Math.sin(a)*0.55*u, 3.85 - u*2.2],
         "cold", "#4B75A8", j);
  }
  [[17.15,11.2,1.30],[16.95,12.62,1.85],[17.0,12.0,3.80]].forEach(([x,y,z],k) => {
    for (let j = 0; j < 3; j++) {                     // heat off the sources
      const u = (t*0.45 + j/3 + k*0.21) % 1;
      const zz = k === 2 ? z - 0.15 - u*0.5 : z + u*0.8;
      push([x + Math.sin(u*6 + j)*0.08, y, zz], "warm", "#BF5A25", j + k*3);
    }
  });
}

/* Inside, the room explains itself: each source says what it adds. */
function officeLabels(V, S, c) {
  const R = V.R; if (!R) return;
  const z = R.zones[3].hrs[V.i];
  const EN = (typeof window !== "undefined" && window.LANG === "en");
  const W_ = v => Math.round(v).toLocaleString("en") + " W";
  const put = (at, ar, en, val, col) => {
    const v = toCam(at, V.cam);
    if (v[1] < NEAR || v[1] > 9) return;
    const p = proj(v, S), sc = Math.max(0.6, Math.min(1.35, 3.4/v[1]));
    if (p[0] < 20 || p[0] > c.canvas.width - 20 || p[1] < 20 || p[1] > c.canvas.height) return;
    c.beginPath(); c.arc(p[0], p[1], 4*sc, 0, 6.2832); c.fillStyle = col; c.fill();
    c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - 26*sc);
    c.strokeStyle = col; c.lineWidth = 1.6*sc; c.stroke();
    c.textAlign = "center"; c.lineWidth = 4.5*sc; c.strokeStyle = "rgba(236,229,218,.94)";
    c.font = `600 ${Math.round(14.5*sc)}px ${FAM_SANS}`;
    const t1 = EN ? en : ar;
    c.strokeText(t1, p[0], p[1] - 66*sc); c.fillStyle = "#0E1930"; c.fillText(t1, p[0], p[1] - 66*sc);
    c.font = `${Math.round(15*sc)}px ${FAM_DISP}`;
    c.strokeText(val, p[0], p[1] - 31*sc); c.fillStyle = col;
    c.fillText(val, p[0], p[1] - 31*sc);
  };
  put([17.6,11.2,1.26], "الحاسوب والشاشات", "COMPUTER AND SCREENS", W_(z.equip), "#BF5A25");
  put([16.95,12.66,1.50], "الموظف", "THE OCCUPANT", W_(z.people_s + z.people_l), "#BF5A25");
  put([17.0,12.0,3.93], "الإضاءة", "LIGHTING", W_(z.lights), "#D46D31");
  put([18.2,12.9,3.88], "فتحة هواء المكتب", "THE OFFICE'S OWN SUPPLY", "13 °C", "#4B75A8");
  put([18.92,10.52,1.56], "منظّم حرارة المنطقة ٤", "ZONE 4 THERMOSTAT", "24 °C", "#2A4A7B");
  put([17.0,13.92,1.85], "نافذة شمالية", "NORTH WINDOW", EN ? "no direct sun" : "بلا شمس مباشرة", "#466EA0");
  // the room's total, pinned to the corner
  const sc = c.canvas.width / 900, x = c.canvas.width - 16*sc, y = 18*sc;
  c.textAlign = "right"; c.fillStyle = "rgba(242,235,224,.93)";
  c.fillRect(x - 210*sc, y, 210*sc, 74*sc);
  c.strokeStyle = "#0E1930"; c.lineWidth = 1.2; c.strokeRect(x - 210*sc, y, 210*sc, 74*sc);
  c.fillStyle = "#0E1930"; c.font = `600 ${Math.round(14*sc)}px ${FAM_SANS}`;
  c.fillText(EN ? "THE OFFICE · ZONE 4" : "المكتب · المنطقة ٤", x - 12*sc, y + 21*sc);
  c.font = `${Math.round(25*sc)}px ${FAM_DISP}`; c.fillStyle = "#2A4A7B";
  c.fillText((z.total/1000).toFixed(2) + " kW", x - 12*sc, y + 50*sc);
  c.font = `${Math.round(9.5*sc)}px ${FAM_SANS}`; c.fillStyle = "#3E5277";
  c.fillText(EN ? "16 m² · door shut · its own thermostat" : "١٦ م² · الباب مغلق · منظّم حرارة خاص", x - 12*sc, y + 66*sc);
}

function draw(V) {
  if (V.render) { V.render(V); overlay(V); return; }
  const c = V.ctx, cv = V.canvas;
  const Wd = cv.width, Ht = cv.height;
  const S = { cx: Wd/2, cy: Ht/2, f: (Ht/2) / Math.tan(0.50) };
  const night = V.mode === "thermal";
  c.fillStyle = night ? "#0F1B33" : PAL.sky;
  c.fillRect(0, 0, Wd, Ht);

  const items = [];
  // geometry
  /* Culling, in cheapest-first order. Six hundred quads projected and stroked
     every frame is what made this stutter on a phone; almost two thirds of
     them are either behind you, facing away, or off the edge of the screen. */
  const cam = V.cam;
  const inOff = inOffice(cam);
  const inStoreCam = cam.x < 14.9 && cam.y > 10.1;
  /* From the sales floor the store room and office are seen only through
     their two doorways; far from both, their contents cannot be in view. */
  const farFromBack = cam.y < 9.6 && Math.abs(cam.x - 7) > 3.5 && Math.abs(cam.x - 17.6) > 3.5;
  V.inOffice = inOff;
  for (const q of V.faces) {
    const qc = q.c;
    if (q.only === (inOff ? "out" : "in")) continue;
    if (q.above && cam.z < H + 0.05) continue;
    if (inStoreCam && q.surf === "coldair" && qc[1] < 10) continue;    // sales-floor air, behind the wall
    if (inOff && !inOfficeBox(qc[0], qc[1])) continue;        // the door is shut
    if (farFromBack && qc[1] > 10.04 && qc[1] < 14 && qc[0] > 0.02 && qc[0] < 18.98
        && q.only !== "out") continue;                         // back rooms, unseen from here
    const dx = qc[0]-cam.x, dy = qc[1]-cam.y, dz = qc[2]-cam.z;
    const d2 = dx*dx + dy*dy + dz*dz;
    if (d2 > 1600) continue;                                   // beyond 40 m
    if (q.solid &&
        (dx*q.n[0] + dy*q.n[1] + dz*q.n[2]) > 0.02) continue;  // a closed box's far side
    const cvs = q.p.map(p => toCam(p, cam));
    if (cvs.every(v => v[1] < NEAR)) continue;
    const cl = clipNear(cvs); if (cl.length < 3) continue;
    const pts = cl.map(v => proj(v, S));
    let x0=1e9, x1=-1e9, y0=1e9, y1=-1e9;
    for (const p of pts) { if(p[0]<x0)x0=p[0]; if(p[0]>x1)x1=p[0];
                           if(p[1]<y0)y0=p[1]; if(p[1]>y1)y1=p[1]; }
    if (x1 < 0 || x0 > Wd || y1 < 0 || y0 > Ht) continue;       // off screen
    const d = cl.reduce((a,v) => a+v[1], 0) / cl.length;
    items.push({ d, kind:"face", q, pts, w:x1-x0, h:y1-y0 });
  }
  // floor lines
  for (const [a, b, col, lw, tag] of V.lines) {
    if (inOff ? !(tag === "office" || inOfficeBox((a[0]+b[0])/2, (a[1]+b[1])/2) && tag !== "shop")
              : tag === "office") continue;
    let va = toCam(a, V.cam), vb = toCam(b, V.cam);
    if (va[1] < NEAR && vb[1] < NEAR) continue;
    if (va[1] < NEAR || vb[1] < NEAR) {
      const t = (NEAR - va[1]) / (vb[1] - va[1]);
      const m = [va[0]+(vb[0]-va[0])*t, NEAR, va[2]+(vb[2]-va[2])*t];
      if (va[1] < NEAR) va = m; else vb = m;
    }
    const pa = proj(va, S), pb = proj(vb, S);
    items.push({ d:(va[1]+vb[1])/2 + 0.02, kind:"line", a:pa, b:pb, col, lw });
  }
  // air
  if (inOff && V.mode !== "loads") officeAir(V, S, items);
  else if (V.mode === "airflow" || V.mode === "normal") {
    const lim = V.mode === "airflow" ? 1 : 0.45;
    for (const s of STREAMS3) {
      const n = Math.round(s.dots.length * lim);
      for (let k = 0; k < n; k++) {
        const dt = s.dots[k], p = s.trk[dt.lane].at(dt.t);
        const v = toCam(p, V.cam); if (v[1] < NEAR) continue;
        const sp = proj(v, S);
        items.push({ d:v[1], kind:"dot", x:sp[0], y:sp[1], r: 0.085*S.f/v[1],
                     col:s.col, mark:s.mark, ph:dt.ph });
      }
    }
  }
  // shoppers, as billboards
  for (const [px, py, seated] of (inOff ? OFFICE_PEOPLE : V.people)) {
    const v = toCam([px, py, seated ? 0.66 : 0.85], V.cam); if (v[1] < NEAR) continue;
    const sp = proj(v, S), hgt = (seated ? 1.32 : 1.7)*S.f/v[1];
    items.push({ d:v[1], kind:"person", x:sp[0], y:sp[1], h:hgt,
                 col: night ? "#D77033" : "#14213C" });
  }
  for (const L of LAMPS) {
    const inStore = cam.x < 15 && cam.y > 10.05;
    if (inOff) continue;
    if (L.dim && farFromBack) continue;
    const v = toCam([L.x, L.y, L.z], V.cam); if (v[1] < NEAR) continue;
    const sp = proj(v, S), top = proj(toCam([L.x, L.y, 3.97], V.cam), S);
    items.push({ d:v[1], kind:"lamp", x:sp[0], y:sp[1], tx:top[0], ty:top[1], r:0.24*S.f/v[1], dim:L.dim });
    if (night) continue;
    const g = toCam([L.x, L.y, 0.01], V.cam); if (g[1] < NEAR) continue;
    const gp = proj(g, S), R0 = (L.dim ? 0.9 : 1.5)*S.f/g[1];
    items.push({ d:g[1] + 0.6, kind:"pool", x:gp[0], y:gp[1], rx:R0,
                 ry:R0*Math.min(0.9, Math.max(0.12, V.cam.z/g[1])), dim:L.dim, own: inStore === !!L.dim });
  }
  items.sort((a,b) => b.d - a.d);

  for (const it of items) {
    if (it.kind === "lamp") {
      const r = Math.max(2.2, Math.min(60, it.r));
      c.strokeStyle = "rgba(19,32,59,.7)"; c.lineWidth = Math.max(0.8, r*0.05);
      c.beginPath(); c.moveTo(it.tx, it.ty); c.lineTo(it.x, it.y - r*0.55); c.stroke();      // cord
      const halo = c.createRadialGradient(it.x, it.y + r*0.15, 0, it.x, it.y + r*0.15, r*(it.dim ? 1.8 : 3.2));
      halo.addColorStop(0, it.dim ? "rgba(245,196,160,.38)" : "rgba(226,224,219,.75)");
      halo.addColorStop(1, "rgba(226,224,219,0)");
      c.fillStyle = halo; c.beginPath(); c.arc(it.x, it.y + r*0.15, r*(it.dim ? 1.8 : 3.2), 0, 6.2832); c.fill();
      c.fillStyle = night ? "#D77033" : "#1F3762";                                         // the shade
      c.beginPath(); c.moveTo(it.x - r*0.18, it.y - r*0.55); c.lineTo(it.x + r*0.18, it.y - r*0.55);
      c.lineTo(it.x + r, it.y + r*0.12); c.lineTo(it.x - r, it.y + r*0.12); c.closePath(); c.fill();
      c.fillStyle = it.dim ? "#F5C19A" : "#F5EFE6";                                        // the bulb
      c.beginPath(); c.ellipse(it.x, it.y + r*0.14, r*0.78, r*0.2, 0, 0, 6.2832); c.fill();
      continue;
    }
    if (it.kind === "pool") {
      const gr = c.createRadialGradient(it.x, it.y, 0, it.x, it.y, it.rx);
      gr.addColorStop(0, it.dim ? "rgba(247,208,178,.16)" : "rgba(243,237,226,.42)");
      gr.addColorStop(1, "rgba(243,237,226,0)");
      c.save(); c.translate(it.x, it.y); c.scale(1, it.ry/it.rx); c.translate(-it.x, -it.y);
      c.fillStyle = gr; c.beginPath(); c.arc(it.x, it.y, it.rx, 0, 6.2832); c.fill(); c.restore();
      continue;
    }
    if (it.kind === "face") {
      const q = it.q;
      let fill;
      if (night) fill = thermalTone(V, q.surf);
      else if (V.mode === "loads" && q.surf === "floor") fill = "#B3BCCB";
      else {
        const lit = q.surf === "lamp" || q.surf === "lampDim" || q.surf === "glow";
        fill = shade(q.col || PAL[q.surf] || "#C3CAD4", lit ? 0 : q.tone + (q.dim || 0));
        if (V.fog && !lit && !q.dim) fill = fogged(fill, it.d);
      }
      c.beginPath(); c.moveTo(it.pts[0][0], it.pts[0][1]);
      for (let k = 1; k < it.pts.length; k++) c.lineTo(it.pts[k][0], it.pts[k][1]);
      c.closePath();
      c.fillStyle = fill;
      c.globalAlpha = q.alpha !== undefined ? q.alpha
                    : (q.surf === "glass" && !night) ? 0.55 : 1;
      c.fill();
      c.globalAlpha = 1;
      if (q.alpha === undefined && (it.w > 5 || it.h > 5)) {
        c.strokeStyle = night ? "rgba(255,255,255,.14)" : "rgba(14,25,48,.30)";
        c.lineWidth = 1; c.stroke();
      }
    } else if (it.kind === "line") {
      c.beginPath(); c.moveTo(it.a[0], it.a[1]); c.lineTo(it.b[0], it.b[1]);
      c.strokeStyle = night ? "rgba(255,255,255,.17)" : it.col;
      c.lineWidth = it.lw; c.stroke();
    } else if (it.kind === "dot") {
      const r = Math.max(2.4, Math.min(34, it.r));
      c.globalAlpha = 0.95;
      if (it.mark === "cold") flake(c, it.x, it.y, r, it.col, it.ph + V.t*0.7);
      else wisp(c, it.x, it.y, r, it.col, it.ph + V.t*2.4);
      c.globalAlpha = 1;
    } else {
      const h = it.h, hw = h*0.078;              // half the shoulder width
      c.fillStyle = it.col;
      c.beginPath(); c.arc(it.x, it.y - h*0.418, h*0.058, 0, 6.2832); c.fill();
      c.beginPath();                              // shoulders to hips
      c.moveTo(it.x - hw, it.y - h*0.34);
      c.lineTo(it.x + hw, it.y - h*0.34);
      c.lineTo(it.x + hw*0.80, it.y + h*0.02);
      c.lineTo(it.x - hw*0.80, it.y + h*0.02);
      c.closePath(); c.fill();
      c.fillRect(it.x - hw*0.74, it.y + h*0.01, hw*0.56, h*0.49);
      c.fillRect(it.x + hw*0.18, it.y + h*0.01, hw*0.56, h*0.49);
      if (V.mode !== "loads") {
        c.strokeStyle = night ? "rgba(215,112,51,.8)" : "rgba(191,90,37,.42)";
        c.lineWidth = Math.max(1, h*0.011);
        c.beginPath(); c.arc(it.x, it.y - h*0.17, h*0.165*(1+0.06*Math.sin(V.t*3)), 0, 6.2832); c.stroke();
      }
    }
  }
  if (V.mode === "loads") labels(V, S, c);
  if (V.mode === "thermal") fluxLabels(V, S, c);
  else if (inOff) { if (!V.fog) officeLabels(V, S, c); }
  else if (!V.fog) hvacLabels(V, S, c);   // the tour has its own cards
  return S;
}

/* The system names itself wherever you stand. Without these the ductwork is
   just another box in the ceiling, and the project is about the ductwork. */
function hvacLabels(V, S, c) {
  if (!WORLD_HVAC) return;
  const put = (at, ar, en, col) => {
    const v = toCam(at, V.cam);
    if (v[1] < NEAR || v[1] > 19) return;
    const p = proj(v, S), sc = Math.max(0.52, Math.min(1.5, 8.5/v[1]));
    c.beginPath(); c.arc(p[0], p[1], 4*sc, 0, 6.2832);
    c.fillStyle = col; c.fill();
    c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - 26*sc);
    c.strokeStyle = col; c.lineWidth = 1.6*sc; c.stroke();
    c.textAlign = "center";
    c.font = `600 ${Math.round(15*sc)}px ${FAM_SANS}`;
    c.lineWidth = 4.5*sc; c.strokeStyle = "rgba(236,229,218,.92)";
    const t1 = (typeof window !== "undefined" && window.LANG === "en") ? (t=>{const s=t.replace(/[A-Z][A-Z'’]+/g,w=>w.toLowerCase());return s.charAt(0).toUpperCase()+s.slice(1);})(en) : ar;
    c.strokeText(t1, p[0], p[1] - 32*sc); c.fillStyle = "#0E1930";
    c.fillText(t1, p[0], p[1] - 32*sc);
  };
  /* one of each kind, the closest one in front of the camera: six identical
     labels at once is noise, not information */
  const nearest = list => {
    let best = null, bd = 1e9;
    list.forEach(q => { const v = toCam([q[0], q[1], 3], V.cam);
      if (v[1] < 1.2 || v[1] > 17) return;
      if (v[1] < bd) { bd = v[1]; best = q; } });
    return best;
  };
  const a = nearest(WORLD_HVAC.AHU);
  if (a) put([a[0], a[1]-0.8, 3.95], "وحدة تكييف", "AIR HANDLER", "#1F3762");
  const d = nearest(WORLD_HVAC.DIFF);
  if (d) put([d[0], d[1], 2.90], "فتحة هواء بارد", "COLD AIR OUT", "#4B75A8");
  put([5.0, 6.0, 3.78], "مجرى الهواء البارد", "SUPPLY DUCT", "#4B75A8");
  put([3.2, 9.45, 3.18], "هواء راجع", "RETURN AIR", "#6F819D");
  if (V.cam.x > 18.5) put([23.58, 2.5, 0.4], "راجع عند الأرض", "FLOOR-LEVEL RETURN", "#6F819D");   // only near the cases
}

/* the wording on the hanging aisle signs, drawn as a billboard on the panel */
function signText(V, S, c) {
  c.textAlign = "center";
  const ENs = (typeof window !== "undefined" && window.LANG === "en");
  for (const [x, y, ta, te] of SIGNS) {
    const t = ENs ? te : ta;
    const v = toCam([x - 0.02, y, 2.81], V.cam);
    if (v[1] < NEAR || v[1] > 26) continue;
    const p = proj(v, S), sc = Math.max(0.45, Math.min(1.7, 9/v[1]));
    c.font = `${Math.round(14*sc)}px ${FAM_SANS}`;
    c.fillStyle = "#1F3863"; c.fillText(t, p[0], p[1] + 5*sc);
  }
}

/* In thermal mode each surface says its own flux where you can see it, so the
   colour is readable as a number and not just a mood. */
function fluxLabels(V, S, c) {
  const R = V.R, i = V.i, e = R.env[i];
  const inf = R.zones[0].hrs[i].inf_s + R.zones[0].hrs[i].inf_l;
  const cr  = -(R.zones[1].hrs[i].credit_s + R.zones[1].hrs[i].credit_l);
  const at = [
    [10, 7, 3.86, "السقف", e.roof/350, "Roof"],
    [12, 0.12, 2.6, "الزجاج", (e.glassSF+e.solarSF)/60, "Glass"],
    [5.5, 0.12, 1.5, "الباب", inf/9, "Door"],
    [23.4, 5, 1.6, "الثلاجات", cr/13, "Cases"],
    [24.86, 12, 2.4, "الجدار", (e.wallN+e.wallE+e.wallS+e.wallW)/224, "Wall"]
  ];
  const ENm = (typeof window !== "undefined" && window.LANG === "en");
  c.textAlign = "center";
  for (const [x,y,z,ar0,f,en0] of at) {
    const ar = ENm ? en0 : ar0;
    const v = toCam([x,y,z], V.cam); if (v[1] < NEAR || v[1] > 32) continue;
    const p = proj(v, S), sc = Math.max(0.7, Math.min(1.9, 10/v[1]));
    c.lineWidth = Math.round(6*sc); c.strokeStyle = "rgba(14,25,48,.85)";
    c.font = `${Math.round(15*sc)}px ${FAM_SANS}`;
    c.strokeText(ar, p[0], p[1]); c.fillStyle = "#ECE5DA"; c.fillText(ar, p[0], p[1]);
    c.font = `700 ${Math.round(22*sc)}px ${FAM_SANS}`;   // the display face has no ²
    const t = f.toFixed(1) + " W/m²";
    c.strokeText(t, p[0], p[1] + 24*sc);
    c.fillStyle = f > 40 ? "#E88E52" : "#BEC5D1"; c.fillText(t, p[0], p[1] + 24*sc);
  }
}

/* floating zone readouts, drawn last so they are never hidden */
function labels(V, S, c) {
  const R = V.R, i = V.i;
  const at = [[10,5.9,2.9,0],[22,5,2.9,1],[7,12,2.9,2],[17.4,12,2.5,3]];
  c.textAlign = "center";
  for (const [x,y,z,k] of at) {
    const v = toCam([x,y,z], V.cam); if (v[1] < NEAR) continue;
    const p = proj(v, S), zz = R.zones[k], q = zz.hrs[i].total/1000;
    const sc = Math.max(0.85, Math.min(2.3, 11/v[1]));
    c.font = `700 ${Math.round(31*sc)}px ${FAM_DISP}`;
    c.lineWidth = Math.round(7*sc); c.strokeStyle = V.mode==="thermal" ? "#0F1B33" : PAL.sky;
    const t1 = (q>=0?"+":"") + q.toFixed(2) + " kW";
    c.strokeText(t1, p[0], p[1]); c.fillStyle = q<0 ? PAL.cold : PAL.ink; c.fillText(t1, p[0], p[1]);
    c.font = `${Math.round(15*sc)}px ${FAM_SANS}`;
    const ZA = ["صالة البيع والمحاسبة","منطقة الثلاجات","المخزن والاستلام","المكتب"];
    const zn = (typeof window !== "undefined" && window.LANG === "en") ? zz.name : ZA[k];
    c.strokeText(zn, p[0], p[1] + 23*sc);
    c.fillStyle = PAL.dim; c.fillText(zn, p[0], p[1] + 23*sc);
  }
}


/* Over the GPU picture the 2D canvas stays on top, transparent, and carries
   only the words: the signs, the system's names, each surface's flux and the
   zone loads — and, in the normal view, what each heat source is adding at
   this hour, so walking the shop still reads the numbers. */
function overlay(V) {
  const c = V.ctx, cv = V.canvas, Wd = cv.width, Ht = cv.height;
  c.clearRect(0, 0, Wd, Ht);
  if (!V.R) return;
  const S = { cx: Wd/2, cy: Ht/2, f: (Ht/2) / Math.tan(0.50) };
  const inOff = inOffice(V.cam);
  signText(V, S, c);
  if (V.mode === "loads") labels(V, S, c);
  if (V.mode === "thermal") fluxLabels(V, S, c);
  else if (inOff) { if (!V.fog) officeLabels(V, S, c); }
  else if (!V.fog) { hvacLabels(V, S, c); if (V.mode === "normal" && !V.probe) heatCallouts(V, S, c); }
  probeDraw(V, S, c);
}
function heatCallouts(V, S, c) {
  const R = V.R, i = V.i, e = R.env[i], Z = R.zones.map(z => z.hrs[i]);
  const sum = k => Z.reduce((s, z) => s + z[k], 0);
  const EN = (typeof window !== "undefined" && window.LANG === "en");
  const items = [
    [[5.5, 0.6, 2.35], "هواء حار يدخل من الباب", "Hot air in at the door", (Z[0].inf_s + Z[0].inf_l)/1000, 1],
    [[10.5, 6.5, 3.92], "السقف يُطلق حرارة النهار", "Roof giving back the day's heat", e.roof*326/350/1000, 1],
    [[15.5, 0.25, 2.6], "الزجاج والشمس", "Glass and sun", (e.glassSF+e.glassOF+e.solarSF+e.solarOF)/1000, 1],
    [[8.0, 3.0, 3.05], "الإضاءة", "Lighting", sum("lights")/1000, 1],
    [[11.0, 4.4, 1.95], "حرارة الناس", "Heat from people", (sum("people_s")+sum("people_l"))/1000, 1],
    [[22.9, 3.0, 2.05], "الثلاجات تسحب الحرارة", "Open cases pull heat out", -(Z[1].credit_s + Z[1].credit_l)/1000, -1],
    [[3.0, 2.2, 1.2], "أجهزة المحاسبة", "Checkout equipment", Z[0].equip/1000, 1]
  ];
  const store = [
    [[6.0, 12.0, 3.6], "إضاءة أخفت: ٧.١ واط/م²", "Dimmer lighting: 7.1 W/m²", Z[2].lights/1000, 1],
    [[12.5, 13.9, 1.6], "باب الاستلام المعزول", "Insulated receiving door", e.door/1000, 1],
    [[3.0, 12.4, 1.4], "عامل المخزن", "The stock clerk", (Z[2].people_s + Z[2].people_l)/1000, 1],
    [[8.0, 11.1, 3.4], "حمل المخزن كله", "Whole store-room load", Z[2].total/1000, 1]
  ];
  const inStore = V.cam.x < 14.9 && V.cam.y > 10.1;
  const list = inStore ? store : (V.cam.y > 10.1 ? [] : items);
  const vis = list.map(it => ({ it, v: toCam(it[0], V.cam) }))
    .filter(o => o.v[1] > 1.1 && o.v[1] < 15)
    .map(o => ({ ...o, p: proj(o.v, S) }))
    .filter(o => o.p[0] > 40 && o.p[0] < S.cx*2 - 40 && o.p[1] > 30 && o.p[1] < S.cy*2 - 30)
    .sort((a, b) => a.v[1] - b.v[1]).slice(0, 4);
  c.textAlign = "center";
  const placed = [];
  for (const { it, v, p } of vis) {
    const sc = Math.max(0.6, Math.min(1.45, 7.5/v[1])), warm = it[4] > 0;
    const col = warm ? "#C75F27" : "#2F5D99";
    const t1 = EN ? it[2] : it[1], t2 = (warm ? "+" : "−") + Math.abs(it[3]).toFixed(2) + " kW";
    c.font = `700 ${Math.round(22*sc)}px ${FAM_DISP}`;
    const w = Math.max(c.measureText(t2).width, (c.font = `${Math.round(13*sc)}px ${FAM_SANS}`, c.measureText(t1).width)) + 22*sc;
    const h = 50*sc, x = p[0] - w/2, y = p[1] - h - 14*sc;
    if (y < 4 || x < 4 || x + w > S.cx*2 - 4) continue;
    if (placed.some(q => x < q[0]+q[2]+6 && x+w+6 > q[0] && y < q[1]+q[3]+6 && y+h+6 > q[1])) continue;
    placed.push([x, y, w, h]);
    c.fillStyle = "rgba(255,252,246,.9)"; c.strokeStyle = col; c.lineWidth = 1.5*sc;
    c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, 9*sc) : c.rect(x, y, w, h); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(p[0], y + h); c.lineTo(p[0], p[1]); c.stroke();
    c.beginPath(); c.arc(p[0], p[1], 3.5*sc, 0, 6.2832); c.fillStyle = col; c.fill();
    c.fillStyle = "#3E5277"; c.font = `${Math.round(13*sc)}px ${FAM_SANS}`; c.fillText(t1, p[0], y + 18*sc);
    c.fillStyle = col; c.font = `700 ${Math.round(22*sc)}px ${FAM_DISP}`; c.fillText(t2, p[0], y + 42*sc);
  }
}
/* ── the probe: tap any surface to read the heat crossing it, like the
   thermometer in a PhET lab. The reading follows the hour as it changes. ── */
function camRay(V, sx, sy) {
  const cv = V.canvas, S = { cx: cv.width/2, cy: cv.height/2, f: (cv.height/2) / Math.tan(0.50) };
  const r = (sx - S.cx) / S.f, f = 1, u = -(sy - S.cy) / S.f, c = V.cam;
  const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), cy = Math.cos(c.yaw), sy2 = Math.sin(c.yaw);
  const fy = f*cp - u*sp, dz = f*sp + u*cp;
  return [r*cy + fy*sy2, -r*sy2 + fy*cy, dz];
}
function floorAt(V, sx, sy) {
  const d = camRay(V, sx, sy); if (d[2] >= -0.02) return null;
  const t = -V.cam.z / d[2]; const x = V.cam.x + d[0]*t, y = V.cam.y + d[1]*t;
  if (t > 25 || x < 0.3 || x > 24.7 || y < 0.3 || y > 13.7) return null;
  /* walk only as far as the path is clear, stopping short of a shelf
     rather than walking into its face */
  const dx = x - V.cam.x, dy = y - V.cam.y, L = Math.hypot(dx, dy), n = Math.ceil(L / 0.15);
  let ok = 0;
  for (let i = 1; i <= n; i++) { const t = i / n; if (!canStand(V.cam.x + dx*t, V.cam.y + dy*t)) break; ok = t; }
  const back = Math.max(0, ok - 0.5 / Math.max(L, 0.01));
  const gx = V.cam.x + dx*back, gy = V.cam.y + dy*back;
  if (Math.hypot(gx - V.cam.x, gy - V.cam.y) < 0.4) return { x, y, face: true };   // just turn to face it
  return { x: gx, y: gy };
}
function probeAt(V, sx, sy) {
  const d = camRay(V, sx, sy), o = [V.cam.x, V.cam.y, V.cam.z];
  let best = null;
  const tryPlane = (ax, val, name) => {
    if (Math.abs(d[ax]) < 1e-6) return;
    const t = (val - o[ax]) / d[ax]; if (t <= 0.05) return;
    const p = [o[0]+d[0]*t, o[1]+d[1]*t, o[2]+d[2]*t];
    if (p[0] < -0.01 || p[0] > 25.01 || p[1] < -0.01 || p[1] > 14.01 || p[2] < -0.01 || p[2] > 4.01) return;
    if (!best || t < best.t) best = { t, p, name };
  };
  tryPlane(2, 4, "roof"); tryPlane(2, 0, "floor");
  tryPlane(1, 0, "S"); tryPlane(1, 14, "N"); tryPlane(0, 0, "W"); tryPlane(0, 25, "E");
  // the open cases stand in front of the east wall
  if (Math.abs(d[0]) > 1e-6) { const t = (23.6 - o[0]) / d[0];
    if (t > 0.05 && o[0] < 23.6) { const p = [23.6, o[1]+d[1]*t, o[2]+d[2]*t];
      if (p[1] > 0.1 && p[1] < 10 && p[2] > 0 && p[2] < 1.9 && (!best || t < best.t)) best = { t, p, name: "case" }; } }
  if (!best) { V.probe = null; return null; }
  const [x, y, z] = best.p; let k = best.name;
  if (k === "S") k = (x > 4.5 && x < 6.5 && z < 2.3) ? "entry" : (x < 20 && z < 3) ? "glass" : "wallS";
  else if (k === "N") k = (x > 11.5 && x < 14.5 && z < 3) ? "door" : "wallN";
  else if (k === "E") k = "wallE"; else if (k === "W") k = "wallW";
  V.probe = { p: best.p, k };
  return V.probe;
}
function probeRead(V, k) {
  const R = V.R, i = V.i, e = R.env[i], U = R.U, EN = (typeof window !== "undefined" && window.LANG === "en");
  const inf = R.zones[0].hrs[i].inf_s + R.zones[0].hrs[i].inf_l;
  const cr = -(R.zones[1].hrs[i].credit_s + R.zones[1].hrs[i].credit_l);
  const T = {
    roof:  ["السقف", "Roof", e.roof, 350, U.roof],
    wallN: ["الجدار الشمالي", "North wall", e.wallN, 89, U.wall],
    wallS: ["الجدار الجنوبي", "South wall", e.wallS, 40, U.wall],
    wallE: ["الجدار الشرقي", "East wall", e.wallE, 56, U.wall],
    wallW: ["الجدار الغربي", "West wall", e.wallW, 56, U.wall],
    glass: ["زجاج الواجهة", "Storefront glass", e.glassSF + e.solarSF, 60, U.glass],
    door:  ["باب الاستلام", "Receiving door", e.door, 9, U.door],
    entry: ["مدخل الزبائن", "Customer entrance", inf, 0, 0],
    "case":["الثلاجات المفتوحة", "Open cases", -cr, 13, 0],
    floor: ["الأرضية", "Floor", 0, 350, 0]
  }[k];
  if (!T) return null;
  const nm = EN ? T[1] : T[0], W = T[2], A = T[3], u = T[4];
  let l1, l2;
  if (k === "floor") { l1 = EN ? "≈ 0 W/m²" : "≈ 0 W/m²"; l2 = EN ? "ground-contact gain is neglected in cooling" : "لا يُحسب في التبريد، ويُحسب طرفها في التدفئة"; }
  else if (k === "entry") { l1 = (W/1000).toFixed(2) + " kW"; l2 = EN ? "hot air entering with each opening" : "هواء حار يدخل مع كل فتح للباب"; }
  else { l1 = (W >= 0 ? "+" : "−") + Math.abs(W/A).toFixed(1) + " W/m²";
    l2 = (EN ? "total " : "") + (W >= 0 ? "+" : "−") + Math.abs(W).toFixed(0) + " W" + (u ? "  ·  U " + u.toFixed(2) : ""); }
  return { nm, l1, l2, warm: W >= 0 };
}
function probeDraw(V, S, c) {
  if (!V.probe || !V.R) return;
  const v = toCam(V.probe.p, V.cam); if (v[1] < NEAR) return;
  const p = proj(v, S), rd = probeRead(V, V.probe.k); if (!rd) return;
  const col = rd.warm ? "#C75F27" : "#2F5D99", sc = Math.max(0.85, Math.min(1.3, S.cy / 300));
  const pulse = 1 + 0.25 * Math.sin(V.t * 4);
  c.save();
  c.strokeStyle = col; c.lineWidth = 2*sc;
  c.beginPath(); c.arc(p[0], p[1], 9*sc*pulse, 0, 6.2832); c.stroke();
  c.beginPath(); c.moveTo(p[0]-15*sc, p[1]); c.lineTo(p[0]-4*sc, p[1]); c.moveTo(p[0]+4*sc, p[1]); c.lineTo(p[0]+15*sc, p[1]);
  c.moveTo(p[0], p[1]-15*sc); c.lineTo(p[0], p[1]-4*sc); c.moveTo(p[0], p[1]+4*sc); c.lineTo(p[0], p[1]+15*sc); c.stroke();
  c.textAlign = "center";
  c.font = `${Math.round(13*sc)}px ${FAM_SANS}`; const w1 = c.measureText(rd.nm).width;
  c.font = `${Math.round(12*sc)}px ${FAM_SANS}`; const w3 = c.measureText(rd.l2).width;
  c.font = `700 ${Math.round(24*sc)}px ${FAM_SANS}`; const w2 = c.measureText(rd.l1).width;
  const w = Math.max(w1, w2, w3) + 26*sc, h = 74*sc;
  let x = p[0] - w/2, y = p[1] - h - 22*sc;
  if (y < 6) y = p[1] + 22*sc;
  x = Math.max(6, Math.min(S.cx*2 - w - 6, x));
  c.fillStyle = "rgba(255,252,246,.95)";
  c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, 10*sc) : c.rect(x, y, w, h); c.fill(); c.stroke();
  c.fillStyle = "#3E5277"; c.font = `${Math.round(13*sc)}px ${FAM_SANS}`; c.fillText(rd.nm, x + w/2, y + 19*sc);
  const num = /^[+−≈0-9]/.test(rd.l1); c.direction = "ltr";
  c.fillStyle = col; c.font = `700 ${Math.round(24*sc)}px ${FAM_SANS}`; c.fillText(rd.l1, x + w/2, y + 46*sc);
  c.direction = /[\u0600-\u06FF]/.test(rd.l2) ? "rtl" : "ltr";
  c.fillStyle = "#3E5277"; c.font = `${Math.round(12*sc)}px ${FAM_SANS}`; c.fillText(rd.l2, x + w/2, y + 66*sc);
  c.restore();
}
/* ── per-frame update ────────────────────────────────────────────────────── */
function tick(V, dt) {
  V.t += dt;
  /* shoppers stroll along their aisle, pause at a shelf, turn back at the end */
  for (const p of V.people || []) {
    if (p.length < 5) continue;
    if (p[4] > 0) { p[4] -= dt; continue; }
    const nx = p[0] + p[2] * p[3] * dt;
    const near = Math.hypot(nx - V.cam.x, p[1] - V.cam.y) < 0.7;        // step aside for the visitor
    if (near) { p[4] = 0.8; continue; }
    p[0] = nx;
    if (p[0] > 19.2) { p[0] = 19.2; p[2] = -1; p[4] = 1 + Math.random() * 2; }
    if (p[0] < 1.6)  { p[0] = 1.6;  p[2] = 1;  p[4] = 1 + Math.random() * 2; }
    if (Math.random() < dt * 0.06) p[4] = 1.5 + Math.random() * 3;
  }
  STREAMS3.forEach(s => s.dots.forEach(d => { d.t += d.sp * dt; }));
  if (V.fly) {
    V.fly.t = Math.min(1, V.fly.t + dt*1.5);
    const e = V.fly.t < 0.5 ? 2*V.fly.t*V.fly.t : 1-Math.pow(-2*V.fly.t+2,2)/2;
    const a = V.fly.from, b = V.fly.to;
    let dy = b.yaw - a.yaw; while (dy > Math.PI) dy -= 2*Math.PI; while (dy < -Math.PI) dy += 2*Math.PI;
    V.cam.x = a.x + (b.x-a.x)*e; V.cam.y = a.y + (b.y-a.y)*e; V.cam.yaw = a.yaw + dy*e;
    if (V.fly.t >= 1) V.fly = null;
  } else {
    /* smooth motion, as in a game: speed and turning ease in and out,
       a look flick keeps gliding after the finger lifts, the view settles
       back to level, and a tap on the floor walks you there */
    const k = Math.min(1, dt * 7);
    let wantV = (V.walk || 0) * 2.2, wantT = (V.turn || 0) * 1.6;
    if (V.goto) {
      const dx = V.goto.x - V.cam.x, dy = V.goto.y - V.cam.y, dist = Math.hypot(dx, dy);
      if ((dist < 0.35 && !V.goto.face) || V.walk || V.turn) V.goto = null;
      else {
        const want = Math.atan2(dx, dy);
        let d = want - V.cam.yaw; while (d > Math.PI) d -= 2*Math.PI; while (d < -Math.PI) d += 2*Math.PI;
        wantT = Math.max(-2.2, Math.min(2.2, d * 3.2));
        wantV = V.goto.face ? 0 : (Math.abs(d) < 0.5 ? Math.min(2.0, dist * 1.6) : 0.2);
        if (V.goto.face && Math.abs(d) < 0.04) V.goto = null;
      }
    }
    V.vel = (V.vel || 0) + (wantV - (V.vel || 0)) * k;
    V.tvel = (V.tvel || 0) + (wantT - (V.tvel || 0)) * k;
    if (V.lookV && !V.dragging) {                       // glide after a flick
      V.cam.yaw += V.lookV[0] * dt; V.cam.pitch += V.lookV[1] * dt;
      const f = Math.pow(0.04, dt); V.lookV[0] *= f; V.lookV[1] *= f;
      if (Math.abs(V.lookV[0]) + Math.abs(V.lookV[1]) < 0.01) V.lookV = null;
    }
    if (!V.dragging) V.cam.pitch += (-0.04 - V.cam.pitch) * Math.min(1, dt * 1.2);   // settle to level
    V.cam.pitch = Math.max(-0.35, Math.min(0.3, V.cam.pitch));
    V.cam.yaw += V.tvel * dt;
    if (Math.abs(V.vel) > 0.01) {
      const sp = V.vel * dt;
      const nx = V.cam.x + Math.sin(V.cam.yaw)*sp, ny = V.cam.y + Math.cos(V.cam.yaw)*sp;
      const stuck = !canStand(V.cam.x, V.cam.y);   // never trap the camera
      if      (stuck || canStand(nx, ny)) { V.cam.x = nx; V.cam.y = ny; }
      else if (canStand(nx, V.cam.y))     { V.cam.x = nx; }
      else if (canStand(V.cam.x, ny))     { V.cam.y = ny; }
      else { V.vel = 0; V.goto = null; }
    }
    V.bob = (V.bob || 0) + Math.abs(V.vel) * dt * 7.5;           // a gentle step
    V.cam.z = 1.62 + Math.sin(V.bob) * 0.018 * Math.min(1, Math.abs(V.vel));
  }
  draw(V);
}

root.WALK = { floorAt, probeAt, probeRead, make, setR, tick, draw, flyTo, SPOTS, toCam, proj, NEAR, fogged, canStand, PAL, LAMPS, STREAMS3, thermalTone };

})(window);
