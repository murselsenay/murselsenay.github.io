// Oyuna giden yol, sunucusuz surum (GitHub Pages): site uretilirken public/js/yol.js'in yerine gecer.
// Oyunu kuranin tarayicisi sunucudur (oda-isci.js); otekiler davet linkiyle ona dogrudan baglanir (bag.js). Link: https://.../#<oda kodu>
import { kopyaDugmesi } from './kopya.js';
import { dinle, katil, rastgele } from '../web/bag.js';

const kok = new URL('../', import.meta.url), $ = id => document.getElementById(id), KOD = /^[a-z0-9]{12}$/;
const benim = (() => { let o = null; try { o = JSON.parse(localStorage.pastaOda || 'null'); } catch {} return KOD.test(o?.kod) && o.jeton ? o : { kod: rastgele(12), jeton: rastgele(24), yeni: true }; })();
const istenen = location.hash.slice(1), kuran = !KOD.test(istenen) || istenen === benim.kod, davet = new URL('./#' + (kuran ? benim.kod : istenen), kok).href, adi = kod => 'pasta-oda-' + kod;
addEventListener('hashchange', () => { if (location.hash.slice(1) !== (kuran ? benim.kod : istenen)) location.reload(); });

export const durumAl = async () => (await fetch(new URL('dunya.json', kok), { cache: 'no-cache' })).json();
export const hatlar = async () => (await fetch(new URL('hatlar.bin', kok), { cache: 'no-cache' })).arrayBuffer();

// WebSocket yuzu
class Soket {
  constructor() { this.readyState = 0; this.bufferedAmount = 0; }
  acildi() { if (this.readyState) return; this.readyState = 1; this.onopen?.(); }
  al(d) { if (this.readyState === 1) this.onmessage?.({ data: d }); }
  bitti(reason = '', son = false) { if (this.readyState === 3) return; this.readyState = 3; this.onclose?.({ reason, son }); }
}

// --- Oyunu kuran ------------------------------------------------------------
let oda = null, olmadi = '', kayitBekler = null, konukNo = 0; const uclar = new Map(); // id -> {yolla(d), kapat(), ping()}
async function odaKur() {
  // Ayni tarayicida iki sekme ayni kaydi acmasin
  const tek = await new Promise(ok => navigator.locks.request('pasta-oda', { ifAvailable: true }, k => { ok(!!k); return k ? new Promise(() => {}) : null; })); if (!tek) return 'Oyunun başka bir sekmede açık. Oradan devam et ya da onu kapatıp sayfayı yenile.';
  delete benim.yeni; try { localStorage.pastaOda = JSON.stringify(benim); } catch {} history.replaceState(null, '', '#' + benim.kod); navigator.storage?.persist?.().catch(() => {});
  oda = new Worker(new URL('../web/oda-isci.js', import.meta.url), { type: 'module', name: 'oda' });
  oda.onmessage = ({ data: m }) => {
    const u = uclar.get(m.id);
    switch (m.t) {
      case 'yolla': u?.yolla(m.d); break;
      case 'ping': u?.ping(); break;
      case 'kapat': uclar.delete(m.id); u?.kapat(); break;
      case 'kayit': kayitBekler?.(m.d); kayitBekler = null; break;
      case 'olmadi': olmadi = 'Oyun açılamadı: ' + m.s; for (const q of uclar.values()) q.kapat(olmadi); uclar.clear(); break;
    }
  };
  oda.onerror = e => { olmadi = 'Tarayıcın oyunu kuramadı. Chrome veya Edge’in güncel sürümüyle dene.'; console.error(e.message); for (const q of uclar.values()) q.kapat(olmadi); uclar.clear(); };
  oda.postMessage({ t: 'ac', deneme: !!globalThis.PASTA_AG?.deneme });
  dinle(adi(benim.kod), benim.jeton, hatKur => {
    const id = ++konukNo; const h = hatKur({ al: d => oda.postMessage({ t: 'gelen', id, d }), pong: () => oda.postMessage({ t: 'pong', id }), dolu: n => oda.postMessage({ t: 'dolu', id, n }), bitti() { if (uclar.delete(id)) oda.postMessage({ t: 'koptu', id }); } });
    uclar.set(id, h); oda.postMessage({ t: 'bagla', id });
  });
  addEventListener('beforeunload', e => { if ([...uclar.values()].some(u => !u.yerel)) e.preventDefault(); }); // konuk varken yanlislikla kapanmasin
  addEventListener('pagehide', () => { for (const u of uclar.values()) if (!u.yerel) u.kes(); });
  return '';
}
let kurulum = null;
function kendim() { // oyunu kuranin kendi oyuncusu: ag yok, iletiler isciye gider
  const s = new Soket(), id = ++konukNo; s.send = d => { if (s.readyState === 1) oda.postMessage({ t: 'gelen', id, d: typeof d === 'string' ? d : new Uint8Array(d) }); };
  s.close = () => { if (uclar.delete(id)) oda.postMessage({ t: 'koptu', id }); s.bitti(); };
  (kurulum ||= odaKur()).then(hata => {
    if (hata || olmadi) { s.bitti(hata || olmadi, true); return; } uclar.set(id, { yerel: true, yolla(d) { s.al(d); oda.postMessage({ t: 'dolu', id, n: 0 }); }, ping: () => oda.postMessage({ t: 'pong', id }), kapat: h => s.bitti(h, !!h) }); oda.postMessage({ t: 'bagla', id }); s.acildi();
  }); return s;
}

