{
const O = window.ORDO;
const $ = s => document.querySelector(s);
const HOURS = [
 {id:"matutinum",la:"Ad Matutinas",en:"Matins",tm:"noctu",ini:"M"},
 {id:"laudes",la:"In Laudibus",en:"Lauds",tm:"aurora",ini:"L"},
 {id:"prima",la:"Ad Primam",en:"Prime",tm:"6 h",ini:"P"},
 {id:"tertia",la:"Ad Terciam",en:"Terce",tm:"9 h",ini:"T"},
 {id:"sexta",la:"Ad Sextam",en:"Sext",tm:"12 h",ini:"S"},
 {id:"nona",la:"Ad Nonam",en:"None",tm:"15 h",ini:"N"},
 {id:"vesperae",la:"Ad Vesperas",en:"Vespers",tm:"vespere",ini:"V"},
 {id:"completorium",la:"Ad Completorium",en:"Compline",tm:"ante somnum",ini:"C"}
];
const RANKS = ["Memoria","III Lectionum","Simplex","Semiduplex","Duplex","Totum duplex"];
let st = {date:null, hour:null, rub:true, big:false, en:false, off:"diei", lect:"ix", pro:"fratres", ded:"", pat:""};
try{Object.assign(st, JSON.parse(localStorage.getItem("humbert-v2")||"{}"))}catch(e){}
const save = () => {try{localStorage.setItem("humbert-v2", JSON.stringify({rub:st.rub,big:st.big,en:st.en,off:st.off,lect:st.lect,pro:st.pro,ded:st.ded,pat:st.pat}))}catch(e){}};
const esc = s => String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = s => esc(s).replace(/\*/g,'<span class="st">*</span>').replace(/†/g,'<span class="st">†</span>').replace(/℣\.?/g,'<span class="sig">℣.</span>').replace(/℟\.?/g,'<span class="sig">℟.</span>');
let lombN = 0;
const lomb = s => { s = String(s||"").trim(); if(!s) return ""; const c=(lombN++%2)?"b":"r"; return `<span class="lomb ${c}">${esc(s[0])}</span>${fmt(s.slice(1))}`; };
const cap1 = (s,i) => { s=String(s||""); return `<span class="cap1 ${i%2?"b":"r"}">${esc(s[0]||"")}</span>${fmt(s.slice(1))}`; };

// ---- bilingual rows: Latin left, English right, from the static en.json (Douay-Rheims first) ----
const TRSRC = new Map();      // key -> Latin plain text (build hook only)
const LABMISS = new Set();
let EN = {}, PSEN = {}, LABEN2 = {};
const hkey = s => { let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>0).toString(36)+s.length.toString(36); };
const plainOf = s => String(s||"").replace(/\s+/g," ").trim();
const LABSRC = String.raw`(?:Ant\.|℣\.|℟\.|Ps\.|Invitat\.|Ymnus\.|Capitulum\.|Cap\.|Oratio\.|Benedictio\.|Lectio [A-Z][a-z]+\.|In (?:Primo|Secundo|Tertio) Nocturno\.|Ad (?:Matutinas|Laudes|Primam|Tertiam|Terciam|Sextam|Nonam|Vesperas|Completorium|Magnificat|Benedictus|Mag|Ben)\.?|In Laudibus\.|Super psalmos\.)`;
const SEGRX = new RegExp(String.raw`(\[[^\]]*\]|`+LABSRC+")");
const ISLAB = new RegExp("^(?:"+String.raw`\[[^\]]*\]|`+LABSRC+")$");
const ORD = {prima:"First",secunda:"Second",tertia:"Third",tercia:"Third",quarta:"Fourth",quinta:"Fifth",sexta:"Sixth",septima:"Seventh",octava:"Eighth",nona:"Ninth",i:"First",ii:"Second",iii:"Third",iv:"Fourth",v:"Fifth",vi:"Sixth",vii:"Seventh",viii:"Eighth",ix:"Ninth"};
const LABEN = {"Ant":"Ant.","Ps":"Ps.","Invitat":"Invitatory.","Invit":"Invit.","Ymnus":"Hymn.","Hymnus":"Hymn.","Capitulum":"Chapter.","Cap":"Chapter.","Oratio":"Prayer.","Oracio":"Prayer.","Benedictio":"Blessing.","Omelia":"Homily.","Pater noster, secreto":"Our Father, in silence","Ave Maria, secreto":"Hail Mary, in silence","Credo, secreto":"I believe, in silence",
 "Ad Matutinas":"At Matins.","Ad Laudes":"At Lauds.","In Laudibus":"At Lauds.","Ad Primam":"At Prime.","Ad Tertiam":"At Terce.","Ad Terciam":"At Terce.","Ad Sextam":"At Sext.","Ad Nonam":"At None.","Ad Vesperas":"At Vespers.","Ad Completorium":"At Compline.",
 "Ad Magnificat":"At the Magnificat.","Ad Mag":"At the Magnificat.","Ad Benedictus":"At the Benedictus.","Ad Ben":"At the Benedictus.","Super psalmos":"Over the psalms.","In Primo Nocturno":"In the First Nocturn.","In Secundo Nocturno":"In the Second Nocturn.","In Tertio Nocturno":"In the Third Nocturn."};
