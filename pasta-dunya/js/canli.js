// Nufusun goruntusu: insanlar, hayvanlar, araclar, trenler, ucaklar, gemiler. Kim nerede, ne yapiyor: sunucu karar verir (nufus.js);
// burada parcalar (shared/canlilar.js) ortak saatle oynatilir, degisimler yumusatilir, cizilir, nisan alinir. Suslere canlisus.js, atese kaos.js bakar.
import * as THREE from 'three';
import { TYPES } from '../shared/turler.js';
import { sarf, sark, ac, bukYon, kureR } from '../shared/kure.js';
import { TURLER, HAL, DUR, HAT, CIZ, ICERDE, yer, karma, donustur, hatlarOku, tamOku, degisimOku } from '../shared/canlilar.js';
import { objectMaterial, farMaterial } from './cake.js';
import { gorKur, gorunur } from './kuregor.js';
import { Figurler, CATAL } from './canlifigur.js';
import { Sus } from './canlisus.js';
import { Kaos } from './kaos.js';
import { sfx } from './sound.js';
import { hatlar } from './yol.js';

const { sin, cos, abs, max, min, sqrt, atan2, asin, exp, PI, hypot } = Math;
const NITELIK = { dusuk: { uzak: 110, l0: 8, l1: 26, yakin: 0, ucan: 40, duman: 40 }, orta: { uzak: 200, l0: 13, l1: 44, yakin: 2, ucan: 90, duman: 90 }, yuksek: { uzak: 320, l0: 20, l1: 70, yakin: 3, ucan: 150, duman: 130 } };
const ORTAK = new Set(['insan', 'kadin', 'cocuk', 'yasli']); // giysisi serbest olanlar
// Tepe lambalari: [x, y, z, yan aralik] modelin ekseninde (on +x)
const PERVANE = 48;
const pervaneAgi = () => { const g = new THREE.CircleGeometry(1, 28).rotateX(-PI / 2), n = 64, D = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = (i % n + .5) / n * 2 - 1, y = ((i / n | 0) + .5) / n * 2 - 1, r = hypot(x, y), a = (atan2(y, x) / PI * 1.5 + 3) % 1, p = max(0, 1 - a * 2.6); D.set([48, 44, 52, r > .99 ? 0 : 255 * (.1 + .62 * p * p + (r > .9 ? .12 : 0))], i * 4); } const d = new THREE.DataTexture(D, n, n); d.colorSpace = THREE.SRGBColorSpace; d.magFilter = d.minFilter = THREE.LinearFilter; d.needsUpdate = true; const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: d, transparent: true, depthWrite: false, side: THREE.DoubleSide }), PERVANE); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; return m; };
const LAMBA = { polis: [-.05, 1.62, 0, .34], itfaiye: [2.4, 3.05, 0, .7], ambulans: [1.2, 2.75, 0, .62], helikopter: [0, .1, 0, .3] };

export class Canli {
  // geos: turlerin hazir aglari (Stage.geos)
  constructor(scene, world, kalite = 'orta', geos = scene.userData.geos) {
    this.scene = scene; this.world = world; this.geos = geos; this.kok = new THREE.Group(); this.kok.name = 'canli'; scene.add(this.kok); this.kare = 0; this.t = NaN; this.S = 1; this.eye = [0, 0, 0]; this.o = {}; this.a = [0, 0, 0]; this.b = [0, 0, 0]; this.kam = null; this.ms = 0; this.C = []; this.H = null; this.bek = []; this.yenen = []; this.sesT = 0; this.sesler = [];
    this.gor = (x, y, z, r) => !this.kam || gorunur(x, y, z, r); this.fig = new Figurler(this.kok); this.sus = new Sus(this.kok, world, this.gor, m => this.gozle(m)); this.kaos = new Kaos(this.kok); this.kok.add(this.perv = pervaneAgi()); this.pn = 0; this.gozle(this.sus.duman.mesh); this.m4 = new THREE.Matrix4(); this.setQuality(kalite);
    this.hazir = hatlar().then(b => { if (this.bitti) return; this.H = hatlarOku(b).L; const L = this.bek; this.bek = null; for (const m of L) this.al(m); }).catch(e => console.error('Hatlar yüklenemedi', e));
  }
  // Cizilen kamerayi yakala: gorus disindakiler sonraki karede hic hazirlanmaz
  gozle(m) { const f = m.onBeforeRender; m.onBeforeRender = (r, s, c, ...q) => { if (c.isPerspectiveCamera && c.parent === this.scene) this.kam = c; f?.call(m, r, s, c, ...q); }; }

