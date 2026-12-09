// 日本語版と英語版に同じ操作をして、数値が一致することと、英語版に日本語が残らないことをブラウザで確かめる
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { JA } = require('./make-en');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const KEY = 'gentol-calc-v2';

function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// 寸法：ふつう・境目・範囲外・不正・空・記号つき
const DIMS = ['25', '6', '0.3', '0.5', '3', '80', '150', '2.3', '1.6', '15', '1200', '4500', '12000', '30°', 'C0.5', 'R3', 'φ8', 'abc', '', '0'];
// 規格ごとの文字の条件に入れる値
const TEXTS = { side: ['', '20', 'x', '500'], t: ['1.6', '8', '13', '', 'x'], w: ['1000', '100', '2000', '5000', '', 'x', '20'], d: ['120', '300', '900', '', 'x'] };

async function visible(page, sel) { const el = await page.$(sel); return !!el && await el.isVisible(); }

async function numbers(page) {
  // 文の部分（「〜」と「to」など）は言語で違うので、数値と ± ° ′ ″ だけを比べる
  return page.evaluate(() => {
    const n = s => (s.match(/[±−-]?[\d.,]*\d[°′″]?/g) || []).join(' ');
    const all = sel => [...document.querySelectorAll(sel)];
    return {
      hero: all('.hero .big, .hero .lim').map(e => n(e.textContent)),
      pick: all('#pick .pv:not(.na)').map(e => n(e.firstChild ? e.firstChild.textContent : '')),
      strip: all('.strip button').map(b => n(b.lastChild.textContent)),
      hit: all('.qt td.hit').map(e => n(e.textContent)),
      cards: all('.card .v:not(.na)').map(e => n(e.textContent)),
      cells: all('.qt td').map(e => n(e.textContent)).join('|'),
    };
  });
}

