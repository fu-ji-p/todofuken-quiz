import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { shuffle, pickCodes } from "../js/lib/shuffle.js";
import { pickDistractors, pickMixedDistractors } from "../js/lib/choices.js";
import { REGIONS, codesInRegion, selectableCodes } from "../js/lib/regions.js";
import { parseShapes, bounds, boundsOf, hitTest } from "../js/lib/geometry.js";
import { ruby } from "../js/lib/ruby.js";
import { createStore, migrate, masteryOf, needsPractice, starsOf, topRecord, STORAGE_KEY } from "../js/store.js";
import mapLocate from "../js/quizzes/map-locate.js";
import featureMatch from "../js/quizzes/feature-match.js";
import registry from "../js/quizzes/registry.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const prefs = JSON.parse(read("data/prefectures.json"));
const shapes = parseShapes(read("data/japan-map.svg"));
const features = JSON.parse(read("data/features.json"));
const data = { prefs, features };
const pref = (code) => prefs.find((p) => p.code === code);
const allCodes = prefs.map((p) => p.code);
const scopes = ["all", ...REGIONS.map((r) => r.id)];

function seeded(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
}

test("シャッフルは中身を変えず、元の配列も壊さない", () => {
  const source = [1, 2, 3, 4, 5];
  assert.deepEqual(shuffle(source, seeded(1)).sort(), source);
  assert.deepEqual(source, [1, 2, 3, 4, 5]);
});

test("抽選は重複せず、苦手な都道府県を優先する", () => {
  const weak = new Set(["01", "13", "27", "40", "47"]);
  for (let seed = 1; seed <= 100; seed++) {
    const picked = pickCodes(allCodes, 10, (c) => weak.has(c), seeded(seed));
    assert.equal(new Set(picked).size, 10);
    assert.ok([...weak].every((c) => picked.includes(c)));
  }
});

test("全モード・全範囲で、正しい数の問題が重複なく作られる", () => {
  for (const mode of ["choose", "find"]) {
    for (const scope of scopes) {
      for (const count of scope === "all" ? ["10", "20", "47"] : ["10"]) {
        const round = mapLocate.createRound({ settings: { mode, scope, count }, data, history: {}, rng: seeded(7) });
        const expected = scope === "all" ? Number(count) : codesInRegion(prefs, scope).length;
        assert.equal(round.length, expected, `${mode} ${scope}`);
        assert.equal(new Set(round.map((q) => q.prefCode)).size, expected);
        if (scope !== "all") assert.ok(round.every((q) => pref(q.prefCode).region === scope));
        for (const q of round) {
          assert.ok(selectableCodes(prefs, scope).includes(q.prefCode));
          if (mode === "choose") {
            assert.equal(new Set(q.choices).size, 4);
            assert.ok(q.choices.includes(q.prefCode));
          }
        }
      }
    }
  }
});

test("不正解の選択肢は同じ地方を優先し、全国では隣接県を含む", () => {
  for (const p of prefs) {
    for (let seed = 1; seed <= 20; seed++) {
      const regional = pickDistractors(prefs, p.code, { rng: seeded(seed) });
      assert.equal(new Set([...regional, p.code]).size, 4);
      if (p.region !== "hokkaido") assert.ok(regional.every((c) => pref(c).region === p.region), p.name);
      const national = pickDistractors(prefs, p.code, { includeNeighbor: true, rng: seeded(seed) });
      assert.equal(new Set([...national, p.code]).size, 4);
      assert.ok(national.some((c) => p.neighbors.includes(c)), p.name);
    }
  }
});

test("とくちょうクイズ:全範囲・全種類で正しい問題ができる", () => {
  for (const scope of scopes) {
    for (const category of ["all", "food", "place", "industry", "culture"]) {
      for (let seed = 1; seed <= 15; seed++) {
        const round = featureMatch.createRound({ settings: { scope, category }, data, history: {}, rng: seeded(seed) });
        const label = `${scope} ${category}`;
        assert.ok(round.length >= 1 && round.length <= 10, `${label}: ${round.length}問`);
        if (scope === "all") assert.ok(round.length >= 9, label);
        else if (category === "all") assert.equal(round.length, Math.min(10, codesInRegion(prefs, scope).length), label);
        assert.equal(new Set(round.map((q) => q.prefCode)).size, round.length);
        assert.equal(new Set(round.map((q) => q.feature.text)).size, round.length);
        for (const q of round) {
          assert.equal(q.feature.pref, q.prefCode);
          if (category !== "all") assert.equal(q.feature.category, category);
          if (scope !== "all") assert.equal(pref(q.prefCode).region, scope);
          assert.equal(new Set(q.choices).size, 4);
        }
      }
    }
  }
});

test("とくちょうクイズ:当てはまる県は不正解の選択肢に出ない", () => {
  for (const f of features) {
    const near = prefs.filter((p) => p.region === pref(f.pref).region && p.code !== f.pref && !f.alsoFits?.includes(p.code));
    for (let seed = 1; seed <= 30; seed++) {
      const picked = pickMixedDistractors(prefs, f.pref, { exclude: f.alsoFits, rng: seeded(seed) });
      assert.equal(new Set([...picked, f.pref]).size, 4, f.id);
      assert.ok(!picked.some((c) => f.alsoFits?.includes(c)), f.id);
      const same = picked.filter((c) => pref(c).region === pref(f.pref).region).length;
      assert.ok(same <= 2 && same >= Math.min(1, near.length), f.id);
    }
  }
});

