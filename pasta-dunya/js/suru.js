// Butun nesnelerin cizimi. Yakindakiler turun kendi malzemesiyle (LOD0, instancing); gerisi TEK cizimde ortak uzak malzemeyle (Havuz).
// Golgeyi her zaman uzak aglar dusurur. Isirilmis nesnelerin yakin hali scene.js'te kendi agidir, 'sade' hali buraya eklenir.
import * as THREE from 'three';
import { objectMaterial, leafMaterial, farMaterial } from './cake.js';
import { boyaHazir } from './boya.js';
import { Havuz } from './havuz.js';
import { gorus, gorKur, kure, sarf } from './kuregor.js';

const ALAN = { position: ['f', 3], normal: ['s', 4], color: ['b', 4], ao: ['b', 1], dep: ['b', 1] }, { max, min, abs, sqrt, hypot, tan, PI, fround } = Math, SURE = .35;
const cev = u => ({ position: u.pos, normal: u.nor, color: u.col, ao: u.ao, dep: u.dep, idx: u.idx });
export class Herd {
  constructor(group) {
    this.group = group; this.sets = new Map(); this.list = []; this.tur = new Map(); this.mt = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1); this.renk = new THREE.Color(); this.shown = 0; this.yakinHazir = false; this.U = []; this.yA = []; this.yB = []; this.son = null;
    this.h = new Havuz(farMaterial(), ALAN, { nokta: 90000, ucgen: 130000, ornek: 2048, renk: true }); this.h.castShadow = this.h.receiveShadow = true; this.h.yer = (cam, golge) => golge ? this.golge(cam) : this.uzak(); group.add(this.h);
  }
  // Turun uzak aglari havuza (bir kez). uzak: [{pos, nor, col, ao, dep, idx, hata}]
  addType(id, uzak) { const e = this.tur.get(id); if (e) for (const s of e) this.h.sil(s); this.tur.set(id, uzak.map(u => Object.assign(this.h.ekle(cev(u)), { hata: u.hata }))); }
  clear() { for (const s of this.sets.values()) for (const m of s.mesh) if (m) { this.group.remove(m); m.dispose(); } this.sets.clear(); for (const o of this.list) this.birak(o); this.list = []; this.son = null; }
  birak(o) { if (o.hi !== undefined) { this.h.ornekVer(o.hi); o.hi = undefined; } if (o.sade) { for (const s of o.sade) this.h.sil(s); o.sade = null; } }
  build(world, geos) { this.clear(); this.geos = geos; for (const o of world.objects) if (o && !o.gone && !o.own) this.add(o); }
  add(o) {
    const k = o.t + '|' + o.v; let s = this.sets.get(k); if (!s) this.sets.set(k, s = { t: o.t, v: o.v, type: o.p.type, see: [], mesh: [], yap: [0, 0] }); o.set = s; this.list.push(o); this.ornek(o);
  }
  ornek(o) { o.L ??= -1; o.E ??= -1; o.f = 1; o.sol = 0; o.yk = 0; o.hi = this.h.ornekAl(); this.matrix(o); const v = o.p.type.vars; this.h.tint(o.hi, this.renk.set(v[o.v % v.length])); }
  matrix(o) { o.mat ||= new Float32Array(16); this.mt.compose(this.p.set(o.x, o.y, o.z), this.q.set(...o.q), this.one).toArray(o.mat); o.r3 = hypot(o.ax, o.ay, o.az); o.big = max(o.ax, o.ay, o.az); if (o.hi !== undefined) this.h.matris(o.hi, o.mat); }
  drop(o) { const i = this.list.indexOf(o); if (i >= 0) { this.list.splice(i, 1); this.birak(o); } o.L = 0; o.f = 1; o.sol = 0; o.yk = 1; // kendi agiyla (scene.js) cizilir
  }
  // Isirilmis nesnenin sade halleri, incesi once (null: kaldir). Yakin agi (L = 0) scene.js cizer: o.yk gorunur mu, o.sol gecis kodu
  sade(o, L) { if (o.sade) { for (const s of o.sade) this.h.sil(s); o.sade = null; } if (!L) { this.drop(o); return; } o.sade = L.map(u => Object.assign(this.h.ekle(cev(u)), { hata: u.hata })); if (o.hi === undefined) { this.list.push(o); o.set = null; this.ornek(o); } else { this.matrix(o); o.f = 1; o.L = min(o.L, L.length); } }
  // Yakin aglar, gerektigi anda kurulur (cogu tur hic yaklasilmadan uzak haliyle kalir)
  kur(s, n) {
    const g = this.geos.get(s.t), kap = max(4, n * 2); const yap = (i, geo, mat) => { const e = s.mesh[i]; if (e) { this.group.remove(e); e.dispose(); } const m = new THREE.InstancedMesh(geo, mat, kap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.count = 0; this.group.add(m); s.mesh[i] = m; };
    yap(0, g.lods[0], objectMaterial(s.t, s.type, s.v)); if (g.leaf) { yap(1, g.leaf[0], leafMaterial(s.type, s.v)); yap(2, g.leaf[1], leafMaterial(s.type, s.v)); for (const m of s.mesh.slice(1)) m.userData.uc = g.leaf[1].drawRange.count / 12; } s.kap = kap;
  }
  // LOD yalniz UZAKLIGA bakar (goruse giren cikan nesne hal degistirmez): kamera donerken hicbir sey degismez. Esikler histerezisli;
  // hal degisince SURE boyunca iki hal titrek desenle karisir. o.L: -1 gorunmez, 0 yakin, i uzak[i-1]; o.E: silinen eski hal; o.f: gecisin orani
  update(cam, dt, low) {
    const gor = gorKur(cam), [ex, ey, ez] = kure.goz, zoom = tan(cam.fov * PI / 360) / .75, tiny = (low ? .008 : .0044) * zoom, k0 = (low ? .0085 : .0042) * zoom, px = (low ? .0042 : .0026) * zoom, U = this.U; let shown = 0, gec = 0; U.length = 0; this.px = px;
    const ani = !this.son || hypot(sarf(ex - this.son[0]), ey - this.son[1], sarf(ez - this.son[2])) > 20 + abs(ey) * .5 || this.low !== low || this.yh !== this.yakinHazir && !this.yh; this.son = [ex, ey, ez]; this.low = low; this.yh = this.yakinHazir; const adim = dt / SURE;
    for (const s of this.sets.values()) s.see.length = 0;
    for (const o of this.list) {
      if (o.free) { const m = o.mat; if (m[12] !== o.x || m[13] !== o.y || m[14] !== o.z || o.sonq !== o.q) { this.matrix(o); o.sonq = o.q; } }
      const dx = sarf(o.wx - ex), dz = sarf(o.wz - ez), big = o.big, m = big / tiny * (o.L < 0 ? .95 : 1), s2 = dx * dx + dz * dz; if (o.L < 0 && o.f >= 1 && s2 > (m + big) * (m + big)) continue;
      const dy = o.wy - ey, d = max(.01, sqrt(s2 + dy * dy) - big * .7), L = o.sade || this.tur.get(o.t); let h = -1;
      if (d < m) {
        if ((o.gh ||= o.grid?.h || .1) / d > k0 * (o.L === 0 ? .92 : 1) && this.yakinHazir && boyaHazir(o.t)) h = 0; else { h = L.length; while (h > 1 && L[h - 1].hata > px * d * (h === o.L ? 1.1 : .94)) h--; }
      }
      if (h !== o.L && o.f >= 1) { o.E = o.L; o.L = h; o.f = ani || o.ani ? 1 : 0; o.ani = false; } if (o.f < 1) { o.f = min(1, o.f + adim); gec++; }
      if (o.L < 0 && o.f >= 1) { o.yk = 0; continue; } const g = gor(o.wx, o.wy, o.wz, o.r3); if (!g) { o.yk = 0; if (ani) o.f = 1; continue; } shown++; o.yo = big / max(.01, d + big * .7);
      if (o.f >= 1) { if (o.L) { U.push(o, L[o.L - 1], 0); o.yk = 0; } else { o.yk = 1; o.sol = 0; if (!o.sade) o.set.see.push(o); } continue; }
      let y = 0, sol = 0; if (o.L > 0) U.push(o, L[o.L - 1], o.f); else if (o.L === 0) { y = 1; sol = o.f; } if (o.E > 0) U.push(o, L[min(L.length, o.E) - 1], -o.f); else if (o.E === 0) { y = 1; sol = -o.f; }
      o.yk = y; o.sol = sol; if (y && !o.sade) o.set.see.push(o);
    }
    const esik = low ? .5 : .24; // yaprak: bu buyuklugun altinda agacin ucte biri; ustunde 1.8 katina dek yapraklar tek tek eklenir
    for (const s of this.sets.values()) {
      const V = s.see, n = V.length; if (!n) { for (const m of s.mesh) if (m) m.visible = false; continue; } if (!s.mesh.length || s.kap < n) this.kur(s, n); this.yaz(s.mesh[0], V, 0);
      if (s.mesh[1]) { const A = this.yA, B = this.yB; A.length = B.length = 0; for (const o of V) (o.yo > esik ? A : B).push(o); this.yaz(s.mesh[1], A, esik); this.yaz(s.mesh[2], B, 0); }
    }
    this.shown = shown; this.gecen = gec;
  }
  // Kopyalarin matrisleri; yalniz degisen agda yukleme. Alt satir: [3] gecis kodu, [7] gorunen yaprak sayisi
  yaz(m, V, esik) {
    const n = V.length; m.visible = n > 0; if (!n) { m.count = 0; return; } const B = m.instanceMatrix.array, tam = m.geometry.index.count / 12, uc = m.userData.uc || 0; let ch = m.count !== n; m.count = n;
    for (let e = 0, b = 0; e < n; e++, b += 16) { const o = V[e], t = o.mat; let yn = 0; if (esik) { const k = (o.yo / esik - 1) / .8; yn = k >= 1 ? 0 : max(1, Math.round(uc + (tam - uc) * k)); } if (B[b + 12] === t[12] && B[b + 14] === t[14] && B[b + 13] === t[13] && B[b] === t[0] && B[b + 5] === t[5] && B[b + 7] === yn && B[b + 3] === fround(o.sol)) continue; ch = true; B.set(t, b); B[b + 3] = o.sol; B[b + 7] = yn; }
    if (ch) { const a = m.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, n * 16); a.needsUpdate = true; }
  }
  uzak() { const U = this.U; for (let i = 0; i < U.length; i += 3) this.h.ciz(U[i].hi, U[i + 1], U[i + 2]); }
  // Isigin gordugu, golgesi secilebilecek kadar buyuk nesneler; ag, golge haritasinin inceligine gore (uzakliga bagli degil: golge yururken degismez)
  golge(cam) {
    const gor = gorus(cam), half = cam.right, tx = half * 2 / 2048, en = max(tx * 5, (this.low ? .02 : half > 40 ? .014 : .01) * half), u = half * 1.9 + 40, cx = kure.cx, cz = kure.cz;
    for (const o of this.list) { if (o.big < en || abs(sarf(o.wx - cx)) > u + o.r3 || abs(sarf(o.wz - cz)) > u + o.r3 || !gor(o.wx, o.wy, o.wz, o.r3)) continue; const L = o.sade || this.tur.get(o.t); let i = L.length - 1; while (i > 0 && L[i].hata > tx * 1.6) i--; this.h.ciz(o.hi, L[i]); }
  }
}
