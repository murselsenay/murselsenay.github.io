import * as THREE from 'three';
import { TOOLS } from '../shared/rules.js';
import { GEN } from '../shared/iz.js';
import { toonMaterial } from './cake.js';
import { tenli } from './ten.js';
import { model } from './mesh.js';
import { MAT as m, box, cyl, sph, ell, cone } from '../shared/types.js';

export const COLORS = ['#cf4a44', '#4a78a8', '#e3a93a', '#5c8f66', '#8f6cb0', '#e58aa0', '#dd7a3c', '#3f9591'];
export const HATS = ['Parti şapkası', 'Aşçı şapkası', 'Taç', 'Kulaklık', 'Baret'];
const SKIN = [0xf2c19b, 0xd99f72, 0xffd7b5, 0xa86f48, 0xeab48a, 0x80502f, 0xf6cba6, 0xc58a5c];
const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const steel = std(0xdfe6ee, { metalness: 1, roughness: .17, envMapIntensity: 1.25 }), gold = std(0xffb52e, { metalness: 1, roughness: .2, envMapIntensity: 1.4 });
const grip = std(0x0b5a60, { roughness: .16, envMapIntensity: 1.3 }), brass = std(0xe0a848, { metalness: 1, roughness: .22, envMapIntensity: 1.3 });

// Yumusak birlesen govde parcalari; ayni sekil motorundan gecer
const D = { decal: true }, X = { mx: true }, INK = 0x17131a;
// Tombul el: her parmak bir kure zinciri. Bas parmak sapin ustunde ileri uzanir, digerleri alttan dolanir
const chain = P => P.flatMap((p, i) => i ? [1, 2, 3].map(t => { const a = P[i - 1], k = t / 3; return sph([0, 1, 2].map(q => a[q] + (p[q] - a[q]) * k), a[3] + (p[3] - a[3]) * k, 'V'); }) : [sph(p.slice(0, 3), p[3], 'V')]);
const finger = (z, r, o) => chain([[.108 + o, -.012, z + .012, r * 1.08], [.092 + o, -.062, z, r * 1.04], [.04 + o, -.083, z - .004, r], [-.012 + o, -.066, z - .004, r * .95], [-.034 + o, -.03, z, r * .88]]);
const FIST = { vox: .0105, k: .017, line: 0, vars: [0], parts: [
  ell([.1, -.028, .035], [.068, .062, .115], 'V'), ell([.118, -.055, .1], [.066, .062, .09], 'V'), ...chain([[.13, -.07, .15, .062], [.175, -.105, .24, .06], [.235, -.15, .35, .066]]),
  ...finger(-.062, .031, -.004), ...finger(-.006, .0325, 0), ...finger(.05, .031, .002), ...finger(.1, .026, .01),
  ...chain([[.1, .022, .07, .044], [.076, .05, .02, .041], [.042, .06, -.04, .0385], [.008, .058, -.092, .035], [-.012, .052, -.118, .031]])] };
const NAILS = { line: 0, vars: [0], parts: [sph([0, 0, 0], 1, 'V'), ell([-.006, .09, -.112], [.0225, .02, .027], 0xc98264, D), ell([-.006, .09, -.113], [.02, .02, .0245], 0xffd9c4, D)] };
// Dort disli catal: duz levhadan kesilir, sonra catal gibi egilir
function catal() {
  const s = new THREE.Shape(), P = [], tip = .235, root = .05, p = .036, X = 1.5 * p, w = z => .0082 - .0046 * Math.max(0, (z - root) / (tip - root)); // z: uca dogru
  const lin = (x, a, b, sg) => { for (let i = 0; i <= 9; i++) { const z = a + (b - a) * i / 9; P.push([x + sg * w(z), z]); } }, arc = (x, z, r, a, b, n = 7) => { for (let i = 1; i < n; i++) { const t = a + (b - a) * i / n; P.push([x + Math.cos(t) * r, z + Math.sin(t) * r]); } }, Y = X + w(root);
  P.push([.0105, -.1]); for (let i = 1; i <= 12; i++) { const t = i / 12, e = t * t * (3 - 2 * t); P.push([.0105 + (Y - .0105) * e, -.085 + .1 * t]); }
  for (let j = 3; j >= 0; j--) { const x = j * p - X; lin(x, j === 3 ? root - .03 : root, tip, 1); arc(x, tip, w(tip), 0, Math.PI, 4); lin(x, tip, j ? root : root - .03, -1); if (j) arc(x - p / 2, root, p / 2 - w(root), 0, -Math.PI); }
  for (let i = 12; i > 0; i--) { const t = i / 12, e = t * t * (3 - 2 * t); P.push([-(.0105 + (Y - .0105) * e), -.085 + .1 * t]); } P.push([-.0105, -.1]);
  P.forEach(([x, z], i) => i ? s.lineTo(x, z) : s.moveTo(x, z)); const g = new THREE.ExtrudeGeometry(s, { depth: .004, bevelSize: .0022, bevelThickness: .0026, bevelSegments: 3, curveSegments: 4 }), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getY(i), y = q.getZ(i), u = Math.max(0, z + .07); q.setXYZ(i, x, y - .002 - .02 * Math.sin(Math.min(1, u / .3) * Math.PI) * 1.05 + u * u * .22 + x * x * 1.6 * Math.max(0, 1 - Math.abs(z) / .08), -z); }
  g.deleteAttribute('uv'); g.computeVertexNormals(); return soften(g, .8);
}
// Uca dogru incelen egri cubuk (pence tirnagi)
function tirnak(pts, r) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n = 18, m = 10, g = new THREE.TubeGeometry(c, n, 1, m), P = g.attributes.position, o = V(0, 0, 0);
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const k = r * (1 - .93 * (i / n) ** 1.6); for (let j = 0; j <= m; j++) { const e = i * (m + 1) + j; P.setXYZ(e, o.x + (P.getX(e) - o.x) * k, o.y + (P.getY(e) - o.y) * k, o.z + (P.getZ(e) - o.z) * k); } } g.computeVertexNormals(); return g;
}
// Ayni noktadaki yakin acili yuzlerin normalini ortala
function soften(g, lim) {
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), o = new Float32Array(p.count * 3), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2e4)).join();
  for (let i = 0; i < p.count; i++) { const k = key(i); let l = m.get(k); if (!l) m.set(k, l = []); l.push(i); }
  for (const l of m.values()) for (const i of l) for (const j of l) if (n.getX(i) * n.getX(j) + n.getY(i) * n.getY(j) + n.getZ(i) * n.getZ(j) > lim) { o[3 * i] += n.getX(j); o[3 * i + 1] += n.getY(j); o[3 * i + 2] += n.getZ(j); }
  g.setAttribute('normal', new THREE.BufferAttribute(o, 3)); g.normalizeNormals(); return g;
}
let catalGeo;


