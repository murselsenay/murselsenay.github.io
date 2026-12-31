import { FinalGor } from './final.js';
import { Gosterge } from './gosterge.js';
import { Canli } from './canli.js';
import { World, adopt, SPAWN, PLATE_Y, BANDS, sarf, sark } from '../shared/world.js';
import { TURLER } from '../shared/canlilar.js';
import { OY, sar } from '../shared/zemin.js';
import { dunyaOku, hareketOku, durumYaz } from '../shared/tel.js';
import { Ara, saatAl, saat } from './ara.js';
import { TOOLS, PACES, UPGRADES, FLAVORS, EYE, biteRadius, biteTime, reachOf, speedOf, jumpOf, sizeFor, pointsAt, spent, freshUpgrades } from '../shared/rules.js';
import { Stage } from './scene.js';
import { Avatar, FirstPerson, COLORS, HATS, thumbs, SEND, STAB, TEAR, POP, MOUTH } from './hero.js';
import { sfx, wake, mute, musicVol, ortam } from './sound.js';
import { Defter } from './defter.js';
import { boyaIste } from './boya.js';
import { YetenekOyun } from './yetenek.js';
import { Dukkan } from './dukkan.js';
import { nisan, kureR, ufukEgimi, BOY } from './kuregor.js';
import { Harita3b } from './harita3b.js';
import { durumAl, baglan, girisEkrani } from './yol.js';

const SURUM = 7; // server.js'teki ISTEMCI ile ayni olmali; degisince acik sekmeler kendini yeniler

const $ = id => document.getElementById(id), { min, max, abs, sin, cos, hypot, PI } = Math;
const hex = c => '#' + c.toString(16).padStart(6, '0');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const short = n => n < 1e4 ? String(Math.round(n)) : n < 1e6 ? (n / 1e3).toFixed(n < 1e5 ? 1 : 0).replace('.', ',') + ' bin' : (n / 1e6).toFixed(n < 1e7 ? 2 : 1).replace('.', ',') + ' mn';
const times = s => (s < 10 ? s.toFixed(2).replace(/0$/, '') : s.toFixed(0)).replace('.', ',') + '×';
const prefs = Object.assign({ name: '', color: Math.floor(Math.random() * 8), hat: 0, sens: 1, fov: 74, inv: false, snd: true, sars: .35, muz: .5, gfx: 'orta', pid: '' }, (() => { try { return JSON.parse(localStorage.pasta || '{}'); } catch { return {}; } })());
if (!prefs.pid) prefs.pid = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
const keep = () => { try { localStorage.pasta = JSON.stringify(prefs); } catch {} };

let stage;
const crew = new Worker(new URL('./isci.js', import.meta.url), { type: 'module' }); // sahneden once: sahne kurulurken isci de acilsin
try { stage = new Stage($('c')); } catch (e) { document.querySelector('.lead').textContent = 'Tarayıcın WebGL açamadı. Chrome veya Edge’de donanım hızlandırmayı açıp tekrar dene.'; $('form').hidden = true; throw e; }
let world = null, ws = null, myId = 0, pace = 'normal', up = freshUpgrades(), tool = 0, mode = 'menu', finished = false, touched = false;
let size = 1, vis = 1, seen = [];
const pos = SPAWN.slice(0, 3), vel = [0, 0, 0]; let yaw = SPAWN[3], pitch = -.3, eyeY = 1.55, ground = true;
const keys = new Set(), players = new Map(); let hero = null, mouseDown = false, locked = false, noLock = false;
let act = null, target = null, cool = 0, me = null, puan = 0; // puan: gorevlerden kazanilan
const puanlar = () => pointsAt(size) + puan - spent(up);

