// Zeminin cizimi: butun karolar (pismis duz yerler, isirilmis kupler) tek cizim cagrisinda (Havuz), gorunmeyenler ve golgesi olmayanlar atlanarak.
// Her karonun yakin hali ve ayni noktalari kullanan sade halleri var; ekranda bir pikselden kucuk farkla en sadesi secilir.
import * as THREE from 'three';
import { Havuz } from './havuz.js';
import { gorus, kure, sarf } from './kuregor.js';
const { max, sqrt } = Math, ALAN = { position: ['f', 3], normal: ['h', 4], dep: ['f', 1], ao: ['b', 1] };
export class Karolar {
  constructor(group) { this.h = new Havuz(new THREE.MeshBasicMaterial(), ALAN, { nokta: 110000, ucgen: 170000, ornek: 16 }); this.h.castShadow = this.h.receiveShadow = true; this.h.yer = (cam, golge) => this.sec(cam, golge); this.m = new Map(); this.px = .0015; this.L = []; const o = this.h.ornekAl(); this.o = o; this.h.matris(o, new THREE.Matrix4().elements); group.add(this.h); }
  bosalt() { kure.taban = 0; for (const k of [...this.m.keys()]) this.koy(k, null); }
  // a: {pos, nor, dep, ao, idx, sph} ya da null
  koy(key, a) {
    const e = this.m.get(key); if (e) { for (const u of e.uz) this.h.sil(u); this.h.sil(e.h); this.m.delete(key); } if (!a) return;
    let lo = 1e9, hi = -1e9; for (let i = 1; i < a.pos.length; i += 3) { const y = a.pos[i]; if (y < lo) lo = y; if (y > hi) hi = y; } const n = a.pos.length / 3;
    this.m.set(key, { h: this.h.ekle({ position: a.pos, normal: a.nor, dep: a.dep || new Float32Array(n), ao: a.ao, idx: a.idx }), uz: [], s: a.sph, golge: hi - lo > 1.2, lo }); if (lo < kure.taban) kure.taban = lo; // duz yer golge dusurmez
  }
  // uz: [{hata, idx}] gittikce sade; hata 0 ise yakin halin kendisi degisir (gereksiz ucgenleri atilmis)
  sade(key, uz) { const e = this.m.get(key); if (!e) return; for (const u of e.uz) this.h.sil(u); e.uz = uz.map(u => Object.assign(this.h.ekIdx(e.h, u.idx), { hata: u.hata })); }
  sec(cam, golge) {
    const gor = gorus(cam), L = this.L, [x, y, z] = kure.goz, tx = golge ? cam.right * 2 / 2048 * 1.4 : 0; L.length = 0;
    for (const e of this.m.values()) { const s = e.s; if (golge && !e.golge || !gor(s[0], s[1], s[2], s[3])) continue; if (golge) { e.d = 0; } else { const a = sarf(s[0] - x), b = s[1] - y, c = sarf(s[2] - z); e.d = max(.01, sqrt(a * a + b * b + c * c) - s[3]); } L.push(e); }
    if (!golge) L.sort((a, b) => a.d - b.d); // onden arkaya: ortulen yerler golgelendirilmez
    for (const e of L) { const en = golge ? tx : e.d * this.px; let i = e.uz.length - 1; while (i >= 0 && e.uz[i].hata > en * (golge ? 1 : i === e.i ? 1.12 : .93)) i--; if (!golge) e.i = i; /* esikte gidip gelmesin */ this.h.ciz(this.o, i < 0 ? e.h : e.uz[i]); }
  }
}
