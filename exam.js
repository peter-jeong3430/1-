// 시험지 페이지 — data/quiz.csv의 모든 문제(홈 + 태양계)를 한 장의 시험지로 풉니다.
// 시간: 문제당 1분 · 합격: 60점 이상 · 제출하면 문항마다 ○✕ 채점과 해설이 나와요.

(() => {
  const $ = id => document.getElementById(id);
  const MARKS = ["①", "②", "③", "④"];
  const PASS_SCORE = 60;
  const SECONDS_PER_Q = 60;
  const SECTIONS = [
    { page: "홈", title: "Ⅰ. 우주 기초" },
    { page: "태양계", title: "Ⅱ. 태양계" }
  ];

  let qs = [];            // [{ page, topic, q, options, answer, explain }]
  let answers = [];
  let timeLeft = 0, usedSec = 0, timer = null;
  let started = false, submitted = false, confirmArmed = false;

  // 날짜
  const d = new Date();
  $("info-date").textContent = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;

  /* ── 문제 불러오기 ── */
  Promise.all(SECTIONS.map(s => loadQuizzes(s.page).then(list => list.map(q => ({ ...q, page: s.page })))))
    .then(lists => {
      qs = lists.flat();
      $("info-count").textContent = qs.length;
      $("info-time").textContent = Math.round(qs.length * SECONDS_PER_Q / 60);
      const btn = $("exam-start");
      btn.disabled = false;
      btn.textContent = "✏️ 시험 시작";
    })
    .catch(() => {
      $("exam-start").textContent = quizLoadErrorMessage();
    });

  /* ── 시험지 그리기 ── */
  function buildPaper() {
    const paper = $("exam-paper");
    paper.innerHTML = "";
    let no = 0;
    SECTIONS.forEach(sec => {
      const list = qs.map((q, i) => ({ q, i })).filter(x => x.q.page === sec.page);
      if (!list.length) return;
      const h = document.createElement("h3");
      h.className = "exam-section";
      h.textContent = sec.title;
      paper.appendChild(h);
      list.forEach(({ q, i }) => {
        no++;
        const box = document.createElement("article");
        box.className = "exam-q";
        box.id = "q" + i;
        box.innerHTML = `
          <div class="exam-q-head">
            <span class="exam-no">${no}</span>
            <p class="exam-text"></p>
            <span class="exam-topic"></span>
          </div>
          <div class="exam-options"></div>
          <div class="exam-mark" aria-hidden="true"></div>
          <p class="exam-explain" hidden></p>`;
        box.querySelector(".exam-text").textContent = q.q;
        box.querySelector(".exam-topic").textContent = q.topic;
        const opts = box.querySelector(".exam-options");
        q.options.forEach((text, j) => {
          const b = document.createElement("button");
          b.className = "exam-opt";
          b.innerHTML = `<span class="mark">${MARKS[j]}</span>`;
          b.append(text);
          b.onclick = () => pick(i, j);
          opts.appendChild(b);
        });
        paper.appendChild(box);
      });
    });

    const grid = $("omr-grid");
    grid.innerHTML = "";
    qs.forEach((_, i) => {
      const cell = document.createElement("button");
      cell.className = "omr-cell";
      cell.innerHTML = `<span class="n">${i + 1}</span><span class="a"></span>`;
      cell.onclick = () => $("q" + i).scrollIntoView({ behavior: "smooth", block: "center" });
      grid.appendChild(cell);
    });
  }

  function refresh() {
    qs.forEach((q, i) => {
      const box = $("q" + i);
      [...box.querySelectorAll(".exam-opt")].forEach((b, j) => b.classList.toggle("picked", answers[i] === j));
      box.classList.toggle("done", answers[i] !== null);
      const cell = $("omr-grid").children[i];
      cell.classList.toggle("done", answers[i] !== null);
      cell.querySelector(".a").textContent = answers[i] === null ? "" : MARKS[answers[i]];
    });
    $("omr-left").textContent = answers.filter(a => a === null).length;
    if (!confirmArmed) $("omr-submit").textContent = "답안 제출";
  }

  function pick(i, j) {
    if (!started || submitted) return;
    answers[i] = j;
    confirmArmed = false;
    refresh();
  }

  /* ── 시작 · 시간 ── */
  function start() {
    answers = new Array(qs.length).fill(null);
    timeLeft = qs.length * SECONDS_PER_Q;
    usedSec = 0;
    started = true; submitted = false; confirmArmed = false;
    document.body.classList.remove("graded", "only-wrong");
    $("exam-result").hidden = true;
    $("exam-layout").hidden = false;
    $("exam-start").hidden = true;
    $("omr-submit").hidden = false;
    buildPaper();
    refresh();
    showTime();
    clearInterval(timer);
    timer = setInterval(() => {
      timeLeft--; usedSec++;
      showTime();
      if (timeLeft <= 0) submit(true);
    }, 1000);
    $("exam-paper").scrollIntoView({ behavior: "smooth" });
  }

  function fmt(sec) {
    sec = Math.max(0, sec);
    return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
  }
  function showTime() {
    $("omr-time").textContent = fmt(timeLeft);
    $("omr-time").classList.toggle("warn", timeLeft <= 60);
  }

  /* ── 제출 · 채점 ── */
  function submit(force = false) {
    if (!started || submitted) return;
    const left = answers.filter(a => a === null).length;
    if (!force && left > 0 && !confirmArmed) {
      confirmArmed = true;
      $("omr-submit").textContent = `안 푼 문제 ${left}개! 한 번 더 누르면 제출`;
      return;
    }
    clearInterval(timer);
    submitted = true;
    grade(force && timeLeft <= 0);
  }

  function grade(timeUp) {
    let correct = 0;
    qs.forEach((q, i) => {
      const ok = answers[i] === q.answer;
      if (ok) correct++;
      const box = $("q" + i);
      box.classList.add(ok ? "right" : "wrong");
      const buttons = box.querySelectorAll(".exam-opt");
      buttons.forEach(b => b.disabled = true);
      buttons[q.answer].classList.add("correct");
      if (!ok && answers[i] !== null) buttons[answers[i]].classList.add("wrong");
      box.querySelector(".exam-mark").textContent = ok ? "○" : "✕";
      const ex = box.querySelector(".exam-explain");
      ex.hidden = false;
      ex.textContent = (ok ? "💡 " : (answers[i] === null ? "⚠ 안 푼 문제 · 💡 " : "💡 ")) + (q.explain || "해설이 아직 없어요.");
      const cell = $("omr-grid").children[i];
      cell.classList.add(ok ? "ok" : "no");
    });
    document.body.classList.add("graded");
    $("omr-submit").hidden = true;

    const score = Math.round((correct / qs.length) * 100);
    const pass = score >= PASS_SCORE;
    const name = $("exam-name").value.trim();
    $("res-stamp").textContent = pass ? "합격" : "불합격";
    $("res-stamp").className = "exam-stamp " + (pass ? "ok" : "no");
    $("res-name").textContent = name ? `${name} 님의 결과` : "시험 결과";
    $("res-score").textContent = score;
    $("res-detail").textContent =
      `${qs.length}문항 중 ${correct}문항 정답 · 걸린 시간 ${fmt(usedSec)}` + (timeUp ? " · ⏰ 시간 종료" : "") +
      ` · 합격 기준 ${PASS_SCORE}점`;
    $("exam-result").hidden = false;
    $("res-wrong").textContent = "✕ 틀린 문제만 보기";
    $("exam-result").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ── 버튼 ── */
  $("exam-start").onclick = start;
  $("omr-submit").onclick = () => submit();
  $("res-retry").onclick = () => { $("exam-start").hidden = false; start(); };
  $("res-print").onclick = () => window.print();
  $("omr-print").onclick = () => window.print();
  $("res-wrong").onclick = () => {
    const on = document.body.classList.toggle("only-wrong");
    $("res-wrong").textContent = on ? "📄 모든 문제 보기" : "✕ 틀린 문제만 보기";
  };
})();
