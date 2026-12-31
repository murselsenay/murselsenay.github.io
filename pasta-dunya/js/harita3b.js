// Dunya haritasi (M): cevrilebilen kure. Kucuk haritanin resmi (main.js base) ve ustune cizilen yapilar, golgelendiricide kureye sarilir;
// isimler, oyuncular ve hedef duz bir tuvale yazilir. Oyunun kuresiyle ayni hesap: ortadaki nokta merkez, uzaklik yay boyu.
//   new Harita3b(d)  d: {world(), base(), boya(id), oyuncular() -> [{ad, renk, x, z, ben, yaw}], hedef() -> {x, z, ad} | null, kapat()}
//   isit(stage) lobide programi ve yapi resmini hazirlar, ac() acilista resmi birlestirir, tick(renderer, dt) her karede; acikken oyunun kendisi cizilmez
import * as THREE from 'three';
import { BOY, YARI, R0, sarf, sark } from '../shared/kure.js';
const { min, max, sin, cos, hypot, PI, exp, abs, round } = Math, W = 1536;
const FS = `varying vec2 u;uniform sampler2D tH;uniform vec2 uEk,uK;uniform float uR,uT;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 p=(u-.5)*uEk/uR;float r=length(p);vec3 c=mix(vec3(.085,.05,.15),vec3(.035,.02,.08),clamp(r*.45,0.,1.));
 vec2 g=u*uEk/38.,i=floor(g);float s=h(i);if(s>.86){vec2 q=g-i-vec2(h(i+3.),h(i+7.))*.6-.2;c+=vec3(1.,.9,.8)*exp(-dot(q,q)*900.)*(.4+.6*h(i+11.));}
 float px=1.5/uR;c+=vec3(.35,.62,1.)*exp(-max(r-1.,0.)*13.)*.62*step(1.-px,r);
 if(r<1.+px){float rr=min(r,.9999),z=sqrt(1.-rr*rr),t=acos(z);vec2 d=r>1e-5?p/r:vec2(0.);vec2 f=(uK+vec2(d.x,-d.y)*t*${R0.toFixed(4)}+${YARI}.)/${BOY}.;
  // Kenarda resim sikisir: orada daha kucuk halinden oku
  vec4 m=textureGrad(tH,vec2(f.x,f.y),vec2(1.,0.)*${R0.toFixed(4)}/${BOY}./uR/max(z,.12),vec2(0.,1.)*${R0.toFixed(4)}/${BOY}./uR);vec3 k=mix(vec3(.42,.17,.05),m.rgb/max(m.a,.01),smoothstep(.2,.8,m.a));k=pow(k,vec3(1.9));
  vec3 n=vec3(p,z);float l=max(dot(n,normalize(vec3(-.45,.6,.75))),0.);vec3 b=k*(.34+.95*l)+vec3(.35,.6,1.)*pow(1.-z,3.2)*.42+vec3(1.,.95,.85)*pow(l,40.)*.05;c=mix(c,pow(b,vec3(.5263)),smoothstep(1.+px,1.-px,r));}
 gl_FragColor=vec4(c,1.);}`;

