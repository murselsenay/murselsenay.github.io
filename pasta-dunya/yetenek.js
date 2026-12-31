// Sunucu: alet yetenekleri, Şeker, dükkân, ayak altinda yutma. Istemci yalniz "bastim, surdum, biraktim" der; mesafe, sure ve bedel burada denetlenir.
// Butun yeme game.ye() / game.yut() kapisindan gecer. Gidecekler: yayin(sonuc, oyuncu) lokma, soyle(ileti) herkese, ozel(oyuncu, ileti) tek kisiye; server.js baglar.
//   istemci -> { t: 'yet', a: 'bas' | 'sur' | 'yer' | 'bit' | 'yakala' | 'in' | 'vur', k: alet, ... }   { t: 'al', n: 'yet' | 'esya', k, ... }
//   sunucu  -> { t: 'yet', by, a, k, lv, ... } (goruntu icin herkese)   { t: 'cuzdan', sk, yt, hazir, et } (yalniz sahibine)
import { TOOLS, EYE, RANKS, biteRadius, reachOf } from './shared/rules.js';
import { YET, ESYA, SEKER, SPAT, PENCE, BASAMAK, bedel, nesneSeker } from './shared/yetenek.js';
import { biteFrame, PLATE_Y } from './shared/world.js';
import { sarf, sark } from './shared/kure.js';
import { TURLER } from './shared/canlilar.js';

const { hypot, max, min, sin, cos, atan2, asin, PI, round, abs, sqrt, cbrt } = Math;
const r3 = v => round(v * 1000) / 1000, vek = v => Array.isArray(v) && v.length >= 3 && v.length <= 4 && v.every(q => typeof q === 'number' && abs(q) < 1e5), say = v => typeof v === 'number' && Number.isFinite(v);
const NO = Object.fromEntries(TOOLS.map((t, i) => [t.id, i]));

