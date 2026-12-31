// Oyunun tek dogru kopyasi sunucuda tutulur. Istemciler sadece "sunu yemek istiyorum" der.
import { World, biteFrame, sarf, sark } from './shared/world.js';
import { YENI } from './shared/harita.js';
import { oku } from './shared/anlik.js';
import { YARI } from './shared/kure.js';
import { Fizik, poseOf } from './fizik.js';
import { Nufus } from './nufus.js';
import { Gorev } from './shared/gorev.js';
import { Yetenek } from './yetenek.js';
import { Final } from './final.js';
import { Kalan } from './kalan.js';
import { TURLER } from './shared/canlilar.js';
import { TOOLS, PACES, FINISH, UPGRADES, RANKS, KCAL, EYE, sizeFor, volumeFor, pointsAt, spent, biteRadius, biteTime, reachOf, seriKat, freshUpgrades } from './shared/rules.js';

const r3 = v => Math.round(v * 1000) / 1000;
const num = v => typeof v === 'number' && Number.isFinite(v);

const HIC = { canli: [], hacim: 0, puan: 0, dogum: [] }, bosSonuc = () => ({ vol: 0, objs: [], gone: [], born: [], parts: [], box: null });

const bitir = g => { let r; do r = g.next(); while (!r.done); return r.value; };
export class Game {
  constructor({ pace = 'normal', seed = 7, kind = YENI, bites = [], stats = {}, seconds = 0, done = false, poz = [], ek = {}, veri = null, ham = null, no = 0, dunya = null } = {}) {
    this.pace = PACES[pace] ? pace : 'normal';
    this.seed = seed; this.kind = kind; this.world = dunya || new World(seed, kind, veri);
    this.nufus = new Nufus(this, ek.nufus); this.world.canliHacim(this.nufus.hacim); // canlilar: yerleri el degmemis dunyaya gore kurulur (kayittaki siralar tutsun), o yuzden goruntuden ve olaylardan once
    this.kalan = new Kalan(this); // el degmemis dunyayi sayar
    if (ham) oku(this.world, ham); // veri: pismis harita, ham: anlik goruntu (anlik.js), dunya: sifirlanmis hazir dunya
    this.no = no + bites.length; // simdiye kadarki olay sayisi
    this.bites = []; this.stats = stats; this.seconds = seconds; this.done = done;
    for (const b of bites) { this.world.play(b); this.bites.push(b); }
    for (const [id, x, y, z, ...q] of poz) { const o = this.world.objects[id]; if (o && !o.gone) { o.free = true; o.root = false; this.world.pose(o, x, y, z, q); } }
    this.gorev = this.world.plan.bolgeler ? new Gorev(this, ek.gorev) : null;
    this.nufus.basla();
    this.fizik = new Fizik(this.world); this.hollow = false; this.news = [];
    this.kalan.yukle(ek.kalan); this.final = new Final(ek.final, done); // cekirdek, mum, uflemek (final.js)
    this.yet = new Yetenek(this); // alet yetenekleri, Şeker, dükkân (yetenek.js)
  }
  // Serbest kalmis nesnelerin duruslari (kayit ve gec katilanlar icin)
  poses() { return this.world.objects.filter(o => o && !o.gone && o.free).map(poseOf); }
  // Fizik adimi, saniyede 30. Donen: istemcilere gidecek hareketler
  tick() { this.fizik.step(this.size); return this.fizik.flush(); }
  // Havada kalan pasta parcalarini dusur. Donen: gunluge eklenen olaylar (e) ve o andaki toplamlar
  collapse() {
    if (!this.hollow) return []; this.hollow = false;
    const out = [];
    for (const e of this.world.islands()) { const r = this.world.detach(e, true); if (r.vol) this.kalan.ye((r.box[0] + r.box[3]) / 2 - YARI, (r.box[2] + r.box[5]) / 2 - YARI, r.vol); this.bites.push(e); this.no++; this.fizik.after(r, e, [0, 0, 0]); out.push({ e, size: this.size, eaten: this.world.eaten, ratio: this.world.ratio }); }
    if (out.length && this.world.ratio >= FINISH) this.done = true;
    return out;
  }
  get ek() { return { gorev: this.gorev?.kayit(), nufus: this.nufus.kayit(), final: this.final.kayit(), kalan: this.kalan.kayit() }; }
  get prim() { return this.gorev?.pr || 0; }
  get size() { return sizeFor(this.world.eaten + this.prim, this.world.max); }
  get points() { return pointsAt(this.size) + (this.gorev?.pu || 0); }
  // Canli bir arac nesneye donusur (D ekibi kullanir). e: {t, v, x, y, z, q}. Donen olay sunucuda olay(e) ile gunluge girer, herkese {t:'dogum', no, e} gider
  dogur(e) { e = { k: 'dogum', id: undefined, t: e.t, v: e.v | 0, x: r3(sark(e.x)), y: r3(e.y), z: r3(sark(e.z)), q: e.q.map(v => Math.round(v * 1e5) / 1e5) }; const r = this.world.dogur(e); this.bites.push(e); this.no++; this.fizik.after(r, e, [e.x, e.y, e.z]); return e; }
  test(m) { if (num(m.bitir)) this.world.eaten = this.world.total * FINISH - m.bitir; /* deneme: bitise bu kadar m3 kaldi */ if (m.olay && this.gorev) this.gorev.sonra = 0, this.gorev.b ||= (this.gorev.b = 1, this.gorev.kur(), 1); if (m.boy) { this.world.eaten = volumeFor(m.boy, this.world.max); if (this.gorev) this.gorev.pr = 0; } if (m.sk) for (const s of Object.values(this.stats)) { s.sk = m.sk; if (m.yt !== undefined) s.yt = Object.fromEntries(TOOLS.map(t => [t.id, m.yt])); this.yet.hepsi = true; } if (num(m.kaos)) this.nufus.kaosKur(m.kaos); if (Array.isArray(m.yak)) this.nufus.tutustur(...m.yak); }
  player(pid) {
    return this.stats[pid] ||= { name: '', color: 0, kcal: 0, bites: 0, best: 0, bestName: '', flavors: [], up: freshUpgrades(), sk: 0, yt: {} };
  }
  // p: {pid, pos:[x,y,z] ayak konumu, last: son isirik zamani}
  bite(...a) { return bitir(this.biteParca(...a)); }
  // Ayni is parca parca (World.biteParca): bitene dek oyuna baska is dokunmamali, sunucu bekletir
  *biteParca(p, m, now = Date.now(), crowd = 1) {
    if (this.done) return { no: 'bitti' };
    if (!Array.isArray(m.c) || m.c.length !== 3 || !m.c.every(num) || !num(m.yaw) || !num(m.pitch)) return { no: 'hatali' };
    const st = this.player(p.pid), size = this.size, tool = m.tool | 0;
    if (!TOOLS[tool] || size < TOOLS[tool].at) return { no: 'kilitli' };
    if (now - (p.last || 0) < biteTime(tool, st.up) / this.yet.hizli(p) * 1000 * .8) return { no: 'erken' };
    const r = r3(biteRadius(size, this.pace, st.up, crowd) * this.yet.kat(p)), hy = num(m.h) && this.nufus.hedefYeri(m.h, Array.isArray(m.yer) && m.yer.length === 3 && m.yer.every(num) ? m.yer : null, m.c); if (hy) { const f = biteFrame(m.yaw, m.pitch).f, d = m.yer ? TOOLS[tool].depth * r : 0; m.c = hy.map((v, i) => v + f[i] * d); }
    const eye = [p.pos[0], p.pos[1] + EYE * size, p.pos[2]];
    if (Math.hypot(sarf(m.c[0] - eye[0]), m.c[1] - eye[1], sarf(m.c[2] - eye[2])) > reachOf(size, st.up) * 1.25 + TOOLS[tool].depth * r + size + (hy ? 3 : 0)) return { no: 'uzak' };
    const b = { c: [r3(sark(m.c[0])), r3(m.c[1]), r3(sark(m.c[2]))], yaw: r3(m.yaw), pitch: r3(Math.max(-1.6, Math.min(1.6, m.pitch))), tool, r, s: 6 };
    const R = yield* this.yeParca(p, b, num(m.h) ? m.h : -1); if (!R) return { no: 'bos' }; if (!R.no) p.last = now; return R;
  }
  // Dogrulanmis lokma (elle ya da yetenekle), once canlilar: isirilan arac nesne olur, lokma onu keser. Bosa giderse null; yalniz arac kopmussa { no: 'bos', olaylar }
  ye(...a) { return bitir(this.yeParca(...a)); }
  *yeParca(p, b, h = -1) {
    const ca = this.nufus.isir(b, p.pid, h), can = ca.canli.length && this.canliYe(ca), dogan = ca.dogum.map(e => this.dogur(e)); if (dogan.length) this.firlat(dogan, ca.dogum);
    const res = can && b.r < .9 ? bosSonuc() : yield* this.world.biteParca(b), bos = !res.objs.length && !res.box; this.nufus.sonra(b, res, p.pid); const olaylar = [...can ? [can] : [], ...dogan];
    if (bos && !can) return dogan.length ? { no: 'bos', olaylar } : null; // dunya degistiyse, hacmi yok denecek kadar azsa bile kayda gecmeli
    yield; if (!bos) { this.bites.push(b); this.no++; this.fizik.after(res, b, p.pos); if (res.box) this.hollow = true; olaylar.push(b); } return this.sonuc(p, b, res, ca, olaylar, !bos);
  }
  // Butun olarak yutulan nesneler (ayak alti, hortum, zipkin...). cev: {c, r} verilirse oradaki canlilar da gider
  yut(p, ids, nasil, cev = null) {
    const e = { k: 'yut', ids: ids.filter(id => { const o = this.world.objects[id]; return o && !o.gone; }) }, ca = cev ? this.nufus.isir(cev, p.pid, -1, true) : HIC, can = ca.canli.length && this.canliYe(ca), var_ = e.ids.length > 0; if (nasil) e.n = nasil; if (!var_ && !can) return null;
    const res = var_ ? this.world.play(e) : bosSonuc(); if (var_) { this.bites.push(e); this.no++; this.fizik.after(res, e, p.pos); } return this.sonuc(p, e, res, ca, [...can ? [can] : [], ...var_ ? [e] : []], var_);
  }
  sonuc(p, b, res, ca, olaylar, dunya) {
    const st = this.player(p.pid), size = this.size, yut = b.k === 'yut', can = ca.canli.length > 0; res.vol += ca.hacim; for (const [, no] of ca.canli) res.parts.push([ca.hacim / ca.canli.length, TURLER[no].lezzet ?? 1, null]);
    const yer = b.c || p.pos; this.kalan.ye(yer[0], yer[2], res.vol); const felled = this.fizik.felled.splice(0).length;
    const [, flavor, obj] = res.parts[0], what = obj ? obj.p.type.name : can ? TURLER[ca.canli[0][1]].yazi : 'zemin';
    const fresh = [...new Set(res.parts.map(q => q[1]))].filter(f => !st.flavors.includes(f));
    st.flavors.push(...fresh); if (!yut) st.bites++; const sk0 = st.sk || 0; this.yet.kazan(p, st, res, fresh, size); const kombo = can ? this.yet.canli(p, ca.canli, size) : 0; this.gorev?.lokma(p, st, b, res, felled, ca.canli, kombo);
    const kat = seriKat((st.seri || 1) - 1, st.up), kcal = Math.max(1, Math.round(res.vol * KCAL * kat)); if (this.gorev) this.gorev.pr += res.vol * (kat - 1); st.kcal += kcal;
    if (kcal > st.best) { st.best = kcal; st.bestName = what; }
    const before = size, after = this.size; // gorev odulleri ayri iletiyle gelir
    if (this.world.ratio >= FINISH) this.done = true;
    return { b, olaylar, dunya, canli: can ? ca.canli : undefined, kombo: can && kombo > 1 ? kombo : undefined, kcal, flavor, fresh, what, gone: res.gone.length, felled, size: after, seri: st.seri || 1, seker: Math.round((st.sk || 0) - sk0) || undefined, points: pointsAt(after) - pointsAt(before), eaten: this.world.eaten, ratio: this.world.ratio, done: this.done };
  }
  // Butun yutulan canlilarin hacmi gunluge tek olay olarak girer
  canliYe(ca) { const e = { k: 'can', v: Math.round(ca.hacim * 1e4) / 1e4 }; this.world.play(e); this.bites.push(e); this.no++; return e; }
  // Giderken isirilan arac hizini korur
  firlat(L, D) { L.forEach((e, i) => { const h = D[i].hiz, o = this.world.objects[e.id]; if (h && o && !o.gone) this.fizik.it(o, h[0], 0, h[1]); }); }
  upgrade(pid, key, dir) {
    const { up } = this.player(pid);
    if (!Object.hasOwn(UPGRADES, key)) return null;
    if (dir > 0 && (up[key] || 0) < RANKS && spent(up) < this.points) up[key] = (up[key] || 0) + 1;
    else if (dir < 0 && up[key] > 0) up[key]--;
    else return null;
    return up;
  }
  awards() {
    const all = Object.values(this.stats).filter(s => s.bites > 0), top = f => all.slice().sort((a, b) => f(b) - f(a))[0];
    if (!all.length) return [];
    const a = top(s => s.kcal), b = top(s => s.best), c = top(s => s.flavors.length), d = top(s => s.bites);
    return [
      { title: 'Pasta canavarı', name: a.name, note: a.kcal + ' kcal', kcal: a.kcal },
      { title: 'En büyük lokma', name: b.name, note: b.bestName, kcal: b.best },
      { title: 'Ofis gurmesi', name: c.name, note: c.flavors.length + ' lezzet tattı' },
      { title: 'Durmak bilmeyen', name: d.name, note: d.bites + ' lokma' }];
  }
}
