// Uzay: makaron ay, uzaktaki simit, gezegenin yenmeyen cekirdegi ve buyudukce mavi gogun yildizlara birakmasi (golgelendiricisi isik.js Gok icinde).
import * as THREE from 'three';
import { PLATE_Y } from '../shared/world.js';
import { build } from './temel.js';
import { kure, uKure } from './kuregor.js';
const { min, max, PI, cos, sin } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);

// Cekirdek: kabugun altinda, finale kadar yenmeyen parlak karamel. Kutupsal duz ag; bukulunce tam kure olur
function cekirdekAgi() {
  const A = 96, B = 72, pos = [0, 0, 0], idx = []; for (let j = 1; j <= B; j++) for (let i = 0; i < A; i++) { const a = i / A * 2 * PI, r = (j / B) ** 1.25; pos.push(cos(a) * r, 0, sin(a) * r); }
  for (let i = 0; i < A; i++) idx.push(0, 1 + (i + 1) % A, 1 + i); for (let j = 1; j < B; j++) for (let i = 0; i < A; i++) { const a = 1 + (j - 1) * A + i, b = 1 + (j - 1) * A + (i + 1) % A; idx.push(a, b, a + A, b, b + A, a + A); }
  const g = new THREE.BufferGeometry(), n = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('dep', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); g.setIndex(idx); return g;
}
const profil = L => new THREE.LatheGeometry(L.map(([x, y]) => new THREE.Vector2(x, y)), 48);

export class Uzay {
  constructor(scene, gok, sd) {
    this.gok = gok; this.sd = sd;
    const m = build('cekirdek', {}, '', `
 // Kalin sir: genis karamel deniz, ustune akmis cikolata; kenari kabarik. Yalniz genis bicimler, ince desen yok: uzaktan titremesin
 vec2 p=vL.xz;p+=(vec2(vn(vec3(p*.012,3.)),vn(vec3(p*.012,9.)))-.5)*46.;
 #define SIR(q) (vn(vec3((q)*.017,1.))*.68+vn(vec3((q)*.041,5.))*.32)
 float a=SIR(p),ax=SIR(p+vec2(2.,0.)),az=SIR(p+vec2(0.,2.)),w=max(.012,gPx*.022),t=smoothstep(.5-w,.5+w,a),kn=exp(-pow((a-.52)/.03,2.)),u=clamp(1.5-gPx*.5,0.,1.);
 vec3 kar=mix(vec3(.56,.2,.03),vec3(.86,.42,.09),smoothstep(.5,.22,a)),cik=mix(vec3(.17,.06,.028),vec3(.26,.1,.045),smoothstep(.5,.75,a));c=mix(kar,cik,t);
 sR=mix(.26,.3,t);sCoat=.8;sWrap=.5;sSss=mix(vec3(.8,.36,.08),vec3(.3,.1,.05),t);sAo=1.-.22*exp(-pow((a-.475)/.02,2.))*u;sG=vec3(a-ax,0.,a-az)*-9.*kn*u;
 float ke=1.-abs(dot(G,V));sGlow=mix(.3,.1,t)+.5*ke*ke*ke;`, {}, 'vL=(modelMatrix*vec4(position,1.)).xyz;vM=mat3(viewMatrix);/* ag yalniz x ve z yonunde buyutulur: olcekli matris normali ucgen ucgen bozuyordu */');
    const c = this.cek = new THREE.Mesh(cekirdekAgi(), m); c.frustumCulled = false; c.receiveShadow = true; c.renderOrder = 4; scene.add(c);
    // Gokteki tatlilar: kameranin yaninda tasinir, bukulmez (kuregor.js Eldeki siralari)
    const S = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r, fog: false, transparent: true, depthWrite: true }), G = this.gok3 = new THREE.Group(); G.renderOrder = -20; this.mats = [];
    const ekle = (g, geo, mat, y = 0) => { const q = new THREE.Mesh(geo, mat); q.position.y = y; q.renderOrder = -20; q.frustumCulled = false; g.add(q); if (!this.mats.includes(mat)) this.mats.push(mat); return q; };
    const ay = this.ay = new THREE.Group(); ay.renderOrder = -20; const kabuk = S(0xff9ec2, .62), krema = S(0xfff3df, .5), k = profil([[0, .62], [.35, .6], [.68, .5], [.9, .32], [1, .16], [1.05, .13], [1.04, .07], [.98, .03], [0, .03]]);
    ekle(ay, k, kabuk, .13); const alt = ekle(ay, k, kabuk, -.13); alt.rotation.x = PI; ekle(ay, profil([[0, -.17], [.9, -.17], [.99, -.1], [1.01, 0], [.99, .1], [.9, .17], [0, .17]]), krema); ay.rotation.set(.95, .2, .35); ay.position.set(-.62, .5, -.6).normalize().multiplyScalar(2100); ay.scale.setScalar(150); G.add(ay);
    const si = this.simit = new THREE.Group(); si.renderOrder = -20; ekle(si, new THREE.TorusGeometry(1, .46, 24, 48), S(0xd99a52, .7)); const sos = ekle(si, new THREE.TorusGeometry(1, .47, 24, 48), S(0x8f5be8, .28)); sos.position.z = .07; sos.scale.z = .92; si.position.set(.86, .34, .4).normalize().multiplyScalar(2300); si.scale.setScalar(62); si.rotation.set(.5, -1.1, .3); G.add(si); scene.add(G);
  }
  // k: uzay payi (0 mavi gok, 1 yildizlar), kam: kamera
  tick(k, kam, t) {
    const u = this.gok.u, p = kam.position, C = this.v ||= V(); u.k.value = k; u.uPik.value = 1.5 * Math.tan(kam.fov * PI / 360) / innerHeight; C.set(p.x - uKure.value.x, p.y + kure.R, p.z - uKure.value.y); const D = C.length(); u.uUst.value.copy(C).divideScalar(D); u.uDal.value = Math.acos(min(1, kure.R / D));
    const s = min(PI * kure.R, 767); this.cek.position.set(uKure.value.x, PLATE_Y - .06, uKure.value.y); this.cek.scale.set(s, 1, s);
    const g = this.gok3; g.visible = k > .02; if (!g.visible) return; g.position.copy(p); const o = min(1, max(0, k * 1.6 - .2)); for (const m of this.mats) m.opacity = o; this.ay.rotation.z = .35 + sin(t * .05) * .12; this.ay.rotation.y = t * .03; this.simit.rotation.z = t * .06;
  }
}
