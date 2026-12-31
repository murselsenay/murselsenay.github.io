// Kayit, oyunu kuranin tarayicisinda (IndexedDB) durur. Node'daki kasa.js ile ayni yuz.
//   ust/simdi  kucuk ust bilgi        ust/anlik {no, z}  dunyanin 'no' olay sonraki hali (deflate)
//   olay/<no>  o andan sonraki olaylar        arsiv/<tarih>  biten ya da birakilan oyunlar (son 3)
import { dunyaYaz, dunyaOku } from '../shared/tel.js';
import { inflate } from './sikistir.js';

const SURUM = 5, soz = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const bitti = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onabort = t.onerror = () => no(t.error || new Error('yazılamadı')); });
// Suren oyunun butun parcalari: {ust, anlik, olay: [[no, e]]}
async function topla(t) { const U = t.objectStore('ust'), O = t.objectStore('olay'), [ust, anlik, no, e] = await Promise.all([soz(U.get('simdi')), soz(U.get('anlik')), soz(O.getAllKeys()), soz(O.getAll())]); return { ust, anlik, olay: no.map((n, i) => [n, e[i]]) }; }

export class Kasa {
  static async ac() {
    const k = new Kasa(), q = indexedDB.open('pasta-dunya', 1); q.onupgradeneeded = () => { for (const s of ['ust', 'olay', 'arsiv']) q.result.createObjectStore(s); }; k.db = await soz(q);
    k.sira = Promise.resolve(); k.bekleyen = []; k.anlik = null; k.sifirla = false; k.son = null;
    const s = await topla(k.db.transaction(['ust', 'olay'])); if (s.ust?.v === SURUM) try { k.son = { ...s, ham: s.anlik ? await inflate(s.anlik.z) : null }; } catch (e) { console.error('Kayıt okunamadı', e); } else if (s.ust) await k.arsivle(); return k;
  }
  yol(f) { return f; }
  anlikAdi(no) { return String(no); }
  // Donen: null (kayit yok) | {ust, ham, olaylar, no}
  oku() {
    if (!this.son) return null; const { ust, anlik, olay, ham } = this.son, L = new Map(olay), olaylar = []; let no = anlik?.no || 0; while (L.has(no + 1)) olaylar.push(L.get(++no));
    this.anlik = anlik || null; this.kimlik = ust.oyun; this.son = null; return { ust, ham, olaylar, no };
  }
  baslat(kimlik) { this.kimlik = kimlik; this.anlik = null; this.bekleyen = []; this.sifirla = true; }
  olay(e, no) { this.bekleyen.push([no, e]); }
  // Tek islem: ya hepsi yazilir ya hicbiri. yeni: {no, z} golgenin son goruntusu; ondan onceki olaylar silinir
  yaz(ust, yeni) {
    const is = async () => {
      const L = this.bekleyen, sifir = this.sifirla, onceki = this.anlik; this.bekleyen = []; this.sifirla = false;
      try {
        const t = this.db.transaction(['ust', 'olay'], 'readwrite'), son = bitti(t), U = t.objectStore('ust'), O = t.objectStore('olay'); if (sifir) { O.clear(); U.delete('anlik'); }
        if (yeni) { this.anlik = { no: yeni.no, z: yeni.z }; U.put(this.anlik, 'anlik'); O.delete(IDBKeyRange.upperBound(yeni.no)); }
        for (const [no, e] of L) if (no > (this.anlik?.no || 0)) O.put(e, no); U.put({ ...ust(), v: SURUM, oyun: this.kimlik }, 'simdi'); await son;
      } catch (e) { this.bekleyen = [...L, ...this.bekleyen]; this.sifirla ||= sifir; this.anlik = onceki; throw e; }
    };
    return this.sira = this.sira.then(is).catch(e => { console.error('Kayıt yazılamadı:', e); });
  }
  hemen(ust) { return this.yaz(() => ust); }
  arsivle() {
    const is = async () => {
      const t = this.db.transaction(['ust', 'olay', 'arsiv'], 'readwrite'), son = bitti(t), A = t.objectStore('arsiv'), s = await topla(t), eski = await soz(A.getAllKeys());
      if (s.ust) { A.put(s, new Date().toISOString()); for (const k of eski.slice(0, -2)) A.delete(k); } t.objectStore('ust').clear(); t.objectStore('olay').clear(); await son;
    };
    return this.sira = this.sira.then(is).catch(e => { console.error('Arşivlenemedi:', e); });
  }
  kenara() { return this.arsivle(); }
  // Tasinabilir dosya: oyunu baska bilgisayarda surdurmek icin (araclar/tasi.mjs ofis kaydini ayni bicime cevirir)
  async disari() { await this.sira; const { ust, anlik, olay } = await topla(this.db.transaction(['ust', 'olay'])); return ust ? dunyaYaz({ pasta: SURUM, ust, no: anlik?.no || 0, olay }, anlik?.z) : null; }
  // Dosyadaki oyun suren oyunun yerine gecer; suren oyun arsive gider. Oda kapaliyken cagrilir
  static async iceri(b) {
    let m, ek; try { if (b[0] !== 1) throw 0; ({ m, ek } = dunyaOku(b)); if (m.pasta !== SURUM || m.ust?.v !== SURUM || !Array.isArray(m.olay)) throw 0; if (ek.length) await inflate(ek); } catch { throw new Error('Bu dosya bir Pasta Dünya kaydı değil ya da bozuk'); }
    const k = await Kasa.ac(); await k.arsivle(); const t = k.db.transaction(['ust', 'olay'], 'readwrite'), son = bitti(t), U = t.objectStore('ust'), O = t.objectStore('olay');
    U.put(m.ust, 'simdi'); if (ek.length) U.put({ no: m.no, z: ek }, 'anlik'); for (const [no, e] of m.olay) O.put(e, no); await son; k.db.close();
  }
}
