// Isci: dunyanin ikinci kopyasi. Oyma, ag orme ve koparilan parca burada hesaplanir; ekran sadece hazir sonucu yerine koyar.
// Boylece lokma alirken goruntu hic beklemez. (three.js burada yuklenmez)
// Turler ve harita sunucuda pisirilmis gelir (/hazir/): hicbir sey bastan hesaplanmaz. Turun tam izgarasi ancak o tur isirilacaksa (ya da yaklasilinca) iner.
import { World, proto, adopt, biteFrame, izOf, rot, inv, flavorAtY } from '../shared/world.js';
import { surface, shapeDist, nearParts, kodla } from '../shared/sdf.js';
import { KARO, KW, CK, NY, TAM, bittiMi } from '../shared/zemin.js';
import { BOY, YARI, mesafe } from '../shared/kure.js';
import { oku } from '../shared/anlik.js';
import { ac, cozum } from '../shared/paket.js';
import { bitten, land, piece, leaves, pack, zeminAg, BOYU } from './ag.js';
import { sadelestir } from './sade.js';
import { modelYukle } from '../shared/model.js';

let w = null, seq = 0; const whole = new Map(), jobs = new Map(), later = new Map(), drawn = new Set(); // drawn: su an cizilen zemin parcalari, later: sadelesecek aglar
const post = (m, move = []) => postMessage(m, move), breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
const PROG = (p, t) => post({ t: 'ilerle', p, s: t }), { max, min, round, floor, ceil, abs } = Math; let nefes = 0; const ara = async () => { if (performance.now() - nefes > 12) { await breathe(); nefes = performance.now(); } }; // ara: 12 ms'de bir bekleyen iletilere sira ver

