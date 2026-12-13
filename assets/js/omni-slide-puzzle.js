/* OMNI-APP — Puzzle Glissant : jeu local, solvable et sans monnaie virtuelle. */
(() => {
  "use strict";
  const STORAGE_KEY = "omni_slide_puzzle_stats_v1";
  const SIZES = Object.freeze([3, 4]);
  function normalizeSize(value) { return Number(value) === 4 ? 4 : 3; }
  function makeSolvedBoard(sizeValue) {
    const size = normalizeSize(sizeValue), length = size * size;
    return Array.from({ length }, (_, index) => index === length - 1 ? 0 : index + 1);
  }
  function validBoard(board, sizeValue) {
    const size = normalizeSize(sizeValue), length = size * size;
    if (!Array.isArray(board) || board.length !== length) return false;
    const values = new Set(board);
    return values.size === length && values.has(0) &&
      board.every(value => Number.isInteger(value) && value >= 0 && value < length);
  }
  function isSolved(board, sizeValue) {
    const size = normalizeSize(sizeValue);
    return validBoard(board, size) &&
      board.every((value, index) => value === (index === board.length - 1 ? 0 : index + 1));
  }
  function adjacentIndexes(index, size) {
    const row = Math.floor(index / size), column = index % size, result = [];
    if (row > 0) result.push(index - size);
    if (row < size - 1) result.push(index + size);
    if (column > 0) result.push(index - 1);
    if (column < size - 1) result.push(index + 1);
    return result;
  }
  function isSolvable(board, sizeValue) {
    const size = normalizeSize(sizeValue);
    if (!validBoard(board, size)) return false;
    let inversions = 0;
    for (let left = 0; left < board.length; left++) {
      if (board[left] === 0) continue;
      for (let right = left + 1; right < board.length; right++) {
        if (board[right] !== 0 && board[left] > board[right]) inversions++;
      }
    }
    if (size % 2 === 1) return inversions % 2 === 0;
    const blankRowFromBottom = size - Math.floor(board.indexOf(0) / size);
    return blankRowFromBottom % 2 === 0 ? inversions % 2 === 1 : inversions % 2 === 0;
  }
  function createShuffledBoard(sizeValue, randomValue = Math.random, stepValue) {
    const size = normalizeSize(sizeValue);
    const random = typeof randomValue === "function" ? randomValue : Math.random;
    const defaultSteps = size === 3 ? 90 : 170;
    const numericSteps = Number(stepValue);
    const steps = Number.isSafeInteger(numericSteps) && numericSteps > 0 ? Math.min(1200, numericSteps) : defaultSteps;
    const board = makeSolvedBoard(size);
    let blank = board.length - 1, previousTile = -1;
    for (let step = 0; step < steps; step++) {
      const choices = adjacentIndexes(blank, size).filter(index => index !== previousTile);
      let roll = 0;
      try {
        const sample = Number(random());
        if (Number.isFinite(sample)) roll = Math.max(0, Math.min(choices.length - 1, Math.floor(sample * choices.length)));
      } catch { roll = 0; }
      const next = choices[roll];
      board[blank] = board[next];
      board[next] = 0;
      previousTile = blank;
      blank = next;
    }
    if (isSolved(board, size)) {
      const neighbour = adjacentIndexes(blank, size)[0];
      board[blank] = board[neighbour];
      board[neighbour] = 0;
    }
    return board;
  }
  function moveTile(boardValue, tileIndex, sizeValue) {
    const size = normalizeSize(sizeValue);
    if (!validBoard(boardValue, size) || !Number.isInteger(tileIndex)) {
      return { board: Array.isArray(boardValue) ? boardValue.slice() : [], moved: false, solved: false };
    }
    const board = boardValue.slice(), blank = board.indexOf(0);
    if (!adjacentIndexes(blank, size).includes(tileIndex)) return { board, moved: false, solved: false };
    board[blank] = board[tileIndex];
    board[tileIndex] = 0;
    return { board, moved: true, solved: isSolved(board, size) };
  }
  function safeCount(value) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= 0 ? number : 0;
  }
  function safeRecord(value) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number > 0 ? number : null;
  }
  function normalizeStats(rawValue) {
    let raw = rawValue;
    if (typeof raw === "string") { try { raw = JSON.parse(raw); } catch { raw = {}; } }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) raw = {};
    const played = {}, wins = {}, bestMoves = {};
    SIZES.forEach(size => {
      played[size] = safeCount(raw.played && raw.played[size]);
      wins[size] = Math.min(played[size], safeCount(raw.wins && raw.wins[size]));
      bestMoves[size] = safeRecord(raw.bestMoves && raw.bestMoves[size]);
    });
    return { played, wins, bestMoves };
  }
  let initialized = false, board = null, size = 3, moves = 0, stats = normalizeStats(null);
  let gridNode = null, statusNode = null, sizeSelect = null;
  let movesNode = null, playedNode = null, winsNode = null, bestNode = null;
  function readStats() {
    try { return normalizeStats(window.localStorage.getItem(STORAGE_KEY)); }
    catch (error) {
      console.warn("OMNI Puzzle Glissant : statistiques locales indisponibles.", error);
      return normalizeStats(null);
    }
  }
  function saveStats() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); return true; }
    catch (error) {
      console.warn("OMNI Puzzle Glissant : impossible d'enregistrer les statistiques.", error);
      return false;
    }
  }
  function announce(message) { if (statusNode) statusNode.textContent = message; }
  function updateStats() {
    if (movesNode) movesNode.textContent = String(moves);
    if (!playedNode || !winsNode || !bestNode) return;
    playedNode.textContent = String(stats.played[size]);
    winsNode.textContent = String(stats.wins[size]);
    bestNode.textContent = stats.bestMoves[size] === null ? "—" : stats.bestMoves[size] + " coups";
  }
  function dispatchMotionEvent(name) {
    if (typeof window.CustomEvent !== "function") return;
    document.dispatchEvent(new window.CustomEvent(name, { detail: { targetId: "omni-slide-grid" } }));
  }
  function render() {
    if (!gridNode || !Array.isArray(board)) return;
    gridNode.style.setProperty("--omni-slide-size", String(size));
    gridNode.setAttribute("aria-label", "Puzzle glissant " + size + " par " + size + ". " + moves + " coups joués.");
    gridNode.replaceChildren();
    board.forEach((value, index) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = value === 0 ? "omni-slide-tile is-empty" : "omni-slide-tile";
      tile.style.setProperty("--omni-slide-index", String(index));
      tile.disabled = value === 0;
      tile.textContent = value === 0 ? "" : String(value);
      tile.setAttribute("aria-label", value === 0 ? "Case vide" : "Tuile " + value + ". Déplacer vers la case vide.");
      tile.addEventListener("click", () => moveAt(index));
      gridNode.appendChild(tile);
    });
    updateStats();
  }
  function finishGame() {
    stats.wins[size]++;
    if (stats.bestMoves[size] === null || moves < stats.bestMoves[size]) stats.bestMoves[size] = moves;
    saveStats();
    updateStats();
    announce("✨ Puzzle terminé en " + moves + " coups ! Lance une nouvelle grille pour rejouer.");
    dispatchMotionEvent("omni:game-win");
  }
  function moveAt(index) {
    if (!Array.isArray(board) || isSolved(board, size)) return false;
    const result = moveTile(board, index, size);
    if (!result.moved) return false;
    board = result.board;
    moves++;
    render();
    if (gridNode && typeof gridNode.focus === "function") {
      try { gridNode.focus({ preventScroll: true }); } catch { gridNode.focus(); }
    }
    if (result.solved) finishGame();
    else {
      announce("Coup " + moves + " : continue à ranger les tuiles dans l'ordre.");
      dispatchMotionEvent("omni:game-step");
    }
    return true;
  }
  function moveBlank(direction) {
    if (!Array.isArray(board)) return false;
    const blank = board.indexOf(0);
    const tileIndex = {
      ArrowUp: blank - size, ArrowDown: blank + size,
      ArrowLeft: blank - 1, ArrowRight: blank + 1
    }[direction];
    if (!Number.isInteger(tileIndex) || tileIndex < 0 || tileIndex >= board.length) return false;
    const blankRow = Math.floor(blank / size), blankColumn = blank % size;
    const tileRow = Math.floor(tileIndex / size), tileColumn = tileIndex % size;
    if (Math.abs(blankRow - tileRow) + Math.abs(blankColumn - tileColumn) !== 1) return false;
    return moveAt(tileIndex);
  }
  function startNewGame() {
    if (!gridNode) return false;
    size = normalizeSize(sizeSelect ? sizeSelect.value : size);
    moves = 0;
    board = createShuffledBoard(size);
    stats.played[size]++;
    saveStats();
    render();
    announce("Nouvelle grille " + size + " × " + size + " ! Range les tuiles dans l'ordre. Utilise les flèches ou sélectionne une tuile voisine de la case vide.");
    return true;
  }
  function initialize() {
    if (initialized) return;
    gridNode = document.getElementById("omni-slide-grid");
    if (!gridNode) return;
    initialized = true;
    statusNode = document.getElementById("omni-slide-status");
    sizeSelect = document.getElementById("omni-slide-size");
    movesNode = document.getElementById("omni-slide-moves");
    playedNode = document.getElementById("omni-slide-played");
    winsNode = document.getElementById("omni-slide-wins");
    bestNode = document.getElementById("omni-slide-best");
    stats = readStats();
    const newButton = document.getElementById("omni-slide-new");
    if (newButton) newButton.addEventListener("click", startNewGame);
    gridNode.addEventListener("keydown", event => {
      if (!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(event.key)) return;
      if (moveBlank(event.key)) event.preventDefault();
    });
    if (sizeSelect) sizeSelect.addEventListener("change", () => {
      const nextSize = normalizeSize(sizeSelect.value);
      announce("Taille " + nextSize + " × " + nextSize + " sélectionnée. Lance une nouvelle grille pour jouer.");
    });
  }
  function openGame() {
    initialize();
    if (!Array.isArray(board)) startNewGame();
    else render();
  }
  window.initialiserPuzzleGlissant = openGame;
  window.OMNI_SLIDE_PUZZLE_API = Object.freeze({
    version: 1, storageKey: STORAGE_KEY, sizes: SIZES, normalizeSize,
    makeSolvedBoard, isSolved, isSolvable, createShuffledBoard, moveTile, normalizeStats
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();