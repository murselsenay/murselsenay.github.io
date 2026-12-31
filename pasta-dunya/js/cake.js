// Malzemeler. Disi boya, cam, ahsap, kiremit... gibi gorunur; kesilen yerden katmanli pasta cikar.
// Butun nesne turleri TEK golgelendirici kullanir: parcalar boya.js'teki tablodan, yuzeyler doku.js'teki doku dizisinden gelir.
import * as THREE from 'three';
import { shared, build, f, M, YUZEY, KESIT, flavorU, malzemeKalitesi, VERT } from './temel.js';
import { KN } from './doku.js';
import { boyaTablosu, BOYA } from './boya.js';
import { terrainMaterial, sadeZemin } from './zemin.js';
export { shared, build, malzemeKalitesi, terrainMaterial, sadeZemin };

// Kesigin yuzdeki siniri: once ince boyali kabuk (krema kaplama), hemen altinda kek
const KABUK = `
uniform float uLayer;
vec3 kabuk(vec3 c,vec3 N){
 float b=34./max(uS*.8,1.),rag=(vn(vL*b)-.5)*.2+(vn(vL*b*2.7)-.5)*.1,cut=smoothstep(.17,.23,vDA.x+rag*.5*step(.02,vDA.x));if(cut<=0.)return c;
 sakla();float rind=min(uLayer*.1,.022*pow(max(uS,1.),.7));vec3 i;
 if(vDA.x+rag*rind*3.>1.+rind*.9){i=kek(vL,N,uSponge,uCream,uJam,uLayer);i*=mix(1.,.72,smoothstep(1.+rind*2.6,1.+rind,vDA.x));}else{i=uCream*.97;sR=.34;sAo=.95;sWrap=.4;sSss=vec3(.5,.36,.25);sG=vn3(vL*34./max(uS,1.))*.7;sCoat=.3;}
 sGlow=0.;sM=0.;sF0=.04;kat(cut);return mix(c,i,cut);}
`;
const BOYALI = `
 yN=N;float mf;vec3 bk=parca(vL,mf);int m=int(mf+.5);
 vec3 lN=yonIn(N,vL),lx=yonIn(dX,vL),ly=yonIn(dY,vL),q=yP;
 if(m==4){q+=yF.x*.37;if(yF.z>1.5){q=q.zxy;lN=lN.zxy;lx=lx.zxy;ly=ly.zxy;}else if(yF.z>.5){q=q.yzx;lN=lN.yzx;lx=lx.yzx;ly=ly.yzx;}} // damar uzun kenar boyunca
 c=yuzey(m,bk,q,lN,lx,ly,vL,N,normalize(-vViewPosition*vM));
 if(m==4){if(yF.z>1.5)sG=sG.yzx;else if(yF.z>.5)sG=sG.zxy;}sG=yonOut(sG,vL);
 c*=mix(vec3(1.),vec3(.3,.27,.27),cizgi);sR=mix(sR,.85,cizgi);sCoat*=1.-cizgi;sGlow*=1.-cizgi;`;
const cache = new Map();
export function objectMaterial(id, type, v) {
  const key = id + '|' + v; if (!cache.has(key)) cache.set(key, build('nesne', { ...flavorU(type.flavor), ...boyaTablosu(id, type), uVar: { value: new THREE.Color(type.vars[v]) }, uSkin: { value: new THREE.Color(1, 1, 1) }, uLayer: { value: type.layer } }, BOYA + YUZEY + KESIT + KABUK, `if(vDA.x<.7){${BOYALI}}c=kabuk(c,N);`));
  return cache.get(key);
}
// Karakter ve aletler: ayni boya, kesit yok. flesh: ten (yumusak, kizil gecisli isik ve ince gozenek)
export function toonMaterial(id, type, color, skin = 0xf2c19b, flesh = false) {
  return build('govde', { uTen: { value: flesh ? 1 : 0 }, ...boyaTablosu('govde-' + id, type), uVar: { value: new THREE.Color(color) }, uSkin: { value: new THREE.Color(skin) } }, 'uniform float uTen;' + BOYA + YUZEY, BOYALI + `
 if((int(yF.y)&2048)>0||uTen>.5){c=bk*vec3(1.04,.98,.95);dok(${f(KN.deri)},vec2(3.4),vL,N,dX,dY);vec3 q=kA.rgb*2.;c*=mix(vec3(1.),q*q,.3);float te=smoothstep(.08,.5,dot(c,vec3(.3,.6,.1)));c=mix(mix(vec3(dot(c,vec3(.3,.6,.1))),c,.8),c*vec3(.95,.89,.85),te);sG*=.22;sAo=1.;sR=.5;sWrap=.26;sSss=vec3(.6,.2,.12)*mix(.35,1.,te);sF0=.032;float r=1.-abs(dot(G,V));c*=mix(vec3(1.),vec3(1.06,.86,.78),r*r);}`);
}