  // --- Sunucudan ------------------------------------------------------------------------------------------------------------
  // m: Uint8Array (4 degisim, 5 tam liste) ya da {t:'kaos'}
  al(m) {
    if (m.t === 'kaos') { this.kaos.al(m); return; } if (this.bek) { this.bek.push(m); return; }
    if (m[0] === 5) { this.C = tamOku(m).map(([no, v, q], id) => no === 255 ? { id, yok: true } : this.kur(id, TURLER[no], v, q)); this.arac = this.C.filter(c => !c.yok && !c.T.canli); this.can = this.C.filter(c => !c.yok && c.T.canli); this.batchKur(); return; }
    for (const [id, yok, q] of degisimOku(m)) { const c = this.C[id]; if (!c || c.yok) continue; if (yok) { this.sil(c); continue; }
      if (c.canliMi) { if (c.hal !== q.hal) { c.eski = c.hal; c.gec = 1; if (q.hal === HAL.KAC && c.d < 45 && c.T.sinif === 'insan') this.ses('ciglik', c, .55); else if (q.hal === HAL.KAC && c.d < 30 && c.T.sinif === 'hayvan') this.ses('hayvan', c, .5); } } else if (q.hal === HAL.KORNA && c.hal !== HAL.KORNA && c.d < 60) this.ses('korna', c, .7);
      if (c.kare > this.kare - 3) c.yeni = true; else c.ex = c.ez = c.ey = c.es = 0; Object.assign(c, q); c.uyu = 0; }
  }
  kur(id, T, v, q) {
    const c = { id, T, var: v, yok: false, X: 0, Y: 0, Z: 0, yaw: 0, ex: 0, ey: 0, ez: 0, es: 0, d: 1e9, kare: -9, yeni: false, eski: 0, gec: 0, faz: karma(id, 1) * 6, dus: 0, dusH: 0, canliMi: T.canli, ...q }; if (!T.canli) { c.M = new Float32Array(16); return c; }
    const r = k => karma(id, k + 10); c.olc = T.sinif === 'insan' ? .95 + r(1) * .1 : .92 + r(1) * .16; c.f = { model: T.model, tohum: r(2), sec: 0, renk: null }; return c;
  }
  // Boyalar model gelince secilir: serbest giysililerde ten, ust, alt, sac ayri ayri karilir
  boya(c) {
    const m = this.fig.M[c.T.model]; if (!m) { c.f.renk = [0xdddddd, 0xdddddd, 0xdddddd, 0xdddddd, 0xdddddd]; return; } const L = m.renkler, r = k => karma(c.id, k + 30), al = k => L[r(k) * L.length | 0] || L[0], ten = al(1), s = al(2), o = ORTAK.has(c.T.model); c.f.renk = o ? [ten[0], al(3)[1], al(4)[2], s[3], al(5)[4]] : [ten[0], s[1], s[2], s[3], s[4]];
    if (c.T.sinif === 'insan') { const b = [.55, .45, .22, .2, .18, .16, .35]; let q = 0; b.forEach((p, i) => { if (r(12 + i) < p) q |= 1 << i; }); if (q & 4 && r(20) < .5) q &= ~1; c.f.sec = q; } else c.f.sec = 2;
  }
  sil(c) { if (c.yok) return; c.yok = true; if (c.i !== undefined && !c.uc) this.gizle(c); }

