// Alet yetenekleri, istemci tarafi: tus, tahmin (gecikme hissedilmesin), el durusu, dunyadaki dev aletler, gosterge.
// Kural ve denetim sunucuda (../../yetenek.js); oyulan yer normal lokma gibi 'isir' ile, yutulan nesne 'yut' ile gelir (b.z: hangi yetenek).
import * as THREE from 'three';
import { TOOLS, FLAVORS, EYE, biteRadius, reachOf } from '../shared/rules.js';
import { YET, ESYA, SPAT, PENCE, bedel } from '../shared/yetenek.js';
import { biteFrame, flavorAtY, PLATE_Y } from '../shared/world.js';
import { sarf, buk, kureR } from '../shared/kure.js';
import { Akis } from './akis.js';
import { utensil } from './hero.js';
import { sfx, dongu } from './sound.js';

const { sin, cos, min, max, abs, hypot, PI, atan2, asin, exp, sqrt, floor, random: R } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = id => document.getElementById(id);
const kis = v => max(0, min(1, v)), yum = t => (t = kis(t), t * t * (3 - 2 * t)), kar = (a, b, k) => a + (b - a) * k, now = () => performance.now() / 1000, UP = V(0, 1, 0);
const sarfTam = d => d - sarf(d); // d'nin icindeki tam turlar
const NO = Object.fromEntries(TOOLS.map((t, i) => [t.id, i])), BUYUK = ['servis', 'spatula', 'pence', 'catal']; // parcasi butun olarak sokulenler
const A1 = V(), A2 = V(), A3 = V(), M4 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), DISK = .255, MERKEZ = -.22; // pizza kesicinin diski (hero.js olculeriyle)