// Bas olculeri: hs buyutme, tip ucun yeri, w eni, seat parcanin oturdugu yer (hepsi buyutmeden once)
const BAS = {
  catal: { hs: 1.9, tip: -.235, w: .128, seat: [0, -.004, -.17] }, kasik: { hs: 1.7, tip: -.18, w: .164, seat: [0, .012, -.05] }, servis: { hs: 1.5, tip: -.39, w: .56, seat: [0, .03, -.1] },
  spatula: { hs: 1.6, tip: -.25, w: .2, seat: [0, .03, -.12] }, pizza: { hs: 1.5, tip: -.23, w: .34, seat: [0, .0, -.13] }, dondurma: { hs: 1.35, tip: -.18, w: .28, seat: [0, .04, -.04] },
  burgu: { hs: 1.6, tip: -.22, w: .1, seat: [0, 0, -.12] }, kepce: { hs: 1.3, tip: -.22, w: .3, seat: [0, .03, -.06] }, cirpici: { hs: 1.35, tip: -.24, w: .22, seat: [0, 0, -.12] },
  yildiz: { hs: 1.15, tip: -.1, w: .4, seat: [0, 0, -.07] }, pence: { hs: 1.25, tip: -.24, w: .36, seat: [0, -.02, -.17] }, altin: { hs: 2.3, tip: -.235, w: .128, seat: [0, -.004, -.16] }
};
// Bas kisim -z yonunde, sap +z'ye uzanir. Boy ~1 birim.
export function utensil(i) {
  const g = new THREE.Group(), id = TOOLS[i].id, B = BAS[id], M = id === 'altin' ? gold : steel, two = M.clone(), H = new THREE.Group(); two.side = THREE.DoubleSide; H.scale.setScalar(B.hs); H.position.z = .26 * (1 - B.hs); g.add(H); const z = v => v * B.hs + H.position.z;
  g.userData = { tip: z(B.tip), w: B.w * B.hs, seat: V(B.seat[0], B.seat[1] * B.hs, z(B.seat[2])) };
  const put = (par, ...a) => { const m = mesh(...a); m.castShadow = true; par.add(m); return m; }, head = (...a) => put(H, ...a);
  // Boyun ne kadar buyurse buyusun sapin girisi ayni kalinlikta baslar
  const rod = (r, l, z, r2 = r) => { const q = head(new THREE.CylinderGeometry(r2, r, l, 14), M, 0, 0, z); q.rotation.x = -Math.PI / 2; return q; };
  const turned = (pts, m) => { const h = put(g, new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 28), m); h.rotation.x = Math.PI / 2; return h; };
  turned([[0, .252], [.0155, .252], [.0185, .265], [.0195, .285], [.0185, .318], [.0165, .326], [0, .326]], M);
  for (const z of [.332, .352, .43]) turned([[0, z], [.0205, z], [.0235, z + .003], [.0235, z + .009], [.0205, z + .012], [0, z + .012]], brass);
  turned([[0, .342], [.0205, .342], [.022, .38], [.0215, .43], [.0245, .5], [.028, .6], [.029, .7], [.0265, .8], [.022, .85], [0, .85]], grip);
  turned([[0, .85], [.0225, .85], [.0235, .862], [.019, .878], [.009, .886], [0, .887]], brass);
  const lip = (r, t, y, zz, sx = 1, sz = 1) => { const l = head(new THREE.TorusGeometry(r, t, 8, 44), M, 0, y, zz); l.rotation.x = Math.PI / 2; l.scale.set(sx, sz, 1); }, bowl = r => new THREE.SphereGeometry(r, 36, 16, 0, 7, Math.PI / 2, Math.PI / 2);
  if (id === 'catal' || id === 'altin') {
    rod(.0085, .19, .17, .0105); head(catalGeo ||= catal(), M);
    if (id === 'altin') { const j = head(new THREE.OctahedronGeometry(.018), std(0x26c0b5, { roughness: .1 }), 0, .006, .03); j.scale.y = .35; }
  } else if (id === 'kasik') { rod(.0085, .2, .17, .0125); head(bowl(.1), two, 0, .024, -.045).scale.set(.82, .5, 1.35); lip(.1, .004, .024, -.045, .82, 1.35); }
  else if (id === 'servis') {
    rod(.009, .12, .22); const s = new THREE.Shape(); s.moveTo(-.012, .17); s.lineTo(.012, .17); s.quadraticCurveTo(.03, .16, .032, .13); s.lineTo(.034, -.3); s.quadraticCurveTo(.03, -.36, -.012, -.39); s.quadraticCurveTo(-.032, -.3, -.032, -.2); s.lineTo(-.03, .13); s.quadraticCurveTo(-.028, .16, -.012, .17);
    const b = head(new THREE.ExtrudeGeometry(s, { depth: .003, bevelSize: .004, bevelThickness: .003, bevelSegments: 2 }), M); b.rotation.x = Math.PI / 2; b.position.y = .004;
  } else if (id === 'spatula') {
    const n = rod(.0085, .2, .165, .011); n.rotation.x += .16; const s = new THREE.Shape(), W = .1, r = .022, a = -.05, b = .25; s.moveTo(-.03, a - .03); s.lineTo(.03, a - .03); s.quadraticCurveTo(W, a, W, a + .05); s.lineTo(W, b - r); s.quadraticCurveTo(W, b, W - r, b); s.lineTo(-W + r, b); s.quadraticCurveTo(-W, b, -W, b - r); s.lineTo(-W, a + .05); s.quadraticCurveTo(-W, a, -.03, a - .03);
    for (const x of [-.052, 0, .052]) { const h = new THREE.Path(); h.moveTo(x - .009, .03); h.absarc(x, .19, .009, Math.PI, 0, true); h.absarc(x, .03, .009, 0, Math.PI, true); s.holes.push(h); }
    const q = head(new THREE.ExtrudeGeometry(s, { depth: .003, bevelSize: .002, bevelThickness: .002, bevelSegments: 2 }), M, 0, -.012, 0); q.rotation.x = -Math.PI / 2;
  } else if (id === 'pizza') {
    rod(.0085, .15, .2, .012); for (const x of [-.016, .016]) { const f = head(new THREE.BoxGeometry(.006, .03, .2), M, x, 0, .04); f.castShadow = true; }
    const d = head(new THREE.CylinderGeometry(.17, .17, .004, 64), M, 0, 0, -.06), e = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .009, 48), M); d.rotation.z = Math.PI / 2; d.add(e); const h = head(new THREE.CylinderGeometry(.026, .026, .05, 20), brass, 0, 0, -.06); h.rotation.z = Math.PI / 2; for (let k = 0; k < 6; k++) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .012, 14), grip); q.position.set(Math.cos(k * 1.047) * .09, 0, Math.sin(k * 1.047) * .09); d.add(q); } g.userData.spin = d;
  } else if (id === 'dondurma') { rod(.0105, .2, .17, .0135); head(bowl(.14), two, 0, .05, -.04).scale.set(1, .95, 1); lip(.14, .008, .05, -.04); const k = head(new THREE.TorusGeometry(.137, .005, 6, 24, Math.PI), brass, 0, .05, -.04); k.rotation.set(0, 0, Math.PI); const u = head(new THREE.BoxGeometry(.02, .012, .07), brass, .018, .03, .2); u.rotation.x = -.35; }
  else if (id === 'burgu') {
    rod(.009, .1, .21, .013); const t = new THREE.CylinderGeometry(.05, .046, .3, 48, 12, true), p = t.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) > .149) p.setY(k, .15 - .018 * Math.abs(Math.sin(Math.atan2(p.getZ(k), p.getX(k)) * 6))); t.computeVertexNormals(); const q = head(t, two, 0, 0, -.07); q.rotation.x = -Math.PI / 2;
    const c = head(new THREE.SphereGeometry(.047, 24, 10, 0, 7, 0, Math.PI / 2), M, 0, 0, .08); c.rotation.x = Math.PI / 2; const v = new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, k) => V(Math.cos(k * .32) * .0505, Math.sin(k * .32) * .0505, .07 - k * .0044))); head(new THREE.TubeGeometry(v, 160, .0045, 6), brass); g.userData.don = true;
  } else if (id === 'kepce') { const n = rod(.0105, .17, .19, .0135); n.position.y = .035; n.rotation.x -= .28; head(bowl(.15), two, 0, .06, -.06).scale.set(1, .92, 1.06); lip(.15, .007, .06, -.06, 1, 1.06); }
  else if (id === 'cirpici') { rod(.0135, .1, .215); for (let k = 0; k < 6; k++) { const v = new THREE.CatmullRomCurve3([[0, .19], [.045, .12], [.1, -.03], [.095, -.15], [.045, -.225], [0, -.24], [-.045, -.225], [-.095, -.15], [-.1, -.03], [-.045, .12], [0, .19]].map(([x, z]) => V(x, 0, z))); head(new THREE.TubeGeometry(v, 60, .0042, 6), M).rotation.z = k * Math.PI / 6; } const c = head(new THREE.CylinderGeometry(.018, .018, .03, 18), brass, 0, 0, .175); c.rotation.x = Math.PI / 2; g.userData.don = true; }
  else if (id === 'yildiz') {
    const pt = (r0, s) => { for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, r = k % 2 ? r0 * .5 : r0; s[k ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); return s; };
    const s = pt(.205, new THREE.Shape()); s.holes.push(pt(.19, new THREE.Path())); head(new THREE.ExtrudeGeometry(s, { depth: .13, bevelEnabled: false }), M, 0, 0, -.1); for (const x of [-.07, .07]) head(new THREE.CapsuleGeometry(.009, .16, 4, 8), M, x * .8, 0, .08).rotation.set(Math.PI / 2, 0, x * -2.4); const c = head(new THREE.CylinderGeometry(.016, .016, .11, 16), M, 0, 0, .19); c.rotation.x = Math.PI / 2;
  } else if (id === 'pence') {
    rod(.012, .16, .19, .016); const c = head(new THREE.CapsuleGeometry(.017, .33, 6, 16), M, 0, .005, .09); c.rotation.z = Math.PI / 2; for (let k = -2; k <= 2; k++) head(tirnak([[k * .078, .005, .09], [k * .08, .026, .02], [k * .083, .03, -.08], [k * .085, .005, -.17], [k * .085, -.045, -.24]], .0165), M);
  }
  return g;
}

