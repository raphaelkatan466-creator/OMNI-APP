(() => {
  "use strict";
  const STORAGE_KEY = "omni_universe_visited_v1";
  const ZONES = Object.freeze([
    { id:"home", tab:"home", name:"Portail central", icon:"🏠", region:"Noyau", description:"Le point de départ de ton aventure OMNI." },
    { id:"profile", tab:"profile", name:"Mon profil", icon:"👤", region:"Quartier personnel", description:"Gère ton identité, ton compte cloud, ta galerie et tes sauvegardes." },
    { id:"progression", tab:"progression", name:"Centre de progression", icon:"🏆", region:"Observatoire", description:"Retrouve tes missions, trophées, défis, niveaux et records." },
    { id:"clicker", tab:"clicker", name:"Four cosmique", icon:"🍕", region:"Quartier gourmand", description:"Développe ton empire pizza et tes améliorations." },
    { id:"arcade", tab:"arcade", name:"Arcade Nexus", icon:"🕹️", region:"District ludique", description:"Explore les mini-jeux, puzzles et défis." },
    { id:"cards", tab:"cards", name:"Archives stellaires", icon:"🎴", region:"Musée", description:"Découvre les cartes et leurs collections." },
    { id:"sandbox", tab:"sandbox", name:"Atelier créatif", icon:"🎨", region:"Atelier", description:"Dessine, construis et expérimente." },
    { id:"pets", tab:"pets", name:"Dôme Cyber-Bot", icon:"🤖", region:"Laboratoire", description:"Retrouve ton compagnon en mode démonstration." },
    { id:"community", tab:"community", name:"Place communautaire", icon:"🌐", region:"Place publique", description:"Un espace social avec accès et protections contrôlés." },
    { id:"dilemme", tab:"dilemme", name:"Carrefour des choix", icon:"⚖️", region:"Croisée des chemins", description:"Découvre les dilemmes et leurs thèmes." },
    { id:"capsule", tab:"capsule", name:"Capsules temporelles", icon:"⏳", region:"Observatoire du temps", description:"Consulte tes capsules personnelles." },
    { id:"secrets", tab:"secrets", name:"Carnet personnel", icon:"📓", region:"Archives privées", description:"Retrouve tes notes et rappels personnels." },
    { id:"vent", tab:"vent", name:"Jardin du calme", icon:"🌿", region:"Zone de pause", description:"Profite des outils de pause et de détente." },
    { id:"shop", tab:"shop", name:"Marché cosmique", icon:"🛍️", region:"Marché", description:"Gère tes cosmétiques, souhaits et tenues." },
    { id:"codex", tab:"codex", name:"Grande bibliothèque", icon:"📖", region:"Archives", description:"Consulte tes découvertes et ton Codex." },
    { id:"wheel", tab:"wheel", name:"Station orbitale", icon:"🎡", region:"Orbite", description:"Retrouve la roue de récompenses virtuelle." },
    { id:"points", tab:"points", name:"Observatoire des étoiles", icon:"⭐", region:"Observatoire", description:"Consulte le solde et l'historique des Points OMNI." },
    { id:"notifications", tab:"notifications", name:"Centre des alertes", icon:"🔔", region:"Réseau", description:"Consulte tes notifications et règle leur affichage." }
  ]);

  function normalizeVisited(raw) {
    let candidate = raw;
    if (typeof candidate === "string") {
      try { candidate = JSON.parse(candidate); } catch { candidate = []; }
    }
    if (!Array.isArray(candidate)) return [];
    const allowed = new Set(ZONES.map(zone => zone.tab));
    return [...new Set(candidate.filter(tab => typeof tab === "string" && allowed.has(tab)))];
  }
  function createSnapshot(raw) {
    const visited = normalizeVisited(raw);
    const visitedSet = new Set(visited);
    return {
      total: ZONES.length,
      visited: visited.length,
      percentage: Math.round(visited.length / ZONES.length * 100),
      zones: ZONES.map(zone => ({ ...zone, visited: visitedSet.has(zone.tab) }))
    };
  }
  function readVisited() {
    try { return normalizeVisited(window.localStorage.getItem(STORAGE_KEY)); }
    catch (error) {
      console.warn("OMNI Univers : historique local indisponible.", error);
      return [];
    }
  }
  function writeVisited(visited) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeVisited(visited)));
      return true;
    } catch (error) {
      console.warn("OMNI Univers : impossible d'enregistrer l'exploration.", error);
      return false;
    }
  }

  let visited = [];
  let initialized = false;
  let statusNode = null;
  let gridNode = null;
  let countNode = null;
  let progressNode = null;
  let percentNode = null;
  function setStatus(message) {
    if (statusNode) statusNode.textContent = message;
  }
  function navigate(tab) {
    if (typeof window.switchTab === "function") window.switchTab(tab);
  }
  function render() {
    if (!gridNode) return;
    const snapshot = createSnapshot(visited);
    gridNode.replaceChildren();
    snapshot.zones.forEach((zone, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "omni-universe-zone" + (zone.visited ? " is-visited" : "");
      button.dataset.omniUniverseZone = zone.id;
      button.setAttribute("aria-label", zone.name + ", " + zone.region + (zone.visited ? ", déjà exploré" : ", non exploré"));
      const marker = document.createElement("span");
      marker.className = "omni-universe-zone-marker";
      marker.setAttribute("aria-hidden", "true");
      marker.textContent = zone.icon;
      const copy = document.createElement("span");
      copy.className = "omni-universe-zone-copy";
      const title = document.createElement("strong");
      title.textContent = zone.name;
      const region = document.createElement("small");
      region.textContent = zone.region;
      const description = document.createElement("span");
      description.className = "omni-universe-zone-description";
      description.textContent = zone.description;
      copy.append(title, region, description);
      const state = document.createElement("span");
      state.className = "omni-universe-zone-state";
      state.textContent = zone.visited ? "✓ Exploré" : "À découvrir";
      button.append(marker, copy, state);
      button.style.setProperty("--omni-universe-index", String(index));
      button.addEventListener("click", () => {
        setStatus("Ouverture de « " + zone.name + " »…");
        navigate(zone.tab);
      });
      gridNode.appendChild(button);
    });
    if (countNode) countNode.textContent = snapshot.visited + " / " + snapshot.total + " mondes";
    if (percentNode) percentNode.textContent = snapshot.percentage + "%";
    if (progressNode) progressNode.style.width = snapshot.percentage + "%";
  }
  function recordVisit(tab) {
    if (!ZONES.some(zone => zone.tab === tab) || visited.includes(tab)) return;
    visited = [tab, ...visited];
    if (writeVisited(visited)) {
      render();
      const zone = ZONES.find(item => item.tab === tab);
      setStatus("Lieu découvert : « " + zone.name + " ». Ton exploration est conservée sur cet appareil.");
    } else {
      visited = visited.filter(item => item !== tab);
      setStatus("Le lieu est ouvert, mais son statut d’exploration n’a pas pu être enregistré localement.");
    }
  }
  function installNavigationTracker() {
    const original = window.ouvrirPageOMNI;
    if (typeof original !== "function" || original.__omniUniverseWrapped) return;
    const wrapped = function (tabId) {
      const result = original.apply(this, arguments);
      if (result) recordVisit(tabId);
      return result;
    };
    wrapped.__omniUniverseWrapped = true;
    window.ouvrirPageOMNI = wrapped;
  }
  function initialize() {
    if (initialized) return;
    initialized = true;
    gridNode = document.getElementById("omni-universe-zones");
    countNode = document.getElementById("omni-universe-count");
    percentNode = document.getElementById("omni-universe-percent");
    progressNode = document.getElementById("omni-universe-progress");
    statusNode = document.getElementById("omni-universe-status");
    visited = readVisited();
    installNavigationTracker();
    const activePage = document.querySelector("main.content .page.active");
    const activeTab = activePage && activePage.id.startsWith("page-") ? activePage.id.slice(5) : "";
    if (activeTab) recordVisit(activeTab);
    const page = document.getElementById("page-universe");
    if (!page) return;
    const reset = document.getElementById("omni-universe-reset");
    if (!gridNode || !countNode || !percentNode || !progressNode || !statusNode || !reset) return;
    render();
    reset.addEventListener("click", () => {
      const previous = visited;
      visited = [];
      if (writeVisited(visited)) {
        render();
        setStatus("Carte réinitialisée. Les sauvegardes des jeux et les collections n’ont pas été modifiées.");
      } else {
        visited = previous;
        render();
        setStatus("Impossible de réinitialiser la carte sur cet appareil.");
      }
    });
    setStatus("Choisis un lieu pour commencer ton exploration. Aucun point ou achat n’est nécessaire.");
  }

  window.OMNI_UNIVERSE_API = Object.freeze({
    version: 1,
    storageKey: STORAGE_KEY,
    zones: ZONES,
    normalizeVisited,
    createSnapshot
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();
