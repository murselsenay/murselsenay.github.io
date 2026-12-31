// Isik: gunes golgesi (yakin + uzak kademe), gokyuzu, bulutlar, yansima kupu ve kendi malzemelerimizin isik hesabi
import * as THREE from 'three';

// Gurultu: 64'luk rastgele kup. Kodla hesaplamaktan hem hizli derlenir hem hizli cizilir
const N3 = 64, raw = new Uint8Array(N3 ** 3); { let q = 1234567; for (let i = 0; i < raw.length; i++) { q = Math.imul(q ^ q >>> 15, 2246822519) + 1013904223 | 0; raw[i] = (q ^ q >>> 13) >>> 0 & 255; } }
const noise = new THREE.Data3DTexture(raw, N3, N3, N3); noise.format = THREE.RedFormat; noise.minFilter = noise.magFilter = THREE.LinearFilter; noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping; noise.unpackAlignment = 1; noise.needsUpdate = true;
const C = (r, g, b) => ({ value: new THREE.Color(r, g, b) });
// uGok/uYer/uUfk: gokten, yerden ve gunes tarafindaki ufuktan gelen dolayli isik. uEnv: yansima kupu
export const isik = { uN: { value: noise }, uTime: { value: 0 }, uUc: { value: 3 }, uKal: { value: 1 }, uEnv: { value: null }, uKen: { value: .9 }, uGok: C(.5, .56, .76), uYer: C(.37, .26, .25), uUfk: C(.26, .18, .1), uSis: C(.3, .25, .17) };

// --- Golge: butun malzemelerde tek gunes, iki golge haritasi (0: yakin ve keskin, 1: uzak) ---
const K = THREE.ShaderChunk;
if (!K.shadowmap_pars_fragment.includes('gunesGolge')) {
  K.shadowmap_pars_fragment += `
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && defined(SHADOWMAP_TYPE_PCF)
// 5x5 cadir suzgeci: 9 donanim ornegi, noktalama yok, kaymaz
float g9(sampler2DShadow m,vec2 n,vec3 c){vec2 u=c.xy*n,b=floor(u+.5);vec2 s=u+.5-b;b=(b-.5)/n;vec2 a0=4.-3.*s,a1=vec2(7.),a2=1.+3.*s,o0=((3.-2.*s)/a0-2.)/n,o1=((3.+s)/a1)/n,o2=(s/a2+2.)/n;
 #define G9(w,x,y) (w)*texture(m,vec3(b+vec2(x,y),c.z))
 return (G9(a0.x*a0.y,o0.x,o0.y)+G9(a1.x*a0.y,o1.x,o0.y)+G9(a2.x*a0.y,o2.x,o0.y)+G9(a0.x*a1.y,o0.x,o1.y)+G9(a1.x*a1.y,o1.x,o1.y)+G9(a2.x*a1.y,o2.x,o1.y)+G9(a0.x*a2.y,o0.x,o2.y)+G9(a1.x*a2.y,o1.x,o2.y)+G9(a2.x*a2.y,o2.x,o2.y))/144.;}
float g4(sampler2DShadow m,vec2 n,vec3 c){vec2 u=c.xy*n,b=floor(u+.5);vec2 s=u+.5-b;b=(b-.5)/n;vec2 a0=3.-2.*s,a1=1.+2.*s,o0=((2.-s)/a0-1.)/n,o1=(s/a1+1.)/n;
 return (a0.x*a0.y*texture(m,vec3(b+o0,c.z))+a1.x*a0.y*texture(m,vec3(b+vec2(o1.x,o0.y),c.z))+a0.x*a1.y*texture(m,vec3(b+vec2(o0.x,o1.y),c.z))+a1.x*a1.y*texture(m,vec3(b+o1,c.z)))/16.;}
#ifndef DUSUK
#define DUSUK false
#endif
float gunesGolge(){if(!receiveShadow)return 1.;vec4 a=vDirectionalShadowCoord[0];vec2 e=abs(a.xy-.5);
 #if NUM_DIR_LIGHT_SHADOWS > 1
 float k=smoothstep(.4,.485,max(e.x,e.y)),s=0.;if(k<1.){vec3 q=vec3(a.xy,a.z+directionalLightShadows[0].shadowBias);vec2 n=directionalLightShadows[0].shadowMapSize;s=(DUSUK?g4(directionalShadowMap[0],n,q):g9(directionalShadowMap[0],n,q))*(1.-k);}
 if(k>0.){vec4 b=vDirectionalShadowCoord[1];e=abs(b.xy-.5);float f=smoothstep(.44,.495,max(e.x,e.y));s+=k*(f<1.?mix(g4(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,vec3(b.xy,b.z+directionalLightShadows[1].shadowBias)),1.,f):1.);}return s;
 #else
 return max(e.x,e.y)<.5?g9(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,vec3(a.xy,a.z+directionalLightShadows[0].shadowBias)):1.;
 #endif
}
#else
float gunesGolge(){return 1.;}
#endif
`;
  const s = K.lights_fragment_begin, a = s.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = s.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  K.lights_fragment_begin = s.slice(0, a) + `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
 DirectionalLight directionalLight=directionalLights[0];getDirectionalLightInfo(directionalLight,directLight);
 #ifdef USE_SHADOWMAP
 directLight.color*=gunesGolge();
 #endif
 RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#endif
` + s.slice(b);
}