function labEn(s){
 const t = String(s||"").trim().replace(/\.$/,"");
 if(LABEN[t]) return LABEN[t];
 const m = /^Lectio\s+(\w+)$/i.exec(t); if(m && ORD[m[1].toLowerCase()]) return ORD[m[1].toLowerCase()]+" Lesson.";
 if(/^Lectio$/i.test(t)) return "Lesson.";
 if(LABEN2[t]) return LABEN2[t];
 LABMISS.add(t); return t+(String(s).trim().endsWith(".")?".":"");
}
const fmtEn = s => fmt(s).replace(/ \/ |\n/g,"<br>");
function styledEn(v, sty){
 v = String(v||""); if(!sty) return fmtEn(v);
 const m = /^([^A-Za-z]*)([A-Za-z])/.exec(v); if(!m) return fmtEn(v);
 const pre = esc(m[1]), L = esc(m[2]), rest = fmtEn(v.slice(m[0].length));
 if(sty[1]==="pbox") return `${pre}<span class="pbox ${sty[2]}">${L}</span>${rest}<span class="clr"></span>`;
 if(sty[1]==="lomb") return `${pre}<span class="lomb ${sty[2]}">${L}</span>${rest}<div class="clr"></div>`;
 return `${pre}<span class="cap1 ${sty[2]}">${L}</span>${rest}`;
}
function enHTML(latin, laHTML){
 const p = plainOf(latin);
 if(!/[A-Za-z]{3}/.test(p)) return "";
 TRSRC.set(hkey(p), p);
 const sty = /class="(lomb|cap1|pbox) (r|b)"/.exec(laHTML||"");
 const lead = /^\s*<span class="(lab|lbl blk)">([^<]*)<\/span>/.exec(laHTML||"");
 let out = lead ? `<span class="${lead[1]}">${esc(labEn(lead[2]))}</span> ` : "", first = true;
 p.split(SEGRX).forEach(s=>{
  if(!s || !s.trim()) return;
  if(ISLAB.test(s)){
   if(s[0]==="["){ const v = EN[hkey(s)]; out += `<span class="ru">${esc(String(v||s).replace(/^\s*\[|\]\s*$/g,""))}</span> `; }
   else if(/^[℣℟]/.test(s)) out += `<span class="sig">${s[0]}.</span> `;
   else out += `<span class="rr">${esc(labEn(s))}</span> `;
   return;
  }
  const t = s.trim(), v = EN[hkey(t)];
  if(!v){ out += `<span class="pend" title="English not yet supplied">—</span> `; return; }
  out += (first ? styledEn(v, sty) : fmtEn(v)) + " "; first = false;
 });
 const wrap = /^\s*<p class="([^"]*)">/.exec(laHTML||"") || (/^\s*<p>/.test(laHTML||"") ? [0,""] : null);
 return wrap ? `<p${wrap[1]?` class="${wrap[1]}"`:""}>${out}</p>` : out;
}
const enCell = (latin, laHTML) => `<div class="en">${enHTML(latin, laHTML)}</div>`;
const row = (laHTML, latin, cls="") => `<div class="row ${cls}"><div class="la">${laHTML}</div>${enCell(latin, laHTML)}</div>`;
const rowEn = (laHTML, enText, cls="") => { const sty = /class="(lomb|cap1|pbox) (r|b)"/.exec(laHTML||""); return `<div class="row ${cls}"><div class="la">${laHTML}</div><div class="en">${styledEn(enText||"", sty)}</div></div>`; };
const GLORIA_EN = ["Glory be to the Father, and to the Son, * and to the Holy Ghost.","As it was in the beginning, is now, and ever shall be, * world without end. Amen."];

