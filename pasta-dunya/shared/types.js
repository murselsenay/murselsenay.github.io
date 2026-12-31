// Kasabadaki yenebilir nesneler. Olculer metre, +z on taraf (arabada +x).
// root: zemine kok salmis; govdesi yenmeden devrilmez. line: derz cizgisi kalinligi.
export const MAT = { mat: 0, boya: 1, cam: 2, celik: 3, ahsap: 4, kiremit: 5, yaprak: 6, kaplama: 7, isik: 8, lastik: 9, siva: 10, krema: 11, meyve: 12, tugla: 13, kumas: 14, pencere: 16, kareli: 17, sade: 18,
  // harita 6 ile gelenler
  arac: 20, krom: 21, otocam: 22, plastik: 23, beton: 24, karo: 25, sac: 26, kutukd: 27, tas: 28, kaya: 29, kar: 30, kum: 31, saman: 32, deri: 33, tente: 34, ofiscam: 35, kilittas: 36, kabuk: 37, siding: 38, shingle: 39, tuy: 40, pas: 41, neon: 42 };
const W = 0xfff1da, DARK = 0x1d1a22, GLASS = 0x36607c, STEEL = 0xc3c6cc, WOOD = 0x9c5a2c;
const m = MAT;
export const box = (p, s, c, r = .05, o) => ({ t: 'box', p, s, c, r, ...o });
export const cyl = (p, R, H, c, o) => ({ t: 'cyl', p, s: [R, H], c, r: Math.min(.03, R * .5, H * .5), ...o });
export const sph = (p, s, c, o) => ({ t: 'sph', p, s, c, ...o });
export const ell = (p, s, c, o) => ({ t: 'ell', p, s, c, ...o });
export const cone = (p, a, b, H, c, o) => ({ t: 'cone', p, s: [a, b, H], c, ...o });
export const tri = (p, s, c, o) => ({ t: 'tri', p, s, c, ...o });
export const gab = (p, s, c, o) => ({ t: 'gab', p, s, c, ...o });
const D = { decal: true }, Z = { mz: true }, X = { mx: true }, XZ = { mx: true, mz: true };