// --- Kendi malzemelerimizin ortak govdesi ---
export const BAS = `
precision highp sampler2DArray;
#include <common>
#include <color_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
uniform int uUc,uKal;
#define DUSUK (uKal==0)
#include <shadowmap_pars_fragment>
varying vec3 vNormal,vViewPosition,vL;varying vec2 vDA;varying mat3 vM;
uniform float uS,uTime;// uUc hep 3: dongu siniri sabit olmasin ki surucu donguleri acip derlemeyi yavaslatmasin
uniform highp sampler3D uN;uniform sampler2DArray uA,uB;uniform samplerCube uEnv;uniform vec3 uGok,uYer,uUfk,uSis;uniform float uKen;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uN,(i+f+.5)/64.,0.).r;}
// Yuzeyin o noktadaki halleri: puruz, metallik, vernik, parlama, kuytu, isigin sarmasi, alttan gecen isigin rengi, egim, yansitma gucu
float sR=.6,sM=0.,sCoat=0.,sGlow=0.,sAo=1.,sWrap=0.,sF0=.04,gPx=.01;vec3 sSss=vec3(0.),sG=vec3(0.);
vec3 dunyaya(vec3 v){return normalize((vec4(v,0.)*viewMatrix).xyz);}
vec3 yansi(vec3 r,float p){return textureLod(uEnv,dunyaya(r),6.6*pow(p,.6)).rgb;}
// Parcanin oldugu yerde gezegenin disi (kucukken hep yukari)
vec3 yukari(){return normalize((vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition+vec3(-uKure.x,uKure.z,-uKure.y));}
// Bozuk deger (NaN, sonsuz) ekrana ve parlamaya bulasmasin
// (isnan'i surucu 'gereksiz' diye atiyor; us bitlerine bakmak atilamaz)
bool boz(float x){return (floatBitsToUint(x)&0x7f800000u)==0x7f800000u;}
vec3 temiz(vec3 c){return boz(c.r+c.g+c.b)?vec3(0.):clamp(c,0.,64.);}
// Boya kutusu: soluk boyalar canlanir, tam griler gri kalir, zifiri siyah koyu mor-laciverte yumusar
vec3 canli(vec3 c){float l=dot(c,vec3(.27,.6,.13)),m=max(c.r,max(c.g,c.b)),s=(m-min(c.r,min(c.g,c.b)))/max(m,.001);c=max(mix(vec3(l),c,1.+.75*smoothstep(.03,.3,s)*(1.-.55*s)),0.)*mix(1.16,1.,smoothstep(.1,.6,l));return c+vec3(.013,.012,.022)*smoothstep(.12,.0,l);}
// Oyuncak isigi: yumusak uc basamak (golge siniri, orta ton, aydinlik)
float rampa(float x){return .52*smoothstep(-.04,.2,x)+.3*smoothstep(.26,.54,x)+.18*smoothstep(.62,.94,x);}
// alb: renk, N: puruzlu normal, G: duz normal (vernik icin), V: goze dogru, vao: kose golgesi
vec3 isikla(vec3 alb,vec3 N,vec3 G,vec3 V,float vao){
 float ao=vao*sAo,nv=clamp(dot(N,V),.02,1.),r=clamp(sR,.045,1.),a=r*r;vec3 f0=mix(vec3(sF0),alb,sM),dif=alb*(1.-sM),o=vec3(0.),Nw=dunyaya(N);
 #if NUM_DIR_LIGHTS > 0
 vec3 L=directionalLights[0].direction,S=directionalLights[0].color*.3183;float gl=dot(G,L),nl=dot(N,L),sh=gl>-sWrap?gunesGolge():0.;
 if(sh>0.){float d=max((nl+sWrap)/((1.+sWrap)*(1.+sWrap)),0.),t=rampa((gl+sWrap)/(1.+sWrap)+(nl-gl)*.6);d=mix(d,t,.6)*smoothstep(-sWrap-.02,.12-sWrap,gl)*mix(.7,1.,vao);vec3 q=dif*d;
  // Golge sinirinda renk isinir ve doyar (isik yuzeyin icinden siziyor gibi)
  q+=dif*dif*vec3(1.,.42,.16)*(sh*(1.-sh)*1.6+.22*smoothstep(.0,.12,t)*smoothstep(.5,.15,t));if(sWrap>0.)q+=sSss*dif*max(sWrap-abs(nl-.1),0.)*.9;
  if(nl>0.){vec3 H=normalize(L+V);float nh=clamp(dot(N,H),0.,1.),vh=clamp(dot(V,H),0.,1.),k=nh*nh*(a*a-1.)+1.,D=a*a/(k*k),vis=.25/mix(2.*nl*nv,nl+nv,a),F=pow(1.-vh,5.);q+=(f0+(1.-f0)*F)*min(D*vis*nl,6.)*smoothstep(0.,.1,gl);
   if(sCoat>0.){nh=clamp(dot(G,H),0.,1.);k=nh*nh*(.0009-1.)+1.;q+=sCoat*(.05+.95*F)*min(.0009/(k*k)*.25,9.);}}
  o+=S*sh*q;}
 // Gokten, yerden ve ufuktan gelen yumusak isik; kuytularda renk biraz isinir
 vec3 lh=normalize(dunyaya(L)*vec3(1.,.15,1.));
 #else
 vec3 lh=vec3(0.,1.,0.);
 #endif
 vec3 E=mix(uYer,uGok,smoothstep(-1.,.9,dot(Nw,yukari())))+uUfk*max(dot(Nw,lh),0.);vec3 mao=mix(vec3(ao),pow(vec3(ao),1.-.45*alb),.7);o+=dif*E*mao*(1.+.25*sWrap)+sSss*dif*E*.25;
 // Yansima: ucuz ama inandirici ortam BRDF'i
 vec3 R=reflect(-V,N);vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float x=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 AB=vec2(-1.04,1.04)*x+q.zw;float so=clamp(pow(nv+ao,2.)-1.+ao,0.,1.);
 vec3 y=DUSUK&&r>.55?E:yansi(R,r);y=mix(y,vec3(dot(y,vec3(.3,.6,.1)))*vec3(.97,1.,1.03)+.05,.6*sM);o+=y*(f0*AB.x+AB.y)*so;
 if(sCoat>0.){float gv=clamp(dot(G,V),0.,1.),F=sCoat*(.075+.925*pow(1.-gv,4.));o=mix(o,yansi(reflect(-V,G),.035)*mix(.35,1.,vao),F*mix(.4,1.,vao));}
 // Kenar isigi: gokten, yalniz dik yuzeylerin goze yatan kenarinda
 {float gv=clamp(dot(G,V),0.,1.),k=1.-gv;k*=k;k*=k;o+=(uGok*.55+uUfk*(.4+1.6*max(dot(dunyaya(G),lh),0.)))*(.18+.82*dif)*k*vao*(1.-smoothstep(.35,.9,dunyaya(G).y))*uKen;}
 return o+alb*sGlow;}
// Uzaklik pusu: gunese dogru sicak, tersine mavimsi
vec3 pus(vec3 c,vec3 V){
 #ifdef USE_FOG
 float d=length(vViewPosition)*fogDensity,f=1.-exp(-d*d-d*.12);vec3 k=fogColor;
 #if NUM_DIR_LIGHTS > 0
 float m=max(dot(-V,directionalLights[0].direction),0.);k+=uSis*(m*m*m);
 #endif
 c=mix(c,k,f);
 #endif
 return c;}
vec3 dX,dY;vec4 kA,kB;
void tap(vec2 u,vec2 x,vec2 y,float l,float w,out vec2 s){vec4 b=textureGrad(uB,vec3(u,l),x,y);kA+=w*textureGrad(uA,vec3(u,l),x,y);kB+=w*b;s=(b.xy*2.-1.)*(1.515*w);}
// Dokuyu uc yonden kaplar (cogu yerde tek yon yeter). l: katman, k: metredeki tekrar. sG: yuzey egimi
void dok(float l,vec2 k,vec3 p,vec3 N,vec3 dx,vec3 dy){
 vec3 a=abs(N),w=a*a;w*=w;w=max(w-.14*max(w.x,max(w.y,w.z)),0.);w/=w.x+w.y+w.z;kA=kB=vec4(0.);sG=vec3(0.);vec2 s;
 if(uKal==0){w=step(vec3(max(w.x,max(w.y,w.z))),w);w/=w.x+w.y+w.z;}
 // Tek dongu: ayni kod uc eksende (derleyici her cagriyi acip sisirmesin)
 for(int i=0;i<uUc;i++){float e=i==0?w.x:i==1?w.y:w.z;if(e<=0.)continue;vec2 u,x,y;float q=1.;int h=i==1&&a.x>a.z&&a.x>.12?3:i;
  if(h==0){u=p.zy;x=dx.zy;y=dy.zy;}else if(h==2){u=p.xy;x=dx.xy;y=dy.xy;}else if(h==1){q=N.z<0.?1.:-1.;u=p.xz;x=dx.xz;y=dy.xz;}else{q=N.x<0.?1.:-1.;u=p.zx;x=dx.zx;y=dy.zx;}
  vec2 m=h==1||h==3?vec2(1.,q)*k:k;tap(u*m,x*m,y*m,l,e,s);s.y*=q;sG+=h==0?vec3(0.,s.y,s.x):h==2?vec3(s,0.):h==1?vec3(s.x,0.,s.y):vec3(s.y,0.,s.x);}}
`;

