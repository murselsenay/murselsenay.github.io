// Pismis dosyalari siteden okur (Node'daki: pisir.js). Pisirme yok: dunya.json, site uretilirken yazilir (araclar/site.mjs)
import { adopt } from '../shared/world.js';
import { TYPES } from '../shared/turler.js';
import { modelYukle } from '../shared/model.js';
import { ac, cozum } from '../shared/paket.js';

const kok = new URL('../', import.meta.url), bekle = ms => new Promise(r => setTimeout(r, ms));
// Ag bir an koparsa yeniden dener. Pismis dosyanin adinda ozeti var: bir kez inen bir daha sorulmaz
async function getir(yol, cache) {
  for (let i = 0; ; i++) {
    let r = null; try { r = await fetch(new URL(yol, kok), { cache }); if (r.ok) return new Uint8Array(await r.arrayBuffer()); } catch (e) { if (i > 5) throw e; }
    if (r && !r.ok && (r.status < 500 || i > 5)) throw new Error('dosya yok: ' + yol); await bekle(200 * 2 ** i);
  }
}
const oku = async ad => { const b = await getir('hazir/' + ad, 'force-cache'); return ac(b[0] === 31 && b[1] === 139 ? await cozum(b) : b); };

export async function hazirla(kind, seed, ilerle = () => {}) {
  const d = JSON.parse(new TextDecoder().decode(await getir('dunya.json', 'no-cache'))); if (d.kind !== kind || d.seed !== seed) throw new Error(`bu dünya sitede yok: ${kind}-${seed}`);
  let n = 0; const Q = [...d.turler], top = Q.length + 1;
  await Promise.all(Array.from({ length: 6 }, async () => { for (let t; t = Q.shift();) { const [id, ad] = t, [p] = await Promise.all([oku(ad + '.g'), modelYukle(TYPES[id])]); adopt(id, { ...p.izgara, volume: p.vol }); ilerle(++n / top); } }));
  const h = await oku(d.harita + '.h'); ilerle(1); return { turler: d.turler, harita: d.harita, veri: { H: h.H, list: h.list, total: h.total } };
}
