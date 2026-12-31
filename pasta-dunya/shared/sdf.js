// Nesneler basit sekillerin (parca) listesi olarak tanimlanir.
// Ayni liste hem JS'te carpisma/oyma icin, hem GLSL'de boyama icin kullanilir.
//
// Parca: {t, p:[x,y,z], s, r, c, decal, sub, rot:[eksen, aci], d:eksen, rep, lim}
//  t: box | sph | ell | cyl | cone | gab | tri | kap | kama | sim | pol | ag (Blender modeli, turun tek parcasi: model.js)
//  decal: sekli degistirmez, sadece icinde kalan yuzeyi boyar
//  sub: listede kendinden once gelenlerden cikarilir
//  mx/mz: parca x/z ekseninde aynalanir (iki parca yerine bir)

const { abs, max, min, sqrt, hypot, sin, cos, round } = Math;

export function partDist(q, x, y, z) {
  if (q.t === 'ag') return q.uz(x, y, z); // Blender modeli (model.js)
  if (q.mx) x = abs(x); if (q.mz) z = abs(z);
  x -= q.p[0]; y -= q.p[1]; z -= q.p[2];
  if (q.rot) {
    if (q.rc === undefined) { q.rc = cos(q.rot[1]); q.rs = sin(q.rot[1]); } const c = q.rc, s = q.rs; // aci bir kez hesaplanir
    let a;
    if (q.rot[0] === 'x') { a = c * y + s * z; z = -s * y + c * z; y = a; }
    else if (q.rot[0] === 'y') { a = c * x - s * z; z = s * x + c * z; x = a; }
    else { a = c * x + s * y; y = -s * x + c * y; x = a; }
  }
  if (q.rep) {
    const f = (v, r, l) => r ? v - r * max(-l, min(l, round(v / r))) : v;
    x = f(x, q.rep[0], q.lim[0]); y = f(y, q.rep[1], q.lim[1]); z = f(z, q.rep[2], q.lim[2]);
  }
  if (q.d === 'x') { const a = x; x = y; y = a; }
  else if (q.d === 'z') { const a = z; z = y; y = a; }
  const s = q.s, r = q.r || 0;
  switch (q.t) {
    case 'sph': return sqrt(x * x + y * y + z * z) - s;
    case 'ell': {
      const X = x / s[0], Y = y / s[1], Z = z / s[2], k0 = sqrt(X * X + Y * Y + Z * Z);
      const U = X / s[0], T = Y / s[1], R = Z / s[2], k1 = sqrt(U * U + T * T + R * R);
      return k1 < 1e-9 ? -min(s[0], s[1], s[2]) : k0 * (k0 - 1) / k1;
    }
    case 'box': {
      const a = abs(x) - s[0] + r, b = abs(y) - s[1] + r, c = abs(z) - s[2] + r;
      const A = a > 0 ? a : 0, E = b > 0 ? b : 0, C = c > 0 ? c : 0;
      return sqrt(A * A + E * E + C * C) + min(max(a, b, c), 0) - r;
    }
    case 'cyl': { // s:[yaricap, yari yukseklik]
      const a = sqrt(x * x + z * z) - s[0] + r, b = abs(y) - s[1] + r;
      const A = a > 0 ? a : 0, E = b > 0 ? b : 0;
      return sqrt(A * A + E * E) + min(max(a, b), 0) - r;
    }
    case 'cone': { // s:[alt yaricap, ust yaricap, yari yukseklik]
      const l = sqrt(x * x + z * z), k = (s[0] - s[1]) / (2 * s[2]);
      const side = (l - (s[0] + s[1]) / 2 + k * y) / sqrt(1 + k * k);
      return max(side, abs(y) - s[2]);
    }
    case 'tri': return max(abs(z) - s[2], y, (abs(x) * s[1] - (y + s[1]) * s[0]) / sqrt(s[0] * s[0] + s[1] * s[1])); // sarkik ucgen (flama): s:[yari en, boy, yari kalinlik]
    case 'gab': { // besik cati: s:[yari uzunluk, yukseklik, yari genislik]
      const h = s[1], w = s[2];
      return max(abs(x) - s[0], -y, (abs(z) * h + y * w - h * w) / sqrt(h * h + w * w));
    }
    case 'sim': { const a = sqrt(x * x + z * z) - s[0]; return sqrt(a * a + y * y) - s[1]; } // simit: s:[halka yaricapi, kalinlik yaricapi]
    case 'pol': return polDist(q, x, y, z);
    case 'kap': { // iki nokta arasi incelen kapsul: p, p2 (mutlak), s:[r1, r2]
      const X = q.p2[0] - q.p[0], Y = q.p2[1] - q.p[1], Z = q.p2[2] - q.p[2], t = max(0, min(1, (x * X + y * Y + z * Z) / (X * X + Y * Y + Z * Z)));
      x -= X * t; y -= Y * t; z -= Z * t; return sqrt(x * x + y * y + z * z) - s[0] - (s[1] - s[0]) * t;
    }
    case 'kama': { // daralan kutu: s:[alt yari x, yari y, alt yari z, ust yari x, ust yari z, ust kayma x]
      const o = s[5] || 0, u = 2 * s[1], t = y / u + .5, i = (abs(s[3] - s[0]) + abs(o)) / u, j = (s[4] - s[2]) / u;
      const a = (abs(x - o * t) - s[0] - (s[3] - s[0]) * t) / sqrt(1 + i * i) + r, b = abs(y) - s[1] + r, c = (abs(z) - s[2] - (s[4] - s[2]) * t) / sqrt(1 + j * j) + r;
      const A = a > 0 ? a : 0, E = b > 0 ? b : 0, C = c > 0 ? c : 0; return sqrt(A * A + E * E + C * C) + min(max(a, b, c), 0) - r;
    }
  }
  return 1e9;
}

