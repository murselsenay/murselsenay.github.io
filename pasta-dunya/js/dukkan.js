// Dükkân (U): alet yetenekleri ve eşyalar Şeker ile, güçlendirmeler puanla alinir
import { TOOLS, UPGRADES, RANKS, MILESTONES } from '../shared/rules.js';
import { YET, ESYA, BASAMAK, bedel } from '../shared/yetenek.js';
import { COLORS } from './hero.js';
import { sfx } from './sound.js';

const $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const sekerYaz = n => n < 1e4 ? String(Math.floor(n)) : (n / 1e3).toFixed(n < 1e5 ? 1 : 0).replace('.', ',') + ' bin';
const boyYaz = s => String(s).replace('.', ',') + '×', SEKME = [['yet', 'Yetenekler'], ['guc', 'Güçlendirmeler'], ['esya', 'Atıştırmalıklar']];
const RESIM = { // kucuk elle cizilmis simgeler
  enerji: '<path d="M27 4 10 27h11l-4 17 20-25H25z" fill="#ffc23d" stroke="#8a4a1c" stroke-width="2.5" stroke-linejoin="round"/>',
  dev: '<circle cx="24" cy="24" r="19" fill="#d99a52" stroke="#8a4a1c" stroke-width="2.5"/><circle cx="17" cy="17" r="3.4" fill="#5a2c17"/><circle cx="31" cy="20" r="3" fill="#5a2c17"/><circle cx="20" cy="31" r="3.2" fill="#5a2c17"/><circle cx="32" cy="32" r="2.6" fill="#5a2c17"/>',
  balon: '<ellipse cx="24" cy="19" rx="14" ry="16" fill="#ff8fb0" stroke="#a83a5c" stroke-width="2.5"/><path d="M24 35v9" stroke="#a83a5c" stroke-width="2.5"/><path d="M18 11q-4 4-3 9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  bilet: '<path d="M4 14h40v7a4 4 0 0 0 0 8v7H4v-7a4 4 0 0 0 0-8z" fill="#7cc6e8" stroke="#2a5f86" stroke-width="2.5" stroke-linejoin="round"/><path d="M30 15v20" stroke="#2a5f86" stroke-width="2.5" stroke-dasharray="3 3"/>',
  konfeti: '<path d="M6 43 17 17l15 15z" fill="#b388ff" stroke="#5a3a9a" stroke-width="2.5" stroke-linejoin="round"/><circle cx="31" cy="10" r="3" fill="#ff5d7a"/><circle cx="40" cy="21" r="3" fill="#ffc23d"/><circle cx="22" cy="7" r="2.4" fill="#4fc3f7"/><circle cx="41" cy="8" r="2.6" fill="#7ed957"/>'
};

