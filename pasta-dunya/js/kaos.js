// Kaosun goruntusu: siren isiklari, alevler, duman, itfaiyenin suyu, helikopter projektoru. Yanginlarin yeri ve sehirlerin duzeyi
// sunucudan gelir ({t:'kaos', s:[duzey], y:[[no, x, y, z, r]]}); burada yalniz cizilir. Isikli her sey tek cizim cagrisidir.
import * as THREE from 'three';
import { sarf } from '../shared/kure.js';
import { karma } from '../shared/canlilar.js';
const { sin, cos, min, max, sqrt, abs, floor, atan, PI } = Math, KIRMIZI = [2.6, .22, .16], MAVI = [.22, .5, 3];

// Kameraya donuk isikli kareler. iP: yer + boy, iR: renk + tur (0 parilti, 1 alev, 2 su), iQ: tohum, en/boy; suda yon, uzama, egim
class Parlak {
  constructor(n) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.A = ['iP', 'iR', 'iQ'].map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }); this.n = n; this.c = 0;
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false }); this.uT = { value: 0 };
    m.onBeforeCompile = s => { s.uniforms.uT = this.uT;
      s.vertexShader = 'attribute vec4 iP,iR,iQ;varying vec4 vR;varying vec4 vQ;varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=iP.xyz;vU=position.xy;vR=iR;vQ=iQ;').replace('#include <project_vertex>', `#include <project_vertex>
 {vec2 u=position.xy*iP.w*vec2(iQ.y,1.);if(iR.w>.5&&iR.w<1.5)u.y+=iP.w*.82;if(iR.w>1.5){vec2 a=mat3(viewMatrix)[0].xy*sin(iQ.x)*cos(iQ.z)+mat3(viewMatrix)[1].xy*sin(iQ.z)+mat3(viewMatrix)[2].xy*cos(iQ.x)*cos(iQ.z);float l=length(a);a=l>.01?a/l:vec2(0.,1.);u=iP.w*(a*position.y*(1.+iQ.y*l)+vec2(a.y,-a.x)*position.x);}mvPosition.xyz+=vec3(u,0.);if(iR.w<.5)mvPosition.xyz*=1.-min(.5,iP.w*.6/max(length(mvPosition.xyz),.1));gl_Position=projectionMatrix*mvPosition;}`);
      s.fragmentShader = `uniform float uT;varying vec4 vR;varying vec4 vQ;varying vec2 vU;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n` + s.fragmentShader.replace('#include <color_fragment>', `
 vec4 k=vec4(0.);
 if(vR.w<.5){float d=length(vU),a=exp(-d*d*9.)+.28*exp(-d*d*2.6)*(1.-d);a*=step(d,1.);k=vec4(vR.rgb*max(a,0.),0.);}
 else if(vR.w<1.5){vec2 p=vU;p.y=(p.y+1.)*.5;float t=uT*1.5+vQ.x*37.,w=n2(vec2(p.x*1.7+vQ.x*9.,p.y*1.6-t*1.35)),v=n2(vec2(p.x*4.3-vQ.x*5.,p.y*3.4-t*2.4));p.x+=(w-.5)*.75*p.y+(v-.5)*.2;
  float e=.62*pow(max(1.-p.y,0.),.62)*smoothstep(-.02,.13,p.y)*(.72+.6*w),f=1.-abs(p.x)/max(e,.001),s=smoothstep(0.,.32,f-(v-.4)*.55*p.y);float ic=clamp(f*1.25-p.y*.85+.12,0.,1.);
  vec3 c=mix(vec3(1.5,.2,.03),vec3(2.7,.95,.12),smoothstep(.05,.45,ic));c=mix(c,vec3(3.,2.3,.95),smoothstep(.5,.95,ic));k=vec4(c*vR.rgb*s,s*.85);}
 else{float d=length(vU),s=smoothstep(1.,.45,abs(vU.x))*smoothstep(1.,.3,abs(vU.y));k=vec4(mix(vec3(.42,.74,.95),vec3(1.05,1.12,1.15),smoothstep(.75,.1,abs(vU.x-.15)+.15))*s,s*.9)*vR.x;}
 if(k.r+k.g+k.b+k.a<.004)discard;diffuseColor=k;`).replace('#include <opaque_fragment>', 'gl_FragColor=diffuseColor;').replace('#include <premultiplied_alpha_fragment>', ''); };
    m.customProgramCacheKey = () => 'kaos-parlak'; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; g.instanceCount = 0; this.g = g;
  }
  ekle(x, y, z, b, renk, k, tur, tohum = 0, en = 1, eg = 0) { if (this.c >= this.n) return; const o = this.c++ * 4, [P, R, Q] = this.A.map(a => a.array); P[o] = x; P[o + 1] = y; P[o + 2] = z; P[o + 3] = b; R[o] = renk[0] * k; R[o + 1] = renk[1] * k; R[o + 2] = renk[2] * k; R[o + 3] = tur; Q[o] = tohum; Q[o + 1] = en; Q[o + 2] = eg; }
  bitir() { this.g.instanceCount = this.c; this.mesh.visible = this.c > 0; if (this.c) for (const a of this.A) { a.clearUpdateRanges(); a.addUpdateRange(0, this.c * 4); a.needsUpdate = true; } }
}
const BEYAZ = [1, 1, 1], SICAK = [1.6, .55, .12];

