import registry from "../quizzes/registry.js";
import { topRecord } from "../store.js";
import { html, titleHtml, scoreHtml, recordLabelHtml } from "./common.js";
import { renderInstallHint } from "./install.js";
import { renderUpdateBanner } from "../update.js";

export function renderHome({ root, store, version }) {
  const page = html(`<div class="page home">
    <div class="update-slot"></div>
    <h1 class="app-title">とどうふけん<br>クイズ</h1>
    <nav class="cards"></nav>
    <div class="hint-slot"></div>
    <footer class="home-foot">
      <a class="button" href="#/records">きろく</a><a class="button" href="#/settings">せってい</a>
      <p class="version">バージョン ${version}</p>
    </footer></div>`);
  for (const quiz of registry) {
    const top = topRecord(store.best, quiz.id);
    page.querySelector(".cards").append(html(`<a class="card" href="#/setup/${quiz.id}">
      <span class="card-icon" aria-hidden="true">${quiz.icon}</span>
      <span class="card-body"><b>${titleHtml(quiz)}</b><span>${quiz.description}</span>
      <span class="card-best">${top ? `さいこう ${scoreHtml(top[1])}<br>${recordLabelHtml(quiz, top[0])}` : "まだ あそんでいないよ"}</span></span></a>`));
  }
  root.append(page);
  renderUpdateBanner(page.querySelector(".update-slot"));
  renderInstallHint(page.querySelector(".hint-slot"), store);
}
