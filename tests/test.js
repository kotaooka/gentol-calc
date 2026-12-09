const T = require("../js/tables.js");
let fail = 0, n = 0;
const ok = (cond, msg) => { n++; if (!cond) { fail++; console.log("NG", msg); } };
const asc = a => a.every((x, i) => i === 0 || x > a[i - 1]);
const nonDec = a => a.filter(x => x !== null && x !== undefined).every((x, i, b) => i === 0 || x >= b[i - 1] - 1e-9);

for (const t of [T.LIN, T.CH, T.ANG, T.ST, T.PE, T.SY]) {
  ok(asc(t.his) && t.heads.length === t.his.length, "範囲の並び " + t.heads[0]);
  for (const k of Object.keys(t).filter(k => k.length === 1)) ok(t[k].length === t.his.length, `列数 ${k}`);
}
ok(T.LIN.m[2] === 0.2 && T.LIN.f[7] === null && T.LIN.v[0] === null, "B 0405 代表値");

{
  const b0405 = k => [Math.max(T.LIN[k][0] ?? 0, T.LIN[k][1]), ...T.LIN[k].slice(2, 7)];
  ok(asc(T.PR.his) && T.PR.heads.length === 6, "B 0408 の範囲");
  for (const pr of ["P", "D"]) for (const x of ["A", "B", "C"]) {
    ok(T.PR[pr][x].length === 6 && asc(T.PR[pr][x]), `B 0408 ${pr}${x} の並び`);
    ok(JSON.stringify(T.PR[pr][x]) === JSON.stringify(b0405(T.PR.eq[pr][x])), `B 0408 ${pr}${x} = B 0405 ${T.PR.eq[pr][x]}`);
  }
}

for (const [T2, nb, name] of [[T.SH.W, 4, "切断幅"], [T.SH.S, 4, "真直度"], [T.SH.Q, 3, "直角度"]]) {
  for (const x of ["A", "B"]) {
    ok(T2[x].length === nb && T2[x].every(r => r.length === 6), `B 0410 ${name} ${x} の大きさ`);
    T2[x].forEach((r, j) => ok(nonDec(r), `B 0410 ${name} ${x} 板厚 ${j}`));
    for (let r = 0; r < 6; r++) ok(nonDec(T2[x].map(b => b[r])), `B 0410 ${name} ${x} 寸法 ${r}`);
  }
  for (let j = 0; j < nb; j++) for (let r = 0; r < 6; r++) { const a = T2.A[j][r], b = T2.B[j][r]; ok(a === null || (b !== null && b >= a), `B 0410 ${name} B≧A ${j}-${r}`); }
}
ok(T.SH.W.A[2][1] === 0.8 && T.SH.W.B[3][5] === 4 && T.SH.S.B[2][5] === 5 && T.SH.Q.B[0][3] === 3 && T.SH.Q.A[1][2] === 1, "B 0410 代表値");

for (const g of [130, 140, 150, 160]) { ok(T.DIN.B[g].length === 21 && asc(T.DIN.B[g]), `DIN ${g} の並び`); }
for (let i = 0; i < 21; i++) ok(T.DIN.B[130][i] < T.DIN.B[140][i] && T.DIN.B[140][i] < T.DIN.B[150][i] && T.DIN.B[150][i] < T.DIN.B[160][i], `DIN グループ間 ${i}`);
ok(T.DIN.B[130][7] === 0.20 && T.DIN.B[160][20] === 9.90, "DIN 代表値");

ok(T.CT.v.length === 16 && T.CT.v.every(r => r.length === 16), "CT 表の大きさ");
T.CT.v.forEach((r, i) => ok(nonDec(r), `CT 行 ${i}`));
for (let c = 0; c < 16; c++) ok(nonDec(T.CT.v.map(r => r[c])), `CT 列 ${c}`);
ok(T.CT.v[0][12] === null && T.CT.v[2][12] === 6 && T.CT.v[15][15] === 64 && T.CT.v[4][8] === 2.0, "CT 代表値");

for (const [t, keys] of [[T.R_M, ["M1F", "M1C", "M2F", "M2C", "M3F", "M3C", "M4"]], [T.R_E, ["E1", "E2", "E3"]], [T.R_L, ["L1", "L2", "L3"]]]) {
  ok(asc(t.his), "ゴムの範囲");
  for (const k of keys) { ok(t[k].length === t.his.length && nonDec(t[k]), `ゴム ${k}`); ok(t.pct[k] > 0, `ゴム % ${k}`); }
}
ok(T.R_M.M2F[2] === 0.20 && T.R_M.M4[8] === 2.50 && T.R_E.E3[9] === 3.20, "ゴム代表値");

const chk = (t, rows, cols, name) => {
  ok(t.v.length === rows && t.v.every(r => r.length === cols), `${name} の大きさ`);
  for (let c = 0; c < cols; c++) ok(nonDec(t.v.map(r => r[c])), `${name} 列 ${c}`);
};
chk(T.G3141A, T.G3141A.tL.length, T.G3141A.wL.length, "G3141A");
chk(T.G3141B, T.G3141B.tL.length, T.G3141B.wL.length, "G3141B");
chk(T.G4305STD, T.G4305STD.tL.length, T.G4305STD.wL.length, "G4305");
chk(T.G4305ET, T.G4305ET.tL.length, T.G4305ET.wL.length, "G4305ET");
for (const k of ["c1", "c2", "h1"]) chk(T.H4000[k], T.H4000[k].tH.length, T.H4000[k].wH.length, "H4000 " + k);
for (const k of ["s250", "s800"]) chk(T.H4100.solid[k], T.H4100.solid[k].tH.length, 4, "H4100 " + k);
ok(T.G3141A.v[2][2] === 0.05 && T.G3141B.v[0][0] === 0.015 && T.G4305STD.v[10][0] === 0.25 && T.H4000.c1.v[5][2] === 0.08 && T.H4100.solid.s250.v[0][2] === 0.15, "板厚代表値");

