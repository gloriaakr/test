# Peanuts Smart Add-on (AI)

This pack adds REAL AI to your existing Peanuts study site without touching your images/GIFs.

## What it includes
- `api/server.js` — Node/Express backend with 3 endpoints:
  - `POST /api/summarize` → `{ summary }`
  - `POST /api/flashcards` → `[{q,a}]`
  - `POST /api/quiz` → `[{question, choices, answerIndex}]`
- `ai.js` — Frontend helpers to call those endpoints
- `upload-smart.js` — PDF/txt ingestion + progress + AI-powered flashcard generation
- `quiz.js` — simple multiple-choice quiz runner (from a deck or AI)

## How to plug it into your site
1) Copy **all files** from this ZIP into your project root (keep your `assets/` as-is).
2) In your **Upload Notes** page (`upload.html`), include:
```html
<!-- PDF.js for PDF reading (optional but recommended) -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.5.136/pdf.min.js"></script>
<script>
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.5.136/pdf.worker.min.js";
</script>

<!-- Progress display -->
<p id="progress" style="display:none; text-align:center; margin-top:8px; opacity:.8;"></p>

<!-- Replace your upload script line with: -->
<script type="module" src="upload-smart.js"></script>
```
3) Add **ES module** scripts where needed (for pages using `ai.js`, `quiz.js`):
```html
<script type="module" src="quiz.js"></script>
```
4) Backend: run the AI server
```bash
npm init -y
npm install express body-parser node-fetch
# set your key:
OPENAI_API_KEY=your_key_here node api/server.js
# (keep this running while you use the site)
```

## Notes
- Keep **your images/GIFs** in `assets/` — no changes needed.
- If you open pages via `file://`, your browser will block `fetch("/api/...")` due to CORS/origin.
  - Easiest fix: serve the static site locally (e.g., VS Code Live Server) or `npx serve .`.