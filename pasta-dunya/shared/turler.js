// Butun turlerin toplandigi yer. types.js: ilk turler (eski kayitlar bunlarla oynatilir, DEGISTIRILMEZ)
import { TYPES } from './types.js';
import { ARAC } from './tur_arac.js';
import { YAPI } from './tur_yapi.js';
import { UFAK } from './tur_ufak.js';
import { BLENDER } from './tur_blender.js';
import { DOGAL } from './tur_dogal.js';
Object.assign(TYPES, ARAC, YAPI, UFAK, DOGAL, BLENDER);
export { TYPES };
