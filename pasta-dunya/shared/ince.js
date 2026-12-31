// Zeminin ince hucreleri, az bellekle: karo basina tek (buyuyen) Int8 havuz ve kucuk bir cirpi tablosu. Hucre basina nesne + dizi tutmak 27 baytlik veri icin ~320 bayt yiyordu.
// Disaridan Map gibidir (numara -> {n, d, k}) ama get KOPYA verir: degisen hucre set ile geri yazilmali (pencere/geri zaten boyle calisir).
// Ayri dosya: zemin.js pisirme ozetine girer, oraya dokunmak haritayi yeniden pisirtirdi.
import { Zemin } from './zemin.js';
const { max } = Math, BOS = 65535, BOY = [1, 2, 4, 8, 16].map(n => (n + 1) ** 3), LOG = [0, 0, 1, 0, 2, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 4], K = [1, 2, 4, 8, 16].map(n => 1 / n / 50);
const YOK = new Uint16Array(0), HIC = new Int8Array(0);
export class Ince {
  // no: hucre numarasi (cirpi, dogrusal arama), yer: havuzdaki yeri * 8 + log2 n. dolu: havuzun kullanilan ucu, can: yasayan bayt
  constructor() { this.clear(); }
  clear() { this.no = YOK; this.yer = YOK; this.d = HIC; this.size = 0; this.kay = 32; this.dolu = 0; this.can = 0; this.acik = null; }
  bul(s) { const { no } = this, m = no.length - 1; if (m < 0) return -1; let i = Math.imul(s, 0x9E3779B1) >>> this.kay; for (;; i = i + 1 & m) { const q = no[i]; if (q === s) return i; if (q === BOS) return -1; } }
  has(s) { return this.bul(s) >= 0; }
  hucre(i) { const y = this.yer[i], l = y & 7, e = y >>> 3; return { n: 1 << l, d: this.d.slice(e, e + BOY[l]), k: K[l] }; }
  get(s) { const i = this.bul(s); return i < 0 ? undefined : this.hucre(i); }
  boy(s) { const i = this.bul(s); return i < 0 ? 0 : 1 << (this.yer[i] & 7); } // yalniz inceligi (0: yok)
  tablo(N) { const { no, yer } = this, a = this.no = new Uint16Array(N).fill(BOS), b = this.yer = new Uint32Array(N), m = N - 1; this.kay = 32 - Math.log2(N); for (let i = 0; i < no.length; i++) { const s = no[i]; if (s === BOS) continue; let e = Math.imul(s, 0x9E3779B1) >>> this.kay; while (a[e] !== BOS) e = e + 1 & m; a[e] = s; b[e] = yer[i]; } }
  // Havuzu n baytlik yer kalacak bicimde yeniden kur: yasayanlar pes pese dizilir, bosluklar gider
  topla(n) { const { no, yer, d } = this, c = this.can + n, D = this.d = new Int8Array(c + (c >> 2) + 64 & ~7); let e = 0; for (let i = 0; i < no.length; i++) if (no[i] !== BOS) { const y = yer[i], l = y & 7, a = y >>> 3, L = BOY[l]; for (let q = 0; q < L; q++) D[e + q] = d[a + q]; yer[i] = e * 8 + l; e += L; } this.dolu = e; this.acik = null; }
  ayir(l) { const L = BOY[l], F = this.acik?.[l]; if (F?.length) return F.pop(); if (this.dolu + L > this.d.length) this.topla(L); const e = this.dolu; this.dolu += L; return e; }
  birak(y) { const l = y & 7; this.can -= BOY[l]; ((this.acik ||= [])[l] ||= []).push(y >>> 3); }
  set(s, { n, d }) {
    const l = LOG[n]; let i = this.bul(s);
    if (i >= 0 && (this.yer[i] & 7) === l) { this.d.set(d, this.yer[i] >>> 3); return this; }
    if (i >= 0) { this.delete(s); } if ((this.size + 1) * 4 > this.no.length * 3) this.tablo(max(8, this.no.length * 2));
    const e = this.ayir(l), m = this.no.length - 1; this.d.set(d, e); this.can += BOY[l]; i = Math.imul(s, 0x9E3779B1) >>> this.kay; while (this.no[i] !== BOS) i = i + 1 & m; this.no[i] = s; this.yer[i] = e * 8 + l; this.size++; return this;
  }
  delete(s) {
    let i = this.bul(s); if (i < 0) return false; const { no, yer } = this, m = no.length - 1; this.birak(yer[i]); if (!--this.size) { this.clear(); return true; }
    for (let j = i; ;) { j = j + 1 & m; const q = no[j]; if (q === BOS) break; const e = Math.imul(q, 0x9E3779B1) >>> this.kay; if ((j - e & m) >= (j - i & m)) { no[i] = q; yer[i] = yer[j]; i = j; } } no[i] = BOS; // aradaki hucreleri geri kaydir
    if (this.d.length > 4096 && this.can * 3 < this.d.length) this.topla(0); return true;
  }
  *keys() { for (const s of this.no) if (s !== BOS) yield s; }
  *[Symbol.iterator]() { const { no } = this; for (let i = 0; i < no.length; i++) if (no[i] !== BOS) yield [no[i], this.hucre(i)]; }
}

// Oyundaki zemin: karolarin ince hucreleri Ince'de durur (fine hic null olmaz)
export class OyunZemin extends Zemin {
  ac(e) { const v = this.karo[e]; if (v) return v; const q = super.ac(e); q.fine = new Ince(); return q; }
  bitir(q) { super.bitir(q); q.fine ||= new Ince(); }
  karoKoy(e, d) { super.karoKoy(e, d); this.karo[e].fine = new Ince(); }
}
