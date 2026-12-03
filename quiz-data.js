// 문제 파일(data/quiz.csv)을 읽어 오는 공통 코드
// CSV 열: 페이지, 주제, 문제, 보기1, 보기2, 보기3, 보기4, 정답(1~4), 해설

// CSV 글을 줄·칸으로 나눕니다. "..."로 감싼 칸 안의 쉼표와 줄바꿈도 처리합니다.
function parseCSV(text) {
  text = text.replace(/^﻿/, "");          // 엑셀이 붙이는 BOM 제거
  const rows = [];
  let row = [], cell = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ""));   // 빈 줄 제외
}

// 한 페이지의 문제를 [{ topic, q, options, answer(0부터) }] 모양으로 돌려줍니다.
async function loadQuizzes(page) {
  const res = await fetch("data/quiz.csv", { cache: "no-store" });
  if (!res.ok) throw new Error("quiz.csv를 읽지 못했어요.");
  const [header, ...rows] = parseCSV(await res.text());
  const col = name => header.indexOf(name);
  return rows
    .filter(r => r[col("페이지")].trim() === page)
    .map(r => {
      const options = ["보기1", "보기2", "보기3", "보기4"]
        .map(n => (r[col(n)] || "").trim())
        .filter(o => o !== "");
      return {
        topic: r[col("주제")].trim(),
        q: r[col("문제")].trim(),
        options,
        answer: Number(r[col("정답")]) - 1,
        explain: col("해설") >= 0 ? (r[col("해설")] || "").trim() : ""
      };
    });
}

// 파일을 더블클릭해서 열면(file://) 브라우저가 CSV를 막기 때문에 안내 문구를 보여 줍니다.
function quizLoadErrorMessage() {
  return location.protocol === "file:"
    ? "문제를 불러오려면 폴더의 '서버 실행.bat'을 눌러 열어 주세요."
    : "문제 파일(data/quiz.csv)을 불러오지 못했어요.";
}
