// 起動と画面の切り替え(ハッシュルーティング)。
import registry from "./quizzes/registry.js";
import { createStore } from "./store.js";
import { applyRuby } from "./lib/ruby.js";
import { setSoundEnabled } from "./lib/sound.js";
import { recordKey } from "./ui/common.js";
import { renderHome } from "./ui/home.js";
import { renderSetup } from "./ui/setup.js";
import { renderQuiz } from "./ui/quiz.js";
import { renderResult } from "./ui/result.js";
import { renderRecords } from "./ui/records.js";
import { renderSettings } from "./ui/settings.js";
import { startUpdates } from "./update.js";

const root = document.getElementById("app");

async function load(path, type) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response[type]();
}

function safeStorage() {
  try { return window.localStorage; } catch { return { getItem: () => null, setItem() {} }; }
}

async function main() {
  // ?running は「いま動いている版」の番号。ただの version.json は最新版の確認に使う(sw.js 参照)
  const [prefs, features, mapSvg, { version }] = await Promise.all([
    load("./data/prefectures.json", "json"),
    load("./data/features.json", "json"),
    load("./data/japan-map.svg", "text"),
    load("./version.json?running", "json"),
  ]);
  const data = { prefs, features, mapSvg, prefByCode: new Map(prefs.map((p) => [p.code, p])) };
  const store = createStore(safeStorage());
  applyRuby(store.settings.ruby);
  setSoundEnabled(store.settings.sound);

  let session = null; // 遊んでいるラウンド。再読み込みすると消える

  const play = (quiz, settings, questions, isRetry) => {
    session = { quiz, settings, questions, isRetry, answers: [] };
    go(`#/quiz/${quiz.id}`);
  };
  const start = (quiz, settings) =>
    play(quiz, settings, quiz.createRound({ settings, data, history: store.history }), false);
  const finish = (s) => {
    // 「まちがえた問題だけ」は問題が偏るので最高記録にしない
    if (!s.isRetry) {
      const correct = s.answers.filter((a) => a.correct).length;
      s.isNewBest = store.recordRound(s.quiz.id, recordKey(s.quiz, s.settings), correct, s.answers.length);
    }
    go("#/result");
  };
  const quit = (s) => { session = null; go(`#/setup/${s.quiz.id}`); };

  const isDone = () => session && session.answers.length === session.questions.length;

  function render() {
    const [, name = "", id] = location.hash.split("/");
    const quiz = registry.find((q) => q.id === id);
    document.querySelectorAll("dialog").forEach((d) => d.remove());
    root.replaceChildren();
    scrollTo(0, 0);
    const context = { root, store, data, version };
    if (name === "setup" && quiz) return renderSetup({ ...context, quiz, start });
    if (name === "quiz" && quiz) {
      if (session?.quiz !== quiz || isDone()) return go(`#/setup/${id}`);
      return renderQuiz({ ...context, session, finish, quit });
    }
    if (name === "result" && isDone()) {
      return renderResult({
        ...context, session,
        restart: (s) => start(s.quiz, s.settings),
        retryWrong: (s, questions) => play(s.quiz, s.settings, questions, true),
      });
    }
    if (name === "records") return renderRecords(context);
    if (name === "settings") return renderSettings(context);
    if (name) return go("#/");
    return renderHome(context);
  }

  /** 履歴を増やさずに移動する(「もどる」で終わったクイズに入り直さないように) */
  function go(hash) {
    if (location.hash === hash) return render();
    history.replaceState(null, "", hash);
    render();
  }

  addEventListener("hashchange", render);
  render();
  startUpdates(version);
}

main().catch((error) => {
  console.error(error);
  root.innerHTML = `<div class="page"><p>うまく ひらけませんでした。つうしんを たしかめて もういちど ひらいてね。</p><button type="button" class="primary">もういちど</button></div>`;
  root.querySelector("button").addEventListener("click", () => location.reload());
});
