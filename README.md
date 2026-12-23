# とどうふけんクイズ

小学生が47都道府県の場所と特徴を、クイズで遊びながらおぼえるWebアプリ(PWA)です。

**あそぶ:https://fu-ji-p.github.io/todofuken-quiz/**

- スマートフォン、タブレット、PCのブラウザで動きます。ホーム画面に追加すると、アプリのように使えます。
- 一度開けばオフラインでも遊べます。
- 広告、ログイン、外部への通信はありません。記録は端末の中だけに保存されます。

## 開発

ビルド工程も依存パッケージもありません。

```bash
python3 -m http.server 8080   # http://localhost:8080 で確認
node --test                   # テスト(Node.js 22以上)
```

### クイズを追加する

1. `js/quizzes/<id>.js` を作る(`map-locate.js` が見本)。
2. 必要なら `data/` にデータを足し、検証テストを書く。
3. `js/quizzes/registry.js` に登録する。
4. `sw.js` の `FILES` に新しいファイルを足す。
5. MINORを上げてリリースする。

### リリースする

1. `node --test`
2. `node scripts/bump-version.mjs <新バージョン>`
3. `CHANGELOG.md` の先頭に変更点を書く。
4. プルリクエストを `main` にマージする(`main` がそのまま公開されます)。
5. `git tag -a vX.Y.Z -m "vX.Y.Z"` と `git push origin vX.Y.Z`、`gh release create`。

仕様にない判断の記録は [docs/decisions.md](docs/decisions.md) にあります。

## ライセンス

コードと地図データでライセンスが違います。

- アプリのコード:[MITライセンス](LICENSE)
- 地図データ(`data/japan-map.svg`)と、それを元にしたアイコン(`icons/`):GFDL。出典は [NOTICE.md](NOTICE.md) を見てください。
