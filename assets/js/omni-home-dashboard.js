/* OMNI-APP — tableau de bord personnel, alimenté par les données locales existantes. */
(function () {
  "use strict";
  const STORAGE_RECENT = "omni_arcade_recent_v1";
  const STORAGE_FAVOURITES = "omni_arcade_favourites_v1";
  const STORAGE_TROPHIES = "omni_achievements_unlocked_v1";
  const STORAGE_PAGE_HISTORY = "omni_navigation_history_v1";
  const STORAGE_HOME_SHORTCUTS = "omni_home_shortcuts_v1";
  const PAGE_DETAILS = Object.freeze({
    clicker: { label: "Pizza Clicker", icon: "🍕" },
    profile: { label: "Mon profil", icon: "👤" },
    progression: { label: "Progression", icon: "🏆" },
    cards: { label: "Cartes rares", icon: "🎴" },
    arcade: { label: "Arcade", icon: "🕹️" },
    pets: { label: "Cyber-Bot", icon: "🤖" },
    sandbox: { label: "Créatif & Chill", icon: "🎨" },
    community: { label: "Communauté", icon: "🌐" },
    dilemme: { label: "Dilemmes", icon: "⚖️" },
    capsule: { label: "Capsule", icon: "⏳" },
    secrets: { label: "Carnet personnel", icon: "📓" },
    vent: { label: "Anti-Stress", icon: "🔥" },
    shop: { label: "Boutique", icon: "🛍️" },
    codex: { label: "Codex OMNI", icon: "📖" },
    wheel: { label: "Roue OMNI", icon: "🎡" },
    points: { label: "Points OMNI", icon: "⭐" },
    universe: { label: "Univers OMNI", icon: "🌌" },
    notifications: { label: "Notifications", icon: "🔔" }
  });
  const MAX_PAGE_HISTORY = 6;
  const MAX_HOME_SHORTCUTS = 9;
  const DEFAULT_HOME_SHORTCUTS = Object.freeze(["arcade","clicker","progression","profile","cards","codex","points","universe","notifications"]);

  function normalizeIds(raw, allowedIds, limit) {
    let candidate = raw;
    if (typeof candidate === "string") {
      try { candidate = JSON.parse(candidate); } catch { candidate = []; }
    }
    if (!Array.isArray(candidate)) return [];
    const allowed = new Set(Array.isArray(allowedIds) ? allowedIds : []);
    const maximum = Number.isFinite(Number(limit)) ? Math.max(0, Math.floor(Number(limit))) : 0;
    return [...new Set(candidate.filter(id => typeof id === "string" && allowed.has(id)))].slice(0, maximum);
  }
  function normalizePageHistory(raw, allowedTabs = Object.keys(PAGE_DETAILS)) {
    let candidate = raw;
    if (typeof candidate === "string") {
      try { candidate = JSON.parse(candidate); } catch { candidate = []; }
    }
    if (!Array.isArray(candidate)) return [];
    const allowed = new Set(Array.isArray(allowedTabs) ? allowedTabs : []);
    return [...new Set(candidate.filter(tab => typeof tab === "string" && allowed.has(tab) && tab !== "home"))]
      .slice(0, MAX_PAGE_HISTORY);
  }
  function normalizeHomeShortcuts(raw, allowedTabs = Object.keys(PAGE_DETAILS)) {
    let candidate = raw;
    if (typeof candidate === "string") {
      try { candidate = JSON.parse(candidate); } catch { candidate = []; }
    }
    if (!Array.isArray(candidate)) return [];
    const allowed = new Set(Array.isArray(allowedTabs) ? allowedTabs : []);
    return [...new Set(candidate.filter(tab =>
      typeof tab === "string" && allowed.has(tab) && tab !== "home"
    ))].slice(0, MAX_HOME_SHORTCUTS);
  }
  function readHomeShortcuts() {
    const raw = safeGet(STORAGE_HOME_SHORTCUTS);
    return raw === null ? [...DEFAULT_HOME_SHORTCUTS] : normalizeHomeShortcuts(raw);
  }
  function saveHomeShortcuts(shortcuts) {
    try {
      window.localStorage.setItem(STORAGE_HOME_SHORTCUTS, JSON.stringify(normalizeHomeShortcuts(shortcuts)));
      return true;
    } catch (error) {
      console.warn("OMNI Raccourcis : enregistrement local impossible.", error);
      return false;
    }
  }
  function recordPage(tab) {
    if (!Object.prototype.hasOwnProperty.call(PAGE_DETAILS, tab)) return;
    const current = normalizePageHistory(safeGet(STORAGE_PAGE_HISTORY));
    const next = [tab, ...current.filter(value => value !== tab)].slice(0, MAX_PAGE_HISTORY);
    try {
      window.localStorage.setItem(STORAGE_PAGE_HISTORY, JSON.stringify(next));
    } catch (error) {
      console.warn("OMNI Historique : impossible d'enregistrer cette préférence.", error);
    }
  }
  function normalizeTrophyCount(raw) {
    let candidate = raw;
    if (typeof candidate === "string") {
      try { candidate = JSON.parse(candidate); } catch { candidate = []; }
    }
    if (!Array.isArray(candidate)) return 0;
    return new Set(candidate.filter(item => item && typeof item.id === "string").map(item => item.id)).size;
  }
  function safeCounter(value) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : 0;
  }
  function pickRandomGame(rawIds, random = Math.random) {
    const ids = [...new Set((Array.isArray(rawIds) ? rawIds : []).filter(id =>
      typeof id === "string" && /^[a-z0-9-]{1,48}$/.test(id)
    ))];
    if (!ids.length) return null;
    const rawRoll = typeof random === "function" ? Number(random()) : 0;
    const roll = Number.isFinite(rawRoll) ? Math.min(Math.max(rawRoll, 0), 1 - Number.EPSILON) : 0;
    return ids[Math.floor(roll * ids.length)];
  }
  function createSnapshot(state, recentRaw, favouritesRaw, trophiesRaw, allowedIds, totalTrophies) {
    const safeState = state && typeof state === "object" && !Array.isArray(state) ? state : {};
    const contracts = safeState.dailyContracts && typeof safeState.dailyContracts === "object" ? safeState.dailyContracts : {};
    const nickname = typeof safeState.username === "string" ? safeState.username.trim().slice(0, 24) : "";
    return {
      username: nickname || "Joueur OMNI",
      points: safeCounter(safeState.omniPoints),
      pizzas: safeCounter(safeState.pizzas),
      recentGames: normalizeIds(recentRaw, allowedIds, 4),
      favouriteGames: normalizeIds(favouritesRaw, allowedIds, 4),
      trophies: normalizeTrophyCount(trophiesRaw),
      totalTrophies: safeCounter(totalTrophies),
      claimedContracts: Array.isArray(contracts.claimed) ? contracts.claimed.length : 0
    };
  }
  function safeGet(key) {
    try { return window.localStorage.getItem(key); }
    catch (error) {
      console.warn("OMNI Tableau de bord : stockage local indisponible.", error);
      return null;
    }
  }
  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = String(content);
    return node;
  }
  function makeButton(label, className, action) {
    const button = element("button", className || "omni-home-dashboard-button", label);
    button.type = "button";
    button.addEventListener("click", action);
    return button;
  }
  function openTab(tab) {
    if (typeof window.switchTab === "function") window.switchTab(tab);
  }
  function availableGames() {
    return [...document.querySelectorAll("#omni-arcade-menu .omni-game-grid .omni-game-card")]
      .filter(card => !card.disabled && card.dataset.omniGameId)
      .map(card => card.dataset.omniGameId);
  }
  function gameDetails(id) {
    const card = [...document.querySelectorAll("#omni-arcade-menu .omni-game-card")]
      .find(item => item.dataset.omniGameId === id);
    if (!card) return { id, title: id, icon: "🎮" };
    const title = card.querySelector("strong");
    const icon = card.querySelector(".omni-game-icon");
    return { id, title: title ? title.textContent.trim() : id, icon: icon ? icon.textContent.trim() : "🎮" };
  }
  function openGame(id) {
    if (typeof window.ouvrirPageOMNI === "function") {
      window.ouvrirPageOMNI("arcade", "game-" + id);
      return;
    }
    openTab("arcade");
    if (typeof window.ouvrirMiniJeu === "function") window.ouvrirMiniJeu(id);
  }
  function render() {
    const root = document.getElementById("omni-home-dashboard");
    if (!root) return;
    const allowed = availableGames();
    const achievementsApi = window.OMNI_ACHIEVEMENTS_API;
    const total = achievementsApi && Array.isArray(achievementsApi.definitions) ? achievementsApi.definitions.length : 0;
    const snapshot = createSnapshot(
      window.OMNI_STATE, safeGet(STORAGE_RECENT), safeGet(STORAGE_FAVOURITES),
      safeGet(STORAGE_TROPHIES), allowed, total
    );
    const welcome = root.querySelector("[data-omni-dashboard-name]");
    if (welcome) welcome.textContent = "Bienvenue, " + snapshot.username;
    const points = root.querySelector("[data-omni-dashboard-points]");
    if (points) points.textContent = new Intl.NumberFormat("fr-FR").format(snapshot.points);
    const pizzas = root.querySelector("[data-omni-dashboard-pizzas]");
    if (pizzas) pizzas.textContent = new Intl.NumberFormat("fr-FR").format(snapshot.pizzas);
    const trophyCount = root.querySelector("[data-omni-dashboard-trophies]");
    if (trophyCount) trophyCount.textContent = snapshot.trophies + (snapshot.totalTrophies ? " / " + snapshot.totalTrophies : "");
    const contractCount = root.querySelector("[data-omni-dashboard-contracts]");
    if (contractCount) contractCount.textContent = String(snapshot.claimedContracts);
    const lastGame = root.querySelector("[data-omni-dashboard-last-game]");
    if (lastGame) {
      lastGame.replaceChildren();
      if (snapshot.recentGames.length) {
        const first = gameDetails(snapshot.recentGames[0]);
        const relaunch = makeButton("↻ Relancer " + first.icon + " " + first.title, "omni-home-dashboard-primary", () => openGame(first.id));
        relaunch.setAttribute("aria-label", "Relancer le dernier jeu : " + first.title);
        lastGame.append(relaunch);
      } else {
        const note = element("p", "omni-home-dashboard-empty", "Tu n’as pas encore lancé de mini-jeu. Tes jeux récents apparaîtront ici.");
        lastGame.append(note, makeButton("Découvrir les jeux", "omni-home-dashboard-primary", () => openTab("arcade")));
      }
    }
    const recent = root.querySelector("[data-omni-dashboard-recent]");
    if (recent) {
      recent.replaceChildren();
      snapshot.recentGames.slice(1).forEach(id => {
        const info = gameDetails(id);
        recent.append(makeButton(info.icon + " " + info.title, "omni-home-dashboard-chip", () => openGame(id)));
      });
      recent.hidden = recent.childElementCount === 0;
    }
    const favourites = root.querySelector("[data-omni-dashboard-favourites]");
    if (favourites) {
      favourites.replaceChildren();
      snapshot.favouriteGames.forEach(id => {
        const info = gameDetails(id);
        favourites.append(makeButton(info.icon + " " + info.title, "omni-home-dashboard-chip", () => openGame(id)));
      });
      if (!snapshot.favouriteGames.length) favourites.append(element("p", "omni-home-dashboard-empty", "Tes jeux favoris apparaîtront ici. Ajoute-les depuis l’Arcade."));
    }

    const shortcutsHost = root.querySelector("[data-omni-dashboard-shortcuts]");
    const shortcutSelect = root.querySelector("[data-omni-dashboard-shortcut-select]");
    const addShortcutButton = root.querySelector("[data-omni-dashboard-shortcut-add]");
    const shortcutStatus = root.querySelector("[data-omni-dashboard-shortcut-status]");
    const customShortcuts = readHomeShortcuts();
    if (shortcutsHost) {
      shortcutsHost.replaceChildren();
      if (!customShortcuts.length) {
        shortcutsHost.append(element("p", "omni-home-dashboard-empty", "Aucun raccourci pour le moment. Ajoute les rubriques que tu utilises le plus."));
      } else {
        customShortcuts.forEach(tab => {
          const info = PAGE_DETAILS[tab];
          if (!info) return;
          const item = element("div", "omni-home-dashboard-shortcut-item");
          const launch = makeButton(info.icon + " " + info.label, "omni-home-dashboard-shortcut", () => openTab(tab));
          const remove = makeButton("Retirer", "omni-home-dashboard-shortcut-remove", () => {
            const next = readHomeShortcuts().filter(value => value !== tab);
            if (!saveHomeShortcuts(next)) {
              if (shortcutStatus) shortcutStatus.textContent = "Stockage local indisponible : ton raccourci n’a pas été retiré.";
              return;
            }
            render();
            if (shortcutStatus) shortcutStatus.textContent = info.label + " retiré de tes raccourcis.";
          });
          remove.setAttribute("aria-label", "Retirer " + info.label + " des raccourcis");
          item.append(launch, remove);
          shortcutsHost.append(item);
        });
      }
    }
    if (shortcutSelect) {
      const current = new Set(customShortcuts);
      [...shortcutSelect.options].forEach(option => {
        if (option.value) option.disabled = current.has(option.value);
      });
      if (shortcutSelect.value && current.has(shortcutSelect.value)) shortcutSelect.value = "";
    }
    if (addShortcutButton) {
      addShortcutButton.disabled = customShortcuts.length >= MAX_HOME_SHORTCUTS || !shortcutSelect || !shortcutSelect.value;
      addShortcutButton.textContent = customShortcuts.length >= MAX_HOME_SHORTCUTS ? "Limite atteinte" : "＋ Ajouter";
    }

    const pages = root.querySelector("[data-omni-dashboard-pages]");
    if (pages) {
      pages.replaceChildren();
      const recentPages = normalizePageHistory(safeGet(STORAGE_PAGE_HISTORY));
      if (!recentPages.length) {
        pages.append(element("p", "omni-home-dashboard-empty", "Les rubriques que tu visites apparaîtront ici."));
      } else {
        recentPages.forEach(tab => {
          const info = PAGE_DETAILS[tab];
          pages.append(makeButton(info.icon + " " + info.label, "omni-home-dashboard-chip", () => openTab(tab)));
        });
      }
      const clearHistory = root.querySelector("[data-omni-dashboard-pages-clear]");
      if (clearHistory) clearHistory.disabled = recentPages.length === 0;
    }
  }
  function buildUI() {
    const home = document.getElementById("page-home");
    const hero = home && home.querySelector(".omni-hero");
    if (!home || !hero || document.getElementById("omni-home-dashboard")) return;
    const root = element("section", "omni-home-dashboard");
    root.id = "omni-home-dashboard";
    root.setAttribute("aria-labelledby", "omni-home-dashboard-title");
    const heading = element("div", "omni-home-dashboard-heading");
    const copy = element("div", "omni-home-dashboard-copy");
    copy.append(element("span", "omni-eyebrow", "OMNI NETWORK • TON ESPACE"));
    const title = element("h2", "", "Ton tableau de bord");
    title.id = "omni-home-dashboard-title";
    copy.append(title, element("p", "", "Retrouve tes parties, tes raccourcis et ta progression."));
    const welcome = element("strong", "omni-home-dashboard-welcome", "Bienvenue, Joueur OMNI");
    welcome.dataset.omniDashboardName = "";
    copy.append(welcome);
    const balance = element("div", "omni-home-dashboard-balance");
    balance.append(element("span", "", "TON SOLDE"));
    const points = element("strong", "omni-home-dashboard-points", "0");
    points.dataset.omniDashboardPoints = "";
    balance.append(points, element("small", "", "⭐ Points OMNI"));
    heading.append(copy, balance);

    const grid = element("div", "omni-home-dashboard-grid");
    const resumeCard = element("article", "omni-home-dashboard-card omni-home-dashboard-resume");
    resumeCard.append(element("span", "omni-home-dashboard-card-label", "DERNIER JEU LANCÉ"), element("h3", "", "Relancer mon dernier jeu"));
    const lastGame = element("div", "omni-home-dashboard-last-game");
    lastGame.dataset.omniDashboardLastGame = "";
    resumeCard.append(lastGame);
    resumeCard.append(element(
      "p",
      "omni-home-dashboard-hint",
      "Cette commande rouvre le dernier mini-jeu lancé ; elle ne restaure pas une partie en cours."
    ));
    const recent = element("div", "omni-home-dashboard-chips");
    recent.dataset.omniDashboardRecent = "";
    recent.setAttribute("aria-label", "Jeux récemment joués");
    resumeCard.append(recent);

    const surpriseCard = element("article", "omni-home-dashboard-card omni-home-dashboard-surprise");
    surpriseCard.append(
      element("span", "omni-home-dashboard-card-label", "DÉCOUVERTE"),
      element("h3", "", "Surprise OMNI")
    );
    const surpriseStatus = element("p", "omni-home-dashboard-surprise-status", "Laisse OMNI choisir un mini-jeu parmi ceux de l’Arcade.");
    surpriseStatus.setAttribute("role", "status");
    surpriseStatus.setAttribute("aria-live", "polite");
    const surpriseButton = makeButton("🎲 Surprends-moi", "omni-home-dashboard-surprise-button", () => {
      const gameId = pickRandomGame(availableGames());
      if (!gameId) {
        surpriseStatus.textContent = "Aucun mini-jeu n’est disponible pour le moment. Essaie de parcourir l’Arcade.";
        return;
      }
      const info = gameDetails(gameId);
      surpriseStatus.textContent = "Jeu choisi : " + info.title + ". Bonne partie !";
      openGame(gameId);
    });
    surpriseButton.setAttribute("aria-label", "Lancer un mini-jeu choisi au hasard dans l’Arcade");
    surpriseCard.append(
      surpriseButton,
      surpriseStatus,
      element("p", "omni-home-dashboard-hint", "Le choix est fait parmi les jeux disponibles. Aucun bonus automatique n’est ajouté au lancement.")
    );

    const shortcutCard = element("article", "omni-home-dashboard-card");
    shortcutCard.append(element("span", "omni-home-dashboard-card-label", "ACCÈS RAPIDE"), element("h3", "", "Mes raccourcis personnalisés"));
    const shortcuts = element("div", "omni-home-dashboard-shortcuts");
    shortcuts.dataset.omniDashboardShortcuts = "";
    shortcuts.setAttribute("aria-label", "Mes rubriques personnalisées");
    const shortcutControls = element("div", "omni-home-dashboard-shortcut-controls");
    const shortcutLabel = element("label", "", "Ajouter une rubrique");
    shortcutLabel.setAttribute("for", "omni-home-dashboard-shortcut-select");
    const shortcutSelect = element("select", "omni-home-dashboard-shortcut-select");
    shortcutSelect.id = "omni-home-dashboard-shortcut-select";
    shortcutSelect.dataset.omniDashboardShortcutSelect = "";
    const chooseOption = element("option", "", "Choisir une rubrique…");
    chooseOption.value = "";
    shortcutSelect.append(chooseOption);
    Object.entries(PAGE_DETAILS).forEach(([tab, info]) => {
      const option = element("option", "", info.icon + " " + info.label);
      option.value = tab;
      shortcutSelect.append(option);
    });
    shortcutSelect.addEventListener("change", render);
    const addShortcut = makeButton("＋ Ajouter", "omni-home-dashboard-shortcut-add", () => {
      const tab = shortcutSelect.value;
      const current = readHomeShortcuts();
      const status = root.querySelector("[data-omni-dashboard-shortcut-status]");
      if (!tab || !Object.prototype.hasOwnProperty.call(PAGE_DETAILS, tab)) return;
      if (current.includes(tab)) {
        if (status) status.textContent = "Cette rubrique est déjà dans tes raccourcis.";
        return;
      }
      if (current.length >= MAX_HOME_SHORTCUTS) {
        if (status) status.textContent = "Tu as atteint la limite de " + MAX_HOME_SHORTCUTS + " raccourcis.";
        return;
      }
      if (!saveHomeShortcuts([...current, tab])) {
        if (status) status.textContent = "Stockage local indisponible : le raccourci n’a pas été ajouté.";
        return;
      }
      shortcutSelect.value = "";
      render();
      if (status) status.textContent = PAGE_DETAILS[tab].label + " ajouté à tes raccourcis.";
    });
    addShortcut.dataset.omniDashboardShortcutAdd = "";
    shortcutControls.append(shortcutLabel, shortcutSelect, addShortcut);
    const shortcutStatus = element("p", "omni-home-dashboard-shortcut-status", "Tes choix sont enregistrés uniquement sur cet appareil.");
    shortcutStatus.dataset.omniDashboardShortcutStatus = "";
    shortcutStatus.setAttribute("role", "status");
    shortcutStatus.setAttribute("aria-live", "polite");
    shortcutCard.append(shortcuts, shortcutControls, shortcutStatus,
      element("p", "omni-home-dashboard-hint", "Ajoute ou retire les rubriques que tu utilises le plus. Jusqu’à neuf raccourcis, sans effet sur tes sauvegardes ni tes Points OMNI."));

    const favouriteCard = element("article", "omni-home-dashboard-card");
    favouriteCard.append(element("span", "omni-home-dashboard-card-label", "PERSONNALISATION"), element("h3", "", "Mes jeux favoris"));
    const favourites = element("div", "omni-home-dashboard-chips");
    favourites.dataset.omniDashboardFavourites = "";
    favourites.setAttribute("aria-label", "Raccourcis vers les jeux favoris");
    favouriteCard.append(favourites, makeButton("Gérer mes favoris", "omni-home-dashboard-link", () => openTab("arcade")));

    const pagesCard = element("article", "omni-home-dashboard-card omni-home-dashboard-pages");
    pagesCard.append(element("span", "omni-home-dashboard-card-label", "NAVIGATION"), element("h3", "", "Pages récemment visitées"));
    const pagesHost = element("div", "omni-home-dashboard-chips");
    pagesHost.dataset.omniDashboardPages = "";
    pagesHost.setAttribute("aria-label", "Pages récemment visitées");
    const clearHistory = makeButton("Effacer l’historique", "omni-home-dashboard-link", () => {
      const historyStatus = root.querySelector("[data-omni-dashboard-pages-status]");
      try {
        window.localStorage.removeItem(STORAGE_PAGE_HISTORY);
        render();
        if (historyStatus) historyStatus.textContent = "Historique des pages effacé sur cet appareil.";
      } catch (error) {
        console.warn("OMNI Historique : suppression impossible.", error);
        if (historyStatus) historyStatus.textContent = "Impossible d’effacer l’historique : le stockage local est indisponible.";
      }
    });
    clearHistory.dataset.omniDashboardPagesClear = "";
    const historyStatus = element("p", "omni-home-dashboard-history-status", "Cet historique reste privé sur cet appareil.");
    historyStatus.dataset.omniDashboardPagesStatus = "";
    historyStatus.setAttribute("role", "status");
    historyStatus.setAttribute("aria-live", "polite");
    pagesCard.append(pagesHost, clearHistory, historyStatus);

    const activityCard = element("article", "omni-home-dashboard-card omni-home-dashboard-activity");
    activityCard.append(element("span", "omni-home-dashboard-card-label", "TA PROGRESSION"), element("h3", "", "Activité récente"));
    const stats = element("div", "omni-home-dashboard-stats");
    const trophyStat = element("div", "omni-home-dashboard-stat");
    trophyStat.append(element("strong", "", "🏆 "), element("span", "", "Trophées : "));
    const trophyValue = element("b", "", "0");
    trophyValue.dataset.omniDashboardTrophies = "";
    trophyStat.append(trophyValue);
    const contractStat = element("div", "omni-home-dashboard-stat");
    contractStat.append(element("strong", "", "📋 "), element("span", "", "Contrats réclamés : "));
    const contractValue = element("b", "", "0");
    contractValue.dataset.omniDashboardContracts = "";
    contractStat.append(contractValue);
    const pizzaStat = element("div", "omni-home-dashboard-stat");
    pizzaStat.append(element("strong", "", "🍕 "), element("span", "", "Pizzas : "));
    const pizzaValue = element("b", "", "0");
    pizzaValue.dataset.omniDashboardPizzas = "";
    pizzaStat.append(pizzaValue);
    stats.append(trophyStat, contractStat, pizzaStat);
    activityCard.append(stats, element("p", "omni-home-dashboard-hint", "Ces chiffres lisent ta sauvegarde locale sans modifier tes gains ni tes dépenses."));

    const newsCard = element("article", "omni-home-dashboard-card omni-home-dashboard-news");
    newsCard.append(element("span", "omni-home-dashboard-card-label", "NOUVEAUTÉS"), element("h3", "", "De nouvelles choses à explorer"));
    const newsList = element("ul", "omni-home-dashboard-news-list");
    [
      "Mot Mystère : un puzzle de lettres.",
      "Labyrinthe Cyber : explore un parcours.",
      "Puzzle Glissant : range les tuiles dans l'ordre.",
      "Memory Galaxy : retrouve 8 ou 18 paires cosmiques.",
      "Salle des trophées : retrouve tes réussites.",
      "Recherche générale : retrouve rapidement une activité."
    ].forEach(item => newsList.append(element("li", "", item)));
    newsCard.append(newsList, makeButton("Explorer l’Arcade", "omni-home-dashboard-link", () => openTab("arcade")));
    grid.append(resumeCard, surpriseCard, shortcutCard, favouriteCard, pagesCard, activityCard, newsCard);
    root.append(heading, grid);
    hero.insertAdjacentElement("afterend", root);
  }
  function installRefreshHooks() {
    const originalSave = window.sauvegarderDonnees;
    if (typeof originalSave === "function" && !originalSave.__omniDashboardWrapped) {
      const wrappedSave = function () {
        const result = originalSave.apply(this, arguments);
        render();
        return result;
      };
      wrappedSave.__omniDashboardWrapped = true;
      window.sauvegarderDonnees = wrappedSave;
    }
    const originalOpenGame = window.ouvrirMiniJeu;
    if (typeof originalOpenGame === "function" && !originalOpenGame.__omniDashboardWrapped) {
      const wrappedOpenGame = function () {
        const result = originalOpenGame.apply(this, arguments);
        render();
        return result;
      };
      wrappedOpenGame.__omniDashboardWrapped = true;
      window.ouvrirMiniJeu = wrappedOpenGame;
    }
    const originalSwitchTab = window.switchTab;
    if (typeof originalSwitchTab === "function" && !originalSwitchTab.__omniPageHistoryWrapped) {
      const wrappedSwitchTab = function (tabId) {
        const result = originalSwitchTab.apply(this, arguments);
        if (PAGE_DETAILS[tabId]) {
          recordPage(tabId);
          render();
        }
        return result;
      };
      wrappedSwitchTab.__omniPageHistoryWrapped = true;
      window.switchTab = wrappedSwitchTab;
    }
    window.addEventListener("storage", event => {
      if ([STORAGE_RECENT, STORAGE_FAVOURITES, STORAGE_TROPHIES, STORAGE_PAGE_HISTORY, STORAGE_HOME_SHORTCUTS, "omni_app_full_save"].includes(event.key)) render();
    });
  }
  function init() {
    buildUI();
    installRefreshHooks();
    const activePage = document.querySelector("main.content .page.active");
    if (activePage && activePage.id.startsWith("page-")) {
      recordPage(activePage.id.slice(5));
    }
    const originalOpen = window.ouvrirPageOMNI;
    if (typeof originalOpen === "function" && !originalOpen.__omniPageHistoryWrapped) {
      const wrappedOpen = function (tabId) {
        const result = originalOpen.apply(this, arguments);
        if (result && PAGE_DETAILS[tabId]) {
          recordPage(tabId);
          render();
        }
        return result;
      };
      wrappedOpen.__omniPageHistoryWrapped = true;
      window.ouvrirPageOMNI = wrappedOpen;
    }
    render();
    if (document.readyState === "complete") {
      render();
    } else {
      window.addEventListener("load", render, { once: true });
    }
  }
  window.OMNI_HOME_DASHBOARD_API = Object.freeze({ version: 3, normalizeIds, normalizeTrophyCount, createSnapshot, pickRandomGame, normalizePageHistory, normalizeHomeShortcuts, maxHomeShortcuts: MAX_HOME_SHORTCUTS, defaultHomeShortcuts: DEFAULT_HOME_SHORTCUTS, pageIds: Object.freeze(Object.keys(PAGE_DETAILS)) });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
