// คำถาม เฉลย และสถานะแบบฝึกหัด
const questionPool = [
  {
    q: "ตัวต้านทาน 4 แถบ: เหลือง ม่วง แดง ทอง มีค่าเท่าไร?",
    a: ["4.7 kΩ ±5%", "47 kΩ ±5%", "4.7 Ω ±5%", "470 Ω ±1%"],
    correct: 0,
    why: "เหลือง = 4, ม่วง = 7, แดง = ×100, ทอง = ±5% → 4700 Ω",
  },
  {
    q: "ตัวต้านทาน 4 แถบ: น้ำตาล ดำ ส้ม ทอง มีค่าเท่าไร?",
    a: ["100 Ω", "1 kΩ", "10 kΩ ±5%", "100 kΩ"],
    correct: 2,
    why: "10 × 10³ = 10,000 Ω และทอง ±5%",
  },
  {
    q: "รหัสตัวต้านทาน SMD “472” อ่านได้เท่าไร?",
    a: ["472 Ω", "47 kΩ", "4.7 kΩ", "4.7 MΩ"],
    correct: 2,
    why: "47 × 10² = 4,700 Ω = 4.7 kΩ",
  },
  {
    q: "รหัส SMD “1001” (แบบ 4 ตัวเลข) หมายถึง?",
    a: ["100 Ω", "1 kΩ", "10 kΩ", "100 kΩ"],
    correct: 1,
    why: "100 × 10¹ = 1000 Ω = 1 kΩ",
  },
  {
    q: "รหัส “4R7” บนตัวต้านทาน SMD อ่านได้เท่าไร?",
    a: ["47 Ω", "4.7 Ω", "470 Ω", "4.7 kΩ"],
    correct: 1,
    why: "R แทนตำแหน่งจุดทศนิยม",
  },
  {
    q: "ตัวเก็บประจุเซรามิกรหัส “104” มีค่าเท่าไร?",
    a: ["10 nF", "100 nF", "104 µF", "1 nF"],
    correct: 1,
    why: "10 × 10⁴ pF = 100,000 pF = 100 nF",
  },
  {
    q: "ตัวเก็บประจุรหัส “103” มีค่าเท่าไร?",
    a: ["10 nF", "100 nF", "1 µF", "103 nF"],
    correct: 0,
    why: "10 × 10³ pF = 10 nF",
  },
  {
    q: "รหัส “4R7” บน power inductor บางรุ่นหมายถึง?",
    a: ["4.7 Ω", "4.7 µH", "47 µF", "470 nH"],
    correct: 1,
    why: "ในระบบรหัสบางผู้ผลิต R ใช้เป็นทศนิยมของค่า µH; ตรวจ datasheet เสมอ",
  },
  {
    q: "MLCC 0402 SMD ที่ไม่มีรหัส จะหาค่าได้แม่นยำสุดด้วยวิธีใด?",
    a: [
      "เดาจากสีตัวถัง",
      "วัดความหนาอย่างเดียว",
      "ตรวจ BOM/datasheet หรือใช้ LCR meter",
      "ดูจำนวนขาที่มี",
    ],
    correct: 2,
    why: "อุปกรณ์ขนาดเล็กจำนวนมากไม่มีรหัสและหน้าตาคล้ายกัน",
  },
  {
    q: "แถบด้านข้างบน aluminum electrolytic โดยทั่วไปบ่งชี้อะไร?",
    a: ["ขั้วบวก", "ขั้วลบ", "ค่าความจุ", "อุณหภูมิ"],
    correct: 1,
    why: "โดยทั่วไปปลอกของ aluminum electrolytic มีแถบขั้วลบ (−)",
  },
  {
    q: "แถบบนตัวเก็บประจุแทนทาลัม SMD แบบ molded มักบ่งชี้ขั้วใด?",
    a: ["ขั้วบวก", "ขั้วลบ", "กราวด์", "ไม่เกี่ยวกับขั้ว"],
    correct: 0,
    why: "molded tantalum ทั่วไปบ่งชี้ด้านบวก (+) ต้องตรวจคู่มือรุ่นจริง",
  },
  {
    q: "Ferrite bead มีข้อความ “600 Ω @ 100 MHz” นั่นหมายถึง?",
    a: [
      "มีค่า L = 600 µH",
      "ทนแรงดัน 600 V",
      "มีอิมพีแดนซ์ 600 Ω ที่ 100 MHz",
      "ทนกระแส 600 A",
    ],
    correct: 2,
    why: "ค่าที่ระบุเป็น impedance ของวัสดุที่ความถี่นั้น ไม่ใช่ความเหนี่ยวนำโดยตรง",
  },
  {
    q: "ขนาด SMD “0805” (imperial) หมายถึงอะไร?",
    a: [
      "กำลัง 805 W",
      "ขนาดประมาณ 0.08 × 0.05 นิ้ว",
      "ความต้านทาน 805 Ω",
      "ผลิตปี 2008 เดือน 05",
    ],
    correct: 1,
    why: "รหัส package 0805 แบบ imperial ระบุขนาดโดยประมาณเป็นนิ้ว",
  },
  {
    q: "ตัวต้านทาน 5 แถบ: น้ำตาล ดำ ดำ แดง น้ำตาล มีค่า?",
    a: ["10 kΩ ±1%", "1 kΩ ±5%", "100 kΩ ±1%", "10 Ω ±1%"],
    correct: 0,
    why: "100 × 10² = 10 kΩ และน้ำตาล ±1%",
  },
  {
    q: "ตัวเก็บประจุชนิดใดต่อกลับขั้วต้องระวังเป็นพิเศษ?",
    a: [
      "MLCC ทั่วไป",
      "Polyester film",
      "Aluminum electrolytic",
      "Ceramic disc",
    ],
    correct: 2,
    why: "Electrolytic แบบมีขั้ว ต้องต่อให้ถูกขั้วและไม่เกินแรงดันพิกัด",
  },
];
let quizItems = [],
  quizIndex = 0,
  quizScore = 0,
  answered = false;