// Kesiti cokgen olan levha (xy'de kesit, z'de kalinlik); kose ve kenarlar r ile yuvarlanir.
// s:[yari en, yatiklik, yatikligin basladigi y, uc daralmasi x^4, tepe bombesi z^2, burun bombesi z^2, yan yuz bombesi (y-y0)^2, x0, planda (x-x0)^2 daralma (tekne), levhanin x boyunca bukulmesi]; e: kenarlar [ax, ay, ex, ey]..., b: sinir kutusu. Uretici: tur_arac.js pol()
function polDist(q, x, y, z) {
  const s = q.s, r = q.r, e = q.e, b = q.b;
  if (q.decal) { const u = max(abs(x) - b[0], abs(y) - b[1], abs(z) - s[0]); if (u > .1) return u; } // boyada uzak nokta onemsiz
  if (s[9]) z += s[9] * x * x; const Z = z * z, U = x - s[7]; if (s[4]) y += s[4] * Z; if (s[5]) x *= 1 + s[5] * Z;
  let d = 1e9, w = 1;
  for (let i = 0; i < e.length; i += 4) {
    const X = e[i + 2], Y = e[i + 3], a = x - e[i], c = y - e[i + 1], t = max(0, min(1, (a * X + c * Y) / (X * X + Y * Y))), u = a - X * t, v = c - Y * t, k = u * u + v * v;
    if (k < d) d = k; const A = c >= 0, B = c < Y, C = X * c > Y * a; if (A === B && B === C) w = -w;
  }
  const a = w * sqrt(d), c = (abs(z) - s[0] + s[1] * max(0, y - s[2]) + s[3] * U * U * U * U + s[8] * U * U + s[6] * (y - s[2]) * (y - s[2])) / sqrt(1 + s[1] * s[1]) + r, A = a > 0 ? a : 0, C = c > 0 ? c : 0;
  return sqrt(A * A + C * C) + min(max(a, c), 0) - r;
}

export function shapeDist(parts, x, y, z, k = 0) {
  let d = 1e9;
  for (const q of parts) {
    if (q.decal) continue;
    const e = partDist(q, x, y, z);
    if (q.sub) d = max(d, -e);
    else if (k > 0 && !q.hard) {
      const h = max(k - abs(d - e), 0) / k;
      d = min(d, e) - h * h * k * .25;
    } else if (e < d) d = e;
  }
  return d;
}

// (x,y,z) cevresindeki R yaricapta sonucu degistirebilecek parcalar; digerlerini hesaplamaya gerek yok
const DS = new Float64Array(256);
export function nearParts(parts, x, y, z, R, k = 0, tek = false) {
  if (parts[0].t === 'ag') return parts[0].yerel(x, y, z, R, tek);
  let m = 1e9; for (let i = 0; i < parts.length; i++) { const q = parts[i]; if (q.decal) continue; const e = DS[i] = partDist(q, x, y, z); if (!q.sub && e < m) m = e; }
  const lim = m + 3 * R + k * 1.5; return parts.filter((q, i) => !q.decal && (q.sub ? DS[i] < 3 * R - m : DS[i] <= lim));
}
function extents(q) {
  const s = q.s;
  let e = q.t === 'sph' ? [s, s, s] : q.t === 'cyl' ? [s[0], s[1], s[0]]
    : q.t === 'cone' ? [max(s[0], s[1]), s[2], max(s[0], s[1])]
    : q.t === 'gab' ? [s[0], s[1], s[2]] : q.t === 'pol' ? [q.b[0], q.b[1], s[0] + abs(s[9]) * q.b[0] * q.b[0]] : q.t === 'sim' ? [s[0] + s[1], s[1], s[0] + s[1]] : q.t === 'kama' ? [max(s[0], s[3]) + abs(s[5] || 0), s[1], max(s[2], s[4])] : q.t === 'kap' ? [0, 1, 2].map(a => abs(q.p2[a] - q.p[a]) + max(s[0], s[1])) : s.slice();
  if (q.d === 'x') e = [e[1], e[0], e[2]];
  if (q.d === 'z') e = [e[0], e[2], e[1]];
  if (q.rot) {
    const c = abs(cos(q.rot[1])), n = abs(sin(q.rot[1])), [a, b, d] = e;
    if (q.rot[0] === 'x') e = [a, c * b + n * d, n * b + c * d];
    else if (q.rot[0] === 'y') e = [c * a + n * d, b, n * a + c * d];
    else e = [c * a + n * b, n * a + c * b, d];
  }
  return e;
}

