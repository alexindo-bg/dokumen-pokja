/* Ikon 3D: ubin bergradasi dengan sisi tebal (ekstrusi), kilap atas, dan gambar putih berbayang.
   Menggantikan ikon karakter pada menu, kartu jenis surat, daftar surat, dan pengingat. SVG inline, tanpa berkas gambar. */
(function () {
  const C = { // [atas, bawah, sisi tebal]
    home: ['#6aa8ff', '#2f6bff', '#1d3fa8'], write: ['#ffb259', '#ff7a18', '#b04a00'], pkg: ['#b794ff', '#7b4dff', '#4b2aa8'],
    dash: ['#4fe3d0', '#12a595', '#0a6a60'], mon: ['#6ee89a', '#1fb862', '#0f7a3f'], cloud: ['#7cd4ff', '#2a9de8', '#1a5f94'],
    gear: ['#a9b6c9', '#66758c', '#3d4a5e'], trash: ['#ff8a8a', '#e63946', '#8f1521'], mail: ['#7da2ff', '#4361ee', '#2a3da8'],
    doc: ['#ffd36b', '#f5a30f', '#a86a00'], refresh: ['#5fe0f5', '#12a8cc', '#0a6a82'], check: ['#6ee89a', '#1fb862', '#0f7a3f'],
    ban: ['#ff8a8a', '#e63946', '#8f1521'], report: ['#d58bff', '#9b3df0', '#611fa8'], bell: ['#ffd36b', '#f5a30f', '#a86a00'],
    warn: ['#ffd36b', '#f59e0b', '#a86a00'], sign: ['#ffb259', '#ff7a18', '#b04a00'], scale: ['#6aa8ff', '#2f6bff', '#1d3fa8'],
  };
  const G = { // gambar putih (kanvas 40x40)
    home: '<path d="M20 9 8 19.5h3.5V30h6v-6.5h5V30h6V19.5H32Z" fill="#fff"/>',
    write: '<path d="m11 29 1.4-5.6L24.6 11.2a1.8 1.8 0 0 1 2.5 0l1.7 1.7a1.8 1.8 0 0 1 0 2.5L16.6 27.6Z" fill="#fff"/><path d="M13.2 24.4l2.4 2.4" stroke="#0004" stroke-width="1.2"/>',
    pkg: '<path d="M20 8.5 30.5 14 20 19.5 9.5 14Z" fill="#fff"/><path d="M9.5 14 20 19.5V31L9.5 25.5Z" fill="#fff" opacity=".78"/><path d="M30.5 14 20 19.5V31l10.5-5.5Z" fill="#fff" opacity=".55"/>',
    dash: '<rect x="10" y="20" width="5" height="10" rx="1.4" fill="#fff" opacity=".8"/><rect x="17.5" y="13" width="5" height="17" rx="1.4" fill="#fff"/><rect x="25" y="17" width="5" height="13" rx="1.4" fill="#fff" opacity=".65"/>',
    mon: '<circle cx="20" cy="20" r="9.5" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3.6"/><path d="M20 10.5a9.5 9.5 0 0 1 9.5 9.5" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><circle cx="20" cy="20" r="2.2" fill="#fff"/>',
    cloud: '<path d="M13.5 29a5.6 5.6 0 0 1-.6-11.1 7.8 7.8 0 0 1 14.9 1.7A4.7 4.7 0 0 1 27 29Z" fill="#fff"/>',
    gear: '<circle cx="20" cy="20" r="9.6" fill="none" stroke="#fff" stroke-width="4.6" stroke-dasharray="3.6 3.77"/><circle cx="20" cy="20" r="7.4" fill="#fff"/><circle cx="20" cy="20" r="3.2" fill="#5b6a80"/>',
    trash: '<rect x="11" y="11.5" width="18" height="3.2" rx="1.4" fill="#fff"/><rect x="16.5" y="8.8" width="7" height="3.4" rx="1.2" fill="#fff"/><path d="M12.6 16.4h14.8l-1 12.6a2 2 0 0 1-2 1.8h-8.8a2 2 0 0 1-2-1.8Z" fill="#fff"/><path d="M17 19.5v8M20 19.5v8M23 19.5v8" stroke="#c73341" stroke-width="1.5" stroke-linecap="round"/>',
    mail: '<rect x="8.5" y="12" width="23" height="16" rx="3" fill="#fff"/><path d="m9.5 14 10.5 8 10.5-8" fill="none" stroke="#3a55d6" stroke-width="2" stroke-linejoin="round"/>',
    doc: '<path d="M13 8.5h10.5L29 14v17.5a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 12 31.5v-21A2 2 0 0 1 13 8.5Z" fill="#fff"/><path d="M23.5 8.5V14H29" fill="#000" opacity=".16"/><path d="M15.5 19h10M15.5 23h10M15.5 27h6" stroke="#d98a00" stroke-width="1.8" stroke-linecap="round"/>',
    refresh: '<path d="M28.5 17a9 9 0 0 0-16-3.2M11.5 23a9 9 0 0 0 16 3.2" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M29 9.5v8h-8ZM11 30.5v-8h8Z" fill="#fff"/>',
    check: '<path d="m10.5 20.5 6.5 6.5 12.5-13.5" fill="none" stroke="#fff" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>',
    ban: '<circle cx="20" cy="20" r="9.6" fill="none" stroke="#fff" stroke-width="3.6"/><path d="m13.4 26.6 13.2-13.2" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>',
    report: '<rect x="11.5" y="10.5" width="17" height="21" rx="2.4" fill="#fff"/><rect x="15.5" y="8" width="9" height="5.4" rx="1.8" fill="#fff" stroke="#8a2fd6" stroke-width="1.4"/><path d="M15.5 19h9M15.5 23h9M15.5 27h5.5" stroke="#8a2fd6" stroke-width="1.8" stroke-linecap="round"/>',
    bell: '<path d="M20 9a7 7 0 0 0-7 7v5l-2.2 3.6h18.4L27 21v-5a7 7 0 0 0-7-7Z" fill="#fff"/><path d="M17 27.2a3 3 0 0 0 6 0Z" fill="#fff"/>',
    warn: '<path d="M20 9 31.5 29.5h-23Z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M20 16.5v6" stroke="#c77d00" stroke-width="2.6" stroke-linecap="round"/><circle cx="20" cy="26" r="1.5" fill="#c77d00"/>',
    sign: '<path d="M10 28c3-6 4.5-9 6.5-9s.8 5 3 5 3-6 5-6 1.5 3 4.5 3" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    scale: '<path d="M20 10v19M12.5 29h15M20 12.5l-8 2M20 12.5l8 2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="m8.5 22 3.5-7 3.5 7a3.9 3.9 0 0 1-7 0ZM24.5 22l3.5-7 3.5 7a3.9 3.9 0 0 1-7 0Z" fill="#fff"/>',
  };
  const css = document.createElement('style');
  css.textContent = `.i3{width:1.5em;height:1.5em;vertical-align:-.38em;display:inline-block;flex:none;filter:drop-shadow(0 2px 1.6px rgba(20,30,60,.28));transition:transform .15s}
a:hover>.i3,.card:hover .i3,.it.on .i3{transform:translateY(-1px) scale(1.06)}
aside a i .i3{width:24px;height:24px;vertical-align:middle}.fi .i3{width:22px;height:22px;vertical-align:middle}.cards .i3{width:34px;height:34px}.nt>i .i3{width:26px;height:26px}
.fi{background:transparent!important}`;
  document.head.append(css);
  // gradien & bayangan didefinisikan sekali; semua ikon merujuknya
  const defs = document.createElement('div');
  defs.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(C).map(([k, v]) => `<linearGradient id="i3-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${v[0]}"/><stop offset="1" stop-color="${v[1]}"/></linearGradient>`).join('')}<filter id="i3s" x="-25%" y="-25%" width="150%" height="150%"><feDropShadow dx="0" dy="1.2" stdDeviation=".9" flood-color="#000" flood-opacity=".38"/></filter></defs></svg>`;
  document.body.prepend(defs.firstChild);

  window.I3 = (n) => {
    const c = C[n] || C.doc, g = G[n] || G.doc;
    return `<svg class=i3 viewBox="0 0 40 40" aria-hidden="true"><rect x="3" y="6" width="34" height="32" rx="9.5" fill="${c[2]}"/><rect x="3" y="3" width="34" height="32" rx="9.5" fill="url(#i3-${C[n] ? n : 'doc'})"/><rect x="3.6" y="3.6" width="32.8" height="30.8" rx="9" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="1.2"/><ellipse cx="20" cy="9.2" rx="13.5" ry="5.6" fill="#fff" opacity=".2"/><g filter="url(#i3s)">${g}</g></svg>`;
  };
  const byGlyph = { '✉': 'mail', '▤': 'doc', '⟳': 'refresh', '✓': 'check', '⊘': 'ban', '▣': 'report', '⌂': 'home', '✎': 'write', '▦': 'pkg', '◧': 'dash', '◔': 'mon', '☁': 'cloud', '⚙': 'gear', '#': 'doc', '!': 'warn', '✍': 'sign', '→': 'refresh', '⚖': 'scale' };
  const byNav = { home: 'home', surat: 'write', pkt: 'pkg', dash: 'dash', mon: 'mon', drv: 'cloud', set: 'gear', sampah: 'trash' };
  try { for (const k of Object.keys(TPL)) TPL[k].i = I3(byGlyph[TPL[k].i] || 'doc'); } catch { /* abaikan */ }
  try { NAV.forEach((n) => { n[2] = I3(byNav[n[0]] || byGlyph[n[2]] || 'doc'); }); } catch { /* abaikan */ }
  try { const _n = notes; notes = function () { return _n.apply(this, arguments).map((x) => ({ ...x, i: I3(byGlyph[x.i] || 'bell') })); }; } catch { /* abaikan */ }
})();