function hat(k, color) {
  const g = new THREE.Group(), c = std(color, { roughness: .4 }), w = std(0xfff6e6);
  if (k === 0) { g.add(mesh(new THREE.ConeGeometry(.13, .32, 24), c, 0, .15, 0), mesh(new THREE.SphereGeometry(.045, 12, 8), std(0xffd447), 0, .32, 0)); for (const [y, r] of [[.05, .118], [.15, .078]]) { const t = mesh(new THREE.TorusGeometry(r, .012, 8, 24), w, 0, y, 0); t.rotation.x = Math.PI / 2; g.add(t); } }
  else if (k === 1) { g.add(mesh(new THREE.CylinderGeometry(.17, .16, .13, 24), w, 0, .04, 0)); for (let i = 0; i < 5; i++) g.add(mesh(new THREE.SphereGeometry(.105, 14, 10), w, Math.cos(i * 1.257) * .1, .16, Math.sin(i * 1.257) * .1)); g.add(mesh(new THREE.SphereGeometry(.12, 14, 10), w, 0, .2, 0)); }
  else if (k === 2) { g.add(mesh(new THREE.CylinderGeometry(.17, .16, .08, 24, 1, true), gold, 0, .03, 0)); for (let i = 0; i < 6; i++) { const a = i * 1.047; g.add(mesh(new THREE.ConeGeometry(.045, .11, 8), gold, Math.cos(a) * .155, .11, Math.sin(a) * .155), mesh(new THREE.SphereGeometry(.018, 8, 6), c, Math.cos(a) * .155, .175, Math.sin(a) * .155)); } }
  else if (k === 3) { const b = mesh(new THREE.TorusGeometry(.225, .02, 8, 28, Math.PI), std(0x2b2f3a), 0, -.12, 0); g.add(b); for (const x of [-.225, .225]) { const e = mesh(new THREE.CylinderGeometry(.075, .075, .06, 20), c, x, -.13, 0); e.rotation.z = Math.PI / 2; g.add(e); } }
  else { const d = mesh(new THREE.SphereGeometry(.215, 24, 12, 0, 7, 0, Math.PI / 2), std(0xffc21a, { roughness: .3 }), 0, -.05, 0), b = mesh(new THREE.CylinderGeometry(.27, .27, .02, 28), std(0xffc21a, { roughness: .3 }), 0, -.045, .03); g.add(d, b); }
  return g;
}

