// Ucgen azaltma (kenar cokertme, karesel hata olcusu). Saf hesap: sunucuda pisirmede ve iscide kullanilir.
// Noktalar yerinden oynamaz, yalniz bazilari silinir: kose ozellikleri (normal, dep, ao) aynen kalir.
const { min, max, sqrt } = Math;

// m: {pos, idx}. hedef: azalan ucgen sayilari listesi. Her hedef icin {idx, hata (m)} doner (idx, m'nin noktalarina).
// seviye: her hedef icin ayrica izin verilen hata (m); hedefe inilse de hata bu sinira gelene dek azaltma surer. golge: ao farkinin metre karsiligi
// sinir {hata (m), aci (kosinus), golge, orta (false: kenar ortalarini denetleme; yumusak zemin icin yeter)}: YEREL kesin sinir. 'hata' alana yayilmis ortalamadir, buyuk duz yuzlerde tek noktanin cok kaymasini gizler; sinir verilirse silinen HER nokta yeni aga bu kadar yakin,
//   oradaki ara normal ve golge de kendininkine bu kadar benzer kalir (yakin ag: boya golgelendiricide konumdan secilir, kayan yuzey alttaki parcanin boyasini gosterir)
// uzun: bundan uzun (m) kenar olusturma. taban: ucgen sayisi bunun altina inmez (seviye ile). kilit: acik kenardaki noktalar yerinde kalir (karolar arasinda catlak olmaz). sinif: yuz basina renk sinifi; sinirlari korunur
export function azalt(m, hedef, { kilit = false, sinif = null, hata = Infinity, golge = 0, seviye = null, taban = null, sinir = null, uzun = 0 } = {}) {
  const P = m.pos, AO = m.ao, n = P.length / 3, F = Uint32Array.from(m.idx), nf = F.length / 3, Q = new Float64Array(n * 10), A = new Float64Array(n), ver = new Uint32Array(n), lock = new Uint8Array(n), dead = new Uint8Array(nf), out = [];
  const vf = Array.from({ length: n }, () => []); for (let f = 0; f < nf; f++) for (let c = 0; c < 3; c++) vf[F[3 * f + c]].push(f);
  const duzlem = (v, a, b, c, d, w) => { const o = v * 10; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d; };
  const N = new Float64Array(nf * 3), kenar = new Map();
  for (let f = 0; f < nf; f++) {
    const a = F[3 * f], b = F[3 * f + 1], c = F[3 * f + 2], ax = P[3 * a], ay = P[3 * a + 1], az = P[3 * a + 2], ux = P[3 * b] - ax, uy = P[3 * b + 1] - ay, uz = P[3 * b + 2] - az, vx = P[3 * c] - ax, vy = P[3 * c + 1] - ay, vz = P[3 * c + 2] - az;
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = sqrt(x * x + y * y + z * z) || 1e-12, w = l / 6; x /= l; y /= l; z /= l; N[3 * f] = x; N[3 * f + 1] = y; N[3 * f + 2] = z; const d = -(x * ax + y * ay + z * az);
    for (const v of [a, b, c]) { duzlem(v, x, y, z, d, w); A[v] += w; }
    for (let e = 0; e < 3; e++) { const p = F[3 * f + e], q = F[3 * f + (e + 1) % 3], k = min(p, q) * n + max(p, q), g = kenar.get(k); if (g === undefined) kenar.set(k, f); else kenar.set(k, g < 0 ? g : sinif && sinif[g] !== sinif[f] ? -2 - g : -1); }
  }
  // Acik kenarlar ve renk sinirlari: kenardan gecen dik duzlemler, cizginin kaymasini pahali yapar
  for (const [k, g] of kenar) { if (g === -1) continue; const a = Math.floor(k / n), b = k % n, f = g < 0 ? -2 - g : g; if (g >= 0 && kilit) { lock[a] = lock[b] = 1; continue; }
    const ex = P[3 * b] - P[3 * a], ey = P[3 * b + 1] - P[3 * a + 1], ez = P[3 * b + 2] - P[3 * a + 2]; let x = ey * N[3 * f + 2] - ez * N[3 * f + 1], y = ez * N[3 * f] - ex * N[3 * f + 2], z = ex * N[3 * f + 1] - ey * N[3 * f]; const l = sqrt(x * x + y * y + z * z); if (l < 1e-12) continue; x /= l; y /= l; z /= l;
    const d = -(x * P[3 * a] + y * P[3 * a + 1] + z * P[3 * a + 2]), w = (ex * ex + ey * ey + ez * ez) * (g >= 0 ? 2 : .35); duzlem(a, x, y, z, d, w); duzlem(b, x, y, z, d, w); }
  // Yigin: [bedel, silinen, kalan, surumler]
  let cap = kenar.size * 2 + 1024, H = new Float64Array(cap), HA = new Uint32Array(cap), HB = new Uint32Array(cap), VA = new Uint32Array(cap), VB = new Uint32Array(cap), hn = 0;
  const takas = (i, j) => { let t = H[i]; H[i] = H[j]; H[j] = t; for (const B of [HA, HB, VA, VB]) { t = B[i]; B[i] = B[j]; B[j] = t; } };
  const bedel = (a, b) => { const o = a * 10, p = b * 10, x = P[3 * b], y = P[3 * b + 1], z = P[3 * b + 2], q = i => Q[o + i] + Q[p + i]; return max(0, x * x * q(0) + 2 * x * y * q(1) + 2 * x * z * q(2) + 2 * x * q(3) + y * y * q(4) + 2 * y * z * q(5) + 2 * y * q(6) + z * z * q(7) + 2 * z * q(8) + q(9)); };
  const it = (a, b) => {
    if (lock[a] && lock[b]) return; let c = lock[a] ? Infinity : bedel(a, b); const e = lock[b] ? Infinity : bedel(b, a); if (e < c) { const t = a; a = b; b = t; c = e; }
    const dx = P[3 * a] - P[3 * b], dy = P[3 * a + 1] - P[3 * b + 1], dz = P[3 * a + 2] - P[3 * b + 2]; c += 1e-7 * (dx * dx + dy * dy + dz * dz); if (golge) { const e = (AO[a] - AO[b]) * golge; c += (A[a] + A[b]) * e * e; } // duz yerde once kisa kenarlar
    if (hn === cap) { cap *= 2; const buyut = (B, T) => { const q = new T(cap); q.set(B); return q; }; H = buyut(H, Float64Array); HA = buyut(HA, Uint32Array); HB = buyut(HB, Uint32Array); VA = buyut(VA, Uint32Array); VB = buyut(VB, Uint32Array); }
    let i = hn++; H[i] = c; HA[i] = a; HB[i] = b; VA[i] = ver[a]; VB[i] = ver[b]; while (i) { const p = (i - 1) >> 1; if (H[p] <= H[i]) break; takas(i, p); i = p; }
  };
  const cek = () => { hn--; if (hn) { takas(0, hn); let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hn) break; if (c + 1 < hn && H[c + 1] < H[c]) c++; if (H[i] <= H[c]) break; takas(i, c); i = c; } } return hn; };
  for (const k of kenar.keys()) it(Math.floor(k / n), k % n); const ilkK = sinir ? [...kenar.keys()] : null; kenar.clear();
  const kom = new Uint32Array(n); let tur = 0;
  const olur = (a, b) => { // a -> b: yuz ters donmesin, ag dugumlenmesin
    const S = ++tur; let ortak = 0, yuz = 0; for (const f of vf[a]) { if (dead[f]) continue; let has = false; for (let c = 0; c < 3; c++) if (F[3 * f + c] === b) has = true; if (has) yuz++; for (let c = 0; c < 3; c++) kom[F[3 * f + c]] = S; }
    const T = ++tur; for (const f of vf[b]) if (!dead[f]) for (let c = 0; c < 3; c++) { const v = F[3 * f + c]; if (v !== a && v !== b && kom[v] === S) { kom[v] = T; ortak++; } } if (ortak > yuz) return false;
    const bx = P[3 * b], by = P[3 * b + 1], bz = P[3 * b + 2];
    for (const f of vf[a]) {
      if (dead[f]) continue; const i = F[3 * f], j = F[3 * f + 1], k = F[3 * f + 2]; if (i === b || j === b || k === b) continue; const p = i === a ? j : j === a ? k : i, q = i === a ? k : j === a ? i : j;
      const ux = P[3 * p] - bx, uy = P[3 * p + 1] - by, uz = P[3 * p + 2] - bz, vx = P[3 * q] - bx, vy = P[3 * q + 1] - by, vz = P[3 * q + 2] - bz, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = sqrt(x * x + y * y + z * z);
      if (uzun && max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz) > uzun * uzun) return false; if (l < 1e-10 || (x * N[3 * f] + y * N[3 * f + 1] + z * N[3 * f + 2]) < .25 * l) return false;
    } return true;
  };
  const NR = m.nor, ev = sinir && new Array(nf).fill(null), atama = []; let SP = P, SN = NR, SA = AO; // ev: yuzun ustunde duran denetim noktalari: silinenler + ilk kenarlarin ortalari
  if (sinir) { // Orta noktalar olmadan bir kose bandi kil gibi ince ucgene sikisip kaybolabilir: silinen noktalar o ucgende dogru gorunur, yanindaki buyuk yuz duz kalir
    const G = sinir.orta === false ? [] : ilkK, M = n + G.length, sira = new Map(); SP = new Float64Array(M * 3); SN = new Float64Array(M * 3); SA = new Float64Array(M); SP.set(P); SN.set(NR); SA.set(AO);
    G.forEach((k, i) => { const a = Math.floor(k / n), b = k % n, o = n + i; let l = 0; for (let c = 0; c < 3; c++) { SP[3 * o + c] = (P[3 * a + c] + P[3 * b + c]) / 2; const v = SN[3 * o + c] = NR[3 * a + c] + NR[3 * b + c]; l += v * v; } l = sqrt(l) || 1; for (let c = 0; c < 3; c++) SN[3 * o + c] /= l; SA[o] = (AO[a] + AO[b]) / 2; sira.set(k, o); });
    for (let f = 0; f < nf; f++) for (let e = 0; e < 3; e++) { const p = F[3 * f + e], q = F[3 * f + (e + 1) % 3], k = min(p, q) * n + max(p, q), o = sira.get(k); if (o !== undefined) { (ev[f] ||= []).push(o); sira.delete(k); } }
  }
  const siki = (a, b) => {
    atama.length = 0; const Y = [], L = [a]; for (const f of vf[a]) { if (dead[f]) continue; if (ev[f]) for (const v of ev[f]) L.push(v); if (F[3 * f] !== b && F[3 * f + 1] !== b && F[3 * f + 2] !== b) Y.push(f); } if (!Y.length) return false;
    for (const v of L) {
      const x = SP[3 * v], y = SP[3 * v + 1], z = SP[3 * v + 2]; let best = Infinity, F0 = -1, U = 0, V = 0, I = 0, J = 0, K = 0;
      for (const f of Y) {
        const i = F[3 * f] === a ? b : F[3 * f], j = F[3 * f + 1] === a ? b : F[3 * f + 1], k = F[3 * f + 2] === a ? b : F[3 * f + 2], ax = P[3 * i], ay = P[3 * i + 1], az = P[3 * i + 2], ux = P[3 * j] - ax, uy = P[3 * j + 1] - ay, uz = P[3 * j + 2] - az, vx = P[3 * k] - ax, vy = P[3 * k + 1] - ay, vz = P[3 * k + 2] - az, wx = x - ax, wy = y - ay, wz = z - az;
        const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, wu = wx * ux + wy * uy + wz * uz, wv = wx * vx + wy * vy + wz * vz, D = uu * vv - uv * uv;
        const dene = (s, t) => { const p = wx - s * ux - t * vx, q = wy - s * uy - t * vy, r = wz - s * uz - t * vz, d = p * p + q * q + r * r; if (d < best) { best = d; F0 = f; U = s; V = t; I = i; J = j; K = k; } }, kis = t => max(0, min(1, t));
        const s = D > 1e-18 ? (vv * wu - uv * wv) / D : -1, t = D > 1e-18 ? (uu * wv - uv * wu) / D : -1; if (s >= 0 && t >= 0 && s + t <= 1) dene(s, t); else { dene(kis(wu / (uu || 1)), 0); dene(0, kis(wv / (vv || 1))); const e = kis((wv - uv - wu + uu) / (uu - 2 * uv + vv || 1)); dene(1 - e, e); }
      }
      if (best > sinir.hata * sinir.hata) return false; const W = 1 - U - V, ka = c => W * NR[3 * I + c] + U * NR[3 * J + c] + V * NR[3 * K + c], p = ka(0), q = ka(1), r = ka(2);
      if (p * SN[3 * v] + q * SN[3 * v + 1] + r * SN[3 * v + 2] < sinir.aci * sqrt(p * p + q * q + r * r) || Math.abs(W * AO[I] + U * AO[J] + V * AO[K] - SA[v]) > sinir.golge) return false; atama.push(v, F0);
    } return true;
  };
  let canli = nf, enc = 0; const ver2 = [...hedef];
  const kes = () => { const I = new Uint32Array(canli * 3); let e = 0; for (let f = 0; f < nf; f++) if (!dead[f]) { I[e++] = F[3 * f]; I[e++] = F[3 * f + 1]; I[e++] = F[3 * f + 2]; } out.push({ idx: I, hata: enc }); ver2.shift(); };
  const dur = h => { while (ver2.length && canli <= ver2[0] && (!seviye || h > seviye[out.length]) || ver2.length && taban && canli <= taban[out.length]) kes(); };
  if (!seviye) dur(0);
  while (ver2.length && hn) {
    const i = cek(), c = H[i]; let a = HA[i], b = HB[i]; if (VA[i] !== ver[a] || VB[i] !== ver[b]) continue; const h = sqrt(c / (A[a] + A[b])); if (h > hata) continue; if (!olur(a, b) || sinir && !siki(a, b)) { if (!sinir || lock[b] || !olur(b, a) || !siki(b, a)) continue; const t = a; a = b; b = t; } if (sinir) { for (const f of vf[a]) ev[f] = null; for (let k = 0; k < atama.length; k += 2) (ev[atama[k + 1]] ||= []).push(atama[k]); } if (seviye) { dur(h); if (!ver2.length) break; }
    if (h > enc) enc = h; ver[a] = 0xffffffff; ver[b]++; for (let k = 0; k < 10; k++) Q[b * 10 + k] += Q[a * 10 + k]; A[b] += A[a]; const L = [];
    for (const f of vf[b]) if (!dead[f]) { if (F[3 * f] === a || F[3 * f + 1] === a || F[3 * f + 2] === a) { dead[f] = 1; canli--; } else L.push(f); }
    for (const f of vf[a]) if (!dead[f]) { for (let k = 0; k < 3; k++) if (F[3 * f + k] === a) F[3 * f + k] = b; const p = F[3 * f], q = F[3 * f + 1], r = F[3 * f + 2], ux = P[3 * q] - P[3 * p], uy = P[3 * q + 1] - P[3 * p + 1], uz = P[3 * q + 2] - P[3 * p + 2], vx = P[3 * r] - P[3 * p], vy = P[3 * r + 1] - P[3 * p + 1], vz = P[3 * r + 2] - P[3 * p + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = sqrt(x * x + y * y + z * z) || 1; N[3 * f] = x / l; N[3 * f + 1] = y / l; N[3 * f + 2] = z / l; L.push(f); }
    vf[a] = []; vf[b] = L; const S = ++tur; kom[b] = S; for (const f of L) for (let k = 0; k < 3; k++) { const v = F[3 * f + k]; if (kom[v] !== S) { kom[v] = S; it(v, b); } }
    if (!seviye) dur(0);
  }
  if (ver2.length) { kes(); while (ver2.length) { out.push(out.at(-1)); ver2.shift(); } } return out;
}
// Yalniz kullanilan noktalari birak. alan: tasinacak ozellikler {ad: bilesen sayisi}
export function sikistir(m, idx, alan) {
  const n = m.pos.length / 3, to = new Int32Array(n).fill(-1), sec = []; const I = new Uint32Array(idx.length); for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (to[v] < 0) { to[v] = sec.length; sec.push(v); } I[i] = to[v]; }
  const o = { idx: I }; for (const [k, s] of Object.entries(alan)) { const a = m[k], b = new a.constructor(sec.length * s); for (let i = 0; i < sec.length; i++) for (let c = 0; c < s; c++) b[i * s + c] = a[sec[i] * s + c]; o[k] = b; } return o;
}

