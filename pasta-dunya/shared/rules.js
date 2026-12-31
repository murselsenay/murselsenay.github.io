// Denge ayarlari. Oyunun temposunu degistirmek icin bakilacak yer burasi.
export const MAX_PLAYERS = 8;
export const FINISH = .95;          // Pastanin bu kadari yenince oyun biter
export const MAX_SIZE = 64;          // ilk kasabada; haritanin kendi siniri world.max

// Boy = yenen hacmin (arti gorev primlerinin) fonksiyonu: V = A (S^q - 1). Dunya (kind 7, en buyuk boy 120): son boya dunyanin yarisi yenince varilir. Kind 6 (160) ve eski kayitlar kendi egrisinde kalir
const DUNYA = [3, 3.3], YAVAS = [2, 3], ESKI = [1.55, 3.12], egri = most => most >= 150 ? YAVAS : most >= 100 ? DUNYA : ESKI;
export const sizeFor = (v, most = 160) => { const [A, Q] = egri(most); return Math.min(most, Math.pow(1 + Math.max(0, v) / A, 1 / Q)); };
export const volumeFor = (s, most = 160) => { const [A, Q] = egri(most); return A * (Math.pow(s, Q) - 1); };
export const KCAL = 350;            // 1 m3 pasta

export const PACES = {
  hizli: { name: 'Hızlı', bite: .19, note: '4 kişi ~1,5 saat' },
  normal: { name: 'Normal', bite: .15, note: '4 kişi ~2,5 saat' },
  uzun: { name: 'Uzun', bite: .12, note: '4 kişi 4+ saat' }
};

// at: acildigi boy, time: saniye, depth: isirigin merkezi yuzeyden ne kadar iceride, tarz: el hareketi (hero.js). Isirik sekilleri iz.js'te
export const TOOLS = [
  { id: 'catal', name: 'Tatlı çatalı', at: 1, time: .95, depth: .3, tarz: 'sapla', hint: 'Dört dişi iz bırakır, lokmayı söker.' },
  { id: 'kasik', name: 'Çorba kaşığı', at: 1.5, time: .95, depth: .35, tarz: 'kasikla', hint: 'Pürüzsüz, uzun oval bir oyuk.' },
  { id: 'servis', name: 'Pasta bıçağı', at: 2.2, time: 1, depth: .35, tarz: 'dilim', hint: 'Boydan boya uzun, düz bir dilim keser.' },
  { id: 'spatula', name: 'Spatula', at: 3.4, time: 1, depth: .5, tarz: 'kaydir', hint: 'Altına girer, kare bir dilim kaldırır.' },
  { id: 'pizza', name: 'Pizza kesici', at: 5, time: 1, depth: 1, tarz: 'yuvarla', hint: 'İleri doğru ince, uzun bir yarık açar.' },
  { id: 'dondurma', name: 'Dondurma kaşığı', at: 7.5, time: 1.05, depth: .5, tarz: 'kasikla', hint: 'Derin, yuvarlak bir top çıkarır.' },
  { id: 'burgu', name: 'Elma oyacağı', at: 11, time: 1.1, depth: 1.6, tarz: 'burgu', hint: 'Döne döne girer, uzun bir silindir çeker.' },
  { id: 'kepce', name: 'Kepçe', at: 17, time: 1.1, depth: .6, tarz: 'kasikla', hint: 'Kocaman bir çukur kazar.' },
  { id: 'cirpici', name: 'Çırpıcı', at: 26, time: 1.05, depth: .4, tarz: 'burgu', hint: 'Telleri yüzeyi geniş geniş tırmıklar.' },
  { id: 'yildiz', name: 'Yıldız kalıbı', at: 38, time: 1.1, depth: .6, tarz: 'bastir', hint: 'Yıldız biçiminde lokma koparır.' },
  { id: 'pence', name: 'Et pençesi', at: 58, time: 1.05, depth: .5, tarz: 'sapla', hint: 'Beş derin tırnak izi bırakır.' },
  { id: 'altin', name: 'Altın çatal', at: 88, time: 1, depth: .5, tarz: 'sapla', hint: 'Çatalın devi. Pastanın sonunu getirir.' }
];

