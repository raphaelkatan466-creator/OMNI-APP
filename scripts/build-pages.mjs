import {
  cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const OMNI_PAGE_META = Object.freeze({
  home: { file: "index.html", title: "OMNI-APP — Ton univers de jeux et de créativité", description: "Découvre OMNI-APP : mini-jeux, arcade, Pizza Clicker, cartes à collectionner et outils créatifs gratuits dans ton navigateur." },
  profile: { file: "profile.html", title: "Mon profil — OMNI-APP", description: "Gère ton identité OMNI, ton compte, ta galerie et tes sauvegardes." },
  progression: { file: "progression.html", title: "Progression — OMNI-APP", description: "Retrouve tes missions, défis, niveaux, trophées et records personnels." },
  clicker: { file: "clicker.html", title: "Pizza Clicker — OMNI-APP", description: "Joue à Pizza Clicker, améliore ta production et retrouve ta progression." },
  cards: { file: "cards.html", title: "Cartes rares — OMNI-APP", description: "Découvre, collectionne et consulte tes cartes cosmiques OMNI." },
  arcade: { file: "arcade.html", title: "Arcade — OMNI-APP", description: "Explore les mini-jeux OMNI, retrouve tes favoris et lance une partie." },
  pets: { file: "pets.html", title: "Cyber-Bot — OMNI-APP", description: "Découvre le compagnon numérique Cyber-Bot en mode démonstration." },
  sandbox: { file: "sandbox.html", title: "Créatif & Chill — OMNI-APP", description: "Crée, dessine et expérimente avec les outils créatifs OMNI." },
  community: { file: "community.html", title: "Communauté — OMNI-APP", description: "Espace communautaire OMNI, protégé jusqu'à validation complète de la modération." },
  dilemme: { file: "dilemme.html", title: "Dilemmes — OMNI-APP", description: "Découvre des questions et dilemmes pour choisir et comparer les options." },
  capsule: { file: "capsule.html", title: "Capsule temporelle — OMNI-APP", description: "Écris des messages à redécouvrir plus tard avec la capsule temporelle." },
  secrets: { file: "secrets.html", title: "Carnet personnel — OMNI-APP", description: "Retrouve tes notes personnelles conservées sur ton appareil." },
  vent: { file: "vent.html", title: "Anti-Stress — OMNI-APP", description: "Fais une pause avec les petits outils de détente OMNI." },
  shop: { file: "shop.html", title: "Boutique — OMNI-APP", description: "Explore les cosmétiques, avatars, thèmes et effets OMNI." },
  codex: { file: "codex.html", title: "Codex OMNI — OMNI-APP", description: "Consulte tes découvertes, objets et secrets dans le Codex OMNI." },
  wheel: { file: "wheel.html", title: "Roue OMNI — OMNI-APP", description: "Retrouve la roue OMNI et ses récompenses virtuelles gratuites." },
  points: { file: "points.html", title: "Points OMNI — OMNI-APP", description: "Consulte ton solde Points OMNI et l'historique de tes opérations." },
  universe: { file: "universe.html", title: "Univers OMNI — OMNI-APP", description: "Explore la carte interactive, les mondes et les lieux OMNI." },
  notifications: { file: "notifications.html", title: "Notifications — OMNI-APP", description: "Consulte tes notifications, ton historique et tes préférences locales." }
});


export const OMNI_GAME_META = Object.freeze({
  "2048": { file: "2048.html", title: "2048 Cyber — Arcade OMNI", description: "Combine les tuiles dans 2048 Cyber." },
  "simon": { file: "simon.html", title: "Simon Says — Arcade OMNI", description: "Joue à Simon Says : mémorise et reproduis les séquences lumineuses." },
  "snake": { file: "snake.html", title: "Snake Cyber — Arcade OMNI", description: "Joue à Snake Cyber et améliore ton record personnel." },
  "memory": { file: "memory.html", title: "Memory Matrix — Arcade OMNI", description: "Retrouve les paires cachées dans Memory Matrix." },
  "reflex": { file: "reflexe.html", title: "Réflexe Néon — Arcade OMNI", description: "Teste ton temps de réaction avec Réflexe Néon." },
  "pong": { file: "pong.html", title: "Pong Neon — Arcade OMNI", description: "Affronte l'ordinateur dans Pong Neon." },
  "morpion": { file: "morpion.html", title: "Morpion Cyber — Arcade OMNI", description: "Aligne trois symboles dans Morpion Cyber." },
  "space": { file: "space-dodger.html", title: "Space Dodger — Arcade OMNI", description: "Évite les obstacles dans Space Dodger." },
  "quiz": { file: "quiz.html", title: "Quiz Cyber — Arcade OMNI", description: "Teste tes connaissances dans Quiz Cyber." },
  "word": { file: "mot-mystere.html", title: "Mot Mystère — Arcade OMNI", description: "Trouve le mot secret dans Mot Mystère." },
  "maze": { file: "labyrinthe.html", title: "Labyrinthe Cyber — Arcade OMNI", description: "Trouve la sortie du Labyrinthe Cyber." },
  "math": { file: "calcul-mental.html", title: "Calcul Mental — Arcade OMNI", description: "Résous les opérations du Calcul Mental." },
  "logic": { file: "puzzle-logique.html", title: "Puzzle Logique — Arcade OMNI", description: "Résous les grilles du Puzzle Logique." },
  "slide": { file: "puzzle-glissant.html", title: "Puzzle Glissant — Arcade OMNI", description: "Range les tuiles avec le Puzzle Glissant." },
  "memory-pro": { file: "memory-galaxy.html", title: "Memory Galaxy — Arcade OMNI", description: "Retrouve les paires cosmiques dans Memory Galaxy." },
  "minesweeper": { file: "demineur.html", title: "Démineur Cyber — Arcade OMNI", description: "Repère les anomalies dans une grille de réflexion cyber." },
});

const BASE_URL = "https://raphaelkatan466-creator.github.io/OMNI-APP/";
const PLACEHOLDER = "<!-- OMNI_PAGE_CONTENT -->";

function setSectionActive(markup, id) {
  const expression = new RegExp(String.raw`(<section\b(?=[^>]*\bid=["']page-${id}["'])[^>]*>)`, "i");
  return markup.replace(expression, opening => {
    const classMatch = opening.match(/\bclass=(["'])(.*?)\1/i);
    const names = classMatch ? classMatch[2].split(/\s+/).filter(Boolean) : ["page"];
    const clean = names.filter(name => name !== "active");
    if (!clean.includes("page")) clean.unshift("page");
    clean.push("active");
    const replacement = 'class="' + clean.join(" ") + '"';
    if (classMatch) return opening.replace(classMatch[0], replacement);
    return opening.replace(/>$/, " " + replacement + ">");
  });
}

function setNavigationState(markup, id) {
  const primary = new Set(["home", "clicker", "arcade", "community"]);
  let result = markup.replace(/<button\b[^>]*>/gi, opening => {
    const match = opening.match(/\bid=["']btn-([a-z0-9-]+)["']/i);
    if (!match) return opening;
    const target = match[1];
    const classMatch = opening.match(/\bclass=(["'])(.*?)\1/i);
    const names = classMatch ? classMatch[2].split(/\s+/).filter(Boolean) : [];
    const clean = names.filter(name => name !== "active");
    if (target === id) clean.push("active");
    let updated = classMatch
      ? opening.replace(classMatch[0], 'class="' + clean.join(" ") + '"')
      : opening.replace(/>$/, ' class="' + clean.join(" ") + '">');
    updated = updated.replace(/\saria-current=(["'])page\1/gi, "");
    if (target === id) updated = updated.replace(/>$/, ' aria-current="page">');
    return updated;
  });

  result = result.replace(/<summary\b[^>]*class=(["'])([^"']*more-toggle[^"']*)\1[^>]*>/i, opening => {
    const match = opening.match(/class=(["'])(.*?)\1/i);
    const classes = match[2].split(/\s+/).filter(name => name && name !== "active");
    if (!primary.has(id)) classes.push("active");
    let updated = opening.replace(match[0], 'class="' + classes.join(" ") + '"');
    updated = updated.replace(/\saria-current=(["'])page\1/gi, "");
    if (!primary.has(id)) updated = updated.replace(/>$/, ' aria-current="page">');
    return updated;
  });

  return result;
}

function updatePageMetadata(markup, id, meta) {
  const url = id === "home" ? BASE_URL : BASE_URL + meta.file;
  let result = markup;
  result = result.replace(/<title>[\s\S]*?<\/title>/i, "<title>" + meta.title + "</title>");
  result = result.replace(/<meta name="description" content="[^"]*">/i, '<meta name="description" content="' + meta.description + '">');
  result = result.replace(/<link rel="canonical" href="[^"]*">/i, '<link rel="canonical" href="' + url + '">');
  result = result.replace(/<meta property="og:url" content="[^"]*">/i, '<meta property="og:url" content="' + url + '">');
  result = result.replace(/<meta property="og:title" content="[^"]*">/i, '<meta property="og:title" content="' + meta.title + '">');
  result = result.replace(/<meta property="og:description" content="[^"]*">/i, '<meta property="og:description" content="' + meta.description + '">');
  result = result.replace(/<meta name="twitter:title" content="[^"]*">/i, '<meta name="twitter:title" content="' + meta.title + '">');
  result = result.replace(/<meta name="twitter:description" content="[^"]*">/i, '<meta name="twitter:description" content="' + meta.description + '">');
  return result;
}

function assertPageSource(fragment, id) {
  const pageIds = [...fragment.matchAll(/<section\b[^>]*\bid=["']page-([a-z0-9-]+)["']/gi)].map(match => match[1]);
  if (pageIds.length !== 1 || pageIds[0] !== id) {
    throw new Error("La source pages/" + id + ".html doit contenir exactement la section page-" + id + ".");
  }
  return fragment.trim();
}

export function createPageDocuments(shell, pageSources) {
  if (typeof shell !== "string" || !shell.includes(PLACEHOLDER)) {
    throw new Error("Le modèle partagé doit contenir exactement le marqueur " + PLACEHOLDER);
  }
  const documents = {};
  const expected = Object.keys(OMNI_PAGE_META);

  for (const id of expected) {
    const fragment = assertPageSource(pageSources[id] || "", id);
    const meta = OMNI_PAGE_META[id];
    let document = shell.replace(PLACEHOLDER, setSectionActive(fragment, id));
    document = setNavigationState(document, id);
    document = updatePageMetadata(document, id, meta);
    documents[meta.file] = document;
  }

  return documents;
}


function assertGamePanel(fragment, id) {
  const panelIds = [...fragment.matchAll(/<div\b[^>]*\bid=["'](omni-game-[^"']+)["'][^>]*>/gi)].map(match => match[1]);
  if (panelIds.length !== 1 || panelIds[0] !== "omni-game-" + id) {
    throw new Error("La source pages/games/" + id + ".html doit contenir exactement le panneau omni-game-" + id + ".");
  }
  return fragment.trim();
}

export function createGameDocuments(shell, gameSources) {
  if (typeof shell !== "string" || !shell.includes(PLACEHOLDER)) {
    throw new Error("Le modèle partagé doit contenir exactement le marqueur " + PLACEHOLDER);
  }
  const documents = {};
  for (const [id, meta] of Object.entries(OMNI_GAME_META)) {
    const panel = assertGamePanel(gameSources[id] || "", id);
    const page = [
      '<section id="page-arcade" class="page active omni-arcade-page omni-arcade-game-page" data-omni-game-page="' + id + '">',
      '  <div class="omni-arcade-game-intro">',
      '    <p class="omni-arcade-eyebrow"><span class="omni-arcade-online-dot" aria-hidden="true"></span> OMNI ARCADE — EXPÉRIENCE DÉDIÉE</p>',
      '    <p class="omni-arcade-subtitle">Un mini-jeu, une page. Retrouve les commandes et tes records ici.</p>',
      '  </div>',
      '  <div id="omni-arcade-menu" class="omni-arcade-menu" hidden></div>',
      '  <div id="omni-game-stage" class="omni-game-stage">',
      '    <button class="omni-back-button" type="button" onclick="retourMenuArcade()"><span class="omni-back-arrow" aria-hidden="true">←</span><span>RETOUR À L’ARCADE</span></button>',
      panel,
      '  </div>',
      '</section>'
    ].join("\n");
    let document = shell.replace(PLACEHOLDER, page);
    document = setNavigationState(document, "arcade");
    document = updatePageMetadata(document, id, meta);
    documents[meta.file] = document;
  }
  return documents;
}

export function createSitemap() {
  const urls = Object.values(OMNI_PAGE_META).map(meta => ({
    url: meta.file === "index.html" ? BASE_URL : BASE_URL + meta.file,
    priority: meta.file === "index.html" ? "1.0" : "0.7"
  }));
  for (const meta of Object.values(OMNI_GAME_META)) urls.push({ url: BASE_URL + meta.file, priority: "0.5" });
  urls.push({ url: BASE_URL + "privacy.html", priority: "0.3" });
  const entries = urls.map(item =>
    "  <url>\n    <loc>" + item.url + "</loc>\n    <changefreq>monthly</changefreq>\n    <priority>" + item.priority + "</priority>\n  </url>"
  );
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries.join("\n") + "\n</urlset>\n";
}

export function buildStandaloneSite(options = {}) {
  const sourceRoot = path.resolve(options.sourceRoot || process.cwd());
  const outputDir = path.resolve(options.outputDir || path.join(sourceRoot, "dist"));
  if (outputDir === sourceRoot || outputDir.startsWith(sourceRoot + path.sep) === false) {
    throw new Error("Le répertoire de sortie doit être un sous-dossier distinct du projet.");
  }

  const shell = readFileSync(path.join(sourceRoot, "templates", "site-shell.html"), "utf8");
  const pageSources = {};
  for (const id of Object.keys(OMNI_PAGE_META)) {
    pageSources[id] = readFileSync(path.join(sourceRoot, "pages", id + ".html"), "utf8");
  }
  const gameSources = {};
  for (const id of Object.keys(OMNI_GAME_META)) {
    gameSources[id] = readFileSync(path.join(sourceRoot, "pages", "games", id + ".html"), "utf8");
  }
  const documents = { ...createPageDocuments(shell, pageSources), ...createGameDocuments(shell, gameSources) };

  if (existsSync(outputDir)) rmSync(outputDir, { recursive: true, force: true });
  mkdirSync(outputDir, { recursive: true });

  const excludedEntries = new Set([
    ".git", ".github", "node_modules", "dist", "pages", "templates", "scripts", "supabase", "docs"
  ]);
  for (const entry of readdirSync(sourceRoot, { withFileTypes: true })) {
    if (excludedEntries.has(entry.name)) continue;
    const source = path.join(sourceRoot, entry.name);
    const destination = path.join(outputDir, entry.name);
    cpSync(source, destination, { recursive: entry.isDirectory() });
  }

  for (const [file, document] of Object.entries(documents)) {
    writeFileSync(path.join(outputDir, file), document, "utf8");
  }
  writeFileSync(path.join(outputDir, "sitemap.xml"), createSitemap(), "utf8");
  return Object.keys(documents);
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  const files = buildStandaloneSite();
  console.log("OMNI-APP : " + files.length + " pages HTML autonomes générées dans dist/.");
  console.log("Navigation commune conservée ; les fonctionnalités existantes restent dans leurs rubriques dédiées.");
}
