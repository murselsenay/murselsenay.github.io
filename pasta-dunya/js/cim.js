// Oyuncunun cevresinde beliren cim ve kasabaya serpilen cicekler
import * as THREE from 'three';
import { rng } from '../shared/world.js';
import { blok, GN, MN, BL, BW, PB } from './cimveri.js';
import { sarf } from './kuregor.js';
import { shared, build } from './cake.js';
import { cimRenk } from './zemin.js';

const { min, max, sin, cos } = Math, NEAR = 56; // NEAR: ciceklerin dizildigi uzaklik (golgelendirici 34-46 m arasinda yavasca kucultur, yeniden dizilme gorunmez)
let cicekMat = null; const sonumlu = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `transformed*=1.-smoothstep(34.,46.,uKure.w>0.?kureFark(instanceMatrix[3].xyz).z:0.);
#include <project_vertex>`); }; return m; };
function merge(list) { // [geometri, renk]
  const pos = [], nor = [], col = [], idx = [], c = new THREE.Color();
  for (const [g, k] of list) { const b = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); c.set(k); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b); for (const i of g.index.array) idx.push(i + b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}

export class Lawn {
  constructor(scene) {
    this.scene = scene;
    const rand = rng(31), pos = [], tip = [], idx = [], BL = 6, MAX = 26000;
    for (let b = 0; b < BL; b++) { // bir tutam: 6 ince yaprak, boylari ve egimleri farkli
      const a = b * 1.05 + rand(), r = .015 + rand() * .1, x = cos(a) * r, z = sin(a) * r, w = .0055 + rand() * .0045, h = .07 + rand() * rand() * .15, lean = (.25 + rand() * .75) * h, t = a + 1.57 + rand(), s = pos.length / 3;
      const put = (k, y, l) => { pos.push(x + cos(t) * w * k + cos(a) * l, y, z + sin(t) * w * k + sin(a) * l); tip.push(k, y / h, b / BL); };
      put(-1, 0, 0); put(1, 0, 0); put(-.8, h * .6, lean * .3); put(.8, h * .6, lean * .3); put(0, h, lean); idx.push(s, s + 1, s + 2, s + 1, s + 3, s + 2, s + 2, s + 3, s + 4);
    }
    const g = this.geo = new THREE.InstancedBufferGeometry(), at = new Float32Array(MAX * 4); for (let i = 0; i < at.length; i++) at[i] = rand();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 3)); g.setAttribute('seed', new THREE.InstancedBufferAttribute(at, 4)); g.setIndex(idx);
    this.u = { uG: { value: null }, uYk: { value: null }, uM: { value: null }, uH: { value: new THREE.Vector3(1, 1, 1) }, uEye: { value: new THREE.Vector3() }, uL: { value: 1 }, uK: { value: 1 } };
    // Her tutam oyuncunun cevresinde kendi karosunda durur; karolar uc boy: siklik uzaklastikca yumusakca azalir, yapraklar kalinlasir
    const m = build('cim', this.u, 'varying vec3 vC;', 'c=vC;sR=.6;sWrap=.45;sSss=vec3(.55,.75,.12);sF0=.03;', { side: THREE.DoubleSide }, `
 float cls=fract(seed.w*7.3),LL=uL>1.?(cls<.42?15.36:cls<.78?33.391304:76.8):(cls<.42?9.0352941:cls<.78?19.948052:46.545455); // hepsi 1536'yi tam boler: dunyanin dikisinde cim yer degistirmez
 vec2 P=uEye.xz+mod(seed.xy*LL-uEye.xz+LL*.5,LL)-LL*.5;vec4 Gd=texture2D(uG,((P+uH.x)*2.+.5)/uH.y);
 int yz=int(texelFetch(uYk,ivec2(mod(P+uH.x,uH.x*2.)),0).r);float far=length(P-uEye.xz),mac=vn(vec3(P.x,0.,P.y)*.0833333)*.6+vn(vec3(P.x,0.,P.y)*.2916667)*.4,mid=vn(vec3(P.x,0.,P.y)*1.7083333),big=vn(vec3(P.x,3.,P.y)*.5416667);
 float k=uK*(.55+.75*seed.z)*mix(.55,1.35,big)*smoothstep(-.05,.3,Gd.g)*smoothstep(.55,.85,texture2D(uM,((P+uH.x)*4.+.5)/uH.z).r)*(1.-smoothstep(LL*.3,LL*.49,far));k*=yz==0?1.:yz==9?.45:yz==12?step(.7,seed.z)*.8:0.;
 float a=seed.w*6.283;vec3 q=position*k;q.xz=vec2(cos(a)*q.x-sin(a)*q.z,sin(a)*q.x+cos(a)*q.z);vec2 yan=(cameraPosition.xz-P)/max(far,.5);q.xz+=vec2(-yan.y,yan.x)*tip.x*.0011*min(far,24.)*step(.01,k)*(1.-tip.y*.8);
 float w=sin(uTime*1.5+P.x*.351796+P.y*.249529)*.6+sin(uTime*2.9+P.x*1.300826+seed.z*4.)*.3;q.xz+=vec2(.8,.5)*w*.04*k*tip.y*tip.y;
 transformed=vec3(P.x,Gd.r-.015,P.y)+q;
 float kuru=smoothstep(.56,.86,vn(vec3(P.x,Gd.r,P.y)*.1666667+9.))*.42;vec3 b=mix(mix(${cimRenk(0)},${cimRenk(1)},mac*.7+mid*.3),${cimRenk(2)},kuru),tp=mix(b*1.5,vec3(.62,.62,.16),step(.93,fract(seed.z*13.+tip.z))*.7)*mix(vec3(.85,.95,.8),vec3(1.2,1.08,.9),fract(seed.x*9.+tip.z*3.));
 vC=mix(b*.62,tp,smoothstep(.0,1.,tip.y));vDA=vec2(0.,mix(.5,1.,tip.y));vL=transformed;vNormal=normalize(normalMatrix*normalize(vec3(q.x*.6,.12,q.z*.6)));`, `attribute vec4 seed;attribute vec3 tip;varying vec2 vDA;varying vec3 vL,vC;varying mat3 vM;uniform sampler2D uG,uM;uniform highp usampler2D uYk;uniform vec3 uEye,uH;uniform float uL,uK,uTime;uniform highp sampler3D uN;
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uN,(i+f+.5)/64.,0.).r;}
`);
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; scene.add(this.mesh); this.count('orta');
    // Cicek: taç yapraklar renkli, sap ve goz sabit
    const petals = [], S = (r, x, y, z, a = 1, b = 1, c = 1) => new THREE.SphereGeometry(r, 5, 2).scale(a, b, c).translate(x, y, z);
    for (let i = 0; i < 5; i++) { const a = i * 1.257; petals.push([S(.045, 0, 0, 0, 1.15, .38, .8).rotateZ(.35).translate(.05, .2, 0).rotateY(a), 0xffffff]); }
    const leaf = [[new THREE.CylinderGeometry(.007, .009, .2, 3, 1, true).translate(0, .1, 0), 0x3f6a24], [S(.028, 0, .205, 0, 1, .7, 1), 0xd9a01c], [S(.04, 0, 0, 0, 1.4, .16, .55).rotateZ(.7).translate(.05, .07, 0), 0x4c7a2c], [S(.04, 0, 0, 0, 1.4, .16, .55).rotateZ(-.7).translate(-.05, .05, 0), 0x4c7a2c]];
    this.n = 2600; this.fl = [merge(petals), merge(leaf)].map((q, i) => { const f = new THREE.InstancedMesh(q, cicekMat ||= sonumlu(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 })), this.n); f.frustumCulled = false; f.receiveShadow = true; f.castShadow = false; scene.add(f); return f; });
  }
  count(q) { const n = { dusuk: 3500, orta: 13000, yuksek: 26000 }[q]; this.geo.instanceCount = n; this.mesh.visible = n > 0; this.want = n > 0; }
  // Pencere dokulari bir kez kurulur; bloklar oyuncu yurudukce dolar (cimveri.js)
  setup(world) {
    this.world = world; this.D ||= new Float32Array(GN * GN * 2); this.M ||= new Uint8Array(MN * MN); this.D.fill(-1); this.M.fill(0); this.blok = new Int32Array(PB * PB).fill(-1); this.cic = new Array(PB * PB).fill(null); this.ilk = true;
    if (!this.tex) {
      this.tex = new THREE.DataTexture(this.D, GN, GN, THREE.RGFormat, THREE.FloatType); this.mask = new THREE.DataTexture(this.M, MN, MN, THREE.RedFormat, THREE.UnsignedByteType); for (const t of [this.tex, this.mask]) { t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; }
      this.sira = []; for (let k = -7; k <= 7; k++) for (let i = -7; i <= 7; i++) if (i * i + k * k < 60) this.sira.push([i, k]); this.sira.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);
    }
    this.u.uG.value = this.tex; this.u.uM.value = this.mask; this.u.uH.value.set(world.half, GN, MN); this.u.uYk.value = this.yuz; this.tex.needsUpdate = this.mask.needsUpdate = true; this.spot = null;
  }
  // Oyuncunun cevresindeki eksik bloklar, yakindan uzaga; kare basina ms kadar
  doldur(eye, ms) {
    const t = performance.now(), cx = Math.floor((eye[0] + this.world.half) / BL), cz = Math.floor((eye[2] + this.world.half) / BL); let n = 0;
    for (const [i, k] of this.sira) {
      const bx = ((cx + i) % BW + BW) % BW, bz = ((cz + k) % BW + BW) % BW, y = bx % PB + PB * (bz % PB), id = bx + BW * bz; if (this.blok[y] === id) continue;
      this.blok[y] = id; this.cic[y] = blok(this.world, bx, bz, this.D, this.M); this.spot = null; n++; if (performance.now() - t > ms) break;
    }
    if (n) this.tex.needsUpdate = this.mask.needsUpdate = true; return n;
  }
  // Yakindaki cicekleri diz
  plant(eye) {
    if (!this.blok || this.spot && Math.hypot(sarf(this.spot[0] - eye[0]), sarf(this.spot[1] - eye[2])) < 9) return; this.spot = [eye[0], eye[2]]; const mt = this.mt ||= new THREE.Matrix4(), q = this.qt ||= new THREE.Quaternion(), e = this.eu ||= new THREE.Euler(), p = this.pt ||= new THREE.Vector3(), s = this.st ||= new THREE.Vector3(), c = this.co ||= [0xd9708a, 0xe8bd4a, 0xf3ecdc, 0xd9783f, 0x9a86c4, 0xf3ecdc].map(x => new THREE.Color(x)); let n = 0;
    for (const F of this.cic) if (F) for (let i = 0; i < F.length && n < this.n; i += 6) { const x = F[i], z = F[i + 2], h = F[i + 3]; if (!h || Math.abs(sarf(x - eye[0])) > NEAR || Math.abs(sarf(z - eye[2])) > NEAR) continue; e.set(.25 * sin(F[i + 4] * 7), F[i + 4], .25 * cos(F[i + 4] * 5)); mt.compose(p.set(x, F[i + 1] - .02, z), q.setFromEuler(e), s.set(h, h, h)); this.fl[0].setMatrixAt(n, mt); this.fl[1].setMatrixAt(n, mt); this.fl[0].setColorAt(n, c[F[i + 5]]); n++; }
    for (const m of this.fl) { m.count = n; m.instanceMatrix.needsUpdate = true; } if (this.fl[0].instanceColor) this.fl[0].instanceColor.needsUpdate = true;
  }
  // Isirilan yerdeki cim ve cicekler: o bloklar bir sonraki karede yeniden hesaplanir (cim o an gorunmese de isaretlenir)
  trim(x0, z0, x1, z1) {
    if (!this.blok) return; const h = this.world.half, b = v => Math.floor((v + h) / BL); for (let k = b(z0); k <= b(z1); k++) for (let i = b(x0); i <= b(x1); i++) { const bx = (i % BW + BW) % BW, bz = (k % BW + BW) % BW, y = bx % PB + PB * (bz % PB); if (this.blok[y] === bx + BW * bz) this.blok[y] = -1; }
  }
  show(v) { this.vis = v; for (const m of this.fl) m.visible = v; if (!v) this.mesh.visible = false; }
  tick(S, eye) { const f = 1 - THREE.MathUtils.smoothstep(S, 4, 7), two = S > 2.2 ? 1.7 : 1; this.mesh.visible = this.want && this.vis !== false && f > 0 && !!this.blok; for (const m of this.fl) m.visible = this.vis !== false && S < 9; if (S < 9 && this.blok && this.vis !== false) { this.doldur(eye, this.ilk ? 25 : 1.5); this.ilk = false; this.plant(eye); } this.u.uL.value = two; this.u.uK.value = f * (two > 1 ? 1.35 : 1); this.u.uEye.value.set(...eye); }
}
