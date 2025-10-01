// ai.js — client helpers to call your local AI API
const API_BASE = ""; // same origin (http://localhost:5174)

export async function aiSummarize(text) {
  const res = await fetch(`${API_BASE}/api/summarize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text })
  });
  if (!res.ok) throw new Error("Summarize failed");
  return res.json();
}

export async function aiGenerateFlashcards(text) {
  const res = await fetch(`${API_BASE}/api/flashcards`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text })
  });
  if (!res.ok) throw new Error("Flashcard generation failed");
  return res.json();
}
