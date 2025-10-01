// upload-smart.js — with progress + clear errors
import { aiSummarize, aiGenerateFlashcards } from "./ai.js";

const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const progressModal = document.getElementById('progressModal');
const progressText = document.getElementById('progressText');

function show(msg){ if(progressModal) progressModal.classList.remove('hidden'); if(progressText) progressText.textContent = msg; }
function hide(){ if(progressModal) progressModal.classList.add('hidden'); }

function loadDecks(){ try { return JSON.parse(localStorage.getItem("decks")||"{}"); } catch { return {}; } }
function saveDecks(d){ localStorage.setItem("decks", JSON.stringify(d)); }

['dragover','dragenter'].forEach(evt => {
  dropZone.addEventListener(evt, e => { e.preventDefault(); dropZone.classList.add('dragging'); });
});
['dragleave','dragend','drop'].forEach(evt => {
  dropZone.addEventListener(evt, e => { dropZone.classList.remove('dragging'); });
});
dropZone.addEventListener('click', () => { try { fileInput.click(); } catch(e) {} });
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  if (e.dataTransfer.files?.length) { fileInput.files = e.dataTransfer.files; handleUpload(); }
});

window.handleUpload = async function () {
  try {
    if (!fileInput.files || fileInput.files.length === 0) { fileInput.click(); return; }
    const file = fileInput.files[0];
    const ext = (file.name.split('.').pop() || '').toLowerCase();

    show("Reading file…");
    let text = "";
    if (ext === "pdf") {
      if (typeof pdfjsLib === "undefined") throw new Error("PDF support not loaded (pdf.js missing).");
      text = await extractPdfText(file);
    } else {
      text = await readAsText(file);
    }
    if (!text.trim()) throw new Error("No text found in file.");

    show("Summarizing with AI…");
    await safeCall(() => aiSummarize(text)); // optional check

    show("Generating flashcards with AI…");
    const cards = await safeCall(() => aiGenerateFlashcards(text));
    if (!Array.isArray(cards) || !cards.length) throw new Error("AI returned no flashcards.");

    const nameDefault = file.name.replace(/\.(txt|csv|pdf)$/i,'');
    const name = prompt("Name this deck:", nameDefault) || nameDefault;

    const decks = loadDecks();
    decks[name] = cards.map(c => ({ q: c.q || c.question || "", a: c.a || c.answer || "" }));
    saveDecks(decks);

    show("Saved! Opening review…");
    setTimeout(() => { window.location.href = `review.html?deck=${encodeURIComponent(name)}`; }, 500);
  } catch (err) {
    console.error(err);
    alert(`Upload failed: ${err.message || err}`);
    hide();
  }
};

async function safeCall(fn) {
  try {
    const res = await fn();
    return res;
  } catch (e) {
    const msg = (e && e.message) || "";
    if (msg.includes("Failed to fetch")) {
      throw new Error("Could not reach AI server. Is it running on http://localhost:5174 and did you set OPENAI_API_KEY?");
    }
    throw e;
  }
}

// helpers
async function readAsText(file) {
  return await new Promise((resolve) => {
    const r = new FileReader(); r.onload = e => resolve(e.target.result || ""); r.readAsText(file);
  });
}
async function extractPdfText(file) {
  const arrayBuf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuf }).promise;
  let out = "";
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const strings = content.items.map(it => it.str);
    out += strings.join("\n") + "\n";
  }
  return out;
}
