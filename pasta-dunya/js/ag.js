// Izgaradan ucgen ag (saf hesap; iscide calisir, three.js gerektirmez). Bozulmamis yerlerde koseler gercek sekle oturtulur, boylece hamur gibi durmaz.
import { surfaceNets, surface, shapeDist, partDist, nearParts, buildGrid, Grid } from '../shared/sdf.js';
import { PLATE_Y } from '../shared/world.js';
import { NY } from '../shared/zemin.js';
const { max, min } = Math;

const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
// Yuzey noktasinin cevresi ne kadar kapali? 1: acik, 0: kuytu
function occlude(g, x, y, z, a, b, c, R) {
  let s = 0; for (const [t, w] of [[1.3, .4], [3, .34], [6.5, .26]]) { const d = t * R; s += w * clamp((d - g.sample(x + a * d, y + b * d, z + c * d) * (g.far ? 1 : d / Math.min(d, g.h))) / d); }
  return Math.max(.12, 1 - 1.15 * s);
}
// Hucrede kenar ya da kose var mi? Duz yuzeyde kose degerleri dogrusaldir. C: 8 kose degeri + hucrenin yeri
function sharp(g, cells, v, C) {
  const i = cells[3 * v], j = cells[3 * v + 1], k = cells[3 * v + 2], o = i + g.nx * (j + g.ny * k), { d, h, nx } = g, z = nx * g.ny; let s = 0, gx = 0, gy = 0, gz = 0;
  for (let c = 0; c < 8; c++) { const e = C[c] = d[o + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * z]; s += e; gx += c & 1 ? e : -e; gy += c & 2 ? e : -e; gz += c & 4 ? e : -e; }
  C[8] = g.ox + i * h; C[9] = g.oy + j * h; C[10] = g.oz + k * h; s /= 8; gx /= 8; gy /= 8; gz /= 8;
  for (let c = 0; c < 8; c++) if (Math.abs(C[c] - s - (c & 1 ? gx : -gx) - (c & 2 ? gy : -gy) - (c & 4 ? gz : -gz)) > h * .012) return true; return false;
}
// Hucre kenarlarini kesen teget duzlemlere en yakin nokta (en kucuk kareler)
const YUZ = new Float64Array(36); // hucredeki farkli yuzlerin normalleri
function corner(D, C, h, e, X, Y, Z) {
  let a = .02, b = 0, c = 0, f = .02, g = 0, l = .02, u = 0, v = 0, w = 0, N = 0, M = 0, O = 0, cnt = 0, yuz = 0; const cx = X, cy = Y, cz = Z;
  for (let t = 0; t < 3; t++) for (let p = 0; p < 8; p++) {
    if (p >> t & 1) continue; const q = p | 1 << t; if (C[p] < 0 === C[q] < 0) continue; const X0 = C[8] + (p & 1) * h, Y0 = C[9] + (p >> 1 & 1) * h, Z0 = C[10] + (p >> 2) * h, at = k => D(t === 0 ? X0 + k * h : X0, t === 1 ? Y0 + k * h : Y0, t === 2 ? Z0 + k * h : Z0);
    // kesisim yeri; olcum biraz iceriden: disarida kose yuvarlaktir, normal sasar
    let lo = 0, hi = 1, fl = C[p], fh = C[q], k = fl / (fl - fh); for (let r = 0; r < 2; r++) { const v = at(k); if (v < 0 === fl < 0) { lo = k; fl = v; } else { hi = k; fh = v; } k = lo + (hi - lo) * Math.min(.9, Math.max(.1, fl / (fl - fh))); } k += C[p] < 0 ? -.06 : .06;
    const x = t === 0 ? X0 + k * h : X0, y = t === 1 ? Y0 + k * h : Y0, z = t === 2 ? Z0 + k * h : Z0, d = D(x, y, z); let n = (D(x + e, y, z) - d) / e, r = (D(x, y + e, z) - d) / e, s = (D(x, y, z + e) - d) / e; const L = Math.sqrt(n * n + r * r + s * s); if (L < .3) continue; n /= L; r /= L; s /= L; N += n; M += r; O += s; cnt++;
    // her yuz bir kez sayilir: kenar normali kac izgara cizgisinin kestigine gore oynamasin
    let t2 = 0; while (t2 < yuz && YUZ[3 * t2] * n + YUZ[3 * t2 + 1] * r + YUZ[3 * t2 + 2] * s < .92) t2++; if (t2 === yuz) { YUZ[3 * yuz] = n; YUZ[3 * yuz + 1] = r; YUZ[3 * yuz + 2] = s; yuz++; }
    const m = n * (x - cx) + r * (y - cy) + s * (z - cz) - d; a += n * n; b += n * r; c += n * s; f += r * r; g += r * s; l += s * s; u += n * m; v += r * m; w += s * m;
  }
  let len = Math.sqrt(N * N + M * M + O * O); if (len < 1e-3 || len > cnt * .985) return null; // yuvarlak yuzey: kose degil
  if (yuz > 1) { let n = 0, r = 0, s = 0; for (let i = 0; i < yuz; i++) { n += YUZ[3 * i]; r += YUZ[3 * i + 1]; s += YUZ[3 * i + 2]; } const L = Math.sqrt(n * n + r * r + s * s); if (L > .2) { N = n; M = r; O = s; len = L; } }
  const A = f * l - g * g, B = c * g - b * l, E = b * g - c * f, det = a * A + b * B + c * E; if (det < 1e-9) return null;
  let x = cx + (A * u + B * v + E * w) / det, y = cy + (B * u + (a * l - c * c) * v + (b * c - a * g) * w) / det, z = cz + (E * u + (b * c - a * g) * v + (a * f - b * b) * w) / det; const R = h * .55, nx = N / len, ny = M / len, nz = O / len;
  if (x < C[8] - R || y < C[9] - R || z < C[10] - R || x > C[8] + h + R || y > C[9] + h + R || z > C[10] + h + R) return null;
  // pahli/yuvarlatilmis kenar: ortak nokta yuzeyin disinda kalir, ortalama normal boyunca geri indirilir
  for (let t = 0; t < 2; t++) { const d = D(x, y, z); if (Math.abs(d) > h * .7) return null; x -= nx * d; y -= ny * d; z -= nz * d; }
  return Math.abs(D(x, y, z)) > h * .1 ? null : [x, y, z, nx, ny, nz];
}
// Turun tam hali. ground: altta zemin var, dibe dogru karart
export function perfect(type, g, ground = true) {
  const m = surfaceNets(g, 0, 0, 0, g.nx, g.ny, g.nz, () => 0), n = m.pos.length / 3, h = g.h, e = h * .12; let L = type.parts; const D = (x, y, z) => shapeDist(L, x, y, z, type.k);
  m.ao = new Float32Array(n); m.at = new Map(); const C = new Float64Array(11); const lift = Math.min(.5, h * 9);
  for (let i = 0; i < n; i++) {
    let x = m.pos[3 * i], y = m.pos[3 * i + 1], z = m.pos[3 * i + 2], a = 0, b = 1, c = 0;
    if (y > (g.lo?.[1] ?? -9) + h * .8 || !ground) {
      const X = x, Y = y, Z = z; L = nearParts(type.parts, x, y, z, h * 1.6, type.k);
      for (let k = 0; k < 2; k++) {
        const d = D(x, y, z); a = D(x + e, y, z) - D(x - e, y, z); b = D(x, y + e, z) - D(x, y - e, z); c = D(x, y, z + e) - D(x, y, z - e); const l = Math.sqrt(a * a + b * b + c * c) || 1; a /= l; b /= l; c /= l;
        if (Math.abs(d) < h * 1.2) { x -= a * d; y -= b * d; z -= c * d; }
      }
      if (Math.hypot(x - X, y - Y, z - Z) > h * 1.1) { x = X; y = Y; z = Z; }
      // Kosede nokta gercek kenara oturur (dik kesisen yuzlerin ortak noktasi); yoksa egik kenarlar testere gibi gorunur
      if (sharp(g, m.cells, i, C)) { const q = corner(D, C, h, h * .02, x, y, z); if (q) { [x, y, z, a, b, c] = q; } }
      // Keskin kosede golge bozulmasin: ag normaliyle karistir
      const p = m.nor[3 * i], q = m.nor[3 * i + 1], r = m.nor[3 * i + 2], t = a * p + b * q + c * r < .6 ? .5 : 1; a = a * t + p * (1 - t); b = b * t + q * (1 - t); c = c * t + r * (1 - t); const l = Math.hypot(a, b, c) || 1;
      m.pos[3 * i] = x; m.pos[3 * i + 1] = y; m.pos[3 * i + 2] = z; m.nor[3 * i] = a / l; m.nor[3 * i + 1] = b / l; m.nor[3 * i + 2] = c / l;
    }
    const gr = ground ? clamp(y / lift) : 1; const oc = occlude(g, x, y, z, m.nor[3 * i], m.nor[3 * i + 1], m.nor[3 * i + 2], h * 1.6); m.ao[i] = ground ? oc * (.42 + .58 * gr) : .94 + .06 * oc;
    m.at.set(m.cells[3 * i] + g.nx * (m.cells[3 * i + 1] + g.ny * m.cells[3 * i + 2]), i);
  }
  return m;
}
// dep: 0 dis yuz (boya), 1 + derinlik: kesit (pasta)
// Yenmis nesne: dokunulmamis hucrelerde tam halin noktalari kullanilir; ince hucrelerde dis yuz gercek sekle oturtulur
export function bitten(o, whole) {
  const g = o.grid, b = o.p.grid, type = o.p.type, fine = g.fine?.size, m = fine ? surface(g, 0, 0, 0, g.nx, g.ny, g.nz) : surfaceNets(g, 0, 0, 0, g.nx, g.ny, g.nz, () => 0); if (!m) return null;
  const n = m.pos.length / 3, h = g.h, di = Math.round((g.ox - b.ox) / h), dj = Math.round((g.oy - b.oy) / h), dk = Math.round((g.oz - b.oz) / h), near = new Map(); m.ao = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const i = m.cells[3 * v], j = m.cells[3 * v + 1], k = m.cells[3 * v + 2], p = i + g.nx * (j + g.ny * k), q = i + di + b.nx * (j + dj + b.ny * (k + dk)), l = fine ? m.lvl[v] : 1, H = h / l; let same = l === 1;
    for (let c = 0; c < 8 && same; c++) { const x = g.d[p + (c & 1) + (c >> 1 & 1) * g.nx + (c >> 2) * g.nx * g.ny], y = b.d[q + (c & 1) + (c >> 1 & 1) * b.nx + (c >> 2) * b.nx * b.ny]; same = x === y || fine && x < 0 && y < 0; }
    const w = same ? whole.at.get(q) : undefined;
    if (w !== undefined) { for (let c = 0; c < 3; c++) { m.pos[3 * v + c] = whole.pos[3 * w + c]; m.nor[3 * v + c] = whole.nor[3 * w + c]; } m.dep[v] = 0; m.ao[v] = whole.ao[w]; continue; }
    let x = m.pos[3 * v], y = m.pos[3 * v + 1], z = m.pos[3 * v + 2];
    if (l === 1) { const d = -b.sample(x, y, z); m.dep[v] = d < H * .5 ? 0 : 1 + d; }
    else {
      let L = near.get(p); if (!L) near.set(p, L = nearParts(type.parts, g.ox + (i + .5) * h, g.oy + (j + .5) * h, g.oz + (k + .5) * h, h * .9, type.k));
      const D = (a, b, c) => shapeDist(L, a, b, c, type.k), d = D(x, y, z);
      if (d < -H * .5) m.dep[v] = 1 - d;
      else { const e = H * .2; let a = D(x + e, y, z) - D(x - e, y, z), B = D(x, y + e, z) - D(x, y - e, z), c = D(x, y, z + e) - D(x, y, z - e); const r = Math.hypot(a, B, c) || 1; a /= r; B /= r; c /= r; m.pos[3 * v] = x -= a * d; m.pos[3 * v + 1] = y -= B * d; m.pos[3 * v + 2] = z -= c * d; if (a * m.nor[3 * v] + B * m.nor[3 * v + 1] + c * m.nor[3 * v + 2] > .3) { m.nor[3 * v] = a; m.nor[3 * v + 1] = B; m.nor[3 * v + 2] = c; } }
    }
    m.ao[v] = occlude(g, x, y, z, m.nor[3 * v], m.nor[3 * v + 1], m.nor[3 * v + 2], Math.max(H * 1.6, h * .5));
  }
  return m;
}
// Zemin agi. first: zeminin ilk hali
export function land(m, g, first, base = false) {
  const n = m.pos.length / 3; m.ao = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const x = m.pos[3 * v], y = m.pos[3 * v + 1], z = m.pos[3 * v + 2], l = m.lvl[v], d = -first.sample(x, y, z);
    if (d > (l === 1 ? .45 : .4 / l)) m.dep[v] = 1 + d;
    else if (l > 1) { const e = .7, a = first.sample(x + e, y, z) - first.sample(x - e, y, z), b = first.sample(x, y + e, z) - first.sample(x, y - e, z), c = first.sample(x, y, z + e) - first.sample(x, y, z - e), r = Math.hypot(a, b, c); if (r > .3 && (a * m.nor[3 * v] + b * m.nor[3 * v + 1] + c * m.nor[3 * v + 2]) / r > .6) { m.nor[3 * v] = a / r; m.nor[3 * v + 1] = b / r; m.nor[3 * v + 2] = c / r; } }
    m.ao[v] = occlude(g, x, y, z, m.nor[3 * v], m.nor[3 * v + 1], m.nor[3 * v + 2], Math.max(.12, 1.2 / l));
  }
  if (base) { // tabaga oturan alt yuz gorunmez, cizilmesin
    const I = m.idx, low = v => m.pos[3 * v + 1] < PLATE_Y + .3 && m.nor[3 * v + 1] < -.8; let e = 0; for (let i = 0; i < I.length; i += 3) { if (low(I[i]) && low(I[i + 1]) && low(I[i + 2])) continue; I[e] = I[i]; I[e + 1] = I[i + 1]; I[e + 2] = I[i + 2]; e += 3; } m.idx = I.slice(0, e);
  }
  return m;
}
// Zemin karosunun agi. k: 'k' 32 m'lik karo (bolunmemis hucreler), 'o' 16 m'lik kup (2-4), 'i' 4 m'lik kup (8+). x, z sarilmis karo numarasi;
// koordinatlar duz [-768, 768] araliginda kalir, dikisteki karo ikiye bolunmez
export const BOYU = { k: 32, o: 16, i: 4 }; const SEV = { k: [1, 1], o: [2, 4], i: [8, 99] };
export function zeminAg(T, k, x, y, z, ilk = false) { // ilk: dokunulmamis dunya (pisirme): yalniz yuzeyin gectigi katlar yeter
  const C = BOYU[k]; let y0 = max(0, y * C - 3), y1 = min(NY - 1, y * C + C + 3); if (k === 'k') { y0 = 0; y1 = NY - 1; if (ilk) { let a = NY, b = 0; for (let c = -3; c <= C + 3; c++) for (let i = -3; i <= C + 3; i++) { const u = T.ust(x * C + i, z * C + c); if (u < a) a = u; if (u > b) b = u; } y0 = max(0, a - 4); y1 = min(NY - 1, b + 5); } }
  const g = T.pencere([x * C - 3, y0, z * C - 3], [x * C + C + 3, y1, z * C + C + 3], true), s = surface(g, 3, k === 'k' ? 0 : y * C - y0, 3, 3 + C, k === 'k' ? NY : y * C + C - y0, 3 + C, ...SEV[k]); if (!s) return null;
  const m = land(s, T, T.ilk0 ||= { sample: (a, b, c) => T.ilkSample(a, b, c) }, k === 'k'); for (let i = 0; i < m.pos.length; i++) m.pos[i] = Math.round(m.pos[i] * 1024) / 1024; return m; // yuvarlama: pismis karolarla isirilmis komsulari arasinda catlak olmaz
}
// Zemin sadelestirmesi: hicbir halde 8 m'den uzun kenar olmaz (dunya koselerden bukulur, uzun ucgen kirisi kureden ayrilir); acik kenarlar yerinde
export const UZUN = 8;
// Koparilan parca: oyulmadan hemen once cagrilir. Alinan hacim, nesnenin kendi koordinatlarinda bir ag olur;
// ayni malzemeyle boyanir, yani arabadan kopan parcanin dis yuzu kirmizi, ici katmanlidir.
// at: (x,y,z) -> katiya uzaklik, sh: ayni noktada isirigin sekline uzaklik, first: yuzeyin ilk haline uzaklik
export function piece(c, R, at, sh, first) {
  const N = 26, h = 2.15 * R / (N - 5), g = new Grid(N, N, N, c[0] - h * (N - 1) / 2, c[1] - h * (N - 1) / 2, c[2] - h * (N - 1) / 2, h); let e = 0, any = false;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, e++) { const x = g.ox + i * h, y = g.oy + j * h, z = g.oz + k * h, s = sh(x, y, z), v = s > h ? h : Math.max(s, at(x, y, z)); g.d[e] = v; if (v < 0) any = true; }
  if (!any) return null; const m = surfaceNets(g, 0, 0, 0, N, N, N, (x, y, z) => { const d = -first(x, y, z); return d < h * .55 ? 0 : 1 + d; }); if (!m) return null;
  const n = m.pos.length / 3; m.ao = new Float32Array(n).fill(1); let x = 0, y = 0, z = 0; for (let v = 0; v < n; v++) { x += m.pos[3 * v]; y += m.pos[3 * v + 1]; z += m.pos[3 * v + 2]; } m.mid = [x / n, y / n, z / n]; return m;
}
export function leaves(type, m) {
  if (!type.leaf) return null; const [S, W, droop] = type.leaf, solid = type.parts.filter(q => !q.decal && !q.sub), G = solid.filter(q => q.m === 6), O = solid.filter(q => q.m !== 6), pos = [], nor = [], col = [], idx = [];
  const n = m.pos.length / 3, near = (L, x, y, z) => { let d = 1e9; for (const q of L) d = Math.min(d, partDist(q, x, y, z)); return d; }, b = type.bloom && linear(type.bloom[1]);
  for (let i = 0; i < n; i++) {
    if (m.dep[i] > 0) continue; const x = m.pos[3 * i], y = m.pos[3 * i + 1], z = m.pos[3 * i + 2], a = m.nor[3 * i], B = m.nor[3 * i + 1], c = m.nor[3 * i + 2], g = near(G, x, y, z); if (g > type.vox * 1.1 || near(O, x, y, z) < g) continue;
    // Konuma bagli rastgelelik: isirilinca kalan yapraklar yerinden oynamaz
    let q = Math.imul(Math.round(x * 97) + 1, 73856093) ^ Math.imul(Math.round(y * 97) + 7, 19349663) ^ Math.imul(Math.round(z * 97) + 3, 83492791); const R = () => { q = Math.imul(q ^ q >>> 15, 2246822519) + 1013904223 | 0; return ((q ^ q >>> 13) >>> 0) / 4294967296; }; const l = m.lvl?.[i] || 1; if (l > 1 && R() * l * l > 1) continue;
    for (let e2 = 0, D = (type.dense || 1) - R(); e2 === 0 || e2 < D; e2++) {
    const bl = b && R() < type.bloom[0], s = S * (.75 + .5 * R()) * (bl ? .55 : 1), r = [R() - .5, R() - .5, R() - .5]; let t, u;
    if (bl) t = [r[0] + B, r[1] - a, r[2]]; else if (droop) t = [a + r[0] * .7, B * .4 - .55 + r[1] * .5, c + r[2] * .7]; else t = [r[0] * 2 + a * .55, r[1] * 2 + B * .55 - .15, r[2] * 2 + c * .55];
    let l = Math.hypot(...t) || 1; t = t.map(v => v / l); const J = bl ? .25 : 1.2, e = [a + r[1] * J, B + r[2] * J, c + r[0] * J]; u = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]]; l = Math.hypot(...u) || 1; u = u.map(v => v / l);
    const h = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], H = bl ? .45 : .1, J2 = e2 ? type.vox * 1.3 : 0, o = [x + a * s * H + (R() - .5) * J2, y + B * s * H + (R() - .5) * J2, z + c * s * H + (R() - .5) * J2], w = bl ? s * .95 : W / S * s, k = pos.length / 3;
    const put = (f, v, j) => pos.push(o[0] + t[0] * f + u[0] * v + h[0] * j, o[1] + t[1] * f + u[1] * v + h[1] * j, o[2] + t[2] * f + u[2] * v + h[2] * j);
    put(-s * .48, 0, 0); put(-.2 * s, w * .44, s * .05); put(-.2 * s, -w * .44, s * .05); put(.2 * s, w * .42, s * .05); put(.2 * s, -w * .42, s * .05); put(s * (bl ? .48 : .62), 0, -s * .08); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4, k + 3, k + 5, k + 4);
    const N = [a * .8 + h[0] * .35, B * .8 + h[1] * .35 + .15, c * .8 + h[2] * .35], L = Math.hypot(...N) || 1, v = (.62 + .75 * R()) * (.55 + .45 * m.ao[i]), y0 = R();
    for (let j = 0; j < 6; j++) { nor.push(N[0] / L, N[1] / L, N[2] / L); if (bl) col.push(b.r + 2, b.g + 2, b.b + 2); else col.push(v * (.82 + .42 * y0), v, v * (1.1 - .4 * y0)); }
    }
  }
  if (!idx.length) return null;
  // Yapraklar karisik sirada dizilir: uzaktaki agac ayni tamponlarin sadece ilk ucte birini cizer
  const N = idx.length / 12, mixed = new Uint32Array(idx.length), gcd = (a, b) => b ? gcd(b, a % b) : a; let st = Math.max(1, Math.round(N * .618)); while (gcd(st, N) > 1) st++;
  for (let i = 0; i < N; i++) { const q = i * st % N * 12; for (let k = 0; k < 12; k++) mixed[12 * i + k] = idx[q + k]; }
  const P = new Float32Array(pos); return { pos: P, nor: new Float32Array(nor), col: new Float32Array(col), idx: mixed, far: Math.ceil(N * .34) * 12, sph: sphere(P) };
}
const linear = c => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return { r: f(c >> 16), g: f(c >> 8 & 255), b: f(c & 255) }; };
export function sphere(P) { // kapsayan kure: kutunun ortasi ve en uzak nokta
  const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let c = 0; c < 3; c++) { const v = P[i + c]; if (v < a[c]) a[c] = v; if (v > b[c]) b[c] = v; }
  const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2; let r = 0; for (let i = 0; i < P.length; i += 3) { const p = P[i] - x, q = P[i + 1] - y, w = P[i + 2] - z, d = p * p + q * q + w * w; if (d > r) r = d; } return [x, y, z, Math.sqrt(r)];
}
// Ekrana gidecek hali (bicim: mesh.js). copy: asli iscide kalacaksa tamponlar kopyalanir
export function pack(m, copy) {
  const f = a => copy ? a.slice() : a, n = m.pos.length / 3, N = new Int16Array(n * 4), A = new Uint8Array(n); for (let i = 0; i < n; i++) { N[4 * i] = m.nor[3 * i] * 32767; N[4 * i + 1] = m.nor[3 * i + 1] * 32767; N[4 * i + 2] = m.nor[3 * i + 2] * 32767; A[i] = Math.max(0, Math.min(255, m.ao[i] * 255 + .5)); }
  return { pos: f(m.pos), nor: N, dep: f(m.dep), ao: A, idx: n < 65536 ? new Uint16Array(m.idx) : f(m.idx), sph: sphere(m.pos) };
}
// Uzak gorunum: C'lik kuplere dusen noktalar tek noktada toplanir
export function coarser(m, C) {
  const n = m.pos.length / 3, to = new Int32Array(n), at = new Map(), P = [], cnt = []; let k = 0;
  for (let i = 0; i < n; i++) {
    const key = (Math.floor(m.pos[3 * i] / C) + 4096) * 67108864 + (Math.floor(m.pos[3 * i + 1] / C) + 4096) * 8192 + Math.floor(m.pos[3 * i + 2] / C) + 4096; let v = at.get(key); if (v === undefined) { at.set(key, v = k++); P.push(0, 0, 0, 0, 0, 0, 0, 0); cnt.push(0); }
    to[i] = v; const b = v * 8; for (let c = 0; c < 3; c++) { P[b + c] += m.pos[3 * i + c]; P[b + 3 + c] += m.nor[3 * i + c]; } P[b + 6] += m.dep[i]; P[b + 7] += m.ao[i]; cnt[v]++;
  }
  const o = { pos: new Float32Array(k * 3), nor: new Float32Array(k * 3), dep: new Float32Array(k), ao: new Float32Array(k), idx: null }, I = [];
  for (let v = 0; v < k; v++) { const b = v * 8, c = cnt[v], l = Math.hypot(P[b + 3], P[b + 4], P[b + 5]), flat = l < .05 * c; for (let a = 0; a < 3; a++) { o.pos[3 * v + a] = P[b + a] / c; o.nor[3 * v + a] = flat ? +(a === 1) : P[b + 3 + a] / l; } o.dep[v] = P[b + 6] / c; o.ao[v] = P[b + 7] / c; }
  for (let i = 0; i < m.idx.length; i += 3) { const a = to[m.idx[i]], b = to[m.idx[i + 1]], c = to[m.idx[i + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); } o.idx = new Uint32Array(I); return o;
}
