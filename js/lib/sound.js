// 効果音を Web Audio API で作る(音声ファイルは持たない)。
let context = null;
let enabled = true;

const TUNES = {
  correct: [[784, 0, 0.12], [1047, 0.12, 0.25]],
  wrong: [[330, 0, 0.16], [277, 0.16, 0.24]],
  finish: [[523, 0, 0.13], [659, 0.13, 0.13], [784, 0.26, 0.13], [1047, 0.39, 0.4]],
};

export function setSoundEnabled(value) { enabled = value; }

export function play(name) {
  const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!enabled || !AudioContext) return;
  try {
    context ??= new AudioContext();
    if (context.state !== "running") context.resume().catch(() => {});
    for (const [frequency, delay, length] of TUNES[name]) {
      const start = context.currentTime + delay;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = "triangle";
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain).connect(context.destination);
      osc.start(start);
      osc.stop(start + length + 0.02);
    }
  } catch { /* 音が出せなくてもクイズは続ける */ }
}
