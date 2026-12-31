// Kure goruntusu: butun koseler golgelendiricide bukulur (hesap: shared/kure.js). Tek yerden, ShaderChunk'lara girer; hazir ve kendi
// malzemelerimiz, golge haritasi, cim, parcacik hepsi buradan gecer. Elde tutulan alet ve gok bukulmez.
//   kure: su anki kure {cx, cz, R, H (gozun yuksekligi), taban}. kur(cam, S) her karede bir kez, cizimden once cagrilir.
//   ekran(x,y,z,o): duz haritadaki nokta -> bukulmus yer (o.project(cam) ile ekrana cevrilir)
//   gorunur(x,y,z,r): duz haritadaki kure, son kamerada gorunur mu (kesik piramit + ufuk)
//   nisan(world, goz, yaw, pitch, menzil, adim, R): bakis isini bukulmus uzayda dumduz gider, vurus duz haritada ve yerel eksenlerle doner
import * as THREE from 'three';
import { BOY, GLSL, buk, ac, bukYon, sarf, sark, kureR } from '../shared/kure.js';
export { BOY, sarf, sark, buk, ac, bukYon, kureR };
const { sin, cos, min, max, sqrt, acos, asin, atan2, abs } = Math;

// Duz nesne (Vector4 degil): three, hazir malzemelerin uniform'larini kopyalarken bunu paylasilan haliyle birakir. w = 0: bukme kapali
// uKure1, uKure2: yakin ve uzak golge haritasi cizildigi andaki kure. Haritalar seyrek yenilenir; golge aramasi o anki bukulmeye gore yapilir ki golgeler yururken kaymasin
export const uKure = { value: { x: 0, y: 0, z: 900, w: 0 } }, uKure1 = { value: { x: 0, y: 0, z: 900, w: 0 } }, uKure2 = { value: { x: 0, y: 0, z: 900, w: 0 } };
// uEri.x: final. Oyuncudan bu kadar metre uzaga dek kabuk erir, cekirdegin icine coker (0: kapali)
export const uEri = { value: { x: 0, y: 0 } };
for (const L of Object.values(THREE.ShaderLib)) { L.uniforms.uEri = uEri; L.uniforms.uKure = uKure; L.uniforms.uKure1 = uKure1; L.uniforms.uKure2 = uKure2; }

// LOD gecisi: vSol 0 = dolu, + : beliren (0..1), - : silinen. Titrek desen; iki hal birbirini tam doldurur
export const KOSE = '#define KURE_VM\nflat varying float vSol;\n', PARCA = `flat varying float vSol;
void solma(){if(vSol!=0.){float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(vSol>0.?n>=vSol:n<-vSol)discard;}}
`;
const K = THREE.ShaderChunk;
if (!K.common.includes('uKure')) {
  K.common += `
#ifndef KURE_G
#define KURE_G
uniform vec4 uKure1,uKure2;
uniform vec2 uEri;
${GLSL}
vec3 bukG(vec4 K,vec3 p){if(K.w<=0.)return p;vec2 d=p.xz-K.xy;d-=K.w*floor(d/K.w+.5);float s=length(d),t=min(s/K.z,3.14159265),h=sin(t*.5),k=s>1e-4?(K.z+p.y)*sin(t)/s:1.;return vec3(K.x+d.x*k,p.y*cos(t)-2.*K.z*h*h,K.y+d.y*k);}
#endif
`;
  K.normal_pars_vertex += '\n#ifndef FLAT_SHADED\n#define KURE_N\n#endif\n'; K.defaultnormal_vertex += '\n#define KURE_TN\n';
  // Cizim numarasinin ust 12 biti gecis kodu (havuz.js ciz)
  K.batching_pars_vertex = K.batching_pars_vertex.replace(/return float\( texelFetch\( batchingIdTexture, ivec2\( x, y \), 0 \)\.r \);\s*\}/, `return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r & 0xFFFFFu );
	}
	float kureSol( const in int i ) { int s = textureSize( batchingIdTexture, 0 ).x; int k = int( texelFetch( batchingIdTexture, ivec2( i % s, i / s ), 0 ).r >> 20 ); return k > 2048 ? float( 2048 - k ) / 2048. : float( k ) / 2048.; }`);
  K.project_vertex = `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition; mvPosition.w = 1.0; // alt satirda gecis kodu tasinir
#endif
#ifdef KURE_VM
	#ifdef USE_BATCHING
		vSol = kureSol( gl_DrawID );
	#elif defined( USE_INSTANCING )
		vSol = instanceMatrix[ 0 ][ 3 ];
	#else
		vSol = 0.0;
	#endif
#endif
vec3 kureD = ( modelMatrix * mvPosition ).xyz;
if ( uEri.x > 0.0 && kureD.y > -13.9 ) { float e = kureFark( kureD ).z + sin( kureD.x * .09 ) * 9. + sin( kureD.z * .13 + 2. ) * 7.; kureD.y = mix( -14.8, kureD.y, smoothstep( uEri.x - 26., uEri.x, e ) ); }
vec3 kureP = kureD;
if ( uKure.w > 0.0 ) {
	#if defined( KURE_TN ) || defined( KURE_N ) || defined( KURE_VM )
	{ vec3 d = kureFark( kureP ); if ( d.z > 1e-4 ) { // bukYon, goz eksenlerinde: yukari U ve merkezden disari A ekseni donuyor
		float t = min( d.z / uKure.z, 3.14159265 ), c = cos( t ), n = sin( t ); vec3 A = mat3( viewMatrix ) * vec3( d.x / d.z, 0.0, d.y / d.z ), U = viewMatrix[ 1 ].xyz, P = A * ( c - 1.0 ) - U * n, Q = A * n + U * ( c - 1.0 );
		#define KURE_DON(v) ( v + P * dot( v, A ) + Q * dot( v, U ) )
		#ifdef KURE_TN
			transformedNormal = KURE_DON( transformedNormal );
		#endif
		#ifdef KURE_N
			vNormal = KURE_DON( vNormal );
		#endif
		#ifdef KURE_VM
			vM = mat3( KURE_DON( vM[ 0 ] ), KURE_DON( vM[ 1 ] ), KURE_DON( vM[ 2 ] ) );
		#endif
	} }
	#endif
	kureP = buk( kureP ); mvPosition = viewMatrix * vec4( kureP, 1.0 );
} else mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`;
  K.worldpos_vertex = `
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( kureP, 1.0 );
#endif
`;
  K.shadowmap_vertex = K.shadowmap_vertex.replace('#if defined( USE_SHADOWMAP )', `#if defined( USE_SHADOWMAP )
	bool kureA = uKure.w > 0.0; vec3 kureS1 = kureA ? bukG( uKure1, kureD ) : kureP, kureS2 = kureA ? bukG( uKure2, kureD ) : kureP;`).replace('shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );', 'shadowWorldPosition = vec4( ( UNROLLED_LOOP_INDEX == 1 ? kureS2 : kureS1 ) + shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 1.0 );');
  // Sis gercek uzakliga gore: derinlige gore olsaydi bakis donunce ayni yerin sisi degisirdi
  K.fog_vertex = '#ifdef USE_FOG\n vFogDepth = length( mvPosition.xyz );\n#endif\n';
  THREE.ShaderLib.sprite.vertexShader = THREE.ShaderLib.sprite.vertexShader.replace('vec4 mvPosition = modelViewMatrix[ 3 ];', 'vec4 mvPosition = uKure.w > 0.0 ? viewMatrix * vec4( buk( modelMatrix[ 3 ].xyz ), 1.0 ) : modelViewMatrix[ 3 ];');
}

