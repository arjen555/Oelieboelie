// Oelieboelie – gedeelde code van spel en editor
// =====================================================================
// OBJECTEN: kant-en-klare stukken die je in de editor in een level zet
// (v1.61) Dit bestand wordt door het spel (index.html) én de editor (editor.html) gebruikt.
// Een nieuw object of decor hoeft dus maar op één plek: hier. (In de editor daarnaast nog
// in het objectenmenu OBJ_MENU en in labelVan.)
// =====================================================================
// In het levelbestand staat een object als { soort, maat, stand, richting, x, y } (decor soms ook met schaal, zie kanSchalen).
// x en y = de linkerbovenhoek, in blokjes. Ter vergelijking: een oelieboelie is 6 blokjes hoog.
const OBJ_LENGTES = { kort: 8, middel: 16, lang: 24 };   // balk en plank
function objectMaat(o){   // breedte (b) en hoogte (h) in blokjes
  if(o.soort === 'schuin') return { b: o.b, h: o.h };   // een gekantelde balk (ontstaat alleen in het spel, door Bomby)
  if(o.soort === 'vlak') return { b: o.b, h: o.h };   // (v3.98) een steile helling van blokjes (geen echt object, zie HELLINGEN)
  if(o.soort === 'glashelling') return { b: o.n, h: o.n };   // (v3.81) een schuine glazen kant (geen echt object, zie glasHelling in het spel)
  const sm = spulMaat(o); if(sm) return o.schaal ? geschaaldeMaat(o, sm) : sm;   // (v4.23)
  if(o.soort === 'boog')      return o.maat === 'groot' ? { b:25, h:20 } : { b:15, h:12 };
  if(o.soort === 'helling')   return o.maat === 'steil' ? { b:6, h:12 } : { b:16, h:8 };
  if(o.soort === 'balk'){ const l = OBJ_LENGTES[o.maat] || 16; return o.stand === 'verticaal' ? { b:2, h:l } : { b:l, h:2 }; }
  if(o.soort === 'plank')     return { b: OBJ_LENGTES[o.maat] || 16, h:1 };
  if(o.soort === 'parachute') return { b:4, h:5 };
  if(o.soort === 'drukplaat') return { b:4, h:1 };   // (v1.71) ontstekingsmechanisme: platte plaat op de grond
  return { b:1, h:1 };
}
// de parachute is geen bouwvorm: je loopt erdoorheen. Van de spullen is alleen de kist vast (je staat erop);
// boom, put, hond en cactus werken met een eigen stuk waar de o's tegenaan lopen, en decor doet niets.
const objectIsVast = o => o.soort !== 'parachute' && o.soort !== 'drukplaat' && !isDecor(o) && (!isDing(o) || o.soort === 'kist' || !!STEVIG[o.soort]);
// De vorm van een object, in spelpixels. Deze vorm wordt getekend, en in het spel bepaalt hij ook
// welke blokjes 'vast' worden (een blokje telt mee als zijn midden binnen de vorm valt).
function objectPad(o){
  const m = objectMaat(o), x = o.x*BLOK, y = o.y*BLOK, b = m.b*BLOK, h = m.h*BLOK, p = new Path2D();
  if(o.soort === 'boog'){
    // vorm zoals Arjens tekening (boog.png): de opening is 52% van de breedte, met rechte zijkanten
    // tot halverwege de hoogte en daarboven een halve ellips
    const onder = y + h, hoek = 0.06*b, ox = x + 0.231*b, ob = 0.526*b, r = ob/2, ry = 0.25*h, recht = 0.5*h;
    p.moveTo(x, onder); p.lineTo(x, y + hoek); p.quadraticCurveTo(x, y, x + hoek, y);
    p.lineTo(x + b - hoek, y); p.quadraticCurveTo(x + b, y, x + b, y + hoek); p.lineTo(x + b, onder);
    p.lineTo(ox + ob, onder); p.lineTo(ox + ob, onder - recht);
    p.ellipse(ox + r, onder - recht, r, ry, 0, 0, Math.PI, true);
    p.lineTo(ox, onder); p.closePath();
  } else if(o.soort === 'helling'){
    // richting 1 = loopt omhoog naar rechts, -1 = omhoog naar links
    p.moveTo(x, y + h); p.lineTo(x + b, y + h);
    if(o.richting === -1) p.lineTo(x, y); else p.lineTo(x + b, y);
    p.closePath();
  } else if(o.soort === 'schuin'){
    o.hoeken.forEach(([hx, hy], i) => i ? p.lineTo(hx, hy) : p.moveTo(hx, hy)); p.closePath();
  } else if(o.soort === 'parachute' || o.soort === 'drukplaat' || isDing(o) || isDecor(o)){
    p.rect(x, y, b, h);
  } else {
    const r = Math.min(2.5, h/3, b/3);   // balk en plank: rechthoek met zachte hoekjes
    p.moveTo(x + r, y); p.lineTo(x + b - r, y); p.quadraticCurveTo(x + b, y, x + b, y + r);
    p.lineTo(x + b, y + h - r); p.quadraticCurveTo(x + b, y + h, x + b - r, y + h);
    p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r);
    p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y); p.closePath();
  }
  return p;
}
// De hoogte (y) van het schuine vlak van een helling, op plek x (in spelpixels)
function hellingOppervlak(o, x){
  if(o.soort === 'schuin'){   // gekantelde balk: de bovenkant is een schuine lijn
    const [a, b] = o.boven, f = Math.max(0, Math.min(1, (x - a[0])/Math.max(1, b[0] - a[0])));
    return a[1] + (b[1] - a[1])*f;
  }
  const m = objectMaat(o), x0 = o.x*BLOK, b = m.b*BLOK, onder = (o.y + m.h)*BLOK;
  let f = Math.max(0, Math.min(1, (x - x0)/b));
  if(o.richting === -1) f = 1 - f;
  return onder - f*m.h*BLOK;
}
// ---- Tekenen ----
// Arjens tekeningen (getekend met ChatGPT, bijgesneden en verkleind). Zolang een plaatje nog niet
// geladen is, tekenen we een nette grijze vorm.
const OBJ_BRON = {"boog": "plaatjes/boog.webp", "balk": "plaatjes/balk.webp", "plank": "plaatjes/plank.webp", "parachute_pakket": "plaatjes/parachute_pakket.webp", "parachute_rugzak": "plaatjes/parachute_rugzak.webp", "parachute_open": "plaatjes/parachute_open.webp"};
Object.assign(OBJ_BRON, {"boom": "plaatjes/boom.webp", "put": "plaatjes/put.webp", "kist": "plaatjes/kist.webp", "hond": "plaatjes/hond.webp?v=2.89", "cactus": "plaatjes/cactus.webp", "leeglopen": "plaatjes/leeglopen.webp", "molenkern": "plaatjes/molenkern.webp", "molenkruis": "plaatjes/molenkruis.webp", "huis": "plaatjes/huis.webp", "struik1": "plaatjes/struik1.webp", "struik2": "plaatjes/struik2.webp", "struik3": "plaatjes/struik3.webp", "lantaarn": "plaatjes/lantaarn.webp", "bank": "plaatjes/bank.webp"});
Object.assign(OBJ_BRON, {"slee": "plaatjes/slee.webp", "metaalkist": "plaatjes/metaalkist.webp", "zeemanskist": "plaatjes/zeemanskist.webp"});   // (v2.7)
// (v2.20) Kisten uit een andere wereld (Images\kistenanderewereld.png): een variant (maat 'buitenaards') van de houten kist
// en van de zeemanskist. Ze gedragen zich daardoor precies hetzelfde (opstapje en stapelen; brug, glijden, Hooky, stuiteren);
// alleen het plaatje is anders. VARIANT_BOVEN: het deel van het plaatje dat boven het vaste blok uitsteekt (antennes en koepel).
Object.assign(OBJ_BRON, {"kist_buitenaards": "plaatjes/kist_buitenaards.webp", "zeemanskist_buitenaards": "plaatjes/zeemanskist_buitenaards.webp"});
const VARIANT_BOVEN = { zeemanskist_buitenaards: 0.18 };
const variantSleutel = o => (o.maat && OBJ_BRON[o.soort + '_' + o.maat]) ? o.soort + '_' + o.maat : null;
Object.assign(OBJ_BRON, {"boeken": "plaatjes/boeken.webp", "blokken": "plaatjes/blokken.webp", "stronk": "plaatjes/stronk.webp", "ton": "plaatjes/ton.webp", "cadeau": "plaatjes/cadeau.webp", "theepot": "plaatjes/theepot.webp"});
Object.assign(OBJ_BRON, {"boom_spar": "plaatjes/boom_spar.webp", "boom_appel": "plaatjes/boom_appel.webp", "boom_berk": "plaatjes/boom_berk.webp", "boom_kwal": "plaatjes/boom_kwal.webp", "boom_krul": "plaatjes/boom_krul.webp", "vogelverschrikker": "plaatjes/vogelverschrikker.webp", "wegwijzer": "plaatjes/wegwijzer.webp", "brievenbus": "plaatjes/brievenbus.webp", "vogelhuisje": "plaatjes/vogelhuisje.webp", "kruiwagen": "plaatjes/kruiwagen.webp"});
Object.assign(OBJ_BRON, {"ufo": "plaatjes/ufo.webp", "struisvogel_staan": "plaatjes/struisvogel_staan.webp", "struisvogel_pik": "plaatjes/struisvogel_pik.webp", "struisvogel_kijk": "plaatjes/struisvogel_kijk.webp", "glijbaan": "plaatjes/glijbaan.webp", "molentje_stok": "plaatjes/molentje_stok.webp", "molentje_wiel": "plaatjes/molentje_wiel.webp", "banaan": "plaatjes/banaan.webp"});
Object.assign(OBJ_BRON, {"f1": "plaatjes/f1.webp", "racefiets": "plaatjes/racefiets.webp", "voetbal": "plaatjes/voetbal.webp", "tablet": "plaatjes/tablet.webp", "stoommachine": "plaatjes/stoommachine.webp", "vliegwiel": "plaatjes/vliegwiel.webp"});   // items2.png (v0.99)
Object.assign(OBJ_BRON, {"vlag_land1": "plaatjes/vlag_land1.webp", "vlag_land2": "plaatjes/vlag_land2.webp", "vlag_land3": "plaatjes/vlag_land3.webp", "vlag_wimpel1": "plaatjes/vlag_wimpel1.webp", "vlag_wimpel2": "plaatjes/vlag_wimpel2.webp", "vlag_wimpel3": "plaatjes/vlag_wimpel3.webp"});   // (v4.17) landenvlag en wimpel (vlagland.png, vlagwimpel.png)
Object.assign(OBJ_BRON, {"ridder": "plaatjes/ridder.webp", "koe": "plaatjes/koe.webp", "hart": "plaatjes/hart.webp", "vlag1": "plaatjes/vlag1.webp", "vlag2": "plaatjes/vlag2.webp", "vlag3": "plaatjes/vlag3.webp"});   // items3.png (v1.3)
Object.assign(OBJ_BRON, {"betonmolen": "plaatjes/betonmolen.webp", "bouwvakker": "plaatjes/bouwvakker.webp", "kraan": "plaatjes/kraan.webp", "hangmat": "plaatjes/hangmat.webp", "ruimtemannetje": "plaatjes/ruimtemannetje.webp"});   // items4.png (v1.13)
// ---- Spullen in het landschap (v0.67) ----
// DINGEN: daar reageren de o's op (scherp, met een schaduwplekje op de grond).
// DECOR: achtergrond, de o's lopen erlangs (vervaagd, lichter en blauwiger, en de voet zakt achter de graslijn).
// Een ding is altijd een ding en decor is altijd decor: zo leert de speler het maar één keer.
const SLEE_ZAK = 6;   // (spel v3.42) zo veel spelpixels zakt de slee op sneeuw en ijs weg (een blokje is 8)
const DINGEN = ['boom', 'put', 'kist', 'hond', 'cactus', 'boeken', 'blokken', 'stronk', 'ton', 'cadeau', 'theepot', 'computer', 'slee', 'metaalkist', 'zeemanskist'];   // (v1.76) computer: nu een stevig ding (Arjen); (v2.7) slee, metalen kist en zeemanskist
// Stevige spullen (v0.89, interactief.png): vast blok. Ertegenaan lopen = omdraaien; erop vallen = erop landen, eroverheen lopen en er weer af.
// b x h = het stevige blok in blokjes. boven = het deel van het plaatje dat boven dat blok uitsteekt en alleen getekend wordt
// (hengsel van de ton, knopje van de theepot, strik van het cadeau): daar lopen de o's gewoon langs.
const STEVIG = { boeken: { b:8,  h:7,  boven:0.03 }, blokken: { b:6,  h:6,  boven:0 },    stronk:  { b:12, h:8,  boven:0.04 },
                 ton:    { b:13, h:12, boven:0.10 }, cadeau:  { b:10, h:8,  boven:0.29 }, theepot: { b:9,  h:11, boven:0.16, midden:0.47 },
                 computer: { b:9, h:10, boven:0.02 },
                 // (v2.7) items8.png en item9.png (Arjen): slee en metalen kist 1,5 keer zo hoog als de houten kist (5 blokjes;
                 // je komt erop via een houten kist). De zeemanskist even hoog maar lang (12 breed): valt hij in een kuil
                 // van 12 breed en 5 diep, dan is hij een brug.
                 slee: { b:10, h:5, boven:0.08 }, metaalkist: { b:6, h:5, boven:0.08 }, zeemanskist: { b:12, h:5, boven:0.04 } };   // (v1.76) het hele kastje is vast; alleen de ronde bovenrand steekt een heel klein beetje uit
// (v1.12) theepot: alleen de buik is vast (9 breed); tuit, oor en het rechterstuk van het kopje worden alleen getekend.
// midden = waar het midden van het vaste blok in het plaatje zit (0.47 = net links van het midden van het plaatje)
Object.assign(OBJ_BRON, {"planeetplant": "plaatjes/planeetplant.webp", "raketje": "plaatjes/raketje.webp", "kristal": "plaatjes/kristal.webp"});   // (v1.56) decor voor de vreemde planeet (planeetplant.png, raketje.png, kristal.png)
Object.assign(OBJ_BRON, {"duiveltje": "plaatjes/duiveltje.webp", "zweefmolen": "plaatjes/zweefmolen.webp", "borstbeeld": "plaatjes/borstbeeld.webp", "beestje": "plaatjes/beestje.webp"});   // (v1.74) decor uit items6.png
Object.assign(OBJ_BRON, {"spelcomputer": "plaatjes/spelcomputer.webp", "computer": "plaatjes/computer.webp", "robot": "plaatjes/robot.webp", "bliksem": "plaatjes/bliksem.webp"});   // (v1.75) decor uit items7.png
Object.assign(OBJ_BRON, {"fossiel": "plaatjes/fossiel.webp", "schatkist": "plaatjes/schatkist.webp", "romeinshuis": "plaatjes/romeinshuis.webp", "kroon": "plaatjes/kroon.webp", "kabouterhol": "plaatjes/kabouterhol.webp"});   // (v1.88) onder de grond (itemsondergrond.png)
// (v1.88) ONDERGROND: decor dat vóór de zachte grond getekend wordt, alsof het in de aarde verstopt zit.
// Verder gewoon decor: niet interactief, valt niet, en graven of opblazen verandert er niets aan. De o's lopen er vóór langs.
Object.assign(OBJ_BRON, {"schilderij1": "plaatjes/schilderij1.webp", "schilderij2": "plaatjes/schilderij2.webp", "legelijst": "plaatjes/legelijst.webp", "sfinx": "plaatjes/sfinx.webp", "vitrine": "plaatjes/vitrine.webp", "vitrinestuk": "plaatjes/vitrinestuk.webp", "scooter": "plaatjes/scooter.webp", "kroonstuk": "plaatjes/kroonstuk.webp", "buit": "plaatjes/buit.webp", "bewaker": "plaatjes/bewaker.webp", "camera": "plaatjes/camera.webp", "afzetlint": "plaatjes/afzetlint.webp", "ladderwagen": "plaatjes/ladderwagen.webp"});   // (v3.83) museum en kunstroof (louvre1.png, louvre2.png)
Object.assign(OBJ_BRON, {"athene": "plaatjes/athene.webp", "kariatide": "plaatjes/kariatide.webp", "vaas": "plaatjes/vaas.webp"});   // (v2.55) Grieks decor (grieks.png)
Object.assign(OBJ_BRON, {"flesjes": "plaatjes/flesjes.webp"});   // (v4.14) vijf toverflesjes naast elkaar (flesjes.png)
const ONDERGROND = ['fossiel', 'schatkist', 'romeinshuis', 'kroon', 'kabouterhol'];
// (onderwater, items9.png) haai, tropische vis, kwal en duiker. Achtergrond-objecten die over het water heen getekend
// worden (anders verdwijnen ze achter het donkerblauwe water), met een blauwe onderwaterwaas. Ze deinen zachtjes op
// hun plek: de haai en de vis zwemmen op en neer, de kwal pulseert, de duiker zweeft wat heen en weer.
Object.assign(OBJ_BRON, {"haai": "plaatjes/haai.webp", "tropvis": "plaatjes/tropvis.webp", "kwal": "plaatjes/kwal.webp", "duiker": "plaatjes/duiker.webp"});
Object.assign(OBJ_BRON, {"dolfijn": "plaatjes/dolfijn.webp", "schildpad": "plaatjes/schildpad.webp", "zeewier_groen": "plaatjes/zeewier_groen.webp", "zeewier_geel": "plaatjes/zeewier_geel.webp", "zeewier_rood": "plaatjes/zeewier_rood.webp"});   // item10.png (de paling niet: Arjen)
const ONDERWATER = ['haai', 'tropvis', 'kwal', 'duiker', 'dolfijn', 'schildpad', 'zeewier'];
// zeewier in drie soorten (maat): staat op de bodem en wiegt zachtjes in de stroming
const ZEEWIER = { groen: { b:6, h:12, img:'zeewier_groen' }, geel: { b:6, h:12, img:'zeewier_geel' }, rood: { b:5, h:11, img:'zeewier_rood' } };
const isOnderwater = o => ONDERWATER.includes(o.soort);
const ONDERWATER_WAAS = 'rgb(30,110,200)', ONDERWATER_WAAS_STERK = 0.28;   // blauwig, zoals dingen onder water
const ONDERWATER_DEKKING = 0.9;
const isOndergrond = o => ONDERGROND.includes(o.soort);
const ONDERGROND_WAAS = 'rgb(70,45,25)', ONDERGROND_WAAS_STERK = 0.22;   // een aards waasje: het zit in de grond
const ONDERGROND_DEKKING = 0.92;
const DECOR = ['molen', 'huis', 'struik', 'lantaarn', 'bank', 'vogelverschrikker', 'wegwijzer', 'brievenbus', 'vogelhuisje', 'kruiwagen',
               'ufo', 'struisvogel', 'glijbaan', 'molentje', 'banaan',    // v0.81 (items.png)
               'f1', 'racefiets', 'voetbal', 'tablet', 'stoommachine',    // v0.99 (items2.png)
               'ridder', 'vlag', 'koe', 'hart',                           // v1.3 (items3.png)
               'betonmolen', 'bouwvakker', 'kraan', 'hangmat', 'ruimtemannetje',
               'inboedel',                                                // (v3.7) kamers achter de ramen (inboedel.png, inboedel2.png)
               'planeetplant', 'raketje', 'kristal',                      // v1.56 (vreemde planeet)
               'duiveltje', 'zweefmolen', 'borstbeeld', 'beestje',        // v1.74 (items6.png)
               'spelcomputer', 'robot', 'bliksem',                        // v1.75 (items7.png); de computer is sinds v1.76 een stevig ding
               'athene', 'kariatide', 'vaas',                             // v2.55 (grieks.png)
               'schilderij1', 'schilderij2', 'legelijst', 'sfinx', 'vitrine', 'vitrinestuk', 'scooter', 'kroonstuk', 'buit', 'bewaker', 'camera', 'afzetlint', 'ladderwagen',   // v3.83 (louvre1.png, louvre2.png)
               'flesjes',                                                 // v4.14 (flesjes.png)
               ...ONDERGROND,                                             // v1.88 (itemsondergrond.png)
               ...ONDERWATER,                                             // onder water (items9.png)
               'rook'];   // v1.29: rookpluim (geen plaatje, alleen rook)   // v1.13 (items4.png)
