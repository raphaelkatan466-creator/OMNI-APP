/* OMNI-APP — Démineur Cyber : puzzle local, sans points ni achats. */
(() => {
  "use strict";

  const STORAGE_KEY = "omni_minesweeper_stats_v1";
  const DIFFICULTIES = Object.freeze({
    easy: Object.freeze({ label: "Découverte", size: 8, mines: 10 }),
    normal: Object.freeze({ label: "Exploration", size: 9, mines: 14 }),
    hard: Object.freeze({ label: "Expert", size: 10, mines: 18 })
  });
  const DIFFICULTY_IDS = Object.freeze(Object.keys(DIFFICULTIES));
  const EMPTY_STATS = () => ({
    version: 1,
    played: { easy: 0, normal: 0, hard: 0 },
    wins: { easy: 0, normal: 0, hard: 0 },
    bestMoves: { easy: null, normal: null, hard: null }
  });

  let difficulty = "easy";
  let board = [];
  let started = false;
  let finished = false;
  let mode = "reveal";
  let moves = 0;
  let selectedIndex = 0;
  let stats = EMPTY_STATS();
  let elements = null;
  let initialized = false;
  let sessionActive = false;
  let sessionCounted = false;
  let storageWarning = false;

  function normalizeDifficulty(raw) {
    return typeof raw === "string" && Object.prototype.hasOwnProperty.call(DIFFICULTIES, raw)
      ? raw
      : "easy";
  }

  function cloneBoard(source) {
    if (!Array.isArray(source)) return [];
    return source.map(cell => ({
      mine: Boolean(cell && cell.mine),
      revealed: Boolean(cell && cell.revealed),
      flagged: Boolean(cell && cell.flagged),
      adjacent: Number.isSafeInteger(cell && cell.adjacent) && cell.adjacent >= 0
        ? Math.min(8, cell.adjacent)
        : 0
    }));
  }

  function createEmptyBoard(rawDifficulty = "easy") {
    const config = DIFFICULTIES[normalizeDifficulty(rawDifficulty)];
    return Array.from({ length: config.size * config.size }, () => ({
      mine: false, revealed: false, flagged: false, adjacent: 0
    }));
  }

  function getNeighbors(index, size) {
    const total = size * size;
    if (!Number.isSafeInteger(index) || !Number.isSafeInteger(size) ||
        size < 2 || index < 0 || index >= total) return [];
    const row = Math.floor(index / size);
    const col = index % size;
    const result = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nextRow = row + dr;
        const nextCol = col + dc;
        if (nextRow >= 0 && nextCol >= 0 && nextRow < size && nextCol < size) {
          result.push(nextRow * size + nextCol);
        }
      }
    }
    return result;
  }

  function createBoard(rawDifficulty = "easy", random = Math.random, safeIndex = null) {
    const id = normalizeDifficulty(rawDifficulty);
    const config = DIFFICULTIES[id];
    const total = config.size * config.size;
    const safe = Number.isSafeInteger(safeIndex) && safeIndex >= 0 && safeIndex < total
      ? safeIndex
      : -1;
    const candidates = Array.from({ length: total }, (_, index) => index)
      .filter(index => index !== safe);
    const rng = typeof random === "function" ? random : Math.random;

    for (let i = 0; i < config.mines; i++) {
      const raw = Number(rng());
      const fraction = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999) : 0;
      const chosen = i + Math.floor(fraction * (candidates.length - i));
      [candidates[i], candidates[chosen]] = [candidates[chosen], candidates[i]];
    }

    const mineSet = new Set(candidates.slice(0, config.mines));
    const result = Array.from({ length: total }, (_, index) => ({
      mine: mineSet.has(index),
      revealed: false,
      flagged: false,
      adjacent: 0
    }));
    result.forEach((cell, index) => {
      if (!cell.mine) {
        cell.adjacent = getNeighbors(index, config.size).filter(next => mineSet.has(next)).length;
      }
    });
    return result;
  }

  function toggleFlagCell(source, index) {
    const next = cloneBoard(source);
    if (!Number.isSafeInteger(index) || index < 0 || index >= next.length || next[index].revealed) {
      return next;
    }
    next[index].flagged = !next[index].flagged;
    return next;
  }

  function revealCell(source, index, size) {
    const next = cloneBoard(source);
    if (!Number.isSafeInteger(index) || index < 0 || index >= next.length) {
      return { board: next, outcome: "ignored", revealed: [] };
    }
    const selected = next[index];
    if (selected.revealed || selected.flagged) {
      return { board: next, outcome: "ignored", revealed: [] };
    }
    if (selected.mine) {
      selected.revealed = true;
      return { board: next, outcome: "mine", revealed: [index] };
    }

    const dimension = Number.isSafeInteger(size) && size > 1 ? size : Math.sqrt(next.length);
    if (!Number.isSafeInteger(dimension) || dimension * dimension !== next.length) {
      return { board: next, outcome: "ignored", revealed: [] };
    }

    const queue = [index];
    const seen = new Set();
    const revealed = [];
    while (queue.length) {
      const current = queue.shift();
      if (seen.has(current)) continue;
      seen.add(current);
      const cell = next[current];
      if (!cell || cell.revealed || cell.flagged || cell.mine) continue;
      cell.revealed = true;
      revealed.push(current);
      if (cell.adjacent === 0) {
        getNeighbors(current, dimension).forEach(neighbor => {
          if (!seen.has(neighbor)) queue.push(neighbor);
        });
      }
    }
    return { board: next, outcome: "revealed", revealed };
  }

  function hasWon(source) {
    return Array.isArray(source) && source.length > 0 &&
      source.every(cell => Boolean(cell && (cell.mine || cell.revealed)));
  }

  function countFlags(source) {
    return Array.isArray(source) ? source.filter(cell => cell && cell.flagged).length : 0;
  }

  function countRevealed(source) {
    return Array.isArray(source) ? source.filter(cell => cell && cell.revealed && !cell.mine).length : 0;
  }

  function safeCount(value, maximum = 10000000) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= 0 ? Math.min(number, maximum) : 0;
  }

  function safeBest(value) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number > 0 ? Math.min(number, 1000000) : null;
  }

  function normalizeStats(raw) {
    let source = raw;
    if (typeof source === "string") {
      try { source = JSON.parse(source); } catch { source = null; }
    }
    const result = EMPTY_STATS();
    if (!source || typeof source !== "object" || Array.isArray(source) || source.version !== 1) {
      return result;
    }
    DIFFICULTY_IDS.forEach(id => {
      result.played[id] = safeCount(source.played && source.played[id]);
      result.wins[id] = Math.min(result.played[id], safeCount(source.wins && source.wins[id]));
      result.bestMoves[id] = safeBest(source.bestMoves && source.bestMoves[id]);
    });
    return result;
  }

  function incrementPlayed(source, rawDifficulty) {
    const next = normalizeStats(source);
    const id = normalizeDifficulty(rawDifficulty);
    next.played[id] = Math.min(10000000, next.played[id] + 1);
    return next;
  }

  function markPlayed() {
    if (sessionCounted) return false;
    stats = incrementPlayed(stats, difficulty);
    sessionCounted = true;
    saveStats();
    return true;
  }

  function saveStats() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
      storageWarning = false;
      return true;
    } catch (error) {
      storageWarning = true;
      console.warn("OMNI Démineur : records locaux indisponibles.", error);
      return false;
    }
  }

  function status(message) {
    if (!elements) return;
    elements.status.textContent = message + (storageWarning
      ? " Les records ne peuvent pas être enregistrés sur cet appareil."
      : "");
  }

  function updateStatsView() {
    if (!elements) return;
    const config = DIFFICULTIES[difficulty];
    const flags = countFlags(board);
    const revealed = countRevealed(board);
    elements.flags.textContent = String(config.mines - flags);
    elements.moves.textContent = String(moves);
    elements.revealed.textContent = revealed + " / " + (config.size * config.size - config.mines);
    elements.played.textContent = String(stats.played[difficulty]);
    elements.wins.textContent = String(stats.wins[difficulty]);
    const best = stats.bestMoves[difficulty];
    elements.best.textContent = best === null ? "—" : String(best);
    elements.mode.setAttribute("aria-pressed", String(mode === "flag"));
    elements.mode.textContent = mode === "flag" ? "🚩 Mode signaler" : "👁️ Mode révéler";
  }

  function focusCell(index) {
    selectedIndex = Math.max(0, Math.min(board.length - 1, index));
    const target = elements.grid.querySelector('[data-mine-index="' + selectedIndex + '"]');
    if (target) target.focus({ preventScroll: true });
  }

  function handleCellKeydown(event, index, size) {
    let next = index;
    const row = Math.floor(index / size);
    const col = index % size;
    if (event.key === "ArrowUp") next = Math.max(0, index - size);
    else if (event.key === "ArrowDown") next = Math.min(board.length - 1, index + size);
    else if (event.key === "ArrowLeft") next = row * size + Math.max(0, col - 1);
    else if (event.key === "ArrowRight") next = row * size + Math.min(size - 1, col + 1);
    else if (event.key === "Home") next = Math.floor(index / size) * size;
    else if (event.key === "End") next = Math.floor(index / size) * size + size - 1;
    else return;
    event.preventDefault();
    focusCell(next);
  }

  function renderBoard() {
    if (!elements) return;
    const config = DIFFICULTIES[difficulty];
    const hadFocus = elements.grid.contains(document.activeElement);
    const focusIndex = document.activeElement && document.activeElement.dataset
      ? Number(document.activeElement.dataset.mineIndex)
      : selectedIndex;
    if (hadFocus && Number.isSafeInteger(focusIndex)) selectedIndex = focusIndex;
    elements.grid.replaceChildren();
    elements.grid.style.setProperty("--omni-minesweeper-size", String(config.size));
    elements.grid.setAttribute("aria-rowcount", String(config.size));
    elements.grid.setAttribute("aria-colcount", String(config.size));

    board.forEach((cell, index) => {
      const row = Math.floor(index / config.size);
      const col = index % config.size;
      const wrapper = document.createElement("div");
      wrapper.setAttribute("role", "gridcell");
      wrapper.setAttribute("aria-rowindex", String(row + 1));
      wrapper.setAttribute("aria-colindex", String(col + 1));
      const button = document.createElement("button");
      button.type = "button";
      button.className = "omni-minesweeper-cell";
      button.dataset.mineIndex = String(index);
      button.tabIndex = index === selectedIndex ? 0 : -1;
      button.disabled = finished || cell.revealed;
      if (cell.revealed) {
        button.classList.add("is-revealed");
        if (cell.mine) {
          button.classList.add("has-mine");
          button.textContent = "✹";
          button.setAttribute("aria-label", "Case " + (row + 1) + ", " + (col + 1) + " : anomalie détectée");
        } else {
          button.textContent = cell.adjacent ? String(cell.adjacent) : "";
          if (cell.adjacent) button.classList.add("number-" + cell.adjacent);
          button.setAttribute("aria-label", "Case " + (row + 1) + ", " + (col + 1) + " : " +
            (cell.adjacent ? cell.adjacent + " anomalie(s) voisine(s)" : "zone dégagée"));
        }
      } else if (cell.flagged) {
        button.classList.add("is-flagged");
        button.textContent = "⚑";
        button.setAttribute("aria-pressed", "true");
        button.setAttribute("aria-label", "Case " + (row + 1) + ", " + (col + 1) + " : balise placée");
      } else {
        button.setAttribute("aria-label", "Case " + (row + 1) + ", " + (col + 1) + " : cachée");
      }
      button.addEventListener("click", () => selectCell(index));
      button.addEventListener("contextmenu", event => {
        event.preventDefault();
        toggleFlag(index);
      });
      button.addEventListener("keydown", event => handleCellKeydown(event, index, config.size));
      wrapper.appendChild(button);
      elements.grid.appendChild(wrapper);
    });

    updateStatsView();
    if (hadFocus && Number.isSafeInteger(focusIndex)) {
      const next = elements.grid.querySelector('[data-mine-index="' + focusIndex + '"]');
      if (next && !next.disabled) next.focus({ preventScroll: true });
    }
  }

  function finishGame(won) {
    if (finished) return;
    finished = true;
    if (won) {
      stats.wins[difficulty] += 1;
      const best = stats.bestMoves[difficulty];
      const isBest = best === null || moves < best;
      if (isBest) stats.bestMoves[difficulty] = moves;
      saveStats();
      status(isBest
        ? "✨ Secteur sécurisé en " + moves + " actions : nouveau record personnel !"
        : "✨ Secteur sécurisé en " + moves + " actions. Bien joué !");
    } else {
      board = board.map(cell => cell.mine ? { ...cell, revealed: true } : cell);
      status("Signal détecté : la grille est terminée. Tu peux relancer une partie quand tu le souhaites.");
    }
    renderBoard();
    if (won && typeof window.CustomEvent === "function") {
      document.dispatchEvent(new window.CustomEvent("omni:game-complete", {
        detail: { targetId: "omni-game-minesweeper", gameId: "minesweeper", won: true, score: moves }
      }));
      document.dispatchEvent(new window.CustomEvent("omni:game-win", {
        detail: { targetId: "omni-game-minesweeper", gameId: "minesweeper", score: moves }
      }));
    }
    const motion = window.OMNI_MOTION_API;
    if (won && motion && typeof motion.play === "function") motion.play("unlock", elements.panel);
  }

  function ensureBoard(index) {
    if (started) return;
    const flags = board.map((cell, cellIndex) => cell.flagged ? cellIndex : -1).filter(cellIndex => cellIndex >= 0);
    board = createBoard(difficulty, Math.random, index);
    flags.forEach(flagIndex => {
      if (board[flagIndex]) board[flagIndex].flagged = true;
    });
    started = true;
  }

  function selectCell(index) {
    if (finished || !Number.isSafeInteger(index) || index < 0 || index >= board.length) return;
    selectedIndex = index;
    if (mode === "flag") {
      toggleFlag(index);
      return;
    }
    if (board[index].flagged || board[index].revealed) {
      status("Cette case est déjà ouverte ou signalée. Retire sa balise pour l’explorer.");
      return;
    }
    ensureBoard(index);
    markPlayed();
    const result = revealCell(board, index, DIFFICULTIES[difficulty].size);
    if (result.outcome === "ignored") {
      status("Cette case est déjà ouverte ou signalée. Retire sa balise pour l’explorer.");
      return;
    }
    board = result.board;
    moves += 1;
    if (result.outcome === "mine") {
      finishGame(false);
      return;
    }
    if (hasWon(board)) {
      finishGame(true);
      return;
    }
    renderBoard();
    status("Zone explorée. Continue à repérer les cases instables.");
  }

  function toggleFlag(index) {
    if (finished || !Number.isSafeInteger(index) || index < 0 || index >= board.length) return;
    if (board[index].revealed) return;
    selectedIndex = index;
    markPlayed();
    board = toggleFlagCell(board, index);
    moves += 1;
    renderBoard();
    status(countFlags(board) + " balise(s) placée(s).");
  }

  function newGame() {
    difficulty = normalizeDifficulty(elements.difficulty.value);
    const config = DIFFICULTIES[difficulty];
    board = createEmptyBoard(difficulty);
    started = false;
    finished = false;
    mode = "reveal";
    moves = 0;
    selectedIndex = 0;
    sessionActive = true;
    sessionCounted = false;
    renderBoard();
    status("Nouvelle grille " + config.size + "×" + config.size + ". Premier clic garanti sans anomalie.");
  }

  function init() {
    const panel = document.getElementById("omni-game-minesweeper");
    if (!panel || initialized) return;
    const grid = document.getElementById("omni-minesweeper-grid");
    const modeButton = document.getElementById("omni-minesweeper-mode");
    const newButton = document.getElementById("omni-minesweeper-new");
    const difficultySelect = document.getElementById("omni-minesweeper-difficulty");
    if (!grid || !modeButton || !newButton || !difficultySelect) return;
    elements = {
      panel,
      grid,
      mode: modeButton,
      newGame: newButton,
      difficulty: difficultySelect,
      flags: document.getElementById("minesweeper-flags"),
      moves: document.getElementById("minesweeper-moves"),
      revealed: document.getElementById("minesweeper-revealed"),
      played: document.getElementById("minesweeper-played"),
      wins: document.getElementById("minesweeper-wins"),
      best: document.getElementById("minesweeper-best"),
      status: document.getElementById("omni-minesweeper-status")
    };
    if (Object.values(elements).some(value => !value)) {
      elements = null;
      return;
    }
    initialized = true;
    try {
      stats = normalizeStats(window.localStorage.getItem(STORAGE_KEY));
    } catch (error) {
      stats = EMPTY_STATS();
      storageWarning = true;
      console.warn("OMNI Démineur : records locaux indisponibles.", error);
    }
    modeButton.addEventListener("click", () => {
      mode = mode === "reveal" ? "flag" : "reveal";
      updateStatsView();
      status(mode === "flag" ? "Mode signaler : sélectionne les cases à baliser." : "Mode révéler : sélectionne une case à explorer.");
    });
    newButton.addEventListener("click", newGame);
    difficultySelect.addEventListener("change", newGame);
    board = createEmptyBoard(difficulty);
    renderBoard();
    status("Ouvre Démineur Cyber pour préparer ta première grille.");
  }

  function initialiserDemineur() {
    if (!initialized) init();
    if (!elements) return;
    if (!sessionActive) newGame();
    const activeCell = elements.grid.querySelector('[data-mine-index="' + selectedIndex + '"]');
    if (activeCell) activeCell.focus({ preventScroll: true });
  }

  window.initialiserDemineur = initialiserDemineur;
  window.OMNI_MINESWEEPER_API = Object.freeze({
    version: 1,
    storageKey: STORAGE_KEY,
    difficulties: DIFFICULTIES,
    normalizeDifficulty,
    cloneBoard,
    createEmptyBoard,
    getNeighbors,
    createBoard,
    toggleFlagCell,
    revealCell,
    hasWon,
    countFlags,
    countRevealed,
    normalizeStats,
    incrementPlayed
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
