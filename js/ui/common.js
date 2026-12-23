// 画面どうしで共通に使う小さな部品。
import { ruby } from "../lib/ruby.js";
import { starsOf } from "../store.js";

/** HTML文字列から要素を1つ作る。利用者の入力は扱わないので、埋め込むのは自前のデータだけ。 */
export function html(source) {
  const template = document.createElement("template");
  template.innerHTML = source.trim();
  return template.content.firstElementChild;
}

export const titleHtml = (quiz) => ruby(quiz.title, quiz.titleRuby);

export const starsHtml = (n) =>
  `<span class="stars" role="img" aria-label="ほし ${n}こ">${"★".repeat(n)}<i>${"★".repeat(3 - n)}</i></span>`;

/** いまの設定で表示する選択項目 */
export const activeOptions = (quiz, settings) => quiz.options.filter((o) => !o.showIf || o.showIf(settings));

/** 最高記録のキー。例: "mode=choose|scope=kanto" */
export const recordKey = (quiz, settings) => quiz.options
  .filter((o) => o.inRecord !== false)
  .map((o) => `${o.key}=${settings[o.key]}`)
  .join("|");

/** 最高記録のキーを画面用の名前に直す。例: "えらぶ・関東" */
export function recordLabelHtml(quiz, key) {
  return key.split("|").map((part) => {
    const [name, value] = part.split("=");
    const choice = quiz.options.find((o) => o.key === name)?.choices.find((c) => c.value === value);
    return choice ? ruby(choice.label, choice.ruby) : "";
  }).filter(Boolean).join(" / ");
}

export const scoreHtml = ({ correct, total }) => `${starsHtml(starsOf(correct, total))} ${correct} / ${total}`;

export const backBar = (title, href = "#/") =>
  `<header class="bar"><a class="back" href="${href}">‹ もどる</a><h1>${title}</h1><span></span></header>`;

/** 確認ダイアログ。「はい」なら true */
export function ask(message, yes, no) {
  const dialog = html(`<dialog><p>${message}</p><form method="dialog">
    <button value="no" class="primary">${no}</button><button value="yes">${yes}</button></form></dialog>`);
  document.body.append(dialog);
  dialog.showModal();
  return new Promise((resolve) => dialog.addEventListener("close", () => {
    dialog.remove();
    resolve(dialog.returnValue === "yes");
  }));
}
