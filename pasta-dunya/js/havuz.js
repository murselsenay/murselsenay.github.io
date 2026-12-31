// Havuz: ayni malzemeyi kullanan cok sayida farkli ag tek cizim cagrisinda (WEBGL_multi_draw). three'nin BatchedMesh tesisatini kullanir
// ama yer yonetimi kendinde: ag eklemek/silmek yalniz kendi baytlarini ekran kartina yollar, hicbir zaman butun tamponu tasimaz (dolarsa buyur).
import * as THREE from 'three';
export { gorus } from './kuregor.js'; // kesik piramit (bukulmus yere bakar)
const { max, min, ceil, sqrt } = Math;

// Bos yer listesi: [baslangic, uzunluk], sirali
class Yer {
  constructor(n) { this.n = n; this.bos = [[0, n]]; }
  al(k) { const L = this.bos; for (let i = 0; i < L.length; i++) { const b = L[i]; if (b[1] < k) continue; const a = b[0]; b[0] += k; b[1] -= k; if (!b[1]) L.splice(i, 1); return a; } return -1; }
  ver(a, k) { if (!k) return; const L = this.bos; let lo = 0, hi = L.length; while (lo < hi) { const m = lo + hi >> 1; if (L[m][0] < a) lo = m + 1; else hi = m; } const p = L[lo - 1], q = L[lo]; if (p && p[0] + p[1] === a) { p[1] += k; if (q && a + k === q[0]) { p[1] += q[1]; L.splice(lo, 1); } } else if (q && a + k === q[0]) { q[0] = a; q[1] += k; } else L.splice(lo, 0, [a, k]); }
  buyut(n) { this.ver(this.n, n - this.n); this.n = n; }
}
const tex = (d, W, f, t) => { const q = new THREE.DataTexture(d, W, W, f, t); q.needsUpdate = true; return q; };
const TIP = { f: Float32Array, b: Uint8Array, s: Int8Array, h: Int16Array };
export class Havuz extends THREE.Mesh {
  // alan: {ad: [tip, bilesen]}  tam sayi tipler 0..1 / -1..1 araligina normallenir. ornek: ayni anda en cok kac kopya; renk: kopya basina renk
  // cizim: bir karede en cok kac ag (dolarsa buyur); kopya sayisindan bagimsizdir, ayni kopya cok agla cizilebilir
  constructor(mat, alan, { nokta = 65536, ucgen = 65536, ornek = 256, cizim = 256, renk = false } = {}) {
    super(new THREE.BufferGeometry(), mat); this.isBatchedMesh = true; this.frustumCulled = false; this.alan = alan; this.V = new Yer(nokta); this.I = new Yer(ucgen * 3); this.dizi = {}; for (const [k, [t, s]] of Object.entries(alan)) this.dizi[k] = new TIP[t](nokta * s); this.idx = new Uint32Array(ucgen * 3); this.tampon();
    this.renk = renk; this.kap = 0; this.bosOrnek = []; this.ornekler(ornek); this.cizimler(cizim); this.yer = null; // yer(kamera, golge): cizilecekleri ciz() ile bildirir
    this._multiDrawBytesPerElement = 4; this._multiDrawCount = 0; this.ucgen = 0;
  }
  tampon() {
    const g = new THREE.BufferGeometry(); for (const [k, [t, s]] of Object.entries(this.alan)) { const a = new THREE.BufferAttribute(this.dizi[k], s, t !== 'f'); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } const i = new THREE.BufferAttribute(this.idx, 1); i.setUsage(THREE.DynamicDrawUsage); g.setIndex(i); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.geometry.dispose(); this.geometry = g;
  }
  ornekler(n) {
    const w = max(4, ceil(sqrt(n * 4) / 4) * 4), M = new Float32Array(w * w * 4), eski = this._matricesTexture; if (eski) { M.set(eski.image.data.subarray(0, min(M.length, eski.image.data.length))); eski.dispose(); this._colorsTexture?.dispose(); } const kap = w * w / 4;
    this._matricesTexture = tex(M, w, THREE.RGBAFormat, THREE.FloatType); this._matricesTexture.onUpdate = x => { x.gitti = true; };
    const c = ceil(sqrt(kap)); if (this.renk) { const C = new Float32Array(c * c * 4).fill(1); if (eski) C.set(this.C); this.C = C; this._colorsTexture = tex(C, c, THREE.RGBAFormat, THREE.FloatType); } else this._colorsTexture = null;
    for (let i = kap - 1; i >= this.kap; i--) this.bosOrnek.push(i); this.kap = kap; this.M = M;
  }
  cizimler(n) {
    const c = ceil(sqrt(n)), d = new Uint32Array(c * c), a = new Int32Array(c * c), b = new Int32Array(c * c); if (this._indirectTexture) { d.set(this._indirectTexture.image.data); a.set(this._multiDrawStarts); b.set(this._multiDrawCounts); this._indirectTexture.dispose(); }
    this._indirectTexture = tex(d, c, THREE.RedIntegerFormat, THREE.UnsignedIntType); this._multiDrawStarts = a; this._multiDrawCounts = b; this.cizKap = c * c;
  }
  // Ag ekle. m: {alan adlari..., idx}. Donen: tutamac {v, n, i, k} (sil() icin)
  ekle(m) {
    const n = m.position.length / this.alan.position[1], k = m.idx.length; let v = this.V.al(n), i = this.I.al(k);
    if (v < 0 || i < 0) { if (v >= 0) this.V.ver(v, n); if (i >= 0) this.I.ver(i, k); const N = v < 0 ? max(ceil(this.V.n * 1.5), this.V.n + 2 * n) : this.V.n, K = i < 0 ? ceil(max(this.I.n * 1.5, this.I.n + 2 * k) / 3) * 3 : this.I.n; for (const a in this.dizi) { const d = new this.dizi[a].constructor(N * this.alan[a][1]); d.set(this.dizi[a]); this.dizi[a] = d; } const q = new Uint32Array(K); q.set(this.idx); this.idx = q; if (N > this.V.n) this.V.buyut(N); if (K > this.I.n) this.I.buyut(K); this.tampon(); v = this.V.al(n); i = this.I.al(k); }
    const g = this.geometry; for (const a in this.dizi) { const s = this.alan[a][1], t = g.attributes[a]; this.dizi[a].set(m[a], v * s); t.addUpdateRange(v * s, n * s); t.needsUpdate = true; } const I = this.idx; for (let e = 0; e < k; e++) I[i + e] = m.idx[e] + v; g.index.addUpdateRange(i, k); g.index.needsUpdate = true; return { v, n, i, k };
  }
  // Ayni noktalari kullanan baska ucgen listesi (sade hal). sil() yalniz ucgenleri birakir
  ekIdx(h, idx) {
    const k = idx.length; let i = this.I.al(k); if (i < 0) { const K = ceil(max(this.I.n * 1.5, this.I.n + 2 * k) / 3) * 3, q = new Uint32Array(K); q.set(this.idx); this.idx = q; this.I.buyut(K); this.tampon(); i = this.I.al(k); }
    const I = this.idx, g = this.geometry; for (let e = 0; e < k; e++) I[i + e] = idx[e] + h.v; g.index.addUpdateRange(i, k); g.index.needsUpdate = true; return { v: h.v, n: 0, i, k };
  }
  sil(h) { if (!h) return; if (h.n) this.V.ver(h.v, h.n); this.I.ver(h.i, h.k); h.k = h.n = 0; }
  ornekAl() { if (!this.bosOrnek.length) this.ornekler(this.kap * 2); return this.bosOrnek.pop(); }
  ornekVer(o) { this.bosOrnek.push(o); }
  matris(o, t) { this.M.set(t, o * 16); const x = this._matricesTexture; if (x.gitti) x.addUpdateRange(o * 16, 16); x.needsUpdate = true; } // ilk yollamada hepsi, sonra yalniz degisen kopyalar (yoksa her karede 2 MB)
  tint(o, c) { this.C[o * 4] = c.r; this.C[o * 4 + 1] = c.g; this.C[o * 4 + 2] = c.b; this._colorsTexture.needsUpdate = true; }
  // sol: LOD gecisi. 0 dolu, (0..1) beliren pay, (-1..0) silinen pay (kuregor.js)
  ciz(o, h, sol = 0) { const n = this._multiDrawCount; if (!h.k) return; if (n >= this.cizKap) this.cizimler(this.cizKap * 2); this._indirectTexture.image.data[n] = sol ? (o | (sol > 0 ? max(1, sol * 2047 | 0) : 2048 + max(1, -sol * 2047 | 0)) << 20) >>> 0 : o; this._multiDrawStarts[n] = h.i * 4; this._multiDrawCounts[n] = h.k; this._multiDrawCount = n + 1; this.ucgen += h.k / 3; }
  hazirla(cam, golge) { this._multiDrawCount = 0; this.ucgen = 0; this.yer?.(cam, golge); this._indirectTexture.needsUpdate = true; }
  onBeforeRender(r, s, cam) { this.hazirla(cam, false); }
  onBeforeShadow(r, o, cam, golgeCam) { this.hazirla(golgeCam, true); }
  dispose() { this.geometry.dispose(); this._matricesTexture.dispose(); this._colorsTexture?.dispose(); this._indirectTexture.dispose(); }
}
