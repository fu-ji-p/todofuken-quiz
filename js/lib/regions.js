// 地方の区分(8区分)。並び順は画面の表示順。
export const REGIONS = [
  { id: "hokkaido", label: "北海道", kana: "ほっかいどう", nextTo: ["tohoku"] },
  { id: "tohoku", label: "東北", kana: "とうほく", nextTo: ["hokkaido", "kanto", "chubu"] },
  { id: "kanto", label: "関東", kana: "かんとう", nextTo: ["tohoku", "chubu"] },
  { id: "chubu", label: "中部", kana: "ちゅうぶ", nextTo: ["kanto", "kinki", "tohoku"] },
  { id: "kinki", label: "近畿", kana: "きんき", nextTo: ["chubu", "chugoku", "shikoku"] },
  { id: "chugoku", label: "中国", kana: "ちゅうごく", nextTo: ["kinki", "shikoku", "kyushu-okinawa"] },
  { id: "shikoku", label: "四国", kana: "しこく", nextTo: ["kinki", "chugoku", "kyushu-okinawa"] },
  { id: "kyushu-okinawa", label: "九州・沖縄", kana: "きゅうしゅう・おきなわ", nextTo: ["chugoku", "shikoku"] },
];

/** クイズ設定画面の「はんい」の選択肢 */
export const SCOPE_CHOICES = [
  { value: "all", label: "全国", ruby: [["全国", "ぜんこく"]] },
  ...REGIONS.map((r) => ({ value: r.id, label: r.label, ruby: [[r.label, r.kana]] })),
];

export function codesInRegion(prefs, regionId) {
  return prefs.filter((p) => p.region === regionId).map((p) => p.code);
}

/** クイズ中に地図で選べる都道府県。北海道は1つだけで問題にならないため、となりの地方も含める。 */
export function selectableCodes(prefs, scope) {
  if (scope === "all") return prefs.map((p) => p.code);
  const own = codesInRegion(prefs, scope);
  if (own.length >= 4) return own;
  const region = REGIONS.find((r) => r.id === scope);
  return [...own, ...region.nextTo.flatMap((id) => codesInRegion(prefs, id))];
}
