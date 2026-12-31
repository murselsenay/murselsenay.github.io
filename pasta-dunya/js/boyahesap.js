// Boya tablosunun hesabi (three.js'siz: hem boyaci.js iscisinde hem ana dongude calisir). Gorevi icin boya.js'e bak
import { partDist } from '../shared/sdf.js';
import { TB } from '../shared/model.js';

const TIP = { sph: 0, ell: 1, box: 2, cyl: 3, cone: 4, tri: 5, gab: 6, sim: 7, kap: 8, kama: 9, pol: 10 }, EKS = { x: 0, y: 1, z: 2 };
const BARK = new Set(['agac', 'cam', 'kule']), { abs, max, min, ceil, floor, sqrt, cos, sin } = Math;
const W = 8; // parca basina doku noktasi

// Parcanin kendi eksenlerindeki yari olculeri
function yari(q) {
  const s = q.s; let e = q.t === 'sph' ? [s, s, s] : q.t === 'cyl' ? [s[0], s[1], s[0]] : q.t === 'cone' ? [max(s[0], s[1]), s[2], max(s[0], s[1])] : q.t === 'sim' ? [s[0] + s[1], s[1], s[0] + s[1]]
    : q.t === 'pol' ? [q.b[0], q.b[1], s[0] + abs(s[9] || 0) * q.b[0] * q.b[0]] : q.t === 'kama' ? [max(s[0], s[3]) + abs(s[5] || 0), s[1], max(s[2], s[4])] : q.t === 'kap' ? [0, 1, 2].map(a => abs(q.p2[a] - q.p[a]) + max(s[0], s[1])) : s.slice(0, 3); return e;
}
function kutu(parts) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const q of parts) {
    if (q.decal || q.sub) continue; let e = yari(q); if (q.d === 'x') e = [e[1], e[0], e[2]]; if (q.d === 'z') e = [e[0], e[2], e[1]]; if (q.rep) e = e.map((v, a) => v + abs(q.rep[a]) * (q.lim[a] || 0));
    if (q.rot) { const c = abs(cos(q.rot[1])), s = abs(sin(q.rot[1])), [x, y, z] = e; e = q.rot[0] === 'x' ? [x, c * y + s * z, s * y + c * z] : q.rot[0] === 'y' ? [c * x + s * z, y, s * x + c * z] : [c * x + s * y, s * x + c * y, z]; }
    for (let a = 0; a < 3; a++) { lo[a] = min(lo[a], q.p[a] - e[a]); hi[a] = max(hi[a], q.p[a] + e[a]); if (q.mx && a === 0 || q.mz && a === 2) lo[a] = min(lo[a], -q.p[a] - e[a]); }
  }
  return [lo, hi];
}
// l: aday parcalar; (x,y,z) merkezli r yaricapli kurede yuzeyi boyayabilecek olanlari o dizisine yazar
const D = new Float64Array(512);
function sec(parts, l, x, y, z, r, tol, line) {
  let lo = 1e9, hi = 1e9, m = 1e9, sub = false;
  for (const i of l) {
    const q = parts[i], e = D[i] = partDist(q, x, y, z), R = q.t === 'ell' ? r * 1.6 : r; if (q.decal) continue;
    if (q.sub) { lo = max(lo, -(e + R)); hi = max(hi, -(e - R)); if (e < R + tol) sub = true; } else { lo = min(lo, e - R); hi = min(hi, e + R); m = min(m, e + R); }
  }
  if (lo > tol || hi < -tol * 1.5) return null; const o = [];
  for (const i of l) { const q = parts[i], e = D[i], R = q.t === 'ell' ? r * 1.6 : r; if (q.decal ? e - R <= line * 2 + .015 : q.sub ? e - R <= tol : e - R <= tol && (sub || e - R <= m + line * 3 + .01)) o.push(i); }
  return o;
}
const dog = v => v < .04045 ? v * .0773993808 : Math.pow(v * .9478672986 + .0521327014, 2.4), lin = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => dog(v / 255));
// Blender modeli: uPar once parcalar (ayni duzen: 0 bayrak, 2 eksen, 5 renk + malzeme), sonra ucgenler (3 nokta: v0 + parca no, e1, e2). uDim.w eksi: golgelendirici parcaAg yolunu secer
function hesapAg(type) {
  const M = type.parts[0].model, { lo, h, N, cells, cel, L } = M.tablo(type.vox), n = M.parca.length, say = new Map(); for (let i = 4; i < L.length;) { const k = L[i]; for (let e = 1; e <= k; e++) if (!say.has(L[i + e])) say.set(L[i + e], say.size); i += ceil((k + 1) / 4) * 4; }
  const P = new Float32Array(W * 4 * (n + ceil(say.size * 3 / W))); M.parca.forEach((q, i) => { const o = i * W * 4; P[o + 3] = q.c === 'V' ? 1024 : 0; P[o + 11] = q.eks; P.set([...(q.c === 'V' ? [1, 1, 1] : lin(q.c)), q.m], o + 20); });
  for (const [t, i] of say) { const o = n * W * 4 + i * 12, q = t * TB; P.set([M.T[q], M.T[q + 1], M.T[q + 2], M.P[t]], o); P.set(M.T.subarray(q + 3, q + 6), o + 4); P.set(M.T.subarray(q + 6, q + 9), o + 8); }
  const w = 512, tex = new Uint16Array(w * ceil((cells + L.length) / w)); tex.set(cel); for (let i = 4; i < L.length;) { const k = L[i]; tex[cells + i] = k; for (let e = 1; e <= k; e++) tex[cells + i + e] = say.get(L[i + e]); i += ceil((k + 1) / 4) * 4; }
  return { tex, P, lo, N, h, cells: -cells, line: min(type.line ?? .012, .03), k: type.vox, sat: n }; // sat: ucgenlerin basladigi satir
}
export function hesap(id, type) {
  if (type.parts[0].t === 'ag') return hesapAg(type);
  const all = type.parts, parts = [...all.filter(q => !q.decal), ...all.filter(q => q.decal)], n = parts.length, line = min(type.line ?? .01, .02), k = type.k || 0, edges = parts.reduce((a, q) => a + (q.e ? ceil((q.e.length / 4 + 1) / W) : 0), 0);
  const P = new Float32Array(W * 4 * (n + edges)); let er = n;
  parts.forEach((q, i) => {
    const o = i * W * 4, s = [q.s].flat(), t = TIP[q.t] ?? 2, e = yari(q), m = q.m === 4 && BARK.has(id) ? 37 : q.m || 0, ax = e[0] >= e[1] && e[0] >= e[2] ? 0 : e[1] >= e[2] ? 1 : 2;
    P.set([q.p[0], q.p[1], q.p[2], (q.mx ? 1 : 0) | (q.mz ? 2 : 0) | (q.rot ? 4 : 0) | (q.rep ? 8 : 0) | (q.d === 'x' ? 16 : q.d === 'z' ? 32 : 0) | (q.sub ? 64 : 0) | (q.hard || !k ? 128 : 0) | (q.soft ? 256 : 0) | (q.decal ? 512 : 0) | (q.c === 'V' ? 1024 : q.c === 'S' ? 2048 : 0) | t << 12], o);
    P.set([s[0], s[1] ?? 0, s[2] ?? 0, q.r || 0], o + 4); if (q.rot) P.set([EKS[q.rot[0]], cos(q.rot[1]), sin(q.rot[1]), ax], o + 8); else P[o + 11] = ax;
    if (q.rep) { P.set(q.rep, o + 12); P.set(q.lim, o + 16); } P.set([...(typeof q.c === 'number' ? lin(q.c) : [1, 1, 1]), m], o + 20);
    if (q.t === 'kap') P.set([q.p2[0] - q.p[0], q.p2[1] - q.p[1], q.p2[2] - q.p[2]], o + 24); else P.set([s[3] ?? 0, s[4] ?? 0, s[5] ?? 0], o + 24);
    if (q.e) { P.set([q.b[0], q.b[1], q.e.length / 4, er], o + 28); P.set([...q.e, ...[6, 7, 8, 9].map(j => s[j] || 0)], er * W * 4); er += ceil((q.e.length / 4 + 1) / W); /* son nokta: pol'un s[6..9] egrileri */ }
  });
  // Kutular: once 4'luk bloklar, sonra yalniz yuzeye degen bloklarin ici
  const [lo, hi] = kutu(parts), pad = k * .3 + (type.vox || .02) * .7, big = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) + 2 * pad, h = max(big / 44, .02), N = [0, 1, 2].map(a => { lo[a] -= pad; return 4 * ceil((hi[a] + pad - lo[a]) / h / 4 + 1e-6); }), cells = N[0] * N[1] * N[2];
  const cel = new Uint16Array(cells), L = [0], seen = new Map(), whole = parts.map((_, i) => i), r = h * sqrt(3) / 2, tol = pad + line, B = N.map(v => v / 4);
  for (let c = 0; c < B[2]; c++) for (let b = 0; b < B[1]; b++) for (let a = 0; a < B[0]; a++) {
    const l = sec(parts, whole, lo[0] + (4 * a + 2) * h, lo[1] + (4 * b + 2) * h, lo[2] + (4 * c + 2) * h, r * 4, tol, line); if (!l?.length) continue;
    for (let z = 0; z < 4; z++) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const X = 4 * a + x, Y = 4 * b + y, Z = 4 * c + z, o = sec(parts, l, lo[0] + (X + .5) * h, lo[1] + (Y + .5) * h, lo[2] + (Z + .5) * h, r, tol, line); if (!o?.length) continue; const key = o.join(); let at = seen.get(key);
      if (at === undefined) { at = L.length; seen.set(key, at); let s = 0; for (const i of o) if (!parts[i].decal) s++; L.push(s | o.length - s << 8, ...o); } cel[X + N[0] * (Y + N[1] * Z)] = at;
    }
  }
  const w = 512, tex = new Uint16Array(w * ceil((cells + L.length) / w)); tex.set(cel); tex.set(L, cells);
  return { tex, P, lo, N, h, cells, line, k };
}
