// Parca listesinden boya: her tur icin iki kucuk doku (parca olculeri + hangi kutuda hangi parcalar var).
// Golgelendirici butun turlerde AYNI kalir (tek derleme) ve piksel basina yalniz 1-4 parca hesaplanir.
import * as THREE from 'three';
import { hesap } from './boyahesap.js';
import { agMi, modelYukle } from '../shared/model.js';

const cache = new Map(), hazir = new Map(), { min } = Math;
// Tablolar sayfa acilirken ayri is parcaciginda hesaplanir (tur basina 10-80 ms): oyun sirasinda takilma olmasin
let isci = null; const istenen = new Set();
export const boyaHazir = id => cache.has(id) || hazir.has(id) || !istenen.has(id);
export function boyaIste(ids) {
  const l = ids.filter(id => !cache.has(id) && !istenen.has(id)); if (!l.length) return; for (const id of l) istenen.add(id);
  if (!isci) { isci = new Worker(new URL('./boyaci.js', import.meta.url), { type: 'module' }); isci.onmessage = ({ data: [id, t] }) => { if (t) hazir.set(id, t); else istenen.delete(id); }; isci.onerror = () => istenen.clear(); } isci.postMessage(l);
}
// Bir turun boya tablosu. Donen nesne dogrudan golgelendirici degiskenleridir
export function boyaTablosu(id, type) {
  if (cache.has(id)) return cache.get(id); let H = hazir.get(id); hazir.delete(id);
  if (!H && agMi(type)) { const u = kur(BOS, type); cache.set(id, u); modelYukle(type).then(() => { const v = kur(hesap(id, type), type); for (const k in v) u[k].value = v[k].value; }).catch(e => console.error('model', id, e)); return u; } // model inene dek duz renk
  const u = kur(H || hesap(id, type), type); cache.set(id, u); return u;
}
const BOS = { tex: new Uint16Array(512), P: Float32Array.from({ length: 32 }, (_, i) => i > 19 && i < 23 ? .8 : 0), lo: [0, 0, 0], N: [1, 1, 1], h: 1, cells: 1, line: 0, k: 0 };
function kur({ tex, P, lo, N, h, cells, line, k, sat = 0 }, type) {
  const T = new THREE.DataTexture(tex, 512, tex.length / 512, THREE.RedIntegerFormat, THREE.UnsignedShortType); T.internalFormat = 'R16UI'; T.unpackAlignment = 2; T.needsUpdate = true; const Q = new THREE.DataTexture(P, 8, P.length / 32, THREE.RGBAFormat, THREE.FloatType); Q.needsUpdate = true;
  const u = { uCel: { value: T }, uPar: { value: Q }, uLo: { value: new THREE.Vector4(...lo, 1 / h) }, uDim: { value: new THREE.Vector4(...N, cells) }, uLine: { value: new THREE.Vector4(line, min(type.ink ?? .5, .5), k, sat) }, uWin: { value: new THREE.Vector4(...(type.win || [2.6, 2.6, -.25, 3])) }, uWinQ: { value: (type.win || [])[4] || 0 } };
  return u;
}

