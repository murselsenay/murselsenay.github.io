// Insan ve hayvan figurleri. Butun modeller tek dosyada gelir (model/canli.bin, ureten: modeller/), koseleri bir dokuda durur;
// her LOD icin TEK cizim cagrisi vardir: ornek hangi modelse koseleri dokudan okur (gl_VertexID), fazla koseler yok olur.
// Hareket kose golgelendiricisinde: uzuvlar mafsallarindan doner, haller (canlilar.js HAL) birbirine karisarak gecer.
import * as THREE from 'three';
import { shared, build } from './temel.js';
import { HAL } from '../shared/canlilar.js';
const { cos, sin, max, min, round } = Math, EN = 2048;
export const CATAL = 18; // catala takilmis: cirpinir

const DOKU = `
uniform highp usampler2D uAg;uniform float uTime;
attribute vec4 iA,iB,iC,iD;varying vec3 vRk;
vec3 renk1(float f){vec3 c=vec3(floor(f/65536.),mod(floor(f/256.),256.),mod(f,256.))/255.;return c*c*(c*.3+.7);}
vec3 mafs(uint u){return vec3(uvec3(u,u>>10u,u>>20u)&1023u)*.0062561-3.2;}
void don(inout vec2 q,inout vec2 n,float a){float c=cos(a),s=sin(a);q=vec2(q.x*c+q.y*s,q.y*c-q.x*s);n=vec2(n.x*c+n.y*s,n.y*c-n.x*s);}
// Durus. A: uyluk sol/sag, diz sol/sag. B: kol sol/sag (one), dirsek sol/sag. C: kol acilmasi sol/sag, one egilme, bas. D: yukseklik, yatma, yana, titreme
void poz(int h,float f,float g,float u,out vec4 A,out vec4 B,out vec4 C,out vec4 D){
 float s=sin(f),c=cos(f),t=uTime+u*40.,n=sin(t*1.9);
 A=vec4(s,-s,-max(0.,c)*1.5-.12,-max(0.,-c)*1.5-.12)*vec4(.62,.62,.6,.6)*g;B=vec4(-s,s,0.,0.)*.62*g+vec4(.03*n,-.03*n,.18+.3*g,.18+.3*g);C=vec4(.1,.1,.03*g,.03*n);D=vec4(abs(c)*.045*g-.02*g,0.,s*.05*g,0.);
 if(h==${HAL.BEKLE}){float k=smoothstep(.4,.6,sin(t*.23));B=vec4(.05*n,-.05*n,.2,.2);B.xz+=vec2(.5,1.7)*k;C.x+=.1*k;C.w=.25*sin(t*.4);D.z=.035*sin(t*.5);}
 else if(h==${HAL.BAK}){B=vec4(.1,1.35+.05*n,.3,.55);C=vec4(.1,-.12,-.05,-.08);}
 else if(h==${HAL.KAC}){A=vec4(s,-s,-max(0.,c)*1.9-.2,-max(0.,-c)*1.9-.2)*vec4(1.05,1.05,1.,1.);B=vec4(2.75+.3*sin(f*2.+u*6.),2.75+.3*cos(f*2.+u*9.),.35+.3*s,.35-.3*s);C=vec4(.35,.35,.16,-.2);D=vec4(abs(c)*.11,0.,s*.09,0.);}
 else if(h==${HAL.YORGUN}){float k=sin(t*6.5);A=vec4(-.12,-.12,-.35,-.35)+vec4(.45,.45,-.3,-.3);B=vec4(1.0,1.0,.15,.15)+.05*k;C=vec4(.12,.12,.72+.06*k,-.35+.08*k);D=vec4(-.05,0.,0.,0.);}
 else if(h==${HAL.DUSTU}){float k=sin(t*13.),l=cos(t*11.);A=vec4(.2*k,-.2*k,-.7-.5*k,-.7+.5*k);B=vec4(2.6+.3*l,2.6-.3*l,.5,.5);C=vec4(.5,.5,0.,-.4);D=vec4(.2,1.45,0.,0.);}
 else if(h==${HAL.SAKLAN}){A=vec4(1.35,1.35,-2.2,-2.2);B=vec4(2.35,2.35,1.6,1.6);C=vec4(.1,.1,.45,.35);D=vec4(-.55,0.,0.,.7);}
 else if(h==${HAL.KORK}){A=vec4(.1,.1,-.28,-.28);B=vec4(.95,.95,2.05,2.05);C=vec4(-.12,-.12,.06,.1);D=vec4(-.03,0.,0.,1.);}
 else if(h==${HAL.OTUR}){A=vec4(1.45,1.4,-1.35,-1.3)+vec4(0.,0.,.12*sin(t*1.3),0.);B=vec4(.55,.5,.55,.6)+.03*n;C=vec4(.06,.06,-.05,.05+.12*sin(t*.5));D=vec4(-1.,0.,0.,0.);}
 else if(h==${HAL.SALLA}){B=vec4(.05,2.65,.2,.25);C=vec4(.1,.28+.42*sin(t*8.),0.,-.12);D=vec4(abs(sin(t*4.))*.03,0.,0.,0.);}
 else if(h==${HAL.SIK}){float k=sin(t*23.);A=vec4(.4,-.35,-.25,-.1);B=vec4(1.25,1.15,.35,.5)+.02*k;C=vec4(-.2,-.1,-.08,0.);}
 else if(h==${HAL.MEGAFON}){float k=sin(t*3.);B=vec4(1.35+.18*k,1.75,.1,1.35);C=vec4(.25,-.05,.04,-.06);D=vec4(0.,0.,0.,0.);}
 else if(h==${HAL.SOHBET}){float k=sin(t*2.6),l=max(0.,sin(t*.7+u*9.));B=vec4(.3+.3*l*k,.25+.35*l,.7+.4*l,.8+.5*l*k);C=vec4(.12,.16,0.,.12*sin(t*3.1)*l);D=vec4(0.,0.,.025*n,0.);}
 else if(h==${CATAL}){float k=sin(t*19.),l=cos(t*17.);A=vec4(.8*k,-.8*k,-.9-.6*l,-.9+.6*l);B=vec4(1.7+.9*l,1.7-.9*l,.5,.5);C=vec4(.9,.9,0.,-.35);D=vec4(0.,0.,.12*k,0.);}
}
vec3 fP,fN;
void figur(){
 int id=gl_VertexID;fP=vec3(0.);fN=vec3(0.,1.,0.);vRk=vec3(0.);if(id>=int(iB.y))return;id+=int(iB.x);ivec2 at=ivec2((id&1023)*2,id>>10);uvec4 a=texelFetch(uAg,at,0),b=texelFetch(uAg,at+ivec2(1,0),0);
 uint uz=a.w&255u,sc=(a.w>>16)&255u;int h=int(iA.z);if(sc>0u&&mod(floor(iB.z/exp2(float(sc)-1.)),2.)<.5)return;if(uz==10u&&h!=${HAL.BAK})return;
 fP=uintBitsToFloat(a.xyz);ivec3 ni=ivec3(b.x<<24,b.x<<16,b.x<<8)>>24;fN=normalize(vec3(ni));vec4 r=vec4(uvec4(b.y,b.y>>8,b.y>>16,b.y>>24)&255u);vRk=r.rgb/255.;vRk*=vRk*(vRk*.3+.7);
 if(r.a>.5)vRk*=renk1(r.a<1.5?iC.x:r.a<2.5?iC.y:r.a<3.5?iC.z:r.a<4.5?iC.w:iD.x);
 vec4 A,B,C,D,E,F,G,H;float hip=iD.y,m=fract(iA.w);poz(h,iA.x,iA.y,iD.z,A,B,C,D);if(m>0.){poz(int(iA.w),iA.x,iA.y,iD.z,E,F,G,H);A=mix(A,E,m);B=mix(B,F,m);C=mix(C,G,m);D=mix(D,H,m);}
 vec3 p=mafs(b.z),q=mafs(b.w);bool bacak=uz>=1u&&uz<=4u;
 if(uz>0u&&uz<11u){bool sol=(uz&1u)==1u;float ust=0.,alt=0.,ac=0.;if(bacak){ust=sol?A.x:A.y;alt=sol?A.z:A.w;}else if(uz!=9u){ust=sol?B.x:B.y;alt=sol?B.z:B.w;ac=sol?C.x:-C.y;}else ust=-C.w;
  if(uz==3u||uz==4u||uz==7u||uz==8u||uz==10u){vec2 e=fP.yz-p.yz,k=fN.yz;don(e,k,alt);fP.yz=e+p.yz;fN.yz=k;p=q;}
  vec2 e=fP.yz-p.yz,k=fN.yz;don(e,k,ust);fP.yz=e+p.yz;fN.yz=k;if(ac!=0.){e=fP.xy-p.xy;k=fN.xy;don(e,k,-ac);fP.xy=e+p.xy;fN.xy=k;}}
 else if(uz>10u){float s=sin(iA.x),g=iA.y,t=uTime+iD.z*40.,w=0.;vec2 e,k;bool kac=h==${HAL.KAC};
  if(uz<15u){w=(uz==11u||uz==14u?s:-s)*g*.6;if(kac)w=(uz<13u?sin(iA.x+(uz==11u?.5:0.)):-sin(iA.x+(uz==13u?.5:0.)))*.95;if(h==${HAL.UC})w=-1.2;if(h==${CATAL})w=sin(t*19.+float(uz)*1.7)*.9;e=fP.yz-p.yz;k=fN.yz;don(e,k,w);fP.yz=e+p.yz;fN.yz=k;}
  else if(uz==15u){e=fP.xz-p.xz;k=fN.xz;don(e,k,.35*sin(t*(kac?16.:4.)));fP.xz=e+p.xz;fN.xz=k;}
  else if(uz==16u){float ot=.95+.12*sin(t*5.)*step(0.,sin(t*.8));w=h==${HAL.OTLA}?ot:kac?-.18+.12*s:.06*sin(t*.9)+.05*s*g;if(m>0.&&int(iA.w)==${HAL.OTLA})w=mix(w,ot,m);e=fP.yz-p.yz;k=fN.yz;don(e,k,-w);fP.yz=e+p.yz;fN.yz=k;}
  else{float y=uz==17u?1.:-1.;w=h==${HAL.UC}?.15+.85*sin(t*(13.+5.*iD.z)):kac||h==${CATAL}?.9+.6*sin(t*26.):.06*g*s;e=fP.xy-p.xy;k=fN.xy;don(e,k,-w*y);fP.xy=e+p.xy;fN.xy=k;}}
 if(!bacak&&uz<11u&&C.z!=0.){vec2 e=fP.yz-vec2(hip,0.),k=fN.yz;don(e,k,-C.z);fP.yz=e+vec2(hip,0.);fN.yz=k;}
 if(D.x<0.)D.x*=hip*.62;fP.y+=D.x;if(D.y!=0.)don(fP.yz,fN.yz,-D.y);if(D.z!=0.)don(fP.xy,fN.xy,D.z);fP.x+=D.w*.012*sin(uTime*47.+iD.z*50.);
}
`;
const govde = 'c=vRk;sR=.5;sM=0.;sCoat=.22;sWrap=.4;sSss=mix(vec3(.45,.22,.15),c,.5);sG=vec3(0.);sAo=1.;sGlow=0.;sF0=.04;';
let mal = null;
function malzemeler(doku) {
  if (mal) { mal.u.value = doku; return mal; } const u = { value: doku }, m = build('figur', { uAg: u }, 'varying vec3 vRk;', govde, {}, '\n transformed=fP;vL=fP;vDA=vec2(0.,1.);\n', 'varying vec2 vDA;varying vec3 vL;varying mat3 vM;\n' + DOKU), f = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { f(s, r); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'figur();vec3 objectNormal=fN;'); };
  const d = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); d.onBeforeCompile = s => { s.uniforms.uAg = u; s.uniforms.uTime = shared.uTime; s.vertexShader = DOKU + s.vertexShader.replace('#include <begin_vertex>', 'figur();vec3 transformed=fP;'); }; d.customProgramCacheKey = () => 'figur-golge';
  return mal = { m, d, u };
}