const isDing = o => DINGEN.includes(o.soort), isDecor = o => DECOR.includes(o.soort);

// (spel v3.32 / editor v2.85) Arjen: stevige spullen (kisten, schatkisten...) onder water krijgen een onderwaterlook:
// een blauwe waas over het deel dat onder water zit. Daarvoor wordt het ding één keer met waas getekend en bewaard;
// dat plaatje komt (afgeknipt vanaf de waterlijn) over het gewone ding heen. natOp(x, y) zegt of een blokje nat is.
const NAT_WAAS = 'rgb(30,110,200)', NAT_WAAS_STERK = 0.34, NAT_RAND = 2, NAT_RES = 2;
const natCache = new Map();
function natPlaatje(o){
  const m = objectMaat(o), sleutel = [o.soort, o.maat, o.richting, o.stand, o.variant, o.kleur, m.b, m.h].join('|');
  const oud = natCache.get(sleutel); if(oud) return oud;
  const cv = document.createElement('canvas');
  cv.width = Math.round((m.b + 2*NAT_RAND)*BLOK*NAT_RES); cv.height = Math.round((m.h + 2*NAT_RAND)*BLOK*NAT_RES);
  const g = cv.getContext('2d'); g.setTransform(NAT_RES, 0, 0, NAT_RES, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  tekenObject(g, { ...o, x: NAT_RAND, y: NAT_RAND, trekY: 0, trekZak: 0, trekHoek: 0, schuif: 0 }, 0);
  const klaar = objPlaatje(o.soort) || o.soort === 'kist';   // nog niet geladen? dan straks opnieuw proberen
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = NAT_WAAS_STERK;
  g.fillStyle = NAT_WAAS; g.fillRect(0, 0, cv.width, cv.height);
  const p = { img: cv };
  if(klaar){ natCache.set(sleutel, p); if(typeof opKaart === 'function') opKaart(cv, bm => { p.img = bm; }); }
  return p;
}
function natVanafRij(o, natOp){
  const m = objectMaat(o);
  for(let r = o.y; r < o.y + m.h; r++) for(let c = o.x; c < o.x + m.b; c++) if(natOp(c, r)) return r;
  return null;
}
function tekenNatWaas(c, o, natOp){
  if(!isDing(o) || o.soort === 'hond') return;   // het hondje beweegt (en staat zelden in het water)
  const r = natVanafRij(o, natOp); if(r === null) return;
  const m = objectMaat(o), p = natPlaatje(o);
  c.save(); c.beginPath(); c.rect((o.x - NAT_RAND)*BLOK, r*BLOK, (m.b + 2*NAT_RAND)*BLOK, (o.y + m.h - r + NAT_RAND)*BLOK); c.clip();
  c.drawImage(p.img, (o.x - NAT_RAND)*BLOK, (o.y - NAT_RAND)*BLOK, (m.b + 2*NAT_RAND)*BLOK, (m.h + 2*NAT_RAND)*BLOK);
  c.restore();
}

// (v1.35) kisten mogen op elkaar staan. Het plaatje van een kist steekt een blokje boven zijn vaste deel uit:
// teken daarom eerst de onderste kisten, dan valt de bovenste kist mooi een stukje over de onderste heen.
function kistenOpVolgorde(lijst){
  // (v2.51) op dezelfde hoogte van links naar rechts: het 3D-zijkantje van de linker kist valt dan achter de rechter weg
  const kisten = lijst.filter(o => o.soort === 'kist').sort((a, b) => (b.y - a.y) || (a.x - b.x));
  let i = 0;
  return lijst.map(o => o.soort === 'kist' ? kisten[i++] : o);
}
// drie extra bomen (v0.74): werken precies als de gewone boom. zone = het stuk stam waar de o's tegenaan lopen (links, rechts, bovenkant)
const BOMEN = { spar: { b:15, h:26, img:'boom_spar', zone:[0.37, 0.64, 0.45] }, appel: { b:22, h:22, img:'boom_appel', zone:[0.37, 0.64, 0.45] },
                berk: { b:19, h:25, img:'boom_berk', zone:[0.40, 0.62, 0.45] },
                // (v3.78) twee buitenaardse bomen (boomb1.png en boomb2.png)
                kwal: { b:20, h:24, img:'boom_kwal', zone:[0.38, 0.62, 0.45] }, krul: { b:17, h:26, img:'boom_krul', zone:[0.38, 0.61, 0.45] } };
const STRUISVOGELS = { staan: { b:6, h:12, img:'struisvogel_staan' }, pik: { b:7, h:9, img:'struisvogel_pik' },
                      kijk: { b:7, h:12, img:'struisvogel_kijk' } };   // drie houdingen (v0.81)
// (v4.17) soorten vlaggen: zonder maat = de riddervlag van altijd. img: begin van de plaatjesnaam, daarachter komt stand 1, 2 of 3
const VLAGGEN = { ridder: { b:9, h:13, img:'vlag' }, land: { b:11, h:13, img:'vlag_land' }, wimpel: { b:12, h:13, img:'vlag_wimpel' } };
const vlagSoort = o => VLAGGEN[o.maat] || VLAGGEN.ridder;
const STRUIKEN = { rond: { b:6, h:5, img:'struik1' }, bloei: { b:7, h:4, img:'struik2' }, bloemen: { b:5, h:4, img:'struik3' } };
// (spel v4.23 / editor v3.44) Arjen: achtergrondvoorwerpen (vissen, molens, huisjes...) kun je in de editor groter en kleiner maken.
// In het levelbestand staat dan 'schaal' bij het object (0.5 = half zo groot, 2 = dubbel). Staat er niets, dan is het de gewone maat:
// bestaande levels veranderen dus niet. Alleen decor: bij dingen waar de o's iets mee doen hoort de maat bij de puzzel.
// Niet voor de inboedel (past precies op een verdieping) en de rookpluim (die heeft al drie maten).
const SCHAAL_MIN = 0.5, SCHAAL_MAX = 2, NIET_SCHALEN = ['inboedel', 'rook'];
const kanSchalen = o => isDecor(o) && !NIET_SCHALEN.includes(o.soort);
const decorSchaal = o => o.schaal > 0 && kanSchalen(o) ? Math.max(SCHAAL_MIN, Math.min(SCHAAL_MAX, +o.schaal)) : 1;
// de maat blijft in hele blokjes. De hoogte bepaalt hoe groot het plaatje wordt; de breedte groeit met 2 blokjes tegelijk,
// zodat het midden precies op zijn plek blijft (anders schokt het plaatje heen en weer terwijl je sleept)
function geschaaldeMaat(o, m){
  const s = decorSchaal(o); if(s === 1) return m;
  return { b: Math.max(1, m.b + 2*Math.round(m.b*(s - 1)/2)), h: Math.max(1, Math.round(m.h*s)) };
}
// groeit het vanuit het midden (wat zwemt, hangt of in de grond zit) of blijft de voet staan (al het andere)?
const SCHAAL_MIDDEN = ['schilderij1', 'schilderij2', 'legelijst', 'camera', 'hart', 'bliksem'];
const schaaltRondMidden = o => (isOnderwater(o) && o.soort !== 'zeewier') || isOndergrond(o) || SCHAAL_MIDDEN.includes(o.soort);
function spulMaat(o){   // breedte en hoogte in blokjes (een o is 6 blokjes hoog)
  if(STEVIG[o.soort]) return { b: STEVIG[o.soort].b, h: STEVIG[o.soort].h };
  switch(o.soort){
    case 'boom':     { const s = BOMEN[o.maat]; return s ? { b:s.b, h:s.h } : { b:20, h:24 }; }   // 4 keer zo hoog als een o
    case 'put':      return { b:9,  h:9 };
    case 'kist':     return { b:4,  h:3 };    // half zo hoog als een o: een opstapje
    case 'hond':     return { b:5,  h:5 };
    case 'cactus':   return { b:9,  h:9 };
    case 'molen':    return { b:15, h:26 };   // decor: iets kleiner dan 'echt', zodat het verderop lijkt te staan
    case 'huis':     return { b:14, h:14 };
    case 'struik':   { const s = STRUIKEN[o.maat] || STRUIKEN.rond; return { b:s.b, h:s.h }; }
    case 'lantaarn': return { b:4,  h:13 };
    case 'bank':     return { b:8,  h:4 };
    case 'vogelverschrikker': return { b:9, h:12 };   // decor uit decor2.png (v0.74)
    case 'wegwijzer':  return { b:6, h:11 };
    case 'brievenbus': return { b:4, h:8 };
    case 'vogelhuisje': return { b:5, h:13 };
    case 'kruiwagen':  return { b:7, h:5 };
    case 'ufo':        return { b:14, h:10 };   // decor uit items.png (v0.81)
    case 'struisvogel': { const s = STRUISVOGELS[o.maat] || STRUISVOGELS.staan; return { b:s.b, h:s.h }; }
    case 'glijbaan':   return { b:16, h:13 };
    case 'molentje':   return { b:5,  h:8 };
    case 'banaan':     return { b:16, h:12 };   // een reuzenbanaan: even breed als de glijbaan
    case 'f1':         return { b:17, h:7 };    // decor uit items2.png (v0.99)
    case 'racefiets':  return { b:12, h:8 };
    case 'voetbal':    return { b:4,  h:4 };
    case 'tablet':     return { b:9,  h:12 };
    case 'stoommachine': return { b:14, h:13 };
    case 'ridder':     return { b:7,  h:11 };   // decor uit items3.png (v1.3)
    case 'vlag':       { const s = vlagSoort(o); return { b:s.b, h:s.h }; }   // wapperende vlag (3 standen); (v4.17) drie soorten
    case 'koe':        return { b:14, h:10 };
    case 'hart':       return { b:6,  h:5 };
    case 'betonmolen': return { b:11, h:11 };   // decor uit items4.png (v1.13)
    case 'bouwvakker': return { b:11, h:11 };
    case 'kraan':      return { b:30, h:32 };   // een echte bouwkraan: zo'n vijf o's hoog
    case 'inboedel':   { const s = INBOEDELS[o.maat] || INBOEDELS.kantoor; return { b:s.b, h:s.h }; }   // (v3.7)
    case 'hangmat':    return { b:16, h:10 };
    case 'ruimtemannetje': return { b:7, h:12 };
    case 'planeetplant': return { b:9, h:13 };   // (v1.56) decor voor de vreemde planeet
    case 'raketje':    return { b:11, h:14 };
    case 'kristal':    return { b:8,  h:9 };
    case 'zweefmolen': return { b:24, h:26 };   // (v1.74) decor uit items6.png: de zweefmolen het grootst (zo hoog als de windmolen),
    case 'borstbeeld': return { b:12, h:17 };   // het borstbeeld daarna,
    case 'duiveltje':  return { b:10, h:10 };   // duiveltje en beestje even groot
    case 'beestje':    return { b:10, h:10 };
    // (v3.83) museum en kunstroof
    case 'schilderij1': return { b:8, h:7 };
    case 'schilderij2': return { b:7, h:9 };
    case 'legelijst': return { b:9, h:9 };
    case 'sfinx': return { b:10, h:8 };
    case 'vitrine': return { b:8, h:9 };
    case 'vitrinestuk': return { b:8, h:9 };
    case 'scooter': return { b:9, h:7 };
    case 'kroonstuk': return { b:5, h:4 };
    case 'buit': return { b:8, h:5 };
    case 'bewaker': return { b:7, h:9 };
    case 'camera': return { b:4, h:4 };
    case 'afzetlint': return { b:8, h:6 };
    case 'ladderwagen': return { b:16, h:17 };   // (v3.84) het platform komt uit bij een balkon van 15 blokjes hoog
    case 'athene':     return { b:12, h:20 };   // (v2.55) Grieks decor: de godin met speer en schild,
    case 'kariatide':  return { b:7,  h:20 };   // de zuil-vrouw even hoog (mooi in een rijtje),
    case 'vaas':       return { b:6,  h:8 };    // en de vaas
    case 'flesjes':    return { b:8, h:3 };     // (v4.14) vijf toverflesjes; (v4.16) Arjen: drie keer zo klein (was 21 x 8)
    case 'fossiel':     return { b:30, h:13 };   // (v1.88) onder de grond: dinosaurusskelet,
    case 'kabouterhol': return { b:24, h:13 };   // het kabouterhol,
    case 'romeinshuis': return { b:24, h:11 };   // het Romeinse huisje,
    case 'schatkist':   return { b:12, h:10 };   // de schatkist
    case 'kroon':       return { b:11, h:8 };    // en de kroon
    case 'spelcomputer': return { b:7, h:6 };   // (v1.75) decor uit items7.png
    case 'computer':   return { b:10, h:10 };
    case 'robot':      return { b:11, h:18 };
    case 'bliksem':    return { b:15, h:9 };
    case 'haai':       return { b:22, h:12 };   // (onder water, items9.png) de haai flink groter dan een o,
    case 'tropvis':    return { b:9,  h:6 };    // de vis ongeveer zo groot als een o,
    case 'kwal':       return { b:9,  h:9 };
    case 'duiker':     return { b:20, h:10 };   // de duiker als een volwassene die horizontaal zwemt
    case 'dolfijn':    return { b:18, h:10 };   // (item10.png)
    case 'schildpad':  return { b:13, h:9 };
    case 'zeewier':    { const s = ZEEWIER[o.maat] || ZEEWIER.groen; return { b:s.b, h:s.h }; }
    case 'rook':       return { b: ({ klein:3, middel:5, groot:8 })[o.maat] || 5, h:2 };   // (v1.29) de bovenkant van een schoorsteen
  }
  return null;
}
// ---- hoe het decor eruitziet (deze getallen kun je bijstellen) ----
const DECOR_VAAG = 0.55;           // scherpte: plaatjespixels per spelpixel (lager = vager)
const DECOR_WAAS = 'rgb(172,198,224)', DECOR_WAAS_STERK = 0.42;   // lichter en blauwiger, zoals dingen in de verte
const DECOR_DEKKING = 0.85;        // een heel klein beetje doorzichtig
const DECOR_ZAK = 5;               // zoveel spelpixels zakt de voet achter de graslijn weg
const MOLEN_NAAF = [0.504, 0.244]; // waar het wiekenkruis vastzit (het rondje in het dak), als deel van de molen
const MOLEN_KRUIS = 176;           // doorsnede van het wiekenkruis in spelpixels
const MOLEN_DRAAI = 0.35;          // draaisnelheid van de wieken
const MOLENTJE_WIEL = 0.62;        // doorsnede van het kinderwindmolentje, als deel van zijn hoogte
const MOLENTJE_DRAAI = 2.4;        // draaisnelheid van het molentje (het waait soms wat harder, soms wat zachter)
const STOOM_NAAF = [0.683, 0.639];  // as van het vliegwiel op de stoommachine (deel van het plaatje)
const STOOM_WIEL = 0.56;            // doorsnede van het vliegwiel, als deel van de hoogte van de machine
const STOOM_DRAAI = 1.6;            // draaisnelheid van het vliegwiel
const STOOM_PIJP = [0.33, 0.02];    // bovenkant van de hoge schoorsteen: daar komen de stoomwolkjes uit
const VLAG_TEMPO = 5;              // zoveel standen per seconde wappert de vlag (de wind wisselt een beetje)
const SCHOORSTEEN = [0.75, 0.05];  // bovenkant van de schoorsteen, als deel van het huis
const SCHADUW_BREED = { boom:0.5, put:0.85, kist:1.0, hond:0.8, cactus:0.8, boeken:0.95, blokken:1.0, stronk:0.9, ton:0.85, cadeau:1.0, theepot:1.25, computer:0.95, slee:0.9, metaalkist:1.0, zeemanskist:1.0 };
// de hond (8 beeldjes: 1-2 slapen, 3-4 wakker schrikken en opspringen, 5-8 blaffen)
const HOND_CEL = 110, HOND_CH = 130, HOND_ANKER_Y = 125.3, HOND_SCHAAL = 1/3, HOND_FPS = 8;
// (v2.65) Arjen: het beeld volgt het geluid. Tussen het blaffen staat hij wakker met zijn bek dicht (beeldje 7, de grijns);
// alleen tijdens een waf-waf (o.blafStart, gezet door het spel als het blafgeluid begint) gaat zijn bek open.
// HOND_WAFS: waar in hondje.mp3 de drie wafjes zitten (seconden vanaf het begin van het geluid).
const HOND_WAFS = [[0.03, 0.13], [0.38, 0.49], [0.65, 0.74]];
function hondBeeld(o, t){
  if(o.wakker == null) return Math.floor(t*1.4) % 2;           // slapen en rustig ademen
  const v = t - o.wakker;
  if(v < 0.32) return v < 0.14 ? 2 : 3;                         // schrikken en opspringen
  if(o.blafStart != null){
    const b = t - o.blafStart, wafs = o.blafWafs || HOND_WAFS;   // (spel v2.89) blafWafs: de wafjes van dít blafje (1, 2 of 3)
    for(let i = 0; i < wafs.length; i++){
      const [van, tot] = wafs[i];
      if(b >= van - 0.04 && b < tot) return i % 2 ? 7 : 5;     // WAF: bek wijd open, met blafstreepjes
      if(b >= tot && b < tot + 0.06) return 4;                  // bek gaat weer dicht
    }
  }
  return 6;                                                     // wakker en alert, bek dicht
}
// een vervaagde, lichtere versie van een decorplaatje (één keer gemaakt, daarna bewaard)
const vaagCache = {};
function vaagPlaatje(naam, b, h){
  const img = objPlaatje(naam); if(!img) return null;
  const sleutel = naam + '|' + b + '|' + h;
  if(vaagCache[sleutel]) return vaagCache[sleutel];
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.round(b*DECOR_VAAG)); c.height = Math.max(2, Math.round(h*DECOR_VAAG));
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = DECOR_WAAS_STERK;
  g.fillStyle = DECOR_WAAS; g.fillRect(0, 0, c.width, c.height);
  if(typeof opKaart === 'function') opKaart(c, bm => { vaagCache[sleutel] = bm; });   // alleen in het spel
  return (vaagCache[sleutel] = c);
}
// ---- (v1.56) beweging in het decor van de vreemde planeet (plekken als deel van het plaatje) ----
const PLANEET_DECOR = {
  planeetplant: { wieg: 0.03, gloed: [[0.77, 0.21, 0.19], [0.19, 0.39, 0.18], [0.73, 0.55, 0.17]], kleur: ['255,150,220', '210,255,120'] },
  raketje:      { lamp: [0.47, 0.035, 0.09], raam: [0.32, 0.45, 0.12] },
  kristal:      { gloed: [[0.48, 0.30, 0.16], [0.20, 0.42, 0.14], [0.75, 0.45, 0.14], [0.36, 0.60, 0.12], [0.56, 0.66, 0.11], [0.83, 0.64, 0.11]],
                  kleur: ['255,120,210', '200,255,90', '200,120,255', '255,120,210', '200,120,255', '200,255,90'] }
};
function gloeiPlek(c, x, y, r, kleur, a){
  if(a <= 0.01) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${kleur},${a})`); g.addColorStop(1, `rgba(${kleur},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI*2); c.fill();
}
function tekenPlaneetDecor(c, o, t, naam, img, ix, iy, ib, ih){
  const d = PLANEET_DECOR[o.soort], fase = o.x*0.37 + o.y*0.11, vaag = vaagPlaatje(naam, ib, ih);
  c.save();
  if(d.wieg){   // de plant wiegt zacht heen en weer rond zijn voet
    const vx = ix + ib/2, vy = iy + ih;
    c.translate(vx, vy); c.rotate(Math.sin(t*0.9 + fase)*d.wieg + Math.sin(t*2.3 + fase)*d.wieg*0.3); c.translate(-vx, -vy);
  }
  c.drawImage(vaag || img, ix, iy, ib, ih);
  c.globalCompositeOperation = 'lighter';
  if(d.gloed) d.gloed.forEach(([px, py, pr], i) => {   // zacht opgloeien, elk in een eigen ritme
    const a = 0.16 + 0.16*Math.sin(t*(1.6 + i*0.3) + fase + i*2.1);
    gloeiPlek(c, ix + px*ib, iy + py*ih, pr*ib*1.4, d.kleur[i % d.kleur.length], a);
  });
  if(d.lamp){   // het lampje op de antenne knippert (en het raampje gloeit warm na)
    const aan = ((t + fase) % 1.4) < 0.7;
    if(aan){ gloeiPlek(c, ix + d.lamp[0]*ib, iy + d.lamp[1]*ih, d.lamp[2]*ib*2.2, '255,225,90', 0.7); gloeiPlek(c, ix + d.lamp[0]*ib, iy + d.lamp[1]*ih, d.lamp[2]*ib*0.8, '255,250,200', 0.6); }
    gloeiPlek(c, ix + d.raam[0]*ib, iy + d.raam[1]*ih, d.raam[2]*ib*1.5, '255,190,90', 0.12 + 0.05*Math.sin(t*7 + fase) + 0.04*Math.sin(t*13));
  }
  if(o.soort === 'kristal'){   // af en toe fonkelt er een sterretje op een van de kristallen
    const p = (t*0.8 + fase) % 1, i = Math.floor(t*0.8 + fase) % d.gloed.length, [px, py] = d.gloed[i];
    if(p < 0.35){
      const s = Math.sin(p/0.35*Math.PI), sx = ix + px*ib, sy = iy + (py - 0.08)*ih, r = ib*0.09*s;
      c.fillStyle = `rgba(255,255,255,${0.9*s})`; c.beginPath();
      for(let k = 0; k < 8; k++){ const h = k*Math.PI/4, rr = k % 2 ? r*0.22 : r; c.lineTo(sx + Math.cos(h)*rr, sy + Math.sin(h)*rr); }
      c.closePath(); c.fill();
    }
  }
  c.restore();
}
// ---- (v1.29) rookpluim: donkere roetrook uit een schoorsteen in de achtergrond ----
// Zelf onzichtbaar (in de editor zie je een stippelrondje). Elke pluim heeft een eigen tempo, zodat ze niet tegelijk puffen.
const ROOK_KLEUR = '38,38,42';       // donkergrijs, bijna zwart
const ROOK_LEVEN = 5;                // zo lang (seconden) doet een wolkje erover om op te stijgen en te vervagen
const ROOK_WOLKJES = 9;              // zoveel wolkjes tegelijk
const ROOK_WIND = 0.35;              // de rook waait een beetje opzij (plus = naar rechts, zoals de geschilderde rook; v1.30)
const ROOK_MARKER = !!window.OELIE_EDITOR;   // in de editor een stippellijntje bij de rookpluim (hij heeft geen plaatje)
function tekenRook(c, o, t){
  const m = objectMaat(o), k = m.b/5, sx = (o.x + m.b/2)*BLOK, sy = (o.y + m.h/2)*BLOK;
  const eigen = ((o.x*0.618 + o.y*0.382) % 1 + 1) % 1;          // per pluim een ander ritme
  const leven = ROOK_LEVEN*(0.85 + 0.3*eigen), hoog = 110*k;
  c.save();
  for(let i = 0; i < ROOK_WOLKJES; i++){
    const v = ((t/leven + i/ROOK_WOLKJES + eigen) % 1), r = (3.5 + v*20)*k;
    const a = 0.62*(1 - v)*Math.min(1, v*5);
    c.fillStyle = `rgba(${ROOK_KLEUR},${a})`;
    c.beginPath();
    c.arc(sx + ROOK_WIND*v*hoog + Math.sin(t*0.9 + i*2.3 + eigen*6)*3*k*v, sy - v*hoog, r, 0, Math.PI*2);
    c.fill();
  }
  if(ROOK_MARKER){
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.setLineDash([2, 2]);
    c.beginPath(); c.arc(sx, sy, Math.max(4, m.b*BLOK/2), 0, Math.PI*2); c.stroke();
  }
  c.restore();
}
// (v1.88) een plaatje voor onder de grond: iets zachter en met een aards waasje (één keer gemaakt, daarna bewaard)
function ondergrondPlaatje(naam, b, h){
  const img = objPlaatje(naam); if(!img) return null;
  const sleutel = 'og|' + naam + '|' + b + '|' + h;
  if(vaagCache[sleutel]) return vaagCache[sleutel];
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.round(b*DECOR_VAAG)); c.height = Math.max(2, Math.round(h*DECOR_VAAG));
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = ONDERGROND_WAAS_STERK;
  g.fillStyle = ONDERGROND_WAAS; g.fillRect(0, 0, c.width, c.height);
  if(typeof opKaart === 'function') opKaart(c, bm => { vaagCache[sleutel] = bm; });   // alleen in het spel
  return (vaagCache[sleutel] = c);
}
function tekenOndergrond(c, o){
  const m = objectMaat(o), x = o.x*BLOK, y = o.y*BLOK, b = m.b*BLOK, h = m.h*BLOK, img = objPlaatje(o.soort);
  c.save(); c.globalAlpha *= ONDERGROND_DEKKING; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  if(!img){ c.fillStyle = 'rgba(70,45,25,.35)'; c.fillRect(x, y, b, h); c.restore(); return; }
  const ih = h, ib = ih*img.naturalWidth/img.naturalHeight, ix = x + (b - ib)/2;
  c.drawImage(ondergrondPlaatje(o.soort, ib, ih) || img, ix, y, ib, ih);
  c.restore();
}
// een plaatje voor onder water: iets zachter en met een blauwe waas (één keer gemaakt, daarna bewaard)
function onderwaterPlaatje(naam, b, h){
  const img = objPlaatje(naam); if(!img) return null;
  const sleutel = 'ow|' + naam + '|' + Math.round(b) + '|' + Math.round(h);
  if(vaagCache[sleutel]) return vaagCache[sleutel];
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.round(b*DECOR_VAAG)); c.height = Math.max(2, Math.round(h*DECOR_VAAG));
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = ONDERWATER_WAAS_STERK;
  g.fillStyle = ONDERWATER_WAAS; g.fillRect(0, 0, c.width, c.height);
  if(typeof opKaart === 'function') opKaart(c, bm => { vaagCache[sleutel] = bm; });
  return (vaagCache[sleutel] = c);
}
// Onderwaterdecor beweegt zachtjes. De haai, de vis en de duiker zwemmen bovendien heen en weer door het water waar ze
// in staan: tot aan een wand of de rand van het water, en daar draaien ze vloeiend om (gespiegeld), zodat ze altijd met
// hun kop vooruit zwemmen. De kwal heeft geen voor- of achterkant: die blijft op zijn plek pulseren.
// In de editor blijven ze op de plek waar je ze neerzet (anders kun je ze niet aanklikken); een stippellijn laat zien
// hoe ver ze straks zwemmen. Bij proefspelen en in het spel zwemmen ze echt.
const ZWEM_SNELHEID = { haai: 16, tropvis: 22, duiker: 11, dolfijn: 28, schildpad: 7 };   // de dolfijn vlot, de schildpad lekker langzaam   // spelpixels per seconde (een o loopt ongeveer 53)
const zwemBanen = new WeakMap();
function zwemBaan(o, m){   // [links, rechts] voor de linkerkant van het object, in blokjes; null als het niet in water staat
  const sleutel = o.x + ',' + o.y + ',' + m.b + ',' + m.h, oud = zwemBanen.get(o);
  if(oud && oud.sleutel === sleutel && oud.raster === level.raster) return oud.baan;
  const W = level.breed, H = Math.floor(level.raster.length/W), r = level.raster;
  const y0 = Math.max(0, o.y + 1), y1 = Math.min(H - 1, o.y + m.h - 2);   // de bovenste en onderste rij mogen net buiten het water steken
  const nat = x => { if(x < 0 || x >= W) return false; for(let y = y0; y <= y1; y++) if(r[y*W + x] !== 4) return false; return true; };
  const mid = Math.round(o.x + m.b/2); let baan = null;
  if(nat(mid)){
    let a = mid, b = mid; while(nat(a - 1)) a--; while(nat(b + 1)) b++;
    if(b - a + 1 > m.b) baan = [a, b - m.b + 1];
  }
  zwemBanen.set(o, { sleutel, raster: level.raster, baan });
  return baan;
}
function tekenOnderwater(c, o, t){
  const naam = o.soort === 'zeewier' ? (ZEEWIER[o.maat] || ZEEWIER.groen).img : o.soort;
  const m = objectMaat(o), x = o.x*BLOK, y = o.y*BLOK, b = m.b*BLOK, h = m.h*BLOK, img = objPlaatje(naam);
  c.save(); c.globalAlpha *= ONDERWATER_DEKKING; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  if(!img){ c.fillStyle = 'rgba(30,110,200,.35)'; c.fillRect(x, y, b, h); c.restore(); return; }
  const ih = h, ib = ih*img.naturalWidth/img.naturalHeight;
  const f = o.x*0.37 + o.y*0.71;
  let dx = 0, dy = 0, hoek = 0, sx = 1, sy = 1;
  if(o.soort === 'haai'){ dy = Math.sin(t*0.8 + f)*3; hoek = Math.sin(t*0.8 + f + 1)*0.03; }
  else if(o.soort === 'tropvis'){ dy = Math.sin(t*1.3 + f)*2.5; hoek = Math.sin(t*1.3 + f + 1.2)*0.05; }
  else if(o.soort === 'kwal'){   // samenknijpen en weer loslaten: bij elke slag gaat hij een stukje omhoog en zakt dan weer
    const p = (t*0.42 + f*0.1) % 1, knijp = p < 0.25 ? Math.sin(p/0.25*Math.PI/2) : Math.cos((p - 0.25)/0.75*Math.PI/2);
    sx = 1 + 0.05*knijp; sy = 1 - 0.08*knijp; dy = -knijp*4 + Math.sin(t*0.5 + f)*1.5;
  }
  else if(o.soort === 'duiker'){ dy = Math.sin(t*0.6 + f)*3; hoek = Math.sin(t*0.6 + f + 0.5)*0.04; }
  else if(o.soort === 'dolfijn'){ dy = Math.sin(t*1.1 + f)*3.5; hoek = Math.sin(t*1.1 + f + 1)*0.06; }
  else if(o.soort === 'schildpad'){ dy = Math.sin(t*0.5 + f)*2; hoek = Math.sin(t*0.5 + f + 0.8)*0.03; }
  else if(o.soort === 'zeewier'){   // wiegen rond de voet (de steentjes blijven op de bodem staan)
    const w = Math.sin(t*0.9 + f)*0.06 + Math.sin(t*2.1 + f*1.7)*0.02;
    const vx = x + b/2, vy = y + h;
    c.translate(vx, vy); c.rotate(w);
    c.drawImage(onderwaterPlaatje(naam, ib, ih) || img, -ib/2, -ih, ib, ih);
    c.restore(); return;
  }
  const ds = decorSchaal(o), v = (ZWEM_SNELHEID[o.soort] || 0)*ds, baan = v ? zwemBaan(o, m) : null;   // (v4.23) een kleinere vis zwemt ook rustiger
  if(baan && window.OELIE_EDITOR){   // editor: stippellijn over de zwembaan
    c.save(); c.globalAlpha = 0.55; c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.setLineDash([3, 3]);
    const ly = y + h/2; c.beginPath(); c.moveTo(baan[0]*BLOK, ly); c.lineTo((baan[1] + m.b)*BLOK, ly); c.stroke(); c.restore();
  }
  if(baan && !window.OELIE_EDITOR){
    const a = baan[0]*BLOK, L = (baan[1] - baan[0])*BLOK;
    if(L > 0){
      const u = (((x - a) + v*t) % (2*L) + 2*L) % (2*L);           // heen en terug, begint naar rechts vanaf de eigen plek
      const pos = u < L ? a + u : a + 2*L - u, rechts = u < L;
      const rand = Math.min(pos - a, a + L - pos), keer = o.schaal ? Math.min(BLOK*2, L*0.15) : BLOK*2;   // vlak bij de wand: omdraaien; (v4.23) een verkleinde vis in smal water draait korter, anders is hij steeds aan het omdraaien
      const draai = Math.min(1, rand/keer);
      dx = pos - x; sx *= (rechts ? 1 : -1)*Math.max(0.12, draai);
    }
  }
  const mx = x + b/2 + dx, my = y + h/2 + dy;
  c.translate(mx, my); c.rotate(hoek); c.scale(sx, sy);
  c.drawImage(onderwaterPlaatje(naam, ib, ih) || img, -ib/2, -ih/2, ib, ih);
  c.restore();
}
function tekenDecor(c, o, t){
  if(isOnderwater(o)){ tekenOnderwater(c, o, t); return; }   // onder water (items9.png)
  if(o.soort === 'inboedel'){ tekenInboedel(c, o); return; }   // (v3.7)
  if(o.soort === 'rook'){ tekenRook(c, o, t); return; }
  if(isOndergrond(o)){ tekenOndergrond(c, o); return; }
  const m = objectMaat(o), x = o.x*BLOK, y = o.y*BLOK, b = m.b*BLOK, h = m.h*BLOK, ds = decorSchaal(o), onder = y + h + (o.soort === 'flesjes' ? 2 : DECOR_ZAK)*Math.min(1, ds);   // (v4.16) de kleine flesjes zakken minder diep weg
  const naam = o.soort === 'molen' ? 'molenkern' : o.soort === 'struik' ? (STRUIKEN[o.maat] || STRUIKEN.rond).img :
               o.soort === 'struisvogel' ? (STRUISVOGELS[o.maat] || STRUISVOGELS.staan).img : o.soort === 'molentje' ? 'molentje_stok' : o.soort === 'vlag' ? vlagSoort(o).img + '1' : o.soort;
  const img = objPlaatje(naam);
  c.save(); c.globalAlpha *= DECOR_DEKKING; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  if(!img){ c.fillStyle = 'rgba(172,198,224,.35)'; c.fillRect(x, y + DECOR_ZAK, b, h); c.restore(); return; }
  if(o.soort === 'molentje'){   // kinderwindmolentje: stokje staat stil, het molentje draait (v0.81)
    const d = Math.min(b, h*MOLENTJE_WIEL), sh = h - d/2 + 2, mx = x + b/2;
    const sb = sh*img.naturalWidth/img.naturalHeight;
    c.drawImage(vaagPlaatje('molentje_stok', sb, sh) || img, mx - sb/2, onder - sh, sb, sh);
    const wiel = objPlaatje('molentje_wiel');
    if(wiel){
      c.save(); c.translate(mx, onder - sh + 2); c.rotate(t*MOLENTJE_DRAAI + Math.sin(t*0.6)*1.2);
      c.drawImage(vaagPlaatje('molentje_wiel', d, d) || wiel, -d/2, -d/2, d, d);
      c.restore();
    }
    c.restore(); return;
  }
  const ih = h, ib = ih*img.naturalWidth/img.naturalHeight, ix = x + (b - ib)/2, iy = onder - ih;
  // rook uit de schoorsteen: zachte wolkjes die opstijgen en vervagen (achter het huis langs)
  if(o.soort === 'huis'){
    const sx = ix + SCHOORSTEEN[0]*ib, sy = iy + SCHOORSTEEN[1]*ih, N = 6, LEVEN = 4;
    for(let i=0;i<N;i++){
      const v = ((t/LEVEN + i/N) % 1), r = (2.5 + v*7)*ds;
      c.fillStyle = `rgba(226,233,241,${0.42*(1 - v)*Math.min(1, v*6)})`;
      c.beginPath(); c.arc(sx + (v*14 + Math.sin(t*1.3 + i*2.1)*2*v)*ds, sy - (2 + v*42)*ds, r, 0, Math.PI*2); c.fill();
    }
  }
  // stoom uit de stoommachine: wittere, snellere wolkjes dan de rook van het huisje (v0.99)
  if(o.soort === 'stoommachine'){
    const sx = ix + STOOM_PIJP[0]*ib, sy = iy + STOOM_PIJP[1]*ih, N = 7, LEVEN = 2.2;
    for(let i=0;i<N;i++){
      const v = ((t/LEVEN + i/N) % 1), r = (2 + v*8)*ds;
      c.fillStyle = `rgba(244,247,251,${0.55*(1 - v)*Math.min(1, v*8)})`;
      c.beginPath(); c.arc(sx + (v*10 + Math.sin(t*2.1 + i*1.7)*2.5*v)*ds, sy - (2 + v*38)*ds, r, 0, Math.PI*2); c.fill();
    }
  }
  if(o.soort === 'vlag'){   // wapperende vlag (v1.3): standen 1-2-3-2-1..., zacht in elkaar overvloeiend
    const REEKS = [1, 2, 3, 2], f = t*VLAG_TEMPO + Math.sin(t*0.7 + o.x*0.37)*0.9 + o.x*0.13;
    const i = Math.floor(f), d = f - i, VN = vlagSoort(o).img, a = VN + REEKS[((i % 4) + 4) % 4], z = VN + REEKS[(((i + 1) % 4) + 4) % 4];
    c.drawImage(vaagPlaatje(a, ib, ih) || img, ix, iy, ib, ih);
    c.globalAlpha *= d; c.drawImage(vaagPlaatje(z, ib, ih) || img, ix, iy, ib, ih);
    c.restore(); return;
  }
  // (v1.56) decor voor de vreemde planeet: de plant wiegt en zijn knoppen gloeien, het lampje van het raketje knippert,
  // de kristallen gloeien om de beurt op en er fonkelt af en toe een sterretje
  if(PLANEET_DECOR[o.soort]){ tekenPlaneetDecor(c, o, t, naam, img, ix, iy, ib, ih); c.restore(); return; }
  const vaag = vaagPlaatje(naam, ib, ih);
  c.drawImage(vaag || img, ix, iy, ib, ih);
  if(o.soort === 'stoommachine'){
    const wiel = objPlaatje('vliegwiel');
    if(wiel){
      const d = STOOM_WIEL*ih, wv = vaagPlaatje('vliegwiel', d, d);
      c.save(); c.translate(ix + STOOM_NAAF[0]*ib, iy + STOOM_NAAF[1]*ih); c.rotate(t*STOOM_DRAAI);
      c.drawImage(wv || wiel, -d/2, -d/2, d, d);
      c.restore();
    }
  }
  if(o.soort === 'molen'){
    const kruis = objPlaatje('molenkruis');
    if(kruis){
      const d = MOLEN_KRUIS*m.h/26, kv = vaagPlaatje('molenkruis', d, d);
      c.save(); c.translate(ix + MOLEN_NAAF[0]*ib, iy + MOLEN_NAAF[1]*ih); c.rotate(t*MOLEN_DRAAI);
      c.drawImage(kv || kruis, -d/2, -d/2, d, d);
      c.restore();
    }
  }
  c.restore();
}
function tekenDing(c, o, t){
  if(o.schuif){ c.save(); c.translate(o.schuif, 0); const s = o.schuif; o.schuif = 0; tekenDing(c, o, t); o.schuif = s; c.restore(); return; }   // (v1.32) wordt door Hooky getrokken
  const m = objectMaat(o), x = o.x*BLOK, y = o.y*BLOK, b = m.b*BLOK, h = m.h*BLOK, onder = y + h, mx = x + b/2;
  c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  // schaduwplekje op de grond: alleen wat echt op het speelveld staat, heeft een schaduw
  const sb = b*(SCHADUW_BREED[o.soort] || 0.8)/2, sh = 3.2;
  const sg = c.createRadialGradient(mx, onder - 0.5, 0, mx, onder - 0.5, sb);
  sg.addColorStop(0, 'rgba(10,15,25,.42)'); sg.addColorStop(0.7, 'rgba(10,15,25,.2)'); sg.addColorStop(1, 'rgba(10,15,25,0)');
  c.save(); c.translate(mx, onder - 0.5); c.scale(1, sh/sb); c.translate(-mx, -(onder - 0.5));
  c.fillStyle = sg; c.beginPath(); c.arc(mx, onder - 0.5, sb, 0, Math.PI*2); c.fill(); c.restore();
  if(o.soort === 'hond'){
    const img = objPlaatje('hond');
    if(img){
      const beeld = hondBeeld(o, t), k = o.kijk || 1;
      c.translate(mx, onder + 1); c.scale(k*HOND_SCHAAL, HOND_SCHAAL);
      c.drawImage(img, beeld*HOND_CEL, 0, HOND_CEL, HOND_CH, -HOND_CEL/2, -HOND_ANKER_Y, HOND_CEL, HOND_CH);
    }
    c.restore(); return;
  }
  const vs = variantSleutel(o);   // (v2.20) een variant met een eigen plaatje (kisten uit een andere wereld)
  const img = objPlaatje(o.soort === 'boom' && BOMEN[o.maat] ? BOMEN[o.maat].img : vs || o.soort);
  if(!img){ c.fillStyle = '#8a929c'; c.fillRect(x, y, b, h); c.restore(); return; }
  let ib, ih;
  if(o.soort === 'kist'){ ib = b; ih = ib*img.naturalHeight/img.naturalWidth; }   // de bovenkant steekt een stukje uit: daar staan ze op
  else { const bov = vs && VARIANT_BOVEN[vs] !== undefined ? VARIANT_BOVEN[vs] : STEVIG[o.soort] ? STEVIG[o.soort].boven : 0;
    ih = h/(1 - bov); ib = ih*img.naturalWidth/img.naturalHeight; }   // bij stevige spullen steekt het 'boven'-deel uit
  const mid = (STEVIG[o.soort] && STEVIG[o.soort].midden) || 0.5;   // (v1.12) plaatje kan opzij uitsteken (theepot)
  // (v2.51) Arjen: twee kisten naast elkaar leken een kier te hebben. In kist.webp loopt de voorkant van x 1,5 tot 89,5
  // (van 96); rechts zit een 3D-zijkantje. Nu vult de voorkant precies zijn 4 blokjes en steekt het zijkantje rechts uit
  // (een kist ernaast valt eroverheen). Alleen in de breedte; de hoogte blijft zoals hij was.
  if(o.soort === 'kist' && !vs){ const kb = b*96/(KIST_VOOR[1] - KIST_VOOR[0]);
    c.drawImage(img, x - kb*KIST_VOOR[0]/96, onder - ih + 1, kb, ih); c.restore(); return; }
  c.drawImage(img, mx - ib*mid, onder - ih + 1, ib, ih);
  c.restore();
}
const KIST_VOOR = [1.5, 89.5];   // (v2.51) de voorkant van de kist in kist.webp (pixels, van 96 breed)
// (v2.55) Plaatjes van ACHTERGROND-decor worden pas ingeladen als ze nodig zijn: als ze in het level staan
// (of in de editor als je het objectenmenu opent). Alle andere plaatjes (dingen waar de o's iets mee doen,
// parachute, cactus enz.) laden zoals altijd meteen, zodat ze er nooit even niet zijn.
const OBJ_IMG = {};
const plaatjeLuisteraars = [];   // wie wil weten dat er een plaatje binnen is (om opnieuw te tekenen)
const isDecorPlaatje = k => DECOR.some(d => k === d || k.startsWith(d));   // ook de varianten: vlag1, struik2, molenkern…
function laadObjPlaatje(k){
  if(OBJ_IMG[k] || !OBJ_BRON[k]) return OBJ_IMG[k] || null;
  const i = new Image(); i.addEventListener('load', () => { for(const fn of plaatjeLuisteraars) fn(); });
  i.src = OBJ_BRON[k]; OBJ_IMG[k] = i; return i;
}
for(const k of Object.keys(OBJ_BRON)) if(!isDecorPlaatje(k)) laadObjPlaatje(k);
const objPlaatje = k => { const i = OBJ_IMG[k] || laadObjPlaatje(k); return (i && i.complete && i.naturalWidth) ? i : null; };
function naObjectPlaatjes(fn){ plaatjeLuisteraars.push(fn); for(const i of [grondImg, KNOOP.img]) if(!i.complete) i.addEventListener('load', fn); }   // (v2.41) ook de knoop
// (v2.55) alle plaatjes die de objecten in deze lijst nodig hebben, en wachten tot ze er zijn (hoogstens 5 seconden)
function objPlaatjesKlaar(objecten){
  const sleutels = new Set();
  for(const o of objecten || []) for(const k of Object.keys(OBJ_BRON)) if(k === o.soort || k.startsWith(o.soort)) sleutels.add(k);
  const wacht = [...sleutels].map(k => laadObjPlaatje(k)).filter(i => i && !i.complete)
                .map(i => new Promise(ok => { i.addEventListener('load', ok); i.addEventListener('error', ok); }));
  return Promise.race([Promise.all(wacht), new Promise(ok => setTimeout(ok, 5000))]);
}
// een balk of plank van elke lengte: de uiteinden blijven heel, van het middenstuk gebruiken we zoveel als nodig is
function tekenLat(c, img, x, y, lengte, dik){
  const W = img.naturalWidth, H = img.naturalHeight, sx = (OBJ_LENGTES.lang*BLOK)/W;
  const e = Math.min(W*0.08, H*1.2), ed = e*sx, mid = Math.max(0, lengte - 2*ed);
  c.drawImage(img, 0, 0, e, H, x, y, ed, dik);
  c.drawImage(img, e, 0, Math.min(W - 2*e, mid/sx), H, x + ed, y, mid, dik);
  c.drawImage(img, W - e, 0, e, H, x + ed + mid, y, ed, dik);
}
// Ligt dit blokje binnen het vak van een helling? Dan groeit op de grond eronder geen gras
// (de helling heeft zijn eigen graslijn, die bij de punt naadloos aansluit op het gras ernaast).
function inHellingVak(objecten, bx, by){
  for(const o of objecten || []){
    if(o.soort !== 'helling') continue;
    const m = objectMaat(o);
    if(bx >= o.x && bx < o.x + m.b && by >= o.y && by < o.y + m.h) return true;
  }
  return false;
}
// De helling is een stukje landschap: dezelfde zachte-grondtextuur als de blokjes (grond.png), op dezelfde
// plek in het patroon, zodat hij naadloos aansluit. Langs de schuine kant een graslijn zoals op de gewone grond.
let hellingVulling = null;
function tekenHelling(c, o){
  const m = objectMaat(o), x = o.x*BLOK, y = o.y*BLOK, b = m.b*BLOK, h = m.h*BLOK, p = objectPad(o);
  if(!hellingVulling && grondImg.complete && grondImg.naturalWidth){
    hellingVulling = c.createPattern(grondImg, 'repeat'); hellingVulling.setTransform(new DOMMatrix().scale(0.5));
  }
  c.save();
  c.fillStyle = hellingVulling || '#8a5a34'; c.fill(p);
  // de schuine kant: van de punt onderaan naar de top
  const x0 = o.richting === -1 ? x + b : x, x1 = o.richting === -1 ? x : x + b, y0 = y + h, y1 = y;
  const lijn = () => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); };
  // het gras mag bij de punt 3 pixels de grond in lopen: daar sluit het aan op het gras van de grond ernaast
  const grasVak = new Path2D(p); grasVak.rect(x, y + h, b, 3);
  c.save(); c.clip(grasVak);
  lijn(); c.lineWidth = 6; c.strokeStyle = '#5f9e43'; c.stroke();   // 3 pixels gras (binnen de vorm)
  lijn(); c.lineWidth = 2; c.strokeStyle = '#7dbb55'; c.stroke();   // lichte bovenrand
  c.restore();
  // sprietjes, zoals op de gewone grond
  const lengte = Math.hypot(b, h), n = Math.floor(lengte/BLOK);
  c.fillStyle = '#5f9e43';
  for(let i=1;i<n;i++){
    const r = ruis(o.x*7 + i, o.y*3 + i*11); if(r <= 0.5) continue;
    const f = (i + r - 0.5)/n, px = x0 + (x1 - x0)*f, py = y0 + (y1 - y0)*f;
    c.fillRect(px - 0.5, py - 2, 1, 2);
  }
  c.restore();
}
function tekenObject(c, o, t){
  const m = objectMaat(o), x = o.x*BLOK, y = o.y*BLOK, b = m.b*BLOK, h = m.h*BLOK;
  if(o.soort === 'parachute'){ tekenParachutePakket(c, x + b/2, y, b, h, t || 0); return; }
  if(o.soort === 'drukplaat'){ tekenDrukplaat(c, x, y, b, h, t || 0, o.v); return; }   // (v1.71)
  if(o.soort === 'helling'){ tekenHelling(c, o); return; }
  if(o.soort === 'schuin'){
    const lat = objPlaatje(o.lat);
    c.save(); c.translate(o.midden[0], o.midden[1]); c.rotate(o.hoek);
    if(lat) tekenLat(c, lat, -o.lengte/2, -o.dik/2, o.lengte, o.dik); else { c.fillStyle = '#9aa3ad'; c.fillRect(-o.lengte/2, -o.dik/2, o.lengte, o.dik); }
    c.restore(); return;
  }
  if(isDecor(o)){ tekenDecor(c, o, t || 0); return; }
  if(isDing(o)){
    // (spel v3.42) Arjen: de slee zakt op sneeuw en ijs met zijn ijzers een stukje weg in de sneeuw (alleen getekend;
    // voor het spel staat hij gewoon bovenop het ijs). sleeOpIjs staat in spel.html en editor.html.
    if(o.soort === 'slee' && typeof sleeOpIjs === 'function' && sleeOpIjs(o)){ c.save(); c.translate(0, SLEE_ZAK); tekenDing(c, o, t || 0); c.restore(); return; }
    tekenDing(c, o, t || 0); return; }
  const img = objPlaatje(o.soort);
  if(img){
    c.save();
    if(o.soort === 'boog') c.drawImage(img, x, y, b, h);
    else if(o.stand === 'verticaal'){ c.translate(x + b/2, y + h/2); c.rotate(Math.PI/2); tekenLat(c, img, -h/2, -b/2, h, b); }
    else tekenLat(c, img, x, y, b, h);
    c.restore(); return;
  }
  const p = objectPad(o);
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#bcc4cd'); g.addColorStop(1, '#8a929c');
  c.save();
  c.fillStyle = g; c.fill(p);
  c.clip(p);   // een lichte rand aan de bovenkant, zodat het een beetje diepte krijgt
  c.translate(0, 1.4); c.lineWidth = 2.6; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke(p);
  c.restore();
  c.save(); c.lineWidth = 1; c.lineJoin = 'round'; c.strokeStyle = '#4c5561'; c.stroke(p); c.restore();
}
// een parachute (koepel met touwtjes); x = midden, yTop = bovenkant van de koepel
function tekenParachuteKoepel(c, x, yTop, breed, hoog, touw, tot){
  const n = 4, links = x - breed/2, onder = yTop + hoog;
  c.save();
  c.strokeStyle = '#5a636e'; c.lineWidth = 0.8;
  for(let i=0;i<=n;i++){ c.beginPath(); c.moveTo(links + breed*i/n, onder - 0.5); c.lineTo(tot ? tot.x : x, tot ? tot.y : onder + touw); c.stroke(); }
  c.beginPath(); c.moveTo(links, onder);
  c.bezierCurveTo(links, yTop - hoog*0.35, links + breed, yTop - hoog*0.35, links + breed, onder);
  for(let i=n;i>0;i--){ const xa = links + breed*i/n, xb = links + breed*(i-1)/n; c.quadraticCurveTo((xa + xb)/2, onder - hoog*0.28, xb, onder); }
  c.closePath();
  const g = c.createLinearGradient(0, yTop, 0, onder);
  g.addColorStop(0, '#d2d8df'); g.addColorStop(1, '#98a0aa');
  c.fillStyle = g; c.fill(); c.lineWidth = 1; c.strokeStyle = '#4c5561'; c.stroke();
  c.strokeStyle = 'rgba(76,85,97,.5)'; c.lineWidth = 0.7;   // naden in de koepel
  for(let i=1;i<n;i++){ c.beginPath(); c.moveTo(x, yTop - hoog*0.08); c.quadraticCurveTo(links + breed*i/n, yTop + hoog*0.2, links + breed*i/n, onder - hoog*0.2); c.stroke(); }
  c.restore();
}
// de parachute zoals hij in het level hangt en wacht op een o (zweeft zachtjes op en neer)
function tekenParachutePakket(c, x, y, b, h, t){
  const dein = Math.sin(t*2.2)*1.5, img = objPlaatje('parachute_pakket');
  if(img){ const ph = h - 2, pb = ph*img.naturalWidth/img.naturalHeight; c.drawImage(img, x - pb/2, y + 1 + dein, pb, ph); return; }
  tekenParachuteKoepel(c, x, y + 4 + dein, 28, 12, 15);
  c.save(); c.fillStyle = '#8a929c'; c.strokeStyle = '#4c5561'; c.lineWidth = 1;
  c.beginPath(); c.roundRect ? c.roundRect(x - 5, y + 30 + dein, 10, 8, 2) : c.rect(x - 5, y + 30 + dein, 10, 8); c.fill(); c.stroke();
  c.restore();
}

