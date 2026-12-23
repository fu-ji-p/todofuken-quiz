// ふりがな。表示の入/切は <html> の no-ruby クラスで行うので、描き直しは不要。

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** 文中の漢字に読みを付けたHTMLを返す。pairs: [["漢字","かんじ"], ...] */
export function ruby(text, pairs = []) {
  let html = "";
  for (let rest = text; rest;) {
    const pair = pairs.find(([kanji]) => rest.startsWith(kanji));
    if (pair) {
      html += `<ruby>${escapeHtml(pair[0])}<rt>${escapeHtml(pair[1])}</rt></ruby>`;
      rest = rest.slice(pair[0].length);
    } else {
      const [ch] = rest;
      html += escapeHtml(ch);
      rest = rest.slice(ch.length);
    }
  }
  return html;
}

export const prefRuby = (pref) => ruby(pref.name, [[pref.name, pref.kana]]);

export function applyRuby(enabled) {
  document.documentElement.classList.toggle("no-ruby", !enabled);
}
