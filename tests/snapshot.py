"""Uji regresi: bekukan keluaran form, pratinjau, isian wajib & halaman PDF untuk SEMUA jenis surat.
Pakai:  python tests/snapshot.py simpan   -> tulis tests/golden.json (kondisi acuan)
        python tests/snapshot.py          -> bandingkan dengan golden.json (gagal bila ada perbedaan)
Syarat: pip install playwright && playwright install chromium; jalankan dari folder proyek."""
import hashlib, json, subprocess, sys, threading, http.server, socketserver, functools, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
import os
PUB = pathlib.Path(os.environ.get('PUBDIR') or ROOT / 'public'); GOLD = ROOT / 'tests' / 'golden.json'

def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(PUB))
    h.log_message = lambda *a, **k: None
    s = socketserver.TCPServer(('127.0.0.1', 0), h); threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, s.server_address[1]

SEED = """()=>{
  D.paket.push({id:'p1',nama:'Pengadaan Bantuan Dolomit untuk Lahan Cetak Sawah',satker:'Biro Umum dan Pengadaan',hps:'1000000000',pagu:'1100000000',stNo:'1',metode:'Itemized',rup:'123',lokasi:'OKU Timur'});
  D.pokja.push({id:'k1',nama:'Gembong R',nip:'198408232011011007',ttd:''},{id:'k2',nama:'Bagas P',nip:'200206272025051002',ttd:''});
  const mk=(n,v,s)=>({nama:n,nilai:v,st:s||'Memenuhi',ket:'Memenuhi Syarat'});
  D.surat.push({id:'e1',pid:'p1',tpl:'eval',tgl:'2026-12-01',no:'5084',ts:1,angs:[],items:[{nama:'',win:'',pes:[mk('CV. Agrinata','900000000'),mk('PT. Tani Jaya','950000000'),mk('PT. Subur','970000000','Tidak Memenuhi')]}]});
}"""
ONE = """(t)=>{ L=newLetter(t,{pid:'p1'}); L.angs=[{id:'k1',ttd:true},{id:'k2',ttd:true,nip:false}]; L.tgl='2026-12-04'; L.no=''; view='surat'; shell();
  const sheets=[...document.querySelectorAll('.sheet')].map(s=>s.innerText).join('\\n#PAGE#\\n');
  return {form:(()=>{const c=document.querySelector('#fm').cloneNode(true);const t=c.querySelector('#tp');if(t)t.remove();document.body.appendChild(c);const x=c.innerText.replace(/Cover & daftar isi berkas laporan( \\(lanjutkan\\))?/g,'').replace(/\\s+/g,' ');c.remove();return x})(), sheets, n:document.querySelectorAll('.sheet').length,
          miss:(typeof missing==='function'?missing().map(x=>String(x)):[]), tpl:t}; }"""

def h(x): return hashlib.sha1(x.encode()).hexdigest()[:12]

def collect():
    srv, port = serve(); res = {}
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def route(r):
            u = r.request.url
            if 'auth?a=me' in u: r.fulfill(json={'user': {'id': 'u1', 'name': 'T', 'email': 't@x.id', 'peran': 'pokja', 'admin': True}})
            elif '/api/ws' in u: r.fulfill(json={'v': 1, 'data': None})
            elif '/api/nomor?y=' in u: r.fulfill(json={'rows': []})
            elif '/api/' in u: r.fulfill(json={})
            else: r.continue_()
        pg0 = b.new_page(); pg0.clock.set_fixed_time('2026-12-04T10:00:00'); pg0.route('**/*', route); pg0.goto(f'http://127.0.0.1:{port}/'); pg0.wait_for_timeout(1200)
        tpls = pg0.evaluate("()=>Object.keys(R)"); pg0.close()
        for t in tpls:
            pg = b.new_page(viewport={'width': 1300, 'height': 1000}); pg.clock.set_fixed_time('2026-12-04T10:00:00'); pg.on('pageerror', lambda e, t=t: errs.append(f'{t}: {e}')); pg.route('**/*', route)
            pg.goto(f'http://127.0.0.1:{port}/'); pg.wait_for_timeout(900); pg.evaluate(SEED)
            try:
                o = pg.evaluate(ONE, t); pg.wait_for_timeout(700)
                pg.emulate_media(media='print'); pg.pdf(path='/tmp/_s.pdf', prefer_css_page_size=True, print_background=True)
                pdfp = int(subprocess.run(['pdfinfo', '/tmp/_s.pdf'], capture_output=True, text=True).stdout.split('Pages:')[1].split()[0])
                res[t] = {'form': h(o['form']), 'doc': h(o['sheets']), 'sheets': o['n'], 'pdf': pdfp, 'miss': o['miss']}
            except Exception as e: res[t] = {'error': str(e)[:120]}
            pg.close()
        b.close()
    return res, errs

if __name__ == '__main__':
    res, errs = collect()
    if len(sys.argv) > 1 and sys.argv[1] == 'simpan':
        GOLD.write_text(json.dumps(res, indent=1, ensure_ascii=False)); print('golden disimpan:', len(res), 'jenis surat'); sys.exit(0)
    gold = json.loads(GOLD.read_text()); bad = 0
    for t in sorted(set(gold) | set(res)):
        if gold.get(t) != res.get(t): bad += 1; print('BEDA', t, '\n  acuan:', gold.get(t), '\n  kini  :', res.get(t))
    for t, r in res.items():
        if r.get('sheets') is not None and r['sheets'] != r['pdf']: bad += 1; print('HALAMAN PDF BEDA', t, r['sheets'], '!=', r['pdf'])
    for e in errs: bad += 1; print('ERROR JS', e)
    print('OK semua sama' if not bad else f'{bad} masalah'); sys.exit(1 if bad else 0)