export class Grid {
  // k: ornek carpani. Hesap yapan kopyalar (sunucu, isci) Float32 ve k = 1; ekran tarafi Int8 tutar (azOrnek)
  constructor(nx, ny, nz, ox, oy, oz, h, d, k = 1) {
    Object.assign(this, { nx, ny, nz, ox, oy, oz, h, d: d || new Float32Array(nx * ny * nz), k });
  }
  clone() { const g = new Grid(this.nx, this.ny, this.nz, this.ox, this.oy, this.oz, this.h, this.d.slice()); g.src = this.src; return g; }
  at(i, j, k) { return this.d[i + this.nx * (j + this.ny * k)]; }
  // Izgara disinda pozitif (bos) deger doner.
  sample(x, y, z) {
    const { nx, ny, nz, h, d } = this;
    const u = (x - this.ox) / h, v = (y - this.oy) / h, w = (z - this.oz) / h;
    if (!(u >= 0 && v >= 0 && w >= 0 && u < nx - 1 && v < ny - 1 && w < nz - 1)) return h;
    const i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, c = w - k;
    const o = i + nx * (j + ny * k), sy = nx, sz = nx * ny;
    if (this.fine) { const q = this.fine.get(o); if (q) return inner(q, a, b, c); }
    const x00 = d[o] + (d[o + 1] - d[o]) * a, x10 = d[o + sy] + (d[o + sy + 1] - d[o + sy]) * a;
    const x01 = d[o + sz] + (d[o + sz + 1] - d[o + sz]) * a;
    const x11 = d[o + sy + sz] + (d[o + sy + sz + 1] - d[o + sy + sz]) * a;
    const y0 = x00 + (x10 - x00) * b, y1 = x01 + (x11 - x01) * b;
    return (y0 + (y1 - y0) * c) * this.k;
  }
  volume() {
    let v = 0; const { d, h } = this;
    for (let i = 0; i < d.length; i++) v += occupancy(d[i], h);
    return v * h * h * h;
  }
}
// --- Ince hucreler ------------------------------------------------------
// Isirilan hucre kendi icinde n x n x n parcaya bolunur ve (n+1)^3 ornek tutar. Boylece kucuk oyuncunun
// catal izi 1 m'lik zeminde de gorunur, dokunulmayan yerler ise kaba (ucuz) kalir.
// s >= 6 lokmalarda ornekler Int8 koddur: deger = kod * k, k = kenar / 50. Yuzeyden iki adimdan uzak yerler kirpilir: bellek ve kayit dorte iner
export const ACIK = 127; // kod: bosluk (yuzeye uzak hava)
export const kodla = (v, k) => { const c = round(v / k); return c > 100 ? ACIK : c < -100 ? -100 : c; };
const mixv = (p, q, t) => p * (1 - t) + q * t; // t 0 ya da 1 iken tam deger: komsu hucreler birebir uyar
export function inner(q, u, v, w) {
  const n = q.n, s = n + 1, d = q.d; u *= n; v *= n; w *= n;
  const i = min(n - 1, u | 0), j = min(n - 1, v | 0), k = min(n - 1, w | 0), a = u - i, b = v - j, c = w - k, o = i + s * (j + s * k), z = s * s;
  return mixv(mixv(mixv(d[o], d[o + 1], a), mixv(d[o + s], d[o + s + 1], a), b), mixv(mixv(d[o + z], d[o + z + 1], a), mixv(d[o + z + s], d[o + z + s + 1], a), b), c) * q.k;
}
function coarse(g, o, u, v, w) {
  const { d, nx, ny } = g, z = nx * ny;
  return mixv(mixv(mixv(d[o], d[o + 1], u), mixv(d[o + nx], d[o + nx + 1], u), v), mixv(mixv(d[o + z], d[o + z + 1], u), mixv(d[o + z + nx], d[o + z + nx + 1], u), v), w);
}
const cellVal = (g, o, u, v, w) => { const q = g.fine?.get(o); return q ? inner(q, u, v, w) : coarse(g, o, u, v, w); };
// Hucreyi n'e bol. Nesnelerde yeni ornekler dogrudan sekil tanimindan gelir, kenarlar keskin kalir
export function refine(g, i, j, k, n, az = false) {
  const o = i + g.nx * (j + g.ny * k), s = n + 1, K8 = az ? g.h / n / 50 : 1, d = new (az ? Int8Array : Float32Array)(s * s * s), { h, src } = g, X = g.ox + i * h, Y = g.oy + j * h, Z = g.oz + k * h; g.fine ||= new Map();
  let fresh = false, L = null, lo = 0, K = 0, base = null, p = 0; // base: ilk hal; kaba degerler uzaktan gecen isiriklarla azicik degisir, dokunulmamis hucre onlara bakmamali
  if (src) {
    const b = src.grid; fresh = !g.fine.has(o) && !g.cut?.[o]; // cut: kaba halde oyulmus hucre
    if (!src.type) { base = b; if (b.kose) { base = b.kose(i, j, k); p = 0; } else p = i + Math.round((g.ox - b.ox) / h) + b.nx * (j + Math.round((g.oy - b.oy) / h) + b.ny * (k + Math.round((g.oz - b.oz) / h))); }
    else { K = src.type.k; lo = b.lo[1]; L = nearParts(src.type.parts, X + h / 2, Y + h / 2, Z + h / 2, h * .9, K); }
  }
  for (let c = 0, e = 0; c < s; c++) for (let b = 0; b < s; b++) for (let a = 0; a < s; a++, e++) {
    let v = fresh ? base ? coarse(base, p, a / n, b / n, c / n) : -1e9 : cellVal(g, o, a / n, b / n, c / n); if (L) v = max(v, shapeDist(L, g.ox + (i + a / n) * h, g.oy + (j + b / n) * h, g.oz + (k + c / n) * h, K), lo - g.oy - (j + b / n) * h); d[e] = az ? kodla(v, K8) : v;
  }
  const q = { n, d, k: K8 }; put(g, o, q); return q;
}
// lev: her hucrenin inceligi (0: bolunmemis); orerken hizli bakmak icin
// mark: isci, ekrana sadece degisen ince hucreleri yollayabilsin diye tutulur
export function put(g, o, q) { g.mark?.add(o); (g.fine ||= new Map()).set(o, q); (g.lev ||= new Uint8Array(g.d.length))[o] = q.n; }
export function drop(g, o) { g.mark?.add(o); g.fine.delete(o); g.lev[o] = 0; }
// Isaretli kaba noktalara yakin ince ornekleri bosalt
export function wipe(g, hit, list = g.fine) {
  if (!g.fine) return; const { nx, ny, h } = g, nxy = nx * ny;
  for (const [o, q] of list) {
    let any = false; for (let c = 0; c < 8 && !any; c++) any = hit(o + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * nxy); if (!any) continue; g.mark?.add(o);
    const n = q.n, s = n + 1, l = q.k === 1 ? h / n : 50; for (let c = 0, e = 0; c < s; c++) for (let b = 0; b < s; b++) for (let a = 0; a < s; a++, e++) if (q.d[e] < l && hit(o + (a * 2 >= n ? 1 : 0) + (b * 2 >= n ? nx : 0) + (c * 2 >= n ? nxy : 0))) q.d[e] = l;
  }
}
// Verilen kaba noktalara degen ince hucreler (hepsini gezmemek icin)
export function touching(g, off) {
  if (!g.fine || off.size * 8 > g.fine.size) return g.fine || []; const { nx, ny } = g, L = new Map(); for (const s of off) for (let c = 0; c < 8; c++) { const o = s - (c & 1) - (c >> 1 & 1) * nx - (c >> 2) * nx * ny; if (!L.has(o)) { const q = g.fine.get(o); if (q) L.set(o, q); } } return L;
}
// Isirik cevresinde boslukta kalan ince kirintilari temizler. lo, hi: hucre araligi; n: arama inceligi. Donen: kirinti hacmi
let wet = new Uint8Array(0), pool = new Int32Array(0);
export function crumbs(g, lo, hi, n, limit) {
  if (!g.fine?.size) return 0; const { nx, ny, h } = g, W = (hi[0] - lo[0] + 1) * n + 1, H = (hi[1] - lo[1] + 1) * n + 1, D = (hi[2] - lo[2] + 1) * n + 1, N = W * H * D; if (N > 3e6) return 0;
  if (wet.length < N) { wet = new Uint8Array(N); pool = new Int32Array(N); } else wet.fill(0, 0, N);
  for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) {
    const o = i + nx * (j + ny * k), q = g.fine.get(o), at = (i - lo[0]) * n + W * ((j - lo[1]) * n + H * (k - lo[2]) * n);
    if (!q) { let neg = 0; for (let c = 0; c < 8; c++) if (g.d[o + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * nx * ny] < 0) neg++; if (!neg) continue; if (neg === 8) { for (let c = 0; c <= n; c++) for (let b = 0; b <= n; b++) wet.fill(1, at + W * (b + H * c), at + W * (b + H * c) + n + 1); continue; } }
    if (q && q.n === n) { for (let c = 0, p = 0; c <= n; c++) for (let b = 0; b <= n; b++) { const e = at + W * (b + H * c); for (let a = 0; a <= n; a++, p++) if (q.d[p] < 0) wet[e + a] = 1; } continue; }
    for (let c = 0; c <= n; c++) for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) if ((q ? inner(q, a / n, b / n, c / n) : coarse(g, o, a / n, b / n, c / n)) < 0) wet[at + a + W * (b + H * c)] = 1;
  }
  const L = []; let e = 0; const WH = W * H;
  for (let s = 0; s < N; s++) {
    if (wet[s] !== 1) continue; const from = e; let a = e, edge = false; pool[e++] = s; wet[s] = 2;
    while (a < e) {
      const o = pool[a++], k = (o / WH) | 0, r = o - k * WH, j = (r / W) | 0, i = r - j * W; if (!i || !j || !k || i === W - 1 || j === H - 1 || k === D - 1) edge = true;
      if (i && wet[o - 1] === 1) { wet[o - 1] = 2; pool[e++] = o - 1; } if (i < W - 1 && wet[o + 1] === 1) { wet[o + 1] = 2; pool[e++] = o + 1; }
      if (j && wet[o - W] === 1) { wet[o - W] = 2; pool[e++] = o - W; } if (j < H - 1 && wet[o + W] === 1) { wet[o + W] = 2; pool[e++] = o + W; }
      if (k && wet[o - WH] === 1) { wet[o - WH] = 2; pool[e++] = o - WH; } if (k < D - 1 && wet[o + WH] === 1) { wet[o + WH] = 2; pool[e++] = o + WH; }
    }
    L.push({ from, to: e, edge });
  }
  const u = (h / n) ** 3, bad = L.filter(c => !c.edge && (c.to - c.from) * u < limit); if (!bad.length || L.length === 1) return 0;
  if (bad.length === L.length) bad.splice(bad.indexOf(bad.reduce((a, c) => c.to - c.from > a.to - a.from ? c : a)), 1);
  let vol = 0; for (const c of bad) { vol += (c.to - c.from) * u; for (let i = c.from; i < c.to; i++) wet[pool[i]] = 3; }
  const near = (o, r) => { const i = o % W, j = ((o / W) | 0) % H, k = (o / WH) | 0; for (let c = max(0, k - r); c <= min(D - 1, k + r); c++) for (let b = max(0, j - r); b <= min(H - 1, j + r); b++) for (let a = max(0, i - r); a <= min(W - 1, i + r); a++) if (wet[a + W * (b + H * c)] === 3) return true; return false; };
  for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) {
    const o = i + nx * (j + ny * k), q = g.fine.get(o), at = (i - lo[0]) * n + W * ((j - lo[1]) * n + H * (k - lo[2]) * n);
    if (q) { g.mark?.add(o); const s = q.n + 1; for (let c = 0, p = 0; c < s; c++) for (let b = 0; b < s; b++) for (let a = 0; a < s; a++, p++) if (q.d[p] < 0 && near(at + round(a / q.n * n) + W * (round(b / q.n * n) + H * round(c / q.n * n)), q.n > n ? 1 : 0)) q.d[p] = q.k === 1 ? h / q.n : 50; }
    if (wet[at] === 3) g.d[o] = max(g.d[o], h);
  }
  return vol;
}
export const occupancy = (d, h) => d <= -.5 * h ? 1 : d >= .5 * h ? 0 : .5 - d / h;

