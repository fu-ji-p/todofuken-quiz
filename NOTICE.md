# 地図データの出典とライセンス

このリポジトリの地図データと、それを元にしたアイコンは、アプリのコード(MITライセンス)とは別に、GNU Free Documentation License(GFDL)で提供されています。ライセンスの全文は [LICENSES/GFDL-1.2.txt](LICENSES/GFDL-1.2.txt) にあります。

## `data/japan-map.svg`

- 出典:[geolonia/japanese-prefectures](https://github.com/geolonia/japanese-prefectures) の `map-mobile.svg`(コミット `90c5b4b8260de058d3db61b3cb8bfb6f67a81f9a`、2026-12-23取得)
- 作成:Geolonia
- 元データ:Wikipedia の[日本地図.svg](https://commons.wikimedia.org/wiki/File:Japan_Map_Lincun.svg)(Lincun氏作。国土交通省「国土数値情報」を使用)
- ライセンス:GFDL
- 改変:なし(ファイル名だけ変更。色や表示範囲はアプリの表示時に変えています)

## `icons/` のアイコン

- 上記の地図の輪郭から `scripts/build-icons.mjs` で作成(県境を消して単色にし、小さい島を省略。北海道は本来の位置に移動)
- 作成:todofuken-quiz(2026年)
- ライセンス:GFDL