// --- Gokyuzu ---
const HAVA = `
uniform vec3 sun;uniform float k;
// Sekerleme gogu: tepede derin mavi, asagi indikce turkuaz, ufukta sutlu, gunes tarafinda seftali
vec3 hava(vec3 d){float y=max(d.y,0.),s=max(dot(d,sun),0.),az=.5+.5*dot(normalize(d.xz+1e-4),normalize(sun.xz));
 vec3 c=mix(vec3(.24,.66,.98),vec3(.022,.19,.7),1.-exp(-y*2.5));c=mix(c,mix(vec3(.6,.87,1.),vec3(1.05,.93,.74),az*az),exp(-y*8.)*.78);c+=vec3(1.,.8,.52)*(pow(s,8.)*.16+pow(s,64.)*.4);return c;}`;
const NZ = `uniform highp sampler3D uN;float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uN,(i+f+.5)/64.,0.).r;}`;
const VS = 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// Bulut panoramasi: x = yon, y = karekok(yukseklik acisi). rgb: isik, a: ortme. Bir kez isin yurutulerek cizilir, sonra yalniz iki doku okumasi
const BULUT = `precision highp float;precision highp sampler3D;in vec2 u;out vec4 o;uniform vec3 sun;uniform float uT,uAdim;${NZ}
float tom(vec3 p){return abs(vn(p)*2.-1.);} // tombul: tepeler yuvarlak, aralar keskin
float yog(vec3 p,bool ince){float h=(p.y-1.25)/1.5;if(h<0.||h>1.)return 0.;vec3 q=p+vec3(uT*.02,0.,uT*.012);float c=vn(vec3(q.xz*.95,7.3))*.62+vn(vec3(q.xz*2.,2.1))*.38;float top=mix(.25,1.,smoothstep(.35,.8,c));
 float g=smoothstep(0.,.09,h)*smoothstep(top,top*.45,h);float n=tom(q*1.6)*.6+tom(q*3.3+4.)*.3;if(ince)n+=tom(q*7.+9.)*.1;else n+=.034;float d=(c-.592-.15*smoothstep(5.,1.5,length(p.xz)))*3.8+(n-.34)*1.7-(1.-g)*1.2;return clamp(d*1.5,0.,1.);}
void main(){float az=(u.x-.5)*6.28318,el=u.y*u.y*1.5708;vec3 d=vec3(cos(el)*sin(az),sin(el),cos(el)*cos(az));float y=max(d.y,.012),R=6371.;
 // Kavisli atmosfer: ufukta sonsuza gitmesin
 float b=R*y,t0=sqrt(b*b+2.*R*1.25+1.56)-b,t1=min(sqrt(b*b+2.*R*2.75+7.6)-b,t0+11.);float n=uAdim,dt=(t1-t0)/n,T=1.,m=dot(d,sun),j=fract(sin(dot(u,vec2(1271.3,3117.7)))*43758.5);vec3 c=vec3(0.);
 float ph=mix(.75,2.1,pow(max(m,0.),6.));
 for(float i=0.;i<n;i++){float t=t0+dt*(i+j);vec3 p=d*t;p.y+=t*t*(1.-d.y*d.y)/(2.*R);float a=yog(p,true);if(a>0.){float s=0.;for(float q=1.;q<=5.;q++)s+=yog(p+sun*q*q*.05,false)*(2.*q-1.)*.05;float h=clamp((p.y-1.25)/1.5,0.,1.);
   float ex=a*13.;float be=exp(-s*7.)*.5+exp(-s*1.1)*.5,pw=1.-.55*exp(-ex*.35);vec3 L=vec3(1.42,1.3,1.12)*be*pw*ph+mix(vec3(.8,.88,1.05),vec3(1.,1.05,1.12),h)*.92;float w=exp(-ex*dt);c+=T*(1.-w)*L;T*=w;if(T<.01)break;}}
 float f=exp(-max(t0-6.,0.)*.022);o=vec4(c,(1.-T))*mix(f,1.,.12)*smoothstep(0.,.02,d.y);}`;