// --- Hazir dosyalar ---------------------------------------------------------
// Ag bir an koparsa yeniden dener (toplam ~12 sn): inmeyen izgara yuzunden atlanan lokma, yenen yerin ekranda kalmasi demekti
const getir = async ad => { for (let i = 0; ; i++) { let r = null; try { r = await fetch(new URL('../hazir/' + ad, import.meta.url)); if (r.ok) { const b = new Uint8Array(await r.arrayBuffer()); return ac(b[0] === 31 && b[1] === 139 ? await cozum(b) : b); /* duz dosya sunucusu gzip'i acmadan verir */ } } catch (x) { if (i > 5) throw x; } if (r && !r.ok && (r.status < 500 || i > 5)) throw new Error('hazir dosya yok: ' + ad); await new Promise(ok => setTimeout(ok, 200 * 2 ** i)); } };
const f32 = (a, s) => { const o = new Float32Array(a.length); for (let i = 0; i < o.length; i++) o[i] = a[i] * s; return o; };
const turAd = new Map(), yolda = new Map(); // id -> dosya adi; id -> tam izgaranin sozu
async function turler(L, step) {
  const Q = L.filter(([id, ad]) => { if (turAd.get(id) === ad) return false; turAd.set(id, ad); return true; }); let n = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let e; e = Q.shift();) {
      const m = await getir(e[1] + '.m'), g = m.izgara, move = [], y = m.yakin, al = (...A) => { for (const a of A) move.push(a.buffer); }; if (!whole.has(m.id)) { adopt(m.id, { ...g, d: new Float32Array(0), volume: m.vol }); proto(m.id).grid.far = true; }
      const yakin = { pos: f32(y.pos, y.s), nor: y.nor, dep: new Uint8Array(y.ao.length).fill(y.ham ? 1 : 0), ao: y.ao, idx: y.idx, sph: m.sph }, uzak = m.uzak.map(u => ({ hata: u.hata, pos: f32(u.pos, u.s), nor: u.nor, col: u.col, ao: u.ao, dep: u.dep, idx: u.idx, sph: m.sph })); al(yakin.pos, yakin.nor, yakin.dep, yakin.ao, yakin.idx, g.d); for (const u of uzak) al(u.pos, u.nor, u.col, u.ao, u.dep, u.idx);
      let leaf = null; if (m.yap) { const p = m.yap, N = p.n * 6, C = new Float32Array(N * 3), I = new Uint32Array(p.n * 12); for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) C[3 * i + c] = p.col[4 * i + c] / 80; for (let i = 0; i < p.n; i++) { const k = 6 * i, o = 12 * i; I[o] = k; I[o + 1] = I[o + 3] = k + 1; I[o + 2] = I[o + 5] = I[o + 6] = k + 2; I[o + 4] = I[o + 7] = I[o + 9] = k + 3; I[o + 8] = I[o + 11] = k + 4; I[o + 10] = k + 5; } leaf = { pos: f32(p.pos, p.s), nor: p.nor, col: C, idx: I, far: p.far, sph: p.sph }; al(leaf.pos, leaf.nor, leaf.col, leaf.idx); }
      post({ t: 'tur', id: m.id, izgara: { ...g, k: g.h / 100, volume: m.vol }, yakin, uzak, leaf }, [...new Set(move)]); step(++n / L.length);
    }
  }));
}
// Turun tam izgarasi ve tam agi (isirik bunlar olmadan ayni sonucu vermez)
function tam(id) {
  if (whole.has(id) || id === 'zemin') return null; let s = yolda.get(id);
  if (!s) yolda.set(id, s = Promise.all([getir(turAd.get(id) + '.g'), modelYukle(proto(id).type)]).then(([m]) => {
    proto(id).grid.d = m.izgara.d; const q = m.tam, n = q.ao.length, nor = new Float32Array(n * 3), ao = new Float32Array(n); for (let i = 0; i < n; i++) { ao[i] = q.ao[i] / 255; for (let c = 0; c < 3; c++) nor[3 * i + c] = q.nor[4 * i + c] / 32752; }
    whole.set(id, { pos: f32(q.pos, q.s), nor, ao, get at() { const M = new Map(); q.keys.forEach((k, e) => M.set(k, e)); Object.defineProperty(this, 'at', { value: M }); return M; } }); yolda.delete(id); // at: ilk isirikta kurulur
  }, e => { yolda.delete(id); throw e; })); return s;
}
// Oyun basladiktan sonra kalan butun tam izgaralar da tek tek iner (hepsi ~26 MB): hicbir lokma indirme beklemesin
let hepsiNo = 0; async function hepsi() { const no = ++hepsiNo; for (const id of [...turAd.keys()]) { if (no !== hepsiNo) return; try { await tam(id); } catch {} await new Promise(ok => setTimeout(ok, 40)); } }
async function tamlar(e) { const L = []; for (const q of e.o || []) { const o = w.objects[q[0]]; if (o && !o.gone) { const s = tam(o.t); if (s) L.push(s); } } if (L.length) await Promise.all(L); }

