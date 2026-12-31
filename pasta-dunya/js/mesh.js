// Iscinin ya da sunucunun hazirladigi dizilerden three.js geometrisi. Kose bicimleri (tamsayilar 0..1 / -1..1 araligina normallenir):
//   yakin (LOD0, zemin, isirik): pos Float32x3, nor Int16x4, dep Float32 (0 boya; 1 + derinlik: kesit) ya da Uint8 0, ao Uint8
//   uzak (LOD >= 1, farMaterial): pos Float32x3, nor Int8x4, dep Uint8 (0 boya, 255 kesit), ao Uint8,
//     col Uint8x4 = [r, g, b: DOGRUSAL parca rengi, a: MAT numarasi 0..42; +128 ise rgb kopyanin renk secenegiyle (vars[v]) carpilir]
//   yaprak (leafMaterial): pos Float32x3, nor Int8x4, col Float32x3 (ton; >= 2 cicek)
// Uzak aglar sunucuda bir kez pisirilir (pisirici.js, uzak.js); stage.geos.get(id).lods = [yakin, uzak1, uzak2, uzak3, uzak4], uzaklar istendiginde kurulur.
import * as THREE from 'three';
import { buildGrid } from '../shared/sdf.js';
import { perfect, pack } from './ag.js';

const attr = (g, k, a, n) => { const f = a instanceof Float32Array, b = new THREE.BufferAttribute(a, n, !f); g.setAttribute(k, b); };
const bound = (g, [x, y, z, r]) => { g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r); return g; };
export function geometry(m) {
  const g = new THREE.BufferGeometry(), n = m.pos.length / 3; attr(g, 'position', m.pos, 3); attr(g, 'normal', m.nor, m.nor.length / n); attr(g, 'dep', m.dep, 1); attr(g, 'ao', m.ao, 1); if (m.col) attr(g, 'color', m.col, 4); g.setIndex(new THREE.BufferAttribute(m.idx, 1)); return bound(g, m.sph);
}
// Ekran kartina gidince islemci tarafindaki kopyasi birakilir (bir daha okunmayacak aglar icin)
export function birak(g) { const f = function () { this.array = new this.array.constructor(0); }; for (const k in g.attributes) g.attributes[k].onUpload(f); g.index.onUpload(f); return g; }
// [yakin, uzak]: uzak hali ayni tamponlarin bir kismi
export function leafGeometry(l) {
  if (!l) return null; const n = l.pos.length / 3, g = new THREE.BufferGeometry(); attr(g, 'position', l.pos, 3); attr(g, 'normal', l.nor, l.nor.length / n); attr(g, 'color', l.col, 3); g.setIndex(new THREE.BufferAttribute(l.idx, 1)); bound(g, l.sph);
  const far = new THREE.BufferGeometry(); for (const k in g.attributes) far.setAttribute(k, g.attributes[k]); far.setIndex(g.index); far.boundingSphere = g.boundingSphere; far.setDrawRange(0, l.far); return [g, far];
}
const cache = new Map();
export function model(id, type) { // karakter/alet parcalari
  if (!cache.has(id)) cache.set(id, geometry(pack(perfect(type, buildGrid({ ...type, whole: true }), false))));
  return cache.get(id);
}
