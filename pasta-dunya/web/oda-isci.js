// Oyunu kuranin tarayicisinda sunucu: oda.js burada, ekrandan ayri bir is parcaciginda calisir. Ag (WebRTC) sayfadadir (yol.js), arada ileti gider.
//   sayfadan: ac | bagla {id} | gelen {id, d} | koptu {id} | pong {id} | dolu {id, n} | disari
//   sayfaya : yolla {id, d} | kapat {id} | ping {id} | hazir | olmadi {s} | kayit {d}
{ const L = [], c = new MessageChannel(); c.port1.onmessage = () => { for (const [f, a] of L.splice(0)) f(...a); }; globalThis.setImmediate = (f, ...a) => { if (L.push([f, a]) === 1) c.port2.postMessage(0); }; }

const soketler = new Map();
class Soket { // 'ws' kutuphanesinin oda.js'in kullandigi kadari
  constructor(id) { this.id = id; this.readyState = 1; this.bufferedAmount = 0; this.k = {}; soketler.set(id, this); }
  on(ad, f) { (this.k[ad] ||= []).push(f); return this; }
  emit(ad, ...a) { for (const f of this.k[ad] || []) f(...a); }
  send(d) { if (this.readyState !== 1) return; if (typeof d !== 'string' && d.byteLength !== d.buffer.byteLength) d = d.slice(); this.bufferedAmount += d.length; postMessage({ t: 'yolla', id: this.id, d }); } // kopya gider: ayni paket birkac oyuncuya yollanabilir
  ping() { postMessage({ t: 'ping', id: this.id }); }
  close() { if (this.readyState !== 1) return; postMessage({ t: 'kapat', id: this.id }); this.bitti(); }
  terminate() { this.close(); }
  bitti() { if (this.readyState === 3) return; this.readyState = 3; soketler.delete(this.id); this.emit('close'); }
}

let oda = null, kasa = null; const erken = [];
function al(m) {
  const s = soketler.get(m.id);
  switch (m.t) {
    case 'bagla': oda.baglan(new Soket(m.id)); break;
    case 'gelen': if (!s) break; if (m.d.length > 4096) s.close(); else s.emit('message', m.d, typeof m.d !== 'string'); break; // oyuncudan gelen her ileti kucuktur
    case 'koptu': s?.bitti(); break;
    case 'pong': s?.emit('pong'); break;
    case 'dolu': if (s) s.bufferedAmount = m.n; break;
    case 'disari': kasa.disari().catch(e => { console.error(e); return null; }).then(d => postMessage({ t: 'kayit', d })); break;
  }
}
onmessage = async ({ data: m }) => {
  if (m.t !== 'ac') { if (oda) al(m); else erken.push(m); return; }
  try {
    const [O, K, G, H] = await Promise.all([import('../oda.js'), import('./kasa.js'), import('./golge.js'), import('./hazirla.js')]); kasa = await K.Kasa.ac(); oda = O; for (const e of erken.splice(0)) al(e); // bekleyen oyuncular hazirlik yuzdesini gorur
    await O.odaAc({ kasa, golge: new G.Golge(), hazirla: H.hazirla, deneme: m.deneme }); O.odaHazir(); postMessage({ t: 'hazir' });
  } catch (e) { console.error(e); postMessage({ t: 'olmadi', s: String(e?.message || e) }); }
};
