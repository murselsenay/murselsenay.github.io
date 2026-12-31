// Canlilar: sunucu ile sayfanin ortak dili. Kim var (TUR), nasil hareket eder (parca), hangi hatlar uzerinde (hatlariKur), telde nasil gider.
// Sayi baslangicta bellidir, yeniden dogmaz. Kararlari nufus.js (sunucu) verir; sayfa yalniz parcalari oynatir (canli.js).
//
// Parca: bir canlinin su andan sonraki hareketi. Ortak saatle herkes ayni yeri bulur; yalniz degisince telden gecer.
//   DUR     a, b = x, z   c = yon   (y verilirse havada/yuksekte)
//   HAT     a = s0  b = hat no  c = yana kayma  v = hiz (eksi: geri)  sure = kac sn sonra durur (0: hic)
//   CIZ     a = cizelge kaymasi (sn)  b = hat no  c = yana kayma  v = geride kalan yol (m; vagon)        -> isiklara, duraklara uyan sefer
//   SERBEST a, b = x0, z0  c = yon  v = hiz  sure  (y verilirse o yukseklikte ucar)
//   ICERDE  a = bindigi aracin no'su: gorunmez
// Yon: 0 = +z (guney), sin/cos(yon) = x/z. Insan modellerinin onu +z, araclarin onu +x'tir.
import { sarf, sark } from './kure.js';
import { TYPES } from './turler.js';
import { Hat, graf, tur, seritHatti, cizelge, doldur, trafik, yolda, trenCizelgesi, DEVIR, DT } from './canliyol.js';
const { sin, cos, atan2, min, max, floor, round, sqrt, abs, PI } = Math;

export const DUR = 0, HAT = 1, CIZ = 2, SERBEST = 3, ICERDE = 4;
// Haller: govdenin ne yaptigi
export const HAL = { YURU: 0, BEKLE: 1, BAK: 2, KAC: 3, YORGUN: 4, DUSTU: 5, SAKLAN: 6, KORK: 7, OTUR: 8, SALLA: 9, SIREN: 10, KORNA: 11, SIK: 12, MEGAFON: 13, OTLA: 14, SOHBET: 15, YUZ: 16, UC: 17 };

