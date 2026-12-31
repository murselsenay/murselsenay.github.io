// Golge dunyanin isi (golge.js Node'da, web/golge-isci.js tarayicida calistirir): ayni olaylari ayni sirayla isleyen ikinci kopya, istenince anlik goruntu verir.
import { World } from './shared/world.js';
import { yaz, oku } from './shared/anlik.js';
import { kapa } from './kapali.js';

// hazirla: pismis veri. sikistir: bayt -> deflate (soz de olabilir). sakla(dosya, z): istege bagli, diske yazar. Donen: ileti -> cevap (null: cevap yok)
export function golgeIsi({ hazirla, sikistir, sakla }) {
  let W = null, no = 0, son = 0;
  // Lokmalarin actigi izgaralari arada bir kapat; az once kullanilanlar bir sure acik kalir
  const topla = () => { const t = performance.now(); if (t - son < 5000) return; son = t; for (const o of W.objects) if (o && o.own && !o.gone) kapa(o); };
  const durus = poz => { for (const [id, x, y, z, ...q] of poz || []) { const o = W.objects[id]; if (o && !o.gone) { o.free = true; o.root = false; W.pose(o, x, y, z, q); } } };
  // Turlerden hangilerinin tam izgarasi gerekir (yenmis nesneler)
  const yenen = () => [...new Set(W.objects.filter(o => o && !o.gone && o.own && o.t !== 'zemin').map(o => o.t))];
  return async m => {
    if (m.t === 'olay') { W.play(m.e); no = m.no; topla(); return null; }
    if (m.t === 'kur') {
      if (W && W.kind === m.kind && W.seed === m.seed) W.reset(); else { const { veri } = await hazirla(m.kind, m.seed); W = new World(m.seed, m.kind, veri); W.kapa = kapa; } no = m.no || 0;
      if (m.ham) oku(W, m.ham); for (const e of m.olaylar || []) { W.play(e); topla(); } return {};
    }
    if (m.t === 'anlik') { const t = performance.now(); durus(m.poz); const turler = yenen(), z = await sikistir(yaz(W)); if (m.dosya) sakla?.(m.dosya, z); return { no, z, turler, ms: performance.now() - t }; }
  };
}
// Mesajlar geldigi sirayla, biri bitmeden oteki baslamadan islenir
export function sirala(is, yolla) { let sira = Promise.resolve(); return m => { sira = sira.then(() => is(m)).then(r => { if (r) yolla({ ...r, is: m.is }); }).catch(e => { yolla({ is: m.is, hata: String(e?.stack || e) }); }); }; }
