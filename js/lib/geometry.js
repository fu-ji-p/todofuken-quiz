// 地図SVGの文字列から都道府県の図形を読み取り、当たり判定を計算する(DOMに依存しない)。

const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

function parseTransform(text) {
  if (!text) return [1, 0, 0, 1, 0, 0];
  const [, kind, args] = text.match(/^(\w+)\(([^)]*)\)$/) ?? [];
  const n = (args ?? "").split(/[\s,]+/).map(Number);
  if (kind === "matrix") return n;
  if (kind === "translate") return [1, 0, 0, 1, n[0], n[1] ?? 0];
  throw new Error(`未対応の transform: ${text}`);
}

function parseRings(tag) {
  const source = attr(tag, "points") ?? attr(tag, "d");
  if (/[^MLZ\d\s.,-]/.test(source)) throw new Error("未対応のパス命令があります");
  return source.split(/[MZ]/).map((part) => {
    const n = part.match(/-?[\d.]+/g)?.map(Number) ?? [];
    return Array.from({ length: n.length >> 1 }, (_, i) => [n[i * 2], n[i * 2 + 1]]);
  }).filter((ring) => ring.length >= 3);
}

const ringArea = (ring) => Math.abs(ring.reduce((sum, [x, y], i) => {
  const [nx, ny] = ring[(i + 1) % ring.length];
  return sum + x * ny - nx * y;
}, 0)) / 2;

/** @returns {Map<string, number[][][]>} コード → 輪郭の配列(大きい順、viewBox座標) */
export function parseShapes(svgText) {
  const shapes = new Map();
  const stack = [{ matrix: [1, 0, 0, 1, 0, 0], code: null }];
  for (const [tag] of svgText.matchAll(/<\/?(?:g|polygon|path)\b[^>]*>/g)) {
    if (tag.startsWith("</g")) { stack.pop(); continue; }
    if (tag.startsWith("</")) continue;
    const parent = stack.at(-1);
    const matrix = mul(parent.matrix, parseTransform(attr(tag, "transform")));
    if (tag.startsWith("<g")) {
      const code = attr(tag, "data-code")?.padStart(2, "0") ?? parent.code;
      if (code && !shapes.has(code)) shapes.set(code, []);
      if (!tag.endsWith("/>")) stack.push({ matrix, code });
      continue;
    }
    if (!parent.code) continue;
    const [a, b, c, d, e, f] = matrix;
    for (const ring of parseRings(tag)) {
      shapes.get(parent.code).push(ring.map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]));
    }
  }
  for (const rings of shapes.values()) rings.sort((p, q) => ringArea(q) - ringArea(p));
  return shapes;
}

export function bounds(rings) {
  const xs = rings.flat().map((p) => p[0]);
  const ys = rings.flat().map((p) => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** 指定した都道府県が収まる四角形。東京の離島は遠いので本土だけで計算する。 */
export function boundsOf(shapes, codes) {
  return bounds(codes.flatMap((c) => (c === "13" ? [shapes.get(c)[0]] : shapes.get(c))));
}

function inside([px, py], ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

function distanceToRing([px, py], ring) {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j], [bx, by] = ring[i];
    const dx = bx - ax, dy = by - ay;
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
    best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy));
  }
  return best;
}

/** タップ位置の都道府県。外れていても radius 以内なら最も近いものを返し、なければ null。 */
export function hitTest(shapes, codes, point, radius) {
  let nearest = null;
  let best = radius;
  for (const code of codes) {
    for (const ring of shapes.get(code)) {
      if (inside(point, ring)) return code;
      const d = distanceToRing(point, ring);
      if (d <= best) { best = d; nearest = code; }
    }
  }
  return nearest;
}
