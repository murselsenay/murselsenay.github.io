// Nufus: insanlar, hayvanlar, araclar, trenler, ucaklar, gemiler. Yalniz sunucuda calisir; sayisi baslangicta bellidir, yenen geri gelmez.
// Canlilarin cogu kendi hattinda, saatin fonksiyonu olarak dolasir ve hic is cikarmaz (canlilar.js 'parca'). Yalniz oyuncuya yakin olanlar "uyanir":
// kacar, yorulur, saklanir, tokezler; araclar durur, korna calar, geri doner. Her karar yeni bir parcadir, telde 24 bayttir.
import { TUR, SINIF, HAL, DUR, HAT, CIZ, SERBEST, ICERDE, SU, yer, donustur, hatlariKur, DEVIR, tamYaz, AZAMI_SURE } from './shared/canlilar.js';
import { anda, yolBul } from './shared/canliyol.js';
import { TYPES } from './shared/turler.js';
import { proto } from './shared/world.js';
import { sarf, sark, mesafe } from './shared/kure.js';
const { sin, cos, atan2, min, max, floor, ceil, round, sqrt, abs, hypot, PI } = Math, TAU = 2 * PI;

export const SAYI = { insan: 1200, hayvan: 300 };
// Kaos esikleri (sehrin isisi) ve sogumasi
export const ESIK = [0, 8, 24, 48, 80, 125], SOGUMA = 1 / 75;
const GOZ = 32, GN = 48, goz = v => ((floor((v + 768) / GOZ) % GN) + GN) % GN, AZ_TEHDIT = 2.2, MAXYANGIN = 22, SUY = SU - .02, A3 = [0, 0, 0], r3 = v => round(v * 1e3) / 1e3, r4 = v => round(v * 1e4) / 1e4;
const KACMAZ = new Set(['kac', 'saklan', 'cukur', 'yolcu']);
const ISLER = { kac: 'dusunKac', saklan: 'dusunSaklan', bak: 'dusunBak', don: 'eve', cukur: 'dusunCukur', gez: 'dusunGez', uc: 'dusunUc', engel: 'dusunEngel', izle: 'dusunIzle', kacar: 'dusunKacar', yelken: 'dusunYelken', rota: 'dusunRota', park: 'dusunPark', gorevli: 'dusunGorevli', helikop: 'dusunHeli', bosalt: 'dusunBosalt' };
const rastgele = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Yolun s metresindeki nokta (acilmis)
const nokta = (y, s) => { const p = y.p; y.l ||= p.slice(1).map((q, i) => hypot(sarf(q[0] - p[i][0]), sarf(q[1] - p[i][1]))); if (y.kapali) s -= floor(s / y.boy) * y.boy; else s = max(0, min(y.boy, s)); let i = 0; for (; i < p.length - 2 && s > y.l[i]; i++) s -= y.l[i]; const l = y.l[i] || 1; return [p[i][0] + sarf(p[i + 1][0] - p[i][0]) * s / l, p[i][1] + sarf(p[i + 1][1] - p[i][1]) * s / l]; };

export class Nufus {
  constructor(game, kayit = null) {
    const W = this.w = game.world, M = this.M = W.plan; this.g = game; this.t = 0; this.saat = null; this.C = []; this.goz = Array.from({ length: GN * GN }, () => new Set()); this.uyanik = new Set(); this.degisen = new Set(); this.giden = []; this.tehdit = []; this.kapi = 0; this.o = {}; this.o2 = {}; this.R = Math.random;
    this.sayi = Object.fromEntries(SINIF.map(s => [s, [0, 0]])); this.hacim = 0; this.yangin = []; this.yanginNo = 0; this.yanginDegis = false; this.oyuncu = new Map(); this.trenler = []; this.bozuk = new Set(); this.boy = new Map();
    this.sehir = (M.sehirler || M.bolgeler || []).map((s, i) => ({ no: i, id: s.id, ad: s.ad, x: s.x, z: s.z, r: s.r, isi: 0, duzey: 0, enCok: 0, son: -99 }));
    this.hat = hatlariKur(M, (x, z) => W.origHeight(x, z)); this.H = this.hat.L; if (this.H.length || M.suru) this.kur(game.seed);
    for (const c of this.C) { c.sehir = this.sehirNo(c.x, c.z); const n = this.sayi[c.T.sinif]; if (n) { n[0]++; n[1]++; this.hacim += this.hacmi(c); } }
    if (kayit?.y) { const B = Uint8Array.from(atob(kayit.y), c => c.charCodeAt(0)); for (const c of this.C) if (B[c.id >> 3] >> (c.id & 7) & 1) this.yok(c, true); (kayit.isi || []).forEach((v, i) => { if (this.sehir[i]) this.sehir[i].isi = v; }); for (const c of this.C) if (c.m === ICERDE && !c.yok && this.C[c.a].yok) this.disari(c, this.C[c.a]); this.degisen.clear(); }
  }
  get var() { return this.C.length > 0; }
  sehirNo(x, z) { let e = -1, m = 1e9; for (const s of this.sehir) { const d = mesafe(x, z, s.x, s.z) / s.r; if (d < 1.35 && d < m) { m = d; e = s.no; } } return e; }
  hacmi(c) { return c.T.canli ? c.T.vol : proto(c.T.ad).volume; }
  // Aracin kutusu: yari boylar ve merkez (yerel: +x on)
  kutu(T) { let k = this.boy.get(T); if (!k) { const g = proto(T.ad).grid, m = 2 * g.h, X = (g.nx - 1) * g.h, Y = (g.ny - 1) * g.h, Z = (g.nz - 1) * g.h; this.boy.set(T, k = { x: X / 2 - m, y: Y / 2 - m, z: Z / 2 - m, cx: g.ox + X / 2, cy: g.oy + Y / 2, cz: g.oz + Z / 2 }); } return k; }

