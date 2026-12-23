// 4択の選択肢を選ぶ処理と、ボタンの描画。
import { shuffle, sample } from "./shuffle.js";
import { REGIONS, codesInRegion } from "./regions.js";
import { prefRuby } from "./ruby.js";

/**
 * 不正解の選択肢を3つ選ぶ。同じ地方を優先し、足りなければとなりの地方から補う。
 * @param {boolean} includeNeighbor true なら1つは必ず隣接する都道府県にする
 * @param {string[]} exclude 選択肢に入れない都道府県コード
 */
export function pickDistractors(prefs, answerCode, { includeNeighbor = false, exclude = [], rng = Math.random } = {}) {
  const answer = prefs.find((p) => p.code === answerCode);
  const region = REGIONS.find((r) => r.id === answer.region);
  const picked = [];
  const add = (codes, limit) => {
    const usable = codes.filter((c) => c !== answerCode && !picked.includes(c) && !exclude.includes(c));
    picked.push(...sample(usable, Math.max(0, limit - picked.length), rng));
  };
  if (includeNeighbor) add(answer.neighbors, 1);
  add(codesInRegion(prefs, region.id), 3);
  for (const id of shuffle(region.nextTo, rng)) add(codesInRegion(prefs, id), 3);
  return picked;
}

/**
 * 不正解の選択肢を3つ選ぶ。同じ地方から1〜2つ、残りはほかの地方から。
 * 同じ地方に使える都道府県がなければ、すべてほかの地方から選ぶ。
 */
export function pickMixedDistractors(prefs, answerCode, { exclude = [], rng = Math.random } = {}) {
  const { region } = prefs.find((p) => p.code === answerCode);
  const usable = prefs.filter((p) => p.code !== answerCode && !exclude.includes(p.code));
  const codes = (inRegion) => usable.filter((p) => (p.region === region) === inRegion).map((p) => p.code);
  const near = sample(codes(true), rng() < 0.5 ? 1 : 2, rng);
  return [...near, ...sample(codes(false), 3 - near.length, rng)];
}

/** 4択ボタンを描画する。並びは描画のたびにシャッフルする。 */
export function renderChoices({ container, codes, data, onChoose }) {
  const box = document.createElement("div");
  box.className = "choices";
  for (const code of shuffle(codes)) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    button.dataset.code = code;
    button.innerHTML = prefRuby(data.prefByCode.get(code));
    box.append(button);
  }
  box.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button && !button.disabled) onChoose(button.dataset.code);
  });
  container.append(box);
  return box;
}

/** 回答後の表示。色に加えて ○ × の記号も付ける。 */
export function markChoices(box, answerCode, chosenCode) {
  for (const button of box.querySelectorAll("button")) {
    button.disabled = true;
    const { code } = button.dataset;
    if (code === answerCode) button.classList.add("is-correct");
    else if (code === chosenCode) button.classList.add("is-wrong");
  }
}
