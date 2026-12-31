// Isirilan nesnelerin ve zemin karolarinin uzaktan gorunen sade hali. Tek bir nesne 1,5 saniyeyi bulabilir:
// lokmalari isleyen iscide yapilirsa o sirada gelen lokma beklerdi, bu yuzden kendi iscisinde calisir ('sade' adiyla acilir).
import { TYPES } from '../shared/turler.js';
import { modelYukle } from '../shared/model.js';
import { UZUN } from './ag.js';
import { azalt } from './azalt.js';
import { boyaci, siniflar, uzakAg, yaprakEkle } from './uzak.js';

const boyalar = new Map(), { min } = Math;
// key: 'z..' zemin karosu, 'n..' nesne; m: ag; leaf: yapraklari; tur, h: nesnenin turu ve hucre boyu. Donen: [ileti, tasinacaklar] ya da null
export function sadelestir({ key, S, m, leaf, tur, h }) {
  const move = [];
  if (key[0] === 'z') {
    const K = key[1] === 'k', c = K ? 1 : key[1] === 'o' ? .4 : .16, U = azalt(m, [Infinity, Infinity, Infinity], { kilit: K, uzun: UZUN, golge: c * .5, seviye: [.012 * c + .002, .07 * c, .24 * c] }), uz = []; let son = m.idx.length;
    for (const u of U) if (u.idx.length < son * .8) { son = u.idx.length; move.push(u.idx.buffer); uz.push(u); } return uz.length ? [{ t: 'sade', key, S, uz }, move] : null;
  }
  const type = TYPES[tur]; let B = boyalar.get(tur); if (!B) boyalar.set(tur, B = boyaci(tur, type));
  const yap = leaf ? leaf.idx.length / 12 : 0, K = yap ? [[.9, 1100], [2.4, 420]] : [[.36, 6000], [1.1, 1800], [2.8, 500]];
  const u = azalt(m, K.map(k => k[1]), { sinif: siniflar(m, B), seviye: K.map(k => k[0] * h), taban: K.map(() => 40) }).map((q, i) => { let u = uzakAg(m, q.idx, B); if (yap) u = yaprakEkle(u, leaf, type, min(yap * [.4, .25][i], [520, 170][i]) | 0, [1.9, 3.1][i]); for (const k of ['pos', 'nor', 'col', 'ao', 'dep', 'idx']) move.push(u[k].buffer); return { ...u, hata: q.hata }; });
  return [{ t: 'sade', key, S, u }, move];
}
if (globalThis.name === 'sade') onmessage = async ({ data }) => { let r = null; try { if (data.tur) await modelYukle(TYPES[data.tur]); r = sadelestir(data); } catch (x) { console.error(x); } postMessage(r ? r[0] : null, r ? r[1] : []); };