export const RANKS = 8;
export const UPGRADES = {
  cene: { name: 'Çene', note: 'Daha geniş lokma', per: .04 },
  bilek: { name: 'Bilek', note: 'Daha hızlı yeme', per: .055 },
  kol: { name: 'Kol', note: 'Daha uzağa erişim', per: .1 },
  bacak: { name: 'Bacak', note: 'Daha hızlı yürüme', per: .12 },
  zipla: { name: 'Yay', note: 'Daha yükseğe zıplama', per: .2 },
  damak: { name: 'Damak', note: 'Lezzet serisi daha çok büyütür', per: .01 }
};
export const freshUpgrades = () => ({ cene: 0, bilek: 0, kol: 0, bacak: 0, zipla: 0, damak: 0 });

// Herkes ayni anda puan kazanir: 24'u boydan, gerisi gorevlerden ve altin kirazlardan. Butun yukseltmeler 48 puan
export const MILESTONES = Array.from({ length: 24 }, (_, i) => +(1.12 * Math.pow(100, i / 23)).toFixed(2));
export const pointsAt = s => { let n = 0; while (n < MILESTONES.length && s >= MILESTONES[n]) n++; return n; };
export const spent = u => Object.keys(UPGRADES).reduce((n, k) => n + (u[k] || 0), 0);
const lv = (u, k) => (u[k] || 0) * UPGRADES[k].per;

// Buyudukce lokma boya gore kuculur; 20 boydan sonra yeniden acilir, yoksa dunyanin son yarisi saatler surer (araclar/tempo.js ile olculur)
const appetite = s => .2 + .9 / (1 + (s - 1) / 11) + .2 * Math.min(1, Math.max(0, (s - 20) / 100));
// Kalabalikta herkesin lokmasi biraz kuculur: 4 kisi, tek kisinin ~1.8 kati hizli bitirir.
const crowd = n => Math.pow(Math.max(1, n), -.2);
export const biteRadius = (s, pace, u, n = 1) => s * PACES[pace].bite * appetite(s) * crowd(n) * (1 + lv(u, 'cene'));
export const biteTime = (tool, u) => TOOLS[tool].time / (1 + lv(u, 'bilek'));
export const reachOf = (s, u) => s * 2.35 * (1 + lv(u, 'kol'));
export const speedOf = (s, u) => 3.6 * Math.pow(s, .9) * (1 + lv(u, 'bacak'));
export const jumpOf = u => .95 * (1 + lv(u, 'zipla'));
// Lezzet serisi: ust uste degisik lezzet yedikce (en cok 5) lokma daha cok buyutur
export const seriKat = (n, u) => 1 + Math.min(5, n) * (.02 + lv(u, 'damak'));
export const EYE = 1.55;

export const FLAVORS = [
  // ad, sunger, krema, recel
  ['Kırmızı kadife', 0x8e1522, 0xfff1dc, 0xd8344a],
  ['Çikolatalı', 0x4a2412, 0xf3dcc0, 0x2a120a],
  ['Limonlu', 0xf2cf52, 0xfffbe6, 0xffe98a],
  ['Fıstıklı', 0x8fae48, 0xf7f7dc, 0x5f8428],
  ['Vanilyalı', 0xeecb8a, 0xfffaf0, 0xe0a24c],
  ['Yaban mersinli', 0x7d6bb8, 0xf4efff, 0x3b2f86],
  ['Karamelli', 0xc07a35, 0xffe7c2, 0x8a4712],
  ['Kahveli', 0x76492a, 0xf1dfc8, 0x3a1f10],
  ['Çilekli', 0xf2909e, 0xfff3f3, 0xd92745],
  ['Portakallı', 0xf29a3a, 0xfff2da, 0xe0641a],
  ['Hindistan cevizli', 0xf6ecd8, 0xffffff, 0xe9d4a8],
  ['Naneli', 0x8fd6bd, 0xf4fffb, 0x4a2a1c],
  ['Muzlu', 0xf6dc7a, 0xfffbe8, 0x7a4a22],
  ['Kurabiyeli', 0x3b3236, 0xf7f3ee, 0x1c1719],
  ['Tiramisu', 0x8b5a35, 0xfff1d2, 0x3c1d14],
  ['Kestaneli', 0x9a6a46, 0xf0dcc2, 0x5a2e18],
  ['Matcha', 0x7f9c45, 0xf6f8e2, 0x4d6b22],
  ['Vişneli', 0x542326, 0xfff0e4, 0xb0122e],
  ['Ballı', 0xd99a3c, 0xfff0cc, 0xa85f12],
  ['Böğürtlenli', 0x8a4a78, 0xf8ecf6, 0x431a4a]
];
