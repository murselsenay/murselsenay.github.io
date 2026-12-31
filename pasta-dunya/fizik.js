// Devrilme ve dusme. Sadece sunucuda calisir; istemciler gelen duruslari cizer.
// Her nesne sabittir. Yalnizca alti kesilen (ya da altindaki zemin yenen) sey serbest kalip devrilir; itmek, carpmak kimseyi oynatmaz.
import RAPIER from './vendor/rapier.mjs';
import { PLATE_Y, azlar, dene, turTek, rot, sarf, sark } from './shared/world.js';
import { OY, NY, KARO, sar } from './shared/zemin.js';
import { BOY, YARI } from './shared/kure.js';

{ const warn = console.warn; console.warn = () => {}; await RAPIER.init(); console.warn = warn; } // kutuphanenin kendi uyarisi
const { sqrt, hypot, min, max, ceil, abs } = Math, V = (x, y, z) => ({ x, y, z });
const G = 15, DT = 1 / 60, r3 = v => Math.round(v * 1e3) / 1e3, r5 = v => Math.round(v * 1e5) / 1e5, T = 32; // T: zemin carpisma karolarinin kenari

// Izgarayi az sayida kutuya indirger; kutle, agirlik merkezi ve eylemsizligi de hesaplar
const MAXBOX = 44;
// Agaclar: tac yumusaktir. Serbest agacin kutulari govdeden otede icine cekilir (yoksa genis tac yere top gibi oturur, agac 45 derecede dik durur gibi kalir),
// agac agacla carpismaz (sik ormanda komsusunun tacina, kendi kutugune yaslanip kalmaz, ic ice titremez), kesilince kesigin kenarinda doner (devir). Diger her seyle carpisir
const AGAC = new Set(['mese6', 'cinar', 'akagac', 'hus', 'cam6', 'camkar', 'selvi', 'palmiye', 'kirazagaci']), cek = (v, m) => Math.sign(v) * min(m, abs(v) <= .6 ? abs(v) : .6 + (abs(v) - .6) * .35);
// Yan yana ve ayni boyda olan kutulari birlestir (a: eksen)
function join(list, a) {
  const by = new Map(), out = []; for (const b of list) { const k = b.filter((_, i) => i % 3 !== a).join(); by.has(k) ? by.get(k).push(b) : by.set(k, [b]); }
  for (const L of by.values()) { L.sort((p, q) => p[a] - q[a]); let c = null; for (const b of L) if (c && b[a] === c[a + 3] + 1) c[a + 3] = b[a + 3]; else out.push(c = b); }
  return out;
}
// Blok ozetleri: her s^3'luk blokta dolu noktalarin siniri (6), sayisi ve toplamlari (7). ON: onceki ozetler {div: dizi}, kir: [A, Z] degisen kutu. Sayilar tam sayidir, sonuc bastan saymakla ayni
const OZ = 13;
function ozetle(g, s, B, kir) {
  const { nx, ny, nz, d } = g, M = azlar(g), ma = nx + 3 >> 2, mb = ny + 3 >> 2, a = Math.ceil(nx / s), b = Math.ceil(ny / s), c = Math.ceil(nz / s), k = (v, n) => max(0, min(n - 1, Math.floor(v / s))), lo = kir ? [k(kir[0][0], a), k(kir[0][1], b), k(kir[0][2], c)] : [0, 0, 0], hi = kir ? [k(kir[1][0], a), k(kir[1][1], b), k(kir[1][2], c)] : [a - 1, b - 1, c - 1];
  for (let K = lo[2]; K <= hi[2]; K++) for (let J = lo[1]; J <= hi[1]; J++) for (let I = lo[0]; I <= hi[0]; I++) {
    let i0 = 1e9, j0 = 1e9, k0 = 1e9, i1 = -1, j1 = -1, k1 = -1, m = 0, cx = 0, cy = 0, cz = 0, xx = 0, yy = 0, zz = 0; const xs = I * s, xe = min(nx, xs + s), ye = min(ny, J * s + s), ze = min(nz, K * s + s);
    for (let k = K * s; k < ze; k++) for (let j = J * s; j < ye; j++) { let n = 0, p = nx * (j + ny * k) + xs; const r = ma * ((j >> 2) + mb * (k >> 2)); for (let i = xs; i < xe; i++, p++) if (!(i & 3) && M[r + (i >> 2)] >= 0) { i += 3; p += 3; } else if (d[p] < 0) { if (i < i0) i0 = i; if (i > i1) i1 = i; n++; cx += i; xx += i * i; } if (n) { if (j < j0) j0 = j; if (j > j1) j1 = j; if (k < k0) k0 = k; k1 = k; m += n; cy += n * j; cz += n * k; yy += n * j * j; zz += n * k * k; } }
    const e = OZ * (I + a * (J + b * K)); B[e] = i0; B[e + 1] = j0; B[e + 2] = k0; B[e + 3] = i1; B[e + 4] = j1; B[e + 5] = k1; B[e + 6] = m; B[e + 7] = cx; B[e + 8] = cy; B[e + 9] = cz; B[e + 10] = xx; B[e + 11] = yy; B[e + 12] = zz;
  }
}
export function solid(g, div = 11, ON = null, kir = null) {
  const { nx, ny, nz, h } = g, s = max(1, ceil(max(nx, ny, nz) / div)), bi = ceil(nx / s), bj = ceil(ny / s); let boxes = [], B = ON?.[div]; if (ON) KUL.add(div); if (!B) { B = new Float64Array(OZ * bi * bj * ceil(nz / s)); ozetle(g, s, B, null); if (ON) ON[div] = B; } else if (kir) ozetle(g, s, B, kir);
  let m = 0, cx = 0, cy = 0, cz = 0, xx = 0, yy = 0, zz = 0;
  for (let K = 0; K < nz; K += s) for (let I = 0; I < nx; I += s) {
    let run = null;
    for (let J = 0; J < ny; J += s) {
      const q = OZ * (I / s + bi * (J / s + bj * (K / s))), a = B[q], b = B[q + 1], c = B[q + 2], e = B[q + 3], f = B[q + 4], l = B[q + 5]; if (e >= 0) { m += B[q + 6]; cx += B[q + 7]; cy += B[q + 8]; cz += B[q + 9]; xx += B[q + 10]; yy += B[q + 11]; zz += B[q + 12]; }
      if (e < 0) { run = null; continue; }
      if (run && run[0] === a && run[2] === c && run[3] === e && run[5] === l && run[4] === b - 1) run[4] = f; else boxes.push(run = [a, b, c, e, f, l]);
    }
  }
  if (!m) return null;
  boxes = join(join(join(boxes, 0), 2), 1); if (boxes.length > MAXBOX && div > 4) return solid(g, div - 2, ON, kir);
  cx /= m; cy /= m; cz /= m; const ix = max(.3, xx / m - cx * cx), iy = max(.3, yy / m - cy * cy), iz = max(.3, zz / m - cz * cz), M = m * h * h * h, q = M * h * h;
  return { mass: M, com: [g.ox + cx * h, g.oy + cy * h, g.oz + cz * h], inertia: [q * (iy + iz), q * (ix + iz), q * (ix + iy)],
    boxes: boxes.map(b => [g.ox + (b[0] + b[3]) / 2 * h, g.oy + (b[1] + b[4]) / 2 * h, g.oz + (b[2] + b[5]) / 2 * h, (b[3] - b[0] + .8) / 2 * h, (b[4] - b[1] + .8) / 2 * h, (b[5] - b[2] + .8) / 2 * h]) };
}
const protoSolid = new WeakMap(), protoOzet = new WeakMap(), SON = new Set(), KUL = new Set(); // KUL: son hesapta kullanilan duzeyler. SON: ozetleri tutulan, en son isirilan nesneler (bellek dolmasin diye 64)
// Turun ozetleri: ilk lokmada kopyasi alinir
const turOzet = g => { let O = protoOzet.get(g); if (!O) { protoOzet.set(g, O = {}); const s = solid(g, 11, O); if (s && !protoSolid.has(g)) protoSolid.set(g, s); } return O; };
// Lokmadan sonra: kir [A, Z, ilk] verildiyse yalniz degisen yer sayilir. Ozetlerden biri eksikse (bu duzeyde hic sayilmamis) o duzey bastan sayilir
function kutula(o, kir) {
  const g = o.grid; let O = o.oz; if (!kir) O = null; else if (kir[2]) { O = {}; const T = turOzet(o.p.grid); for (const k in T) O[k] = T[k].slice(); } else if (!O || O.g !== g) O = null;
  const Y = O || {}, eski = O ? new Set(Object.keys(O)) : null; if (eski) eski.delete('g'); Object.defineProperty(Y, 'g', { value: g, writable: true, enumerable: false, configurable: true });
  KUL.clear(); o.sol = solid(g, 11, Y, eski ? kir : null); if (eski) for (const k of eski) if (!KUL.has(+k)) delete Y[k]; o.oz = Y; SON.delete(o); SON.add(o); if (SON.size > 64) { const e = SON.values().next().value; SON.delete(e); e.oz = null; }
}
// Nesnenin kutulari. Dokunulmamis nesneler turun hesabini paylasir; yenmislerinki after() icinde yenilenir (o.sol)
function solidOf(o) {
  let s = o.own ? o.sol : protoSolid.get(o.grid); if (s) return s; s = solid(o.grid);
  if (!s) { const c = o.lc, v = max(1e-4, o.left), k = v * .01; s = { mass: v, com: c, inertia: [k, k, k], boxes: [[...c, ...o.ext.map(v => max(.02, v * .5))]] }; } // neredeyse bitmis kirinti
  if (o.own) o.sol = s; else protoSolid.set(o.grid, s); return s;
}

