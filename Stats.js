// stats.js — lightweight review analytics (localStorage only)

const KEY = "studyStats_v1";

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); }
  catch { return {}; }
}
function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }

function ymd(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

export function recordReview({ deck, correct, ms = 0 }) {
  const s = load();
  const today = ymd();

  // History (compact)
  if (!s.history) s.history = [];
  s.history.push({ t: Date.now(), deck, correct: !!correct, ms });

  // Per deck aggregate
  if (!s.decks) s.decks = {};
  if (!s.decks[deck]) s.decks[deck] = { seen:0, correct:0, ms:0, last: null };
  const d = s.decks[deck];
  d.seen += 1;
  d.correct += correct ? 1 : 0;
  d.ms += ms;
  d.last = Date.now();

  // Streaks (study day = any review event today)
  if (!s.days) s.days = {};
  s.days[today] = true;

  // compute streak on write
  s.streak = computeStreak(s.days);

  s.lastReviewAt = Date.now();
  save(s);
}

function computeStreak(daysMap) {
  if (!daysMap) return 0;
  let streak = 0;
  let d = new Date();
  for (;;) {
    const key = ymd(d);
    if (daysMap[key]) { streak += 1; d.setDate(d.getDate() - 1); }
    else break;
  }
  return streak;
}

export function getSummary() {
  const s = load();
  const decks = s.decks || {};
  const byDeck = Object.fromEntries(Object.entries(decks).map(([name, d]) => {
    const acc = d.seen ? Math.round(100 * d.correct / d.seen) : 0;
    return [name, { ...d, acc }];
  }));

  // This week
  const now = new Date();
  const start = new Date(now); start.setDate(now.getDate() - 6); start.setHours(0,0,0,0);
  const weekMs = (s.history || [])
    .filter(e => e.t >= start.getTime())
    .reduce((sum, e) => sum + (e.ms || 0), 0);

  return {
    streak: s.streak || 0,
    weekMinutes: Math.round((weekMs/1000)/60),
    byDeck,
    lastReviewAt: s.lastReviewAt || null,
  };
}
