// Golge dunyanin tarayicidaki yuzu (Node'daki: golge.js)
export class Golge {
  constructor() {
    this.w = new Worker(new URL('./golge-isci.js', import.meta.url), { type: 'module', name: 'golge' }); this.bek = new Map(); this.n = 0;
    this.w.onmessage = ({ data: m }) => { const b = this.bek.get(m.is); this.bek.delete(m.is); if (m.hata) b?.no(new Error(m.hata)); else b?.ok(m); };
    this.w.onerror = e => { this.oldu = new Error(e.message || 'golge durdu'); for (const b of this.bek.values()) b.no(this.oldu); this.bek.clear(); };
  }
  sor(m) { return new Promise((ok, no) => { if (this.oldu) { no(this.oldu); return; } const is = ++this.n; this.bek.set(is, { ok, no }); this.w.postMessage({ ...m, is }); }); }
  kur(m) { return this.sor({ t: 'kur', ...m }); }
  olay(e, no) { if (!this.oldu) this.w.postMessage({ t: 'olay', e, no }); }
  anlik(poz) { return this.sor({ t: 'anlik', poz }); }
}