export class Yetenek {
  constructor(game) {
    this.g = game; this.w = game.world; this.d = new Map(); this.sira = []; this.ziyafet = null; this.kac = 1; this.yayin = this.soyle = this.ozel = () => {}; this.saat = () => Date.now(); this.t = 0;
    const T = game.kind >= 7; this.fark = T ? sarf : d => d; this.yeri = T ? sark : v => v;
  }
  durum(p) { let d = this.d.get(p.pid); if (!d) this.d.set(p.pid, d = { hazir: {}, akt: null, et: {} }); return d; }
  // --- Etkiler: lokma carpani ve yeme hizi ---
  etki(p, k) { return (this.d.get(p.pid)?.et[k] || 0) > this.saat(); }
  kat(p) { return (this.ziyafet && this.ziyafet.bit > this.saat() ? this.ziyafet.kat : 1) * (this.etki(p, 'dev') ? ESYA.dev.kat : 1); }
  hizli(p) { return (this.ziyafet && this.ziyafet.bit > this.saat() ? YET.altin.hizli : 1) * (this.etki(p, 'enerji') ? ESYA.enerji.bilek : 1); }
  // --- Şeker ---
  seker(st, n) { st.sk = (st.sk || 0) + n; return n; }
  // Bir lokmanin ya da yutmanin kazandirdigi
  kazan(p, st, res, taze, S) {
    let n = .25; for (const o of res.gone) if (!o.from) n += nesneSeker(o.p.volume, S); else n += .2;
    n += taze.length * SEKER.yeniLezzet; this.seker(st, n); this.cuzdan(p);
  }
  // Yenen insan, arac... Ardi ardina gelirse kombo buyur (4 sn), Şeker en cok 3 kat. Dev boyda ufak canli az kazandirir
  canli(p, L, S) { const d = this.durum(p), t = this.saat(); d.kombo = t - (d.komboT || 0) < 4000 ? d.kombo + L.length : L.length; d.komboT = t; const kat = min(3, 1 + d.kombo * .05); let n = 0; for (const [, no] of L) { const T = TURLER[no]; n += (SEKER[T.sinif] || 1) * min(1, max(.15, cbrt(T.vol || 20) * 5 / S)); } this.seker(this.g.player(p.pid), n * kat); this.cuzdan(p); return d.kombo; }
  // Gorev odulleri takima gider (rozet sahibine)
  odul(m) { const n = SEKER[m.k] || 0; if (!n) return 0; if (m.pid) this.seker(this.g.player(m.pid), n); else for (const s of Object.values(this.g.stats)) this.seker(s, n); this.hepsi = true; return n; }
  cuzdan(p) { this.durum(p).yeni = true; }
  cuzdanOku(p) { const st = this.g.player(p.pid), d = this.durum(p), t = this.saat(), kalan = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v > t).map(([k, v]) => [k, round(v - t)])); return { t: 'cuzdan', sk: Math.floor(st.sk || 0), yt: st.yt || {}, hazir: kalan(d.hazir), et: kalan(d.et), zi: this.ziyafet && this.ziyafet.bit > t ? { kat: this.ziyafet.kat, ms: round(this.ziyafet.bit - t) } : null }; }
  al(p, m, ps = []) { // dukkan
    const st = this.g.player(p.pid), S = this.g.size; st.yt ||= {};
    if (m.n === 'yet') { if (!Object.hasOwn(YET, m.k)) return; const b = st.yt[m.k] || 0, f = bedel(m.k, b); if (b >= BASAMAK || S < TOOLS[NO[m.k]].at || (st.sk || 0) < f) return; st.sk -= f; st.yt[m.k] = b + 1; this.ozel(p, { t: 'alindi', n: 'yet', k: m.k, lv: b + 1 }); }
    else if (m.n === 'esya') {
      if (!Object.hasOwn(ESYA, m.k)) return; const E = ESYA[m.k], f = E.bedel(S); if ((st.sk || 0) < f) return; const d = this.durum(p), t = this.saat();
      if (m.k === 'bilet') {
        let at = null; if (say(m.kim)) { const q = ps.find(q => q.id === m.kim && q !== p); if (q) at = [q.pos[0], q.pos[1], q.pos[2]]; } else { const B = (this.w.plan.bolgeler || []).find(b => b.id === m.yer); if (B) at = [B.x, null, B.z]; } if (!at) return;
        const a = this.saat() % 628 / 100, R = S * 1.6, x = this.yeri(at[0] + cos(a) * R), z = this.yeri(at[2] + sin(a) * R); this.ozel(p, { t: 'isin', p: [r3(x), r3(this.w.floorAt(x, z, at[1] === null ? 75 : at[1] + S * 2, .3)), r3(z)] });
      } else if (m.k === 'konfeti') this.soyle({ t: 'yet', by: p.id, a: 'konfeti', c: p.pos.map(r3) }); else { d.et[m.k] = max(d.et[m.k] || 0, t) + E.sure * 1000; this.soyle({ t: 'yet', by: p.id, a: 'esya', k: m.k, sure: E.sure }); }
      st.sk -= f; this.ozel(p, { t: 'alindi', n: 'esya', k: m.k });
    }
    this.cuzdan(p);
  }
  // --- Yetenek iletileri ---
  r(p, tool) { return biteRadius(this.g.size, this.g.pace, this.g.player(p.pid).up, this.kac) * this.kat(p); }
  uz(p, c) { return hypot(this.fark(c[0] - p.pos[0]), c[1] - p.pos[1] - EYE * this.g.size, this.fark(c[2] - p.pos[2])); }
  ye(p, b) { b.c = [this.yeri(b.c[0]), b.c[1], this.yeri(b.c[2])].map(r3); b.yaw = r3(b.yaw); b.pitch = r3(max(-1.6, min(1.6, b.pitch))); b.r = r3(b.r); if (b.e) b.e = b.e.map(r3); b.s = 6; const R = this.g.ye(p, b); if (R) this.yayin(R, p); return R?.no ? null : R; }
  yut(p, ids, nasil, cev = null) { if (!ids.length && !cev) return null; const R = this.g.yut(p, ids, nasil, cev); if (R) this.yayin(R, p); return R; }
  sonra(ms, fn) { this.sira.push([this.saat() + ms, fn]); this.sira.sort((a, b) => a[0] - b[0]); }
  hazirla(p, k, sn) { const d = this.durum(p); d.hazir[k] = this.saat() + sn * 1000; this.cuzdan(p); }
  // Buyuklugu m'den (yari boy) kucuk, (x, z) cevresindeki nesneler; yakindan uzaga
  ufak(x, z, R, m, ek = () => true) { const L = []; for (const o of this.w.near(x, z, R)) { if (o.gone || o.t === 'zemin' && o.root) continue; const d = hypot(this.fark(o.wx - x), this.fark(o.wz - z)); if (d < R && max(o.ax, o.ay, o.az) < m && ek(o)) L.push([d, o]); } return L.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).map(q => q[1]); }
  zemin(x, z, y) { return this.w.floorAt(this.yeri(x), this.yeri(z), y, .2); }

  gelen(p, m, ps = []) {
    if (this.g.done || !Object.hasOwn(YET, m.k || '')) return; if (m.a === 'in') return this.inis(p, m); const d = this.durum(p), A = d.akt, st = this.g.player(p.pid), lv = (st.yt?.[m.k] || 0) - 1, Y = YET[m.k], S = this.g.size, t = this.saat(); this.kac = max(1, ps.length || 1);
    if (m.a === 'bas') {
      const yok = n => this.ozel(p, { t: 'yet', a: 'yok', k: m.k, n }); if (lv < 0 || S < TOOLS[NO[m.k]].at) return yok('kilitli'); if ((d.hazir[m.k] || 0) > t + 120) return yok('bekle'); if (A) this.bitir(p);
      d.akt = { k: m.k, lv, t, son: t, r: r3(this.r(p)) }; if (this['b_' + m.k](p, m, d.akt, Y, S) === false) { d.akt = null; return yok('uzak'); }
      if (Y.tus === 'dokun') { d.akt = m.k === 'spatula' || m.k === 'yildiz' ? d.akt : null; this.hazirla(p, m.k, Y.bekle[lv]); }
    } else if (A && A.k === m.k) { if (m.a === 'bit') this.bitir(p, m); else this['s_' + m.k]?.(p, m, A, Y, S); }
  }
  bitir(p, m = {}) { const d = this.durum(p), A = d.akt; if (!A) return; d.akt = null; const Y = YET[A.k], gecen = (this.saat() - A.t) / 1000; this['e_' + A.k]?.(p, m, A, Y, this.g.size, gecen); if (Y.tus !== 'dokun') this.hazirla(p, A.k, Y.bekle[A.lv] * (Y.tus === 'basili' ? max(.25, min(1, gecen / Y.sure[A.lv])) : 1)); this.soyle({ t: 'yet', by: p.id, a: 'bit', k: A.k }); }
  goster(p, A, ek) { this.soyle({ t: 'yet', by: p.id, a: 'bas', k: A.k, lv: A.lv, r: A.r, ...ek }); }
  nisan(p, m, uzak) { return vek(m.c) && say(m.yaw) && say(m.pitch) && this.uz(p, m.c) <= uzak; }

  // Zıpkın: catal ucar, varinca ya butun ceker ya da parca soker
  b_catal(p, m, A, Y, S) {
    if (!this.nisan(p, m, Y.menzil[A.lv] * S * 1.15 + 2)) return false; const c = m.c.map(r3), tf = .1 + this.uz(p, c) / S * .035, f = biteFrame(m.yaw, m.pitch).f; this.goster(p, A, { c, tf });
    this.sonra(tf * 1000, () => {
      const R = A.r * Y.kat[A.lv], kucuk = this.ufak(c[0], c[2], S * .2 + 1, S * (.42 + .16 * A.lv), o => o.t !== 'zemin' && this.w.objDist(o, c[0] + f[0] * .12 * S, c[1] + f[1] * .12 * S, c[2] + f[2] * .12 * S) < .06 * S)[0];
      if (kucuk) this.yut(p, [kucuk.id], 'zipkin'); else this.ye(p, { c: c.map((q, i) => q + f[i] * R * .3), yaw: m.yaw, pitch: m.pitch, tool: NO.catal, r: R, z: 'catal' });
    });
  }
  // Mancınık: ucusu istemci yapar; kalkista (ve 3. basamakta iniste) kasik izi kalir
  b_kasik(p, m, A) { this.goster(p, A, {}); }
  e_kasik(p, m, A, Y, S, gecen) { if (gecen < .12) return; const k = min(1, gecen / .9), r = A.r * 1.35; this.durum(p).ucus = { t: this.saat(), lv: A.lv, r: A.r }; this.soyle({ t: 'yet', by: p.id, a: 'firla', k: 'kasik', g: r3(k) }); this.ye(p, { c: [p.pos[0], this.zemin(p.pos[0], p.pos[2], p.pos[1] + S * .4) - r * .1, p.pos[2]], yaw: 0, pitch: -1.57, tool: NO.kasik, r, z: 'kasik' }); }
  inis(p, m) { const d = this.durum(p), U = d.ucus; if (!U || U.lv < 2 || !vek(m.c) || this.uz(p, m.c) > 4 * this.g.size || this.saat() - U.t > 8000) return; d.ucus = null; this.ye(p, { c: [m.c[0], m.c[1] - U.r * .3, m.c[2]], yaw: 0, pitch: -1.57, tool: NO.kasik, r: U.r * 2, z: 'kasik' }); }
  // Uzun dilim: zeminde ucu sana bakan kama; nesnede kek dilimi gibi, ucu icerde
  b_servis(p, m, A, Y, S) {
    if (!this.nisan(p, m, reachOf(S, this.g.player(p.pid).up) * 1.3 + S)) return false; const r = A.r, L = Y.boy[A.lv] * r, W = L * .3, yaw = m.yaw, f = [-sin(yaw), -cos(yaw)], nesne = !!m.o; this.goster(p, A, { c: m.c.map(r3), yaw: r3(yaw), L: r3(L), W: r3(W), o: nesne });
    this.sonra(330, () => {
      if (nesne) { const l = L * .62; this.ye(p, { c: [m.c[0] + f[0] * l * .44, m.c[1], m.c[2] + f[1] * l * .44], yaw, pitch: 0, tool: NO.servis, r, y: 'dilim', e: [-l, l * .5, r * 1.7], z: 'servis' }); return; }
      const a = S * .75, x0 = p.pos[0] + f[0] * a, z0 = p.pos[2] + f[1] * a, x1 = x0 + f[0] * L, z1 = z0 + f[1] * L, y0 = this.zemin(x0, z0, p.pos[1] + S), y1 = this.zemin(x1, z1, p.pos[1] + S * 1.5), eg = max(-.7, min(.7, atan2(y1 - y0, L))), D = r * 1.35;
      this.ye(p, { c: [(x0 + x1) / 2, (y0 + y1) / 2 - D * .72, (z0 + z1) / 2], yaw, pitch: eg, tool: NO.servis, r, y: 'dilim', e: [L, W, D], z: 'servis' });
    });
  }
  // Tepetaklak: butun nesne ya da kalin bir krep havalanir. Tam zamaninda yakalarsan bekleme sifirlanir
  b_spatula(p, m, A, Y, S) {
    if (!this.nisan(p, m, reachOf(S, this.g.player(p.pid).up) * 1.35 + S)) return false; const o = say(m.o) ? this.w.objects[m.o] : null, f = biteFrame(m.yaw, m.pitch).f; A.zin = this.durum(p).zin?.t > A.t - 400 ? this.durum(p).zin.n : 0;
    if (o && !o.gone && o.t !== 'zemin' && max(o.ax, o.ay, o.az) < S * .62 * Y.kat[A.lv] && this.uz(p, [o.wx, o.wy, o.wz]) < reachOf(S, this.g.player(p.pid).up) * 1.5 + S + o.rad) { A.id = o.id; this.goster(p, A, { id: o.id, zin: A.zin }); }
    else { const r = A.r * Y.kat[A.lv] * 1.1, yer = abs(m.pitch) > .45; this.goster(p, A, { c: m.c.map(r3), zin: A.zin }); this.ye(p, { c: m.c.map((q, i) => q + f[i] * r * .45), yaw: m.yaw, pitch: yer ? 0 : 1.57, tool: NO.spatula, r, y: 'krep', z: 'spatula' }); } // krebin ince yani yuzeye dik
    this.sonra(SPAT.son * 1000, () => { if (this.durum(p).akt === A) { this.durum(p).akt = null; if (A.id !== undefined) this.yut(p, [A.id], 'agiz'); } });
  }
  s_spatula(p, m, A) {
    if (m.a !== 'yakala') return; const g = (this.saat() - A.t) / 1000, d = this.durum(p); if (g < SPAT.bas - .08) return; d.akt = null; if (A.id !== undefined) this.yut(p, [A.id], 'agiz');
    const n = min(9, A.zin + 1), st = this.g.player(p.pid); d.zin = { n, t: this.saat() + 2500 }; this.seker(st, SEKER.kapis * n * .5); this.hazirla(p, 'spatula', .15); this.soyle({ t: 'yet', by: p.id, a: 'kapti', k: 'spatula', zin: n, sk: round(SEKER.kapis * n * .5) });
  }
  // Sür-kes: her ileti yolun bir parcasi. c: parcanin ortasi, e: iki ucu arasindaki fark (yerel eksenlerde)
  b_pizza(p, m, A, Y) { A.kova = 3; this.goster(p, A, {}); }
  s_pizza(p, m, A, Y, S) {
    if (m.a !== 'sur' || !vek(m.c) || !vek(m.e) || !say(m.yaw) || !say(m.pitch)) return; const t = this.saat(); if (t - A.t > Y.sure[A.lv] * 1000 + 400) return this.bitir(p);
    A.kova = min(4, A.kova + (t - A.son) / 1000 * 16); A.son = t; if (A.kova < 1) return; A.kova--; const L = hypot(...m.e.slice(0, 3)); if (L > A.r * 9 + .5 || this.uz(p, m.c) > reachOf(S, this.g.player(p.pid).up) * 1.35 + S * 1.5 + L) return;
    this.ye(p, { c: m.c, yaw: m.yaw, pitch: m.pitch, tool: NO.pizza, r: A.r, y: 'sur', e: [m.e[0], m.e[1], m.e[2], Y.en[A.lv]], n: Y.cift[A.lv], z: 'pizza' });
  }
  // Top yağmuru: aycicegi dizilimi
  b_dondurma(p, m, A, Y, S) {
    if (!this.nisan(p, m, S * 9 + 3)) return false; const L = [], r = A.r * 1.12; for (let i = 0; i < Y.n[A.lv]; i++) { const a = i * 2.39996 + m.yaw, R = r * 2.05 * sqrt(i), x = m.c[0] + cos(a) * R, z = m.c[2] + sin(a) * R, y = this.zemin(x, z, m.c[1] + S * 5); if (y > PLATE_Y + .3) L.push([r3(x), r3(y), r3(z)]); } if (!L.length) return false;
    const T = L.map((_, i) => 620 + i * 125); this.goster(p, A, { L, T, r: r3(r) }); L.forEach((c, i) => this.sonra(T[i], () => this.ye(p, { c: [c[0], c[1] - r * .55, c[2]], yaw: 0, pitch: -1.57, tool: NO.dondurma, r, z: 'dondurma' })));
  }
  // Matkap: basili tutuldukca ilerler
  b_burgu(p, m, A, Y, S) { if (!this.nisan(p, m, reachOf(S, this.g.player(p.pid).up) * 1.35 + S)) return false; A.f = biteFrame(m.yaw, m.pitch).f; A.yaw = m.yaw; A.pitch = m.pitch; A.c = m.c.slice(0, 3); A.R = A.r * Y.kat[A.lv]; A.d = 0; A.sonraki = A.t + 200; A.bos = 0; this.goster(p, A, { c: m.c.map(r3), yaw: r3(m.yaw), pitch: r3(m.pitch), r: r3(A.R) }); }
  // Süpürme: yarim daire oluk + icindeki ufak nesneler
  b_kepce(p, m, A, Y, S) {
    if (!say(m.yaw)) return false; const r = A.r * Y.kat[A.lv], R = S * 1.15 + r * 1.2, ac = Y.aci[A.lv] * PI / 180, n = max(5, round(ac * R / (r * 1.8))), P = [], o = p.pos.slice();
    for (let i = 0; i <= n; i++) { const a = m.yaw + ac / 2 - ac * i / n, x = o[0] - sin(a) * R, z = o[2] - cos(a) * R; P.push([x, this.zemin(x, z, o[1] + S * .9), z]); }
    const top = p.pos[1], T = i => 170 + 420 * i / n; this.goster(p, A, { yaw: r3(m.yaw), R: r3(R), ac: r3(ac), r: r3(r) });
    for (let i = 0; i < n; i++) this.sonra(T(i + .5), () => {
      const a = P[i], b = P[i + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + r * .35, (a[2] + b[2]) / 2];
      this.yut(p, this.ufak(c[0], c[2], r * 2.4 + S * .3, S * .4, q => abs(q.wy - top - S * .4) < S).slice(0, 8).map(q => q.id), 'agiz'); if (abs(u[1]) < r * 3) this.ye(p, { c, yaw: 0, pitch: 0, tool: NO.kepce, r, y: 'oluk', e: [u[0], u[1], -u[2]], z: 'kepce' });
    });
  }
  // Hortum: merkezi nisanla gezer, cevresindeki kucukleri tek tek ceker
  b_cirpici(p, m, A, Y, S) { if (!this.nisan(p, m, (Y.menzil[A.lv] + 2) * S)) return false; A.c = m.c.map(r3).slice(0, 3); A.sonraki = A.t + 260; A.kaz = A.t + 420; A.say = 0; this.goster(p, A, { c: A.c }); }
  s_cirpici(p, m, A, Y, S) { if (m.a !== 'yer' || !vek(m.c) || this.uz(p, m.c) > (Y.menzil[A.lv] + 2) * S) return; const dx = this.fark(m.c[0] - A.c[0]), dz = this.fark(m.c[2] - A.c[2]), l = hypot(dx, dz), k = l > S * 1.6 ? S * 1.6 / l : 1; A.c = [r3(A.c[0] + dx * k), r3(m.c[1]), r3(A.c[2] + dz * k)]; this.soyle({ t: 'yet', by: p.id, a: 'yer', k: 'cirpici', c: A.c }); }
  // Meteor: sicrayisi istemci yapar, inince 'vur' der
  b_yildiz(p, m, A) { this.goster(p, A, {}); }
  s_yildiz(p, m, A, Y, S) {
    if (m.a !== 'vur') return; const g = this.saat() - A.t; this.durum(p).akt = null; if (g < 350 || g > 6000 || !vek(m.c) || this.uz(p, m.c) > 7 * S) return; const r = A.r * Y.kat[A.lv]; this.soyle({ t: 'yet', by: p.id, a: 'vur', k: 'yildiz', c: m.c.map(r3), r: r3(r), yaw: say(m.yaw) ? r3(m.yaw) : 0 });
    this.yut(p, this.ufak(m.c[0], m.c[2], r * 2.2, S * .4).slice(0, 24).map(q => q.id), 'agiz'); this.ye(p, { c: [m.c[0], m.c[1] - r * .55, m.c[2]], yaw: say(m.yaw) ? m.yaw : 0, pitch: -1.57, tool: NO.yildiz, r, z: 'yildiz' });
  }
  // Çekiş: ne kadar gerildigine sunucu bakar
  b_pence(p, m, A, Y, S) { if (!this.nisan(p, m, reachOf(S, this.g.player(p.pid).up) * 1.35 + S)) return false; A.m = m; this.goster(p, A, { c: m.c.map(r3) }); }
  e_pence(p, m, A, Y, S, g) { if (g < .15) return; const tam = g > PENCE[0] - .07 && g < PENCE[1] + .07, k = tam ? 1.2 : g < PENCE[0] ? .55 + .45 * g / PENCE[0] : .8, r = A.r * Y.kat[A.lv] * k, f = biteFrame(A.m.yaw, A.m.pitch).f; if (tam) this.seker(this.g.player(p.pid), 8); this.soyle({ t: 'yet', by: p.id, a: 'kopar', k: 'pence', tam, g: r3(k) }); this.ye(p, { c: A.m.c.map((q, i) => q + f[i] * r * .55), yaw: A.m.yaw, pitch: A.m.pitch, tool: NO.pence, r, y: 'cekis', z: 'pence' }); }
  // Ziyafet: herkese
  b_altin(p, m, A, Y) { const sn = Y.sure[A.lv]; this.ziyafet = { bit: this.saat() + sn * 1000, kat: Y.kat[A.lv] }; this.goster(p, A, { sure: sn, kat: Y.kat[A.lv] }); this.hepsi = true; }

  // --- Saat: 50 ms'de bir ---
  tik(ps) {
    if (this.g.done) return; const t = this.saat(), S = this.g.size; this.kac = max(1, ps.length);
    while (this.sira.length && this.sira[0][0] <= t) { const [, fn] = this.sira.shift(); try { fn(); } catch (e) { console.log('Yetenek:', e); } }
    for (const p of ps) {
      const d = this.durum(p), A = d.akt; if (A) { const Y = YET[A.k], g = (t - A.t) / 1000;
        if (A.k === 'burgu') while (d.akt === A && t >= A.sonraki) this.delik(p, A);
        if (A.k === 'cirpici') {
          if (t >= A.sonraki) { A.sonraki = t + 130; const M = Y.menzil[A.lv] * S * .62, L = this.ufak(A.c[0], A.c[2], M, S * Y.cek[A.lv], o => abs(o.wy - A.c[1]) < S * 2.5).slice(0, 2 + A.lv); A.say += L.length; this.yut(p, L.map(o => o.id), 'hortum', { c: A.c, r: M * .5 }); }
          if (t >= A.kaz) { A.kaz = t + 480; this.ye(p, { c: [A.c[0], A.c[1] - A.r * .1, A.c[2]], yaw: g * 2.1 % 6.28, pitch: -1.57, tool: NO.cirpici, r: A.r * 1.1, z: 'cirpici' }); }
        }
        if (Y.sure && Y.tus === 'basili' && g > Y.sure[A.lv] + .1 || Y.tus === 'sarj' && g > 6 || A.k === 'yildiz' && g > 8) this.bitir(p);
      }
    }
    if (t - this.t > 240) { this.t = t; for (const p of ps) this.ayak(p, S); }
    for (const p of ps) { const d = this.durum(p); if (d.yeni && t - (d.gitti || 0) > 240 || this.hepsi) { d.yeni = false; d.gitti = t; this.ozel(p, this.cuzdanOku(p)); } } this.hepsi = false;
  }
  delik(p, A) {
    A.sonraki += 150; const c = A.c.map((q, i) => q + A.f[i] * (A.d + A.R * .9)); A.d += A.R * 1.7; if (c[1] < PLATE_Y - A.R) return this.bitir(p);
    const R = this.ye(p, { c, yaw: A.yaw, pitch: A.pitch, tool: NO.burgu, r: A.R, z: 'burgu' }); if (!R && ++A.bos > 6) this.bitir(p);
  }
  // Ayak altinda kalan ufak seyler yururken kendiliginden yenir
  ayak(p, S) {
    if (S < 1.7) return; const d = this.durum(p), q = d.ayak; d.ayak = p.pos.slice(); if (!q || hypot(this.fark(p.pos[0] - q[0]), this.fark(p.pos[2] - q[2])) < S * .08) return;
    const L = this.ufak(p.pos[0], p.pos[2], S * .5, S * .13, o => o.wy > p.pos[1] - S * .35 && o.wy < p.pos[1] + S * .3).slice(0, 10); this.yut(p, L.map(o => o.id), 'ayak', S > 5 ? { c: p.pos.slice(), r: S * .22 } : null); // insanlar 5 boydan sonra ayak altinda
  }
}
