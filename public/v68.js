/* v68 — dokumen TENDER: Undangan Aanwijzing, BA Evaluasi Dokumen Penawaran, BA Penetapan Pemenang,
   plus BA Klarifikasi & Laporan Hasil Pemilihan versi Tender. Mendukung pengadaan tunggal (tanpa lot) maupun per lot. */
(() => {
  const NS = 'Memenuhi Syarat', TNS = 'Tidak Memenuhi Syarat';
  TPL.aanw = { n: 'Undangan pemberian penjelasan (Aanwijzing)', d: 'Undangan pemberian penjelasan (aanwijzing) paket tender.', i: '✉' };
  TPL.evtdr = { n: 'BA evaluasi dokumen penawaran (Tender)', d: 'Berita acara evaluasi administrasi, teknis, harga & kualifikasi tender — satu pengadaan atau per lot.', i: '✓' };
  TPL.tpem = { n: 'BA penetapan pemenang (Tender)', d: 'Berita acara penetapan pemenang tender — satu pengadaan atau per lot.', i: '★' };
  ['aanw', 'evtdr', 'tpem'].forEach((k) => { if (!KEYS.includes(k)) KEYS.push(k); });
  if (typeof PNO !== 'undefined') { PNO.evtdr = 'n'; PNO.tpem = 'n'; }

  /* ---------- data & perhitungan ---------- */
  const mkP = () => ({ nama: '', alamat: '', npwp: '', adm: NS, admKet: '', kual: NS, kualKet: '' });
  const mkLot = (hps) => ({ nama: '', hps: hps || '', off: [], tek: [], tekKet: [], win: '' });
  const lotsOf = (l) => ((l.lots || []).length ? (l.lotMode === 'lot' ? l.lots : l.lots.slice(0, 1)) : []);
  const multi = (l) => l.lotMode === 'lot' && (l.lots || []).length > 0;
  const lbl = (l, i) => `${l.lotAwal || 'Lot'} ${i + 1}`;
  const fmt = (n) => (n ? Number(n).toLocaleString('id-ID') : '-');
  const ok = (s) => !/^tidak/i.test(s || '');
  const tdCalc = (l) => {
    const P = (l.tdPes || []).map((q, i) => ({ q, i })).filter((x) => String(x.q.nama || '').trim());
    const per = lotsOf(l).map((lot) => {
      const rows = P.map(({ q, i }) => ({ i, q, nilai: num(lot.off && lot.off[i]), tek: (lot.tek && lot.tek[i]) || NS, tekKet: (lot.tekKet && lot.tekKet[i]) || '' })).filter((r) => r.nilai > 0);
      rows.forEach((r) => {
        const a = [];
        if (!ok(r.q.adm)) a.push(r.q.admKet || 'Tidak memenuhi syarat administrasi');
        if (!ok(r.tek)) a.push(r.tekKet || 'Tidak memenuhi syarat teknis');
        if (!ok(r.q.kual)) a.push(r.q.kualKet || 'Tidak memenuhi syarat kualifikasi');
        r.alasan = a; r.lulus = !a.length;
      });
      rows.sort((a, b) => a.nilai - b.nilai);
      const wv = lot.win;
      const w = wv === 'gagal' ? undefined : wv !== '' && wv != null ? rows.find((r) => r.i === +wv) : rows.find((r) => r.lulus);
      return { lot, rows, w };
    });
    return { P, per };
  };
  const jmlMasuk = (C) => C.P.filter(({ i }) => C.per.some((x) => x.rows.some((r) => r.i === i))).length;
  /* BA evaluasi tender sebagai "BA hasil evaluasi" semu, agar laporan hasil & undangan pembuktian bisa menariknya otomatis */
  const evAsEval = (e) => {
    const C = tdCalc(e);
    const items = C.per.map((x) => {
      const pes = x.rows.map((r) => ({ nama: r.q.nama, nilai: r.nilai, st: r.lulus ? 'Memenuhi' : 'Tidak Memenuhi', ket: r.lulus ? NS : r.alasan.join('; ') }));
      const wi = x.w ? x.rows.indexOf(x.w) : -1;
      return { nama: x.lot.nama, pes, win: wi < 0 ? 'gagal' : wi, jml: pes.length };
    });
    return { ...e, tpl: 'eval', items: items.length ? items : [{ nama: '', pes: [], win: '' }] };
  };
  const _lo = lastOf;
  lastOf = (pid, t) => { const r = _lo(pid, t); if (r || t !== 'eval') return r; const e = _lo(pid, 'evtdr'); return e ? evAsEval(e) : undefined; };

  const isTdr = (l) => { const p = paketOf(l); return p && p.pem === 'Tender'; };

  /* ---------- inisialisasi ---------- */
  const init = (l) => {
    const p = paketOf(l) || {};
    if (l.tpl === 'evtdr') {
      l.lotMode ||= 'tunggal'; l.tdPes ||= [mkP(), mkP(), mkP()]; l.lots ||= [mkLot(p.hps)];
      l.lots.forEach((t) => { t.off ||= []; t.tek ||= []; t.tekKet ||= []; if (t.win == null) t.win = ''; });
    }
    if (l.tpl === 'tpem') { l.lotMode ||= 'tunggal'; l.tw ||= []; }
    if (l.tpl === 'aanw' && !l.pen) l.pen = { ppk: true, tim: true, pokja: true };
    return l;
  };
  const _norm = norm;
  norm = function (l) { _norm.apply(this, arguments); return init(l); };
  const pullTw = (l) => {
    const e = lastOf(l.pid, 'evtdr'); if (!e) return false;
    init(e); const C = tdCalc(e);
    l.lotMode = e.lotMode; l.lotAwal = e.lotAwal || l.lotAwal;
    l.tw = C.per.map((x) => ({ judul: x.lot.nama || '', nama: x.w ? x.w.q.nama : '', alamat: x.w ? x.w.q.alamat : '', npwp: x.w ? x.w.q.npwp : '', nilai: x.w ? x.w.nilai : '', hps: x.lot.hps }));
    if (!l.tw.length) l.tw = [{ judul: '', nama: '', alamat: '', npwp: '', nilai: '' }];
    return true;
  };
  const _nl = newLetter;
  newLetter = function (tpl, from) {
    const l = _nl.apply(this, arguments);
    if (tpl === 'tpem' && !(from && from.tpl === 'tpem')) {
      init(l); pullTw(l);
      const lp = lastOf(l.pid, 'lap'); if (lp) { l.bhpNo = nomor(lp); l.bhpTgl = lp.tgl; }
      if (!l.tw.length) l.tw = [{ judul: '', nama: '', alamat: '', npwp: '', nilai: '' }];
    }
    if (tpl === 'aanw') Object.assign(l, { jam: l.jam || '13.00', jamSel: l.jamSel ?? '14.59', cara: l.cara || 'Daring', pen: l.pen || { ppk: true, tim: true, pokja: true } });
    if (tpl === 'evtdr' && !l.dpNo) { const d = lastOf(l.pid, 'tender'); if (d) l.dpNo = d.dpNo || ''; }
    return init(l);
  };

  /* ---------- teks otomatis ---------- */
  const _A = A;
  const tdrText = (s) => String(s)
    .replace(/Peraturan Lembaga Kebijakan Pengadaan Barang\/Jasa Pemerintah Nomor 2 Tahun 2026 tentang Katalog Elektronik pada Pengadaan Barang\/Jasa Pemerintah;/g, 'Dokumen Pemilihan Tender paket ini beserta perubahannya;')
    .replace(/melakukan (tender|mini[ -]kompetisi) kembali, menggunakan metode E-purchasing lainnya melalui Katalog Elektronik, atau menggunakan metode pemilihan penyedia lainnya/gi, 'melakukan tender ulang atau menggunakan metode pemilihan penyedia lainnya')
    .replace(/MINI[ -]KOMPETISI/g, 'TENDER')
    .replace(/Berita Acara Hasil Evaluasi Mini[ -]Kompetisi/g, 'Berita Acara Evaluasi Dokumen Penawaran')
    .replace(/hasil mini kompetisi katalog elektronik/gi, 'hasil pemilihan tender')
    .replace(/melalui katalog elektronik mini kompetisi [A-Za-z-]+, kontrak harga satuan/gi, 'melalui tender elektronik pada Portal LPSE')
    .replace(/Penayangan mini kompetisi pada (<a[^>]*>)?https:\/\/katalog\.inaproc\.id\/(<\/a>)? dilaksanakan mulai/gi, 'Pemasukan dokumen penawaran tender dilaksanakan mulai')
    .replace(/papan peringkat (mini[ -]kompetisi|kompetisi)/gi, 'urutan penawaran harga terendah hasil evaluasi')
    .replace(/penayangan mini[ -]kompetisi/gi, 'pemasukan penawaran tender')
    .replace(/Pelaksanaan Katalog Elektronik/g, 'Pelaksanaan Tender')
    .replace(/Katalog Elektronik [–-] Mini Kompetisi (Non-)?Itemized \/ Harga Satuan/g, 'Tender Elektronik / Harga Satuan')
    .replace(/Laporan Hasil Katalog Elektronik Paket/g, 'Laporan Hasil Pemilihan Tender Paket')
    .replace(/Mini[ -]Kompetisi/g, 'Tender').replace(/mini[ -]kompetisi/g, 'tender')
    .replace(/https:\/\/katalog\.inaproc\.id\//g, 'Portal LPSE')
    .replace(/aplikasi katalog elektronik/gi, 'Portal LPSE').replace(/portal Katalog Elektronik/gi, 'Portal LPSE')
    .replace(/Mini Tender/g, 'Tender');
  A = function (l) {
    const a = _A.apply(this, arguments), p = paketOf(l) || {}, v = vars(l);
    if (l.tpl === 'aanw') {
      a.hal = `Undangan Pemberian Penjelasan (Aanwijzing) ${p.nama || ''}`.trim();
      a.isi = `Menindaklanjuti Surat Tugas ${p.pejabatST || S().pejabat} Nomor : ${p.stNo || '......'} tanggal ${tgl(p.stTgl)} tentang Pokja Pemilihan Barang/Jasa Pekerjaan ${p.nama || '......'}, bersama ini Pokja Pemilihan akan melakukan Pemberian Penjelasan (Aanwijzing) paket pekerjaan dimaksud.`;
      a.acara = `Pemberian Penjelasan (Aanwijzing) Pekerjaan ${p.nama || '......'}`;
      a.tembusan = `Kepala ${S().unitBaris || 'Biro Umum dan Pengadaan'} ${S().instansiKop || 'Kementerian Pertanian'}\nInspektur Jenderal ${S().instansiKop || 'Kementerian Pertanian'}`;
    }
    if (l.tpl === 'lap' && isTdr(l)) ['hal', 'dasar', 'pel', 'tindak', 'penutup', 'tembusan'].forEach((k) => { if (typeof a[k] === 'string') a[k] = tdrText(a[k]); });
    if (l.tpl === 'bukti' && isTdr(l)) ['hal', 'minta', 'tembusan'].forEach((k) => { if (typeof a[k] === 'string') a[k] = tdrText(a[k]); });
    return a;
  };

  /* ---------- R.aanw ---------- */
  R.aanw = function (l, p, v) {
    const pen = l.pen || {}, rec = [pen.ppk && (p.ppk || 'Pejabat Pembuat Komitmen ' + (p.satker || '')), pen.tim && 'Tim Teknis Kegiatan', pen.pokja && 'Kelompok Kerja Pemilihan Penyedia ' + (p.nama || ''), ...lines(l.lain)].filter(Boolean);
    return `${headBlock(l, gv(l, 'hal'))}${yth(rec, l.di || 'Jakarta')}
    <p style="margin-top:20px">${esc(gv(l, 'isi'))}</p><p style="margin-bottom:4px">Sehubungan dengan hal tersebut kami mengharapkan kehadiran Saudara pada:</p>
    ${kv([['Hari/Tanggal', l.tglKeg ? `${hari(l.tglKeg)}, ${tgl(l.tglKeg)}` : '…………'], ['Waktu', `${esc(l.jam)} ${S().zona} – ${l.jamSel ? esc(l.jamSel) + ' ' + S().zona : 'Selesai'}`], ...tempatRows(l), ['Acara', esc(gv(l, 'acara'))]], 100)}
    ${l.tambah ? `<p>${nl(l.tambah)}</p>` : ''}<p>${esc(l.penutup ?? 'Demikian, atas perhatian dan kerjasamanya diucapkan terima kasih.')}</p>${ttdUndang(l)}${tembus(gv(l, 'tembusan'), true)}`;
  };

  /* ---------- R.evtdr ---------- */
  const TH = 'background:#dbe5f1';
  const RK = ['#92d050', '#d8e4bc', '#ffff00', '#f2dcdb', '#e6b8b7'];
  R.evtdr = function (l, p, v) {
    init(l);
    const C = tdCalc(l), L2 = C.per, mu = multi(l), P = C.P, np = P.length || 1, nm = esc(l.kegiatan || p.nama || '......');
    const lot = mu ? 'masing-masing lot' : '';
    const hdrL = l.hdrL != null && l.hdrL !== '' ? l.hdrL : `${String(S().unitBaris || 'Biro Umum dan Pengadaan').toUpperCase()}\n${String(S().instansiKop || p.instansi || S().instansi || 'Kementerian Pertanian').toUpperCase()}`;
    const hdr = `<table class=b style="width:100%;table-layout:fixed;margin:0 0 10px"><colgroup><col style="width:17%"><col style="width:3%"><col style="width:30%"><col style="width:12%"><col style="width:3%"><col style="width:35%"></colgroup><tr><td colspan=3 style="text-align:center">${nl(hdrL)}</td><td colspan=3 style="text-align:center"><b style="font-weight:400">BERITA ACARA<br>EVALUASI DOKUMEN PENAWARAN</b></td></tr>
      <tr><td style="text-align:left">Nama Paket</td><td>:</td><td style="text-align:left">${nm}</td><td style="text-align:left">Nomor</td><td>:</td><td style="text-align:left">${nomor(l)}</td></tr>
      <tr><td style="text-align:left">Uraian Pekerjaan</td><td>:</td><td style="text-align:left">${nl(l.uraian || p.uraian || p.nama || '')}</td><td style="text-align:left">Tanggal</td><td>:</td><td style="text-align:left">${tgl(l.tgl)}</td></tr></table>`;
    const dasar = lines(l.dasarT != null && l.dasarT !== '' ? l.dasarT : `Peraturan Presiden Nomor 16 Tahun 2018 tentang Pengadaan Barang/Jasa Pemerintah dan aturan perubahan serta turunannya; dan\nDokumen Pemilihan ${p.nama || '......'} Nomor ${l.dpNo || '......'} tanggal ${tgl(l.dpTgl)} beserta perubahannya.`);
    const dasarH = dasar.map((t, i) => `<p style="margin:0 0 0 7mm;padding-left:7mm;text-indent:-7mm;text-align:justify">${i + 1})&nbsp;&nbsp;${esc(t)}</p>`).join('');
    const nMasuk = l.jmlMasuk !== undefined && String(l.jmlMasuk).trim() !== '' ? num(l.jmlMasuk) : jmlMasuk(C), nDaftar = num(l.jmlDaftar);
    const rg = (a, b) => (a && b ? `antara tanggal ${tgl(a)} s.d ${tgl(b)}` : a ? `pada tanggal ${tgl(a)}` : 'antara tanggal ...... s.d ......');
    const kata = (n) => `${n} (${tb(n) ? cap(tb(n)) : 'Nol'})`;
    const head = (t) => `<tr><th rowspan=2 style="${TH};width:11%">Peserta/<br>${mu ? 'Lot' : 'Item'}</th><th colspan=${np} style="${TH}">${t}</th>${t.startsWith('Penawaran') ? `<th rowspan=2 style="${TH};width:14%">Harga Perkiraan Sendiri (HPS) (Rp)</th>` : ''}</tr><tr>${P.map(({ q }) => `<th style="${TH}">${esc(q.nama)}</th>`).join('') || `<th style="${TH}">......</th>`}</tr>`;
    const tbl = (inner) => `<table class="b ind1" style="table-layout:fixed;font-size:9pt;width:100%;margin:6px 0">${inner}</table>`;
    const cellAt = (x, i) => x.rows.find((r) => r.i === i);
    const labelOf = (i) => (mu ? lbl(l, i) : 'Penawaran');
    const matrix = (withHps, cellFn, total) => {
      let rows = L2.map((x, k) => `<tr><td style="text-align:left">${labelOf(k)}</td>${P.map(({ i }) => `<td style="${'text-align:right'}">${cellFn(x, i, k)}</td>`).join('') || '<td></td>'}${withHps ? `<td style="text-align:right">${fmt(num(x.lot.hps))}</td>` : ''}</tr>`).join('');
      if (total && mu) rows += `<tr><td style="text-align:left"><b>Total</b></td>${P.map(({ i }) => `<td style="text-align:right"><b>${fmt(L2.reduce((s, x) => s + ((cellAt(x, i) || {}).nilai || 0), 0))}</b></td>`).join('')}${withHps ? `<td style="text-align:right"><b>${fmt(L2.reduce((s, x) => s + num(x.lot.hps), 0))}</b></td>` : ''}</tr>`;
      return rows;
    };
    const penawaranT = tbl(head('Penawaran Peserta Tender (Rp)') + matrix(true, (x, i) => { const r = cellAt(x, i); return r ? fmt(r.nilai) : '-'; }, true));
    const koreksiT = tbl(head('Penawaran Terkoreksi (Rp)') + matrix(true, (x, i) => { const r = cellAt(x, i); return r ? fmt(r.nilai) : '-'; }, true).replace(/(<th rowspan=2 style="[^"]*">Harga)/, '$1'));
    const admT = `<table class="b ind1" style="width:100%;table-layout:fixed;font-size:10pt;margin:4px 0"><tr><th style="width:8%">No.</th><th style="width:34%">Nama Penyedia</th><th style="width:26%">Hasil Evaluasi Administrasi</th><th>Keterangan</th></tr>${P.map(({ q }, k) => `<tr><td style="text-align:center">${k + 1}.</td><td class=kt style="text-align:left">${esc(q.nama)}</td><td class=kt style="text-align:center">${esc(q.adm || NS)}</td><td class=kt style="text-align:justify">${esc(ok(q.adm) ? (q.admKet || '-') : (q.admKet || '-'))}</td></tr>`).join('') || '<tr><td colspan=4 style="height:22px"></td></tr>'}</table>`;
    const kualT = `<table class="b ind1" style="width:100%;table-layout:fixed;font-size:10pt;margin:4px 0"><tr><th style="width:8%">No.</th><th style="width:34%">Nama Penyedia</th><th style="width:26%">Hasil Evaluasi Kualifikasi</th><th>Keterangan</th></tr>${P.map(({ q }, k) => `<tr><td style="text-align:center">${k + 1}.</td><td class=kt style="text-align:left">${esc(q.nama)}</td><td class=kt style="text-align:center">${esc(q.kual || NS)}</td><td class=kt style="text-align:justify">${esc(q.kualKet || '-')}</td></tr>`).join('') || '<tr><td colspan=4 style="height:22px"></td></tr>'}</table>`;
    const tekT = tbl(head('Hasil Evaluasi Teknis') + matrix(false, (x, i) => { const r = cellAt(x, i); if (!r) return '-'; if (!ok(r.q.adm)) return '-'; return `<span style="display:block;text-align:center">${esc(r.tek)}${!ok(r.tek) && r.tekKet ? ` (${esc(r.tekKet)})` : ''}</span>`; }, false));
    const rankOf = (x, i) => { const el = x.rows.filter((r) => ok(r.q.adm) && ok(r.tek)); const k = el.findIndex((r) => r.i === i); return k; };
    const hargaT = tbl(head('Penawaran Terkoreksi (Rp)').replace(/<th rowspan=2[^>]*>Harga[^<]*<\/th>/, '') + matrix(false, (x, i) => {
      const r = cellAt(x, i); if (!r) return '-'; if (!ok(r.q.adm)) return '-';
      if (!ok(r.tek)) return '<span style="display:block;text-align:center">Tidak Lulus<br>Evaluasi Teknis</span>';
      return `<span style="display:block;background:${RK[Math.min(rankOf(x, i), 4)]};margin:-3px;padding:3px">${fmt(r.nilai)}</span>`;
    }, false));
    const legend = `<table style="border-collapse:collapse;margin:2px 0 8px 7mm"><tr>${RK.map((c) => `<td style="width:46px;height:12px;border:1px solid #000;background:${c}"></td>`).join('')}</tr></table>`;
    const win = L2.map((x, k) => ({ x, k }));
    const kes = mu
      ? `<table class="b ind1" style="width:100%;table-layout:fixed;font-size:10pt;margin:6px 0"><tr><th style="width:7%">No.</th><th style="width:36%">Pemaketan</th><th style="width:30%">Pemenang</th><th>Nilai Penawaran</th></tr>${win.map(({ x, k }) => `<tr><td style="text-align:center">${k + 1}.</td><td class=kt style="text-align:left"><b style="font-weight:400">${lbl(l, k)}</b>${x.lot.nama ? `<br>${esc(x.lot.nama)}` : ''}</td><td class=kt style="text-align:center">${x.w ? esc(x.w.q.nama) : '<i>Tidak ada pemenang</i>'}</td><td style="text-align:center">${x.w ? 'Rp ' + fmt(x.w.nilai) : '-'}</td></tr>`).join('')}</table>`
      : (() => { const x = L2[0]; return x && x.w ? `<p class=in1>Berdasarkan hasil evaluasi administrasi, teknis, harga dan kualifikasi ditetapkan pemenang tender ${nm} yaitu <b>${esc(x.w.q.nama)}</b> dengan nilai penawaran terkoreksi ${rupiahKata(x.w.nilai)}.</p>` : `<p class=in1>Berdasarkan hasil evaluasi administrasi, teknis, harga dan kualifikasi tidak terdapat peserta yang memenuhi persyaratan sehingga tender dinyatakan <b>gagal</b>.</p>`; })();
    const H1 = (n, t) => hl(1, n + '.', t, 0), H2 = (n, t) => hl(2, n + '.', t, 0);
    const para = (t) => `<p class=in1 style="text-align:justify;margin-top:3px;text-indent:0">${t}</p>`;
    const under = (t) => `<p style="margin:2px 0 2px 14mm;text-align:justify;text-indent:0">${t}</p>`;
    return `${hdr}
    <p>Pada hari ini ${kataTgl(l.tgl)}, berdasarkan Surat Tugas ${esc(p.pejabatST || S().pejabat)} Nomor ${esc(p.stNo || '......')} tanggal ${tgl(p.stTgl)}, tentang Kelompok Kerja Pemilihan ${nm}, secara online melalui media Portal LPSE ${esc(S().instansiKop || 'Kementerian Pertanian')} sebagaimana dituangkan dalam Dokumen Pemilihan Secara Elektronik (DPSE), telah melakukan Evaluasi Administrasi, Harga, Teknis dan Kualifikasi. Kegiatan evaluasi penawaran ini dilaksanakan atas dasar:</p>${dasarH}
    ${H1('A', 'Dalam pembukaan dokumen penawaran diperoleh hasil sebagai berikut :')}
    ${H2(1, `Peserta yang mendaftar ${rg(l.dftMulai, l.dftSelesai)} sebanyak ${kata(nDaftar)} peserta tender, peserta yang memasukkan dokumen penawaran ${rg(l.masukMulai, l.masukSelesai)} sebanyak ${kata(nMasuk)} peserta;`)}
    ${H2(2, mu ? 'Pembukaan Penawaran dilakukan berdasarkan lot pekerjaan dengan hasil sebagai berikut:' : 'Pembukaan Penawaran dilakukan dengan hasil sebagai berikut:')}
    ${penawaranT}
    ${H1('B', 'Koreksi Aritmatik')}
    ${H2(1, 'Sebelum evaluasi penawaran, telah dilakukan koreksi aritmatik dengan ketentuan sebagai berikut:')}
    ${['Volume dan/atau jenis pekerjaan yang tercantum dalam daftar kuantitas dan harga disesuaikan dengan yang tercantum dalam Dokumen Pengadaan;', 'Jenis pekerjaan yang tidak tercantum dalam daftar kuantitas dan harga disesuaikan dengan jenis pekerjaan yang tercantum dalam Dokumen Pengadaan; dan', 'Hasil koreksi aritmatik pada bagian lumpsum tidak boleh mengubah nilai total harga penawaran.'].map((t, i) => hl(3, 'abc'[i] + ')', t, 0)).join('')}
    ${H2(2, 'Koreksi aritmatik dilaksanakan terhadap seluruh penawaran yang disampaikan oleh peserta pelelangan.')}
    ${H2(3, `Berdasarkan hasil koreksi aritmatik ${lot ? lot + ' ' : ''}tidak terdapat kesalahan penjumlahan maupun pengalian, dengan hasil koreksi aritmatik sebagai berikut :`)}
    ${koreksiT}
    ${para(`Berdasarkan hasil koreksi aritmatik dinyatakan bahwa seluruh harga penawaran terkoreksi masih dibawah total nilai HPS yang ditetapkan.`)}
    ${H1('C', 'Evaluasi Penawaran')}
    ${para(`Metode evaluasi yang digunakan adalah sistem gugur sebagaimana tertuang dalam Dokumen Pemilihan ${nm} Nomor ${esc(l.dpNo || '......')} tanggal ${tgl(l.dpTgl)} beserta perubahannya. Tahapan evaluasi dimulai dari koreksi aritmatik, evaluasi administrasi, evaluasi teknis, evaluasi harga dan evaluasi kualifikasi, diurutkan dari penawaran harga paling murah${mu ? ' dari masing-masing lot' : ''}.`)}
    ${para('Apabila setelah dilakukan evaluasi terdapat peserta tender yang tidak memenuhi syarat administrasi, maka tidak dilanjutkan ke tahap evaluasi teknis, demikian pula apabila terdapat peserta tender yang tidak memenuhi syarat teknis tidak dilanjutkan ke tahap evaluasi harga dan seterusnya.')}
    ${para(`Evaluasi dilakukan dari penawaran harga paling murah${mu ? ' dari masing-masing lot' : ''} dengan cara meneliti secara seksama kesesuaian antara dokumen yang diminta dengan dokumen yang diserahkan, serta validitas seluruh dokumen penawaran baik dari segi aspek administrasi, aspek teknis, aspek harga dan aspek kualifikasi yang diajukan oleh masing-masing peserta tender di atas.`)}
    ${H2(1, 'Evaluasi Administrasi')}
    ${under('Evaluasi administrasi dilakukan terhadap:')}${['jangka waktu berlakunya surat penawaran tidak kurang dari 90 (sembilan puluh) hari setelah batas akhir pemasukan penawaran yang ditetapkan;', 'bertanggal.', 'Ditandatangani oleh wakil yang sah dari peserta'].map((t, i) => `<p style="margin:0 0 0 21mm;padding-left:7mm;text-indent:-7mm">${'abc'[i]}.&nbsp;&nbsp;${t}</p>`).join('')}
    ${under('Berdasarkan hasil evaluasi terhadap persyaratan administrasi dapat dinyatakan sebagai berikut:')}${admT}
    ${H2(2, 'Evaluasi Teknis')}
    ${under('Evaluasi teknis dilakukan terhadap penawaran yang secara substansial responsif terhadap syarat-syarat administrasi. Evaluasi teknis dilakukan dengan membandingkan antara persyaratan dengan pemenuhan meliputi unsur-unsur seperti spesifikasi teknis barang, waktu pelaksanaan, identitas barang, layanan purna jual serta persyaratan lain yang ditetapkan.')}${tekT}
    ${H2(3, 'Evaluasi Harga')}
    ${under(`Evaluasi harga dilakukan berdasarkan harga yang terkoreksi secara aritmatik terhadap penawaran yang responsif secara substansial terhadap persyaratan administratif dan teknis untuk menentukan penawaran terendah hasil evaluasi, adapun hasil evaluasi harga sebagai berikut:`)}
    <p class=kn style="margin:4px 0 2px 14mm;text-align:left">Urutan penawaran harga dari yang paling rendah ke penawaran tinggi${mu ? ' dari masing-masing lot' : ''}:</p>${legend}${hargaT}
    ${H2(4, 'Evaluasi Kualifikasi')}
    ${under('Evaluasi kualifikasi dilakukan terhadap peserta tender dengan harga terkoreksi terendah dan secara administratif dan teknis responsif secara substansial dengan syarat-syarat yang ditentukan dalam kualifikasi seperti yang telah ditetapkan didalam dokumen kualifikasi.')}
    ${under('Adapun hasil evaluasi kualifikasi sebagai berikut:')}${kualT}
    ${H2(5, 'Kesimpulan Hasil Evaluasi Administrasi, Teknis, Harga dan Kualifikasi')}
    ${mu ? under(`Berdasarkan hasil evaluasi administrasi, teknis, harga dan kualifikasi ditetapkan pemenang tender ${nm} masing-masing lot sebagai berikut:`) : ''}${kes}
    <p style="margin-top:12px">Demikian Berita Acara ini dibuat dengan penuh tanggung jawab, untuk dapat dipergunakan sebagaimana mestinya.</p>${angTable(l, { title: 'Pokja Pemilihan ' + (p.satkerPokja || 'Barang/Jasa ' + (S().unitBaris || '')) })}`;
  };

  /* ---------- R.tpem ---------- */
  R.tpem = function (l, p, v) {
    init(l);
    const tw = l.tw && l.tw.length ? l.tw : [{ judul: '', nama: '', alamat: '', npwp: '', nilai: '' }], mu = l.lotMode === 'lot';
    const hpsT = (() => { const e = lastOf(l.pid, 'evtdr'); const s = e ? lotsOf(init(e)).reduce((a, t) => a + num(t.hps), 0) : 0; return s || num(p.hps); })();
    const blok = (x, i) => `${mu ? `<p class=kn style="margin:14px 0 3px;text-align:left"><b>${esc(String(l.lotAwal || 'Lot').toUpperCase())} ${i + 1}.${x.judul ? ' ' + esc(x.judul) : ''}</b></p>` : '<div style="height:4px"></div>'}${kv([['Nama Perusahaan', esc(x.nama || '......')], ['Alamat', esc(x.alamat || '......')], ['NPWP', esc(x.npwp || '......')], ['Penawaran biaya terkoreksi', x.nilai ? `Rp ${fmt(num(x.nilai))} <i>(${cap(tb(num(x.nilai)))} rupiah)</i>` : '......']], 170)}`;
    return `<p class=tc style="margin:0">BERITA ACARA PENETAPAN PEMENANG</p><p class=tc style="font-weight:400;margin-top:4px">Nomor : ${nomor(l)}</p>
    <p>Pada hari ini ${kataTgl(l.tgl)}, telah dilakukan Penetapan Pemenang Tender berdasarkan Berita Hasil Pemilihan Nomor : ${esc(l.bhpNo || '......')} tanggal ${tgl(l.bhpTgl)} untuk paket pengadaan :</p>
    ${kv([['Kode RUP', esc(l.rup || p.rup || '......')], ['Nama pengadaan', esc(l.kegiatan || p.nama || '......')], ['Pagu Anggaran', rupiahKata(num(l.pagu || p.pagu))], ['Nilai Total HPS', rupiahKata(num(l.hpsT || hpsT))], ['Sumber Dana', esc(l.sumber || `${p.sumber || ''} ${p.tahun || yr(l)}`.trim() || '......')], ['Satker', esc(l.satkerT || p.satker || '......')]], 150)}
    <p class="tc kn" style="margin:20px 0 4px"><b>Calon Pemenang</b></p>
    ${tw.map(blok).join('')}
    <p style="margin-top:14px">Demikian Berita Acara ini di buat untuk dipergunakan sebagaimana mestinya.</p><p style="text-align:right;margin:14px 0 0">${esc(l.kota)}, ${tgl(l.tgl)}</p>${angTable(l, { title: 'Pokja Pemilihan Barang/Jasa ' + (S().unitBaris || '') })}`;
  };

  /* ---------- Laporan Hasil / BA Klarifikasi / Undangan pembuktian versi Tender ---------- */
  const wrapTdr = (k, post) => { const o = R[k]; if (!o) return; R[k] = function (l, p, v) { const h = o.apply(this, arguments); return isTdr(l) ? post(tdrText(h), l, p) : h; }; };
  wrapTdr('bakla', (h) => h);
  wrapTdr('bukti', (h) => h);
  wrapTdr('lap', (h, l, p) => {
    const e = lastOf(l.pid, 'evtdr'); if (!e || !multi(init(e))) return h;
    const C = tdCalc(e), i0 = h.indexOf('Hasil Pemilihan</span></p>'); if (i0 < 0) return h;
    const t0 = h.indexOf('<table', i0), t1 = h.indexOf('</table>', t0); if (t0 < 0 || t1 < 0) return h;
    const tab = `<table class="b ev ind1" style="table-layout:fixed;font-size:10pt;margin:6px 0"><tr><th style="width:7%">No.</th><th style="width:34%">Pemaketan</th><th style="width:30%">Pemenang</th><th>Nilai Penawaran</th></tr>${C.per.map((x, k) => `<tr><td style="text-align:center">${k + 1}.</td><td class=kt>${lbl(e, k)}${x.lot.nama ? ' — ' + esc(x.lot.nama) : ''}</td><td class=kt>${x.w ? esc(x.w.q.nama) : '<i>Tidak ada pemenang</i>'}</td><td class=nw>${x.w ? 'Rp ' + fmt(x.w.nilai) : '-'}</td></tr>`).join('')}</table>`;
    h = h.slice(0, t0) + tab + h.slice(t1 + 8);
    return h.replace(/<p class=in1>Berdasarkan hasil evaluasi dan pembuktian[\s\S]*?<\/p>/, `<p class=in1>Berdasarkan hasil evaluasi dan pembuktian kualifikasi, Pokja Pemilihan menetapkan pemenang tender masing-masing ${(e.lotAwal || 'lot').toLowerCase()} sebagaimana tabel di atas, sebagaimana dituangkan dalam Berita Acara Evaluasi Dokumen Penawaran Nomor ${esc(nomor(e))} tanggal ${tgl(e.tgl)}.</p>`);
  });

  /* ---------- formulir ---------- */
  const pin = (path, ph, o = {}) => `<input ${o.cls ? `class="${o.cls}"` : ''} data-p="${path}" value="${esc(getP(L, path) ?? '')}" placeholder="${esc(ph || '')}" ${o.rr ? 'data-rr68=1' : ''}>`;
  const psel = (path, opts, o = {}) => { const v = getP(L, path) ?? opts[0]; const ov = Array.isArray(opts[0]) ? opts : opts.map((x) => [x, x]); return `<select data-p="${path}" ${o.rr ? 'data-rr68=1' : ''}>${ov.map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`; };
  const btn = (op, t, cls = 'btn s') => `<button type=button class="${cls}" data-v68="${op}">${t}</button>`;
  const modeBox = () => `<div class=fld><label>Jenis pengadaan</label><div class=seg>${[['tunggal', 'Satu pengadaan (tanpa lot)'], ['lot', 'Per lot / produk']].map(([k, n]) => `<a class="${(L.lotMode || 'tunggal') === k ? 'on' : ''}" data-v68="mode:${k}">${n}</a>`).join('')}</div></div>${L.lotMode === 'lot' ? fx('lotAwal', 'Sebutan tiap bagian', { opts: ['Lot', 'Produk', 'Paket', 'Item'], val: 'Lot' }) : ''}`;

  FB.aanw = function () {
    return sec(2, 'Penerima undangan', `${['ppk:Pejabat Pembuat Komitmen (dari data paket)', 'tim:Tim Teknis Kegiatan', 'pokja:Kelompok Kerja Pemilihan Penyedia (nama paket otomatis)'].map((x) => { const [k, n] = x.split(':'); return `<label class=cbx><input type=checkbox data-pen=${k} ${(L.pen || {})[k] ? 'checked' : ''}>${n}</label>`; }).join('')}${fx('lain', 'Penerima tambahan (satu per baris)', { area: 1 })}${fx('di', 'di (kota / “Tempat”)', { val: 'Jakarta' })}`)
      + sec(3, 'Waktu pemberian penjelasan', `<div class=g3>${fx('tglKeg', 'Tanggal', { t: 'date' })}${fx('jam', 'Mulai', { list: 'jamdl' })}${fx('jamSel', 'Selesai', { list: 'jamdl', ph: 'kosong = “Selesai”' })}</div><div class=fld><label>Cara</label>${seg('cara', CARA)}</div>${quick('tglKeg', [['Hari ini', qdate(0)], ['Hari kerja berikut', qdate(1)], ['+2 hari kerja', qdate(2)], ['+5 hari kerja', qdate(5)]])}${zoomBox()}`)
      + sec(4, 'Nomor & tanggal', `${numBox()}${fx('kota', 'Lokasi surat (kota)', { ph: 'mis. Jakarta' })}`)
      + ttdBox()
      + more('Lainnya — perihal, paragraf, acara, tembusan', `${ovf('hal', 'Hal')}${ovf('isi', 'Paragraf pembuka', 4)}${ovf('acara', 'Acara')}${fx('penutup', 'Kalimat penutup', { val: 'Demikian, atas perhatian dan kerjasamanya diucapkan terima kasih.' })}${ovf('tembusan', 'Tembusan (satu per baris, kosong = tanpa tembusan)')}${tataSurat()}`);
  };

  const pesCard = (q, i) => `<div class=card2><div class=r1><span class=n>${i + 1}</span><b style="flex:1">Peserta ${i + 1}</b><button type=button class=ib data-v68="prm:${i}" title="Hapus peserta">×</button></div>
    <div class=fld><label>Nama peserta</label>${pin(`tdPes.${i}.nama`, 'mis. PT. Raja Ampat Indotim', { rr: 1 })}</div>
    <div class=g2><div class=fld><label>Alamat (untuk BA Penetapan)</label>${pin(`tdPes.${i}.alamat`, '')}</div><div class=fld><label>NPWP</label>${pin(`tdPes.${i}.npwp`, '')}</div></div>
    <div class=g2><div class=fld><label>Evaluasi administrasi</label>${psel(`tdPes.${i}.adm`, [NS, TNS], { rr: 1 })}</div><div class=fld><label>Keterangan</label>${pin(`tdPes.${i}.admKet`, 'kosong = “-”')}</div></div>
    <div class=g2><div class=fld><label>Evaluasi kualifikasi</label>${psel(`tdPes.${i}.kual`, [NS, TNS], { rr: 1 })}</div><div class=fld><label>Keterangan</label>${pin(`tdPes.${i}.kualKet`, 'mis. tidak memiliki laporan keuangan audit')}</div></div></div>`;
  const lotCard = (lot, k, C) => {
    const P = (L.tdPes || []).map((q, i) => ({ q, i })).filter((x) => String(x.q.nama || '').trim()), x = C.per[k];
    const mu = L.lotMode === 'lot';
    return `<div class=card2><div class=r1><span class=n>${k + 1}</span><b style="flex:1">${mu ? lbl(L, k) : 'Penawaran'}</b>${mu && L.lots.length > 1 ? `<button type=button class=ib data-v68="lrm:${k}" title="Hapus">×</button>` : ''}</div>
      <div class=g2><div class=fld><label>${mu ? 'Nama / uraian ' + (L.lotAwal || 'lot').toLowerCase() : 'Uraian pengadaan (opsional)'}</label>${pin(`lots.${k}.nama`, 'mis. Pompa Air 3 Inch Alokasi Lampung (119 Unit)')}</div><div class=fld><label>HPS (Rp)</label>${pin(`lots.${k}.hps`, 'mis. 1.121.639.049')}</div></div>
      ${P.length ? `<table class=ft style="width:100%"><tr><th>Peserta</th><th>Penawaran terkoreksi (Rp)</th><th>Evaluasi teknis</th><th>Keterangan teknis</th></tr>${P.map(({ q, i }) => `<tr><td>${esc(q.nama)}</td><td>${pin(`lots.${k}.off.${i}`, 'kosong = tidak menawar', { rr: 1 })}</td><td>${psel(`lots.${k}.tek.${i}`, [NS, TNS], { rr: 1 })}</td><td>${pin(`lots.${k}.tekKet.${i}`, 'mis. stok tidak tersedia')}</td></tr>`).join('')}</table>` : '<p class=muted>Isi nama peserta lebih dulu.</p>'}
      <div class=fld><label>Pemenang</label>${psel(`lots.${k}.win`, [['', 'Otomatis — termurah yang lolos semua tahap'], ...P.map(({ q, i }) => [String(i), q.nama]), ['gagal', 'Tidak ada pemenang (gagal)']], { rr: 1 })}</div>
      <p class=muted style="margin:2px 0 0">${x && x.w ? `Pemenang: <b>${esc(x.w.q.nama)}</b> · Rp ${fmt(x.w.nilai)}` : 'Belum ada pemenang.'}${x && x.rows.some((r) => !r.lulus) ? ' · Gugur: ' + x.rows.filter((r) => !r.lulus).map((r) => esc(r.q.nama)).join(', ') : ''}</p></div>`;
  };
  FB.evtdr = function () {
    init(L); const C = tdCalc(L), p = paketOf(L) || {};
    return sec(2, 'Jenis pengadaan', modeBox())
      + sec(3, 'Peserta tender & hasil administrasi / kualifikasi', `${(L.tdPes || []).map(pesCard).join('')}${btn('padd', '+ Tambah peserta')}`)
      + sec(4, mu() ? 'Penawaran & evaluasi per lot' : 'Penawaran & evaluasi', `${lotsOf(L).map((t, k) => lotCard(t, k, C)).join('')}${mu() ? btn('ladd', '+ Tambah ' + (L.lotAwal || 'Lot').toLowerCase()) : ''}`)
      + sec(5, 'Pendaftaran & pemasukan penawaran', `<div class=g2>${fx('dftMulai', 'Pendaftaran — mulai', { t: 'date' })}${fx('dftSelesai', 'Pendaftaran — selesai', { t: 'date' })}</div><div class=g2>${fx('masukMulai', 'Pemasukan penawaran — mulai', { t: 'date' })}${fx('masukSelesai', 'Pemasukan penawaran — selesai', { t: 'date' })}</div><div class=g2>${fx('jmlDaftar', 'Jumlah peserta mendaftar', { t: 'number' })}${fx('jmlMasuk', 'Jumlah memasukkan penawaran', { t: 'number', ph: 'otomatis: ' + jmlMasuk(C) })}</div>`)
      + sec(6, 'Dokumen pemilihan', `<div class=g2>${fx('dpNo', 'Nomor Dokumen Pemilihan')}${fx('dpTgl', 'Tanggal Dokumen Pemilihan', { t: 'date' })}</div>${fx('dasarT', 'Dasar evaluasi (satu butir per baris; kosong = otomatis)', { area: 1, ph: 'mis. The World Bank Procurement Regulations for IPF Borrowers Seventh Edition September 2025;\nPeraturan Presiden Nomor 16 Tahun 2018 …' })}`)
      + sec(7, 'Nomor & tanggal', numBox('Tanggal BA')) + sec(8, 'Anggota Pokja', angPanel())
      + more('Lainnya — judul kolom kiri, uraian pekerjaan, kertas', `${fx('hdrL', 'Kotak kiri atas (tabel kepala)', { area: 1, ph: 'BIRO UMUM DAN PENGADAAN\nKEMENTERIAN PERTANIAN' })}${fx('uraian', 'Uraian pekerjaan', { area: 1, ph: p.nama || '' })}${fx('kegiatan', 'Nama paket (kosong = nama paket)')}${kertasBln()}`);
  };
  const mu = () => L.lotMode === 'lot';

  const twCard = (x, i) => `<div class=card2><div class=r1><span class=n>${i + 1}</span><b style="flex:1">${mu() ? (L.lotAwal || 'Lot') + ' ' + (i + 1) : 'Calon pemenang'}</b>${mu() && L.tw.length > 1 ? `<button type=button class=ib data-v68="trm:${i}" title="Hapus">×</button>` : ''}</div>
    ${mu() ? `<div class=fld><label>Uraian ${(L.lotAwal || 'lot').toLowerCase()}</label>${pin(`tw.${i}.judul`, 'mis. Pompa Air 3 Inch Alokasi Lampung (119 Unit)')}</div>` : ''}
    <div class=fld><label>Nama perusahaan</label>${pin(`tw.${i}.nama`, '')}</div><div class=fld><label>Alamat</label>${pin(`tw.${i}.alamat`, '')}</div>
    <div class=g2><div class=fld><label>NPWP</label>${pin(`tw.${i}.npwp`, '')}</div><div class=fld><label>Penawaran terkoreksi (Rp)</label>${pin(`tw.${i}.nilai`, 'mis. 996.330.237')}</div></div></div>`;
  FB.tpem = function () {
    init(L); const p = paketOf(L) || {}, e = lastOf(L.pid, 'evtdr');
    return sec(2, 'Jenis pengadaan', modeBox() + (e ? `<p class=muted>Data pemenang diambil dari BA Evaluasi Dokumen Penawaran. ${btn('tpull', 'Ambil ulang dari BA Evaluasi')}</p>` : '<p class=muted>BA Evaluasi Dokumen Penawaran belum dibuat — isi pemenang secara manual.</p>'))
      + sec(3, 'Calon pemenang', `${(L.tw || []).map(twCard).join('')}${mu() ? btn('tadd', '+ Tambah ' + (L.lotAwal || 'Lot').toLowerCase()) : ''}`)
      + sec(4, 'Dasar penetapan', `<div class=g2>${fx('bhpNo', 'Nomor Berita Hasil Pemilihan', { ph: 'otomatis dari Laporan Hasil jika ada' })}${fx('bhpTgl', 'Tanggal Berita Hasil Pemilihan', { t: 'date' })}</div>`)
      + sec(5, 'Data paket', `${fxa('rup', 'Kode RUP', p.rup || '')}${fxa('kegiatan', 'Nama pengadaan', p.nama || '', { area: 1 })}<div class=g2>${fxa('pagu', 'Pagu anggaran (Rp)', p.pagu || '')}${fxa('hpsT', 'Nilai total HPS (Rp)', p.hps || '')}</div><div class=g2>${fxa('sumber', 'Sumber dana', p.sumber || '')}${fxa('satkerT', 'Satker', p.satker || '')}</div>`)
      + sec(6, 'Nomor & tanggal', `${numBox('Tanggal BA')}${fx('kota', 'Kota')}`) + sec(7, 'Anggota Pokja', angPanel()) + more('Lainnya — bulan nomor, kertas', kertasBln());
  };

  /* ---------- aksi (tombol) ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-v68]'); if (!b || !L) return;
    e.preventDefault(); e.stopPropagation();
    const [op, a] = b.dataset.v68.split(':'), i = +a;
    init(L);
    if (op === 'mode') { L.lotMode = a; if (L.tpl === 'tpem' && a === 'lot' && L.tw.length < 2) { const e0 = lastOf(L.pid, 'evtdr'); if (e0) { init(e0); if (e0.lotMode === 'lot') pullTw(L); } } }
    else if (op === 'padd') { L.tdPes.push(mkP()); }
    else if (op === 'prm') { L.tdPes.splice(i, 1); L.lots.forEach((t) => { ['off', 'tek', 'tekKet'].forEach((f) => t[f].splice(i, 1)); if (t.win !== '' && t.win !== 'gagal') { if (+t.win === i) t.win = ''; else if (+t.win > i) t.win = String(+t.win - 1); } }); }
    else if (op === 'ladd') { L.lots.push(mkLot('')); }
    else if (op === 'lrm') { L.lots.splice(i, 1); }
    else if (op === 'tadd') { L.tw.push({ judul: '', nama: '', alamat: '', npwp: '', nilai: '' }); }
    else if (op === 'trm') { L.tw.splice(i, 1); }
    else if (op === 'tpull') { pullTw(L); }
    dirty(); rerender();
  }, true);
  document.addEventListener('change', (e) => { const x = e.target; if (x && x.dataset && x.dataset.rr68 && L) setTimeout(() => { dirty(); rerender(); }, 0); }, true);

  /* ---------- isian wajib ---------- */
  onMissing((m) => {
    if (L.tpl === 'evtdr' || L.tpl === 'tpem') { if (angOf(L).length < MINANG()) m.push([`Anggota Pokja (minimal ${MINANG()})`, '#angq']); }
    if (L.tpl === 'evtdr' && !(L.tdPes || []).some((q) => String(q.nama || '').trim())) m.push(['Nama peserta tender', '[data-p="tdPes.0.nama"]']);
    if (L.tpl === 'aanw' && !L.tglKeg) m.push(['Tanggal pemberian penjelasan', '[data-k=tglKeg]']);
  });
})();
