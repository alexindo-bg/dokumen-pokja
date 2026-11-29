/* Impor Excel untuk Monitoring: semua wilayah + peserta kompetisi sekaligus.
   Mendukung .xlsx, .csv/.txt (pemisah ; , atau tab), dan .xls hasil ⇩ Excel aplikasi ini (tabel HTML).
   Format = format ekspor ⇩ Excel, sehingga bisa diekspor → diubah di Excel → diimpor kembali. */
const IMP_H = ['No', 'Provinsi', 'Kabupaten/Kota', 'Jenis/Komoditi', 'Lahan (Ha)', 'Quantity', 'Satuan', 'Status Progress', 'Nilai HPS (Rp)', 'Penawaran Selesai', 'Jumlah Penawar', 'Ranking', 'Nama Penyedia', 'Lokasi', 'Jenis Produk', 'TKDN', 'BMP', 'Jumlah Produk', 'Total Penawaran (termasuk pajak)', '% Total Penawaran / HPS', 'Status Peserta', 'Keterangan'];
/* urutan aturan penting: yang spesifik dulu */
const IMP_RULES = [['pct', /%|persen|\/\s*hps/i], ['pstat', /status.*peserta|peserta.*status/i], ['penawar', /jumlah\s*penawar\s*$|^penawar\s*$|jml\s*penawar/i], ['jml', /jumlah\s*(produk|barang)|jml\s*produk/i], ['total', /total\s*penawaran|penawaran.*pajak|nilai\s*penawaran|^total$/i],
  ['selesai', /penawaran\s*selesai|batas|deadline|selesai/i], ['hps', /hps/i], ['prov', /provinsi|^prov$/i], ['jprod', /jenis\s*produk/i], ['jkom', /komoditi|^jenis/i], ['lahan', /lahan|luas/i], ['sat', /satuan/i], ['qty', /^(quantity|qty|kuantitas|volume|jumlah|kebutuhan)/i],
  ['status', /status|progress/i], ['rank', /rank|peringkat/i], ['lokasi', /lokasi/i], ['tkdn', /tkdn/i], ['bmp', /bmp/i], ['ket', /keterangan|^ket$|catatan/i], ['nama', /nama\s*penyedia|penyedia|peserta|^nama$/i], ['wil', /kabupaten|kab\/|kota|wilayah|daerah/i]];

function impCsv(txt) {
  txt = txt.replace(/^﻿/, ''); const first = txt.split(/\r?\n/, 1)[0], sep = ['\t', ';', ','].map((s) => [s, first.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) { const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += c; }
  if (cur || row.length) { row.push(cur); rows.push(row); } return rows;
}
async function impRead(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (ext === 'xlsx' || ext === 'xlsm') return xlsxRead(await unzip(await file.arrayBuffer()));
  const buf = await file.arrayBuffer(), head = new Uint8Array(buf.slice(0, 4));
  if (head[0] === 0xd0 && head[1] === 0xcf) throw new Error('Format .xls lama (biner) tidak bisa dibaca. Buka di Excel lalu “Simpan sebagai” .xlsx atau .csv.');
  if (head[0] === 0x50 && head[1] === 0x4b) return xlsxRead(await unzip(buf));
  const txt = new TextDecoder('utf-8').decode(buf);
  if (/<table/i.test(txt)) { const d = new DOMParser().parseFromString(txt, 'text/html'); return [...d.querySelectorAll('tr')].map((tr) => [...tr.children].map((c) => c.textContent.trim())); }
  return impCsv(txt);
}
const impStr = (v) => String(v ?? '').replace(/ /g, ' ').trim();
const impNorm = (s) => impStr(s).toLowerCase().replace(/\b(kabupaten|kab|kota|provinsi|prov|administrasi)\b\.?/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
function impDate(v) { v = impStr(v); if (!v) return ''; let m;
  if (/^\d{5}(\.\d+)?$/.test(v)) { const t = Math.round((+v - 25569) * 864e5 / 6e4) * 6e4, d = new Date(t), z = (n) => String(n).padStart(2, '0'); return `${d.getUTCFullYear()}-${z(d.getUTCMonth() + 1)}-${z(d.getUTCDate())}T${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`; }
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/.exec(v))) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}T${(m[4] || '00').padStart(2, '0')}:${m[5] || '00'}`;
  if ((m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?:[ T](\d{1,2})[:.](\d{2}))?/.exec(v))) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}T${(m[4] || '00').padStart(2, '0')}:${m[5] || '00'}`; return ''; }
