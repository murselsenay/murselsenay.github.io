import { golgeIsi, sirala } from '../golge-is.js';
import { hazirla } from './hazirla.js';
import { deflate } from './sikistir.js';

const al = sirala(golgeIsi({ hazirla, sikistir: deflate }), m => postMessage(m));
onmessage = e => al(e.data);
