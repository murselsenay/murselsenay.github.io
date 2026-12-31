import { TYPES } from './turler.js';
import { Grid, buildGrid, occupancy, components, crop, stack, refine, wipe, crumbs, drop, put, kodla, ACIK, touching } from './sdf.js';
import { IZ, izOf, biteBound } from './iz.js';
import { plan, YENI } from './harita.js';
import { OyunZemin } from './ince.js';
import { OY, NY, PLATE_Y, KARO, KW, CK, HK, sar, yukKod } from './zemin.js';
import { BOY, YARI, sarf, sark, mesafe } from './kure.js';
export { rng } from './harita.js';
export { sarf, sark, mesafe };

const { abs, max, min, sqrt, hypot, sin, cos, atan2, floor, ceil, round, PI } = Math;
export { PLATE_Y };
export const SPAWN = plan(YENI).dogus; // x, y, z, yaw
// Zemin katmanlari, yukaridan asagiya: [alt sinir, lezzet]. Tabagin (PLATE_Y) altindaki cekirdek yenmez
export const BANDS = [[-1.6, 4], [-5, 1], [-8.5, 8], [-11.5, 2], [-99, 0]];
export const flavorAtY = y => { for (const [b, f] of BANDS) if (y > b) return f; return 0; };

const protoCache = new Map();
// Baska bir iscide hazirlanmis izgarayi benimse
export function adopt(id, q) {
  if (protoCache.has(id)) return; const type = TYPES[id], g = new Grid(q.nx, q.ny, q.nz, q.ox, q.oy, q.oz, q.h, q.d, q.k); if (q.lo) { g.lo = q.lo; g.hi = q.hi; g.src = { type, grid: g }; } protoCache.set(id, { id, type, grid: g, volume: q.volume });
}
export function proto(id) {
  let p = protoCache.get(id);
  if (!p) {
    const grid = buildGrid(TYPES[id]);
    p = { id, type: TYPES[id], grid, volume: grid.volume() };
    protoCache.set(id, p);
  }
  return p;
}

// --- Isirik sekli ------------------------------------------------------
export function biteFrame(yaw, pitch) {
  const cp = cos(pitch), sp = sin(pitch), cy = cos(yaw), sy = sin(yaw);
  const f = [-sy * cp, sp, -cy * cp], r = [cy, 0, -sy];
  return { f, r, u: [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]] };
}
export { IZ, izOf, biteBound };
const len3 = (a, b, c) => sqrt(a * a + b * b + c * c);
// Isirigin gerektirdigi incelik: aletin izi en az iki uc hucreye yayilsin
const fineness = (h, r, k, top) => min(top, 2 ** max(0, Math.round(Math.log2(h / (r * k)))));