// --- Katilan ----------------------------------------------------------------
const NEDEN = { yok: 'Oyunu kuran kişi şu an bağlı değil. Oyunu açınca kendiliğinden gireceksin.', ulasilamadi: 'Oyunu kuran kişiye ulaşılamadı, yeniden deniyorum. Sürerse telefonun internetiyle ya da VPN’siz dene.', bulusma: 'Buluşma sunucusuna ulaşılamadı, yeniden deniyorum.' };
function konuk() {
  const s = new Soket(); let h = null, saat = 0; s.send = d => h?.yolla(d); s.close = () => { h?.kapat(); s.bitti(); };
  katil(adi(istenen), { al: d => s.al(d), bitti() { clearInterval(saat); s.bitti(); } }).then(q => {
    if (s.readyState === 3) { q.kes(); return; } h = q; addEventListener('pagehide', () => q.kes()); s.acildi();
    saat = setInterval(() => { if (performance.now() - q.son > 45000) q.kes(); }, 5000); // karsi taraf 15 sn'de bir yoklar; ses kesildiyse hat olmustur
  }, e => s.bitti(NEDEN[e.message] || NEDEN.ulasilamadi)); return s;
}
export const baglan = () => kuran ? kendim() : konuk();

// --- Ekranlar ---------------------------------------------------------------
const yaz = (etiket, metin, sinif) => { const e = document.createElement(etiket); if (sinif) e.className = sinif; e.textContent = metin; return e; }, dugme = (metin, is) => { const b = yaz('button', metin); b.type = 'button'; b.onclick = is; return b; };
async function indir() {
  const d = await new Promise(ok => { kayitBekler = ok; oda.postMessage({ t: 'disari' }); }); if (!d) return; const a = document.createElement('a'), t = new Date(), z = n => String(n).padStart(2, '0');
  a.href = URL.createObjectURL(new Blob([d])); a.download = `pasta-dunya-${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())}.pasta`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function yukle(not) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.pasta'; i.onchange = async () => {
    if (!i.files[0]) return; try { const { Kasa } = await import('../web/kasa.js'); await Kasa.iceri(new Uint8Array(await i.files[0].arrayBuffer())); not.textContent = 'Kayıt yüklendi. Oyunu aç, kaldığı yerden sürsün.'; $('go').textContent = 'Oyunumu aç'; } catch (e) { not.textContent = e.message; }
  }; i.click();
}
export async function girisEkrani() {
  const D = $('invite'), not = yaz('p', '', 'davetnot');
  if (!kuran) { $('go').textContent = 'Arkadaşının oyununa katıl'; not.textContent = 'Oyun, linki gönderen kişinin tarayıcısında çalışıyor.'; D.append(not, dugme('Kendi oyunumu kur', () => { location.hash = benim.yeni ? '' : benim.kod; })); return; }
  $('go').textContent = benim.yeni ? 'Yeni oyun kur' : 'Oyunumu aç'; not.textContent = 'Oyun senin tarayıcında çalışır: bu sekme açık kaldıkça arkadaşların bu linkle girer.'; const Y = yaz('p', '', 'davetnot'); Y.append('Başka bilgisayardan geliyorsan: ', dugme('kayıt dosyası yükle', () => yukle(not))); D.append('Davet linkin: ', kopyaDugmesi(davet), not, Y);
  // Mola ekraninda da dursun
  const M = yaz('p', 'Davet linki: ', 'davetnot'); M.append(kopyaDugmesi(davet), ' ', dugme('Kaydı indir', indir)); $('resume').after(M);
}
