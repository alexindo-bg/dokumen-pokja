/* Pemeriksaan kewajaran isi (peringatan, tidak memblokir). Terdaftar lewat onCheck; tampil di “Perlu dicek”. */
(() => {
  const named = (pes) => (pes || []).filter((x) => (x.nama || '').trim());
  const grup = (l) => (l.tpl === 'lap' ? [{ pes: l.pes, win: l.win, sel: '[data-p^="pes."]', nm: '' }]
    : (l.items || []).map((it, k) => ({ pes: it.pes, win: it.win, sel: `[data-p^="items.${k}.pes"]`, nm: l.items.length > 1 ? `Item ${k + 1}: ` : '' })));

  // 1. Daftar peserta: nilai, HPS, nama ganda, pemenang (BA Hasil Evaluasi & Laporan)
  onCheck((tambah, l) => {
    if (l.tpl !== 'eval' && l.tpl !== 'lap') return;
    const hp = num((paketOf(l) || {}).hps);
    grup(l).forEach((g) => {
      const ada = named(g.pes), sudah = new Set();
      ada.forEach((x) => {
        if (!num(x.nilai)) tambah(`${g.nm}${x.nama}: nilai penawaran belum diisi`, g.sel);
        else if (hp && num(x.nilai) > hp) tambah(`${g.nm}${x.nama}: nilai penawaran ${rp(x.nilai)} melebihi HPS ${rp(hp)}`, g.sel);
        const k = x.nama.trim().toLowerCase(); if (sudah.has(k)) tambah(`${g.nm}Nama peserta ganda: ${x.nama}`, g.sel); sudah.add(k);
      });
      const pil = g.win !== '' && g.win != null && g.win !== 'gagal' ? (g.pes || [])[+g.win] : null;
      if (pil && pil.st !== 'Memenuhi') tambah(`${g.nm}Pemenang yang dipilih (${pil.nama || 'tanpa nama'}) berstatus “${pil.st}”`, g.sel);
      if (g.win === 'gagal' && ada.some((x) => x.st === 'Memenuhi')) tambah(`${g.nm}Ditetapkan GAGAL padahal ada peserta berstatus Memenuhi`, g.sel);
    });
  });

  // 2. Laporan: tanggal & kesesuaian dengan BA Hasil Evaluasi di paket yang sama
  onCheck((tambah, l) => {
    if (l.tpl !== 'lap') return;
    const d = (v) => String(v || '').slice(0, 10);
    if (d(l.mulai) && d(l.selesai) && d(l.selesai) < d(l.mulai)) tambah('Penayangan selesai lebih awal dari penayangan mulai', '[data-k=selesai]');
    const ev = l.pid && lastOf(l.pid, 'eval'); if (!ev) return;
    if (d(l.tgl) && d(ev.tgl) && d(l.tgl) < d(ev.tgl)) tambah(`Tanggal laporan lebih awal dari BA Hasil Evaluasi (${tgl(ev.tgl)})`, '[data-k=tgl]');
    const it = norm(ev).items[0], wb = winnerOf(it.pes, it.win), wl = winnerOf(l.pes, l.win), nm = (x) => (x ? String(x.nama || '').trim().toLowerCase() : '');
    if (nm(wb) !== nm(wl)) tambah(`Pemenang di laporan (${wl ? wl.nama : 'GAGAL'}) berbeda dengan BA Hasil Evaluasi (${wb ? wb.nama : 'GAGAL'})`, '[data-p^="pes."]');
    if (named(it.pes).length !== named(l.pes).length) tambah(`Jumlah peserta di laporan (${named(l.pes).length}) berbeda dengan BA Hasil Evaluasi (${named(it.pes).length})`, '[data-p^="pes."]');
  });
})();
