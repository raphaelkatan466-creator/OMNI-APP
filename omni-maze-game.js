/* OMNI-APP — Labyrinthe cyber, génération procédurale sans économie virtuelle. */
(function () {
  "use strict";
  const STORAGE_KEY = "omni_maze_stats_v1";
  const ROWS = 10;
  const COLS = 10;
  const DIRECTIONS = {
    up: { dr: -1, dc: 0, wall: "top", opposite: "bottom", key: "ArrowUp" },
    right: { dr: 0, dc: 1, wall: "right", opposite: "left", key: "ArrowRight" },
    down: { dr: 1, dc: 0, wall: "bottom", opposite: "top", key: "ArrowDown" },
    left: { dr: 0, dc: -1, wall: "left", opposite: "right", key: "ArrowLeft" }
  };

  function generateMaze(rows = ROWS, cols = COLS, random = Math.random) {
    const height = Math.max(2, Math.min(30, Math.floor(Number(rows) || ROWS)));
    const width = Math.max(2, Math.min(30, Math.floor(Number(cols) || COLS)));
    const cells = Array.from({ length: height }, (_, row) =>
      Array.from({ length: width }, (_, col) => ({
        row, col, visited: false,
        walls: { top: true, right: true, bottom: true, left: true }
      }))
    );
    const stack = [cells[0][0]];
    cells[0][0].visited = true;
    const directions = Object.keys(DIRECTIONS);

    while (stack.length) {
      const current = stack[stack.length - 1];
      const neighbours = directions.map(name => {
        const direction = DIRECTIONS[name];
        const row = current.row + direction.dr;
        const col = current.col + direction.dc;
        if (row < 0 || row >= height || col < 0 || col >= width) return null;
        const cell = cells[row][col];
        return cell.visited ? null : { cell, direction };
      }).filter(Boolean);

      if (!neighbours.length) {
        stack.pop();
        continue;
      }

      const raw = Number(random());
      const fraction = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999, raw)) : 0;
      const choice = neighbours[Math.floor(fraction * neighbours.length)];
      current.walls[choice.direction.wall] = false;
      choice.cell.walls[choice.direction.opposite] = false;
      choice.cell.visited = true;
      stack.push(choice.cell);
    }
    return { rows: height, cols: width, cells };
  }

  function hasPathToGoal(maze) {
    if (!maze || !Number.isInteger(maze.rows) || !Number.isInteger(maze.cols) || !Array.isArray(maze.cells)) return false;
    const visited = new Set(["0:0"]);
    const queue = [[0, 0]];
    while (queue.length) {
      const [row, col] = queue.shift();
      if (row === maze.rows - 1 && col === maze.cols - 1) return true;
      const cell = maze.cells[row] && maze.cells[row][col];
      if (!cell || !cell.walls) continue;
      for (const [name, direction] of Object.entries(DIRECTIONS)) {
        if (cell.walls[direction.wall]) continue;
        const nextRow = row + direction.dr;
        const nextCol = col + direction.dc;
        if (nextRow < 0 || nextRow >= maze.rows || nextCol < 0 || nextCol >= maze.cols) continue;
        const key = nextRow + ":" + nextCol;
        if (visited.has(key)) continue;
        visited.add(key);
        queue.push([nextRow, nextCol]);
      }
    }
    return false;
  }

  function safeCount(value) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number > 0 ? Math.min(number, 100000000) : 0;
  }

  function readStats() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const value = raw ? JSON.parse(raw) : {};
      if (!value || typeof value !== "object" || Array.isArray(value)) return { played: 0, wins: 0, bestMoves: 0 };
      return { played: safeCount(value.played), wins: safeCount(value.wins), bestMoves: safeCount(value.bestMoves) };
    } catch (error) {
      console.warn("Labyrinthe OMNI : statistiques locales indisponibles.", error);
      return { played: 0, wins: 0, bestMoves: 0 };
    }
  }

  let maze = null;
  let player = { row: 0, col: 0 };
  let moves = 0;
  let finished = false;
  let stats = readStats();
  let grid = null;
  let status = null;
  let movesNode = null;
  let playedNode = null;
  let winsNode = null;
  let bestNode = null;

  function updateStats() {
    if (movesNode) movesNode.textContent = String(moves);
    if (playedNode) playedNode.textContent = String(stats.played);
    if (winsNode) winsNode.textContent = String(stats.wins);
    if (bestNode) bestNode.textContent = stats.bestMoves ? String(stats.bestMoves) : "—";
  }

  function saveStats() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); }
    catch (error) { console.warn("Labyrinthe OMNI : impossible d'enregistrer les statistiques.", error); }
  }

  function setStatus(message) {
    if (status) status.textContent = message;
  }

  function renderMaze() {
    if (!grid || !maze) return;
    grid.replaceChildren();
    grid.style.gridTemplateColumns = "repeat(" + maze.cols + ", minmax(0, 1fr))";
    maze.cells.forEach((row, rowIndex) => row.forEach((cell, colIndex) => {
      const node = document.createElement("div");
      node.className = "omni-maze-cell";
      node.setAttribute("role", "gridcell");
      if (cell.walls.top) node.classList.add("wall-top");
      if (cell.walls.right) node.classList.add("wall-right");
      if (cell.walls.bottom) node.classList.add("wall-bottom");
      if (cell.walls.left) node.classList.add("wall-left");
      if (player.row === rowIndex && player.col === colIndex) {
        node.id = "omni-maze-player";
        node.classList.add("is-player");
        node.textContent = "🤖";
        node.setAttribute("aria-label", "Joueur, ligne " + (rowIndex + 1) + ", colonne " + (colIndex + 1));
      } else if (rowIndex === maze.rows - 1 && colIndex === maze.cols - 1) {
        node.classList.add("is-goal");
        node.textContent = "🏁";
        node.setAttribute("aria-label", "Arrivée");
      } else {
        node.textContent = "";
        node.setAttribute("aria-label", "Couloir, ligne " + (rowIndex + 1) + ", colonne " + (colIndex + 1));
      }
      grid.append(node);
    }));
  }

  function finishMaze() {
    finished = true;
    stats.played += 1;
    stats.wins += 1;
    stats.bestMoves = stats.bestMoves ? Math.min(stats.bestMoves, moves) : moves;
    saveStats();
    updateStats();
    setStatus("🏁 Bravo ! Tu as trouvé la sortie en " + moves + " déplacements. Lance un nouveau labyrinthe pour rejouer.");
    if (typeof window.CustomEvent === "function") {
      document.dispatchEvent(new window.CustomEvent("omni:game-complete", {
        detail: { targetId: "omni-game-maze", gameId: "maze", won: true, score: moves }
      }));
      document.dispatchEvent(new window.CustomEvent("omni:game-win", {
        detail: { targetId: "omni-game-maze", gameId: "maze", score: moves }
      }));
    }
  }

  function move(directionName) {
    if (finished || !maze || !DIRECTIONS[directionName]) return;
    const direction = DIRECTIONS[directionName];
    const current = maze.cells[player.row][player.col];
    if (current.walls[direction.wall]) {
      setStatus("Mur fermé ! Essaie une autre direction.");
      return;
    }
    const nextRow = player.row + direction.dr;
    const nextCol = player.col + direction.dc;
    if (nextRow < 0 || nextRow >= maze.rows || nextCol < 0 || nextCol >= maze.cols) return;
    player = { row: nextRow, col: nextCol };
    moves += 1;
    renderMaze();
    updateStats();
    if (typeof window.CustomEvent === "function") {
      document.dispatchEvent(new window.CustomEvent("omni:game-step", {
        detail: { targetId: "omni-maze-player", gameId: "maze", moves }
      }));
    }
    if (player.row === maze.rows - 1 && player.col === maze.cols - 1) finishMaze();
    else setStatus("Continue ! " + moves + " déplacement" + (moves > 1 ? "s" : "") + ".");
  }

  function startMaze() {
    maze = generateMaze(ROWS, COLS);
    player = { row: 0, col: 0 };
    moves = 0;
    finished = false;
    renderMaze();
    updateStats();
    setStatus("Trouve la sortie 🏁. Utilise les flèches du clavier ou les boutons.");
    if (grid) grid.focus();
  }

  function init() {
    grid = document.getElementById("omni-maze-grid");
    status = document.getElementById("omni-maze-status");
    movesNode = document.getElementById("maze-moves");
    playedNode = document.getElementById("maze-played");
    winsNode = document.getElementById("maze-wins");
    bestNode = document.getElementById("maze-best");
    const reset = document.getElementById("omni-maze-reset");
    if (!grid || !status || !reset) return;

    grid.addEventListener("keydown", event => {
      const direction = Object.entries(DIRECTIONS).find(([, value]) => value.key === event.key);
      if (!direction) return;
      event.preventDefault();
      move(direction[0]);
    });
    document.querySelectorAll("[data-omni-maze-direction]").forEach(button => {
      button.addEventListener("click", () => move(button.getAttribute("data-omni-maze-direction")));
    });
    reset.addEventListener("click", startMaze);
    startMaze();

    const previousOpenGame = window.ouvrirMiniJeu;
    if (typeof previousOpenGame === "function" && !previousOpenGame.__omniMazeWrapped) {
      const wrappedOpenGame = function (id) {
        if (String(id) !== "maze") return previousOpenGame.apply(this, arguments);
        if (typeof window.arreterMiniJeuActif === "function") window.arreterMiniJeuActif();
        if (typeof window.jouerEffetSonore === "function") window.jouerEffetSonore("open");
        const menu = document.getElementById("omni-arcade-menu");
        const stage = document.getElementById("omni-game-stage");
        if (!menu || !stage) return;
        menu.hidden = true;
        stage.hidden = false;
        stage.querySelectorAll(".omni-game-panel").forEach(panel => { panel.hidden = true; });
        const panel = document.getElementById("omni-game-maze");
        if (panel) panel.hidden = false;
        startMaze();
      };
      wrappedOpenGame.__omniMazeWrapped = true;
      window.ouvrirMiniJeu = wrappedOpenGame;
    }
  }

  window.OMNI_MAZE_API = Object.freeze({ version: 1, generateMaze, hasPathToGoal });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
