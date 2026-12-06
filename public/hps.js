/* HPS Produk · Jumlah · Satuan pada paket, sinkron dua arah dengan baris Monitoring (qty, sat, hps).
   Model paket: hpsProduk (harga per satuan) × qty = hps (total). Baris Monitoring menyimpan total di `hps`. */
const satList = () => [...new Set([...SATU, ...D.paket.map((p) => p.sat), ...(D.mpk || []).flatMap((m) => (m.wil || []).map((r) => r.sat))].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
const hpsOpts = (cur) => `<option value="">Pilih Satuan</option>${satList().concat(cur && !satList().includes(cur) ? [cur] : []).map((x) => `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('')}<option value="__baru">+ Satuan lain…</option>`;
const hpsHarga = (p) => (p.hpsProduk != null && p.hpsProduk !== '' ? dnum(p.hpsProduk) : dnum(p.hps) / (dnum(p.qty) || 1)); // paket lama: turunkan dari total

const hpsBox = (p) => {
  const h = hpsHarga(p), q = p.qty != null && p.qty !== '' ? dnum(p.qty) : 1;
  return `<div class=hpsb data-hb="${p.id}"><div class=hb3>
    <div><label>HPS Produk</label><div class=rpi><span>Rp</span><input data-hp=hpsProduk inputmode=numeric placeholder="Masukkan harga" value="${h ? esc(idn(h)) : ''}"></div></div>
    <div><label>Jumlah</label><div class=stpb><button type=button data-hs=-1 aria-label="Kurangi">−</button><input data-hp=qty inputmode=decimal value="${esc(idn(q))}"><button type=button data-hs=1 aria-label="Tambah">+</button></div></div>
    <div><label>Satuan</label><select data-hp=sat>${hpsOpts(p.sat || '')}</select></div></div>
    <small class=muted>Harga di atas adalah harga per produk</small>
    <div class=hpt>Total HPS Produk <b>Rp ${rpTot(p.hps || 0)}</b></div></div>`;
};

(() => {
  const fmtN = (n) => (n ? String(n).replace('.', ',') : '');
  const hasLetter = () => typeof view !== 'undefined' && view === 'surat' && typeof L !== 'undefined' && L;
  const afterEdit = (box, p) => {
    box.querySelector('.hpt b').textContent = 'Rp ' + rpTot(p.hps || 0);
    dirty();
    if (hasLetter()) { const w = $('#wn'); if (w) w.innerHTML = warnHtml(); prev(); }
  };
  const read = (box) => { const g = (k) => box.querySelector(`[data-hp=${k}]`); return { price: dnum(g('hpsProduk').value), qty: dnum(g('qty').value), sat: g('sat').value }; };
  const apply = (box) => {
    const p = D.paket.find((x) => x.id === box.dataset.hb); if (!p) return;
    const { price, qty, sat } = read(box);
    p.hpsProduk = price; p.qty = qty; p.hps = Math.round(price * qty * 100) / 100; if (sat !== '__baru') p.sat = sat;
    afterEdit(box, p);
  };
  const onEdit = (e) => {
    const t = e.target, box = t.closest && t.closest('[data-hb]'); if (!box || !t.dataset.hp) return;
    if (t.dataset.hp === 'sat' && t.value === '__baru') {
      const p = D.paket.find((x) => x.id === box.dataset.hb), n = (prompt('Satuan baru (mis. Kg, Ton, Unit)') || '').trim();
      if (n) { p.sat = n; t.innerHTML = hpsOpts(n); t.value = n; apply(box); } else t.value = p.sat || ''; return;
    }
    if (e.type === 'change' && t.dataset.hp === 'hpsProduk') { const v = dnum(t.value); t.value = v ? idn(v) : ''; }
    if (e.type === 'change' && t.dataset.hp === 'qty') { const v = dnum(t.value); t.value = idn(v || 1); }
    apply(box);
  };
  document.addEventListener('input', onEdit); document.addEventListener('change', onEdit);
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-hs]'); if (!b) return; const box = b.closest('[data-hb]'); if (!box) return;
    const q = box.querySelector('[data-hp=qty]'), cur = dnum(q.value) || 0, st = +b.dataset.hs;
    q.value = idn(st < 0 ? (cur > 1 ? cur - 1 : cur) : cur + 1); apply(box);
  });

  /* ---- sinkron paket ↔ baris Monitoring (wilayah) yang tertaut ---- */
  const rowOf = (p) => { const m = p.mid && (D.mpk || []).find((x) => x.id === p.mid); return m && p.wid ? (m.wil || []).find((r) => r.id === p.wid) || null : null; };
  const vP = (p) => [dnum(p.qty), p.sat || '', dnum(p.hps)], vR = (r) => [dnum(r.qty), r.sat || '', dnum(r.hps)];
  const snap = new Map();
  const toRow = (i, p, r) => { if (i === 0) r.qty = fmtN(dnum(p.qty)); else if (i === 1) r.sat = p.sat || ''; else r.hps = fmtN(dnum(p.hps)); };
  const toPaket = (i, p, r) => {
    if (i === 0) p.qty = dnum(r.qty); else if (i === 1) p.sat = r.sat || ''; else p.hps = dnum(r.hps);
    if (i !== 1) p.hpsProduk = dnum(p.qty) > 0 ? Math.round(dnum(p.hps) / dnum(p.qty) * 100) / 100 : dnum(p.hps);
  };
  onDirty(() => {
    for (const p of D.paket) {
      const r = rowOf(p); if (!r) { snap.delete(p.id); continue; }
      const cp = vP(p), cr = vR(r), o = snap.get(p.id);
      for (let i = 0; i < 3; i++) {
        if (!o) { // pertama terlihat: isi sisi yang kosong; bila keduanya berisi dan beda, tidak ditimpa (baris yang belum berisi qty/HPS dianggap kosong, termasuk satuan bawaannya)
          if (cp[i] && (!cr[i] || (i === 1 && !cr[0] && !cr[2] && cp[1] !== cr[1]))) toRow(i, p, r); else if (!cp[i] && cr[i]) toPaket(i, p, r);
        }
        else if (cp[i] !== o.p[i]) toRow(i, p, r);   // paket diubah → Monitoring mengikuti
        else if (cr[i] !== o.r[i]) toPaket(i, p, r); // Monitoring diubah → paket mengikuti
      }
      snap.set(p.id, { p: vP(p), r: vR(r) });
    }
  });
})();
