import { ruby } from "../lib/ruby.js";
import { html, titleHtml, backBar, activeOptions, recordKey, scoreHtml } from "./common.js";

/** 前回の選択を引き継ぐ。選択肢から消えた値は初期値に戻す。 */
function initialSettings(quiz, saved = {}) {
  return Object.fromEntries(quiz.options.map((o) => [
    o.key, o.choices.some((c) => c.value === saved[o.key]) ? saved[o.key] : o.default,
  ]));
}

export function renderSetup({ root, store, quiz, start }) {
  const settings = initialSettings(quiz, store.settings.lastOptions[quiz.id]);
  const page = html(`<div class="page has-foot">${backBar(titleHtml(quiz))}<div class="options"></div>
    <div class="page-foot"><p class="best" aria-live="polite"></p><button type="button" class="primary big">スタート</button></div></div>`);
  const box = page.querySelector(".options");

  const draw = () => {
    box.replaceChildren(...activeOptions(quiz, settings).map((option) => {
      const field = html(`<fieldset><legend>${option.label}</legend><div class="option-grid"></div></fieldset>`);
      for (const choice of option.choices) {
        const selected = settings[option.key] === choice.value;
        const button = html(`<button type="button" class="option" aria-pressed="${selected}">
          <span>${ruby(choice.label, choice.ruby)}</span>${choice.note ? `<small>${choice.note}</small>` : ""}</button>`);
        button.dataset.value = `${option.key}:${choice.value}`;
        button.addEventListener("click", () => {
          settings[option.key] = choice.value;
          draw();
          box.querySelector(`[data-value="${option.key}:${choice.value}"]`).focus();
        });
        field.lastElementChild.append(button);
      }
      return field;
    }));
    const best = store.best[quiz.id]?.[recordKey(quiz, settings)];
    page.querySelector(".best").innerHTML = best ? `さいこう ${scoreHtml(best)}` : "はじめての ちょうせん!";
  };
  draw();
  page.querySelector(".big").addEventListener("click", () => {
    store.updateSettings({ lastOptions: { ...store.settings.lastOptions, [quiz.id]: { ...settings } } });
    start(quiz, { ...settings });
  });
  root.append(page);
}
