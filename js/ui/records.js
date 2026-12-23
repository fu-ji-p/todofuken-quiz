import registry from "../quizzes/registry.js";
import { createMap } from "../lib/map.js";
import { prefRuby } from "../lib/ruby.js";
import { masteryOf } from "../store.js";
import { html, titleHtml, backBar, scoreHtml, recordLabelHtml } from "./common.js";

const LABELS = { new: "まだ", learning: "れんしゅうちゅう", mastered: "おぼえた" };

export function renderRecords({ root, store, data }) {
  const page = html(`<div class="page">${backBar("きろく")}<div class="tabs"></div><div class="record"></div></div>`);
  root.append(page);
  const tabs = page.querySelector(".tabs");
  const body = page.querySelector(".record");

  const show = (quiz) => {
    tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === quiz.id));
    const states = data.prefs.map((p) => masteryOf(store.history, p.code, quiz.id));
    const count = (state) => states.filter((s) => s === state).length;
    const bests = Object.entries(store.best[quiz.id] ?? {});
    body.replaceChildren(
      html(`<h2>${titleHtml(quiz)}</h2>`),
      html(`<div class="record-map"></div>`),
      html(`<ul class="legend">${Object.entries(LABELS)
        .map(([state, label]) => `<li><i class="swatch ${state}"></i>${label} <b>${count(state)}</b></li>`).join("")}</ul>`),
      html(`<p class="picked-name" role="status">ちずを タップすると なまえが でるよ</p>`),
      html(`<p class="note">つづけて 3かい せいかいすると「おぼえた」に なるよ</p>`),
      html(`<section><h2>さいこうきろく</h2>${bests.length
        ? `<ul class="bests">${bests.map(([key, best]) => `<li><span>${recordLabelHtml(quiz, key)}</span><span>${scoreHtml(best)}</span></li>`).join("")}</ul>`
        : "<p>まだ ないよ</p>"}</section>`),
    );
    const map = createMap({
      parent: body.querySelector(".record-map"),
      svgText: data.mapSvg,
      selectable: data.prefs.map((p) => p.code),
      onTap(code) {
        map.mark("picked", code);
        body.querySelector(".picked-name").innerHTML =
          `${prefRuby(data.prefByCode.get(code))}:${LABELS[masteryOf(store.history, code, quiz.id)]}`;
      },
    });
    map.paint((code) => masteryOf(store.history, code, quiz.id));
  };

  if (registry.length > 1) {
    for (const quiz of registry) {
      const button = html(`<button type="button" data-id="${quiz.id}">${quiz.icon} ${titleHtml(quiz)}</button>`);
      button.addEventListener("click", () => show(quiz));
      tabs.append(button);
    }
  }
  show(registry[0]);
}
