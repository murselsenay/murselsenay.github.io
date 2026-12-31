// Blender'dan gelen yenebilir modeller. Turun tek parcasi vardir: agParca(...) (t: 'ag'). Sekli public/model/<ad>.bin icindeki kapali kabuklarin birlesimidir;
// sdf.js butun hesaplari (izgara, oyma, ince hucre, kopan parca) uz() ve yerel() ile yapar, boya tablosu tablo()'dan cikar. Dosyayi araclar/blender/paketle.mjs yazar.
// Ayni dosya sunucuda, iscide ve sayfada ayni sonucu verir (yalniz + - * / ve sqrt).
import { ac, cozum } from './paket.js';
const { min, max, sqrt, floor, ceil, abs } = Math, hazir = new Map();

// Noktanin ucgene uzakligi (kare). EN: en yakin yer (0 ic, 1-3 kenar, 4-6 kose); isaret oradaki normalden gelir
let EN = 0, CX = 0, CY = 0, CZ = 0;
function ucgen(T, o, x, y, z) {
  const ax = x - T[o], ay = y - T[o + 1], az = z - T[o + 2], ux = T[o + 3], uy = T[o + 4], uz = T[o + 5], vx = T[o + 6], vy = T[o + 7], vz = T[o + 8]; let s, t;
  const d1 = ux * ax + uy * ay + uz * az, d2 = vx * ax + vy * ay + vz * az, uu = T[o + 9], uv = T[o + 10], vv = T[o + 11];
  if (d1 <= 0 && d2 <= 0) { s = t = 0; EN = 4; } else {
    const d3 = d1 - uu, d4 = d2 - uv; if (d3 >= 0 && d4 <= d3) { s = 1; t = 0; EN = 5; } else {
      const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { s = d1 / (d1 - d3); t = 0; EN = 1; } else {
        const d5 = d1 - uv, d6 = d2 - vv; if (d6 >= 0 && d5 <= d6) { s = 0; t = 1; EN = 6; } else {
          const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { s = 0; t = d2 / (d2 - d6); EN = 3; } else {
            const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { t = (d4 - d3) / (d4 - d3 + (d5 - d6)); s = 1 - t; EN = 2; } else { const q = 1 / (va + vb + vc); s = vb * q; t = vc * q; EN = 0; }
          }
        }
      }
    }
  }
  CX = ax - ux * s - vx * t; CY = ay - uy * s - vy * t; CZ = az - uz * s - vz * t; return CX * CX + CY * CY + CZ * CZ;
}
export const TB = 33; // ucgen basina sayi: v0 e1 e2 (9), carpimlar (3), 7 normal (21)
// Aci (yaklasik arkkosinus; motorun kendi hesabina bagli kalmasin)
const aci = (d, p, q) => { const c = max(-1, min(1, d / (sqrt(p * q) || 1))), a = abs(c), v = sqrt(1 - a) * (1.5707288 + a * (-.2121144 + a * (.074261 - a * .0187293))); return c < 0 ? 3.1415927 - v : v; };

