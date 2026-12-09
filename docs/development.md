# 開発者向け情報（gentol-calc）

利用者向けの説明は [README.md](../README.md) にあります。

## ファイル構成

```
index.html             画面（スタイルを含む）。日本語版
en/index.html          英語版の画面。tools/make-en.js が index.html と i18n/en.json から作る（手で直さない）
i18n/en.json           英語の訳（日本語の文 → 英語の文の辞書）
js/i18n.js             画面の文を <html lang> に合わせて訳す I18N.t() と、規格の表の見出し・文を訳す I18N.label()
js/i18n-en.js          英語の辞書（window.I18N_EN）。tools/make-en.js が作る（手で直さない）
js/tables.js           規格の表（JIS B 0405・B 0419・B 0408・B 0410・B 0403、DIN 16901、ISO 3302-1、JIS G 3141・G 4305・H 4000・H 4100）。Node でも読み込み可
js/app.js              画面処理（規格ごとの条件と表引き STDS、結果と早見表、入力の保存、テーマ、Service Worker の登録）
sw.js                  オフライン用のキャッシュ処理（Service Worker）
manifest.webmanifest   アプリとして追加するための設定
en/manifest.webmanifest 英語版をアプリとして追加するための設定。tools/make-en.js が manifest.webmanifest と i18n/en.json から作る（手で直さない）
icons/                 アプリアイコン（tools/make_icons.py で作る）
og.png / og-en.png     SNS 共有用の画像（tools/make_og.py で作る。英語は --en）
README.en.md           英語の README
docs/sources.md        表の出典と照合の状況
docs/screenshots/      README のスクリーンショット（tools/screenshots.py で撮る）
tests/test.js          表の検査テストと英語版のテスト
tools/make-en.js       英語版を作る。tools/i18n-scan.js は JS の文字列を集める（テストが使う）
tools/check-en.js      日本語版と英語版をブラウザで比べる（Playwright）
.github/workflows/     push 時の自動テスト
docs/development.md    この文書
```

## 更新して公開するとき

- 表の値を直したら、`docs/sources.md` の照合の状況と、`js/tables.js` の各表の `src`（画面の表の下に出る文）も直してください
- GitHub Pages は main ブランチのルートを公開しています

## 英語版

- 画面の文を変えたら、`i18n/en.json` に訳を足して `node tools/make-en.js` を実行する。訳が無い文があると、一覧を出して終了コード 1 で止まる
- `manifest.webmanifest` の name・short_name・description を変えたときも `node tools/make-en.js` を実行する。英語版の `en/manifest.webmanifest`（`lang` は `en`、`id`・`start_url`・`scope` は `./`、アイコンは `../icons/…`）を作り直し、英語版の `<link rel="manifest">` はそれを指す
- `js/app.js` の画面の文は `tr('日本語の文')` で囲む（`tr` は `I18N.t`）。値は `tr('幅{0} mmは表の範囲外です。', w)` のように `{0}` で差し込む（テンプレート文字列に日本語を直接書かない）
- `js/tables.js` の見出し・注記・材料名は、表示するときに `lab()`（`I18N.label`）を通す。範囲の見出し（`3超〜6`・`1250以上1600以下`・`t 1.6以下` など）は形で訳すので、辞書には `{0}超〜{1}` などの形だけを置く。それ以外の文は辞書に原文のまま置く
- 英語は数値と単位の間を空け（`25 mm`・`10 %`）、生成のときに改行しない空白（U+00A0）に置き換える
- 規格の書き方は QC Workbench の DESIGN.md 6.5・6.8 のとおり（`JIS B 0405 (ISO 2768-1)`・`JIS B 0419 (ISO 2768-2)`。JIS B 0403・B 0408・B 0410 は JIS の番号だけ）
- `node tests/test.js` が、訳の漏れ・使っていない訳・生成したファイルの食い違い・英語版に残った日本語・`{0}` の不一致・規格の表の文が英語になることを確かめる
- 画面の動作は `node tools/check-en.js`（Playwright）で確かめる。全部の規格・寸法・条件・等級のボタン・コピー・早見表の開閉・表示切替で、日本語版と英語版の数値が一致することと、英語版に日本語が残らないこと、言語のリンク、入力の保存が共通であること。また、JS を 400 ms 遅らせて開いたときの画面のずれ（CLS）が日英 × 390・1280 px で 0.02 以下であることと、HTML に書いた最初の表示が JS の入れる中身と同じであること（下の「最初の表示」）

