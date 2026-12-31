// Son islem: kose golgesi (SSAO), hafif parlama, film renkleri, kenar yumusatma. Sahne ic cozunurlukte (res) cizilir, ekrana keskinlestirilerek buyutulur
import * as THREE from 'three';

const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
// Ic cozunurluk hedef boyunu degistirmez: hepsi tam boyda durur, sol alt kosedeki uKe payi kullanilir. Boylece cozunurluk piksel piksel, sezdirmeden kayar
const KE = { value: new THREE.Vector2(1, 1) }, OKU = `uniform vec2 uKe;vec4 oku(sampler2D t,vec2 p){return texture2D(t,min(max(p,0.)*uKe,uKe-.5/vec2(textureSize(t,0))));}
`;
const pass = (kod, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: OKU + kod.replaceAll('texture2D(', 'oku('), uniforms: { ...uniforms, uKe: KE }, defines, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
// Tek bir bozuk piksel (NaN/sonsuz) kucultmelerde kareye buyur: her okumada temizlenir
const BOZ = 'bool boz(float x){return (floatBitsToUint(x)&0x7f800000u)==0x7f800000u;}', TEMIZ = BOZ + 'vec3 tz(vec3 c){return boz(c.r+c.g+c.b)?vec3(0.):clamp(c,0.,64.);}';
const T = () => ({ value: null }), V2 = () => ({ value: new THREE.Vector2() }), F = v => ({ value: v });

// Renk egrisi: parlaklar yumusakca sikisir ama renk solmaz (film yerine boya kutusu). Sonra hafif kontrast, soluk renklere doygunluk, golgeye mor, aydinliga bal
const FILM = `vec3 film(vec3 c){float p=max(c.r,max(c.g,c.b)),s=.56,k=1.-s,n=p<s?p:1.-k*k/(p+k-s);vec3 a=c*(n/max(p,1e-5)),b=mix(c,1.-k*k/(max(c,s)+k-s),step(s,c));a=mix(a,b,.45);a=mix(a,vec3(n),1.-1./(.07*max(p-n,0.)+1.));
 c=mix(a*12.92,1.055*pow(max(a,1e-5),vec3(.41667))-.055,step(.0031308,a));c=mix(c,c*c*(3.-2.*c),.22);float l=dot(c,vec3(.299,.587,.114)),d=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
 c=l+(c-l)*(1.+uCan*(1.-d)*smoothstep(1.02,.8,l));c+=mix(vec3(.004,-.001,.012),vec3(.012,.004,-.016),smoothstep(.1,.75,l))*(1.-smoothstep(.9,1.,l));return clamp(c,0.,1.);}`;

export class Post {
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad); this.res = 1; this.v = new THREE.Vector2();
    // Yari cozunurlukte 10 ornekli sarmal; komsu 4 pikselde farkli desen, birlestirmede derinlige bakarak yumusatilir
    this.ao = pass(`varying vec2 u;uniform highp sampler2D tD;uniform vec2 px;uniform float near,far,rad,tanY,asp;
// Derinlik hep tam pikselin ortasindan okunur; ara yerden okununca duz yuzeylerde cizgi cizgi golge cikiyordu
vec3 K(vec2 q);
${BOZ}
vec3 K(vec2 q){ivec2 s=ivec2(vec2(textureSize(tD,0))*uKe+.5),i=clamp(ivec2(floor(q*vec2(s)+.25)),ivec2(0),s-1);float d=texelFetch(tD,i,0).x,z=near*far/(far-d*(far-near));return vec3(((vec2(i)+.5)/vec2(s)*2.-1.)*vec2(tanY*asp,tanY)*z,z);}
void main(){vec3 p=K(u);float z=p.z,U=length(p);if(U>rad*230.){gl_FragColor=vec4(1.,z,0.,1.);return;}
 vec3 a=K(u+vec2(px.x,0.))-p,a2=p-K(u-vec2(px.x,0.)),b=K(u+vec2(0.,px.y))-p,b2=p-K(u-vec2(0.,px.y));
 if(abs(a2.z)<abs(a.z))a=a2;if(abs(b2.z)<abs(b.z))b=b2;vec3 n=cross(b,a);float nl=dot(n,n);if(boz(nl)||nl<=0.){gl_FragColor=vec4(1.,z,0.,1.);return;}n/=sqrt(nl);if(dot(n,p)>0.)n=-n;
 float s=0.,R=clamp(rad/(z*tanY)*.5,px.y*4.,.2);ivec2 q0=ivec2(gl_FragCoord.xy)&3;float r0=(float(int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5)[q0.x+4*q0.y])+.5)/16.;
 for(int i=0;i<N;i++){float k=(float(i)+r0)/float(N),t=float(i)*2.39996+r0*6.2832;vec2 q=u+vec2(cos(t)/asp,sin(t))*R*k;vec3 v=K(q)-p;float d2=dot(v,v),d=dot(v,n)-z*.002;s+=max(d,0.)/(d2+rad*rad*.012)*smoothstep(1.,.15,d2/(rad*rad*1.4));}
 float o=clamp(1.-s*rad*1.15/float(N),0.,1.);if(boz(o))o=1.;gl_FragColor=vec4(mix(o,1.,max(smoothstep(120.,230.,U/rad),1.-smoothstep(1.,2.3,U/rad))),z,0.,1.);}`, { tD: T(), px: V2(), near: F(.1), far: F(100), rad: F(.5), tanY: F(1), asp: F(1) }, { N: 10 });
    this.down = pass('varying vec2 u;uniform sampler2D tC;uniform vec2 px;' + TEMIZ + 'void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 s=min(tz(texture2D(tC,u+px*(vec2(i&1,i>>1)*2.-1.)).rgb),vec3(8.));c+=s*smoothstep(1.5,3.4,max(s.r,max(s.g,s.b)));}gl_FragColor=vec4(c*.25,1.);}', { tC: T(), px: V2() });
    this.blur = pass('varying vec2 u;uniform sampler2D tC;uniform vec2 px;void main(){vec3 c=texture2D(tC,u).rgb*.227;c+=(texture2D(tC,u+px*1.385).rgb+texture2D(tC,u-px*1.385).rgb)*.316;c+=(texture2D(tC,u+px*3.231).rgb+texture2D(tC,u-px*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { tC: T(), px: V2() });
    this.mix = pass(`varying vec2 u;uniform sampler2D tC,tA,tB,tB2;uniform vec2 px;uniform float warm,hurt,poz,uCan,uCiz;${FILM}${TEMIZ}
void main(){vec3 c=tz(texture2D(tC,u).rgb);
#ifdef TAM
 vec4 m=texture2D(tA,u);float s=m.x,w=1.,kn=0.;for(int i=0;i<12;i++){vec2 o=vec2(float(i&3)-1.5,float(i>>2)-1.)*1.25;vec4 q=texture2D(tA,u+px*o);float k=exp(-abs(q.y-m.y)/m.y*70.);s+=q.x*k;w+=k;kn+=step(m.y*1.05+.02,q.y);}
 s/=w;c*=1.-uCiz*smoothstep(1.,6.,kn)*smoothstep(90.,20.,m.y);float L=dot(c,vec3(.3,.6,.1));s=mix(s,1.,.45*smoothstep(.35,1.6,L));c*=mix(vec3(.36,.27,.34),vec3(1.),s);c+=texture2D(tB,u).rgb*.14+texture2D(tB2,u).rgb*vec3(.26,.21,.17);
#endif
 c=film(c*poz);vec2 v=u-.5;c*=1.-.1*smoothstep(.25,1.2,dot(v,v)*2.4);c*=mix(vec3(1.),vec3(1.015,1.,.98),warm);c=mix(c,vec3(.7,.08,.1),hurt*smoothstep(.1,.6,dot(v,v)*2.));
 // 8 bitte bantlasma olmasin diye cok ince kum
 float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));c+=(n-.5)/255.;gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));}`, { tC: T(), tA: T(), tB: T(), tB2: T(), px: V2(), warm: F(.5), hurt: F(0), poz: F(.8), uCan: F(.34), uCiz: F(.32) });
    // Kenar yumusatma (FXAA) + dusuk ic cozunurlukte keskin buyutme
    this.fx = pass(`varying vec2 u;uniform sampler2D tC;uniform vec2 px;uniform float kes;
void main(){vec4 M=texture2D(tC,u);float a=texture2D(tC,u+vec2(-.5,-.5)*px).a,b=texture2D(tC,u+vec2(.5,-.5)*px).a,c=texture2D(tC,u+vec2(-.5,.5)*px).a,d=texture2D(tC,u+vec2(.5,.5)*px).a,lo=min(M.a,min(min(a,b),min(c,d))),hi=max(M.a,max(max(a,b),max(c,d)));vec3 o=M.rgb;
 if(hi-lo>max(.045,hi*.11)){vec2 r=vec2(c+d-a-b,a+c-b-d);float e=max((a+b+c+d)*.03125,.0078),k=1./(min(abs(r.x),abs(r.y))+e);r=clamp(r*k,-6.,6.)*px;vec3 A=.5*(texture2D(tC,u-r*.1667).rgb+texture2D(tC,u+r*.1667).rgb),B=A*.5+.25*(texture2D(tC,u-r*.5).rgb+texture2D(tC,u+r*.5).rgb);float l=dot(B,vec3(.299,.587,.114));o=l<lo||l>hi?A:B;}
 else if(kes>0.){vec3 n=texture2D(tC,u+vec2(0.,px.y)).rgb+texture2D(tC,u-vec2(0.,px.y)).rgb+texture2D(tC,u+vec2(px.x,0.)).rgb+texture2D(tC,u-vec2(px.x,0.)).rgb;o=clamp(o+(o-n*.25)*kes,0.,1.);}
 gl_FragColor=vec4(o,1.);}`, { tC: T(), px: V2(), kes: F(.18) });
    const gl = renderer.getContext(); this.X = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.gpuMs = 0; this.n = 0; this.setup('orta');
  }
  // q: dusuk | orta | yuksek
  setup(q) { if (this.q === q) return; this.q = q; this.on = q !== 'dusuk'; this.samples = q === 'dusuk' ? 2 : 4; if (this.on) this.mix.defines.TAM = 1; else delete this.mix.defines.TAM; this.mix.needsUpdate = true; this.ao.defines.N = q === 'yuksek' ? 16 : 10; this.ao.needsUpdate = true; this.w = 0; }
  size(w, h) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h;
    for (const t of ['rt', 'ra', 'b1', 'b2', 'c1', 'c2', 'ld']) { this[t]?.depthTexture?.dispose(); this[t]?.dispose(); this[t] = null; }
    const H = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F', depthBuffer: false }, d = (k, o) => new THREE.WebGLRenderTarget(Math.max(1, w / k | 0), Math.max(1, h / k | 0), o);
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...H, depthBuffer: true, samples: this.samples, ...(this.on ? { depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) } : {}) }); this.ld = d(1, { depthBuffer: false });
    if (this.on) { this.ra = d(2, { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.b1 = d(4, H); this.b2 = d(4, H); this.c1 = d(14, H); this.c2 = d(14, H); }
  }
  ic() { const v = this.r.getDrawingBufferSize(this.v); this.size(v.x, v.y); const c = (n, k) => Math.min(1, Math.max(2, Math.round(n * k / 2) * 2) / n); KE.value.set(c(v.x, this.res), c(v.y, this.res)); for (const t of [this.rt, this.ld, this.ra, this.b1, this.b2, this.c1, this.c2]) if (t) t.viewport.set(0, 0, Math.max(1, Math.round(t.width * KE.value.x)), Math.max(1, Math.round(t.height * KE.value.y))); }
  // Derleme, asil cizimdeki hedefle ayni ayarda yapilsin
  warm() { this.ic(); this.r.setRenderTarget(this.rt); }
  draw(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  // Ekran karti suresi: arada bir kare olculur, cozunurluk ayari buna bakar
  sure(son) {
    if (!this.X) return; const gl = this.r.getContext(); if (son) { if (this.acik) { gl.endQuery(this.X.TIME_ELAPSED_EXT); this.acik = false; } return; }
    if (this.sorgu) { if (!gl.getQueryParameter(this.sorgu, gl.QUERY_RESULT_AVAILABLE)) return; const ms = gl.getQueryParameter(this.sorgu, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(this.sorgu); this.sorgu = null; if (!gl.getParameter(this.X.GPU_DISJOINT_EXT) && ms < 500) this.gpuMs += (ms - this.gpuMs) * (this.gpuMs ? .2 : 1); }
    if (this.olcme || this.n++ % 12) return; try { this.sorgu = gl.createQuery(); gl.beginQuery(this.X.TIME_ELAPSED_EXT, this.sorgu); this.acik = true; } catch { this.X = null; }
  }
  render(scene, camera, S, hedef = null) {
    const r = this.r, kx = KE.value;  this.ic(); this.sure(); r.setRenderTarget(this.rt); r.render(scene, camera);
    if (this.on) {
      const a = this.ao.uniforms; a.tD.value = this.rt.depthTexture; a.px.value.set(1 / this.ra.width / kx.x, 1 / this.ra.height / kx.y); a.near.value = camera.near; a.far.value = camera.far; a.rad.value = .45 * S; a.tanY.value = Math.tan(camera.fov * Math.PI / 360); a.asp.value = camera.aspect; this.draw(this.ao, this.ra);
      this.down.uniforms.tC.value = this.rt.texture; this.down.uniforms.px.value.set(1 / this.w / kx.x, 1 / this.h / kx.y); this.draw(this.down, this.b1); const B = this.blur.uniforms, go = (x, y, w, h, t) => { B.tC.value = x.texture; B.px.value.set(w / x.width / kx.x, h / x.height / kx.y); this.draw(this.blur, t); };
      go(this.b1, 0, 1, 0, this.b2); go(this.b2, 0, 0, 1, this.b1); go(this.b1, 0, 1, 0, this.c2); go(this.c2, 0, 0, 1, this.c1); go(this.c1, 0, 1.6, 0, this.c2); go(this.c2, 0, 0, 1.6, this.c1);
    }
    const m = this.mix.uniforms; m.tC.value = this.rt.texture; if (this.on) { m.tA.value = this.ra.texture; m.tB.value = this.b1.texture; m.tB2.value = this.c1.texture; m.px.value.set(1 / this.ra.width / kx.x, 1 / this.ra.height / kx.y); } this.draw(this.mix, this.ld);
    const x = this.fx.uniforms; x.tC.value = this.ld.texture; x.px.value.set(1 / this.w / kx.x, 1 / this.h / kx.y); x.kes.value = .12 + Math.min(.5, (1 - this.res) * 1.2); this.draw(this.fx, hedef); this.sure(true);
  }
}
