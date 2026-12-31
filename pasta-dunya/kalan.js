// Dunyada ne kaldi: canlilar (nufus.sayi), bina/agac/esya sayilari ve bolge bolge yenen pay. Yalniz sunucuda; istemciye en sik 2 saniyede bir gider.
// Agir dongu yok: turler acilista bir kez sayilir, sonra her silinen nesne (world.giden) ve her lokmanin hacmi yerinde dusulur.
import { KUME } from './shared/gorev.js';
import { PLATE_Y } from './shared/world.js';
import { YARI } from './shared/kure.js';
import { SINIFLAR } from './shared/son.js';

const GRUP = new Map(), koy = (s, ...L) => L.flat().forEach(t => GRUP.set(t, SINIFLAR.indexOf(s)));
koy('bina', KUME.ev.t, KUME.bina.t, KUME.kule.t, KUME.dukkan.t, KUME.ciftlik.t, KUME.simge.t.filter(t => !/^(cesme6|heykel|roket|tapinakkapisi)$/.test(t)), 'hangar', 'terminal', 'istasyon', 'benzinlik', 'kontrolkulesi', 'iglo');
koy('agac', KUME.agac.t); koy('arac', KUME.araba.t, KUME.buyukarac.t); koy('gemi', KUME.tekne.t); koy('hayvan', KUME.hayvan.t, 'ordek'); koy('ucak', 'helikopter');
const ESYA = SINIFLAR.indexOf('esya'), hacimler = new WeakMap(); // plan -> bolge hacimleri (yeni oyunda yeniden hesaplanmaz)

export class Kalan {
  constructor(game) { // dunya el degmemisken kurulur (goruntu ve olaylar sonra islenir)
    const W = this.w = game.world, B = this.B = W.plan.bolgeler || [], n = SINIFLAR.length; this.g = game; this.no = new Map(B.map((b, i) => [b.id, i])); this.top = Array(n).fill(0); this.var = Array(n).fill(0); this.yen = Array(B.length).fill(0); this.tur = new Int8Array(W.objects.length).fill(-1); this.son = '';
    for (const o of W.objects) if (o && !o.gone) { const s = GRUP.get(o.t) ?? ESYA; this.tur[o.id] = s; this.top[s]++; this.var[s]++; }
    let H = hacimler.get(W.plan);
    if (!H) {
      H = B.map(() => 0); const ekle = (x, z, v) => { const i = this.no.get(W.plan.bolge(x, z)); if (i >= 0) H[i] += v; };
      if (B.length) { for (let x = 4 - YARI; x < YARI; x += 8) for (let z = 4 - YARI; z < YARI; z += 8) ekle(x, z, Math.max(0, W.origHeight(x, z) - PLATE_Y) * 64); for (const o of W.objects) if (o && !o.gone) ekle(o.wx, o.wz, o.p.volume); } hacimler.set(W.plan, H);
    }
    this.hac = H; W.giden = o => { const s = this.tur[o.id]; if (s >= 0) { this.tur[o.id] = -1; this.var[s]--; } }; // yalniz bastaki nesneler; kopan parcalar ve sonradan doganlar sayilmaz
  }
  // Kayittaki bolge paylari (nesneler goruntu acilirken remove ile zaten dusulur)
  yukle(k) { for (const o of this.w.objects) if (o?.gone) this.w.giden(o); (k?.b || []).forEach((v, i) => { if (i < this.yen.length) this.yen[i] = v; }); }
  kayit() { return { b: this.yen.map(Math.round) }; }
  ye(x, z, v) { const i = this.no.get(this.w.plan.bolge?.(x, z)); if (i >= 0) this.yen[i] += v; }
  // d: kalan, toplam ciftleri SINIFLAR sirasiyla; b: bolgelerin yenen payi (binde); o: dunya geneli (binde)
  gorunum() {
    const S = this.g.nufus.sayi, d = []; SINIFLAR.forEach((s, i) => d.push(this.var[i] + (S[s]?.[0] || 0), this.top[i] + (S[s]?.[1] || 0)));
    return { t: 'kalan', d, b: this.yen.map((v, i) => Math.min(1000, Math.round(v / (this.hac[i] || 1) * 1000))), o: Math.round(this.w.ratio * 1000) };
  }
  yeni() { const m = this.gorunum(), z = JSON.stringify(m); if (z === this.son) return null; this.son = z; return m; } // degismediyse null
}
