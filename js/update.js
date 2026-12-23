// Service Worker の登録と、新しいバージョンのお知らせ。
import { html } from "./ui/common.js";

let registration = null;
let bannerSlot = null;

function draw() {
  if (!bannerSlot?.isConnected || !registration?.waiting || !navigator.serviceWorker.controller) return;
  const banner = html(`<div class="update" role="status"><span>あたらしく なりました</span><button type="button" class="primary">こうしん</button></div>`);
  banner.querySelector("button").addEventListener("click", () => {
    navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
    registration.waiting.postMessage("skipWaiting");
  });
  bannerSlot.replaceChildren(banner);
}

/** ホームにだけ出す。クイズの途中では何も起きない。 */
export function renderUpdateBanner(slot) {
  bannerSlot = slot;
  draw();
}

async function checkVersion(current) {
  try {
    const { version } = await (await fetch("./version.json", { cache: "no-store" })).json();
    if (version !== current) await registration.update();
  } catch { /* オフラインなら次の機会に */ }
}

export async function startUpdates(currentVersion) {
  if (!("serviceWorker" in navigator)) return;
  try {
    registration = await navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });
  } catch { return; }
  const watch = (worker) => worker?.addEventListener("statechange", draw);
  watch(registration.installing);
  registration.addEventListener("updatefound", () => watch(registration.installing));
  draw();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkVersion(currentVersion);
  });
}