test("除外した都道府県は選択肢に入らない", () => {
  const exclude = ["37", "38", "33"];
  for (let seed = 1; seed <= 50; seed++) {
    const picked = pickDistractors(prefs, "36", { exclude, rng: seeded(seed) });
    assert.equal(picked.length, 3);
    assert.ok(!picked.some((c) => exclude.includes(c)));
  }
});

test("幅336pxの地図でも、47都道府県すべてを指で選べる", () => {
  // 画面幅360px(余白を除く地図の幅336px)での半径12pxを、地図の座標に直して確かめる
  for (const scope of scopes) {
    const codes = selectableCodes(prefs, scope);
    const width = scope === "all" ? 1000 : boundsOf(shapes, codes).w * 1.12;
    const perPx = width / 336;
    for (const code of codes) {
      const ring = shapes.get(code)[0];
      const b = bounds([ring]);
      let hits = 0;
      for (let x = b.x; x <= b.x + b.w; x += perPx) {
        for (let y = b.y; y <= b.y + b.h; y += perPx) {
          if (hitTest(shapes, codes, [x, y], 12 * perPx) === code) hits++;
        }
      }
      assert.ok(hits >= 25, `${scope} ${pref(code).name}: ${hits}px²`);
    }
  }
});

test("海や遠い場所のタップは無視し、近くのタップは補正する", () => {
  assert.equal(hitTest(shapes, allCodes, [950, 950], 30), null);
  const okinawa = bounds([shapes.get("47")[0]]);
  assert.equal(hitTest(shapes, allCodes, [okinawa.x + okinawa.w + 10, okinawa.y], 30), "47");
});

test("習熟は直近3回すべて正解で「おぼえた」", () => {
  const store = createStore(memoryStorage());
  const state = () => masteryOf(store.history, "13", "map-locate");
  assert.equal(state(), "new");
  assert.ok(needsPractice(store.history, "13", "map-locate"));
  store.recordAnswer("map-locate", "13", false);
  assert.equal(state(), "learning");
  assert.ok(needsPractice(store.history, "13", "map-locate"));
  for (let i = 0; i < 2; i++) store.recordAnswer("map-locate", "13", true);
  assert.equal(state(), "learning");
  store.recordAnswer("map-locate", "13", true);
  assert.equal(state(), "mastered");
  assert.ok(!needsPractice(store.history, "13", "map-locate"));
  assert.deepEqual(store.history["13"]["map-locate"], { correct: 3, total: 4, recent: [true, true, true] });
});

test("星の評価", () => {
  assert.equal(starsOf(10, 10), 3);
  assert.equal(starsOf(7, 10), 2);
  assert.equal(starsOf(6, 10), 1);
  assert.equal(starsOf(0, 1), 1);
});

test("最高記録は正解率、同じなら問題数で比べる", () => {
  const store = createStore(memoryStorage());
  assert.ok(store.recordRound("q", "a", 8, 10));
  assert.ok(!store.recordRound("q", "a", 7, 10));
  assert.ok(store.recordRound("q", "a", 10, 10));
  assert.ok(store.recordRound("q", "a", 47, 47));
  assert.ok(!store.recordRound("q", "a", 10, 10));
  store.recordRound("q", "b", 1, 10);
  assert.deepEqual(topRecord(store.best, "q"), ["a", { correct: 47, total: 47 }]);
  assert.equal(topRecord(store.best, "none"), null);
});

test("記録と設定は開き直しても残り、リセットは記録だけ消す", () => {
  const storage = memoryStorage();
  const first = createStore(storage);
  first.updateSettings({ ruby: false });
  first.recordAnswer("map-locate", "01", true);
  first.recordRound("map-locate", "k", 1, 1);
  const second = createStore(storage);
  assert.equal(second.settings.ruby, false);
  assert.equal(masteryOf(second.history, "01", "map-locate"), "learning");
  second.resetRecords();
  const third = createStore(storage);
  assert.deepEqual([third.best, third.history, third.settings.ruby], [{}, {}, false]);
});

test("こわれた保存データや、保存できない環境でも起動する", () => {
  for (const bad of ["{", "null", "[]", '"x"', '{"schemaVersion":99}', '{"schemaVersion":1,"settings":null}']) {
    assert.equal(createStore(memoryStorage({ [STORAGE_KEY]: bad })).settings.ruby, true, bad);
  }
  const blocked = { getItem() { throw new Error(); }, setItem() { throw new Error(); } };
  createStore(blocked).recordAnswer("map-locate", "01", true);
  assert.equal(migrate({ schemaVersion: 1, settings: {}, best: {}, history: {} }).settings.sound, true);
});

test("ふりがなをHTMLに変換する", () => {
  assert.equal(ruby("白地図クイズ", [["白地図", "はくちず"]]), "<ruby>白地図<rt>はくちず</rt></ruby>クイズ");
  assert.equal(ruby("<a>"), "&lt;a&gt;");
});

test("登録されたクイズは決められた形をしている", () => {
  assert.equal(new Set(registry.map((q) => q.id)).size, registry.length);
  for (const quiz of registry) {
    for (const key of ["id", "title", "description", "icon", "since"]) assert.equal(typeof quiz[key], "string");
    for (const key of ["createRound", "renderQuestion", "renderFeedback"]) assert.equal(typeof quiz[key], "function");
    for (const o of quiz.options) assert.ok(o.choices.some((c) => c.value === o.default), o.key);
  }
});
