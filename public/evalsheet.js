/* Spreadsheet Kertas Kerja Evaluasi yang tersambung ke Monitoring.
   - Membuat berkas .xlsx sungguhan (Rincian Pekerjaan, Rekap Evaluasi, LK per peserta, Isian Minikom, Spesifikasi)
   - Format Lembar Kerja (LK) bisa diubah dan disimpan di Pengaturan; bisa diambil dari Excel Kertas Kerja Evaluasi milik sendiri
   - Hasil evaluasi di Excel/Google Sheets bisa diimpor balik ke Monitoring (menang / tolak + alasan) */
(function () {
  const E = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const X = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

  /* ===== format bawaan (mengikuti Kertas Kerja Evaluasi: LK Baru) ===== */
  const LK_DEF = `# A. HASIL EVALUASI KUALIFIKASI ADMINISTRASI/LEGALITAS
1. Memiliki NIB
- Nomor
- Tanggal terbit izin usaha
- Masa berlaku izin usaha
- Instansi pemberi izin
- Kualifikasi usaha
- Bidang pekerjaan (KBLI)
2. Akta Pendirian Perusahaan
- Nomor & tanggal akta
- Nama notaris
- Nama perusahaan
- SK Kementerian Hukum dan HAM RI
- Perubahan akta (bila ada)
- Nama direktur
- NIK
- Alamat
3. Kewajiban Perpajakan
- NPWP
- Bukti setor pajak
- Nomor / tanggal
- Status valid keterangan Wajib Pajak (konfirmasi status WP)
4. Mempunyai atau menguasai tempat usaha/kantor dengan alamat yang benar, tetap dan jelas
- Nomor
- Tanggal terbit izin usaha
- Instansi pemberi izin
- Alamat kantor
5. Tidak sedang dikenakan sanksi daftar hitam
# B. HASIL EVALUASI TEKNIS
1. Kemampuan menyediakan barang sesuai spesifikasi
- Nomor
- Tanggal terbit
- Masa berlaku
- Instansi penerbit
2. Sertifikat / laporan hasil pengujian mutu
- Nomor
- Tanggal terbit
- Masa berlaku
- Instansi penguji
3. Surat pernyataan jaminan / kesanggupan
- Nomor
- Tanggal`;
  const SPEK_DEF = `Kualifikasi Penyedia
A. Administrasi
1. Memiliki NIB sesuai bidang usaha (KBLI) barang yang ditawarkan.
2. Memiliki akta pendirian dan perubahan terakhir (bila ada).
3. Memenuhi kewajiban perpajakan (NPWP dan bukti setor pajak).
4. Mempunyai atau menguasai tempat usaha/kantor dengan alamat yang benar, tetap dan jelas.
5. Tidak sedang dikenakan sanksi daftar hitam.
B. Teknis
1. Mampu menyediakan barang sesuai spesifikasi dan jumlah yang dibutuhkan.
2. Memiliki sertifikat / laporan hasil pengujian mutu yang masih berlaku.
3. Menyampaikan surat pernyataan jaminan / kesanggupan.`;
  const JUDUL_DEF = 'LEMBAR KERJA EVALUASI KUALIFIKASI, ADMINISTRASI, TEKNIS DAN HARGA\n{paket}\n{wilayah}';
  const cfg = () => { const s = S(); s.kk ||= {}; const k = s.kk; k.judul ??= JUDUL_DEF; k.lk ??= LK_DEF; k.spek ??= SPEK_DEF; return k; };

  /* ===== penulis zip (tanpa kompresi) + xlsx ===== */
  const CT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = (u) => { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = CT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zipStore(files) {
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    for (const [name, text] of files) {
      const nm = enc.encode(name), d = enc.encode(text), c = crc(d);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(h.buffer), nm, d);
      const g = new DataView(new ArrayBuffer(46)); g.setUint32(0, 0x02014b50, true); g.setUint16(4, 20, true); g.setUint16(6, 20, true); g.setUint16(8, 0x0800, true); g.setUint16(14, 0x21, true); g.setUint32(16, c, true); g.setUint32(20, d.length, true); g.setUint32(24, d.length, true); g.setUint16(28, nm.length, true); g.setUint32(42, off, true);
      cen.push(new Uint8Array(g.buffer), nm); off += 30 + nm.length + d.length;
    }
    const cs = cen.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  // gaya: 0 biasa 1 tebal 2 judul 3 header 4 sel 5 angka 6 persen 7 bagian 8 hijau-otomatis 9 sel tengah 10 catatan 11 tebal sel
  const STY = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="4"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="13"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FF00803C"/><name val="Arial"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE6F1"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE2EFDA"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF808080"/></left><right style="thin"><color rgb="FF808080"/></right><top style="thin"><color rgb="FF808080"/></top><bottom style="thin"><color rgb="FF808080"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="12"><xf/><xf fontId="1" applyFont="1"/><xf fontId="2" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="3" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf><xf numFmtId="10" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf><xf fontId="1" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/><xf fontId="3" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf><xf borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="1" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>`;
  const colL = (i) => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
  function sheetXml(sh) {
    let rows = '';
    sh.rows.forEach((row, ri) => {
      if (!row) return; let cs = '';
      row.forEach((c, ci) => {
        if (c == null) return;
        const o = typeof c === 'object' ? c : { v: c }, r = colL(ci) + (ri + 1), s = o.s ? ` s="${o.s}"` : '';
        if (o.f) cs += `<c r="${r}"${s}><f>${X(o.f)}</f></c>`;
        else if (typeof o.v === 'number') cs += `<c r="${r}"${s}><v>${o.v}</v></c>`;
        else if (o.v === '' ) cs += `<c r="${r}"${s}/>`;
        else cs += `<c r="${r}"${s} t="inlineStr"><is><t xml:space="preserve">${X(o.v)}</t></is></c>`;
      });
      rows += `<row r="${ri + 1}"${(sh.h || {})[ri] ? ` ht="${sh.h[ri]}" customHeight="1"` : ''}>${cs}</row>`;
    });
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${sh.first ? ' tabSelected="1"' : ''}/></sheetViews><sheetFormatPr defaultRowHeight="14"/><cols>${sh.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData>${sh.merges?.length ? `<mergeCells count="${sh.merges.length}">${sh.merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}${sh.dv?.length ? `<dataValidations count="${sh.dv.length}">${sh.dv.map((d) => `<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${d[0]}"><formula1>"${d[1]}"</formula1></dataValidation>`).join('')}</dataValidations>` : ''}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToHeight="0"/></worksheet>`;
  }
  function buildXlsx(sheets) {
    sheets.forEach((s, i) => (s.first = i === 0));
    const f = [
      ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${E(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
      ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', STY], ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
    ];
    return zipStore(f);
  }

  /* ===== isi spreadsheet dari data Monitoring ===== */
  const bySort = (pes) => [...pes].filter((q) => (q.nama || '').trim()).sort((a, b) => (dnum(a.rank) || 999) - (dnum(b.rank) || 999) || dnum(a.total) - dnum(b.total));
  const tokens = (t, p, r) => t.replace(/\{paket\}/g, p.nama || '').replace(/\{wilayah\}/g, [r.wil, r.prov].filter(Boolean).join(', '));
  const pokjaRows = () => (D.pokja || []).map((x, i) => [{ v: i + 1, s: 9 }, { v: x.nama, s: 0 }, { v: x.nip ? 'NIP. ' + x.nip : '', s: 0 }]);
  const parseLk = (t) => String(t || '').split(/\r?\n/).map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim()).map((l) => (/^#/.test(l) ? { k: 'sec', t: l.replace(/^#\s*/, '') } : /^[-–•]/.test(l.trim()) ? { k: 'det', t: l.trim().replace(/^[-–•]\s*/, '') } : { k: 'item', t: l.trim() }));

  function lkSheet(name, q, p, r, rank, hps) {
    const rows = [], merges = [], dv = [], conc = { kual: [], tek: [] }, c = cfg();
    const R = () => rows.length, put = (row) => rows.push(row);
    tokens(c.judul, p, r).split('\n').forEach((t, i) => { put([{ v: t, s: 2 }]); merges.push(`A${R()}:E${R()}`); });
    put([]);
    const info = [['Nama Perusahaan', q.nama], ['Lokasi / Alamat', q.lokasi || ''], ['Peringkat Sistem', dnum(q.rank) || ''], ['Total Penawaran (Rp)', dnum(q.total) || '']];
    info.forEach(([a, b]) => { put([{ v: a, s: 1 }, { v: b === '' ? '' : b, s: typeof b === 'number' ? 5 : 0 }]); });
    put([]);
    put([{ v: 'NO.', s: 3 }, { v: 'PERSYARATAN', s: 3 }, { v: 'HASIL VERIFIKASI / DETAIL DOKUMEN', s: 3 }, { v: 'MS/TMS', s: 3 }, { v: 'CATATAN / KETERANGAN EVALUATOR', s: 3 }]);
    const items = []; let secT = '', first = 0;
    const closeSec = () => {
      if (!secT) return;
      put([{ v: '', s: 4 }, { v: 'KESIMPULAN', s: 11 }, { v: '', s: 4 }, { f: items.length ? `IF(COUNTIF(D${items.join(',D')},"TMS")>0,"TMS",IF(COUNTIF(D${items.join(',D')},"MS")>0,"MS",""))`.replace(/COUNTIF\(D([^,]*(?:,D[^,)]*)+),/g, (m) => m) : '""', s: 8 }, { v: '', s: 4 }]);
      (/teknis/i.test(secT) ? conc.tek : conc.kual).push('D' + R());
      // COUNTIF tidak menerima daftar sel: ganti dengan penjumlahan
      const last = rows[rows.length - 1][3]; last.f = items.length ? `IF(${items.map((i) => `COUNTIF(D${i},"TMS")`).join('+')}>0,"TMS",IF(${items.map((i) => `COUNTIF(D${i},"MS")`).join('+')}>0,"MS",""))` : '""';
      put([]); items.length = 0;
    };
    for (const l of parseLk(c.lk)) {
      if (l.k === 'sec') { closeSec(); secT = l.t; put([{ v: l.t, s: 7 }, { v: '', s: 7 }, { v: '', s: 7 }, { v: '', s: 7 }, { v: '', s: 7 }]); merges.push(`A${R()}:E${R()}`); continue; }
      if (!secT) { secT = 'HASIL EVALUASI'; }
      if (l.k === 'item') { const m = /^(\d+[.)]?|[a-z][.)])\s+(.*)$/i.exec(l.t) || [0, '', l.t]; put([{ v: m[1], s: 9 }, { v: m[2], s: 11 }, { v: '', s: 4 }, { v: '', s: 9 }, { v: '', s: 4 }]); items.push(R()); dv.push([`D${R()}`, 'MS,TMS']); }
      else put([{ v: '', s: 4 }, { v: '   ' + l.t, s: 4 }, { v: '', s: 4 }, { v: '', s: 9 }, { v: '', s: 4 }]);
    }
    closeSec();
    // C. Evaluasi harga (otomatis dari Monitoring)
    put([{ v: 'C. HASIL EVALUASI HARGA', s: 7 }, { v: '', s: 7 }, { v: '', s: 7 }, { v: '', s: 7 }, { v: '', s: 7 }]); merges.push(`A${R()}:E${R()}`);
    put([{ v: 1, s: 9 }, { v: 'Nama Perusahaan', s: 4 }, { v: q.nama, s: 4 }, { v: '', s: 9 }, { v: '', s: 4 }]);
    put([{ v: '', s: 4 }, { v: 'Total HPS (Rp)', s: 4 }, { v: hps || '', s: 5 }, { v: '', s: 9 }, { v: '', s: 4 }]); const rH = R();
    put([{ v: '', s: 4 }, { v: 'Total Penawaran (Rp)', s: 4 }, { v: dnum(q.total) || '', s: 5 }, { v: '', s: 9 }, { v: '', s: 4 }]); const rP = R();
    put([{ v: '', s: 4 }, { v: '% Penawaran dengan HPS', s: 4 }, { f: `IF(AND(ISNUMBER(C${rH}),ISNUMBER(C${rP}),C${rH}>0),C${rP}/C${rH},"")`, s: 6 }, { f: `IF(AND(ISNUMBER(C${rH}),ISNUMBER(C${rP})),IF(C${rP}>C${rH},"TMS","MS"),"")`, s: 8 }, { v: 'Penawaran tidak boleh melebihi HPS', s: 4 }]); conc.harga = 'D' + R();
    put([]);
    put([{ v: 'Catatan: MS = Memenuhi Syarat, TMS = Tidak Memenuhi Syarat. Kolom hijau terisi otomatis.', s: 10 }]); merges.push(`A${R()}:E${R()}`);
    put([]); put([null, null, null, { v: 'Jakarta, ' + tgl(today()), s: 0 }]); put([null, null, null, { v: 'Pokja Pemilihan Barang/Jasa', s: 1 }]); put([]);
    pokjaRows().forEach((x) => put([x[0], x[1], null, { v: x[2].v, s: 0 }]));
    return { name, rows, merges, dv, cols: [6, 50, 40, 11, 38], conc, ref: { rH, rP } };
  }

  function buildBook(p, r, o) {
    const pes = bySort(r.pes || []), hps = dnum(r.hps), sheets = [], c = cfg();
    const lks = pes.map((q, i) => lkSheet('LK-' + (i + 1), q, p, r, i + 1, hps));
    if (o.rincian !== false) {
      const rw = [[{ v: 'NO', s: 3 }, { v: 'Keterangan', s: 3 }, { v: 'Uraian', s: 3 }]];
      [['Nama Paket', p.nama], ['Uraian Pekerjaan', [p.jenis, r.wil].filter(Boolean).join(' – ')], ['Kabupaten / Kota', r.wil], ['Provinsi', r.prov || ''], ['RUP', p.rup || ''], ['Nama PPK', p.ppk || ''], ['Kode Anggaran', p.kode || ''], ['Pagu', p.pagu ? dnum(p.pagu) : ''], ['Nilai HPS', hps || ''], ['Quantity', dnum(r.qty) || ''], ['Satuan', r.sat || ''], ['Rencana Waktu', ''], ['Lokasi Pekerjaan', [r.wil, r.prov].filter(Boolean).join(', ')], ['Status Progres', r.status || '']].forEach((x, i) => rw.push([{ v: i + 1, s: 9 }, { v: x[0], s: 11 }, { v: x[1], s: typeof x[1] === 'number' ? 5 : 4 }]));
      sheets.push({ name: 'Rincian Pekerjaan', rows: rw, cols: [6, 30, 60] });
    }
    if (o.rekap !== false) {
      const rw = []; tokens(c.judul, p, r).split('\n').forEach((t) => rw.push([{ v: t, s: 2 }])); const mg = [`A1:L1`, `A2:L2`, `A3:L3`].slice(0, rw.length);
      rw.push([{ v: 'Total HPS (Rp)', s: 1 }, null, null, { v: hps || '', s: 5 }]); rw.push([]);
      const hr = rw.length + 1; // baris judul kolom (1-based)
      rw.push(['No.', 'Nama Penyedia', 'Peringkat Sistem (rekomendasi)', 'Total Penawaran (Rp)', '% thd HPS', 'I. Kualifikasi', 'II. Teknis', 'III. Harga', 'IV. Klarifikasi', 'Hasil Evaluasi', 'Tindakan di INAPROC', 'Alasan Tolak'].map((v) => ({ v, s: 3 })));
      const hpsCell = '$D$4', dv = [[`K${hr + 1}:K${hr + Math.max(pes.length, 1) + 6}`, 'Tunjuk Sebagai Pemenang,Tolak Penawaran'], [`I${hr + 1}:I${hr + Math.max(pes.length, 1) + 6}`, 'MS,TMS']];
      const cnt = (cells, sn, v) => cells.map((a) => `COUNTIF('${sn}'!${a},"${v}")`).join('+');
      pes.forEach((q, i) => {
        const n = hr + 1 + i, lk = lks[i], sn = lk.name, kc = lk.conc.kual, tc = lk.conc.tek;
        const ff = (cells) => (cells.length ? { f: `IF((${cnt(cells, sn, 'TMS')})>0,"TMS",IF((${cnt(cells, sn, 'MS')})>0,"MS",""))`, s: 8 } : { v: '', s: 8 });
        rw.push([{ v: i + 1, s: 9 }, { v: q.nama, s: 4 }, { v: dnum(q.rank) || '', s: 9 }, { v: dnum(q.total) || '', s: 5 }, { f: `IF(ISNUMBER(D${n}),D${n}/${hpsCell},"")`, s: 6 }, ff(kc), ff(tc),
          { f: `IF(ISNUMBER(D${n}),IF(D${n}>${hpsCell},"TMS","MS"),"")`, s: 8 }, { v: '', s: 9 },
          { f: `IF(COUNTIF(F${n}:I${n},"TMS")>0,"TMS",IF(COUNTA(F${n}:H${n})>0,"MS",""))`, s: 8 },
          { v: q.gugur ? 'Tolak Penawaran' : q.menang ? 'Tunjuk Sebagai Pemenang' : '', s: 4 }, { v: q.gugur ? q.ket || '' : '', s: 4 }]);
      });
      const e = rw.length; rw.push([]); rw.push([{ v: 'Catatan:', s: 1 }]);
      ['Satu sheet LK untuk satu peserta (LK-1 dst.), diurutkan menurut ranking di Monitoring.', 'Kolom hijau terisi otomatis dari sheet LK dan harga. Kolom “Tindakan di INAPROC” diisi Pokja sesuai kesepakatan rapat.', 'Evaluasi dapat berurutan mulai peringkat teratas; peserta berikutnya dievaluasi bila peserta di atasnya TMS.', 'Setelah selesai, impor berkas ini kembali di Monitoring (Spreadsheet evaluasi › Impor hasil) agar pemenang dan alasan tolak ikut terbarui.'].forEach((t) => rw.push([{ v: t, s: 0 }]));
      sheets.push({ name: 'Rekap Evaluasi', rows: rw, merges: mg, dv, cols: [6, 36, 14, 20, 11, 14, 12, 12, 14, 14, 26, 36] });
    }
    if (o.lk !== false) lks.forEach((l) => sheets.push(l));
    if (o.minikom !== false) {
      const rw = [[{ v: 'Keterangan', s: 3 }, { v: 'Isian', s: 3 }]];
      [['Nama Produk / Paket', p.nama], ['Jumlah', dnum(r.qty) || ''], ['Satuan', r.sat || '']].forEach((x) => rw.push([{ v: x[0], s: 11 }, { v: x[1], s: typeof x[1] === 'number' ? 5 : 4 }]));
      rw.push([{ v: 'HPS Produk (per satuan)', s: 11 }, { f: `IF(AND(ISNUMBER(B3),B3>0,ISNUMBER(B6)),B6/B3,"")`, s: 5 }]);
      rw.push([{ v: 'Total HPS Produk', s: 11 }, { v: hps || '', s: 5 }]);
      (p.isian || []).forEach((x) => rw.push([{ v: x.k, s: 11 }, { v: x.v, s: 4 }]));
      sheets.push({ name: 'Isian Minikom', rows: rw, cols: [32, 46] });
    }
    if (o.spek !== false) sheets.push({ name: 'Spesifikasi', rows: String(c.spek).split('\n').map((t) => [{ v: t, s: /^(kualifikasi|[A-Z]\.)/.test(t) ? 1 : 10 }]), cols: [110] });
    return buildXlsx(sheets);
  }

  /* ===== baca Excel (per sheet) ===== */
  async function readSheets(buf) {
    const z = await unzip(buf), wb = await z.read('xl/workbook.xml'), rel = await z.read('xl/_rels/workbook.xml.rels') || '', out = [];
    const tg = {}; for (const m of rel.matchAll(/<Relationship\b[^>]*>/g)) { const id = /\bId="([^"]+)"/.exec(m[0]), t = /\bTarget="([^"]+)"/.exec(m[0]); if (id && t) tg[id[1]] = t[1].replace(/^\/?(xl\/)?/, 'xl/'); }
    for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) { const nm = /\bname="([^"]*)"/.exec(m[0]), id = /\br:id="([^"]+)"/.exec(m[0]); if (nm && id && tg[id[1]]) out.push({ name: nm[1].replace(/&amp;/g, '&'), file: tg[id[1]] }); }
    const rows = async (s) => { const m = s.file.match(/sheet\d+\.xml$/); const f = { names: ['xl/sharedStrings.xml', 'xl/worksheets/sheet1.xml'], read: async (n) => (n === 'xl/worksheets/sheet1.xml' ? z.read(s.file) : z.read(n)) }; return xlsxRead(f); };
    return { sheets: out, rows };
  }
  const val = (v) => String(v ?? '').trim();
  async function importFormat(file) {
    const wb = await readSheets(await file.arrayBuffer());
    const s = wb.sheets.find((x) => /^lk baru/i.test(x.name) && /admin/i.test(x.name)) || wb.sheets.find((x) => /^lk/i.test(x.name) && !/minikom/i.test(x.name));
    if (!s) throw new Error('Sheet “LK” tidak ditemukan di berkas ini.');
    const rows = await wb.rows(s), out = []; let started = false;
    for (const r of rows) {
      const a = val(r[0]), b = val(r[1]);
      if (/^no\.?$/i.test(a) && /persyaratan/i.test(b)) { started = true; continue; }
      if (!started) continue;
      if (/^kesimpulan/i.test(a) || /^kesimpulan/i.test(b) || /^catatan/i.test(a) || /^jakarta/i.test(a)) { if (/^catatan|^jakarta/i.test(a)) break; continue; }
      if (/^[A-Z]\.\s/.test(a) && !b) out.push('# ' + a);
      else if (/^\d+[.)]?$/.test(a) && b) out.push(a.replace(/[.)]?$/, '.') + ' ' + b.replace(/\s+/g, ' '));
      else if (!a && b) out.push('- ' + b.replace(/\s+/g, ' ').replace(/^[a-z]\.\s+/i, ''));
    }
    if (out.length < 3) throw new Error('Isi sheet LK tidak terbaca (tidak ada baris persyaratan).');
    const sp = wb.sheets.find((x) => /spesifikasi/i.test(x.name));
    let spek = ''; if (sp) spek = (await wb.rows(sp)).map((r) => val(r[0])).filter(Boolean).join('\n');
    return { lk: out.join('\n'), spek };
  }
  async function importHasil(file, p, r) {
    const wb = await readSheets(await file.arrayBuffer()), s = wb.sheets.find((x) => /rekap/i.test(x.name));
    if (!s) throw new Error('Sheet “Rekap Evaluasi” tidak ditemukan.');
    const rows = await wb.rows(s); let hi = rows.findIndex((x) => /nama penyedia/i.test(val(x[1]))); if (hi < 0) throw new Error('Baris judul “Nama Penyedia” tidak ditemukan.');
    const ch = []; r.pes ||= [];
    for (const x of rows.slice(hi + 1)) {
      const nm = val(x[1]); if (!nm) { if (!val(x[0]) && !val(x[2])) continue; else continue; }
      if (/^catatan/i.test(val(x[0]))) break;
      const q = r.pes.find((y) => (y.nama || '').trim().toLowerCase() === nm.toLowerCase()); if (!q) { ch.push(`• ${nm}: tidak ada di Monitoring (dilewati)`); continue; }
      const act = val(x[10]), why = val(x[11]), rk = x[2], tot = x[3];
      if (/tolak/i.test(act)) { if (!q.gugur) ch.push(`• ${nm}: ditolak${why ? ' — ' + why : ''}`); q.gugur = true; q.menang = false; if (why) q.ket = why; }
      else if (/tunjuk|pemenang/i.test(act)) { if (!q.menang) ch.push(`• ${nm}: ditetapkan pemenang`); r.pes.forEach((o) => (o.menang = false)); q.menang = true; q.gugur = false; }
      else if (act === '' && q.gugur === undefined) { /* tidak berubah */ }
      if (rk !== '' && rk != null && !isNaN(+rk) && +rk > 0 && String(q.rank) !== String(Math.round(+rk))) { q.rank = String(Math.round(+rk)); ch.push(`• ${nm}: ranking ${q.rank}`); }
      if (typeof tot === 'number' && tot > 0 && Math.abs(dnum(q.total) - tot) > 0.5) { q.total = rpTot(String(tot).replace('.', ',')); ch.push(`• ${nm}: total penawaran ${q.total}`); }
    }
    return ch;
  }

  /* ===== antarmuka ===== */
  const fname = (p, r) => `Kertas Kerja Evaluasi - ${[p.nama, r.wil].filter(Boolean).join(' - ')}`.replace(/[\\/:*?"<>|]/g, ' ').slice(0, 120) + '.xlsx';
  function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  function open(p, r) {
    const m = modal(`<h3>Spreadsheet evaluasi · ${E(r.wil)}</h3>
    <p class=muted>Membuat berkas Excel berformat Kertas Kerja Evaluasi dari data Monitoring: ${(r.pes || []).filter((q) => (q.nama || '').trim()).length} peserta, HPS, total penawaran, ranking, dan status. Bisa dibuka di Excel maupun Google Sheets.</p>
    <div class=chs style="margin:8px 0"><label class=ckn><input type=checkbox data-o=rincian checked> Rincian Pekerjaan</label> <label class=ckn><input type=checkbox data-o=rekap checked> Rekap Evaluasi</label> <label class=ckn><input type=checkbox data-o=lk checked> LK per peserta</label> <label class=ckn><input type=checkbox data-o=minikom checked> Isian Minikom</label> <label class=ckn><input type=checkbox data-o=spek checked> Spesifikasi</label></div>
    <p><button class="btn p" id=evd>⇩ Unduh .xlsx</button> <button class=btn id=evg>☁ Buka di Google Sheets</button> <button class=btn id=evf>✎ Ubah format</button></p>
    <hr><b>Impor hasil evaluasi dari Excel</b><p class=muted>Pilih berkas hasil pengisian (sheet “Rekap Evaluasi”). Kolom Tindakan di INAPROC, Alasan Tolak, ranking, dan total penawaran akan diperbarui ke Monitoring wilayah ini.</p>
    <input type=file id=evi accept=".xlsx"><div id=evr class=muted style="margin-top:8px"></div><p style="text-align:right"><button class=btn id=evc>Tutup</button></p>`);
    const opt = () => Object.fromEntries([...m.querySelectorAll('[data-o]')].map((c) => [c.dataset.o, c.checked]));
    $('#evc', m).onclick = () => m.remove();
    $('#evd', m).onclick = () => { if (!(r.pes || []).some((q) => (q.nama || '').trim()) && !confirm('Belum ada peserta di wilayah ini, sheet LK akan kosong. Lanjut?')) return; dl(buildBook(p, r, opt()), fname(p, r)); };
    $('#evg', m).onclick = async (e) => { e.target.disabled = true; try { const j = await driveUp(buildBook(p, r, opt()), fname(p, r).replace(/\.xlsx$/, ''), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', { sub: pktFolder(p), gsheet: true }); const u = j.webViewLink || `https://docs.google.com/spreadsheets/d/${j.id}/edit`; $('#evr', m).innerHTML = `Dibuat di Google Drive: <a href="${E(u)}" target=_blank rel=noopener>buka Google Sheets</a>. Ubah di sana, lalu unduh sebagai .xlsx untuk diimpor kembali.`; (r.sheetUrl = u); dirty(); } catch (er) { $('#evr', m).innerHTML = `<span class=err>${E(er.message)}</span>`; } e.target.disabled = false; };
    $('#evf', m).onclick = () => { m.remove(); formatEditor(() => open(p, r)); };
    $('#evi', m).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const ch = await importHasil(f, p, r); dirty(); monDetail(); $('#evr', m) && ($('#evr', m).innerHTML = ch.length ? `<b>Diperbarui:</b><br>${ch.map(E).join('<br>')}` : 'Tidak ada perubahan.'); } catch (er) { $('#evr') && ($('#evr').innerHTML = `<span class=err>${E(er.message)}</span>`); } };
    if (r.sheetUrl) $('#evr', m).innerHTML = `Terakhir dibuat di Google Sheets: <a href="${E(r.sheetUrl)}" target=_blank rel=noopener>buka</a>`;
  }
  function formatEditor(back) {
    const c = cfg();
    const m = modal(`<h3>Format spreadsheet evaluasi</h3><p class=muted>Berlaku untuk semua spreadsheet baru. Judul memakai <code>{paket}</code> dan <code>{wilayah}</code>.</p>
    <label>Judul lembar kerja (satu baris per judul)</label><textarea id=kj rows=3 style="width:100%">${E(c.judul)}</textarea>
    <label>Susunan persyaratan LK <small class=muted>— baris berawalan <b>#</b> = bagian, angka = butir (kolom MS/TMS), <b>-</b> = rincian isian</small></label><textarea id=kl rows=14 style="width:100%;font:12px monospace">${E(c.lk)}</textarea>
    <label>Teks sheet Spesifikasi</label><textarea id=ks rows=6 style="width:100%">${E(c.spek)}</textarea>
    <p><label>Ambil format dari Excel Kertas Kerja Evaluasi milik Anda (sheet “LK Baru…”/“LK” dan “Spesifikasi”)</label><input type=file id=kf accept=".xlsx"><span class=muted id=kr></span></p>
    <p style="text-align:right"><button class=btn id=kd>Kembalikan standar</button> <button class=btn id=kc>Batal</button> <button class="btn p" id=ko>Simpan format</button></p>`);
    $('#kc', m).onclick = () => { m.remove(); back && back(); };
    $('#kd', m).onclick = () => { $('#kj', m).value = JUDUL_DEF; $('#kl', m).value = LK_DEF; $('#ks', m).value = SPEK_DEF; };
    $('#ko', m).onclick = () => { c.judul = $('#kj', m).value; c.lk = $('#kl', m).value; c.spek = $('#ks', m).value; dirty(); m.remove(); back && back(); };
    $('#kf', m).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const x = await importFormat(f); $('#kl', m).value = x.lk; if (x.spek) $('#ks', m).value = x.spek; $('#kr', m).textContent = ' ✓ format dibaca dari ' + f.name + ' (periksa lalu Simpan)'; } catch (er) { $('#kr', m).innerHTML = ` <span class=err>${E(er.message)}</span>`; } };
  }

  const _pr = pesRow;
  pesRow = function (r) { return _pr.apply(this, arguments).replace('<span class="muted pbest">', '<button class="btn s" data-ev title="Buat spreadsheet Kertas Kerja Evaluasi dari peserta ini / impor hasilnya">📊 Spreadsheet evaluasi</button><span class="muted pbest">'); };
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-ev]'); if (!t) return;
    const box = t.closest('[data-w]'), p = pkt(), r = p && box && p.wil.find((x) => x.id === box.dataset.w); if (r) open(p, r);
  });
  window.evalSheet = { build: buildBook, open, buildXlsx, readSheets, importHasil, importFormat, formatEditor };
})();
