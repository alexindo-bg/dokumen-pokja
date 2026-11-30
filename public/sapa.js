/* Sapaan Beranda yang lebih santai & beragam + karakter yang bisa bergerak dan berbicara.
   Pilihan gerakan/ucapan disimpan per perangkat (localStorage) dan diatur di Pengaturan › Profil & Tampilan. */
(function () {
  const ls = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const MOTIONS = [['diam', 'Diam'], ['napas', 'Bernapas'], ['melayang', 'Melayang'], ['goyang', 'Goyang'], ['melompat', 'Melompat'], ['berputar', 'Berputar'], ['kursor', 'Ikuti kursor'], ['acak', 'Acak']];
  const TONES = [['campur', 'Campur'], ['s', 'Santai'], ['m', 'Semangat'], ['l', 'Lucu'], ['t', 'Tips aplikasi']];
  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
  const motion = () => ls.get('chm', reduce() ? 'diam' : 'napas'), speech = () => ls.get('chs', '1') === '1', tone = () => ls.get('cht', 'campur');

  /* ---------- kumpulan kata ---------- */
  const TITLE = {
    dini: ['Belum tidur, {n}? 🌙', 'Masih melek aja nih, {n}', 'Halo {n}, malam banget ya', 'Jam segini masih kerja? Salut, {n}', 'Ssst… sudah larut, {n} 🌌', 'Hai {n}, kopi atau tidur?', 'Dini hari produktif ya, {n}?', 'Eh {n}, masih di sini?'],
    pagi: ['Pagi, {n}! ☀️', 'Selamat pagi, {n}!', 'Hai {n}, pagi yang cerah ya', 'Semangat pagi, {n}!', 'Pagi {n}! Sudah sarapan belum?', 'Bangun pagi, langsung gas ya, {n}', 'Halo {n}, siap mulai hari ini?', 'Pagi-pagi udah rajin, {n} 👏', 'Selamat datang kembali, {n}!', 'Mulai hari dengan senyum dulu, {n} 😊'],
    siang: ['Siang, {n}! 🌤️', 'Halo {n}, udah makan siang belum?', 'Hai {n}, tetap semangat ya', 'Siang-siang gini enaknya ngopi, {n}', 'Selamat siang, {n}!', 'Setengah hari udah lewat nih, {n}', 'Jangan lupa istirahat sebentar, {n}', 'Eh {n}! Gimana kerjaan hari ini?'],
    sore: ['Sore, {n}! 🌇', 'Halo {n}, sore yang tenang ya', 'Hai {n}, tinggal sedikit lagi!', 'Sore-sore, ngeteh dulu yuk, {n}', 'Selamat sore, {n}!', 'Hampir waktunya pulang nih, {n}', 'Sore {n}! Yang penting dirampungkan dulu ya', 'Santai tapi pasti, {n} 💪'],
    malam: ['Malam, {n}! 🌙', 'Halo {n}, selamat malam', 'Hai {n}, masih ada yang dikerjakan?', 'Malam {n}! Jangan lupa istirahat ya', 'Udah makan malam belum, {n}?', 'Selamat malam, {n}. Tarik napas dulu 🍵', 'Malam-malam masih rajin, {n} ✨', 'Eh {n}, lembur ya? Semangat!'],
  };
  const DAYT = { 1: ['Senin lagi, {n}! Pelan-pelan tapi pasti 💪', 'Awal pekan nih, {n}. Yuk mulai ringan dulu'], 5: ['Hari Jumat, {n}! Dikit lagi weekend 🎉', 'Jumat berkah, {n}! Semangat ya'], 6: ['Sabtu masih kerja, {n}? Hebat 🙌', 'Akhir pekan, {n}. Jangan lupa istirahat ya'], 0: ['Minggu-minggu gini masih kerja, {n}? Salut 🙌', 'Hari Minggu, {n}. Santai aja ya, jangan dipaksa'] };
  const SUB = {
    dini: ['s|Jangan lupa tidur ya, kerjaan bisa nunggu.', 'm|Kalau harus begadang, semoga lancar jaya!', 'l|Aku temenin ya, tapi aku nggak bisa bikin kopi ☕', 's|Apa yang mau kita selesaikan?', 't|Data tersimpan otomatis, kamu bisa istirahat kapan saja.'],
    pagi: ['s|Mau mulai dari mana pagi ini?', 's|Kopi udah siap? Kita mulai pelan-pelan.', 'm|Hari ini pasti lancar, yuk tuntaskan satu per satu!', 'l|Kerjaan lagi nungguin kamu, tapi dia sabar kok 😄', 't|Cek “Perlu perhatian” di bawah buat tahu mana yang duluan.', 's|Apa yang mau kita rapikan pagi ini?'],
    siang: ['s|Mau lanjut apa setelah ini?', 's|Jangan lupa makan siang ya, nanti lemas.', 'm|Setengah hari lagi, tetap semangat!', 'l|Ngantuk? Wajar. Aku juga 😴', 't|Butuh cepat? Tekan Ctrl+K lalu ketik apa saja.', 's|Ada yang perlu dikerjakan siang ini?'],
    sore: ['s|Apa yang mau dirampungkan sebelum pulang?', 's|Sedikit lagi, lalu istirahat.', 'm|Waktunya finishing! Tuntaskan yang penting dulu.', 'l|Jam pulang makin dekat, fokus makin… ya begitulah 😆', 't|Cek lonceng pengingat sebelum pulang biar nggak ada yang kelewat.', 's|Yuk beresin yang masih nyangkut hari ini.'],
    malam: ['s|Ada yang masih mau diselesaikan malam ini?', 's|Kalau udah capek, simpan dulu — datanya aman kok.', 'm|Sedikit lagi, habis itu istirahat total!', 'l|Malam-malam gini cuma kita berdua yang melek 🌚', 't|Perubahan tersimpan otomatis, tenang aja.', 's|Pelan-pelan aja, nggak usah dipaksa.'],
  };
  const SAY = [
    's|Pelan-pelan aja, yang penting kelar.', 's|Satu per satu ya, nggak usah buru-buru.', 's|Kerjaan banyak? Tarik napas dulu…', 's|Udah minum air putih belum? 💧', 's|Regangkan badan sebentar yuk 🙆', 's|Kamu udah melakukan yang terbaik hari ini.', 's|Istirahat itu bagian dari kerja lho.', 's|Duduknya jangan membungkuk ya 😄', 's|Mata capek? Lihat yang jauh selama 20 detik dulu 👀', 's|Hari yang bagus buat menyelesaikan satu hal kecil.',
    'm|Gas terus, kamu pasti bisa! 🔥', 'm|Satu surat selesai = satu beban berkurang!', 'm|Tinggal dikit lagi, ayo tuntaskan! 💪', 'm|Progres kecil tetap progres!', 'm|Kamu keren, jangan lupa itu ✨', 'm|Target hari ini? Tuntaskan satu dulu!', 'm|Konsisten itu kuncinya, bukan ngebut.', 'm|Hari ini dicicil, besok tinggal senyum.',
    'l|Aku cuma emoji, tapi aku percaya sama kamu 😎', 'l|Kalau lembur, minimal ada camilan ya 🍪', 'l|Dokumen rapi, hati tenang, dompet… ya gitu deh 😅', 'l|Psst, aku juga lagi pura-pura sibuk nih 🤫', 'l|Aku nggak bisa ngetik, tapi bisa nyemangatin 🙌', 'l|Kopi: bahan bakar para Pokja ☕', 'l|Jangan lupa kedip ya, dari tadi aku perhatiin 👁️', 'l|Kalau bingung, klik aku lagi. Nggak membantu sih, tapi lucu 😂',
    't|Tekan Ctrl+K buat cari paket, surat, atau wilayah secepat kilat ⚡', 't|Tekan tanda ? buat lihat semua pintasan keyboard.', 't|Salah ubah di Monitoring? Ctrl+Z langsung balikin.', 't|Monitoring bisa diisi dari Excel lewat tombol Impor Excel 📥', 't|Tab Peta di Monitoring nampilin semua wilayah lengkap dengan popup 🗺️', 't|Klik wilayah di “Perlu perhatian” buat langsung loncat ke barisnya.', 't|Ganti karakter dan gerakanku di Pengaturan › Profil ya 🐾', 't|Mode gelap ada di pojok kanan atas ☾', 't|Tekan G lalu M buat langsung ke Monitoring.',
  ];
  const EMO = { dini: '🧑‍💻', pagi: '🙋', siang: '🧑‍💼', sore: '🚶', malam: '🧘' };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const parse = (x) => ({ k: x.slice(0, 1), t: x.slice(2) });
  const byTone = (arr) => { const tn = tone(), all = arr.map(parse), f = tn === 'campur' ? all : all.filter((x) => x.k === tn); return (f.length ? f : all); };

  /* ---------- sapaan ---------- */
  const GS = window.GS2 = {};
  function context() {
    const today0 = new Date(); today0.setHours(0, 0, 0, 0); const tm = today0.getTime() + 864e5;
    const dl = (D.mpk || []).flatMap((p) => p.wil || []).filter((r) => r.selesai && !/batal|gagal|selesai|penetapan|pembuktian|evaluasi/i.test(r.status || '') && (() => { const d = new Date(r.selesai); return !isNaN(d) && d >= today0 && d < tm; })()).length;
    const nb = (D.surat || []).filter((s) => TPL[s.tpl] && !TPL[s.tpl].nonum && !s.no).length, a = [];
    if (dl) a.push(`Ada ${dl} penawaran yang ditutup hari ini — cek Monitoring ya ⏰`);
    if (nb) a.push(`${nb} surat belum bernomor, yuk dirapikan dulu 📝`);
    return a;
  }
  greet = function (name) {
    const h = new Date().getHours(), k = h < 4 ? 'dini' : h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18 ? 'sore' : 'malam', dow = new Date().getDay(), n = esc(name);
    const g = GS[k] ||= { t: Math.random() < 0.35 && DAYT[dow] ? pick(DAYT[dow]) : pick(TITLE[k]), ctx: Math.random() < 0.6 };
    const c = context(), tn = tone();
    let s = g.ctx && c.length ? c[0] : null; if (!s) { const p = byTone(SUB[k]); g.s = g.s && p.some((x) => x.t === g.s) ? g.s : pick(p).t; s = g.s; }
    return { e: EMO[k], s, t: g.t.replace('{n}', n) };
  };

  /* ---------- CSS gerakan ---------- */
  const css = document.createElement('style'); css.textContent = `
.ch3 .chi{display:inline-block;transform-origin:50% 90%;cursor:pointer;will-change:transform;-webkit-tap-highlight-color:transparent}
.m-napas .chi{animation:chN 4s ease-in-out infinite}.m-melayang .chi{animation:chF 3.4s ease-in-out infinite}.m-goyang .chi{animation:chG 1.8s ease-in-out infinite}.m-melompat .chi{animation:chJ 1.5s ease-in-out infinite}.m-berputar .chi{animation:chR 5s ease-in-out infinite}
.m-kursor .chi{transform:translate(var(--dx,0px),var(--dy,0px)) rotate(var(--rt,0deg));transition:transform .18s ease-out}
.ch3 .chi.act-goyang{animation:chG .9s ease-in-out 2}.ch3 .chi.act-melompat{animation:chJ .7s ease-in-out 2}.ch3 .chi.act-berputar{animation:chR 1.2s ease-in-out 1}.ch3 .chi.act-melayang{animation:chF 1.6s ease-in-out 2}.ch3 .chi.act-hop{animation:chJ .55s ease-out 1}
@keyframes chN{0%,100%{transform:scale(1,1)}50%{transform:scale(1.035,.97)}}@keyframes chF{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
@keyframes chG{0%,100%{transform:rotate(0)}25%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}}@keyframes chJ{0%,100%{transform:translateY(0) scale(1,1)}12%{transform:translateY(0) scale(1.08,.9)}45%{transform:translateY(-34px) scale(.96,1.05)}80%{transform:translateY(0) scale(1.06,.93)}}
@keyframes chR{0%,55%{transform:rotate(0)}100%{transform:rotate(360deg)}}
.chb{position:absolute;right:34px;bottom:172px;max-width:min(260px,70%);background:#fff;color:#1c2333;border-radius:18px;padding:11px 15px;font-size:14px;line-height:1.45;box-shadow:0 8px 24px #1f2f6a26;border:1px solid var(--soft2,#cfdcff);z-index:6;animation:chbIn .3s ease-out}
.chb:after{content:"";position:absolute;right:62px;bottom:-8px;width:14px;height:14px;background:#fff;border-right:1px solid var(--soft2,#cfdcff);border-bottom:1px solid var(--soft2,#cfdcff);transform:rotate(45deg)}
[data-mode=dark] .chb{background:#2a3144;color:#eef1f8}[data-mode=dark] .chb:after{background:#2a3144}
@keyframes chbIn{from{opacity:0;transform:translateY(8px) scale(.94)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.chi{animation:none!important}}
.chc .pv{position:relative;height:200px;border-radius:18px;background:var(--f,#f3f6fc);overflow:hidden;margin:6px 0 12px}.chc .pv .ch3{position:absolute;right:50%;transform:translateX(50%);bottom:6px;font-size:110px;line-height:1}.chc .pv .ch3:before{width:110px;height:110px}.chc .pv .chb{right:50%;transform:translateX(50%);bottom:130px;max-width:86%;text-align:center}.chc .pv .chb:after{right:calc(50% - 7px)}
.chc .chm{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 12px}.chc .chm span{padding:6px 13px;border-radius:20px;border:1px solid var(--soft2,#cfdcff);cursor:pointer;font-size:13px;background:var(--card,#fff)}.chc .chm span.on{background:var(--b);border-color:var(--b);color:#fff}
.chc .rw{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:6px 0}.chc .rw label{margin:0;display:flex;gap:8px;align-items:center;white-space:nowrap;font-weight:500;width:auto}.chc .rw input[type=checkbox]{width:auto;min-width:0;margin:0;flex:none}.chc .rw select{width:auto}`;
  document.head.append(css);

  /* ---------- gerakan & ucapan ---------- */
  let tmr = null, last = '', mx = null;
  const bubble = (host, text, ms = 6500) => { host.querySelectorAll(':scope > .chb').forEach((b) => b.remove()); const b = document.createElement('div'); b.className = 'chb'; b.textContent = text; host.append(b); clearTimeout(b._t); b._t = setTimeout(() => b.remove(), ms); b.onclick = () => b.remove(); };
  const say = () => { const p = byTone(SAY); let t, i = 0; do { t = pick(p).t; } while (t === last && ++i < 6); last = t; return t; };
  const act = (chi, name) => { chi.classList.remove('act-goyang', 'act-melompat', 'act-berputar', 'act-melayang', 'act-hop'); void chi.offsetWidth; chi.classList.add('act-' + name); setTimeout(() => chi.classList.remove('act-' + name), 2600); };
  function attach(host, ch3, opt = {}) {
    const chi = ch3.querySelector('.chi'); if (!chi) return; ch3.className = ch3.className.replace(/\bm-\w+/g, '').trim() + ' m-' + motion();
    chi.onclick = () => { act(chi, 'hop'); if (speech() || opt.force) bubble(host, say()); };
    if (motion() === 'acak') { const loop = () => { if (!document.body.contains(chi)) return; act(chi, pick(['goyang', 'melompat', 'berputar', 'melayang'])); setTimeout(loop, 5000 + Math.random() * 4500); }; setTimeout(loop, 1500); }
    if (!mx) { mx = (e) => { document.querySelectorAll('.m-kursor .chi').forEach((c) => { const r = c.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / 400); c.style.setProperty('--dx', (dx / d * 12 * f).toFixed(1) + 'px'); c.style.setProperty('--dy', (dy / d * 7 * f).toFixed(1) + 'px'); c.style.setProperty('--rt', (dx / 90).toFixed(1) + 'deg'); }); }; addEventListener('mousemove', mx, { passive: true }); }
  }

  const _home = homeView; let firstSay = true;
  homeView = function () { _home.apply(this, arguments);
    const hero = document.querySelector('#main .hero'), ch = hero && hero.querySelector('.ch3'); if (!ch) return;
    ch.innerHTML = `<span class=chi title="Klik aku!">${ch.innerHTML}</span>`; attach(hero, ch);
    clearInterval(tmr); if (speech()) { if (firstSay) setTimeout(() => { const h = document.querySelector('#main .hero'); if (h && firstSay && h.querySelector('.chi')) { firstSay = false; bubble(h, say()); } }, 1400);
      tmr = setInterval(() => { const h = document.querySelector('#main .hero'); if (h && h.querySelector('.chi') && !document.hidden) bubble(h, say()); }, 50000); } };

  /* ---------- pengaturan profil ---------- */
  const _pp = pProfil; pProfil = function (el) { _pp.apply(this, arguments);
    el.insertAdjacentHTML('beforeend', `<div class="card chc"><h3>Karakter bergerak & ucapan</h3><p class=muted>Atur bagaimana karakter di Beranda bergerak dan berbicara. Tersimpan di perangkat ini, langsung berlaku tanpa perlu menekan Simpan. Klik karakternya untuk mendengar ucapan baru.</p>
    <div class=pv id=chpv><div class=ch3><span class=chi>${avOf(U)}</span></div></div>
    <label>Gerakan</label><div class=chm id=chm>${MOTIONS.map(([k, n]) => `<span data-m=${k} class="${motion() === k ? 'on' : ''}">${n}</span>`).join('')}</div>
    <div class=rw><label><input type=checkbox id=chs ${speech() ? 'checked' : ''}> Karakter berbicara (balon ucapan)</label><label>Gaya ucapan <select id=cht>${TONES.map(([k, n]) => `<option value=${k} ${tone() === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button class=btn id=chtry>Coba ucapan</button></div></div>`);
    const pv = $('#chpv'), ch = pv.querySelector('.ch3'), re = () => attach(pv, ch, { force: true });
    re(); bubble(pv, say(), 4000);
    $('#chm').onclick = (e) => { const s = e.target.closest('[data-m]'); if (!s) return; ls.set('chm', s.dataset.m); $('#chm').querySelectorAll('span').forEach((x) => x.classList.toggle('on', x === s)); re(); };
    $('#chs').onchange = (e) => { ls.set('chs', e.target.checked ? '1' : '0'); };
    $('#cht').onchange = (e) => { ls.set('cht', e.target.value); bubble(pv, say(), 5000); };
    $('#chtry').onclick = () => { bubble(pv, say(), 5000); act(ch.querySelector('.chi'), 'hop'); }; };
})();