// --- Giris ekrani -----------------------------------------------------
$('name').value = prefs.name;
COLORS.forEach((c, i) => { const b = el('button', 'sw'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', 'Renk ' + (i + 1)); b.onclick = () => { prefs.color = i; pick(); }; $('colors').append(b); });
HATS.forEach((h, i) => { const b = el('button', 'pill', h); b.type = 'button'; b.onclick = () => { prefs.hat = i; pick(); }; $('hats').append(b); });
function pick() { [...$('colors').children].forEach((b, i) => b.setAttribute('aria-pressed', i === prefs.color)); [...$('hats').children].forEach((b, i) => b.setAttribute('aria-pressed', i === prefs.hat)); }
pick();
girisEkrani().catch(() => {});
$('form').onsubmit = e => { e.preventDefault(); prefs.name = $('name').value.trim().slice(0, 16); if (!prefs.name) return; keep(); wake(); mute(!prefs.snd); show('load'); connect(); };
$('name').focus();
function show(id) { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; }

// --- Dunya ------------------------------------------------------------
const bar = p => { $('loadbar').style.width = Math.round(p * 100) + '%'; };
// Oyma ve ag orme iscide (isci.js). events: isciye yollanip cevabi beklenen lokmalar
const jobs = new Map(), events = new Map(); let jobNo = 0, eventNo = 0;
// Isci bir olayi isleyemedi: ekran sunucudan ayrildi. Sessizce surmek yerine butun durumu yeniden al
function esle() { oyun = null; touched = true; if (ws?.readyState === 1) ws.close(); }
const ask = m => new Promise((ok, no) => { jobs.set(++jobNo, [ok, no]); crew.postMessage({ ...m, no: jobNo }); });
crew.onerror = () => { $('loadt').textContent = 'Tarayıcın oyunu açamadı. Chrome veya Edge’in güncel sürümüyle dene.'; };
crew.onmessage = async ({ data: m }) => {
  switch (m.t) {
    case 'ilerle': bar(m.p); if (m.s) $('loadt').textContent = m.s; break;
    case 'temel': world = new World(m.seed, m.kind, { ...m, ekran: true }); stage.begin(world); break;
    case 'tur': adopt(m.id, m.izgara); stage.addType(m); break;
    case 'ag': for (const q of m.list) stage.put(q); break;
    case 'parca': parcaGeldi(m); break;
    case 'ongoru': onParca(m); break;
    case 'karolar': for (const [e, d] of m.list) world.terrain.karoKoy(e, d); break;
    case 'zeminince': world.terrain.inceYaz(m.fine); break;
    case 'dogan': for (const e of m.list) dogdu(world.dogur(e).born); break;
    case 'gitti': for (const id of m.ids) { const o = world.objects[id]; if (o) { stage.dropObject(o); world.remove(o); } else world.objects[id] = { id, gone: true, keys: [] }; } break;
    case 'nesneler': for (const g of m.list) world.setGrid(g); break;
    case 'sade': stage.sade(m); break;
    case 'oldu': carved(m); break;
    case 'kuruldu': canliKur(); sahne = isin(); jobs.get(m.no)?.[0](); break;
    case 'oynadi': jobs.get(m.no)?.[0](); break;
    case 'hata': console.error('isci:', m.s); jobs.get(m.no)?.[1](new Error(m.s)); if (m.bozuk) esle(); break;
  }
};
// Canli arac nesneye donustu: bundan sonra siradan bir dunya nesnesi
function dogdu(L) { for (const o of L) { const e = stage.early.get(o.id); if (e) { stage.early.delete(o.id); world.pose(o, e.x, e.y, e.z, e.q); } stage.herd.add(o); o.ani = true; } }
const bekleMs = ms => new Promise(r => setTimeout(r, ms));
const build = async m => { bar(0); events.clear(); pending = null; kurulu = m; boyaIste(m.turler.map(t => t[0])); await ask({ t: 'kur', seed: m.seed, kind: m.kind, turler: m.turler, harita: m.harita }); };
// El ve alet resimleri de lobideyken: programlari sahneninkilerle birlikte derlenir
// Gosterge parcalarinin ilk cizimi tarayiciya yeni boyama programi derletir (0,1-0,4 sn donma, ilk lokmada goruluyordu): hepsi yukleme ekraninda, gorunmez hâlde bir kez boyanir
function prova() {
  const L = ['olay', 'takip', 'yol', 'yetsarj', 'kap', 'bolge', 'kaos'].map($).filter(e => e.hidden), en = [['nextbar', 37], ['olaybar', 50]].map(([k, v]) => { const e = $(k), w = e.style.width; e.style.width = v + '%'; return [e, w]; }), t = el('div', 'toast', 'Pasta'), g = $('gain'), d = $('dot');
  for (const e of L) e.hidden = false; $('toasts').append(t); g.replaceChildren(el('span', '', 'Pasta'), el('b', '', '+12 kalori')); g.classList.add('on'); d.classList.add('on'); $('hint').textContent = 'Pasta'; $('hint').classList.add('on'); document.body.classList.add('prova');
  return () => { document.body.classList.remove('prova'); for (const e of L) e.hidden = true; for (const [e, w] of en) e.style.width = w; t.remove(); g.classList.remove('on'); g.replaceChildren(); d.classList.remove('on'); $('hint').classList.remove('on'); $('hint').textContent = ''; };
}
let ilkEl = null; async function isin() { const topla = document.body.classList.contains('menu') && !hero ? prova() : null; if (!hero) ilkEl ||= new FirstPerson(stage.camera, COLORS[prefs.color], prefs.color); const kucuk = icons.length ? null : thumbs(stage); await stage.finish(e => canliTick(.001, 1, e)); topla?.(); if (ilkEl) ilkEl.root.visible = false; if (kucuk) icons = await kucuk; }
let sahne = null, pending = null, kurulu = null, oyun = null, sonNo = 0; // kurulu: yuklu harita {seed, kind, turler, harita}; oyun, sonNo: kopunca kaldigi yerden surmek icin
// Sunucu ilk kez modelleri pisiriyorsa bekle ve ilerlemeyi goster
async function durum() { for (;;) { let d = null; try { d = await durumAl(); } catch {} if (d?.harita) return d; if (d?.hazirlik) { bar(d.hazirlik.oran); $('loadt').textContent = d.hazirlik.is || 'Hazırlanıyor'; } await bekleMs(500); } }
let ready = durum().then(build); ready.catch(e => { console.error(e); $('loadt').textContent = 'Dünya yüklenemedi, sayfayı yenile (F5)'; });
const ayniMi = (a, b) => a.seed === b.seed && a.kind === b.kind && a.harita === b.harita && String(a.turler) === String(b.turler);
function poz(L) { for (const [id, x, y, z, ...q] of L) { const o = world.objects[id]; if (o && !o.gone) { o.free = true; o.root = false; world.pose(o, x, y, z, q); stage.place(o); } } }
async function setWorld(m, ham) {
  await ready; oyun = null; if (touched || !ayniMi(kurulu, m)) { show('load'); $('loadt').textContent = 'Yeni pasta fırında'; await build(m); } touched = m.no > 0 || m.poz.length > 0;
  if (m.no) { show('load'); $('loadt').textContent = 'Yenenler çıkarılıyor'; await ask({ t: 'yukle', ham: ham.buffer, olaylar: m.olaylar, yenen: m.yenen, goz: [SPAWN[0], SPAWN[2]], cap: 45 + 14 * m.size }); } await sahne; while (stage.work(30)) await bekleMs(0);
  poz(m.poz); world.eaten = m.eaten; world.total = m.total; drawMap();
}

// --- Ag ---------------------------------------------------------------
let backlog = null, dead = false, giris = 0; const geri = new Map(); // geri: yuklenirken gelen son duruslar
function connect() {
  ws = baglan();
  const w = ws; w.binaryType = 'arraybuffer';
  w.onopen = () => w.send(JSON.stringify({ t: 'gir', v: SURUM, pid: prefs.pid, name: prefs.name, color: prefs.color, hat: prefs.hat, ...(oyun ? { oyun, no: sonNo } : {}) }));
  w.onmessage = e => {
    if (w !== ws) return; if (typeof e.data !== 'string') { const b = new Uint8Array(e.data); if (b[0] === 1) { const { m, ek } = dunyaOku(b); m.ham = ek; on(m); } else if (b[0] === 2) hareket(hareketOku(b)); else canliAl(b); return; }
    const q = JSON.parse(e.data); for (const m of Array.isArray(q) ? q : [q]) if (backlog) backlog.push(m); else on(m);
  };
  ws.onclose = e => { if (dead) return; if (e?.son) { dead = true; document.exitPointerLock?.(); show('load'); $('loadt').textContent = e.reason; return; } if (mode !== 'menu' || !e?.reason) toast('Bağlantı koptu', 'Yeniden bağlanıyorum…'); if (mode === 'menu') { show('load'); $('loadt').textContent = e?.reason || 'Sunucu aranıyor'; } setTimeout(connect, 1500); };
}
const tx = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
// Ikili hareket paketi: oyuncular (ara.js'te yumusatilir), devrilen nesneler, carpmalar
function hareket(h) {
  saatAl(h.ms); for (const [id, ...s] of h.oy) if (id !== myId) players.get(id)?.ara.ekle(h.ms, s);
  if (backlog) { for (const p of h.ne) geri.set(p[0], p); return; } if (world) moved({ p: h.ne, h: h.ca });
}
// Oyundaki yerini bozmadan devam: yalniz kacirilan olaylar islenir
function devam(m) {
  myId = m.id; me = m.me; up = m.me.up; for (const k in UPGRADES) up[k] ||= 0; for (const p of players.values()) p.av?.dispose(); players.clear(); for (const p of m.players) join(p);
  for (const e of m.olaylar) send(e, { e }, false, false); sonNo = m.no; oyun = m.oyun; poz(m.poz); world.eaten = m.eaten; world.total = m.total; grow(m.size); puan = m.g?.pu || 0; defter.al(m.g); gosterge.al(m.kalan); act = null; hero.cancel(); yet.cuzdan(m.cuzdan); hud(); toolbar(); board(); toast('Yeniden bağlandın'); if (mode === 'menu') { show(''); resume(); }
  if (m.done) { if (m.final.as !== 'bitti') finalAl(m.final); else if (final.as !== 'bitti') finale(m.awards, m.seconds); }
}
async function on(m) {
  if (m.no && (m.t === 'isir' || m.t === 'ada' || m.t === 'dogum' || m.t === 'can' || m.t === 'yut')) sonNo = m.no;
  switch (m.t) {
    case 'dolu': dead = true; show('load'); $('loadt').textContent = 'Masa dolu, yer açılınca tekrar dene'; break;
    case 'baska': dead = true; document.exitPointerLock?.(); show('load'); $('loadt').textContent = 'Oyunu başka bir sekmede açtın'; break;
    case 'bekle': toast('Yeni pasta geliyor', m.by + ' oyunu yeniden başlattı'); break;
    case 'pisiyor': bar(m.oran); if (m.is) $('loadt').textContent = m.is; break;
    case 'dunya': { if (!m.devam && canli) canli.eskidi = true; canliBek = [];
      saatAl(m.saat * 1000); if (m.devam) { devam(m); return; } const no = ++giris;
      if (m.v !== SURUM && !sessionStorage.yenilendi) { sessionStorage.yenilendi = 1; location.reload(); return; } delete sessionStorage.yenilendi;
      backlog = []; geri.clear(); myId = m.id; pace = m.pace; up = m.me.up; seen = m.me.flavors.slice(); me = m.me; finished = m.done; for (const k in UPGRADES) up[k] ||= 0;
      for (const p of players.values()) p.av?.dispose(); players.clear(); await (ready = setWorld(m, m.ham)); if (no !== giris) return; oyun = m.oyun; sonNo = m.no;
      for (const p of m.players) join(p);
      stage.clear(0); mode = 'menu'; size = vis = m.size; puan = m.g?.pu || 0; tool = bestTool(); act = null;
      hero?.dispose(); hero = new FirstPerson(stage.camera, COLORS[prefs.color], prefs.color); hero.sars = prefs.sars; ilkEl?.dispose(); ilkEl = null; spawn(); yet.sahne(); yet.cuzdan(m.cuzdan); defter.sahne(stage.scene); defter.al(m.g); gosterge.sifirla(); gosterge.al(m.kalan); hud(); toolbar(); board();
      document.body.classList.remove('menu', 'end'); mode = 'play'; const b = backlog; backlog = null; for (const x of b) on(x); if (geri.size) moved({ p: [...geri.values()], h: [] }); geri.clear();
      final.kapat(); defter.grup.visible = true; if (m.done) { if (m.final.as === 'bitti') finale(m.awards, m.seconds, true); else finalAl(m.final); } else { show(''); resume(); if (size < 1.05) toast('Normal boyuna dönmek için ye!', 'Baktığın her şey pasta. Sol tuşa basılı tut'); }
      break;
    }
    case 'geldi': if (m.p.id !== myId) { join(m.p); toast(m.p.name + ' pastaya katıldı'); sfx.pop(); board(); } break;
    case 'cikti': { const p = players.get(m.id); if (p) { p.av?.dispose(); players.delete(m.id); say(p.name + ' ayrıldı'); board(); } break; }
    case 'isir': eaten(m); break;
    case 'yut': yutuldu(m); break;
    case 'yet': yet.gelen(m); break;
    case 'cuzdan': yet.cuzdan(m); dukkan.ciz(); break;
    case 'alindi': dukkan.alindi(m); break;
    case 'isin': pos[0] = m.p[0]; pos[1] = m.p[1] + .05; pos[2] = m.p[2]; vel.fill(0); eyeY = pos[1] + EYE * vis; sfx.firla(size); break;
    case 'kaos': canliAl(m); gosterge.kaos(m.s); break;
    case 'kalan': gosterge.al(m); break;
    case 'ada': collapsed(m); break;
    case 'dogum': send(m.e, m, false, false); break;
    case 'yok': if (act) { hero.cancel(); act = null; cool = .15; } break;
    case 'guc': up = m.up; dukkan.ciz(); hud(); sfx.pop(); break;
    case 'yaz': { const p = players.get(m.id); if (p) { say(m.s, p.name, COLORS[p.color]); sfx.pop(); } break; }
    case 'gorev': puan = m.g.pu; defter.al(m.g); hud(); break;
    case 'odul': odul(m); break;
    case 'olay': sfx.olay(); break;
    case 'final': finalAl(m); break;
    case 'bitti': finale(m.awards, m.seconds); break;
  }
}
function join(p) { p.ara = new Ara(); if (p.id !== myId) { p.av = new Avatar(p); stage.scene.add(p.av.root); } players.set(p.id, p); }

const uzak = (x, y, z) => hypot(sarf(x - pos[0]), y - pos[1], sarf(z - pos[2])); // oyuncuya uzaklik
// Alti kesilip devrilenler
function moved(m) {
  for (const p of m.p) stage.move(p);
  for (const [x, y, z, v, id] of m.h.slice(0, 6)) {
    const o = world.objects[id]; if (!o || o.gone) continue; const r = min(8, max(.18, Math.cbrt(max(.001, o.left)) * .8)), far = uzak(x, y, z) / vis; if (r < vis * .06) continue;
    stage.thud([x, y, z], r * min(1.3, .5 + v / 10), v); const k = min(1, r / vis * v / 6) / (1 + far * .25); if (k > .02) sfx.thud(min(1, k * 1.5), r / vis); if (k > .25) stage.shake(k * .3);
  }
}
// Olay isciye gider; oyulmus izgaralar ve aglar birkac kare sonra 'oldu' ile doner (carved)
function send(e, m, mine, piece) {
  if (e.k === 'can') return; // izgaralar degismez, toplamlar iletiyle gelir
  const id = ++eventNo, base = new Map(), stamp = (from, to) => { const o = world.objects[from]; if (o) base.set(to, { x: o.x, y: o.y, z: o.z, q: o.q.slice(), free: o.free }); }; for (const c of e.cut || []) if (base.has(c[0])) base.set(c[1], base.get(c[0])); else stamp(c[0], c[1]);
  events.set(id, { m, mine, base, act: mine ? act : null }); crew.postMessage({ t: 'olay', e, id, mine, piece }); touched = true;
}
function collapsed(m) { world.eaten = m.eaten; size = m.size; hud(); send(m.e, m, false, false); }
// Kendi lokman catal kopardigi anda gorunur: sonuc hazir olsa da goruntu o ana kadar bekler
const flush = () => { const f = pending; pending = null; f?.(); };
let onNo = 0; const kir = (m, top) => { const b = m.b, fl = FLAVORS[m.flavor]; return [hex(fl[1]), hex(fl[1]), hex(fl[2]), hex(top ?? (b.c[1] > world.origHeight(b.c[0], b.c[2]) - 1.6 ? 0x7fbf4d : fl[2]))]; };
const odulGoster = (m, cols) => { const b = m.b, g = $('gain'); stage.burst(b.c, b.r * .8, cols, 24); g.replaceChildren(el('span', '', FLAVORS[m.flavor][0]), el('b', '', `+${short(m.kcal)} kalori`)); g.classList.remove('on'); void g.offsetWidth; g.classList.add('on'); sfx.tear(size); if (m.felled) sfx.crack(); };
// Ongoru: parca sunucudan once hazir. Yanit ve oyuk en gec parca cekilirken yetisir (hero.oyuk); sunucu 'yok' derse alet bos doner
function onParca(r) {
  if (!act || act.on !== r.no || hero.got || hero.t >= TEAR || !r.piece) return; const cols = kir(r, r.top); hero.serve(stage.morsel(r.piece), r.b, cols); act.dust = () => stage.burst(r.b.c, r.b.r * .5, cols, 4);
}
// Kendi lokmanin parcasi, oyugun aglarindan once gelir: alet kopma aninda beklemez. Oyuk en gec parca cekilirken yetisir (hero.oyuk)
function parcaGeldi(r) {
  const w = events.get(r.id); if (!w) return; const { m } = w, b = m.b; if (!w.act || w.act !== act || m.catalda || !hero.got && hero.t >= TEAR) return;
  const cols = kir(m, r.top); w.verildi = true; flush(); if (!hero.got) hero.serve(stage.morsel(r.piece), b, cols); hero.oyuk = false; act.pop = () => odulGoster(m, cols); act.dust = () => stage.burst(b.c, b.r * .5, cols, 4);
}
function carved(r) {
  const w = events.get(r.id); if (!w) { for (const q of r.list) stage.put(q); return; } events.delete(r.id); const { m, mine, base } = w, b = m.b;
  for (const q of r.patch.objs) { const e = stage.early.get(q.id); if (e) { base.set(q.id, e); stage.early.delete(q.id); } }
  if (mine) { flush(); if (w.act && w.act === act) hero.oyuk = true; } const res = world.patch(r.patch, base); if (r.patch.dogum) { dogdu(res.born); return; } const show = () => { for (const o of res.gone) stage.dropObject(o); for (const q of r.list) stage.put(q, mine); if (r.patch.box) { const [a, , c, d, , f] = r.patch.box, h = world.half; stage.lawn.trim(a - h - 1, c - h - 1, d - h + 1, f - h + 1); } };
  if (r.patch.box) { const [a, , c, d, , f] = r.patch.box; mapBox(a, c, d, f); }
  if (!b || b.k) { show(); if (m.e?.id) sfx.thud(.5, 1); return; }
  if (w.verildi) { if (w.act === act && hero.t < TEAR) pending = show; else show(); return; }
  const p = players.get(m.by), far = uzak(...b.c) / vis, fl = FLAVORS[m.flavor], top = r.top ?? (b.c[1] > world.origHeight(b.c[0], b.c[2]) - 1.6 ? 0x7fbf4d : fl[2]), cutout = stage.morsel(r.piece);
  if (b.z) { yet.oyuldu(r, m, show, cutout); return; }
  const cols = [hex(fl[1]), hex(fl[1]), hex(fl[2]), hex(top)];
  // Oyuk, parca yerinde dururken gorunur (dikis izi disinda bir sey degismez); kopma ani ve odulu POP'ta gelir
  const pop = () => {
    stage.burst(b.c, b.r * (mine ? .8 : 1), cols, mine ? 24 : 12);
    if (!mine) { if (far < 14) sfx.tear(size, .4 / (1 + far * .3)); if (m.felled && far < 20) sfx.crack(); return; }
    const g = $('gain'); g.replaceChildren(el('span', '', fl[0]), el('b', '', `+${short(m.kcal)} kalori`)); g.classList.remove('on'); void g.offsetWidth; g.classList.add('on'); sfx.tear(size); if (m.felled) sfx.crack();
  };
  if (!mine) { show(); if (p?.av && !m.catalda) p.av.bite(cutout); else cutout?.geo.dispose(); if (far < 40) pop(); return; }
  if (m.catalda && w.act && w.act === act && hero.t < TEAR) { cutout?.geo.dispose(); pending = show; return; } // catalda biri var
  if (w.act && w.act === act && hero.t < TEAR) { hero.serve(cutout, b, cols); pending = show; act.pop = pop; act.dust = () => stage.burst(b.c, b.r * .5, cols, 4); return; }
  cutout?.geo.dispose(); show(); pop(); if (w.act && w.act === act) hero.cancel();
}
// Butun yutulan nesneler (ayak alti, hortum, zipkin): kendileri ucar, isci yalniz kaldirir
function yutuldu(m) { const p = players.get(m.by); yet.yut(m); world.eaten = m.eaten; if (m.canli) canliYendi(m, m.by === myId, p, uzak(...(p?.pos || pos)) / vis); if (m.dunya !== false) send(m.b, m, false, false); if (p) p.kcal += m.kcal; grow(m.size); hud(); board(); }
function eaten(m) {
  const b = m.b, mine = m.by === myId, p = players.get(m.by), far = uzak(...b.c) / vis; world.eaten = m.eaten; if (m.canli) canliYendi(m, mine, p, far); if (m.dunya !== false) send(b, m, mine, b.z ? yet.buyuk(b.z) && far < 20 : !m.catalda && (mine || !!p?.av && far < 14));
  if (p) { p.kcal += m.kcal; p.bites++; }
  if (mine) { const f = m.fresh.filter(x => !seen.includes(x)); seen.push(...f); if (f.length) toast('Yeni lezzet: ' + FLAVORS[f[0]][0], `${seen.length} / ${FLAVORS.length} lezzet tattın`); }
  if (mine && m.seri >= 3 && m.seri > (me.seri || 0)) hint(`${m.seri} farklı lezzet üst üste`, 1.2); if (mine) me.seri = m.seri;
  grow(m.size); hud(); board();
}
function grow(s) {
  const before = size, n = pointsAt(size); size = s;
  TOOLS.forEach((t, i) => { if (before < t.at && size >= t.at) { toast('Yeni alet: ' + t.name, t.hint); sfx.chime(i); if (tool === i - 1) setTool(i); toolbar(); } });
  if (pointsAt(size) > n && size < world.max * .98) { sfx.chime(5); if (spent(up) === 0) toast('Güçlendirme puanı kazandın', 'U ile dükkânı aç ve harca'); }
}
// Gorev, kiraz, olay ve rozet odulleri
function odul(m) {
  const benim = m.kim == null || m.kim === myId; if (m.k === 'rozet') { if (benim) { (me.rz ||= []).push(m.id); toast('Rozet: ' + m.ad, null, 'odul'); sfx.chime(7); } else { const p = players.get(m.kim); if (p) say(`${p.name} rozet aldı: ${m.ad}`); } grow(m.size); hud(); return; }
  const b = m.puan ? '1 güçlendirme puanı kazandınız' : null;
  if (m.k === 'hikaye') { toast('Bölüm tamam: ' + m.ad, b, 'odul'); sfx.win(); } else if (m.k === 'yan') { toast('Görev tamam: ' + m.ad, b || `Puana ${m.kalan} görev kaldı`, 'odul'); sfx.chime(4); }
  else if (m.k === 'kiraz') { toast(`${m.ad} altın kiraz buldu`, `${m.n} / ${m.top}` + (b ? ', ' + b : ''), 'odul'); sfx.kiraz(); } else if (m.k === 'olay') { toast(`${m.ad} başarıldı` + (m.by ? `, kapan: ${m.by}` : ''), b, 'odul'); sfx.win(); } else if (m.k === 'kacti') { toast(m.ad + ' kaçtı', 'Birazdan yenisi gelir'); sfx.miss(); }
  if (m.seker && benim) yet.sk += m.seker; grow(m.size); hud();
}

// --- Arayuz -----------------------------------------------------------
function toast(a, b, c) { const t = el('div', 'toast' + (c ? ' ' + c : ''), a); if (b) t.append(el('small', '', b)); $('toasts').append(t); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => t.remove(), 3800); }
function say(s, who, color) { const p = el('p'); if (who) { const b = el('b', '', who + ': '); b.style.color = color; p.append(b); } p.append(s); $('chat').append(p); while ($('chat').children.length > 6) $('chat').firstChild.remove(); setTimeout(() => p.remove(), who ? 12000 : 4500); }
let hintT = 0; function hint(s, t = 1.6) { $('hint').textContent = s; $('hint').classList.add('on'); hintT = t; }
function hud() {
  let k = 0; for (const p of players.values()) k += p.kcal; $('kcal').textContent = short(world.eaten * 350); $('boy').textContent = times(size);
  const next = TOOLS.findIndex(t => size < t.at), a = next > 0 ? TOOLS[next - 1].at : TOOLS.at(-1).at, z = next > 0 ? TOOLS[next].at : world.max;
  $('nextbar').style.width = min(100, max(0, Math.log(size / a) / Math.log(z / a) * 100)) + '%'; $('nexttool').textContent = next > 0 ? `${TOOLS[next].name}, ${times(TOOLS[next].at)}` : 'Bütün aletler açık';
  const r = world.ratio * 100; $('ratio').textContent = `%${r < .1 ? r.toFixed(3) : r.toFixed(1)} yendi`.replace('.', ',');
  const n = puanlar(); $('pts').textContent = n > 0 ? '+' + n : ''; $('upbtn').classList.toggle('has', n > 0);
}
function board() { const L = [...players.values()].sort((a, b) => b.kcal - a.kcal); $('board').replaceChildren(...L.map(p => { const l = el('li', p.id === myId ? 'me' : ''), i = el('i'); i.style.background = COLORS[p.color]; l.append(i, el('span', '', p.name), el('b', '', short(p.kcal))); return l; })); }
const bestTool = () => { let i = 0; TOOLS.forEach((t, k) => { if (size >= t.at) i = k; }); return i; };
function toolbar() {
  const n = bestTool() + 1; $('toolicon').src = icons[tool] || ''; $('toolname').textContent = TOOLS[tool].name; $('toolhint').textContent = n > 1 ? 'Değiştir' : TOOLS[tool].hint; $('toolkey').hidden = n < 2;
  $('tooldots').replaceChildren(...(n > 1 ? TOOLS.slice(0, n).map((_, i) => el('i', i === tool ? 'on' : '')) : [])); hero?.setTool(tool);
}
let icons = [];
const gosterge = new Gosterge({ world: () => world, pos, yenile: () => { if (!$('defter').hidden && defter.tab === 'kalan') defter.ciz(); } });
const defter = new Defter({ kalan: () => gosterge.sayfa(), stage, world: () => world, pos, size: () => size, seen: () => seen, me: () => me, icons: () => icons });
const yet = new YetenekOyun({ stage, tx, hint, toast, players, pos, keys, aim, hero: () => hero, world: () => world, S: () => vis, size: () => size, bak: () => [yaw, egim()], tool: () => tool, up: () => up, pace: () => pace, kac: () => players.size, ben: () => myId, ikon: i => icons[i],
  kazanc: (ad, n) => { const g = $('gain'); g.replaceChildren(el('span', '', ad), el('b', '', `+${short(n)} kalori`)); g.classList.remove('on'); void g.offsetWidth; g.classList.add('on'); }, elBirak: () => { flush(); if (act) { act = null; hero.cancel(); } }, firla: v => { vel[0] = v[0]; vel[1] = v[1]; vel[2] = v[2]; ground = false; }, seker: (n, d) => dukkan.seker(n, d) });
const dukkan = new Dukkan({ tx, yet, players, size: () => size, up: () => up, puanlar, icons: () => icons, ben: () => myId, world: () => world, benAd: () => prefs.name });
function setTool(i) { if (yet.A) return; if (!TOOLS[i]) return; if (size < TOOLS[i].at) { hint(`${TOOLS[i].name} ${times(TOOLS[i].at)} boyda açılır`); return; } tool = i; toolbar(); }
function paceButtons(id) { $(id).replaceChildren(...Object.entries(PACES).map(([k, p]) => { const b = el('button', 'pill', p.name); b.append(el('small', '', p.note)); let sure = finished; b.onclick = () => { if (!sure && !finished) { sure = true; b.firstChild.textContent = 'Emin misin? Tekrar bas'; return; } tx({ t: 'yeni', pace: k }); }; return b; })); }

function open(id) { mode = id; keys.clear(); mouseDown = false; yet.birak(); if (id === 'ups') dukkan.ac(); if (id === 'pause') paceButtons('paces'); if (id === 'defter') defter.ciz(); if (id === 'harita') kureHarita.ac(); show(id); if (document.pointerLockElement) document.exitPointerLock(); }
function resume() { if (finished) return; show(''); mode = 'play'; wake(); if (!noLock) { try { const p = $('c').requestPointerLock({ unadjustedMovement: false }); p?.catch?.(() => {}); } catch { noLock = true; } } }
$('resume').onclick = $('upclose').onclick = $('defkapat').onclick = resume; dukkan.kapat = resume; $('jbtn').onclick = () => open('defter'); $('upbtn').onclick = () => open('ups');
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === $('c'); if (locked) lockFails = -99; if (!locked && mode === 'play' && !$('say').classList.contains('on')) open('pause'); });
// Tarayici kilidi bazen reddeder (uzun yukleme, Esc sonrasi bekleme): tiklayinca tekrar denenir
let lockFails = 0;
document.addEventListener('pointerlockerror', () => { if (++lockFails >= 3) noLock = true; if (mode === 'play') hint(noLock ? 'Fare kilitlenemedi: sağ tuşla sürükleyerek bak' : 'Oynamak için ekrana tıkla', 5); });
$('c').addEventListener('mousedown', e => { if (mode !== 'play') return; if (!locked && !noLock) { resume(); if (e.button === 0) mouseDown = true; return; } if (e.button === 0) { mouseDown = true; if (yet.A?.k === 'spatula') yet.yakala(); } if (e.button === 2 && locked) yet.bas(); });
addEventListener('mouseup', e => { if (e.button === 0) mouseDown = false; if (e.button === 2) yet.birak(); });
addEventListener('contextmenu', e => { if (mode === 'play') e.preventDefault(); });
addEventListener('mousemove', e => { if (mode !== 'play' || !(locked || e.buttons & 6)) return; if (abs(e.movementX) > 400 || abs(e.movementY) > 400) return; look(e.movementX * .0021, e.movementY * .0021); });
function look(x, y) { yaw -= x * prefs.sens; pitch = max(-1.52, min(1.45, pitch - y * prefs.sens * (prefs.inv ? -1 : 1))); }
addEventListener('wheel', e => { if (mode !== 'play') return; const n = bestTool() + 1; setTool((tool + (e.deltaY > 0 ? 1 : n - 1)) % n); }, { passive: true });
addEventListener('keydown', e => {
  if ($('say').classList.contains('on')) { if (e.key === 'Enter' || e.key === 'Escape') { if (e.key === 'Enter' && $('say').value.trim()) tx({ t: 'yaz', s: $('say').value }); $('say').value = ''; $('say').classList.remove('on'); $('say').blur(); if (mode === 'play') resume(); e.preventDefault(); } return; }
  if (mode === 'ups' && (e.code === 'KeyU' || e.code === 'Escape') || mode === 'defter' && ['KeyJ', 'Tab', 'Escape'].includes(e.code) || mode === 'harita' && ['KeyM', 'Escape'].includes(e.code)) { e.preventDefault(); resume(); return; }
  if (mode === 'harita' && e.code === 'Space') { e.preventDefault(); kureHarita.git(pos[0], pos[2]); return; }
  if (mode === 'pause' && e.code === 'Escape') { resume(); return; }
  if (mode !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys.add(e.code);
  if (e.code === 'KeyU') open('ups'); else if (e.code === 'KeyJ' || e.code === 'Tab') open('defter'); else if (e.code === 'KeyM') open('harita'); else if (e.code === 'Escape') { if (!locked) open('pause'); } else if (e.code === 'KeyR') unstick(); else if (e.code === 'KeyF') yet.bas();
  else if (e.code === 'Enter') { keys.clear(); mouseDown = false; $('say').classList.add('on'); setTimeout(() => $('say').focus()); }
  else if (/^Digit\d$/.test(e.code)) setTool((+e.code[5] + 9) % 10); else if (e.code === 'KeyQ') setTool((tool + 1) % (bestTool() + 1));
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyF') yet.birak(); }); addEventListener('blur', () => { keys.clear(); mouseDown = false; yet.birak(); }); addEventListener('resize', () => stage.resize());
// Ayarlar
$('sens').value = prefs.sens; $('fov').value = prefs.fov; $('inv').checked = prefs.inv; $('snd').checked = prefs.snd; $('gfx').value = prefs.gfx; stage.setQuality(prefs.gfx); $('sars').value = prefs.sars; $('muz').value = prefs.muz; musicVol(prefs.muz); stage.sarsinti = prefs.sars;
$('sars').oninput = e => { stage.sarsinti = prefs.sars = +e.target.value; if (hero) hero.sars = prefs.sars; keep(); }; $('muz').oninput = e => { prefs.muz = +e.target.value; musicVol(prefs.muz); keep(); };
$('sens').oninput = e => { prefs.sens = +e.target.value; keep(); }; $('fov').oninput = e => { prefs.fov = +e.target.value; keep(); }; $('inv').onchange = e => { prefs.inv = e.target.checked; keep(); }; $('snd').onchange = e => { prefs.snd = e.target.checked; mute(!prefs.snd); keep(); }; $('gfx').onchange = e => { prefs.gfx = e.target.value; stage.setQuality(prefs.gfx); keep(); };

// --- Harita -----------------------------------------------------------
// Kucuk harita: kare basina 2 m, kendine baglanir. Renk: yuzey, yenen yerde ortaya cikan kat; tabak gorunen yer saydam
const base = document.createElement('canvas'), mg = base.getContext('2d'), RY = [0x7fbf4d, 0x59607a, 0xd8cdb9, 0xa9784a, 0xf0d28c, 0xf0f5fb, 0xcf7a4a, 0xc39a66, 0x3f9ed0, 0x62b23e, 0xa39c98, 0xc9c4bd, 0x8a9c48, 0xc9c4bd, 0xe0c3a0], RI = [0x8a5230, 0xee8a99, 0xefcc52, 0xa01c30]; let M = 0; // RY: Plan.yuzey numarasina gore, RI: yenen yerde gorunen kat
function mapBox(i0, k0, i1, k1) { // hucre numaralari, sarilmamis
  i0 >>= 1; k0 >>= 1; i1 >>= 1; k1 >>= 1; const T = world.terrain, yuz = stage.lawn.yuz.image.data, W = min(M, i1 - i0 + 1), D = min(M, k1 - k0 + 1), im = mg.createImageData(W, D), d = im.data; let e = 0;
  for (let k = 0; k < D; k++) for (let i = 0; i < W; i++, e += 4) {
    const a = sar(2 * (i0 + i) + 1), b = sar(2 * (k0 + k) + 1), n = a + 2 * M * b; let r = RY[yuz[n]] ?? RY[0];
    if (T.karo[(a >> 5) + 48 * (b >> 5)]) { const y = T.ust(a, b) + OY; if (y <= PLATE_Y) continue; const h = world.origHeight(a - M, b - M) - y; if (h >= 2) r = RI[y > BANDS[1][0] ? 0 : y > BANDS[2][0] ? 1 : y > BANDS[3][0] ? 2 : 3]; }
    d[e] = r >> 16; d[e + 1] = r >> 8 & 255; d[e + 2] = r & 255; d[e + 3] = 255;
  }
  for (const x of [0, -M]) for (const z of [0, -M]) { const X = (sar(2 * i0) >> 1) + x, Z = (sar(2 * k0) >> 1) + z; if (X + W > 0 && Z + D > 0) mg.putImageData(im, X, Z); }
}
function drawMap() { M = base.width = base.height = world.half; mapBox(0, 0, 2 * M - 1, 2 * M - 1); }
// Harita oyuncunun cevresini gosterir, buyudukce uzaklasir. Uzaktaki arkadaslar kenarda gorunur
function drawDots() {
  const c = $('map').getContext('2d'), s = 150, h = world.half, r = min(h, 62 * Math.pow(vis, .7)), cx = pos[0], cz = pos[2], k = s / (2 * r), X = v => (sarf(v - cx) + r) * k, Z = v => (sarf(v - cz) + r) * k; c.imageSmoothingEnabled = false; c.clearRect(0, 0, s, s);
  for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) { const X0 = (x * 2 * h - h - cx + r) * k, Z0 = (z * 2 * h - h - cz + r) * k, L = 2 * h * k; if (X0 < s && Z0 < s && X0 + L > 0 && Z0 + L > 0) c.drawImage(base, X0, Z0, L, L); }
  c.fillStyle = 'rgba(70,30,40,.75)'; const alt = max(2.5, r * .012); for (const o of world.objects) if (o && !o.gone && o.rad > alt && o.t !== 'zemin' && abs(sarf(o.wx - cx)) < r && abs(sarf(o.wz - cz)) < r) { const q = max(2.5, min(o.ax, o.az) * k); c.fillRect(X(o.wx) - q / 2, Z(o.wz) - q / 2, q, q); }
  // Harita yuvarlak: disarida kalan, kenarda ona bakan ok olur (en kisa yol: dunya kendine baglanir)
  const dot = (x, z, col, q) => { const a = X(x) - s / 2, b = Z(z) - s / 2, l = hypot(a, b), u = s / 2 - 13; c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); if (l <= u) c.arc(a + s / 2, b + s / 2, q, 0, 7); else if (q < 4) return; else { const m = a / l, n = b / l, x0 = s / 2 + m * u, z0 = s / 2 + n * u, g = q * 1.35; c.moveTo(x0 + m * g * 1.3, z0 + n * g * 1.3); c.lineTo(x0 - m * g * .7 - n * g, z0 - n * g * .7 + m * g); c.lineTo(x0 - m * g * .7 + n * g, z0 - n * g * .7 - m * g); c.closePath(); } c.fill(); c.stroke(); };
  for (const p of players.values()) if (p.av?.pos) dot(p.av.pos[0], p.av.pos[2], COLORS[p.color], 4.5); defter.harita(dot);
  c.save(); c.translate(X(pos[0]), Z(pos[2])); c.rotate(-yaw); c.fillStyle = COLORS[prefs.color]; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -9); c.lineTo(6, 6); c.lineTo(-6, 6); c.closePath(); c.fill(); c.stroke(); c.restore();
}