// --- Turler ---------------------------------------------------------------------------------------------------------------
// [ad, sinif, gorunen ad, {boy, yar, yuru, kac, vol, puan, model}] sira degismez, yeni tur sona eklenir. sinif 'kus' sayima girmez
const L = [];
const ekle = (sinif, o, ...T) => { for (const [ad, yazi, q] of T) L.push({ no: L.length, ad, yazi, sinif, model: ad, canli: sinif === 'insan' || sinif === 'hayvan' || sinif === 'kus', ...o, ...q }); };
ekle('insan', { boy: 1.72, yar: .3, yuru: 1.25, kac: 4.7, vol: .075, puan: 5, lezzet: 13 }, ['insan', 'adam'], ['kadin', 'kadın', { boy: 1.64 }], ['cocuk', 'çocuk', { boy: 1.12, yuru: 1.1, kac: 4, vol: .035 }], ['yasli', 'yaşlı', { boy: 1.6, yuru: .8, kac: 3.2 }], ['isadami', 'iş insanı'], ['turist', 'turist'], ['asci', 'aşçı', { lezzet: 7 }], ['ciftci', 'çiftçi'], ['tatilci', 'tatilci'], ['kislik', 'kayakçı'], ['kimono', 'kimonolu'], ['memur', 'polis', { model: 'polis', kac: 5, puan: 10 }], ['itfaiyeci', 'itfaiyeci', { puan: 10 }], ['pilot', 'pilot', { puan: 10 }], ['hostes', 'hostes', { boy: 1.66 }], ['insaatci', 'inşaatçı']);
ekle('hayvan', { boy: 1, yar: .35, yuru: .8, kac: 4.6, vol: .1, puan: 5, lezzet: 6 }, ['kedi', 'kedi', { boy: .32, yar: .2, kac: 5, vol: .012 }], ['kopek', 'köpek', { boy: .6, yar: .28, kac: 5.1, vol: .03 }], ['koyun', 'koyun', { boy: .95, yar: .45, kac: 3.8, vol: .09 }], ['inek', 'inek', { boy: 1.45, yar: .75, kac: 3.6, vol: .45, puan: 10 }], ['at', 'at', { boy: 1.75, yar: .7, kac: 5.4, vol: .4, puan: 10 }], ['geyik', 'geyik', { boy: 1.5, yar: .5, kac: 5.4, vol: .18 }], ['deve', 'deve', { boy: 2.1, yar: .8, kac: 4.2, vol: .5, puan: 10 }], ['ayi', 'ayı', { boy: 1.2, yar: .7, kac: 4.4, vol: .35, puan: 10 }], ['domuz', 'domuz', { boy: .75, yar: .4, kac: 3.8, vol: .1 }], ['tavuk', 'tavuk', { boy: .42, yar: .18, kac: 4, vol: .01 }], ['ordek', 'ördek', { boy: .4, yar: .18, kac: 3.2, vol: .01 }], ['penguen', 'penguen', { boy: .75, yar: .24, yuru: .6, kac: 2.9, vol: .03 }], ['maymun', 'maymun', { boy: .8, yar: .26, kac: 5.2, vol: .03 }], ['kutupayisi', 'kutup ayısı', { boy: 1.4, yar: .8, kac: 4.4, vol: .5, puan: 10 }], ['flamingo', 'flamingo', { boy: 1.2, yar: .22, kac: 3.4, vol: .02 }]);
ekle('kus', { boy: .22, yar: .16, yuru: .3, kac: 7, vol: .004, puan: 1, lezzet: 10 }, ['guvercin', 'güvercin'], ['marti', 'martı', { boy: .3, kac: 8 }]);
ekle('arac', { hiz: 8.5, puan: 15, yar: 2.5 }, ['sedan', 'araba'], ['taksi', 'taksi'], ['kompakt', 'küçük araba'], ['pikap', 'pikap'], ['minibus', 'minibüs'], ['sehirbus', 'otobüs', { hiz: 7.5, puan: 40 }], ['kamyon', 'kamyon', { hiz: 7.5, puan: 30 }], ['traktor', 'traktör', { hiz: 4 }], ['yemekarabasi', 'yemek arabası', { hiz: 7 }], ['polis', 'polis arabası', { hiz: 11, puan: 25 }], ['itfaiye', 'itfaiye aracı', { hiz: 10, puan: 40 }], ['ambulans', 'ambulans', { hiz: 10, puan: 25 }]);
ekle('tren', { hiz: 11, puan: 60, yar: 7 }, ['lokomotif', 'lokomotif', { puan: 100 }], ['vagon', 'vagon'], ['tramvay', 'tramvay', { hiz: 7 }]);
ekle('ucak', { hiz: 26, puan: 150, yar: 12 }, ['ucak_yolcu', 'yolcu uçağı', { puan: 250 }], ['ucak_pervaneli', 'pervaneli uçak'], ['helikopter', 'helikopter', { hiz: 14, puan: 120 }], ['balon', 'sıcak hava balonu', { hiz: 1.6, puan: 80 }]);
ekle('gemi', { hiz: 2.2, puan: 40, yar: 5 }, ['tekne', 'kayık', { puan: 15 }], ['balikci', 'balıkçı teknesi'], ['yelkenli6', 'yelkenli', { hiz: 1.8 }], ['yolcugemisi', 'yolcu gemisi', { hiz: 3, puan: 300 }], ['yukgemisi', 'yük gemisi', { hiz: 2.6, puan: 300 }], ['feribot', 'feribot', { hiz: 3, puan: 150 }]);
export const TURLER = L, TUR = Object.fromEntries(L.map(t => [t.ad, t])), SINIF = ['insan', 'hayvan', 'arac', 'tren', 'ucak', 'gemi'];
export const ARACLAR = L.filter(t => !t.canli && TYPES[t.ad]).map(t => t.ad); // modeli olan tasitlar: yerlesimde olmasalar da pisirilir
export const RAYUST = .45, SU = -.7;

