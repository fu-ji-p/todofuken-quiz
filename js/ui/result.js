import { play } from "../lib/sound.js";
import { prefRuby } from "../lib/ruby.js";
import { starsOf } from "../store.js";
import { html, starsHtml } from "./common.js";

const MESSAGES = { 3: "ぜんぶ せいかい! すごい!", 2: "よく できました!", 1: "ちょうせん ありがとう! もういちど やってみよう" };

export function renderResult({ root, data, session, restart, retryWrong }) {
  const total = session.answers.length;
  const wrong = session.answers.filter((a) => !a.correct);
  const stars = starsOf(total - wrong.length, total);
  const page = html(`<div class="page result"><h1>けっか</h1>
    <div class="big-stars">${starsHtml(stars)}</div>
    <p class="score"><b>${total - wrong.length}</b> / ${total} もん せいかい</p>
    <p>${MESSAGES[stars]}</p>
    ${session.isNewBest ? `<p class="new-best">🎉 さいこうきろく!</p>` : ""}
    ${wrong.length ? `<section class="wrong-list"><h2>おぼえたい ところ</h2><ul>${wrong
      .map((a) => `<li>${prefRuby(data.prefByCode.get(a.question.prefCode))}</li>`).join("")}</ul></section>` : ""}
    <div class="actions">
      ${wrong.length ? `<button type="button" class="primary retry">まちがえた もんだいだけ</button>` : ""}
      <button type="button" class="${wrong.length ? "" : "primary"} again">もういちど</button>
      <a class="button" href="#/">ホームへ</a></div></div>`);
  page.querySelector(".again").addEventListener("click", () => restart(session));
  page.querySelector(".retry")?.addEventListener("click", () => retryWrong(session, wrong.map((a) => a.question)));
  root.append(page);
  if (!session.resultShown) play("finish");
  session.resultShown = true;
}
