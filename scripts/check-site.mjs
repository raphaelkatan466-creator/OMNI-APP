import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { OMNI_PAGE_META, OMNI_GAME_META, buildStandaloneSite } from "./build-pages.mjs";

const requiredFiles = [
  "index.html", "privacy.html", "assets/css/style.css", "assets/js/script.js", "assets/js/omni-platform.js", "supabase/migrations/20261212155301_omni_message_url_validation_fix.sql", "supabase/migrations/20261212155432_omni_realtime_reactions_notifications.sql", "supabase/migrations/20261213210439_omni_private_profile_default.sql", "supabase/migrations/20261212150124_omni_platform_v1.sql", "supabase/migrations/20261212150336_omni_platform_hardening.sql", "supabase/migrations/20261212150442_omni_community_admin_gate.sql", "supabase/migrations/20261212151303_omni_staff_and_friend_notifications.sql", "supabase/migrations/20261212151321_omni_message_update_policy_consolidation.sql", "supabase/migrations/20261212152323_omni_index_and_private_member_rows.sql", "supabase/migrations/20261212152424_omni_restrict_system_rls_event_helper.sql", "supabase/migrations/20261214180113_omni_reactions_follow_message_visibility.sql", "docs/backend-setup.md", "assets/js/dilemmes.js", "assets/css/omni-enhancements.css", "assets/js/omni-enhancements.js", "assets/css/omni-world-themes.css", "assets/js/omni-world-themes.js", "assets/css/omni-arcade-discovery.css", "assets/js/omni-arcade-discovery.js", "assets/css/omni-achievements.css", "assets/js/omni-achievements.js", "assets/css/omni-word-game.css", "assets/js/omni-word-game.js", "assets/css/omni-maze-game.css", "assets/js/omni-maze-game.js", "assets/css/omni-global-search.css", "assets/js/omni-global-search.js", "assets/css/omni-home-dashboard.css", "assets/js/omni-home-dashboard.js", "assets/css/omni-activity-feed.css", "assets/js/omni-activity-feed.js", "assets/css/omni-math-game.css", "assets/js/omni-math-game.js", "assets/css/omni-shop-wishlist.css", "assets/js/omni-shop-wishlist.js", "assets/css/omni-profile-preview.css", "assets/js/omni-profile-preview.js", "assets/css/omni-accessibility.css", "assets/js/omni-accessibility.js", "assets/css/omni-arcade-guides.css", "assets/js/omni-arcade-guides.js", "assets/css/omni-saved-outfits.css", "assets/js/omni-saved-outfits.js", "assets/css/omni-shop-history.css", "assets/js/omni-shop-history.js", "assets/css/omni-points-ledger.css", "assets/js/omni-points-ledger.js", "assets/css/omni-rewards-history.css", "assets/js/omni-rewards-history.js", "assets/css/omni-motion.css", "assets/js/omni-motion.js", "assets/css/omni-visual-modes.css", "assets/css/omni-logic-game.css", "assets/js/omni-logic-game.js", "assets/css/omni-slide-puzzle.css", "assets/js/omni-slide-puzzle.js", "assets/css/omni-memory-galaxy.css", "assets/js/omni-memory-galaxy.js", "assets/css/omni-universe-map.css", "assets/js/omni-universe-map.js", "assets/css/omni-notifications.css", "assets/js/omni-notifications.js", "assets/css/omni-periodic-missions.css", "assets/js/omni-periodic-missions.js", "assets/css/omni-profile-levels.css", "assets/js/omni-profile-levels.js", "assets/css/omni-arcade-statistics.css", "assets/js/omni-arcade-statistics.js", "assets/js/omni-presence-config.js", "assets/js/omni-live-presence.js", "docs/community-rules.md", "docs/presence-setup.md", "manifest.json", "robots.txt",
  "sitemap.xml", "assets/images/omni-app-icon-transparent.png", "assets/images/omni-feature-arcade.svg", "assets/images/omni-feature-pizza.svg", "assets/images/omni-feature-cards.svg", "googleb4eb5c2ae843f.html",
  "templates/site-shell.html", "scripts/build-pages.mjs", "assets/css/omni-navigation.css",
  "pages/home.html", "pages/profile.html", "pages/progression.html", "pages/clicker.html", "pages/cards.html", "pages/arcade.html", "pages/pets.html", "pages/sandbox.html", "pages/community.html", "pages/dilemme.html", "pages/capsule.html", "pages/secrets.html", "pages/vent.html", "pages/shop.html", "pages/codex.html", "pages/wheel.html", "pages/points.html", "pages/universe.html", "pages/notifications.html"
];
requiredFiles.push("assets/css/omni-personal-goals.css", "assets/js/omni-personal-goals.js");
requiredFiles.push(".github/workflows/static.yml");
requiredFiles.push("assets/css/omni-profile-showcase.css", "assets/js/omni-profile-showcase.js");
requiredFiles.push("assets/css/omni-minesweeper.css", "assets/js/omni-minesweeper.js");
requiredFiles.push("assets/css/omni-visual-polish.css", "assets/css/omni-delight.css", "assets/js/omni-delight.js", "scripts/check-assets.mjs", "scripts/check-visual-quality.mjs",
  ...Object.keys(OMNI_GAME_META).map(id => "pages/games/" + id + ".html"));
requiredFiles.push("assets/css/omni-premium-design.css");

for (const file of requiredFiles) assert.ok(existsSync(file), `Fichier requis manquant : ${file}`);
assert.ok(!existsSync("dist/docs"), "La documentation de développement ne doit pas être copiée dans le site publié.");

