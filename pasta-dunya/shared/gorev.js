// Gorevler: hikaye zinciri, yan gorevler, zamanli olaylar, altin kirazlar, rozetler.
// Tablolar ve yazilar istemciyle ortak; durum sadece sunucuda degisir (class Gorev) ve oyun kaydina yazilir.
import { TOOLS, FLAVORS, FINISH, sizeFor, volumeFor } from './rules.js';
import { TYPES } from './turler.js';
import { mesafe, sarf, sark } from './kure.js';
import { TURLER } from './canlilar.js';

const { min, max, floor, round } = Math;

// --- Tur kumeleri ---------------------------------------------------------
// Haritada olmayan turler zararsizdir: hedefler bolum baslarken dunyada kalana gore kirpilir
export const KUME = {
  araba: { ad: 'araba', t: ['sedan', 'kompakt', 'pikap', 'taksi', 'polis', 'minibus', 'ambulans', 'yemekarabasi'] },
  buyukarac: { ad: 'büyük araç', t: ['sehirbus', 'kamyon', 'itfaiye', 'traktor', 'ekskavator', 'merdivenaraci', 'bagajarabasi'] },
  ev: { ad: 'ev', t: ['ev', 'ev1', 'ev2', 'ev3', 'ev4', 'dagevi', 'kulubekar', 'kanalevi', 'ahsapev', 'kerpicev', 'japonev'] },
  bina: { ad: 'büyük bina', t: ['ofis', 'ofis6', 'apartman', 'blok', 'hastane', 'okul', 'market', 'itfaiyebina', 'parisbina', 'neonbina', 'depo'] },
  kule: { ad: 'gökdelen', t: ['kule1', 'kule2', 'gokdelen', 'gokdelen7'] },
  agac: { ad: 'ağaç', t: ['mese6', 'cinar', 'akagac', 'hus', 'cam6', 'camkar', 'selvi', 'palmiye', 'kirazagaci'] },
  ufak: { ad: 'sokak eşyası', t: ['cop6', 'musluk6', 'posta6', 'duba6', 'parkmetre', 'saksi6', 'sandalye6', 'dur6', 'kasa6', 'koli', 'fici', 'cuval', 'kap', 'bisiklet'] },
  dukkan: { ad: 'dükkân ya da kafe', t: ['dukkan', 'kafe', 'pazar', 'carsi'] },
  hayvan: { ad: 'çiftlik hayvanı', t: ['tavuk', 'at', 'inek', 'koyun'] },
  tarla: { ad: 'tarla ürünü', t: ['misir', 'balya6', 'ayicicegi', 'korkuluk'] },
  tekne: { ad: 'tekne', t: ['tekne', 'balikci', 'yelkenli6', 'yukgemisi', 'yolcugemisi', 'feribot'] },
  yuk: { ad: 'liman yükü', t: ['konteynerkutu', 'palet'] },
  kumsal: { ad: 'plaj eşyası', t: ['semsiye', 'sezlong', 'kumkale'] },
  iki: { ad: 'bisiklet ya da motosiklet', t: ['bisiklet', 'motosiklet'] },
  lale: { ad: 'çiçek öbeği', t: ['cicek1', 'cicek2', 'lale'] },
  kaya: { ad: 'kaya', t: ['kaya1', 'kaya2', 'kaya3', 'kemer', 'peribacasi'] },
  kaktus: { ad: 'kaktüs', t: ['kaktus'] },
  kardan: { ad: 'kardan adam', t: ['kardanadam'] },
  mantar: { ad: 'mantar', t: ['mantar6'] }, kamp: { ad: 'kamp çadırı', t: ['cadir6'] },
  carpan: { ad: 'lunapark eğlencesi', t: ['donmedolap', 'atlikarinca', 'cadir', 'balon', 'parti', 'kahve', 'lunaparktreni'] },
  vinc: { ad: 'vinç', t: ['limanvinci', 'ekskavator'] },
  tribun: { ad: 'tribün', t: ['tribun', 'isikdiregi', 'kale'] },
  ciftlik: { ad: 'ahır, silo ya da değirmen', t: ['ahir6', 'silo', 'degirmen6', 'yeldegirmeni7', 'sera'] },
  simge: { ad: 'ünlü yapı', t: ['kubbecami', 'taskule', 'askikopru_ayak', 'demirkule', 'zafertaki', 'piramit', 'sfenks', 'pagoda', 'tapinakkapisi', 'heykel', 'heykel_buyuk', 'sato', 'rasathane', 'fener6', 'cesme6', 'roket', 'rampa_roket'] }
};
export const CANLI = { insan: 'insan', hayvan: 'hayvan', arac: 'hareketli araç', tren: 'tren vagonu', ucak: 'uçan araç', gemi: 'gemi' };
// --- Hikaye: koyden butun dunyaya. Adim turleri asagidaki YAZI tablosunda --------------
export const HIKAYE = [
  { ad: 'İlk lokma', not: 'Bu dünya pastadan. Büyümenin tek yolu yemek.', is: [{ k: 'lokma', n: 10 }, { k: 'lezzetler', n: 2 }] },
  { ad: 'Atıştırmalıklar', not: 'Küçük şeylerle başla, kaldırımlar açık büfe.', is: [{ k: 'ye', g: 'ufak', n: 5 }, { k: 'boy', n: 1.5 }] },
  { ad: 'Doğru alet', not: 'Her alet farklı iz bırakır. Kaşık derin, bıçak uzun keser.', is: [{ k: 'alet', a: 'kasik', n: 10 }, { k: 'boy', n: 2.2 }, { k: 'alet', a: 'servis', n: 6 }] },
  { ad: 'Komşu ziyareti', not: 'Komşuya gidilir, evi tadılır.', is: [{ k: 'bolge', b: 'mahalle', n: 15 }, { k: 'tat', g: 'ev', n: 3 }, { k: 'canli', s: 'insan', n: 5 }] },
  { ad: 'Göl kenarında piknik', not: 'Örtü gerekmez, göl de pasta.', is: [{ k: 'bolge', b: 'gol', n: 20 }, { k: 'devir', n: 3 }] },
  { ad: 'Lunapark bileti', not: 'Bütün oyuncaklar bedava ve tatlı.', is: [{ k: 'bolge', b: 'lunapark', n: 20 }, { k: 'tat', g: 'carpan', n: 4 }, { k: 'boy', n: 5 }] },
  { ad: 'Maç günü', not: 'Uzatmalara kalmadan tribünleri bitir.', is: [{ k: 'bolge', b: 'stadyum', n: 20 }, { k: 'tat', g: 'tribun', n: 4 }] },
  { ad: 'İstanbal sofrası', not: 'Simit, çay, bir de kubbe.', is: [{ k: 'bolge', b: 'istanbal', n: 40 }, { k: 'tat', g: 'dukkan', n: 8 }, { k: 'canli', s: 'insan', n: 40 }] },
  { ad: 'Kekhattan trafiği', not: 'Yolu açmanın lezzetli bir yolu var.', is: [{ k: 'bolge', b: 'kekhattan', n: 40 }, { k: 'ye', g: 'araba', n: 15 }, { k: 'boy', n: 11 }] },
  { ad: 'Liman boşaltma', not: 'Yükü indir, gemiyi de ye.', is: [{ k: 'bolge', b: 'liman', n: 25 }, { k: 'ye', g: 'yuk', n: 20 }] },
  { ad: 'Lale mevsimi', not: 'Ova baştan başa çiçek, hepsi şekerden.', is: [{ k: 'bolge', b: 'laleova', n: 25 }, { k: 'ye', g: 'lale', n: 60 }] },
  { ad: 'Hasat zamanı', not: 'Tarladan sofraya, arada durak yok.', is: [{ k: 'bolge', b: 'ciftlik', n: 25 }, { k: 'ye', g: 'tarla', n: 60 }, { k: 'tat', g: 'ciftlik', n: 4 }] },
  { ad: 'Parfe’de akşam', not: 'Kafeler açık, hesabı kimse istemiyor.', is: [{ k: 'bolge', b: 'parfe', n: 40 }, { k: 'tat', g: 'simge', n: 2 }, { k: 'boy', n: 17 }] },
  { ad: 'Amsterbadem kanalları', not: 'Bisikletler kıyıda, kanallar jöle.', is: [{ k: 'bolge', b: 'amsterbadem', n: 40 }, { k: 'ye', g: 'iki', n: 60 }, { k: 'boy', n: 26 }] },
  { ad: 'Son çağrı', not: 'Uçuşlar iptal, ikram bol.', is: [{ k: 'bolge', b: 'havalimani', n: 30 }, { k: 'canli', s: 'ucak', n: 2 }] },
  { ad: 'Dondurmalp zirvesi', not: 'Zirve pudra şekeri değil, ama yakın.', is: [{ k: 'bolge', b: 'dondurmalp', n: 40 }, { k: 'ye', g: 'kardan', n: 15 }] },
  { ad: 'Moçikyo ışıkları', not: 'Tabelalar yanıyor, menü çok uzun.', is: [{ k: 'bolge', b: 'mocikyo', n: 40 }, { k: 'ye', g: 'bina', n: 10 }, { k: 'boy', n: 38 }] },
  { ad: 'Kahvire sıcağı', not: 'Kum sandığın şey kahveli kek.', is: [{ k: 'bolge', b: 'kahvire', n: 40 }, { k: 'ye', g: 'kaktus', n: 30 }, { k: 'bolge', b: 'kanyon', n: 25 }] },
  { ad: 'Sufle Yanardağı', not: 'Kabarmış, sönmeden ye.', is: [{ k: 'bolge', b: 'yanardag', n: 30 }, { k: 'boy', n: 58 }] },
  { ad: 'Geri sayım', not: 'Uzay üssünde herkes gökyüzüne bakıyor, sana değil.', is: [{ k: 'bolge', b: 'uzay', n: 25 }, { k: 'tat', g: 'kule', n: 10 }] },
  { ad: 'Kabuğun dibi', not: 'Altta parlayan bir şey var.', is: [{ k: 'derin', n: 10 }, { k: 'lezzetler', n: 18 }] },
  { ad: 'Dünyayı bitir', not: 'Geriye kırıntı kalmasın.', is: [{ k: 'oran', n: .5 }, { k: 'oran', n: FINISH }] }
];

