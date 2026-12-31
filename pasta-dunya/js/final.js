// Oyunun sonu, istemci yani: kabuk cekilir, cekirdek ve dev mum gorunur, herkes birlikte ufler, isik patlar. Asamalari sunucu yurutur (../../final.js).
// Mum duz haritada, bakis yonunde ~70 derece otede durur; bukulunce gezegenin ust kenarindan dik yukselir. Yeri herkesin kendi ekranina gore
import * as THREE from 'three';
import { PLATE_Y } from '../shared/world.js';
import { SURE } from '../shared/son.js';
import { uEri } from './kuregor.js';
import { sfx, dongu } from './sound.js';
const { min, max, sin, cos, exp, PI, random } = Math, yum = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); }, $ = id => document.getElementById(id);
const BOYU = 150, EN = 15, UZAK = 244.5 * 1.2, ALEV = 52; // metre
const zip = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - 2 ** (-9 * t) * cos(t * 13);

function mumAgi() {
  const g = new THREE.CylinderGeometry(EN, EN * 1.04, BOYU, 40, 60).translate(0, BOYU / 2, 0), P = g.attributes.position, C = new Float32Array(P.count * 3), a = new THREE.Color(0xfff2dc), b = new THREE.Color(0xef7f9c), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = sin(Math.atan2(z, x) * 2 + y * .085), k = 1 + .035 * s; P.setXYZ(i, x * k, y, z * k); c.copy(a).lerp(b, yum((s + .15) / .3)).toArray(C, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
function alevAgi() { const L = []; for (let i = 0; i <= 24; i++) { const u = i / 24; L.push(new THREE.Vector2(max(0, sin(PI * u ** .62)) * (1 - u * .35) * .3, u)); } return new THREE.LatheGeometry(L, 24); }

export class FinalGor {
  // c: {stage, tx, ben(), adlar(): Map id -> {name, color}, renkler}
  constructor(c) {
    this.c = c; this.as = ''; this.t = 0; this.p = 0; this.pg = 0; this.basili = false; this.toplam = 0;
    const bas = v => { if (v && this.as !== 'ufle' || v === this.basili) return; this.basili = v; c.tx({ t: 'ufle', b: v ? 1 : 0 }); if (v) this.ses ||= dongu('ruzgar', 3); else this.sus(); };
    addEventListener('pointerdown', () => bas(true)); addEventListener('pointerup', () => bas(false)); addEventListener('blur', () => bas(false));
    addEventListener('keydown', e => { if (this.as === 'ufle' && ['Space', 'KeyF'].includes(e.code)) { e.preventDefault(); if (!e.repeat) bas(true); } }); addEventListener('keyup', e => { if (['Space', 'KeyF'].includes(e.code)) bas(false); });
  }
  sus() { this.ses?.(); this.ses = null; }
  kurSahne() {
    if (this.G) return; const G = this.G = new THREE.Group(), ekle = (g, m, p = G) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; p.add(q); return q; }, std = o => new THREE.MeshStandardMaterial({ roughness: .5, ...o });
    const isi = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
    this.mum = ekle(mumAgi(), std({ vertexColors: true })); this.mum.castShadow = true;
    ekle(new THREE.LatheGeometry([[46, -2], [47, 0], [43, 4], [34, 9], [20, 12], [0, 13]].map(([x, y]) => new THREE.Vector2(x, y)), 48), std({ color: 0xfff0da, roughness: .6 })); // dipteki krema
    const top = new THREE.SphereGeometry(6.5, 20, 14); for (let i = 0; i < 12; i++) { const a = i / 6 * PI, q = ekle(top, std({ color: i % 2 ? 0xef6f8e : 0xfff0da, roughness: .4 })); q.position.set(cos(a) * 42, 4.5, sin(a) * 42); }
    this.ust = new THREE.Group(); G.add(this.ust); ekle(new THREE.CylinderGeometry(1, 1.3, 13, 10, 3).translate(0, 6, 0), std({ color: 0x3a2320, roughness: 1 }), this.ust);
    this.alev = new THREE.Group(); this.alev.position.y = 9; this.ust.add(this.alev); const A = alevAgi(); for (const [k, r, o] of [[1, 0xff7a1c, .75], [.72, 0xffb52e, .85], [.42, 0xfff3c4, 1]]) { const q = ekle(A, isi(r, o), this.alev); q.scale.setScalar(k); q.renderOrder = 6; }
    const hm = std({ color: 0, emissive: 0xffb45a, transparent: true, opacity: .42, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, roughness: 1 }), eski = hm.onBeforeCompile; this.hale = ekle(new THREE.SphereGeometry(1, 32, 24), hm, this.ust); this.hale.position.y = 32; this.hale.renderOrder = 5;
    hm.onBeforeCompile = (q, r) => { eski?.call(hm, q, r); q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', 'float hz=clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);diffuseColor.a*=hz*hz*hz*hz;outgoingLight=totalEmissiveRadiance;\n#include <opaque_fragment>'); };
  }
  // t: o asamada gecen sure (gec katilan icin)
  basla(as, t = 0, pos = [0, 0, 0], yaw = 0) {
    this.kurSahne(); const st = this.c.stage; st.scene.add(this.G); this.f = [-sin(yaw), -cos(yaw)]; this.G.position.set(pos[0] + this.f[0] * UZAK, PLATE_Y - .5, pos[2] + this.f[1] * UZAK); this.o = [...pos]; this.yaw = yaw; this.pg = this.p = 0; this.gec(as, t); $('final').hidden = false;
  }
  gec(as, t = 0) {
    this.sus(); if (as === 'bitti' && this.as === 'ufle') sfx.pop(); this.as = as; this.t = t; this.basili = false; this.isik = t > 2; this.cikti = t > 7.6;
    this.toplam = as === 'cekirdek' ? t : SURE.CEKIRDEK; $('fuf').hidden = as !== 'ufle'; if (as === 'ufle') sfx.olay(); if (as === 'bitti') this.yaz('', '');
  }
  yaz(a, b) { if (this.yazili === a + b) return; this.yazili = a + b; const e = $('fyazi'); e.classList.remove('on'); void e.offsetWidth; if (a) { $('fbas').textContent = a; $('falt').textContent = b; e.classList.add('on'); } }
  ileti(m) {
    if (m.as !== this.as) this.gec(m.as, m.s); this.p = m.p; if (m.as !== 'ufle') return; if (m.u.includes(this.c.ben()) !== this.basili) this.c.tx({ t: 'ufle', b: this.basili ? 1 : 0 }); /* baglanti kopup geldiyse sunucu bilmez */ const tek = m.n < 2;
    this.yaz(tek ? 'Mumu üfle!' : 'Hep birlikte üfleyin!', 'Fareyi ya da boşluk tuşunu basılı tut');
    $('fkim').replaceChildren(...[...this.c.adlar()].map(([id, p]) => { const e = document.createElement('span'); e.className = m.u.includes(id) ? 'on' : ''; e.style.setProperty('--r', this.c.renkler[p.color]); e.textContent = p.name; return e; }));
    $('fsay').textContent = tek ? '' : m.g < m.n ? `${m.u.length} kişi üflüyor, ${m.g} kişi yeter` : `${m.n} kişiden ${m.u.length} kişi üflüyor`;
  }
  kapat() { if (!this.as) return; this.as = ''; this.basili = false; this.sus(); this.G.removeFromParent(); $('final').hidden = true; $('fkara').style.opacity = $('fisik').style.opacity = 0; this.yaz('', ''); this.K = null; this.c.stage.uzay(0); }
  konfeti() {
    this.K = []; const r = ['#f3a3a8', '#f7cf7a', '#9cc9a8', '#fff0da', '#b497e7', '#7fc4ea']; for (let i = 0; i < 190; i++) { const s = i % 2 ? 1 : -1; this.K.push({ x: s > 0 ? -.02 : 1.02, y: .75 + random() * .3, u: s * (.25 + random() * .75), v: -(.7 + random() * 1.05), a: random() * 6, w: (random() - .5) * 14, e: 5 + random() * 7, r: r[i % 6], g: random() * .35 }); }
  }
  konfetiCiz(dt) {
    const c = $('fkon'), W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d'); let kaldi = false;
    for (const k of this.K) {
      if (k.g > 0) { k.g -= dt; kaldi = true; continue; } k.u *= exp(-dt * 1.1); k.v = min(.16 + k.e * .008, k.v + dt * 1.25); k.x += k.u * dt; k.y += k.v * dt; k.a += k.w * dt; if (k.y > 1.05) continue; kaldi = true;
      x.save(); x.translate(k.x * W + sin(k.a * .7) * 9, k.y * H); x.rotate(k.a); x.scale(1, cos(k.a * 1.7)); x.fillStyle = k.r; x.fillRect(-k.e, -k.e * .55, k.e * 2, k.e * 1.1); x.restore();
    }
    if (!kaldi) this.K = null;
  }
  // Her karede: kamera ve sahne. Donen: kabuk ne kadar cekildi (0..1)
  tick(dt, cam, goz, egim) {
    const st = this.c.stage, z = performance.now() / 1000; this.t += dt; if (this.as === 'cekirdek') this.toplam += dt; const T = this.toplam, u = yum(T / 5.5), k = min(1, max(0, (T - 3.6) / 3.9)), m = zip((T - 7.6) / 1.8), [fx, fz] = this.f;
    cam.position.set(...goz); cam.rotation.set(egim * (1 - u), this.yaw + sin(z * .13) * .05 * u, 0); st.clear(k); st.uzay(u, [0, this.sapma ?? .3]);
    if (k > 0 && k < 1) { if (random() < dt * 30) { const a = random() * 2 * PI, r = uEri.value.x; st.burst([goz[0] + cos(a) * r, 6, goz[2] + sin(a) * r], 16, [0xf2cf9a, 0x8a4b2a, 0xfff0da, 0x7fb35a], 5); } if (!(this.gum > T)) { this.gum = T + .42; sfx.thud(.35 + .4 * k, 4); } } else this.gum = 0;
    if (this.as === 'cekirdek') { if (T > .6 && T < 4.6) this.yaz('Dünya bitti!', 'Son kırıntılar da gidiyor'); else if (T > 8) this.yaz('Geriye çekirdek kaldı', 'Bir de üstündeki mum'); else this.yaz('', ''); if (m > 0 && !this.cikti) { this.cikti = true; sfx.firla(6); } }
    this.pg += (this.p - this.pg) * (1 - exp(-dt * 10)); $('fcubuk').style.transform = `scaleX(${this.pg})`; this.G.visible = m > 0; this.mum.scale.y = max(.001, m); this.ust.position.y = (BOYU - 2) * m;
    // Alev: uflendikce kuculur, titrer, arkaya yatar
    const say = this.as === 'ufle' ? this.pg : 0, bitti = this.as === 'bitti', yan = bitti ? max(0, 1 - this.t / .25) : yum((T - 9) / 1.2), b = max(.01, ALEV * yan * (1 - say * .62) * (1 + sin(z * 11) * .04 + sin(z * 17.3) * .03 * (1 + say * 5))), en = b * (1.15 + say * .5), yat = (this.basili ? .22 : 0) + say * .75 + sin(z * 23) * .12 * say;
    this.alev.visible = this.hale.visible = yan > .001; this.alev.scale.set(en, b, en); this.alev.rotation.set(fz * yat, 0, sin(z * 3.1) * .05 - fx * yat); this.hale.scale.setScalar(b * 1.05); this.hale.position.y = 9 + b * .3;
    // Uflenen hava: gezegenin ustunden aleve giden bulutcuklar
    if (this.as === 'ufle' && (this.basili || this.pg > .02) && random() < dt * 26) { const y = PLATE_Y + 60 + random() * 50, h = PLATE_Y + BOYU + 25 - y, s = (random() - .5) * 60; st.emit(st.pf, 0xffffff, { puff: true, t: 1, r: 7 + random() * 8, x: this.o[0] - fz * s + fx * 40, y, z: this.o[2] + fx * s + fz * 40, vx: (fx * (UZAK - 40) + fz * s) * 4, vy: h, vz: (fz * (UZAK - 40) - fx * s) * 4, g: 0 }); }
    if (bitti) { // karanlik, sonra isik ve konfeti
      const t = this.t; $('fkara').style.opacity = .82 * yum(t / .35) * (1 - yum((t - 1.5) / .25)); $('fisik').style.opacity = t < 1.5 ? 0 : .9 * exp((1.5 - t) * 2.2);
      if (t > .15 && t < 2 && random() < dt * 18) st.emit(st.pf, 0xd8d2dc, { puff: true, t: 1.6, r: 6 + random() * 6, x: this.G.position.x + (random() - .5) * 6, y: PLATE_Y + BOYU + 14, z: this.G.position.z, vx: (random() - .5) * 30, vy: 55, vz: 0, g: 0 });
      if (t > 1.5 && !this.isik) { this.isik = true; sfx.win(); this.konfeti(); this.yaz('Afiyet olsun!', this.c.adlar().size > 1 ? 'Koca dünyayı birlikte yediniz' : 'Koca dünyayı tek başına yedin'); } if (t > 5.4) this.yaz('', '');
    }
    if (this.K) this.konfetiCiz(dt); return k;
  }
}