const impPct = (v) => { v = impStr(v); if (!v) return ''; if (/%/.test(v)) return v; const n = dnum(v); if (!n) return v; return (n <= 1 ? +(n * 100).toFixed(4) : n).toLocaleString('id-ID', { maximumFractionDigits: 4 }) + '%'; };
const impBool = (x) => x.gugur ? 'g' : x.menang ? 'm' : '';

/* rows(array 2D) → { items:[{prov,wil,...,pes:[]}], warn:[], map } */
function impParse(rows, p) {
  let hi = -1, map = {};
  for (let i = 0; i < Math.min(rows.length, 20); i++) { const m = {}, used = new Set();
    (rows[i] || []).forEach((c, j) => { const h = impStr(c); if (!h || /^no\.?$/i.test(h)) return; for (const [k, re] of IMP_RULES) if (!used.has(k) && re.test(h)) { m[k] = j; used.add(k); break; } });
    if (m.wil !== undefined && Object.keys(m).length >= 2) { hi = i; map = m; break; } }
  if (hi < 0) throw new Error('Baris judul kolom tidak ditemukan. Pastikan ada kolom “Kabupaten/Kota” (lihat “Unduh template”).');
  const g = (r, k) => (map[k] === undefined ? '' : impStr(r[map[k]])), warn = [], items = [], st = stList(), newSt = new Set();
  const provOf = (n) => { const k = impNorm(n), hit = allw().find((o) => impNorm(o.n) === k); return hit ? hit.p : ''; };
  const canon = (n) => { const k = impNorm(n), hit = allw().filter((o) => impNorm(o.n) === k); if (hit.length === 1) return hit[0]; const t = impStr(n); return { n: t, p: '' }; };
  let cur = null, last = '';
  for (let i = hi + 1; i < rows.length; i++) { const r = rows[i] || [], wn = g(r, 'wil'), pv = g(r, 'prov'); if (!r.some((c) => impStr(c))) continue;
    if (/^(total|jumlah)\b/i.test(impStr(r[map.wil] || r[map.nama] || r[0]))) continue;
    if (wn) { const key = impNorm(wn) + '|' + impNorm(pv);
      const diff = cur && key === last && [['lahan', 'lahan'], ['qty', 'qty'], ['hps', 'hps']].some(([k]) => g(r, k) && cur.f[k] && dnum(g(r, k)) !== dnum(cur.f[k])); /* wilayah sama tetapi angka berbeda = entri baru */
      if (!cur || key !== last || diff) { const c = canon(wn), nm = c.p && !/^(kabupaten|kota|kab)/i.test(wn) ? c.n : impStr(wn);
        cur = { wil: /^(kabupaten|kota|kab\.|administrasi)/i.test(nm) ? nm.replace(/^kab(\.\s*|\s+)/i, 'Kabupaten ') : nm, prov: pv ? (/^provinsi/i.test(pv) ? pv : 'Provinsi ' + pv) : c.p || '', pes: [], f: {}, line: i + 1 }; items.push(cur); last = key; }
      const sPes = map.pstat === undefined && /gugur|tolak|menang/i.test(g(r, 'status')); /* kolom “Status” polos berisi gugur/pemenang = status peserta */
      for (const k of ['jkom', 'lahan', 'qty', 'sat', 'status', 'hps', 'selesai', 'penawar']) if (!cur.f[k] && g(r, k) && !(k === 'status' && sPes)) cur.f[k] = g(r, k);
    } else if (!cur) { warn.push(`Baris ${i + 1}: tidak ada nama wilayah, dilewati.`); continue; }
    const nm = g(r, 'nama'); if (nm) { const ps = g(r, 'pstat') || (map.pstat === undefined && /gugur|tolak|menang/i.test(g(r, 'status')) ? g(r, 'status') : ''), ket = g(r, 'ket'), gugur = /gugur|tolak/i.test(ps), menang = !gugur && /pemenang|menang/i.test(ps);
      cur.pes.push({ id: uid(), rank: g(r, 'rank') ? String(Math.round(dnum(g(r, 'rank')))) : String(cur.pes.length + 1), nama: nm, lokasi: g(r, 'lokasi'), jenis: g(r, 'jprod') || 'PDN', tkdn: impPct(g(r, 'tkdn')), bmp: impPct(g(r, 'bmp')), jml: rpTot(g(r, 'jml') || ''), total: rpTot(g(r, 'total') || ''), gugur, menang, ket: ket || (gugur && ps && !/^(gugur|ditolak|tolak)/i.test(ps) ? ps : '') }); } }
  items.forEach((it) => { const f = it.f, sx = f.status; if (sx) { const hit = st.find((x) => x.toLowerCase() === sx.toLowerCase()) || st.find((x) => x.toLowerCase().includes(sx.toLowerCase()) || sx.toLowerCase().includes(x.toLowerCase())); if (hit) f.status = hit; else newSt.add(sx); } });
  if (newSt.size) warn.push('Status baru ditambahkan ke daftar status: ' + [...newSt].join(', ') + '.');
  const noProv = items.filter((x) => !x.prov).length; if (noProv) warn.push(`${noProv} wilayah tanpa provinsi (nama tidak dikenali / kolom Provinsi kosong) — dapat diisi manual di aplikasi.`);
  return { items, warn, map, newSt: [...newSt] };
}