// ---- (v1.71) De drukplaat (ontstekingsmechanisme) ----
// Een platte metalen plaat met klinknagels, half in de grond, met een lontje aan de rechterkant.
// v = hoe ver het lontje is opgebrand (undefined = nog niet aangezet, 0..1 = brandt).
// x, y = linkerbovenhoek van het vak (4 x 1 blokjes); de onderkant van het vak is de grond.
function tekenDrukplaat(c, x, y, b, h, t, v){
  const aan = typeof v === 'number', in_ = aan ? 1.6 : 0;   // aangezet: de plaat is ingedrukt
  const top = y + h - 5 + in_, onder = y + h + 1.5;
  c.save();
  // het lontje: een krulletje van de rechterrand omhoog, korter naarmate het opbrandt
  const L = aan ? Math.max(0, 1 - v) : 1;
  const p0 = [x + b - 3, top + 1.5], p1 = [x + b + 5, top - 1], p2 = [x + b + 1, top - 8], p3 = [x + b + 6, top - 11];
  const punt = k => { const u = 1 - k; return [u*u*u*p0[0] + 3*u*u*k*p1[0] + 3*u*k*k*p2[0] + k*k*k*p3[0], u*u*u*p0[1] + 3*u*u*k*p1[1] + 3*u*k*k*p2[1] + k*k*k*p3[1]]; };
  if(L > 0.02){
    c.beginPath(); c.moveTo(p0[0], p0[1]);
    for(let i = 1; i <= 16; i++){ const q = punt(L*i/16); c.lineTo(q[0], q[1]); }
    c.lineCap = 'round'; c.strokeStyle = '#3b2a1a'; c.lineWidth = 1.6; c.stroke();
    c.strokeStyle = 'rgba(214,180,120,.55)'; c.lineWidth = 0.6; c.stroke();
  }
  // de plaat
  const r = 1.8;
  c.beginPath();
  if(c.roundRect) c.roundRect(x + 0.5, top, b - 1, onder - top, r); else c.rect(x + 0.5, top, b - 1, onder - top);
  const g = c.createLinearGradient(0, top, 0, onder);
  g.addColorStop(0, '#b9c1ca'); g.addColorStop(0.45, '#8c949e'); g.addColorStop(1, '#5c646e');
  c.fillStyle = g; c.fill(); c.lineWidth = 1; c.strokeStyle = '#3c444e'; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.7;   // glimlijntje bovenop
  c.beginPath(); c.moveTo(x + 2.5, top + 0.9); c.lineTo(x + b - 2.5, top + 0.9); c.stroke();
  // klinknagels
  for(const kx of [x + 3.2, x + b - 3.2, x + b*0.33, x + b*0.67]){
    c.beginPath(); c.arc(kx, top + 2.9, 0.95, 0, Math.PI*2);
    c.fillStyle = '#d7dde3'; c.fill(); c.lineWidth = 0.5; c.strokeStyle = '#4a525c'; c.stroke();
  }
  // het lampje in het midden: dof rood; aangezet knippert het, steeds sneller
  const lx = x + b/2, ly = top - 0.6;
  let licht = 0.25;
  if(aan){ const f = 2.5 + 14*v*v; licht = (Math.sin(t*f*Math.PI*2) > 0) ? 1 : 0.35; }
  if(licht > 0.5){
    const gl = c.createRadialGradient(lx, ly, 0, lx, ly, 7);
    gl.addColorStop(0, 'rgba(255,90,60,.7)'); gl.addColorStop(1, 'rgba(255,60,40,0)');
    c.fillStyle = gl; c.beginPath(); c.arc(lx, ly, 7, 0, Math.PI*2); c.fill();
  }
  c.beginPath(); c.arc(lx, ly + 0.6, 2.1, Math.PI, 0); c.closePath();
  c.fillStyle = licht > 0.5 ? '#ff5a3c' : '#9a2f24'; c.fill(); c.lineWidth = 0.6; c.strokeStyle = '#4a1610'; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(lx - 0.7, ly - 0.4, 0.55, 0, Math.PI*2); c.fill();
  // het vonkje aan het eind van het lontje
  if(aan && L > 0.02){
    const [sx, sy] = punt(L), rr = 2.2 + Math.sin(t*37)*0.5;
    const gs = c.createRadialGradient(sx, sy, 0, sx, sy, rr*1.9);
    gs.addColorStop(0, 'rgba(255,255,235,1)'); gs.addColorStop(0.35, 'rgba(255,215,90,.9)'); gs.addColorStop(1, 'rgba(255,120,30,0)');
    c.fillStyle = gs; c.beginPath(); c.arc(sx, sy, rr*1.9, 0, Math.PI*2); c.fill();
    c.fillStyle = 'rgba(255,245,200,.95)'; c.beginPath();
    for(let i = 0; i < 8; i++){ const hk = i*Math.PI/4 + t*6, q = i % 2 ? rr*0.35 : rr*1.2; c.lineTo(sx + Math.cos(hk)*q, sy + Math.sin(hk)*q); }
    c.closePath(); c.fill();
  }
  c.restore();
}

