// api/server.js — serve static + AI with robust JSON parsing
import express from "express";
import bodyParser from "body-parser";
import fetch from "node-fetch";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
app.use(bodyParser.json({ limit: "4mb" }));

// Static site
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
app.use(express.static(ROOT));
app.get("/", (_req, res) => res.sendFile(path.join(ROOT, "home.html")));

// AI
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const API = process.env.OPENAI_API_BASE || "https://api.openai.com/v1/chat/completions";
const KEY = process.env.OPENAI_API_KEY;

function extractJson(text) {
  if (!text) return null;
  // Try plain JSON
  try { return JSON.parse(text); } catch {}
  // Try code-fence wrapped
  const m = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (m) { try { return JSON.parse(m[1]); } catch {} }
  // Try brackets substring
  const start = text.indexOf('['), end = text.lastIndexOf(']');
  if (start !== -1 && end !== -1 && end > start) {
    try { return JSON.parse(text.slice(start, end+1)); } catch {}
  }
  return null;
}

async function ask(prompt) {
  if (!KEY) throw new Error("Missing OPENAI_API_KEY");
  const r = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${KEY}` },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: "You are a study tutor. When asked for structured output, return ONLY strict JSON." },
        { role: "user", content: prompt }
      ],
      temperature: 0.2
    })
  });
  const data = await r.json();
  if (!r.ok) {
    console.error("AI error:", data);
    throw new Error(data?.error?.message || "AI request failed");
  }
  const content = data?.choices?.[0]?.message?.content || "";
  return content;
}

app.post("/api/flashcards", async (req, res) => {
  try {
    const txt = req.body?.text || "";
    const prompt = `Convert this text into concise Q/A flashcards. 
Return STRICT JSON array like [{"q":"...","a":"..."}]. No prose, no markdown, only JSON.
Keep answers under 40 words.

TEXT:
${txt}`;
    const out = await ask(prompt);
    const parsed = extractJson(out) || [];
    console.log("Flashcards parsed:", Array.isArray(parsed) ? parsed.length : 0);
    res.json(Array.isArray(parsed) ? parsed : []);
  } catch (e) {
    console.error("flashcards_failed:", e.message);
    res.status(500).json({ error: "flashcards_failed", message: e.message });
  }
});

app.post("/api/summarize", async (req, res) => {
  try {
    const txt = req.body?.text || "";
    const prompt = `Summarize the following notes in bullet points under 200 words.`;
    const out = await ask(`${prompt}\n\nTEXT:\n${txt}`);
    res.json({ summary: out.trim() });
  } catch (e) {
    console.error("summarize_failed:", e.message);
    res.status(500).json({ error: "summarize_failed", message: e.message });
  }
});

const PORT = process.env.PORT || 5174;
app.listen(PORT, () => console.log(`Server ready on http://localhost:${PORT}`));



// ---- PDF fallback: extract text on the server ----
import multer from "multer";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
const upload = multer();

app.post("/api/extract-text", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "no_file" });
    const data = await pdfParse(req.file.buffer);
    res.json({ text: data.text || "" });
  } catch (e) {
    console.error("pdf_extract_failed:", e.message);
    res.status(500).json({ error: "pdf_extract_failed" });
  }
});

// Add to server.js - Peanuts-themed API responses
app.use((req, res, next) => {
  res.setHeader('X-Peanuts-Character', 
    ['Snoopy', 'Charlie Brown', 'Lucy', 'Linus'][Math.floor(Math.random()*4)]
  );
  next();
});