// Tarayicidan tarayiciya baglanti (WebRTC). Iki taraf birbirini herkese acik PeerJS bulusma sunucusunda bulur; oyun verisi oradan gecmez, dogrudan akar.
// Aktarma (TURN) sunucusu yok: iki tarafin agi da kati ise (bazi mobil ve sirket aglari) dogrudan yol kurulamaz. Veri sifrelidir (DTLS).
const AY = globalThis.PASTA_AG || {}; // deneme: {isaret, ice}
const ISARET = AY.isaret || 'wss://0.peerjs.com/peerjs', ICE = AY.ice || [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
export const rastgele = (n, H = 'abcdefghjkmnpqrstuvwxyz23456789') => Array.from(crypto.getRandomValues(new Uint8Array(n * 4)), b => b).filter(b => b < 256 - 256 % H.length).slice(0, n).map(b => H[b % H.length]).join('');

// Bulusma sunucusuna hat. surekli: koparsa yeniden baglanir (oyunu kuran). al(m): OFFER, ANSWER, CANDIDATE, EXPIRE
export class Isaret {
  constructor(id, jeton, { al, acik, koptu, surekli = false }) { Object.assign(this, { id, jeton, al, acik, koptu, surekli }); this.kapali = false; this.bagla(); }
  bagla() {
    const w = this.w = new WebSocket(`${ISARET}?key=peerjs&id=${encodeURIComponent(this.id)}&token=${encodeURIComponent(this.jeton)}&version=1.5.4`);
    w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.type === 'OPEN') { this.hazir = true; clearInterval(this.nabiz); this.nabiz = setInterval(() => this.yolla({ type: 'HEARTBEAT' }), 5000); this.acik?.(); } else if (m.type === 'ID-TAKEN' || m.type === 'ERROR') w.close(); else this.al(m); };
    w.onclose = () => { clearInterval(this.nabiz); this.hazir = false; if (this.kapali || this.w !== w) return; if (this.surekli) setTimeout(() => { if (!this.kapali) this.bagla(); }, 3000); else this.koptu?.(); };
  }
  yolla(m) { if (this.w.readyState === 1) this.w.send(JSON.stringify(m)); }
  kapat() { this.kapali = true; clearInterval(this.nabiz); this.w.close(); }
}

// Veri hatti: buyuk iletileri parcalar, tikanmayi gozler. Her parca: [u8 tur][veri]; tur: 0 yazi, 1 ikili, +2 devami var, 4 ping, 5 pong
const PARCA = 48 << 10, YUKSEK = 1 << 20;
export class Hat {
  // al(yazi | Uint8Array), bitti(), pong(), dolu(bekleyen bayt)
  constructor(pc, dc, enCok, olay) {
    Object.assign(this, { pc, dc, enCok, ...olay }); this.q = []; this.qb = 0; this.g = []; this.gb = 0; this.acik = true; this.son = performance.now(); dc.binaryType = 'arraybuffer'; dc.bufferedAmountLowThreshold = 256 << 10; dc.onbufferedamountlow = () => this.it();
    dc.onmessage = e => this.gel(new Uint8Array(e.data)); dc.onclose = dc.onerror = () => this.kes();
    pc.onconnectionstatechange = () => { const s = pc.connectionState; clearTimeout(this.saat); if (s === 'failed' || s === 'closed') this.kes(); else if (s === 'disconnected') this.saat = setTimeout(() => this.kes(), 10000); };
  }
  gel(b) {
    if (!this.acik || !b.length) return; const t = b[0]; this.son = performance.now(); if (t === 4) { this.koy(new Uint8Array([5])); return; } if (t === 5) { this.pong?.(); return; } if (t > 3) return;
    this.gb += b.length; if (this.gb > this.enCok) { this.kes(); return; } this.g.push(b.subarray(1)); if (t & 2) return;
    let d = this.g[0]; if (this.g.length > 1) { d = new Uint8Array(this.g.reduce((s, p) => s + p.length, 0)); let e = 0; for (const p of this.g) { d.set(p, e); e += p.length; } } this.g = []; this.gb = 0; this.al(t & 1 ? d.slice() : new TextDecoder().decode(d));
  }
  yolla(d) {
    if (!this.acik) return; const ikili = typeof d !== 'string', b = ikili ? d instanceof Uint8Array ? d : new Uint8Array(d) : new TextEncoder().encode(d);
    let e = 0; do { const n = Math.min(PARCA, b.length - e), p = new Uint8Array(n + 1); p[0] = (ikili ? 1 : 0) | (e + n < b.length ? 2 : 0); p.set(b.subarray(e, e + n), 1); this.koy(p); e += n; } while (e < b.length);
  }
  ping() { this.koy(new Uint8Array([4])); }
  koy(p) { this.q.push(p); this.qb += p.length; this.it(); }
  it() {
    if (!this.acik || this.dc.readyState !== 'open') return; try { while (this.q.length && this.dc.bufferedAmount < YUKSEK) { const p = this.q.shift(); this.qb -= p.length; this.dc.send(p); } } catch { this.kes(); return; }
    this.dolu?.(this.qb + this.dc.bufferedAmount); if (this.biter && !this.q.length) this.birak();
  }
  // Siradakiler gidince kapan
  kapat() { this.biter = true; this.it(); setTimeout(() => this.kes(), 4000); }
  birak() { try { this.dc.close(); } catch {} setTimeout(() => this.kes(), 1500); }
  kes() { if (!this.acik) return; this.acik = false; clearTimeout(this.saat); try { this.pc.close(); } catch {} this.bitti?.(); }
}
// Bulusma iletileri PeerJS'in tel bicimindedir (lib/negotiator.ts): sunucu baskasini gecirmez
const ileti = (type, dst, connectionId, ek) => ({ type, dst, payload: { ...ek, type: 'data', connectionId } }), sdp = pc => ({ type: pc.localDescription.type, sdp: pc.localDescription.sdp });
const adayYolla = (pc, S, dst, no) => { pc.onicecandidate = e => { if (e.candidate?.candidate) S().yolla(ileti('CANDIDATE', dst, no, { candidate: e.candidate.toJSON() })); }; };
const adaylar = pc => { const L = []; return { async ekle(c) { if (!pc.remoteDescription) { L.push(c); return; } try { await pc.addIceCandidate(c); } catch {} }, async bosalt() { for (const c of L.splice(0)) try { await pc.addIceCandidate(c); } catch {} } }; };