const sourceIndex = readFileSync("index.html", "utf8");
const rootPageIds = [...sourceIndex.matchAll(/<section\b[^>]*\bid=["']page-([a-z0-9-]+)["']/g)].map(match => match[1]);
assert.deepEqual(rootPageIds, ["home"], "La racine publiée doit être uniquement l’Accueil.");
const pageSourceIds = Object.keys(OMNI_PAGE_META);
const gameSourceIds = Object.keys(OMNI_GAME_META);
const pageSources = Object.fromEntries(pageSourceIds.map(id => [id, readFileSync("pages/" + id + ".html", "utf8")]));
const gameSources = Object.fromEntries(gameSourceIds.map(id => [id, readFileSync("pages/games/" + id + ".html", "utf8")]));
const gamePanelsForChecks = gameSourceIds.map(id => gameSources[id]).join("\n");
const html = readFileSync("templates/site-shell.html", "utf8").replace(
  "<!-- OMNI_PAGE_CONTENT -->",
  pageSourceIds.map(id => pageSources[id]).join("\n") +
    '\n<div id="omni-game-stage" class="omni-game-stage">\n' + gamePanelsForChecks + '\n</div>'
);
const js = readFileSync("assets/js/script.js", "utf8");
const dilemmesSource = readFileSync("assets/js/dilemmes.js", "utf8");
const css = readFileSync("assets/css/style.css", "utf8");
const navigationCss = readFileSync("assets/css/omni-navigation.css", "utf8");
const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const robots = readFileSync("robots.txt", "utf8");
const sitemap = readFileSync("sitemap.xml", "utf8");
const verification = readFileSync("googleb4eb5c2ae843f.html", "utf8").trim();
const pagesWorkflow = readFileSync(".github/workflows/static.yml", "utf8");
const platformMigration = readFileSync("supabase/migrations/20261212150124_omni_platform_v1.sql", "utf8");
const platformMessageValidation = readFileSync("supabase/migrations/20261212155301_omni_message_url_validation_fix.sql", "utf8");
const platformRealtimeUpdates = readFileSync("supabase/migrations/20261212155432_omni_realtime_reactions_notifications.sql", "utf8");
const platformHardening = readFileSync("supabase/migrations/20261212150336_omni_platform_hardening.sql", "utf8");
const platformCommunityGate = readFileSync("supabase/migrations/20261212150442_omni_community_admin_gate.sql", "utf8");
const platformStaffNotifications = readFileSync("supabase/migrations/20261212151303_omni_staff_and_friend_notifications.sql", "utf8");
const platformPolicyConsolidation = readFileSync("supabase/migrations/20261212151321_omni_message_update_policy_consolidation.sql", "utf8");
const platformIndexPrivacy = readFileSync("supabase/migrations/20261212152323_omni_index_and_private_member_rows.sql", "utf8");
const platformRlsHelper = readFileSync("supabase/migrations/20261212152424_omni_restrict_system_rls_event_helper.sql", "utf8");
const platformReactionVisibility = readFileSync("supabase/migrations/20261214180113_omni_reactions_follow_message_visibility.sql", "utf8");
const platformJs = readFileSync("assets/js/omni-platform.js", "utf8");
const arcadeDiscoveryJs = readFileSync("assets/js/omni-arcade-discovery.js", "utf8");
const arcadeDiscoveryCss = readFileSync("assets/css/omni-arcade-discovery.css", "utf8");
const achievementsJs = readFileSync("assets/js/omni-achievements.js", "utf8");
const achievementsCss = readFileSync("assets/css/omni-achievements.css", "utf8");
const wordGameJs = readFileSync("assets/js/omni-word-game.js", "utf8");
const wordGameCss = readFileSync("assets/css/omni-word-game.css", "utf8");
const mazeGameJs = readFileSync("assets/js/omni-maze-game.js", "utf8");
const mazeGameCss = readFileSync("assets/css/omni-maze-game.css", "utf8");
const globalSearchJs = readFileSync("assets/js/omni-global-search.js", "utf8");
const globalSearchCss = readFileSync("assets/css/omni-global-search.css", "utf8");
const homeDashboardJs = readFileSync("assets/js/omni-home-dashboard.js", "utf8");
const homeDashboardCss = readFileSync("assets/css/omni-home-dashboard.css", "utf8");
const activityFeedJs = readFileSync("assets/js/omni-activity-feed.js", "utf8");
const activityFeedCss = readFileSync("assets/css/omni-activity-feed.css", "utf8");
const mathGameJs = readFileSync("assets/js/omni-math-game.js", "utf8");
const mathGameCss = readFileSync("assets/css/omni-math-game.css", "utf8");
const shopWishlistJs = readFileSync("assets/js/omni-shop-wishlist.js", "utf8");
const shopWishlistCss = readFileSync("assets/css/omni-shop-wishlist.css", "utf8");
const accessibilityJs = readFileSync("assets/js/omni-accessibility.js", "utf8");
const accessibilityCss = readFileSync("assets/css/omni-accessibility.css", "utf8");
const visualModesCss = readFileSync("assets/css/omni-visual-modes.css", "utf8");
const arcadeGuidesJs = readFileSync("assets/js/omni-arcade-guides.js", "utf8");
const arcadeGuidesCss = readFileSync("assets/css/omni-arcade-guides.css", "utf8");
const savedOutfitsJs = readFileSync("assets/js/omni-saved-outfits.js", "utf8");
const savedOutfitsCss = readFileSync("assets/css/omni-saved-outfits.css", "utf8");
const shopHistoryJs = readFileSync("assets/js/omni-shop-history.js", "utf8");
const shopHistoryCss = readFileSync("assets/css/omni-shop-history.css", "utf8");
const pointsLedgerJs = readFileSync("assets/js/omni-points-ledger.js", "utf8");
const pointsLedgerCss = readFileSync("assets/css/omni-points-ledger.css", "utf8");
const rewardsHistoryJs = readFileSync("assets/js/omni-rewards-history.js","utf8");
const rewardsHistoryCss = readFileSync("assets/css/omni-rewards-history.css","utf8");
const motionJs = readFileSync("assets/js/omni-motion.js", "utf8");
const motionCss = readFileSync("assets/css/omni-motion.css", "utf8");
const delightJs = readFileSync("assets/js/omni-delight.js", "utf8");
const delightCss = readFileSync("assets/css/omni-delight.css", "utf8");
const logicGameJs = readFileSync("assets/js/omni-logic-game.js", "utf8");
const logicGameCss = readFileSync("assets/css/omni-logic-game.css", "utf8");
const slidePuzzleJs = readFileSync("assets/js/omni-slide-puzzle.js", "utf8");
const slidePuzzleCss = readFileSync("assets/css/omni-slide-puzzle.css", "utf8");
const memoryGalaxyJs = readFileSync("assets/js/omni-memory-galaxy.js", "utf8");
const memoryGalaxyCss = readFileSync("assets/css/omni-memory-galaxy.css", "utf8");
const minesweeperJs = readFileSync("assets/js/omni-minesweeper.js", "utf8");
const minesweeperCss = readFileSync("assets/css/omni-minesweeper.css", "utf8");
const universeMapJs = readFileSync("assets/js/omni-universe-map.js", "utf8");
const universeMapCss = readFileSync("assets/css/omni-universe-map.css", "utf8");
const notificationsJs = readFileSync("assets/js/omni-notifications.js", "utf8");
const notificationsCss = readFileSync("assets/css/omni-notifications.css", "utf8");

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
const duplicates = ids.filter((id,index) => ids.indexOf(id)!==index);
assert.deepEqual([...new Set(duplicates)], [], "Les identifiants HTML doivent être uniques.");
const pageIds = [...html.matchAll(/<section\b[^>]*\bid="page-([a-z0-9-]+)"/g)].map(match => match[1]);
assert.deepEqual(pageIds, ["home","profile","progression","clicker","cards","arcade","pets","sandbox","community","dilemme","capsule","secrets","vent","shop","codex","wheel","points","universe","notifications"], "Chaque grande rubrique doit être une page autonome et unique.");
assert.equal((html.match(/id="card-collection-grid"/g) || []).length, 0, "La grille des cartes doit être centralisée dans le Codex, pas dupliquée sur la page des boosters.");
assert.ok(html.includes('onclick="ouvrirPageOMNI(\'codex\', \'codex-collection\')"') && html.includes("Ouvrir les collections"), "La page des boosters doit proposer un raccourci direct vers la collection centralisée du Codex.");
assert.ok(js.includes("function afficherCollectionCartes() {\n  // La collection unique est affichée dans le Codex"), "La page des boosters doit renvoyer vers la collection unique du Codex.");
assert.ok(html.includes('data-codex-filter="collection"'), "Le Codex doit conserver la vue centralisée des cartes.");
assert.ok(html.includes('href="./assets/css/omni-navigation.css"'), "Les styles responsives du menu Plus doivent être chargés.");
assert.ok(html.includes('<div class="more-menu" role="group" aria-label="Autres rubriques OMNI">') && (html.match(/class="omni-more-nav-group" role="group" aria-labelledby=/g) || []).length === 6, "Les groupes du menu Plus doivent être correctement exposés aux lecteurs d’écran.");
assert.ok(navigationCss.includes("min-height: 44px") && navigationCss.includes("@media (max-width: 560px)") && navigationCss.includes("grid-template-columns: 1fr") && navigationCss.includes(":focus-visible"), "Les entrées du menu Plus doivent avoir une zone tactile confortable, une colonne sur petit écran et un focus clavier visible.");
const readmeDoc = readFileSync("README.md", "utf8");
const architectureDoc = readFileSync("docs/architecture.md", "utf8");
assert.ok(readmeDoc.includes("16 mini-jeux") && readmeDoc.includes("35 pages HTML autonomes") && architectureDoc.includes("16 pages de mini-jeux") && architectureDoc.includes("35 pages HTML autonomes"), "La documentation principale doit refléter les seize jeux et les trente-cinq pages générées.");

const generatedFiles = buildStandaloneSite();
assert.equal(generatedFiles.length, pageSourceIds.length + gameSourceIds.length, "Le build doit générer une URL par rubrique et par mini-jeu.");
for (const [id, meta] of Object.entries(OMNI_PAGE_META)) {
  const built = readFileSync("dist/" + meta.file, "utf8");
  const builtIds = [...built.matchAll(/<section\b[^>]*\bid=["']page-([a-z0-9-]+)["']/g)].map(match => match[1]);
  assert.deepEqual(builtIds, [id], "La sortie " + meta.file + " ne doit contenir que page-" + id + ".");
  const builtElementIds = [...built.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
  const duplicateBuiltIds = builtElementIds.filter((value,index) => builtElementIds.indexOf(value) !== index);
  assert.deepEqual([...new Set(duplicateBuiltIds)], [], "Les identifiants doivent être uniques dans la page publiée " + meta.file + ".");
  assert.ok(built.includes('id="main-content"'), "Chaque page publiée doit conserver l’accès au contenu principal.");
  assert.ok(built.includes('id="btn-' + id + '"'), "La navigation partagée doit proposer la rubrique " + id + ".");
}
const requiredStandaloneElements = {
  profile: ["omni-account-title","profile-gallery-grid","omni-backup-title"],
  progression: ["omni-daily-title","omni-periodic-missions","omni-profile-level-anchor","omni-progression-statistics-anchor"],
  cards: ["booster-container","cards-selection-container"],
  arcade: ["omni-arcade-menu"],
  shop: ["shop-category-title","omni-saved-outfits","profile-gallery-shop-grid","omni-purchase-history"],
  codex: ["codex-grid","codex-unlocked-count"],
  community: ["omni-community-app","omni-community-admin-gate"],
  notifications: ["omni-local-notifications-list"]
};
for (const [pageId, requiredIds] of Object.entries(requiredStandaloneElements)) {
  const built = readFileSync("dist/" + OMNI_PAGE_META[pageId].file, "utf8");
  for (const requiredId of requiredIds) {
    assert.ok(built.includes('id="' + requiredId + '"'), "La page " + pageId + " doit réellement publier #" + requiredId + ".");
  }
}
for (const [gameId, meta] of Object.entries(OMNI_GAME_META)) {
  const built = readFileSync("dist/" + meta.file, "utf8");
  const builtIds = [...built.matchAll(/<section id="page-([a-z0-9-]+)"/g)].map(match => match[1]);
  assert.deepEqual(builtIds, ["arcade"], "La page de jeu " + meta.file + " doit contenir uniquement son écran Arcade.");
  assert.ok(built.includes('data-omni-game-page="' + gameId + '"'), "La route dédiée doit identifier le mini-jeu " + gameId + ".");
  assert.ok(built.includes('id="omni-game-' + gameId + '"'), "La page dédiée doit publier le panneau " + gameId + ".");
  assert.ok(built.includes('class="omni-back-button"'), "La page dédiée doit proposer un retour à l'Arcade.");
  for (const otherId of Object.keys(OMNI_GAME_META)) {
    if (otherId === gameId) continue;
    assert.ok(!built.includes('id="omni-game-' + otherId + '"'), "La page " + gameId + " ne doit pas embarquer le jeu " + otherId + ".");
  }
}

const generatedSitemap = readFileSync("dist/sitemap.xml", "utf8");
const expectedSiteBase = "https://raphaelkatan466-creator.github.io/OMNI-APP/";
const actualSitemapUrls = [...generatedSitemap.matchAll(new RegExp("<loc>([^<]+)</loc>", "g"))].map(match => match[1].trim());
const expectedSitemapUrls = [
  ...Object.values(OMNI_PAGE_META).map(meta => expectedSiteBase + (meta.file === "index.html" ? "" : meta.file)),
  ...Object.values(OMNI_GAME_META).map(meta => expectedSiteBase + meta.file),
  expectedSiteBase + "privacy.html"
];
assert.deepEqual(
  actualSitemapUrls.sort(),
  expectedSitemapUrls.sort(),
  "Le sitemap doit contenir exactement les URL autonomes attendues."
);

const pageStart = id => html.indexOf('<section id="page-' + id + '"');
const homeMarkup = html.slice(pageStart("home"), pageStart("profile"));
const profileMarkup = html.slice(pageStart("profile"), pageStart("progression"));
const progressionMarkup = html.slice(pageStart("progression"), pageStart("clicker"));
const sandboxMarkup = html.slice(pageStart("sandbox"), pageStart("community"));
const communityMarkup = html.slice(pageStart("community"), pageStart("dilemme"));
assert.ok(!homeMarkup.includes("omni-account-title") && !homeMarkup.includes("profile-gallery-title") && !homeMarkup.includes("omni-backup-title") && !homeMarkup.includes("omni-profile-reset-panel") && !homeMarkup.includes("app-save-status") && !homeMarkup.includes("omni-daily-title") && !homeMarkup.includes("omni-periodic-missions"), "L’accueil ne doit plus contenir les pages complètes de profil ou de progression.");
const homeHeroIndex = homeMarkup.indexOf('class="omni-hero"');
const homeFeaturedIndex = homeMarkup.indexOf('class="omni-featured"');
assert.ok(homeHeroIndex >= 0 && homeFeaturedIndex > homeHeroIndex && homeFeaturedIndex - homeHeroIndex < 1800, "La sélection À LA UNE de Nexor doit se trouver immédiatement sous le grand titre de l’accueil.");
assert.ok(homeMarkup.includes('aria-labelledby="omni-featured-title"') && homeMarkup.includes('id="omni-featured-title"') && homeMarkup.includes("LA SÉLECTION DE NEXOR"), "La sélection de Nexor doit avoir un titre accessible et une identité claire.");
assert.equal((homeMarkup.match(/class="omni-feature-card omni-/g) || []).length, 3, "La sélection À LA UNE doit conserver ses trois cartes d’origine.");
const homeHeroEnd = homeMarkup.indexOf("</section>", homeHeroIndex);
const homeFeaturedGap = homeMarkup.slice(homeHeroEnd + "</section>".length, homeFeaturedIndex);
const homeFeaturedGapContent = homeFeaturedGap.replace(/<section\s*$/, "").replace(/<!--[\s\S]*?-->/g, "").trim();
assert.ok(homeHeroEnd > homeHeroIndex && homeFeaturedGapContent === "", "La sélection À LA UNE doit suivre immédiatement le bloc Joue. Crée. Explore., sans autre rubrique entre les deux.");
const featuredImageTags = homeMarkup.match(/<img\b[^>]*class="omni-feature-image"[^>]*>/g) || [];
assert.equal(featuredImageTags.length, 3, "Les trois cartes À LA UNE doivent disposer chacune d’une image dédiée.");
for (const image of featuredImageTags) {
  assert.match(image, /\bsrc="\.\/assets\/images\/omni-feature-(?:arcade|pizza|cards)\.svg"/, "Chaque illustration À LA UNE doit être un fichier SVG local.");
  assert.match(image, /\balt="[^"]{12,}"/, "Chaque illustration doit disposer d’un texte alternatif descriptif.");
  assert.match(image, /\bwidth="960"[^>]*\bheight="560"/, "Les illustrations doivent déclarer leur ratio pour éviter les sauts de mise en page.");
}
assert.ok(css.includes(".omni-feature-art .omni-feature-image") && css.includes("object-fit: cover;") && css.includes(".omni-feature-art::after") && css.includes(".omni-feature-card:hover .omni-feature-image"), "Les affiches À LA UNE doivent s’afficher, se cadrer et disposer d’un habillage adapté.");
assert.ok(css.includes(".omni-feature-card:hover .omni-feature-image,") && css.includes("transform: none !important;") && css.includes(".omni-feature-art .omni-feature-image"), "Le zoom des illustrations doit respecter les préférences de réduction des mouvements.");
assert.ok(css.includes("#page-home .omni-hero") && css.includes("margin-bottom: clamp(16px, 2.4vw, 25px)") && css.includes("#page-home .omni-featured-topline") && css.includes("#page-home .omni-featured-signature") && css.includes("@media (max-width: 560px)") && css.includes("body.omni-reduce-motion #page-home") && css.includes("@keyframes omniSpotlightCardIn") && css.includes("translate: 0 18px"), "La sélection doit avoir son habillage premium, son responsive mobile et le respect de la réduction des mouvements.");
assert.ok(profileMarkup.includes("omni-account-title") && profileMarkup.includes("profile-gallery-title") && profileMarkup.includes("omni-backup-title") && profileMarkup.includes("omni-profile-panel") && profileMarkup.includes("omni-profile-reset-panel") && profileMarkup.includes("app-save-status"), "Les outils de profil, compte, galerie et sauvegarde doivent être réunis dans Mon profil.");
assert.ok(css.includes(".omni-profile-page .omni-profile-panel") && css.includes(".omni-profile-page .omni-profile-reset-panel"), "Les styles du profil doivent suivre les panneaux sur la nouvelle page.");
assert.ok(progressionMarkup.includes("omni-daily-title") && progressionMarkup.includes("omni-periodic-missions") && progressionMarkup.includes("omni-profile-level-anchor") && progressionMarkup.includes("omni-progression-statistics-anchor"), "Les missions, défis, niveaux et records doivent être réunis dans Progression.");
assert.ok(sandboxMarkup.includes("omni-community-graffiti-card") && !communityMarkup.includes("omni-community-graffiti-card"), "L’atelier graffiti privé doit être dans Créatif et non dans la Communauté.");
assert.ok(communityMarkup.includes("omni-community-app") && communityMarkup.includes("omni-community-safety-card"), "La Communauté doit rester dédiée aux espaces sociaux et à leur sécurité.");
assert.ok(html.includes('id="btn-profile"') && html.includes('id="btn-progression"') && html.includes("Mon espace") && html.includes("Collections & personnalisation") && html.includes("Expériences & réflexion") && html.includes("Créer & souffler") && html.includes("Carnets & souvenirs") && html.includes("Explorer & alertes"), "Le menu Plus doit regrouper les rubriques par fonction.");
assert.ok(js.includes("function actualiserNavigationOMNI(tabId)") && js.includes('button.setAttribute("aria-current", "page")') && js.includes('button.classList.toggle("active", isActive)') && js.includes('moreToggle.classList.toggle("active", moreMenuActive)'), "Le menu doit signaler la page active, y compris les pages rangées dans Plus.");
const navigationSyncStart = js.indexOf("function actualiserNavigationOMNI(tabId)");
const navigationSyncEnd = js.indexOf("\nfunction switchTab(", navigationSyncStart);
assert.ok(navigationSyncStart >= 0 && navigationSyncEnd > navigationSyncStart, "La fonction de synchronisation de navigation doit pouvoir être isolée pour les tests.");
const navigationSyncSource = js.slice(navigationSyncStart, navigationSyncEnd);
function fakeNavControl(id) {
  const classes = new Set();
  const attributes = {};
  return {
    id,
    classes,
    attributes,
    classList: {
      toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); }
    },
    setAttribute(name, value) { attributes[name] = String(value); },
    removeAttribute(name) { delete attributes[name]; }
  };
}
const navButtons = ["home","clicker","arcade","community","profile","progression"].map(tab => fakeNavControl("btn-" + tab));
const moreToggleControl = fakeNavControl("more-toggle");
const navRoot = {
  querySelectorAll(selector) { return selector === "button[id^='btn-']" ? navButtons : []; },
  querySelector(selector) { return selector === ".more-toggle" ? moreToggleControl : null; }
};
const navigationSandbox = {
  OMNI_PAGE_ROUTES: {home:"./",clicker:"./clicker.html",arcade:"./arcade.html",community:"./community.html",profile:"./profile.html",progression:"./progression.html"},
  document: {
    querySelector(selector) {
      if (selector === ".bottom-nav") return navRoot;
      if (selector === "main.content .page.active") return { id: "page-profile" };
      return null;
    }
  }
};
runInNewContext(navigationSyncSource + "\nactualiserNavigationOMNI();", navigationSandbox);
const navButton = id => navButtons.find(button => button.id === "btn-" + id);
assert.ok(navButton("profile").classes.has("active") && navButton("profile").attributes["aria-current"] === "page", "Le profil actif doit être annoncé et surligné.");
assert.ok(!navButton("home").classes.has("active") && !navButton("home").attributes["aria-current"], "Un onglet inactif ne doit pas conserver aria-current.");
assert.ok(moreToggleControl.classes.has("active"), "Le bouton Plus doit signaler qu’une rubrique de son menu est active.");
runInNewContext(navigationSyncSource + "\nactualiserNavigationOMNI('arcade');", navigationSandbox);
assert.ok(navButton("arcade").classes.has("active") && navButton("arcade").attributes["aria-current"] === "page", "Un onglet principal activé doit recevoir aria-current.");
assert.ok(!moreToggleControl.classes.has("active"), "Le bouton Plus ne doit pas rester actif lorsqu’un onglet principal est sélectionné.");
assert.ok(js.includes("const returnFocus = moreMenu.contains(document.activeElement)") && js.includes('moreToggle.focus({ preventScroll: true })'), "La fermeture du menu Plus doit rendre le focus à son bouton déclencheur.");
const switchFunctionStart = js.indexOf("function switchTab(tabId, mettreAJourURL = true)");
const switchFunctionEnd = js.indexOf("\nwindow.onload", switchFunctionStart);
assert.ok(switchFunctionStart >= 0 && switchFunctionEnd > switchFunctionStart, "La fonction de navigation doit pouvoir être isolée pour les tests.");
const switchFunctionSource = js.slice(switchFunctionStart, switchFunctionEnd);
const menuItemFocus = {};
const moreToggleFocus = { focus() { navigationFocusDocument.activeElement = moreToggleFocus; } };
const moreDetails = {
  open: true,
  contains(node) { return node === menuItemFocus; },
  querySelector(selector) { return selector === ".more-toggle" ? moreToggleFocus : null; }
};
const navigationFocusDocument = {
  activeElement: menuItemFocus,
  querySelector(selector) {
    if (selector === ".more-nav") return moreDetails;
    if (selector === "main.content .page.active") return { id: "page-profile" };
    return null;
  }
};
const navigationCalls = [];
const switchFocusSandbox = {
  OMNI_PAGE_ROUTES: { profile: "./profile.html" },
  URL,
  window: { location: { href: "https://omni.test/profile.html", pathname: "/profile.html" } },
  document: navigationFocusDocument,
  ajouterProgressionContratOMNI() {},
  jouerEffetSonore() {},
  actualiserNavigationOMNI(tab) { navigationCalls.push(tab); }
};
runInNewContext(switchFunctionSource + "\nswitchTab('profile');", switchFocusSandbox);
assert.equal(moreDetails.open, false, "Choisir une rubrique dans Plus doit fermer le menu.");
assert.equal(navigationFocusDocument.activeElement, moreToggleFocus, "La fermeture de Plus doit rendre le focus à son déclencheur.");
assert.deepEqual(navigationCalls, ["profile"], "La sélection d’une rubrique active déjà ouverte doit synchroniser l’onglet sans changer de page.");
assert.ok(js.includes("actualiserNavigationOMNI();") && !html.includes("this.closest('details').open=false"), "L’état actif de navigation doit être restauré au chargement sans fermer le menu hors du gestionnaire central.");
const routeTargets = [...html.matchAll(/switchTab\(['"]([a-z0-9-]+)['"]\)/g)].map(match => match[1]);
assert.ok(routeTargets.every(tab => pageIds.includes(tab)), "Aucun raccourci de navigation ne doit pointer vers une page absente.");
assert.ok(globalSearchJs.includes('id: "profile", tab: "profile"') && globalSearchJs.includes('id: "progression", tab: "progression"'), "La recherche doit ouvrir les deux nouvelles pages.");
assert.ok(homeDashboardJs.includes('progression: { label: "Progression", icon: "🏆" }') && homeDashboardJs.includes('profile: { label: "Mon profil", icon: "👤" }'), "Les rubriques principales doivent rester disponibles dans le catalogue des raccourcis personnalisés.");
assert.ok(homeDashboardJs.includes("window.ouvrirPageOMNI = wrappedOpen") && homeDashboardJs.includes('activePage.id.slice(5)') && homeDashboardJs.includes('window.addEventListener("load", render'), "L’historique du tableau de bord doit suivre les ouvertures directes et afficher les données après restauration.");
assert.ok(js.includes("function ouvrirBoutiqueCategorie(categorie)") && js.includes("shop-category-(skins|effects|themes|avatars|gallery)"), "La boutique doit pouvoir ouvrir directement une catégorie depuis une autre page.");
assert.ok(js.includes('const activeTab = activePage && activePage.id.startsWith("page-")') && js.includes('if (activeTab === "shop")') && js.includes('categoryMatch ? categoryMatch[1].toLowerCase() : "skins"'), "Le bouton Retour doit conserver la page Boutique et restaurer son filtre.");
assert.ok(!js.includes('switchTab(match ? match[1] : "home", false)'), "Un retour arrière sans ancien hash SPA ne doit plus renvoyer automatiquement à l’accueil.");
assert.ok(profileMarkup.includes(`onclick="ouvrirBoutiqueCategorie('gallery')"`) && !profileMarkup.includes("switchTab('shop'); changerCategorieBoutique('gallery')"), "L’accès à la galerie depuis le profil doit ouvrir le bon onglet après navigation.");
const menuCollectionsTitleIndex = html.indexOf('id="omni-more-collections-title"');
const menuExperienceTitleIndex = html.indexOf('id="omni-more-experience-title"');
const menuCreateTitleIndex = html.indexOf('id="omni-more-create-title"');
const menuMemoriesTitleIndex = html.indexOf('id="omni-more-memories-title"');
const menuExploreTitleIndex = html.indexOf('id="omni-more-explore-title"');
assert.ok(menuCollectionsTitleIndex >= 0 && menuCollectionsTitleIndex < menuExperienceTitleIndex &&
  menuExperienceTitleIndex < menuCreateTitleIndex && menuCreateTitleIndex < menuMemoriesTitleIndex &&
  menuMemoriesTitleIndex < menuExploreTitleIndex, "Les familles du menu Plus doivent suivre un ordre clair.");
const collectionsMenu = html.slice(menuCollectionsTitleIndex, menuExperienceTitleIndex);
const experiencesMenu = html.slice(menuExperienceTitleIndex, menuCreateTitleIndex);
const creativeMenu = html.slice(menuCreateTitleIndex, menuMemoriesTitleIndex);
assert.ok(collectionsMenu.includes('id="btn-cards"') && collectionsMenu.includes('id="btn-codex"') &&
  collectionsMenu.includes('id="btn-shop"') && collectionsMenu.includes('id="btn-wheel"'), "Cartes, Codex, Boutique et Roue doivent être regroupés.");
assert.ok(experiencesMenu.includes('id="btn-pets"') && experiencesMenu.includes('id="btn-dilemme"') &&
  !experiencesMenu.includes('id="btn-sandbox"'), "Cyber-Bot et Dilemmes doivent être rangés avec les expériences.");
assert.ok(creativeMenu.includes('id="btn-sandbox"') && creativeMenu.includes('id="btn-vent"') &&
  !creativeMenu.includes('id="btn-pets"') && !creativeMenu.includes('id="btn-dilemme"'), "Atelier créatif et pause doivent rester dans leur propre groupe.");

const organizationAchievementsSource = readFileSync("assets/js/omni-achievements.js", "utf8");
const organizationLevelsSource = readFileSync("assets/js/omni-profile-levels.js", "utf8");
const organizationStatisticsSource = readFileSync("assets/js/omni-arcade-statistics.js", "utf8");
const organizationPeriodicSource = readFileSync("assets/js/omni-periodic-missions.js", "utf8");
assert.ok(organizationAchievementsSource.includes('getElementById("page-progression")') && !organizationAchievementsSource.includes('getElementById("page-home")'), "La salle des trophées doit être montée dans Progression.");
assert.ok(organizationLevelsSource.includes('getElementById("page-progression")') && organizationLevelsSource.includes('omni-profile-level-progression') && !organizationLevelsSource.includes("homePanel") && !organizationLevelsSource.includes("pointsPanel"), "Le niveau global ne doit plus être dupliqué sur l’accueil et les Points.");
assert.ok(organizationStatisticsSource.includes('getElementById("page-progression")') && organizationStatisticsSource.includes("omni-progression-statistics-anchor"), "Les records Arcade doivent appartenir à Progression, pas au menu des jeux.");
assert.ok(organizationPeriodicSource.includes('"profile","progression"'), "Les pages Profil et Progression doivent compter dans les défis d’exploration.");
assert.ok(universeMapJs.includes('tab:"profile"') && universeMapJs.includes('tab:"progression"'), "La carte Univers doit inclure Profil et Progression.");
assert.ok(html.includes('id="omni-universe-count">0 / 18'), "Le compteur d'exploration doit afficher les dix-huit lieux de la carte.");
assert.ok(!html.includes('omni-presence-panel-community'), "Le compteur de présence global ne doit pas être dupliqué sur la page Communauté.");
console.log("OMNI-APP : architecture à 19 pages autonomes, raccourcis, profil, progression et communauté réorganisés vérifiés.");
const idSet = new Set(ids);
const references = [...js.matchAll(/getElementById\(["']([^"']+)["']\)/g)].map(match=>match[1]);
const missingIds = [...new Set(references.filter(id=>!idSet.has(id)))];
assert.deepEqual(missingIds, [], `Éléments HTML référencés mais absents : ${missingIds.join(", ")}`);

const functions = new Set([...js.matchAll(/(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g)].map(match=>match[1]));
const inlineCalls = [...html.matchAll(/\bon(?:click|change|input|submit)=["']([A-Za-z_$][\w$]*)\s*\(/g)].map(match=>match[1]);
const missingHandlers = [...new Set(inlineCalls.filter(name=>!functions.has(name)))];
assert.deepEqual(missingHandlers, [], `Fonctions d'événements absentes : ${missingHandlers.join(", ")}`);

const dilemmesSandbox = { window: {} };
runInNewContext(dilemmesSource, dilemmesSandbox);
const dilemmes = dilemmesSandbox.window.OMNI_DILEMMES;
const dilemmeThemes = dilemmesSandbox.window.OMNI_DILEMMES_THEMES;
assert.ok(Array.isArray(dilemmes), "Bibliothèque des dilemmes absente.");
assert.equal(dilemmes.length, 1000, "La bibliothèque doit contenir exactement 1 000 dilemmes.");
assert.equal(new Set(dilemmes.map(item => item.id)).size, 1000, "Les identifiants des dilemmes doivent être uniques.");
assert.equal(dilemmeThemes.length, 20, "La bibliothèque doit contenir 20 thèmes.");
for (const theme of dilemmeThemes) {
  const count = dilemmes.filter(item => item.theme === theme.id).length;
  assert.equal(count, 50, "Le thème " + theme.id + " doit contenir 50 dilemmes.");
}
assert.ok(dilemmes.every(item =>
  item.q && item.o1 && item.o2 && item.o1 !== item.o2 &&
  typeof item.id === "string" && typeof item.themeName === "string"
), "Chaque dilemme doit avoir une question et deux choix distincts.");
const dilemmeCompositeKeys = dilemmes.map(item =>
  [item.q, item.o1, item.o2].join("||").toLocaleLowerCase("fr")
);
assert.equal(new Set(dilemmeCompositeKeys).size, 1000, "Les dilemmes question/choix doivent tous être différents.");
assert.ok(html.includes('src="./assets/js/dilemmes.js"'), "Le fichier des dilemmes doit être chargé avant l'application.");
assert.ok(html.includes('id="dilemme-theme-select"') && html.includes('id="dilemme-count"'), "Les filtres et la progression des dilemmes doivent être présents.");
assert.ok(js.includes("function changerThemeDilemme("), "Le filtre par thème des dilemmes est absent.");
assert.ok(js.includes("omni_dilemme_seen_v1"), "L'historique anti-répétition des dilemmes est absent.");
assert.ok(!js.includes("Répartition simulée pour s'amuser"), "Les faux pourcentages de sondage doivent être supprimés.");
assert.ok(js.includes("function obtenirEmojiDilemme("), "Association des emojis aux dilemmes absente.");
assert.ok(js.includes("function creerIllustrationChoixDilemme("), "Illustrations vectorielles des réponses absentes.");
assert.ok(js.includes("function afficherIllustrationChoixDilemme("), "Affichage des illustrations dans les réponses absent.");
assert.ok(html.includes('id="dilemme-question-emoji"'), "Emoji de thème de la question absent.");
assert.ok(css.includes(".omni-dilemme-choice-picture") && css.includes(".omni-dilemme-choice-art"), "Style des illustrations dans les choix absent.");


for (const page of ["home","clicker","cards","arcade","pets","sandbox","community","dilemme","capsule","secrets","vent","shop","codex","wheel","points","universe","notifications"]) {
  assert.ok(html.includes(`id="page-${page}"`), `Module absent : page-${page}`);
}
const canonical = "https://raphaelkatan466-creator.github.io/OMNI-APP/";
assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`), "URL canonique manquante ou incorrecte.");
assert.ok(/<meta name="robots" content="index, follow/.test(html), "Meta robots index/follow absente.");
assert.ok(pagesWorkflow.includes("name: 'github-pages-${{ github.run_id }}-${{ github.run_attempt }}'") &&
  pagesWorkflow.includes("artifact_name: 'github-pages-${{ github.run_id }}-${{ github.run_attempt }}'"),
  "Chaque tentative GitHub Pages doit téléverser et déployer le même artefact au nom unique du run et de sa tentative.");
assert.ok(html.includes('href="./assets/css/style.css"'), "Feuille de style absente.");
assert.ok(html.includes('href="./assets/css/omni-arcade-discovery.css"') && html.includes('src="./assets/js/omni-arcade-discovery.js"'), "Les commandes de recherche et de favoris de l'Arcade doivent être chargées.");
assert.ok(html.includes('href="./assets/css/omni-achievements.css"') && html.includes('src="./assets/js/omni-achievements.js"'), "La salle des trophées doit être chargée.");
assert.ok(html.includes('href="./assets/css/omni-word-game.css"') && html.includes('src="./assets/js/omni-word-game.js"'), "Le jeu Mot Mystère doit être chargé.");
assert.ok(html.includes('href="./assets/css/omni-maze-game.css"') && html.includes('src="./assets/js/omni-maze-game.js"'), "Le Labyrinthe Cyber doit être chargé.");
assert.ok(html.includes('href="./assets/css/omni-global-search.css"') && html.includes('src="./assets/js/omni-global-search.js"'), "La recherche générale OMNI doit être chargée.");
assert.ok(html.includes('href="./assets/css/omni-math-game.css"') && html.includes('src="./assets/js/omni-math-game.js"'), "Le Calcul Mental doit être chargé.");
assert.ok(html.includes('href="./assets/css/omni-enhancements.css"'), "Couche de finition visuelle absente.");
assert.ok(html.includes('src="./assets/js/omni-enhancements.js"'), "Interactions de finition absentes.");
assert.ok(html.includes('id="main-content"') && html.includes("omni-skip-link"), "Lien d’accès direct au contenu absent.");
const enhancementCss = readFileSync("assets/css/omni-enhancements.css", "utf8");
const baseCss = readFileSync("assets/css/style.css", "utf8");
assert.ok(enhancementCss.includes(".omni-dilemme-options.has-answer") && enhancementCss.includes("@keyframes omniDilemmeParticle"), "Animations de sélection des dilemmes absentes.");
assert.ok(enhancementCss.includes(".omni-dilemme-versus { grid-column: 1; grid-row: auto; }"), "Disposition verticale des duels sur mobile absente.");
const enhancements = readFileSync("assets/js/omni-enhancements.js", "utf8");
const presenceJs = readFileSync("assets/js/omni-live-presence.js", "utf8");
const presenceConfig = readFileSync("assets/js/omni-presence-config.js", "utf8");
const communityRules = readFileSync("docs/community-rules.md", "utf8");
const presenceSetup = readFileSync("docs/presence-setup.md", "utf8");
assert.ok(enhancements.includes("window.voterDilemme = function"), "Animation et maintien des choix après validation absents.");
assert.ok(enhancements.includes("synchroniserNavigation"), "Synchronisation accessible de la navigation absente.");
assert.ok(enhancements.includes("CLAVIER : A / B OU 1 / 2"), "Aide clavier des dilemmes absente.");
assert.ok(html.includes('src="./assets/js/script.js"'), "JavaScript principal absent.");
assert.equal(manifest.start_url, "./");
assert.equal(manifest.scope, "./");
assert.ok(robots.includes(`Sitemap: ${canonical}sitemap.xml`), "Référence sitemap absente de robots.txt.");
assert.ok(sitemap.includes(`<loc>${canonical}</loc>`), "URL du sitemap incorrecte.");
assert.equal(verification, "google-site-verification: googleb4eb5c2ae843f.html");

const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
assert.ok(jsonLdMatch, "JSON-LD absent.");
const jsonLd = JSON.parse(jsonLdMatch[1]);
assert.equal(jsonLd["@type"], "WebApplication");
assert.equal(jsonLd.url, canonical);
assert.ok(!/name=["']robots["'][^>]*noindex/i.test(html), "La page ne doit pas être noindex.");
assert.ok(/<canvas id="pong-canvas"[^>]*tabindex="0"/.test(html), "Zone Pong accessible/tactile absente.");
assert.ok(/<canvas id="space-canvas"[^>]*tabindex="0"/.test(html), "Zone Space Dodger accessible/tactile absente.");
assert.ok(js.includes("function actualiserBoutiqueInterface()"), "Mise à jour incrémentale de la boutique absente.");
assert.ok(js.includes("OMNI_AUTOSAVE_INTERVAL = 15000"), "Sauvegarde périodique trop fréquente ou absente.");
assert.ok(js.includes("function installerGestes2048()"), "Contrôle 2048 par balayage absent.");
assert.ok(js.includes("function synchroniserEffetsAmbiants()"), "Gestion de visibilité des animations absente.");
assert.ok(!js.includes("setInterval(drawMatrixFrame"), "Le moteur Matrix ne doit pas utiliser un intervalle fixe.");
assert.ok(css.includes("prefers-reduced-motion: reduce"), "Préférence réduire les animations absente.");
const keyframeNames = [...css.matchAll(/@keyframes\s+([a-zA-Z0-9_-]+)/g)].map(match => match[1]);
const duplicateKeyframes = keyframeNames.filter((name, index) => keyframeNames.indexOf(name) !== index);
assert.deepEqual([...new Set(duplicateKeyframes)], [], "Les noms des keyframes CSS doivent être uniques.");
assert.ok(js.includes("function changerCategorieBoutique("), "Onglets de la Mega Store absents.");
assert.ok(js.includes("function acheterCosmetique("), "Moteur d'achat cosmétique absent.");
for (const marker of ['name:"Pizza Magma"','name:"Étincelles Cyan"','name:"Nebula Violet"','name:"Dragon Nova"']) {
  assert.ok(js.includes(marker), "Catalogue cosmétique incomplet : " + marker);
}
assert.ok(html.includes('href="./assets/css/omni-world-themes.css"') && html.includes('src="./assets/js/omni-world-themes.js"'), "Système des six thèmes complets absent.");
const worldCss = readFileSync("assets/css/omni-world-themes.css", "utf8");
assert.ok(worldCss.includes("body::before") && worldCss.includes("background: none !important"), "Les textures globales en lignes/pixels doivent être supprimées.");
assert.ok(worldCss.includes("--world-arcade-outline:#559fe0"), "Contour bleu lisible de l'Arcade absent.");
assert.ok(css.includes("#matrix-canvas-container") && css.includes("z-index: 0; opacity: 0"), "Positionnement initial du canvas Matrix absent.");
assert.ok(worldCss.includes("#matrix-canvas-container {\n  z-index: 0 !important;"), "Canvas Matrix visible au-dessus du fond absent.");
assert.ok(worldCss.includes("body.matrix-mode #matrix-canvas-container"), "Visibilité du canvas Matrix à l'activation absente.");
assert.ok(worldCss.includes("body.matrix-mode[data-omni-theme]"), "Habillage complet du secret Matrix absent.");
assert.ok(css.includes("#matrix-canvas-container") && css.includes("z-index: -1"), "Vérifier la règle source initiale du canvas Matrix.");
for (const motion of ["omniAuroraFloat","omniMatrixSignal","omniSunsetRise","omniOceanFloat","omniNebulaOrbit"]) {
  assert.ok(worldCss.includes("@keyframes " + motion), "Animation de thème absente : " + motion);
}
for (const theme of ["midnight","aurora","matrix","sunset","ocean","nebula"]) {
  assert.ok(worldCss.includes('body[data-omni-theme="' + theme + '"]'), "Style complet du thème absent : " + theme);
}
const themesBlock = js.slice(js.indexOf("const THEMES_LIST"), js.indexOf("const AVATARS_LIST"));
assert.equal((themesBlock.match(/cost:/g) || []).length, 6, "Six thèmes doivent être disponibles.");
assert.ok(/aurora[^\n]*cost:90/.test(themesBlock) && /matrix[^\n]*cost:140/.test(themesBlock) && /sunset[^\n]*cost:190/.test(themesBlock) && /ocean[^\n]*cost:240/.test(themesBlock) && /nebula[^\n]*cost:320/.test(themesBlock), "Les cinq thèmes achetables doivent avoir des coûts progressifs.");
assert.ok(js.includes("omni-shop-theme-preview preview-"), "Aperçus des thèmes absents de la boutique.");
assert.ok(js.includes('document.dispatchEvent(new CustomEvent("omni:themechange"'), "Synchronisation des aperçus de thèmes absente.");
assert.ok(js.includes("function actualiserCodex("), "Inventaire Codex absent.");
assert.ok(js.includes("function filtrerCodex(") && js.includes("function rechercherCodex("), "Filtres/recherche Codex absents.");
assert.ok(js.includes('enregistrerDecouverte("matrix-hacker")'), "Découverte Matrix silencieuse absente.");
assert.ok(js.includes("function dessinerFondMatrixStatique()"), "Rendu Matrix statique pour les préférences de mouvement réduit absent.");
assert.ok(js.includes("function omniMotionAllowed()") && js.includes("omni-reduce-motion") && js.includes("omni-hide-ambience"), "Les boucles de rendu doivent respecter les deux préférences manuelles de confort.");
assert.ok(js.includes('window.addEventListener("omni-accessibility-change"') && js.includes("getMatrixConfiguration") && js.includes("getRaveConfiguration"), "Les réglages locaux doivent reconfigurer les moteurs visuels sans recharger la page.");
assert.ok(js.includes('if (state.raveMode && raveEmojiInterval !== null)') && js.includes("clearInterval(raveEmojiInterval)"), "Changer l’intensité Rave doit appliquer immédiatement la nouvelle cadence des particules.");
assert.ok(js.includes("matrix-toggle-btn") && js.includes("setMatrixButtonState") && js.includes("setCRTButtonState"), "Les trois modes doivent synchroniser leurs boutons et états accessibles.");
assert.ok(js.includes("state.titleClicks >= 5") && js.includes("state.titleClicks > 4"), "Déclencheur Matrix et validation du compteur absents.");
assert.ok(js.includes('typeof state.matrixMode !== "boolean"'), "Migration sécurisée du mode Matrix absente.");
assert.ok(js.includes('document.body.classList.toggle("matrix-mode", state.matrixMode)'), "Activation visuelle du mode Matrix absente.");
assert.ok(html.includes('id="profile-image-input"') && html.includes('accept="image/png,image/jpeg,image/webp,image/gif"'), "Sélecteur de photo de profil absent.");
assert.ok(html.includes('onclick="choisirPhotoProfil()"') && html.includes('onchange="importerPhotoProfil(event)"'), "Commandes d’import de photo absentes.");
assert.ok(js.includes("function actualiserAvatarProfil()") && js.includes("function changerAvatar()"), "Rendu et défilement des avatars du profil absents.");
assert.ok(js.includes("const PROFILE_GALLERY_SLOTS = ["), "Catalogue des emplacements de galerie absent.");
assert.equal((js.slice(js.indexOf("const PROFILE_GALLERY_SLOTS"), js.indexOf("const SHOP_CATEGORIES")).match(/cost:/g) || []).length, 6, "Six emplacements payants de galerie doivent être proposés.");
const galleryPrices = js.slice(js.indexOf("const PROFILE_GALLERY_SLOTS"), js.indexOf("const SHOP_CATEGORIES"));
assert.ok(["cost:40","cost:70","cost:110","cost:180","cost:260","cost:380"].every(price=>galleryPrices.includes(price)), "Les six tarifs croissants de la galerie sont absents.");
assert.ok(js.includes("unlockedProfileSlots.length===0"), "La conservation automatique des anciennes photos n’est pas vérifiée.");
assert.ok(js.includes("Math.max(0,Array.isArray(state.unlockedProfileSlots) ? state.unlockedProfileSlots.length : 0)"), "La galerie ne doit pas fournir d’emplacement gratuit.");

assert.ok(js.includes('gallery:{list:PROFILE_GALLERY_SLOTS,unlockedKey:"unlockedProfileSlots"'), "Catégorie Galerie de la boutique absente.");
assert.ok(js.includes("function actualiserGalerieProfil()") && js.includes("function choisirPhotoGalerieProfil(id)") && js.includes("function retirerPhotoGalerieProfil(id)"), "Gestion de la galerie de profil absente.");
assert.ok(js.includes("async function importerPhotosGalerieProfil(event)") && js.includes("files.slice(0,remaining)"), "Import multiple de photos et limite d'emplacements absents.");
assert.ok(js.includes("data.length>220000") && js.includes("Image trop volumineuse après compression"), "Limite de taille des photos de galerie absente.");
assert.ok(js.includes("profileGallery: [], unlockedProfileSlots: []"), "Sauvegarde des emplacements de galerie absente.");
assert.ok(js.includes('enregistrerDecouverte("first-gallery-slot", false)') && js.includes('enregistrerDecouverte("first-gallery-photo")'), "Défis du Codex de galerie absents.");
assert.ok(html.includes('data-shop-category="gallery"') && html.includes('id="profile-gallery-shop-grid"'), "Catégorie Galerie dans la Mega Store absente.");
assert.ok(html.includes('id="profile-gallery-grid"') && html.includes('multiple onchange="importerPhotoProfil(event)"'), "Album photo multiple du profil absent.");
assert.ok(enhancementCss.includes(".omni-profile-gallery-grid") && enhancementCss.includes(".omni-profile-gallery-card"), "Habillage responsive de la galerie absent.");

assert.ok(js.includes("function importerPhotoProfil(event)") && js.includes("function retirerPhotoProfil()"), "Import et retrait de photo du profil absents.");
assert.ok(js.includes("fichier.size>6*1024*1024") && js.includes("canvas.toDataURL"), "Validation du fichier et compression de la photo absentes.");
assert.ok(js.includes("state.profileImage") && js.includes("profileImage: \"\""), "Sauvegarde locale de photo de profil absente.");
assert.ok(js.includes("state.profileImage") && js.includes("canvas.toDataURL"), "Compression et sauvegarde locale de photo absentes.");
assert.ok(js.includes("AVATARS_LIST.filter(item => Array.isArray(state.unlockedAvatars)") && js.includes("state.unlockedAvatars.includes(item.id)"), "Défilement des avatars possédés absent.");
const avatarList = js.slice(js.indexOf("const AVATARS_LIST"), js.indexOf("const PROFILE_GALLERY_SLOTS"));
assert.equal((avatarList.match(/cost:/g) || []).length, 8, "Les huit avatars payants/gratuits doivent être conservés.");
assert.ok(avatarList.includes('cost:0') && avatarList.includes('cost:60') && avatarList.includes('cost:380'), "Les tarifs des avatars doivent rester en monnaie du jeu.");
assert.ok(enhancements.includes('mainTitle.addEventListener("keydown"'), "Déclencheur Matrix accessible au clavier absent.");
assert.ok(js.includes("function choisirPhotoProfil()") && js.includes("function importerPhotoProfil(event)"), "Fonctions d’import de photo du profil absentes.");
assert.ok(!js.includes('alert("💻 MODE MATRIX ACTIVÉ !")'), "L'easter egg Matrix ne doit pas afficher d'alerte.");
assert.ok(js.includes("MIDNIGHT PULSE") && js.includes("QUANTUM BLOOM"), "Stations musicales supplémentaires absentes.");
assert.ok(js.includes("function programmerKickRadio(") && js.includes("function programmerBruitRadio("), "Percussions synthétisées absentes.");
assert.ok(js.includes("if (beat%2===0 && drums.hat>0)"), "Motif de charleston du séquenceur invalide.");
assert.ok(css.includes(".omni-click-effect.fx-fire") && css.includes(".omni-click-effect.fx-rainbow"), "Effets de clic cosmétiques absents.");

assert.ok(js.includes("function initialiserContratsQuotidiens(") && js.includes("function reclamerContratQuotidien("), "Les contrats quotidiens et leurs récompenses sont absents.");
assert.ok(js.includes('ajouterProgressionContratOMNI("pizza")') && js.includes('ajouterProgressionContratOMNI("dilemma", dilemmeActuel.id)') && js.includes('ajouterProgressionContratOMNI("explore", tabId)'), "Les contrats ne suivent pas les actions de jeu.");
assert.ok(html.includes('id="omni-daily-mission-grid"') && html.includes('id="omni-daily-mission-status"'), "Le panneau de contrats quotidiens est absent.");
assert.ok(html.includes('id="page-community"') && html.includes('id="omni-community-app"') && html.includes('id="omni-community-admin-gate"'), "La communauté intégrée ou son verrou de modération est absent.");
const communitySection = html.slice(html.indexOf('<section id="page-community"'), html.indexOf("<!-- 8. DILEMMES"));
assert.ok(!communitySection.includes('id="community-chat-box"') && !communitySection.includes("MODE DÉMO"), "Le faux chat local ne doit plus se présenter comme une vraie communauté.");
assert.ok(html.includes("data-omni-online-count") && html.includes("data-omni-presence-status"), "Le compteur honnête de présence est absent.");
assert.ok(presenceJs.includes("presenceState()") && presenceJs.includes("supabasePublishableKey") && presenceJs.includes("Sessions de navigateur"), "Le compteur ne repose pas sur une vraie présence Realtime ou n'explique pas son unité.");
assert.ok(presenceJs.includes("window.sessionStorage.getItem") && presenceJs.includes("window.sessionStorage.setItem"), "Le compteur doit distinguer les sessions d’onglet sans identifiant global partagé.");
assert.ok(presenceJs.includes("Compteur non connecté") && presenceJs.includes("—"), "Le compteur ne doit afficher aucun chiffre inventé lorsqu'il est non configuré.");
assert.ok(presenceConfig.includes('https://wmpzaxowjddwcwppjlcb.supabase.co') && presenceConfig.includes('sb_publishable_') && presenceConfig.includes('window.OMNI_SUPABASE_CONFIG'), "La configuration publique Supabase OMNI est absente ou incomplète.");
assert.ok(communityRules.includes("public") && communityRules.includes("informations personnelles"), "Les règles de sécurité communautaire sont incomplètes.");
assert.ok(presenceSetup.includes("publishable") && presenceSetup.includes("secret"), "La procédure de présence doit distinguer clé publique et clé secrète.");


assert.ok(js.includes("const WHEEL_REWARD_TABLES = {") && js.includes("function obtenirRecompensesRoue("), "Les deux tables de gains de la nouvelle roue sont absentes.");
assert.ok(js.includes("const OMNI_PREMIUM_WHEEL_COST = 180") && js.includes("function acheterOuChangerRouePremium("), "Le déblocage cosmique payant en Points OMNI est absent.");
assert.ok(js.includes("premiumWheelUnlocked: false") && js.includes('activeWheelTheme: "classic"'), "La migration de la roue premium n'est pas initialisée.");
assert.ok(js.includes("state.omniPoints = balance - OMNI_PREMIUM_WHEEL_COST"), "Le prix de l'upgrade ne passe pas par les Points OMNI.");
assert.ok(js.includes("omniStorageSet(OMNI_WHEEL_DATE_KEY, dateLocaleActuelle())"), "La tentative quotidienne n'est pas sauvegardée.");
assert.ok(js.includes("La récompense n'a pas été attribuée") && js.includes("sauvegarderDonnees()"), "Le traitement des erreurs de sauvegarde de la roue est absent.");
assert.ok(!js.includes('alert("🎉 Bravo ! Tu remportes') && !js.includes('alert("😢 Pas de récompense'), "La roue ne doit plus utiliser d'alertes.");
assert.ok(js.includes("function afficherResultatRoue(") && js.includes("function dessinerRoue("), "Affichage du résultat et dessin de la roue absents.");
assert.ok(html.includes('id="wheel-reward-list"') && html.includes('id="wheel-odds-note"'), "La liste transparente des récompenses est absente.");
assert.ok(html.includes('id="wheel-premium-btn"') && html.includes('id="wheel-premium-status"'), "Le contrôle d'achat/de changement du thème premium est absent.");
assert.ok(html.includes('id="wheel-canvas" width="600" height="600"') && html.includes('id="wheel-open-btn"'), "La roue canvas améliorée ou son bouton principal est absent.");
assert.ok(!html.includes('id="wheel-modal"') && !html.includes('id="spin-wheel-btn"'), "L'ancienne modale roue doit être retirée.");
assert.ok(enhancements.includes("function installerAnimationsGlobales(") && enhancements.includes("IntersectionObserver"), "Les animations transversales OMNI sont absentes.");
assert.ok(enhancements.includes("omni-global-tap"), "Les retours visuels globaux au clic sont absents.");
assert.ok(enhancementCss.includes("@keyframes omniWheelOrbit") && enhancementCss.includes("@keyframes omniWheelConfetti"), "Les animations de la roue nouvelle génération sont absentes.");
assert.ok(enhancementCss.includes("@media (prefers-reduced-motion: reduce)") && enhancementCss.includes("omniWheelPointer"), "La compatibilité des animations roue avec les préférences de mouvement réduit est absente.");
assert.ok(!baseCss.includes("#wheel-modal"), "Les anciens styles de modale de roue doivent être supprimés.");

assert.ok(js.includes("function exporterSauvegardeOMNI()") && js.includes("function importerSauvegardeOMNI(event)"), "Les outils d’export et d’import de sauvegarde sont absents.");
assert.ok(js.includes("const previousPoints = state.omniPoints") && js.includes("Récompense non attribuée") && js.includes("state.dailyContracts.claimed = state.dailyContracts.claimed.filter"), "Les récompenses quotidiennes doivent être annulées si leur sauvegarde échoue.");
assert.ok(js.includes("Achat annulé : la sauvegarde locale est indisponible") && js.includes("item.cost = previous.cost"), "Les achats Pizza Clicker doivent revenir à leur état antérieur si la sauvegarde échoue.");
assert.ok(js.includes("Achat annulé : la sauvegarde est indisponible") && js.includes("equiperCosmetique(categorie,id,false)"), "Les achats cosmétiques doivent être atomiques sans changer les prix.");
assert.ok(js.includes("Carte non attribuée") && js.includes("previousDiscoveries"), "Une carte ne doit être révélée que si sa sauvegarde réussit.");
assert.ok(js.includes("La sauvegarde cloud de ton compte OMNI") && js.includes('"omni_local_save_owner_v1"') && js.includes('"omni_cloud_sync_enabled_v1"') && js.includes("function reinitialiserTout()"), "La réinitialisation locale doit préserver le cloud et arrêter la synchronisation locale.");
assert.ok(js.includes('format: OMNI_BACKUP_FORMAT') && js.includes('version: OMNI_BACKUP_VERSION') && js.includes('OMNI_BACKUP_ROLLBACK_KEY'), "Le format versionné ou la copie de sécurité avant import est absent.");
assert.ok(js.includes("fichier.size > 12 * 1024 * 1024") && js.includes("sauvegarde.profileGallery.length > 6"), "Les limites de taille et de galerie des sauvegardes ne sont pas vérifiées.");
assert.ok(js.includes("function restaurerAvantImportOMNI()") && js.includes("actualiserBoutonRestaurationOMNI"), "L’annulation du dernier import est absente.");
assert.ok(html.includes('id="omni-backup-file"') && html.includes('id="omni-backup-status"') && html.includes('id="omni-backup-undo-btn"'), "Le panneau de sauvegarde et ses contrôles sont incomplets.");
assert.ok(html.includes("Connecte ton compte OMNI") && html.includes("Exporte tes pizzas"), "L’interface ne distingue pas la sauvegarde locale de la synchronisation cloud.");

assert.ok(platformMigration.includes("omni_guard_friend_request_update") && platformMigration.includes("omni_friend_request_update_guard"), "Les demandes d’amis doivent protéger leurs champs immuables.");
assert.ok(platformMigration.includes("omni_guard_friend_challenge_update") && platformMigration.includes("omni_friend_challenge_update_guard"), "Les défis doivent protéger leurs paramètres contre les modifications non autorisées.");
assert.ok(platformMessageValidation.includes("www[.]") && platformMessageValidation.includes("[.][[:alpha:]]{2,}") && platformMessageValidation.includes("https?://"), "Le filtre serveur des URL et e-mails doit utiliser des motifs sans double échappement.");
assert.ok(platformRealtimeUpdates.includes("omni_reactions") && platformRealtimeUpdates.includes("omni_notifications") && platformJs.includes('table: "omni_reactions"') && platformJs.includes('table: "omni_notifications"'), "Les réactions et notifications doivent être reliées au flux Realtime.");
assert.ok(platformJs.includes("communityReady = false") && platformJs.includes("staffMode = false"), "Les autorisations d’interface doivent être réinitialisées lors d’un changement de compte.");
assert.ok(platformMigration.includes("omni_guard_notification_update") && platformMigration.includes("omni_notification_update_guard"), "Les notifications doivent protéger leur contenu et ne permettre que le marquage comme lu.");
assert.ok(platformMigration.includes("not (select private.omni_is_blocked_between(opponent_id))"), "Un défi ne doit pas pouvoir être créé entre membres qui se bloquent.");
assert.ok(html.includes('href="./privacy.html"'), "La page de confidentialité doit être accessible depuis le site.");
const privacyPage = readFileSync("privacy.html", "utf8");
assert.ok(privacyPage.includes("Données locales") && privacyPage.includes("Compte et sauvegarde cloud") && privacyPage.includes("Communauté et modération"), "La page de confidentialité doit expliquer les données locales, le cloud et la communauté.");
assert.ok(privacyPage.includes("ne possède pas encore de bouton de suppression complète"), "La limite actuelle sur la suppression du compte doit être expliquée.");
assert.ok(privacyPage.includes("MISE À JOUR : 14 DÉCEMBRE 2026") && privacyPage.includes("quota est restreint et susceptible d’évoluer") && !privacyPage.includes("2 e-mails par heure"), "La politique de confidentialité doit refléter l’audit récent sans figer un quota SMTP.");
assert.ok(privacyPage.includes("Le profil est privé par défaut pour les nouveaux comptes"), "La politique de confidentialité doit expliquer le réglage privé par défaut des nouveaux profils.");
assert.ok(enhancementCss.includes("omni-privacy-card") && enhancementCss.includes("@media(prefers-reduced-motion:reduce)"), "Le style responsive et accessible de la page confidentialité est absent.");
assert.ok(html.includes('id="omni-auth-form"') && html.includes('id="omni-auth-email"') && html.includes('id="omni-auth-password"'), "Le formulaire sécurisé de compte OMNI est absent.");
assert.ok(profileMarkup.includes('id="omni-auth-password-toggle"') && profileMarkup.includes('aria-controls="omni-auth-password"') && profileMarkup.includes('aria-pressed="false"'), "Le mot de passe d’inscription doit pouvoir être affiché et masqué avec un bouton accessible.");
assert.ok(profileMarkup.includes('id="omni-auth-password-meter"') && profileMarkup.includes('id="omni-auth-password-guidance-note"') && profileMarkup.includes("ne détecte pas les mots de passe réutilisés ou compromis"), "L’indicateur de mot de passe doit expliquer honnêtement ses limites et rester local.");
assert.ok(profileMarkup.includes('id="omni-recovery-password-toggle"') && profileMarkup.includes('aria-controls="omni-recovery-password"'), "Le nouveau mot de passe doit aussi pouvoir être affiché et masqué pendant la récupération.");
assert.ok(platformJs.includes("function togglePasswordVisibility") && platformJs.includes("function updateAuthPasswordGuidance") && platformJs.includes('Array.from(input.value || "")') && platformJs.includes('Array.from(password).length < 10') && platformJs.includes('addEventListener("input", updateAuthPasswordGuidance)'), "Les contrôles du mot de passe doivent utiliser un comptage Unicode cohérent sans envoyer sa valeur à un service externe.");
assert.ok(platformJs.includes("function hidePasswordVisibility") && platformJs.includes('hidePasswordVisibility("omni-auth-password", "omni-auth-password-toggle")') && platformJs.includes('hidePasswordVisibility("omni-recovery-password", "omni-recovery-password-toggle")'), "Les champs de mot de passe doivent se remasquer après le changement de mode ou la récupération.");
assert.ok(enhancementCss.includes(".omni-password-field") && enhancementCss.includes(".omni-password-toggle:focus-visible") && enhancementCss.includes("@media (prefers-reduced-motion: reduce)") && !enhancementCss.includes("#omni-auth-email,#omni-auth-password,#omni-auth-nickname"), "Les nouveaux contrôles doivent être responsives, accessibles au clavier, ne pas chevaucher le bouton et respecter la réduction des mouvements.");
assert.ok(html.includes('id="omni-auth-google-btn"') && html.includes('id="omni-auth-google-note"'), "Le bouton Google OAuth préparé et son état de configuration sont absents.");
assert.ok(platformJs.includes('signInWithOAuth') && platformJs.includes('provider: "google"') && platformJs.includes('configureOAuthButtons'), "La connexion OAuth Google contrôlée n'est pas reliée.");
assert.ok(platformJs.includes('/auth/v1/settings') && platformJs.includes('settings.external.google === true') && platformJs.includes('renderGoogleOAuthState(false, true)'), "La disponibilité de Google doit être détectée depuis la configuration Auth réelle.");
assert.ok(html.includes('id="omni-auth-free-limit-note"') && html.includes("quota horaire est limité et peut évoluer") && !html.includes("2 e-mails par heure"), "Le formulaire doit expliquer la limitation SMTP sans figer un quota susceptible d’évoluer.");
assert.ok(platformJs.includes("function localSaveBelongsToCurrentUser()") && platformJs.includes("omni_local_save_owner_v1") && platformJs.includes("claimLocalSaveForCurrentUser"), "Une progression locale ne doit pas être synchronisée vers un compte différent."); 
assert.ok(platformJs.includes('.eq("updated_at", old.data.updated_at)') && platformJs.includes("Une autre sauvegarde vient d’être enregistrée depuis un autre appareil"), "La synchronisation cloud doit détecter les écritures concurrentes entre appareils.");
assert.ok(!presenceConfig.includes('oauthProviders'), "La détection du fournisseur Google ne doit pas dépendre d’un commutateur manuel dans le dépôt.");
assert.ok(html.includes('id="omni-cloud-upload-btn"') && html.includes('id="omni-cloud-restore-btn"'), "Le choix explicite de synchronisation cloud est absent.");
assert.ok(html.includes('id="omni-community-message-form"') && html.includes('id="omni-friend-search-form"') && html.includes('id="omni-moderation-panel"'), "Les contrôles de communauté, d’amis ou de modération sont incomplets.");
assert.ok(js.includes("window.OMNI_STATE = state"), "Le pont de données contrôlé vers le module de compte est absent.");
assert.ok(platformJs.includes("@supabase/supabase-js@2.120.0") && platformJs.includes("signUp(") && platformJs.includes("signInWithPassword("), "L’authentification Supabase versionnée est absente.");
assert.ok(platformJs.includes("syncLocalToCloud") && platformJs.includes("downloadCloudSnapshot") && platformJs.includes("omni-profile-photos"), "La synchronisation et le transfert privé de galerie sont incomplets.");
assert.ok(platformJs.includes("omni_community_ready") && platformJs.includes("omni_messages") && platformJs.includes("omni_reactions"), "Le flux communautaire réel et son verrou serveur sont absents.");
assert.ok(platformJs.includes("omni_user_blocks") && platformJs.includes("omni_reports") && platformJs.includes("omni_friend_requests") && platformJs.includes("omni_friend_challenges"), "Les protections et fonctions sociales prévues ne sont pas reliées.");
assert.ok(platformJs.includes("isCloudSyncEnabledForCurrentUser") && platformJs.includes("localStorage.getItem(localSyncKey) === session.user.id"), "La préférence de synchronisation doit être liée au compte, pas à tout le navigateur.");
assert.ok(!platformJs.includes("service_role") && !platformJs.includes("sb_secret_"), "Aucune clé secrète Supabase ne doit être intégrée au client.");
assert.ok(!platformJs.includes("innerHTML"), "Les contenus de la communauté ne doivent pas être insérés comme HTML non fiable.");
assert.ok(platformJs.includes("textContent = message.content"), "Les messages de la communauté doivent être rendus comme du texte.");
assert.ok(platformHardening.includes("omni_guard_message_update") && platformHardening.includes("omni_guard_report_update"), "Les contrôles de sécurité des messages et signalements sont absents.");
assert.ok(platformCommunityGate.includes("omni_has_admin") && platformCommunityGate.includes("private.omni_has_admin()"), "Le verrou serveur de modération est absent.");
assert.ok(platformStaffNotifications.includes("omni_suspensions_staff_read") && platformStaffNotifications.includes("omni_friend_accepted_notify"), "Les droits de modération ou notifications d’acceptation d’amis sont absents.");
assert.ok(platformPolicyConsolidation.includes("omni_messages_update_policy"), "La consolidation des politiques de modification des messages est absente.");
assert.ok(platformIndexPrivacy.includes("omni_friend_challenges_creator_idx") && platformIndexPrivacy.includes("omni_reports_reporter_idx"), "Les index des relations sociales ne sont pas inclus.");
assert.ok(platformIndexPrivacy.includes("using (user_id = (select auth.uid()))") && platformIndexPrivacy.includes("omni_scores_read"), "Les scores non vérifiés et les inscriptions aux défis doivent rester privés par compte.");
assert.ok(platformRlsHelper.includes("revoke execute on function public.rls_auto_enable() from public, anon, authenticated"), "L’exécution API du helper RLS système doit être révoquée.");
assert.ok(platformReactionVisibility.includes("drop policy if exists omni_reactions_read") && platformReactionVisibility.includes("for select to authenticated") && platformReactionVisibility.includes("from public.omni_messages m") && platformReactionVisibility.includes("m.id = omni_reactions.message_id") && platformReactionVisibility.includes("m.is_deleted = false") && !/using\s*\(\s*true\s*\)/i.test(platformReactionVisibility), "La lecture des réactions doit rester liée aux messages non supprimés et respecter leurs propres règles RLS.");

assert.ok(presenceJs.includes("OMNI_SUPABASE_CLIENT_PROMISE") && presenceJs.includes("@2.120.0"), "La présence doit réutiliser le client Supabase commun et une version épinglée.");

assert.ok(arcadeDiscoveryJs.includes("omni_arcade_favourites_v1") && arcadeDiscoveryJs.includes("omni_arcade_recent_v1"), "Les favoris et jeux récents de l'Arcade doivent être conservés localement.");
assert.ok(arcadeDiscoveryJs.includes("function applyFilters()") && arcadeDiscoveryJs.includes("normalizeText(item.searchText)"), "La recherche et les filtres de l'Arcade doivent fonctionner sur le texte des jeux.");
assert.ok(arcadeDiscoveryJs.includes("function renderFavouriteSettings()") && arcadeDiscoveryJs.includes("function recordRecent(id)"), "La gestion des favoris et l'historique des jeux récents sont absents.");
assert.ok(arcadeDiscoveryJs.includes("aria-live") && arcadeDiscoveryCss.includes("@media (max-width: 480px)"), "Les commandes Arcade doivent être accessibles et adaptées aux petits écrans.");
assert.ok(arcadeDiscoveryJs.includes("window.OMNI_ARCADE_DISCOVERY") && arcadeDiscoveryJs.includes("parseIdList"), "Les préférences Arcade doivent être normalisées et limitées aux mini-jeux connus.");
assert.ok(arcadeDiscoveryJs.includes("checkbox.checked = favourites.includes(item.id)") && arcadeDiscoveryJs.includes("if (writeList(STORAGE_FAVOURITES, nextFavourites))"), "Un favori non sauvegardé doit retrouver son état précédent.");
assert.ok(arcadeDiscoveryJs.includes("if (writeList(STORAGE_RECENT, next))") && arcadeDiscoveryJs.includes("JEUX RÉCENTS • RELANCER"), "Les jeux récents ne doivent annoncer que des relances, sans prétendre restaurer une partie.");
const arcadeStorageSandbox = {
  window: { localStorage: {
    blocked: true,
    getItem() { if (this.blocked) throw new Error("storage blocked"); return null; },
    setItem() { if (this.blocked) throw new Error("storage blocked"); }
  } },
  document: { readyState: "loading", addEventListener() {} },
  console: { warn() {} }
};
runInNewContext(arcadeDiscoveryJs, arcadeStorageSandbox);
const arcadeStorageApi = arcadeStorageSandbox.window.OMNI_ARCADE_DISCOVERY;
assert.deepEqual(
  JSON.parse(JSON.stringify(arcadeStorageApi.updateIdList(["snake"], "simon", true, ["simon","snake"], 4))),
  ["simon","snake"],
  "L’ajout d’un favori doit produire une liste validée et sans doublon."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(arcadeStorageApi.updateIdList(["simon","snake"], "simon", false, ["simon","snake"], 4))),
  ["snake"],
  "Le retrait d’un favori doit conserver les autres choix."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(arcadeStorageApi.updateIdList(["snake"], "unknown", true, ["simon","snake"], 4))),
  ["snake"],
  "Un identifiant de jeu inconnu ne doit jamais être ajouté."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(arcadeStorageApi.prependRecentId(["snake","word"], "snake", ["snake","word","memory"], 4))),
  ["snake","word"],
  "Relancer un jeu récent doit le replacer en tête sans créer de doublon."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(arcadeStorageApi.normalizeIds(["simon","snake"], null, 4))),
  [],
  "Un catalogue autorisé invalide doit échouer sans exception."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(arcadeStorageApi.normalizeIds(["simon","snake"], ["simon","snake"], Number.NaN))),
  [],
  "Une limite invalide ne doit pas produire un résultat imprévisible."
);
assert.equal(arcadeStorageApi.writeList("omni_test", ["simon"]), false, "Un échec de stockage doit être remonté.");
assert.equal(arcadeStorageApi.hasStorageWarning(), true, "Un échec local doit être visible comme avertissement.");
arcadeStorageSandbox.window.localStorage.blocked = false;
assert.equal(arcadeStorageApi.writeList("omni_recent_test", ["snake"]), true, "Une autre préférence peut être enregistrée après récupération du stockage.");
assert.equal(arcadeStorageApi.hasStorageWarning(), true, "La réussite de l'historique ne doit pas masquer l'échec antérieur des favoris.");
assert.deepEqual(
  JSON.parse(JSON.stringify(arcadeStorageApi.getStorageWarnings())),
  ["omni_test"],
  "Les avertissements doivent rester associés à leur clé de stockage."
);
assert.equal(arcadeStorageApi.writeList("omni_test", ["simon"]), true, "La préférence fautive doit pouvoir être enregistrée à nouveau.");
assert.equal(arcadeStorageApi.hasStorageWarning(), false, "Seule la réussite de la préférence fautive doit effacer son avertissement.");

assert.ok(achievementsJs.includes("omni_achievements_unlocked_v1") && achievementsJs.includes("window.OMNI_STATE"), "Les trophées doivent être calculés depuis la progression OMNI et enregistrés localement.");
assert.ok(achievementsJs.includes("function evaluate(state, recentGames = [])") && achievementsJs.includes("function normalizeUnlockedRecords(raw)"), "Le calcul et la validation des trophées sont absents.");
assert.ok(achievementsJs.includes("ne modifient pas les Points OMNI") && achievementsJs.includes("sauvegarderDonnees"), "Les trophées doivent rester décoratifs et se rafraîchir après les sauvegardes.");
assert.ok(achievementsCss.includes(".omni-achievement-grid") && achievementsCss.includes("@media (prefers-reduced-motion: reduce)"), "La salle des trophées doit être responsive et respecter la réduction des animations.");

assert.ok(html.includes("16 JEUX DISPONIBLES") && html.includes("ouvrirMiniJeu('minesweeper')") && html.includes('id="omni-game-minesweeper"') && html.includes("ouvrirMiniJeu('word')") && html.includes('id="omni-game-word"') && html.includes("ouvrirMiniJeu('maze')") && html.includes('id="omni-game-maze"') && html.includes("ouvrirMiniJeu('logic')") && html.includes('id="omni-game-logic"') && html.includes("ouvrirMiniJeu('slide')") && html.includes('id="omni-game-slide"') && html.includes("ouvrirMiniJeu('memory-pro')") && html.includes('id="omni-game-memory-pro"'), "Les seize mini-jeux doivent être intégrés au menu et à leurs panneaux.");
assert.ok(html.includes('href="./assets/css/omni-slide-puzzle.css"') && html.includes('<script src="./assets/js/omni-slide-puzzle.js"></script>'), "Le Puzzle Glissant doit charger ses fichiers dédiés.");
assert.ok(slidePuzzleCss.includes(".omni-slide-grid") && slidePuzzleCss.includes("@media(max-width:560px)") && slidePuzzleCss.includes("@keyframes omniSlideTileIn"), "Le Puzzle Glissant doit être stylé, animé et responsive.");
for (const id of ["omni-game-slide","omni-slide-size","omni-slide-moves","omni-slide-played","omni-slide-wins","omni-slide-best","omni-slide-grid","omni-slide-status","omni-slide-new"]) {
  assert.ok(html.includes('id="' + id + '"'), "Contrôle HTML du Puzzle Glissant absent : " + id);
}
assert.ok(js.includes('"slide"') && arcadeDiscoveryJs.includes('slide: "puzzle"') && globalSearchJs.includes('id: "slide"') && achievementsJs.includes('"logic", "slide"'), "Le Puzzle Glissant doit être relié à la navigation, la recherche, aux favoris et aux trophées.");
assert.ok(js.includes('"minesweeper": "./demineur.html"') && js.includes('"minesweeper"]') && js.includes('initialiserDemineur()'), "Démineur Cyber doit disposer d’une route autonome et d’une initialisation dédiée.");
assert.ok(arcadeDiscoveryJs.includes('"minesweeper": "puzzle"') && globalSearchJs.includes('id: "minesweeper"') && arcadeGuidesJs.includes('minesweeper: {') && achievementsJs.includes('"minesweeper"') && readFileSync("assets/js/omni-profile-showcase.js", "utf8").includes('"minesweeper": {'), "Démineur Cyber doit être relié aux filtres, à la recherche, au guide, aux favoris privés et aux trophées.");
assert.ok(html.includes('href="./assets/css/omni-minesweeper.css"') && html.includes('<script src="./assets/js/omni-minesweeper.js"></script>'), "Démineur Cyber doit charger ses fichiers dédiés.");
assert.ok(minesweeperCss.includes(".omni-minesweeper-grid") && minesweeperCss.includes("@media(max-width:620px)") && minesweeperCss.includes("@media(prefers-reduced-motion:reduce)") && minesweeperCss.includes("body.omni-reduce-motion"), "Démineur Cyber doit être responsive et respecter la réduction des mouvements.");
assert.ok(minesweeperCss.includes("grid-template-columns:repeat(3,minmax(0,1fr))"), "Les six indicateurs du Démineur doivent former une grille équilibrée sur ordinateur.");
for (const id of ["omni-game-minesweeper","omni-minesweeper-difficulty","omni-minesweeper-mode","omni-minesweeper-new","omni-minesweeper-grid","omni-minesweeper-status","minesweeper-flags","minesweeper-moves","minesweeper-revealed","minesweeper-played","minesweeper-wins","minesweeper-best"]) {
  assert.ok(html.includes('id="' + id + '"'), "Contrôle HTML du Démineur Cyber absent : " + id);
}
const minesweeperSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} }, console: { warn() {} } };
runInNewContext(minesweeperJs, minesweeperSandbox);
const minesweeperApi = minesweeperSandbox.window.OMNI_MINESWEEPER_API;
assert.ok(minesweeperApi && minesweeperApi.version === 1, "L’API du Démineur Cyber doit être disponible.");
assert.deepEqual(JSON.parse(JSON.stringify(minesweeperApi.difficulties)), {
  easy: { label: "Découverte", size: 8, mines: 10 },
  normal: { label: "Exploration", size: 9, mines: 14 },
  hard: { label: "Expert", size: 10, mines: 18 }
});
assert.equal(minesweeperApi.getNeighbors(0,8).length,3);
assert.equal(minesweeperApi.getNeighbors(27,8).length,8);
assert.equal(minesweeperApi.getNeighbors(-1,8).length,0);
for (const [level,size,mineCount] of [["easy",8,10],["normal",9,14],["hard",10,18]]) {
  const generated = minesweeperApi.createBoard(level, () => 0, 0);
  assert.equal(generated.length,size*size);
  assert.equal(generated.filter(cell=>cell.mine).length,mineCount,"Le nombre d’anomalies doit respecter le niveau "+level+".");
  assert.equal(generated[0].mine,false,"Le premier clic doit toujours être sans danger.");
  generated.forEach((cell,index)=>{
    if (!cell.mine) {
      const expected=minesweeperApi.getNeighbors(index,size).filter(next=>generated[next].mine).length;
      assert.equal(cell.adjacent,expected,"Chaque chiffre doit compter les anomalies voisines exactes.");
    }
  });
}
assert.equal(minesweeperApi.normalizeDifficulty("unknown"),"easy");
assert.equal(minesweeperApi.createEmptyBoard("normal").length,81);
const minesweeperSourceBoard=minesweeperApi.createBoard("easy",()=>0,0);
const firstReveal=minesweeperApi.revealCell(minesweeperSourceBoard,0,8);
assert.equal(firstReveal.outcome,"revealed");
assert.equal(firstReveal.board[0].revealed,true);
assert.equal(minesweeperSourceBoard[0].revealed,false,"La révélation ne doit pas muter le plateau source.");
const minesweeperSelectStart=minesweeperJs.indexOf("function selectCell(index)");
const minesweeperSafeGuard=minesweeperJs.indexOf("if (board[index].flagged || board[index].revealed)",minesweeperSelectStart);
const minesweeperBoardStart=minesweeperJs.indexOf("ensureBoard(index)",minesweeperSelectStart);
assert.ok(minesweeperSelectStart>=0 && minesweeperSafeGuard>minesweeperSelectStart && minesweeperSafeGuard<minesweeperBoardStart, "Une case déjà balisée ne doit pas consommer la garantie du premier clic sûr.");
const flagBoard=minesweeperApi.toggleFlagCell(minesweeperSourceBoard,2);
assert.equal(flagBoard[2].flagged,true);
assert.equal(minesweeperSourceBoard[2].flagged,false,"Le placement d’une balise ne doit pas muter le plateau source.");
assert.equal(minesweeperApi.toggleFlagCell(flagBoard,2)[2].flagged,false);
const revealedUnflaggedBoard=minesweeperApi.cloneBoard(minesweeperSourceBoard);
revealedUnflaggedBoard[2].revealed=true;
assert.equal(minesweeperApi.toggleFlagCell(revealedUnflaggedBoard,2)[2].flagged,false,"Une case révélée ne doit pas recevoir de nouvelle balise.");
const floodBoard=Array.from({length:9},(_,index)=>({mine:index===8,revealed:false,flagged:false,adjacent:0}));
floodBoard.forEach((cell,index)=>{
  if (!cell.mine) cell.adjacent=minesweeperApi.getNeighbors(index,3).filter(next=>floodBoard[next].mine).length;
});
const floodResult=minesweeperApi.revealCell(floodBoard,0,3);
assert.equal(floodResult.outcome,"revealed");
assert.equal(minesweeperApi.hasWon(floodResult.board),true,"Les zones vides doivent révéler toutes les cases sûres connectées.");
assert.equal(minesweeperApi.countRevealed(floodResult.board),8);
const mineReveal=minesweeperApi.revealCell(minesweeperSourceBoard,1,8);
assert.equal(mineReveal.outcome,"mine");
assert.equal(mineReveal.board[1].revealed,true);
assert.equal(minesweeperApi.hasWon(minesweeperSourceBoard),false);
const minesweeperStats=minesweeperApi.normalizeStats({
  version:1,
  played:{easy:4,normal:-2,hard:99999999},
  wins:{easy:8,normal:5,hard:3},
  bestMoves:{easy:32,normal:"invalid",hard:0}
});
assert.deepEqual(
  JSON.parse(JSON.stringify(minesweeperApi.incrementPlayed(minesweeperStats,"normal").played)),
  {easy:4,normal:1,hard:10000000},
  "Une partie ne doit compter qu'après une action valide et uniquement dans la difficulté sélectionnée."
);
assert.equal(minesweeperStats.played.normal,0,"L’incrémentation des parties ne doit pas muter le relevé précédent.");
assert.ok(minesweeperJs.includes("if (sessionCounted) return false") && minesweeperJs.includes("markPlayed();"), "Chaque session doit être comptée une seule fois après la première action.");
assert.deepEqual(JSON.parse(JSON.stringify(minesweeperStats)),{
  version:1,
  played:{easy:4,normal:0,hard:10000000},
  wins:{easy:4,normal:0,hard:3},
  bestMoves:{easy:32,normal:null,hard:null}
});
console.log("OMNI-APP : Démineur Cyber — générations sûres, indices, balises, cascade et records locaux vérifiés.");
const slidePuzzleSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(slidePuzzleJs, slidePuzzleSandbox);
const slidePuzzleApi = slidePuzzleSandbox.window.OMNI_SLIDE_PUZZLE_API;
assert.ok(slidePuzzleApi && slidePuzzleApi.version === 1, "L’API du Puzzle Glissant doit être exposée.");
assert.deepEqual(JSON.parse(JSON.stringify(slidePuzzleApi.makeSolvedBoard(3))), [1,2,3,4,5,6,7,8,0]);
assert.deepEqual(JSON.parse(JSON.stringify(slidePuzzleApi.makeSolvedBoard(4))), [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0]);
const slideBoard3 = slidePuzzleApi.createShuffledBoard(3, () => 0.37, 75);
const slideBoard4 = slidePuzzleApi.createShuffledBoard(4, () => 0.61, 110);
assert.equal(slidePuzzleApi.isSolvable(slideBoard3,3), true, "Chaque mélange 3×3 doit rester solvable.");
assert.equal(slidePuzzleApi.isSolvable(slideBoard4,4), true, "Chaque mélange 4×4 doit rester solvable.");
assert.equal(slidePuzzleApi.isSolved(slideBoard3,3), false, "Une nouvelle grille ne doit pas être déjà terminée.");
const slideOneMove = slidePuzzleApi.moveTile(slidePuzzleApi.makeSolvedBoard(3),7,3);
assert.equal(slideOneMove.moved,true);
assert.equal(slideOneMove.solved,false);
assert.equal(slidePuzzleApi.moveTile(slidePuzzleApi.makeSolvedBoard(3),0,3).moved,false, "Une tuile non voisine ne doit pas bouger.");
const slidePuzzleSource = slidePuzzleJs;
assert.ok(slidePuzzleSource.includes("gridNode.focus({ preventScroll: true })") && slidePuzzleSource.includes("ArrowUp: blank - size"), "Les commandes clavier doivent rester utilisables et suivre le sens des flèches.");
assert.equal(slidePuzzleApi.isSolvable([1,2,3,4,5,6,8,7,0],3),false, "Une permutation impaire 3×3 doit être détectée comme impossible.");
const slideStats = slidePuzzleApi.normalizeStats({played:{3:5,4:-2},wins:{3:8,4:7},bestMoves:{3:22,4:"bad"}});
assert.deepEqual(JSON.parse(JSON.stringify(slideStats)), {played:{3:5,4:0},wins:{3:5,4:0},bestMoves:{3:22,4:null}});
console.log("OMNI-APP : Puzzle Glissant intégré, mélanges solvables, mouvements légaux et statistiques locales vérifiés.");
assert.ok(html.includes('href="./assets/css/omni-memory-galaxy.css"') && html.includes('<script src="./assets/js/omni-memory-galaxy.js"></script>'), "Memory Galaxy doit charger ses fichiers dédiés.");
assert.ok(memoryGalaxyCss.includes(".omni-memory-galaxy-grid") && memoryGalaxyCss.includes("@media(max-width:680px)") && memoryGalaxyCss.includes("@keyframes omniMemoryGalaxyCardIn"), "Memory Galaxy doit être responsive, animé et lisible sur mobile.");
for (const id of ["omni-game-memory-pro","omni-memory-galaxy-size","omni-memory-galaxy-moves","omni-memory-galaxy-pairs","omni-memory-galaxy-played","omni-memory-galaxy-wins","omni-memory-galaxy-best","omni-memory-galaxy-grid","omni-memory-galaxy-status","omni-memory-galaxy-new"]) {
  assert.ok(html.includes('id="' + id + '"'), "Contrôle HTML de Memory Galaxy absent : " + id);
}
const memoryGalaxySandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(memoryGalaxyJs, memoryGalaxySandbox);
const memoryGalaxyApi = memoryGalaxySandbox.window.OMNI_MEMORY_GALAXY_API;
assert.ok(memoryGalaxyApi && memoryGalaxyApi.version === 1);
assert.equal(memoryGalaxyApi.createDeck(4).length,16);
assert.equal(memoryGalaxyApi.createDeck(6).length,36);
for (const size of [4,6]) {
  const deck = memoryGalaxyApi.createDeck(size);
  const counts = deck.reduce((map, card) => map.set(card.pairId, (map.get(card.pairId)||0)+1), new Map());
  assert.equal(counts.size, size * size / 2);
  assert.ok([...counts.values()].every(value => value === 2), "Chaque symbole doit apparaître exactement deux fois.");
  const shuffled = memoryGalaxyApi.shuffleDeck(deck, () => 0.27);
  assert.equal(shuffled.length, deck.length);
  assert.deepEqual(JSON.parse(JSON.stringify(deck)), JSON.parse(JSON.stringify(memoryGalaxyApi.createDeck(size))), "Le mélange ne doit pas modifier le paquet source.");
}
assert.equal(memoryGalaxyApi.resolvePair({pairId:2},{pairId:2}),"match");
assert.equal(memoryGalaxyApi.resolvePair({pairId:2},{pairId:3}),"mismatch");
assert.equal(memoryGalaxyApi.resolvePair(null,{pairId:2}),"invalid");
const galaxyStats = memoryGalaxyApi.normalizeStats({played:{4:5,6:-2},wins:{4:8,6:7},bestMoves:{4:22,6:"bad"}});
assert.deepEqual(JSON.parse(JSON.stringify(galaxyStats)),{played:{4:5,6:0},wins:{4:5,6:0},bestMoves:{4:22,6:null}});
assert.ok(arcadeDiscoveryJs.includes('"memory-pro": "memory"') && globalSearchJs.includes('id: "memory-pro"') && arcadeGuidesJs.includes('"memory-pro": {') && readFileSync("assets/js/omni-periodic-missions.js","utf8").includes('"memory-pro"'), "Memory Galaxy doit être relié aux filtres, guides et défis.");

assert.ok(arcadeDiscoveryJs.includes('word: "puzzle"'), "Mot Mystère doit être présent dans le filtre et l'historique de l'Arcade.");
assert.ok(achievementsJs.includes('"quiz", "word"'), "Mot Mystère doit être reconnu dans les activités récentes des trophées.");
assert.ok(wordGameJs.includes("function scoreGuess(answer, guess)") && wordGameJs.includes("function normalizeWord(value)"), "Les règles de lettres du Mot Mystère sont absentes.");
assert.ok(wordGameJs.includes("omni_word_game_stats_v1") && wordGameJs.includes("six essais") && wordGameJs.includes("window.OMNI_WORD_GAME_API"), "Le Mot Mystère doit avoir six essais, des statistiques locales et une API de test.");
assert.ok(wordGameCss.includes(".omni-word-tile.is-correct") && wordGameCss.includes(".omni-word-tile.is-present") && wordGameCss.includes("@media (max-width:480px)"), "Le plateau du Mot Mystère doit être lisible sur mobile.");

const wordGameSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} }, console: { warn() {} } };
runInNewContext(wordGameJs, wordGameSandbox);
const wordGameApi = wordGameSandbox.window.OMNI_WORD_GAME_API;
assert.ok(wordGameApi && wordGameApi.answers.length >= 20, "Le dictionnaire de mots du mini-jeu est incomplet.");
assert.equal(wordGameApi.normalizeWord("Écran!"), "ECRAN", "La normalisation doit accepter les accents et retirer la ponctuation.");
assert.deepEqual(
  JSON.parse(JSON.stringify(wordGameApi.scoreGuess("POMME", "MAMIE").map(item => item.status))),
  ["present","absent","correct","absent","correct"],
  "Le traitement des lettres en double doit compter correctement les lettres jaunes."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(wordGameApi.scoreGuess("PLAGE", "PLAGE").map(item => item.status))),
  ["correct","correct","correct","correct","correct"],
  "Un mot exact doit afficher cinq lettres correctement placées."
);
assert.equal(wordGameApi.scoreGuess("POMME", "MOT").length, 0, "Les propositions qui ne font pas cinq lettres doivent être rejetées.");

assert.ok(html.includes("16 JEUX DISPONIBLES") && html.includes("ouvrirMiniJeu('maze')") && html.includes('id="omni-game-maze"'), "Labyrinthe Cyber doit être intégré au menu et à la zone des mini-jeux.");
assert.ok(arcadeDiscoveryJs.includes('maze: "puzzle"') && achievementsJs.includes('"word", "maze"'), "Labyrinthe Cyber doit être relié aux filtres Arcade et aux trophées.");
assert.ok(mazeGameJs.includes("function generateMaze(") && mazeGameJs.includes("function hasPathToGoal("), "La génération et le contrôle de connectivité du labyrinthe sont absents.");
assert.ok(mazeGameJs.includes('setAttribute("role", "gridcell")') && mazeGameJs.includes('setAttribute("aria-label", "Couloir'), "Les cellules du labyrinthe doivent être nommées pour les lecteurs d'écran.");
assert.ok(mazeGameJs.includes("omni_maze_stats_v1") && mazeGameJs.includes("data-omni-maze-direction"), "Les statistiques locales ou les commandes tactiles du labyrinthe sont absentes.");
assert.ok(mazeGameCss.includes(".omni-maze-cell.wall-top") && mazeGameCss.includes("@media (max-width:480px)"), "Le plateau du labyrinthe doit être responsive et dessiner ses murs.");

assert.ok(globalSearchJs.includes("function searchCatalog(query, limit = 8)") && globalSearchJs.includes("window.OMNI_GLOBAL_SEARCH_API"), "Le moteur de recherche général et son index doivent être disponibles.");
assert.ok(globalSearchJs.includes("aria-autocomplete") && globalSearchJs.includes("aria-activedescendant") && globalSearchJs.includes("ArrowDown"), "La recherche générale doit prendre en charge la navigation clavier accessible.");
assert.ok(globalSearchCss.includes(".omni-global-search-results") && globalSearchCss.includes("@media (max-width:480px)"), "La recherche générale doit être responsive.");

assert.ok(html.includes("16 JEUX DISPONIBLES") && html.includes("ouvrirMiniJeu('math')") && html.includes('id="omni-game-math"'), "Calcul Mental doit être intégré au menu et à la zone des mini-jeux.");
assert.ok(arcadeDiscoveryJs.includes('math: "puzzle"') && achievementsJs.includes('"maze", "math"') && globalSearchJs.includes('id: "math"'), "Calcul Mental doit être relié aux filtres Arcade, aux trophées et à la recherche.");
assert.ok(mathGameJs.includes("function createQuestion(") && mathGameJs.includes("totalQuestions: TOTAL_QUESTIONS"), "Le générateur et les dix questions du Calcul Mental sont absents.");
assert.ok(mathGameJs.includes("omni_math_game_stats_v1"), "Les statistiques locales du Calcul Mental sont absentes.");
assert.ok(mathGameCss.includes(".omni-math-answer.is-correct") && mathGameCss.includes("@media (max-width:480px)"), "Le Calcul Mental doit fournir un retour visuel et une mise en page mobile.");

const mathSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} }, console: { warn() {} } };
runInNewContext(mathGameJs, mathSandbox);
const mathApi = mathSandbox.window.OMNI_MATH_GAME_API;
assert.ok(mathApi && mathApi.totalQuestions === 10, "Le Calcul Mental doit proposer dix questions.");
for (const level of [1, 3, 5]) {
  const question = mathApi.createQuestion(level, () => 0.5);
  const expected = question.operator === "+" ? question.a + question.b : question.operator === "-" ? question.a - question.b : question.a * question.b;
  assert.equal(question.answer, expected, "Le résultat doit correspondre à l'opération affichée.");
  assert.equal(question.options.length, 4, "Chaque question doit présenter quatre réponses.");
  assert.equal(new Set(question.options).size, 4, "Les quatre réponses doivent être différentes.");
  assert.ok(question.options.every(Number.isSafeInteger), "Les réponses doivent être des entiers sûrs.");
  assert.equal(question.options[question.correctIndex], question.answer, "L'index de la bonne réponse doit être exact.");
  assert.ok(question.level >= 1 && question.level <= 5, "Le niveau doit rester entre 1 et 5.");
}


const globalSearchSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(globalSearchJs, globalSearchSandbox);
const globalSearchApi = globalSearchSandbox.window.OMNI_GLOBAL_SEARCH_API;
assert.ok(globalSearchApi && globalSearchApi.catalog.length >= 30, "L'index de recherche OMNI doit contenir les pages et jeux.");
assert.deepEqual(
  JSON.parse(JSON.stringify(globalSearchApi.searchCatalog("labyrinthe").map(item => item.id))),
  ["maze"],
  "La recherche générale doit trouver le Labyrinthe Cyber."
);
assert.ok(
  globalSearchApi.searchCatalog("mot mystere").some(item => item.id === "word"),
  "La recherche doit ignorer les accents pour retrouver Mot Mystère."
);
assert.ok(
  globalSearchApi.searchCatalog("Mot-Mystère").some(item => item.id === "word"),
  "La recherche doit normaliser la ponctuation et les accents."
);
assert.ok(
  globalSearchApi.searchCatalog("demineur").some(item => item.id === "minesweeper"),
  "La recherche générale doit retrouver Démineur Cyber sans exiger d’accent."
);
assert.ok(
  globalSearchApi.searchCatalog("sauvegarde cloud").some(item => item.id === "account"),
  "La recherche doit retrouver les raccourcis de compte et de sauvegarde."
);
assert.ok(globalSearchApi.searchCatalog("mon profil").some(item => item.tab === "profile"), "La recherche doit ouvrir la page Mon profil.");
assert.ok(globalSearchApi.searchCatalog("progression").some(item => item.tab === "progression"), "La recherche doit ouvrir la page Progression.");

const mazeSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} }, console: { warn() {} } };
runInNewContext(mazeGameJs, mazeSandbox);
const mazeApi = mazeSandbox.window.OMNI_MAZE_API;
assert.ok(mazeApi && mazeApi.version === 1, "L'API du Labyrinthe Cyber doit être disponible.");
const testMaze = mazeApi.generateMaze(8, 7, () => 0.5);
assert.equal(testMaze.cells.length, 8, "Le générateur doit créer le nombre de lignes demandé.");
assert.equal(testMaze.cells[0].length, 7, "Le générateur doit créer le nombre de colonnes demandé.");
assert.equal(mazeApi.hasPathToGoal(testMaze), true, "Chaque labyrinthe généré doit avoir un chemin vers la sortie.");
for (let row = 0; row < testMaze.rows; row += 1) {
  for (let col = 0; col < testMaze.cols; col += 1) {
    const cell = testMaze.cells[row][col];
    if (col < testMaze.cols - 1) assert.equal(cell.walls.right, testMaze.cells[row][col + 1].walls.left, "Les murs entre deux cellules doivent être symétriques.");
    if (row < testMaze.rows - 1) assert.equal(cell.walls.bottom, testMaze.cells[row + 1][col].walls.top, "Les murs entre deux cellules doivent être symétriques.");
  }
}
const achievementsSandbox = {
  window: { OMNI_STATE: {} },
  document: { readyState: "loading", addEventListener() {} }
};
runInNewContext(achievementsJs, achievementsSandbox);
const achievementsApi = achievementsSandbox.window.OMNI_ACHIEVEMENTS_API;
assert.ok(achievementsApi && achievementsApi.definitions.length >= 15, "Le catalogue de trophées OMNI est incomplet.");
assert.ok(achievementsApi.version === 2 && achievementsApi.definitions.every(item => item.icon), "Le catalogue doit exposer les icônes réelles des trophées.");
assert.deepEqual(
  JSON.parse(JSON.stringify(achievementsApi.evaluate({
    pizzaClicks: 100,
    clickPower: 2,
    pizzasPerSec: 0,
    cardsCollection: { a: 1, b: 2, c: 1 },
    unlockedAvatars: ["🤖", "👽"],
    unlockedThemes: ["midnight", "nebula"],
    dailyContracts: { claimed: ["pizza"] },
    discoveries: ["first-skin"],
    secrets: ["first"],
    capsules: [],
    profileGallery: [],
    playTimeSeconds: 600
  }, ["snake", "memory", "quiz", "memory-pro"]))),
  ["first-click","pizza-clicks-100","first-upgrade","first-card","three-cards","first-avatar","first-theme","first-contract","first-discovery","first-secret","three-arcade-games","first-memory-galaxy","playtime-10-min"],
  "Les critères des trophées doivent reconnaître correctement la progression existante sans attribuer de monnaie."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(achievementsApi.evaluate({}, ["minesweeper"]))),
  ["first-minesweeper"],
  "La découverte de Démineur Cyber doit débloquer uniquement son trophée de découverte, sans monnaie."
);
const normalizedAchievementRecords = achievementsApi.normalizeUnlockedRecords([
  { id: "first-click", unlockedAt: "2026-12-12T12:00:00.000Z" },
  { id: "first-click", unlockedAt: "2026-12-12T12:00:00.000Z" },
  { id: "unknown", unlockedAt: "2026-12-12T12:00:00.000Z" },
  { id: "first-card", unlockedAt: "not-a-date" }
]);
assert.deepEqual(
  JSON.parse(JSON.stringify(normalizedAchievementRecords.map(item => item.id))),
  ["first-click"],
  "Les trophées sauvegardés doivent rejeter doublons, identifiants inconnus et dates invalides."
);
const globalAchievementEvents = [];
const globalAchievementStorage = new Map();
const globalAchievementSandbox = {
  window: {
    OMNI_STATE: { pizzaClicks: 0 },
    localStorage: {
      getItem(key) { return globalAchievementStorage.get(key) ?? null; },
      setItem(key, value) { globalAchievementStorage.set(key, String(value)); }
    },
    CustomEvent: class {
      constructor(type, options = {}) { this.type = type; this.detail = options.detail || null; }
    },
    sauvegarderDonnees() { return true; }
  },
  document: {
    readyState: "complete",
    getElementById() { return null; },
    addEventListener() {},
    dispatchEvent(event) { globalAchievementEvents.push(event); return true; }
  },
  console: { warn() {} },
  Date
};
runInNewContext(achievementsJs, globalAchievementSandbox);
assert.equal(globalAchievementEvents.length, 0, "Aucun trophée ne doit être attribué avant que le critère soit atteint.");
globalAchievementSandbox.window.OMNI_STATE.pizzaClicks = 1;
assert.equal(globalAchievementSandbox.window.sauvegarderDonnees(), true);
assert.equal(globalAchievementEvents.length, 1, "Un trophée doit être détecté même lorsque la page Progression n'est pas chargée.");
assert.equal(globalAchievementEvents[0].type, "omni:achievement-unlocked");
assert.equal(globalAchievementEvents[0].detail.id, "first-click");
const globalAchievementRecords = JSON.parse(globalAchievementStorage.get("omni_achievements_unlocked_v1"));
assert.deepEqual(globalAchievementRecords.map(item => item.id), ["first-click"]);
globalAchievementSandbox.window.sauvegarderDonnees();
assert.equal(globalAchievementEvents.length, 1, "Un trophée déjà attribué ne doit pas déclencher deux notifications.");
assert.ok(achievementsJs.includes("function refreshAchievements()") && achievementsJs.indexOf("const { earnedIds, newlyUnlocked } = refreshAchievements();") < achievementsJs.indexOf("if (!root || !status) return;"), "Le calcul des trophées doit être indépendant de l'interface Progression.");
const arcadeDiscoverySandbox = {
  window: {},
  document: { readyState: "loading", addEventListener() {} }
};
runInNewContext(arcadeDiscoveryJs, arcadeDiscoverySandbox);
const arcadeDiscoveryApi = arcadeDiscoverySandbox.window.OMNI_ARCADE_DISCOVERY;
assert.ok(arcadeDiscoveryApi && arcadeDiscoveryApi.version === 2, "Le module de découverte Arcade doit s'initialiser.");
assert.deepEqual(
  JSON.parse(JSON.stringify(arcadeDiscoveryApi.normalizeIds(
    '["simon","snake","snake","unknown",7]',
    ["simon","snake","memory"],
    2
  ))),
  ["simon","snake"],
  "La normalisation des favoris doit éliminer doublons, identifiants inconnus et valeurs invalides."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(arcadeDiscoveryApi.normalizeIds(
    '["quiz","morpion","pong"]',
    ["quiz","morpion","pong"],
    2
  ))),
  ["quiz","morpion"],
  "La liste des jeux récents doit respecter sa limite de quatre (ou moins si configurée)."
);
assert.ok(html.includes('id="omni-community-runtime-status"') && platformJs.includes("function setCommunityStatus"), "Le statut accessible du flux communautaire est absent.");
assert.ok(enhancementCss.includes("omni-account-orb") && enhancementCss.includes("@keyframes omniCommunityEnter") && enhancementCss.includes("@media (prefers-reduced-motion: reduce)"), "Les animations du compte et de la communauté ou la réduction des mouvements sont absentes.");

// BASELINE ANTI-RÉGRESSION — ÉCONOMIE ET RÉCOMPENSES OMNI
// Ces valeurs constituent une référence de protection : ne pas les modifier
// sans demande explicite. Les tests comparent les données réelles du jeu.

function readLiteralDeclaration(name, kind = "array") {
  const pattern = kind === "object"
    ? new RegExp("const\\s+" + name + "\\s*=\\s*(\\{[\\s\\S]*?\n\\});")
    : new RegExp("const\\s+" + name + "\\s*=\\s*(\\[[\\s\\S]*?\n\\]);");
  const match = js.match(pattern);
  assert.ok(match, "Déclaration économique absente : " + name);
  return JSON.parse(JSON.stringify(runInNewContext("(" + match[1] + ")", {})));
}

assert.ok(
  js.includes('pizzas: 0, clickPower: 1, pizzasPerSec: 0, omniPoints: 0'),
  "Les valeurs initiales du clicker et des Points OMNI doivent rester inchangées."
);

const expectedShopOffers = [
  [1,15,1,0],[2,50,0,1],[3,150,2,0],[4,500,0,5],
  [5,1200,6,0],[6,3200,0,15],[7,8000,25,0],[8,22000,0,70],
  [9,60000,150,0],[10,180000,0,450],[11,500000,900,0],
  [12,1500000,0,3500],[13,5000000,8000,0],[14,18000000,0,45000],
  [15,65000000,100000,0],[16,250000000,0,700000]
];
const shopOffers = readLiteralDeclaration("OFFRES_BOUTIQUE");
assert.deepEqual(
  shopOffers.map(item => [item.id,item.cost,item.power,item.cps]),
  expectedShopOffers,
  "Les 16 améliorations Pizza Clicker (prix et bonus initiaux) doivent rester inchangées."
);
assert.ok(shopOffers.every(item => Number.isSafeInteger(item.cost) && item.cost > 0), "Les prix de départ des améliorations Pizza Clicker doivent être des entiers positifs.");
assert.ok(
  js.includes("item.cost = Math.floor(item.cost * 1.25)"),
  "La progression de prix de la boutique Pizza Clicker doit conserver son multiplicateur actuel."
);

const protectedCatalogues = [
  {
    name: "SKINS_LIST",
    expected: [["🍕",0],["👑",50],["🌌",100],["🤖",180],["🍩",260],["🐉",390],["💎",560],["🌋",800]]
  },
  {
    name: "EFFECTS_LIST",
    expected: [["cyan",0],["fire",40],["purple",90],["gold",140],["matrix",190],["rainbow",260]]
  },
  {
    name: "THEMES_LIST",
    expected: [["midnight",0],["aurora",90],["matrix",140],["sunset",190],["ocean",240],["nebula",320]]
  },
  {
    name: "AVATARS_LIST",
    expected: [["🤖",0],["👽",60],["👑",100],["🦊",140],["🥷",180],["🦁",230],["👾",290],["🐉",380]]
  },
  {
    name: "PROFILE_GALLERY_SLOTS",
    expected: [["profile-slot-1",40],["profile-slot-2",70],["profile-slot-3",110],["profile-slot-4",180],["profile-slot-5",260],["profile-slot-6",380]]
  }
];
for (const catalogue of protectedCatalogues) {
  const items = readLiteralDeclaration(catalogue.name);
  assert.deepEqual(
    items.map(item => [item.id,item.cost]),
    catalogue.expected,
    "Les prix du catalogue " + catalogue.name + " doivent rester inchangés."
  );
  assert.equal(new Set(items.map(item => item.id)).size, items.length, "Les identifiants doivent rester uniques dans " + catalogue.name + ".");
  assert.ok(items.every(item => Number.isSafeInteger(item.cost) && item.cost >= 0), "Chaque prix doit rester un entier positif ou nul dans " + catalogue.name + ".");
}

assert.ok(
  js.includes("const OMNI_PREMIUM_WHEEL_COST = 180;"),
  "Le déblocage cosmétique de la roue doit conserver son prix actuel de 180 Points OMNI."
);
const wheelTables = readLiteralDeclaration("WHEEL_REWARD_TABLES", "object");
const simplifyWheel = table => table.map(item => [item.type,item.amount]);
assert.deepEqual(
  simplifyWheel(wheelTables.classic),
  [["omni",25],["pizza",250],["omni",50],["pizza",350],["omni",100],["pizza",500]],
  "Les récompenses de la roue classique doivent rester inchangées."
);
assert.deepEqual(
  simplifyWheel(wheelTables.premium),
  [["omni",50],["pizza",500],["omni",75],["pizza",800],["omni",120],["pizza",1200]],
  "Les récompenses de la roue premium doivent rester inchangées."
);
assert.ok(wheelTables.classic.length === 6 && wheelTables.premium.length === 6, "Chaque roue doit conserver six segments.");
assert.ok(
  [...wheelTables.classic, ...wheelTables.premium].every(item => Number.isSafeInteger(item.amount) && item.amount > 0),
  "Chaque récompense de roue doit rester un montant virtuel positif et entier."
);
assert.ok(
  js.includes("Math.floor(Math.random() * rewards.length)"),
  "Chaque segment de la roue doit conserver une probabilité uniforme."
);

const cards = readLiteralDeclaration("cardsList");
assert.deepEqual(
  cards.map(card => [card.id,card.weight]),
  [
    ["mini-bot-neon",38],["renard-pixel",27],["matrix-hacker",18],
    ["soucoupe-neon",10],["dragon-cyber",5],["pizza-quantique",2]
  ],
  "Les poids de tirage des six cartes doivent rester inchangés."
);
assert.equal(cards.reduce((total,card) => total + card.weight, 0), 100, "Les poids des cartes doivent totaliser 100.");
assert.ok(cards.every(card => Number.isSafeInteger(card.weight) && card.weight > 0), "Chaque poids de carte doit rester strictement positif.");

const dailyContractStart = js.indexOf("function creerContratsQuotidiensOMNI(date)");
const dailyContractEnd = dailyContractStart < 0 ? -1 : js.indexOf("\n}", dailyContractStart);
assert.ok(dailyContractStart >= 0 && dailyContractEnd > dailyContractStart, "La fonction des contrats quotidiens doit exister.");
const dailyContractSource = js.slice(dailyContractStart, dailyContractEnd + 2);
const createDailyContracts = runInNewContext("(" + dailyContractSource + ")", {});
const dailyContracts = JSON.parse(JSON.stringify(createDailyContracts("2026-12-12")));
assert.deepEqual(
  dailyContracts.map(item => [item.id,item.target,item.reward]),
  [["pizza",20,15],["dilemma",1,20],["explore",3,20]],
  "Les récompenses des trois contrats quotidiens doivent rester à 15, 20 et 20 Points OMNI."
);
assert.ok(dailyContracts.every(item => Number.isSafeInteger(item.target) && item.target > 0), "Les objectifs quotidiens doivent rester positifs et entiers.");

console.log("OMNI-APP : baseline anti-régression des prix, bonus, cartes et récompenses vérifiée.");

console.log("OMNI-APP : contrôles statiques réussis (modules existants, missions, communauté, présence, roue 2.0, interactions globales, audio, thèmes, accessibilité et SEO).");


// TABLEAU DE BORD PERSONNEL — lecture seule des données de progression existantes.
assert.ok(html.includes('href="./assets/css/omni-home-dashboard.css"') && html.includes('src="./assets/js/omni-home-dashboard.js"'), "Le tableau de bord personnel doit être chargé.");
assert.ok(homeDashboardCss.includes(".omni-home-dashboard-grid") && homeDashboardCss.includes("@media (prefers-reduced-motion:reduce)"), "Le tableau de bord doit rester responsive et respecter la réduction des animations.");
const homeDashboardSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(homeDashboardJs, homeDashboardSandbox);
const homeDashboardApi = homeDashboardSandbox.window.OMNI_HOME_DASHBOARD_API;
assert.ok(homeDashboardApi && homeDashboardApi.version === 3, "L'API du tableau de bord doit être disponible.");
assert.equal(homeDashboardApi.maxHomeShortcuts, 9);
assert.equal(homeDashboardApi.pickRandomGame(["snake","word","memory","snake"], () => 0), "snake");
assert.equal(homeDashboardApi.pickRandomGame(["snake","word","memory"], () => 0.5), "word");
assert.equal(homeDashboardApi.pickRandomGame(["snake","word","memory"], () => 1), "memory");
assert.equal(homeDashboardApi.pickRandomGame(["bad ID","word"], () => 0), "word");
assert.equal(homeDashboardApi.pickRandomGame([], () => 0), null);
assert.equal(homeDashboardApi.pickRandomGame("snake", () => 0), null);
assert.equal(homeDashboardApi.pickRandomGame(["snake","word"], () => Number.NaN), "snake");
assert.ok(homeDashboardJs.includes("Surprends-moi") && homeDashboardJs.includes("pickRandomGame(availableGames())"), "Le tableau de bord doit proposer un lancement surprise parmi les jeux disponibles.");
assert.ok(homeDashboardJs.includes("Relancer mon dernier jeu") && homeDashboardJs.includes("elle ne restaure pas une partie en cours") && homeDashboardJs.includes('makeButton("↻ Relancer " + first.icon'), "Le tableau de bord doit décrire honnêtement la relance du dernier jeu sans promettre une reprise de sauvegarde.");
assert.ok(homeDashboardJs.includes("omni-home-dashboard-history-status") && homeDashboardJs.includes("Impossible d’effacer l’historique"), "L’effacement de l’historique doit annoncer clairement un échec du stockage local.");
assert.ok(homeDashboardCss.includes(".omni-home-dashboard-history-status"), "Le statut d’effacement de l’historique doit être lisible.");
assert.ok(homeDashboardJs.includes('setAttribute("aria-live", "polite")') && homeDashboardJs.includes("Aucun bonus automatique"), "Le lancement surprise doit annoncer son résultat et ne pas créer de bonus.");
assert.ok(homeDashboardCss.includes(".omni-home-dashboard-surprise-button") && homeDashboardCss.includes(":focus-visible"), "Le bouton surprise doit avoir un style accessible au clavier.");
assert.deepEqual(
  JSON.parse(JSON.stringify(homeDashboardApi.defaultHomeShortcuts)),
  ["arcade","clicker","progression","profile","cards","codex","points","universe","notifications"],
  "Les neuf raccourcis déjà présents doivent rester disponibles par défaut."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(homeDashboardApi.normalizeHomeShortcuts('["arcade","profile","arcade","unknown","home","points"]'))),
  ["arcade","profile","points"],
  "Les raccourcis personnalisés doivent être dédupliqués et limités aux pages OMNI autorisées."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(homeDashboardApi.normalizeHomeShortcuts(["arcade","clicker","progression","profile","cards","codex","points","universe","notifications","community","shop"]))),
  ["arcade","clicker","progression","profile","cards","codex","points","universe","notifications"],
  "La limite de neuf raccourcis doit être appliquée sans modifier les pages existantes."
);
assert.equal(homeDashboardApi.normalizeHomeShortcuts("invalid").length, 0);
assert.ok(homeDashboardJs.includes("omni_home_shortcuts_v1") && homeDashboardJs.includes("data-omni-dashboard-shortcuts"), "Les raccourcis doivent utiliser un stockage dédié et un rendu identifié.");
assert.ok(homeDashboardJs.includes("window.localStorage.setItem(STORAGE_HOME_SHORTCUTS") && !homeDashboardJs.includes("OMNI_SUPABASE_CLIENT"), "Les raccourcis doivent rester privés et locaux.");
assert.ok(homeDashboardCss.includes(".omni-home-dashboard-shortcut-controls") && homeDashboardCss.includes("@media (max-width:480px)"), "L’éditeur de raccourcis doit être utilisable sur mobile.");
assert.ok(homeDashboardJs.includes("Puzzle Glissant : range les tuiles dans l'ordre."), "Le tableau de bord doit annoncer le nouveau mini-jeu.");
assert.deepEqual(
  JSON.parse(JSON.stringify(homeDashboardApi.normalizeIds('["maze","snake","maze","unknown"]', ["maze","word","snake","math"], 4))),
  ["maze","snake"],
  "Les jeux récents doivent être validés et dédupliqués."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(homeDashboardApi.normalizeIds(["word","word","math","invalid"], ["maze","word","snake","math"], 2))),
  ["word","math"],
  "Les favoris doivent être validés, uniques et limités."
);
assert.equal(homeDashboardApi.normalizeTrophyCount('[{"id":"a"},{"id":"a"},{"id":"b"},null]'), 2, "Les trophées doivent être comptés une seule fois.");
const dashboardSnapshot = homeDashboardApi.createSnapshot(
  { username: "  Nexor  ", omniPoints: 123, pizzas: 456, dailyContracts: { claimed: ["pizza","dilemma"] } },
  '["maze","math"]', '["word","math"]', '[{"id":"a"},{"id":"a"},{"id":"b"}]', ["maze","word","math"], 16
);
assert.equal(dashboardSnapshot.username, "Nexor");
assert.equal(dashboardSnapshot.points, 123, "Le tableau de bord doit afficher le solde réel de Points OMNI.");
assert.equal(dashboardSnapshot.pizzas, 456);
assert.deepEqual(JSON.parse(JSON.stringify(dashboardSnapshot.recentGames)), ["maze","math"]);
assert.deepEqual(JSON.parse(JSON.stringify(dashboardSnapshot.favouriteGames)), ["word","math"]);
assert.equal(dashboardSnapshot.trophies, 2);
assert.equal(dashboardSnapshot.totalTrophies, 16);
assert.equal(dashboardSnapshot.claimedContracts, 2);
assert.equal(homeDashboardApi.createSnapshot({ username: "Joueur", omniPoints: -20 }, "invalid", null, null, [], 0).points, 0);


// LISTE DE SOUHAITS DE LA BOUTIQUE — favoris privés, sans impact économique.
assert.ok(html.includes('href="./assets/css/omni-shop-wishlist.css"') && html.includes('src="./assets/js/omni-shop-wishlist.js"'), "La liste de souhaits de la boutique doit être chargée.");
assert.ok(js.includes("data-omni-shop-category") && js.includes("data-omni-shop-item-id"), "Les cartes cosmétiques doivent identifier leur catégorie et leur objet sans changer le prix.");
assert.ok(shopWishlistJs.includes("omni_shop_wishlist_v1") && shopWishlistJs.includes("function normalizeWishlist(raw)"), "La liste de souhaits locale et sa validation sont absentes.");
assert.ok(shopWishlistJs.includes("genererCartesCosmetiques") && shopWishlistJs.includes("changerCategorieBoutique") && shopWishlistJs.includes("profile-gallery-shop-grid"), "La liste de souhaits doit rester synchronisée avec les rendus et catégories de la boutique.");
assert.ok(shopWishlistJs.includes("aria-pressed") && shopWishlistJs.includes("Ma liste de souhaits"), "Les favoris doivent être contrôlables et accessibles.");
assert.ok(shopWishlistCss.includes(".omni-shop-wishlist-toggle") && shopWishlistCss.includes("@media (max-width:480px)"), "Les commandes de liste de souhaits doivent être responsives.");

const shopWishlistSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(shopWishlistJs, shopWishlistSandbox);
const shopWishlistApi = shopWishlistSandbox.window.OMNI_SHOP_WISHLIST_API;
assert.ok(shopWishlistApi && shopWishlistApi.version === 1, "L'API de liste de souhaits doit être disponible.");
assert.deepEqual(
  JSON.parse(JSON.stringify(shopWishlistApi.normalizeWishlist([
    "skins|🍕","skins|🍕","gallery|profile-slot-1","unknown|item","bad","avatars|","themes|nebula"
  ]))),
  ["skins|🍕","gallery|profile-slot-1","themes|nebula"],
  "La liste de souhaits doit éliminer les doublons et les catégories/identifiants invalides."
);


// VALIDATION DE SAUVEGARDE — vérification pure du format et des champs obligatoires.
const backupValidatorStart = js.indexOf("function validerEnveloppeSauvegardeOMNI(enveloppe)");
const backupValidatorEnd = backupValidatorStart < 0 ? -1 : js.indexOf("\n}", backupValidatorStart);
assert.ok(backupValidatorStart >= 0 && backupValidatorEnd > backupValidatorStart, "La fonction de validation des sauvegardes doit exister.");
const backupValidatorSource = js.slice(backupValidatorStart, backupValidatorEnd + 2);
const validateBackupEnvelope = runInNewContext("(" + backupValidatorSource + ")", {
  OMNI_BACKUP_FORMAT: "omni-app-backup",
  OMNI_BACKUP_VERSION: 1
});
const validBackupSave = {
  username: "Joueur OMNI",
  pizzas: 250,
  omniPoints: 120,
  unlockedAvatars: [],
  unlockedSkins: ["🍕"],
  unlockedEffects: ["cyan"],
  unlockedThemes: ["midnight"],
  discoveries: [],
  secrets: [],
  capsules: [],
  profileGallery: [],
  unlockedProfileSlots: []
};
const validBackupEnvelope = {
  format: "omni-app-backup",
  version: 1,
  app: "OMNI-APP",
  exportedAt: "2026-12-12T00:00:00.000Z",
  save: validBackupSave
};
const validBackupBefore = JSON.stringify(validBackupEnvelope);
const checkedBackup = validateBackupEnvelope(validBackupEnvelope);
assert.equal(checkedBackup.username, "Joueur OMNI");
assert.equal(checkedBackup.pizzas, 250);
assert.equal(checkedBackup.omniPoints, 120);
assert.equal(JSON.stringify(validBackupEnvelope), validBackupBefore, "La validation ne doit modifier aucune donnée de la sauvegarde.");

function assertBackupRejected(candidate, expectedMessage) {
  let actualMessage = "";
  try {
    validateBackupEnvelope(candidate);
  } catch (error) {
    actualMessage = String(error && error.message || error);
  }
  assert.ok(actualMessage.includes(expectedMessage), "La sauvegarde invalide devait être refusée : " + expectedMessage);
}
assertBackupRejected(null, "sauvegarde OMNI-APP reconnue");
assertBackupRejected({ ...validBackupEnvelope, format: "other-format" }, "sauvegarde OMNI-APP reconnue");
assertBackupRejected({ ...validBackupEnvelope, version: 99 }, "sauvegarde OMNI-APP reconnue");
assertBackupRejected({ ...validBackupEnvelope, app: "OTHER" }, "sauvegarde OMNI-APP reconnue");
assertBackupRejected({ ...validBackupEnvelope, save: null }, "incomplète ou contient des données invalides");
assertBackupRejected({ ...validBackupEnvelope, save: [] }, "incomplète ou contient des données invalides");
assertBackupRejected({
  ...validBackupEnvelope,
  save: { ...validBackupSave, username: 5 }
}, "incomplète ou contient des données invalides");
assertBackupRejected({
  ...validBackupEnvelope,
  save: { ...validBackupSave, pizzas: -1 }
}, "incomplète ou contient des données invalides");
assertBackupRejected({
  ...validBackupEnvelope,
  save: { ...validBackupSave, omniPoints: -1 }
}, "incomplète ou contient des données invalides");
assertBackupRejected({
  ...validBackupEnvelope,
  save: { ...validBackupSave, omniPoints: "NaN" }
}, "incomplète ou contient des données invalides");
const incompleteBackup = { ...validBackupSave };
delete incompleteBackup.unlockedThemes;
assertBackupRejected({ ...validBackupEnvelope, save: incompleteBackup }, "incomplète ou contient des données invalides");
assertBackupRejected({
  ...validBackupEnvelope,
  save: { ...validBackupSave, profileGallery: Array.from({ length: 7 }, (_, index) => ({ id: index })) }
}, "incomplète ou contient des données invalides");
assert.ok(js.includes("const sauvegarde = validerEnveloppeSauvegardeOMNI(enveloppe);"), "L'import réel doit utiliser la même validation testée ici.");


// APERÇU DE PROFIL — rendu sûr, aperçu direct et respect du réglage privé.
const profilePreviewJs = readFileSync("assets/js/omni-profile-preview.js", "utf8");
const profilePreviewCss = readFileSync("assets/css/omni-profile-preview.css", "utf8");
assert.ok(html.includes('href="./assets/css/omni-profile-preview.css"') && html.includes('src="./assets/js/omni-profile-preview.js"'), "Le module d’aperçu du profil doit être chargé.");
assert.ok(html.includes('id="omni-profile-preview-nickname"') && html.includes('id="omni-profile-preview-bio"') && html.includes('id="omni-profile-preview-visibility"'), "Les éléments de l’aperçu du profil doivent être présents.");
assert.ok(html.includes('id="omni-profile-public" type="checkbox"') && !html.includes('id="omni-profile-public" type="checkbox" checked'), "La visibilité publique doit être désactivée par défaut dans le formulaire.");
assert.ok(platformJs.includes('data.is_public === true'), "Le chargement doit préserver uniquement le choix public explicite d’un profil existant.");
const profilePrivacyMigration = readFileSync("supabase/migrations/20261213210439_omni_private_profile_default.sql", "utf8");
const normalizedProfilePrivacyMigration = profilePrivacyMigration.toUpperCase().replaceAll("\n", " ").replaceAll("  ", " ");
assert.ok(normalizedProfilePrivacyMigration.includes("ALTER TABLE PUBLIC.OMNI_PROFILES ALTER COLUMN IS_PUBLIC SET DEFAULT FALSE;"), "La migration doit rendre les nouveaux profils privés par défaut.");
assert.ok(!profilePrivacyMigration.toUpperCase().includes("UPDATE PUBLIC.OMNI_PROFILES"), "La migration ne doit pas modifier la visibilité des profils existants.");
assert.ok(platformJs.includes("actualiserApercuProfilOMNI"), "La lecture et l’enregistrement du profil doivent actualiser l’aperçu.");
assert.ok(profilePreviewCss.includes(".omni-profile-preview-card") && profilePreviewCss.includes("@media (max-width: 480px)"), "L’aperçu du profil doit être lisible sur petits écrans.");
assert.ok(html.includes('id="omni-profile-preview-card"') && html.includes('id="omni-profile-preview-theme"') && html.includes('id="omni-profile-preview-theme-status"'), "Le choix de thème doit être présent dans l’aperçu du profil.");
assert.ok(profilePreviewCss.includes('[data-profile-theme="aurora"]') && profilePreviewCss.includes('[data-profile-theme="sunset"]') && profilePreviewCss.includes('[data-profile-theme="mono"]'), "Les quatre thèmes visuels doivent avoir des styles dédiés.");
assert.ok(profilePreviewJs.includes("omni_profile_preview_theme_v1") && !profilePreviewJs.includes("OMNI_SUPABASE_CLIENT"), "Le thème doit utiliser un stockage local indépendant du compte cloud.");
assert.ok(!profilePreviewJs.includes("innerHTML"), "Les informations du profil doivent être rendues comme du texte, jamais comme du HTML.");

const previewElements = new Map();
function makePreviewElement(initial = {}) {
  return {
    value: initial.value || "",
    checked: Boolean(initial.checked),
    hidden: Boolean(initial.hidden),
    textContent: initial.textContent || "",
    listeners: {},
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = String(value); },
    addEventListener(type, callback) { this.listeners[type] = callback; }
  };
}
for (const id of [
  "omni-profile-nickname","omni-profile-bio","omni-profile-public",
  "omni-profile-preview-avatar","omni-profile-preview-nickname",
  "omni-profile-preview-bio","omni-profile-preview-visibility",
  "omni-profile-preview-card","omni-profile-preview-theme","omni-profile-preview-theme-status"
]) previewElements.set(id, makePreviewElement());
previewElements.get("omni-profile-nickname").value = "Nexor";
previewElements.get("omni-profile-bio").value = "Bienvenue dans OMNI";
previewElements.get("omni-profile-public").checked = false;
const previewDocument = {
  readyState: "complete",
  getElementById(id) { return previewElements.get(id) || null; },
  querySelector() { return null; },
  addEventListener() {}
};
const profileThemeStorage = new Map([["omni_profile_preview_theme_v1", "aurora"]]);
const previewSandbox = {
  window: {
    OMNI_STATE: { username: "Nexor", userAvatar: "🦊" },
    localStorage: {
      getItem(key) { return profileThemeStorage.has(key) ? profileThemeStorage.get(key) : null; },
      setItem(key, value) { profileThemeStorage.set(key, String(value)); }
    }
  },
  document: previewDocument
};
runInNewContext(profilePreviewJs, previewSandbox);
assert.equal(previewElements.get("omni-profile-preview-nickname").textContent, "Nexor");
assert.equal(previewElements.get("omni-profile-preview-avatar").textContent, "🦊");
assert.equal(previewElements.get("omni-profile-preview-visibility").textContent, "Profil masqué dans la communauté");
assert.equal(previewElements.get("omni-profile-preview-bio").textContent, "");
assert.equal(previewElements.get("omni-profile-preview-bio").hidden, true, "Un nouveau profil doit commencer en mode privé.");
assert.equal(previewElements.get("omni-profile-preview-card").attributes["data-profile-theme"], "aurora", "Le thème local existant doit être restauré.");
assert.equal(previewElements.get("omni-profile-preview-theme").value, "aurora");
previewElements.get("omni-profile-preview-theme").value = "sunset";
previewElements.get("omni-profile-preview-theme").listeners.change();
assert.equal(previewElements.get("omni-profile-preview-card").attributes["data-profile-theme"], "sunset");
assert.equal(profileThemeStorage.get("omni_profile_preview_theme_v1"), "sunset");
assert.equal(previewElements.get("omni-profile-preview-theme-status").textContent, "Thème enregistré uniquement sur cet appareil.");
previewElements.get("omni-profile-public").checked = true;
previewElements.get("omni-profile-public").listeners.change();
assert.equal(previewElements.get("omni-profile-preview-visibility").textContent, "Visible dans la communauté");
assert.equal(previewElements.get("omni-profile-preview-bio").textContent, "Bienvenue dans OMNI");
assert.equal(previewElements.get("omni-profile-preview-bio").hidden, false);
previewElements.get("omni-profile-nickname").value = "Nexor <demo>";
previewElements.get("omni-profile-nickname").listeners.input();
assert.equal(previewElements.get("omni-profile-preview-nickname").textContent, "Nexor demo", "Le pseudonyme doit être affiché comme texte et normalisé.");
previewElements.get("omni-profile-public").checked = false;
previewElements.get("omni-profile-public").listeners.change();
assert.equal(previewElements.get("omni-profile-preview-visibility").textContent, "Profil masqué dans la communauté");
assert.equal(previewElements.get("omni-profile-preview-bio").textContent, "");
assert.equal(previewElements.get("omni-profile-preview-bio").hidden, true, "La biographie doit être masquée lorsque le profil est privé.");

const previewApi = previewSandbox.window.OMNI_PROFILE_PREVIEW_API;
assert.equal(previewApi.version, 2);
assert.deepEqual(JSON.parse(JSON.stringify(previewApi.profileThemes)), ["cyber", "aurora", "sunset", "mono"]);
assert.equal(previewApi.defaultProfileTheme, "cyber");
assert.equal(previewApi.normalizeProfileTheme("sunset"), "sunset");
assert.equal(previewApi.normalizeProfileTheme("unknown"), "cyber");
assert.equal(previewApi.normalizeProfileTheme(null), "cyber");

const normalizedPreview = previewSandbox.window.OMNI_PROFILE_PREVIEW_API.normalizeProfilePreview({
  nickname: "A".repeat(30), bio: "B".repeat(140), isPublic: true, avatar: "🤖"
});
assert.equal(normalizedPreview.nickname.length, 20);
assert.equal(normalizedPreview.bio.length, 120);
assert.equal(normalizedPreview.visibleBio.length, 120);
const defaultPrivatePreview = previewSandbox.window.OMNI_PROFILE_PREVIEW_API.normalizeProfilePreview({
  nickname: "Nouveau joueur", bio: "Texte à garder privé"
});
assert.equal(defaultPrivatePreview.isPublic, false, "Un profil sans préférence doit être privé par défaut.");
assert.equal(defaultPrivatePreview.visibleBio, "");
const privatePreview = previewSandbox.window.OMNI_PROFILE_PREVIEW_API.normalizeProfilePreview({
  nickname: "Joueur", bio: "Texte privé", isPublic: false
});
assert.equal(privatePreview.visibleBio, "");
assert.equal(privatePreview.isPublic, false);

console.log("OMNI-APP : aperçu de profil privé, thèmes locaux, rendu texte et préférences vérifiés.");



 
// VITRINE DE PROFIL — titres atteints et trophées réellement débloqués, stockage local uniquement.
const profileShowcaseJs = readFileSync("assets/js/omni-profile-showcase.js", "utf8");
const profileShowcaseCss = readFileSync("assets/css/omni-profile-showcase.css", "utf8");
assert.ok(html.includes('href="./assets/css/omni-profile-showcase.css"') && html.includes('<script src="./assets/js/omni-profile-showcase.js"></script>'), "La vitrine privée doit être chargée.");
for (const id of [
  "omni-profile-showcase","omni-profile-showcase-title-select","omni-profile-showcase-title-name",
  "omni-profile-showcase-badge-select","omni-profile-showcase-badge-add","omni-profile-showcase-badges",
  "omni-profile-showcase-favourites","omni-profile-favourites-open-arcade","omni-profile-showcase-status"
]) assert.ok(html.includes('id="' + id + '"'), "Élément de vitrine absent : " + id);
assert.ok(profileShowcaseCss.includes(".omni-profile-showcase-stats") && profileShowcaseCss.includes("@media (max-width: 700px)") && profileShowcaseCss.includes(".omni-profile-favourite-game"), "La vitrine et les favoris doivent s’adapter aux petits écrans.");
assert.ok(profileShowcaseCss.includes("@keyframes omniProfileFavouriteIn") && profileShowcaseCss.includes("@keyframes omniProfileFavouriteFloat") && profileShowcaseCss.includes("translate: 0 16px") && profileShowcaseCss.includes("body.omni-reduce-motion"), "Les cartes favorites doivent être animées sans bloquer leur survol et respecter la réduction des mouvements.");
assert.ok(profileShowcaseJs.includes("omni_profile_showcase_v1") && profileShowcaseJs.includes("omni_profile_selected_title_v1") && profileShowcaseJs.includes("omni_arcade_favourites_v1"), "Les choix de vitrine et le stockage existant des favoris doivent être référencés séparément.");
assert.ok(!profileShowcaseJs.includes("OMNI_SUPABASE_CLIENT") && !profileShowcaseJs.includes("omniPoints") && !profileShowcaseJs.includes("sauvegarderDonnees"), "La vitrine ne doit appeler aucun service cloud, modifier aucun Point OMNI ni réécrire la sauvegarde de jeu.");
assert.ok(!profileShowcaseJs.includes("innerHTML"), "Les titres et badges doivent être rendus comme du texte.");
const profileShowcaseSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(profileShowcaseJs, profileShowcaseSandbox);
const profileShowcaseApi = profileShowcaseSandbox.window.OMNI_PROFILE_SHOWCASE_API;
assert.ok(profileShowcaseApi && profileShowcaseApi.version === 2);
assert.equal(profileShowcaseApi.maxBadges, 3);
assert.equal(profileShowcaseApi.maxFavourites, 4);
assert.deepEqual(
  JSON.parse(JSON.stringify(profileShowcaseApi.normalizeFavouriteIds(
    '["simon","snake","simon","unknown","memory","reflex","pong","2048"]'
  ))),
  ["simon","snake","memory","reflex"],
  "Les favoris affichés doivent être dédupliqués, validés et limités à quatre."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(profileShowcaseApi.normalizeFavouriteIds(
    ["memory-pro","script-inconnu","slide"], ["memory-pro","slide"]
  ))),
  ["memory-pro","slide"],
  "Les identifiants de jeux inconnus ou absents du catalogue doivent être ignorés."
);
assert.deepEqual(JSON.parse(JSON.stringify(profileShowcaseApi.normalizeFavouriteIds("invalid"))), []);
assert.deepEqual(JSON.parse(JSON.stringify(profileShowcaseApi.normalizeFavouriteIds(["minesweeper","simon"]))), ["minesweeper","simon"], "Démineur Cyber doit pouvoir être ajouté aux favoris privés du profil.");
assert.deepEqual(
  JSON.parse(JSON.stringify(profileShowcaseApi.normalizeShowcaseIds(
    '["first-click","first-click","unknown","first-card","three-cards","six-cards","first-avatar"]',
    ["first-click","first-card","three-cards","six-cards","first-avatar"]
  ))),
  ["first-click","first-card","three-cards"],
  "La vitrine doit éliminer les doublons, refuser les trophées non débloqués et respecter la limite de trois."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(profileShowcaseApi.normalizeShowcaseIds(["first-click","first-card"], ["first-click"]))),
  ["first-click"],
  "Seuls les trophées déjà acquis peuvent être sélectionnés."
);
assert.deepEqual(JSON.parse(JSON.stringify(profileShowcaseApi.normalizeShowcaseIds("invalid", ["first-click"]))), []);
assert.equal(profileShowcaseApi.normalizeTitleLevel(null, 4), 4, "Le titre initial doit correspondre au plus haut niveau atteint.");
assert.equal(profileShowcaseApi.normalizeTitleLevel("2", 4), 2);
assert.equal(profileShowcaseApi.normalizeTitleLevel(9, 4), 4, "Un titre non atteint doit être plafonné au niveau disponible.");
assert.equal(profileShowcaseApi.normalizeTitleLevel(-3, 4), 1);
assert.equal(profileShowcaseApi.normalizeTitleLevel("bad", 4), 4);
assert.ok(profileShowcaseJs.includes('addEventListener("omni:achievement-unlocked"') && profileShowcaseJs.includes('addEventListener("omni:mission-badge-unlocked"'), "La vitrine doit se rafraîchir quand les réussites locales progressent.");
assert.ok(profileShowcaseJs.includes('addEventListener("storage"') && profileShowcaseJs.includes("FAVOURITES_KEY"), "La vitrine doit se rafraîchir lors des changements locaux entre onglets, y compris les favoris.");
assert.ok(profileShowcaseJs.includes('ouvrirPageOMNI("arcade", "game-" + id)'), "Un favori doit ouvrir son mini-jeu depuis le profil.");
assert.ok(!profileShowcaseJs.includes("setItem(FAVOURITES_KEY"), "La vitrine ne doit pas modifier la liste de favoris originale.");
console.log("OMNI-APP : vitrine privée du profil, titres atteints, trophées acquis et limites locales vérifiés.");

// CONFORT & ACCESSIBILITÉ — préférences locales, taille de texte et commandes inclusives.
assert.ok(html.includes('href="./assets/css/omni-accessibility.css"') && html.includes('<script src="./assets/js/omni-accessibility.js"></script>'), "Le module accessibilité doit être chargé.");
for (const id of ["omni-accessibility-toggle","omni-accessibility-panel","omni-accessibility-text-size","omni-accessibility-contrast","omni-accessibility-motion","omni-accessibility-motion-style","omni-accessibility-appearance","omni-accessibility-accent","omni-accessibility-ambience","omni-accessibility-reset","omni-accessibility-rave-palette","omni-accessibility-rave-intensity","omni-accessibility-matrix-speed","omni-accessibility-matrix-density","omni-accessibility-crt-style","omni-accessibility-crt-intensity","matrix-toggle-btn"]) {
  assert.ok(html.includes('id="' + id + '"'), "Réglage d’accessibilité absent : " + id);
}
assert.ok(accessibilityCss.includes('data-omni-text-size="large"') && accessibilityCss.includes("omni-high-contrast") && accessibilityCss.includes("omni-reduce-motion") && accessibilityCss.includes("omni-hide-ambience"), "Les styles de confort doivent couvrir texte, contraste, mouvement et ambiances.");
assert.ok(html.includes('href="./assets/css/omni-visual-modes.css"'), "Les effets visuels premium doivent charger leur feuille de style dédiée.");
assert.ok(html.includes('onclick="toggleMatrix()"') && html.includes('id="matrix-toggle-btn"') && html.includes('aria-pressed="false"'), "Le mode Matrix doit disposer d’un bouton direct accessible.");
assert.ok(visualModesCss.includes("@keyframes omniRaveAuroraA") && visualModesCss.includes("@keyframes omniRaveFall") && visualModesCss.includes("@keyframes omniRaveDrift") && visualModesCss.includes("@keyframes omniRaveOrbit"), "Rave doit proposer plusieurs mouvements lents sans flash.");
assert.ok(visualModesCss.includes('data-omni-rave-palette="nebula"') && visualModesCss.includes('data-omni-rave-palette="sunset"') && visualModesCss.includes('data-omni-rave-palette="mint"'), "Les palettes Rave doivent être réellement appliquées.");
assert.ok(visualModesCss.includes('data-omni-matrix-speed="calm"') && visualModesCss.includes('data-omni-matrix-density="dense"'), "Matrix doit proposer des profils de vitesse et de densité.");
assert.ok(visualModesCss.includes('data-omni-crt-style="amber"') && visualModesCss.includes('data-omni-crt-style="mono"') && visualModesCss.includes("repeating-linear-gradient"), "CRT doit proposer des variantes statiques avec scanlines.");
assert.ok(visualModesCss.includes("body.omni-reduce-motion") && visualModesCss.includes("body.omni-hide-ambience") && visualModesCss.includes("@media (prefers-reduced-motion: reduce)"), "Les trois modes doivent respecter les préférences de réduction et de masquage.");
assert.ok(!accessibilityJs.includes("omni_app_full_save") && !accessibilityJs.includes("omniPoints") && !accessibilityJs.includes("pizzas"), "Les préférences de confort ne doivent pas toucher à la sauvegarde ni à l’économie.");

const accessibilitySandbox = {
  window: {},
  document: { readyState: "loading", addEventListener() {}, documentElement: { dataset: {} }, body: { classList: { toggle() {} }, style: { props: {}, setProperty(k,v){this.props[k]=v;}, removeProperty(k){delete this.props[k];} } }, querySelector(){return {setAttribute(k,v){this.themeColor=v;}}} }
};
runInNewContext(accessibilityJs, accessibilitySandbox);
const accessibilityApi = accessibilitySandbox.window.OMNI_ACCESSIBILITY_API;
assert.ok(accessibilityApi && accessibilityApi.version === 1, "L’API de confort doit être disponible.");
assert.deepEqual(
  JSON.parse(JSON.stringify(accessibilityApi.normalizePreferences({
    textSize: "xlarge", highContrast: true, reduceMotion: true, hideAmbience: true, motionStyle: "cinematic", appearance: "light", accentColor: "violet",
    ravePalette: "nebula", raveIntensity: "vivid", matrixSpeed: "fast", matrixDensity: "dense", crtStyle: "amber", crtIntensity: "strong", unknown: "ignored"
  }))),
  { textSize: "xlarge", highContrast: true, reduceMotion: true, hideAmbience: true, motionStyle: "cinematic", appearance: "light", accentColor: "violet",
    ravePalette: "nebula", raveIntensity: "vivid", matrixSpeed: "fast", matrixDensity: "dense", crtStyle: "amber", crtIntensity: "strong" },
  "Les préférences valides doivent être conservées sans propriétés inconnues."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(accessibilityApi.normalizePreferences({
    textSize: "gigantic", highContrast: "yes", reduceMotion: 1, hideAmbience: false, motionStyle: "impossible", appearance: "ultra", accentColor: "rainbow",
    ravePalette: "laser", raveIntensity: "extreme", matrixSpeed: "warp", matrixDensity: "infinite", crtStyle: "rainbow", crtIntensity: "maximum"
  }))),
  { textSize: "normal", highContrast: false, reduceMotion: false, hideAmbience: false, motionStyle: "dynamic", appearance: "system", accentColor: "default",
    ravePalette: "spectrum", raveIntensity: "balanced", matrixSpeed: "normal", matrixDensity: "normal", crtStyle: "classic", crtIntensity: "normal" },
  "Les préférences mal formées doivent revenir à des valeurs sûres."
);
const appliedPreferences = accessibilityApi.applyPreferences({
  textSize: "large", highContrast: true, reduceMotion: false, hideAmbience: true, motionStyle: "soft",
  ravePalette: "mint", raveIntensity: "soft", matrixSpeed: "calm", matrixDensity: "sparse", crtStyle: "mono", crtIntensity: "soft"
});
assert.equal(accessibilitySandbox.document.documentElement.dataset.omniTextSize, "large");
assert.equal(accessibilitySandbox.document.documentElement.dataset.omniMotionStyle, "soft");
assert.equal(accessibilitySandbox.document.documentElement.dataset.omniRavePalette, "mint");
assert.equal(accessibilitySandbox.document.documentElement.dataset.omniRaveIntensity, "soft");
assert.equal(accessibilitySandbox.document.documentElement.dataset.omniMatrixSpeed, "calm");
assert.equal(accessibilitySandbox.document.documentElement.dataset.omniMatrixDensity, "sparse");
assert.equal(accessibilitySandbox.document.documentElement.dataset.omniCrtStyle, "mono");
assert.equal(accessibilitySandbox.document.documentElement.dataset.omniCrtIntensity, "soft");
assert.equal(appliedPreferences.highContrast, true);
const lightApplied = accessibilityApi.applyPreferences({
  textSize:"normal",highContrast:false,reduceMotion:false,hideAmbience:false,
  motionStyle:"soft",appearance:"light",accentColor:"mint"
});
assert.equal(accessibilitySandbox.document.documentElement.dataset.omniAppearance,"light");
assert.equal(accessibilitySandbox.document.documentElement.dataset.omniAccent,"mint");
assert.equal(accessibilitySandbox.document.body.classList.toggle("omni-light-mode",true),undefined);
assert.equal(accessibilitySandbox.document.body.style.props["--world-accent"],"#34d399");
assert.equal(lightApplied.appearance,"light");
const systemAppearance = accessibilityApi.normalizePreferences({appearance:"system",accentColor:"default"});
assert.equal(systemAppearance.appearance,"system");
assert.deepEqual(JSON.parse(JSON.stringify(accessibilityApi.appearances)),["system","dark","light"]);
assert.deepEqual(JSON.parse(JSON.stringify(accessibilityApi.accentColors)),["default","cyan","violet","mint","amber"]);
assert.deepEqual(JSON.parse(JSON.stringify(accessibilityApi.ravePalettes)),["spectrum","nebula","sunset","mint"]);
assert.deepEqual(JSON.parse(JSON.stringify(accessibilityApi.raveIntensities)),["soft","balanced","vivid"]);
assert.deepEqual(JSON.parse(JSON.stringify(accessibilityApi.matrixSpeeds)),["calm","normal","fast"]);
assert.deepEqual(JSON.parse(JSON.stringify(accessibilityApi.matrixDensities)),["sparse","normal","dense"]);
assert.deepEqual(JSON.parse(JSON.stringify(accessibilityApi.crtStyles)),["classic","amber","mono"]);
assert.deepEqual(JSON.parse(JSON.stringify(accessibilityApi.crtIntensities)),["soft","normal","strong"]);
assert.ok(html.includes('<meta name="color-scheme" content="light dark">'));
assert.ok(accessibilityCss.includes("body.omni-light-mode") && accessibilityCss.includes("#f3f6fb"));



// HISTORIQUE DES RUBRIQUES — navigation récente privée, bornée et effaçable.
assert.ok(homeDashboardJs.includes("omni_navigation_history_v1") && homeDashboardJs.includes("data-omni-dashboard-pages"), "L’historique des pages doit être stocké et affiché sur l’accueil.");
assert.ok(homeDashboardJs.includes("Effacer l’historique"), "L’utilisateur doit pouvoir effacer son historique local.");
const validPageIds = ["clicker","profile","progression","cards","arcade","pets","sandbox","community","dilemme","capsule","secrets","vent","shop","codex","wheel","points","universe","notifications"];
const dashboardPagesSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(homeDashboardJs, dashboardPagesSandbox);
const dashboardPagesApi = dashboardPagesSandbox.window.OMNI_HOME_DASHBOARD_API;
assert.deepEqual(
  JSON.parse(JSON.stringify(dashboardPagesApi.normalizePageHistory(
    '["arcade","shop","arcade","not-a-page","home","clicker"]'
  ))),
  ["arcade","shop","clicker"],
  "L’historique doit valider les pages, enlever doublons et exclure l’accueil."
);
assert.deepEqual(
  JSON.parse(JSON.stringify(dashboardPagesApi.normalizePageHistory(["community","wheel","codex","shop","vent","secrets","capsule","arcade"]))),
  ["community","wheel","codex","shop","vent","secrets"],
  "L’historique doit être limité aux six pages les plus récentes."
);
assert.deepEqual(JSON.parse(JSON.stringify(dashboardPagesApi.pageIds)), validPageIds);


// GUIDES ARCADE — une aide concrète pour chacun des seize mini-jeux.
assert.ok(html.includes('href="./assets/css/omni-arcade-guides.css"') && html.includes('<script src="./assets/js/omni-arcade-guides.js"></script>'), "Les guides Arcade doivent être chargés.");
assert.ok(arcadeGuidesCss.includes(".omni-arcade-guide summary:focus-visible"), "Le résumé des guides doit rester accessible au clavier.");
assert.ok(!arcadeGuidesJs.includes("innerHTML"), "Les guides doivent être construits sans injection HTML.");
const guidesSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(arcadeGuidesJs, guidesSandbox);
const guidesApi = guidesSandbox.window.OMNI_ARCADE_GUIDES_API;
assert.ok(guidesApi && guidesApi.version === 1, "L’API des guides Arcade doit être disponible.");
assert.deepEqual(
  JSON.parse(JSON.stringify(Object.keys(guidesApi.guides).sort())),
  ["2048","logic","math","maze","memory","memory-pro","minesweeper","morpion","pong","quiz","reflex","simon","snake","space","word","slide"].sort(),
  "Les seize mini-jeux doivent disposer de leur propre guide."
);
assert.ok(Object.values(guidesApi.guides).every(guide =>
  typeof guide.goal === "string" && guide.goal.length > 20 &&
  typeof guide.controls === "string" && guide.controls.length > 20 &&
  typeof guide.tip === "string" && guide.tip.length > 15
), "Chaque guide doit décrire objectif, commandes et astuce.");
for (const id of Object.keys(guidesApi.guides)) {
  assert.ok(html.includes('id="omni-game-' + id + '"'), "Panneau de jeu absent pour le guide : " + id);
}
console.log("OMNI-APP : réglages de confort, historique des pages et seize guides Arcade vérifiés.");


// TENUES SAUVEGARDÉES — combinaisons cosmétiques déjà possédées, sans achat ni monnaie.
assert.ok(html.includes('href="./assets/css/omni-saved-outfits.css"') && html.includes('<script src="./assets/js/omni-saved-outfits.js"></script>'), "Le module de tenues doit être chargé.");
for (const id of ["omni-saved-outfits","omni-outfit-name","omni-save-current-outfit","omni-outfits-list","omni-outfits-status"]) assert.ok(html.includes('id="' + id + '"'), "Contrôle des tenues absent : " + id);
assert.ok(savedOutfitsCss.includes(".omni-outfit-card") && savedOutfitsCss.includes("@media(max-width:560px)"), "Les tenues doivent être adaptées aux écrans mobiles.");
assert.ok(!savedOutfitsJs.includes("omniPoints") && !savedOutfitsJs.includes("acheterCosmetique") && !savedOutfitsJs.includes("cost"), "Les tenues ne doivent ni acheter d’objets ni modifier les Points OMNI ou les prix.");
assert.ok(!savedOutfitsJs.includes("innerHTML"), "Les noms des tenues doivent être rendus comme du texte.");

const outfitsSandbox = { window: { addEventListener() {} }, document: { readyState: "loading", addEventListener() {}, getElementById() { return null; } } };
runInNewContext(savedOutfitsJs, outfitsSandbox);
const outfitsApi = outfitsSandbox.window.OMNI_SAVED_OUTFITS_API;
assert.ok(outfitsApi && outfitsApi.version === 1 && outfitsApi.maxOutfits === 8, "L’API des tenues doit limiter la collection à huit éléments.");
const ownedForOutfits = { unlockedSkins:["🍕","👑"], unlockedEffects:["cyan","fire"], unlockedThemes:["midnight","nebula"], unlockedAvatars:["🤖","🦊"] };
const ownedSetsForOutfits = outfitsApi.getOwnedSets(ownedForOutfits);
const outfitsNormalized = outfitsApi.normalizeOutfits([
  {id:"one",name:"  Neon  ",createdAt:123,cosmetics:{skins:"👑",effects:"fire",themes:"nebula",avatars:"🦊"}},
  {id:"one",name:"Doublon",cosmetics:{skins:"🍕",effects:"cyan",themes:"midnight",avatars:"🤖"}},
  {id:"bad",name:"Non débloqué",cosmetics:{skins:"locked",effects:"cyan",themes:"midnight",avatars:"🤖"}},
  null
], ownedSetsForOutfits);
assert.deepEqual(JSON.parse(JSON.stringify(outfitsNormalized)), [
  {id:"one",name:"Neon",createdAt:123,cosmetics:{skins:"👑",effects:"fire",themes:"nebula",avatars:"🦊"}}
], "Les tenues doivent être normalisées, dédupliquées et limitées aux objets possédés.");
const outfitSnapshot = outfitsApi.createOutfitSnapshot({...ownedForOutfits,activeSkin:"👑",activeEffect:"fire",activeTheme:"nebula",userAvatar:"🦊"},"A".repeat(40),"outfit-123",456);
assert.equal(outfitSnapshot.name.length,24);
assert.equal(outfitSnapshot.cosmetics.avatars,"🦊");
assert.equal(outfitsApi.createOutfitSnapshot({...ownedForOutfits,activeSkin:"locked",activeEffect:"fire",activeTheme:"nebula",userAvatar:"🦊"},"Invalid","outfit-invalid",456),null);
const tooManyOutfits = Array.from({length:10},(_,i)=>({id:"outfit-"+i,name:"Tenue "+i,createdAt:i+1,cosmetics:{skins:"🍕",effects:"cyan",themes:"midnight",avatars:"🤖"}}));
assert.equal(outfitsApi.normalizeOutfits(tooManyOutfits,ownedSetsForOutfits).length,8,"La limite de huit tenues doit être respectée.");

const applyCalls = [];
const appState = {...ownedForOutfits,activeSkin:"🍕",activeEffect:"cyan",activeTheme:"midnight",userAvatar:"🤖",profileImage:"",lastSavedAt:1};
outfitsSandbox.window.OMNI_STATE = appState;
outfitsSandbox.window.equiperCosmetique = (category,id,persist) => {
  applyCalls.push([category,id,persist]);
  appState[({skins:"activeSkin",effects:"activeEffect",themes:"activeTheme",avatars:"userAvatar"})[category]] = id;
  return true;
};
let outfitSaveCount = 0;
outfitsSandbox.window.sauvegarderDonnees = () => { outfitSaveCount++; return true; };
outfitsSandbox.window.appliquerThemeOMNI = () => {};
outfitsSandbox.window.actualiserAvatarProfil = () => {};
outfitsSandbox.window.actualiserGalerieProfil = () => {};
outfitsSandbox.window.genererBoutiqueCosmetique = () => {};
assert.equal(outfitsApi.applyOutfit(outfitSnapshot),true);
assert.equal(appState.activeSkin,"👑");
assert.equal(appState.activeEffect,"fire");
assert.equal(appState.activeTheme,"nebula");
assert.equal(appState.userAvatar,"🦊");
assert.equal(outfitSaveCount,1,"Une tenue complète doit être sauvegardée en une seule opération.");

const previousWindow = outfitsSandbox.window;
const previousDocument = outfitsSandbox.document;
const failedState = {...ownedForOutfits,activeSkin:"🍕",activeEffect:"cyan",activeTheme:"midnight",userAvatar:"🤖",profileImage:"",lastSavedAt:7};
outfitsSandbox.window = {
  OMNI_STATE: failedState,
  equiperCosmetique(category,id) { this.OMNI_STATE[({skins:"activeSkin",effects:"activeEffect",themes:"activeTheme",avatars:"userAvatar"})[category]] = id; return true; },
  sauvegarderDonnees() { return false; },
  appliquerThemeOMNI() {}, actualiserAvatarProfil() {}, actualiserGalerieProfil() {}, genererBoutiqueCosmetique() {}
};
outfitsSandbox.document = {getElementById() {return null;}};
assert.equal(outfitsApi.applyOutfit(outfitSnapshot),false,"Une tenue ne doit pas rester appliquée si la sauvegarde échoue.");
assert.equal(failedState.activeSkin,"🍕");
assert.equal(failedState.activeEffect,"cyan");
assert.equal(failedState.activeTheme,"midnight");
assert.equal(failedState.userAvatar,"🤖");
outfitsSandbox.window = previousWindow;
outfitsSandbox.document = previousDocument;

console.log("OMNI-APP : tenues locales, validation des objets possédés et restauration après échec vérifiés.");


// HISTORIQUE BOUTIQUE — seuls les déblocages réellement réussis sont journalisés.
assert.ok(html.includes('href="./assets/css/omni-shop-history.css"') && html.includes('<script src="./assets/js/omni-shop-history.js"></script>'), "L’historique boutique doit être chargé.");
for (const id of ["omni-purchase-history","omni-purchase-history-list","omni-purchase-history-clear","omni-purchase-history-status"]) assert.ok(html.includes('id="' + id + '"'), "Contrôle d’historique manquant : " + id);
assert.ok(shopHistoryJs.includes("window.acheterCosmetique") && shopHistoryJs.includes("shouldRecordPurchase"), "L’historique doit s’intégrer à la fonction d’achat existante.");
assert.ok(!shopHistoryJs.includes("sauvegarderDonnees") && !shopHistoryJs.includes("omniPoints") && !shopHistoryJs.includes("cost"), "L’historique ne doit modifier ni sauvegarde de progression, ni monnaie, ni coûts.");
assert.ok(!shopHistoryJs.includes("innerHTML"), "Les informations d’achat doivent être rendues comme du texte.");
assert.ok(shopHistoryCss.includes(".omni-purchase-history-entry"), "Les entrées d’historique doivent être stylées.");

const historySandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(shopHistoryJs, historySandbox);
const shopHistoryApi = historySandbox.window.OMNI_SHOP_HISTORY_API;
assert.ok(shopHistoryApi && shopHistoryApi.version === 1 && shopHistoryApi.maxHistory === 40);
const beforeBuy = { unlockedSkins:["🍕"] };
const afterBuy = { unlockedSkins:["🍕","👑"] };
assert.equal(shopHistoryApi.shouldRecordPurchase(beforeBuy,afterBuy,"skins","👑",true),true);
assert.equal(shopHistoryApi.shouldRecordPurchase(beforeBuy,afterBuy,"skins","👑",false),false,"Un achat refusé ne doit pas être enregistré.");
assert.equal(shopHistoryApi.shouldRecordPurchase(afterBuy,afterBuy,"skins","👑",true),false,"Un simple rééquipement ne doit pas être enregistré.");
assert.equal(shopHistoryApi.shouldRecordPurchase(beforeBuy,afterBuy,"unknown","👑",true),false);
const purchaseRecord = shopHistoryApi.createPurchaseRecord("themes","nebula","Nebula Violet",123,"purchase-1");
assert.deepEqual(JSON.parse(JSON.stringify(purchaseRecord)),{
  id:"purchase-1",category:"themes",categoryLabel:"Thème",itemId:"nebula",
  itemName:"Nebula Violet",purchasedAt:123
});
assert.equal(shopHistoryApi.createPurchaseRecord("bad","item","Item",123,"purchase-2"),null);
const purchaseHistory = shopHistoryApi.normalizePurchaseHistory([
  purchaseRecord,
  {...purchaseRecord,itemName:"Doublon"},
  {id:"bad-category",category:"bad",itemId:"x",itemName:"x",purchasedAt:12},
  {id:"purchase-2",category:"avatars",itemId:"🦊",itemName:"Renard Pixel",purchasedAt:456}
]);
assert.deepEqual(JSON.parse(JSON.stringify(purchaseHistory)),[
  JSON.parse(JSON.stringify(purchaseRecord)),
  {id:"purchase-2",category:"avatars",categoryLabel:"Avatar",itemId:"🦊",itemName:"Renard Pixel",purchasedAt:456}
]);
const manyPurchases=Array.from({length:45},(_,i)=>({id:"purchase-"+i,category:"skins",itemId:"🍕",itemName:"Skin",purchasedAt:i+1}));
assert.equal(shopHistoryApi.normalizePurchaseHistory(manyPurchases).length,40,"L’historique doit rester borné à quarante entrées.");
console.log("OMNI-APP : historique local des achats et exclusion des rééquipements vérifiés.");


// PAGE POINTS OMNI — journal des variations uniquement après sauvegarde confirmée.
assert.ok(html.includes('id="page-points"') && html.includes('id="btn-points"'), "La page Points OMNI doit être accessible dans la navigation.");
assert.ok(html.includes('href="./assets/css/omni-points-ledger.css"') && html.includes('<script src="./assets/js/omni-points-ledger.js"></script>'), "Le module Points OMNI doit être chargé.");
for (const id of ["omni-points-current-balance","omni-points-total-gains","omni-points-total-spends","omni-points-month-gains","omni-points-month-spends","omni-points-filter","omni-points-transactions"]) {
  assert.ok(html.includes('id="' + id + '"'), "Composant Points OMNI absent : " + id);
}
assert.ok(globalSearchJs.includes('id: "points", tab: "points"'), "La recherche générale doit trouver la page Points OMNI.");
assert.ok(homeDashboardJs.includes('points: { label: "Points OMNI", icon: "⭐" }'), "Le catalogue de raccourcis doit contenir Points OMNI.");
assert.ok(pointsLedgerJs.includes("window.sauvegarderDonnees") && pointsLedgerJs.includes("result === true"), "L’historique doit attendre une sauvegarde réussie.");
assert.ok(!pointsLedgerJs.includes("state.omniPoints =") && !pointsLedgerJs.includes("state.omniPoints+=") && !pointsLedgerJs.includes("state.omniPoints-="), "Le journal ne doit jamais modifier le solde de Points OMNI.");
assert.ok(pointsLedgerCss.includes(".omni-points-transaction") && pointsLedgerCss.includes("@media(max-width:480px)"), "La page Points OMNI doit être responsive.");
const pointsSandbox = { window: { addEventListener() {} }, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(pointsLedgerJs, pointsSandbox);
const pointsApi = pointsSandbox.window.OMNI_POINTS_LEDGER_API;
assert.ok(pointsApi && pointsApi.version === 1 && pointsApi.maxEntries === 100);
assert.deepEqual(JSON.parse(JSON.stringify(pointsApi.createTransaction(100,145,"Contrat quotidien",123,"points-a"))), {
  id:"points-a", type:"gain", amount:45, before:100, after:145, reason:"Contrat quotidien", createdAt:123
});
assert.deepEqual(JSON.parse(JSON.stringify(pointsApi.createTransaction(145,105,"Boutique",456,"points-b"))), {
  id:"points-b", type:"spend", amount:40, before:145, after:105, reason:"Boutique", createdAt:456
});
assert.equal(pointsApi.createTransaction(100,100,"Inchangé",123,"points-c"),null);
assert.equal(pointsApi.createTransaction(100,90,"Invalid",123,"bad id"),null);
const normalizedLedger = pointsApi.normalizeLedger({
  version:1,lastBalance:105,
  entries:[
    {id:"points-a",type:"gain",amount:45,before:100,after:145,reason:"Contrat",createdAt:123},
    {id:"points-a",type:"gain",amount:45,before:100,after:145,reason:"Doublon",createdAt:124},
    {id:"invalid",type:"spend",amount:99,before:145,after:105,reason:"Montant faux",createdAt:456}
  ]
}, 999);
assert.equal(normalizedLedger.lastBalance,105);
assert.equal(normalizedLedger.entries.length,1);
const monthNow = new Date();
const monthEntries = pointsApi.summarize([
  {type:"gain",amount:20,createdAt:Date.now()},
  {type:"spend",amount:7,createdAt:Date.now()}
]);
assert.equal(monthEntries.totalGains,20);
assert.equal(monthEntries.totalSpends,7);
assert.equal(monthEntries.monthGains,20);
assert.equal(monthEntries.monthSpends,7);
assert.equal(monthEntries.count,2);

// ANIMATIONS GLOBALES — styles variés, célébrations et respect de la réduction du mouvement.
assert.ok(html.includes('href="./assets/css/omni-motion.css"') && html.includes('<script src="./assets/js/omni-motion.js"></script>'), "Le moteur d’animations doit être chargé.");
assert.ok(html.includes('href="./assets/css/omni-delight.css"') && html.includes('<script src="./assets/js/omni-delight.js"></script>'), "La couche visuelle globale doit être chargée.");
assert.ok(delightJs.includes("OMNI_DELIGHT_API") && delightJs.includes("showImageFallback") && delightJs.includes("wrapEmojiTextNode"), "Les images et emojis doivent disposer de mécanismes de repli.");
assert.ok(delightCss.includes(".omni-media-fallback") && delightCss.includes(".omni-emoji"), "Les styles de repli des images et emojis doivent être présents.");
assert.ok(motionCss.includes("@keyframes omniPageWelcome") && motionCss.includes("@keyframes omniCardReveal") && motionCss.includes("@keyframes omniParticleFly") && motionCss.includes("@keyframes omniRewardBurst"), "Les animations doivent couvrir pages, cartes, particules et récompenses.");
assert.ok(motionCss.includes("@media(prefers-reduced-motion:reduce)") && motionCss.includes("body.omni-reduce-motion"), "La réduction du mouvement doit désactiver les animations globales.");
const motionSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(motionJs, motionSandbox);
const motionApi = motionSandbox.window.OMNI_MOTION_API;
assert.ok(motionApi && motionApi.version === 2);
assert.deepEqual(JSON.parse(JSON.stringify(motionApi.styles)), ["soft","dynamic","cinematic"]);
assert.ok(motionApi.effects.includes("page") && motionApi.effects.includes("reward") && motionApi.effects.includes("confetti") && motionApi.effects.includes("shimmer"));
assert.equal(motionApi.normalizeStyle("cinematic"),"cinematic");
assert.equal(motionApi.normalizeStyle("wild"),"dynamic");
assert.equal(motionApi.normalizeEffect("confetti"),"confetti");
assert.equal(motionApi.normalizeEffect("unknown"),"pop");
assert.equal(motionApi.isMotionReduced(true,false),true);
assert.equal(motionApi.isMotionReduced(false,true),true);
assert.equal(motionApi.isMotionReduced(false,false),false);
assert.deepEqual(
  JSON.parse(JSON.stringify(motionApi.effects)),
  ["page","reveal","hover","tap","pop","pulse","glow","shake","float","shimmer","reward","sparkle","confetti","unlock","ripple","slide","flip","bounce","wave","orbit","streak","success","levelup","zoom"],
  "Toutes les familles d’animations déclarées doivent rester disponibles."
);
assert.deepEqual(JSON.parse(JSON.stringify(motionApi.particleKinds)),["sparkle","confetti","streak","unlock"]);
assert.equal(motionApi.normalizeParticleKind("confetti"),"confetti");
assert.equal(motionApi.normalizeParticleKind("not-a-particle"),"sparkle");
for (const effect of ["ripple","slide","flip","bounce","wave","orbit","streak","success","levelup","zoom"]) {
  assert.ok(motionApi.effectDuration(effect,"dynamic") > 0, "Durée absente pour l’effet " + effect);
  assert.ok(motionCss.includes(".omni-motion-" + effect), "Style CSS absent pour l’effet " + effect);
}
for (const keyframe of ["omniFlipIn","omniWaveGlow","omniLevelUp","omniRippleWash","omniStreakSweep"]) {
  assert.ok(motionCss.includes("@keyframes " + keyframe), "Animation CSS absente : " + keyframe);
}
assert.ok(motionJs.includes('addEventListener("pointerdown"') && motionJs.includes("omni-motion-ripple-host"), "Le retour tactile/souris doit créer un ripple.");
assert.ok(motionJs.includes("omni:mission-badge-unlocked") && motionJs.includes("omni:game-win") && motionJs.includes("omni:card-revealed") && motionJs.includes("omni:profile-level-up"), "Le moteur doit pouvoir animer les événements clés du jeu et de progression.");
assert.ok(wordGameJs.includes("omni:game-win") && wordGameJs.includes("omni:game-complete") && wordGameJs.includes("omni:word-attempt"), "Mot Mystère doit célébrer uniquement une victoire réelle et animer ses tentatives.");
assert.ok(mazeGameJs.includes("omni:game-win") && mazeGameJs.includes("omni:game-step") && mazeGameJs.includes("omni-maze-player"), "Labyrinthe doit animer les déplacements et la vraie sortie.");
assert.ok(logicGameJs.includes("omni:game-win") && logicGameJs.includes("omni:game-complete"), "Puzzle Logique doit publier une victoire lors d'une grille résolue.");
assert.ok(mathGameJs.includes("omni:game-answer") && mathGameJs.includes("omni:game-complete") && mathGameJs.includes("score === TOTAL_QUESTIONS"), "Calcul Mental doit animer les réponses et réserver les confettis au score parfait.");
assert.ok(readFileSync("assets/js/omni-profile-levels.js", "utf8").includes("omni:profile-level-up"), "Un niveau réellement atteint doit déclencher son événement d'animation.");
const cardRevealSource = js.slice(js.indexOf("function revelerCarte"), js.indexOf("function reinitialiserBooster"));
assert.ok(cardRevealSource.includes("omni:card-revealed"), "Une carte révélée après sauvegarde doit déclencher son animation.");
assert.ok(cardRevealSource.indexOf("if (!sauvegarderDonnees())") < cardRevealSource.indexOf("omni:card-revealed"), "Une carte non sauvegardée ne doit jamais être célébrée comme révélée.");
assert.ok(motionJs.includes("omni:game-complete") && motionJs.includes("omni:game-step") && motionJs.includes("omni:game-answer") && motionJs.includes("omni:word-attempt"), "Le moteur doit écouter les événements réels de jeu.");
assert.ok(motionJs.includes("omni-game-") && motionJs.includes("wrappedEquip"), "L'ouverture de jeux et l'équipement cosmétique doivent être animés.");
assert.ok(motionCss.includes("omni-motion-stagger") && motionCss.includes("@media(prefers-reduced-motion:reduce)") && motionCss.includes("body.omni-reduce-motion"), "Les apparitions décalées doivent respecter la réduction du mouvement.");
assert.ok(accessibilityJs.includes("motionStyle") && accessibilityJs.includes("omniMotionStyle"), "Les préférences d’accessibilité doivent mémoriser le style d’animation.");
console.log("OMNI-APP : page Points OMNI, historique des variations et moteur d’animations étendu vérifiés.");


// PUZZLE LOGIQUE — grilles 3x3 et 5x5, coups réversibles, record local sans monnaie.
assert.ok(html.includes('id="omni-game-logic"') && html.includes('onclick="ouvrirMiniJeu(\'logic\')"'), "Le Puzzle Logique doit être accessible dans l’Arcade.");
assert.ok(html.includes('href="./assets/css/omni-logic-game.css"') && html.includes('<script src="./assets/js/omni-logic-game.js"></script>'), "Le module Puzzle Logique doit être chargé.");
for (const id of ["omni-logic-size","omni-logic-grid","omni-logic-status","omni-logic-undo","omni-logic-new","logic-moves","logic-played","logic-wins","logic-best"]) {
  assert.ok(html.includes('id="' + id + '"'), "Contrôle du Puzzle Logique absent : " + id);
}
assert.ok(!logicGameJs.includes("omniPoints") && !logicGameJs.includes("sauvegarderDonnees"), "Le Puzzle Logique ne doit ni modifier la monnaie ni toucher à la sauvegarde du jeu.");
assert.ok(logicGameCss.includes(".omni-logic-cell.is-lit") && logicGameCss.includes("@media(max-width:520px)"), "Le Puzzle Logique doit avoir des cases lumineuses et une mise en page mobile.");
assert.ok(arcadeDiscoveryJs.includes('logic: "puzzle"') && globalSearchJs.includes('id: "logic", tab: "arcade"'), "Le Puzzle Logique doit être indexé dans la recherche et les catégories.");
assert.ok(js.includes('"logic"'), "Le jeu doit être autorisé par le moteur Arcade existant.");
const logicSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(logicGameJs, logicSandbox);
const logicApi = logicSandbox.window.OMNI_LOGIC_GAME_API;
assert.ok(logicApi && logicApi.version === 1);
assert.deepEqual(JSON.parse(JSON.stringify(logicApi.allowedSizes)),[3,5]);
assert.equal(logicApi.normalizeSize(3),3);
assert.equal(logicApi.normalizeSize(4),5);
const baseGrid = Array.from({length:3},()=>Array(3).fill(false));
const centerToggle = logicApi.toggleCell(baseGrid,1,1);
assert.equal(centerToggle[1][1],true);
assert.equal(centerToggle[0][1],true);
assert.equal(centerToggle[2][1],true);
assert.equal(centerToggle[1][0],true);
assert.equal(centerToggle[1][2],true);
assert.equal(centerToggle[0][0],false);
assert.equal(logicApi.isSolved(logicApi.toggleCell(centerToggle,1,1)),true,"Un coup appliqué deux fois doit annuler son effet.");
const generated3 = logicApi.generatePuzzle(3,()=>0,8);
const generated5 = logicApi.generatePuzzle(5,()=>0,8);
assert.equal(generated3.length,3);
assert.equal(generated5.length,5);
assert.ok(!logicApi.isSolved(generated3) && !logicApi.isSolved(generated5),"La grille générée ne doit pas être déjà résolue.");
const safeLogicStats = logicApi.normalizeStats({
  version:1,
  played:{3:8,5:-1},
  wins:{3:3,5:"oops"},
  bestMoves:{3:7,5:0}
});
assert.equal(safeLogicStats.played[3],8);
assert.equal(safeLogicStats.played[5],0);
assert.equal(safeLogicStats.wins[3],3);
assert.equal(safeLogicStats.wins[5],0);
assert.equal(safeLogicStats.bestMoves[3],7);
assert.equal(safeLogicStats.bestMoves[5],null);
console.log("OMNI-APP : Puzzle Logique, grilles 3x3/5x5, annulation et records locaux vérifiés.");


// UNIVERS OMNI — carte interactive, liens vers les pages et progression locale uniquement.
assert.ok(html.includes('id="page-universe"') && html.includes('id="btn-universe"'), "La carte Univers OMNI doit être accessible dans la navigation.");
assert.ok(html.includes('href="./assets/css/omni-universe-map.css"') && html.includes('<script src="./assets/js/omni-universe-map.js"></script>'), "Le module Univers OMNI doit être chargé.");
for (const id of ["omni-universe-zones","omni-universe-count","omni-universe-progress","omni-universe-percent","omni-universe-status","omni-universe-reset"]) {
  assert.ok(html.includes('id="' + id + '"'), "Composant de carte absent : " + id);
}
assert.ok(homeDashboardJs.includes('universe: { label: "Univers OMNI", icon: "🌌" }'), "Le catalogue de raccourcis doit contenir l’univers OMNI.");
assert.ok(globalSearchJs.includes('id: "universe", tab: "universe"'), "La recherche générale doit trouver la carte de l’univers.");
assert.ok(!universeMapJs.includes("omniPoints") && !universeMapJs.includes("sauvegarderDonnees"), "La découverte de lieux ne doit ni modifier la monnaie ni la sauvegarde de progression.");
assert.ok(universeMapCss.includes(".omni-universe-zone:hover") && universeMapCss.includes("@media(max-width:580px)"), "La carte doit avoir des effets visuels et une version mobile.");
const universeSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(universeMapJs, universeSandbox);
const universeApi = universeSandbox.window.OMNI_UNIVERSE_API;
assert.ok(universeApi && universeApi.version === 1);
assert.equal(universeApi.zones.length, 18);
assert.deepEqual(JSON.parse(JSON.stringify(universeApi.normalizeVisited(["arcade","shop","arcade","bad","points"]))), ["arcade","shop","points"]);
const universeSnapshot = universeApi.createSnapshot(["home","arcade","codex"]);
assert.equal(universeSnapshot.visited, 3);
assert.equal(universeSnapshot.total, 18);
assert.equal(universeSnapshot.percentage, 17);
assert.equal(universeSnapshot.zones.find(zone => zone.tab === "arcade").visited, true);
assert.equal(universeSnapshot.zones.find(zone => zone.tab === "shop").visited, false);
assert.ok(universeSnapshot.zones.every(zone => html.includes('id="page-' + zone.tab + '"')), "Chaque lieu doit pointer vers une page existante.");
console.log("OMNI-APP : carte Univers OMNI, exploration locale et liens de destinations vérifiés.");


// CENTRE DE NOTIFICATIONS — événements locaux confirmés, historique privé et préférences.
assert.ok(html.includes('id="page-notifications"') && html.includes('id="btn-notifications"') && html.includes('id="omni-notifications-button"'), "Le centre de notifications doit être accessible dans la navigation et par le bouton cloche.");
assert.ok(html.includes('href="./assets/css/omni-notifications.css"') && html.includes('<script src="./assets/js/omni-notifications.js"></script>'), "Le module de notifications doit être chargé.");
assert.ok(html.includes('id="omni-notifications-list"'), "Le conteneur des notifications de compte doit conserver son identifiant Supabase.");
for (const id of [
  "omni-notifications-badge","omni-notifications-filter","omni-local-notifications-list",
  "omni-notifications-mark-all","omni-notifications-clear","omni-notifications-status",
  "omni-notifications-pref-achievement","omni-notifications-pref-reward",
  "omni-notifications-pref-shop","omni-notifications-pref-event","omni-notifications-pref-system",
  "omni-notifications-quiet-mode","omni-notifications-quiet-hours-enabled",
  "omni-notifications-quiet-start","omni-notifications-quiet-end"
]) assert.ok(html.includes('id="' + id + '"'), "Contrôle du centre de notifications absent : " + id);
assert.ok(homeDashboardJs.includes('notifications: { label: "Notifications", icon: "🔔" }'), "Le catalogue de raccourcis doit contenir les notifications.");
assert.ok(globalSearchJs.includes('id: "notifications", tab: "notifications"'), "La recherche générale doit trouver les notifications.");
assert.ok(achievementsJs.includes('new window.CustomEvent("omni:achievement-unlocked"'), "Les trophées doivent signaler les nouveaux déblocages au centre de notifications.");
assert.ok(notificationsJs.includes('document.addEventListener("omni:achievement-unlocked"'), "Le centre doit écouter les événements de trophées.");
assert.ok(notificationsJs.includes("wrapDailyContracts") && notificationsJs.includes("wrapPurchase") && notificationsJs.includes("observeWheel"), "Le centre doit écouter les contrats, les achats et la roue.");
assert.ok(notificationsJs.indexOf("wrapPurchase();") < notificationsJs.indexOf("if(!listNode||!filterNode)"), "Les notifications d’achat et de contrat doivent être installées même sur les pages sans liste de notifications.");
assert.ok(notificationsJs.includes("let pendingNotifications = []") && notificationsJs.includes("queued.forEach(notify)") && notificationsJs.indexOf("queued.forEach(notify)") < notificationsJs.indexOf("if(!listNode||!filterNode)"), "Les notifications précoces doivent être chargées après l’historique puis traitées sur toutes les pages.");
assert.ok(organizationPeriodicSource.indexOf("installHooks();") < organizationPeriodicSource.indexOf("if(!root)return;") && organizationPeriodicSource.includes("window.ouvrirPageOMNI=wrappedPageOpen") && organizationPeriodicSource.includes("recordPage(activeTab)"), "Les missions hebdomadaires et mensuelles doivent suivre les jeux et les pages sur toute l’application.");
assert.ok(organizationPeriodicSource.includes("establishPizzaClicksBaseline"), "Le compteur de clics ne doit pas compter les anciennes parties lors du chargement d’une sauvegarde.");
assert.ok(universeMapJs.indexOf("if (activeTab) recordVisit(activeTab)") < universeMapJs.indexOf("if (!page) return;") && universeMapJs.includes("window.ouvrirPageOMNI = wrapped"), "La carte Univers doit enregistrer les visites même lorsque sa carte n’est pas affichée.");
assert.ok(pointsLedgerJs.indexOf("installSaveObserver();") < pointsLedgerJs.indexOf("if (!root || !select) return;") && pointsLedgerJs.includes('window.addEventListener("load", initialize'), "Le journal Points OMNI doit suivre les transactions depuis toutes les pages et attendre le chargement du solde sauvegardé.");
assert.ok(savedOutfitsJs.includes('window.addEventListener("load", init'), "Les tenues doivent être comparées à l’inventaire restauré avant leur affichage.");

assert.ok(!notificationsJs.includes("omniPoints") && !notificationsJs.includes("sendMessage") && !notificationsJs.includes("supabase"), "Le centre local ne doit modifier ni la monnaie ni envoyer de messages ou données vers un serveur.");
assert.ok(html.includes("aucune donnée d'amis ou alerte sociale n'est activé ici") && html.includes("La communauté reste protégée"), "L’interface doit expliquer les limites des notifications sociales.");
assert.ok(notificationsCss.includes(".omni-notification-card.is-unread") && notificationsCss.includes("@media(max-width:620px)"), "Le centre doit distinguer les non-lues et être adapté au mobile.");
const notificationsSandbox={window:{},document:{readyState:"loading",addEventListener(){}}};
runInNewContext(notificationsJs,notificationsSandbox);
const notificationsApi=notificationsSandbox.window.OMNI_NOTIFICATIONS_API;
assert.ok(notificationsApi && notificationsApi.version===2 && notificationsApi.maxNotifications===100);
const savedBeforeStartup=[{
  id:"old-notification",category:"system",title:"Historique conservé",
  message:"Notification déjà enregistrée.",createdAt:100,readAt:0
}];
const startupWrites=[];
const startupListeners={};
const notificationsStartupSandbox={
  window:{
    localStorage:{
      getItem(key){return key==="omni_notifications_v1"?JSON.stringify(savedBeforeStartup):null;},
      setItem(key,value){startupWrites.push({key,value});}
    },
    addEventListener(){}
  },
  document:{
    readyState:"loading",hidden:false,
    addEventListener(name,callback){(startupListeners[name]||(startupListeners[name]=[])).push(callback);},
    getElementById(){return null;}
  }
};
runInNewContext(notificationsJs,notificationsStartupSandbox);
startupListeners["omni:achievement-unlocked"][0]({detail:{id:"queued-trophy",title:"Déjà débloqué"}});
assert.equal(startupWrites.length,0,"Une notification reçue avant le chargement doit patienter sans écraser l’ancien historique.");
startupListeners.DOMContentLoaded[0]();
const startupHistoryWrite=startupWrites.find(item=>item.key==="omni_notifications_v1");
assert.ok(startupHistoryWrite,"La notification en attente doit être sauvegardée après le chargement, même hors de la page Notifications.");
assert.deepEqual(JSON.parse(startupHistoryWrite.value).map(item=>item.id),["achievement-queued-trophy","old-notification"],"L’ancien historique doit être conservé lorsque la première notification arrive au démarrage.");
assert.deepEqual(
  JSON.parse(JSON.stringify(notificationsApi.normalizePreferences({achievement:false,reward:true,shop:false}))),
  {
    achievement:false,reward:true,shop:false,event:true,system:true,
    quietMode:false,quietHoursEnabled:false,quietStart:"22:00",quietEnd:"08:00"
  }
);
const quietPreferences=notificationsApi.normalizePreferences({
  quietHoursEnabled:true,quietStart:"22:00",quietEnd:"08:00"
});
assert.equal(notificationsApi.isQuietNow(quietPreferences,new Date(2026,11,12,23,0)),true);
assert.equal(notificationsApi.isQuietNow(quietPreferences,new Date(2026,11,13,7,59)),true);
assert.equal(notificationsApi.isQuietNow(quietPreferences,new Date(2026,11,13,8,0)),false);
assert.equal(notificationsApi.isQuietNow(quietPreferences,new Date(2026,11,13,12,0)),false);
assert.equal(notificationsApi.isQuietNow({...quietPreferences,quietMode:true,quietHoursEnabled:false},new Date(2026,11,12,12,0)),true);
assert.equal(notificationsApi.isQuietNow({...quietPreferences,quietHoursEnabled:false},new Date(2026,11,12,23,0)),false);
assert.equal(notificationsApi.isQuietNow({...quietPreferences,quietStart:"22:00",quietEnd:"22:00"},new Date(2026,11,12,22,30)),false);
assert.deepEqual(
  JSON.parse(JSON.stringify(notificationsApi.normalizePreferences({quietStart:"25:61",quietEnd:"bad"}))),
  {
    achievement:true,reward:true,shop:true,event:true,system:true,
    quietMode:false,quietHoursEnabled:false,quietStart:"22:00",quietEnd:"08:00"
  }
);
assert.ok(notificationsJs.includes("window.addEventListener(\"focus\",updateBadge)") && notificationsJs.includes("visibilitychange"),"Le mode silencieux doit réévaluer le badge au retour sur la page.");
assert.ok(!notificationsJs.includes("setInterval") && !notificationsJs.includes("Notification.requestPermission"),"Le mode discret ne doit pas ajouter de minuterie en arrière-plan ni de notifications système.");
assert.ok(notificationsJs.includes("const saved=saveNotifications();") && notificationsJs.includes("render();") && notificationsJs.includes("updateBadge();"),"Les notifications doivent rester enregistrées même lorsque le badge est masqué.");
assert.ok(notificationsCss.includes(".omni-notifications-quiet-settings") && notificationsCss.includes("@media(max-width:480px)"),"Les réglages silencieux doivent rester accessibles sur téléphone.");
const sampleNotification=notificationsApi.createNotification({
  id:"notif-test-1",category:"achievement",title:"Premier trophée",
  message:"Une réussite vient d'être débloquée.",createdAt:123,readAt:0
});
assert.deepEqual(JSON.parse(JSON.stringify(sampleNotification)),{
  id:"notif-test-1",category:"achievement",title:"Premier trophée",
  message:"Une réussite vient d'être débloquée.",createdAt:123,readAt:0
});
assert.equal(notificationsApi.createNotification({
  id:"invalid id",category:"shop",title:"Bad",message:"Bad",createdAt:123
}),null);
const normalizedNotifications=notificationsApi.normalizeNotifications([
  sampleNotification,
  {...sampleNotification,title:"Doublon"},
  {id:"bad-cat",category:"social",title:"Social",message:"Non autorisé",createdAt:456},
  {id:"notif-test-2",category:"reward",title:"Contrat",message:"Réclamé",createdAt:456,readAt:400}
]);
assert.deepEqual(JSON.parse(JSON.stringify(normalizedNotifications)),[
  JSON.parse(JSON.stringify(sampleNotification)),
  {id:"notif-test-2",category:"reward",title:"Contrat",message:"Réclamé",createdAt:456,readAt:400}
]);
const manyNotifications=Array.from({length:115},(_,i)=>({
  id:"notif-"+i,category:"system",title:"Info "+i,message:"Test",createdAt:i+1,readAt:0
}));
assert.equal(notificationsApi.normalizeNotifications(manyNotifications).length,100);
assert.equal(notificationsApi.unreadCount(),0,"L'API doit fournir un compteur sans données chargées dans le contexte de test.");
console.log("OMNI-APP : centre de notifications local, catégories, préférences, limites et événements vérifiés.");


// ARCADE STATISTICS — agrégation honnête des records et compteurs locaux.
assert.ok(html.includes('href="./assets/css/omni-arcade-statistics.css"') && html.includes('<script src="./assets/js/omni-arcade-statistics.js"></script>'), "Le tableau de statistiques Arcade doit être chargé.");
const arcadeStatisticsSource = readFileSync("assets/js/omni-arcade-statistics.js", "utf8");
const arcadeStatisticsStyles = readFileSync("assets/css/omni-arcade-statistics.css", "utf8");
const arcadeMotionSource = readFileSync("assets/js/omni-motion.js", "utf8");
const arcadeStatisticsSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(arcadeStatisticsSource, arcadeStatisticsSandbox);
const arcadeStatisticsApi = arcadeStatisticsSandbox.window.OMNI_ARCADE_STATISTICS_API;
assert.ok(arcadeStatisticsApi && arcadeStatisticsApi.version === 1);
assert.deepEqual(JSON.parse(JSON.stringify(arcadeStatisticsApi.gameIds)), [
  "simon","snake","memory","reflex","pong","2048","morpion","space","quiz","word","maze","math","logic","slide","memory-pro","minesweeper"
]);
const arcadeStoredStats = {
  omni_simon_best_score:"12", omni_snake_best:"37", omni_memory_best_moves:"18",
  omni_reflex_best:"245", omni_2048_best:"4096", omni_space_best:"91", omni_quiz_best:"80",
  omni_word_game_stats_v1:JSON.stringify({played:10,wins:7,streak:3,bestStreak:4}),
  omni_maze_stats_v1:JSON.stringify({played:5,wins:5,bestMoves:33}),
  omni_math_game_stats_v1:JSON.stringify({played:8,bestScore:9}),
  omni_logic_grid_stats_v1:JSON.stringify({played:{3:4,5:2},wins:{3:4,5:1},bestMoves:{3:12,5:29}}),
  omni_slide_puzzle_stats_v1:JSON.stringify({played:{3:4,4:1},wins:{3:3,4:1},bestMoves:{3:22,4:40}}),
  omni_memory_galaxy_stats_v1:JSON.stringify({played:{4:4,6:2},wins:{4:3,6:1},bestMoves:{4:22,6:47}}),
  omni_minesweeper_stats_v1:JSON.stringify({played:{easy:4,normal:2,hard:1},wins:{easy:3,normal:2,hard:0},bestMoves:{easy:34,normal:58,hard:null}})
};
const arcadeReport = arcadeStatisticsApi.buildReport(key => arcadeStoredStats[key] ?? null);
assert.equal(arcadeReport.games.length,16);
assert.equal(arcadeReport.recordsAvailable,14);
assert.equal(arcadeReport.trackedGames,14);
assert.equal(arcadeReport.followedSessions,47);
assert.equal(arcadeReport.followedWins,30);
assert.equal(arcadeReport.games.find(game=>game.id==="minesweeper").recordText,"Découverte : 34 actions • Exploration : 58 actions");
assert.equal(arcadeReport.games.find(game=>game.id==="minesweeper").direction,"lower");
assert.equal(arcadeReport.games.find(game=>game.id==="minesweeper").played,7);
assert.equal(arcadeReport.games.find(game=>game.id==="minesweeper").wins,5);
assert.equal(arcadeReport.games.find(game=>game.id==="memory-pro").recordText,"4×4 : 22 coups • 6×6 : 47 coups");
assert.equal(arcadeReport.games.find(game=>game.id==="memory-pro").direction,"lower");
assert.equal(arcadeReport.games.find(game=>game.id==="slide").recordText,"3×3 : 22 coups • 4×4 : 40 coups");
assert.equal(arcadeReport.games.find(game=>game.id==="slide").direction,"lower");
assert.equal(arcadeReport.games.find(game=>game.id==="memory").direction,"lower");
assert.equal(arcadeReport.games.find(game=>game.id==="memory").record,18);
assert.equal(arcadeReport.games.find(game=>game.id==="reflex").recordText,"245 ms");
assert.equal(arcadeReport.games.find(game=>game.id==="word").wins,7);
assert.equal(arcadeReport.games.find(game=>game.id==="logic").recordText,"3×3 : 12 coups • 5×5 : 29 coups");
assert.equal(arcadeReport.games.find(game=>game.id==="pong").hasData,false,"Un jeu non suivi ne doit pas recevoir un faux zéro.");
const emptyArcadeReport = arcadeStatisticsApi.buildReport(() => null);
assert.equal(emptyArcadeReport.recordsAvailable,0);
assert.equal(emptyArcadeReport.followedSessions,0);
const malformedArcadeReport = arcadeStatisticsApi.buildReport(key => ({
  omni_word_game_stats_v1:JSON.stringify({played:-4,wins:999,bestStreak:"bad"}),
  omni_maze_stats_v1:"{bad json",
  omni_logic_grid_stats_v1:JSON.stringify({played:{3:2,5:1},wins:{3:9,5:-1},bestMoves:{3:-5,5:"oops"}}),
  omni_slide_puzzle_stats_v1:JSON.stringify({played:{3:2,4:-1},wins:{3:9,4:-1},bestMoves:{3:-5,4:"oops"}}),
  omni_memory_galaxy_stats_v1:JSON.stringify({played:{4:2,6:-1},wins:{4:9,6:-1},bestMoves:{4:-5,6:"oops"}}),
  omni_minesweeper_stats_v1:JSON.stringify({played:{easy:2,normal:-1,hard:1},wins:{easy:9,normal:-2,hard:9},bestMoves:{easy:-4,normal:"oops",hard:20}})
}[key] ?? null));
assert.equal(malformedArcadeReport.games.find(game=>game.id==="word").wins,0);
assert.equal(malformedArcadeReport.games.find(game=>game.id==="maze").played,0);
assert.equal(malformedArcadeReport.games.find(game=>game.id==="logic").wins,2);
assert.equal(malformedArcadeReport.games.find(game=>game.id==="logic").record,null);
assert.equal(malformedArcadeReport.games.find(game=>game.id==="slide").played,2);
assert.equal(malformedArcadeReport.games.find(game=>game.id==="slide").wins,2);
assert.equal(malformedArcadeReport.games.find(game=>game.id==="slide").record,null);
assert.equal(malformedArcadeReport.games.find(game=>game.id==="memory-pro").played,2);
assert.equal(malformedArcadeReport.games.find(game=>game.id==="memory-pro").wins,2);
assert.equal(malformedArcadeReport.games.find(game=>game.id==="memory-pro").record,null);
assert.equal(malformedArcadeReport.games.find(game=>game.id==="minesweeper").played,3);
assert.equal(malformedArcadeReport.games.find(game=>game.id==="minesweeper").wins,3);
assert.equal(malformedArcadeReport.games.find(game=>game.id==="minesweeper").recordText,"Expert : 20 actions");
assert.ok(arcadeStatisticsStyles.includes(".omni-arcade-stat-card") && arcadeStatisticsStyles.includes("@media(max-width:520px)"));
assert.equal(arcadeStatisticsApi.normalizeMinesweeperStats({played:{easy:3,normal:-1,hard:2},wins:{easy:5,normal:7,hard:1},bestMoves:{easy:12,normal:"bad",hard:28}}).wins.easy,3);

assert.ok(arcadeMotionSource.includes(".omni-arcade-stat-card") && arcadeMotionSource.includes(".omni-arcade-stat-summary-card"), "Les cartes de statistiques doivent utiliser les animations globales.");
console.log("OMNI-APP : 16 fiches de statistiques Arcade, records et compteurs locaux vérifiés.");


// ANIMATIONS OMNI — durées adaptées, focus clavier, événements et réduction du mouvement.
const omniMotionCoverageSource = readFileSync("assets/js/omni-motion.js", "utf8");
const omniMotionCoverageCss = readFileSync("assets/css/omni-motion.css", "utf8");
const omniMotionCoverageSandbox = {
  window: {},
  document: { readyState: "loading", addEventListener() {} }
};
runInNewContext(omniMotionCoverageSource, omniMotionCoverageSandbox);
const omniMotionCoverageApi = omniMotionCoverageSandbox.window.OMNI_MOTION_API;
assert.ok(omniMotionCoverageApi && omniMotionCoverageApi.version === 2);
assert.deepEqual(JSON.parse(JSON.stringify(omniMotionCoverageApi.effects)), [
  "page","reveal","hover","tap","pop","pulse","glow","shake","float","shimmer","reward","sparkle","confetti","unlock",
  "ripple","slide","flip","bounce","wave","orbit","streak","success","levelup","zoom"
]);
assert.equal(omniMotionCoverageApi.effectDuration("page","soft"),420);
assert.equal(omniMotionCoverageApi.effectDuration("float","dynamic"),3800);
assert.equal(omniMotionCoverageApi.effectDuration("shimmer","cinematic"),1350);
assert.equal(omniMotionCoverageApi.effectDuration("pop","dynamic"),560);
assert.equal(omniMotionCoverageApi.effectDuration("reward","soft"),780);
assert.equal(omniMotionCoverageApi.isMotionReduced(true,false),true);
assert.equal(omniMotionCoverageApi.isMotionReduced(false,true),true);
assert.equal(omniMotionCoverageApi.isMotionReduced(false,false),false);
assert.ok(omniMotionCoverageSource.includes('document.addEventListener("focusin"'), "Le focus clavier doit recevoir un retour visuel.");
assert.ok(omniMotionCoverageSource.includes('document.addEventListener("omni:achievement-unlocked"'), "Les trophées doivent pouvoir animer leurs récompenses.");
assert.ok(omniMotionCoverageSource.includes('document.addEventListener("omni:points-transaction"'), "Les mouvements de Points OMNI doivent avoir un point d’intégration visuel.");
assert.ok(omniMotionCoverageSource.includes('document.addEventListener("omni:validation-error"') && omniMotionCoverageSource.includes('play("shake"'), "Les erreurs doivent avoir un retour visuel adapté.");
assert.ok(omniMotionCoverageSource.includes('attributeFilter: ["class","data-tone","aria-invalid"]'), "Les statuts et champs invalides doivent être observés.");
for (const selector of [".omni-subpage-icon",".omni-game-icon",".omni-notification-icon","#omni-notifications-badge",".omni-points-balance-card",".omni-shop-tab.active"]) {
  assert.ok(omniMotionCoverageCss.includes(selector), "L’animation d’ambiance manque pour " + selector);
}
assert.ok(omniMotionCoverageCss.includes("@keyframes omniLoadingSweep") && omniMotionCoverageCss.includes("@keyframes omniLoadingDots"), "Les animations de chargement doivent être disponibles.");
assert.ok(omniMotionCoverageCss.includes("@media (prefers-reduced-motion: reduce)") && omniMotionCoverageCss.includes("body.omni-reduce-motion"), "Les animations doivent respecter les préférences système et manuelles.");
assert.ok(omniMotionCoverageCss.includes("@keyframes omniAuroraDrift") && omniMotionCoverageCss.includes("@keyframes omniCardGlint"), "Les nouvelles animations d’ambiance et de reflet doivent être présentes.");
assert.ok(omniMotionCoverageCss.includes("body.omni-hide-ambience::after") && omniMotionCoverageCss.includes("body.omni-reduce-motion::after"), "Les animations d’ambiance doivent respecter les réglages de confort.");
const gameWinMotionHandler = omniMotionCoverageSource.slice(omniMotionCoverageSource.indexOf('document.addEventListener("omni:game-win"'), omniMotionCoverageSource.indexOf('document.addEventListener("omni:game-step"'));
assert.ok(gameWinMotionHandler.includes('play("confetti", target)') && !gameWinMotionHandler.includes('emitParticles(target, "confetti")'), "Une victoire ne doit déclencher les confettis qu’une seule fois.");
console.log("OMNI-APP : moteur d’animations étendu, focus clavier, récompenses, erreurs et réduction du mouvement vérifiés.");


// NIVEAUX DE PROFIL — XP décorative basée sur trophées et badges locaux.
assert.ok(html.includes('href="./assets/css/omni-profile-levels.css"') && html.includes('<script src="./assets/js/omni-profile-levels.js"></script>'), "Le module de niveaux doit être chargé.");
const profileLevelsJs = readFileSync("assets/js/omni-profile-levels.js", "utf8");
const profileLevelsCss = readFileSync("assets/css/omni-profile-levels.css", "utf8");
assert.ok(!profileLevelsJs.includes("omniPoints") && !profileLevelsJs.includes("acheterCosmetique") && !profileLevelsJs.includes("state.pizzas"), "Les niveaux ne doivent pas toucher à l'économie ou aux achats.");
const levelsSandbox = { window: {}, document: { readyState: "loading", addEventListener() {} } };
runInNewContext(profileLevelsJs, levelsSandbox);
const levelsApi = levelsSandbox.window.OMNI_PROFILE_LEVELS_API;
assert.ok(levelsApi && levelsApi.version === 2);
assert.equal(levelsApi.levels.length, 12);
assert.equal(typeof levelsApi.getCurrentSnapshot, "function");
assert.equal(levelsApi.getCurrentSnapshot().level, 1, "Sans progression existante, le niveau initial reste Étincelle.");
assert.equal(levelsApi.xpPerTrophy, 100);
assert.equal(levelsApi.xpPerBadge, 75);
assert.deepEqual(JSON.parse(JSON.stringify(levelsApi.calculateLevel(0,0))), {
  xp:0,trophies:0,badges:0,level:1,name:"Étincelle",icon:"✨",
  nextLevel:2,nextName:"Curieux",progress:0,progressValue:0,progressNeeded:150,xpToNext:150,maxLevel:false
});
const secondProfileLevel=levelsApi.calculateLevel(2,0);
assert.equal(secondProfileLevel.xp,200);
assert.equal(secondProfileLevel.level,2);
assert.equal(secondProfileLevel.progress,25);
assert.equal(levelsApi.calculateLevel(0,2).level,2);
assert.equal(levelsApi.calculateLevel(20,40).level,12);
assert.equal(levelsApi.calculateLevel(20,40).maxLevel,true);
assert.equal(levelsApi.calculateLevel(-10,1.5).xp,0);
assert.ok(profileLevelsCss.includes(".omni-profile-level-track") && profileLevelsCss.includes("@media(max-width:520px)"));
assert.ok(profileLevelsJs.includes("omni_achievements_unlocked_v1") && profileLevelsJs.includes("omni_periodic_missions_v1"));
const periodicLevelTestSource=readFileSync("assets/js/omni-periodic-missions.js","utf8");
const periodicLevelTestSandbox={window:{addEventListener(){}},document:{readyState:"loading",addEventListener(){}},Date};
runInNewContext(periodicLevelTestSource,periodicLevelTestSandbox);
const periodicLevelApi=periodicLevelTestSandbox.window.OMNI_PERIODIC_MISSIONS_API;
assert.ok(periodicLevelApi && periodicLevelApi.version===2);
assert.ok(periodicLevelApi.gameIds.includes("minesweeper"), "Démineur Cyber doit être pris en compte dans les défis Arcade hebdomadaires et mensuels.");
assert.ok(periodicLevelTestSource.includes("lifetimeBadges") && periodicLevelTestSource.includes('omni:mission-badge-unlocked'));
const periodicWithLifetime=periodicLevelApi.normalizeStore({
  currentWeek:{id:"2026-12-07",games:[],pages:[],pizzaClicks:0,contracts:0,unlocked:["arcade","pizza"]},
  currentMonth:{id:"2026-12",games:[],pages:[],pizzaClicks:0,contracts:0,unlocked:["explore"]},
  weeklyHistory:[],monthlyHistory:[],lifetimeBadges:12
},new Date(2026,11,12,12));
assert.equal(periodicWithLifetime.lifetimeBadges,12);
const oldPeriodicWithoutLifetime=periodicLevelApi.normalizeStore({
  currentWeek:{id:"2026-12-07",games:[],pages:[],pizzaClicks:0,contracts:0,unlocked:["arcade"]},
  currentMonth:{id:"2026-12",games:[],pages:[],pizzaClicks:0,contracts:0,unlocked:["explore"]},
  weeklyHistory:[],monthlyHistory:[]
},new Date(2026,11,12,12));
assert.equal(oldPeriodicWithoutLifetime.lifetimeBadges,2,"Les anciens badges doivent être comptés lors de la migration.");
const periodicCalendarCss = readFileSync("assets/css/omni-periodic-missions.css","utf8");
const calendarSnapshot = periodicLevelApi.createCalendarSnapshot({
  currentWeek:{id:"2026-12-07",games:["logic"],pages:["points"],pizzaClicks:0,contracts:0,unlocked:["explore"]},
  currentMonth:{id:"2026-12",games:["logic"],pages:["points"],pizzaClicks:0,contracts:0,unlocked:["explore"]},
  weeklyHistory:[{id:"2026-11-30",games:["word"],pages:[],pizzaClicks:0,contracts:0,unlocked:["arcade"]}],
  monthlyHistory:[{id:"2026-11",games:["maze"],pages:[],pizzaClicks:0,contracts:0,unlocked:["arcade"]}],
  lifetimeBadges:3
},2026,11,new Date(2026,11,12,12));
assert.equal(calendarSnapshot.monthId,"2026-12");
assert.equal(calendarSnapshot.cells.filter(cell=>cell.inMonth).length,31);
assert.equal(calendarSnapshot.cells.length%7,0);
assert.equal(calendarSnapshot.nextWeekResetDate,"2026-12-14");
assert.equal(calendarSnapshot.nextMonthResetDate,"2027-01-01");
assert.equal(calendarSnapshot.daysToWeekReset,2);
assert.equal(calendarSnapshot.daysToMonthReset,20);
assert.equal(calendarSnapshot.currentWeekBadges,1);
assert.equal(calendarSnapshot.currentMonthBadges,1);
const todayCell=calendarSnapshot.cells.find(cell=>cell.isToday);
assert.equal(todayCell.date,"2026-12-12");
assert.equal(todayCell.isCurrentWeek,true);
const previousWeekStart=calendarSnapshot.cells.find(cell=>cell.date==="2026-11-30");
assert.ok(previousWeekStart && previousWeekStart.hasWeekActivity && previousWeekStart.weekBadgeCount===1);
assert.equal(calendarSnapshot.canGoNext,false);
assert.equal(calendarSnapshot.canGoPrevious,true);
const clampedCalendar = periodicLevelApi.createCalendarSnapshot({},2010,0,new Date(2026,11,12,12));
assert.equal(clampedCalendar.monthId,"2026-07","La navigation de l'historique doit rester limitée aux six derniers mois.");
assert.equal(clampedCalendar.canGoPrevious,false);
assert.ok(periodicLevelTestSource.includes("omni-challenge-calendar-grid") && periodicCalendarCss.includes(".omni-challenge-calendar-day.is-today") && periodicCalendarCss.includes("@media(max-width:580px)"));
console.log("OMNI-APP : calendrier local des défis, renouvellements et périodes archivées vérifiés.");
console.log("OMNI-APP : niveaux de profil, XP décorative, badges cumulatifs et progression locale vérifiés.");


// HISTORIQUE D'ACTIVITÉ — journal privé local, sans changement de progression ni d'économie.
assert.ok(html.includes('href="./assets/css/omni-activity-feed.css"') && html.includes('<script src="./assets/js/omni-activity-feed.js"></script>'), "Le journal privé doit être chargé sur toutes les pages depuis le modèle partagé.");
assert.ok(activityFeedJs.includes('const STORAGE_KEY = "omni_activity_feed_v1"') && activityFeedJs.includes('window.localStorage'), "Le journal doit utiliser un stockage local privé dédié.");
assert.ok(!activityFeedJs.includes("OMNI_SUPABASE_CLIENT") && !activityFeedJs.includes("fetch("), "Le journal privé ne doit transmettre aucune activité au cloud.");
assert.ok(activityFeedJs.includes('wrapTracked("ouvrirMiniJeu"') && activityFeedJs.includes('wrapTracked("acheterCosmetique"') && activityFeedJs.includes('wrapTracked("reclamerContratQuotidien"') && activityFeedJs.includes('wrapTracked("revelerCarte"') && activityFeedJs.includes('wrapTracked("sauvegarderProfil"'), "Les événements suivis doivent provenir des fonctions existantes.");
assert.ok(activityFeedJs.includes("window.confirm") && activityFeedJs.includes("Ta progression, tes achats et tes sauvegardes ne seront pas supprimés."), "L'effacement doit être explicite et limité au journal.");
assert.ok(activityFeedCss.includes(".omni-activity-panel") && activityFeedCss.includes("@media (max-width: 480px)"), "Le journal doit conserver une mise en page adaptée au mobile.");
const activitySandbox = {
  window: {
    localStorage: { getItem() { return null; }, setItem() {} },
    addEventListener() {}
  },
  document: { readyState: "loading", addEventListener() {} },
  Date
};
runInNewContext(activityFeedJs, activitySandbox);
const activityApi = activitySandbox.window.OMNI_ACTIVITY_API;
assert.ok(activityApi && activityApi.version === 1, "Le journal doit exposer son API de test.");
const activitySample = {
  id: "activity-1", type: "game", title: "Mini-jeu lancé",
  description: "Snake Cyber", at: "2026-12-13T12:00:00.000Z"
};
assert.deepEqual(JSON.parse(JSON.stringify(activityApi.normalizeEntries([activitySample]))), [activitySample]);
assert.deepEqual(JSON.parse(JSON.stringify(activityApi.normalizeEntries([
  activitySample, { ...activitySample, title: "Doublon" },
  { ...activitySample, id: "bad", type: "social" },
  { ...activitySample, id: "bad-title", title: " " },
  { ...activitySample, id: "bad-date", at: "date invalide" }
]).map(entry => entry.id))), ["activity-1"], "Les entrées invalides et doublons doivent être écartés.");
const activityMany = Array.from({length: 40}, (_, index) => ({
  ...activitySample, id: "activity-" + index, at: new Date(1760000000000 + index).toISOString()
}));
assert.equal(activityApi.normalizeEntries(activityMany).length, 30, "Le journal doit conserver au maximum trente entrées.");
assert.ok(activityApi.normalizeEntries(activityMany).every(entry => !("email" in entry) && !("userId" in entry) && !("points" in entry)), "Le journal ne doit pas collecter d'identifiant ou de solde personnel.");
console.log("OMNI-APP : journal privé local des activités, validation des entrées, limite et absence de transmission vérifiés.");


// HISTORIQUE DES RÉCOMPENSES — gains confirmés, trophées et badges en lecture seule.
assert.ok(html.includes('href="./assets/css/omni-rewards-history.css"') && html.includes('<script src="./assets/js/omni-rewards-history.js"></script>'), "L’historique combiné doit être chargé.");
for (const id of ["omni-rewards-history","omni-rewards-filter","omni-rewards-list","omni-rewards-count","omni-rewards-summary","omni-rewards-total-points"]) {
  assert.ok(html.includes('id="' + id + '"'), "Contrôle de récompenses absent : " + id);
}
assert.ok(!rewardsHistoryJs.includes("sauvegarderDonnees(") && !rewardsHistoryJs.includes("acheterCosmetique") && !rewardsHistoryJs.includes("state.omniPoints"), "L’historique combiné doit rester en lecture seule.");
assert.ok(rewardsHistoryCss.includes(".omni-reward-entry") && rewardsHistoryCss.includes("body.omni-light-mode"), "L’historique doit être stylé et compatible avec le thème clair.");
assert.ok(rewardsHistoryJs.includes('item.type!=="gain"') && rewardsHistoryJs.includes('omni_points_ledger_v1'), "Seuls les gains réels de Points OMNI peuvent apparaître dans l’archive.");
const rewardsSandbox = {window:{},document:{readyState:"loading",addEventListener(){}},Date};
runInNewContext(rewardsHistoryJs,rewardsSandbox);
const rewardsApi = rewardsSandbox.window.OMNI_REWARDS_HISTORY_API;
assert.ok(rewardsApi && rewardsApi.version===1 && rewardsApi.maxRewards===216);
const rewardLedgerApi = {
  normalizeLedger(raw) { return typeof raw==="string" ? JSON.parse(raw) : raw; },
  normalizeTransaction(entry) {
    return entry && typeof entry.id==="string" && ["gain","spend"].includes(entry.type) &&
      Number.isFinite(Number(entry.amount)) && Number(entry.amount)>0 ? entry : null;
  }
};
const rewardAchievementApi = {
  definitions:[{id:"first-game",title:"Premier jeu",category:"Arcade",description:"Lance un jeu."}],
  normalizeUnlockedRecords() { return [{id:"first-game",unlockedAt:"2026-12-13T10:00:00.000Z"}]; }
};
const rewardPeriodicApi = {
  normalizeBadgeHistory(raw) { return Array.isArray(raw) ? raw : []; }
};
const rewards = rewardsApi.buildRewardEntries({
  pointsRaw:{entries:[
    {id:"gain-1",type:"gain",amount:25,createdAt:1765620000000,reason:"Contrat validé"},
    {id:"spend-1",type:"spend",amount:8,createdAt:1765620001000,reason:"Achat cosmétique"},
    {id:"invalid-gain",type:"gain",amount:-2,createdAt:1765620002000,reason:"Invalide"}
  ]},
  trophiesRaw:[],
  periodicRaw:{badgeHistory:[{id:"week-20261207-arcade",kind:"week",periodId:"2026-12-07",goalId:"arcade",badge:"Explorateur Arcade",unlockedAt:"2026-12-13T09:00:00.000Z"}]},
  ledgerApi:rewardLedgerApi,achievementApi:rewardAchievementApi,periodicApi:rewardPeriodicApi
});
assert.deepEqual(JSON.parse(JSON.stringify(rewards.map(item=>item.type))),["trophy","badge","points"],"Les récompenses doivent être triées et catégorisées.");
assert.equal(rewards.find(item=>item.type==="points").amount,25);
assert.equal(rewards.some(item=>item.id==="points-spend-1"),false,"Les dépenses ne sont jamais présentées comme des récompenses.");
assert.equal(rewardsApi.summarizeRewardEntries(rewards).pointsAmount,25);
assert.equal(rewardsApi.summarizeRewardEntries(rewards).total,3);
assert.equal(rewardsApi.formatRewardDate(0),"Date non enregistrée");
const legacyBadgeStore = periodicLevelApi.normalizeStore({
  currentWeek:{id:"2026-12-07",games:[],pages:[],pizzaClicks:0,contracts:0,unlocked:["arcade"]},
  currentMonth:{id:"2026-12",games:[],pages:[],pizzaClicks:0,contracts:0,unlocked:["explore"]},
  weeklyHistory:[],monthlyHistory:[]
},new Date(2026,11,13,12));
assert.equal(legacyBadgeStore.badgeHistory.length,2,"Les anciens badges présents dans les périodes conservées doivent être migrés.");
const datedBadge = periodicLevelApi.normalizeBadgeHistory([
  {kind:"week",periodId:"2026-12-07",goalId:"arcade",unlockedAt:null},
  {kind:"week",periodId:"2026-12-07",goalId:"arcade",unlockedAt:"2026-12-13T10:30:00.000Z"}
]);
assert.equal(datedBadge.length,1);
assert.equal(datedBadge[0].unlockedAt,"2026-12-13T10:30:00.000Z","La migration ne doit pas écraser la date fiable d’un badge.");
assert.equal(periodicLevelApi.normalizeBadgeHistory([{kind:"week",periodId:"bad",goalId:"arcade"}]).length,0,"Les périodes invalides doivent être rejetées.");
console.log("OMNI-APP : archive locale combinée des gains, trophées et badges vérifiée en lecture seule.");


// OBJECTIFS PERSONNELS — objectifs privés, locaux et sans lien avec l'économie OMNI.
const personalGoalsJs = readFileSync("assets/js/omni-personal-goals.js", "utf8");
const personalGoalsCss = readFileSync("assets/css/omni-personal-goals.css", "utf8");
assert.ok(html.includes('href="./assets/css/omni-personal-goals.css"') && html.includes('<script src="./assets/js/omni-personal-goals.js"></script>'), "Le module d'objectifs personnels doit être chargé sur les pages autonomes.");
for (const id of ["omni-personal-goals","omni-personal-goal-form","omni-personal-goal-title","omni-personal-goal-description","omni-personal-goal-date","omni-personal-goals-filter","omni-personal-goals-list","omni-personal-goals-count","omni-personal-goals-status"]) {
  assert.ok(html.includes('id="' + id + '"'), "Contrôle d'objectif personnel absent : " + id);
}
assert.ok(!personalGoalsJs.includes("OMNI_SUPABASE_CLIENT") && !personalGoalsJs.includes("fetch(") && !personalGoalsJs.includes("omniPoints"), "Les objectifs personnels ne doivent appeler aucun service ni modifier les Points OMNI.");
assert.ok(personalGoalsCss.includes(".omni-personal-goals-list") && personalGoalsCss.includes("@media(max-width:600px)") && personalGoalsCss.includes("omni-high-contrast"), "Les objectifs personnels doivent rester lisibles sur mobile et en contraste renforcé.");
const personalGoalsSandbox = {window:{},document:{readyState:"loading",addEventListener(){}},Date,Math};
runInNewContext(personalGoalsJs, personalGoalsSandbox);
const personalGoalsApi = personalGoalsSandbox.window.OMNI_PERSONAL_GOALS_API;
assert.ok(personalGoalsApi && personalGoalsApi.version === 1 && personalGoalsApi.maxGoals === 12, "L'API locale des objectifs doit être exposée et limitée.");
assert.equal(personalGoalsApi.isValidDateOnly("2026-12-13"), true);
assert.equal(personalGoalsApi.isValidDateOnly("2026-02-30"), false);
assert.equal(personalGoalsApi.isValidDateOnly("13/12/2026"), false);
const personalGoal = personalGoalsApi.createGoal({
  title:"  Terminer le nouveau jeu  ",description:"  Tester le niveau final  ",dueDate:"2026-12-20"
},new Date("2026-12-13T10:00:00.000Z"));
assert.equal(personalGoal.title,"Terminer le nouveau jeu");
assert.equal(personalGoal.description,"Tester le niveau final");
assert.equal(personalGoal.dueDate,"2026-12-20");
assert.equal(personalGoal.completed,false);
assert.equal(personalGoalsApi.createGoal({title:"   "}),null);
assert.equal(personalGoalsApi.createGoal({title:"Objectif",dueDate:"2026-02-30"}),null);
const normalizedPersonalGoals = personalGoalsApi.normalizeGoals([
  personalGoal,
  {...personalGoal,title:"Doublon"},
  {...personalGoal,id:"bad-date",dueDate:"2026-02-30"},
  {...personalGoal,id:"bad-title",title:" "},
  {...personalGoal,id:"unsafe id",title:"Non valide"},
  {...personalGoal,id:"goal-2",title:"Deuxième objectif",dueDate:""},
  ...Array.from({length:20},(_,index)=>({...personalGoal,id:"goal-extra-"+index,title:"Objectif supplémentaire"}))
]);
assert.equal(normalizedPersonalGoals.length,12,"Les objectifs en double ou invalides doivent être rejetés et la limite respectée.");
assert.equal(normalizedPersonalGoals.find(goal=>goal.id==="bad-date").dueDate,"","Une échéance invalide doit être ignorée sans perdre l’objectif.");
assert.equal(normalizedPersonalGoals.some(goal=>goal.id==="bad-title"),false);
assert.equal(normalizedPersonalGoals.some(goal=>goal.id==="unsafe id"),false);
const completedPersonalGoals = personalGoalsApi.setGoalCompleted([personalGoal],personalGoal.id,true,new Date("2026-12-14T08:00:00.000Z"));
assert.equal(completedPersonalGoals[0].completed,true);
assert.equal(completedPersonalGoals[0].completedAt,"2026-12-14T08:00:00.000Z");
const reopenedPersonalGoals = personalGoalsApi.setGoalCompleted(completedPersonalGoals,personalGoal.id,false,new Date("2026-12-15T08:00:00.000Z"));
assert.equal(reopenedPersonalGoals[0].completed,false);
assert.equal(reopenedPersonalGoals[0].completedAt,null);
assert.equal(personalGoalsApi.removeGoal([personalGoal],personalGoal.id).length,0);
console.log("OMNI-APP : objectifs personnels privés, validation, limite, dates et états terminés vérifiés.");


// ULTRA PREMIUM DESIGN — stylesheet shared by every standalone page.
const premiumDesignCss = readFileSync("assets/css/omni-premium-design.css", "utf8");
const premiumDesignShell = readFileSync("templates/site-shell.html", "utf8");
assert.ok(premiumDesignShell.includes('href="./assets/css/omni-premium-design.css"'), "Le système visuel premium doit être chargé par le modèle partagé.");
assert.ok(premiumDesignShell.indexOf("omni-visual-modes.css") < premiumDesignShell.indexOf("omni-premium-design.css"), "Le système visuel premium doit venir après les styles de modes.");
for (const selector of [
  "--omni-premium-bg", "--omni-premium-surface-strong", "#page-home .omni-hero",
  "#page-home .omni-featured-grid", ".bottom-nav", ".omni-accessibility-panel",
  "body.omni-light-mode", "@media (max-width: 600px)",
  "@media (prefers-reduced-motion: reduce)", "body.omni-high-contrast"
]) {
  assert.ok(premiumDesignCss.includes(selector), "Le système visuel premium doit couvrir : " + selector);
}
console.log("OMNI-APP : direction artistique premium, accueil, navigation, mode clair, mobile et accessibilité vérifiés.");