// Dosyayi doku ve model tablosuna cevir
export function modelOku(buf) {
  const n = new DataView(buf).getUint32(0, true), L = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))).modeller, t0 = 4 + n, M = {}, enCok = [0, 0, 0]; let top = 0, e = 0;
  for (const m of Object.values(L)) for (const l of m.lod) top += l.ni; const sat = Math.ceil(top / 1024), D = new Uint32Array(EN * sat * 4), F = new Float32Array(D.buffer);
  const f = x => max(0, min(1023, round((x + 3.2) / .0062561))), pk = p => p ? (f(p[0]) | f(p[1]) << 10 | f(p[2]) << 20) >>> 0 : 0, UST = { 3: 1, 4: 2, 7: 5, 8: 6, 10: 6 };
  for (const [ad, m] of Object.entries(L)) {
    const lod = m.lod.map((l, no) => {
      const P = new Float32Array(buf.slice(t0 + l.pos, t0 + l.pos + l.n * 12)), N = new Uint8Array(buf, t0 + l.nor, l.n * 4), R = new Uint8Array(buf, t0 + l.renk, l.n * 4), U = new Uint8Array(buf, t0 + l.uzuv, l.n * 4), I = new Uint16Array(buf.slice(t0 + l.idx, t0 + l.idx + l.ni * 2)), bas = e;
      for (let i = 0; i < l.ni; i++, e++) { const k = I[i], j = k * 4, o = e * 8, uz = U[j]; F[o] = P[k * 3]; F[o + 1] = P[k * 3 + 1]; F[o + 2] = P[k * 3 + 2]; D[o + 3] = uz | U[j + 1] << 8 | U[j + 2] << 16; D[o + 4] = N[j] | N[j + 1] << 8 | N[j + 2] << 16; D[o + 5] = (R[j] | R[j + 1] << 8 | R[j + 2] << 16 | R[j + 3] << 24) >>> 0; D[o + 6] = pk(m.mafsal[uz === 10 ? 8 : uz]); D[o + 7] = pk(m.mafsal[UST[uz]]); }
      enCok[no] = max(enCok[no], l.ni); return [bas, l.ni]; });
    M[ad] = { lod, boy: m.boy, hip: m.mafsal['1']?.[1] ?? m.boy * .4, renkler: m.renkler || [], sinif: m.sinif };
  }
  return { M, D, sat, enCok };
}

