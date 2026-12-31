// Uzerine tiklaninca adresi panoya kopyalayan dugme
export function kopyaDugmesi(url) {
  const b = document.createElement('button'), ad = url.replace(/^https?:[/][/]/, ''); b.type = 'button'; b.textContent = ad;
  b.onclick = async () => {
    try { await navigator.clipboard.writeText(url); } catch { const t = document.createElement('textarea'); t.value = url; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    b.textContent = 'Kopyalandı'; setTimeout(() => { b.textContent = ad; }, 1500);
  };
  return b;
}
