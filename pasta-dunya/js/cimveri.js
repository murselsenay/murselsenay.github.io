// Cimin nerede cikacagi ve cicekler. Butun dunya icin doku tutulmaz: oyuncunun cevresinde 128 m'lik kayan pencere, 8 m'lik bloklarla dolar.
// Pencere kendine sarilir (texel = sutun mod 256) ve 1536 m pencereye tam bolunur: dunyanin dikis yerinde de kesintisizdir.
import { rng } from '../shared/world.js';
import { BOY, YARI } from '../shared/kure.js';
const { min, max, floor, sin, cos, sqrt } = Math;
export const GN = 256, MN = 512, BL = 8, BW = BOY / BL, PB = 128 / BL; // GN: yarim metrelik doku, MN: ceyrek metrelik maske, BW: dunyada, PB: pencerede bir kenardaki blok
export const isOpen = (world, x, z) => world.terrain.sample(x, world.origHeight(x, z) - .11, z) < 0;
// Cim olmayan yerlere uzaklik (eksi: yol, kaldirim, gol, tarla)
export function acik(P, x, z) {
  const yz = P.yuzey(x, z); if (yz !== 0 && yz !== 9 && yz !== 12) return -.6;
  let d = min(P.roadDist(x, z) - 2.1, P.lakeDist(x, z) - .9); for (const p of P.pave || []) d = min(d, P.kutu(x, z, p)); for (const p of P.field || []) d = min(d, P.kutu(x, z, p)); return max(-2, min(4, d));
}
// (bx, bz) blogunu dokulara yazar, ciceklerini dondurur: [x, y, z, boy, donus, renk, ...]. D: yukseklik ve aciklik, M: yenmemis mi
export function blok(world, bx, bz, D, M) {
  const P = world.plan, x0 = bx * BL - YARI, z0 = bz * BL - YARI, n = BL * 2, m = BL * 4, fl = []; let cim = false;
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) { const x = x0 + i / 2, z = z0 + k / 2, o = 2 * ((bx * n + i & GN - 1) + GN * (bz * n + k & GN - 1)), a = acik(P, x, z); D[o] = world.origHeight(x, z); D[o + 1] = a; if (a > -.5) cim = true; }
  for (let k = 0; k < m; k++) for (let i = 0; i < m; i++) M[(bx * m + i & MN - 1) + MN * (bz * m + k & MN - 1)] = cim && isOpen(world, x0 + i / 4, z0 + k / 4) ? 255 : 0;
  if (!cim) return fl; const R = rng(bx * 977 + bz * 13 + 5), q = floor(R() * R() * 4.2);
  for (let j = 0; j < q; j++) {
    const cx = x0 + 1 + R() * (BL - 2), cz = z0 + 1 + R() * (BL - 2), hue = floor(R() * 6), sayi = 4 + floor(R() * 6); for (let i = 0; i < sayi; i++) {
      const a = R() * 6.283, r = sqrt(R()) * 1.1, x = cx + cos(a) * r, z = cz + sin(a) * r, s = .7 + R() * .5, don = R() * 6.3, y = world.origHeight(x, z); if (acik(P, x, z) < .15 || world.terrain.sample(x, y - .12, z) >= 0) continue; fl.push(x, y, z, s, don, hue);
    }
  }
  return fl;
}
