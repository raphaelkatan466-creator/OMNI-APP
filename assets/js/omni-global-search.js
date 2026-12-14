/* OMNI-APP — Recherche générale locale, sans collecte ni service externe. */
(function () {
  "use strict";

  const CATALOG = Object.freeze([
    { type: "page", id: "home", tab: "home", title: "Accueil", icon: "🏠", description: "Tableau de bord, nouveautés et raccourcis.", keywords: "maison tableau de bord démarrage" },
    { type: "page", id: "profile", tab: "profile", title: "Mon profil", icon: "👤", description: "Identité de jeu, compte cloud, galerie et sauvegardes.", keywords: "profil compte avatar pseudo cloud galerie sauvegarde export import" },
    { type: "page", id: "progression", tab: "progression", title: "Progression", icon: "🏆", description: "Missions, défis, trophées, niveau et records Arcade.", keywords: "progression missions défis badges trophées succès niveau statistiques records" },
    { type: "page", id: "clicker", tab: "clicker", title: "Pizza Clicker", icon: "🍕", description: "Clics, pizzas, améliorations et production.", keywords: "pizza cliquer boutique production upgrades" },
    { type: "page", id: "arcade", tab: "arcade", title: "Arcade Hub", icon: "🕹️", description: "Tous les mini-jeux et les défis.", keywords: "jeux jeux video jouer" },
    { type: "page", id: "community", tab: "community", title: "Communauté", icon: "🌐", description: "Espace communautaire et amis, accès protégé.", keywords: "amis messages salon social" },
    { type: "page", id: "cards", tab: "cards", title: "Cartes rares", icon: "🎴", description: "Boosters et cartes à collectionner.", keywords: "collection cartes booster collectionneur" },
    { type: "page", id: "pets", tab: "pets", title: "Cyber-Bot", icon: "🤖", description: "Compagnon numérique en mode démonstration.", keywords: "robot assistant bot" },
    { type: "page", id: "sandbox", tab: "sandbox", title: "Créatif & Chill", icon: "🎨", description: "Pixel art, dessin et outils créatifs.", keywords: "dessin peinture graffiti pixel art création" },
    { type: "page", id: "dilemme", tab: "dilemme", title: "Dilemmes", icon: "⚖️", description: "Questions et choix amusants.", keywords: "question choix vote dilemme" },
    { type: "page", id: "capsule", tab: "capsule", title: "Capsule temporelle", icon: "⏳", description: "Tes messages à retrouver plus tard.", keywords: "temps message capsule souvenir" },
    { type: "page", id: "secrets", tab: "secrets", title: "Carnet personnel", icon: "📓", description: "Tes notes privées et tes rappels personnels.", keywords: "carnet notes privé personnel écrire" },
    { type: "page", id: "vent", tab: "vent", title: "Anti-Stress", icon: "🔥", description: "Petits outils pour faire une pause.", keywords: "pause détente stress calmer" },
    { type: "page", id: "shop", tab: "shop", title: "Boutique", icon: "🛍️", description: "Avatars, skins, thèmes et effets cosmétiques.", keywords: "acheter cosmétiques avatar skin thèmes effets" },
    { type: "page", id: "codex", tab: "codex", title: "Codex OMNI", icon: "◈", description: "Tes découvertes et ta collection.", keywords: "encyclopédie découverte inventaire" },
    { type: "page", id: "wheel", tab: "wheel", title: "Roue OMNI", icon: "🎡", description: "Roue de récompenses virtuelles.", keywords: "roue récompense tourner" },
    { type: "page", id: "points", tab: "points", title: "Points OMNI", icon: "⭐", description: "Solde, gains, dépenses et historique des opérations.", keywords: "points solde gain dépense transaction historique économie récompense" },
    { type: "page", id: "universe", tab: "universe", title: "Univers OMNI", icon: "🌌", description: "Carte interactive, mondes et lieux à explorer.", keywords: "univers carte monde exploration musée zones aventures espace" },
    { type: "page", id: "notifications", tab: "notifications", title: "Notifications", icon: "🔔", description: "Trophées, récompenses, achats et historique local.", keywords: "notifications alertes non lues trophées récompenses boutique historique" },
    { type: "anchor", id: "account", tab: "profile", anchor: "omni-account-title", title: "Mon compte OMNI", icon: "☁️", description: "Connexion et sauvegarde multi-appareils.", keywords: "compte connexion google email cloud" },
    { type: "anchor", id: "backup", tab: "profile", anchor: "omni-backup-title", title: "Sauvegarde et récupération", icon: "💾", description: "Exporter ou restaurer ta progression locale.", keywords: "export import sauvegarde restaurer fichier" },
    { type: "anchor", id: "trophies", tab: "progression", anchor: "omni-achievements-title", title: "Salle des trophées", icon: "🏆", description: "Succès, badges et progression.", keywords: "succès trophées badges réussite" },
    { type: "anchor", id: "missions", tab: "progression", anchor: "omni-daily-title", title: "Missions du jour", icon: "📋", description: "Contrats et objectifs quotidiens.", keywords: "missions contrats défis quotidien points" },
    { type: "anchor", id: "gallery", tab: "profile", anchor: "profile-gallery-title", title: "Galerie de profil", icon: "📸", description: "Tes photos et emplacements de galerie.", keywords: "photo profil album images" },
    { type: "game", id: "simon", tab: "arcade", title: "Simon Says", icon: "🧠", description: "Mémorise les séquences lumineuses.", keywords: "mémoire séquence couleur" },
    { type: "game", id: "snake", tab: "arcade", title: "Snake Cyber", icon: "🐍", description: "Mange les bonus et grandis.", keywords: "serpent arcade classique" },
    { type: "game", id: "memory", tab: "arcade", title: "Memory Matrix", icon: "🧩", description: "Retrouve les paires cachées.", keywords: "mémoire cartes paires puzzle" },
    { type: "game", id: "memory-pro", tab: "arcade", title: "Memory Galaxy", icon: "🌌", description: "Retrouve 8 ou 18 paires de symboles cosmiques.", keywords: "mémoire memory galaxy cosmos cartes symboles paires" },
    { type: "game", id: "reflex", tab: "arcade", title: "Réflexe Néon", icon: "⚡", description: "Teste ta vitesse de réaction.", keywords: "réflexes vitesse réaction rapidité" },
    { type: "game", id: "pong", tab: "arcade", title: "Pong Neon", icon: "🏓", description: "Renvoie la balle face à l'ordinateur.", keywords: "raquette balle duel sport" },
    { type: "game", id: "2048", tab: "arcade", title: "2048 Cyber", icon: "🔢", description: "Combine les tuiles numérotées.", keywords: "nombres calcul puzzle logique" },
    { type: "game", id: "morpion", tab: "arcade", title: "Morpion Cyber", icon: "⭕", description: "Aligne trois symboles.", keywords: "stratégie grille aligner" },
    { type: "game", id: "space", tab: "arcade", title: "Space Dodger", icon: "🚀", description: "Évite les obstacles dans l'espace.", keywords: "espace vaisseau obstacle esquive" },
    { type: "game", id: "quiz", tab: "arcade", title: "Quiz Cyber", icon: "💡", description: "Réponds aux questions.", keywords: "quiz connaissance question culture" },
    { type: "game", id: "word", tab: "arcade", title: "Mot Mystère", icon: "🔤", description: "Trouve le mot secret en six essais.", keywords: "mot lettre vocabulaire wordle puzzle" },
    { type: "game", id: "maze", tab: "arcade", title: "Labyrinthe Cyber", icon: "🧭", description: "Trouve la sortie du labyrinthe.", keywords: "labyrinthe maze chemin sortie puzzle" },
    { type: "game", id: "math", tab: "arcade", title: "Calcul Mental", icon: "🧮", description: "Résous dix opérations et améliore ton record.", keywords: "calcul maths math opérations additions soustractions multiplication" },
    { type: "game", id: "logic", tab: "arcade", title: "Puzzle Logique", icon: "💡", description: "Éteins toutes les cases lumineuses et améliore ton record.", keywords: "jeu logique puzzle lights out grille cases réflexion" },
    { type: "game", id: "slide", tab: "arcade", title: "Puzzle Glissant", icon: "🔢", description: "Range les tuiles numérotées avec la case vide.", keywords: "puzzle glissant nombres tuiles taquin réflexion" },
    { type: "game", id: "minesweeper", tab: "arcade", title: "Démineur Cyber", icon: "🧭", description: "Repère les anomalies grâce aux indices numériques.", keywords: "demineur mines puzzle déduction logique grille anomalies balises" }
  ]);

  function normalizeText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("fr")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function searchCatalog(query, limit = 8) {
    const normalized = normalizeText(query);
    if (!normalized) return [];
    const terms = normalized.split(/\s+/).filter(Boolean);
    const matches = CATALOG.map((item, index) => {
      const title = normalizeText(item.title);
      const searchable = normalizeText(item.title + " " + item.description + " " + item.keywords);
      if (!terms.every(term => searchable.includes(term))) return null;
      const score = terms.reduce((total, term) => total + (title.includes(term) ? 4 : 1), 0) +
        (title.startsWith(normalized) ? 3 : 0);
      return { item, index, score };
    }).filter(Boolean);
    matches.sort((a, b) => b.score - a.score || a.index - b.index);
    const maximum = Number.isFinite(Number(limit)) ? Math.max(1, Math.min(20, Math.floor(Number(limit)))) : 8;
    return matches.slice(0, maximum).map(result => result.item);
  }

  function init() {
    const page = document.querySelector("main.content .page.active");
    if (!page || page.querySelector(".omni-global-search")) return;
    const hero = page.querySelector(".omni-hero");

    const root = document.createElement("section");
    root.className = "omni-global-search";
    root.setAttribute("aria-label", "Recherche générale OMNI-APP");
    const label = document.createElement("label");
    label.className = "omni-global-search-label";
    label.htmlFor = "omni-global-search-input";
    label.textContent = "RECHERCHER DANS OMNI-APP";

    const row = document.createElement("div");
    row.className = "omni-global-search-row";
    const input = document.createElement("input");
    input.id = "omni-global-search-input";
    input.type = "search";
    input.maxLength = 60;
    input.autocomplete = "off";
    input.placeholder = "Un jeu, une page, un outil…";
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", "omni-global-search-results");
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "omni-global-search-clear";
    clear.textContent = "Effacer";
    clear.setAttribute("aria-label", "Effacer la recherche");
    row.append(input, clear);

    const results = document.createElement("div");
    results.id = "omni-global-search-results";
    results.className = "omni-global-search-results";
    results.setAttribute("role", "listbox");
    results.hidden = true;
    const status = document.createElement("p");
    status.className = "omni-global-search-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.textContent = "Recherche locale : rien n'est envoyé à un service externe.";

    root.append(label, row, results, status);
    if (hero) hero.insertAdjacentElement("afterend", root);
    else page.insertAdjacentElement("afterbegin", root);

    let activeIndex = -1;
    let currentResults = [];

    function hideResults() {
      results.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      activeIndex = -1;
    }

    function choose(item) {
      hideResults();
      input.value = "";
      currentResults = [];
      results.replaceChildren();
      status.textContent = "Ouverture de " + item.title + "…";
      if (typeof window.ouvrirPageOMNI === "function") {
        const destination = item.type === "game" ? "game-" + item.id : (item.anchor || "");
        window.ouvrirPageOMNI(item.tab, destination);
      } else {
        if (typeof window.switchTab === "function") window.switchTab(item.tab);
        if (item.type === "game" && typeof window.ouvrirMiniJeu === "function") {
          window.ouvrirMiniJeu(item.id);
        } else if (item.anchor) {
          const target = document.getElementById(item.anchor);
          if (target && typeof target.scrollIntoView === "function") target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
      input.blur();
    }

    function setActive(nextIndex) {
      if (!currentResults.length) return;
      activeIndex = (nextIndex + currentResults.length) % currentResults.length;
      const options = [...results.querySelectorAll('[role="option"]')];
      options.forEach((option, index) => option.setAttribute("aria-selected", String(index === activeIndex)));
      const active = options[activeIndex];
      if (active) {
        input.setAttribute("aria-activedescendant", active.id);
        active.scrollIntoView({ block: "nearest" });
      }
    }

    function render() {
      const query = input.value;
      results.replaceChildren();
      currentResults = searchCatalog(query, 8);
      activeIndex = -1;
      if (!normalizeText(query)) {
        hideResults();
        status.textContent = "Recherche locale : rien n'est envoyé à un service externe.";
        return;
      }
      if (!currentResults.length) {
        hideResults();
        status.textContent = "Aucun résultat pour cette recherche.";
        return;
      }
      currentResults.forEach((item, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "omni-global-search-result";
        button.id = "omni-global-search-option-" + index;
        button.setAttribute("role", "option");
        button.setAttribute("aria-selected", "false");
        const icon = document.createElement("span");
        icon.className = "omni-global-search-result-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = item.icon;
        const copy = document.createElement("span");
        copy.className = "omni-global-search-result-copy";
        const title = document.createElement("strong");
        title.textContent = item.title;
        const description = document.createElement("small");
        description.textContent = item.description;
        copy.append(title, description);
        const kind = document.createElement("small");
        kind.className = "omni-global-search-result-kind";
        kind.textContent = item.type === "game" ? "JEU" : item.type === "anchor" ? "RACCOURCI" : "PAGE";
        button.append(icon, copy, kind);
        button.addEventListener("click", () => choose(item));
        button.addEventListener("pointermove", () => setActive(index));
        results.append(button);
      });
      results.hidden = false;
      input.setAttribute("aria-expanded", "true");
      status.textContent = currentResults.length + " résultat" + (currentResults.length > 1 ? "s" : "") + " trouvé" + (currentResults.length > 1 ? "s" : "") + ". Utilise les flèches pour naviguer.";
    }

    input.addEventListener("input", render);
    input.addEventListener("keydown", event => {
      if (event.key === "ArrowDown" && currentResults.length) {
        event.preventDefault();
        setActive(activeIndex + 1);
      } else if (event.key === "ArrowUp" && currentResults.length) {
        event.preventDefault();
        setActive(activeIndex < 0 ? currentResults.length - 1 : activeIndex - 1);
      } else if (event.key === "Enter" && activeIndex >= 0 && currentResults[activeIndex]) {
        event.preventDefault();
        choose(currentResults[activeIndex]);
      } else if (event.key === "Escape") {
        input.value = "";
        render();
        hideResults();
      }
    });
    clear.addEventListener("click", () => {
      input.value = "";
      render();
      input.focus();
    });
    document.addEventListener("click", event => {
      if (!root.contains(event.target)) hideResults();
    });
  }

  window.OMNI_GLOBAL_SEARCH_API = Object.freeze({
    version: 1,
    catalog: Object.freeze(CATALOG.map(item => Object.freeze({ ...item }))),
    normalizeText,
    searchCatalog
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
