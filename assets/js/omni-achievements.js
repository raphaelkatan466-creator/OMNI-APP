/* OMNI-APP — Trophées locaux, calculés depuis la progression existante. */
(function () {
  "use strict";

  const STORAGE_KEY = "omni_achievements_unlocked_v1";
  const KNOWN_GAMES = ["simon", "snake", "memory", "reflex", "pong", "2048", "morpion", "space", "quiz", "word", "maze", "math", "logic", "slide", "memory-pro", "minesweeper"];

  const definitions = [
    { id: "first-click", icon: "🍕", title: "Premier clic", category: "Pizza Clicker", description: "Effectue ton tout premier clic dans Pizza Clicker.", test: state => number(state.pizzaClicks) >= 1 },
    { id: "pizza-clicks-100", icon: "💯", title: "Ça commence à chauffer", category: "Pizza Clicker", description: "Atteins 100 clics dans Pizza Clicker.", test: state => number(state.pizzaClicks) >= 100 },
    { id: "pizza-clicks-1000", icon: "🔥", title: "Machine à pizzas", category: "Pizza Clicker", description: "Atteins 1 000 clics dans Pizza Clicker.", test: state => number(state.pizzaClicks) >= 1000 },
    { id: "first-upgrade", icon: "⚙️", title: "Premier investissement", category: "Pizza Clicker", description: "Améliore ta puissance de clic ou ta production automatique.", test: state => number(state.clickPower) > 1 || number(state.pizzasPerSec) > 0 },
    { id: "first-card", icon: "🎴", title: "Première découverte", category: "Collections", description: "Obtiens ta première carte OMNI.", test: (state, metrics) => metrics.uniqueCards >= 1 },
    { id: "three-cards", icon: "🃏", title: "Collectionneur en herbe", category: "Collections", description: "Découvre trois cartes différentes.", test: (state, metrics) => metrics.uniqueCards >= 3 },
    { id: "six-cards", icon: "💎", title: "Galerie complète", category: "Collections", description: "Découvre les six cartes de la collection actuelle.", test: (state, metrics) => metrics.uniqueCards >= 6 },
    { id: "first-avatar", icon: "🤖", title: "Nouvelle identité", category: "Profil", description: "Débloque un avatar supplémentaire.", test: (state, metrics) => metrics.unlockedAvatars >= 2 },
    { id: "first-theme", icon: "🌈", title: "Changement d'ambiance", category: "Profil", description: "Débloque un thème supplémentaire.", test: (state, metrics) => metrics.unlockedThemes >= 2 },
    { id: "first-contract", icon: "📋", title: "Mission accomplie", category: "Missions", description: "Réclame ton premier contrat quotidien.", test: (state, metrics) => metrics.claimedContracts >= 1 },
    { id: "first-discovery", icon: "🔎", title: "Curieux de nature", category: "Exploration", description: "Débloque une première entrée du Codex.", test: (state, metrics) => metrics.discoveries >= 1 },
    { id: "first-secret", icon: "🗝️", title: "Chasseur de secrets", category: "Exploration", description: "Découvre un premier secret.", test: (state, metrics) => metrics.secrets >= 1 },
    { id: "first-capsule", icon: "⏳", title: "Message pour demain", category: "Exploration", description: "Crée une première capsule.", test: (state, metrics) => metrics.capsules >= 1 },
    { id: "first-photo", icon: "📸", title: "Souvenir enregistré", category: "Profil", description: "Ajoute une photo à ta galerie de profil.", test: (state, metrics) => metrics.photos >= 1 },
    { id: "three-arcade-games", icon: "🕹️", title: "Explorateur d'arcade", category: "Arcade", description: "Lance trois mini-jeux différents.", test: (state, metrics) => metrics.recentGames >= 3 },
    { id: "first-memory-galaxy", icon: "🌌", title: "Première orbite", category: "Arcade", description: "Découvre Memory Galaxy et lance ta première partie.", test: (state, metrics) => metrics.recentGameIds.includes("memory-pro") },
    { id: "first-minesweeper", icon: "🧭", title: "Cartographe des anomalies", category: "Arcade", description: "Découvre Démineur Cyber et lance ta première partie.", test: (state, metrics) => metrics.recentGameIds.includes("minesweeper") },
    { id: "playtime-10-min", icon: "⌛", title: "Le temps passe vite", category: "Progression", description: "Cumule dix minutes de présence de jeu enregistrée.", test: state => number(state.playTimeSeconds) >= 600 }
  ];

  const allowedIds = new Set(definitions.map(item => item.id));

  function number(value) {
    const result = Number(value);
    return Number.isFinite(result) && result > 0 ? result : 0;
  }

  function safeArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function normalizeUnlockedRecords(raw) {
    let candidate = raw;
    if (typeof raw === "string") {
      try { candidate = JSON.parse(raw); } catch { candidate = []; }
    }
    if (!Array.isArray(candidate)) return [];
    const seen = new Set();
    return candidate.filter(item => {
      if (!item || typeof item !== "object" || !allowedIds.has(item.id) || seen.has(item.id)) return false;
      if (typeof item.unlockedAt !== "string" || !Number.isFinite(Date.parse(item.unlockedAt))) return false;
      seen.add(item.id);
      return true;
    }).map(item => ({ id: item.id, unlockedAt: new Date(item.unlockedAt).toISOString() }));
  }

  function readRecentGames() {
    try {
      const raw = window.localStorage.getItem("omni_arcade_recent_v1");
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return [...new Set(parsed.filter(id => typeof id === "string" && KNOWN_GAMES.includes(id)))].slice(0, 4);
    } catch (error) {
      console.warn("OMNI Trophées : historique Arcade indisponible.", error);
      return [];
    }
  }

  function getMetrics(state, recentGames) {
    const cards = state.cardsCollection && typeof state.cardsCollection === "object" && !Array.isArray(state.cardsCollection)
      ? state.cardsCollection
      : {};
    return {
      uniqueCards: Object.values(cards).filter(value => number(value) > 0).length,
      unlockedAvatars: safeArray(state.unlockedAvatars).length,
      unlockedThemes: safeArray(state.unlockedThemes).length,
      claimedContracts: safeArray(state.dailyContracts && state.dailyContracts.claimed).length,
      discoveries: safeArray(state.discoveries).length,
      secrets: safeArray(state.secrets).length,
      capsules: safeArray(state.capsules).length,
      photos: safeArray(state.profileGallery).length,
      recentGames: recentGames.length,
      recentGameIds: recentGames
    };
  }

  function evaluate(state, recentGames = []) {
    const safeState = state && typeof state === "object" ? state : {};
    const metrics = getMetrics(safeState, safeArray(recentGames));
    return definitions.filter(item => {
      try { return Boolean(item.test(safeState, metrics)); }
      catch (error) {
        console.warn("OMNI Trophées : impossible de vérifier", item.id, error);
        return false;
      }
    }).map(item => item.id);
  }

  let records = [];
  let root = null;
  let status = null;
  let lastSavedCount = 0;
  let storageAvailable = true;

  function readRecords() {
    try {
      records = normalizeUnlockedRecords(window.localStorage.getItem(STORAGE_KEY));
    } catch (error) {
      storageAvailable = false;
      records = [];
      console.warn("OMNI Trophées : sauvegarde locale indisponible.", error);
    }
  }

  function saveRecords() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      storageAvailable = true;
    } catch (error) {
      storageAvailable = false;
      console.warn("OMNI Trophées : impossible d'enregistrer les trophées.", error);
    }
  }

  function refreshAchievements() {
    const state = window.OMNI_STATE || {};
    const earnedIds = evaluate(state, readRecentGames());
    const existing = new Set(records.map(item => item.id));
    let newlyUnlocked = 0;

    earnedIds.forEach(id => {
      if (existing.has(id)) return;
      records.push({ id, unlockedAt: new Date().toISOString() });
      existing.add(id);
      newlyUnlocked += 1;
      const definition = definitions.find(item => item.id === id);
      if (definition && typeof window.CustomEvent === "function") {
        document.dispatchEvent(new window.CustomEvent("omni:achievement-unlocked", {
          detail: { id: definition.id, title: definition.title, icon: definition.icon }
        }));
      }
    });

    if (newlyUnlocked) saveRecords();
    return { earnedIds, newlyUnlocked };
  }

  function render() {
    // L'évaluation et les événements de trophées sont globaux : seule l'interface
    // visuelle dépend de la présence de la page Progression.
    const { earnedIds, newlyUnlocked } = refreshAchievements();
    if (!root || !status) return;

    const earnedSet = new Set(earnedIds);
    const recordMap = new Map(records.map(item => [item.id, item]));
    const unlockedCount = records.length;
    const total = definitions.length;
    const label = unlockedCount + " / " + total + " trophées débloqués";
    root.querySelector(".omni-achievement-count").textContent = label;
    const progress = root.querySelector("progress");
    if (progress) {
      progress.max = total;
      progress.value = unlockedCount;
      progress.setAttribute("aria-label", label);
    }

    const grid = root.querySelector(".omni-achievement-grid");
    grid.replaceChildren();
    definitions.forEach(item => {
      const record = recordMap.get(item.id);
      const isUnlocked = Boolean(record);
      const card = document.createElement("article");
      card.className = "omni-achievement-card" + (isUnlocked ? " is-unlocked" : " is-locked");
      const icon = document.createElement("span");
      icon.className = "omni-achievement-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = isUnlocked ? item.icon : "🔒";
      const copy = document.createElement("div");
      copy.className = "omni-achievement-copy";
      const category = document.createElement("small");
      category.textContent = item.category;
      const title = document.createElement("strong");
      title.textContent = isUnlocked ? item.title : "Trophée à découvrir";
      const description = document.createElement("p");
      description.textContent = isUnlocked ? item.description : "Continue à explorer OMNI-APP pour le débloquer.";
      copy.append(category, title, description);
      card.append(icon, copy);
      if (isUnlocked) {
        const date = document.createElement("time");
        date.className = "omni-achievement-date";
        date.dateTime = record.unlockedAt;
        date.textContent = new Date(record.unlockedAt).toLocaleDateString("fr-FR");
        card.append(date);
      } else {
        const locked = document.createElement("span");
        locked.className = "omni-achievement-locked-label";
        locked.textContent = "VERROUILLÉ";
        card.append(locked);
      }
      grid.append(card);
    });

    status.textContent = newlyUnlocked
      ? newlyUnlocked + " nouveau" + (newlyUnlocked > 1 ? "x" : "") + " trophée" + (newlyUnlocked > 1 ? "s" : "") + " débloqué" + (newlyUnlocked > 1 ? "s" : "") + " !"
      : storageAvailable
        ? "Les trophées sont décoratifs et enregistrés sur cet appareil. Ils ne modifient pas les Points OMNI."
        : "La sauvegarde des trophées est indisponible dans ce navigateur ; tes autres progressions ne sont pas affectées.";
  }

  function buildUI() {
    const progression = document.getElementById("page-progression");
    const anchor = progression && progression.querySelector(".omni-periodic-missions");
    if (!progression || progression.querySelector(".omni-achievements-panel")) return;
    root = document.createElement("section");
    root.className = "omni-achievements-panel";
    root.setAttribute("aria-labelledby", "omni-achievements-title");

    const heading = document.createElement("div");
    heading.className = "omni-achievements-heading";
    const copy = document.createElement("div");
    const eyebrow = document.createElement("span");
    eyebrow.className = "omni-eyebrow";
    eyebrow.textContent = "TES RÉUSSITES • TON PARCOURS";
    const title = document.createElement("h2");
    title.id = "omni-achievements-title";
    title.textContent = "🏆 Salle des trophées";
    const subtitle = document.createElement("p");
    subtitle.textContent = "Des badges décoratifs qui reconnaissent tes découvertes et tes activités.";
    copy.append(eyebrow, title, subtitle);
    const count = document.createElement("strong");
    count.className = "omni-achievement-count";
    count.textContent = "0 / " + definitions.length + " trophées débloqués";
    heading.append(copy, count);

    const progress = document.createElement("progress");
    progress.max = definitions.length;
    progress.value = 0;
    progress.setAttribute("aria-label", "Progression des trophées");

    const grid = document.createElement("div");
    grid.className = "omni-achievement-grid";
    status = document.createElement("p");
    status.className = "omni-achievements-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.textContent = "Les trophées sont décoratifs et ne modifient pas les Points OMNI.";

    root.append(heading, progress, grid, status);
    if (anchor) anchor.insertAdjacentElement("afterend", root);
    else progression.append(root);
  }

  function installRefreshHooks() {
    const originalSave = window.sauvegarderDonnees;
    if (typeof originalSave === "function" && !originalSave.__omniAchievementWrapped) {
      const wrappedSave = function () {
        const result = originalSave.apply(this, arguments);
        render();
        return result;
      };
      wrappedSave.__omniAchievementWrapped = true;
      window.sauvegarderDonnees = wrappedSave;
    }

    const previousOnload = window.onload;
    if (typeof previousOnload === "function" && !previousOnload.__omniAchievementWrapped) {
      const wrappedOnload = function (event) {
        const result = previousOnload.call(this, event);
        render();
        return result;
      };
      wrappedOnload.__omniAchievementWrapped = true;
      window.onload = wrappedOnload;
    }
  }

  function init() {
    if (!window.OMNI_STATE) return;
    buildUI();
    readRecords();
    installRefreshHooks();
    document.addEventListener("omni:arcade-game-opened", event => {
      if (event && event.detail && event.detail.gameId === "memory-pro") render();
    });
    render();
  }

  window.OMNI_ACHIEVEMENTS_API = Object.freeze({
    version: 2,
    definitions: Object.freeze(definitions.map(item => Object.freeze({
      id: item.id,
      icon: item.icon,
      title: item.title,
      category: item.category,
      description: item.description
    }))),
    normalizeUnlockedRecords,
    evaluate
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