const REQ_EN = ["Eternal rest * give unto them, O Lord.","And let perpetual light * shine upon them."];
function psalmHTML(ids, opt){
 opt = opt||{};
 const PS = HB.PS(); let h="";
 ids.forEach(id=>{
  const p = PS[id];
  if(!p){ h+=`<div class="hole">Psalmus ${esc(id)}: textus non inventus</div>`; return; }
  const title = /^\d/.test(id) ? `Psalmus ${id.replace(/\.[a-z0-9]+$/,"").replace(/a$/,"")}` : p.inc;
  const en = PSEN[id] || PSEN[id.replace(/_alt$/,"")] || null;
  h+=`<div class="ps"><h3>${esc(title)} <span class="inc">· ${esc(p.inc)}</span></h3>`;
  p.v.forEach((v,i)=>{
   const la = `<div class="v"><span class="n">${i+1}</span><span>${i===0? `<span class="pbox ${(lombN++%2)?"b":"r"}" title="place for a manuscript initial">${esc(v[0])}</span>${fmt(v.slice(1))}<span class="clr"></span>` : cap1(v,i)}</span></div>`;
   h += en ? rowEn(la, en[i]||"", "psv") : row(la, v, "psv");
  });
  h+=`</div>`;
 });
 if(opt.req){
  h += rowEn(`<div class="v"><span class="n"></span><span>${cap1("Requiem eternam * dona eis domine.",0)}</span></div>`, REQ_EN[0], "psv");
  h += rowEn(`<div class="v"><span class="n"></span><span>${cap1("Et lux perpetua * luceat eis.",1)}</span></div>`, REQ_EN[1], "psv");
 }
 else if(!opt.nog && !ids.every(x=>["benedicite","tedeum","pater","credo","ave","quicumque","litanie"].includes(x))){
  h += rowEn(`<div class="v"><span class="n"></span><span>${cap1("Gloria Patri, et Filio, * et Spiritui Sancto.",0)}</span></div>`, GLORIA_EN[0], "psv");
  h += rowEn(`<div class="v"><span class="n"></span><span>${cap1("Sicut erat in principio, et nunc, et semper, * et in secula seculorum. Amen.",1)}</span></div>`, GLORIA_EN[1], "psv");
 }
 return h;
}
function hymnHTML(title, st){
 const br = h => h.replace(/\n/g,"<br>");
 return `<div class="hymn">${row(`<p class="htitle">${esc(title)}</p>`, title)}${st.map((s,i)=>row(`<p>${br(i===0? lomb(s) : cap1(s,i))}</p>${i===0?'<div class="clr"></div>':""}`, s)).join("")}</div>`;
}
function rsmHTML(o){ // responsory with several verses (Office of the Dead)
 const r=o.r||"", parts=r.split("*").map(x=>x.trim());
 const rep = parts.length>1 ? parts[parts.length-1].split(/\s+/)[0] : "";
 let la = `<span class="sig">℟.</span> ${fmt(r)}`;
 (o.vv||[]).forEach((v,i)=>{ const w = parts.length>2 ? parts[Math.min(i+1, parts.length-1)].split(/\s+/)[0] : rep; la += `<span class="vv"><span class="sig">℣.</span> ${fmt(v)} <i>${esc(w)}</i></span>`; });
 if(o.rep) la += `<span class="vv"><span class="sig">℟.</span> ${fmt(r)}</span>`;
 return `<div class="resp">${row(la, "℟. "+r+" "+(o.vv||[]).map(v=>"℣. "+v).join(" "))}</div>`;
}
function respHTML(o){
 const r = o.r||"", v=o.v||"", part2 = r.split("*")[1]||"", w2 = part2.trim().split(/\s+/)[0]||"";
 const w1 = r.trim().split(/\s+/)[0]||"";
 let la = `<span class="sig">℟.</span> ${fmt(r)}<br><span class="sig">℣.</span> ${fmt(v)} <i>${esc(w2)}</i>`;
 if(o.kind==="breve"||o.kind==="doxology"||o.kind==="final") la += `<br><span class="sig">℣.</span> Gloria Patri, et Filio, et Spiritui Sancto. <i>${esc(o.kind==="breve"? w1 : w2)}</i>`;
 return `<div class="resp">${row(la, "℟. "+r+" ℣. "+v)}</div>`;
}
function rawHTML(toks, si){
 let out="", line="", plain="", lab="", prevK="", skipR=false, pendAnt=null;
 const flush = () => { if(line.trim()) out += row(`<p class="raw">${line}</p>`, plain); line=""; plain=""; };
 const antDiv = a => `<div class="ant">${row(`<span class="lab">Ant.</span> ${fmt(a)}`, a)}</div>`;
 const hasVenite = toks.some(t=>t[0]==="p" && t[1]==="94");
 for(let ti=0; ti<toks.length; ti++){
  const t=toks[ti];
  const k=t[0];
  if(k==="n"){ flush(); continue; }
  if(k==="x") continue;
  if(k==="r"){ line += `<span class="rr">${esc(t[1])}</span>`; plain += " "+t[1]; lab=t[1]; continue; }
  if(k==="u"){ if(st.rub){ line += `<span class="ru">${esc(t[1])}</span>`; plain += " ["+t[1].trim()+"] "; } continue; }
  if(k==="t"){ let s=t[1]; const L=lab.trim(), inc = HB.isInc(s) && s.trim().length>2;
   if(skipR){ skipR=false; if(prevK==="R" && inc){ prevK="t"; continue; } }
   if(inc && /Ant\.?$/.test(L)) s=" "+HB.fullAnt(s.trim(), si)+" ";
   if(/Ant\.?$/.test(L) && !/Ad (Ben|Mag|Nunc)|memoriam/i.test(L) && s.trim().length>3) pendAnt = s.trim();
   else if(inc && /Capit|Cap\.?$/i.test(L)){ const f=HB.fullOf(s,"cap",si); if(f) s=" "+f+" "; }
   else if(inc && /Oratio|Oracio/i.test(L)){ const f=HB.fullOf(s,"or",si); if(f) s=" "+f+" "; }
   else if(inc && /Ymnus|Hymnus/i.test(L)){ const h=HB.fullOf(s,"hy",si); if(h){ flush(); out += hymnHTML(h.title, h.st); lab=""; prevK="h"; continue; } }
   else if(inc && prevK==="V"){ const f=HB.fullVR(s.trim()); if(f.v.length>s.trim().length+2 && f.r){ s=" "+f.v+" "; line += fmt(s)+` <span class="sig">℟.</span> `+fmt(f.r); plain += s+" ℟. "+f.r; skipR=true; lab=""; prevK="t"; continue; } }
   else if(inc && prevK==="R"){ const o=HB.fullOf(s,"rs",si); if(o){ flush(); out += respHTML(o); lab=""; prevK="rs"; continue; } }
   line += fmt(s); plain += s; if(s.trim()) { lab=""; prevK="t"; } continue; }
  if(k==="V"){ pendAnt=null; line += ` <span class="sig">℣.</span>`; plain += " ℣. "; prevK="V"; continue; }
  if(k==="R"){ if(skipR){ prevK="R"; continue; } line += ` <span class="sig">℟.</span>`; plain += " ℟. "; prevK="R"; continue; }
  if(k==="p"){ flush();
   // consecutive psalms under one antiphon, then the antiphon again in full
   const grp=[t[1]]; let j=ti+1;
   while(j<toks.length && (toks[j][0]==="p" || toks[j][0]==="n" || (toks[j][0]==="r" && /^\s*Ps\.?\s*$/.test(toks[j][1])))){ if(toks[j][0]==="p") grp.push(toks[j][1]); j++; }
   ti = j-1;
   grp.forEach(id=>{ out += psalmHTML(id==="30"?["30"]:[id].concat(id==="148"?["149","150"]:[])); });
   if(pendAnt){ out += antDiv(pendAnt); pendAnt=null; }
   lab=""; continue; }
  if(k==="h"){ flush(); out += hymnHTML(t[2], t[3]); continue; }
  if(k==="i"){ line += ` <b class="inv">${fmt(t[1])}</b>`; plain += " "+t[1]; if(!hasVenite){ flush(); out += psalmHTML(["94"]); out += `<div class="ant">${row(`<span class="lab">Invit.</span> ${fmt(t[1])}`, t[1])}</div>`; } continue; }
  if(k==="rs"){ flush(); out += respHTML({r:t[1],v:t[2],kind:t[3]}); continue; }
  if(k==="l"){ const g = HB.resolveLink(t[1], t[2]);
   if(g.k==="t"){ line += ` ${fmt(g.s)} `; plain += " "+g.s+" "; }
   else if(g.k==="rs"){ flush(); out += respHTML(g); }
   else if(g.k==="h"){ flush(); out += hymnHTML(g.title, g.st); }
   else if(g.k==="i"){ line += ` <b class="inv">${fmt(g.s)}</b>`; plain += " "+g.s; if(!hasVenite){ flush(); out += psalmHTML(["94"]); out += `<div class="ant">${row(`<span class="lab">Invit.</span> ${fmt(g.s)}`, g.s)}</div>`; } }
   continue; }
 }
 flush(); return out;
}
function itemHTML(it){
 switch(it.k){
  case "h": return `<div class="sec">${esc(it.la)}<span class="ensec"> · ${esc(it.en||"")}</span></div>`;
  case "r": return `<div class="rub">${row(esc(it.la), it.la)}</div>`;
  case "a": return `<div class="ant">${row(`<span class="lab">Ant.</span> ${fmt(it.la)}`, it.la)}</div>`;
  case "p": return psalmHTML(it.ids, it);
  case "rsm": return rsmHTML(it);
  case "hy": return hymnHTML(it.title, it.st);
  case "tx": return `<div class="text">${row(`${it.lab?`<span class="lbl blk">${esc(it.lab)}</span>`:""}${it.ini? lomb(it.la)+'<div class="clr"></div>' : fmt(it.la)}`, it.la)}</div>`;
  case "vr": return `<div class="vr">${row(`<span class="sig">℣.</span> ${fmt(it.v)}<br><span class="sig">℟.</span> ${fmt(it.r)}`, "℣. "+it.v+" ℟. "+it.r)}</div>`;
  case "rs": return respHTML(it);
  case "raw": return `<div class="rawblk">${rawHTML(it.toks, it.si)}</div>`;
  case "hole": return `<div class="hole">${fmt(it.la)}</div>`;
 }
 return "";
}