// =====================================================================
// (v2.41) AANSLUITINGEN VAN BALKEN EN PLANKEN
// Waar balken/planken elkaar raken (hoek, T, kruising, of twee in elkaars verlengde) komt een touwknoop
// (kruissjorring, getekend met ChatGPT: knoop.png) over het knooppunt. Die verbergt de ronde uiteinden.
// In de editor klikt een balk of plank die je vlak bij een andere legt vanzelf in de juiste stand:
// de liggende balk precies tussen de staande in (de bovenste paal houdt op waar hij begint, de onderste begint
// waar hij ophoudt), met zijn uiteinde over de paal heen. Halverwege een paal neerleggen kan gewoon.
// =====================================================================
const KNOOP = { img: new Image(), lijf: 160, cx: 82.8, cy: 94.1 };   // lijf = breedte van het touwvierkant in het plaatje; cx/cy = het midden ervan
KNOOP.img.src = 'plaatjes/knoop.webp';
const KNOOP_MAAT = 1.5;   // de knoop is anderhalf keer zo breed als de dikste balk/plank in het knooppunt
const KLIK_VAST = 2;      // editor: binnen zoveel blokjes klikt een balk/plank vast
const isKnoopLat = o => !!o && (o.soort === 'balk' || o.soort === 'plank');
function latDik(o){ const m = objectMaat(o); return Math.min(m.b, m.h); }
// alle knooppunten tussen de balken en planken in deze lijst: [{ x, y, s }] in spelpixels (midden en maat)
// raken deze twee balken/planken elkaar op een knooppunt? Dan het stukje waar ze elkaar raken (in blokjes), anders null
function latContact(A, B){
  const ma = objectMaat(A), mb = objectMaat(B);
  const x0 = Math.max(A.x, B.x), x1 = Math.min(A.x + ma.b, B.x + mb.b), y0 = Math.max(A.y, B.y), y1 = Math.min(A.y + ma.h, B.y + mb.h);
  if(x0 > x1 || y0 > y1 || (x0 === x1 && y0 === y1)) return null;   // raken elkaar niet (of alleen met een puntje)
  const d = Math.max(latDik(A), latDik(B));
  if(x1 - x0 > d || y1 - y0 > d) return null;   // over de lengte langs elkaar (plank op een balk): geen knooppunt
  return { x0, y0, x1, y1, d, leden: [A, B] };
}
// magPaar (spel, v2.44): alleen balken die aan het begin van het level al aan elkaar vastgebonden zaten
function latKnopen(lijst, magPaar){
  const lats = lijst.filter(isKnoopLat), vakken = [];
  for(let i = 0; i < lats.length; i++) for(let j = i + 1; j < lats.length; j++){
    if(magPaar && !magPaar(lats[i], lats[j])) continue;
    const v = latContact(lats[i], lats[j]); if(v) vakken.push(v);
  }
  // stukjes van hetzelfde knooppunt samenvoegen (bijv. de bovenste én de onderste paal tegen dezelfde liggende balk)
  for(let i = 0; i < vakken.length; i++){
    for(let j = i + 1; j < vakken.length; j++){
      const a = vakken[i], b = vakken[j], d = Math.max(a.d, b.d);
      const gx = Math.max(b.x0 - a.x1, a.x0 - b.x1), gy = Math.max(b.y0 - a.y1, a.y0 - b.y1);   // tussenruimte (≤ 0: ze overlappen in die richting)
      // (v2.45) alleen samenvoegen als ze recht boven/naast elkaar liggen; schuin van elkaar = twee aparte knopen
      if(gx > d || gy > d || (gx > 0 && gy > 0)) continue;
      vakken[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), d, leden: [...new Set([...a.leden, ...b.leden])] };
      vakken.splice(j, 1); j = i;   // opnieuw vergelijken met de rest
    }
  }
  return vakken.map(v => ({ x: (v.x0 + v.x1)/2*BLOK, y: (v.y0 + v.y1)/2*BLOK, s: v.d*BLOK*KNOOP_MAAT, leden: v.leden }));   // (v2.44) altijd dezelfde maat
}
function tekenKnoop(c, k, dy = 0){   // (v2.43) één knoop; dy = een stukje omlaag (voor een vallende balk)
  const img = KNOOP.img; if(!img.complete || !img.naturalWidth) return;
  const f = k.s/KNOOP.lijf;
  c.drawImage(img, k.x - KNOOP.cx*f, k.y + dy - KNOOP.cy*f, img.naturalWidth*f, img.naturalHeight*f);
}
function tekenKnopen(c, lijst, magPaar){
  for(const k of latKnopen(lijst, magPaar)) tekenKnoop(c, k);
}
// editor: een balk/plank die vlak bij een andere ligt in de juiste stand zetten (past o aan en geeft o terug)
function klikLatVast(o, lijst){
  if(!isKnoopLat(o)) return o;
  const m = objectMaat(o), hor = m.b >= m.h;
  let bx = null, by = null;
  const kies = (beste, cur, opties) => { for(const w of opties){ const a = Math.abs(w - cur); if(a <= KLIK_VAST && (!beste || a < beste.a)) beste = { a, w }; } return beste; };
  for(const k of lijst){
    if(k === o || !isKnoopLat(k)) continue;
    const n = objectMaat(k), khor = n.b >= n.h;
    const gx = Math.max(0, k.x - (o.x + m.b), o.x - (k.x + n.b)), gy = Math.max(0, k.y - (o.y + m.h), o.y - (k.y + n.h));
    if(gx > KLIK_VAST || gy > KLIK_VAST) continue;   // niet in de buurt
    const overlapX = x => Math.min(x + m.b, k.x + n.b) - Math.max(x, k.x), overlapY = y => Math.min(y + m.h, k.y + n.h) - Math.max(y, k.y);
    if(hor === khor){
      const langs = hor ? overlapX(o.x) : overlapY(o.y);
      if(langs > 1){   // (v2.46) naast/op elkaar: netjes erop (of eronder/ernaast) leggen
        if(hor) by = kies(by, o.y, [k.y - m.h, k.y + n.h]);
        else    bx = kies(bx, o.x, [k.x - m.b, k.x + n.b]);
      } else if(hor){ bx = kies(bx, o.x, [k.x + n.b, k.x - m.b]); by = kies(by, o.y, [k.y, k.y + n.h - m.h]); }   // in elkaars verlengde
      else          { bx = kies(bx, o.x, [k.x, k.x + n.b - m.b]); by = kies(by, o.y, [k.y + n.h, k.y - m.h]); }
    } else {            // haaks: het uiteinde van de liggende over de staande heen, de staande houdt op tegen de liggende
      // (v2.46) een liggende balk springt alleen tegen het uiteinde van een paal als hij over die paal heen ligt,
      // en een paal alleen tegen een liggende balk als hij boven/onder die balk staat (niet ernaast)
      const xs = [k.x, k.x + n.b - m.b], ys = [k.y - m.h, k.y + n.h];
      if(hor){
        bx = kies(bx, o.x, xs);
        if([o.x, ...xs.filter(w => Math.abs(w - o.x) <= KLIK_VAST)].some(x => overlapX(x) > 0)) by = kies(by, o.y, ys);
      } else {
        if(overlapX(o.x) > 0 || xs.some(w => Math.abs(w - o.x) <= KLIK_VAST)) bx = kies(bx, o.x, xs);
        by = kies(by, o.y, ys);
      }
    }
  }
  if(bx) o.x = bx.w; if(by) o.y = by.w;
  return o;
}
// =====================================================================
// (spel v2.75 / editor v2.42) ACHTERGRONDGELUIDEN
// Een level kan een eigen achtergrondgeluid hebben (levelbestand: geluid: 'natuur'; in de editor het keuzevakje
// 'Geluid'). De bestanden staan in geluiden/achtergrond/ en zijn naadloze lussen: het spel speelt steeds het stuk
// van lus[0] tot lus[1] seconden; wat ervoor en erna zit is marge, zodat je de naad niet hoort.
// Een nieuw achtergrondgeluid toevoegen: het bestand in geluiden/achtergrond/ zetten en hier één regel erbij.
//   natuur: Sounds\achtergrond\natuur.mp3 (60 s) -> naadloze lus van 56,5 s (4 s overvloeier), 96 kbit/s
//   wind:   Sounds\achtergrond\wind.mp3 (43 s)   -> naadloze lus van 38,6 s (4 s overvloeier), 96 kbit/s
//   planeet: Sounds\achtergrond\planeet.mp3 (89 s, eindigt met wegebben) -> stuk 2-74 s, naadloze lus van 67,9 s, 96 kbit/s
//   donder: Sounds\achtergrond\donder.mp3 (121 s, vanaf 92 s stil) -> stuk 17-91 s (begint in een stil moment), lus van 69,9 s
//   woestijn: Sounds\achtergrond\woestijn.mp3 (32 s) -> naadloze lus van 29,3 s (3 s overvloeier)
//   grot: Sounds\achtergrond\grot.mp3 (24 s, eindigt stil) -> stuk 0-21,3 s, lus van 18,2 s (3 s overvloeier); de druppels
//         zijn scherpe pieken en worden iets afgevlakt, daardoor klinkt hij een fractie zachter (-25 LUFS)
//   natuur2: Sounds\achtergrond\natuur2.mp3 (36 s, erg zacht opgenomen, flink versterkt) -> lus van 31,9 s
//   stad: Sounds\achtergrond\stad.mp3 (55 s, ebt aan het eind weg) -> stuk 1-51 s, lus van 45,9 s
//   oorlog: Sounds\achtergrond\oorlog.mp3 (90 s, eindigt stil) -> stuk 1-88 s, lus van 82,9 s
//   nacht: Sounds\achtergrond\nacht.mp3 (3 min, erg zacht opgenomen) -> stuk 119-179 s, lus van 55,9 s
//   lava: Sounds\achtergrond\lava.mp3 (20 s) -> lus van 16,9 s (3 s overvloeier)
//   racing: Sounds\achtergrond\racing.mp3 (29 s, heel hard opgenomen, flink zachter gemaakt) -> lus van 25,7 s (3 s overvloeier)
//   middeleeuwen: Sounds\achtergrond\middeleeuwen.mp3 (40 s, zacht opgenomen) -> lus van 36,3 s
//   vliegveld: Sounds\achtergrond\vliegveld.mp3 (52 s, hard opgenomen) -> lus van 47,9 s
//   bouw: een combinatie van Sounds\achtergrond\bouw.mp3 (60 s) en bouw2.mp3 (64 s): eerst even luid gemaakt, dan
//         achter elkaar met een overvloeier van 4 s, en het eind vloeit weer over in het begin. Lus van 114,6 s, zodat
//         het niet eentonig wordt. 64 kbit/s (de opnames zelf zijn 24 kHz, hogere kwaliteit voegt niets toe).
//   grot2: Sounds\achtergrond\grot2.mp3 (70 s, zacht opgenomen) -> lus van 66 s
//   raar: Sounds\achtergrond\raar.mp3 (118 s, eindigt zacht) -> stuk 3-104 s, lus van 97 s, 64 kbit/s
//   industrie: Sounds\achtergrond\industrie.mp3 (94 s) -> lus van 90 s, 64 kbit/s
//   tornado: Sounds\achtergrond\tornado.mp3 (50 s, wind) als naadloze lus van 45,4 s, twee keer achter elkaar (91 s).
//            Daar doorheen klinkt twee keer de waarschuwingssirene uit tornado2.mp3: eerst 15 s (3 LU zachter dan de
//            wind, vanaf 14 s), later 11 s (5 LU zachter, vanaf 64 s), steeds met 2,5 s opkomen en wegebben. 80 kbit/s
//   cicadas: Sounds\achtergrond\cicadas.mp3 (71 s, zacht) -> lus van 67,3 s, 64 kbit/s
//   lowfreq: Sounds\achtergrond\lowfreq.mp3 (52 s, hard) -> lus van 47,7 s, 64 kbit/s (lage brom: op laptopspeakers zwak)
//   berghut: Sounds\achtergrond\berghut.mp3 (139 s) -> lus van 135 s, 64 kbit/s; de uitschieters (bij 28 s en 68 s
//            ruim 10 LU harder dan de rest) zijn afgevlakt met een compressor, zodat je er niet van schrikt
//   computer: een mix van comp1 t/m comp5 (Sounds\achtergrond), lus van 97,2 s, 80 kbit/s:
//         - onder alles door de brom van de computers (comp5), zacht;
//         - daarboven datagekwetter (comp1, eerste deel) -> getik (comp4) -> datagekwetter (comp1, tweede deel), met overvloeiers;
//         - midden in het getik zacht 18 s van de pieptoon (comp2), opkomend en wegebbend;
//         - losse bliepjes (comp3) op onregelmatige momenten, soms twee achter elkaar, steeds een tikje anders van hoogte.
//   zee: Sounds\achtergrond\zee.mp3 (75 s) -> lus van 71 s
//   bergen: Sounds\achtergrond\bergen.mp3 (5 min) -> stuk 145,5-224,5 s (begin en eind klinken daar bijna gelijk,
//           geen uitschieter op de naad), naadloze lus van 75 s (overvloeier 4 s), 96 kbit/s  (spel v3.69)
//   speeltuin: Sounds\achtergrond\speeltuin.mp3 (4 min 15, zacht opgenomen) -> de stukken 61-98 s en 122-165,5 s (zonder harde
//           uitschieters) achter elkaar, lus van 72,5 s (overvloeiers 4 s), 80 kbit/s  (spel v3.96)
//   keuken: een mix van Sounds\achtergrond\keuken1, keuken2 en keuken3.mp3 -> lus van 90 s, 80 kbit/s  (spel v4.21)
//         - zacht onder alles door: het doorlopende bakgeluid (keuken2), links en rechts een ander stukje.
//         - daarboven om de beurt de losse geluiden uit keuken1 (in vijf stukken geknipt, de stiltes eruit) en keuken3,
//           met rustige momenten ertussen; harde tikken afgevlakt, de twee stukken die op stromend water lijken extra zacht.
//   Allemaal even luid gemaakt als het natuurgeluid van het startscherm (-23 LUFS).
// Het geluid hoort bij het level zelf (het staat in het level in het levelboek), niet bij het levelnummer:
// verschuif je een level in de editor, dan gaat zijn geluid gewoon mee.
// =====================================================================
const ACHTERGRONDGELUIDEN = {
  natuur: { naam: 'Natuur', lus: [0.1, 56.552] },
  wind:   { naam: 'Wind',   lus: [0.1, 38.744] },
  planeet: { naam: 'Planeet', lus: [0.1, 68.0] },   // (spel v2.77)
  donder:  { naam: 'Donder',  lus: [0.1, 70.0] },    // (spel v2.78)
  woestijn: { naam: 'Woestijn', lus: [0.1, 29.39] }, // (spel v2.78)
  grot:    { naam: 'Grot',     lus: [0.1, 18.3] },   // (spel v2.79)
  natuur2: { naam: 'Natuur 2', lus: [0.1, 31.95] },  // (spel v2.79)
  stad:    { naam: 'Stad',     lus: [0.1, 46.0] },   // (spel v2.79)
  oorlog:  { naam: 'Oorlog',   lus: [0.1, 83.0] },   // (spel v2.80)
  nacht:   { naam: 'Nacht',    lus: [0.1, 56.0] },   // (spel v2.80)
  lava:    { naam: 'Lava',     lus: [0.1, 17.03] },  // (spel v2.80)
  racing:  { naam: 'Racing',   lus: [0.1, 25.8] },   // (spel v2.81)
  middeleeuwen: { naam: 'Middeleeuwen', lus: [0.1, 36.4] },   // (spel v2.82)
  vliegveld:    { naam: 'Vliegveld',    lus: [0.1, 48.0] },   // (spel v2.82)
  bouw:    { naam: 'Bouwplaats', lus: [0.1, 114.7] },  // (spel v2.84) bouw + bouw2
  grot2:     { naam: 'Grot 2',    lus: [0.1, 66.0] },   // (spel v2.85)
  raar:      { naam: 'Raar',      lus: [0.1, 97.0] },   // (spel v2.85)
  industrie: { naam: 'Industrie', lus: [0.1, 90.0] },   // (spel v2.85)
  tornado:   { naam: 'Tornado',   lus: [0.1, 91.0] },   // (spel v2.85) wind met af en toe een sirene
  cicadas:   { naam: 'Cicaden',    lus: [0.1, 67.4] },  // (spel v2.86)
  lowfreq:   { naam: 'Lage tonen', lus: [0.1, 47.8] },  // (spel v2.86)
  berghut:   { naam: 'Berghut',    lus: [0.1, 135.2] }, // (spel v2.86)
  computer:  { naam: 'Computer',   lus: [0.1, 97.3] },  // (spel v2.87) mix van comp1 t/m comp5
  zee:       { naam: 'Zee',        lus: [0.1, 71.1] },  // (spel v2.88)
  poolwind:  { naam: 'Poolwind',   lus: [0.1, 34.1] },  // (spel v3.18) poolwind.mp3 (40 s, ebt weg): 0-37 s, lus van 34 s (overvloeier 3 s)
  bergen:    { naam: 'Bergen',     lus: [0.1, 75.1] },  // (spel v3.69) bergen.mp3 (5 min): stuk 145,5-224,5 s, lus van 75 s (overvloeier 4 s)
  speeltuin: { naam: 'Speeltuin',  lus: [0.1, 72.6] },  // (spel v3.96) speeltuin.mp3 (4 min 15): 61-98 s + 122-165,5 s, lus van 72,5 s
  keuken:    { naam: 'Keuken',     lus: [0.1, 90.1] },  // (spel v4.21) mix van keuken1 t/m keuken3, lus van 90 s
};
// =====================================================================
// (spel v3.6, editor v2.63) GLAS EN STAAL (Arjen, Manhattan)
// - Staal: het geraamte van een glazen toren. Gaat nooit kapot, door niets en niemand (ook niet door een bom).
// - Glas: ramen. Elk stuk glas dat door staal, ander terrein of een raamscheiding is omringd, is één raam.
//   Gaat er iets van een raam kapot, dan versplintert het hele raam (Bomby, een kopstoot van Rocky, een mijn).
// - Een raamscheiding is een onzichtbaar lijntje tussen twee kolommen (in de editor een stippellijn). Het scheidt
//   alleen de ramen: als de ramen kapot zijn, lopen de o's er gewoon doorheen.
// - Het glas wordt half over het staal eromheen getekend: zolang de ramen heel zijn, zie je het geraamte niet.
// In het levelbestand: T = staal, L = blauw glas, N = groen glas, U = goud glas;
// raamscheidingen: [[x, y0, y1], ...] = een lijntje links van kolom x, van rij y0 tot en met y1.
// =====================================================================
const GLAS_TEKENS = { L: 1, N: 2, U: 3 };
const GLAS_KLEUREN = [null,
  { naam: 'Blauw glas', boven: [168, 214, 242], onder: [38, 92, 158], rand: 'rgba(16,40,72,.7)', scherf: [200, 232, 255] },
  { naam: 'Groen glas', boven: [178, 226, 206], onder: [30, 104, 92], rand: 'rgba(12,52,44,.7)', scherf: [206, 248, 228] },
  { naam: 'Goud glas',  boven: [250, 226, 150], onder: [146, 96, 34], rand: 'rgba(80,48,10,.7)', scherf: [255, 240, 190] }
];
// lijst [[x, y0, y1], ...] -> Set van blokjes (y*W + x) met een scheiding aan de linkerkant
function scheidingSet(lijst, W, H){
  const s = new Set();
  for(const d of lijst || []){
    if(!Array.isArray(d) || d.length < 3) continue;
    const x = d[0] | 0, a = Math.max(0, Math.min(d[1], d[2]) | 0), b = Math.min(H - 1, Math.max(d[1], d[2]) | 0);
    if(x <= 0 || x >= W) continue;
    for(let y = a; y <= b; y++) s.add(y*W + x);
  }
  return s;
}
// Set -> lijst [[x, y0, y1], ...] (aaneengesloten rijen worden één lijntje)
function scheidingLijst(set, W){
  const perKolom = new Map();
  for(const k of set){ const x = k % W, y = (k - x)/W; if(!perKolom.has(x)) perKolom.set(x, []); perKolom.get(x).push(y); }
  const uit = [];
  for(const x of [...perKolom.keys()].sort((a, b) => a - b)){
    const ys = perKolom.get(x).sort((a, b) => a - b);
    let a = ys[0], v = ys[0];
    for(let i = 1; i <= ys.length; i++){
      if(i < ys.length && ys[i] === v + 1){ v = ys[i]; continue; }
      uit.push([x, a, v]); if(i < ys.length){ a = v = ys[i]; }
    }
  }
  return uit;
}
// welke ramen zijn er? glasOp(x, y) = 0 (geen glas) of de kleur (1-3). Uit: id per blokje (-1 = geen raam) en de ramen zelf.
// (spel v3.20, editor v2.73) SCHIJNNADEN (Arjen, het ramenlevel): een lijntje dat eruitziet als de rand tussen twee
// ramen, maar ze niet scheidt. Zo lijkt een raam dat stiekem drie verdiepingen diep is (of doorloopt naar opzij)
// precies op een rijtje gewone ramen. Pas na de kopstoot of de boor weet de speler hoe het zit.
// - staand: [[x, y0, y1], ...] = een naad links van kolom x (net als een raamscheiding, maar het raam loopt door)
// - liggend: [[y, x0, x1], ...] = een naad door het midden van rij y. Die rij is glas waar anders een stalen spant zou
//   zitten; de naad ligt precies waar de rand tussen twee ramen boven en onder een spant zou liggen.
// In het levelbestand: schijnnaden: { staand: [...], liggend: [...] }
// (spel v3.22, editor v2.74) LIGGENDE RAAMSCHEIDING (Arjen: Roby moet ook binnen in de toren iets te doen hebben):
// twee ramen die zonder staal op elkaar liggen en toch twee aparte ramen zijn. De rij waar anders de stalen spant zit,
// is glas en hoort bij het onderste raam. Zolang het bovenste raam heel is, ziet het er precies uit als een spant
// (het bovenste raam steekt er een half blokje over). Breekt het bovenste raam, dan staan de o's op het glas van het
// onderste: daar kan Roby doorheen boren. In het levelbestand: raamscheidingenLiggend: [[y, x0, x1], ...]
// (y = de bovenste rij van het onderste raam; de scheiding ligt tussen rij y-1 en rij y).
function liggendSet(lijst, W, H){
  const h = new Set();
  for(const d of lijst || []){
    if(!Array.isArray(d) || d.length < 3) continue;
    const y = d[0] | 0, a = Math.max(0, Math.min(d[1], d[2]) | 0), b = Math.min(W - 1, Math.max(d[1], d[2]) | 0);
    if(y < 0 || y >= H) continue;
    for(let x = a; x <= b; x++) h.add(y*W + x);
  }
  return h;
}
function nadenSet(sn, W, H, ls){
  return { v: scheidingSet(sn && sn.staand, W, H), h: liggendSet(sn && sn.liggend, W, H), hs: liggendSet(ls, W, H) };
}
// Set (y*W + x) -> [[y, x0, x1], ...] (aaneengesloten stukjes in een rij worden één lijntje)
function liggendLijst(set, W){
  const ks = [...set].sort((a, b) => a - b), uit = [];
  for(let i = 0; i < ks.length; i++){
    const y = Math.floor(ks[i]/W), x0 = ks[i] - y*W; let x1 = x0;
    while(i + 1 < ks.length && ks[i + 1] === y*W + x1 + 1 && x1 + 1 < W){ x1++; i++; }
    uit.push([y, x0, x1]);
  }
  return uit;
}
function maakRamen(W, H, glasOp, scheiding, naden){
  const id = new Int32Array(W*H).fill(-1), lijst = [];
  for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){
    const k0 = y*W + x, kl = glasOp(x, y);
    if(!kl || id[k0] >= 0) continue;
    const r = { nr: lijst.length, kleur: kl, cellen: [], x0: x, x1: x, y0: y, y1: y }, rij = [k0];
    id[k0] = r.nr;
    while(rij.length){
      const k = rij.pop(), cx = k % W, cy = (k - cx)/W;
      r.cellen.push(k);
      if(cx < r.x0) r.x0 = cx; if(cx > r.x1) r.x1 = cx; if(cy < r.y0) r.y0 = cy; if(cy > r.y1) r.y1 = cy;
      const buren = [];
      if(cx > 0 && !(scheiding && scheiding.has(k))) buren.push(k - 1);
      if(cx < W - 1 && !(scheiding && scheiding.has(k + 1))) buren.push(k + 1);
      const hs = naden && naden.hs;   // (v3.22) liggende raamscheiding: niet over de grens tussen rij y-1 en y
      if(cy > 0 && !(hs && hs.has(k))) buren.push(k - W);
      if(cy < H - 1 && !(hs && hs.has(k + W))) buren.push(k + W);
      for(const j of buren){ if(id[j] >= 0) continue; const jx = j % W, jy = (j - jx)/W; if(glasOp(jx, jy) !== kl) continue; id[j] = r.nr; rij.push(j); }
    }
    lijst.push(r);
  }
  if(naden && !naden.hs) naden.hs = new Set();
  return { id, lijst, naden: (naden && (naden.v.size || naden.h.size || naden.hs.size)) ? naden : null };
}
// (spel v3.81, editor v3.20) SCHUIN GLAS (Arjen, het Louvre): glas en staal met een schuine kant van 45 graden.
// Voor de spelregels blijven het gewone blokjes; langs de schuine kant tekenen we van elk blokje maar een halve
// (een driehoek). Soorten (de schuine kant van het gebouw, van buiten gezien):
//   1 = links, loopt omhoog naar binnen (/)     2 = rechts, loopt omhoog naar binnen (\)
//   3 = links, hangend (omgekeerde piramide)    4 = rechts, hangend
// Regels: op 1 en 2 kan niemand omhoog lopen (omdraaien) en wie erop landt glijdt eraf. Rocky geeft schuin glas geen
// kopstoot; recht glas wel. Roby vliegt eroverheen en boort de ruit onder zijn punt kapot.
// In het levelbestand: schuinglas: [[x, y, soort, n], ...] = n blokjes vanaf (x, y), telkens een kolom naar binnen.
const SCHUIN_DX = [0, 1, -1, 1, -1], SCHUIN_DY = [0, -1, -1, 1, 1];   // de stap naar het volgende blokje van de schuine kant
let schuinVak = null;   // (x, y) -> soort (0 = gewoon blokje). Wordt gezet door het spel en de editor.
const schuinOp = (x, y) => schuinVak ? schuinVak(x, y) : 0;
function schuinMap(lijst, sleutel){
  const m = new Map();
  for(const d of lijst || []){
    if(!Array.isArray(d) || d.length < 4 || !(d[2] >= 1 && d[2] <= 4)) continue;
    const t = d[2] | 0, n = Math.min(400, d[3] | 0);
    for(let i = 0; i < n; i++) m.set(sleutel((d[0] | 0) + i*SCHUIN_DX[t], (d[1] | 0) + i*SCHUIN_DY[t]), t);
  }
  return m;
}
// een schuin blokje moet aan de buitenkant vrij liggen: zit daar ook glas of staal, dan is het een gewoon blokje
const schuinVrij = (t, x, y, bouw) => !bouw(x - SCHUIN_DX[t], y) && !bouw(x, y + SCHUIN_DY[t]);
// de vier hoeken van een (stukje) blokje, met de buitenkant van de schuine kant eraf gesneden
function schuinPunten(t, x, y, BL, x0, y0, x1, y1){
  const p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  if(!t) return p;
  // afstand tot de schuine lijn; >= 0 is de kant die blijft
  const cx = x*BL, cy = y*BL, f = ([a, b]) => { const u = a - cx, v = b - cy; return t === 1 ? u + v - BL : t === 2 ? v - u : t === 3 ? u - v : BL - u - v; };
  const uit = [];
  for(let i = 0; i < 4; i++){
    const a = p[i], b = p[(i + 1) % 4], fa = f(a), fb = f(b);
    if(fa >= 0) uit.push(a);
    if((fa > 0 && fb < 0) || (fa < 0 && fb > 0)){ const k = fa/(fa - fb); uit.push([a[0] + (b[0] - a[0])*k, a[1] + (b[1] - a[1])*k]); }
  }
  return uit.length >= 3 ? uit : [];
}
// de schuine lijn van een blokje: twee punten
const schuinLijn = (t, x, y, BL) => (t === 1 || t === 4) ? [x*BL, (y + 1)*BL, (x + 1)*BL, y*BL] : [x*BL, y*BL, (x + 1)*BL, (y + 1)*BL];
// heeft dit raam (of het staal er vlak naast) een schuine kant?
function raamHeeftSchuin(r, W){
  if(!schuinVak) return false;
  for(const k of r.cellen){ const x = k % W, y = (k - x)/W; for(let j = -1; j <= 1; j++) for(let i = -1; i <= 1; i++) if(schuinVak(x + i, y + j)) return true; }
  return false;
}
// een raam met een schuine kant: elk blokje en elk stukje dat over het staal steekt apart, bijgesneden langs de schuine lijn
function tekenSchuinRaam(c, r, ramen, W, H, BL, staalOp, kl){
  const vorm = new Path2D(), randen = new Path2D(), lijst = new Path2D(), half = BL/2;
  let yb = Infinity, yo = -Infinity, xl = Infinity, xr = -Infinity;
  const zelf = (ax, ay) => ax >= 0 && ay >= 0 && ax < W && ay < H && ramen.id[ay*W + ax] === r.nr;
  const stuk = (cx, cy, x0, y0, x1, y1) => {
    const p = schuinPunten(schuinOp(cx, cy), cx, cy, BL, x0, y0, x1, y1); if(!p.length) return;
    p.forEach(([a, b], i) => { if(i) vorm.lineTo(a, b); else vorm.moveTo(a, b); if(a < xl) xl = a; if(a > xr) xr = a; if(b < yb) yb = b; if(b > yo) yo = b; });
    vorm.closePath();
  };
  // een randje, maar niet voorbij de schuine lijn
  const rand = (cx, cy, x0, y0, x1, y1) => {
    const t = schuinOp(cx, cy);
    if(t){ const [ax, ay, bx, by] = schuinLijn(t, cx, cy, BL), k = (by - ay)/(bx - ax);
      if(y0 === y1){ const s = ax + (y0 - ay)/k; if(t === 1 || t === 3){ x0 = Math.max(x0, s); } else { x1 = Math.min(x1, s); } if(x1 <= x0) return; }
      else { const s = ay + (x0 - ax)*k; if(t <= 2) y0 = Math.max(y0, s); else y1 = Math.min(y1, s); if(y1 <= y0) return; } }
    randen.moveTo(x0, y0); randen.lineTo(x1, y1);
  };
  for(const k of r.cellen){
    const x = k % W, y = (k - x)/W, X = x*BL, Y = y*BL, X1 = X + BL, Y1 = Y + BL, t = schuinOp(x, y);
    stuk(x, y, X, Y, X1, Y1);
    const li = staalOp(x - 1, y), re = staalOp(x + 1, y), bo = staalOp(x, y - 1), on = staalOp(x, y + 1);
    if(li) stuk(x - 1, y, X - half, Y, X, Y1);
    if(re) stuk(x + 1, y, X1, Y, X1 + half, Y1);
    if(bo) stuk(x, y - 1, X, Y - half, X1, Y);
    if(on) stuk(x, y + 1, X, Y1, X1, Y1 + half);
    if(!t || (t === 2 || t === 4)) if(!zelf(x - 1, y)) rand(li ? x - 1 : x, y, li ? X - half : X + 0.3, Y, li ? X - half : X + 0.3, Y1);
    if(!t || (t === 1 || t === 3)) if(!zelf(x + 1, y)) rand(re ? x + 1 : x, y, re ? X1 + half : X1 - 0.3, Y, re ? X1 + half : X1 - 0.3, Y1);
    if(!t || t >= 3) if(!zelf(x, y - 1)) rand(x, bo ? y - 1 : y, X, bo ? Y - half : Y + 0.3, X1, bo ? Y - half : Y + 0.3);
    if(!t || t <= 2) if(!zelf(x, y + 1)) rand(x, on ? y + 1 : y, X, on ? Y1 + half : Y1 - 0.3, X1, on ? Y1 + half : Y1 - 0.3);
    if(t){
      const [ax, ay, bx, by] = schuinLijn(t, x, y, BL); lijst.moveTo(ax, ay); lijst.lineTo(bx, by);
      // het glas loopt ook langs de schuine kant een half blokje over de punt van een stalen vloer heen
      for(const s of [1, -1]){
        const px = x + s*SCHUIN_DX[t], py = y + s*SCHUIN_DY[t];
        if(schuinOp(px, py) !== t || !staalOp(px, py)) continue;
        const naarOnder = py > y, y0 = naarOnder ? py*BL : py*BL + half;
        if((t <= 2) === naarOnder) stuk(px, py, px*BL, y0, (px + 1)*BL, y0 + half);
        const [qx, qy, wx, wy] = schuinLijn(t, px, py, BL), mx = (qx + wx)/2, my = (qy + wy)/2;
        const ex = px < x ? Math.max(qx, wx) : Math.min(qx, wx), ey = naarOnder ? Math.min(qy, wy) : Math.max(qy, wy);
        lijst.moveTo(mx, my); lijst.lineTo(ex, ey);
      }
    }
  }
  tekenRuit(c, kl, vorm, randen, xl, xr, yb, yo, r.x0, r.y0, BL);
  c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(52,60,72,.95)'; c.lineWidth = 2; c.stroke(lijst);   // een dunne stalen lijst langs de schuine kant
  c.strokeStyle = 'rgba(214,226,238,.8)'; c.lineWidth = 0.7; c.stroke(lijst); c.restore();
}
// =====================================================================
// (spel v3.98, editor v3.32) HELLINGEN van elk materiaal (Arjen): geen los object meer, maar gewoon landschap.
// Voor de spelregels zijn het gewone blokjes (zwakke muur, printplaat, ijs, staal...), dus graven, boren, opblazen en
// haken volgen vanzelf uit het materiaal. Erbovenop komt een merkteken langs de schuine kant: daar tekenen we een
// strakke schuine lijn in plaats van trapjes. Er zijn twee hoeken, met elke lengte:
//   flauw (1 omhoog per 2 opzij): gewoon op en af lopen.   steil (2 omhoog per 1 opzij): omdraaien, of eraf glijden.
// Soort: 1 = flauw, omhoog naar rechts   2 = flauw, omhoog naar links   3 = steil naar rechts   4 = steil naar links.
// Eén stap van de helling is één driehoek over twee blokjes: het gemerkte blokje (vast) en het 'restje' (een leeg blokje
// waar nog een puntje van de helling in steekt): bij flauw ernaast aan de lage kant, bij steil erboven.
// In het levelbestand: hellingen: [[x, y, soort, n], ...] = n stappen, vanaf de voet.
// =====================================================================
const HEL_DX = [0, 2, -2, 1, -1], HEL_DY = [0, -1, -1, -2, -2], HEL_R = [0, 1, -1, 1, -1];
let HEL = null;   // de hellingen van het level dat nu open is: { W, merk, rest, rand, lijst }, of null
let helVast = null;   // (x, y) -> ligt hier een blokje landschap waar een helling van gemaakt kan zijn? (spel en editor zetten dit)
const helOp = (x, y) => { if(!HEL || x < 0 || y < 0 || x >= HEL.W) return 0; const t = HEL.merk.get(y*HEL.W + x); return t && helVast(x, y) ? t : 0; };
// hoort dit lege blokje bij een helling? Dan het gemerkte blokje [x, y] waar het bij hoort (of null)
function helRest(x, y){
  if(!HEL || x < 0 || y < 0 || x >= HEL.W) return null;
  const k = HEL.rest.get(y*HEL.W + x); if(k === undefined) return null;
  const mx = k % HEL.W, my = (k - mx)/HEL.W, t = helOp(mx, my);
  return t && (t > 2 || helVast(x, y + 1)) ? [mx, my] : null;
}
const helRand = (x, y) => !!HEL && HEL.rand.has(y*HEL.W + x);   // leeg blokje vlak naast een helling (daar geen afronding)
function helMap(lijst, sleutel){
  const m = new Map();
  for(const d of lijst || []){
    if(!Array.isArray(d) || d.length < 4 || !(d[2] >= 1 && d[2] <= 4)) continue;
    const t = d[2] | 0, n = Math.min(400, d[3] | 0);
    for(let i = 0; i < n; i++) m.set(sleutel((d[0] | 0) + i*HEL_DX[t], (d[1] | 0) + i*HEL_DY[t]), t);
  }
  return m;
}
// merk: iterable van [x, y, soort]. vol(x, y) = ligt hier landschap? Een merkteken telt alleen als de schuine kant vrij ligt.
function maakHellingen(merken, W, H, vol){
  const h = { W, merk: new Map(), rest: new Map(), rand: new Set(), lijst: [] };
  for(const [x, y, t] of merken){
    if(x < 0 || y < 0 || x >= W || y >= H || !vol(x, y) || vol(x, y - 1) || vol(x - HEL_R[t], y)) continue;
    h.merk.set(y*W + x, t); h.lijst.push([x, y, t]);
    const rx = t > 2 ? x : x - HEL_R[t], ry = t > 2 ? y - 1 : y;
    if(rx >= 0 && rx < W && ry >= 0) h.rest.set(ry*W + rx, y*W + x);
  }
  for(const [x, y, t] of h.lijst) for(let j = -2; j <= 1; j++) for(let i = -2; i <= 2; i++){
    const a = x + i, b = y + j; if(a >= 0 && b >= 0 && a < W && b < H && !h.rest.has(b*W + a)) h.rand.add(b*W + a); }
  return h.lijst.length ? h : null;
}
// de schuine lijn van één stap: [voet x, voet y, top x, top y] in spelpixels
const helLijn = (t, x, y, BL) => t === 1 ? [(x - 1)*BL, (y + 1)*BL, (x + 1)*BL, y*BL] : t === 2 ? [(x + 2)*BL, (y + 1)*BL, x*BL, y*BL]
                               : t === 3 ? [x*BL, (y + 1)*BL, (x + 1)*BL, (y - 1)*BL] : [(x + 1)*BL, (y + 1)*BL, x*BL, (y - 1)*BL];
