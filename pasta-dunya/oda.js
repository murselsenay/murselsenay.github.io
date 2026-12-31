// Oyunun kendisi: dunya, oyuncular, iletiler ve dongu. Ne HTTP bilir ne dosya; iki yerde calisir:
//   server.js            ofis sunucusu (Node)
//   web/oda-isci.js      oyunu kuranin tarayicisi (GitHub Pages surumu)
// kasa (kayit), golge (goruntu) ve hazirla (pismis dosyalar) disaridan (odaAc) gelir.
import { Game } from './game.js';
import { isit, poseOf } from './fizik.js';
import { YENI } from './shared/harita.js';
import { sarf, mesafe } from './shared/kure.js';
import { MAX_PLAYERS, PACES } from './shared/rules.js';
import { degisimYaz, hatlarYaz } from './shared/canlilar.js';
import { dunyaYaz, hareketYaz, durumOku } from './shared/tel.js';

const ISTEMCI = 7; // tarayicidaki kodun surumu (main.js SURUM)
let hazirlik = { oran: 0, is: 'Sunucu açılıyor' }, game = null, set = null, kasa, golge, hazirla, DENEME = false; // set: {turler, harita, veri} pismis dosyalar
// Oyun saati (saniye): herkes canli seyleri ayni yerde gorsun. Gece yarisinda basa donmez
const S0 = Date.now() / 1000 % 86400 - performance.now() / 1000, saat = () => S0 + performance.now() / 1000;

// Oyunu ac (kayit varsa ondan) ve oyunculari al
export async function odaAc(d) { ({ kasa, golge, hazirla, deneme: DENEME = false } = d); await ac(); }
export function odaHazir() { girsin(); isin(); }
export const durum = () => game && !hazirlik ? { seed: game.seed, kind: game.kind, turler: set.turler, harita: set.harita } : { hazirlik };
// Canlilarin gezdigi hatlar (hatlarOku okur); hazir degilse null
let hatB = null; export function hatVeri() { if (!game || hazirlik) return null; const g = game.nufus; if (hatB?.hat !== g.hat) hatB = { hat: g.hat, b: hatlarYaz(g.hat) }; return hatB.b; }
// Kapanirken: beklemeden kaydet
export const kapanis = () => { if (game && !hazirlik) kasa.hemen(ust()); };
export const oyuncuSayisi = () => players.size;

// --- Oyun, golge ve kayit -----------------------------------------------
let dirty = false, kimlik = '', gunluk = [], ilk = 0, goruntu = null, isteniyor = null, sonGoruntu = 0; // gunluk: 'ilk' numarali olaydan sonrakiler (bellekte)
const yeniKimlik = () => Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0');
const ust = () => { const { pace, seed, kind, stats, seconds, done, ek, no } = game; return { kind, pace, seed, stats, seconds, done, no, poz: game.poses(), ek }; };
function olay(e, no = game.no) { golge.olay(e, no); gunluk.push(e); kasa.olay(e, no); dirty = true; }
// Sikistirilmis goruntuyu golgeden iste; ayni anda diske de yazilir
function gorunt() {
  return isteniyor ||= (async () => {
    const k = kimlik, r = await golge.anlik(game.poses(), kasa.yol(kasa.anlikAdi(game.no))); if (k !== kimlik) return null; sonGoruntu = performance.now(); goruntu = r;
    kasa.yaz(ust, { no: r.no, z: r.z, sonra: gunluk.slice(r.no - ilk).map((e, i) => [r.no + i + 1, e]) }); if (r.no - ilk > 3000) { gunluk.splice(0, r.no - ilk - 1500); ilk = r.no - 1500; } return r;
  })().catch(e => { console.log('Anlık görüntü alınamadı:', e.message); return null; }).finally(() => { isteniyor = null; });
}
async function ac(yeni) { // yeni: {pace}
  const h = (o, is) => { hazirlik = { oran: o, is }; };
  if (yeni) {
    const ayni = game.kind === YENI && game.seed === 7, eski = game, s = set; await kasa.arsivle(yeniAd(game)); if (!ayni) set = await hazirla(YENI, 7, o => bekle(o)); eski.fizik.R.free(); if (ayni) eski.world.reset();
    game = new Game({ pace: yeni.pace, kind: YENI, veri: set.veri, dunya: ayni ? eski.world : null }); await golge.kur({ kind: game.kind, seed: game.seed });
  } else {
    const k = kasa.oku(), u = k?.ust || { kind: YENI, seed: 7 }, kind = u.kind, seed = u.seed; let son = -1; set = await hazirla(kind, seed, o => { h(o * .8, 'Modeller pişiyor'); const y = Math.floor(o * 10); if (y !== son) { son = y; if (y && y < 10) console.log(`Modeller pişiyor %${y * 10}`); } });
    h(.85, 'Dünya kuruluyor'); try { game = new Game({ ...u, veri: set.veri, ham: k?.ham, no: k?.no && k.no - k.olaylar.length, bites: k?.olaylar || [] }); } catch (e) { if (!k) throw e; console.log('Kayıt açılamadı, yeni oyun başlıyor:', e.message); kasa.kenara('.bozuk'); return ac(); }
    if (k) kimlik = k.ust.oyun; else kasa.baslat(kimlik = yeniKimlik()); await golge.kur({ kind, seed, ham: k?.ham, olaylar: k?.olaylar, no: game.no }); ilk = game.no;
  }
  yetBagla();
  if (yeni) { kasa.baslat(kimlik = yeniKimlik()); ilk = 0; } gunluk = []; goruntu = null; dirty = true; if (!game.world.occ) game.world.solidMap(); /* ada aramasinin haritasi: ilk lokmada 100 ms takilmasin */ hazirlik = null; await gorunt();
}
const yeniAd = g => `${g.kind}-${g.seed}-${g.no}olay`;
setInterval(() => { // kayit: gunluk ve ust bilgi saniyede bir, tam goruntu arada bir
  if (!game || hazirlik || !dirty || mesgul) return; const n = game.no - (goruntu?.no || 0); if (n >= 200 || n && performance.now() - sonGoruntu > 90000) gorunt(); dirty = false; kasa.yaz(ust);
}, 1000);