// Aletin ustundeki parca: oyugun icinden cikan gercek agi tasir
class Bite {
  constructor(parent, shadow) { this.parent = parent; this.shadow = !!shadow; this.m = null; this.q = new THREE.Quaternion(); }
  take(p) {
    if (this.m) { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.dispose?.(); this.m = null; } this.p = p; if (!p) return;
    const m = this.m = p.many ? new THREE.InstancedMesh(p.geo, p.mat, 1) : new THREE.Mesh(p.geo, p.mat); if (p.many) m.setMatrixAt(0, new THREE.Matrix4()); m.frustumCulled = m.visible = false; m.castShadow = this.shadow; this.parent.add(m);
  }
  // size: isirigin yaricapinin cizimdeki boyu; x,y,z: tutulan nokta; hold: parcanin aletteki durusu
  show(size, x, y, z, hold) {
    const p = this.p, m = this.m; if (!m) return; if (size < .001) { m.visible = false; return; } const k = size / p.r, [a, b, c] = p.mid; m.visible = true;
    this.q.copy(hold).multiply(p.turn); m.quaternion.copy(this.q); m.scale.setScalar(k); m.position.set(a, b, c).applyQuaternion(this.q).multiplyScalar(-k); m.position.x += x; m.position.y += y; m.position.z += z;
  }
  hide() { if (this.m) this.m.visible = false; }
}
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, mixv = (o, a, b, t) => o.lerpVectors(a, b, ease(Math.max(0, Math.min(1, t))));
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

const SLEEVE = { vox: .0145, k: .012, line: .004, vars: [0], parts: [cone([0, .2, 0], .088, .112, .2, 'V', { m: m.kumas }), cyl([0, .03, 0], .096, .036, 'V', { r: .012, m: m.kumas, hard: true }), cyl([0, .03, 0], .2, .0035, INK, { ...D, soft: 1, rep: [0, .052, 0], lim: [0, 1, 0] }), sph([-.092, .035, .02], .013, 0xfff1da, { hard: true, m: m.boya })] };
function hand(color, skin) {
  const g = new THREE.Group(), h = new THREE.Mesh(model('yumruk', FIST), toonMaterial('el', NAILS, skin, undefined, true)), sl = new THREE.Mesh(model('yen', SLEEVE), toonMaterial('yen', SLEEVE, color));
  sl.position.set(.232, -.148, .345); sl.scale.set(.92, 4, .92); sl.quaternion.setFromUnitVectors(V(0, 1, 0), V(.06, -.045, .11).normalize()); g.add(tenli(h, FIST, skin), tenli(sl, SLEEVE, color)); return g;
}

// Isirik anlari (surenin orani): vur -> saplan -> kanirt -> kop ve cek -> tut, goster -> agza -> don
const A = .17, K = .29, P = .5, U = .66, H = .79, E = .89;
export const SEND = 0, STAB = A, TEAR = K, POP = P, MOUTH = E;
// h: degme acisi, d: kanirtma acisi, l: yukari kaldirma, s: yana kayma (isirik yaricapi cinsinden)
const TARZ = {
  sapla: { h: [.1, .2, .05], d: .55, l: .35 }, kasikla: { h: [-.34, .36, 0], d: .9, l: .45 }, dilim: { h: [.06, 1.18, .1], d: .16, l: .7, s: 1.7 }, kaydir: { h: [.2, .42, 0], d: .36, l: .8 },
  yuvarla: { h: [.16, .36, 0], d: .5, l: .3 }, burgu: { h: [.03, .1, 0], d: .1, l: .1, spin: 1 }, bastir: { h: [.02, .08, 0], d: .22, l: .3, spin: .1 }
};
const cl = v => Math.max(0, Math.min(1, v)), mixn = (a, b, k) => a + (b - a) * k, UP = V(0, 1, 0), AS = .56;
class Poz { constructor() { this.T = V(0, 0, 0); this.q = new THREE.Quaternion(); this.a = AS; } set(o) { this.T.copy(o.T); this.q.copy(o.q); this.a = o.a; return this; } mix(a, b, k, kq = k) { this.T.lerpVectors(a.T, b.T, k); this.q.slerpQuaternions(a.q, b.q, cl(kq)); this.a = mixn(a.a, b.a, k); return this; } }