// En kaba hal: noktalar 'boy' kenarli kuplerde birlesir (tel cit, bisiklet gibi ince seyler kenar daraltmayla sadelesmez). Donen: idx (var olan noktalar)
export function kume(m, idx, boy) {
  const P = m.pos, K = new Map(), rep = new Map(), of = v => { let k = rep.get(v); if (k === undefined) rep.set(v, k = Math.floor(P[3 * v] / boy + .5) + ',' + Math.floor(P[3 * v + 1] / boy + .5) + ',' + Math.floor(P[3 * v + 2] / boy + .5)); return k; };
  for (const v of idx) { const k = of(v); let e = K.get(k); if (!e) K.set(k, e = { x: 0, y: 0, z: 0, n: 0, v: -1, d: Infinity }); e.x += P[3 * v]; e.y += P[3 * v + 1]; e.z += P[3 * v + 2]; e.n++; }
  for (const [v, k] of rep) { const e = K.get(k), d = (P[3 * v] - e.x / e.n) ** 2 + (P[3 * v + 1] - e.y / e.n) ** 2 + (P[3 * v + 2] - e.z / e.n) ** 2; if (d < e.d) { e.d = d; e.v = v; } }
  const out = [], var_ = new Set(); for (let f = 0; f < idx.length; f += 3) { const a = K.get(of(idx[f])).v, b = K.get(of(idx[f + 1])).v, c = K.get(of(idx[f + 2])).v; if (a === b || b === c || a === c) continue; const s = a < b && a < c ? [a, b, c] : b < c ? [b, c, a] : [c, a, b], k = s.join(); if (var_.has(k)) continue; var_.add(k); out.push(...s); }
  return Uint32Array.from(out);
}
