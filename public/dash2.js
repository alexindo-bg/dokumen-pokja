/* Ringkasan pemantauan pengadaan di Beranda + pengingat & palet perintah untuk Monitoring.
   Dihitung dari data Monitoring (D.mpk); tidak mengubah data. */
(function () {
  const css = document.createElement('style'); css.textContent = `
.pm{margin:6px 0 20px}.pm h3{margin:0 0 10px;display:flex;align-items:center;gap:8px}.pm h3 small{color:var(--m);font-weight:400;font-size:12px}
.pm .pm_gr{display:grid;grid-template-columns:minmax(220px,300px) 1fr;gap:16px}@media(max-width:900px){.pm .pm_gr{grid-template-columns:1fr}}
.pm .pm_bx{background:var(--card,#fff);border-radius:20px;padding:16px 18px;box-shadow:0 6px 20px #1f2f6a12;color:var(--tx,#1c2333)}
.pm .pm_bx h4{margin:0 0 10px;font-size:13px;color:var(--m)}
.pm .pm_ring{display:flex;gap:14px;align-items:center}.pm .pm_rg{--v:0;width:92px;height:92px;border-radius:50%;background:conic-gradient(#2e9e6b calc(var(--v)*1%),var(--l,#e5eaf5) 0);display:grid;place-items:center;flex:none}.pm .pm_rg b{width:68px;height:68px;border-radius:50%;background:var(--card,#fff);display:grid;place-items:center;font-size:18px}
.pm .pm_kv{display:grid;gap:4px;font-size:13px}.pm .pm_kv span{color:var(--m)}
.pm .pm_sb{display:flex;height:14px;border-radius:8px;overflow:hidden;background:var(--l,#e5eaf5);margin:4px 0 8px}.pm .pm_sb i{display:block;min-width:3px}
.pm .pm_lg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px}.pm .pm_lg span:before{content:"";display:inline-block;width:9px;height:9px;border-radius:3px;background:var(--c);margin-right:5px}
.pm .pm_fk{display:grid;gap:6px;margin-top:6px}.pm .pm_fi{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:12px;background:var(--f,#f3f6fc);cursor:pointer;font-size:13px}.pm .pm_fi:hover{outline:2px solid var(--soft2,#cfdcff)}
.pm .pm_fi b{display:block}.pm .pm_fi small{color:var(--m)}.pm .pm_tg{flex:none;font-size:11px;font-weight:700;padding:3px 8px;border-radius:20px;background:var(--soft,#e6edfd);color:var(--bd,#2f4ea8)}
.pm .pm_tg.r{background:#fde4e4;color:#b3261e}.pm .pm_tg.a{background:#fff1d2;color:#8a5a00}.pm .pm_tg.g{background:#e0f5ea;color:#1d7a50}
.pm .pm_pr{display:grid;grid-template-columns:1fr 90px 44px;gap:10px;align-items:center;padding:6px 2px;font-size:13px;cursor:pointer}.pm .pm_pr:hover b{text-decoration:underline}
.pm .pm_pb{height:8px;border-radius:6px;background:var(--l,#e5eaf5);overflow:hidden}.pm .pm_pb i{display:block;height:100%;background:#2e9e6b}
.pm .pm_ok{color:var(--m);font-size:13px;padding:8px 2px}
tr.flash td{animation:fl 2s}@keyframes fl{0%,60%{background:#fff3b0}100%{background:transparent}}`;
  document.head.append(css);

  const DONE = /selesai|penetapan/i, DEAD = /batal|gagal/i, EVAL = /evaluasi|penetapan|pembuktian|selesai/i;
  const colOf = (s) => (DEAD.test(s) ? '#d64545' : DONE.test(s) ? '#2e9e6b' : /perpanjangan|ulang/i.test(s) ? '#e0a020' : /draft|pengumuman paket/i.test(s) ? '#9aa6bf' : '#4a6fd0');
  const allW = () => (D.mpk || []).flatMap((p) => (p.wil || []).map((r) => ({ p, r })));

  function analyze() {
    const W = allW(), now = new Date(), foc = [], st = {};
    let hps = 0, win = 0, nwin = 0, pcts = [];
    W.forEach(({ p, r }) => { st[r.status] = (st[r.status] || 0) + 1;
      const go = { p, r }, nm = `${r.wil}`, pk = p.nama || 'Paket';
      if (r.selesai && !DONE.test(r.status) && !DEAD.test(r.status) && !EVAL.test(r.status)) { const d = new Date(r.selesai); if (!isNaN(d)) { const h = (d - now) / 36e5;
        if (h < 0) foc.push({ ...go, s: 0, t: 'Lewat', c: 'r', h: nm, d: `${pk} · penawaran selesai ${Math.ceil(-h / 24)} hari lalu, status masih “${r.status}”` });
        else if (h <= 72) foc.push({ ...go, s: 1, t: h < 24 ? 'Hari ini' : 'H-' + Math.ceil(h / 24), c: 'a', h: nm, d: `${pk} · penawaran ditutup ${new Date(r.selesai).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}` }); } }
      if (EVAL.test(r.status) && !DONE.test(r.status) && !(r.pes || []).length) foc.push({ ...go, s: 2, t: 'Data kurang', c: 'a', h: nm, d: `${pk} · status “${r.status}” tetapi peserta belum diisi` });
      if (!DEAD.test(r.status) && !/draft/i.test(r.status) && !dnum(r.hps)) foc.push({ ...go, s: 3, t: 'HPS kosong', c: '', h: nm, d: `${pk} · isi Nilai HPS agar persentase penawaran terhitung` });
      if (dnum(r.hps) > 0) { const o = (r.pes || []).filter((x) => !x.gugur && dnum(x.total) > dnum(r.hps)); if (o.length) foc.push({ ...go, s: 2, t: 'Di atas HPS', c: 'r', h: nm, d: `${pk} · ${o.length} penawaran melebihi HPS (${esc(o[0].nama || '')})` }); }
      if (/penetapan|selesai/i.test(r.status) && dnum(r.hps) > 0) { const w = pWin(r); if (w && dnum(w.total) > 0) { hps += dnum(r.hps); win += dnum(w.total); nwin++; pcts.push(dnum(w.total) / dnum(r.hps) * 100); } }
    });
    foc.sort((a, b) => a.s - b.s);
    return { W, foc, st, hps, win, nwin, avg: pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : 0 };
  }

  const openW = (pid, wid) => { curp = pid; mq = ''; mf = ''; try { msel.clear(); mopen.add(wid); } catch {} view = 'mon'; shell(); setTimeout(() => { const tr = document.querySelector(`tr[data-id="${wid}"]`); if (tr) { tr.scrollIntoView({ block: 'center' }); tr.classList.add('flash'); } }, 80); };

  function html(A) {
    const n = A.W.length, done = A.W.filter(({ r }) => DONE.test(r.status)).length, pct = n ? Math.round(done / n * 100) : 0;
    const segs = Object.entries(A.st).sort((a, b) => b[1] - a[1]);
    const perP = (D.mpk || []).filter((p) => (p.wil || []).length).map((p) => { const t = p.wil.length, d = p.wil.filter((r) => DONE.test(r.status)).length; return { p, t, d, pc: Math.round(d / t * 100) }; });
    const hemat = A.hps - A.win;
    return `<div class=pm><h3>Pemantauan pengadaan <small>dari menu Monitoring · ${n} wilayah di ${(D.mpk || []).length} paket</small></h3>
    <div class=pm_gr><div class=pm_bx><h4>Kemajuan keseluruhan</h4><div class=pm_ring><div class=pm_rg style="--v:${pct}"><b>${pct}%</b></div><div class=pm_kv><div><span>Selesai/ditetapkan</span> <b>${done}</b> dari ${n}</div><div><span>Peserta terdata</span> <b>${A.W.reduce((a, { r }) => a + (r.pes || []).length, 0)}</b></div>${A.nwin ? `<div><span>Rata-rata pemenang</span> <b>${A.avg.toFixed(1).replace('.', ',')}%</b> dari HPS</div>` : ''}</div></div>
      ${A.nwin ? `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--l,#e5eaf5);font-size:13px"><span style="color:var(--m)">Selisih HPS − penawaran pemenang (${A.nwin} wilayah)</span><br><b style="font-size:17px;color:${hemat >= 0 ? '#1d7a50' : '#b3261e'}">Rp ${rpTot(Math.abs(hemat))}</b> ${hemat >= 0 ? 'di bawah HPS' : 'di atas HPS'}</div>` : ''}</div>
    <div class=pm_bx><h4>Sebaran status progress</h4><div class=pm_sb>${segs.map(([s, c]) => `<i title="${esc(s)}: ${c}" style="width:${c / n * 100}%;background:${colOf(s)}"></i>`).join('')}</div><div class=pm_lg>${segs.map(([s, c]) => `<span style="--c:${colOf(s)}">${esc(s)} · ${c}</span>`).join('')}</div>
      <h4 style="margin-top:16px">Perlu perhatian ${A.foc.length ? `(${A.foc.length})` : ''}</h4>${A.foc.length ? `<div class=pm_fk>${A.foc.slice(0, 7).map((f, i) => `<div class=pm_fi data-pmf=${i}><span class="pm_tg ${f.c}">${f.t}</span><span style="flex:1"><b>${esc(f.h)}</b><small>${esc(f.d)}</small></span><span style="color:var(--m)">›</span></div>`).join('')}</div>${A.foc.length > 7 ? `<p class=pm_ok>… dan ${A.foc.length - 7} lainnya (lihat lonceng pengingat)</p>` : ''}` : '<div class=pm_ok>✓ Tidak ada yang mendesak. Semua jadwal aman dan data lengkap.</div>'}</div></div>
    ${perP.length > 1 ? `<div class=pm_bx style="margin-top:16px"><h4>Per paket</h4>${perP.map((x, i) => `<div class=pm_pr data-pmp=${i}><b>${esc(x.p.nama || 'Paket')}</b><div class=pm_pb><i style="width:${x.pc}%"></i></div><span>${x.d}/${x.t}</span></div>`).join('')}</div>` : ''}</div>`;
  }

  const _home = homeView;
  homeView = function () { _home.apply(this, arguments);
    if (!allW().length) return; const A = analyze(), sg = document.querySelector('#main .sg'); if (!sg) return;
    sg.insertAdjacentHTML('afterend', html(A));
    document.querySelectorAll('[data-pmf]').forEach((e) => (e.onclick = () => { const f = A.foc[+e.dataset.pmf]; openW(f.p.id, f.r.id); }));
    const per = (D.mpk || []).filter((p) => (p.wil || []).length); document.querySelectorAll('[data-pmp]').forEach((e) => (e.onclick = () => { curp = per[+e.dataset.pmp].id; mq = mf = ''; view = 'mon'; shell(); })); };

  /* pengingat lonceng */
  const _notes = notes;
  notes = function () { const a = _notes.apply(this, arguments), A = analyze();
    const m = A.foc.filter((f) => f.c === 'r' || f.c === 'a').slice(0, 4).map((f) => ({ k: f.c === 'r' ? 'e' : 'w', i: f.c === 'r' ? '!' : '⏰', t: `${f.t}: ${f.h}`, d: f.d, go: () => openW(f.p.id, f.r.id) }));
    return [...m, ...a].slice(0, 14); };

  /* palet perintah Ctrl+K: lompat ke paket/wilayah Monitoring */
  const _ci = cmdItems;
  cmdItems = function () { const a = _ci.apply(this, arguments);
    (D.mpk || []).forEach((p) => { a.push({ i: '◫', t: 'Monitoring: ' + (p.nama || 'Paket'), h: 'monitoring', f: () => { curp = p.id; mq = mf = ''; view = 'mon'; shell(); } });
      a.push({ i: '⇧', t: 'Impor Excel ke ' + (p.nama || 'paket'), h: 'monitoring', f: () => { curp = p.id; mq = mf = ''; view = 'mon'; shell(); setTimeout(() => document.getElementById('mim') && document.getElementById('mim').click(), 120); } });
      (p.wil || []).forEach((r) => a.push({ i: '◍', t: `${r.wil} — ${r.status || ''}`, h: (p.nama || '') + ' · wilayah', f: () => openW(p.id, r.id) })); });
    return a; };
})();