export class Harita3b {
  constructor(d) {
    this.d = d; this.K = [0, 0]; this.H = null; this.yak = 1; this.yakH = 1; this.v = [0, 0];
    const s = this.kok = document.createElement('section'); s.className = 'screen'; s.id = 'harita'; s.hidden = true; s.style.cssText = 'background:none;backdrop-filter:none;padding:0;cursor:grab;touch-action:none';
    const c = this.tu = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; const y = document.createElement('div'); y.style.cssText = 'position:absolute;left:0;right:0;bottom:22px;text-align:center;color:#fdeed2;font:600 15px var(--f);text-shadow:0 2px 6px rgba(20,8,24,.8);pointer-events:none'; y.innerHTML = 'Sürükle: çevir &nbsp; Tekerlek: yaklaş &nbsp; <kbd>Boşluk</kbd> kendine dön &nbsp; <kbd>M</kbd> kapat';
    const st = document.createElement('style'); st.textContent = 'body:has(#harita:not([hidden])) :is(#dot,#yol,#hint,#lock){visibility:hidden}'; s.append(st, c, y); document.body.append(s); this.x = c.getContext('2d');
    let bas = null; s.addEventListener('pointerdown', e => { bas = [e.clientX, e.clientY, 0]; this.H = null; this.v = [0, 0]; s.setPointerCapture(e.pointerId); s.style.cursor = 'grabbing'; });
    s.addEventListener('pointermove', e => { if (!bas) return; const k = R0 / this.R, dx = (e.clientX - bas[0]) * k, dz = (e.clientY - bas[1]) * k; bas[2] += abs(e.clientX - bas[0]) + abs(e.clientY - bas[1]); bas[0] = e.clientX; bas[1] = e.clientY; this.K[0] = sark(this.K[0] - dx); this.K[1] = sark(this.K[1] - dz); this.v = [-dx * 30, -dz * 30]; this.son = performance.now(); });
    const birak = () => { bas = null; s.style.cursor = 'grab'; if (performance.now() - (this.son || 0) > 80) this.v = [0, 0]; }; s.addEventListener('pointerup', birak); s.addEventListener('pointercancel', birak);
    s.addEventListener('wheel', e => { this.yakH = max(1, min(5, this.yakH * exp(-e.deltaY * .0012))); }, { passive: true });
    this.u = { tH: { value: null }, uEk: { value: new THREE.Vector2() }, uK: { value: new THREE.Vector2() }, uR: { value: 1 }, uT: { value: 0 } };
    this.sah = new THREE.Scene(); this.kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FS })); q.frustumCulled = false; this.sah.add(q);
  }
  // Program onceden derlensin: M'ye ilk basista takilmasin
  isit(stage) { if (stage.agirHazir) stage.agirHazir.then(() => stage.renderer.compileAsync(this.sah, this.kam)).then(() => { const t = setInterval(() => { if (this.d.world() && this.yapi(400)) clearInterval(t); }, 60); }).catch(() => 0); else setTimeout(() => this.isit(stage), 1000); }
  ben() { return this.d.oyuncular().find(p => p.ben); }
  ac() {
    const b = this.ben(); if (b) this.K = [sark(b.x), sark(b.z)]; this.H = null; this.v = [0, 0]; this.yak = .82; this.yakH = 1;
    if (!this.kat) this.yapi(1e9); this.birles(); this.eskidi();
  }
  // Yapilarin ustten resmi parca parca cizilir (25 bin nesne tek karede 0,2 sn tutar); bitince eskisinin yerine gecer
  eskidi() { const w = this.d.world(); if (this.is || !w || w === this.sonW && w.eaten === this.sonE) return; this.sonW = w; this.sonE = w.eaten; const c = document.createElement('canvas'); c.width = c.height = W; this.is = { w, i: 0, c, g: c.getContext('2d', { willReadFrequently: true }) }; }
  yapi(n) {
    if (!this.is) { this.eskidi(); if (!this.is) return false; } const { w, g } = this.is, k = W / BOY, L = w.objects, son = min(L.length, this.is.i + n);
    const koy = (o, renk) => { const e = 2 * Math.atan2(o.q[1], o.q[3]), a = o.ax * k, b = o.az * k; for (const X of abs(o.wx) > YARI - 40 ? [0, o.wx > 0 ? -W : W] : [0]) for (const Z of abs(o.wz) > YARI - 40 ? [0, o.wz > 0 ? -W : W] : [0]) { g.save(); g.translate((o.wx + YARI) * k + X, (o.wz + YARI) * k + Z); g.rotate(-e); g.fillStyle = 'rgba(35,15,35,.35)'; g.fillRect(1.5 - a, 1.5 - b, 2 * a, 2 * b); g.fillStyle = renk; g.fillRect(-a, -b, 2 * a, 2 * b); g.restore(); } };
    for (; this.is.i < son; this.is.i++) { const o = L[this.is.i]; if (!o || o.gone || o.t === 'zemin' || o.rad <= 2.2) continue; const T = o.p.type; if (T.leaf && !T.win) { g.fillStyle = '#3c8a34'; g.beginPath(); g.arc((o.wx + YARI) * k, (o.wz + YARI) * k, max(1.6, min(o.ax, o.az) * k * .8), 0, 7); g.fill(); } else { const v = T.vars, r = v[o.v % v.length]; koy(o, o.ay > 3 && T.win || o.ay > 9 ? '#' + (typeof r === 'number' ? r : 0xb8a890).toString(16).padStart(6, '0') : '#8a5a50'); } }
    if (this.is.i < L.length) return false; this.kat = this.is.c; this.is = null; return true;
  }
  // Yuzey ve yenen yerler + yapilar -> kurenin dokusu
  birles() {
    const c = this.res ||= Object.assign(document.createElement('canvas'), { width: W, height: W }), g = this.resG ||= c.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, W, W); g.drawImage(this.d.base(), 0, 0, W, W); g.drawImage(this.kat, 0, 0);
    if (!this.dok) { this.dok = new THREE.CanvasTexture(c); this.dok.wrapS = this.dok.wrapT = THREE.RepeatWrapping; this.dok.flipY = false; this.dok.colorSpace = THREE.NoColorSpace; this.dok.minFilter = THREE.LinearMipmapLinearFilter; this.dok.anisotropy = 8; this.u.tH.value = this.dok; } this.dok.needsUpdate = true;
  }
  git(x, z) { this.H = [x, z]; this.v = [0, 0]; }
  // Duz nokta -> ekran. on: gorunen yarida mi, c: kenara yakinlik
  yer(x, z) { const dx = sarf(x - this.K[0]), dz = sarf(z - this.K[1]), s = hypot(dx, dz), t = min(PI, s / R0), k = s > 1e-6 ? sin(t) / s * this.R : this.R / R0; return { x: this.mx + dx * k, y: this.my + dz * k, on: t < PI / 2, c: cos(t), a: s > 1e-6 ? [dx / s, dz / s] : [0, 0], s }; }
  tick(renderer, dt) {
    const w = innerWidth, h = innerHeight, D = min(2, devicePixelRatio || 1), t = this.tu, x = this.x; if (t.width !== round(w * D) || t.height !== round(h * D)) { t.width = round(w * D); t.height = round(h * D); }
    this.yak += (this.yakH - this.yak) * (1 - exp(-dt * 7)); this.R = min(w, h) * .39 * this.yak; this.mx = w / 2; this.my = h / 2 - 16;
    if (this.H) { const a = 1 - exp(-dt * 5), dx = sarf(this.H[0] - this.K[0]), dz = sarf(this.H[1] - this.K[1]); this.K[0] = sark(this.K[0] + dx * a); this.K[1] = sark(this.K[1] + dz * a); if (hypot(dx, dz) < .5) this.H = null; } else { const f = exp(-dt * 2.6); this.K[0] = sark(this.K[0] + this.v[0] * dt); this.K[1] = sark(this.K[1] + this.v[1] * dt); this.v[0] *= f; this.v[1] *= f; }
    this.resT = (this.resT || 0) + dt; if (this.is) { if (this.yapi(400)) this.birles(); } else if (this.resT > 3) { this.resT = 0; this.eskidi(); } // yenen yerler acikken de guncellensin
    const u = this.u; u.uEk.value.set(w, h); u.uK.value.set(...this.K); u.uR.value = this.R; this.kam.position.set(0, 0, 0); renderer.setRenderTarget(null); renderer.info.reset(); renderer.render(this.sah, this.kam);
    this.yazilar(x, w, h, D);
  }
  yazilar(x, w, h, D) {
    x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const P = this.d.world().plan, dolu = [];
    const yaz = (s, X, Y, boy, renk, a, kalin = 700) => { x.globalAlpha = a; x.font = `${kalin} ${boy}px Baloo, Nunito, sans-serif`; x.strokeStyle = 'rgba(38,14,40,.85)'; x.lineWidth = boy * .26; x.strokeText(s, X, Y); x.fillStyle = renk; x.fillText(s, X, Y); x.globalAlpha = 1; };
    const sigar = (s, X, Y, boy) => { x.font = `700 ${boy}px Baloo, Nunito, sans-serif`; const g = x.measureText(s).width / 2 + 5, k = boy * .62; if (dolu.some(q => abs(q[0] - X) < q[2] + g && abs(q[1] - Y) < q[3] + k)) return false; dolu.push([X, Y, g, k]); return true; };
    const nokta = (p, r, renk) => { x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fillStyle = renk; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#fff'; x.stroke(); };
    // Arka yuzde kalan: kenarda, en kisa yolu gosteren ok
    const kenar = (p, renk, ad) => { const [a, b] = p.a, R = min(this.R, min(w, h) * .41) + 15, X = this.mx + a * R, Y = this.my + b * R; x.save(); x.translate(X, Y); x.rotate(Math.atan2(b, a)); x.beginPath(); x.moveTo(11, 0); x.lineTo(-7, 8); x.lineTo(-3, 0); x.lineTo(-7, -8); x.closePath(); x.fillStyle = renk; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.restore(); const sag = a > -.02; x.textAlign = sag ? 'left' : 'right'; yaz(`${ad}, ${round(p.s)} m`, X + (sag ? 18 : -18), Y + b * 4, 14, '#fff', 1); x.textAlign = 'center'; };
    // Once oyuncular ve hedef yerini alsin, sonra buyukten kucuge bolge adlari
    const O = this.d.oyuncular(), H = this.d.hedef();
    if (H) { const p = this.yer(H.x, H.z); if (p.on && hypot(p.x - this.mx, p.y - this.my) < this.R) { const n = 7 + sin(performance.now() / 260) * 1.5; x.save(); x.translate(p.x, p.y); x.rotate(PI / 4); x.fillStyle = '#e0465c'; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.rect(-n, -n, 2 * n, 2 * n); x.fill(); x.stroke(); x.restore(); dolu.push([p.x, p.y, 12, 12]); if (sigar(H.ad, p.x, p.y + 23, 14)) yaz(H.ad, p.x, p.y + 23, 14, '#ffd9dd', 1); } else kenar(p, '#e0465c', H.ad); }
    for (const o of O) {
      const p = this.yer(o.x, o.z); if (!p.on) { kenar(p, o.renk, o.ad); continue; }
      if (o.ben) { x.save(); x.translate(p.x, p.y); x.rotate(-o.yaw); x.beginPath(); x.moveTo(0, -14); x.lineTo(9.5, 10); x.lineTo(0, 5); x.lineTo(-9.5, 10); x.closePath(); x.fillStyle = o.renk; x.fill(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke(); x.restore(); } else nokta(p, 7.5, o.renk);
      dolu.push([p.x, p.y, 13, 13]); const ad = o.ben ? 'Sen' : o.ad; sigar(ad, p.x, p.y - 24, 16); yaz(ad, p.x, p.y - 24, 16, '#fff', 1, 800);
    }
    const B = [...P.bolgeler || []].sort((a, b) => (b.tur === 'sehir') - (a.tur === 'sehir') || b.r - a.r);
    for (const b of B) { const p = this.yer(b.x, b.z); if (p.c < .16) continue; const s = b.tur === 'sehir', hava = /^havalimani/.test(b.id), boy = (s ? 19 : 14.5) * min(1.35, .75 + .25 * this.yak); const ad = (hava ? '\u2708\uFE0E ' : '') + b.ad, y = [0, -34, 34, 58].slice(0, s ? 4 : 3).map(e => p.y + e).find(e => sigar(ad, p.x, e, boy)); if (y === undefined) continue; yaz(ad, p.x, y, boy, s ? '#fff3d6' : b.tur === 'deniz' ? '#bfe6ff' : '#e6f3cf', min(1, (p.c - .16) * 4)); }
  }
}
