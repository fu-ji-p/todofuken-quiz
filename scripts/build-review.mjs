// data/features.json と docs/features-checks.json から、確認用の一覧 docs/features-review.md を作る。
// 使い方: node scripts/build-review.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const at = (path) => new URL(`../${path}`, import.meta.url);
const json = (path) => JSON.parse(readFileSync(at(path), "utf8"));
const CATEGORIES = { food: "たべもの", place: "めいしょ・しぜん", industry: "さんぎょう・ものづくり", culture: "ぶんか・まつり" };

export function buildReview() {
  const features = json("data/features.json");
  const checks = json("docs/features-checks.json");
  const prefs = json("data/prefectures.json");
  const shortName = (code) => prefs[Number(code) - 1].name.replace(/(?<!北海)[都府県]$/, "");
  const reading = (f) => f.ruby.reduce((text, [kanji, kana]) => text.replaceAll(kanji, kana), f.text);
  const mark = ({ id }) => {
    const c = checks[id];
    if (!c) return "";
    const source = c.url ? `([資料](${c.url}))` : "";
    return `${c.status === "check" ? "**要確認** " : "資料あり:"}${c.note}${source}`;
  };
  const count = (key, value) => features.filter((f) => f[key] === value).length;
  const pending = features.filter((f) => checks[f.id]?.status === "check");
  const row = (f) => `| \`${f.id}\` | ${CATEGORIES[f.category]} | ${f.emoji} ${f.text} | ${reading(f)} | ${(f.alsoFits ?? []).map(shortName).join("、")} | ${mark(f)} |`;
  const head = "| ID | カテゴリ | 文 | よみ | ほかに当てはまる県 | 確認 |\n| --- | --- | --- | --- | --- | --- |";
  return `# 特徴データの確認用一覧

この表は \`scripts/build-review.mjs\` が作ります。直すときは \`data/features.json\` か \`docs/features-checks.json\` を変えてから作り直します。

- 全部で${features.length}個(${Object.entries(CATEGORIES).map(([k, v]) => `${v} ${count("category", k)}`).join("、")})
- 「ほかに当てはまる県」は、出題のとき不正解の選択肢に入れない県です。迷った県は多めに入れています。
- 「確認」の欄:「資料あり」=文の内容を資料で確かめた。**要確認**=文は確かめたが、ほかに当てはまる県の範囲を確かめきれていない。
- 資料は2026-12-23に確認。公的な統計・公式ページを優先し、見つからないものは観光・報道などのページを使った。

## 要確認の項目(${pending.length}個)

${head}
${pending.map(row).join("\n")}

${prefs.map((p) => `## ${p.code} ${p.name}\n\n${head}\n${features.filter((f) => f.pref === p.code).map(row).join("\n")}`).join("\n\n")}
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(at("docs/features-review.md"), buildReview());