## テスト

```
node tests/test.js    # 不一致があれば終了コード 1
```

## 実装のメモ

### 表の持ち方

- **範囲の判定は 2 通り**。`his`・`tH`・`wH` を持つ表は「〜を超え〜以下」（最初の範囲は下限を含む）で、`idx()` で引きます。`tL`・`wL` を持つ表は「〜以上〜未満」（最後の範囲は `tMax`・`wMax` 以下、`wMaxOpen` なら未満）で、`idxGE()` で引きます
- **値**：`null` は規格に値がない欄（画面では「—」）、`undefined` は資料で確かめられていない欄（画面では「不明」）
- **照合の印**：`q`（`"行-列"` の Set）は資料で食い違う欄、`allQ: true` は表全体の照合が足りないことを示し、一覧の値に △ を付けます。DIN 16901 は `fixed` に、スキャンの読み違いを直したセルを持ちます
- **DIN 16901**：B の値だけを持ち、A は B + 0.10 で求めます（読めた全セルでこの関係が成り立つことを確かめた）
- **JIS B 0408**：`PR.P`（打抜き）・`PR.D`（曲げ及び絞り）に等級ごとの ± を持ちます。各等級は JIS B 0405 の等級（`PR.eq`）と同じ値で、テストで確かめています
- **JIS B 0410**：`SH.W`（切断幅）・`SH.S`（真直度）は板厚 4 区分、`SH.Q`（直角度）は 3 区分で、`[等級][板厚の区分][寸法の区分]` の順に引きます
- **JIS B 0403**：値は公差の全幅で、画面では半分を ± として上下限を出します
- **ISO 3302-1**：表の最後の範囲を超える寸法は、呼び寸法に `pct`（%）を掛けます
- **JIS H 4100** の中空部を囲む肉厚：肉厚 × % を、表の最小・最大で制限します

### 規格を足すとき

`js/app.js` の `STDS` に 1 項目を足します。`def`（条件の初期値）、`ui(c)`（条件の画面）、`solve(p, c)`（表引き。`ok` なら `tol`・`tolStr`・`lo`・`hi`、だめなら `note` と、規格の選択ボタンに出す短い理由 `short`）、`tables(p, c, R)`（早見表）を持たせます。`strip` を返すと「ほかの等級・区分なら」に並び、押すとその `set` が条件に入ります。

### 最初の表示

`index.html` の `#kind`・`#pick`・`#step3`・`#tables` には、保存した入力が無いとき（寸法 25、機械加工）に JS が入れる中身をそのまま書いてあります。JS が届く前から同じ高さを取り、開いた直後に画面がずれないようにするためです。JS は同じ中身で置き換えます。画面の出し方や既定の条件を変えたら、保存した入力を消して開いたページのこの 4 つの要素の outerHTML を `index.html` に写し、新しい日本語の文を `i18n/en.json` に足して `node tools/make-en.js` を実行してください（違っていれば `node tools/check-en.js` が知らせます）。

### 入力の保存

localStorage のキー `gentol-calc-v2`（寸法、選んだ規格、規格ごとの条件）。読み書きはすべて try/catch で囲み、保存できない環境でも動きます。テーマは QC Workbench の全ツールで共通のキー `qc-workbench-theme`。

## ツールの使い方

