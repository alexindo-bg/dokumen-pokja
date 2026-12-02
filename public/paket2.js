/* Surat terhubung ke paket (v31):
   1) Simpan otomatis: isian surat tersimpan sendiri saat diketik (tanpa menekan Simpan), juga saat ganti surat/paket/menu.
   2) Ingatan per paket: membuka paket = melanjutkan surat terakhir jenis itu di paket tersebut (data tidak hilang);
      surat jenis baru di paket yang sama otomatis memakai penandatangan, cara/Zoom, kertas, dll. dari surat paket itu.
   3) Panel "Surat dalam paket ini": buka surat lain, "Buat … lagi" (BA kedua, ketiga, dst.), atau buat jenis surat lain
      tanpa kembali ke Beranda. */
(function () {
  const css = document.createElement('style');
  css.textContent = `.pkb{background:var(--f);border-radius:12px;padding:8px 10px;margin:8px 0}.pkb h5{margin:0 0 6px;font-size:12px;color:#4a566e}
.pkb .chs{max-height:96px;overflow:auto;margin:4px 0}.pkb .ch{font-size:12px;padding:3px 9px}.pkb .ch small{color:inherit;opacity:.7}
.pkb .bt{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px}.pkb .bt select{flex:1;min-width:150px;margin:0;font-size:12.5px;padding:5px 8px}.pkb .bt .btn{padding:5px 10px;font-size:12.5px}
.pkb .auto{font-size:11px;color:var(--m);margin-top:6px}`;
  document.head.append(css);

  const SEED = ['ttd', 'an', 'ub', 'kertas', 'blnMode', 'scan', 'garis', 'letak', 'cara', 'zid', 'zpass', 'zlink', 'tmp']; // dibawa dari surat mana pun di paket yang sama
  const defined = (v) => v !== undefined && v !== null && v !== '';
  const inPkg = (pid) => D.surat.filter((s) => s.pid === pid).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const isSaved = (l) => D.surat.some((s) => s.id === l.id);

  /* ---------- 1. simpan otomatis ---------- */
  let edId = null, timer = null;
  function mark() {
    if (view !== 'surat' || !L) return;
    edId = L.id; clearTimeout(timer); setSt('Mengetik…'); timer = setTimeout(flush, 1500);
  }
  function flush() {
    clearTimeout(timer);
    if (!edId || !L || L.id !== edId) { edId = null; return; }
    edId = null;
    const n0 = (D.log || []).length, baru = !isSaved(L);
    try { saveL(); } catch (e) { setSt('Gagal menyimpan otomatis: ' + e.message); return; }
    if (!baru && D.log && D.log.length > n0) D.log.pop(); // simpan otomatis tidak memenuhi riwayat aktivitas
  }
  window.flushDraft = flush;
  const onEdit = (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest('#fm')) return;
    if (t.id === 'pk' || t.id === 'tp' || t.dataset.pknew !== undefined || t.dataset.pkmove !== undefined) return;
    mark();
  };
  document.addEventListener('input', onEdit);
  document.addEventListener('change', onEdit);
  document.addEventListener('click', (e) => { const t = e.target.closest && e.target.closest('#fm [data-act],#fm [data-ch],#fm [data-seg],#fm [data-q],#fm [data-rev],#fm [data-paste]'); if (t) setTimeout(mark, 0); });
  document.addEventListener('paste', (e) => { if (e.target.closest && e.target.closest('#fm')) setTimeout(mark, 50); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { flush(); try { persist(); } catch { /* abaikan */ } } });
  addEventListener('pagehide', () => { flush(); try { persist(); } catch { /* abaikan */ } });

  const _ol = openLetter;
  openLetter = function (l) { if (!l || l.id !== (L && L.id)) flush(); return _ol(l); };
  const _sh = shell;
  shell = function () { flush(); return _sh.apply(this, arguments); };

  /* ---------- 2. ingatan per paket ---------- */
  const _nl = newLetter;
  newLetter = function (tpl, from) {
    flush();
    const l = _nl(tpl, from);
    if (from && from.tpl === tpl) return l; // "Buat lagi" sudah menyalin seluruh isian
    seed(l);
    return l;
  };
  function seed(l, onlyEmpty) {
    const src = inPkg(l.pid).filter((s) => s.id !== l.id);
    if (!src.length) return;
    for (const k of SEED) {
      if (onlyEmpty && defined(l[k])) continue;
      const s = src.find((x) => defined(x[k])); if (s) l[k] = clone(s[k]);
    }
    if (!onlyEmpty) { const a = src.find((x) => x.angs && x.angs.length); if (a) l.angs = clone(a.angs); }
  }

  // Buka paket (jenis surat tertentu): lanjutkan surat terakhir di paket itu bila ada, kalau belum ada buat baru dengan ingatan paket.
  function goPackage(pid, tpl) {
    flush();
    const ex = lastOf(pid, tpl);
    openLetter(ex ? clone(ex) : newLetter(tpl, { pid }));
  }
  window.goPackage = goPackage;

  function again() {
    flush();
    const src = clone(L), t = L.tpl;
    const n = newLetter(t, src);
    delete n.drv; delete n.by; delete n.tglKeg; n.o = clone(src.o || {});
    if (['eval', 'batal', 'ubah', 'nego'].includes(t)) n.tayang = guessTayang(n.pid, t);
    if (t === 'ubah') {
      const prev = (src.items || []).filter((x) => x.t === 'tayang' && x.baru).pop();
      n.items = [{ t: 'tayang', semula: prev ? prev.baru : '', baru: '' }];
    }
    if (t === 'eval') n.items = (src.items || [{ nama: '' }]).map((it) => ({ nama: it.nama || '', pes: [], win: '' }));
    openLetter(n);
    toast2 && toast2(`${TPL[t].n} baru dibuat di paket yang sama — isian disalin dari surat sebelumnya`);
  }

  /* ---------- 3. panel surat dalam paket ---------- */
  const _ps = paketSec;
  paketSec = function () {
    const base = _ps();
    const p = paketOf(L); if (!p) return base;
    const ls = inPkg(p.id).slice().sort((a, b) => (a.tgl || '').localeCompare(b.tgl || '') || (a.ts || 0) - (b.ts || 0));
    const chip = (s) => `<span class="ch ${s.id === L.id ? 'on' : ''}" data-pkopen=${s.id} title="${esc(TPL[s.tpl].n)}">${TPL[s.tpl].i} ${esc(TPL[s.tpl].n.replace(/^(BA|Undangan|Laporan|Dokumen)\s+/i, '$1 ').slice(0, 26))}${s.no ? ` <small>No. ${esc(s.no)}</small>` : ''}${['eval', 'batal', 'ubah', 'nego'].includes(s.tpl) && s.tayang ? ` <small>T${esc(s.tayang)}</small>` : ''}</span>`;
    const saved = isSaved(L);
    return base + `<div class=pkb><h5>Surat dalam paket ini (${ls.length})</h5>${ls.length ? `<div class=chs>${ls.map(chip).join('')}</div>` : '<p class=muted style="margin:0">Belum ada surat tersimpan. Isian yang Anda ketik tersimpan otomatis ke paket ini.</p>'}
<div class=bt><button class="btn p" data-pkagain=1 title="Salin isian surat ini menjadi surat baru di paket yang sama">＋ Buat ${esc(TPL[L.tpl].n)} lagi</button>
<select data-pknew><option value="">＋ Buat surat lain di paket ini…</option>${KEYS.map((k) => `<option value=${k}>${esc(TPL[k].n)}${lastOf(p.id, k) ? ' (lanjutkan)' : ''}</option>`).join('')}</select></div>
${saved ? `<div class=bt><select data-pkmove><option value="">Pindahkan surat ini ke paket lain…</option>${D.paket.filter((x) => x.id !== p.id).map((x) => `<option value="${x.id}">${esc(x.nama)}</option>`).join('')}</select></div>` : ''}
<div class=auto>✓ Isian tersimpan otomatis. Membuka paket/jenis surat yang sama melanjutkan data terakhir.</div></div>`;
  };

  const _wire = wire;
  wire = function () {
    _wire.apply(this, arguments);
    const f = $('#fm'); if (!f || f._p2) return; f._p2 = 1;
    const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
    const gate = (e) => {
      const x = e.target; if (!x || !x.tagName) return;
      if (x.id === 'pk') {
        stop(e); if (e.type !== 'change' || !x.value) return;
        if (!isSaved(L) && edId) { L.pid = x.value; seed(L, true); fromPaket(); flush(); rerender(); } // surat baru yang sudah diketik: ikut pindah paket
        else goPackage(x.value, L.tpl);
      } else if (x.id === 'tp') {
        stop(e); if (e.type === 'change') goPackage(L.pid, x.value);
      } else if (x.dataset.pknew !== undefined) {
        stop(e); if (e.type === 'change' && x.value) goPackage(L.pid, x.value);
      } else if (x.dataset.pkmove !== undefined) {
        stop(e); if (e.type === 'change' && x.value) { L.pid = x.value; fromPaket(); saveL(); rerender(); toast2 && toast2('Surat dipindahkan ke paket lain'); }
      }
    };
    f.addEventListener('input', gate, true); f.addEventListener('change', gate, true);
    f.addEventListener('click', (e) => {
      const o = e.target.closest('[data-pkopen]'), a = e.target.closest('[data-pkagain]');
      if (o) { flush(); const s = D.surat.find((x) => x.id === o.dataset.pkopen); if (s && s.id !== L.id) openLetter(clone(s)); }
      else if (a) again();
    });
  };

  /* ---------- 4. Sampah: hapus surat yang tidak diperlukan (bisa dipulihkan) ---------- */
  const _NAVI = NAV.findIndex((x) => x[0] === 'set');
  if (!NAV.some((x) => x[0] === 'sampah')) NAV.splice(_NAVI < 0 ? NAV.length : _NAVI, 0, ['sampah', 'Sampah', '🗑']);
  const stamp = (t) => { const d = new Date(t || Date.now()), z = (n) => String(n).padStart(2, '0'); return `${d.getDate()} ${BL[d.getMonth()]} ${d.getFullYear()} ${z(d.getHours())}.${z(d.getMinutes())}`; };
  const logA = (a, s) => { (D.log ||= []).push({ at: Date.now(), u: U.name, a, tpl: s.tpl, no: s.no || '', pid: s.pid }); if (D.log.length > 300) D.log.splice(0, D.log.length - 300); };
  const dropDraf = (id) => { try { const d = JSON.parse(localStorage.getItem('draf') || 'null'); if (d && d.L && d.L.id === id) localStorage.removeItem('draf'); } catch { /* abaikan */ } };

  async function restore(id) {
    const i = (D.sampah || []).findIndex((x) => x.id === id); if (i < 0) return;
    const s = clone(D.sampah[i]); delete s.dAt; delete s.dBy; D.sampah.splice(i, 1);
    let msg = '';
    if (s.no && window.regTake && !(await regTake(s))) { msg = ` Nomor ${s.no} sudah dipakai surat lain, jadi nomornya dikosongkan.`; delete s.no; }
    D.surat.push(s); logA('memulihkan', s); dirty();
    if (view === 'sampah') sampahView();
    shell(); toast2 && toast2('Surat dipulihkan.' + msg);
  }
  async function trash(id) {
    const s = D.surat.find((x) => x.id === id); if (!s) return;
    if (!confirm(`Pindahkan "${TPL[s.tpl].n}${s.no ? ' No. ' + s.no : ''}" ke Sampah?\n\nNomornya kembali tersedia di register, dan surat bisa dipulihkan dari menu Sampah.`)) return;
    const cur = L && L.id === id;
    if (cur) { edId = null; clearTimeout(timer); }
    D.surat.splice(D.surat.indexOf(s), 1);
    (D.sampah ||= []).push({ ...clone(s), dAt: Date.now(), dBy: U.name });
    logA('menghapus', s); dropDraf(id); dirty();
    if (window.regFree) await regFree(s);
    if (cur) { L = null; curPk = s.pid; view = D.paket.some((p) => p.id === s.pid) ? 'pkt' : 'home'; }
    shell(); toast2 && toast2('Surat dipindahkan ke Sampah', 'Urungkan', () => restore(id));
  }
  function discardDraft() {
    if (!confirm('Buang draf surat ini? Surat belum tersimpan sebagai surat tetap.')) return;
    edId = null; clearTimeout(timer); dropDraf(L.id); const pid = L.pid; L = null; curPk = pid; view = D.paket.some((p) => p.id === pid) ? 'pkt' : 'home'; shell();
  }

  let sq = '';
  window.sampahView = function () {
    const all = D.sampah || [], q = sq.toLowerCase();
    const ls = all.slice().sort((a, b) => (b.dAt || 0) - (a.dAt || 0)).filter((s) => !q || `${(TPL[s.tpl] || {}).n} ${s.no || ''} ${(paketOf(s) || {}).nama || ''} ${s.dBy || ''}`.toLowerCase().includes(q));
    $('#main').innerHTML = `<div class=head><h1>Sampah</h1><input id=sqq placeholder="Cari surat terhapus…" value="${esc(sq)}" style="max-width:260px;margin-left:auto">${U.admin && all.length ? '<button class=btn id=sem style="color:#b42318">Kosongkan sampah</button>' : ''}</div>
    <p class=muted>Surat yang dihapus dipindahkan ke sini dan tidak muncul di riwayat paket. Nomornya kembali tersedia di register. ${U.admin ? 'Hanya admin yang dapat menghapus permanen.' : 'Hapus permanen hanya dapat dilakukan admin.'}</p>
    <table class=ft><tr><th>SURAT</th><th>PAKET</th><th>NOMOR</th><th>TANGGAL SURAT</th><th>DIHAPUS</th><th></th></tr>${ls.map((s) => `<tr><td><i class=fi>${(TPL[s.tpl] || {}).i || ''}</i>${esc((TPL[s.tpl] || {}).n || s.tpl)}</td><td class=m>${esc((paketOf(s) || {}).nama || '')}</td><td class=m>${esc(s.no || '—')}</td><td class=m>${s.tgl ? tgl(s.tgl) : '—'}</td><td class=m>${stamp(s.dAt)}<br>${esc(s.dBy || '')}</td><td class=r><a data-rs=${s.id}>Pulihkan</a>${U.admin ? `<a data-pm=${s.id} style="color:#b42318">Hapus permanen</a>` : ''}</td></tr>`).join('') || `<tr><td colspan=6 class=m>${all.length ? 'Tidak ada yang cocok.' : 'Sampah kosong.'}</td></tr>`}</table>`;
    $('#sqq').oninput = (e) => { sq = e.target.value; const c = e.target.selectionStart; sampahView(); const n = $('#sqq'); n.focus(); n.setSelectionRange(c, c); };
    const em = $('#sem'); if (em) em.onclick = () => { if (confirm(`Hapus permanen ${all.length} surat di Sampah? Ini tidak bisa dibatalkan.`)) { D.sampah = []; dirty(); sampahView(); shell(); } };
    $('#main').onclick = (e) => {
      const r = e.target.closest('[data-rs]'), m = e.target.closest('[data-pm]');
      if (r) restore(r.dataset.rs);
      else if (m && U.admin && confirm('Hapus permanen surat ini? Tidak bisa dibatalkan.')) { D.sampah = D.sampah.filter((x) => x.id !== m.dataset.pm); dirty(); sampahView(); shell(); }
    };
  };

  // tombol Hapus: formulir surat, Beranda, dan riwayat paket
  const trashCurrent = () => (isSaved(L) ? trash(L.id) : discardDraft());
  // bagian "Lainnya" tetap terbuka saat isian diubah (form dirender ulang)
  const OPEN = new Set(), dKey = (d) => ((d.querySelector('summary') || {}).textContent || '').trim().slice(0, 40);
  document.addEventListener('toggle', (e) => { const d = e.target; if (d && d.tagName === 'DETAILS' && d.closest && d.closest('#fm')) { if (d.open) OPEN.add(dKey(d)); else OPEN.delete(dKey(d)); } }, true);

  const pageSet = () => `<section class=sec id=pgset><label>Penyesuaian halaman</label><div class=g2>
<div class=fld><label>Kalimat penutup (“Demikian …”)</label><select data-k=penPos><option value="" ${!L.penPos ? 'selected' : ''}>Otomatis: ikut tanda tangan ke halaman 2</option><option value=tetap ${L.penPos === 'tetap' ? 'selected' : ''}>Tetap di halaman sebelumnya</option><option value=baru ${L.penPos === 'baru' ? 'selected' : ''}>Selalu pindah ke halaman baru bersama tanda tangan</option></select></div>
<div class=fld><label>Ukuran isi</label><select data-k=fit><option value="" ${!L.fit ? 'selected' : ''}>Normal (mengalir ke halaman berikutnya)</option><option value=1 ${L.fit ? 'selected' : ''}>Muat 1 halaman (diperkecil otomatis)</option></select></div></div>
<p class=muted id=fitnote style="margin:4px 0 0;font-size:11.5px">${L.fit ? 'Seluruh isi diperkecil agar muat 1 halaman; teks dan susunan tidak diubah.' : 'Penutup yang terpisah dari tanda tangan otomatis dipindah ke halaman yang sama dengan tanda tangan.'} Berlaku untuk pratinjau dan PDF.</p></section>`;

  const _form = form;
  form = function () {
    _form.apply(this, arguments);
    document.querySelectorAll('#fm details.more').forEach((d) => { if (OPEN.has(dKey(d))) d.open = true; });
    const bar = document.querySelector('#fm .bar'); if (!bar) return;
    if (!document.getElementById('pgset')) bar.insertAdjacentHTML('beforebegin', pageSet());
    if (!bar.querySelector('#trb')) { const b = document.createElement('button'); b.className = 'btn'; b.id = 'trb'; b.style.cssText = 'color:#b42318;margin-left:auto'; b.innerHTML = (window.I3 ? I3('trash') : '🗑') + ' Hapus'; b.title = 'Pindahkan surat ini ke Sampah'; b.onclick = trashCurrent; bar.append(b); }
  };
  const _prev = prev;
  prev = function () {
    _prev.apply(this, arguments);
    const c = document.getElementById('pgc'); if (c && L && L.fit && window.FIT_SCALE < 1) c.textContent += ` · diperkecil ${Math.round(window.FIT_SCALE * 100)}%`;
  };
  const addTrash = () => document.querySelectorAll('#main a[data-o]').forEach((a) => {
    const box = a.parentElement; if (!box || box.querySelector('[data-trash]')) return;
    const t = document.createElement('a'); t.dataset.trash = a.dataset.o; t.textContent = 'Hapus'; t.style.cssText = 'margin-left:14px;color:#b42318;font-weight:700;font-size:12px'; box.append(t);
  });
  const _hl = homeList; homeList = function () { _hl.apply(this, arguments); addTrash(); };
  const _pd = pktDetail; pktDetail = function () { _pd.apply(this, arguments); addTrash(); };
  document.addEventListener('click', (e) => { const t = e.target.closest && e.target.closest('[data-trash]'); if (t) { e.preventDefault(); e.stopPropagation(); trash(t.dataset.trash); } }, true);

  // jumlah isi Sampah di menu samping
  const _sh2 = shell;
  shell = function () {
    _sh2.apply(this, arguments);
    const n = (D.sampah || []).length, a = document.querySelector('aside [data-v=sampah] .tx'); if (a && n) a.textContent = `Sampah (${n})`;
  };

  /* ---------- 5. Paket terhubung ke Monitoring ---------- */
  // Paket baru (dari Pengaturan, Buat Surat, Paket & Riwayat, atau salinan) otomatis dibuatkan paket di Monitoring dan ditautkan lewat p.mid.
  // Nama paket disinkronkan: ubah di salah satu, yang lain mengikuti. Menghapus salah satu tidak menghapus yang lain.
  let known = null, snapP = new Map(), snapM = new Map();
  const mOf = (p) => (p && p.mid && (D.mpk || []).find((m) => m.id === p.mid)) || null;
  function monSync() {
    if (!D || !D.paket) return;
    D.mpk ||= []; let made = 0, first = null;
    if (!known) { // pertama kali: kenali paket lama; tautkan otomatis bila namanya sama persis dengan paket Monitoring
      known = new Set(D.paket.map((p) => p.id));
      const norm = (t) => String(t || '').trim().toLowerCase();
      for (const p of D.paket) if (!mOf(p)) { const m = D.mpk.find((m) => norm(m.nama) === norm(p.nama) && !D.paket.some((x) => x.mid === m.id)); if (m) p.mid = m.id; }
    } else {
      for (const p of D.paket) {
        if (known.has(p.id)) continue; known.add(p.id);
        const dipakai = p.mid && D.paket.some((x) => x !== p && x.mid === p.mid);
        if (!mOf(p) || dipakai) { const m = { id: uid(), nama: p.nama || 'Paket baru', jenis: '', wil: [] }; D.mpk.push(m); p.mid = m.id; made++; first = first || m; }
      }
    }
    for (const p of D.paket) { // sinkron nama
      const m = mOf(p); if (!m) continue;
      const op = snapP.get(p.id), om = snapM.get(m.id);
      if (op !== undefined && p.nama !== op && p.nama && m.nama !== p.nama) m.nama = p.nama;
      else if (om !== undefined && m.nama !== om && m.nama && p.nama !== m.nama) p.nama = m.nama;
    }
    snapP = new Map(D.paket.map((p) => [p.id, p.nama])); snapM = new Map(D.mpk.map((m) => [m.id, m.nama]));
    if (made && window.toast2) toast2(made > 1 ? `${made} paket juga ditambahkan ke Monitoring` : `Paket "${first.nama}" juga ditambahkan ke Monitoring`, 'Buka', () => { curp = first.id; mq = mf = ''; view = 'mon'; shell(); });
  }
  const _d5 = dirty;
  dirty = function () { try { monSync(); } catch { /* abaikan */ } return _d5.apply(this, arguments); };
  const _ld = load;
  load = async function () { const r = await _ld.apply(this, arguments); known = null; try { monSync(); } catch { /* abaikan */ } return r; };

  const monLine = (p) => { const m = mOf(p); return m ? `<span class=muted>Monitoring: ✓ terhubung (${esc(m.nama)}, ${(m.wil || []).length} wilayah) · <a data-gomon=${m.id}>Buka di Monitoring</a></span>` : `<span class=muted>Monitoring: belum ada · <a data-mkmon=${p.id}>＋ Tambahkan ke Monitoring</a></span>`; };
  const _ps5 = paketSec;
  paketSec = function () { const h = _ps5(); const p = paketOf(L); return p ? h.replace(/<div class=auto>/, `<div class=auto>${monLine(p)}<br>`) : h; };
  const _pd5 = pktDetail;
  pktDetail = function () { _pd5.apply(this, arguments); const p = D.paket.find((x) => x.id === curPk), h = document.querySelector('#main .head'); if (p && h && !document.getElementById('monl')) h.insertAdjacentHTML('afterend', `<div id=monl style="margin:-4px 0 10px;font-size:12.5px">${monLine(p)}</div>`); };
  document.addEventListener('click', (e) => {
    const g = e.target.closest && e.target.closest('[data-gomon]'), k = e.target.closest && e.target.closest('[data-mkmon]');
    if (g) { e.preventDefault(); flush(); curp = g.dataset.gomon; mq = mf = ''; mtab = 'tbl'; view = 'mon'; shell(); }
    else if (k) {
      e.preventDefault(); const p = D.paket.find((x) => x.id === k.dataset.mkmon); if (!p) return;
      const m = { id: uid(), nama: p.nama || 'Paket baru', jenis: '', wil: [] }; D.mpk.push(m); p.mid = m.id; dirty();
      if (view === 'surat') rerender(); else shell(); toast2 && toast2('Paket ditambahkan ke Monitoring', 'Buka', () => { curp = m.id; mq = mf = ''; view = 'mon'; shell(); });
    }
  });
})();
