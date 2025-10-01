// flashcards.js — render deck list and allow creating/removing decks

(function () {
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

  const container = document.querySelector(".deck-grid");
  const emptyMsg = document.createElement("p");
  emptyMsg.textContent = "No decks yet. Create one or upload notes to generate flashcards!";
  emptyMsg.style.opacity = "0.8";

  function render() {
    container.innerHTML = "";
    const decks = loadDecks();
    const names = Object.keys(decks);
    if (!names.length) {
      container.appendChild(emptyMsg);
      return;
    }
    names.forEach(name => {
      const count = decks[name].length;
      const card = document.createElement("div");
      card.className = "deck-card";
      card.innerHTML = `
        <img src="assets/woodstock.png" alt="Deck Icon">
        <p><strong>${name}</strong></p>
        <p>${count} card${count === 1 ? "" : "s"}</p>
        <div class="deck-actions">
          <a class="btn" href="review.html?deck=${encodeURIComponent(name)}">Review</a>
          <button class="danger" data-del="${name}">Delete</button>
        </div>
      `;
      container.appendChild(card);
    });

    // Wire up delete buttons
    container.querySelectorAll("button[data-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const name = btn.getAttribute("data-del");
        const decks = loadDecks();
        if (decks[name]) {
          if (confirm(`Delete the deck "${name}"? This cannot be undone.`)) {
            delete decks[name];
            saveDecks(decks);
            render();
          }
        }
      });
    });
  }

  // Expose createNewDeck for the existing button
  window.createNewDeck = function () {
    const name = prompt("Name your new deck:");
    if (!name) return;
    const decks = loadDecks();
    if (decks[name]) {
      alert("A deck with that name already exists.");
      return;
    }
    decks[name] = [
      { q: "Edit me: Front of the card", a: "Edit me: Back of the card" }
    ];
    saveDecks(decks);
    // Go straight to review
    window.location.href = `review.html?deck=${encodeURIComponent(name)}`;
  }

  // Initial render
  document.addEventListener("DOMContentLoaded", render);
})();