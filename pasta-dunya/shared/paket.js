// Ikili paket: icinde typed array olan duz bir nesneyi tek bayt dizisine cevirir (sunucu, isci ve sayfa ortak).
//   pakla({ad:'x', pos:fark(Uint16Array, 3)}) -> Uint8Array     ac(bayt) -> ayni nesne
// Tamsayi diziler istenirse komsu farki + bayt duzlemleri halinde yazilir: gzip bunlari cok daha iyi sikistirir
const TIP = { Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array };
class Fark { constructor(a, s) { this.a = a; this.s = s; } }
export const fark = (a, s = 1) => new Fark(a, s); // s: ayni bilesenin kac eleman geride oldugu (xyz icin 3)
const duzlem = (b, k) => { const n = b.length / k, o = new Uint8Array(b.length); for (let p = 0; p < k; p++) for (let i = 0, e = p, q = p * n; i < n; i++, e += k) o[q + i] = b[e]; return o; };
const duzlemAc = (b, k) => { const n = b.length / k, o = new Uint8Array(b.length); for (let p = 0; p < k; p++) for (let i = 0, e = p, q = p * n; i < n; i++, e += k) o[e] = b[q + i]; return o; };
const bayt = a => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
export function pakla(o) {
  const L = [], koy = v => {
    if (v instanceof Fark || ArrayBuffer.isView(v)) {
      const f = v instanceof Fark, a = f ? v.a : v, k = a.BYTES_PER_ELEMENT, t = a.constructor.name === 'Buffer' ? 'Uint8Array' : a.constructor.name; let b;
      if (f) { const Z = new (k === 4 ? Uint32Array : k === 2 ? Uint16Array : Uint8Array)(a.length), S = 8 * k - 1, B = 32 - 8 * k; for (let i = 0; i < a.length; i++) { const d = (a[i] - (i < v.s ? 0 : a[i - v.s])) << B >> B; Z[i] = d << 1 ^ d >> 31; } b = duzlem(bayt(Z), k); }
      else b = t === 'Float32Array' ? duzlem(bayt(a), 4) : bayt(a); L.push(b); return { $: t, n: a.length, f: f ? v.s : 0 };
    }
    if (Array.isArray(v)) return v.map(koy); if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, q]) => [k, koy(q)])); return v;
  };
  const H = new TextEncoder().encode(JSON.stringify(koy(o))), out = new Uint8Array(4 + H.length + L.reduce((s, b) => s + b.length, 0)); new DataView(out.buffer).setUint32(0, H.length, true); out.set(H, 4); let e = 4 + H.length; for (const b of L) { out.set(b, e); e += b.length; } return out;
}
export function ac(b) {
  b = bayt(b); // node Buffer.slice kopyalamaz
  const h = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(0, true); let e = 4 + h;
  const al = v => {
    if (Array.isArray(v)) return v.map(al); if (!v || typeof v !== 'object') return v;
    if (v.$) { const T = TIP[v.$], k = T.BYTES_PER_ELEMENT; let p = b.slice(e, e += v.n * k); if (p.length !== v.n * k) throw new Error('paket eksik'); if (!v.f) return new T((v.$ === 'Float32Array' ? duzlemAc(p, 4) : p).buffer);
      p = duzlemAc(p, k); const Z = new (k === 4 ? Uint32Array : k === 2 ? Uint16Array : Uint8Array)(p.buffer), a = new T(v.n); for (let i = 0; i < a.length; i++) { const d = Z[i] >>> 1 ^ -(Z[i] & 1); a[i] = i < v.f ? d : a[i - v.f] + d; } return a; }
    return Object.fromEntries(Object.entries(v).map(([k, q]) => [k, al(q)]));
  };
  return al(JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + h))));
}
// Sikistirilmis akisi ac (tarayici ve node; duz http'de de calisir)
export const cozum = async (veri, tip = 'gzip') => new Uint8Array(await new Response(new Blob([veri]).stream().pipeThrough(new DecompressionStream(tip))).arrayBuffer());