// Birinci sahis el. Butun durusler aletin UCUNA gore tutulur: uc tam vurulan noktaya gider, oraya gomulur, parcayi oradan soker
export class FirstPerson {
  constructor(camera, color, k) {
    this.camera = camera; this.root = new THREE.Group(); camera.add(this.root); this.arm = new THREE.Group(); this.root.add(this.arm); this.arm.scale.setScalar(AS);
    this.h = hand(color, SKIN[k]); this.h.position.z = .56; this.arm.add(this.h); this.tools = TOOLS.map((_, i) => { const u = utensil(i); u.visible = false; this.arm.add(u); return u; });
    // Dislerde kalan kirintilar
    this.crumb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std(0xffffff, { roughness: .9 }), 9); this.crumb.visible = false; this.arm.add(this.crumb);
    this.tool = -1; this.t = 1; this.swap = 1; this.bob = 0; this.cam = { p: 0, y: 0, z: 0 }; this.k = this.kv = 0; this.piece = null; this.spin = 0; this.blend = 0; this.sway = V(0, 0, 0); this.lastQ = new THREE.Quaternion();
    this.now = new Poz(); this.old = new Poz(); this.rest = new Poz(); this.wind = new Poz(); this.hit = new Poz(); this.deep = new Poz(); this.pry = new Poz(); this.held = new Poz(); this.eat = new Poz(); this.root.traverse(o => { o.castShadow = false; o.frustumCulled = false; });
  }
  dispose() { this.drop(); this.root.removeFromParent(); }
  drop() { const m = this.piece?.m; if (m) { m.removeFromParent(); m.geometry.dispose(); m.dispose?.(); } this.piece = null; }
  setTool(i) { if (i === this.tool) return; this.tool = i; this.swap = 0; this.crumb.visible = false; }
  // Yetenek durusu (yetenek.js): ozel(N, u, dt, S) eli kendisi koyar. birak: oradan yumusakca eve don
  birak() { this.old.set(this.now); this.blend = 1; this.t = 1; }
  altin(on) { if (on === this.sar) return; this.sar = on; for (const u of this.tools) u.traverse(o => { if (o.isMesh && (o.material === steel || o.material === gold && o.userData.celik)) { o.userData.celik = true; o.material = on ? gold : steel; } }); }
  // at: vurulan nokta, dir: bakis yonu, r: lokmanin yaricapi (hepsi dunyada)
  start(dur, at, dir, r, S) {
    const T = TOOLS[this.tool], st = this.st = TARZ[T.tarz], u = this.tools[this.tool].userData, d = this.camera.position.distanceTo(V(...at)) / S; this.t = 0; this.dur = dur; this.at = V(...at); this.dir = V(...dir); this.r = r / S; this.wait = this.wait2 = 0; this.oyuk = true; this.got = this.late = false; this.drop();
    this.qw = this.camera.quaternion.clone().multiply(Q(...st.h)); this.sink = (T.depth + (st.s ? .3 : T.tarz === 'yuvarla' ? .9 : T.id === 'burgu' ? 1.7 : .75)) * this.r;
    this.g = AS * Math.max(.8, Math.min(GEN[T.id] * this.r * .94 / (u.w * AS), 2.6, st.s ? 2 : Math.max(.95, (d - .35) / ((.5 - u.tip) * AS)))); this.spin = 0;
  }
  // p: koparilan parca (Stage.morsel), b: lokma, renk: dislerde kalacak kirintinin rengi
  serve(p, b, renk) { if (this.piece) this.drop(); this.got = true; if (!p) return; const m = p.many ? new THREE.InstancedMesh(p.geo, p.mat, 1) : new THREE.Mesh(p.geo, p.mat); if (p.many) m.setMatrixAt(0, new THREE.Matrix4()); m.frustumCulled = m.visible = false; this.arm.add(m); this.piece = { m, p, b, renk }; }
  cancel() { if (this.t < E) { this.old.set(this.now); this.blend = 1; this.t = E + .02; } this.got = false; this.drop(); }
  // Parcanin oyuktaki tam yeri, o andaki kolun icinde
  seat(S) {
    const { p, b } = this.piece, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(b.pitch, b.yaw, 0, 'YXZ')).multiply(p.turn), M = new THREE.Matrix4().compose(V(...b.c), q, V(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-p.c[0], -p.c[1], -p.c[2]));
    this.arm.updateWorldMatrix(true, false); M.premultiply(this.arm.matrixWorld.clone().invert()); const c = this.piece; c.q = new THREE.Quaternion(); c.o = V(0, 0, 0); const s = V(0, 0, 0); M.decompose(c.o, c.q, s); c.s = s.x; c.mid = V(...p.mid); c.c = c.mid.clone().applyMatrix4(M);
    const u = this.tools[this.tool].userData, w = GEN[TOOLS[this.tool].id] * b.r * c.s; c.s1 = c.s * Math.min(1, u.w * 1.2 / w);
    c.lean = this.st.s ? Q(0, -.9, 0) : Q(0, 0, 0); c.m.visible = true; c.m.receiveShadow = true;
  }
  tines(renk) { // dislere yapisan kirintilar
    const u = this.tools[this.tool].userData, m = this.crumb, o = new THREE.Matrix4(), c = new THREE.Color(), R = Math.random; for (let i = 0; i < 9; i++) { const s = u.w * (.02 + R() * R() * .05); o.makeRotationY(R() * 6).scale(V(s, s * .8, s)).setPosition((R() - .5) * u.w * .8, u.seat.y + .008 + R() * .01, u.tip + .02 + R() * (u.seat.z - u.tip) * 1.3); m.setMatrixAt(i, o); m.setColorAt(i, c.set(renk[i % renk.length])); } m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; m.visible = true;
  }
  // Kamera yeri bu cagridan ONCE ayarlanmis olmali: uc dunyadaki noktaya kilitli
  update(dt, S, speed) {
    const cam = this.camera; cam.updateMatrixWorld(); this.root.scale.setScalar(S); this.swap = Math.min(1, this.swap + dt * 4.5); this.tools.forEach((u, i) => { u.visible = i === (this.swap > .5 || this.shown == null ? this.tool : this.shown); }); if (this.swap > .5) this.shown = this.tool; const u = this.tools[this.tool].userData, st = this.st;
    this.bob += dt * Math.min(10, speed * 2.1); let t0 = this.t;
    if (t0 < 1) { let t = t0 + dt / this.dur; if (t0 < K && t >= K && !this.got && this.wait < .6) { this.wait += dt; t = K - 1e-4; } else if (t0 < P && t >= P && !this.oyuk && this.wait2 < .35) { this.wait2 += dt; t = P - 1e-4; /* oyugun agi gelmeden parca cekilmesin */ } this.t = Math.min(1, t); } const t = this.t;
    // Kolun agirligi: bakis donunce el azicik geriden gelir
    const dq = this.lastQ.invert().multiply(cam.quaternion); this.sway.x += (Math.max(-.06, Math.min(.06, dq.y * 1.4)) - this.sway.x) * (1 - Math.exp(-dt * 9)); this.sway.y += (Math.max(-.05, Math.min(.05, -dq.x * 1.4)) - this.sway.y) * (1 - Math.exp(-dt * 9)); this.lastQ.copy(cam.quaternion);
    const w = Math.min(1, speed * .8), tipv = (o, x, y, z, rx, ry, rz) => { o.q.setFromEuler(E3.set(rx, ry, rz)); o.a = AS; o.T.set(0, 0, u.tip * AS).applyQuaternion(o.q); o.T.x += x; o.T.y += y; o.T.z += z; return o; }, N = this.now;
    tipv(this.rest, .27 + Math.sin(this.bob) * .014 * w + this.sway.x, -.27 - Math.abs(Math.cos(this.bob)) * .018 * w - Math.sin(this.swap * Math.PI) * .45 + this.sway.y, -.74, .02, .4, .08);
    if (this.ozel) this.ozel(N.set(this.rest), u, dt, S); else if (t < 1) {
      const iq = Q4.copy(cam.quaternion).invert(), at = V1.copy(this.at).sub(cam.position).applyQuaternion(iq).divideScalar(S), dir = V2.copy(this.dir).applyQuaternion(iq), up = V3.set(0, 1, 0).applyQuaternion(iq); if (at.length() > 3.2) at.setLength(3.2);
      const R = this.r, h = this.hit, d = this.deep, p = this.pry; h.T.copy(at).addScaledVector(dir, -.02); h.q.copy(iq).multiply(this.qw); h.a = this.g; if (st.s) h.T.x += R * st.s; // bicak yandan girer
      d.set(h); d.T.addScaledVector(dir, this.sink); if (st.s) d.T.x -= R * st.s * 2.1;
      const kx = cl((t - K) / (P - K)), give = .28 * Math.sin(kx * 1.57) + .72 * kx ** 5; p.set(d); p.q.multiply(Q5.setFromEuler(E3.set(st.d * give, 0, 0))); p.T.addScaledVector(up, R * st.l * give).addScaledVector(dir, -this.sink * .22 * give); if (t > K && t < P) p.T.x += Math.sin(t * 160) * R * .02 * kx * (1 - kx);
      tipv(this.held, .13, -.2, -.42, .1, .3, -.04); tipv(this.eat, .1, -.3, -.1, .3, .12, 0);
      if (st.kas !== 0 && t >= P) { this.held.q.multiply(Q5.setFromEuler(E3.set(TOOLS[this.tool].tarz === 'kasikla' ? .12 : 0, 0, 0))); }
      if (t < A) { const k = t / A; this.wind.set(this.rest); this.wind.T.z += .16; this.wind.T.y += .05; this.wind.q.multiply(Q5.setFromEuler(E3.set(.16, 0, 0))); if (k < .42) N.mix(this.rest, this.wind, ease(k / .42)); else { const e = ((k - .42) / .58) ** 2.2; N.mix(this.wind, h, e, Math.min(1, e * 1.4)); } }
      else if (t < K) { const k = cl(((t - A) / (K - A) - .22) / .78); N.mix(h, d, 1 - (1 - k) ** 2.6); }
      else if (t < P) N.set(p);
      else if (t < U) { const k = (t - P) / (U - P), e = 1 - (1 - k) ** 2.4, o = 1 + Math.sin(k * Math.PI) * .07; N.mix(p, this.held, Math.min(1.04, e * o), e); const arc = Math.sin(e * Math.PI) * .13; N.T.addScaledVector(dir, -arc * .9).addScaledVector(up, arc * .7); }
      else if (t < H) { const k = (t - U) / (H - U); N.set(this.held); N.T.y += Math.sin(k * Math.PI) * .012; N.q.multiply(Q5.setFromEuler(E3.set(.05 * Math.sin(k * 9) * (1 - k), .1 * k, 0))); }
      else if (t < E) { const k = ease((t - H) / (E - H)); N.mix(this.held, this.eat, k); N.T.y += Math.sin(k * Math.PI) * .05; }
      else N.mix(this.eat, this.rest, ease((t - E) / (1 - E)));
    } else N.set(this.rest);
    if (this.blend > 0) { this.blend = Math.max(0, this.blend - dt * 6); N.mix(N2.set(N), this.old, ease(this.blend)); }
    const arm = this.arm; arm.quaternion.copy(N.q); arm.scale.setScalar(N.a); arm.position.copy(N.T).sub(V1.set(0, 0, u.tip * N.a).applyQuaternion(N.q));
    // Donen aletler: tekerlek yuvarlanir, burgu ve cirpici saplanirken doner
    const T = this.tools[this.tool]; if (this.gizle) T.visible = false; if (u.spin && t > A * .7 && t < P) u.spin.rotation.x -= dt * 14; if (this.ozel) ; else if (t < 1 && st.spin) { const k = t < A ? 0 : t < P ? (t - A) / (P - A) : 1; T.rotation.z = -k * (st.spin === 1 ? 9.4 : .63); } else T.rotation.z = 0;
    // Kamera: titreme yok, sadece vurusta minik bir bastirma ve kopusta minik bir geri verme
    if (t0 < A && t >= A) this.kv -= .5; if (t0 < P && t >= P && this.got) this.kv += .75; this.kv += (-this.k * 260 - this.kv * 26) * dt; this.k += this.kv * dt; this.cam.p = this.k * (this.sars ?? .35); this.cam.z = 0;
    const c = this.piece; if (t0 < A && t >= A) this.crumb.visible = false;
    if (c && t >= K) {
      if (!c.c) this.seat(S); if (t >= E + .035) { this.drop(); this.tines(c.renk); return; }
      const e = ease(cl((t - P) / (U - P))), s = mixn(c.s, c.s1, e) * (t > E ? .55 : 1), q = Q4.copy(c.q); if (e) q.slerp(Q5.copy(c.lean).multiply(c.q), e); c.m.quaternion.copy(q); c.m.scale.setScalar(s); c.m.position.lerpVectors(c.c, u.seat, e).sub(V1.copy(c.mid).multiplyScalar(s).applyQuaternion(q));
    }
  }
}
const E3 = new THREE.Euler(), Q4 = new THREE.Quaternion(), Q5 = new THREE.Quaternion(), V1 = V(0, 0, 0), V2 = V(0, 0, 0), V3 = V(0, 0, 0), N2 = new Poz();

