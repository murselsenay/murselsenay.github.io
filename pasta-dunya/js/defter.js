// Gorev takibi, yol isareti, defter (J) ve dunyadaki altin kirazlar
import * as THREE from 'three';
import { HIKAYE, OLAY, ROZET, KIRAZ_PUAN, YAN_PUAN, yazi, sayac, tamam, hedef } from '../shared/gorev.js';
import { TOOLS, FLAVORS } from '../shared/rules.js';
import { ekran } from './kuregor.js';

const $ = id => document.getElementById(id), { min, max, hypot, sin, cos, atan2, abs } = Math;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const hex = c => '#' + c.toString(16).padStart(6, '0');
const SEKME = [['gorev', 'Görevler'], ['lezzet', 'Lezzetler'], ['alet', 'Aletler'], ['rozet', 'Rozetler'], ['kalan', 'Kalanlar']];

export class Defter {
  // d: { stage, world(), pos, size(), seen(), me() } canli degerler
  constructor(d) {
    this.d = d; this.g = null; this.tab = 'gorev'; this.yolT = 0; this.at = null; this.v = new THREE.Vector3(); this.kiraz(); this.isin();
    for (const [id, ad] of SEKME) { const b = el('button', 'tab', ad); b.type = 'button'; b.dataset.id = id; b.onclick = () => { this.tab = id; this.ciz(); }; $('tabs').append(b); }
  }
  bolgeAd = id => this.d.world()?.plan.bolgeler?.find(b => b.id === id)?.ad || id;
  // Sunucudan gelen durum
  al(g) {
    this.g = g; $('takip').hidden = !g; $('olay').hidden = !g?.olay; if (!g) { this.at = null; $('yol').hidden = true; return; }
    const H = HIKAYE[g.b], T = $('takip'); T.replaceChildren();
    if (H) { const h = el('div', 'bas'); h.append(el('b', '', H.ad), el('span', '', `${g.b + 1}/${HIKAYE.length}`)); T.append(h); H.is.forEach((s, k) => T.append(this.satir({ ...s, n: g.n[k] }, g.p[k]))); }
    else T.append(el('div', 'bas', 'Hikâye bitti, gerisi tatlı'));
    const Y = el('div', 'yanlar'); for (const y of g.yan) Y.append(this.satir(y, y.p, y.ok)); T.append(Y);
    if (g.olay) { const O = g.olay; $('olayad').textContent = OLAY[O.k].ad; $('olaynot').textContent = OLAY[O.k].not; $('olaysure').textContent = `${O.kalan} sn`; $('olaybar').style.width = min(100, O.p / O.n * 100) + '%'; $('olaybar').parentNode.hidden = O.k === 'altin'; }
    this.yolT = 0; if (!$('defter').hidden) this.ciz();
  }
  satir(i, p, ok = tamam(i, p)) { const e = el('div', 'is' + (ok ? ' ok' : '')); e.append(el('i'), el('span', '', yazi(i, this.bolgeAd)), el('b', '', ok ? '' : sayac(i, p))); return e; }
  // --- Defter sayfalari ---
  ciz() {
    for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.id === this.tab); const B = $('sayfa'), top = B.scrollTop, same = this.son === this.tab; this.son = this.tab; B.replaceChildren(...this['s_' + this.tab]()); B.scrollTop = same ? top : 0;
  }
  s_gorev() {
    const g = this.g; if (!g) return [el('p', '', 'Bu kasaba eski sürümden, görevler yeni oyunda açılır.')]; const out = [], H = HIKAYE[g.b];
    if (H) { const c = el('div', 'kart buyuk'); c.append(el('em', '', `Bölüm ${g.b + 1} / ${HIKAYE.length}`), el('h3', '', H.ad), el('p', '', H.not)); H.is.forEach((s, k) => c.append(this.satir({ ...s, n: g.n[k] }, g.p[k]))); c.append(el('p', 'odul', 'Ödül: 1 güçlendirme puanı ve boyunuz %5 artar')); out.push(c); }
    const y = el('div', 'kart'); y.append(el('h3', '', 'Yan görevler')); for (const q of g.yan) y.append(this.satir(q, q.p, q.ok)); y.append(el('p', 'odul', `Her biri boyunuzu %2 artırır. ${YAN_PUAN - g.yn % YAN_PUAN} tane daha bitirince 1 puan.`)); out.push(y);
    const top = this.d.world().plan.kirazlar?.length || 0, k = el('div', 'kart'); k.append(el('h3', '', 'Altın kirazlar'), el('p', '', `${g.kz.length} / ${top} bulundu. Kasabanın köşelerine saklandılar, yaklaşınca haritada parlarlar.`), el('p', 'odul', `Her ${KIRAZ_PUAN} kirazda 1 puan`)); out.push(k);
    if (g.b) { const b = el('div', 'kart'); b.append(el('h3', '', 'Biten bölümler')); const l = el('div', 'biten'); HIKAYE.slice(0, g.b).forEach(q => l.append(el('span', '', q.ad))); b.append(l); out.push(b); } return out;
  }
  s_lezzet() {
    const seen = this.d.seen(), W = this.d.world(), say = new Map(); for (const o of W.objects) if (o && !o.gone && !o.from && o.t !== 'zemin') { const f = o.p.type.flavor, m = say.get(f) || say.set(f, new Map()).get(f), k = o.p.type.name + '|' + (W.plan.bolge?.(o.wx, o.wz) || ''); m.set(k, (m.get(k) || 0) + 1); }
    const ip = f => { const m = say.get(f); if (!m) return 'Yerin altındaki katlarda'; const [k] = [...m].sort((a, b) => b[1] - a[1])[0], [ad, b] = k.split('|'); return `${ad[0].toLocaleUpperCase('tr') + ad.slice(1)}${b ? ', ' + this.bolgeAd(b) : ''}`; };
    const G = el('div', 'lezler'); FLAVORS.forEach(([ad, a, b, c], f) => { const on = seen.includes(f), e = el('div', 'lez' + (on ? '' : ' yok')), s = el('i'); s.style.background = `linear-gradient(${hex(b)} 0 22%,${hex(a)} 22% 52%,${hex(c)} 52% 62%,${hex(a)} 62%)`; e.append(s, el('b', '', on ? ad : 'Henüz tatmadın'), el('span', '', on ? 'Tattın' : ip(f))); G.append(e); });
    return [el('p', '', `${seen.length} / ${FLAVORS.length} lezzet tattın. Üst üste farklı lezzet yersen lokmaların seni daha çok büyütür.`), G];
  }
  s_alet() { const S = this.d.size(), I = this.d.icons(); return TOOLS.map((t, i) => { const on = S >= t.at, e = el('div', 'aletk' + (on ? '' : ' yok')), m = el('img'); m.src = I[i] || ''; m.alt = ''; const d = el('div'); d.append(el('b', '', t.name), el('span', '', on ? t.hint : `${String(t.at).replace('.', ',')}× boyda açılır`)); e.append(m, d, el('kbd', '', i < 9 ? i + 1 : i === 9 ? '0' : 'Q')); return e; }); }
  s_rozet() { const s = this.d.me() || {}, var_ = s.rz || [], G = el('div', 'rozler'); for (const [id, ad, not] of ROZET) { const e = el('div', 'roz' + (var_.includes(id) ? '' : ' yok')); e.append(el('b', '', ad), el('span', '', not)); G.append(e); } return [el('p', '', `${var_.length} / ${ROZET.length} rozet. Bunlar sana özel.`), G]; }

  s_kalan() { return this.d.kalan(); }

  // --- Dunyadaki kirazlar ve olay isini ---
  kiraz() {
    const G = this.grup = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xffb21e, metalness: 1, roughness: .16, emissive: 0xc46a00, emissiveIntensity: .9, envMapIntensity: 1.5 }), sap = new THREE.MeshStandardMaterial({ color: 0x5c8a2e, roughness: .6 });
    const s = new THREE.SphereGeometry(.2, 28, 20), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = hypot(x, z); p.setY(i, y - (y > 0 ? .07 * max(0, 1 - d / .13) : 0)); } s.computeVertexNormals();
    const tube = c => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c.map(q => new THREE.Vector3(...q))), 14, .012, 6);
    this.km = [[s, gold, -.15], [s, gold, .17], [tube([[-.15, .13, 0], [-.1, .34, 0], [.04, .56, 0]]), sap, 0], [tube([[.17, .13, 0], [.14, .36, 0], [.04, .56, 0]]), sap, 0]].map(([g, m, x]) => { const q = new THREE.InstancedMesh(g, m, 30); q.frustumCulled = false; q.castShadow = true; q.count = 0; G.add(q); return [q, x]; }); this.mt = new THREE.Matrix4(); this.sc = new THREE.Vector3();
  }
  isin() {
    const m = new THREE.MeshBasicMaterial({ color: 0xffc845, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vH;void main() {vH=uv.y;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vH;void main() {').replace('#include <opaque_fragment>', 'diffuseColor.a*=pow(1.-vH,1.6)*.55;\n#include <opaque_fragment>'); };
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 1, 24, 1, true).translate(0, .5, 0), m); this.beam.visible = false; this.beam.frustumCulled = false; this.top = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 2), new THREE.MeshStandardMaterial({ color: 0xffb21e, metalness: 1, roughness: .2, emissive: 0xc46a00, emissiveIntensity: .8 })); this.top.visible = false; this.grup.add(this.beam, this.top);
  }
  sahne(scene) { if (this.grup.parent !== scene) scene.add(this.grup); this.ky = null; }
  tick(dt, saat, S) {
    const g = this.g, W = this.d.world(), K = W?.plan.kirazlar || [], P = this.d.pos; if (!g) { for (const [m] of this.km) m.count = 0; this.beam.visible = this.top.visible = false; return; }
    this.ky ||= K.map(([x, z]) => W.origHeight(x, z)); if ((this.kt = (this.kt || 0) + 1) % 40 === 0) { const i = (this.ki = ((this.ki || 0) + 1) % (K.length || 1)); if (K[i]) this.ky[i] = W.floorAt(K[i][0], K[i][1], this.ky[i] + 3, .3); }
    let n = 0; const s = max(1, S ** .75), a = saat * 1.3; for (const [m] of this.km) m.count = 0; K.forEach(([x, z], i) => { if (g.kz.includes(i) || hypot(x - P[0], z - P[2]) > 90 * s) return; for (const [m, dx] of this.km) { this.mt.makeRotationY(a + i).scale(this.sc.setScalar(s)); this.mt.setPosition(x + cos(a + i) * dx * s, this.ky[i] + (.42 + .07 * sin(saat * 2 + i)) * s, z - sin(a + i) * dx * s); m.setMatrixAt(n, this.mt); } n++; }); for (const [m] of this.km) { m.count = n; if (n) m.instanceMatrix.needsUpdate = true; }
    const O = g.olay?.at; this.beam.visible = this.top.visible = !!O; if (O) { const k = max(1, S ** .8); this.beam.position.set(...O); this.beam.scale.set(k * 1.2, k * 26, k * 1.2); this.top.position.set(O[0], O[1] + k * .1, O[2]); this.top.scale.setScalar(k * (1 + .08 * sin(saat * 5))); this.top.rotation.y = a; }
    // Yol isareti: hedef saniyede iki kez aranir, isaret her karede yerlesir
    if ((this.yolT -= dt) <= 0) { this.yolT = .5; this.at = O ? [O[0], O[1] + 1, O[2]] : this.ara(g, W, P); this.olayMi = !!O; }
    const y = $('yol'), at = this.at, d = at ? hypot(at[0] - P[0], at[2] - P[2]) : 0; if (!at || d < 5 * S) { y.hidden = true; return; } y.hidden = false; y.classList.toggle('altin', this.olayMi);
    const v = ekran(...at, this.v).project(this.d.stage.camera), arka = v.z > 1, w = innerWidth / 2, h = innerHeight / 2; let x = (arka ? -v.x : v.x) * w, q = (arka ? -v.y : v.y) * h; const L = w - 70, T = h - 150; let kenar = arka || abs(x) > L || abs(q) > T; if (kenar) { const k = 1 / max(abs(x) / L, abs(q) / T, 1e-6); x *= k; q *= k; }
    y.style.transform = `translate(${(w + x).toFixed(1)}px,${(h - q).toFixed(1)}px)`; y.firstChild.style.transform = kenar ? `rotate(${(atan2(-q, x) + Math.PI / 2).toFixed(2)}rad)` : 'rotate(3.1416rad)'; const m = d < 100 ? Math.round(d) : Math.round(d / 10) * 10; if (this.dm !== m) { this.dm = m; y.lastChild.textContent = m + ' m'; }
  }
  ara(g, W, P) { const H = HIKAYE[g.b]; if (H) for (let k = 0; k < H.is.length; k++) { const i = { ...H.is[k], n: g.n[k] }; if (tamam(i, g.p[k])) continue; const h = hedef(i, W, P, g.tt[k]); if (h) return h; } for (const y of g.yan) if (!y.ok) { const h = hedef(y, W, P); if (h) return h; } return null; }
  // Kucuk haritada: yakindaki kirazlar ve hedef
  harita(dot) { const g = this.g; if (!g) return; const K = this.d.world().plan.kirazlar || [], P = this.d.pos, S = this.d.size(); K.forEach(([x, z], i) => { if (!g.kz.includes(i) && hypot(x - P[0], z - P[2]) < 45 + S * 12) dot(x, z, '#ffbf2e', 3.5); }); if (this.at) dot(this.at[0], this.at[2], this.olayMi ? '#ffbf2e' : '#e0465c', 5); }
}
