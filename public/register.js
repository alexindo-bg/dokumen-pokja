/* Register nomor surat bersama: pilih nomor cepat, tanpa nomor ganda antar pengguna.
   Nomor dipesan di server (kunci unik tahun+nomor), jadi dua orang tidak bisa memegang nomor yang sama. */
(function () {
  const PERIHAL = ['Undangan Reviu Dokumen Persiapan', 'BA Reviu', 'BA Perubahan Paket I', 'BA Perubahan Paket II', 'BA Perubahan Paket III', 'BA Perubahan Paket IV', 'BA Perubahan Paket V', 'BA Perubahan Paket VI', 'BA Pembatalan Kompetisi', 'BA Hasil Evaluasi Minikompetisi Gagal', 'BA Hasil Evaluasi', 'Undangan Pembuktian dan Klarifikasi', 'Berita Acara Pembuktian dan Klarifikasi', 'Laporan Hasil Minikompetisi', 'BA Perubahan Paket I (Ulang)', 'BA Perubahan Paket II (Ulang)', 'BA Perubahan Paket III (Ulang)'];
  const TPL2PER = { reviu: PERIHAL[0], bareviu: 'BA Reviu', ubah: 'BA Perubahan Paket I', batal: 'BA Pembatalan Kompetisi', eval: 'BA Hasil Evaluasi', bukti: 'Undangan Pembuktian dan Klarifikasi', bakla: 'Berita Acara Pembuktian dan Klarifikasi', lap: 'Laporan Hasil Minikompetisi', nego: 'BA Hasil Negosiasi Harga' };
  const css = document.createElement('style');
  css.textContent = `.rg{width:min(1180px,100%)!important;max-height:92vh;overflow:auto}.rg h2{margin:0 0 4px}.rgb{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}.rgb input,.rgb select{width:auto;min-width:130px;margin:0}
.rgt{width:100%;border-collapse:collapse;font-size:13px}.rgt th{position:sticky;top:0;background:#eef2fb;text-align:left;padding:6px;font-size:11px;letter-spacing:.04em}.rgt td{border-bottom:1px solid #dfe5f3;padding:3px 4px;vertical-align:middle}.rgt input,.rgt select{width:100%;margin:0;padding:4px 6px;font-size:12.5px;border-radius:6px}
.rgt tr.kos td.no{color:#8a94b0}.rgt tr.mine{background:#eef7ee}.rgt td.no{font-weight:700;text-align:center;width:52px}.rgt .fm{font-size:11.5px;color:#55608a;white-space:nowrap}.rgt .bt{white-space:nowrap}.rgt .bt a{cursor:pointer;margin-right:6px;font-size:12px}
.rgt tr.x td{background:#fff0f0}.rgt td.no small.by{display:block;font-weight:400;font-size:10.5px;color:#7a86a6;line-height:1.2;margin-top:2px;white-space:normal}.rgt td.rgk-td{min-width:330px;width:42%}.rgt textarea[data-f=paket]{width:100%;min-height:38px;resize:none;overflow:auto;font:inherit;font-size:13px;line-height:1.35;padding:6px 8px;border-radius:8px;margin:0;box-sizing:border-box;white-space:normal}.rgt select[data-f=perihal]{max-width:190px}.rgk-pop{position:fixed;z-index:99999;overflow:auto;background:#fff;border:1px solid #c9d3ec;border-radius:12px;box-shadow:0 12px 36px rgba(20,32,70,.22);padding:5px}.rgk-pop[hidden]{display:none}.rgk-it{padding:8px 10px;border-radius:8px;cursor:pointer}.rgk-it b{display:block;font-size:13px;line-height:1.35;white-space:normal;overflow-wrap:anywhere;color:#1b2540}.rgk-it small{display:block;font-size:11.5px;color:#6a769a;margin-top:2px;white-space:normal}.rgk-it:hover,.rgk-it.hot{background:#eaf0ff}.rgk-it.cur{background:#e4f5e9;box-shadow:inset 3px 0 #2e9b57}.rgk-it.rgk-clr{color:#b42318;font-size:12.5px;border-top:1px solid #eef1f8;margin-top:4px}.rgk-empty{padding:10px;font-size:12.5px;color:#6a769a}.rgs{font-size:12px;color:#55608a}.rg .pk{background:#4a6fd0;color:#fff;border-radius:6px;padding:3px 9px;font-size:12px;cursor:pointer;text-decoration:none}`;
  document.head.append(css);

  const REG = {}; // tahun -> {rows, t}
  const MADE = new Set(); // nomor yang dibuat otomatis saat mengetik (dihapus lagi bila surat berganti nomor)
  const isFree = (r) => !r.lid && !r.perihal && !r.paket;
  const freeNos = (y) => ((REG[y] && REG[y].rows) || []).filter(isFree).map((r) => r.no).sort((a, b) => a - b);
  // ringkas daftar nomor menjadi rentang: [4890..4898, 4900] -> "4890–4898, 4900"
  const toRanges = (a) => { const o = []; for (let i = 0; i < a.length; i++) { let j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; o.push(j > i ? `${a[i]}–${a[j]}` : `${a[i]}`); i = j; } return o.join(', '); };
  // Nomor berikutnya = nomor siap pakai terkecil dari register; bila habis, nomor terbesar + 1
  const _nn = nextNo;
  nextNo = function (y) { const f = freeNos(y); if (f.length) return f[0]; const mx = Math.max(0, ...((REG[y] && REG[y].rows) || []).map((r) => r.no)); return Math.max(_nn(y), mx + 1); };
  const E = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const picList = () => [...(D.pokja || []).map((p) => String(p.nama || '').replace(/^(bapak|ibu)\s+/i, '').split(/\s+/)[0]).filter(Boolean), 'Kosong'];
  const perihalOf = (tpl) => TPL2PER[tpl] || (TPL[tpl] || {}).n || '';
  const bulanOf = (t) => (/^\d{4}-(\d\d)/.exec(t || '') || [0, 0])[1] * 1 || new Date().getMonth() + 1;
  const fmt = (r) => `${r.no}/${S().klas}/${S().unit}/${bulanOf(r.tgl)}/${r.y}`;
  const tpl = (t) => TPL[t] && !TPL[t].nonum;

  async function regLoad(y, force) {
    const c = REG[y];
    if (c && !force && Date.now() - c.t < 15000) return c.rows;
    const r = await api('nomor?y=' + y);
    REG[y] = { rows: r.rows, t: Date.now() };
    return r.rows;
  }
  // Masukkan surat lama di aplikasi yang belum tercatat di register (sekali, tanpa menimpa nomor orang lain).
  async function backfill(y) {
    const have = new Set((REG[y]?.rows || []).map((r) => r.no)); let n = 0;
    for (const s of D.surat.filter((s) => String(s.tgl || '').slice(0, 4) === String(y) && tpl(s.tpl) && +s.no && !have.has(+s.no))) {
      try { await api('nomor', 'POST', { y, no: +s.no, tgl: s.tgl, pic: '', perihal: perihalOf(s.tpl), paket: (D.paket.find((p) => p.id === s.pid) || {}).nama || '', tpl: s.tpl, lid: s.id }); have.add(+s.no); n++; } catch { /* sudah dipakai orang lain */ }
    }
    return n;
  }
  // Surat yang berganti nomor melepas nomor lamanya (jadi kosong lagi) agar tidak ada nomor menggantung.
  async function release(y, lid, keep) {
    for (const r of (REG[y]?.rows || []).filter((r) => r.lid === lid && r.no !== keep)) {
      try {
        if (MADE.has(y + ':' + r.no)) { MADE.delete(y + ':' + r.no); await api('nomor?y=' + y + '&no=' + r.no + '&own=1', 'DELETE'); }
        else await api('nomor', 'PUT', { y, no: r.no, lid: '', perihal: '', paket: '', tpl: '' });
      } catch { /* abaikan */ }
    }
  }
  const info = (l) => ({ tgl: l.tgl, perihal: perihalOf(l.tpl), paket: (D.paket.find((p) => p.id === l.pid) || {}).nama || '', tpl: l.tpl, lid: l.id });


  /* ---------- pemilih paket: nama lengkap + keterangan pembeda (satker, lokasi, tahun, jumlah surat) ---------- */
  const fit = (t) => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 120) + 'px'; };
  const pkMeta = (p) => [p.satker, p.lokasi, p.tahun ? 'TA ' + p.tahun : '', typeof pktCount === 'function' ? pktCount(p.id) + ' surat' : ''].filter(Boolean).join(' · ');
  const pkList = (q) => {
    const w = String(q || '').toLowerCase().split(/\s+/).filter(Boolean), last = (p) => (typeof pktLast === 'function' ? pktLast(p.id) : 0);
    return D.paket.slice().sort((a, b) => last(b) - last(a)).filter((p) => { const h = [p.nama, p.satker, p.lokasi, p.tahun].join(' ').toLowerCase(); return w.every((x) => h.includes(x)); }).slice(0, 60);
  };
  function pkPicker(m) {
    const pop = document.createElement('div'); pop.className = 'rgk-pop'; pop.hidden = true; m.appendChild(pop);
    let ta = null, items = [], hot = -1;
    const draw2 = () => {
      const cur = (ta.value || '').trim();
      pop.innerHTML = (items.length ? items.map((p, i) => `<div class="rgk-it${i === hot ? ' hot' : ''}${p.nama === cur ? ' cur' : ''}" data-i="${i}"><b>${E(p.nama || '(tanpa nama)')}</b><small>${E(pkMeta(p))}</small></div>`).join('') : '<div class=rgk-empty>Tidak ada paket yang cocok — nama yang diketik akan disimpan apa adanya.</div>') + (cur ? '<div class="rgk-it rgk-clr" data-i="-1">✕ Kosongkan paket</div>' : '');
      const r = ta.getBoundingClientRect(), w = Math.min(Math.max(r.width, 460), innerWidth - 24), left = Math.max(12, Math.min(r.left, innerWidth - w - 12));
      const below = innerHeight - r.bottom, h = Math.min(pop.scrollHeight || 320, 340);
      pop.style.cssText = `left:${left}px;width:${w}px;${below >= Math.min(h, 220) ? `top:${r.bottom + 4}px;max-height:${Math.max(160, below - 16)}px` : `bottom:${innerHeight - r.top + 4}px;max-height:${Math.max(160, r.top - 16)}px`}`;
    };
    const open2 = (t) => { ta = t; items = pkList(''); hot = -1; pop.hidden = false; draw2(); const c = pop.querySelector('.cur'); if (c) c.scrollIntoView({ block: 'nearest' }); };
    const close2 = () => { pop.hidden = true; ta = null; };
    const choose = (i) => {
      if (!ta) return; const t = ta; t.value = i < 0 ? '' : items[i].nama || ''; fit(t); close2();
      t.dispatchEvent(new Event('change', { bubbles: true }));
    };
    m.addEventListener('focusin', (e) => { if (e.target.matches('textarea[data-f=paket]')) open2(e.target); });
    m.addEventListener('click', (e) => { if (e.target.matches('textarea[data-f=paket]') && pop.hidden) open2(e.target); }); // kolom yang masih fokus: klik membuka daftar lagi
    m.addEventListener('focusout', (e) => { if (e.target.matches('textarea[data-f=paket]')) setTimeout(() => { if (ta === e.target && document.activeElement !== e.target) close2(); }, 120); });
    m.addEventListener('input', (e) => { if (!e.target.matches('textarea[data-f=paket]')) return; ta = e.target; fit(ta); items = pkList(ta.value); hot = items.length ? 0 : -1; pop.hidden = false; draw2(); });
    m.addEventListener('keydown', (e) => {
      if (!e.target.matches('textarea[data-f=paket]')) return;
      if (e.key === 'Enter') { e.preventDefault(); if (!pop.hidden && hot >= 0 && items[hot]) choose(hot); else e.target.blur(); }
      else if (e.key === 'Escape') { if (!pop.hidden) { e.stopPropagation(); close2(); } }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (pop.hidden) { open2(e.target); return; } hot = Math.max(0, Math.min(items.length - 1, hot + (e.key === 'ArrowDown' ? 1 : -1))); draw2(); const h = pop.querySelector('.hot'); if (h) h.scrollIntoView({ block: 'nearest' }); }
    });
    pop.addEventListener('mousedown', (e) => { e.preventDefault(); const it = e.target.closest('.rgk-it'); if (it) choose(+it.dataset.i); });
  }

  /* ---------- modal ---------- */
  async function open(forLetter) {
    let y = Number(String(forLetter?.tgl || today()).slice(0, 4));
    const m = modal(`<div class=rg><h2>Register nomor surat ${y}</h2><p class=rgs id=rgi>Memuat…</p><div class=rgb id=rgb></div><div id=rgt></div></div>`);
    m.querySelector('.mbox').classList.add('rg'); pkPicker(m);
    let fPic = '', fQ = '', rows = [];
    const draw = () => {
      const mx = Math.max(0, ...rows.map((r) => r.no)), byNo = new Map(rows.map((r) => [r.no, r]));
      const show = rows.slice().sort((a, b) => a.no - b.no);
      const ok = (r) => (!fPic || (r.pic || 'Kosong') === fPic) && (!fQ || [r.perihal, r.paket, r.by, r.no].join(' ').toLowerCase().includes(fQ));
      const fr = rows.filter(isFree).map((r) => r.no).sort((a, b) => a - b), used = rows.length - fr.length;
      $('#rgi', m).innerHTML = `${used} nomor terpakai · <b>${fr.length} nomor siap pakai</b>${fr.length ? ' (' + E(toRanges(fr)) + ')' : ''} · berikutnya <b>${fr.length ? fr[0] : mx + 1}</b>. Nomor dipesan di server sehingga tidak bisa ganda.`;
      const pics = picList();
      $('#rgt', m).innerHTML = `<table class=rgt><tr><th>TANGGAL</th><th>PIC</th><th>NOMOR</th><th>PERIHAL</th><th>PAKET</th><th></th></tr>${show.filter(ok).reverse().map((r) => {
        const mine = forLetter && r.lid === forLetter.id, used = r.lid || r.perihal, kos = !used && !r.paket;
        return `<tr class="${mine ? 'mine' : kos ? 'kos' : ''}" data-no=${r.no}><td><input type=date data-f=tgl value="${E(r.tgl)}"></td><td><select data-f=pic>${['', ...pics].map((p) => `<option ${p === (r.pic || '') ? 'selected' : ''}>${E(p)}</option>`).join('')}${r.pic && !pics.includes(r.pic) ? `<option selected>${E(r.pic)}</option>` : ''}</select></td><td class=no>${r.no}${r.by ? `<small class=by>${E(r.by)}</small>` : ''}</td><td><select data-f=perihal><option value=""></option>${PERIHAL.map((p) => `<option ${p === r.perihal ? 'selected' : ''}>${E(p)}</option>`).join('')}${r.perihal && !PERIHAL.includes(r.perihal) ? `<option selected>${E(r.perihal)}</option>` : ''}</select></td><td class=rgk-td><textarea data-f=paket rows=2 spellcheck=false autocomplete=off placeholder="Pilih atau ketik nama paket">${E(r.paket)}</textarea></td><td class=bt>${forLetter && (!r.lid || mine) ? `<a class=pk data-take=${r.no}>${mine ? 'Dipakai' : 'Pakai'}</a>` : ''}${kos && U.admin ? `<a data-del=${r.no} title="Hapus nomor ini dari register">✕</a>` : ''}</td></tr>`;
      }).join('')}</table>`;
      $('#rgt', m).querySelectorAll('textarea[data-f=paket]').forEach(fit);
    };
    $('#rgb', m).innerHTML = `${U.admin ? `<label class=ck2 title="Tanggal surat untuk nomor yang ditambahkan (bisa tanggal yang sudah lewat)">Tanggal <input type=date id=rgd value="${today()}" style="width:auto;margin:0"></label><input id=rgr placeholder="Rentang, mis. 4890-4898" style="min-width:170px"><select id=rgpic title="Untuk siapa rentang ini (opsional)"><option value="">PIC: siapa saja</option>${picList().filter((p) => p !== 'Kosong').map((p) => `<option>${E(p)}</option>`).join('')}</select><button class="btn p" id=rga>+ Tambah rentang</button><button class=btn id=rgx title="Hapus nomor kosong pada rentang yang diketik (yang sudah terpakai tidak dihapus)" style="color:#b42318">− Hapus rentang</button>` : ''}${forLetter || U.admin ? `<button class=btn id=rgn>${forLetter ? 'Pakai nomor berikutnya' : '+ 1 nomor berikutnya'}</button>` : ''}${U.admin ? `<button class=btn id=rgz title="Hapus semua nomor yang belum terpakai, sisakan yang sudah terpakai">↺ Reset (sisakan yang terpakai)</button>` : '<span class=rgs>Rentang nomor ditambahkan oleh admin; pilih nomor siap pakai di tabel (tombol Pakai).</span>'}<select id=rgy title="Tahun register">${[0, 1, 2, 3].map((k) => new Date().getFullYear() + 1 - k).map((v) => `<option ${v === y ? 'selected' : ''}>${v}</option>`).join('')}${[new Date().getFullYear() + 1, new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2].includes(y) ? '' : `<option selected>${y}</option>`}</select><select id=rgp><option value="">Semua PIC</option>${picList().map((p) => `<option>${E(p)}</option>`).join('')}</select><input id=rgq placeholder="Cari perihal / paket…"><button class=btn id=rgx>⇩ Excel</button>`;
    const refresh = async (force) => { try { rows = await regLoad(y, force); draw(); } catch (e) { $('#rgi', m).textContent = 'Gagal memuat register: ' + e.message; } };
    try { rows = await regLoad(y, true); const n = await backfill(y); if (n) rows = await regLoad(y, true); draw(); } catch (e) { $('#rgi', m).textContent = 'Gagal memuat register: ' + e.message; return; }
    const pic0 = () => { const f = (U.name || '').split(/\s+/)[0]; return picList().find((p) => f && p.toLowerCase() === f.toLowerCase()) || ''; };
    const take = async (no) => {
      try {
        const body = { y, no, pic: pic0(), ...info(forLetter) };
        const cur = (REG[y]?.rows || []).find((r) => r.no === no);
        if (cur) await api('nomor', 'PUT', { y, no, ...body, pic: body.pic || cur.pic, claim: 1 }); else { await api('nomor', 'POST', body); MADE.add(y + ':' + no); }
        await release(y, forLetter.id, no); forLetter.no = no; m.remove(); applyNo(forLetter);
      } catch (e) { toast2 ? toast2(e.message) : alert(e.message); await refresh(true); }
    };
    if ($('#rgn', m)) $('#rgn', m).onclick = async () => {
      try {
        if (forLetter) { const r = await api('nomor', 'POST', { y, pool: 1, pic: pic0(), ...info(forLetter) }); await release(y, forLetter.id, r.row.no); if (!r.pool) MADE.add(y + ':' + r.row.no); forLetter.no = r.row.no; m.remove(); applyNo(forLetter); }
        else { await api('nomor', 'POST', { y, pic: pic0(), tgl: today() }); await refresh(true); }
      } catch (e) { alert(e.message); refresh(true); }
    };
    if (U.admin) $('#rga', m).onclick = async () => {
      const t = $('#rgr', m).value.trim(); if (!t) { $('#rgr', m).focus(); return; }
      try { const dt = $('#rgd', m).value || today(), yy = Number(dt.slice(0, 4)); const r = await api('nomor', 'POST', { y: yy, range: t, pic: $('#rgpic', m).value, tgl: dt }); $('#rgr', m).value = ''; if (yy !== y) { y = yy; $('h2', m).textContent = 'Register nomor surat ' + y; $('#rgy', m).value = y; } toast2 && toast2(`Ditambahkan ${r.added} nomor (${r.from}–${r.to})${r.skipped ? ', ' + r.skipped + ' sudah ada dan dilewati' : ''}`); } catch (e) { alert(e.message); }
      refresh(true);
    };
    if (U.admin) $('#rgx', m).onclick = async () => {
      const t = $('#rgr', m).value.trim(); if (!t) { $('#rgr', m).focus(); alert('Ketik rentang nomor yang akan dihapus, mis. 4890-4898'); return; }
      if (!confirm(`Hapus nomor ${t} dari register ${y}? Nomor yang sudah terpakai surat tidak ikut terhapus.`)) return;
      try { const r = await api('nomor?y=' + y + '&range=' + encodeURIComponent(t), 'DELETE'); $('#rgr', m).value = ''; toast2 && toast2(`${r.removed} nomor dihapus${r.skipped ? `, ${r.skipped} dilewati (sudah terpakai / tidak ada)` : ''}`); } catch (e) { alert(e.message); }
      refresh(true);
    };
    if (U.admin) $('#rgr', m).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#rga', m).click(); } };
    if (U.admin) $('#rgz', m).onclick = async () => {
      const n = rows.filter(isFree).length;
      if (!n) { toast2 ? toast2('Tidak ada nomor kosong yang perlu dihapus') : alert('Tidak ada nomor kosong'); return; }
      if (!confirm(`Reset register ${y}: hapus ${n} nomor yang belum terpakai dan sisakan ${rows.length - n} nomor yang sudah terpakai?`)) return;
      try { const r = await api('nomor?y=' + y + '&free=1', 'DELETE'); toast2 && toast2(`${r.removed} nomor kosong dihapus`); } catch (e) { alert(e.message); }
      refresh(true);
    };
    $('#rgy', m).onchange = async (e) => { y = +e.target.value; $('h2', m).textContent = 'Register nomor surat ' + y; await refresh(true); };
    $('#rgp', m).onchange = (e) => { fPic = e.target.value; draw(); };
    $('#rgq', m).oninput = (e) => { fQ = e.target.value.toLowerCase(); draw(); };
    $('#rgx', m).onclick = () => exportXls(y, rows);
    m.addEventListener('change', async (e) => {
      const f = e.target.dataset.f, tr = e.target.closest('tr[data-no]'); if (!f || !tr) return;
      const no = +tr.dataset.no, v = e.target.value; const r = rows.find((x) => x.no === no); if (r) r[f] = v;
      try { await api('nomor', 'PUT', { y, no, [f]: v }); REG[y].t = Date.now(); const fm = tr.querySelector('.fm'); if (fm && f === 'tgl') fm.firstChild.textContent = fmt(r); } catch (er) { alert(er.message); }
    });
    m.addEventListener('click', async (e) => {
      const t = e.target;
      if (t.dataset.take) take(+t.dataset.take);
      else if (t.dataset.claim) { try { await api('nomor', 'POST', { y, no: +t.dataset.claim, pic: pic0(), tgl: today() }); } catch (er) { alert(er.message); } refresh(true); }
      else if (t.dataset.del && confirm('Hapus nomor ' + t.dataset.del + ' dari register?')) { try { await api('nomor?y=' + y + '&no=' + t.dataset.del, 'DELETE'); } catch (er) { alert(er.message); } refresh(true); }
    });
  }

  function exportXls(y, rows) {
    const mx = Math.max(0, ...rows.map((r) => r.no)), by = new Map(rows.map((r) => [r.no, r]));
    let h = '<table border=1><tr><th>TANGGAL</th><th>PIC</th><th>NOMOR</th><th>PERIHAL</th><th>Paket</th><th>Format</th></tr>';
    for (let n = 1; n <= mx; n++) { const r = by.get(n) || { y, no: n, pic: 'Kosong' }; h += `<tr><td>${E(r.tgl)}</td><td>${E(r.pic || 'Kosong')}</td><td>${n}</td><td>${E(r.perihal)}</td><td>${E(r.paket)}</td><td>${E(fmt(r))}</td></tr>`; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿<html><meta charset=utf-8>' + h + '</table></html>'], { type: 'application/vnd.ms-excel' })); a.download = `Register_Nomor_Surat_${y}.xls`; a.click();
  }

  /* ---------- sambungan ke formulir surat ---------- */
  const _nb = numBox;
  const myPic = () => { const f = ((U && U.name) || '').split(/\s+/)[0]; return picList().find((p) => f && p.toLowerCase() === f.toLowerCase()) || ''; };
  // Isi nomor/tanggal pada formulir yang sedang terbuka tanpa memuat ulang halaman, lalu simpan otomatis
  function applyNo(l) {
    if (view !== 'surat' || !L || !l || l.id !== L.id) { openLetter(l); return; }
    const set = (k, v) => { const i = document.querySelector(`#fm [data-k=${k}]`); if (i) { i.value = v ?? ''; i.dispatchEvent(new Event('input', { bubbles: true })); } };
    set('tgl', l.tgl); set('no', l.no);
    try { saveL(); setSt('Nomor tersimpan otomatis'); } catch { /* abaikan */ }
    const y = Number(yr(L)), s = document.querySelector('[data-rgsel]'); if (s) s.dataset.sig = '';
    regLoad(y, true).then(() => { fillSel(); const n = $('#nmtxt'); if (n) n.innerHTML = numInfo(); }).catch(() => {});
  }
  // Dropdown nomor kosong + tanggalnya; memilih langsung tercatat di register
  function fillSel() {
    const el = document.querySelector('[data-rgsel]'); if (!el || !L) return;
    const y = Number(yr(L)), rows = (REG[y] && REG[y].rows) || [];
    const mine = L.no && rows.find((r) => r.no === +L.no && r.lid === L.id), fr = rows.filter(isFree).sort((a, b) => a.no - b.no);
    const lab = (r) => `${r.no} — ${r.tgl ? tgl(r.tgl) : 'tanpa tanggal'}${r.pic ? ' · ' + r.pic : ''}`;
    const sig = y + '|' + (mine ? mine.no : '') + '|' + fr.map((r) => r.no + r.tgl + r.pic).join(',');
    if (el.dataset.sig === sig) return; el.dataset.sig = sig;
    el.innerHTML = `<option value="">${fr.length ? '— pilih dari ' + fr.length + ' nomor kosong —' : 'Belum ada nomor kosong (admin menambah rentang)'}</option>` + (mine ? `<option value="${mine.no}" selected>✓ ${E(lab(mine))} (dipakai surat ini)</option>` : '') + fr.map((r) => `<option value="${r.no}">${E(lab(r))}</option>`).join('');
  }
  document.addEventListener('change', async (e) => {
    const el = e.target; if (!el.matches || !el.matches('[data-rgsel]') || !L || !el.value) return;
    const no = +el.value, y = Number(yr(L)), row = ((REG[y] || {}).rows || []).find((r) => r.no === no);
    if (!row || row.lid === L.id) return;
    const old = { no: L.no, tgl: L.tgl };
    try {
      if (row.tgl && row.tgl.slice(0, 4) === String(y)) L.tgl = row.tgl; // nomor lama: tanggal surat mengikuti tanggal nomor
      L.no = no;
      await api('nomor', 'PUT', { y, no, ...info(L), pic: myPic(), claim: 1 });
      await release(y, L.id, no); REG[y] = null; applyNo(L); toast2 && toast2(`Nomor ${no} dipakai untuk surat ini · tanggal ${tgl(L.tgl)}. Register sudah diperbarui.`);
    } catch (er) { Object.assign(L, old); alert(er.message); REG[y] = null; await regLoad(y, true).catch(() => {}); fillSel(); const n = $('#nmtxt'); if (n) n.innerHTML = numInfo(); const i = document.querySelector('[data-k=no]'); if (i) i.value = L.no ?? ''; }
  });
  numBox = function () {
    return _nb.apply(this, arguments) + `<div class=fld style="margin-top:6px"><label>Pilih nomor kosong dari register (dengan tanggalnya)</label><select data-rgsel><option value="">Memuat nomor…</option></select></div><div class=qk style="margin-top:6px"><a data-rgo="pick">☰ Pilih dari register nomor</a><a data-rgo="next">＋ Pakai nomor berikutnya</a><a data-rgo="all">Lihat register</a></div>${U.admin ? `<div class=qk style="margin-top:4px"><input type=date id=rgdf value="${L && L.tgl ? L.tgl : today()}" title="Tanggal nomor yang ditambahkan (boleh yang sudah lewat)" style="width:auto;margin:0"><input id=rgrf placeholder="Rentang, mis. 4890-4898" style="flex:1;min-width:140px;margin:0"><a data-rgo="range">+ Tambah</a><a data-rgo="rmrange" style="color:#b42318">− Hapus</a><a data-rgo="reset" title="Hapus nomor yang belum terpakai">↺ Reset</a></div>` : ''}`;
  };
  document.addEventListener('click', async (e) => {
    const a = e.target.closest && e.target.closest('[data-rgo]'); if (!a || !L) return;
    e.preventDefault(); e.stopPropagation();
    if (a.dataset.rgo === 'next') {
      const y = Number(String(L.tgl || today()).slice(0, 4)), f = (U.name || '').split(/\s+/)[0], pic = picList().find((p) => f && p.toLowerCase() === f.toLowerCase()) || '';
      try { const r = await api('nomor', 'POST', { y, pool: 1, pic, ...info(L) }); if (!r.pool) MADE.add(y + ':' + r.row.no); await release(y, L.id, r.row.no); REG[y] = null; L.no = r.row.no; applyNo(L); toast2 && toast2('Nomor ' + r.row.no + ' dipesan untuk surat ini'); } catch (er) { alert(er.message); }
    } else if (a.dataset.rgo === 'range') {
      const inp = document.querySelector('#rgrf'), t = inp && inp.value.trim(); if (!t) { inp && inp.focus(); return; }
      const dt = (document.querySelector('#rgdf') || {}).value || today(), y = Number(dt.slice(0, 4));
      try { const r = await api('nomor', 'POST', { y, range: t, pic: '', tgl: dt }); await regLoad(y, true); await regLoad(Number(yr(L)), true); inp.value = ''; const n = $('#nmtxt'); if (n) n.innerHTML = numInfo(); fillSel(); toast2 && toast2(`Ditambahkan ${r.added} nomor (${r.from}–${r.to})${r.skipped ? ', ' + r.skipped + ' sudah ada' : ''}`); } catch (er) { alert(er.message); }
    } else if (a.dataset.rgo === 'rmrange') {
      const inp = document.querySelector('#rgrf'), t = inp && inp.value.trim(); if (!t) { inp && inp.focus(); return; }
      const y = Number(((document.querySelector('#rgdf') || {}).value || today()).slice(0, 4));
      if (!confirm(`Hapus nomor ${t} dari register ${y}? Nomor yang sudah terpakai tidak ikut terhapus.`)) return;
      try { const r = await api('nomor?y=' + y + '&range=' + encodeURIComponent(t), 'DELETE'); await regLoad(y, true); await regLoad(Number(yr(L)), true); inp.value = ''; const n = $('#nmtxt'); if (n) n.innerHTML = numInfo(); fillSel(); toast2 && toast2(`${r.removed} nomor dihapus${r.skipped ? `, ${r.skipped} dilewati` : ''}`); } catch (er) { alert(er.message); }
    } else if (a.dataset.rgo === 'reset') {
      const y = Number(String(L.tgl || today()).slice(0, 4));
      try { await regLoad(y, true); const n = freeNos(y).length; if (!n) { toast2 && toast2('Tidak ada nomor siap pakai yang perlu dihapus'); return; } if (!confirm(`Reset register ${y}: hapus ${n} nomor yang belum terpakai, sisakan yang sudah terpakai?`)) return; const r = await api('nomor?y=' + y + '&free=1', 'DELETE'); await regLoad(y, true); const el = $('#nmtxt'); if (el) el.innerHTML = numInfo(); toast2 && toast2(r.removed + ' nomor kosong dihapus'); } catch (er) { alert(er.message); }
    } else open(L);
  }, true);

  // Peringatan ganda lintas pengguna dan pemesanan otomatis saat nomor diketik manual
  const _ni = numInfo;
  numInfo = function () {
    let h = _ni.apply(this, arguments); const y = Number(yr(L));
    const c = REG[y];
    if (!c || Date.now() - c.t > 20000) { if (!c || !c.busy) { REG[y] = c || { rows: [], t: 0 }; REG[y].busy = 1; regLoad(y, true).then(() => { REG[y].busy = 0; const n = $('#nmtxt'); if (n) n.innerHTML = numInfo(); }).catch(() => { REG[y].busy = 0; }); } }
    setTimeout(fillSel, 0);
    const fr = freeNos(y); if (fr.length) h += `<br><span class=m>Nomor siap pakai: <b>${E(toRanges(fr))}</b></span>`;
    const o = c && L.no && c.rows.find((r) => r.no === +L.no && r.lid && r.lid !== L.id);
    if (o) h += `<br><span class=err>Nomor ${o.no} sudah dipesan${o.by ? ' oleh ' + E(o.by) : ''}${o.perihal ? ' untuk ' + E(o.perihal) : ''}. Pilih nomor lain dari register.</span>`;
    return h;
  };
  let claimT;
  const _sv = saveL;
  saveL = function () {
    _sv.apply(this, arguments);
    if (!L || !L.no || !tpl(L.tpl)) return;
    const y = Number(yr(L)), no = +L.no, snap = { ...info(L) }, id = L.id;
    clearTimeout(claimT);
    claimT = setTimeout(async () => {
      try {
        const cur = (REG[y]?.rows || []).find((r) => r.no === no);
        if (cur && cur.lid === id) await api('nomor', 'PUT', { y, no, ...snap });
        else if (cur && isFree(cur)) await api('nomor', 'PUT', { y, no, ...snap });
        else { await api('nomor', 'POST', { y, no, ...snap, pic: '' }); MADE.add(y + ':' + no); }
        await release(y, id, no); regLoad(y, true).catch(() => {});
      } catch (e) { if (e.status === 409) { regLoad(y, true).then(() => { const n = $('#nmtxt'); if (n) n.innerHTML = numInfo(); }).catch(() => {}); toast2 && toast2(e.message + '. Ganti nomor surat ini.'); } }
    }, 700);
  };

  // Menu samping: Register nomor
  onAfter('shell', () => { 
    const nav = document.querySelector('aside nav'); if (!nav || nav.querySelector('[data-rgm]')) return;
    const a = document.createElement('a'); a.dataset.rgm = 1; a.innerHTML = '<i>№</i><span class=tx>Register Nomor</span>'; a.onclick = () => open(null);
    const sur = nav.querySelector('[data-v=surat]'); sur ? sur.after(a) : nav.append(a);
  });
  window.regOpen = open;
  // Dipakai menu Sampah: lepas nomor surat yang dihapus (kembali jadi nomor siap pakai) / ambil lagi saat dipulihkan
  window.regFree = async (l) => {
    clearTimeout(claimT); const y = Number(yr(l));
    try { const rows = await regLoad(y, true); for (const r of rows.filter((r) => r.lid === l.id)) { if (MADE.has(y + ':' + r.no)) { MADE.delete(y + ':' + r.no); await api('nomor?y=' + y + '&no=' + r.no + '&own=1', 'DELETE'); } else await api('nomor', 'PUT', { y, no: r.no, lid: '', perihal: '', paket: '', tpl: '' }); } REG[y] = null; } catch { /* abaikan */ }
  };
  window.regTake = async (l) => {
    const y = Number(yr(l)), no = +l.no; if (!no) return true;
    try { const rows = await regLoad(y, true), cur = rows.find((r) => r.no === no);
      if (cur && cur.lid === l.id) return true;
      if (cur && isFree(cur)) await api('nomor', 'PUT', { y, no, ...info(l) }); else if (!cur) await api('nomor', 'POST', { y, no, ...info(l), pic: '' }); else return false;
      REG[y] = null; return true; } catch { return false; }
  };
})();
