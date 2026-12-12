/* OMNI-APP — Liste de souhaits locale pour la boutique. */
(function () {
  "use strict";
  const STORAGE_KEY = "omni_shop_wishlist_v1";
  const CATEGORIES = new Set(["skins","effects","themes","avatars","gallery"]);
  const GRID_IDS = {
    skins: "pizza-skins-grid",
    effects: "click-effects-grid",
    themes: "theme-shop-grid",
    avatars: "avatar-shop-grid",
    gallery: "profile-gallery-shop-grid"
  };
  let wishlist = new Set();
  let currentCategory = "skins";
  let filterOnly = false;
  let storageAvailable = true;
  let toolbar = null;
  let toggle = null;
  let status = null;

  function normalizeWishlist(raw) {
    let candidate = raw;
    if (typeof raw === "string") {
      try { candidate = JSON.parse(raw); } catch { candidate = []; }
    }
    if (!Array.isArray(candidate)) return [];
    const result = [];
    const seen = new Set();
    candidate.forEach(value => {
      if (typeof value !== "string" || value.length > 80) return;
      const separator = value.indexOf("|");
      if (separator <= 0 || separator === value.length - 1) return;
      const category = value.slice(0, separator);
      const id = value.slice(separator + 1);
      if (!CATEGORIES.has(category) || !id || id.includes("|") || /[\u0000-\u001f]/.test(id)) return;
      if (seen.has(value)) return;
      seen.add(value);
      result.push(value);
    });
    return result.slice(0, 100);
  }

  function readWishlist() {
    try {
      wishlist = new Set(normalizeWishlist(window.localStorage.getItem(STORAGE_KEY)));
      storageAvailable = true;
    } catch (error) {
      wishlist = new Set();
      storageAvailable = false;
      console.warn("Boutique OMNI : liste de souhaits locale indisponible.", error);
    }
  }

  function saveWishlist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...wishlist]));
      storageAvailable = true;
    } catch (error) {
      storageAvailable = false;
      console.warn("Boutique OMNI : impossible d'enregistrer la liste de souhaits.", error);
    }
    updateToolbar();
  }

  function itemKey(card) {
    const category = card.getAttribute("data-omni-shop-category");
    const id = card.getAttribute("data-omni-shop-item-id");
    if (!CATEGORIES.has(category) || !id || id.includes("|")) return "";
    return category + "|" + id;
  }

  function updateCard(card) {
    const key = itemKey(card);
    if (!key) return;
    let button = card.querySelector("[data-omni-shop-wishlist]");
    if (!button) {
      button = document.createElement("button");
      button.type = "button";
      button.className = "omni-shop-wishlist-toggle";
      button.setAttribute("data-omni-shop-wishlist", "");
      card.append(button);
    }
    const saved = wishlist.has(key);
    const nameNode = card.querySelector("h4");
    const itemName = nameNode ? nameNode.textContent.trim() : "cet objet";
    button.setAttribute("aria-pressed", String(saved));
    button.setAttribute("aria-label", (saved ? "Retirer " : "Ajouter ") + itemName + (saved ? " de" : " à") + " la liste de souhaits");
    button.textContent = saved ? "★ Dans ma liste" : "☆ Ajouter à ma liste";
    button.classList.toggle("is-saved", saved);
  }

  function applyFilter() {
    const panels = document.querySelectorAll("#page-shop [data-shop-panel]");
    panels.forEach(panel => {
      if (panel.dataset.shopPanel !== currentCategory) return;
      panel.querySelectorAll(".omni-shop-cosmetic").forEach(card => {
        const key = itemKey(card);
        card.hidden = filterOnly && !wishlist.has(key);
      });
    });
    if (status) {
      if (!storageAvailable) status.textContent = "Le navigateur ne permet pas d'enregistrer les favoris sur cet appareil.";
      else if (filterOnly && wishlist.size === 0) status.textContent = "Ta liste est vide. Ajoute une étoile à un objet pour le retrouver ici.";
      else if (filterOnly) status.textContent = "Affichage des favoris de la catégorie « " + currentCategory + " ».";
      else status.textContent = "Ta liste de souhaits est privée et enregistrée sur cet appareil.";
    }
  }

  function updateToolbar() {
    if (!toolbar || !toggle) return;
    const count = wishlist.size;
    toggle.textContent = filterOnly ? "Afficher tous les objets" : "☆ Ma liste de souhaits (" + count + ")";
    toggle.setAttribute("aria-pressed", String(filterOnly));
    toolbar.dataset.count = String(count);
    if (status && storageAvailable && !filterOnly) {
      status.textContent = count + " objet" + (count > 1 ? "s" : "") + " dans ta liste de souhaits privée.";
    }
  }

  function enhanceCategory(category) {
    if (!CATEGORIES.has(category)) return;
    const gridId = GRID_IDS[category];
    const grid = gridId ? document.getElementById(gridId) : null;
    if (!grid) return;
    grid.querySelectorAll(".omni-shop-cosmetic").forEach(updateCard);
    applyFilter();
    updateToolbar();
  }

  function buildToolbar() {
    const shop = document.getElementById("page-shop");
    const anchor = shop && shop.querySelector(".omni-shop-toolbar");
    if (!shop || !anchor || shop.querySelector(".omni-shop-wishlist-toolbar")) return;
    toolbar = document.createElement("div");
    toolbar.className = "omni-shop-wishlist-toolbar";
    const copy = document.createElement("div");
    copy.className = "omni-shop-wishlist-copy";
    const title = document.createElement("strong");
    title.textContent = "☆ Ma liste de souhaits";
    const description = document.createElement("small");
    description.textContent = "Garde de côté les cosmétiques que tu aimerais obtenir.";
    copy.append(title, description);
    toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "omni-shop-wishlist-filter";
    toggle.addEventListener("click", () => {
      filterOnly = !filterOnly;
      updateToolbar();
      applyFilter();
    });
    toolbar.append(copy, toggle);
    status = document.createElement("p");
    status.className = "omni-shop-wishlist-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    toolbar.append(status);
    anchor.insertAdjacentElement("afterend", toolbar);
    updateToolbar();
  }

  function installIntegration() {
    const originalGenerate = window.genererCartesCosmetiques;
    if (typeof originalGenerate === "function" && !originalGenerate.__omniWishlistWrapped) {
      const wrappedGenerate = function (category) {
        const result = originalGenerate.apply(this, arguments);
        enhanceCategory(String(category));
        return result;
      };
      wrappedGenerate.__omniWishlistWrapped = true;
      window.genererCartesCosmetiques = wrappedGenerate;
    }

    const originalChange = window.changerCategorieBoutique;
    if (typeof originalChange === "function" && !originalChange.__omniWishlistWrapped) {
      const wrappedChange = function (category) {
        const result = originalChange.apply(this, arguments);
        if (CATEGORIES.has(String(category))) currentCategory = String(category);
        applyFilter();
        updateToolbar();
        return result;
      };
      wrappedChange.__omniWishlistWrapped = true;
      window.changerCategorieBoutique = wrappedChange;
    }
  }

  function init() {
    readWishlist();
    buildToolbar();
    installIntegration();
    document.querySelectorAll("#page-shop .omni-shop-cosmetic").forEach(updateCard);
    document.getElementById("page-shop")?.addEventListener("click", event => {
      const button = event.target.closest("[data-omni-shop-wishlist]");
      if (!button) return;
      const card = button.closest(".omni-shop-cosmetic");
      const key = card && itemKey(card);
      if (!key) return;
      event.preventDefault();
      if (wishlist.has(key)) wishlist.delete(key);
      else wishlist.add(key);
      saveWishlist();
      document.querySelectorAll("#page-shop .omni-shop-cosmetic").forEach(updateCard);
      applyFilter();
    });
    document.addEventListener("click", event => {
      const categoryButton = event.target.closest("#page-shop [data-shop-category]");
      if (!categoryButton) return;
      currentCategory = categoryButton.dataset.shopCategory || currentCategory;
      applyFilter();
    });
    updateToolbar();
    applyFilter();
  }

  window.OMNI_SHOP_WISHLIST_API = Object.freeze({
    version: 1,
    normalizeWishlist
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
