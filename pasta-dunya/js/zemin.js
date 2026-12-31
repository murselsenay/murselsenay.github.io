// Zemin malzemesi: yuzey numaralari (Plan.yuzey) ve en yakin yollar kucuk arama dokularina yazilir; harita ne kadar buyurse buyusun
// piksel basina is ayni kalir. Yol cizgileri, bordur ve gecitler hesapla, dokular doku dizisinden gelir.
import * as THREE from 'three';
import { FLAVORS } from '../shared/rules.js';
import { BANDS } from '../shared/world.js';
import { build, KESIT, f, col } from './temel.js';
import { KN } from './doku.js';

const { min, max, abs, ceil, floor, sqrt } = Math, YOK = 65535;
const tex = (data, w, h, format, type, internal, lin) => { const t = new THREE.DataTexture(data, w, h, format, type); if (internal) t.internalFormat = internal; t.minFilter = t.magFilter = lin ? THREE.LinearFilter : THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };

// Arama dokulari: yol[3]+ev (2 m), yuzey (1 m), gole uzaklik (2 m, yumusak okunur)
export function aramalar(world, H = []) {
  const P = world.plan, half = ceil(world.half), W = half, N = 2 * half, yol = new Uint16Array(W * W * 4).fill(YOK), D = new Float32Array(W * W * 3).fill(1e9), yuz = new Uint8Array(N * N), gol = new Float32Array((W + 1) * (W + 1));
  P.roads.forEach(([a, b, c, e, w, tip], n) => { if (tip === 2) return; // yalniz yolun cevresindeki kareler. Toprak yol (harita 6) asfalt degil: yuzey numarasindan (7) boyanir
    const dx = c - a, dz = e - b, l2 = dx * dx + dz * dz || 1e-9, R = w + 8, lo = v => max(0, floor((v - R + half) / 2)), hi = v => min(W - 1, floor((v + R + half) / 2)), i1 = hi(max(a, c));
    for (let k = lo(min(b, e)); k <= hi(max(b, e)); k++) for (let i = lo(min(a, c)); i <= i1; i++) {
      const x = i * 2 + 1 - half - a, z = k * 2 + 1 - half - b, t = max(0, min(1, (x * dx + z * dz) / l2)), u = x - t * dx, v = z - t * dz, d = sqrt(u * u + v * v) - w; if (d > 8) continue; const o = (i + W * k) * 3, q = (i + W * k) * 4;
      let s = 3; while (s > 0 && d < D[o + s - 1]) s--; if (s === 3) continue; for (let j = 2; j > s; j--) { D[o + j] = D[o + j - 1]; yol[q + j] = yol[q + j - 1]; } D[o + s] = d; yol[q + s] = n;
    }
  });
  H.forEach(([a, b, c, s], n) => { const g = v => max(0, min(W - 1, floor((v + half) / 2))); for (let k = g(b - 13); k <= g(b + 13); k++) for (let i = g(a - 13); i <= g(a + 13); i++) { const X = i * 2 + 1 - half - a, Z = k * 2 + 1 - half - b, p = abs(c * X - s * Z), q = s * X + c * Z; if (min(max(p - .85, abs(q - 8) - 3.2), max(p - 5, abs(q - 4.7) - 1)) < 2) yol[(i + W * k) * 4 + 3] = n; } });
  // Yuzey: 2 m'de bir sorulur, yalniz sinirlarda 1 m'ye inilir
  const at = (i, k) => P.yuzey(i + .5 - half, k + .5 - half); for (let k = 0; k < N; k += 2) for (let i = 0; i < N; i += 2) yuz[i + N * k] = at(i, k);
  for (let k = 0; k < N; k += 2) for (let i = 0; i < N; i += 2) {
    const o = i + N * k, a = yuz[o], r = i + 2 < N ? yuz[o + 2] : a, d = k + 2 < N ? yuz[o + 2 * N] : a, e = i + 2 < N && k + 2 < N ? yuz[o + 2 + 2 * N] : a; if (a === r && a === d && a === e) yuz[o + 1] = yuz[o + N] = yuz[o + N + 1] = a; else { yuz[o + 1] = at(i + 1, k); yuz[o + N] = at(i, k + 1); yuz[o + N + 1] = at(i + 1, k + 1); }
  }
  for (let k = 0; k <= W; k++) for (let i = 0; i <= W; i++) gol[i + (W + 1) * k] = max(-60, min(60, P.lakeDist(i * 2 - half, k * 2 - half)));
  return { half, W, N, yol: tex(yol, W, W, THREE.RGBAIntegerFormat, THREE.UnsignedShortType, 'RGBA16UI'), yuz: tex(yuz, N, N, THREE.RedIntegerFormat, THREE.UnsignedByteType, 'R8UI'), gol: tex(gol, W + 1, W + 1, THREE.RedFormat, THREE.FloatType, 'R32F', true) };
}