// --- Oyuncular ----------------------------------------------------------
const players = new Map(); // ws -> oyuncu
let nextId = 1, surum = 0, disari = [];
const send = (ws, m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
// Herkese giden iletiler ayni turda toplanip tek pakette gider
const dogur = e => { e = game.dogur(e); olay(e); all({ t: 'dogum', no: game.no, e }); return e; }; // canli arac nesneye donusur
const all = m => { if (!disari.length) setImmediate(bosalt); disari.push(JSON.stringify(m)); };
function bosalt() { if (!disari.length) return; const s = disari.length > 1 ? `[${disari.join()}]` : disari[0]; disari = []; for (const [ws, p] of players) if (p.icerde && ws.readyState === 1) ws.send(s); }
// Yetenekler (yetenek.js) lokmalarini buradan yayinlar
// Bir yeme sonucu: gunluge giren butun olaylar sirayla, sonra tek ileti (elle, yetenekle, ayakla: hep buradan)
const olan = (r, p) => {
  if (r.olaylar) { const { olaylar: L } = r, n = game.no - L.length; delete r.olaylar; L.forEach((e, i) => { olay(e, n + i + 1); if (e.k === 'dogum') all({ t: 'dogum', no: n + i + 1, e }); }); } if (r.no) return;
  all({ t: r.b.k === 'yut' ? 'yut' : 'isir', by: p.id, no: game.no, ...r }); if (r.done) finish();
}, kisiye = (p, m) => { bosalt(); for (const [ws, q] of players) if (q === p) send(ws, m); };
function yetBagla() { const Y = game.yet; Y.yayin = olan; Y.soyle = all; Y.ozel = kisiye; }
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const card = p => { const s = game.player(p.pid); return { id: p.id, name: p.name, color: p.color, hat: p.hat, kcal: s.kcal, bites: s.bites }; };
// Oyuna al. Goruntu + ondan sonraki olaylar + su anki duruslar AYNI anda hazirlanir: arada hicbir sey kacmaz, iki kez de gelmez
async function katil(ws, p, eski) {
  const k = kimlik; p.icerde = false; const surer = eski && eski.oyun === kimlik && eski.no >= ilk && eski.no <= game.no; // kopup donen: yalniz kacirdiklari
  if (!surer && (!goruntu || game.no - goruntu.no > 60)) await gorunt(); while (mesgul) await new Promise(f => bosKal.push(f)); if (k !== kimlik || hazirlik || !players.has(ws)) return; if (!goruntu && !surer) { ws.close(); return; }
  bosalt(); const no = surer ? eski.no : goruntu.no, s = game.player(p.pid); s.name = p.name; s.color = p.color;
  const m = { t: 'dunya', v: ISTEMCI, id: p.id, oyun: kimlik, no: game.no, seed: game.seed, kind: game.kind, pace: game.pace, turler: set.turler, harita: set.harita, yenen: surer ? undefined : goruntu.turler, devam: surer || undefined, olaylar: gunluk.slice(no - ilk), poz: game.poses(), eaten: game.world.eaten, total: game.world.total, size: game.size, saat: saat(),
    done: game.done, final: game.done ? game.final.gorunum(oyunda()) : undefined, awards: game.done ? game.awards() : null, g: game.gorev?.gorunum() || null, kalan: game.kalan.gorunum(), cuzdan: game.yet.cuzdanOku(p), seconds: Math.round(game.seconds), me: s, players: [...players.values()].map(card) };
  ws.send(dunyaYaz(m, surer ? null : goruntu.z)); p.icerde = true; game.final.son = ''; /* finalde kisi sayisi degisti: durum yeniden gitsin */ p.gor = new Map(); p.fiz = new Set(); p.can = new Set(); game.nufus.saat = saat; ws.send(game.nufus.tam()); send(ws, game.nufus.kaosIleti());
}
// Buyuk lokma parca parca islenir (12 ms'de bir ag iletilerine sira gelir); bitene dek dunyaya dokunan iletiler sirada bekler, oyuncu hareketleri akar
let mesgul = false, sirada = [], bosKal = [];
function lokma(G, bitti) {
  const t = performance.now(); let r; do { r = G.next(); if (!r.done && performance.now() - t > 12) { mesgul = true; setImmediate(lokma, G, bitti); return; } } while (!r.done);
  mesgul = false; bitti(r.value); const L = sirada, K = bosKal; sirada = []; bosKal = []; for (const f of K) f(); for (const [ws, raw] of L) if (ws.readyState === 1) ws.emit('message', raw, false);
}
let hazirBekle = []; const bekle = o => { for (const ws of players.keys()) send(ws, { t: 'pisiyor', oran: o }); };
const hatlar = new Set(); // acik baglantilar
// Yeni baglanti. ws: 'ws' kutuphanesinin soketi ya da ayni yuzu tasiyan bir sey (tarayicida kurulan oyunda oda-soket.js)
export function baglan(ws) {
  let p = null; hatlar.add(ws);
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('message', (raw, ikili) => {
    if (ikili) { const m = p && durumOku(raw); if (m) { p.pos = m.p; p.st = [p.id, ...m.p, m.y, m.x, m.k, m.a]; p.ver = ++surum; } return; }
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return; if (mesgul && m.t !== 'st' && m.t !== 'yaz') { sirada.push([ws, raw]); return; }
    if (!p) {
      if (m.t !== 'gir') return;
      // Sekmesi eski kalan oyuncu: yeni sekilleri bilmez, sayfayi yenilemesi gerekir
      if (m.v !== ISTEMCI) { const tell = () => send(ws, { t: 'bekle', by: 'Oyun güncellendi, sayfayı yenile (F5). Sunucu' }); tell(); const i = setInterval(tell, 4000); ws.on('close', () => clearInterval(i)); return; }
      if (!game || hazirlik) { send(ws, { t: 'pisiyor', oran: hazirlik?.oran || 0, is: hazirlik?.is }); hazirBekle.push([ws, raw]); return; }
      if (players.size >= MAX_PLAYERS && ![...players.values()].some(q => q.pid === 'p' + clean(m.pid, 40))) { send(ws, { t: 'dolu' }); ws.close(); return; }
      const pid = 'p' + (clean(m.pid, 40) || 'misafir' + nextId);
      for (const [old, q] of players) if (q.pid === pid) { send(old, { t: 'baska' }); players.delete(old); old.close(); all({ t: 'cikti', id: q.id }); }
      p = { id: nextId = nextId % 65535 + 1, pid, name: clean(m.name, 16) || 'Misafir', color: (m.color >>> 0) % 8, hat: (m.hat >>> 0) % 5, pos: [0, 0, 0], st: null, ver: 0, last: 0, chat: 0, icerde: false, gor: new Map(), fiz: new Set() };
      players.set(ws, p); const s = game.player(pid); s.name = p.name; s.color = p.color; all({ t: 'geldi', p: card(p) }); bosalt();
      katil(ws, p, m.oyun ? { oyun: m.oyun, no: m.no | 0 } : null);
      console.log(`+ ${p.name} katıldı (${players.size} oyuncu)`);
      return;
    }
    if (!p.icerde && m.t !== 'yaz' || hazirlik) return;
    switch (m.t) {
      case 'st':
        if (Array.isArray(m.p) && m.p.length === 3 && m.p.every(Number.isFinite)) { p.pos = m.p; p.st = [p.id, ...m.p, +m.y || 0, +m.x || 0, m.k & 255, m.a & 255]; p.ver = ++surum; }
        break;
      case 'test': if (DENEME) m.dogur ? dogur(m.dogur) : game.test(m); break; // sadece deneme sunucusunda
      case 'ye': {
        lokma(game.biteParca(p, m, Date.now(), players.size), r => { olan(r, p); if (r.no) send(ws, { t: 'yok', no: r.no }); });
        break;
      }
      case 'yet': game.yet.gelen(p, m, [...players.values()]); break;
      case 'al': dirty = true; game.yet.al(p, m, [...players.values()]); break;
      case 'guc': { const up = game.upgrade(p.pid, m.k, m.d > 0 ? 1 : -1); if (up) { dirty = true; send(ws, { t: 'guc', up }); } break; }
      case 'ufle': p.ufler = !!m.b; break;
      case 'yaz': {
        const s = clean(m.s, 90), now = Date.now();
        if (s && now - p.chat > 400) { p.chat = now; all({ t: 'yaz', id: p.id, s }); }
        break;
      }
      case 'yeni':
        if (!Object.hasOwn(PACES, m.pace)) break;
        all({ t: 'bekle', by: p.name }); bosalt(); hazirlik = { oran: 0, is: 'Yeni pasta fırında' }; for (const q of players.values()) q.icerde = false;
        setTimeout(async () => { // mesaj gitsin, sonra dunyayi kur
          await isteniyor; await ac({ pace: m.pace }); for (const [w, q] of players) { q.last = 0; katil(w, q); } girsin();
          console.log(`* ${p.name} yeni oyun başlattı (${PACES[m.pace].name})`);
        }, 60);
        break;
    }
  });
  ws.on('close', () => {
    hatlar.delete(ws); if (!p || !players.delete(ws)) return;
    all({ t: 'cikti', id: p.id });
    console.log(`- ${p.name} ayrıldı (${players.size} oyuncu)`);
  });
}
const girsin = () => { const L = hazirBekle; hazirBekle = []; for (const [ws, raw] of L) if (ws.readyState === 1) ws.emit('message', raw, false); };

// --- Dongu ----------------------------------------------------------------
// Fizik saniyede 30 adim, duruslar saniyede 15 gonderilir
let tick = 0, carp = [];
function finish() { if (game.final.basla()) { all(game.final.gorunum(oyunda())); dirty = true; } } // final baslar; oduller mum sonunce
const oyunda = () => [...players.values()].filter(p => p.icerde);
setInterval(() => { if (!calis() || !game.done) return; if (game.final.as !== 'bitti') dirty = true; /* gecen sure de kayda girsin */ const r = game.final.tik(.1, oyunda()); if (!r) return; all(r.bitti ? { t: 'bitti', awards: game.awards(), seconds: Math.round(game.seconds) } : r.ileti); }, 100);
const acik = () => game && !hazirlik && players.size, calis = () => acik() && !mesgul; // calis: dunyaya dokunan isler, yarim kalmis lokmayi bekler
setInterval(() => {
  if (!calis() || game.done) return;
  const f = game.tick(); tick++;
  if (f) { dirty = true; for (const q of players.values()) if (q.icerde) for (const o of f.p) q.fiz.add(o[0]); carp.push(...f.h); }
  if (tick % 36 === 0) for (const a of game.collapse()) { olay(a.e); all({ t: 'ada', no: game.no, ...a }); if (game.done) finish(); }
}, 33);
// Hareketler: 20 Hz, kisiye ozel. Yalniz degisen ve gorunebilecek seyler; hatti tikanan oyuncu en son hali sonra alir
const YOL = 128 << 10, OLU = 48 << 20; let sayac = 0;
setInterval(() => {
  if (!acik()) return; bosalt(); sayac++; const ms = Math.round(saat() * 1000), W = game.world, S = game.size, fizik = sayac % 4 !== 3; const carpma = carp; carp = [];
  for (const [ws, p] of players) {
    if (!p.icerde || ws.readyState !== 1) continue; if (ws.bufferedAmount > YOL) { if (ws.bufferedAmount > OLU) ws.terminate(); continue; } const oy = [], ne = [];
    for (const q of players.values()) if (q !== p && q.st && p.gor.get(q.id) !== q.ver) { const d = mesafe(q.pos[0], q.pos[2], p.pos[0], p.pos[2]); if (d > 90 * S + 60 && (sayac + q.id) % 5) continue; p.gor.set(q.id, q.ver); oy.push(q.st); }
    if (fizik && p.fiz.size) for (const id of p.fiz) {
      const o = W.objects[id]; if (!o || o.gone) { p.fiz.delete(id); continue; } const big = Math.max(o.ax, o.ay, o.az), d = Math.hypot(sarf(o.wx - p.pos[0]), o.wy - p.pos[1], sarf(o.wz - p.pos[2])) - big; if (big < d * .004 && (sayac + id) % 20) continue; // bir iki pikselden kucuk: saniyede bir yeter
      p.fiz.delete(id); ne.push(poseOf(o)); if (ne.length >= 400) break;
    }
    const ca = carpma.filter(h => mesafe(h[0], h[2], p.pos[0], p.pos[2]) < 40 * S + 80); if (oy.length || ne.length || ca.length || sayac % 20 === 0) ws.send(hareketYaz(ms, oy, ne, ca));
  }
}, 50);
setInterval(() => { if (calis()) game.yet.tik([...players.values()].filter(p => p.icerde)); }, 50);
// Nufus: saniyede 10 kez. Yakindaki degisimler hemen, uzaktakiler birikip gider (yarim - iki saniyede bir; dev oyuncuda insan ve hayvan daha seyrek: karinca kadar gorunurler)
let nsay = 0; setInterval(() => {
  if (!calis() || game.done) return; const L = []; for (const p of players.values()) if (p.icerde) L.push(p); game.nufus.saat = saat; const t0 = performance.now(); game.nufus.tik(.1, L, saat()); globalThis.NUFUSOLC?.push(performance.now() - t0); const { iletiler, degisen } = game.nufus.al(); nsay++; for (const m of iletiler) { dirty = true; all(m); } const S = game.size; bosalt();
  for (const [ws, p] of players) {
    if (!p.icerde || ws.readyState !== 1) continue; for (const c of degisen) p.can.add(c); if (!p.can.size || ws.bufferedAmount > YOL) continue; const D = []; for (const c of p.can) { const d = mesafe(c.x, c.z, p.pos[0], p.pos[2]); const dev = S > 8 && c.T.canli; if (c.yok || d < (dev ? 110 : 40 + 9 * S) || (nsay + c.id) % (d < (dev ? 330 : 130 + 20 * S) ? dev ? 10 : 5 : dev ? 40 : 20) === 0) { D.push(c); p.can.delete(c); if (D.length >= 300) break; } } if (D.length) ws.send(degisimYaz(D));
  }
}, 100);
// Gorevler: saniyede 4 kez. Oyuncunun gizli kimligi (pid) disari cikmaz
setInterval(() => {
  const G = calis() && game.gorev; if (!G) return; const L = [...players.values()].filter(p => p.icerde); G.tik(.25, L);
  for (const { pid, ...m } of G.al()) { dirty = true; all(pid ? { ...m, kim: L.find(p => p.pid === pid)?.id } : m); }
}, 250);
setInterval(() => { const m = calis() && game.kalan.yeni(); if (m) all(m); }, 2000); // ne kaldi: yalniz degistiyse
setInterval(() => { if (acik() && !game.done) { game.seconds++; dirty = true; } }, 1000);
setInterval(() => { for (const ws of hatlar) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);

// Isinma: turlerin ilk lokma hesaplari oyuncular yemeden, bos anlarda yapilir (fizik.js isit)
function isin(G = isit(game.world)) { if (hazirlik || mesgul) { setTimeout(isin, 50, G); return; } const t = performance.now(); let r; do r = G.next(); while (!r.done && performance.now() - t < 8); if (!r.done) setTimeout(isin, players.size ? 12 : 1, G); }
