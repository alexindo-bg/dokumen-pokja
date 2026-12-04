/* Panduan pengisian formulir surat:
   - bilah langkah (sticky) per bagian: oranye = ada isian wajib kosong, hijau = terisi, abu = opsional
   - tombol "Isian berikutnya" melompat ke isian wajib yang masih kosong
   - label "WAJIB" pada kolom wajib kosong; kolom diwarnai (oranye/hijau/biru otomatis/ungu manual)
   - titik-titik "......" pada pratinjau disorot kuning (hanya di layar, tidak ikut tercetak/PDF) */
(() => {
  const SKIP = 'input[type=checkbox],input[type=radio],input[type=range],input[type=file],input[type=hidden],button,select';
  const LEG = '<div class=flg><span class=ln><i></i>Wajib, belum diisi</span><span class=lo><i></i>Sudah diisi</span><span class=la><i></i>Teks otomatis</span><span class=lm><i></i>Diubah manual</span></div>';
  let t = 0, nextEl = null;
  const secs = (f) => [...f.querySelectorAll('.sec, details.more')];
  const title = (s) => { const h0 = s.querySelector('h5,summary'); if (!h0) return ''; const h = h0.cloneNode(true); h.querySelectorAll('.sst,a').forEach((x) => x.remove()); return h.textContent.replace(/^\s*\d+\s*·\s*/, '').trim(); };
  const same = (a, b) => a.map((x) => x.join('|')).join('~') === b.map((x) => x.join('|')).join('~');
  let lastBar = [];

  function paint() {
    const f = document.getElementById('fm');
    if (!f || typeof missing !== 'function' || typeof L === 'undefined' || !L) return;
    const need = new Set();
    try { missing().forEach(([, sel]) => { try { f.querySelectorAll(sel).forEach((e) => need.add(e)); } catch { /* selektor tidak valid */ } }); } catch { /* abaikan */ }

    /* 1. warna kolom */
    f.querySelectorAll('.fld input,.fld textarea,.chs,.paste,textarea[data-paste]').forEach((e) => {
      if (e.matches(SKIP)) return;
      const want = need.has(e) ? 'f-need' : !e.matches('input,textarea') || e.dataset.paste ? '' : e.dataset.ov ? (e.closest('.fld').querySelector('.seg.wide a:last-child.on') ? 'f-man' : 'f-auto') : (e.value || '').trim() !== '' ? 'f-ok' : '';
      ['f-need', 'f-ok', 'f-auto', 'f-man'].forEach((c) => { if (c !== want && e.classList.contains(c)) e.classList.remove(c); });
      if (want && !e.classList.contains(want)) e.classList.add(want);
    });
    need.forEach((e) => { if (e.matches('input,textarea') && !e.classList.contains('f-need')) e.classList.add('f-need'); });

    /* 1b. kolom wajib (tetap ditandai tebal walau sudah terisi) */
    const keyOf = (e) => e.dataset.k || e.dataset.p || e.dataset.ov || e.id || '';
    if (window._reqL !== L.id) { window._reqL = L.id; window._reqK = new Set(); }
    need.forEach((e) => { const k = keyOf(e); if (k) window._reqK.add(k); });
    f.querySelectorAll('.fld').forEach((d) => { const r = [...d.querySelectorAll('input,textarea,select')].some((e) => window._reqK.has(keyOf(e))); if (d.classList.contains('f-req') !== r) d.classList.toggle('f-req', r); });

    /* 2. label WAJIB */
    f.querySelectorAll('.fld').forEach((d) => {
      const has = !!d.querySelector('.f-need'), lb = d.querySelector(':scope > label'), tag = lb && lb.querySelector('.rq');
      if (!lb) return;
      if (has && !tag) lb.insertAdjacentHTML('beforeend', ' <span class=rq>WAJIB</span>');
      else if (!has && tag) tag.remove();
    });

    /* 3. status tiap bagian + bilah langkah */
    const bar = [];
    secs(f).forEach((s, i) => {
      const n = [...need].filter((e) => s.contains(e)).length, ok = !!s.querySelector('.f-ok,.f-auto,.f-man');
      const st = n ? 'need' : ok ? 'ok' : 'opt';
      s.id ||= 'fsec' + i;
      ['need', 'ok', 'opt'].forEach((c) => s.classList.toggle('s-' + c, c === st));
      const h = s.querySelector('h5,summary'); let chip = h && h.querySelector('.sst');
      const txt = n ? `${n} wajib belum diisi` : ok ? '✓ Terisi' : '';
      if (h) { if (txt && !chip) { h.insertAdjacentHTML('beforeend', '<span class=sst></span>'); chip = h.querySelector('.sst'); } if (chip && chip.textContent !== txt) chip.textContent = txt; if (!txt && chip) chip.remove(); if (chip) chip.className = 'sst ' + st; }
      const ti = title(s); if (ti) bar.push([s.id, ti.length > 22 ? ti.slice(0, 21) + '…' : ti, st, n]);
    });
    const total = [...need].filter((e) => e.matches('input,textarea,.chs,.paste,#pk,select')).length || need.size;
    const first = [...need].sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1))[0] || null;
    nextEl = first;
    const sig = bar.concat([['n', String(total), '', 0]]);
    let pb = f.querySelector('.fprog');
    if (!pb) { const h = f.querySelector('.fh'); if (!h) return; h.insertAdjacentHTML('afterend', '<div class=fprog></div>' + LEG); pb = f.querySelector('.fprog'); }
    if (!same(sig, lastBar) || !pb.firstChild) {
      lastBar = sig;
      pb.innerHTML = `<div class="fpm ${total ? 'need' : 'ok'}">${total ? `<b>Tinggal ${total} isian wajib</b> <button type=button class=fnx data-fnx=1>Isian berikutnya ▸</button>` : '<b>✓ Semua isian wajib sudah terisi</b> — periksa pratinjau lalu unduh.'}</div><div class=fst>${bar.map(([id, ti, st, n], i) => `<a data-fgo=${id} class="${st}" title="${st === 'need' ? n + ' isian wajib belum diisi' : st === 'ok' ? 'Sudah terisi' : 'Opsional'}"><span>${i + 1}</span>${ti}${n ? `<em>${n}</em>` : st === 'ok' ? '<em>✓</em>' : ''}</a>`).join('')}</div>`;
    }

    /* 4. sorot titik-titik pada pratinjau (hanya layar) */
    const sh = document.getElementById('sh');
    if (sh) {
      const w = document.createTreeWalker(sh, NodeFilter.SHOW_TEXT), hit = [];
      for (let n = w.nextNode(); n; n = w.nextNode()) if (/\.{4,}/.test(n.nodeValue) && !(n.parentElement && n.parentElement.closest('.ph'))) hit.push(n);
      hit.forEach((n) => { const fr = document.createDocumentFragment(); n.nodeValue.split(/(\.{4,})/).forEach((x) => { if (/^\.{4,}$/.test(x)) { const s = document.createElement('span'); s.className = 'ph'; s.textContent = x; fr.appendChild(s); } else if (x) fr.appendChild(document.createTextNode(x)); }); n.replaceWith(fr); });
    }
  }
  const later = () => { clearTimeout(t); t = setTimeout(paint, 60); };
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('input', later, true); document.addEventListener('change', later, true);

  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-fgo]'), x = e.target.closest('[data-fnx]');
    const go = (el) => { if (!el) return; if (el.tagName === 'DETAILS') el.open = true; const d = el.closest('details'); if (d) d.open = true; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (el.focus && el.matches('input,textarea,select')) setTimeout(() => el.focus({ preventScroll: true }), 250); el.classList.remove('f-pulse'); void el.offsetWidth; el.classList.add('f-pulse'); };
    if (g) go(document.getElementById(g.dataset.fgo)); else if (x) go(nextEl);
  });
})();
