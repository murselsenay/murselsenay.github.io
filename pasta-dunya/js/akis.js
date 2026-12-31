// Ağza akan her şey: savrulan pasta dilimcikleri (tek cizim cagrisi), butun yutulan nesneler, sokulen koca parcalar.
// Yollar duz dunyadadir; agiz(kim) her karede sorulur, boylece kosan oyuncunun ardindan da gelirler.
import * as THREE from 'three';
import { sarf } from '../shared/kure.js';
import { objectMaterial, leafMaterial } from './cake.js';

const { sin, cos, min, max, sqrt, hypot, PI, random: R } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const N = 360, yum = t => t * t * (3 - 2 * t), kis = v => max(0, min(1, v));

// Kucuk pasta dilimi: altta sunger, arada krema ve recel, ustte kaplama. Kenarlari kopmus gibi puruzlu
function dilimcik() {
  const g = new THREE.BoxGeometry(1, .8, .72, 4, 8, 3).toNonIndexed(), p = g.attributes.position, kat = new Float32Array(p.count);
  for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / .8 + .5, k = y > .87 ? 3 : y > .5 && y < .63 ? 1 : y > .38 && y < .5 ? 2 : 0; kat[i] = kat[i + 1] = kat[i + 2] = k; }
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .13 * sin(x * 9 + y * 13) * sin(z * 11 + 2) + .07 * sin(y * 27 + z * 19), e = 1 - .16 * max(0, (x * x * 4 + z * z * 7) * .5 - .55); p.setXYZ(i, x * k * e, y * (1 - .1 * (x * x + z * z) * 4 * (y > 0 ? .5 : 1)), z * k * e); }
  g.computeVertexNormals(); g.setAttribute('kat', new THREE.BufferAttribute(kat, 1)); return g;
}

