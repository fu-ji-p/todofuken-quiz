import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ruby } from "../js/lib/ruby.js";
import { buildReview } from "../scripts/build-review.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const prefs = JSON.parse(read("data/prefectures.json"));
const features = JSON.parse(read("data/features.json"));
const checks = JSON.parse(read("docs/features-checks.json"));
const codes = new Set(prefs.map((p) => p.code));
const baseName = (p) => (p.code === "01" ? p.name : p.name.slice(0, -1));

test("特徴のIDが重複せず、コードとカテゴリが正しい", () => {
  assert.equal(new Set(features.map((f) => f.id)).size, features.length);
  for (const f of features) {
    assert.ok(f.id.startsWith(`${f.pref}-`) && codes.has(f.pref), f.id);
    assert.ok(["food", "place", "industry", "culture"].includes(f.category), f.id);
    assert.ok(f.emoji, f.id);
    const also = f.alsoFits ?? [];
    assert.ok(also.every((c) => codes.has(c)) && !also.includes(f.pref) && new Set(also).size === also.length, f.id);
    assert.ok(47 - 1 - also.length >= 10, `${f.id} は当てはまる県が多すぎる`);
  }
});

test("各都道府県に4個以上・2カテゴリ以上、合計190個以上", () => {
  assert.ok(features.length >= 190);
  for (const p of prefs) {
    const own = features.filter((f) => f.pref === p.code);
    assert.ok(own.length >= 4, p.name);
    assert.ok(new Set(own.map((f) => f.category)).size >= 2, p.name);
  }
});

test("rubyの漢字が文の中にあり、すべての漢字に読みが付く", () => {
  for (const f of features) {
    for (const [kanji, kana] of f.ruby) {
      assert.ok(f.text.includes(kanji), `${f.id} ${kanji}`);
      assert.match(kana, /^[ぁ-んー]+$/, f.id);
    }
    const plain = ruby(f.text, f.ruby).replace(/<ruby>.*?<\/ruby>/g, "");
    assert.doesNotMatch(plain, /\p{Script=Han}/u, `${f.id} ${plain}`);
  }
});

test("文は短く、順位や答えの県名を書かない", () => {
  for (const f of features) {
    assert.ok([...f.text].length <= 24, `${f.id} ${[...f.text].length}文字`);
    assert.doesNotMatch(f.text, /日本一|1位|一位|いちばん/, f.id);
    assert.ok(!f.text.includes(baseName(prefs[Number(f.pref) - 1])), `${f.id} に答えが入っている`);
  }
});

test("同じ文の特徴は、おたがいを alsoFits に含む", () => {
  for (const a of features) {
    for (const b of features) {
      if (a !== b && a.text === b.text) assert.ok(a.alsoFits?.includes(b.pref), `${a.id} / ${b.id}`);
    }
  }
});

test("確認用の一覧が最新で、確認メモのIDが実在する", () => {
  assert.equal(read("docs/features-review.md"), buildReview());
  const ids = new Set(features.map((f) => f.id));
  for (const id of Object.keys(checks)) assert.ok(ids.has(id), id);
});
