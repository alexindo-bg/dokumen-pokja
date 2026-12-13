"""Uji perilaku: hook terpasang, toggle Otomatis/Isi sendiri, nomor tanpa muat ulang, PDF tanpa halaman kosong.
Jalankan: python tests/behavior.py   (butuh playwright + pdfinfo)"""
import subprocess, sys
sys.path.insert(0, __import__('pathlib').Path(__file__).parent.as_posix())
import snapshot as S
from playwright.sync_api import sync_playwright

PUTS = []

def main():
    srv, port = S.serve(); fails = []
    def ck(name, cond, info=''):
        print(('OK   ' if cond else 'GAGAL'), name, info if not cond else '')
        if not cond: fails.append(name)
    with sync_playwright() as p:
        b = p.chromium.launch()
        def route(r):
            u = r.request.url
            if 'auth?a=me' in u: r.fulfill(json={'user': {'id': 'u1', 'name': 'T', 'email': 't@x.id', 'peran': 'pokja', 'admin': True}})
            elif '/api/ws' in u: r.fulfill(json={'v': 1, 'data': None})
            elif '/api/nomor?y=' in u and r.request.method == 'GET': r.fulfill(json={'rows': [{'y': 2026, 'no': 5085, 'tgl': '2026-12-03', 'pic': '', 'lid': '', 'perihal': '', 'paket': ''}, {'y': 2026, 'no': 5084, 'tgl': '2026-12-01', 'pic': 'Gembong', 'lid': 'x1', 'perihal': 'BA Hasil Evaluasi', 'paket': 'Pengadaan Senyawa Humat', 'by': 'Gembong R'}]})
            elif '/api/nomor' in u and r.request.method == 'PUT': PUTS.append(r.request.post_data); r.fulfill(json={})
            elif '/api/' in u: r.fulfill(json={'row': {'no': 5085}, 'rows': []})
            else: r.continue_()
        def fresh():
            pg = b.new_page(viewport={'width': 1300, 'height': 1000}); pg.clock.set_fixed_time('2026-12-04T10:00:00')
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.route('**/*', route)
            pg.goto(f'http://127.0.0.1:{port}/'); pg.wait_for_timeout(900); pg.evaluate(S.SEED); return pg, errs
        # 1. hook: semua listener terpasang sekali per form di setiap jenis surat
        pg, errs = fresh(); n = pg.evaluate("()=>HOOK.wire.length")
        for t in pg.evaluate("()=>Object.keys(R)"):
            pg.evaluate(S.ONE, t); got = pg.evaluate("()=>Object.keys($('#fm')).filter(k=>/^_h\\d+$/.test(k)).length")
            ck(f'hook wire terpasang ({t})', got == n, f'{got}/{n}')
        # 2. surat baru lewat hook (klarifikasi, reviu, ext)
        ck('hook newLetter: bakla diinisialisasi', pg.evaluate("()=>{const l=newLetter('bakla',{pid:'p1'});return Array.isArray(l.hadir)&&l.hadir.length>0}"))
        ck('hook newLetter: bareviu diinisialisasi', pg.evaluate("()=>{const l=newLetter('bareviu',{pid:'p1'});return !!l.rvDocs&&!!l.rvNotes}"))
        ck('hook newLetter: nego diinisialisasi', pg.evaluate("()=>{const l=newLetter('nego',{pid:'p1'});return Array.isArray(l.prods2)&&l.ppn==='11'}"))
        # 3. listener hasil hook benar-benar bekerja
        pg.evaluate(S.ONE, 'bakla'); a = pg.evaluate("()=>L.hadir.length"); pg.evaluate("()=>document.querySelector('[data-bk^=\"hadd\"]').click()")
        ck('klarifikasi: tombol tambah hadir bekerja', pg.evaluate("()=>L.hadir.length") == a + 1)
        ck('tanpa error JS (bagian 1-3)', not errs, errs[:2]); pg.close()
        # 4. toggle Otomatis / Isi sendiri pada laporan
        pg, errs = fresh(); pg.evaluate(S.ONE, 'lap')
        pg.evaluate("()=>document.querySelector('[data-act=\"setv:jmlMode|manual\"]').click()"); pg.fill('input[data-k=jmlPes]', '9'); pg.wait_for_timeout(300)
        doc = lambda: pg.evaluate("()=>[...document.querySelectorAll('.sheet')].map(e=>e.innerText).join('\\n')")
        ck('jumlah peserta manual tampil di poin C', '9 (sembilan)' in doc())
        pg.evaluate("()=>document.querySelector('[data-act=\"srcset:pemNama|man\"]').click()"); pg.fill('input[data-k=pemNama]', 'CV. NAMA MANUAL'); pg.wait_for_timeout(300)
        ck('pemenang manual tampil di laporan', 'CV. NAMA MANUAL' in doc())
        pg.evaluate("()=>document.querySelector('[data-act=\"srcset:pemNama|auto\"]').click()"); pg.wait_for_timeout(300)
        ck('kembali otomatis menghapus isian manual', 'CV. NAMA MANUAL' not in doc() and 'CV. Agrinata' in doc())
        ck('kalimat poin C no.3 satu kalimat gabungan', 'penawaran pada papan peringkat mini kompetisi, hasil evaluasi penawaran dituangkan' in doc().replace('\n', ' '))
        # 5. nomor: tidak muat ulang + tersimpan
        pg.evaluate("()=>{window.__m=document.querySelector('#fm input[data-k=no]'); window.__m.__tag='x'}"); pg.wait_for_timeout(700)
        pg.evaluate("()=>{const s=document.querySelector('[data-rgsel]'); s.value='5085'; s.dispatchEvent(new Event('change',{bubbles:true}))}"); pg.wait_for_timeout(1200)
        ck('nomor terisi tanpa muat ulang form', pg.evaluate("()=>document.querySelector('#fm input[data-k=no]').__tag==='x' && document.querySelector('#fm input[data-k=no]').value==='5085'"))
        ck('nomor tersimpan otomatis', pg.evaluate("()=>{const s=D.surat.find(x=>x.id===L.id);return !!s&&String(s.no)==='5085'}"))
        # 6. urutan bagian form laporan mengikuti surat
        ordr = pg.evaluate("()=>[...document.querySelectorAll('#fm .sec h5')].map(h=>h.textContent.replace(/^\\s*\\d+\\s*·\\s*/,'').slice(0,12))")
        ck('urutan form: Nomor lebih dulu dari Jadwal & Peserta', ordr[0].startswith('Nomor') and ordr.index(next(x for x in ordr if x.startswith('Peserta'))) > ordr.index(next(x for x in ordr if x.startswith('Jadwal'))), ordr)
        # 7. PDF laporan: tanpa halaman pertama kosong
        pg.emulate_media(media='print'); pg.pdf(path='/tmp/_b.pdf', prefer_css_page_size=True, print_background=True)
        t1 = subprocess.run(['pdftotext', '-f', '1', '-l', '1', '/tmp/_b.pdf', '-'], capture_output=True, text=True).stdout.strip()
        ck('PDF laporan: halaman 1 berisi kop surat', 'KEMENTERIAN' in t1)
        ck('tanpa error JS (bagian 4-7)', not errs, errs[:2]); pg.close()
        # 8. hook render: beranda, menu samping, form, detail paket
        pg, errs = fresh(); pg.evaluate("()=>{L=null; view='home'; shell();}"); pg.wait_for_timeout(500)
        q = lambda sel: pg.evaluate("(s)=>!!document.querySelector(s)", sel)
        ck('shell: tombol mode terang/gelap (ext2)', q('#mdb')); ck('shell: menu Register Nomor (register)', q('[data-rgm]'))
        ck('beranda tampil', q('#main .head')); ck('beranda: hero (sapa)', q('#main .hero'))
        pg.evaluate("()=>{curPk='p1'; view='pkt'; shell();}"); pg.wait_for_timeout(500)
        ck('detail paket tampil', q('#main .head'))
        ck('detail paket: tautan monitoring (paket2)', q('#monl'))
        pg.evaluate(S.ONE, 'eval'); ck('form: tombol Word & Cetak (ext2)', q('#wd') and q('#pt'))
        ck('form: bagian Nomor didahulukan (paket2)', pg.evaluate("()=>/Nomor/.test(document.querySelector('#fm .sec h5').textContent)"))
        ck('tanpa error JS (bagian 8)', not errs, errs[:2]); pg.close()
        # 9. pemeriksaan kewajaran isi ("Perlu dicek") + tampilan baris melebihi HPS
        pg, errs = fresh(); pg.evaluate(S.ONE, 'lap')
        warn = lambda: pg.evaluate("()=>{const e=document.querySelector('#wn .warn.chk');return e?e.innerText:''}")
        ck('data wajar: tidak ada peringatan kewajaran', warn() == '', warn())
        pg.evaluate("()=>{L.pes[1].nilai=1500000000; rerender();}"); pg.wait_for_timeout(300)
        ck('nilai > HPS: muncul peringatan', 'melebihi HPS' in warn(), warn())
        ck('nilai > HPS: baris peserta ditandai merah', pg.evaluate("()=>document.querySelectorAll('#fm .pc.over, #fm .ovr').length")>0)
        pg.evaluate("()=>{L.pes[1].nilai=950000000; L.pes.push({nama:'CV. Agrinata',nilai:1,st:'Memenuhi',ket:''}); rerender();}"); pg.wait_for_timeout(300)
        ck('nama peserta ganda terdeteksi', 'ganda' in warn(), warn())
        pg.evaluate("()=>{L.pes.pop(); L.pes[0].nilai=0; rerender();}"); pg.wait_for_timeout(300)
        ck('nilai kosong terdeteksi', 'belum diisi' in warn(), warn())
        pg.evaluate("()=>{L.pes[0].nilai=900000000; L.win='2'; rerender();}"); pg.wait_for_timeout(300)
        ck('pemenang berstatus tidak memenuhi terdeteksi', 'berstatus' in warn(), warn())
        pg.evaluate("()=>{L.win=''; L.pesMode='man'; L.pes=[{nama:'PT. Lain',nilai:800000000,st:'Memenuhi',ket:''}]; rerender();}"); pg.wait_for_timeout(300)
        w = warn(); ck('pemenang laporan beda dari BA Evaluasi terdeteksi', 'berbeda dengan BA Hasil Evaluasi' in w and 'Jumlah peserta' in w, w)
        pg.evaluate("()=>{L.tgl='2026-11-01'; rerender();}"); pg.wait_for_timeout(300)
        ck('tanggal laporan lebih awal dari BA terdeteksi', 'lebih awal dari BA' in warn(), warn())
        pg.evaluate("()=>{L.mulai='2026-12-05T10:00'; L.selesai='2026-12-01T10:00'; rerender();}"); pg.wait_for_timeout(300)
        ck('penayangan selesai < mulai terdeteksi', 'Penayangan selesai' in warn(), warn())
        pg.evaluate("()=>document.querySelector('#wn .warn.chk a').click()")
        ck('klik peringatan memindah fokus ke isian', pg.evaluate("()=>document.activeElement && document.activeElement.tagName!=='BODY'"))
        pg.evaluate(S.ONE, 'eval'); pg.evaluate("()=>{L.items[0].pes=[{nama:'PT. X',nilai:2000000000,st:'Memenuhi',ket:''}]; rerender();}"); pg.wait_for_timeout(300)
        ck('BA Evaluasi juga memeriksa nilai > HPS', 'melebihi HPS' in warn(), warn())
        ck('tanpa error JS (bagian 9)', not errs, errs[:2]); pg.close()
        # 10. HPS Produk · Jumlah · Satuan: kotak isian, dropdown satuan lengkap, sinkron dua arah dengan Monitoring
        pg, errs = fresh(); pg.evaluate(S.ONE, 'lap')
        pg.evaluate("()=>{document.querySelector('[data-pk2=baru]').click()}"); pg.wait_for_timeout(400)
        ck('editor paket baru menampilkan kotak HPS Produk/Jumlah/Satuan', pg.evaluate("()=>!!document.querySelector('#fm .hpsb [data-hp=hpsProduk]') && !!document.querySelector('#fm .hpsb [data-hp=qty]') && !!document.querySelector('#fm .hpsb [data-hp=sat]')"))
        opts = pg.evaluate("()=>[...document.querySelectorAll('#fm .hpsb [data-hp=sat] option')].map(o=>o.textContent)")
        ck('dropdown satuan lengkap (>=60) termasuk contoh dari e-katalog', len(opts) >= 60 and all(x in opts for x in ['Artikel', 'Buah Jembatan', 'Tunggul Pohon', 'Vial', 'Voyage', 'Watt', 'Zak', 'Kg', 'Liter']), len(opts))
        ck('dropdown satuan terurut abjad', pg.evaluate("()=>{const o=[...document.querySelectorAll('#fm .hpsb [data-hp=sat] option')].map(x=>x.textContent).slice(1,-1);return o.every((x,i)=>i===0||o[i-1].localeCompare(x,'id')<=0)}"))
        pg.fill('#fm .hpsb [data-hp=hpsProduk]', '1500000'); pg.evaluate("()=>document.querySelector('#fm .hpsb [data-hp=hpsProduk]').dispatchEvent(new Event('change',{bubbles:true}))")
        for _ in range(9): pg.evaluate("()=>document.querySelector('#fm .hpsb [data-hs=\"1\"]').click()")
        pg.select_option('#fm .hpsb [data-hp=sat]', 'Liter'); pg.wait_for_timeout(200)
        pk = pg.evaluate("()=>{const p=D.paket.find(x=>x.id===L.pid);return {h:p.hps,q:p.qty,s:p.sat,hp:p.hpsProduk}}")
        ck('total HPS = harga x jumlah', pk == {'h': 15000000, 'q': 10, 's': 'Liter', 'hp': 1500000}, pk)
        ck('total tampil di kotak', '15.000.000,00' in pg.evaluate("()=>document.querySelector('#fm .hpt').innerText"))
        ck('harga terformat ribuan', pg.evaluate("()=>document.querySelector('#fm .hpsb [data-hp=hpsProduk]').value") == '1.500.000')
        # tertaut ke Monitoring: paket -> baris
        pg.evaluate("""()=>{const p=D.paket.find(x=>x.id===L.pid); p.nama='Pengadaan Benih Tebu'; D.mpk=D.mpk||[]; const r={id:'r1',prov:'Gorontalo',wil:'Kabupaten Gorontalo',jenis:'',lahan:'',qty:'',sat:'Kg',status:'Tayang',selesai:'',penawar:'',peta:''}; D.mpk.push({id:'m1',nama:p.nama,jenis:'Benih Tebu',wil:[r]}); p.mid='m1'; p.wid='r1'; dirty();}""")
        row = lambda: pg.evaluate("()=>{const r=D.mpk.find(m=>m.id==='m1').wil[0];return {q:r.qty,s:r.sat,h:r.hps}}")
        ck('paket -> Monitoring: jumlah, satuan, HPS terisi otomatis', row() == {'q': '10', 's': 'Liter', 'h': '15000000'}, row())
        pg.evaluate("()=>{const r=D.mpk[0].wil[0]; r.qty='20'; r.hps='40.000.000,00'; r.sat='Ton'; dirty();}")
        pk = pg.evaluate("()=>{const p=D.paket.find(x=>x.id===L.pid);return {h:p.hps,q:p.qty,s:p.sat,hp:p.hpsProduk}}")
        ck('Monitoring -> paket: ikut berubah & harga per produk dihitung ulang', pk == {'h': 40000000, 'q': 20, 's': 'Ton', 'hp': 2000000}, pk)
        pg.evaluate("()=>{const p=D.paket.find(x=>x.id===L.pid); p.qty=5; p.hps=10000000; p.hpsProduk=2000000; dirty();}")
        ck('paket -> Monitoring setelah diubah lagi', row()['q'] == '5' and row()['h'] == '10000000', row())
        ck('pengaturan paket memakai kotak yang sama', pg.evaluate("()=>fh(D.paket[0], PF.find(f=>f[0]==='hps')).includes('hpsb')"))
        ck('tanpa error JS (bagian 10)', not errs, errs[:2]); pg.close()
        # dialog "Tambahkan ke Monitoring" membawa HPS/jumlah/satuan ke baris baru
        pg, errs = fresh(); pg.evaluate(S.ONE, 'lap')
        pg.evaluate("()=>{document.querySelector('[data-pk2=baru]').click()}"); pg.wait_for_timeout(300)
        pg.evaluate("()=>{const i=document.querySelector('#fm [data-pf=nama]'); i.value='Benih Padi Kabupaten Gorontalo'; i.dispatchEvent(new Event('input',{bubbles:true})); i.dispatchEvent(new Event('change',{bubbles:true}));}")
        pg.wait_for_selector('#mkd', timeout=4000)
        ck('dialog Monitoring memuat kotak HPS Produk', pg.evaluate("()=>!!document.querySelector('#mkd .hpsb')"))
        pg.fill('#mkd .hpsb [data-hp=hpsProduk]', '25000'); pg.evaluate("()=>document.querySelector('#mkd .hpsb [data-hp=hpsProduk]').dispatchEvent(new Event('change',{bubbles:true}))")
        pg.fill('#mkd .hpsb [data-hp=qty]', '300'); pg.evaluate("()=>document.querySelector('#mkd .hpsb [data-hp=qty]').dispatchEvent(new Event('change',{bubbles:true}))")
        pg.select_option('#mkd .hpsb [data-hp=sat]', 'Batang'); pg.fill('#mkw', 'Kabupaten Gorontalo'); pg.click('#mko'); pg.wait_for_timeout(500)
        r = pg.evaluate("()=>{const r=(D.mpk||[]).flatMap(m=>m.wil).find(x=>x.qty==='300');return r?{q:r.qty,s:r.sat,h:r.hps}:null}")
        ck('dialog: baris Monitoring baru langsung berisi jumlah, satuan, HPS', r == {'q': '300', 's': 'Batang', 'h': '7500000'}, r)
        pk = pg.evaluate("()=>{const p=D.paket.find(x=>x.mid&&x.wid&&(D.mpk.flatMap(m=>m.wil).find(r=>r.id===x.wid)||{}).qty==='300');return p?{h:p.hps,q:p.qty,s:p.sat,hp:p.hpsProduk}:null}")
        ck('dialog: paket tertaut menyimpan harga/jumlah/satuan yang sama', pk == {'h': 7500000, 'q': 300, 's': 'Batang', 'hp': 25000}, pk)
        ck('tanpa error JS (dialog)', not errs, errs[:2]); pg.close()
        # 11. Register nomor: tanpa kolom FORMAT, kolom Paket jelas (nama penuh + pembeda), pemilih paket
        pg, errs = fresh()
        pg.evaluate("""()=>{ const long='Pengadaan Bantuan Senyawa Humat Untuk Rehabilitasi dan Rekonstruksi Pasca Bencana Alam Banjir Bandang di Wilayah Kabupaten Sedayu Provinsi Contoh Tahun Anggaran 2026';
          D.paket.push({id:'q1',nama:long,satker:'Satker Alfa',lokasi:'Sedayu',tahun:'2026'},{id:'q2',nama:long,satker:'Satker Beta',lokasi:'Bantul',tahun:'2026'},{id:'q3',nama:'Kakao',satker:'Satker Alfa',tahun:'2026'});
          L=newLetter('lap',{pid:'p1'}); view='surat'; shell(); regOpen(L); }""")
        pg.wait_for_selector('#rgt table.rgt', timeout=5000)
        heads = pg.evaluate("()=>[...document.querySelectorAll('#rgt th')].map(x=>x.textContent.trim())")
        ck('register: kolom FORMAT dihapus', 'FORMAT' not in heads and 'PAKET' in heads, heads)
        ck('register: datalist bawaan diganti pemilih sendiri', pg.evaluate("()=>!document.querySelector('#rgpk') && !!document.querySelector('#rgt textarea[data-f=paket]')"))
        ck('register: nama penginput tidak ditampilkan', pg.evaluate("()=>!document.querySelector('#rgt td.no small') && !/Gembong R/.test(document.querySelector('#rgt').innerText)"))
        pg.click('#rgt tr[data-no="5085"] textarea[data-f=paket]'); pg.wait_for_timeout(250)
        info = pg.evaluate("()=>{const p=document.querySelector('.rgk-pop');const it=[...p.querySelectorAll('.rgk-it:not(.rgk-clr)')];return {vis:!p.hidden,n:it.length,names:it.map(x=>x.querySelector('b').textContent),metas:it.map(x=>x.querySelector('small').textContent),wrap:it.every(x=>x.querySelector('b').scrollWidth<=x.querySelector('b').clientWidth+1),w:p.getBoundingClientRect().width}}")
        ck('pemilih terbuka & memuat semua paket', info['vis'] and info['n'] == 4, info['n'])
        ck('nama panjang tampil utuh (membungkus, tidak terpotong)', info['wrap'] and any(len(x) > 150 for x in info['names']))
        dup = [i for i, x in enumerate(info['names']) if x.startswith('Pengadaan Bantuan Senyawa')]
        ck('paket bernama sama dibedakan oleh keterangan', len(dup) == 2 and info['metas'][dup[0]] != info['metas'][dup[1]] and 'Satker' in info['metas'][dup[0]], [info['metas'][i] for i in dup])
        pg.fill('#rgt tr[data-no="5085"] textarea[data-f=paket]', 'Bantul'); pg.wait_for_timeout(200)
        ck('saringan memakai lokasi/satker (cari "Bantul")', pg.evaluate("()=>[...document.querySelectorAll('.rgk-pop .rgk-it:not(.rgk-clr)')].length") == 1)
        PUTS.clear(); pg.mouse.move(0, 0)
        pg.evaluate("()=>{const e=document.querySelector('.rgk-pop .rgk-it'); e.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true}));}"); pg.wait_for_timeout(300)
        ck('klik paket: nilai terisi nama lengkap & daftar menutup', pg.evaluate("()=>document.querySelector('#rgt tr[data-no=\"5085\"] textarea[data-f=paket]').value.startsWith('Pengadaan Bantuan Senyawa') && document.querySelector('.rgk-pop').hidden"))
        ck('klik paket: tersimpan ke server (PUT nomor)', any('"paket"' in (x or '') and 'Senyawa Humat' in (x or '') for x in PUTS), PUTS[-1:] )
        # keyboard: panah bawah + Enter memilih; "Kosongkan paket" menghapus
        PUTS.clear(); ta = '#rgt tr[data-no="5084"] textarea[data-f=paket]'
        pg.click(ta); pg.wait_for_timeout(200); pg.fill(ta, 'Kakao'); pg.wait_for_timeout(150); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
        ck('keyboard: Enter memilih butir pertama hasil saringan', pg.evaluate("(s)=>document.querySelector(s).value", ta) == 'Kakao' and any('Kakao' in (x or '') for x in PUTS), PUTS[-1:])
        PUTS.clear(); pg.click(ta); pg.wait_for_timeout(200)
        pg.evaluate("()=>document.querySelector('.rgk-pop .rgk-it.rgk-clr').dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true}))"); pg.wait_for_timeout(300)
        ck('Kosongkan paket: nilai kosong & tersimpan', pg.evaluate("(s)=>document.querySelector(s).value", ta) == '' and any('"paket":""' in (x or '').replace(' ', '') for x in PUTS), PUTS[-1:])
        ck('tanpa error JS (register)', not errs, errs[:2]); pg.close()
        # 12. Cover & daftar isi: terisi dari paket, hanya pemenang yang dilampirkan, gambar papan peringkat
        COVSEED = """()=>{ const p=D.paket[0]; p.pagu='16326702000'; p.hps='16323593759'; p.tahun='2026'; p.rup='68337569'; p.stNo='6649/TU.040/A.5/11/2026'; p.stTgl='2026-11-18'; p.jenis='Barang';
          D.surat.push({id:'rv1',pid:'p1',tpl:'bareviu',tgl:'2026-11-18',no:'3875',ts:2,angs:[]},{id:'bu1',pid:'p1',tpl:'bukti',tgl:'2026-11-24',no:'4431',ts:3,angs:[]},
            {id:'bk1',pid:'p1',tpl:'bakla',tgl:'2026-11-24',no:'4432',cara:'Daring',ts:4,angs:[],hadir:[]},{id:'bk2',pid:'p1',tpl:'bakla',tgl:'2026-11-27',no:'4771',cara:'Luring',ts:5,angs:[],hadir:[]},
            {id:'lp1',pid:'p1',tpl:'lap',tgl:'2026-11-25',no:'4621',ts:6,angs:[],pes:[{nama:'PT. Adhi Hidayah Hutama',nilai:13602951625,st:'Memenuhi',ket:''},{nama:'PT. Peserta Lain',nilai:14000000000,st:'Memenuhi',ket:''}],win:'',mulai:'2026-11-20T10:00',selesai:'2026-11-23T10:00'});
          const e=D.surat.find(x=>x.id==='e1'); e.no='4550'; e.tgl='2026-11-25';
          L=newLetter('cover',{pid:'p1'}); L.cvPpkNo='B-1004/SR.340/B.4/11/2026'; L.cvPpkTgl='2026-11-09'; L.cvTawar='Surat Penawaran\\nDokumen Kualifikasi'; view='surat'; shell(); }"""
        pg, errs = fresh(); pg.evaluate(COVSEED); pg.wait_for_timeout(800)
        doc = lambda: pg.evaluate("()=>[...document.querySelectorAll('.sheet')].map(e=>e.innerText).join('\\n')")
        ck('cover terdaftar setelah Laporan di daftar jenis surat', pg.evaluate("()=>KEYS.indexOf('cover')===KEYS.indexOf('lap')+1"))
        ck('cover: tepat 3 halaman & tanpa kop surat', pg.evaluate("()=>document.querySelectorAll('.sheet').length")==3 and 'SEKRETARIAT JENDERAL' not in doc())
        d = doc()
        ck('cover: nama paket, pagu, HPS, pelaksana, harga penawaran terisi', all(x in d for x in ['PENGADAAN BANTUAN DOLOMIT', 'Rp 16.326.702.000,00', 'Rp 16.323.593.759,00', 'PT. Adhi Hidayah Hutama', 'Rp 13.602.951.625,00', 'Tiga belas miliar']))
        ck('daftar isi: nomor & tanggal surat paket terisi otomatis', all(x in d for x in ['3875/', '4431/', '4432/', '4771/', '4550/', '4621/', '18 November 2026', '24 November 2026', 'B-1004/SR.340/B.4/11/2026']))
        ck('Dokumen Penawaran hanya milik pemenang (+ rinciannya)', 'Dokumen Penawaran Penyedia (PT. Adhi Hidayah Hutama)' in d and 'Surat Penawaran' in d and 'Dokumen Kualifikasi' in d)
        ck('peserta lain TIDAK ikut dalam berkas cover', 'Peserta Lain' not in d and 'Tani Jaya' not in d and 'Subur' not in d)
        ck('caption papan peringkat: ID RUP & rentang tayang', 'ID RUP: 68337569' in d and '20 s.d. 23 November 2026' in d)
        pg.evaluate("()=>{const l=D.surat.find(x=>x.id==='lp1'); l.win='gagal'; rerender();}"); pg.wait_for_timeout(500); d = doc()
        ck('tanpa pemenang: Pelaksana, Harga, Dokumen Penawaran, Undangan tidak tampil', not any(x in d for x in ['Pelaksana', 'Harga Penawaran', 'Dokumen Penawaran Penyedia', 'Undangan Pembuktian']), d[:300])
        pg.evaluate("()=>{const l=D.surat.find(x=>x.id==='lp1'); l.win=''; rerender();}"); pg.wait_for_timeout(300)
        pg.evaluate('''()=>document.querySelector('[data-act="srcset:cvPelaksana|man"]').click()'''); pg.fill('input[data-k=cvPelaksana]', 'CV. NAMA MANUAL'); pg.wait_for_timeout(300)
        ck('pelaksana bisa diganti manual (Isi sendiri)', 'CV. NAMA MANUAL' in doc() and 'Dokumen Penawaran Penyedia (CV. NAMA MANUAL)' in doc())
        pg.evaluate("()=>{document.querySelector('[data-k=cvi_eval]').click()}"); pg.wait_for_timeout(300)
        ck('centang dokumen: BA Hasil Evaluasi bisa disembunyikan', 'Berita Acara Hasil Evaluasi' not in doc())
        pg.evaluate("()=>{const i=D.surat.findIndex(x=>x.id==='bk2'); D.surat.splice(i,1); L.cvi_eval=true; rerender();}"); pg.wait_for_timeout(300)
        ck('BA Klarifikasi Teknis tersembunyi bila belum dibuat', 'Klarifikasi Teknis' not in doc())
        from PIL import Image
        Image.effect_noise((1800, 900), 60).convert('RGB').save('/tmp/_papan.png')
        pg.set_input_files('[data-cvfile]', '/tmp/_papan.png'); pg.wait_for_timeout(1500)
        info = pg.evaluate("()=>({u:(L.cvImg||'').slice(0,22),n:(L.cvImg||'').length,img:document.querySelectorAll('.sheet img.cvimg').length})")
        ck('gambar diunggah, dikompres JPEG <700KB, tampil di halaman 3', info['u'] == 'data:image/jpeg;base64' and 0 < info['n'] < 700000 and info['img'] == 1, info)
        pg.emulate_media(media='print'); pg.pdf(path='/tmp/_cv.pdf', prefer_css_page_size=True, print_background=True)
        pgs = int(subprocess.run(['pdfinfo', '/tmp/_cv.pdf'], capture_output=True, text=True).stdout.split('Pages:')[1].split()[0])
        ck('PDF cover: 3 halaman (sama dengan pratinjau)', pgs == 3, pgs)
        t1 = subprocess.run(['pdftotext', '-f', '1', '-l', '1', '/tmp/_cv.pdf', '-'], capture_output=True, text=True).stdout
        ck('PDF cover: halaman 1 berisi judul, tanpa nomor halaman', 'DOKUMEN MINI KOMPETISI' in t1 and 'Hal.' not in t1)
        ck('tanpa error JS (cover)', not errs, errs[:2]); pg.close()
        b.close()
    print('\nSEMUA LULUS' if not fails else f'\n{len(fails)} GAGAL: {fails}'); sys.exit(1 if fails else 0)
main()
