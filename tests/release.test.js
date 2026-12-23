import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const at = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(at(path), "utf8");
const { version } = JSON.parse(read("version.json"));
const sw = read("sw.js");
const cached = [...sw.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/"\.\/([^"]*)"/g)].map((m) => m[1]);

test("version.json・sw.js・CHANGELOG.md のバージョンが一致する", () => {
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.equal(sw.match(/^const VERSION = "([^"]*)";$/m)[1], version);
  assert.equal(read("CHANGELOG.md").match(/^## v?(\d+\.\d+\.\d+)/m)[1], version);
});

test("アプリの全ファイルが sw.js のキャッシュ一覧にある", () => {
  const files = ["css", "js", "data", "icons"].flatMap((dir) => readdirSync(at(dir), { recursive: true })
    .map((f) => `${dir}/${f}`)
    .filter((f) => /\.\w+$/.test(f) && !f.includes(".DS_Store")));
  const expected = ["", "index.html", "manifest.webmanifest", "version.json", ...files];
  assert.deepEqual([...cached].sort(), expected.sort());
});

test("マニフェストのアイコンが実在し、サイズが正しい", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  for (const icon of manifest.icons) {
    assert.ok(existsSync(at(icon.src)), icon.src);
    const png = readFileSync(at(icon.src));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);
  }
  assert.equal(readFileSync(at("icons/apple-touch-icon.png")).readUInt32BE(16), 180);
});

test("外部への参照と絶対パスがない", () => {
  for (const file of cached.filter((f) => /\.(js|css|html|webmanifest)$/.test(f))) {
    const text = read(file);
    assert.doesNotMatch(text, /https?:\/\//, file);
    assert.doesNotMatch(text, /(?:src|href)="\/|(?:from |fetch\()"\//, file);
  }
});
