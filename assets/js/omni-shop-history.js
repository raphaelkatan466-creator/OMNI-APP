(() => {
  "use strict";
  const STORAGE_KEY = "omni_shop_purchase_history_v1";
  const MAX_HISTORY = 40;
  const UNLOCKED_KEYS = Object.freeze({
    skins: "unlockedSkins",
    effects: "unlockedEffects",
    themes: "unlockedThemes",
    avatars: "unlockedAvatars",
    gallery: "unlockedProfileSlots"
  });
  const CATEGORY_LABELS = Object.freeze({
    skins: "Skin de pizza",
    effects: "Effet de clic",
    themes: "Thème",
    avatars: "Avatar",
    gallery: "Emplacement de galerie"
  });

  function isValidCategory(category) {
    return Object.prototype.hasOwnProperty.call(UNLOCKED_KEYS, category);
  }

  function shouldRecordPurchase(beforeState, afterState, category, itemId, success) {
    if (success !== true || !isValidCategory(category) || typeof itemId !== "string" || !itemId) return false;
    const key = UNLOCKED_KEYS[category];
    const before = beforeState && Array.isArray(beforeState[key]) ? beforeState[key] : [];
    const after = afterState && Array.isArray(afterState[key]) ? afterState[key] : [];
    return !before.includes(itemId) && after.includes(itemId);
  }

  function createPurchaseRecord(category, itemId, itemName, purchasedAt, id) {
    if (!isValidCategory(category) || typeof itemId !== "string" || !itemId) return null;
    const timestamp = Number(purchasedAt);
    const safeId = String(id || "").trim();
    if (!/^[a-z0-9-]{1,60}$/i.test(safeId)) return null;
    return {
      id: safeId,
      category,
      categoryLabel: CATEGORY_LABELS[category],
      itemId: itemId.slice(0, 60),
      itemName: String(itemName || itemId).trim().slice(0, 60) || itemId.slice(0, 60),
      purchasedAt: Number.isFinite(timestamp) && timestamp > 0 ? Math.floor(timestamp) : 0
    };
  }

  function normalizePurchaseHistory(raw) {
    let candidate = raw;
    if (typeof candidate === "string") {
      try { candidate = JSON.parse(candidate); } catch { candidate = []; }
    }
    if (!Array.isArray(candidate)) return [];
    const seen = new Set();
    const result = [];
    candidate.forEach(entry => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
      const record = createPurchaseRecord(
        entry.category, entry.itemId, entry.itemName, entry.purchasedAt, entry.id
      );
      if (!record || seen.has(record.id)) return;
      seen.add(record.id);
      result.push(record);
    });
    return result.slice(0, MAX_HISTORY);
  }

  function safeRead() {
    try { return normalizePurchaseHistory(window.localStorage.getItem(STORAGE_KEY)); }
    catch (error) {
      console.warn("OMNI Boutique : historique local indisponible.", error);
      return [];
    }
  }

  function findItemName(category, itemId) {
    const cards = [...document.querySelectorAll("#page-shop .omni-shop-cosmetic")];
    const card = cards.find(node =>
      node.dataset.omniShopCategory === category &&
      node.dataset.omniShopItemId === itemId
    );
    const name = card && card.querySelector("h4");
    return name ? name.textContent.trim() : itemId;
  }

  function init() {
    const root = document.getElementById("omni-purchase-history");
    const list = document.getElementById("omni-purchase-history-list");
    const count = document.getElementById("omni-purchase-history-count");
    const status = document.getElementById("omni-purchase-history-status");
    const clearButton = document.getElementById("omni-purchase-history-clear");
    if (!root || !list || !count || !status || !clearButton) return;

    let history = safeRead();
    function save() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
        return true;
      } catch (error) {
        status.textContent = "L’achat a bien été effectué, mais son historique n’a pas pu être enregistré sur cet appareil.";
        return false;
      }
    }
    function render() {
      list.replaceChildren();
      count.textContent = history.length + " / " + MAX_HISTORY + " achats";
      clearButton.disabled = history.length === 0;
      if (!history.length) {
        const empty = document.createElement("p");
        empty.className = "omni-purchase-history-empty";
        empty.textContent = "Tes achats cosmétiques réussis apparaîtront ici. Les simples rééquipements ne sont pas ajoutés.";
        list.appendChild(empty);
        return;
      }
      history.forEach(record => {
        const item = document.createElement("li");
        item.className = "omni-purchase-history-entry";
        const copy = document.createElement("div");
        copy.className = "omni-purchase-history-copy";
        const name = document.createElement("strong");
        name.textContent = record.itemName;
        const meta = document.createElement("small");
        const date = record.purchasedAt
          ? new Date(record.purchasedAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })
          : "Date inconnue";
        meta.textContent = record.categoryLabel + " • " + date;
        copy.append(name, meta);
        const icon = document.createElement("span");
        icon.className = "omni-purchase-history-icon";
        icon.textContent = ({ skins:"🍕", effects:"✨", themes:"🌌", avatars:"🤖", gallery:"📸" })[record.category];
        item.append(icon, copy);
        list.appendChild(item);
      });
    }
    function addPurchase(category, itemId, itemName) {
      const current = safeRead();
      const idBase = "purchase-" + Date.now().toString(36);
      let id = idBase, suffix = 2;
      while (current.some(item => item.id === id)) id = idBase + "-" + suffix++;
      const record = createPurchaseRecord(category, itemId, itemName, Date.now(), id);
      if (!record) return false;
      history = [record, ...current].slice(0, MAX_HISTORY);
      const saved = save();
      render();
      if (saved) status.textContent = "✅ Achat cosmétique ajouté à ton historique privé.";
      return saved;
    }

    const originalPurchase = window.acheterCosmetique;
    if (typeof originalPurchase === "function" && !originalPurchase.__omniPurchaseHistoryWrapped) {
      const wrappedPurchase = function (category, itemId) {
        const state = window.OMNI_STATE || {};
        const key = UNLOCKED_KEYS[category];
        const beforeState = key ? { [key]: Array.isArray(state[key]) ? [...state[key]] : [] } : {};
        const result = originalPurchase.apply(this, arguments);
        const afterState = window.OMNI_STATE || {};
        if (shouldRecordPurchase(beforeState, afterState, category, itemId, result)) {
          addPurchase(category, itemId, findItemName(category, itemId));
        }
        return result;
      };
      wrappedPurchase.__omniPurchaseHistoryWrapped = true;
      window.acheterCosmetique = wrappedPurchase;
    }

    clearButton.addEventListener("click", () => {
      history = [];
      try {
        window.localStorage.removeItem(STORAGE_KEY);
        status.textContent = "Historique supprimé sur cet appareil. Tes objets et tes achats restent inchangés.";
      } catch (error) {
        status.textContent = "Impossible d’effacer l’historique local.";
      }
      render();
    });
    render();
  }

  window.OMNI_SHOP_HISTORY_API = Object.freeze({
    version: 1,
    storageKey: STORAGE_KEY,
    maxHistory: MAX_HISTORY,
    categories: CATEGORY_LABELS,
    shouldRecordPurchase,
    createPurchaseRecord,
    normalizePurchaseHistory
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