export class Figurler {
  constructor(kok, N = [22, 170, 420]) { this.kok = kok; this.N = N; this.L = []; this.M = null; this.hazir = this.yukle().catch(e => console.error('Canlı modelleri yüklenemedi', e)); }
  async yukle() {
    const r = await fetch(new URL('../model/canli.bin', import.meta.url)); if (!r.ok) throw new Error(r.status); const { M, D, sat, enCok } = modelOku(await r.arrayBuffer()); if (this.bitti) return;
    const t = this.doku = new THREE.DataTexture(D, EN, sat, THREE.RGBAIntegerFormat, THREE.UnsignedIntType); t.internalFormat = 'RGBA32UI'; t.needsUpdate = true; this.enCok = enCok; const { m, d } = malzemeler(t);
    this.L = this.N.map((n, i) => { const g = this.ag(enCok[i], n), o = new THREE.InstancedMesh(g, m, n); o.customDepthMaterial = d; o.frustumCulled = false; o.receiveShadow = true; o.count = 0; o.visible = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.name = 'figur' + i; this.kok.add(o); return { o, c: 0, n, A: [o.instanceMatrix, ...['iA', 'iB', 'iC', 'iD'].map(k => g.attributes[k])] }; }); this.M = M;
  }
  ag(kose, n) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Int8Array(kose * 4), 4)); g.setAttribute('normal', g.attributes.position); for (const k of ['iA', 'iB', 'iC', 'iD']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g; }
  basla() { for (const l of this.L) l.c = 0; }
  // f: {model, renk:[ten,ust,alt,sac,aks], sec, tohum}; hal/eski/k: simdiki hal, onceki hal ve ondan kalan pay (1..0)
  ekle(lod, f, x, y, z, yaw, s, faz, g, hal, eski, k) {
    const m = this.M?.[f.model]; if (!m) return false; let L = this.L[lod]; while (L && L.c >= L.n) L = this.L[++lod]; if (!L) return false; const i = L.c++, T = L.A[0].array, o = i * 16, c = cos(yaw) * s, n = sin(yaw) * s;
    T[o] = c; T[o + 1] = 0; T[o + 2] = -n; T[o + 3] = 0; T[o + 4] = 0; T[o + 5] = s; T[o + 6] = 0; T[o + 7] = 0; T[o + 8] = n; T[o + 9] = 0; T[o + 10] = c; T[o + 11] = 0; T[o + 12] = x; T[o + 13] = y; T[o + 14] = z; T[o + 15] = 1; this.veri(L.A, i, m, lod, f, faz, g, hal, eski, k); return true;
  }
  veri(A, i, m, lod, f, faz, g, hal, eski, k) { const q = i * 4, a = A[1].array, b = A[2].array, c = A[3].array, d = A[4].array, r = f.renk; a[q] = faz; a[q + 1] = g; a[q + 2] = hal; a[q + 3] = k > .01 ? eski + min(.995, k) : 0; b[q] = m.lod[lod][0]; b[q + 1] = m.lod[lod][1]; b[q + 2] = f.sec; c[q] = r[0]; c[q + 1] = r[1]; c[q + 2] = r[2]; c[q + 3] = r[3]; d[q] = r[4]; d[q + 1] = m.hip; d[q + 2] = f.tohum; }
  bitir(golge) { this.L.forEach((l, i) => { const o = l.o; o.count = l.c; o.visible = l.c > 0; o.castShadow = golge && i < 2; if (l.c) for (const a of l.A) { a.clearUpdateRanges(); a.addUpdateRange(0, l.c * a.itemSize); a.needsUpdate = true; } }); }
  // Catala takilacak tek figur (hero.serve bicimi). c: isirigin merkezi, yer/yon: figurun yeri (dunya), F: isirigin donusu
  parca(f, c, yer, yon, F) {
    const m = this.M?.[f.model]; if (!m) return null; const g = this.ag(m.lod[0][1], 1), A = [null, ...['iA', 'iB', 'iC', 'iD'].map(k => g.attributes[k])]; this.veri(A, 0, m, 0, f, 0, 0, CATAL, 0, 0);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yon), l = new THREE.Vector3(c[0] - yer[0], c[1] - yer[1], c[2] - yer[2]).applyQuaternion(q.clone().invert()); return { geo: g, mat: malzemeler(this.doku).m, many: true, mid: [0, m.boy * .5, 0], c: l.toArray(), turn: F.clone().invert().multiply(q), r: m.boy * .4, R: m.boy * .5, canli: true };
  }
  dispose() { this.bitti = true; for (const { o } of this.L) { o.removeFromParent(); o.geometry.dispose(); o.dispose(); } this.L = []; this.doku?.dispose(); this.M = null; }
}
