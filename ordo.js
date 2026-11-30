// Ordo: calendar engine and office texts (non-psalm). Kept separate from the psalter data.
window.ORDO = (function(){
const DAY = 864e5;
const mk = (y,m,d) => new Date(y,m-1,d);
const add = (d,n) => new Date(d.getFullYear(), d.getMonth(), d.getDate()+n);
const diff = (a,b) => Math.round((a - b)/DAY);
const same = (a,b) => diff(a,b)===0;
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return mk(y,mo,da)}
function adv1(y){const x=mk(y,12,25),w=x.getDay();return add(x,-(w===0?7:w)-21)}
const ORD=["","prima","secunda","tercia","quarta","quinta","sexta","septima","octava","nona","decima"];
function rom(n){const t=[[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];let s="";for(const[v,r]of t)while(n>=v){s+=r;n-=v}return s}
const FER=["Dominica","Feria secunda","Feria tercia","Feria quarta","Feria quinta","Feria sexta","Sabbato"];
const FEN=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const SEASON={adv:"Tempus Adventus",nat:"Tempus Nativitatis",epi:"Octava Epiphanie",pepi:"Post Epiphaniam",sept:"Tempus Septuagesime",quad:"Tempus Quadragesime",pass:"Tempus Passionis",pasc:"Tempus Paschale",asc:"Tempus Ascensionis",pent:"Octava Pentecostes",ptri:"Post Trinitatem"};
const SEN={adv:"Advent",nat:"Christmastide",epi:"Octave of the Epiphany",pepi:"After Epiphany",sept:"Septuagesima",quad:"Lent",pass:"Passiontide",pasc:"Eastertide",asc:"Ascensiontide",pent:"Octave of Pentecost",ptri:"After Trinity"};

// Sanctorale: selection only, medieval spelling; dup = higher rank. To be checked against the 1256 calendar.
const SANCT={
"01-01":["In Circumcisione Domini","Circumcision of the Lord",1],"01-06":["In Epiphania Domini","Epiphany",1],"01-20":["Ss. Fabiani et Sebastiani","Ss Fabian and Sebastian"],"01-21":["S. Agnetis virginis","St Agnes"],"01-25":["Conversio s. Pauli","Conversion of St Paul",1],
"02-02":["In Purificatione b. Marie","Purification of Our Lady",1],"02-05":["S. Agathe virginis","St Agatha"],"02-22":["Cathedra s. Petri","Chair of St Peter",1],"02-24":["S. Mathie apostoli","St Matthias",1],
"03-12":["S. Gregorii pape","St Gregory the Great",1],"03-21":["S. Benedicti abbatis","St Benedict"],"03-25":["In Annuntiatione b. Marie","Annunciation",1],
"04-25":["S. Marci evangeliste","St Mark",1],"04-29":["S. Petri martyris","St Peter Martyr",1],
"05-01":["Ss. Philippi et Jacobi","Ss Philip and James",1],"05-03":["Inventio s. Crucis","Finding of the Holy Cross",1],"05-24":["Translatio s. Dominici","Translation of St Dominic",1],
"06-24":["Nativitas s. Johannis Baptiste","Birth of St John the Baptist",1],"06-29":["Ss. Petri et Pauli","Ss Peter and Paul",1],"06-30":["Commemoratio s. Pauli","Commemoration of St Paul"],
"07-22":["S. Marie Magdalene","St Mary Magdalene",1],"07-25":["S. Jacobi apostoli","St James",1],
"08-05":["S. Dominici patris nostri","Our Holy Father St Dominic",1],"08-06":["Ss. Sixti, Felicissimi et Agapiti","Ss Sixtus, Felicissimus and Agapitus"],"08-10":["S. Laurentii martyris","St Laurence",1],"08-15":["In Assumptione b. Marie","Assumption of Our Lady",1],"08-24":["S. Bartholomei apostoli","St Bartholomew",1],"08-28":["S. Augustini episcopi","St Augustine",1],"08-29":["Decollatio s. Johannis Baptiste","Beheading of St John the Baptist"],
"09-08":["In Nativitate b. Marie","Birth of Our Lady",1],"09-14":["Exaltatio s. Crucis","Exaltation of the Holy Cross",1],"09-21":["S. Mathei apostoli","St Matthew",1],"09-29":["S. Michaelis archangeli","St Michael",1],"09-30":["S. Jeronimi","St Jerome",1],
"10-18":["S. Luce evangeliste","St Luke",1],"10-28":["Ss. Symonis et Jude","Ss Simon and Jude",1],
"11-01":["Festum omnium Sanctorum","All Saints",1],"11-02":["Commemoratio omnium fidelium defunctorum","All Souls"],"11-11":["S. Martini episcopi","St Martin",1],"11-22":["S. Cecilie virginis","St Cecilia"],"11-23":["S. Clementis pape","St Clement"],"11-25":["S. Katherine virginis","St Catherine",1],"11-30":["S. Andree apostoli","St Andrew",1],
"12-06":["S. Nicholai episcopi","St Nicholas",1],"12-13":["S. Lucie virginis","St Lucy"],"12-21":["S. Thome apostoli","St Thomas the Apostle",1],"12-25":["In Nativitate Domini","Christmas",1],"12-26":["S. Stephani prothomartyris","St Stephen",1],"12-27":["S. Johannis apostoli","St John the Evangelist",1],"12-28":["Ss. Innocentium","Holy Innocents",1],"12-29":["S. Thome Cantuariensis","St Thomas of Canterbury"]
};
const key = d => String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");

function day(d){
 d = mk(d.getFullYear(), d.getMonth()+1, d.getDate());
 const y=d.getFullYear(), dow=d.getDay(), E=easter(y), A=adv1(y);
 const sept=add(E,-63), ash=add(E,-46), lent1=add(E,-42), pas=add(E,-14), palm=add(E,-7), asc=add(E,39), pent=add(E,49), trin=add(E,56);
 let s, name, gloss, wk=0;
 const fer=FER[dow], fen=FEN[dow];
 const md = d.getMonth()*100 + d.getDate(); // Jan=0
 if (d>=A && md<1125) { s="adv"; wk=Math.floor(diff(d,A)/7)+1; name = dow? `${fer} · hebdomada ${ORD[wk]} Adventus` : `Dominica ${ORD[wk]} Adventus`; gloss = dow? `${fen} in the ${["","first","second","third","fourth"][wk]} week of Advent` : `${["","First","Second","Third","Fourth"][wk]} Sunday of Advent`; }
 else if (md>=1125 || md<=5) { s="nat"; name = dow? `${fer} infra tempus Nativitatis`:"Dominica infra octavam Nativitatis"; gloss = dow? `${fen} in Christmastide`:"Sunday within the Octave of Christmas"; if(md===1125){name="In Nativitate Domini";gloss="Christmas Day"} }
 else if (md<=13) { s="epi"; name = dow? `${fer} infra octavam Epiphanie`:"Dominica infra octavam Epiphanie"; gloss = dow? `${fen} within the Octave of the Epiphany`:"Sunday within the Octave of the Epiphany"; }
 else if (d<sept) { s="pepi"; const e6=mk(y,1,13); const firstSun=add(e6, (7-e6.getDay())%7 || 7); wk=Math.floor(diff(d,firstSun)/7)+2; name = dow? `${fer} · hebdomada ${rom(wk)} post Epiphaniam` : `Dominica ${rom(wk)} post Epiphaniam`; gloss = dow? `${fen}, week ${wk} after Epiphany` : `Sunday ${wk} after Epiphany`; }
 else if (d<ash) { s="sept"; wk=Math.floor(diff(d,sept)/7); const n=["Septuagesima","Sexagesima","Quinquagesima"][wk]; name = dow? `${fer} post Dominicam in ${n}` : `Dominica in ${n}`; gloss = dow? `${fen} after ${n} Sunday` : `${n} Sunday`; }
 else if (d<pas) { s="quad"; if(d<lent1){ name = diff(d,ash)===0? "Feria quarta in capite jejunii" : `${fer} post Cineres`; gloss = diff(d,ash)===0? "Ash Wednesday":`${fen} after Ash Wednesday`; } else { wk=Math.floor(diff(d,lent1)/7)+1; name = dow? `${fer} · hebdomada ${ORD[wk]} Quadragesime` : `Dominica ${ORD[wk]} in Quadragesima`; gloss = dow? `${fen} in the ${["","first","second","third","fourth"][wk]} week of Lent` : `${["","First","Second","Third","Fourth"][wk]} Sunday of Lent`; } }
 else if (d<E) { s="pass"; const k=diff(d,pas); if(k===0){name="Dominica in Passione Domini";gloss="Passion Sunday"} else if(k===7){name="Dominica in Ramis Palmarum";gloss="Palm Sunday"} else if(k===11){name="Feria quinta in Cena Domini";gloss="Maundy Thursday"} else if(k===12){name="Feria sexta in Parasceve";gloss="Good Friday"} else if(k===13){name="Sabbato sancto";gloss="Holy Saturday"} else {name=`${fer} ${k<7?"post Dominicam in Passione":"majoris hebdomade"}`;gloss=`${fen} ${k<7?"in Passion week":"of Holy Week"}`} }
 else if (d<asc) { s="pasc"; const k=diff(d,E); wk=Math.floor(k/7); if(k===0){name="In die sancto Pasche";gloss="Easter Day"} else if(k<7){name=`${fer} infra octavam Pasche`;gloss=`Easter ${fen}`} else if(k===7){name="Dominica in octava Pasche";gloss="Low Sunday"} else {name = dow? `${fer} · hebdomada ${rom(wk)} post Pascha` : `Dominica ${rom(wk)} post Pascha`; gloss = dow? `${fen}, week ${wk} after Easter` : `Sunday ${wk} after Easter`;} }
 else if (d<pent) { s="asc"; name = same(d,asc)?"In Ascensione Domini": (dow? `${fer} post Ascensionem`:"Dominica infra octavam Ascensionis"); gloss = same(d,asc)?"Ascension Day":(dow?`${fen} after the Ascension`:"Sunday after the Ascension"); }
 else if (d<trin) { s="pent"; name = same(d,pent)?"In die sancto Pentecostes":`${fer} infra octavam Pentecostes`; gloss = same(d,pent)?"Whitsunday":`${fen} in Whitsun week`; }
 else { s="ptri"; wk=Math.floor(diff(d,trin)/7); if(same(d,trin)){name="In festo sancte Trinitatis";gloss="Trinity Sunday"} else {name = dow? `${fer} · hebdomada ${rom(wk)} post Trinitatem` : `Dominica ${rom(wk)} post Trinitatem`; gloss = dow? `${fen}, week ${wk} after Trinity` : `Sunday ${wk} after Trinity`;} }
 const f = SANCT[key(d)];
 const paschal = d>=E && d<trin;
 const laus = d>=sept && d<add(E,-3);
 const ordinary = ["pepi","sept","ptri"].includes(s);
 const lastWeek = s==="ptri" && diff(A,d)<=7 && d<A;
 return {d,y,dow,s,wk,name,gloss,season:SEASON[s],seasonEn:SEN[s],feast:f?{la:f[0],en:f[1],dup:!!f[2]}:null,paschal,laus,ordinary,lastWeek,E,A,
   nuncKey: nunc(d,s,E), eveOfChristmas: md===1124};
}
function nunc(d,s,E){
 const k=diff(d,E), md=d.getMonth()*100+d.getDate();
 if(s==="adv") return md===1124?"impleti":"veni";
 if(s==="nat") return "verbum"; if(s==="epi") return "saba";
 if(s==="quad"||s==="pass"){ if(k>=-43&&k<-29) return "orex"; if(k>=-29&&k<-15) return "media"; if(k>=-15) return "vigilate"; return "salva"; }
 if(s==="pasc") return "resurrexit"; if(s==="asc") return "ascendens"; if(s==="pent") return "paraclitus";
 return "salva";
}

// ---------------- Texts ----------------
const T = {};
T.deus = {v:"Deus, in adjutórium meum inténde.", r:"Dómine, ad adjuvándum me festína.", ve:"O God, come to my assistance.", re:"O Lord, make haste to help me."};
T.gloria = "Glória Patri, et Fílio, * et Spirítui Sancto. Sicut erat in princípio, et nunc, et semper, * et in sǽcula sæculórum. Amen.";
T.alleluia = "Allelúia.";
T.laustibi = "Laus tibi, Dómine, Rex ætérnæ glóriæ.";

T.lauds = {
 0:{ant:["Regnávit Dóminus præcínctus fortitúdine, cum decóre virtútum: cujus sedes paráta est in ætérnum.","Sciámus omnes, quia Dóminus ipse est Deus: cui jubilémus, et laudémus nomen ejus in ætérnum.","Benedícam te Dómine in vita mea: ut vídeam virtútem tuam, et glóriam tuam.","Omnis creatúra cœli et terræ benedícat Dóminum: hymnum dicat, et superexáltet eum in sǽcula.","Spíritus omnis laudet Dóminum: quia ipse dixit, et facta sunt ómnia: mandávit, et creáta sunt."],
    ps:[["92"],["99"],["62","66"],["dan3"],["148","149","150"]],
    cap:["Apoc. 7","Benedíctio, et cláritas, et sapiéntia, et gratiárum áctio, honor, et virtus, et fortitúdo Deo nostro in sǽcula sæculórum. Amen.","Blessing and glory and wisdom and thanksgiving, honour and power and strength be to our God for ever and ever. Amen."],
    hymnSept:"Æterne rerum Cónditor, / Noctem diémque qui regis, / Et témporum das témpora, / Ut álleves fastídium. // Præco diéi jam sonat, / Noctis profúndæ pérvigil, / Noctúrna lux viántibus, / A nocte noctem ségregans. // Hoc excitátus lúcifer / Solvit polum calígine: / Hoc omnis errónum cohors / Viam nocéndi déserit. // Hoc nauta vires cólligit, / Pontíque mitéscunt freta: / Hoc ipsa petra Ecclésiæ / Canénte culpam díluit. // Surgámus ergo strénue: / Gallus jacéntes éxcitat, / Et somnoléntos íncrepat, / Gallus negántes árguit. // Gallo canénte spes redit, / Ægris salus refúnditur, / Mucro latrónis cónditur, / Lapsis fides revértitur. // Jesu, labéntes réspice, / Et nos vidéndo córrige: / Si réspicis, labes cadunt, / Fletúque culpa sólvitur. // Tu lux refúlge sénsibus, / Mentísque somnum díscute: / Te nostra vox primum sonet, / Et vota solvámus tibi. // Deo Patri sit glória, / Ejúsque soli Fílio, / Cum Spíritu Paráclito, / Et nunc, et in perpétuum. Amen.",
    hymnTri:"Ecce jam noctis tenuátur umbra, / Lucis auróra rútilans corúscat: / Nísibus totis rogitémus omnes / Cunctipoténtem. // Ut Deus nostri miserátus, omnem / Pellat languórem, tríbuat salútem, / Donet et nobis pietáte Patris / Regna polórum. // Præstet hoc nobis Déitas beáta / Patris, ac Nati, paritérque sancti / Spíritus, cujus réboat in omni / Glória mundo. Amen.",
    vr:["Dóminus regnávit.","Decórem índuit.","The Lord hath reigned.","He is clothed with beauty."], vrSept:["Dómine, refúgium factus es nobis.","A generatióne et progénie.","Lord, thou hast been our refuge.","From generation to generation."],
    bant:null },
 5:{ant:["Spíritu principáli confírma cor meum Deus.","In veritáte tua exáudi me Dómine.","Illúmina Dómine vultum tuum super nos.","Dómine audívi auditiónem tuam, et tímui.","In tympano et choro, in chordis, et órgano laudáte Deum."],
    ps:[["50"],["142"],["62","66"],["hab3"],["148","149","150"]],
    hymn:"Ætérna cœli glória, / Beáta spes mortálium, / Celsi tonántis Unice, / Castæque proles Vírginis: // Da déxteram surgéntibus, / Exsúrgat et mens sóbria, / Flagránsque in laudem Dei / Grates repéndat débitas. // Ortus refúlget lúcifer, / Sparsámque lucem núntiat, / Cadit calígo nóctium: / Lux sancta nos illúminet. // Manénsque nostris sénsibus / Noctem repéllat sǽculi, / Omníque fine diéi / Purgáta servet péctora. // Quæsíta jam primum fides / Radícet altis sénsibus, / Secúnda spes congáudeat, / Qua major exstat cáritas. // Deo Patri sit glória, / Ejúsque soli Fílio, / Cum Spíritu Paráclito, / Et nunc, et in perpétuum. Amen.",
    bant:"Per víscera misericórdiæ Dei nostri visitávit nos Oriens ex alto." },
 1:{ant:["Miserére mei Deus.","Intéllige clamórem meum Dómine.","Deus Deus meus, ad te de luce vígilo, quia factus es adjútor meus.","Convérsus est furor tuus Dómine, et consolátus es me.","Laudáte Dóminum de cœlis."],ps:[["50"],["5"],["62","66"],["is12"],["148","149","150"]],
    hymn:"Splendor patérnæ glóriæ, / De luce lucem próferens, / Lux lucis, et fons lúminis, / Dies diem illúminans. // Verúsque sol illábere, / Micans nitóre pérpeti: / Jubárque sancti Spíritus / Infúnde nostris sénsibus. // Votis vocémus et Patrem, / Patrem perénnis glóriæ: / Pater poténtis grátiæ, / Culpam reléget lúbricam. // Infórmet actus strénuos, / Dentes retúndat ínvidi: / Casus secúndet ásperos, / Donet geréndi grátiam. // Mentem gubérnet, et regat / Casto fidéli córpore: / Fides calóre férveat, / Fraudis venéna nésciat. // Christúsque nobis sit cibus, / Potúsque noster sit fides: / Læti bibámus sóbriam / Ebrietátem Spíritus. // Lætus dies hic tránseat: / Pudor sit ut dilúculum: / Fides velut merídies: / Crepúsculum mens sciat. // Auróra cursus próvehit: / Auróra totus pródeat, / In Patre totus Fílius, / Et totus in Verbo Pater. // Deo Patri sit glória, / Ejúsque soli Fílio, / Cum Spíritu Paráclito, / Et nunc, et in perpétuum. Amen.",
    bant:"Benedíctus Dóminus Deus Israel."},
 2:{ant:["Secúndum magnam misericórdiam tuam, miserére mei Deus.","Salutáre vultus mei, et Deus meus.","Ad te de luce vígilo Deus, ut vídeam virtútem tuam.","Cunctis diébus vitæ nostræ, salvos nos fac Dómine.","In Ecclésiis laudáte Deum."],ps:[["50"],["42"],["62","66"],["is38"],["148","149","150"]],
    hymn:"Ales diéi núntius / Lucem propínquam præcinit: / Nos excitátor méntium / Jam Christus ad vitam vocat. // Auférte, clamat, léctulos / Ægro sopóre désides: / Castéque, recte, ac sóbrie / Vigiláte, jam sum próximus. // Jesum ciámus vócibus, / Flentes, precántes sóbrie: / Inténta supplicátio / Dormíre cor mundum vetat. // Tu, Christe, somnum díscute, / Tu rumpe noctis víncula, / Tu solve peccátum vetus, / Novúmque lumen íngere. // Deo Patri sit glória, / Ejúsque soli Fílio, / Cum Spíritu Paráclito, / Et nunc, et in perpétuum. Amen.",
    bant:"Eréxit Dóminus cornu salútis nobis, in domo David púeri sui."},
 3:{ant:["Amplius lava me Dómine ab iniquitáte mea.","Te decet hymnus Deus in Sion.","Lábia mea laudábunt te in vita mea, Deus meus.","Dóminus judicábit fines terræ.","Cæli cœlórum laudáte Dóminum."],ps:[["50"],["64"],["62","66"],["1sam2"],["148","149","150"]],
    hymn:"Nox et tenébræ et núbila, / Confúsa mundi et túrbida, / Lux intrat, albéscit polus: / Christus venit: discédite. // Calígo terræ scínditur / Percússa solis spículo, / Rebúsque jam color redit / Vultu niténtis síderis. // Te, Christe, solum nóvimus, / Te mente pura et símplici / Flendo et canéndo quæsumus: / Inténde nostris sénsibus. // Sunt multa fucis íllita, / Quæ luce purgéntur tua: / Tu lux eói síderis, / Vultu seréno illúmina. // Deo Patri sit glória, / Ejúsque soli Fílio, / Cum Spíritu Paráclito, / Et nunc, et in perpétuum. Amen.",
    bant:"Salútem tríbue ex inimícis nostris, et de manu ómnium qui odérunt nos, líbera nos Dómine."},
 4:{ant:["Tibi soli peccávi, Dómine miserére mei.","Dómine refúgium factus es nobis.","In matutínis Dómine meditábor in te: quia factus es adjútor meus.","In ætérnum Dóminus regnábit, et ultra.","In sanctis ejus laudáte Deum."],ps:[["50"],["89"],["62","66"],["ex15"],["148","149","150"]],
    hymn:"Lux ecce surgit áurea, / Pallens fatíscat cæcitas, / Quæ nosmet in præceps diu / Erróre traxit dévio. // Hæc lux serénum cónferat, / Purósque nos præstet sibi: / Nihil loquámur súbdolum, / Volvámus obscúrum nihil. // Sic tota decúrrat dies, / Ne lingua mendax, ne manus, / Oculíve peccent lúbrici, / Ne noxa corpus ínquinet. // Speculátor adstat désuper, / Qui nos diébus ómnibus / Actúsque nostros próspicit / A luce prima in vésperum. // Deo Patri sit glória, / Ejúsque soli Fílio, / Cum Spíritu Paráclito, / Et nunc, et in perpétuum. Amen.",
    bant:"In sanctitáte serviámus Dómino, et liberábit nos ab inimícis nostris."},
 6:{ant:["Benígne fac Dómine in bona voluntáte tua.","Bonum est confitéri Dómino.","Métuant te Dómine omnes fines terræ.","Et in servis suis Dóminus miserébitur.","In cymbalis benesonántibus laudáte Dóminum."],ps:[["50"],["91"],["62","66"],["deut32"],["148","149","150"]],
    hymn:"Auróra jam spargit polum, / Terris dies illábitur, / Lucis resúltat spículum: / Discédat omne lúbricum. // Phantásma noctis décidat, / Mentis reátus súbruat, / Quidquid tenébris hórridum / Nox áttulit culpæ, cadat. // Et mane illud últimum, / Quod præstolámur cérnui, / In lucem nobis éffluat, / Dum hoc canóre cóncrepat. // Deo Patri sit glória, / Ejúsque soli Fílio, / Cum Spíritu Paráclito, / Et nunc, et in perpétuum. Amen.",
    bant:"In viam pacis dírige nos Dómine."}
};
const VDOX = "Præsta, Pater piíssime, / Patríque compar Unice, / Cum Spíritu Paráclito / Regnans per omne sǽculum. Amen.";
T.vesp = {
 0:{ant:["Dixit Dóminus Dómino meo: Sede a dextris meis.","Fidélia ómnia mandáta ejus: confirmáta in sǽculum sǽculi.","In mandátis ejus volet nimis.","Sit nomen Dómini benedíctum in sǽcula.","Nos qui vívimus benedícimus Dómino."],ps:["109","110","111","112","113"],
    cap:["2 Thess. 3","Dóminus autem dírigat corda vestra in caritáte Dei, et patiéntia Christi.","And the Lord direct your hearts in the charity of God, and the patience of Christ."],
    hymn:"Lucis Creátor óptime, / Lucem diérum próferens, / Primórdiis lucis novæ / Mundi parans oríginem: // Qui mane junctum vésperi / Diem vocári præcipis: / Tetrum chaos illábitur: / Audi preces cum flétibus. // Ne mens gravátur crímine, / Vitæ dans exsul múnere, / Dum nil perénne cógitat, / Seséque culpis ílligat: // Cœlórum pulset íntimum, / Vitále tollat præmium: / Vitémus omne nóxium, / Purgémus omne péssimum. // "+VDOX,
    vr:["Dirigátur Dómine orátio mea.","Sicut incénsum in conspéctu tuo.","Let my prayer, O Lord, be directed.","As incense in thy sight."], mant:null},
 5:{ant:["In conspéctu Angelórum psallam tibi, Deus meus.","Dómine probásti me, et cognovísti me.","A viro iníquo éripe me Dómine.","Dómine clamávi ad te, exáudi me.","Pórtio mea Dómine sit in terra vivéntium."],ps:["137","138","139","140","141"],
    hymn:"Plasmátor hóminis Deus, / Qui cuncta solus órdinans, / Humum jubes prodúcere / Reptántis, et feræ genus: // Qui magna rerum córpora, / Dictu jubéntis vívida, / Ut sérviant per órdinem / Subdens dedísti hómini: // Repélle a servis tuis / Quidquid per immundítiam / Aut móribus se súggerit, / Aut áctibus se intérserit. // Da gaudiórum præmia, / Da gratiárum múnera: / Dissólve litis víncula, / Adstrínge pacis fœdera. // "+VDOX,
    mant:"Suscépit Deus Israel púerum suum: sicut locútus est ad Abraham, et semen ejus, exaltáre húmiles usque in sǽculum."},
 1:{ant:["Inclinávit Dóminus aurem suam mihi.","Crédidi, propter quod locútus sum.","Laudáte Dóminum omnes Gentes.","Clamávi, et exaudívit me.","Auxílium meum a Dómino."],ps:["114","115","116","119","120"],
    hymn:"Imménse cœli Cónditor, / Qui mixta ne confúnderent / Aquæ fluénta dívidens, / Cœlum dedísti límitem: // Firmans locum cœléstibus, / Simúlque terræ rívulis, / Ut unda flammas témperet, / Terræ solum ne díssipent: // Infúnde nunc piíssime / Donum perénnis grátiæ, / Fraudis novæ ne cásibus / Nos error átterat vetus. // Lucem fides invéniat, / Sic lúminis jubar ferat, / Ut vana cuncta térreat, / Hanc falsa nulla cómprimant. // "+VDOX,
    mant:"Magníficet te semper ánima mea, Deus meus."},
 2:{ant:["In domum Dómini lætántes íbimus.","Qui hábitas in cœlis, miserére nobis.","Adjutórium nostrum in nómine Dómini.","Bénefac Dómine bonis, et rectis corde.","Facti sumus sicut consoláti."],ps:["121","122","123","124","125"],
    hymn:"Telluris ingens Cónditor, / Mundi solum qui éruens, / Pulsis aquæ moléstiis, / Terram dedísti immóbilem: // Ut germen aptum próferens, / Fulvis decóra flóribus, / Fæcúnda fructu sísteret, / Pastúmque gratum rédderet: // Mentis perústæ vúlnera / Munda viróre grátiæ, / Ut facta fletu díluat, / Motúsque pravos átterat: // Jussis tuis obtémperet, / Nullis malis appróximet, / Bonis repléri gáudeat, / Et mortis actum nésciat. // "+VDOX,
    mant:"Exsúltet spíritus meus in Deo salutári meo."},
 3:{ant:["Beátus vir, qui implévit desidérium suum.","Beáti omnes, qui timent Dóminum.","Benedíximus vobis in nómine Dómini.","De profúndis clamávi ad te Dómine.","Speret Israel in Dómino."],ps:["126","127","128","129","130"],
    hymn:"Cœli Deus sanctíssime, / Qui lúcidum centrum poli / Candóre pingis ígneo, / Augens decóro lúmine: // Quarto die qui flámmeam / Solis rotam constítuens, / Lunæ minístras órdinem, / Vagósque cursus síderum: // Ut nóctibus, vel lúmini / Diremptiónis términum, / Primórdiis et ménsium / Signum dares notíssimum: // Illúmina cor hóminum, / Abstérge sordes méntium, / Resólve culpæ vínculum, / Evérte moles críminum. // "+VDOX,
    mant:"Fecit mihi Deus meus magna, qui potens est: et sanctum nomen ejus."},
 4:{ant:["Et omnis mansuetúdinis ejus.","Ecce quam bonum, et quam jucúndum habitáre fratres in unum.","Omnia quæcúmque vóluit, Dóminus fecit.","Quóniam in ætérnum misericórdia ejus.","Hymnum cantáte nobis de cánticis Sion."],ps:["131","132","134","135","136"],
    hymn:"Magnæ Deus poténtiæ, / Qui ex aquis ortum genus / Partim remíttis gúrgiti, / Partim levas in áëra: // Demérsa lymphis ímprimens, / Subvécta cœlis írrigans, / Ut stirpe una pródita / Divérsa rápiant loca: // Largíre cunctis sérvulis, / Quos mundat unda sánguinis, / Nescíre lapsus críminum, / Nec ferre mortis tædium: // Ut culpa nullum déprimat, / Nullum levet jactántia, / Elísa mens ne cóncidat, / Eláta mens ne córruat. // "+VDOX,
    mant:"Depósuit poténtes, sanctos persequéntes: et exaltávit húmiles, Christum confiténtes."},
 6:{ant:["Benedíctus Dóminus Deus meus.","In sǽculum, et in sǽculum sǽculi.","Laudábo Dóminum meum in vita mea.","Deo nostro sit jucúnda laudátio.","Lauda Jerúsalem Dóminum."],ps:["143","144","145","146","147"],
    cap:["2 Cor. 1","Benedíctus Deus, et Pater Dómini nostri Jesu Christi, Pater misericordiárum, et Deus totíus consolatiónis, qui consolátur nos in omni tribulatióne nostra.","Blessed be the God and Father of our Lord Jesus Christ, the Father of mercies and the God of all comfort, who comforteth us in all our tribulation."],
    hymn:"Lux beáta Trínitas, / Et principális Unitas, / Jam sol recédit ígneus: / Infúnde lumen córdibus. // Te mane laudum cármine, / Te deprecémur véspere: / Te nostra supplex glória / Per cuncta laudet sǽcula. // Deo Patri sit glória, / Ejúsque soli Fílio, / Cum Spíritu Paráclito, / Et nunc, et in perpétuum. Amen.",
    vr:["Vespertína orátio adscéndat ad te Dómine.","Et descéndat super nos misericórdia tua.","Let our evening prayer ascend to thee, O Lord.","And let thy mercy descend upon us."], mant:null}
};
T.excita = "Excita, quǽsumus, Dómine, tuórum fidélium voluntátes: ut divíni óperis fructum propénsius exsequéntes, pietátis tuæ remédia majóra percípiant. Per Dóminum.";

T.nunc = {
 veni:"Veni Dómine, visitáre nos in pace, ut lætémur coram te corde perfécto.",
 impleti:"Impléti sunt dies Maríæ, ut páreret fílium suum primogénitum.",
 verbum:"Allelúia: Verbum caro factum est, allelúia: et habitávit in nobis, allelúia, allelúia.",
 saba:"Allelúia: Omnes de Saba vénient, allelúia: aurum et thus deferéntes, allelúia, allelúia.",
 salva:"Salva nos Dómine vigilántes, custódi nos dormiéntes, ut vigilémus cum Christo, et requiescámus in pace.",
 orex:"O Rex glorióse inter sanctos tuos, qui semper es laudábilis, et tamen ineffábilis. Tu in nobis es Dómine, et nomen sanctum tuum invocátum est super nos, ne derelínquas nos Dómine Deus noster: ut in die judícii nos collocáre dignéris inter sanctos, et eléctos tuos, Rex benedícte.",
 media:"Média vita in morte sumus: quem quærimus adjutórem, nisi te Dómine? qui pro peccátis nostris juste irásceris: Sancte Deus, Sancte fortis, Sancte miséricors Salvátor, amáræ morti ne tradas nos.",
 vigilate:"Vigiláte, et oráte in hac nocte, ut non surrípiat vos cállidus tentátor: Angelus Dómini custódiat vos in hac nocte, et perdúcat vos ad lætítiam matutínam, ante sacrum et sanctum altáre.",
 resurrexit:"Allelúia: Resurréxit Dóminus, allelúia: sicut dixit vobis, allelúia, allelúia.",
 ascendens:"Allelúia: Ascéndens Christus in altum, allelúia: captívam duxit captivitátem, allelúia, allelúia.",
 paraclitus:"Allelúia: Spíritus Paráclitus, allelúia: docébit vos ómnia, allelúia, allelúia."
};
T.nuncEn = {salva:"Save us, O Lord, while we wake, and guard us while we sleep; that we may watch with Christ, and rest in peace.",veni:"Come, O Lord, visit us in peace, that we may rejoice before thee with a perfect heart.",media:"In the midst of life we are in death: whom shall we seek to help us but thee, O Lord?"};

T.teLucis = "Te lucis ante términum, / Rerum Creátor, póscimus, / Ut sólita cleméntia / Sis præsul ad custódiam. // Procul recédant sómnia, / Et nóctium phantásmata, / Hostémque nostrum cómprime, / Ne polluántur córpora. // Præsta, Pater omnípotens, / Per Jesum Christum Dóminum, / Qui tecum in perpétuum / Regnat cum sancto Spíritu. Amen.";
T.christeLux = "Christe, qui lux es et dies, / Noctis tenébras détegis, / Lucísque lumen créderis, / Lumen beátum prædicans. // Precámur, sancte Dómine, / Defénde nos in hac nocte: / Sit nobis in te réquies, / Quiétam noctem tríbue. // Ne gravis somnus írruat, / Nec hostis nos surrípiat, / Nec caro illi cónsentiens / Nos tibi reos státuat. // Oculi somnum cápiant, / Cor ad te semper vígilet: / Déxtera tua prótegat / Fámulos, qui te díligunt. // Defénsor noster, áspice, / Insidiántes réprime: / Gubérna tuos fámulos, / Quos sánguine mercátus es. // Meménto nostri, Dómine, / In gravi isto córpore: / Qui es defénsor ánimæ, / Adésto nobis, Dómine. // Deo Patri sit glória, / Ejúsque soli Fílio, / Cum Spíritu Paráclito, / Et nunc, et in perpétuum. Amen.";
T.minor = {
 prima:"Jam lucis orto sídere, / Deum precémur súpplices, / Ut in diúrnis áctibus / Nos servet a nocéntibus. // Linguam refrénans témperet, / Ne litis horror ínsonet: / Visum fovéndo cóntegat, / Ne vanitátes háuriat. // Sint pura cordis íntima, / Absístat et vecórdia; / Carnis terat supérbiam / Potus cibíque párcitas. // Ut, cum dies abscésserit, / Noctémque sors redúxerit, / Mundi per abstinéntiam / Ipsi canámus glóriam. // Deo Patri sit glória, / Ejúsque soli Fílio, / Cum Spíritu Paráclito, / Et nunc, et in perpétuum. Amen.",
 tertia:"Nunc, Sancte, nobis, Spíritus, / Unum Patri cum Fílio, / Dignáre promptus íngeri / Nostro refúsus péctori. // Os, lingua, mens, sensus, vigor / Confessiónem pérsonent: / Flamméscat igne cáritas, / Accéndat ardor próximos. // "+VDOX,
 sexta:"Rector potens, verax Deus, / Qui témperas rerum vices, / Splendóre mane ínstruis, / Et ígnibus merídiem: // Exstíngue flammas lítium, / Aufer calórem nóxium, / Confer salútem córporum, / Verámque pacem córdium. // "+VDOX,
 nona:"Rerum Deus tenax vigor, / Immótus in te pérmanens, / Lucis diúrnæ témpora / Successíbus detérminans: // Largíre lumen véspere, / Quo vita nusquam décidat, / Sed prǽmium mortis sacræ / Perénnis instet glória. // "+VDOX
};
T.minorSun = {
 prima:{cap:["1 Tim. 1","Regi sæculórum immortáli et invisíbili, soli Deo honor et glória in sǽcula sæculórum. Amen.","To the King of ages, immortal and invisible, the only God, be honour and glory for ever and ever. Amen."],rb:["Christe, Fili Dei vivi, * miserére nobis.","Qui sedes ad déxteram Patris."],vr:["Exsúrge, Christe, ádjuva nos.","Et líbera nos propter nomen tuum."]},
 tertia:{ps:["118 · Legem pone","118 · Memor esto","118 · Bonitátem fecísti"],cap:["1 Joan. 4","Deus cáritas est: et qui manet in caritáte, in Deo manet, et Deus in eo.","God is charity: and he that abideth in charity abideth in God, and God in him."],rb:["Inclína cor meum, Deus, * in testimónia tua.","Avérte óculos meos, ne vídeant vanitátem: in via tua vivífica me."],vr:["Ego dixi: Dómine, miserére mei.","Sana ánimam meam, quia peccávi tibi."]},
 sexta:{ps:["118 · Defécit","118 · Quómodo diléxi","118 · Iníquos ódio hábui"],cap:["Gal. 6","Alter alteríus ónera portáte, et sic adimplébitis legem Christi.","Bear ye one another's burdens; and so you shall fulfil the law of Christ."],rb:["In ætérnum, Dómine, * pérmanet verbum tuum.","In sǽculum sǽculi véritas tua."],vr:["Dóminus regit me, et nihil mihi déerit.","In loco páscuæ ibi me collocávit."]},
 nona:{ps:["118 · Mirabília","118 · Clamávi","118 · Princípes"],cap:["1 Cor. 6","Empti estis prétio magno. Glorificáte, et portáte Deum in córpore vestro.","You are bought with a great price. Glorify and bear God in your body."],rb:["Clamávi in toto corde meo: * exáudi me, Dómine.","Justificatiónes tuas requíram."],vr:["Ab occúltis meis munda me, Dómine.","Et ab aliénis parce servo tuo."]}
};
T.primeOr = "Dómine Deus omnípotens, qui ad princípium hujus diéi nos perveníre fecísti: tua nos hódie salva virtúte; ut in hac die ad nullum declinémus peccátum, sed semper ad tuam justítiam faciéndam nostra procédant elóquia, dirigántur cogitatiónes et ópera. Per Dóminum.";
T.dirigere = "Dirígere et sanctificáre, régere et gubernáre dignáre, Dómine Deus, Rex cœli et terræ, hódie corda et córpora nostra, sensus, sermónes et actus nostros in lege tua, et in opéribus mandatórum tuórum: ut hic et in ætérnum, te auxiliánte, salvi et líberi esse mereámur, Salvátor mundi. Qui vivis et regnas in sǽcula sæculórum. Amen.";

T.comp = {
 bless:["Noctem quiétam, et finem perféctum concédat nobis Dóminus omnípotens.","May the almighty Lord grant us a quiet night and a perfect end."],
 lect:["1 Pet. 5","Fratres: Sóbrii estóte, et vigiláte: quia adversárius vester diábolus tamquam leo rúgiens círcuit, quærens quem dévoret: cui resístite fortes in fide. Tu autem Dómine miserére nobis.","Brethren: Be sober and watch: because your adversary the devil, as a roaring lion, goeth about seeking whom he may devour; whom resist ye, strong in faith. But thou, O Lord, have mercy on us."],
 conf:["Confíteor Deo omnipoténti, et beátæ Maríæ, et beáto Domínico, et ómnibus Sanctis, et vobis fratres, quia peccávi nimis cogitatióne, locutióne, ópere et omissióne, mea culpa: precor vos oráte pro me.","I confess to almighty God, and to blessed Mary, and to blessed Dominic, and to all the saints, and to you, brethren, that I have sinned exceedingly in thought, word, deed and omission, through my fault: I pray you, pray for me."],
 mis:["Misereátur vestri omnípotens Deus, et dimíttat vobis ómnia peccáta vestra, líberet vos ab omni malo, salvet et confírmet in bono, et ad vitam perdúcat ætérnam.","May almighty God have mercy on you, forgive you all your sins, deliver you from all evil, save and confirm you in good, and bring you to life everlasting."],
 abs:["Absolutiónem et remissiónem ómnium peccatórum vestrórum tríbuat vobis omnípotens et miséricors Dóminus.","May the almighty and merciful Lord grant you absolution and remission of all your sins."],
 cap:["Jer. 14","Tu autem in nobis es Dómine, et nomen sanctum tuum invocátum est super nos: ne derelínquas nos Dómine Deus noster.","But thou, O Lord, art among us, and thy holy name is called upon us: forsake us not, O Lord our God."],
 visita:["Vísita, quǽsumus Dómine, habitatiónem istam, et omnes insídias inimíci ab ea longe repélle: Angeli tui sancti hábitent in ea, qui nos in pace custódiant, et benedíctio tua sit super nos semper. Per Dóminum.","Visit, we beseech thee, O Lord, this dwelling, and drive far from it all snares of the enemy: let thy holy angels dwell herein to keep us in peace, and may thy blessing be always upon us. Through our Lord."],
 benedictio:["Benedíctio Dei omnipoténtis, Patris, et Fílii, et Spíritus Sancti, descéndat super nos, et máneat semper.","May the blessing of almighty God, the Father, the Son and the Holy Ghost, come down upon us and remain for ever."],
 salve:["Salve Regína misericórdiæ, vita, dulcédo, et spes nostra, salve. Ad te clamámus, éxsules fílii Hevæ. Ad te suspirámus, geméntes et flentes in hac lacrimárum valle. Eia ergo, advocáta nostra, illos tuos misericórdes óculos ad nos convérte. Et Jesum, benedíctum fructum ventris tui, nobis post hoc exsílium osténde. O clemens, O pia, O dulcis María.","Hail, Queen of mercy, our life, our sweetness and our hope, hail. To thee do we cry, exiled children of Eve; to thee do we sigh, mourning and weeping in this valley of tears. Turn then, our advocate, those merciful eyes of thine towards us, and after this exile show us Jesus, the blessed fruit of thy womb. O clement, O loving, O sweet Mary."],
 salveOr:["Omnípotens sempitérne Deus, qui gloriósæ Vírginis Matris Maríæ corpus et ánimam, ut dignum Fílii tui habitáculum éffici mererétur, Spíritu Sancto cooperánte, præparásti: da, ut cujus commemoratióne lætámur, ejus pia intercessióne ab instántibus malis, et a morte perpétua liberémur. Per eúmdem Christum Dóminum nostrum.","Almighty everlasting God, who by the co-operation of the Holy Ghost didst prepare the body and soul of the glorious Virgin Mother Mary to become a worthy dwelling for thy Son: grant that we who rejoice in her memory may by her loving intercession be delivered from present evils and from everlasting death. Through the same Christ our Lord."],
 lumen:["O lumen Ecclésiæ, doctor veritátis, rosa patiéntiæ, ebur castitátis, aquam sapiéntiæ propinásti gratis: prædicátor grátiæ, nos junge beátis.","O light of the Church, teacher of truth, rose of patience, ivory of chastity, freely thou gavest the water of wisdom: preacher of grace, unite us with the blessed."],
 lumenOr:["Concéde, quǽsumus, omnípotens Deus: ut qui peccatórum nostrórum póndere prémimur, beáti Domínici confessóris tui patris nostri patrocínio sublevémur. Per Christum Dóminum nostrum.","Grant, we beseech thee, almighty God, that we who are weighed down by the burden of our sins may be raised up by the patronage of blessed Dominic, thy confessor, our father. Through Christ our Lord."]
};
T.preces = "Kýrie, eléison. Christe, eléison. Kýrie, eléison. Pater noster. ℣. Et ne nos indúcas in tentatiónem. ℟. Sed líbera nos a malo. ℣. In pace in idípsum. ℟. Dórmiam et requiéscam. Credo in Deum… ℣. Carnis resurrectiónem. ℟. Vitam ætérnam. Amen. ℣. Benedicámus Patrem, et Fílium, cum Sancto Spíritu. ℟. Laudémus, et superexaltémus eum in sǽcula. ℣. Benedíctus es Dómine in firmaménto cœli. ℟. Et laudábilis, et gloriósus, et superexaltátus in sǽcula. ℣. Dignáre Dómine nocte ista. ℟. Sine peccáto nos custodíre. ℣. Miserére nostri Dómine. ℟. Miserére nostri. ℣. Fiat misericórdia tua Dómine super nos. ℟. Quemadmódum sperávimus in te. ℣. Dómine, exáudi oratiónem meam. ℟. Et clamor meus ad te véniat.";

const MATINS = {0:["1","2","3","6","7","8","9","10","11","12","13","14"],1:r(26,37),2:r(38,51,[42,50]),3:r(52,67,[53,62,64,66]),4:r(68,79),5:r(80,96,[89,90,91,92,94]),6:r(97,108,[99])};
function r(a,b,skip=[]){const o=[];for(let i=a;i<=b;i++)if(!skip.includes(i))o.push(String(i));return o}

return {day, T, MATINS, SANCT, add, mk, key};
})();