export class Dukkan {
  // d: { tx, yet, players, size(), up(), puanlar(), icons(), ben(), world() }
  constructor(d) { this.d = d; this.tab = 'yet'; for (const [id, ad] of SEKME) { const b = el('button', 'tab', ad); b.type = 'button'; b.dataset.id = id; b.onclick = () => { this.tab = id; this.bilet = false; this.ciz(true); }; $('dtabs').append(b); } }
  get acik() { return !$('ups').hidden; }
  ac() { const S = this.d.size(), y = TOOLS.some(t => S >= t.at && this.d.yet.sk >= bedel(t.id, this.d.yet.yt[t.id] || 0)); if (!y && this.d.puanlar() > 0) this.tab = 'guc'; this.bilet = false; this.ciz(true); }
  seker(n, d) { const e = $('seker'); e.textContent = sekerYaz(n); if (d >= 1) { const k = $('sekerkutu'); k.classList.remove('arti'); void k.offsetWidth; k.classList.add('arti'); if (d >= 8) sfx.para(); } const S = this.d.size?.() || 1; $('upbtn').classList.toggle('alir', TOOLS.some(t => S >= t.at && !this.d.yet?.yt[t.id] && n >= bedel(t.id, 0))); }
  ciz(zorla) {
    if (!zorla && !this.acik) return; for (const b of $('dtabs').children) b.setAttribute('aria-pressed', b.dataset.id === this.tab); $('dseker').textContent = sekerYaz(this.d.yet.sk); $('dpuan').textContent = this.d.puanlar();
    const imza = JSON.stringify([this.tab, Math.floor(this.d.yet.sk), this.d.yet.yt, this.d.up(), this.d.puanlar(), this.bilet, Math.floor(this.d.size() * 10)]); if (!zorla && imza === this.im) return; this.im = imza; const B = $('uplist'), top = B.scrollTop; B.className = 'dlist ' + this.tab; B.replaceChildren(...this['s_' + this.tab]()); B.scrollTop = zorla ? 0 : top;
  }
  fiyat(f, yeter, ad, fn) { const b = el('button', 'fiyat'); b.type = 'button'; b.disabled = !yeter; b.append(el('i', 'sk'), el('b', '', sekerYaz(f)), el('span', '', ad)); b.onclick = fn; return b; }
  s_yet() {
    const S = this.d.size(), Y = this.d.yet, I = this.d.icons();
    return TOOLS.map((t, i) => {
      const y = YET[t.id], lv = Y.yt[t.id] || 0, on = S >= t.at, e = el('div', 'yk' + (on ? lv ? ' var' : '' : ' yok')), m = el('img'), d = el('div', 'yad'), p = el('div', 'pips'); m.src = I[i] || ''; m.alt = ''; for (let k = 0; k < BASAMAK; k++) p.append(el('i', k < lv ? 'on' : ''));
      const h = el('div', 'ybas'); h.append(el('b', '', y.ad), el('em', '', t.name), p); d.append(h, el('span', '', lv && lv < BASAMAK ? 'Sonraki: ' + y.arti[lv - 1] + '.' : y.not)); e.append(m, d);
      if (!on) e.append(el('div', 'kapali', `${boyYaz(t.at)} boyda`)); else if (lv >= BASAMAK) e.append(el('div', 'kapali tam', 'Tamam')); else e.append(this.fiyat(bedel(t.id, lv), Y.sk >= bedel(t.id, lv), lv ? 'Geliştir' : 'Aç', () => this.d.tx({ t: 'al', n: 'yet', k: t.id }))); return e;
    });
  }
  s_guc() {
    const n = this.d.puanlar(), up = this.d.up(), S = this.d.size(), nx = MILESTONES.find(m => m > S), not = el('p', 'dnot', (nx ? `Sıradaki puan ${boyYaz(nx)} boyda, ayrıca görevlerden gelir.` : 'Boydan gelen puanlar bitti, görevlerden kazanabilirsin.') + ' Eksiye basarsan puan geri gelir.');
    return [not, ...Object.entries(UPGRADES).map(([k, u]) => { const d = el('div', 'up'), c = el('div', 'ctl'), pips = el('div', 'pips'), a = el('button', '', '−'), b = el('button', '', '+'); for (let i = 0; i < RANKS; i++) pips.append(el('i', i < up[k] ? 'on' : '')); a.disabled = !up[k]; b.disabled = n < 1 || up[k] >= RANKS; a.setAttribute('aria-label', u.name + ' azalt'); b.setAttribute('aria-label', u.name + ' artır'); a.onclick = () => this.d.tx({ t: 'guc', k, d: -1 }); b.onclick = () => this.d.tx({ t: 'guc', k, d: 1 }); c.append(a, pips, b); d.append(el('b', '', u.name), el('span', '', `${u.note}, şu an +%${Math.round(up[k] * u.per * 100)}`), c); return d; })];
  }
  s_esya() {
    const S = this.d.size(), Y = this.d.yet, out = Object.entries(ESYA).map(([k, E]) => {
      const e = el('div', 'yk var'), r = el('div', 'res'), d = el('div', 'yad'), f = E.bedel(S), h = el('div', 'ybas'); r.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${RESIM[k]}</svg>`; h.append(el('b', '', E.ad)); d.append(h, el('span', '', E.not)); e.append(r, d, this.fiyat(f, Y.sk >= f, k === 'bilet' ? 'Seç' : 'Al', () => { if (k === 'bilet') { this.bilet = !this.bilet; this.ciz(true); return; } this.d.tx({ t: 'al', n: 'esya', k }); if (k === 'konfeti') this.kapat?.(); })); if (k !== 'bilet' || !this.bilet) return e;
      const w = el('div', 'gidis'), git = m => { this.d.tx({ t: 'al', n: 'esya', k: 'bilet', ...m }); this.kapat?.(); }, P = [...this.d.players.values()].filter(p => p.id !== this.d.ben()); for (const p of P) { const b = el('button', 'pill'), i = el('i'); i.style.background = COLORS[p.color]; b.append(i, p.name); b.type = 'button'; b.onclick = () => git({ kim: p.id }); w.append(b); }
      for (const q of this.d.world()?.plan.bolgeler || []) { const b = el('button', 'pill', q.ad); b.type = 'button'; b.onclick = () => git({ yer: q.id }); w.append(b); } const g = el('div', 'bilet'); g.append(e, w); return g;
    }); return out;
  }
  alindi(m) { sfx.chime(m.n === 'yet' ? 4 : 1); this.ciz(true); if (m.n === 'yet' && m.lv === 1) { const y = YET[m.k]; this.yeni = y.ad; } }
}
