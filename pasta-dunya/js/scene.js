import * as THREE from 'three';
import { PLATE_Y } from '../shared/world.js';
import { tenHazir } from './ten.js';
import { objectMaterial, terrainMaterial, sadeZemin, leafMaterial, shared, malzemeKalitesi, onDerleme } from './cake.js';
import { Gok, isik } from './isik.js';
import { dokuUret } from './doku.js';
import { geometry, leafGeometry, birak } from './mesh.js';
import { Karolar } from './karolar.js';
import { Herd } from './suru.js';
import { Lawn } from './cim.js';
import { Post } from './post.js';
import { Uzay } from './uzay.js';
import { R0 } from '../shared/kure.js';
import { uEri, kure, kur, uKure, uKure1, uKure2, Eldeki, BOY, kureR, sarf } from './kuregor.js';

const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o });
export class Stage {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(72, 1, .05, 6000); this.camera.rotation.order = 'YXZ'; this.scene.add(this.camera);
    this.fog = this.scene.fog = new THREE.FogExp2(0xc4dcf2, .003); this.sd = new THREE.Vector3(.8, .62, .3).normalize();
    this.hemi = new THREE.HemisphereLight(0xaac4ff, 0xc8a27c, .35); this.scene.add(this.hemi);
    // Tek gunes, iki golge haritasi: sun yakin ve keskin (her karede), sun2 uzak (yalniz gerekince). Isigi isik.js hesaplar
    const gunes = () => { const s = new THREE.DirectionalLight(0xffe2bd, 4.6); s.castShadow = true; s.shadow.autoUpdate = false; this.scene.add(s, s.target); return s; }; this.sun = gunes(); this.sun2 = gunes(); this.sarsinti = .35; this.yay = { y: 0, v: 0 };
    this.gok = new Gok(r, this.scene, this.sd); this.sky = this.gok.sky; this.eldeki = new Eldeki(this.scene, this.camera); this.uz = new Uzay(this.scene, this.gok, this.sd); this.uzayK = 0; this.sapma = [0, 0];
    this.dokuHazir = Promise.resolve();
    this.meshes = new Map(); this.queue = new Map(); this.moving = new Map(); this.group = new THREE.Group(); this.scene.add(this.group); this.geos = this.scene.userData.geos = new Map(); this.herd = new Herd(this.group); this.zemin = new Karolar(this.group); this.seqs = new Map(); this.early = new Map(); this.k = 1;
    this.lx = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), this.sd).normalize(); this.ly = new THREE.Vector3().crossVectors(this.sd, this.lx); this.lit = { x: this.lx, y: this.ly, c: new THREE.Vector3(), half: 10 }; this.kirli = 9;
    this.lawn = new Lawn(this.scene); this.post = new Post(r); this.crumbs(); this.frame = 0; this.setQuality('orta'); this.isit();
  }
  // Agir programlar lobideyken, arka planda derlenir; oyuna girince beklenmez
  isit() {
    this.reflect(0); const g = new THREE.Group(), geo = new THREE.BoxGeometry(.01, .01, .01), n = geo.attributes.position.count; geo.setAttribute('dep', new THREE.BufferAttribute(new Float32Array(n), 1)); geo.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n), 1));
    const bos = this.bosZemin = terrainMaterial(null), sade = this.bosSade = sadeZemin(bos); const D = onDerleme(), yakin = D.shift()[0], ten = D.shift()[0]; for (const [mat, many, rgb] of [[sade, 0, 0], ...D]) { const q = rgb ? geo.clone() : geo; if (rgb) q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * rgb), rgb)); const m = many ? new THREE.InstancedMesh(q, mat, 1) : new THREE.Mesh(q, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
    this.zemin.h.material = sade; this.scene.add(g); this.post.warm(); this.isindi = this.renderer.compileAsync(this.scene, this.camera).then(() => this.renderer.initTexture && 0, () => 0); this.renderer.setRenderTarget(null); this.scene.remove(g);
    // Agir programlar (5-15 sn) oyunu bekletmez; lobideyken arkadan derlenir: yakin nesne (o ana dek uzak hali cizilir), karolar, tek zemin aglari (o ana dek sadeZemin)
    this.agir = [false, false, false]; const govde = new THREE.Mesh(geo, ten), h = this.zemin.h, tek = new THREE.Mesh(geo, bos), nes = new THREE.InstancedMesh(geo, yakin, 1); tek.receiveShadow = nes.receiveShadow = true; const arka = (o, i, mat = o === govde ? ten : bos) => { const eski = o.material; o.material = mat; this.post.warm(); const p = this.renderer.compileAsync(o, this.camera, this.scene); this.renderer.setRenderTarget(null); o.material = eski; return p.then(() => { this.agir[i] = true; this.zeminSec(); }, () => {}); };
    // Once bir kare gizlice cizilir: golge ve son islem programlari da baglansin. Yoksa katilirken agirlarin arkasinda sira beklerler
    const kare = () => {
      if (this.ready) return; const c = this.camera, P = [this.cr.m, this.pf.m], v = P.map(m => m.visible); for (const m of P) m.visible = true; this.scene.add(g); this.golge(1, [0, 1, 0], c, false);
      for (const l of [this.sun, this.sun2]) l.shadow.needsUpdate = true; kur(c, 1); uKure.value.w = BOY; this.renderer.shadowMap.needsUpdate = true; this.post.render(this.scene, c, 1); uKure.value.w = 0; this.renderer.setRenderTarget(null); this.renderer.clear(); this.scene.remove(g); P.forEach((m, i) => { m.visible = v[i]; }); this.kirli = 9;
    };
    // Agirlar ilk oyun karesi (ilkKare) hazir olduktan sonra ve tek tek: ucu birden derlenirken istenen her kucuk program arkalarinda saniyelerce bekliyordu
    this.agirHazir = Promise.all([this.isindi.then(kare), new Promise(ok => { this.hafifHazir = ok; })]).then(() => arka(h, 0)).then(() => arka(govde, 2)).then(() => { tenHazir(); return arka(nes, 3, yakin); }).then(() => { this.herd.yakinHazir = true; }).then(() => arka(tek, 1));
  }
  zeminSec() {
    if (!this.tmA) return; this.zemin.h.material = this.agir[0] ? this.tmA : this.tmS; const eski = this.tm; this.tm = this.agir[1] ? this.tmA : this.tmS; if (eski !== this.tm) for (const m of this.meshes.values()) if (m.material === eski) m.material = this.tm;
  }
  reflect(k) { this.envK = k; this.scene.environment = this.gok.yansit(k); this.scene.environmentIntensity = .85 + .1 * k; }
  // Ic cozunurluk: yalniz ekran karti gercekten yetisemiyorsa yavasca iner, rahatlayinca geri cikar; saniyede en cok %4 kayar (tuval ve arayuz hep tam cozunurlukte)
  adapt(fps) {
    const p = this.post, g = p.gpuMs; if (g ? g > 14 && fps < 56 : fps < 42) { this.good = 0; if (++this.kotu > 1) this.resH = Math.max(.6, p.res * .92); } else { this.kotu = 0; if (p.res < 1 && (g ? g < 10 : fps > 56)) { if (++this.good > 8) this.resH = Math.min(1, p.res * 1.06); } else this.good = 0; }
  }
  setQuality(q) {
    this.quality = q; const r = this.renderer, dpr = Math.min(devicePixelRatio || 1, q === 'yuksek' ? 2 : q === 'orta' ? 1.25 : .8), low = q === 'dusuk';
    r.setPixelRatio(dpr); this.post.res = this.resH = 1; this.good = this.kotu = 0; this.post.setup(q); malzemeKalitesi(q); this.gok.kur(q); this.lawn.count(q); if (this.ready) this.gok.doldur(shared.uTime.value).then(() => this.reflect(this.envK || 0));
    const n = low ? 256 : 512; if (this.dokuN !== n) { this.dokuN = n; this.dokuHazir = this.dokuHazir.then(() => dokuUret(r, n, low ? 2 : q === 'yuksek' ? 8 : 4)); }
    for (const [l, size] of [[this.sun, { dusuk: 1024, orta: 2048, yuksek: 3072 }[q]], [this.sun2, { dusuk: 1024, orta: 2048, yuksek: 4096 }[q]]]) if (l.shadow.mapSize.x !== size) { l.shadow.mapSize.set(size, size); l.shadow.map?.depthTexture?.dispose(); l.shadow.map?.dispose(); l.shadow.map = null; l.half = 0; }
    this.kirli = 9; this.resize();
  }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  // --- Kurulum: isci hazirladikca parcalar gelir ---
  begin(world) {
    this.ready = false; this.world = world; this.k = world.plan.k; this.queue.clear(); this.moving.clear(); this.seqs.clear(); this.early.clear(); this.herd.clear(); this.clear(0);
    for (const id of [...this.meshes.keys()]) this.dropMesh(id); this.zemin.bosalt();
    this.tmA?.dispose(); this.tmS?.dispose(); this.tmA = terrainMaterial(world); this.tmS = sadeZemin(this.tmA); this.zeminSec(); this.lawn.yuz = this.tmA.userData.arama.yuz; this.lawn.setup(world);
  }
  // Pismis tur (isci.js 'tur'): yakin, uzak[4], leaf. lods: canli.js gibi kendi cizenler icin, uzak olanlar ilk istendiginde kurulur
  addType({ id, yakin, uzak, leaf }) {
    const old = this.geos.get(id); if (old) for (const g of [...old.kurulan, ...old.leaf || []]) g.dispose(); const kurulan = [geometry(yakin)], lods = [kurulan[0]];
    uzak.forEach((u, i) => { let g = null; Object.defineProperty(lods, i + 1, { enumerable: true, configurable: true, get() { if (!g) kurulan.push(g = geometry(u)); return g; } }); }); this.geos.set(id, { lods, kurulan, leaf: leafGeometry(leaf) }); this.herd.addType(id, uzak);
  }
  async finish(once) { // once(goz): ilk kareden once cizilecekleri kuran is (canlilar)
    this.herd.build(this.world, this.geos); this.work(1e9); await this.dokuHazir; await this.gok.doldur(shared.uTime.value); this.reflect(this.envK || 0); this.post.warm(); this.kirli = 9;
    // Isirik ve yakin nesne golgelendiricileri de simdiden derlensin: her program icin bir ornek
    const o = this.world.objects.find(q => q && !q.gone && q.p.type.leaf) || this.world.objects.find(q => q && !q.gone), g = this.geos.get(o.t), G = new THREE.Group(), one = (a, b) => { const q = new THREE.InstancedMesh(a, b, 1); G.add(q); q.receiveShadow = true; }; if (g.leaf) one(g.leaf[0], leafMaterial(o.p.type, o.v)); const z = new THREE.Mesh(g.lods[0], this.tm); z.receiveShadow = true; G.add(z); this.scene.add(G);
    await this.renderer.compileAsync(this.scene, this.camera); this.scene.remove(G); this.renderer.setRenderTarget(null); await this.ilkKare(once); this.ready = true; this.hafifHazir();
  }
  // Oyunun ilk karesi lobideyken gizlice kurulur (el, cim, cicek, canlilar, golgeleri). Yoksa programlari oyuna girilen anda derlenir ve goruntu donar
  async ilkKare(once) {
    const c = this.camera, d = this.world.plan.dogus, eye = [d[0], this.world.origHeight(d[0], d[2]) + 1.55, d[2]], P = [this.cr.m, this.pf.m], yer = () => { c.position.set(...eye); c.rotation.set(-.3, d[3], 0); }, ciz = this.post.render;
    this.ready = true; this.post.render = () => {}; try { yer(); once?.(eye); this.tick(.001, 1, eye); } finally { delete this.post.render; if (this.post.render !== ciz) this.post.render = ciz; this.ready = false; } // once durumlar kurulur (cim ekilir, yakin aglar acilir), cizilmez
    this.post.warm(); const p = this.renderer.compileAsync(this.scene, c), q = this.golgeDerle(); this.renderer.setRenderTarget(null); await Promise.all([p, q]);
    this.ready = true; try { yer(); this.kirli = 9; once?.(eye); this.tick(.001, 1, eye); } finally { this.ready = false; } this.renderer.setRenderTarget(null); this.renderer.clear(); this.kirli = 9;
  }
  // Golge malzemelerini compileAsync kapsamaz: ilk golge ciziminde bekleterek derlenirler. Ayni anahtarla (bos sahne, golge hedefi, ayni yuz) onden istenir
  golgeDerle() {
    const L = new Map(); this.scene.traverseVisible(o => { const d = o.customDepthMaterial; if (d && o.castShadow && !L.has(d)) L.set(d, o); }); const hedef = this.sun.shadow.map; if (!L.size || !hedef) return null;
    const G = new THREE.Group(), kur = []; for (const [d, o] of L) { d.side = o.material.shadowSide ?? [THREE.BackSide, THREE.FrontSide, THREE.DoubleSide][o.material.side]; const m = new THREE.InstancedMesh(o.geometry, d, 1); kur.push(m); G.add(m); }
    this.renderer.setRenderTarget(hedef); return this.renderer.compileAsync(G, this.camera, this.scene).then(() => { for (const m of kur) m.dispose(); });
  }
  // --- Aglar ---
  // item: [anahtar, ag, (yaprak), sira]. 'z...' zemin karosu, 'n12' nesne. Gec kalan eski surum, yenisinin ustune yazmaz
  put(item, now) {
    const key = item[0], n = item.at(-1), go = () => { if ((this.seqs.get(key) || 0) > n) return; this.seqs.set(key, n); if (key[0] === 'z') this.chunk(key, item[1]); else this.object(+key.slice(1), item[1], item[2]); };
    if (now && (key[0] === 'z' || this.herd.yakinHazir)) { this.queue.delete(key); go(); } else { const old = this.queue.get(key); if (!old || old.n < n) { this.queue.delete(key); go.n = n; this.queue.set(key, go); } }
  }
  chunk(key, a) { this.zemin.koy(key, a); }
  // Isciden gelen sade hal; bu arada yeniden isirildiysa atilir
  sade(m) { this.queue.set('s' + m.key, () => { if (this.seqs.get(m.key) !== m.S) return; if (m.uz) this.zemin.sade(m.key, m.uz); else { const id = +m.key.slice(1), o = this.world.objects[id]; if (o && !o.gone && this.meshes.has(id)) this.herd.sade(o, m.u); } }); }
  // Isirilmis nesne. Tek kopyali InstancedMesh: dokunulmamis halleriyle ayni golgelendirici, ilk isirikta derleme beklemesi olmaz
  object(id, a, leaf) {
    const o = this.world.objects[id]; if (!o || o.gone) return; this.herd.drop(o); if (!a) { this.dropMesh(id); return; }
    const cake = o.t === 'zemin', g = birak(geometry(a)), one = (geo, mat) => { const q = new THREE.InstancedMesh(geo, mat, 1); q.setMatrixAt(0, this.id4 ||= new THREE.Matrix4()); q.boundingSphere = geo.boundingSphere; q.frustumCulled = true; q.castShadow = q.receiveShadow = true; return q; }; let m = this.meshes.get(id);
    if (!m) { m = cake ? new THREE.Mesh(g, this.tm) : one(g, objectMaterial(o.t, o.p.type, o.v)); m.castShadow = m.receiveShadow = true; this.group.add(m); this.meshes.set(id, m); } else { this.bare(m); m.userData.near.dispose(); m.geometry = g; if (!cake) m.boundingSphere = g.boundingSphere; }
    m.userData.near = g; const L = leafGeometry(leaf); if (L) { const l = m.userData.leaf = one(L[0], leafMaterial(o.p.type, o.v)); l.userData.g = L; m.add(l); } this.place(o);
  }
  bare(m) { const l = m.userData.leaf; if (!l) return; m.remove(l); for (const g of l.userData.g) g.dispose(); l.dispose(); m.userData.leaf = null; }
  dropMesh(id) { this.kirli = 2; const m = this.meshes.get(id); if (!m) return; this.group.remove(m); this.bare(m); m.userData.near.dispose(); m.dispose?.(); this.meshes.delete(id); }
  dropObject(o) { this.moving.delete(o.id); this.queue.delete('n' + o.id); this.herd.drop(o); this.dropMesh(o.id); }
  place(o) { const m = this.meshes.get(o.id); if (m) { m.position.set(o.x, o.y, o.z); m.quaternion.set(...o.q); } }
  // Isciden gelen koparilmis parca -> elde tasinacak ag
  morsel(p) {
    if (!p) return null; const { r, u, f } = p.F, m = new THREE.Matrix4().set(r[0], r[1], r[2], 0, u[0], u[1], u[2], 0, -f[0], -f[1], -f[2], 0, 0, 0, 0, 1), type = p.t && this.world.objects.find(o => o?.t === p.t)?.p.type; // yerel eksenler -> (sag, yukari, geri)
    return { geo: geometry(p.mesh), mid: p.mid, c: p.c, mat: type && this.herd.yakinHazir ? objectMaterial(p.t, type, p.v) : this.tm, many: !!type && this.herd.yakinHazir, turn: new THREE.Quaternion().setFromRotationMatrix(m), r: p.r, R: p.R };
  }
  // Sunucudan gelen durus: 80 ms icinde oraya kay
  move([id, ...p]) { const o = this.world.objects[id]; if (!o) { this.early.set(id, { x: p[0], y: p[1], z: p[2], q: p.slice(3), free: true }); return; } if (o.gone) return; o.free = true; o.root = false; this.moving.set(id, { o, a: [o.x, o.y, o.z, ...o.q], b: p, t: 0 }); }
  slide(dt) {
    for (const [id, m] of this.moving) {
      m.t += dt / .08; const k = Math.min(1, m.t), s = m.a[3] * m.b[3] + m.a[4] * m.b[4] + m.a[5] * m.b[5] + m.a[6] * m.b[6] < 0 ? -1 : 1, v = m.b.map((b, i) => i < 3 ? k === 1 ? b : m.a[i] + (i === 1 ? b - m.a[i] : sarf(b - m.a[i])) * k : m.a[i] * s * (1 - k) + b * k), l = Math.hypot(v[3], v[4], v[5], v[6]) || 1;
      this.world.pose(m.o, v[0], v[1], v[2], k === 1 ? m.b.slice(3) : [v[3] / l, v[4] / l, v[5] / l, v[6] / l]);
      this.place(m.o); if (k === 1) this.moving.delete(id);
    }
  }
  // Golge kademeleri (bukulmus uzayda). Merkez isik eksenlerinde tam piksele oturtulur: yururken golge kenari yuzmez
  golge(S, eye, cam, low) {
    const sm = this.renderer.shadowMap, big = 300, hs = v => Math.pow(1.1, Math.round(Math.log(v) / Math.log(1.1))), M = uKure.value; sm.autoUpdate = false;
    const yer = (l, half, adim, bias) => {
      const sc = l.shadow.camera, tx = half * 2 / l.shadow.mapSize.x, q = tx * adim, D = 170 + half, v = this.v2 ||= new THREE.Vector3(), dev = half >= big; v.set(M.x, dev ? -60 : this.yer ?? 0, M.y); // merkez oyuncunun ayagi: bakis donunce golge degismez
      const a = Math.round(v.dot(this.lx) / q) * q, b = Math.round(v.dot(this.ly) / q) * q, c = Math.round(v.dot(this.sd) / (half * .5)) * half * .5, ch = a !== l.a || b !== l.b || c !== l.c || l.half !== half; l.a = a; l.b = b; l.c = c;
      l.target.position.copy(this.lx).multiplyScalar(a).addScaledVector(this.ly, b).addScaledVector(this.sd, c); l.position.copy(l.target.position).addScaledVector(this.sd, D); if (l.half !== half) { l.half = half; sc.left = sc.bottom = -half; sc.right = sc.top = half; sc.near = 1; sc.far = D * 2; sc.updateProjectionMatrix(); l.shadow.normalBias = tx * 1.6; l.shadow.bias = -bias / D; } return ch;
    };
    const h2 = Math.min(big, hs(70 * Math.pow(S, .62) + 6)), h1 = Math.min(h2, hs((low ? 15 : 19) * Math.pow(S, .7) + 4), S > 120 ? big : big / 2), far = yer(this.sun2, h2, 96, .05), A = this.sun.shadow, B = this.sun2.shadow, yk = yer(this.sun, h1, 1, .012);
    // Uzak harita: yer degisince hemen, yoksa seyrek. O karede yakin harita beklesin (iki cizim ayni kareye binmesin)
    this.sayac = (this.sayac || 0) + 1; const u = far || !B.map || this.sayac > 90 || this.kirli > 0 && this.sayac > 10; if (u) { this.sayac = 0; this.kirli = Math.max(0, this.kirli - 1); }
    B.needsUpdate = u; A.needsUpdate = !A.map || !u && this.frame % (S < 3 ? 2 : 3) === 0; // aradaki karelerde golge, haritanin cizildigi andaki kureyle aranir (uKure1): kaymaz
    for (const [l, q] of [[A, uKure1], [B, uKure2]]) if (l.needsUpdate) Object.assign(q.value, M, { w: BOY });
    sm.needsUpdate = A.needsUpdate || B.needsUpdate; const l = u ? this.sun2 : this.sun; this.lit.c.copy(l.target.position); this.lit.half = this.half = l.half;
  }
  // Bitiste tabakta kalan kirintilar silinir
  // Final: kabuk tepeden baslayip kenarlara dogru erir, altindan cekirdek cikar. k: 0 dolu, 1 bitti
  clear(k) { this.group.visible = k < 1; uEri.value.x = k > 0 && k < 1 ? k * 470 : 0; this.lawn.show(k <= 0); }
  work(ms) { const t = performance.now(); let kaldi = false; for (const [k, fn] of this.queue) { if (!this.herd.yakinHazir && k.includes('n')) continue; this.queue.delete(k); fn(); if (performance.now() - t > ms) { kaldi = true; break; } } return kaldi; } // true: simdi yapilabilecek is kalmis olabilir

  crumbs() {
    const pool = (n, geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, n), z = new THREE.Matrix4().makeScale(0, 0, 0), c = new THREE.Color(1, 1, 1); m.frustumCulled = false; for (let i = 0; i < n; i++) { m.setMatrixAt(i, z); m.setColorAt(i, c); } this.scene.add(m); return { m, n, i: 0, p: Array.from({ length: n }, () => ({ t: 0 })) }; };
    const lump = new THREE.IcosahedronGeometry(1, 1), P = lump.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + .28 * Math.sin(P.getX(i) * 5.1 + P.getY(i) * 7.3) * Math.sin(P.getZ(i) * 6.7 + 1); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * .8, P.getZ(i) * k); } lump.computeVertexNormals();
    this.cr = pool(280, lump, std(0xffffff, { roughness: .92 })); this.cr.m.castShadow = true; this.pf = pool(90, new THREE.IcosahedronGeometry(1, 2), std(0xffffff, { roughness: 1, transparent: true, opacity: .5, depthWrite: false }));
    // Kenarlari eriyen bulut: goze dik bakan yerler dolu, kenarlar saydam
    this.pf.m.material.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', 'float rim=clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);diffuseColor.a*=rim*rim*rim;outgoingLight=mix(outgoingLight,diffuseColor.rgb,.45);\n#include <opaque_fragment>'); };
  }
  emit(pool, color, o) { const k = pool.i = (pool.i + 1) % pool.n; pool.p[k] = { life: o.t, ...o }; pool.m.setColorAt(k, (this.c2 ||= new THREE.Color()).set(color)); pool.m.instanceColor.needsUpdate = true; }
  burst(p, r, colors, n = 16) {
    const R = Math.random;
    for (let i = 0; i < n; i++) { const a = R() * 6.3, s = Math.sqrt(r) * 1.6 + r * 1.6; this.emit(this.cr, colors[i % colors.length], { t: .8 + R() * .6, r: r * (.025 + R() * R() * .1), x: p[0] + (R() - .5) * r, y: p[1] + (R() - .3) * r, z: p[2] + (R() - .5) * r, vx: Math.cos(a) * s * R(), vy: s * (.6 + R()), vz: Math.sin(a) * s * R(), g: 4 * s }); }
  }
  // Yere carpma: un bulutu ve kirinti
  thud(p, r, force) {
    const n = Math.min(14, 5 + force | 0), R = Math.random;
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R(), v = r * (1.2 + R() * 1.6); this.emit(this.pf, i % 3 ? 0xfff1da : 0xe8cda6, { puff: true, t: .5 + R() * .4, r: r * (.22 + R() * .25), x: p[0] + Math.cos(a) * r * .6, y: p[1] + r * .12, z: p[2] + Math.sin(a) * r * .6, vx: Math.cos(a) * v, vy: r * .5, vz: Math.sin(a) * v, g: 0 }); }
    this.burst([p[0], p[1] + r * .1, p[2]], r * .7, [0xfff1da, 0xd8a868, 0x6b3a1a], n);
  }
  // Sarsinti: rastgele titreme yok; kamera cok hafifce coker ve yumusakca geri gelir. sarsinti: 0..1 (0: kapali)
  shake(k) { this.yay.v -= Math.min(1, k) * this.sarsinti * .5; }
  tick(dt, S, eye) {
    if (!this.ready) return;
    shared.uS.value = S; shared.uTime.value += dt; this.slide(dt); this.lawn.tick(S, eye); this.gok.tick(shared.uTime.value, dt);
    const mt = this.m1 ||= new THREE.Matrix4(), sv = this.v1 ||= new THREE.Vector3();
    for (const { m, p, n } of [this.cr, this.pf]) {
      let any = false; for (let i = 0; i < n; i++) { const c = p[i]; if (c.t <= 0) continue; any = true; c.t -= dt; c.vy -= c.g * dt; if (c.puff) { const d = Math.exp(-dt * 4); c.vx *= d; c.vz *= d; } c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const u = Math.max(0, c.t / c.life), s = c.t <= 0 ? 0 : c.puff ? c.r * Math.sin(Math.PI * Math.sqrt(u)) * 1.3 : c.r * Math.min(1, c.t * 4); mt.makeRotationY(c.t * 9 + i); mt.scale(sv.set(s, s, s)); mt.setPosition(c.x, c.y, c.z); m.setMatrixAt(i, mt); }
      m.visible = any; if (any) m.instanceMatrix.needsUpdate = true;
    }
    const f = this.camera, low = this.quality === 'dusuk'; { const y = this.yay, d = Math.min(dt, .05); y.v += (-90 * y.y - 15 * y.v) * d; y.y += y.v * d; f.position.y += y.y * S * .35; f.rotation.x += y.y * .05; }
    // Kure: buyudukce kucuk yaricap. uzayK > 0: disaridan bakis (uzay)
    const u = this.uzayK, R = Math.exp(THREE.MathUtils.lerp(Math.log(kureR(S)), Math.log(R0), u)); if (u > 0) S = this.disari(f, S, R, u); kur(f, S, R); this.yer = eye[1] - S * 1.6; f.updateMatrixWorld();
    this.herd.update(f, dt, low); this.zemin.px = this.herd.px; const G = kure.goz;
    this.frame++; for (const [id, m] of this.meshes) { // isirilmis nesneler: sade hali varsa uzagi ve golgeyi o cizer
      const o = this.world.objects[id]; if (!o) continue; const big = Math.max(o.ax, o.ay, o.az), d = Math.max(.01, Math.hypot(sarf(o.wx - G[0]), o.wy - G[1], sarf(o.wz - G[2])) - big * .7), l = m.userData.leaf, sol = o.sade ? o.sol : 0;
      m.visible = o.sade ? !!o.yk : big > (low ? .007 : .0035) * d; m.castShadow = !o.sade && big > (low ? .012 : .005) * (this.half || 0); if (m.instanceMatrix && m.instanceMatrix.array[3] !== Math.fround(sol)) { m.instanceMatrix.array[3] = sol; m.instanceMatrix.needsUpdate = true; }
      if (l) { const e = (low ? .3 : .13) * d * (l.geometry === l.userData.g[0] ? .9 : 1.1); l.geometry = l.userData.g[big > e ? 0 : 1]; l.visible = big > (low ? .11 : .045) * d; l.castShadow = false; if (l.instanceMatrix.array[3] !== Math.fround(sol)) { l.instanceMatrix.array[3] = sol; l.instanceMatrix.needsUpdate = true; } }
    }
    // Buyudukce gok koyulasir, yildizlar cikar (S 12: mavi gok, S 55: uzay)
    const k = Math.max(THREE.MathUtils.smoothstep(Math.log(S), Math.log(12), Math.log(55)), THREE.MathUtils.smoothstep(u, .05, .6)), mix = (o, a, b) => o.set(a).lerp((this.c1 ||= new THREE.Color()).set(b), k);
    mix(this.fog.color, 0xb4e2f8, 0x8fbdf5); mix(isik.uSis.value, 0x8f8467, 0x1c2a44); mix(isik.uGok.value, this.gk ||= isik.uGok.value.clone(), 0x7f93c4); mix(isik.uYer.value, this.yr ||= isik.uYer.value.clone(), 0x8a7468); mix(this.sun.color, 0xffe2bd, 0xfff0d8);
    this.fog.density = Math.exp(THREE.MathUtils.lerp(Math.log(.0019), Math.log(.0018), Math.min(1, Math.log(Math.max(1, S)) / 1.6)) + k * Math.log(.0011 / .0018)) * (1 - u * .75);
    f.near = Math.max(.04, .05 * S); f.far = 5500; f.updateProjectionMatrix(); this.sky.position.copy(f.position); this.uz.tick(k, f, shared.uTime.value); this.eldeki.sirala();
    if (this.post.res !== this.resH) { const q = this.resH - this.post.res, a = dt * .04; this.post.res = Math.abs(q) <= a ? this.resH : this.post.res + Math.sign(q) * a; }
    uKure.value.w = BOY; this.golge(S, eye, f, low); this.renderer.info.reset(); this.post.render(this.scene, f, S); uKure.value.w = 0;
  }
  // Disaridan bakis (E finali, menu): 0 oyuncunun gozu, 1 butun gezegen ekranda. Kamera ayak ucunun tam ustunde yukselir ve gezegene doner;
  // gezegeni cevirmek icin kamera konumunu (duz haritada) kaydirmak yeter. sapma: gezegenin ekran merkezinden kaymasi (radyan: [yatay, dikey])
  uzay(k, sapma = [0, 0]) { this.uzayK = k; this.sapma = sapma; }
  disari(f, S, R, u) {
    const e = u * u * (3 - 2 * u), h0 = Math.max(.5, f.position.y), h1 = (R0 + 12) / Math.sin(Math.min(1.2, Math.atan(Math.tan(f.fov * Math.PI / 360) * Math.min(1, f.aspect)) * .8)) - R0, h = Math.exp(THREE.MathUtils.lerp(Math.log(h0), Math.log(h1), e)), q = this.q1 ||= new THREE.Quaternion(), w = this.q2 ||= new THREE.Quaternion(), a = this.e1 ||= new THREE.Euler(0, 0, 0, 'YXZ');
    q.copy(f.quaternion); w.setFromEuler(a.set(-Math.PI / 2 + this.sapma[1], f.rotation.y, 0)).multiply((this.q3 ||= new THREE.Quaternion()).setFromAxisAngle(this.lyy ||= new THREE.Vector3(0, 1, 0), this.sapma[0])); f.quaternion.copy(q.slerp(w, e)); f.position.y = h; return Math.max(S, h / 1.6 * e);
  }
}
