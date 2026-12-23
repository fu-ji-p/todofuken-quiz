import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseShapes, bounds, hitTest } from "../js/lib/geometry.js";
import { REGIONS, codesInRegion, selectableCodes } from "../js/lib/regions.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const prefs = JSON.parse(read("data/prefectures.json"));
const svg = read("data/japan-map.svg");
const codes = Array.from({ length: 47 }, (_, i) => String(i + 1).padStart(2, "0"));

test("都道府県が01〜47の47件で重複がない", () => {
  assert.deepEqual(prefs.map((p) => p.code), codes);
  assert.equal(new Set(prefs.map((p) => p.name)).size, 47);
});

test("必須項目がそろい、読みはひらがな", () => {
  for (const p of prefs) {
    assert.match(p.name, /[都道府県]$/);
    assert.match(p.kana, /^[ぁ-ん]+$/, p.name);
    assert.match(p.capitalKana, /^[ぁ-ん]+$/, p.name);
    assert.ok(p.capital);
  }
});

test("地方は8区分で、合計47件", () => {
  assert.equal(REGIONS.length, 8);
  const counts = REGIONS.map((r) => codesInRegion(prefs, r.id).length);
  assert.deepEqual(counts, [1, 6, 7, 9, 7, 5, 4, 8]);
  for (const r of REGIONS) assert.ok(selectableCodes(prefs, r.id).length >= 4, r.id);
});

test("neighborsは実在するコードで、相互に参照している", () => {
  const byCode = new Map(prefs.map((p) => [p.code, p]));
  for (const p of prefs) {
    assert.ok(p.neighbors.length > 0, p.name);
    for (const n of p.neighbors) {
      assert.ok(byCode.has(n), `${p.name} → ${n}`);
      assert.ok(byCode.get(n).neighbors.includes(p.code), `${p.name} ⇔ ${byCode.get(n).name}`);
    }
  }
});

test("地図SVGに47都道府県があり、枠内に収まる", () => {
  const shapes = parseShapes(svg);
  assert.deepEqual([...shapes.keys()].sort(), codes);
  for (const [code, rings] of shapes) {
    const b = bounds(rings);
    assert.ok(b.w > 5 && b.h > 5 && b.x > -5 && b.y > -5 && b.x + b.w < 1005 && b.y + b.h < 1005, `${code} ${JSON.stringify(b)}`);
  }
});

test("陸で接する都道府県は、地図の上でもとなり合っている", () => {
  const shapes = parseShapes(svg);
  for (const p of prefs) {
    for (const n of p.neighbors) {
      if (["01", "47"].includes(p.code) || ["01", "47"].includes(n)) continue;
      const touches = shapes.get(p.code).flat().some((pt) => hitTest(shapes, [n], pt, 6));
      assert.ok(touches, `${p.name} - ${n}`);
    }
  }
});

test("地図SVGにスクリプトや外部参照がない", () => {
  assert.doesNotMatch(svg, /<script|<foreignObject|<image|<use|<style|<!ENTITY|\son\w+=|href=|url\(|javascript:/i);
});
