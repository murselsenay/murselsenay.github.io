// Oyunun sonu, sunucu yani. Dunya bitince: 'cekirdek' (kabuk cekilir, mum gorunur) -> 'ufle' (herkes birlikte basili tutar) -> 'bitti' (oduller).
// Asama burada tutulur ve kaydedilir; istemci (public/js/final.js) yalniz gosterir. Gec katilan ayni asamaya girer.
import { SURE } from './shared/son.js';
const { min, max, ceil } = Math;

export class Final {
  constructor(k = null, bitmis = false) { this.as = k?.as || (bitmis ? 'bitti' : ''); this.t = k?.t || 0; this.p = 0; this.son = ''; }
  kayit() { return this.as ? { as: this.as, t: Math.round(this.t * 10) / 10 } : undefined; }
  basla() { if (this.as) return false; this.as = 'cekirdek'; this.t = 0; return true; }
  // Kac kisi birlikte uflemeli: once herkes, bekledikce yariya iner (biri masadan kalktiysa oyun takilmasin); en az bir
  gerek(n) { return max(1, ceil(n * (1 - .5 * min(1, max(0, (this.t - SURE.HERKES) / SURE.GEVSE))) - 1e-6)); }
  gorunum(L = []) { return { t: 'final', as: this.as, s: Math.round(this.t * 10) / 10, p: Math.round(this.p * 1000) / 1000, u: L.filter(p => p.ufler).map(p => p.id), g: this.as === 'ufle' ? this.gerek(L.length) : L.length, n: L.length }; }
  // L: oyundaki oyuncular. Donen: {ileti} yayinlanacak durum, {bitti: true} mum sondu, null: degisen yok
  tik(dt, L) {
    if (!this.as || this.as === 'bitti' || !L.length) return null; this.t += dt;
    if (this.as === 'cekirdek') { if (this.t >= SURE.CEKIRDEK) { this.as = 'ufle'; this.t = this.p = 0; for (const p of L) p.ufler = false; } }
    else { this.p = L.filter(p => p.ufler).length >= this.gerek(L.length) ? this.p + dt / SURE.UFLE : max(0, this.p - dt / SURE.SONME); if (this.p >= 1) { this.p = 1; this.as = 'bitti'; this.t = 0; return { bitti: true }; } }
    const m = this.gorunum(L), z = [m.as, m.p, m.u, m.g, m.n].join('|'); if (z === this.son) return null; this.son = z; return { ileti: m };
  }
}
