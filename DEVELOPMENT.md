# 開発者向け情報（gentol-calc）

利用者向けの説明は [README.md](README.md) にあります。

## ファイル構成

```
index.html             画面（スタイルを含む）
js/tables.js           規格の表（JIS B 0405・B 0419・B 0408・B 0410・B 0403、DIN 16901、ISO 3302-1、JIS G 3141・G 4305・H 4000・H 4100）。Node でも読み込み可
js/app.js              画面処理（規格ごとの条件と表引き STDS、結果と早見表、入力の保存、テーマ、Service Worker の登録）
sw.js                  オフライン用のキャッシュ処理（Service Worker）
manifest.webmanifest   アプリとして追加するための設定
icons/                 アプリアイコン（tools/make_icons.py で作る）
og.png                 SNS 共有用の画像（tools/make_og.py で作る）
docs/sources.md        表の出典と照合の状況
docs/screenshots/      README のスクリーンショット（tools/screenshots.py で撮る）
tests/test.js          表の検査テスト
.github/workflows/     push 時の自動テスト
```

## 更新して公開するとき

- 表の値を直したら、`docs/sources.md` の照合の状況と、`js/tables.js` の各表の `src`（画面の表の下に出る文）も直してください
- GitHub Pages は main ブランチのルートを公開しています

## テスト

```
node tests/test.js    # 不一致があれば終了コード 1
```

## 表の持ち方

- **範囲の判定は 2 通り**。`his`・`tH`・`wH` を持つ表は「〜を超え〜以下」（最初の範囲は下限を含む）で、`idx()` で引きます。`tL`・`wL` を持つ表は「〜以上〜未満」（最後の範囲は `tMax`・`wMax` 以下、`wMaxOpen` なら未満）で、`idxGE()` で引きます
- **値**：`null` は規格に値がない欄（画面では「—」）、`undefined` は資料で確かめられていない欄（画面では「不明」）
- **照合の印**：`q`（`"行-列"` の Set）は資料で食い違う欄、`allQ: true` は表全体の照合が足りないことを示し、一覧の値に △ を付けます。DIN 16901 は `fixed` に、スキャンの読み違いを直したセルを持ちます
- **DIN 16901**：B の値だけを持ち、A は B + 0.10 で求めます（読めた全セルでこの関係が成り立つことを確かめた）
- **JIS B 0408**：`PR.P`（打抜き）・`PR.D`（曲げ及び絞り）に等級ごとの ± を持ちます。各等級は JIS B 0405 の等級（`PR.eq`）と同じ値で、テストで確かめています
- **JIS B 0410**：`SH.W`（切断幅）・`SH.S`（真直度）は板厚 4 区分、`SH.Q`（直角度）は 3 区分で、`[等級][板厚の区分][寸法の区分]` の順に引きます
- **JIS B 0403**：値は公差の全幅で、画面では半分を ± として上下限を出します
- **ISO 3302-1**：表の最後の範囲を超える寸法は、呼び寸法に `pct`（%）を掛けます
- **JIS H 4100** の中空部を囲む肉厚：肉厚 × % を、表の最小・最大で制限します

## 規格を足すとき

`js/app.js` の `STDS` に 1 項目を足します。`def`（条件の初期値）、`ui(c)`（条件の画面）、`solve(p, c)`（表引き。`ok` なら `tol`・`tolStr`・`lo`・`hi`、だめなら `note` と、規格の選択ボタンに出す短い理由 `short`）、`tables(p, c, R)`（早見表）を持たせます。`strip` を返すと「ほかの等級・区分なら」に並び、押すとその `set` が条件に入ります。

## 入力の保存

localStorage のキー `gentol-calc-v2`（寸法、選んだ規格、規格ごとの条件）。読み書きはすべて try/catch で囲み、保存できない環境でも動きます。テーマは QC Workbench の全ツールで共通のキー `qc-workbench-theme`。