const TT = (g, n) => KUME[g] ? KUME[g].ad : TYPES[g]?.name || g;
const tane = n => (n < 10 && n % 1 ? n.toFixed(1).replace('.', ',') : String(round(n)));
// Adimin ekrandaki yazisi. bolgeAd: kimlikten ada
export function yazi(i, bolgeAd = id => id) {
  switch (i.k) {
    case 'lokma': return `Lokma al`;
    case 'boy': return `${tane(i.n)}× boya ulaş`;
    case 'ye': return `Bitir: ${TT(i.g)}`;
    case 'tat': return `Tadına bak: ${TT(i.g)}`;
    case 'alet': return `Lokma al: ${TOOLS.find(t => t.id === i.a).name}`;
    case 'canli': return `Ye: ${CANLI[i.s]}`;
    case 'bolge': return `Lokma al: ${bolgeAd(i.b)}`;
    case 'lezzet': return `Bul ve ye: ${FLAVORS[i.f][0]}`;
    case 'lezzetler': return 'Farklı lezzet tat';
    case 'devir': return 'Altını oyup devir';
    case 'derin': return `${i.n} metre derine in`;
    case 'seri': return 'Üst üste farklı lezzet ye';
    case 'oran': return i.n >= FINISH ? 'Dünyayı bitir' : 'Dünyanın yarısını ye';
    case 'kiraz': return 'Altın kiraz topla';
  }
  return '';
}
// Sayac yazisi
export const sayac = (i, p) => i.k === 'boy' ? `${tane(floor(p * 10) / 10)} / ${tane(i.n)}×` : i.k === 'oran' ? `%${tane(floor(p * 1000) / 10)} / %${round(i.n * 100)}` : i.k === 'derin' ? `${floor(p)} / ${i.n} m` : `${min(i.n, floor(p))} / ${i.n}`;
export const tamam = (i, p) => p >= i.n - 1e-9;
export const uyar = (i, o) => (KUME[i.g] ? KUME[i.g].t.includes(o.t) : o.t === i.g);
// Bolge hedefi: haritanin sectigi bakis yeri (bak). Sinirin disinda ya da suda kalirsa merkeze dogru ilk uygun yer
export function bolgeYeri(P, b, world) {
  let x = b.x, z = b.z; if (b.bak) for (let t = 0; t <= 1; t += .05) { const u = sark(b.bak[0] + sarf(b.x - b.bak[0]) * t), v = sark(b.bak[1] + sarf(b.z - b.bak[1]) * t); if (P.bolge(u, v) === b.id && P.lakeDist(u, v) > 1) { x = u; z = v; break; } }
  return [x, world.origHeight(x, z) + 4, z];
}
// Adimin dunyada en yakin hedefi: [x, y, z] ya da null (istemcide yol gostermek icin)
export function hedef(i, world, pos, yenen = null) {
  if (i.k === 'ye' || i.k === 'tat') { let b = null, m = 1e18; for (const o of world.objects) if (o && !o.gone && !o.from && uyar(i, o) && !(i.k === 'tat' && (yenen?.includes(o.id) || o.own))) { const d = mesafe(o.wx, o.wz, pos[0], pos[2]); if (d < m) { m = d; b = o; } } return b && [b.wx, b.wy + b.ay, b.wz]; }
  if (i.k === 'bolge') { const L = (world.plan.bolgeler || []).filter(b => b.id === i.b).sort((a, b) => mesafe(a.x, a.z, pos[0], pos[2]) - mesafe(b.x, b.z, pos[0], pos[2])); return L[0] ? bolgeYeri(world.plan, L[0], world) : null; }
  if (i.k === 'lezzet') { let b = null, m = 1e18; for (const o of world.objects) if (o && !o.gone && !o.from && o.p.type.flavor === i.f) { const d = mesafe(o.wx, o.wz, pos[0], pos[2]); if (d < m) { m = d; b = o; } } return b && [b.wx, b.wy + b.ay, b.wz]; }
  return null;
}

