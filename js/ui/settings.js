import { applyRuby } from "../lib/ruby.js";
import { setSoundEnabled, play } from "../lib/sound.js";
import { html, backBar, ask } from "./common.js";
import { renderInstallGuide } from "./install.js";

export function renderSettings({ root, store, version }) {
  const page = html(`<div class="page">${backBar("せってい")}
    <label class="switch"><span>ふりがな</span><input type="checkbox" role="switch" name="ruby"></label>
    <label class="switch"><span>こうかおん</span><input type="checkbox" role="switch" name="sound"></label>
    <section><h2>ホームがめんに ついか</h2><div class="guide"></div></section>
    <section><h2>きろく</h2><button type="button" class="reset">きろくを ぜんぶ けす</button><p class="reset-done" role="status"></p></section>
    <section class="about"><h2>この アプリに ついて</h2>
      <p>バージョン ${version}</p>
      <p>地図:Geolonia「japanese-prefectures」(原図:Wikipedia 日本地図.svg、Lincun氏作)GFDL</p>
      <p>記録はこの端末の中だけに保存され、外部には送信されません。</p></section></div>`);
  const [rubyBox, soundBox] = page.querySelectorAll("input");
  rubyBox.checked = store.settings.ruby;
  soundBox.checked = store.settings.sound;
  rubyBox.addEventListener("change", () => {
    store.updateSettings({ ruby: rubyBox.checked });
    applyRuby(rubyBox.checked);
  });
  soundBox.addEventListener("change", () => {
    store.updateSettings({ sound: soundBox.checked });
    setSoundEnabled(soundBox.checked);
    play("correct");
  });
  page.querySelector(".reset").addEventListener("click", async () => {
    if (!(await ask("きろくを ぜんぶ けす?<br>もとには もどせないよ", "けす", "けさない"))) return;
    store.resetRecords();
    page.querySelector(".reset-done").textContent = "きろくを けしたよ";
  });
  root.append(page);
  renderInstallGuide(page.querySelector(".guide"));
}