let IKI = new Float64Array(0);
// 4x4x4'luk bloklarin en kucuk degeri. Oymak degerleri yalniz buyuttugu icin eski sayi hep alt sinirdir: bos bloklar bir daha hic gezilmez. Ilk lokmada turunki kopyalanir
const AZ = new WeakMap(); let bosluk = new Float32Array(0);
export function azlar(g) {
  let A = AZ.get(g); if (A) return A; const { nx, ny, nz, d } = g, b = g.src?.grid; if (b && b !== g && b.nx === nx && b.ny === ny && b.nz === nz && b.k === 1 && g.k === 1) { AZ.set(g, A = azlar(b).slice()); return A; }
  const a = nx + 3 >> 2, c = ny + 3 >> 2; A = new Float32Array(a * c * (nz + 3 >> 2)).fill(1e9); for (let k = 0, o = 0; k < nz; k++) for (let j = 0; j < ny; j++) { const r = a * ((j >> 2) + c * (k >> 2)); for (let i = 0; i < nx; i++, o++) if (d[o] < A[r + (i >> 2)]) A[r + (i >> 2)] = d[o]; }
  AZ.set(g, A); return A;
}
// Sekli izgaradan oyar. n > 1: isirigin kiyisindaki hucreler once inceltilir
function carve(g, c, fr, iz, n = 1) {
  const { nx, ny, nz, ox, oy, oz, h, d } = g, b = iz.R, nxy = nx * ny, { f, r: rt, u } = fr, ilk = []; // ilk: inceltilen hucrelerin onceki hali
  const dist = (x, y, z) => iz.f(x * rt[0] + y * rt[1] + z * rt[2], x * u[0] + y * u[1] + z * u[2], x * f[0] + y * f[1] + z * f[2]);
  const sin_ = iz.g, py = iz.y, kaba = sin_ ? (x, y, z) => iz.g(x * rt[0] + y * rt[1] + z * rt[2], x * u[0] + y * u[1] + z * u[2], x * f[0] + y * f[1] + z * f[2]) : null; // sonucu belli noktalar icin (iz.js 'sinir')
  let vol = 0, changed = false, lo = null, hi = null; const dead = [], bos = [];
  if (n > 1 || g.fine?.size) {
    const m = b + 2 * h / n, C = (v, o, k) => max(0, min(k - 2, floor((v - o) / h))); lo = [C(c[0] - m, ox, nx), C(c[1] - m, oy, ny), C(c[2] - m, oz, nz)]; hi = [C(c[0] + m, ox, nx), C(c[1] + m, oy, ny), C(c[2] + m, oz, nz)];
    for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) {
      const o = i + nx * (j + ny * k); let q = g.fine?.get(o); if (!q && n === 1) continue;
      const X = ox + i * h - c[0], Y = oy + j * h - c[1], Z = oz + k * h - c[2], R = h * 1.05; if (sin_ && (kaba(X + h / 2, Y + h / 2, Z + h / 2) - py) * .75 > R + 2 * h / n) continue; const D = dist(X + h / 2, Y + h / 2, Z + h / 2); if (D * .75 > R + 2 * h / n) continue;
      if (!q) { if (D < -R) { bos.push(o); continue; } let any = false; for (let e = 0; e < 8 && !any; e++) any = d[o + (e & 1) + (e >> 1 & 1) * nx + (e >> 2) * nxy] < h * .9; if (!any) continue; }
      if (!q || q.n < n) { ilk.push(o, q); q = refine(g, i, j, k, n, true); }
      const m = q.n, s = m + 1, l = h / m, D2 = q.d, unit = l * l * l, K = q.k; let full = false, hot = false;
      for (let w = 0, p = 0; w < s; w++) for (let v = 0; v < s; v++) { const W = (w === 0 || w === m ? .5 : 1) * (v === 0 || v === m ? .5 : 1) * unit; for (let a = 0; a < s; a++, p++) {
        const old = D2[p]; if (old !== ACIK) { const x = ox + (i + a / m) * h - c[0], y = oy + (j + v / m) * h - c[1], z = oz + (k + w / m) * h - c[2], t = sin_ ? -kaba(x, y, z) : 0, e = sin_ && t - py > 102 * K ? ACIK : sin_ && t + py < (old - 1) * K ? -100 : kodla(-dist(x, y, z), K); if (e > old) { hot = true; vol += (occupancy(old * K, l) - occupancy(e * K, l)) * W * (a === 0 || a === m ? .5 : 1); D2[p] = e; changed = true; } } if (D2[p] < 0) full = true; } }
      if (hot) g.mark?.add(o); if (!full) dead.push(o);
    }
  }
  const near = (v, o) => max(0, ceil((v - b - h - o) / h)), far = (v, o, k) => min(k - 1, floor((v + b + h - o) / h));
  const i0 = near(c[0], ox), i1 = far(c[0], ox, nx), j0 = near(c[1], oy), j1 = far(c[1], oy, ny), k0 = near(c[2], oz), k1 = far(c[2], oz, nz), fine = g.fine?.size ? g.fine : null, cube = h * h * h, qz = 128 / h;
  // Buyuk lokma: 4x4x4'luk blogun ortasindaki deger butun blok icin sinir verir (iz.blok: izlerin olculen egimi en cok 2,25; pay 2,6). Sonucu belli bloklarda sekil hesaplanmaz; deger bit bit aynidir
  const yum = iz.b, olc = yum ? (x, y, z) => yum(x * rt[0] + y * rt[1] + z * rt[2], x * u[0] + y * u[1] + z * u[2], x * f[0] + y * f[1] + z * f[2]) : kaba || dist, B = (iz.blok || yum) && .17 * b > 2 * h + (py || 0), pay = 2.6 * 2.6 * h + (yum ? iz.yb : py || 0), pay2 = pay - 2.6 * 1.73 * h, hh = h / 64;
  const M = g.k === 1 && (g.src || nx * ny * nz > 5e4) ? azlar(g) : null, ma = nx + 3 >> 2, mb = ny + 3 >> 2, I0 = i0 >> 2, J0 = j0 >> 2, I1 = i1 >> 2, J1 = j1 >> 2, nI = max(0, I1 - I0 + 1), S = new Int32Array(max(1, J1 - J0 + 2)), acik = new Int32Array(nI * max(0, J1 - J0 + 1)), UST = new Float64Array(acik.length), TAM = new Uint8Array(acik.length), YENI = new Float32Array(acik.length);
  const cx = (i1 >> 1) - (i0 >> 1) + 1, cy = (j1 >> 1) - (j0 >> 1) + 1; let B2 = null; if (B) { const n = cx * cy * 2; if (IKI.length < n) IKI = new Float64Array(n); B2 = IKI; }
  for (let K = k0 >> 2; K <= k1 >> 2 && nI && J1 >= J0; K++) {
    let na = 0; for (let J = J0; J <= J1; J++) { S[J - J0] = na; for (let I = I0; I <= I1; I++) { // bu kattaki is olan bloklar
      const m = M ? M[I + ma * (J + mb * K)] : -1e9; if (m >= h) continue; let us = 0, ta = 0; if (B) { const tb = -olc(ox + (I * 4 + 1.5) * h - c[0], oy + (J * 4 + 1.5) * h - c[1], oz + (K * 4 + 1.5) * h - c[2]); us = tb + pay; if (us < m - hh) continue; if (tb - pay > h * 1.01) ta = 1; }
      acik[na] = I; UST[na] = us; TAM[na] = ta; YENI[na] = 1e9; na++; } } S[J1 - J0 + 1] = na; if (!na) continue;
    const ka = max(k0, K * 4), kz = min(k1, K * 4 + 3);
    for (let k = ka; k <= kz; k++) {
      const z = oz + k * h - c[2]; if (B2 && (k === ka || !(k & 1))) B2.fill(NaN, 0, cx * cy);
      for (let j = j0; j <= j1; j++) {
        const J = (j >> 2) - J0, y = oy + j * h - c[1], r = nx * (j + ny * k);
        for (let w = S[J], wz = S[J + 1]; w < wz; w++) {
          const ust = UST[w], tam = TAM[w], ia = max(i0, acik[w] * 4), iz_ = min(i1, acik[w] * 4 + 3); let az = YENI[w];
          for (let i = ia, o = r + ia; i <= iz_; i++, o++) {
            const v = d[o];
            if (v >= h) continue;
            let e; if (B) {
              if (ust < v - hh) { if (v < az) az = v; continue; }
              if (tam) e = h; else { const p = (i >> 1) - (i0 >> 1) + cx * ((j >> 1) - (j0 >> 1)); let t = B2[p]; if (t !== t) B2[p] = t = -olc(ox + ((i & -2) + .5) * h - c[0], oy + ((j & -2) + .5) * h - c[1], oz + ((k & -2) + .5) * h - c[2]); if (t + pay2 < v - hh) { if (v < az) az = v; continue; } if (t - pay2 > h * 1.01) e = h; }
            }
            if (e === h) {} else if (sin_) { const t = -kaba(ox + i * h - c[0], y, z); if (t + py < v - hh) { if (v < az) az = v; continue; } e = t - py > h * 1.01 ? h : -dist(ox + i * h - c[0], y, z); } else e = -dist(ox + i * h - c[0], y, z); e = e > h ? h : round(e * qz) * h / 128 + 0; // + 0: eksi sifir olmasin
            if (e > v) {
              let part = occupancy(v, h) - occupancy(e, h); if (part && fine) { let t = 0; for (let q = 0; q < 8; q++) if (!fine.has(o - (q & 1) - (q >> 1 & 1) * nx - (q >> 2) * nxy)) t++; part *= t / 8; } // ince hucrelerin payi yukarida sayildi
              vol += part * cube; d[o] = e; changed = true; if (e < az) az = e;
              if (n === 1 && g.src && e > -h) { const K = g.cut ||= new Uint8Array(d.length); for (let q = 0; q < 8; q++) K[max(0, o - (q & 1) - (q >> 1 & 1) * nx - (q >> 2) * nxy)] = 1; }
            } else if (v < az) az = v;
          }
          YENI[w] = az;
        }
      }
    }
    if (M && ka === K * 4 && kz === min(nz - 1, K * 4 + 3)) for (let J = J0; J <= J1; J++) if (J * 4 >= j0 && min(ny - 1, J * 4 + 3) <= j1) for (let w = S[J - J0]; w < S[J - J0 + 1]; w++) { const I = acik[w]; if (I * 4 >= i0 && min(nx - 1, I * 4 + 3) <= i1) M[I + ma * (J + mb * K)] = min(h, YENI[w]); } // butunuyle gezilen blogun yeni alt siniri
  }
  // bosa giden lokma hicbir iz birakmaz: kayda gecmedigi icin kopyalar ayrisirdi
  if (!changed) { for (let i = ilk.length - 2; i >= 0; i -= 2) if (ilk[i + 1]) put(g, ilk[i], ilk[i + 1]); else drop(g, ilk[i]); return null; }
  if (bos.length && g.src) { g.cut ||= new Uint8Array(d.length); for (const o of bos) g.cut[o] = 1; }
  for (const o of dead) { drop(g, o); if (g.src) (g.cut ||= new Uint8Array(d.length))[o] = 1; }
  return changed ? { vol, box: [i0, j0, k0, i1, j1, k1], lo, hi } : null;
}

