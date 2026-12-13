/* Cover & Daftar Isi berkas laporan hasil pemilihan.
   Tiga halaman: (1) Cover, (2) Daftar Isi lampiran, (3) Papan peringkat (gambar tangkapan layar INAPROC).
   Semua terisi otomatis dari paket dan surat-surat di dalamnya; setiap isian bisa diganti lewat “Isi sendiri”.
   Dokumen Penawaran Penyedia, undangan pembuktian, dan pelaksana HANYA memuat pemenang (peserta lain tidak ikut). */
(() => {
  TPL.cover = { n: 'Cover & daftar isi berkas laporan', d: 'Sampul, daftar isi lampiran, dan papan peringkat untuk berkas laporan hasil pemilihan; terisi dari paket dan surat-surat di dalamnya.', i: '▤', nonum: 1 };
  { const old = { ...TPL }, ord = KEYS.filter((k) => k !== 'cover'); ord.splice(ord.indexOf('lap') + 1, 0, 'cover'); Object.keys(TPL).forEach((k) => delete TPL[k]); ord.forEach((k) => (TPL[k] = old[k])); KEYS.length = 0; KEYS.push(...ord); }

  const up = (s) => String(s || '').toUpperCase();
  const sent = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const money = (n) => (n ? `${rp(n)} <i>(${sent(tb(n))} rupiah)</i>` : '......');
  const jenisOf = (p) => String(p.jenis || 'Barang').replace(/^pengadaan\s+/i, '');
  const tahunOf = (l, p) => String(p.tahun || yr(l) || new Date().getFullYear());
  const rentang = (a, b) => {
    if (!a && !b) return '......';
    const A = pd(a || b), B = pd(b || a), sm = A.getFullYear() === B.getFullYear();
    if (sm && A.getMonth() === B.getMonth()) return A.getDate() === B.getDate() ? tgl(a || b) : `${A.getDate()} s.d. ${B.getDate()} ${BL[B.getMonth()]} ${B.getFullYear()}`;
    return sm ? `${A.getDate()} ${BL[A.getMonth()]} s.d. ${B.getDate()} ${BL[B.getMonth()]} ${B.getFullYear()}` : `${tgl(a)} s.d. ${tgl(b)}`;
  };

  /* pemenang: dari Laporan bila sudah ada (nama bisa ditimpa di sana), selain itu dari BA Hasil Evaluasi */
  const winner = (l) => {
    const lp = l.pid && lastOf(l.pid, 'lap'), ev = l.pid && lastOf(l.pid, 'eval');
    if (lp && (lp.pes || []).some((x) => (x.nama || '').trim())) { const w = winnerOf(lp.pes, lp.win); return w ? { nama: String(lp.pemNama || '').trim() || w.nama, nilai: num(w.nilai) } : null; }
    if (ev) { const it = norm(clone(ev)).items[0], w = winnerOf(it.pes, it.win); return w ? { nama: String(it.winNm || '').trim() || w.nama, nilai: num(w.nilai) } : null; }
    return null;
  };
  const bk = (l, dar) => (D.surat || []).filter((s) => s.pid === l.pid && s.tpl === 'bakla' && bkDar(s) === dar).sort((a, b) => (b.ts || 0) - (a.ts || 0))[0];
  const ref = (s) => `Nomor : ${s ? esc(nomor(s)) : '......'} tanggal ${s ? tgl(s.tgl) : '......'}`;

  const auto = (l) => {
    const p = paketOf(l) || {}, w = winner(l), th = tahunOf(l, p), nm = p.nama || '......', lp = lastOf(l.pid, 'lap');
    return {
      judul1: 'DOKUMEN MINI KOMPETISI KATALOG ELEKTRONIK',
      judul2: /^pengadaan\b/i.test(nm) ? up(nm) : 'PENGADAAN ' + up(nm),
      satker: up(p.satker || '......'),
      unit: [up(S().lap2 || S().unitBaris), up(S().kop1 || S().instansi), 'TAHUN ' + th].join('\n'),
      pelaksana: w ? w.nama : '', harga: w ? String(w.nilai) : '',
      ppkPeng: String(p.ppk || 'Pejabat Pembuat Komitmen').split('\n')[0],
      ppkHal: 'Permintaan Pemilihan Penyedia ' + nm,
      lampiran: [`Kerangka Acuan Kerja (KAK) ${nm} TA ${th}`, `Harga Perkiraan Sendiri (HPS) ${nm} TA ${th}`, 'Syarat-Syarat Umum Kontrak (SSUK) dan Syarat-Syarat Khusus Kontrak (SSKK)', `Detil Paket Rencana Umum Pengadaan (RUP) Kode ${p.rup || '......'} pada SiRUP dan Rincian Kertas Kerja Satker (POK) Tahun Anggaran ${th}`].join('\n'),
      rup: p.rup || '', tayang: lp ? rentang(lp.mulai, lp.selesai) : '......',
    };
  };
  const man = (l, k) => String(l[k] ?? '').trim() !== '';
  const val = (l, k, a) => (man(l, k) ? String(l[k]).trim() : a);

  /* daftar isi: [kunci, teks HTML, sub-butir[], tampil-bawaan] */
  const daftar = (l, p) => {
    const A = auto(l), w = winner(l), jn = jenisOf(p), th = tahunOf(l, p), E = (t) => lastOf(l.pid, t);
    const bd = bk(l, true), bt = bk(l, false), rv = E('bareviu'), bu = E('bukti'), ev = E('eval'), lp = E('lap');
    const subs = (t) => lines(t).map(esc);
    return [
      ['ppk', `Surat ${esc(val(l, 'cvPpkPeng', A.ppkPeng))} Nomor : ${esc(l.cvPpkNo || '......')} tanggal ${tgl(l.cvPpkTgl)} perihal ${esc(val(l, 'cvPpkHal', A.ppkHal))}, dengan lampiran :`, subs(val(l, 'cvLampiran', A.lampiran)), true],
      ['st', `Surat Tugas ${esc(p.pejabatST || S().pejabat)} Nomor : ${esc(p.stNo || '......')} tanggal ${tgl(p.stTgl)} tentang Kelompok Kerja Pemilihan Penyedia ${esc(p.nama || '......')}.`, [], true],
      ['reviu', `Berita Acara Hasil Reviu Dokumen Pemilihan Paket Mini Kompetisi Pengadaan ${esc(jn)} ${ref(rv)}`, [], true],
      ...(w ? [['tawar', `Dokumen Penawaran Penyedia (${esc(val(l, 'cvPelaksana', A.pelaksana))})${subs(l.cvTawar).length ? ' :' : '.'}`, subs(l.cvTawar), true],
        ['bukti', `Undangan Pembuktian dan Klarifikasi Kualifikasi Penyedia kepada ${esc(val(l, 'cvPelaksana', A.pelaksana))} ${ref(bu)}.`, [], true]] : []),
      ['bkd', `Berita Acara Pembuktian dan Klarifikasi Mini Kompetisi pada Pengadaan ${esc(jn)} ${ref(bd)} beserta dokumentasi pelaksanaan klarifikasi dan pembuktian kualifikasi.`, [], true],
      ['bkt', `Berita Acara Klarifikasi Teknis ${ref(bt)} beserta dokumentasi pelaksanaan klarifikasi teknis${l.cvTek ? ', ' + esc(l.cvTek) : ''}.`, [], !!bt],
      ['eval', `Berita Acara Hasil Evaluasi Mini Kompetisi pada Pengadaan ${esc(jn)} ${ref(ev)}.`, [], true],
      ['lap', `Laporan Hasil Katalog Elektronik ${ref(lp)}.`, [], true],
      ...lines(l.cvXtra).map((x, i) => ['x' + i, esc(x), [], true]),
    ].filter(([k, , , d]) => (l['cvi_' + k] ?? d) !== false);
  };

  R.cover = function (l, p) {
    const A = auto(l), w = winner(l), pel = val(l, 'cvPelaksana', A.pelaksana), hargaRaw = val(l, 'cvHarga', A.harga), hn = dnum(hargaRaw);
    const rows = [['Nilai Pagu', money(num(p.pagu))], ['Nilai HPS', money(num(p.hps))], ...(w || man(l, 'cvPelaksana') ? [['Pelaksana', esc(pel)], ['Harga Penawaran', hn ? money(hn) : esc(hargaRaw)]] : [])];
    const items = daftar(l, p).map(([, t, s]) => `<li>${t}${s.length ? `<ol class=dis>${s.map((x) => `<li>${x}</li>`).join('')}</ol>` : ''}</li>`).join('');
    const p1 = `<div class=cv1><div class=cvtop>${S().logo ? `<div class=cvlogo><img src="${S().logo}"></div>` : ''}<p class=cvt>${nl(val(l, 'cvJudul1', A.judul1))}<br>${nl(val(l, 'cvJudul2', A.judul2))}</p></div>
      <table class=cvk>${rows.map(([a, b]) => `<tr><td class=a>${a}</td><td class=c>:</td><td>${b}</td></tr>`).join('')}</table>
      <p class=cvs>SATUAN KERJA<br>${nl(val(l, 'cvSatker', A.satker))}</p><p class=cvs>${nl(val(l, 'cvUnit', A.unit))}</p></div>`;
    const p2 = `${PB}<p class=cvh>DAFTAR ISI</p><ol class=di>${items}</ol>`;
    const rup = val(l, 'cvRup', A.rup), tay = val(l, 'cvTayang', A.tayang);
    const p3 = l.cvPapan === false ? '' : `${PB}<p class=cvh2>Papan Peringkat Mini Kompetisi pada Aplikasi Katalog Elektronik INAPROC<br>(ID RUP: ${esc(rup || '......')}, tanggal ${esc(tay)}).</p>${l.cvImg ? `<img class=cvimg src="${l.cvImg}">` : '<div class="cvph noprint">Gambar papan peringkat belum dilampirkan — tempel (Ctrl+V) tangkapan layar pada form.</div>'}`;
    return p1 + p2 + p3;
  };

  /* ---------- form ---------- */
  FB.cover = function () {
    const p = paketOf(L) || {}, A = auto(L), w = winner(L), E = (t) => lastOf(L.pid, t);
    const stat = (t, lb, d) => { const s = t === 'bkd' ? bk(L, true) : t === 'bkt' ? bk(L, false) : E(t); return `<label class=cbx><input type=checkbox data-k="cvi_${t}" ${(L['cvi_' + t] ?? d ?? true) !== false ? 'checked' : ''}>${lb} <span class="${s ? 'okc' : 'nok'}">${s ? '✓ ' + esc(nomor(s)) : 'belum dibuat'}</span></label>`; };
    const winTxt = w ? `<div class=srcv>${esc(w.nama)} — ${rp(w.nilai)}</div>` : '<div class=srcv>Belum ada pemenang di Laporan/BA Hasil Evaluasi — baris Pelaksana, Harga Penawaran, Dokumen Penawaran, dan Undangan Pembuktian tidak ditampilkan.</div>';
    const img = `<div class="fld src"><label>Gambar papan peringkat (tangkapan layar INAPROC)</label>${L.cvImg ? `<img class=cvthumb src="${L.cvImg}"><p class=srch>Gambar terpasang. <a data-cvdel>Hapus gambar</a></p>` : '<div class=cvdrop tabindex=0>Tempel (Ctrl+V) tangkapan layar di sini</div>'}<input type=file accept="image/*" data-cvfile><p class=srch>Gambar otomatis dikecilkan agar ringan disimpan.</p></div>`;
    return sec(2, 'Cover', `${fxa('cvJudul1', 'Judul dokumen', A.judul1, { area: 1 })}${fxa('cvJudul2', 'Nama paket pada cover', A.judul2, { area: 1 })}
      <div class=zb><b>Nilai Pagu &amp; HPS</b> diambil dari data paket: ${rp(num(p.pagu))} · ${rp(num(p.hps))}. Ubah di data paket (kotak HPS Produk).</div>
      <div class="fld src"><label>Pemenang (hanya pemenang yang tampil di cover &amp; daftar isi)</label>${winTxt}</div>
      ${w ? fxa('cvPelaksana', 'Pelaksana', A.pelaksana) + fxa('cvHarga', 'Harga penawaran', rp(w.nilai), { seed: String(w.nilai), ph: 'angka, mis. 13602951625' }) : ''}
      ${fxa('cvSatker', 'Satuan kerja', A.satker, { area: 1 })}${fxa('cvUnit', 'Blok bawah cover (unit, kementerian, tahun)', A.unit, { area: 1 })}`)
    + sec(3, 'Daftar isi', `<div class=fld><label>Surat Permintaan Pemilihan Penyedia dari PPK</label></div>
      ${fxa('cvPpkPeng', 'Dari', A.ppkPeng)}<div class=g2>${fx('cvPpkNo', 'Nomor surat', { ph: 'mis. B-1004/SR.340/B.4/11/2026' })}${fx('cvPpkTgl', 'Tanggal surat', { t: 'date' })}</div>${fxa('cvPpkHal', 'Perihal', A.ppkHal, { area: 1 })}${fxa('cvLampiran', 'Lampiran surat (satu per baris; huruf a, b, c otomatis)', A.lampiran, { area: 1 })}
      <div class=fld style="margin-top:12px"><label>Dokumen yang dimuat (centang untuk menampilkan)</label>
      ${stat('reviu', 'BA Hasil Reviu', true)}${stat('bkd', 'BA Pembuktian &amp; Klarifikasi (daring)', true)}${stat('bkt', 'BA Klarifikasi Teknis', !!bk(L, false))}${stat('eval', 'BA Hasil Evaluasi', true)}${stat('lap', 'Laporan Hasil Katalog Elektronik', true)}${w ? stat('bukti', 'Undangan Pembuktian &amp; Klarifikasi (pemenang)', true) : ''}${chk('cvi_st', 'Surat Tugas Pokja', true)}</div>
      ${w ? `<div class="fld"><label>Dokumen Penawaran Penyedia — hanya milik pemenang (satu per baris; huruf a, b, c otomatis)</label><textarea data-k=cvTawar rows=3 placeholder="mis. Surat Penawaran&#10;Dokumen Kualifikasi&#10;Daftar Kuantitas dan Harga">${esc(L.cvTawar ?? '')}</textarea><p class=srch>Kosongkan bila tidak perlu rincian. Dokumen peserta lain tidak ikut dilampirkan.</p></div>` : ''}
      ${fx('cvTek', 'Lampiran tambahan pada BA Klarifikasi Teknis (opsional)', { ph: 'mis. Surat Kuasa, Surat Keterangan Non-PKP, dan Stok Ketersediaan' })}
      ${fx('cvXtra', 'Dokumen lain di akhir daftar (satu per baris, opsional)', { area: 1 })}`)
    + sec(4, 'Papan peringkat', `${chk('cvPapan', 'Sertakan halaman Papan Peringkat', true)}${fxa('cvRup', 'ID RUP', A.rup || '......')}${fxa('cvTayang', 'Tanggal tayang', A.tayang)}${img}`);
  };

  /* ---------- gambar: tempel / pilih berkas, dikecilkan ---------- */
  onWire((f) => {
    const take = async (file) => {
      if (!file) return;
      try {
        const bmp = await createImageBitmap(file); let w = Math.min(bmp.width, 1500), q = 0.85, url = '';
        for (let i = 0; i < 4; i++) { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(bmp.height * w / bmp.width); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height); url = c.toDataURL('image/jpeg', q); if (url.length < 700000) break; w = Math.round(w * 0.8); q -= 0.08; }
        L.cvImg = url; dirty(); rerender();
      } catch { alert('Gambar tidak dapat dibaca. Gunakan berkas PNG atau JPG.'); }
    };
    f.addEventListener('paste', (e) => { if (L.tpl !== 'cover') return; const it = [...((e.clipboardData && e.clipboardData.items) || [])].find((x) => x.type.startsWith('image/')); if (!it) return; e.preventDefault(); take(it.getAsFile()); });
    f.addEventListener('change', (e) => { const t = e.target; if (t.matches && t.matches('[data-cvfile]') && t.files && t.files[0]) take(t.files[0]); });
    f.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-cvdel]')) { L.cvImg = ''; dirty(); rerender(); } });
  });
})();
