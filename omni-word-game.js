/* OMNI-APP — Mot Mystère, mini-jeu de lettres original. */
(function () {
  "use strict";
  const STORAGE_KEY = "omni_word_game_stats_v1";
  const ANSWERS = Object.freeze(["ARBRE","NUAGE","LIVRE","PLAGE","FLEUR","ROBOT","PIANO","TABLE","BALLE","CARTE","POMME","POIRE","IMAGE","NEIGE","TIGRE","POULE","VACHE","LAPIN","SABLE","JOUER","STYLE","ROUTE","VOILE","PENTE","DOUCE","AMOUR","BONNE","CHOSE","ECRAN","FABLE","GALOP","GUIDE","HEURE","IDEES","JEUNE","KAYAK","LIBRE","MONDE","NOIRE","ONDES","PARLE","QUART","RONDE","SANTE","TERRE","UNITE","VASTE","ZEBRE","FRAIS","MOTIF","TASSE","VAGUE","VERTE","VITRE","TROIS","CANAL"]);
  const VALID_GUESSES = new Set([...ANSWERS,"MAMIE","PAPIE","LUNES","NACRE","RARES","PATIO","COLLE","DANSE","FICHE","GOUTE","HIVER","LARGE","MOINS","PENSE","PISTE","POCHE","TRACE","VRAIS","ZONES","CROIX","ENTRE","PARIS","PETIT","GRAND","NOIRS","BLANC","VERTS","BLEUS","ROUGE","BRUNE","BRUIT","CHANT","SONNE","NUITS","JOURS","MATIN","SOIRS","TEMPS","MONTE","CALME","DROIT","PLACE","SOMME","CHIEN","CHAT"]);
  function normalizeWord(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5);
  }
  function scoreGuess(answer, guess) {
    const target = normalizeWord(answer);
    const attempt = normalizeWord(guess);
    if (target.length !== 5 || attempt.length !== 5) return [];
    const result = Array.from({ length: 5 }, (_, index) => ({ letter: attempt[index], status: "absent" }));
    const remaining = Object.create(null);
    for (let index = 0; index < 5; index += 1) {
      if (attempt[index] === target[index]) result[index].status = "correct";
      else remaining[target[index]] = (remaining[target[index]] || 0) + 1;
    }
    for (let index = 0; index < 5; index += 1) {
      if (result[index].status === "correct") continue;
      const letter = attempt[index];
      if (remaining[letter] > 0) {
        result[index].status = "present";
        remaining[letter] -= 1;
      }
    }
    return result;
  }
  function safeCount(value) {
    const result = Number(value);
    return Number.isSafeInteger(result) && result > 0 ? Math.min(result, 100000000) : 0;
  }
  function readStats() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const value = raw ? JSON.parse(raw) : {};
      if (!value || typeof value !== "object" || Array.isArray(value)) return { played: 0, wins: 0, streak: 0, bestStreak: 0 };
      return { played: safeCount(value.played), wins: safeCount(value.wins), streak: safeCount(value.streak), bestStreak: safeCount(value.bestStreak) };
    } catch (error) {
      console.warn("Mot Mystère : statistiques locales indisponibles.", error);
      return { played: 0, wins: 0, streak: 0, bestStreak: 0 };
    }
  }
  let answer = "";
  let attempts = [];
  let finished = false;
  let stats = readStats();
  let form = null, input = null, board = null, status = null, submitButton = null, resetButton = null;
  function saveStats() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); }
    catch (error) { console.warn("Mot Mystère : impossible d'enregistrer les statistiques.", error); }
  }
  function updateStats() {
    const values = [["word-played", stats.played], ["word-wins", stats.wins], ["word-best-streak", stats.bestStreak]];
    values.forEach(([id, value]) => { const node = document.getElementById(id); if (node) node.textContent = String(value); });
  }
  function setStatus(message, error) {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", Boolean(error));
  }
  function createTile(letter, state) {
    const tile = document.createElement("span");
    tile.className = "omni-word-tile is-" + state;
    tile.textContent = letter + (state === "correct" ? " ✓" : state === "present" ? " •" : " ×");
    tile.setAttribute("aria-label", letter + " : " + (state === "correct" ? "bonne lettre au bon endroit" : state === "present" ? "bonne lettre à un autre endroit" : "lettre absente du mot"));
    return tile;
  }
  function renderAttempts() {
    if (!board) return;
    board.replaceChildren();
    attempts.forEach((attempt, index) => {
      const row = document.createElement("div");
      row.id = "omni-word-row-" + (index + 1);
      row.className = "omni-word-row";
      row.setAttribute("aria-label", "Essai " + (index + 1) + " : " + attempt.word);
      attempt.result.forEach(item => row.append(createTile(item.letter, item.status)));
      board.append(row);
    });
    for (let index = attempts.length; index < 6; index += 1) {
      const row = document.createElement("div");
      row.className = "omni-word-row is-empty";
      for (let column = 0; column < 5; column += 1) {
        const tile = document.createElement("span");
        tile.className = "omni-word-tile is-empty";
        tile.textContent = "·";
        tile.setAttribute("aria-hidden", "true");
        row.append(tile);
      }
      board.append(row);
    }
  }
  function finishGame(won) {
    finished = true;
    stats.played += 1;
    if (won) {
      stats.wins += 1;
      stats.streak += 1;
      stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
      setStatus("🎉 Bravo ! Tu as trouvé le mot en " + attempts.length + " essai" + (attempts.length > 1 ? "s" : "") + ".", false);
    } else {
      stats.streak = 0;
      setStatus("Partie terminée. Le mot était « " + answer + " ». Tu peux réessayer !", false);
    }
    if (input) input.disabled = true;
    if (submitButton) submitButton.disabled = true;
    if (resetButton) resetButton.hidden = false;
    saveStats();
    updateStats();
    if (typeof window.CustomEvent === "function") {
      document.dispatchEvent(new window.CustomEvent("omni:game-complete", {
        detail: { targetId: "omni-game-word", gameId: "word", won, score: attempts.length, maxScore: 6 }
      }));
      if (won) {
        document.dispatchEvent(new window.CustomEvent("omni:game-win", {
          detail: { targetId: "omni-game-word", gameId: "word", score: attempts.length, maxScore: 6 }
        }));
      }
    }
  }
  function submitGuess(event) {
    if (event) event.preventDefault();
    if (finished || !input) return;
    const guess = normalizeWord(input.value);
    if (guess.length !== 5) { setStatus("Entre exactement cinq lettres.", true); input.focus(); return; }
    if (!VALID_GUESSES.has(guess)) { setStatus("Ce mot n'est pas dans le petit dictionnaire du jeu. Essaie un mot courant de cinq lettres.", true); input.focus(); return; }
    if (attempts.some(item => item.word === guess)) { setStatus("Tu as déjà proposé ce mot. Essaie-en un autre.", true); input.select(); return; }
    attempts.push({ word: guess, result: scoreGuess(answer, guess) });
    renderAttempts();
    if (typeof window.CustomEvent === "function") {
      document.dispatchEvent(new window.CustomEvent("omni:word-attempt", {
        detail: { targetId: "omni-word-row-" + attempts.length, gameId: "word", attempt: attempts.length }
      }));
    }
    input.value = "";
    if (guess === answer) finishGame(true);
    else if (attempts.length >= 6) finishGame(false);
    else { setStatus("Essai " + attempts.length + " / 6. Les lettres vertes sont à la bonne place ; les jaunes sont ailleurs.", false); input.focus(); }
  }
  function startGame() {
    answer = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
    attempts = [];
    finished = false;
    if (input) { input.disabled = false; input.value = ""; }
    if (submitButton) submitButton.disabled = false;
    if (resetButton) resetButton.hidden = true;
    renderAttempts();
    updateStats();
    setStatus("Un mot de cinq lettres est choisi. Tu as six essais.", false);
  }
  function init() {
    form = document.getElementById("omni-word-form");
    input = document.getElementById("omni-word-input");
    board = document.getElementById("omni-word-board");
    status = document.getElementById("omni-word-status");
    submitButton = document.getElementById("omni-word-submit");
    resetButton = document.getElementById("omni-word-reset");
    if (!form || !input || !board || !status || !submitButton || !resetButton) return;
    form.addEventListener("submit", submitGuess);
    resetButton.addEventListener("click", startGame);
    startGame();
    const originalOpenGame = window.ouvrirMiniJeu;
    if (typeof originalOpenGame === "function" && !originalOpenGame.__omniWordWrapped) {
      const wrappedOpenGame = function (id) {
        if (String(id) !== "word") return originalOpenGame.apply(this, arguments);
        if (typeof window.arreterMiniJeuActif === "function") window.arreterMiniJeuActif();
        if (typeof window.jouerEffetSonore === "function") window.jouerEffetSonore("open");
        const menu = document.getElementById("omni-arcade-menu");
        const stage = document.getElementById("omni-game-stage");
        if (!menu || !stage) return;
        menu.hidden = true;
        stage.hidden = false;
        stage.querySelectorAll(".omni-game-panel").forEach(panel => { panel.hidden = true; });
        const panel = document.getElementById("omni-game-word");
        if (panel) panel.hidden = false;
        startGame();
      };
      wrappedOpenGame.__omniWordWrapped = true;
      window.ouvrirMiniJeu = wrappedOpenGame;
    }
  }
  window.OMNI_WORD_GAME_API = Object.freeze({ version: 1, answers: Object.freeze([...ANSWERS]), normalizeWord, scoreGuess });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
