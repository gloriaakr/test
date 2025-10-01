// quiz.js — simple quiz runner using localStorage deck or AI-generated quiz
import { aiGenerateQuiz } from "./ai.js";

const qs = new URLSearchParams(location.search);
const deckName = qs.get("deck");
const num = parseInt(qs.get("n") || "10", 10);

const questionEl = document.getElementById("question");
const choicesEl = document.getElementById("choices");
const progressEl = document.getElementById("qprogress");
const resultEl = document.getElementById("result");

let questions = [];
let i = 0, score = 0;

function loadDecks() {
  try { return JSON.parse(localStorage.getItem("decks") || "{}"); }
  catch { return {}; }
}

async function init() {
  const decks = loadDecks();
  if (deckName && decks[deckName]) {
    // Turn deck into multiple-choice by sampling distractors
    const cards = decks[deckName];
    questions = cards.slice(0, num).map(c => {
      const correct = c.a;
      // collect distractors
      const pool = cards.map(x => x.a).filter(a => a !== correct);
      const choices = [correct, ...shuffle(pool).slice(0,3)];
      return { question: c.q, choices: shuffle(choices), answerIndex: -1 };
    });
    // fix answerIndex after shuffle
    questions = questions.map(q => ({ ...q, answerIndex: q.choices.indexOf(decks[deckName].find(c => c.q===q.question).a) }));
  } else {
    // No deck? Ask AI to generate from pasted notes (not provided here)
    const notes = prompt("No deck selected. Paste notes to quiz on:");
    if (!notes) return;
    questions = await aiGenerateQuiz(notes, num).catch(()=>[]);
  }
  render();
}

function render() {
  const q = questions[i];
  questionEl.textContent = q.question;
  choicesEl.innerHTML = "";
  q.choices.forEach((c, idx) => {
    const btn = document.createElement("button");
    btn.className = "choice";
    btn.textContent = c;
    btn.onclick = () => submit(idx);
    choicesEl.appendChild(btn);
  });
  progressEl.textContent = `Question ${i+1} of ${questions.length}`;
  resultEl.textContent = "";
}

function submit(idx) {
  const q = questions[i];
  const correct = q.answerIndex;
  if (idx === correct) { score++; resultEl.textContent = "✅ Correct!"; }
  else { resultEl.textContent = `❌ Correct answer: ${q.choices[correct]}`; }
  setTimeout(() => {
    i++;
    if (i >= questions.length) {
      questionEl.textContent = `Done! Score: ${score}/${questions.length}`;
      choicesEl.innerHTML = "";
      progressEl.textContent = "Finished";
    } else {
      render();
    }
  }, 600);
}

function shuffle(a){ return a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]); }

init();