function nameTag(name, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.font = '800 58px Baloo,Nunito,"Segoe UI",sans-serif'; const w = Math.min(500, g.measureText(name).width + 96);
  g.fillStyle = 'rgba(43,20,30,.82)'; g.beginPath(); g.roundRect(256 - w / 2, 18, w, 86, 43); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(256 - w / 2 + 34, 61, 13, 0, 7); g.fill(); g.fillStyle = '#fff6e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 274, 64, 400);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthFunc: THREE.AlwaysDepth, depthWrite: true, alphaTest: .4, transparent: true })); s.scale.set(1.15, .29, 1); s.position.y = 2.2; s.renderOrder = 9; return s;
}

// Diger oyuncular. Yuz -z yonune bakar.
const HAIR = [0x3b2314, 0x17131a, 0x8a4a1c, 0x17131a, 0xd9a13b, 0x17131a, 0xa8401c, 0x4a2a16], TIE = [0x1f3f8f, 0xf2a81d, 0x7a1f8f, 0xd9272e, 0x23b07a, 0x2b2f6b, 0x1c5f8a, 0xe04f7a];
const GOVDE = i => ({ vox: .028, k: .05, line: .007, vars: [0], parts: [
  ell([0, .97, 0], [.225, .27, .17], 'V', { m: m.kumas }), ell([0, .78, 0], [.215, .17, .175], 'V', { m: m.kumas }), sph([.17, 1.12, 0], .085, 'V', { ...X, m: m.kumas }), cyl([0, 1.23, 0], .075, .07, 'S'), box([0, .6, 0], [.3, .11, .3], 0x2a3350, 0, { ...D, m: m.kumas }), box([0, .715, 0], [.3, .02, .3], 0x3a1d10, 0, { ...D, m: m.boya }), box([0, .715, -.19], [.03, .026, .06], 0xe0b040, .004, { ...D, m: m.celik }),
  box([0, .97, -.17], [.036, .2, .09], TIE[i], .01, { ...D, m: m.kumas }), box([0, 1.165, -.16], [.03, .028, .09], TIE[i], .01, { ...D, m: m.kumas }), box([.06, 1.185, -.1], [.05, .022, .1], 0xffffff, .01, { ...X, hard: true, rot: ['z', .5], m: m.kumas }), box([.12, 1, -.16], [.045, .03, .07], 0xffffff, .006, { ...D, m: m.boya }), box([.12, 1.015, -.16], [.03, .008, .08], 0x1268d6, 0, D)] });