export const karma = (a, b = 0) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h = Math.imul(h ^ h >>> 13, 0x27d4eb2f); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
export const donustur = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
export const yonu = (dx, dz) => atan2(dx, dz);

// --- Parcanin yeri --------------------------------------------------------------------------------------------------------
const A = [0, 0, 0], B = [0, 0, 0];
// c: canli (m, a, b, c, v, t0, sure, y), H: hatlar. o: {x, y (NaN: zemin), z, yon, hiz, s, h}
export function yer(c, t, H, o) {
  const dt = max(0, c.sure ? min(c.sure, t - c.t0) : t - c.t0); o.h = null; o.s = 0;
  switch (c.m) {
    case HAT: case CIZ: {
      const h = o.h = H[c.b]; let yon = 1; if (c.m === HAT) { o.s = c.a + c.v * dt; o.hiz = c.sure && t - c.t0 >= c.sure ? 0 : abs(c.v); if (c.v < 0) yon = -1; } else { o.s = yolda(h, t + c.a) - c.v; o.hiz = max(0, (yolda(h, t + c.a + .2) - c.v - o.s) * 5); if (o.hiz > 60) o.hiz = 0; }
      h.duz(o.s - .4, A); h.duz(o.s + .4, B); const dx = sarf(B[0] - A[0]), dz = sarf(B[2] - A[2]), l = sqrt(dx * dx + dz * dz) || 1, k = c.c / l;
      o.x = sark(A[0] + dx / 2 - dz * k); o.y = h.tip === 'yaya' ? NaN : (A[1] + B[1]) / 2; o.z = sark(A[2] + dz / 2 + dx * k); o.yon = atan2(dx * yon, dz * yon); return o;
    }
    case SERBEST: { const d = c.v * dt; o.x = sark(c.a + sin(c.c) * d); o.z = sark(c.b + cos(c.c) * d); o.y = c.y; o.yon = c.c; o.hiz = c.sure && t - c.t0 >= c.sure ? 0 : abs(c.v); return o; }
    default: o.x = c.a; o.z = c.b; o.y = c.y; o.yon = c.c; o.hiz = 0; return o;
  }
}