export class Model {
  // v: {s, V: Int32 (x,y,z)*s, I: ucgenler, K: kabuk baslangiclari, KP: kabugun parcasi, G: ucgen gizli mi, parca: [{ad, c, m, eks}]}
  constructor(v) {
    const { s, V, I, K, KP, G, parca } = v, n = I.length / 3, T = this.T = new Float64Array(n * TB); Object.assign(this, { n, I, K, KP, G, parca, yer: new Map() });
    const N = new Float64Array(V.length), kn = new Map(), ka = (a, b) => a < b ? a * 4194304 + b : b * 4194304 + a;
    for (let i = 0; i < n; i++) {
      const o = i * TB, a = I[3 * i] * 3, b = I[3 * i + 1] * 3, c = I[3 * i + 2] * 3; for (let k = 0; k < 3; k++) { T[o + k] = V[a + k] * s; T[o + 3 + k] = (V[b + k] - V[a + k]) * s; T[o + 6 + k] = (V[c + k] - V[a + k]) * s; }
      const ux = T[o + 3], uy = T[o + 4], uz = T[o + 5], vx = T[o + 6], vy = T[o + 7], vz = T[o + 8], uu = T[o + 9] = ux * ux + uy * uy + uz * uz, uv = T[o + 10] = ux * vx + uy * vy + uz * vz, vv = T[o + 11] = vx * vx + vy * vy + vz * vz;
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l; T[o + 12] = x; T[o + 13] = y; T[o + 14] = z;
      const ww = uu - 2 * uv + vv, A = [aci(uv, uu, vv), aci(uu - uv, uu, ww), aci(vv - uv, vv, ww)]; for (const [j, q] of [[a, 0], [b, 1], [c, 2]]) { N[j] += x * A[q]; N[j + 1] += y * A[q]; N[j + 2] += z * A[q]; }
      for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = ka(p, q), e = kn.get(k); if (e) { e[0] += x; e[1] += y; e[2] += z; } else kn.set(k, [x, y, z]); }
    }
    for (let i = 0; i < n; i++) { const o = i * TB + 15, a = I[3 * i] * 3, b = I[3 * i + 1] * 3, c = I[3 * i + 2] * 3; T.set(kn.get(ka(a, b)), o); T.set(kn.get(ka(b, c)), o + 3); T.set(kn.get(ka(c, a)), o + 6); T.set(N.subarray(a, a + 3), o + 9); T.set(N.subarray(b, b + 3), o + 12); T.set(N.subarray(c, c + 3), o + 15); }
    // Kabuklarin kutulari ve her kabuk icin kutu agaci (yaprakta en cok 6 ucgen)
    const U = this.U = new Float64Array(n * 6); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const p = T[i * TB + k], q = p + T[i * TB + 3 + k], r = p + T[i * TB + 6 + k]; U[6 * i + k] = min(p, q, r); U[6 * i + 3 + k] = max(p, q, r); }
    this.O = Uint32Array.from({ length: n }, (_, i) => i); const B = [], D = []; // D: yaprakta [ilk, son], dalda [-1 - sol, sag]
    const kur = (a, z) => {
      const id = D.length / 2, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; D.push(a, z); B.push(0, 0, 0, 0, 0, 0); for (let i = a; i < z; i++) { const o = this.O[i] * 6; for (let k = 0; k < 3; k++) { b[k] = min(b[k], U[o + k]); b[k + 3] = max(b[k + 3], U[o + 3 + k]); } }
      for (let k = 0; k < 6; k++) B[6 * id + k] = b[k]; if (z - a <= 6) return id; const e = [0, 1, 2].reduce((p, k) => b[k + 3] - b[k] > b[p + 3] - b[p] ? k : p, 0);
      this.O.subarray(a, z).sort((p, q) => U[6 * p + e] + U[6 * p + 3 + e] - U[6 * q + e] - U[6 * q + 3 + e] || p - q); const m = (a + z) >> 1, l = kur(a, m), r = kur(m, z); D[2 * id] = -1 - l; D[2 * id + 1] = r; return id;
    };
    this.kok = Array.from(KP, (_, i) => kur(K[i], K[i + 1])); this.B = Float64Array.from(B); this.D = Int32Array.from(D); this.yigin = new Int32Array(128);
  }
  kutuya(b, x, y, z) { const B = this.B, o = b * 6, p = max(B[o] - x, x - B[o + 3], 0), q = max(B[o + 1] - y, y - B[o + 4], 0), r = max(B[o + 2] - z, z - B[o + 5], 0); return p * p + q * q + r * r; }
  // Bir kabuga isaretli uzaklik; sinirdan (kare) uzaksa 1e9
  kabuk(i, x, y, z, sinir = 1e18) {
    const { T, D, O, yigin: S } = this; let n = 0, d = sinir, w = -1, e = 0, a = 0, b = 0, c = 0; S[n++] = this.kok[i];
    while (n) {
      const k = S[--n]; if (this.kutuya(k, x, y, z) > d) continue;
      if (D[2 * k] >= 0) { for (let j = D[2 * k]; j < D[2 * k + 1]; j++) { const t = O[j], q = ucgen(T, t * TB, x, y, z); if (q < d) { d = q; w = t; e = EN; a = CX; b = CY; c = CZ; } } continue; }
      const l = -1 - D[2 * k], r = D[2 * k + 1]; if (this.kutuya(l, x, y, z) < this.kutuya(r, x, y, z)) { S[n++] = r; S[n++] = l; } else { S[n++] = l; S[n++] = r; }
    }
    if (w < 0) return 1e9; const o = w * TB + 12 + 3 * e; return a * T[o] + b * T[o + 1] + c * T[o + 2] < 0 ? -sqrt(d) : sqrt(d);
  }
  // Kabuklarin birlesimine isaretli uzaklik. haric: sayilmayacak kabuk
  uz(x, y, z, haric = -1) {
    let d = 1e9, ilk = -1, en = 1e18; for (let i = 0; i < this.kok.length; i++) { const k = i === haric ? 1e18 : this.kutuya(this.kok[i], x, y, z); if (k < en) { en = k; ilk = i; } } if (ilk < 0) return d; d = this.kabuk(ilk, x, y, z); // once en yakin kutu: digerleri cabuk elenir
    for (let i = 0; i < this.kok.length; i++) { if (i === haric || i === ilk) continue; const k = this.kutuya(this.kok[i], x, y, z); if (k > 0 && (d < 0 || k >= d * d)) continue; const e = this.kabuk(i, x, y, z, k > 0 ? d * d : 1e18); if (e < d) d = e; } return d;
  }
  // (x,y,z) cevresinde R yaricap icinde ayni sonucu veren kucuk liste (sdf.js nearParts). Kup kup saklanir; tek: yalniz bu cagri icin, tam bu noktada
  yerel(x, y, z, R, tek = false) {
    const B = R * 2, i = floor(x / B), j = floor(y / B), k = floor(z / B), key = ((i + 32768) * 65536 + j + 32768) * 65536 + k + 32768; let H = this.yer.get(R); if (!H) { if (this.yer.size > 6) this.yer.clear(); this.yer.set(R, H = new Map()); } let q = tek ? null : H.get(key); if (q) return q;
    if (!tek) { x = (i + .5) * B; y = (j + .5) * B; z = (k + .5) * B; } const r = tek ? R : R * 2.7321, S = [], L = []; let m = 1e9; // r: kupun herhangi bir yerinden R uzaga kadar
    for (let a = 0; a < this.kok.length; a++) { const u = sqrt(this.kutuya(this.kok[a], x, y, z)); if (u > max(m, 0) + 2 * r) continue; const d = this.kabuk(a, x, y, z); L.push([a, d]); if (d < m) m = d; }
    const { T, D, O, U: UU, yigin: Y } = this; for (const [a, d] of L) {
      if (d > max(m, 0) + 2 * r) continue; const lim = (abs(d) + 2 * r) ** 2 + 1e-9, l = []; let e = 0; Y[e++] = this.kok[a];
      while (e) { const c = Y[--e]; if (this.kutuya(c, x, y, z) > lim) continue; if (D[2 * c] >= 0) { for (let t = D[2 * c]; t < D[2 * c + 1]; t++) { const u = ucgen(T, O[t] * TB, x, y, z); if (u <= lim) l.push([sqrt(u) - 1e-9, O[t] * TB]); } } else { Y[e++] = -1 - D[2 * c]; Y[e++] = D[2 * c + 1]; } }
      l.sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (l.length) S.push([Int32Array.from(l, q => q[1]), this.kok[a], Float64Array.from(l, q => q[0])]); // merkeze yakindan uzaga: aramada erken cikilir
    }
    S.sort((a, b) => a[2][0] - b[2][0]); const mx = x, my = y, mz = z; q = [{ t: 'ag', uz: (x, y, z) => {
      let b = 1e9; const ox = x - mx, oy = y - my, oz = z - mz, u0 = sqrt(ox * ox + oy * oy + oz * oz);
      for (const [l, kok, U] of S) {
        if (b < 1e8) { const u = this.kutuya(kok, x, y, z); if (u > 0 && (b < 0 || u >= b * b)) continue; } let d = 1e18, w = 0, e = 0, A = 0, B = 0, C = 0;
        for (let i = 0; i < l.length; i++) { const a = U[i] - u0; if (a > 0 && a * a >= d) break; const t = l[i], e6 = t / TB * 6, p = max(UU[e6] - x, x - UU[e6 + 3], 0), q = max(UU[e6 + 1] - y, y - UU[e6 + 4], 0), k = max(UU[e6 + 2] - z, z - UU[e6 + 5], 0); if (p * p + q * q + k * k >= d) continue; const v = ucgen(T, t, x, y, z); if (v < d) { d = v; w = l[i]; e = EN; A = CX; B = CY; C = CZ; } }
        const o = w + 12 + 3 * e, s = A * T[o] + B * T[o + 1] + C * T[o + 2] < 0 ? -sqrt(d) : sqrt(d); if (s < b) b = s;
      } return b;
    } }];
    if (tek) return q; if (H.size > 6000) H.clear(); H.set(key, q); return q;
  }
  // Boya: hangi kutuda disaridan gorunen hangi ucgenler var. cel: 0 bos, >= 61440: tek parca (65535 - no), yoksa liste yeri / 4
  tablo(vox, iri = 1) { // iri: listeler adres sinirina sigmazsa daha iri kutuyla yeniden
    if (this.tab) return this.tab; const { T, U, n, G } = this, pad = vox * 1.3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], U[6 * i + k]); hi[k] = max(hi[k], U[6 * i + 3 + k]); }
    for (let k = 0; k < 3; k++) { lo[k] -= pad; hi[k] += pad; }
    const h = iri * max(vox * .8, ((hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2]) / 260000) ** (1 / 3)), N = [0, 1, 2].map(k => ceil((hi[k] - lo[k]) / h + 1e-6)), cells = N[0] * N[1] * N[2], P = new Int32Array(n), H = new Map(), R = (h * .8661 + pad) ** 2;
    for (let i = 0; i < this.KP.length; i++) P.fill(this.KP[i], this.K[i], this.K[i + 1]); this.P = P;
    for (let t = 0; t < n; t++) {
      if (G[t]) continue; const a = [0, 1, 2].map(k => max(0, floor((U[6 * t + k] - pad - lo[k]) / h))), z = [0, 1, 2].map(k => min(N[k] - 1, floor((U[6 * t + 3 + k] + pad - lo[k]) / h)));
      for (let c = a[2]; c <= z[2]; c++) for (let b = a[1]; b <= z[1]; b++) for (let d = a[0]; d <= z[0]; d++) if (ucgen(T, t * TB, lo[0] + (d + .5) * h, lo[1] + (b + .5) * h, lo[2] + (c + .5) * h) <= R) { const o = d + N[0] * (b + N[1] * c), l = H.get(o); if (l) l.push(t); else H.set(o, [t]); }
    }
    const cel = new Uint16Array(cells), L = [0, 0, 0, 0], seen = new Map(); let en = 0;
    for (const [o, l] of H) {
      if (l.every(t => P[t] === P[l[0]])) { cel[o] = 65535 - P[l[0]]; continue; }
      if (l.length > EN_COK) { // sigmayan listede once az ucgenli (kucuk) parcalar kalir
        const say = new Map(); for (const t of l) say.set(P[t], (say.get(P[t]) || 0) + 1); l.sort((a, b) => say.get(P[a]) - say.get(P[b]) || a - b); l.length = EN_COK; l.sort((a, b) => a - b);
      }
      en = max(en, l.length); const key = l.join(); let at = seen.get(key); if (at === undefined) { at = L.length / 4; if (at < 61440) { seen.set(key, at); L.push(l.length, ...l); while (L.length % 4) L.push(0); } } if (at >= 61440) return this.tablo(vox, iri * 1.2); cel[o] = at;
    }
    return this.tab = { lo, h, N, cells, cel, L, en, R1: vox * .7, R2: vox * 1.25 };
  }
  // Noktanin parcasi: normal (a,b,c) boyunca disaridan bakinca gorulen ilk yuz (golgelendiricideki parcaAg ile ayni)
  parcaNo(vox, x, y, z, a, b, c) {
    const { lo, h, N, cel, L, R1, R2 } = this.tablo(vox), i = max(0, min(N[0] - 1, floor((x - lo[0]) / h))), j = max(0, min(N[1] - 1, floor((y - lo[1]) / h))), k = max(0, min(N[2] - 1, floor((z - lo[2]) / h))), v = cel[i + N[0] * (j + N[1] * k)];
    if (!v) return 0; if (v >= 61440) return 65535 - v; const T = this.T, o = v * 4, n = L[o]; let best = -1e9, w = -1;
    for (let e = 1; e <= n; e++) {
      const t = L[o + e], q = t * TB, X = T[q + 12], Y = T[q + 13], Z = T[q + 14], g = X * a + Y * b + Z * c; if (g <= 1e-4) continue;
      const sx = x - T[q], sy = y - T[q + 1], sz = z - T[q + 2], u = -(sx * X + sy * Y + sz * Z) / g; if (u < -R2 || u > R2) continue; const S = u <= R1 ? u : -10 - u; if (S <= best) continue;
      const px = sx + a * u, py = sy + b * u, pz = sz + c * u, d1 = px * T[q + 3] + py * T[q + 4] + pz * T[q + 5], d2 = px * T[q + 6] + py * T[q + 7] + pz * T[q + 8], uu = T[q + 9], uv = T[q + 10], vv = T[q + 11], D = uu * vv - uv * uv, r = (vv * d1 - uv * d2) / D, s = (uu * d2 - uv * d1) / D;
      if (r < -1e-3 || s < -1e-3 || r + s > 1.002) continue; best = S; w = this.P[t];
    }
    return w < 0 ? this.P[L[o + 1]] : w;
  }
}
const EN_COK = 60; // bir kutudaki en cok ucgen (golgelendirici dongusu)

