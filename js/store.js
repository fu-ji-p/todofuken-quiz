// 端末内(localStorage)への保存。通信は行わない。
export const STORAGE_KEY = "todofuken-quiz:v1";
export const SCHEMA_VERSION = 1;

const initial = () => ({
  schemaVersion: SCHEMA_VERSION,
  settings: { ruby: true, sound: true, installHintClosed: false, lastOptions: {} },
  best: {},   // best[quizId][recordKey] = { correct, total }
  history: {}, // history[prefCode][quizId] = { correct, total, recent: [true, false, ...] }
});

const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);

/** 保存データを現在の形式に直す。形式を変えたら、ここに古い版からの変換を足す。 */
export function migrate(raw) {
  const base = initial();
  if (!isObject(raw) || raw.schemaVersion !== SCHEMA_VERSION) return base;
  if (!isObject(raw.settings) || !isObject(raw.best) || !isObject(raw.history)) return base;
  const settings = { ...base.settings, ...raw.settings };
  if (!isObject(settings.lastOptions)) settings.lastOptions = {};
  return { ...base, settings, best: raw.best, history: raw.history };
}

export const starsOf = (correct, total) => (correct === total ? 3 : correct / total >= 0.7 ? 2 : 1);

const isBetter = (a, b) => {
  if (!b) return true;
  const diff = a.correct * b.total - b.correct * a.total; // 正解率の比較
  return diff > 0 || (diff === 0 && a.total > b.total);
};

export function masteryOf(history, code, quizId) {
  const h = history[code]?.[quizId];
  if (!h?.total) return "new";
  return h.recent.length >= 3 && h.recent.every(Boolean) ? "mastered" : "learning";
}

/** 出題で優先する都道府県か(未挑戦、または直近でまちがえた) */
export function needsPractice(history, code, quizId) {
  const h = history[code]?.[quizId];
  return !h?.total || h.recent.at(-1) === false;
}

export function createStore(storage) {
  let state;
  try {
    state = migrate(JSON.parse(storage.getItem(STORAGE_KEY)));
  } catch {
    state = initial();
  }
  const save = () => {
    try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* 保存できなくても遊べる */ }
  };
  return {
    get settings() { return state.settings; },
    get history() { return state.history; },
    get best() { return state.best; },
    updateSettings(patch) { Object.assign(state.settings, patch); save(); },
    recordAnswer(quizId, code, correct) {
      const h = ((state.history[code] ??= {})[quizId] ??= { correct: 0, total: 0, recent: [] });
      h.total += 1;
      if (correct) h.correct += 1;
      h.recent = [...h.recent, correct].slice(-3);
      save();
    },
    /** 最高記録を更新したら true */
    recordRound(quizId, key, correct, total) {
      const bests = (state.best[quizId] ??= {});
      if (!isBetter({ correct, total }, bests[key])) return false;
      bests[key] = { correct, total };
      save();
      return true;
    },
    resetRecords() { state.best = {}; state.history = {}; save(); },
  };
}

/** そのクイズでいちばんよい記録を [キー, 記録] で返す */
export function topRecord(best, quizId) {
  return Object.entries(best[quizId] ?? {})
    .reduce((top, entry) => (!top || isBetter(entry[1], top[1]) ? entry : top), null);
}