// Uzak gorunum (LOD >= 1): butun turlerde ayni malzeme. Kose rengi: rgb = dogrusal renk, a = malzeme numarasi (0..42; +128: ornek rengiyle carpilir)
let uzakM = null;
export function farMaterial() {
  return uzakM ||= build('uzak', { ...flavorU(0), uWin: { value: new THREE.Vector4(2.6, 2.7, .1, 2.6) }, uWinQ: { value: 0 }, uVar: { value: new THREE.Color(1, 1, 1) } }, '#define UZAK\nflat varying float vMt;varying vec3 vCo;uniform vec4 uWin;uniform float uWinQ;uniform vec3 uVar;' + YUZEY + KESIT, `
 c=yuzey(clamp(int(vMt+.5),0,${M.length - 1}),vCo,vL,N,dX,dY,vL,N,normalize(-vViewPosition*vM));if(vDA.x>.5)c=kek(vL,N,uSponge,uCream,uJam,.6);`, { vertexColors: true }, `
 vDA=vec2(dep,ao);{float k=floor(color.a*255.+.5);vCo=color.rgb;if(k>127.){k-=128.;
 #ifdef USE_INSTANCING_COLOR
 vCo*=instanceColor.rgb;
 #endif
 #ifdef USE_BATCHING_COLOR
 vCo*=getBatchingColor(getIndirectIndex(gl_DrawID)).rgb;
 #endif
 }vMt=k;}`, VERT + 'flat varying float vMt;varying vec3 vCo;\n');
}
// Agac yapraklari: kabarik golge icin normal disari bakar, isik yapragin icinden gecer, ruzgarda hafif kipirdar
const leafy = new Map();
export function leafMaterial(type, v) {
  const key = type.name + v; if (leafy.has(key)) return leafy.get(key); const own = type.parts.find(q => q.m === 6)?.c, c = new THREE.Color(own === undefined || own === 'V' ? type.vars[v] : own);
  const m = build('yaprak', { uYap: { value: c } }, 'uniform vec3 uYap;varying vec3 vTon;', `
 // Ton dal dal degisir; cicekler (ton >= 2) kendi renginde kalir
 bool ci=vTon.r>=2.;c=ci?vTon-2.:uYap*vTon;if(!ci)c=canli(c)*1.12;if(!gl_FrontFacing)c*=vec3(1.06,1.08,.9);sR=.55;sWrap=.45;sSss=ci?vec3(.5):vec3(.55,.75,.1);sF0=.035;`, { side: THREE.DoubleSide, vertexColors: true }, `
 {vec4 w4=vec4(position,1.);
 #ifdef USE_INSTANCING
 w4=instanceMatrix*w4;w4.w=1.;
 #endif
 vec3 w=(modelMatrix*w4).xyz;float a=sin(uTime*1.3+w.x*.5+w.z*.4)*.6+sin(uTime*3.7+w.x*2.3+w.y*1.9)*.4;transformed+=normal*a*.03+vec3(a,.0,a*.6)*.025;
 #ifdef USE_INSTANCING
 {float yn=instanceMatrix[1][3];if(yn>0.&&float(gl_VertexID/6)>=yn)transformed=vec3(0.);} // yn: gorunen yaprak sayisi (0: hepsi); uzaklastikca tek tek eksilir (suru.js)
 #endif

 vTon=color;vDA=vec2(0.,.9);if(color.r<2.){float t=.5+.25*sin(w.x*.9+w.y*1.3)+.25*sin(w.z*1.1-w.y*.8+1.),l=dot(color,vec3(.33));vTon=mix(vec3(l),color,.7)*mix(vec3(.86,.95,.9),vec3(1.16,1.03,.82),t);vDA.y=clamp(l*.9,.25,1.);}}`, 'uniform float uTime;varying vec2 vDA;varying vec3 vL,vTon;varying mat3 vM;\n');
  leafy.set(key, m); return m;
}
// Sayfa acilir acilmaz derlenecek programlar: [malzeme, ornekli mi, kose rengi mi]
export function onDerleme() {
  const t = { name: '-', flavor: 0, vars: [0xffffff], layer: .3, parts: [{ t: 'box', p: [0, 0, 0], s: [.1, .1, .1], c: 'V', m: 0 }, { t: 'sph', p: [0, 0, 0], s: .1, c: 0x4a8a2a, m: 6 }] };
  return [[objectMaterial('-', t, 0), 1, 0], [toonMaterial('-', t, 0xffffff), 0, 0], [leafMaterial(t, 0), 1, 3], [farMaterial(), 1, 4]];
}
