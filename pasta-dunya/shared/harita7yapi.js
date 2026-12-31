// Harita 7'nin sabit yapilari: once elle konan simgeler, sonra yol boyunca siralanan sehir cepheleri ve bahceli evler.
// yapilar: {t, x, z, yaw, v, sehir, y?, duz?, tur}   tur: 'simge' | 'cephe' | 'kir'
import { ALAN, TARLA, KOPRU, PATIKA, KIRAZ, BAK } from './harita7veri.js';
const { abs, max, min, sin, cos, atan2, floor, round, PI } = Math, P = PI, Q = PI / 2;

// Sehirlerin cephe duzeni. [yol adi deseni, {L: [tur, agirlik], yan: yalniz bu yan, geri: kaldirimdan geri cekilme, ara: bina araligi}]
const CEPHE = [
  [/^kek_(cevre|k)/, { L: [['gokdelen7', 5], ['kule1', 3], ['kule2', 4], ['gokdelen', 3], ['blok', 1.2], ['ofis6', 1.2]], geri: .9, ara: 1.4 }], [/^kek_/, { L: [['kule2', 3], ['gokdelen', 3], ['blok', 2], ['apartman', 2], ['dukkan', 1.6], ['kafe', 1]], geri: .9, ara: 1 }],
  [/^ist_sahil/, { L: [['ahsapev', 4], ['kafe', 2], ['apartman', 1.5], ['dukkan', 1]], geri: 1, ara: .7 }], [/^ist_/, { L: [['ahsapev', 5], ['apartman', 2.4], ['dukkan', 2.4], ['kafe', 1]], geri: .8, ara: .4 }], [/^isb_/, { L: [['ahsapev', 3], ['apartman', 3], ['dukkan', 2], ['kafe', 1.4], ['parisbina', 1]], geri: .8, ara: .4 }], [/^istiklal/, { L: [['apartman', 3], ['dukkan', 4], ['kafe', 2], ['parisbina', 2]], geri: -1.6, ara: .3 }],
  [/^par_/, { L: [['parisbina', 7], ['apartman', 1.2], ['kafe', 1.6], ['dukkan', 1.2]], geri: .9, ara: .25 }],
  [/^ams_y[024]/, { L: [['kanalevi', 1]], yan: 1, geri: .5, ara: .12 }], [/^ams_y/, { L: [['kanalevi', 1]], yan: -1, geri: .5, ara: .12 }],
  [/^moc_(ana|cadde)/, { L: [['neonbina', 5], ['kule2', 1.2], ['ofis6', .8], ['dukkan', 1]], geri: .8, ara: .5 }], [/^moc_/, { L: [['neonbina', 2.6], ['japonev', 3.4], ['dukkan', 2], ['kafe', 1]], geri: .5, ara: .5 }],
  [/^kah_/, { L: [['kerpicev', 7], ['dukkan', .8], ['kafe', .5]], geri: .7, ara: 1.1, oyna: 1.2 }], [/^lim_/, { L: [['depo', 3], ['dukkan', 1], ['market', .6]], geri: 1.2, ara: 2.5 }]
];

// Sehrin taslari: turun hangi renkleri kullanilir (v). Yazilmayan tur butun renklerinden secer
const RENK = { parfe: { apartman: [3, 0, 3], dukkan: [3, 1], kafe: [0, 3], market: [0] }, mocikyo: { ofis: [0, 1], ofis6: [2, 0], dukkan: [2, 4], kafe: [2], kule2: [3] }, amsterbadem: { ev3: [0, 1, 4] }, kahvire: { ev3: [3], dukkan: [1, 3], kafe: [0, 3] }, istanbal: { apartman: [1, 0], dukkan: [0, 3], ev3: [1, 3, 2] } };

