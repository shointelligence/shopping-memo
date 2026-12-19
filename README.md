# 買い物メモ

気になる商品を URL・価格つきでメモできる、静的な Web サイトです。
サーバー不要で、GitHub Pages にそのまま公開できます。

## 機能

- 商品名・商品URL・価格・メモを登録
- ショップ別に分類（Amazon / 楽天市場 / Yahoo!ショッピング / メルカリ / その他）
- ジャンル別に分類（食品・飲料 / 日用品 / ファッション / 家電・PC / 本・文具 / 趣味・ゲーム / 美容・健康 / その他）
- ショップ・ジャンルで絞り込み、価格・名前・追加日で並び替え
- 未購入商品の合計金額を表示
- 購入済みチェック、編集、削除
- JSON での書き出し・読み込み（端末間の移動用）

データは各ブラウザの localStorage に保存されます（サーバーには送信されません）。
ブラウザのデータを消去すると商品も消えるため、定期的に JSON で書き出してください。

## フォルダ構成

```
shopping-memo/
├── index.html      … 画面本体
├── css/
│   └── style.css   … デザイン
├── js/
│   └── app.js      … 動作（登録・絞り込み・保存など）
└── README.md       … このファイル
```

## GitHub Pages で公開する手順

1. GitHub で新しいリポジトリを作成（例：`shopping-memo`）。公開設定は **Public** にします。
2. このフォルダの中身（`index.html`、`css/`、`js/`、`README.md`）をリポジトリのルートにアップロードします。
   - ターミナルを使う場合：
     ```bash
     cd shopping-memo
     git init
     git add .
     git commit -m "first commit"
     git branch -M main
     git remote add origin https://github.com/<ユーザー名>/shopping-memo.git
     git push -u origin main
     ```
3. リポジトリの **Settings → Pages** を開きます。
4. **Build and deployment** の **Source** を `Deploy from a branch` にし、**Branch** を `main` / `(root)` に設定して **Save**。
5. 数分後、`https://<ユーザー名>.github.io/shopping-memo/` で公開されます。

## 注意

- 公開リポジトリに置いたファイルは誰でも見られますが、本サイトには保存したメモが含まれないため、通常は問題ありません（メモ自体は各ブラウザ内にあります）。
- 商品URLは `http://` または `https://` で始まるものだけ受け付けます。
- 商品ページの価格は変動します。登録した価格は手入力の参考値です。