export class Kaos {
  constructor(kok) { this.P = new Parlak(700); kok.add(this.P.mesh); this.duzey = []; this.Y = new Map(); this.siren = 1e9; this.t = 0; }
  // Sunucudan: sehir duzeyleri ve yanginlar. Donen: duzeyi artan sehirlerin sirasi
  al(m) { const art = m.s.map((d, i) => d > (this.duzey[i] || 0) ? i : -1).filter(i => i >= 0); this.duzey = m.s; const kalan = new Set(); for (const [no, x, y, z, r] of m.y) { kalan.add(no); if (!this.Y.has(no)) this.Y.set(no, { no, x, y, z, r, k: 0, bit: false }); } for (const y of this.Y.values()) y.bit = !kalan.has(y.no); return art; }
  // sus: dumanin cizildigi katman (Sus.puf / Sus.bulut)
  tick(dt, t, S, goz, gorur, sus) {
    const P = this.P; P.c = 0; P.uT.value = t % 600; this.t = t; this.siren = 1e9; this.sirenK = null; for (const y of this.Y.values()) {
      y.k += ((y.bit ? 0 : 1) - y.k) * min(1, dt * (y.bit ? .9 : .6)); if (y.bit && y.k < .02) { this.Y.delete(y.no); continue; } const dx = sarf(y.x - goz[0]), dz = sarf(y.z - goz[2]), d = sqrt(dx * dx + dz * dz); if (d > 420 || !gorur(y.x, y.y + 3, y.z, y.r * 5 + 5)) continue;
      const n = d > 120 ? 3 : 7, b = y.r * y.k; for (let i = 0; i < n; i++) { const a = karma(y.no, i) * 6.28, r = i ? y.r * (.25 + .6 * karma(y.no, i + 9)) : 0, h = b * (.75 + .7 * karma(y.no, i + 20)) * (1 + .12 * sin(t * 7 + i * 2.3)); P.ekle(y.x + sin(a) * r, y.y - .25 * y.r, y.z + cos(a) * r, h, BEYAZ, 1, 1, karma(y.no, i + 30), .72); }
      P.ekle(y.x, y.y + b * .5, y.z, b * 3.2, SICAK, .26 * (1 + .18 * sin(t * 11 + y.no) + .1 * sin(t * 23)), 0); for (let i = 0; i < 5 && d < 90; i++) { const u = (t * .45 + karma(y.no, i + 50)) % 1, w = t * 2 + i * 2; P.ekle(y.x + sin(w) * b * .5 * (1 + u), y.y + u * b * 4.5, y.z + cos(w * 1.3) * b * .5 * (1 + u), .05 * (1 - u) + .02, [3, 1.1, .2], 1.6 * (1 - u), 0); }
      sus.bulut(y.x, y.y + b * 1.1, y.z, t, y.no, d > 120 ? 4 : 8, b * .75, 5.5, 0x3a3431, .8 * y.k, 1.6);
    }
  }
  // Aracin tepesindeki cakar. M: aracin matrisi (4x4), k: modelin ustundeki yer
  cakar(M, x, y, z, yan, no, t, d, b = 1) {
    const u = (t * 2.1 + no * .37) % 1; for (const s of [1, -1]) { const v = s > 0 ? u : (u + .5) % 1, k = v < .42 ? .35 + .65 * abs(sin(v / .42 * PI * 2)) : 0; if (k < .05) continue; const w = z + s * yan; this.P.ekle(M[12] + M[0] * x + M[4] * y + M[8] * w, M[13] + M[1] * x + M[5] * y + M[9] * w, M[14] + M[2] * x + M[6] * y + M[10] * w, (.75 + min(2.6, d * .02)) * b, s > 0 ? KIRMIZI : MAVI, k, 0); }
    if (d < this.siren) { this.siren = d; this.sirenK = M; }
  }
  // Itfaiyecinin suyu: elden hedefe yay
  su(x, y, z, yon, L, t, no, sus) {
    const vx = sin(yon), vz = cos(yon), H = L * .22 + .8, n = min(46, 16 + L * 3 | 0), P = this.P, T = t * 1.9 * n / 3 + karma(no, 2), f = floor(T);
    for (let i = 0; i < n; i++) { const u = (i + T - f) / n, no2 = (i - f % 997 + 997) % 997, q = u * L, s = u * u * .16 * sin(no2 * 2.4 + no), r = .075 + .2 * u; P.ekle(x + vx * q + vz * s, y + 4 * H * u * (1 - u) + u * .8 + s * .5, z + vz * q - vx * s, r * (.9 + .2 * karma(no, no2)), BEYAZ, .9 - .35 * u, 2, yon, 2.2 * L / n / r, atan((4 * H * (1 - 2 * u) + .8) / L)); }
    for (let i = 0; i < 6; i++) { const u = (t * 1.9 + i / 6) % 1, a = karma(no, i + 40) * 6.28, r = .9 * u; P.ekle(x + vx * L + sin(a) * r, y + .8 + 1.3 * u - 2.2 * u * u, z + vz * L + cos(a) * r, .13 * (1.2 - u), BEYAZ, .8 * (1 - u), 2); }
    for (let i = 0; i < 3; i++) { const u = (t * .9 + i / 3) % 1; sus.damla(x + vx * L, y + .8 + u * .5, z + vz * L, .35 + .7 * u, .4 * (1 - u), i + no); }
  }
  // Helikopterin projektoru: yere vuran parilti
  isikla(x, y, z, hx, hy, hz) { this.P.ekle(x, y, z, .9, [2.2, 2.1, 1.7], .9, 0); this.P.ekle(hx, hy + .3, hz, 4.5, [1.1, 1.05, .8], .28, 0); }
  bitir() { this.P.bitir(); }
  dispose() { this.P.g.dispose(); this.P.mesh.material.dispose(); }
}
