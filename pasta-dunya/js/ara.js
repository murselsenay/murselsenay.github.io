import { sarf, sark } from '../shared/kure.js';
// Sunucu saati ve uzak oyuncularin yumusak hareketi. Duruslar saniyede 20 kez, bazen aralikli gelir; ekranda ~110 ms geriden, iki ornek arasinda kayarak gosterilir.
const { max, min, PI } = Math, GERI = 110, now = () => performance.now();
// Saat: en az geciken paket en dogrusudur (sunucu - yerel farkin en buyugu). Pencere yavasca unutur, saat sicramaz
let fark = null, hedef = 0, bas = 0, eniyi = -Infinity;
export function saatAl(ms) { const f = ms - now(); if (fark === null || Math.abs(f - fark) > 3000) { fark = hedef = eniyi = f; bas = now(); return; } eniyi = max(eniyi, f); if (f > hedef) hedef = f; if (now() - bas > 10000) { hedef = eniyi; eniyi = -Infinity; bas = now(); } if (hedef - fark > 200) fark = hedef; /* giris iletisi gec islendi: saat geride kurulmus, bir dakika surunmesin */ else fark += max(-2, min(2, hedef - fark)); }
export const saatMs = () => now() + (fark ?? 0);
export const saat = () => saatMs() / 1000; // sunucunun oyun saati, saniye

// Bir oyuncunun ornekleri. ekle(ms, [x, y, z, yaw, pitch, alet, hareket]); uygula(av): her karede av.state(...) cagirir
export class Ara {
  constructor() { this.L = []; }
  ekle(ms, s) {
    const L = this.L, son = L.at(-1); if (son && ms <= son[0]) return; if (son && ms - son[0] > 150) L.push([ms - 50, son[1]]); // durup yeniden yuruyen: aradaki bekleyis kayma gibi gorunmesin (sunucu yalniz degisince yollar)
    L.push([ms, s]); if (L.length > 40) L.shift();
  }
  uygula(av) {
    const L = this.L; if (!L.length) return; const t = saatMs() - GERI; while (L.length > 1 && L[1][0] <= t) L.shift(); const a = L[0], b = L[1]; if (!b || t <= a[0]) { av.state(...a[1]); return; }
    const k = (t - a[0]) / (b[0] - a[0]), p = a[1], q = b[1], uzak = Math.hypot(sarf(q[0] - p[0]), sarf(q[2] - p[2])) > 400, m = i => uzak ? q[i] : i === 0 || i === 2 ? sark(p[i] + sarf(q[i] - p[i]) * k) : p[i] + (q[i] - p[i]) * k; let d = (q[3] - p[3]) % (2 * PI); if (d > PI) d -= 2 * PI; else if (d < -PI) d += 2 * PI; av.state(m(0), m(1), m(2), p[3] + d * k, m(4), q[5], q[6]);
  }
}
