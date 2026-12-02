import { db, init, me, alive, send } from '../lib/s.js';

// Register nomor surat bersama. Kunci (tahun, nomor) bersifat unik di database,
// sehingga dua orang tidak mungkin memegang nomor yang sama walau menekan tombol bersamaan.
const F = ['tgl', 'pic', 'perihal', 'paket', 'lokasi', 'tpl', 'lid'];
const clean = (s, n = 200) => String(s ?? '').slice(0, n);
const FREE = "COALESCE(lid,'')='' AND COALESCE(perihal,'')='' AND COALESCE(paket,'')=''"; // nomor siap pakai (belum dipakai surat)
// Rentang: "4890-4898", "4890-4898, 4900, 4905-4907". Mengembalikan daftar nomor unik (maks. 1000).
function parseRange(t) {
  const out = new Set();
  for (const part of String(t || '').split(/[,;\n]+/)) {
    const m = /^\s*(\d{1,7})(?:\s*(?:[-–—]|s\/d|sd|sampai)\s*(\d{1,7}))?\s*$/i.exec(part);
    if (!m) { if (part.trim()) throw new Error('Format rentang tidak dikenali: "' + part.trim() + '". Contoh: 4890-4898'); continue; }
    const a = +m[1], b = m[2] ? +m[2] : a;
    if (b < a) throw new Error(`Rentang terbalik: ${a}-${b}`);
    if (b - a > 999) throw new Error('Satu rentang maksimal 1000 nomor');
    for (let n = a; n <= b; n++) { if (n > 0) out.add(n); if (out.size > 1000) throw new Error('Maksimal 1000 nomor sekali tambah'); }
  }
  return [...out].sort((x, y) => x - y);
}
const rowOut = (r) => ({ y: Number(r.y), no: Number(r.no), tgl: r.tgl || '', pic: r.pic || '', perihal: r.perihal || '', paket: r.paket || '', lokasi: r.lokasi || '', tpl: r.tpl || '', lid: r.lid || '', by: r.by || '', ts: Number(r.ts) || 0 });

