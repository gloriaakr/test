
// review.js — functional flashcard review with localStorage decks

(function() {
  // Helpers
  function getParam(name) {
    const url = new URL(window.location.href);
    return url.searchParams.get(name);
  }

  function loadDecks() {
    try {
      return JSON.parse(localStorage.getItem("decks") || "{}");
    } catch (e) {
      console.warn("Could not parse decks from localStorage", e);
      return {};
    }
  }

  function saveDecks(decks) {
    localStorage.setItem("decks", JSON.stringify(decks));
  }

  // Sample deck if nothing exists
  const SAMPLE = [
    { q: "What is an algorithm?", a: "A step-by-step procedure to solve a problem." },
    { q: "Define variable.", a: "A named storage location for data." },
    { q: "What is HTML?", a: "The standard markup language for web pages." }
  ];

  const flashcardEl = document.getElementById("flashcard");
  const frontEl = document.getElementById("card-front");
  const backEl  = document.getElementById("card-back");
  const progressText = document.getElementById("progressText");

  // Determine which deck to load
  const deckName = getParam("deck");
  const decks = loadDecks();

  let cards = [];
  if (deckName && decks[deckName] && decks[deckName].length) {
    cards = decks[deckName];
  } else {
    // fall back to a sample deck
    cards = SAMPLE;
  }

  let idx = 0;
  let showingBack = false;

  function render() {
    const card = cards[idx];
    frontEl.textContent = card.q;
    backEl.textContent  = card.a;
    progressText.textContent = `Card ${idx + 1} of ${cards.length}${deckName ? " — " + deckName : ""}`;
    // ensure front is visible
    flashcardEl.classList.remove("flipped");
    showingBack = false;
  }

  function flip() {
    showingBack = !showingBack;
    flashcardEl.classList.toggle("flipped", showingBack);
  }

  window.prevCard = function() {
    idx = (idx - 1 + cards.length) % cards.length;
    render();
  }
  window.nextCard = function() {
    idx = (idx + 1) % cards.length;
    render();
  }

  // Click to flip
  flashcardEl.addEventListener("click", flip);

  // Keyboard controls
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") prevCard();
    else if (e.key === "ArrowRight") nextCard();
    else if (e.key.toLowerCase() === " " || e.key.toLowerCase() === "enter") flip();
  });

  // Initial render
  render();
})();