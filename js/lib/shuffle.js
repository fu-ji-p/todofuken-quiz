// シャッフルと抽選。rng を渡すとテストで結果を固定できる。

export function shuffle(items, rng = Math.random) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample(items, n, rng = Math.random) {
  return shuffle(items, rng).slice(0, n);
}

/**
 * 1ラウンド分の都道府県コードを重複なしで選ぶ。
 * 候補が多いときは「未挑戦」「直近でまちがえた」を問題数の半分まで優先する。
 * @param {(code: string) => boolean} needsPractice
 */
export function pickCodes(candidates, count, needsPractice, rng = Math.random) {
  if (candidates.length <= count) return shuffle(candidates, rng);
  const priority = sample(candidates.filter(needsPractice), Math.floor(count / 2), rng);
  const rest = candidates.filter((c) => !priority.includes(c));
  return shuffle([...priority, ...sample(rest, count - priority.length, rng)], rng);
}
