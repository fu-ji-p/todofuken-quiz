// クイズの進行。どのクイズでも共通で、問題の中身は知らない。
import { play } from "../lib/sound.js";
import { html, ask } from "./common.js";

export function renderQuiz({ root, store, data, session, finish, quit }) {
  const { quiz, questions } = session;
  const page = html(`<div class="quiz"><header class="bar">
      <button type="button" class="back">やめる</button><p class="progress"></p><span></span></header>
    <div class="feedback" role="status"></div><div class="question"></div>
    <div class="next"><button type="button" class="primary big">つぎへ</button></div></div>`);
  root.append(page);
  const $ = (selector) => page.querySelector(selector);
  const next = $(".next button");

  const show = () => {
    const question = questions[session.answers.length];
    let answered = false;
    page.classList.remove("is-answered", "is-correct", "is-wrong");
    $(".progress").textContent = `${session.answers.length + 1} / ${questions.length}`;
    $(".feedback").replaceChildren();
    $(".question").replaceChildren();
    quiz.renderQuestion({
      container: $(".question"),
      question,
      data,
      onAnswer(answer) {
        if (answered) return; // 1問につき回答は1回
        answered = true;
        session.answers.push({ ...answer, question });
        store.recordAnswer(quiz.id, question.prefCode, answer.correct);
        play(answer.correct ? "correct" : "wrong");
        page.classList.add("is-answered", answer.correct ? "is-correct" : "is-wrong");
        next.textContent = session.answers.length === questions.length ? "けっかを みる" : "つぎへ";
        quiz.renderFeedback({ container: $(".feedback"), question, answer, data });
        next.focus({ preventScroll: true });
      },
    });
  };
  next.addEventListener("click", () => {
    if (session.answers.length === questions.length) finish(session);
    else show();
  });
  $(".back").addEventListener("click", async () => {
    if (await ask("クイズを やめる?", "やめる", "つづける")) quit(session);
  });
  show();
}
