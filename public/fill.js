/* Pewarnaan kolom formulir surat: oranye = wajib belum diisi, hijau = sudah terisi,
   biru = teks otomatis, ungu = diubah manual. Berjalan otomatis setiap formulir berubah. */
(() => {
  const SKIP = 'input[type=checkbox],input[type=radio],input[type=range],input[type=file],input[type=hidden],button,select';
  const LEG = '<div class=flg><span class=ln><i></i>Wajib, belum diisi</span><span class=lo><i></i>Sudah diisi</span><span class=la><i></i>Teks otomatis</span><span class=lm><i></i>Diubah manual</span></div>';
  let t = 0;
  function paint() {
    const f = document.getElementById('fm');
    if (!f || typeof missing !== 'function' || typeof L === 'undefined' || !L) return;
    if (!f.querySelector('.flg')) { const h = f.querySelector('.fh'); if (h) h.insertAdjacentHTML('afterend', LEG); }
    const need = new Set();
    try { missing().forEach(([, sel]) => { try { f.querySelectorAll(sel).forEach((e) => need.add(e)); } catch { /* selektor tidak valid */ } }); } catch { /* abaikan */ }
    f.querySelectorAll('.fld input,.fld textarea,.chs,.paste,textarea[data-paste]').forEach((e) => {
      if (e.matches(SKIP)) return;
      e.classList.remove('f-need', 'f-ok', 'f-auto', 'f-man');
      if (need.has(e)) { e.classList.add('f-need'); return; }
      if (!e.matches('input,textarea')) return;
      if (e.dataset.ov) { const b = e.closest('.fld').querySelector('.bd'); e.classList.add(b && b.classList.contains('m') ? 'f-man' : 'f-auto'); return; }
      if (e.dataset.paste) return;
      if ((e.value || '').trim() !== '') e.classList.add('f-ok');
    });
    // kolom di dalam kartu (peserta, produk, dst.) yang termasuk daftar wajib
    need.forEach((e) => { if (e.matches('input,textarea') && !e.classList.contains('f-need')) e.classList.add('f-need'); });
  }
  const later = () => { clearTimeout(t); t = setTimeout(paint, 60); };
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('input', later, true); document.addEventListener('change', later, true);
})();
