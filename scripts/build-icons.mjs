// 地図の形からアイコンを作る。使い方: node scripts/build-icons.mjs
// PNGへの書き出しに Google Chrome を使う(場所は環境変数 CHROME で変えられる)。
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseShapes, bounds } from "../js/lib/geometry.js";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const shapes = parseShapes(readFileSync(at("data/japan-map.svg"), "utf8"));

// 小さく表示しても形がわかるよう、細かい島は省く
// 地図では左上に分けてある北海道を、本来の位置(青森の北)に戻す。ずれは map-full.svg から計算した値
const HOKKAIDO_OFFSET = [760, -431];
const rings = [...shapes].flatMap(([code, list]) => list.filter((ring, i) => {
  const b = bounds([ring]);
  return i === 0 || b.w * b.h > 500;
}).map((ring) => (code === "01" ? ring.map(([x, y]) => [x + HOKKAIDO_OFFSET[0], y + HOKKAIDO_OFFSET[1]]) : ring)));
const box = bounds(rings);
const path = rings.map((ring) => `M${ring.map((p) => p.map(Math.round).join(",")).join("L")}Z`).join("");

/** diameter: 絵柄を収める円の直径(全体に対する割合) */
function icon(diameter, radius = 0) {
  const scale = (512 * diameter) / Math.hypot(box.w, box.h);
  const x = 256 - (box.x + box.w / 2) * scale;
  const y = 256 - (box.y + box.h / 2) * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="#5bbfe8"/>`
    + `<path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(4)})" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round" d="${path}"/></svg>\n`;
}

writeFileSync(at("icons/icon.svg"), icon(1.2, 96));
const work = mkdtempSync(join(tmpdir(), "icons-"));
for (const [name, size, svg] of [
  ["icon-192.png", 192, icon(1.2)],
  ["icon-512.png", 512, icon(1.2)],
  ["icon-maskable-512.png", 512, icon(0.8)],
  ["apple-touch-icon.png", 180, icon(1.2)],
]) {
  const page = join(work, "icon.html");
  writeFileSync(page, `<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  execFileSync(CHROME, ["--headless=new", `--user-data-dir=${join(work, "profile")}`, "--force-device-scale-factor=1",
    "--hide-scrollbars", `--window-size=${size},${size}`, `--screenshot=${at(`icons/${name}`)}`, `file://${page}`], { stdio: "ignore" });
}
rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
