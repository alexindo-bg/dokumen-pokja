/* v66 — pilihan jenis dokumen paket: Tender / Mini Kompetisi / Negosiasi.
   Menentukan jenis surat apa saja yang ditawarkan di menu "Buat surat". Undangan (bukti) dan reviu (reviu, bareviu)
   selalu ada. Dokumen Tender masih kosong (kerangka bebas isi) sampai templatenya disiapkan. */
(() => {
  const PEM = ['Tender', 'Mini Kompetisi', 'Negosiasi'], DEF = 'Mini Kompetisi';
  const SET = {
    'Mini Kompetisi': ['reviu', 'bareviu', 'dmk', 'ubah', 'eval', 'batal', 'bukti', 'bakla', 'lap', 'cover'],
    Negosiasi: ['reviu', 'bareviu', 'eval', 'nego', 'bukti', 'bakla', 'lap', 'cover'],
    Tender: ['reviu', 'bareviu', 'bukti', 'tender'],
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
  const pemOf = (p) => (p && PEM.includes(p.pem) ? p.pem : DEF);
  const keysFor = (pid, cur) => {
    const p = D.paket.find((x) => x.id === pid), ok = SET[pemOf(p)];
    return KEYS.filter((k) => ok.includes(k) || k === cur);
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

  /* ---- surat Evaluasi baru di paket Negosiasi langsung bermode Negosiasi ---- */
  onNewLetter((l, tpl) => { if (tpl === 'eval' && l.evMode === undefined && pemOf(paketOf(l)) === 'Negosiasi') l.evMode = 'nego'; });

  /* ---- langkah berikutnya di riwayat paket ---- */
  const _pi = pktInfo, _pn = pktNext;
  pktInfo = function (pid) { const I = _pi.apply(this, arguments); I.pid = pid; return I; };
  pktNext = function (I) {
    const p = D.paket.find((x) => x.id === I.pid), pm = pemOf(p);
    if (pm === 'Tender' && !I.lap) return { t: 'Dokumen Tender masih kosong. Undangan dan reviu dokumen persiapan tersedia seperti biasa.', b: 'Buat undangan reviu', tpl: 'reviu', b2: ['Dokumen tender (kosong)', 'tender', {}] };
    if (pm === 'Negosiasi' && !I.lap && !I.ev && !I.last) return { t: 'Paket Negosiasi — isi BA hasil evaluasi, lalu BA kesepakatan negosiasi harga.', b: 'Isi BA hasil evaluasi', tpl: 'eval', ex: { evMode: 'nego' }, b2: ['BA kesepakatan negosiasi harga', 'nego', {}] };
    return _pn.apply(this, arguments);
  };

  const css = document.createElement('style');
  css.textContent = '.pemb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0 2px}.pemb .ch{cursor:pointer}';
  document.head.append(css);
})();
