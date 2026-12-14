/* walk3.js — the walk-through drawn on the GPU (WebGL2).
   Same world, same camera, same collisions as walk.js; this file only draws.
   Per-pixel lighting from every pendant lamp and every open case, a sun that
   comes in only through the glass (the roof and walls cast its shadow), a
   lamp shadow map so the gondolas shade the aisle floor, a polished floor
   with a planar reflection, glass with a fresnel sheen, HDR bloom on the
   bulbs and the cases, ACES tone mapping, and ambient sound made in the
   browser (fans, the cases' compressors, the door). */
(function (root) {
"use strict";
const W = 25, D = 14, H = 4;

/* ── small matrix kit (column-major, as WebGL wants) ── */
const M = {
  mul(a, b) { const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k*4+r]*b[c*4+k]; o[c*4+r] = s; }
    return o; },
  persp(fy, asp, n, f) { const t = 1/Math.tan(fy/2), o = new Float32Array(16);
    o[0]=t/asp; o[5]=t; o[10]=(f+n)/(n-f); o[11]=-1; o[14]=2*f*n/(n-f); return o; },
  ortho(l, r, b, t, n, f) { const o = new Float32Array(16);
    o[0]=2/(r-l); o[5]=2/(t-b); o[10]=-2/(f-n); o[12]=-(r+l)/(r-l); o[13]=-(t+b)/(t-b); o[14]=-(f+n)/(f-n); o[15]=1; return o; },
  look(e, c, u) {
    let z=[e[0]-c[0],e[1]-c[1],e[2]-c[2]]; let L=Math.hypot(...z); z=z.map(v=>v/L);
    let x=[u[1]*z[2]-u[2]*z[1],u[2]*z[0]-u[0]*z[2],u[0]*z[1]-u[1]*z[0]]; L=Math.hypot(...x)||1; x=x.map(v=>v/L);
    const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
    const o=new Float32Array(16);
    o[0]=x[0];o[4]=x[1];o[8]=x[2]; o[1]=y[0];o[5]=y[1];o[9]=y[2]; o[2]=z[0];o[6]=z[1];o[10]=z[2];
    o[12]=-(x[0]*e[0]+x[1]*e[1]+x[2]*e[2]); o[13]=-(y[0]*e[0]+y[1]*e[1]+y[2]*e[2]); o[14]=-(z[0]*e[0]+z[1]*e[1]+z[2]*e[2]); o[15]=1;
    return o; }
};
const hex = h => { h = h.replace("#",""); return [parseInt(h.slice(0,2),16)/255, parseInt(h.slice(2,4),16)/255, parseInt(h.slice(4,6),16)/255]; };

