// Alet yetenekleri, Şeker (para birimi) ve dükkân. Tablolar ve yazilar ortak; dogrulama sunucuda (yetenek.js), goruntu js/yetenek.js'te.
// Ayarlar boya (S) ya da lokma yaricapina (r) orandir. Diziler [1., 2., 3.] basamak icindir.
import { TOOLS } from './rules.js';
const { max, min, round, cbrt } = Math;

// tus: dokun (bas gec) | basili (tuttukca surer, sure kadar) | sarj (basili tut, birakinca)
// bekle: yeniden dolma (sn); basili olanlarda kullanilan sure kadari sayilir
export const YET = {
  catal: { ad: 'Zıpkın', tus: 'dokun', bekle: [7, 6, 5], menzil: [8, 11, 15], kat: [1.5, 1.7, 2], not: 'Çatalı uzağa fırlat. Küçük şeyler ipin ucunda ağzına gelir, büyüklerden koca bir parça kopar.', arti: ['Daha uzağa gider, daha çok koparır', 'Ufuktaki her şey menzilde'] },
  kasik: { ad: 'Mancınık', tus: 'sarj', bekle: [6, 5, 4], guc: [1, 1.35, 1.75], not: 'Kaşığı yere saplayıp ger, bırakınca baktığın yöne fırla.', arti: ['Daha uzağa fırlatır', 'En uzağa fırlatır, indiğin yeri de kaşıklar'] },
  servis: { ad: 'Uzun dilim', tus: 'dokun', bekle: [10, 9, 8], boy: [6, 8, 11], not: 'Dev bir bıçak iner, önünden boydan boya bir pasta dilimi çıkarır.', arti: ['Dilim uzar', 'Dilim yolun karşısına kadar uzar'] },
  spatula: { ad: 'Tepetaklak', tus: 'dokun', bekle: [7, 6, 5], kat: [1, 1.3, 1.65], not: 'Baktığın şeyi havaya at. Düşerken bir daha bas: tam zamanında kaparsan hemen yenisini atabilirsin.', arti: ['Daha büyük şeyleri kaldırır', 'Evin damını bile çevirir'] },
  pizza: { ad: 'Sür-kes', tus: 'basili', sure: [6, 8, 10], bekle: [9, 8, 7], en: [1, 1.55, 1.35], cift: [0, 0, 1], hiz: [1.35, 1.45, 1.6], not: 'Basılı tutup yürü ya da sürükle. Teker yuvarlanır, arkanda boydan boya bir yarık kalır.', arti: ['Daha geniş teker, daha uzun yol', 'Çift teker, tam gaz'] },
  dondurma: { ad: 'Top yağmuru', tus: 'dokun', bekle: [14, 13, 12], n: [5, 7, 10], not: 'Baktığın yere gökten dondurma topları yağar, düşen her top yerden bir parça koparıp ağzına seker.', arti: ['Yedi top', 'On top, tam külah'] },
  burgu: { ad: 'Matkap', tus: 'basili', sure: [2.6, 3.4, 4.4], bekle: [12, 11, 10], kat: [1.25, 1.5, 1.8], not: 'Basılı tut, baktığın yöne dibe kadar del. Duvarda tünel açar.', arti: ['Daha geniş delik, daha uzun matkap', 'En geniş delik'] },
  kepce: { ad: 'Süpürme', tus: 'dokun', bekle: [10, 9, 8], aci: [150, 210, 360], kat: [1.1, 1.25, 1.4], not: 'Kepçeyi yarım daire savur. Önündeki ufak tefek ne varsa toplanır.', arti: ['Daha geniş savuruş', 'Tam tur döner'] },
  cirpici: { ad: 'Hortum', tus: 'basili', sure: [3, 4, 5], bekle: [16, 14, 12], menzil: [6, 8, 11], cek: [.5, .7, .9], not: 'Baktığın yerde bir hortum döner. Ayağı yere sağlam basmayan her şey ağzına uçar.', arti: ['Daha büyük hortum', 'Arabalar bile havalanır'] },
  yildiz: { ad: 'Meteor', tus: 'dokun', bekle: [16, 14, 12], kat: [2, 2.4, 2.9], not: 'Göğe sıçra, baktığın yere yıldız gibi çakıl.', arti: ['Daha büyük yıldız', 'Dev yıldız'] },
  pence: { ad: 'Çekiş', tus: 'sarj', bekle: [12, 11, 10], kat: [1.6, 1.85, 2.2], not: 'İki elle tut, gerilsin. Çubuk yeşile gelince bırak, koca parçayı kökünden sök.', arti: ['Daha büyük parça', 'Binanın yarısı elinde kalır'] },
  altin: { ad: 'Ziyafet', tus: 'dokun', sure: [10, 13, 16], bekle: [75, 65, 55], kat: [1.4, 1.55, 1.7], hizli: 1.25, not: 'Sofra kurulur: kısa bir süre herkesin çatalı altına döner, lokmalar büyür.', arti: ['Daha uzun, daha bol', 'Kimse sofradan kalkamaz'] }
};
export const BASAMAK = 3;
// Bedeller Şeker ile: acma, 2. ve 3. basamak
const AC = { catal: 60, kasik: 90, servis: 130, spatula: 190, pizza: 260, dondurma: 350, burgu: 460, kepce: 600, cirpici: 780, yildiz: 1000, pence: 1300, altin: 1700 };
export const bedel = (id, basamak) => basamak >= BASAMAK ? Infinity : round(AC[id] * [1, 1.6, 2.8][basamak] / 10) * 10;
export const yetOf = tool => YET[TOOLS[tool]?.id];
export const PENCE = [.85, 1.15];  // Çekiş: yesil bolge (sn)
export const SPAT = { ucus: 1.05, bas: .6, son: 1.2 }; // Tepetaklak: havada kalma, kapma penceresi (sn)

// Kisa omurlu esyalar. sure: saniye
const fiyat = (n, S) => round(n * (1 + (S - 1) / 9) / 5) * 5; // boy buyudukce kazanc da artar
export const ESYA = {
  enerji: { ad: 'Enerji şekeri', sure: 60, bedel: S => fiyat(30, S), not: 'Bir dakika daha hızlı yer ve koşarsın.', hiz: 1.3, bilek: 1.3 },
  dev: { ad: 'Dev kurabiye', sure: 45, bedel: S => fiyat(60, S), not: '45 saniye lokmaların çok daha büyük olur.', kat: 1.25 },
  balon: { ad: 'Balon sakız', sure: 60, bedel: S => fiyat(25, S), not: 'Bir dakika boyunca çok yükseğe zıplar, süzülerek inersin.' },
  bilet: { ad: 'Seyahat bileti', bedel: S => fiyat(20, S), not: 'Bir arkadaşının yanına ya da istediğin bölgeye git.' },
  konfeti: { ad: 'Konfeti topu', bedel: () => 10, not: 'Hiçbir işe yaramaz. Herkes görür.' }
};

// --- Kazanc ------------------------------------------------------------------
export const SEKER = { insan: 3, hayvan: 4, arac: 8, tren: 30, ucak: 60, gemi: 25, yan: 40, hikaye: 120, olay: 80, kiraz: 25, rozet: 30, yeniLezzet: 10, seri: 6, kaos: 25, kapis: 6 };
// Bir nesne bitirince: buyuk nesne cok, ayak altinda ezilen kirinti az
export const nesneSeker = (v, S) => { const e = cbrt(max(0, v)); return min(150, e * 2.2) * min(1, .15 + e / S * 2.2); };
