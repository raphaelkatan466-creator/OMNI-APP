/* OMNI-APP — vitrine privée composée uniquement de niveaux et trophées déjà acquis. */
(() => {
  "use strict";

  const TROPHIES_KEY = "omni_achievements_unlocked_v1";
  const SHOWCASE_KEY = "omni_profile_showcase_v1";
  const TITLE_KEY = "omni_profile_selected_title_v1";
  const FAVOURITES_KEY = "omni_arcade_favourites_v1";
  const MAX_BADGES = 3;
  const MAX_FAVOURITES = 4;
  const GAME_DETAILS = Object.freeze({
    simon: { title: "Simon Says", icon: "🧠" },
    snake: { title: "Snake Cyber", icon: "🐍" },
    memory: { title: "Memory Matrix", icon: "🧩" },
    reflex: { title: "Réflexe Néon", icon: "⚡" },
    pong: { title: "Pong Neon", icon: "🏓" },
    "2048": { title: "2048 Cyber", icon: "🔢" },
    morpion: { title: "Morpion Cyber", icon: "⭕" },
    space: { title: "Space Dodger", icon: "🚀" },
    quiz: { title: "Quiz Cyber", icon: "💡" },
    word: { title: "Mot Mystère", icon: "🔤" },
    maze: { title: "Labyrinthe Cyber", icon: "🧭" },
    math: { title: "Calcul Mental", icon: "🧮" },
    logic: { title: "Puzzle Logique", icon: "💡" },
    slide: { title: "Puzzle Glissant", icon: "🔢" },
    "memory-pro": { title: "Memory Galaxy", icon: "🌌" },
    "minesweeper": { title: "Démineur Cyber", icon: "🧭" }
  });

  function parseArray(raw) {
    let candidate = raw;
    if (typeof candidate === "string") {
      try { candidate = JSON.parse(candidate); } catch { return []; }
    }
    return Array.isArray(candidate) ? candidate : [];
  }

  function normalizeShowcaseIds(raw, unlockedIds) {
    const allowed = new Set(Array.isArray(unlockedIds)
      ? unlockedIds.filter(id => typeof id === "string" && id.trim())
      : []);
    return [...new Set(parseArray(raw).filter(id =>
      typeof id === "string" && allowed.has(id)
    ))].slice(0, MAX_BADGES);
  }

  function normalizeFavouriteIds(raw, allowedIds = Object.keys(GAME_DETAILS)) {
    const allowed = new Set(Array.isArray(allowedIds)
      ? allowedIds.filter(id => typeof id === "string" && Object.prototype.hasOwnProperty.call(GAME_DETAILS, id))
      : Object.keys(GAME_DETAILS));
    return [...new Set(parseArray(raw).filter(id =>
      typeof id === "string" && allowed.has(id)
    ))].slice(0, MAX_FAVOURITES);
  }

  function normalizeTitleLevel(raw, maxLevel) {
    const parsedMax = Number(maxLevel);
    const maximum = Number.isSafeInteger(parsedMax)
      ? Math.min(12, Math.max(1, parsedMax))
      : 1;
    if (raw === null || raw === undefined || raw === "") return maximum;
    const parsed = Number(raw);
    if (!Number.isSafeInteger(parsed)) return maximum;
    return Math.min(maximum, Math.max(1, parsed));
  }

  function safeRead(key) {
    try { return window.localStorage.getItem(key); }
    catch (error) {
      console.warn("OMNI Vitrine : lecture locale indisponible.", error);
      return null;
    }
  }

  function safeWrite(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (error) {
      console.warn("OMNI Vitrine : enregistrement local impossible.", error);
      return false;
    }
  }

  function makeElement(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = String(content);
    return node;
  }

  function getModel() {
    const levelsApi = window.OMNI_PROFILE_LEVELS_API;
    const achievementsApi = window.OMNI_ACHIEVEMENTS_API;
    const snapshot = levelsApi && typeof levelsApi.getCurrentSnapshot === "function"
      ? levelsApi.getCurrentSnapshot()
      : levelsApi && typeof levelsApi.calculateLevel === "function"
        ? levelsApi.calculateLevel(0, 0)
        : { level: 1, name: "Étincelle", icon: "✨", xp: 0, trophies: 0, badges: 0 };

    const records = achievementsApi && typeof achievementsApi.normalizeUnlockedRecords === "function"
      ? achievementsApi.normalizeUnlockedRecords(safeRead(TROPHIES_KEY))
      : [];
    const definitionMap = new Map(
      achievementsApi && Array.isArray(achievementsApi.definitions)
        ? achievementsApi.definitions.map(item => [item.id, item])
        : []
    );
    const unlocked = records
      .map(record => definitionMap.get(record.id))
      .filter(item => item && typeof item.id === "string");

    const levels = levelsApi && Array.isArray(levelsApi.levels)
      ? levelsApi.levels.filter(item => item && Number.isSafeInteger(item.level) && item.level <= snapshot.level)
      : [{ level: 1, name: "Étincelle", icon: "✨", threshold: 0 }];

    const selectedTitleLevel = normalizeTitleLevel(safeRead(TITLE_KEY), snapshot.level);
    const selectedTitle = levels.find(item => item.level === selectedTitleLevel) || levels[levels.length - 1];
    const unlockedIds = unlocked.map(item => item.id);
    const selectedBadges = normalizeShowcaseIds(safeRead(SHOWCASE_KEY), unlockedIds);

    return {
      snapshot,
      levels,
      selectedTitle,
      unlocked,
      selectedBadges
    };
  }

  function formatCount(value) {
    const number = Number(value);
    return new Intl.NumberFormat("fr-FR").format(Number.isFinite(number) && number >= 0 ? number : 0);
  }

  function initialize() {
    const root = document.getElementById("omni-profile-showcase");
    if (!root || root.dataset.omniShowcaseReady === "true") return;
    root.dataset.omniShowcaseReady = "true";

    const levelNode = root.querySelector("[data-omni-showcase-level]");
    const xpNode = root.querySelector("[data-omni-showcase-xp]");
    const trophiesNode = root.querySelector("[data-omni-showcase-trophies]");
    const badgesNode = root.querySelector("[data-omni-showcase-badges]");
    const titleSelect = document.getElementById("omni-profile-showcase-title-select");
    const titleName = document.getElementById("omni-profile-showcase-title-name");
    const badgeSelect = document.getElementById("omni-profile-showcase-badge-select");
    const badgeAdd = document.getElementById("omni-profile-showcase-badge-add");
    const badgeHost = document.getElementById("omni-profile-showcase-badges");
    const favouriteHost = document.getElementById("omni-profile-showcase-favourites");
    const openArcadeButton = document.getElementById("omni-profile-favourites-open-arcade");
    const status = document.getElementById("omni-profile-showcase-status");

    function announce(message) {
      if (status) status.textContent = message;
    }

    function renderFavouriteGames() {
      if (!favouriteHost) return;
      favouriteHost.replaceChildren();
      const favouriteIds = normalizeFavouriteIds(safeRead(FAVOURITES_KEY));
      if (!favouriteIds.length) {
        favouriteHost.append(makeElement(
          "p",
          "omni-profile-favourites-empty",
          "Aucun favori pour le moment. Ajoute des mini-jeux depuis « Gérer mes favoris » dans l’Arcade."
        ));
        return;
      }

      favouriteIds.forEach((id, index) => {
        const details = GAME_DETAILS[id];
        if (!details) return;
        const card = makeElement("button", "omni-profile-favourite-game", "");
        card.type = "button";
        card.setAttribute("aria-label", "Lancer " + details.title);
        card.style.setProperty("--omni-profile-game-delay", (index * 75) + "ms");
        const icon = makeElement("span", "omni-profile-favourite-game-icon", details.icon);
        icon.setAttribute("aria-hidden", "true");
        const copy = makeElement("span", "omni-profile-favourite-game-copy");
        copy.append(
          makeElement("strong", "", details.title),
          makeElement("small", "", "Cliquer pour jouer")
        );
        card.append(icon, copy);
        card.addEventListener("click", () => {
          if (typeof window.ouvrirPageOMNI === "function") {
            window.ouvrirPageOMNI("arcade", "game-" + id);
            return;
          }
          if (typeof window.switchTab === "function") window.switchTab("arcade");
          if (typeof window.ouvrirMiniJeu === "function") window.ouvrirMiniJeu(id);
        });
        favouriteHost.append(card);
      });
    }

    function openArcade() {
      if (typeof window.ouvrirPageOMNI === "function") {
        window.ouvrirPageOMNI("arcade");
        return;
      }
      if (typeof window.switchTab === "function") window.switchTab("arcade");
    }

    function render() {
      const model = getModel();
      renderFavouriteGames();
      const { snapshot, levels, selectedTitle, unlocked, selectedBadges } = model;

      if (levelNode) levelNode.textContent = String(snapshot.level);
      if (xpNode) xpNode.textContent = formatCount(snapshot.xp) + " XP";
      if (trophiesNode) trophiesNode.textContent = formatCount(snapshot.trophies);
      if (badgesNode) badgesNode.textContent = formatCount(snapshot.badges);

      if (titleSelect) {
        titleSelect.replaceChildren();
        levels.forEach(item => {
          const option = makeElement("option", "", item.icon + " " + item.name);
          option.value = String(item.level);
          titleSelect.append(option);
        });
        titleSelect.value = String(selectedTitle.level);
        titleSelect.disabled = levels.length <= 1;
      }
      if (titleName) {
        titleName.textContent = selectedTitle.icon + " " + selectedTitle.name;
      }

      if (badgeSelect) {
        badgeSelect.replaceChildren();
        const chosen = new Set(selectedBadges);
        const remaining = unlocked.filter(item => !chosen.has(item.id));
        const placeholder = makeElement("option", "", remaining.length
          ? "Choisir un trophée débloqué…"
          : unlocked.length
            ? "Tous tes trophées débloqués sont déjà affichés"
            : "Débloque d’abord un trophée dans Progression");
        placeholder.value = "";
        badgeSelect.append(placeholder);
        remaining.forEach(item => {
          const option = makeElement("option", "", item.icon + " " + item.title);
          option.value = item.id;
          badgeSelect.append(option);
        });
        badgeSelect.disabled = remaining.length === 0 || selectedBadges.length >= MAX_BADGES;
      }
      if (badgeAdd) {
        badgeAdd.disabled = !badgeSelect || !badgeSelect.value ||
          selectedBadges.length >= MAX_BADGES;
      }

      if (badgeHost) {
        badgeHost.replaceChildren();
        if (!selectedBadges.length) {
          badgeHost.append(makeElement("p", "omni-profile-showcase-empty",
            "Ta vitrine est vide. Les trophées apparaîtront ici après leur déblocage réel."));
        } else {
          selectedBadges.forEach(id => {
            const item = unlocked.find(definition => definition.id === id);
            if (!item) return;
            const card = makeElement("article", "omni-profile-showcase-badge");
            const icon = makeElement("span", "omni-profile-showcase-badge-icon", item.icon);
            icon.setAttribute("aria-hidden", "true");
            const copy = makeElement("div", "omni-profile-showcase-badge-copy");
            copy.append(
              makeElement("strong", "", item.title),
              makeElement("small", "", item.category)
            );
            const remove = makeElement("button", "omni-profile-showcase-badge-remove", "Retirer");
            remove.type = "button";
            remove.setAttribute("aria-label", "Retirer " + item.title + " de ma vitrine");
            remove.addEventListener("click", () => {
              const next = getModel().selectedBadges.filter(value => value !== id);
              if (!safeWrite(SHOWCASE_KEY, JSON.stringify(next))) {
                announce("Le navigateur n’a pas pu mémoriser ce retrait.");
                return;
              }
              render();
              announce(item.title + " retiré de ta vitrine privée.");
            });
            card.append(icon, copy, remove);
            badgeHost.append(card);
          });
        }
      }
    }

    openArcadeButton && openArcadeButton.addEventListener("click", openArcade);

    titleSelect && titleSelect.addEventListener("change", () => {
      const model = getModel();
      const level = normalizeTitleLevel(titleSelect.value, model.snapshot.level);
      const title = model.levels.find(item => item.level === level);
      if (!title) {
        render();
        announce("Ce titre n’est pas encore disponible.");
        return;
      }
      if (!safeWrite(TITLE_KEY, String(level))) {
        render();
        announce("Le navigateur n’a pas pu enregistrer ce choix ; le titre précédent est conservé.");
        return;
      }
      render();
      announce("Titre " + title.name + " enregistré uniquement sur cet appareil.");
    });

    badgeSelect && badgeSelect.addEventListener("change", () => {
      if (badgeAdd) badgeAdd.disabled = !badgeSelect.value ||
        getModel().selectedBadges.length >= MAX_BADGES;
    });

    badgeAdd && badgeAdd.addEventListener("click", () => {
      const model = getModel();
      const id = badgeSelect && badgeSelect.value;
      const item = model.unlocked.find(definition => definition.id === id);
      if (!item) {
        announce("Choisis un trophée que tu as déjà débloqué.");
        return;
      }
      if (model.selectedBadges.length >= MAX_BADGES) {
        announce("Ta vitrine peut afficher trois trophées maximum.");
        return;
      }
      const next = [...model.selectedBadges, item.id];
      if (!safeWrite(SHOWCASE_KEY, JSON.stringify(next))) {
        announce("Le navigateur n’a pas pu mémoriser ce trophée.");
        return;
      }
      render();
      announce(item.title + " ajouté à ta vitrine privée.");
    });

    document.addEventListener("omni:achievement-unlocked", () => {
      Promise.resolve().then(render);
    });
    document.addEventListener("omni:mission-badge-unlocked", () => {
      Promise.resolve().then(render);
    });
    window.addEventListener("storage", event => {
      if ([TROPHIES_KEY, SHOWCASE_KEY, TITLE_KEY, FAVOURITES_KEY, "omni_periodic_missions_v1"].includes(event.key)) render();
    });

    render();
  }

  window.OMNI_PROFILE_SHOWCASE_API = Object.freeze({
    version: 2,
    maxBadges: MAX_BADGES,
    maxFavourites: MAX_FAVOURITES,
    normalizeShowcaseIds,
    normalizeFavouriteIds,
    normalizeTitleLevel
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