// Tek parca nesne, a-z kutusunda oyulduktan sonra hala tek parca mi? Kutudaki kumeler sirayla disari buyur; hepsi birlesince (cogu lokmada hemen) biter,
// biri buyuyemez hale gelirse kopmustur. Butun izgarayi taramaktan cok daha ucuz; cevap ayni
let etiket = new Int32Array(0), taban = 1;
export function butun(g, a, z) {
  const { nx, ny, nz, d, h } = g, gap = h * .45, nxy = nx * ny, x0 = max(0, a[0]), y0 = max(0, a[1]), z0 = max(0, a[2]), x1 = min(nx - 1, z[0]), y1 = min(ny - 1, z[1]), z1 = min(nz - 1, z[2]);
  if (etiket.length < d.length || taban > 2e9) { etiket = new Int32Array(max(etiket.length, d.length)); taban = 1; } const E = etiket, t0 = taban, Q = [], M = azlar(g), ma = nx + 3 >> 2, mb = ny + 3 >> 2;
  for (let k = z0; k <= z1; k++) for (let j = y0; j <= y1; j++) for (let i = x0, s = x0 + nx * (j + ny * k), r = ma * ((j >> 2) + mb * (k >> 2)); i <= x1; i++, s++) if (!(i & 3) && M[r + (i >> 2)] >= gap) { i += 3; s += 3; } else if (d[s] < gap && E[s] < t0) { // kutunun icindeki kume
    const id = t0 + Q.length, L = [s]; E[s] = id; for (let e = 0; e < L.length; e++) {
      const o = L[e], c = (o / nxy) | 0, r = o - c * nxy, b = (r / nx) | 0, q = r - b * nx;
      if (q > x0 && E[o - 1] < t0 && d[o - 1] < gap) { E[o - 1] = id; L.push(o - 1); } if (q < x1 && E[o + 1] < t0 && d[o + 1] < gap) { E[o + 1] = id; L.push(o + 1); }
      if (b > y0 && E[o - nx] < t0 && d[o - nx] < gap) { E[o - nx] = id; L.push(o - nx); } if (b < y1 && E[o + nx] < t0 && d[o + nx] < gap) { E[o + nx] = id; L.push(o + nx); }
      if (c > z0 && E[o - nxy] < t0 && d[o - nxy] < gap) { E[o - nxy] = id; L.push(o - nxy); } if (c < z1 && E[o + nxy] < t0 && d[o + nxy] < gap) { E[o + nxy] = id; L.push(o + nxy); }
    } Q.push(L);
  }
  taban = t0 + Q.length; let kalan = Q.length; if (kalan < 2) return true; const ata = Q.map((_, i) => i), kok = i => { while (ata[i] !== i) i = ata[i] = ata[ata[i]]; return i; }, bas = Q.map(() => 0), uye = Q.map((_, i) => [i]);
  while (true) for (let m = 0; m < Q.length; m++) {
    if (ata[m] !== m) continue; let hak = 512; const M = uye[m];
    while (hak > 0) {
      while (M.length && bas[M[M.length - 1]] >= Q[M[M.length - 1]].length) M.pop(); if (!M.length) return false; const y = M[M.length - 1], L = Q[y]; 
      for (; bas[y] < L.length && hak > 0; hak--) {
        const o = L[bas[y]++], c = (o / nxy) | 0, r = o - c * nxy, b = (r / nx) | 0, q = r - b * nx;
        for (let w = 0; w < 6; w++) {
          let p; if (w === 0) { if (!q) continue; p = o - 1; } else if (w === 1) { if (q === nx - 1) continue; p = o + 1; } else if (w === 2) { if (!b) continue; p = o - nx; } else if (w === 3) { if (b === ny - 1) continue; p = o + nx; } else if (w === 4) { if (!c) continue; p = o - nxy; } else { if (c === nz - 1) continue; p = o + nxy; }
          if (!(d[p] < gap)) continue; const e = E[p] - t0; if (e < 0) { E[p] = t0 + y; L.push(p); continue; } const R = kok(e), S = kok(m); if (R === S) continue;
          ata[R] = S; uye[S].push(...uye[R]); uye[R] = null; if (--kalan === 1) return true; 
        }
      }
      if (ata[m] !== m) break;
    }
  }
}
// Turun el degmemis hali tek parca mi (cogu oyle): ilk lokmada butun izgara taranmasin
const TEKTUR = new WeakMap(); export const turTek = g => { let t = TEKTUR.get(g); if (t === undefined) TEKTUR.set(g, t = components(g).length === 1); return t; };
// Deneme oymasi (kopyada, dunyaya dokunmaz): kod isinsin, oyuncularin ilk lokmalari yavas olmasin
export function dene(g, tool, r, yaw, pitch) { const q = g.clone(), iz = izOf({ s: 6, r, tool }), a = [g.ox + g.nx * g.h / 2, g.oy + g.ny * g.h * .5, g.oz + 3 * g.h]; if (g.nx * g.ny * g.nz > 4e5) return; const n = fineness(g.h, r, .17, 8), s = carve(q, a, biteFrame(yaw, pitch), iz, n); if (!s) return; if (n > 1) crumbs(q, s.lo, s.hi, n, (r * .5) ** 3); const [A, Z] = reach(s); butun(q, A, Z); }
// Izgaranin tamami lokmanin icinde mi (carve'daki blok siniriyla)? Oyleyse nesne noktasi noktasina oyulmadan yutulur
function icinde(g, c, fr, iz) {
  const { nx, ny, nz, ox, oy, oz, h } = g, py = iz.y || 0, { f, r, u } = fr; if (!iz.blok || .17 * iz.R <= 2 * h + py) return false; const F = iz.g || iz.f, esik = h * 1.01 + py + 2.6 * 2.6 * h, dolu = (i, j, k) => { const x = ox + i * h - c[0], y = oy + j * h - c[1], z = oz + k * h - c[2]; return -F(x * r[0] + y * r[1] + z * r[2], x * u[0] + y * u[1] + z * u[2], x * f[0] + y * f[1] + z * f[2]) > esik; };
  for (let e = 0; e < 8; e++) if (!dolu(e & 1 ? nx - 1 : 0, e & 2 ? ny - 1 : 0, e & 4 ? nz - 1 : 0)) return false; // cogu nesne burada elenir
  for (let k = 0; k < nz; k += 4) for (let j = 0; j < ny; j += 4) for (let i = 0; i < nx; i += 4) if (!dolu(i + 1.5, j + 1.5, k + 1.5)) return false; return true;
}
// Oymanin dokunabildigi kaba noktalarin kutusu (ince kirintilar da icinde)
const reach = r => r.lo ? [r.lo.map((v, i) => min(v, r.box[i])), r.hi.map((v, i) => max(v + 1, r.box[i + 3]))] : [r.box.slice(0, 3), r.box.slice(3)];
// --- Donme --------------------------------------------------------------
export function rot(q, x, y, z) {
  const [a, b, c, w] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
  return [x + w * tx + b * tz - c * ty, y + w * ty + c * tx - a * tz, z + w * tz + a * ty - b * tx];
}
export const inv = q => [-q[0], -q[1], -q[2], q[3]];
const rnd = (v, k) => Math.round(v * k) / k;

