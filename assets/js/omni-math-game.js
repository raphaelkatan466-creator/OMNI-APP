/* OMNI-APP — Calcul mental progressif, sans récompenses virtuelles. */
(function () {
  "use strict";
  const STORAGE_KEY = "omni_math_game_stats_v1";
  const TOTAL_QUESTIONS = 10;
  const OPERATORS = ["+", "-", "×"];

  function normalizedRandom(random) {
    const value = Number(random());
    return Number.isFinite(value) ? Math.max(0, Math.min(0.999999, value)) : 0;
  }
  function randomInt(min, max, random) {
    return min + Math.floor(normalizedRandom(random) * (max - min + 1));
  }
  function normalizeLevel(level) {
    const value = Number(level);
    return Number.isFinite(value) ? Math.max(1, Math.min(5, Math.floor(value))) : 1;
  }
  function createQuestion(level = 1, random = Math.random) {
    const currentLevel = normalizeLevel(level);
    const maxOperand = 8 + currentLevel * 5;
    const operator = OPERATORS[randomInt(0, OPERATORS.length - 1, random)];
    let a = randomInt(1, maxOperand, random);
    let b = randomInt(1, maxOperand, random);
    if (operator === "-" && b > a) [a, b] = [b, a];
    const answer = operator === "+" ? a + b : operator === "-" ? a - b : a * b;
    const distractors = [];
    for (const offset of [1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7,8,-8]) {
      const candidate = answer + offset;
      if (candidate >= 0 && candidate !== answer && !distractors.includes(candidate)) distractors.push(candidate);
      if (distractors.length === 3) break;
    }
    const options = [answer, ...distractors];
    for (let index = options.length - 1; index > 0; index -= 1) {
      const swapIndex = randomInt(0, index, random);
      [options[index], options[swapIndex]] = [options[swapIndex], options[index]];
    }
    return Object.freeze({
      level: currentLevel, a, b, operator, answer,
      expression: a + " " + operator + " " + b,
      options: Object.freeze(options),
      correctIndex: options.indexOf(answer)
    });
  }

  function safeCount(value) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number > 0 ? Math.min(number, 100000000) : 0;
  }
  function readStats() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const value = raw ? JSON.parse(raw) : {};
      if (!value || typeof value !== "object" || Array.isArray(value)) return { played: 0, bestScore: 0 };
      return { played: safeCount(value.played), bestScore: Math.min(TOTAL_QUESTIONS, safeCount(value.bestScore)) };
    } catch (error) {
      console.warn("Calcul mental : statistiques locales indisponibles.", error);
      return { played: 0, bestScore: 0 };
    }
  }

  let stats = readStats();
  let questions = [];
  let questionIndex = 0;
  let score = 0;
  let answered = false;
  let finished = false;
  let questionNode = null, answerGrid = null, statusNode = null;
  let numberNode = null, scoreNode = null, playedNode = null, bestNode = null, levelNode = null;
  let nextButton = null, restartButton = null;

  function updateStats() {
    if (numberNode) numberNode.textContent = Math.min(TOTAL_QUESTIONS, questionIndex + 1) + " / " + TOTAL_QUESTIONS;
    if (scoreNode) scoreNode.textContent = String(score);
    if (playedNode) playedNode.textContent = String(stats.played);
    if (bestNode) bestNode.textContent = stats.bestScore + " / " + TOTAL_QUESTIONS;
  }
  function saveStats() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); }
    catch (error) { console.warn("Calcul mental : impossible d'enregistrer les statistiques.", error); }
  }
  function setStatus(message, error) {
    if (!statusNode) return;
    statusNode.textContent = message;
    statusNode.classList.toggle("is-error", Boolean(error));
  }
  function showQuestion() {
    const question = questions[questionIndex];
    if (!question || !answerGrid) return;
    answered = false;
    questionNode.textContent = question.expression + " = ?";
    levelNode.textContent = "NIVEAU " + question.level;
    answerGrid.replaceChildren();
    question.options.forEach((value, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "omni-math-answer";
      button.id = "omni-math-answer-" + index;
      button.textContent = String(value);
      button.setAttribute("aria-label", "Réponse " + (index + 1) + " : " + value);
      button.addEventListener("click", () => chooseAnswer(index));
      answerGrid.append(button);
    });
    if (nextButton) nextButton.hidden = true;
    if (restartButton) restartButton.hidden = true;
    updateStats();
    setStatus("Choisis la bonne réponse. Raccourcis clavier : 1, 2, 3 ou 4.", false);
  }
  function finishGame() {
    finished = true;
    stats.played += 1;
    stats.bestScore = Math.max(stats.bestScore, score);
    saveStats();
    updateStats();
    setStatus("Partie terminée : " + score + " / " + TOTAL_QUESTIONS + " bonnes réponses. Rejoue pour améliorer ton record !", false);
    if (restartButton) restartButton.hidden = false;
    if (nextButton) nextButton.hidden = true;
    const perfect = score === TOTAL_QUESTIONS;
    if (typeof window.CustomEvent === "function") {
      document.dispatchEvent(new window.CustomEvent("omni:game-complete", {
        detail: { targetId: "omni-game-math", gameId: "math", won: perfect, score, maxScore: TOTAL_QUESTIONS }
      }));
      if (perfect) {
        document.dispatchEvent(new window.CustomEvent("omni:game-win", {
          detail: { targetId: "omni-game-math", gameId: "math", score, maxScore: TOTAL_QUESTIONS }
        }));
      }
    }
  }
  function chooseAnswer(index) {
    if (finished || answered || !Number.isInteger(index) || index < 0 || index > 3) return;
    const question = questions[questionIndex];
    if (!question) return;
    answered = true;
    const buttons = [...answerGrid.querySelectorAll("button")];
    buttons.forEach((button, buttonIndex) => {
      button.disabled = true;
      if (buttonIndex === question.correctIndex) button.classList.add("is-correct");
      else if (buttonIndex === index) button.classList.add("is-wrong");
    });
    if (index === question.correctIndex) {
      score += 1;
      setStatus("✅ Bonne réponse !", false);
    } else {
      setStatus("Pas tout à fait. La bonne réponse était " + question.answer + ".", true);
    }
    if (typeof window.CustomEvent === "function") {
      document.dispatchEvent(new window.CustomEvent("omni:game-answer", {
        detail: { targetId: buttons[index].id || "omni-game-math", gameId: "math", correct: index === question.correctIndex }
      }));
    }
    updateStats();
    if (nextButton) {
      nextButton.hidden = false;
      nextButton.textContent = questionIndex === TOTAL_QUESTIONS - 1 ? "Voir mon résultat" : "Question suivante →";
    }
  }
  function advance() {
    if (finished || !answered) return;
    if (questionIndex >= TOTAL_QUESTIONS - 1) {
      finishGame();
      return;
    }
    questionIndex += 1;
    showQuestion();
  }
  function startGame() {
    score = 0;
    questionIndex = 0;
    answered = false;
    finished = false;
    questions = Array.from({ length: TOTAL_QUESTIONS }, (_, index) =>
      createQuestion(Math.min(5, 1 + Math.floor(index / 2)))
    );
    updateStats();
    showQuestion();
  }
  function init() {
    questionNode = document.getElementById("math-question");
    answerGrid = document.getElementById("math-answer-grid");
    statusNode = document.getElementById("math-status");
    numberNode = document.getElementById("math-question-number");
    scoreNode = document.getElementById("math-score");
    playedNode = document.getElementById("math-played");
    bestNode = document.getElementById("math-best");
    levelNode = document.getElementById("math-level");
    nextButton = document.getElementById("math-next");
    restartButton = document.getElementById("math-restart");
    if (!questionNode || !answerGrid || !statusNode || !nextButton || !restartButton) return;
    nextButton.addEventListener("click", advance);
    restartButton.addEventListener("click", startGame);
    document.addEventListener("keydown", event => {
      const panel = document.getElementById("omni-game-math");
      if (!panel || panel.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
      if (/^[1-4]$/.test(event.key) && !event.target.matches("input,textarea,select")) chooseAnswer(Number(event.key) - 1);
    });
    const previousOpen = window.ouvrirMiniJeu;
    if (typeof previousOpen === "function" && !previousOpen.__omniMathWrapped) {
      const wrappedOpen = function (id) {
        const result = previousOpen.apply(this, arguments);
        if (String(id) === "math") startGame();
        return result;
      };
      wrappedOpen.__omniMathWrapped = true;
      window.ouvrirMiniJeu = wrappedOpen;
    }
    startGame();
  }

  window.OMNI_MATH_GAME_API = Object.freeze({ version: 1, totalQuestions: TOTAL_QUESTIONS, createQuestion });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