// --- Paketleme ----------------------------------------------------------
const meshOf = (m, move, copy) => { if (!m) return null; const p = pack(m, copy); move.push(p.pos.buffer, p.nor.buffer, p.dep.buffer, p.ao.buffer, p.idx.buffer); return p; };
const leafOf = (l, move) => { if (l) move.push(l.pos.buffer, l.nor.buffer, l.col.buffer, l.idx.buffer); return l; };
const zemince = T => ({ h: 1, fine: { get: o => T.karo[floor(o / CK)]?.fine?.get(o % CK) } }); // butun zeminin ince hucreleri: numara = karo * CK + yerel
function fineOf(g, keys, move) { // sayfaya hep Int8 gider
  const at = Int32Array.from(keys), n = new Uint8Array(at.length); let len = 0; at.forEach((o, i) => { const q = g.fine?.get(o); n[i] = q ? q.n : 0; if (q) len += q.d.length; });
  const d = new Int8Array(len); let e = 0; at.forEach(o => { const q = g.fine?.get(o); if (!q) return; if (q.k !== 1) d.set(q.d, e); else { const k = g.h / q.n / 50; for (let i = 0; i < q.d.length; i++) d[e + i] = kodla(q.d[i], k); } e += q.d.length; }); move.push(at.buffer, n.buffer, d.buffer); return { at, n, d };
}
// Nesnenin izgarasi: ilk kez (ya da bolununce) butun ince hucreler, sonra sadece degisenler
function gridOf(o, move, copyAll) {
  const g = o.grid, full = copyAll || !g.mark, d = new Int8Array(g.d.length), z = 100 / g.h; for (let i = 0; i < d.length; i++) { const v = g.d[i] * z, c = v < -127 ? -127 : v > 127 ? 127 : round(v); d[i] = c === 0 && v < 0 ? -1 : c; } move.push(d.buffer); const fine = fineOf(g, full ? g.fine ? g.fine.keys() : [] : g.mark, move); g.mark = new Set();
  return { id: o.id, t: o.t, v: o.v, from: o.from, root: o.root, left: o.left, vol: o.vol, nx: g.nx, ny: g.ny, nz: g.nz, ox: g.ox, oy: g.oy, oz: g.oz, h: g.h, d, full, fine };
}
function landOf(box, move) {
  const T = w.terrain, a = [box[0] - 3, max(0, box[1] - 3), box[2] - 3], z = [box[3] + 3, min(NY - 1, box[4] + 3), box[5] + 3], d = Int16Array.from(T.pencere(a, z, true).d, v => v * TAM); move.push(d.buffer); const fine = fineOf(zemince(T), T.mark, move); T.mark.clear(); return { a, z, d, fine };
}

// --- Aglar ----------------------------------------------------------------
const sonra = (key, m, S) => { if (m.idx.length > 300) later.set(key, { t: performance.now(), m: { pos: m.pos, ao: m.ao, idx: m.idx, dep: m.dep }, S }); else later.delete(key); };
function chunk(key) {
  const move = [], m = zeminAg(w.terrain, key[0], ...key.slice(1).split(',').map(Number)); if (!m) { later.delete('z' + key); if (!drawn.delete(key)) return null; return [['z' + key, null], move]; } drawn.add(key); const p = meshOf(m, move, true); sonra('z' + key, m, seq + 1); return [['z' + key, p], move];
}
function objectMesh(o) {
  const move = [], cake = o.t === 'zemin'; let s;
  if (cake) { const g = o.grid; s = surface(g, 0, 0, 0, g.nx, g.ny, g.nz); if (s) s = land(s, g, { sample: (x, y, z) => w.terrain.ilkSample(x, y, z) }); } else s = bitten(o, whole.get(o.t));
  const leaf = s && !cake ? leaves(o.p.type, s) : null, p = meshOf(s, move, true), L = leaf && { ...leaf, pos: leaf.pos.slice(), nor: leaf.nor.slice(), col: leaf.col.slice(), idx: leaf.idx.slice() }; if (s && !cake) later.set('n' + o.id, { t: performance.now(), m: s, leaf, S: seq + 1 }); else later.delete('n' + o.id); return [['n' + o.id, p, leafOf(L, move)], move];
}
// Bir suredir isirilmayan yerlerin uzaktan gorunen sade halleri: ayri iscide (sade.js), birer birer. O isci acilamazsa burada yapilir
let sadeci = null, mesgul = false; if (globalThis.Worker) { sadeci = new Worker(new URL('./sade.js', import.meta.url), { type: 'module', name: 'sade' }); sadeci.onerror = () => { sadeci = null; mesgul = false; };
  sadeci.onmessage = ({ data: m }) => { mesgul = false; if (m) post(m, (m.uz || m.u).flatMap(u => Object.values(u).flatMap(v => v?.buffer ? [v.buffer] : []))); }; }
