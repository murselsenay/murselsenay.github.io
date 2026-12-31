// Ufak esyalar (harita 6): pazar, liman, bahce ve sokak kalabaligi. 1x boydaki oyuncunun ilk lokmalari
import { MAT as m, box, cyl, sph, ell, cone } from './types.js';
const D = { decal: true }, X = { mx: true }, Z = { mz: true }, XZ = { mx: true, mz: true }, AHSAP = 0xb98a54, KOYU = 0x7d5630, W = 0xf4ecdc;
export const UFAK = {
  koli: { name: 'koli', flavor: 1, vox: .02, layer: .2, line: .006, ink: .3, vars: [0xc89a64, 0xb98650, 0xd3aa78, 0xc0925e], parts: [
    box([0, .27, 0], [.4, .27, .3], 'V', .015, { m: m.sade }), box([0, .27, 0], [.41, .3, .035], 0xe3cfa0, 0, { ...D, m: m.plastik }), box([.41, .3, .13], [.03, .09, .1], W, 0, { ...D, m: m.sade }), box([0, .545, 0], [.4, .012, .003], KOYU, 0, D),
    box([-.05, .67, .02], [.2, .13, .16], 'V', .012, { m: m.sade, rot: ['y', .35] }), box([-.05, .67, .02], [.03, .15, .18], 0xc9483c, 0, { ...D, m: m.kumas, rot: ['y', .35] })] },
  kasa6: { name: 'meyve kasası', flavor: 12, vox: .018, layer: .16, line: .006, ink: .3, vars: [0xc23a2c, 0xe08a2a, 0x7da43a, 0xd9b23a, 0x7a3a6a], parts: [
    box([0, .06, 0], [.4, .025, .27], AHSAP, .01, { m: m.ahsap }), box([0, .19, .27], [.42, .055, .016], AHSAP, .008, { ...Z, m: m.ahsap, rep: [0, .15, 0], lim: [0, 1, 0] }), box([.41, .19, 0], [.016, .055, .27], AHSAP, .008, { ...X, m: m.ahsap, rep: [0, .15, 0], lim: [0, 1, 0] }), box([.385, .2, .245], [.028, .2, .028], KOYU, .008, { ...XZ, m: m.ahsap }),
    box([0, .22, 0], [.37, .13, .24], 'V', .05, { m: m.meyve }), sph([0, .37, 0], .088, 'V', { m: m.meyve, rep: [.165, 0, .16], lim: [2, 0, 1] }), sph([.02, .45, .02], .085, 'V', { m: m.meyve, rep: [.17, 0, .17], lim: [1, 0, 0] })] },
  fici: { name: 'fıçı', flavor: 3, vox: .022, layer: .24, line: .008, ink: .3, k: .02, vars: [0x9a6a3a, 0x86572c, 0x3f6f8f, 0xb8452f], parts: [
    cyl([0, .45, 0], .29, .45, 'V', { m: m.ahsap }), ell([0, .45, 0], [.345, .62, .345], 'V', { m: m.ahsap, hard: 1 }), box([0, 1.2, 0], [.6, .3, .6], 0, 0, { sub: true }), box([0, -.3, 0], [.6, .3, .6], 0, 0, { sub: true }),
    cyl([0, .2, 0], .347, .03, 0x54585e, { m: m.celik, rep: [0, .5, 0], lim: [0, 1, 0] }), cyl([0, .45, 0], .354, .02, 0x54585e, { m: m.celik }), cyl([0, .9, 0], .25, .02, KOYU, { ...D, m: m.ahsap }), cyl([.12, .9, 0], .035, .03, 0x2d2620, D)] },
  cuval: { name: 'un çuvalları', flavor: 5, vox: .022, layer: .2, line: .006, ink: .25, k: .05, vars: [0xd9c49a, 0xe6dcc6, 0xc7ab78], parts: [
    ell([-.24, .16, .02], [.34, .19, .24], 'V', { m: m.kumas }), ell([.3, .16, -.03], [.32, .18, .25], 'V', { m: m.kumas }), ell([.03, .42, 0], [.35, .17, .24], 'V', { m: m.kumas }), box([.03, .42, .2], [.13, .09, .1], 0x7b3b2a, .02, { ...D, m: m.kumas }), box([.39, .45, 0], [.04, .05, .09], 'V', .02, { m: m.kumas }), box([0, -.2, 0], [1, .2, 1], 0, 0, { sub: true })] },
  palet: { name: 'yüklü palet', flavor: 15, vox: .028, layer: .28, line: .008, ink: .3, vars: [0xc89a64, 0x8fa8b8, 0xd8cdb4, 0xb5563c], parts: [
    box([0, .15, 0], [.6, .022, .055], AHSAP, .006, { m: m.ahsap, rep: [0, 0, .17], lim: [0, 0, 3] }), box([0, .07, 0], [.07, .07, .56], KOYU, .01, { m: m.ahsap, rep: [.52, 0, 0], lim: [1, 0, 0] }),
    box([0, .4, 0], [.54, .225, .5], 'V', .02, { m: m.sade }), box([-.03, .84, .01], [.5, .215, .47], 'V', .02, { m: m.sade }), box([0, .4, 0], [.007, .23, .52], KOYU, 0, { ...D, rep: [.36, 0, 0], lim: [1, 0, 0] }), box([0, .4, 0], [.55, .23, .006], KOYU, 0, D), box([-.03, .84, 0], [.006, .22, .5], KOYU, 0, D), box([0, .624, 0], [.56, .008, .52], KOYU, 0, D),
    box([.25, .62, 0], [.022, .45, .56], 0x2f5fa0, 0, { ...D, ...X, m: m.plastik })] },
  saksi6: { name: 'çiçekli saksı', flavor: 13, vox: .02, layer: .2, line: .006, ink: .25, k: .03, leaf: [.11, .06, 0], bloom: [.3, 0xe86a7c], vars: [0xb5613c, 0x8d9296, 0x4f6f78, 0xd8cdb8], parts: [
    cone([0, .23, 0], .2, .3, .23, 'V', { m: m.siva, hard: 1 }), cyl([0, .44, 0], .33, .045, 'V', { m: m.siva, hard: 1 }), cyl([0, .49, 0], .285, .03, 0x3b2618, { ...D, m: m.sade }), ell([0, .68, 0], [.32, .25, .3], 0x4c7a34, { m: m.yaprak }), ell([.14, .84, .06], [.19, .17, .19], 0x5b8a3c, { m: m.yaprak }), ell([-.15, .78, -.08], [.2, .17, .2], 0x44702f, { m: m.yaprak })] }
};