function impApply(p, res, mode) {
  const usedW = new Set(), have = (r) => { const x = p.wil.find((x) => !usedW.has(x.id) && impNorm(x.wil) === impNorm(r.wil) && (!x.prov || !r.prov || impNorm(x.prov) === impNorm(r.prov))); if (x) usedW.add(x.id); return x; }; /* wilayah kembar dicocokkan satu per satu */
  if (mode === 'replace') p.wil = [];
  let add = 0, upd = 0, pes = 0;
  if (res.newSt.length) D.statusList = [...stList(), ...res.newSt.filter((x) => !stList().includes(x))];
  for (const it of res.items) { let r = have(it), f = it.f;
    if (!r) { r = { id: uid(), prov: it.prov, wil: it.wil, lahan: '', qty: '', sat: 'Kg', status: stList()[0], selesai: '', penawar: '' }; p.wil.push(r); usedW.add(r.id); add++; } else upd++;
    if (f.jkom) r.jenis = f.jkom; if (f.lahan) r.lahan = fnum(f.lahan); if (f.qty) r.qty = fnum(f.qty); if (f.sat) r.sat = f.sat; if (f.status) r.status = f.status;
    if (f.hps) r.hps = rpTot(f.hps); if (f.selesai) r.selesai = impDate(f.selesai); if (f.penawar) r.penawar = String(Math.round(dnum(f.penawar)));
    if (it.prov && !r.prov) r.prov = it.prov;
    if (it.pes.length) { it.pes.forEach((x) => (x.jml = x.jml || (r.qty ? rpTot(r.qty) : ''))); r.pes = it.pes; pes += it.pes.length; if (!f.penawar) r.penawar = String(it.pes.filter((x) => !x.gugur).length || it.pes.length); }
  }
  return { add, upd, pes };
}