// ---------- page references to Liang's printed edition (Humbert_kdp, 2026) ----------
let LIANG=null, LIANG_P=null, LIANG_USED=[];
const lnorm = s => String(s||"").replace(/æ/g,"ae").replace(/œ/g,"oe").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z]/g,"");
const PGGENERIC = /^(Iube|Benedictio|Pater noster|Et ne nos|Sed libera|Tu autem|Benedictione|Divinum|Ad societatem|Nos cum prole|Per evangelica|Evangelica lectio|Ignem sui|Unigenitus|Spiritus sancti gratia|Deus pater omnipotens|Ad gaudia|Sancta dei genitrix sit|Regularibus|Benedicat et custodiat|Deus in adiutorium|Domine labia|Dominus vobiscum|Benedicamus|Gloria Patri|Credo in|Ave Maria|Confiteor|Adiutorium nostrum|Domine exaudi|Fidelium anime|Kyrie|Christe|Precibus|Alma virgo|Christi virginis|Virgo virginum|Maria stella|Cuius festum|Quorum festum|Intellectum|Ille nos benedicat|Iesus Marie|Per virginem matrem|Gratia spiritus|Sancti evangelii)/i;
function itemQueries(it){
 return itemQueries0(it).filter(x=>!PGGENERIC.test(String(x).replace(/^[\s✠℣℟.]+/,"")));
}
function itemQueries0(it){
 const q=[];
 if(it.k==="p"){ const PS=HB.PS(); (it.ids||[]).forEach(id=>{ const p=PS[id]; const v=p&&(p.v||p); if(v&&v[0]) q.push(v[0]+" "+(v[1]||"")); }); }
 else if(it.k==="hy"){ if(it.st&&it.st[0]) q.push(it.st.slice(0,2).join(" ")); if(it.title) q.push(it.title); }
 else if(it.k==="raw"){ const PSr=HB.PS(); (it.toks||[]).filter(x=>x[0]==="p").slice(0,2).forEach(x=>{ const p=PSr[x[1]]; const v=p&&(p.v||p); if(v&&v[0]) q.push(v[0]+" "+(v[1]||"")); }); (it.toks||[]).filter(x=>(x[0]==="t"||x[0]==="i") && lnorm(x[1]).length>=40).slice(0,4).forEach(x=>q.push(x[1])); }
 else if(it.k==="rs"||it.k==="rsm"){ if(it.r) q.push(it.r); if(it.v) q.push(it.v); }
 else if(it.k==="vr"){ if(it.v) q.push(it.v+" "+(it.r||"")); }
 else if(it.la && it.k!=="h" && it.k!=="r") q.push(it.la);
 return q;
}
function liangHits(q){ const t=LIANG.text, hits=[]; let i=t.indexOf(q); while(i>=0 && hits.length<60){ hits.push(i); i=t.indexOf(q,i+1); } return hits; }
function liangPidx(i){ const off=LIANG.off; let lo=0, hi=off.length-1; while(lo<hi){ const m=(lo+hi+1)>>1; if(off[m]<=i) lo=m; else hi=m-1; } return lo; }
function liangItem(it){ // best page for one item: the most specific of its queries, preferring the sections this office drew on
 const ranges = LIANG_USED.map(u=>lnorm(u)).map(n=>LIANG.secs.find(x=>x[0]===n)).filter(Boolean);
 let best=null;
 for(const raw of itemQueries(it)){
  const n=lnorm(raw); if(n.length<14) continue;
  for(const len of [48,32,22]){
   const q=n.slice(0,Math.min(len,n.length)); const h=liangHits(q).map(liangPidx); if(!h.length) continue;
   const uniq=[...new Set(h)];
   if(!best || uniq.length<best.uniq.length) best={uniq};
   break;
  }
 }
 if(!best || best.uniq.length>3) return null;
 const pref = best.uniq.find(h=>ranges.some(r=>h>=r[1] && h<=r[2]));
 return pref!==undefined ? pref : best.uniq[0];
}
const PGKIND = it => it.k==="p" ? ((it.ids||[])[0]||"").replace(/^(\d+).*/,"Ps. $1").replace(/^benedictus$/,"Benedictus").replace(/^magnificat$/,"Magnificat").replace(/^nunc$/,"Nunc dimittis").replace(/^tedeum$/,"Te Deum") : it.k==="a" ? "ant." : it.k==="hy" ? "hymn" : it.k==="vr" ? "℣." : (it.k==="rs"||it.k==="rsm") ? "resp." : it.k==="tx" ? (it.lab||"text").toLowerCase() : it.k==="r" ? "rubric" : "text";
function liangGroup(items){
 const seen=new Map();
 for(const it of items){ if(it.k==="h") continue; const pg=liangItem(it); if(pg==null) continue; if(!seen.has(pg)) seen.set(pg, new Set()); seen.get(pg).add(PGKIND(it)); }
 return [...seen.entries()].sort((a,b)=>a[0]-b[0]).map(([pg,k])=>({page:LIANG.labels[pg], kinds:[...k]}));
}
function pgBtn(gi){ return `<button class="whybtn" data-g="${gi}" title="Why this text? (rubrical explanation)" aria-label="Why this text">quare?</button><button class="pgbtn" data-g="${gi}" title="Page in the printed book (Liang)" aria-label="Page in the printed book">p.</button><span class="pgout" id="pgo-${gi}"></span><span class="whyout" id="why-${gi}" hidden></span>`; }
let PG_GROUPS=[], PG_HEADS=[];
document.addEventListener("click", async e=>{
 const b=e.target.closest(".pgbtn"); if(!b) return;
 const out=document.getElementById("pgo-"+b.dataset.g); if(!out) return;
 if(out.textContent){ out.textContent=""; return; }
 out.textContent="…";
 try{ if(!LIANG){ LIANG_P = LIANG_P || fetch("liang_pages.json",{cache:"no-cache"}).then(r=>{ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); }); LIANG = await LIANG_P; } }catch(err){ LIANG_P=null; out.textContent="Page index could not be loaded (liang_pages.json: "+err.message+")"; return; }
 const gi=+b.dataset.g; let r=liangGroup(PG_GROUPS[gi]||[]);
 if(gi===0 && !r.length) for(let k=1;k<PG_GROUPS.length && !r.length;k++) r=liangGroup(PG_GROUPS[k]).slice(0,1);
 out.textContent = r.length ? "Liang's edition: " + r.slice(0,5).map(x=>`p. ${x.page} (${x.kinds.slice(0,3).join(", ")})`).join(" · ") : "Not in the printed book (supplied by the site)";
});

