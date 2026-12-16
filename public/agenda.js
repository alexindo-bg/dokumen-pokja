/* Kalender & Catatan di Beranda.
   Kalender menampilkan kegiatan dari surat/paket secara otomatis (reviu, pembuktian & klarifikasi, penayangan berakhir, batas penyelesaian)
   ditambah catatan bertanggal. Catatan disimpan di D.agenda (satu ruang kerja bersama, tampil untuk seluruh anggota Pokja). */
(() => {
  const HR = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const A = () => (D.agenda ||= []);
  const ISD = [
    ['Spesifikasi Pupuk Tidak Wajib', ''], ['Nomor Pendaftaran Pupuk Tidak Wajib', ''], ['Masa Berlaku Pupuk Tidak Wajib', ''],
    ['Struktur Harga Tidak Wajib', 'Tersedia, Peserta Wajib Melampirkan Struktur Harga Format Terlampir'], ['Cara Penggunaan Tidak Wajib', ''],
    ['Informasi Lainnya Tidak Wajib', 'Peserta Wajib Menyampaikan Dokumen Penawaran Sesuai dengan KAK, Penjelasan/Penegasan Klausul poin d (Persyaratan Penyedia).\n\nKriteria Stok: Stok yang dimaksud wajib berupa produk jadi (finished goods) bukan bahan baku atau barang setengah jadi yang ketersediaannya dibuktikan secara sah dan legal melalui Laporan Stock Opname atau Laporan Produksi (Production Report) resmi.\n\nMasa Berlaku LHP: Sama halnya dengan usia produksi barang, dokumen Laporan Hasil Pengujian (LHP) yang disampaikan wajib diterbitkan paling lama 1 (satu) tahun terhitung mundur dari tanggal penandatanganan kontrak.'],
    ['Label Produk Ramah Lingkungan Hidup Tidak Wajib', '-'], ['Spesifikasi Tambahan Tidak Wajib', '-'], ['Isi Layanan Tambahan yang dibutuhkan pada spesifikasi tambahan jika diperlukan.', ''],
  ];
  const isi = (p) => (p.isian ||= ISD.map(([k, v]) => ({ id: uid(), k, v })));
  const st = { tab: 'isian', pid: '', y: +today().slice(0, 4), m: +today().slice(5, 7) - 1, sel: today(), done: false };
  const ymd = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  /* kegiatan otomatis dari data paket & surat: tanggal -> [{t, sub, jam, go}] */
  const acara = () => {
    const out = {}, seen = new Set();
    const add = (tg, key, e) => { const d = String(tg || '').slice(0, 10); if (d.length !== 10 || seen.has(d + key)) return; seen.add(d + key); (out[d] ||= []).push(e); };
    const nm = (id) => (D.paket.find((p) => p.id === id) || {}).nama || '';
    (D.surat || []).forEach((s) => {
      const sub = nm(s.pid), go = () => openLetter(clone(s));
      if (s.tpl === 'reviu' || s.tpl === 'bareviu') add(s.tglKeg, s.pid + 'reviu', { t: 'Reviu dokumen', sub, jam: s.jam, go });
      else if (s.tpl === 'bukti' || (s.tpl === 'bakla' && bkDar(s))) add(s.tglKeg, s.pid + 'bukti', { t: 'Pembuktian & klarifikasi kualifikasi', sub, jam: s.jam, go });
      else if (s.tpl === 'bakla') add(s.tglKeg, s.pid + 'tek', { t: 'Klarifikasi teknis / lapangan', sub, jam: s.jam, go });
      else if (s.tpl === 'lap' && s.selesai) add(s.selesai, s.pid + 'tayang', { t: 'Penayangan berakhir', sub, jam: String(s.selesai).slice(11, 16), go });
    });
    D.paket.forEach((p) => { if (p.waktu) add(p.waktu, p.id + 'waktu', { t: 'Batas penyelesaian paket', sub: p.nama, go: () => { curPk = p.id; view = 'pkt'; shell(); } }); });
    return out;
  };
  const catatan = () => A().slice().sort((a, b) => (a.done - b.done) || (a.tgl || '9999').localeCompare(b.tgl || '9999') || (a.ts || 0) - (b.ts || 0));

  const catHtml = (cs, aktif, selesai, row) => `<small class=muted>Catatan dibagikan ke seluruh anggota Pokja</small>
      <div class=ag-add><input id=agtx placeholder="Tulis catatan…" maxlength=300><input id=agdt type=date value="${st.sel}" title="Tanggal (kosongkan bila tanpa tanggal)"><button type=button class="btn p" data-ag="add">Tambah</button></div>
      <div class=ag-list>${aktif.map(row).join('') || '<p class=muted style="margin:6px 0">Belum ada catatan.</p>'}</div>
      ${selesai.length ? `<p class=ag-sel><a data-ag="tg">${st.done ? '▾' : '▸'} Selesai (${selesai.length})</a>${st.done ? ` · <a data-ag="clr">Hapus yang selesai</a>` : ''}</p>${st.done ? `<div class=ag-list>${selesai.map(row).join('')}</div>` : ''}` : ''}`;
  const isianHtml = () => {
    if (!D.paket.length) return '<p class=muted>Belum ada paket.</p>';
    if (!D.paket.some((x) => x.id === st.pid)) st.pid = D.paket[0].id;
    const p = D.paket.find((x) => x.id === st.pid), xs = isi(p);
    return `<small class=muted>Isian mini kompetisi per paket · semua kolom bisa diubah</small>
      <select id=agps data-ag="pk:" style="margin:6px 0">${D.paket.map((x) => `<option value="${x.id}"${x.id === st.pid ? ' selected' : ''}>${esc(x.nama)}</option>`).join('')}</select>
      <div class=isl>${xs.map((x) => `<div class=isr><div class=isk contenteditable=plaintext-only spellcheck=false data-ik="${x.id}">${esc(x.k)}</div><textarea data-iv="${x.id}" rows=2 placeholder="Isian…">${esc(x.v)}</textarea><button type=button class=ag-x data-ag="idel:${x.id}" title="Hapus baris">×</button></div>`).join('')}</div>
      <p class=ag-sel><a data-ag="iadd">+ Tambah baris</a> · <a data-ag="icopy">Salin semua</a> · <a data-ag="ireset">Kembalikan standar</a><span id=agcp class=muted></span></p>`;
  };
  const fit = () => document.querySelectorAll('#agd .isr textarea').forEach((t) => { t.style.height = 'auto'; t.style.height = Math.max(84, t.scrollHeight + 2) + 'px'; });
  const draw = () => {
    const el = document.getElementById('agd'); if (!el) return;
    const ev = acara(), cs = catatan(), hari0 = today(), first = new Date(st.y, st.m, 1), off = (first.getDay() + 6) % 7, n = new Date(st.y, st.m + 1, 0).getDate();
    const cells = Array.from({ length: off }, () => '<span class=ag-e></span>').join('') + Array.from({ length: n }, (_, i) => {
      const d = ymd(st.y, st.m, i + 1), has = ev[d], nt = cs.some((c) => !c.done && c.tgl === d);
      return `<button type=button class="ag-d${d === hari0 ? ' now' : ''}${d === st.sel ? ' sel' : ''}${(i + off) % 7 === 6 ? ' min' : ''}" data-ag="sel:${d}" title="${has ? has.length + ' kegiatan' : ''}">${i + 1}<span class=ag-dots>${has ? '<i class=b></i>' : ''}${nt ? '<i class=a></i>' : ''}</span></button>`;
    }).join('');
    const hariIni = (ev[st.sel] || []).map((e, i) => `<div class=ag-ev data-ag="go:${i}"><b>${esc(e.t)}</b>${e.jam ? ` <small>${esc(e.jam)}</small>` : ''}<small class=ag-s>${esc(e.sub)}</small></div>`).join('');
    const cd = cs.filter((c) => c.tgl === st.sel).map((c) => `<div class=ag-ev><b>${esc(c.teks)}</b><small class=ag-s>Catatan${c.done ? ' · selesai' : ''}</small></div>`).join('');
    const row = (c) => `<div class="ag-n${c.done ? ' done' : ''}"><input type=checkbox data-ag="done:${c.id}" ${c.done ? 'checked' : ''} aria-label="Selesai"><span class=ag-t contenteditable=plaintext-only spellcheck=false data-nid="${c.id}">${esc(c.teks)}</span>${c.tgl ? `<span class="ag-c${!c.done && c.tgl < hari0 ? ' late' : ''}">${tgl(c.tgl).replace(/ \d{4}$/, '')}</span>` : ''}<button type=button class=ag-x data-ag="del:${c.id}" title="Hapus">×</button></div>`;
    const aktif = cs.filter((c) => !c.done), selesai = cs.filter((c) => c.done);
    el.innerHTML = `<div class=agc><div class=agh><h3>Kalender</h3><div class=agn><button type=button data-ag="nav:-1" aria-label="Bulan sebelumnya">‹</button><b>${BL[st.m]} ${st.y}</b><button type=button data-ag="nav:1" aria-label="Bulan berikutnya">›</button><button type=button class=agt data-ag="nav:0">Hari ini</button></div></div>
      <div class=ag-g>${HR.map((h, i) => `<span class="ag-h${i === 6 ? ' min' : ''}">${h}</span>`).join('')}${cells}</div>
      <div class=ag-day><b>${hari(st.sel)}, ${tgl(st.sel)}</b>${hariIni || cd ? hariIni + cd : '<p class=muted style="margin:4px 0 0">Tidak ada kegiatan atau catatan pada hari ini.</p>'}</div>
      <p class=ag-lg><i class=b></i> kegiatan dari surat/paket <i class=a></i> catatan</p></div>
    <div class=agc><div class=agh><div class=agtab><button type=button class="${st.tab === 'isian' ? 'on' : ''}" data-ag="tab:isian">Isian Minikom</button><button type=button class="${st.tab === 'cat' ? 'on' : ''}" data-ag="tab:cat">Catatan</button></div></div>
      ${st.tab === 'isian' ? isianHtml() : catHtml(cs, aktif, selesai, row)}</div>`;
    setTimeout(fit, 0);
  };

  const tambah = () => {
    const tx = document.getElementById('agtx'), dt = document.getElementById('agdt'), teks = (tx.value || '').trim();
    if (!teks) { tx.focus(); return; }
    A().push({ id: uid(), teks, tgl: dt.value || '', done: false, ts: Date.now() }); dirty(); draw(); document.getElementById('agtx').focus();
  };
  const klik = (e) => {
    const b = e.target.closest && e.target.closest('[data-ag]'); if (!b) return;
    const [k, v] = [b.dataset.ag.split(':')[0], b.dataset.ag.slice(b.dataset.ag.indexOf(':') + 1)];
    if (k === 'nav') { if (v === '0') { st.y = +today().slice(0, 4); st.m = +today().slice(5, 7) - 1; st.sel = today(); } else { st.m += +v; if (st.m < 0) { st.m = 11; st.y--; } if (st.m > 11) { st.m = 0; st.y++; } } draw(); }
    else if (k === 'sel') { st.sel = v; draw(); }
    else if (k === 'go') { const e2 = (acara()[st.sel] || [])[+v]; if (e2) e2.go(); }
    else if (k === 'add') tambah();
    else if (k === 'tab') { st.tab = v; draw(); }
    else if (k === 'idel') { const p = D.paket.find((x) => x.id === st.pid); p.isian = isi(p).filter((x) => x.id !== v); dirty(); draw(); }
    else if (k === 'iadd') { const p = D.paket.find((x) => x.id === st.pid); isi(p).push({ id: uid(), k: 'Isian baru', v: '' }); dirty(); draw(); }
    else if (k === 'ireset') { if (confirm('Kembalikan semua baris ke isian standar? Perubahan Anda pada paket ini akan hilang.')) { const p = D.paket.find((x) => x.id === st.pid); delete p.isian; isi(p); dirty(); draw(); } }
    else if (k === 'icopy') { const p = D.paket.find((x) => x.id === st.pid); const t = isi(p).map((x) => x.k + '\n' + x.v).join('\n\n'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { const c = document.getElementById('agcp'); if (c) c.textContent = ' · tersalin'; }, () => { const c = document.getElementById('agcp'); if (c) c.textContent = ' · gagal menyalin'; }); }
    else if (k === 'done') { const c = A().find((x) => x.id === v); if (c) { c.done = b.checked; dirty(); draw(); } }
    else if (k === 'del') { D.agenda = A().filter((x) => x.id !== v); dirty(); draw(); }
    else if (k === 'tg') { st.done = !st.done; draw(); }
    else if (k === 'clr') { if (confirm('Hapus semua catatan yang sudah selesai?')) { D.agenda = A().filter((x) => !x.done); dirty(); draw(); } }
  };
  onAfter('homeView', () => {
    const sg = document.querySelector('#main .sg'); if (!sg || document.getElementById('agd')) return;
    sg.insertAdjacentHTML('afterend', '<div id=agd class=agd></div>');
    const el = document.getElementById('agd'); draw();
    el.addEventListener('click', klik);
    el.addEventListener('change', (e) => { if (e.target.id === 'agps') { st.pid = e.target.value; draw(); } });
    el.addEventListener('input', (e) => { const t = e.target; if (t.dataset && t.dataset.iv) { const x = isi(D.paket.find((q) => q.id === st.pid)).find((q) => q.id === t.dataset.iv); if (x) { x.v = t.value; dirty(); } t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; } });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'agtx') { e.preventDefault(); tambah(); } else if (e.key === 'Enter' && e.target.dataset && e.target.dataset.nid) { e.preventDefault(); e.target.blur(); } });
    el.addEventListener('focusout', (e) => { const t = e.target; if (t.dataset && t.dataset.ik) { const x = isi(D.paket.find((q) => q.id === st.pid)).find((q) => q.id === t.dataset.ik); if (x) { x.k = t.textContent.trim() || x.k; dirty(); } return; } if (!t.dataset || !t.dataset.nid) return; const c = A().find((x) => x.id === t.dataset.nid), v = t.textContent.trim(); if (!c) return; if (!v) { D.agenda = A().filter((x) => x.id !== c.id); dirty(); draw(); } else if (v !== c.teks) { c.teks = v.slice(0, 300); dirty(); } });
  });
})();
