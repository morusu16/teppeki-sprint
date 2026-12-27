# 例文の出典

`sentences-0.js` から `sentences-7.js` は Tatoeba の英語・日本語の対訳から選んだ例文です。各行に英文、和訳、英語文のIDと投稿者名、日本語文のIDと投稿者名を収録しています。アプリの例文の下に投稿者名・原文へのリンク・ライセンスを表示します。文の選定とデータ形式の変更を行っています。

- [Tatoeba の配布データ](https://tatoeba.org/en/downloads)
- [ManyThings の英日対訳集](https://www.manythings.org/anki/)
- [CC BY 2.0 France](https://creativecommons.org/licenses/by/2.0/fr/)

`usage.js` とアプリ本体の練習用例文は鉄壁 Sprint 用に書き下ろした英文と和訳です。

辞書の再生成には Node.js と、展開した `eng_sentences_detailed.tsv`、`jpn_sentences_detailed.tsv`、`jpn-eng_links.tsv`、ManyThings の `jpn.txt` を使用します。

```sh
node scripts/build-examples.cjs path/to/input-directory
```