export function buildGrid(type) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], h = type.vox;
  for (const q of type.parts) {
    if (q.decal || q.sub) continue;
    const e = extents(q);
    // Besik cati tabandan yukari dogru uzanir.
    for (let a = 0; a < 3; a++) {
      if (q.t === 'kap' && !q.rot) { const u = max(q.s[0], q.s[1]), x = min(q.p[a], q.p2[a]) - u, y = max(q.p[a], q.p2[a]) + u, m = q.mx && a === 0 || q.mz && a === 2; lo[a] = min(lo[a], x, m ? -y : x); hi[a] = max(hi[a], y); continue; }
      lo[a] = min(lo[a], q.p[a] - (q.t === 'gab' && a === 1 && !q.rot ? 0 : e[a]));
      hi[a] = max(hi[a], q.p[a] + e[a]);
      if (q.mx && a === 0 || q.mz && a === 2) lo[a] = min(lo[a], -q.p[a] - e[a]);
    }
  }
  if (!type.whole) lo[1] = max(lo[1], type.sink ?? -.6); // zemine gomulu kisim
  const n = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / h) + 5);
  const g = new Grid(n[0], n[1], n[2], lo[0] - 2 * h, lo[1] - 2 * h, lo[2] - 2 * h, h);
  // 4'luk bloklar: yuzeyden uzak bloklar tek olcumle dolar
  const f = (x, y, z, L = type.parts) => max(shapeDist(L, x, y, z, type.k), lo[1] - y), B = 4, far = h * (B * .87 + 3);
  for (let K = 0; K < n[2]; K += B) for (let J = 0; J < n[1]; J += B) for (let I = 0; I < n[0]; I += B) {
    const c = f(g.ox + (I + 1.5) * h, g.oy + (J + 1.5) * h, g.oz + (K + 1.5) * h), skip = abs(c) > far, L = skip ? null : nearParts(type.parts, g.ox + (I + 1.5) * h, g.oy + (J + 1.5) * h, g.oz + (K + 1.5) * h, h * 2.7, type.k, true);
    for (let k = K; k < min(n[2], K + B); k++) for (let j = J; j < min(n[1], J + B); j++) for (let i = I; i < min(n[0], I + B); i++)
      g.d[i + n[0] * (j + n[1] * k)] = skip ? c : f(g.ox + i * h, g.oy + j * h, g.oz + k * h, L);
  }
  g.lo = lo; g.hi = hi; g.src = { type, grid: g };
  return g;
}

