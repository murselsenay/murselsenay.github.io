// Golgede yenmis nesnelerin izgaralari kapali durur: ilk halinden (turun izgarasi ya da kopan parcanin ilk hali) yalniz farki tutulur, ~1 MB'lik dizi bir iki on KB'ye iner.
// Izgaranin d ya da cut'ina dokunan ilk kod onu kendiliginden acar; sayilar bit bit aynidir. Yalniz golge kullanir: ana parcacikta acilma beklemesi istenmez
const AYNI = 0, HAVA = 1, HAM = 2, { round, min } = Math;
let ham = new Uint32Array(1 << 16), kos = new Uint32Array(1 << 14);
const buyut = (a, n) => { const b = new Uint32Array(Math.max(n, a.length * 2)); b.set(a); return b; }, bit = d => new Uint32Array(d.buffer, d.byteOffset, d.length), koy = (g, ad, value) => Object.defineProperty(g, ad, { value, writable: true, enumerable: true, configurable: true });
// Satir satir gez: fn(e, m, s) izgaradaki e'den baslayan m ornek; s: dayanaktaki yeri (-1: dayanagin disinda)
function satirlar(g, b, fn) {
  const i0 = round((g.ox - b.ox) / g.h), j0 = round((g.oy - b.oy) / g.h), k0 = round((g.oz - b.oz) / g.h), sol = min(g.nx, Math.max(0, -i0)), sag = Math.max(sol, min(g.nx, b.nx - i0)); let e = 0;
  for (let k = k0; k < k0 + g.nz; k++) for (let j = j0; j < j0 + g.ny; j++, e += g.nx) { if (j < 0 || k < 0 || j >= b.ny || k >= b.nz) { fn(e, g.nx, -1); continue; } if (sol) fn(e, sol, -1); if (sag > sol) fn(e + sol, sag - sol, i0 + sol + b.nx * (j + b.ny * k)); if (sag < g.nx) fn(e + sag, g.nx - sag, -1); }
}
const PAKET = new WeakMap(); // kapali izgara -> {b: dayanak, P}
export const kapaliMi = g => !!Object.getOwnPropertyDescriptor(g, 'd').get;
export function kapa(o) {
  const g = o.grid; if (!o.own || !g || g === o.p.grid || kapaliMi(g) || !(g.d instanceof Float32Array)) return; const b = o.t === 'zemin' ? g.src.grid : o.p.grid; if (!b || b === g || kapaliMi(b)) return;
  const D = bit(g.d), B = bit(b.d), H = new Uint32Array(Float32Array.of(g.h).buffer)[0]; let hn = 0, kn = 0, t = -1, n = 0; const ek = (v, m) => { if (v === t) { n += m; return; } if (n) { if (kn === kos.length) kos = buyut(kos, 0); kos[kn++] = n * 4 + t; } t = v; n = m; };
  satirlar(g, b, (e, m, s) => { if (hn + m > ham.length) ham = buyut(ham, hn + m); for (let i = 0; i < m; i++) { const v = D[e + i]; if (s >= 0 && v === B[s + i]) ek(AYNI, 1); else if (v === H) ek(HAVA, 1); else { ek(HAM, 1); ham[hn++] = v; } } }); ek(-1, 0);
  const P = { boy: g.d.length, ham: ham.slice(0, hn), kos: kos.slice(0, kn), kes: null }; if (g.cut) { kn = 0; let son = 0, m = 0; const C = g.cut; for (let i = 0; i < C.length; i++) { if (C[i] !== son) { if (kn === kos.length) kos = buyut(kos, 0); kos[kn++] = m; m = 0; son = C[i]; if (son > 1) return; } m++; } kos[kn++] = m; P.kes = kos.slice(0, kn); }
  PAKET.set(g, { b, P }); const d = g.d, c = g.cut, al = ad => ({ get() { ac(g, b, P); return g[ad]; }, set(v) { ac(g, b, P); g[ad] = v; }, enumerable: true, configurable: true }); Object.defineProperty(g, 'd', al('d')); if (c) Object.defineProperty(g, 'cut', al('cut'));
  for (const a of [d, c]) if (a && a.byteLength === a.buffer.byteLength) a.buffer.transfer?.(0); // cop toplayiciyi bekletmeden geri ver
}
function ac(g, b, P) {
  const d = new Float32Array(P.boy), D = bit(d), B = bit(b.d), H = new Uint32Array(Float32Array.of(g.h).buffer)[0]; let r = 0, n = P.kos[0] >>> 2, t = P.kos[0] & 3, hn = 0;
  satirlar(g, b, (e, m, s) => { for (let i = 0; i < m;) { if (!n) { r++; n = P.kos[r] >>> 2; t = P.kos[r] & 3; } const k = min(n, m - i); if (t === AYNI) { for (let q = 0; q < k; q++) D[e + i + q] = B[s + i + q]; } else if (t === HAVA) D.fill(H, e + i, e + i + k); else { for (let q = 0; q < k; q++) D[e + i + q] = P.ham[hn++]; } i += k; n -= k; } });
  PAKET.delete(g); koy(g, 'd', d); if (P.kes) { const c = new Uint8Array(P.boy); let e = 0, v = 0; for (const m of P.kes) { if (v) c.fill(1, e, e + m); e += m; v ^= 1; } koy(g, 'cut', c); }
}
// anlik.js icin: kapali izgarayi acmadan yaz (kosular hazir, ornekler tek tek gezilmez). K: Kosu; bit: kesik kosularini yazan. Donen: kapali miydi
kapa.yaz = (g, K, kes) => {
  const q = PAKET.get(g); if (!q) return false; const { b, P } = q, h1 = Math.fround(g.h) === g.h ? 0 : 1, F = new Float32Array(P.ham.buffer, P.ham.byteOffset, P.ham.length); let r = 0, n = P.kos[0] >>> 2, t = P.kos[0] & 3, hn = 0;
  satirlar(g, b, (e, m, s) => { for (let i = 0; i < m;) { if (!n) { r++; n = P.kos[r] >>> 2; t = P.kos[r] & 3; } const k = min(n, m - i); if (t === HAM) for (let q = 0; q < k; q++) K.koy(F[hn++], s < 0 ? g.h : b.d[s + i + q]); else K.toplu(t === HAVA && s < 0 ? h1 : t, k); i += k; n -= k; } });
  K.kapat(); kes(P.kes); return true;
};
