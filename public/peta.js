/* Peta Monitoring: penanda bernomor per wilayah + popup lengkap (provinsi, No., kabupaten/kota, lahan, QTY, status,
   penawaran selesai, jumlah penawar). Peta digambar sendiri (tanpa pustaka luar); ubin dari OpenStreetMap.
   Koordinat dicari otomatis (Nominatim/OSM) lalu disimpan di data wilayah (r.ll); bisa diubah manual. */
(function () {
  const css = document.createElement('style'); css.textContent = `
.tm{position:relative;overflow:hidden;background:#dfe7f2;border-radius:16px;border:1px solid var(--l,#e5eaf5);touch-action:none;user-select:none;cursor:grab;height:calc(100vh - 250px);min-height:420px}
.tm.dr{cursor:grabbing}.tm .tl,.tm .mk,.tm .pw{position:absolute;left:0;top:0}.tm .tl img{position:absolute;width:256px;height:256px;max-width:none}
.tm .mk{z-index:5;cursor:pointer;transform:translate(-50%,-100%);width:34px;height:42px}
.tm .mk b{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--c,#2f6fe4);border:3px solid #fff;color:#fff;font:700 13px/1 Arial,sans-serif;box-shadow:0 2px 8px #0005}
.tm .mk:after{content:"";position:absolute;left:50%;top:32px;transform:translateX(-50%);border:6px solid transparent;border-top:8px solid var(--c,#2f6fe4)}
.tm .mk.ap b{border-style:dashed}.tm .mk.on{z-index:9}.tm .mk.on b{transform:scale(1.12)}
.tm .pw{z-index:20;transform:translate(-50%,-100%);cursor:default}
.tm .pp{position:relative;width:300px;max-width:84vw;background:#fff;color:#1c2333;border-radius:22px;padding:22px 24px 20px;box-shadow:0 10px 36px #0004;margin-bottom:12px;font:14.5px/1.55 Arial,sans-serif;text-align:left}
.tm .pp:after{content:"";position:absolute;left:50%;bottom:-9px;transform:translateX(-50%) rotate(45deg);width:20px;height:20px;background:#fff;border-radius:3px}
.tm .pp .x{position:absolute;right:14px;top:10px;font-size:22px;color:#666;cursor:pointer;line-height:1}
.tm .pp .pv{font-size:12px;font-weight:700;letter-spacing:.09em;color:#2f6fe4;text-transform:uppercase}.tm .pp .no{font-size:13px;font-weight:700;letter-spacing:.06em;color:#8a94a6;text-transform:uppercase;margin-top:2px}
.tm .pp h4{margin:4px 0 8px;font-size:19px;color:#0e1424}.tm .pp .ln{margin:1px 0}.tm .pp .ln b{color:#111}.tm .pp .bl{color:#2f6fe4!important}.tm .pp .vi{color:#5b4be0!important}
.tm .pp .ft{margin-top:10px;padding-top:8px;border-top:1px solid #e7ebf3;font-size:12px;color:#8a94a6;display:flex;gap:12px;flex-wrap:wrap}.tm .pp .ft a{color:#2f6fe4;cursor:pointer;text-decoration:none}
.tm .pp .wn{margin-top:6px;padding:6px 9px;border-radius:10px;background:#e0f5ea;color:#1d7a50;font-size:13px}
.tm .zc{position:absolute;right:12px;top:12px;z-index:30;display:grid;gap:6px}.tm .zc button{width:36px;height:36px;border-radius:10px;border:0;background:#fff;box-shadow:0 2px 8px #0003;font-size:19px;cursor:pointer;color:#333}
.tm .at{position:absolute;left:0;bottom:0;z-index:30;background:#fffc;font:10px Arial;padding:2px 6px;color:#333}
.tm .lgd{position:absolute;left:12px;top:12px;z-index:30;background:#fffe;border-radius:10px;padding:6px 10px;font:12px Arial;color:#333;display:flex;gap:10px;flex-wrap:wrap;max-width:60%}.tm .lgd span:before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--c);margin-right:4px;vertical-align:-1px}
.ptb{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px}.ptb select{max-width:260px}.ptb .ps{color:var(--m);font-size:13px}`;
  document.head.append(css);

  const PROV = { 'aceh': [4.7, 96.7], 'sumatera utara': [2.1, 99.5], 'sumatera barat': [-0.9, 100.4], 'riau': [0.5, 101.5], 'jambi': [-1.6, 103.0], 'sumatera selatan': [-3.3, 104.0], 'bengkulu': [-3.8, 102.3], 'lampung': [-4.9, 105.0], 'kepulauan bangka belitung': [-2.7, 106.5], 'kepulauan riau': [1.0, 104.5], 'dki jakarta': [-6.2, 106.85], 'jawa barat': [-6.9, 107.6], 'jawa tengah': [-7.2, 110.2], 'di yogyakarta': [-7.9, 110.4], 'jawa timur': [-7.6, 112.3], 'banten': [-6.4, 106.1], 'bali': [-8.4, 115.2], 'nusa tenggara barat': [-8.6, 117.4], 'nusa tenggara timur': [-9.5, 122.0], 'kalimantan barat': [0.0, 110.5], 'kalimantan tengah': [-1.7, 113.5], 'kalimantan selatan': [-3.0, 115.3], 'kalimantan timur': [0.9, 116.5], 'kalimantan utara': [2.9, 116.5], 'sulawesi utara': [1.0, 124.5], 'sulawesi tengah': [-1.4, 121.4], 'sulawesi selatan': [-3.7, 120.0], 'sulawesi tenggara': [-4.1, 122.0], 'gorontalo': [0.7, 122.4], 'sulawesi barat': [-2.5, 119.4], 'maluku': [-3.2, 129.5], 'maluku utara': [1.0, 127.8], 'papua': [-4.0, 138.5], 'papua selatan': [-7.0, 139.5], 'papua tengah': [-3.9, 136.0], 'papua pegunungan': [-4.1, 139.0], 'papua barat': [-1.3, 133.0], 'papua barat daya': [-1.0, 131.5] };
  const nk = (s) => String(s || '').toLowerCase().replace(/^provinsi\s+/, '').replace(/\s+/g, ' ').trim();
  const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
  const approx = (r) => { const b = PROV[nk(r.prov)] || PROV[Object.keys(PROV).find((k) => nk(r.prov).includes(k)) || ''] || [-2.5, 118]; const h = hash(r.wil || r.id); return [b[0] + ((h % 100) / 100 - 0.5) * 1.2, b[1] + (((h >> 8) % 100) / 100 - 0.5) * 1.2]; };
  const stColor = (s) => (/batal|gagal/i.test(s) ? '#d64545' : /selesai|penetapan/i.test(s) ? '#2e9e6b' : /perpanjangan|ulang/i.test(s) ? '#e0a020' : '#2f6fe4');
  const okLL = (a) => Array.isArray(a) && isFinite(a[0]) && isFinite(a[1]);

  /* ---------- peta ---------- */
  function TMap(el) {
    const T = 256; let z = 5, c = { lat: -2.5, lng: 118 }, mks = [], open = null, tiles = new Map(), drag = null;
    el.classList.add('tm'); el.innerHTML = '<div class=tl></div><div class=ml></div><div class=zc><button data-z=1 title="Perbesar">+</button><button data-z=-1 title="Perkecil">−</button><button data-fit title="Tampilkan semua">⤢</button></div><div class=at>© OpenStreetMap</div>';
    const tl = el.querySelector('.tl'), ml = el.querySelector('.ml'), W = () => el.clientWidth || 800, H = () => el.clientHeight || 500;
    const px = (lat, lng, zz = z) => { const s = T * 2 ** zz, sn = Math.sin(lat * Math.PI / 180); return { x: (lng + 180) / 360 * s, y: (0.5 - Math.log((1 + sn) / (1 - sn)) / (4 * Math.PI)) * s }; };
    const inv = (x, y, zz = z) => { const s = T * 2 ** zz, n = Math.PI - 2 * Math.PI * y / s; return { lat: 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))), lng: x / s * 360 - 180 }; };
    const orig = () => { const p = px(c.lat, c.lng); return { x: p.x - W() / 2, y: p.y - H() / 2 }; };
    function render() {
      const o = orig(), n = 2 ** z, used = new Set();
      for (let ty = Math.floor(o.y / T); ty <= Math.floor((o.y + H()) / T); ty++) for (let tx = Math.floor(o.x / T); tx <= Math.floor((o.x + W()) / T); tx++) {
        if (ty < 0 || ty >= n) continue; const wx = ((tx % n) + n) % n, k = z + '/' + wx + '/' + ty + '@' + tx; used.add(k);
        let im = tiles.get(k); if (!im) { im = new Image(); im.alt = ''; im.draggable = false; im.src = `https://tile.openstreetmap.org/${z}/${wx}/${ty}.png`; tl.append(im); tiles.set(k, im); }
        im.style.left = tx * T - o.x + 'px'; im.style.top = ty * T - o.y + 'px'; }
      for (const [k, im] of tiles) if (!used.has(k)) { im.remove(); tiles.delete(k); }
      mks.forEach((m) => { const p = px(m.ll[0], m.ll[1]); m.el.style.left = p.x - o.x + 'px'; m.el.style.top = p.y - o.y + 'px'; });
      if (open) { const p = px(open.ll[0], open.ll[1]); open.pw.style.left = p.x - o.x + 'px'; open.pw.style.top = p.y - o.y - 40 + 'px'; } }
    const setC = (x, y) => { c = inv(x, y); render(); };
    const pan = (dx, dy) => { const p = px(c.lat, c.lng); setC(p.x + dx, p.y + dy); };
    function zoomTo(nz, ax, ay) { nz = Math.max(3, Math.min(18, nz)); if (nz === z) return; const o = orig(), ax0 = ax ?? W() / 2, ay0 = ay ?? H() / 2, g = inv(o.x + ax0, o.y + ay0); z = nz; const gp = px(g.lat, g.lng); setC(gp.x - ax0 + W() / 2, gp.y - ay0 + H() / 2); }
    function closePop() { if (open) { open.pw.remove(); open.el.classList.remove('on'); open = null; } }
    function openPop(m, quiet) { closePop(); const pw = document.createElement('div'); pw.className = 'pw'; pw.innerHTML = `<div class=pp>${m.html}<span class=x title=Tutup>×</span></div>`; ml.append(pw); open = { ...m, pw }; m.el.classList.add('on');
      pw.querySelector('.x').onclick = closePop; pw.onpointerdown = (e) => e.stopPropagation(); pw.onwheel = (e) => e.stopPropagation(); pw.addEventListener('click', (e) => { const a = e.target.closest('[data-act]'); if (a && m.act) m.act(a.dataset.act, m); });
      render(); if (!quiet) { const r = pw.querySelector('.pp').getBoundingClientRect(), er = el.getBoundingClientRect(), dy = er.top + 10 - r.top; if (dy > 0) pan(0, -dy); } }
    function fit(list) { list = (list || mks).filter((m) => m.ll); if (!list.length) return; let a = 90, b = -90, l = 180, r = -180; list.forEach((m) => { a = Math.min(a, m.ll[0]); b = Math.max(b, m.ll[0]); l = Math.min(l, m.ll[1]); r = Math.max(r, m.ll[1]); });
      let nz = 12; if (list.length > 1) for (nz = 16; nz > 3; nz--) { const p1 = px(b, l, nz), p2 = px(a, r, nz); if (p2.x - p1.x < W() - 160 && p2.y - p1.y < H() - 190) break; }
      z = nz; const p1 = px(b, l), p2 = px(a, r); setC((p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - (list.length > 1 ? 0 : 0)); }
    function setMarkers(list) { closePop(); mks.forEach((m) => m.el.remove()); mks = list.map((m) => { const e = document.createElement('div'); e.className = 'mk' + (m.approx ? ' ap' : ''); e.style.setProperty('--c', m.color || '#2f6fe4'); e.innerHTML = `<b>${m.label}</b>`; ml.append(e); const o = { ...m, el: e }; e.onclick = (ev) => { ev.stopPropagation(); if (!drag || !drag.moved) openPop(o); }; e.onpointerdown = (ev) => ev.stopPropagation(); e.onwheel = null; return o; }); render(); return mks; }
    el.onpointerdown = (e) => { if (e.target.closest('.zc')) return; drag = { x: e.clientX, y: e.clientY, moved: false, cx: px(c.lat, c.lng) }; el.setPointerCapture(e.pointerId); };
    el.onpointermove = (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; el.classList.add('dr'); } if (drag.moved) setC(drag.cx.x - dx, drag.cx.y - dy); };
    el.onpointerup = el.onpointercancel = () => { el.classList.remove('dr'); const d = drag; drag = null; if (d && !d.moved && !event.target.closest?.('.pw')) { /* klik peta kosong menutup popup */ closePop(); } };
    el.onwheel = (e) => { e.preventDefault(); const r = el.getBoundingClientRect(); zoomTo(z + (e.deltaY < 0 ? 1 : -1), e.clientX - r.left, e.clientY - r.top); };
    el.ondblclick = (e) => { if (e.target.closest('.mk,.pw,.zc')) return; const r = el.getBoundingClientRect(); zoomTo(z + 1, e.clientX - r.left, e.clientY - r.top); };
    el.querySelector('.zc').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.z) zoomTo(z + +b.dataset.z); else fit(); };
    if (window.ResizeObserver) new ResizeObserver(() => render()).observe(el);
    render();
    return { setMarkers, fit, render, openPop, closePop, get markers() { return mks; }, setView: (lat, lng, zz) => { c = { lat, lng }; z = zz; render(); }, el };
  }

  /* ---------- koordinat ---------- */
  let gq = Promise.resolve();
  const geocode = (r) => (gq = gq.then(async () => { if (okLL(r.ll)) return; try {
    const q = `${/^(kabupaten|kota)/i.test(r.wil) ? r.wil : r.wil}, ${String(r.prov || '').replace(/^Provinsi\s+/i, '')}, Indonesia`;
    const j = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=id&accept-language=id&q=' + encodeURIComponent(q))).json();
    if (j && j[0]) { r.ll = [+(+j[0].lat).toFixed(5), +(+j[0].lon).toFixed(5)]; dirty(); } } catch {} await new Promise((ok) => setTimeout(ok, 1100)); }));

  /* ---------- popup ---------- */
  const popHtml = (p, r, i) => { const w = typeof pWin === 'function' ? pWin(r) : null, win = w && /pemenang|selesai|penetapan/i.test(r.status || '');
    return `<div class=pv>${esc(r.prov || '')}</div><div class=no>No. ${i + 1}</div><h4>${esc(r.wil)}</h4>
    <div class=ln>Lahan: <b class=bl>${r.lahan ? esc(fnum(r.lahan)) + ' Ha' : '-'}</b></div>
    <div class=ln>QTY: <b class=vi>${r.qty ? esc(fnum(r.qty)) + ' ' + esc(r.sat || '') : '-'}</b></div>
    <div class=ln>Status: <b>${esc(r.status || '-')}</b></div>
    <div class=ln>Penawaran Selesai: <b>${r.selesai ? `${esc(hari(r.selesai))}, ${esc(tgl(r.selesai))} ${esc(jam(r.selesai).replace('.', ':'))} ${esc((D.set && D.set.zona) || 'WIB')}` : '-'}</b></div>
    <div class=ln>Jumlah Penawar: <b>${r.penawar || (r.pes || []).length || '0'}</b></div>
    ${dnum(r.hps) > 0 ? `<div class=ln>Nilai HPS: <b>Rp ${rpTot(r.hps)}</b></div>` : ''}${win ? `<div class=wn>🏆 Pemenang: <b>${esc(w.nama)}</b>${dnum(r.hps) > 0 && dnum(w.total) > 0 ? ' · ' + esc(hpsPct(w, r)) + ' dari HPS' : ''}</div>` : ''}
    <div class=ft><a data-act=ll>${okLL(r.ll) ? 'Ubah koordinat' : 'Isi koordinat'}</a><a data-act=gm>Google Maps</a><a data-act=row>Buka di tabel</a>${okLL(r.ll) ? '' : '<span>Lokasi perkiraan (provinsi)</span>'}</div>`; };
  function actFor(p, rerender) { return (a, m) => { const r = m.r;
    if (a === 'gm') window.open(mapUrl(r), '_blank', 'noopener');
    if (a === 'row') { curp = p.id; mq = ''; mf = ''; try { msel.clear(); mopen.add(r.id); } catch {} mtab = 'tbl'; view = 'mon'; document.querySelectorAll('.mdl').forEach((x) => x.remove()); shell(); setTimeout(() => { const tr = document.querySelector(`tr[data-id="${r.id}"]`); if (tr) { tr.scrollIntoView({ block: 'center' }); tr.classList.add('flash'); } }, 80); }
    if (a === 'll') { const v = prompt('Koordinat (lintang, bujur) — contoh: 4.6247, 96.8412\\nKosongkan untuk mencari otomatis lagi.', okLL(r.ll) ? r.ll.join(', ') : ''); if (v === null) return;
      const n = v.split(/[,;\s]+/).filter(Boolean).map(Number); if (n.length === 2 && n.every(isFinite) && Math.abs(n[0]) <= 90 && Math.abs(n[1]) <= 180) { r.ll = n; dirty(); rerender(); } else if (!v.trim()) { delete r.ll; dirty(); rerender(); } else alert('Format koordinat tidak valid.'); } }; }

  function toMarkers(items) { return items.map(({ p, r, i }) => { const ll = okLL(r.ll) ? r.ll : approx(r); return { ll, r, p, label: String(i + 1), color: stColor(r.status), approx: !okLL(r.ll), html: popHtml(p, r, i) }; }); }

  /* ---------- tab Peta di Monitoring ---------- */
  function petaView() {
    const pks = (D.mpk || []).filter((p) => (p.wil || []).length), cur = pkt();
    let sel = cur ? cur.id : '__all', sf = '';
    $('#mb').innerHTML = `<div class=ptb><select id=ptp><option value=__all>Semua paket</option>${pks.map((p) => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(p.nama || 'Paket')}</option>`).join('')}</select><select id=pts><option value="">Semua status</option></select><button class=btn id=ptf>Tampilkan semua</button><span class=ps id=ptt></span></div><div id=ptm></div>`;
    if (!pks.length) { $('#ptm').innerHTML = '<div class=card>Belum ada wilayah di Monitoring. Tambah wilayah atau impor dari Excel di tab “Progres pengadaan”.</div>'; return; }
    const map = TMap($('#ptm')); let items = [];
    const draw = (refit) => { items = pks.filter((p) => sel === '__all' || p.id === sel).flatMap((p) => p.wil.map((r, i) => ({ p, r, i }))).filter((x) => !sf || x.r.status === sf);
      const sts = [...new Set(pks.filter((p) => sel === '__all' || p.id === sel).flatMap((p) => p.wil.map((r) => r.status)))]; $('#pts').innerHTML = '<option value="">Semua status</option>' + sts.map((s) => `<option ${s === sf ? 'selected' : ''}>${esc(s)}</option>`).join('');
      const ms = map.setMarkers(toMarkers(items).map((m) => ({ ...m, act: actFor(m.p, () => draw(false)) }))); if (refit) map.fit(ms);
      const need = items.filter((x) => !okLL(x.r.ll)); $('#ptt').textContent = `${items.length} wilayah` + (need.length ? ` · mencari koordinat ${need.length} wilayah…` : '');
      const lg = [...new Set(items.map((x) => x.r.status))].slice(0, 8); let L = el$('.lgd'); if (L) L.remove(); $('#ptm').insertAdjacentHTML('beforeend', `<div class=lgd>${lg.map((s) => `<span style="--c:${stColor(s)}">${esc(s)}</span>`).join('')}</div>`);
      need.forEach((x) => geocode(x.r).then(() => { if (okLL(x.r.ll) && document.body.contains($('#ptm'))) { const m = map.markers.find((k) => k.r === x.r); if (m) { m.ll = x.r.ll; m.approx = false; m.el.classList.remove('ap'); m.html = popHtml(x.p, x.r, x.i); map.render(); } } const left = items.filter((y) => !okLL(y.r.ll)).length; const t = $('#ptt'); if (t) t.textContent = `${items.length} wilayah` + (left ? ` · mencari koordinat ${left} wilayah…` : ' · semua koordinat ditemukan'); })); };
    const el$ = (s) => document.querySelector('#ptm ' + s);
    $('#ptp').onchange = (e) => { sel = e.target.value; sf = ''; draw(true); }; $('#pts').onchange = (e) => { sf = e.target.value; draw(true); }; $('#ptf').onclick = () => map.fit();
    requestAnimationFrame(() => draw(true)); window.__tmap = map; }

  const _mv = monView;
  monView = function () {
    const tabs = (on) => `<div class=head><h1>Monitoring</h1><div class=tabs><a data-t=tbl class="${on === 'tbl' ? 'on' : ''}">Progres pengadaan</a><a data-t=peta class="${on === 'peta' ? 'on' : ''}">Peta</a><a data-t=gs class="${on === 'gs' ? 'on' : ''}">Google Sites</a></div></div><div id=mb></div>`;
    if (mtab === 'peta') { $('#main').innerHTML = tabs('peta'); document.querySelectorAll('.tabs a').forEach((a) => (a.onclick = () => { mtab = a.dataset.t; monView(); })); petaView(); return; }
    _mv.apply(this, arguments);
    const t = document.querySelector('.tabs'), g = t && t.querySelector('[data-t=gs]'); if (t && g && !t.querySelector('[data-t=peta]')) { g.insertAdjacentHTML('beforebegin', '<a data-t=peta>Peta</a>'); t.querySelector('[data-t=peta]').onclick = () => { mtab = 'peta'; monView(); }; } };

  /* ---------- peta satu wilayah (tombol peta di baris tabel): langsung dengan popup lengkap ---------- */
  window.petaWil = function (p, r) {
    const i = p.wil.indexOf(r), m = modal(`<h3 style="margin-bottom:8px">${esc(r.wil)} <span class=muted>${esc(r.prov)}</span></h3><div id=pw1 style="height:62vh;min-height:380px"></div><p style="text-align:right"><button class="btn s p" id=pwc>Tutup</button></p>`);
    m.querySelector('.mbox').style.cssText += ';width:min(900px,96vw);max-width:96vw'; $('#pwc').onclick = () => m.remove();
    const map = TMap($('#pw1')), show = () => { const ms = map.setMarkers(toMarkers([{ p, r, i }]).map((x) => ({ ...x, act: actFor(p, show) }))); map.setView(ms[0].ll[0], ms[0].ll[1], okLL(r.ll) ? 11 : 7); map.openPop(ms[0]); };
    requestAnimationFrame(show); if (!okLL(r.ll)) geocode(r).then(() => { if (okLL(r.ll) && document.body.contains($('#pw1'))) show(); }); };
})();
