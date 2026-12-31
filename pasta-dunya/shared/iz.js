// Aletlerin biraktigi izler (isirik sekilleri). Bir kaydin b.s alani hangi surumun sekliyle oynatilacagini soyler; eski surumler DEGISTIRILMEZ
import { TOOLS } from './rules.js';
const { abs, max, min, sqrt, hypot, sin, cos, atan2, PI } = Math;
const SIRA = ['catal', 'kasik', 'servis', 'pizza', 'dondurma', 'cirpici', 'yildiz', 'altin']; // s 3-5 kayitlarindaki alet numaralari
// Yarim boylar (sag, yukari, ileri), lokma yaricapi cinsinden
// (Math.hypot cok yavas; milyonlarca kez cagrildigi icin elle yazildi)
const len2 = (a, b) => sqrt(a * a + b * b), len3 = (a, b, c) => sqrt(a * a + b * b + c * c);
const ell = (a, b, c, x, y, z) => { const p = a / x, q = b / y, w = c / z, k0 = len3(p, q, w), k1 = len3(p / x, q / y, w / z); return k1 < 1e-9 ? -min(x, y, z) : k0 * (k0 - 1) / k1; };
const block = (a, b, c, x, y, z, e) => { const p = abs(a) - x + e, q = abs(b) - y + e, w = abs(c) - z + e; return len3(max(p, 0), max(q, 0), max(w, 0)) + min(max(p, q, w), 0) - e; };
const star = (a, b, c, x, z) => { const l = len2(a, b), sec = 2 * PI / 5; let t = atan2(a, b) % sec; if (t < 0) t += sec; t = abs(t - sec / 2) / (sec / 2); return max((l - x * (.46 + .54 * t * t)) * .8, abs(c) - z); }; // t 1: uc, 0: girinti
const fork = (a, b, c, x, y, z, p, k) => (ell(a, b, c, x, y, z) + k * (.5 - .5 * cos(2 * PI * a / p))) * .8; // dislerin arasinda sirt kalir
// Her aletin izi kendine benzer. f: birim olcude mesafe (disarisi pozitif), R: en uzak nokta
export const IZ = {
  catal: { f: (a, b, c) => fork(a, b, c, 1.16, .95, 1.28, .58, .13), R: 1.3 },             // yuvarlak lokma, uzerinde dislerin oluklari
  kasik: { f: (a, b, c) => ell(a, b, c, 1.04, .86, 1.5), R: 1.5 },                          // puruzsuz, uzun oval
  servis: { f: (a, b, c) => block(a, b, c, 2.35, .5 - .16 * min(1, max(-1, c)), .98, .05), R: 2.65 }, // uzun ve duz dilim
  pizza: { f: (a, b, c) => { const p = len2(b, c) - 2.3, q = abs(a) - .38; return len2(max(p, 0), max(q, 0)) + min(max(p, q), 0); }, R: 2.36 }, // ince, daire yarik
  dondurma: { f: (a, b, c) => len3(a, b, c) - 1.34, R: 1.34 },
  cirpici: { f: (a, b, c) => (ell(a, b, c, 2.15, 1, 1.55) + .2 * (.5 - .5 * cos(10 * atan2(b, a)))) * .75, R: 2.2 }, // tel izleri
  yildiz: { f: (a, b, c) => star(a, b, c, 2.1, 1.3), R: 2.48 },
  altin: { f: (a, b, c) => fork(a, b, c, 1.95, 1.6, 1.95, 1.0, .22), R: 2 }
};
// --- s 6: kenarlar kopmus kek gibi puturlu. yirt: kopma gurultusu (k: siddet)
const yirt = (a, b, c, k) => k * (sin(5.3 * a + 3.1 * b + 1) * sin(4.7 * c - 2.2 * a) + .7 * sin(8.9 * b - 5.9 * c + 2) * sin(7.7 * a + 1.3 * c) + .4 * sin(15.1 * a + 9.3 * c) * sin(13.7 * b - 6.1 * a));
// Disler: aletin girdigi yonde (c) uzanan oluklar. n dis, p aralik, k aradaki sirtin boyu
const dis = (a, n, p, k) => { const e = n % 2 ? 0 : .5, t = max(-(n - 1) / 2, min((n - 1) / 2, Math.round(a / p - e) + e)), q = abs(a - t * p) / p * 2; return k * min(1, q * q); };
// W: aletin yaricap cinsinden tam eni (hero.js aleti oyuga denk getirir)
export const GEN = { catal: 1.95, kasik: 2, servis: 4.7, spatula: 3.2, pizza: 4.6, dondurma: 2.7, burgu: 1.65, kepce: 3.5, cirpici: 4, yildiz: 4.1, pence: 4.2, altin: 3.7 };
export const IZ6 = {
  catal: { f: (a, b, c) => (ell(a, b, c, 1.02, .95, 1.5) + dis(a, 4, .46, .22) * (.45 + .55 * min(1, max(0, c + .35))) + yirt(a, b, c, .05)) * .72, R: 1.6 },
  kasik: { f: (a, b, c) => ell(a, b, c, 1.02, .9, 1.55) * .95 + yirt(a, b, c, .012), R: 1.6 },
  servis: { f: (a, b, c) => block(a, b, c, 2.35, .52 - .16 * min(1, max(-1, c)), 1, .04) * .95 + yirt(a, b, c, .018), R: 2.7 },
  spatula: { f: (a, b, c) => block(a, b, c, 1.62, .4, 1.62, .05) * .93 + yirt(a, b, c, .03), R: 2.4 },
  pizza: { f: (a, b, c) => { const p = len2(b, c) - 2.3, q = abs(a) - .36; return (len2(max(p, 0), max(q, 0)) + min(max(p, q), 0)) * .95 + yirt(a, b, c, .02); }, R: 2.42 },
  dondurma: { f: (a, b, c) => (len3(a, b, c) - 1.34) * .95 + .03 * sin(9 * b + 2 * sin(3 * a)), R: 1.42 },
  burgu: { f: (a, b, c) => { const l = len2(a, b), q = l - .82 - .07 * cos(atan2(b, a) - c * 6), w = abs(c) - 2.5; return (len2(max(q, 0), max(w, 0)) + min(max(q, w), 0)) * .85; }, R: 2.75 },
  kepce: { f: (a, b, c) => ell(a, b, c, 1.75, 1.4, 1.85) * .95 + yirt(a, b, c, .03), R: 1.95 },
  cirpici: { f: (a, b, c) => (ell(a, b, c, 2.15, 1.05, 1.6) + .22 * (.5 - .5 * cos(10 * atan2(b, a)))) * .72 + yirt(a, b, c, .02), R: 2.25 },
  yildiz: { f: (a, b, c) => star(a, b, c, 2.1, 1.35) * .96 + yirt(a, b, c, .015), R: 2.55 },
  pence: { f: (a, b, c) => (ell(a, b, c, 2.25, 1.3, 1.75) + dis(a, 5, .82, .55)) * .62 + yirt(a, b, c, .03), R: 2.35 },
  altin: { f: (a, b, c) => (ell(a, b, c, 1.95, 1.65, 2.05) + dis(a, 4, .86, .34) * (.45 + .55 * min(1, max(0, c + .5))) + yirt(a, b, c, .07)) * .7, R: 2.2 }
};
// Ucuz sinir: ayni sekil, kopma gurultusu olmadan (g), ve gurultunun en cok ekleyebilecegi (y): g - y <= f <= g + y. Oyarken sonucu zaten belli noktalar atlanir
const YIRT = 2.1001, sinir = (id, g, y) => { IZ6[id].g = g; IZ6[id].y = y * YIRT + 1e-6; };
for (const id of ['pizza', 'dondurma', 'burgu']) IZ6[id].blok = true; // gurultusuz da egimi dusuk (yildiz ve cirpici degil)
sinir('catal', (a, b, c) => (ell(a, b, c, 1.02, .95, 1.5) + dis(a, 4, .46, .22) * (.45 + .55 * min(1, max(0, c + .35)))) * .72, .05 * .72);
sinir('kasik', (a, b, c) => ell(a, b, c, 1.02, .9, 1.55) * .95, .012);
sinir('servis', (a, b, c) => block(a, b, c, 2.35, .52 - .16 * min(1, max(-1, c)), 1, .04) * .95, .018);
sinir('spatula', (a, b, c) => block(a, b, c, 1.62, .4, 1.62, .05) * .93, .03);
sinir('kepce', (a, b, c) => ell(a, b, c, 1.75, 1.4, 1.85) * .95, .03);
sinir('pence', (a, b, c) => (ell(a, b, c, 2.25, 1.3, 1.75) + dis(a, 5, .82, .55)) * .62, .03);
sinir('altin', (a, b, c) => (ell(a, b, c, 1.95, 1.65, 2.05) + dis(a, 4, .86, .34) * (.45 + .55 * min(1, max(0, c + .5)))) * .7, .07 * .7);
sinir('cirpici', (a, b, c) => (ell(a, b, c, 2.15, 1.05, 1.6) + .22 * (.5 - .5 * cos(10 * atan2(b, a)))) * .72, .02);
sinir('yildiz', (a, b, c) => star(a, b, c, 2.1, 1.35) * .96, .015);
// Bu ikisinin sekli eksene yakin cok dik doner, blok atlamaya uymaz. b: dislerin ve uclarin ortalamasi olan yumusak sekil, yb: gercek sekil ondan en cok bu kadar sapar
const blokla = (id, b, y) => { IZ6[id].b = b; IZ6[id].yb = y + IZ6[id].y; };
blokla('cirpici', (a, b, c) => (ell(a, b, c, 2.15, 1.05, 1.6) + .11) * .72, .11 * .72);
blokla('yildiz', (a, b, c) => max((len2(a, b) - 1.533) * .8, abs(c) - 1.35) * .96, .4537 * .96);
// --- Yetenek izleri (b.y: ad, b.e: [3-4 sayi], b.n). Olculer metre: (a, b, c, r, e, n) -> mesafe -------------------------------------
// e, sur ve oluk'ta yolun iki ucu arasindaki fark (yerel: sag, yukari, ileri; sur'da 4.: en carpani); merkez yolun ortasidir. dilim'de [boy (eksi: ucu ilerde), yarim en, yarim derinlik]
const yol2 = (T, c, L, ec) => { const l = L * L + ec * ec, t = l < 1e-9 ? 0 : max(-.5, min(.5, (T * L + c * ec) / l)); return len2(T - t * L, c - t * ec); };
export const YIZ = {
  // Teker: yol boyunca suruklenen ince disk. n 1: iki teker yan yana
  sur: { f: (a, b, c, r, e, n) => { const L = len2(e[0], e[1]), ta = L > 1e-6 ? e[0] / L : 0, tb = L > 1e-6 ? e[1] / L : 1, N = a * tb - b * ta, w = .4 * r * (e[3] || 1), p = yol2(a * ta + b * tb, c, L, e[2]) - 2.3 * r, q = (n ? abs(abs(N) - 1.25 * r) : abs(N)) - w; return (len2(max(p, 0), max(q, 0)) + min(max(p, q), 0)) * .95; }, R: (r, e, n) => len3(e[0], e[1], e[2]) / 2 + len2(2.3 * r, (n ? 1.25 : 0) * r + .4 * r * (e[3] || 1)) + .05 * r },
  // Kepce: yol boyunca cekilen yuvarlak oluk
  oluk: { f: (a, b, c, r, e) => { const l = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], t = l < 1e-9 ? 0 : max(-.5, min(.5, (a * e[0] + b * e[1] + c * e[2]) / l)); return (len3(a - t * e[0], (b - t * e[1]) * 1.15, c - t * e[2]) - 1.55 * r) * .88 + yirt(a / r, b / r, c / r, .025) * r; }, R: (r, e) => len3(e[0], e[1], e[2]) / 2 + 1.7 * r },
  // Pasta dilimi: ucu sivri, arkasi yuvarlak kama
  dilim: { f: (a, b, c, r, e) => { const L = abs(e[0]), s = e[0] < 0 ? L / 2 - c : c + L / 2, k = e[1] / L, q = (abs(a) - s * k) / sqrt(1 + k * k), p = len2(a, max(0, s)) - L; return max(q, p, abs(b) - e[2]) * .97 + yirt(a / r, b / r, c / r, .012) * r; }, R: (r, e) => len3(abs(e[0]) / 2, e[1], e[2]) + .1 * r },
  // Spatula: kalin, kare krep
  krep: { f: (a, b, c, r) => (block(a, b, c, 1.75 * r, .72 * r, 1.75 * r, .12 * r) + yirt(a / r, b / r, c / r, .03) * r) * .93, R: r => 2.7 * r },
  // Iki elle sokulen kaba parca: her yanda bes tirnak
  cekis: { f: (a, b, c, r) => ((ell(a / r, b / r, c / r, 2.1, 1.25, 1.6) + dis(a / r, 10, .42, .3)) * .62 + yirt(a / r, b / r, c / r, .05)) * r, R: r => 2.3 * r }
};
// Surum 3 kayitlarindaki isiriklar eski sekilleriyle oynatilir
const ESKI = [['sph', 1], ['ell', 1.35, .95, 1.05], ['box', 1.35, .62, 1.35], ['box', .42, 1.2, 3.1], ['sph', 1.32], ['ell', 2.1, .9, 1.4], ['star', 2.1, 2.1, 1.3], ['ell', 1.9, 1.6, 1.8]];
export const izOf = b => {
  if (b.y) { const z = YIZ[b.y], r = b.r, e = b.e || [0, 0, 0], n = b.n | 0; return { f: (x, y, c) => z.f(x, y, c, r, e, n), R: z.R(r, e, n) }; }
  const r = b.r; if (b.s >= 6) { const z = IZ6[TOOLS[b.tool].id]; return { f: (x, y, c) => z.f(x / r, y / r, c / r) * r, R: z.R * r, blok: !!(z.g && !z.b || z.blok), ...(z.b ? { b: (x, y, c) => z.b(x / r, y / r, c / r) * r, yb: z.yb * r } : {}), ...(z.g ? { g: (x, y, c) => z.g(x / r, y / r, c / r) * r, y: z.y * r } : {}) }; } if (b.s >= 4) { const z = IZ[SIRA[b.tool]]; return { f: (x, y, c) => z.f(x / r, y / r, c / r) * r, R: z.R * r }; }
  const [t, ...q] = ESKI[b.tool], [x, y, z] = q.map(v => v * r);
  if (t === 'sph') return { f: (a, b, c) => sqrt(a * a + b * b + c * c) - x, R: x };
  if (t === 'ell') return { f: (a, b, c) => ell(a, b, c, x, y, z), R: max(x, y, z) };
  if (t === 'star') return { f: (a, b, c) => star(a, b, c, x, z), R: hypot(x, z) };
  return { f: (a, b, c, n = 0) => block(a, b, c, max(x, n), max(y, n), max(z, n), min(max(x, n), max(y, n), max(z, n)) * .35), R: hypot(x, y, z) };
};
export const biteBound = (tool, r) => r * IZ[SIRA[tool]].R;
