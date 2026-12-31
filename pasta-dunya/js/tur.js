// Yardimci isci: turlerin izgarasini ve aglarini hazirlar. Yukleme suresini kisaltmak icin birkaci yan yana calisir
import { proto } from '../shared/world.js';
import { perfect, leaves, coarser, pack } from './ag.js';

onmessage = ({ data: id }) => {
  const p = proto(id), g = p.grid, move = [], out = (m, copy) => { const q = pack(m, copy); move.push(q.pos.buffer, q.nor.buffer, q.dep.buffer, q.ao.buffer, q.idx.buffer); return q; }; g.far = true;
  const m = perfect(p.type, g), leaf = leaves(p.type, m), lods = [out(m, true), out(coarser(m, g.h * 2.3)), out(coarser(m, g.h * 5.5))]; if (leaf) move.push(leaf.pos.buffer, leaf.nor.buffer, leaf.col.buffer, leaf.idx.buffer);
  const whole = { pos: m.pos, nor: m.nor, ao: m.ao, keys: Int32Array.from(m.at.keys()), vals: Int32Array.from(m.at.values()) }; move.push(m.pos.buffer, m.nor.buffer, m.ao.buffer, whole.keys.buffer, whole.vals.buffer, g.d.buffer);
  postMessage({ id, tur: { t: 'tur', id, lods, leaf }, whole, grid: { nx: g.nx, ny: g.ny, nz: g.nz, ox: g.ox, oy: g.oy, oz: g.oz, h: g.h, d: g.d, lo: g.lo, hi: g.hi, volume: p.volume } }, [...new Set(move)]);
};