// --- Tel: 24 baytlik kayitlar ---------------------------------------------------------------------------------------------
//   4 degisim: [u8 4][u8 0][u16 n] + n * (u16 no, kayit)       5 tam liste: [u8 5][u8 0][u16 n] + n * (u8 tur (255: yenmis), u8 varyant, kayit)
const K = 22, YOKY = -32768;
function yaz1(v, e, c) { v.setUint8(e, c.m); v.setUint8(e + 1, c.hal); v.setInt16(e + 2, max(-32767, min(32767, round(c.v * 256))), true); v.setUint32(e + 4, round(c.t0 * 1000) >>> 0, true); v.setFloat32(e + 8, c.a, true); v.setFloat32(e + 12, c.b, true); v.setInt16(e + 16, round((c.m === HAT || c.m === CIZ ? c.c : donustur(0, c.c)) * 1e4 / PI), true); v.setInt16(e + 18, c.y === c.y ? max(-32767, min(32767, round(c.y * 128))) : YOKY, true); v.setUint8(e + 20, min(255, round((c.sure || 0) * 10))); v.setUint8(e + 21, c.ek || 0); }
function oku1(v, e, c) { c.m = v.getUint8(e); c.hal = v.getUint8(e + 1); c.v = v.getInt16(e + 2, true) / 256; c.t0 = v.getUint32(e + 4, true) / 1000; c.a = v.getFloat32(e + 8, true); c.b = v.getFloat32(e + 12, true); c.c = v.getInt16(e + 16, true) * PI / 1e4; const y = v.getInt16(e + 18, true); c.y = y === YOKY ? NaN : y / 128; c.sure = v.getUint8(e + 20) / 10; c.ek = v.getUint8(e + 21); return c; }
export const AZAMI_SURE = 25.5;
export function degisimYaz(list) { const b = new Uint8Array(4 + list.length * (K + 2)), v = new DataView(b.buffer); b[0] = 4; v.setUint16(2, list.length, true); list.forEach((c, i) => { const e = 4 + i * (K + 2); v.setUint16(e, c.id | (c.yok ? 0x8000 : 0), true); yaz1(v, e + 2, c); }); return b; }
export function tamYaz(C) { const b = new Uint8Array(4 + C.length * (K + 2)), v = new DataView(b.buffer); b[0] = 5; v.setUint16(2, C.length, true); C.forEach((c, i) => { const e = 4 + i * (K + 2); b[e] = c.yok ? 255 : c.T.no; b[e + 1] = c.var; if (!c.yok) yaz1(v, e + 2, c); }); return b; }
// Donen: [[no, yok mu, parca]...] / [[tur, varyant, parca]...]
export function degisimOku(b) { const v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = v.getUint16(2, true), L = []; for (let i = 0; i < n; i++) { const e = 4 + i * (K + 2), no = v.getUint16(e, true); L.push([no & 0x7fff, no >> 15, oku1(v, e + 2, {})]); } return L; }
export function tamOku(b) { const v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = v.getUint16(2, true), L = []; for (let i = 0; i < n; i++) { const e = 4 + i * (K + 2); L.push([b[e], b[e + 1], b[e] === 255 ? null : oku1(v, e + 2, {})]); } return L; }

