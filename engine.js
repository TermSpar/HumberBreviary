// Engine: assembles each hour from the Humbert transcription (BreviaryTypesetting, CC BY-SA 4.0).
window.HB = (function(){
let SECS=[], TGT={}, PS={}, KAL={};
const SEG = new Map(), SLOT = new Map();
const fold = s => (s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z ]/g," ").replace(/\s+/g," ").trim();

// ---- resolution cache: every incipit already resolved is kept in cache.json (built by tools/build_cache.js) ----
let MEMO = {}, MEMO_NEW = 0;
const memo = (tag, fn) => function(){ const a=[...arguments]; const key = tag+"|"+a.map(x=>x==null?"":String(x)).join("|"); let v;
 if(Object.prototype.hasOwnProperty.call(MEMO,key)) v = MEMO[key]; else { v = fn.apply(null, a); MEMO[key] = v===undefined? null : v; MEMO_NEW++; }
 return (v && typeof v==="object") ? JSON.parse(JSON.stringify(v)) : (v===null && tag!=="o" ? v : v); };
const fullAnt = memo("a", (i,s)=>fullAntRaw(i,s)), fullText = memo("t", (i,k,s)=>fullTextRaw(i,k,s)), fullVR = memo("v", i=>fullVRRaw(i)), fullOf = memo("o", (i,k,s)=>fullOfRaw(i,k,s));
async function load(){
 const get = f => fetch(f).then(r=>{ if(!r.ok) throw new Error(f); return r.json(); });
 const [b,p,k] = await Promise.all([get("breviarium.json"),get("psalterium.json"),get("kalendarium.json")]);
 SECS=b.secs; TGT=b.tgt; PS=p; KAL=k;
 try{ const c = await fetch("cache.json"); if(c.ok){ const j = await c.json(); if(j && j.memo) MEMO = j.memo; } }catch(e){}
 buildAntIndex();
}

// ---------- antiphon index (to give every antiphon in full) ----------
const ANT = [];
function isInc(s){ const w = s.trim().replace(/\.$/,"").split(/\s+/); return w.length<=4 && !/[,:;]/.test(s.trim().replace(/\.$/,"")); }
function buildAntIndex(){
 SECS.forEach((s,si)=>{ let lab=""; s.toks.forEach(t=>{ if(t[0]==="r") lab=t[1]; else if(t[0]==="t" && /Ant\.?\s*$/.test(lab.trim())){ const x=t[1].trim(); if(x) ANT.push({si, f:fold(x), s:x}); lab=""; } else if(t[0]!=="x") lab=""; }); });
}
function fullAntRaw(inc, si){
 const x = (inc||"").trim(); if(!x) return x;
 const k = fold(x); if(!k) return x;
 const hits = ANT.filter(a=>a.f.startsWith(k+" ") && a.f.length>k.length+2);
 if(!hits.length) return x;
 const same = hits.find(a=>a.si===si);
 if(same) return same.s;
 if(!isInc(x)) return x;
 const pick = hits.find(a=>a.si>=1&&a.si<=19) || hits.reduce((a,b)=>Math.abs(b.si-si)<Math.abs(a.si-si)?b:a);
 return pick.s;
}
function fullTextRaw(inc, kind, si){
 const f = fullOf(inc, kind||"cap", si); if(f) return f;
 const k = fold(inc); if(!k) return inc;
 for(const id in TGT){ const t=TGT[id]; if(t.k==="t" && t.s && fold(t.s).startsWith(k+" ") && t.s.length>inc.length+8) return t.s.replace(/\s*℟\..*$/,"").trim(); }
 return inc;
}
let VRIDX = null;
function vrIndexH(){ if(VRIDX) return VRIDX; VRIDX=[]; SECS.forEach((s,si)=>{ const t=s.toks; for(let i=0;i<t.length-3;i++){ if(t[i][0]==="V" && t[i+1][0]==="t" && t[i+2][0]==="R" && t[i+3][0]==="t") VRIDX.push({si, v:t[i+1][1].trim(), r:t[i+3][1].trim(), f:fold(t[i+1][1])}); } }); return VRIDX; }
function fullVRRaw(inc){ const k=fold(String(inc).replace(/\.\s*$/,"")); const h = vrIndexH().find(x=>x.f.startsWith(k) && x.v.length>inc.length+2 && x.r) || vrIndexH().find(x=>x.f.startsWith(k) && x.r); return h? {v:h.v, r:h.r} : {v:inc, r:""}; }
// ---- full texts for any incipit: chapters, collects, versicles, responsories, hymns ----
let FIDX = null;
function buildFull(){
 FIDX = {cap:[], or:[], any:[], hy:[], rs:[]};
 SECS.forEach((sec,si)=>{
  let lab="", buf="", kind="";
  const push = () => { const x = buf.trim(); if(x.length>25){ const e={si, f:fold(x), s:x}; FIDX.any.push(e); if(kind) FIDX[kind].push(e); } buf=""; };
  for(const t of sec.toks){
   if(t[0]==="t"){ buf += t[1]; continue; }
   if(t[0]==="x") continue;
   push();
   if(t[0]==="r"){ lab=t[1]; kind = /Capit|^\s*Cap\.?\s*$|Cap\.\s*$/i.test(lab) ? "cap" : /Oratio|Oracio/i.test(lab) ? "or" : ""; continue; }
   if(t[0]==="h") FIDX.hy.push({si, f:fold(t[2]+" "+t[3].join(" ")), title:t[2], st:t[3]});
   if(t[0]==="rs") FIDX.rs.push({si, f:fold(t[1]), r:t[1], v:t[2], kind:t[3]});
   kind = (t[0]==="n") ? kind : "";
  }
  push();
 });
 for(const id in TGT){ const t=TGT[id]; if(t.k==="t" && t.s && t.s.length>25) FIDX.any.push({si:-1, f:fold(t.s), s:t.s}); if(t.k==="h") FIDX.hy.push({si:-1, f:fold(t.title+" "+t.st.join(" ")), title:t.title, st:t.st}); if(t.k==="rs") FIDX.rs.push({si:-1, f:fold(t.r), r:t.r, v:t.v, kind:t.kind}); }
}
// kind: "cap" | "or" | "hy" | "rs" | "any"; returns full text (string) or object for hy/rs, else null
function fullOfRaw(inc, kind, si){
 if(!FIDX) buildFull();
 const k = fold(String(inc||"").replace(/[«»]/g,"").replace(/\.\s*$/,"")); if(!k || k.length<3) return null;
 const pick = arr => { const hits = arr.filter(e=>e.f.startsWith(k+" ") && e.f.length>k.length+8); if(!hits.length) return null; return hits.find(e=>e.si===si) || hits[0]; };
 if(kind==="hy"){ const h = pick(FIDX.hy); return h ? {title:h.title, st:h.st} : null; }
 if(kind==="rs"){ const h = pick(FIDX.rs); return h ? {r:h.r, v:h.v, kind:h.kind} : null; }
 const h = pick(FIDX[kind]||[]) || pick(FIDX.any);
 return h ? h.s.replace(/\s*℟\..*$/,"").trim() : null;
}
function resolveLink(id, txt){ const t=TGT[id]; if(!t) return {k:"t",s:txt}; return t; }

// ---------- segmentation: day blocks and hours ----------
const DOWRE = /^(Feria (Secunda|Tercia|Tertia|Quarta|Quinta|Sexta)|Sabbato)\b/;
const DOWN = {"Feria Secunda":1,"Feria Tercia":2,"Feria Tertia":2,"Feria Quarta":3,"Feria Quinta":4,"Feria Sexta":5,"Sabbato":6};
function hourOf(t, cur, seenM){
 if(/Ad Completori/i.test(t)) return "C";
 if(/(secundis|II\.?)\s*Vesp/i.test(t)) return "V2";
 if(/Ad Vesp|In Vesperis|Vespere\b/i.test(t)) return seenM? "V2":"V1";
 if(/Ad Mat|Invit|Nocturn|Lectio Prima/i.test(t)) return "M";
 if(/In Laudibus|Ad Laudes|Ad Ben/i.test(t)) return "L";
 if(/Ad Primam/i.test(t)) return "P";
 if(/Ad Ter[ct]iam/i.test(t)) return "T";
 if(/Ad Sextam/i.test(t)) return "S";
 if(/Ad Nonam/i.test(t)) return "N";
 if(/Ad Mag/i.test(t) && ["M","L","P","T","S","N"].includes(cur)) return "V2";
 return cur;
}
function seg(si){
 if(SEG.has(si)) return SEG.get(si);
 const s = SECS[si], out = {main:{}}; let blk="main", cur = "V1", seenM=false;
 if(/ad Matutinas|In Natali Domini Ad Matutinas|Ad Matutinas$/i.test(s.title)) cur="M";
 if(/ad Vesperas/i.test(s.title)) cur="V1";
 if(/^Ad (Primam|Tertiam|Sextam|Nonam|Completorium)/.test(s.title)) cur = {Primam:"P",Tertiam:"T",Sextam:"S",Nonam:"N",Completorium:"C"}[s.title.split(" ")[1]];
 const push = t => { (out[blk][cur] = out[blk][cur] || []).push(t); };
 s.toks.forEach(t=>{
  if(t[0]==="r"){
   const txt=t[1].trim(), m=txt.match(DOWRE);
   if(m && si>=38 && si<=111){ blk = DOWN[m[1]]; out[blk]=out[blk]||{}; seenM=false; cur = "M"; }
   const h = hourOf(txt, cur, seenM); if(h!==cur){ cur=h; } if(cur==="M") seenM=true;
  } else if(t[0]==="u" && /^\s*Sabbato vero precedenti ad Vesperas/i.test(t[1])) cur="V1";
  else if(t[0]==="u" && /^\s*In Laudibus\b/i.test(t[1]) && cur==="M") cur="L";
  push(t);
 });
 if(/^In Vigilia/i.test(s.title) && out.main.V2){ out.main.V1 = (out.main.V1||[]).concat(out.main.V2); }
 SEG.set(si,out); return out;
}
function segTok(si, blk, h){ const o=seg(si); return (o[blk]&&o[blk][h])||null; }

// ---------- slot extraction ----------
function slots(toks, si, h){
 const little = /^[PTSN]$/.test(h||"");
 const r = {groups:[], ants:[], cap:null, capR:null, hymn:null, vr:null, cant:null, cantLab:"", or:null, lessons:[], resps:[], inv:null, ps:[]};
 if(!toks) return r;
 let mode="", buf="", v=null, cg=null;
 const flush = () => {
  const x = buf.trim(); buf="";
  if(!x) return;
  if(mode==="ant"){
    if(cg && cg.ps.length && cg.inc && fold(x).startsWith(fold(cg.inc)) && x.length>cg.inc.length){ cg.ant = x; r.ants[r.ants.length-1] = x; cg=null; mode=""; return; }
    const full = fullAnt(x, si); r.ants.push(full);
    if(cg && cg.ps.length){ if(fold(full).slice(0,20)!==fold(cg.ant||"").slice(0,20)){ cg = {ant:full, ps:[], inc: isInc(x)? x : null}; r.groups.push(cg);} else cg=null; }
    else if(cg && !cg.ps.length){ cg = {ant:full, ps:[], inc: isInc(x)? x : null}; r.groups.push(cg); }
    else { cg = {ant:full, ps:[], inc: isInc(x)? x : null}; r.groups.push(cg); }
    mode=""; return; }
  if(mode==="cant"){ r.cant = fullAnt(x, si); mode=""; return; }
  if(mode==="cap"){ if(!r.cap) r.cap = isInc(x) ? (fullOf(x,"cap",si)||x) : x; mode="capdone"; return; }
  if(mode==="or"){ if(!r.or) r.or = isInc(x) ? (fullOf(x,"or",si)||x) : x; mode=""; return; }
  if(mode==="hymn"){ if(!r.hymn && isInc(x)){ const h=fullOf(x,"hy",si); if(h) r.hymn=h; } mode=""; return; }
  if(mode==="lect"){ r.lessons.push({lab:r._ll||"Lectio", s:x}); mode=""; return; }
  if(mode==="inv"){ if(!r.inv) r.inv=x; mode=""; return; }
  if(mode==="Rskip"){ mode=""; return; }
  if(mode==="Vu"){ const f=fullVR(x); if(f.r && !r.vr) r.vr={v:f.v, r:f.r, full:true}; mode=""; return; }
  if(mode==="V"){ v = {v:x}; mode="VR"; if(isInc(x)){ const f=fullVR(x); if(f.v.length>x.length || f.r){ v={v:f.v, r:f.r, full:true}; if(little && !r.vr && f.r) r.vr = v; } } return; }
  if(mode==="R"){ if(v){ v.r=x; if(!r.vr && (r.hymn||!r.cap||little)) r.vr=v; v=null; } mode=""; return; }
  if(mode==="capR"){ if(!r.capR){ const o=fullOf(x,"rs",si); if(o) r.capR=o; } mode=""; return; }
 };
 let prevK="";
 for(const t of toks){
  const k=t[0];
  if(k!=="t" && k!=="x" && k!=="l") prevK=k;
  if(k==="t"){
   if(/^[A-Z]$/.test(t[1].trim())){ const nx=toks[toks.indexOf(t)+1]; if(nx && nx[0]==="u") continue; } // initial letter of a following rubric
   // a collect written straight after the Magnificat/Benedictus antiphon (vigil sections) is not part of the antiphon
   if(mode==="cant" && buf.trim() && /[.!?]\s*$/.test(buf) && t[1].trim().length>40 && /^[A-Z]/.test(t[1].trim())){ flush(); mode="or"; }
   buf += t[1]; if(t[1].trim()) prevK="t"; continue; }
  if(k==="x") continue;
  flush();
  if(k==="r"){
   const L=t[1].trim();
   if(/Capit|^Cap\.?$|Cap\.$/i.test(L)) mode="cap";
   else if(/Ymnus|Hymnus/i.test(L)) mode="hymn";
   else if(/Oratio|Oracio/i.test(L)) mode="or";
   else if(/Ad (Mag|Ben|Nunc)/i.test(L)){ mode="cant"; r.cantLab=L; }
   else if(/Ant\.?$/i.test(L)) mode="ant";
   else if(/Lectio|Omelia/i.test(L)){ mode="lect"; r._ll=L; }
   else if(/Invit/i.test(L)) mode="inv";
   else if(/^Ps\.?$|Psalmi|Can\.?$/i.test(L)) mode = mode==="ant"? "ant" : "";
   else if(/Responsio/i.test(L)) mode = mode;
   else mode = mode==="capdone"? "capdone" : "";
   continue;
  }
  if(k==="p"){ r.ps.push(t[1]); if(cg) cg.ps.push(t[1]); else { cg={ant:null, ps:[t[1]]}; r.groups.push(cg); } continue; }
  if(k==="h"){ if(!r.hymn) r.hymn={title:t[2], st:t[3]}; mode=""; continue; }
  if(k==="i"){ if(!r.inv) r.inv=t[1]; continue; }
  if(k==="rs"){ const o={r:t[1],v:t[2],kind:t[3]}; if(mode==="capdone"&&!r.capR) r.capR=o; else r.resps.push(o); continue; }
  if(k==="V"){ mode="V"; continue; }
  if(k==="R"){ if(mode==="VR" && v && v.full){ if(!r.vr && (r.hymn||!r.cap||little)) r.vr=v; v=null; mode="Rskip"; continue; } if(mode==="VR") mode="R"; else if(mode==="capdone") mode="capR"; else mode = mode==="V"?"R":mode; continue; }
  if(k==="l"){ const tg=resolveLink(t[1],t[2]);
   if(tg.k==="rs" && prevK==="R" && !r.capR){ r.capR={r:tg.r,v:tg.v,kind:tg.kind}; mode=""; prevK=k; continue; }
   if(mode==="capR"||(mode==="capdone")){ if(tg.k==="rs"&&!r.capR) r.capR={r:tg.r,v:tg.v,kind:tg.kind}; mode=""; continue; }
   if(mode==="hymn" && tg.k==="h"){ if(!r.hymn) r.hymn={title:tg.title, st:tg.st}; mode=""; continue; }
   if(tg.k==="h" && !r.hymn && /Ymnus/i.test(mode)) { r.hymn={title:tg.title,st:tg.st}; continue; }
   if(mode==="ant"||mode==="cant"||mode==="cap"||mode==="or"){ buf += (tg.k==="t"? tg.s : t[2]); continue; }
   if(mode==="inv" && tg.k==="i"){ r.inv=tg.s; mode=""; continue; }
   continue;
  }
  if(k==="u"){ const U=String(t[1]).trim(); // a rubric that names the next item ("...et capitulo, [link] et ymno, [link] et ℣. Elevata.")
   const nx = toks[toks.indexOf(t)+1]||[];
   if(nx[0]==="l" && /capitul\w*[,.]?$/i.test(U) && !r.cap) mode="cap"; else if(nx[0]==="l" && /ymn\w*[,.]?$/i.test(U) && !r.hymn) mode="hymn"; else if(nx[0]==="t" && /\bet\s*℣\s*\.?$/.test(U) && !r.vr) mode="Vu"; continue; }
  if(k==="n"){ continue; }
 }
 flush();
 r.groups = r.groups.filter(g=>g.ps.length || g.ant);
 return r;
}
function S(si, blk, h){ const key=si+"|"+blk+"|"+h; if(!SLOT.has(key)) SLOT.set(key, slots(segTok(si,blk,h), si, h)); return SLOT.get(key); }

// ---------- temporal sources ----------
const idx = t => { let i=SECS.findIndex(s=>s.id===t); if(i<0) i=SECS.findIndex(s=>s.id.startsWith(t)); return i; };
const ID = {};
function I(id){ if(!(id in ID)) ID[id]=idx(id); return ID[id]; }
const DOWS = ["dominica","feria-ii","feria-iii","feria-iv","feria-v","feria-vi","sabbato"];
function firstSundayOfMonth(y,m){ const k=new Date(y,m,1), w=k.getDay(); return new Date(y,m,1+(w<=3? -w : 7-w)); }
function temporal(dd){
 const O=window.ORDO, d=dd.d, y=dd.y, E=dd.E, dow=dd.dow, out=[];
 const diff=(a,b)=>Math.round((a-b)/864e5);
 const sunday = O.add(d,-dow); // governing Sunday
 const k = diff(d,E);
 const push = (id, blk) => { const i=I(id); if(i>=0) out.push({si:i, blk: blk==null?"main":blk}); };
 const pushWeek = id => { if(!id || I(id)<0) return; if(dow && seg(I(id))[dow]) push(id, dow); push(id); out[out.length-1].week = true; };
 if(d.getMonth()===11 && d.getDate()===24) push("breviarium-in-vigilia-natalis-domini");
 if(dd.s==="adv"){ pushWeek(["breviarium-dominica-prima-in-adventu-domini-sabbato-preceden","breviarium-dominica-secunda-sabbato-precedenti","breviarium-dominica-tercia-sabbato-precedenti","breviarium-dominica-quarta-sabbato-precedenti"][Math.min(dd.wk,4)-1]); if(d.getDate()>=17 && d.getMonth()===11) push("breviarium-antiphone-dicende-in-laudibus-per-sex-ferias"); }
 else if(dd.s==="nat"){ const md=d.getMonth()*100+d.getDate(); if(md===1124) push("breviarium-in-vigilia-natalis-domini"); else if(md<=5) push("breviarium-circumcisione-domini-vesperas"); else push("breviarium-in-natali-domini-ad-matutinas"); }
 else if(dd.s==="epi"){ const dt=d.getDate(); push(dt===6?"breviarium-in-epiphania-ad-matutinas": dt===13?"breviarium-in-octava-epyphanie":"breviarium-per-octavas-epiphanie"); push("breviarium-in-epiphania-ad-matutinas"); }
 else if(dd.s==="pepi"){ pushWeek(["breviarium-dominica-prima-post-octavas-epyphanie-sabbato-pre","breviarium-dominica-secunda-post-octavas-epyphanie","breviarium-dominica-tertia-post-octavas-epyphanie","breviarium-dominica-quarta-post-octavas-epyphanie","breviarium-dominica-quinta-post-octavas-epyphanie"][Math.max(0,Math.min(dd.wk-1,5)-1)]); }
 else if(dd.s==="sept"){ pushWeek(["breviarium-dominica-in-septuagesima-sabbato-precedenti","breviarium-dominica-in-sexagesima-sabbato-precedenti","breviarium-dominica-in-quinquagesima-sabbato-precedenti"][dd.wk]); }
 else if(dd.s==="quad"){ if(k<-42) pushWeek("breviarium-feria-quarta-in-capite-ieiunii"); else pushWeek(["breviarium-dominica-prima-in-quadragesima-sabbato-precedenti","breviarium-dominica-secunda-in-quadragesima-sabbato-preceden","breviarium-dominica-tertia-in-quadragesima-sabbato-precedent","breviarium-dominica-quarta-in-quadragesima-sabbato-precedent"][dd.wk-1]); }
 else if(dd.s==="pass"){ if(k===-3) push("feria-quinta-in-cena-domini-breviarium"); else if(k===-2) push("feria-sexta-in-parascheve-breviarium"); else if(k===-1) push("in-sabbato-sancto-pasche-breviarium"); else pushWeek(k<-7?"breviarium-dominica-in-passione-sabbato-precedenti":"breviarium-dominica-in-ramis-palmarum-sabbato-precedenti"); }
 else if(dd.s==="pasc"){ if(k<7) pushWeek("in-die-pasche-breviarium"); else pushWeek(["dominica-in-octavis-pasche-sabbato-precedenti-breviarium","dominica-prima-post-octavas-pasche-sabbato-precedenti-brevia","dominica-secunda-post-octavas-pasche-sabbato-precedenti-brev","dominica-tercia-post-octavas-pasche-sabbato-precedenti-brevi","dominica-quarta-post-octavas-pasche-sabbato-precedenti-brevi","dominica-quarta-post-octavas-pasche-sabbato-precedenti-brevi"][Math.min(Math.floor(k/7)-1,5)]); if(k===38) push("in-vigilia-ascensionis-breviarium"); }
 else if(dd.s==="asc"){ push(k===39?"in-die-ascensionis-domini-breviarium": dow===0?"dominica-infra-octavas-breviarium": k===46?"in-octava-ascensionis-breviarium":"in-die-ascensionis-domini-breviarium"); if(k===48) push("in-vigilia-pentecostes-breviarium"); }
 else if(dd.s==="pent"){ pushWeek("in-die-pentecostes-breviarium"); }
 else if(dd.s==="ptri"){
  if(k===56){ push("in-festo-sancte-trinitatis-breviarium"); }
  else {
   const aug1 = firstSundayOfMonth(y,7);
   let hist;
   if(sunday < aug1){ const n=Math.max(1,dd.wk); hist = ["dominica-prima-post-festum-trinitatis-breviarium","dominica-secunda-post-festum-trinitatis-breviarium","dominica-tercia-post-festum-trinitatis-breviarium","dominica-quarta-post-festum-trinitatis-breviarium","dominica-quinta-post-festum-trinitatis-breviarium","dominica-sexta-post-festum-trinitatis-breviarium","dominica-septima-post-festum-trinitatis-breviarium","dominica-octava-post-festum-trinitatis-breviarium","dominica-nona-post-festum-trinitatis-breviarium","dominica-decima-post-festum-trinitatis-breviarium"][Math.min(n,10)-1]; }
   else {
    let m = sunday.getMonth(); let f1 = firstSundayOfMonth(y,m); if(sunday<f1){ m--; f1=firstSundayOfMonth(y,m); }
    const nth = Math.floor(diff(sunday,f1)/7)+1, ord=["primam","secundam","terciam","quartam","quintam"][Math.min(nth,5)-1];
    const mon = ["","","","","","","","augusti","septembris","octobris","novembris",""][m] || "novembris";
    hist = `sabbato-ante-${ord}-dominicam-${mon}-breviarium`;
    if(I(hist)<0) hist = `sabbato-ante-primam-dominicam-${mon}-breviarium`;
    if(mon==="septembris" && nth>=3) hist = I(`sabbato-ante-${ord}-dominicam-septembris-breviarium`)>=0? `sabbato-ante-${ord}-dominicam-septembris-breviarium` : "sabbato-ante-terciam-dominicam-septembris-breviarium";
   }
   push(hist);
   out.serie = Math.max(1, dd.wk);
  }
 }
 // per-annum ordinary (chapters, hymns, ferial items)
 if(dd.ordinary || dd.s==="ptri"){
  const fer = ["","breviarium-feria-secunda","breviarium-feria-tercia","breviarium-feria-quarta","breviarium-feria-quinta","breviarium-feria-sexta","breviarium-sabbato"][dow];
  if(fer) push(fer);
  push("breviarium-ad-completorium");
  push("breviarium-dominica-prima-post-octavas-epyphanie-sabbato-pre");
 }
 return out;
}
// Serie Evangeliorum: Sunday N after Trinity -> {or, ben, mag, lessons}
function serie(n){
 const si = I("serie-evangeliorum-cum-orationibus-breviarium"); if(si<0) return null;
 const ord = ["Prima","Secunda","Tercia","Quarta","Quinta","Sexta","Septima","Octava","Nona","Decima","Undecima","Duodecima","Tercia Decima","Quarta Decima","Quinta Decima","Sexta Decima","Septima Decima","Octava Decima","Nona Decima","Vicesima","Vicesima Prima","Vicesima Secunda","Vicesima Tercia","Vicesima Quarta","Vicesima Quinta"];
 const toks = SECS[si].toks; const starts=[];
 toks.forEach((t,i)=>{ if(t[0]==="r" && /^\s*Dominica\b/.test(t[1])) starts.push(i); });
 const want = Math.min(n, starts.length);
 if(!starts.length) return null;
 const a = starts[want-1], b = starts[want] || toks.length;
 const part = toks.slice(a,b);
 const sl = slots(part.map(t=> t[0]==="r" && /Dominica/.test(t[1]) ? ["r","Oratio."] : t), si);
 let ben=null, mag=null, lab="";
 part.forEach(t=>{ if(t[0]==="r") lab=t[1]; else if(t[0]==="t" && t[1].trim()){ if(/Ad Ben/.test(lab)) ben=(ben||"")+t[1]; else if(/Ad Mag/.test(lab)) mag=(mag||"")+t[1]; } else if(t[0]!=="x") lab=""; });
 return {or: sl.or, ben: ben&&ben.trim(), mag: mag&&mag.trim(), lessons: sl.lessons, title: part[0][1].trim(), si, toks:part};
}

// ---------- psalter helpers ----------
function psalterSec(dow, h){
 const id = (h==="V")? (dow===0?"dominica-ad-vesperas": DOWS[dow]+"-ad-vesperas") : (dow===0?"dominica-ad-matutinas": DOWS[dow]+"-ad-matutinas");
 return I(id);
}
const FERSEC = ["","breviarium-feria-secunda","breviarium-feria-tercia","breviarium-feria-quarta","breviarium-feria-quinta","breviarium-feria-sexta","breviarium-sabbato"];
function psalterLauds(dow){ if(dow){ const f=I(FERSEC[dow]); if(f>=0){ const sl=S(f,"main","L"); if(sl.groups.filter(g=>g.ps.length&&!g.ps.includes("benedictus")).length>=5) return sl; } } return S(psalterSec(dow,"M"),"main","L"); }
function psalterVesp(dow){ const si=psalterSec(dow,"V"); const sl=S(si,"main","V1"); const g=sl.groups.slice(); while(g.length && !g[0].ant) g.shift(); return Object.assign({}, sl, {groups:g}); }
const GROUPS = {"62":["62","66"],"148":["148","149","150"],"66":[]};
function expandGroup(ps){ const out=[]; ps.forEach(p=>{ if(GROUPS[p]) out.push(...GROUPS[p]); else out.push(p); }); return out.filter((x,i,a)=>a.indexOf(x)===i); }
function seasonIdx(s){ return {adv:0,ptri:1,pepi:2,sept:2,nat:2,epi:2,quad:3,pass:4,pasc:5,asc:5,pent:5}[s]; }

// ---------- calendar (Humbert's Kalendar) ----------
const RANK = {mem:0, iii:1, simplex:2, semid:3, dup:4, totdup:5};
function rankOf(f){ if(/Totum Dup/i.test(f)) return 5; if(/\bDup/i.test(f)) return 4; if(/Semi/i.test(f)) return 3; if(/Simp/i.test(f)) return 2; if(/III\.? Lect/i.test(f)) return 1; if(/\bMem/i.test(f)) return 0; return -1; }
const STOP = new Set("sancti sancte sanctorum sanctarum beati beate martyris martiris martyrum martirum virginis virginum episcopi episcoporum confessoris conf pape apostoli apostolorum evangeliste et in die festo festivitas eius sociorumque sociorum presbiteri abbatis semid simplex dup dupl totum lect mem iii octava domini nostri prothomartiris".split(" "));
const nrm = w => w.replace(/h/g,"").replace(/y/g,"i").replace(/(.)\1/g,"$1").replace(/ti(?=[aeiou])/g,"ci").replace(/c/g,"k");
const words = s => fold(s).split(" ").filter(w=>w.length>3 && !STOP.has(w)).map(nrm);
const keyOf = d => String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const D = (y,m,d) => new Date(y,m,d);
const addD = (d,n) => new Date(d.getFullYear(), d.getMonth(), d.getDate()+n);
const dif = (a,b) => Math.round((a-b)/864e5);
const TEMPORAL_KAL = /Nativitas Domini|Circumcisio|Epiphania Domini|Oct(ava|\.) Epiphanie|Octava Natalis|Dedicatio/i;

function matchSec(name, vig){
 const w = words(name); if(!w.length) return null;
 let best=null, bs=0, btb=0;
 for(let i=132;i<=278;i++){ const t=SECS[i].title; if(/Communi|Memoriam/i.test(t)) continue; const twa=words(t), tw=new Set(twa); let sc=0; const pm = (x,y) => x.length>=6 && y.length>=6 && x.slice(0,6)===y.slice(0,6) && (Math.abs(x.length-y.length)<=2 || (()=>{ const [a,b] = x.length<y.length? [x,y] : [y,x]; return b.startsWith(a) && /is$/.test(b); })()); w.forEach(x=>{ if(tw.has(x) || twa.some(y=>pm(x,y))) sc++; }); if(/Vigilia/i.test(t)) sc += vig? 0.5 : -0.5; if(/Secundo|Octava/i.test(t) && !/Secundo|Octava/i.test(name)) sc-=0.3; sc -= 0.05*twa.filter(y=>!w.includes(y) && !w.some(x=>pm(x,y))).length; const tb = fold(t).split(" ").filter(y=>y.length>3 && fold(name).split(" ").includes(y)).length; if(sc>bs || (sc===bs && sc>0 && tb>btb)){bs=sc;best=i;btb=tb;} }
 return bs>=1? best : null;
}
function catOf(name, title){
 const n = fold(name+" "+(title||""));
 if(/apostol/.test(n)) return "apost";
 if(/evangelist/.test(n)) return "evang";
 if(/virginum/.test(n)) return "virgs";
 if(/virgin|katherine|agnetis|agathe|lucie|cecilie|margarete|petronille|praxedis|christine|eufemie|prisce|scolastice|emerentiane|potentiane/.test(n)) return "virg";
 if(/martyrum|martirum|sociorum|innocent|coronatorum|fratrum/.test(n)) return "marts";
 if(/martyr|martir|stephani|laurentii|vincentii|georgii|clementis|sixti/.test(n)) return "mart";
 if(/marie|maria|purificat|annunciat|assumpt/.test(n)) return "bvm";
 if(/michael|angel/.test(n)) return "ang";
 if(/doctor|augustini|gregorii|ambrosii|hieronimi|ieronimi/.test(n)) return "doct";
 return "conf";
}
function communeFor(cat, paschal){
 if(cat==="ded"||cat==="bvmsat"||cat==="trin"||cat==="defunct") return -1;
 if(paschal){ if(cat==="apost"||cat==="evang") return I("in-communi-unius-apostoli-seu-plurimorum"); if(cat==="marts") return I("in-communi-plurimorum-martyrum-in-tempore-paschali"); return I("in-communi-unius-martyris-sive-confessoris"); }
 return I({apost:"in-communi-unius-vel-plurimorum-apostolorum-extra-tempus-pas", evang:"in-communi-unius-evangeliste-extra-tempus-paschale", virg:"in-communi-unius-virginis-extra-tempus-paschale", virgs:"in-communi-unius-virginis-extra-tempus-paschale", marts:"in-communi-plurimorum-martyrum-extra-tempus-paschale", mart:"in-communi-unius-martiris-extra-tempus-paschale", conf:"in-communi-unius-confessoris-extra-tempus-paschale", doct:"in-communi-unius-confessoris-extra-tempus-paschale", bvm:"in-communi-unius-virginis-extra-tempus-paschale", ang:"in-communi-unius-confessoris-extra-tempus-paschale"}[cat]);
}
function lessonsFor(cat, nine, name){
 const n=fold(name);
 const pont = /episcop|pape/.test(n);
 const m = {apost:"in-festo-unius-vel-plurimorum-apostolorum-", evang:"in-festo-unius-evangeliste-", mart:"in-festo-unius-martyris-", marts:"in-festo-plurimorum-martirum-", virg: /martyr|martir/.test(n)? "in-festo-unius-virginis-et-martyris-" : "in-festo-unius-virginis-non-mart", virgs:"in-festo-unius-virginis-et-martyris-", doct:"in-festo-unius-confessoris-doctoris-", conf: pont? "in-festo-unius-confessoris-pontificis-" : "in-festo-unius-confessoris-non-pontificis-"}[cat] || "in-festo-unius-confessoris-pontificis-";
 const all = SECS.map((s,i)=>[s.id,i]).filter(([id])=>id.startsWith(m.replace(/-$/,"")) || id.startsWith(m));
 const pick = all.find(([id])=> nine ? /novem/.test(id) : /trium/.test(id)) || all[0];
 if(!pick && cat==="mart"){ return I(nine? "in-festo-unius-martyris-novem" : "in-festo-unius-martiris-trium"); }
 return pick? pick[1] : -1;
}
// Church settings: dedication anniversary and titular patron (Humbert: both totum duplex)
const CHURCH = {ded:null, pat:null};
function setChurch(c){ CHURCH.ded = c && /^\d\d-\d\d$/.test(c.ded||"") ? c.ded : null; CHURCH.pat = c && /^\d\d-\d\d$/.test(c.pat||"") ? c.pat : null; OCT_CACHE.clear(); }
function dedDate(y){ if(!CHURCH.ded) return null; const [m,d]=CHURCH.ded.split("-").map(Number); return D(y,m-1,d); }
// Feasts of the Kalendar for one date (several per day possible).
function kalItems(d){
 const base = kalItems0(d);
 const k = keyOf(d), ded = dedDate(d.getFullYear()), DS = I("in-dedicatione-ecclesie-breviarium");
 if(ded && DS>=0){
  const n = dif(d, ded);
  if(n===0) base.unshift({name:"Dedicatio Ecclesie", rank:5, si:DS, cat:"ded", oct:false, temporal:false, date:d, vig:false, ded:true});
  if(n===7) base.unshift({name:"Octava Dedicationis Ecclesie", rank:2, si:DS, cat:"ded", oct:true, temporal:false, date:d, vig:false, ded:true});
 }
 if(CHURCH.pat===k){ const f = base.find(x=>x.si!=null && !x.ded && !x.temporal); if(f){ f.rank=5; f.patron=true; } }
 return base;
}
function kalItems0(d){
 const e = KAL[keyOf(d)]; if(!e || !e.f) return [];
 const out=[]; const re = /(.+?)\.\s*(Totum Dup(?:l|lex)?\.?|Dup(?:l|lex)?\.?|Semi(?:d|duplex)?\.?|Simp(?:lex)?\.?|III\.? Lect\.?|Mem(?:or|oria)?\.?)(?=\s|$)/g; let m, last=0;
 while((m = re.exec(e.f))){ out.push({name:m[1].trim().replace(/^\d+\w?\s+/,""), rank:rankOf(m[2])}); last=re.lastIndex; }
 const rest = e.f.slice(last).trim(); if(rest && !out.length) out.push({name:rest.replace(/\.$/,""), rank:-1});
 return out.map(x=>{
  if(/^Oct\.\s/.test(x.name)) x.name = x.name.replace(/^Oct\.\s/,"Octava ");
  const oct = /^Octava/i.test(x.name);
  if(oct && x.rank<0) x.rank = 1;
  const temporal = TEMPORAL_KAL.test(x.name);
  const si = temporal? null : matchSec(oct? x.name.replace(/^Octava\s+/i,"") : x.name, false);
  const cat = catOf(x.name, si!=null? SECS[si].title : "");
  return {...x, si, cat, oct, temporal, date:d, vig:/Vigilia/i.test(e.x||"")};
 });
}

// ---------- precedence: occurrence and translation ----------
function tinfo(d){ const dd = window.ORDO.day(d); dd.k = dif(dd.d, dd.E); return dd; }
// Is a feast of simplex rank or higher impeded on this day? Returns null (celebrate), or {to:Date}|{mem:true}|{none:true}
function impediment(d, f){
 const dd = tinfo(d), k = dd.k, dow = dd.dow, key = keyOf(d);
 if(key==="02-02") return null;                                   // Purification never transferred
 if(dd.s==="adv" && dow===0) return {to:addD(d,1)};
 if(dow===0 && k>=-63 && k<-7){
  if(/Fabiani/i.test(f.name) && k===-63) return {to:addD(d,-1)};
  if(/Agnetis/i.test(f.name) && k===-63) return {to:D(d.getFullYear(),0,23)};
  return {to:addD(d,1)};
 }
 if(k===-46) return {to:addD(d,-1)};
 if(k>=-7 && k<=7){ if(f.rank<=2) return {mem:true}; return {to:addD(dd.E,8), after:true}; }
 if(k===39) return {to:addD(d,1)};
 if(k===46) return {to:addD(d,1)};
 if(k===48) return {to:addD(d,-1)};
 if(k>=49 && k<=56){ if(f.rank<=2) return {none:true}; return {to:addD(dd.E,57), after:true}; }
 return null;
}
const OCT_CACHE = new Map();
// All simplex+ feasts that land on date d (after translation), plus impeded ones to commemorate.
function feastsOn(d){
 const key = d.toDateString(); if(OCT_CACHE.has(key)) return OCT_CACHE.get(key);
 const res = {celebrate:[], memoria:[]};
 // own feasts
 for(const f of kalItems(d)){
  if(f.temporal || f.rank<2 || f.si==null && !f.oct) continue;
  const imp = impediment(d, f);
  if(!imp) res.celebrate.push(f);
  else if(imp.mem) res.memoria.push(f);
 }
 // translated in: look back/forward a few weeks
 for(let back=-2; back<=14; back++){
  if(back===0) continue;
  const src = addD(d,-back);
  for(const f of kalItems(src)){
   if(f.temporal || f.rank<2 || f.si==null) continue;
   const imp = impediment(src, f); if(!imp || !imp.to) continue;
   let tgt = imp.to;
   if(imp.after){ // first vacant feria of that week, in order
    const order = []; for(let b=0;b<14;b++){ const s2=addD(imp.to,-8-b+0); }
    let t = new Date(tgt); let guard=0;
    while(guard++<6 && (kalItems(t).some(x=>x.rank>=2 && !x.temporal && x.si!=null) || tinfo(t).dow===0)) t = addD(t,1);
    tgt = t;
   } else {
    let guard=0; while(guard++<3 && kalItems(tgt).some(x=>x.rank>=3 && !x.temporal && x.si!=null && !impediment(tgt,x))) tgt = addD(tgt,1);
   }
   if(tgt.toDateString()===d.toDateString()) res.celebrate.push({...f, translated:true, from:src});
  }
 }
 res.celebrate.sort((a,b)=>b.rank-a.rank);
 OCT_CACHE.set(key,res); return res;
}
// Octaves (Humbert, De Octavis Sanctorum)
const OCTAVES = [["11-30","Andree",true],["06-24","Iohannis Baptiste"],["06-29","Petri et Pauli"],["08-05","Dominici"],["08-10","Laurentii"],["08-15","Assumptionis"],["08-28","Augustini"],["09-08","Nativitate Beate Marie"],["11-11","Martini"]];
// all octaves running on d (days 1-6), highest-ranking feast first: its octave has the office, the others are commemorated
function octavesAll(d){
 const L = [];
 const ded = dedDate(d.getFullYear()); if(ded){ const n=dif(d,ded); if(n>=1 && n<=6){ const f=kalItems(ded).find(x=>x.ded); if(f) L.push({...f, octDay:n, noFerial:false, feastDate:ded}); } }
 for(const [k,name,noFerial] of OCTAVES){
  const [m,dd] = k.split("-").map(Number); const fd = D(d.getFullYear(), m-1, dd); const n = dif(d, fd);
  if(n>=1 && n<=6){ const f = kalItems(fd).find(x=>x.si!=null) ; if(f) L.push({...f, octDay:n, noFerial:!!noFerial, feastDate:fd}); }
 }
 return L.sort((a,b)=>(b.rank||0)-(a.rank||0));
}
function octaveOf(d){ return octavesAll(d)[0] || null; }
function emberSept(d){ if(d.getMonth()!==8) return false; const ex = D(d.getFullYear(),8,14); let w = addD(ex, ((3-ex.getDay())+7)%7 || 7); return [0,2,3].some(n=>dif(d, addD(w,n))===0); }
function iiiAllowed(d, dd){
 const k = dd.k;
 if(dd.dow===0) return "mem";
 if((k>=-3 && k<=7) || (k>=49 && k<=56)) return "none";
 if(k>=-46 && k<=7) return "mem";
 if(k>=36 && k<=46) return "mem";
 if(k>=48 && k<=63) return "mem";
 if(emberSept(d)) return "mem";
 return "ok";
}
// The office of a day, with what must be commemorated.
function dayOffice(d){
 const dd = tinfo(d);
 const fs = feastsOn(d);
 const items = kalItems(d);
 const o = {dd, type:"temp", f:null, mems:[], name: dd.name};
 const top = fs.celebrate[0];
 if(top){
  o.type = top.oct ? "octday" : "feast"; o.f = top; o.rank = top.rank; o.name = top.oct? top.name : top.name;
  fs.celebrate.slice(1).forEach(x=>o.mems.push({kind:"feast", f:x}));
  if(dd.dow===0) o.mems.push({kind:"sunday"});
  if(dd.dow!==0 && (dd.s==="adv"||dd.s==="quad"||dd.s==="pass")) o.mems.push({kind:"tempore"});
 }
 fs.memoria.forEach(x=>o.mems.push({kind:"feast", f:x}));
 // octave of Trinity (ferias of the following week)
 if(o.type==="temp" && dd.k>56 && dd.k<63){ const ts=I("in-festo-sancte-trinitatis-breviarium"); if(ts>=0){ o.type="octave"; o.rank=2; o.f={name:"Sancte Trinitatis", si:ts, cat:"trin", rank:5, octDay:dd.k-56}; o.name="Infra octavas Sancte Trinitatis"; } }
 // octaves
 const oc = octaveOf(d);
 if(oc){
  if(o.type==="temp" && !oc.noFerial && !(dd.dow===0 && (dd.s==="adv"))){ o.type="octave"; o.f=oc; o.rank = dd.dow===0? 2 : 2; o.name = "Infra octavas: "+oc.name; if(dd.dow===0) o.mems.push({kind:"sunday"}); }
  else if(o.type!=="octave") o.mems.push({kind:"octave", f:oc});
  octavesAll(d).slice(1).forEach(x=>o.mems.push({kind:"octave", f:x}));
 }

 // Office of Our Lady on Saturdays in convent (De Officio Beate Virginis in Sabbatis): before three-lesson feasts, which then yield to it
 let bvmSat = false, bvmAlt = false;
 const ocT = octaveOf(d);
 if(o.type==="temp" && dd.dow===6 && !emberSept(d) && !items.some(x=>x.vig) && !(ocT && !ocT.noFerial)){
  const k=dd.k, sept = dif(addD(dd.E,-63), d);
  const afterEpi = dd.s==="pepi" && sept>0;
  const firstSat = afterEpi && dif(d, D(d.getFullYear(),0,13))<=7;
  const afterTri = dd.s==="ptri" && k>63 && dif(dd.A, d)>0;
  const vacant = !items.some(x=>!x.temporal && x.rank>=0);
  if((afterEpi && !(firstSat && vacant)) || afterTri){ bvmSat = true; bvmAlt = (afterEpi && dif(d, D(d.getFullYear(),1,2))>=0) || afterTri; }
 }
 if(bvmSat){ o.type="bvm"; o.rank=1.5; o.name="De Beata Virgine in Sabbato"; o.f={name:"De Beata Virgine in Sabbato", si:I("de-officio-beate-virginis-in-sabbatis-in-conventu-breviarium"), cat:"bvmsat", rank:1.5}; o.alt = bvmAlt; }
 // three lessons and memoria-only saints
 items.filter(x=>x.rank===1 && !x.temporal).forEach(x=>{
  if(x.oct && dd.s==="nat" && o.type==="temp" && x.si!=null){ o.type="octday"; o.f=x; o.rank=2; o.name=x.name; return; }
  const a = iiiAllowed(d, dd);
  if(a==="ok" && o.type!=="bvm" && (o.type==="temp" || o.type==="octave")){ if(o.type==="octave") o.mems.push({kind:"octave", f:o.f}); o.type="iii"; o.f=x; o.rank=1; o.name=x.name; }
  else if(a!=="none") o.mems.push({kind:"feast", f:x});
 });
 items.filter(x=>x.rank===0 && !x.temporal).forEach(x=>{ if(iiiAllowed(d,dd)!=="none") o.mems.push({kind:"feast", f:x}); });
 // Commemoration of All Souls: the office of the day is the Office of the Dead (until None)
 if(keyOf(d)==="11-02" && dd.dow!==0 && (o.type==="temp"||o.type==="iii"||o.type==="bvm")){ const ds=I("in-commemoratione-omnium-fidelium-defunctorum-breviarium"); if(ds>=0){ o.type="defunct"; o.rank=2; o.f={name:"Commemoratio Omnium Fidelium Defunctorum", si:ds, cat:"defunct", rank:2}; o.name=o.f.name; o.mems=[]; } }
 if(o.type==="temp") o.rank = dd.dow===0 ? 2.5 : 0;   // a Sunday ranks between simplex and semiduplex for concurrence
 // temporal totum duplex: Easter, Ascension, Pentecost, Trinity
 if(o.type==="temp" && [0,39,49,56].includes(dd.k)){ o.rank=5; o.xt=true; }
 // octave of the Ascension: commemorated when a feast has the office within it
 if(dd.k>=40 && dd.k<=45 && o.type!=="temp" && o.type!=="defunct"){ const as=I("in-die-ascensionis-domini-breviarium"); if(as>=0) o.mems.push({kind:"octave", f:{name:"Ascensionis Domini", si:as, cat:"temporal", rank:5}}); }
 // Christmastide: temporal feasts of Humbert's kalendar (Vigil, Nativity, Circumcision, Vigil and feast of the Epiphany, its octave)
 if(o.type==="temp"){
  const mdx=(d.getMonth()+1)*100+d.getDate();
  const XT = {1224:["Vigilia Nativitatis Domini",4], 1225:["Nativitas Domini Nostri Ihesu Christi",5], 1230:["De octava Nativitatis Domini",1], 101:["Circumcisio Domini",4], 105:["Vigilia Epiphanie",1], 106:["Epiphania Domini",5], 113:["Octava Epiphanie",2]};
  if(XT[mdx]){ o.name=XT[mdx][0]; o.rank=XT[mdx][1]; o.xt=true; if(mdx===1225||mdx===106||mdx===1224) o.mems=o.mems.filter(m=>m.kind!=="sunday"); }
  else if(mdx>=107 && mdx<=112){ o.name = dd.dow===0 ? "Dominica infra octavam Epiphanie" : "Infra octavam Epiphanie"; o.rank = dd.dow===0 ? 2.5 : 2; o.xt=true; }
 }
 o.paschal = dd.paschal;
 return o;
}
// ---------- distinct offices: Little Office of Our Lady, Office of the Dead ----------
const PATER_S = "Pater noster qui es in celis sanctificetur nomen tuum. Adveniat regnum tuum. Fiat voluntas tua sicut in celo et in terra. Panem nostrum cotidianum da nobis hodie. Et dimitte nobis debita nostra sicut et nos dimittimus debitoribus nostris.";
const PATER_F = PATER_S+" Et ne nos inducas in temptationem. Sed libera nos a malo. Amen.";
const AVE_F = "Ave Maria gratia plena Dominus tecum. Benedicta tu in mulieribus et benedictus fructus ventris tui.";
const CREDO_F = () => { const c = PS && PS.credo; return c ? c.v.join(" ") : "Credo in Deum."; };
const OPEN_VR = ["Deus in adiutorium meum intende.","Domine ad adiuvandum me festina."];
const GLORIA_T = "Gloria Patri, et Filio, et Spiritui Sancto. Sicut erat in principio, et nunc, et semper, et in secula seculorum. Amen.";
const QUI_VIVIS = "Qui vivis et regnas cum Deo Patre in unitate Spiritus Sancti Deus, per omnia secula seculorum. Amen.";
const PER_DOM = "Per Dominum nostrum Ihesum Christum filium tuum, qui tecum vivit et regnat in unitate Spiritus Sancti Deus, per omnia secula seculorum. Amen.";
const clean = s => String(s||"").replace(/\s+/g," ").trim();
const cutTail = s => clean(s).replace(/\s*(Dominus vobiscum|Domine exaudi|Oremus|Pater noster|Iube d)[\s\S]*$/,"").trim();
const QUI_TECUM = "Qui tecum vivit et regnat in unitate Spiritus Sancti Deus, per omnia secula seculorum. Amen.";
const PER_EUM = "Per eumdem dominum nostrum Ihesum Christum filium tuum, qui tecum vivit et regnat in unitate Spiritus Sancti Deus, per omnia secula seculorum. Amen.";
function endPer(s0){
 let s = clean(s0).replace(/\s*(Dominus vobiscum|Domine exaudi|Benedicamus)[\s\S]*$/,"").trim();
 for(let n=0;n<4;n++) s = s.replace(/[,.]?\s*(etc|et cetera)\.?\s*$/i,"").replace(/\s*Amen\.?\s*$/,"").trim();
 const rules = [
  [/\s*Per eu[mn]dem Christum dominum nostrum\.?$/i, " Per eumdem Christum dominum nostrum. Amen."],
  [/\s*Per Christum dominum nostrum\.?$/i, " Per Christum dominum nostrum. Amen."],
  [/\s*Per eu[mn]dem( dominum nostrum| dominum| do)?\.?$/i, " "+PER_EUM],
  [/\s*Per (dominum nostrum|dominum|do)\.?$/i, " "+PER_DOM],
  [/\s*Per\.?$/i, " "+PER_DOM],
  [/\s*Qui tecum( vivit)?\.?$/i, " "+QUI_TECUM],
  [/\s*Qui vivis( et regnas)?( cum deo)?[,.]?$/i, " "+QUI_VIVIS],
  [/,?\s*Christum Dominum nostrum\.?$/i, ", Christum Dominum nostrum. Amen."],
  [/[.,]?\s*Dominum nostrum Ihesum Christum\.?$/i, ", Dominum nostrum Ihesum Christum filium tuum, "+QUI_TECUM.replace(/^Qui/,"qui")],
  [/[.,]?\s*Dominum nostrum\.?$/i, ", Dominum nostrum Ihesum Christum filium tuum, "+QUI_TECUM.replace(/^Qui/,"qui")]
 ];
 for(const [re,rep] of rules){ if(re.test(s)) return s.replace(re, rep); }
 return /[.!?]$/.test(s) ? s : s+".";
}

function votiveCtx(){
 const items=[];
 const c = {items,
  H:(la,en)=>items.push({k:"h",la,en}), R:la=>items.push({k:"r",la}), A:la=>items.push({k:"a",la}),
  TX:(la,lab,ini)=>items.push({k:"tx",la,lab,ini}), VR:(v,r)=>items.push({k:"vr",v,r}),
  P:(ids,x)=>items.push(Object.assign({k:"p",ids},x||{})), RS:o=>items.push(Object.assign({k:"rs"},o)) };
 c.opening = laus => { c.VR(OPEN_VR[0],OPEN_VR[1]); c.TX(GLORIA_T+" "+(laus?"Laus tibi domine rex eterne glorie.":"Alleluya.")); };
 c.group = (ant, ids, x) => { if(ant) c.A(ant); c.P(ids, x); if(ant) c.A(ant); };
 return c;
}
// Plain extraction from a section's tokens: label -> following text, hymn, responsories, versicles, psalms
function pieces(toks){
 const P = {ps:[], vr:[], rs:[], txt:[], hymn:null};
 let lab = "", i = 0;
 const lastLab = () => lab;
 while(i<toks.length){
  const t=toks[i], k=t[0];
  if(k==="r"){
   const s=t[1].trim();
   if(/^Ymnus\.?$/.test(s)){ // hymn: h token, link, or inline stanzas
    let j=i+1; while(j<toks.length && toks[j][0]==="x") j++;
    const nx=toks[j];
    if(nx && nx[0]==="h"){ P.hymn={title:nx[2], st:nx[3]}; i=j+1; lab=""; continue; }
    if(nx && nx[0]==="l"){ const g=resolveLink(nx[1], nx[2]); if(g && g.k==="h") P.hymn={title:g.title, st:g.st}; i=j+1; lab=""; continue; }
    const st=[]; let cur="", ini="";
    for(; j<toks.length; j++){
     const u=toks[j];
     if(u[0]==="V") break;
     if(u[0]==="n"){ if(cur.trim()){ st.push(clean(ini+cur)); cur=""; ini=""; } continue; }
     if(u[0]==="r"){ if(/^\s*[A-Z]\s*$/.test(u[1])){ ini=u[1].trim(); continue; } break; }
     if(u[0]==="t") cur += u[1];
    }
    if(cur.trim()) st.push(clean(ini+cur));
    if(st.length) P.hymn = {title: st[0].split(/[ ,]/).slice(0,3).join(" "), st};
    i=j; lab=""; continue;
   }
   if(/^\s*[A-Z]\s*$/.test(t[1]) && toks[i+1] && toks[i+1][0]==="t"){ // initial letter split off
    P.txt.push({lab, s:clean(s+toks[i+1][1])}); i+=2; lab=""; continue; }
   lab = s; i++; continue;
  }
  if(k==="p"){ P.ps.push(t[1]); i++; continue; }
  if(k==="rs"){ P.rs.push({r:t[1], v:t[2], kind:t[3]}); i++; continue; }
  if(k==="V"){ const v=toks[i+1]&&toks[i+1][0]==="t"? toks[i+1][1] : ""; let r="";
   if(toks[i+2]&&toks[i+2][0]==="R"&&toks[i+3]&&toks[i+3][0]==="t") r=toks[i+3][1];
   P.vr.push({v:clean(v), r:clean(r)}); i += r? 4 : 2; continue; }
  if(k==="i"){ P.inv = t[1]; i++; continue; }
  if(k==="t"){ if(t[1].trim()) P.txt.push({lab, s:clean(t[1])}); lab=""; i++; continue; }
  i++;
 }
 P.after = re => { const x=P.txt.find(o=>re.test(o.lab)); return x? x.s : null; };
 return P;
}
const fullVRc = (v, r) => { v=clean(v); r=cutTail(r||""); if(!r || isInc(r) || isInc(v)){ const f=fullVR(v.replace(/\.$/,"")); if(f.r){ if(isInc(v)) v=f.v; if(!r || isInc(r)) r=cutTail(f.r); } } return {v, r}; };

// ----- Officium parvum Beate Virginis -----
const PARVUM = {vesperae:"ad-vesperas", completorium:"ad-completori", matutinum:"ad-matutinas", laudes:"in-laudes", prima:"ad-primam", tertia:"ad-tertiam", sexta:"ad-sextam", nona:"ad-nonam"};
function parvumIntermissio(dd0, hour){
 const o = dayOffice(dd0.d), dd = o.dd, k = dd.k, md = dd.d.getMonth()*100+dd.d.getDate()+100, isV = hour==="vesperae"||hour==="completorium";
 if((md===1224 && hour!=="vesperae" && hour!=="completorium") || md>=1225 || md<=113 || (md===1224)) return "a vigilia Natalis Domini usque in crastinum post octavas Epyphanie";
 if((k===-4 && isV) || (k>-4 && k<8)) return "a feria quarta ante Cenam Domini in Vesperis usque in secundam feriam post octavas Pasche";
 if((k===48 && isV) || (k>48 && k<57)) return "a vigilia Pentecostes in Vesperis usque in secundam feriam post festum Trinitatis";
 if((o.rank||0)>=4 && o.type!=="temp") return "in festis duplicibus et totis duplicibus";
 if(isV){ const n = dayOffice(new Date(dd.d.getFullYear(), dd.d.getMonth(), dd.d.getDate()+1)); if((n.rank||0)>=4 && n.type!=="temp") return "in Primis Vesperis festi duplicis"; }
 if(o.type==="bvm") return "quando fit de ea officium in conventu";
 return null;
}
function officeParvum(dd0, hour){
 const o = dayOffice(dd0.d), dd = o.dd, c = votiveCtx();
 const si = I("psalterium-de-officio-beate-virginis-cotidiano-"+PARVUM[hour]);
 const ni = I("psalterium-de-officio-beate-virginis-cotidiano-ad-nonam");
 if(si<0) return {items:[{k:"hole",la:"Officium Beate Virginis: textus non inventus."}], used:[]};
 const P = pieces(SECS[si].toks), N = pieces(SECS[ni].toks);
 const why = parvumIntermissio(dd0, hour);
 c.R(why ? "Officium cotidianum Beate Virginis intermittitur "+why+". Siqui tamen in supradictis temporibus dicere ex devotione voluerint: per se et summisse illud dicant."
         : "Officium cotidianum Beate Virginis. Qui incipit dicat alte usque Dominus tecum, et alii simul prosequantur.");
 c.TX(AVE_F);
 const advent = dd.s==="adv", postEpi = (dd.s==="pepi"||dd.s==="sept") && (dd.d.getMonth()===0 || (dd.d.getMonth()===1 && dd.d.getDate()<2));
 const pasch = dd.k>=0 && dd.k<49, ascens = dd.k>=39 && dd.k<49;
 const ant = P.after(/^Ant\.?$/);
 const ps = P.ps.filter(x=>x!=="tedeum");
 const cap = P.after(/Capitulum/);
 const capT = s => clean(s).replace(/\s*Deo gratias\.?$/,"")+" ℟. Deo gratias.";
 const seasonOr = (h) => { // Advent / after Epiphany orations at Vespers, Lauds (Matutine) and Terce
  if(!["vesperae","laudes","tertia"].includes(h)) return null;
  const i0 = advent ? N.txt.findIndex(x=>/^Deus qui de beate/.test(x.s)) : postEpi ? N.txt.findIndex(x=>/^Deus qui salutis/.test(x.s)) : -1;
  if(i0<0) return null;
  const body = N.txt[i0].s, endV = N.txt[i0+1]? N.txt[i0+1].s : "", endT = N.txt[i0+2]? N.txt[i0+2].s : "";
  const tail = (h==="tertia"? endT : endV);
  return endPer(body.replace(/\.$/,"")+(/^(Christum|Dominum)/.test(tail.trim()) ? ", " : ". ")+tail.trim());
 };
 const oratio = (h, base) => {
  const so = seasonOr(h); if(so){ c.R("Oremus."); c.TX(so, "Oratio"); return; }
  let s = base; if(!s) return;
  if(/etc\.?/.test(s) || isInc(s.replace(/\s*etc\.?.*$/,""))){ const f = fullOf(s.replace(/\s*etc\.?.*$/,"").replace(/\.$/,""), "or", si); if(f) s=f; }
  c.R("Oremus."); c.TX(endPer(s), "Oratio");
 };
 const concl = () => { c.VR("Dominus vobiscum.","Et cum spiritu tuo."); c.VR("Benedicamus domino."+(dd.paschal?" Alleluya, alleluya.":""),"Deo gratias."+(dd.paschal?" Alleluya, alleluya.":"")); };
 const hymn = () => { if(P.hymn){ c.H("Ymnus","Hymn"); c.items.push({k:"hy", title:P.hymn.title, st:P.hymn.st}); } };
 const vr = (n) => { const x = P.vr[n||0]; if(x){ const f=fullVRc(x.v, x.r); c.VR(f.v, f.r); } };
 const psal = () => { c.H("Psalmi","Psalms"); c.R("Non dicatur in huiusmodi officio aliquid de antiphona in principio psalmorum."); c.group(ant, expandGroup(ps)); };
 const capit = () => { if(cap){ c.H("Capitulum","Chapter"); c.TX(capT(cap), null, true); } };
 const cantic = (re, id, alt) => { let a = P.after(re); if(alt) a = alt; if(a){ a = cutTail(a); c.group(a, [id]); } };
 const orFrom = re => { const x = P.txt.find(o=>re.test(o.lab) && o.s.length>20) || P.txt.find(o=>/^C?oncede|^Concede/.test(o.s)); return x? x.s : null; };

 if(hour==="matutinum"){
  c.VR("Domine labia mea aperies.","Et os meum annunciabit laudem tuam."); c.opening(dd.laus);
  if(P.inv){ c.H("Invitatorium","Invitatory"); c.A(P.inv); c.P(["94"]); c.A(P.inv); }
  hymn(); psal(); vr(0);
  c.TX(PATER_S, "Pater noster, secreto"); c.VR("Et ne nos inducas in temptationem.","Sed libera nos a malo.");
  const ben = P.txt.filter(x=>/Benedictio/.test(x.lab)).map(x=>x.s), lec = P.txt.filter(x=>/^Lectio/.test(x.lab));
  lec.forEach((l,i)=>{ c.TX("Iube domne benedicere."); if(ben[i]) c.TX(ben[i], "Benedictio"); c.TX(l.s.replace(/\s*Tu autem[\s\S]*$/,"")+" Tu autem domine miserere nostri. ℟. Deo gratias.", l.lab.replace(/\.$/,""), i===0); if(P.rs[i]) c.RS(P.rs[i]); });
  c.R("Te Deum dicatur quando in choro dicitur."); c.P(["tedeum"], {nog:true});
  vr(1);
  c.R("Sequuntur Laudes.");
 }
 else if(hour==="laudes"){
  c.opening(dd.laus); psal(); capit(); hymn(); vr(0);
  cantic(/Ad Benedictus/, "benedictus");
  c.VR("Dominus vobiscum.","Et cum spiritu tuo.");
  oratio("laudes", orFrom(/^C$|Oratio/) || "Concede nos famulos tuos");
  memParvum(c, si);
  concl();
 }
 else if(hour==="vesperae"){
  c.opening(dd.laus); psal(); capit(); hymn(); vr(0);
  const advAnt = advent ? N.after(/in Adventu dicitur ad Magnificat/) : null;
  let pAnt = pasch ? N.after(/tempore Paschali/) : null; if(pAnt && ascens) pAnt = pAnt.replace(/resurrexit sicut dixit/i,"iam ascendit sicut dixit");
  cantic(/Ad Magnificat/, "magnificat", advAnt || pAnt);
  c.VR("Dominus vobiscum.","Et cum spiritu tuo."); c.R("Vel, si non sit sacerdos qui dicit orationem:"); c.VR("Domine exaudi orationem meam.","Et clamor meus ad te veniat.");
  oratio("vesperae", orFrom(/Oratio/));
  memParvum(c, si);
  concl();
 }
 else if(hour==="completorium"){
  c.VR("Converte nos deus salutaris noster.","Et averte iram tuam a nobis."); c.opening(dd.laus);
  psal(); capit(); if(P.rs[0]) c.RS(P.rs[0]); hymn(); vr(0);
  cantic(/Ad Nunc Dimittis/, "nunc");
  c.VR("Dominus vobiscum.","Et cum spiritu tuo.");
  const last = P.txt.filter(x=>x.s.length>40).slice(-1)[0];
  if(last){ c.R("Oremus."); c.TX(endPer(last.s), "Oratio"); }
  concl();
 }
 else { // Prime, Terce, Sext, None
  c.opening(dd.laus); hymn(); psal(); capit(); if(P.rs[0]) c.RS(P.rs[0]); vr(0);
  c.VR("Dominus vobiscum.","Et cum spiritu tuo.");
  const base = P.txt.find(x=>/Oratio/.test(x.lab) && x.s.length>15) || P.txt.find(x=>/^Concede/.test(x.s));
  oratio(hour, base ? base.s : null);
  concl();
 }
 return {items:c.items, used:[SECS[si].title+" (Officium Beate Virginis cotidianum)"]};
}
function memParvum(c, siHour){ // Memorials of All Saints and of peace, as at Vespers
 const vi = I("psalterium-de-officio-beate-virginis-cotidiano-ad-vesperas"); if(vi<0) return;
 const t = SECS[vi].toks; let lab="", cur=null; const ms=[];
 for(let i=0;i<t.length;i++){ const k=t[i];
  if(k[0]==="r" && /Ad memoriam/.test(k[1])){ cur={title:k[1].replace(/\.\s*Ant\.?\s*$/,"").trim()}; ms.push(cur); lab="ant"; continue; }
  if(!cur) continue;
  if(k[0]==="r" && /Oratio/.test(k[1])){ lab="or"; continue; }
  if(k[0]==="t" && lab==="ant"){ cur.ant=clean(k[1]); lab=""; continue; }
  if(k[0]==="V"){ cur.v=clean(t[i+1][1]); if(t[i+2]&&t[i+2][0]==="R") cur.r=cutTail(t[i+3][1]); continue; }
  if(k[0]==="t" && lab==="or"){ cur.or=clean(k[1]); lab=""; continue; }
 }
 if(!ms.length) return;
 c.H("Memorie","Commemorations");
 ms.forEach(m=>{ c.R(m.title+"."); if(m.ant) c.A(m.ant); if(m.v) c.VR(m.v, m.r||""); if(m.or){ c.R("Oremus."); c.TX(endPer(m.or),"Oratio"); } });
}

// ----- Officium Defunctorum -----
const DEF_OR = {
 omnes:{la:"Pro omnibus fidelibus defunctis", ors:["Fidelium deus"]},
 fratres:{la:"Pro fratribus, familiaribus et benefactoribus", ors:["Deus venie","Deus qui nos patrem","Fidelium deus"]},
 anniv:{la:"In anniversario", ors:["Deus indulgentiarum","Deus venie","Fidelium deus"]},
 episcopus:{la:"Pro episcopo defuncto", ors:["Deus qui inter apostolicos","Deus venie","Fidelium deus"]},
 vir:{la:"Pro viro defuncto", ors:["Inclina domine","Deus venie","Fidelium deus"]},
 femina:{la:"Pro femina defuncta", ors:["Quesumus domine pro tua","Deus venie","Fidelium deus"]}
};
const DOPTS = {lect:"ix", pro:"fratres"};
function setDefunct(o){ Object.assign(DOPTS, o||{}); }
function defOratio(start){ const si=I("orationes-in-officio-defunctorum-defunctorum-breviarium"); if(si<0) return null; const f=fold(start); const t=SECS[si].toks.find(x=>x[0]==="t" && fold(x[1]).startsWith(f)); return t? clean(t[1]) : null; }
function defIntermissio(d){
 const o = dayOffice(d), dd=o.dd, k=dd.k, md=(d.getMonth()+1)*100+d.getDate();
 const n = dayOffice(new Date(d.getFullYear(), d.getMonth(), d.getDate()+1));
 const kal = KAL[keyOf(d)];
 if(d.getDay()===6) return "in omnibus Sabbatis";
 if(md>=1224 || md<=113) return "a vigilia Natalis Domini usque ad octavas Epyphanie";
 if(k>=-4 && k<=8) return "a feria quarta ante Cenam Domini usque ad feriam secundam post octavas Pasche";
 if(k>=38 && k<46) return "a vigilia Ascensionis usque ad octavam ipsius";
 if(k>=48 && k<63) return "a vigilia Pentecostes usque ad Dominicam post Trinitatem";
 if(o.type==="octave"||o.type==="octday") return "per omnes octavas";
 if(o.type!=="temp" && (o.rank||0)>=4) return "in festis duplicibus et totis duplicibus";
 if(n.type!=="temp" && (n.rank||0)>=4) return "in Primis Vesperis festi duplicis";
 if((kal && /Vigilia/i.test(kal.x||"")) || (n.type!=="temp" && n.type!=="iii" && (n.rank||0)>=2)) return "in vigilia festi (nisi trium fuerit lectionum)";
 return null;
}
function deadParts(toks){ // ordered structure of a segment of the commemoration of the dead
 const out=[]; let lab="", ant=null;
 for(let i=0;i<toks.length;i++){ const t=toks[i], k=t[0];
  if(k==="r"){ lab=t[1].trim(); const m=lab.match(/In (Primo|Secundo|Tertio) Nocturno/); if(m) out.push({k:"noct", n:["Primo","Secundo","Tertio"].indexOf(m[1])}); continue; }
  if(k==="t" && /Ant\.?$/.test(lab)){ ant=clean(t[1]); lab=""; continue; }
  if(k==="p"){ if(ant){ out.push({k:"ps", ant, id:t[1]}); ant=null; } continue; }
  if(k==="t" && /^Lectio/.test(lab)){ out.push({k:"lec", lab:lab.replace(/\.$/,""), s:clean(t[1])}); lab=""; continue; }
  if(k==="rs"){ out.push({k:"rs", r:t[1], v:t[2], kind:t[3]}); continue; }
  if(k==="R" && toks[i-1] && toks[i-1][0]!=="t"){ // responsory written out: R text V text (V text...)
   let r="", vv=[], j=i+1;
   for(; j<toks.length && toks[j][0]!=="V"; j++){ if(toks[j][0]==="t") r+=toks[j][1]; else if(toks[j][0]==="n"||toks[j][0]==="r") break; }
   while(j<toks.length && toks[j][0]==="V"){ vv.push(clean(toks[j+1][1])); j+=2; while(j<toks.length && (toks[j][0]==="u" || (toks[j][0]==="t" && clean(toks[j][1]).split(" ").length<=2))) j++; }
   out.push({k:"rsm", r:clean(r), vv}); i=j-1; continue; }
  if(k==="V"){ const v=clean(toks[i+1]&&toks[i+1][1]); let r=""; if(toks[i+2]&&toks[i+2][0]==="R"&&toks[i+3]&&toks[i+3][0]==="t"&&!(toks[i+4]&&toks[i+4][0]==="V")) { r=cutTail(toks[i+3][1]); i+=3; } else i+=1;
   out.push({k:"vr", v, r}); continue; }
 }
 return out;
}
function officeDefunct(dd0, hour){
 const c = votiveCtx(), d = dd0.d, kd = keyOf(d);
 const si = I("in-commemoratione-omnium-fidelium-defunctorum-breviarium");
 const hmap = {vesperae:"V1", matutinum:"M", laudes:"L"};
 if(!hmap[hour] || si<0){ c.R("Officium Defunctorum habet tantum Vesperas, Matutinas (vigilias) et Laudes. Ad horas diei fit officium de die."); return {items:c.items, used:[]}; }
 const souls = (kd==="11-01" && hour==="vesperae") || (kd==="11-02" && hour!=="vesperae");
 const pro = souls ? "omnes" : DOPTS.pro, nine = souls || DOPTS.lect!=="iii";
 const why = souls ? null : defIntermissio(hour==="vesperae" ? d : d);
 c.R(souls ? "In Commemoratione Omnium Fidelium Defunctorum." : (nine? "Vigilie novem lectionum" : "Vigilie trium lectionum")+" pro defunctis. "+DEF_OR[pro].la+".");
 if(why) c.R("Intermittuntur vigilie mortuorum "+why+". Si tamen presens defunctus fuerit, officium vigiliarum pro eo agi poterit.");
 const parts = deadParts(segTok(si,"main",hmap[hour])||[]);
 const REQ = {req:true};
 const AP = {v:"A porta inferi.", r:"Erue domine animas eorum."};
 const orations = () => {
  c.VR("Dominus vobiscum.","Et cum spiritu tuo."); c.R("Oremus.");
  const L = DEF_OR[pro].ors.map(defOratio).filter(Boolean);
  L.forEach((s,i)=>{ let x = s.replace(/\s*(Per\.?|Qui vivis[\s\S]*)$/,"").trim(); if(i===L.length-1) x += " "+(/^Fidelium/.test(s)? QUI_VIVIS : PER_DOM); c.TX(x, "Oratio"); });
  c.VR("Requiescant in pace.","Amen.");
 };
 const psalm = p => { const ids = p.id==="148" ? ["148","149","150"] : [p.id]; c.group(p.ant, ids, REQ); };
 if(hour==="vesperae"){
  c.H("Ad Vesperas","Vespers");
  parts.filter(p=>p.k==="ps").forEach(psalm);
  c.TX(PATER_F, "Pater noster, secreto"); c.R("Non pronuncietur Et ne nos, sed dicatur psalmus:"); c.P(["145"], REQ);
  c.VR(AP.v, AP.r); orations();
 }
 else if(hour==="laudes"){
  c.H("In Laudibus","Lauds");
  parts.filter(p=>p.k==="ps").forEach(psalm);
  c.TX(PATER_F, "Pater noster, secreto"); c.P(["129"], REQ);
  c.VR(AP.v, AP.r); orations();
 }
 else {
  c.R("Ad Matutinas non dicatur Domine labia, nec Deus in adiutorium, neque Invitatorium, neque Venite, sed dicto Pater noster et Credo statim incipiatur.");
  c.TX(PATER_F, "Pater noster, secreto"); c.TX(CREDO_F(), "Credo, secreto");
  const noct = [[],[],[]]; let n=-1; parts.forEach(p=>{ if(p.k==="noct") n=p.n; else if(n>=0) noct[n].push(p); });
  const dow = d.getDay(), pick = nine ? [0,1,2] : [[0,3].includes(dow)?0 : [1,4].includes(dow)?1 : 2];
  if(!nine) c.R("In vigiliis trium lectionum: Dominica et feria quarta psalmi primi nocturni, feria secunda et quinta secundi, feria tercia et sexta tercii, cum suis antiphonis, versiculo, lectionibus et responsoriis.");
  pick.forEach((ni,pi)=>{
   const L = noct[ni]; c.H("In "+["Primo","Secundo","Tertio"][ni]+" Nocturno","Nocturn "+(ni+1));
   L.filter(p=>p.k==="ps").forEach(psalm);
   const v = L.find(p=>p.k==="vr"); if(v) c.VR(v.v, v.r || (/^A porta/.test(v.v)? AP.r : ""));
   c.R("Lector non petat benedictionem, sed dicto Pater noster, et subiuncto Et ne nos, ac responso Sed libera, incipiat legere.");
   c.TX(PATER_S, "Pater noster, secreto"); c.VR("Et ne nos inducas in temptationem.","Sed libera nos a malo.");
   const seq = L.filter(p=>p.k!=="ps" && p.k!=="vr");
   let li=0;
   seq.forEach((p,qi)=>{
    if(p.k==="lec"){ li++; c.TX(p.s, p.lab, qi===0); return; }
    const lastOfIii = !nine && li===3, lastOfIx = nine && ni===2 && li===3;
    if(lastOfIii){ c.R("In ultimo responsorio dicatur tantum primus versus. Post resumptionem vero responsorium non repetatur."); c.items.push({k:"rsm", ...LIBERA(1)}); return; }
    if(p.k==="rsm"){ if(lastOfIx) { const lb = souls ? LIBERA(5) : LIBERA(3); if(!souls) c.R("Nonum responsorium dicatur tantum cum his tribus versibus. Post ultimum versum responsorium ex integro repetatur."); c.items.push({k:"rsm", ...lb, rep:true}); } else c.items.push({k:"rsm", r:p.r, vv:p.vv}); return; }
    if(p.k==="rs") c.RS(p);
   });
   if(!nine || ni<2) c.R("Post resumptionem responsorii non dicatur Requiem, sed statim incipiatur.");
  });
  if(nine) c.R("Sequuntur Laudes.");
 }
 return {items:c.items, used:[SECS[si].title, "Officium Defunctorum (rubrica)"].concat(hour!=="matutinum"? ["Orationes in Officio Defunctorum"] : [])};
}
function LIBERA(n){ // ninth responsory: all five verses (All Souls), three (weekly vigils), or first only (vigils of three lessons)
 const si = I("in-commemoratione-omnium-fidelium-defunctorum-breviarium");
 const parts = deadParts(segTok(si,"main","M")||[]); const lb = parts.filter(p=>p.k==="rsm").slice(-1)[0] || {r:"Libera me domine de morte eterna in die illa tremenda.", vv:[]};
 const vv = lb.vv; let pick = vv;
 if(n===3) pick = [vv[0], vv[1], vv.find(v=>/^Creator/.test(v))].filter(Boolean);
 if(n===1) pick = vv.slice(0,1);
 return {r:lb.r, vv:pick};
}
// ---------- memorials ----------
const FORMULA = { // "Quomodo sint memorie faciende" (Humbert)
 mart:{V:["Hic est vere","Gloria et honore"], L:["Qui vult","Corona"]},
 marts:{V:["Gaudent","Letamini"], L:["Isti sunt sancti","Mirabilis"]},
 conf:{V:["Confessor","Amavit"], L:["Euge","Iustus germinabit"]},
 doct:{V:["Confessor","Amavit"], L:["Euge","Iustus germinabit"]},
 virg:{V:["Ista est","Diffusa"], L:["Veni electa","Adducentur regi"]},
 virgs:{V:["Prudentes virgines","Adducentur regi"], L:["Simile est regnum celorum decem virginibus","Media nocte"]}
};

function fullVR_(inc){ const k=fold(inc); const h = vrIndex().find(x=>x.f.startsWith(k) && x.v.length>inc.length+2) || vrIndex().find(x=>x.f.startsWith(k)); return h? {v:h.v, r:h.r} : {v:inc, r:""}; }
function sectOr(si){ for(const h of ["V1","L","M","V2","P","T","S","N","C"]){ const o=seg(si).main[h]? S(si,"main",h).or : null; if(o) return o; } return null; }

// O antiphons: Magnificat on the seven days before the Vigil of Christmas (Dec 17–23)
let EVE = null; // date whose Vespers are being assembled
function oAnt(d){ if(!d || d.getMonth()!==11 || d.getDate()<17 || d.getDate()>23) return null; const si=I("o-antiphons"); if(si<0) return null; const L=SECS[si].toks.filter(t=>t[0]==="t" && /^\s*O /.test(t[1])).map(t=>t[1].trim()); return L[d.getDate()-17] || null; }

// ---------- Christmastide (Vigil of Christmas to the octave of the Epiphany) ----------
const XORD = d => { const m=d.getMonth(), x=d.getDate(); return m===11 ? x : (m===0 ? 100+x : -1); }; // Dec 24 → 24 … Jan 13 → 113
const xmasWin = d => { const t=XORD(d); return t>=24 && t<=113 && !(t>31 && t<101); };
function tokText(si, re){ if(si<0) return null; const t=SECS[si].toks.find(x=>x[0]==="t" && re.test(x[1])); return t? t[1].trim() : null; }
function sunInXmasOct(d){ const y = d.getMonth()===11 ? d.getFullYear() : d.getFullYear()-1; for(let x=25;x<=29;x++) if(new Date(y,11,x,12).getDay()===0){ return new Date(y,11,30,12).getDay()===6 ? 31 : 30; } return null; }
function xmasForms(kind){
 const s46=I("breviarium-in-natali-domini-ad-matutinas"), s47=I("breviarium-circumcisione-domini-vesperas");
 const ST="Da nobis quesumus domine imitari quod colimus, ut discamus et inimicos diligere: quia eius natalicia celebramus, qui novit eciam pro persecutoribus exorare Christum dominum nostrum.";
 const JO=tokText(138,/^\s*Ecclesiam tuam domine benignus/) || "Ecclesiam tuam domine benignus illustra.";
 const IN=fullOf("Deus cuius hodierna","or",141) || "Deus cuius hodierna die preconium Innocentes martyres.";
 const TH=tokText(140,/^\s*Deus pro cuius ecclesia/);
 const CON=(TGT["concede-nativitas"]||{}).s, OMN=(TGT["omnipotens-nativitas"]||{}).s;
 const SAL=(fullOf("Deus qui salutis","or")||"").replace(/\s*$/,"")+(/suscipere\.?$/.test(fullOf("Deus qui salutis","or")||"")? "" : "");
 const salFull = SAL.replace(/suscipere\.?$/,"suscipere, Dominum nostrum Ihesum Christum filium tuum, qui tecum vivit et regnat in unitate Spiritus Sancti Deus, per omnia secula seculorum. Amen.");
 const OM = {v:"In omnem terram exivit sonus eorum.", r:"Et in fines orbis terre verba eorum."};
 const L = kind==="L";
 return {
  nat: {title:"De Nativitate Domini", ant: L? tokText(s46,/^\s*Nesciens mater virgo virum peperit/) : tokText(s46,/^\s*Gaudeamus omnes fideles/), vr: fullVR(L? "Benedictus qui venit" : "Tanquam sponsus"), or: CON},
  ste: {title:"De Sancto Stephano", ant: L? fullAnt("Ecce video",138) : fullAnt("Stephanus vidit",139), vr: fullVR(L? "Corona aurea" : "Gloria et honore"), or: ST},
  steSeq: {title:"De Sancto Stephano", ant: tokText(138,/^\s*Tu principatum tenes/), vr: fullVR("Gloria et honore"), or: ST},
  joh: {title:"De Sancto Iohanne", ant: L? fullAnt("Hic est discipulus ille",140) : fullAnt("Valde honorandus",138), vr: L? fullVR("Annunciaverunt") : OM, or: JO},
  johSeq: {title:"De Sancto Iohanne", ant: fullAnt("Valde honorandus",138), vr: OM, or: JO},
  inn: {title:"De Sanctis Innocentibus", ant: L? fullAnt("Herodes iratus",141) : fullAnt("A bimatu",141), vr: L? fullVR("Mirabilis") : fullVR("Letamini in domino"), or: IN},
  innSeq: {title:"De Sanctis Innocentibus", ant: fullAnt("Ambulabunt mecum",139), vr: fullVR("Letamini in domino"), or: IN},
  thoSeq: {title:"De Sancto Thoma", ant: fullAnt("Hic est vere martyr",140), vr: fullVR("Gloria et honore"), or: TH},
  sun: {title:"De Dominica", ant: L? tokText(s46,/^\s*Dum medium silentium/) : tokText(s46,/^\s*Erant Ioseph et Maria mater Ihesu mirantes/), vr: fullVR(L? "Notum fecit" : "Verbum caro"), or: OMN},
  sunE: {title:"De Dominica", ant: L? tokText(I("breviarium-per-octavas-epiphanie"),/^\s*Fili quid fecisti nobis/) : tokText(I("breviarium-per-octavas-epiphanie"),/^\s*Puer Ihesus proficiebat/), vr: fullVR(L? "Omnis terra" : "Omnes de Saba"), or: (TGT["vota-quesumus-epiphanie"]||{}).s},
  bvm: {title:"De Beata Virgine", ant: L? tokText(s47,/^\s*Rubum quem viderat/) : tokText(s47,/^\s*Germinavit radix Iesse/), vr: null, or: salFull}
 };
}
function xmasMemList(kind, d, o, B, restB){
 const t = XORD(d), F = xmasForms(kind), out=[]; const sun = sunInXmasOct(d);
 const add = x => x && out.push(x);
 const XN = /Stephani|Iohannis Apostoli|Innocent|Thome Episcopi|Nativitas Domini|Circumcisio|Epiphan/i;
 if(kind==="L"){
  if(t===24){ if(d.getDay()===0) add(memoria({kind:"sunday"},"L",{dd:o.dd, sundayDD:o.dd})); return out; }
  if(t>=26 && t<=31 && t!==30) add(F.nat);
  if(t>=27 && t<=101) add(F.ste);
  if(t>=28 && t<=102) add(F.joh);
  if(t>=29 && t<=103) add(F.inn);
  if(t===sun) add(F.sun);
  if(t>=107 && t<=112 && d.getDay()===0) add(F.sunE);
  (o.mems||[]).filter(m=>m.kind==="feast" && m.f && !XN.test(m.f.name)).forEach(m=>add(memoria(m,"L",{dd:o.dd, paschal:false})));
  if(t>=102 && t<=113 && t!==105 && t!==106) add(F.bvm);
  return out;
 }
 // Vespers of the evening of d
 if(!restB && B){ const n=XORD(new Date(d.getFullYear(), d.getMonth(), d.getDate()+1, 12));
  const seq = {25:F.steSeq, 26:F.johSeq, 27:F.innSeq, 28:F.thoSeq, 101:F.steSeq, 102:F.johSeq, 103:F.innSeq}[t];
  if(seq) add(seq);
  else if(B.f && B.type!=="temp" && !XN.test(B.f.name||"") && (B.rank||0)>=1) add(memoria({kind:"feast", f:B.f},"V1",{dd:B.dd}));
 }
 if(restB && o.f && o.type!=="temp" && !XN.test(o.f.name||"")) add(Object.assign(memoria({kind:"feast", f:o.f},"V2",{dd:o.dd}),{}));
 if(t>=26 && t<=30) add(F.nat);
 if(t>=27 && t<=31) add(F.ste);
 if(t>=28 && t<=101) add(F.joh);
 if(t>=29 && t<=102) add(F.inn);
 if(t===sun) add(F.sun);
 if(t>=107 && t<=112 && d.getDay()===0) add(F.sunE);
 if(t===113 && B && B.dd && B.dd.dow===0) add(memoria({kind:"sunday"},"V1",{dd:B.dd, sundayDD:B.dd}));
 (B && B.mems||[]).filter(m=>m.kind==="feast" && m.f && m.f.rank<=1 && !XN.test(m.f.name)).forEach(m=>add(memoria(m,"V1",{dd:B.dd})));
 if(B && B.type==="iii" && B.f && !XN.test(B.f.name)) add(memoria({kind:"feast", f:B.f},"V1",{dd:B.dd}));
 if(t>=102 && t<=113 && t!==105 && t!==106) add(F.bvm);
 const seen=new Set(); return out.filter(m=>{ if(!m) return false; const k=m.title; if(seen.has(k)) return false; seen.add(k); return true; });
}

function memoria(m, hour, ctx){
 // hour: "L", "V1" (first Vespers of the commemorated), "V2"
 const H2 = hour==="L" ? "L" : hour;
 if(m.kind==="feast" || m.kind==="octave"){
  const f = m.f, si = f.si, cat = f.cat, com = communeFor(cat, ctx.paschal);
  let ant=null, vr=null, or=null;
  const vg = hour==="V1" ? vigilSec(f) : -1;
  if(vg>=0){ const sv=S(vg,"main","V1"); ant = sv.cant; vr = sv.vr; }
  if(si!=null){ const sl=S(si,"main",H2); ant = ant || sl.cant; vr = vr || sl.vr; if(!ant && hour!=="L"){ const o2=S(si,"main",hour==="V1"?"V2":"V1"); ant=o2.cant; vr=vr||o2.vr; } or = sectOr(si); }
  const fm = FORMULA[cat] || FORMULA.conf;
  if(!ant){ const inc = fm[hour==="L"?"L":"V"][0]; ant = fullAnt(inc, com); if(ant===inc && com>=0) ant = S(com,"main",hour==="L"?"L":"V2").cant || S(com,"main","V1").cant || inc; }
  if(!vr){ vr = fullVR(fm[hour==="L"?"L":"V"][1]); }
  if(!or && com>=0) or = sectOr(com);
  return {title:(m.kind==="octave"?"De octava ":"De ")+f.name, ant, v:vr.v, r:vr.r||"", or};
 }
 if(m.kind==="sunday" || m.kind==="tempore"){
  const dd = ctx.sundayDD || ctx.dd; const tmp = temporal(dd); const sr = tmp.serie? serie(tmp.serie) : null;
  let ant=null, vr=null, or=null;
  for(const x of tmp){ if(m.kind==="sunday" && x.blk!=="main") continue; const sl=S(x.si,x.blk,hour==="L"?"L":hour); if(!ant && sl.cant) ant=sl.cant; if(!vr && sl.vr) vr=sl.vr; }
  if(!ant && hour!=="L") for(const x of tmp){ if(m.kind==="sunday" && x.blk!=="main") continue; const sl=S(x.si,x.blk,hour==="V1"?"V2":"V1"); if(sl.cant){ ant=sl.cant; vr=vr||sl.vr; break; } }
  if(!vr) for(const x of tmp){ if(m.kind==="sunday" && x.blk!=="main") continue; for(const h2 of (hour==="L"? ["L","V1","V2"] : ["V1","V2","L"])){ const sl=S(x.si,x.blk,h2); if(sl.vr && sl.vr.r){ vr=sl.vr; break; } } if(vr) break; }
  if(m.kind==="sunday" && sr){ ant = (hour==="L"? sr.ben : sr.mag) || ant; or = sr.or; }
  if(hour!=="L"){ const oa = oAnt(EVE); if(oa) ant = oa; }
  if(hour==="L" && m.kind==="tempore" && ctx && ctx.thomasDay){ const si=I("o-antiphons"); const t=si>=0? SECS[si].toks : []; if(ctx.thomasDay==="own"){ const i=t.findIndex(x=>x[0]==="r"&&/Memoria de Adventu in die Sancti Thome/.test(x[1])); if(i>=0) ant=t[i+1][1].trim(); } else { const g=resolveLink("ant-dicit-dominus","Dicit dominus"); if(g && g.s) ant=g.s; } }
  if(!or) for(const x of tmp){ const o=sectOr(x.si); if(o){ or=o; break; } }
  return {title: m.kind==="sunday"? "De Dominica" : "De tempore", ant, v:vr&&vr.v, r:vr&&vr.r, or};
 }
 if(m.kind==="bvm"){
  const si = hour==="L"? I("psalterium-de-officio-beate-virginis-cotidiano-in-laudes") : I("psalterium-de-officio-beate-virginis-cotidiano-ad-vesperas");
  const segs = seg(si).main; const sl = slots([].concat(...Object.values(segs)), si);
  const orV = slots([].concat(...Object.values(seg(I("psalterium-de-officio-beate-virginis-cotidiano-ad-vesperas")).main)), 0).or;
  return {title:"De Beata Virgine", ant: sl.cant, v: sl.vr&&sl.vr.v, r: sl.vr&&sl.vr.r, or: (sl.or && sl.or.length>30)? sl.or : orV};
 }
 if(m.kind==="cross") return {title:"De Cruce", ant:"Crucifixus surrexit a mortuis redemit nos alleluya alleluya.", v:"Dicite in nationibus alleluya.", r:"Quia dominus regnavit a ligno alleluya.", or:(TGT["deus-qui-pro-cruce"]||{}).s};
 if(m.kind==="dominic"){
  const L = hour==="L";
  return {title:"De Beato Dominico", ant: fullAnt(L?"Benedictus redemptor":"Magne pater", I("in-festo-beati-dominici-breviarium")), v: L?"Lex dei eius in corde ipsius.":"Os iusti meditabitur sapientiam.", r: L?"Et non supplantabuntur gressus eius.":"Et lingua eius loquetur iudicium.", or:(TGT["deus-qui-ecclesiam"]||{}).s};
 }
 return null;
}
// Standing memorials of Humbert's rubric "De memoriis faciendis"
function standing(o, hour, isFriEve){
 const dd=o.dd, k=dd.k, key=keyOf(dd.d), out=[];
 const md0 = dd.d.getMonth()*100+dd.d.getDate();
 const big = (o.rank||0)>=4 || (o.type==="temp" && ([0,39,49,56].includes(k) || md0===1125 || md0===6));
 // Our Lady on Saturdays (Friday Vespers and Saturday Lauds) and from Stephen's octave to the Epiphany octave
 const satOK = o.type!=="bvm" && !big && !(dd.s==="nat") && k!==-1 && k!==6 && k!==55 && !(["octave","octday"].includes(o.type) && /Assumpt|Nativitate Beate|Nativitas Sancte Marie|Sancte Marie/i.test(o.f&&o.f.name||""));
 if((hour==="L" && dd.dow===6 && satOK) || (hour!=="L" && isFriEve && satOK)) out.push({kind:"bvm"});
 const md = dd.d.getMonth()*100+dd.d.getDate();
 if(o.type!=="bvm" && !big && ((md>=2 && md<=13 && md!==5 && md!==6) || (md===1102 && hour==="L") ) && !out.length && md<=13) out.push({kind:"bvm"});
 // Cross in Paschal time
 if(o.rank!==5 && key!=="05-03"){ if((hour!=="L" && k>=0 && k<38) || (hour==="L" && k>=7 && k<=38)) out.push({kind:"cross"}); }
 // St Dominic daily
 // not from Lauds of the Vigil of Christmas to the Epiphany octave inclusive; not from Vespers of Wednesday in Holy Week to Low Sunday; not from Vespers of the Pentecost vigil to Trinity
 const noDom = big || md>=1124 || md<=13 || (k===-4 && hour!=="L") || (k>=-3 && k<=7) || (k===48 && hour!=="L") || (k>=49 && k<=56) || (key==="11-02" && hour==="L") || (o.type==="octave" && /Dominici/.test(o.f&&o.f.name||"")) || (o.f && /Dominici/.test(o.f.name));
 if(!noDom) out.push({kind:"dominic"});
 return out;
}
// De ordine memoriarum: feast (simplex+) before octave and Sunday; octave before Sunday and before Our Lady on Friday/Saturday;
// Sunday and Our Lady before three-lesson and memoria-only feasts; Advent/Lent before Our Lady; Our Lady in Advent before St Andrew;
// the Cross after all but St Dominic; St Dominic last. The memorial of the office that yields its Vespers comes first (as in the Ordo).
const MORDER = {tempore:-1, feast2:0, octave:1, sunday:2, bvm:3, feast1:5, cross:6, dominic:7};
const FSTOP = new Set(["octava","octave","octavas","infra","sancti","sancte","sanctorum","beati","beate","apostoli","apostolorum","virginis","martyris","martyrum","episcopi","confessoris","conf","pape","festum","dies"]);
function sameFeast(f1, f2){ if(!f1 || !f2) return false; const w = n => fold(n||"").split(" ").filter(x=>x.length>3 && !FSTOP.has(x)); const a = w(f1.name), b = new Set(w(f2.name)); return a.some(x=>b.has(x)); }
function orderMems(list, dd){ return list.map((m,i)=>({m, i, o: m.yields ? -10 : m.kind==="feast"? (m.f.rank>=2? MORDER.feast2 : MORDER.feast1) : (m.kind==="bvm" && dd && dd.s==="adv" && list.some(x=>x.kind==="octave"&&/Andree/.test(x.f&&x.f.name||""))) ? 0.9 : MORDER[m.kind]})).sort((a,b)=>a.o-b.o||a.i-b.i).map(x=>x.m); }

// ---------- sources for an office ----------
function vigilSec(f){ if(f.si==null) return -1; const w=words(SECS[f.si].title); for(let i=132;i<=278;i++){ const t=SECS[i].title; if(!/Vigilia/i.test(t)) continue; const tw=words(t).filter(x=>x!=="vigilia"); const hit=w.filter(x=>tw.includes(x)).length; if(hit>=Math.max(1, w.length<=2? w.length : w.length-1) && tw.length<=w.length+1) return i; } return -1; }
function feastSources(f, paschal, v1){ const L=[]; if(v1){ const vg=vigilSec(f); if(vg>=0) L.push({si:vg, blk:"main", vigil:true}); } if(f.si!=null) L.push({si:f.si, blk:"main"}); const c=communeFor(f.cat, paschal); if(c>=0) L.push({si:c, blk:"main", common:true}); if(paschal){ const c2=communeFor(f.cat, false); if(c2>=0 && c2!==c) L.push({si:c2, blk:"main", common:true, alt:true}); } return L; }
function sourcesOf(o, v1){ if(o.type==="bvm") return [{si:o.f.si, blk:"main"}]; if(o.type==="defunct") return [{si:o.f.si, blk:"main"}].concat(temporal(o.dd)); if(o.f && (o.type==="feast"||o.type==="octday"||o.type==="octave"||o.type==="iii")) return feastSources(o.f, o.paschal, v1); const L = temporal(o.dd); if(v1 && o.type==="temp" && o.xt){ const vg = {39:"in-vigilia-ascensionis-breviarium", 49:"in-vigilia-pentecostes-breviarium"}[o.dd.k]; const vi = vg ? I(vg) : -1; if(vi>=0 && seg(vi).main.V1) return [{si:vi, blk:"main"}].concat(L); } return L; }
function bvmAlt(si, start){ for(const t of SECS[si].toks){ if(t[0]==="t" && fold(t[1]).startsWith(fold(start))) return t[1].trim(); } return null; }
const TOTDUP_V1 = ["112","116","145","146","147"];
const SUN = [["92"],["99"],["62","66"],["benedicite"],["148","149","150"]];

// ---------- assembly ----------
const OPTS = {defunct:false, parvum:false};
function setOptions(o){ Object.assign(OPTS, o||{}); }

// ---- blessings at Matins lessons and after Compline (Humbert, sec. "Benedictiones Lectionum in Matutinis"; Compline: "Deinde detur benedictio") ----
const BEN_STD = ["Benedictione perpetua, benedicat nos pater eternus.","Unigenitus dei filius, nos benedicere et adiuvare dignetur.","Spiritus sancti gratia illuminare dignetur sensus et corda nostra.","Deus pater omnipotens, sit nobis propitius et clemens.","Ad gaudia paradisi, perducat nos misericordia Christi.","Ignem sui amoris, accendat deus in cordibus nostris.","Ille nos benedicat, qui sine fine vivit et regnat.","Divinum auxilium, maneat semper nobiscum.","Ad societatem civium supernorum, perducat nos rex angelorum."];
const BEN_BVM = ["Alma virgo virginum, intercedat pro nobis ad dominum.","Sancta dei genitrix, sit nobis auxiliatrix.","Nos cum prole pia, benedicat virgo Maria.","Ab hoste maligno eripiat nos dei genitrix virgo.","Ihesus Marie filius, sit nobis clemens et propicius.","Stella Maria maris succurre piissima nobis.","Oret voce pia, pro nobis virgo Maria.","In tribulatione et angustia subveniat nobis pia virgo Maria.","Ad societatem civium supernorum, perducat nos regina angelorum."];
const ROMN = {i:1,ii:2,iii:3,iv:4,v:5,vi:6,vii:7,viii:8,ix:9,prima:1,secunda:2,tertia:3,tercia:3,quarta:4,quinta:5,sexta:6,septima:7,octava:8,nona:9};
const TRIDUUM = /Cena Domini|Parasceve|Sabbato sancto/i;
function addBlessings(items, dd, hour, used){
 if(hour==="completorium"){
  if(/Cena Domini|Parasceve/i.test(dd.name||"")) return;
  const i = items.findIndex(x=>x.k==="raw" && x.toks && x.toks.some(t=>t[0]==="u" && /Deinde detur benedictio/.test(t[1])));
  let at = i;
  if(at<0){ for(let q=items.length-1;q>=0;q--){ if(items[q].k==="vr" && /Benedicamus domino/i.test(items[q].v||"")){ at=q; break; } } }
  if(at<0) return;
  items.splice(at+1, 0, {k:"h", la:"Benedictio", en:"Blessing"}, {k:"tx", la:"Benedicat et custodiat nos omnipotens et misericors dominus, Pater et Filius et Spiritus sanctus. ℟. Amen.", lab:"Benedictio", ini:true});
  return;
 }
 if(hour!=="matutinum" || TRIDUUM.test(dd.name||"")) return;
 const titles = [...used].map(i=>SECS[i]&&SECS[i].title||"").join(" | ");
 const bvm = /(Beate|Sancte) Marie|Beata Virgine|Purificatione|Annuntiatione/i.test(titles);
 const xmas = keyOf(dd.d)==="12-25";
 const raws = items.filter(x=>x.k==="raw" && x.toks);
 // count lessons to know if nine or three
 let maxN = 0; raws.forEach(x=>x.toks.forEach(t=>{ if(t[0]==="r"){ const m=/Lectio\s+([A-Za-z]+)/i.exec(t[1]); if(m && ROMN[m[1].toLowerCase()]) maxN=Math.max(maxN, ROMN[m[1].toLowerCase()]); } }));
 const nine = maxN>3;
 raws.forEach(x=>{
  const T = x.toks; if(T.some(t=>t[0]==="u" && /Lector non petat/.test(t[1]))) return;
  if(T.some(t=>/Iube domne benedicere/.test(t[1]||""))) return;
  const out = []; let seq = 0;
  for(let i=0;i<T.length;i++){
   const t = T[i]; if(t[0]==="r" && /^\s*Lectio\.?\s*$/.test(t[1])){ t.__n = ++seq; } const m = t[0]==="r" && /\bLectio\s+([A-Za-z]+)\b/i.exec(t[1]);
   let n = (m && ROMN[m[1].toLowerCase()]) || t.__n;
   if(!n && t[0]==="r" && /^\s*Omelia/i.test(t[1])){ let prevLect=false; for(let q=out.length-1;q>=Math.max(0,out.length-4);q--){ if(out[q][0]==="r" && /Lectio|Secundum/i.test(out[q][1])) prevLect=true; } if(!prevLect) n=7; }
   if(!n){ out.push(t); continue; }
   // gospel lesson (homily) ?
   let j=i+1, gospel=/Secundum|Evangel|Omelia/i.test(t[1]);
   while(j<T.length && !(T[j][0]==="x"||T[j][0]==="rs"||T[j][0]==="p"||T[j][0]==="V"||(T[j][0]==="r" && /Lectio|Ps\.|Ant\.|Ad Laudes|Te deum|Nocturn|In Laudibus/i.test(T[j][1])))){ if(T[j][0]==="r" && /Omelia|Evangel|Secundum/i.test(T[j][1])) gospel=true; j++; }
   let b;
   if(bvm){ const k = nine ? n-1 : n+5; b = BEN_BVM[k]; if((nine?n===7:n===1) && gospel) b = "Evangelica lectio, sit nobis salus et protectio."; }
   else { b = BEN_STD[nine ? n-1 : n-1]; if(n===7 && gospel) b = "Evangelica lectio, sit nobis salus et protectio."; if(xmas && n===8) b="Per evangelica dicta, deleantur nostra delicta."; if(xmas && n===9) b="Intellectum sancti evangelii, aperiat nobis virtus spiritus sancti."; }
   if(j>i+1 && T[j] && T[j][0]==="x" && T[j-1][0]==="t" && T[j-1][1].trim().length<12) j--; if(j>i+1 && T[j-1][0]==="R") j--;
   if(n===1 || (nine && (n===4 || n===7))) out.push(["n"],["t"," Pater noster. "],["u","secreto. "],["t"," Et ne nos inducas in temptationem. "],["R"],["t"," Sed libera nos a malo. "]);
   out.push(["n"],["t"," Iube domne benedicere. "],["r"," Benedictio. "],["t"," "+b+" "],["R"],["t"," Amen. "],["n"]);
   for(let k=i;k<j;k++) out.push(T[k]);
   const body = T.slice(i,j).map(z=>z[1]||"").join(" ");
   if(!/Tu autem/.test(body)) out.push(["n"],["t"," Tu autem domine miserere nostri. "],["R"],["t"," Deo gratias. "],["n"]);
   i = j-1;
  }
  x.toks = out;
 });
}

// Fill a proper Matins that lacks the first nocturn and/or lessons I–VI (Humbert leaves these to the Common / the legendary)
const NOCT_RX = /In (Primo|Secundo|Tertio|Tercio) Noct/i;
function lessonsSplit(si){ const T=SECS[si].toks, L={}; let cur=null;
 T.forEach(t=>{ const m = t[0]==="r" && /\bLectio\s+([A-Za-z]+)\b/i.exec(t[1]); const n = m && ROMN[m[1].toLowerCase()]; if(n){ cur=n; L[n]=[["n"],t]; return; } if(cur && (t[0]==="t"||t[0]==="u"||(t[0]==="r" && /Omelia|Secundum/i.test(t[1])))) L[cur].push(t); else if(cur && t[0]==="n") L[cur].push(t); });
 return L; }
function afterVersicle(T, from){ // index just after the nocturn versicle that follows the last psalm in T[from..]
 let lastP=-1; for(let i=from;i<T.length;i++){ if(T[i][0]==="p") lastP=i; if(i>from && T[i][0]==="r" && NOCT_RX.test(T[i][1])) break; }
 if(lastP<0) return -1;
 for(let i=lastP;i<T.length;i++){ if(T[i][0]==="V"){ let j=i+1; while(j<T.length && T[j][0]==="t") j++; if(T[j] && T[j][0]==="R"){ j++; while(j<T.length && T[j][0]==="t" && !(T[j+1] && T[j+1][0]==="x")) j++; } return j; } if(T[i][0]==="x"||T[i][0]==="rs"){ let k=i; if(k>lastP+1 && T[k-1][0]==="t" && T[k-1][1].trim().length<12) k--; if(k>lastP+1 && T[k-1][0]==="R") k--; return k; } }
 return -1; }
function completeMatins(own, com, lessSi){
 const hasL = n => own.some(t=>t[0]==="r" && new RegExp("\\bLectio\\s+"+({1:"(Prima|I)",4:"(Quarta|IV)"})[n]+"\\b","i").test(t[1]));
 const n2 = own.findIndex(t=>t[0]==="r" && /In Secundo Noct/i.test(t[1]));
 const hasN1 = own.slice(0, n2<0?own.length:n2).some(t=>t[0]==="p");
 if(n2<0 || (hasN1 && hasL(1) && hasL(4))) return own;
 const L = lessSi>=0 ? lessonsSplit(lessSi) : {};
 const out = own.slice();
 // nocturn II lessons
 const interleave = (at, ls) => { // put each lesson before the next responsory anchor
  let pos = at;
  ls.forEach((les, idx)=>{ if(!les) return;
   let a = -1; for(let i=pos;i<out.length;i++){ if(out[i][0]==="r" && NOCT_RX.test(out[i][1])) break; if(out[i][0]==="x"){ a=i; break; } }
   if(a<0){ out.splice(pos,0,...les); pos += les.length; return; }
   if(a>0 && out[a-1][0]==="t" && out[a-1][1].trim().length<12) a--; if(a>0 && out[a-1][0]==="R") a--;
   out.splice(a,0,...les); pos = a+les.length+2;
  }); };
 if(!hasL(4) && L[4]){ const k = afterVersicle(out, n2); if(k>0) interleave(k, [L[4],L[5],L[6]]); }
 // nocturn I psalms (from the Common) and lessons
 let ins = [];
 if(!hasN1 && com.length){
  const c1 = com.findIndex(t=>t[0]==="r" && /In Primo Noct/i.test(t[1])), c2 = com.findIndex(t=>t[0]==="r" && /In Secundo Noct/i.test(t[1]));
  const hy = com.findIndex(t=>t[0]==="r" && /Ymnus/i.test(t[1]));
  if(c1>=0){ const kv = afterVersicle(com, c1); ins = com.slice(hy>=0 && hy<c1 && !own.some(t=>t[0]==="h"||(t[0]==="r"&&/Ymnus/i.test(t[1]))) ? hy : c1, kv>0?kv:(c2>0?c2:com.length)); }
 }
 if(!hasL(1) && L[1]) ins = ins.concat(L[1], L[2]||[], L[3]||[], [["n"]]);
 if(ins.length){
  const p1 = out.findIndex(t=>t[0]==="r" && /In Primo Noct/i.test(t[1]));
  let at = hasN1 ? afterVersicle(out, p1>=0?p1:0) : out.findIndex(t=>t[0]==="i");
  at = hasN1 ? at : (at>=0 ? at+1 : 0);
  if(at<0) at = n2;
  const lessN1 = (!hasL(1) && L[1]) ? [L[1],L[2],L[3]] : null;
  if(lessN1) ins = ins.slice(0, ins.length - (L[1].length+(L[2]||[]).length+(L[3]||[]).length+1));
  out.splice(at, 0, ["n"], ...ins);
  if(lessN1) interleave(at+1+ins.length, lessN1);
 }
 return out;
}


// ---------- ferial Matins lessons (Humbert, Advent rubric: "illi qui non habent Biblias possunt repetere per ferias lectiones dominicales"; sec. "De Omelia Dominicali": an impeded Sunday homily is read on a vacant feria of its week) ----------
const ROMW = ["","Prima","Secunda","Tertia"];
function lessonToks(T, nums){ const out=[]; let on=0, idx=0;
 for(const t of T){
  const m = t[0]==="r" && /\bLectio\s+([A-Za-z]+)\b/i.exec(t[1]); const n = m && ROMN[m[1].toLowerCase()];
  if(n){ if(nums.includes(n)){ on=n; idx++; out.push(["n"], ["r", t[1].replace(/\bLectio\s+[A-Za-z]+\.?/i, "Lectio "+ROMW[idx]+".")]); } else on=0; continue; }
  if(!on) continue;
  if(t[0]==="x"||t[0]==="rs"||t[0]==="V"||t[0]==="R"||t[0]==="p"||(t[0]==="r" && !/Omelia|Secundum|Evangel/i.test(t[1]))){ on=0; continue; }
  if(t[0]==="t"||t[0]==="r"||t[0]==="n") out.push(t);
 }
 return idx ? out : null; }
function sundayMatinsToks(sunDD){ for(const x of temporal(sunDD)){ const t=segTok(x.si,x.blk,"M"); if(t && t.some(k=>k[0]==="r" && /\bLectio\s+(Prima|I)\b/i.test(k[1]))) return {si:x.si, toks:t}; } return null; }
function lentFer(list){ // seasonal frame (chapter, hymn, versicle) for ferias whose own week supplies none
 const L=list||[], has=(a,b)=>{ const x=I(a), y=I(b); return x>=0 && y>=0 && L.some(s=>s.si>=x && s.si<=y); }, one=id=>{ const x=I(id); return x>=0 ? [{si:x, blk:"main"}] : []; };
 if(has("breviarium-dominica-secunda-sabbato-precedenti","breviarium-dominica-quarta-sabbato-precedenti")) return one("breviarium-dominica-prima-in-adventu-domini-sabbato-precedenti");
 if(has("breviarium-dominica-prima-in-quadragesima-sabbato-precedenti","breviarium-dominica-quarta-in-quadragesima-sabbato-precedenti")) return one("breviarium-dominica-prima-in-quadragesima-sabbato-precedenti");
 if(has("breviarium-dominica-in-ramis-palmarum-sabbato-precedenti","breviarium-dominica-in-ramis-palmarum-sabbato-precedenti")) return one("breviarium-dominica-in-passione-sabbato-precedenti");
 if(has("dominica-prima-post-octavas-pasche-sabbato-precedenti-breviarium","dominica-quarta-post-octavas-pasche-sabbato-precedenti-breviarium")) return one("dominica-in-octavis-pasche-sabbato-precedenti-breviarium");
 if(has("dominica-infra-octavas-breviarium","in-octava-ascensionis-breviarium")) return one("in-die-ascensionis-domini-breviarium");
 if(has("in-die-pentecostes-breviarium","in-die-pentecostes-breviarium")) return one("in-vigilia-pentecostes-breviarium");
 if(has("breviarium-feria-quarta-in-capite-ieiunii","breviarium-feria-quarta-in-capite-ieiunii")) return one("breviarium-ad-completorium");
 return []; }
function sundayHomily(sunDD){ const tp = temporal(sunDD); if(tp.serie){ const sr=serie(tp.serie); if(sr) return {si:sr.si, toks:lessonToks(sr.toks,[7,8,9])}; }
 const sm = sundayMatinsToks(sunDD); return sm ? {si:sm.si, toks:lessonToks(sm.toks,[7,8,9])} : null; }
function homilyTransferDay(sunday){ // the vacant feria that takes the Sunday homily, or null
 const oS = dayOffice(sunday); if(oS.type==="temp") return null;
 const nm = (oS.f && oS.f.name) || oS.name || "", kS = oS.dd.k;
 if(/Silvestri/i.test(nm) || (sunday.getMonth()===11 && sunday.getDate()===24)) return null;
 if(kS===35 && /Petri Mart|Philippi|Crucis|Corone/i.test(nm)) return null;
 for(let t=1;t<=6;t++){ const d=addD(sunday,t); const ot=dayOffice(d); if(ot.type==="temp") return d; }
 return null; }
function sundayHomilyTransfer(items, dd, o, used){
 if(o.type!=="temp" || dd.dow===0 || dd.paschal || (dd.k>=-3 && dd.k<=7) || (dd.k>=49 && dd.k<=56)) return;
 if(items.some(x=>x.k==="raw" && x.toks && x.toks.some(t=>t[0]==="r" && /\bLectio\b/i.test(t[1])))) return;
 const sunday = addD(dd.d, -dd.dow), sunDD = window.ORDO.day(sunday);
 const at = items.findIndex(x=>x.k==="r" && /Te Deum/i.test(x.la||"")); const put = add => { if(at>=0) items.splice(at,0,...add); else items.push(...add); };
 const td = homilyTransferDay(sunday);
 if(td && td.getTime()===dd.d.getTime()){ const h = sundayHomily(sunDD); if(h && h.toks){ used.add(h.si); put([{k:"h",la:"Lectiones",en:"Lessons"},{k:"r", la:"Omelia dominicalis, que propter impedimentum in Dominica non legebatur, infra ebdomadam suam in feria legenda est."},{k:"raw", si:-1, toks:h.toks}]); return; } }
 const sm = sundayMatinsToks(sunDD); const L = sm && lessonToks(sm.toks,[1,2,3]);
 if(L){ used.add(sm.si); put([{k:"h",la:"Lectiones",en:"Lessons"},{k:"r", la:"Lectiones feriales ad libitum; qui non habent Biblias possunt repetere per ferias lectiones dominicales."},{k:"raw", si:-1, toks:L}]); }
}

function ferialResps(items, dd, o){
 if(o.type!=="temp" || dd.dow===0 || dd.paschal || (dd.k>=-3 && dd.k<=56) || items.some(x=>x.k==="rs") || !items.some(x=>x.k==="h" && x.la==="Lectiones")) return;
 const sunDD = window.ORDO.day(addD(dd.d,-dd.dow));
 for(const x of temporal(sunDD)){ const sl = S(x.si,x.blk,"M"); if(sl.resps && sl.resps.length>=3){
  const noct = (dd.dow-1)%3, rr = [0,1,2].map(j=>sl.resps[(noct*3+j) % sl.resps.length]).filter(Boolean);
  const li = items.findIndex(x=>x.k==="h" && x.la==="Lectiones");
  const vv = Array.isArray(sl.vr) ? sl.vr[noct] : sl.vr; const pre = [{k:"r", la:"Versiculus et responsoria de hystoria Dominice, secundum ordinem nocturnorum."}]; if(vv) pre.push({k:"vr", v:vv.v||vv[0], r:vv.r||vv[1]});
  if(li>=0) items.splice(li-1>=0 && items[li-1].k==="r" ? li-1 : li, 0, ...pre);
  const at = items.findIndex(x=>x.k==="r" && /Te Deum/i.test(x.la||""));
  const rs = [{k:"h",la:"Responsoria",en:"Responsories"}].concat(rr.map(r=>({k:"rs",...r})));
  if(at>=0) items.splice(at,0,...rs); else items.push(...rs);
  return; } }
}

// ---------- Te Deum: full text wherever the rubric calls for it, and on Sundays (Humbert, "De Omelia Dominicali": omnibus Dominicis preterquam in Adventu et a Septuagesima usque ad Pascha, nisi Purificatio) and through the Easter octave ----------
function teDeum(items, dd, o){
 const has = items.some(x=>(x.k==="p" && x.ids && x.ids.includes("tedeum")) || (x.k==="raw" && x.toks && x.toks.some(t=>t[0]==="p" && t[1]==="tedeum")));
 if(has) return;
 let at = -1; items.forEach((x,i)=>{ if(x.k==="r" && /Te Deum/i.test(x.la||"")) at=i; });
 const lent = dd.k>=-63 && dd.k<0, purif = /Purificatio/i.test((o.f && o.f.name)||"");
 const sunday = dd.dow===0 && dd.s!=="adv" && (!lent || purif), easter = dd.k>=0 && dd.k<=7;
 if(at>=0){ items.splice(at+1,0,{k:"p",ids:["tedeum"]}); return; }
 if(sunday || easter){ items.push({k:"r",la:"Post ultimum responsorium dicitur Te Deum laudamus."},{k:"p",ids:["tedeum"]}); }
}

// ---------- Preciosa (after Prime), with the gospel or the constitutions and the necrology of the morrow ----------
const NECRO = {"1-6":"Obiit Frater Raymundus, Ordinis nostri Magister tercius.","1-10":"Obiit Frater Barnabas, Ordinis nostri Magister quintus decimus.","2-4":"Anniversarium Patrum et Matrum.","2-12":"Obiit Frater Iordanis, Ordinis nostri Magister secundus.","3-1":"Obiit Frater Petrus, Ordinis nostri Magister octavus decimus.","3-26":"Obiit Frater Munio, Ordinis nostri Magister septimus.","5-27":"Obiit Frater Bernardus, Ordinis nostri Magister undecimus.","7-5":"Obiit Benedictus Papa, prius Frater Nycholaus, Ordinis nostri Magister nonus.","7-7":"Anniversarium universorum sepultorum in cimiteriis nostris.","7-14":"Obiit Frater Humbertus, Ordinis nostri Magister quintus.","8-5":"Transiit Beatus Dominicus, Ordinis nostri Magister primus.","8-6":"Obiit Frater Hugo, Doctor in Theologia, Ordinis nostri Magister sextus decimus.","8-8":"Obiit Frater Herveus, Doctor in Theologia, Ordinis nostri Magister quartus decimus.","8-12":"Obiit Frater Hemericus, Ordinis nostri Magister duodecimus.","8-27":"Obiit Frater Albertus, Ordinis nostri Magister decimus.","9-5":"Anniversarium Familiarium et Benefactorum.","9-18":"Obiit Dominus Berangarius, Ordinis nostri Magister tercius decimus.","9-28":"Obiit Dominus Geraldus, Ordinis nostri Magister septimus decimus.","10-10":"Anniversarium omnium Fratrum.","11-4":"Obiit Frater Iohannes, Ordinis nostri Magister quartus.","11-22":"Obiit Frater Stephanus, Ordinis nostri Magister octavus.","11-29":"Obiit Frater Iohannes, Ordinis nostri Magister sextus."};
function preciosaToks(dd, o){
 const pre = I("ad-preciosa-breviarium"); if(pre<0) return null; const P = SECS[pre].toks;
 const k = dd.k, m = dd.d.getMonth(), day = dd.d.getDate();
 const gospelDay = dd.dow===0 || (["feast","octday","octave"].includes(o.type) && (o.rank||0)>=2) || o.type==="defunct" || (m===11 && (day===24 || day===30)) || k===-46 || k===-3 || k===-1 || (k>=0 && k<=7) || (k>=49 && k<=56);
 const out = P.slice(0,24);
 out.push(["u","Postea dicto,"],["t"," Iube domne benedicere. "],["r"," Benedictio. "]);
 if(gospelDay){
  out.push(["t"," Divinum auxilium maneat semper nobiscum. "],["R"],["t"," Amen. "],["n"]);
  let g = null;
  try{ const mt = office(dd, "matutinum"); for(const it of mt.items){ if(g || it.k!=="raw" || !it.toks) continue; const T=it.toks; for(let i=0;i<T.length-1 && !g;i++){ const mm = T[i][0]==="r" && /Secundum\s+[A-Z][a-z]+/.exec(T[i][1]); if(mm && T[i+1][0]==="t" && /^\s*In illo tempore/.test(T[i+1][1]) && /Et reliqua/.test(T[i+1][1])) g=[["r"," "+mm[0]+". "],["t",T[i+1][1].replace(/\s*$/," ")]]; } } }catch(e){}
  if(g){ out.push(["u","Lectio de evangelio diei."],...g,["t"," Tu autem. "],["n"]); }
  else out.push(["u","Si evangelium proprium in promptu non habetur, dicatur:"],P[32],P[33],["n"]);
 } else {
  out.push(["t"," Regularibus disciplinis instruat nos magister celestis. "],["R"],["t"," Amen. "],["n"],["u","De constitutionibus."],P[36],P[37],["n"]);
 }
 const tm = addD(dd.d,1), nec = NECRO[(tm.getMonth()+1)+"-"+tm.getDate()];
 if(nec) out.push(["u","Obitus vel anniversarium diei crastine:"],["t"," "+nec+" "],["n"]);
 return out.concat(P.slice(38));
}

// ---------- private recitation: antiphons not intoned; short conclusions in commemorations ----------
function shortEnd(la){
 const rules = [
  [/\s*Per eu?mdem dominum nostrum Ihesum Christum[\s\S]*$/i, " Per eumdem Christum dominum nostrum. Amen."],
  [/\s*Per Dominum nostrum Ihesum Christum[\s\S]*$/i, " Per Christum dominum nostrum. Amen."],
  [/,\s*Dominum nostrum Ihesum Christum filium tuum,?\s*qui tecum[\s\S]*$/i, ", Christum dominum nostrum. Amen."],
  [/\s*Qui vivis et regnas cum Deo Patre[\s\S]*$/i, " Qui vivis et regnas per omnia secula seculorum. Amen."],
  [/\s*Qui tecum vivit et regnat[\s\S]*$/i, " Per eumdem Christum dominum nostrum. Amen."]
 ];
 for(const [re,rep] of rules){ if(re.test(la)) return la.replace(re, rep); }
 return la; }
function privatize(res, opt){
 if(!res || !res.items) return res; const it = res.items; opt = opt||{};
 const own = (res.info && (res.info.owner || res.info.o)) || null;
 const td = !!own && ((own.rank||0)>=5 || (own.type==="temp" && own.dd && [0,39,49,56].includes(own.dd.k)));
 const keep = new Set();
 for(let i=0;i<it.length-1;i++){
  const a=it[i], p=it[i+1];
  if(a.k!=="a" || p.k!=="p" || !p.ids) continue;
  if(p.ids[0]==="94" && i>0 && it[i-1].k==="h" && /Invitator/i.test(it[i-1].la||"")) continue; // invitatory
  const gc = p.ids.includes("benedictus") || p.ids.includes("magnificat");
  if(gc && (td || /^\s*O /.test(a.la||""))) continue;
  keep.add(i);
 }
 res.items = it.filter((x,i)=>!keep.has(i));
 // commemorations: only the first and the last prayer have the full conclusion (Little Office: only the last)
 const its = res.items; its.forEach((x,i)=>{ if(x.k==="tx" && x.lab==="Oratio" && !/(seculorum|nostrum)\.?\s*(Amen\.)?\s*$/i.test(x.la||"")) its[i]=Object.assign({},x,{la:endPer(x.la)}); }); let run=[];
 const flush = () => { if(run.length>=2){ run.forEach((ix,j)=>{ const last = j===run.length-1, firstLong = j===0 && !opt.parvum; if(!last && !firstLong) its[ix] = Object.assign({}, its[ix], {la: shortEnd(its[ix].la)}); }); } run=[]; };
 its.forEach((x,i)=>{ if(x.k==="tx" && x.lab==="Oratio") run.push(i); else if(x.k==="p"||x.k==="hy"||x.k==="raw"||(x.k==="vr" && /Benedicamus/.test(x.v||""))) flush(); });
 flush();
 return res; }
function office(dd0, hour){
 const O = window.ORDO, items=[], used=new Set();
 const o = dayOffice(dd0.d), dd = o.dd;
 let CUR=null; const tag = (x,h,key,list) => { const pos=list.indexOf(x); CUR={si:x.si, t:(SECS[x.si]||{}).title||"", kind: x.common?"common":x.vigil?"vigil":x.week?"week":(o.f && x.si===o.f.si)?"proper":"temporal", key, h, fallback: pos>0, first:(list[0] && SECS[list[0].si] ? SECS[list[0].si].title : "")}; };
 const KEYK = {hymn:["hy"], cap:["tx"], capR:["rs"], vr:["vr"], ants:["a","p"], cant:["a","p"], or:["tx"], resps:["rs"], inv:["a","p"], ps:["a","p"]};
 const CSTART = SECS.findIndex(x=>/^In Communi/i.test(x.title||""));
 const rawSrc = si => { const tt=(SECS[si]||{}).title||""; return {si, t:tt, kind: (si<30 || /^(Ante Completorium|Ad Confiteor|Ad Completorium|Ad Preciosa|Antiphone De Beata)/i.test(tt)) ? "ordinary" : (o.f && si===o.f.si) ? "proper" : (/Communi/i.test(tt) || (CSTART>=0 && si>=CSTART && si<=CSTART+40 && /Lectionum|Communi|Unius|Plurimorum/i.test(tt))) ? "common" : (/ad (Matutinas|Laudes|Vesperas)$|^Ad (Primam|Tertiam|Sextam|Nonam|Completorium)$/i.test(tt) && si<20) ? "psalter" : "temporal", key:"office", fallback:false, first:""}; };
 items.push = function(...a){ a.forEach(x=>{ if(!x || typeof x!=="object" || x.src || x.k==="h") return; if(x.k==="raw" && x.si>=0){ x.src=rawSrc(x.si); return; } if(CUR && (KEYK[CUR.key]||[]).includes(x.k)) x.src=CUR; }); return Array.prototype.push.apply(this,a); };
 EVE = hour==="vesperae" ? dd.d : null;
 const H = (la,en)=>items.push({k:"h",la,en}), R=(la)=>items.push({k:"r",la}), A=(la)=>items.push({k:"a",la}), TX=(la,lab,ini)=>items.push({k:"tx",la,lab,ini}), VR=(v,r)=>items.push({k:"vr",v,r}), HOLE=la=>items.push({k:"hole",la});
 const first = (h, key, list) => { for(const x of list){ const sl=S(x.si,x.blk,h); const v=sl[key]; if(v && (!Array.isArray(v)||v.length)){ used.add(x.si); tag(x,h,key,list); return v; } } return null; };
 const anyOr = list => { for(const x of list){ for(const h of ["V1","L","M","V2","T","P"]){ const v=S(x.si,x.blk,h).or; if(v){ used.add(x.si); tag(x,h,"or",list); return v; } } for(const h of ["V1","L","M","V2"]){ const v=S(x.si,"main",h).or; if(v){used.add(x.si); return v;} } } return null; };
 const psalmody = groups => groups.forEach(g=>{ const ant=g.ant||null; if(ant) A(ant); items.push({k:"p", ids:expandGroup(g.ps)}); if(ant) A(ant); });
 const single = (ant, ps) => { if(ant) A(ant); items.push({k:"p", ids:expandGroup([].concat(...ps.map(p=>[].concat(p))))}); if(ant) A(ant); };
 const opening = (laus) => { VR("Deus in adiutorium meum intende.","Domine ad adiuvandum me festina."); TX("Gloria Patri, et Filio, et Spiritui Sancto. Sicut erat in principio, et nunc, et semper, et in secula seculorum. Amen. "+(laus?"Laus tibi domine rex eterne glorie.":"Alleluya.")); };
 const capBlock = (h, list, resp) => { let cap=first(h,"cap",list); if(cap && isInc(cap)) cap = fullText(cap.replace(/\.$/,"")); if(cap){ H("Capitulum","Chapter"); TX(cap+" ℟. Deo gratias.",null,true); } const cr=resp? first(h,"capR",list) : null; if(cr) items.push({k:"rs", ...cr}); return !!cap; };
 const hymnBlock = (h, list) => { const hy=first(h,"hymn",list); if(hy){ H("Ymnus","Hymn"); items.push({k:"hy", title:hy.title, st:hy.st}); } return !!hy; };
 const vrBlock = (h, list) => { const v=first(h,"vr",list); if(v){ const alt = dd.paschal && (list||[]).some(x=>x.alt && CUR && x.si===CUR.si); const al = s => /allelu/i.test(s) ? s : String(s).replace(/[.,;:]?\s*$/," alleluya."); VR(alt? al(v.v) : v.v, alt && v.r ? al(v.r) : (v.r||"")); } return !!v; };
 const fixPer = s => endPer(isInc(s)? (fullOf(s,"or")||s) : s);
 const renderMem = ms => { if(!ms.length) return; H("Memorie","Commemorations"); ms.forEach(m=>{ R(m.title+"."); if(m.ant) A(fullAnt(m.ant)); const v = m.vr || (m.v? {v:m.v, r:m.r} : null) || (m.title==="De Beata Virgine" ? (()=>{ const b=memoria({kind:"bvm"}, "L", {dd}); return b && b.v ? {v:b.v, r:b.r} : null; })() : null); if(v && v.v) VR(v.v, v.r||""); if(m.or){ R("Oremus."); TX(fixPer(m.or),"Oratio"); } }); };
 const mems = (list, hour, ctx) => { if(hour==="L" && xmasWin(dd.d)) { renderMem(xmasMemList("L", dd.d, o, null, false)); return; } const own = o.f && o.type!=="temp" ? o.f.name : null; list = list.filter(m=>m.yields || !(m.kind==="octave" && m.f && (m.f.name===own || (m.ownerName && m.f.name===m.ownerName)))); const assum = n => /Assumptio/i.test(n||""); if((o.f && assum(o.f.name) && o.type==="feast") || (hour==="V1" && ctx && ctx.assumEve)) list = list.filter(m=>m.kind!=="octave"); const sk = new Set(); list = list.filter(m=>{ if(!["bvm","cross","dominic","tempore"].includes(m.kind)) return true; if(sk.has(m.kind)) return false; sk.add(m.kind); return true; }); const ms = orderMems(list, ctx && ctx.dd).map(m=>memoria(m, m.hour||hour, m.ctx||ctx)).filter(Boolean); if(!ms.length) return; H("Memorie","Commemorations"); ms.forEach(m=>{ R(m.title+"."); if(m.ant) A(fullAnt(m.ant)); if(m.v) VR(m.v, m.r||""); if(m.or){ R("Oremus."); TX(fixPer(m.or),"Oratio"); } }); };
 const conclude = () => { VR("Dominus vobiscum.","Et cum spiritu tuo."); VR("Benedicamus domino."+(dd.paschal?" Alleluya, alleluya.":""),"Deo gratias."+(dd.paschal?" Alleluya, alleluya.":"")); };
 const sunTmp = temporal(dd); const sr = sunTmp.serie? serie(sunTmp.serie) : null;
 const collectOf = (oo, srcs) => { const c0 = collectOf0(oo, srcs); if(c0) return c0;
  if(oo.type==="octday"){ for(let n=7;n>=1;n--){ const fd=addD(oo.dd.d,-n); const f=kalItems(fd).find(x=>x.si!=null && sameFeast(x, oo.f)); if(f){ const v=sectOr(f.si); if(v){ used.add(f.si); return v; } } } }
  if(oo.type==="temp" && oo.dd.k===46){ const v=sectOr(I("in-octava-ascensionis-breviarium")) || sectOr(I("in-die-ascensionis-domini-breviarium")); if(v) return v; }
  if(oo.type==="temp" && oo.dd.k>=-3 && oo.dd.k<=-1){ return fullOf("Respice quesumus","or"); }
  return null; };
 const collectOf0 = (oo, srcs) => { if(oo.type==="bvm"){ const c = oo.alt ? bvmAlt(oo.f.si,"Concede nos famulos") : null; if(c) return c; const t=TGT["deus-qui-salutis"]; const v = anyOr(srcs); return v || (t&&t.s); } if(oo.f && oo.type!=="temp"){ const L = (oo.f.translated && srcs[0] && srcs[0].vigil) ? srcs.slice(1) : srcs; const v = anyOr(L); if(v) return v; } if(oo.type==="temp"){ const t2=temporal(oo.dd); if(t2.serie){ const s2=serie(t2.serie); if(s2&&s2.or){ used.add(s2.si); return s2.or; } } return anyOr(t2); } return anyOr(srcs); };
 const isFeast = oo => ["feast","octday","octave"].includes(oo.type);
 const srcs = sourcesOf(o);
 const info = {o};

 if((hour==="matutinum"||hour==="laudes") && o.type==="defunct"){
  const si=o.f.si; used.add(si); const t = segTok(si,"main", hour==="laudes"?"L":"M")||[];
  R("In Commemoratione Omnium Fidelium Defunctorum: omnia ut suo loco notantur; officium terminatur post Nonam.");
  items.push({k:"raw", si, toks:t});
 }
 else if(hour==="laudes" && o.type==="bvm"){
  opening(dd.laus); const si=o.f.si; used.add(si); const L = S(si,"main","L");
  R("De Beata Virgine in Sabbato: officium in conventu, a Matutinis usque ad Nonam.");
  H("Psalmi","Psalms"); single(L.ants[0], SUN);
  capBlock("L",[{si,blk:"main"}]) || capBlock("V1",[{si,blk:"main"}]);
  const hy = L.hymn || ((TGT["o-gloriosa"]||{}).k==="h" ? {title:TGT["o-gloriosa"].title, st:TGT["o-gloriosa"].st} : null); if(hy){ H("Ymnus","Hymn"); items.push({k:"hy",title:hy.title,st:hy.st}); }
  if(L.vr) VR(L.vr.v, L.vr.r||""); else { const v=fullVR("Elegit eam deus"); VR(v.v, v.r); }
  H("Ad Benedictus","Benedictus"); const ben = (o.alt && bvmAlt(si,"Ave stella matutina")) || L.cant;
  if(ben){ A(ben); items.push({k:"p",ids:["benedictus"]}); A(ben); } else items.push({k:"p",ids:["benedictus"]});
  VR("Dominus vobiscum.","Et cum spiritu tuo."); R("Oremus."); const or=collectOf(o, srcs); if(or && srcs[0]) CUR=Object.assign(rawSrc(srcs[0].si),{key:"or"}); if(or) TX(fixPer(or),"Oratio",true);
  mems(o.mems.concat(standing(o,"L")), "L", {dd, paschal:dd.paschal, thomasDay: (o.f && /Thome Apostoli/.test(o.f.name||"") && dd.d.getMonth()===11) ? (o.f.translated ? "trans" : "own") : null}); conclude();
 }
 else if(hour==="laudes"){
  opening(dd.laus);
  let groups=null;
  if(isFeast(o) || o.type==="iii"){
   const L = first("L","ants",srcs) || [];
   if(o.type==="iii" || o.type==="octave"){ H("Psalmi","Psalms"); single(L[0], SUN); }
   else { const own = S(srcs[0].si,"main","L").groups.filter(g=>g.ps.length && !g.ps.includes("benedictus")); groups = own.length>=4 ? own : SUN.map((ps,i)=>({ant:L[i]||L[0], ps})); H("Psalmi","Psalms"); psalmody(groups); }
   capBlock("L", srcs) || capBlock("V1", srcs);
   hymnBlock("L", srcs); vrBlock("L", srcs);
   H("Ad Benedictus","Benedictus"); const ben = first("L","cant",srcs);
   if(ben){ A(ben); items.push({k:"p",ids:["benedictus"]}); A(ben); } else items.push({k:"p",ids:["benedictus"]});
   VR("Dominus vobiscum.","Et cum spiritu tuo."); R("Oremus."); const or=collectOf(o, srcs); if(or && srcs[0]) CUR=Object.assign(rawSrc(srcs[0].si),{key:"or"}); if(or) TX(fixPer(or),"Oratio",true);
  } else {
   const festal = dd.dow===0;
   const pL = festal ? {groups: SUN.map(ps=>({ant:null, ps})), cant:null} : psalterLauds(dd.dow);
   for(const x of srcs){ if(!festal && x.week) continue; const sl=S(x.si,x.blk,"L"); const real=sl.groups.filter(g=>g.ps.length && !g.ps.includes("benedictus"));
    if(real.length>=4){ groups=real; used.add(x.si); break; }
    if(sl.ants.length>=4){ groups = pL.groups.map((g,i)=>({ant: sl.ants[i]||g.ant, ps:g.ps})); used.add(x.si); break; }
    if(festal && sl.ants.length>=1 && real.length<=1){ groups = [{ant:sl.ants[0], ps:[].concat(...SUN)}]; used.add(x.si); break; } }
   if(!groups) groups = pL.groups.filter(g=>g.ps.length && !g.ps.includes("benedictus"));
   H("Psalmi","Psalms"); psalmody(groups.filter(g=>!g.ps.includes("benedictus")));
   const lentX = lentFer(srcs);
   capBlock("L", srcs.concat(lentX, [{si:psalterSec(dd.dow,"M"),blk:"main"}])) || capBlock("V1", srcs);
   hymnBlock("L", srcs.concat(lentX)); vrBlock("L", srcs.concat(lentX));
   H("Ad Benedictus","Benedictus");
   const ben = (dd.dow===0 && sr && sr.ben) || first("L","cant",srcs) || pL.cant;
   if(ben){ A(ben); items.push({k:"p",ids:["benedictus"]}); A(ben); } else items.push({k:"p",ids:["benedictus"]});
   VR("Dominus vobiscum.","Et cum spiritu tuo."); R("Oremus."); const or=collectOf(o, srcs); if(or && srcs[0]) CUR=Object.assign(rawSrc(srcs[0].si),{key:"or"}); if(or) TX(fixPer(or),"Oratio",true); else HOLE("Oratio non inventa.");
  }
  mems(o.mems.concat(standing(o,"L")), "L", {dd, paschal:dd.paschal, thomasDay: (o.f && /Thome Apostoli/.test(o.f.name||"") && dd.d.getMonth()===11) ? (o.f.translated ? "trans" : "own") : null});
  conclude();
 }
 else if(hour==="vesperae" && xmasWin(dd.d)){
  const B = dayOffice(addD(dd.d,1)), A0 = o, t = XORD(dd.d);
  const s45=I("breviarium-in-vigilia-natalis-domini"), s46=I("breviarium-in-natali-domini-ad-matutinas"), s47=I("breviarium-circumcisione-domini-vesperas"), s48=I("breviarium-in-epiphania-ad-matutinas"), s49=I("breviarium-per-octavas-epiphanie"), s50=I("breviarium-in-octava-epyphanie");
  const restB = [24,30,31,105].includes(t);
  const X = restB ? B : A0; info.owner = X;
  const nmX = X.type==="temp" ? (X.name||X.dd.name) : (X.f? X.f.name : X.name);
  R(t===24 ? "Ad Vesperas de "+nmX+"." : t===25 ? "Ad Vesperas de "+nmX+"; memoria de Sancto Stephano." : "Ad Vesperas psalmi et antiphone de Nativitate Domini (cotidie usque ad Octavas Epyphanie, et in ipsis Octavis); a capitulo de "+nmX+".");
  TX(PATER_F, "Pater noster, secreto");
  opening(false);
  const natG = S(s46,"main","V2").groups.filter(g=>g.ant && g.ps.length && /^\d/.test(g.ps[0])).slice(0,5);
  const groups = t===24 ? S(s45,"main","V1").groups.filter(g=>g.ps.length).slice(0,5) : natG;
  [s45,s46].forEach(x=>used.add(x));
  H("Psalmi","Psalms"); psalmody(groups);
  let cap=null, capR=null, hy=null, vr=null, mag=null, or=null;
  const pick = (sl, sl2) => { cap = sl.cap || (sl2&&sl2.cap); capR = sl.capR || (sl2&&sl2.capR); hy = sl.hymn || (sl2&&sl2.hymn); vr = sl.vr || (sl2&&sl2.vr); mag = sl.cant || (sl2&&sl2.cant); or = sl.or || (sl2&&sl2.or); };
  if(t===24){ pick(S(s45,"main","V1")); }
  else if(t===25){ const v2=S(s46,"main","V2"), v1=S(s45,"main","V1"); pick(v2, v1); hy = v1.hymn || hy; vr = v1.vr || vr; capR = null; }
  else if(t===31 || t===101){ const v1=S(s47,"main","V1"); pick(v1); if(t===101){ mag = tokText(s47,/^\s*Magnum hereditatis/) || mag; } used.add(s47); }
  else if(t>=105 && t<=112){ const e1=S(s47,"main","V2"), eL=S(s48,"main","L"); pick(e1, eL); capR=null;
   mag = t===105 ? e1.cant : t===106 ? S(s48,"main","V2").cant : S(s49,"main","V2").cant;
   or = (TGT["deus-qui-hodierna-epiphanie"]||{}).s; [s47,s48,s49].forEach(x=>used.add(x)); }
  else if(t===113){ const v1=S(s50,"main","V1"), v2=S(s50,"main","V2"); pick(v2, v1); cap = v1.cap || cap; hy = v1.hymn || S(s47,"main","V2").hymn; vr = v1.vr || S(s47,"main","V2").vr; or = v2.or || v1.or; capR=null; used.add(s50); }
  else { const h = restB ? "V1" : "V2", h2 = restB ? "V2" : "V1", src = sourcesOf(X, restB);
   cap = first(h,"cap",src) || first(h2,"cap",src); hy = first(h,"hymn",src) || first(h2,"hymn",src); vr = first(h,"vr",src) || first(h2,"vr",src);
   mag = first(h,"cant",src) || first(h2,"cant",src); or = collectOf(X, src); }
  if(cap && isInc(cap)) cap = fullText(cap.replace(/\.$/,""));
  if(cap){ H("Capitulum","Chapter"); TX(cap+" ℟. Deo gratias.",null,true); }
  if(capR) items.push({k:"rs", ...capR});
  if(hy){ H("Ymnus","Hymn"); items.push({k:"hy", title:hy.title, st:hy.st}); }
  if(vr && vr.v){ const f = isInc(vr.v) && !vr.r ? fullVR(vr.v) : vr; VR(f.v, f.r||""); }
  H("Ad Magnificat","Magnificat");
  if(mag){ mag = fullAnt(mag); A(mag); items.push({k:"p",ids:["magnificat"]}); A(mag); } else items.push({k:"p",ids:["magnificat"]});
  VR("Dominus vobiscum.","Et cum spiritu tuo."); R("Oremus.");
  if(or) TX(fixPer(or),"Oratio",true); else HOLE("Oratio non inventa.");
  renderMem(xmasMemList("V", dd.d, A0, B, restB));
  conclude();
 }
 else if(hour==="vesperae"){
  const B = dayOffice(addD(dd.d,1)), A0 = o;
  const tdA = (A0.rank||0)>=5 || (A0.type==="temp" && [0,39,49,56].includes(A0.dd.k));
  const xmas = (d0 => { const md=d0.getMonth()*100+d0.getDate(); return md>=1124 || md<=5; })(dd.d);
  const kind = x => (x.type==="temp" && x.xt && (x.rank||0)>=4) ? "feast" : x.type==="temp"||x.type==="defunct" ? (x.dd.dow===0 ? "sun" : "fer") : (x.type==="iii" ? "iii" : x.type==="bvm" ? "bvm" : "feast");
  const a = (kind(A0)==="iii"||kind(A0)==="bvm") ? "fer" : kind(A0), b0 = kind(B), b = b0==="bvm" ? "iii" : b0;
  const ra = a==="feast"? A0.rank : a==="sun"? 2.5 : 0, rb = b==="feast"? B.rank : b==="sun"? 2.5 : (b==="iii"?1:0);
  let plan = {ps:"A", ant:"A", rest:"A", memA:false, memB:false};
  const satPenit = B.dd.dow===0 && (B.dd.s==="adv" || (B.dd.k>=-63 && B.dd.k<0));
  const sameOct = ["octave","octday","feast"].includes(A0.type) && ["octave","octday"].includes(B.type) && sameFeast(A0.f, B.f);
  if(sameOct){ plan = {ps:"A",ant:"A",rest:"A"}; }
  else if(b==="iii"){ plan = a==="fer" ? {ps:"A",ant:"A",rest:"B"} : {ps:"A",ant:"A",rest:"A",memB:true}; }
  else if(ra===5 && rb>=2){ plan.memB = true; }
  else if(rb===5){ plan = {ps:"B",ant:"B",rest:"B",memA: a!=="fer"}; }
  else if(b==="sun"){ if(a==="feast" && ra>=2){ if(satPenit && ra<=3) plan={ps:"A",ant:"A",rest:"B",memA:true}; else plan={ps:"A",ant:"A",rest:"A",memB:true}; } else plan={ps:"B",ant:"B",rest:"B"}; }
  else if(a==="sun" && b==="feast"){ plan = rb<=2 ? {ps:"A",ant:"A",rest:"B",memA:true} : {ps:"A",ant:"Bs",rest:"B",memA:true}; }
  else if(a==="fer" && b==="feast"){ plan = rb<=2 ? {ps:"A",ant:"A",rest:"B"} : {ps:"A",ant:"Bs",rest:"B"}; }
  else if(a==="feast" && b==="feast"){
   if(rb>ra) plan={ps:"A",ant:"Bs",rest:"B",memA:true};
   else if(rb===ra) plan = ra<=2 ? {ps:"A",ant:"A",rest:"B",memA:true} : {ps:"A",ant:"Bs",rest:"B",memA:true};
   else plan={ps:"A",ant:"A",rest:"A",memB:true};
  }
  info.plan = plan;
  const Asrc = srcs, Bsrc = sourcesOf(B, true);
  const owner = plan.rest==="B" ? B : A0;
  const nmA = A0.type==="temp"? A0.dd.name : A0.name, nmB = B.type==="temp"? B.dd.name : B.name;
  if(plan.rest==="B") R(plan.ps==="B" ? "Ad Vesperas de "+nmB+(plan.memA? "; memoria de "+nmA : "")+"."
    : plan.ant==="Bs" ? "Ad Vesperas psalmi de "+nmA+"; antiphona super psalmos, capitulum et que sequuntur de "+nmB+(plan.memA? "; memoria de "+nmA : "")+"."
    : "Ad Vesperas antiphone et psalmi de "+nmA+"; a capitulo de "+nmB+(plan.memA? "; memoria de "+nmA : "")+".");
  TX(PATER_F, "Pater noster, secreto");
  opening(dd.laus);
  // psalms + antiphons
  let groups = null;
  const feastV2 = (X, srcsX) => { // second Vespers of a feast
   const own = S(srcsX[0].si,"main","V2").groups.filter(g=>g.ps.length);
   const cm = srcsX.find(x=>x.common); const com = cm ? S(cm.si,"main","V2").ps : [];
   const ps = own.length? [].concat(...own.map(g=>g.ps)) : (com.length? com : ["109","110","111","112","113"]);
   const L = first("L","ants",srcsX)||[];
   if(X.rank===5 && own.filter(g=>g.ant).length>=4) return own;
   if(own.length && own.some(g=>g.ant)) return [{ant: own.find(g=>g.ant).ant, ps}];
   const vAnt = S(srcsX[0].si,"main","V2").ants[0];
   return [{ant: vAnt || L[0], ps}];
  };
  const feastV1ps = (X, srcsX) => { const own = S(srcsX[0].si,"main","V1"); const ps = own.ps.filter(p=>/^\d/.test(p)); if(X.rank===5) return ps.length>=4? ps : (ps[0]==="112"||!ps.length ? TOTDUP_V1 : ps); return ps.length>=4? ps : null; };
  const feriaGroups = () => { const pV = psalterVesp(dd.dow); return pV.groups.filter(g=>g.ps.length && !g.ps.includes("magnificat")).filter((g,i,arr)=> arr.filter(x=>x.ant).length>=5? g.ant : true).slice(0,5); };
  if(plan.ps==="B"){
   if(b==="sun"){ // Sunday first Vespers: Saturday psalms, proper antiphons if any
    const base = feriaGroups(); let gg=null; for(const x of Bsrc){ const sl=S(x.si,x.blk,"V1"); if(sl.ants.length>=4){ gg = base.map((g,i)=>({ant:sl.ants[i]||g.ant, ps:g.ps})); used.add(x.si); break; } } groups = gg || base;
   } else { // totum duplex first Vespers
    const own = S(Bsrc[0].si,"main","V1"); const ps = feastV1ps(B, Bsrc) || TOTDUP_V1;
    const ga = own.groups.filter(g=>g.ant && g.ps.length);
    groups = own.ants.length>=4 ? ps.map((p,i)=>({ant: own.ants[i]||own.ants[0], ps:[p]})) : [{ant: own.ants[0] || (first("L","ants",Bsrc)||[])[0], ps}];
   }
  } else {
   if(a==="feast") groups = feastV2(A0, Asrc);
   else if(a==="sun"){ groups=null; for(const x of Asrc){ const sl=S(x.si,x.blk,"V2"); const real=sl.groups.filter(g=>g.ps.length && !g.ps.includes("magnificat")); if(real.filter(g=>g.ant).length>=4){ groups=real; used.add(x.si); break; } } if(!groups){ const pV = psalterVesp(0); groups = pV.groups.filter(g=>g.ps.length && !g.ps.includes("magnificat")).slice(0,5); } }
   else groups = feriaGroups();
   if(plan.ant==="Bs"){ const ownB = S(Bsrc[0].si,"main","V1"); const ant = ownB.ants[0] || (first("L","ants",Bsrc)||[])[0]; groups = [{ant, ps:[].concat(...groups.map(g=>g.ps))}]; }
  }
  if(dd.paschal && a!=="feast" && plan.ps==="A" && plan.ant==="A"){ groups = [{ant:"Alleluya, alleluya, alleluya.", ps:[].concat(...groups.map(g=>g.ps))}]; }
  H("Psalmi","Psalms"); psalmody(groups);
  // chapter onwards
  const restSrc = plan.rest==="B" ? Bsrc : Asrc;
  const restIsFeast = plan.rest==="B" ? b==="feast"||b==="iii" : a==="feast";
  const h = plan.rest==="B" ? "V1" : "V2";
  const resp = restIsFeast && h==="V1" && (owner.rank||0)>=3;
  const extra = plan.rest==="B" ? [] : (a==="fer"||a==="sun" ? [{si:psalterSec(dd.dow,"V"),blk:"main"}] : []);
  const lentV = lentFer(restSrc.filter(x=>!x.common));
  capBlock(h, restSrc.concat(extra), resp) || capBlock(h==="V1"?"V2":"V1", restSrc.concat(extra), false) || (lentV.length && (capBlock("V1", lentV, false)||capBlock("V2", lentV, false)));
  hymnBlock(h, restSrc.concat(extra)) || hymnBlock(h==="V1"?"V2":"V1", restSrc) || (lentV.length && (hymnBlock("V1", lentV)||hymnBlock("V2", lentV)));
  vrBlock(h, restSrc.concat(extra)) || vrBlock(h==="V1"?"V2":"V1", restSrc) || (lentV.length && (vrBlock("V1", lentV)||vrBlock("V2", lentV)));
  H("Ad Magnificat","Magnificat");
  let mag = null;
  { const temporalOwner = plan.rest==="B" ? (b==="sun"||b==="fer") : (a==="sun"||a==="fer"); const oa = oAnt(dd.d); if(temporalOwner && oa) mag = oa; }
  if(plan.rest==="A" && a==="sun" && sr && sr.mag) mag = sr.mag;
  if(!mag && plan.rest==="B" && B.type==="bvm" && B.alt) mag = bvmAlt(B.f.si, "Alma redemptoris");
  if(!mag) mag = first(h,"cant",restSrc) || first(h==="V1"?"V2":"V1","cant",restSrc);
  if(!mag && plan.rest==="B" && B.dd.s==="ptri" && b==="sun"){ const s2=serie(Math.max(1,B.dd.wk)); if(s2) mag=s2.mag; }
  if(!mag && (a==="fer")) mag = psalterVesp(dd.dow).cant;
  if(mag){ A(mag); items.push({k:"p",ids:["magnificat"]}); A(mag); } else items.push({k:"p",ids:["magnificat"]});
  VR("Dominus vobiscum.","Et cum spiritu tuo."); R("Oremus.");
  const or = plan.rest==="B" ? collectOf(B, Bsrc) : collectOf(A0, Asrc); { const sl0 = plan.rest==="B" ? Bsrc : Asrc; if(or && sl0 && sl0[0]) CUR=Object.assign(rawSrc(sl0[0].si),{key:"or"}); }
  if(or) TX(fixPer(or),"Oratio",true); else HOLE("Oratio non inventa.");
  // memorials
  const ml = [];
  if(plan.memA){ if(a==="sun") ml.push({kind:"sunday", hour:"V2", yields:true, ctx:{dd, sundayDD:dd, paschal:dd.paschal}}); else if(A0.f) ml.push({kind: A0.type==="octave" ? "octave" : "feast", f:A0.f, hour:"V2", yields:true}); }
  if(plan.memB){ if(b==="sun") ml.push({kind:"sunday", hour:"V1", ctx:{dd:B.dd, sundayDD:B.dd, paschal:dd.paschal}}); else if(B.f && B.type!=="bvm" && !/Commemoratio Sancti Pauli/i.test(B.f.name)) ml.push({kind:"feast", f:B.f, hour:"V1"}); }
  if(!sameOct && !xmas && b!=="sun" && B.mems.some(m=>m.kind==="sunday")) ml.push({kind:"sunday", hour:"V1", ctx:{dd:B.dd, sundayDD:B.dd, paschal:dd.paschal}});
  // after a totum duplex feast only feasts of simplex rank and above are commemorated at its Vespers (as in the Ordo)
  const tomorrowMinor = B.mems.filter(m=>m.kind==="feast" && m.f.rank<=1 && !(tdA && m.f.rank<=0));
  const ctxOwner = plan.rest==="B" ? B : A0;
  ml.push(...tomorrowMinor);
  if(plan.rest==="A"){ A0.mems.filter(m=>m.kind==="tempore"||m.kind==="octave"||(m.kind==="feast"&&m.f.rank>=2)).forEach(m=>ml.push(m));
   if(!(A0.type==="temp" && tdA) && !xmas && A0.mems.some(m=>m.kind==="sunday")) ml.push({kind:"sunday", hour:"V2", ctx:{dd, sundayDD:dd, paschal:dd.paschal}});
   if(sameOct && B.mems.some(m=>m.kind==="sunday")) ml.push({kind:"sunday", hour:"V1", ctx:{dd:B.dd, sundayDD:B.dd, paschal:dd.paschal}}); }
  else { B.mems.filter(m=>m.kind==="octave").forEach(m=>ml.push(m)); if(a==="fer" && (A0.dd.s==="adv"||A0.dd.s==="quad"||A0.dd.s==="pass") && b==="feast") ml.push({kind:"tempore", hour:"V2", ctx:{dd, paschal:dd.paschal}}); }
  const memHour = plan.rest==="B" ? "V1" : "V2";
  const fNames = [A0.f && A0.type!=="temp" ? A0.f.name : null, B.f && B.type!=="temp" ? B.f.name : null].filter(Boolean);
  const featNames = ml.filter(m=>m.kind==="feast"&&m.f).map(m=>m.f);
  const seen = new Set(); const uniq = ml.filter(m=>m.yields || !(m.kind==="octave" && m.f && (fNames.includes(m.f.name) || [A0,B].some(x=>(x.type!=="temp" && x.f && ["octave","octday"].includes(x.type) && sameFeast(x.f, m.f)) || (x.type==="temp" && x.xt && sameFeast({name:x.name||x.dd.name}, m.f))) || featNames.some(f=>sameFeast(f, m.f))))).filter(m=>{ const k2 = m.kind+(m.f?m.f.name:"")+(m.kind==="sunday"?m.hour:""); if(seen.has(k2)) return false; seen.add(k2); return true; });
  mems(uniq.concat(standing(ctxOwner, "V", dd.dow===5)), memHour, {assumEve: plan.rest==="B" && B.f && /Assumptio/i.test(B.f.name) && B.type==="feast", dd: plan.rest==="B"? B.dd : dd, sundayDD: (plan.memA&&a==="sun")? dd : (plan.memB&&b==="sun")? B.dd : (b==="sun"? B.dd : dd), paschal:dd.paschal});
  conclude();
  info.owner = owner;
 }
 else if(["prima","tertia","sexta","nona"].includes(hour)){
  const hk = {prima:"P",tertia:"T",sexta:"S",nona:"N"}[hour];
  const sid = I({prima:"ad-primam",tertia:"ad-tertiam",sexta:"ad-sextam",nona:"ad-nonam"}[hour]);
  used.add(sid);
  TX(PATER_F, "Pater noster, secreto"); if(hour==="prima") TX(CREDO_F(), "Credo, secreto");
  opening(dd.laus);
  const hy = TGT[{prima:"iam-lucis",tertia:"nunc-sancte",sexta:"rector-potens",nona:"rerum-deus-tenax"}[hour]];
  const hyF = first(hk,"hymn",srcs);
  if(hyF){ H("Ymnus","Hymn"); items.push({k:"hy",title:hyF.title,st:hyF.st}); } else if(hy&&hy.k==="h"){ H("Ymnus","Hymn"); items.push({k:"hy",title:hy.title,st:hy.st}); }
  const ps = SECS[sid].toks.filter(t=>t[0]==="p").map(t=>t[1]).filter((x,i,a)=>a.indexOf(x)===i);
  const seasonal = S(sid,"main",hk).ants.filter(a=>!isInc(a));
  let ant=null;
  const lauds = (()=>{ for(const x of srcs){ if(!isFeast(o) && o.type!=="iii" && dd.dow!==0 && x.week) continue; const sl=S(x.si,x.blk,"L"); if(sl.ants.length>=4){ used.add(x.si); return sl.ants; } } return null; })();
  if(lauds) ant = lauds[{P:0,T:1,S:2,N:4}[hk]] || lauds[0]; else ant = seasonal[seasonIdx(dd.s)] || seasonal[1];
  const own = first(hk,"ants",srcs); if(own && own.length && !isInc(own[0])) ant = own[0];
  H("Psalmi","Psalms"); if(ant) A(ant); items.push({k:"p",ids:ps}); if(ant) A(ant);
  let L3 = srcs.slice();
  if(!isFeast(o) && o.type!=="iii"){
   const ferSi = I(FERSEC[dd.dow]||"none"), monSi = I("breviarium-feria-secunda");
   if(dd.dow!==0 && (dd.ordinary||dd.s==="ptri")){ const ordS = L3.filter(x=>x.si===I("breviarium-ad-completorium")||x.si===I("breviarium-dominica-prima-post-octavas-epyphanie-sabbato-pre")); L3 = L3.filter(x=>!ordS.includes(x)); if(ferSi>=0) L3.push({si:ferSi,blk:"main"}); if(monSi>=0) L3.push({si:monSi,blk:"main"}); L3 = L3.concat(ordS); }
   else if(ferSi>=0) L3.push({si:ferSi,blk:"main"});
  } else { L3.push({si:I("breviarium-ad-completorium"),blk:"main"}); }
  // fallbacks: Advent chapters of the first Sunday serve the whole season; otherwise the Sunday/feast or ferial chapters of the psalter
  const sunOrFeast = dd.dow===0 || isFeast(o) || o.type==="iii" || (o.type==="temp" && (o.rank||0)>=2);
  const FB = [].concat(dd.s==="adv" ? [{si:I("breviarium-dominica-prima-in-adventu-domini-sabbato-preceden"),blk:"main"}] : [], [{si: sunOrFeast ? I("breviarium-ad-completorium") : I("breviarium-feria-secunda"), blk:"main"}]);
  const n0 = items.length;
  if(!capBlock(hk, L3, true) && !capBlock(hk, FB, true)) HOLE("Capitulum non inventum pro hac hora.");
  if(!items.slice(n0).some(x=>x.k==="rs")){ const cr = first(hk,"capR",FB.concat([{si:I("breviarium-ad-completorium"),blk:"main"}])); if(cr) items.push({k:"rs", ...cr}); }
  vrBlock(hk, L3) || vrBlock(hk, FB.concat([{si:I("breviarium-ad-completorium"),blk:"main"}]));
  if(hour==="prima"){
   const pr = first("P","or", isFeast(o)? [{si:I("breviarium-ad-completorium"),blk:"main"}] : L3.concat([{si:I("breviarium-feria-secunda"),blk:"main"}]));
   if(!((o.rank||0)>=4)) R("Preces, ut in Psalterio, nisi in duplicibus.");
   VR("Dominus vobiscum.","Et cum spiritu tuo."); R("Oremus.");
   TX(fixPer(pr || "Domine deus omnipotens qui ad principium huius diei nos pervenire fecisti, tua nos hodie salva virtute, ut in hac die ad nullum declinemus peccatum, sed semper ad tuam iusticiam faciendam nostra procedant eloquia, dirigantur cogitationes et opera. Per Dominum."),"Oratio",true);
   VR("Benedicamus domino.","Deo gratias.");
   const pre = I("ad-preciosa-breviarium"); const ptk = preciosaToks(dd, o); if(ptk){ H("Ad Preciosa","In chapter"); R("Post Primam, in capitulo vel in choro."); items.push({k:"raw", si:pre, toks:ptk}); used.add(pre); }
  } else { VR("Dominus vobiscum.","Et cum spiritu tuo."); R("Oremus."); const or=collectOf(o, srcs); if(or && srcs[0]) CUR=Object.assign(rawSrc(srcs[0].si),{key:"or"}); if(or) TX(fixPer(or),"Oratio",true); conclude(); }
 }
 else if(hour==="completorium"){
  // Compline belongs to whoever had Vespers
  const B = dayOffice(addD(dd.d,1));
  const vOwner = (()=>{ const r = office(dd0, "vesperae"); return r.info.owner || o; })();
  const oc = vOwner; const ocSrc = sourcesOf(oc);
  const ac = I("ante-completorium-breviarium"), cf = I("ad-confiteor-breviarium"), cs = I("breviarium-ad-completorium");
  if(ac>=0){ items.push({k:"raw", si:ac, toks:SECS[ac].toks}); used.add(ac); }
  if(cf>=0){ H("Ad Confiteor","Confession"); items.push({k:"raw", si:cf, toks:SECS[cf].toks}); used.add(cf); }
  used.add(cs);
  const base = S(cs,"main","C");
  const ov = (()=>{ for(const x of ocSrc){ if(x.si===cs || x.common) continue; const sl=S(x.si,x.blk,"C"); if(sl.groups.length||sl.cant||sl.hymn){ used.add(x.si); return sl; } } return null; })();
  VR("Converte nos deus salutaris noster.","Et averte iram tuam a nobis."); opening(oc.dd.laus);
  const isPs = p => /^\d/.test(p);
  const ownC = ov && ov.groups.some(x=>x.ps.filter(isPs).length) ? ov : null;
  const g = ownC ? ownC.groups.filter(x=>x.ps.filter(isPs).length).map(x=>({ant:x.ant, ps:x.ps.filter(isPs)})) : [{ant: (ov&&ov.ants[0]) || base.ants[0], ps:["4","30a","90","133"]}];
  H("Psalmi","Psalms"); psalmody(g.map(x=>({ant: x.ant || (ov&&ov.ants[0]) || base.ants[0], ps: x.ps.map(p=>p==="30"?"30a":p)})));
  const kE = oc.dd.k, easterWk = kE>=-3 && kE<=6;
  if(easterWk) R("A Cena Domini usque ad Sabbatum in Albis non dicitur Capitulum, Responsorium, Ymnus neque Versiculus.");
  else {
   let ccap = (ownC&&ownC.cap) || base.cap;
   if(!ccap){ const tk=segTok(cs,"main","C")||[]; const pi=tk.findIndex(t=>t[0]==="p"&&t[1]==="133"); if(pi>=0) for(let j=pi+1;j<tk.length;j++){ if(tk[j][0]==="t"&&tk[j][1].trim()){ ccap=tk[j][1].trim(); break; } } }
   H("Capitulum","Chapter"); TX((ccap||"")+" ℟. Deo gratias.",null,true);
   if(base.capR && !(ownC&&ownC.cap)) items.push({k:"rs",...base.capR});
   const lent = (oc.dd.s==="quad"||oc.dd.s==="pass");
   const cq = TGT["christe-qui-lux"];
   const hy = (ov&&ov.hymn) || (lent && cq && cq.k==="h" ? {title:cq.title, st:cq.st} : base.hymn);
   if(hy){ H("Ymnus","Hymn"); items.push({k:"hy",title:hy.title,st:hy.st}); }
   if(base.vr) VR(base.vr.v, base.vr.r||"");
  }
  H("Ad Nunc Dimittis","Nunc dimittis");
  const na = (ov&&ov.cant) || base.cant;
  if(na){ A(na); items.push({k:"p",ids:["nunc"]}); A(na); } else items.push({k:"p",ids:["nunc"]});
  const dupNoPreces = (oc.rank||0)>=4 || oc.dd.paschal || (oc.dd.s==="nat") || (oc.type==="octave");
  const toks = segTok(cs,"main","C")||[]; const ci = toks.findIndex(t=>t[0]==="r" && /Nunc Dimittis/i.test(t[1]));
  if(dupNoPreces){ R("In duplicibus, infra octavas et in tempore Paschali non dicuntur preces; post antiphonam statim:"); VR("Dominus vobiscum.","Et cum spiritu tuo."); R("Oremus."); TX(fixPer((TGT["visita-quesumus"]||{}).s||"").replace(/ Per Dominum nostrum\..*$/," Per Dominum nostrum."),"Oratio",true); VR("Dominus vobiscum.","Et cum spiritu tuo."); VR("Benedicamus domino.","Deo gratias."); }
  else if(ci>=0){ let j=ci+2; const rest=[]; while(j<toks.length && !(toks[j][0]==="u" && /^\s*Predicta Ant/i.test(toks[j][1]))){ rest.push(toks[j]); j++; } items.push({k:"raw", si:cs, toks:rest}); }
  const mar = I("antiphone-de-beata-virgine-dicende-post-completorium-breviar");
  if(mar>=0){ H("Antiphona de Beata Virgine","Antiphon of Our Lady"); items.push({k:"raw", si:mar, toks:SECS[mar].toks}); used.add(mar); }
 }
 else if(hour==="matutinum" && o.type==="bvm"){
  const cg = I("canticum-graduum-breviarium"); if(cg>=0){ used.add(cg); H("Canticum Graduum","Gradual psalms before Matins"); items.push({k:"raw", si:cg, toks:SECS[cg].toks}); }
  TX(PATER_F, "Pater noster, secreto"); TX(CREDO_F(), "Credo, secreto"); VR("Domine labia mea aperies.","Et os meum annuntiabit laudem tuam."); opening(dd.laus);
  const si=o.f.si; used.add(si); H("De Beata Virgine in Sabbato","Office of Our Lady on Saturday");
  items.push({k:"raw", si, toks: segTok(si,"main","M")||[]});
 }
 else if(hour==="matutinum" && /Infra octavam Epiphanie/i.test(o.name||"") && dd.dow!==0){
  // Humbert, "Per Octavas Epiphanie": Invitatory and hymn of the octave; one antiphon of the feast over its psalms (Ps 86 in place of 94); versicle and three responsories of the feast in order; lessons of the sermons; Te Deum daily
  TX(PATER_F, "Pater noster, secreto"); TX(CREDO_F(), "Credo, secreto"); VR("Domine labia mea aperies.","Et os meum annuntiabit laudem tuam."); opening(dd.laus);
  const EP = [{si:48,blk:"main"}], OC = [{si:49,blk:"main"}]; used.add(48); used.add(49);
  const n = Math.max(1, Math.min(6, dd.d.getDate()-6));
  R("Per octavas Epiphanie: Invitatorium et ymnus de octava; una antiphona de festo super psalmos festi, loco psalmi Venite dicitur psalmus Fundamenta; versiculus et tria responsoria de hystoria secundum ordinem nocturnorum; Te Deum cotidie.");
  const inv = first("M","inv",OC); if(inv){ H("Invitatorium","Invitatory"); A(inv); items.push({k:"p",ids:["94"]}); A(inv); }
  const hy = first("M","hymn",OC); if(hy){ H("Ymnus","Hymn"); items.push({k:"hy",title:hy.title,st:hy.st}); }
  const eAnts = (first("M","ants",EP)||[]).filter(a=>!isInc(a));
  const ant = eAnts[(n-1) % Math.max(1,eAnts.length)];
  const fps = (segTok(48,"main","M")||[]).filter(t=>t[0]==="p" && /^\d/.test(t[1])).map(t=>t[1]==="94"?"86":t[1]);
  H("Psalmi","Psalms"); single(ant, [fps]);
  const resps = (first("M","resps",EP)||[]);
  const noct = (n-1)%3;
  const vv = (S(48,"main","M").vr||[])[noct]; if(vv) items.push({k:"vr", v:vv.v||vv[0], r:vv.r||vv[1]});
  const lessT = (segTok(49,"main","M")||[]).length ? null : null;
  const T49 = SECS[49].toks; const li = T49.findIndex(t=>t[0]==="u" && /repetantur tres lectiones/.test(t[1])); const di = T49.findIndex(t=>t[0]==="r" && /Dominica infra Octavas/.test(t[1]));
  const lessons = li>=0 ? T49.slice(li+1, di>li?di:T49.length) : [];
  if(lessons.length){ H("Lectiones","Lessons"); items.push({k:"raw", si:49, toks: lessons}); }
  if(resps.length){ H("Responsoria","Responsories"); [0,1,2].forEach(j=>{ const r = resps[(noct*3 + j) % resps.length]; if(r) items.push({k:"rs",...r}); }); }
  R("Te Deum laudamus.");
 }
 else if(hour==="matutinum" && o.type==="octave"){
  TX(PATER_F, "Pater noster, secreto"); TX(CREDO_F(), "Credo, secreto"); VR("Domine labia mea aperies.","Et os meum annuntiabit laudem tuam."); opening(dd.laus);
  const n = o.f.octDay||1;
  R("Infra octavas: Invitatorium et ymnus sicut in die; una antiphona de festo super novem psalmos, prima die post festum prima antiphona nocturni, secunda die secunda, et sic deinceps; versiculus et tria responsoria de festo secundum feriam; Te Deum cotidie.");
  const inv = first("M","inv",srcs); if(inv){ H("Invitatorium","Invitatory"); A(inv); items.push({k:"p",ids:["94"]}); A(inv); }
  const hy = first("M","hymn",srcs); if(hy){ H("Ymnus","Hymn"); items.push({k:"hy",title:hy.title,st:hy.st}); }
  const mAnts = (first("M","ants",srcs)||[]).filter(a=>!isInc(a));
  const ant = mAnts.length ? mAnts[(n-1) % mAnts.length] : (first("L","ants",srcs)||[])[0];
  const pf = psalterSec(dd.dow,"M"); used.add(pf); const fps = (segTok(pf,"main","M")||[]).filter(t=>t[0]==="p").map(t=>t[1]).slice(0,9);
  H("Psalmi","Psalms"); single(ant, [fps]);
  const resps = (first("M","resps",srcs)||[]);
  if(resps.length){ const per = Math.max(1, Math.floor(resps.length/3)); H("Responsoria","Responsories"); [0,1,2].forEach(j=>{ const r = resps[((n-1)*3 + j) % resps.length]; if(r) items.push({k:"rs",...r}); }); }
  const own = segTok(srcs[0].si,"main","M")||[]; const ownLect = own.some(t=>t[0]==="r"&&/Lectio/i.test(t[1]));
  const ls = ownLect ? srcs[0].si : lessonsFor(o.f.cat, false, o.f.name+" "+(o.f.si!=null?SECS[o.f.si].title:""));
  if(ls>=0){ used.add(ls); H("Lectiones","Lessons"); items.push({k:"raw", si:ls, toks: ownLect ? own.filter(t=>!(t[0]==="p")) : SECS[ls].toks}); }
  R("Te Deum laudamus.");
 }
 else if(hour==="matutinum"){
  TX(PATER_F, "Pater noster, secreto"); TX(CREDO_F(), "Credo, secreto"); VR("Domine labia mea aperies.","Et os meum annuntiabit laudem tuam."); opening(dd.laus);
  if(isFeast(o) || o.type==="iii"){
   const own = segTok(srcs[0].si,"main","M")||[]; used.add(srcs[0].si);
   const com = srcs[1] ? (segTok(srcs[1].si,"main","M")||[]) : [];
   const ownPs = own.filter(t=>t[0]==="p").length, ownLect = own.some(t=>t[0]==="r"&&/Lectio/i.test(t[1]));
   if(o.type==="iii"){
    R("Festum trium lectionum: Invitatorium et ymnus de festo; antiphona una de festo super novem psalmos ferie; versiculus et tria responsoria de hystoria ferie.");
    const inv = first("M","inv",srcs); if(inv){ H("Invitatorium","Invitatory"); A(inv); items.push({k:"p",ids:["94"]}); A(inv); }
    const hy = first("M","hymn",srcs); if(hy){ H("Ymnus","Hymn"); items.push({k:"hy",title:hy.title,st:hy.st}); }
    const ant = (first("M","ants",srcs)||first("L","ants",srcs)||[])[0];
    const pf = psalterSec(dd.dow,"M"); const fps = (segTok(pf,"main","M")||[]).filter(t=>t[0]==="p").map(t=>t[1]).slice(0,12);
    H("Psalmi","Psalms"); single(ant, [fps]); used.add(pf);
   } else if(ownPs>=6){ const nineL = !dd.paschal; const lsC = ownLect ? lessonsFor(o.f.cat, nineL, o.f.name+" "+(o.f.si!=null?SECS[o.f.si].title:"")) : -1; const full = ownLect && nineL ? completeMatins(own, com, lsC) : own; if(full!==own){ if(lsC>=0) used.add(lsC); if(srcs[1]) used.add(srcs[1].si); } items.push({k:"raw", si:srcs[0].si, toks:full}); }
   else {
    if(own.length){ H("Propria festi","Proper"); items.push({k:"raw", si:srcs[0].si, toks:own}); }
    if(com.length){ used.add(srcs[1].si); H("De Communi","From the Common"); items.push({k:"raw", si:srcs[1].si, toks:com}); }
   }
   if(ownLect && o.type!=="iii" && !dd.paschal && !(ownPs>=6)){ // proper gives only some lessons: supply the others from the Common
    const have = new Set(); items.forEach(x=>{ if(x.k==="raw"&&x.toks) x.toks.forEach(t=>{ const m=t[0]==="r"&&/\bLectio\s+([A-Za-z]+)\b/i.exec(t[1]); if(m&&ROMN[m[1].toLowerCase()]) have.add(ROMN[m[1].toLowerCase()]); if(t[0]==="r"&&/^\s*Omelia/i.test(t[1])) have.add(7); }); });
    const miss=[1,2,3,4,5,6,7,8,9].filter(n=>!have.has(n));
    const lsC = lessonsFor(o.f.cat, true, o.f.name+" "+(o.f.si!=null?SECS[o.f.si].title:""));
    if(miss.length && lsC>=0){ const L=lessonsSplit(lsC); const toks=[].concat(...miss.map(n=>L[n]||[])); if(toks.length){ used.add(lsC); H("Lectiones de Communi","Lessons from the Common"); items.push({k:"raw", si:lsC, toks}); } }
   }
   if(!ownLect){ const nine = o.type!=="iii" && !dd.paschal; const ls = lessonsFor(o.f.cat, nine, o.f.name+" "+(o.f.si!=null?SECS[o.f.si].title:"")); if(ls>=0){ used.add(ls); H(nine?"Lectiones de Communi (novem)":"Lectiones de Communi (tres)","Lessons from the Common"); items.push({k:"raw", si:ls, toks:SECS[ls].toks}); } }
   if(o.rank>=2 && !(dd.k>=-63 && dd.k<0)) R("Post ultimum responsorium dicitur Te Deum laudamus.");
  } else {
   let ownSrc=null; const kk = dd.k, need = (dd.dow===0 && !(kk>=0&&kk<7) && dd.s!=="pent") ? 9 : 3;
   for(const x of srcs){ if(dd.dow!==0 && x.week && x.blk==="main") continue; const t=segTok(x.si,x.blk,"M"); if(t && t.filter(k=>k[0]==="p").length>=need){ ownSrc={...x,toks:t}; break; } }
   if(ownSrc){ used.add(ownSrc.si); items.push({k:"raw", si:ownSrc.si, toks:ownSrc.toks}); }
   else {
    const ps = psalterSec(dd.dow,"M"); used.add(ps);
    const inv = (()=>{ for(const x of srcs){ const sl=S(x.si,x.blk,"M"); if(sl.inv){ used.add(x.si); return sl.inv; } } return null; })();
    if(inv){ H("Invitatorium","Invitatory"); A(inv); items.push({k:"p",ids:["94"]}); A(inv); }
    const hy = first("M","hymn",srcs); if(hy){ H("Ymnus","Hymn"); items.push({k:"hy",title:hy.title,st:hy.st}); }
    H("Psalmi","Psalms"); items.push({k:"raw", si:ps, toks: segTok(ps,"main","M")||[]});
    for(const x of srcs){ if(dd.dow!==0 && x.week && x.blk==="main") continue; const t=segTok(x.si,x.blk,"M"); if(t && t.some(k=>k[0]==="r" && /Lectio/i.test(k[1]))){ used.add(x.si); H("Lectiones","Lessons"); items.push({k:"raw", si:x.si, toks:t}); break; } }
    if(dd.dow===0 && sr){ used.add(sr.si); H("In tercio nocturno: Evangelium et omelia","Third nocturn"); items.push({k:"raw", si:sr.si, toks:sr.toks.filter(t=>!(t[0]==="r"&&/Ad (Ben|Mag)/.test(t[1])))}); }
   }
  }
 }
 if(hour==="laudes" && [101,105].includes(XORD(dd.d))){
  const s47=I("breviarium-circumcisione-domini-vesperas"), t=XORD(dd.d);
  const ben = t===101 ? tokText(s47,/^\s*Mirabile mysterium/) : tokText(s47,/^\s*Revertere in terram Iuda/);
  const orx = t===101 ? (TGT["deus-nobis-circumcisionis"]||{}).s : (TGT["corda-nostra-vigilia-epiphanie"]||{}).s;
  const bi = items.findIndex(x=>x.k==="p" && x.ids && x.ids.includes("benedictus"));
  if(bi>0 && ben){ if(items[bi-1].k==="a") items[bi-1].la = ben; if(items[bi+1] && items[bi+1].k==="a") items[bi+1].la = ben; }
  const oi = items.findIndex(x=>x.k==="tx" && x.lab==="Oratio");
  if(oi>=0 && orx) items[oi].la = fixPer(orx);
 }
 if(hour==="matutinum"){ sundayHomilyTransfer(items, dd, o, used); ferialResps(items, dd, o); }
 addBlessings(items, dd, hour, used);
 if(hour==="matutinum" && !["bvm","defunct"].includes(o.type)) teDeum(items, dd, o);
 // Office of the Dead and Office of Our Lady are distinct offices (see officeDefunct, officeParvum); here only a pointer on All Souls
 if(keyOf(dd.d)==="11-01" && hour==="vesperae") R("Post Vesperas Omnium Sanctorum dicantur Vespere Defunctorum: vide Officium Defunctorum.");
 return {items, used:[...used].map(i=>SECS[i]&&SECS[i].title).filter(Boolean), info};
}
function describe(d){ const o = dayOffice(d); if(xmasWin(d)) return {o, mems: xmasMemList("L", d, o, null, false).map(m=>m.title.replace(/^De (Sancto |Sanctis |Beato )?/,"").replace(/^Beata Virgine$/,"Beata Virgo").replace(/^Nativitate Domini$/,"Nativitas Domini"))}; const ms = orderMems(o.mems.concat(standing(o,"L"))).map(m=> m.kind==="feast"||m.kind==="octave" ? (m.kind==="octave"?"Octava: ":"")+m.f.name : ({sunday:"Dominica",tempore:"De tempore",bvm:"Beata Virgo",cross:"Crux",dominic:"Beatus Dominicus"})[m.kind]); return {o, mems: ms}; }

return {_seg:seg, _S:S, _I:I, _temporal:temporal, load, memoDump:()=>({memo:MEMO, added:MEMO_NEW}), office:(d,h)=>privatize(office(d,h)), officeParvum:(d,h)=>privatize(officeParvum(d,h),{parvum:true}), officeDefunct:(d,h)=>privatize(officeDefunct(d,h)), parvumIntermissio, defIntermissio, setDefunct, DEF_OR, describe, dayOffice, setOptions, setChurch, fullOf, fullVR, PS:()=>PS, TGT:()=>TGT, fullAnt, isInc, SECS:()=>SECS, KAL:()=>KAL, resolveLink, kalItems};
})();