// Cim tonlari: koyu, acik, kuru leke. cim.js yapraklari ayni sayilari kullanir
export const CIM = [[.075, .2, .028], [.2, .345, .048], [.4, .39, .075]], cimRenk = i => `vec3(${CIM[i].map(f).join(',')})`;
const L_ = k => f(KN[k]);
// Yuzey tablosu: 0-12 Plan.yuzey, 13 bordur, 14 bahce yolu, 15 cicek tarhi, 16 anizli tarla, 17 kara kaya, 18 lav, 19 renkli karo (lunapark). [katman, tekrar/m, koyu renk, acik renk, puruz (0: dokudan), egim, ton oynamasi, alt isik, sarma]
const Z = [
  ['cim', .67, CIM[0], CIM[1], .9, .7, 0, [.45, .7, .06], .25], ['asfalt', .667, [.112, .112, .128], [.126, .126, .142], 0, 1, .16], ['kaldirim', .6667, [.6, .525, .435], [.6, .525, .435], 0, 1, .1], ['toprak', .67, [.27, .135, .06], [.32, .17, .08], .92, 1, 0],
  ['kum', .52, [.74, .53, .26], [.82, .63, .35], 0, 1, .07, , .15], ['kar', .38, [.8, .87, .97], [.86, .91, .98], .6, 1, 0, [.2, .36, .6], .4], ['kaya', .17, [.52, .185, .075], [.64, .27, .11], 0, 1, .1], ['toprak', .67, [.36, .2, .095], [.5, .31, .155], 0, .6, 0], ['cim', .67, CIM[0], CIM[0], .9, 1, 0],
  ['cim', 1.15, [.06, .235, .03], [.1, .3, .036], .9, .7, .08, [.45, .7, .06], .25], ['cakil', .9, [.36, .33, .33], [.36, .33, .33], 0, 1, .12], ['beton', .42, [.47, .44, .42], [.47, .44, .42], 0, 1, .12], ['orman', .62, [.25, .145, .06], [.36, .225, .09], .9, 1, .1],
  ['beton', .6, [.6, .55, .48], [.6, .55, .48], .8, 1, 0], ['kilittas', .62, [.58, .43, .33], [.58, .43, .33], 0, 1, .12], ['mulc', .77, [.32, .15, .075], [.32, .15, .075], .95, 1, 0], ['saman', 1.1, [.64, .42, .12], [.7, .48, .15], .92, 1, 0],
  ['kaya', .21, [.085, .05, .042], [.17, .1, .08], .85, 1, .14], ['kaya', .3, [.1, .03, .012], [.95, .32, .05], .4, .5, 0], ['beton', .5, [.6, .55, .48], [.6, .55, .48], .55, .6, .05]
].flatMap(([k, t, a, b, p, e, o, s = [0, 0, 0], w = 0]) => [new THREE.Vector4(...a, KN[k]), new THREE.Vector4(...b, t), new THREE.Vector4(p, e, o, 0), new THREE.Vector4(...s, w)]);
const ZEMIN = `
uniform highp usampler2D uMap,uYuz;uniform highp sampler2D uGol;uniform highp sampler2D uYol,uEv;uniform vec4 uAl; // uYol: yol basina 3 nokta (uclar, gecitler, yari en). uEv: ev yeri. uAl: yari en, 2 m ve 1 m kare sayisi, tepsi yaricapi
uniform float uKt;vec4 yl(int n,int k){return texelFetch(uYol,ivec2(k,n),0);}
uniform vec4 uZt[80];
// Dusmus yapraklar: kume kume
vec3 litter(vec3 L,vec3 c,float k){
 if(uKal==0)return c;
 float a=clamp(.035/(gPx*2.)-.35,0.,1.);if(a<=0.)return c;float den=smoothstep(.55,.85,vn(L*.33+31.))*k;for(int o=0;o<uUc-1;o++){vec2 q=L.xz/.2+float(o)*vec2(.5,.37),i=floor(q);vec3 r=vec3(h31(vec3(i,3.+float(o))),h31(vec3(i,9.)),h31(vec3(i,17.)));if(r.x<.006+den*.2){
 vec2 w=(fract(q)-.5-(r.yz-.5)*.45);float t=r.y*6.28;w=vec2(cos(t)*w.x-sin(t)*w.y,sin(t)*w.x+cos(t)*w.y);float e=abs(w.y)-(.13-abs(w.x)*abs(w.x)*2.2)*(.7+.5*r.z),m=(1.-smoothstep(-.02,.02,e))*a;
 vec3 l=r.z<.4?vec3(.42,.2,.045):r.z<.7?vec3(.33,.1,.03):vec3(.24,.22,.05);c*=1.-.4*(1.-smoothstep(-.02,.07,e))*a;c=mix(c,l*(.7+.6*r.y)*mix(.65,1.,smoothstep(0.,.02,abs(w.y))),m);sR=mix(sR,.55,m);sG*=1.-m;sAo=mix(sAo,1.,m);}}return c;}
// y numarali dogal yuzeyin rengi. mac/mid: buyuk ve orta olcekli gurultu
vec3 zem(int y,vec3 L,vec3 N,float mac,float mid,float rt){
 vec2 p=L.xz;sG=vec3(0.);float uz=smoothstep(.012,.06,gPx),fs=1.,k=mac*.7+mid*.3,g=1.;sCoat=0.;sM=0.;sGlow=0.;sF0=.04;int l=y;bool cim=y==0||y==9;
 if(y==3){float r=sin(p.y*3.9+.5*mid);fs=smoothstep(-.35,.6,r);if(fs+mid*.3>.62)l=16;sG.x=-cos(p.y*3.9)*.45*(1.-uz);}
 float ek=sG.x;vec4 A=uZt[l*4],B=uZt[l*4+1],C=uZt[l*4+2],S=uZt[l*4+3];
 dok(A.w,vec2(B.w),L,N,dX,dY);vec3 q=kA.rgb*2.;q*=q;sR=C.x>0.?C.x:kB.z;sG*=C.y;sAo=mix(1.,kB.w,.85);sWrap=S.w;sSss=S.rgb;
 vec3 c=mix(A.rgb,B.rgb,k);
 if(cim){c=mix(c,${cimRenk(2)},smoothstep(.56,.86,vn(L*.17+9.))*(y==9?.12:.42));if(y==9){float r=fract(p.x/9.);c*=mix(.8,1.22,smoothstep(0.,.03,r)*smoothstep(.53,.5,r));}q=mix(vec3(1.),q*1.3,mix(.9,.45,uz));sG*=1.-.6*uz;sAo=mix(sAo,.9,uz);}
 // Karo karo ton farki ve derz (kaldirim, beton, bordur)
 float e=y==2?1.5:y==11?3.:0.;if(e>0.){vec2 d=abs(fract(p/e)-.5);float j=y==11?smoothstep(.5-.004-gPx*.3,.5-.002,max(d.x,d.y))*clamp(.02/gPx,0.,1.):0.;g=mix(.86,1.1,h31(vec3(floor(p/e),3.)))*(1.-.62*j);}
 if(y==13)g=.8+.3*h31(vec3(floor(rt/1.2),1.,2.));if(y==3){g=mix(.7,1.1,fs);sG.z+=ek;sAo*=mix(.62,1.,fs);}
 if(y==12)c=mix(c,vec3(.09,.2,.03),smoothstep(.55,.72,vn(L*.5+3.))*.7);if(y==6){float b=sin(L.y*1.9+mid*1.2+mac*5.);c=mix(c,vec3(.86,.45,.2),smoothstep(.1,.45,b)*.75);c=mix(c,vec3(.42,.12,.07),smoothstep(-.55,-.8,b)*.6);};
 if(y==18){ // karamel lavi: cikolata kabuk, aralarindan parlayan akis
  float t=uTime*.1,a=vn(vec3(L.x*.42,L.y*.42+t,L.z*.42))*.62+vn(vec3(L.x*1.5,L.y*1.5+t*2.,L.z*1.5+t))*.38,h=smoothstep(.38,.56,a);sGlow=.3+2.9*h;sR=mix(.7,.3,h);sG*=1.-h;return mix(vec3(.12,.036,.014)*q,mix(vec3(.9,.2,.02),vec3(1.,.58,.13),smoothstep(.5,.78,a)),h);}
 if(y==19){vec2 k=floor(p/2.);float r=mod(k.x+k.y,2.),u=mod(k.x+2.*k.y,5.);vec2 d=abs(fract(p/2.)-.5);c=r<.5?vec3(.86,.78,.66):u<1.?vec3(.78,.3,.3):u<2.?vec3(.28,.55,.55):u<3.?vec3(.85,.56,.2):u<4.?vec3(.72,.42,.55):vec3(.42,.56,.3);g=.92+.12*h31(vec3(k,7.));c*=1.-.45*smoothstep(.5-.008-gPx*.3,.5-.003,max(d.x,d.y))*clamp(.03/gPx,0.,1.);}
 return c*q*g*mix(1.-C.z,1.+C.z,mac);}
vec3 su(vec3 L,float d){ // d: kiyidan uzaklik (eksi)
 vec2 p=L.xz;float t=uTime;vec3 a=vn3(vec3(p*1.1+t*.12,t*.35)),b=vn3(vec3(p*2.9-t*.17,t*.6+3.)),e=vn3(vec3(p*7.3,t*.9));float fd=clamp(.25/gPx,0.,1.);
 sG=vec3(a.x*.10+b.x*.075+e.x*.05*fd,0.,a.y*.10+b.y*.075+e.y*.05*fd)*mix(.35,1.,clamp(.6/gPx,0.,1.));sR=.05;sF0=.022;sAo=1.;sM=sCoat=sWrap=0.;sSss=vec3(0.);
 vec3 c=mix(vec3(.3,.62,.5),vec3(.008,.2,.29),1.-exp(d*.5));sGlow=.12;float w=smoothstep(-.32,-.06,d+a.z*.25+b.z*.1);c=mix(c,vec3(.5,.52,.5),w*.45);sR=mix(sR,.5,w*.5);return c;}
int yz1(ivec2 I){return int(texelFetch(uYuz,clamp(I,ivec2(0),ivec2(int(uAl.z)-1)),0).r);}
ivec4 yz(ivec2 I){return ivec4(yz1(I),yz1(I+ivec2(1,0)),yz1(I+ivec2(0,1)),yz1(I+1));}
vec3 ground(vec3 L,vec3 N){
 vec2 p=L.xz,gp=p+uAl.x;float rd=1e9,rd2=1e9,rt=0.,rs=0.,rw=4.,rl=0.;vec2 dir=vec2(1.,0.);vec4 zb=vec4(-99.);
 uvec4 near=texelFetch(uMap,clamp(ivec2(gp*.5),ivec2(0),ivec2(int(uAl.y)-1)),0);
 for(int i=0;i<uUc;i++){int n=int(i==0?near.x:i==1?near.y:near.z);if(n>=${YOK})break;vec4 g=yl(n,0);float ge=yl(n,2).x;vec2 v=g.zw-g.xy;float l=length(v);v/=l;vec2 q=p-g.xy;float t=dot(q,v),s=q.y*v.x-q.x*v.y,e=length(vec2(max(max(-t,t-l),0.),s))-ge;
  if(e<rd){if(abs(dot(dir,v))<.8||i==0)rd2=rd;rd=e;rt=t;rs=s;rw=ge;zb=yl(n,1);rl=l;dir=v;}else if(abs(dot(dir,v))<.8)rd2=min(rd2,e);}
 float lake=texture(uGol,(gp*.5+.5)/(uAl.y+1.)).r,mac=vn(L*.09)*.6+vn(L*.31)*.4,mid=vn(L*1.7),hi=clamp(.02/(gPx*2.)-.35,0.,1.);vec3 c;
 bool yol=rd<0.;if(!yol&&lake<0.)return su(L,lake);
 // Komsu dort kare: en agir iki yuzey, yukseklige gore ic ice gecer
 float nz=vn(L*1.9+5.)*.6+vn(L*6.1)*.4-.5;vec2 g=gp-.5+nz*.9*vec2(1.,.8),gi=floor(g),gf=g-gi;ivec2 I=ivec2(gi);vec4 w=vec4((1.-gf.x)*(1.-gf.y),gf.x*(1.-gf.y),(1.-gf.x)*gf.y,gf.x*gf.y);ivec4 k=yz(I);
 bvec4 as=equal(k,ivec4(1)),wa=equal(k,ivec4(8));if(rd<3.&&!all(as))w*=vec4(not(as));if(!all(wa))w*=vec4(not(wa));if(!yol&&all(wa))return su(L,-3.);w/=max(w.x+w.y+w.z+w.w,1e-4);
 // Her karenin turune dusen toplam agirlik; en agir iki tur
 vec4 T=w.x*vec4(equal(k,k.xxxx))+w.y*vec4(equal(k,k.yyyy))+w.z*vec4(equal(k,k.zzzz))+w.w*vec4(equal(k,k.wwww));int a=k.x,b=-1;float wm=T.x,w2=0.;
 if(T.y>wm){wm=T.y;a=k.y;}if(T.z>wm){wm=T.z;a=k.z;}if(T.w>wm){wm=T.w;a=k.w;}vec4 U=T*vec4(notEqual(k,ivec4(a)));if(U.x>w2){w2=U.x;b=k.x;}if(U.y>w2){w2=U.y;b=k.y;}if(U.z>w2){w2=U.z;b=k.z;}if(U.w>w2){w2=U.w;b=k.w;}
 // Kaldirim ve beton duz keser, dogal yuzeyler dagilir
 bool sert=a==2||b==2||a==11||b==11||a==1||b==1||a==9||b==9||a==19||b==19;if(sert&&b>=0){vec2 gg=gp-.5;gi=floor(gg);gf=gg-gi;I=ivec2(gi);w=vec4((1.-gf.x)*(1.-gf.y),gf.x*(1.-gf.y),(1.-gf.x)*gf.y,gf.x*gf.y);ivec4 q=yz(I);vec4 A_=vec4(equal(q,ivec4(a))),B_=vec4(equal(q,ivec4(b)));if(b==2)B_=1.-A_;else A_=1.-B_;float wa_=dot(w,A_),wb=dot(w,B_);wm=wa_;w2=wb;if(w2>wm){int t=a;a=b;b=t;float s=wm;wm=w2;w2=s;}}
 float t=b>=0?w2/max(wm+w2,1e-4):0.,zor=-1.;bool bord=a==2&&rd<.26;vec2 q=vec2(0.);float path=1e9,bed=1e9;
 if(yol){a=1;b=-1;}else if(bord){a=13;b=-1;}else{
  if(a==0||a==12){float dik=smoothstep(.72,.58,N.y+nz*.16);if(dik>.02){b=7;zor=dik;}}
  if(lake<2.2&&a!=2&&a!=11){float s=smoothstep(1.9,1.3,lake+nz*1.2);if(s>0.){b=4;zor=s;}}
  if(near.w<${YOK}u){vec4 h=texelFetch(uEv,ivec2(0,int(near.w)),0);q=p-h.xy;q=vec2(h.z*q.x-h.w*q.y,h.w*q.x+h.z*q.y);path=max(abs(q.x)-.85,abs(q.y-8.)-3.2);bed=length(max(abs(vec2(abs(q.x)-3.4,q.y-4.7))-vec2(1.2,.6),0.))-.55+.1*nz;if(path<0.){a=14;b=-1;}else if(bed<0.){a=15;b=-1;}}}
 if(b<0||zor<0.&&t<.06)b=-1;float ha=0.;
 for(int i=0;i<uUc-1;i++){int y=i==0?a:b;if(y<0)break;vec3 c2=zem(y,L,N,mac,mid,rt);if(i==0){c=c2;ha=kA.a;sakla();}else{float m=zor>=0.?smoothstep(.3,.7,zor+(kA.a-ha)*.2):sert?clamp((t-.5)*2./(gPx*1.5+.01)+.5,0.,1.):smoothstep(.36,.64,t+(kA.a-ha)*.22);kat(m);c=mix(c,c2,m);if(sert&&zor<0.)c*=mix(.55,1.,smoothstep(0.,.09,abs(t-.5)));}}
 if(yol){ // asfalt: iki teker izi, catlak, yag lekesi, yipranmis cizgiler
  float h=kA.a,lane=abs(abs(rs)-rw*.5),wh=smoothstep(.45,.1,abs(lane-.78));c*=mix(1.,.84,wh);c*=1.-.35*smoothstep(.62,.78,vn(L*1.3+40.))*smoothstep(.7,.0,lane);
  float yama=step(.86,h31(vec3(floor(vec2(rt/5.5,rs/rw+7.)),rw)));c*=1.-.22*yama;
  if(uKal>0){vec4 A=kA,B=kB;vec2 cs;kA=kB=vec4(0.);tap(p*.25,dX.xz*.25,dY.xz*.25,${L_('catlak')},1.,cs);vec3 cq=kA.rgb*2.;float ck=smoothstep(.5,.72,vn(L*.23+60.));c*=mix(vec3(1.),cq*cq,.65*ck);sG.xz+=cs*.22*ck;kA=A;kB=B;}
  float open=smoothstep(.2,1.,rd2),wear=smoothstep(.2,.52,vn(L*4.5)*.45+vn(L*17.)*.3+h*.35),aw=gPx*.7,dash=clamp((.25-abs(fract(rt/6.)-.5))*6./aw+.5,0.,1.)*clamp((.07-abs(rs))/aw+.5,0.,1.),ed=clamp((.055-abs(abs(rs)-rw+.36))/aw+.5,0.,1.);
  float z=0.;if(rw>10.){ // ucak pisti: esik cizgileri, uzun orta cizgi, kenar
   float u=min(rt,rl-rt);dash=clamp((.3-abs(fract(rt/24.)-.5))*24./aw+.5,0.,1.)*clamp((.3-abs(rs))/aw+.5,0.,1.)*step(24.,u);ed=clamp((.28-abs(abs(rs)-rw+.9))/aw+.5,0.,1.);open=1.;z=step(5.,u)*step(u,18.)*step(abs(rs),rw-1.9)*clamp((.3-abs(fract(rs/1.8)-.5))*1.8/aw+.5,0.,1.);
  }else if(rw>3.9){for(int i=0;i<uUc+1;i++){float a=rt-(i==0?zb.x:i==1?zb.y:i==2?zb.z:zb.w);if(a>-.3&&a<2.7&&abs(rs)<rw-.4){dash=0.;ed=0.;if(a>0.&&a<2.4)z=clamp((.27-abs(fract(rs/1.1+.5)-.5)*1.1)/aw+.5,0.,1.);}}}
  float pt=max(max(dash,ed)*open,z)*wear;c=mix(c,vec3(.9,.86,.78)*(.85+.2*h),pt*.92);sR=mix(sR,.6,pt);sG*=1.-.5*pt;
  // Rogar kapagi
  float mi=floor(rt/37.);vec2 mq=vec2(rt-(mi+.5)*37.,rs-rw*.5*sign(h31(vec3(mi,rw,2.))-.5));float ml=length(mq);if(ml<.4&&rl>40.){float k=clamp((.34-ml)/aw+.5,0.,1.),r=smoothstep(.01,.0,abs(ml-.3))+step(.6,sin(mq.x*70.)*sin(mq.y*70.))*step(ml,.27);c=mix(c,vec3(.075,.07,.068)*(1.+.7*r),k);c*=1.-.6*smoothstep(.02,.0,abs(ml-.345));sM=.4*k;sR=mix(sR,.5,k);sG*=1.-k;}
  c*=mix(.55,1.,smoothstep(0.,.4,-rd));sAo*=mix(.7,1.,smoothstep(0.,.18,-rd));return litter(L,c,1.);
 }
 if(bord){float j=clamp(.012/gPx,0.,1.)*smoothstep(.492,.497,abs(fract(rt/1.2)-.5)),d=rd/.24;c*=(1.-.55*j)*mix(.62,1.,smoothstep(.0,.35,d))*mix(.6,1.,smoothstep(1.06,.94,d));sR=.8;vec2 o=vec2(-dir.y,dir.x)*sign(rs);sG+=vec3(-o.x,0.,-o.y)*(smoothstep(.45,.0,d)*.8);}
 if(lake<2.2&&a!=2&&a!=11){float is=smoothstep(.75,.1,lake+nz*.4);c*=mix(1.,.45,is);sR=mix(sR,.22,is);sG*=1.-.6*is;}
 // Eski evlerin kapi yolu ve cicek tarhi
 if(near.w<${YOK}u)c*=path<0.?mix(.55,1.,smoothstep(0.,-.05,path)):bed<0.?mix(.6,1.,smoothstep(0.,-.12,bed)):mix(.62,1.,smoothstep(0.,.14,min(path,bed)));
 if(a!=5&&a!=4&&a!=6)c=litter(L,c,a==12?1.4:a==0?.5:1.);
 return c;}
`;

