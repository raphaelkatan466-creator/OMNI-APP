/* OMNI-APP — Historique d'activité local et privé. */
(function () {
  "use strict";

  const STORAGE_KEY = "omni_activity_feed_v1";
  const LIMIT = 30;
  const TYPES = new Set(["game", "shop", "mission", "discovery", "card", "capsule", "secret", "profile"]);
  const GAME_TITLES = {
    simon: "Simon Says",
    snake: "Snake Cyber",
    memory: "Memory Matrix",
    reflex: "Réflexe Néon",
    pong: "Pong Neon",
    "2048": "2048 Cyber",
    morpion: "Morpion Cyber",
    space: "Space Dodger",
    quiz: "Quiz Cyber",
    word: "Mot Mystère",
    maze: "Labyrinthe Cyber",
    math: "Calcul Mental",
    logic: "Puzzle Logique",
    slide: "Puzzle Glissant",
    "memory-pro": "Memory Galaxy"
  };
  const SHOP_KEYS = {
    skins: "unlockedSkins",
    effects: "unlockedEffects",
    themes: "unlockedThemes",
    avatars: "unlockedAvatars",
    gallery: "unlockedProfileSlots"
  };
  const SHOP_LABELS = {
    skins: "un skin de pizza",
    effects: "un effet visuel",
    themes: "un thème",
    avatars: "un avatar",
    gallery: "un emplacement de galerie"
  };

  let entries = [];
  let panel = null;
  let list = null;
  let status = null;
  let storageAvailable = true;
  let nextId = 0;

  function normalizeEntries(raw) {
    let candidate = raw;
    if (typeof raw === "string") {
      try {
        candidate = JSON.parse(raw);
      } catch {
        candidate = [];
      }
    }
    if (!Array.isArray(candidate)) return [];
    const result = [];
    const seen = new Set();

    candidate.forEach(item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return;
      if (typeof item.id !== "string" || !item.id || item.id.length > 80 || seen.has(item.id)) return;
      if (!TYPES.has(item.type)) return;
      if (typeof item.title !== "string" || !item.title.trim() || item.title.length > 70) return;
      if (typeof item.description !== "string" || item.description.length > 140) return;
      const date = new Date(item.at);
      if (!Number.isFinite(date.getTime())) return;

      seen.add(item.id);
      result.push({
        id: item.id,
        type: item.type,
        title: item.title.trim(),
        description: item.description,
        at: date.toISOString()
      });
    });

    return result.slice(0, LIMIT);
  }

  function readEntries() {
    try {
      entries = normalizeEntries(window.localStorage.getItem(STORAGE_KEY));
      storageAvailable = true;
    } catch (error) {
      entries = [];
      storageAvailable = false;
      console.warn("OMNI : historique local indisponible.", error);
    }
  }

  function saveEntries() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, LIMIT)));
      storageAvailable = true;
    } catch (error) {
      storageAvailable = false;
      console.warn("OMNI : impossible d'enregistrer l'historique local.", error);
    }
  }

  function record(type, title, description) {
    if (!TYPES.has(type) || typeof title !== "string" || !title.trim()) return false;
    entries.unshift({
      id: Date.now().toString(36) + "-" + (++nextId).toString(36),
      type,
      title: title.trim().slice(0, 70),
      description: String(description || "").slice(0, 140),
      at: new Date().toISOString()
    });
    entries = entries.slice(0, LIMIT);
    saveEntries();
    render();
    return true;
  }

  function iconFor(type) {
    return ({
      game: "🎮",
      shop: "🛍️",
      mission: "📋",
      discovery: "🔎",
      card: "🎴",
      capsule: "⏳",
      secret: "🗝️",
      profile: "👤"
    })[type] || "✦";
  }

  function readSavedState() {
    try {
      const raw = window.localStorage.getItem("omni_app_full_save");
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function safeArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function collectionCount(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return 0;
    return Object.values(value).reduce((total, item) => total + Math.max(0, Number(item) || 0), 0);
  }

  function render() {
    if (!list || !status) return;
    list.replaceChildren();

    if (!entries.length) {
      const empty = document.createElement("p");
      empty.className = "omni-activity-empty";
      empty.textContent = "Tes activités importantes apparaîtront ici au fil de ton exploration.";
      list.append(empty);
    } else {
      entries.slice(0, 8).forEach(entry => {
        const card = document.createElement("article");
        card.className = "omni-activity-item";

        const icon = document.createElement("span");
        icon.className = "omni-activity-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = iconFor(entry.type);

        const copy = document.createElement("div");
        copy.className = "omni-activity-copy";

        const title = document.createElement("strong");
        title.textContent = entry.title;

        const description = document.createElement("small");
        description.textContent = entry.description;

        const date = document.createElement("time");
        date.dateTime = entry.at;
        date.textContent = new Date(entry.at).toLocaleString("fr-FR");

        copy.append(title, description, date);
        card.append(icon, copy);
        list.append(card);
      });
    }

    status.textContent = storageAvailable
      ? entries.length + " activité" + (entries.length > 1 ? "s" : "") +
        " enregistrée" + (entries.length > 1 ? "s" : "") + " sur cet appareil. Historique privé, non partagé."
      : "Le navigateur ne permet pas d'enregistrer cet historique ; les autres sauvegardes OMNI ne sont pas affectées.";

    const clearButton = panel && panel.querySelector(".omni-activity-clear");
    if (clearButton) clearButton.disabled = entries.length === 0;
  }

  function buildUI() {
    const home = document.getElementById("page-home");
    const anchor = home && home.querySelector(".omni-hero");
    if (!home || home.querySelector(".omni-activity-panel")) return;

    panel = document.createElement("section");
    panel.className = "omni-activity-panel";
    panel.setAttribute("aria-labelledby", "omni-activity-title");

    const heading = document.createElement("div");
    heading.className = "omni-activity-heading";

    const copy = document.createElement("div");
    const eyebrow = document.createElement("span");
    eyebrow.className = "omni-eyebrow";
    eyebrow.textContent = "TON PARCOURS • SUR CET APPAREIL";

    const title = document.createElement("h2");
    title.id = "omni-activity-title";
    title.textContent = "🕘 Activité récente";

    const subtitle = document.createElement("p");
    subtitle.textContent = "Retrouve les dernières étapes de ton aventure OMNI.";
    copy.append(eyebrow, title, subtitle);

    const clearButton = document.createElement("button");
    clearButton.type = "button";
    clearButton.className = "omni-activity-clear";
    clearButton.textContent = "Effacer l'historique";
    clearButton.addEventListener("click", () => {
      if (!entries.length || !window.confirm(
        "Effacer uniquement l'historique d'activité de cet appareil ? Ta progression, tes achats et tes sauvegardes ne seront pas supprimés."
      )) return;
      entries = [];
      saveEntries();
      render();
    });

    heading.append(copy, clearButton);
    list = document.createElement("div");
    list.className = "omni-activity-list";

    status = document.createElement("p");
    status.className = "omni-activity-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");

    panel.append(heading, list, status);
    if (anchor) anchor.insertAdjacentElement("afterend", panel);
    else home.append(panel);
  }

  function wrapTracked(name, before, after) {
    const original = window[name];
    if (typeof original !== "function" || original.__omniActivityWrapped) return;

    const wrapped = function () {
      const args = Array.from(arguments);
      let snapshot = null;
      try {
        snapshot = before ? before(args) : null;
      } catch {
        snapshot = null;
      }

      const result = original.apply(this, arguments);

      try {
        if (after) after(args, result, snapshot);
      } catch (error) {
        console.warn("OMNI : l'historique n'a pas pu suivre cette activité.", error);
      }
      return result;
    };

    wrapped.__omniActivityWrapped = true;
    window[name] = wrapped;
  }

  function installHooks() {
    wrapTracked("ouvrirMiniJeu", null, args => {
      const id = String(args[0] || "");
      if (GAME_TITLES[id]) record("game", "Mini-jeu lancé", GAME_TITLES[id]);
    });

    wrapTracked("acheterObjet", () => {
      const saved = readSavedState();
      if (!saved) return null;
      return {
        pizzas: Number(saved.pizzas) || 0,
        clickPower: Number(saved.clickPower) || 0,
        pizzasPerSec: Number(saved.pizzasPerSec) || 0
      };
    }, (args, result, before) => {
      const saved = readSavedState();
      if (!before || !saved) return;
      const changed = (Number(saved.pizzas) || 0) < before.pizzas &&
        ((Number(saved.clickPower) || 0) > before.clickPower ||
         (Number(saved.pizzasPerSec) || 0) > before.pizzasPerSec);
      if (changed) record("shop", "Amélioration Pizza Clicker achetée", "Un bonus de clic ou de production a été débloqué.");
    });

    wrapTracked("acheterCosmetique", args => {
      const saved = readSavedState();
      if (!saved) return null;
      const category = String(args[0] || "");
      const key = SHOP_KEYS[category];
      return {
        category,
        points: Number(saved.omniPoints) || 0,
        key,
        count: key ? safeArray(saved[key]).length : 0
      };
    }, (args, result, before) => {
      if (!before || !result || !before.key) return;
      const saved = readSavedState();
      if (!saved) return;
      const count = safeArray(saved[before.key]).length;
      if ((Number(saved.omniPoints) || 0) < before.points && count > before.count) {
        record("shop", "Cosmétique débloqué", "Un nouvel " +
          (SHOP_LABELS[before.category] || "objet") + " a rejoint ton inventaire.");
      }
    });

    wrapTracked("reclamerContratQuotidien", () => {
      const saved = readSavedState();
      return saved ? safeArray(saved.dailyContracts && saved.dailyContracts.claimed).slice() : null;
    }, (args, result, before) => {
      const saved = readSavedState();
      const id = String(args[0] || "");
      const after = saved ? safeArray(saved.dailyContracts && saved.dailyContracts.claimed) : [];
      if (before && id && !before.includes(id) && after.includes(id)) {
        record("mission", "Mission quotidienne réclamée", "Un contrat OMNI a été validé.");
      }
    });

    wrapTracked("enregistrerDecouverte", args => {
      if (args[1] === false) return null;
      const saved = readSavedState();
      return saved ? safeArray(saved.discoveries).slice() : null;
    }, (args, result, before) => {
      const saved = readSavedState();
      const id = String(args[0] || "");
      const after = saved ? safeArray(saved.discoveries) : [];
      if (before && id && !before.includes(id) && after.includes(id)) {
        record("discovery", "Nouvelle découverte", "Une entrée a été ajoutée à ton Codex.");
      }
    });

    wrapTracked("revelerCarte", () => {
      const saved = readSavedState();
      return saved ? collectionCount(saved.cardsCollection) : null;
    }, (args, result, before) => {
      const saved = readSavedState();
      if (before !== null && saved && collectionCount(saved.cardsCollection) > before) {
        record("card", "Carte révélée", "Une carte a rejoint ta collection.");
      }
    });

    wrapTracked("creerCapsule", () => {
      const saved = readSavedState();
      return saved ? safeArray(saved.capsules).length : null;
    }, (args, result, before) => {
      const saved = readSavedState();
      if (before !== null && saved && safeArray(saved.capsules).length > before) {
        record("capsule", "Capsule créée", "Un message privé a été ajouté à ta capsule temporelle.");
      }
    });

    wrapTracked("publierSecret", () => {
      const saved = readSavedState();
      return saved ? safeArray(saved.secrets).length : null;
    }, (args, result, before) => {
      const saved = readSavedState();
      if (before !== null && saved && safeArray(saved.secrets).length > before) {
        record("secret", "Note privée créée", "Une note a été enregistrée dans ton espace privé.");
      }
    });

    wrapTracked("sauvegarderProfil", () => {
      const saved = readSavedState();
      return saved ? [saved.username, saved.userAvatar, saved.profileImage] : null;
    }, (args, result, before) => {
      const saved = readSavedState();
      const after = saved ? [saved.username, saved.userAvatar, saved.profileImage] : null;
      if (before && after && after.some((value, index) => value !== before[index])) {
        record("profile", "Profil mis à jour", "Tes paramètres de profil ont été enregistrés.");
      }
    });
  }

  function init() {
    readEntries();
    buildUI();
    installHooks();
    render();
  }

  window.OMNI_ACTIVITY_API = Object.freeze({
    version: 1,
    record,
    normalizeEntries
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