export class Akis {
  // agiz(kim, o): oyuncunun agzini o vektorune yazar, yoksa false
  constructor(stage, agiz) {
    this.st = stage; this.agiz = agiz; this.L = []; this.i = 0; this.p = Array.from({ length: N }, () => ({ t: 0 })); this.v = V(); this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.s = V(); this.bitti = null;
    const g = dilimcik(), C = this.C = ['cS', 'cK', 'cR', 'cU'].map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; });
    const m = this.mat = new THREE.MeshStandardMaterial({ roughness: .82 }); m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kat;attribute vec3 cS,cK,cR,cU;varying vec3 vRk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRk=kat<.5?cS:kat<1.5?cK:kat<2.5?cR:cU;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRk;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vRk;').replace('#include <opaque_fragment>', 'outgoingLight+=vRk*.16;\n#include <opaque_fragment>');
    };
    const M = this.mesh = new THREE.InstancedMesh(g, m, N); M.frustumCulled = false; M.castShadow = true; M.visible = false; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) M.setMatrixAt(i, z); stage.scene.add(M); this.c = new THREE.Color();
  }
  // Bir dilimcik. p: yer, v: ilk hiz, r: boy, renk: [sunger, krema, recel, ust], kim: kimin agzina, gec: havada serbest kalma, g: yercekimi
  parca(p, v, r, renk, kim, gec = .32, g = 0) {
    const k = this.i = (this.i + 1) % N, o = this.p[k]; o.t = 1e-6; o.x = p[0]; o.y = p[1]; o.z = p[2]; o.vx = v[0]; o.vy = v[1]; o.vz = v[2]; o.r = r * (.75 + R() * .5); o.kim = kim; o.gec = gec * (.85 + R() * .4); o.g = g; o.a = R() * 6.3; o.w = 4 + R() * 7; o.sure = .34 + R() * .14; o.yan = (R() - .5) * 1.4;
    for (let i = 0; i < 4; i++) { const c = this.c.set(renk[i] ?? renk[0]); this.C[i].setXYZ(k, c.r, c.g, c.b); this.C[i].needsUpdate = true; }
  }
  // Yutulan nesnenin kendisi ucar. nasil: agiz | ayak | hortum | zipkin
  nesne(o, kim, nasil = 'agiz', gec = 0, merkez = null) {
    const st = this.st, old = st.meshes.get(o.id), G = new THREE.Group(), ic = new THREE.Group(); let at = null;
    if (o.wx === undefined) return; const P = st.camera.position, wx = P.x + sarf(o.wx - P.x), wz = P.z + sarf(o.wz - P.z); G.add(ic); ic.position.set(sarf(o.x - o.wx), o.y - o.wy, sarf(o.z - o.wz)); ic.quaternion.set(...o.q); G.position.set(wx, o.wy, wz);
    if (old) { st.meshes.delete(o.id); st.moving.delete(o.id); old.removeFromParent(); old.position.set(0, 0, 0); old.quaternion.identity(); ic.add(old); at = () => { st.bare(old); old.userData.near?.dispose(); old.dispose?.(); }; }
    else { const g = st.geos.get(o.t); if (!g) return; const one = (a, b) => { const q = new THREE.InstancedMesh(a, b, 1); q.setMatrixAt(0, this.m4.identity()); q.frustumCulled = false; q.castShadow = true; ic.add(q); return q; }, L = [one(g.lods[0], objectMaterial(o.t, o.p.type, o.v))]; if (g.leaf) L.push(one(g.leaf[1] || g.leaf[0], leafMaterial(o.p.type, o.v))); at = () => L.forEach(q => q.dispose()); }
    st.dropObject(o); const boy = max(o.ax, o.ay, o.az); G.traverse(q => { q.frustumCulled = false; }); st.scene.add(G); this.L.push({ G, kim, nasil, t: -gec, sure: nasil === 'ayak' ? .3 : nasil === 'hortum' ? .75 : .55, a: V(wx, o.wy, wz), boy, at, w: [R() * 5 - 2.5, R() * 8 - 4, R() * 5 - 2.5], merkez, aci: R() * 6.3 });
  }
  // Sokulen parca (stage.morsel): yerinden baslayip agza gider. yol(o, k, dt): kendi yolunu cizmek isteyen (tepetaklak, zipkin) icin; o.agza(sn) ile agza gonderilir
  lokma(p, b, kim, { sure = .6, gec = .15, yay = 1, don = 1, yol = null } = {}) {
    if (!p) return null; const G = new THREE.Group(), m = p.many ? new THREE.InstancedMesh(p.geo, p.mat, 1) : new THREE.Mesh(p.geo, p.mat); if (p.many) m.setMatrixAt(0, new THREE.Matrix4());
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(b.pitch, b.yaw, 0, 'YXZ')).multiply(p.turn), mid = V(...p.mid).sub(V(...p.c)).applyQuaternion(q); m.quaternion.copy(q); m.position.copy(V(...p.c).applyQuaternion(q)).negate().sub(mid); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; G.add(m); G.position.set(...b.c).add(mid); this.st.scene.add(G);
    const o = { G, kim, nasil: 'lokma', t: -gec, sure, a: G.position.clone(), boy: p.R, at: () => { p.geo.dispose(); m.dispose?.(); }, w: [1.7 * don, 2.4 * don, .8 * don], yay, yol, agza: sn => { o.yol = null; o.t = 0; o.sure = sn; o.a.copy(G.position); o.yay = .25; } }; this.L.push(o); return o;
  }
  tick(dt, S) {
    const M = this.mesh, v = this.v; let var_ = false;
    for (let k = 0; k < N; k++) {
      const o = this.p[k]; if (!(o.t > 0)) continue; var_ = true; o.t += dt; let s = o.r;
      if (o.t < o.gec) { o.vy -= o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; s *= min(1, o.t / .07); o.ax = o.x; o.ay = o.y; o.az = o.z; }
      else { const u = (o.t - o.gec) / o.sure; if (u >= 1 || !this.agiz(o.kim, v)) { o.t = 0; s = 0; if (u >= 1) this.bitti?.(o.kim, o.r); } else { const e = u * u * (1.6 - .6 * u), h = sin(u * PI) * .22 * S; o.ax += o.vx * dt * (1 - u); o.ay += o.vy * dt * (1 - u) * .6; o.az += o.vz * dt * (1 - u); const dx = v.x - o.ax, dz = v.z - o.az, l = hypot(dx, dz) || 1; o.x = o.ax + dx * e - dz / l * h * o.yan; o.y = o.ay + (v.y - o.ay) * e + h * .8; o.z = o.az + dz * e + dx / l * h * o.yan; s *= 1 - .55 * u; } }
      this.q.setFromEuler(this.e.set(o.a + o.t * o.w, o.a * 2, o.t * o.w * .7)); M.setMatrixAt(k, this.m4.compose(v.set(o.x, o.y, o.z), this.q, this.s.setScalar(max(s, 1e-5))));
    }
    M.visible = var_; if (var_) M.instanceMatrix.needsUpdate = true;
    for (let i = this.L.length - 1; i >= 0; i--) {
      const o = this.L[i], G = o.G; o.t += dt; if (o.t < 0) continue; if (o.yol) { if (o.yol(o, dt) === false) this.sil(i); continue; } const u = kis(o.t / o.sure), var2 = this.agiz(o.kim, v); if (!var2) { this.sil(i); continue; }
      if (o.nasil === 'hortum' && o.merkez) { const h = kis(u / .62), c = o.merkez, l = hypot(o.a.x - c.x, o.a.z - c.z), r = (l * (1 - h) + S * .5 * h) * (1 - .3 * h), a = o.aci0 ??= Math.atan2(o.a.z - c.z, o.a.x - c.x), w = a + h * h * 9; G.position.set(c.x + cos(w) * r, o.a.y + (c.y + S * 2.1 - o.a.y) * h * h, c.z + sin(w) * r); if (u > .62) { const k = yum((u - .62) / .38); G.position.lerp(v, k); } }
      else { const e = o.nasil === 'ayak' ? u : u * u * (1.7 - .7 * u); G.position.lerpVectors(o.a, v, e); G.position.y += sin(u * PI) * S * (o.nasil === 'ayak' ? .12 : .3) * (o.yay ?? 1); }
      const kucuk = min(1, .2 * S / max(1e-3, o.boy)), s = o.nasil === 'ayak' ? 1 - u * .8 : 1 + (kucuk - 1) * yum(kis((u - .25) / .75)); G.scale.setScalar(max(1e-4, s)); G.rotation.x += o.w[0] * dt * (1 + u * 2); G.rotation.y += o.w[1] * dt; G.rotation.z += o.w[2] * dt * (1 + u * 2);
      if (u >= 1) { this.bitti?.(o.kim, o.boy, true); this.sil(i); }
    }
  }
  kay(dx, dz) { for (const o of this.p) if (o.t) { o.x += dx; o.z += dz; o.ax += dx; o.az += dz; } for (const o of this.L) { o.a.x += dx; o.a.z += dz; o.G.position.x += dx; o.G.position.z += dz; } }
  sil(i) { const o = this.L[i]; o.G.removeFromParent(); o.at?.(); this.L.splice(i, 1); }
  bosalt() { while (this.L.length) this.sil(this.L.length - 1); for (const o of this.p) o.t = 0; this.mesh.visible = false; }
}