// --- Islemci tarafi ---
// a0: gozun ufkuna kadarki aci. Rc: gorusu kesen kurenin yaricapi (en alcak zemin: taban; karolar cizilirken bulunur)
// goz: gozun duz haritadaki yeri (LOD uzakliklari buradan). merkez verilirse kamera kurenin merkezinde degildir (uzaydan bakis)
export const kure = { cx: 0, cz: 0, R: 900, H: 1.6, taban: 0, Rc: 900, a0: 0, acik: false, goz: [0, 0, 0] };
const KM = [0, 0, 900], T = [0, 0, 0], ofs = [0, 0]; // ofs: haritaya geri alinmamis kamera konumunun farki
export function kur(cam, S, R = kureR(S), merkez = null) {
  const k = kure, p = cam.position, u = uKure.value, x = merkez ? merkez[0] : p.x, z = merkez ? merkez[1] : p.z, a = p.x - x, b = p.y + R, c = p.z - z, D = sqrt(a * a + b * b + c * c), e = acos(b / D); k.cx = KM[0] = sark(x); k.cz = KM[1] = sark(z); ofs[0] = x - KM[0]; ofs[1] = z - KM[1]; k.R = KM[2] = R; k.H = max(.01, D - R); k.Rc = R + min(0, k.taban); k.a0 = acos(min(1, k.Rc / (R + k.H))) + e; u.x = x; u.y = z; u.z = R; k.acik = true;
  if (e > 1e-6) ac(KM, p.x - ofs[0], p.y, p.z - ofs[1], k.goz); else { k.goz[0] = KM[0]; k.goz[1] = p.y; k.goz[2] = KM[1]; } return k;
}
export const ekran = (x, y, z, o) => { buk(KM, x, y, z, T); return o.set(T[0] + ofs[0], T[1], T[2] + ofs[1]); };
// Boyu S olanin rahat bakista asagi egilmesi (radyan): ufkun alcalmasi, S 3-25 arasinda yavasca devreye girer
export function ufukEgimi(S) { const pay = 1.06 + .19 * max(0, min(1, Math.log(S / 20) / Math.log(6))); let t = max(0, min(1, Math.log(S / 3) / Math.log(25 / 3))); t = t * t * (3 - 2 * t); const R = kureR(S); return t * pay * acos(R / (R + 1.55 * S)); }
// Yukseklik h'ye cikan bir seyin gorulebilecegi en uzak yay (m): gozun ufku + kendi ufku
export const ufuk = h => kure.R * (kure.a0 + sqrt(2 * max(0, h - min(0, kure.taban)) / kure.Rc));

