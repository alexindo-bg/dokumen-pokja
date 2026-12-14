/* Cover & Daftar Isi berkas laporan hasil pemilihan.
   Dua halaman: (1) Cover, (2) Daftar Isi lampiran. Terisi otomatis dari paket dan surat-surat di dalamnya;
   setiap isian bisa diganti lewat “Isi sendiri”, dan urutan/tampil-sembunyi butir daftar isi bisa diatur.
   Dokumen Penawaran Penyedia, undangan pembuktian, dan pelaksana HANYA memuat pemenang (peserta lain tidak ikut). */
(() => {
  TPL.cover = { n: 'Cover & daftar isi berkas laporan', d: 'Sampul dan daftar isi lampiran untuk berkas laporan hasil pemilihan; terisi dari paket dan surat-surat di dalamnya.', i: '▤', nonum: 1 };
  { const old = { ...TPL }, ord = KEYS.filter((k) => k !== 'cover'); ord.splice(ord.indexOf('lap') + 1, 0, 'cover'); Object.keys(TPL).forEach((k) => delete TPL[k]); ord.forEach((k) => (TPL[k] = old[k])); KEYS.length = 0; KEYS.push(...ord); }

  const up = (s) => String(s || '').toUpperCase();
  const sent = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const money = (n) => (n ? `${rp(n)} <i>(${sent(tb(n))} rupiah)</i>` : '......');
  const jenisOf = (p) => String(p.jenis || 'Barang').replace(/^pengadaan\s+/i, '');
  const tahunOf = (l, p) => String(p.tahun || yr(l) || new Date().getFullYear());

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
    const p = paketOf(l) || {}, w = winner(l), th = tahunOf(l, p), nm = p.nama || '......';
    return {
      judul1: 'DOKUMEN MINI KOMPETISI KATALOG ELEKTRONIK',
      judul2: /^pengadaan\b/i.test(nm) ? up(nm) : 'PENGADAAN ' + up(nm),
      satker: up(p.satker || '......'),
      unit: [up(S().lap2 || S().unitBaris), up(S().kop1 || S().instansi), 'TAHUN ' + th].join('\n'),
      pelaksana: w ? w.nama : '', harga: w ? String(w.nilai) : '',
      ppkPeng: String(p.ppk || 'Pejabat Pembuat Komitmen').split('\n')[0],
      ppkHal: 'Permintaan Pemilihan Penyedia ' + nm,
      lampiran: [`Kerangka Acuan Kerja (KAK) ${nm} TA ${th}`, `Harga Perkiraan Sendiri (HPS) ${nm} TA ${th}`, 'Syarat-Syarat Umum Kontrak (SSUK) dan Syarat-Syarat Khusus Kontrak (SSKK)', `Detil Paket Rencana Umum Pengadaan (RUP) Kode ${p.rup || '......'} pada SiRUP dan Rincian Kertas Kerja Satker (POK) Tahun Anggaran ${th}`].join('\n'),
    };
  };
  const man = (l, k) => String(l[k] ?? '').trim() !== '';
  const val = (l, k, a) => (man(l, k) ? String(l[k]).trim() : a);

  /* semua butir daftar isi: [kunci, nama pendek, teks HTML, sub-butir[], tampil-bawaan, keterangan status] */
  const daftarAll = (l, p) => {
    const A = auto(l), w = winner(l), jn = jenisOf(p), E = (t) => lastOf(l.pid, t), pel = esc(val(l, 'cvPelaksana', A.pelaksana));
    const bd = bk(l, true), bt = bk(l, false), subs = (t) => lines(t).map(esc), st = (s) => (s ? `✓ ${esc(nomor(s))}` : '');
    return [
      ['ppk', 'Surat PPK (Permintaan Pemilihan Penyedia)', `Surat ${esc(val(l, 'cvPpkPeng', A.ppkPeng))} Nomor : ${esc(l.cvPpkNo || '......')} tanggal ${tgl(l.cvPpkTgl)} perihal ${esc(val(l, 'cvPpkHal', A.ppkHal))}, dengan lampiran :`, subs(val(l, 'cvLampiran', A.lampiran)), true, l.cvPpkNo ? '✓ ' + esc(l.cvPpkNo) : ''],
      ['st', 'Surat Tugas Pokja', `Surat Tugas ${esc(p.pejabatST || S().pejabat)} Nomor : ${esc(p.stNo || '......')} tanggal ${tgl(p.stTgl)} tentang Kelompok Kerja Pemilihan Penyedia ${esc(p.nama || '......')}.`, [], true, p.stNo ? '✓ ' + esc(p.stNo) : ''],
      ['reviu', 'BA Hasil Reviu', `Berita Acara Hasil Reviu Dokumen Pemilihan Paket Mini Kompetisi Pengadaan ${esc(jn)} ${ref(E('bareviu'))}`, [], true, st(E('bareviu'))],
      ...(w ? [
        ['tawar', 'Dokumen Penawaran Penyedia (pemenang)', `Dokumen Penawaran Penyedia (${pel})${subs(l.cvTawar).length ? ' :' : '.'}`, subs(l.cvTawar), true, ''],
        ['bukti', 'Undangan Pembuktian & Klarifikasi Kualifikasi (pemenang)', `Undangan Pembuktian dan Klarifikasi Kualifikasi Penyedia kepada ${pel} ${ref(E('bukti'))}.`, [], true, st(E('bukti'))]] : []),
      ['bkd', 'BA Pembuktian & Klarifikasi', `Berita Acara Pembuktian dan Klarifikasi Mini Kompetisi pada Pengadaan ${esc(jn)} ${ref(bd)} beserta dokumentasi pelaksanaan klarifikasi dan pembuktian kualifikasi.`, [], true, st(bd)],
      ['bkt', 'BA Klarifikasi Teknis', `Berita Acara Klarifikasi Teknis ${ref(bt)} beserta dokumentasi pelaksanaan klarifikasi teknis${l.cvTek ? ', ' + esc(l.cvTek) : ''}.`, [], !!bt, st(bt)],
      ['eval', 'BA Hasil Evaluasi', `Berita Acara Hasil Evaluasi Mini Kompetisi pada Pengadaan ${esc(jn)} ${ref(E('eval'))}.`, [], true, st(E('eval'))],
      ['lap', 'Laporan Hasil Katalog Elektronik', `Laporan Hasil Katalog Elektronik ${ref(E('lap'))}.`, [], true, st(E('lap'))],
      ...lines(l.cvXtra).map((x, i) => ['x' + i, x.length > 46 ? x.slice(0, 46) + '…' : x, esc(x), [], true, '']),
    ];
  };
  /* urutan: sesuai pilihan pengguna (cvOrd); butir yang belum tercatat mengikuti di belakang menurut urutan bawaan */
  const urut = (l, arr) => { const o = l.cvOrd || [], at = (k) => { const i = o.indexOf(k); return i < 0 ? 1e6 + arr.findIndex((x) => x[0] === k) : i; }; return arr.slice().sort((a, b) => at(a[0]) - at(b[0])); };
  const tampil = (l, p) => urut(l, daftarAll(l, p)).filter((it) => (l['cvi_' + it[0]] ?? it[4]) !== false);

  R.cover = function (l, p) {
    const A = auto(l), w = winner(l), pel = val(l, 'cvPelaksana', A.pelaksana), hargaRaw = val(l, 'cvHarga', A.harga), hn = dnum(hargaRaw);
    const rows = [['Nilai Pagu', money(num(p.pagu))], ['Nilai HPS', money(num(p.hps))], ...(w || man(l, 'cvPelaksana') ? [['Pelaksana', esc(pel)], ['Harga Penawaran', hn ? money(hn) : esc(hargaRaw)]] : [])];
    const items = tampil(l, p).map(([, , t, s]) => `<li>${t}${s.length ? `<ol class=dis>${s.map((x) => `<li>${x}</li>`).join('')}</ol>` : ''}</li>`).join('');
    return `<div class=cv1><div class=cvtop>${S().logo ? `<div class=cvlogo><img src="${S().logo}"></div>` : ''}<p class=cvt>${nl(val(l, 'cvJudul1', A.judul1))}<br>${nl(val(l, 'cvJudul2', A.judul2))}</p></div>
      <table class=cvk>${rows.map(([a, b]) => `<tr><td class=a>${a}</td><td class=c>:</td><td>${b}</td></tr>`).join('')}</table>
      <p class=cvs>SATUAN KERJA<br>${nl(val(l, 'cvSatker', A.satker))}</p><p class=cvs>${nl(val(l, 'cvUnit', A.unit))}</p></div>
      ${PB}<p class=cvh>DAFTAR ISI</p><ol class=di>${items}</ol>`;
  };

  /* ---------- form ---------- */
  FB.cover = function () {
    const p = paketOf(L) || {}, A = auto(L), w = winner(L);
    const all = urut(L, daftarAll(L, p)), on = (it) => (L['cvi_' + it[0]] ?? it[4]) !== false;
    const vis = all.filter(on).map((x) => x[0]), pos = (k) => vis.indexOf(k);
    const row = (it) => { const k = it[0], v = on(it), i = pos(k); return `<div class="cvr${v ? '' : ' off'}"><span class=cvn>${v ? i + 1 : '–'}</span><label class=cbx><input type=checkbox data-k="cvi_${k}" ${v ? 'checked' : ''}><span>${it[1]}${it[5] ? ` <small class=okc>${it[5]}</small>` : it[0] === 'ppk' || it[0] === 'st' || it[0].startsWith('x') || it[0] === 'tawar' ? '' : ' <small class=nok>belum dibuat</small>'}</span></label><button type=button class=ib data-cvmv="${k}|-1" title="Naikkan" ${v && i > 0 ? '' : 'disabled'}>↑</button><button type=button class=ib data-cvmv="${k}|1" title="Turunkan" ${v && i < vis.length - 1 ? '' : 'disabled'}>↓</button></div>`; };
    const winTxt = w ? `<div class=srcv>${esc(w.nama)} — ${rp(w.nilai)}</div>` : '<div class=srcv>Belum ada pemenang di Laporan/BA Hasil Evaluasi — baris Pelaksana, Harga Penawaran, Dokumen Penawaran, dan Undangan Pembuktian tidak ditampilkan.</div>';
    return sec(2, 'Cover', `${fxa('cvJudul1', 'Judul dokumen', A.judul1, { area: 1 })}${fxa('cvJudul2', 'Nama paket pada cover', A.judul2, { area: 1 })}
      <div class=zb><b>Nilai Pagu &amp; HPS</b> diambil dari data paket: ${rp(num(p.pagu))} · ${rp(num(p.hps))}. Ubah di data paket (kotak HPS Produk).</div>
      <div class="fld src"><label>Pemenang (hanya pemenang yang tampil di cover &amp; daftar isi)</label>${winTxt}</div>
      ${w ? fxa('cvPelaksana', 'Pelaksana', A.pelaksana) + fxa('cvHarga', 'Harga penawaran', rp(w.nilai), { seed: String(w.nilai), ph: 'angka, mis. 13602951625' }) : ''}
      ${fxa('cvSatker', 'Satuan kerja', A.satker, { area: 1 })}${fxa('cvUnit', 'Blok bawah cover (unit, kementerian, tahun)', A.unit, { area: 1 })}`)
    + sec(3, 'Daftar isi', `<div class=fld><label>Urutan &amp; dokumen yang dimuat <span class=muted>(centang untuk menampilkan, ↑ ↓ untuk mengubah urutan)</span></label><div class=cvl>${all.map(row).join('')}</div></div>
      <div class=fld style="margin-top:12px"><label>Surat Permintaan Pemilihan Penyedia dari PPK</label></div>
      ${fxa('cvPpkPeng', 'Dari', A.ppkPeng)}<div class=g2>${fx('cvPpkNo', 'Nomor surat', { ph: 'mis. B-1004/SR.340/B.4/11/2026' })}${fx('cvPpkTgl', 'Tanggal surat', { t: 'date' })}</div>${fxa('cvPpkHal', 'Perihal', A.ppkHal, { area: 1 })}${fxa('cvLampiran', 'Lampiran surat (satu per baris; huruf a, b, c otomatis)', A.lampiran, { area: 1 })}
      ${w ? `<div class="fld"><label>Dokumen Penawaran Penyedia — hanya milik pemenang (satu per baris; huruf a, b, c otomatis)</label><textarea data-k=cvTawar rows=3 placeholder="mis. Surat Penawaran&#10;Dokumen Kualifikasi&#10;Daftar Kuantitas dan Harga">${esc(L.cvTawar ?? '')}</textarea><p class=srch>Kosongkan bila tidak perlu rincian. Dokumen peserta lain tidak ikut dilampirkan.</p></div>` : ''}
      ${fx('cvTek', 'Lampiran tambahan pada BA Klarifikasi Teknis (opsional)', { ph: 'mis. Surat Kuasa, Surat Keterangan Non-PKP, dan Stok Ketersediaan' })}
      ${fx('cvXtra', 'Dokumen lain (satu per baris, opsional; muncul di daftar urutan di atas)', { area: 1 })}`);
  };

  /* naik/turun butir daftar isi: bergeser terhadap butir tampil terdekat */
  onWire((f) => {
    f.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-cvmv]'); if (!b || L.tpl !== 'cover') return;
      const [k, dir] = b.dataset.cvmv.split('|'), p = paketOf(L) || {}, all = urut(L, daftarAll(L, p)).map((x) => x[0]), on = (x) => (L['cvi_' + x] ?? daftarAll(L, p).find((y) => y[0] === x)[4]) !== false;
      const i = all.indexOf(k); let j = i + +dir; while (j >= 0 && j < all.length && !on(all[j])) j += +dir;
      if (i < 0 || j < 0 || j >= all.length) return;
      [all[i], all[j]] = [all[j], all[i]]; L.cvOrd = all; dirty(); rerender();
    });
  });
})();
