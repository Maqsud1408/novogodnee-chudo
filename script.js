const content = document.getElementById("content");
const progress = document.getElementById("progress");
const answers = {};
let step = 0;

const questions = [
  {
    key: "freeDay",
    title: "Представим один свободный день…",
    note: "Никаких срочных дел, звонков и списка задач. Какой вариант звучит лучше?",
    choices: [
      ["🌲","Небольшое зимнее приключение"],
      ["🕯️","Уют, вкусный чай и полный релакс"],
      ["✨","Попробовать что-нибудь новое"],
      ["😴","Честно? Просто выспаться"]
    ]
  },
  {
    key: "mood",
    title: "Какого настроения сейчас не хватает?",
    note: "Выбирай то, что ближе именно сегодня.",
    choices: [
      ["🎠","Лёгкости и веселья"],
      ["☕","Тепла и спокойствия"],
      ["🌟","Новых впечатлений"],
      ["🎁","Неожиданного приятного сюрприза"]
    ]
  },
  {
    key: "date",
    title: "А теперь маленькое предложение…",
    note: "Как насчёт выбраться куда-нибудь в Баку? Какой вечер тебе был бы интереснее?",
    choices: [
      ["🎬","Кино"],
      ["☕","Уютное кафе"],
      ["⛸️","Каток"],
      ["🎭","Театр"],
      ["🎪","Цирк"],
      ["🌃","Прогулка по вечернему Баку"],
      ["🍽️","Ресторан"]
    ]
  },
  {
    key: "extra",
    title: "И последний маленький вопрос",
    note: "Чтобы вечер получился именно таким, как тебе хочется.",
    choices: [
      ["🌿","Что-нибудь спокойное и без спешки"],
      ["🥂","Немного праздничной атмосферы"],
      ["😂","Побольше смеха и весёлых моментов"],
      ["💬","Мне всё равно, главное — хорошая компания"]
    ]
  }
];

function setProgress() {
  progress.style.width = `${Math.min(step / (questions.length + 1), 1) * 100}%`;
}
function renderQuestion() {
  const q = questions[step];
  setProgress();
  content.innerHTML = `
    <div class="question-tag">ВОПРОС ${step + 1} ИЗ ${questions.length}</div>
    <h2>${q.title}</h2>
    <p class="question-note">${q.note}</p>
    <div class="choices">${q.choices.map(([emoji,label]) => `
      <button class="choice" data-value="${label.replaceAll('"','&quot;')}">
        <span class="emoji">${emoji}</span><span>${label}</span>
      </button>`).join("")}</div>
    ${step > 0 ? '<button class="back" id="back">← Вернуться к предыдущему вопросу</button>' : ""}
  `;
  content.querySelectorAll(".choice").forEach(button => {
    button.addEventListener("click", () => {
      answers[q.key] = button.dataset.value;
      step++;
      if (step < questions.length) renderQuestion();
      else renderFinal();
    });
  });
  const back = document.getElementById("back");
  if (back) back.addEventListener("click", () => { step--; renderQuestion(); });
}
function renderFinal() {
  setProgress();
  content.innerHTML = `
    <div class="eyebrow">ЕСТЬ ОДНО МАЛЕНЬКОЕ ЖЕЛАНИЕ</div>
    <div class="success-icon">✧</div>
    <h2>Спасибо, Леся!</h2>
    <p class="final-note">Буду рад подарить тебе приятный вечер. Без спешки, без обязательств — просто немного хорошего настроения.</p>
    <p class="question-note">Если тебе откликается эта идея, отправь свой выбор. А если пока не хочется — это тоже совершенно нормально.</p>
    <div class="choices">
      <button class="primary" id="send">Отправить мой выбор <span>→</span></button>
      <button class="choice" id="later" style="justify-content:center;text-align:center">🌙 Я пока подумаю</button>
    </div>
    <p id="feedback" class="tiny" aria-live="polite"></p>
  `;
  document.getElementById("send").addEventListener("click", submitAnswers);
  document.getElementById("later").addEventListener("click", () => {
    content.innerHTML = `
      <div class="success-icon">❄</div>
      <h2>Конечно, Леся</h2>
      <p class="final-note">Никакой спешки. Пусть у тебя будет чудесная зима и побольше поводов улыбаться.</p>
      <p class="question-note">Спасибо, что заглянула. ✨</p>
    `;
  });
}
async function submitAnswers() {
  const button = document.getElementById("send");
  const feedback = document.getElementById("feedback");
  button.disabled = true;
  button.textContent = "Отправляем…";
  try {
    const response = await fetch("/api/submit", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({answers})
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Не удалось отправить ответ.");
    content.innerHTML = `
      <div class="success-icon">✦</div>
      <h2>Твой ответ получен!</h2>
      <p class="final-note">Спасибо, Леся. Пусть впереди будет больше тёплых моментов и маленьких чудес.</p>
      <p class="question-note">Хорошего тебе декабря! 🎄</p>
    `;
  } catch (error) {
    feedback.textContent = error.message;
    button.disabled = false;
    button.innerHTML = 'Попробовать ещё раз <span>→</span>';
  }
}
document.getElementById("start").addEventListener("click", () => { step = 0; renderQuestion(); });

/* Lightweight snowfall animation */
const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");
let flakes = [];
function resize() {
  canvas.width = window.innerWidth * devicePixelRatio;
  canvas.height = window.innerHeight * devicePixelRatio;
  ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
  flakes = Array.from({length: Math.min(95, Math.floor(window.innerWidth/8))}, () => ({
    x: Math.random()*window.innerWidth, y: Math.random()*window.innerHeight,
    r: Math.random()*2+0.5, s: Math.random()*0.7+0.25, drift: Math.random()*0.5-0.25
  }));
}
function snow() {
  ctx.clearRect(0,0,window.innerWidth,window.innerHeight);
  ctx.fillStyle = "rgba(245,239,224,.72)";
  for (const f of flakes) {
    ctx.beginPath(); ctx.arc(f.x,f.y,f.r,0,Math.PI*2); ctx.fill();
    f.y += f.s; f.x += f.drift;
    if (f.y > window.innerHeight+5) { f.y=-5; f.x=Math.random()*window.innerWidth; }
    if (f.x > window.innerWidth+5) f.x=-5;
    if (f.x < -5) f.x=window.innerWidth+5;
  }
  requestAnimationFrame(snow);
}
window.addEventListener("resize",resize); resize(); snow();