// --- Parcalara ayirma --------------------------------------------------
// Dolu hucreleri birbirine degen kumelere ayirir. Kume hucreleri `stack` icinde [from,to) araligindadir
// ve bir sonraki cagriya kadar gecerlidir.
let seen = new Uint8Array(0);
export let stack = new Int32Array(0);
export function components(g) {
  const { nx, ny, nz, d, h } = g, n = d.length, nxy = nx * ny, gap = h * .45; // kil payi araliklar kopma sayilmaz
  if (seen.length < n) { seen = new Uint8Array(n); stack = new Int32Array(n); } else seen.fill(0, 0, n);
  const out = [];
  let e = 0;
  for (let s = 0; s < n; s++) {
    if (d[s] >= 0 || seen[s]) continue;
    const from = e, b = [nx, ny, nz, 0, 0, 0];
    let a = e; stack[e++] = s; seen[s] = 1;
    while (a < e) {
      const o = stack[a++], i = o % nx, j = ((o / nx) | 0) % ny, k = (o / nxy) | 0;
      if (i < b[0]) b[0] = i; if (j < b[1]) b[1] = j; if (k < b[2]) b[2] = k; if (i > b[3]) b[3] = i; if (j > b[4]) b[4] = j; if (k > b[5]) b[5] = k;
      if (i > 0 && !seen[o - 1] && d[o - 1] < gap) { seen[o - 1] = 1; stack[e++] = o - 1; }
      if (i < nx - 1 && !seen[o + 1] && d[o + 1] < gap) { seen[o + 1] = 1; stack[e++] = o + 1; }
      if (j > 0 && !seen[o - nx] && d[o - nx] < gap) { seen[o - nx] = 1; stack[e++] = o - nx; }
      if (j < ny - 1 && !seen[o + nx] && d[o + nx] < gap) { seen[o + nx] = 1; stack[e++] = o + nx; }
      if (k > 0 && !seen[o - nxy] && d[o - nxy] < gap) { seen[o - nxy] = 1; stack[e++] = o - nxy; }
      if (k < nz - 1 && !seen[o + nxy] && d[o + nxy] < gap) { seen[o + nxy] = 1; stack[e++] = o + nxy; }
    }
    let v = 0; for (let q = from; q < e; q++) v += occupancy(d[stack[q]], h);
    out.push({ from, to: e, seed: s, b, vol: v * h * h * h });
  }
  return out;
}
// Kutudaki dolu noktalar kutunun icinde birbirine bagli mi? Oyleyse once tek parca olan nesne hala tek parcadir: butun izgarayi taramaya gerek kalmaz
let loc = new Uint8Array(0), locS = new Int32Array(0);
export function linked(g, a, z) {
  const { nx, ny, nz, d, h } = g, gap = h * .45, x0 = max(0, a[0]), y0 = max(0, a[1]), z0 = max(0, a[2]), W = min(nx - 1, z[0]) - x0 + 1, H = min(ny - 1, z[1]) - y0 + 1, D = min(nz - 1, z[2]) - z0 + 1, N = W * H * D, WH = W * H; if (N * 2 > d.length) return false;
  if (loc.length < N) { loc = new Uint8Array(N); locS = new Int32Array(N); } let n = 0, first = -1;
  for (let k = 0, e = 0; k < D; k++) for (let j = 0; j < H; j++) { let o = x0 + nx * (y0 + j + ny * (z0 + k)); for (let i = 0; i < W; i++, o++, e++) if (d[o] < gap) { loc[e] = 1; first = e; n++; } else loc[e] = 0; }
  if (n < 2) return true; let e = 1, s = 0; locS[0] = first; loc[first] = 0;
  while (s < e) {
    const o = locS[s++], k = (o / WH) | 0, r = o - k * WH, j = (r / W) | 0, i = r - j * W;
    if (i && loc[o - 1]) { loc[o - 1] = 0; locS[e++] = o - 1; } if (i < W - 1 && loc[o + 1]) { loc[o + 1] = 0; locS[e++] = o + 1; }
    if (j && loc[o - W]) { loc[o - W] = 0; locS[e++] = o - W; } if (j < H - 1 && loc[o + W]) { loc[o + W] = 0; locS[e++] = o + W; }
    if (k && loc[o - WH]) { loc[o - WH] = 0; locS[e++] = o - WH; } if (k < D - 1 && loc[o + WH]) { loc[o + WH] = 0; locS[e++] = o + WH; }
  }
  return e === n;
}
// Bir kumeyi kendi kucuk izgarasina tasir. Yerel koordinatlar degismez.
export function crop(g, c) {
  const m = 2, a = [0, 1, 2].map(i => max(0, c.b[i] - m)), z = [0, 1, 2].map(i => min([g.nx, g.ny, g.nz][i] - 1, c.b[i + 3] + m)), { nx, ny, h, d } = g;
  const q = new Grid(z[0] - a[0] + 1, z[1] - a[1] + 1, z[2] - a[2] + 1, g.ox + a[0] * h, g.oy + a[1] * h, g.oz + a[2] * h, h);
  let o = 0;
  for (let k = a[2]; k <= z[2]; k++) for (let j = a[1]; j <= z[1]; j++) for (let i = a[0]; i <= z[0]; i++) { const v = d[i + nx * (j + ny * k)]; q.d[o++] = v < 0 ? h : v; }
  const mine = g.fine && new Set();
  for (let s = c.from; s < c.to; s++) { const o = stack[s], i = o % nx, j = ((o / nx) | 0) % ny, k = (o / (nx * ny)) | 0; q.d[i - a[0] + q.nx * (j - a[1] + q.ny * (k - a[2]))] = d[o]; mine?.add(o); }
  q.src = g.src; if (g.cut) { q.cut = new Uint8Array(q.d.length); for (let k = 0, e = 0; k < q.nz; k++) for (let j = 0; j < q.ny; j++) for (let i = 0; i < q.nx; i++, e++) q.cut[e] = g.cut[a[0] + i + nx * (a[1] + j + ny * (a[2] + k))]; }
  if (mine) { // ince hucreler: baska parcaya ait ornekler bosaltilir
    const nxy = nx * ny; q.fine = new Map();
    for (const [o, f] of g.fine) {
      let any = false, other = false; for (let e = 0; e < 8; e++) { const p = o + (e & 1) + (e >> 1 & 1) * nx + (e >> 2) * nxy; if (mine.has(p)) any = true; else if (d[p] < 0) other = true; } if (!any) continue;
      const i = o % nx - a[0], j = ((o / nx) | 0) % ny - a[1], k = ((o / nxy) | 0) - a[2], n = f.n, s = n + 1; if (i < 0 || j < 0 || k < 0 || i >= q.nx - 1 || j >= q.ny - 1 || k >= q.nz - 1) continue; const e = f.d.slice();
      if (other) for (let w = 0, p = 0; w < s; w++) for (let v = 0; v < s; v++) for (let u = 0; u < s; u++, p++) { const t = o + (u * 2 >= n ? 1 : 0) + (v * 2 >= n ? nx : 0) + (w * 2 >= n ? nxy : 0); if (d[t] < 0 && !mine.has(t)) e[p] = max(e[p], f.k === 1 ? h / n : 50); }
      put(q, i + q.nx * (j + q.ny * k), { n, d: e, k: f.k });
    }
  }
  return q;
}