export function yapilariKur(G) {
  const { rng, tur, olcu, yollar, yol, boyunca, biz, sekil, carpar, deger, yonel, roadDist, railDist, cadDist, patDist, suDist, yapi, yapilar, parsel, sorun, OLCU } = G, hr = rng(707), sec = L => { let w = hr() * L.reduce((s, q) => s + q[1], 0); for (const q of L) if ((w -= q[1]) < 0) return q[0]; return L[0][0]; };
  const boya = (s, t) => { const n = floor(hr() * 12), L = RENK[s]?.[t]; return L ? L[n % L.length] : n; };
  // Elle konan yapi. ek: {su: suda durur, ust: hicbir sey sorulmaz, y, duz: 0 ise zemini duzlemez}
  const ayir = []; let sehir = null; const y1 = (t0, x, z, yaw = yonel(x, z), v = floor(hr() * 12), ek = {}) => { const t = tur(t0); if (!t || !OLCU[t]) return null; const q = sekil(t, x, z, yaw, .25); if (!ek.ust) { const a = deger(q, roadDist), b = deger(q, railDist) - .2, c = ek.su ? 9 : deger(q, suDist); if (min(a, b, c) < 0 || !yapi.bos(q)) { sorun.push([t0, round(x), round(z), a < 0 ? 'yol ' + a.toFixed(1) : b < 0 ? 'ray ' + b.toFixed(1) : c < 0 ? 'su ' + c.toFixed(1) : 'yapi']); return null; } } yapi.yaz(q); const o = { t, x, z, yaw, v, sehir, tur: 'simge' }; if (ek.y !== undefined) o.y = ek.y; if (ek.duz === 0) o.duz = 0; yapilar.push(o); return o; };

  // --- Kirinti Koyu: meydan ve esnaf ---------------------------------------------
  sehir = 'kirinti'; for (const [x, t, v] of [[-23.8, 'dukkan', 0], [-14.2, 'kafe', 1], [-4.6, 'dukkan', 2], [13.4, 'dukkan', 3], [23, 'kafe', 2], [32.6, 'dukkan', 4]]) y1(t, x, -12.2, 0, v);
  for (const [t, z, v] of [['kafe', 13, 0], ['dukkan', 23, 1], ['dukkan', 32.6, 3]]) y1(t, -23.1, z, Q, v); for (const [t, z, v] of [['dukkan', 13.4, 2], ['dukkan', 23, 0], ['kafe', 32.6, 3]]) y1(t, 31.8, z, -Q, v); for (const [t, x, v] of [['dukkan', -11.5, 4], ['kafe', -1.8, 2], ['dukkan', 8, 1], ['dukkan', 17.6, 0]]) y1(t, x, 38.6, P, v);
  y1('istasyon', -105, -18, -Q, 0);
  sehir = 'gol'; y1('kamelya', -214, 178, 2.8, 0); y1('kamelya', -140, 76, -2, 1); y1('kafe', -128, 140, Q, 1);
  sehir = 'mahalle'; y1('market', -140, -72, yonel(-140, -72), 1);

  // --- Istanbal -----------------------------------------------------------------------
  sehir = 'istanbal'; y1('kubbecami', -375, 55, 0, 0); y1('carsi', -300, 60, 0, 0); y1('kubbecami', -607, -57, 0, 1); y1('taskule', -607, 24, 0, 0);
  y1('istasyon', -252.2, 60, -Q, 0); y1('okul', -300, -60.4, 0, 1); y1('hastane', -372, -102.6, 0, 0); y1('itfaiyebina', -300, 130.6, 0, 0);
  { // Asma kopru: ayak | 4 3 2 1 | 1 2 3 4 | ayak; karada 4 3 2 ters yonde iner. Ayaklar kiyida
    const { x, z, y } = KOPRU, ust = { ust: 1, y, duz: 0 }; for (const s of [-1, 1]) { y1('askikopru_ayak', x + s * 50, z, 0, 0, ust); for (let i = 0; i < 4; i++) y1('askikopru_tabliye' + (i ? i + 1 : ''), x + s * (6 + 12 * i), z, s > 0 ? 0 : P, 0, ust); for (let i = 0; i < 3; i++) y1('askikopru_tabliye' + (4 - i), x + s * (58 + 12 * i), z, s > 0 ? P : 0, 0, ust); } }
  // --- Kekhattan ------------------------------------------------------------------------
  sehir = 'kekhattan'; y1('istasyon', 277, -20, Q, 1); y1('itfaiyebina', 440, 50.8, 0, 1); y1('hastane', 499, -54.8, 0, 1); y1('okul', 500, 40, 0, 0); y1('heykel_buyuk', 612, 28, -Q, 0);
  // --- Parfe -------------------------------------------------------------------------------
  sehir = 'parfe'; y1('zafertaki', -30, 396, 0, 0); y1('demirkule', 72, 361, 0, 0); y1('istasyon', 8, 231.7, 0, 2); y1('hastane', 74, 417.6, P, 2); y1('itfaiyebina', -92, 406, P, 2);
  // --- Amsterbadem ------------------------------------------------------------------------
  sehir = 'amsterbadem'; y1('yeldegirmeni7', -580, 462, Q, 0); y1('yeldegirmeni7', -582, 380, Q, 1);
  // --- Mocikyo ------------------------------------------------------------------------------
  sehir = 'mocikyo'; y1('tapinakkapisi', 270, 640.6, 0, 0); y1('pagoda', 270, 656, 0, 0); y1('istasyon', 187.6, 690, Q, 1); y1('itfaiyebina', 444, 688, yonel(444, 688), 0); y1('hastane', 394, 650, yonel(394, 652), 2);
  // --- Kahvire --------------------------------------------------------------------------------
  sehir = 'kahvire'; for (const [x, z] of [[142, -646], [92, -628], [54, -596]]) y1('piramit', x, z, 0, 0); y1('sfenks', 116, -584, 0, 0); y1('itfaiyebina', 68, -480, yonel(68, -480), 1);
  // --- Havalimanlari ---------------------------------------------------------------------------
  sehir = 'havalimani'; y1('terminal', 78, -240, 0, 0); y1('kontrolkulesi', 122, -236, 0, 0); y1('hangar', -44, -260, P, 0); y1('hangar', 172, -260, P, 1); y1('hangar', 199, -260, P, 2); y1('itfaiyebina', -8, -236, P, 0); y1('istasyon', -10, -197.4, P, 0); y1('benzinlik', 150, -232, 0, 0);
  sehir = 'havalimani2'; y1('terminal', -30, 626, P, 1); y1('kontrolkulesi', 14, 624, P, 1); y1('hangar', 58, 628, 0, 1); y1('hangar', -108, 628, 0, 0); y1('hangar', -136, 628, 0, 2);
  // --- Liman ------------------------------------------------------------------------------------
  sehir = 'liman'; for (const z of [122, 160, 198]) y1('limanvinci', 533, z, 0, round(z), { su: 1 }); y1('depo', 436, 124, 0, 0); y1('depo', 460, 124, 0, 2); y1('depo', 436, 202, P, 1); y1('depo', 460, 202, P, 3); y1('fener6', 543, 224, 0, 0);
  // --- Lunapark, stadyum ---------------------------------------------------------------------------
  sehir = 'lunapark'; y1('donmedolap', 148, 178, 0, 0); y1('lunaparktreni', 208, 180, 0, 0); y1('atlikarinca', 146, 116, 0, 0); y1('atlikarinca', 206, 116, 0, 1); y1('kahve', 176, 96, 0, 0);
  sehir = 'stadyum'; for (const x of [168.4, 190, 211.6]) { y1('tribun', x, -97.4, 0, round(x)); y1('tribun', x, -38.6, P, round(x)); } for (const z of [-78.6, -57.4]) { y1('tribun', 150.4, z, Q, round(-z)); y1('tribun', 229.6, z, -Q, round(-z)); }
  // --- Uzay ussu, kuyular -----------------------------------------------------------------------------
  sehir = 'uzay'; y1('rampa_roket', 500, -590, 0, 0); if (!G.yok.has('roket')) y1('roket', 504, -590, 0, 0, { ust: 1 }); y1('hangar', 470, -612, Q, 1); y1('depo', 512, -622, 0, 1); y1('uydu', 470, -556, .6, 0); y1('uydu', 486, -548, .6, 1); y1('uydu', 512, -548, -.5, 2); y1('kontrolkulesi', 468, -580, 0, 1);
  sehir = 'pekmez'; for (const [i, x] of [302, 324, 346, 368].entries()) for (const [k, z] of [-680, -654, -628].entries()) if ((i * 3 + k) % 5 !== 2) y1('petrolkulesi', x + (k % 2) * 6 - 3, z, i % 2 * .5 + k * .4, i + k); y1('depo', 346, -704, 0, 1) || 0; for (const x of [292, 299]) y1('silo', x, -702, 0, 0);
  // --- Kar ulkesi ----------------------------------------------------------------------------------------
  sehir = 'dondurmalp'; y1('istasyon', -219.4, -560, -Q, 1); y1('rasathane', -390, -742, 0, 0, { duz: 0 }); y1('kafe', -372, -604, 0, 3); { const [a, b, c, d] = [-376, -612, -440, -680]; for (let i = 0; i < 8; i++) y1('telesiyej', a + (c - a) * i / 7, b + (d - b) * i / 7, atan2(c - a, d - b), i, { duz: 0 }); }
  for (const [x, z, a] of [[-508, -578, 1], [-516, -590, .6], [-500, -592, .2], [-526, -578, 1.6], [-576, -520, 2], [-566, -510, 2.6], [-580, -506, 1.2]]) y1('iglo', x, z, a, 0); for (const [x, z, a] of [[-440, -500, .4], [-456, -492, 1.2], [-470, -578, 2.2]]) y1('kulubekar', x, z, a, 0);
  // --- Ciftlik, lale ovasi, orman, kanyon, Kekpadokya ---------------------------------------------------------
  sehir = 'ciftlik'; y1('ahir6', 238, 462, P, 0); y1('ahir6', 328, 466.6, P, 1); y1('ahir6', 254, 536, P, 2); for (const [x, z] of [[250, 466], [250, 472], [340, 464], [346, 464], [240, 536]]) y1('silo', x, z, 0, 0); y1('degirmen6', 288, 443, 0, 0); y1('degirmen6', 340, 520, -.6, 1); for (const z of [475, 483]) y1('sera', 259.4, z, 0, 0); y1('ev4', 318, 524, 0, 1); y1('istasyon', 142.6, 450, -Q, 1);
  sehir = 'laleova'; for (const [x, z, a] of [[-277, 372, 2.6], [-339, 375, 2.6], [-276, 466, 2.4], [-340, 467, 2.4], [-308, 448, 2.6], [-394, 356, 2.4], [-392, 480, 2.4], [-213.5, 356, 2.6], [-215, 480, 2.6]]) y1('yeldegirmeni7', x, z, a, round(abs(x))); y1('istasyon', -194.4, 430, Q, 0);
  sehir = 'orman'; for (const [x, z, a] of [[-322, -312, 2], [-378, -302, 1], [-404, -344, .6], [-344, -384, .2], [-318, -372, -1]]) y1('dagevi', x, z, a, round(abs(x)) % 4);
  sehir = 'kanyon'; y1('kemer', 360, -384, 0, 0); y1('kemer', 446, -474, 1.1, 1); y1('benzinlik', 317, -352, yonel(317, -352), 2);
  sehir = 'kekpadokya'; y1('kerpicev', 428, 392, .4, 0); y1('kerpicev', 436, 502, 2.6, 1); for (let n = 0, i = 0; n < 34 && i < 900; i++) { const x = 398 + hr() * 126, z = 356 + hr() * 164, t = tur('peribacasi'), q = sekil(t, x, z, 0, 1.4); if (abs((x - 460) / 72) ** 2 + abs((z - 440) / 90) ** 2 > 1 || engel(q, 1.4) || x > 440 && x < 490 && z > 404 && z < 458) continue; if (y1('peribacasi', x, z, hr() * 6, i)) n++; }
  sehir = 'adalar'; y1('kafe', 668, 352, P, 1); y1('kafe', 706, 380, -1, 3); for (const [x, z] of [[646, 372], [662, 396], [690, 360], [736, 306], [700, 480], [-744, 428], [634, 392]]) y1('kamelya', x, z, x, round(z)); y1('fener6', -690, -330, 0, 1); y1('fener6', 604, 640, 0, 0);
  sehir = 'yanardag'; y1('kulubekar', 612, -414, -Q, 1);

  // --- Kendiliginden siralananlar --------------------------------------------------------------------------------
  const ayirK = (a, b, c, d) => ayir.push({ x: (a + c) / 2, z: (b + d) / 2, a: (c - a) / 2, b: (d - b) / 2, C: 1, S: 0 });
  for (const q of ALAN) if (!(q[4] === 11 && q[0] === 422)) ayirK(q[0], q[1], q[2], q[3]); for (const q of TARLA) ayirK(q[0], q[1], q[2], q[3]); ayirK(KOPRU.x - KOPRU.yari, KOPRU.z - 9, KOPRU.x + KOPRU.yari, KOPRU.z + 9); for (const [a, b] of KIRAZ) ayirK(a - 1.4, b - 1.4, a + 1.4, b + 1.4); for (const [a, b] of Object.values(BAK)) ayirK(a - 2.6, b - 2.6, a + 2.6, b + 2.6); ayirK(30, 326, 110, 396); ayirK(-433, -180, -418, 180); ayirK(-530, -145, -515, 160);
  function engel(q, g = 2.25, yaya = .5) { if (!yapi.bos(q)) return true; for (const r of ayir) if (carpar(q, r)) return true; return deger(q, roadDist, 4) < g || deger(q, railDist, 4) < 2.4 || deger(q, cadDist, 4) < -1.8 || deger(q, suDist, 4) < 1.2 || deger(q, patDist, 2) < yaya; }
  // Yol boyunca cephe: ardisik binalar, yuzleri yola. yan 1: gidis yonunun sagi
  const cephe = (y, yan, { L, geri, ara, oyna = 0 }, s0 = 0, s1 = y.boy) => {
    const en = t => { const o = olcu(tur(t)); return o[1] - o[0]; }, diz = L.map(q => q[0]).filter(tur).sort((a, b) => en(a) - en(b)); // ilk secilen sigmazsa en dar olan denenir; o da sigmazsa ilerlenir
    for (let s = s0; s < s1;) { const ilk = sec(L), sira = [ilk, ...diz.filter(t => t !== ilk)]; let kondu = 0;
      for (const t0 of sira) { const t = tur(t0); if (!t) continue; const o = olcu(t), W = o[1] - o[0], m = s + W / 2; if (m + W / 2 > s1 + 2) continue; const [x, z, u, v] = boyunca(y, m), nx = -v * yan, nz = u * yan, yaw = atan2(-nx, -nz), g = y.w + 2.1 + geri + o[3] + oyna * hr(), kay = (o[0] + o[1]) / 2, X = x + nx * g - cos(yaw) * kay, Z = z + nz * g + sin(yaw) * kay, q = sekil(t, X, Z, yaw, .04); if (engel(q)) { if (t0 === diz[0]) break; continue; }
        yapi.yaz(q); yapilar.push({ t, x: X, z: Z, yaw, v: boya(y.sehir, t), sehir: y.sehir, tur: 'cephe', yol: y.no }); s += W + ara * (.6 + .8 * hr()); kondu = 1; break; }
      if (!kondu) s += 1.6; } };
  for (const y of yollar) { if (y.tip !== 0 && y.tip !== 4 || y.ad === 'kopru') continue; const c = CEPHE.find(q => q[0].test(y.ad)); if (c) for (const yan of c[1].yan ? [c[1].yan] : [1, -1]) cephe(y, yan, c[1]); }

  // Bahceli evler: parsel yerel eksenleri +z yola bakar, yol kenari b = 11
  const EVLER = ['ev2', 'ev1', 'ev3', 'ev4'], lotKutu = [-9.45, 9.45, -10.2, 8.8]; let evNo = 0;
  const ev = (x, z, yaw, t0, bolge) => { const q = biz(x, z, yaw, lotKutu); if (engel(q, 1.9)) return false; const n = evNo++, sd = hr() < .5 ? 1 : -1, t = t0 || EVLER[(n * 7 + floor(hr() * 2)) % 4], o = olcu(t), b0 = o[3] > 5.2 ? 5.2 - o[3] : 0, a0 = -sd * (8.9 - (o[1] - o[0]) / 2) - (o[0] + o[1]) / 2, p = { x, z, yaw, sd, t, a0, b0, v: floor(hr() * 12), q, no: n, sehir: bolge }, C = cos(yaw), S = sin(yaw); parsel.push(p); yapi.yaz(q); q.lot = 1; yapilar.push({ t, x: x + C * a0 + S * b0, z: z - S * a0 + C * b0, yaw, v: p.v, sehir: bolge, tur: 'ev' }); return true; };
  const sira = (ad, yan, s0, s1, t, ara = 0) => { const y = yol(ad); for (let s = s0; s < min(s1, y.boy); s += .8) { const [x, z, u, v] = boyunca(y, s), nx = -v * yan, nz = u * yan, g = y.w + 11; if (ev(x + nx * g, z + nz * g, atan2(-nx, -nz), t, y.sehir || G.bolgeAd?.(x, z) || 'kir')) s += 18.3 + ara * hr() * 2; } };
  const S9 = 1e9; for (const ad of ['bakkal', 'cinarli', 'halka', 'ana', 'muh_halka', 'muh_orta', 'muh_hilal', 'muh_yol']) for (const yan of [1, -1]) sira(ad, yan, 0, S9);
  for (const ad of ['kar_halka', 'kar_orta']) for (const yan of [1, -1]) sira(ad, yan, 0, S9, 'dagevi', 2);
  // Kir yollarinda seyrek evler
  for (const [ad, t, ara] of [['bati', 0, 14], ['dogu', 0, 16], ['golyolu', 0, 14], ['guney', 0, 14], ['havayolu', 0, 26], ['parguney', 0, 16], ['laleyolu', 0, 12], ['gofret', 0, 34], ['sahilyolu', 0, 18], ['orman', 'dagevi', 30], ['yayla', 'dagevi', 34], ['guneydogu', 0, 16], ['limanyolu', 0, 14], ['kapmoc', 0, 20], ['parcif', 0, 12], ['cif_halka', 0, 40], ['karcol', 'dagevi', 60]]) for (const yan of [1, -1]) sira(ad, yan, 12 + hr() * 14, S9, t || undefined, ara);
  G.ayir = ayir; G.engel = engel;
}