// Uzay (B1): d gercek bakis yonu. Yildizlar en az bir piksel genisliginde yumusak noktalar: bakis donunce kirpismaz
const YILDIZ = `
uniform float uPik;
float y1(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
// Kup yuzeylerine serilmis kareler: yildiz hep kendi karesinin icinde kalir, kenarda kesilmez
vec3 yildiz(vec3 d,float N,float az){vec3 a=abs(d);float e,y;vec2 g;if(a.x>=a.y&&a.x>=a.z){g=d.yz;e=a.x;y=d.x>0.?1.:2.;}else if(a.y>=a.z){g=d.xz;e=a.y;y=d.y>0.?3.:4.;}else{g=d.xy;e=a.z;y=d.z>0.?5.:6.;}
 vec2 p=g/e*N;vec3 i=vec3(floor(p),y*17.);float r=y1(i);if(r>az)return vec3(0.);vec2 f=vec2(y1(i+7.),y1(i+19.))*.4+.3;float q=length(p-i.xy-f),w=clamp(uPik*N*(1.+dot(g,g)/e/e),.03,.22),b=.35+1.9*pow(y1(i+3.),5.);
 vec3 c=mix(vec3(1.,.72,.82),vec3(.7,.86,1.),y1(i+51.));c=mix(c,vec3(1.,.93,.72),step(.62,y1(i+67.)));return c*b*exp(-q*q/(w*w))*min(1.,.055/w);}
vec3 uzayR(vec3 d){vec3 e=normalize(vec3(.35,.55,-.76));float s=dot(d,e),n=vn(d*3.1+4.)*.55+vn(d*7.3)*.3+vn(d*17.)*.15,b=exp(-s*s*9.)*smoothstep(.32,.75,n);
 vec3 c=mix(vec3(.010,.009,.030),vec3(.026,.014,.052),n)+b*mix(vec3(.10,.035,.13),vec3(.035,.08,.16),vn(d*2.3+11.))*.8;return c+yildiz(d,9.,.13)*1.7+yildiz(d,26.,.09+.12*b);}
`;
export class Gok {
  constructor(renderer, scene, sd) {
    this.r = renderer; this.sd = sd; this.w = .0035; this.pan = [null, null]; this.t = [0, 0]; this.mixT = 1; this.k = 0;
    const u = this.u = { sun: { value: sd }, k: { value: 0 }, uP0: { value: null }, uP1: { value: null }, uR: { value: new THREE.Vector3() }, uUst: { value: new THREE.Vector3(0, 1, 0) }, uDal: { value: 0 }, uPik: { value: .002 }, uN: isik.uN }, geo = new THREE.SphereGeometry(4500, 48, 24);
    const pano = `uniform sampler2D uP0,uP1;uniform vec3 uR;vec4 pan(sampler2D m,vec3 d,float a){return textureLod(m,vec2(atan(d.x,d.z)/6.28318+.5+a,sqrt(max(asin(clamp(d.y,0.,1.)),0.)/1.5708)),0.);}vec4 bulut(vec3 d){return d.y<=0.?vec4(0.):mix(pan(uP0,d,uR.x),pan(uP1,d,uR.y),uR.z);}`;
    this.sky = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: u, vertexShader: VS, fragmentShader: `precision highp sampler3D;varying vec3 v;uniform vec3 uUst;uniform float uDal;${NZ}${HAVA}${pano}${YILDIZ}
// Ufuk, gezegenin kenaridir: goz yukseldikce uDal kadar alcalir. d: ufku sifira cekilmis yon, d0: gercek yon
void main(){vec3 d0=normalize(v);float e0=asin(clamp(dot(d0,uUst),-1.,1.)),e=(e0+uDal)/(1.+uDal/1.5708);vec3 h=d0-uUst*dot(d0,uUst);h=normalize(h+vec3(1e-5,0.,0.));vec3 d=vec3(h.x*cos(e),sin(e),h.z*cos(e)),c=hava(d);float s=max(dot(d0,sun),0.);c+=vec3(1.,.9,.72)*(smoothstep(.99985,.99995,s)*14.+pow(s,1400.)*2.2);vec4 b=bulut(d)*smoothstep(.0,.1,d.y)*(1.-smoothstep(.1,.75,k));c=c*(1.-b.a)+b.rgb;c=mix(c,vec3(.6,.85,.97),smoothstep(.06,-.01,d.y)*(1.-k));
 if(k>0.){float a=max(e,0.);vec3 q=uzayR(d0)+vec3(1.,.9,.72)*(smoothstep(.99985,.99995,s)*14.+pow(s,1400.)*2.2+pow(s,60.)*.05),g=mix(vec3(.62,.86,1.),vec3(.12,.36,.95),1.-exp(-a*26.));q=mix(q,g,(exp(-a*17.)*.8+exp(-a*5.)*.14)*(.35+.65*smoothstep(-.75,.35,dot(d0,sun))));c=mix(c,q,smoothstep(0.,1.,k*1.25-.25*exp(-a*6.)));}gl_FragColor=vec4(c,1.);}` })); this.sky.renderOrder = 5; this.sky.frustumCulled = false;
    // Yansima ortami: ayni gok + ufukta ev ve agac siluetleri + gunes vuran zemin
    this.envU = { ...u, k: { value: 0 } }; this.env = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { ...this.envU, uN: isik.uN }, vertexShader: VS, fragmentShader: `precision highp sampler3D;varying vec3 v;${NZ}${HAVA}${pano}
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
void main(){vec3 d=normalize(v);float s=max(dot(d,sun),0.),y=d.y,a=atan(d.x,d.z)/6.28318+.5,z=.5+.5*dot(normalize(d.xz+1e-4),-normalize(sun.xz));vec3 c=hava(d);vec4 b=bulut(d);c=c*(1.-b.a)+b.rgb;c+=vec3(1.,.88,.66)*pow(s,300.)*6.;
 float q=a*26.,i=floor(q),f=q-i,H=.05+.17*h1(i)*step(.34,h1(i+9.)),roof=h1(i+3.)>.5?max(0.,.5-abs(f-.5))*.16:0.,m=smoothstep(.012,-.004,y-H-roof)*step(.06,f)*step(f,.94)*step(.055,H);vec3 bc=mix(mix(vec3(.62,.5,.36),vec3(.4,.24,.17),h1(i+5.)),vec3(.36,.42,.46),step(.7,h1(i+7.)))*(.22+.62*z);
 float wx=step(.3,fract(f*5.))*step(.4,fract(y*30.));bc*=mix(1.,.55,wx);float T=.045+.1*vn(vec3(a*60.,3.,1.))+.05*vn(vec3(a*210.,y*40.,1.));vec3 tc=vec3(.085,.1,.055)*(.5+1.3*z*vn(vec3(a*300.,y*120.,2.)));c=mix(c,bc,m);c=mix(c,tc,smoothstep(.01,-.006,y-T)*step(.42,vn(vec3(a*34.,1.,5.))));
 vec3 g=mix(vec3(.3,.28,.25),vec3(.17,.175,.115),smoothstep(.4,.6,vn(vec3(a*16.,y*3.,9.))))*(.7+.3*vn(d*14.));g*=mix(1.,.62,smoothstep(-.35,-1.,y));c=mix(c,g,smoothstep(.004,-.02,y));gl_FragColor=vec4(c,1.);}` }));
    this.env.frustumCulled = false; this.envScene = new THREE.Scene(); this.envScene.add(this.env); scene.add(this.sky);
    this.cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cc = new THREE.CubeCamera(1, 6000, this.cube); isik.uEnv.value = this.cube.texture;
    this.bake = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'out vec2 u;uniform vec2 uY;void main(){u=vec2(uv.x,mix(uY.x,uY.y,uv.y));gl_Position=vec4(position.x,u.y*2.-1.,0.,1.);}', fragmentShader: BULUT, uniforms: { sun: { value: new THREE.Vector3() }, uT: { value: 0 }, uAdim: { value: 40 }, uY: { value: new THREE.Vector2() }, uN: isik.uN }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    this.bs = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bake); q.frustumCulled = false; this.bs.add(q); this.bc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.pm = new THREE.PMREMGenerator(renderer); this.kur('orta');
  }
  kur(q) { this.dusuk = q === 'dusuk'; const w = this.dusuk ? 1024 : 2048; if (this.en === w) return; this.en = w; this.adim = this.dusuk ? 22 : 40; this.pan.forEach(p => p?.dispose()); this.pan = [0, 1].map(() => new THREE.WebGLRenderTarget(w, w / 4, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping })); this.u.uP0.value = this.pan[0].texture; this.u.uP1.value = this.pan[1].texture; this.dolu = false; this.sira = 0; }
  // i: hangi panorama, a..b: seritler. Bulut alani donen bir cerceve icinde durur; gunes o cerceveye cevrilir
  serit(i, a, b) { const m = this.bake.uniforms, t = this.t[i], an = t * this.w; m.sun.value.copy(this.sd).applyAxisAngle(new THREE.Vector3(0, 1, 0), an); m.uT.value = t * .02; m.uAdim.value = this.adim; m.uY.value.set(a, b); const old = this.r.getRenderTarget(), ac = this.r.autoClear; this.r.autoClear = false; this.r.setRenderTarget(this.pan[i]); this.r.render(this.bs, this.bc); this.r.setRenderTarget(old); this.r.autoClear = ac; }
  // Ilk panorama: parca parca, arada nefes alarak
  async doldur(now) { if (this.dolu) return; this.dolu = true; this.t = [now, now]; const n = 16; for (let s = 0; s < n; s++) { this.serit(0, s / n, (s + 1) / n); this.serit(1, s / n, (s + 1) / n); if (s % 4 === 3) await new Promise(r => setTimeout(r)); } this.u.uR.value.z = 0; this.yuz = 0; this.don(now); this.yansit(this.k); }
  don(now) { const R = this.u.uR.value, tur = this.w / 6.28318; R.x = (now - this.t[0]) * tur; R.y = (now - this.t[1]) * tur; }
  // Dakikada bir, yeni isikla ikinci panoramayi serit serit cizip yumusakca ona gecer
  tick(now, dt) {
    const S = 128, R = this.u.uR.value; this.don(now); if (this.dusuk || !this.dolu || this.k === 1) return; const ark = this.yuz ? 0 : 1; this.sira += dt;
    if (this.asama === undefined || this.asama < 0) { if (this.sira > 60) { this.sira = 0; this.asama = 0; this.t[ark] = now; } }
    else if (this.asama < S) { this.serit(ark, this.asama / S, (this.asama + 1) / S); this.asama++; } else { R.z += (ark ? 1 : -1) * dt / 12; if (R.z >= 1 || R.z <= 0) { R.z = ark; this.yuz = ark; this.asama = -1; } }
  }
  yansit(k) { this.k = k; this.envU.k.value = k; this.cc.update(this.r, this.envScene); const old = this.pmT; this.pmT = this.pm.fromScene(this.envScene, .01, 1, 6000); old?.dispose(); return this.pmT.texture; }
}
