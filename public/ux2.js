/* UX tambahan: urungkan/ulangi (Ctrl+Z) untuk Monitoring, toast, pintasan keyboard (?), "Mulai cepat",
   cetak laporan Monitoring, kolom wilayah menempel saat geser, penanda offline & peringatan belum tersimpan. */
(function () {
  const css = document.createElement('style'); css.textContent = `
.toast2{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#1c2333;color:#fff;padding:10px 16px;border-radius:14px;box-shadow:0 10px 30px #0004;z-index:99999;display:flex;gap:14px;align-items:center;font-size:13px;max-width:92vw}
.toast2 a{color:#9db8ff;font-weight:700;cursor:pointer}
.off2{position:fixed;top:0;left:0;right:0;background:#b3261e;color:#fff;text-align:center;font-size:13px;padding:6px;z-index:99998}
.qs{background:var(--card,#fff);border-radius:20px;padding:16px 18px;margin:0 0 18px;box-shadow:0 6px 20px #1f2f6a12;color:var(--tx,#1c2333)}
.qs h3{margin:0;display:flex;align-items:center;gap:10px}.qs h3 small{color:var(--m);font-weight:400}.qs h3 .x{margin-left:auto;font-size:12px;color:var(--m);cursor:pointer;font-weight:400}
.qs .qb{height:6px;border-radius:4px;background:var(--l,#e5eaf5);margin:10px 0}.qs .qb i{display:block;height:100%;background:#2e9e6b;border-radius:4px}
.qs .qi{display:flex;gap:10px;align-items:center;padding:8px 4px;cursor:pointer;border-radius:10px;font-size:14px}.qs .qi:hover{background:var(--f,#f3f6fc)}
.qs .qi i{font-style:normal;width:22px;height:22px;border-radius:50%;border:2px solid var(--soft2,#cfdcff);display:grid;place-items:center;font-size:12px;flex:none;color:#fff}
.qs .qi.ok i{background:#2e9e6b;border-color:#2e9e6b}.qs .qi.ok span{text-decoration:line-through;color:var(--m)}.qs .qi small{color:var(--m);margin-left:auto}
.kbd2 kbd{background:var(--f,#f3f6fc);border:1px solid var(--l,#ddd);border-bottom-width:2px;border-radius:6px;padding:1px 7px;font:12px ui-monospace,monospace}.kbd2 td{padding:5px 8px;font-size:13px}
.mt.det tr[data-id]>td:nth-child(2){position:sticky;left:0;z-index:2;background:var(--card,#fff);box-shadow:2px 0 0 var(--l,#e5eaf5)}
.pm h3 .pp{margin-left:auto;font-size:12px;cursor:pointer;color:var(--b);font-weight:600}`;
  document.head.append(css);

  /* ---------- toast ---------- */
  let tt; function toast(msg, label, fn) { document.querySelectorAll('.toast2').forEach((e) => e.remove()); const t = document.createElement('div'); t.className = 'toast2'; t.innerHTML = `<span>${esc(msg)}</span>${label ? `<a>${esc(label)}</a>` : ''}`; document.body.append(t);
    if (label) t.querySelector('a').onclick = () => { t.remove(); fn(); }; clearTimeout(tt); tt = setTimeout(() => t.remove(), label ? 8000 : 2600); }
  window.toast2 = toast;

  /* ---------- urungkan / ulangi data Monitoring ---------- */
  let last = null, win = false, stack = [], redo = [];
  const _load = load; load = async function () { const r = await _load.apply(this, arguments); last = JSON.stringify(D.mpk || []); stack = []; redo = []; return r; };
  const _dirty = dirty;
  dirty = function () { if (!win) { if (last != null) { stack.push(last); if (stack.length > 40) stack.shift(); } win = true; setTimeout(() => { win = false; try { last = JSON.stringify(D.mpk || []); } catch {} }, 2500); redo = []; } pend = true; return _dirty.apply(this, arguments); };
  const rerender = () => { try { shell(); } catch {} };
  function undo() { const cur = JSON.stringify(D.mpk || []); while (stack.length) { const s = stack.pop(); if (s !== cur) { redo.push(cur); D.mpk = JSON.parse(s); last = s; win = false; _dirty(); rerender(); toast('Perubahan dibatalkan', redo.length ? 'Ulangi' : '', doRedo); return; } } toast('Tidak ada perubahan yang bisa dibatalkan'); }
  function doRedo() { const cur = JSON.stringify(D.mpk || []); while (redo.length) { const s = redo.pop(); if (s !== cur) { stack.push(cur); D.mpk = JSON.parse(s); last = s; win = false; _dirty(); rerender(); toast('Diulangi', 'Urungkan', undo); return; } } toast('Tidak ada yang bisa diulangi'); }
  window.undoMon = undo;
  const typing = (e) => { const t = e.target; return t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable); };

  /* ---------- pintasan keyboard ---------- */
  let gk = 0;
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !typing(e) && (view === 'mon' || view === 'home')) {
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); doRedo(); return; } }
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.mdl,.cmdk')) return;
    if (k === '?') { e.preventDefault(); help(); return; }
    if (gk && Date.now() - gk < 1200) { const to = { h: 'home', s: 'surat', p: 'pkt', d: 'dash', m: 'mon', v: 'drv', g: 'set' }[k]; gk = 0; if (to) { e.preventDefault(); view = to; if (to === 'pkt') curPk = null; shell(); } return; }
    if (k === 'g') gk = Date.now(); });
  function help() { const r = [['Ctrl + K', 'Palet perintah: cari paket, surat, wilayah, atau jalankan aksi'], ['Ctrl + Z / Ctrl + Shift + Z', 'Urungkan / ulangi perubahan Monitoring'], ['Ctrl + Enter', 'Simpan & lanjut di halaman Buat Surat'], ['Ctrl + P', 'Cetak / PDF surat yang sedang dibuka'], ['Enter (di tabel Monitoring)', 'Pindah ke baris berikutnya'], ['G lalu H', 'Ke Beranda'], ['G lalu S', 'Ke Buat Surat'], ['G lalu P', 'Ke Paket & Riwayat'], ['G lalu D', 'Ke Dashboard Pimpinan'], ['G lalu M', 'Ke Monitoring'], ['G lalu V', 'Ke Dokumen Drive'], ['G lalu G', 'Ke Pengaturan'], ['?', 'Tampilkan bantuan ini']];
    const m = modal(`<h3>Pintasan keyboard</h3><table class=kbd2>${r.map(([a, b]) => `<tr><td style="white-space:nowrap">${a.split(' lalu ').map((x) => '<kbd>' + esc(x) + '</kbd>').join(' lalu ').replace('<kbd>Ctrl + K</kbd>', '<kbd>Ctrl</kbd> + <kbd>K</kbd>')}</td><td>${esc(b)}</td></tr>`).join('')}</table><p style="text-align:right"><button class="btn p" id=kx>Tutup</button></p>`); $('#kx').onclick = () => m.remove(); }

  /* ---------- offline & belum tersimpan ---------- */
  let pend = false; const _persist = persist; persist = async function () { try { return await _persist.apply(this, arguments); } finally { pend = false; } };
  const off = () => { const had = document.querySelector('.off2'); if (!navigator.onLine && !had) { const d = document.createElement('div'); d.className = 'off2'; d.textContent = 'Anda sedang offline — perubahan baru tersimpan setelah tersambung kembali.'; document.body.append(d); } else if (navigator.onLine && had) { had.remove(); if (pend) try { dirty(); } catch {} } };
  addEventListener('offline', off); addEventListener('online', off);
  addEventListener('beforeunload', (e) => { if (pend) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- Beranda: Mulai cepat + cetak laporan ---------- */
  const qsOff = () => { try { return localStorage.getItem('qs_off') === '1'; } catch { return false; } };
  const go = (v, t) => () => { view = v; if (t) tab = t; curPk = null; shell(); };
  function steps() { const pk = D.paket[0], lengkap = D.paket.some((p) => num(p.hps) && p.stNo && p.rup);
    return [['Daftar Pokja & tanda tangan', D.pokja.some((p) => p.ttd), 'Unggah TTD agar muncul otomatis di surat', go('set', 'pokja')], ['Buat paket pertama', D.paket.length > 0, 'Isi nama paket, RUP, HPS & nomor ST', go('set', 'paket')], ['Lengkapi data paket (HPS, RUP, nomor ST)', lengkap, 'Dipakai otomatis di semua surat', go('set', 'paket')],
      ['Buat surat pertama', D.surat.length > 0, 'Mulai dari undangan reviu', () => openLetter(newLetter('reviu', { pid: pk && pk.id }))], ['Siapkan Monitoring', (D.mpk || []).some((p) => (p.wil || []).length), 'Tambah wilayah atau impor dari Excel', go('mon')]]; }
  function qsHtml() { const s = steps(), n = s.filter((x) => x[1]).length; if (n === s.length || qsOff()) return '';
    return `<div class=qs><h3>Mulai cepat <small>${n} dari ${s.length} langkah</small><span class=x id=qsx>Sembunyikan</span></h3><div class=qb><i style="width:${n / s.length * 100}%"></i></div>${s.map((x, i) => `<div class="qi ${x[1] ? 'ok' : ''}" data-qs=${i}><i>${x[1] ? '✓' : ''}</i><span>${esc(x[0])}</span><small>${esc(x[2])}</small></div>`).join('')}</div>`; }

  function laporan() {
    const rows = (D.mpk || []).filter((p) => (p.wil || []).length), now = new Date();
    const body = rows.map((p) => { const T = p.wil.length, d = p.wil.filter((r) => /selesai|penetapan/i.test(r.status)).length;
      return `<h2>${esc(p.nama || 'Paket')} <small>${esc(p.jenis || '')} · ${d}/${T} wilayah selesai</small></h2><table><thead><tr><th>No</th><th>Provinsi</th><th>Kabupaten/Kota</th><th>Quantity</th><th>Status progress</th><th>Nilai HPS (Rp)</th><th>Peserta</th><th>Pemenang / penawaran terendah</th><th>Total penawaran (Rp)</th><th>% HPS</th></tr></thead><tbody>${p.wil.map((r, i) => { const w = pWin(r), show = !!w && (showWin(r) || (r.pes || []).length);
        return `<tr><td>${i + 1}</td><td>${esc(r.prov)}</td><td>${esc(r.wil)}</td><td class=n>${r.qty ? esc(fnum(r.qty) + ' ' + (r.sat || '')) : ''}</td><td>${esc(r.status)}</td><td class=n>${dnum(r.hps) ? rpTot(r.hps) : ''}</td><td class=n>${(r.pes || []).length || ''}</td><td>${show ? esc(w.nama) : ''}</td><td class=n>${show && dnum(w.total) ? rpTot(w.total) : ''}</td><td class=n>${show && dnum(r.hps) && dnum(w.total) ? esc(hpsPct(w, r)) : ''}</td></tr>`; }).join('')}</tbody></table>`; }).join('');
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.append(f);
    f.contentDocument.open(); f.contentDocument.write(`<!doctype html><meta charset=utf-8><title>Laporan Monitoring</title><style>@page{size:A4 landscape;margin:12mm}body{font:11px Arial,sans-serif;color:#111}h1{font-size:16px;margin:0 0 2px}h2{font-size:13px;margin:16px 0 6px}h2 small{font-weight:400;color:#555}p{margin:0 0 6px;color:#555}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:3px 5px;vertical-align:top}th{background:#e8edf8}td.n{text-align:right;white-space:nowrap}tr{break-inside:avoid}</style><h1>Laporan Monitoring Pengadaan</h1><p>${esc(D.set.instansi || '')} · dicetak ${esc(hari(today()))}, ${esc(tgl(today()))} pukul ${now.toTimeString().slice(0, 5)}</p>${body || '<p>Belum ada data Monitoring.</p>'}`); f.contentDocument.close();
    setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 4000); }, 300); }
  window.cetakMon = laporan;

  const _home = homeView;
  homeView = function () { _home.apply(this, arguments);
    const q = qsHtml(), anchor = document.querySelector('#main .pm') || document.querySelector('#main .sg');
    if (q && anchor) { anchor.insertAdjacentHTML('beforebegin', q); const st = steps(); document.querySelectorAll('[data-qs]').forEach((e) => (e.onclick = st[+e.dataset.qs][3])); const x = $('#qsx'); x && (x.onclick = () => { try { localStorage.setItem('qs_off', '1'); } catch {} document.querySelector('.qs').remove(); toast('Panel disembunyikan. Pintasan ? menampilkan bantuan.'); }); }
    const h = document.querySelector('.pm h3'); if (h && !h.querySelector('.pp')) { h.insertAdjacentHTML('beforeend', '<span class=pp>⎙ Cetak laporan</span>'); h.querySelector('.pp').onclick = laporan; } };

  /* ---------- Monitoring: tombol urungkan + toast setelah impor ---------- */
  const _md = monDetail; monDetail = function () { _md.apply(this, arguments);
    const a = document.getElementById('mim') || document.getElementById('mxl'); if (!a || document.getElementById('mun')) return;
    const b = document.createElement('button'); b.className = 'btn'; b.id = 'mun'; b.textContent = '↶ Urungkan'; b.title = 'Urungkan perubahan terakhir (Ctrl+Z)'; b.onclick = undo; a.before(b);
    if (!document.getElementById('mpr')) { const c = document.createElement('button'); c.className = 'btn'; c.id = 'mpr'; c.textContent = '⎙ Cetak'; c.title = 'Cetak / simpan PDF laporan Monitoring'; c.onclick = laporan; document.getElementById('mxl').after(c); } };
  const _ia = impApply; impApply = function () { const r = _ia.apply(this, arguments); setTimeout(() => toast(`Impor selesai: ${r.add} baru, ${r.upd} diperbarui, ${r.pes} peserta`, 'Urungkan', undo), 100); return r; };

  /* palet perintah */
  const _ci = cmdItems; cmdItems = function () { const a = _ci.apply(this, arguments); a.push({ i: '↶', t: 'Urungkan perubahan Monitoring', h: 'Ctrl+Z', f: undo }, { i: '⎙', t: 'Cetak laporan Monitoring', h: 'laporan', f: laporan }, { i: '?', t: 'Pintasan keyboard', h: 'bantuan', f: help }, { i: '✓', t: 'Tampilkan panel Mulai cepat', h: 'beranda', f: () => { try { localStorage.removeItem('qs_off'); } catch {} view = 'home'; shell(); } }); return a; };
})();
