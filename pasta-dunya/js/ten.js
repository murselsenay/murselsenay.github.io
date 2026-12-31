// El ve oyuncu govdesi: asil malzemenin programi soguk acilista ~9 sn derlenir. O bitene dek ayni ag, kose renkleriyle ve three'nin duz malzemesiyle cizilir;
// bitince asil malzemeye gecilir (scene.js agirHazir zinciri tenHazir'i cagirir)
import * as THREE from 'three';
import { boyaci } from './uzak.js';
let hazir = false, sade = null; const bekleyen = [], renkler = new Map();
const renkli = (g, type, v, s) => { // ag ortak, renk oyuncuya gore: nitelikler paylasilir, yalniz renk eklenir
  const k = g.uuid + '|' + v + '|' + s; let q = renkler.get(k); if (q) return q; q = new THREE.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(g.index); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox;
  const c = new THREE.Color(), hex = x => x === 'V' ? v : x === 'S' ? s : x, T = { ...type, parts: type.parts.map(p => ({ ...p, c: hex(p.c) })) }, B = boyaci('ten', T), P = g.attributes.position, N = g.attributes.normal, C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const u = B(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)); C[3 * i] = (u >>> 24) / 255; C[3 * i + 1] = (u >>> 16 & 255) / 255; C[3 * i + 2] = (u >>> 8 & 255) / 255; } q.setAttribute('color', new THREE.BufferAttribute(C, 3)); renkler.set(k, q); return q;
};
export function tenli(m, type, v, s = 0xf2c19b) {
  if (hazir) return m; const asil = [m.geometry, m.material]; m.geometry = renkli(m.geometry, type, v, s); m.material = sade ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }); bekleyen.push([m, asil]); return m;
}
export function tenHazir() { hazir = true; for (const [m, [g, a]] of bekleyen) { m.geometry = g; m.material = a; } bekleyen.length = 0; renkler.clear(); sade?.dispose(); }
