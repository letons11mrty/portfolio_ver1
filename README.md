# 石井 青泊 — ポートフォリオ

公開URL：https://letons11mrty.github.io/portfolio_ver1/

白と黒を土台に、作品ごとにはっきりした1色を面で置いたポートフォリオです。

## 起動とビルド

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run build
```

`main` にpushすると、GitHub Actionsが `dist/` をGitHub Pagesに公開します。`dist/` に入るのは、`index.html` から読み込んでいるファイルだけです。

## 編集する場所

- `index.html` 6作品の内容、人となり、連絡先、Hacolioのデモ招待
- `src/site.css` サイト全体の見た目。作品の色は `#work-01`〜`#work-06` の `--tint`（面）と `--on`（上の文字）
- `src/site.js` 画面に乗せると実際のサイトに切り替わる動き、カーソルの案内、Hacolioの街、デモ動画（押すまで読み込まない）など
- `media/` 画像と操作デモ

Hacolioの「アプリを試す」に必要な設定とデモ専用サーバーの手順は [integrations/hacolio-demo/README.md](integrations/hacolio-demo/README.md) にあります。

## 書体とグリッド

- 最初の画面の名前はArchivo Black 400（名前に使う8文字だけを読み込み）、作品名・数字・英字はSwitzer、和文はZen Kaku Gothic New 400／500
- 12列のグリッド。作品一覧は1点が2列分で、7列目の線に肩書きや情報をそろえています
- 名前・作品名・メールアドレスの大きさは、画面の幅から計算します（`site.css` の `--name` と `--title`）。文字を変えるときは割る数も直します
- 作品名とメールアドレスは1字ずつに分けて動かすため、字間の補正を `site.js` の `KERN` に持っています

## 以前のデザイン

以前のデザインのファイル（`public/`、`src/wabi.css` など）は残してありますが、公開には使っていません。
