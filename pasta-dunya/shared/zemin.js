// Seyrek zemin: 1536 x 48 x 1536 ornek, iki yonde kendine baglanir (torus). Sunucu, golge, isci ve sayfa AYNI sinifi kullanir.
// Dokunulmamis yer sutun yuksekliginden (H) okunur; isirilan 32 m'lik karolar acilir, tamamen biten karo bellegini birakir.
// Ornek degeri Int16 koddur: metre * 8192. Lokmanin sonuclari h/128'in kati oldugu icin kod kayipsizdir, dort kopya bit bit ayni kalir.
// Hesap yapan kod (carve, surface, crumbs...) duz dizi ister: pencere() bir kutuyu yogun Grid olarak kopyalar, geri() degisenleri yazar.
import { Grid, inner } from './sdf.js';
import { BOY, YARI } from './kure.js';
const { max, min, round, floor } = Math;
export const NY = 48, OY = -16, PLATE_Y = -14, KARO = 32, KW = BOY / KARO, CK = KARO * KARO * NY; // KW: bir kenarda kac karo, CK: karodaki ornek sayisi
export const TAM = 8192, K16 = 1 / TAM, HK = 256; // TAM: 1 m'nin kodu (tam bosluk), HK: yukseklik kodu (1/256 m)
const H0 = 4096, HN = 12544; // yukseklik kodlari [-16, 33) m
export const sar = v => (v %= BOY) < 0 ? v + BOY : v; // tamsayi sutun numarasini haritaya al
export const yukKod = h => max(-H0, min(HN - H0 - 1, round(h * HK)));

// Her yukseklik kodu icin sutunun butun ornekleri: kod (Int16) ve metre (Float32)
const TAB = new Int16Array(HN * NY), TABF = new Float32Array(HN * NY), UST = new Int8Array(HN), HAC = new Float64Array(HN);
for (let c = 0; c < HN; c++) {
  const H = (c - H0) / HK; UST[c] = -1; for (let j = 0; j < NY; j++) {
    const y = OY + j, v = max((y - H) * .92, PLATE_Y - y), k = max(-32767, min(TAM, round(v * TAM))) + 0; TAB[c * NY + j] = k; TABF[c * NY + j] = k * K16; if (k < 0) UST[c] = j; const d = k * K16; HAC[c] += d <= -.5 ? 1 : d >= .5 ? 0 : .5 - d; }
}
const BITTI = new Int16Array(CK).fill(TAM), KESIK = new Uint8Array(CK).fill(1); // biten karolarin ortak dizileri (yazilmaz)
const KATMAN = KARO * KARO, DIP = (PLATE_Y - OY + 1) * KATMAN; // tabagin hizasi ve alti sayilmaz
export const yerel = (i, j, k) => i + KARO * (k + KARO * j); // karo ici sira: once i, sonra k, en dista kat (j)

