import { db, init, me, alive, send } from '../lib/s.js';

// Register nomor surat bersama. Kunci (tahun, nomor) bersifat unik di database,
// sehingga dua orang tidak mungkin memegang nomor yang sama walau menekan tombol bersamaan.
const F = ['tgl', 'pic', 'perihal', 'paket', 'lokasi', 'tpl', 'lid'];
const clean = (s, n = 200) => String(s ?? '').slice(0, n);
const rowOut = (r) => ({ y: Number(r.y), no: Number(r.no), tgl: r.tgl || '', pic: r.pic || '', perihal: r.perihal || '', paket: r.paket || '', lokasi: r.lokasi || '', tpl: r.tpl || '', lid: r.lid || '', by: r.by || '', ts: Number(r.ts) || 0 });

export default async function handler(req, res) {
  try {
    await init();
    await db.execute('CREATE TABLE IF NOT EXISTS nomor(y INTEGER, no INTEGER, tgl TEXT, pic TEXT, perihal TEXT, paket TEXT, lokasi TEXT, tpl TEXT, lid TEXT, by TEXT, ts INTEGER, PRIMARY KEY(y,no))');
    const u = await alive(me(req));
    if (!u) return send(res, 401, { error: 'Belum masuk' });
    const q = req.query || {}, b = req.body || {};
    const y = Number(q.y || b.y) || new Date().getFullYear();
    const who = (await db.execute({ sql: 'SELECT name FROM users WHERE id=?', args: [u.id] })).rows[0]?.name || '';
    const vals = () => F.map((k) => clean(b[k]));

    if (req.method === 'GET') {
      const r = await db.execute({ sql: 'SELECT * FROM nomor WHERE y=? ORDER BY no', args: [y] });
      return send(res, 200, { y, rows: r.rows.map(rowOut) });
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
      const r = await db.execute({ sql: `UPDATE nomor SET ${sets.join(',')},ts=? WHERE y=? AND no=?`, args: [...args, Date.now(), y, no] });
      return r.rowsAffected ? send(res, 200, { ok: 1 }) : send(res, 404, { error: 'Nomor tidak ada di register' });
    }
    if (req.method === 'DELETE') {
      const no = Number(q.no || b.no);
      await db.execute({ sql: 'DELETE FROM nomor WHERE y=? AND no=?', args: [y, no] });
      return send(res, 200, { ok: 1 });
    }
    return send(res, 405, { error: 'Metode tidak didukung' });
  } catch (e) { return send(res, 500, { error: 'Kesalahan server: ' + e.message }); }
}