// Haritanin hesapla cikan her seyi: sutun yukseklikleri (Int16, 1/256 m) ve nesne listesi. Sunucu bir kez pisirir, istemciler indirir
export function harita(seed, kind) {
  const M = plan(kind), H = new Int16Array(BOY * BOY); for (let k = 0; k < BOY; k++) for (let i = 0; i < BOY; i++) H[i + BOY * k] = yukKod(M.height(i - YARI, k - YARI));
  const list = M.layout(seed).map(o => { const T = TYPES[o.t]; return [o.t, o.v % T.vars.length, o.x, o.y ?? (T.yuzer ? -.7 : lowest(M, o.x, o.z, o.t) + (o.dy || 0)), o.z, sin(o.yaw / 2), cos(o.yaw / 2)]; });
  return { H, list };
}
function lowest(M, x, z, t) {
  const r = M.taban ? M.taban(t) : TYPES[t].yari ? min(6, TYPES[t].yari * .7) : .4;
  return min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => M.height(sark(x + a), sark(z + b))));
}
// Nesne kumeleri 12 m'lik gozlerde aranir: 128 x 128 goz, haritayla birlikte sarar
const CELL = 12, GOZ = BOY / CELL;
// Ada aramasinin 2 m'lik kaba izgarasi
const CX = BOY / 2, CY = NY / 2, CXY = CX * CY, LOW = (PLATE_Y + 1 - OY) >> 1, ADA = 48; // ADA: bundan genis (kaba goz) adalar karelere bolunup ayri ayri duser
export class World {
  // data: tarayicida, iscinin hazirladigi izgaralar; ekran tarafi hicbir seyi yeniden hesaplamaz
  constructor(seed = 7, kind = YENI, data = null) {
    this.seed = seed; this.kind = kind; const M = this.plan = plan(kind); this.half = YARI; this.max = M.max; this.hash = new Map(); this.objects = []; this.eaten = 0;
    const D = data || harita(seed, kind); this.heights = D.H; this.list = D.list; if (D.protos) for (const [id, q] of D.protos) adopt(id, q);
    this.terrain = new OyunZemin(D.H); this.terrain.sayfa = !!D.ekran; this.dress(); this.ilkTotal = D.total ?? this.terrain.volume() + this.objects.reduce((s, o) => s + o.p.volume, 0); this.total = this.ilkTotal;
  }
  dress() { for (const [t, v, x, y, z, a, b] of this.list) this.place0(t, v, x, y, z, [0, a, 0, b]); }
  // Canlilarin (insan, arac, tren...) toplam hacmi: henuz nesne olmamis olsalar da bastan yenecekler arasindadir
  canliHacim(v) { this.total = this.ilkTotal + v; }
  // Oyunun ilk haline don (yeniden kurmadan)
  reset() { this.terrain.bosalt(); this.hash.clear(); this.objects = []; this.eaten = 0; this.occ = null; this.dress(); }
  place0(t, v, x, y, z, q) { const p = proto(t); this.add({ t, v, p, x, y, z, q, grid: p.grid, own: false, left: p.volume, vol: p.volume, root: true, free: false }); }
  // Canli bir arac isirildigi anda dunya nesnesine donusur: {k:'dogum', id, t, v, x, y, z, q}. id verilmemisse (sunucu) burada yazilir
  dogur(e) {
    const p = proto(e.t); e.id ??= this.objects.length; const o = this.objects[e.id] ? null : this.add({ id: e.id, t: e.t, v: e.v, p, x: e.x, y: e.y, z: e.z, q: e.q.slice(), grid: p.grid, own: false, left: p.volume, vol: p.volume, root: false, free: true });
    return { vol: 0, objs: [], gone: [], born: o ? [o] : [], parts: [], box: null, dogum: true };
  }
  add(o) { o.id ??= this.objects.length; o.gone = false; o.keys = []; this.objects[o.id] = o; this.fit(o); return o; }
  // Izgaranin yerel kutusu; donunce dunya kutusu (place) bundan hesaplanir
  fit(o) {
    const g = o.grid, m = 2 * g.h, a = [g.ox + m, g.oy + m, g.oz + m], b = [g.ox + (g.nx - 1) * g.h - m, g.oy + (g.ny - 1) * g.h - m, g.oz + (g.nz - 1) * g.h - m];
    o.lc = a.map((v, i) => (v + b[i]) / 2); o.ext = a.map((v, i) => (b[i] - v) / 2); this.place(o);
  }
  // wx, wz: kutu merkezinin haritadaki yeri (sarilmis); dx, dz: merkezin nesnenin kokune uzakligi. o.x, o.z dikisi asmis olabilir
  place(o) {
    const { q, lc, ext: e } = o, c = rot(q, ...lc), X = rot(q, e[0], 0, 0), Y = rot(q, 0, e[1], 0), Z = rot(q, 0, 0, e[2]);
    o.dx = c[0]; o.dz = c[2]; o.wx = sark(o.x + c[0]); o.wy = o.y + c[1]; o.wz = sark(o.z + c[2]);
    o.ax = abs(X[0]) + abs(Y[0]) + abs(Z[0]); o.ay = abs(X[1]) + abs(Y[1]) + abs(Z[1]); o.az = abs(X[2]) + abs(Y[2]) + abs(Z[2]);
    o.rad = max(o.ax, o.az); o.iq = inv(q);
    const keys = []; this.cells(o.wx, o.wz, o.ax, o.az, k => keys.push(k));
    if (keys.length === o.keys.length && keys.every((k, i) => k === o.keys[i])) return;
    this.unhash(o); o.keys = keys;
    for (const k of keys) { let s = this.hash.get(k); if (!s) this.hash.set(k, s = new Set()); s.add(o); }
  }
  unhash(o) { for (const k of o.keys) this.hash.get(k)?.delete(o); o.keys = []; }
  pose(o, x, y, z, q) { o.x = x; o.y = y; o.z = z; o.q = q; this.place(o); }
  cells(x, z, a, b, fn) {
    const i0 = floor((x - a) / CELL), k0 = floor((z - b) / CELL), i1 = min(i0 + GOZ - 1, floor((x + a) / CELL)), k1 = min(k0 + GOZ - 1, floor((z + b) / CELL)); for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) fn((i & GOZ - 1) * GOZ + (k & GOZ - 1));
  }
  near(x, z, r) {
    const out = new Set(); this.cells(x, z, r, r, key => { const s = this.hash.get(key); if (s) for (const o of s) if (abs(sarf(o.wx - x)) < o.ax + r && abs(sarf(o.wz - z)) < o.az + r) out.add(o); }); return out;
  }
  local(o, x, y, z) { return rot(o.iq, sarf(x - o.wx) + o.dx, y - o.y, sarf(z - o.wz) + o.dz); }
  objDist(o, x, y, z) {
    if (o.gone || abs(y - o.wy) > o.ay || abs(sarf(x - o.wx)) > o.ax || abs(sarf(z - o.wz)) > o.az) return 9;
    const l = this.local(o, x, y, z);
    return o.grid.sample(l[0], l[1], l[2]);
  }
  origHeight(x, z) {
    const u = x + YARI, w = z + YARI, i = floor(u), k = floor(w), a = u - i, b = w - k, H = this.heights, i0 = sar(i), i1 = sar(i + 1), k0 = BOY * sar(k), k1 = BOY * sar(k + 1);
    return ((H[i0 + k0] * (1 - a) + H[i1 + k0] * a) * (1 - b) + (H[i0 + k1] * (1 - a) + H[i1 + k1] * a) * b) / HK;
  }

  hit(x, y, z, list) {
    if (y < PLATE_Y) return { plate: true };
    for (const o of list || this.near(x, z, 0)) if (this.objDist(o, x, y, z) < 0) return { obj: o };
    return this.terrain.sample(x, y, z) < 0 ? { ground: true } : null;
  }
  raycast(p, f, dist, step) {
    const list = this.near(p[0] + f[0] * dist / 2, p[2] + f[2] * dist / 2, dist / 2 + 1);
    const at = t => this.hit(p[0] + f[0] * t, p[1] + f[1] * t, p[2] + f[2] * t, list);
    let prev = 0;
    for (let t = step * .5; t <= dist; t += step) {
      const h = at(t);
      if (h) {
        let a = prev, b = t;
        for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (at(m)) b = m; else a = m; }
        return { ...h, t: b, p: [p[0] + f[0] * b, p[1] + f[1] * b, p[2] + f[2] * b] };
      }
      prev = t;
    }
    return null;
  }
  // (x,z) noktasinda, y'den asagi inerken bulunan ilk yuzey
  floorAt(x, z, y, step = .15, list = this.near(x, z, 0)) {
    if (this.hit(x, y, z, list)) return y;
    let a = y;
    while (a > PLATE_Y) {
      const b = max(PLATE_Y, a - step), solid = this.hit(x, b, z, list);
      if (solid) {
        let hi = a, lo = b;
        for (let i = 0; i < 7; i++) { const m = (hi + lo) / 2; if (this.hit(x, m, z, list)) lo = m; else hi = m; }
        return hi;
      }
      a = b;
    }
    return PLATE_Y;
  }

  // Ayakta duran nesnenin en zayif yeri: bir katin onda yedisi yendiyse ustu oradan kopar
  weak(o) {
    const P = layers(o.p), g = o.grid, b = o.p.grid, dj = Math.round((g.oy - b.oy) / g.h), m = g.ny, cnt = new Int32Array(P.n.length), K = g.kat || count(g); // kat sayimlari izgarada durur, her lokmada yalniz degisen katlar yenilenir
    let all = 0, sy = 0; for (let j = 0; j < m; j++) { const c = K[j]; cnt[j + dj] += c; all += c; sy += c * (j + dj); }
    const com = sy / max(1, all); let above = all;
    for (let j = 0; j < P.base; j++) above -= cnt[j];
    for (let j = P.base; j < com; j++) { if (cnt[j] < P.n[j] * .3 && cnt[j] > 0 && above > cnt[j] * 3) return j; above -= cnt[j]; }
    return -1;
  }
  // Nesne ayakta kalabilir mi? Tabaninin yeterince buyuk bir kismi yere basmali ve agirlik merkezi (com, yerel) o tabanin ustunde olmali
  stands(o, com) {
    const P = layers(o.p), g = o.grid, b = o.p.grid, h = g.h, j = P.base - Math.round((g.oy - b.oy) / h);
    if (j < 0 || j >= g.ny) return false;
    let c = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const y = g.oy + j * h;
    for (let k = 0; k < g.nz; k++) for (let i = 0; i < g.nx; i++) if (g.d[i + g.nx * (j + g.ny * k)] < 0) {
      const x = g.ox + i * h, z = g.oz + k * h, w = rot(o.q, x, y, z); if (this.terrain.sample(o.x + w[0], o.y + w[1] - .35, o.z + w[2]) >= 0 && !o.p.type.yuzer) continue;
      c++; x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z);
    }
    if (c < P.n[P.base] * .22) return false;
    const m = h * .6 + .06 * (x1 - x0 + z1 - z0); return !com || com[0] > x0 - m && com[0] < x1 + m && com[2] > z0 - m && com[2] < z1 + m;
  }

  // Olay gunlugundeki bir kaydi uygular
  // {k:'can', v}: yenen insan, hayvan, arac hacmi (nufus.js); izgara degismez
  play(e) { if (e.k === 'can') { this.eaten += e.v; return { vol: e.v, objs: [], gone: [], born: [], parts: [], box: null }; } return e.k === 'ada' ? this.detach(e) : e.k === 'dogum' ? this.dogur(e) : e.k === 'yut' ? this.yut(e) : this.bite(e); }
  // Butun olarak yutulan nesneler. e: {k: 'yut', ids: [...]}
  yut(e) {
    const out = { vol: 0, objs: [], gone: [], born: [], parts: [], box: null };
    for (const id of e.ids) { const o = this.objects[id]; if (!o || o.gone) continue; out.vol += o.left; out.parts.push([o.left, o.t === 'zemin' ? 1 : o.p.type.flavor, o]); this.remove(o); out.gone.push(o); }
    this.eaten += out.vol; out.parts.sort((a, c) => c[0] - a[0]); return out;
  }

  // b: {c:[x,y,z], yaw, pitch, tool, r, s}  s: sekil surumu (iz.js)
  // Sunucu sunlari ekler, istemciler aynen uygular, boylece herkes ayni dunyayi gorur:
  //  o:[[id, yerel merkez(3), durus(4)]]  hangi nesneye, nesnenin hangi noktasina
  //  snap:[[id, kat]]  cut:[[id, yeniId, x,y,z]]  rm:[id]
  bite(b) { const g = this.biteParca(b); let r; do r = g.next(); while (!r.done); return r.value; }
  // Ayni lokma, parca parca: sunucu buyuk lokmada nesneler arasinda ag iletilerine nefes aldirir. Bitene dek dunyaya baska is dokunmamali
  *biteParca(b) {
    const fr = biteFrame(b.yaw, b.pitch), iz = izOf(b), bound = iz.R, server = !b.o;
    const out = { vol: 0, objs: [], gone: [], born: [], box: null, parts: [], kir: new Map() }; // kir: nesne -> izgarada degisen kutu (yalniz orasi degistiyse); fizik kutularini bastan saymaz
    if (server) {
      b.o = []; b.snap = []; b.cut = []; b.rm = []; b.c[0] = sark(b.c[0]); b.c[2] = sark(b.c[2]);
      for (const o of this.near(b.c[0], b.c[2], bound)) if (abs(b.c[1] - o.wy) < bound + o.ay) b.o.push([o.id, ...this.local(o, ...b.c).map(v => rnd(v, 1e3)), ...o.q.map(v => rnd(v, 1e4))]);
      b.o.sort((p, q) => p[0] - q[0]); // sira, nesnelerin kumeye giris sirasina bagli kalmasin: kayittan donen dunya da ayni sonucu versin
    }
    const used = [];
    for (const e of b.o) {
      const o = this.objects[e[0]]; if (!o || o.gone) continue; yield;
      const iq = inv(e.slice(4)), island = o.t === 'zemin', yon = { f: rot(iq, ...fr.f), r: rot(iq, ...fr.r), u: rot(iq, ...fr.u) }, yer = e.slice(1, 4);
      if (o.left > 0 && icinde(o.grid, yer, yon, iz)) { used.push(e); out.vol += o.left; out.objs.push(o); out.parts.push([o.left, island ? flavorAtY(e[2]) : o.p.type.flavor, o]); this.remove(o); out.gone.push(o); if (server) b.rm.push(o.id); continue; }
      const g = o.own ? o.grid : o.grid.clone();
      const n = fineness(g.h, b.r, island ? .2 : .17, island ? 16 : 8), res = carve(g, yer, yon, iz, n);
      if (!res) continue;
      if (n > 1) res.vol += crumbs(g, res.lo, res.hi, n, (b.r * .5) ** 3);
      yield; const ilk = !o.own; if (ilk && !o.tek) o.tek = turTek(o.grid); used.push(e); o.grid = g; o.own = true; const [A, Z] = reach(res); if (ilk && !g.kat) g.kat = layers(o.p).n.slice(); if (g.kat) count(g, A[1], Z[1]);
      if (server && o.root && !o.free) { const j = this.weak(o); if (j >= 0) b.snap.push([o.id, j]); }
      const sn = b.snap.find(s => s[0] === o.id);
      if (sn) { const j = sn[1] - Math.round((g.oy - o.p.grid.oy) / g.h); if (j >= 0 && j < g.ny) for (let k = 0; k < g.nz; k++) for (let i = 0; i < g.nx; i++) { const q = i + g.nx * (j + g.ny * k); if (g.d[q] < g.h) { res.vol += occupancy(g.d[q], g.h) * g.h ** 3; g.d[q] = g.h; } } wipe(g, q => ((q / g.nx) | 0) % g.ny === j); if (g.kat && j >= 0) count(g, j, j); }
      let sade = !sn; if (sn || !o.tek || !butun(g, A.map(v => v - 1), Z.map(v => v + 1))) { const bit = this.split(o, b, out, server); res.vol += bit; if (bit || o.grid !== g) sade = false; }
      if (sade) out.kir.set(o, [A, Z, ilk]);
      o.left -= res.vol; out.vol += res.vol; out.objs.push(o);
      out.parts.push([res.vol, island ? flavorAtY(e[2]) : o.p.type.flavor, o]);
      for (const n of [o, ...out.born.filter(n => n.from === o.id)]) {
        const end = server ? n.left < n.vol * .07 || n.left < (b.r * .3) ** 3 : b.rm.includes(n.id);
        if (end) { out.vol += max(0, n.left); this.remove(n); out.gone.push(n); if (server) b.rm.push(n.id); }
      }
    }
    if (server) b.o = used;
    out.born = out.born.filter(n => !n.gone);
    // Zemin: lokmanin cevresi yogun bir pencereye alinir, orada oyulur, degisenler geri yazilir
    const T = this.terrain, m = iz.R + 3, a = [floor(b.c[0] + YARI - m), 0, floor(b.c[2] + YARI - m)], z = [ceil(b.c[0] + YARI + m), NY - 1, ceil(b.c[2] + YARI + m)];
    if (b.c[1] - iz.R < 33) {
      yield;
      const n = max(b.r > 4 ? 1 : 2, fineness(1, b.r, .2, 16)), g = T.pencere(a, z), res = carve(g, b.c, fr, iz, n);
      if (res) { yield; if (n > 1) res.vol += crumbs(g, res.lo, res.hi, n, 1e9); T.geri(g); out.vol += res.vol; const [A, Z] = reach(res); out.box = [...A.map((v, i) => v + a[i]), ...Z.map((v, i) => v + a[i])]; this.stale?.push(out.box); out.parts.push([res.vol, flavorAtY(b.c[1]), null]); }
    }
    this.eaten += out.vol;
    out.parts.sort((a, c) => c[0] - a[0]);
    return out;
  }
  remove(o) { this.giden?.(o); o.left = 0; o.tek = false; o.gone = true; o.grid = null; this.unhash(o); }

  // Kopan parcalar yeni nesne olur, minikler kirinti. Kirinti hacmini doner.
  split(o, b, out, server) {
    const g = o.grid, C = components(g); o.tek = true; if (!C.length) return 0; // tek: bundan sonra nesne tek parca
    const cell = (x, y, z) => Math.round((x - g.ox) / g.h) + g.nx * (Math.round((y - g.oy) / g.h) + g.ny * Math.round((z - g.oz) / g.h));
    const at = s => [g.ox + s % g.nx * g.h, g.oy + ((s / g.nx) | 0) % g.ny * g.h, g.oz + ((s / (g.nx * g.ny)) | 0) * g.h].map(v => rnd(v, 1e3));
    C.sort((p, q) => q.vol - p.vol || p.seed - q.seed);
    const small = max((b.r * .5) ** 3, o.p.volume * .012), keep = [];
    if (server) C.slice(1, 6).forEach(c => { if (c.vol > small) { const id = this.objects.length + keep.length; keep.push([c, id]); b.cut.push([o.id, id, ...at(c.seed)]); } });
    else for (const q of b.cut) if (q[0] === o.id) { const s = cell(q[2], q[3], q[4]), c = C.find(c => c.seed === s) || C.find(c => { for (let i = c.from; i < c.to; i++) if (stack[i] === s) return true; }); if (c && c !== C[0]) keep.push([c, q[1]]); }
    let bits = 0; const off = new Set();
    for (const c of C) if (c !== C[0] && !keep.some(k => k[0] === c)) { bits += c.vol; for (let i = c.from; i < c.to; i++) { g.d[stack[i]] = g.h; if (g.fine) off.add(stack[i]); } }
    if (off.size) wipe(g, q => off.has(q), touching(g, off)); if (bits) g.kat = null;
    if (!keep.length) return bits;
    const base = c => o.root && g.oy + c.b[1] * g.h < .25; // koku hala yerde mi
    for (const [c, id] of keep) {
      const n = this.add({ id, t: o.t, v: o.v, p: o.p, x: o.x, y: o.y, z: o.z, q: o.q.slice(), grid: crop(g, c), own: true, left: c.vol, vol: c.vol, root: base(c), free: o.free, from: o.id }); n.tek = true;
      o.left -= c.vol; out.born.push(n);
    }
    o.root = base(C[0]); o.grid = crop(g, C[0]); o.vol = o.left; this.fit(o);
    return bits;
  }

  // Havada kalan zemin parcalari (sadece sunucu arar): 2 m'lik kaba izgarada tabaga bagli olmayan kumeler. occ: kaba izgaranin doluluk ozeti.
  // Yalniz bosalan yerlerin komsulari suphelidir (doubt); her biri once asagi inerek tabana ulasmaya calisir, ulasamayan kume adadir
  solidMap() {
    const T = this.terrain, { karo, H } = T, S = this.occ = new Uint8Array(CXY * CX); this.stale = []; this.doubt = new Set(); const ust = new Int8Array(CX);
    for (let k = 0; k < CX; k++) {
      ust.fill(-1); for (let i = 0; i < BOY; i++) { if (karo[(i >> 5) + KW * (k >> 4)]) continue; ust[i >> 1] = max(ust[i >> 1], T.ust(i, 2 * k) >> 1, T.ust(i, 2 * k + 1) >> 1); }
      for (let j = LOW; j < CY; j++) for (let i = 0, o = CX * (j + CY * k); i < CX; i++, o++) if (j <= ust[i]) S[o] = 1;
    }
    for (let e = 0; e < karo.length; e++) if (karo[e]) {
      const d = karo[e].d, I = e % KW * 16, K = (e / KW | 0) * 16; for (let j = 0, s = 0; j < NY; j++) for (let k = 0; k < KARO; k++) { const r = I + CX * ((j >> 1) + CY * (K + (k >> 1))); for (let i = 0; i < KARO; i++, s++) if (d[s] < 0) S[r + (i >> 1)] = 1; }
      for (let k = 0; k < 16; k++) for (let j = LOW + 1; j < CY; j++) for (let i = 0; i < 16; i++) { const o = I + i + CX * (j + CY * (K + k)); if (S[o] && !S[o - CX]) this.doubt.add(o); } // alti bos olan her goz
    }
  }
  islands() {
    if (!this.occ) this.solidMap(); if (!this.stale.length && !this.doubt.size) return [];
    const T = this.terrain, S = this.occ, sus = this.doubt, son = CX - 1, dolu = o => { const i = o % CX * 2, j = ((o / CX) | 0) % CY * 2, k = ((o / CXY) | 0) * 2; for (let q = 0; q < 8; q++) if (T.al(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)) < 0) return true; return false; };
    const around = (o, f) => { const i = o % CX, j = ((o / CX) | 0) % CY, k = (o / CXY) | 0; if (j < CY - 1) f(o + CX); f(i ? o - 1 : o + son); f(i < son ? o + 1 : o - son); f(k ? o - CXY : o + son * CXY); f(k < son ? o + CXY : o - son * CXY); if (j) f(o - CX); }; // asagisi en son: yigindan ilk o cikar
    for (const [a, b, c, e, f, g] of this.stale) for (let k = c >> 1; k <= g >> 1; k++) for (let j = b >> 1; j <= f >> 1; j++) for (let i = a >> 1; i <= e >> 1; i++) {
      const o = (i + 2 * CX) % CX + CX * (j + CY * ((k + 2 * CX) % CX)); if (S[o] && !dolu(o)) { S[o] = 0; around(o, p => { if (S[p]) sus.add(p); }); }
    }
    this.stale = []; const out = [], seen = [];
    for (const s of [...sus].sort((p, q) => p - q)) {
      if (S[s] !== 1) continue; const st = [s], mine = []; let ok = false; // 1: bakilmadi, 2: bu aramada goruldu, 3: tabana bagli
      while (st.length) { const o = st.pop(); if (S[o] === 3) { ok = true; break; } if (S[o] !== 1) continue; S[o] = 2; mine.push(o); if (((o / CX) | 0) % CY <= LOW) { ok = true; break; } around(o, p => { if (S[p] === 1 || S[p] === 3) st.push(p); }); }
      for (const o of mine) { S[o] = ok ? 3 : 0; if (ok) seen.push(o); } if (!ok) for (const c of this.bol(mine)) out.push({ k: 'ada', id: 0, cells: c });
    }
    for (const o of seen) S[o] = 1; this.doubt = new Set(); return out;
  }
  // Ada gozlerini olay bicimine cevir: [baslangic, uzunluk, ...]. Cok genis ada karelere bolunur
  bol(L) {
    const fark = (v, a) => (v - a + CX * 1.5) % CX - CX / 2, i0 = L[0] % CX, k0 = (L[0] / CXY) | 0; let x0 = 0, x1 = 0, z0 = 0, z1 = 0; for (const o of L) { const x = fark(o % CX, i0), z = fark((o / CXY) | 0, k0); x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }
    const G = new Map(), gen = x1 - x0 > ADA * 1.5 || z1 - z0 > ADA * 1.5; for (const o of L) { const e = gen ? floor((fark(o % CX, i0) - x0) / ADA) + 99 * floor((fark((o / CXY) | 0, k0) - z0) / ADA) : 0; let q = G.get(e); if (!q) G.set(e, q = []); q.push(o); }
    return [...G.values()].map(q => { q.sort((a, b) => a - b); const r = []; for (const o of q) if (r.length && r.at(-2) + r.at(-1) === o) r[r.length - 1]++; else r.push(o, 1); return r; });
  }
  // id 0: kirinti olarak yenir. Digerleri dusen pasta parcasi olur; yerel koordinatlari dunyanin ilk halidir (dikisi asan parcada +-768'i gecer)
  detach(e, decide = false) {
    const fark = (v, a) => (v - a + CX * 1.5) % CX - CX / 2, i0 = e.cells[0] % CX, k0 = (e.cells[0] / CXY) | 0, kaba = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let q = 0; q < e.cells.length; q += 2) for (let o = e.cells[q], s = o + e.cells[q + 1]; o < s; o++) { const x = i0 + fark(o % CX, i0), z = k0 + fark((o / CXY) | 0, k0); kaba.push(x * 2, ((o / CX) | 0) % CY * 2, z * 2); x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }
    const A = [x0 * 2 - 3, 0, z0 * 2 - 3], T = this.terrain.pencere(A, [x1 * 2 + 4, NY - 1, z1 * 2 + 4]), { nx, ny, nz, d, cut } = T, b = [nx, ny, nz, 0, 0, 0], cells = [];
    for (let e = 0; e < kaba.length; e += 3) for (let c = 0; c < 2; c++) for (let q = 0; q < 2; q++) for (let a = 0; a < 2; a++) { const x = kaba[e] - A[0] + a, y = kaba[e + 1] + q, z = kaba[e + 2] - A[2] + c, s = x + nx * (y + ny * z); if (d[s] < 0) { cells.push(s); b[0] = min(b[0], x); b[1] = min(b[1], y); b[2] = min(b[2], z); b[3] = max(b[3], x); b[4] = max(b[4], y); b[5] = max(b[5], z); } }
    const out = { vol: 0, objs: [], gone: [], born: [], parts: [], box: null, ada: true }; if (!cells.length) return out;
    let vol = 0; for (const s of cells) vol += occupancy(d[s], 1);
    if (decide) e.id = vol > 14 ? this.objects.length : 0; out.box = b.map((v, i) => v + A[i % 3]);
    if (e.id) {
      const g = crop({ nx, ny, nz, d, h: 1, ox: T.ox, oy: T.oy, oz: T.oz }, { b, from: 0, to: 0 });
      for (const s of cells) { const i = s % nx, j = ((s / nx) | 0) % ny, k = (s / (nx * ny)) | 0; g.d[Math.round(T.ox + i - g.ox) + g.nx * (Math.round(T.oy + j - g.oy) + g.ny * Math.round(T.oz + k - g.oz))] = d[s]; } g.src = { grid: g.clone() };
      out.born.push(this.add({ id: e.id, t: 'zemin', v: 0, p: ISLAND, x: 0, y: 0, z: 0, q: [0, 0, 0, 1], grid: g, own: true, left: vol, vol, root: false, free: false }));
    } else { this.eaten += vol; out.vol = vol; }
    this.stale?.push(out.box); for (const s of cells) d[s] = 1; const off = new Set(cells); wipe(T, q => off.has(q), touching(T, off)); for (const s of cells) for (let q = 0; q < 8; q++) cut[s - (q & 1) - (q >> 1 & 1) * nx - (q >> 2) * nx * ny] = 1;
    this.terrain.geri(T); return out;
  }
  // --- Ekran tarafi: isci oyar, buraya sonucu yazilir. Izgaralar Int8: kaba deger = kod * h / 100, ince deger = kod * kenar / 50 ---
  // base: yeni kopan parcanin baslangic durusu
  setGrid(q, base) {
    let o = this.objects[q.id]; const island = q.t === 'zemin';
    if (!o) { const b = base?.get(q.id) || this.objects[q.from]; o = { id: q.id, t: q.t, v: q.v, p: island ? ISLAND : proto(q.t), x: 0, y: 0, z: 0, q: [0, 0, 0, 1], free: false, from: q.from, keys: [], gone: false }; if (b && (!island || base?.has(q.id))) { o.x = b.x; o.y = b.y; o.z = b.z; o.q = b.q.slice(); o.free = !!b.free; } this.objects[q.id] = o; }
    const g = new Grid(q.nx, q.ny, q.nz, q.ox, q.oy, q.oz, q.h, q.d, q.h / 100), old = o.own && o.grid; if (!q.full && old) g.fine = old.fine; o.grid = g; o.own = true; o.root = q.root; o.left = q.left; o.vol = q.vol; unpack(g, q.fine); this.fit(o); return o;
  }
  setLand(p) { this.terrain.yaz(p.a, p.z, p.d, p.fine); }
  patch(p, base) { if (p.dogum) return { objs: [], gone: [], born: this.dogur(p.dogum).born }; const objs = p.objs.map(q => this.setGrid(q, base)), gone = p.gone.map(id => this.objects[id]).filter(o => o && !o.gone); for (const o of gone) this.remove(o); if (p.land) this.setLand(p.land); return { objs, gone }; }
  get ratio() { return min(1, this.eaten / this.total); }
}
export function unpack(g, { at, n, d }) { if (!at.length) return; g.fine ||= new Map(); for (let i = 0, e = 0; i < at.length; i++) { if (!n[i]) { g.fine.delete(at[i]); continue; } const l = (n[i] + 1) ** 3; g.fine.set(at[i], { n: n[i], d: d.subarray(e, e += l), k: g.h / n[i] / 50 }); } }
export const ISLAND = { id: 'zemin', type: { name: 'pasta parçası', flavor: 0, vox: 1, layer: 3, vars: [0x7fbf4d] }, volume: 1 };

