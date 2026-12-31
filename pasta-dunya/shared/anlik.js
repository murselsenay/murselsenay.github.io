// Anlik goruntu: dunyanin su anki hali, ikili ve sikistirmaya elverisli. Yalniz ilk halden farklar yazilir.
//   yaz(dunya) -> Uint8Array      oku(dunya, bayt): YENI KURULMUS (ya da reset edilmis) dunyayi o ana getirir
// Geri yuklenen dunya, hic kaydedilmemis olanla BIT BIT ayni devam eder (test/anlik.test.js).
import { Grid, put } from './sdf.js';
import { ISLAND, proto } from './world.js';
import { OY, KARO, KW, CK, TAM, K16, sar, bittiMi } from './zemin.js';
import { BOY, YARI } from './kure.js';

const SURUM = 2, { min, round, fround } = Math;
// Alti ayri akis: benzer sayilar yan yana durunca cok daha iyi sikisir
class Akis {
  constructor(n = 4096) { this.b = new Uint8Array(n); this.n = 0; }
  yer(k) { if (this.n + k > this.b.length) { const b = new Uint8Array(Math.max(this.b.length * 2, this.n + k)); b.set(this.b.subarray(0, this.n)); this.b = b; } }
  u8(v) { if (this.n === this.b.length) this.yer(1); this.b[this.n++] = v; }
  v(x) { while (x > 127) { this.u8(x & 127 | 128); x = Math.floor(x / 128); } this.u8(x); } // degisken uzunlukta, isaretsiz
  z(x) { this.v(x < 0 ? -2 * x - 1 : 2 * x); }
}
class Yazar {
  constructor() { this.c = new Akis(); this.q = new Akis(1 << 16); this.i = new Akis(1 << 16); this.f = []; this.d = []; this.fn = 0; }
  f32(x) { this.d32 ||= new Float32Array(1 << 14); if (this.fn === this.d32.length) { const a = new Float32Array(this.fn * 2); a.set(this.d32); this.d32 = a; } this.d32[this.fn++] = x; }
  f64(...L) { for (const x of L) this.d.push(x); }
  bitir() {
    const f = new Uint8Array((this.d32 || new Float32Array()).buffer, 0, this.fn * 4), F = new Uint8Array(f.length), n = this.fn; for (let e = 0; e < n; e++) { F[e] = f[4 * e]; F[n + e] = f[4 * e + 1]; F[2 * n + e] = f[4 * e + 2]; F[3 * n + e] = f[4 * e + 3]; } // bayt duzlemleri
    const D = new Uint8Array(Float64Array.from(this.d).buffer), P = [D, this.c.b.subarray(0, this.c.n), this.q.b.subarray(0, this.q.n), this.i.b.subarray(0, this.i.n), F], out = new Uint8Array(32 + P.reduce((s, p) => s + p.length, 0)), H = new DataView(out.buffer);
    H.setUint32(0, 0x36545350, true); H.setUint32(4, SURUM, true); let e = 32; P.forEach((p, i) => { H.setUint32(8 + 4 * i, p.length, true); out.set(p, e); e += p.length; }); return out;
  }
}
class Okur {
  constructor(b) {
    b = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); // node Buffer.slice kopyalamaz
    const H = new DataView(b.buffer, b.byteOffset, b.byteLength); if (H.getUint32(0, true) !== 0x36545350 || H.getUint32(4, true) !== SURUM) throw new Error('anlik goruntu taninmadi');
    let e = 32; const P = [0, 1, 2, 3, 4].map(i => { const n = H.getUint32(8 + 4 * i, true), p = b.slice(e, e + n); e += n; return p; }); if (e !== b.length) throw new Error('anlik goruntu eksik');
    this.d = new Float64Array(P[0].buffer); this.c = P[1]; this.q = P[2]; this.i = P[3]; const n = P[4].length / 4, f = new Uint8Array(P[4].length), F = P[4]; for (let k = 0; k < n; k++) { f[4 * k] = F[k]; f[4 * k + 1] = F[n + k]; f[4 * k + 2] = F[2 * n + k]; f[4 * k + 3] = F[3 * n + k]; } this.f = new Float32Array(f.buffer);
    this.dn = this.cn = this.qn = this.in = this.fn = 0;
  }
  v() { let x = 0, k = 1, b; do { b = this.c[this.cn++]; x += (b & 127) * k; k *= 128; } while (b > 127); return x; }
  z() { const x = this.v(); return x & 1 ? -(x + 1) / 2 : x / 2; }
  qz() { let x = 0, k = 1, b; do { b = this.q[this.qn++]; x += (b & 127) * k; k *= 128; } while (b > 127); return x & 1 ? -(x + 1) / 2 : x / 2; }
  f64() { return this.d[this.dn++]; }
}

