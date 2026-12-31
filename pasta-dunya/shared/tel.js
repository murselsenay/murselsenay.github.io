// Tel bicimi: sik giden kucuk iletiler ikili, digerleri JSON (tek nesne ya da [ileti, ileti...]).
//   1  dunya  : [u8 1][u32 baslik boyu][JSON baslik][anlik goruntu, deflate]          sunucu -> istemci
//   2  hareket: [u8 2][u32 saat, ms][u8 oyuncu][u16 nesne][u8 carpma] sonra kayitlar  sunucu -> istemci
//   3  durum  : [u8 3][f32 x,y,z,yaw,pitch][u8 alet][u8 hareket]                      istemci -> sunucu
const { min, max, round, abs, PI, sqrt } = Math, O = 13, N = 17, C = 9, P64 = 40, P2K = 2048;
const wrap = a => ((a % (2 * PI)) + 2 * PI) % (2 * PI), i16 = v => max(-32768, min(32767, round(v)));

export function dunyaYaz(baslik, ek) {
  const h = new TextEncoder().encode(JSON.stringify(baslik)), n = ek?.length || 0, b = new Uint8Array(5 + h.length + n); b[0] = 1; new DataView(b.buffer).setUint32(1, h.length, true); b.set(h, 5); if (n) b.set(ek, 5 + h.length); return b;
}
export function dunyaOku(b) { const n = new DataView(b.buffer, b.byteOffset).getUint32(1, true); return { m: JSON.parse(new TextDecoder().decode(b.subarray(5, 5 + n))), ek: b.slice(5 + n) }; }

// oyuncular: [id, x, y, z, yaw, pitch, alet, hareket]   nesneler: [id, x, y, z, qx, qy, qz, qw]   carpma: [x, y, z, hiz, id]
export function hareketYaz(ms, oy, ne, ca) {
  ca = ca.slice(0, 40); const b = new ArrayBuffer(9 + oy.length * O + ne.length * N + ca.length * C), v = new DataView(b); v.setUint8(0, 2); v.setUint32(1, ms >>> 0, true); v.setUint8(5, oy.length); v.setUint16(6, ne.length, true); v.setUint8(8, ca.length); let e = 9;
  for (const p of oy) { v.setUint16(e, p[0], true); for (let k = 0; k < 3; k++) v.setInt16(e + 2 + 2 * k, i16(p[1 + k] * P64), true); v.setUint16(e + 8, round(wrap(p[4]) / (2 * PI) * 65535), true); v.setInt8(e + 10, max(-127, min(127, round(p[5] * 78)))); v.setUint8(e + 11, p[6]); v.setUint8(e + 12, p[7]); e += O; }
  for (const p of ne) {
    v.setUint16(e, p[0], true); for (let k = 0; k < 3; k++) { const q = max(-8388608, min(8388607, round(p[1 + k] * P2K))); v.setUint16(e + 2 + 3 * k, q & 65535, true); v.setInt8(e + 4 + 3 * k, q >> 16); }
    let m = 0; for (let k = 1; k < 4; k++) if (abs(p[4 + k]) > abs(p[4 + m])) m = k; const s = p[4 + m] < 0 ? -1 : 1, Q = []; for (let k = 0; k < 4; k++) if (k !== m) Q.push(round((p[4 + k] * s * Math.SQRT1_2 + .5) * 32767)); // en buyuk bilesen yazilmaz, birim uzunluktan bulunur
    v.setUint16(e + 11, Q[0] << 1 | m & 1, true); v.setUint16(e + 13, Q[1] << 1 | m >> 1, true); v.setUint16(e + 15, Q[2], true); e += N;
  }
  for (const p of ca) { for (let k = 0; k < 3; k++) v.setInt16(e + 2 * k, i16(p[k] * 32), true); v.setUint8(e + 6, max(0, min(255, round(p[3] * 12)))); v.setUint16(e + 7, p[4], true); e += C; }
  return new Uint8Array(b);
}
export function hareketOku(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), no = v.getUint8(5), nn = v.getUint16(6, true), nc = v.getUint8(8), oy = [], ne = [], ca = []; let e = 9;
  for (let i = 0; i < no; i++, e += O) oy.push([v.getUint16(e, true), v.getInt16(e + 2, true) / P64, v.getInt16(e + 4, true) / P64, v.getInt16(e + 6, true) / P64, v.getUint16(e + 8, true) / 65535 * 2 * PI, v.getInt8(e + 10) / 78, v.getUint8(e + 11), v.getUint8(e + 12)]);
  for (let i = 0; i < nn; i++, e += N) {
    const p = [v.getUint16(e, true)]; for (let k = 0; k < 3; k++) p.push((v.getUint16(e + 2 + 3 * k, true) + v.getInt8(e + 4 + 3 * k) * 65536) / P2K); const a = v.getUint16(e + 11, true), c = v.getUint16(e + 13, true), m = a & 1 | (c & 1) << 1, Q = [a >> 1, c >> 1, v.getUint16(e + 15, true)].map(q => (q / 32767 - .5) * 2 * Math.SQRT1_2);
    Q.splice(m, 0, sqrt(max(0, 1 - Q[0] * Q[0] - Q[1] * Q[1] - Q[2] * Q[2]))); p.push(...Q); ne.push(p);
  }
  for (let i = 0; i < nc; i++, e += C) ca.push([v.getInt16(e, true) / 32, v.getInt16(e + 2, true) / 32, v.getInt16(e + 4, true) / 32, v.getUint8(e + 6) / 12, v.getUint16(e + 7, true)]);
  return { ms: v.getUint32(1, true), oy, ne, ca };
}
export function durumYaz([x, y, z], yaw, pitch, k, a) { const b = new ArrayBuffer(23), v = new DataView(b); v.setUint8(0, 3); [x, y, z, yaw, pitch].forEach((q, i) => v.setFloat32(1 + 4 * i, q, true)); v.setUint8(21, k); v.setUint8(22, a); return b; }
export function durumOku(b) { if (b.length !== 23) return null; const v = new DataView(b.buffer, b.byteOffset, b.byteLength), f = [0, 1, 2, 3, 4].map(i => v.getFloat32(1 + 4 * i, true)); return f.every(Number.isFinite) ? { p: f.slice(0, 3), y: f[3], x: f[4], k: v.getUint8(21), a: v.getUint8(22) } : null; }
