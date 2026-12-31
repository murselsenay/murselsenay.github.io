// Harita 7'nin esyalari: yapilar, raylar, sokaklar, bahceler, tarlalar, kir. Bolgelere ozgu sahneler harita7sahne.js'te.
// Yalniz dunya pisirilirken calisir. Her sey tek kapidan (koy) gecer: yola, raya, suya, yaya hattina, baska nesneye degen konmaz.
import { BOLGE, BAK, KIRAZ, TARLA, KOPRU, DOGUS } from './harita7veri.js';
import { BOY, YARI, sarf, sark } from './kure.js';
import { sahneler } from './harita7sahne.js';
const { abs, max, min, sin, cos, atan2, floor, round, PI } = Math, P = PI, Q = PI / 2;
export const ISKELEY = -.28; // iskele ayaklari suyun dibine (-1.1) basar

// Sehirlerin sokagi: lamba araligi, agac turleri ve araligi, kaldirim esyasi (tur, agirlik) ve sikligi, kenara park olasiligi
const SOKAK = {
  kirinti: { lamba: 12, agac: ['mese6', 'akagac', 'hus', 'cinar'], ag: 11, sik: [2.6, 5], park: .6, L: [['cop6', 2], ['bank6', 2.4], ['musluk6', 1.2], ['posta6', 1.2], ['saksi6', 4], ['bisiklet', 2], ['koli', 2], ['duba6', 1], ['cicek1', 2], ['kasa6', 2], ['kap', .5]] },
  mahalle: { lamba: 14, agac: ['kirazagaci', 'akagac', 'hus'], ag: 13, sik: [3.6, 7], park: .5, L: [['cop6', 2], ['bank6', 1.6], ['posta6', 1.4], ['saksi6', 3], ['bisiklet', 2.4], ['cicek1', 3], ['cicek2', 2], ['koli', 1]] },
  istanbal: { lamba: 13, agac: ['selvi', 'akagac', 'cinar'], ag: 15, sik: [3, 6.4], park: .45, L: [['saksi6', 4], ['kafemasa', 1], ['cop6', 2], ['bank6', 2], ['fici', 1.2], ['kasa6', 2], ['cuval', 1.6], ['motosiklet', 1.6], ['sandalye6', 1.6], ['koli', 1.4], ['duba6', 1], ['posta6', .5]] },
  kekhattan: { lamba: 13, agac: ['hus', 'akagac'], ag: 13, sik: [2.8, 6], park: .75, L: [['musluk6', 3], ['parkmetre', 3], ['cop6', 3], ['posta6', 1.6], ['bank6', 1.6], ['duba6', 2], ['konteyner', 1], ['bisiklet', 1.4], ['koli', 1.4], ['saksi6', 2]] },
  parfe: { lamba: 11, agac: ['akagac', 'hus', 'selvi'], ag: 9.6, sik: [3.2, 7], park: .5, L: [['kafemasa', 1.6], ['saksi6', 4], ['cicek1', 3], ['bank6', 2.6], ['bisiklet', 2], ['cop6', 1.6], ['posta6', .7], ['sandalye6', 1.6]] },
  amsterbadem: { lamba: 13, agac: ['akagac', 'hus'], ag: 12, sik: [2.4, 5], park: 0, L: [['bisiklet', 8], ['saksi6', 3], ['lale', 4], ['bank6', 1.6], ['fici', 1], ['cop6', 1.4], ['posta6', .5]] },
  mocikyo: { lamba: 12, agac: ['kirazagaci'], ag: 12, sik: [2.8, 5.6], park: .4, L: [['duba6', 2], ['bisiklet', 3], ['motosiklet', 2.4], ['konteyner', 1], ['cop6', 2.4], ['koli', 2], ['saksi6', 2.4], ['kasa6', 1.6], ['posta6', 1]] },
  kahvire: { lamba: 17, agac: ['palmiye', 'palmiye', 'selvi'], ag: 15, sik: [3, 6.4], park: .25, L: [['cuval', 5], ['fici', 3], ['kasa6', 3], ['saksi6', 2], ['bank6', 1], ['koli', 1.4], ['sandalye6', 1.4]] },
  dondurmalp: { lamba: 13, agac: ['camkar'], ag: 13, sik: [4, 8], park: .2, L: [['kutuk', 3], ['bank6', 2], ['cop6', 1], ['kasa6', 1], ['kardanadam', 1.4], ['posta6', .6]] },
  liman: { lamba: 15, agac: [], ag: 99, sik: [3, 6], park: 0, L: [['palet', 4], ['fici', 4], ['koli', 3], ['duba6', 2], ['konteyner', 1], ['cuval', 1.4]] }
};
const KENAR = { 0: ['cali6', 'cicek2', 'kutuk', 'cicek2', 'mantar6', 'kaya1', 'cali6', 'balya6', 'cicek1', 'cicek1'], 4: ['kaktus', 'kaya1', 'cali6', 'cuval'], 5: ['kutuk', 'karkaya', 'kutuk', 'kardanadam'], 6: ['kaya1', 'kaktus', 'cali6', 'fici', 'kaktus'], 12: ['mantar6', 'kutuk', 'cali6', 'kaya1'] };
const ARABA = ['sedan', 'kompakt', 'pikap', 'kompakt', 'sedan', 'minibus'];

