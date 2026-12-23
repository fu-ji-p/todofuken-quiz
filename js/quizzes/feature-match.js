// ステップ2:名産品・特徴クイズ
import { createMap } from "../lib/map.js";
import { pickMixedDistractors, renderChoices, markChoices } from "../lib/choices.js";
import { pickCodes, sample } from "../lib/shuffle.js";
import { SCOPE_CHOICES, codesInRegion } from "../lib/regions.js";
import { ruby, prefRuby } from "../lib/ruby.js";
import { needsPractice } from "../store.js";

const ID = "feature-match";
const ROUND_SIZE = 10;

const featureHtml = (f) => `<span class="emoji" aria-hidden="true">${f.emoji}</span><span>${ruby(f.text, f.ruby)}</span>`;

// 表示中の1問の部品。renderFeedback で続きを描くために持っておく。
let current = null;

export default {
  id: ID,
  title: "とくちょうクイズ",
  description: "めいぶつや めいしょから とどうふけんを あてよう",
  icon: "🍎",
  since: "1.1.0",

  options: [
    { key: "scope", label: "はんい", default: "all", choices: SCOPE_CHOICES },
    {
      key: "category",
      label: "もんだいの しゅるい",
      default: "all",
      choices: [
        { value: "all", label: "ぜんぶ" },
        { value: "food", label: "たべもの" },
        { value: "place", label: "めいしょ・ しぜん" },
        { value: "industry", label: "さんぎょう・ ものづくり" },
        { value: "culture", label: "ぶんか・ まつり" },
      ],
    },
  ],

  createRound({ settings, data, history, rng = Math.random }) {
    const { scope, category } = settings;
    const usable = data.features.filter((f) => category === "all" || f.category === category);
    const inScope = scope === "all" ? data.prefs.map((p) => p.code) : codesInRegion(data.prefs, scope);
    const candidates = inScope.filter((code) => usable.some((f) => f.pref === code));
    const usedTexts = new Set(); // 「みかんの生産がさかん」のように、県が違っても同じ文は1回だけ
    return pickCodes(candidates, ROUND_SIZE, (code) => needsPractice(history, code, ID), rng).flatMap((prefCode) => {
      const [feature] = sample(usable.filter((f) => f.pref === prefCode && !usedTexts.has(f.text)), 1, rng);
      if (!feature) return [];
      usedTexts.add(feature.text);
      return [{
        prefCode,
        feature,
        choices: [prefCode, ...pickMixedDistractors(data.prefs, prefCode, { exclude: feature.alsoFits, rng })],
      }];
    });
  },

  renderQuestion({ container, question, data, onAnswer }) {
    const prompt = document.createElement("p");
    prompt.className = "prompt";
    prompt.textContent = "どこの とくちょう?";
    const card = document.createElement("div");
    card.className = "feature-card";
    card.innerHTML = featureHtml(question.feature);
    container.append(prompt, card);
    const choices = renderChoices({
      container,
      codes: question.choices,
      data,
      onChoose: (chosenPrefCode) => onAnswer({ correct: chosenPrefCode === question.prefCode, chosenPrefCode }),
    });
    current = { container, choices };
  },

  renderFeedback({ container, question, answer, data }) {
    const { prefCode, feature } = question;
    const { correct, chosenPrefCode } = answer;
    const pref = data.prefByCode.get(prefCode);
    const name = `<b>${prefRuby(pref)}</b>`;
    container.innerHTML = correct ? `<p>○ せいかい!</p><p>${name}</p>` : `<p>おしい!</p><p>こたえは ${name}だよ</p>`;
    markChoices(current.choices, prefCode, chosenPrefCode);

    // 位置がわかるよう、その地方を大きく見せる
    const region = codesInRegion(data.prefs, pref.region);
    const map = createMap({
      parent: current.container,
      svgText: data.mapSvg,
      focus: region,
      selectable: region,
      label: `${pref.name}の ばしょ`,
    });
    map.mark("correct", prefCode);

    const others = sample(data.features.filter((f) => f.pref === prefCode && f.id !== feature.id), 2);
    const trivia = document.createElement("div");
    trivia.className = "trivia";
    trivia.innerHTML = `<b>まめちしき</b><ul>${others.map((f) => `<li>${featureHtml(f)}</li>`).join("")}</ul>`;
    current.container.append(trivia);
  },
};
