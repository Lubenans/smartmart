/* i18n.js — one language at a time.
   Arabic mode: formal Arabic only (unit symbols allowed).
   English mode: English only.
   Works on the rendered DOM: dictionary lookup (numbers as #), then
   "Arabic · English" splitting, then hiding a sub-label that only repeats
   its sibling in the other language. */
(function(){
const AR=/[؀-ۿ]/;
const ALLOW=/(?:W\/m²·K|m²·K\/W|W\/m·K|W\/m²|Btu\/h·ft²|BTU\/h|Btu\/h|kWh|MWh|kW|Wh|kPa|g\/kg|L\/s|m²|m³|ft³|ft²|°C|mm|cm|km|Pa|W|m|K|h|U|R|Q|k|S|L|ΔT|ΔW|TR|CLTD|SHGF|CLF|SC|SLF|LPD|BF|N|q|P|F|V|A|O|max|corr|ME)/g;
const MODELS=/ARSA50UHTCZ|ARSA18UMTBZ|ABNW60LM3T6|ARSH18KLTAZ/g;
function latin(t){
  return /[A-Za-z]/.test(t.replace(MODELS,"").replace(new RegExp("(^|[^A-Za-z])"+ALLOW.source+"(?![A-Za-z])","g"),"$1"));
}
const NUM=/[0-9]+(?:[.,][0-9]+)*|[٠-٩]+(?:[٫٬.,][٠-٩]+)*/g;
function keyOf(t){return t.replace(/\s+/g," ").trim().replace(NUM,"#");}
function fill(v,nums){
  if(/\{\d+\}/.test(v)) return v.replace(/\{(\d+)\}/g,(m,i)=>nums[+i]!==undefined?nums[+i]:"");
  let i=0; return v.replace(/#/g,()=>nums[i]!==undefined?nums[i++]:"");
}
const D=window.I18N_DICT||{ar:{},en:{}};
function lookup(lang,t){
  const n=t.replace(/\s+/g," ").trim();
  const d=D[lang];
  if(d[n]!==undefined) return d[n];
  const k=keyOf(n);
  if(d[k]!==undefined) return fill(d[k],n.match(NUM)||[]);
  return null;
}
function split(lang,t){
  const parts=t.split(/\s+[·\/]\s+/);
  if(parts.length<2) return null;
  if(parts.some(p=>latin(p)&&AR.test(p))) return null;
  const own=p=> lang==="ar"? AR.test(p) : /[A-Za-z]/.test(p)&&!AR.test(p);
  const bad=p=> lang==="ar"? latin(p) : AR.test(p);
  const keep=parts.filter(own);
  if(!keep.length||!parts.some(bad)) return null;
  return keep.join(" · ");
}
const REC=new WeakMap(); const MISS=new Map();
function wrong(lang,t){return lang==="ar"? latin(t) : AR.test(t);}
function skipped(n){ let e=n.nodeType===1?n:n.parentElement; while(e){ if(e.hasAttribute&&e.hasAttribute("data-i18n-skip")) return true; e=e.parentElement;} return false; }
function doText(n,lang){
  if(skipped(n)) return;
  const r=REC.get(n);
  const src=(r&&n.nodeValue===r.out)? r.src : n.nodeValue;
  const t=src.replace(/\s+/g," ").trim();
  let out=src;
  if(t){
    let v=lookup(lang,t);
    if(v===null && wrong(lang,t)){ const s=split(lang,t); if(s!==null){ v=lookup(lang,s); if(v===null) v=s; } }
    if(v!==null){
      const lead=src.match(/^\s*/)[0], tail=src.match(/\s*$/)[0];
      out=lead+v+tail;
    }
  }
  if(out!==n.nodeValue) n.nodeValue=out;
  const p=n.parentElement;
  if(p&&out!==src){
    if(lang==="ar"&&AR.test(out)&&getComputedStyle(p).direction==="ltr"&&!/^(svg|text|tspan)$/i.test(p.tagName)){p.setAttribute("dir","rtl");p.setAttribute("data-i18n-dir","1");}
  }
  REC.set(n,{src,out});
}
const SKIP={SCRIPT:1,STYLE:1,NOSCRIPT:1,TEXTAREA:1};
function texts(root,fn){
  if(root.nodeType===3){fn(root);return;}
  if(root.nodeType!==1||SKIP[root.tagName]) return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:x=>
    x.parentNode&&SKIP[x.parentNode.tagName]?2:1});
  let n; while(n=w.nextNode()) fn(n);
}
function attrs(root,lang){
  if(root.nodeType!==1) return;
  const els=[root,...root.querySelectorAll("[title],[aria-label],[placeholder]")];
  els.forEach(e=>["title","aria-label","placeholder"].forEach(a=>{
    if(!e.hasAttribute||!e.hasAttribute(a)) return;
    const key="data-i18n-"+a;
    let src=e.getAttribute(key);
    const cur=e.getAttribute(a);
    if(src===null||e.getAttribute(key+"-out")!==cur){src=cur;e.setAttribute(key,src);}
    let v=lookup(lang,src); if(v===null&&wrong(lang,src)) v=split(lang,src);
    const out=v===null?src:v;
    if(out!==cur) e.setAttribute(a,out);
    e.setAttribute(key+"-out",out);
  }));
}
function pairs(root,lang){
  if(root.nodeType!==1) return;
  const els=root.querySelectorAll("*");
  for(const e of [root,...els]){
    if(e.classList&&e.classList.contains("i18n-off")) continue;
    if(e.closest&&e.closest("[data-i18n-skip]")) continue;
    if(/^(TD|TH|TR|TBODY|THEAD|TABLE|BUTTON|OPTION|SELECT|SCRIPT|STYLE|svg|g|SECTION|FOOTER|HEADER|NAV|MAIN|LABEL)$/.test(e.tagName)) continue;
    const tx=(e.textContent||"").trim(); if(!tx||tx.length>260) continue;
    if([...e.children].some(c=>!/^(SPAN|B|I|EM|STRONG|SUB|SUP|BR|SMALL|A|tspan)$/.test(c.tagName))) continue;
    if(!wrong(lang,tx)) continue;
    // every letter in it is the other language
    if(lang==="ar"? AR.test(tx) : /[A-Za-z]/.test(tx)) continue;
    const p=e.parentElement; if(!p) continue;
    // not an inline word inside a sentence
    let inline=false;
    for(const c of p.childNodes) if(c.nodeType===3&&c.nodeValue.trim()&&!wrong(lang,c.nodeValue)&&(lang==="ar"?AR.test(c.nodeValue):/[A-Za-z]/.test(c.nodeValue))) {inline=true;break;}
    if(inline) continue;
    const sib=[e.previousElementSibling,e.nextElementSibling].some(s=>{
      if(!s) return false; const st=(s.textContent||"").trim();
      return st && !wrong(lang,st) && (lang==="ar"?AR.test(st):/[A-Za-z]/.test(st));
    });
    const own=sib || [...p.children].some(s=>s!==e&&(s.textContent||"").trim()&&!wrong(lang,s.textContent)&&(lang==="ar"?AR.test(s.textContent):/[A-Za-z]/.test(s.textContent)));
    if(own){ e.classList.add("i18n-off"); }
  }
}
const norm=t=>(t||"").replace(/\s+/g," ").trim().toLowerCase().replace(/^the /,"");
function dedupe(root){
  if(root.nodeType!==1) return;
  for(const e of [root,...root.querySelectorAll("*")]){
    if(e.classList.contains("i18n-off")) continue;
    const tn=[...e.childNodes].find(c=>c.nodeType===3&&REC.get(c)&&REC.get(c).out!==REC.get(c).src);
    if(!tn) continue;
    const tv=norm(tn.nodeValue);
    if(tv&&[...e.children].some(c=>norm(c.textContent)===tv)){ const r=REC.get(tn); tn.nodeValue=" "; REC.set(tn,{src:r.src,out:" "}); continue; }
    const me=norm(e.textContent); if(!me) continue;
    const sib=[e.previousElementSibling,e.nextElementSibling].find(s=>s&&!s.classList.contains("i18n-off")&&norm(s.textContent)===me);
    if(sib) e.classList.add("i18n-off");
  }
}
function run(root){
  const lang=window.LANG||document.documentElement.lang||"ar";
  texts(root,n=>doText(n,lang));
  attrs(root,lang);
  pairs(root,lang);
  dedupe(root.nodeType===1?(root.parentElement||root):root);
}
let queue=new Set(), sched=false, busy=false;
function flush(){
  sched=false; busy=true;
  const q=[...queue]; queue.clear();
  q.forEach(n=>{ if(n.isConnected!==false) run(n); });
  busy=false;
}
const mo=new MutationObserver(ms=>{
  if(busy) return;
  for(const m of ms){
    if(m.type==="characterData") queue.add(m.target);
    else { m.addedNodes.forEach(x=>queue.add(x)); }
  }
  if(!sched&&queue.size){ sched=true; requestAnimationFrame(flush); }
});
window.I18N={
  all(){ document.querySelectorAll(".i18n-off").forEach(e=>e.classList.remove("i18n-off"));
    document.querySelectorAll("[data-i18n-dir]").forEach(e=>{e.removeAttribute("dir");e.removeAttribute("data-i18n-dir");}); run(document.body); },
  start(){ mo.observe(document.body,{subtree:true,childList:true,characterData:true}); this.all(); },
  now(){ if(queue.size) flush(); },
  latin, keyOf, lookup, MISS,
  report(){
    const lang=window.LANG; const out=[];
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    let n; while(n=w.nextNode()){
      const p=n.parentElement; if(!p||SKIP[p.tagName]) continue;
      const t=n.nodeValue.replace(/\s+/g," ").trim(); if(!t) continue;
      if(!p.getClientRects().length) continue;
      let h=false,e=p; while(e&&e!==document.body){ if(e.hidden||getComputedStyle(e).display==="none"){h=true;break;} e=e.parentElement;} if(h) continue;
      if(skipped(n)) continue;
      if(/^(SUB|SUP)$/.test(p.tagName)) continue;
      if(/^[A-Za-z]$/.test(t)) continue;
      if(wrong(lang,t)) out.push(t);
    }
    return out;
  }
};
})();