// --- Kaba degerler: ilk haliyle karsilastirilip kosular halinde yazilir. 0 ayni, 1 hava (h), 2 yuvarlanmis (h/128'in kati), 3 ham
const tur = (v, b, h, x) => v === b ? 0 : v === fround(h) ? 1 : x > -4096 && x < 4096 && Object.is(fround(x * h / 128), v) && !Object.is(x, -0) ? 2 : 3;
class Kosu {
  constructor(w, h) { this.w = w; this.h = h; this.qz = 128 / h; this.t = -1; this.n = 0; this.p = 0; }
  koy(v, b) { const x = round(v * this.qz), t = tur(v, b, this.h, x); if (t !== this.t) { this.kapat(); this.t = t; } this.n++; if (t === 2) { this.w.q.z(x - this.p); this.p = x; } else if (t === 3) this.w.f32(v); }
  toplu(t, m) { if (t !== this.t) { this.kapat(); this.t = t; } this.n += m; }
  kapat() { if (this.n) this.w.c.v(this.n * 4 + this.t); this.n = 0; }
}
// n deger okur; ayar(sira, deger) yalniz degisenler icin cagrilir
function kosular(r, n, h, S, ayar) { let e = 0; while (e < n) { const c = r.v(), t = c & 3, m = Math.floor(c / 4); if (t === 0) e += m; else for (let i = 0; i < m; i++, e++) ayar(e, t === 1 ? h : t === 2 ? fround((S.p += r.qz()) * h / 128) : r.f[r.fn++]); } if (e !== n) throw new Error('anlik goruntu bozuk'); }
// Zemin karosunun kodlari (metre * 8192): ayni yontem, 2 = 64'un kati (h/128), 3 = ham kod
function karoYaz(w, d, b) { let t = -1, n = 0, p = 0; for (let e = 0; e < CK; e++) { const v = d[e], q = v === b(e) ? 0 : v === TAM ? 1 : v % 64 === 0 ? 2 : 3; if (q !== t) { if (n) w.c.v(n * 4 + t); t = q; n = 0; } n++; if (q > 1) { const x = q === 2 ? v / 64 : v; w.q.z(x - p); p = q === 2 ? x : p; } } w.c.v(n * 4 + t); }
function karoOku(r, d) { let e = 0, p = 0; while (e < CK) { const c = r.v(), t = c & 3, m = Math.floor(c / 4); if (t) for (let i = 0; i < m; i++) d[e + i] = t === 1 ? TAM : t === 2 ? (p += r.qz()) * 64 : p + r.qz(); e += m; } if (e !== CK) throw new Error('anlik goruntu bozuk'); }
const ilkSutun = (T, e) => { const I = e % KW * KARO, K = (e / KW | 0) * KARO; return s => T.ilkKod(I + s % KARO, s / (KARO * KARO) | 0, K + (s / KARO | 0) % KARO); };
// 0/1 dizisi: sirayla kosu boylari
function bitler(w, n, al) { let son = 0, k = 0; for (let e = 0; e < n; e++) { const b = al(e) ? 1 : 0; if (b !== son) { w.c.v(k); k = 0; son = b; } k++; } w.c.v(k); }
function bitOku(r, n, ayar) { let e = 0, b = 0; while (e < n) { const m = r.v(); if (b) for (let i = 0; i < m; i++) ayar(e + i); e += m; b ^= 1; } }
const LOG = [0, 0, 1, 0, 2, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 4];
function inceYaz(w, g) {
  const L = [...g.fine?.keys() || []].sort((a, b) => a - b); w.c.v(L.length); let son = 0;
  for (const o of L) { const q = g.fine.get(o); w.c.v(o - son); son = o; w.c.u8(LOG[q.n] * 2 + (q.k === 1 ? 0 : 1)); const d = q.d; if (q.k === 1) for (let e = 0; e < d.length; e++) w.f32(d[e]); else { w.i.yer(d.length); const B = w.i.b; let p = 0, k = w.i.n; for (let e = 0; e < d.length; e++) { B[k++] = d[e] - p; p = d[e]; } w.i.n = k; } }
}
function inceOku(r, g) {
  const m = r.v(); let o = 0;
  for (let i = 0; i < m; i++) { o += r.v(); const c = r.c[r.cn++], n = 1 << (c >> 1), l = (n + 1) ** 3; let d, k = 1; if (c & 1) { d = new Int8Array(l); k = g.h / n / 50; let p = 0; for (let e = 0; e < l; e++) d[e] = p = p + r.i[r.in++] << 24 >> 24; } else { d = r.f.slice(r.fn, r.fn + l); r.fn += l; } put(g, o, { n, d, k }); }
}
// Nesne izgarasinin dayanagi: turun (ya da kopan parcanin) ilk hali
function dayanak(g, b) { const i = round((g.ox - b.ox) / g.h), j = round((g.oy - b.oy) / g.h), k = round((g.oz - b.oz) / g.h); return (x, y, z) => { x += i; y += j; z += k; return x < 0 || y < 0 || z < 0 || x >= b.nx || y >= b.ny || z >= b.nz ? g.h : b.d[x + b.nx * (y + b.ny * z)]; }; }
const ilkHal = (W, g) => { const T = W.terrain, i = round(g.ox + YARI), j = round(g.oy - OY), k = round(g.oz + YARI); return (x, y, z) => T.ilkKod(i + x, j + y, k + z) * K16; };
const adYaz = (w, o) => { const t = new TextEncoder().encode(o.t); w.c.v(t.length); for (const c of t) w.c.u8(c); w.c.v(o.v); }, adOku = (r, n) => { const t = new TextDecoder().decode(r.c.subarray(r.cn, r.cn + n)); r.cn += n; return [t, r.v()]; };
function izgaraYaz(w, g, b) { const s = new Kosu(w, g.h), { d } = g; for (let k = 0, e = 0; k < g.nz; k++) for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++, e++) s.koy(d[e], b(i, j, k)); s.kapat(); }
function izgaraOku(r, g, b) { let e = 0; for (let k = 0; k < g.nz; k++) for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++, e++) g.d[e] = b(i, j, k); kosular(r, e, g.h, { p: 0 }, (o, v) => { g.d[o] = v; }); }
const olcu = (w, g) => { w.c.v(g.nx); w.c.v(g.ny); w.c.v(g.nz); w.f64(g.ox, g.oy, g.oz); }, olcuOku = (r, h) => { const a = r.v(), b = r.v(), c = r.v(); return new Grid(a, b, c, r.f64(), r.f64(), r.f64(), h); };