// Bostayken: her turun ilk lokmada istenen hesaplari ve kisa bir alistirma. Uretec: cagiran, oyuna yer vererek ilerletir
export function* isit(world) {
  const T = new Map(); for (const o of world.objects) if (o && !o.gone && o.t !== 'zemin' && !T.has(o.p.grid)) T.set(o.p.grid, o.p);
  for (const g of T.keys()) { turTek(g); yield; turOzet(g); yield; } const L = [...T.keys()]; for (let i = 0; i < 180; i++) { dene(L[i * 37 % L.length], i % 12, [.12, .3, .5, 1.4, 5][i % 5], i, -(i % 7) / 6); yield; }
}

// Dunya iki yonde kendine baglanir, fizik kutuphanesi bilmez: uyanik bir cisim dikisi asarsa koordinati +-768'i gecer, oranin zemin karolari ve
// sabit komsulari onun yanina 'hayalet' olarak kurulur (kaydirma: 1536'nin kati). Durunca haritaya geri alinir. Iki hareketli cisim dikisin iki yanindan carpismaz.
// Sabit nesneler ve zemin, ancak yakinlarinda bir sey devrilirken fizik dunyasina girer: binlerce nesne bosuna hesaplanmaz
export class Fizik {
  constructor(world) {
    this.w = world; this.R = new RAPIER.World(V(0, -G, 0)); this.R.timestep = DT; this.ev = new RAPIER.EventQueue(true);
    this.B = new Map(); this.byBody = new Map(); this.free = new Set(); this.awake = 0; this.moved = new Set(); this.hits = []; this.felled = [];
    this.kanca = { filterContactPair: (a, b, c, d) => { const p = this.byBody.get(c), q = this.byBody.get(d); return !p !== !q && (p || q).dip?.has(p ? a : b) || p && q && (p.agac && q.agac || p.gec?.has(q.o.id) || q.gec?.has(p.o.id)) ? null : RAPIER.SolverFlags.COMPUTE_IMPULSE; }, filterIntersectionPair: () => true };
    this.R.createCollider(RAPIER.ColliderDesc.cuboid(4000, 5, 4000).setTranslation(0, PLATE_Y - 5, 0).setFriction(.9));
    this.tops = new Float32Array(BOY * BOY); this.tiles = new Map(); this.hay = new Map(); this.scan(0, 0, BOY - 1, BOY - 1); // tops: x + BOY * z. hay: 'id:a:b' -> hayalet
    for (const o of world.objects) if (o && !o.gone && o.free) this.spawn(o);
    this.R.step(this.ev, this.kanca); // ilk adim agirdir, oyun baslamadan atilsin
  }
  scan(i0, k0, i1, k1) { // her sutunun en ust dolu noktasi; numaralar sarilmamis olabilir
    const T0 = this.w.terrain, tops = this.tops, W = min(BOY - 1, i1 - i0), D = min(BOY - 1, k1 - k0);
    for (let c = 0; c <= D; c++) { const k = sar(k0 + c); for (let a = 0; a <= W; a++) { const i = sar(i0 + a), j = T0.ust(i, k); let y = PLATE_Y; if (j >= 0) { const p = T0.al(i, j, k), q = j < NY - 1 ? T0.al(i, j + 1, k) : 1; y = max(PLATE_Y, OY + j + p / (p - q)); } tops[i + BOY * k] = y; } }
    if (this.tiles.size) for (const [key, t] of this.tiles) if (sar(t.i - i0 + T) <= W + T && sar(t.k - k0 + T) <= D + T) { this.R.removeCollider(t.c, false); this.tiles.delete(key); } // gerekince yeniden kurulur
  }
  ground(x, z) { return this.tops[sar(Math.round(x + YARI)) + BOY * sar(Math.round(z + YARI))]; }
  tile(a, b) { // a, b sarilmamis: dikisin otesindeki karo o yerde yeniden kurulur
    const key = a * 1000 + b, i = a * T, k = b * T; if (this.tiles.has(key)) return;
    const L = new Float32Array((T + 1) * (T + 1)); for (let x = 0; x <= T; x++) for (let z = 0; z <= T; z++) L[z + x * (T + 1)] = this.tops[sar(i + x) + BOY * sar(k + z)];
    this.tiles.set(key, { i, k, c: this.R.createCollider(RAPIER.ColliderDesc.heightfield(T, T, L, V(T, 1, T)).setTranslation(i + T / 2 - YARI, 0, k + T / 2 - YARI).setFriction(1)) });
  }
  // Tacin altinda kalan tabela, cop kutusu gibi ince sabit seyler agaci takmaz
  gecer(o) { return new Set([...this.w.near(o.wx, o.wz, max(o.ax, o.az))].filter(q => q !== o && !q.gone && !q.free && !AGAC.has(q.t) && max(q.ax, q.az) < 1.3 && hypot(sarf(q.wx - o.wx), sarf(q.wz - o.wz)) < .6 * max(o.ax, o.az) + max(q.ax, q.az)).map(q => q.id)); }
  // Agacin en alt 1 metresi (devrilirken 2,2) zeminle carpismaz: toprakta kalan kok agaci tutmaz, yatinca geri firlatmaz. Kisa parca her yeriyle carpisir (yoksa yerin altina duser)
  dip(e) { const L = e.s.boxes, y = L.reduce((a, b) => min(a, b[1] - b[4]), 1e9), S = new Set(); if (L.reduce((a, b) => max(a, b[1] + b[4]), -1e9) - y > 2.5) L.forEach((b, i) => { if (b[1] - b[4] < y + (e.dev ? 2.2 : 1)) S.add(e.b.collider(i).handle); }); return S; }
  // Agacin devrilecegi yon: istenene en yakin, onunde ev, direk ya da yokus olmayan yon
  yon(o, dir, gec) {
    const L = [...this.w.near(o.wx, o.wz, o.ay * 2)].filter(q => q !== o && !q.gone && !q.free && q.ay > .8 && !AGAC.has(q.t) && !gec.has(q.id)).map(q => [sarf(q.wx - o.wx), sarf(q.wz - o.wz), max(q.ax, q.az) + .8]), y = this.ground(o.wx, o.wz), H = o.ay * 2, yokus = (x, z) => [.35, .7].some(k => this.ground(o.wx + x * H * k, o.wz + z * H * k) - y > .3 * H * k);
    for (const a of [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2, 2.6, -2.6]) { const c = Math.cos(a), s = Math.sin(a), x = dir[0] * c - dir[1] * s, z = dir[0] * s + dir[1] * c; if (!L.some(([p, q, r]) => { const t = p * x + q * z; return t > -r * .5 && t < o.ay * 2 + r && abs(p * z - q * x) < r; }) && !yokus(x, z)) return [x, z]; } return dir;
  }
  // Kesilen agac kesigin kenarinda mentese gibi doner: hizini kendi agirligi buyutur (cubuk sarkaci).
  // Iyice egilince gerisi fizige kalir. Bir sey onunu keserse baska yone doner, uc denemeden sonra ya da epey yatmisken fizige birakilir (dogrulup oteki yana donmesin)
  devir(e) {
    const { o, b, dev } = e, q = b.rotation(), t = b.translation(), Q = [q.x, q.y, q.z, q.w], up = rot(Q, 0, 1, 0), c = rot(Q, ...e.s.com); if (up[1] < .4) { e.dev = null; e.dip = this.dip(e); b.setAngularDamping(3); b.setLinearDamping(.6); return; } // yatan agac yuvarlak taciyla yuvarlanip gitmesin
    if (!dev.up) { // mentese: en alttaki kutularin ortasindan devrilme yonunde kenar
      const s = e.s, y0 = s.boxes.reduce((a, b) => min(a, b[1] - b[4]), 1e9), A = s.boxes.filter(b => b[1] - b[4] < y0 + .4), r = min(.5, max(...A.map(b => min(b[3], b[5])))), m = rot(Q, A.reduce((a, b) => a + b[0], 0) / A.length, y0, A.reduce((a, b) => a + b[2], 0) / A.length);
      dev.up = up; dev.th = 0; dev.H = max(1, hypot(c[0] - m[0], c[1] - m[1], c[2] - m[2]) * 2); dev.w = .3 * sqrt(G / dev.H); dev.p = [t.x + m[0] + dev.d[0] * r, max(t.y + m[1], min(t.y + m[1] + 1, this.ground(t.x + m[0], t.z + m[2]))), t.z + m[2] + dev.d[1] * r];
    }
    const don = Math.acos(max(-1, min(1, up[0] * dev.up[0] + up[1] * dev.up[1] + up[2] * dev.up[2]))), [x, z] = dev.d;
    if (dev.th - don > .3) { if (dev.k++ > 1 || don > .6) { e.dev = null; e.dip = this.dip(e); return; } dev.d = [x * -.32 - z * .95, x * .95 - z * .32]; dev.up = null; return; }
    const w = dev.w += 1.5 * G / dev.H * max(0, up[0] * x + up[2] * z) * DT * 2, X = z * w, Z = -x * w, a = t.x + c[0] - dev.p[0], h = t.y + c[1] - dev.p[1], d = t.z + c[2] - dev.p[2]; dev.th += w * DT * 2;
    b.setAngvel(V(X, 0, Z), true); b.setLinvel(V(-Z * h, Z * a - X * d, X * h), true);
  }
  // Devrilen seyin cevresini fizige hazirla. e.X, e.Z: kutu merkezinin fizikteki (sarilmamis) yeri
  around(e) {
    const { o } = e, r = max(o.ax, o.ay, o.az) + 1.5, X = o.x + o.dx, Z = o.z + o.dz, f = v => Math.floor((v + YARI) / T);
    for (let a = f(X - r); a <= f(X + r); a++) for (let b = f(Z - r); b <= f(Z + r); b++) this.tile(a, b);
    if (e.seen && hypot(e.seen[0] - X, e.seen[1] - Z) < .8) return; e.seen = [X, Z];
    for (const q of this.w.near(o.wx, o.wz, r)) {
      if (e.agac && !q.free && AGAC.has(q.t)) continue; // carpismayacak, bosuna kurulmasin
      if (!this.B.has(q.id)) this.spawn(q); if (q === o || q.free) continue; const a = Math.round((X - q.x - q.dx) / BOY), b = Math.round((Z - q.z - q.dz) / BOY); if (a || b) this.hayalet(q, a, b); // nesne fizikte dunyanin obur ucunda duruyor
    }
  }
  hayalet(q, a, b) {
    const key = q.id + ':' + a + ':' + b; if (this.hay.has(key)) return; const B = this.R.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(q.x + a * BOY, q.y, q.z + b * BOY).setRotation({ x: q.q[0], y: q.q[1], z: q.q[2], w: q.q[3] }));
    for (const [x, y, z, c, d, e] of solidOf(q).boxes) this.R.createCollider(RAPIER.ColliderDesc.cuboid(c, d, e).setTranslation(x, y, z).setFriction(1).setRestitution(0), B); this.byBody.set(B.handle, { o: q, agac: AGAC.has(q.t) }); this.hay.set(key, { id: q.id, b: B });
  }
  dagit(id) { if (this.hay.size) for (const [k, h] of this.hay) if (h.id === id) { this.byBody.delete(h.b.handle); this.R.removeRigidBody(h.b); this.hay.delete(k); } }
  spawn(o) {
    const b = this.R.createRigidBody((o.free ? RAPIER.RigidBodyDesc.dynamic() : RAPIER.RigidBodyDesc.fixed()).setTranslation(o.x, o.y, o.z).setRotation({ x: o.q[0], y: o.q[1], z: o.q[2], w: o.q[3] }).setLinearDamping(.12).setAngularDamping(1.1));
    const e = { o, b, v: [0, 0, 0], agac: AGAC.has(o.t) }; this.B.set(o.id, e); this.byBody.set(b.handle, e); if (o.free && e.agac) e.gec = this.gecer(o); this.shape(e); if (o.free) this.free.add(e); return e;
  }
  shape(e) {
    const { o, b } = e; this.dagit(o.id); for (let i = b.numColliders() - 1; i >= 0; i--) this.R.removeCollider(b.collider(i), false);
    const s = e.s = solidOf(o), tac = o.free && e.agac, [mx, , mz] = s.com, y0 = tac && s.boxes.reduce((a, b) => min(a, b[1] - b[4]), 1e9);
    for (let [x, y, z, a, c, d] of s.boxes) {
      if (tac) { const r = max(.4, .44 * (y - y0)) /* camin yere yakin etegi devrilirken topraga takilmasin */, i = cek(x - a - mx, r), j = cek(x + a - mx, r), k = cek(z - d - mz, r), l = cek(z + d - mz, r); x = mx + (i + j) / 2; a = max(.02, (j - i) / 2); z = mz + (k + l) / 2; d = max(.02, (l - k) / 2); } const q = RAPIER.ColliderDesc.cuboid(a, c, d).setTranslation(x, y, z).setDensity(0).setFriction(1).setRestitution(0); if (tac) q.setActiveHooks(RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS); this.R.createCollider(q, b); }
    b.setAdditionalMassProperties(s.mass, V(...s.com), V(...s.inertia), { x: 0, y: 0, z: 0, w: 1 }, o.free); if (tac) e.dip = this.dip(e);
  }
  drop(o) { this.dagit(o.id); const e = this.B.get(o.id); if (!e) return; this.free.delete(e); this.byBody.delete(e.b.handle); this.R.removeRigidBody(e.b); this.B.delete(o.id); }
  // dir: devrilecegi yon (yatay birim vektor). Hafif bir egim yeter, gerisini agirlik yapar
  release(o, dir, push = .3) {
    const e = this.B.get(o.id) || this.spawn(o); if (o.free) return e; const uzun = o.ay > .9 && o.ay > max(o.ax, o.az) * (e.agac ? .5 : .8); if (uzun && e.agac) { e.gec = this.gecer(o); if (dir) dir = this.yon(o, dir, e.gec); }
    o.free = true; o.root = false; e.b.setBodyType(RAPIER.RigidBodyType.Dynamic, true); this.shape(e); this.free.add(e);
    e.b.enableCcd(min(o.ax, o.ay, o.az) < .5);
    if (dir) {
      const H = max(.4, o.ay * 2), w = push * .75 * sqrt(G / H); e.b.setAngvel(V(dir[1] * w, 0, -dir[0] * w), true);
      const c = rot(o.q, ...e.s.com), y = c[1] - (o.wy - o.y) + o.ay; e.b.setLinvel(V(dir[0] * w * y, 0, dir[1] * w * y), true); /* tabani etrafinda donsun */ if (uzun && e.agac) { e.dev = { d: dir, k: 0 }; e.dip = this.dip(e); }
    }
    if (uzun) this.felled.push(o); this.moved.add(o); return e;
  }
  // Bir isirigin sonuclarini isle. from: isiranin konumu
  // Nesneye hiz ver (giderken isirilan arac)
  it(o, x, y, z) { this.B.get(o.id)?.b.setLinvel(V(x, y, z), true); }
  after(res, b, from) {
    const w = this.w; for (const o of res.gone) this.drop(o);
    const away = o => { const x = sarf(o.wx - from[0]), z = sarf(o.wz - from[2]), l = hypot(x, z) || 1; return [x / l, z / l]; };
    for (const o of [...res.objs, ...res.born]) {
      if (o.gone) continue; if (o.own) kutula(o, res.kir?.get(o)); else o.sol = null; let e = this.B.get(o.id); if (!e && o.free) e = this.spawn(o); else if (e) this.shape(e);
      if (o.free) { e.b.setEnabled(true); e.b.wakeUp(); e.seen = null; } else if (!o.root || !w.stands(o, solidOf(o).com)) this.release(o, res.ada ? null : away(o));
    }
    if (res.box) {
      const [i0, , k0, i1, , k1] = res.box; this.scan(i0 - 1, k0 - 1, i1 + 1, k1 + 1);
      const x = sark((i0 + i1) / 2 - YARI), z = sark((k0 + k1) / 2 - YARI), r = max(i1 - i0, k1 - k0) / 2 + 1;
      for (const o of w.near(x, z, r)) if (o.free) { const e = this.B.get(o.id); if (e) { e.b.setEnabled(true); e.b.wakeUp(); } } else if (!w.stands(o, solidOf(o).com)) { const X = sarf(x - o.wx), Z = sarf(z - o.wz), l = hypot(X, Z); this.release(o, AGAC.has(o.t) && l > .05 ? [X / l, Z / l] : undefined); } // agac cukura dogru devrilir
    }
  }
  step(size) {
    const w = this.w; let awake = 0; for (const e of this.free) if (!e.b.isSleeping()) { awake++; this.around(e); } this.awake = awake; if (!awake) return false;
    const T0 = performance.now(), steps = awake > 20 || this.slow > 16 ? 1 : 2; this.R.timestep = DT * 2 / steps; // kalabalikta tek, buyuk adim
    for (const e of this.free) if (e.dev) this.devir(e);
    for (let n = 0; n < steps; n++) this.R.step(this.ev, this.kanca);
    const tiny = (.045 * size) ** 3; // devin ayaginda kirinti: durunca hesaptan cikar
    for (const e of this.free) {
      const { o, b } = e; if (b.isSleeping()) { if (e.on) { e.on = false; this.moved.add(o); const s = b.translation(), kx = o.wx - o.x - o.dx, kz = o.wz - o.z - o.dz; if (abs(kx) > 1 || abs(kz) > 1) { b.setTranslation(V(s.x + kx, s.y, s.z + kz), false); w.pose(o, r3(o.x + kx), o.y, r3(o.z + kz), o.q); } } if (o.left < tiny && b.isEnabled()) b.setEnabled(false); continue; } e.on = true;
      const t = b.translation(), q = b.rotation(), v = b.linvel(), a = b.angvel(), c = rot([q.x, q.y, q.z, q.w], ...e.s.com), vy = [v.x, v.y, v.z];
      const dv = hypot(vy[0] - e.v[0], vy[1] - e.v[1], vy[2] - e.v[2]), k = sqrt(max(.5, o.ay)); if (dv > 1.7 * k && performance.now() - (e.last || 0) > 260) { e.last = performance.now(); this.hits.push([r3(sark(t.x + c[0])), r3(max(this.ground(t.x + c[0], t.z + c[2]), t.y + c[1] - o.ay)), r3(sark(t.z + c[2])), r3(min(20, dv)), o.id]); }
      // Yere yatinca sallanip durmasin: yavaslayan sey cabucak durulur
      const slow = hypot(...vy) < .5 && hypot(a.x, a.y, a.z) < .5; e.calm = slow ? (e.calm || 0) + 1 : 0; if (e.calm > 12 && !e.dev) { b.setLinvel(V(v.x * .6, v.y, v.z * .6), false); b.setAngvel(V(a.x * .6, a.y * .6, a.z * .6), false); }
      e.v = vy; w.pose(o, r3(t.x), r3(t.y), r3(t.z), [r5(q.x), r5(q.y), r5(q.z), r5(q.w)]); this.moved.add(o);
      if (o.wy + o.ay < this.ground(o.wx, o.wz) - .4) b.setTranslation(V(t.x, t.y + this.ground(o.wx, o.wz) - o.wy + o.ay * .5, t.z), true); // zeminden dustuyse yukari al
    }
    this.slow = (this.slow || 0) * .9 + (performance.now() - T0) * .1 * (steps > 1 ? 1 : 1.5); return true;
  }
  // Agda gonderilecek degisiklikler
  flush() {
    if (!this.moved.size && !this.hits.length) return null;
    const p = [...this.moved].filter(o => !o.gone).map(poseOf), h = this.hits; this.moved.clear(); this.hits = []; return { p, h };
  }
}
export const poseOf = o => [o.id, o.x, o.y, o.z, ...o.q];