export const TYPES = {
  araba: { // sadece surum 3 kayitlari icin; yenisi: oto
    name: 'araba', flavor: 0, vox: .055, layer: .34, line: .017, ink: .95, vars: [0xcf1420, 0x2f7f92, 0xe3a22c, 0x6d9160, 0xf1e3c8], parts: [
    // govde
    box([0, .62, 0], [2.06, .3, .88], 'V', .2, { m: m.boya }), box([1.25, .86, 0], [.78, .14, .8], 'V', .13, { m: m.boya, rot: ['z', -.09] }), box([-1.62, .9, 0], [.44, .13, .8], 'V', .12, { m: m.boya }),
    cyl([1.28, .4, .84], .57, .09, 'V', { d: 'z', r: .05, ...Z, m: m.boya }), cyl([-1.28, .4, .84], .57, .09, 'V', { d: 'z', r: .05, ...Z, m: m.boya }),
    cyl([1.28, .4, .92], .5, .34, 0, { d: 'z', sub: true, ...Z }), cyl([-1.28, .4, .92], .5, .34, 0, { d: 'z', sub: true, ...Z }),
    box([1.28, .02, .92], [.66, .3, .22], 0, .02, { sub: true, ...Z }), box([-1.28, .02, .92], [.66, .3, .22], 0, .02, { sub: true, ...Z }),
    // kabin
    box([-.36, 1.12, 0], [1.02, .34, .74], 'V', .2, { m: m.boya }), box([-.36, 1.15, 0], [.94, .345, .68], 'V', .2, { m: m.boya }),
    box([.62, 1.14, 0], [.3, .2, .6], GLASS, .05, { ...D, m: m.cam }), box([-1.36, 1.16, 0], [.22, .18, .56], GLASS, .05, { ...D, m: m.cam }),
    box([.1, 1.17, .8], [.36, .19, .3], GLASS, .06, { ...D, ...Z, m: m.cam }), box([-.78, 1.17, .8], [.38, .19, .3], GLASS, .06, { ...D, ...Z, m: m.cam }),
    // kapi derzleri, kollar, ayna
    box([.56, .8, .9], [.008, .32, .3], DARK, 0, { ...D, ...Z, soft: 1 }), box([-.34, .8, .9], [.008, .32, .3], DARK, 0, { ...D, ...Z, soft: 1 }), box([.1, .47, .9], [.46, .008, .3], DARK, 0, { ...D, ...Z, soft: 1 }),
    box([1.25, 1.02, .5], [.7, .3, .008], DARK, 0, { ...D, ...Z, soft: 1 }), box([-.2, .84, .89], [.12, .025, .04], STEEL, .02, { ...Z, m: m.celik }), ell([.62, 1.06, .93], [.08, .09, .14], 'V', { ...Z, m: m.boya }),
    // tekerlekler
    cyl([1.28, .38, .76], .38, .13, DARK, { d: 'z', r: .07, ...Z, m: m.lastik }), cyl([-1.28, .38, .76], .38, .13, DARK, { d: 'z', r: .07, ...Z, m: m.lastik }),
    cyl([1.28, .38, .9], .23, .1, STEEL, { d: 'z', ...D, ...Z, m: m.celik }), cyl([-1.28, .38, .9], .23, .1, STEEL, { d: 'z', ...D, ...Z, m: m.celik }),
    cyl([1.28, .38, .9], .08, .2, 0x59616b, { d: 'z', ...D, ...Z, m: m.celik }), cyl([-1.28, .38, .9], .08, .2, 0x59616b, { d: 'z', ...D, ...Z, m: m.celik }),
    // on ve arka
    box([2.05, .42, 0], [.11, .1, .84], STEEL, .07, { m: m.celik }), box([-2.05, .42, 0], [.11, .1, .84], STEEL, .07, { m: m.celik }),
    cyl([2.03, .74, .56], .2, .075, STEEL, { d: 'x', r: .03, ...Z, m: m.celik }), ell([2.09, .74, .56], [.075, .155, .155], 0xfff3c4, { ...Z, m: m.isik }), box([2, .74, .84], [.12, .07, .05], 0xff8a14, .03, { ...D, ...Z, m: m.cam }),
    box([2.05, .68, 0], [.12, .1, .33], DARK, .04, { ...D, m: m.lastik }), box([2.05, .68, 0], [.2, .012, .3], STEEL, 0, { ...D, m: m.celik, rep: [0, .055, 0], lim: [0, 1, 0] }),
    box([-2.03, .74, .62], [.1, .1, .18], 0xb80f16, .05, { ...Z, m: m.cam }), box([2.2, .42, 0], [.12, .065, .24], W, .02, D), box([-2.2, .42, 0], [.12, .065, .24], W, .02, D)] },
  otobus: { name: 'otobüs', flavor: 9, vox: .105, layer: .5, line: .03, vars: [0xeb9d1c], parts: [
    box([0, 1.75, 0], [4.6, 1.28, 1.2], 'V', .3, { m: m.boya }), box([-.2, 3.02, 0], [3.7, .12, .9], W, .1, { m: m.boya }),
    cyl([2.9, .52, 1.2], .68, .5, 0, { d: 'z', sub: true, ...Z }), cyl([-2.9, .52, 1.2], .68, .5, 0, { d: 'z', sub: true, ...Z }),
    cyl([2.9, .52, 1.02], .52, .18, DARK, { d: 'z', r: .08, ...Z, m: m.lastik }), cyl([-2.9, .52, 1.02], .52, .18, DARK, { d: 'z', r: .08, ...Z, m: m.lastik }),
    cyl([2.9, .52, 1.2], .3, .15, STEEL, { d: 'z', ...D, ...Z, m: m.celik }), cyl([-2.9, .52, 1.2], .3, .15, STEEL, { d: 'z', ...D, ...Z, m: m.celik }),
    box([-.35, 2.18, 1.2], [.6, .42, .4], GLASS, .1, { ...D, ...Z, m: m.cam, rep: [1.4, 0, 0], lim: [2, 0, 0] }), box([3.55, 1.7, 1.2], [.52, .98, .4], GLASS, .08, { ...D, ...Z, m: m.cam }), box([3.55, 1.7, 1.2], [.02, 1, .5], 'V', 0, { ...D, ...Z, m: m.boya }),
    box([4.6, 2.05, 0], [.3, .58, .98], GLASS, .12, { ...D, m: m.cam }), box([4.6, 2.83, 0], [.3, .13, .75], DARK, .03, { ...D, m: m.mat }), box([4.7, 2.83, 0], [.3, .05, .5], 0xffc23a, 0, { ...D, m: m.isik }),
    box([-.7, 1.3, 1.2], [3.9, .09, .4], W, 0, { ...D, ...Z, m: m.boya }), box([-.7, 1.08, 1.2], [3.9, .035, .4], 0xc21c2a, 0, { ...D, ...Z, m: m.boya }),
    sph([4.5, .98, .82], .24, 0xfff3c4, { ...Z, m: m.isik }), box([4.62, .55, 0], [.12, .14, 1.14], DARK, .08, { m: m.lastik }), box([-4.62, .55, 0], [.12, .14, 1.14], DARK, .08, { m: m.lastik })] },
  ev: { name: 'ev', flavor: 4, vox: .19, layer: 1.1, line: .045, ink: .4, win: [2.6, 2.6, -.25, 3, 0], leaf: [.2, .12, 0], bloom: [.3, 0xf28a96], root: true, vars: [0xf0c468, 0xa8bb8c, 0xe89a78, 0xf2e0bd], parts: [
    box([0, .3, 0], [4.35, .5, 3.55], 0xb89a86, .06, { m: m.tugla }), box([0, 2.65, 0], [4.2, 2.45, 3.4], 'V', .05, { m: m.kaplama }), gab([0, 4.95, 0], [4.2, 2.55, 3.55], 'V', { m: m.kaplama }),
    box([0, 6.26, 2.05], [4.65, .13, 2.62], 0x475a86, .04, { ...Z, rot: ['x', .624], m: m.kiremit }), box([0, 7.7, 0], [4.7, .14, .2], 0x36446b, .08, { m: m.mat }),
    box([2.4, 7.1, -1.3], [.48, 1.25, .48], 0xb05a3c, .03, { m: m.tugla }), box([2.4, 8.35, -1.3], [.6, .12, .6], W, .04, { m: m.siva }),
    // kapi ve veranda
    box([0, 1.5, 3.42], [.95, 1.5, .14], W, .04, { m: m.sade }), box([0, 1.42, 3.58], [.72, 1.3, .2], 0x56999a, .03, { ...D, m: m.sade }), box([.32, 1.42, 3.6], [.24, .42, .2], 0x478688, .03, { ...D, ...X, m: m.sade, rep: [0, 1, 0], lim: [0, 1, 0] }), sph([.52, 1.35, 3.62], .09, 0xe7b53c, { m: m.celik }),
    box([0, .28, 4.35], [1.75, .28, 1], 0xc9b299, .05, { m: m.ahsap }), box([0, .12, 5.55], [1, .14, .3], 0xc9b299, .04, { m: m.ahsap }),
    cyl([1.5, 1.65, 5.1], .12, 1.35, W, { ...X, m: m.sade }), box([0, 3.12, 4.3], [1.95, .13, 1.12], 0x475a86, .05, { m: m.kiremit }), box([1.5, .95, 4.4], [.05, .06, .8], W, .03, { ...X, m: m.sade }),
    // pencereler: cerceve, cam, pervaz
    box([2.6, 1.95, 3.42], [.86, .82, .12], W, .04, { ...X, m: m.sade }), box([2.6, 1.95, 3.6], [.68, .64, .24], GLASS, .02, { ...D, ...X, m: m.pencere }), box([2.6, 1.95, 3.6], [.045, .7, .3], W, 0, { ...D, ...X, m: m.sade }), box([2.6, 1.95, 3.6], [.7, .045, .3], W, 0, { ...D, ...X, m: m.sade }),
    box([0, 4.55, 3.42], [.86, .7, .12], W, .04, { rep: [2.6, 0, 0], lim: [1, 0, 0], m: m.sade }), box([0, 4.55, 3.6], [.68, .53, .24], GLASS, .02, { ...D, rep: [2.6, 0, 0], lim: [1, 0, 0], m: m.pencere }), box([0, 4.55, 3.6], [.045, .6, .3], W, 0, { ...D, rep: [2.6, 0, 0], lim: [1, 0, 0], m: m.sade }),
    box([2.6, .98, 3.62], [.9, .13, .2], WOOD, .04, { ...X, m: m.ahsap }), ell([2.6, 1.18, 3.66], [.86, .22, .24], 0x4f8a30, { ...X, m: m.yaprak }),
    box([0, 2.05, -3.42], [.86, .82, .12], W, .04, { rep: [2.6, 0, 0], lim: [1, 0, 0], m: m.sade }), box([0, 2.05, -3.6], [.68, .64, .24], GLASS, .02, { ...D, rep: [2.6, 0, 0], lim: [1, 0, 0], m: m.pencere }),
    box([4.22, 2.1, 1.5], [.12, .82, .8], W, .04, { ...XZ, m: m.sade }), box([4.4, 2.1, 1.5], [.24, .64, .62], GLASS, .02, { ...D, ...XZ, m: m.pencere }), box([4.4, 2.1, 1.5], [.3, .045, .66], W, 0, { ...D, ...XZ, m: m.sade }),
    box([4.22, 5.2, 0], [.12, .66, .66], W, .04, { ...X, m: m.sade }), box([4.4, 5.2, 0], [.24, .48, .48], GLASS, .02, { ...D, ...X, m: m.pencere }), box([4.22, 2.65, 3.4], [.1, 2.45, .1], W, .02, { ...XZ, m: m.sade }),
    // cati penceresi (dormer), panjurlar
    box([0, 6.05, 1.55], [1.2, .95, 1.55], 'V', .04, { m: m.kaplama }), gab([0, 7, 1.55], [1.55, .95, 1.25], 'V', { rot: ['y', Math.PI / 2], m: m.kaplama }), box([.76, 7.42, 1.68], [1.02, .1, 1.75], 0x475a86, .04, { mx: true, rot: ['z', -.65], m: m.kiremit }),
    box([0, 6.2, 3.12], [.74, .72, .1], W, .04, { m: m.sade }), box([0, 6.2, 3.3], [.56, .55, .24], GLASS, .02, { ...D, m: m.pencere }), box([0, 6.2, 3.3], [.045, .6, .3], W, 0, { ...D, m: m.sade }), box([0, 6.2, 3.3], [.6, .045, .3], W, 0, { ...D, m: m.sade }),
    box([3.72, 1.95, 3.46], [.24, .8, .07], 0x7fa9a4, .03, { ...X, m: m.ahsap }), box([1.48, 1.95, 3.46], [.24, .8, .07], 0x7fa9a4, .03, { ...X, m: m.ahsap })] },
  ofis: { name: 'ofis binası', flavor: 1, vox: .36, layer: 2.2, line: .06, ink: .45, win: [2.6, 2.9, .26, 2.6, .5], leaf: [.34, .2, 0], bloom: [.14, 0xffe2b8], root: true, vars: [0xcd8f68], parts: [
    box([0, 10.1, 0], [7, 10.6, 6], 'V', .2, { m: m.tugla }), box([0, 2.2, 0], [7.2, 2.3, 6.2], 0xa89387, .15, { m: m.siva }),
    box([0, 12.3, 0], [1.24, 1.2, 8], W, .06, { ...D, m: m.sade, rep: [2.6, 2.9, 0], lim: [2, 2, 0] }), box([0, 12.3, 0], [9, 1.2, 1.24], W, .06, { ...D, m: m.sade, rep: [0, 2.9, 2.6], lim: [0, 2, 1] }),
    box([0, 12.3, 0], [1.02, .98, 8.2], GLASS, .04, { ...D, m: m.pencere, rep: [2.6, 2.9, 0], lim: [2, 2, 0] }), box([0, 12.3, 0], [9.2, .98, 1.02], GLASS, .04, { ...D, m: m.pencere, rep: [0, 2.9, 2.6], lim: [0, 2, 1] }),
    box([0, 12.3, 0], [.07, .98, 8.4], W, 0, { ...D, m: m.sade, rep: [2.6, 2.9, 0], lim: [2, 2, 0] }), box([0, 12.6, 0], [1.1, .07, 8.4], W, 0, { ...D, m: m.sade, rep: [2.6, 2.9, 0], lim: [2, 2, 0] }),
    // pencere onu cicek kasalari
    box([0, 5.3, 6.18], [1.15, .22, .3], 0x8a5638, .05, { m: m.ahsap, rep: [2.6, 0, 0], lim: [2, 0, 0] }), ell([0, 5.62, 6.22], [1.05, .3, .36], 0x6f9a3a, { m: m.yaprak, rep: [2.6, 0, 0], lim: [2, 0, 0] }),
    box([5, 2.1, 6], [1.4, 1.4, 1], 0xffc27a, .08, { ...D, ...X, m: m.pencere }), box([7, 2.1, 0], [1, 1.4, 4.4], GLASS, .08, { ...D, ...X, m: m.pencere }), box([7, 2.1, 0], [1.2, 1.5, .08], W, 0, { ...D, ...X, m: m.sade, rep: [0, 0, 2.2], lim: [0, 0, 1] }),
    box([0, 2, 6.2], [2.6, 2, .6], 0x5d4450, .1, { m: m.ahsap }), box([0, 1.8, 6.8], [2, 1.7, .6], GLASS, .06, { ...D, m: m.pencere }), box([0, 1.8, 6.9], [.07, 1.7, .6], W, 0, { ...D, m: m.sade }),
    box([0, 4.3, 7.1], [3.5, .26, 1.7], 0xd9614f, .12, { rot: ['x', .16], m: m.kumas }), box([0, 4.3, 7.1], [.29, .8, 3], W, 0, { ...D, m: m.kumas, rep: [1.16, 0, 0], lim: [3, 0, 0] }),
    box([0, 20.9, 0], [7.5, .5, 6.5], W, .15, { m: m.siva }), box([0, 21.7, 0], [6.7, .4, 5.7], 0x8b7a78, .1, { m: m.siva }),
    // cati bahcesi ve su deposu
    cyl([-3.4, 24.6, -2], 1.5, 1.5, 0xa5653c, { m: m.ahsap }), cone([-3.4, 26.6, -2], 1.8, .15, .7, 0x475a86, { m: m.kiremit }), cyl([-3.4, 22.6, -2], 1.1, .7, 0x6b4630, { m: m.ahsap }),
    box([3, 22.5, 1], [2.2, .5, 2.2], 0x8a5638, .08, { m: m.ahsap }), sph([2.4, 23.6, 1.6], 1.15, 0x6f9a3a, { m: m.yaprak }), sph([3.7, 23.4, .3], 1, 0x5d8a34, { m: m.yaprak }), sph([2.4, 23.3, -.4], .8, 0x7fa63f, { m: m.yaprak })] },
  mese: { name: 'meşe', flavor: 3, vox: .3, layer: 1.2, k: .7, line: 0, dense: 2.4, leaf: [.4, .22, 0], root: true, vars: [0x3f8028, 0x5a8f2c, 0x33722f, 0xc9822a], parts: [
    cone([0, 1.9, 0], .66, .4, 2.3, 0x7a4d30, { m: m.ahsap }), cyl([.8, 4.1, .2], .22, 1, 0x7a4d30, { rot: ['z', -.75], m: m.ahsap }), cyl([-.7, 4.2, -.1], .2, 1, 0x7a4d30, { rot: ['z', .7], m: m.ahsap }),
    ...[[0, 6.5, 0, 2.3], [2, 5.7, .4, 1.55], [1.1, 5.5, -1.8, 1.5], [-1, 5.4, -1.85, 1.5], [-2.1, 5.8, .1, 1.55], [-.9, 5.4, 1.9, 1.5], [1.2, 5.7, 1.9, 1.45], [.9, 7.9, .5, 1.5], [-.9, 8, -.4, 1.45], [.1, 9, .1, 1.05], [2, 7, -.7, 1.1], [-1.9, 7.2, 1, 1.1]].map(([x, y, z, q]) => sph([x, y, z], q, 'V', { m: m.yaprak }))] },
  agac: { name: 'ağaç', flavor: 3, vox: .2, layer: .9, k: .45, line: 0, dense: 3.6, leaf: [.23, .145, 0], root: true, vars: [0x2f7d1c, 0x5c9a1e, 0x1f6b2a, 0xf08aa8], parts: [
    cone([0, 1.2, 0], .4, .25, 1.7, 0x7a4d30, { m: m.ahsap }), cyl([.45, 2.6, .1], .13, .6, 0x7a4d30, { rot: ['z', -.7], m: m.ahsap }),
    ...[[0, 4.3, 0, 1.6], [1.25, 3.6, .5, 1.05], [-1.2, 3.75, -.35, 1.1], [.15, 3.4, -1.25, 1], [-.3, 3.35, 1.3, .98], [.5, 5.4, .1, .95], [-.6, 5.2, .5, .8], [1.1, 4.7, -.7, .8]].map(([x, y, z, q]) => sph([x, y, z], q, 'V', { m: m.yaprak })),
    ...[[1.75, 4.55, .8], [-1.7, 4.5, .55], [.5, 4.2, 1.75], [-1, 3, 1.9]].map(p => sph(p, .17, 0xc92a26, { m: m.meyve, hard: true }))] },
  cam: { name: 'çam', flavor: 11, vox: .22, layer: .9, k: .12, line: 0, dense: 1.8, leaf: [.5, .13, 1], root: true, vars: [0x1f6238, 0x347a34, 0x155440], parts: [
    cyl([0, .8, 0], .3, 1.1, 0x6b4630, { m: m.ahsap }), cone([0, 1.95, 0], 2.05, .9, .7, 'V', { m: m.yaprak }), cone([0, 2.95, 0], 1.8, .75, .7, 'V', { m: m.yaprak }), cone([0, 3.95, 0], 1.5, .55, .7, 'V', { m: m.yaprak }), cone([0, 4.95, 0], 1.2, .4, .7, 'V', { m: m.yaprak }), cone([0, 5.95, 0], .88, .2, .7, 'V', { m: m.yaprak }), cone([0, 6.95, 0], .56, .04, .75, 'V', { m: m.yaprak })] },
  lamba: { name: 'sokak lambası', flavor: 13, vox: .065, layer: .3, line: .012, root: true, vars: [0x2b4a47], parts: [
    cyl([0, .12, 0], .3, .16, 'V', { r: .05, m: m.boya }), cone([0, .5, 0], .2, .11, .26, 'V', { m: m.boya }), cyl([0, 1.9, 0], .1, 1.6, 'V', { m: m.boya }), cyl([0, 1, 0], .14, .05, 0xd9a43a, { m: m.celik }), cyl([0, 3.1, 0], .14, .05, 0xd9a43a, { m: m.celik }),
    box([0, 3.2, 0], [.55, .045, .05], 'V', .03, { m: m.boya }), cyl([0, 3.42, 0], .2, .06, 'V', { m: m.boya }), cone([0, 3.8, 0], .19, .3, .34, 0xffdf8c, { m: m.isik }), cone([0, 4.24, 0], .42, .08, .13, 'V', { m: m.boya }), sph([0, 4.42, 0], .08, 0xd9a43a, { m: m.celik })] },
  bank: { name: 'bank', flavor: 6, vox: .05, layer: .2, line: .01, vars: [0xa8683c, 0x4f8783], parts: [
    box([0, .5, .05], [1, .035, .3], 'V', .02, { m: m.ahsap }), box([0, .5, .05], [1.2, .1, .01], DARK, 0, { ...D, soft: 1, rep: [0, 0, .15], lim: [0, 0, 1] }), box([0, .88, -.27], [1, .27, .035], 'V', .02, { rot: ['x', -.15], m: m.ahsap }), box([0, .88, -.27], [1.2, .01, .12], DARK, 0, { ...D, soft: 1, rot: ['x', -.15], rep: [0, .18, 0], lim: [0, 1, 0] }),
    box([.78, .27, .02], [.05, .29, .28], 0x23272f, .04, { ...X, m: m.celik }), box([.78, .74, -.24], [.05, .4, .045], 0x23272f, .03, { ...X, rot: ['x', -.15], m: m.celik }), box([.78, .72, .08], [.05, .035, .28], 0x23272f, .03, { ...X, m: m.celik })] },
  sandalye: { name: 'ofis koltuğu', flavor: 5, vox: .045, layer: .16, line: .01, vars: [0x4a648f, 0xd0604f, 0x4f8576], parts: [
    box([0, .56, 0], [.33, .085, .33], 'V', .08, { m: m.kumas }), box([0, 1.06, -.31], [.3, .36, .08], 'V', .08, { m: m.kumas, rot: ['x', -.1] }), box([0, .74, -.36], [.07, .2, .05], 0x23272f, .03, { m: m.mat }), cyl([0, .32, 0], .06, .22, STEEL, { m: m.celik }),
    box([0, .12, 0], [.38, .045, .06], 0x23272f, .03, { m: m.mat }), box([0, .12, 0], [.06, .045, .38], 0x23272f, .03, { m: m.mat }), sph([.36, .07, 0], .07, DARK, { ...X, m: m.lastik }), sph([0, .07, .36], .07, DARK, { ...Z, m: m.lastik }),
    box([.37, .8, -.02], [.05, .035, .24], 0x23272f, .03, { ...X, m: m.mat }), box([.37, .67, .02], [.045, .14, .045], 0x23272f, .03, { ...X, m: m.mat })] },
  masa: { name: 'çalışma masası', flavor: 10, vox: .055, layer: .2, line: .01, vars: [0xc98a48], parts: [
    box([0, .8, 0], [1, .055, .52], 'V', .02, { m: m.ahsap }), box([.88, .4, 0], [.07, .4, .46], W, .03, { ...X, m: m.boya }), box([.6, .56, .02], [.24, .19, .44], W, .02, { m: m.boya }), box([.6, .56, .5], [.2, .006, .1], DARK, 0, { ...D, soft: 1 }),
    box([-.1, 1.26, -.18], [.48, .29, .045], 0x1c2029, .03, { m: m.mat }), box([-.1, 1.27, 0], [.44, .25, .2], 0x2f8fd6, .01, { ...D, m: m.isik }), box([-.1, .92, -.2], [.07, .14, .05], STEEL, .02, { m: m.celik }), box([-.1, .865, -.2], [.2, .02, .13], STEEL, .02, { m: m.celik }),
    box([-.32, 1.36, 0], [.14, .025, .3], W, 0, { ...D, m: m.isik }), box([-.24, 1.28, 0], [.22, .025, .3], W, 0, { ...D, m: m.isik }), box([-.28, 1.2, 0], [.18, .025, .3], 0xffc21a, 0, { ...D, m: m.isik }),
    box([-.1, .885, .2], [.33, .035, .12], 0xe8edf2, .02, { m: m.mat }), box([-.1, .92, .2], [.026, .03, .026], 0x59606e, 0, { ...D, rep: [.065, 0, .065], lim: [4, 0, 1] }), cyl([.62, .97, .1], .1, .12, 0xd22a2f, { m: m.boya }), cyl([.62, 1.09, .1], .075, .04, 0x3a1b0c, { ...D, m: m.cam })] },
  kap: { name: 'kap kek', flavor: 12, vox: .042, layer: .16, k: .05, line: .008, vars: [0xf495ac, 0xa5cfcf, 0xc4a8dc], parts: [
    cone([0, .3, 0], .34, .49, .32, 0xe9a94e, { m: m.kumas }), cyl([0, .62, 0], .54, .11, 'V', { r: .1, m: m.krema }), cyl([0, .84, 0], .43, .11, 'V', { r: .1, m: m.krema }), cyl([0, 1.05, 0], .31, .11, 'V', { r: .1, m: m.krema }), cyl([0, 1.24, 0], .18, .1, 'V', { r: .09, m: m.krema }), sph([0, 1.45, 0], .15, 0xd90f1e, { m: m.meyve, hard: true }),
    ...[[.36, .85, .3], [-.4, .82, .25], [.1, 1.08, .3], [-.22, 1.06, -.22], [.5, .66, -.15], [0, .66, .54], [-.1, .84, -.44]].map((p, i) => sph(p, .055, [0xffd21a, 0x2fae5f, 0x2f6fe0][i % 3], { ...D, m: m.boya }))] },
  cop: { name: 'çöp kutusu', flavor: 7, vox: .05, layer: .2, line: .01, vars: [0x4d7f5c, 0x4a6f96], parts: [
    cone([0, .5, 0], .31, .39, .46, 'V', { m: m.boya }), cyl([0, .98, 0], .43, .06, 'V', { r: .04, m: m.boya }), ell([0, 1.03, 0], [.38, .18, .38], 'V', { m: m.boya }), sph([0, 1.24, 0], .06, 0x23272f, { m: m.celik }),
    box([0, .5, 0], [.012, .4, 1], DARK, 0, { ...D, soft: 1, rep: [.12, 0, 0], lim: [3, 0, 0] }), cyl([0, .62, 0], .5, .1, W, { ...D, m: m.boya }), cyl([0, .07, 0], .33, .05, 0x23272f, { m: m.lastik })] },
  musluk: { name: 'yangın musluğu', flavor: 8, vox: .045, layer: .16, line: .01, root: true, vars: [0xd2362c, 0xe3a22c], parts: [
    cyl([0, .08, 0], .3, .07, 'V', { m: m.boya }), cyl([0, .44, 0], .19, .36, 'V', { m: m.boya }), cyl([0, .8, 0], .25, .05, 'V', { m: m.boya }), ell([0, .86, 0], [.21, .22, .21], 'V', { m: m.boya }), cyl([0, 1.1, 0], .06, .06, STEEL, { m: m.celik }),
    cyl([0, .58, 0], .11, .32, 'V', { d: 'x', m: m.boya }), cyl([.31, .58, 0], .13, .05, STEEL, { d: 'x', ...X, m: m.celik }), cyl([0, .52, .22], .13, .06, STEEL, { d: 'z', m: m.celik })] },
  saksi: { name: 'saksı', flavor: 3, vox: .05, layer: .2, k: .04, line: .008, leaf: [.13, .075, 0], vars: [0xc06a42, 0xefdcc0], parts: [
    cone([0, .3, 0], .25, .37, .3, 'V', { m: m.siva }), cyl([0, .58, 0], .42, .07, 'V', { r: .03, m: m.siva }), sph([0, .92, 0], .38, 0x2c7d33, { m: m.yaprak }), sph([.22, 1.16, .1], .25, 0x4a9b34, { m: m.yaprak }), sph([-.2, 1.2, -.05], .27, 0x3c8c30, { m: m.yaprak }),
    ...[[.1, 1.44, .12, 0xffc21a], [-.3, 1.4, .12, 0xf0457f], [.4, 1.12, .28, 0xf0457f], [0, 1.02, .4, 0xffc21a], [-.36, 1, .22, 0xffffff]].map(([x, y, z, c]) => sph([x, y, z], .1, c, { m: m.meyve, hard: true }))] },
  kahve: { name: 'dev kahve bardağı', flavor: 7, vox: .09, layer: .45, line: .02, vars: [0xf3ead8], parts: [
    cone([0, 1.6, 0], .95, 1.3, 1.6, 'V', { m: m.mat }), cyl([0, 3.28, 0], 1.42, .14, 0x2a1a14, { r: .08, m: m.boya }), cyl([0, 3.52, 0], 1.15, .16, 0x2a1a14, { r: .08, m: m.boya }), box([.6, 3.72, 0], [.18, .1, .07], 0x0d0807, .03, D),
    cone([0, 1.55, 0], 1.3, 1.5, .62, 0xa9692f, { ...D, m: m.kumas }), sph([0, 1.6, 1.15], .44, W, { ...D, m: m.mat }), sph([0, 1.6, 1.15], .36, 0x1f7a46, { ...D, m: m.mat })] },
  inek: { name: 'inek', flavor: 4, vox: .06, layer: .28, k: .12, line: 0, vars: [0xfff4e2], parts: [
    ell([0, 1.1, 0], [.95, .55, .5], 'V'), ell([.95, 1.35, 0], [.35, .3, .24], 'V'), ell([1.18, 1.5, 0], [.33, .29, .26], 'V'), ell([1.46, 1.38, 0], [.2, .17, .21], 0xf08d98, { m: m.krema }),
    ...[[.6, .26], [-.6, .26]].map(([x, z]) => cyl([x, .4, z], .12, .42, 'V', Z)), ...[[.6, .26], [-.6, .26]].map(([x, z]) => cyl([x, .06, z], .2, .1, DARK, { ...D, ...Z })),
    sph([1.05, 1.8, .16], .08, 0xd9b77a, Z), ell([1.02, 1.6, .33], [.08, .07, .17], 'V', Z), ell([-.05, .66, 0], [.24, .16, .2], 0xf08d98, { m: m.krema }), cyl([-.98, 1.05, 0], .04, .35, 'V', { rot: ['z', -.2] }),
    sph([.3, 1.45, .35], .32, DARK, D), sph([-.55, 1.3, -.4], .36, DARK, D), sph([-.5, 1.4, .4], .26, DARK, D), sph([.25, 1.1, -.5], .24, DARK, D), sph([1.4, 1.58, .2], .065, W, { ...D, ...Z, m: m.cam }), sph([1.44, 1.58, .2], .045, DARK, { ...D, ...Z, m: m.cam })] },
  kule: { name: 'su kulesi', flavor: 11, vox: .3, layer: 1.3, line: .05, root: true, ink: .5, vars: [0xf2e6d2], parts: [
    cyl([0, 10.5, 0], 3.4, 2.5, 'V', { r: .5, m: m.boya }), cone([0, 14, 0], 3.8, .25, 1.2, 0xd9614f, { m: m.kiremit }), cone([0, 7.7, 0], .8, 3.1, .6, STEEL, { m: m.celik }), cyl([0, 4, 0], .5, 4.4, STEEL, { m: m.celik }),
    cyl([2.2, 4, 2.2], .34, 4.4, 0x8a4a2a, { ...XZ, m: m.ahsap }), box([0, 3.4, 2.2], [2.2, .2, .2], 0x8a4a2a, .05, { ...Z, m: m.ahsap }), box([2.2, 5.6, 0], [.2, .2, 2.2], 0x8a4a2a, .05, { ...X, m: m.ahsap }), cyl([0, 8.1, 0], 3.7, .14, STEEL, { m: m.celik }),
    cyl([0, 10.5, 0], 4, .65, 0xd9614f, { ...D, m: m.boya }), sph([0, 15.3, 0], .45, 0xffc21a, { m: m.celik })] },
  ordek: { name: 'lastik ördek', flavor: 12, vox: .22, layer: 1, k: .5, line: 0, vars: [0xf7bd2a], parts: [
    ell([0, 1.5, 0], [3.1, 1.9, 2.4], 'V', { m: m.boya }), sph([1.9, 4.2, 0], 1.55, 'V', { m: m.boya }), ell([3.5, 4, 0], [.95, .4, .75], 0xf26a0c, { m: m.boya }), ell([-2.8, 2.6, 0], [1, 1, .9], 'V', { m: m.boya }),
    ell([-.4, 1.9, 2.1], [1.5, .9, .6], 'V', { ...Z, m: m.boya }), sph([3, 4.75, .85], .34, W, { ...D, ...Z, m: m.cam }), sph([3.12, 4.77, .85], .27, DARK, { ...D, ...Z, m: m.cam })] },
  krema: { name: 'krema gülü', flavor: 10, vox: .33, layer: 1.6, k: .25, sink: -1.5, line: 0, vars: [0xfff0da, 0xffa9c2], parts: [
    cyl([0, .4, 0], 3.8, 1.2, 'V', { r: 1.1, m: m.krema }), cyl([.15, 2.3, .1], 2.9, 1, 'V', { r: .95, m: m.krema }), cyl([-.1, 3.9, -.1], 2, .85, 'V', { r: .8, m: m.krema }), cyl([.05, 5.2, 0], 1.2, .7, 'V', { r: .65, m: m.krema }), cone([0, 6.4, 0], .6, .06, .8, 'V', { m: m.krema })] },
  cilek: { name: 'çilek', flavor: 8, vox: .28, layer: 1.2, k: .4, sink: -1.5, line: 0, vars: [0xd4102a], parts: [
    ell([0, 2.4, 0], [2.6, 2.6, 2.6], 'V', { m: m.meyve }), ell([0, 4.2, 0], [1.6, 2.2, 1.6], 'V', { m: m.meyve }),
    ...[0, 1.26, 2.51, 3.77, 5.03].map(a => ell([Math.cos(a) * 1.7, .7, Math.sin(a) * 1.7], [1.4, .3, 1.4], 0x3c8c30, { hard: true, m: m.yaprak })), sph([0, 0, 0], .13, 0xffd86a, { ...D, rep: [.95, .95, .95], lim: [3, 6, 3] })] },
  mum: { name: 'doğum günü mumu', flavor: 2, vox: .22, layer: 1.2, sink: -1.2, line: .02, root: true, vars: [0x7fc4c9, 0xf08a9c, 0xf0bd5a], parts: [
    cyl([0, 5, 0], 1.15, 6, 'V', { r: .25, m: m.krema }), cyl([.7, 10.4, .6], .4, .8, 'V', { r: .35, m: m.krema }), cyl([0, 11.3, 0], .14, .6, DARK), ell([0, 13, 0], [.75, 1.6, .75], 0xff8a14, { m: m.isik }), ell([0, 12.6, 0], [.4, 1.1, 2], 0xfff2a8, { ...D, m: m.isik }),
    box([0, 0, 0], [4, .36, 4], W, 0, { ...D, rot: ['z', .45], rep: [0, 1.7, 0], lim: [0, 9, 0], m: m.krema })] },
  cadir: { name: 'pazar tezgâhı', flavor: 9, vox: .11, layer: .5, line: .018, ink: .5, vars: [0xd9614f, 0x3f8a8c, 0xe0a63c], parts: [
    box([0, .55, .1], [1.5, .5, .65], WOOD, .04, { m: m.ahsap }), box([0, 1.08, .1], [1.6, .06, .75], 0xc98a48, .03, { m: m.ahsap }), cyl([1.45, 1.4, .95], .07, 1.4, W, { mx: true, m: m.boya }), cyl([1.45, 1.4, -.85], .07, 1.4, W, { mx: true, m: m.boya }),
    gab([0, 2.65, .05], [1.8, .8, 1.35], 'V', { m: m.kumas }), box([0, 2.6, 1.32], [1.8, .16, .06], 'V', .04, { m: m.kumas }), box([0, 3.35, 0], [.23, 1, 3], W, 0, { ...D, rep: [.92, 0, 0], lim: [2, 0, 0], m: m.kumas }),
    ...[-1.05, -.35, .35, 1.05].flatMap((x, i) => [box([x, 1.17, .1], [.3, .08, .5], 0xa9692f, .02, { m: m.ahsap }), ...[[-.13, .3], [.13, .3], [-.13, 0], [.13, 0], [0, .15]].map(([a, z], k) => sph([x + a, k === 4 ? 1.44 : 1.32, z], .15, [0xd90f1e, 0xff8f0f, 0x6fae1f, 0xffc21a][i], { m: m.meyve }))])] },
  // --- Bahce ve yol esyalari ---
  cit: { name: 'çit', flavor: 10, vox: .05, layer: .2, line: .008, vars: [0xfff1da], root: true, parts: [
    box([0, .47, .03], [.085, .47, .04], 'V', .02, { rep: [.29, 0, 0], lim: [5, 0, 0], m: m.boya }), box([0, .95, .03], [.06, .06, .04], 'V', .015, { rep: [.29, 0, 0], lim: [5, 0, 0], m: m.boya }), box([0, .3, -.05], [1.5, .07, .05], 'V', .02, { m: m.boya }), box([0, .72, -.05], [1.5, .07, .05], 'V', .02, { m: m.boya })] },
  cali: { name: 'çalı', flavor: 3, vox: .085, layer: .3, k: .12, line: 0, dense: 1.8, leaf: [.17, .1, 0], bloom: [.1, 0xffe3cc], vars: [0x3a8a20, 0x26722a], root: true, parts: [
    box([0, .45, 0], [.95, .42, .38], 'V', .3, { m: m.yaprak }), sph([-.55, .8, .05], .36, 'V', { m: m.yaprak }), sph([.1, .86, -.02], .38, 'V', { m: m.yaprak }), sph([.65, .76, .04], .34, 'V', { m: m.yaprak })] },
  posta: { name: 'posta kutusu', flavor: 5, vox: .042, layer: .15, line: .01, vars: [0x3f7f92, 0xd0483c], root: true, parts: [
    box([0, .5, 0], [.06, .5, .06], WOOD, .015, { m: m.ahsap }), box([0, 1.1, 0], [.2, .15, .3], 'V', .03, { m: m.boya }), cyl([0, 1.2, 0], .2, .3, 'V', { d: 'z', m: m.boya }), box([0, 1.15, .3], [.17, .2, .02], W, .02, { ...D, m: m.boya }), box([.23, 1.3, .05], [.02, .16, .03], 0xff8a14, .01, { m: m.boya }), box([.23, 1.42, .12], [.02, .05, .08], 0xff8a14, .01, { m: m.boya })] },
  tabela: { name: 'dur tabelası', flavor: 0, vox: .045, layer: .15, line: .012, vars: [0xc4141f], root: true, parts: [
    cyl([0, 1.2, 0], .05, 1.25, STEEL, { m: m.celik }), cyl([0, .06, 0], .16, .06, 0x8a8f98, { m: m.siva }), cyl([0, 2.45, .06], .46, .035, W, { d: 'z', m: m.boya }), cyl([0, 2.45, .1], .41, .05, 'V', { d: 'z', ...D, m: m.boya }),
    // DUR
    box([-.24, 2.45, .16], [.025, .13, .08], W, 0, D), box([-.19, 2.56, .16], [.05, .022, .08], W, 0, D), box([-.19, 2.34, .16], [.05, .022, .08], W, 0, D), box([-.135, 2.45, .16], [.025, .1, .08], W, 0, D),
    box([-.055, 2.46, .16], [.025, .12, .08], W, 0, D), box([.055, 2.46, .16], [.025, .12, .08], W, 0, D), box([0, 2.34, .16], [.07, .022, .08], W, 0, D),
    box([.145, 2.45, .16], [.025, .13, .08], W, 0, D), box([.2, 2.56, .16], [.05, .022, .08], W, 0, D), box([.2, 2.45, .16], [.05, .022, .08], W, 0, D), box([.25, 2.505, .16], [.022, .05, .08], W, 0, D), box([.225, 2.39, .16], [.024, .075, .08], W, 0, { ...D, rot: ['z', .45] })] },
  trafik: { name: 'trafik ışığı', flavor: 13, vox: .07, layer: .3, line: .014, vars: [0xf2a800], root: true, parts: [
    cyl([0, .1, 0], .26, .1, 0x23272f, { m: m.boya }), cyl([0, 2, 0], .1, 2, 0x23272f, { m: m.boya }), box([0, 3.9, .12], [.25, .68, .17], 'V', .07, { m: m.boya }),
    ...[[4.32, 0xff2418], [3.9, 0xffb010], [3.48, 0x18d860]].flatMap(([y, c]) => [cyl([0, y, .3], .17, .1, DARK, { d: 'z', ...D }), sph([0, y, .26], .125, c, { m: m.isik }), box([0, y + .17, .36], [.17, .022, .12], 'V', .015, { m: m.boya })])] },
  duba: { name: 'duba', flavor: 9, vox: .035, layer: .12, line: .008, vars: [0xff5a0c], parts: [
    box([0, .045, 0], [.24, .04, .24], 0x23272f, .02, { m: m.lastik }), cone([0, .4, 0], .18, .045, .34, 'V', { m: m.mat }), cyl([0, .42, 0], .3, .07, W, { ...D, m: m.mat }), cyl([0, .62, 0], .3, .035, W, { ...D, m: m.mat })] },
  // --- Parti ---
  parti: { name: 'parti masası', flavor: 2, vox: .045, layer: .17, line: .008, ink: .5, vars: [0xd9614f], parts: [
    box([0, .8, 0], [1.4, .045, .68], 'V', .03, { m: m.kareli }), box([0, .6, 0], [1.42, .22, .7], 'V', .04, { m: m.kareli }), cyl([1.15, .3, .5], .055, .32, 0xa8683c, { ...XZ, m: m.ahsap }),
    cyl([0, .87, 0], .46, .03, W, { m: m.boya }), cyl([0, 1.03, 0], .37, .16, 0xfbe3c8, { r: .05, m: m.krema }), cyl([0, 1.29, 0], .26, .13, 0xf5a7b4, { r: .05, m: m.krema }), cyl([0, 1.05, 0], .5, .035, 0xf08d9c, { ...D, m: m.krema }),
    ...[0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.257, x = Math.cos(a) * .16, z = Math.sin(a) * .16; return [cyl([x, 1.5, z], .025, .1, [0x4f9a94, 0xf0b13c][i % 2], { m: m.krema }), ell([x, 1.65, z], [.03, .055, .03], 0xffb040, { m: m.isik })]; }), sph([0, 1.47, 0], .07, 0xc92a26, { m: m.meyve, hard: true }),
    box([-.95, 1.05, -.1], [.24, .21, .22], 0x4f9a94, .02, { m: m.kumas }), box([-.95, 1.05, -.1], [.04, .3, .3], W, 0, D), box([-.95, 1.05, -.1], [.3, .3, .04], W, 0, D), ell([-.87, 1.31, -.1], [.09, .05, .05], W, { hard: true }), ell([-1.03, 1.31, -.1], [.09, .05, .05], W, { hard: true }),
    box([.95, .99, .1], [.27, .15, .2], 0xf0b13c, .02, { m: m.kumas }), box([.95, .99, .1], [.045, .3, .3], 0xc9473f, 0, D), ell([.95, 1.17, .1], [.08, .05, .1], 0xc9473f, { hard: true }),
    cyl([.55, .93, -.35], .07, .09, 0xd9614f, { m: m.boya }), cyl([-.5, .93, .4], .07, .09, 0x4f9a94, { m: m.boya }), cyl([.5, .86, .4], .2, .02, W, { m: m.boya })] },
  flama: { name: 'parti flaması', flavor: 12, vox: .06, layer: .2, line: 0, root: true, vars: [0xb5764a], parts: [
    cyl([3.4, 1.7, 0], .085, 1.75, 'V', { ...X, m: m.ahsap }), cyl([3.4, .06, 0], .24, .08, 'V', { ...X, m: m.ahsap }), sph([3.4, 3.5, 0], .13, 0xf0b13c, { ...X, m: m.boya }),
    ...[0, 1, 2, 3, 4, 5].map(i => { const f = x => 2.55 + .75 * (x / 3.4) ** 2, a = i * .5667, b = a + .5667, l = Math.hypot(.5667, f(b) - f(a)); return box([(a + b) / 2, (f(a) + f(b)) / 2, 0], [l / 2 + .02, .035, .04], W, .02, { ...X, rot: ['z', Math.atan2(f(b) - f(a), .5667)] }); }),
    ...Array.from({ length: 11 }, (_, i) => { const x = (i - 5) * .6; return tri([x, 2.56 + .75 * (x / 3.4) ** 2, 0], [.25, .52, .045], [0xd9614f, 0xf0b13c, 0x4f9a94, 0xf6e2bf, 0xf08d8d][i % 5], { m: m.kumas }); }),
    ...[[3.15, 4.35, .12, 0xd9614f], [3.6, 4.55, -.1, 0xf0b13c], [3.42, 4.05, .3, 0x4f9a94]].flatMap(([x, y, z, c]) => [ell([x, y, z], [.27, .33, .27], c, { ...X, hard: true, m: m.boya }), cyl([(x + 3.4) / 2, (y + 3.3) / 2, z / 2], .035, Math.max(.15, (y - 3.5) / 2), W, { ...X })])] }
};
// Yuvarlak hatli araba. k: govde parcalari birbirine yumusakca karisir; hard olanlar ayri parca gibi durur
const H = { hard: true }, F = { decal: true, mz: true, rot: ['y', -.42] };
TYPES.oto = { name: 'araba', flavor: 0, vox: .05, layer: .34, line: .013, ink: .9, k: .16, vars: [0xd40d14, 0x1f7f96, 0xeb9a1c, 0x55924e, 0xf3dfc0], parts: [
  // govde: alcak burun, siskin camurluklar
  box([0, .56, 0], [1.98, .25, .8], 'V', .2, { m: m.boya }), box([1.22, .78, 0], [.8, .15, .6], 'V', .14, { m: m.boya, rot: ['z', -.1] }), ell([1.25, .84, 0], [.85, .15, .27], 'V', { m: m.boya }),
  ell([1.34, .68, .62], [.74, .33, .3], 'V', { ...Z, m: m.boya }), ell([-1.28, .74, .62], [.78, .34, .31], 'V', { ...Z, m: m.boya }), box([-1.62, .86, 0], [.4, .15, .62], 'V', .13, { m: m.boya }), ell([-2, .97, 0], [.1, .05, .6], 'V', { m: m.boya }),
  // kabin
  box([-.42, 1.08, 0], [.98, .3, .66], 'V', .24, { m: m.boya }), ell([-.45, 1.25, 0], [.92, .2, .62], 'V', { m: m.boya }), ell([.5, 1.04, .84], [.1, .085, .13], 'V', { ...Z, m: m.boya }),
  // tekerlek yuvalari
  cyl([1.24, .37, .92], .47, .3, 0, { d: 'z', sub: true, ...Z }), cyl([-1.28, .37, .92], .47, .3, 0, { d: 'z', sub: true, ...Z }),
  // camlar: once siyah fitil, sonra cam
  box([.5, 1.18, 0], [.37, .2, .575], DARK, .08, { ...D, m: m.lastik }), box([.5, 1.18, 0], [.345, .175, .55], 0x2c5d8c, .06, { ...D, m: m.cam }), box([-1.46, 1.17, 0], [.3, .19, .53], DARK, .07, { ...D, m: m.lastik }), box([-1.46, 1.17, 0], [.3, .16, .5], 0x2c5d8c, .05, { ...D, m: m.cam }),
  box([-.43, 1.17, .8], [.76, .19, .3], DARK, .1, { ...D, ...Z, m: m.lastik }), box([-.02, 1.17, .8], [.31, .16, .3], 0x2c5d8c, .07, { ...D, ...Z, m: m.cam }), box([-.78, 1.17, .8], [.36, .16, .3], 0x2c5d8c, .07, { ...D, ...Z, m: m.cam }),
  // kaput cizgisi one dogru birlesir; kapi derzleri
  box([1.2, 1, .3], [.74, .4, .0125], DARK, 0, { ...D, ...Z, rot: ['y', .33], m: m.lastik }), box([.47, .72, .9], [.0085, .27, .3], DARK, 0, { ...D, ...Z, m: m.lastik }), box([-.42, .72, .9], [.0085, .3, .3], DARK, 0, { ...D, ...Z, m: m.lastik }),
  box([-.24, .86, .86], [.1, .022, .05], STEEL, .02, { ...Z, ...H, m: m.celik }), box([0, .35, .8], [.76, .05, .07], DARK, .04, { ...Z, ...H, m: m.lastik }),
  // tekerlekler
  cyl([1.24, .37, .72], .37, .13, 0x1b1820, { d: 'z', r: .08, ...Z, ...H, m: m.lastik }), cyl([-1.28, .37, .72], .37, .13, 0x1b1820, { d: 'z', r: .08, ...Z, ...H, m: m.lastik }),
  ...[1.24, -1.28].flatMap(x => [cyl([x, .37, .84], .255, .12, STEEL, { d: 'z', ...D, ...Z, m: m.celik }), cyl([x, .37, .84], .215, .13, 0x3a3e4c, { d: 'z', ...D, ...Z, m: m.celik }), ...[0, 1.0472, 2.0944].map(a => box([x, .37, .84], [.22, .027, .13], STEEL, 0, { ...D, ...Z, rot: ['z', a], m: m.celik })), cyl([x, .37, .84], .07, .16, 0xe8e9ee, { d: 'z', ...D, ...Z, m: m.celik })]),
  // farlar: siyah cerceve, mavi-gri yatak, beyaz halka, mavi mercek, turuncu sinyal
  ell([1.8, .67, .57], [.25, .24, .32], 'V', { ...Z, m: m.boya }), ell([2, .67, .56], [.4, .222, .312], DARK, { ...F, m: m.lastik }), ell([2, .67, .56], [.42, .192, .282], 0x8c9fc0, { ...F, m: m.cam }), box([1.94, .67, .745], [.4, .118, .046], 0xff7a0c, .02, { ...F, m: m.sade }),
  cyl([2, .655, .5], .138, .3, 0xf6ead8, { d: 'x', ...F, m: m.sade }), cyl([2, .645, .49], .086, .3, 0x3f8fb4, { d: 'x', ...F, m: m.cam }), box([2, .812, .53], [.3, .011, .13], 0xffffff, 0, { ...F, m: m.isik }), box([2, .7, .455], [.3, .011, .03], 0xffffff, 0, { ...F, m: m.isik }),
  // izgara: petek delikli siyah plaka
  box([1.93, .64, 0], [.09, .165, .2], DARK, .06, { ...H, m: m.lastik }), box([1.95, .64, 0], [.2, .13, .165], 0x3c4356, .03, { ...D, m: m.lastik }),
  cyl([1.95, .64, 0], .021, .2, 0x14121a, { d: 'x', ...D, m: m.lastik, rep: [0, .06, .066], lim: [0, 2, 2] }), cyl([1.95, .67, .033], .021, .2, 0x14121a, { d: 'x', ...D, m: m.lastik, rep: [0, .06, .066], lim: [0, 2, 2] }),
  box([1.93, .345, 0], [.1, .055, .56], DARK, .045, { ...H, m: m.lastik }), box([2.02, .41, 0], [.05, .06, .2], W, .015, { ...H, m: m.sade }),
  // arka
  box([-1.93, .36, 0], [.1, .06, .6], DARK, .05, { ...H, m: m.lastik }), ell([-1.94, .74, .56], [.1, .11, .2], 0xa30a12, { ...Z, ...H, m: m.cam }), ell([-2.02, .74, .5], [.1, .05, .06], 0xffe6c8, { ...D, ...Z, m: m.isik }), box([-2.02, .55, 0], [.06, .065, .2], W, .015, { ...H, m: m.sade })] };

