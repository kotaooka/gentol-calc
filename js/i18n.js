(function (root) {
  const lang = (typeof document !== 'undefined' && document.documentElement.lang) || 'ja';
  const dict = lang === 'en' ? (root.I18N_EN || {}) : {};
  const has = Object.prototype.hasOwnProperty;
  function t(s) {
    const args = Array.prototype.slice.call(arguments, 1);
    const text = has.call(dict, s) ? dict[s] : s;
    return text.replace(/\{(\d+)\}/g, (m, i) => (args[i] === undefined ? m : String(args[i])));
  }
  // 規格の表（js/tables.js）の見出しと文を訳す。範囲の見出し（「3超〜6」「1250以上1600以下」「t 1.6以下」など）は形で訳す
  const RANGES = [
    [/^([\d.]+)超〜([\d.]+)$/, '{0}超〜{1}'],
    [/^([\d.]+)〜([\d.]+)$/, '{0}〜{1}'],
    [/^([\d.]+)以上([\d.]+)未満$/, '{0}以上{1}未満'],
    [/^([\d.]+)以上([\d.]+)以下$/, '{0}以上{1}以下'],
    [/^([\d.]+)以下$/, '{0}以下'],
    [/^([\d.]+)以上$/, '{0}以上'],
    [/^([\d.]+)未満$/, '{0}未満'],
    [/^([\d.]+)超$/, '{0}超'],
  ];
  function label(s) {
    s = String(s);
    if (lang !== 'en' || has.call(dict, s)) return t(s);
    const m = s.match(/^(t )?([\s\S]*)$/);
    for (const [re, key] of RANGES) {
      const r = m[2].match(re);
      if (r) return (m[1] || '') + t(key, r[1], r[2]);
    }
    return s;
  }
  root.I18N = { lang, t, label };
})(typeof window !== 'undefined' ? window : globalThis);
