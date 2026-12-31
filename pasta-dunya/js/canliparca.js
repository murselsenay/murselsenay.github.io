// Canliligin kucuk modelleri: insan, kus, kelebek/yaprak, bayrak/ucurtma, duman. Hepsi tek cagriyla cizilen kopyali aglar;
// kipirtilari kose golgelendiricisinde. Boyalar 0xRRGGBB sayisi olarak ornek verisinde tasinir.
import * as THREE from 'three';
const { cos, sin, PI, max, min, sqrt } = Math, TAU = PI * 2;

// Parca toplayici: kk = [kemik, renk yuvasi, kip]
class Kalip {
  constructor(kaba = 0) { this.kaba = kaba; this.p = []; this.i = []; this.k = []; this.n = []; }
  // Ust uste elips kesitlerden boru: halka [x, y, z, yari en, yari derinlik]
  boru(L, seg, kk, eks = 'y') {
    if (this.kaba) { seg = max(4, seg >> 1); if (L.length > 4) L = L.filter((q, i) => !(i & 1) || i === L.length - 1); }
    const b = this.p.length / 3, kap = (q, u) => { const m = this.p.length / 3; this.nokta(q[0], q[1], q[2], kk, eks); return m; };
    for (const q of L) for (let e = 0; e < seg; e++) { const a = e / seg * TAU; eks === 'y' ? this.nokta(q[0] + cos(a) * q[3], q[1], q[2] + sin(a) * q[4], kk) : this.nokta(q[0] + cos(a) * q[3], q[1] + sin(a) * q[4], q[2], kk); }
    for (let r = 0; r < L.length - 1; r++) for (let e = 0; e < seg; e++) { const a = b + r * seg + e, c = b + r * seg + (e + 1) % seg, d = a + seg, f = c + seg; if (eks === 'y') this.i.push(a, d, c, c, d, f); else this.i.push(a, c, d, c, f, d); }
    const t0 = kap(L[0]), t1 = kap(L.at(-1)), z = b + (L.length - 1) * seg; for (let e = 0; e < seg; e++) { const f = (e + 1) % seg; if (eks === 'y') this.i.push(t0, b + e, b + f, t1, z + f, z + e); else this.i.push(t0, b + f, b + e, t1, z + e, z + f); } return this;
  }
  nokta(x, y, z, kk) { this.p.push(x, y, z); this.k.push(...kk); }
  kure([x, y, z], [a, b, c], seg, kat, kk, bic) { const L = []; for (let i = 0; i <= kat; i++) { const t = -PI / 2 + PI * (i + .35) / (kat + .7), s = bic ? bic(sin(t)) : 1; L.push([x, y + sin(t) * b, z, cos(t) * a * s, cos(t) * c]); } return this.boru(L, seg, kk); }
  levha(noktalar, ucgen, kk, cift = true) { const b = this.p.length / 3; for (const q of noktalar) this.nokta(...q, kk); for (const t of ucgen) this.i.push(...t.map(v => v + b)); if (cift) { const c = this.p.length / 3; for (const q of noktalar) this.nokta(...q, kk); for (const t of ucgen) this.i.push(c + t[0], c + t[2], c + t[1]); } return this; }
  ag() { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('kk', new THREE.Float32BufferAttribute(this.k, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}

// Adim atan insan: 1.74 m, onu +z. Bacak ve kollar kalca, diz, omuz ve dirsekten bukulur
function insanAgi(kaba) {
  const K = new Kalip(kaba);
  for (const s of [1, -1]) { const b = s > 0 ? 1 : 2, k = s > 0 ? 3 : 4, x = s * .088;
    K.boru([[x, .06, -.005, .036, .044], [x, .14, -.012, .037, .042], [x, .3, -.012, .05, .056], [x, .42, .002, .05, .054], [x, .5, .008, .056, .06], [x, .62, .004, .066, .072], [x, .8, 0, .08, .088], [x, .93, 0, .084, .096]], 8, [b, 2, 0]);
    K.boru([[x + s * .004, .0, .04, .04, .115], [x + s * .004, .035, .045, .046, .125], [x, .075, .015, .042, .08], [x, .105, -.01, .038, .046]], 8, [b, 4, 0]);
    K.boru([[s * .205, 1.14, .002, .036, .04], [s * .2, 1.24, 0, .043, .048], [s * .19, 1.36, 0, .05, .055], [s * .165, 1.435, 0, .042, .05]], 7, [k, 1, 0]);
    K.boru([[s * .212, .9, .012, .023, .027], [s * .21, 1.0, .006, .029, .032], [s * .207, 1.1, .002, .034, .037], [s * .204, 1.17, 0, .035, .038]], 7, [k, 6, 0]);
    K.kure([s * .212, .845, .02], [.026, .055, .036], 6, 3, [k, 0, 0]); }
  K.boru([[0, .86, 0, .135, .1], [0, .92, -.004, .158, .114], [0, 1.0, -.002, .152, .11]], 10, [0, 2, 0]);
  K.boru([[0, .95, 0, .158, .116], [0, 1.02, .002, .15, .11], [0, 1.12, .004, .142, .103], [0, 1.24, .004, .158, .112], [0, 1.35, 0, .172, .112], [0, 1.42, -.004, .15, .096], [0, 1.465, -.006, .078, .068]], 12, [0, 1, 0]);
  K.boru([[0, 1.44, -.004, .052, .054], [0, 1.53, .002, .046, .05], [0, 1.58, .006, .046, .05]], 8, [0, 0, 0]);
  K.kure([0, 1.645, .012], [.077, .118, .094], 12, 8, [0, 0, 0], t => t < -.2 ? 1 + (t + .2) * .28 : 1); K.kure([0, 1.632, .106], [.012, .02, .016], 5, 2, [0, 0, 0]); for (const s of [1, -1]) { K.kure([s * .079, 1.64, .006], [.01, .026, .016], 5, 2, [0, 0, 0]); K.kure([s * .031, 1.662, .097], [.011, .008, .008], 5, 2, [0, 4, 0]); }
  K.kure([0, 1.69, -.012], [.087, .09, .1], 10, 5, [0, 3, 0]);                                                                                                                // kisa sac (hep var)
  K.boru([[0, 1.42, -.075, .062, .026], [0, 1.52, -.082, .078, .036], [0, 1.62, -.062, .085, .05], [0, 1.7, -.03, .08, .07]], 8, [0, 3, 1]);                                   // uzun sac
  K.boru([[0, .5, .004, .215, .185], [0, .7, .002, .19, .16], [0, .9, 0, .165, .126], [0, 1.02, 0, .148, .108]], 12, [0, 2, 2]);                                               // etek
  K.boru([[0, 1.7, .004, .098, .112], [0, 1.735, .002, .094, .106], [0, 1.79, -.004, .07, .08], [0, 1.8, -.004, .02, .03]], 10, [0, 5, 3]); K.boru([[0, 1.705, .1, .07, .07], [0, 1.716, .1, .066, .064]], 8, [0, 5, 3]); // sapka
  K.boru([[0, 1.06, -.17, .11, .055], [0, 1.1, -.178, .13, .07], [0, 1.3, -.17, .128, .066], [0, 1.4, -.145, .1, .045]], 8, [0, 5, 4]);                                       // sirt cantasi
  K.boru([[0, .62, .004, .19, .15], [0, .8, .002, .176, .135], [0, .96, 0, .168, .124], [0, 1.1, 0, .152, .112]], 12, [0, 1, 5]);                                               // uzun ceket
  return K.ag();
}
// Kus: govde 0.34 m, onu +z. kemik 1/2 kanatlar
function kusAgi() {
  const K = new Kalip(); K.boru([[0, .012, -.17, .012, .008], [0, .006, -.11, .036, .03], [0, 0, -.03, .056, .052], [0, .004, .05, .054, .052], [0, .024, .1, .036, .036], [0, .05, .125, .032, .032], [0, .058, .155, .03, .03], [0, .054, .178, .014, .014]], 8, [0, 0, 0], 'z');
  K.boru([[0, .05, .172, .012, .011], [0, .046, .215, .003, .003]], 5, [0, 2, 0], 'z'); K.levha([[-.03, .014, -.14], [.03, .014, -.14], [.055, .012, -.27], [-.055, .012, -.27]], [[0, 1, 2], [0, 2, 3]], [0, 1, 0]);
  for (const s of [1, -1]) { const L = [[.03, .03, .075], [.03, .03, -.06], [.2, .03, .085], [.2, .03, -.055], [.36, .03, .035], [.36, .03, -.06], [.46, .03, -.05]].map(q => [q[0] * s, q[1], q[2]]); K.levha(L, s > 0 ? [[0, 2, 1], [1, 2, 3], [2, 4, 3], [3, 4, 5], [4, 6, 5]] : [[0, 1, 2], [1, 3, 2], [2, 3, 4], [3, 5, 4], [4, 5, 6]], [s > 0 ? 1 : 2, 1, 0]); }
  for (const s of [1, -1]) K.boru([[s * .02, -.1, .02, .005, .005], [s * .02, -.04, .01, .006, .006]], 4, [0, 2, 1]); return K.ag();
}
// Kelebek ya da yaprak: z ekseninde menteseli iki yarim
function yaprakAgi() { const K = new Kalip(); for (const s of [1, -1]) K.levha([[0, 0, .5], [s * .34, 0, .62], [s * .5, 0, .28], [s * .34, 0, .02], [s * .4, 0, -.3], [s * .16, 0, -.52], [0, 0, -.34]], s > 0 ? [[0, 1, 2], [0, 2, 3], [0, 3, 6], [3, 4, 5], [3, 5, 6]] : [[0, 2, 1], [0, 3, 2], [0, 6, 3], [3, 5, 4], [3, 6, 5]], [s, 0, 0], false); return K.ag(); }
// Bez: kk.x 0 kumas (uv = xy), 1 direk, 2 ip. Direkte x: aci, z: yaricap
function bezAgi() { const K = new Kalip(), n = 10, m = 5, P = [], T = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) P.push([i / n, j / m, 0]); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = i + j * (n + 1); T.push([a, a + 1, a + n + 1], [a + 1, a + n + 2, a + n + 1]); } K.levha(P, T, [0, 0, 0], false); K.boru([[0, -2.6, 0, .03, .03], [0, 1.06, 0, .022, .022], [0, 1.1, 0, .04, .04]], 6, [1, 1, 0]); const L = []; for (let i = 0; i <= 12; i++) L.push([0, i / 12, 0, .008, .008]); K.boru(L, 3, [2, 1, 0]); return K.ag(); }

const RENK = 'vec3 ac(float f){vec3 c=vec3(floor(f/65536.),mod(floor(f/256.),256.),mod(f,256.))/255.;return c*c*(c*.3+.7);}\n';
const INSAN = `attribute vec3 kk;attribute vec4 iA,iC;varying vec3 vR;
void kivir(inout vec2 q,inout vec2 n,float a){float c=cos(a),s=sin(a);q=vec2(q.x*c+q.y*s,q.y*c-q.x*s);n=vec2(n.x*c+n.y*s,n.y*c-n.x*s);}
void insan(inout vec3 p,inout vec3 n){float f=iA.x,g=iA.y,k=iA.z,b=kk.x;
 if(kk.z>.5&&mod(floor(iA.w/exp2(kk.z-1.)),2.)<.5){p=vec3(0.,1.2,0.);return;}
 if(b>.5&&b<2.5){float s=b<1.5?1.:-1.,h=s*sin(f)*g*(.46+.3*k),d=-max(0.,s*cos(f))*g*(.95+.5*k)-.05;vec2 q=vec2(p.y-.5,p.z),m=n.yz;vec2 q0=q,m0=m;kivir(q,m,d);float w=smoothstep(.06,-.06,p.y-.5);q=mix(q0,q,w);m=mix(m0,m,w);q.x+=.5-.91;kivir(q,m,h);p.yz=q+vec2(.91,0.);n.yz=m;}
 else if(b>2.5){float s=b<3.5?1.:-1.,h=mix(-s*sin(f)*g*.42,2.7+.3*sin(f*1.7+s),k),d=mix(.16+.3*g*(.6-.4*s*sin(f)),.5+.3*sin(f*2.+s),k);vec2 q=vec2(p.y-1.15,p.z),m=n.yz,q0=q,m0=m;kivir(q,m,d);float w=smoothstep(.05,-.05,p.y-1.15);q=mix(q0,q,w);m=mix(m0,m,w);q.x+=1.15-1.4;kivir(q,m,h);p.yz=q+vec2(1.4,0.);n.yz=m;p.x+=s*.012*(1.4-p.y)*g;}
 if(kk.z>1.5&&kk.z<2.5||kk.z>4.5)p.z+=sin(f)*g*.05*max(0.,1.-p.y);
 float e=.1*k+.03*g;p.z+=max(0.,p.y-.9)*e;p.y+=abs(cos(f))*g*.028-.02*g;}`;
const INSANRENK = `{float r=kk.y;vR=r<.5?ac(iC.z):r<1.5?ac(iC.x):r<2.5?ac(iC.y):r<3.5?ac(iC.w):r<4.5?vec3(.035,.03,.03):r<5.5?ac(iC.y).gbr*.7+.08:(mod(floor(iA.w/32.),2.)>.5?ac(iC.x):ac(iC.z));}`;
const KUS = `attribute vec3 kk;attribute vec4 iA,iC;varying vec3 vR;
void kus(inout vec3 p,inout vec3 n){float s=kk.x<.5?0.:kk.x<1.5?1.:-1.,a=sin(iA.x)*iA.y,k=iA.z;if(kk.z>.5&&k<.5)p.y=-.03;
 if(s!=0.){float x=abs(p.x)-.03,y=min(x,.17),u=max(0.,x-.17),b=a+cos(iA.x)*iA.y*.6+a*.25;vec3 o=vec3(s*(.03+cos(a)*y+cos(b)*u),p.y+sin(a)*y+sin(b)*u,p.z-abs(a)*.03);vec3 q=vec3(s*(.046+x*.03),.045-x*.05,p.z*.55-x*.5+.02);p=mix(o,q,k);n=mix(n,vec3(s*.8,.6,0.),k);}}`;
const KUSRENK = 'vR=kk.y<.5?ac(iC.x):kk.y<1.5?ac(iC.y):ac(iC.z);';
const YAPRAK = `attribute vec3 kk;attribute vec4 iA,iC;varying vec3 vR;
void yaprak(inout vec3 p,inout vec3 n){float a=iA.y+sin(iA.x)*iA.z;p=vec3(p.x*cos(a)*iA.w,abs(p.x)*sin(a),p.z);n=vec3(-kk.x*sin(a),cos(a),0.);}`;
const YAPRAKRENK = 'vR=mix(ac(iC.x),ac(iC.y),smoothstep(.2,.5,length(position.xz)*.9));';
// iA: x evre, y 0 bayrak 1 ucurtma; iB: ipin ucu (ucurtmaya gore)
const BEZ = `attribute vec3 kk;attribute vec4 iA,iC,iB;varying vec3 vR;varying vec2 vU;
void bez(inout vec3 p,inout vec3 n){vec2 u=p.xy;vU=vec2(kk.x,iA.y);float t=iA.x;if(kk.x<.5){if(iA.y<.5){float w=u.x*.16,a=u.x*5.5-t*7.;p=vec3(u.x*1.5-u.x*u.x*.12,.1+u.y*.92-u.x*u.x*.14+sin(a*.7+u.y)*w*.35,sin(a+u.y*.8)*w);n=normalize(vec3(-cos(a+u.y*.8)*.62*min(1.,u.x*3.),.1,1.));}
  else{float v=u.y*2.-1.,h=(v>0.?1.-v:1.+v*.6)*.62;p=vec3((u.x-.5)*2.*h,v*.85+.1,-(1.-abs(u.x-.5)*2.)*.12);if(u.y<.001){p.x=(u.x-.5)*.1+sin(t*5.+u.x*9.)*.12*u.x;p.y=-.75-u.x*2.4;p.z=-u.x*.8;}n=vec3((u.x-.5)*.6,.1,1.);}}
 else if(kk.x<1.5){if(iA.y>.5)p=vec3(0.);}
 else{if(iA.y<.5)p=vec3(0.);else{float k=u.y;vec3 e=iB.xyz*k;e.y-=sin(k*3.1416)*1.1;p=vec3(p.x,0.,p.z)+e;}}}`;
const BEZRENK = 'vR=kk.x>.5?vec3(.75):iA.y<.5?(abs(position.y-.5)<.17?ac(iC.y):ac(iC.x)):((position.x>.5)==(position.y>.5)?ac(iC.x):ac(iC.y));';

const ENJEKTE = (s, gov, cagri, renk) => { s.vertexShader = RENK + gov + '\n' + s.vertexShader; s.vertexShader = renk
  ? s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nvec3 kP=position;${cagri}(kP,objectNormal);${renk}`).replace('#include <begin_vertex>', 'vec3 transformed=kP;') : s.vertexShader.replace('#include <begin_vertex>', `vec3 kP=position,kN=vec3(0.,1.,0.);${cagri}(kP,kN);vec3 transformed=kP;`); };
function malzeme(ad, gov, cagri, renk, o = {}, ek = '') {
  const m = new THREE.MeshStandardMaterial({ roughness: .78, metalness: 0, ...o }); m.onBeforeCompile = s => { ENJEKTE(s, gov, cagri, renk); s.fragmentShader = 'varying vec3 vR;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=vR;' + ek).replace(o.side === THREE.DoubleSide ? '#include <normal_fragment_maps>' : '@', 'if(dot(normal,normalize(vViewPosition))<0.)normal=-normal;'); }; m.customProgramCacheKey = () => 'canli-' + ad;
  const d = new THREE.MeshDepthMaterial(); d.onBeforeCompile = s => ENJEKTE(s, gov, cagri, ''); d.customProgramCacheKey = () => 'canli-golge-' + ad; return [m, d];
}

// Kopyali ag + ornek verileri. yaz() cizilecekleri basa toplar, bitir() yukler
export class Surucuk {
  constructor(geo, [mat, derin], n, ekler) {
    const m = this.mesh = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; if (derin) m.customDepthMaterial = derin; this.n = n; this.c = 0; this.M = m.instanceMatrix.array; this.ek = {};
    for (const k of ekler) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); this.ek[k] = a; } this.at = [m.instanceMatrix, ...Object.values(this.ek)]; m.count = 0; m.visible = false;
  }
  basla() { this.c = 0; }
  // Yalniz yatay donus + olcek
  yaz(x, y, z, yaw, s) { if (this.c >= this.n) return -1; const i = this.c++, o = i * 16, M = this.M, c = cos(yaw) * s, n = sin(yaw) * s; M[o] = c; M[o + 1] = 0; M[o + 2] = -n; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = s; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = n; M[o + 9] = 0; M[o + 10] = c; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; return i; }
  // Donus + burun yukari/asagi (e) + yana yatma (r); onu +z
  yaz3(x, y, z, yaw, e, r, s) { if (this.c >= this.n) return -1; const i = this.c++, o = i * 16, M = this.M, a = cos(yaw), b = sin(yaw), c = cos(e), d = sin(e), f = cos(r), g = sin(r); M[o] = (a * f + b * d * g) * s; M[o + 1] = c * g * s; M[o + 2] = (-b * f + a * d * g) * s; M[o + 3] = 0; M[o + 4] = (-a * g + b * d * f) * s; M[o + 5] = c * f * s; M[o + 6] = (b * g + a * d * f) * s; M[o + 7] = 0; M[o + 8] = b * c * s; M[o + 9] = -d * s; M[o + 10] = a * c * s; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; return i; }
  koy(k, i, a, b, c, d) { const A = this.ek[k].array, o = i * 4; A[o] = a; A[o + 1] = b; A[o + 2] = c; A[o + 3] = d; }
  bitir() { const m = this.mesh; m.count = this.c; m.visible = this.c > 0; if (!this.c) return; for (const a of this.at) { a.clearUpdateRanges(); a.addUpdateRange(0, this.c * a.itemSize); a.needsUpdate = true; } }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.customDepthMaterial?.dispose(); this.mesh.dispose(); }
}
// kaba: uzaktakiler icin yari yogunlukta ag
export const insanlar = (n, kaba) => new Surucuk(insanAgi(kaba), malzeme('insan', INSAN, 'insan', INSANRENK), n, ['iA', 'iC']);
export const kuslar = n => new Surucuk(kusAgi(), malzeme('kus', KUS, 'kus', KUSRENK, { roughness: .85 }), n, ['iA', 'iC']);
export const yapraklar = n => new Surucuk(yaprakAgi(), malzeme('yaprak', YAPRAK, 'yaprak', YAPRAKRENK, { roughness: .8, side: THREE.DoubleSide }), n, ['iA', 'iC']);
export const bezler = n => new Surucuk(bezAgi(), malzeme('bez', BEZ, 'bez', BEZRENK, { roughness: .85, side: THREE.DoubleSide }, 'if(vU.x<.5)diffuseColor.rgb*=.95;').map((m, i) => { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); if (!i) s.fragmentShader = 'varying vec2 vU;\n' + s.fragmentShader; }; return m; }), n, ['iA', 'iB', 'iC']);
// Duman: kenari eriyen, isigi yumusak puf. iC.x renk, iA.x saydamlik
export function dumanlar(n) {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.IcosahedronGeometry(1, 1)), m = new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false });
  m.onBeforeCompile = s => { s.vertexShader = RENK + 'attribute vec4 iA,iC;varying vec4 vD;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=vec4(ac(iC.x),iA.x);transformed*=1.+.16*sin(position.x*4.+iA.y)*sin(position.y*5.+iA.y*1.7);'); s.fragmentShader = 'varying vec4 vD;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=vD.rgb;').replace('#include <opaque_fragment>', 'float rim=clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);diffuseColor.a=vD.a*rim*sqrt(rim);outgoingLight=mix(outgoingLight,diffuseColor.rgb,.5);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'canli-duman';
  const s = new Surucuk(g, [m], n, ['iA', 'iC']); s.mesh.receiveShadow = false; return s;
}
