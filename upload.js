// upload.js — browser PDF parse + server fallback, no imports required

// Elements
const dropZone = document.getElementById('drop-zone') || document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');

// --- UX on drop zone (optional sugar) ---
if (dropZone) {
  dropZone.addEventListener('click', () => fileInput?.click());
  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList?.add('dragging'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList?.remove('dragging'));
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList?.remove('dragging');
    if (e.dataTransfer.files?.length) {
      fileInput.files = e.dataTransfer.files;
      handleUpload();
    }
  });
}

// Expose for your Upload button onclick="handleUpload()"
window.handleUpload = async function handleUpload() {
  try {
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
      fileInput?.click();
      return;
    }
    const file = fileInput.files[0];
    const ext = (file.name.split('.').pop() || '').toLowerCase();

    // Read text (PDF → try browser first, then server; TXT → read as text)
    let text = '';
    if (ext === 'pdf' || file.type === 'application/pdf') {
      text = await extractPdfText(file);
    } else {
      text = await readAsText(file);
    }

    if (!text.trim()) throw new Error('No text found in file.');

    // TODO: plug into your existing AI flow here if you want:
    // const cards = await fetch('/api/flashcards', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ text }) }).then(r=>r.json());
    // save cards to localStorage, navigate to review, etc.

    alert(`Success! Extracted ${text.length.toLocaleString()} characters from "${file.name}". Now pass this to your AI step.`);
  } catch (err) {
    console.error(err);
    alert(`Upload failed: ${err.message || err}`);
  }
};

// ---------- Helpers ----------

async function readAsText(file) {
  return await new Promise((resolve) => {
    const r = new FileReader();
    r.onload = e => resolve(e.target.result || '');
    r.readAsText(file);
  });
}

// Try pdf.js in the browser; if that fails, fall back to server /api/extract-text
async function extractPdfText(file) {
  // 1) Browser parse (if pdfjsLib is available)
  try {
    if (typeof pdfjsLib !== 'undefined') {
      const arrayBuf = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuf }).promise;
      let out = '';
      for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        const content = await page.getTextContent();
        out += content.items.map(it => it.str).join('\n') + '\n';
      }
      if (out.trim()) return out;
    }
  } catch (e) {
    console.warn('Browser PDF parse failed, will try server fallback:', e);
  }

  // 2) Server fallback
  const form = new FormData();
  form.append('file', file);
  const res = await fetch('/api/extract-text', { method: 'POST', body: form });
  if (!res.ok) throw new Error('Server PDF extraction failed');
  const { text } = await res.json();
  return text || '';
}





// Inside handleUpload():
catch (err) {
  console.error(err);
  alert(`Oops! Snoopy couldn't process that: ${err.message || 'Try a different file.'}`);
}