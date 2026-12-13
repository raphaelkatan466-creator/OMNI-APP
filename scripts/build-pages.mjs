import {
  cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync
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

const BASE_URL = "https://raphaelkatan466-creator.github.io/OMNI-APP/";
const PLACEHOLDER = "<!-- OMNI_PAGE_CONTENT -->";

function setSectionActive(markup, id) {
  const expression = new RegExp(String.raw`(<section\\b(?=[^>]*\\bid=["']page-${id}["'])[^>]*>)`, "i");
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

export function createSitemap() {
  const urls = Object.values(OMNI_PAGE_META).map(meta => ({
    url: meta.file === "index.html" ? BASE_URL : BASE_URL + meta.file,
    priority: meta.file === "index.html" ? "1.0" : "0.7"
  }));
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
  const documents = createPageDocuments(shell, pageSources);

  if (existsSync(outputDir)) rmSync(outputDir, { recursive: true, force: true });
  mkdirSync(outputDir, { recursive: true });

  cpSync(sourceRoot, outputDir, {
    recursive: true,
    filter: source => {
      const absolute = path.resolve(source);
      if (absolute === outputDir || absolute.startsWith(outputDir + path.sep)) return false;
      const relative = path.relative(sourceRoot, absolute);
      if (!relative) return true;
      const first = relative.split(path.sep)[0];
      return ![".git", ".github", "node_modules", "dist", "pages", "templates", "scripts", "supabase"].includes(first);
    }
  });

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