export class YetenekOyun {
  constructor(c) {
    this.c = c; this.sk = 0; this.yt = {}; this.hz = {}; this.et = {}; this.zi = null; this.A = null; this.H = []; this.ses = null; this.son = 0; this.top = 0; this.uc = new Map(); this.baska = new Map(); this.fov = 0;
    this.akis = new Akis(c.stage, (kim, o) => this.agiz(kim, o)); this.akis.bitti = (kim, r, iri) => { if (kim !== c.ben()) return; const t = now(); if (iri || t - this.son > .11) { this.son = t; sfx.munch(c.S(), iri ? .9 : .35 + R() * .15); } };
    this.serit(); this.gostergeKur();
  }
  // Dunya kendine baglanir: gelen her nokta oyuncunun yakinindaki esine cevrilir, sonrasi duz hesaptir
  yk(p) { const o = this.c.pos; return [o[0] + sarf(p[0] - o[0]), p[1], o[2] + sarf(p[2] - o[2])]; }
  aim(uzak) { const h = this.c.aim(uzak); if (h) h.p = this.yk(h.p); return h; }
  // Oyuncu dikisi gecti: elde ne varsa birlikte kayar
  kay(dx, dz) { const k = v => { if (v) { v.x += dx; v.z += dz; } }; this.akis.kay(dx, dz); const A = this.A; if (A) { k(A.W); k(A.son); k(A.a0); k(A.ust); k(A.alt); k(A.c); k(A.P); if (A.h?.p) A.h.p = this.yk(A.h.p); } for (const q of this.iz) if (q) k(q.p); for (const h of new Set([...this.H, ...this.baska.values()])) { k(h.c); if (h.hedef !== h.c) k(h.hedef); k(h.W); k(h.hd); k(h.kaym); k(h.G?.position); h.dx = (h.dx || 0) + dx; h.dz = (h.dz || 0) + dz; } }
  sahne() { this.bosalt(); this.c.stage.scene.add(this.sr, this.akis.mesh); this.isit(); }
  // Golgelendiriciler oyun baslarken derlensin ki ilk kullanimda kare takilmasin
  isit() {
    const st = this.c.stage, G = new THREE.Group(), g = new THREE.PlaneGeometry(1e-4, 1e-4), k = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .45 })), h = new THREE.Mesh(g, this.hortumMat(0xffffff, 1, { value: 0 }, { value: 0 })), ip = this.ip(); k.castShadow = true; for (const i of [NO.pizza, NO.servis, NO.yildiz]) { const u = utensil(i); u.scale.setScalar(1e-4); G.add(u); }
    G.add(k, h, ip); G.position.copy(st.camera.position); G.traverse(o => { o.frustumCulled = false; }); st.scene.add(G); this.akis.mesh.visible = this.sr.visible = true; this.sr.geometry.setDrawRange(0, 3); st.post.warm(); const p = st.renderer.compileAsync(st.scene, st.camera).catch(() => {}); st.renderer.setRenderTarget(null); this.akis.mesh.visible = this.sr.visible = false; p.then(() => { G.removeFromParent(); g.dispose(); });
  }
  hortumMat(color, yon, T, K) { const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide }), Y = { value: 1.6 * yon }; m.onBeforeCompile = q => { q.uniforms.uT = T; q.uniforms.uK = K; q.uniforms.uY = Y; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHu;uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHu=uv;transformed.x+=sin(position.y*4.+uT*3.)*.12*position.y;transformed.z+=cos(position.y*3.3+uT*2.6)*.12*position.y;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vHu;uniform float uT,uK,uY;').replace('#include <opaque_fragment>', 'float hs=sin((vHu.x*3.+vHu.y*2.2-uT*uY)*6.2832);diffuseColor.a*=(smoothstep(.1,.9,hs)*.55+.08)*uK*smoothstep(0.,.12,vHu.y)*smoothstep(1.,.72,vHu.y);\n#include <opaque_fragment>'); }; return m; }
  bosalt() { this.kapat(); this.akis.bosalt(); for (const h of this.H) h.G?.removeFromParent(); this.H = []; this.uc.clear(); this.baska.clear(); this.iz = []; }
  // --- Cuzdan ve etkiler ---
  cuzdan(m) { const t = now(), don = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, t + v / 1000])); const once = this.sk; this.sk = m.sk; this.yt = m.yt || {}; this.hz = don(m.hazir); this.et = don(m.et); this.zi = m.zi && { kat: m.zi.kat, bit: t + m.zi.ms / 1000 }; if (once !== m.sk) this.c.seker?.(m.sk, m.sk - once); this.ciz(); }
  etki(k) { return (this.et[k] || 0) > now(); }
  get ziyafet() { return this.zi && this.zi.bit > now() ? this.zi : null; }
  kat() { return (this.ziyafet?.kat || 1) * (this.etki('dev') ? ESYA.dev.kat : 1); }
  hizli() { return (this.ziyafet ? YET.altin.hizli : 1) * (this.etki('enerji') ? ESYA.enerji.bilek : 1); }
  yuru() { const A = this.A; return (this.etki('enerji') ? ESYA.enerji.hiz : 1) * (A?.k === 'pizza' ? YET.pizza.hiz[A.lv] : A && (A.k === 'burgu' || A.k === 'pence' || A.k === 'kasik') ? .12 : 1); }
  zipla() { return this.etki('balon') ? 5 : 1; }
  dus() { return this.etki('balon') ? .3 : 1; }
  get mesgul() { return !!this.A || this.elT > 0; }
  lv(id = this.id) { return (this.yt[id] || 0) - 1; }
  get id() { return TOOLS[this.c.tool()].id; }
  kalan(id = this.id) { return max(0, (this.hz[id] || 0) - now()); }
  r(id) { const c = this.c; return biteRadius(c.size(), c.pace(), c.up(), c.kac()) * this.kat(); }
  agiz(kim, o) { const c = this.c, S = c.S(); if (kim === c.ben()) { const cam = c.stage.camera; o.set(.05, -.3, -.12).multiplyScalar(S).applyQuaternion(cam.quaternion).add(cam.position); return true; } const p = c.players.get(kim)?.av; if (!p?.pos) return false; const q = this.yk(p.pos); o.set(q[0] - sin(p.yaw) * .2 * S, q[1] + 1.41 * S, q[2] - cos(p.yaw) * .2 * S); return true; }

  // --- Tus ---
  bas() {
    const c = this.c, id = this.id, Y = YET[id], S = c.S(), lv = this.lv(id); if (this.A) { if (id === 'spatula' && this.A.k === 'spatula') this.yakala(); return; }
    if (lv < 0) { c.hint(c.size() < TOOLS[NO[id]].at ? 'Bu alet henüz açılmadı' : `${Y.ad} kilitli. U ile dükkânı aç: ${bedel(id, 0)} Şeker`, 2.4); sfx.miss(); this.salla(); return; }
    if (this.kalan(id) > .05) { c.hint(`${Y.ad} ${Math.ceil(this.kalan(id))} sn sonra hazır`, .9); this.salla(); return; }
    if (this.elT > 0) return; const [yaw, pitch] = c.bak(), f = biteFrame(yaw, pitch).f, m = { t: 'yet', a: 'bas', k: id, yaw, pitch }, yakin = reachOf(S, c.up()) * 1.3; let h = null;
    if (!['kasik', 'pizza', 'kepce', 'yildiz', 'altin'].includes(id)) {
      h = this.aim(id === 'catal' ? Y.menzil[lv] * S : id === 'dondurma' ? S * 8 : id === 'cirpici' ? Y.menzil[lv] * S : yakin);
      if (!h && (id !== 'catal' || pitch < -.3)) { // uzaga bakiyorsan: hemen onundeki yer
        const u = id === 'dondurma' || id === 'cirpici' ? S * 4 : id === 'catal' ? S * 5 : S * 1.7, x = c.pos[0] - sin(yaw) * u, z = c.pos[2] - cos(yaw) * u, y = c.world().floorAt(x, z, c.pos[1] + S * 1.5, .1 * S); if (abs(y - c.pos[1]) < S * 1.6) { h = { p: [x, y, z], ok: y > PLATE_Y + .05 }; if (id !== 'servis' && id !== 'catal') { m.pitch = atan2(y - c.pos[1] - EYE * S, u); m.yaw = yaw; } }
      }
      if (!h?.ok) { c.hint(h ? 'Burası tabak, yenmez' : 'Biraz daha yaklaş'); sfx.miss(); return; } m.c = h.p; if (h.yaw !== undefined) { m.yaw = h.yaw; m.pitch = h.pitch; } if (h.obj && h.obj.t !== 'zemin') m.o = h.obj.id;
    }
    c.elBirak(); this.A = { k: id, lv, t: 0, r: this.r(id), h, f: biteFrame(m.yaw, m.pitch).f, yaw, pitch: m.pitch, Y, tel: 0 }; this.top = 0; this['b_' + id]?.(this.A, S); c.tx(m); if (Y.tus !== 'basili') this.hz[id] = now() + Y.bekle[lv]; this.ciz();
  }
  birak() { const A = this.A; if (!A || A.bitti || A.Y.tus === 'dokun') return; A.bitti = true; this.c.tx({ t: 'yet', a: 'bit', k: A.k }); if (A.Y.tus === 'basili') this.hz[A.k] = now() + A.Y.bekle[A.lv] * max(.25, min(1, A.t / A.Y.sure[A.lv])); this['e_' + A.k]?.(A, this.c.S()); this.kapat(); }
  kapat() { const h = this.c.hero(); if (h) { h.ozel = null; if (h.arm2) h.arm2.visible = false; h.gizle = false; h.birak?.(); } this.A = null; this.ses?.(); this.ses = null; $('yetsarj').hidden = true; this.ciz(); }
  el(fn) { this.c.hero().ozel = fn; }

  // --- El durusu yardimcilari ---
  // Aletin ucu dunyadaki P'ye, sap h yonune (dunya), aletin sagi yan'a; a: buyutme
  tut(N, P, h, yan, a) {
    const cam = this.c.stage.camera, S = this.c.S(), z = A1.copy(h).normalize(), x = A2.copy(yan).addScaledVector(z, -yan.dot(z)).normalize(), y = A3.crossVectors(z, x); M4.makeBasis(x, y, z); N.q.setFromRotationMatrix(M4).premultiply(Q1.copy(cam.quaternion).invert()); N.T.copy(this.egri(P)).sub(cam.position).applyQuaternion(Q1).divideScalar(S); if (N.T.length() > 3.4) N.T.setLength(3.4); N.a = a; return N;
  }
  // Sapin yonu: uctan sag ele dogru, biraz yana ve yukari yatik ki kol gorusu kapatmasin
  sap(P, sag, yuk) { const h = this.elim(V()).sub(P).normalize(), c = this.c.stage.camera; return h.addScaledVector(V(1, 0, 0).applyQuaternion(c.quaternion), sag).addScaledVector(UP, yuk).normalize(); }
  // Goruntu kureye bukulu cizilir (scene.js); el bukulmez, o yuzden uzandigi nokta burada bukulur
  egri(P) { const c = this.c.stage.camera.position; if (!this.c.stage.uzay) return P; const o = buk([c.x, c.z, kureR(this.c.S())], P.x, P.y, P.z); return V(o[0], o[1], o[2]); }
  elim(o) { return o.set(.3, -.42, -.35).multiplyScalar(this.c.S()).applyQuaternion(this.c.stage.camera.quaternion).add(this.c.stage.camera.position); }
  // Yuzeyin disa bakan yonu; yere ve duvara oturtulur ki iz temiz ciksin
  normal(p, f) {
    const W = this.c.world(), S = this.c.S(), e = max(.05, .07 * S), L = W.near(p[0], p[2], e * 2), d = (x, y, z) => { let m = W.terrain.sample(x, y, z); for (const o of L) m = min(m, W.objDist(o, x, y, z)); return max(-e * 2, min(e * 2, m)); };
    const n = V(d(p[0] + e, p[1], p[2]) - d(p[0] - e, p[1], p[2]), d(p[0], p[1] + e, p[2]) - d(p[0], p[1] - e, p[2]), d(p[0], p[1], p[2] + e) - d(p[0], p[1], p[2] - e)); if (n.length() < 1e-4) return V(-f[0], -f[1], -f[2]); n.normalize(); if (n.y > .72) return n.set(0, 1, 0); if (abs(n.y) < .4 && hypot(n.x, n.z) > .1) { n.y = 0; n.normalize(); } return n;
  }
  renkler(m, top) { const F = FLAVORS[m] || FLAVORS[0]; return [F[1], F[2], F[3], top ?? F[2]]; }
  zeminRenk(p, h) { const o = h?.obj; if (o && o.t !== 'zemin') return this.renkler(o.p.type.flavor, o.p.type.vars[o.v]); const W = this.c.world(), ust = p[1] > W.origHeight(p[0], p[2]) - 1; return this.renkler(flavorAtY(p[1]), ust ? 0x7fbf4d : null); }

  // --- Pizza kesici: Sür-kes ------------------------------------------------
  b_pizza(A, S) { A.W = null; A.n = V(0, 1, 0); A.y = V(-sin(A.yaw), 0, -cos(A.yaw)); A.hiz = 0; A.don = 0; A.sira = 0; A.ro = 2.3 * A.r; A.kose = 0; this.ses = dongu('teker', S); sfx.stab(S, .8); this.el((N, u, dt) => this.p_pizza(A, N, u, dt)); }
  // Tekerin degecegi yer: baktigin nokta; ufka bakiyorsan hemen onun
  yer(A, S) {
    const c = this.c, W = c.world(), [yaw, pitch] = c.bak(), f = biteFrame(yaw, pitch).f, yan = A.ro * .3 * (A.Y.cift[A.lv] ? 2.6 : A.Y.en[A.lv]) + .03 * S; let h = this.aim(reachOf(S, c.up()) * 1.05), p, n;
    if (h?.ok) { p = h.p.slice(); n = this.normal(p, f); if (n.y > .5 && hypot(p[0] - c.pos[0], p[2] - c.pos[2]) < S * 1.1) h = null; }
    if (!h?.ok) { const u = S * kar(2.15, 1.5, kis(-pitch / .7)); p = [c.pos[0] - sin(yaw) * u, 0, c.pos[2] - cos(yaw) * u]; p[1] = W.floorAt(p[0], p[2], c.pos[1] + S * .8, .05 * S); n = V(0, 1, 0); if (p[1] <= PLATE_Y + .05) return null; }
    // Az once acilan yarigin dibine degil, iki yanindaki yuzeye basar
    if (n.y > .5) { const x = A.y.z, z = -A.y.x, l = hypot(x, z) || 1; let y = -1e9; for (const s of [-1, 1]) { const q = W.floorAt(p[0] + x / l * yan * s, p[2] + z / l * yan * s, p[1] + A.ro * 2.4, .06 * S); if (q < p[1] + A.ro * 2.35) y = max(y, q); } if (y > p[1]) p[1] = y; }
    return { p, n, h };
  }
  t_pizza(A, dt, S) {
    const c = this.c, q = this.yer(A, S); if (!q) { A.tel += dt; if (A.tel > .4) this.birak(); return; } A.tel = 0; const P = A2.set(...q.p); if (!A.W) { A.W = P.clone(); A.son = P.clone(); this.iz = [this.izNokta(A)]; }
    const uzak = A.W.distanceTo(P), k = 1 - exp(-dt * 16), eski = A3.copy(A.W); if (uzak > A.ro * 3 + S * 1.2) { A.W.copy(P); A.son.copy(P); eski.copy(P); this.iz.push(null, this.izNokta(A)); } else A.W.lerp(P, k); A.n.lerp(q.n, 1 - exp(-dt * 12)).normalize();
    const d = A1.copy(A.W).sub(eski); d.addScaledVector(A.n, -d.dot(A.n)); const l = d.length(), hiz = l / max(dt, .001); A.hiz += (hiz - A.hiz) * (1 - exp(-dt * 10));
    if (l > 1e-4 * S) { d.divideScalar(l); if (hiz > S * .25) { A.y.lerp(d, 1 - exp(-dt * 14)); A.y.addScaledVector(A.n, -A.y.dot(A.n)); if (A.y.lengthSq() < 1e-6) A.y.copy(d); A.y.normalize(); } A.don += l / A.ro; }
    // Yol birikince sunucuya yolla: bir oncekinin bittigi yerden, kesintisiz
    const E = A1.copy(A.W).sub(A.son), en = E.addScaledVector(A.n, -E.dot(A.n)).length(), t = A.t; if (en > A.ro * .42 && t - A.sira > .075 || en > A.ro * .12 && t - A.sira > .2) this.yolla(A, q);
    const a = this.iz.at(-1), b = this.izNokta(A); if (!a || a.p.distanceTo(b.p) > A.ro * .1) this.iz.push(b); // yarigin gorunen on hali
    // Parcaciklar iki yana savrulur, sonra agza akar
    A.sac = (A.sac || 0) + l / A.ro * 5.2; const ren = A.ren || this.zeminRenk(q.p, q.h), sag = A3.crossVectors(A.y, A.n); while (A.sac > 1) { A.sac--; const s = (this.yon = -(this.yon || 1)), v = hiz * .25 + S * 1.1; const h = A.n, g = (.5 + R() * .7) * s; this.akis.parca([A.W.x + sag.x * A.r * .5 * s - A.y.x * A.ro * R() * .6, A.W.y + sag.y * A.r * .5 * s - A.y.y * A.ro * R() * .6 + h.y * A.r * .15, A.W.z + sag.z * A.r * .5 * s - A.y.z * A.ro * R() * .6], [sag.x * v * g + A.y.x * hiz * .45 + h.x * S * 1.6, sag.y * v * g + A.y.y * hiz * .45 + h.y * S * (1.9 + R()), sag.z * v * g + A.y.z * hiz * .45 + h.z * S * 1.6], A.r * (.42 + R() * .3), ren, c.ben(), .27, S * 5.5); if (R() < .3) c.stage.burst([A.W.x, A.W.y, A.W.z], A.r * .5, ren.slice(0, 3), 2); }
    this.ses?.ayar(kis(A.hiz / (S * 5))); this.fov = kar(this.fov, 5 * kis(A.hiz / (S * 6)), 1 - exp(-dt * 6)); if (t > A.Y.sure[A.lv]) this.birak();
  }
  izNokta(A) { return { p: A.W.clone().addScaledVector(A.n, .012 * this.c.S()), s: V().crossVectors(A.y, A.n).multiplyScalar(A.r * .4 * A.Y.en[A.lv]), c: A.Y.cift[A.lv] ? 1.25 * A.r : 0, t: now(), n: A.sirano || 0 }; }
  yolla(A, q) { // A.son -> A.W arasi bir yarik parcasi
    const n = A.n, pitch = asin(max(-1, min(1, -n.y))), yaw = abs(n.y) > .999 ? 0 : atan2(n.x, n.z), F = biteFrame(yaw, pitch), E = V().subVectors(A.W, A.son), e = [F.r, F.u, F.f].map(v => v[0] * E.x + v[1] * E.y + v[2] * E.z), m = A.son.clone().addScaledVector(E, .5); A.sirano = (A.sirano || 0) + 1; A.sira = A.t; A.son.copy(A.W); this.c.tx({ t: 'yet', a: 'sur', k: 'pizza', c: m.toArray(), e, yaw, pitch });
  }
  e_pizza(A) { if (A.W && A.son.distanceTo(A.W) > A.ro * .08) this.yolla(A); }
  p_pizza(A, N, u, dt) {
    const S = this.c.S(), T = this.c.hero().tools[NO.pizza]; if (!A.W) { this.tut(N, this.elim(V()).addScaledVector(V(...A.f), S * .5), V(0, .6, 0).addScaledVector(V(...A.f), -1), V(1, 0, 0), .56); return; }
    const a = max(.56, min(3, A.ro / S / DISK)), gel = yum(A.t / .12), el = A.elv ||= V(), t = A.yp ||= A.y.clone(); if (t.dot(A.y) < 0) t.negate(); t.lerp(A.y, 1 - exp(-dt * 9)).normalize(); // el disk duzleminde kalir: sap sana dogru yatar
    this.elim(el).sub(A.W); const yan = A.yv ||= V(); yan.crossVectors(t, A.n).normalize(); el.addScaledVector(yan, -el.dot(yan) * .9); el.normalize(); if (el.dot(A.n) < .32) el.addScaledVector(A.n, .32 - el.dot(A.n)).normalize();
    el.applyAxisAngle(t, .36); yan.applyAxisAngle(t, .36); // biraz yana yatik: diskin yuzu gorunsun
    const P = V().copy(A.W).addScaledVector(el, -DISK * a * S).addScaledVector(A.n, (1 - gel) * S * .5 + sin(A.t * 38) * A.r * .012); this.tut(N, P, el, yan, a); if (u.spin) { u.spin.rotation.x = -A.don * 1.0; } this.kivil(A, S, dt);
  }
  kivil() {}
  // Yarigin tahmini: gercek oyuk gelene kadar tekerin arkasinda koyu, receli gorunen bir cizgi
  serit() { const n = 480, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); this.sr = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); this.sr.frustumCulled = false; this.sr.visible = false; this.iz = []; }
  seritCiz() {
    const L = this.iz, t = now(); while (L.length && (!L[0] || L[0].n < (this.onay || 0) - 1 || t - L[0].t > .9)) L.shift(); if (!this.A || this.A.k !== 'pizza') { if (L.length && t - (L.at(-1)?.t || 0) > .35) L.length = 0; }
    const g = this.sr.geometry, P = g.attributes.position.array, C = g.attributes.color.array; let e = 0; const koy = (p, s, k, d, r, gg, b) => { P[e] = p.x + s.x * (k + d); C[e++] = r; P[e] = p.y + s.y * (k + d); C[e++] = gg; P[e] = p.z + s.z * (k + d); C[e++] = b; };
    for (let i = 1; i < L.length && e < P.length - 72; i++) { const a = L[i - 1], b = L[i]; if (!a || !b) continue; const w = a.s.length() || 1; for (const o of a.c ? [-a.c / w, a.c / w] : [0]) { koy(a.p, a.s, o, -1, .16, .05, .03); koy(b.p, b.s, o, -1, .16, .05, .03); koy(a.p, a.s, o, 1, .3, .1, .05); koy(a.p, a.s, o, 1, .3, .1, .05); koy(b.p, b.s, o, -1, .16, .05, .03); koy(b.p, b.s, o, 1, .3, .1, .05); } }
    this.sr.visible = e > 0; g.setDrawRange(0, e / 3); if (e) g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  }

  // --- Çatal: Zıpkın ---------------------------------------------------------
  b_catal(A, S) { this.elT = .95; sfx.vin(S); this.el((N, u) => { const t = A.t, k = yum(t / .1), e = yum((t - .1) / .12), g = yum((t - .62) / .3), at = V(kar(.27, .4, k), kar(-.27, -.05, k), kar(-.74, -.35, k)); at.lerp(V(.34, -.36, -.86), e).lerp(V(.27, -.27, -.74), g); this.yerel(N, u, at, kar(.02, .7, k) * (1 - e), .3 * (1 - e) + .4 * g, .08, .56); this.c.hero().gizle = t > .16 && t < .8; }); }
  yerel(N, u, at, rx, ry, rz, a) { N.q.setFromEuler(new THREE.Euler(rx, ry, rz)); N.a = a; N.T.set(0, 0, u.tip * a).applyQuaternion(N.q).add(at); }
  g_catal(m) {
    const kim = m.by, S = this.c.S(), G = this.dev(NO.catal, S * .62), ip = this.ip(), bas = V(), c = V(...m.c), h = { G, t: -.1, kim, c }; let vur = false; this.kaynak(kim, bas);
    h.adim = (dt) => { const el = this.kaynak(kim, V()); if (h.t < 0) { G.visible = ip.visible = false; return true; } G.visible = ip.visible = true; const g = h.t / max(.05, m.tf - .1); let P; if (g < 1) P = V().lerpVectors(bas, c, g); else { if (!vur) { vur = true; sfx.stab(S, .9); this.c.stage.burst(m.c, m.r * .7, [0xfff1da, 0xd8a868], 8); } const w = kis((h.t - m.tf + .1 - .13) / .34); P = V().lerpVectors(c, el, w * w); if (w >= 1) { ip.removeFromParent(); return false; } } h.uc = P; this.dik(G, P, V().subVectors(el, P).normalize()); this.cizgi(ip, V().copy(P).addScaledVector(V().subVectors(el, P).normalize(), S * .55), el, S * .013); return true; }; this.H.push(h); this.baska.set('catal' + kim, h);
  }
  // --- Kaşık: Mancınık -------------------------------------------------------
  b_kasik(A, S) { this.ses = dongu('ger', S); const c = this.c; this.el((N, u, dt) => { const g = kis(A.t / .9), [yaw] = c.bak(), f = V(-sin(yaw), 0, -cos(yaw)), P = V(c.pos[0], 0, c.pos[2]).addScaledVector(f, S * .75), k = yum(A.t / .14); P.y = A.py ??= c.world().floorAt(P.x, P.z, c.pos[1] + S * .8, .05 * S); P.y -= S * .1 * k; P.y += (1 - k) * S * .7; const h = V(0, 1, 0).addScaledVector(f, -.25 - g * 1.15).add(V(sin(A.t * 70) * .012 * g, 0, 0)); this.tut(N, P, h, V(cos(yaw), 0, -sin(yaw)), .95); }); }
  t_kasik(A, dt, S) { const g = kis(A.t / .9); this.sarj(g, null, g >= 1); this.ses?.ayar(g); this.fov = -4 * g; }
  e_kasik(A, S) {
    const g = kis(A.t / .9); if (A.t < .12) { this.hz.kasik = 0; return; } const [yaw, pitch] = this.c.bak(), aci = max(.42, min(1.2, pitch + .55)), G = 21 * S ** .72, uz = S * 15 * A.Y.guc[A.lv] * (.3 + .7 * g), v = sqrt(G * uz / max(.5, sin(2 * aci))); this.c.firla([-sin(yaw) * cos(aci) * v, sin(aci) * v, -cos(yaw) * cos(aci) * v]); sfx.firla(S); this.fov = 9; this.ucus = { lv: A.lv, t: 0 };
  }
  kondu(hiz) { const U = this.ucus; if (!U) return; this.ucus = null; const c = this.c, S = c.S(); c.stage.thud(c.pos.slice(), S * .5, 8); sfx.thud(.5, 1); if (U.lv >= 2) c.tx({ t: 'yet', a: 'in', k: 'kasik', c: c.pos.slice() }); }
  // --- Pasta bıçağı: Uzun dilim ----------------------------------------------
  b_servis(A, S) { this.elT = .85; sfx.vin(S); this.el((N, u) => { const t = A.t, k = yum(t / .12), e = yum((t - .12) / .1), g = yum((t - .5) / .3), at = V(.27, kar(-.27, .12, k), -.7).lerp(V(.1, -.42, -.85), e).lerp(V(.27, -.27, -.74), g); this.yerel(N, u, at, kar(kar(.02, 1.1, k), -.35, e) * (1 - g), .15, .08, .62); }); }
  g_servis(m) {
    const S = this.c.S(), L = m.o ? m.L * .62 : m.L, G = this.dev(NO.servis, 1), f = V(-sin(m.yaw), 0, -cos(m.yaw)), sag = V(cos(m.yaw), 0, -sin(m.yaw)), kim = m.by, bas = V(...this.yk(kim === this.c.ben() ? this.c.pos : this.c.players.get(kim)?.av?.pos || m.c)).addScaledVector(f, S * .75), W = this.c.world(), h = { G, t: 0, kim }; const boy = L * 1.12 / .97; G.scale.setScalar(boy); if (m.o) bas.set(...m.c); const y0 = m.o ? m.c[1] + m.r * 1.7 : bas.y = W.floorAt(bas.x, bas.z, bas.y + S, .1 * S);
    let n = 0; h.adim = () => { const i = h.t < .19 ? 0 : 1, t = kis((h.t - i * .17) / .15), s = i ? 1 : -1; if (h.t > .55) return false; const d = f.clone().applyAxisAngle(UP, -s * atan2(m.W, m.L) * (m.o ? 0 : 1)), P = bas.clone().addScaledVector(d, m.o ? 0 : L * 1.02); if (m.o) P.addScaledVector(sag, s * L * .3); const iner = (1 - t * t) * S * 1.3 - t * m.r * .9 + kis((h.t - .36) / .16) * S * 2; P.y = (m.o ? y0 : W.origHeight(P.x, P.z)) + iner; if (t >= 1 && n === i) { n++; sfx.stab(S, 1); this.c.stage.burst([bas.x + d.x * L * .5, y0, bas.z + d.z * L * .5], m.r, [0xfff1da, 0xd8a868, 0xd8344a], 16); } this.dik(G, P, d.clone().negate().addScaledVector(UP, .1 * (1 - t)).normalize(), null, sag, true); return true; }; this.H.push(h);
  }
  // --- Spatula: Tepetaklak -----------------------------------------------------
  b_spatula(A, S) { A.sure = SPAT.son + .1; sfx.vin(S); this.el((N, u) => { const t = A.t, k = yum(t / .08), e = yum((t - .08) / .14), g = yum((t - .4) / .3), at = V(.2, kar(-.27, -.5, k), -.9).lerp(V(.12, .12, -.75), e).lerp(V(.22, -.24, -.7), g); this.yerel(N, u, at, kar(kar(.02, -.5, k), .95, e) * (1 - g * .75), .2, .05, .7); }); }
  t_spatula(A) { const t = A.t; $('kap').hidden = false; const k = kis((SPAT.ucus - t) / SPAT.ucus), ok = t > SPAT.bas && t < SPAT.son; $('kap').style.setProperty('--k', (1 + k * 3.2).toFixed(3)); $('kap').classList.toggle('ok', ok); if (t > A.sure) { $('kap').hidden = true; this.kapat(); } }
  yakala() { const A = this.A, t = A.t; if (A.kapti) return; if (t < SPAT.bas) { this.c.hint('Daha erken!', .6); return; } A.kapti = true; this.c.tx({ t: 'yet', a: 'yakala', k: 'spatula' }); $('kap').hidden = true; }
  takla(kim, a) { // havada donup agza dusen yol
    const S = this.c.S(), sag = kim === this.c.ben() ? V(1, 0, 0).applyQuaternion(this.c.stage.camera.quaternion) : V(1, 0, 0), q0 = new THREE.Quaternion(), v = V(); let ilk = true;
    return (o, dt) => { if (ilk) { ilk = false; q0.copy(o.G.quaternion); o.t = min(o.t, .1); } if (!this.agiz(kim, v)) return false; const u = min(1, o.t / SPAT.ucus), g = u, y = kar(o.a.y, v.y, g) + 4 * S * 1.15 * g * (1 - g), on = this.on ||= V(); on.set(0, 0, -S * 1.15 * (1 - yum((u - .72) / .28))).applyQuaternion(this.c.stage.camera.quaternion); if (kim !== this.c.ben()) on.set(0, 0, 0); const w = yum(u / .55); o.G.position.set(kar(o.a.x, v.x + on.x, w), y, kar(o.a.z, v.z + on.z, w)); o.G.quaternion.copy(Q1.setFromAxisAngle(sag, u * PI * 5)).multiply(q0); const s = min(1, .5 * S / max(1e-3, o.boy)), k = min(1, .2 * S / max(1e-3, o.boy)); o.G.scale.setScalar(kar(kar(1, s, w), k, yum((u - .8) / .2))); return o.t < SPAT.son + .4; };
  }
  // --- Dondurma: Top yağmuru -----------------------------------------------
  b_dondurma(A, S) { this.elT = .7; sfx.olay(); this.el((N, u) => { const t = A.t, k = yum(t / .18), g = yum((t - .45) / .25), at = V(.27, -.27, -.74).lerp(V(.16, .16, -.7), k).lerp(V(.27, -.27, -.74), g); this.yerel(N, u, at, 1.2 * k * (1 - g) + .15 * sin(t * 22) * k * (1 - g), .4, .1, .6); }); }
  g_dondurma(m) {
    const S = this.c.S(), C = [0xff9fb8, 0xfff0c9, 0x8a5a3a, 0xa8e0c0, 0xc9a8ff, 0xffd36b], g = this.kure ||= new THREE.SphereGeometry(1, 28, 20); m.L.forEach((c, i) => {
      const G = new THREE.Group(), renk = C[(i + (m.by || 0)) % C.length], b = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: renk, roughness: .45 })), et = new THREE.Mesh(this.halka ||= new THREE.TorusGeometry(.93, .2, 10, 26), b.material); et.rotation.x = PI / 2; et.position.y = -.35; G.add(b, et); b.castShadow = true; const r = m.r * 1.2, y1 = c[1] + r * .25, h = { G, kim: m.by, t: -m.T[i] / 1000 + .52 }; this.c.stage.scene.add(G); let vur = false; const yan = R() * 6.3, v = V();
      h.adim = () => { if (h.t < 0) { G.visible = false; return true; } G.visible = true; if (h.t < .52) { const k = h.t / .52; G.position.set(c[0] + (1 - k) * S * .7 * cos(yan), y1 + (1 - k * k) * S * 8, c[2] + (1 - k) * S * .7 * sin(yan)); G.scale.set(r * .93, r * (1.1 + .12 * k), r * .93); return true; }
        if (!vur) { vur = true; sfx.top(S, .5, i); this.c.stage.thud(c, r, 5); this.c.stage.burst(c, r, [renk, 0xfff1da], 7); } const k = (h.t - .52) / .62; if (k >= 1 || !this.agiz(m.by, v)) { b.material.dispose(); if (m.by === this.c.ben()) sfx.munch(S, .5); return false; } const sq = max(0, 1 - k * 7) * .45, w = k * k * (3 - 2 * k); G.position.set(kar(c[0], v.x, w), kar(y1, v.y, w) + sin(k * PI) * S * 1.1, kar(c[2], v.z, w)); const s = kar(r, min(r, .12 * S), yum(k / .62)); G.scale.set(s * (1 + sq), s * (1 - sq), s * (1 + sq)); G.rotation.x += .12; return true; }; this.H.push(h); });
  }
  // --- Elma oyacağı: Matkap ----------------------------------------------------
  b_burgu(A, S) { A.R = A.r * A.Y.kat[A.lv]; A.c = V(...A.h.p); A.d = 0; this.ses = dongu('matkap', S); sfx.stab(S); this.el((N, u, dt) => { const a = max(.6, min(3.2, A.R * 1.55 / S / (u.w / 2) / .56 * .56)), d = min(A.d, S * .55 + A.R), P = A.c.clone().addScaledVector(V(...A.f), d + sin(A.t * 60) * A.R * .02), h = this.sap(P, .55, .3); this.tut(N, P, h, V(cos(A.yaw), 0, -sin(A.yaw)), min(a, 3, .5 * P.distanceTo(this.c.stage.camera.position) / S)); this.c.hero().tools[NO.burgu].rotation.z = -A.t * 19; }); }
  t_burgu(A, dt, S) { A.d += dt * A.R * 1.7 / .15; this.ses?.ayar(.7); this.talas(A.c, A.f, A.R, this.c.ben(), dt, A, S, A.ren || this.zeminRenk(A.h.p, A.h)); if (A.t > A.Y.sure[A.lv]) this.birak(); }
  talas(c, f, r, kim, dt, o, S, ren) { o.tl = (o.tl || 0) + dt * 34; o.ta = (o.ta || 0) + dt * 17; while (o.tl > 1) { o.tl--; const a = o.ta + o.tl * .5, F = A1.set(...f), x = A2.set(F.y, F.z, F.x).cross(F).normalize(), y = A3.crossVectors(F, x), q = V().addScaledVector(x, cos(a) * r).addScaledVector(y, sin(a) * r), v = V().copy(q).multiplyScalar(S * 1.5 / r).addScaledVector(F, -S * (2.3 + R())); this.akis.parca([c.x + q.x, c.y + q.y, c.z + q.z], v.toArray(), r * .36, ren, kim, .3, S * 5); } }
  // --- Kepçe: Süpürme -------------------------------------------------------
  b_kepce(A, S) { this.elT = .95; const c = this.c, r = A.r * A.Y.kat[A.lv], Rr = S * 1.15 + r * 1.2, ac = A.Y.aci[A.lv] * PI / 180; sfx.vin(S); this.el((N, u) => { const t = A.t, k = kis((t - .14) / .46), g = yum((t - .7) / .22), a = A.yaw + ac / 2 - ac * k, P = V(c.pos[0] - sin(a) * Rr, c.pos[1] + (t < .14 ? (1 - t / .14) * S * .6 : 0) + g * S * .6 - r * .2, c.pos[2] - cos(a) * Rr); const b = max(.6, min(2.2, 3.1 * r / S / u.w, .62 * P.distanceTo(this.c.stage.camera.position) / S)); this.tut(N, P, UP, V(1, 0, 0), b); N.q.setFromEuler(new THREE.Euler(-.15, .4 + (a - A.yaw) * .35, .08 + .25 * sin(k * PI))); if (g > 0) { const M = N.T.clone(); N.T.lerp(V(.27, -.27, -.74), g); N.a = kar(N.a, .56, g); }  A.kp = P; A.ka = a; }); }
  t_kepce(A, dt, S) { const t = A.t; if (t > .16 && t < .62 && A.kp) { A.tl = (A.tl || 0) + dt * 46; const ren = this.zeminRenk([A.kp.x, A.kp.y, A.kp.z]); while (A.tl > 1) { A.tl--; const v = S * 3; this.akis.parca([A.kp.x + (R() - .5) * A.r, A.kp.y + A.r * .3, A.kp.z + (R() - .5) * A.r], [cos(A.ka) * v * .8 - sin(A.ka) * S * .6, S * (2 + R() * 1.4), -sin(A.ka) * v * .8 - cos(A.ka) * S * .6], A.r * (.4 + R() * .3), ren, this.c.ben(), .26, S * 6); } } }
  // --- Çırpıcı: Hortum ---------------------------------------------------------
  b_cirpici(A, S) { this.ses = dongu('ruzgar', S); this.el((N, u, dt) => { const k = yum(A.t / .15); this.yerel(N, u, V(.27, -.27, -.74).lerp(V(.16, -.1, -.8), k), .25 * k, .1, 0, .62); this.c.hero().tools[NO.cirpici].rotation.z = -A.t * 26; }); }
  t_cirpici(A, dt, S) { this.ses?.ayar(kis(A.t / .5)); if ((A.yt = (A.yt || 0) + dt) > .12) { A.yt = 0; const h = this.aim(A.Y.menzil[A.lv] * S); if (h?.ok) this.c.tx({ t: 'yet', a: 'yer', k: 'cirpici', c: h.p }); } if (A.t > A.Y.sure[A.lv]) this.birak(); }
  g_cirpici(m) {
    const S = this.c.S(), M = YET.cirpici.menzil[m.lv] * S * .34, G = new THREE.Group(), H = S * 3.2, pr = [[.12, 0], [.18, .1], [.26, .25], [.4, .45], [.6, .7], [.9, 1]].map(([r, y]) => new THREE.Vector2(r, y)), g = new THREE.LatheGeometry(pr, 40, 0, PI * 2), T = { value: 0 }, K = { value: 0 };
    for (const [s, yon, ren] of [[1, 1, 0xfff6e8], [.72, -1.4, 0xffb7c6], [1.25, .7, 0xffe2a8]]) { const mt = this.hortumMat(ren, yon, T, K); const q = new THREE.Mesh(g, mt); q.scale.set(M * s, H, M * s); q.frustumCulled = false; q.renderOrder = 5; G.add(q); }
    const c = V(...m.c), h = { G, kim: m.by, t: 0, c, hedef: c.clone(), ac: 0, bitir: false }; G.position.copy(c); this.c.stage.scene.add(G); this.baska.set('cirpici' + m.by, h); const ren = this.zeminRenk(m.c); h.adim = dt => { T.value += dt; h.ac += dt * (h.bitir ? -3 : 3); K.value = kis(h.ac); h.ac = min(1, h.ac); c.lerp(h.hedef, 1 - exp(-dt * 6)); G.position.copy(c); h.tl = (h.tl || 0) + dt * 16; while (h.tl > 1) { h.tl--; const a = R() * 6.3, w = M * .5; this.akis.parca([c.x + cos(a) * w, c.y + S * .1, c.z + sin(a) * w], [-sin(a) * S * 3.4 - cos(a) * S, S * 3.6, cos(a) * S * 3.4 - sin(a) * S], S * .05 * (1 + R()), ren, m.by, .55, 0); } if (h.t > 9) h.bitir = true; if (h.bitir && h.ac <= 0) { g.dispose(); G.children.forEach(q => q.material.dispose()); this.baska.delete('cirpici' + m.by); return false; } return true; }; this.H.push(h);
  }
  // --- Yıldız kalıbı: Meteor ------------------------------------------------------
  b_yildiz(A, S) { A.a0 = V(...this.c.pos); A.faz = 0; sfx.firla(S); this.c.stage.thud(this.c.pos.slice(), S * .4, 5); this.el((N, u) => { const k = yum(A.t / .3), d = A.faz ? 1 : 0; this.yerel(N, u, V(.27, -.27, -.74).lerp(V(0, -.42, -.62), k), -1.25 * k, .05, A.t * 5 * (1 - d), .8 + .5 * d); }); }
  // Yurumenin yerine gecer: [x, y, z] ya da null
  surukle(dt) {
    const A = this.A, c = this.c, S = c.S(); if (A?.k !== 'yildiz') return null; const t = A.t, YUK = .55, ASI = .2, IN = .26, W = c.world(); if (!A.faz) {
      const u = kis(t / YUK), y = A.a0.y + S * 5 * (1 - (1 - u) ** 2.2), [yaw] = c.bak(); A.a0.x -= sin(yaw) * S * dt * 1.2; A.a0.z -= cos(yaw) * S * dt * 1.2; if (t > YUK + ASI) { A.faz = 1; A.ust = V(A.a0.x, y, A.a0.z); const f = biteFrame(...c.bak()).f, h = this.aim(S * 9); let p = h?.p; if (!p || hypot(p[0] - A.a0.x, p[2] - A.a0.z) > S * 5.5) { const u = S * 1.5; p = [A.a0.x - sin(yaw) * u, 0, A.a0.z - cos(yaw) * u]; } p = [p[0], W.floorAt(p[0], p[2], y, .1 * S), p[2]]; A.alt = V(...p); sfx.vin(S); } return [A.a0.x, y, A.a0.z]; }
    const u = kis((t - YUK - ASI) / IN), P = V().lerpVectors(A.ust, A.alt, u * u); if (u >= 1 && !A.vur) { A.vur = true; const [yaw] = c.bak(); c.tx({ t: 'yet', a: 'vur', k: 'yildiz', c: A.alt.toArray(), yaw }); setTimeout(() => { if (this.A === A) this.kapat(); }, 60); } return P.toArray();
  }
  vur(m) { const S = this.c.S(), G = this.dev(NO.yildiz, m.r * 8.9), h = { G, t: 0, kim: m.by }, P = V(...m.c), yakin = P.distanceTo(V(...this.c.pos)) / S; sfx.meteor(S, 1 / (1 + yakin * .15)); if (yakin < 12) this.c.stage.shake(.5 / (1 + yakin * .3)); const ren = this.zeminRenk(m.c); this.c.stage.burst(m.c, m.r, ren.slice(0, 3), 40); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; this.c.stage.thud([m.c[0] + cos(a) * m.r * 1.7, m.c[1], m.c[2] + sin(a) * m.r * 1.7], m.r * .3, 1); } for (let i = 0; i < 46; i++) { const a = R() * 6.283, v = S * (1.6 + R() * 2.4); this.akis.parca([m.c[0] + cos(a) * m.r, m.c[1] + m.r * .1, m.c[2] + sin(a) * m.r], [cos(a) * v, S * (3 + R() * 3), sin(a) * v], m.r * (.14 + R() * .16), ren, m.by, .55 + R() * .25, S * 8); }
    h.adim = () => { const u = h.t; if (u > .6) return false; const y = u < .08 ? kar(.9, -.25, u / .08) : u < .28 ? -.25 : -.25 + yum((u - .28) / .32) * 1.6; this.dik(G, V(P.x, P.y + y * m.r, P.z), UP, null, V(cos(m.yaw || 0), 0, -sin(m.yaw || 0))); G.scale.setScalar(m.r * 8.9 * (1 - .9 * yum((u - .4) / .2))); return true; }; this.H.push(h); }
  // --- Et pençesi: Çekiş ---------------------------------------------------------
  b_pence(A, S) {
    const H = this.c.hero(); if (!H.arm2) { const a = H.arm2 = new THREE.Group(), u = utensil(NO.pence), el = H.h.clone(); el.scale.x = -1; el.position.x *= -1; a.add(u, el); a.traverse(o => { o.castShadow = false; o.frustumCulled = false; }); H.root.add(a); } sfx.stab(S); this.ses = dongu('ger', S); A.P = V(...A.h.p);
    this.el((N, u) => { // iki el dogal durusunda; pence noktanin iki yanina gecer, gerildikce kendine ceker
      const g = kis(A.t / PENCE[0]), k = yum(A.t / .13), cam = this.c.stage.camera, a = .72, D = V().copy(this.egri(A.P)).sub(cam.position).applyQuaternion(Q1.copy(cam.quaternion).invert()).divideScalar(S); if (D.length() > 1.25) D.setLength(1.25); D.z += .5 * (1 - k) + .22 * g; D.y += .1 * g; const tit = sin(A.t * 75) * .008 * g, ac = .3 - .06 * g;
      N.a = a; N.T.copy(D); N.T.x += ac + tit; N.q.setFromEuler(new THREE.Euler(-.3 + .75 * g, .32, .1)); const m = this.c.hero().arm2; m.visible = true; m.scale.setScalar(a); m.quaternion.setFromEuler(new THREE.Euler(-.3 + .75 * g, -.32, -.1)); D.x -= ac + tit; m.position.copy(D).sub(V(0, 0, u.tip * a).applyQuaternion(m.quaternion)); });
  }
  t_pence(A, dt, S) { this.sarj(kis(A.t / 1.45), [PENCE[0] / 1.45, PENCE[1] / 1.45], A.t > PENCE[0] && A.t < PENCE[1]); this.ses?.ayar(kis(A.t / PENCE[1])); this.fov = -5 * kis(A.t / PENCE[0]); if (Math.random() < dt * 9) this.c.stage.burst(A.h.p, A.r * .4, this.zeminRenk(A.h.p, A.h).slice(0, 3), 3); }
  e_pence(A, S) { this.fov = 6; const T = this.c.hero().arm2; }
  // --- Altın çatal: Ziyafet -------------------------------------------------------
  b_altin(A) { this.elT = .9; sfx.win(); this.el((N, u) => { const t = A.t, k = yum(t / .2), g = yum((t - .6) / .3); this.yerel(N, u, V(.27, -.27, -.74).lerp(V(.05, .02, -.75), k).lerp(V(.27, -.27, -.74), g), 1.45 * k * (1 - g), 6.28 * yum(t / .6), 0, .62); }); }

  // --- Dunyadaki dev aletler ---
  dev(i, s) { const G = utensil(i); G.scale.setScalar(s); G.traverse(o => { o.castShadow = true; o.frustumCulled = false; }); this.c.stage.scene.add(G); return G; }
  // Aletin ucu P'de, sapi h yonunde. uc: ucun sap yonundeki yeri (0. birim)
  dik(G, P, h, uc = null, yan = null, duz = false) { uc ??= -G.userData.tip; const z = A1.copy(h).normalize(), x = A2.copy(yan || (abs(z.y) > .95 ? V(1, 0, 0) : UP)); if (!yan && abs(z.y) <= .95) x.crossVectors(UP, z); x.addScaledVector(z, -x.dot(z)).normalize(); const y = A3.crossVectors(z, x); if (duz) M4.makeBasis(y, x.clone().negate(), z); else M4.makeBasis(x, y, z); G.quaternion.setFromRotationMatrix(M4); G.position.copy(P).addScaledVector(z, uc * G.scale.x); }
  ip() { const m = new THREE.Mesh(this.ipG ||= new THREE.CylinderGeometry(1, 1, 1, 8, 1).translate(0, .5, 0), this.ipM ||= (() => { const c = document.createElement('canvas'); c.width = 16; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff6ea'; g.fillRect(0, 0, 16, 64); g.fillStyle = '#e23a55'; for (let y = -16; y < 64; y += 32) { g.beginPath(); g.moveTo(0, y + 16); g.lineTo(16, y); g.lineTo(16, y + 16); g.lineTo(0, y + 32); g.fill(); } const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.y = 24; return new THREE.MeshStandardMaterial({ map: t, roughness: .4 }); })()); m.frustumCulled = false; this.c.stage.scene.add(m); return m; }
  cizgi(m, a, b, r) { const d = A1.subVectors(b, a), l = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.divideScalar(l || 1)); m.scale.set(r, l, r); }
  kaynak(kim, o) { if (kim === this.c.ben()) return this.elim(o); return this.agiz(kim, o) ? o : o.set(0, 0, 0); }

  // --- Sunucudan ---
  gelen(m) {
    if (m.c) m.c = this.yk(m.c); if (m.L?.map) m.L = m.L.map(c => this.yk(c)); const ben = m.by === this.c.ben(), k = m.k, S = this.c.S(), av = this.c.players.get(m.by)?.av;
    if (m.a === 'yok') { if (this.A?.k === k) { this.hz[k] = 0; this.kapat(); if (m.n === 'uzak') this.c.hint('Oraya yetişmiyor'); } return; }
    if (m.a === 'bas') {
      if (k === 'altin') { this.zi = { kat: m.kat, bit: now() + m.sure }; const ad = this.c.players.get(m.by)?.name; this.c.toast('Ziyafet!', ben ? 'Herkesin lokması büyüdü' : `${ad} sofrayı kurdu, lokmalar büyüdü`, 'odul'); if (!ben) sfx.win(); }
      this['g_' + k]?.(m); if (k === 'spatula' && m.id !== undefined) { const o = this.c.world().objects[m.id]; if (o && !o.gone) { this.akis.nesne(o, m.by, 'agiz'); const L = this.akis.L.at(-1); if (L) { L.t = 0; L.yol = this.takla(m.by); L.agza = sn => { L.yol = null; L.t = 0; L.sure = sn; L.a.copy(L.G.position); L.yay = .2; }; this.uc.set(m.id, L); } } }
      if (av && !ben) { av.yet = k; av.yetT = 1; if (k === 'burgu') this.baska.set('burgu' + m.by, { t: 0, c: V(...m.c), f: biteFrame(m.yaw, m.pitch).f, r: m.r, ren: this.zeminRenk(m.c) }); }
    } else if (m.a === 'bit') { if (av) av.yet = null; const h = this.baska.get(k + m.by); if (h && k === 'cirpici') h.bitir = true; if (k === 'burgu' || k === 'pizza') { h?.G?.removeFromParent(); this.baska.delete(k + m.by); } if (ben && this.A?.k === k && !this.A.bitti && this.A.Y.tus !== 'dokun') { this.A.bitti = true; this.kapat(); } }
    else if (m.a === 'yer') { const h = this.baska.get(k + m.by); if (h) h.hedef.set(...m.c); } else if (m.a === 'vur') this.vur(m); else if (m.a === 'kapti') { const e = this.uc.get('s' + m.by); if (e) { e.agza(.16); this.uc.delete('s' + m.by); } if (ben) { this.kapat(); this.elT = 0; sfx.kapti(m.zin); this.c.hint(m.zin > 1 ? `${m.zin} kez üst üste! +${m.sk} Şeker` : `Havada kaptın! +${m.sk} Şeker`, 1.3); this.hz.spatula = now() + .1; } }
    else if (m.a === 'kopar') { if (ben) { this.c.hint(m.tam ? 'Mükemmel çekiş!' : m.g < .8 ? 'Biraz daha germeliydin' : 'Fazla gerdin', 1.2); if (m.tam) sfx.chime(6); } sfx.pry(S, .25); }
    else if (m.a === 'esya') { if (m.k === 'dev' && !ben) return; if (ben) { sfx.chime(3); } } else if (m.a === 'konfeti') this.konfeti(m);
  }
  konfeti(m) { const S = this.c.S(), p = m.c, C = [0xff5d7a, 0xffd23f, 0x4fc3f7, 0x7ed957, 0xb388ff, 0xffffff]; sfx.meteor(S, .35); sfx.kiraz(); for (let i = 0; i < 90; i++) { const a = R() * 6.3, v = S * (1 + R() * 3); this.c.stage.emit(this.c.stage.cr, C[i % 6], { t: 2 + R() * 1.6, r: S * (.03 + R() * .035), x: p[0], y: p[1] + S * 1.6, z: p[2], vx: cos(a) * v, vy: S * (5 + R() * 5), vz: sin(a) * v, g: S * 5 }); } }
  // Butun yutulanlar: nesnenin kendisi ucar. Lokma iscisi izgarayi sonra kaldirir
  yut(m) {
    const W = this.c.world(), n = m.b.n, h = this.baska.get('cirpici' + m.by), ayak = n === 'ayak'; let i = 0;
    for (const id of m.b.ids) { const o = W.objects[id]; if (!o || o.gone) continue; const L = this.uc.get(id); if (L) { L.agza(.16); this.uc.delete(id); this.uc.delete('s' + m.by); continue; } this.akis.nesne(o, m.by, n === 'zipkin' ? 'agiz' : n, i++ * .025, n === 'hortum' && h ? h.c : null); if (n === 'zipkin') { const e = this.akis.L.at(-1); if (e) e.sure = .42; } }
    if (m.by === this.c.ben()) { this.topla(m); if (ayak) sfx.citir(this.c.S()); }
  }
  // Iscinin oydugu yer hazir. show: oyugu goster
  oyuldu(r, m, show, cutout) {
    const b = { ...m.b, c: this.yk(m.b.c) }, k = b.z, ben = m.by === this.c.ben(), c = this.c, S = c.S(), ren = this.renkler(m.flavor, r.top ?? null), uz = hypot(b.c[0] - c.pos[0], b.c[1] - c.pos[1], b.c[2] - c.pos[2]) / S; show(); if (ben && k === 'pizza') this.onay = (this.onay || 0) + 1; if (ben) { this.topla(m); if (this.A?.k === k) this.A.ren = ren; }
    if (uz > 45) { cutout?.geo.dispose(); return; }
    if (k === 'pizza' && !ben) this.baskaTeker(m, ren);
    if (cutout) {
      const A = this.akis; if (k === 'spatula') { const L = A.lokma(cutout, b, m.by, { sure: 1, gec: 0 }); L.yol = this.takla(m.by); this.uc.set('s' + m.by, L); }
      else if (k === 'catal') { const h = this.baska.get('catal' + m.by), L = A.lokma(cutout, b, m.by, { sure: .3, gec: 0 }), d = L.a.clone().sub(h?.uc || L.a), s0 = L.G.scale.x; if (h) L.yol = (o) => { if (!h.uc || !this.H.includes(h)) { o.agza(.18); return true; } o.G.position.copy(h.uc).add(d); d.multiplyScalar(.93); o.G.scale.setScalar(max(.05, min(1, .45 * S / o.boy + max(0, 1 - o.t * 3)))); return true; }; }
      else { const yuk = V(0, k === 'servis' ? S * .75 : S * .55, 0), L = A.lokma(cutout, b, m.by, { sure: .5, gec: 0 }), sag = V(cos(b.yaw), 0, -sin(b.yaw)), q0 = L.G.quaternion.clone(), t1 = k === 'servis' ? .42 : .3; L.yol = o => { const u = kis(o.t / t1), e = 1 - (1 - u) ** 3; o.G.position.copy(o.a).addScaledVector(yuk, e); o.G.quaternion.copy(Q1.setFromAxisAngle(sag, e * (k === 'servis' ? -.35 : .5))).multiply(q0); if (u >= 1) o.agza(k === 'servis' ? .5 : .38); return true; }; sfx.tear(S, 1 / (1 + uz * .2)); }
    }
    if (k !== 'pizza' && k !== 'cirpici' && uz < 14) sfx.tear(S, .5 / (1 + uz * .25)); if (k !== 'pizza') c.stage.burst(b.c, b.r * .8, ren.slice(0, 3), 8);
    if (k === 'kasik') for (let i = 0; i < 14; i++) { const a = R() * 6.3; this.akis.parca([b.c[0] + cos(a) * b.r, b.c[1] + b.r, b.c[2] + sin(a) * b.r], [cos(a) * S * 1.4, S * (3 + R() * 2), sin(a) * S * 1.4], b.r * (.2 + R() * .2), ren, m.by, .5, S * 5); }
    if (!ben && (k === 'kepce' || k === 'burgu')) for (let i = 0; i < 5; i++) { const a = R() * 6.3; this.akis.parca([b.c[0], b.c[1] + b.r * .5, b.c[2]], [cos(a) * S * 1.6, S * (2 + R()), sin(a) * S * 1.6], b.r * .35, ren, m.by, .3, S * 5); }
    if (m.felled && uz < 20) sfx.crack();
  }
  buyuk(k) { return BUYUK.includes(k); }
  // Arkadasin tekeri: yarik parcalarini izleyen dev kesici
  baskaTeker(m, ren) { const b = { ...m.b, c: this.yk(m.b.c) }, F = biteFrame(b.yaw, b.pitch), E = V(); for (let i = 0; i < 3; i++) E.add(V(...[F.r, F.u, F.f][i]).multiplyScalar(b.e[i])); const uc = V(...b.c).addScaledVector(E, .5), n = V(...F.f).negate(); let h = this.baska.get('pizza' + m.by); const ro = 2.3 * b.r, S = this.c.S();
    if (!h) { h = { G: this.dev(NO.pizza, ro / DISK), W: uc.clone(), y: V(), hd: uc.clone(), n, kim: m.by, t: 0, don: 0 }; h.adim = dt => { if (this.baska.get('pizza' + m.by) !== h) return false; const v = V().subVectors(h.hd, h.W), l = v.length(); h.W.addScaledVector(v, 1 - exp(-dt * 11)); h.don += l * (1 - exp(-dt * 11)) / ro; const el = this.kaynak(h.kim, V()).sub(h.W), yan = V().crossVectors(h.y, h.n).normalize(); el.addScaledVector(yan, -el.dot(yan)).normalize(); if (el.dot(h.n) < .3) el.addScaledVector(h.n, .4).normalize(); h.G.scale.setScalar(ro / DISK); this.dik(h.G, h.W, el, .22, yan); const s = h.G.userData.spin; if (s) s.rotation.x = -h.don; return true; }; this.H.push(h); this.baska.set('pizza' + m.by, h); }
    h.hd.copy(uc); h.n = n; if (E.length() > .02) h.y.copy(E).normalize(); const sag = V().crossVectors(h.y, n); for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; this.akis.parca([uc.x - E.x * R(), uc.y - E.y * R(), uc.z - E.z * R()], [sag.x * s * S * 1.4 + n.x * S, sag.y * s * S + n.y * S * 2.4, sag.z * s * S * 1.4 + n.z * S], b.r * .5, ren, m.by, .3, S * 5); } if (R() < .35) sfx.citir(S, .3); }
  topla(m) { this.top += m.kcal; this.topT = 1.2; this.c.kazanc(FLAVORS[m.flavor][0], this.top); }

  // --- Her kare ---
  tick(dt) {
    const c = this.c, S = c.S(), A = this.A; if (this.onx !== undefined && (abs(c.pos[0] - this.onx) > 700 || abs(c.pos[2] - this.onz) > 700)) this.kay(-sarfTam(this.onx - c.pos[0]), -sarfTam(this.onz - c.pos[2])); this.onx = c.pos[0]; this.onz = c.pos[2]; this.elT = max(0, (this.elT || 0) - dt); if ((this.topT = (this.topT || 0) - dt) < 0 && !A) this.top = 0;
    if (A) { A.t += dt; this['t_' + A.k]?.(A, dt, S); if (this.A === A && A.Y.tus === 'dokun' && !['spatula', 'yildiz'].includes(A.k) && !(this.elT > 0)) this.kapat(); } else this.fov *= exp(-dt * 5); if (A?.k !== 'spatula' && !$('kap').hidden) $('kap').hidden = true;
    for (let i = this.H.length - 1; i >= 0; i--) { const h = this.H[i]; h.t += dt; if (!h.adim(dt)) { h.G?.removeFromParent(); this.H.splice(i, 1); } } for (const [k, h] of this.baska) if (k.startsWith('burgu')) { h.t += dt; this.talas(h.c, h.f, h.r, +k.slice(5), dt, h, S, h.ren); if (h.t > 6) this.baska.delete(k); }
    if (this.ucus) this.ucus.t += dt; this.akis.tick(dt, S); this.seritCiz(); this.goz(dt, S);
  }
  // Ziyafette altin piriltilar
  goz(dt, S) { const z = this.ziyafet; document.body.classList.toggle('ziyafet', !!z); this.c.hero()?.altin?.(!!z); if (!z) return; if (R() < dt * 26) { const L = [...this.c.players.values()], p = L[floor(R() * L.length)], q = this.yk(p?.av?.pos || this.c.pos), a = R() * 6.3; this.c.stage.emit(this.c.stage.cr, R() < .5 ? 0xffd23f : 0xfff3b0, { t: .9, r: S * .022, x: q[0] + cos(a) * S * .9, y: q[1] + S * R() * 1.6, z: q[2] + sin(a) * S * .9, vx: 0, vy: S * 1.1, vz: 0, g: -S * .3 }); } }

  // --- Gosterge ---------------------------------------------------------------
  gostergeKur() { const e = $('yet'); this.g = { kok: e, ad: e.querySelector('b'), alt: e.querySelector('span'), im: e.querySelector('img') }; setInterval(() => this.ciz(), 100); }
  salla() { const e = this.g.kok; e.classList.remove('yok'); void e.offsetWidth; e.classList.add('yok'); }
  sarj(k, bolge, ok) { const e = $('yetsarj'); e.hidden = false; e.classList.toggle('ok', ok); e.style.setProperty('--k', k); const b = e.querySelector('u'); b.hidden = !bolge; if (bolge) { b.style.left = bolge[0] * 100 + '%'; b.style.width = (bolge[1] - bolge[0]) * 100 + '%'; } }
  ciz() {
    const c = this.c, id = TOOLS[c.tool()]?.id, Y = YET[id], g = this.g; if (!Y || !g) return; const lv = this.lv(id), A = this.A, kal = this.kalan(id), acik = lv >= 0, yeter = this.sk >= bedel(id, 0); let k = acik ? 1 - kal / Y.bekle[lv] : 0; if (A && Y.tus === 'basili') { k = 1 - A.t / Y.sure[lv]; }
    const s = [id, acik, yeter, Math.round(k * 60), Math.ceil(kal), !!A, !!c.ikon(c.tool())].join(); if (s === this.gs) return; this.gs = s; g.ad.textContent = Y.ad; g.alt.textContent = acik ? A && Y.tus === 'basili' ? 'Basılı tut' : kal > .05 ? `${Math.ceil(kal)} sn` : Y.tus === 'dokun' ? 'Sağ tık' : 'Sağ tıkı basılı tut' : yeter ? 'Dükkândan aç: U' : `${bedel(id, 0)} Şeker`;
    g.kok.style.setProperty('--k', max(0, min(1, k)).toFixed(3)); g.kok.classList.toggle('kilit', !acik); g.kok.classList.toggle('hazir', acik && kal <= .05); g.kok.classList.toggle('acik', !!A); g.kok.classList.toggle('al', !acik && yeter); g.im.src = c.ikon(c.tool()) || '';
  }
}