### `tools/screenshots.py`

- README 用のスクリーンショットを撮り直す（docs/screenshots/ に保存）
- Python 3.11 以上。スクリプトが一時的な HTTP サーバーを自分で立ててページを開くので、別のウィンドウで `http.server` を起動しなくてよい

```
pip install playwright && python -m playwright install chromium
npm pack @fontsource/biz-udpgothic @fontsource/ibm-plex-mono  → 展開した 2 つのフォルダを 1 つのフォルダ（FONT_DIR）に置く
python tools/screenshots.py FONT_DIR   # 英語版の en-*.png も撮る
```

- 画面と同じ字体（BIZ UDPGothic・IBM Plex Mono）で撮るため、Google Fonts への要求を FONT_DIR のフォントで返し、読み込めたことを確かめてから撮る（読めていなければ止まる）
- ファイルの先頭（サーバー・字体の差し替え）は QC Workbench の全ツールで共通。qc-workbench-new-tool の `references/images.md` にそろえる

### `tools/make_og.py`

- SNS 共有用の画像 og.png（1200×630）を作る。ツール名・説明・札を変えたら作り直す
- Python 3.11 以上と Pillow（`pip install pillow`）。字体は BIZ UDPゴシック（Google Fonts の `BIZUDPGothic-Regular.ttf`・`BIZUDPGothic-Bold.ttf`）

```
python tools/make_og.py [TTF のフォルダ]   （省略時は C:\Windows\Fonts と ~/.fonts を探す）
python tools/make_og.py --en              # og-en.png
```

- 直すのは上の「ツールごとに変えるところ」（名前・説明・札・右の図）だけ。下の共通部分は qc-workbench-new-tool の `references/images.md`（見本は cpk-calc）と同じに保つ

## コードの根拠（規格・資料）

コードの各所が依っている規格・表・資料です。`` の中は、その根拠を使っている宣言です。

### `js/app.js`

- `const $ = s => document.querySelector(s);`：規格の表は tables.js。各規格は STDS に 1 項目で、条件の画面（ui）と表引き（solve）を持つ
- `function grid({ title, rowHeads, colHeads, vals, hr = -1, hc = -1, fmt`：早見表 1 枚。vals[r][c] が null は「—」、undefined は「不明」

### `js/tables.js`

- `const LIN = {`：---- JIS B 0405 / B 0419 ----
- `const DIN = {`：---- DIN 16901:1982 表2 一般公差（±mm）----
- `const CT = {`：---- JIS B 0403:1995 表1 鋳造公差（全幅 mm）。行＝寸法範囲、列＝CT1〜CT16 ----
- `const CT_GUIDE = {`：長期間製造する鋳放し鋳造品の公差等級の目安（附属書 B）。q は 1 資料だけで確かめた行
- `const PR = {`：---- JIS B 0408:1991 金属プレス加工品の普通寸法許容差（±mm）----
- `const PR = {`：P：表1 打抜き（A/B/C = JIS B 0405 の f/m/c 相当）、D：表2 曲げ及び絞り（A/B/C = m/c/v 相当）
- `const SH = {`：---- JIS B 0410:1991 金属板せん断加工品の普通公差（直刃せん断機、板厚 12 mm 以下）----
- `W: {`：表1 切断幅の普通寸法許容差（±mm）
- `S: {`：表2 真直度の普通公差（切断長さ）
- `Q: {`：表3 直角度の普通公差（短辺の長さ。長辺をデータムにとる）
- `const R_M = { // 成形品（±mm）。160 mm を超える分は呼び寸法 × %`：---- ISO 3302-1 ----
- `const H4000 = {`：JIS H 4000：GL 型（〜を超え〜以下）。1999年版の値
- `const H4100 = {`：JIS H 4100:2015 表9（普通級）・表10（特殊級）。2欄（中実部）は ±mm、3欄（中空部を囲む肉厚）は % と上下の限り
