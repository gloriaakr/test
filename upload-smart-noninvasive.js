// upload-smart-noninvasive.js
// Attaches to existing page without changing your HTML/CSS or GIF.
// Requires elements with IDs: dropZone, fileInput. The Upload button should call handleUpload().
// Uses pdf.js if present for PDFs, otherwise txt/csv via FileReader.

import { aiSummarize, aiGenerateFlashcards } from "./ai.js";

const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');

// === Create progress overlay dynamically (no CSS conflicts) ===
const modal = document.createElement('div');
modal.style.position = 'fixed';
modal.style.inset = '0';
modal.style.background = 'rgba(0,0,0,.25)';
modal.style.display = 'none';
modal.style.alignItems = 'center';
modal.style.justifyContent = 'center';
modal.style.zIndex = '9999';
const box = document.createElement('div');
box.style.background = '#fff';
box.style.borderRadius = '16px';
box.style.padding = '20px 28px';
box.style.minWidth = '260px';
box.style.textAlign = 'center';
box.style.boxShadow = '0 10px 30px rgba(0,0,0,.2)';
const spinner = document.createElement('div');
spinner.style.width = '32px';
spinner.style.height = '32px';
spinner.style.border = '3px solid #ffd1e1';
spinner.style.borderTopColor = '#ff2b6a';
spinner.style.borderRadius = '50%';
spinner.style.margin = '0 auto 12px';
spinner.style.animation = 'pspin 0.9s linear infinite';
const style = document.createElement('style');
style.textContent = '@keyframes pspin { to { transform: rotate(360deg); } }';
document.head.appendChild(style);
const ptext = document.createElement('div');
ptext.style.fontWeight = '600';
ptext.style.color = '#333';
ptext.textContent = 'Preparing…';
box.appendChild(spinner);
box.appendChild(ptext);
modal.appendChild(box);
document.body.appendChild(modal);
function show(msg){ modal.style.display = 'flex'; ptext.textContent = msg; }
function hide(){ modal.style.display = 'none'; }

function loadDecks(){ try { return JSON.parse(localStorage.getItem("decks")||"{}"); } catch { return {}; } }
function saveDecks(d){ localStorage.setItem("decks", JSON.stringify(d)); }

if (dropZone) {
  ['dragover','dragenter'].forEach(evt => {
    dropZone.addEventListener(evt, e => { e.preventDefault(); dropZone.classList && dropZone.classList.add('dragging'); });
  });
  ['dragleave','dragend','drop'].forEach(evt => {
    dropZone.addEventListener(evt, e => { dropZone.classList && dropZone.classList.remove('dragging'); });
  });
  dropZone.addEventListener('click', () => { try { fileInput.click(); } catch(e) {} });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    if (e.dataTransfer.files?.length) { fileInput.files = e.dataTransfer.files; handleUpload(); }
  });
}

window.handleUpload = async function () {
  try {
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
      fileInput?.click();
      return;
    }

    const file = fileInput.files[0];
    const ext = (file.name.split('.').pop() || '').toLowerCase();

    show('Reading file…');
    let text = '';

    const isPdf = ext === 'pdf' || file.type === 'application/pdf';

    if (isPdf) {
      // Try browser parse if pdf.js is present; otherwise go straight to server
      if (typeof pdfjsLib !== 'undefined') {
        try {
          text = await extractPdfText(file);           // uses pdf.js
        } catch (e) {
          console.warn('Browser PDF parse failed, trying server…', e);
          text = await serverExtractPdfText(file);     // fallback
        }
      } else {
        text = await serverExtractPdfText(file);       // no pdf.js -> fallback
      }
    } else {
      text = await readAsText(file);                   // .txt/.csv etc.
    }

    if (!text.trim()) throw new Error('No text found in file.');

    show('Summarizing with AI…');
    await safeCall(() => aiSummarize(text)); // optional

    show('Generating flashcards with AI…');
    const cards = await safeCall(() => aiGenerateFlashcards(text));
    if (!Array.isArray(cards) || !cards.length) throw new Error('AI returned no flashcards (check server logs).');

    const nameDefault = file.name.replace(/\.(txt|csv|pdf)$/i,'');
    const name = prompt('Name this deck:', nameDefault) || nameDefault;

    const decks = loadDecks();
    decks[name] = cards.map(c => ({ q: c.q || c.question || '', a: c.a || c.answer || '' }));
    saveDecks(decks);

    show('Saved! Opening review…');
    setTimeout(() => { window.location.href = `review.html?deck=${encodeURIComponent(name)}`; }, 500);
  } catch (err) {
    console.error(err);
    alert(`Upload failed: ${err.message || err}`);
    hide();
  }
};

async function safeCall(fn) {
  try { return await fn(); }
  catch (e) {
    const msg = (e && e.message) || '';
    if (msg.includes('Failed to fetch')) {
      throw new Error('Could not reach AI server. Is it running at http://localhost:5174 with OPENAI_API_KEY set?');
    }
    throw e;
  }
}


async function extractPdfText(file) {
  const arrayBuf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuf }).promise;
  let out = '';
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    out += content.items.map(it => it.str).join('\n') + '\n';
  }
  return out;
}



async function serverExtractPdfText(file) {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch('/api/extract-text', { method: 'POST', body: form });
  if (!res.ok) throw new Error('Server PDF extraction failed');
  const { text } = await res.json();
  return text || '';
}