// --- Yuzey agi (naive surface nets) -----------------------------------
// [x0,x1) x [y0,y1) x [z0,z1) ornek noktalarina ait kenarlari orer.
const cellMap = new Int32Array(1 << 21);
export function surfaceNets(g, x0, y0, z0, x1, y1, z1, depthAt) {
  const { nx, ny, nz, h, d } = g;
  const cx0 = max(0, x0 - 1), cy0 = max(0, y0 - 1), cz0 = max(0, z0 - 1);
  const cx1 = min(nx - 1, x1), cy1 = min(ny - 1, y1), cz1 = min(nz - 1, z1);
  const mx = cx1 - cx0, my = cy1 - cy0, mz = cz1 - cz0;
  if (mx <= 0 || my <= 0 || mz <= 0) return null;
  const map = mx * my * mz <= cellMap.length ? cellMap : new Int32Array(mx * my * mz);
  const sy = nx, sz = nx * ny;
  const pos = [], nor = [], dep = [], idx = [], cells = [];
  const c = new Float64Array(8);
  let n = 0;
  for (let k = cz0; k < cz1; k++) for (let j = cy0; j < cy1; j++) for (let i = cx0; i < cx1; i++) {
    const o = i + nx * (j + ny * k), m = (i - cx0) + mx * ((j - cy0) + my * (k - cz0));
    c[0] = d[o]; c[1] = d[o + 1]; c[2] = d[o + sy]; c[3] = d[o + sy + 1];
    c[4] = d[o + sz]; c[5] = d[o + sz + 1]; c[6] = d[o + sy + sz]; c[7] = d[o + sy + sz + 1];
    let mask = 0;
    for (let b = 0; b < 8; b++) if (c[b] < 0) mask |= 1 << b;
    if (mask === 0 || mask === 255) { map[m] = -1; continue; }
    let px = 0, py = 0, pz = 0, cnt = 0;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 8; b++) {
      if (b >> a & 1) continue;
      const e = b | 1 << a;
      if ((c[b] < 0) === (c[e] < 0)) continue;
      const t = c[b] / (c[b] - c[e]);
      px += (b & 1) + (a === 0 ? t : 0); py += (b >> 1 & 1) + (a === 1 ? t : 0); pz += (b >> 2 & 1) + (a === 2 ? t : 0);
      cnt++;
    }
    px /= cnt; py /= cnt; pz /= cnt;
    const qx = 1 - px, qy = 1 - py, qz = 1 - pz;
    let gx = qy * qz * (c[1] - c[0]) + py * qz * (c[3] - c[2]) + qy * pz * (c[5] - c[4]) + py * pz * (c[7] - c[6]);
    let gy = qx * qz * (c[2] - c[0]) + px * qz * (c[3] - c[1]) + qx * pz * (c[6] - c[4]) + px * pz * (c[7] - c[5]);
    let gz = qx * qy * (c[4] - c[0]) + px * qy * (c[5] - c[1]) + qx * py * (c[6] - c[2]) + px * py * (c[7] - c[3]);
    const l = sqrt(gx * gx + gy * gy + gz * gz) || 1;
    const X = g.ox + (i + px) * h, Y = g.oy + (j + py) * h, Z = g.oz + (k + pz) * h;
    pos.push(X, Y, Z); nor.push(gx / l, gy / l, gz / l); dep.push(depthAt(X, Y, Z)); cells.push(i, j, k);
    map[m] = n++;
  }
  if (!n) return null;
  const cell = (i, j, k) => map[(i - cx0) + mx * ((j - cy0) + my * (k - cz0))];
  const quad = (a, b, e, f, flip) => {
    if (a < 0 || b < 0 || e < 0 || f < 0) return;
    if (flip) idx.push(a, e, b, a, f, e); else idx.push(a, b, e, a, e, f);
  };
  for (let k = max(1, z0); k < cz1; k++) for (let j = max(1, y0); j < cy1; j++) for (let i = max(1, x0); i < cx1; i++) {
    const o = i + nx * (j + ny * k), s = d[o] < 0;
    if (s !== d[o + 1] < 0) quad(cell(i, j - 1, k - 1), cell(i, j, k - 1), cell(i, j, k), cell(i, j - 1, k), !s);
    if (s !== d[o + sy] < 0) quad(cell(i - 1, j, k - 1), cell(i - 1, j, k), cell(i, j, k), cell(i, j, k - 1), !s);
    if (s !== d[o + sz] < 0) quad(cell(i - 1, j - 1, k), cell(i, j - 1, k), cell(i, j, k), cell(i - 1, j, k), !s);
  }
  return idx.length ? {
    pos: new Float32Array(pos), nor: new Float32Array(nor), dep: new Float32Array(dep), idx: new Uint32Array(idx), cells
  } : null;
}

