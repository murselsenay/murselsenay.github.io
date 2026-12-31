// Dunyanin haritasi. Tek harita vardir: 7 (Pasta Dunya, 1536 m, iki yonde kendine baglanir). Eski kasabalar (3-6) v7'de yok.
import { kur7 as kur } from './harita7.js'; import { ARACLAR } from './canlilar.js';
import { BOY, sarf, mesafe } from './kure.js';
const { abs, max, min, hypot, sin, cos, exp, PI: P } = Math;
export const YENI = 7;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Butun uzakliklar torus uzerinde. roads: [x0,z0,x1,z1,yari genislik]  zebra: yol basina yaya gecitleri  lakes: [x,z,yaricap]
// pave: tas kapli alanlar, field: tarlalar [x0,z0,x1,z1]  hills: [x,z,genislik,yukseklik]
export class Plan {
  constructor(o) { this.half = BOY / 2; this.max = 120; this.k = 3; Object.assign(this, o); } // k: goruntu olcegi (sis, golge)
  roadDist(x, z, skip = -1) { // skip: bu yol sayilmaz
    let d = 1e9; for (let i = 0; i < this.roads.length; i++) { if (i === skip) continue; const [a, b, c, e, w] = this.roads[i], dx = c - a, dz = e - b, X = sarf(x - (a + c) / 2) + dx / 2, Z = sarf(z - (b + e) / 2) + dz / 2, t = max(0, min(1, (X * dx + Z * dz) / (dx * dx + dz * dz))); d = min(d, hypot(X - t * dx, Z - t * dz) - w); } return d;
  }
  lakeDist(x, z) { let d = 1e9; for (const [a, b, r] of this.lakes) d = min(d, mesafe(x, z, a, b) - r); return d; }
  kutu(x, z, [a, b, c, d]) { return max(abs(sarf(x - (a + c) / 2)) - (c - a) / 2, abs(sarf(z - (b + d) / 2)) - (d - b) / 2); }
  // Yuzey numarasi: 0 cim, 1 asfalt, 2 kaldirim, 3 tarla, 8 su
  yuzey(x, z) { if (this.lakeDist(x, z) < 0) return 8; const r = this.roadDist(x, z); if (r < 0) return 1; if (r < 2.1 || this.pave.some(p => this.kutu(x, z, p) < 0)) return 2; return this.field.some(p => this.kutu(x, z, p) < 0) ? 3 : 0; }
  bolge(x, z) { let b = null, m = 1; for (const q of this.bolgeler || []) { const d = mesafe(x, z, q.x, q.z) / q.r; if (d < m) { m = d; b = q.id; } } return b; }
  height(x, z) {
    let h = 0; for (const [a, b, s, q] of this.hills) h += q * exp(-((sarf(x - a) ** 2 + sarf(z - b) ** 2) / (s * s))); h += 1.1 * sin(x * 2 * P * 14 / BOY + 2) * cos(z * 2 * P * 17 / BOY) + .9;
    h *= smooth(3, 15, this.roadDist(x, z)) * smooth(28, 40, mesafe(x, z, 0, 0)); for (const p of this.pave) h *= smooth(1, 12, this.kutu(x, z, p));
    for (const [a, b, q] of this.lakes) { const l = mesafe(x, z, a, b); h = h * smooth(q, q + 9, l) - 1.1 * (1 - smooth(q - 5, q + 1, l)); } return min(30, h);
  }
}
let YEDI = null; // ilk istendiginde kurulur
export const plan = () => YEDI ||= (P => { P.R ??= 1e5; P.k ??= 3; P.max ??= 120; P.half ??= BOY / 2; P.ekTurler ??= ARACLAR; return P; })(kur(Plan, rng)); // R: eski krema kenari; kenar yok, haritanin cok disinda
