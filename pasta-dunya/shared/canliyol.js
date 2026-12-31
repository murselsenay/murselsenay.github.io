// Canliligin hareket hesabi (sunucu + sayfa, three.js yok): yol grafi, seritler, isikli kavsaklara uyan zaman cizelgeleri.
// Butun araclarin yeri sunucu saatinin fonksiyonudur; ag trafigi olmadan herkes ayni sokagi gorur.
// Harita kendine baglanir (kure.js): hatlarin noktalari dikiste surekli tutulur (768'i asabilir), al() ise hep haritadaki yeri verir.
import { sarf, sark } from './kure.js';
const { abs, max, min, sqrt, floor, ceil, round, atan2 } = Math, len = (a, b) => sqrt(a * a + b * b);
export const DEVIR = 24, YESIL = 10; // isik dongusu (sn) ve yesil suresi. Dogu-bati yarim dongu sonra
export const DT = .25;                      // cizelge adimi

// Esit aralikli noktalardan egri. X, Z, Y: Float32Array, adim da metre. Nokta [x, z] ya da [x, z, y]
export class Hat {
  constructor(p, kapali, yuk, da = 1) {
    if (kapali && p.length > 3 && len(sarf(p[0][0] - p.at(-1)[0]), sarf(p[0][1] - p.at(-1)[1])) < .05) p = p.slice(0, -1);
    const q = [p[0].slice()], S = [0]; for (const n of kapali ? [...p.slice(1), p[0]] : p.slice(1)) { const o = q.at(-1), x = sarf(n[0] - o[0]), z = sarf(n[1] - o[1]); q.push([o[0] + x, o[1] + z, n[2]]); S.push(S.at(-1) + len(x, z)); }
    this.boy = S.at(-1); this.n = max(2, round(this.boy / da)); this.da = this.boy / this.n; this.kapali = !!kapali; const X = this.X = new Float32Array(this.n + 1), Z = this.Z = new Float32Array(this.n + 1), Y = this.Y = new Float32Array(this.n + 1);
    for (let i = 0, k = 0; i <= this.n; i++) { const s = min(this.boy, i * this.da); while (k < q.length - 2 && S[k + 1] < s) k++; const a = q[k], b = q[k + 1], t = (s - S[k]) / (S[k + 1] - S[k] || 1); X[i] = a[0] + (b[0] - a[0]) * t; Z[i] = a[1] + (b[1] - a[1]) * t; Y[i] = a[2] !== undefined ? a[2] + (b[2] - a[2]) * t : yuk ? yuk(sark(X[i]), sark(Z[i])) : 0; }
  }
  // o: [x, y, z] doldurulur. duz: acilmis (dikiste surekli) koordinat
  al(s, o) { this.duz(s, o); o[0] = sark(o[0]); o[2] = sark(o[2]); return o; }
  duz(s, o) { if (this.kapali) s -= floor(s / this.boy) * this.boy; else s = max(0, min(this.boy, s)); const u = s / this.da, i = min(this.n - 1, u | 0), t = u - i, X = this.X, Y = this.Y, Z = this.Z; o[0] = X[i] + (X[i + 1] - X[i]) * t; o[1] = Y[i] + (Y[i + 1] - Y[i]) * t; o[2] = Z[i] + (Z[i + 1] - Z[i]) * t; return o; }
  dugum(s) { if (this.kapali) s -= floor(s / this.boy) * this.boy; return max(0, min(this.n, round(s / this.da))); }
  enYakin(x, z) { let m = 1e9, b = 0; for (let i = 0; i < this.n; i++) { const d = len(sarf(this.X[i] - x), sarf(this.Z[i] - z)); if (d < m) { m = d; b = i; } } return b * this.da; }
}

