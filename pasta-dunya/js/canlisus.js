// Yalniz sus: kelebekler, dusen yapraklar, baca dumani, bayraklar, ucurtmalar. Sayilmaz, yenmez; sunucu saatinden hesaplanir.
import { sarf } from '../shared/kure.js';
import { karma } from '../shared/canlilar.js';
import { yapraklar, bezler, dumanlar } from './canliparca.js';
const { sin, cos, abs, max, min, floor, atan2, sqrt, PI } = Math, TAU = PI * 2, RUZGAR = [.8, .35];
const yumus = (x, a, b) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, kes = x => x - floor(x), sec = (L, u) => L[min(L.length - 1, u * L.length | 0)];
const KANAT = [0xe08a2a, 0xf2ead0, 0x5a8ec0, 0xd9c043, 0xb04a3a], BAYRAK = [0xb5392f, 0x2f6188, 0xd9a02f, 0x3f7a55];
// Bacalar: turun yerel ekseninde duman cikan nokta
const BACA = { ev1: [-6.35, 6.3, -.4], ev2: [4.1, 10.05, 0], dagevi: [-4.35, 7.2, -1.9], kulubekar: [-1.2, 5.1, -1.1], ev: [1.5, 6.2, 0] };

export class Sus {
  constructor(kok, world, gorur, gozle) {
    this.kok = kok; this.world = world; this.gorur = gorur; this.gozle = gozle; this.yuk = (x, z) => world.origHeight(x, z); this.eye = [0, 0, 0]; this.o = [0, 0, 0]; this.q = { ucan: 90, duman: 90 }; this.agaclar = world.objects.filter(o => o && !o.gone && (o.t === 'akagac' || o.t === 'cinar')); this.yakinAgac = []; this.hucre = [NaN, NaN]; this.kelebek = [];
    this.baca = []; for (const o of world.objects) { const b = o && !o.gone && BACA[o.t]; if (!b || karma(o.id, 77) > .5) continue; const y = o.yaw ?? 2 * atan2(o.q[1], o.q[3]), c = cos(y), s = sin(y); this.baca.push({ o, vol: o.vol, x: o.x + c * b[0] + s * b[2], y: o.y + b[1], z: o.z - s * b[0] + c * b[2], no: o.id }); }
    this.duman = dumanlar(420); this.duman.mesh.renderOrder = 3; kok.add(this.duman.mesh); this.ucan = yapraklar(150); kok.add(this.ucan.mesh); this.bezKur(world.plan);
  }
  // Kaos ve taşıt dumanlari bu cagridan sonra eklenir, bitir() yukler
  tick(t, S, eye) { this.eye = eye; this.S = S; this.ucanTick(t, S); this.dumanTick(t, S); this.bezTick(t, S); }
  bitir() { this.duman.bitir(); }
  bulut(x, y, z, t, no, n, r, omur, renk, sa, hiz) { const K = this.duman; for (let j = 0; j < n; j++) { const u = kes(t / omur + j / n + karma(no, 1)), g = u * omur, w = K.yaz(x + RUZGAR[0] * g * .8 * u + r * .5 * sin(j * 2.1 + no), y + g * hiz * (1 - u * .3), z + RUZGAR[1] * g * .8 * u + r * .5 * cos(j * 1.7 + no), j + no, r * (.5 + u * 2.3)); if (w < 0) return; K.koy('iA', w, sa * yumus(u, 0, .12) * (1 - u), j * 3.1 + g, 0, 0); K.koy('iC', w, renk, 0, 0, 0); } }
  damla(x, y, z, r, sa, no) { const w = this.duman.yaz(x, y, z, no, r); if (w < 0) return; this.duman.koy('iA', w, sa, no * 1.7, 0, 0); this.duman.koy('iC', w, 0xd6ecf5, 0, 0, 0); }
  ucanTick(t, S) {
    const K = this.ucan, e = this.eye, o = this.o; K.basla(); if (S < 10) {
      const cx = floor(e[0] / 9), cz = floor(e[2] / 9), W = this.world; if (cx !== this.hucre[0] || cz !== this.hucre[1]) { this.hucre[0] = cx; this.hucre[1] = cz; this.kelebek.length = 0; for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) for (let j = 0; j < 2; j++) { const no = (cx + i) * 7349 + (cz + k) * 919 + j * 37, x = (cx + i + karma(no, 1)) * 9, z = (cz + k + karma(no, 2)) * 9, y = W.plan.yuzey?.(x, z); if ((y === 0 || y === 3 || y === 12) && karma(no, 3) < (y === 3 ? .8 : .5)) this.kelebek.push({ x, z, y: this.yuk(x, z), no, c: sec(KANAT, karma(no, 4)) }); }
        this.yakinAgac.length = 0; for (const a of this.agaclar) if (!a.gone && abs(sarf(a.wx - e[0])) < 34 && abs(sarf(a.wz - e[2])) < 34) this.yakinAgac.push(a); }
      const n = this.q.ucan, B = this.kelebek; for (let i = 0; i < B.length && K.c < n * .5; i++) { const b = B[i], w = t * .55 + b.no, x = b.x + 2.6 * sin(w) + .7 * sin(w * 3.7), z = b.z + 2.6 * cos(w * .83) + .7 * cos(w * 4.3), dx = 2.6 * cos(w) + 2.6 * cos(w * 3.7), dz = -2.16 * sin(w * .83) - 3 * sin(w * 4.3), y = b.y + .75 + .45 * sin(w * 2.1) + .12 * sin(w * 9); if (W.terrain.sample(b.x, b.y - .4, b.z) >= 0 || !this.gorur(x, y, z, .4)) continue; const q = K.yaz3(x, y, z, atan2(dx, dz), -.25, 0, .13 * (1 - yumus(S, 6, 10))); if (q < 0) break; K.koy('iA', q, t * 19 + b.no, .55, .85, 1); K.koy('iC', q, b.c, 0x2a1d18, 0, 0); }
      for (let i = 0; i < this.yakinAgac.length && K.c < n; i++) { const a = this.yakinAgac[i]; if (a.gone) continue; const c = a.p.type.vars[a.v], R = max(a.ax, a.az); for (let j = 0; j < 6 && K.c < n; j++) { const no = a.id * 11 + j, T = 8 + karma(no, 1) * 5, u0 = t / T + karma(no, 2), c0 = floor(u0), u = u0 - c0, r = R * 1.1 * sqrt(karma(no, c0 + 5)), g = karma(no, c0 + 9) * TAU, dus = min(1, u * 1.35), y0 = a.y + a.ay * 1.1, zy = a.y + .03, sal = (1 - dus) * dus * 4, x = a.wx + cos(g) * r + RUZGAR[0] * dus * 2.4 + sal * .8 * sin(u * 17 + no), z = a.wz + sin(g) * r + RUZGAR[1] * dus * 2.4 + sal * .8 * cos(u * 13 + no); let y = y0 + (this.yuk(x, z) + .025 - y0) * dus; if (!this.gorur(x, y, z, .4)) continue; const s = .13 * yumus(u, 0, .06) * (1 - yumus(u, .93, 1)), yer = dus >= 1 ? 1 : 0, q = K.yaz3(x, y, z, g + u * 5 * (1 - yer) + (yer ? 5 / 1.35 : 0), yer ? 0 : .5 * sin(u * 21 + no), yer ? 0 : .7 * cos(u * 16 + no), s); if (q < 0) break; K.koy('iA', q, 0, .12, 0, .8); K.koy('iC', q, c, c, 0, 0); } }
    } K.bitir();
  }
  puf(x, y, z, t, no, n, r, omur, renk, sa) { const K = this.duman; for (let j = 0; j < n; j++) { const u = kes(t / omur + j / n + karma(no, 1)), g = u * omur, w = K.yaz(x + RUZGAR[0] * g * .55 * (.4 + u) + .3 * sin(j * 2.1 + no) * u, y + g * .62 - u * u * .8, z + RUZGAR[1] * g * .55 * (.4 + u) + .3 * cos(j * 1.7 + no) * u, j + no, r * (.45 + u * 1.9)); if (w < 0) return; K.koy('iA', w, sa * yumus(u, 0, .1) * (1 - u), j * 3.1 + g, 0, 0); K.koy('iC', w, renk, 0, 0, 0); } }
  dumanTick(t, S) {
    const K = this.duman, e = this.eye; K.basla(); for (const [x, z, r] of this.world.plan.duman || []) this.bulut(x, this.yuk(x, z) + 1, z, t, 991, 16, r, 18, 0x6a5650, .8, 1.7); // yanardag
    if (S < 60) { const k = 1 - yumus(S, 40, 60), uz = 90 + S * 6;
      for (let i = 0; i < this.baca.length && K.c < this.q.duman; i++) { const b = this.baca[i], o = b.o; if (o.gone || o.free || o.left < b.vol * .985 || abs(sarf(b.x - e[0])) > uz || abs(sarf(b.z - e[2])) > uz || !this.gorur(b.x, b.y + 3, b.z, 5)) continue; this.puf(b.x, b.y, b.z, t, b.no, 9, .36, 7.5, 0xdedad2, .85 * k); } }
  }
  bezKur(M) {
    const W = this.world; this.bez = []; const cat = (t, n, dx = 0, dz = 0) => { for (const o of W.objects) if (o && !o.gone && o.t === t && n-- > 0) { const y = o.yaw ?? 2 * atan2(o.q[1], o.q[3]), x = o.x + cos(y) * dx + sin(y) * dz, z = o.z - sin(y) * dx + cos(y) * dz, h = W.floorAt(x, z, 75, .3); this.bez.push({ o, vol: o.vol, x, y: h + 2.4, z, tip: 0, no: this.bez.length, b: 1.15, c: sec(BAYRAK, karma(o.id, 3)), c2: 0xf2ecdc }); } };
    cat('okul', 1); cat('istasyon', 1); cat('itfaiyebina', 1); cat('hastane', 1); cat('tribun', 3); cat('sato', 1); cat('kule1', 1); cat('kule2', 1); cat('fener6', 1);
    // Ucurtmalarin ipi yere bagli
    const el = M.ucurtma || []; for (const [i, [x, z]] of el.entries()) { let X = x, Z = z; for (let k = 0; k < 30 && [...W.near(X, Z, 1)].length; k++) { X = x + (karma(i, k) - .5) * 24; Z = z + (karma(i, k + 50) - .5) * 24; } const y = this.yuk(X, Z); if (y < -.4) continue; this.bez.push({ x: X, y: y + .1, z: Z, tip: 1, no: 40 + i, b: 1.25, c: sec(BAYRAK, i / 4), c2: 0xf0dfae }); }
    this.bezler = bezler(24); this.gozle(this.bezler.mesh); this.kok.add(this.bezler.mesh);
  }
  bezTick(t, S) {
    const K = this.bezler; K.basla(); if (S < 60) { K.mesh.castShadow = S < 12; for (const b of this.bez) {
      if (b.o && (b.o.gone || b.o.free || b.o.left < b.vol * .9) || b.tip && this.world.terrain.sample(b.x, b.y - .5, b.z) >= 0) continue; if (!b.tip) { if (!this.gorur(b.x, b.y, b.z, 3)) continue; const w = K.yaz(b.x, b.y, b.z, -atan2(RUZGAR[1], RUZGAR[0]) + .12 * sin(t * .4 + b.no), b.b); K.koy('iA', w, t + b.no * 1.7, 0, 0, 0); K.koy('iB', w, 0, 0, 0, 0); K.koy('iC', w, b.c, b.c2, 0, 0); continue; }
      const u = t * .33 + b.no, L = 13 + b.no % 3 * 3, x = b.x + RUZGAR[0] * L + 2.6 * sin(u) + .8 * sin(u * 2.7), z = b.z + RUZGAR[1] * L + 2.6 * cos(u * .8), y = b.y + L * .95 + 1.5 * sin(u * 1.3), yaw = atan2(b.x - x, b.z - z), s = b.b, w = K.yaz(x, y, z, yaw, s), c = cos(yaw), n = sin(yaw), X = (b.x - x) / s, Z = (b.z - z) / s; K.koy('iA', w, t + b.no, 1, 0, 0); K.koy('iB', w, X * c - Z * n, (b.y - y) / s, X * n + Z * c, 0); K.koy('iC', w, b.c, b.c2, 0, 0); } } K.bitir();
  }

  dispose() { for (const k of ['ucan', 'duman', 'bezler']) this[k].dispose(); }
}
