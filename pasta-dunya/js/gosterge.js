// Bolge basligi, kaos isiklari ve Defter'in "Kalanlar" sayfasi. Sayilar sunucudan gelir (kalan.js, en sik 2 saniyede bir); burada hic sayilmaz
import { sarf } from '../shared/kure.js';
import { SINIFLAR } from '../shared/son.js';
const $ = id => document.getElementById(id), { hypot, max } = Math;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const AD = { insan: 'İnsan', hayvan: 'Hayvan', arac: 'Araç', tren: 'Tren vagonu', ucak: 'Uçak', gemi: 'Gemi', bina: 'Bina', agac: 'Ağaç', esya: 'Eşya' };
const TEKRAR = 60, ARA = 6, SABIR = 12, SURE = 3.6; // saniye: ayni bolge, iki baslik arasi, bildirimlerin bitmesini bekleme, ekranda kalma
const yuzde = b => `%${b > 0 && b < 100 ? (b / 10).toFixed(1).replace('.', ',') : Math.round(b / 10)}`; // binde -> "%4,2"
const SIREN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17v-4a6 6 0 0 1 12 0v4z"/><rect x="3.5" y="17" width="17" height="4" rx="1.5"/><path class="isin" d="M12 2v2.5M4.2 5.2l1.8 1.8M19.8 5.2 18 7" fill="none" stroke-width="2.2" stroke-linecap="round"/></svg>';

export class Gosterge {
  // d: {world(), pos, yenile(): Kalanlar sayfasi aciksa yeniden ciz}
  constructor(d) { this.d = d; $('kaos').innerHTML = SIREN.repeat(5); this.sifirla(); }
  sifirla() { this.k = null; this.s = []; this.duzey = 0; this.aday = this.ic = this.bek = null; this.n = 0; this.gor = new Map(); this.sonT = -1e9; clearTimeout(this.kapat); $('bolge').hidden = $('kaos').hidden = true; }
  al(m) { if (!m) return; this.k = m; this.d.yenile(); }
  kaos(s) { this.s = s; this.kaosCiz(); }
  // Bulundugun sehrin duzeyi (nufus.js sehirNo ile ayni kural)
  kaosCiz() {
    const P = this.d.world()?.plan, L = P?.sehirler || P?.bolgeler || [], [x, , z] = this.d.pos; let e = -1, m = 1.35; L.forEach((s, i) => { const d = hypot(sarf(x - s.x), sarf(z - s.z)) / s.r; if (d < m) { m = d; e = i; } });
    const n = this.s[e] || 0, K = $('kaos'); if (n === this.duzey) return; this.duzey = n; K.hidden = n < 1; K.title = `Kaos düzeyi ${n} / 5`; [...K.children].forEach((c, i) => c.classList.toggle('on', i < n));
  }
  // Saniyede bir; id: ayagin altindaki bolge, t: saniye, oyunda: oyun ekrani acik mi
  tick(id, t, oyunda) {
    this.kaosCiz(); if (id !== this.aday) { this.aday = id; this.n = 0; return; } // sinirda gidip gelirken yanip sonmesin
    if (id !== this.ic) { this.ic = id; this.bek = id && t - (this.gor.get(id) ?? -1e9) >= TEKRAR ? id : null; this.bekT = t; }
    if (!this.bek || !oyunda) return; if (t - this.bekT > SABIR) { this.bek = null; return; } if (t - this.sonT < ARA || $('toasts').children.length || !$('olay').hidden) return;
    const B = this.d.world().plan.bolgeler, i = B.findIndex(b => b.id === this.bek); this.bek = null; if (i < 0) return; this.gor.set(id, this.sonT = t);
    const e = $('bolge'); $('bolgead').textContent = B[i].ad; $('bolgeyuzde').textContent = `${yuzde(this.k?.b[i] || 0)} yendi`; e.hidden = true; void e.offsetWidth; e.hidden = false; clearTimeout(this.kapat); this.kapat = setTimeout(() => { e.hidden = true; }, SURE * 1000);
  }
  sayfa() {
    const k = this.k; if (!k) return [el('p', '', 'Sayılar birazdan gelir.')]; const D = el('div', 'kart kaldunya'), T = el('div', 'kart kallar'), cubuk = p => { const b = el('div', 'kalbar'), i = el('i'); i.style.width = p * 100 + '%'; b.append(i); return b; }, say = n => n.toLocaleString('tr-TR');
    const u = el('div', 'kalust'); u.append(el('h3', '', 'Bütün dünya'), el('b', '', `${yuzde(k.o)} yendi`)); D.append(u, cubuk(1 - k.o / 1000));
    SINIFLAR.forEach((s, i) => { const n = k.d[2 * i], N = k.d[2 * i + 1]; if (!N) return; const e = el('div', 'kal' + (n ? '' : ' yok')); e.append(el('b', '', AD[s]), cubuk(n / max(1, N)), el('span', '', n ? `${say(n)} / ${say(N)}` : 'Hepsi yendi')); T.append(e); });
    return [el('p', '', 'Dünyada geriye ne kaldı? Çubuklar yedikçe boşalır.'), D, T];
  }
}
