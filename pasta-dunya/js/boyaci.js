// Is parcacigi: turlerin boya tablolarini sirayla hesaplar
import { TYPES } from '../shared/turler.js';
import { hesap } from './boyahesap.js';
import { modelYukle } from '../shared/model.js';
onmessage = async ({ data }) => { for (const id of data) { let t = null; try { await modelYukle(TYPES[id]); t = hesap(id, TYPES[id]); } catch (e) { console.error('boyaci', id, e); } postMessage([id, t], t ? [t.tex.buffer, t.P.buffer] : []); await new Promise(r => setTimeout(r)); } };