// ---------- "Quare?": short explanation of the rubrical choice behind a section ----------
let WHY_RES=null, WHY_HOUR="";
const WHAT = {ants:"antiphons and psalms", cap:"chapter", capR:"short responsory", hymn:"hymn", vr:"versicle", cant:"antiphon of the gospel canticle", or:"collect", resps:"responsories", inv:"invitatory", lect:"lessons", ps:"psalms", office:"texts of this part of the office"};
const PLUR = w => /s$|psalms|texts/.test(w);
const KINDN = {conf:"confessor", mart:"martyr", mm:"martyrs", ap:"apostle", virg:"virgin", bvm:"the Blessed Virgin"};
function oname(o){ return o ? (o.type==="octave" ? o.name : (o.f && o.f.name) || o.name || "") : ""; }
function rankText(o){ if(!o) return ""; if(o.type==="octave") return "a day within an octave"; if(o.type==="iii") return "a feast of three lessons"; if(o.type==="temp") return "a day of the season"; return (RANKS[o.rank]||"a feast").toLowerCase(); }
function whyGroup(gi){
 const items = PG_GROUPS[gi]||[], head = (PG_HEADS[gi]||"").toLowerCase(), res = WHY_RES||{}, info = res.info||{}, o = info.o||{}, own = info.owner||o;
 const nm = oname(o), onm = oname(own); const out=[];
 if(/benedictio/.test(head) && WHY_HOUR==="completorium") return "Humbert gives only the rubric “Deinde detur benedictio” (then the blessing is given) and does not print the formula; the blessing “Benedicat et custodiat nos…” is supplied from Dominican use. It is omitted on Maundy Thursday and Good Friday.";
 if(/preciosa/.test(head)) return "The chapter office after Prime. Humbert's rubric on the martyrology: on Sundays, on feasts of simplex rank and above, and on certain vigils and privileged days the lesson is the gospel of the day (here taken from the Matins homily, or else the beginning of St John); on other days a lesson from the Constitutions is read. The necrology entry for the following day, if any, is announced before the commemoration of the brethren.";
 if(head==="oratio"){ const it=items.find(x=>x.src); const wn=oname(WHY_HOUR==="vesperae"&&own?own:o); return "The collect of the day's office"+(wn?" ("+wn+")":"")+(it&&it.src.t?", from "+it.src.t:"")+". Humbert's rule: the collect said at Lauds is repeated at the little hours and Vespers of the same office"+(o.type==="temp"?"; on ferias it is the collect of the preceding Sunday, unless the feria has its own.":"; a feast without its own collect takes it from the common."); }
 if(/memori/.test(head)){ const ms=(o.mems||[]).map(m=>m.kind==="tempore"?"the season":oname(m.f? {f:m.f,type:"feast"}:m)).filter(Boolean); return "Commemorations after the collect of the day"+(ms.length? ": "+ms.join("; ") : "")+". By Humbert's rubrics, feasts and octaves that occur on the same day but do not have the office (and, on ferias, the season) are commemorated at Lauds and Vespers with antiphon, versicle and collect. In a run of collects only the first and the last have the full conclusion."; }
 if(items.some(x=>x.k==="r" && /^Omelia dominicalis/.test(x.la||""))) return "Humbert's rubric “De Omelia Dominicali”: when a feast impedes the Sunday, the Sunday homily is not lost but is read on the first free feria of that week.";
 if(items.some(x=>x.k==="r" && /^Lectiones feriales/.test(x.la||""))) return "Humbert provides no ferial lessons; his Advent rubric says the chapters of Scripture may be read at choice, and those without a Bible may repeat the Sunday lessons on the ferias. The first three lessons of the Sunday are therefore repeated.";
 if(items.some(x=>x.k==="r" && /^Versiculus et responsoria de hystoria/.test(x.la||""))) out.push("Humbert, “De Divisione Hystorie Dominicalis per Ferias”: through the week the responsories of the Sunday’s history are said on Monday and Thursday the first three, on Tuesday and Friday the middle three, on Wednesday and Saturday the last three.");
 const it = items.find(x=>x.src && x.k!=="vr" && x.k!=="r") || items.find(x=>x.src);
 if(!it){ if(items.some(x=>x.k==="p")) return out.concat(["Psalms of the psalter for this day of the week: no proper psalms apply to this hour today."]).join(" "); return out.join(" ")||null; }
 const sr=it.src, what=WHAT[sr.key]||"texts", are=PLUR(what)?"are":"is", they=PLUR(what)?"they are":"it is";
 if(WHY_HOUR==="vesperae" && onm && onm!==nm) out.push(`These are the first Vespers of ${onm}: by Humbert's rule of concurrence the office of higher rank (or, at equal rank, the following feast) has Vespers, and the other is commemorated.`);
 const who = WHY_HOUR==="vesperae" && own ? own : o, wn = oname(who);
 if(sr.kind==="proper") out.push(`The ${what} ${are} proper to ${wn}, from Humbert's Proprium Sanctorum (${sr.t}). The day is ${rankText(who)}${who.f&&who.f.translated?", transferred here because its own day was impeded":""}, so its office replaces that of the season.`);
 else if(sr.kind==="common") out.push(`${wn} has no proper ${what} in Humbert, so ${they} supplied from the common (${sr.t}${who.f&&KINDN[who.f.cat]?", the common of a "+KINDN[who.f.cat]:""}). Humbert's rule: the proper is used where it gives a text, and the common fills what it lacks.`);
 else if(sr.kind==="psalter") out.push(`From the psalter (${sr.t}): the ferial course of psalms and antiphons for this day of the week, used because the office of the day has no proper psalms for this hour.`);
 else if(sr.kind==="vigil") out.push(`Taken from the vigil (${sr.t}), which Humbert prints with the first Vespers of the feast.`);
 else if(sr.kind==="week") out.push(`From the office of the season (${sr.t}). ${o.type==="temp"?"No feast of nine lessons has the office today, so the ferial office is said, and on ferias the "+what+" "+are+" taken from the section of the current week.":"The feast does not have its own "+what+" here, so those of the season are used."}`);
 else out.push(`From the temporal (${sr.t}): the ${what} of the season${o.type==="temp"?", since today's office is of the day and no feast takes precedence":""}.`);
 if(sr.fallback && sr.kind!=="common" && sr.first && sr.first!==sr.t) out.push(`(${sr.first} gives no ${what} for this hour.)`);
 return out.join(" ");
}
function hasWhy(gi){ const items=PG_GROUPS[gi]||[], head=(PG_HEADS[gi]||"").toLowerCase();
 return items.some(x=>x.src && !['ordinary','psalter'].includes(x.src.kind)) || /memori|preciosa|^oratio$/.test(head) || (/benedictio/.test(head) && WHY_HOUR==="completorium") || items.some(x=>x.k==="r" && /^(Omelia dominicalis|Lectiones feriales|Versiculus et responsoria de hystoria)/.test(x.la||"")); }