// --- Rozetler (kisiye ozel) -------------------------------------------------
export const ROZET = [
  ['ilk', 'İlk ısırık', 'Bir lokma al', s => s.bites, 1], ['yuz', 'Isındın', '100 lokma al', s => s.bites, 100], ['bin', 'Demir çene', '1000 lokma al', s => s.bites, 1000], ['ucbin', 'Durdurulamaz', '3000 lokma al', s => s.bites, 3000],
  ['lez10', 'Tadımcı', '10 farklı lezzet tat', s => s.flavors.length, 10], ['lez20', 'Gurme', '20 lezzetin hepsini tat', s => s.flavors.length, 20], ['seri5', 'Karışık tabak', '5 farklı lezzeti üst üste ye', s => s.seriEn || 0, 5],
  ['dev5', 'Oduncu', '5 şey devir', s => s.dev || 0, 5], ['dev40', 'Yıkım ekibi', '40 şey devir', s => s.dev || 0, 40], ['alet6', 'Çatal bıçak takımı', '6 farklı aletle ye', s => bit(s.al), 6], ['alet12', 'Usta aşçı', '12 aletin hepsiyle ye', s => bit(s.al), 12],
  ['bol7', 'Gezgin', '7 bölgede lokma al', s => bit(s.bo), 7], ['bol24', 'Haritayı yedin', '24 bölgenin hepsinde lokma al', s => bit(s.bo), 24], ['kir3', 'Kiraz avcısı', '3 altın kiraz bul', s => s.kz || 0, 3], ['kir10', 'Kiraz kralı', '10 altın kiraz bul', s => s.kz || 0, 10],
  ['derin', 'Madenci', '10 metre derinde lokma al', s => s.de || 0, 10], ['can20', 'Kalabalık sofra', '20 canlı ye', s => s.cn || 0, 20], ['can300', 'Şehir efsanesi', '300 canlı ye', s => s.cn || 0, 300], ['ucak', 'Uçak modu', 'Uçan bir şeyi ye', s => s.uc || 0, 1], ['kombo', 'Çığlık korosu', '25 canlıyı ardı ardına ye', s => s.ko || 0, 25], ['olay3', 'Parti insanı', '3 olayda pay sahibi ol', s => s.ol || 0, 3], ['bitir50', 'Tabak temizleyici', '50 şeyi son lokmasına kadar bitir', s => s.bit || 0, 50]
];
const bit = v => { let n = 0; for (v = v | 0; v; v &= v - 1) n++; return n; };

