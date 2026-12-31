// Pasta Dunya (kind 7): 1536 x 1536 m, iki yonde kendine baglanan duz harita (kure.js). x dogu, z guney. Nesnenin onu +z, tasitin burnu +x.
//
// Sira: 1) yollar, raylar, sular (bilgiler harita7veri.js'te)  2) yapilar ve parseller (harita7yapi.js; tohumdan bagimsiz, zemini duzlerler)
//       3) yukseklik, yuzey  4) aglar (harita7ag.js: kaldirim, graf, deniz, ucus)  5) layout(tohum): esyalar (harita7esya.js; yalniz dunya pisirilirken calisir)
//
// DISA VERDIKLERI (Plan alanlari). "Acilmis" cizgi: noktalar surekli gider, [-768,768) disina cikabilir; yeri kullanirken sark(). Kapali cizgide son nokta = ilk nokta + (0 ya da +-1536).
//  half, max, boy
//  bolgeler [{id, ad, x, z, r, tur}]           tur: koy | sehir | tesis | doga | deniz      bolge(x, z) -> id | null
//  sehirler [{id, ad, x, z, r, tur, nufus, insan, arac, hayvan}]   nufus toplami 1; insan, arac, hayvan: onerilen sayi
//  yollar   [{no, ad, sehir, w, tip, kapali, p, S, boy}]   w: yari genislik  tip: 0 kaldirimli sokak, 1 kir yolu, 2 toprak yol, 3 pist/taksi yolu (araba girmez), 4 yaya caddesi (araba girmez)  S: noktalarin yol basindan uzakligi
//  roads    [[x0, z0, x1, z1, w, tip, yolNo, s0]]   cizim parcalari. Dikise yakin olanlar kaydirilmis kopyasiyla iki kez durur: duz (torus bilmeyen) aramayla okunabilir. Asma kopru tabliyesi ve yaya caddesi burada yoktur
//  zebra    roads ile ayni sirada: yaya gecitleri (parcanin basindan metre)
//  kesisim  [{x, z, a, b, sa, sb}]             iki yolun kesistigi yer; sa, sb: yollarin basindan metre
//  graf     {N: [{x, z, w, isik, sehir, k: [kenar no], cikmaz?}], E: [{no, a, b, yol, s0, s1, boy, w, tip, p}]}   tek parca; p: a'dan b'ye orta cizgi (acilmis). Tip 3 ve 4 yoktur
//  kopruler [{yol, s0, s1, y, x, z}]           yolun zeminden ayrildigi yer; yolY(x, z, yolNo): yolun ust yuzeyi (yolNo verilmezse kopru sayilir; altindan gecen yol icin kendi numarasi)
//  yayalar  [{no, sehir, tur, p, S, boy, n, patika?}]   kapali halkalar; tur: kaldirim | meydan | patika | plaj | terminal. Iki yaninda 0,32 m bostur. n: onerilen kisi (toplam ~1200)
//  gecitler [{x, z, u, v, w}]                  yaya gecidi: yol ortasi, yolun yonu, yari genislik
//  meydanlar [{ad, sehir, x, z, r, n}]         durulup bakinilan acik yerler
//  suru     [{tur, x, z, r, n, su?}]           hayvanlar
//  ray      [{no, ad, tur: 'tren' | 'tramvay', kapali, p, S, boy, tren, vagon, durak: [{s, x, z, ad, sehir}], gecit: [{s, x, z}]}]   ray ustu = height + .45
//  denizyolu [{no, tur, p, S, boy, hiz, n, durak: [s]}]
//  havalimanlari [{id, ad, x, z, r, pist: {x0, z0, x1, z1, w}, park: [[x, z, yaw, buyuk]], taksi: [[x, z]], kapi: [x, z], helipad: [[x, z]]}]
//  ucus     [{no, ad, a, b, p: [[x, z, y]], S, boy, evre: {taksi, kalkis, seyir, inis, taksi2}, buyuk}]   evre: [s0, s1]. a'daki park yerinden b'dekine tek yon
//  helihat  [{sehir, p: [[x, z, y]], S, boy}]     balonlar [[x, z, y]]
//  karakol, itfaiyeler, hastaneler [[x, z, yaw, sehir]]   helipad [[x, z]]
//  kirazlar [[x, z]]   dogus = spawn [x, y, z, yaw]
//  roadDist, railDist, lakeDist, denizDist (x, z): kenara uzaklik (eksi: icinde)   height, yuzey, taban
import { OLCU, AGAC, YOK } from './olcu7.js';
import { BOY, YARI, sarf, sark } from './kure.js';
import { BOLGE, AMS, AR, yay, YOLLAR, HAT, NEHIR, GOLLER, ADA, RIHTIM, GENIS, TEPE, MASA, YANAR, LAV, BAK, KOPRU, ALAN, TARLA, PATIKA, KIRAZ, DOGUS, YEDEK } from './harita7veri.js';
import { yapilariKur } from './harita7yapi.js';
import { aglar } from './harita7ag.js';
import { esyalar } from './harita7esya.js';
export { BOLGE };
const { abs, max, min, sqrt, sin, cos, atan2, floor, ceil, round, exp, PI } = Math, Q = PI / 2;
const len = (a, b) => sqrt(a * a + b * b), smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const kutu = (x, z, q) => max(q[0] - x, x - q[2], q[1] - z, z - q[3]), W1 = 2 * PI / BOY, dalga = (x, z, a, b, f = 0) => sin((x * a + z * b) * W1 + f); // a, b tam sayi: dikiste surekli