async function leftovers(page) {
  return page.evaluate(re => {
    const ja = new RegExp(re);
    const out = [];
    document.body.innerText.replace('日本語', '').split('\n').forEach(l => { if (ja.test(l)) out.push(l); });
    document.querySelectorAll('[aria-label],[title],[placeholder],[alt],optgroup[label]').forEach(el => {
      for (const a of ['aria-label', 'title', 'placeholder', 'alt', 'label']) { const v = el.getAttribute(a); if (v && ja.test(v)) out.push(`${a}=${v}`); }
    });
    document.querySelectorAll('option').forEach(o => { if (ja.test(o.textContent)) out.push(o.textContent); });
    const after = getComputedStyle(document.querySelector('#qtDetails > summary'), '::after').content;
    if (ja.test(after)) out.push('::after ' + after);
    if (ja.test(document.title)) out.push(document.title);
    if (window.__copied && ja.test(window.__copied)) out.push('copy: ' + window.__copied);
    return out;
  }, JA.source);
}

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    window.__copied = '';
    try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: s => { window.__copied = s; return Promise.resolve(); } } }); } catch (e) { }
  });
  const errors = [];
  const problems = [];
  const open = async (url, st) => {
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${url}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${url}: ${m.text()}`); });
    await page.goto(base);
    await page.evaluate(([k, v]) => { localStorage.clear(); if (v) localStorage.setItem(k, JSON.stringify(v)); }, [KEY, st]);
    await page.goto(base + url);
    return page;
  };
  const ja = await open('', null), en = await open('en/', null);
  let compared = 0, checked = 0;
  const both = async (label, fn) => {
    await fn(ja); await fn(en);
    const a = await numbers(ja), b = await numbers(en);
    if (JSON.stringify(a) !== JSON.stringify(b)) problems.push(`数値が違う（${label}）\n  ja ${JSON.stringify(a)}\n  en ${JSON.stringify(b)}`);
    compared++;
    const left = await leftovers(en);
    checked++;
    if (left.length) problems.push(`英語版に日本語が残る（${label}）: ${[...new Set(left)].join(' | ')}`);
  };
  const ids = await en.evaluate(() => [...document.querySelectorAll('#pick [data-std]')].map(b => b.dataset.std));
  for (const id of ids) {
    await both(`${id} を選ぶ`, pg => pg.click(`#pick [data-std="${id}"]`));
    for (const kind of (id === 'mach' ? ['lin', 'ch', 'ang'] : ['lin'])) {
      await both(`${id} ${kind}`, pg => pg.click(`#kind [data-v="${kind}"]`));
      for (const d of DIMS) await both(`${id} ${kind} 寸法 ${JSON.stringify(d)}`, pg => pg.fill('#dim', d));
    }
    // 条件の全部の選択肢（寸法が空のときは全部の条件が見える。寸法を入れたときは見えるものだけ）
    for (const dim of ['', id === 'g3141' || id === 'g4305' || id === 'h4000' ? '1.6' : '25']) {
    await both(`${id} 寸法 ${JSON.stringify(dim)}`, pg => pg.fill('#dim', dim));
    const segs = await en.evaluate(() => [...document.querySelectorAll('#conds [data-seg]')].map(b => [b.dataset.seg, b.dataset.v]));
    for (const [k, v] of segs) {
      const sel = `#conds [data-seg="${k}"][data-v="${v}"]`;
      if (!(await visible(en, sel))) continue;
      await both(`${id} ${k}=${v}`, async pg => { if (await visible(pg, sel)) await pg.click(sel); });
      const sub = await en.evaluate(() => [...document.querySelectorAll('#conds [data-seg]')].map(b => [b.dataset.seg, b.dataset.v]));
      for (const [k2, v2] of sub) {
        const s2 = `#conds [data-seg="${k2}"][data-v="${v2}"]`;
        await both(`${id} ${k}=${v} ${k2}=${v2}`, async pg => { if (await visible(pg, s2)) await pg.click(s2); });
      }
    }
    }
    const selects = await en.evaluate(() => [...document.querySelectorAll('#conds select')].map(s => [s.id, [...s.options].map(o => o.value)]));
    for (const [sid, vals] of selects) for (const v of vals) await both(`${id} ${sid}=${v}`, async pg => { if (await visible(pg, '#' + sid)) await pg.selectOption('#' + sid, v); });
    const checks = await en.evaluate(() => [...document.querySelectorAll('#conds input[type=checkbox]')].map(c => c.id));
    for (const cid of checks) for (let n = 0; n < 2; n++) await both(`${id} ${cid} 切替`, async pg => { if (await visible(pg, '#' + cid)) await pg.click('#' + cid); });
    const texts = await en.evaluate(() => [...document.querySelectorAll('#conds input[type=text]')].map(i => i.dataset.c));
    for (const k of texts) for (const v of TEXTS[k] || ['']) {
      await both(`${id} ${k}=${JSON.stringify(v)}`, async pg => { const el = await pg.$(`#c-${k}`); if (el && await el.isVisible()) await el.fill(v); });
      for (const d of ['25', '1.6', '30°', '4500']) await both(`${id} ${k}=${JSON.stringify(v)} 寸法 ${d}`, pg => pg.fill('#dim', d));
    }
    // ほかの等級・区分のボタン
    const strips = await en.evaluate(() => document.querySelectorAll('.strip button').length);
    for (let i = 0; i < strips; i++) await both(`${id} 等級ボタン ${i}`, async pg => { const b = await pg.$$('.strip button'); if (b[i]) await b[i].click(); });
    await both(`${id} コピー`, async pg => { if (await pg.$('#copyBtn')) { await pg.click('#copyBtn'); await pg.waitForTimeout(50); } });
  }
  // 公差グループを直接選んだときの規格ボタンの小さな字は「G130」
  for (const [lang, pg] of [['ja', ja], ['en', en]]) {
    await pg.click('#pick [data-std="din"]');
    const groups = await pg.evaluate(() => [...document.querySelectorAll('#c-mat option')].slice(-4).map(o => o.value));
    for (const [k, v] of groups.entries()) {
      await pg.selectOption('#c-mat', v);
      const ps = await pg.$eval('#pick [data-std="din"] .ps', e => e.textContent);
      const want = `G${130 + 10 * k}`;
      if (!ps.startsWith(want + (lang === 'ja' ? '・' : ', '))) problems.push(`公差グループを直接選んだときの規格ボタンの字が「${want}」で始まらない（${lang}）: ${ps}`);
    }
  }
  for (const b of ['#qtDetails > summary', '#qtDetails > summary', '#themeBtn', '#themeBtn', '#themeBtn']) await both(`${b} を押す`, pg => pg.click(b));
  const copied = await en.evaluate(() => window.__copied);
  if (!copied.startsWith('Dimension\tStandard')) problems.push('英語版のコピーの見出しが違う: ' + copied.split('\n')[0]);
  const link = await en.evaluate(() => { const a = document.querySelector('a.lang'); return [a.getAttribute('href'), a.textContent, a.getAttribute('hreflang'), document.querySelector('a.home').getAttribute('href')]; });
  if (link.join() !== '../,日本語,ja,https://kotaooka.github.io/qc-workbench/en/') problems.push('英語版の言語のリンクが違う: ' + link);
  const jlink = await ja.evaluate(() => { const a = document.querySelector('a.lang'); return [a.getAttribute('href'), a.textContent, a.getAttribute('hreflang')]; });
  if (jlink.join() !== 'en/,English,en') problems.push('日本語版の言語のリンクが違う: ' + jlink);
  // 入力の保存は日本語版と英語版で共通
  const shared = await open('en/', { dim: '42', kind: 'lin', std: 'cast', c: { cast: { ct: 7, wall: true } } });
  const sv = await shared.evaluate(() => [document.getElementById('dim').value, document.querySelector('#pick [aria-pressed="true"]').dataset.std]);
  if (sv.join() !== '42,cast') problems.push('英語版が保存した入力を読まない: ' + sv);
  const LATE = ['#kind', '#pick', '#step3', '#tables'];
  let shifts = 0;
  for (const lang of ['', 'en/']) {
    const fresh = fs.readFileSync(path.join(ROOT, lang, 'index.html'), 'utf8');
    for (const width of [390, 1280]) {
      const c2 = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 800 } });
      await c2.route(/\.js$/, async r => { await new Promise(z => setTimeout(z, 400)); await r.continue(); });
      await c2.addInitScript(() => { window.__cls = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
      const pg = await c2.newPage();
      await pg.goto(base + lang, { waitUntil: 'networkidle' });
      await pg.waitForTimeout(500);
      const r = await pg.evaluate(([html, sels]) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return { cls: window.__cls, diff: sels.filter(s => doc.querySelector(s).outerHTML !== document.querySelector(s).outerHTML) };
      }, [fresh, LATE]);
      if (r.cls > 0.02) problems.push(`開いた直後に画面がずれる（${lang || 'ja/'} ${width}px、JS を 400 ms 遅らせて CLS ${r.cls.toFixed(3)}）`);
      if (width === 1280 && r.diff.length) problems.push(`HTML に書いた最初の表示が、スクリプトが入れる中身と違う（${lang || 'ja/'}）: ${r.diff.join(' ')}`);
      shifts++;
      await c2.close();
    }
  }
  await browser.close();
  srv.close();
  errors.forEach(e => problems.push('コンソールのエラー ' + e));
  console.log(`日英の数値の比較 ${compared} 回、英語版の日本語の残りの確認 ${checked} 回（規格 ${ids.length} 件 × 寸法 ${DIMS.length} 通り・全部の条件・等級ボタン・コピー・早見表の開閉・表示切替）、開いた直後のずれの確認 ${shifts} 回`);
  if (problems.length) { problems.slice(0, 40).forEach(p => console.log('✕ ' + p)); console.log(`問題 ${problems.length} 件`); process.exit(1); }
  console.log('問題なし');
})();
