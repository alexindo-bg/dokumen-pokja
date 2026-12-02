/* Alur per paket: isian surat tersimpan otomatis dan diingat per paket,
   surat lain dalam paket yang sama bisa dibuat langsung dari formulir (tanpa ke Beranda). */
(function () {
  const SKIP = ['id', 'no', 'ts', 'by', 'drv', 'tgl', 'tpl', 'pid', 'items', 'pes', 'win', 'tayang', 'alasanSel', 'alasanTxt', 'ub', '_t'];
  const SHARED = ['kota', 'ttd', 'angs', 'kegiatan', 'jenisMK', 'kepada', 'prov', 'dir', 'sap', 'di', 'kertas', 'scan', 'garis', 'an', 'zoomTempat', 'zoomLink', 'zoomId', 'zoomPass'];
  const filled = (v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length);
  const E = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---- ingatan per paket ---- */
  function remember(l) {
    if (!l || !l.pid || !TPL[l.tpl]) return;
    const m = ((D.pmem ||= {})[l.pid] ||= { shared: {} });
    m.shared ||= {};
    SHARED.forEach((k) => { if (filled(l[k])) m.shared[k] = clone(l[k]); });
    m[l.tpl] = Object.fromEntries(Object.keys(l).filter((k) => !SKIP.includes(k) && l[k] !== undefined && typeof l[k] !== 'function').map((k) => [k, clone(l[k])]));
  }
  function recall(l, onlyEmpty) {
    const m = D.pmem && D.pmem[l.pid]; if (!m) return l;
    const put = (src) => { for (const k in src) { if (SKIP.includes(k)) continue; if (onlyEmpty && filled(l[k])) continue; l[k] = clone(src[k]); } };
    put(m.shared || {}); if (m[l.tpl]) put(m[l.tpl]);
    return l;
  }
  const _nl = newLetter;
  newLetter = function (tpl, from) {
    const l = _nl.apply(this, arguments);
    if (!(from && from.tpl === tpl && from.id)) recall(l, false);
    return norm(l);
  };
  const _fp = fromPaket;
  fromPaket = function () { _fp.apply(this, arguments); recall(L, true); const m = D.pmem && D.pmem[L.pid]; if (m && m.shared && m.shared.angs) L.angs = clone(m.shared.angs); };

  /* ---- simpan otomatis ---- */
  let touched = false, t;
  const flush = () => { clearTimeout(t); if (touched && L && L.tpl && D) { touched = false; saveL(); setSt('Tersimpan otomatis'); } };
  const touch = () => { touched = true; clearTimeout(t); setSt('Menyimpan…'); t = setTimeout(flush, 1500); };
  const _sv = saveL;
  saveL = function () { _sv.apply(this, arguments); touched = false; remember(L); dirty(); };
  ['input', 'change'].forEach((ev) => document.addEventListener(ev, (e) => { if (e.target.closest && e.target.closest('#fm') && !e.target.dataset.pfn) touch(); }, true));
  document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('#fm [data-act],#fm [data-seg],#fm [data-q],#fm [data-ch]'); if (a) touch(); }, true);
  addEventListener('beforeunload', () => { if (touched) { try { saveL(); } catch { /* abaikan */ } } });
  addEventListener('pagehide', flush);
  const _ol = openLetter;
  openLetter = function (l) { if (l !== L) flush(); return _ol.apply(this, arguments); };
  const _sh = shell;
  shell = function () {
    if (view !== 'surat') flush(); else if (L && touched && !$('#fm')) flush();
    _sh.apply(this, arguments);
    document.querySelectorAll('aside [data-pk]').forEach((a) => (a.onclick = () => { flush(); curPk = a.dataset.pk; view = 'pkt'; shell(); }));
  };

  /* ---- surat lain dalam paket, langsung di formulir ---- */
  const short = (s) => (TPL[s.tpl] || {}).n || s.tpl;
  const _ps = paketSec;
  paketSec = function () {
    let h = _ps.apply(this, arguments); if (!L.pid) return h;
    const ls = D.surat.filter((s) => s.pid === L.pid && s.id !== L.id && TPL[s.tpl]).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const box = `<div class=nfo style="margin-top:8px"><b>Surat lain di paket ini</b> <span class=muted>(isian paket ikut terbawa, tidak perlu input ulang)</span>
      ${ls.length ? `<div class=chs style="margin:6px 0">${ls.slice(0, 12).map((s) => `<span class=ch data-pfo="${s.id}" title="Buka surat">${E(short(s))}${s.no ? ' · ' + E(s.no) : ''}</span>`).join('')}</div>` : '<div class=muted style="margin:4px 0">Belum ada surat lain.</div>'}
      <select data-pfn style="margin-top:4px"><option value="">＋ Buat surat lain di paket ini…</option>${KEYS.map((k) => `<option value="${k}">${E(TPL[k].n)}</option>`).join('')}</select></div>`;
    return h.includes('<div class=nfo>') ? h.replace('<div class=nfo>', box + '<div class=nfo>') : h.replace(/<\/section>$/, box + '</section>');
  };
  document.addEventListener('click', (e) => {
    const c = e.target.closest && e.target.closest('[data-pfo]'); if (!c) return;
    e.stopPropagation(); flush(); const s = D.surat.find((x) => x.id === c.dataset.pfo); if (s) openLetter(clone(s));
  }, true);
  document.addEventListener('change', (e) => {
    const s = e.target; if (!s.dataset || s.dataset.pfn === undefined || !s.value) return;
    e.stopPropagation(); flush(); saveL(); openNew(s.value, L.pid);
  }, true);
  window.paketMem = { remember, recall };
})();