document.addEventListener("click", e=>{
 const b=e.target.closest(".whybtn"); if(!b) return;
 const out=document.getElementById("why-"+b.dataset.g); if(!out) return;
 if(out.textContent){ out.textContent=""; out.hidden=true; return; }
 out.textContent = whyGroup(+b.dataset.g) || "This section is the ordinary of the hour and does not vary with the day."; out.hidden=false;
});

function dayInfo(d){ return O.day(d); }
const TYPE = {feast:"", octday:"", octave:"Infra octavas", iii:"Festum III lectionum", temp:""};
function render(){
 const dd = dayInfo(st.date);
 const HRS = st.off==="def" ? HOURS.filter(h=>["vesperae","matutinum","laudes"].includes(h.id)) : HOURS;
 if(!HRS.some(h=>h.id===st.hour)) st.hour = st.off==="def" ? (/vesperae|completorium|nona|sexta/.test(st.hour)?"vesperae":"matutinum") : st.hour;
 const hr = HRS.find(h=>h.id===st.hour) || HRS[0];
 document.querySelectorAll("#offs button").forEach(b=>b.setAttribute("aria-selected", String(b.dataset.o===st.off)));
 $("#defopts").hidden = st.off!=="def";
 const ds = HB.describe(dd.d), o = ds.o;
 const isFeast = o.type!=="temp";
 const title = isFeast ? (o.type==="octave"? o.name : o.f.name) : (o.name || dd.name);
 $("#dname").textContent = title;
 $("#dgloss").textContent = (isFeast? dd.name+" · " : "") + st.date.toLocaleDateString("en-US",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
 const chips = [`<span class="chip k">${esc(dd.season)}</span>`];
 if(!isFeast && o.xt && RANKS[o.rank]) chips.push(`<span class="chip k">${esc(RANKS[o.rank])}</span>`);
 if(isFeast) chips.push(`<span class="chip k">${esc(o.type==="octave"? "Officium de octava" : o.type==="iii" ? "III lectionum" : RANKS[o.rank]||"")}${o.f&&o.f.translated?" · translatum":""}</span>`);
 ds.mems.forEach(m=>chips.push(`<span class="chip">Memoria: ${esc(m)}</span>`));
 chips.push(`<span class="chip">${dd.laus?"Laus tibi domine":"Alleluya"}</span>`);
 $("#chips").innerHTML = chips.join("");
 const okey = `${dd.d.getFullYear()}-${String(dd.d.getMonth()+1).padStart(2,"0")}-${String(dd.d.getDate()).padStart(2,"0")}`;
 const ot = ORDO27[okey]; const oel = $("#ordo"); oel.hidden = !ot; if(ot) oel.innerHTML = `<b>Ordo 2026–27:</b> ${esc(ot)}`;
 const d = st.date; $("#date").value = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
 $("#hours").innerHTML = HRS.map(h=>`<button role="tab" id="t-${h.id}" aria-selected="${h.id===hr.id}" data-h="${h.id}"><strong>${h.la.replace(/^(Ad|In) /,"")}</strong><span>${h.en} · ${h.tm}</span></button>`).join("");
 const saintOffice = isFeast, f2 = {name:title};
 lombN = 0;
 let res;
 try{ res = st.off==="bvm" ? HB.officeParvum(dd, hr.id) : st.off==="def" ? HB.officeDefunct(dd, hr.id) : HB.office(dd, hr.id); } catch(e){ console.error(e); res = {items:[{k:"hole",la:"Error in assembling this hour: "+e.message}], used:[]}; }
 const fo = $("#folio");
 PG_GROUPS=[[]]; PG_HEADS=[hr.la]; WHY_RES=res; WHY_HOUR=hr.id; LIANG_USED = (res.used||[]).slice();
 const body = res.items.map(it=>{
  if(it.k==="h"){ PG_GROUPS.push([]); PG_HEADS.push(it.la||""); const gi=PG_GROUPS.length-1; return itemHTML(it).replace(/<\/div>$/, pgBtn(gi)+"</div>"); }
  if(it.k==="tx" && it.lab==="Oratio" && !/memori|oratio/i.test(PG_HEADS[PG_HEADS.length-1]||"")){ PG_GROUPS.push([it]); PG_HEADS.push("Oratio"); const gi=PG_GROUPS.length-1; return itemHTML(it).replace('<span class="lbl blk">Oratio</span>', '<span class="lbl blk">Oratio'+pgBtn(gi)+'</span>'); }
  PG_GROUPS[PG_GROUPS.length-1].push(it); return itemHTML(it); }).join("");
 fo.className = "folio" + (st.en?"":" solo") + (st.rub?"":" norub") + (st.big?" big":"");
 fo.innerHTML = `<div class="rhead"><span>${st.off==="bvm"?"Officium Beate Marie":st.off==="def"?"Officium Mortuorum":"Breviarium Fratrum Predicatorum"} · ${esc(hr.la)}</span><span>${esc(dd.season)}</span></div>
  <div class="hourtitle"><h2>${esc(hr.la)}</h2><p>${esc(st.off==="bvm" ? "Officium Beate Virginis cotidianum" : st.off==="def" ? "Officium Defunctorum" : title)}</p>${pgBtn(0)}</div>
  ${body}
  ${st.en? '<p class="ennote">English: psalms, canticles and other scripture from the Douay-Rheims Bible (Challoner revision); antiphons, responsories and prayers not found there from the English of a bilingual Breviarium Romanum where the wording agrees; the rest (hymns, sermons, legends, prayers peculiar to Humbert) translated in the same manner. All fixed in the page, not generated while reading.</p>' : ""}
  <div class="fontes"><b>Fontes:</b> ${res.used.map(esc).join(" · ")}</div>
  <div class="folno">· ${HRS.indexOf(hr)+1} ·</div>`;
 $("#status").textContent = res.items.some(i=>i.k==="hole") ? "Some parts not found in Humbert for this day (dashed boxes)" : "Assembled from Humbert's text";
 fo.querySelectorAll(".whybtn").forEach(b=>{ if(!hasWhy(+b.dataset.g)) b.remove(); });
 fo.querySelectorAll(".pgbtn").forEach(b=>{ const g=PG_GROUPS[+b.dataset.g]||[]; if(!g.some(it=>itemQueries(it).length)) b.remove(); });
 const t = document.getElementById("t-"+hr.id); if(t) t.scrollIntoView({block:"nearest",inline:"nearest"});
 TRSRC.size>4000 && TRSRC.clear();
 renderedOnce = true;
}
let renderedOnce = false;
function autoHour(){ const n=new Date(), h=n.getHours()+n.getMinutes()/60; return h<4.5?"matutinum":h<6.5?"laudes":h<8.5?"prima":h<11?"tertia":h<14?"sexta":h<16?"nona":h<19.5?"vesperae":"completorium"; }

const MONTHS=["Ianuarius","Februarius","Martius","Aprilis","Maius","Iunius","Iulius","Augustus","September","October","November","December"];
function renderCal(){
 const y = st.date.getFullYear(), K = HB.KAL(); let h="";
 for(let m=0;m<12;m++){
  const rows = Object.keys(K).filter(k=>+k.slice(0,2)===m+1).sort().map(k=>{ const dd=+k.slice(3), e=K[k]; return `<li class="${/Dup|Semid/.test(e.f)?"dup":""}"><b>${dd}</b><button data-d="${y}-${m+1}-${dd}"><span>${esc(e.f)}</span>${e.x?` <i style="color:var(--soft)">${esc(e.x)}</i>`:""}</button></li>`; }).join("");
  h += `<div class="month"><h3>${MONTHS[m]}</h3><ol>${rows}</ol></div>`;
 }
 $("#cal").innerHTML = h;
}
function route(){
 const v=(location.hash||"#officium").slice(1), view=["officium","calendarium","notae"].includes(v)?v:"officium";
 ["officium","calendarium","notae"].forEach(x=>{ $("#v-"+x).hidden = x!==view; });
 document.querySelectorAll("nav.views a").forEach(a=>{ if(a.dataset.v===view) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); });
 if(view==="calendarium") renderCal();
}
const setDate = d => { st.date = O.mk(d.getFullYear(), d.getMonth()+1, d.getDate()); render(); };
$("#prev").addEventListener("click",()=>setDate(O.add(st.date,-1)));
$("#next").addEventListener("click",()=>setDate(O.add(st.date,1)));
$("#today").addEventListener("click",()=>{ st.hour=autoHour(); setDate(new Date()); });
$("#date").addEventListener("change",e=>{ const [y,m,dd]=e.target.value.split("-").map(Number); if(y) setDate(O.mk(y,m,dd)); });
$("#hours").addEventListener("click",e=>{ const b=e.target.closest("button[data-h]"); if(b){ st.hour=b.dataset.h; render(); window.scrollTo({top:0,behavior:"smooth"}); } });
$("#hours").addEventListener("keydown",e=>{ if(e.key!=="ArrowRight"&&e.key!=="ArrowLeft") return; const L=[...document.querySelectorAll("#hours button")].map(b=>b.dataset.h); const i=L.indexOf(st.hour); const n={id:L[(i+(e.key==="ArrowRight"?1:L.length-1))%L.length]}; st.hour=n.id; render(); document.getElementById("t-"+n.id).focus(); });
$("#cal").addEventListener("click",e=>{ const b=e.target.closest("button[data-d]"); if(!b) return; const [y,m,d]=b.dataset.d.split("-").map(Number); st.date=O.mk(y,m,d); st.hour="laudes"; location.hash="#officium"; render(); });
[["#o-en","en"],["#o-rub","rub"],["#o-big","big"]].forEach(([s,k])=>{ const el=$(s); if(!el) return; el.checked=!!st[k]; el.addEventListener("change",()=>{ st[k]=el.checked; save(); applyOpts(); render(); }); });
const applyOpts = () => { HB.setDefunct({lect:st.lect, pro:st.pro}); HB.setChurch({ded:st.ded, pat:st.pat}); };
$("#offs").addEventListener("click",e=>{ const b=e.target.closest("button[data-o]"); if(!b) return; st.off=b.dataset.o; save(); render(); });
[["#d-lect","lect"],["#d-pro","pro"]].forEach(([sel,k])=>{ const el=$(sel); if(!el) return; el.value=st[k]; el.addEventListener("change",()=>{ st[k]=el.value; save(); applyOpts(); render(); }); });
[["#o-ded","ded"],["#o-pat","pat"]].forEach(([sel,k])=>{ const el=$(sel); if(!el) return; el.value = st[k]||""; el.addEventListener("change",()=>{ const v=el.value.trim(); if(v && !/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)){ el.setCustomValidity("MM-DD"); el.reportValidity(); return; } el.setCustomValidity(""); st[k]=v; save(); applyOpts(); render(); }); });
let ORDO27 = {};
window.addEventListener("hashchange", route);
st.date = O.mk(new Date().getFullYear(), new Date().getMonth()+1, new Date().getDate());
st.hour = autoHour();
$("#folio").innerHTML = `<p class="rub">Legitur breviarium… (loading Humbert's text)</p>`;
HB.load().then(()=>Promise.all([fetch("psalterium_en.json").then(r=>r.ok?r.json():{}).catch(()=>({})), fetch("ordo2027.json").then(r=>r.ok?r.json():{}).catch(()=>({})), ...[1,2,3,4].map(i=>fetch(`en${i}.json`).then(r=>r.ok?r.json():{}).catch(()=>({})))])).then(([en,od,...ens])=>{ PSEN = en||{}; ORDO27 = od||{}; ens.forEach(x=>Object.assign(EN, x||{})); applyOpts(); render(); route(); }).catch(e=>{ $("#folio").innerHTML = `<div class="hole">The breviary data could not be loaded (${esc(e.message)}).</div>`; });
// ---- build-time hook: collects every Latin text that has an English cell (used to build en.json) ----
window.HUMBERT_COLLECT = function(dateStr, off, hour){
 const [y,m,d] = dateStr.split("-").map(Number); const dd = window.ORDO.day(new Date(y,m-1,d,12));
 const res = off==="bvm" ? HB.officeParvum(dd, hour) : off==="def" ? HB.officeDefunct(dd, hour) : HB.office(dd, hour);
 TRSRC.clear(); LABMISS.clear(); res.items.forEach(it=>{ try{ itemHTML(it); }catch(e){} });
 return [...TRSRC.entries()].concat([...LABMISS].map(l=>["LAB:"+l, l]));
};
}
