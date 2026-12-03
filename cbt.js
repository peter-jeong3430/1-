// CBT 모의고사 — 오른쪽 사이드바에서 실제 시험처럼 문제를 풉니다.
// 사용법: CBT.open([{ planet, q, options, answer(0부터), explain }], "제목")
// 시간: 문제당 1분 · 합격: 60점 이상 · 제출 전까지 답을 바꿀 수 있어요.

const CBT = (() => {
  const $ = id => document.getElementById(id);
  const panel = $("cbt");
  const MARKS = ["①", "②", "③", "④"];
  const PASS_SCORE = 60;
  const SECONDS_PER_Q = 60;

  let qs = [];           // 문제 목록
  let answers = [];      // 고른 보기 번호 (안 풀면 null)
  let cur = 0;           // 지금 보는 문제
  let timeLeft = 0;      // 남은 시간(초)
  let usedSec = 0;       // 푼 시간(초)
  let timer = null;
  let submitted = false;
  let confirmArmed = false;
  let reviewIdx = 0;

  /* ── 열기 · 닫기 ── */
  function open(questions, title) {
    panel.hidden = false;
    document.body.classList.add("cbt-open");
    // 시험 중에 닫았다가 다시 열면 이어서 풉니다.
    if (qs.length && !submitted) { startTimer(); return; }
    $("cbt-title").textContent = title;
    start(questions);
  }

  function close() {
    panel.hidden = true;
    document.body.classList.remove("cbt-open");
    stopTimer();      // 닫아 둔 동안은 시간이 멈춰요
  }

  function start(questions) {
    qs = questions;
    answers = new Array(qs.length).fill(null);
    cur = 0; usedSec = 0; reviewIdx = 0;
    submitted = false; confirmArmed = false;
    timeLeft = qs.length * SECONDS_PER_Q;
    $("cbt-exam").hidden = false;
    $("cbt-result").hidden = true;
    $("cbt-total").textContent = qs.length;
    buildGrid();
    render();
    showTime();
    startTimer();
  }

  /* ── 시간 ── */
  function startTimer() {
    stopTimer();
    timer = setInterval(() => {
      timeLeft--; usedSec++;
      showTime();
      if (timeLeft <= 0) submit(true);
    }, 1000);
  }
  function stopTimer() { clearInterval(timer); timer = null; }
  function fmt(sec) {
    sec = Math.max(0, sec);
    return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
  }
  function showTime() {
    const el = $("cbt-time");
    el.textContent = fmt(timeLeft);
    el.classList.toggle("warn", timeLeft <= 60);
  }

  /* ── 문제 화면 ── */
  function buildGrid() {
    const grid = $("cbt-grid");
    grid.innerHTML = "";
    qs.forEach((_, i) => {
      const cell = document.createElement("button");
      cell.className = "cbt-cell";
      cell.innerHTML = `<span class="n">${i + 1}</span><span class="a"></span>`;
      cell.onclick = () => { cur = i; render(); };
      grid.appendChild(cell);
    });
  }

  function render() {
    const item = qs[cur];
    $("cbt-qnum").textContent = `문제 ${cur + 1}`;
    $("cbt-topic").textContent = item.planet;
    $("cbt-q").textContent = item.q;
    const opts = $("cbt-options");
    opts.innerHTML = "";
    item.options.forEach((text, j) => {
      const btn = document.createElement("button");
      btn.className = "cbt-option" + (answers[cur] === j ? " picked" : "");
      btn.innerHTML = `<span class="mark">${MARKS[j]}</span>`;
      btn.append(text);
      btn.onclick = () => pick(j);
      opts.appendChild(btn);
    });
    $("cbt-prev").disabled = cur === 0;
    $("cbt-next").disabled = cur === qs.length - 1;

    [...$("cbt-grid").children].forEach((cell, i) => {
      cell.classList.toggle("now", i === cur);
      cell.classList.toggle("done", answers[i] !== null);
      cell.querySelector(".a").textContent = answers[i] === null ? "" : MARKS[answers[i]];
    });
    const left = answers.filter(a => a === null).length;
    $("cbt-left").textContent = left;
    if (!confirmArmed) $("cbt-submit").textContent = "답안 제출";
  }

  function pick(j) {
    if (submitted) return;
    answers[cur] = j;
    confirmArmed = false;
    render();
  }

  /* ── 제출 · 결과 ── */
  function submit(force = false) {
    if (submitted) return;
    const left = answers.filter(a => a === null).length;
    if (!force && left > 0 && !confirmArmed) {
      confirmArmed = true;
      $("cbt-submit").textContent = `안 푼 문제 ${left}개! 그래도 제출하려면 한 번 더 누르세요`;
      return;
    }
    stopTimer();
    submitted = true;
    showResult(force && timeLeft <= 0);
  }

  function showResult(timeUp) {
    const correct = qs.filter((q, i) => answers[i] === q.answer).length;
    const score = Math.round((correct / qs.length) * 100);
    const pass = score >= PASS_SCORE;
    $("cbt-exam").hidden = true;
    $("cbt-result").hidden = false;
    $("cbt-res-icon").textContent = pass ? "🏆" : "📚";
    $("cbt-res-score").textContent = score;
    const passEl = $("cbt-res-pass");
    passEl.textContent = pass ? "합격이에요! 🎉" : `불합격 (합격 기준 ${PASS_SCORE}점)`;
    passEl.className = "cbt-pass " + (pass ? "ok" : "no");
    $("cbt-res-detail").textContent =
      `${qs.length}문제 중 ${correct}문제 정답 · 걸린 시간 ${fmt(usedSec)}` + (timeUp ? " · ⏰ 시간 종료" : "");

    const grid = $("cbt-res-grid");
    grid.innerHTML = "";
    qs.forEach((q, i) => {
      const cell = document.createElement("span");
      const ok = answers[i] === q.answer;
      cell.className = "cbt-cell " + (ok ? "ok" : "no");
      cell.innerHTML = `<span class="n">${i + 1}</span><span class="a">${ok ? "○" : "✕"}</span>`;
      grid.appendChild(cell);
    });
    reviewIdx = 0;
    renderReview();
  }

  // 오답풀이 — 틀리거나 안 푼 문제를 ◀ ▶로 넘겨 봅니다.
  function renderReview() {
    const box = $("cbt-review");
    const wrong = qs.map((q, i) => ({ q, i })).filter(({ q, i }) => answers[i] !== q.answer);
    box.innerHTML = "";
    if (!wrong.length) {
      box.className = "review review-empty";
      box.textContent = "틀린 문제가 없어요. 완벽해요! 🌟";
      return;
    }
    box.className = "review";
    reviewIdx = Math.min(reviewIdx, wrong.length - 1);
    const { q, i } = wrong[reviewIdx];
    box.innerHTML = `
      <div class="review-head">
        <button class="review-nav" id="cbt-rev-prev" aria-label="이전 오답">◀</button>
        <span>📝 오답풀이 ${reviewIdx + 1} / ${wrong.length}</span>
        <button class="review-nav" id="cbt-rev-next" aria-label="다음 오답">▶</button>
      </div>
      <p class="review-q"><b></b> <span></span></p>
      <p class="review-ans mine">✗ 내 답: <span></span></p>
      <p class="review-ans right">✓ 정답: <span></span></p>
      <p class="review-explain">💡 <span></span></p>`;
    box.querySelector(".review-q b").textContent = `${i + 1}번 · ${q.planet}`;
    box.querySelector(".review-q span").textContent = q.q;
    box.querySelector(".mine span").textContent =
      answers[i] === null ? "안 풀었어요" : `${MARKS[answers[i]]} ${q.options[answers[i]]}`;
    box.querySelector(".right span").textContent = `${MARKS[q.answer]} ${q.options[q.answer]}`;
    box.querySelector(".review-explain span").textContent = q.explain || "해설이 아직 없어요.";
    const prev = $("cbt-rev-prev"), next = $("cbt-rev-next");
    prev.disabled = reviewIdx === 0;
    next.disabled = reviewIdx === wrong.length - 1;
    prev.onclick = () => { reviewIdx--; renderReview(); };
    next.onclick = () => { reviewIdx++; renderReview(); };
  }

  /* ── 버튼 · 키보드 ── */
  $("cbt-close").onclick = close;
  $("cbt-prev").onclick = () => { if (cur > 0) { cur--; render(); } };
  $("cbt-next").onclick = () => { if (cur < qs.length - 1) { cur++; render(); } };
  $("cbt-submit").onclick = () => submit();
  $("cbt-retry").onclick = () => start(qs);

  // 1~4: 답 고르기 · ← →: 문제 이동 · Esc: 닫기 (가운데 팝업이 열려 있으면 그쪽이 먼저)
  document.addEventListener("keydown", e => {
    if (panel.hidden || document.querySelector(".modal-backdrop.open")) return;
    if (e.key === "Escape") return close();
    if (submitted) return;
    if (/^[1-4]$/.test(e.key) && Number(e.key) <= qs[cur].options.length) pick(Number(e.key) - 1);
    else if (e.key === "ArrowLeft") $("cbt-prev").click();
    else if (e.key === "ArrowRight") $("cbt-next").click();
  });

  return { open, close };
})();