// Yollar + kesisimler -> dugumler ve yonlu kenarlar
export function graf(M) {
  const N = [], E = [], dugum = c => { let i = N.findIndex(q => len(sarf(q.x - c.x), sarf(q.z - c.z)) < 3); if (i < 0) { i = N.length; N.push({ x: c.x, z: c.z, k: [], kent: true, w: 0 }); } return i; }, ust = M.yollar.map(() => []);
  for (const c of M.kesisim) { const i = dugum(c); if (M.yollar[c.a].tip || M.yollar[c.b].tip) N[i].kent = false; N[i].w = max(N[i].w, M.yollar[c.a].w, M.yollar[c.b].w); ust[c.a].push([c.sa, i]); ust[c.b].push([c.sb, i]); }
  M.yollar.forEach((y, no) => { const L = ust[no].sort((a, b) => a[0] - b[0]); for (let k = 0; k < L.length - (y.kapali ? 0 : 1); k++) { const [s0, a] = L[k], [s1, b] = L[(k + 1) % L.length], boy = s1 > s0 ? s1 - s0 : s1 + y.boy - s0; if (boy < 2) continue; const e = { no, a, b, s0, boy, yon: 1 }, f = { no, a: b, b: a, s0: s0 + boy, boy, yon: -1 }; e.ters = f; f.ters = e; E.push(e, f); N[a].k.push(e); N[b].k.push(f); } });
  for (const n of N) n.isik = n.kent && n.k.length > 2; return { N, E };
}
// Durak listesinden kapali tur: her duraktan sonrakine en kisa yol, geri donus (U) yok
export function tur(G, M, ugrak) {
  const D = ugrak.map(([x, z]) => { let b = 0, m = 1e9; G.N.forEach((n, i) => { const d = len(sarf(n.x - x), sarf(n.z - z)); if (d < m) { m = d; b = i; } }); return b; }), yol = [];
  const git = (son, hedef, bas) => { // Dijkstra, durum: son gecilen kenar
    const C = new Map(), once = new Map(), acik = []; for (const e of G.N[bas].k) if (e.ters !== son) { C.set(e, e.boy); acik.push(e); }
    while (acik.length) { let k = 0; for (let i = 1; i < acik.length; i++) if (C.get(acik[i]) < C.get(acik[k])) k = i; const e = acik.splice(k, 1)[0]; if (e.b === hedef) { const r = []; for (let q = e; q; q = once.get(q)) r.unshift(q); return r; } for (const f of G.N[e.b].k) { if (f === e.ters) continue; const c = C.get(e) + f.boy; if (c < (C.get(f) ?? 1e9)) { if (!C.has(f)) acik.push(f); C.set(f, c); once.set(f, e); } } } return null; };
  for (let i = 0; i < D.length; i++) { const a = D[i], b = D[(i + 1) % D.length]; if (a === b) continue; const r = git(yol.at(-1), b, a); if (!r) return null; yol.push(...r); }
  while (yol.length > 1 && yol[0].ters === yol.at(-1)) { yol.pop(); yol.shift(); } return yol;
}
// Iki yer arasi en kisa yol: yonlu kenar dizisi (gorevli araclar icin)
export function yolBul(G, x, z, X, Z) {
  const en = (x, z) => { let b = 0, m = 1e9; G.N.forEach((n, i) => { const d = len(sarf(n.x - x), sarf(n.z - z)); if (d < m && n.k.length) { m = d; b = i; } }); return b; }, bas = en(x, z), son = en(X, Z); if (bas === son) return [];
  const C = new Float64Array(G.N.length).fill(1e9), U = new Array(G.N.length), acik = [bas]; C[bas] = 0;
  while (acik.length) { let k = 0; for (let i = 1; i < acik.length; i++) if (C[acik[i]] < C[acik[k]]) k = i; const n = acik[k]; acik[k] = acik.at(-1); acik.pop(); if (n === son) break; for (const e of G.N[n].k) { const c = C[n] + e.boy; if (c < C[e.b]) { if (C[e.b] === 1e9 || !acik.includes(e.b)) acik.push(e.b); C[e.b] = c; U[e.b] = e; } } }
  if (C[son] === 1e9) return null; const r = []; for (let n = son; n !== bas; n = U[n].a) r.unshift(U[n]); return r;
}
const serit = w => w > 5 ? 1.85 : w < 3 ? .55 : w * .46;
const boyunca = (y, s) => { if (y.kapali) s -= floor(s / y.boy) * y.boy; const p = y.p; let i = 0; for (; i < p.length - 2; i++) { const l = y.l[i]; if (s <= l) break; s -= l; } const a = p[i], b = p[i + 1], l = y.l[i] || 1; const dx = sarf(b[0] - a[0]), dz = sarf(b[1] - a[1]); return [a[0] + dx * s / l, a[1] + dz * s / l, dx / l, dz / l]; };
// Kenar dizisi -> sag seritten giden puruzsuz hat. Kavsaklarda serit cizgileri egriyle baglanir
export function seritHatti(G, M, yol, yuk) {
  for (const y of M.yollar) y.l ||= y.p.slice(1).map((q, i) => len(sarf(q[0] - y.p[i][0]), sarf(q[1] - y.p[i][1])));
  const P = [], dur = [], parca = yol.map((e, k) => { const y = M.yollar[e.no], w = serit(y.w), pay = i => Math.min(e.boy * .42, (G.N[i].w || 4) + 3.2), a = pay(e.a), b = pay(e.b), n = max(2, ceil((e.boy - a - b) / 2.5)), r = []; for (let i = 0; i <= n; i++) { const s = e.s0 + e.yon * (a + (e.boy - a - b) * i / n); let [x, z, u, v] = boyunca(y, s); if (i && i < n || 1) { const q = boyunca(y, s + 1.6), t = boyunca(y, s - 1.6), e0 = sarf(q[0] - t[0]), e1 = sarf(q[1] - t[1]), l = len(e0, e1) || 1; if (y.kapali || s > 1.6 && s < y.boy - 1.6) { u = e0 / l; v = e1 / l; } } u *= e.yon; v *= e.yon; r.push([x - v * w, z + u * w, u, v]); } return r; });
  parca.forEach((r, k) => { for (const q of r) P.push([q[0], q[1]]); const A = r.at(-1), B0 = parca[(k + 1) % parca.length][0], B = [A[0] + sarf(B0[0] - A[0]), A[1] + sarf(B0[1] - A[1]), B0[2], B0[3]], n = G.N[yol[k].b]; dur.push({ i: P.length - 1, n, dik: abs(A[3]) > abs(A[2]), id: yol[k].a + '>' + yol[k].b + ':' + yol[k].no });
    const D = A[2] * B[3] - A[3] * B[2]; let cx = (A[0] + B[0]) / 2, cz = (A[1] + B[1]) / 2; if (abs(D) > .25) { const t = ((B[0] - A[0]) * B[3] - (B[1] - A[1]) * B[2]) / D; cx = A[0] + A[2] * t; cz = A[1] + A[3] * t; } const m = 8; for (let i = 1; i < m; i++) { const t = i / m, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; P.push([A[0] * a + cx * b + B[0] * c, A[1] * a + cz * b + B[1] * c]); } });
  const h = new Hat(P, 1, yuk), S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + len(sarf(P[i][0] - P[i - 1][0]), sarf(P[i][1] - P[i - 1][1]))); h.dur = dur.map(d => ({ s: S[d.i], isik: d.n.isik, dik: d.dik, id: d.id, x: d.n.x, z: d.n.z })); return h;
}
// Isiga uyan hiz cizelgesi. Tur suresi DEVIR'in kati olur; ayni hattaki araclar DEVIR'in katlariyla arkadan gelir, hep ayni isigi gorur.
// dolu: onceki hatlarin yarim saniyelik yerleri, kuyruk: ayni cizgide bekleyen hat sayisi
export function cizelge(h, hiz, dolu, kuyruk) {
  const n = h.n, da = h.da, V = new Float32Array(n + 1), ivme = 2.1, isik = h.dur.filter(d => d.isik).sort((a, b) => a.s - b.s);
  for (let i = 0; i <= n; i++) { const a = (i - 3 + n) % n, b = (i + 3) % n, ax = sarf(h.X[i] - h.X[a]), az = sarf(h.Z[i] - h.Z[a]), bx = sarf(h.X[b] - h.X[i]), bz = sarf(h.Z[b] - h.Z[i]), la = len(ax, az) || 1, lb = len(bx, bz) || 1, k = abs(ax * bz - az * bx) / (la * lb) / ((la + lb) / 2); V[i] = min(hiz, max(2.2, sqrt(2.4 / max(k, 1e-4)))); }
  const vv = new Float32Array(n + 1); let kay = isik.length ? isik[0].s : 0; const at = i => (i + round(kay / da)) % n;
  // i0 -> i1 arasi, uclardaki hizlarla en hizli gidis; noktalara varis sureleri doner
  const gidis = (i0, i1, v0, v1) => { for (let i = i0; i <= i1; i++) vv[i] = V[at(i)]; vv[i0] = min(vv[i0], v0); vv[i1] = min(vv[i1], v1); for (let i = i0 + 1; i <= i1; i++) vv[i] = min(vv[i], sqrt(vv[i - 1] ** 2 + 2 * ivme * da)); for (let i = i1 - 1; i >= i0; i--) vv[i] = min(vv[i], sqrt(vv[i + 1] ** 2 + 2 * ivme * da)); const r = [0]; for (let i = i0 + 1; i <= i1; i++) r.push(r.at(-1) + 2 * da / max(.35, vv[i] + vv[i - 1])); return r; };
  // Bu parcada, t anindan baslayinca baska hatlarla kac noktada cakisir?
  const cakis = (i0, i1, r, t) => { let c = 0; for (let i = i0; i <= i1; i += 2) { const k = at(i), k2 = at(min(n - 1, i + 2)), ux = sarf(h.X[k2] - h.X[k]), uz = sarf(h.Z[k2] - h.Z[k]), l = len(ux, uz) || 1, L = dolu[((floor((t + r[i - i0]) * 2) % (DEVIR * 2)) + DEVIR * 2) % (DEVIR * 2)].get(goz(h.X[k], h.Z[k])); if (L) for (let q = 0; q < L.length; q += 4) { const dx = sarf(L[q] - h.X[k]), dz = sarf(L[q + 1] - h.Z[k]); if (abs(dx) > 11 || abs(dz) > 11) continue; const d = len(dx, dz), yon = (L[q + 2] * ux + L[q + 3] * uz) / l; if (d < (yon > .5 ? 9 : 3.1)) c++; } } return c; };
  const yaz = (tm, bekle, t0, T) => { const kat = max(1, round(T / DEVIR)), sure = kat * DEVIR, k0 = sure / T, S = new Float32Array(sure / DT + 1); let i = 0; for (let k = 0; k < S.length; k++) { const q = k * DT / k0 + t0; while (i < n && tm[i + 1] + bekle[i + 1] < q) i++; const a = tm[i] + bekle[i], b = tm[i + 1]; S[k] = kay + da * (i >= n ? n : q <= a ? i : i + min(1, (q - a) / max(.01, b - a))); } h.sure = sure; h.kat = kat; h.S = S; return h; };
  if (!isik.length) { // isiksiz kir yolu: hic durmadan; baslangic ani, digerleriyle en az cakisan
    const r = gidis(0, n, 99, 99); { const v = min(vv[0], vv[n]); r.splice(0, r.length, ...gidis(0, n, v, v)); } const T = r.at(-1), k = max(1, round(T / DEVIR)) * DEVIR / T, q = r.map(v => v * k); let en = 1e9, t0 = 0; for (let t = 0; t < DEVIR; t += .5) { const c = cakis(0, n, q, t); if (c < en) { en = c; t0 = t; } } yaz(q, new Float32Array(n + 1), 0, T * k); h.t0 = t0; return h; }
  // Ayni cizgide baska hatlar bekliyorsa arkalarina gecer
  const D = isik.map(d => { const id = d.id, q = kuyruk.get(id) || 0; return { i: round((d.s - kay) / da), faz: d.dik ? 0 : DEVIR / 2, id, q }; });
  for (let k = 1; k < D.length; k++) D[k].i = max(D[k - 1].i + 4, D[k].i - round(D[k].q * 8 / da)); if (D[0].q) { const g = min(D[0].q * 8, 20); kay = (kay - g + h.boy) % h.boy; for (let k = 1; k < D.length; k++) D[k].i += round(g / da); }
  for (let k = D.length - 1; k > 0; k--) if (D[k].i > n - 4) D.splice(k, 1); // birbirine cok yakin isiklar: sondakiler atlanir
  const tm = new Float64Array(n + 1), bekle = new Float64Array(n + 1), t0 = D[0].faz; tm[0] = t0; let t = t0, v = 0, durdu = [D[0].id];
  for (let k = 0; k < D.length; k++) {
    const i0 = D[k].i, i1 = k + 1 < D.length ? D[k + 1].i : n, son = D[(k + 1) % D.length], z = f => ((f - son.faz) % DEVIR + DEVIR) % DEVIR; let r = gidis(i0, i1, v, 99), w = 0; const v1 = vv[i1];
    if (v < .1) { let en = 1e9; for (let q = D[k].q * 1.3; q < YESIL - 2; q += .5) { const c = cakis(i0, i1, r, t + q); if (c < en) { en = c; w = q; if (!c) break; } } }
    bekle[i0] += w; t += w; const f = z(t + r.at(-1)), gec = k + 1 < D.length && f < YESIL - .5 && f > .3 && cakis(i0, i1, r, t) < 3;
    if (gec) v = v1; else { r = gidis(i0, i1, v, 0); v = 0; const b = (DEVIR - z(t + r.at(-1))) % DEVIR; if (b > 9) { const g = (r.at(-1) + b - 9) / r.at(-1); r = r.map(q => q * g); } durdu.push(son.id); } // kirmizi uzunsa yavas yavas yaklasir
    for (let i = i0 + 1; i <= i1; i++) tm[i] = t + r[i - i0]; t += r.at(-1); if (!v) { const b = (DEVIR - z(t)) % DEVIR; if (i1 < n) bekle[i1] = b; t += b; }
  }
  for (const id of new Set(durdu)) kuyruk.set(id, (kuyruk.get(id) || 0) + 1); yaz(tm, bekle, t0, t - t0); h.t0 = t0; return h;
}
// yolda()'nin tersi: s'de bulunan arac cizelgenin hangi aninda? (beklemelerde bekleyisin sonu)
export function anda(h, s) { const S = h.S, a = S[0]; s -= floor((s - a) / h.boy) * h.boy; let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s + 1e-3) lo = m; else hi = m; } const d = S[hi] - S[lo]; return h.t0 + (lo + (d > 1e-4 ? max(0, min(1, (s - S[lo]) / d)) : 0)) * DT; }
// t anindaki yol (m). Ayni hattaki j. arac: t + j * DEVIR
export function yolda(h, t) { t -= h.t0; t -= floor(t / h.sure) * h.sure; const u = t / DT, i = min(h.S.length - 2, u | 0); return h.S[i] + (h.S[i + 1] - h.S[i]) * (u - i); }
// dolu: yarim saniyelik dilimler; her dilimde 16 m'lik gozler (her arac dokuz goze birden yazilir)
const GOZ = 16, goz = (x, z) => ((floor(x / GOZ) + 4800) % 96) * 96 + (floor(z / GOZ) + 4800) % 96;
export function doldur(h, dolu) { const o = [0, 0, 0], p = [0, 0, 0]; for (let k = 0; k < DEVIR * 2; k++) for (let j = 0; j < h.kat; j++) { const s = yolda(h, k / 2 + j * DEVIR); h.al(s, o); h.al(s + 1, p); const dx = sarf(p[0] - o[0]), dz = sarf(p[2] - o[2]), l = len(dx, dz) || 1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const g = goz(o[0] + a * GOZ, o[2] + b * GOZ), L = dolu[k].get(g); if (L) L.push(o[0], o[2], dx / l, dz / l); else dolu[k].set(g, [o[0], o[2], dx / l, dz / l]); } } }