export function yaz(W) {
  const w = new Yazar(), T = W.terrain; w.f64(W.eaten);
  // Zemin: acilmis karolar. bayrak 1: tamamen bitmis, 2: butun hucreleri kesik
  const karolar = []; T.karo.forEach((q, i) => { if (q) karolar.push(i); }); w.c.v(karolar.length);
  for (const e of karolar) { const q = T.karo[e], b = (bittiMi(q) ? 1 : 0) | (q.f.every(v => v === 1) ? 2 : 0); w.c.v(e); w.c.u8(b); if (!(b & 1)) karoYaz(w, q.d, ilkSutun(T, e)); if (!(b & 2)) bitler(w, CK, s => q.f[s] & 1); inceYaz(w, q); }
  // Nesneler. Kopan pasta parcalarinin ilk halleri paylasilir (src)
  const say = W.objects.length, srcs = new Map(); w.c.v(say); w.c.v(W.list.length); const bak = []; let son = 0;
  for (let id = 0; id < say; id++) { const o = W.objects[id]; if (!o || o.gone || o.own || o.free || id >= W.list.length) bak.push(id); else if (!o.root) bak.push(id); } w.c.v(bak.length);
  for (const id of bak) {
    const o = W.objects[id]; w.c.v(id - son); son = id; if (!o || o.gone) { w.c.u8(0); continue; }
    w.c.u8(1 | (o.own ? 2 : 0) | (o.root ? 4 : 0) | (o.free ? 8 : 0)); w.f64(o.x, o.y, o.z, ...o.q); if (!o.own) { if (id >= W.list.length) adYaz(w, o); continue; } // sonradan dogan arac: turu de yazilir
    const g = o.grid, yer = o.from === undefined && o.t !== 'zemin'; w.c.v(o.from === undefined ? 0 : o.from + 1); w.f64(o.left, o.vol); olcu(w, g); w.c.u8(o.t === 'zemin' ? 1 : 0);
    // Golgede izgara kapaliysa acilmadan yazilir (kapali.js); baytlar aynidir
    let kes; const kap = (g, b) => W.kapa?.yaz(g, new Kosu(w, g.h), k => { kes = k; }) || izgaraYaz(w, g, b());
    if (o.t === 'zemin') { let n = srcs.get(g.src.grid); const q = g.src.grid; if (n === undefined) { w.c.v(srcs.size); srcs.set(q, srcs.size); olcu(w, q); izgaraYaz(w, q, ilkHal(W, q)); } else w.c.v(n); kap(g, () => dayanak(g, q)); }
    else { if (!yer || id >= W.list.length) adYaz(w, o); else w.c.v(0); kap(g, () => dayanak(g, o.p.grid)); }
    if (kes !== undefined) { w.c.u8(kes ? 1 : 0); if (kes) for (const m of kes) w.c.v(m); } else { const { cut } = g; w.c.u8(cut ? 1 : 0); if (cut) bitler(w, cut.length, q => cut[q]); } inceYaz(w, g);
  }
  return w.bitir();
}
export function oku(W, bayt) {
  const r = new Okur(bayt), T = W.terrain; W.eaten = r.f64();
  for (let m = r.v(); m > 0; m--) {
    const e = r.v(), b = r.c[r.cn++]; if (b & 1) T.karoKoy(e, null); const q = T.ac(e); if (!(b & 1)) { karoOku(r, q.d); T.say(q); }
    if (b & 2) q.f = new Uint8Array(CK).fill(1); else { q.f = new Uint8Array(CK); bitOku(r, CK, s => { q.f[s] = 1; }); } const G = { h: 1, d: q.d }; inceOku(r, G); for (const [s, c] of G.fine || []) { q.fine.set(s, c); q.f[s] |= c.n; } T.bitir(q);
  }
  const say = r.v(), srcs = []; if (r.v() !== W.list.length) throw new Error('anlik goruntu baska bir haritadan'); let id = 0;
  for (let m = r.v(); m > 0; m--) {
    id += r.v(); const c = r.c[r.cn++]; let o = W.objects[id]; if (!c) { if (o) W.remove(o); else W.objects[id] = { id, gone: true, own: false, free: false, left: 0, keys: [] }; continue; }
    const P = [0, 1, 2, 3, 4, 5, 6].map(() => r.f64()), q = P.slice(3); if (c & 2) {
      const from = r.v(), left = r.f64(), vol = r.f64(), a = r.v(), b = r.v(), e = r.v(), O = [r.f64(), r.f64(), r.f64()]; let g, t = 'zemin', v = 0, p = ISLAND;
      if (r.c[r.cn++]) { const n = r.v(); if (n === srcs.length) { const s = olcuOku(r, 1); izgaraOku(r, s, ilkHal(W, s)); srcs.push(s); } g = new Grid(a, b, e, ...O, 1); izgaraOku(r, g, dayanak(g, srcs[n])); g.src = { grid: srcs[n] }; }
      else { const n = r.v(); if (n) [t, v] = adOku(r, n); else { t = o.t; v = o.v; } p = proto(t); g = new Grid(a, b, e, ...O, p.grid.h); izgaraOku(r, g, dayanak(g, p.grid)); g.src = p.grid.src; }
      if (r.c[r.cn++]) { g.cut = new Uint8Array(g.d.length); bitOku(r, g.cut.length, k => { g.cut[k] = 1; }); } inceOku(r, g);
      if (o) { W.unhash(o); } o = W.add({ id, t, v, p, x: P[0], y: P[1], z: P[2], q, grid: g, own: true, left, vol, root: !!(c & 4), free: !!(c & 8), ...(from ? { from: from - 1 } : {}) }); W.kapa?.(o);
    } else { if (id >= W.list.length) { const [t, v] = adOku(r, r.v()); o = W.dogur({ id, t, v, x: P[0], y: P[1], z: P[2], q }).born[0]; } o.root = !!(c & 4); o.free = !!(c & 8); W.pose(o, P[0], P[1], P[2], q); }
  }
  if (W.objects.length < say) W.objects.length = say; return W;
}