const coz = b => new Model(ac(b));
// Turun parcasi. JSON'a yalniz ad, ozet ve olculer yazilir (pisirme ozeti buradan cikar)
class AgParca {
  constructor(ad, ozet, kutu) { this.t = 'ag'; this.ad = ad; this.ozet = ozet; this.p = [0, 1, 2].map(i => (kutu[i] + kutu[i + 3]) / 2); this.s = [0, 1, 2].map(i => (kutu[i + 3] - kutu[i]) / 2); }
  get model() {
    let m = hazir.get(this.ad); if (m) return m; const al = globalThis.process?.getBuiltinModule; if (!al) throw new Error('model yuklenmedi: ' + this.ad); // tarayicida once modelYukle
    const fs = al('node:fs'), z = al('node:zlib'); m = coz(z.gunzipSync(fs.readFileSync(new URL('../model/' + this.ad + '.bin', import.meta.url)))); hazir.set(this.ad, m); return m;
  }
  uz(x, y, z) { return this.model.uz(x, y, z); }
  yerel(x, y, z, R, tek) { return this.model.yerel(x, y, z, R, tek); }
}
export const agParca = (ad, ozet, kutu) => new AgParca(ad, ozet, kutu);
export const agMi = type => type?.parts[0]?.t === 'ag';
const yolda = new Map();
// Tarayici: turun modeli yoksa indir (sunucuda gerekince kendisi okunur)
export async function modelYukle(type) {
  if (!agMi(type) || globalThis.process?.getBuiltinModule) return; const { ad, ozet } = type.parts[0]; if (hazir.has(ad)) return; let s = yolda.get(ad);
  if (!s) yolda.set(ad, s = (async () => { const r = await fetch(new URL('../model/' + ad + '.bin?' + ozet, import.meta.url)); if (!r.ok) throw new Error('model yok: ' + ad); hazir.set(ad, coz(await cozum(await r.arrayBuffer()))); })().finally(() => yolda.delete(ad))); return s;
}
