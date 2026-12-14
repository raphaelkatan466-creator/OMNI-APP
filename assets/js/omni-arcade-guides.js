(() => {
  "use strict";

  const GUIDES = Object.freeze({
    simon: {
      title: "Simon Says",
      goal: "Observe les cases qui s’allument puis reproduis exactement la séquence. Elle s’allonge au fil des manches.",
      controls: "Active les cases en les sélectionnant, dans le même ordre que la séquence affichée.",
      tip: "Répète mentalement la séquence par petits groupes pour mieux la mémoriser."
    },
    snake: {
      title: "Snake Cyber",
      goal: "Récupère les bonus pour faire grandir le serpent et éviter les collisions.",
      controls: "Utilise les flèches du clavier ou les commandes directionnelles affichées sous le terrain.",
      tip: "Anticipe les virages et garde un peu d’espace devant toi."
    },
    memory: {
      title: "Memory Matrix",
      goal: "Retrouve toutes les paires de cartes identiques en mémorisant leur emplacement.",
      controls: "Sélectionne deux cartes pour les retourner et comparer leurs symboles.",
      tip: "Essaie de retenir la position des cartes déjà révélées."
    },
    "memory-pro": {
      title: "Memory Galaxy",
      goal: "Retrouve toutes les paires de symboles cosmiques sur un plateau 4×4 ou 6×6.",
      controls: "Retourne deux cartes à la fois. Les paires restent visibles ; les deux cartes différentes se referment après un court instant.",
      tip: "Observe les cartes déjà révélées et commence par mémoriser les symboles proches des bords."
    },
    reflex: {
      title: "Réflexe Néon",
      goal: "Réagis au signal du jeu et essaie d’améliorer ton meilleur temps.",
      controls: "Attends le signal avant d’activer la commande de réaction. Un départ trop tôt ne compte pas comme un bon réflexe.",
      tip: "Reste détendu et concentre-toi sur le changement visuel."
    },
    pong: {
      title: "Pong Neon",
      goal: "Renvoie la balle et essaie de marquer contre l’adversaire contrôlé par le jeu.",
      controls: "Utilise les commandes de déplacement indiquées près du terrain et garde un œil sur la trajectoire de la balle.",
      tip: "Observe l’angle de la balle plutôt que de suivre uniquement sa position actuelle."
    },
    "2048": {
      title: "2048 Cyber",
      goal: "Fusionne les tuiles de même valeur pour créer des nombres de plus en plus grands et viser 2048.",
      controls: "Déplace les tuiles avec les flèches du clavier dans les quatre directions.",
      tip: "Garde tes plus grandes tuiles regroupées vers un même coin."
    },
    morpion: {
      title: "Morpion Cyber",
      goal: "Aligne trois symboles sur une ligne, une colonne ou une diagonale avant l’adversaire.",
      controls: "Choisis une case libre de la grille pour y placer ton symbole.",
      tip: "Surveille les menaces immédiates et cherche à créer deux possibilités de victoire."
    },
    space: {
      title: "Space Dodger",
      goal: "Évite les obstacles qui arrivent et reste en jeu le plus longtemps possible.",
      controls: "Utilise les commandes de déplacement affichées autour du jeu.",
      tip: "Regarde un peu devant ton vaisseau pour préparer ton prochain mouvement."
    },
    quiz: {
      title: "Quiz Cyber",
      goal: "Réponds aux questions et essaie d’obtenir le meilleur score possible.",
      controls: "Lis la question puis sélectionne la réponse qui te semble correcte.",
      tip: "Prends le temps de lire toutes les propositions avant de choisir."
    },
    word: {
      title: "Mot Mystère",
      goal: "Trouve le mot secret de cinq lettres en six essais maximum.",
      controls: "Saisis un mot valide avec le clavier puis valide ta proposition.",
      tip: "Utilise les indices de couleur pour repérer les lettres bien placées ou présentes ailleurs."
    },
    maze: {
      title: "Labyrinthe Cyber",
      goal: "Pars du départ et trouve la sortie du labyrinthe généré pour cette partie.",
      controls: "Utilise les flèches du clavier ou les boutons directionnels à l’écran.",
      tip: "Repère les embranchements et explore méthodiquement les couloirs."
    },
    math: {
      title: "Calcul Mental",
      goal: "Résous les dix opérations de la partie. Les questions deviennent progressivement plus difficiles.",
      controls: "Choisis l’une des quatre réponses proposées pour chaque opération.",
      tip: "Lis bien le signe de l’opération avant de calculer."
    },
    logic: {
      title: "Puzzle Logique",
      goal: "Éteins toutes les cases lumineuses de la grille.",
      controls: "Sélectionne une case : elle change d’état avec ses voisines orthogonales. Tu peux annuler ton dernier coup.",
      tip: "Regarde les rangées et colonnes encore allumées avant de choisir la prochaine case."
    },
    slide: {
      title: "Puzzle Glissant",
      goal: "Range les tuiles de 1 au dernier nombre en laissant la case vide en bas à droite.",
      controls: "Sélectionne une tuile voisine de la case vide ou utilise les flèches du clavier. La taille 3 × 3 est plus accessible que la grille 4 × 4.",
      tip: "Garde les tuiles proches de leur position finale et évite de défaire plusieurs fois le même déplacement."
    },
    minesweeper: {
      title: "Démineur Cyber",
      goal: "Explore toutes les cases sûres sans toucher les anomalies. Les chiffres indiquent combien d’anomalies se trouvent dans les cases voisines.",
      controls: "Sélectionne une case pour la révéler. Active le mode signaler pour poser ou retirer une balise ; le clic droit permet aussi de signaler. Utilise les flèches du clavier pour déplacer le focus.",
      tip: "Le premier clic est toujours sans danger. Quand une case affiche zéro, les zones sûres voisines se révèlent automatiquement."
    }
  });

  function createGuide(documentRef, guide) {
    const details = documentRef.createElement("details");
    details.className = "omni-arcade-guide";
    const summary = documentRef.createElement("summary");
    summary.textContent = "❔ Comment jouer ?";
    details.appendChild(summary);
    [
      ["OBJECTIF", guide.goal],
      ["COMMANDES", guide.controls],
      ["ASTUCE", guide.tip]
    ].forEach(([label, text]) => {
      const row = documentRef.createElement("p");
      const strong = documentRef.createElement("strong");
      strong.textContent = label + " — ";
      const copy = documentRef.createElement("span");
      copy.textContent = text;
      row.append(strong, copy);
      details.appendChild(row);
    });
    details.setAttribute("aria-label", "Aide pour " + guide.title);
    return details;
  }

  function initialize() {
    Object.keys(GUIDES).forEach(id => {
      const panel = document.getElementById("omni-game-" + id);
      if (!panel || panel.querySelector(".omni-arcade-guide")) return;
      const guide = createGuide(document, GUIDES[id]);
      const heading = panel.querySelector("h3");
      if (heading && heading.parentNode) heading.insertAdjacentElement("afterend", guide);
      else panel.insertBefore(guide, panel.firstChild);
    });
  }

  window.OMNI_ARCADE_GUIDES_API = Object.freeze({
    version: 1,
    guides: GUIDES
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();