const f4 = a => a && new Float32Array(a), u4 = a => a && new Uint32Array(a);
function sadelesecek(key, e) {
  later.delete(key); const o = key[0] === 'n' ? w.objects[+key.slice(1)] : null; if (key[0] === 'n' && (!o || o.gone)) return; const m = e.m, is = { key, S: e.S, tur: o?.t, h: o?.p.grid.h, leaf: e.leaf && { pos: f4(e.leaf.pos), nor: f4(e.leaf.nor), col: f4(e.leaf.col), idx: u4(e.leaf.idx) }, m: { pos: f4(m.pos), ao: f4(m.ao), dep: f4(m.dep), vs: u4(m.vs), idx: u4(m.idx) } };
  if (sadeci) { mesgul = true; sadeci.postMessage(is, [is.m, is.leaf || {}].flatMap(q => Object.values(q).flatMap(v => v ? [v.buffer] : []))); } else { const r = sadelestir(is); if (r) post(...r); }
}
(function sadeTur() { const t0 = performance.now(); if (w && !mesgul && !busy && !looping && !jobs.size) for (const [key, e] of later) { if (t0 - e.t < 1500) continue; sadelesecek(key, e); break; } setTimeout(sadeTur, later.size ? 30 : 200); })();
// Degisen kutunun (sarilmamis hucre numaralari) degdigi karolar
function chunkKeys([a, c, d, e, g, h]) {
  const T = w.terrain, out = [], lo = (v, C) => floor((v - 2) / C), hi = (v, C) => floor((v + 1) / C), sec = new Set(), ek = (k, C, x0, x1, y0, y1, z0, z1) => { const n = BOY / C; for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) sec.add(k + ((x + 2 * n) % n) + ',' + y + ',' + ((z + 2 * n) % n)); };
  ek('k', KARO, lo(a, KARO), hi(e, KARO), 0, 0, lo(d, KARO), hi(h, KARO)); out.push(...sec); sec.clear();
  // Ince karolar: icinde ya da bir hucre yaninda o incelikte hucre olanlar ve su an cizilenler
  const Y0 = max(0, c - 18), Y1 = g + 18; for (let K = floor((d - 18) / KARO); K <= floor((h + 18) / KARO); K++) for (let I = floor((a - 18) / KARO); I <= floor((e + 18) / KARO); I++) {
    const F = T.karo[(I + KW) % KW + KW * ((K + KW) % KW)]?.fine; if (!F) continue; for (const s of F.keys()) {
      const j = s / (KARO * KARO) | 0; if (j < Y0 || j > Y1) continue; const i = I * KARO + s % KARO, k = K * KARO + (s / KARO | 0) % KARO, t = F.boy(s) > 4 ? 'i' : 'o', C = BOYU[t], u = (v, A, B) => max(ceil((v - C) / C), lo(A, C)), v = (p, B) => min(floor((p + 1) / C), hi(B, C)); ek(t, C, u(i, a), v(i, e), max(0, u(j, c)), v(j, g), u(k, d), v(k, h));
    }
  }
  for (const t of ['o', 'i']) { const C = BOYU[t], n = BOY / C, x0 = lo(a, C), x1 = hi(e, C), y0 = max(0, lo(c, C)), y1 = hi(g, C), z0 = lo(d, C), z1 = hi(h, C); if ((x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1) < drawn.size) { for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const key = t + ((x + 2 * n) % n) + ',' + y + ',' + ((z + 2 * n) % n); if (drawn.has(key)) sec.add(key); } }
    else for (const key of drawn) if (key[0] === t) { const [x, y, z] = key.slice(1).split(',').map(Number); if (y >= y0 && y <= y1 && ((x - x0) % n + n) % n <= x1 - x0 && ((z - z0) % n + n) % n <= z1 - z0) sec.add(key); } }
  out.push(...sec); return out;
}
const run = key => key[0] === 'n' ? (o => o && !o.gone && o.own ? objectMesh(o) : null)(w.objects[+key.slice(1)]) : chunk(key.slice(1));