// Dunya haritasi (M): kure
const kureHarita = new Harita3b({ world: () => world, base: () => base, hedef: () => defter.at && { x: defter.at[0], z: defter.at[2], ad: 'Hedef' },
  oyuncular: () => [...players.values()].map(p => p.id === myId ? { ad: p.name, renk: COLORS[prefs.color], x: pos[0], z: pos[2], yaw, ben: true } : p.av?.pos && { ad: p.name, renk: COLORS[p.color], x: p.av.pos[0], z: p.av.pos[2] }).filter(Boolean) }); kureHarita.isit(stage);

// --- Hareket ----------------------------------------------------------
function spawn() {
  const n = [...players.keys()].indexOf(myId); pos[0] = SPAWN[0] + n % 4 * .95 * vis; pos[2] = SPAWN[2] + (n >> 2) * vis;
  pos[1] = world.floorAt(pos[0], pos[2], size < 3 ? 2 : 75, .2); yaw = SPAWN[3]; pitch = -.3; vel.fill(0); eyeY = pos[1] + EYE * vis;
}
function unstick() {
  for (let i = 0; i < 80; i++) { const a = Math.random() * 6.283, r = vis * (1.5 + i * .14), x = sark(pos[0] + cos(a) * r), z = sark(pos[2] + sin(a) * r), y = world.floorAt(x, z, 75, .4); if (y > pos[1] + vis * .3 || i > 60) { pos[0] = x; pos[1] = y + .02; pos[2] = z; vel.fill(0); hint('Kurtarıldın'); return; } }
}
const RING = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
function blocked(x, z, y, list) { const r = vis * .2, hi = keys.has('KeyC') ? .85 : 1.5; for (const h of [.5, .8, 1.15, hi]) { if (h > hi) continue; for (const [a, b] of RING) if (world.hit(x + a * r, y + h * vis, z + b * r, list)) return true; } return false; }
function floor(x, z, y, list) { const r = vis * .13; let f = PLATE_Y; for (const [a, b] of RING) f = max(f, world.floorAt(x + a * r, z + b * r, y + vis * .46, max(.05, vis * .07), list)); return f; }
let speed = 0, dip = 0, dipV = 0, foot = 0; const floorN = Math.floor;
function walk(dt) {
  const f = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0), s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), l0 = hypot(f, s), l = l0 || 1, play = mode === 'play';
  if (play) look(((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * dt * 1.8, ((keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)) * dt * 1.4);
  const v = play ? speedOf(vis, up) * (keys.has('KeyC') ? .5 : keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1.65 : 1) * yet.yuru() * (hero && hero.t > STAB && hero.t < POP ? .3 : 1) : 0, // alet saplıyken ayak yavaslar
    tx = (-sin(yaw) * f + cos(yaw) * s) / l * v, tz = (-cos(yaw) * f - sin(yaw) * s) / l * v, k = 1 - Math.exp(-dt * (yet.ucus ? .25 : ground ? l0 ? 9 : 15 : 3.2)), sur = yet.surukle(dt);
  if (sur) { pos[0] = sur[0]; pos[1] = sur[1]; pos[2] = sur[2]; vel.fill(0); ground = false; eyeY = pos[1] + EYE * vis; return; }
 
  vel[0] += (tx - vel[0]) * k; vel[2] += (tz - vel[2]) * k; speed = hypot(vel[0], vel[2]) / vis;
  const G = 21 * Math.pow(vis, .72); if (play && keys.has('Space') && ground) { vel[1] = Math.sqrt(2 * G * jumpOf(up) * yet.zipla() * vis); ground = false; }
  const list = world.near(pos[0], pos[2], vis * .5 + hypot(vel[0], vel[2]) * dt), stuck = blocked(pos[0], pos[2], pos[1], list);
  const nx = pos[0] + vel[0] * dt, nz = pos[2] + vel[2] * dt;
  if (stuck || !blocked(nx, pos[2], pos[1], list)) pos[0] = nx; else vel[0] = 0;
  if (stuck || !blocked(pos[0], nz, pos[1], list)) pos[2] = nz; else vel[2] = 0;
  pos[0] = sark(pos[0]); pos[2] = sark(pos[2]); // kenar yok: dunya kendine baglanir
  const fl = floor(pos[0], pos[2], pos[1], list);
  if (ground && fl > pos[1] - vis * .3 && vel[1] <= 0) { pos[1] = fl; vel[1] = 0; }
  else { vel[1] -= G * dt * (vel[1] < 0 ? yet.dus() : 1); pos[1] += vel[1] * dt; ground = false; if (pos[1] <= fl) { const hit = min(1, -vel[1] / (7 * Math.pow(vis, .86))); if (hit > .15) { dipV = hit * 1.5; sfx.step(size, 1 + hit * 2); } pos[1] = fl; vel[1] = 0; ground = true; yet.kondu(hit); } }
  // Inis: dizler bukulur, geri toparlanir. Adim sesi, basin en alcaldigi anda
  dipV -= (dip * 190 + dipV * 20) * dt; dip = max(0, dip + dipV * dt); if (hero && ground && speed > .4) { const s = floorN(hero.bob / PI + .5); if (s !== foot) { foot = s; sfx.step(size, .5 + min(.7, speed * .12)); } }
  const h = pos[1] + (keys.has('KeyC') && play ? .85 : EYE) * vis; eyeY += (h - eyeY) * (1 - Math.exp(-dt * 18)); if (abs(eyeY - h) > vis * 1.2) eyeY = h;
}
const eye = () => [pos[0], eyeY, pos[2]];
// Dev boyda ufuk ayaklarin altina iner. Rahat bakis (pitch 0) boyla birlikte ufka dogru egilir; tam asagi yine tam asagidir. Kamera, nisan, el ve ag hep bunu kullanir
function egim() { const k = ufukEgimi(vis); return pitch < 0 ? -k + pitch * (1.52 - k) / 1.52 : pitch - k; }
// Nisan bukulmus uzayda dumduz gider; vurus duz haritada (p) ve o noktanin yerel eksenlerinde (yaw, pitch, f) doner
function aim(uzak = reachOf(vis, up)) { const h = nisan(world, eye(), yaw, egim(), uzak, max(.025, vis * .035), kureR(vis)); const c = canliDene(q => q.nisan(eye(), yaw, egim(), h ? min(h.t + .3 * vis, uzak) : uzak, vis)); return c ? { ...c, ok: true } : h ? { ...h, ok: !h.plate } : null; } // canli onde ise o
function eat() {
  const want = mode === 'play' && !finished && (mouseDown || keys.has('KeyE'));
  if (act) {
    const t = hero.t; if (!act.stab && t >= STAB) { act.stab = true; sfx.stab(size); }
    if (!act.sent && t >= SEND) { act.sent = true; const { f, yaw: y, pitch: e, can: h } = act.hit, o = h !== undefined && canli?.ortasi(h, act.hit.yer), p = o || act.hit.p, d = o && !act.hit.yer ? 0 : TOOLS[act.tool].depth * act.r; const c = [sark(p[0] + f[0] * d), p[1] + f[1] * d, sark(p[2] + f[2] * d)]; if (h === undefined) { act.on = ++onNo; hero.oyuk = false; crew.postMessage({ t: 'ongoru', no: onNo, b: { c, yaw: y, pitch: e, tool: act.tool, r: act.r, s: 6 } }); }
      tx({ t: 'ye', c, yaw: y, pitch: e, tool: act.tool, h, yer: act.hit.yer?.map(v => Math.round(v * 1e3) / 1e3) }); }
    if (t >= TEAR) { if (pending) { flush(); sfx.pry(size, act.dur * (POP - TEAR)); } if (act.dust && t < POP && Math.random() < .12) act.dust(); }
    if (t >= POP && act.pop) { act.pop(); act.pop = null; } if (!act.gulp && t > MOUTH) { act.gulp = true; if (hero.piece) sfx.munch(size); }
    if (t >= 1) act = null;
  } else if (pending) flush();
  if (want && !act && cool <= 0 && !yet.mesgul) {
    if (target?.ok) { act = { dur: biteTime(tool, up) / yet.hizli(), tool, hit: target, sent: false, r: biteRadius(size, pace, up, players.size) * yet.kat() }; hero.start(act.dur, target.g, target.d, act.r, vis); }
    else { cool = .45; sfx.miss(); $('dot').classList.remove('no'); void $('dot').offsetWidth; $('dot').classList.add('no'); hint(!target ? 'Biraz daha yaklaş' : 'Burası tabak, yenmez'); }
  }
}

// --- Bitis ------------------------------------------------------------
const final = new FinalGor({ stage, tx, ben: () => myId, adlar: () => players, renkler: COLORS });
// Dunya bitti: yemek durur, asamalari final.js gosterir. m: {as, s, p, u, g, n}
function finalAl(m) {
  if (!finished || !final.as) { finished = true; document.body.classList.add('end'); if (yet.A) yet.kapat(); flush(); act = null; hero.cancel(); mode = 'end'; keys.clear(); mouseDown = false; if (document.pointerLockElement) document.exitPointerLock(); show(''); defter.grup.visible = false; final.basla(m.as, m.s, pos, yaw); }
  final.ileti(m);
}
function finale(aw, secs, quick) {
  finalAl({ as: 'bitti', s: quick ? 9 : 0, p: 1 });
  const sa = Math.floor(secs / 3600), dk = Math.floor(secs / 60) % 60; $('endinfo').textContent = `Dünya bitti, herkes normal boyuna döndü. ${sa ? sa + ' saat ' : ''}${sa || dk ? dk + ' dakika' : secs + ' saniye'} sürdü.`;
  $('awards').replaceChildren(...(aw || []).map(a => { const d = el('div', 'aw'); d.append(el('em', '', a.title), el('b', '', a.name), el('em', '', a.kcal ? short(a.kcal) + ' kcal' + (a.title.includes('lokma') ? ', ' + a.note : '') : a.note)); return d; }));
  setTimeout(() => { if (finished) { paceButtons('paces2'); show('end'); } }, quick ? 100 : 6200);
}

// --- Dongu ------------------------------------------------------------
let last = performance.now(), sent = 0, sonD = null, yerT = 0, mapT = 0, havaT = 0, fpsN = 0, fpsT = 0, menuT = 0, lobi = false;
function loop(now) {
  requestAnimationFrame(loop); const dt = min(.05, max(.001, (now - last) / 1000)); fpsN++; fpsT += (now - last) / 1000; last = now;
  if (fpsT > 1) { $('fps').textContent = Math.round(fpsN / fpsT) + ' kare/sn'; if (mode === 'play' && dt < .2 && document.hasFocus()) stage.adapt(fpsN / fpsT); fpsN = fpsT = 0; } if (!world || !stage.ready) return;
  const cam = stage.camera; cam.fov = prefs.fov + yet.fov;
  if (mode === 'menu' || !hero) { // Lobi: gezegen uzakta yavasca doner (kamera duz haritada kayar)
    lobi = true; menuT += dt; const x = sark(menuT * 7), z = sark(menuT * 3), e = [x, 90, z]; cam.position.set(...e); cam.rotation.set(0, .5 + menuT * .012, 0); stage.uzay(1, [.2, 0]); canliTick(dt, 40, e); stage.tick(dt, 2, e); return; }
  if (lobi) { lobi = false; stage.uzay(0); } vis += (size - vis) * (1 - Math.exp(-dt * 3.2)); hintT -= dt; if (hintT <= 0) $('hint').classList.remove('on');
  if (mode !== 'end') { walk(dt); target = aim(); $('dot').classList.toggle('on', !!target?.ok); cool -= dt; }
  stage.work(prefs.gfx === 'dusuk' ? 2 : 4); hero.root.visible = mode !== 'end'; for (const p of players.values()) if (p.av) { p.ara.uygula(p.av); p.av.update(dt, vis); if (mode !== 'end' && p.av.pos && uzak(...p.av.pos) < vis * .75) p.av.root.visible = false; }
  if (mode === 'end') { const q = eye(), k = final.tick(dt, cam, q, egim()); if (canli) { canli.kok.visible = k < .3; if (k < .3) canliTick(dt, vis, q); } for (const p of players.values()) if (p.av) p.av.root.visible = false; stage.tick(dt, vis, q); }
  else { const w = min(1, speed * .8), b = hero.bob; cam.position.set(pos[0] + cos(yaw) * sin(b) * .009 * w * vis, eyeY - (abs(cos(b)) * .017 * w + dip) * vis, pos[2] - sin(yaw) * sin(b) * .009 * w * vis); cam.rotation.set(egim() + hero.cam.p - dip * .25, yaw, sin(b) * .0022 * w); yet.tick(dt); eat(); hero.update(dt, vis, speed); defter.tick(dt, now / 1000, vis); if (mode === 'harita') kureHarita.tick(stage.renderer, dt); else { canliTick(dt, vis, eye()); stage.tick(dt, vis, eye()); } }
  if (now - sent > 50 && ws?.readyState === 1 && !backlog) { const d = durumYaz(pos, yaw, egim(), tool, keys.has('KeyC') ? 1 : 0), i = new Uint32Array(d.slice(0, 20)); if (now - sent > 1000 || !sonD || i.some((v, k) => v !== sonD[k])) { ws.send(d); sent = now; } sonD = i; }
  if (now - yerT > 1500 && mode === 'play') { yerT = now; crew.postMessage({ t: 'yer', x: pos[0], z: pos[2], r: 10 + 9 * vis }); }
  if (now - havaT > 1000) { havaT = now; const b = world.plan.bolge?.(pos[0], pos[2]); ortam(b, size); gosterge.tick(b, now / 1000, mode === 'play'); }
  if (now - mapT > 120) { mapT = now; drawDots(); }
}
requestAnimationFrame(loop);
// --- CANLILIK (D): deneme baglantisi. Ana oturum kendi yerine tasiyabilir ---
let canli = null, canliBek = [];
function canliAl(m) { if (m[0] === 5) canliBek = []; if (canli && !canli.eskidi) canli.al(m); else canliBek.push(m); }
// Yenen canlilar: ilki catala takilir (kendi lokmamda), kalani agza ucar
function canliYendi(m, mine, p, far) {
  const b = m.b, ilk = m.canli.find(q => TURLER[q[1]].canli), agiz = mine || !p?.av ? () => { const e = eye(); return [e[0], e[1] - .12 * vis, e[2]]; } : () => { const q = p.av.pos || b.c || pos; return [q[0], q[1] + 1.45 * vis, q[2]]; }, parca = ilk && b.c && (mine ? act && hero.t < TEAR : p?.av && far < 14) ? canli?.parca(ilk[0], b) : null;
  if (parca) { m.catalda = true; if (mine) { hero.serve(parca, b, [0xf3dcb4, 0xf3dcb4, 0xfff6e6, 0xe0568a]); act.pop = () => { stage.burst(b.c, .16 * vis ** .3, [0xf3dcb4, 0xfff6e6, 0xe0568a], 14); kazanc(m); }; } else p.av.bite(parca); }
  canli?.yendi(m.canli, agiz, vis, parca ? ilk[0] : -1); if (mine && m.dunya === false) hero.oyuk = true; if (mine && !parca && m.dunya === false) { kazanc(m); if (act) hero.cancel(); }
}
function kazanc(m) { const g = $('gain'), T = TURLER[m.canli[0][1]]; g.replaceChildren(el('span', '', m.dunya !== false ? FLAVORS[m.flavor][0] : m.canli.length > 1 ? `${m.canli.length} canlı` : T.yazi), el('b', '', `+${short(m.kcal)} kalori`)); g.classList.remove('on'); void g.offsetWidth; g.classList.add('on'); sfx.tear(size); }
function canliKur() { canli?.dispose(); canli = null; const t = performance.now(); canli = new Canli(stage.scene, world, prefs.gfx); for (const m of canliBek) canli.al(m); canliBek = []; window.pasta.canli = canli; window.pasta.canliKur = performance.now() - t; }
// Canlilardaki bir hata cizimi ve oyunu durdurmaz; ayni hata bir kez yazilir
const canliHata = new Set();
function canliDene(f) { if (!canli) return null; try { return f(canli); } catch (e) { const k = String(e?.message || e); if (!canliHata.has(k)) { canliHata.add(k); console.error('Canlılar:', e); } return null; } }
function canliTick(dt, S, e) { canliDene(c => { if (c.kalite !== prefs.gfx) c.setQuality(c.kalite = prefs.gfx); c.yakinHazir = stage.herd.yakinHazir; /* agir program derlenene dek araclar uzak haliyle */ c.tick(dt, saat(), S, e); }); }
// --- CANLILIK sonu ---
// Test ve hata ayiklama icin
window.pasta = { final, yet, get yaw() { return yaw; }, get hero() { return hero; }, get world() { return world; }, get size() { return size; }, get mode() { return mode; }, get target() { return target; }, get fps() { return $('fps').textContent; }, pos, players, stage, keys, tx, saat, get ws() { return ws; },
  test(S, i) { tx({ t: 'test', boy: S }); size = vis = S; tool = i; toolbar(); },
  look(y, p) { yaw = y; pitch = p; }, go(x, z) { pos[0] = x = sark(x); pos[2] = z = sark(z); pos[1] = world.floorAt(x, z, 75, .3); }, noLock() { noLock = true; resume(); } };
