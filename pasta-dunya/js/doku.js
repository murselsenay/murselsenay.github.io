// Yuzey dokulari: acilista ekran kartinda uretilen, dikissiz, mipmapli doku dizisi.
//  uA: rgb = renk carpani (karekok kodlu, .5 = degismez), a = yukseklik
//  uB: rg = egim, b = puruz, a = girinti (derz) 0..1
import * as THREE from 'three';

// ad: [doku eni (m), kabartma derinligi (m), puruz ust, puruz alt]
export const KAT = {
  asfalt: [1.6, .003, .78, .92], beton: [2.4, .003, .72, .9], siva: [1.5, .006, .78, .92], ahsap: [1.2, .003, .46, .72], mulc: [1.4, .03, .85, .98], siding: [1, .014, .45, .62], tugla: [1.25, .013, .66, .92], shingle: [1.8, .016, .78, .94],
  kiremit: [1.7, .05, .45, .8], sac: [.9, .024, .3, .5], kutukd: [.9, .06, .55, .85], tas: [2, .045, .62, .92], kaya: [3.6, .16, .7, .92], kar: [2.6, .05, .5, .7], kum: [1.9, .012, .8, .95], saman: [1, .02, .7, .95],
  deri: [.45, .0016, .36, .6], kumas: [.14, .0014, .8, .95], kabuk: [1.3, .045, .72, .95], kilittas: [1.6, .011, .6, .9], karo: [.9, .004, .1, .6], cim: [1.5, .035, .8, .95], toprak: [1.6, .025, .85, .98], cakil: [1.3, .035, .5, .9],
  orman: [1.6, .028, .78, .95], tuy: [.32, .004, .7, .92], pas: [1.3, .003, .55, .9], kirinti: [1, .034, .72, .95], yaprak: [1.2, .05, .5, .85], duz: [1.6, .0007, .45, .58], kaldirim: [1.5, .009, .7, .9], catlak: [4, .02, .8, .97]
};
export const KN = Object.fromEntries(Object.keys(KAT).map((k, i) => [k, i])), KS = Object.keys(KAT).length;