// --- Buyuk kasabanin yapilari ---
const RED = 0xd23a34, TEAL = 0x2f8a92, GOLD = 0xe9ad34, CREAM = 0xfff1da, TAU = Math.PI * 2;
const ringOf = (n, f, o = 0) => Array.from({ length: n }, (_, i) => f(i / n * TAU + o, i)).flat();
Object.assign(TYPES, {
  gokdelen: { name: 'gökdelen', flavor: 5, vox: .5, layer: 2.8, line: .07, ink: .45, win: [2.4, 2.9, .5, 2.4, .5], root: true, vars: [0x5d86a6, 0xd9a47c, 0x7fa79a], parts: [
    box([0, 2.9, 0], [7.4, 3.2, 7.4], 0xb9a596, .2, { m: m.siva }), box([0, 28, 0], [6.1, 22.4, 6.1], 'V', .3, { m: m.siva }), box([0, 54.6, 0], [4.5, 5, 4.5], 'V', .3, { m: m.siva }), box([0, 50.6, 0], [6.5, .5, 6.5], W, .15, { m: m.siva }), box([0, 59.8, 0], [4.9, .5, 4.9], W, .15, { m: m.siva }),
    box([0, 29, 0], [1.02, 1.22, 9], W, .05, { ...D, m: m.sade, rep: [2.4, 2.9, 0], lim: [2, 7, 0] }), box([0, 29, 0], [9, 1.22, 1.02], W, .05, { ...D, m: m.sade, rep: [0, 2.9, 2.4], lim: [0, 7, 2] }),
    box([0, 29, 0], [.86, 1.06, 9.2], GLASS, .04, { ...D, m: m.pencere, rep: [2.4, 2.9, 0], lim: [2, 7, 0] }), box([0, 29, 0], [9.2, 1.06, .86], GLASS, .04, { ...D, m: m.pencere, rep: [0, 2.9, 2.4], lim: [0, 7, 2] }),
    box([0, 55.1, 0], [.86, 1.7, 7], GLASS, .04, { ...D, m: m.pencere, rep: [2.4, 0, 0], lim: [1, 0, 0] }), box([0, 55.1, 0], [7, 1.7, .86], GLASS, .04, { ...D, m: m.pencere, rep: [0, 0, 2.4], lim: [0, 0, 1] }),
    box([4.6, 2.9, 7], [1.7, 1.7, 1], GLASS, .08, { ...D, ...X, m: m.pencere }), box([7, 2.9, 0], [1, 1.7, 5.4], GLASS, .08, { ...D, ...X, m: m.pencere }), box([0, 2.2, 7.4], [1.8, 2.1, .6], 0x3b3140, .1, { m: m.boya }), box([0, 2, 7.9], [1.4, 1.8, .5], 0xffc27a, .05, { ...D, m: m.pencere }), box([0, 4.6, 8.2], [2.8, .25, 1.6], RED, .1, { m: m.kumas }),
    // cati: bahce, anten
    box([0, 60.7, 0], [2.6, .7, 2.6], 0x8b7a78, .1, { m: m.siva }), cone([0, 65, 0], .95, .45, 3.8, STEEL, { m: m.celik }), sph([0, 69.2, 0], .95, 0xff4a30, { m: m.isik }), sph([5.2, 51.6, 5.2], 1.05, 0x5d8a34, { ...XZ, m: m.yaprak })] },
  donmedolap: { name: 'dönme dolap', flavor: 8, vox: .3, layer: 1.3, line: .04, ink: .5, root: true, vars: [0xf6e6cc], parts: [
    cyl([0, 16.5, 1.9], 13.2, .42, 'V', { d: 'z', ...Z, r: .1, m: m.boya }), cyl([0, 16.5, 0], 12.2, 4, 0, { d: 'z', sub: true }),
    ...[0, 1, 2, 3].map(i => box([0, 16.5, 1.9], [12.6, .33, .33], i % 2 ? RED : TEAL, .06, { ...Z, rot: ['z', i * Math.PI / 4], m: m.boya })), cyl([0, 16.5, 1.9], 5.6, .4, GOLD, { d: 'z', ...Z, ...D, m: m.boya }),
    cyl([0, 16.5, 0], 1.5, 2.6, GOLD, { d: 'z', r: .3, m: m.boya }), cyl([0, 16.5, 0], .6, 4.6, STEEL, { d: 'z', m: m.celik }),
    ...ringOf(8, (a, i) => { const x = Math.cos(a) * 12.7, y = 16.5 + Math.sin(a) * 12.7, c = [RED, TEAL, GOLD, 0xf08a9c][i % 4]; return [cyl([x, y, 0], .33, 2.2, STEEL, { d: 'z', m: m.celik }), box([x, y - .75, 0], [.33, .8, .33], STEEL, .05, { m: m.celik }), box([x, y - 2.5, 0], [1.25, .75, 1.2], c, .3, { m: m.boya }), box([x, y - 1.25, 0], [1.4, .22, 1.3], CREAM, .15, { m: m.boya }), box([x, y - 1.75, 0], [.95, .3, .9], 0xfff1da, .1, { m: m.sade })]; }, Math.PI / 8),
    ...[1, -1].map(s => box([s * 3.9, 8.1, 3.9], [.5, 9.2, .42], CREAM, .1, { ...Z, rot: ['z', s * .47], m: m.boya })), box([0, .3, 0], [9.6, .55, 5.6], 0xc98a48, .1, { m: m.ahsap }), box([0, 1.4, 5.2], [2, .9, .3], RED, .1, { m: m.boya }),
    sph([0, 16.5, 2.4], .3, 0xffe6a0, { ...D, m: m.isik }), ...ringOf(16, a => sph([Math.cos(a) * 12.7, 16.5 + Math.sin(a) * 12.7, 2.3], .36, 0xffd98a, { ...Z, ...D, m: m.isik }))] },
  atlikarinca: { name: 'atlıkarınca', flavor: 12, vox: .13, layer: .7, line: .02, ink: .5, vars: [RED, TEAL], parts: [
    cyl([0, .25, 0], 5.6, .32, CREAM, { r: .1, m: m.boya }), cyl([0, .3, 0], 5.2, .4, 0xc98a48, { ...D, m: m.ahsap }), cyl([0, 2.9, 0], 1.15, 2.6, GOLD, { m: m.boya }), cyl([0, 2.9, 0], 1.3, .9, 'V', { ...D, m: m.boya }),
    cyl([0, 5.3, 0], 5.8, .42, CREAM, { r: .1, m: m.boya }), cone([0, 6.75, 0], 6, .35, 1.15, 'V', { m: m.kumas }), ...[0, 1, 2, 3].map(i => box([0, 6.8, 0], [7, 1.3, .62], CREAM, 0, { ...D, rot: ['y', i * Math.PI / 4], m: m.kumas })), sph([0, 8.1, 0], .42, GOLD, { m: m.celik }),
    ...ringOf(16, a => sph([Math.cos(a) * 5.8, 5.3, Math.sin(a) * 5.8], .2, 0xffd98a, { ...D, m: m.isik })),
    ...ringOf(8, (a, i) => { const r = i % 2 ? 3.1 : 4.4, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 1.75 + (i % 3) * .28, c = [CREAM, 0x8a4f30, 0xf0b6c0][i % 3], tx = -Math.sin(a), tz = Math.cos(a), R = o => ({ rot: ['y', -(a + Math.PI / 2)], ...o });
      return [cyl([x, 2.9, z], .15, 2.5, GOLD, { m: m.celik }), ell([x, y, z], [.78, .4, .34], c, R({ m: m.boya })), ell([x + tx * .8, y + .5, z + tz * .8], [.3, .52, .22], c, R({ m: m.boya })), ell([x + tx * 1.02, y + .88, z + tz * 1.02], [.38, .2, .19], c, R({ m: m.boya })), box([x, y + .3, z], [.3, .16, .38], [RED, TEAL, GOLD][i % 3], .06, R({ m: m.kumas })), ...[.45, -.45].map(k => cyl([x + tx * k, y - .55, z + tz * k], .14, .42, c, { m: m.boya }))]; })] },
  degirmen: { name: 'yel değirmeni', flavor: 10, vox: .22, layer: 1.1, line: .035, ink: .45, win: [2, 3, 0, 2, 0], root: true, vars: [0xf7ead2], parts: [
    cyl([0, .5, 0], 3.9, .7, 0xa89387, { m: m.tugla }), cone([0, 6.6, 0], 3.5, 2.3, 5.9, 'V', { m: m.siva }), cyl([0, 12.6, 0], 2.7, .3, 0x8a5638, { m: m.ahsap }), cone([0, 14.2, 0], 2.75, .3, 1.5, 0xc2473a, { m: m.kiremit }), sph([0, 15.8, 0], .35, GOLD, { m: m.celik }),
    box([0, 1.8, 3.4], [.95, 1.7, .5], WOOD, .05, { m: m.ahsap }), box([0, 1.7, 3.8], [.72, 1.4, .4], TEAL, .04, { ...D, m: m.sade }), box([0, 6.3, 3.1], [.62, .8, .5], W, .05, { m: m.sade }), box([0, 6.3, 3.5], [.44, .6, .4], GLASS, .03, { ...D, m: m.pencere }), box([3.1, 5.4, 0], [.5, .8, .62], W, .05, { ...X, m: m.sade }), box([3.5, 5.4, 0], [.4, .6, .44], GLASS, .03, { ...D, ...X, m: m.pencere }),
    cyl([0, 12.2, 3], .42, 1.5, 0x6b4630, { d: 'z', m: m.ahsap }), cyl([0, 12.2, 4.2], .75, .4, GOLD, { d: 'z', r: .15, m: m.boya }),
    ...[.42, .42 + Math.PI / 2].flatMap(a => [box([0, 12.2, 4.2], [7.6, .24, .24], 0x6b4630, .04, { rot: ['z', a], m: m.ahsap }), ...[1, -1].map(s => box([Math.cos(a) * 4.6 * s - Math.sin(a) * .62 * s, 12.2 + Math.sin(a) * 4.6 * s + Math.cos(a) * .62 * s, 4.2], [2.8, .75, .17], CREAM, .03, { rot: ['z', a], m: m.kumas })), ...[1, -1].map(s => box([Math.cos(a) * 4.6 * s, 12.2 + Math.sin(a) * 4.6 * s, 4.3], [.06, 2, .3], 0x8a5638, 0, { ...D, soft: 1, rot: ['z', a], rep: [.9, 0, 0], lim: [3, 0, 0] }))])] },
  ahir: { name: 'ahır', flavor: 0, vox: .22, layer: 1.2, line: .04, ink: .45, root: true, vars: [0xb5322b, 0x9c4a2a], parts: [
    box([0, .25, 0], [5.5, .45, 7.2], 0xa89387, .06, { m: m.tugla }), box([0, 2.9, 0], [5.2, 2.6, 6.9], 'V', .05, { m: m.kaplama }), gab([0, 5.4, 0], [6.9, 4.1, 5.3], 'V', { rot: ['y', Math.PI / 2], m: m.kaplama }),
    box([3.05, 7.55, 0], [3.65, .17, 7.5], 0x4a4f68, .05, { ...X, rot: ['z', -.658], m: m.kiremit }), box([0, 9.6, 0], [.24, .2, 7.55], 0x363b52, .08, { m: m.mat }),
    box([0, 2.25, 6.95], [2.2, 2.2, .16], W, .04, { m: m.sade }), box([0, 2.25, 7.1], [1.95, 1.95, .25], 'V', .03, { ...D, m: m.ahsap }), box([.98, 2.25, 7.1], [2.6, .13, .3], W, 0, { ...D, ...X, rot: ['z', 1.1], m: m.sade }), box([0, 2.25, 7.1], [.1, 2.1, .3], W, 0, { ...D, m: m.sade }),
    box([0, 6.6, 6.95], [.95, .95, .16], W, .04, { m: m.sade }), box([0, 6.6, 7.1], [.74, .74, .25], 0x3a2418, .03, { ...D, m: m.ahsap }), box([5.25, 3, 0], [.14, .75, .85], W, .04, { ...X, m: m.sade, rep: [0, 0, 3.6], lim: [0, 0, 1] }), box([5.4, 3, 0], [.25, .55, .65], GLASS, .02, { ...D, ...X, m: m.pencere, rep: [0, 0, 3.6], lim: [0, 0, 1] }),
    cyl([8.1, 4.8, -2.6], 2.1, 4.9, 0xd9d3c6, { m: m.siva }), ell([8.1, 9.7, -2.6], [2.15, 1.9, 2.15], 0x9fb1bd, { m: m.celik }), cyl([8.1, 4.8, -2.6], 2.3, .1, 0x8a8f98, { ...D, rep: [0, 1.6, 0], lim: [0, 2, 0], m: m.celik })] },
  fener: { name: 'deniz feneri', flavor: 8, vox: .24, layer: 1.2, line: .04, ink: .45, root: true, vars: [0xfaf0de], parts: [
    ell([0, .2, 0], [5, 1.4, 4.6], 0x9a8a80, { m: m.siva }), cone([0, 9.4, 0], 3, 1.9, 8.6, 'V', { m: m.siva }), cyl([0, 5, 0], 4, 1.7, RED, { ...D, m: m.boya }), cyl([0, 11.8, 0], 4, 1.7, RED, { ...D, m: m.boya }),
    cyl([0, 18.2, 0], 2.9, .28, 0x2c2a34, { m: m.boya }), cyl([0, 20, 0], 1.55, 1.7, 0xffdf8c, { m: m.isik }), ...ringOf(6, a => cyl([Math.cos(a) * 1.6, 20, Math.sin(a) * 1.6], .24, 1.7, 0x2c2a34, { m: m.boya })), ...ringOf(10, a => cyl([Math.cos(a) * 2.65, 18.95, Math.sin(a) * 2.65], .2, .65, W, { m: m.boya })),
    cyl([0, 21.8, 0], 2, .22, 0x2c2a34, { m: m.boya }), cone([0, 22.9, 0], 2, .25, 1, RED, { m: m.boya }), sph([0, 24.1, 0], .4, GOLD, { m: m.celik }), box([0, 2.7, 2.8], [.8, 1.5, .5], 0x56433c, .06, { m: m.ahsap }), box([0, 8.4, 2.4], [.45, .7, .5], 0xffb85a, .04, { ...D, m: m.isik }), box([0, 15, 2.2], [.42, .6, .5], 0xffb85a, .04, { ...D, m: m.isik })] },
  yelkenli: { name: 'yelkenli', flavor: 13, vox: .15, layer: .8, line: .03, ink: .5, yuzer: true, vars: [RED, 0x2f6fb8, GOLD], parts: [
    ell([0, 1.05, 0], [4.4, 1.7, 1.55], 'V', { m: m.boya }), box([0, 2.6, 0], [6, 1.2, 3], 0, 0, { sub: true }), box([0, 1.3, 0], [3.5, .16, 1.25], 0xc98a48, .05, { m: m.ahsap }), ell([0, 1.05, 0], [4.6, .3, 1.8], W, { ...D, m: m.boya }), box([-1.5, 1.7, 0], [1, .4, .75], W, .12, { m: m.boya }), box([-1.5, 1.75, 0], [.7, .18, .9], GLASS, .05, { ...D, m: m.cam }),
    cyl([.35, 5.6, 0], .2, 4.6, 0x8a5638, { m: m.ahsap }), box([-1.15, 2.7, 0], [1.75, .16, .16], 0x8a5638, .05, { m: m.ahsap }), tri([-1.2, 2.9, 0], [1.5, 6.4, .17], CREAM, { rot: ['z', Math.PI], m: m.kumas }), tri([1.7, 2.1, 0], [1.3, 5, .17], 'V', { rot: ['z', Math.PI], m: m.kumas }), cyl([1.7, 1.8, 0], .17, .6, 0x8a5638, { m: m.ahsap }), box([-1.2, 4.2, 0], [2, .22, .4], 'V', 0, { ...D, m: m.kumas }), box([.75, 10, 0], [.42, .24, .16], RED, .04, { m: m.kumas })] },
  balon: { name: 'sıcak hava balonu', flavor: 9, vox: .19, layer: 1, line: .025, ink: .45, vars: [RED, TEAL, 0xf0a030], parts: [
    box([0, .75, 0], [.95, .75, .95], 0xa8683c, .12, { m: m.ahsap }), box([0, 1.45, 0], [1.05, .14, 1.05], 0x6b3a1a, .08, { m: m.kumas }), cyl([.82, 2.6, .82], .2, 1.35, 0x8a5638, { ...XZ, m: m.ahsap }), cyl([0, 3.95, 0], 1.3, .25, 0x6b3a1a, { m: m.kumas }), cone([0, 5.3, 0], 1.3, 3.4, 1.4, CREAM, { m: m.kumas }), ell([0, 9.2, 0], [4.3, 4.6, 4.3], CREAM, { m: m.kumas }),
    ...[0, 1, 2, 3].map(i => box([0, 9, 0], [6, 6, .85], 'V', 0, { ...D, rot: ['y', i * Math.PI / 4 + .2], m: m.kumas })), cyl([0, 8.2, 0], 5, .42, GOLD, { ...D, m: m.kumas }), sph([1.1, .75, 0], .4, 0xc98a48, { ...X, ...D, m: m.kumas })] },
  balya: { name: 'saman balyası', flavor: 4, vox: .07, layer: .3, line: .012, vars: [0xe2b04a], parts: [
    cyl([0, .8, 0], .8, .62, 'V', { d: 'x', r: .08, m: m.kumas }), cyl([.7, .8, 0], .5, .1, 0xb9822c, { d: 'x', ...D, ...X, soft: 1 }), cyl([.3, .8, 0], .9, .025, 0x9c5a2c, { d: 'x', ...D, ...X })] },
  cesme: { name: 'havuz', flavor: 11, vox: .14, layer: .7, line: .025, ink: .45, vars: [0xe9dcc8], parts: [
    cyl([0, .55, 0], 4.3, .6, 'V', { r: .12, m: m.siva }), cyl([0, 1.1, 0], 3.8, .3, 0, { sub: true }), cyl([0, .85, 0], 3.8, .12, 0x3f9fc4, { ...D, m: m.cam }), cone([0, 1.7, 0], .75, .5, 1, 'V', { m: m.siva }), cone([0, 2.75, 0], .7, 1.9, .3, 'V', { m: m.siva }), cyl([0, 3.05, 0], 1.6, .12, 0x3f9fc4, { ...D, m: m.cam }), cone([0, 3.5, 0], .4, .28, .6, 'V', { m: m.siva }), cone([0, 4.2, 0], .4, 1, .22, 'V', { m: m.siva }), ell([0, 4.75, 0], [.5, .6, .5], 0x8fd0e8, { m: m.cam })] }
});
TYPES.ordek.yuzer = true;
TYPES.ofis.vars.push(0xb9705a, 0xd9c4a2);