const bands = BANDS.map(([y, fl], i) => { const [, a, b, c] = FLAVORS[fl]; return `${i ? 'else ' : ''}if(y>${f(y)}){s=${col(a)};k=${col(b)};j=${col(c)};edge=y-(${f(y)});}`; }).join('\n');
const satir = (L, w) => { const h = max(1, L.length), d = new Float32Array(w * 4 * h); L.forEach((r, i) => d.set(r, i * w * 4)); return tex(d, w, h, THREE.RGBAFormat, THREE.FloatType); };
// Program dunyadan bagimsizdir: sayfa acilirken (daha dunya gelmeden) derlenir. world yoksa yalniz bu is icin bos malzeme doner
// sade: ayni verinin (uniform) doku ve ayrinti kullanmayan, cabuk derlenen hali; asil program hazir olana kadar bununla cizilir
const SADE = `
uniform highp usampler2D uYuz;uniform highp sampler2D uGol;uniform vec4 uAl,uZt[80];uniform float uKt;
uniform highp usampler2D uMap;uniform highp sampler2D uYol;vec4 yl(int n,int k){return texelFetch(uYol,ivec2(k,n),0);}
`;
export function sadeZemin(agir) {
  const u = agir.userData.u; return build('zemin0', u, SADE + 'uniform vec3 uSponge,uCream,uJam;', `
 {vec2 gp=vL.xz+uAl.x;float rl=length(vL.xz),cut=smoothstep(.45,.55,vDA.x),R=uAl.w,side=step(rl,R+90.)*smoothstep(R-4.5,R-3.,rl)*smoothstep(-.4,-1.2,vL.y),mac=vn(vL*.09)*.6+vn(vL*.31)*.4;
  int y=int(texelFetch(uYuz,clamp(ivec2(gp),ivec2(0),ivec2(int(uAl.z)-1)),0).r);y=clamp(y,0,19);c=mix(uZt[y*4].rgb,uZt[y*4+1].rgb,mac);sR=.88;sWrap=uZt[y*4+3].w;
  if(y==0&&N.y<.62)c=uZt[28].rgb;if(y!=1&&texture(uGol,(gp*.5+.5)/(uAl.y+1.)).r<0.){c=vec3(.01,.2,.29);sR=.1;}
  // Agir zemin derlenene dek gorulen hal: yol cizgileri, gecitler, bordur, kaldirim derzi (olculer ground() ile ayni; doku, catlak ve yaprak yok)
  if(cut<1.&&N.y>.6){vec2 p=vL.xz;uvec4 nr=texelFetch(uMap,clamp(ivec2(gp*.5),ivec2(0),ivec2(int(uAl.y)-1)),0);float rd=1e9,rd2=1e9,rt=0.,rs=0.,rw=4.;vec2 dir=vec2(1.,0.);vec4 zb=vec4(-99.);
   for(int i=0;i<uUc-1;i++){int n=int(i==0?nr.x:nr.y);if(n>=${YOK})break;vec4 g=yl(n,0);float ge=yl(n,2).x;vec2 v=g.zw-g.xy;float l=length(v);v/=l;vec2 q=p-g.xy;float t=dot(q,v),s=q.y*v.x-q.x*v.y,e=length(vec2(max(max(-t,t-l),0.),s))-ge;if(e<rd){if(abs(dot(dir,v))<.8||i==0)rd2=rd;rd=e;rt=t;rs=s;rw=ge;zb=yl(n,1);dir=v;}else if(abs(dot(dir,v))<.8)rd2=min(rd2,e);}
   float aw=gPx*.7;if(rd<0.){c=uZt[4].rgb;if(rw>3.9&&rw<10.){float dash=clamp((.25-abs(fract(rt/6.)-.5))*6./aw+.5,0.,1.)*clamp((.07-abs(rs))/aw+.5,0.,1.),ed=clamp((.055-abs(abs(rs)-rw+.36))/aw+.5,0.,1.),z=0.;
     for(int i=0;i<uUc+1;i++){float a=rt-(i==0?zb.x:i==1?zb.y:i==2?zb.z:zb.w);if(a>-.3&&a<2.7&&abs(rs)<rw-.4){dash=ed=0.;if(a>0.&&a<2.4)z=clamp((.27-abs(fract(rs/1.1+.5)-.5)*1.1)/aw+.5,0.,1.);}}c=mix(c,vec3(.9,.86,.78)*.9,max(max(dash,ed)*smoothstep(.2,1.,rd2),z)*.8);}c*=mix(.55,1.,smoothstep(0.,.4,-rd));}
   else if(y==2&&rd<.26){float d=rd/.24;c=uZt[52].rgb*(.8+.3*h31(vec3(floor(rt/1.2),1.,2.)))*mix(.62,1.,smoothstep(0.,.35,d))*mix(.6,1.,smoothstep(1.06,.94,d));}
   else if(y==2||y==11){float e=y==2?1.5:3.;vec2 d=abs(fract(p/e)-.5);c*=mix(.86,1.1,h31(vec3(floor(p/e),3.)))*(1.-.55*smoothstep(.5-.012-gPx*.3,.5-.004,max(d.x,d.y))*clamp(.02/gPx,0.,1.));}}
  c=mix(c,${col(0xfbeedd)}*.92,max(side,smoothstep(R-11.5,R-10.7,rl)));
  if(cut>0.){c=mix(c,${col(0xfff0da)}*.8,cut);sWrap=.4;sR=.5;}}`);
}
export function terrainMaterial(world) {
  const P = world?.plan, H = world ? world.objects.filter(o => o && o.t === 'ev' && !o.from).map(o => { const y = 2 * Math.atan2(o.q[1], o.q[3]); return [o.x, o.z, Math.cos(y), Math.sin(y)]; }) : [], zb = P?.zebra || [], C = () => ({ value: new THREE.Color() });
  const A = world ? aramalar(world, H) : {}; if (world) { A.yl = satir(P.roads.map((r, i) => [...r.slice(0, 4), ...[0, 1, 2, 3].map(e => zb[i]?.[e] ?? -99), r[4]]), 3); A.ev = satir(H, 1); }
  const u = { uZt: { value: Z }, uMap: { value: A.yol }, uYuz: { value: A.yuz }, uGol: { value: A.gol }, uYol: { value: A.yl }, uEv: { value: A.ev }, uAl: { value: new THREE.Vector4(A.half, A.W, A.N, P?.R) }, uKt: { value: P?.k }, uSponge: C(), uCream: C(), uJam: C() }, m = build('zemin', u, KESIT + ZEMIN, `
 {float rl=length(vL.xz),rag=(vn(vL*30./max(uS*.8,1.))-.5)*.2+(vn(vL*80./max(uS*.8,1.))-.5)*.1,cut=smoothstep(.45,.55,vDA.x+rag*step(.02,vDA.x)),dp=vDA.x-1.,rk=min(.6,.05*pow(max(uS,1.),.62)),R=uAl.w,side=step(rl,R+90.)*smoothstep(R-4.5,R-3.,rl)*smoothstep(-.4,-1.2,vL.y);
  if(cut<1.){
   if(side<1.)c=ground(vL,N);
   if(rl>R-11.5&&side<1.){float k=smoothstep(R-11.5,R-10.7,rl+vn(vL*.8)*1.5);sakla();sR=.4;sWrap=.45;sSss=vec3(.5,.38,.27);sG=vn3(vL*1.4)*.35+vn3(vL*4.)*.12;sAo=1.;sCoat=.12;kat(k);c=mix(c,${col(0xfbeedd)}*.92,k);}
   if(side>0.){float a=atan(vL.z,vL.x),drip=-4.5-8.*pow(vn(vec3(a*13.*uKt,1.,2.)),2.)-3.5*vn(vec3(a*31.*uKt,5.,2.)),k=smoothstep(drip-.2,drip+.2,vL.y);vec3 frost=mix(${col(0xf3dcbf)}*.9,${col(0xe2587c)},k);float r=cos(vL.y*2.2+vn(vL*.4)*3.);
    sakla();sG=vec3(0.,r*.22*(1.-k),0.)+vn3(vL*1.1)*.3;sR=mix(.5,.2,k);sCoat=k*.8;sWrap=.4;sSss=vec3(.5,.36,.27);sAo=1.;kat(side);c=mix(c,frost,side);}}
  if(cut>0.){vec3 o=c;sakla();vec3 i=${col(0xfff0da)}*.94;float w=smoothstep(rk*.95,rk*1.1,dp+rag*rk*2.);sR=.42;sWrap=.4;sSss=vec3(.5,.36,.25);sG=vn3(vL*60./max(uS,1.))*.8;sAo=.95;sCoat=.1;sM=0.;sGlow=0.;
   if(w>0.){float y=vL.y+(vn(vL*.12)-.5)*2.2;vec3 s,k,j;float edge=9.;
    ${bands}
    i=mix(kek(vL,N,s,k,j,3.1),k,1.-smoothstep(.5,.6,edge));i*=mix(1.,.72,smoothstep(rk*2.6,rk,dp));}
   kat(cut);c=mix(o,i,cut);}}`);
  m.userData.arama = A; m.userData.u = u; m.addEventListener('dispose', () => { for (const k of ['yol', 'yuz', 'gol', 'yl', 'ev']) A[k]?.dispose(); }); return m;
}