const BASE = `precision highp float;in vec2 u;out vec4 o;uniform float uK;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float gn(vec2 p,float n,float s){vec2 i=floor(p),f=p-i,w=f*f*f*(f*(f*6.-15.)+10.);
#define G(a) dot(h2(mod(i+a,n)+s)*2.-1.,f-a)
return mix(mix(G(vec2(0,0)),G(vec2(1,0)),w.x),mix(G(vec2(0,1)),G(vec2(1,1)),w.x),w.y);}
float fb(float n,int k,float s){float a=.62,t=0.;for(int i=0;i<k;i++){t+=a*gn(u*n,n,s+float(i)*17.3);n*=2.;a*=.52;}return t*.72+.5;}
void main(){
 if(uK<.5)o=vec4(fb(4.,6,3.),fb(8.,5,51.),fb(32.,4,97.),fb(128.,2,151.));
 else if(uK>2.5){ // her hucrede rastgele donuk ince uzun bir ot (3) ya da yaprak (4): kalinlik, boy, kimlik, kimlik2
  vec2 k=uK<3.5?vec2(1.4,8.5):vec2(2.,3.7),p=u*16.,i=floor(p),f=p-i;o=vec4(0.);float m=-1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),q=mod(i+g,16.)+uK*31.;float a=h1(q+3.3),b=h1(q+17.1),t=h1(q+41.7)*6.2832;vec2 r=f-g-vec2(a,b);r=vec2(cos(t)*r.x+sin(t)*r.y,cos(t)*r.y-sin(t)*r.x);r.y+=(b-.5)*1.1*r.x*r.x;float s=1.-abs(r.x)*2./(k.x*(.7+.5*a)),e=s>0.?clamp(1.-abs(r.y)*k.y/(.35+1.1*s),0.,1.):0.;e=sqrt(e)*min(1.,s*4.);if(e>0.&&b+.2*e>m){m=b+.2*e;o=vec4(e,s,b,a);}}}
 else{float n=uK<1.5?16.:5.;vec2 p=u*n;if(uK>1.5)p+=.32*vec2(gn(u*10.,10.,9.),gn(u*10.,10.,29.))+.1*vec2(gn(u*40.,40.,9.),gn(u*40.,40.,29.));vec2 i=floor(p),f=p-i,mr;float a=9.,b=9.;vec2 id,c;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),q=mod(i+g,n),r=g+.12+.76*h2(q+uK*7.)-f;float d=dot(r,r);if(d<a){a=d;id=q;mr=r;c=g;}}
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=c+vec2(x,y),r=g+.12+.76*h2(mod(i+g,n)+uK*7.)-f;if(dot(mr-r,mr-r)>1e-5)b=min(b,dot(.5*(mr+r),normalize(r-mr)));}
  o=vec4(sqrt(a),b,h1(id+3.1),h1(id+71.7));}
}`;
// Tarifler. Elle boyanmis his: her parcanin kendi tonu, ust kenarda acik firca izi, altta sicak golge; ince kum gibi gurultu yok.
//  n(): gurultu (0..1), nl(p, l): bulanik gurultu, w(): hucre (uzaklik, kenara uzaklik, kimlik, kimlik2), v(): buyuk hucre, y1/y2: ot/yaprak, fr(): uc tonlu firca lekesi, fc(): yatay firca cizgisi. Tam sayi carpanlar dokuyu dikissiz tutar
const TARIF = {
  asfalt: `vec4 a=w(u*3.),b=w(u*5.+.31);float s=smoothstep(.42,.24,a.x)*step(.62,a.z),t=smoothstep(.4,.2,b.x)*step(.7,b.z);h=.45+.3*s+.2*t+.08*(n(u*2.).b-.5);
   c=vec3(.86+.2*fr(u));c=mix(c,vec3(mix(.72,1.62,a.w))*mix(vec3(1.05,1.,.95),vec3(.95,1.,1.08),a.w),.6*s);c=mix(c,vec3(mix(.78,1.4,b.w)),.45*t);`,
  beton: `vec4 a=w(u*2.);float p=smoothstep(.16,.07,a.x)*step(.8,a.z);h=.7+.18*fr(u*2.)-.45*p+.08*(n(u).b-.5);c=vec3(.92+.13*fr(u))*(.97+.06*fc(u*2.))*(1.-.22*p);c*=mix(vec3(1.03,1.,.95),vec3(.97,1.,1.04),nl(u,4.).g);`,
  siva: `vec2 d=.05*(nl(u,3.).rg-.5);vec4 a=w(u+d);float t=smoothstep(.62,.1,a.x);h=.35+.4*t*(.4+.6*a.z)+.2*fc(u*2.);c=vec3(.97+.045*t)*(.94+.1*fr(u))*(.97+.06*fc(u));c*=mix(vec3(1.02,1.,.96),vec3(.98,1.,1.03),a.w);`,
  ahsap: `float m=nl(u*vec2(1,2),5.).r,m2=nl(u*vec2(1,3)+.4,4.).r;vec2 q=vec2(u.x*2.,u.y*4.),qi=mod(floor(q),vec2(2.,4.)),qf=q-floor(q)-vec2(.3+.4*h1(qi+3.),.5);float bd=length(qf*vec2(1.9,2.6)),bv=step(.72,h1(qi+9.)),bu=bv*exp(-bd*bd*5.);
   float y=u.y*9.+(m-.5)*2.4+(m2-.5)*1.6+bu*sign(qf.y)*.9*smoothstep(0.,.25,abs(qf.y)),t=abs(fract(y)-.5)*2.,L=smoothstep(.5,.82,t),K=smoothstep(.86,.97,t),f1=nl(vec2(u.x*2.,u.y*20.),1.).g,bk=bv*smoothstep(.34,.2,bd);
   h=.62-.22*K-.08*L+.14*(f1-.5)-.2*bk;c=mix(vec3(1.17,1.16,1.12),vec3(.86,.78,.7),L);c=mix(c,vec3(.62,.5,.42),K*.75);c*=.93+.14*f1;c=mix(c,vec3(.52,.4,.33),bk*.85);c+=.12*bv*smoothstep(.06,.0,abs(bd-.4))*vec3(1.,.9,.7);`,
  mulc: `h=.06;c=vec3(.42,.36,.36);for(int i=0;i<6;i++){float z=float(i);mat2 M=i%3==0?mat2(1,0,0,1):i%3==1?mat2(1,1,-1,1):mat2(0,1,-1,0);vec4 a=y2(M*u+z*.23);float H=a.x*(.4+.1*z+.2*a.z);if(H>h){h=H;c=mix(vec3(.68,.58,.5),vec3(1.42,1.2,1.),a.w)*(.62+.42*a.x)*mix(1.12,.92,smoothstep(.1,.5,a.y));}}`,
  siding: `float y=fract(u.y*4.),r=floor(u.y*4.);float g=nl(vec2(u.x,u.y*20.)+r*.23,1.).r;h=mix(1.,.45,y)*smoothstep(0.,.07,y)+.05*(g-.5);float X=fract(u.x+r*.375),j=smoothstep(.0,.006,abs(X-.5));h*=mix(.75,1.,j);
   c=vec3(.95+.08*g)*(.95+.1*h1(vec2(r,4.)));c*=1.+.13*smoothstep(.16,.05,y)*smoothstep(.0,.03,y);c*=mix(vec3(.55,.55,.66),vec3(1.),smoothstep(1.,.86,y))*mix(.74,1.,j);c*=.96+.08*fr(u*2.);`,
  tugla: `float r=floor(u.y*8.);vec2 q=vec2(u.x*4.+mod(r,2.)*.5,u.y*8.),i=vec2(mod(floor(q.x),4.),r),f=q-floor(q),k=(f-.5)*vec2(.3125,.15625);vec2 e2=abs(k)-vec2(.3125,.15625)*.5+.034;float e=.026-length(max(e2,0.))-min(max(e2.x,e2.y),0.)+(nl(u*3.,2.).g-.5)*.012,b=smoothstep(0.,.014,e),ic=smoothstep(.004,.03,e);
   float t=h1(i+1.7),t2=h1(i+9.1),g=fr(u*3.+t);h=mix(.1,.62+.3*ic+.1*t+.08*(g-.5),b);vec3 ton=t<.22?vec3(.74,.7,.8):t<.45?vec3(.92,.86,.86):t<.8?vec3(1.05,1.,.97):vec3(1.24,1.16,1.);c=ton*mix(vec3(1.06,.98,.93),vec3(.96,1.,1.06),t2)*(.92+.15*g);
   c*=1.+.26*smoothstep(.62,.9,f.y)*smoothstep(1.,.93,f.y)*(.6+.4*nl(vec2(u.x*6.,r*.31),1.).g)-.2*smoothstep(.3,.06,f.y);c=mix(vec3(1.08,1.05,1.),c,b);`,
  shingle: `float r=floor(u.y*7.),y=fract(u.y*7.),off=h1(vec2(r,2.))*.8,X=u.x*6.+off,i=mod(floor(X),6.),f=X-floor(X);float t=h1(vec2(i,r)),t2=h1(vec2(i,r+31.));vec2 k=vec2(abs(f-.5)-.36,.14-y+.05*t2);float ko=length(max(k,0.)),cut=smoothstep(.15,.11,ko)*smoothstep(.0,.03,min(f,1.-f)),g=fr(u*3.+t);
   h=mix(.98,.3,y)*mix(.3,1.,cut)+.05*(g-.5);vec3 ton=t<.25?vec3(.76,.76,.86):t<.7?vec3(1.):vec3(1.24,1.14,1.02);c=ton*(.92+.15*g);c*=1.+.2*smoothstep(.34,.18,y)*smoothstep(.02,.08,y);c*=mix(vec3(.46,.42,.52),vec3(1.),cut);c*=mix(vec3(1.),vec3(.66,.64,.76),smoothstep(.7,1.,y));`,
  kiremit: `float r=floor(u.y*6.),y=fract(u.y*6.),X=u.x*8.,i=mod(floor(X),8.),f=X-floor(X);float t=h1(vec2(i,r)),w1=.5+.5*cos(f*6.2832),l=smoothstep(.0,.1,y);h=(.22+.66*sqrt(w1))*mix(1.,.7,y)*l;vec3 ton=t<.22?vec3(.8,.74,.76):t<.72?vec3(1.):vec3(1.2,1.14,1.);
   c=ton*(.94+.12*fr(u*2.+t))*mix(vec3(1.05,.98,.94),vec3(.97,1.,1.04),h1(vec2(i,r+5.)));c*=mix(vec3(.5,.4,.5),vec3(1.),smoothstep(.02,.5,w1));c*=1.+.22*smoothstep(.75,1.,w1)*smoothstep(.05,.16,y)*smoothstep(.62,.2,y);c*=mix(vec3(.5,.42,.5),vec3(1.),smoothstep(1.,.86,y));`,
  sac: `float x=u.x*8.,s=.5+.5*sin(x*6.2832);h=smoothstep(0.,1.,s);c=vec3(.97+.06*fr(u))*mix(vec3(.74,.77,.86),vec3(1.05),smoothstep(0.,.45,s));c*=1.+.1*smoothstep(.93,1.,s);c*=.98+.05*nl(vec2(u.x*8.,u.y),2.).g;`,
  kutukd: `float y=fract(u.y*3.),r=floor(u.y*3.),v=2.*y-1.;float g=nl(vec2(u.x,u.y*6.)+r*.31,3.).r,Y=y*7.+(g-.5)*3.,t=abs(fract(Y)-.5)*2.,L=smoothstep(.55,.9,t);vec4 a=w(vec2(u.x,u.y)+r*.17);h=sqrt(max(0.,1.-v*v*.97))*.94-.05*L;c=mix(vec3(1.16,1.13,1.08),vec3(.78,.7,.64),L*.8)*(.93+.14*h1(vec2(r,8.)));
   c*=1.+.16*smoothstep(.25,.6,v)*smoothstep(.85,.6,v);c*=mix(vec3(.34,.27,.33),vec3(1.),smoothstep(1.,.6,abs(v)));c*=1.-.35*step(.95,a.z)*smoothstep(.3,.15,a.x);`,
  tas: `vec2 d=.02*(nl(u*2.,4.).rg-.5);vec4 a=v(u+d);float e=a.y,b=smoothstep(.04,.085,e),ic=smoothstep(.04,.26,e),bv=v(u+d+vec2(-.006,.012)).y-v(u+d+vec2(.006,-.012)).y,g=fr(u*2.+a.z);h=mix(.08,.42+.42*ic+.12*a.z+.08*(g-.5),b);
   vec3 ton=a.z<.25?vec3(.78,.8,.92):a.z<.5?vec3(.96,.93,.94):a.z<.78?vec3(1.08,1.02,.94):vec3(1.26,1.14,.96);c=ton*(.92+.15*g)*(1.-clamp(bv*2.6,-.24,.24)*smoothstep(.34,.1,e));c=mix(vec3(1.),c,b);`,
  kaya: `vec2 d=.07*(nl(u,3.).rg-.5)+.02*(nl(u*4.,2.).rg-.5);vec4 a=v(u+d),b=w(u+d*1.5+.3);float bv=v(u+d+vec2(-.008,.015)).y-v(u+d+vec2(.008,-.015)).y,ic=smoothstep(.0,.3,a.y),g=fr(u+a.z);h=.3+.3*ic+.3*a.z+.06*(g-.5)+.05*smoothstep(.4,.1,b.x)*step(.7,b.z);
   c=mix(vec3(.88,.84,.9),vec3(1.12,1.08,1.),a.w)*(.9+.18*g);c*=1.-clamp(bv*1.7,-.22,.18)*smoothstep(.4,.08,a.y);c*=mix(vec3(.9,.86,.9),vec3(1.),smoothstep(.0,.05,a.y));c*=.97+.07*fc(u);`,
  kar: `float a=nl(u,4.).r,b=nl(u*2.+.3,3.).g;h=.5+.9*(a-.5)+.35*(b-.5);c=mix(vec3(.93,.965,1.05),vec3(1.05,1.03,1.),smoothstep(.36,.62,a*.6+b*.4));vec4 s=w(u*3.);c+=.12*step(.95,s.z)*smoothstep(.16,.05,s.x);`,
  kum: `vec4 q=nl(u,3.);float r=sin((u.y*9.+(q.r-.5)*4.)*6.2832)*.5+.5,k=smoothstep(.36,.58,q.g);h=.35+.4*r*k+.12*(nl(u*4.,1.).b-.5);c=vec3(.95+.09*fr(u))*(.95+.09*r*k);vec4 a=w(u*4.+.2);float s=step(.9,a.z)*smoothstep(.3,.14,a.x);c=mix(c,vec3(mix(.72,1.22,a.w)),s*.7);h+=.12*s;c*=.97+.06*n(u*3.).b;`,
  saman: `h=.05;c=vec3(.5,.42,.36);for(int i=0;i<9;i++){float z=float(i);mat2 M=i%4==0?mat2(1,0,0,1):i%4==1?mat2(1,1,-1,1):i%4==2?mat2(1,-1,1,1):mat2(0,1,-1,0);vec4 a=y1(M*u+z*.137);float H=a.x*(.35+.07*z+.2*a.z);if(H>h){h=H;c=mix(vec3(.8,.72,.58),vec3(1.32,1.28,1.1),a.w)*(.6+.45*a.x)*(.9+.03*z);}}`,
  deri: `vec4 a=w(u*2.+.05*(nl(u*2.,2.).rg-.5));h=smoothstep(.0,.24,a.y)*(.7+.3*a.z);c=vec3(.82+.2*smoothstep(0.,.16,a.y))*(.92+.14*fr(u));`,
  kumas: `vec2 q=u*16.,i=floor(q),f=q-i;float p=mod(i.x+i.y,2.),A=sin(f.x*3.1416),B=sin(f.y*3.1416);h=p>.5?.35+.6*A*(.6+.4*B):.35+.6*B*(.6+.4*A);c=vec3(.84+.22*h)*(.95+.1*h1(p>.5?vec2(i.x,1.):vec2(2.,i.y)))*(.96+.08*fr(u));`,
  kabuk: `vec2 U=vec2(u.x*2.,u.y)+vec2(.09*(nl(u*vec2(2.,1.),3.).r-.5),.05*(nl(u,3.).g-.5));vec4 a=v(U);float bv=v(U+vec2(-.012,.012)).y-v(U+vec2(.012,-.012)).y,e=a.y,ic=smoothstep(.0,.26,e),b=smoothstep(.02,.12,e),s=nl(vec2(u.x*10.,u.y)+a.z,1.5).g;h=.1+.62*ic+.16*a.z+.14*(s-.5)*b;
   c=mix(vec3(.46,.38,.4),mix(vec3(.94,.9,.9),vec3(1.16,1.1,1.),a.w)*(.86+.28*s),b);c*=1.-clamp(bv*1.6,-.3,.22)*smoothstep(.36,.1,e);`,
  kilittas: `vec2 q=u*12.,i=mod(floor(q),12.),f=q-floor(q);float k=mod(i.x-i.y+12.,4.);vec2 id=k<.5?i:k<1.5?i-vec2(1,0):k<2.5?i-vec2(0,1):i;id=mod(id+12.,12.);vec2 L=k<.5?vec2(f.x,f.y*2.):k<1.5?vec2(f.x+1.,f.y*2.):k<2.5?vec2(f.y+1.,f.x*2.):vec2(f.y,f.x*2.);
   vec2 e2=abs(L-1.)*vec2(1.,.5)-vec2(1.,.5)+.2;float e=.16-length(max(e2,0.))-min(max(e2.x,e2.y),0.),b=smoothstep(0.,.07,e),ic=smoothstep(.02,.18,e),t=h1(id+(k<1.5?0.:40.)),g=fr(u*3.+t);h=mix(.08,.55+.32*ic+.12*t+.06*(g-.5),b);
   vec3 ton=t<.25?vec3(.82,.8,.9):t<.7?vec3(1.):vec3(1.2,1.12,1.);c=ton*mix(vec3(1.05,1.,.94),vec3(.97,1.,1.05),h1(id+7.))*(.93+.14*g);c*=1.+(L.y>1.?.16:-.14)*(1.-ic);c=mix(vec3(1.),c,b);`,
  karo: `vec2 q=u*3.,i=mod(floor(q),3.),f=q-floor(q),d=min(f,1.-f);float e=min(d.x,d.y),b=smoothstep(.01,.03,e),t=h1(i+2.);h=mix(.1,.82,b);c=vec3(mix(.92,1.07,t))*(.97+.05*fr(u*2.+t));c*=1.+.08*smoothstep(.12,.03,1.-f.y);c=mix(vec3(1.),c,b);`,
  cim: `h=.08;c=vec3(.56,.66,.6);for(int i=0;i<9;i++){float z=float(i);mat2 M=i%5==0?mat2(1,0,0,1):i%5==1?mat2(1,1,-1,1):i%5==2?mat2(1,-1,1,1):i%5==3?mat2(0,1,-1,0):mat2(2,1,-1,2);vec4 a=y1(M*u+z*.137);float H=a.x*(.34+.07*z+.2*a.z);if(H>h){h=H;c=mix(vec3(.78,.86,.7),vec3(1.22,1.14,.96),a.w)*(.64+.42*a.x*(.5+.08*z));}}c*=.88+.22*fr(u);`,
  toprak: `vec2 d=.03*(nl(u*2.,3.).rg-.5);vec4 a=w(u+d),b=w(u*3.);float s=smoothstep(.02,.24,a.y),t=smoothstep(.36,.16,b.x)*step(.78,b.z);h=.4+.14*s*(.5+.5*a.z)+.3*t;c=vec3(.95+.05*s)*(.86+.24*fr(u))*mix(vec3(1.05,.98,.93),vec3(.97,1.,1.03),a.w);c=mix(c,vec3(mix(.86,1.42,b.w)),t*.8);`,
  cakil: `vec2 d=.02*(nl(u*2.,3.).rg-.5);vec4 a=w(u+d),b=w(u*2.+.37);float s=smoothstep(.03,.34,a.y),t=smoothstep(.02,.3,b.y);float A=s*(.5+.5*a.z),B=t*(.25+.3*b.z);h=max(A,B);vec2 id=A>B?a.zw:b.zw;float o=max(s*step(B,A),t*step(A,B)),bv=w(u+d+vec2(-.004,.008)).y-w(u+d+vec2(.004,-.008)).y;
   c=vec3(id.y<.3?.74:id.y<.7?1.:1.3)*mix(vec3(1.1,1.,.9),vec3(.92,.98,1.1),id.x)*mix(.5,1.,smoothstep(0.,.5,o));if(A>B)c*=1.-clamp(bv*1.2,-.2,.2);`,
  orman: `h=.12;c=vec3(.56,.46,.42);for(int i=0;i<9;i++){float z=float(i);mat2 M=i%4==0?mat2(1,0,0,1):i%4==1?mat2(1,1,-1,1):i%4==2?mat2(1,-1,1,1):mat2(0,1,-1,0);bool ig=i<3;vec4 a=ig?y1(M*u+z*.137):y2(M*u+z*.137);if(!ig&&a.z<.4)continue;float H=a.x*(.25+.07*z+.15*a.z);if(H>h){h=H;c=(ig?mix(vec3(.7,.56,.45),vec3(1.15,.9,.66),a.w):mix(vec3(1.5,.98,.5),vec3(1.05,.72,.46),a.w)*(a.z>.86?vec3(1.05,1.3,.7):vec3(1.)))*(.66+.42*a.x);}}`,
  tuy: `vec2 U=u+vec2(.05*(nl(u,3.).g-.5),0.);float a=nl(vec2(U.x*8.,U.y),1.5).g,b=nl(vec2(U.x*14.,U.y*2.)+.3,1.).r;h=.5*a+.5*b;c=vec3(.74+.52*h)*(.95+.1*fr(u));`,
  pas: `vec4 q=nl(u,2.),k=n(u*2.);float r=smoothstep(.47,.56,q.r*.75+k.g*.25);h=.45+.2*r*k.g;c=mix(vec3(1.),mix(vec3(1.55,.82,.42),vec3(.86,.5,.36),smoothstep(.4,.6,k.r)),r)*(.92+.15*fr(u*2.));`,
  kirinti: `vec2 d=.03*(nl(u*2.,1.).rg-.5)+.012*(n(u*6.).rg-.5);vec4 a=w(u*2.+d),b=w(u*3.+d*2.+.3),e=w(u*5.+d*3.+.61),k=n(u*3.);float A=smoothstep(.12+.4*a.z*a.z,.02,a.x)*step(.6,a.z),B=smoothstep(.12+.4*b.z*b.z,.0,b.x)*step(.45,b.z),E=smoothstep(.5*e.z,.0,e.x)*step(.35,e.z),p=max(A,max(.75*B,.5*E));
   h=.8-.6*p+.22*(k.b-.5)+.1*(n(u*2.).b-.5);c=mix(vec3(1.05,1.03,1.),vec3(.7,.58,.5),p*p)*(.95+.1*k.b)*(.95+.1*fr(u*2.));`,
  yaprak: `h=.05;c=vec3(.42,.52,.42);for(int i=0;i<9;i++){float z=float(i);mat2 M=i%4==0?mat2(1,0,0,1):i%4==1?mat2(1,1,-1,1):i%4==2?mat2(1,-1,1,1):mat2(0,1,-1,0);vec4 a=y2(M*u+z*.137);float H=a.x*(.25+.065*z+.2*a.z);if(H>h){h=H;c=mix(vec3(.76,.88,.68),vec3(1.24,1.14,.9),a.w)*(.56+.06*z)*(.82+.24*a.x);}}`,
  duz: `float g=fr(u);h=.5+.1*(g-.5);c=vec3(.975+.05*g)*(.985+.03*fc(u));`,
  kaldirim: `vec4 a=w(u*3.);vec2 e2=abs(u-.5)-.5+.05;float e=.045-length(max(e2,0.))-min(max(e2.x,e2.y),0.)+(nl(u*3.,2.).g-.5)*.006,b=smoothstep(.0,.012,e),ic=smoothstep(.0,.045,e),p=smoothstep(.22,.1,a.x)*step(.84,a.z),g=fr(u);h=mix(.05,.62+.28*ic-.2*p+.06*(g-.5),b);c=vec3(.92+.13*g)*(1.-.18*p)*(.97+.05*fc(u*2.));c*=1.+.1*(1.-ic)*(u.y>.5?1.:-1.);c=mix(vec3(.8,.7,.68),c,b);`,
  catlak: `vec2 d=.1*(nl(u,2.).rg-.5)+.025*(nl(u*5.,1.).rg-.5);vec4 a=v(u+d);float m=smoothstep(.5,.6,nl(u,4.).r),t=smoothstep(.022,.006,a.y)*m;h=1.-t;c=vec3(1.-.5*t);`
};
const PASS1 = `precision highp float;in vec2 u;out vec4 o;uniform sampler2D tN,tW,tV,tC,tY;uniform float uK;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 n(vec2 p){return texture(tN,p);}vec4 w(vec2 p){return texture(tW,p);}vec4 v(vec2 p){return texture(tV,p);}vec4 nl(vec2 p,float l){return textureLod(tN,p,l);}
float fr(vec2 p){float x=nl(p,3.).r;return .34*smoothstep(.37,.46,x)+.33*smoothstep(.49,.55,x)+.33*smoothstep(.59,.67,x);}float fc(vec2 p){return nl(vec2(p.x,p.y*7.)+.13,1.5).g;}
vec4 y1(vec2 p){return texture(tC,p);}vec4 y2(vec2 p){return texture(tY,p);}
void main(){vec3 c=vec3(1.);float h=.5;int k=int(uK+.5);switch(k){${Object.keys(KAT).map((a, i) => `case ${i}:{${TARIF[a]}}break;`).join('\n')}}
o=vec4(sqrt(clamp(c,0.,4.))*.5,clamp(h,0.,1.));}`;
const PASS2 = `precision highp float;in vec2 u;out vec4 o;uniform highp sampler2DArray tA;uniform float uK,uE;uniform vec4 uP;
float H(vec2 p){return textureLod(tA,vec3(p,uK),0.).a;}
void main(){float a=H(u),x=H(u-vec2(uE,0.))-H(u+vec2(uE,0.)),y=H(u-vec2(0.,uE))-H(u+vec2(0.,uE));vec2 s=vec2(x,y)*uP.y/(uP.x*2.*uE);float m=0.;for(int i=0;i<8;i++){float t=float(i)*.785;m+=H(u+vec2(cos(t),sin(t))*uE*5.);}
o=vec4(clamp(s*.33+.5,0.,1.),mix(uP.w,uP.z,a),smoothstep(.08,.42,a)*clamp(1.-(m/8.-a)*1.4,0.,1.));}`;

