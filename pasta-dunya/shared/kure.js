// Yuvarlak dunya. Hesap (oyma, carpisma, fizik) hep DUZ haritadadir; harita iki yonde de kendine baglanir (torus).
// Goruntu, kameranin ayak ucunu merkez alarak kureye bukulur. Yarim tur = PI * R oldugu icin dikis yeri hep gezegenin arkasindadir.
// Bu dosya sunucuda, iscide ve sayfada ayni sekilde calisir; three.js kullanmaz.
const { sin, cos, atan2, hypot, min, max, round, floor, log, exp, PI } = Math;

export const BOY = 1536, YARI = BOY / 2; // haritanin bir kenari (metre); koordinatlar [-YARI, YARI)
export const R0 = BOY / (2 * PI);        // gercek yaricap: ~244,5 m
const RK = 900, S1 = 2, S2 = 40;         // kucukken ufuk daha yumusak kivrilir, dev olunca gercek yaricapa iner

export const sarf = d => d - BOY * round(d / BOY);                    // iki nokta arasindaki en kisa fark
export const sark = v => v - BOY * floor((v + YARI) / BOY);           // koordinati haritaya geri al
export const mesafe = (x0, z0, x1, z1) => hypot(sarf(x1 - x0), sarf(z1 - z0));
// S boyundaki oyuncunun gordugu kurenin yaricapi
export function kureR(S) { let t = max(0, min(1, log(max(S, S1) / S1) / log(S2 / S1))); t = t * t * (3 - 2 * t); return exp(log(RK) + (log(R0) - log(RK)) * t); }

// Duz -> bukulmus. K: [cx, cz, R]
export function buk(K, x, y, z, o = [0, 0, 0]) {
  const dx = sarf(x - K[0]), dz = sarf(z - K[1]), s = hypot(dx, dz), R = K[2], t = min(s / R, PI), r = R + y, k = s > 1e-9 ? r * sin(t) / s : 1;
  o[0] = K[0] + dx * k; o[1] = r * cos(t) - R; o[2] = K[1] + dz * k; return o;
}
// Bukulmus -> duz (nisan alma: bakis isini bukulmus uzayda dumduz gider, carpisma duz haritada sorulur)
export function ac(K, x, y, z, o = [0, 0, 0]) {
  const X = x - K[0], Y = y + K[2], Z = z - K[1], h = hypot(X, Z), r = hypot(h, Y), k = h > 1e-9 ? atan2(h, Y) * K[2] / h : 1;
  o[0] = sark(K[0] + X * k); o[1] = r - K[2]; o[2] = sark(K[1] + Z * k); return o;
}
// (x,z) noktasindaki yerel eksenlere gore verilen yonu bukulmus uzaya cevir (isaret -1: tersi)
export function bukYon(K, x, z, v, isaret = 1, o = [0, 0, 0]) {
  const dx = sarf(x - K[0]), dz = sarf(z - K[1]), s = hypot(dx, dz); if (s < 1e-9) { o[0] = v[0]; o[1] = v[1]; o[2] = v[2]; return o; }
  const t = min(s / K[2], PI) * isaret, a = dx / s, b = dz / s, c = cos(t), n = sin(t), u = v[0] * a + v[2] * b, y = v[1], w = u * c + y * n - u;
  o[0] = v[0] + a * w; o[1] = y * c - u * n; o[2] = v[2] + b * w; return o;
}

// Golgelendirici tarafi. uKure: (cx, cz, R, BOY). Butun koseler dunya uzayinda buk() ile, normaller bukYon() ile gecmeli
export const GLSL = `
uniform vec4 uKure;
vec3 kureFark(vec3 p){vec2 d=p.xz-uKure.xy;d-=uKure.w*floor(d/uKure.w+.5);return vec3(d,length(d));}
vec3 buk(vec3 p){vec3 d=kureFark(p);float t=min(d.z/uKure.z,3.14159265),r=uKure.z+p.y,k=d.z>1e-4?r*sin(t)/d.z:1.;return vec3(uKure.x+d.x*k,d.z>1e-4?p.y*cos(t)-2.*uKure.z*sin(t*.5)*sin(t*.5):p.y,uKure.y+d.y*k);}
vec3 bukYon(vec3 p,vec3 v){vec3 d=kureFark(p);if(d.z<1e-4)return v;float t=min(d.z/uKure.z,3.14159265),c=cos(t),n=sin(t);vec2 a=d.xy/d.z;float u=dot(v.xz,a),w=u*c+v.y*n-u;return vec3(v.x+a.x*w,v.y*c-u*n,v.z+a.y*w);}
`;