// --- Hatlar ---------------------------------------------------------------------------------------------------------------
const egri = (p, kapali = 1) => { const r = [], n = p.length, a = p.map(q => q.slice()); for (let i = 1; i < n; i++) { a[i][0] = a[i - 1][0] + sarf(p[i][0] - p[i - 1][0]); a[i][1] = a[i - 1][1] + sarf(p[i][1] - p[i - 1][1]); } if (!kapali) return a; for (let i = 0; i < n; i++) { const b = a[i], f = (q, j) => j > 1 ? q[j] : b[j] + sarf(q[j] - b[j]), P = [a[(i + n - 1) % n], b, a[(i + 1) % n], a[(i + 2) % n]]; for (let k = 0; k < 10; k++) { const t = k / 10; r.push(b.map((_, j) => { const [w, x, y, z] = P.map(q => f(q, j)); return .5 * (2 * x + (y - w) * t + (2 * w - 5 * x + 4 * y - z) * t * t + (3 * x - w - 3 * y + z) * t * t * t); })); } } return r; };
// Hiz profili verilen kapali hatta sefer: V(s) m/sn, duraklar [[s, bekleme]]
function sefer(h, V, durak = []) {
  const n = h.n, da = h.da, tm = [0], D = new Map(durak.map(([s, b]) => [h.dugum(s) % n, b])); let top = 0; const bek = new Float32Array(n + 1); for (let i = 0; i < n; i++) { bek[i] = D.get(i) || 0; top += bek[i] + da / max(.4, (V(i * da) + V((i + 1) * da)) / 2); tm.push(top); }
  const m = max(8, round(top / DT)), S = new Float32Array(m + 1); let i = 0; for (let k = 0; k <= m; k++) { const t = top * k / m; while (i < n - 1 && tm[i + 1] <= t) i++; const a = tm[i] + bek[i], b = tm[i + 1]; S[k] = da * (i + (t <= a ? 0 : min(1, (t - a) / max(.001, b - a)))); } h.S = S; h.sure = m * DT; h.t0 = 0; return h;
}
// Haritadan butun hatlar. Sunucu ve sayfa ayni sirayla kurar (hat no'su telde gider).
// Donen: { L: [Hat], yol: [no], yaya: [{no, sehir, n, tur}], ray, deniz, ucus, heli, balon, arac: [{h, j, t}], G }. Noktalar [x, z] ya da [x, z, y]
export function hatlariKur(M, yukseklik) {
  const L = [], R = { L, yol: [], yaya: [], ray: [], deniz: [], ucus: [], heli: [], balon: [], arac: [], G: null }, koy = (h, tip) => { h.no = L.length; h.tip = tip; L.push(h); return h.no; };
  const yuk = yukseklik || M.height, yolY = M.yolY ? (x, z) => M.yolY(x, z) : yuk;
  if (M.yollar && M.kesisim) {
    const M2 = { ...M, yollar: M.yollar }; let T;
    if (M.turlar?.length) T = trafik(M2, yolY); else T = turlariBul(M2, yolY); R.G = T.G;
    for (const h of T.hatlar) R.yol.push(koy(h, 'yol')); for (const a of T.arac || T.araclar) R.arac.push({ h: a.h.no, j: a.j, t: a.t, sehir: a.sehir });
  }
  for (const y of M.yayalar || []) { if (y.p.length < 3) continue; const no = koy(new Hat(y.p, 1, yuk), 'yaya'); R.yaya.push({ no, sehir: y.sehir, n: y.n, tur: y.tur || (y.patika ? 'patika' : 'kaldirim') }); }
  const raylar = !M.ray?.length ? [] : Array.isArray(M.ray[0]) ? [{ p: M.ray.slice(0, -1), tur: 'tren', tren: 1, vagon: 4, eski: 1 }] : M.ray;
  for (const r of raylar) { const h = new Hat(r.p, 1, yuk); for (let i = 0; i <= h.n; i++) h.Y[i] += RAYUST; const tramvay = r.tur === 'tramvay', v0 = tramvay ? 7 : 11, iv = tramvay ? .8 : .6, D = r.eski ? [[h.enYakin(160, 34) + 24, 14]] : (r.durak || []).map(d => [d.s ?? h.enYakin(d[0], d[1]), tramvay ? 7 : 12]);
    sefer(h, s => { let m = 1e9; for (const [d] of D) { let u = abs(s - d) % h.boy; u = min(u, h.boy - u); m = min(m, u); } return min(v0, sqrt(.4 + 2 * iv * m)); }, D); R.ray.push({ no: koy(h, 'ray'), tur: tramvay ? 'tramvay' : 'tren', tren: r.tren || 1, vagon: r.vagon ?? 4, gecit: r.gecit || [] }); }
  for (const d of M.denizyolu || []) { const h = new Hat(M.denizyolu[0].kapali ? d.p : egri(d.p), 1); h.Y.fill(SU); R.deniz.push({ no: koy(h, 'deniz'), t: d.tur || d.t, v: d.v, n: d.n || 1, hiz: d.hiz, en: d.en }); }
  for (const s of ucuslar(M)) R.ucus.push({ ...s, no: koy(s.h, 'ucus'), h: undefined });
  for (const q of M.helihat || []) R.heli.push({ no: koy(new Hat(q.p, 1), 'ucus'), sehir: q.sehir });
  const B = (M.balonlar || (M.ray?.length ? [0, 1, 2].map(i => [110 * sin(i * 2.1), 110 * cos(i * 2.1), 70 + i * 6]) : [])).map(([x, z, y]) => ({ x, y, z }));
  for (const [i, b] of B.entries()) { const P = []; for (let k = 0; k < 24; k++) { const a = k / 24 * 2 * PI, r = 34 + 10 * sin(a * 2 + i) + 5 * sin(a * 3 + i * 2); P.push([b.x + sin(a) * r * 1.4, b.z + cos(a) * r, b.y + 7 * sin(a * 2 + i * 1.3)]); } R.balon.push(koy(new Hat(egri(P), 1), 'ucus')); }
  return R;
}
// Hatlar sunucuda bir kez kurulur (birkac saniye), sayfaya hazir gider: [u32 baslik boyu][baslik JSON][Float32 X, Z, Y, S ...]
export function hatlarYaz(R) {
  let e = 0; const D = [], b = R.L.map(h => { const q = { t: h.tip, k: +h.kapali, n: h.n, d: h.da, b: h.boy, e }; for (const a of [h.X, h.Z, h.Y, ...h.S ? [h.S] : []]) { D.push(a); e += a.length; } if (h.S) { q.s = h.S.length; q.u = h.sure; q.o = h.t0; } return q; });
  const j = new TextEncoder().encode(JSON.stringify({ L: b, ray: R.ray, ucus: R.ucus })), k = (j.length + 7) & ~3, o = new Uint8Array(k + e * 4), F = new Float32Array(o.buffer, k); new DataView(o.buffer).setUint32(0, j.length, true); o.set(j, 4); e = 0; for (const a of D) { F.set(a, e); e += a.length; } return o;
}
export function hatlarOku(buf) {
  const n = new DataView(buf).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), F = new Float32Array(buf, (n + 7) & ~3);
  return { ...J, L: J.L.map((q, no) => { const h = Object.create(Hat.prototype), m = q.n + 1, al = i => F.subarray(q.e + i * m, q.e + i * m + m); Object.assign(h, { no, tip: q.t, kapali: !!q.k, n: q.n, da: q.d, boy: q.b, X: al(0), Z: al(1), Y: al(2) }); if (q.s) { h.S = F.subarray(q.e + 3 * m, q.e + 3 * m + q.s); h.sure = q.u; h.t0 = q.o; } return h; }) };
}
// Ucus seferleri: a->b ve b->a art arda, iki ucta da park beklemesi
function ucuslar(M) {
  const U = M.ucus || [], O = [], alindi = new Set();
  for (const u of U) { if (alindi.has(u)) continue; const g = U.find(q => q !== u && !alindi.has(q) && q.a === u.b && q.b === u.a && q.buyuk === u.buyuk && abs(sarf(q.p[0][0] - u.p.at(-1)[0])) < 3 && abs(sarf(q.p[0][1] - u.p.at(-1)[1])) < 3) || U.find(q => q !== u && !alindi.has(q) && q.a === u.b && q.b === u.a); if (!g) continue; alindi.add(u); alindi.add(g);
    const h = new Hat([...u.p, ...g.p], 1), E = [[u.evre, 0], [g.evre, u.boy]], hizi = s => { for (const [e, s0] of E) { const q = s - s0; if (!e || q < 0 || q > u.boy + g.boy) continue; for (const [k, v0, v1] of [['taksi', 5, 5], ['kalkis', 7, 30], ['seyir', 30, 30], ['inis', 30, 9], ['taksi2', 5, 5]]) if (e[k] && q >= e[k][0] && q <= e[k][1]) { const t = (q - e[k][0]) / max(1, e[k][1] - e[k][0]); return v0 + (v1 - v0) * min(1, k === 'kalkis' ? sqrt(t) * 1.3 : t); } } return 22; };
    sefer(h, hizi, [[0, 30], [u.boy, 30]]); O.push({ h, hizi, bas: u.boy, buyuk: u.buyuk ?? 1, a: u.a, b: u.b, park: [0, u.boy] }); }
  // Butun seferler esit surer (fark kapida beklenir) ve evreleri, ucaklar yerde ve havada birbirine en uzak kalacak bicimde secilir
  if (O.length) {
    const T = max(...O.map(q => q.h.sure)) + 36, D = 2, N = floor(T / D), n = max(1, min(4, round(16 / O.length))), uz = (a, b) => sqrt(sarf(a[0] - b[0]) ** 2 + sarf(a[2] - b[2]) ** 2 + (a[1] - b[1]) ** 2), iz = h => Array.from({ length: N }, (_, i) => { const q = [0, 0, 0]; h.duz(h.S[min(h.S.length - 1, round(i * D / DT))], q); return q; }), Y = [], K = [];
    for (const q of O) { let en = -1, pay = .5; const ek = T - q.h.sure, kur = p => sefer(q.h, q.hizi, [[0, 30 + ek * p], [q.bas, 30 + ek * (1 - p)]]); for (let p = 0; p <= 1.001; p += .1) { kur(p); const y = iz(q.h); let m = 1e9; for (let k = 1; k < n; k++) for (let t = 0; t < N; t++) m = min(m, uz(y[t], y[(t + round(k * N / n)) % N])); if (m > en) { en = m; pay = p; } } kur(pay); q.kendi = round(en); Y.push(iz(q.h)); } // ayni hattin ucaklari karsilasmasin
    O.forEach((q, i) => { const adim = N / n; let en = -1, faz = 0; for (let f = 0; i && f < adim; f++) { let m = 1e9; for (const [j, g] of K) for (let k = 0; k < n && m > en; k++) for (let t = 0; t < N; t++) { const a = Y[i][(t + f + round(k * adim)) % N], b = Y[j][(t + g) % N], d = uz(a, b); if (d < m) m = d; } if (m > en) { en = m; faz = f; } } q.n = n; q.faz = faz * D / T; q.ara = i ? round(en) : 0; K.push([i, faz]); delete q.hizi; delete q.bas; });
  }
  return O;
}
// Harita tur listesi vermediyse: sehirlerin yol grafindan kapali turlar uret
function turlariBul(M, yuk) {
  const kara = new Set(M.yollar.map((y, i) => y.tip > 2 ? i : -1).filter(i => i >= 0)), M2 = { ...M, kesisim: M.kesisim.filter(c => !kara.has(c.a) && !kara.has(c.b)) }, G = graf(M2), dolu = Array.from({ length: DEVIR * 2 }, () => new Map()), kuyruk = new Map(), hatlar = [], arac = [];
  const KARMA = { neon: ['taksi', 'kompakt', 'minibus', 'sedan', 'sehirbus'], ciftlik: ['pikap', 'traktor', 'sedan', 'kamyon'], liman: ['kamyon', 'pikap', 'sedan'], col: ['pikap', 'minibus', 'sedan'], genel: ['taksi', 'sedan', 'kompakt', 'sehirbus', 'sedan', 'pikap', 'minibus', 'kompakt', 'kamyon', 'yemekarabasi'] };
  const S = (M.sehirler || M.bolgeler || []).map((s, i) => ({ s, i, N: G.N.map((n, k) => k).filter(k => sqrt(sarf(G.N[k].x - s.x) ** 2 + sarf(G.N[k].z - s.z) ** 2) < s.r * 1.15 && G.N[k].k.length > 1) }));
  let no = 0; for (const { s, i, N } of S) {
    let kalan = round(s.arac ?? (s.nufus !== undefined ? 320 * s.nufus : N.length * 1.2)); if (N.length < 3) continue; const K = KARMA[s.tema] || KARMA[s.id] || KARMA.genel;
    for (let d = 0; kalan > 0 && d < 60; d++) { // her tur 3-4 rastgele dugumden gecer
      const u = []; for (let k = 0; k < 3 + (karma(i * 100 + d, 1) * 2 | 0); k++) { const n = G.N[N[karma(i * 100 + d, k + 2) * N.length | 0]]; u.push([n.x, n.z]); }
      const y = tur(G, M2, u); if (!y?.length || y.length < 3) continue; const boy = y.reduce((q, e) => q + e.boy, 0); if (boy < 160 || boy > 2600) continue;
      const h = cizelge(seritHatti(G, M2, y, yuk), 8.5 + karma(no, 3) * 1.5, dolu, kuyruk), n = max(1, min(kalan, h.kat * .7 | 0, 7)); h.no = no; doldur(h, dolu); hatlar.push(h); for (let k = 0; k < n; k++) arac.push({ h, j: floor(k * h.kat / n), t: K[karma(no * 9 + k, 4) * K.length | 0], sehir: s.id }); kalan -= n; no++;
    }
  }
  return { G, hatlar, arac };
}
export { Hat, yolda, DEVIR };
