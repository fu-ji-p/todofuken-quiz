// 使い方: node scripts/bump-version.mjs 1.1.0
// version.json と sw.js のバージョンを同時に書き換える。
import { readFileSync, writeFileSync } from "node:fs";

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(version ?? "")) {
  console.error("バージョンを MAJOR.MINOR.PATCH の形で指定してください(例: 1.1.0)");
  process.exit(1);
}
const at = (path) => new URL(`../${path}`, import.meta.url);
const sw = readFileSync(at("sw.js"), "utf8");
const pattern = /^const VERSION = "[^"]*";$/m;
if (!pattern.test(sw)) throw new Error("sw.js に VERSION の定義が見つかりません");
writeFileSync(at("sw.js"), sw.replace(pattern, `const VERSION = "${version}";`));
writeFileSync(at("version.json"), `${JSON.stringify({ version })}\n`);
console.log(`v${version} に更新しました。CHANGELOG.md も忘れずに。`);
