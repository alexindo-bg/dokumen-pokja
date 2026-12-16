/* v67: paragraf isi surat menjorok (indent baris pertama) di semua surat */
(function () {
  const IND = '12mm', MIN = 90, SKIP = ['cover', 'dmk', 'tender'];
  const kena = (st) => /text-indent|padding-left|margin-left|text-align:\s*(left|center|right)/i.test(st || '');
  const indent = (html) => {
    let depth = 0;
    return html.split(/(<\/?table\b[^>]*>)/i).map((seg) => {
      if (/^<table\b/i.test(seg)) { depth++; return seg; }
      if (/^<\/table/i.test(seg)) { depth = Math.max(0, depth - 1); return seg; }
      if (depth) return seg;
      return seg.replace(/<p(\s+style="([^"]*)")?>([\s\S]*?)<\/p>/g, (m, sa, st, inner) => {
        if (kena(st) || inner.replace(/<[^>]*>/g, '').trim().length < MIN) return m;
        return `<p style="${(st ? st.replace(/;?\s*$/, ';') : '')}text-indent:${IND}">${inner}</p>`;
      });
    }).join('');
  };
  const _rl = renderLetter;
  renderLetter = function (l) { const h = _rl(l); return SKIP.includes(l.tpl) ? h : indent(h); };
})();
