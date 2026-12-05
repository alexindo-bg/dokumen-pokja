"""Uji perilaku: hook terpasang, toggle Otomatis/Isi sendiri, nomor tanpa muat ulang, PDF tanpa halaman kosong.
Jalankan: python tests/behavior.py   (butuh playwright + pdfinfo)"""
import subprocess, sys
sys.path.insert(0, __import__('pathlib').Path(__file__).parent.as_posix())
import snapshot as S
from playwright.sync_api import sync_playwright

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
            elif '/api/nomor?y=' in u and r.request.method == 'GET': r.fulfill(json={'rows': [{'y': 2026, 'no': 5085, 'tgl': '2026-12-03', 'pic': '', 'lid': '', 'perihal': '', 'paket': ''}]})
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
        doc = lambda: pg.evaluate("()=>[...document.querySelectorAll('.sheet')].map(e=>e.innerText).join(' ')")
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
        b.close()
    print('\nSEMUA LULUS' if not fails else f'\n{len(fails)} GAGAL: {fails}'); sys.exit(1 if fails else 0)
main()
