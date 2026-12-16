/* Cover & Daftar Isi berkas laporan hasil pemilihan.
   Dua halaman: (1) Cover, (2) Daftar Isi lampiran. Terisi otomatis dari paket dan surat-surat di dalamnya;
   setiap isian bisa diganti lewat “Isi sendiri”, urutan/tampil-sembunyi butir daftar isi bisa diatur,
   dan pemenang lebih dari satu = lebih dari satu blok (Pagu, HPS, Pelaksana, Harga Penawaran, Dokumen Penawaran).
   Dokumen Penawaran Penyedia, undangan pembuktian, dan pelaksana HANYA memuat pemenang (peserta lain tidak ikut). */
(() => {
  TPL.cover = { n: 'Cover & daftar isi berkas laporan', d: 'Sampul dan daftar isi lampiran untuk berkas laporan hasil pemilihan; terisi dari paket dan surat-surat di dalamnya.', i: '▤', nonum: 1 };
  { const old = { ...TPL }, ord = KEYS.filter((k) => k !== 'cover'); ord.splice(ord.indexOf('lap') + 1, 0, 'cover'); Object.keys(TPL).forEach((k) => delete TPL[k]); ord.forEach((k) => (TPL[k] = old[k])); KEYS.length = 0; KEYS.push(...ord); }

  const up = (s) => String(s || '').toUpperCase();
  const sent = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const money = (n) => (n ? `${rp(n)} <i>(${sent(tb(n))} rupiah)</i>` : '......');
  const jenisOf = (p) => String(p.jenis || 'Barang').replace(/^pengadaan\s+/i, '');
  const tahunOf = (l, p) => String(p.tahun || yr(l) || new Date().getFullYear());
  const has = (o, k) => String((o || {})[k] ?? '').trim() !== '';
  const bk = (l, dar) => (D.surat || []).filter((s) => s.pid === l.pid && s.tpl === 'bakla' && bkDar(s) === dar).sort((a, b) => (b.ts || 0) - (a.ts || 0))[0];
  const ref = (s) => `Nomor : ${s ? esc(nomor(s)) : '......'} tanggal ${s ? tgl(s.tgl) : '......'}`;
  const nn = (s) => String(s || '').toLowerCase().replace(/\b(pt|cv|ud|pd|koperasi)\b\.?/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  const buktiFor = (l, nama, first) => { // undangan pembuktian untuk pemenang tertentu (cocok lewat nama penerima), bila tidak ada & blok pertama: surat terakhir
    const all = (D.surat || []).filter((s) => s.pid === l.pid && s.tpl === 'bukti').sort((a, b) => (b.ts || 0) - (a.ts || 0)), k = nn(nama);
    return (k && all.find((s) => nn(s.kepada) && (nn(s.kepada).includes(k) || k.includes(nn(s.kepada))))) || (first ? all[0] : undefined);
  };

  /* ---------- pemenang otomatis: satu per item BA Hasil Evaluasi (itemized), atau satu dari Laporan ---------- */
  const winnersAuto = (l) => {
    const lp = l.pid && lastOf(l.pid, 'lap'), ev = l.pid && lastOf(l.pid, 'eval'), its = ev ? norm(clone(ev)).items : [];
    if (its.length <= 1 && lp && (lp.pes || []).some((x) => (x.nama || '').trim())) { const w = winnerOf(lp.pes, lp.win); return w ? [{ nama: String(lp.pemNama || '').trim() || w.nama, nilai: num(w.nilai), label: '' }] : []; }
    return its.map((it) => { const w = winnerOf(it.pes, it.win); return w ? { nama: String(it.winNm || '').trim() || w.nama, nilai: num(w.nilai), label: its.length > 1 ? it.nama || '' : '' } : null; }).filter(Boolean);
  };
  /* migrasi isian cover lama (satu pelaksana) ke blok */
  const migrasi = (l) => {
    if (!l.cvBlok && (l.cvPelaksana || l.cvHarga || l.cvTawar)) { l.cvBlok = [{ pel: l.cvPelaksana || '', harga: l.cvHarga || '', tawar: l.cvTawar || '' }]; delete l.cvPelaksana; delete l.cvHarga; delete l.cvTawar; }
    return (l.cvBlok ||= []);
  };
  /* blok = pemenang otomatis (+ tambahan manual); setiap blok bisa disembunyikan */
  const slots = (l) => { const aw = winnersAuto(l), ov = migrasi(l), n = Math.max(aw.length, ov.length, 1), nv = Array.from({ length: n }, (_, i) => (ov[i] || {}).hide).filter((h) => !h).length; return Array.from({ length: n }, (_, i) => ({ i, a: aw[i], o: ov[i] || {}, nv })); };
  const efektif = (l, p, s) => {
    const { i, a, o, nv } = s, multi = nv > 1; // pagu & HPS total paket hanya otomatis bila hanya ada satu pelaksana
    return {
      i, hide: !!o.hide,
      lb: has(o, 'lb') ? String(o.lb).trim() : (a && a.label) || '',
      jd: has(o, 'jd') ? String(o.jd).trim() : '',
      pagu: has(o, 'pagu') ? String(o.pagu).trim() : (!multi && i === 0 ? String(num(p.pagu) || '') : ''),
      hps: has(o, 'hps') ? String(o.hps).trim() : (!multi && i === 0 ? String(num(p.hps) || '') : ''),
      pel: has(o, 'pel') ? String(o.pel).trim() : (a ? a.nama : ''),
      harga: has(o, 'harga') ? String(o.harga).trim() : (a ? String(a.nilai) : ''),
      tawar: has(o, 'tawar') ? o.tawar : '', multi,
    };
  };
  const blocks = (l, p) => slots(l).map((s) => efektif(l, p, s)).filter((b) => !b.hide);

  const auto = (l) => {
    const p = paketOf(l) || {}, th = tahunOf(l, p), nm = p.nama || '......';
    return {
      judul1: 'DOKUMEN MINI KOMPETISI KATALOG ELEKTRONIK',
      judul2: /^pengadaan\b/i.test(nm) ? up(nm) : 'PENGADAAN ' + up(nm),
      satker: up(p.satker || '......'),
      unit: [up(S().lap2 || S().unitBaris), up(S().kop1 || S().instansi), 'TAHUN ' + th].join('\n'),
      ppkPeng: String(p.ppk || 'Pejabat Pembuat Komitmen').split('\n')[0],
      ppkHal: 'Permintaan Pemilihan Penyedia ' + nm,
      lampiran: [`Kerangka Acuan Kerja (KAK) ${nm} TA ${th}`, `Harga Perkiraan Sendiri (HPS) ${nm} TA ${th}`, 'Syarat-Syarat Umum Kontrak (SSUK) dan Syarat-Syarat Khusus Kontrak (SSKK)', `Detil Paket Rencana Umum Pengadaan (RUP) Kode ${p.rup || '......'} pada SiRUP dan Rincian Kertas Kerja Satker (POK) Tahun Anggaran ${th}`].join('\n'),
    };
  };
  const val = (l, k, a) => (has(l, k) ? String(l[k]).trim() : a);
  const uang = (v) => { const n = dnum(v); return n ? money(n) : v ? esc(v) : '......'; };

  /* ---------- daftar isi: [kunci, nama pendek, teks HTML, sub-butir[], tampil-bawaan, keterangan] ---------- */
  const daftarAll = (l, p) => {
    const A = auto(l), jn = jenisOf(p), E = (t) => lastOf(l.pid, t), bks = blocks(l, p).filter((b) => b.pel);
    const bd = bk(l, true), bt = bk(l, false), subs = (t) => lines(t).map(esc), st = (s) => (s ? `✓ ${esc(nomor(s))}` : ''), sfx = (b) => (b.i ? String(b.i) : '');
    const ur = E('reviu'), br = E('bareviu'), rsub = subs(l.cvReviuSub);
    return [
      ['ppk', 'Surat PPK (Permintaan Pemilihan Penyedia)', `Surat ${esc(val(l, 'cvPpkPeng', A.ppkPeng))} Nomor : ${esc(l.cvPpkNo || '......')} tanggal ${tgl(l.cvPpkTgl)} perihal ${esc(val(l, 'cvPpkHal', A.ppkHal))}, dengan lampiran :`, subs(val(l, 'cvLampiran', A.lampiran)), true, l.cvPpkNo ? '✓ ' + esc(l.cvPpkNo) : ''],
      ['st', 'Surat Tugas Pokja', `Surat Tugas ${esc(p.pejabatST || S().pejabat)} Nomor : ${esc(p.stNo || '......')} tanggal ${tgl(p.stTgl)} tentang Kelompok Kerja Pemilihan Penyedia ${esc(p.nama || '......')}.`, [], true, p.stNo ? '✓ ' + esc(p.stNo) : ''],
      ['undreviu', 'Undangan Reviu Persiapan Dokumen Pengadaan', `Undangan Reviu Persiapan Dokumen Pengadaan ${esc(p.nama || '......')} ${ref(ur)}.`, [], true, st(ur)],
      ['reviu', 'BA Hasil Reviu', `Berita Acara Hasil Reviu Dokumen Pemilihan Paket Mini Kompetisi Pengadaan ${esc(jn)} ${ref(br)}${rsub.length ? ', beserta Dokumen Pemilihan dan Persiapan Hasil Reviu :' : ''}`, rsub, true, st(br)],
      ...bks.flatMap((b) => { const pel = esc(b.pel), n = bks.length > 1 ? ` (${b.i + 1})` : '', sb = subs(b.tawar), bu = buktiFor(l, b.pel, b.i === bks[0].i);
        return [
          ['tawar' + sfx(b), 'Dokumen Penawaran' + n, `Dokumen Penawaran (Administrasi, Kualifikasi, dan Teknis) Penyedia (${pel})${sb.length ? ' :' : '.'}`, sb, true, esc(b.pel)],
          ['bukti' + sfx(b), 'Undangan Pembuktian & Klarifikasi' + n, `Undangan Pembuktian dan Klarifikasi Kualifikasi Penyedia kepada ${pel} ${ref(bu)}.`, [], true, st(bu)]]; }),
      ['bkd', 'BA Pembuktian & Klarifikasi', `Berita Acara Pembuktian dan Klarifikasi Mini Kompetisi pada Pengadaan ${esc(jn)} ${ref(bd)} beserta dokumentasi pelaksanaan klarifikasi dan pembuktian kualifikasi.`, [], true, st(bd)],
      ['bkt', 'BA Klarifikasi Teknis', `Berita Acara Klarifikasi Teknis ${ref(bt)} beserta dokumentasi pelaksanaan klarifikasi teknis${l.cvTek ? ', ' + esc(l.cvTek) : ''}.`, [], !!bt, st(bt)],
      ['eval', 'BA Hasil Evaluasi', `Berita Acara Hasil Evaluasi Mini Kompetisi pada Pengadaan ${esc(jn)} ${ref(E('eval'))}.`, [], true, st(E('eval'))],
      ['lap', 'Laporan Hasil Katalog Elektronik', `Laporan Hasil Katalog Elektronik ${ref(E('lap'))}.`, [], true, st(E('lap'))],
      ...lines(l.cvXtra).map((x, i) => ['x' + i, x.length > 46 ? x.slice(0, 46) + '…' : x, esc(x), [], true, '']),
    ];
  };
  /* urutan: sesuai pilihan pengguna (cvOrd); butir baru yang belum tercatat disisipkan setelah butir bawaan sebelumnya */
  const urut = (l, arr) => {
    const ord = (l.cvOrd || []).filter((k) => arr.some((x) => x[0] === k)), res = ord.slice(), def = arr.map((x) => x[0]);
    def.forEach((k, di) => { if (res.includes(k)) return; let at = 0; for (let j = di - 1; j >= 0; j--) { const pi = res.indexOf(def[j]); if (pi >= 0) { at = pi + 1; break; } } res.splice(at, 0, k); });
    return res.map((k) => arr.find((x) => x[0] === k));
  };
  const tampil = (l, p) => urut(l, daftarAll(l, p)).filter((it) => (l['cvi_' + it[0]] ?? it[4]) !== false);

  R.cover = function (l, p) {
    const A = auto(l), bs = blocks(l, p), multi = bs.length > 1, sz = bs.length >= 5 ? ' xs' : bs.length >= 3 ? ' sm' : '';
    const rows = bs.map((b, n) => [
      ...(multi ? [`<tr class=bh><td colspan=3>${n ? '<span class=sp></span>' : ''}<b>${b.jd ? esc(b.jd) : b.lb ? `${n + 1}. ${esc(b.lb)}` : `${esc(l.cvAwal || 'Pelaksana')} ${n + 1}`}</b></td></tr>`] : []),
      `<tr><td class=a>Nilai Pagu</td><td class=c>:</td><td>${uang(b.pagu)}</td></tr>`, `<tr><td class=a>Nilai HPS</td><td class=c>:</td><td>${uang(b.hps)}</td></tr>`,
      ...(b.pel ? [`<tr><td class=a>Menjadi Pemenang</td><td class=c>:</td><td>${esc(b.pel)}</td></tr>`, `<tr><td class=a>Harga Penawaran</td><td class=c>:</td><td>${uang(b.harga)}</td></tr>`] : []),
    ].join('')).join('');
    const items = tampil(l, p).map(([, , t, s]) => `<li>${t}${s.length ? `<ol class=dis>${s.map((x) => `<li>${x}</li>`).join('')}</ol>` : ''}</li>`).join('');
    return `<div class=cv1><div class=cvtop>${S().logo ? `<div class=cvlogo><img src="${S().logo}"></div>` : ''}<p class=cvt>${nl(val(l, 'cvJudul1', A.judul1))}<br>${nl(val(l, 'cvJudul2', A.judul2))}</p></div>
      <table class="cvk${sz}">${rows}</table>
      <p class=cvs>SATUAN KERJA<br>${nl(val(l, 'cvSatker', A.satker))}</p><p class=cvs>${nl(val(l, 'cvUnit', A.unit))}</p></div>
      ${PB}<p class=cvh>DAFTAR ISI</p><ol class=di>${items}</ol>`;
  };

  /* ---------- form ---------- */
  FB.cover = function () {
    const p = paketOf(L) || {}, A = auto(L), sl = slots(L), aw = winnersAuto(L);
    const all = urut(L, daftarAll(L, p)), on = (it) => (L['cvi_' + it[0]] ?? it[4]) !== false;
    const vis = all.filter(on).map((x) => x[0]), pos = (k) => vis.indexOf(k), noStat = (k) => ['ppk', 'st', 'undreviu'].includes(k) ? false : !/^(tawar|x)/.test(k);
    const row = (it) => { const k = it[0], v = on(it), i = pos(k); return `<div class="cvr${v ? '' : ' off'}"><span class=cvn>${v ? i + 1 : '–'}</span><label class=cbx><input type=checkbox data-k="cvi_${k}" ${v ? 'checked' : ''}><span>${it[1]}${it[5] ? ` <small class=okc>${it[5]}</small>` : noStat(k) ? ' <small class=nok>belum dibuat</small>' : ''}</span></label><button type=button class=ib data-cvmv="${k}|-1" title="Naikkan" ${v && i > 0 ? '' : 'disabled'}>↑</button><button type=button class=ib data-cvmv="${k}|1" title="Turunkan" ${v && i < vis.length - 1 ? '' : 'disabled'}>↓</button></div>`; };
    const card = (s) => {
      const e = efektif(L, p, s), i = s.i, k = (f) => `cvBlok.${i}.${f}`, n = sl.length, tot = !e.multi && i === 0;
      L.cvBlok[i] ||= {};
      if (e.hide) return `<div class="cvb off"><b>${esc(L.cvAwal || 'Pelaksana')} ${i + 1}</b> <span class=muted>disembunyikan</span> <a data-cvshow="${i}">Tampilkan</a></div>`;
      return `<div class=cvb><div class=cvbh><b>${esc(L.cvAwal || 'Pelaksana')} ${i + 1}${s.a ? ` <small class=okc>dari BA Hasil Evaluasi</small>` : ''}</b>${n > 1 || i > 0 ? `<button type=button class=ib data-cvdel="${i}" title="Hapus blok ini">Hapus</button>` : ''}</div>
        ${fxa(k('jd'), 'Judul blok (isi sendiri, mis. Lot 1 / Produk 1)', '', { none: `Otomatis: “${esc(L.cvAwal || 'Pelaksana')} ${i + 1}”` })}
        ${fxa(k('lb'), 'Keterangan (opsional, mis. kabupaten / item)', (s.a && s.a.label) || '', { none: n > 1 ? 'Tanpa keterangan' : 'Tidak perlu bila hanya satu pelaksana' })}
        <div class=g2>${fxa(k('pagu'), 'Nilai Pagu', tot ? rp(num(p.pagu)) : '', { seed: tot ? String(num(p.pagu) || '') : '', none: 'Belum diisi — pilih “Isi sendiri”' + (e.multi ? ` (total paket ${rp(num(p.pagu))})` : ''), ph: 'angka, mis. 16326702000' })}${fxa(k('hps'), 'Nilai HPS', tot ? rp(num(p.hps)) : '', { seed: tot ? String(num(p.hps) || '') : '', none: 'Belum diisi — pilih “Isi sendiri”' + (e.multi ? ` (total paket ${rp(num(p.hps))})` : ''), ph: 'angka, mis. 16323593759' })}</div>
        ${fxa(k('pel'), 'Menjadi Pemenang', s.a ? s.a.nama : '', { none: 'Belum ada pemenang — pilih “Isi sendiri” bila perlu' })}
        ${fxa(k('harga'), 'Harga penawaran', s.a ? rp(s.a.nilai) : '', { seed: s.a ? String(s.a.nilai) : '', none: 'Belum diisi', ph: 'angka, mis. 13602951625' })}
        <div class=fld><label>Dokumen Penawaran Penyedia — hanya milik pelaksana ini (satu per baris; huruf a, b, c otomatis)</label><textarea data-p="${k('tawar')}" rows=3 placeholder="mis. Akta Pendirian, NIB, dan Surat Penunjukan Distributor&#10;Dokumen Penawaran untuk Kabupaten …">${esc((L.cvBlok[i] || {}).tawar ?? '')}</textarea></div></div>`;
    };
    const info = aw.length ? `<div class=srcv>${aw.map((a) => `${esc(a.nama)} — ${rp(a.nilai)}${a.label ? ' (' + esc(a.label) + ')' : ''}`).join('<br>')}</div>` : '<div class=srcv>Belum ada pemenang di Laporan/BA Hasil Evaluasi — baris Pelaksana dan Harga Penawaran tidak tampil kecuali Anda mengisinya.</div>';
    return sec(2, 'Cover', `${fxa('cvJudul1', 'Judul dokumen', A.judul1, { area: 1 })}${fxa('cvJudul2', 'Nama paket pada cover', A.judul2, { area: 1 })}
      <div class="fld src"><label>Pemenang terdeteksi (satu blok per pemenang; hanya pemenang yang tampil di cover &amp; daftar isi)</label>${info}</div>
      ${fx('cvAwal', 'Judul tiap blok (mis. “Lot 1”, “Produk 1”)', { opts: ['Pelaksana', 'Lot', 'Produk', 'Item', 'Paket'], val: 'Pelaksana' })}
      ${sl.map(card).join('')}<p><button type=button class="btn s" data-cvadd>+ Tambah pelaksana</button> <span class=muted style="font-size:12px">untuk pemenang lain dengan Pagu, HPS, dan Harga Penawaran sendiri${sl.filter((x) => !x.o.hide).length > 1 ? `. Pada banyak pelaksana, isi Pagu &amp; HPS tiap pelaksana (total paket ${rp(num(p.pagu))} · ${rp(num(p.hps))})` : ''}</span></p>
      ${fxa('cvSatker', 'Satuan kerja', A.satker, { area: 1 })}${fxa('cvUnit', 'Blok bawah cover (unit, kementerian, tahun)', A.unit, { area: 1 })}`)
    + sec(3, 'Daftar isi', `<div class=fld><label>Urutan &amp; dokumen yang dimuat <span class=muted>(centang untuk menampilkan, ↑ ↓ untuk mengubah urutan)</span></label><div class=cvl>${all.map(row).join('')}</div></div>
      <div class=fld style="margin-top:12px"><label>Surat Permintaan Pemilihan Penyedia dari PPK</label></div>
      ${fxa('cvPpkPeng', 'Dari', A.ppkPeng)}<div class=g2>${fx('cvPpkNo', 'Nomor surat', { ph: 'mis. B-1004/SR.340/B.4/11/2026' })}${fx('cvPpkTgl', 'Tanggal surat', { t: 'date' })}</div>${fxa('cvPpkHal', 'Perihal', A.ppkHal, { area: 1 })}${fxa('cvLampiran', 'Lampiran surat (satu per baris; huruf a, b, c otomatis)', A.lampiran, { area: 1 })}
      ${fx('cvReviuSub', 'Rincian hasil reviu pada BA Hasil Reviu (satu per baris, opsional; huruf a, b, c otomatis)', { area: 1, ph: 'mis. KAK – Revisi beserta Lampiran III&#10;SSUK dan SSKK – Revisi' })}
      ${fx('cvTek', 'Lampiran tambahan pada BA Klarifikasi Teknis (opsional)', { ph: 'mis. Surat Kuasa, Surat Keterangan Non-PKP, dan Stok Ketersediaan' })}
      ${fx('cvXtra', 'Dokumen lain (satu per baris, opsional; muncul di daftar urutan di atas)', { area: 1 })}`);
  };

  /* naik/turun butir daftar isi; tambah / hapus / tampilkan blok pelaksana */
  onWire((f) => {
    f.addEventListener('click', (e) => {
      if (L.tpl !== 'cover') return; const t = e.target, p = paketOf(L) || {};
      if (t.closest && t.closest('[data-cvmv],[data-cvadd],[data-cvdel],[data-cvshow]') && document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) document.activeElement.blur(); // simpan isian aktif sebelum struktur berubah
      const mv = t.closest && t.closest('[data-cvmv]');
      if (mv) {
        const [k, dir] = mv.dataset.cvmv.split('|'), full = daftarAll(L, p), all = urut(L, full).map((x) => x[0]), on = (x) => (L['cvi_' + x] ?? full.find((y) => y[0] === x)[4]) !== false;
        const i = all.indexOf(k); let j = i + +dir; while (j >= 0 && j < all.length && !on(all[j])) j += +dir;
        if (i < 0 || j < 0 || j >= all.length) return;
        [all[i], all[j]] = [all[j], all[i]]; L.cvOrd = all; dirty(); rerender(); return;
      }
      if (t.closest && t.closest('[data-cvadd]')) { const n = slots(L).length; migrasi(L); L.cvBlok[n] = {}; dirty(); rerender(); return; }
      const dl = t.closest && t.closest('[data-cvdel]');
      if (dl) {
        const i = +dl.dataset.cvdel, s = slots(L)[i]; if (!s) return;
        if (s.a) { L.cvBlok[i] = { ...(L.cvBlok[i] || {}), hide: true }; } else { L.cvBlok.splice(i, 1); }
        dirty(); rerender(); return;
      }
      const sh = t.closest && t.closest('[data-cvshow]'); if (sh) { const i = +sh.dataset.cvshow; if (L.cvBlok[i]) delete L.cvBlok[i].hide; dirty(); rerender(); }
    });
  });
})();