  // === Baslangic nufusu ===================================================================================================
  yeni(ad, ev, ek) { const T = TUR[ad]; if (!T || !T.canli && !TYPES[ad]) return null; const c = { id: this.C.length, T, var: 0, yok: false, is: 'ev', sonra: 0, guc: 1, gordu: 0, x: 0, z: 0, g: -1, ek: 0, ev: { m: DUR, a: 0, b: 0, c: 0, v: 0, t0: 0, sure: 0, y: NaN, hal: 0, ...ev }, ...ek }; const e = c.ev; e.v = round(e.v * 256) / 256; e.a = Math.fround(e.a); e.b = Math.fround(e.b); Object.assign(c, e); this.C.push(c); this.yerles(c); return c; }
  kur(seed) {
    const r = rastgele(seed * 7919 + 13), M = this.M, H = this.hat, W = this.w, karistir = L => { for (let i = L.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0;[L[i], L[j]] = [L[j], L[i]]; } return L; };
    // --- Araclar (once: insanlar bazilarina biner)
    for (const a of H.arac) this.yeni(a.t, { m: CIZ, a: a.j * DEVIR, b: a.h }, { var: r() * 8 | 0 });
    const kisisi = (c, ad, n) => { for (let i = 0; c && i < n; i++) this.yeni(ad, { m: ICERDE, a: c.id }, { arac: c.id }); };
    const garaj = (yerler, ad, kisi, n) => { for (const [X, Z, y] of yerler) for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) * 3.4, x = sark(X + cos(y) * k), z = sark(Z - sin(y) * k); kisisi(this.yeni(ad, { m: DUR, a: x, b: z, c: y }, { gorevli: 1, evde: [x, z] }), kisi, 2); } };
    const cevir = (i0, ad, adim, kisi) => { for (let i = i0; i < H.arac.length; i += adim) { const c = this.C[i]; if (!c.gorevli) { c.T = TUR[ad]; c.gorevli = 1; kisisi(c, kisi, 2); } } }; // ozel yeri yoksa trafikteki araclardan
    if (M.karakol?.length) garaj(M.karakol, 'polis', 'memur', max(2, min(4, ceil(18 / M.karakol.length)))); else cevir(0, 'polis', 6, 'memur');
    if (M.itfaiyeler?.length) garaj(M.itfaiyeler, 'itfaiye', 'itfaiyeci', max(1, min(2, ceil(9 / M.itfaiyeler.length)))); else cevir(3, 'itfaiye', 12, 'itfaiyeci');
    if (M.hastaneler?.length) garaj(M.hastaneler, 'ambulans', 'hostes', 1);
    for (const q of H.ray) { const h = this.H[q.no]; for (let k = 0; k < q.tren; k++) { const ofs = k * h.sure / q.tren, tren = { L: [], h: q.no, dur: 0 }, v = r() * 3 | 0, tr = q.tur === 'tramvay'; let s = 0; for (let i = 0; i <= (tr ? min(2, q.vagon) : q.vagon); i++) { const c = this.yeni(tr ? 'tramvay' : i ? 'vagon' : 'lokomotif', { m: CIZ, a: ofs, b: q.no, v: s }, { var: v, tren }); if (!c) break; tren.L.push(c); s += tr ? this.kutu(c.T).x * 2 + .4 : 14.75; } if (tren.L.length) this.trenler.push(tren); } }
    H.ucus.forEach((u, i) => { const h = this.H[u.no], n = u.n || 1; for (let k = 0; k < n; k++) { const c = this.yeni(u.buyuk ? 'ucak_yolcu' : 'ucak_pervaneli', { m: CIZ, a: h.sure * (k / n + (u.faz || 0)) % h.sure, b: u.no }, { var: r() * 4 | 0, ucus: u }); kisisi(c, 'pilot', 1); if (u.buyuk) kisisi(c, 'hostes', 2); } });
    H.heli.forEach((q, i) => kisisi(this.yeni('helikopter', { m: HAT, a: i * 77 % this.H[q.no].boy, b: q.no, v: 11, hal: HAL.UC }, { var: i, gorevli: 1 }), 'pilot', 1));
    for (const no of H.balon) this.yeni('balon', { m: HAT, a: r() * 50, b: no, v: 1.6, hal: HAL.UC }, { var: r() * 5 | 0 });
    for (const d of H.deniz) for (let i = 0; i < d.n; i++) if (TUR[d.t]) this.yeni(d.t, { m: HAT, a: this.H[d.no].boy * (i + r() * .4) / d.n, b: d.no, v: d.hiz || TUR[d.t].hiz }, { var: d.v ?? (r() * 4 | 0) });
    // --- Insanlar: once ozel yerler (bank, sezlong, meydan), kalani kaldirimlara
    let kalan = SAYI.insan - this.C.filter(c => c.T.sinif === 'insan').length; const SH = M.sehirler || M.bolgeler || [];
    const kim = (x, z) => { const q = SH[this.sehirNo(x, z)], e = q ? `${q.tema || ''} ${q.tur || ''} ${q.id}` : '', u = r(); if (/kar|kis|buz/.test(e) && u < .8) return 'kislik'; if (/neon|dogu|tapinak/.test(e) && u < .4) return 'kimono'; if (/tropik|plaj|ada/.test(e) && u < .75) return 'tatilci'; if (/ciftlik|tarla|ova/.test(e) && u < .6) return 'ciftci'; if (/kule|gokdelen|carsi|merkez/.test(e) && u < .3) return 'isadami'; if (/col|ask|kanal|bogaz|havalimani/.test(e) && u < .3) return 'turist'; if (/santiye|liman|petrol/.test(e) && u < .4) return 'insaatci'; const w = r(); return w < .38 ? 'insan' : w < .76 ? 'kadin' : w < .88 ? 'cocuk' : w < .95 ? 'yasli' : 'asci'; };
    for (const o of karistir(W.objects.filter(o => o && !o.gone && /^(bank6?|sezlong)$/.test(o.t))).slice(0, 90)) { if (r() < .3) continue; const y = o.yaw ?? 2 * atan2(o.q[1], o.q[3]), sz = o.t === 'sezlong', k = sz ? 0 : r() < .5 ? -.42 : .42; this.yeni(sz ? 'tatilci' : kim(o.x, o.z), { a: sark(o.x + cos(y) * k), b: sark(o.z - sin(y) * k), c: y, y: o.y, hal: HAL.OTUR }, { esya: o.id }); kalan--; }
    for (const m of M.meydanlar || []) for (let i = 0; i < (m.n || 6) * 1.8 && kalan > 0; i++) { const a = r() * TAU, d = sqrt(r()) * m.r * 1.25, x = sark(m.x + sin(a) * d), z = sark(m.z + cos(a) * d); if (!this.bos(x, z)) continue; const y = r() * TAU, es = r() < .6; this.yeni(kim(x, z), { a: x, b: z, c: y, hal: es ? HAL.SOHBET : HAL.BEKLE }); kalan--; const X = sark(x + sin(y) * .95), Z = sark(z + cos(y) * .95); if (es && kalan > 0 && this.bos(X, Z)) { this.yeni(kim(x, z), { a: X, b: Z, c: y + PI, hal: HAL.SOHBET }); kalan--; } }
    for (const a of M.havalimanlari || []) { const [x, z, q = 9] = a.bekleme || a.kapi || []; for (let i = 0; x !== undefined && i < 12 && kalan > 0; i++) { const u = r() * TAU, d = sqrt(r()) * q, X = sark(x + sin(u) * d), Z = sark(z + cos(u) * d); if (!this.bos(X, Z)) continue; this.yeni(r() < .6 ? 'turist' : r() < .3 ? 'pilot' : kim(x, z), { a: X, b: Z, c: r() * TAU, hal: HAL.BEKLE }); kalan--; } }
    const Y = H.yaya, pay = Y.map(y => y.n ?? this.H[y.no].boy / 14), T = pay.reduce((a, b) => a + b, 0) || 1, K = kalan; let art = 0; Y.forEach((y, k) => { const h = this.H[y.no]; art += pay[k] / T * K; const n = floor(art + 1e-6); art -= n; for (let i = 0; i < n; i++) { const s = (i + r() * .8) / n * h.boy; h.al(s, A3); const ad = kim(A3[0], A3[2]), yon = r() < .5 ? 1 : -1;
      if (r() < .1) this.yeni(ad, { m: HAT, a: s, b: y.no, c: .3 * yon, v: 0, hal: r() < .5 ? HAL.BEKLE : HAL.BAK }); else this.yeni(ad, { m: HAT, a: s, b: y.no, c: .3 * yon, v: TUR[ad].yuru * (.8 + r() * .45) * yon }); } });
    // --- Hayvanlar (suru yoksa kind 6'nin bilinen yerleri)
    let hk = SAYI.hayvan; const HV = M.suru || (M.lakes ? [['inek', 20, 270, 14, 14], ['koyun', 42, 262, 12, 12], ['tavuk', -4, 224, 9, 14], ['geyik', -190, -190, 22, 10], ['ayi', -205, -175, 14, 3], ['penguen', -6, -240, 14, 16], ['kedi', -84, 58, 40, 10], ['kopek', 40, 20, 60, 16], ['guvercin', 0, 26, 6, 16], ['marti', 190, 150, 20, 14], ['maymun', -160, 172, 16, 6]].map(([tur, x, z, r, n]) => ({ tur, x, z, r, n })) : []);
    const kat = hk / max(1, HV.reduce((n, q) => n + (TUR[q.tur]?.sinif === 'hayvan' ? q.n : 0), 0)); for (const q of HV) for (let i = 0, n = TUR[q.tur]?.sinif === 'hayvan' ? ceil(q.n * kat) : q.n; i < n; i++) { const T = TUR[q.tur]; if (!T || T.sinif === 'hayvan' && hk <= 0) continue; for (let k = 0; k < 6; k++) { const a = r() * TAU, d = sqrt(r()) * q.r, x = sark(q.x + sin(a) * d), z = sark(q.z + cos(a) * d); if (k < 5 && !q.su && !this.bos(x, z, .5)) continue; this.yeni(q.tur, { a: x, b: z, c: r() * TAU, y: q.su ? SUY : NaN, hal: q.su ? HAL.YUZ : r() < .6 ? HAL.OTLA : HAL.BEKLE }, { suda: q.su }); if (T.sinif === 'hayvan') hk--; break; } }
  }
  // (x,z) ayakta durulabilir mi
  bos(x, z, r = .35) { const y = this.zemin(x, z); if (y < -.6) return false; for (const o of this.w.near(x, z, r)) if (o.wy + o.ay > y + .35 && this.w.objDist(o, x, y + .7, z) < r) return false; return true; }

  // === Yer ve goz (32 m'lik hucreler) ======================================================================================
  konum(c, t = this.t, o = this.o) { return yer(c.m === ICERDE ? this.C[c.a] : c, t, this.H, o); }
  yerles(c, t = this.t) { const o = this.konum(c, t, this.o2); c.x = o.x; c.z = o.z; const g = goz(o.x) + GN * goz(o.z); if (g !== c.g) { if (c.g >= 0) this.goz[c.g].delete(c); c.g = g; this.goz[g].add(c); } }
  yakin(x, z, r, fn) { const a = ceil((r + 14) / GOZ), i0 = goz(x), k0 = goz(z); if (a * 2 + 1 >= GN) { for (const c of this.C) if (!c.yok) fn(c); return; } for (let k = -a; k <= a; k++) for (let i = -a; i <= a; i++) for (const c of this.goz[(i0 + i + GN) % GN + GN * ((k0 + k + GN) % GN)]) fn(c); }
  zemin(x, z) { return this.w.origHeight(x, z); }
  // Yeni parca. t0 verilmezse simdi
  parca(c, q) { c.m = DUR; c.v = 0; c.sure = 0; c.y = NaN; c.c = 0; c.hal = 0; c.ek = 0; c.t0 = this.t; Object.assign(c, q); c.v = round(c.v * 256) / 256; c.t0 = c.m === CIZ ? 0 : round(c.t0 * 1000) / 1000; c.a = Math.fround(c.a); c.b = Math.fround(c.b); c.sure = min(AZAMI_SURE, c.sure); this.degisen.add(c); this.yerles(c); }
  // Oldugu yerde dur (hattaysa hatta kalir)
  hale(c, hal) { const o = this.konum(c); this.parca(c, c.m === HAT || c.m === CIZ ? { m: HAT, a: o.s, b: c.b, c: c.c, v: 0, hal } : { a: o.x, b: o.z, c: o.yon, y: o.y, hal }); }
  uyan(c, is, gec = 0) { c.is = is; c.sonra = this.t + gec; this.uyanik.add(c); }
  uyu(c) { c.is = 'ev'; this.uyanik.delete(c); }
  yok(c, sessiz) { if (c.yok) return; c.yok = true; this.goz[c.g]?.delete(c); this.uyanik.delete(c); const n = this.sayi[c.T.sinif]; if (n) n[0]--; if (!sessiz) this.degisen.add(c); if (c.tren) this.trenKop(c); }

  // === Dongu ===============================================================================================================
  // dt sn; L: [{pid, pos:[x,y,z]}]; t: oyun saati. Saniyede 10 kez cagrilir
  tik(dt, L, t = this.t + dt) {
    if (!this.var) return; this.t = t; this.kapi++; const S = this.g.size, C = this.C, n = C.length, D = 10;
    for (let i = this.kapi === 1 ? 0 : this.kapi % D, k = this.kapi === 1 ? 1 : D; i < n; i += k) { const c = C[i]; if (!c.yok) this.yerles(c); }
    // Tehditler: her oyuncunun korku yaricapi
    const TH = this.tehdit; TH.length = 0; for (const p of L) { let q = this.oyuncu.get(p.pid); if (!q) this.oyuncu.set(p.pid, q = { korku: 0 }); const x = sark(p.pos[0]), z = sark(p.pos[2]); q.korku = max(0, q.korku - dt / 14);
      const s = this.sehir[this.sehirNo(x, z)]; let R = S < 2.5 ? 0 : min(170, 6 + 4.2 * S); if (q.korku > 0) R = max(R, (7 + 3.6 * min(S, 12)) * min(1.6, .6 + q.korku)); TH.push({ pid: p.pid, x, y: p.pos[1], z, S, R: R * (s ? 1 + .12 * s.duzey : 1), sehir: s }); }
    for (const p of TH) this.cevre(p);
    for (const c of this.uyanik) if (t >= c.sonra) { if (c.yok) { this.uyanik.delete(c); continue; } c.sonra = t + .5; this[ISLER[c.is] || 'uyu'](c, t); }
    if (this.kapi % 5 === 0) { this.trenBak(t); this.hatBak(t); } if (this.kapi % 10 === 0) this.kaosTik(1, t); if (this.kapi % 4 === 0) this.dolas(t);
  }
  // Oyuncunun cevresindekiler ne yapacak?
  cevre(p) {
    const t = this.t, S = p.S, R = p.R, seyrek = R > 60 ? 6 : R > 25 ? 3 : 2, G = max(R * 1.05, S < AZ_TEHDIT ? 16 : 10), kucuk = S < AZ_TEHDIT, dz = p.sehir?.duzey || 0;
    this.yakin(p.x, p.z, G, c => {
      if ((c.id + this.kapi) % seyrek || c.yok || c.m === ICERDE || KACMAZ.has(c.is) || abs(sarf(c.x - p.x)) > G + 14 || abs(sarf(c.z - p.z)) > G + 14) return; const T = c.T, o = this.konum(c, t), dx = sarf(o.x - p.x), dz2 = sarf(o.z - p.z), d = sqrt(dx * dx + dz2 * dz2); if (d > G) return;
      if (T.canli) {
        if (T.sinif === 'kus') { if (c.is === 'ev' && d < 2.6 + S * 1.6) this.uyan(c, 'uc'); return; }
        if (R > 0 && d < R * (c.is === 'gorevli' ? .5 : 1)) { c.gordu = t; this.uyan(c, 'kac', d < 5 ? this.R() * .12 : this.R() * .55); return; }
        if (c.is !== 'ev' || c.suda || T.sinif !== 'insan') return; if (dz >= 1 && d < 15 && this.R() < .05) { this.uyan(c, 'bak'); c.bakT = t + 2.5 + this.R() * 4; c.bakS = this.R() < .7 ? HAL.BAK : HAL.KORK; }
        else if (S < 2.5 && d < 5 && c.hal !== HAL.OTUR && t > (c.selam || 0)) { c.selam = t + 18 + this.R() * 30; if (this.R() < .45) { this.uyan(c, 'bak'); c.bakT = t + 1.6 + this.R() * 1.6; c.bakS = HAL.SALLA; } } return;
      }
      if (T.sinif === 'arac') {
        if (c.is === 'park' || c.is === 'rota' || c.m === DUR) return; const u = -(dx * sin(o.yon) + dz2 * cos(o.yon)), yan = abs(dx * cos(o.yon) - dz2 * sin(o.yon)), k = this.kutu(T);
        if (!kucuk && R > 0 && d < R * .9) { if (c.is !== 'kacar') this.uyan(c, 'kacar', this.R() * .3); return; } if (c.is === 'engel') return;
        if (kucuk && u > 0 && u < k.x + 4 + S && yan < k.z + .5 + S * .3 && abs(o.y - p.y) < 2.5) { this.aracDur(c, o, t); return; }
        if (kucuk && R > 0 && d < R * .7 && c.is !== 'kacar' && this.R() < .3) { c.gordu = t; this.uyan(c, 'kacar'); } return; }
      if (T.sinif === 'gemi' && R > 0 && d < R && c.is === 'ev') this.uyan(c, 'yelken');
      if (T.ad === 'helikopter' && R > 0 && d < 8 + S * 1.2 && c.is === 'helikop') c.kacis = t + 5;
    });
  }
  // En yakin korkulan oyuncu (uzakligi .d'de); k: yaricap payi
  korkulan(x, z, k = 1.2) { let b = null, m = 1; for (const p of this.tehdit) { if (!p.R) continue; const d = mesafe(x, z, p.x, p.z), u = d / (p.R * k); if (u < m) { m = u; b = p; b.d = d; } } return b; }

  // === Yayalar ve hayvanlar ================================================================================================
  // Onu bos mu? yon boyunca en cok 'uzun' m; engel, cukur, su ve dik yer keser
  acik(x, z, yon, uzun, list) {
    const W = this.w, sx = sin(yon), sz = cos(yon); let y0 = this.zemin(x, z), d = 0; for (let s = .9; s <= uzun + .01; s += 1.1) { const X = sark(x + sx * s), Z = sark(z + sz * s), y = this.zemin(X, Z); if (y < -.6 && y0 >= -.6 || abs(y - y0) > 1.3 || W.terrain.sample(X, y - .5, Z) >= 0) return d; for (const o of list) if (!o.gone && abs(sarf(o.wx - X)) < o.ax + .3 && abs(sarf(o.wz - Z)) < o.az + .3 && o.wy + o.ay > y + .45 && W.objDist(o, X, y + .75, Z) < .3) return d; y0 = y; d = s; } return uzun;
  }
  dusunKac(c, t) {
    const T = c.T, o = this.konum(c, t), x = o.x, z = o.z, p = this.korkulan(x, z), R = this.R, gecen = min(2, t - (c.dus || t)); c.dus = t; c.esya = undefined;
    if (!p) { if (t - c.gordu > 2.5 + c.id % 3) { this.eve(c, t); return; } c.guc = min(1, c.guc + gecen * .3); if (c.hal !== HAL.YORGUN) this.parca(c, { a: x, b: z, c: o.yon, hal: HAL.YORGUN }); c.sonra = t + 1; return; }
    c.gordu = t; const dx = sarf(x - p.x), dz = sarf(z - p.z), d = p.d, dev = p.S > 6;
    if (c.hal === HAL.KAC) c.guc -= gecen / (7 + c.id % 5); else c.guc = min(1, c.guc + gecen * .4);
    if (!dev && d < 30 && T.sinif === 'insan') {
      if (c.guc <= 0 && c.hal === HAL.KAC) { c.guc = .05; this.parca(c, { a: x, b: z, c: o.yon, hal: HAL.YORGUN }); c.sonra = t + 1.5 + R() * 1.1; return; }
      if (c.hal === HAL.KAC && d < 9 + p.S * 2 && R() < .07) { this.parca(c, { a: x, b: z, c: o.yon, hal: HAL.DUSTU }); c.sonra = t + 1.5; return; }
      if (d > 7 && R() < .3 && this.siper(c, x, z, p, t)) return;
    }
    const uzak = dev || d > 22, uzun = uzak ? 11 : 7.5, list = this.w.near(x, z, uzun + .6), kac = atan2(dx, dz); let en = -9, yon = kac, bosluk = 0; const e = c.hal === HAL.KAC ? donustur(kac, o.yon) : 0, y = R() < .5 ? 1 : -1;
    for (const a of [(R() - .5) * .5, .55 * y, -.55 * y, 1.1 * y, -1.1 * y, 1.7 * y, -1.7 * y, 2.4 * y, -2.4 * y]) { const u = this.acik(x, z, kac + a, uzun, list), puan = u / uzun - abs(a) * .24 - abs(donustur(a, e)) * .05; if (puan > en) { en = puan; yon = kac + a; bosluk = u; } if (u >= uzun && abs(a) < .6) break; }
    if (bosluk < .8) { this.parca(c, { a: x, b: z, c: atan2(-dx, -dz), hal: HAL.KORK }); c.sonra = t + .45 + R() * .3; return; } // koseye sikisti
    const v = T.kac * (.72 + .28 * max(0, c.guc)) * (.94 + c.id % 7 * .02), L = min(bosluk, v * (uzak ? 2.4 : 1.35)); c.is = 'kac'; this.parca(c, { m: SERBEST, a: x, b: z, c: yon, v, sure: L / v + .12, hal: HAL.KAC }); c.sonra = t + max(.2, L / v - .08);
  }
  // Arkasina saklanacak bir sey: agac, bufe, duran araba
  siper(c, x, z, p, t) {
    let en = 1e9, hx = 0, hz = 0, kim = null; const bak = (X, Z, r, q) => { const dx = sarf(X - p.x), dz = sarf(Z - p.z), l = sqrt(dx * dx + dz * dz); if (l < 5 + p.S) return; const a = sark(X + dx / l * (r + .55)), b = sark(Z + dz / l * (r + .55)), d = mesafe(x, z, a, b), geri = -(sarf(a - x) * sarf(x - p.x) + sarf(b - z) * sarf(z - p.z)) / (d * p.d + .01); if (d < en && d < 11 && geri < .35 && this.bos(a, b, .2)) { en = d; hx = a; hz = b; kim = q; } };
    for (const o of this.w.near(x, z, 9)) if (!o.gone && o.root && o.rad > .28 && o.rad < 3.2 && o.ay > .55) bak(o.wx, o.wz, min(o.ax, o.az), o); this.yakin(x, z, 1, q => { if (!q.yok && q.T.sinif === 'arac' && (q.is === 'engel' || q.is === 'park' || q.m === DUR)) bak(q.x, q.z, 1.1, q); });
    if (!kim) return false; const v = c.T.kac, yon = atan2(sarf(hx - x), sarf(hz - z)), L = min(en, 9); if (this.acik(x, z, yon, L, this.w.near(x, z, 9)) < L - 1.3) return false; c.is = 'saklan'; c.siper = kim; c.sakT = t + 7 + this.R() * 8; this.parca(c, { m: SERBEST, a: x, b: z, c: yon, v, sure: en / v, hal: HAL.KAC }); c.sonra = t + max(.15, en / v); return true;
  }
  dusunSaklan(c, t) {
    const o = this.konum(c, t), p = this.korkulan(o.x, o.z, 1.5), q = c.siper; if (!p) { if (t > c.sakT - 5) this.eve(c, t); else c.sonra = t + 1; return; } c.gordu = t; if (q.gone || q.yok || t > c.sakT || p.d < 2.8 + p.S * .9) { c.is = 'kac'; this.dusunKac(c, t); return; }
    const X = q.wx ?? q.x, Z = q.wz ?? q.z, dx = sarf(X - p.x), dz = sarf(Z - p.z), l = sqrt(dx * dx + dz * dz) || 1, r = (q.T ? 1.1 : min(q.ax, q.az)) + .55, a = sark(X + dx / l * r), b = sark(Z + dz / l * r), d = mesafe(o.x, o.z, a, b);
    if (d > .7 && d < 4) { this.parca(c, { m: SERBEST, a: o.x, b: o.z, c: atan2(sarf(a - o.x), sarf(b - o.z)), v: 2, sure: d / 2, hal: HAL.SAKLAN }); c.sonra = t + d / 2; return; } // oyuncu dolandikca o da dolanir
    if (c.hal !== HAL.SAKLAN || c.m !== DUR) this.parca(c, { a: o.x, b: o.z, c: atan2(-dx, -dz), hal: HAL.SAKLAN }); c.sonra = t + .3 + min(1.4, p.d * .035);
  }
  dusunBak(c, t) { const o = this.konum(c, t); let p = null, m = 40; for (const q of this.tehdit) { const d = mesafe(o.x, o.z, q.x, q.z); if (d < m) { m = d; p = q; } } if (!p || t > c.bakT) { this.eve(c, t); return; } const y = atan2(sarf(p.x - o.x), sarf(p.z - o.z)); if (c.hal !== c.bakS || abs(donustur(c.c, y)) > .3) this.parca(c, { a: o.x, b: o.z, c: y, y: c.m === DUR ? c.y : NaN, hal: c.bakS }); c.sonra = t + .4; }
  // Eve don: kendi hattinin ya da yerinin en yakin noktasina yuru
  eve(c, t) {
    const o = this.konum(c, t), x = o.x, z = o.z; c.guc = 1; c.is = 'don'; if (c.suda) { this.parca(c, { ...c.ev, t0: t }); this.uyu(c); return; } if (c.arac !== undefined && this.arabaya(c, t, x, z)) return;
    if (c.ev.m === ICERDE) { const h = this.enYakinYaya(x, z); if (!h) { this.parca(c, { a: x, b: z, c: o.yon, hal: HAL.BEKLE }); this.uyu(c); return; } c.arac = undefined; c.ev = { m: HAT, a: h[1], b: h[0].no, c: .3, v: c.T.yuru, t0: 0, sure: 0, y: NaN, hal: 0 }; }
    const e = c.ev; let hx = e.a, hz = e.b, s = 0; if (e.m === HAT) { const h = this.H[e.b], u = this.dugum(h, x, z); s = u * h.da; if (h.ol?.[u]) { this.parca(c, { a: x, b: z, c: o.yon, hal: HAL.BEKLE }); this.uyu(c); return; } yer({ m: HAT, a: s, b: e.b, c: e.c, v: e.v, t0: t, sure: 0 }, t, this.H, this.o2); hx = this.o2.x; hz = this.o2.z; }
    const d = mesafe(x, z, hx, hz), v = c.T.yuru * 1.25; if (d < .4) { this.parca(c, e.m === HAT ? { ...e, a: s, t0: t } : { ...e, t0: t, hal: e.hal === HAL.OTUR ? HAL.BEKLE : e.hal, y: NaN }); this.uyu(c); return; }
    let yon = atan2(sarf(hx - x), sarf(hz - z)); const L = min(d, 9), list = this.w.near(x, z, L + .6); if (this.acik(x, z, yon, min(L, 6), list) < min(L, 6) - .9) for (const a of [.6, -.6, 1.2, -1.2, 1.9, -1.9]) if (this.acik(x, z, yon + a, 4, list) >= 4) { yon += a; break; }
    this.parca(c, { m: SERBEST, a: x, b: z, c: yon, v, sure: L / v + .1 }); this.uyan(c, 'don', L / v);
  }
  dugum(h, x, z) { let m = 1e9, b = 0; for (let i = 0; i < h.n; i += 3) { const d = abs(sarf(h.X[i] - x)) + abs(sarf(h.Z[i] - z)); if (d < m) { m = d; b = i; } } return b; }
  enYakinYaya(x, z) { let m = 60, b = null; for (const y of this.hat.yaya) { const h = this.H[y.no], i = this.dugum(h, x, z), d = abs(sarf(h.X[i] - x)) + abs(sarf(h.Z[i] - z)); if (d < m) { m = d; b = [h, i * h.da]; } } return b; }
  dusunCukur(c, t) { c.sonra = t + 9; } // cukura dusen dipte titrer, cikamaz
  // Oyuncuya yakin otlayan/bekleyen hayvanlar arada bir iki adim atar
  dolas(t) { const p = this.tehdit[(this.kapi >> 2) % (this.tehdit.length || 1)]; if (!p) return; let k = 0; this.yakin(p.x, p.z, 60, c => { if (k > 2 || c.yok || c.is !== 'ev' || c.T.sinif !== 'hayvan' || c.suda || c.ev.m !== DUR || this.R() > .012) return; k++; const o = this.konum(c, t), e = c.ev, yon = mesafe(o.x, o.z, e.a, e.b) > 5 ? atan2(sarf(e.a - o.x), sarf(e.b - o.z)) : this.R() * TAU, d = this.acik(o.x, o.z, yon, 3.4, this.w.near(o.x, o.z, 4)); if (d < 1) return; const v = c.T.yuru * .8; this.parca(c, { m: SERBEST, a: o.x, b: o.z, c: yon, v, sure: d / v }); this.uyan(c, 'gez', d / v); }); }
  dusunGez(c, t) { const o = this.konum(c, t); this.parca(c, { a: o.x, b: o.z, c: o.yon, hal: this.R() < .6 ? HAL.OTLA : HAL.BEKLE }); this.uyu(c); }
  // Kuslar: havalanir, doner, baska yere konar
  dusunUc(c, t) {
    const o = this.konum(c, t), k = c.kanat = (c.kanat | 0) + 1, p = this.korkulan(o.x, o.z, 2) || this.tehdit[0], v = c.T.kac; if (k > 4 && !(p && mesafe(o.x, o.z, p.x, p.z) < 6 + p.S * 2)) { c.kanat = 0; this.parca(c, { a: o.x, b: o.z, c: o.yon, hal: this.zemin(o.x, o.z) < -.6 ? HAL.YUZ : HAL.OTLA, y: this.zemin(o.x, o.z) < -.6 ? SUY : NaN }); this.uyu(c); return; }
    let yon = k === 1 && p ? atan2(sarf(o.x - p.x), sarf(o.z - p.z)) + (this.R() - .5) * 1.4 : o.yon + (c.id & 1 ? 1 : -1) * (.7 + this.R() * .6); if (k > 5) yon = atan2(sarf(c.ev.a - o.x), sarf(c.ev.b - o.z)) + (this.R() - .5); const s = .9 + this.R() * .5; this.parca(c, { m: SERBEST, a: o.x, b: o.z, c: yon, v, sure: s, y: max(0, this.zemin(o.x, o.z)) + (k > 4 ? 1.5 : 5 + c.id % 6), hal: HAL.UC }); c.sonra = t + s - .06;
  }

  // === Araclar =============================================================================================================
  aracDur(c, o, t) { if (c.m !== CIZ && c.m !== HAT) return; this.parca(c, { m: HAT, a: o.s, b: c.b, c: c.c, v: 0, hal: HAL.KORNA }); c.engelT = t; this.uyan(c, 'engel', .5); }
  // Onunde (burnundan 'pay' m otede) oyuncu ya da duran arac var mi
  onu(c, o, pay = 4) {
    const k = this.kutu(c.T), sx = sin(o.yon), sz = cos(o.yon); for (const p of this.tehdit) { const dx = sarf(p.x - o.x), dz = sarf(p.z - o.z), u = dx * sx + dz * sz, w = abs(dx * sz - dz * sx); if (u > 0 && u < k.x + pay + p.S && w < k.z + .5 + p.S * .3) return p; }
    let b = null; this.yakin(o.x, o.z, k.x + pay + 6, q => { if (b || q === c || q.yok || q.T.sinif !== 'arac' || q.m === CIZ && q.is === 'ev') return; const dx = sarf(q.x - o.x), dz = sarf(q.z - o.z), u = dx * sx + dz * sz, w = abs(dx * sz - dz * sx), k2 = this.kutu(q.T); if (u > 0 && u < k.x + k2.x + pay * .6 && w < k.z + k2.z * .8) b = q; }); return b;
  }
  dusunEngel(c, t) { const o = this.konum(c, t), e = this.onu(c, o); if (!e) { this.cizelgeye(c, o.s, t); return; } if (t - c.engelT > 5 && !e.T && this.R() < .4) { c.gordu = t; this.uyan(c, 'kacar'); return; } c.sonra = t + .5; this.arkadakiler(c, o, t); }
  arkadakiler(c, o, t) { const sx = sin(o.yon), sz = cos(o.yon), k = this.kutu(c.T); this.yakin(o.x, o.z, 14, q => { if (q === c || q.yok || q.T.sinif !== 'arac' || q.m !== CIZ) return; const w = this.konum(q, t, this.o2), dx = sarf(o.x - w.x), dz = sarf(o.z - w.z), u = dx * sin(w.yon) + dz * cos(w.yon), y = abs(dx * cos(w.yon) - dz * sin(w.yon)), k2 = this.kutu(q.T); if (u > 0 && u < k.x + k2.x + 2.6 && y < 1.6 && sin(w.yon) * sx + cos(w.yon) * sz > .4) this.aracDur(q, { s: w.s }, t); }); }
  kayma(h, s, t) { const k = anda(h, s) - t; return k - floor(k / h.sure) * h.sure; } // s'de bulunan aracin cizelge kaymasi
  cizelgeye(c, s, t) { const e = c.ev; if (e.m !== CIZ) { this.uyu(c); return; } this.parca(c, { m: CIZ, a: this.kayma(this.H[e.b], s, t), b: e.b, c: e.c }); this.uyan(c, 'izle', 1); }
  // Cizelgeden kaymis arac: onundekine carpmasin
  dusunIzle(c, t) { const o = this.konum(c, t); if (this.onu(c, o, 3)) { this.aracDur(c, o, t); return; } if (!this.tehdit.some(p => mesafe(o.x, o.z, p.x, p.z) < 130)) { this.uyu(c); return; } c.sonra = t + .5; }
  dusunKacar(c, t) {
    const o = this.konum(c, t), p = this.korkulan(o.x, o.z, 1.1); if (c.m !== CIZ && c.m !== HAT) { this.uyu(c); return; } if (!p) { if (t - c.gordu < 1.5) { c.sonra = t + .6; return; } this.cizelgeye(c, o.s, t); return; } c.gordu = t; const h = this.H[c.b];
    const ters = c.m === HAT && c.v < 0, on = ters ? o.yon + PI : o.yon, onde = sarf(p.x - o.x) * sin(on) + sarf(p.z - o.z) * cos(on) > 0; let y = onde ? -1 : 1; for (let k = 2; k < 26; k += 3) if (h.ol?.[h.dugum(o.s + y * k)]) { y = -y; break; } const v = round(c.T.hiz * 1.45 * y * 256) / 256;
    if (c.m !== HAT || c.v !== v) this.parca(c, { m: HAT, a: o.s, b: c.b, c: y < 0 ? -3.6 : 0, v, hal: HAL.KORNA }); c.sonra = t + .8;
  }
  dusunYelken(c, t) { const o = this.konum(c, t), p = this.korkulan(o.x, o.z, 1.3), h = this.H[c.b]; if (!p) { this.parca(c, { ...c.ev, a: o.s, t0: t }); this.uyu(c); return; } h.al(o.s + 5, A3); const ileri = mesafe(A3[0], A3[2], p.x, p.z); h.al(o.s - 5, A3); const v = c.T.hiz * 2.4 * (ileri >= mesafe(A3[0], A3[2], p.x, p.z) ? 1 : -1); if (abs(c.v - v) > .1) this.parca(c, { m: HAT, a: o.s, b: c.b, v, hal: HAL.KORNA }); c.sonra = t + 1.5; }

  // --- Tren: katar birlikte durur, kopan vagonun arkasi yolda kalir --------------------------------------------------------
  trenDur(q, t) { if (q.dur) return; q.dur = t || 1e-3; q.L.forEach((c, i) => { const o = this.konum(c, t); this.parca(c, { m: HAT, a: o.s, b: c.b, v: 0, hal: i ? 0 : HAL.KORNA }); }); }
  trenKop(c) { const q = c.tren, i = q.L.indexOf(c); if (i < 0) return; const arka = q.L.splice(i); arka.shift(); if (arka.length) { const y = { L: arka, h: q.h, dur: 0, kopuk: true }; for (const v of arka) v.tren = y; this.trenler.push(y); if (q.dur) y.dur = q.dur; else this.trenDur(y, this.t); } if (!q.L.length) q.bitti = true; }
  trenBak(t) {
    for (const q of this.trenler) {
      if (q.bitti || q.kopuk || !this.tehdit.length) continue; const c = q.L[0], { s, x, z, yon, hiz } = this.konum(c, t), h = this.H[c.b], k = this.kutu(c.T); if (!q.dur && hiz < .1) continue; // istasyonda
      let engel = false; for (let e = k.x; h.ol && e < k.x + 16 && !engel; e++) if (h.ol[h.dugum(s + e)]) engel = true;
      for (const p of this.tehdit) { const dx = sarf(p.x - x), dz = sarf(p.z - z), u = dx * sin(yon) + dz * cos(yon); if (p.S < 5 && u > 0 && u < k.x + 11 && abs(dx * cos(yon) - dz * sin(yon)) < 2 + p.S * .3) engel = true; }
      if (!engel) for (const w of this.trenler) if (w !== q && !w.bitti && w.h === q.h) for (const v of w.L) { const m = this.konum(v, t, this.o2).s - s, d = m - floor(m / h.boy) * h.boy; if (d > 0 && d < k.x + 24) engel = true; }
      if (engel) this.trenDur(q, t); else if (q.dur && t - q.dur > 1.5) { q.dur = 0; const a = this.kayma(h, s, t); for (const v of q.L) { const g = s - this.konum(v, t).s; this.parca(v, { m: CIZ, a, b: v.b, v: g - floor(g / h.boy + .001) * h.boy }); } }
    }
  }
  // Zemini yenen hatlarda giden yaya ve araclar geri doner
  hatBak(t) {
    if (!this.bozuk.size) return; for (const c of this.C) {
      if (c.yok || c.m !== HAT && c.m !== CIZ || !this.bozuk.has(c.b) || !c.T.canli && c.T.sinif !== 'arac' || (c.id + this.kapi / 5) % 2) continue; const o = this.konum(c, t), h = this.H[c.b]; if (o.hiz < .05) continue; const y = c.v < 0 && c.m === HAT ? -1 : 1, k = c.T.canli ? 2 : 9, bak = y => { for (let s = 0; s <= k; s++) if (h.ol[h.dugum(o.s + y * s)]) return true; return false; };
      if (!bak(y)) continue; if (bak(-y)) { this.hale(c, c.T.canli ? HAL.KORK : HAL.KORNA); continue; } if (c.T.canli) { c.ev = { ...c.ev, v: -c.ev.v }; this.parca(c, { m: HAT, a: o.s, b: c.b, c: c.c, v: -c.v }); } else this.parca(c, { m: HAT, a: o.s, b: c.b, c: y > 0 ? -3.6 : 0, v: -y * c.T.hiz, hal: HAL.KORNA });
    }
  }
  // Lokma hatlarin zeminini kaldirdiysa isaretle
  hatKes(x, z, R) {
    if (!this.hg) { this.hg = new Map(); for (const h of this.H) { if (h.tip === 'ucus' || h.tip === 'deniz') continue; h.ol = new Uint8Array(h.n + 1); for (let i = 0; i <= h.n; i += 4) { const k = goz(h.X[i]) + GN * goz(h.Z[i]); let s = this.hg.get(k); if (!s) this.hg.set(k, s = new Set()); s.add(h.no); } } }
    const T = this.w.terrain, S = new Set(), n = ceil((R + 6) / GOZ); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const no of this.hg.get((goz(x) + a + GN) % GN + GN * ((goz(z) + b + GN) % GN)) || []) S.add(no);
    for (const no of S) { const h = this.H[no]; for (let i = 0; i <= h.n; i++) { if (h.ol[i] || abs(sarf(h.X[i] - x)) > R || abs(sarf(h.Z[i] - z)) > R) continue; const X = sark(h.X[i]), Z = sark(h.Z[i]), g = this.zemin(X, Z); if (h.Y[i] > g + 1) continue; if (T.sample(X, g - .45, Z) >= 0) { h.ol[i] = 1; this.bozuk.add(no); } } } // koprude tabliye nesnedir: zemine bakilmaz
  }

  // === Gorevliler: polis, itfaiye, helikopter ==============================================================================
  // Yol grafinda en kisa yol -> sag seritten giden seyrek noktalar
  guzergah(x, z, X, Z) {
    const y = yolBul(this.hat.G, x, z, X, Z); if (!y?.length) return null; const P = [], M = this.M;
    for (const e of y) { const Y = M.yollar[e.no], w = Y.w > 5 ? 1.85 : Y.w < 3 ? .55 : Y.w * .46, pay = min(e.boy * .3, 7), n = max(1, ceil((e.boy - 2 * pay) / 5)); for (let i = 0; i <= n; i++) { const s = e.s0 + e.yon * (pay + (e.boy - 2 * pay) * i / n), a = nokta(Y, s - 1), b = nokta(Y, s + 1), dx = sarf(b[0] - a[0]), dz = sarf(b[1] - a[1]), l = hypot(dx, dz) || 1, q = [sark(a[0] + dx / 2 - dz / l * w * e.yon), sark(a[1] + dz / 2 + dx / l * w * e.yon)], k = P.length - 1;
      if (i > 1 && abs(donustur(atan2(sarf(P[k][0] - P[k - 1][0]), sarf(P[k][1] - P[k - 1][1])), atan2(sarf(q[0] - P[k][0]), sarf(q[1] - P[k][1])))) < .06 && mesafe(...P[k - 1], ...q) < 60) P[k] = q; else P.push(q); } } return P;
  }
  // Hedefin kavsagi aracinkiyle ayniysa: o kavsak, sonra hedefe en cok yaklastiran komsusu
  komsuYol(G, o, X, Z) { let b = null, m = 160; for (const n of G.N) { const d = n.k.length ? mesafe(n.x, n.z, o.x, o.z) : 1e9; if (d < m) { m = d; b = n; } } if (!b) return null; let k = b; for (const e of b.k) { const n = G.N[e.b]; if (mesafe(n.x, n.z, X, Z) < mesafe(k.x, k.z, X, Z)) k = n; } return k === b ? [[b.x, b.z]] : [[b.x, b.z], [k.x, k.z]]; }
  // Yolu hedefe en yakin yerinde bitir (sondaki kavsak hedefin otesinde kalabilir)
  kirp(o, P, X, Z) { let m = 1e9, k = 0, son = P[0], x = o.x, z = o.z; P.forEach(([a, b], i) => { const dx = sarf(a - x), dz = sarf(b - z), l = dx * dx + dz * dz, u = l > 1e-6 ? max(0, min(1, (sarf(X - x) * dx + sarf(Z - z) * dz) / l)) : 1, q = [sark(x + dx * u), sark(z + dz * u)], d = mesafe(...q, X, Z); if (d < m - .5) { m = d; k = i; son = q; } x = a; z = b; }); return [...P.slice(0, k), son]; }
  yolla(c, X, Z, t, amac) { const o = this.konum(c, t), G = this.hat.G; let P = G?.N.length ? this.guzergah(o.x, o.z, X, Z) || this.komsuYol(G, o, X, Z) : null; if (!P) return false; if (amac === 'yangin' || amac === 'polis') P = this.kirp(o, P, X, Z); c.rota = P; c.ri = 0; c.amac = amac; c.hx = X; c.hz = Z; c.bekT = 0; this.uyan(c, 'rota'); return true; }
  dusunRota(c, t) {
    const { x, y: oy, z, yon } = this.konum(c, t), a = c.amac; let X = c.hx, Z = c.hz, dur = 3;
    if (a === 'polis') { const p = this.tehdit.find(q => q.pid === c.hedef); if (!p || (p.sehir?.duzey || 0) < 2 && t > c.enAz) { this.gorevBitti(c, t); return; } X = p.x; Z = p.z; dur = 9 + p.S * 3.4 + c.id % 3 * 2.5; } else if (a === 'yangin') { if (!this.yangin.some(q => q.id === c.hedef)) { this.gorevBitti(c, t); return; } dur = 14; }
    const d = mesafe(x, z, X, Z), is = a === 'polis' || a === 'yangin'; if (is && d < dur) { this.dizil(c, X, Z, t); return; }
    if (c.bekT < 4 && this.onu(c, { x, z, yon }, 2)) { c.bekT++; if (c.v) this.parca(c, { a: x, b: z, c: yon, y: oy, hal: HAL.SIREN }); c.sonra = t + .5; return; } c.bekT = 0;
    while (c.ri < c.rota.length && mesafe(x, z, ...c.rota[c.ri]) < 1.2) c.ri++; if (c.ri >= c.rota.length) { if (!is) this.gorevBitti(c, t, a === 'ev'); else if (a === 'yangin' || d < dur * 2 || !this.yolla(c, X, Z, t, a) || c.rota.length < 3) this.dizil(c, X, Z, t); return; }
    const [qx, qz] = c.rota[c.ri], L = mesafe(x, z, qx, qz), v = c.T.hiz * (a === 'ev' ? .8 : 1.25), g = this.zemin(x, z), y = this.M.yolY?.(x, z) ?? g; this.parca(c, { m: SERBEST, a: x, b: z, c: atan2(sarf(qx - x), sarf(qz - z)), v, sure: L / v, y: abs(y - g) > .4 ? y : NaN, hal: a === 'ev' ? 0 : HAL.SIREN }); c.ri++; c.sonra = t + max(.1, L / v - .02);
  }
  // Barikat: yan durur, icindekiler iner
  dizil(c, X, Z, t) {
    const { x, y, z } = this.konum(c, t), yon = atan2(sarf(X - x), sarf(Z - z)), pol = c.amac === 'polis'; this.parca(c, { a: x, b: z, c: pol ? yon + (c.id & 1 ? 1 : -1) * PI / 2 : yon, y, hal: HAL.SIREN }); c.parkT = t; this.uyan(c, 'park', 1);
    let i = 0; for (const q of this.murettebat(c)) if (q.m === ICERDE) { const s = i++ ? 1 : -1, g = pol ? -1.75 : 3.2; this.parca(q, { a: sark(x + sin(yon) * g + cos(yon) * s * 1.6), b: sark(z + cos(yon) * g - sin(yon) * s * 1.6), c: yon, hal: pol ? HAL.MEGAFON : HAL.SIK }); q.guc = 1; this.uyan(q, 'gorevli', .2); }
  }
  dusunGorevli(c, t) { const a = this.C[c.arac]; if (!a || a.yok || a.is !== 'park') { this.eve(c, t); return; } const su = a.amac === 'yangin', y = su ? this.yangin.find(q => q.id === a.hedef) : this.tehdit.find(q => q.pid === a.hedef); if (y) { const o = this.konum(c, t), yon = atan2(sarf(y.x - o.x), sarf(y.z - o.z)), hal = su ? HAL.SIK : HAL.MEGAFON, ek = su ? min(255, round(mesafe(o.x, o.z, y.x, y.z) * 4)) : 0; if (abs(donustur(c.c, yon)) > .25 || c.hal !== hal || c.ek !== ek) this.parca(c, { a: o.x, b: o.z, c: yon, hal, ek }); } c.sonra = t + 1; }
  dusunPark(c, t) {
    const { x, z } = this.konum(c, t); c.sonra = t + .7; if (c.amac === 'yangin') { const y = this.yangin.find(q => q.id === c.hedef); if (y) { y.b -= .05 * this.murettebat(c).filter(q => q.is === 'gorevli').length; if (y.b <= 0) this.sondur(y); } if (!y || t - c.parkT > 60) this.gorevBitti(c, t); return; }
    const p = this.tehdit.find(q => q.pid === c.hedef); if (!p || (p.sehir?.duzey || 0) < 2) { this.gorevBitti(c, t); return; } const d = mesafe(x, z, p.x, p.z);
    if (p.R > 0 && d < 4.5 + p.S * 1.7) { const a = atan2(sarf(x - p.x), sarf(z - p.z)), k = 50 + p.S * 6; this.yolla(c, sark(x + sin(a) * k), sark(z + cos(a) * k), t, 'kac'); } else if (d > 30 + p.S * 9 && t - c.parkT > 4) { this.binsin(c, t); this.yolla(c, p.x, p.z, t, 'polis'); }
  }
  murettebat(c) { return this.C.filter(q => q.arac === c.id && !q.yok); }
  binsin(c, t) { for (const q of this.murettebat(c)) if (q.m !== ICERDE && q.is === 'gorevli' && mesafe(q.x, q.z, c.x, c.z) < 12) { this.uyu(q); this.parca(q, { m: ICERDE, a: c.id }); } }
  // Inmis gorevli arabasina yurur; donen: gidiyor mu
  arabaya(c, t, x, z) { const a = this.C[c.arac]; if (a.yok || a.is === 'rota' || a.m === CIZ || a.m === SERBEST) return false; const w = this.konum(a, t, this.o2), d = mesafe(x, z, w.x, w.z); if (d > 60) return false; if (d < 3.5) { this.uyu(c); this.parca(c, { m: ICERDE, a: a.id }); return true; } const v = c.T.yuru * 2, L = min(d, 8); this.parca(c, { m: SERBEST, a: x, b: z, c: atan2(sarf(w.x - x), sarf(w.z - z)), v, sure: L / v }); this.uyan(c, 'don', L / v); return true; }
  gorevBitti(c, t, vardi) {
    this.binsin(c, t); c.hedef = null; if (c.evde) { if (vardi || mesafe(c.x, c.z, ...c.evde) < 25) { this.parca(c, { ...c.ev }); this.uyu(c); } else if (!this.yolla(c, ...c.evde, t, 'ev')) { this.hale(c, 0); this.uyu(c); } return; }
    const h = this.H[c.ev.b], i = this.dugum(h, c.x, c.z), X = sark(h.X[i]), Z = sark(h.Z[i]); if (mesafe(c.x, c.z, X, Z) < 9) this.cizelgeye(c, i * h.da, t); else if (c.amac === 'ev' || !this.yolla(c, X, Z, t, 'ev')) { this.hale(c, 0); this.uyu(c); }
  }
  dusunHeli(c, t) {
    const { x, z } = this.konum(c, t), p = this.tehdit.find(q => q.pid === c.hedef); if (!p || (p.sehir?.duzey || 0) < 3) { const h = this.H[c.ev.b], i = this.dugum(h, x, z), d = mesafe(x, z, sark(h.X[i]), sark(h.Z[i])); if (d < 9) { c.hedef = null; this.parca(c, { ...c.ev, a: i * h.da, t0: t }); this.uyu(c); return; } const L = min(d, 40); this.parca(c, { m: SERBEST, a: x, b: z, c: atan2(sarf(h.X[i] - x), sarf(h.Z[i] - z)), v: 13, sure: L / 13, y: h.Y[i], hal: HAL.UC }); c.sonra = t + L / 13 - .05; return; }
    const kac = t < (c.kacis || 0), R = (kac ? 34 : 15) + p.S * (kac ? 4 : 2.2), a = atan2(sarf(x - p.x), sarf(z - p.z)) + .75, dx = sarf(p.x + sin(a) * R - x), dz = sarf(p.z + cos(a) * R - z), L = hypot(dx, dz), v = min(16, max(4, L / 1.8)); this.parca(c, { m: SERBEST, a: x, b: z, c: atan2(dx, dz), v, sure: min(3, L / v), y: max(0, this.zemin(x, z)) + 9 + p.S * (kac ? 3 : 1.6), hal: HAL.SIREN }); c.sonra = t + min(1.8, L / v);
  }

  // === Kaos ================================================================================================================
  isit(x, z, v) { const s = this.sehir[this.sehirNo(x, z)]; if (!s) return; s.isi = min(ESIK[5] * 1.25, s.isi + v); s.son = this.t; }
  kaosKur(k) { for (const s of this.sehir) { s.isi = k ? (ESIK[k] + (ESIK[k + 1] ?? ESIK[k] * 1.25)) / 2 : 0; s.son = this.t; } } // deneme: butun sehirler k duzeyinde
  duzey(x, z) { return this.sehir[this.sehirNo(x, z)]?.duzey || 0; }
  kaosTik(dt, t) {
    let degis = false; for (const s of this.sehir) {
      s.isi *= 1 - SOGUMA * dt * (t - s.son < 6 ? .35 : 1); let d = 0; while (d < 5 && s.isi >= ESIK[d + 1] * (s.duzey > d ? .72 : 1)) d++; if (d !== s.duzey) { s.duzey = d; s.enCok = max(s.enCok, d); degis = true; } if (d < 3) continue;
      const L = this.tehdit.filter(p => p.sehir === s); if (!L.length) continue; const p = L[(t | 0) % L.length];
      if (s.polisT) s.polisT--; else if (this.C.filter(c => c.T.ad === 'polis' && !c.yok && L.some(q => q.pid === c.hedef)).length < 2 + (d - 3) * 2) { const c = this.gorevliBul('polis', p); if (c) { c.hedef = p.pid; c.enAz = t + 25; if (!this.yolla(c, p.x, p.z, t, 'polis')) c.hedef = null; } s.polisT = 2; }
      if (d >= 4) { const h = this.C.find(c => c.T.ad === 'helikopter' && !c.yok && c.is === 'ev' && mesafe(c.x, c.z, p.x, p.z) < 700); if (h && this.C.filter(c => c.is === 'helikop' && c.hedef === p.pid).length < d - 3) { h.hedef = p.pid; this.uyan(h, 'helikop'); } }
      if (d >= 5) this.bosalt(s, p, t);
    }
    for (const y of this.yangin) { const o = y.o ? this.w.objects[y.o] : null; y.yas += dt; if (y.o && (!o || o.gone) || y.yas > 150) this.sondur(y); else y.b = min(1, y.b + .02); if (y.gelen !== undefined && (this.C[y.gelen].yok || this.C[y.gelen].hedef !== y.id)) y.gelen = undefined; if (y.gelen === undefined && y.yas > 4 && y.yas < 130) { const c = this.gorevliBul('itfaiye', y); if (c) { c.hedef = y.id; if (this.yolla(c, y.x, y.z, t, 'yangin')) y.gelen = c.id; else c.hedef = null; } } }
    this.yangin = this.yangin.filter(y => !y.sondu); if (degis || this.yanginDegis) { this.yanginDegis = false; this.giden.push(this.kaosIleti()); } if (this.kapi % 40 === 0) this.indir(t);
  }
  kaosIleti() { const f = v => round(v * 10) / 10; return { t: 'kaos', s: this.sehir.map(s => s.duzey), y: this.yangin.map(y => [y.id, f(y.x), f(y.y), f(y.z), f(y.r)]) }; }
  gorevliBul(ad, p) { let b = null, m = 900; for (const c of this.C) if (c.T.ad === ad && c.gorevli && !c.yok && !c.hedef && c.is !== 'rota') { const d = mesafe(c.x, c.z, p.x, p.z); if (d < m) { m = d; b = c; } } return b; }
  tutustur(x, y, z, r, o) { if (this.yangin.length >= MAXYANGIN || this.yangin.some(q => mesafe(q.x, q.z, x, z) < 5 + r)) return; this.yangin.push({ id: ++this.yanginNo, x: sark(x), y, z: sark(z), r, b: 1, yas: 0, o }); this.yanginDegis = true; }
  sondur(y) { if (!y.sondu) { y.sondu = true; this.yanginDegis = true; } }
  // Bosaltma: sehirdekiler havalimanina (yakinsa) ya da sehir disina kosar; kapiya varan ilk kalkacak ucaga biner, dolan ucak hemen kalkar
  bosalt(s, p, t) {
    let k = null, m = 520; for (const a of this.M.havalimanlari || []) { const b = a.bekleme || a.kapi || [a.x, a.z], d = mesafe(b[0], b[1], s.x, s.z); if (d < m) { m = d; k = { x: b[0], z: b[1], r: b[2] || 9, id: a.id }; } } let n = 0;
    for (const c of this.C) { if (n > 5) break; if (c.yok || c.sehir !== s.no || c.T.sinif !== 'insan' || c.is !== 'ev' || c.m === ICERDE || c.bosaldi) continue; n++; const a = atan2(sarf(c.x - p.x), sarf(c.z - p.z)); c.cikis = k || { x: sark(s.x + sin(a) * s.r * 1.25), z: sark(s.z + cos(a) * s.r * 1.25), r: 14 }; c.bosaldi = 1; this.uyan(c, 'bosalt', this.R()); }
    for (const c of this.C) if (c.ucus && !c.yok && c.m === CIZ && c.dolu > 2) { const o = this.konum(c, t); if (o.hiz > .05) { c.dolu = 0; continue; } const a = this.kayma(this.H[c.b], o.s, t); c.dolu = 0; if (abs(donustur(0, (a - c.a) / this.H[c.b].sure * TAU)) > .01) this.parca(c, { m: CIZ, a, b: c.b, hal: HAL.SIREN }); }
  }
  dusunBosalt(c, t) {
    const { x, z, yon: bas } = this.konum(c, t), k = c.cikis, d = mesafe(x, z, k.x, k.z);
    if (d < k.r) { const u = k.id && this.C.find(q => q.ucus && !q.yok && mesafe(q.x, q.z, x, z) < 130 && this.konum(q, t, this.o2).hiz < .05 && (q.dolu || 0) < 24); if (u) { c.arac = u.id; u.dolu = (u.dolu || 0) + 1; this.uyu(c); this.parca(c, { m: ICERDE, a: u.id }); c.is = 'yolcu'; c.bindi = [x, z]; return; } if (k.id) { this.parca(c, { a: x, b: z, c: this.R() * TAU, hal: HAL.SALLA }); c.sonra = t + 4; } else this.eve(c, t); return; }
    const yon = atan2(sarf(k.x - x), sarf(k.z - z)), list = this.w.near(x, z, 8); let en = -9, y = yon, b = 1; for (const a of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) { const u = this.acik(x, z, yon + a, 7, list), q = u / 7 - abs(a) * .2 - abs(donustur(yon + a, bas)) * .06; if (q > en) { en = q; y = yon + a; b = u; } if (!a && u >= 7) break; } const v = c.T.kac * .82, L = max(.6, min(b, d)); this.parca(c, { m: SERBEST, a: x, b: z, c: y, v, sure: L / v + .1, hal: HAL.KAC }); c.sonra = t + L / v;
  }
  // Ucak baska havalimanina indiyse yolcular dagilir
  indir(t) { for (const c of this.C) if (c.is === 'yolcu' && !c.yok) { const u = this.C[c.a], o = this.konum(u, t); if (o.hiz < .05 && mesafe(o.x, o.z, ...c.bindi) > 200) { const a = this.R() * TAU; this.parca(c, { a: sark(o.x + sin(a) * 6), b: sark(o.z + cos(a) * 6), c: a, hal: HAL.SALLA }); c.arac = undefined; c.ev = { ...c.ev, m: ICERDE }; this.uyan(c, 'don', 2 + this.R() * 2); } } }

  // === Yenme ===============================================================================================================
  // b: {c, r, ...}; hedef: nisan alinan canlinin no'su (varsa). toplu: ayak alti yutma (yalniz butun yutulabilenler)
  // Donen: {yenen: [no...], canli: [[no, tur no, varyant]...], hacim, puan, dogum: [olay]}. dogum olaylarini cagiran dunyaya isler
  // Nisan alinan canlinin SIMDIKI yerindeki lokma noktasi (ileti gelene dek yurumus, ucmus olabilir). yer: arac eksenlerinde nokta. Cok uzaga tasinmaz
  hedefYeri(no, yer, c0) {
    const c = this.C[no]; if (!c || c.yok || c.m === ICERDE) return null; const o = this.konum(c, max(this.t, this.saat?.() ?? this.t)), y0 = o.y === o.y ? o.y : c.T.canli ? this.tabani(o.x, o.z) : this.zemin(o.x, o.z), v = o.hiz || 0; let p;
    if (c.T.canli) p = [o.x, y0 + c.T.boy * .5, o.z]; else { if (!yer) return null; const k = this.kutu(c.T), a = o.yon - PI / 2, A = cos(a), B = -sin(a), [x, y, z] = yer; if (abs(x - k.cx) > k.x + 1 || abs(y - k.cy) > k.y + 1 || abs(z - k.cz) > k.z + 1) return null; p = [sark(o.x + A * x - B * z), y0 + y, sark(o.z + B * x + A * z)]; }
    return hypot(sarf(p[0] - c0[0]), p[1] - c0[1], sarf(p[2] - c0[2])) < 3 + v * .9 + .15 * this.g.size ? p : null;
  }
  isir(b, pid, hedef = -1, toplu = false) {
    const cik = { yenen: [], canli: [], hacim: 0, puan: 0, dogum: [] }; if (!this.var) return cik; const t = this.t = max(this.t, this.saat?.() ?? this.t), S = this.g.size, r = b.r, [x, y, z] = b.c, aday = [], gen = max(r, S * .075), id0 = this.w.objects.length;
    this.yakin(x, z, gen + 14, c => {
      if (c.yok || c.m === ICERDE) return; const T = c.T, h = c.id === hedef, o = this.konum(c, t), dx = sarf(x - o.x), dz = sarf(z - o.z);
      if (T.canli) { const y0 = o.y === o.y ? o.y : this.tabani(o.x, o.z), dy = max(0, y0 - y, y - y0 - (c.hal === HAL.DUSTU ? .4 : T.boy)), d = hypot(dx, dy, dz) - T.yar; if (d < gen * .9 + (h ? 1 + .25 * S : .05)) aday.push([h ? -1 : d, c]); return; }
      const K = this.kutu(T), y0 = o.y === o.y ? o.y : this.zemin(o.x, o.z), sx = sin(o.yon), sz = cos(o.yon), d = hypot(max(0, abs(dx * sx + dz * sz - K.cx) - K.x), max(0, abs(y - y0 - K.cy) - K.y), max(0, abs(dz * sx - dx * sz - K.cz) - K.z)); if (d >= r * .95 + (h ? .6 + .15 * S : 0) || toplu && r < K.x * .5) return;
      aday.push([h ? -1 : d + .01, c, { x: o.x, y: y0, z: o.z, yon: o.yon, hiz: o.hiz }]);
    });
    aday.sort((p, q) => p[0] - q[0]); if (r < .45 && !toplu && aday.length > 1) aday.length = 1; // kucukken bir lokma, bir kisi
    const say = c => { cik.yenen.push(c.id); if (this.sayi[c.T.sinif]) cik.hacim += this.hacmi(c); cik.puan += c.T.puan; this.yok(c); }, icindeki = c => this.C.filter(q => q.m === ICERDE && q.a === c.id && !q.yok);
    for (const [, c, o] of aday) {
      if (c.yok) continue; if (c.T.canli || r > max(this.kutu(c.T).x, this.kutu(c.T).y) * .55) { if (cik.canli.length < 40) cik.canli.push([c.id, c.T.no, c.var]); if (!c.T.canli) icindeki(c).forEach(say); say(c); continue; }
      const a = o.yon - PI / 2, e = { k: 'dogum', id: id0 + cik.dogum.length, t: c.T.ad, v: c.var % TYPES[c.T.ad].vars.length, x: r3(o.x), y: r3(o.y), z: r3(o.z), q: [0, r4(sin(a / 2)), 0, r4(cos(a / 2))], ci: c.id }; if (o.hiz > 1) e.hiz = [r3(sin(o.yon) * min(o.hiz, 14)), r3(cos(o.yon) * min(o.hiz, 14))];
      cik.dogum.push(e); cik.puan += c.T.puan; const L = icindeki(c); this.yok(c); for (const q of L) this.disari(q, c, o); // icindekiler firlar
    }
    const n = cik.canli.length + cik.dogum.length, q = this.oyuncu.get(pid); if (n) { if (q) q.korku = min(1.4, q.korku + .7); this.isit(x, z, (cik.canli.length * 3 + cik.dogum.length * 6) / max(1, sqrt(S) * .7)); } return cik;
  }
  tabani(x, z) { const y = this.zemin(x, z); return this.w.terrain.sample(x, y - .5, z) < 0 ? y : this.w.floorAt(x, z, y, .4, []); }
  disari(c, a, o = this.konum(a)) { const u = this.R() * TAU, x = sark(o.x + sin(u) * 2.4), z = sark(o.z + cos(u) * 2.4); c.arac = undefined; c.guc = 1; c.gordu = this.t; this.parca(c, { a: x, b: z, c: u, hal: HAL.KORK }); this.uyan(c, 'kac', .4 + this.R() * .5); }
  // Dunya lokmasindan sonra: gurultu, isi, yangin, cukur
  sonra(b, res, pid) {
    if (!this.var) return; const t = this.t = max(this.t, this.saat?.() ?? this.t), [x, y, z] = b.c, S = this.g.size, q = this.oyuncu.get(pid); if (q) q.korku = min(1.2, q.korku + (this.sehirNo(x, z) >= 0 ? .12 : .05));
    this.isit(x, z, min(5, .22 + sqrt(res.vol || 0) * .5) / max(1, sqrt(S) * .7)); const d = this.duzey(x, z);
    if (d >= 3) for (const o of res.objs) if (!o.gone && o.root && o.vol > 25 && o.t !== 'zemin' && this.R() < (d >= 4 ? .35 : .18)) { this.tutustur(x, min(y, o.wy + o.ay), z, min(3.5, .5 + b.r * .9), o.id); break; }
    if (res.box && b.r > .35) { const R = b.r + 1.5; this.yakin(x, z, R, c => { if (c.yok || !c.T.canli || c.m === ICERDE || c.is === 'cukur') return; const o = this.konum(c, t); if (o.y === o.y || mesafe(o.x, o.z, x, z) > R) return; if (this.w.terrain.sample(o.x, this.zemin(o.x, o.z) - 1, o.z) >= 0) { this.parca(c, { a: o.x, b: o.z, c: o.yon, hal: HAL.KORK }); this.uyan(c, 'cukur', 9); } }); this.hatKes(x, z, R); }
  }

  // === Disariya ============================================================================================================
  // Son cagridan beri degisen canlilar (server.js oyuncuya gore ayiklar) ve herkese giden iletiler
  al() { const L = this.giden, D = [...this.degisen]; this.giden = []; this.degisen.clear(); return { iletiler: L, degisen: D }; }
  tam() { return tamYaz(this.C); }
  kalan() { return this.sayi; }
  // Kayittan donunce (dunya da yuklendikten sonra): oturdugu bank yenmis olanlar ayaga kalkar
  basla() { for (const c of this.C) if (c.esya !== undefined && !c.yok) { const o = this.w.objects[c.esya]; if (!o || o.gone || o.free) { this.parca(c, { a: c.a, b: c.b, c: c.c, hal: HAL.BEKLE }); Object.assign(c.ev, { y: NaN, hal: HAL.BEKLE }); c.esya = undefined; } } this.degisen.clear(); }
  get bitti() { return SINIF.every(s => !this.sayi[s][0]); }
  kayit() { const B = new Uint8Array((this.C.length >> 3) + 1); for (const c of this.C) if (c.yok) B[c.id >> 3] |= 1 << (c.id & 7); return { n: this.C.length, y: btoa(Array.from(B, b => String.fromCharCode(b)).join('')), isi: this.sehir.map(s => round(s.isi)) }; }
}
