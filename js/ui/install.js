// ホーム画面への追加の案内(保護者向け)。
import { html } from "./common.js";

let promptEvent = null;
let onAvailable = () => {};

addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  promptEvent = event;
  onAvailable();
});
addEventListener("appinstalled", () => { promptEvent = null; onAvailable(); });

const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

const IOS_STEPS = `<ol class="steps">
  <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg><span>Safariの「共有」ボタンをおす</span></li>
  <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM12 8v8M8 12h8"/></svg><span>「ホーム画面に追加」をえらぶ</span></li>
</ol>`;

const installButton = () => {
  const button = html(`<button type="button" class="primary">ホームがめんに ついか</button>`);
  button.addEventListener("click", async () => {
    const event = promptEvent;
    promptEvent = null;
    await event.prompt();
    onAvailable();
  });
  return button;
};

/** ホームに出す案内。閉じたら次からは出さない。 */
export function renderInstallHint(container, store) {
  const draw = () => {
    container.replaceChildren();
    if (isStandalone() || store.settings.installHintClosed || !(promptEvent || isIos())) return;
    const card = html(`<section class="hint"><button type="button" class="close" aria-label="とじる">×</button>
      <h2>おうちの方へ</h2><p>ホーム画面に追加すると、アプリのように使えます。</p></section>`);
    card.append(promptEvent ? installButton() : html(IOS_STEPS));
    card.querySelector(".close").addEventListener("click", () => {
      store.updateSettings({ installHintClosed: true });
      draw();
    });
    container.append(card);
  };
  onAvailable = draw;
  draw();
}

/** せってい画面に出す案内。いつでも見られる。 */
export function renderInstallGuide(container) {
  const draw = () => {
    container.replaceChildren();
    if (isStandalone()) {
      container.append(html("<p>ホーム画面から ひらいています。</p>"));
    } else if (promptEvent) {
      container.append(installButton());
    } else {
      container.append(
        html("<p><b>iPhone・iPad</b></p>"), html(IOS_STEPS),
        html("<p><b>Android</b><br>Chromeのメニューから「ホーム画面に追加」または「アプリをインストール」をえらぶ</p>"),
      );
    }
  };
  onAvailable = draw;
  draw();
}