export function kur7(Plan, rng, { hepsi = globalThis.HARITA7_HEPSI } = {}) { // hepsi: modeli olmayan turler de konur (yalniz cizimle denetlemek icin)
  const yok = new Set(hepsi ? [] : YOK), tur = t => yok.has(t) ? YEDEK[t] ?? null : t, olcu = t => OLCU[t] || [-.5, .5, -.5, .5];
  // --- Egriler ve yakinlik aramasi (hepsi torus) ------------------------------------
  // sar: kapali egride bir turun kaymasi. Nokta araliklari esit olmasa da tasma yapmayan egri
  const egri = (p, kapali, sar = [0, 0]) => { const n = p.length, o = [], al = i => { if (!kapali) return p[max(0, min(n - 1, i))]; const k = floor(i / n), q = p[i - k * n]; return [q[0] + k * sar[0], q[1] + k * sar[1]]; };
    for (let i = 0; i < (kapali ? n : n - 1); i++) { const [a, b, c, d] = [al(i - 1), al(i), al(i + 1), al(i + 2)], l2 = len(c[0] - b[0], c[1] - b[1]) || 1e-3, l1 = len(b[0] - a[0], b[1] - a[1]) || l2, l3 = len(d[0] - c[0], d[1] - c[1]) || l2, m = max(2, ceil(l2 / 1.8));
      const m1 = [0, 1].map(j => l2 * ((b[j] - a[j]) / l1 * l2 + (c[j] - b[j]) / l2 * l1) / (l1 + l2)), m2 = [0, 1].map(j => l2 * ((c[j] - b[j]) / l2 * l3 + (d[j] - c[j]) / l3 * l2) / (l2 + l3));
      for (let e = 0; e < m; e++) { const t = e / m, u = t * t, v = u * t, k = j => (2 * v - 3 * u + 1) * b[j] + (v - 2 * u + t) * m1[j] + (3 * u - 2 * v) * c[j] + (v - u) * m2[j]; o.push([k(0), k(1)]); } }
    o.push(al(kapali ? n : n - 1).slice()); return o; };
  const boylar = p => { const S = [0]; for (let i = 1; i < p.length; i++) S.push(S[i - 1] + len(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return S; };
  const esit = (p, s) => { const S = boylar(p), L = S.at(-1), n = max(1, round(L / s)), o = []; for (let i = 0, k = 0; i <= n; i++) { const u = L * i / n; while (k < p.length - 2 && S[k + 1] < u) k++; const t = max(0, min(1, (u - S[k]) / (S[k + 1] - S[k] || 1))); o.push([p[k][0] + (p[k + 1][0] - p[k][0]) * t, p[k][1] + (p[k + 1][1] - p[k][1]) * t]); } return o; };
  const uzak = (s, x, z) => { const dx = s[2] - s[0], dz = s[3] - s[1], t = max(0, min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1e-9))); return len(x - s[0] - t * dx, z - s[1] - t * dz) - s[4]; };
  // Parcalari haritaya sarar; kenardan g m'den yakin olanin karsi tarafa kopyasi da girer
  const sarili = (list, g) => { const o = []; for (const s of list) { const a = sark(s[0]) - s[0], b = sark(s[1]) - s[1], m = g + s[4]; for (const i of [0, -BOY, BOY]) for (const k of [0, -BOY, BOY]) { const u = a + i, v = b + k; if (max(s[0], s[2]) + u + m < -YARI || min(s[0], s[2]) + u - m > YARI || max(s[1], s[3]) + v + m < -YARI || min(s[1], s[3]) + v - m > YARI) continue; const q = s.slice(); q[0] += u; q[2] += u; q[1] += v; q[3] += v; o.push(q); } } return o; };
  const HC = 16, HN = BOY / HC, hk = v => max(0, min(HN - 1, floor((v + YARI) / HC)));
  // Parca listesi [x0, z0, x1, z1, w, ...]: lim m'den uzaktakiler icin lim doner. f.en(x, z): en yakin parca
  // Her karede yalniz en yakin olabilecek parcalar durur; bir yolu haric tutan sorular butun listeye bakar
  const YC = 8, YN = BOY / YC, yk = v => floor((v + YARI) / YC), yakin = (list, lim) => { const H = new Array(YN * YN).fill(null), T = new Array(YN * YN).fill(null), h = YC * .7072;
    for (const s0 of sarili(list, lim)) { const ux = s0[2] - s0[0], uz = s0[3] - s0[1], s = [...s0, ...Array(8 - s0.length).fill(0), ux, uz, 1 / (ux * ux + uz * uz || 1e-9)], g = lim + s[4]; for (let k = max(0, yk(min(s[1], s[3]) - g)), k1 = min(YN - 1, yk(max(s[1], s[3]) + g)); k <= k1; k++) for (let i = max(0, yk(min(s[0], s[2]) - g)), i1 = min(YN - 1, yk(max(s[0], s[2]) + g)); i <= i1; i++) { const d = uzak(s, (i + .5) * YC - YARI, (k + .5) * YC - YARI); if (d < lim + h) (H[i + YN * k] ||= []).push(s, d); } }
    for (let e = 0; e < H.length; e++) if (H[e]) { const L = H[e]; let m = 1e9; for (let i = 1; i < L.length; i += 2) if (L[i] < m) m = L[i]; const o = [], t = []; for (let i = 0; i < L.length; i += 2) { t.push(L[i]); if (L[i + 1] <= m + 2 * h) o.push(L[i]); } H[e] = o; T[e] = t; }
    const f = (x, z, haric) => { x = sark(x); z = sark(z); const e = yk(x) + YN * yk(z), L = haric === undefined ? H[e] : T[e]; let d = lim; if (L) for (let i = 0; i < L.length; i++) { const s = L[i]; if (haric !== undefined && s[6] === haric) continue; const X = x - s[0], Z = z - s[1]; let t = (X * s[8] + Z * s[9]) * s[10]; t = t < 0 ? 0 : t > 1 ? 1 : t; const a = X - t * s[8], b = Z - t * s[9], q = sqrt(a * a + b * b) - s[4]; if (q < d) d = q; } return d; };
    f.en = (x, z) => { x = sark(x); z = sark(z); const L = H[yk(x) + YN * yk(z)]; let d = lim, b = null; if (L) for (const s of L) { const e = uzak(s, x, z); if (e < d) { d = e; b = s; } } return b; }; return f; };
  // Cizgide (x, z)'ye en yakin yer: [X, Z, dx, dz, i, t, uzaklik]; X, Z cizginin acilmis duzleminde
  const kutulu = p => { if (p.kutu) return p.kutu; const k = [1e9, 1e9, -1e9, -1e9]; for (const [a, b] of p) { k[0] = min(k[0], a); k[1] = min(k[1], b); k[2] = max(k[2], a); k[3] = max(k[3], b); } return p.kutu = k; };
  const enYakin = (p, x, z, lim = 1e9) => { let b = null, m = lim; const K = kutulu(p); for (const sx of [0, BOY, -BOY]) for (const sz of [0, BOY, -BOY]) { const u = x + sx, v = z + sz; if (kutu(u, v, K) > m) continue; for (let i = 0; i < p.length - 1; i++) { const [a, c] = p[i], [e, f] = p[i + 1]; if (min(a, e) - m > u || max(a, e) + m < u || min(c, f) - m > v || max(c, f) + m < v) continue; const dx = e - a, dz = f - c, t = max(0, min(1, ((u - a) * dx + (v - c) * dz) / (dx * dx + dz * dz || 1))), X = a + t * dx, Z = c + t * dz, d = len(u - X, v - Z); if (d < m) { m = d; b = [X, Z, dx, dz, i, t, d]; } } } return b; };
  const boyunca = (y, s) => { const S = y.S, p = y.p; if (y.kapali) s -= floor(s / y.boy) * y.boy; let a = 0, b = p.length - 2; while (a < b) { const m = a + b + 1 >> 1; if (S[m] <= s) a = m; else b = m - 1; } const [x, z] = p[a], [c, d] = p[a + 1], l = S[a + 1] - S[a] || 1, u = (c - x) / l, v = (d - z) / l, t = s - S[a]; return [x + u * t, z + v * t, u, v]; };

  // --- Yollar ------------------------------------------------------------------------
  const yollar = []; for (const y of YOLLAR) {
    const p = y.p.map(q => q.slice()); if (y.bag) for (const e of [0, p.length - 1]) { let b = null, m = 1e9; for (const o of yollar) { if (o.tip > 2) continue; const q = enYakin(o.p, p[e][0], p[e][1], m); if (q && q[6] < m) { m = q[6]; b = q; } } if (m > 40) throw new Error(`bagsiz yol ${y.ad} ${p[e]} ${m}`); p[e] = [p[e][0] + sarf(b[0] - p[e][0]), p[e][1] + sarf(b[1] - p[e][1])]; }
    const r = y.egri ? esit(egri(p, y.kapali), y.tip === 0 ? 7.2 : 12) : y.kapali ? [...p, p[0].slice()] : p, S = boylar(r); yollar.push({ no: yollar.length, ad: y.ad, sehir: y.sehir || null, w: y.w, tip: y.tip, kapali: !!y.kapali, p: r, S, boy: S.at(-1) });
  }
  const yol = ad => yollar.find(y => y.ad === ad), ky = yol('kopru'), KS = [1e9, -1e9]; for (let s = 0; s < ky.boy; s += .25) if (abs(boyunca(ky, s)[0] - KOPRU.x) < KOPRU.yari) { KS[0] = min(KS[0], s); KS[1] = max(KS[1], s); }
  // Zemindeki parcalar; tabliyede yol cizilmez
  const ham = []; for (const y of yollar) if (y.tip !== 4) for (let i = 0; i < y.p.length - 1; i++) {
    let [a, b] = y.p[i], [c, d] = y.p[i + 1], s = y.S[i]; const e = y.S[i + 1]; if (y === ky) { if (s >= KS[0] && e <= KS[1]) continue; const ara = t => [y.p[i][0] + (y.p[i + 1][0] - y.p[i][0]) * t, y.p[i][1] + (y.p[i + 1][1] - y.p[i][1]) * t]; if (s < KS[0] && e > KS[0]) [c, d] = ara((KS[0] - s) / (e - s)); else if (s < KS[1] && e > KS[1]) { [a, b] = ara((KS[1] - s) / (e - s)); s = KS[1]; } }
    ham.push([a, b, c, d, y.w, y.tip, y.no, s]); }
  const roads = sarili(ham, 8), roadDist = yakin(ham, 26), kentDist = yakin(ham.filter(r => r[5] === 0), 34), yayaCad = yol('istiklal'), cadDist = yakin([[...yayaCad.p[0], ...yayaCad.p[1], yayaCad.w, 4, yayaCad.no, 0]], 12);
  const ray = HAT.map((h, no) => { const p = esit(egri(h.p, 1, [0, h.sar ? BOY : 0]), h.tur === 'tren' ? 6 : 2), S = boylar(p); return { no, ad: h.ad, tur: h.tur, kapali: true, p, S, boy: S.at(-1), tren: h.tren, vagon: h.vagon, durak: h.durak.map(([ad, sehir, x, z]) => { const q = enYakin(p, x, z); return { s: S[q[4]] + (S[q[4] + 1] - S[q[4]]) * q[5], x: sark(q[0]), z: sark(q[1]), ad, sehir }; }) }; });
  const trenler = ray.filter(r => r.tur === 'tren'), tramvay = ray.filter(r => r.tur === 'tramvay'), parca = r => r.p.slice(1).map((q, i) => [...r.p[i], ...q, 1.6, 0, r.no, r.S[i]]), railDist = yakin(ray.flatMap(parca), 30), trenDist = yakin(trenler.flatMap(parca), 30);
  const patikalar = PATIKA.map(([sehir, t, w, n, ...p]) => ({ sehir, tur: t, w, n, p: esit(egri(p, 1), 4) })), patDist = yakin(patikalar.flatMap(({ w, p }) => p.slice(1).map((q, i) => [...p[i], ...q, w])), 12);

  // --- Sular ---------------------------------------------------------------------------
  const doguKiyi = z => 560 + 9 * dalga(0, z, 0, 5, 1) + 6 * dalga(0, z, 0, 13) - 14 * (smooth(-240, -214, z) - smooth(244, 270, z)) + 12 * (smooth(-690, -650, z) - smooth(-500, -470, z));
  const batiKiyi = z => { const w = -606 - 9 * dalga(0, z, 0, 4) - 7 * dalga(0, z, 0, 11, 2), k = smooth(-222, -190, z) - smooth(190, 222, z); return w + (-432 - w) * k; };
  const cetvel = f => { const n = BOY * 2, T = new Float64Array(n * 2); for (let i = 0; i < n; i++) { const z = i / 2 - YARI, a = f(z); T[2 * i] = a; T[2 * i + 1] = 1 / sqrt(1 + ((f(z + 1) - a)) ** 2); } return T; }, DK = cetvel(doguKiyi), BK = cetvel(batiKiyi);
  // Daireler 16 m'lik karelere dagitilir: [x, z, r] listesinden kareye 60 m'den yakin olanlar
  const daireler = L => { const T = new Array(HN * HN).fill(null); for (const q of L) for (let k = 0; k < HN; k++) for (let i = 0; i < HN; i++) if (len(sarf((i + .5) * HC - YARI - q[0]), sarf((k + .5) * HC - YARI - q[1])) < q[2] * 1.2 + 72) (T[i + HN * k] ||= []).push(q); return T; };
  const AT = daireler(ADA), GT = daireler(GOLLER);
  const adaD = (x, z) => { const L = AT[hk(x) + HN * hk(z)]; let d = 60; if (L) for (const [a, b, r] of L) { const dx = sarf(x - a), dz = sarf(z - b), l = len(dx, dz); if (l - r * 1.12 > d) continue; const w = atan2(dz, dx); d = min(d, l - r * (1 + .07 * sin(w * 3 + a) + .05 * sin(w * 5 + b))); } return d; };
  const istAda = (x, z) => len(max(0, abs(x + 603) - 47), max(0, abs(z - 5) - 140)) - 40; // Istanbal'in bati yakasi
  // Kiyiya uzaklik (arti: karada)
  const denizDist = (x, z) => { x = sark(x); z = sark(z); const u = (z + YARI) * 2, i = u | 0, t = u - i, j = i + 1 < BOY * 2 ? i + 1 : 0, oku = T => T[2 * i] + (T[2 * j] - T[2 * i]) * t; let d = min((oku(DK) - x) * DK[2 * i + 1], (x - oku(BK)) * BK[2 * i + 1]); if (d < 60) { d = max(d, -adaD(x, z)); if (x < -500 && abs(z) < 260) d = max(d, -istAda(x, z)); if (x > 480) for (const q of RIHTIM) d = max(d, -kutu(x, z, q)); } return d; };
  const nehirP = esit(egri(NEHIR.slice(1), 0), 6), nehirD = yakin(nehirP.slice(1).map((q, i) => [...nehirP[i], ...q, NEHIR[0]]), 40), kanalP = AR.map(r => [[AMS[0] - 50, AMS[1] - r], ...yay(r, -Q, Q, round(r / 3.4)), [AMS[0] - 50, AMS[1] + r]]), kanalD = yakin(kanalP.flatMap(p => p.slice(1).map((q, i) => [...p[i], ...q, 4])), 40);
  const golD = (x, z) => { const L = GT[hk(x) + HN * hk(z)]; let d = 60; if (L) for (const [a, b, r] of L) { const dx = sarf(x - a), dz = sarf(z - b), l = len(dx, dz); if (l - r * 1.06 > d) continue; d = min(d, l - r * (1 + .06 * sin(atan2(dz, dx) * 3 + a))); } return d; };
  // Yol ve ray suyun ustunden dolgu ile gecer (asma kopru haric)
  const suDist = (x, z) => { x = sark(x); z = sark(z); const s = min(denizDist(x, z), x > 610 ? 40 : nehirD(x, z), x > -380 ? 40 : kanalD(x, z), golD(x, z)); return s > 5 ? s : max(s, 2.7 - roadDist(x, z), 1.4 - trenDist(x, z), 1.2 - patDist(x, z)); };

  // --- Yerlestirme: donuk dikdortgenler ve agac taclari -------------------------------
  const BC = 12, BN = BOY / BC, bk = v => floor((v + YARI) / BC), bh = (i, k) => (i % BN + BN) % BN + BN * ((k % BN + BN) % BN);
  const biz = (x, z, yaw, [a, b, c, d], m = 0) => { const C = cos(yaw), S = sin(yaw), ex = (a + b) / 2, ez = (c + d) / 2; return { x: x + C * ex + S * ez, z: z - S * ex + C * ez, a: (b - a) / 2 + m, b: (d - c) / 2 + m, C, S }; };
  const carpar = (p, q) => { const dx = sarf(q.x - p.x), dz = sarf(q.z - p.z); if (dx * dx + dz * dz > (p.a + p.b + q.a + q.b) ** 2) return false;
    for (const [u, v] of [[p, q], [q, p]]) { const X = abs(u.C * dx - u.S * dz), Z = abs(u.S * dx + u.C * dz), c = abs(u.C * v.C + u.S * v.S), s = abs(u.S * v.C - u.C * v.S); if (X > u.a + v.a * c + v.b * s || Z > u.b + v.a * s + v.b * c) return false; } return true; };
  const daireKutu = (x, z, r, q) => { const dx = sarf(x - q.x), dz = sarf(z - q.z), X = max(0, abs(q.C * dx - q.S * dz) - q.a), Z = max(0, abs(q.S * dx + q.C * dz) - q.b); return X * X + Z * Z < r * r; };
  class Tahta { // nesneleri koyan, cakisanlari geri ceviren masa
    constructor() { this.h = new Map(); this.no = 0; }
    yaz(q) { const r = q.a + q.b; for (let i = bk(q.x - r); i <= bk(q.x + r); i++) for (let k = bk(q.z - r); k <= bk(q.z + r); k++) { const o = bh(i, k); let L = this.h.get(o); if (!L) this.h.set(o, L = []); L.push(q); } }
    // sik: agac taclari ne kadar ic ice girebilir (0..1)
    bos(q, sik = .62) { const n = ++this.no, r = max(q.a + q.b, q.tac || 0) + 5; for (let i = bk(q.x - r); i <= bk(q.x + r); i++) for (let k = bk(q.z - r); k <= bk(q.z + r); k++) { const L = this.h.get(bh(i, k)); if (L) for (const o of L) { if (o.no === n) continue; o.no = n; if (carpar(q, o)) return false; if (q.tac) { if (o.tac ? len(sarf(q.x - o.x), sarf(q.z - o.z)) < (q.tac + o.tac) * sik : o.iri && daireKutu(q.x, q.z, q.tac * .85, o)) return false; } else if (o.tac && q.iri && daireKutu(o.x, o.z, o.tac * .85, q)) return false; } } return true; }
  }
  const IRI = new Set(['sokaklambasi', 'trafik6', 'elektrikdiregi', 'isikdiregi', 'bilbord', 'reklampano', 'yontabela', 'flama', 'vinc', 'limanvinci', 'durak', 'cadir', 'pazar', 'silo', 'balon', 'mum', 'petrolkulesi', 'telesiyej', 'peribacasi', 'heykel']);
  const sekil = (t, x, z, yaw, m = 0) => { const g = AGAC[t], q = g ? biz(x, z, 0, [-g[0], g[0], -g[0], g[0]], m) : biz(x, z, yaw, olcu(t), m); if (g) q.tac = min(t === 'palmiye' ? 2.4 : 9, g[1]); else q.iri = q.a * q.b > 5 || IRI.has(t); q.t = t; return q; };
  // Dikdortgenin cevresinde f'nin en kucuk degeri
  const deger = (q, f, e = 1.6) => { const c = f(q.x, q.z), r = len(q.a, q.b); if (c > r + 6) return c - r; let m = c; const n = max(1, ceil(q.a / e)), k = max(1, ceil(q.b / e)); for (let i = -n; i <= n; i++) for (let j = -k; j <= k; j++) { if (abs(i) < n && abs(j) < k && e > 1) continue; const u = i / n * q.a, v = j / k * q.b; m = min(m, f(q.x + q.C * u + q.S * v, q.z - q.S * u + q.C * v)); } return m; };
  const yonel = (x, z, tip = 1) => { let b = null, m = 1e9; for (const y of yollar) { if (y.tip > tip) continue; const q = enYakin(y.p, x, z, m + y.w); if (q && q[6] - y.w < m) { m = q[6] - y.w; b = q; } } return atan2(sarf(b[0] - x), sarf(b[1] - z)); }; // en yakin yola bakis

  // --- Yapilar (sabit) --------------------------------------------------------------------
  const G = { rng, OLCU, AGAC, olcu, tur, yok, yollar, yol, yayaCad, ray, trenler, tramvay, roads, KS, patikalar, nehirP, kanalP, roadDist, kentDist, cadDist, railDist, trenDist, patDist, suDist, denizDist, golD, nehirD, kanalD, adaD, istAda, Tahta, biz, sekil, carpar, daireKutu, deger, yonel, boyunca, enYakin, yakin, egri, esit, boylar, dalga, kutu, len, smooth, sorun: [], yapi: new Tahta(), yapilar: [], parsel: [] };
  yapilariKur(G); const { yapilar, parsel, sorun } = G;

  // --- Yukseklik ---------------------------------------------------------------------------
  // Her 16 m'lik kareye yalniz ona degen sekiller yazilir
  const HK = new Array(HN * HN).fill(null), hucre = (x0, z0, x1, z1, ad, v) => { for (let k = floor((z0 + YARI) / HC); k <= floor((z1 + YARI) / HC); k++) for (let i = floor((x0 + YARI) / HC); i <= floor((x1 + YARI) / HC); i++) { const h = HK[(i % HN + HN) % HN + HN * ((k % HN + HN) % HN)] ||= {}; (h[ad] ||= []).push(v); } }, kare = (x, z) => HK[hk(x) + HN * hk(z)];
  for (const [ad, L] of [['g', GENIS], ['t', TEPE]]) for (const q of L) hucre(q[0] - 3 * q[2], q[1] - 3 * q[2], q[0] + 3 * q[2], q[1] + 3 * q[2], ad, q); for (const q of MASA) hucre(q[0] - q[2] * 1.3, q[1] - q[2] * 1.3, q[0] + q[2] * 1.3, q[1] + q[2] * 1.3, 'm', q);
  for (const q of ALAN) if (q[5]) hucre(q[0] - 14, q[1] - 14, q[2] + 14, q[3] + 14, 'd', q); hucre(YANAR[0] - YANAR[3], YANAR[1] - YANAR[3], YANAR[0] + YANAR[3], YANAR[1] + YANAR[3], 'y', YANAR); hucre(KOPRU.x - KOPRU.yari - KOPRU.inis, KOPRU.z - 24, KOPRU.x + KOPRU.yari + KOPRU.inis, KOPRU.z + 24, 'k', KOPRU);
  const iklim = (a, b, en, s, r) => (x, z) => { const l = len(sarf(x - a) / en, sarf(z - b)); return l > r + 20 || l < r - 55 ? l : l + s * dalga(x, z, 17, 12) + .7 * s * dalga(x, z, -10, 31, 1); }, colD = iklim(90, -610, 1.12, 7, 175), karD = iklim(-400, -660, 1.25, 8, 172), kizilD = iklim(372, -398, 1, 7, 102), ormanD = iklim(-345, -335, 1, 8, 104), kuyuD = iklim(336, -652, 1, 6, 92), kapD = iklim(460, 440, .84, 7, 96);
  // Kir dalgasi: sehirlerin uzaginda. Yollar uzerinden akar, tren yolu cevresinde soner
  const genisH = (x, z, h, rd = railDist(x, z)) => { const kd = kentDist(x, z); let g = kd <= 4 ? 0 : max(0, 1.4 + 1.5 * dalga(x, z, 7, 3) * dalga(x, z, -2, 6, 1) + 1.1 * dalga(x, z, 11, -9, 2) + .5 * dalga(x, z, 5, 17)) * smooth(4, 34, kd); if (h?.g) for (const [a, b, s, q] of h.g) { const dx = sarf(x - a), dz = sarf(z - b), e = (dx * dx + dz * dz) / (s * s); if (e < 9) g += q * exp(-e) * smooth(9, 6, e); } return g && g * smooth(1.5, 26, rd); };
  // Yapi tabanlari ve parseller zemini duzler
  for (const q of [...parsel.map(p => { p.q.y = 6; return p.q; }), ...yapilar.filter(o => o.duz !== 0 && o.y === undefined).map(o => ({ ...biz(o.x, o.z, o.yaw, olcu(o.t), .8), y: 4.5 }))]) { q.h = genisH(q.x, q.z, kare(sark(q.x), sark(q.z))); const u = abs(q.C) * q.a + abs(q.S) * q.b + q.y, v = abs(q.S) * q.a + abs(q.C) * q.b + q.y; hucre(q.x - u, q.z - v, q.x + u, q.z + v, 'p', q); }
  // Lav kollari: eksi ise lavin ustunde. Kollar kivrilarak iner, asagida genisler
  const lavD = (x, z) => { const dx = x - YANAR[0], dz = z - YANAR[1], l = len(dx, dz); if (l > 62) return 99; if (l < YANAR[4] - 4) return l - YANAR[4] + 4; const w = atan2(dz, dx); let m = 99; for (const [i, a] of LAV.entries()) { let d = w - a - .16 * sin(l * .13 + i * 2) - .05 * sin(l * .37 + i); d = abs(atan2(sin(d), cos(d))) * l; m = min(m, max(d - 1.5 - .035 * l, l - 50 - 3 * (i % 2))); } return m; };
  function height(x, z) {
    x = sark(x); z = sark(z); const su = suDist(x, z); if (su < -5) return -1.1; const h = kare(x, z), yd = roadDist(x, z), rd = railDist(x, z); let g = genisH(x, z, h, rd), i = 0;
    if (h?.t) for (const [a, b, s, q] of h.t) { const dx = sarf(x - a), dz = sarf(z - b), e = (dx * dx + dz * dz) / (s * s); if (e < 9) i += q * exp(-e) * smooth(9, 6, e); }
    const col = colD(x, z); if (col < 175) i += (1.6 + 1.6 * sin((x * 22 + z * 9) * W1 + 2.2 * dalga(x, z, 3, 14))) * smooth(175, 140, col) * smooth(12, 34, kentDist(x, z)); // kumullar
    if (i) i *= smooth(2.2, 15, yd) * smooth(1, 9, rd) * smooth(0, 5, patDist(x, z));
    if (h) {
      if (h.m) for (const [a, b, q, y, q2, y2] of h.m) { const dx = x - a, dz = z - b, l = len(dx, dz); if (l > q * 1.3) continue; const w = atan2(dz, dx), k = 1 + .11 * sin(w * 3 + a) + .06 * sin(w * 7 + b); i += (y * (1 - smooth(q * k - 5, q * k, l)) + (q2 ? y2 * (1 - smooth(q2 * k - 4, q2 * k, l)) : 0)) * smooth(2.8, 8, yd) * smooth(0, 3, patDist(x, z)); }
      if (h.y) { // yanardag: etegi yayvan koni, tepesinde cukur
        const [a, b, y, r, k] = YANAR, dx = x - a, dz = z - b, w = atan2(dz, dx), l = len(dx, dz) * (1 + .05 * sin(w * 5) + .03 * sin(w * 9 + 1)), t = max(0, 1 - l / r), t0 = 1 - k / r; i += y * (.3 * t + .7 * t * t) / (.3 * t0 + .7 * t0 * t0) * smooth(0, 5, patDist(x, z)); const lv = lavD(x, z); i -= (l > k - 4 ? 1.1 + 1.5 * smooth(k + 9, k - 1, l) : 0) * smooth(1.6, -.6, lv); if (l < k + 3) i = min(i, y + .5 * sin(w * 7) * smooth(k - 5, k, l) - 7.5 * smooth(k + 1, k - 4, l)); }
      if (h.d) for (const q of h.d) { const d = kutu(x, z, q); if (d < 14) { const k = smooth(1, 14, d); i *= k; g *= k; } }
      if ((i || g) && h.p) for (const q of h.p) { const dx = sarf(x - q.x), dz = sarf(z - q.z), d = max(abs(q.C * dx - q.S * dz) - q.a, abs(q.S * dx + q.C * dz) - q.b); if (d < q.y) { const k = smooth(0, q.y, d); i *= k; g = q.h + (g - q.h) * k; } }
      if (h.k) { const u = abs(x - KOPRU.x) - KOPRU.yari, v = abs(z - KOPRU.z); if (u > -3 && u < KOPRU.inis && v < 24) { const t = KOPRU.y * (1 - smooth(0, KOPRU.inis, u)) * smooth(-2.5, .2, u), c = 1 - smooth(7.4, 8 + t * 1.35, v); g += max(0, t - g) * c; i *= 1 - c; } }
    }
    return min(28.5, g + i) * smooth(0, 9, su) - 1.1 * (1 - smooth(-5, 1, su));
  }
  // Yolun ust yuzeyi: tabliyede sabit, yoksa zemin
  const yolY = (x, z, no = ky.no) => no === ky.no && abs(sarf(x - KOPRU.x)) < KOPRU.yari + .5 && abs(sarf(z - KOPRU.z)) < 6.5 ? KOPRU.y : height(x, z);

  // --- Yuzeyler ----------------------------------------------------------------------------
  // 0 cim 1 asfalt 2 kaldirim 3 tarla 4 kum 5 kar 6 kizil kaya 7 toprak 8 su 9 saha 10 cakil 11 beton 12 orman 14 kilittas 16 kuru ot 17 kara kaya 18 lav 19 renkli karo
  const karli = (x, z) => karD(x, z) < 172, kizil = (x, z) => kizilD(x, z) < 102, col = (x, z) => colD(x, z) < 172 || kuyuD(x, z) < 92, ormanlik = (x, z) => ormanD(x, z) < 104, yanar = (x, z) => len(x - YANAR[0], z - YANAR[1]) < 100;
  const kumsal = (x, z) => { x = sark(x); z = sark(z); const d = denizDist(x, z); if (d > 27 || d < 0) return false; const q = 5 * dalga(x, z, 40, 31); if (x > 580 && z > 250 && z < 540 || x < -700 && z > 250) return d < 15 + q; if (yanar(x, z)) return d < 5; if (x > 460 && z > 250 && z < 560) return d < 20 + q; if (abs(z) < 190 && x > -540 && x < -400) return false; return d < 4 + .6 * q; };
  const YH = new Array(HN * HN).fill(null), yh = (a, b, c, d, ad, v) => { for (let k = hk(b); k <= hk(d); k++) for (let i = hk(a); i <= hk(c); i++) (YH[i + HN * k] ||= { a: [], p: [] })[ad].push(v); };
  for (const q of ALAN) yh(q[0], q[1], q[2], q[3], 'a', q); for (const q of TARLA) yh(q[0], q[1], q[2], q[3], 'a', [q[0], q[1], q[2], q[3], q[4] === 'otlak' || q[4] === 'cicek' ? 0 : 3, 'tarla']); for (const p of parsel) yh(p.x - 14, p.z - 14, p.x + 14, p.z + 14, 'p', p);
  // Sehirlerde yol arasi: [yuzey, yoldan kac metreye kadar]
  const KENT = { istanbal: [14, 17], kekhattan: [2, 33], parfe: [14, 16], amsterbadem: [14, 15], mocikyo: [11, 24], liman: [11, 6] };
  function yuzey(x, z) {
    x = sark(x); z = sark(z); const su = suDist(x, z); if (su < 0) return 8; const yd = roadDist(x, z); if (yd < 0) return roadDist.en(x, z)[5] === 2 ? 7 : 1;
    if (trenDist(x, z) < .9) return 10; const kd = kentDist(x, z); if (kd < 2.1) return 2; if (cadDist(x, z) < 0) return 14;
    const h = YH[hk(x) + HN * hk(z)]; if (h) for (const q of h.a) if (kutu(x, z, q) < 0) return q[4] === 0 && patDist(x, z) < 0 ? (q[5] === 'tarla' ? 7 : 2) : q[4]; if (patDist(x, z) < 0) return 7;
    if (h) for (const p of h.p) { const dx = x - p.x, dz = z - p.z; if (abs(dx) + abs(dz) > 24) continue; const { C, S } = p.q, a = C * dx - S * dz, b = S * dx + C * dz; if (b > -2 && b < 11 && abs(a - p.sd * 6.9) < 1.6) return 11; if (b > 3 && b < 11 && abs(a - p.a0) < .8) return 2; }
    if (kumsal(x, z)) return 4; if (kd < 33) { const k = KENT[yollar[kentDist.en(x, z)[6]].sehir]; if (k && kd < k[1]) return k[0]; } if (su < 1.6) return 4;
    if (yanar(x, z)) { if (lavD(x, z) < 0) return 18; const l = len(x - YANAR[0], z - YANAR[1]); return l < 47 + 6 * dalga(x, z, 60, 44) ? 17 : l < 58 + 5 * dalga(x, z, 44, -52) ? 12 : 0; }
    if (karli(x, z)) return 5; if (kizil(x, z)) return 6; if (kapD(x, z) < 92) { const o = dalga(x, z, 13, -9) + .8 * dalga(x, z, -7, 21, 1) + .5 * dalga(x, z, 31, 17, 2); return o > .5 ? 16 : o < -.95 ? 7 : 4; } if (col(x, z)) return 4; return ormanlik(x, z) ? 12 : 0;
  }

  Object.assign(G, { height, yuzey, yolY, karli, kizil, col, ormanlik, kumsal, yanar, lavD, kap: (x, z) => kapD(x, z) < 92 }); const ag = G.ag = aglar(G);
  class Dunya extends Plan {
    roadDist(x, z) { return roadDist(x, z); }
    railDist(x, z) { return railDist(x, z); }
    lakeDist(x, z) { return suDist(x, z); }
    denizDist(x, z) { return denizDist(x, z); }
    height(x, z) { return height(x, z); }
    yolY(x, z, no) { return yolY(x, z, no); }
    yuzey(x, z) { return yuzey(x, z); }
    bolge(x, z) { let b = null, m = 1; for (const q of this.bolgeler) { const d = len(sarf(x - q.x), sarf(z - q.z)) / q.r; if (d < m) { m = d; b = q.id; } } return b; }
    layout(seed) { return esyalar(G, seed); }
    esyaSorun() { return G.esyaSorun; }
    // Nesnenin yere bastigi yaricap: yamacta en alcak noktasina oturur
    taban(t) { const g = AGAC[t]; if (g) return g[0]; const o = olcu(t); return min(6, .8 * min(o[1] - o[0], o[3] - o[2]) / 2); }
  }
  const kisi = BOLGE.reduce((s, q) => s + q[6], 0);
  return new Dunya({ boy: BOY, half: YARI, max: 120, roads, lakes: GOLLER, pave: [], field: [], hills: TEPE, zebra: ag.zebra, yollar, kesisim: ag.kesisim, graf: ag.graf, gecitler: ag.gecitler, kopruler: [{ yol: ky.no, s0: KS[0], s1: KS[1], y: KOPRU.y, x: KOPRU.x, z: KOPRU.z }], ray, patikalar, yayalar: ag.yayalar, ...ag.sabit,
    parseller: parsel.map(p => [p.x, p.z, p.yaw, p.sd * 6.9, p.a0]), yapilar, sorun, bolgeler: BOLGE.map(([id, ad, x, z, r, t]) => ({ id, ad, x, z, r, tur: t, bak: BAK[id] })), duman: [[YANAR[0], YANAR[1], 5]], sehirler: BOLGE.map(([id, ad, x, z, r, t, insan, arac, hayvan]) => ({ id, ad, x, z, r, tur: t, nufus: insan / kisi, insan, arac, hayvan })), kirazlar: KIRAZ, spawn: DOGUS, dogus: DOGUS, tarlalar: TARLA, nehir: nehirP, kanallar: kanalP, bozuk: ag.bozuk });
}
