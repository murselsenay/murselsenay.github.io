// Blender modelinin dokunulmamis hali kendi ucgenleriyle cizilir (izgaradan orulen agdan daha duzgun ve daha az ucgenli): yalniz pisirmede kullanilir.
// Isirilinca nesne izgara agina gecer (ag.js bitten). Gizli ucgenler atilir, uzun kenarlar bolunur (kose golgesi buyuk yuzlere yayilmasin).
import { TB } from '../shared/model.js';
import { azalt, kume } from './azalt.js';
import { boyaci, uzakAg } from './uzak.js';
const { sqrt, max } = Math, ESIK = Math.cos(42 * Math.PI / 180);

// L: en uzun kenar. Donen: {pos, nor, idx, vs: kosenin parcasi}
function ucgenler(M, L) {
  const { T, I, n, G, K, KP } = M, pos = [], nor = [], vs = [], idx = [], yuz = new Map(), at = new Map();
  for (let t = 0; t < n; t++) for (let c = 0; c < 3; c++) { const v = I[3 * t + c], l = yuz.get(v); if (l) l.push(t); else yuz.set(v, [t]); }
  for (let k = 0; k < KP.length; k++) for (let t = K[k]; t < K[k + 1]; t++) {
    if (G[t]) continue; const o = t * TB, X = T[o + 12], Y = T[o + 13], Z = T[o + 14], f = [0, 1, 2].map(c => {
      const v = I[3 * t + c]; let x = 0, y = 0, z = 0; for (const u of yuz.get(v)) { const q = u * TB, A = T[q + 12], B = T[q + 13], C = T[q + 14]; if (A * X + B * Y + C * Z < ESIK) continue; const w = sqrt(max(0, T[q + 9] * T[q + 11] - T[q + 10] * T[q + 10])); x += A * w; y += B * w; z += C * w; }
      const l = sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l; const key = v + ',' + Math.round(x * 50) + ',' + Math.round(y * 50) + ',' + Math.round(z * 50); let e = at.get(key);
      if (e === undefined) { at.set(key, e = pos.length / 3); pos.push(T[o] + (c === 1 ? T[o + 3] : c === 2 ? T[o + 6] : 0), T[o + 1] + (c === 1 ? T[o + 4] : c === 2 ? T[o + 7] : 0), T[o + 2] + (c === 1 ? T[o + 5] : c === 2 ? T[o + 8] : 0)); nor.push(x, y, z); vs.push(KP[k]); } return e;
    }); idx.push(...f);
  }
  // En uzun kenardan ikiye bol: karar yalniz kenarin boyuna bagli, komsu ucgen de ayni noktadan bolunur
  const orta = new Map(), uz = (a, b) => (pos[3 * a] - pos[3 * b]) ** 2 + (pos[3 * a + 1] - pos[3 * b + 1]) ** 2 + (pos[3 * a + 2] - pos[3 * b + 2]) ** 2, L2 = L * L, out = [], Y = [...idx];
  while (Y.length) {
    const c = Y.pop(), b = Y.pop(), a = Y.pop(), p = uz(a, b), q = uz(b, c), r = uz(c, a); if (p <= L2 && q <= L2 && r <= L2) { out.push(a, b, c); continue; }
    const [u, v, w] = p >= q && p >= r ? [a, b, c] : q >= r ? [b, c, a] : [c, a, b], key = u < v ? u * 4194304 + v : v * 4194304 + u; let m = orta.get(key);
    if (m === undefined) { orta.set(key, m = pos.length / 3); let x = nor[3 * u] + nor[3 * v], y = nor[3 * u + 1] + nor[3 * v + 1], z = nor[3 * u + 2] + nor[3 * v + 2]; const l = sqrt(x * x + y * y + z * z) || 1; for (let k = 0; k < 3; k++) pos.push((pos[3 * u + k] + pos[3 * v + k]) / 2); nor.push(x / l, y / l, z / l); vs.push(vs[u]); } Y.push(u, m, w, m, v, w);
  }
  return { pos: Float64Array.from(pos), nor: Float32Array.from(nor), idx: Uint32Array.from(out), vs: Uint32Array.from(vs) };
}
// golge(g, m, zemin): pisirici'nin kose golgesi. Donen: {yakin: {pos, nor, ao, idx}, uzak: uzak bicim (en ince uzak hal)}
export function hamHal(id, type, g, golge) {
  const M = type.parts[0].model, h = g.h; let L = h * 5, m = ucgenler(M, L); for (let i = 0; i < 6 && m.idx.length > 3 * 16000; i++) m = ucgenler(M, L *= 1.5); m.ao = golge(g, m, true);
  const renk = boyaci(id, type).renk, u = { ...m, dep: null, vs: Uint32Array.from(m.vs, i => renk[i]) }, sinif = Uint32Array.from({ length: m.idx.length / 3 }, (_, f) => u.vs[m.idx[3 * f]]);
  const q = azalt(u, [0], { sinif, hata: h * .03, golge: h * .5 })[0]; return { yakin: m, uzak: uzakAg(u, q.idx, null) };
}
// Kafesli modelde (kule, kopru) kenar cokertme tikanir ve butun seviyeler ayni ag olur: butceye inmeyen her seviye kendi olcusunde kumelenir
export function kafes(u, m, hedef, b) {
  for (let i = 1; i < u.length; i++) { const q = u[i], n = q.idx.length / 3; if (n <= hedef[i] * 1.6) continue; for (const k of [110, 85, 64, 48, 36, 28, 22, 16, 11, 8, 6]) { const I = kume(m, q.idx, b / k); if (I.length / 3 <= hedef[i] * 1.5 && I.length > 60) { u[i] = { idx: I, hata: max(q.hata, b / k * .6) }; break; } } }
}