// Kaba ve ince hucreleri birlikte orer. Her kenar, ona degen en ince hucrenin adimiyla gezilir; komsu hucre kabaysa
// ortak yuzdeki degerler kabadan alinir, bu yuzden dikis yerinde catlak olmaz. lo..hi: bu agda cizilecek incelikler
export function surface(g, x0, y0, z0, x1, y1, z1, lo = 1, hi = 99) {
  const { nx, ny, nz, h, d, fine } = g, nxy = nx * ny, T = [1, nx, nxy], pos = [], nor = [], idx = [], cells = [], lvl = [], res = new Map(), vm = new Map(); let count = 0;
  const lev = g.lev, level = lev ? o => lev[o] || 1 : () => 1, inside = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < nx - 1 && j < ny - 1 && k < nz - 1;
  // Hucrenin ornekleri; daha kaba komsuyla ortak noktalar komsudan
  const solve = o => {
    let r = res.get(o); if (r) return r; const q = fine?.get(o);
    if (!q) { r = new Float32Array(8); for (let c = 0; c < 8; c++) r[c] = d[o + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * nxy]; res.set(o, r); return r; }
    const I = o % nx, J = ((o / nx) | 0) % ny, K = (o / nxy) | 0, n = q.n, s = n + 1, L = new Uint8Array(27); let low = false;
    for (let c = 0; c < 27; c++) { const a = c % 3 - 1, b = ((c / 3) | 0) % 3 - 1, e = ((c / 9) | 0) - 1; L[c] = inside(I + a, J + b, K + e) ? level(o + a + b * nx + e * nxy) : 99; if (L[c] < n) low = true; }
    if (q.k === 1) r = low ? q.d.slice() : q.d; else { r = new Float32Array(q.d.length); for (let e = 0; e < r.length; e++) r[e] = q.d[e] * q.k; } if (!low) { res.set(o, r); return r; }
    for (let c = 0; c < s; c++) for (let b = 0; b < s; b++) { const rim = c === 0 || c === n || b === 0 || b === n; for (let a = 0; a < s; a += rim ? 1 : n) {
      const A = a === 0 ? -1 : a === n ? 1 : 0, B = b === 0 ? -1 : b === n ? 1 : 0, C = c === 0 ? -1 : c === n ? 1 : 0; let best = n, x = 0, y = 0, z = 0;
      for (let k = 0; k <= abs(C); k++) for (let j = 0; j <= abs(B); j++) for (let i = 0; i <= abs(A); i++) { const l = L[1 + i * A + 3 * (1 + j * B) + 9 * (1 + k * C)]; if (l < best) { best = l; x = i * A; y = j * B; z = k * C; } }
      if (best < n) { const p = o + x + y * nx + z * nxy; r[a + s * (b + s * c)] = best === 1 ? coarse(g, p, a / n - x, b / n - y, c / n - z) : inner({ n: best, d: solve(p), k: 1 }, a / n - x, b / n - y, c / n - z); }
    } }
    res.set(o, r); return r;
  };
  const c = new Float64Array(8);
  const vert = (o, i, j, k) => {
    const n = level(o); let m = vm.get(o); if (!m) vm.set(o, m = new Int32Array(n * n * n).fill(-2)); const at = i + n * (j + n * k); if (m[at] !== -2) return m[at];
    const D = solve(o), s = n + 1, p = i + s * (j + s * k), f = h / n; let px = 0, py = 0, pz = 0, cnt = 0;
    for (let b = 0; b < 8; b++) c[b] = D[p + (b & 1) + (b >> 1 & 1) * s + (b >> 2) * s * s];
    for (let a = 0; a < 3; a++) for (let b = 0; b < 8; b++) { if (b >> a & 1) continue; const e = b | 1 << a; if ((c[b] < 0) === (c[e] < 0)) continue; const t = c[b] / (c[b] - c[e]); px += (b & 1) + (a === 0 ? t : 0); py += (b >> 1 & 1) + (a === 1 ? t : 0); pz += (b >> 2 & 1) + (a === 2 ? t : 0); cnt++; }
    if (!cnt) return m[at] = -1;
    px /= cnt; py /= cnt; pz /= cnt; const qx = 1 - px, qy = 1 - py, qz = 1 - pz;
    const gx = qy * qz * (c[1] - c[0]) + py * qz * (c[3] - c[2]) + qy * pz * (c[5] - c[4]) + py * pz * (c[7] - c[6]), gy = qx * qz * (c[2] - c[0]) + px * qz * (c[3] - c[1]) + qx * pz * (c[6] - c[4]) + px * pz * (c[7] - c[5]), gz = qx * qy * (c[4] - c[0]) + px * qy * (c[5] - c[1]) + qx * py * (c[6] - c[2]) + px * py * (c[7] - c[3]), l = sqrt(gx * gx + gy * gy + gz * gz) || 1;
    const I = o % nx, J = ((o / nx) | 0) % ny, K = (o / nxy) | 0; pos.push(g.ox + I * h + (i + px) * f, g.oy + J * h + (j + py) * f, g.oz + K * h + (k + pz) * f); nor.push(gx / l, gy / l, gz / l); cells.push(I, J, K); lvl.push(n); return m[at] = count++;
  };
  const face = (a, b, e) => { if (a !== b && b !== e && a !== e) idx.push(a, b, e); };
  const quad = (a, b, e, f, flip) => { if (a < 0 || b < 0 || e < 0 || f < 0) return; if (flip) { face(a, e, b); face(a, f, e); } else { face(a, b, e); face(a, e, f); } };
  const S = [0, 0, 0], Q = [[-1, -1], [0, -1], [0, 0], [-1, 0]], v4 = [0, 0, 0, 0];
  // Hucrenin alt yuzundeki ya da alt kenarindaki kenarlar: dort ceyrek ayri hucrelerde olabilir
  const border = (o, a, b, e, M, tb, te, src, sb, se) => {
    const D = solve(src), s = M + 1, st = [1, s, s * s], base = (sb ? M : tb) * st[b] + (se ? M : te) * st[e];
    for (let t = 0; t < M; t++) {
      const p = base + t * st[a], neg = D[p] < 0; if (neg === D[p + st[a]] < 0) continue;
      for (let q = 0; q < 4; q++) { const B = Q[q][0], E = Q[q][1], cb = B < 0 && tb === 0, ce = E < 0 && te === 0, w = o - (cb ? T[b] : 0) - (ce ? T[e] : 0), n = level(w); S[a] = min(n - 1, Math.floor((t + .5) / M * n)); S[b] = cb ? n - 1 : Math.floor((tb + (B < 0 ? -.5 : .5)) / M * n); S[e] = ce ? n - 1 : Math.floor((te + (E < 0 ? -.5 : .5)) / M * n); v4[q] = vert(w, S[0], S[1], S[2]); }
      quad(v4[0], v4[1], v4[2], v4[3], !neg);
    }
  };
  for (let k = max(1, z0); k < min(nz - 1, z1); k++) for (let j = max(1, y0); j < min(ny - 1, y1); j++) for (let i = max(1, x0); i < min(nx - 1, x1); i++) {
    const o = i + nx * (j + ny * k), neg = d[o] < 0;
    if (!lev || !(lev[o] | lev[o - 1] | lev[o - nx] | lev[o - nxy] | lev[o - 1 - nx] | lev[o - 1 - nxy] | lev[o - nx - nxy])) { // cogu hucre: bolunmemis ve duz
      if (lo === 1) { if (neg !== d[o + 1] < 0) border(o, 0, 1, 2, 1, 0, 0, o, 0, 0); if (neg !== d[o + nx] < 0) border(o, 1, 2, 0, 1, 0, 0, o, 0, 0); if (neg !== d[o + nxy] < 0) border(o, 2, 0, 1, 1, 0, 0, o, 0, 0); } continue;
    }
    const nC = level(o);
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3, e = (a + 2) % 3, oB = o - T[b], oE = o - T[e], oBE = oB - T[e], nB = level(oB), nE = level(oE), nBE = level(oBE);
      let M = max(nC, nB, nE, nBE); if (M === 1) { if (lo > 1 || neg === d[o + T[a]] < 0) continue; border(o, a, b, e, 1, 0, 0, o, 0, 0); continue; }
      if (M >= lo && M <= hi) { if (nC === M) border(o, a, b, e, M, 0, 0, o, 0, 0); else if (nB === M) border(o, a, b, e, M, 0, 0, oB, 1, 0); else if (nE === M) border(o, a, b, e, M, 0, 0, oE, 0, 1); else border(o, a, b, e, M, 0, 0, oBE, 1, 1); }
      M = max(nC, nB); if (M > 1 && M >= lo && M <= hi) for (let t = 1; t < M; t++) border(o, a, b, e, M, 0, t, nC === M ? o : oB, nC === M ? 0 : 1, 0);
      M = max(nC, nE); if (M > 1 && M >= lo && M <= hi) for (let t = 1; t < M; t++) border(o, a, b, e, M, t, 0, nC === M ? o : oE, 0, nC === M ? 0 : 1);
      if (nC > 1 && nC >= lo && nC <= hi) {
        const n = nC, D = solve(o), s = n + 1, st = [1, s, s * s], sa = st[a];
        for (let te = 1; te < n; te++) for (let tb = 1; tb < n; tb++) for (let t = 0, p = tb * st[b] + te * st[e]; t < n; t++, p += sa) {
          const neg = D[p] < 0; if (neg === D[p + sa] < 0) continue; S[a] = t;
          for (let q = 0; q < 4; q++) { S[b] = tb + Q[q][0]; S[e] = te + Q[q][1]; v4[q] = vert(o, S[0], S[1], S[2]); }
          quad(v4[0], v4[1], v4[2], v4[3], !neg);
        }
      }
    }
  }
  return idx.length ? { pos: new Float32Array(pos), nor: new Float32Array(nor), dep: new Float32Array(count), idx: new Uint32Array(idx), cells, lvl } : null;
}