export class Zemin {
  // H: Int16, sutun yukseklikleri (kod)
  constructor(H) { this.H = H; this.h = 1; this.karo = new Array(KW * KW).fill(null); this.mark = null; this.sayfa = false; } // mark: isci, degisen ince hucreleri toplar. sayfa: kesik/incelik bilgisi tutulmaz
  bosalt() { this.karo.fill(null); this.mark?.clear(); }
  sutun(i, k) { return (this.H[sar(i) + BOY * sar(k)] + H0) * NY; }
  ilkKod(i, j, k) { return TAB[this.sutun(i, k) + j]; }
  // (i, j, k) orneginin kodu; i, k sarilir
  al(i, j, k) { i = sar(i); k = sar(k); const q = this.karo[(i >> 5) + KW * (k >> 5)]; return q ? q.d[(i & 31) + KARO * ((k & 31) + KARO * j)] : TAB[(this.H[i + BOY * k] + H0) * NY + j]; }
  // Sutunun en ust dolu kati (-1: bos)
  ust(i, k) { i = sar(i); k = sar(k); const q = this.karo[(i >> 5) + KW * (k >> 5)]; if (!q) return UST[this.H[i + BOY * k] + H0]; let j = NY - 1; for (let o = (i & 31) + KARO * ((k & 31) + KARO * j); j >= 0 && q.d[o] >= 0; o -= KATMAN) j--; return j; }
  ince(i, j, k) { i = sar(i); k = sar(k); const f = this.karo[(i >> 5) + KW * (k >> 5)]?.fine; return f ? f.get((i & 31) + KARO * ((k & 31) + KARO * j)) : undefined; }
  sample(x, y, z) {
    let u = x + YARI, w = z + YARI; const v = y - OY; if (!(v >= 0 && v < NY - 1)) return 1; if (u < 0 || u >= BOY) u -= BOY * floor(u / BOY); if (w < 0 || w >= BOY) w -= BOY * floor(w / BOY);
    let i = u | 0, k = w | 0; const j = v | 0, b = v - j; let a = u - i, c = w - k; if (i >= BOY) { i = 0; a = 0; } if (k >= BOY) { k = 0; c = 0; }
    const q = this.karo[(i >> 5) + KW * (k >> 5)], li = i & 31, lk = k & 31, o = li + KARO * (lk + KARO * j); if (q && q.fine) { const f = q.fine.get(o); if (f) return inner(f, a, b, c); }
    let p, r, s, t; // (dx, dz) sutunlarinin b'deki degeri
    if (li < 31 && lk < 31) {
      if (q) { const d = q.d, e = o + KATMAN; p = d[o] + (d[e] - d[o]) * b; r = d[o + 1] + (d[e + 1] - d[o + 1]) * b; s = d[o + 32] + (d[e + 32] - d[o + 32]) * b; t = d[o + 33] + (d[e + 33] - d[o + 33]) * b; }
      else { const H = this.H, g = i + BOY * k; let e = (H[g] + H0) * NY + j; p = TAB[e] + (TAB[e + 1] - TAB[e]) * b; e = (H[g + 1] + H0) * NY + j; r = TAB[e] + (TAB[e + 1] - TAB[e]) * b; e = (H[g + BOY] + H0) * NY + j; s = TAB[e] + (TAB[e + 1] - TAB[e]) * b; e = (H[g + BOY + 1] + H0) * NY + j; t = TAB[e] + (TAB[e + 1] - TAB[e]) * b; }
    } else { const f = (I, K) => { const A = this.al(I, j, K); return A + (this.al(I, j + 1, K) - A) * b; }; p = f(i, k); r = f(i + 1, k); s = f(i, k + 1); t = f(i + 1, k + 1); }
    p += (r - p) * a; s += (t - s) * a; return (p + (s - p) * c) * K16;
  }
  // Dokunulmamis halden ornek (kesit derinligi ve parca yuzu icin)
  ilkSample(x, y, z) {
    const u = x + YARI, v = y - OY, w = z + YARI; if (!(v >= 0 && v < NY - 1)) return 1; const i = floor(u), j = v | 0, k = floor(w), a = u - i, b = v - j, c = w - k, f = (I, K) => { const e = this.sutun(I, K) + j; return TAB[e] + (TAB[e + 1] - TAB[e]) * b; };
    const p = f(i, k), r = f(i + 1, k), s = f(i, k + 1), t = f(i + 1, k + 1), m = p + (r - p) * a; return (m + (s + (t - s) * a - m) * c) * K16;
  }
  volume() { let v = 0; const H = this.H; for (let e = 0; e < H.length; e++) v += HAC[H[e] + H0]; return v; } // yalniz ilk hal
  // Karoyu ilk haliyle ac
  ac(e) {
    let q = this.karo[e]; if (q) return q; q = this.karo[e] = { d: new Int16Array(CK), f: this.sayfa ? null : new Uint8Array(CK), fine: null, n: 0 }; const { H } = this, d = q.d, I = e % KW * KARO, K = (e / KW | 0) * KARO;
    for (let k = 0, c = 0; k < KARO; k++) for (let i = 0; i < KARO; i++, c++) { const t = (H[I + i + BOY * (K + k)] + H0) * NY; for (let j = 0, o = c; j < NY; j++, o += KATMAN) d[o] = TAB[t + j]; } this.say(q); return q;
  }
  say(q) { let n = 0; const d = q.d; for (let o = DIP; o < CK; o++) if (d[o] !== TAM) n++; q.n = n; }
  // Biten karo: tabagin ustunde hic pasta ve ince hucre kalmadi. Her kopyada ayni anda olur, cunku yalniz karonun kendi haline bakar
  bitir(q) { if (q.n > 0 || q.fine && q.fine.size) return; q.d = BITTI; q.fine = null; if (q.f) q.f = KESIK; }

