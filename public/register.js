/* Register nomor surat bersama: pilih nomor cepat, tanpa nomor ganda antar pengguna.
   Nomor dipesan di server (kunci unik tahun+nomor), jadi dua orang tidak bisa memegang nomor yang sama. */
(function () {
  const PERIHAL = ['Undangan Reviu Dokumen Persiapan', 'BA Reviu', 'BA Perubahan Paket I', 'BA Perubahan Paket II', 'BA Perubahan Paket III', 'BA Perubahan Paket IV', 'BA Perubahan Paket V', 'BA Perubahan Paket VI', 'BA Pembatalan Kompetisi', 'BA Hasil Evaluasi Minikompetisi Gagal', 'BA Hasil Evaluasi', 'Undangan Pembuktian dan Klarifikasi', 'Berita Acara Pembuktian dan Klarifikasi', 'Laporan Hasil Minikompetisi', 'BA Perubahan Paket I (Ulang)', 'BA Perubahan Paket II (Ulang)', 'BA Perubahan Paket III (Ulang)'];
  const TPL2PER = { reviu: PERIHAL[0], bareviu: 'BA Reviu', ubah: 'BA Perubahan Paket I', batal: 'BA Pembatalan Kompetisi', eval: 'BA Hasil Evaluasi', bukti: 'Undangan Pembuktian dan Klarifikasi', bakla: 'Berita Acara Pembuktian dan Klarifikasi', lap: 'Laporan Hasil Minikompetisi', nego: 'BA Hasil Negosiasi Harga' };
  const css = document.createElement('style');
  css.textContent = `.rg{width:min(1060px,100%)!important;max-height:92vh;overflow:auto}.rg h2{margin:0 0 4px}.rgb{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}.rgb input,.rgb select{width:auto;min-width:130px;margin:0}
.rgt{width:100%;border-collapse:collapse;font-size:13px}.rgt th{position:sticky;top:0;background:#eef2fb;text-align:left;padding:6px;font-size:11px;letter-spacing:.04em}.rgt td{border-bottom:1px solid #dfe5f3;padding:3px 4px;vertical-align:middle}.rgt input,.rgt select{width:100%;margin:0;padding:4px 6px;font-size:12.5px;border-radius:6px}
.rgt tr.kos td.no{color:#8a94b0}.rgt tr.mine{background:#eef7ee}.rgt td.no{font-weight:700;text-align:center;width:52px}.rgt .fm{font-size:11.5px;color:#55608a;white-space:nowrap}.rgt .bt{white-space:nowrap}.rgt .bt a{cursor:pointer;margin-right:6px;font-size:12px}
.rgt tr.x td{background:#fff0f0}.rgs{font-size:12px;color:#55608a}.rg .pk{background:#4a6fd0;color:#fff;border-radius:6px;padding:3px 9px;font-size:12px;cursor:pointer;text-decoration:none}`;
  document.head.append(css);

  const REG = {}; // tahun -> {rows, t}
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
      try { await api('nomor', 'POST', { y, no: +s.no, tgl: s.tgl, pic: '', perihal: perihalOf(s.tpl), paket: (D.paket.find((p) => p.id === s.pid) || {}).nama || '', lokasi: (D.paket.find((p) => p.id === s.pid) || {}).lokasi || '', tpl: s.tpl, lid: s.id }); have.add(+s.no); n++; } catch { /* sudah dipakai orang lain */ }
    }
    return n;
  }
  // Surat yang berganti nomor melepas nomor lamanya (jadi kosong lagi) agar tidak ada nomor menggantung.
  async function release(y, lid, keep) {
    for (const r of (REG[y]?.rows || []).filter((r) => r.lid === lid && r.no !== keep)) { try { await api('nomor', 'PUT', { y, no: r.no, lid: '', perihal: '', paket: '', lokasi: '', tpl: '' }); } catch { /* abaikan */ } }
  }
  const info = (l) => ({ tgl: l.tgl, perihal: perihalOf(l.tpl), paket: (D.paket.find((p) => p.id === l.pid) || {}).nama || '', lokasi: (D.paket.find((p) => p.id === l.pid) || {}).lokasi || '', tpl: l.tpl, lid: l.id });

  /* ---------- modal ---------- */
  async function open(forLetter) {
    const y = Number(String(forLetter?.tgl || today()).slice(0, 4));
    const m = modal(`<div class=rg><h2>Register nomor surat ${y}</h2><p class=rgs id=rgi>Memuat…</p><div class=rgb id=rgb></div><div id=rgt></div></div>`);
    m.querySelector('.mbox').classList.add('rg');
    let fPic = '', fQ = '', rows = [];
    const draw = () => {
      const mx = Math.max(0, ...rows.map((r) => r.no)), byNo = new Map(rows.map((r) => [r.no, r]));
      const show = []; for (let n = 1; n <= mx; n++) show.push(byNo.get(n) || { y, no: n, gap: 1 });
      const ok = (r) => (!fPic || (r.pic || 'Kosong') === fPic) && (!fQ || [r.perihal, r.paket, r.lokasi, r.by, r.no].join(' ').toLowerCase().includes(fQ));
      const free = rows.filter((r) => !r.lid && !r.perihal && !r.paket).length + show.filter((r) => r.gap).length;
      $('#rgi', m).textContent = `${rows.length} nomor tercatat · terakhir ${mx || '—'} · berikutnya ${mx + 1}${free ? ' · ' + free + ' nomor kosong' : ''}. Nomor dipesan di server sehingga tidak bisa ganda.`;
      const pics = picList();
      $('#rgt', m).innerHTML = `<table class=rgt><tr><th>TANGGAL</th><th>PIC</th><th>NOMOR</th><th>PERIHAL</th><th>PAKET</th><th>LOKASI</th><th>FORMAT</th><th></th></tr>${show.filter(ok).reverse().map((r) => {
        if (r.gap) return `<tr class=kos><td colspan=2></td><td class=no>${r.no}</td><td colspan=4 class=rgs>Kosong — nomor terlewati</td><td class=bt>${forLetter ? `<a class=pk data-take=${r.no}>Pakai</a>` : ''}<a data-claim=${r.no}>Pesan</a></td></tr>`;
        const mine = forLetter && r.lid === forLetter.id, used = r.lid || r.perihal, kos = !used && !r.paket;
        return `<tr class="${mine ? 'mine' : kos ? 'kos' : ''}" data-no=${r.no}><td><input type=date data-f=tgl value="${E(r.tgl)}"></td><td><select data-f=pic>${['', ...pics].map((p) => `<option ${p === (r.pic || '') ? 'selected' : ''}>${E(p)}</option>`).join('')}${r.pic && !pics.includes(r.pic) ? `<option selected>${E(r.pic)}</option>` : ''}</select></td><td class=no>${r.no}</td><td><select data-f=perihal><option value=""></option>${PERIHAL.map((p) => `<option ${p === r.perihal ? 'selected' : ''}>${E(p)}</option>`).join('')}${r.perihal && !PERIHAL.includes(r.perihal) ? `<option selected>${E(r.perihal)}</option>` : ''}</select></td><td><input data-f=paket list=rgpk value="${E(r.paket)}"></td><td><input data-f=lokasi value="${E(r.lokasi)}"></td><td class=fm>${E(fmt(r))}${r.by ? `<br>${E(r.by)}` : ''}</td><td class=bt>${forLetter && (!r.lid || mine) ? `<a class=pk data-take=${r.no}>${mine ? 'Dipakai' : 'Pakai'}</a>` : ''}${kos ? `<a data-del=${r.no} title="Hapus dari register">✕</a>` : ''}</td></tr>`;
      }).join('')}</table><datalist id=rgpk>${D.paket.map((p) => `<option value="${E(p.nama)}">`).join('')}</datalist>`;
    };
    $('#rgb', m).innerHTML = `<button class="btn p" id=rgn>+ Ambil nomor berikutnya</button><button class=btn id=rg5>+ Siapkan 5 nomor</button><select id=rgp><option value="">Semua PIC</option>${picList().map((p) => `<option>${E(p)}</option>`).join('')}</select><input id=rgq placeholder="Cari perihal / paket / lokasi…"><button class=btn id=rgx>⇩ Excel</button>`;
    const refresh = async (force) => { try { rows = await regLoad(y, force); draw(); } catch (e) { $('#rgi', m).textContent = 'Gagal memuat register: ' + e.message; } };
    try { rows = await regLoad(y, true); const n = await backfill(y); if (n) rows = await regLoad(y, true); draw(); } catch (e) { $('#rgi', m).textContent = 'Gagal memuat register: ' + e.message; return; }
    const pic0 = () => { const f = (U.name || '').split(/\s+/)[0]; return picList().find((p) => f && p.toLowerCase() === f.toLowerCase()) || ''; };
    const take = async (no) => {
      try {
        const body = { y, no, pic: pic0(), ...info(forLetter) };
        const cur = (REG[y]?.rows || []).find((r) => r.no === no);
        if (cur) await api('nomor', 'PUT', { y, no, ...body, pic: cur.pic || body.pic }); else await api('nomor', 'POST', body);
        await release(y, forLetter.id, no); forLetter.no = no; m.remove(); openLetter(forLetter);
      } catch (e) { toast2 ? toast2(e.message) : alert(e.message); await refresh(true); }
    };
    $('#rgn', m).onclick = async () => {
      try {
        if (forLetter) { const r = await api('nomor', 'POST', { y, pic: pic0(), ...info(forLetter) }); await release(y, forLetter.id, r.row.no); forLetter.no = r.row.no; m.remove(); openLetter(forLetter); }
        else { await api('nomor', 'POST', { y, pic: pic0(), tgl: today() }); await refresh(true); }
      } catch (e) { alert(e.message); refresh(true); }
    };
    $('#rg5', m).onclick = async () => { try { for (let i = 0; i < 5; i++) await api('nomor', 'POST', { y, pic: pic0(), tgl: today() }); } catch (e) { alert(e.message); } refresh(true); };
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
    let h = '<table border=1><tr><th>TANGGAL</th><th>PIC</th><th>NOMOR</th><th>PERIHAL</th><th>Paket</th><th>LOKASI</th><th>Format</th></tr>';
    for (let n = 1; n <= mx; n++) { const r = by.get(n) || { y, no: n, pic: 'Kosong' }; h += `<tr><td>${E(r.tgl)}</td><td>${E(r.pic || 'Kosong')}</td><td>${n}</td><td>${E(r.perihal)}</td><td>${E(r.paket)}</td><td>${E(r.lokasi)}</td><td>${E(fmt(r))}</td></tr>`; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿<html><meta charset=utf-8>' + h + '</table></html>'], { type: 'application/vnd.ms-excel' })); a.download = `Register_Nomor_Surat_${y}.xls`; a.click();
  }

  /* ---------- sambungan ke formulir surat ---------- */
  const _nb = numBox;
  numBox = function () {
    return _nb.apply(this, arguments) + `<div class=qk style="margin-top:6px"><a data-rgo="pick">☰ Pilih dari register nomor</a><a data-rgo="next">＋ Ambil nomor berikutnya</a><a data-rgo="all">Lihat register</a></div>`;
  };
  document.addEventListener('click', async (e) => {
    const a = e.target.closest && e.target.closest('[data-rgo]'); if (!a || !L) return;
    e.preventDefault(); e.stopPropagation();
    if (a.dataset.rgo === 'next') {
      const y = Number(String(L.tgl || today()).slice(0, 4)), f = (U.name || '').split(/\s+/)[0], pic = picList().find((p) => f && p.toLowerCase() === f.toLowerCase()) || '';
      try { const r = await api('nomor', 'POST', { y, pic, ...info(L) }); await release(y, L.id, r.row.no); REG[y] = null; L.no = r.row.no; openLetter(L); toast2 && toast2('Nomor ' + r.row.no + ' dipesan untuk surat ini'); } catch (er) { alert(er.message); }
    } else open(L);
  }, true);

  // Peringatan ganda lintas pengguna dan pemesanan otomatis saat nomor diketik manual
  const _ni = numInfo;
  numInfo = function () {
    let h = _ni.apply(this, arguments); const y = Number(yr(L));
    const c = REG[y];
    if (!c || Date.now() - c.t > 20000) { if (!c || !c.busy) { REG[y] = c || { rows: [], t: 0 }; REG[y].busy = 1; regLoad(y, true).then(() => { REG[y].busy = 0; const n = $('#nmtxt'); if (n) n.innerHTML = numInfo(); }).catch(() => { REG[y].busy = 0; }); } }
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
        else await api('nomor', 'POST', { y, no, ...snap, pic: '' });
        await release(y, id, no); regLoad(y, true).catch(() => {});
      } catch (e) { if (e.status === 409) { regLoad(y, true).then(() => { const n = $('#nmtxt'); if (n) n.innerHTML = numInfo(); }).catch(() => {}); toast2 && toast2(e.message + '. Ganti nomor surat ini.'); } }
    }, 700);
  };

  // Menu samping: Register nomor
  const _sh = shell;
  shell = function () {
    _sh.apply(this, arguments);
    const nav = document.querySelector('aside nav'); if (!nav || nav.querySelector('[data-rgm]')) return;
    const a = document.createElement('a'); a.dataset.rgm = 1; a.innerHTML = '<i>№</i><span class=tx>Register Nomor</span>'; a.onclick = () => open(null);
    const sur = nav.querySelector('[data-v=surat]'); sur ? sur.after(a) : nav.append(a);
  };
  window.regOpen = open;
})();