/* ── shaders ── */
const VS_GEO = `#version 300 es
precision highp float;
in vec3 aPos; in vec3 aNor; in vec3 aCol; in vec4 aMat; in vec3 aTh;
uniform mat4 uVP, uLVP, uSVP; uniform vec3 uOff; uniform float uMirror;
out vec3 vP; out vec3 vN; out vec3 vC; out vec4 vM; out vec4 vL; out vec4 vS; out vec3 vT;
void main(){
  vec3 p = aPos + uOff; vec3 n = aNor;
  vP = p; vN = n; vC = aCol; vM = aMat; vT = aTh;
  if(uMirror > 0.5){ p.z = -p.z; }
  vL = uLVP * vec4(aPos + uOff, 1.0); vS = uSVP * vec4(aPos + uOff, 1.0);
  gl_Position = uVP * vec4(p, 1.0);
}`;
const FS_GEO = `#version 300 es
precision highp float;
in vec3 vP; in vec3 vN; in vec3 vC; in vec4 vM; in vec4 vL; in vec4 vS; in vec3 vT;
uniform vec3 uEye; uniform vec4 uLp[34]; uniform vec3 uLc[34]; uniform int uNL;
uniform sampler2D uLampSh; uniform sampler2D uSunSh; uniform sampler2D uRefl;
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSkyA; uniform vec3 uGndA;
uniform vec3 uFog; uniform float uFogD; uniform float uMirror; uniform vec2 uRes;
uniform float uThermal; uniform float uPass; uniform float uTime; uniform float uEmis;
out vec4 o;
float sh(sampler2D s, vec4 lp, float bias){
  vec3 q = lp.xyz/lp.w*0.5+0.5;
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.0;
  float t = 0.0; vec2 px = 1.0/vec2(textureSize(s,0));
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
    float d = texture(s, q.xy + vec2(i,j)*px*1.6).r;
    t += (q.z - bias > d) ? 0.0 : 1.0; }
  return t/9.0;
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  float kind = vM.z;                         // 0 solid, 1 floor, 2 glass, 3 cold air, 4 bulb
  if(uMirror > 0.5 && (kind > 0.5 && kind < 1.5)) discard;
  if(uPass < 0.5 && (kind > 1.5 && kind < 3.5)) discard;   // opaque pass skips see-through
  if(uPass > 0.5 && !(kind > 1.5 && kind < 3.5)) discard;
  vec3 N = normalize(vN);
  vec3 Vd = normalize(uEye - vP);
  if(dot(N, Vd) < 0.0) N = -N;
  vec3 alb = pow(vC, vec3(2.2));
  float rough = vM.x, emis = vM.y;
  float tileAO = 1.0;
  if(vM.w > 1.5 && vM.w < 2.5 && kind < 0.5 && abs(N.z) < 0.5){
    /* a shelf facing becomes a row of small packs: varied colours, a label
       band, a dark gap between packs, a little sheen */
    float u = abs(N.y) > 0.5 ? vP.x : vP.y;
    float pw = 0.072 + 0.03*hash(vec2(floor(u/0.4), floor(vP.z*3.0)));
    float id = floor(u/pw), f = fract(u/pw);
    float h1 = hash(vec2(id, floor(vP.z*3.3))), h2 = hash(vec2(id*1.37, floor(vP.z*3.3)+7.0));
    vec3 pal[6] = vec3[6](vec3(.93,.91,.86), vec3(.80,.16,.12), vec3(.16,.48,.30), vec3(.95,.74,.20), vec3(.18,.35,.66), vec3(.55,.25,.55));
    vec3 pk = h2 < 0.45 ? vC : pal[int(h2*12.0) % 6];
    alb = pow(pk, vec3(2.2)) * (0.78 + 0.35*h1);
    float v = fract(vP.z*3.3 + h1*0.3);
    float band = smoothstep(0.42, 0.45, v) * (1.0 - smoothstep(0.62, 0.65, v));
    alb = mix(alb, vec3(0.92,0.90,0.86), band*0.75);
    float txt = step(0.5, hash(vec2(floor(f*7.0)+id*9.0, floor(v*18.0)))) * band * step(0.15, f) * step(f, 0.85);
    alb *= 1.0 - 0.45*txt*step(0.5, fract(v*18.0));
    float gap = smoothstep(0.0, 0.07, f) * smoothstep(1.0, 0.93, f);
    alb *= mix(0.25, 1.0, gap);
    rough = min(rough, 0.35);
  } else if(vM.w > 3.5 && kind < 0.5){
    vec2 q = abs(N.z) > 0.5 ? vP.xy : (abs(N.x) > 0.5 ? vP.yz : vP.xz);
    vec2 g = abs(fract(q/0.3) - 0.5);
    float grout = smoothstep(0.46, 0.49, max(g.x, g.y));
    alb = mix(alb * (0.95 + 0.06*hash(floor(q/0.3))), pow(vec3(0.82,0.84,0.86), vec3(2.2)), grout*0.8);
    rough = mix(0.12, 0.8, grout);
  } else if(vM.w > 2.5 && kind < 0.5){
    /* suspended ceiling: 600 mm tiles in a light metal grid */
    vec2 g = abs(fract(vP.xy/0.6) - 0.5);
    float grid = smoothstep(0.47, 0.485, max(g.x, g.y));
    vec3 tile = pow(vec3(0.90,0.90,0.88), vec3(2.2)) * (0.94 + 0.08*hash(floor(vP.xy/0.6)));
    float dots = step(0.82, hash(floor(vP.xy*55.0))) * 0.06;           // the fissured texture of a mineral tile
    alb = mix(tile * (1.0 - dots), pow(vec3(0.80,0.81,0.83), vec3(2.2)), grid);
    tileAO = 1.0 - 0.15*grid;
  }
  // thermal lens: the surface carries its own flux colour, lit flat
  if(uThermal > 0.5){
    vec3 tc = pow(vT, vec3(2.2));
    float sh0 = 0.55 + 0.45*abs(dot(N, normalize(vec3(.3,-.4,.85))));
    vec3 col = tc*sh0*1.35;
    if(kind > 3.5) col = vec3(1.2,1.0,.8);
    float fd = 1.0 - exp(-length(uEye - vP)*0.03);
    o = vec4(mix(col, vec3(0.02,0.03,0.06), fd*0.6), 1.0); return;
  }
  if(kind > 3.5){ o = vec4(alb*emis*uEmis, 1.0); return; }   // bulbs, case lights
  // ambient: sky above, floor bounce below, weaker near the floor and in corners
  float ao = 1.0;
  if(abs(N.z) < 0.5) ao *= mix(0.55, 1.0, smoothstep(0.0, 0.7, vP.z));
  ao *= mix(0.72, 1.0, smoothstep(0.0, 0.6, 3.98 - vP.z));
  vec3 amb = mix(uGndA, uSkyA, N.z*0.5+0.5) * ao * tileAO;
  vec3 col = alb * amb;
  float lsh = sh(uLampSh, vL, 0.0025);
  float lampShade = mix(0.38, 1.0, lsh);
  float gloss = 1.0 - rough;
  float sp = mix(4.0, 90.0, gloss*gloss);
  for(int i=0;i<34;i++){
    if(i >= uNL) break;
    vec3 Lv = uLp[i].xyz - vP; float d2 = dot(Lv,Lv); vec3 L = Lv*inversesqrt(d2);
    float I = uLp[i].w / (1.0 + d2*1.1);
    if(uLp[i].z > 2.5) I *= mix(0.22, 1.0, smoothstep(-0.15, 0.25, -L.z));
    I *= smoothstep(110.0, 30.0, d2);
    float nd = max(dot(N,L), 0.0);
    float wrap = max((dot(N,L)+0.35)/1.35, 0.0);
    vec3 Hh = normalize(L + Vd);
    float s = pow(max(dot(N,Hh),0.0), sp) * gloss * (sp+8.0)/40.0;
    float occ = (uLp[i].z > 2.5) ? lampShade : 1.0;
    col += uLc[i] * I * occ * (alb * mix(nd, wrap, 0.35) + vec3(s)*0.35);
  }
  // the sun, which reaches the floor only through the glass
  if(uSunCol.r + uSunCol.g > 0.001){
    float ss = sh(uSunSh, vS, 0.0018);
    float nd = max(dot(N, uSunDir), 0.0);
    vec3 Hh = normalize(uSunDir + Vd);
    float s = pow(max(dot(N,Hh),0.0), sp) * gloss;
    col += uSunCol * ss * (alb*nd + vec3(s)*0.25);
  }
  col += alb * emis * uEmis;
  // the polished floor: a blurred planar reflection under a fresnel
  if(kind > 0.5 && kind < 1.5 && uMirror < 0.5){
    vec2 uv = gl_FragCoord.xy / uRes;
    float n = (hash(floor(vP.xy*24.0)) - 0.5) * 0.004;
    vec3 r = vec3(0.0); float w = 0.0;
    for(int k=-3;k<=3;k++){ float ww = 1.0 - abs(float(k))/4.0;
      r += texture(uRefl, uv + vec2(float(k)*0.0022 + n, n*0.5)).rgb * ww;
      r += texture(uRefl, uv + vec2(n, float(k)*0.0030)).rgb * ww; w += 2.0*ww; }
    r /= w;
    float fr = 0.06 + 0.55*pow(1.0 - max(dot(N, Vd), 0.0), 4.0);
    col = mix(col, r, fr * gloss);
    // tile joints
    vec2 g = abs(fract(vP.xy/0.6) - 0.5);
    col *= 1.0 - 0.10*smoothstep(0.485, 0.5, max(g.x, g.y));
  }
  float dist = length(uEye - vP);
  col = mix(col, uFog, 1.0 - exp(-dist*uFogD));
  o = vec4(col, 1.0);
}`;
const FS_GLASS = `#version 300 es
precision highp float;
in vec3 vP; in vec3 vN; in vec3 vC; in vec4 vM; in vec4 vL; in vec4 vS; in vec3 vT;
uniform vec3 uEye; uniform vec3 uSkyTop; uniform vec3 uSkyHor; uniform float uThermal; uniform float uAir;
out vec4 o;
void main(){
  float kind = vM.z;
  if(!(kind > 1.5 && kind < 3.5)) discard;
  vec3 N = normalize(vN); vec3 Vd = normalize(uEye - vP);
  if(dot(N,Vd) < 0.0) N = -N;
  if(kind > 2.5){                               // cold air from the diffusers
    if(uAir < 0.5) discard;
    o = vec4(vec3(0.35,0.65,1.0), vM.w*0.55*smoothstep(0.3, 3.8, vP.z)); return; }
  vec3 R = reflect(-Vd, N);
  vec3 sky = mix(uSkyHor, uSkyTop, clamp(R.z*1.6+0.2, 0.0, 1.0));
  float fr = 0.08 + 0.8*pow(1.0 - max(dot(N,Vd),0.0), 5.0);
  vec3 tint = pow(vC, vec3(2.2));
  if(uThermal > 0.5) tint = pow(vT, vec3(2.2));
  o = vec4(mix(tint*0.25, sky, fr), 0.14 + fr*0.55);
}`;
const VS_SHADOW = `#version 300 es
precision highp float;
in vec3 aPos; in vec4 aMat; uniform mat4 uLVP; uniform vec3 uOff; out float vZ; out float vK;
void main(){ vZ = aPos.z + uOff.z; vK = aMat.z; gl_Position = uLVP * vec4(aPos + uOff, 1.0); }`;
const FS_SHADOW = `#version 300 es
precision highp float;
in float vZ; in float vK; uniform float uMaxZ; out vec4 o;
void main(){ if(vZ > uMaxZ) discard; if(vK > 1.5 && vK < 3.5) discard; if(vK > 3.5) discard;
  o = vec4(gl_FragCoord.z, 0.0, 0.0, 1.0); }`;