// Kesik piramit: duz haritadaki kureyi alir, bukulmus yeriyle bakar. Kure acik degilse duz calisir
const F = new THREE.Frustum(), PV = new THREE.Matrix4();
export function gorus(cam) {
  cam.updateMatrixWorld(); F.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const L = F.planes.map(p => [p.normal.x, p.normal.y, p.normal.z, p.constant]), duz = !kure.acik, goz = cam.isPerspectiveCamera, ox = ofs[0], oz = ofs[1], R = kure.R;
  return (x, y, z, r) => {
    if (!duz) { if (goz) { const dx = sarf(x - KM[0]), dz = sarf(z - KM[1]), u = ufuk(y + r) + r; if (dx * dx + dz * dz > u * u) return false; } buk(KM, x, y, z, T); x = T[0] + ox; r = r * (1.02 + max(0, y + r) / R) + .1; y = T[1]; z = T[2] + oz; }
    for (let i = 0; i < 6; i++) { const p = L[i]; if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; } return true;
  };
}
let sonGor = null; export const gorKur = cam => (sonGor = gorus(cam)), gorunur = (x, y, z, r) => !sonGor || sonGor(x, y, z, r);

// three'nin kendi ayiklamasi (tek tek aglar, isim etiketleri) da bukulmus yere baksin
const DUZ = THREE.Mesh.prototype.intersectsFrustum, SF = new THREE.Sphere(), bukKure = (s, m) => { s.applyMatrix4(m); const y = s.center.y; ekran(s.center.x, y, s.center.z, s.center); s.radius = s.radius * (1.02 + max(0, y + s.radius) / kure.R) + .1; return s; };
THREE.Mesh.prototype.intersectsFrustum = function (f) { if (!uKure.value.w) return DUZ.call(this, f); const g = this.geometry; if (this.boundingSphere === null) this.computeBoundingSphere(); if (g.boundingSphere === null) g.computeBoundingSphere(); return f.intersectsSphere(bukKure(SF.copy(this.boundingSphere || g.boundingSphere), this.matrixWorld)); };
const DUZS = THREE.Sprite.prototype.intersectsFrustum; THREE.Sprite.prototype.intersectsFrustum = function (f) { if (!uKure.value.w) return DUZS.call(this, f); SF.center.set(0, 0, 0); SF.radius = .75; return f.intersectsSphere(bukKure(SF, this.matrixWorld)); };

// Bakis isini. goz: duz haritada (kurenin merkezi onun ayak ucu).
// Donen: {ground | obj | plate, t, p: duz nokta, g: goruntudeki (bukulmus) nokta, d: bukulmus bakis, f, yaw, pitch: vurus noktasinin yerel eksenlerinde}
export function nisan(world, goz, yaw, pitch, menzil, adim, R) {
  const M = [goz[0], goz[2], R], cp = cos(pitch), d = [-sin(yaw) * cp, sin(pitch), -cos(yaw) * cp], q = [0, 0, 0], G = 16, yer = t => [goz[0] + d[0] * t, goz[1] + d[1] * t, goz[2] + d[2] * t]; let liste = null, lx = 0, lz = 0, prev = 0;
  const at = t => {
    ac(M, goz[0] + d[0] * t, goz[1] + d[1] * t, goz[2] + d[2] * t, q); if (!liste || max(abs(sarf(q[0] - lx)), abs(sarf(q[2] - lz))) > G) { lx = q[0]; lz = q[2]; liste = world.near(lx, lz, G + 1); } return world.hit(q[0], q[1], q[2], liste);
  };
  for (let t = adim * .5; t <= menzil; t += adim) {
    const h = at(t); if (!h) { prev = t; continue; } let a = prev, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (at(m)) b = m; else a = m; }
    const s = at(b) || h, p = q.slice(), f = bukYon(M, p[0], p[2], d, -1); return { ...s, t: b, p, g: yer(b), d, f, yaw: atan2(-f[0], -f[2]), pitch: asin(max(-1, min(1, f[1]))) };
  }
  return null;
}

// Elde tutulanlar (kameranin cocuklari) bukulmez: en once cizilirler, iki bekci nesne aradaki uniform'u degistirir.
// Bekcilerin malzemesi kendine ozel oldugundan three siradaki malzemenin uniform'larini yeniden yollar
export class Eldeki {
  constructor(scene, cam) {
    this.cam = cam; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    for (const [sira, w] of [[-30, 0], [-10, BOY]]) { const G = new THREE.Group(); G.renderOrder = sira; for (const t of [false, true]) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: t, depthWrite: false, depthTest: false, fog: false })); m.frustumCulled = false; m.renderOrder = sira; m.onBeforeRender = () => { uKure.value.w = w; }; G.add(m); } scene.add(G); }
  }
  sirala() { this.cam.traverse(o => { if (o !== this.cam) o.renderOrder = -20; }); }
}
