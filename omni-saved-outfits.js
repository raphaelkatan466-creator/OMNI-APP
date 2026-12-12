(() => {
  "use strict";
  const STORAGE_KEY = "omni_saved_outfits_v1";
  const MAX_OUTFITS = 8;
  const MAX_NAME = 24;
  const COSMETIC_KEYS = Object.freeze({
    skins: "unlockedSkins", effects: "unlockedEffects",
    themes: "unlockedThemes", avatars: "unlockedAvatars"
  });

  function cleanName(value, fallback = "Ma tenue") {
    const name = String(value || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, MAX_NAME);
    return name || fallback;
  }
  function getOwnedSets(state) {
    const source = state && typeof state === "object" ? state : {};
    const owned = {};
    Object.entries(COSMETIC_KEYS).forEach(([category, key]) => {
      const values = Array.isArray(source[key]) ? source[key] : [];
      owned[category] = [...new Set(values.filter(value => typeof value === "string" && value.length > 0))];
    });
    return owned;
  }
  function isOwnedCosmetic(owned, category, value) {
    return Boolean(owned && Array.isArray(owned[category]) &&
      typeof value === "string" && owned[category].includes(value));
  }
  function normalizeOutfits(raw, ownedSets) {
    let candidate = raw;
    if (typeof candidate === "string") {
      try { candidate = JSON.parse(candidate); } catch { candidate = []; }
    }
    if (!Array.isArray(candidate)) return [];
    const seen = new Set();
    const result = [];
    candidate.forEach((entry, index) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
      const id = typeof entry.id === "string" ? entry.id.trim() : "";
      if (!/^[a-z0-9-]{1,60}$/i.test(id) || seen.has(id)) return;
      const cosmetics = entry.cosmetics && typeof entry.cosmetics === "object" ? entry.cosmetics : {};
      if (!Object.keys(COSMETIC_KEYS).every(category => isOwnedCosmetic(ownedSets, category, cosmetics[category]))) return;
      seen.add(id);
      const createdAt = Number(entry.createdAt);
      result.push({
        id,
        name: cleanName(entry.name, "Ma tenue " + (index + 1)),
        createdAt: Number.isFinite(createdAt) && createdAt > 0 ? Math.floor(createdAt) : 0,
        cosmetics: {
          skins: cosmetics.skins, effects: cosmetics.effects,
          themes: cosmetics.themes, avatars: cosmetics.avatars
        }
      });
    });
    return result.slice(0, MAX_OUTFITS);
  }
  function createOutfitSnapshot(state, name, id, createdAt = Date.now()) {
    const source = state && typeof state === "object" ? state : {};
    const owned = getOwnedSets(source);
    const cosmetics = {
      skins: source.activeSkin, effects: source.activeEffect,
      themes: source.activeTheme, avatars: source.userAvatar
    };
    if (!Object.keys(COSMETIC_KEYS).every(category => isOwnedCosmetic(owned, category, cosmetics[category]))) return null;
    const safeId = String(id || "").trim();
    if (!/^[a-z0-9-]{1,60}$/i.test(safeId)) return null;
    const timestamp = Number(createdAt);
    return {
      id: safeId, name: cleanName(name),
      createdAt: Number.isFinite(timestamp) && timestamp > 0 ? Math.floor(timestamp) : 0,
      cosmetics
    };
  }
  function restoreVisuals(state) {
    const pizza = document.getElementById("pizza-gigante");
    if (pizza) pizza.textContent = state.activeSkin;
    if (typeof window.appliquerThemeOMNI === "function") window.appliquerThemeOMNI();
    if (typeof window.actualiserAvatarProfil === "function") window.actualiserAvatarProfil();
    if (typeof window.actualiserGalerieProfil === "function") window.actualiserGalerieProfil();
    if (typeof window.genererBoutiqueCosmetique === "function") window.genererBoutiqueCosmetique();
  }
  function applyOutfit(outfit) {
    const state = window.OMNI_STATE;
    if (!state || typeof state !== "object" || typeof window.equiperCosmetique !== "function") return false;
    const safe = normalizeOutfits([outfit], getOwnedSets(state))[0];
    if (!safe) return false;
    const previous = {
      activeSkin: state.activeSkin, activeEffect: state.activeEffect,
      activeTheme: state.activeTheme, userAvatar: state.userAvatar,
      profileImage: state.profileImage, lastSavedAt: state.lastSavedAt
    };
    try {
      const operations = [
        ["skins", safe.cosmetics.skins], ["effects", safe.cosmetics.effects],
        ["themes", safe.cosmetics.themes], ["avatars", safe.cosmetics.avatars]
      ];
      for (const [category, value] of operations) {
        if (window.equiperCosmetique(category, value, false) !== true) {
          Object.assign(state, previous);
          restoreVisuals(state);
          return false;
        }
      }
      if (typeof window.sauvegarderDonnees !== "function" || window.sauvegarderDonnees() !== true) {
        Object.assign(state, previous);
        restoreVisuals(state);
        return false;
      }
      if (typeof window.genererBoutiqueCosmetique === "function") window.genererBoutiqueCosmetique();
      return true;
    } catch (error) {
      console.warn("OMNI Tenues : application impossible.", error);
      Object.assign(state, previous);
      restoreVisuals(state);
      return false;
    }
  }

  function init() {
    const panel = document.getElementById("omni-saved-outfits");
    const nameInput = document.getElementById("omni-outfit-name");
    const saveButton = document.getElementById("omni-save-current-outfit");
    const list = document.getElementById("omni-outfits-list");
    const status = document.getElementById("omni-outfits-status");
    if (!panel || !nameInput || !saveButton || !list || !status) return;
    let outfits = [];
    function ownedNow() { return getOwnedSets(window.OMNI_STATE); }
    function readStored() {
      try { outfits = normalizeOutfits(window.localStorage.getItem(STORAGE_KEY), ownedNow()); }
      catch (error) {
        outfits = [];
        status.textContent = "Les tenues locales ne sont pas accessibles sur cet appareil.";
      }
    }
    function saveStored() {
      try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(outfits)); return true; }
      catch (error) {
        status.textContent = "Impossible d’enregistrer les tenues : vérifie l’espace de stockage du navigateur.";
        return false;
      }
    }
    function makeButton(label, className, action) {
      const button = document.createElement("button");
      button.type = "button"; button.className = className; button.textContent = label;
      button.addEventListener("click", action);
      return button;
    }
    function describe(outfit) {
      return [outfit.cosmetics.avatars, outfit.cosmetics.skins, outfit.cosmetics.effects, outfit.cosmetics.themes].join(" · ");
    }
    function render() {
      list.replaceChildren();
      if (!outfits.length) {
        const empty = document.createElement("p");
        empty.className = "omni-outfits-empty";
        empty.textContent = "Aucune tenue sauvegardée. Équipe tes cosmétiques puis enregistre une combinaison.";
        list.appendChild(empty);
      }
      outfits.forEach(outfit => {
        const card = document.createElement("article");
        card.className = "omni-outfit-card";
        const copy = document.createElement("div");
        copy.className = "omni-outfit-copy";
        const title = document.createElement("strong");
        title.textContent = outfit.name;
        const description = document.createElement("small");
        description.textContent = describe(outfit);
        copy.append(title, description);
        const actions = document.createElement("div");
        actions.className = "omni-outfit-actions";
        actions.append(
          makeButton("Appliquer", "omni-outfit-apply", () => {
            const success = applyOutfit(outfit);
            status.textContent = success
              ? "✅ Tenue « " + outfit.name + " » appliquée et sauvegardée."
              : "La tenue n’a pas été appliquée. Vérifie que les objets sont toujours débloqués et que la sauvegarde fonctionne.";
          }),
          makeButton("Supprimer", "omni-outfit-delete", () => {
            outfits = outfits.filter(item => item.id !== outfit.id);
            if (saveStored()) {
              status.textContent = "Tenue supprimée de cet appareil.";
              render();
            }
          })
        );
        card.append(copy, actions);
        list.appendChild(card);
      });
      saveButton.disabled = outfits.length >= MAX_OUTFITS;
      const count = document.getElementById("omni-outfits-count");
      if (count) count.textContent = outfits.length + " / " + MAX_OUTFITS + " tenues";
    }
    function saveCurrent() {
      if (outfits.length >= MAX_OUTFITS) {
        status.textContent = "Tu as atteint la limite de " + MAX_OUTFITS + " tenues. Supprime-en une pour en enregistrer une autre.";
        return;
      }
      const idBase = "outfit-" + Date.now().toString(36);
      let id = idBase, suffix = 2;
      while (outfits.some(item => item.id === id)) id = idBase + "-" + suffix++;
      const snapshot = createOutfitSnapshot(
        window.OMNI_STATE,
        cleanName(nameInput.value, "Ma tenue " + (outfits.length + 1)),
        id, Date.now()
      );
      if (!snapshot) {
        status.textContent = "Impossible de sauvegarder cette combinaison : équipe d’abord un objet déjà débloqué dans chaque catégorie.";
        return;
      }
      outfits.unshift(snapshot);
      if (!saveStored()) { outfits.shift(); return; }
      nameInput.value = "";
      status.textContent = "✨ Tenue enregistrée sur cet appareil. Aucun Point OMNI n’a été dépensé.";
      render();
    }
    readStored();
    render();
    saveButton.addEventListener("click", saveCurrent);
    nameInput.addEventListener("keydown", event => {
      if (event.key === "Enter") { event.preventDefault(); saveCurrent(); }
    });
  }

  window.OMNI_SAVED_OUTFITS_API = Object.freeze({
    version: 1, storageKey: STORAGE_KEY, maxOutfits: MAX_OUTFITS,
    cleanName, getOwnedSets, normalizeOutfits, createOutfitSnapshot, applyOutfit
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
