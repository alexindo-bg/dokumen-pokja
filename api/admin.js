import crypto from 'node:crypto';
import { db, init, me, alive, hashPw, send } from '../lib/s.js';

// Kelola kode referral (hanya admin = pengguna pertama yang mendaftar).
export default async function handler(req, res) {
  try {
    await init();
    const u = await alive(me(req));
    if (!u || !u.admin) return send(res, 403, { error: 'Khusus admin' });
    const adm = (await db.execute({ sql: 'SELECT admin FROM users WHERE id=?', args: [u.id] })).rows[0];
    if (!adm || !Number(adm.admin)) return send(res, 403, { error: 'Khusus admin' });
    // Kelola login pengguna: daftar, reset sandi (sandi sementara), dan keluarkan dari semua perangkat.
    if (req.query.a === 'users') {
      const b = req.body || {}, id = Number(b.id);
      if (req.method === 'POST') {
        const t = (await db.execute({ sql: 'SELECT id,name FROM users WHERE id=?', args: [id] })).rows[0];
        if (!t) return send(res, 404, { error: 'Pengguna tidak ditemukan' });
        if (b.act === 'logout') { await db.execute({ sql: 'UPDATE users SET revoked=? WHERE id=?', args: [Date.now(), id] }); return send(res, 200, { ok: 1 }); }
        if (b.act === 'profile') { // admin mengubah nama, NIP, email, dan peran pengguna
          const name = String(b.name || '').trim(), nip = String(b.nip || '').replace(/[^\d]/g, ''), mail = String(b.email || '').trim().toLowerCase();
          if (!name) return send(res, 400, { error: 'Nama lengkap wajib diisi.' });
          if (mail && !/^\S+@\S+\.\S+$/.test(mail)) return send(res, 400, { error: 'Email tidak valid.' });
          const peran = ['pokja', 'ppk'].includes(b.peran) ? b.peran : 'pokja';
          try { await db.execute({ sql: 'UPDATE users SET name=?,nip=?,peran=?' + (mail ? ',email=?' : '') + ' WHERE id=?', args: mail ? [name, nip, peran, mail, id] : [name, nip, peran, id] }); }
          catch { return send(res, 409, { error: 'Email sudah dipakai pengguna lain.' }); }
          return send(res, 200, { ok: 1, user: { id, name, nip, peran } });
        }
        if (b.act === 'reset') {
          const pw = String(b.password || '').trim() || crypto.randomBytes(5).toString('base64url').replace(/[^A-Za-z0-9]/g, 'x').slice(0, 8) + crypto.randomInt(10, 99);
          if (pw.length < 8) return send(res, 400, { error: 'Sandi minimal 8 karakter.' });
          const salt = crypto.randomBytes(16).toString('hex');
          await db.execute({ sql: 'UPDATE users SET salt=?,hash=?,revoked=? WHERE id=?', args: [salt, hashPw(pw, salt), Date.now(), id] });
          return send(res, 200, { ok: 1, password: pw });
        }
        return send(res, 400, { error: 'Aksi tidak dikenal' });
      }
      const rows = (await db.execute('SELECT id,name,email,nip,peran,admin FROM users ORDER BY id')).rows;
      return send(res, 200, { users: rows.map((r) => ({ id: Number(r.id), name: r.name, email: r.email, nip: r.nip || '', peran: r.peran || '', admin: Number(r.admin) })) });
    }
    if (req.method === 'POST') {
      const b = req.body || {};
      const code = String(b.code || '').trim().toUpperCase() || crypto.randomBytes(4).toString('hex').toUpperCase();
      await db.execute({ sql: 'INSERT OR REPLACE INTO refs(code,max,used) VALUES(?,?,COALESCE((SELECT used FROM refs WHERE code=?),0))', args: [code, Math.max(1, +b.max || 1), code] });
    }
    if (req.method === 'DELETE') await db.execute({ sql: 'DELETE FROM refs WHERE code=?', args: [String(req.query.code || '')] });
    const rows = (await db.execute('SELECT code,max,used FROM refs ORDER BY rowid DESC')).rows;
    return send(res, 200, { refs: rows.map((r) => ({ code: r.code, max: Number(r.max), used: Number(r.used) })) });
  } catch (e) { return send(res, 500, { error: 'Kesalahan server: ' + e.message }); }
}