const VS_QUAD = `#version 300 es
in vec2 aQ; out vec2 vUv; void main(){ vUv = aQ*0.5+0.5; gl_Position = vec4(aQ, 0.0, 1.0); }`;
const FS_SKY = `#version 300 es
precision highp float;
in vec2 vUv; uniform vec3 uF; uniform vec3 uR; uniform vec3 uU; uniform float uTx; uniform float uTy;
uniform vec3 uSkyTop; uniform vec3 uSkyHor; uniform vec3 uSkyLow; uniform float uStars; uniform vec3 uSunDir; uniform vec3 uSunCol;
out vec4 o;
float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
void main(){
  vec2 q = vUv*2.0-1.0;
  vec3 d = normalize(uF + q.x*uTx*uR + q.y*uTy*uU);
  float h = d.z;
  vec3 c = h > 0.0 ? mix(uSkyHor, uSkyTop, pow(clamp(h,0.,1.), 0.55)) : mix(uSkyHor, uSkyLow, clamp(-h*6.0,0.,1.));
  if(uStars > 0.5 && h > 0.05){ vec3 g = floor(d*220.0); float s = hash(g);
    if(s > 0.9965) c += vec3(0.9,0.85,0.8) * (s-0.9965)*260.0 * smoothstep(0.05,0.3,h); }
  float sd = max(dot(d, uSunDir), 0.0);
  c += uSunCol * (pow(sd, 900.0)*30.0 + pow(sd, 12.0)*0.25);
  o = vec4(c, 1.0);
}`;
const FS_BRIGHT = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D uT; out vec4 o;
void main(){ vec3 c = texture(uT, vUv).rgb; float l = max(max(c.r,c.g),c.b);
  o = vec4(c * smoothstep(0.85, 2.2, l), 1.0); }`;
const FS_BLUR = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D uT; uniform vec2 uDir; out vec4 o;
void main(){ vec3 s = texture(uT, vUv).rgb*0.227;
  s += texture(uT, vUv + uDir*1.385).rgb*0.316; s += texture(uT, vUv - uDir*1.385).rgb*0.316;
  s += texture(uT, vUv + uDir*3.231).rgb*0.070; s += texture(uT, vUv - uDir*3.231).rgb*0.070;
  o = vec4(s, 1.0); }`;