export default async function handler(req, res) {
  try {
    await init();
    await db.execute('CREATE TABLE IF NOT EXISTS nomor(y INTEGER, no INTEGER, tgl TEXT, pic TEXT, perihal TEXT, paket TEXT, lokasi TEXT, tpl TEXT, lid TEXT, by TEXT, ts INTEGER, PRIMARY KEY(y,no))');
    const u = await alive(me(req));
    if (!u) return send(res, 401, { error: 'Belum masuk' });
    const q = req.query || {}, b = req.body || {};
    const y = Number(q.y || b.y) || new Date().getFullYear();
    const ur = (await db.execute({ sql: 'SELECT name,admin FROM users WHERE id=?', args: [u.id] })).rows[0] || {};
    const who = ur.name || '', isAdmin = Number(ur.admin) === 1;
    const vals = () => F.map((k) => clean(b[k]));

    if (req.method === 'GET') {
      const r = await db.execute({ sql: 'SELECT * FROM nomor WHERE y=? ORDER BY no', args: [y] });
      return send(res, 200, { y, rows: r.rows.map(rowOut) });
    }
    if (req.method === 'POST' && b.range != null) {
      if (!isAdmin) return send(res, 403, { error: 'Hanya admin yang dapat menambah rentang nomor. Pilih nomor yang sudah disediakan admin.' });
      // Tambah nomor sesuai rentang (tidak mengunci urutan; nomor yang sudah ada dilewati)
      let list; try { list = parseRange(b.range); } catch (e) { return send(res, 400, { error: e.message }); }
      if (!list.length) return send(res, 400, { error: 'Rentang nomor kosong' });
      const base = { y, tgl: clean(b.tgl), pic: clean(b.pic), who, ts: Date.now() };
      const rs = await db.batch(list.map((no) => ({ sql: 'INSERT OR IGNORE INTO nomor(y,no,tgl,pic,perihal,paket,lokasi,tpl,lid,by,ts) VALUES(?,?,?,?,?,?,?,?,?,?,?)', args: [y, no, base.tgl, base.pic, '', '', '', '', '', who, base.ts] })));
      const added = rs.reduce((n, r) => n + (r.rowsAffected || 0), 0);
      return send(res, 200, { added, skipped: list.length - added, total: list.length, from: list[0], to: list[list.length - 1] });
    }
    if (req.method === 'POST' && b.pool) {
      // Klaim nomor kosong terkecil dari kumpulan (atomik). Bila kumpulan habis: lanjut ke nomor terbesar + 1.
      const v = vals();
      const r = await db.execute({ sql: `UPDATE nomor SET tgl=?, pic=CASE WHEN ?<>'' THEN ? ELSE pic END, perihal=?, paket=?, lokasi=?, tpl=?, lid=?, by=?, ts=? WHERE y=? AND no=(SELECT MIN(no) FROM nomor WHERE y=? AND ${FREE}) AND ${FREE} RETURNING no`, args: [v[0], v[1], v[1], v[2], v[3], v[4], v[5], v[6], who, Date.now(), y, y] });
      if (r.rows.length) { const no = Number(r.rows[0].no); return send(res, 200, { row: rowOut((await db.execute({ sql: 'SELECT * FROM nomor WHERE y=? AND no=?', args: [y, no] })).rows[0]), pool: 1 }); }
    }
    if (req.method === 'POST') {
      // Ambil nomor berikutnya (atau nomor tertentu bila b.no diisi). Satu permintaan = satu nomor.
      const want = Number(b.no) || 0;
      for (let i = 0; i < 8; i++) {
        let no = want;
        if (!no) { const m = (await db.execute({ sql: 'SELECT MAX(no) m FROM nomor WHERE y=?', args: [y] })).rows[0]; no = (Number(m.m) || 0) + 1; }
        try {
          await db.execute({ sql: 'INSERT INTO nomor(y,no,tgl,pic,perihal,paket,lokasi,tpl,lid,by,ts) VALUES(?,?,?,?,?,?,?,?,?,?,?)', args: [y, no, ...vals(), who, Date.now()] });
          return send(res, 200, { row: rowOut((await db.execute({ sql: 'SELECT * FROM nomor WHERE y=? AND no=?', args: [y, no] })).rows[0]) });
        } catch (e) {
          if (!/UNIQUE|PRIMARY|constraint/i.test(String(e.message))) throw e;
          const r = (await db.execute({ sql: 'SELECT * FROM nomor WHERE y=? AND no=?', args: [y, no] })).rows[0];
          // Nomor itu milik surat yang sama: anggap berhasil. Bila milik surat lain dan nomor diminta spesifik: tolak.
          if (want) return r && b.lid && r.lid === b.lid ? send(res, 200, { row: rowOut(r) }) : send(res, 409, { error: `Nomor ${no} sudah dipakai${r?.by ? ' oleh ' + r.by : ''}`, row: r && rowOut(r) });
          // nomor otomatis bentrok: ulangi dengan nomor berikutnya
        }
      }
      return send(res, 409, { error: 'Nomor sedang diperebutkan, coba lagi' });
    }
    if (req.method === 'PUT') {
      const no = Number(b.no);
      if (!no) return send(res, 400, { error: 'Nomor kosong' });
      const sets = [], args = [];
      for (const k of F) if (k in b) { sets.push(k + '=?'); args.push(clean(b[k])); }
      if (!sets.length) return send(res, 400, { error: 'Tidak ada perubahan' });
      // claim: hanya boleh bila nomor masih kosong atau sudah milik surat yang sama (mencegah rebutan)
      const guard = b.claim ? ` AND (${FREE} OR COALESCE(lid,'')=?)` : '';
      const r = await db.execute({ sql: `UPDATE nomor SET ${sets.join(',')},ts=? WHERE y=? AND no=?${guard}`, args: [...args, Date.now(), y, no, ...(b.claim ? [clean(b.lid)] : [])] });
      if (r.rowsAffected) return send(res, 200, { ok: 1 });
      if (b.claim) { const x = (await db.execute({ sql: 'SELECT by FROM nomor WHERE y=? AND no=?', args: [y, no] })).rows[0]; if (x) return send(res, 409, { error: `Nomor ${no} sudah dipakai${x.by ? ' oleh ' + x.by : ''}. Pilih nomor lain.` }); }
      return send(res, 404, { error: 'Nomor tidak ada di register' });
    }
    if (req.method === 'DELETE' && (q.free || b.free)) {
      if (!isAdmin) return send(res, 403, { error: 'Hanya admin yang dapat mereset nomor.' });
      // Reset: hapus semua nomor yang belum terpakai pada tahun ini, sisakan yang sudah terpakai saja
      const r = await db.execute({ sql: `DELETE FROM nomor WHERE y=? AND ${FREE}`, args: [y] });
      return send(res, 200, { removed: r.rowsAffected || 0 });
    }
    if (req.method === 'DELETE' && (q.range || b.range)) {
      // Hapus rentang nomor yang sudah ditambahkan; nomor yang sudah terpakai surat tidak ikut terhapus
      if (!isAdmin) return send(res, 403, { error: 'Hanya admin yang dapat menghapus nomor dari register.' });
      let list; try { list = parseRange(q.range || b.range); } catch (e) { return send(res, 400, { error: e.message }); }
      const rs = await db.batch(list.map((no) => ({ sql: `DELETE FROM nomor WHERE y=? AND no=? AND ${FREE}`, args: [y, no] })));
      const removed = rs.reduce((n, r) => n + (r.rowsAffected || 0), 0);
      return send(res, 200, { removed, skipped: list.length - removed, total: list.length });
    }
    if (req.method === 'DELETE') {
      const no = Number(q.no || b.no);
      // own=1: surat melepas nomornya sendiri (nomor yang dibuat otomatis). Selain itu hanya admin, dan hanya nomor yang belum terpakai.
      if (!q.own && !b.own) {
        if (!isAdmin) return send(res, 403, { error: 'Hanya admin yang dapat menghapus nomor dari register.' });
        const r = await db.execute({ sql: `DELETE FROM nomor WHERE y=? AND no=? AND ${FREE}`, args: [y, no] });
        return r.rowsAffected ? send(res, 200, { ok: 1 }) : send(res, 409, { error: 'Nomor sudah terpakai surat, tidak bisa dihapus.' });
      }
      await db.execute({ sql: 'DELETE FROM nomor WHERE y=? AND no=?', args: [y, no] });
      return send(res, 200, { ok: 1 });
    }
    return send(res, 405, { error: 'Metode tidak didukung' });
  } catch (e) { return send(res, 500, { error: 'Kesalahan server: ' + e.message }); }
}
