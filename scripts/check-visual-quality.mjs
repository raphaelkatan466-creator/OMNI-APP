import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OMNI_GAME_META, OMNI_PAGE_META, buildStandaloneSite } from "./build-pages.mjs";

const shell = readFileSync("templates/site-shell.html", "utf8");
const polish = readFileSync("assets/css/omni-visual-polish.css", "utf8");
const script = readFileSync("assets/js/script.js", "utf8");
const arcade = readFileSync("pages/arcade.html", "utf8");
const delightCss = readFileSync("assets/css/omni-delight.css", "utf8");
const delightJs = readFileSync("assets/js/omni-delight.js", "utf8");
const home = readFileSync("pages/home.html", "utf8");
const featuredArtCss = readFileSync("assets/css/style.css", "utf8");

assert.ok(shell.includes('href="./assets/css/style.css"'), "La feuille de style principale doit être chargée depuis assets/css.");
assert.ok(shell.includes('src="./assets/js/script.js"'), "Le moteur principal doit être chargé depuis assets/js.");
assert.ok(shell.includes('href="./assets/css/omni-visual-polish.css"'), "La finition globale doit être chargée sur toutes les pages.");
assert.ok(polish.includes('"Apple Color Emoji"') && polish.includes('"Noto Color Emoji"'), "Les emojis doivent disposer de polices de secours.");
assert.ok(delightCss.includes(".omni-emoji") && delightCss.includes('"Twemoji Mozilla"'), "Les emojis doivent être normalisés avec plusieurs polices de secours.");
assert.ok(delightJs.includes("EMOJI_PATTERN") && delightJs.includes("wrapEmojiTextNode"), "Les emojis des contenus dynamiques doivent être fiabilisés.");
assert.ok(delightJs.includes('addEventListener("error"') && delightJs.includes("showImageFallback"), "Les images cassées doivent afficher une illustration de remplacement.");
assert.ok(delightJs.includes("omni-tilt-x") && delightJs.includes("omni-tilt-y"), "Les cartes doivent disposer d’un éclairage interactif.");
assert.ok(shell.includes('href="./assets/css/omni-delight.css"') && shell.includes('<script src="./assets/js/omni-delight.js"></script>'), "La couche graphique globale doit être chargée sur toutes les pages.");
assert.ok(delightCss.includes("@media (prefers-reduced-motion: reduce)") && delightCss.includes("body.omni-reduce-motion"), "Les nouveaux effets doivent respecter la réduction des animations.");
assert.ok(polish.includes("font-size: clamp(12px, 1vw, 13px) !important"), "Les libellés de navigation doivent être lisibles.");
assert.ok(polish.includes("font-size: 12px !important") && polish.includes("font-size: 14px !important"), "Les titres et liens des groupes Plus doivent être lisibles.");
assert.ok(polish.includes("object-fit: cover;") && polish.includes("img,") && polish.includes("max-width: 100%;"), "Les images et médias doivent être responsive et correctement cadrés.");
assert.ok(polish.includes("[hidden] { display: none !important; }"), "Les panneaux et médias masqués doivent rester masqués.");
assert.ok(polish.includes("outline: 3px solid #8cecff"), "Les commandes doivent conserver un focus clavier visible.");
assert.ok(!arcade.includes('id="omni-game-stage"'), "Arcade doit rester un catalogue, sans les panneaux de jeux.");
assert.equal(Object.keys(OMNI_PAGE_META).length, 19, "Les dix-neuf rubriques doivent être conservées.");
assert.equal(Object.keys(OMNI_GAME_META).length, 16, "Les seize jeux doivent avoir leurs pages dédiées.");
assert.ok(script.includes("const OMNI_GAME_ROUTES = Object.freeze({") && script.includes("dedicatedGameId") && script.includes("OMNI_GAME_ROUTES[nom]"), "La navigation doit reconnaître les pages de jeux.");
assert.ok(script.includes('const snakeCtx = snakeCanvas ? snakeCanvas.getContext("2d") : null;'), "Les scripts globaux doivent fonctionner sans canvas Snake.");
assert.ok(script.includes("if (snakeCanvas) {") && script.includes('snakeCanvas.addEventListener("pointerdown"'), "Les commandes tactiles Snake doivent être attachées seulement si le canvas existe.");
assert.ok(script.includes('image.alt="Photo de profil personnalisée"') && script.includes('image.alt=photo.name || "Photo de la galerie"'), "Les images personnelles doivent avoir un texte alternatif.");
assert.ok(script.includes('icone.setAttribute("d"') && !script.includes('icone.textContent = emoji;'), "Les illustrations de dilemmes doivent rester visibles même sans police emoji intégrée au SVG.");

