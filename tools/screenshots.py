from playwright.sync_api import sync_playwright
from qcw_shot import FONT_CHECK, OUT, open_page, serve

URL = serve()


STATE = '{"dim":"25","kind":"lin","std":"mach"}'


def open_at(b, path='index.html', state=STATE, **ctx):
    ui = 'General' if path.startswith('en/') else '普通公差'
    pg = open_page(b, URL + path, ui, '0.2', **ctx)
    pg.evaluate(f"localStorage.setItem('gentol-calc-v2', {state!r})"); pg.reload(); pg.wait_for_load_state('networkidle')
    ok = pg.evaluate(FONT_CHECK, [ui, '0.2'])
    assert all(ok), f'フォント未読込: {ok}'
    pg.wait_for_timeout(300)
    return pg


with sync_playwright() as p:
    b = p.chromium.launch()
    for path, pre in [('index.html', ''), ('en/index.html', 'en-')]:
        pg = open_at(b, path=path, viewport={'width': 1100, 'height': 1000}, color_scheme='light')
        pg.screenshot(path=str(OUT / f'{pre}main.png'), full_page=False)
        pg.set_viewport_size({'width': 1100, 'height': 1400})
        pg.wait_for_timeout(200)
        box = pg.locator('#qtDetails').bounding_box()
        pg.screenshot(path=str(OUT / f'{pre}tables.png'), clip={'x': 0, 'y': box['y'] - 16, 'width': 1100, 'height': min(box['height'], 430) + 16}, full_page=True)
        m = open_at(b, path=path, state='{"dim":"80","kind":"lin","std":"din"}', viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme='dark')
        m.click('#pick [data-std="din"]'); m.wait_for_timeout(800)
        m.screenshot(path=str(OUT / f'{pre}mobile.png'))
    b.close()
print('docs/screenshots/ に保存しました')
