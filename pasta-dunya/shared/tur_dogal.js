// Bitkiler (parca listesiyle; yapraklar mesh.js/ag.js leaves() ile dogar)
import { MAT as m, sph, cyl, cone } from './types.js';

export const DOGAL = {
  kirazagaci: { name: 'kiraz ağacı', flavor: 17, vox: .16, layer: .9, k: .3, line: 0, dense: 2.2, leaf: [.26, .22, 0], bloom: [.4, 0xffe3ee], root: true, yari: 1.2, vars: [0xff9cc2, 0xffb8d2, 0xf583b0], parts: [
    cone([0, .95, 0], .42, .26, 1.15, 0x5a3a34, { m: m.ahsap }), cyl([.7, 2.5, .1], .17, 1, 0x5a3a34, { rot: ['z', -.75], m: m.ahsap }), cyl([-.65, 2.55, -.15], .16, 1, 0x5a3a34, { rot: ['z', .8], m: m.ahsap }), cyl([0, 2.7, .55], .14, .9, 0x5a3a34, { rot: ['x', .7], m: m.ahsap }),
    ...[[0, 4.5, 0, 1.45], [1.65, 3.8, .3, 1.15], [-1.7, 3.9, -.3, 1.15], [.3, 3.7, -1.7, 1.1], [-.2, 3.6, 1.75, 1.1], [1.3, 4.6, -1, .95], [-1.2, 4.7, .95, .95], [2.35, 3.3, -.7, .75], [-2.4, 3.35, .6, .75]].map(([x, y, z, q]) => sph([x, y, z], q, 'V', { m: m.yaprak }))] }
};