// --- Koparilan parca (oymadan hemen once) ----------------------------------
function cutout(b) {
  const fr = biteFrame(b.yaw, b.pitch), iz = izOf(b), T = w.terrain, best = { n: 0 }, U = []; for (let i = 0; i < 512; i++) { const a = [(i & 7) / 3.5 - 1, (i >> 3 & 7) / 3.5 - 1, (i >> 6) / 3.5 - 1].map(v => v * iz.R); if (iz.f(...a) < 0) U.push(a); }
  const local = q => { const iq = inv(q); return { r: rot(iq, ...fr.r), u: rot(iq, ...fr.u), f: rot(iq, ...fr.f) }; };
  const count = (g, c, F) => { let n = 0; for (const a of U) if (g.sample(c[0] + F.r[0] * a[0] + F.u[0] * a[1] + F.f[0] * a[2], c[1] + F.r[1] * a[0] + F.u[1] * a[1] + F.f[1] * a[2], c[2] + F.r[2] * a[0] + F.u[2] * a[1] + F.f[2] * a[2]) < 0) n++; return n; };
  for (const e of b.o || []) { const o = w.objects[e[0]]; if (!o || o.gone) continue; const c = e.slice(1, 4), F = local(e.slice(4)), n = count(o.grid, c, F); if (n > best.n) Object.assign(best, { n, o, c, F }); }
  { const F = local([0, 0, 0, 1]), n = count(T, b.c, F); if (n > best.n) Object.assign(best, { n, o: null, c: b.c, F }); } if (!best.n) return null;
  const { o, c, F } = best, cake = !o || o.t === 'zemin', g = o ? o.grid : T, first = { sample: (x, y, z) => T.ilkSample(x, y, z) }, type = o?.p.type, L = cake ? null : nearParts(type.parts, ...c, iz.R * 1.2, type.k), S = cake ? (x, y, z) => first.sample(x, y, z) : (x, y, z) => shapeDist(L, x, y, z, type.k);
  const sharp = o && !o.own && g.h > b.r * .3, sh = (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; return iz.f(x * F.r[0] + y * F.r[1] + z * F.r[2], x * F.u[0] + y * F.u[1] + z * F.u[2], x * F.f[0] + y * F.f[1] + z * F.f[2]); };
  const m = piece(c, iz.R, sharp ? S : (x, y, z) => g.sample(x, y, z), sh, S); if (!m) return null;
  const move = [], mesh = meshOf(m, move); return { mesh, mid: m.mid, c, F, r: b.r, R: iz.R, t: cake ? null : o.t, v: o ? o.v : 0, move };
}

// --- Olaylar -----------------------------------------------------------------
const kopar = e => { try { return cutout(e); } catch (x) { console.error(x); return null; } }; // eldeki parca yalniz sus: orulemezse lokma yine islenir
// Ongoru: tiklandigi anda, sunucunun yaniti ve kuyruktaki isler beklenmeden elindeki dunyadan parca. Yalniz goruntudur; oyma her zaman sunucunun lokmasiyla yapilir
function ongoru({ no, b }) {
  let p = null; try {
    const R = izOf(b).R, L = w ? [...w.near(b.c[0], b.c[2], R)].filter(o => !o.gone && abs(b.c[1] - o.wy) < R + o.ay) : null;
    if (L && L.every(o => o.own || whole.has(o.t))) p = cutout({ ...b, o: L.sort((x, y) => x.id - y.id).map(o => [o.id, ...w.local(o, ...b.c), ...o.q]) }); // izgarasi inmemis tur varsa ongoru yok
  } catch (x) { console.error(x); }
  const move = p?.move || []; if (p) delete p.move; post({ t: 'ongoru', no, b, piece: p, flavor: p?.t ? proto(p.t).type.flavor : flavorAtY(b.c[1]), top: p?.t ? proto(p.t).type.vars[p.v] : null }, move);
}
const oyala = async e => { if (e.k) return w.play(e); const G = w.biteParca(e); let r; while (!(r = G.next()).done) await ara(); return r.value; }; // buyuk lokma parca parca
async function happen(e, id, urgent, wantPiece) {
  if (e.k === 'can') { w.play(e); return; }
  if (e.k === 'dogum') { w.dogur(e); post({ t: 'oldu', id, patch: { objs: [], gone: [], land: null, box: null, dogum: e }, piece: null, list: [], top: null }); return; }
  await tamlar(e); const move = [], p = wantPiece && !e.k ? kopar(e) : null; const erken = urgent && wantPiece && !e.k && !e.z; // kendi lokman: parca hemen gider, alet bekletmesin; oyugun aglari arkadan gelir
  if (p) { const pm = p.move; delete p.move; if (erken) post({ t: 'parca', id, piece: p, top: p.t ? proto(p.t).type.vars[p.v] : null }, pm); else move.push(...pm); } else if (erken) post({ t: 'parca', id, piece: null, top: null });
  const res = await oyala(e), box = res.box, live = [...new Set([...res.objs, ...res.born])].filter(o => !o.gone), keys = [...live.map(o => 'n' + o.id), ...(box ? chunkKeys(box).map(k => 'z' + k) : [])];
  const patch = { objs: live.map(o => gridOf(o, move)), gone: res.gone.map(o => o.id), land: box ? landOf(box, move) : null, box }; for (const o of res.gone) { jobs.delete('n' + o.id); later.delete('n' + o.id); }
  const list = [], part = res.parts[0]; for (const k of keys) if (urgent) { await ara(); jobs.delete(k); const r = run(k); if (r) { list.push([...r[0], ++seq]); move.push(...r[1]); } } else jobs.set(k, 1);
  post({ t: 'oldu', id, patch, piece: erken ? null : p, list, top: part?.[2] ? part[2].p.type.vars[part[2].v] : null }, move);
}
// Acil olmayan aglar (baskalarinin lokmalari, katilirken uzakta kalanlar) bos kaldikca orulur
let looping = false;
async function idle() {
  if (looping) return; looping = true;
  while (jobs.size) { const k = jobs.keys().next().value; jobs.delete(k); const r = run(k); if (r) { post({ t: 'ag', list: [[...r[0], ++seq]] }, r[1]); } await breathe(); if (busy) break; }
  looping = false;
}