// Oyunu kuran: gelen herkes icin yeni(hatKur) cagrilir; hatKur(olay) -> Hat
export function dinle(id, jeton, yeni, durum) {
  const P = new Map(); // karsi taraf -> {pc, A}
  const S = new Isaret(id, jeton, { surekli: true, acik: () => durum?.(true), async al(m) {
    if (m.type === 'CANDIDATE') { P.get(m.src)?.A.ekle(m.payload?.candidate); return; } if (m.type !== 'OFFER' || !m.payload?.sdp || P.has(m.src) || P.size > 24) return;
    const pc = new RTCPeerConnection({ iceServers: ICE }), A = adaylar(pc); P.set(m.src, { pc, A }); const birak = () => { P.delete(m.src); }, sure = setTimeout(() => { birak(); pc.close(); }, 40000);
    const no = String(m.payload.connectionId); adayYolla(pc, () => S, m.src, no);
    pc.ondatachannel = ({ channel: dc }) => { const ac = () => { clearTimeout(sure); yeni(o => new Hat(pc, dc, 8192, { ...o, bitti() { birak(); o.bitti(); } })); }; dc.binaryType = 'arraybuffer'; dc.readyState === 'open' ? ac() : dc.onopen = ac; };
    try { await pc.setRemoteDescription(m.payload.sdp); await A.bosalt(); await pc.setLocalDescription(await pc.createAnswer()); S.yolla(ileti('ANSWER', m.src, no, { sdp: sdp(pc) })); } catch (e) { console.warn('Bağlantı kurulamadı', e); clearTimeout(sure); birak(); pc.close(); }
  } });
  return S;
}
// Katilan: oyunu kurana ulas. olay: Hat olaylari. Donen soz: Hat ya da hata ('yok': oyunu kuran acik degil, 'ulasilamadi', 'bulusma')
export function katil(hedef, olay) {
  return new Promise((ok, no) => {
    const pc = new RTCPeerConnection({ iceServers: ICE }), A = adaylar(pc), no_ = 'dc_' + rastgele(14), dc = pc.createDataChannel(no_, { ordered: true }); let bitti = false; const son = (f, v) => { if (bitti) return; bitti = true; clearTimeout(sure); S.kapat(); if (f === no) { pc.close(); v = new Error(v); } f(v); }, sure = setTimeout(() => son(no, 'ulasilamadi'), 30000);
    const S = new Isaret('pasta-k-' + rastgele(16), rastgele(12), {
      koptu: () => son(no, 'bulusma'), al(m) { if (m.type === 'ANSWER') pc.setRemoteDescription(m.payload?.sdp).then(() => A.bosalt(), () => son(no, 'ulasilamadi')); else if (m.type === 'CANDIDATE') A.ekle(m.payload?.candidate); else if (m.type === 'EXPIRE' && !pc.remoteDescription) son(no, 'yok'); },
      async acik() { try { adayYolla(pc, () => S, hedef, no_); await pc.setLocalDescription(await pc.createOffer()); S.yolla(ileti('OFFER', hedef, no_, { sdp: sdp(pc), label: no_, reliable: true, serialization: 'raw' })); } catch { son(no, 'ulasilamadi'); } },
    });
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') son(no, 'ulasilamadi'); }; dc.onopen = () => son(ok, new Hat(pc, dc, 96 << 20, olay));
  });
}