const imageFiles = [
  ...Object.keys(OMNI_PAGE_META).map(id => "pages/" + id + ".html"),
  ...Object.keys(OMNI_GAME_META).map(id => "pages/games/" + id + ".html")
];
const featuredArtworkFiles = [
  "assets/images/omni-feature-arcade.svg",
  "assets/images/omni-feature-pizza.svg",
  "assets/images/omni-feature-cards.svg"
];
const featuredImages = home.match(/<img\b[^>]*class="omni-feature-image"[^>]*>/g) || [];
assert.equal(featuredImages.length, 3, "Les trois cartes À LA UNE doivent intégrer trois illustrations locales.");
assert.ok(home.indexOf('class="omni-featured"') > home.indexOf('class="omni-hero"'), "À LA UNE doit rester immédiatement après le bloc Joue. Crée. Explore.");
assert.ok(featuredArtCss.includes(".omni-feature-art .omni-feature-image") && featuredArtCss.includes("object-fit: cover;"), "Les images À LA UNE doivent être visibles et correctement cadrées.");
assert.ok(featuredArtCss.includes("@media (prefers-reduced-motion: reduce)") && featuredArtCss.includes(".omni-feature-card:hover .omni-feature-image"), "Le zoom des images doit respecter le réglage de réduction des animations.");
for (const file of featuredArtworkFiles) {
  const svg = readFileSync(file, "utf8");
  assert.match(svg, /^<svg\b/, "Illustration SVG invalide : " + file);
  assert.match(svg, /viewBox="0 0 960 560"/, "Ratio d’illustration inattendu : " + file);
  assert.ok(!/<script\b|<foreignObject\b|(?:href|src)="https?:/i.test(svg), "Les illustrations doivent rester des fichiers SVG locaux sans contenu actif ni ressource distante : " + file);
}
for (const file of imageFiles) {
  const markup = readFileSync(file, "utf8");
  const images = markup.match(/<img\b[^>]*>/gi) || [];
  for (const image of images) {
    assert.match(image, /\balt=["'][^"']+["']/i, "Chaque image HTML doit avoir une description alternative : " + file);
  }
}

const generated = buildStandaloneSite();
assert.equal(generated.length, 35, "Le build doit publier 19 pages et 16 pages de mini-jeux.");
const builtHome = readFileSync("dist/index.html", "utf8");
assert.equal((builtHome.match(/class="omni-feature-image"/g) || []).length, 3, "La page d’accueil construite doit conserver les trois images À LA UNE.");
for (const file of featuredArtworkFiles) {
  assert.equal(readFileSync("dist/" + file, "utf8"), readFileSync(file, "utf8"), "Le build doit copier l’illustration " + file + " sans la perdre.");
}
for (const [id, meta] of Object.entries(OMNI_GAME_META)) {
  const built = readFileSync("dist/" + meta.file, "utf8");
  assert.ok(built.includes('data-omni-game-page="' + id + '"'), "La page générée doit reconnaître le jeu " + id + ".");
  assert.ok(built.includes('id="omni-game-' + id + '"'), "Le contenu de " + id + " doit être isolé dans sa page.");
  const rootIds = [...built.matchAll(/<section id="page-([a-z0-9-]+)"/g)].map(match => match[1]);
  assert.deepEqual(rootIds, ["arcade"], "Une page de mini-jeu doit contenir uniquement son écran Arcade.");
  for (const otherId of Object.keys(OMNI_GAME_META)) {
    if (otherId === id) continue;
    assert.ok(!built.includes('id="omni-game-' + otherId + '"'), "La page " + id + " ne doit pas embarquer le jeu " + otherId + ".");
  }
}
console.log("OMNI-APP : 19 rubriques, 16 pages de jeux, textes, emojis, images et navigation vérifiés.");