// waar staan voeten op de helling? x en voetY in spelpixels; null = hier is geen helling
function helVoet(x, voetY, BL){
  if(!HEL) return null;
  const bx = Math.floor(x/BL), r = Math.round(voetY/BL);
  let t = helOp(bx, r), mx = bx, my = r;
  if(!t){ const m = helRest(bx, r - 1); if(!m || m[1] !== r - 1) return null; [mx, my] = m; t = helOp(mx, my); if(!t || t > 2) return null; }
  const [ax, ay, tx, ty] = helLijn(t, mx, my, BL);
  return ay + (ty - ay)*(x - ax)/(tx - ax);
}
// het hele aaneengesloten stuk steile helling bij dit blokje, in dezelfde vorm als een hellingobject
function helSteil(x, y){
  const t = helOp(x, y); if(t < 3) return null;
  const d = HEL_R[t]; let a = 0, b = 0;   // a = stappen omlaag, b = stappen omhoog
  while(helOp(x - d*(a + 1), y + 2*(a + 1)) === t) a++;
  while(helOp(x + d*(b + 1), y - 2*(b + 1)) === t) b++;
  const n = a + b + 1;
  return { soort: 'vlak', richting: d, b: n, h: 2*n, x: d > 0 ? x - a : x - b, y: y - 2*b - 1 };
}
const helStapRij = (hl, bx) => hl.y + hl.h - 1 - 2*(hl.richting > 0 ? bx - hl.x : hl.x + hl.b - 1 - bx);   // het gemerkte blokje in deze kolom
// hoe elke soort eruitziet langs de schuine kant: [dikte, kleur] van buiten naar binnen
const HEL_STIJL = {
  grond:   { boven: [[3, '#5f9e43'], [1, '#7dbb55']], gras: true, rand: 'rgba(40,22,10,.35)' },
  planeet: { boven: [[1.5, 'rgba(255,190,250,.7)'], [0.6, 'rgba(200,255,110,.85)']], rand: 'rgba(55,10,65,.4)' },
  snoep:   { boven: [[2.5, '#ffd3e6'], [1, '#ffffff']], rand: 'rgba(90,40,10,.35)' },
  rots:    { boven: [[1, 'rgba(255,255,255,.35)']], rand: 'rgba(20,20,20,.32)' },
  ijs:     { boven: [[1.2, 'rgba(255,255,255,.9)']], rand: 'rgba(60,95,95,.35)' },
  steen:   { boven: [[1, 'rgba(255,255,255,.4)']], rand: 'rgba(20,20,20,.32)' },
  muur:    { boven: [[1, 'rgba(255,225,190,.55)']], rand: 'rgba(60,25,10,.35)' },
  hout:    { boven: [[1, 'rgba(226,170,120,.55)']], rand: 'rgba(24,10,4,.5)' },   // (v4.24)
  chip:    { boven: [[1, 'rgba(220,255,200,.6)']], rand: 'rgba(10,40,10,.45)' },
  staal:   { boven: [[1, 'rgba(200,214,230,.6)']], rand: 'rgba(10,14,20,.5)' }
};
// tekenen, nadat de gewone blokjes er al staan. stijlOp(x, y) = { naam, vul } of null; openOp(x, y): 0 = vast, 1 = leeg of
// water, 2 = vuur (dat staat al op het vel en blijft staan). vak (in blokjes) = alleen dit stukje.
function tekenHellingen(c, BL, stijlOp, openOp, vak){
  if(!HEL) return;
  const doe = [];
  for(const [x, y, t] of HEL.lijst){
    if(vak && (x < vak.k0 - 2 || x > vak.k1 + 2 || y < vak.r0 - 2 || y > vak.r1 + 2)) continue;
    if(!helOp(x, y)) continue;
    const st = stijlOp(x, y); if(!st) continue;
    const r = HEL_R[t], rx = t > 2 ? x : x - r, ry = t > 2 ? y - 1 : y, m = helRest(rx, ry), open = openOp(rx, ry);
    doe.push({ x, y, t, r, rx, ry, st, rest: !!m && open > 0, open, lijn: helLijn(t, x, y, BL) });
  }
  for(const h of doe){
    c.clearRect(h.x*BL, h.y*BL, BL, BL); if(h.rest && h.open === 1) c.clearRect(h.rx*BL, h.ry*BL, BL, BL);
    const [ax, ay, tx, ty] = h.lijn;
    c.save(); c.beginPath(); c.rect(h.x*BL, h.y*BL, BL, BL); if(h.rest) c.rect(h.rx*BL, h.ry*BL, BL, BL); c.clip();
    c.fillStyle = h.st.vul; c.beginPath(); c.moveTo(ax, ay); c.lineTo(tx, ty); c.lineTo(tx, ay); c.closePath(); c.fill();
    c.fillStyle = HEL_STIJL[h.st.naam].rand;   // donker randje waar de helling ophoudt
    if(openOp(h.x + h.r, h.y)) c.fillRect(h.r > 0 ? (h.x + 1)*BL - 0.75 : h.x*BL, ty, 0.75, ay - ty);
    if(openOp(h.x, h.y + 1)) c.fillRect(h.x*BL, ay - 0.75, BL, 0.75);
    c.restore();
    // onder of naast het restje ligt een blokje dat dacht dat het aan de lucht lag: zijn randje weghalen
    if(h.rest){ const bx = h.t > 2 ? h.x + h.r : h.rx, by = h.t > 2 ? h.ry : h.ry + 1, s = helOp(bx, by) ? null : stijlOp(bx, by);
      if(s && s.strak){ c.fillStyle = s.vul; if(h.t > 2) c.fillRect(h.r > 0 ? bx*BL : (bx + 1)*BL - 1, by*BL, 1, BL); else c.fillRect(bx*BL, by*BL, BL, 1); } }
  }
  for(const h of doe){   // de bovenlaag (gras, glans, glazuur) als een strook langs de lijn
    const [ax, ay, tx, ty] = h.lijn, l = Math.hypot(tx - ax, ty - ay), nx = -(ty - ay)/l*h.r, ny = Math.abs(tx - ax)/l;
    c.save(); c.beginPath();
    for(let j = -1; j <= 1; j++) for(let i = -1; i <= 1; i++){ const a = h.x + i, b = h.y + j; if((a === h.rx && b === h.ry && h.rest) || !openOp(a, b)) c.rect(a*BL, b*BL, BL, BL); }
    if(h.t < 3) for(let j = 0; j <= 1; j++) if(!openOp(h.rx - h.r, h.ry + j)) c.rect((h.rx - h.r)*BL, (h.ry + j)*BL, BL, BL);
    c.clip();
    for(const [d, kleur] of HEL_STIJL[h.st.naam].boven){
      c.fillStyle = kleur; c.beginPath(); c.moveTo(ax, ay); c.lineTo(tx, ty); c.lineTo(tx + nx*d, ty + ny*d); c.lineTo(ax + nx*d, ay + ny*d); c.closePath(); c.fill();
    }
    c.restore();
    if(HEL_STIJL[h.st.naam].gras && h.rest) for(let i = 0; i < 2; i++){   // sprietjes, zoals op de gewone grond
      const q = ruis(h.x*7 + i, h.y*3 + i*11); if(q <= 0.5) continue;
      const f = (i + q)/2; c.fillStyle = '#5f9e43'; c.fillRect(ax + (tx - ax)*f - 0.5, ay + (ty - ay)*f - 2, 1, 2);
    }
  }
}
// =====================================================================
// (spel v3.87, editor v3.23) STEKELMUUR (Arjen): een muur waar je maar van één kant doorheen kunt. Eén gegroeid geheel,
// getekend door ChatGPT (Images\stekelmuur.png). De schubben en stekels wijzen de kant op waarin je erdoorheen kunt:
// je graaft, boort of blaast vanaf de gladde kant. Aan de stekelkant komt niemand erin, ook niet wie betoverd is.
// Richting: 1 = naar rechts (>), 2 = naar links (<), 3 = omhoog (^), 4 = omlaag (v). Eén tekening; de code spiegelt en draait.
// stekelOp(x, y) = richting of 0. vol(x, y) = zit daar iets vasts (dan geen stekels en geen golvende rand).
const STEKEL_DX = [0, 1, -1, 0, 0], STEKEL_DY = [0, 0, 0, -1, 1];
const STEKEL_IN = 20, STEKEL_UIT = 16, STEKEL_BREED = 24;   // spelpixels: deel van de stekeltekening in de muur, erbuiten, en de ruimte voor twee stekels ((v3.89) Arjen: dubbel zoveel stekels, 10 blokjes = 6)
// (spel v3.93, editor v3.25) TECHMUUR (Arjen): dezelfde spelregels, maar met pantserplaten en metalen pinnen (Images\techmuur.png).
// De stekelmuur is soort 1 t/m 4 (rechts, links, omhoog, omlaag), de techmuur soort 5 t/m 8 in dezelfde volgorde.
const isTechSoort = s => s > 4, stekelRichting = s => s > 4 ? s - 4 : s;
const TECH_B = 5, TECH_H = 3, TECH_PIN_IN = 2.1;   // een plaat is 5 blokjes breed en ongeveer 3 hoog (met twee pinnen); de kraag van een pin zit 2,1 spelpixel in de muur
const techVul = new Image(), techPunt = new Image();
techVul.src = 'plaatjes/tech_vul.webp'; techPunt.src = 'plaatjes/tech_punt.webp';
const stekelVul = new Image(), stekelPunt = new Image();
stekelVul.src = 'plaatjes/stekel_vul.webp'; stekelPunt.src = 'plaatjes/stekel_punt.webp';
function naStekelPlaatjes(fn){ for(const i of [stekelVul, stekelPunt, techVul, techPunt]) if(!i.complete) i.addEventListener('load', fn); }
// van gedraaide (u, v) naar gewone blokjes en terug; u loopt met de stekels mee
const stekelXY = (d, u, v) => d === 1 ? [u, v] : d === 2 ? [-u - 1, v] : d === 3 ? [v, -u - 1] : [v, u];
const stekelUV = (d, x, y) => d === 1 ? [x, y] : d === 2 ? [-x - 1, y] : d === 3 ? [-y - 1, x] : [y, x];
const STEKEL_DRAAI = [null, [1, 0, 0, 1], [-1, 0, 0, 1], [0, -1, 1, 0], [0, 1, 1, 0]];
// de aaneengesloten rijtjes stekels: sleutel 'x,y' -> [eerste v, aantal]. Zo krijgt elke muur hele stekels, netjes verdeeld.
function maakStekelRijen(W, H, stekelOp, vol){
  const rijen = new Map();
  for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){
    const s = stekelOp(x, y), d = stekelRichting(s); if(!s || rijen.has(x + ',' + y)) continue;
    const [u, v] = stekelUV(d, x, y), voor = w => { const [a, b] = stekelXY(d, u, w), [p, q] = stekelXY(d, u + 1, w); return stekelOp(a, b) === s && !vol(p, q); };
    if(!voor(v)) continue;
    let a = v, b = v; while(voor(a - 1)) a--; while(voor(b + 1)) b++;
    for(let w = a; w <= b; w++){ const [p, q] = stekelXY(d, u, w); rijen.set(p + ',' + q, [a, b - a + 1]); }
  }
  // (v3.93) techmuur: waar de platen liggen. Per blokje: de voorkant (u), de bovenste rij en de hoogte van de muur daar.
  // Eén keer bepaald, zodat de platen niet verspringen als er later een gat in de muur komt.
  rijen.platen = new Map();
  for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){
    const s = stekelOp(x, y); if(!isTechSoort(s)) continue;
    const d = stekelRichting(s), op = (u, v) => stekelOp(...stekelXY(d, u, v)) === s, [u, v] = stekelUV(d, x, y);
    let f = u, a = v, b = v; while(op(f + 1, v)) f++;
    while(op(f, a - 1)) a--; while(op(f, b + 1)) b++;
    rijen.platen.set(x + ',' + y, [f, a, b - a + 1]);
  }
  return rijen;
}
function tekenStekels(c, W, H, BL, stekelOp, vol, rijen, vak){
  const x0 = vak ? Math.max(0, vak.k0) : 0, x1 = vak ? Math.min(W - 1, vak.k1) : W - 1, y0 = vak ? Math.max(0, vak.r0) : 0, y1 = vak ? Math.min(H - 1, vak.r1) : H - 1;
  const per = [null, [], [], [], [], [], [], [], []]; let iets = false;
  for(let y = y0; y <= y1; y++) for(let x = x0; x <= x1; x++){ const d = stekelOp(x, y); if(d){ per[d].push([x, y]); iets = true; } }
  if(!iets) return;
  for(let s = 1; s <= 8; s++){
    if(!per[s].length) continue;
    const d = stekelRichting(s), tech = isTechSoort(s);
    const golf = tech ? () => 0.6 : t => 0.9 + 0.9*Math.sin(t*Math.PI/12);   // de gladde kant golft zacht; bij de techmuur is hij recht
    const op = (u, v) => { const [x, y] = stekelXY(d, u, v); return stekelOp(x, y) === s; }, dicht = (u, v) => { const [x, y] = stekelXY(d, u, v); return vol(x, y); };
    c.save(); c.transform(...STEKEL_DRAAI[d], 0, 0);
    const vorm = new Path2D(), rand = new Path2D(), punten = [];
    for(const [x, y] of per[s]){
      const [u, v] = stekelUV(d, x, y), U = u*BL, V = v*BL;
      if(!dicht(u + 1, v)){ punten.push([u, v, x + ',' + y]); if(!tech && op(u - 1, v)) continue; }   // voorkant: alleen de stekeltekening (bij 1 blokje dik ook een vulling)
      const li = !dicht(u - 1, v), bo = !dicht(u, v - 1), on = !dicht(u, v + 1), p = [];
      const b0 = bo ? golf(U)*0.7 : 0, b1 = bo ? golf(U + BL)*0.7 : 0, o0 = on ? golf(U + 7)*0.7 : 0, o1 = on ? golf(U + BL + 7)*0.7 : 0;
      p.push([U + (li ? golf(V) : 0), V + b0], [U + BL, V + b1], [U + BL, V + BL - o1], [U + (li ? golf(V + BL) : 0), V + BL - o0]);
      if(li) p.push([U + golf(V + BL/2), V + BL/2]);
      p.forEach(([a, b], i) => i ? vorm.lineTo(a, b) : vorm.moveTo(a, b)); vorm.closePath();
      if(li){ rand.moveTo(...p[3]); rand.lineTo(...p[4]); rand.lineTo(...p[0]); }
      if(bo){ rand.moveTo(...p[0]); rand.lineTo(...p[1]); }
      if(on){ rand.moveTo(...p[2]); rand.lineTo(...p[3]); }
    }
    if(tech) c.fillStyle = '#33475d';
    else if(stekelVul.complete && stekelVul.naturalWidth){ const pt = c.createPattern(stekelVul, 'repeat'); pt.setTransform(new DOMMatrix().scale(64/stekelVul.naturalWidth)); c.fillStyle = pt; }
    else c.fillStyle = '#1f7a78';
    c.fill(vorm);
    if(tech) tekenTechPlaten(c, per[s], d, BL, rijen);
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = tech ? 'rgba(12,20,32,.85)' : 'rgba(6,40,46,.7)'; c.lineWidth = 1.4; c.stroke(rand);
    const punt = tech ? techPunt : stekelPunt, IN = tech ? TECH_PIN_IN : STEKEL_IN;
    if(punt.complete && punt.naturalWidth){
      const NW = punt.naturalWidth, NH = tech ? punt.naturalHeight : punt.naturalHeight/2, kort = d === 3 ? 0.6 : 1;   // omhoog wijzende stekels iets korter: daar lopen ze overheen
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      for(const [u, v, k] of punten){
        const rij = rijen.get(k), a = rij ? rij[0] : Math.floor(v/3)*3, n = rij ? rij[1] : 3, aantal = 2*Math.max(1, Math.round(n*BL/STEKEL_BREED)), h = n*BL/aantal;
        let diep = 1; while(diep < 3 && op(u - diep, v)) diep++;
        const face = (u + 1)*BL, V = v*BL;
        c.save(); c.beginPath(); c.rect(face - diep*BL, V, diep*BL + STEKEL_UIT + 1, BL); c.clip();
        for(let i = Math.floor((v - a)*BL/h); i <= Math.floor(((v - a + 1)*BL - 0.01)/h) && i < aantal; i++)
          c.drawImage(punt, 0, tech ? 0 : ((i % 2) + 2) % 2*NH, NW, NH, face - IN*kort, a*BL + i*h, (IN + STEKEL_UIT)*kort, h);
        c.restore();
      }
    }
    c.restore();
  }
}
// (v3.93) de pantserplaten van de techmuur: vanaf de pinnen naar achteren, een heel aantal over de hoogte van de muur
function tekenTechPlaten(c, vakjes, d, BL, rijen){
  if(!techVul.complete || !techVul.naturalWidth) return;
  const B = TECH_B*BL; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  for(const [x, y] of vakjes){
    const [u, v] = stekelUV(d, x, y), [f, a, n] = (rijen.platen && rijen.platen.get(x + ',' + y)) || [u, Math.floor(v/TECH_H)*TECH_H, TECH_H];
    const h = n*BL/Math.max(1, Math.round(n/TECH_H)), X = (f + 1)*BL - (Math.floor((f - u)/TECH_B) + 1)*B;
    c.save(); c.beginPath(); c.rect(u*BL, v*BL, BL, BL); c.clip();
    for(let i = Math.floor((v - a)*BL/h + 0.001); a*BL + i*h < (v + 1)*BL - 0.01; i++) c.drawImage(techVul, X, a*BL + i*h, B, h);
    c.restore();
  }
}
// Komt een knal bij (px, rv) (rv = de rij van de vloer waarop de bom ligt) vanaf de gladde kant bij dit blokje? Van het
// blokje terug tegen de stekels in tot waar de muur begint: die gladde kant moet naar de knal toe liggen.
// (v4.1) Arjen: ook het stuk van een staande muur dat lager ligt dan de bom (die lag boven op een helling naast de muur).
function stekelKnal(x, y, px, rv, stekelOp){
  const d = stekelOp(x, y); let a = x, b = y;
  while(stekelOp(a - STEKEL_DX[d], b - STEKEL_DY[d]) === d){ a -= STEKEL_DX[d]; b -= STEKEL_DY[d]; }
  return d === 1 ? a >= px - 0.5 : d === 2 ? a + 1 <= px + 0.5 : d === 3 ? b <= rv - 3 : b >= rv;
}
// één blokje staal: donker metaal met een lichte bovenrand en klinknageltjes
function tekenStaalBlok(c, x, y, BL, staalOp){
  const px = x*BL, py = y*BL, sch = schuinOp(x, y);
  if(sch){   // (v3.81) de punt van een vloer langs schuin glas
    c.fillStyle = 'rgb(74,82,94)'; c.beginPath(); schuinPunten(sch, x, y, BL, px, py, px + BL, py + BL).forEach(([a, b], i) => { if(i) c.lineTo(a, b); else c.moveTo(a, b); }); c.closePath(); c.fill();
    const [ax, ay, bx, by] = schuinLijn(sch, x, y, BL); c.strokeStyle = 'rgba(200,214,230,.55)'; c.lineWidth = 0.75; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    return;
  }
  c.fillStyle = 'rgb(74,82,94)'; c.fillRect(px, py, BL, BL);
  c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(px, py + BL*0.35, BL, BL*0.3);   // het lijf van de balk iets lichter
  if(!staalOp(x, y - 1)){ c.fillStyle = 'rgba(200,214,230,.55)'; c.fillRect(px, py, BL, 0.75); }
  if(!staalOp(x, y + 1)){ c.fillStyle = 'rgba(10,14,20,.55)'; c.fillRect(px, py + BL - 0.75, BL, 0.75); }
  if(!staalOp(x - 1, y)){ c.fillStyle = 'rgba(10,14,20,.35)'; c.fillRect(px, py, 0.75, BL); }
  if(!staalOp(x + 1, y)){ c.fillStyle = 'rgba(10,14,20,.45)'; c.fillRect(px + BL - 0.75, py, 0.75, BL); }
  if((x + y) % 2 === 0){ c.fillStyle = 'rgba(190,200,212,.6)'; c.fillRect(px + BL/2 - 0.6, py + BL/2 - 0.6, 1.2, 1.2); }   // klinknagel
}
// de ramen tekenen. vak (optioneel, in blokjes): alleen ramen die daarin vallen.
// Elk raam: kleurverloop (licht boven, donker onder), een zachte weerspiegeling van de lucht, twee schuine
// glansstrepen en een dun randje. Grenst het glas aan staal, dan steekt het een half blokje over het staal heen.
function tekenRamen(c, ramen, W, H, BL, glasOp, staalOp, vak){
  if(!ramen) return;
  const half = BL/2;
  for(const r of ramen.lijst){
    if(r.weg) continue;
    if(vak && (r.x1 < vak.k0 - 1 || r.x0 > vak.k1 + 1 || r.y1 < vak.r0 - 1 || r.y0 > vak.r1 + 1)) continue;
    const kl = GLAS_KLEUREN[r.kleur] || GLAS_KLEUREN[1];
    if(ramen.naden && raamHeeftNaad(r, ramen, W)){ tekenRuitenMetNaden(c, r, ramen, W, BL, staalOp, kl); continue; }   // (v3.20)
    if(raamHeeftSchuin(r, W)){ tekenSchuinRaam(c, r, ramen, W, H, BL, staalOp, kl); continue; }   // (v3.81) schuin glas
    // de vorm: elk blokje, uitgebreid over het staal ernaast
    const vorm = new Path2D(), randen = new Path2D();
    let yb = Infinity, yo = -Infinity, xl = Infinity, xr = -Infinity;
    for(const k of r.cellen){
      const x = k % W, y = (k - x)/W;
      const l = staalOp(x - 1, y) ? half : 0, rr = staalOp(x + 1, y) ? half : 0, b = staalOp(x, y - 1) ? half : 0, o = staalOp(x, y + 1) ? half : 0;
      const x0 = x*BL - l, x1 = (x + 1)*BL + rr, y0 = y*BL - b, y1 = (y + 1)*BL + o;
      vorm.rect(x0, y0, x1 - x0, y1 - y0);
      if(y0 < yb) yb = y0; if(y1 > yo) yo = y1; if(x0 < xl) xl = x0; if(x1 > xr) xr = x1;
      // randjes waar dit raam ophoudt
      const zelf = (ax, ay) => ax >= 0 && ay >= 0 && ax < W && ay < H && ramen.id[ay*W + ax] === r.nr;
      if(!zelf(x - 1, y)){ randen.moveTo(x0 + 0.3, y0); randen.lineTo(x0 + 0.3, y1); }
      if(!zelf(x + 1, y)){ randen.moveTo(x1 - 0.3, y0); randen.lineTo(x1 - 0.3, y1); }
      if(!zelf(x, y - 1)){ randen.moveTo(x0, y0 + 0.3); randen.lineTo(x1, y0 + 0.3); }
      if(!zelf(x, y + 1)){ randen.moveTo(x0, y1 - 0.3); randen.lineTo(x1, y1 - 0.3); }
    }
    tekenRuit(c, kl, vorm, randen, xl, xr, yb, yo, r.x0, r.y0, BL);
  }
}
// één ruit tekenen: kleurverloop, weerspiegeling, glansstrepen en het randje
function tekenRuit(c, kl, vorm, randen, xl, xr, yb, yo, cx0, cy0, BL){
  const kleur = (a, t) => `rgb(${Math.round(a[0] + (kl.onder[0] - a[0])*t)},${Math.round(a[1] + (kl.onder[1] - a[1])*t)},${Math.round(a[2] + (kl.onder[2] - a[2])*t)})`;
  const g = c.createLinearGradient(xl, yb, xl + (xr - xl)*0.25, yo);
  g.addColorStop(0, kleur(kl.boven, 0)); g.addColorStop(0.55, kleur(kl.boven, 0.55)); g.addColorStop(1, kleur(kl.boven, 1));
  c.save();
  c.fillStyle = g; c.fill(vorm);
  c.clip(vorm);
  // weerspiegeling: een lichte gloed bovenin
  const w = c.createLinearGradient(0, yb, 0, yb + Math.min(3*BL, (yo - yb)*0.5));
  w.addColorStop(0, 'rgba(255,255,255,.28)'); w.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = w; c.fillRect(xl, yb, xr - xl, yo - yb);
  // twee schuine glansstrepen (een brede en een smalle), per raam op een eigen plek
  const hgt = yo - yb, sch = hgt*0.6, plek = ((cx0*7 + cy0*13) % 10)/10;
  for(const [pos, br, a] of [[0.18 + plek*0.3, 0.16, 0.2], [0.42 + plek*0.3, 0.07, 0.16]]){
    const bx = xl + (xr - xl)*pos, bb = Math.max(2, (xr - xl)*br);
    c.fillStyle = `rgba(255,255,255,${a})`;
    c.beginPath(); c.moveTo(bx, yb); c.lineTo(bx + bb, yb); c.lineTo(bx + bb - sch, yo); c.lineTo(bx - sch, yo); c.closePath(); c.fill();
  }
  c.restore();
  // het randje van het raam
  c.save(); c.lineWidth = 0.6; c.strokeStyle = kl.rand; c.stroke(randen); c.restore();
}
// (v3.20) zit er in dit raam een schijnnaad?
function raamHeeftNaad(r, ramen, W){
  const n = ramen.naden;
  for(const k of r.cellen){
    if(n.h.has(k) || n.hs.has(k) || n.hs.has(k + W)) return true;   // (v3.22) ook bij een liggende raamscheiding
    if(n.v.has(k) && k % W > 0 && ramen.id[k - 1] === r.nr) return true;
  }
  return false;
}
// (v3.20) een raam met schijnnaden: in halve blokjes verdelen in losse ruiten, en elke ruit tekenen alsof het een
// eigen raam is. Een liggende naad splitst een blokje in een boven- en onderhelft (net als een spant: elk raam steekt
// er een half blokje over), een staande naad loopt langs de rand van een blokje (net als een raamscheiding).
function tekenRuitenMetNaden(c, r, ramen, W, BL, staalOp, kl){
  const n = ramen.naden, half = BL/2, W2 = W*2, stuk = new Map();   // halve blokjes: sleutel sy*W2 + sx -> ruitnummer
  const inRaam = (x, y) => x >= 0 && y >= 0 && x < W && ramen.id[y*W + x] === r.nr;
  const heel = k => k >= 0 && ramen.id[k] >= 0 && !ramen.lijst[ramen.id[k]].weg;   // (v3.22) is het raam op dit blokje nog heel?
  const dicht = k => n.hs.has(k) && heel(k - W);   // (v3.22) bovenste helft hoort er (nog) niet bij: daar ligt het raam erboven overheen
  for(const k of r.cellen){ const x = k % W, y = (k - x)/W; for(let j = dicht(k) ? 1 : 0; j < 2; j++) for(let i = 0; i < 2; i++) stuk.set((2*y + j)*W2 + 2*x + i, -1); }
  // buren van een half blokje (sx, sy) binnen hetzelfde raam, met de naden ertussen
  const s2 = (sx, sy) => sy*W2 + sx;
  const buren = (sx, sy) => {
    const x = sx >> 1, y = sy >> 1, i = sx & 1, j = sy & 1, k = y*W + x, u = [];
    if(i === 0){ u.push([sx + 1, sy]); if(inRaam(x - 1, y) && !n.v.has(k)) u.push([sx - 1, sy]); }
    else { u.push([sx - 1, sy]); if(inRaam(x + 1, y) && !n.v.has(k + 1)) u.push([sx + 1, sy]); }
    if(j === 0){ if(!n.h.has(k)) u.push([sx, sy + 1]); if(inRaam(x, y - 1)) u.push([sx, sy - 1]); }
    else { if(!n.h.has(k) && stuk.has(s2(sx, sy - 1))) u.push([sx, sy - 1]); if(inRaam(x, y + 1)) u.push([sx, sy + 1]); }
    return u;
  };
  const ruiten = [];
  for(const [s0, v0] of stuk){
    if(v0 >= 0) continue;
    const nr = ruiten.length, lijst = [s0], rij = [s0]; stuk.set(s0, nr);
    while(rij.length){
      const s = rij.pop(), sx = s % W2, sy = (s - sx)/W2;
      for(const [bx, by] of buren(sx, sy)){ const b = by*W2 + bx; if(stuk.get(b) === -1){ stuk.set(b, nr); rij.push(b); lijst.push(b); } }
    }
    ruiten.push(lijst);
  }
  ruiten.forEach((lijst, nr) => {
    const vorm = new Path2D(), randen = new Path2D();
    let yb = Infinity, yo = -Infinity, xl = Infinity, xr = -Infinity, sx0 = Infinity, sy0 = Infinity;
    const zelf = (ax, ay) => ax >= 0 && ax < W2 && ay >= 0 && stuk.get(ay*W2 + ax) === nr;
    for(const s of lijst){
      const sx = s % W2, sy = (s - sx)/W2, x = sx >> 1, y = sy >> 1, i = sx & 1, j = sy & 1;
      const ligNaad = n.h.has(y*W + x) || n.hs.has(y*W + x);   // in een naadrij (waar anders staal zou zitten) niet opzij over het staal heen
      const l = (!ligNaad && i === 0 && staalOp(x - 1, y)) ? half : 0, rr = (!ligNaad && i === 1 && staalOp(x + 1, y)) ? half : 0;
      const b = (j === 0 && staalOp(x, y - 1)) ? half : 0;
      const o = (j === 1 && (staalOp(x, y + 1) || (n.hs.has((y + 1)*W + x) && heel((y + 1)*W + x)))) ? half : 0;   // (v3.22) half over de liggende scheiding, net als over een spant
      const x0 = sx*half - l, x1 = (sx + 1)*half + rr, y0 = sy*half - b, y1 = (sy + 1)*half + o;
      vorm.rect(x0, y0, x1 - x0, y1 - y0);
      if(y0 < yb) yb = y0; if(y1 > yo) yo = y1; if(x0 < xl) xl = x0; if(x1 > xr) xr = x1;
      if(sx < sx0) sx0 = sx; if(sy < sy0) sy0 = sy;
      if(!zelf(sx - 1, sy)){ randen.moveTo(x0 + 0.3, y0); randen.lineTo(x0 + 0.3, y1); }
      if(!zelf(sx + 1, sy)){ randen.moveTo(x1 - 0.3, y0); randen.lineTo(x1 - 0.3, y1); }
      if(!zelf(sx, sy - 1)){ randen.moveTo(x0, y0 + 0.3); randen.lineTo(x1, y0 + 0.3); }
      if(!zelf(sx, sy + 1)){ randen.moveTo(x0, y1 - 0.3); randen.lineTo(x1, y1 - 0.3); }
    }
    tekenRuit(c, kl, vorm, randen, xl, xr, yb, yo, Math.ceil(sx0/2), Math.ceil(sy0/2), BL);   // dezelfde glansstrepen als een echt raam op die plek
  });
}
// =====================================================================
// (spel v3.7, editor v2.64) INBOEDEL: kamers achter de ramen van een glazen toren (Arjen, Manhattan).
// Plaatjes: Images\inboedel.png (kantoor, woonkamer, keuken) en inboedel2.png (inloopkast, badkamer, kinderkamer),
// losgeknipt en verkleind tot 192 pixels hoog. Elke kamer is 8 blokjes hoog: precies één verdieping van de Raampartij.
// Een achtergrondobject (de o's lopen erlangs), maar zonder waas: het staat vlak achter het glas.
// Je ziet een kamer alleen binnen het gebouw (waar bij het begin glas of staal zat), dus nooit naast de toren in de lucht.
// In de editor zie je het stuk buiten het gebouw niet (v2.65); staat hij helemaal buiten een gebouw, dan wel doorzichtig.
// =====================================================================
const INBOEDELS = {
  kantoor:     { b: 39, h: 8, img: 'inboedel_kantoor' },
  woonkamer:   { b: 38, h: 8, img: 'inboedel_woonkamer' },
  keuken:      { b: 38, h: 8, img: 'inboedel_keuken' },
  kast:        { b: 19, h: 8, img: 'inboedel_kast' },
  badkamer:    { b: 19, h: 8, img: 'inboedel_badkamer' },
  kinderkamer: { b: 18, h: 8, img: 'inboedel_kinderkamer' }
};
for(const s of Object.values(INBOEDELS)) OBJ_BRON[s.img] = 'plaatjes/' + s.img + '.webp';
let inboedelGebouw = null;   // (x, y) -> hoort dit blokje bij een gebouw? Wordt gezet door het spel en de editor.
// (v3.10) ook een lege ruimte binnen een toren telt als gebouw: een leeg blokje met staal erboven én eronder
// (in dezelfde kolom, hoogstens BINNEN_MAX blokjes ver), zoals een holle penthouse-kamer. Buiten tussen de torens
// is dat er niet (daar zit geen stalen vloer onder en een stalen dak boven).
const BINNEN_MAX = 20;
function isBinnen(x, y, leeg, staal){
  if(!leeg(x, y)) return false;
  let boven = false, onder = false;
  for(let d = 1; d <= BINNEN_MAX && !boven; d++){ if(staal(x, y - d)) boven = true; else if(!leeg(x, y - d)) break; }
  for(let d = 1; d <= BINNEN_MAX && !onder; d++){ if(staal(x, y + d)) onder = true; else if(!leeg(x, y + d)) break; }
  return boven && onder;
}
function tekenInboedel(c, o){
  const s = INBOEDELS[o.maat] || INBOEDELS.kantoor, x = o.x*BLOK, y = o.y*BLOK, b = s.b*BLOK, h = s.h*BLOK;
  const img = objPlaatje(s.img);
  const teken = () => { if(img) c.drawImage(img, x, y, b, h); else { c.fillStyle = 'rgba(200,160,120,.5)'; c.fillRect(x, y, b, h); }
    c.fillStyle = 'rgba(20,16,30,.14)'; c.fillRect(x, y, b, h); };   // een tikje gedempt: de o's blijven goed zichtbaar
  c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  if(o.mini || !inboedelGebouw){ teken(); c.restore(); return; }
  const p = new Path2D(); let iets = false;
  for(let by = o.y; by < o.y + s.h; by++) for(let bx = o.x; bx < o.x + s.b; bx++) if(inboedelGebouw(bx, by)){ p.rect(bx*BLOK, by*BLOK, BLOK, BLOK); iets = true; }
  if(iets){ c.clip(p); teken(); }
  else if(typeof window !== 'undefined' && window.OELIE_EDITOR){ c.globalAlpha *= 0.3; teken(); }   // (v2.65) editor: helemaal buiten een gebouw toch doorzichtig laten zien (anders raak je hem kwijt)
  c.restore();
}