  // [a, z] kutusunun (uclari dahil; i, k sarilmamis olabilir) yogun kopyasi. az: yalniz okumak icin (geri yazilmaz)
  pencere(a, z, az = false) {
    const [i0, j0, k0] = a, nx = z[0] - i0 + 1, ny = z[1] - j0 + 1, nz = z[2] - k0 + 1, g = new Grid(nx, ny, nz, i0 - YARI, OY + j0, k0 - YARI, 1), d = g.d, N = d.length, { H } = this; g.T = this; g.a = a;
    const lev = g.lev = new Uint8Array(N), cut = az ? null : g.cut = new Uint8Array(N), nxy = nx * ny;
    for (let K = k0; K <= z[2];) {
      const kk = sar(K), kn = min(32 - (kk & 31), z[2] - K + 1); for (let I = i0; I <= z[0];) {
        const ii = sar(I), en = min(32 - (ii & 31), z[0] - I + 1), q = this.karo[(ii >> 5) + KW * (kk >> 5)], x = I - i0;
        for (let k = 0; k < kn; k++) {
          const w = K - k0 + k; if (!q) { for (let i = 0, h = ii + BOY * (kk + k); i < en; i++, h++) { const t = (H[h] + H0) * NY + j0; for (let j = 0, o = x + i + nxy * w; j < ny; j++, o += nx) d[o] = TABF[t + j]; } continue; }
          const D = q.d, f = q.f, F = q.fine?.size ? q.fine : null; for (let j = 0; j < ny; j++) {
            let o = x + nx * (j + ny * w), s = (ii & 31) + KARO * ((kk & 31) + k + KARO * (j0 + j)); for (let i = 0; i < en; i++, o++, s++) {
              d[o] = D[s] * K16; const b = f ? f[s] : 0; if (cut && b & 1) cut[o] = 1; if (F && (!f || b > 1)) { const c = F.get(s); if (c) { lev[o] = c.n; (g.fine ||= new Map()).set(o, c); } }
            }
          }
        }
        I += en;
      } K += kn;
    }
    if (!az) { g.d0 = d.slice(); g.lev0 = lev.slice(); g.cut0 = cut.slice(); g.mark = new Set(); g.src = { grid: { kose: (i, j, k) => this.kose(i + i0, j + j0, k + k0), sample: (x, y, z) => this.ilkSample(x, y, z) } }; }
    return g;
  }
  // refine() icin: hucrenin ilk halindeki 8 kosesi
  kose(i, j, k) { const c = this.c8 ||= { d: new Float32Array(8), nx: 2, ny: 2 }, d = c.d; let e = 0; for (let w = 0; w < 2; w++) for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) d[e++] = TABF[this.sutun(i + u, k + w) + j + v]; return c; }
  // Pencerede degisenleri karolara yaz
  geri(g) {
    const { nx, ny, nz, d, d0, lev, lev0, cut, cut0, a } = g, el = new Set(); for (let k = 0, e = 0; k < nz; k++) {
      const kk = sar(a[2] + k), kt = KW * (kk >> 5), kl = KARO * (kk & 31); for (let j = 0; j < ny; j++) { const jl = KATMAN * (a[1] + j); for (let i = 0; i < nx; i++, e++) {
        const dd = d[e] !== d0[e]; if (!dd && lev[e] === lev0[e] && cut[e] === cut0[e]) continue; const ii = sar(a[0] + i), q = this.ac((ii >> 5) + kt), s = (ii & 31) + kl + jl; el.add(q);
        if (dd) { const v = round(d[e] * TAM); if (q.d[s] !== v) { if (q.d === BITTI) q.d = BITTI.slice(); if (s >= DIP && v === TAM) q.n--; q.d[s] = v; } } const b = lev[e] | cut[e]; if (q.f && q.f[s] !== b) { if (q.f === KESIK) q.f = KESIK.slice(); q.f[s] = b; }
      } }
    }
    const nxy = nx * ny; for (const e of g.mark) { const k = e / nxy | 0, r = e - k * nxy, j = r / nx | 0, ii = sar(a[0] + r - j * nx), kk = sar(a[2] + k), t = (ii >> 5) + KW * (kk >> 5), q = this.ac(t), s = (ii & 31) + KARO * ((kk & 31) + KARO * (a[1] + j)), c = g.fine?.get(e); el.add(q); if (c) (q.fine ||= new Map()).set(s, c); else q.fine?.delete(s); this.mark?.add(t * CK + s); }
    for (const q of el) this.bitir(q);
  }

  // --- Sayfa tarafi: isci oyar, buraya sonucu yazilir ---
  // d: [a..z] kutusunun yeni kodlari (Int16), pencere sirasiyla
  yaz(a, z, d, fine) {
    const nx = z[0] - a[0] + 1, ny = z[1] - a[1] + 1, el = new Set(); for (let k = a[2], e = 0; k <= z[2]; k++) { const kk = sar(k), kt = KW * (kk >> 5), kl = KARO * (kk & 31); for (let j = 0; j < ny; j++) { const jl = KATMAN * (a[1] + j); for (let i = 0; i < nx; i++, e++) {
      const ii = sar(a[0] + i), t = (ii >> 5) + kt, s = (ii & 31) + kl + jl; let q = this.karo[t]; if (!q) { if (TAB[(this.H[ii + BOY * kk] + H0) * NY + a[1] + j] === d[e]) continue; q = this.ac(t); } const v = q.d[s]; if (v === d[e]) continue; if (q.d === BITTI) q.d = BITTI.slice(); if (s >= DIP) q.n += (v === TAM ? 1 : 0) - (d[e] === TAM ? 1 : 0); q.d[s] = d[e]; el.add(q);
    } } }
    if (fine) for (const q of this.inceYaz(fine)) el.add(q); for (const q of el) this.bitir(q);
  }
  // fine: {at: butun haritadaki hucre numarasi (karo * CK + yerel), n, d}
  inceYaz({ at, n, d }) { const el = new Set(); for (let i = 0, e = 0; i < at.length; i++) { const q = this.ac(at[i] / CK | 0), s = at[i] % CK; el.add(q); if (!n[i]) { q.fine?.delete(s); continue; } const l = (n[i] + 1) ** 3; (q.fine ||= new Map()).set(s, { n: n[i], d: d.slice(e, e += l), k: 1 / n[i] / 50 }); } return el; }
  // Katilirken gelen hazir karo (d null: bitmis)
  karoKoy(e, d) { const q = this.karo[e] = { d: d || BITTI, f: this.sayfa ? null : KESIK, fine: null, n: 0 }; if (d) this.say(q); }
}
export const bittiMi = q => q.d === BITTI;