// Trafik: M.turlar -> hatlar. arac: [{h, j, t}] hat, sira, tur adi
export function trafik(M, yuk, kalabalik = 1) {
  const G = graf(M), dolu = Array.from({ length: DEVIR * 2 }, () => new Map()), kuyruk = new Map(), hatlar = [], araclar = [];
  M.turlar.forEach((q, no) => { const y = tur(G, M, q.ugrak); if (!y?.length) return; const h = cizelge(seritHatti(G, M, y, yuk), q.hiz || 8.5, dolu, kuyruk); h.no = no; doldur(h, dolu); hatlar.push(h); const n = max(1, min(h.kat, round((q.n || 3) * kalabalik))); for (let i = 0; i < n; i++) araclar.push({ h, j: floor(i * h.kat / n), t: q.arac[i % q.arac.length], no: araclar.length }); });
  return { G, hatlar, araclar, dolu };
}
// Istasyonda duran tren: s(t)
export function trenCizelgesi(h, durak, hiz, sure) { // sure: tam tur (sn); durak: duracagi yer (m)
  const DUR = 16, iv = .55, n = sure / DT, S = new Float32Array(n + 1), T = sure - DUR; let v = hiz; for (let k = 0; k < 40; k++) v = min(16, h.boy / (T - v / iv)); const tr = v / iv, sr = v * v / iv / 2; for (let k = 0; k <= n; k++) { const t = k * DT - DUR; S[k] = durak + (t <= 0 ? 0 : t < tr ? iv * t * t / 2 : t < T - tr ? sr + v * (t - tr) : h.boy - iv * max(0, T - t) ** 2 / 2); } h.S = S; h.sure = sure; h.t0 = 0; return h;
}
