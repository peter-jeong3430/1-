// 효과음(SFX) — 소리 파일 없이 브라우저(Web Audio)가 직접 소리를 만들어 냅니다.
// 사용법: playSfx("warp")   카드에서는 data-sfx="warp" 처럼 붙이면 누를 때 납니다.

let audioCtx = null;
function getAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

// 음 하나: 파형, 시작·끝 주파수(Hz), 시작 시각, 길이(초), 크기
function tone(ctx, { type = "sine", from, to = from, at = 0, dur = 0.3, vol = 0.2 }) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const SFX = {
  // 워프: 낮은 소리가 위로 솟구친 뒤 반짝이는 별 소리
  warp(ctx) {
    tone(ctx, { type: "sawtooth", from: 120, to: 900, dur: 0.45, vol: 0.08 });
    tone(ctx, { type: "sine", from: 240, to: 1800, dur: 0.45, vol: 0.12 });
    [1568, 2093, 2637, 3136].forEach((f, i) =>
      tone(ctx, { type: "triangle", from: f, at: 0.35 + i * 0.07, dur: 0.25, vol: 0.07 }));
  },
  // 열기(금성): 뜨거운 공기가 일렁이듯 살짝 어긋난 두 음이 부풀어 오름
  heat(ctx) {
    tone(ctx, { type: "sine", from: 330, to: 660, dur: 0.6, vol: 0.12 });
    tone(ctx, { type: "sine", from: 336, to: 672, dur: 0.6, vol: 0.12 });
    tone(ctx, { type: "triangle", from: 990, to: 1320, at: 0.3, dur: 0.3, vol: 0.05 });
  },
  // 차임(지구): 밝은 화음이 차례로 울림 (도-미-솔-도)
  chime(ctx) {
    [523, 659, 784, 1047].forEach((f, i) =>
      tone(ctx, { type: "triangle", from: f, at: i * 0.09, dur: 0.4, vol: 0.1 }));
  },
  // 우르릉(화성): 붉은 땅이 울리는 낮은 소리
  rumble(ctx) {
    tone(ctx, { type: "sawtooth", from: 90, to: 55, dur: 0.6, vol: 0.12 });
    tone(ctx, { type: "square", from: 180, to: 110, dur: 0.4, vol: 0.04 });
  },
  // 폭풍(목성): 크고 낮은 소용돌이가 휘몰아침
  storm(ctx) {
    tone(ctx, { type: "sawtooth", from: 60, to: 220, dur: 0.35, vol: 0.1 });
    tone(ctx, { type: "sawtooth", from: 220, to: 70, at: 0.3, dur: 0.35, vol: 0.1 });
    tone(ctx, { type: "sine", from: 110, to: 440, dur: 0.65, vol: 0.08 });
  },
  // 고리(토성): 종소리처럼 맑고 길게 남는 울림
  ring(ctx) {
    tone(ctx, { type: "sine", from: 1047, dur: 0.9, vol: 0.12 });
    tone(ctx, { type: "sine", from: 1568, dur: 0.7, vol: 0.06 });
    tone(ctx, { type: "triangle", from: 2093, at: 0.12, dur: 0.6, vol: 0.04 });
  },
  // 기울기(천왕성): 옆으로 누워 구르듯 내려갔다 올라옴
  tilt(ctx) {
    tone(ctx, { type: "triangle", from: 900, to: 300, dur: 0.3, vol: 0.12 });
    tone(ctx, { type: "triangle", from: 300, to: 900, at: 0.28, dur: 0.3, vol: 0.12 });
  },
  // 바람(해왕성): 멀리서 세찬 바람이 지나감
  wind(ctx) {
    tone(ctx, { type: "sine", from: 2200, to: 500, dur: 0.7, vol: 0.07 });
    tone(ctx, { type: "sine", from: 1600, to: 350, at: 0.08, dur: 0.6, vol: 0.06 });
    tone(ctx, { type: "triangle", from: 1200, to: 250, at: 0.15, dur: 0.5, vol: 0.04 });
  }
};

function playSfx(name) {
  try {
    if (SFX[name]) SFX[name](getAudio());
  } catch (e) {
    // 소리를 낼 수 없는 환경이면 조용히 넘어갑니다.
  }
}
