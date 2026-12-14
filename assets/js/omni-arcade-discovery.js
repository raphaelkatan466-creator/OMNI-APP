/* OMNI-APP — Arcade discovery: search, categories, favourites and recent games. */
(function () {
  "use strict";

  const STORAGE_FAVOURITES = "omni_arcade_favourites_v1";
  const STORAGE_RECENT = "omni_arcade_recent_v1";
  const MAX_RECENT = 4;
  const CATEGORY_LABELS = {
    all: "Tous les styles",
    arcade: "Arcade",
    memory: "Mémoire",
    reflex: "Réflexes",
    strategy: "Stratégie",
    puzzle: "Puzzles",
    quiz: "Quiz"
  };
  const GAME_CATEGORIES = {
    simon: "memory",
    snake: "arcade",
    memory: "memory",
    reflex: "reflex",
    pong: "strategy",
    "2048": "puzzle",
    morpion: "strategy",
    space: "arcade",
    quiz: "quiz",
    word: "puzzle",
    maze: "puzzle",
    math: "puzzle",
    logic: "puzzle",
    slide: "puzzle",
    "memory-pro": "memory",
    "minesweeper": "puzzle"
  };

  function normalizeText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("fr")
      .trim();
  }

  function parseIdList(raw, allowedIds, limit) {
    let candidate = raw;
    if (typeof raw === "string") {
      try {
        candidate = JSON.parse(raw);
      } catch {
        candidate = [];
      }
    }
    if (!Array.isArray(candidate)) return [];
    const allowed = new Set(Array.isArray(allowedIds) ? allowedIds : []);
    const maximum = Number.isSafeInteger(limit) ? Math.max(0, limit) : 0;
    return [...new Set(candidate.filter(id => typeof id === "string" && allowed.has(id)))].slice(0, maximum);
  }

  function readList(key, allowedIds, limit) {
    try {
      return parseIdList(window.localStorage.getItem(key), allowedIds, limit);
    } catch (error) {
      storageWarnings.add(key);
      console.warn("OMNI Arcade : préférences locales indisponibles.", error);
      updateStatus();
      return [];
    }
  }

  function updateIdList(current, id, enabled, allowedIds, limit) {
    const allowed = Array.isArray(allowedIds) ? allowedIds : [];
    const normalized = parseIdList(current, allowed, limit);
    if (typeof id !== "string" || !allowed.includes(id)) return normalized;
    const next = enabled
      ? [id, ...normalized.filter(value => value !== id)]
      : normalized.filter(value => value !== id);
    return parseIdList(next, allowed, limit);
  }

  function prependRecentId(current, id, allowedIds, limit = MAX_RECENT) {
    return updateIdList(current, id, true, allowedIds, limit);
  }

  let cards = [];
  let favourites = [];
  let recent = [];
  let favouriteOnly = false;
  const storageWarnings = new Set();
  let originalOpenGame = null;
  let controls = null;

  function writeList(key, values) {
    try {
      window.localStorage.setItem(key, JSON.stringify(values));
      storageWarnings.delete(key);
      updateStatus();
      return true;
    } catch (error) {
      storageWarnings.add(key);
      console.warn("OMNI Arcade : impossible d'enregistrer cette préférence.", error);
      updateStatus();
      return false;
    }
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeField(labelText, control) {
    const label = element("label", "omni-arcade-filter-field");
    label.append(element("span", "", labelText), control);
    return label;
  }

  function updateStatus() {
    if (!controls) return;
    const visible = cards.filter(item => !item.card.hidden).length;
    const total = cards.length;
    const suffix = storageWarnings.size
      ? " Certaines préférences locales n'ont pas pu être lues ou enregistrées sur cet appareil."
      : "";
    controls.status.textContent = visible + " jeu" + (visible > 1 ? "x" : "") +
      " affiché" + (visible > 1 ? "s" : "") + " sur " + total + "." + suffix;
  }

  function renderRecent() {
    if (!controls) return;
    controls.recent.replaceChildren();
    const available = recent.map(id => cards.find(item => item.id === id)).filter(Boolean);
    controls.recent.hidden = available.length === 0;
    if (!available.length) return;

    controls.recent.append(element("span", "omni-arcade-recent-label", "JEUX RÉCENTS • RELANCER"));
    available.forEach(item => {
      const button = element("button", "omni-arcade-recent-button");
      button.type = "button";
      button.textContent = item.icon + " " + item.title;
      button.setAttribute("aria-label", "Relancer " + item.title);
      button.addEventListener("click", () => {
        if (typeof window.ouvrirMiniJeu === "function") window.ouvrirMiniJeu(item.id);
      });
      controls.recent.append(button);
    });
  }

  function recordRecent(id) {
    const next = prependRecentId(recent, id, cards.map(item => item.id), MAX_RECENT);
    if (writeList(STORAGE_RECENT, next)) recent = next;
    renderRecent();
  }

  function applyFilters() {
    if (!controls) return;
    const query = normalizeText(controls.search.value);
    const category = controls.category.value;
    cards.forEach(item => {
      const matchesQuery = !query || normalizeText(item.searchText).includes(query);
      const matchesCategory = category === "all" || item.category === category;
      const matchesFavourite = !favouriteOnly || favourites.includes(item.id);
      item.card.hidden = !(matchesQuery && matchesCategory && matchesFavourite);
    });
    updateStatus();
  }

  function renderFavouriteSettings() {
    if (!controls) return;
    controls.favouriteList.replaceChildren();
    cards.forEach(item => {
      const label = element("label", "omni-arcade-favourite-option");
      const checkbox = element("input");
      checkbox.type = "checkbox";
      checkbox.checked = favourites.includes(item.id);
      checkbox.value = item.id;
      checkbox.addEventListener("change", () => {
        const nextFavourites = updateIdList(
          favourites, item.id, checkbox.checked, cards.map(card => card.id), cards.length
        );
        if (writeList(STORAGE_FAVOURITES, nextFavourites)) {
          favourites = nextFavourites;
        } else {
          checkbox.checked = favourites.includes(item.id);
        }
        applyFilters();
      });
      label.append(checkbox, element("span", "", item.icon + " " + item.title));
      controls.favouriteList.append(label);
    });
  }

  function buildControls(grid) {
    const menu = document.getElementById("omni-arcade-menu");
    const heading = menu && menu.querySelector(".omni-arcade-menu-heading");
    if (!menu || !heading || menu.querySelector(".omni-arcade-discovery")) return false;

    const root = element("section", "omni-arcade-discovery");
    root.setAttribute("aria-label", "Rechercher et organiser les mini-jeux");
    const row = element("div", "omni-arcade-filter-row");

    const search = element("input", "omni-arcade-search");
    search.type = "search";
    search.id = "omni-arcade-search";
    search.placeholder = "Ex. mémoire, puzzle, Simon…";
    search.autocomplete = "off";
    search.maxLength = 60;
    search.setAttribute("aria-label", "Rechercher un mini-jeu");
    search.addEventListener("input", applyFilters);

    const category = element("select", "omni-arcade-category");
    category.id = "omni-arcade-category";
    Object.entries(CATEGORY_LABELS).forEach(([value, label]) => {
      const option = element("option", "", label);
      option.value = value;
      category.append(option);
    });
    category.addEventListener("change", applyFilters);

    const reset = element("button", "omni-arcade-reset", "Effacer les filtres");
    reset.type = "button";
    reset.addEventListener("click", () => {
      search.value = "";
      category.value = "all";
      favouriteOnly = false;
      controls.favouriteOnly.checked = false;
      applyFilters();
      search.focus();
    });

    row.append(makeField("RECHERCHER", search), makeField("CATÉGORIE", category), reset);

    const extras = element("div", "omni-arcade-discovery-extras");
    const favouriteLabel = element("label", "omni-arcade-favourite-filter");
    const favouriteOnlyInput = element("input");
    favouriteOnlyInput.type = "checkbox";
    favouriteOnlyInput.addEventListener("change", () => {
      favouriteOnly = favouriteOnlyInput.checked;
      applyFilters();
    });
    favouriteLabel.append(favouriteOnlyInput, element("span", "", "Afficher seulement mes favoris"));

    const details = element("details", "omni-arcade-favourite-manager");
    const summary = element("summary", "", "⭐ Gérer mes favoris");
    const favouriteList = element("div", "omni-arcade-favourite-list");
    details.append(summary, favouriteList);
    extras.append(favouriteLabel, details);

    const status = element("p", "omni-arcade-discovery-status", "");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");

    const recentPanel = element("div", "omni-arcade-recent-games");
    recentPanel.setAttribute("aria-label", "Jeux récemment lancés");

    root.append(row, extras, status, recentPanel);
    heading.insertAdjacentElement("afterend", root);

    controls = {
      root,
      search,
      category,
      reset,
      favouriteOnly: favouriteOnlyInput,
      favouriteList,
      status,
      recent: recentPanel
    };
    return true;
  }

  function init() {
    const grid = document.querySelector("#omni-arcade-menu .omni-game-grid");
    if (!grid) return;

    const allowedIds = Object.keys(GAME_CATEGORIES);
    cards = [...grid.querySelectorAll(".omni-game-card")].map(card => {
      const match = String(card.getAttribute("onclick") || "").match(/ouvrirMiniJeu\(['"]([a-z0-9-]+)['"]\)/i);
      if (!match) return null;
      const id = match[1].toLowerCase();
      if (!allowedIds.includes(id)) return null;
      const iconNode = card.querySelector(".omni-game-icon");
      const titleNode = card.querySelector("strong");
      const icon = iconNode ? iconNode.textContent.trim() : "🎮";
      const title = titleNode ? titleNode.textContent.trim() : id;
      const searchText = card.textContent;
      card.dataset.omniGameId = id;
      card.dataset.omniCategory = GAME_CATEGORIES[id];
      return { id, card, icon, title, searchText, category: GAME_CATEGORIES[id] };
    }).filter(Boolean);

    if (!cards.length || !buildControls(grid)) return;
    const ids = cards.map(item => item.id);
    favourites = readList(STORAGE_FAVOURITES, ids, ids.length);
    recent = readList(STORAGE_RECENT, ids, MAX_RECENT);
    renderFavouriteSettings();
    renderRecent();
    applyFilters();

    originalOpenGame = window.ouvrirMiniJeu;
    if (typeof originalOpenGame === "function") {
      window.ouvrirMiniJeu = function (id) {
        const normalized = String(id || "").toLowerCase();
        const valid = ids.includes(normalized);
        const result = originalOpenGame.apply(this, arguments);
        if (valid) {
          recordRecent(normalized);
          if (typeof window.CustomEvent === "function") {
            document.dispatchEvent(new window.CustomEvent("omni:arcade-game-opened", { detail: { gameId: normalized } }));
          }
        }
        return result;
      };
    }
  }

  window.OMNI_ARCADE_DISCOVERY = Object.freeze({
    version: 2,
    categories: Object.freeze({ ...CATEGORY_LABELS }),
    normalizeIds: parseIdList,
    updateIdList,
    prependRecentId,
    readList,
    writeList,
    hasStorageWarning: () => storageWarnings.size > 0,
    getStorageWarnings: () => [...storageWarnings]
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