const VS = 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const doku = { uA: { value: null }, uB: { value: null } };
const mk = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fragmentShader.replace('precision highp float;', 'precision highp float;precision highp sampler2DArray;'), uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });

// Doku dizisini uretir. n: kenar (512 / 256). Golgelendiriciler arkada derlenir; hazir olunca tek seferde cizilir
let sira = 0;
export async function dokuUret(renderer, n = 512, aniso = 4) {
  const my = ++sira, sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const T = () => ({ value: null }), m0 = mk(BASE, { uK: { value: 0 } }), m1 = mk(PASS1, { tN: T(), tW: T(), tV: T(), tC: T(), tY: T(), uK: { value: 0 } }), m2 = mk(PASS2, { tA: T(), uK: { value: 0 }, uE: { value: 1 / n }, uP: { value: new THREE.Vector4() } });
  const t0 = performance.now(), info = doku.info = {}; { // hedef dokuyken derlenir: ekrana gore derlenen program cizimde kullanilmiyor, hepsi bir kez daha (bekleterek) derleniyordu
    const h = new THREE.WebGLRenderTarget(4, 4), eski = renderer.getRenderTarget(), L = []; for (const m of [m0, m1, m2]) { quad.material = m; renderer.setRenderTarget(h); L.push(renderer.compileAsync(sc, cam)); } renderer.setRenderTarget(eski); await Promise.all(L); h.dispose(); if (my !== sira) return; }
  const t1 = performance.now(); info.adim = []; const zam = () => info.adim.push(Math.round(performance.now() - t1)); const old = renderer.getRenderTarget(), half = { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true };
  const auto = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate; renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
  const draw = (m, rt, l) => { quad.material = m; renderer.setRenderTarget(rt, l); renderer.render(sc, cam); };
  const base = [0, 1, 2, 3, 4].map(k => { const rt = new THREE.WebGLRenderTarget(512, 512, half); m0.uniforms.uK.value = k; draw(m0, rt); return rt; });
  zam(); const arr = () => { const rt = new THREE.WebGLArrayRenderTarget(n, n, KS, { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: aniso }); rt.texture.wrapS = rt.texture.wrapT = THREE.RepeatWrapping; rt.texture.anisotropy = aniso; return rt; }, A = arr(), B = arr();
  m1.uniforms.tN.value = base[0].texture; m1.uniforms.tW.value = base[1].texture; m1.uniforms.tV.value = base[2].texture; m1.uniforms.tC.value = base[3].texture; m1.uniforms.tY.value = base[4].texture; m2.uniforms.tA.value = A.texture; const K = Object.values(KAT);
  // Mip zinciri yalniz son katmandan sonra kurulur
  for (const [rt, m] of [[A, m1], [B, m2]]) { renderer.initRenderTarget(rt); for (let i = 0; i < KS; i++) { rt.texture.generateMipmaps = i === KS - 1; m.uniforms.uK.value = i; if (m === m2) m.uniforms.uP.value.set(...K[i]); draw(m, rt, i); } zam(); }
  renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = need; for (const b of base) b.dispose(); for (const m of [m0, m1, m2]) m.dispose(); quad.geometry.dispose();
  doku.rt?.forEach(r => r.dispose()); doku.rt = [A, B]; doku.uA.value = A.texture; doku.uB.value = B.texture; info.derle = Math.round(t1 - t0); info.ciz = Math.round(performance.now() - t1);
}