// --- Olaylar (zamanli, takimca) ----------------------------------------------
export const OLAY = {
  altin: { ad: 'Altın lokma', not: 'Işıldayan noktadan ilk lokmayı kapın.', sure: 80 },
  kriz: { ad: 'Tatlı krizi', not: 'Süre bitmeden hep birlikte yiyin.', sure: 75 },
  cesit: { ad: 'Karışık tabak', not: 'Süre dolmadan takımca farklı lezzetler yiyin.', sure: 80 }
};
export const KIRAZ_PUAN = 5, YAN_PUAN = 5; // kac kirazda / kac yan gorevde bir puan

// --- Sunucu -------------------------------------------------------------------
export class Gorev {
  constructor(game, d = {}) {
    this.g = game; this.w = game.world; this.b = d.b || 0; this.p = d.p || []; this.t = d.t || []; this.yan = d.yan || []; this.no = d.no || 0; this.kz = d.kz || []; this.pu = d.pu || 0; this.pr = d.pr || 0; this.yn = d.yn || 0; this.lez = d.lez || [];
    this.olay = null; this.sonra = 150; this.saat = 0; this.out = []; this.dirty = true; this.bids = (this.w.plan.bolgeler || []).map(b => b.id).filter((v, i, a) => a.indexOf(v) === i); this.n = d.n || null; if (!this.n) this.kur();
  }
  kayit() { const { b, p, t, n, yan, no, kz, pu, pr, yn, lez } = this; return { b, p, t, n, yan, no, kz, pu, pr, yn, lez }; }
  bolgeAd(id) { return (this.w.plan.bolgeler || []).find(b => b.id === id)?.ad || id; }
  rand(k) { const x = Math.sin((this.no + 1) * 127.1 + k * 311.7 + this.g.bites.length * .013) * 43758.5453; return x - floor(x); }
  kalan(i) { if (i.k === 'canli') return this.g.nufus?.kalan()[i.s]?.[0] || 0; let n = 0; for (const o of this.w.objects) if (o && !o.gone && !o.from && uyar(i, o) && !(i.k === 'tat' && o.own)) n++; return n; }
  // Bolum baslarken sayilar dunyada kalana gore kirpilir: zaten yenmis seyler yolu tikamaz
  kur() {
    const H = HIKAYE[this.b]; this.p = []; this.t = []; this.n = []; if (!H) return; const top = [...new Set(Object.values(this.g.stats).flatMap(s => s.flavors))];
    H.is.forEach((i, k) => { this.n[k] = i.k === 'ye' || i.k === 'tat' || i.k === 'canli' ? min(i.n, floor(this.kalan(i) * .7)) : i.n; this.p[k] = i.k === 'lezzetler' ? top.length : i.k === 'boy' ? this.g.size : 0; this.t[k] = []; }); this.dirty = true;
  }
  adimlar() { return (HIKAYE[this.b]?.is || []).map((i, k) => ({ ...i, n: this.n[k] })); }
  // Odul: v kadar buyume (boyun yuzdesi) ve puan
  odul(yuzde, puan, m) { const S = this.g.size, M = this.w.max; this.pr += max(0, volumeFor(min(M, S * (1 + yuzde)), M) - volumeFor(S, M)); this.pu += puan; this.dirty = true; const seker = this.g.yet?.odul(m) || 0; this.out.push({ t: 'odul', puan, seker, size: this.g.size, ...m }); }
  isle(L, P, T, e) { // L adimlar, P ilerleme, T gorulen kimlikler
    L.forEach((i, k) => {
      const v = P[k]; if (tamam(i, v)) return;
      switch (i.k) {
        case 'lokma': if (e.lokma) P[k]++; break; case 'boy': P[k] = this.g.size; break; case 'oran': P[k] = this.w.ratio; break;
        case 'alet': if (e.lokma && TOOLS[e.tool]?.id === i.a) P[k]++; break; case 'bolge': if (e.lokma && e.bolge === i.b) P[k]++; break;
        case 'ye': for (const o of e.gone || []) if (!o.from && uyar(i, o)) P[k]++; break; case 'tat': for (const o of e.objs || []) if (!o.from && uyar(i, o) && !T[k].includes(o.id)) { T[k].push(o.id); P[k]++; } break;
        case 'canli': P[k] += e.canli?.[i.s] || 0; break; case 'lezzet': if (e.fl?.includes(i.f)) P[k]++; break; case 'lezzetler': if (e.toplam) P[k] = max(v, e.toplam); break; case 'devir': P[k] += e.felled || 0; break;
        case 'derin': if (e.derin > v) P[k] = min(i.n, e.derin); break; case 'seri': P[k] = max(v, e.seri || 0); break; case 'kiraz': if (e.kiraz) P[k]++; break;
      } if (P[k] !== v) this.dirty = true;
    });
  }
  // Her basarili lokmadan sonra. st: oyuncunun istatistigi, r: World.bite sonucu
  lokma(p, st, b, r, felled, canli = null, kombo = 0) {
    const yut = b.k === 'yut'; if (yut) b = { c: p.pos, tool: -1, r: this.g.size * .2 };
    const bolge = this.w.plan.bolge?.(b.c[0], b.c[2]) || null, fl = [...new Set(r.parts.map(q => q[1]))], derin = yut ? 0 : max(0, this.w.origHeight(b.c[0], b.c[2]) - b.c[1]);
    if (!yut) st.al = (st.al || 0) | 1 << b.tool; if (bolge) st.bo = (st.bo || 0) | 1 << this.bids.indexOf(bolge); st.dev = (st.dev || 0) + felled; st.de = max(st.de || 0, round(derin)); st.bit = (st.bit || 0) + r.gone.filter(o => !o.from).length;
    const L = st.seriL || []; if (!yut) st.seriL = [...L.slice(L.indexOf(fl[0]) + 1), fl[0]]; st.seriL ||= []; st.seri = st.seriL.length; st.seriEn = max(st.seriEn || 0, st.seri); // ayni lezzet tekrar gelince seri ondan sonrasindan sayilir
    for (const f of fl) if (!this.lez.includes(f)) this.lez.push(f);
    let cn = null; if (canli?.length) { cn = {}; for (const [, no] of canli) { const c = TURLER[no].sinif; cn[c] = (cn[c] || 0) + 1; } st.cn = (st.cn || 0) + canli.length; st.uc = (st.uc || 0) + (cn.ucak || 0); st.ko = max(st.ko || 0, kombo); }
    const e = { lokma: !yut, canli: cn, tool: b.tool, bolge, gone: r.gone, objs: yut ? r.gone : r.objs, fl, felled, derin, seri: st.seri, toplam: this.lez.length }; this.uygula(e);
    const O = this.olay; if (O) { (O.kim ||= new Set()).add(p.pid); if (O.k === 'kriz') O.p += r.vol; else if (O.k === 'cesit') { for (const f of fl) if (!O.fl.includes(f)) O.fl.push(f); O.p = O.fl.length; } else if (mesafe(b.c[0], b.c[2], O.at[0], O.at[2]) < b.r * 2.5 + 1.2 + O.r && b.c[1] > O.at[1] - b.r * 4 - 6) { O.p = 1; O.by = st.name; } if (O.p >= O.n) this.olayBitti(true); this.dirty = true; }
    this.rozet(p, st);
  }
  uygula(e) {
    const L = this.adimlar(); this.isle(L, this.p, this.t, e); for (const y of this.yan) if (!y.son) { this.isle([y], y.P, y.T, e); if (tamam(y, y.P[0])) { y.son = this.saat; this.yn++; this.odul(.02, this.yn % YAN_PUAN ? 0 : 1, { k: 'yan', ad: yazi(y, id => this.bolgeAd(id)), kalan: this.yn % YAN_PUAN ? YAN_PUAN - this.yn % YAN_PUAN : 0 }); } }
    if (L.length && L.every((i, k) => tamam(i, this.p[k]))) { const H = HIKAYE[this.b]; this.b++; this.odul(.05, 1, { k: 'hikaye', ad: H.ad, no: this.b }); this.kur(); }
  }
  rozet(p, st) { st.rz ||= []; for (const [id, ad, , f, n] of ROZET) if (!st.rz.includes(id) && f(st) >= n) { st.rz.push(id); this.odul(.004, 0, { k: 'rozet', ad, id, pid: p.pid }); } }
  // Yan gorev sec: boyuna uygun, dunyada yeterince kalmis seyler
  yeniYan() {
    const S = this.g.size, r = k => this.rand(k), var_ = this.yan.map(y => y.k + (y.g || y.b || y.a || y.s || '')), ps = this.g.konumlar?.() || [], yakin = o => !ps.length || ps.some(p => mesafe(o.wx, o.wz, p[0], p[2]) < 60 + S * 14); this.no++;
    const say = new Map(); for (const o of this.w.objects) if (o && !o.gone && !o.from && o.t !== 'zemin' && yakin(o)) say.set(o.t, (say.get(o.t) || 0) + 1);
    const T = [...say].filter(([t, n]) => n >= 3 && TYPES[t]), v = t => TYPES[t].vol6 ??= this.w.objects.find(o => o?.t === t)?.p.volume || 1, lok = (S * .16) ** 3 * 6, ufak = T.filter(([t]) => v(t) < lok * 14 && v(t) > lok * .15 && !var_.includes('ye' + t)), iri = T.filter(([t]) => v(t) >= lok * 8 && !var_.includes('tat' + t)), sec = (L, k) => L[floor(r(k) * L.length)];
    const uz = b => ps.length ? min(...ps.map(p => mesafe(b.x, b.z, p[0], p[2]))) : 0, yakinB = (this.w.plan.bolgeler || []).slice().sort((a, b) => uz(a) - uz(b)).slice(0, 6).map(b => b.id); // yan gorev dunyanin obur ucuna yollamasin
    const top = TOOLS.filter(t => S >= t.at), L = [
      () => { const q = sec(ufak, 2); return q && { k: 'ye', g: q[0], n: min(floor(q[1] * .7), 2 + floor(r(3) * 4)) }; }, () => { const q = sec(iri, 2); return q && { k: 'tat', g: q[0], n: min(floor(q[1] * .7), 3 + floor(r(3) * 4)) }; },
      () => ({ k: 'alet', a: sec(top, 2).id, n: 12 + 2 * floor(r(3) * 5) }), () => this.bids.length ? { k: 'bolge', b: sec(yakinB, 2), n: 15 } : null, () => { const c = sec(['insan', 'insan', 'hayvan', 'arac'], 2), k = this.kalan({ k: 'canli', s: c }); return S > 1.4 && k > 20 ? { k: 'canli', s: c, n: c === 'insan' ? 5 + floor(r(3) * 4) * (S > 8 ? 5 : 2) : 3 + floor(r(3) * 3) } : null; }, () => ({ k: 'seri', n: 3 + floor(r(3) * 2) }), () => S > 1.6 ? { k: 'devir', n: 2 + floor(r(3) * 3) } : null,
      () => { const f = floor(r(2) * FLAVORS.length); return T.some(([t]) => TYPES[t].flavor === f) ? { k: 'lezzet', f, n: 8 } : null; }, () => this.kz.length < (this.w.plan.kirazlar || []).length - 1 ? { k: 'kiraz', n: 1 } : null];
    for (let d = 0; d < 14; d++) { const y = L[floor(this.rand(d + 20) * L.length)](); if (y && y.n >= 1 && !this.yan.some(o => o.k === y.k && (o.k === 'devir' || o.k === 'seri' || o.k === 'kiraz' || (o.g || o.b || o.a || o.s || o.f) === (y.g || y.b || y.a || y.s || y.f)))) return { ...y, id: this.no, P: [0], T: [[]] }; this.no++; }
    return { k: 'lokma', n: 25, id: this.no, P: [0], T: [[]] };
  }
  olayBasla(ps) {
    const S = this.g.size, k = ['altin', 'kriz', 'cesit'][floor(this.rand(40) * 3)], O = { k, p: 0, kalan: OLAY[k].sure, kim: new Set() }; this.no++;
    if (k === 'kriz') { O.n = max(.02, (volumeFor(S * (1 + .05 + .025 * ps.length), this.w.max) - volumeFor(S, this.w.max)) * .5); } else if (k === 'cesit') { O.n = min(FLAVORS.length, 5 + ps.length); O.fl = []; }
    else { const q = ps[floor(this.rand(41) * ps.length)]; let at = null; for (let d = 0; d < 40 && !at; d++) { const a = this.rand(50 + d) * 6.283, R = (14 + 26 * this.rand(90 + d)) * min(16, max(1, S ** .8)), x = sark(q[0] + Math.cos(a) * R), z = sark(q[2] + Math.sin(a) * R); if (this.w.plan.lakeDist(x, z) < 1) continue; const y = this.w.floorAt(x, z, 200, .4); if (y > this.w.origHeight(x, z) - 6) at = [x, y, z].map(v => round(v * 100) / 100); } if (!at) return; O.at = at; O.n = 1; O.r = .4 * S; }
    this.olay = O; this.dirty = true; this.out.push({ t: 'olay', k });
  }
  olayBitti(oldu) { const O = this.olay; this.olay = null; this.sonra = 170 + 90 * this.rand(60); if (oldu) { for (const pid of O.kim) { const s = this.g.stats[pid]; if (s) s.ol = (s.ol || 0) + 1; } this.odul(.035, 1, { k: 'olay', ad: OLAY[O.k].ad, by: O.by }); } else this.out.push({ t: 'odul', k: 'kacti', ad: OLAY[O.k].ad, puan: 0, size: this.g.size }); this.dirty = true; }
  // Saniyede birkac kez. oyuncular: [{pid, name, pos}]
  tik(dt, oyuncular) {
    if (this.g.done || !oyuncular.length) return; this.saat += dt; const S = this.g.size, K = this.w.plan.kirazlar || [];
    for (const p of oyuncular) K.forEach(([x, z], i) => { if (this.kz.includes(i) || mesafe(p.pos[0], p.pos[2], x, z) > .9 + S * .55) return; this.kz.push(i); const st = this.g.player(p.pid); st.kz = (st.kz || 0) + 1; const n = this.kz.length; this.odul(.012, n % KIRAZ_PUAN ? 0 : 1, { k: 'kiraz', ad: p.name, i, n, top: K.length }); this.uygula({ kiraz: true, toplam: this.lez.length }); this.rozet(p, st); });
    // 'yapildi' yazisi birkac saniye gorunsun, sonra yenisi gelsin
    this.yan = this.yan.filter(y => { if (y.son != null && this.saat - y.son > 5) { this.dirty = true; return false; } return true; }); for (let i = this.yan.length; i < 3; i++) { this.yan.push(this.yeniYan()); this.dirty = true; }
    // Yenecek kadar kalmadiysa yan gorev degisir; hikaye adimi kirpilir
    if ((this.bak = (this.bak || 0) + dt) > 6) { this.bak = 0; for (const y of this.yan) if (y.son == null && (y.k === 'ye' || y.k === 'tat' || y.k === 'canli') && this.kalan(y) < y.n - y.P[0]) { y.son = this.saat - 5; } this.adimlar().forEach((i, k) => { if ((i.k === 'ye' || i.k === 'tat' || i.k === 'canli') && !tamam(i, this.p[k]) && this.kalan(i) < i.n - this.p[k]) { this.n[k] = max(0, floor(this.p[k] + this.kalan(i))); this.dirty = true; } }); this.uygula({ toplam: this.lez.length }); }
    if (this.olay) { this.olay.kalan -= dt; if (this.olay.kalan <= 0) this.olayBitti(false); } else if ((this.sonra -= dt) <= 0 && this.b > 0) { this.sonra = 30; this.olayBasla(oyuncular.map(p => p.pos)); }
  }
  gorunum() { const O = this.olay; return { pu: this.pu, b: this.b, n: this.n, p: this.p.map(v => round(v * 1e3) / 1e3), tt: this.t.map(L => L.slice(-60)), yan: this.yan.map(({ P, T, son, ...y }) => ({ ...y, p: P[0], ok: son != null || undefined })), kz: this.kz, yn: this.yn, lez: this.lez, olay: O && { k: O.k, p: O.k === 'kriz' ? O.p / O.n : O.p, n: O.k === 'kriz' ? 1 : O.n, kalan: round(O.kalan), at: O.at } }; }
  // Gonderilecekler: odul/olay iletileri ve (degistiyse) guncel durum
  al() { const o = this.out; this.out = []; if (this.dirty) { this.dirty = false; o.push({ t: 'gorev', g: this.gorunum() }); } return o; }
}