const KAFA = i => ({ vox: .024, k: .03, line: 0, vars: [0], parts: [
  ell([0, 0, 0], [.232, .24, .222], 'S'), ell([0, -.1, -.02], [.185, .14, .185], 'S'), sph([.232, -.01, .01], .052, 'S', X), ell([0, -.02, -.232], [.036, .032, .035], 'S'),
  ell([0, .075, .04], [.252, .215, .228], HAIR[i], { hard: true }), ...(i % 2 ? [ell([0, -.06, .1], [.24, .2, .17], HAIR[i], { hard: true })] : [ell([.09, .17, -.14], [.11, .055, .08], HAIR[i], { hard: true })]),
  ell([.088, .035, -.21], [.047, .06, .05], 0xffffff, { ...D, ...X, m: m.boya }), ell([.084, .032, -.225], [.028, .04, .06], INK, { ...D, ...X, m: m.boya }), sph([.095, .05, -.225], .0125, 0xffffff, { ...D, m: m.isik }), sph([-.073, .05, -.225], .0125, 0xffffff, { ...D, m: m.isik }),
  box([.09, .118, -.21], [.043, .0105, .07], HAIR[i], .006, { ...D, ...X, rot: ['z', -.2] }), ell([.145, -.05, -.18], [.036, .024, .05], 0xef6f66, { ...D, ...X })] });
