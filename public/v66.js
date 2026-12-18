/* v66 — pilihan jenis dokumen paket: Tender / Mini Kompetisi / Negosiasi.
   Menentukan jenis surat apa saja yang ditawarkan di menu "Buat surat". Undangan (bukti) dan reviu (reviu, bareviu)
   selalu ada. Dokumen Tender masih kosong (kerangka bebas isi) sampai templatenya disiapkan. */
(() => {
  const PEM = ['Tender', 'Mini Kompetisi', 'Negosiasi'], DEF = 'Mini Kompetisi';
  const SET = {
    'Mini Kompetisi': ['reviu', 'bareviu', 'dmk', 'ubah', 'eval', 'batal', 'bukti', 'bakla', 'lap', 'cover'],
    Negosiasi: ['reviu', 'bareviu', 'nego', 'bukti', 'bakla', 'lap', 'cover'],
    Tender: ['reviu', 'bareviu', 'aanw', 'evtdr', 'bukti', 'bakla', 'lap', 'tpem'],
  };

  /* ---- dokumen Tender: kerangka kosong, diisi manual ---- */
  TPL.tender = { n: 'Dokumen tender (kosong)', d: 'Kerangka dokumen tender — isi masih kosong, diisi manual sampai template disiapkan.', i: '▤', nonum: 1 };
  if (!KEYS.includes('tender')) KEYS.push('tender');
  R.tender = function (l, p) {
    const j = String(l.tdJudul ?? '').trim() || 'DOKUMEN TENDER';
    return `<p class=tc style="margin:0">${nl(j)}</p><p class=tc style="font-weight:400;margin-top:4px">${esc(l.kegiatan || p.nama || '')}</p>${String(l.tdIsi ?? '').trim() ? String(l.tdIsi).split(/\n{2,}/).map((x) => `<p>${nl(x)}</p>`).join('') : '<p class=muted style="color:#888">(isi dokumen tender — belum diisi)</p>'}`;
  };
  FB.tender = function () {
    return sec(2, 'Isi dokumen tender', `<p class=muted style="margin:0 0 6px">Template dokumen Tender belum disediakan. Isi judul dan isi secara manual (pisahkan paragraf dengan baris kosong).</p>${fx('tdJudul', 'Judul dokumen', { val: 'DOKUMEN TENDER' })}${fx('tdIsi', 'Isi dokumen', { area: 1 })}`)
      + more('Lainnya', '');
  };

  /* ---- pilihan per paket ---- */
  /* pilih jenis pemilihan saat membuat paket baru */
  window.askPem = (done) => {
    const ov = document.createElement('div'); ov.className = 'pmovl';
    const DS = { 'Tender': 'Tender elektronik: undangan aanwijzing, BA evaluasi dokumen penawaran, penetapan pemenang.', 'Mini Kompetisi': 'Mini kompetisi katalog elektronik: dokumen kompetisi, BA hasil evaluasi, laporan hasil.', 'Negosiasi': 'Negosiasi katalog elektronik: BA negosiasi, pembuktian & klarifikasi, laporan hasil.' };
    ov.innerHTML = `<div class=pmdlg role=dialog aria-label="Jenis pemilihan"><h3>Paket baru — pilih jenis pemilihan</h3>${PEM.map((k) => `<button type=button data-pp="${k}"><b>${k}</b><span>${DS[k] || ''}</span></button>`).join('')}<a class=pmbtl>Batal</a></div>`;
    const close = () => { ov.remove(); document.removeEventListener('keydown', esc2); };
    const esc2 = (e) => { if (e.key === 'Escape') close(); };
    ov.addEventListener('click', (e) => { const b = e.target.closest('[data-pp]'); if (b) { close(); done(b.dataset.pp); } else if (e.target === ov || e.target.classList.contains('pmbtl')) close(); });
    document.addEventListener('keydown', esc2); document.body.appendChild(ov);
  };
  const pemOf = (p) => (p && PEM.includes(p.pem) ? p.pem : DEF);
  const keysFor = (pid, cur) => {
    const p = D.paket.find((x) => x.id === pid), ok = SET[pemOf(p)];
    const ks = KEYS.filter((k) => ok.includes(k) || k === cur);
    return pemOf(p) === 'Tender' ? ks.sort((a, b) => (ok.indexOf(a) < 0 ? 99 : ok.indexOf(a)) - (ok.indexOf(b) < 0 ? 99 : ok.indexOf(b))) : ks;
  };
  const fixPaket = () => { (D.paket || []).forEach((p) => { if (!PEM.includes(p.pem)) p.pem = DEF; if (p.metode === 'Total') p.metode = 'Non-Itemized'; }); };
  const pemChips = (p) => { const cur = pemOf(p); return `<div class=pemb><span class=muted>Dokumen untuk:</span>${PEM.map((x) => `<span class="ch ${x === cur ? 'on' : ''}" data-pem="${x}" data-pemp="${esc(p.id)}">${x === cur ? '✓ ' : ''}${x}</span>`).join('')}</div>`; };
  window.pemOf = pemOf; window.keysFor = keysFor; window.pemChips = pemChips;

  onBefore('shell', fixPaket);
  onDirty(fixPaket);

  const _ps = paketSec;
  paketSec = function () {
    fixPaket();
    const h = _ps.apply(this, arguments), p = paketOf(L);
    if (!p) return h;
    return h.includes('<div class=nfo>') ? h.replace('<div class=nfo>', pemChips(p) + '<div class=nfo>') : h + pemChips(p);
  };

  document.addEventListener('click', (e) => {
    const x = e.target.closest && e.target.closest('[data-pem]'); if (!x) return;
    const p = D.paket.find((q) => q.id === (x.dataset.pemp || L?.pid)); if (!p) return;
    e.preventDefault(); e.stopPropagation();
    p.pem = x.dataset.pem; dirty();
    if ($('#fm')) rerender(); else shell();
  }, true);

  /* ---- langkah berikutnya di riwayat paket ---- */
  const _pi = pktInfo, _pn = pktNext;
  pktInfo = function (pid) { const I = _pi.apply(this, arguments); I.pid = pid; return I; };
  pktNext = function (I) {
    const p = D.paket.find((x) => x.id === I.pid), pm = pemOf(p);
    if (pm === 'Tender') {
      const has = (t) => D.surat.some((x) => x.pid === I.pid && x.tpl === t);
      if (!has('aanw')) return { t: 'Paket Tender — undang pemberian penjelasan (aanwijzing), lalu isi BA Evaluasi Dokumen Penawaran.', b: 'Buat undangan aanwijzing', tpl: 'aanw', b2: ['BA evaluasi dokumen penawaran', 'evtdr', {}] };
      if (!has('evtdr')) return { t: 'Isi BA Evaluasi Dokumen Penawaran (peserta, penawaran, hasil evaluasi).', b: 'Buat BA evaluasi penawaran', tpl: 'evtdr' };
      if (!I.lap) return { t: 'Evaluasi selesai — buat undangan pembuktian/klarifikasi bila perlu, lalu Laporan Hasil Pemilihan.', b: 'Buat laporan hasil pemilihan', tpl: 'lap', b2: ['Undangan pembuktian & klarifikasi', 'bukti', {}] };
      if (!has('tpem')) return { t: 'Laporan hasil dibuat — tetapkan pemenang.', b: 'Buat BA penetapan pemenang', tpl: 'tpem' };
    }
    if (pm === 'Negosiasi' && !D.surat.some((x) => x.pid === I.pid && x.tpl === 'nego')) return { t: 'Paket Negosiasi — buat BA kesepakatan negosiasi harga.', b: 'Buat BA Negosiasi', tpl: 'nego' };
    return _pn.apply(this, arguments);
  };

  const css = document.createElement('style');
  css.textContent = '.pemb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0 2px}.pemb .ch{cursor:pointer}';
  document.head.append(css);
})();
