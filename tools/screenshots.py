import functools, http.server, re, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

# ---- ここから QC Workbench の撮影で共通（qc-workbench-new-tool の references/images.md） ----
ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT
OUT = ROOT / 'docs' / 'screenshots'
FONT_DIR = Path(sys.argv[1] if len(sys.argv) > 1 else 'fonts')


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(SITE)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{srv.server_port}/index.html'


URL = serve()


def font_css():
    css = ''
    for pkg, files in [('biz-udpgothic', ['400.css', '700.css']), ('ibm-plex-mono', ['500.css'])]:
        base = next(FONT_DIR.glob(f'fontsource-{pkg}-*/package'))
        for f in files:
            css += re.sub(r'url\(\./files/([^)]+)\)', lambda m: f'url(https://fonts.local/{pkg}/{m.group(1)})', (base / f).read_text(encoding='utf-8'))
    return css


def route_fonts(page):
    css = font_css()
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=css))
    def serve_font(r):
        pkg, name = r.request.url.split('https://fonts.local/')[1].split('/', 1)
        path = next(FONT_DIR.glob(f'fontsource-{pkg}-*/package/files')) / name
        r.fulfill(status=200, content_type='font/woff2' if name.endswith('woff2') else 'font/woff', body=path.read_bytes())
    page.route('https://fonts.local/**', serve_font)
# ---- ここまで共通 ----


STATE = '{"dim":"25","kind":"lin","std":"mach"}'

def open_page(b, state=STATE, path='index.html', **ctx):
    pg = b.new_context(service_workers='block', **ctx).new_page()
    route_fonts(pg)
    pg.goto(URL.replace('index.html', path)); pg.wait_for_load_state('networkidle')
    pg.evaluate(f"localStorage.setItem('gentol-calc-v2', {state!r})"); pg.reload(); pg.wait_for_load_state('networkidle')
    ok = pg.evaluate("""async (s) => { await document.fonts.ready;
        await document.fonts.load("15px 'BIZ UDPGothic'", s);
        await document.fonts.load("15px 'IBM Plex Mono'", "0.2");
        return [document.fonts.check("15px 'BIZ UDPGothic'", s), document.fonts.check("15px 'IBM Plex Mono'", "0.2")]; }""", 'General' if path.startswith('en/') else '普通公差')
    assert all(ok), f'フォント未読込: {ok}'
    pg.wait_for_timeout(300)
    return pg

with sync_playwright() as p:
    b = p.chromium.launch()
    for path, pre in [('index.html', ''), ('en/index.html', 'en-')]:
        pg = open_page(b, path=path, viewport={'width': 1100, 'height': 1000}, color_scheme='light')
        pg.screenshot(path=str(OUT / f'{pre}main.png'), full_page=False)
        pg.set_viewport_size({'width': 1100, 'height': 1400})
        pg.wait_for_timeout(200)
        box = pg.locator('#qtDetails').bounding_box()
        pg.screenshot(path=str(OUT / f'{pre}tables.png'), clip={'x': 0, 'y': box['y'] - 16, 'width': 1100, 'height': min(box['height'], 430) + 16}, full_page=True)
        m = open_page(b, path=path, state='{"dim":"80","kind":"lin","std":"din"}', viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme='dark')
        m.click('#pick [data-std="din"]'); m.wait_for_timeout(800)
        m.screenshot(path=str(OUT / f'{pre}mobile.png'))
    b.close()
print('docs/screenshots/ に保存しました')