export function esyalar(G, seed) {
  const { rng, OLCU, olcu, tur, sekil, deger, daireKutu, boyunca, yakin, yollar, trenler, tramvay, roadDist, railDist, suDist, yuzey, yapilar, parsel, ag, len, dalga, KS } = G;
  const rand = rng(seed * 7919 + 7), T = new G.Tahta(), out = [], sorun = [], rs = (a, b) => a + rand() * (b - a), sec = L => L[floor(rand() * L.length)], r12 = () => floor(rand() * 12);
  const agir = L => { let w = rand() * L.reduce((s, q) => s + q[1], 0); for (const q of L) if ((w -= q[1]) < 0) return q[0]; return L[0][0]; };
  const yayaD = yakin(ag.yayalar.flatMap(y => y.p.slice(1).map((q, i) => [...y.p[i], ...q, .32])), 3), gemiD = yakin(ag.sabit.denizyolu.flatMap(d => { const o = olcu(d.tur), w = (o[3] - o[2]) / 2; return d.p.slice(1).map((q, i) => [...d.p[i], ...q, w]); }), 24);
  const yaz = (t, x, z, yaw, v, ek) => { const o = { t, x: sark(x), z: sark(z), yaw, v, ...ek }; out.push(o); return o; };
  const uz = (x, z, a, b) => len(sarf(x - a), sarf(z - b));
  // Bitki ortuye uyar: kizil toprakta ve colde kaktus, karda karli cam, kumsalda palmiye
  const YESIL = new Set(['mese6', 'cinar', 'akagac', 'hus', 'cam6', 'selvi', 'cicek1', 'cicek2', 'mantar6', 'cit_cali']);
  // k: {yol, su, ray, yaya, ust: hicbir sey sorulmaz, m: bosluk, sik: tac icice gecme, dy, y, kiyi: suya en az, oz: ortuye uymaz}
  const koy = (t0, x, z, yaw = 0, v = 0, k = 0) => {
    let t = tur(t0); if (!t) return null; if (t === 'bilbord') t = pano(x, z);
    if (YESIL.has(t) && !k.oz) { const y = yuzey(x, z), b = OLCU[t]; if (y === 6) t = b ? 'kaya1' : 'kaktus'; else if (y === 5) t = b ? 'kutuk' : 'camkar'; else if (y === 4) { if (b) return null; t = 'palmiye'; } }
    const q = sekil(t, x, z, yaw, k.m ?? .06);
    if (!k.ust) {
      if (!k.yol && deger(q, roadDist) < .12) return iz('yol', q); if (!k.ray && (deger(q, railDist) < .5 || q.tac && railDist(x, z) < q.tac + .3)) return iz('ray', q); if (!k.su && deger(q, suDist) < (k.kiyi ?? .6)) return iz('su', q); if (!k.yaya && deger(q, yayaD, .5) < 0) return iz('yaya', q);
      for (const [a, b, r] of ACIK) if (abs(sarf(x - a)) < 22 && abs(sarf(z - b)) < 22 && daireKutu(a, b, r, q)) return null; if (abs(x - DOGUS[0]) < 24 && abs(z - DOGUS[2]) < 24 && daireKutu(DOGUS[0], DOGUS[2], 1.5, q)) return null; if (!T.bos(q, k.sik)) return iz('dolu', q); }
    T.yaz(q); return yaz(t, x, z, yaw, v, k.dy ? { dy: k.dy } : k.y !== undefined ? { y: k.y } : undefined);
  };
  const ACIK = [...KIRAZ.map(q => [...q, 1.1]), ...Object.values(BAK).map(([a, b]) => [a, b, 1.6])]; // kiraz ve bakis yerleri bos kalir
  // Panonun yazisi durdugu yere en yakin sehrin
  const PANO = BOLGE.filter(q => OLCU['bilbord_' + q[0]]), pano = (x, z) => { let b = 'bilbord', m = 1e9; for (const q of PANO) { const d = uz(x, z, q[2], q[3]) / q[4]; if (d < m) { m = d; b = 'bilbord_' + q[0]; } } return b; };
  const IZ = globalThis.HARITA7_IZ, iz = (n, q) => { IZ?.push([q.t, round(q.x), round(q.z), n]); return null; }; // denetim: konamayanlar
  const zor = (...a) => { const o = koy(...a); if (!o && tur(a[0])) sorun.push([a[0], round(a[1]), round(a[2]), 'esya']); return o; };
  const lotH = new Map(), lk = v => floor((sark(v) + YARI) / 12); for (const p of parsel) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const o = (lk(p.x) + i) * 1000 + lk(p.z) + j; (lotH.get(o) || lotH.set(o, []).get(o)).push(p.q); } const lotta = (x, z) => (lotH.get(lk(x) * 1000 + lk(z)) || []).some(q => daireKutu(x, z, .2, q));
  // Kutu icine n tane: turler [ad, agirlik]
  const serp = (n, [a, b, c, d], uygun, L, k = {}) => { let s = 0; if (abs(a + c) > 90) n *= .78; for (let i = 0; i < n * (k.dene || 5) && s < n; i++) { const x = rs(a, c), z = rs(b, d); if (uygun && !uygun(x, z) || lotta(x, z)) continue; if (koy(agir(L), x, z, k.yaw ?? rand() * 6.283, r12(), k)) s++; } return s; };
  const yer = (x, z, yaw) => { const C = cos(yaw), S = sin(yaw); return (t, a, b, w = 0, v = 0, k) => koy(t, x + C * a + S * b, z - S * a + C * b, yaw + w, v, k); };
  const sira = (t, x0, z0, x1, z1, adim, yaw = 0, k) => { const l = len(x1 - x0, z1 - z0), n = max(1, round(l / adim)); for (let i = 0; i <= n; i++) koy(typeof t === 'string' ? t : t[i % t.length], x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, yaw, k?.v ?? i % 12, k); };
  const halka = (t, x, z, r, n, w = 0, k, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * 2 * P; koy(typeof t === 'string' ? t : t[i % t.length], x + sin(a) * r, z + cos(a) * r, a + w, i, k); } }; // w = 0: disari bakar
  const cit = (t, [x0, z0, x1, z1], adim, k = { m: -.05 }) => { const nx = round((x1 - x0) / adim), nz = round((z1 - z0) / adim); for (let i = 0; i < nx; i++) for (const z of [z0, z1]) koy(t, x0 + (i + .5) * (x1 - x0) / nx, z, 0, r12(), k); for (let i = 0; i < nz; i++) for (const x of [x0, x1]) koy(t, x, z0 + (i + .5) * (z1 - z0) / nz, Q, r12(), k); };
  const suda = (t0, x, z, a, v = 0, k) => { const t = tur(t0); if (!t) return null; const o = olcu(t), q = sekil(t, x, z, a, .2); if (gemiD(x, z) < (o[1] - o[0]) / 2 + .5 || deger(q, (X, Z) => -suDist(X, Z)) < .2) return null; return koy(t0, x, z, a, v, { su: 1, m: .3, yaya: 1, ...k }); };
  const iskele = (x, z, a, n) => { for (let i = 0; i < n; i++) koy('iskele6', x + sin(a) * (3 + i * 5.98), z + cos(a) * (3 + i * 5.98), a - Q, 0, { su: 1, yaya: 1, m: -.04, y: ISKELEY }); };
  const K = { G, koy, zor, serp, yer, sira, halka, cit, suda, iskele, rand, rs, sec, r12, agir, lotta, uz, yaz, T, yayaD, gemiD, ARABA };

  // --- Sabitler: ilk arac, yapilar, raylar -------------------------------------------------
  zor('sedan', 1.7, 3.2, 0, 0, { yol: 1 }); for (const o of yapilar) { T.yaz(sekil(o.t, o.x, o.z, o.yaw)); yaz(o.t, o.x, o.z, o.yaw, o.v, o.y === undefined ? undefined : { y: o.y }); }
  for (const r of trenler) { const n = round(r.boy / 11.86); for (let i = 0; i < n; i++) { const [a, b] = boyunca(r, r.boy * i / n), [c, d] = boyunca(r, r.boy * (i + 1) / n - 1e-6), dx = sarf(c - a), dz = sarf(d - b); koy('ray', a + dx / 2, b + dz / 2, atan2(-dz, dx), 0, { ust: 1 }); } }
  for (const r of tramvay) { const X = [min(...r.p.map(q => q[0])), max(...r.p.map(q => q[0]))]; for (const x of X) for (let z = -62; z < 118; z += 12) koy('ray', x, z, Q, 0, { ust: 1 }); }
  for (const r of trenler) for (const g of r.gecit) { const yaw = atan2(-g.v, g.u); for (const s of [-1, 1]) { const m = g.w + 1.2; koy('bariyer', g.x + g.u * s * 4.2 - g.v * s * m, g.z + g.v * s * 4.2 + g.u * s * m, yaw + Q, 0, { m: 0 }); koy('dur6', g.x - g.u * s * 6 - g.v * s * (m - .1), g.z - g.v * s * 6 + g.u * s * (m - .1), yaw + (s > 0 ? Q : -Q) + P, 0); } }
  // Garlarin peronu: ray ile bina arasi; onunde taksi, bisiklet, agac
  for (const r of trenler) for (const d of r.durak) { const o = yapilar.filter(o => o.t === tur('istasyon')).sort((a, b) => uz(a.x, a.z, d.x, d.z) - uz(b.x, b.z, d.x, d.z))[0]; if (!o || uz(o.x, o.z, d.x, d.z) > 30) continue; const f = yer(o.x, o.z, o.yaw), b = olcu(o.t); for (let a = -20, i = 0; a <= 20; a += 2.7, i++) f(['bank6', 'saksi6', 'koli', 'sokaklambasi', 'bank6', 'cuval', 'cop6'][i % 7], a, b[2] - .7, P, i, { m: .02 }); ['saksi6', 'bisiklet', 'bank6', 'koli', 'saksi6', 'bank6', 'bisiklet'].forEach((t, i) => f(t, i * 3 - 9, b[3] + .9, 0, r12())); for (const a of [-14.4, 14.4]) { f('sokaklambasi', a, b[3] + 1, 0, 0); f(sec(['mese6', 'akagac', 'hus']), a, -1, 0, 0); } for (const a of [-5, 5]) f('taksi', a, b[3] + 3.4, 0, r12()); }

  if (IZ) IZ.length = 0; sahneler(K); if (IZ) IZ.sahne = IZ.length;

  // --- Bahceli evler --------------------------------------------------------------------------
  const CIT = ['cit6', 'cit_cali', 'cit6', 'telcit'], CITB = [2.1, 2, 2.1, 2.6];
  for (const p of parsel) {
    const kir = p.t === 'dagevi', f = yer(p.x, p.z, p.yaw), { sd, a0, b0 } = p, o = olcu(p.t), on = b0 + o[3], arka = b0 + o[2], ct = floor(p.no / 5) % 4, cb = CITB[ct], ax = sd * 6.9;
    if (rand() < .74) f(kir ? 'pikap' : sec(ARABA), ax, rs(1.4, 4.4), -Q + (rand() < .3 ? P : 0), r12()); if (rand() < .3) f('kompakt', ax, -2.4, -Q, r12());
    f('posta6', ax - sd * 2.6, 8.05, 0, r12()); f('cop6', ax + sd * 2.2, 7.9, 0, r12());
    for (let a = -9.4 + cb / 2; a < 9.4; a += cb) if (abs(a - ax) > 1.9 + cb / 2 && abs(a - a0) > .95 + cb / 2) f(CIT[ct], a, 8.5, 0, 0, { m: -.05 });
    if (p.no % 3) for (let b = 8.2 - cb / 2; b > -9.6; b -= cb) f(CIT[ct], 9.4, b, Q, 0, { m: -.05 });
    for (const a of [-3.9, -2.2, 2.2, 3.9]) if (rand() < .85) f(sec(['cicek1', 'cali6', 'cicek2', 'cicek1']), a0 + a, on + .75, 0, r12()); for (const s of [-1, 1]) f('cali6', a0 + s * ((o[1] - o[0]) / 2 + .1), on + .9, 0, r12());
    f('koli', a0 + .8, on + .8, rand(), r12()); f('saksi6', a0 - 1.2, on + 1.2, 0, r12()); if (rand() < .55) f('bisiklet', a0 - sd * 3, on + 2.4, rs(-.4, .4), r12());
    f(kir ? 'cam6' : sec(['mese6', 'akagac', 'hus', 'kirazagaci', 'cinar']), -sd * 8, 6.6, rand() * 6, r12(), { sik: .5 });
    if (arka + 9.8 > 3.5) { const orta = (arka - 9.8) / 2, L = [['salincak', 'kaydirak'], ['masa6', 'sezlong'], ['kamelya', 'semsiye'], ['cadir6', 'masa6']][p.no % 4]; f(L[0], rs(-5, 5), orta + rs(-1, 1), sec([0, Q]), r12(), { m: .4 }); f(L[1], rs(-7, 7), orta + rs(-2, 2), sec([0, Q, P]), r12(), { m: .3 });
      for (let i = 0; i < 2; i++) f(sec(kir ? ['cam6', 'hus'] : ['mese6', 'akagac', 'hus', 'selvi']), rs(-7.4, 7.4), -rs(7.4, 9), rand() * 6, r12(), { sik: .55 });
      for (let i = 0; i < 4; i++) f(sec(['sandalye6', 'cicek2', 'cali6', 'kutuk', 'saksi6', 'kasa6', 'koli', 'cicek1', 'fici', kir ? 'balya6' : 'sandalye6', 'mantar6']), rs(-8.9, 8.9), rs(-9.6, arka - .8), rand() * 6.3, r12(), { m: .15 }); }
    for (let i = 0; i < 2; i++) f(sec(['cicek2', 'saksi6', 'cicek1', 'cali6', 'sandalye6']), rs(-9, 9), rs(on + 1.2, 7.8), rand() * 6.3, r12(), { m: .15 });
  }

  // --- Tarlalar ----------------------------------------------------------------------------------
  const ekin = ([x0, z0, x1, z1], t, dx, dz, renk) => { for (let z = z0 + 1.4, k = 0; z < z1 - 1; z += dz, k++) for (let x = x0 + 1.8; x < x1 - 1.6; x += dx) if (rand() < .95) koy(t, x, z, 0, renk ? floor(k / 2) : r12(), { m: 0 }); };
  for (const q of TARLA) { const t = q[4], [x0, z0, x1, z1] = q;
    if (t === 'lale') ekin(q, 'lale', 2.4, 3.3, 1); else if (t === 'misir') ekin(q, 'misir', 3.4, 4.1); else if (t === 'ayicicegi') ekin(q, 'ayicicegi', 3, 4.3); else if (t === 'cali6') ekin(q, 'cali6', 2.3, 3.4); else if (t === 'cicek') ekin(q, 'cicek1', 3, 3); else if (t === 'balya6') serp(22, q, null, [['balya6', 1]], { m: .9 });
    else { cit('cit6', [x0 - .4, z0 - .4, x1 + .4, z1 + .4], 2.12); serp(16, q, null, [['balya6', 3], ['cicek2', 3], ['cicek1', 1], ['fici', .6]], { m: .5 }); }
    if (t === 'misir' || t === 'ayicicegi') { koy('korkuluk', x0 - 1.8, (z0 + z1) / 2, Q, 0); koy('korkuluk', x1 + 1.8, z0 + (z1 - z0) * .3, -Q, 0); if (rand() < .6) koy('traktor', x1 + 4, z1 - 4, Q, r12()); serp(6, [x0 - 3, z1 + .4, x1 + 3, z1 + 3], null, [['cuval', 2], ['kasa6', 2], ['fici', 1]], {}); } }

  // --- Kavsaklar: isik ya da dur levhasi; her gelis yonunun saginda, durma cizgisinde ------------------
  for (const c of ag.kesisim) { const A = yollar[c.a], B = yollar[c.b]; if (A.tip === 2 || B.tip === 2) continue; const N = ag.graf.N.find(n => uz(n.x, n.z, c.x, c.z) < 4), [, , u, v] = boyunca(A, c.sa), [, , e, g] = boyunca(B, c.sb);
    for (const [dx, dz, y, o] of [[u, v, A, B], [-u, -v, A, B], [e, g, B, A], [-e, -g, B, A]]) { if (roadDist(c.x - dx * (o.w + 9), c.z - dz * (o.w + 9)) > -1) continue; if (!N?.isik && y.w > o.w && !y.tip) continue; for (const [g, m] of [[1.45, 1.7], [1.6, 2.2], [1.8, 2.8], [2.2, 3.4]]) { const x = c.x - dx * (o.w + m) - dz * (y.w + g), z = c.z - dz * (o.w + m) + dx * (y.w + g); if (N?.isik ? koy('trafik6', x, z, atan2(dz, -dx), 0, { m: .02 }) : koy('dur6', x, z, atan2(-dx, -dz), 0, { m: .02 })) break; } } }
  // --- Sokak boyu: lamba, agac, kaldirim esyasi, park etmis araclar ----------------------------------------
  const KK = new Map(); for (const c of ag.kesisim) for (const [n, s] of [[c.a, c.sa], [c.b, c.sb]]) (KK.get(n) || KK.set(n, []).get(n)).push(s);
  for (const y of yollar) { if (y.tip > 1) continue; const kent = !y.tip, st = SOKAK[y.sehir] || SOKAK.kirinti, kav = KK.get(y.no) || [], kop = s => y.ad === 'kopru' && s > KS[0] - KOPRU.inis && s < KS[1] + KOPRU.inis, bos = (s, g) => !kav.some(k => abs(k - s) < g || y.kapali && abs(abs(k - s) - y.boy) < g);
    const yan = (s, yn, g) => { const [x, z, u, v] = boyunca(y, s); return [x - v * yn * g, z + u * yn * g, atan2(-v, u)]; };
    for (let s = 5, i = 0; s < y.boy - 4; s += kent ? st.lamba : 23, i++) { if (kop(s)) continue; const yn = i % 2 ? 1 : -1, [x, z, a] = yan(s, yn, y.w + (kent ? 1.62 : 1.3)); if (kent || i % 2) koy('sokaklambasi', x, z, a + (yn > 0 ? P : 0), 0, { kiyi: .1 }); else koy('elektrikdiregi', ...yan(s, yn, y.w + 4.4)); }
    if (kent) {
      if (st.agac.length) for (const yn of [-1, 1]) for (let s = 4 + (yn > 0 ? st.ag / 2 : 0); s < y.boy - 3; s += st.ag) { if (kop(s)) continue; const [x, z, a] = yan(s, yn, y.w + 1.85); koy(st.agac[y.no % st.agac.length], x, z, a, floor(s) % 5, { sik: .5, m: 0, kiyi: .1 }) || (y.sehir === 'parfe' || y.sehir === 'istanbal') && koy('selvi', x, z, a, 0, { sik: .5, m: 0, kiyi: .1 }); }
      for (const yn of [-1, 1]) for (let s = 3; s < y.boy - 3; s += rs(...st.sik) * (y.sehir === 'kirinti' ? 1 : 1.75)) { if (kop(s)) continue; const t = agir(st.L), o = olcu(tur(t) || t), [x, z, a] = yan(s, yn, y.w + 1.27 + (o[3] - o[2]) / 2); koy(t, x, z, a + (yn > 0 ? P : 0), r12(), { m: .06, kiyi: .1 }); }
      if (y.w >= 4.4 && st.park) for (const yn of [-1, 1]) for (let s = 10 + rand() * 8; s < y.boy - 9; s += rs(6.4, 15)) { if (kop(s) || rand() > st.park || !bos(s, 13)) continue; const [x, z, a] = yan(s, yn, y.w - 1.12); if (len(x, z) < 12) continue; koy(y.sehir === 'kekhattan' && rand() < .45 ? 'taksi' : sec(ARABA), x, z, a + (yn > 0 ? 0 : P), r12(), { yol: 1, m: .02 }); }
    } else for (const yn of [-1, 1]) for (let s = 6; s < y.boy - 4; s += rs(6, 13)) { const [x, z, a] = yan(s, yn, y.w + rs(1.2, 5)), L = KENAR[yuzey(x, z)]; if (L) koy(sec(L), x, z, a + rand(), r12(), { m: .2 }); }
  }
  // Toprak yollarin kiyisi
  for (const y of yollar) if (y.tip === 2) for (const yn of [-1, 1]) for (let s = 4; s < y.boy - 4; s += rs(6, 13)) { const [x, z, u, v] = boyunca(y, s), g = y.w + rs(.9, 3); koy(sec(['cali6', 'cicek2', 'cicek1', 'kutuk', 'kaya1', 'balya6', 'mantar6']), x - v * yn * g, z + u * yn * g, rand() * 6, r12(), { m: .15 }); }

  // --- Kir ortusu: duz karelerde birer deneme; kumeler dalgalarla -----------------------------------------------
  const AR = 13, n = floor(BOY / AR), PIST = [[-92, -358, 242, -284], [-186, 664, 120, 736]], // pist cevresi bos kalir
     DOKU = {
    0: (k, r) => k > .5 ? (r < .5 ? sec(['mese6', 'akagac', 'hus', 'mese6', 'cinar']) : r < .8 ? sec(['cali6', 'cicek2', 'mantar6', 'kutuk']) : null) : r < .07 ? sec(['mese6', 'selvi', 'akagac']) : r < .3 ? sec(['cicek2', 'cicek1', 'cali6', 'cicek2', 'kaya1']) : null,
    12: (k, r) => r < .84 ? sec(['cam6', 'cam6', 'cam6', 'hus', 'akagac']) : sec(['mantar6', 'kutuk', 'cali6', 'kaya2']),
    5: (k, r) => k > .15 ? (r < .5 ? 'camkar' : r < .6 ? 'karkaya' : null) : r < .05 ? 'camkar' : r < .1 ? sec(['karkaya', 'kardanadam', 'kutuk']) : null,
    16: (k, r) => r < .2 ? 'selvi' : r < .6 ? sec(['cali6', 'balya6', 'kaya1', 'cali6']) : null, 17: (k, r) => r < .5 ? sec(['kaya1', 'kaya2', 'kaya1']) : null,
    4: (k, r) => r < .1 ? 'kaktus' : r < .17 ? sec(['kaya1', 'kaya1', 'kaya2']) : r < .2 ? 'cali6' : null,
    6: (k, r) => r < .2 ? 'kaktus' : r < .4 ? sec(['kaya1', 'kaya1', 'kaya2', 'cali6']) : r < .42 ? 'kaya3' : null };
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const x = (i + .5 + rs(-.42, .42)) * AR - YARI, z = (k + .5 + rs(-.42, .42)) * AR - YARI, r = rand(); if (suDist(x, z) < 1 || lotta(x, z) || G.yanar(x, z) && G.lavD(x, z) < 1.6) continue; const f = DOKU[yuzey(x, z)]; if (!f || G.kumsal(x, z) || PIST.some(q => G.kutu(x, z, q) < 0)) continue; const t = f(dalga(x, z, 19, 8) * dalga(x, z, -7, 23, 1) + .55 * dalga(x, z, 31, -37, 2) + .4, r); if (t) koy(t, x, z, rand() * 6.283, r12(), { sik: .66, m: .12 }); }
  G.esyaSorun = sorun; return out;
}