async function build(m) {
  jobs.clear(); later.clear(); drawn.clear(); PROG(.03, 'Pasta hazırlanıyor'); const hz = getir(m.harita + '.h'); hz.catch(() => {}); await turler(m.turler, k => PROG(.03 + .5 * k));
  const h = await hz; PROG(.6); if (w && w.kind === m.kind && w.seed === m.seed) w.reset(); else w = new World(m.seed, m.kind, h); const T = w.terrain; T.mark = new Set(); await breathe();
  const H = h.H.slice(); post({ t: 'temel', seed: w.seed, kind: w.kind, H, list: h.list, total: w.total }, [H.buffer]); await breathe();
  // Dokunulmamis zemin pismis gelir; yalniz isirilan karolar burada orulur
  let list = [], M = []; for (const [i, k] of h.karo.entries()) { const a = { pos: f32(k.pos, 1 / 1024), nor: k.nor, ao: k.ao, idx: k.idx, sph: k.sph }; M.push(a.pos.buffer, a.nor.buffer, a.ao.buffer, a.idx.buffer); drawn.add(k.k); list.push(['z' + k.k, a, ++seq]); if (list.length === 24 || i === h.karo.length - 1) { post({ t: 'ag', list }, M); list = []; M = []; PROG(.65 + .2 * i / h.karo.length); await breathe(); } }
}
// Suren oyuna katil: anlik goruntu + sonraki olaylar. Once butun izgaralar (carpisma dogru olsun), sonra yakindan uzaga aglar; uzaktakiler oyun basladiktan sonra gelir
const YENEN = 'Yenenler çıkarılıyor';
async function yukle({ ham, olaylar, yenen = [], goz = [0, 0], cap = 60 }) {
  const T = w.terrain; PROG(.1, YENEN); await Promise.all(yenen.map(tam)); if (ham?.byteLength) { const b = await cozum(ham, 'deflate'); PROG(.25); await breathe(); oku(w, b); } PROG(.4); await breathe();
  let t = performance.now(); for (const [i, e] of olaylar.entries()) { await tamlar(e); w.play(e); if (performance.now() - t > 120) { PROG(.4 + .15 * i / olaylar.length); await breathe(); t = performance.now(); } } T.mark.clear();
  post({ t: 'gitti', ids: w.objects.flatMap((o, i) => !o || o.gone ? [i] : []) }); const keys = new Map(), uz = (x, z) => mesafe(x, z, goz[0], goz[1]), acik = T.karo.flatMap((q, e) => q ? [e] : []);
  { let list = [], M = []; const yolla = async () => { if (list.length) post({ t: 'karolar', list }, M); list = []; M = []; await breathe(); }; for (const e of acik) { const d = bittiMi(T.karo[e]) ? null : T.karo[e].d.slice(); list.push([e, d]); if (d) M.push(d.buffer); if (list.length === 16) await yolla(); } await yolla(); }
  { let part = [], len = 0; const yolla = () => { const M = [], fine = fineOf(zemince(T), part, M); post({ t: 'zeminince', fine }, M); part = []; len = 0; }; for (const e of acik) for (const [s, q] of T.karo[e].fine || []) { part.push(e * CK + s); len += q.d.length; if (len > 4e6) { yolla(); await breathe(); } } if (part.length) yolla(); }
  const own = w.objects.filter(o => o && !o.gone && o.own); for (let i = 0; i < own.length; i += 12) { const M = []; post({ t: 'nesneler', list: own.slice(i, i + 12).map(o => gridOf(o, M, true)) }, M); PROG(.55 + .15 * i / own.length); await breathe(); }
  post({ t: 'dogan', list: w.objects.slice(w.list.length).filter(o => o && !o.gone && !o.own).map(o => ({ id: o.id, t: o.t, v: o.v, x: o.x, y: o.y, z: o.z, q: o.q })) });
  for (const e of acik) { const a = e % KW * KARO, b = (e / KW | 0) * KARO; for (const k of chunkKeys([a, 0, b, a + KARO, NY - 1, b + KARO])) if (!keys.has('z' + k)) { const [x, , z] = k.slice(1).split(',').map(Number), C = BOYU[k[0]]; keys.set('z' + k, uz((x + .5) * C - YARI, (z + .5) * C - YARI) - C * .7); } }
  for (const o of own) keys.set('n' + o.id, uz(o.wx, o.wz) - o.rad); const L = [...keys].sort((a, b) => a[1] - b[1]), n = L.findIndex(e => e[1] > cap), son = n < 0 ? L.length : n, t1 = performance.now(); let list = [], M = [], i = 0;
  for (; i < son && (L[i][1] < 10 || performance.now() - t1 < 700); i++) { const r = run(L[i][0]); if (r) { list.push([...r[0], ++seq]); M.push(...r[1]); } if (performance.now() - t > 60) { post({ t: 'ag', list }, M); list = []; M = []; PROG(.7 + .3 * i / son); await breathe(); t = performance.now(); } }
  if (list.length) post({ t: 'ag', list }, M); for (; i < L.length; i++) jobs.set(L[i][0], 1);
}
// Mesajlar sirayla islenir; uzun isler (kurma, yukleme) biterken gelenler bekler
const inbox = []; let busy = false;
onmessage = e => { if (e.data.t === 'ongoru') { ongoru(e.data); return; } inbox.push(e.data); pump(); };
async function pump() {
  if (busy) return; busy = true;
  while (inbox.length) {
    const m = inbox.shift(); await ara();
    try {
      if (m.t === 'kur') { await build(m); PROG(.95); post({ t: 'kuruldu', no: m.no }); hepsi(); }
      else if (m.t === 'yukle') { await yukle(m); post({ t: 'oynadi', no: m.no }); hepsi(); }
      else if (m.t === 'olay') await happen(m.e, m.id, m.mine, m.piece);
      else if (m.t === 'yer') { if (w) for (const id of new Set([...w.near(m.x, m.z, m.r)].filter(o => !o.gone).map(o => o.t))) tam(id)?.catch(() => {}); } // yaklasilan turlerin tam izgarasi simdiden insin
    } catch (x) { post({ t: 'hata', s: String(x?.stack || x), no: m.no, bozuk: m.t === 'olay' }); }
  }
  busy = false; idle();
}
post({ t: 'geldim' });