  // --- Yer: parca + yumusatma ----------------------------------------------------------------------------------------------
  yerlestir(c, t, dt) {
    const o = yer(c.m === ICERDE ? this.C[c.a] : c, t, this.H, this.o); let y = o.y, yon = o.yon; if (y !== y) y = this.world.origHeight(o.x, o.z); else if (c.T.sinif === 'gemi') y += .07 * sin(t * .9 + c.id);
    if (c.canliMi && o.y !== o.y) { if (c.d < 70 && !((this.kare + c.id) & 7)) { const T = this.world.terrain; c.dusH = T.sample(o.x, y - .5, o.z) < 0 ? 0 : this.world.floorAt(o.x, o.z, y, .3) - y; } c.dus += (c.dusH - c.dus) * min(1, dt * 9); y += c.dus; }
    if (c.yeni) { c.yeni = false; c.ex = sarf(c.X - o.x); c.ez = sarf(c.Z - o.z); c.ey = c.Y - y; c.es = donustur(yon, c.yaw); if (abs(c.ex) + abs(c.ez) + abs(c.ey) > 14) c.ex = c.ez = c.ey = c.es = 0; }
    if (c.ex || c.ez || c.es || c.ey) { const k = exp(-dt * (c.canliMi ? 8 : 3.2)), n = exp(-dt * (c.canliMi ? 10 : 3.6)); c.ex *= k; c.ez *= k; c.ey *= k; c.es *= n; if (abs(c.ex) + abs(c.ez) + abs(c.es) + abs(c.ey) < .004) c.ex = c.ez = c.es = c.ey = 0; }
    c.X = o.x + c.ex; c.Y = y + c.ey; c.Z = o.z + c.ez; c.yaw = yon + c.es; c.hiz = o.hiz; const e = this.eye, dx = sarf(c.X - e[0]), dy = c.Y - e[1], dz = sarf(c.Z - e[2]); c.d = sqrt(dx * dx + dy * dy + dz * dz); c.kare = this.kare; return o;
  }

  // --- Insanlar, hayvanlar, kuslar -----------------------------------------------------------------------------------------
  figurTick(dt, t, S) {
    const F = this.fig; if (!F.M || !this.can) return; F.basla(); const q = this.q, k = min(2.5, max(1, S * .3)), uz = q.uzak * k, l0 = q.l0, l1 = q.l1, n = this.kare;
    for (const c of this.can) {
      if (c.yok || c.m === ICERDE) continue; if (c.d > uz + 30 && ((c.id + n) & 15) && c.uyu) continue; const o = this.yerlestir(c, t, dt), T = c.T, d = c.d; c.uyu = 1; if (d > uz || T.boy < d * .003) continue;
      if (c.gec) c.gec = max(0, c.gec - dt * 5.5); const kac = c.hal === HAL.KAC, ucar = c.hal === HAL.UC; c.faz += c.hiz * dt * (kac ? 2.5 : 3.9) / T.boy; if (!this.gor(c.X, c.Y + T.boy * .5, c.Z, T.boy)) continue; if (!c.f.renk) this.boya(c); if (T.sinif !== 'insan') c.f.sec = ucar ? 1 : 2;
      const s = c.olc * (d > uz * .85 ? (uz - d) / (uz * .15) : 1), g = c.hiz < .05 ? 0 : min(1.15, .35 + c.hiz * .5), su = c.hal === HAL.YUZ || c.m === DUR && c.y < 0 ? -.04 + .02 * sin(t * 2 + c.id) : 0, hopla = kac && T.sinif === 'hayvan' ? abs(sin(c.faz)) * .12 * T.boy : 0;
      F.ekle(d < l0 ? 0 : d < l1 ? 1 : 2, c.f, c.X, c.Y + su + hopla, c.Z, c.yaw, s, c.faz, g, c.hal, c.eski, c.gec);
      if (c.hal === HAL.SIK && c.ek && d < 150) this.kaos.su(c.X + sin(c.yaw) * .5, c.Y + 1.15, c.Z + cos(c.yaw) * .5, c.yaw, c.ek / 4, t, c.id, this.sus);
    }
    // Yenenler agza ucar
    this.yenen = this.yenen.filter(y => { y.t += dt / y.sure; if (y.t >= 1) return false; const u = y.t, e = u * u * (3 - 2 * u), a = y.agiz(), X = y.x + sarf(a[0] - y.x) * e, Z = y.z + sarf(a[2] - y.z) * e, Y = y.y + (a[1] - y.y) * e + sin(u * PI) * y.S * .35; F.ekle(1, y.c.f, X, Y, Z, y.yaw + u * 9, y.c.olc * (1 - .75 * u ** 3), t * 9, 0, CATAL, 0, 0); return true; }); F.bitir(S < 14);
  }