function impTemplate() {
  const ex = [[1, 'Provinsi Jambi', 'Kabupaten Tebo', 'Benih Padi', '1.250,5', '1.000', 'Kg', 'Evaluasi Penawaran', '2.500.000.000,00', '2026-12-15 16:00', 2, 1, 'CV ENAM PURNAMA', 'KOTA BANDA ACEH', 'PDN', '94,74%', '0,00%', '40.370,00', '2.262.940.350,00', '', 'Pemenang', ''],
    [1, 'Provinsi Jambi', 'Kabupaten Tebo', 'Benih Padi', '1.250,5', '1.000', 'Kg', 'Evaluasi Penawaran', '2.500.000.000,00', '2026-12-15 16:00', 2, 2, 'PT SINAR TANI', 'KOTA JAMBI', 'PDN', '80%', '0%', '40.370,00', '2.400.000.000,00', '', 'Gugur', 'Tidak melampirkan sertifikat'],
    [2, 'Provinsi Riau', 'Kota Pekanbaru', 'Benih Padi', '10', '5', 'Ton', 'Draft Paket', '', '', '', '', '', '', '', '', '', '', '', '', '', '']];
  const cell = (c) => `<td style="mso-number-format:'\\@'">${esc(c ?? '')}</td>`;
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border=1><tr>${IMP_H.map((h) => `<th style="background:#dbe4ff">${esc(h)}</th>`).join('')}</tr>${ex.map((r) => `<tr>${r.map(cell).join('')}</tr>`).join('')}</table></body></html>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + html], { type: 'application/vnd.ms-excel;charset=utf-8' })); a.download = 'Template Impor Monitoring.xls'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function imporMon(p, done) {
  let res = null;
  const m = modal(`<h3>Impor Excel · ${esc(p.nama || 'paket')}</h3>
  <p class=muted>Unggah <b>.xlsx</b> / <b>.csv</b> berisi semua wilayah dan peserta kompetisinya. Satu baris = satu peserta; wilayah yang sama diulang atau cukup dikosongkan pada baris peserta berikutnya. Kolom dikenali dari judulnya (urutan bebas): ${IMP_H.filter((x) => x !== 'No' && !/%/.test(x)).map(esc).join(', ')}. Format sama dengan tombol ⇩ Excel, jadi bisa diekspor → diubah → diimpor lagi. <a id=imt>Unduh template</a></p>
  <input type=file id=imf accept=".xlsx,.xlsm,.csv,.txt,.xls,.html,.htm"><div id=imr style="margin:10px 0"></div>
  <div id=imo style="display:none"><label>Cara impor</label><select id=imm><option value=merge>Gabungkan — perbarui wilayah yang sudah ada (cocok nama), tambah yang baru</option><option value=replace>Ganti semua wilayah paket ini dengan isi file</option></select></div>
  <p style="text-align:right"><button class=btn id=imc>Batal</button> <button class="btn p" id=imk disabled>Impor</button></p>`);
  $('#imt').onclick = impTemplate; $('#imc').onclick = () => m.remove();
  $('#imf').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const box = $('#imr'); box.textContent = 'Membaca…'; res = null; $('#imk').disabled = true; $('#imo').style.display = 'none';
    try { res = impParse(await impRead(f), p); const n = res.items.length, np = res.items.reduce((a, x) => a + x.pes.length, 0), ex = res.items.filter((x) => p.wil.some((y) => impNorm(y.wil) === impNorm(x.wil))).length;
      box.innerHTML = `<div style="background:#e8f7ee;border:1px solid #9fd7b3;border-radius:10px;padding:10px 12px"><b>${n}</b> wilayah, <b>${np}</b> peserta terbaca dari <i>${esc(f.name)}</i> (${ex} sudah ada di paket, ${n - ex} baru).</div>
      <div class=tw style="max-height:210px;overflow:auto;margin-top:8px"><table class=mt><thead><tr><th>PROVINSI</th><th>WILAYAH</th><th>STATUS</th><th>QTY</th><th>HPS</th><th>PESERTA</th></tr></thead><tbody>${res.items.slice(0, 60).map((x) => `<tr><td>${esc(x.prov)}</td><td>${esc(x.wil)}</td><td>${esc(x.f.status || '')}</td><td>${esc(x.f.qty || '')} ${esc(x.f.sat || '')}</td><td>${esc(x.f.hps || '')}</td><td class=c>${x.pes.length}</td></tr>`).join('')}</tbody></table></div>${n > 60 ? `<p class=muted>… dan ${n - 60} wilayah lainnya.</p>` : ''}
      ${res.warn.length ? `<div style="color:#8a5a00;margin-top:6px">${res.warn.slice(0, 8).map((w) => '⚠ ' + esc(w)).join('<br>')}</div>` : ''}`;
      if (n) { $('#imk').disabled = false; $('#imo').style.display = ''; } else box.innerHTML += '<p>Tidak ada wilayah yang terbaca.</p>';
    } catch (er) { box.innerHTML = `<div style="color:#b3261e">${esc(er.message)}</div>`; } };
  $('#imk').onclick = () => { const mode = $('#imm').value; if (mode === 'replace' && !confirm('Semua wilayah & peserta lama di paket ini akan diganti. Lanjutkan?')) return;
    const r = impApply(p, res, mode); dirty(); m.remove(); done(); alert(`Impor selesai: ${r.add} wilayah baru, ${r.upd} diperbarui, ${r.pes} peserta.`); };
}

/* sisipkan tombol di toolbar Monitoring */
const _monDetail0 = monDetail;
monDetail = function () { _monDetail0.apply(this, arguments);
  const x = document.getElementById('mxl'); if (!x || document.getElementById('mim')) return;
  const b = document.createElement('button'); b.className = 'btn'; b.id = 'mim'; b.textContent = '⇧ Impor Excel'; b.title = 'Impor semua wilayah dan peserta dari Excel/CSV';
  b.onclick = () => imporMon(pkt(), () => monDetail()); x.before(b); };
