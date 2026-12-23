// 白地図の部品。色付け、拡大・移動、タップ判定を受け持つ。どのクイズからも使える。
import { parseShapes, bounds, boundsOf, hitTest } from "./geometry.js";

const MAX_ZOOM = 6;
const TAP_SLOP = 10; // これ未満の移動ならタップとみなす(px)
const HIT_RADIUS = 12; // 小さい都道府県のためのタップ補正(px)
const FULL = { x: 0, y: 0, w: 1000, h: 1000 };

let cache = null;

/**
 * @param {string} svgText data/japan-map.svg の中身
 * @param {string[]|null} focus はじめに拡大する都道府県。null なら日本全体
 * @param {boolean} zoomable ピンチ・ドラッグ・ボタンで拡大できるようにする
 * @param {(code: string) => void} [onTap]
 */
export function createMap({ parent, svgText, focus = null, selectable = [], zoomable = false, onTap = null, label = "日本地図" }) {
  if (cache?.svgText !== svgText) cache = { svgText, shapes: parseShapes(svgText) };
  const { shapes } = cache;

  const root = document.createElement("div");
  root.className = "map-box";
  const svg = document.importNode(new DOMParser().parseFromString(svgText, "image/svg+xml").documentElement, true);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);
  svg.querySelectorAll("title, desc").forEach((el) => el.remove()); // 県名のツールチップで答えが見えないように
  const groups = new Map();
  for (const g of svg.querySelectorAll("[data-code]")) {
    g.dataset.code = g.dataset.code.padStart(2, "0");
    groups.set(g.dataset.code, g);
    g.classList.toggle("is-dim", !selectable.includes(g.dataset.code));
  }
  root.append(svg);
  parent.append(root);

  // --- 表示範囲 ---
  let size = { w: 1, h: 1 };
  let home = FULL;
  let view = FULL;
  let animation = 0;

  /** 四角形を余白付きで、表示領域の縦横比に合わせて広げる */
  const fit = (box, padding = 0.06) => {
    const pad = Math.max(box.w, box.h) * padding;
    const ratio = size.w / size.h;
    const w = Math.max(box.w + pad * 2, (box.h + pad * 2) * ratio);
    const h = w / ratio;
    return { x: box.x + box.w / 2 - w / 2, y: box.y + box.h / 2 - h / 2, w, h };
  };
  const clamp = (v) => {
    const w = Math.min(home.w, Math.max(home.w / MAX_ZOOM, v.w));
    const h = (w * size.h) / size.w;
    return {
      w, h,
      x: Math.min(home.x + home.w - w, Math.max(home.x, v.x)),
      y: Math.min(home.y + home.h - h, Math.max(home.y, v.y)),
    };
  };
  const show = (v) => {
    view = v;
    svg.setAttribute("viewBox", [v.x, v.y, v.w, v.h].map((n) => n.toFixed(2)).join(" "));
  };
  const moveTo = (target) => {
    cancelAnimationFrame(animation);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return show(target);
    const from = view;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / 280));
      const k = t * (2 - t);
      show(Object.fromEntries(["x", "y", "w", "h"].map((key) => [key, from[key] + (target[key] - from[key]) * k])));
      if (t < 1) animation = requestAnimationFrame(step);
    };
    animation = requestAnimationFrame(step);
  };
  const zoomAt = (scale, at = { x: view.x + view.w / 2, y: view.y + view.h / 2 }, from = view) => {
    const w = Math.min(home.w, Math.max(home.w / MAX_ZOOM, from.w / scale));
    const k = w / from.w;
    return clamp({ w, x: at.x - (at.x - from.x) * k, y: at.y - (at.y - from.y) * k });
  };

  const layout = () => {
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const zoom = home.w / view.w;
    const center = { x: view.x + view.w / 2, y: view.y + view.h / 2 };
    size = { w: rect.width, h: rect.height };
    home = focus ? fit(boundsOf(shapes, focus)) : fit(FULL, 0);
    cancelAnimationFrame(animation);
    const w = home.w / zoom;
    const h = (w * size.h) / size.w;
    show(zoom > 1.001 ? clamp({ w, x: center.x - w / 2, y: center.y - h / 2 }) : home);
  };
  if (zoomable) root.classList.add("is-zoomable"); // 地図の高さが変わるので、大きさを測る前に付ける
  layout();
  new ResizeObserver(layout).observe(root);

  // --- 指の操作 ---
  const toMap = (event) => {
    const rect = svg.getBoundingClientRect();
    return {
      x: view.x + ((event.clientX - rect.left) / rect.width) * view.w,
      y: view.y + ((event.clientY - rect.top) / rect.height) * view.h,
    };
  };
  const pointers = new Map();
  let gesture = null;
  let tapStart = null;

  /** 指の本数が変わるたびに、いまの表示を基準にし直す */
  const beginGesture = () => {
    const points = [...pointers.values()];
    if (!points.length) { gesture = null; return; }
    const mid = middle(points);
    gesture = { view, mid, distance: spread(points), at: toMap({ clientX: mid.x, clientY: mid.y }) };
  };
  const middle = (p) => ({
    x: p.reduce((s, q) => s + q.x, 0) / p.length,
    y: p.reduce((s, q) => s + q.y, 0) / p.length,
  });
  const spread = (p) => (p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0);

  svg.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    cancelAnimationFrame(animation);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    tapStart = pointers.size === 1 ? { x: event.clientX, y: event.clientY } : null;
    if (zoomable) {
      svg.setPointerCapture(event.pointerId);
      beginGesture();
    }
  });
  svg.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (tapStart && Math.hypot(event.clientX - tapStart.x, event.clientY - tapStart.y) >= TAP_SLOP) tapStart = null;
    if (!zoomable || tapStart) return;
    const points = [...pointers.values()];
    const mid = middle(points);
    const scale = gesture.distance ? spread(points) / gesture.distance : 1;
    const zoomed = zoomAt(scale, gesture.at, gesture.view);
    show(clamp({
      ...zoomed,
      x: zoomed.x - ((mid.x - gesture.mid.x) / size.w) * zoomed.w,
      y: zoomed.y - ((mid.y - gesture.mid.y) / size.h) * zoomed.h,
    }));
  });
  const release = (event) => {
    if (!pointers.delete(event.pointerId)) return;
    if (event.type === "pointerup" && tapStart && onTap) {
      const { x, y } = toMap(event);
      const code = hitTest(shapes, selectable, [x, y], (HIT_RADIUS / size.w) * view.w);
      if (code) onTap(code);
    }
    tapStart = null;
    if (zoomable) beginGesture();
  };
  svg.addEventListener("pointerup", release);
  svg.addEventListener("pointercancel", release);
  if (!zoomable) svg.addEventListener("pointerleave", release);

  if (zoomable) {
    svg.addEventListener("wheel", (event) => {
      event.preventDefault();
      cancelAnimationFrame(animation);
      show(zoomAt(Math.exp(-event.deltaY * 0.002), toMap(event)));
    }, { passive: false });
    const tools = document.createElement("div");
    tools.className = "map-tools";
    for (const [text, name, action] of [
      ["+", "おおきく する", () => moveTo(zoomAt(1.8))],
      ["−", "ちいさく する", () => moveTo(zoomAt(1 / 1.8))],
      ["もとにもどす", "もとにもどす", () => moveTo(home)],
    ]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.setAttribute("aria-label", name);
      button.addEventListener("click", action);
      tools.append(button);
    }
    root.append(tools);
  }

  return {
    root,
    /** 都道府県に状態クラスを付ける。同じ状態は一度に1つの都道府県だけ。 */
    mark(state, code) {
      const className = `is-${state}`;
      groups.forEach((g) => g.classList.remove(className));
      const g = groups.get(code);
      if (!g) return;
      g.classList.add(className);
      g.parentNode.append(g); // 枠線がとなりの県に隠れないように前面へ
    },
    /** 都道府県ごとに状態クラスを付ける(きろく画面用) */
    paint(stateOf) {
      groups.forEach((g, code) => g.classList.add(`is-${stateOf(code)}`));
    },
    /** 指定した都道府県が見えていなければ、全部入るところまで動かす */
    reveal(codes) {
      const box = bounds(codes.flatMap((c) => [shapes.get(c)[0]]));
      const visible = box.x >= view.x && box.y >= view.y && box.x + box.w <= view.x + view.w && box.y + box.h <= view.y + view.h;
      if (!visible) moveTo(clamp(fit(box, 0.3)));
    },
  };
}