export const BOYA = `
uniform highp usampler2D uCel;uniform highp sampler2D uPar;uniform vec4 uLo,uDim,uLine,uWin;uniform float uWinQ;uniform vec3 uVar,uSkin;
vec4 tx(int i,int k){return texelFetch(uPar,ivec2(k,i),0);}
// Noktayi parcanin kendi eksenlerine tasir
vec3 yerel(int i,int f,vec3 p,vec3 a){
 if((f&1)>0)p.x=abs(p.x);if((f&2)>0)p.z=abs(p.z);p-=a;
 if((f&4)>0){vec4 r=tx(i,2);if(r.x<.5)p.yz=vec2(r.y*p.y+r.z*p.z,r.y*p.z-r.z*p.y);else if(r.x<1.5)p.xz=vec2(r.y*p.x-r.z*p.z,r.z*p.x+r.y*p.z);else p.xy=vec2(r.y*p.x+r.z*p.y,r.y*p.y-r.z*p.x);}
 if((f&8)>0){vec3 r=tx(i,3).xyz,l=tx(i,4).xyz,k=max(abs(r),1e-6)*sign(r+1e-9);p-=r*clamp(floor(p/k+.5),-l,l);}
 if((f&16)>0)p=p.yxz;else if((f&32)>0)p=p.xzy;return p;}
float kut(vec3 a){return length(max(a,0.))+min(max(a.x,max(a.y,a.z)),0.);}
float uzak(int i,int f,vec3 p){
 vec4 s=tx(i,1);int t=f>>12;float r=s.w;
 if(t==2)return kut(abs(p)-s.xyz+r)-r;
 if(t==0)return length(p)-s.x;
 if(t==1){float a=length(p/s.xyz),e=length(p/(s.xyz*s.xyz));return a*(a-1.)/max(e,1e-6);}
 if(t==3){vec2 a=vec2(length(p.xz),abs(p.y))-s.xy+r;return length(max(a,0.))+min(max(a.x,a.y),0.)-r;}
 if(t==4){float k=(s.x-s.y)/(2.*s.z);return max((length(p.xz)-(s.x+s.y)*.5+k*p.y)/sqrt(1.+k*k),abs(p.y)-s.z);}
 if(t==5)return max(max(abs(p.z)-s.z,p.y),(abs(p.x)*s.y-(p.y+s.y)*s.x)/length(s.xy));
 if(t==6)return max(max(abs(p.x)-s.x,-p.y),(abs(p.z)*s.y+p.y*s.z-s.y*s.z)/length(s.yz));
 if(t==7)return length(vec2(length(p.xz)-s.x,p.y))-s.y;
 vec4 q=tx(i,6);
 if(t==8){float k=clamp(dot(p,q.xyz)/dot(q.xyz,q.xyz),0.,1.);return length(p-q.xyz*k)-mix(s.x,s.y,k);}
 if(t==9){float u=2.*s.y,k=p.y/u+.5,a=(abs(q.x-s.x)+abs(q.z))/u,b=(q.y-s.z)/u;return kut(vec3((abs(p.x-q.z*k)-mix(s.x,q.x,k))/sqrt(1.+a*a),abs(p.y)-s.y,(abs(p.z)-mix(s.z,q.y,k))/sqrt(1.+b*b))+r)-r;}
 vec4 b=tx(i,7);vec3 o=abs(p)-vec3(b.xy,s.x);float d=1e9,w=1.;if((f&512)>0){float u=max(o.x,max(o.y,o.z));if(u>.1)return u;}
 int n=int(b.z),e=int(b.w);vec4 h=texelFetch(uPar,ivec2(n&7,e+(n>>3)),0);p.z+=h.w*p.x*p.x;float z2=p.z*p.z,U=p.x-h.y;U*=U;p.y+=q.y*z2;p.x*=1.+q.z*z2;
 for(int j=0;j<n;j++){vec4 g=texelFetch(uPar,ivec2(j&7,e+(j>>3)),0);vec2 a=p.xy-g.xy,c=a-g.zw*clamp(dot(a,g.zw)/dot(g.zw,g.zw),0.,1.);d=min(d,dot(c,c));bvec3 k=bvec3(a.y>=0.,a.y<g.w,g.z*a.y>g.w*a.x);if(all(k)||!any(k))w=-w;}
 float V=p.y-s.z;vec2 c=vec2(w*sqrt(d),(abs(p.z)-s.x+s.y*max(0.,p.y-s.z)+q.x*U*U+h.z*U+h.x*V*V)/sqrt(1.+s.y*s.y)+r);return length(max(c,0.))+min(max(c.x,c.y),0.)-r;}
vec3 renk(int i,int f,out float m){vec4 c=tx(i,5);m=c.w;return (f&1024)>0?uVar:(f&2048)>0?uSkin:c.rgb;}
float cizgi=0.; // parcalar arasi ince temas golgesi
vec3 yP;vec4 yF; // kazanan parcanin yerel noktasi; (sira, bayrak, damar ekseni, -)
vec3 yN=vec3(0.,1.,0.); // yuzeyin normali (parcaAg icin; cagiran yazar)
// Blender modeli: nokta, normali boyunca disaridan bakilinca gorulen ucgenin parcasindan boyanir (hesap: boyahesap.js hesapAg). 1 orta + 4 piksel ici + 4 cizgi ornegi
vec3 parcaAg(vec3 p,out float mt){
 ivec3 N=ivec3(uDim.xyz),c=clamp(ivec3((p-uLo.xyz)*uLo.w),ivec3(0),N-1);int i0=c.x+N.x*(c.y+N.y*c.z),v=int(texelFetch(uCel,ivec2(i0&511,i0>>9),0).r),win=0;yP=p;cizgi=0.;
 if(v>=61440)win=65535-v;
 else if(v>0){
  int T0=int(uLine.w)*8,at=int(-uDim.w)+v*4,n=int(texelFetch(uCel,ivec2(at&511,at>>9),0).r),id[9];float R=uLine.z,r1=vDA.x>.002&&vDA.x<.01?.004:R*.7,px=gPx*.45,w=max(uLine.x,1e-4),S[9];vec2 O[9];
  O[0]=vec2(0.);for(int k=0;k<4;k++){vec2 d=k==0?vec2(.92,.38):k==1?vec2(-.38,.92):k==2?vec2(-.92,-.38):vec2(.38,-.92);O[k+1]=d*px;O[k+5]=d.yx*(w+px);}for(int k=0;k<9;k++){S[k]=-1e9;id[k]=-1;}
  vec3 U=normalize(abs(yN.y)<.9?vec3(yN.z,0.,-yN.x):vec3(0.,-yN.z,yN.y)),V=cross(yN,U);
  for(int e=1;e<=n;e++){
   int t=T0+3*int(texelFetch(uCel,ivec2((at+e)&511,(at+e)>>9),0).r);vec4 a=texelFetch(uPar,ivec2(t&7,t>>3),0);vec3 b=texelFetch(uPar,ivec2((t+1)&7,(t+1)>>3),0).xyz,d=texelFetch(uPar,ivec2((t+2)&7,(t+2)>>3),0).xyz,g=cross(b,d);
   float D=dot(g,yN);if(D<=length(g)*1e-3)continue;vec3 A=cross(d,yN)/D,B=cross(yN,b)/D,s=p-a.xyz;g/=-D;vec3 q=vec3(dot(s,A),dot(s,B),dot(s,g)),qx=vec3(dot(U,A),dot(U,B),dot(U,g)),qy=vec3(dot(V,A),dot(V,B),dot(V,g));
   for(int k=0;k<9;k++){vec3 h=q+qx*O[k].x+qy*O[k].y;if(h.x<-1e-3||h.y<-1e-3||h.x+h.y>1.002||abs(h.z)>R*1.25)continue;float z=h.z<=r1?h.z:-10.-h.z;if(z>S[k]){S[k]=z;id[k]=int(a.w);}}
  }
  if(id[0]<0)for(int k=1;k<9;k++)if(id[k]>=0){id[0]=id[k];break;}
  if(id[0]<0){int t=T0+3*int(texelFetch(uCel,ivec2((at+1)&511,(at+1)>>9),0).r);id[0]=int(texelFetch(uPar,ivec2(t&7,t>>3),0).w);}
  win=id[0];float x=0.;vec3 top=vec3(0.);float m2;for(int k=1;k<5;k++){int i=id[k]<0?win:id[k];top+=renk(i,int(tx(i,0).w),m2);if(id[k+4]>=0&&id[k+4]!=win)x+=.25;}
  int f=int(tx(win,0).w);renk(win,f,mt);yF=vec4(float(win),float(f),tx(win,2).w,0.);cizgi=uLine.x>0.?min(1.,x*1.6)*clamp(w/(gPx*1.2),0.,1.)*uLine.y:0.;return top*.25;
 }
 int f=int(tx(win,0).w);yF=vec4(float(win),float(f),tx(win,2).w,0.);return renk(win,f,mt);}
// Rengi dondurur; mt: malzeme
vec3 parca(vec3 p,out float mt){
 if(uDim.w<0.)return parcaAg(p,mt);
 ivec3 N=ivec3(uDim.xyz),c=clamp(ivec3((p-uLo.xyz)*uLo.w),ivec3(0),N-1);int i0=c.x+N.x*(c.y+N.y*c.z);uint v=texelFetch(uCel,ivec2(i0&511,i0>>9),0).r;
 mt=0.;yP=p;yF=vec4(0.);if(v==0u)return renk(0,int(tx(0,0).w),mt);
 int at=int(uDim.w)+int(v),nn=int(texelFetch(uCel,ivec2(at&511,at>>9),0).r),ns=nn&255,nd=nn>>8;float d=1e9,d2=1e9,g=1e9;bool oyuk=false;int win=-1,run=-1,wf=0,rf=0;vec3 wp=p;
 for(int k=0;k<ns;k++){at++;int i=int(texelFetch(uCel,ivec2(at&511,at>>9),0).r);vec4 a=tx(i,0);int f=int(a.w);vec3 q=yerel(i,f,p,a.xyz);float e=uzak(i,f,q);
  if((f&64)>0){if(-e>d){d=-e;oyuk=true;}}else if(e<d){oyuk=false;if((f&128)>0){d2=d;run=win;rf=wf;}d=e;win=i;wf=f;wp=q;}else if((f&128)>0&&e<d2){d2=e;run=i;rf=f;}}
 if(win<0){win=0;wf=int(tx(0,0).w);}
 vec3 col=renk(win,wf,mt);float px=gPx*.75;if(run>=0){float w=clamp(.5+(d2-d)/(2.*px),0.,1.);if(w<1.){float m2;col=mix(renk(run,rf,m2),col,w);}}
 for(int k=0;k<nd;k++){at++;int i=int(texelFetch(uCel,ivec2(at&511,at>>9),0).r);vec4 a=tx(i,0);int f=int(a.w);vec3 q=yerel(i,f,p,a.xyz);float e=uzak(i,f,q);
  if((f&256)>0){g=min(g,max(e,0.));continue;}g=min(g,abs(e)+uLine.x*.35);if(e<px){float m2;vec3 c2=renk(i,f,m2);if(m2==2.&&d<-.012&&!oyuk)continue; // duvarin icinden gecen cam levhasi, isirik kenarinda disari sizmasin
   col=mix(col,c2,clamp(.5-e/(2.*px),0.,1.));if(e<0.){mt=m2;win=i;wf=f;wp=q;}}}
 yP=wp;yF=vec4(float(win),float(wf),tx(win,2).w,0.);
 float w=max(uLine.x,1e-4),fd=clamp(w/(gPx*1.2),0.,1.);cizgi=uLine.x>0.?max(1.-smoothstep(w*.3,w,g),.8*(1.-smoothstep(0.,w*1.3,d2-max(d,0.))))*fd*uLine.y:0.;
 return col;}
// Yon vektorlerini parcanin eksenlerine ve geri tasir (kaplama desenleri parcayla birlikte doner)
vec3 yonIn(vec3 v,vec3 p){int i=int(yF.x),f=int(yF.y);if((f&1)>0&&p.x<0.)v.x=-v.x;if((f&2)>0&&p.z<0.)v.z=-v.z;
 if((f&4)>0){vec4 r=tx(i,2);if(r.x<.5)v.yz=vec2(r.y*v.y+r.z*v.z,r.y*v.z-r.z*v.y);else if(r.x<1.5)v.xz=vec2(r.y*v.x-r.z*v.z,r.z*v.x+r.y*v.z);else v.xy=vec2(r.y*v.x+r.z*v.y,r.y*v.y-r.z*v.x);}
 if((f&16)>0)v=v.yxz;else if((f&32)>0)v=v.xzy;return v;}
vec3 yonOut(vec3 v,vec3 p){int i=int(yF.x),f=int(yF.y);if((f&16)>0)v=v.yxz;else if((f&32)>0)v=v.xzy;
 if((f&4)>0){vec4 r=tx(i,2);if(r.x<.5)v.yz=vec2(r.y*v.y-r.z*v.z,r.y*v.z+r.z*v.y);else if(r.x<1.5)v.xz=vec2(r.y*v.x+r.z*v.z,r.y*v.z-r.z*v.x);else v.xy=vec2(r.y*v.x-r.z*v.y,r.y*v.y+r.z*v.x);}
 if((f&1)>0&&p.x<0.)v.x=-v.x;if((f&2)>0&&p.z<0.)v.z=-v.z;return v;}
`;