const FS_FINAL = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D uT; uniform sampler2D uB; uniform sampler2D uB2; uniform float uExp; uniform float uTime; out vec4 o;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
void main(){
  vec3 c = texture(uT, vUv).rgb + texture(uB, vUv).rgb*0.55 + texture(uB2, vUv).rgb*0.45;
  c = aces(c*uExp);
  vec2 q = vUv - 0.5; c *= 1.0 - dot(q,q)*0.55;
  c = pow(c, vec3(1.0/2.2));
  c += (fract(sin(dot(vUv*vec2(913.1,577.7)+uTime, vec2(12.9898,78.233)))*43758.5453) - 0.5)/255.0*2.0;
  o = vec4(c, 1.0);
}`;
const VS_PT = `#version 300 es
precision highp float;
in vec3 aPos; in vec3 aCol; uniform mat4 uVP; uniform float uH; out vec3 vC;
void main(){ vec4 p = uVP*vec4(aPos,1.0); gl_Position = p; gl_PointSize = clamp(uH*0.07/p.w, 3.0, 48.0); vC = aCol; }`;
const FS_PT = `#version 300 es
precision highp float;
in vec3 vC; out vec4 o;
void main(){ vec2 d = gl_PointCoord-0.5; float r = dot(d,d); if(r > 0.25) discard;
  float a = exp(-r*14.0); o = vec4(vC*a*2.2, a); }`;

/* ── surface materials: roughness, emission, kind ── */
const MAT = {
  floor:[0.18,0,1], glass:[0.05,0,2], door:[0.05,0,2], coldair:[1,0,3],
  caseLit:[0.4,2.6,0], screen:[0.3,1.6,0], lamp:[0.3,3,4], lampDim:[0.3,1.5,4], glow:[0.3,2,4],
  till:[0.35,0,0], ahu:[0.4,0,0], duct2:[0.35,0,0], duct3:[0.35,0,0], ductEnd:[0.35,0,0],
  case:[0.25,0,0], caseTrim:[0.3,0,0], shelf:[0.45,0,0], shelfTop:[0.5,0,0], prod:[0.6,0,0],
  desk:[0.45,0,0], cart:[0.3,0,0], wire:[0.25,0.5,0], tyre:[0.7,0,0], grip:[0.5,0,0], wcFloor:[0.15,0,0], wcTile:[0.12,0,0], porcelain:[0.1,0,0], chrome:[0.08,0.4,0], mirror:[0.03,0.8,0], frame:[0.3,0,0], streetLamp:[0.3,8,4], winLit:[0.4,1.6,0], tail:[0.4,1.2,0], carBody:[0.2,0,0], carGlass:[0.1,0,0], asphalt:[0.9,0,0], pipe:[0.35,0,0], roof:[0.85,0,0], officeCeil:[0.9,0,0]
};
const matOf = s => MAT[s] || [0.8, 0, 0];

function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, "aPos"); gl.bindAttribLocation(p, 1, "aNor"); gl.bindAttribLocation(p, 2, "aCol");
  gl.bindAttribLocation(p, 3, "aMat"); gl.bindAttribLocation(p, 4, "aTh"); gl.bindAttribLocation(p, 5, "aQ");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); const nm = a.name.replace(/\[0\]$/, ""); u[nm] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}

/* ── geometry: walk.js faces, plus pendant lamps, as one interleaved buffer ── */
const STRIDE = 16;           // pos3 nor3 col3 mat4 th3
function pushTri(a, P, n, c, m, t) {
  for (const p of P) a.push(p[0],p[1],p[2], n[0],n[1],n[2], c[0],c[1],c[2], m[0],m[1],m[2],m[3], t[0],t[1],t[2]);
}
function pushQuad(a, p, n, c, m, t) { pushTri(a, [p[0],p[1],p[2]], n, c, m, t); pushTri(a, [p[0],p[2],p[3]], n, c, m, t); }
function cyl(a, x, y, z0, z1, r0, r1, seg, c, m) {
  for (let k = 0; k < seg; k++) {
    const a0 = k/seg*Math.PI*2, a1 = (k+1)/seg*Math.PI*2;
    const p0=[x+Math.cos(a0)*r0,y+Math.sin(a0)*r0,z0], p1=[x+Math.cos(a1)*r0,y+Math.sin(a1)*r0,z0];
    const p2=[x+Math.cos(a1)*r1,y+Math.sin(a1)*r1,z1], p3=[x+Math.cos(a0)*r1,y+Math.sin(a0)*r1,z1];
    const am=(a0+a1)/2, n=[Math.cos(am),Math.sin(am),0.3];
    pushQuad(a, [p0,p1,p2,p3], n, c, m, c);
    pushTri(a, [[x,y,z1],p3,p2], [0,0,1], c, m, c);
    pushTri(a, [[x,y,z0],p1,p0], [0,0,-1], c, m, c);
  }
}
function buildGeo(V, set) {
  const a = [];
  const PAL = root.WALK.PAL;
  for (const q of V.faces) {
    if (q.above) continue;
    if (set === "out" && q.only === "in") continue;
    if (set === "in" && q.only === "out") continue;
    const col = hex(q.col || PAL[q.surf] || "#888888");
    const mm = matOf(q.surf);
    const m = [mm[0], mm[1], mm[2], q.alpha || 1];
    if (q.surf === "prod" || q.surf === "carton") m[3] = 2;            // packed goods: drawn as many small packs
    else if (q.surf === "roof" || q.surf === "officeCeil") m[3] = 3;   // ceiling tiles
    else if (q.surf === "wcTile" || q.surf === "wcFloor") m[3] = 4;    // small ceramic tiles
    pushQuad(a, q.p, q.n, col, m, col);
  }
  // pendant lamps: cord, shade, glowing bulb
  for (const L of root.WALK.LAMPS) {
    const shade = hex("#1F3762"), bulb = L.dim ? [1.0,0.78,0.6] : [1.0,0.86,0.7];
    cyl(a, L.x, L.y, 3.24, 3.98, 0.008, 0.008, 4, hex("#3E5277"), [0.5,0,0,1]);
    cyl(a, L.x, L.y, 3.05, 3.25, 0.30, 0.09, 14, shade, [0.3,0,0,1]);
    cyl(a, L.x, L.y, 2.98, 3.07, 0.11, 0.11, 10, bulb, [0.2, L.dim ? 7 : 14, 4, 1]);
  }
  // ground outside the building, and a kerb
  pushQuad(a, [[-40,-40,-0.02],[65,-40,-0.02],[65,55,-0.02],[-40,55,-0.02]], [0,0,1], hex("#3A4253"), [0.9,0,0,1], hex("#3A4253"));
  pushQuad(a, [[-2,-3,0.01],[27,-3,0.01],[27,-0.02,0.01],[-2,-0.02,0.01]], [0,0,1], hex("#8E8A86"), [0.85,0,0,1], hex("#8E8A86"));
  return new Float32Array(a);
}
function person(a, x, y, k) {
  /* three kinds of shopper, as in a Qassim grocery: a white thobe with a
     red shemagh, a black abaya with a headscarf, and everyday clothes */
  const kind = k % 3, M = [0.7,0,0,1], S = [0.55,0,0,1];
  const skin = hex(["#C8946A","#9B6A48","#E0B48C","#B07A55"][k % 4]);
  const ball = (cx, cy, cz, r, c) => {               // a sphere from stacked rings
    const n = 6;
    for (let i = 0; i < n; i++) {
      const t0 = -Math.PI/2 + i/n*Math.PI, t1 = -Math.PI/2 + (i+1)/n*Math.PI;
      cyl(a, cx, cy, cz + Math.sin(t0)*r, cz + Math.sin(t1)*r, Math.cos(t0)*r + 0.002, Math.cos(t1)*r + 0.002, 12, c, S);
    }
  };
  const h = 0.94 + (k % 5) * 0.025;                  // heights vary a little
  const Z = v => v * h;
  if (kind === 0) {                                  // thobe and shemagh
    const white = hex("#F2EFE8"), red = hex("#B8312F");
    cyl(a, x, y, 0, Z(0.06), 0.13, 0.13, 10, hex("#3A2A22"), M);               // sandals
    cyl(a, x, y, Z(0.04), Z(1.0), 0.25, 0.19, 14, white, M);                    // robe, widening at the hem
    cyl(a, x, y, Z(1.0), Z(1.46), 0.19, 0.17, 14, white, M);                    // chest
    cyl(a, x - 0.24, y, Z(0.92), Z(1.42), 0.05, 0.065, 8, white, M);           // arms
    cyl(a, x + 0.24, y, Z(0.92), Z(1.42), 0.05, 0.065, 8, white, M);
    cyl(a, x, y, Z(1.46), Z(1.53), 0.06, 0.06, 8, skin, S);
    ball(x, y, Z(1.64), 0.11, skin);
    for (let i = 0; i < 3; i++) {                                               // shemagh over the crown
      const t0 = i/3*Math.PI/2, t1 = (i+1)/3*Math.PI/2, r = 0.125;
      cyl(a, x, y, Z(1.64) + Math.sin(t0)*r, Z(1.64) + Math.sin(t1)*r, Math.cos(t0)*r + 0.01, Math.cos(t1)*r + 0.01, 14, i % 2 ? red : hex("#E9E2D6"), M);
    }
    cyl(a, x, y, Z(1.69), Z(1.715), 0.128, 0.128, 14, hex("#1A1A1A"), M);      // agal
  } else if (kind === 1) {                           // abaya and headscarf
    const blk = hex("#16181F");
    cyl(a, x, y, 0, Z(1.0), 0.26, 0.17, 14, blk, M);
    cyl(a, x, y, Z(1.0), Z(1.44), 0.17, 0.16, 14, blk, M);
    cyl(a, x - 0.22, y, Z(0.9), Z(1.4), 0.06, 0.07, 8, blk, M);
    cyl(a, x + 0.22, y, Z(0.9), Z(1.4), 0.06, 0.07, 8, blk, M);
    ball(x, y, Z(1.6), 0.125, blk);
    cyl(a, x + 0.0, y - 0.105, Z(1.56), Z(1.66), 0.035, 0.035, 6, skin, S);     // face showing at the front
  } else {                                           // everyday clothes
    const shirts = ["#C75F27","#2B4C7E","#4D77AA","#8E5A3C","#6A7C99","#2F6B5A"];
    const c = hex(shirts[k % shirts.length]), pants = hex(["#1C2333","#3B3F4A","#2B2F3A"][k % 3]);
    cyl(a, x - 0.08, y, 0, Z(0.86), 0.075, 0.085, 8, pants, M);                // legs
    cyl(a, x + 0.08, y, 0, Z(0.86), 0.075, 0.085, 8, pants, M);
    cyl(a, x - 0.08, y - 0.03, 0, Z(0.06), 0.09, 0.09, 8, hex("#E9E4DA"), M);  // trainers
    cyl(a, x + 0.08, y - 0.03, 0, Z(0.06), 0.09, 0.09, 8, hex("#E9E4DA"), M);
    cyl(a, x, y, Z(0.84), Z(1.46), 0.19, 0.18, 14, c, M);
    cyl(a, x - 0.235, y, Z(0.9), Z(1.42), 0.05, 0.06, 8, c, M);
    cyl(a, x + 0.235, y, Z(0.9), Z(1.42), 0.05, 0.06, 8, c, M);
    cyl(a, x, y, Z(1.46), Z(1.53), 0.06, 0.06, 8, skin, S);
    ball(x, y, Z(1.64), 0.11, skin);
    cyl(a, x, y, Z(1.68), Z(1.77), 0.112, 0.07, 12, hex("#1E1A17"), S);       // hair
  }
  if (k % 4 === 1) {                                 // some carry a basket
    const bk = hex("#C75F27");
    cyl(a, x + 0.3, y, Z(0.72), Z(0.9), 0.11, 0.13, 10, bk, M);
  }
}

/* ── renderer ── */
function make(canvas, V) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const hdr = !!gl.getExtension("EXT_color_buffer_float");
  gl.getExtension("OES_texture_float_linear");
  const P = {
    geo: compile(gl, VS_GEO, FS_GEO), glass: compile(gl, VS_GEO, FS_GLASS), sh: compile(gl, VS_SHADOW, FS_SHADOW),
    sky: compile(gl, VS_QUAD, FS_SKY), bright: compile(gl, VS_QUAD, FS_BRIGHT), blur: compile(gl, VS_QUAD, FS_BLUR),
    fin: compile(gl, VS_QUAD, FS_FINAL), pt: compile(gl, VS_PT, FS_PT)
  };
  const mkVao = data => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const s = STRIDE*4;
    [[0,3,0],[1,3,12],[2,3,24],[3,4,36],[4,3,52]].forEach(([i,n,o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, s, o); });
    gl.bindVertexArray(null);
    return { vao, b, n: data.length / STRIDE };
  };
  const G = { out: mkVao(buildGeo(V, "out")), in: mkVao(buildGeo(V, "in")) };
  const ppl = [];
  for (let k = 0; k < 40; k++) { const a = []; person(a, 0, 0, k); ppl.push(mkVao(new Float32Array(a))); }
  // full-screen quad
  const qv = gl.createVertexArray(); gl.bindVertexArray(qv);
  const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  // particles
  const pv = gl.createVertexArray(); gl.bindVertexArray(pv);
  const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 24, 12);
  gl.bindVertexArray(null);

  const tex = (w, h, f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    const fmt = f || (hdr ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]);
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt[0], w, h, 0, fmt[1], fmt[2], null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t; };
  const fbo = (w, h, depth, f) => { const f0 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f0);
    const t = tex(w, h, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let rb = null;
    if (depth) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { f: f0, t, w, h, rb }; };
  const SH = 2048;
  const shF = hdr ? [gl.R32F || gl.RGBA16F, gl.RED, gl.FLOAT] : null;
  let lampSh, sunSh;
  try { lampSh = fbo(SH, SH, true, hdr ? [gl.R32F, gl.RED, gl.FLOAT] : undefined); sunSh = fbo(SH, SH, true, hdr ? [gl.R32F, gl.RED, gl.FLOAT] : undefined); }
  catch (e) { lampSh = fbo(SH, SH, true); sunSh = fbo(SH, SH, true); }
  [lampSh, sunSh].forEach(s => { gl.bindTexture(gl.TEXTURE_2D, s.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); });
  const R = { gl, P, G, ppl, qv, pv, pb, fbo, lampSh, sunSh, hdr, size: [0,0], t: 0, shKey: "" };
  return R;
}

function resize(R, w, h) {
  if (R.size[0] === w && R.size[1] === h) return;
  R.size = [w, h];
  const gl = R.gl;
  ["main","refl","b1","b2","c1","c2"].forEach(k => { if (R[k]) { gl.deleteFramebuffer(R[k].f); gl.deleteTexture(R[k].t); if (R[k].rb) gl.deleteRenderbuffer(R[k].rb); } });
  R.main = R.fbo(w, h, true);
  /* anti-aliasing: the scene is drawn into a multisampled buffer and resolved
     into the texture the bloom and tone-mapping read, so edges are smooth */
  if (R.ms) { gl.deleteFramebuffer(R.ms.f); gl.deleteRenderbuffer(R.ms.c); gl.deleteRenderbuffer(R.ms.d); R.ms = null; }
  try {
    const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
    if (n > 1) {
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      const c = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, R.hdr ? gl.RGBA16F : gl.RGBA8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
      const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) R.ms = { f, c, d, w, h };
      else { gl.deleteFramebuffer(f); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  } catch (e) { R.ms = null; }
  R.refl = R.fbo(Math.max(2, w>>1), Math.max(2, h>>1), true);
  R.b1 = R.fbo(Math.max(2, w>>2), Math.max(2, h>>2)); R.b2 = R.fbo(Math.max(2, w>>2), Math.max(2, h>>2));
  R.c1 = R.fbo(Math.max(2, w>>4), Math.max(2, h>>4)); R.c2 = R.fbo(Math.max(2, w>>4), Math.max(2, h>>4));
}

/* light, sky and sun for an hour of the design day */
function env(hour, mode) {
  const h = hour;
  const day = h >= 6 && h <= 18;
  const k = day ? Math.sin(Math.PI*(h-6)/12) : 0;
  // sun: east at 6, south-ish high at noon, west at 18 (Al-Qassim, 21 July)
  const az = (h - 12) / 6 * Math.PI/2;            // 0 = due south
  const el = Math.max(0.05, k) * 1.35;
  const sd = [Math.sin(az)*Math.cos(el), -Math.cos(az)*Math.cos(el)*0.35 - 0.25, Math.sin(el)];
  const L = Math.hypot(...sd); const sunDir = sd.map(v => v/L);
  const dusk = (h >= 17 && h <= 20) || (h >= 5 && h <= 7);
  let skyTop, skyHor, skyLow, sunCol, skyA, gndA, fog, exp;
  if (day) {
    skyTop = [0.20,0.42,0.80]; skyHor = [0.95,0.86,0.72]; skyLow = [0.35,0.33,0.33];
    sunCol = [3.2*k+0.3, 2.9*k+0.2, 2.4*k+0.1]; skyA = [0.30,0.33,0.38]; gndA = [0.18,0.15,0.13]; fog = [0.80,0.74,0.66]; exp = 1.0;
  } else {
    skyTop = [0.01,0.025,0.07]; skyHor = dusk ? [0.85,0.38,0.14] : [0.10,0.13,0.24]; skyLow = [0.03,0.03,0.05];
    sunCol = [0,0,0]; skyA = [0.06,0.07,0.11]; gndA = [0.07,0.05,0.04]; fog = dusk ? [0.18,0.13,0.14] : [0.04,0.05,0.09]; exp = 1.15;
  }
  if (mode === "thermal") { skyTop = [0.01,0.02,0.05]; skyHor = [0.04,0.06,0.12]; sunCol = [0,0,0]; }
  return { day, sunDir, sunCol, skyTop, skyHor, skyLow, skyA, gndA, fog, exp, stars: !day };
}

function draw(R, V, canvas) {
  const gl = R.gl, P = R.P;
  const w = canvas.width, h = canvas.height;
  resize(R, w, h);
  R.t += 0.016;
  const cam = V.cam, hour = V.hour || 20, mode = V.mode || "normal";
  const E = env(hour, mode);
  const inOff = cam.x > 15 && cam.x < 19 && cam.y > 10 && cam.y < 14;
  const G = inOff ? R.G.in : R.G.out;
  // camera
  const cp = Math.cos(cam.pitch), spch = Math.sin(cam.pitch);
  const fwd = [Math.sin(cam.yaw)*cp, Math.cos(cam.yaw)*cp, spch];
  const right = [Math.cos(cam.yaw), -Math.sin(cam.yaw), 0];
  const up = [right[1]*fwd[2]-right[2]*fwd[1], right[2]*fwd[0]-right[0]*fwd[2], right[0]*fwd[1]-right[1]*fwd[0]];
  const eye = [cam.x, cam.y, cam.z];
  const fov = 1.0, asp = w / h;
  const VP = M.mul(M.persp(fov, asp, 0.05, 120), M.look(eye, [eye[0]+fwd[0], eye[1]+fwd[1], eye[2]+fwd[2]], [0,0,1]));
  // mirrored camera for the floor reflection: reflect the world, same camera
  // lamp shadow: straight down with a little tilt, all lamps share it
  const LVP = M.mul(M.ortho(-15, 15, -10, 10, 0.1, 30), M.look([12.5+1.2, 7+0.8, 14], [12.5, 7, 0], [0,1,0]));
  const sd = E.sunDir;
  const SVP = M.mul(M.ortho(-26, 26, -26, 26, 0.1, 90), M.look([12.5+sd[0]*40, 7+sd[1]*40, sd[2]*40], [12.5, 7, 0], [0,0,1]));
  // lights
  const lp = [], lc = [];
  for (const L of root.WALK.LAMPS) { lp.push(L.x, L.y, 2.95, L.dim ? 1.2 : 2.3); lc.push(1.0, 0.72, 0.48); }
  for (const y of [1.0, 3.0, 5.0, 7.0, 9.0]) { lp.push(23.2, y, 1.2, 1.5); lc.push(0.45, 0.68, 1.0); }
  if (inOff) { lp.push(16.9, 11.6, 1.6, 1.8); lc.push(1.0, 0.8, 0.6); }
  const NL = lp.length / 4;
  // shadow maps, redrawn only when the hour or the room set changes
  const key = hour + "|" + inOff;
  const shadowPass = (S, mat, maxZ) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.viewport(0, 0, S.w, S.h);
    gl.clearColor(1,1,1,1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    gl.useProgram(P.sh.p); gl.uniformMatrix4fv(P.sh.u.uLVP, false, mat); gl.uniform1f(P.sh.u.uMaxZ, maxZ);
    gl.uniform3f(P.sh.u.uOff, 0, 0, 0);
    gl.bindVertexArray(G.vao); gl.drawArrays(gl.TRIANGLES, 0, G.n);
  };
  if (R.shKey !== key) { shadowPass(R.lampSh, LVP, 2.7); shadowPass(R.sunSh, SVP, 9); R.shKey = key; }

  const geoPass = (target, mirror, pass, prog) => {
    const Pg = prog || P.geo;
    gl.useProgram(Pg.p);
    const u = Pg.u;
    gl.uniformMatrix4fv(u.uVP, false, VP);
    if (u.uLVP) gl.uniformMatrix4fv(u.uLVP, false, LVP);
    if (u.uSVP) gl.uniformMatrix4fv(u.uSVP, false, SVP);
    gl.uniform3fv(u.uEye, eye);
    if (u.uMirror) gl.uniform1f(u.uMirror, mirror ? 1 : 0);
    if (u.uOff) gl.uniform3f(u.uOff, 0, 0, 0);
    if (u.uLp) { gl.uniform4fv(u.uLp, new Float32Array(lp)); gl.uniform3fv(u.uLc, new Float32Array(lc)); gl.uniform1i(u.uNL, NL); }
    if (u.uSunDir) { gl.uniform3fv(u.uSunDir, E.sunDir); gl.uniform3fv(u.uSunCol, E.sunCol); }
    if (u.uSkyA) { gl.uniform3fv(u.uSkyA, E.skyA); gl.uniform3fv(u.uGndA, E.gndA); }
    if (u.uFog) { gl.uniform3fv(u.uFog, E.fog); gl.uniform1f(u.uFogD, E.day ? 0.006 : 0.012); }
    if (u.uRes) gl.uniform2f(u.uRes, target.w, target.h);
    if (u.uThermal) gl.uniform1f(u.uThermal, mode === "thermal" ? 1 : 0);
    if (u.uPass !== undefined && u.uPass) gl.uniform1f(u.uPass, pass);
    if (u.uTime) gl.uniform1f(u.uTime, R.t);
    if (u.uEmis) gl.uniform1f(u.uEmis, 1.0);
    if (u.uSkyTop) { gl.uniform3fv(u.uSkyTop, E.skyTop); gl.uniform3fv(u.uSkyHor, E.skyHor); }
    if (u.uAir) gl.uniform1f(u.uAir, mode === "airflow" ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.lampSh.t); if (u.uLampSh) gl.uniform1i(u.uLampSh, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.sunSh.t); if (u.uSunSh) gl.uniform1i(u.uSunSh, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, target === R.refl ? R.c1.t : R.refl.t); if (u.uRefl) gl.uniform1i(u.uRefl, 2);
    gl.bindVertexArray(G.vao); gl.drawArrays(gl.TRIANGLES, 0, G.n);
    if (pass === 0) {
      const ppl = inOff ? [[16.95, 12.66]] : (V.people || []);
      ppl.forEach((p, k) => { if (!inOff && Math.hypot(p[0] - V.cam.x, p[1] - V.cam.y) < 1.6) return;   // never stand inside the visitor
        gl.uniform3f(u.uOff, p[0], p[1], 0); const pm = R.ppl[k % R.ppl.length]; gl.bindVertexArray(pm.vao); gl.drawArrays(gl.TRIANGLES, 0, pm.n); });
      gl.uniform3f(u.uOff, 0, 0, 0);
    }
  };
  const sky = (target) => {
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.useProgram(P.sky.p); const u = P.sky.u;
    const ty = Math.tan(fov/2), tx = ty*asp;
    gl.uniform3fv(u.uF, fwd); gl.uniform3fv(u.uR, right); gl.uniform3fv(u.uU, up);
    gl.uniform1f(u.uTx, tx); gl.uniform1f(u.uTy, ty);
    gl.uniform3fv(u.uSkyTop, E.skyTop); gl.uniform3fv(u.uSkyHor, E.skyHor); gl.uniform3fv(u.uSkyLow, E.skyLow);
    gl.uniform1f(u.uStars, E.stars ? 1 : 0); gl.uniform3fv(u.uSunDir, E.sunDir); gl.uniform3fv(u.uSunCol, E.sunCol);
    gl.bindVertexArray(R.qv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
  };
  // 1) reflection (world mirrored in the floor), half resolution
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.refl.f); gl.viewport(0, 0, R.refl.w, R.refl.h);
  gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  sky(R.refl);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
  if (mode !== "thermal") geoPass(R.refl, true, 0);
  // 2) main HDR pass
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.ms ? R.ms.f : R.main.f); gl.viewport(0, 0, w, h);
  gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  sky(R.main);
  geoPass(R.main, false, 0);
  // 3) see-through: glass and the cold air, blended, depth kept
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  geoPass(R.main, false, 1, P.glass);
  // 4) moving air in the airflow lens
  if (mode === "airflow" && root.WALK.STREAMS3) {
    const arr = [];
    for (const s of root.WALK.STREAMS3) {
      const c = s.mark === "cold" ? [0.45, 0.75, 1.3] : [1.4, 0.6, 0.25];
      for (const d of s.dots) for (let j = 0; j < 7; j++) { const p = s.trk[d.lane].at(d.t - j*0.014 + 1); const f = 1 - j/7; arr.push(p[0], p[1], p[2], c[0]*f, c[1]*f, c[2]*f); }
    }
    gl.useProgram(P.pt.p); gl.uniformMatrix4fv(P.pt.u.uVP, false, VP); gl.uniform1f(P.pt.u.uH, h);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.bindVertexArray(R.pv); gl.drawArrays(gl.POINTS, 0, arr.length/6);
  }
  gl.depthMask(true); gl.disable(gl.BLEND);
  if (R.ms) {   // resolve the multisampled picture
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.main.f);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
  }
  // 5) bloom: bright pass, two blur levels
  gl.disable(gl.DEPTH_TEST);
  const full = (prog, target, setup) => { gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
    gl.viewport(0, 0, target ? target.w : w, target ? target.h : h); gl.useProgram(prog.p); setup(prog.u);
    gl.bindVertexArray(R.qv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  full(P.bright, R.b1, u => { bind(0, R.main.t); gl.uniform1i(u.uT, 0); });
  for (let k = 0; k < 2; k++) {
    full(P.blur, R.b2, u => { bind(0, R.b1.t); gl.uniform1i(u.uT, 0); gl.uniform2f(u.uDir, 1/R.b1.w, 0); });
    full(P.blur, R.b1, u => { bind(0, R.b2.t); gl.uniform1i(u.uT, 0); gl.uniform2f(u.uDir, 0, 1/R.b1.h); });
  }
  full(P.blur, R.c2, u => { bind(0, R.b1.t); gl.uniform1i(u.uT, 0); gl.uniform2f(u.uDir, 1/R.c2.w, 0); });
  for (let k = 0; k < 2; k++) {
    full(P.blur, R.c1, u => { bind(0, R.c2.t); gl.uniform1i(u.uT, 0); gl.uniform2f(u.uDir, 0, 1/R.c1.h); });
    full(P.blur, R.c2, u => { bind(0, R.c1.t); gl.uniform1i(u.uT, 0); gl.uniform2f(u.uDir, 1/R.c2.w, 0); });
  }
  // 6) to the screen: tone map, vignette, a little grain
  full(P.fin, null, u => { bind(0, R.main.t); bind(1, R.b1.t); bind(2, R.c2.t);
    gl.uniform1i(u.uT, 0); gl.uniform1i(u.uB, 1); gl.uniform1i(u.uB2, 2); gl.uniform1f(u.uExp, E.exp); gl.uniform1f(u.uTime, R.t % 10); });
  // screen positions for the HTML labels
  R.project = p => { const x = VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12], y = VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13], ww = VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];
    if (ww <= 0.05) return null; return [(x/ww*0.5+0.5), (1-(y/ww*0.5+0.5))]; };
}

/* thermal colours per vertex, rebuilt when the hour or the inputs change */
function setThermal(R, V) {
  if (!root.WALK.thermalTone) return;
  const gl = R.gl;
  for (const [set, G] of [["out", R.G.out], ["in", R.G.in]]) {
    const d = buildGeo(V, set);
    let i = 0;
    for (const q of V.faces) {
      if (q.above) continue;
      if (set === "out" && q.only === "in") continue;
      if (set === "in" && q.only === "out") continue;
      const tc = root.WALK.thermalTone(V, q.surf) || "#424861";
      const m = /^rgb\((\d+),(\d+),(\d+)\)/.exec(tc);            // thermalTone answers in rgb(), not hex
      const t = m ? [m[1]/255, m[2]/255, m[3]/255] : hex(tc);
      for (let k = 0; k < 6; k++) { const o = (i + k)*STRIDE + 13; d[o] = t[0]; d[o+1] = t[1]; d[o+2] = t[2]; }
      i += 6;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, G.b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
  }
}

/* ── ambient sound, made in the browser ── */
function sound() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const ac = new AC(), master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
  const noise = () => { const n = ac.createBuffer(1, ac.sampleRate*3, ac.sampleRate), d = n.getChannelData(0);
    let b = 0; for (let i = 0; i < d.length; i++) { b = (b + 0.02*(Math.random()*2-1)) / 1.02; d[i] = b*3.5; }
    const s = ac.createBufferSource(); s.buffer = n; s.loop = true; return s; };
  // supply fans: low rushing air
  const fan = noise(), fl = ac.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 520;
  const fg = ac.createGain(); fg.gain.value = 0.55; fan.connect(fl).connect(fg).connect(master); fan.start();
  // the cases' compressors: a soft mains-frequency hum, louder near the east wall
  const hum = ac.createOscillator(); hum.type = "sine"; hum.frequency.value = 100;
  const hum2 = ac.createOscillator(); hum2.type = "triangle"; hum2.frequency.value = 200;
  const hg = ac.createGain(); hg.gain.value = 0; hum.connect(hg); const h2g = ac.createGain(); h2g.gain.value = 0.25; hum2.connect(h2g).connect(hg); hg.connect(master);
  hum.start(); hum2.start();
  // street air at the door
  const st = noise(), sf = ac.createBiquadFilter(); sf.type = "bandpass"; sf.frequency.value = 900; sf.Q.value = 0.4;
  const sg = ac.createGain(); sg.gain.value = 0; st.connect(sf).connect(sg).connect(master); st.start();
  return { ac, master, hg, sg, fg,
    set(on) { if (on && ac.state === "suspended") ac.resume(); master.gain.setTargetAtTime(on ? 0.35 : 0, ac.currentTime, 0.4); },
    at(cam) { const dc = Math.max(0, 1 - Math.max(0, 22.6 - cam.x)/8);
      hg.gain.setTargetAtTime(0.03 + 0.10*dc, ac.currentTime, 0.3);
      const dd = Math.hypot(cam.x - 5.5, cam.y - 0); sg.gain.setTargetAtTime(Math.max(0, 1 - dd/6)*0.6, ac.currentTime, 0.3); } };
}

root.WALK3 = { make, draw, setThermal, sound };
})(window);
