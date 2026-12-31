// Uzak modellerin kose renkleri ve ag bicimi (three.js yok; sunucuda pisirmede ve iscide kullanilir).
// Bicim: pos Float32x3, nor Int8x4, col Uint8x4 [r, g, b dogrusal, malzeme numarasi (+128: rgb, ornegin renk secenegiyle carpilir)], ao Uint8, dep Uint8 (255: kesit)
import { partDist } from '../shared/sdf.js';
const { min, max, sqrt, floor, round } = Math;
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
const dogrusal = hex => [lin(hex >> 16 & 255), lin(hex >> 8 & 255), lin(hex & 255)], b8 = v => max(0, min(255, round(v * 255)));
const BARK = new Set(['agac', 'cam', 'kule']);

// Parca listesinden renk: (x,y,z) -> [r, g, b, a] (0..255), sayiya sikistirilmis. Desenleri uzak malzeme (cake.js farMaterial) kendisi ekler
export function boyaci(id, type) {
  if (type.parts[0].t === 'ag') { // Blender modeli: normal boyunca disaridan bakinca gorulen parca
    const M = type.parts[0].model, K = M.parca.map(q => { const V = q.c === 'V', c = V ? [1, 1, 1] : dogrusal(q.c); return (b8(c[0]) << 24 | b8(c[1]) << 16 | b8(c[2]) << 8 | q.m | (V ? 128 : 0)) >>> 0; });
    return Object.assign((x, y, z, a = 0, b = 1, c = 0) => K[M.parcaNo(type.vox, x, y, z, a, b, c)], { renk: K });
  }
  const kati = [], etiket = []; for (const q of type.parts) { if (q.decal) { if (!q.soft) etiket.push(q); } else if (!q.sub) kati.push(q); }
  const renk = q => { const m = q.m === 4 && BARK.has(id) ? 37 : q.m || 0, V = typeof q.c !== 'number', c = V ? [1, 1, 1] : dogrusal(q.c); return (b8(c[0]) << 24 | b8(c[1]) << 16 | b8(c[2]) << 8 | m | (V ? 128 : 0)) >>> 0; };
  const R0 = new Map(); for (const q of [...kati, ...etiket]) R0.set(q, renk(q)); const B = type.vox * 8, R = B * .87, bloklar = new Map();
  const blok = (x, y, z) => { // bu kupte sonucu belirleyebilecek parcalar
    const i = floor(x / B), j = floor(y / B), k = floor(z / B), key = (i + 512) * 1048576 + (j + 512) * 1024 + k + 512; let b = bloklar.get(key); if (b) return b;
    const X = (i + .5) * B, Y = (j + .5) * B, Z = (k + .5) * B, D = kati.map(q => partDist(q, X, Y, Z)), m = D.reduce((a, d) => min(a, d), 1e9); b = [kati.filter((q, e) => D[e] <= m + 2.6 * R), etiket.filter(q => partDist(q, X, Y, Z) < 2 * R)]; bloklar.set(key, b); return b;
  };
  return (x, y, z) => { const [S, E] = blok(x, y, z); let d = 1e9, s = kati[0]; for (const q of S) { const e = partDist(q, x, y, z); if (e < d) { d = e; s = q; } } for (const q of E) if (partDist(q, x, y, z) < 0) s = q; return R0.get(s); };
}
const yon = (P, a, b, c) => { const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = sqrt(x * x + y * y + z * z) || 1; return [x / l, y / l, z / l]; };
// Yuz basina renk: azaltirken renk sinirlari korunur
export function siniflar(m, boya) { // m.vs: kose basina hazir sinif (hamag.js)
  if (m.vs) return Uint32Array.from({ length: m.idx.length / 3 }, (_, f) => m.vs[m.idx[3 * f]]);
  const n = m.idx.length / 3, S = new Uint32Array(n), P = m.pos, I = m.idx; for (let f = 0; f < n; f++) { const a = I[3 * f] * 3, b = I[3 * f + 1] * 3, c = I[3 * f + 2] * 3; S[f] = m.dep && (m.dep[a / 3] > .5) + (m.dep[b / 3] > .5) + (m.dep[c / 3] > .5) > 1 ? 1 : boya((P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3, ...yon(P, a, b, c)); } return S;
}
// Azaltilmis agi uzak bicime cevir: sert kenarlarda normal, renk sinirlarinda renk ayrilir. Sinif 1: kesit
export function uzakAg(m, idx, boya) {
  const P = m.pos, nf = idx.length / 3, N = new Float32Array(nf * 3), A = new Float32Array(nf), vf = new Map(), F = siniflar({ pos: P, dep: m.dep, vs: m.vs, idx }, boya);
  for (let f = 0; f < nf; f++) {
    const a = idx[3 * f] * 3, b = idx[3 * f + 1] * 3, c = idx[3 * f + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = sqrt(x * x + y * y + z * z) || 1; N[3 * f] = x / l; N[3 * f + 1] = y / l; N[3 * f + 2] = z / l; A[f] = l;
    for (let k = 0; k < 3; k++) { const v = idx[3 * f + k], L = vf.get(v); if (L) L.push(f); else vf.set(v, [f]); }
  }
  const pos = [], nor = [], col = [], ao = [], dep = [], I = new Uint32Array(idx.length), at = new Map();
  for (let f = 0; f < nf; f++) for (let k = 0; k < 3; k++) {
    const v = idx[3 * f + k]; let x = 0, y = 0, z = 0; for (const g of vf.get(v)) if (N[3 * f] * N[3 * g] + N[3 * f + 1] * N[3 * g + 1] + N[3 * f + 2] * N[3 * g + 2] > .72) { x += N[3 * g] * A[g]; y += N[3 * g + 1] * A[g]; z += N[3 * g + 2] * A[g]; }
    const l = sqrt(x * x + y * y + z * z) || 1, a = round(x / l * 127), b = round(y / l * 127), c = round(z / l * 127), C = F[f], key = v + ',' + (a >> 4) + ',' + (b >> 4) + ',' + (c >> 4) + ',' + C; let e = at.get(key);
    if (e === undefined) { at.set(key, e = pos.length / 3); pos.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]); nor.push(a, b, c, 0); if (C === 1) col.push(255, 255, 255, 0); else col.push(C >>> 24, C >>> 16 & 255, C >>> 8 & 255, C & 255); ao.push(b8(m.ao[v])); dep.push(C === 1 ? 255 : 0); } I[3 * f + k] = e;
  }
  return { pos: new Float32Array(pos), nor: new Int8Array(nor), col: new Uint8Array(col), ao: new Uint8Array(ao), dep: new Uint8Array(dep), idx: I };
}
// Yaprakli turlerin uzak hali: yapraklarin bir kismi, irilestirilmis dortgenler olarak ayni aga eklenir (iki yuzlu). l: leaves() ciktisi
export function yaprakEkle(u, l, type, adet, buyut) {
  const toplam = l ? l.idx.length / 12 : 0, n = min(adet, toplam); if (!n) return u; const own = type.parts.find(q => q.m === 6)?.c, V = typeof own !== 'number', c0 = V ? [1, 1, 1] : dogrusal(own), P = [...u.pos], nor = [...u.nor], col = [...u.col], ao = [...u.ao], dep = [...u.dep], idx = [...u.idx]; let k = P.length / 3; const L = l.pos;
  for (let q = 0; q < n; q++) {
    const s = l.idx[12 * q] * 3, T = [0, 1, 2, 3, 4, 5].map(e => [L[s + 3 * e], L[s + 3 * e + 1], L[s + 3 * e + 2]]), M = [0, 1, 2].map(a => T.reduce((t, p) => t + p[a], 0) / 6), br = l.col[s] >= 2, ton = [l.col[s], l.col[s + 1], l.col[s + 2]], C = br ? ton.map(v => v - 2) : c0.map((v, a) => v * ton[a]);
    const K = [T[0], T[1].map((v, a) => (v + T[3][a]) / 2), T[5], T[2].map((v, a) => (v + T[4][a]) / 2)].map(p => p.map((v, a) => M[a] + (v - M[a]) * buyut));
    for (const p of K) { P.push(...p); nor.push(round(l.nor[s] * 127), round(l.nor[s + 1] * 127), round(l.nor[s + 2] * 127), 0); col.push(...C.map(b8), 6 | (V && !br ? 128 : 0)); ao.push(225); dep.push(0); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2); k += 4;
  }
  return { pos: new Float32Array(P), nor: new Int8Array(nor), col: new Uint8Array(col), ao: new Uint8Array(ao), dep: new Uint8Array(dep), idx: new Uint32Array(idx) };
}
