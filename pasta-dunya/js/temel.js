// Malzemelerin ortak govdesi: malzeme tablosu, yuzey ve pasta kesiti islevleri, golgelendirici kurucusu
import * as THREE from 'three';
import { FLAVORS } from '../shared/rules.js';
import { isik, BAS } from './isik.js';
import { doku, KAT, KN } from './doku.js';
import { KOSE, PARCA } from './kuregor.js';

export const shared = { ...isik, uS: { value: 1 }, uA: doku.uA, uB: doku.uB };
export const f = v => { const s = String(+(+v).toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
export const col = hex => { const c = new THREE.Color(hex); return `vec3(${[c.r, c.g, c.b].map(f).join(',')})`; };

// Malzeme tablosu (types.js MAT numaralari): [katman, metre/tekrar (0: dokunun kendi eni), renk gucu, egim gucu, puruz (0: dokudan), metal, vernik, sarma]
export const M = [];
const mt = (no, kat, en, renk, egim, puruz = 0, metal = 0, cila = 0, sar = 0) => { M[no] = [KN[kat], en || KAT[kat][0], renk, egim, puruz, metal, cila, sar]; };
mt(0, 'duz', 0, .8, .5, .62); mt(1, 'duz', 0, .4, .25, .34, 0, .55); mt(2, 'duz', 0, 0, 0, .05); mt(3, 'duz', .5, .5, .4, .3, .92); mt(4, 'ahsap', 0, 1, 1, .55); mt(5, 'kiremit', 0, 1, 1); mt(6, 'yaprak', 0, 1, 1, .6, 0, 0, .4);
mt(7, 'siding', .9, 1, 1, .52); mt(8, 'duz', 0, 0, 0, .3); mt(9, 'deri', .5, .5, .8, .8); mt(10, 'siva', 0, 1, 1); mt(11, 'duz', .5, .5, .8, .4, 0, 0, .45); mt(12, 'duz', .3, .5, .8, .25, 0, .5, .3); mt(13, 'tugla', 0, 1, 1);
mt(14, 'kumas', 0, 1, 1); mt(15, 'kabuk', 0, 1, 1); mt(16, 'duz', 0, 0, 0, .05); mt(17, 'kumas', 0, 1, 1); mt(18, 'duz', 0, .7, .5, .48); mt(19, 'duz', 0, .7, .5, .6);
mt(20, 'duz', 0, .15, .06, .42, 0, 1); mt(21, 'duz', 0, .2, .15, .2, 1); mt(22, 'duz', 0, 0, 0, .04); mt(23, 'duz', .4, .4, .5, .4); mt(24, 'beton', 0, 1, 1); mt(25, 'karo', 0, 1, .7); mt(26, 'sac', 0, 1, 1, .42, .35);
mt(27, 'kutukd', 0, 1, 1); mt(28, 'tas', 0, 1, 1); mt(29, 'kaya', 0, 1, 1); mt(30, 'kar', 0, 1, 1, 0, 0, 0, .5); mt(31, 'kum', 0, 1, 1, 0, 0, 0, .15); mt(32, 'saman', 0, 1, 1, 0, 0, 0, .2); mt(33, 'deri', 0, 1, 1);
mt(34, 'kumas', 0, 1, 1, 0, 0, 0, .25); mt(35, 'duz', 0, 0, 0, .06); mt(36, 'kilittas', 0, 1, 1); mt(37, 'kabuk', 0, 1, 1); mt(38, 'siding', .62, 1, 1, .5); mt(39, 'shingle', 0, 1, 1); mt(40, 'tuy', 0, 1, .9, 0, 0, 0, .3);
mt(41, 'pas', 0, 1, 1, 0, .25); mt(42, 'duz', 0, 0, 0, .3);
const tablo = { uMt: { value: M.flatMap(m => [new THREE.Vector4(m[0], 1 / m[1], m[2], m[3]), new THREE.Vector4(...m.slice(4))]) } };

// Yuzey: m numarali malzemenin rengi ve isik ozellikleri. p/N/dx/dy: parcanin kendi eksenlerinde; P/NO: nesne eksenlerinde; D: bakis yonu (nesne eksenlerinde)
export const YUZEY = `
uniform vec4 uMt[${2 * M.length}];
// Camin arkasindaki oda: bakis isini odanin duvarina kadar yurutulur
vec3 oda(vec3 P,vec3 N,vec3 D,vec4 w,float wq,out float lit){
 vec3 a=abs(N);bool X=a.x>a.z;vec2 q=X?vec2(P.z/w.w+wq,P.y/w.y+w.z):vec2(P.x/w.x+.5,P.y/w.y+w.z),sz=X?vec2(w.w,w.y):vec2(w.x,w.y),i=floor(q),k=q-i;vec3 d=vec3(X?D.z:D.x,D.y,max(X?-D.x*sign(N.x):-D.z*sign(N.z),.05));
 float t1=h31(vec3(i,X?3.:7.)+uVar*19.),t2=h31(vec3(i,11.));lit=step(.74,t1);d.xy+=vec2(1e-5);vec2 at=k*sz,tw=(step(0.,d.xy)*sz-at)/d.xy;float dp=2.6/d.z,t=min(dp,min(tw.x,tw.y));vec3 h=vec3((at+d.xy*t)/sz,d.z*t);
 vec3 duv=mix(vec3(.5,.43,.34),vec3(.36,.42,.45),t2),c=t==dp?duv*(h.x>.25&&h.x<.7&&h.y>.35&&h.y<.75?.55:1.):t==tw.x?duv*.8:(d.y>0.?vec3(.7):vec3(.24,.14,.08));
 c*=mix(.16*exp(-h.z*.55)+.035,.62,lit*.75);float kn=(.13+.1*h31(vec3(i,5.)))*step(.3,t2),e=min(k.x,1.-k.x);if(e<kn)c=mix(vec3(.72,.68,.6),vec3(.5,.3,.25),step(.75,t2))*(.2+.05*sin(k.x*95.))*(1.+lit);return c;}
vec3 yuzey(int m,vec3 c,vec3 p,vec3 N,vec3 dx,vec3 dy,vec3 P,vec3 NO,vec3 D){
 vec4 T=uMt[2*m],U=uMt[2*m+1];sM=U.y;sCoat=U.z;sWrap=U.w;sG=vec3(0.);sAo=1.;sGlow=0.;sF0=.04;
 if(m==2||m==22||m==16||m==35){ // camlar
  sR=.04;sCoat=0.;float hi=max(c.r,max(c.g,c.b)),sat=hi-min(c.r,min(c.g,c.b));
  if(m==2&&(hi>.45||sat>.2)){sR=.12;sCoat=.8;return canli(c)*.85;}
  // Gok rengi cam: yukari dogru acilan ton, capraz iki isilti seridi
  float eg=P.x+P.z+P.y*.75,isil=smoothstep(.0,.05,abs(fract(eg*.42)-.5)-.36)*.6+smoothstep(.0,.04,abs(fract(eg*.42+.23)-.5)-.45);vec3 gc=mix(vec3(.035,.13,.23),vec3(.17,.47,.66),clamp(.5+D.y*.9+.25*vn(P*.6),0.,1.));gc+=vec3(.2,.27,.3)*isil*(1.-smoothstep(.1,.3,gPx));
  if(m==16){float l;c=oda(P,NO,D,uWin,uWinQ,l);sGlow=.85+1.5*l;sF0=.1;return mix(gc*.75,c*vec3(1.35,.95,.5)*1.5,.18+.65*l);}
  if(m==35){float l;vec2 q=vec2(abs(NO.x)>abs(NO.z)?P.z/uWin.w+uWinQ:P.x/uWin.x+.5,P.y/uWin.y+uWin.z),k=fract(q);float w=.03+gPx*.6;vec3 r=oda(P,NO,D,uWin,uWinQ,l);float gl=smoothstep(.035-w*.3,.035+w*.3,min(k.x,1.-k.x))*smoothstep(.1,.1+w*.4,k.y)*smoothstep(1.,.985-w*.2,k.y);
   c=mix(mix(vec3(.3,.33,.38),canli(c)*.6,.5),mix(gc*.8,r*vec3(1.35,1.,.62)*1.3,.15+.5*l),gl);sGlow=(.7+1.5*l)*gl;sF0=mix(.05,.3,gl);sR=mix(.4,.05,gl);return c;}
  sF0=.1;sGlow=.45;if(m==22)return gc*vec3(.42,.36,.4);
  // Iceride yanan lamba: bazi pencerelerde camin arkasindan sizan sicak, kenari eriyen isik
  vec2 lz=vec2(abs(NO.x)>abs(NO.z)?P.z:P.x,P.y)/vec2(2.4,2.9),li=floor(lz);float lb=step(.66,h31(vec3(li,floor(dot(NO,vec3(3.,0.,5.))+.5))+uVar*19.))*smoothstep(1.25,.1,length((lz-li-vec2(.5,.48))*vec2(2.4,2.9)));sGlow+=1.7*lb;return mix(gc*.8,vec3(1.,.6,.2),lb*.8);}
 c=canli(c);if(m==8||m==42){sR=.3;sGlow=m==8?2.2:3.;sCoat=.3;return c;}
 // Hus: acik renkli kabuk beyaz ve puruzsuz, ustunde koyu yatay cizgiler
 bool hus=m==37&&c.g>.3;if(hus){T.x=${f(KN.duz)};c=mix(vec3(dot(c,vec3(.3,.6,.1))),vec3(.93,.9,.85),.8);}
 #ifdef UZAK
 if(gPx*T.y>1.2){sR=U.x>0.?U.x:.8;sAo=.85;}else
 #endif
 {dok(T.x,vec2(T.y),p,N,dx,dy);vec3 q=kA.rgb*2.;q*=q;sR=U.x>0.?clamp(U.x+(kB.z-.55)*.45,.05,1.):kB.z;sG*=T.w;sAo=mix(1.,kB.w,.8*T.w);
  if(m==13||m==28||m==36||m==25)c=mix(m==25?vec3(.42,.4,.37):vec3(.4,.37,.33),c*mix(vec3(1.),q,T.z),smoothstep(.25,.75,kB.w));
  else{float g=T.z;if(m==4){float ham=smoothstep(1.12,1.4,c.r/max(c.g,.01))*smoothstep(1.15,1.6,c.g/max(c.b,.01));g=mix(.28,1.,ham);sG*=mix(.35,.8,ham);sR=mix(.42,sR,ham);}c*=mix(vec3(1.),q,g);}}
 if(hus){float z=vn(vec3(p.x*5.,p.y*17.,p.z*5.)),k=smoothstep(.69,.74,z)+.45*smoothstep(.74,.8,vn(vec3(p.x*13.,p.y*48.,p.z*13.)));c=mix(c,vec3(.075,.06,.065),min(k,1.)*.88);c*=.93+.12*vn(p*2.3);sG*=.4;sAo=1.;}
 if(m==17||m==34){vec3 a=abs(NO);
  if(m==17){vec2 q=(a.y>.6?P.xz:a.x>a.z?P.zy:P.xy)/.52,k=clamp((abs(fract(q)-.5)-.25)/(gPx/.52+1e-4)+.5,0.,1.);c=mix(vec3(.86,.8,.7),c,(k.x+k.y)*.5);}
  else c=mix(vec3(.84,.8,.72),c,clamp((abs(fract((a.x>a.z?P.z:P.x)/.44)-.5)-.25)/(gPx/.44+1e-4)+.5,0.,1.));}
 else if(m==6)sSss=vec3(.5,.8,.12);else if(m==30)sSss=vec3(.25,.4,.6);
 return c;}
`;
// Kesit: nemli, gozenekli kek; arada kalin krema ve parlak recel. Gozenek boyu oyuncuyla birlikte buyur, boylece her olcekte pasta gibi durur
export const KESIT = `
uniform vec3 uSponge,uCream,uJam;
vec3 vn3(vec3 p){return vec3(vn(p),vn(p+9.),vn(p+21.))-.5;}
void ufak(vec3 L,vec3 N){float o=log2(max(uS,1.)),a=floor(o),r=o-a,k=2.4/exp2(a);r=r<.04?0.:r>.96?1.:r;if(uKal==0)r=floor(r+.5);vec4 A=vec4(0.),B=A;vec3 G=vec3(0.);for(int i=0;i<uUc-1;i++){float w=i==0?1.-r:r;if(w<=0.)continue;dok(${f(KN.kirinti)},vec2(i==0?k:k*.5),L+.37*float(i),N,dX,dY);A+=kA*w;B+=kB*w;G+=sG*w;}kA=A;kB=B;sG=G;}
vec3 kek(vec3 L,vec3 N,vec3 sponge,vec3 cream,vec3 jam,float layer){
 ufak(L,N);float h=kA.a,big=vn(L*2.6/layer),w=(vn(L*1.3/layer)-.5)*.15+(vn(L*9./layer)-.5)*.03+(h-.6)*.012,y=fract(L.y/layer+w),px=gPx/layer+.002;
 // Sunger: sicak ve doygun, gozeneklerin dibi koyu bal rengi; seyrek meyve/cikolata parcalari
 vec3 q=kA.rgb*2.;q*=q;float yk=abs(y-.155)-.155,ck=1.-clamp(yk/(px*1.4)+.5,0.,1.),m=max(sponge.r,max(sponge.g,sponge.b));vec3 sp=max(mix(vec3(dot(sponge,vec3(.3,.6,.1))),sponge,mix(1.02,.8,smoothstep(.2,.55,m))),0.)*mix(1.8,1.22,smoothstep(0.,.55,m))+vec3(.012,.006,.004);
 vec3 c=sp*q*(.9+.24*big);c=mix(c,c*sp/max(m,.05)*.9,.4*(1.-h));
 float d=max(yk,0.);c*=mix(vec3(1.),vec3(.74,.56,.4),.55*exp(-d*d*2200.));c*=mix(vec3(1.),vec3(.88,.78,.7),exp(-abs(y-.94)*20.));
 sR=mix(.55,.88,h);sAo=mix(.5,1.,kB.w);sWrap=.36;sSss=mix(vec3(1.),sp/max(m,.01),.6)*vec3(1.,.55,.3);sG*=.95;sM=0.;sCoat=0.;
 {float pr=smoothstep(.8,.83,vn(L*19./layer+31.));c=mix(c,jam*1.1,pr*.8);sR=mix(sR,.3,pr);sG*=1.-.6*pr;}
 if(ck>0.){ // kremanin ortasinda kalin, parlak recel; alttan kremanin icine akar
  float t=(y-.155)/.155,ak=vn(vec3(L.x,floor(L.y/layer+w)*3.,L.z)*7./layer);ak*=ak*ak;vec3 g=vec3(0.,t*abs(t)*1.15,0.)+vn3(L*6./layer)*.55+sG*.06,cr=cream*(1.01+.05*big),ss=vec3(.6,.42,.3);
  float rr=.26,co=.34,ao=mix(1.,.74,smoothstep(.75,1.,abs(t))),e=y-.17+(vn(L*5./layer+2.)-.5)*.03,yr=e<0.?.04+.15*ak:.04,u=e/yr,j=clamp((yr-abs(e))/px+.5,0.,1.);cr*=mix(vec3(1.),vec3(.96,.86,.8),exp(-max(abs(e)-yr,0.)*70.)*(1.-j));
  if(j>0.){float se=smoothstep(.64,.7,vn(L*52./layer));vec3 jc=mix(jam*(.62+.7*vn(L*20./layer)),jam*1.8+.025,.55*(1.-u*u));jc=mix(jc,mix(jam*.3,vec3(.95,.7,.3)*.6,.4),se*.45);cr=mix(cr,jc,j);g=mix(g,vec3(0.,u*1.,0.)+vn3(L*22./layer)*.8,j);rr=mix(rr,.08,j);co=mix(co,1.,j);ss=mix(ss,jam*2.,j);ao=mix(ao,1.,j);}
  c=mix(c,cr,ck);sG=mix(sG,g,ck);sR=mix(sR,rr,ck);sCoat=mix(sCoat,co,ck);sWrap=mix(sWrap,.5,ck);sSss=mix(sSss,ss,ck);sAo=mix(sAo,ao,ck);}
 return c;}
// Iki yuzey halini karistirir: once sakla(), sonra yenisini hesapla, sonra kat(oran)
float tR,tA_,tW,tC,tM,tL,tF;vec3 tG,tS;void sakla(){tR=sR;tA_=sAo;tW=sWrap;tC=sCoat;tM=sM;tL=sGlow;tG=sG;tS=sSss;tF=sF0;}
void kat(float k){sR=mix(tR,sR,k);sAo=mix(tA_,sAo,k);sWrap=mix(tW,sWrap,k);sCoat=mix(tC,sCoat,k);sM=mix(tM,sM,k);sGlow=mix(tL,sGlow,k);sG=mix(tG,sG,k);sSss=mix(tS,sSss,k);sF0=mix(tF,sF0,k);}
`;

const kod = new Map();
// Kalite bir degisken: seviye degisince hicbir sey yeniden derlenmez
export function malzemeKalitesi(q) { isik.uKal.value = { dusuk: 0, orta: 1, yuksek: 2 }[q]; }
export const VERT = 'attribute float dep,ao;varying vec2 vDA;varying vec3 vL;varying mat3 vM;\n';
// Ortak govde. head: ek islevler; body: c (renk) ile s* degiskenlerini doldurur; vert: kose golgelendiriciye ek
export function build(key, uniforms, head, body, opts = {}, vert = '', vhead = VERT) {
  const m = new THREE.MeshStandardMaterial(opts);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, tablo, uniforms); const k = key; if (!kod.has(k)) kod.set(k, [KOSE + vhead + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
 vL=position;vM=mat3(modelViewMatrix);${vhead === VERT ? 'vDA=vec2(dep,ao);' : ''}
 #ifdef USE_INSTANCING
 vM=vM*mat3(instanceMatrix);
 #endif
 #ifdef USE_BATCHING
 vM=vM*mat3(batchingMatrix);
 #endif
 ${vert}`), `${PARCA}${BAS}${head}
void main(){solma();dX=dFdx(vL);dY=dFdy(vL);gPx=max(length(dX),length(dY));vec3 G=normalize(vNormal),V=normalize(vViewPosition),N=normalize(G*vM),c=vec3(1.);float vao=vDA.y;
${body}
 vec3 n=normalize(normalize(vM*N)+vM*sG/max(length(vM[0]),1e-6));gl_FragColor=vec4(temiz(pus(isikla(c,n,G,V,vao),V)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`]); [s.vertexShader, s.fragmentShader] = kod.get(k);
  };
  m.customProgramCacheKey = () => key; return m;
}
export const flavorU = i => { const [, a, b, c] = FLAVORS[i] || FLAVORS[0]; return { uSponge: { value: new THREE.Color(a) }, uCream: { value: new THREE.Color(b) }, uJam: { value: new THREE.Color(c) } }; };
