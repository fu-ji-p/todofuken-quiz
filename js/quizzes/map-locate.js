// ステップ1:白地図クイズ
import { createMap } from "../lib/map.js";
import { pickDistractors, renderChoices, markChoices } from "../lib/choices.js";
import { pickCodes } from "../lib/shuffle.js";
import { REGIONS, codesInRegion, selectableCodes } from "../lib/regions.js";
import { prefRuby } from "../lib/ruby.js";
import { needsPractice } from "../store.js";

const ID = "map-locate";

// 表示中の1問の部品。renderFeedback で続きを描くために持っておく。
let current = null;

export default {
  id: ID,
  title: "白地図クイズ",
  titleRuby: [["白地図", "はくちず"]],
  description: "とどうふけんの ばしょを あてよう",
  icon: "🗾",
  since: "1.0.0",

  options: [
    {
      key: "mode",
      label: "あそびかた",
      default: "choose",
      choices: [
        { value: "choose", label: "えらぶ", note: "4つから えらぶ (やさしい)" },
        { value: "find", label: "さがす", note: "ちずを タップ (むずかしい)" },
      ],
    },
    {
      key: "scope",
      label: "はんい",
      default: "kanto",
      choices: [
        { value: "all", label: "全国", ruby: [["全国", "ぜんこく"]] },
        ...REGIONS.map((r) => ({ value: r.id, label: r.label, ruby: [[r.label, r.kana]] })),
      ],
    },
    {
      key: "count",
      label: "もんだいの かず",
      default: "10",
      choices: ["10", "20", "47"].map((n) => ({ value: n, label: `${n}もん` })),
      showIf: (settings) => settings.scope === "all",
      inRecord: false, // 最高記録は「モード × 範囲」ごと
    },
  ],

  createRound({ settings, data, history, rng = Math.random }) {
    const { mode, scope } = settings;
    const all = scope === "all";
    const candidates = all ? data.prefs.map((p) => p.code) : codesInRegion(data.prefs, scope);
    const count = all ? Number(settings.count) : candidates.length;
    return pickCodes(candidates, count, (code) => needsPractice(history, code, ID), rng).map((prefCode) => ({
      prefCode,
      mode,
      scope,
      choices: mode === "choose"
        ? [prefCode, ...pickDistractors(data.prefs, prefCode, { includeNeighbor: all, rng })]
        : null,
    }));
  },

  renderQuestion({ container, question, data, onAnswer }) {
    const { prefCode, mode, scope } = question;
    const answer = (chosenPrefCode) => onAnswer({ correct: chosenPrefCode === prefCode, chosenPrefCode });
    const selectable = selectableCodes(data.prefs, scope);

    const prompt = document.createElement("p");
    prompt.className = "prompt";
    prompt.innerHTML = mode === "choose"
      ? "ここは なに<ruby>県<rt>けん</rt></ruby>?"
      : `<span><b>${prefRuby(data.prefByCode.get(prefCode))}</b>は どこ?</span>`;
    container.append(prompt);

    let picked = null;
    const map = createMap({
      parent: container,
      svgText: data.mapSvg,
      focus: scope === "all" ? null : selectable,
      selectable,
      zoomable: scope === "all",
      onTap: mode === "find" ? (code) => {
        if (current?.answered) return;
        picked = code;
        map.mark("picked", code);
        confirm.disabled = false;
      } : null,
    });

    let choices = null;
    let confirm = null;
    if (mode === "choose") {
      map.mark("target", prefCode);
      choices = renderChoices({ container, codes: question.choices, data, onChoose: answer });
    } else {
      const box = document.createElement("div");
      box.className = "confirm";
      confirm = document.createElement("button");
      confirm.type = "button";
      confirm.className = "primary";
      confirm.textContent = "ここに する";
      confirm.disabled = true;
      confirm.addEventListener("click", () => answer(picked));
      box.append(confirm);
      container.append(box);
    }
    current = { map, choices, answered: false };
  },

  renderFeedback({ container, question, answer, data }) {
    const { map, choices } = current;
    current.answered = true;
    const name = (code) => `<b>${prefRuby(data.prefByCode.get(code))}</b>`;
    const { prefCode, mode } = question;
    const { correct, chosenPrefCode } = answer;

    map.mark("target", null);
    map.mark("picked", null);
    if (!correct) map.mark("wrong", chosenPrefCode);
    map.mark("correct", prefCode);
    if (!correct && mode === "find") map.mark("blink", prefCode);
    if (choices) markChoices(choices, prefCode, chosenPrefCode);
    map.reveal(correct ? [prefCode] : [prefCode, chosenPrefCode]);

    if (correct) {
      container.innerHTML = `<p>○ せいかい!</p><p>${name(prefCode)}</p>`;
    } else if (mode === "find") {
      container.innerHTML = `<p>おしい! ここは ${name(chosenPrefCode)}だよ</p><p>${name(prefCode)}は みどりの ところ</p>`;
    } else {
      container.innerHTML = `<p>おしい!</p><p>こたえは ${name(prefCode)}だよ</p>`;
    }
  },
};