// Kat kat dolu hucre sayisi; j0..j1 verilirse yalniz o katlar yenilenir
function count(g, j0 = 0, j1 = g.ny - 1) {
  const { nx, ny, nz, d } = g, K = g.kat ||= new Int32Array(ny), M = azlar(g), ma = nx + 3 >> 2, mb = ny + 3 >> 2; for (let j = max(0, j0); j <= min(ny - 1, j1); j++) { let c = 0; for (let k = 0; k < nz; k++) { const s = nx * (j + ny * k), r = ma * ((j >> 2) + mb * (k >> 2)); for (let I = 0; I < ma; I++) if (M[r + I] < 0) for (let i = I * 4, z = min(nx, i + 4); i < z; i++) if (d[s + i] < 0) c++; } K[j] = c; } return K;
}
// Turun kat kat kesit alanlari (kac hucre dolu); base: zeminin hemen ustundeki kat
function layers(p) {
  if (p.layers) return p.layers;
  const g = p.grid, n = new Int32Array(g.ny);
  for (let k = 0; k < g.nz; k++) for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) if (g.d[i + g.nx * (j + g.ny * k)] < 0) n[j]++;
  let base = max(0, ceil((.04 - g.oy) / g.h)); while (base < g.ny - 1 && !n[base]) base++;
  return p.layers = { n, base };
}
