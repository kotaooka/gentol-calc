const fs = require('fs');
const path = require('path');
const { JA } = require('./make-en');

const ROOT = path.resolve(__dirname, '..');
// 画面の文を t() で訳すファイル。js/tables.js は規格の表のデータなので、テストで I18N.label() を通して別に確かめる
const FILES = ['js/app.js', 'js/i18n.js'];

// JS を字句に分ける（文字列・テンプレート文字列・正規表現・コメント）。テンプレートの ${} の中の入れ子にも対応する
function tokenize(src) {
  const strings = [];
  const templates = [];
  let i = 0;
  let prev = '';
  const isRegexStart = () => prev === '' || /[(,=:[!&|?{};+\-*%<>~^]$/.test(prev) || /\b(return|typeof|case|in|of|new|delete|void|throw)$/.test(prev);
  function readQuoted(q) {
    let j = i + 1;
    while (j < src.length && src[j] !== q) { if (src[j] === '\\') j++; j++; }
    const lit = src.slice(i, j + 1);
    i = j + 1;
    return Function('return ' + lit)();
  }
  function readTemplate() {
    i++;
    let outside = '';
    let cooked = '';
    let hasExpr = false;
    while (i < src.length && src[i] !== '`') {
      if (src[i] === '\\') { outside += src.slice(i, i + 2); cooked += Function('return "' + src.slice(i, i + 2) + '"')(); i += 2; continue; }
      if (src[i] === '$' && src[i + 1] === '{') { hasExpr = true; i += 2; code('}'); i++; continue; }
      outside += src[i]; cooked += src[i]; i++;
    }
    i++;
    if (JA.test(outside)) templates.push(outside);
    else if (!hasExpr) strings.push(cooked);
  }
  function code(end) {
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      if (end && c === end && depth === 0) return;
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
      if (c === '"' || c === "'") { strings.push(readQuoted(c)); prev = 'x'; continue; }
      if (c === '`') { readTemplate(); prev = 'x'; continue; }
      if (c === '/' && isRegexStart()) {
        let j = i + 1, cls = false;
        while (j < src.length) { if (src[j] === '\\') j += 2; else { if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; else if (src[j] === '/' && !cls) break; j++; } }
        i = j + 1;
        while (/[a-z]/.test(src[i])) i++;
        prev = 'x';
        continue;
      }
      if (c === '{') depth++;
      if (c === '}') depth--;
      if (!/\s/.test(c)) prev = (/[\w$]/.test(c) && /[\w$]$/.test(prev)) ? prev + c : (/[\w$]/.test(c) ? c : c);
      i++;
    }
  }
  code(null);
  return { strings, templates };
}

function scan(files = FILES) {
  const strings = [];
  const templates = [];
  for (const f of files) {
    const out = tokenize(fs.readFileSync(path.join(ROOT, f), 'utf8'));
    out.strings.forEach(text => strings.push({ file: f, text }));
    out.templates.forEach(text => templates.push({ file: f, text }));
  }
  return { strings, templates };
}

if (require.main === module) {
  const files = process.argv.slice(2).length ? process.argv.slice(2) : FILES;
  const { strings, templates } = scan(files);
  const ja = [...new Set(strings.filter(s => JA.test(s.text)).map(s => s.text))];
  console.log(JSON.stringify(ja, null, 1));
  if (templates.length) console.log('TEMPLATES WITH JA:', templates.map(t => t.file + ': ' + t.text.slice(0, 80)));
}

module.exports = { scan, tokenize, FILES };