function shuffle(a) {
  return a
    .map((x) => ({ v: x, k: Math.random() }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.v);
}
function quizStart() {
  quizItems = shuffle(questionPool).slice(0, 10);
  quizIndex = 0;
  quizScore = 0;
  $("quizModal").classList.add("show");
  showQuestion();
}
function showQuestion() {
  answered = false;
  let q = quizItems[quizIndex];
  $("quizMeta").textContent =
    `QUIZ • ${quizIndex + 1} / ${quizItems.length} • คะแนน ${quizScore}`;
  $("quizTitle").textContent = "ฝึกอ่านค่าอุปกรณ์ R · L · C";
  $("question").textContent = q.q;
  $("answers").innerHTML = q.a
    .map(
      (x, i) =>
        `<button class="ans" data-answer="${i}">${String.fromCharCode(65 + i)}. ${x}</button>`,
    )
    .join("");
  $("feedback").textContent = "เลือกคำตอบที่ถูกต้อง";
  $("nextQuiz").disabled = true;
  $("nextQuiz").textContent =
    quizIndex === quizItems.length - 1 ? "ดูผลคะแนน" : "ข้อต่อไป →";
  document.querySelectorAll(".ans").forEach(
    (e) =>
      (e.onclick = () => {
        if (answered) return;
        answered = true;
        let answer = +e.dataset.answer,
          correct = answer === q.correct;
        if (correct) quizScore++;
        document.querySelectorAll(".ans").forEach((z) => {
          let n = +z.dataset.answer;
          z.disabled = true;
          if (n === q.correct) z.classList.add("good");
          else if (n === answer) z.classList.add("bad");
        });
        $("feedback").textContent =
          (correct ? "✓ ถูกต้อง! " : "✕ ยังไม่ถูกต้อง — ") + q.why;
        $("nextQuiz").disabled = false;
        $("quizMeta").textContent =
          `QUIZ • ${quizIndex + 1} / ${quizItems.length} • คะแนน ${quizScore}`;
      }),
  );
}
$("startQuiz").onclick = quizStart;
$("closeQuiz").onclick = () => $("quizModal").classList.remove("show");
$("quizModal").addEventListener("click", (e) => {
  if (e.target === $("quizModal")) $("quizModal").classList.remove("show");
});
$("nextQuiz").onclick = () => {
  if (quizIndex >= quizItems.length) {
    quizStart();
    return;
  }
  if (!answered) return;
  quizIndex++;
  if (quizIndex === quizItems.length) {
    $("quizMeta").textContent = "QUIZ COMPLETE";
    $("quizTitle").textContent = "ทำแบบฝึกหัดครบแล้ว";
    $("question").textContent = `${quizScore} / ${quizItems.length} คะแนน`;
    $("answers").innerHTML =
      '<div class="hint">' +
      (quizScore >= 8
        ? "เยี่ยม! ลองเลือกอุปกรณ์ตัวอื่นและทดสอบการอ่านค่าเพิ่มเติม"
        : "ลองเปิดโมเดลในแต่ละหมวดเพื่อทบทวน แล้วทำใหม่อีกครั้ง") +
      "</div>";
    $("feedback").textContent = "ฝึกซ้ำได้ไม่จำกัดจำนวนครั้ง";
    $("nextQuiz").textContent = "ทำอีกครั้ง";
    $("nextQuiz").disabled = false;
  } else showQuestion();
};