// ---- 英語版 ----
{
  const fs = require("fs"), path = require("path"), assert = require("assert");
  const test = (name, fn) => { try { fn(); ok(true, name); } catch (e) { ok(false, `${name}\n  ${e.message.split("\n").slice(0, 12).join("\n  ")}`); } };
  const EN = require("../tools/make-en.js");
  const { scan } = require("../tools/i18n-scan.js");
  const DICT = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "i18n", "en.json"), "utf8"));
  const built = EN.build();
  const onDisk = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\r\n/g, "\n");
  const visible = html => html.replace(/<!--[\s\S]*?-->|<style[\s\S]*?<\/style>|<script(?! type="application\/ld\+json")[\s\S]*?<\/script>/g, "");
  const loadI18n = lang => {
    global.I18N_EN = DICT;
    global.document = { documentElement: { lang } };
    delete require.cache[require.resolve("../js/i18n.js")];
    require("../js/i18n.js");
    const I = global.I18N;
    delete global.document; delete global.I18N; delete global.I18N_EN;
    return I;
  };
  test("英語版：index.html の文に全部訳がある", () => assert.deepStrictEqual(built.missing, []));
  test("英語版：en/index.html が作り直されている", () => assert.strictEqual(onDisk("en/index.html"), built.html));
  test("英語版：js/i18n-en.js が作り直されている", () => assert.strictEqual(onDisk("js/i18n-en.js"), built.js));
  test("英語版：en/manifest.webmanifest が作り直されていて、英語で英語版を開く", () => {
    assert.strictEqual(onDisk("en/manifest.webmanifest"), built.manifest);
    const m = JSON.parse(built.manifest);
    assert.strictEqual(m.lang, "en");
    assert.ok(!EN.JA.test(m.name + m.short_name + m.description));
    assert.ok(built.html.includes('<link rel="manifest" href="manifest.webmanifest">'));
  });
  test("英語版：en/index.html に日本語が残っていない（言語のリンクを除く）", () => {
    const left = visible(built.html).replace(">日本語</a>", "></a>").split("\n").filter(l => EN.JA.test(l));
    const css = (built.html.match(/<style[\s\S]*?<\/style>/) || [""])[0].match(/content: "[^"]*"/g) || [];
    assert.deepStrictEqual(left.concat(css.filter(c => EN.JA.test(c))), []);
  });
  const lits = scan();
  test("英語版：JS のテンプレート文字列に日本語を直接書かない", () => assert.deepStrictEqual(lits.templates.map(t => t.text), []));
  test("英語版：JS の日本語の文に全部訳がある", () => {
    const miss = [...new Set(lits.strings.filter(s => EN.JA.test(s.text) && !(s.text in DICT)).map(s => s.text))];
    assert.deepStrictEqual(miss, []);
  });
  // 規格の表の見出し・資料の説明・材料名などは、画面で I18N.label() を通して出す
  const tableStrings = [...new Set(scan(["js/tables.js"]).strings.map(s => s.text).filter(s => EN.JA.test(s)))];
  const IE = loadI18n("en"), IJ = loadI18n("ja");
  test("英語版：規格の表の文がすべて英語になる（I18N.label）", () => {
    assert.deepStrictEqual(tableStrings.filter(s => EN.JA.test(IE.label(s))), []);
  });
  test("英語版：日本語版では I18N.label が表の文をそのまま返す", () => {
    assert.deepStrictEqual(tableStrings.filter(s => IJ.label(s) !== s), []);
  });
  test("英語版：使っていない訳が無い", () => {
    const used = new Set([...built.used, ...lits.strings.map(s => s.text), ...tableStrings]);
    assert.deepStrictEqual(Object.keys(DICT).filter(k => !used.has(k)), []);
  });
  test("英語版：訳に日本語が混ざらず、{0} などの差し込みが原文と同じ", () => {
    for (const [k, v] of Object.entries(DICT)) {
      assert.ok(!EN.JA.test(v), `日本語が残る：${v}`);
      const ph = s => (s.match(/\{\d+\}/g) || []).sort().join();
      assert.strictEqual(ph(v), ph(k), `差し込みが違う：${k}`);
    }
  });
  test("英語版：t() と label() が訳と差し込みを返す", () => {
    assert.strictEqual(IE.t("{0}超〜{1}", 3, 6), "over 3 to 6");
    assert.strictEqual(IE.label("3超〜6"), "over 3 to 6");
    assert.strictEqual(IE.label("t 1.6以下"), "t up to 1.6");
    assert.strictEqual(IE.label("1250以上1600以下"), "1250 to 1600");
    assert.strictEqual(IE.t("CT16"), "CT16");
    assert.strictEqual(IJ.t("{0}超〜{1}", 3, 6), "3超〜6");
    assert.strictEqual(IJ.label("t 1.6以下"), "t 1.6以下");
  });
}

console.log(`${n} 件中 ${n - fail} 件一致`);
process.exit(fail ? 1 : 0);