  // --- Araclar --------------------------------------------------------------------------------------------------------------
  batchKur() {
    this.batch?.removeFromParent(); this.batch?.dispose(); this.batch = null; const L = this.arac = this.arac.filter(c => this.geos.get(c.T.ad)), G = new Map(); let nv = 0, ni = 0; for (const c of L) if (!G.has(c.T.ad)) { const l = this.geos.get(c.T.ad).lods, g = [l[1] || l[0], l[2] || l[1] || l[0]]; G.set(c.T.ad, g); for (const q of g) { nv += q.attributes.position.count; ni += q.index.count; } }
    if (!nv) return; const b = this.batch = new THREE.BatchedMesh(L.length, nv, ni, farMaterial()), r = new THREE.Color(); b.sortObjects = false; b.perObjectFrustumCulled = false; b.frustumCulled = false; b.receiveShadow = true;
    for (const [ad, g] of G) { const k = this.geos.get(ad).lods[0]; k.computeBoundingBox(); const K = k.boundingBox; g.kutu = K; g.no = [b.addGeometry(g[0]), b.addGeometry(g[1])]; } for (const c of L) { const g = G.get(c.T.ad), K = g.kutu, V = TYPES[c.T.ad].vars; c.K = K; c.g1 = g.no[0]; c.g2 = g.no[1]; c.uzun = (K.max.x - K.min.x) / 2; c.don = TYPES[c.T.ad].donen; c.i = b.addInstance(c.g1); c.g = c.g1; c.vr = c.var % V.length; b.setColorAt(c.i, r.set(V[c.vr])); b.setVisibleAt(c.i, false); c.gorunur = false; }
    this.gozle(b); this.kok.add(b); if (this.yakin) return; this.yakin = []; for (let i = 0; i < 3; i++) { const m = new THREE.InstancedMesh(new THREE.BufferGeometry(), b.material, 1); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false; m.receiveShadow = true; this.kok.add(m); this.yakin.push({ m, a: null, d: 1e9 }); }
  }
  aracTick(dt, t, S) {
    const b = this.batch; if (!b) return; this.pn = 0; const N = this.yakinHazir && this.q.yakin && S < 9 ? this.q.yakin : 0, Y = this.yakin, p = this.a, q = this.b; for (const y of Y) { y.a = null; y.d = 1e9; } b.castShadow = S < 14;
    for (const c of this.arac) {
      if (c.yok) { if (c.uc) this.yut(c, dt); continue; } const o = this.yerlestir(c, t, dt), d = c.d, m = c.M; if (c.uzun < d * .003 || !this.gor(c.X, c.Y + c.K.max.y * .5, c.Z, c.uzun + 1)) { this.gizle(c); if (c.hal === HAL.SIREN && d < 260) this.lamba(c, t); continue; }
      // On ve arka dingil hattin ustunde: viraja ve yokusa uyar
      let yaw = c.yaw, eg = 0, r = 0; if (o.h) { const h = o.h, k = c.uzun * .58; h.duz(o.s - k, p); h.duz(o.s + k, q); const dx = sarf(q[0] - p[0]), dz = sarf(q[2] - p[2]), l = sqrt(dx * dx + dz * dz) || 1, w = c.v < 0 && c.m === HAT ? -1 : 1; yaw = atan2(dx * w, dz * w) + c.es; eg = atan2((q[1] - p[1]) * w, l); const f = c.c / l; c.X = sark(p[0] + dx / 2 - dz * f) + c.ex; c.Z = sark(p[2] + dz / 2 + dx * f) + c.ez; } else if (c.hal !== HAL.UC && c.T.sinif === 'arac') { const s = sin(yaw), z = cos(yaw), g = c.uzun * .58; eg = atan2(this.world.origHeight(c.X + s * g, c.Z + z * g) - this.world.origHeight(c.X - s * g, c.Z - z * g), 2 * g); }
      if (c.T.sinif === 'gemi') { r = sin(t * .8 + c.id * 3) * .045; eg += sin(t * .7 + c.id * 2) * .03; } else if (c.T.ad === 'helikopter') { eg -= min(.3, c.hiz * .02); r = c.es * .4; } else if (c.T.sinif === 'arac' && c.es) r = max(-.12, min(.12, c.es * .1)); else if (c.T.ad === 'balon') r = sin(t * .5 + c.id) * .03;
      const a = yaw - PI / 2, A = cos(a), B = -sin(a), E = cos(eg), I = sin(eg), J = cos(r), K = sin(r), ux = A * E, uy = I, uz = B * E, vx = -A * I, vy = E, vz = -B * I, wx = -B, wz = A; // u: burun, v: yukari, w: sag
      m[0] = ux; m[1] = uy; m[2] = uz; m[4] = vx * J - wx * K; m[5] = vy * J; m[6] = vz * J - wz * K; m[8] = wx * J + vx * K; m[9] = vy * K; m[10] = wz * J + vz * K; m[12] = c.X; m[13] = c.Y; m[14] = c.Z; m[15] = 1;
      if (c.don && d < 420) this.pervane(c, t);
      if (c.hal === HAL.SIREN) this.lamba(c, t); if (c.T.ad === 'lokomotif' && c.hiz > .1 && d < 260 && S < 60) this.sus.puf(c.X - ux * 1.7, c.Y + 4.05, c.Z - uz * 1.7, t, 3 + c.id, 9, .5, 3.4, 0x6a665f, .75);
      let yer = -1; const yuz = d - c.uzun; /* yuzune uzaklik: uzun arac merkezinden sayilinca kaba kaliyordu */ if (N && yuz < 20) { for (let j = 0; j < N; j++) if (yuz < Y[j].d) { yer = j; break; } if (yer >= 0) { const son = Y[N - 1].a; if (son) this.goster(son); for (let j = N - 1; j > yer; j--) { Y[j].a = Y[j - 1].a; Y[j].d = Y[j - 1].d; } Y[yer].a = c; Y[yer].d = yuz; } } if (yer < 0) this.goster(c); else this.gizle(c);
    }
    { const m = this.perv, n = this.pn; m.visible = n > 0; m.count = n; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; } }
    for (const y of Y) { const m = y.m, a = y.a; m.visible = !!a; if (!a) continue; const g = this.geos.get(a.T.ad).lods[0]; if (m.geometry !== g || y.v !== a.vr || y.t !== a.T.ad) { m.geometry = g; m.material = objectMaterial(a.T.ad, TYPES[a.T.ad], a.vr); y.v = a.vr; y.t = a.T.ad; m.boundingSphere = g.boundingSphere; } m.castShadow = true; m.instanceMatrix.array.set(a.M); m.instanceMatrix.needsUpdate = true; }
  }
  // Donen palalar (TYPES[tur].donen: [x, y, z, yaricap, eksen]): hepsi tek cizim, bulanik yari saydam disk
  pervane(c, t) {
    const M = c.M, B = this.perv.instanceMatrix.array, h = (c.hal === HAL.UC || c.hiz > .3 ? t * 17 : 0) + c.id;
    for (const [x, y, z, r, e] of c.don) {
      if (this.pn >= PERVANE) return; const o = this.pn++ * 16, s = sin(h) * r, k = cos(h) * r, i = e === 'x' ? 4 : 0, j = e === 'z' ? 4 : 8, n = e === 'x' ? 0 : e === 'z' ? 8 : 4;
      for (let q = 0; q < 3; q++) { B[o + q] = M[i + q] * k + M[j + q] * s; B[o + 4 + q] = M[n + q]; B[o + 8 + q] = M[j + q] * k - M[i + q] * s; B[o + 12 + q] = M[12 + q] + M[q] * x + M[4 + q] * y + M[8 + q] * z; } B[o + 3] = B[o + 7] = B[o + 11] = 0; B[o + 15] = 1;
    }
  }
  lamba(c, t) { const L = LAMBA[c.T.ad]; if (!L) return; this.kaos.cakar(c.M, L[0], L[1], L[2], L[3], c.id, t, c.d); if (c.T.ad === 'helikopter') { const w = c.yaw; this.kaos.isikla(c.X, c.Y - .2, c.Z, c.X + sin(w) * 6, this.world.origHeight(c.X, c.Z), c.Z + cos(w) * 6); } }
  goster(c) { const b = this.batch, g = c.d > 14 * c.uzun + 10 ? c.g2 : c.g1; if (g !== c.g) { c.g = g; b.setGeometryIdAt(c.i, g); } this.m4.fromArray(c.M); b.setMatrixAt(c.i, this.m4); if (!c.gorunur) { c.gorunur = true; b.setVisibleAt(c.i, true); } }
  gizle(c) { if (c.gorunur) { c.gorunur = false; this.batch.setVisibleAt(c.i, false); } }
  yut(c, dt) { const y = c.uc; y.t += dt / y.sure; if (y.t >= 1) { c.uc = null; this.gizle(c); return; } const e = y.t * y.t * (3 - 2 * y.t), a = y.agiz(), k = 1 - .7 * y.t ** 3, w = c.yaw + y.t * 6, A = cos(w) * k, B = sin(w) * k, m = c.M; m.fill(0); m[0] = A; m[2] = -B; m[5] = k; m[8] = B; m[10] = A; m[12] = y.x + sarf(a[0] - y.x) * e; m[13] = y.y + (a[1] - y.y) * e + sin(y.t * PI) * y.S * .4; m[14] = y.z + sarf(a[2] - y.z) * e; m[15] = 1; this.goster(c); }

  // --- Yenme ----------------------------------------------------------------------------------------------------------------
  // list: isir.canli [[no, tur, varyant]]; agiz(): yiyenin agzi [x,y,z]; haric: catala takilan (parca ile cizilir)
  yendi(list, agiz, S, haric = -1) {
    let n = 0; for (const [id] of list) { const c = this.C[id]; if (!c || c.yok && !c.kare) continue; const vardi = !c.yok; this.sil(c); if (id === haric || !vardi && c.kare < this.kare - 30 || c.d > 200) continue; if (++n > 40) break; const y = { x: c.X, y: c.Y, z: c.Z, yaw: c.yaw, S, agiz, t: -.02 * n, sure: .42 + .1 * karma(id, 3), c }; y.t = 0; if (c.canliMi) { if (!c.f.renk && this.fig.M) this.boya(c); this.yenen.push(y); } else if (c.i !== undefined) c.uc = y; }
    const ilk = this.C[list[0]?.[0]]; if (ilk?.d < 60) { sfx.hop?.(S, 1 / (1 + ilk.d / S * .15)); if (ilk.T?.sinif === 'insan') sfx.ciglik?.(1.25, .5 / (1 + ilk.d * .1), .16); }
  }
  // Catala takilacak kisi: hero.serve bicimi. b: lokma
  parca(id, b) { const c = this.C[id]; if (!c?.canliMi || !this.fig.M) return null; if (!c.f.renk) this.boya(c); return this.fig.parca(c.f, b.c, [c.X, c.Y, c.Z], c.yaw, new THREE.Quaternion().setFromEuler(new THREE.Euler(b.pitch, b.yaw, 0, 'YXZ'))); }
  // Bakilan canli. kuregor.nisan ile ayni bicimde vurus: {can, t, p, g, d, f, yaw, pitch}. Kucuk hedefte biraz yardimci olur
  nisan(goz, yaw, pitch, menzil, vis) {
    if (!this.can) return null; const R0 = kureR(vis), M = [goz[0], goz[2], R0], cp = cos(pitch), d = [-sin(yaw) * cp, sin(pitch), -cos(yaw) * cp], n = max(1, min(12, Math.ceil(menzil / R0 * 14))), R = menzil * 1.3 + 2.5, A = [], q = [0, 0, 0]; let en = null, yer = null, m = menzil + .001, vur = null;
    // Bukulmus uzayda duz giden isin, duz haritada egridir: n dogru parcasi (kucukken bir tane yeter)
    let a = [0, 0, 0]; for (let i = 1; i <= n; i++) { ac(M, goz[0] + d[0] * menzil * i / n, goz[1] + d[1] * menzil * i / n, goz[2] + d[2] * menzil * i / n, q); const b = [sarf(q[0] - goz[0]), q[1] - goz[1], sarf(q[2] - goz[2])], v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1e-6; A.push({ a, n: v.map(x => x / l), l, k: menzil / n / l, t: menzil * (i - 1) / n }); a = b; }
    const dene = (c, s, u, p) => { const t = max(.05, s.t + max(0, u) * s.k); if (t < m) { m = t; en = c; yer = p; vur = s.a.map((x, i) => x + s.n[i] * max(0, u)); } };
    for (const c of this.can) {
      if (c.yok || c.m === ICERDE || c.kare < this.kare - 2) continue; const X = sarf(c.X - goz[0]), Z = sarf(c.Z - goz[2]); if (abs(X) > R || abs(Z) > R) continue; const boy = c.hal === HAL.DUSTU ? .35 : c.hal === HAL.SAKLAN || c.hal === HAL.OTUR ? c.T.boy * .7 : c.T.boy, r = c.T.yar + .05 * vis + .02 * c.d;
      for (const s of A) { // kapsul: dikey dogru parcasi ile isinin en yakin yeri
        if (s.t >= m) break; const [nx, ny, nz] = s.n, x = X - s.a[0], z = Z - s.a[2], y0 = c.Y - goz[1] - s.a[1]; let t = x * nx + z * nz; const h = 1 - ny * ny; t = h > 1e-3 ? t / h : 0; let y = ny * t; y = max(y0 + min(r, boy * .3), min(y0 + boy * .92, y)); t = x * nx + y * ny + z * nz; if (t < -.01 || t > s.l + (s === A[n - 1] ? r : 0)) continue; if (hypot(x - nx * t, y - ny * t, z - nz * t) < r) { dene(c, s, t - c.T.yar, null); break; } }
    }
    for (const c of this.arac) {
      if (c.yok || c.i === undefined || c.kare < this.kare - 2) continue; const X = sarf(goz[0] - c.X), Z = sarf(goz[2] - c.Z), u = c.uzun * 1.5 + R; if (abs(X) > u || abs(Z) > u) continue; const E = c.M, K = c.K, lo = [K.min.x, K.min.y, K.min.z], hi = [K.max.x, K.max.y, K.max.z], ic = (x, y, z) => [x * E[0] + y * E[1] + z * E[2], x * E[4] + y * E[5] + z * E[6], x * E[8] + y * E[9] + z * E[10]];
      for (const s of A) { if (s.t >= m) break; const P = ic(X + s.a[0], goz[1] - c.Y + s.a[1], Z + s.a[2]), D = ic(...s.n); let t0 = 0, t1 = s.l; for (let i = 0; i < 3 && t0 <= t1; i++) { const w = 1 / (D[i] || 1e-9), e = (lo[i] - P[i]) * w, f = (hi[i] - P[i]) * w; t0 = max(t0, min(e, f)); t1 = min(t1, max(e, f)); } if (t0 > t1) continue; const v = this.isin(c.T.ad, P, D, t0); if (v <= s.l) { dene(c, s, v, [P[0] + D[0] * v, P[1] + D[1] * v, P[2] + D[2] * v]); break; } }
    }
    if (!en) return null; const g = [goz[0] + d[0] * m, goz[1] + d[1] * m, goz[2] + d[2] * m], p = [sark(goz[0] + vur[0]), goz[1] + vur[1], sark(goz[2] + vur[2])], f = bukYon(M, p[0], p[2], d, -1); return { can: en.id, yer: en.canliMi ? null : yer, t: m, p, g, d, f, yaw: atan2(-f[0], -f[2]), pitch: asin(max(-1, min(1, f[1]))) };
  }
  // Nisan alinan canlinin simdiki yeri (iletiyi yollarken): govdesinin ortasi
  // yer: aractaki noktanin arac eksenlerindeki yeri (nisan verir); arac yurumus olsa da lokma ayni yerine gelir
  ortasi(id, yer) { const c = this.C[id]; if (!c || c.yok) return null; if (!yer) return [sark(c.X), c.Y + (c.canliMi ? c.T.boy * .5 : 0), sark(c.Z)]; const A = c.M, [x, y, z] = yer; return [sark(c.X + A[0] * x + A[4] * y + A[8] * z), c.Y + A[1] * x + A[5] * y + A[9] * z, sark(c.Z + A[2] * x + A[6] * y + A[10] * z)]; }
  // Arac agina isin (arac eksenlerinde); degmezse sonsuz
  isin(ad, P, D, t0) { const g = this.geos.get(ad)?.lods, n = g?.length; if (!n) return t0; const m = this.isM ||= new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), r = this.isR ||= new THREE.Raycaster(); m.geometry = g[n - 1]; r.ray.origin.set(...P); r.ray.direction.set(...D); const L = r.intersectObject(m, false); return L.length ? L[0].distance : Infinity; }

  // --- Sesler ---------------------------------------------------------------------------------------------------------------
  ses(ad, c, olasi) { if (Math.random() < olasi && this.sesler.length < 4) this.sesler.push([ad, c.d, c]); }
  sesTick(t) { if (this.sesler.length && t - this.sesT > .09) { this.sesT = t; const [ad, d, c] = this.sesler.shift(), v = 1 / (1 + d * .12); if (ad === 'ciglik') sfx.ciglik?.(c.T.ad === 'cocuk' ? 1.5 : c.T.ad === 'kadin' || c.T.ad === 'hostes' ? 1.2 : c.T.ad === 'yasli' ? .7 : .85, v * .6); else if (ad === 'korna') sfx.korna?.(c.T.ad, v); else sfx.hayvan?.(c.T.ad, v); } if (!(this.kare & 7)) sfx.siren?.(this.kaos.siren < 160 ? .5 / (1 + this.kaos.siren * .05) : 0); }

  // --- Disariya acik islevler ----------------------------------------------------------------------------------------------
  // saat: sunucu saati (sn), S: oyuncunun boyu, eye: goz [x,y,z]
  tick(dt, saat, S, eye) {
    const t0 = performance.now(); this.t = saat; this.S = S; const e = this.eye; e[0] = eye[0]; e[1] = eye[1]; e[2] = eye[2]; this.kare++; if (this.kam) gorKur(this.kam); this.sus.tick(saat, S, e); this.kaos.tick(dt, saat, S, e, this.gor, this.sus); if (this.H) { this.aracTick(dt, saat, S); this.figurTick(dt, saat, S); } this.sus.bitir(); this.kaos.bitir(); this.sesTick(saat);
    this.ms += (performance.now() - t0 - this.ms) * .05;
  }
  setQuality(q) { this.q = NITELIK[q] || NITELIK.orta; this.sus.q = this.q; }
  dispose() { this.bitti = true; sfx.siren?.(0); this.scene.remove(this.kok); this.batch?.dispose(); for (const y of this.yakin || []) y.m.dispose(); this.perv.geometry.dispose(); this.perv.material.map.dispose(); this.perv.material.dispose(); this.perv.dispose(); this.fig.dispose(); this.sus.dispose(); this.kaos.dispose(); }
}