const BACAK = { vox: .028, k: .03, line: .006, vars: [0], parts: [cone([0, -.24, 0], .08, .098, .25, 0x2a3350, { m: m.kumas }), sph([0, 0, 0], .1, 0x2a3350, { m: m.kumas }), box([0, -.55, -.055], [.075, .05, .145], 0x5a2c17, .045, { hard: true, m: m.boya }), box([0, -.605, -.055], [.09, .016, .16], 0xf3e4c8, .01, { hard: true, m: m.lastik })] };
const KOL = { vox: .024, k: .025, line: .006, vars: [0], parts: [sph([0, 0, 0], .078, 'V', { m: m.kumas }), cone([0, -.11, 0], .075, .07, .11, 'V', { m: m.kumas }), cyl([0, -.21, 0], .083, .025, 'V', { r: .012, hard: true, m: m.kumas }), cone([0, -.31, 0], .047, .055, .1, 'S'), ell([0, -.445, 0], [.062, .07, .075], 'S'), sph([.02, -.43, -.07], .026, 'S'), ...[-.04, -.013, .014, .041].map(z => sph([-.025, -.5, z], .026, 'S'))] };
const HELD = Q(.35, -.4, 0);
export class Avatar {
  constructor(p) {
    const color = COLORS[p.color], i = p.color, eye = std(0x231a20, { roughness: .2 }), mats = this.mats = [];
    const g = this.root = new THREE.Group(), add = (par, ...a) => { const q = mesh(...a); q.castShadow = q.receiveShadow = true; par.add(q); return q; };
    const part = (par, id, type) => { const t = toonMaterial(id, type, color, SKIN[i]); mats.push(t); return tenli(add(par, model(id, type), t), type, color, SKIN[i]); };
    this.legs = [-.105, .105].map(x => { const l = new THREE.Group(); l.position.set(x, .62, 0); g.add(l); part(l, 'bacak', BACAK); return l; });
    part(g, 'govde' + i, GOVDE(i)); this.head = new THREE.Group(); this.head.position.y = 1.5; g.add(this.head); part(this.head, 'kafa' + i, KAFA(i));
    this.mouth = add(this.head, new THREE.SphereGeometry(.056, 18, 12, 0, 7, Math.PI / 2, Math.PI / 2), std(0x6b1c28, { roughness: .4, side: THREE.DoubleSide }), 0, -.088, -.19); this.mouth.scale.set(1.25, .62, .45);
    const h = hat(p.hat, color); h.position.y = .235; if (p.hat !== 3) h.rotation.z = -.1; h.traverse(o => { o.castShadow = true; }); this.head.add(h);
    this.arms = [-1, 1].map(k => { const a = new THREE.Group(); a.position.set(k * .262, 1.13, 0); g.add(a); const q = part(a, 'kol', KOL); q.scale.x = -k; return a; });
    this.holder = new THREE.Group(); this.holder.position.y = -.46; this.holder.rotation.x = .25; this.arms[1].add(this.holder); this.held = new Bite(this.holder, true); this.tool = -1; this.tag = nameTag(p.name, color); g.add(this.tag);
    this.pos = null; this.to = null; this.yaw = this.pitch = this.walk = this.eat = 0; this.speed = 0;
  }
  dispose() { this.held.take(null); this.root.removeFromParent(); this.tag.material.map.dispose(); for (const t of this.mats) t.dispose(); }
  state(x, y, z, yaw, pitch, tool) { this.to = [x, y, z]; this.pos ||= [x, y, z]; this.ty = yaw; this.tp = pitch; if (tool !== this.tool) { this.tool = tool; if (this.u) this.holder.remove(this.u); this.u = utensil(tool); this.u.position.z = -.62; this.holder.add(this.u); } }
  bite(piece) { this.eat = 1; this.held.take(piece); }
  update(dt, S) {
    if (!this.pos) { this.root.visible = false; return; } this.root.visible = true;
    const k = 1 - Math.exp(-dt * 13), px = this.pos[0], pz = this.pos[2]; for (let i = 0; i < 3; i++) this.pos[i] += (this.to[i] - this.pos[i]) * k;
    const sp = Math.hypot(this.pos[0] - px, this.pos[2] - pz) / Math.max(dt, .001) / S; this.speed += (sp - this.speed) * .15; let d = this.ty - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * k; this.pitch += (this.tp - this.pitch) * k; this.walk += dt * Math.min(13, this.speed * 4.4);
    this.root.position.set(...this.pos); this.root.rotation.y = this.yaw; this.root.scale.setScalar(S); const w = Math.min(1, this.speed * .6), s = Math.sin(this.walk); this.legs[0].rotation.x = s * .75 * w; this.legs[1].rotation.x = -s * .75 * w; this.head.rotation.x = this.pitch * .55; this.arms[0].rotation.x = -s * .6 * w;
    this.eat = Math.max(0, this.eat - dt / .85); const e = 1 - this.eat, on = this.eat > 0; let a = .95 + s * .12 * w, tw = 0;
    if (on) { if (e < .3) a = 1.25 + this.pitch * .6; else if (e < .65) { a = THREE.MathUtils.lerp(1.25, 2.15, (e - .3) / .35); tw = (e - .3) / .35; } else { a = THREE.MathUtils.lerp(2.15, .95, (e - .65) / .35); tw = 1 - (e - .65) / .35; } }
    if (this.yet) { a = 1.35 + .12 * Math.sin(performance.now() / 45); tw = 0; } if (this.u) this.u.visible = !['pizza', 'catal', 'servis', 'yildiz'].includes(this.yet); this.arms[1].rotation.set(a, 0, -tw * .55); this.holder.rotation.set(-.55 - tw * .9, tw * .9, 0); if (on && e < .68 && this.held.p) { const b = this.held.p, s = Math.min(b.r / S, .3 * b.r / b.R); this.held.show(s, 0, .03 + s * .5, -.74, HELD); } else this.held.hide(); this.mouth.scale.y = on && e > .45 && e < .72 ? 1.3 : on ? .5 + .4 * Math.abs(Math.sin(e * 25)) : .62;
  }
}

// Alet cubugu icin kucuk resimler
export async function thumbs(stage) {
  const n = 128, r = stage.renderer, rt = new THREE.WebGLRenderTarget(n, n, { samples: 4 }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 10), sun = new THREE.DirectionalLight(0xffffff, 3), buf = new Uint8Array(n * n * 4), cc = new THREE.Color();
  sun.position.set(-2, 3, 2); sc.add(sun, new THREE.HemisphereLight(0xffffff, 0xffc8a0, 1.4)); sc.environment = stage.scene.environment; { const L = TOOLS.map((_, i) => utensil(i)); sc.add(...L); const o = r.getRenderTarget(); r.setRenderTarget(rt); const p = r.compileAsync(sc, cam); r.setRenderTarget(o); await p; sc.remove(...L); } r.getClearColor(cc); const ca = r.getClearAlpha(); r.setClearColor(0, 0);
  const out = TOOLS.map((_, i) => {
    const u = utensil(i), c = document.createElement('canvas'), x = c.getContext('2d'), im = x.createImageData(n, n); u.position.set(0, 0, -.1); const w = new THREE.Group(); w.add(u); w.rotation.set(1.05, -.75, 0, 'YXZ'); sc.add(w); c.width = c.height = n; cam.position.set(0, 0, 3); r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, n, n, buf); sc.remove(w);
    for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) { const a = 4 * (k + n * (n - 1 - y)), b = 4 * (k + n * y); for (let q = 0; q < 3; q++) im.data[b + q] = 255 * Math.pow(buf[a + q] / 255, 1 / 2.2); im.data[b + 3] = buf[a + 3]; }
    x.putImageData(im, 0, 0); return c.toDataURL(); });
  r.setRenderTarget(null); r.setClearColor(cc, ca); rt.dispose(); return out;
}
