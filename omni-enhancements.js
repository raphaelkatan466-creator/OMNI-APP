/* OMNI-APP — interactions de finition et commandes accessibles */
(function () {
  "use strict";

  function resetDilemmeVisualState() {
    var options = document.getElementById("dilemme-options");
    var results = document.getElementById("dilemme-resultats");
    var card = document.querySelector("#page-dilemme .omni-dilemme-card");
    var questionPanel = document.querySelector("#page-dilemme .omni-dilemme-question-panel");
    if (options) {
      options.style.removeProperty("display");
      options.classList.remove("has-answer");
      options.dataset.answered = "false";
      options.querySelectorAll(".omni-dilemme-choice").forEach(function (button) {
        button.classList.remove("is-picked", "is-muted");
        button.setAttribute("aria-pressed", "false");
      });
    }
    if (results) {
      results.style.display = "none";
      results.removeAttribute("data-choice");
    }
    if (card) card.classList.remove("has-answer");
    if (questionPanel) questionPanel.classList.remove("has-answer");
  }

  var originalLoader = window.chargerDilemmeIA;
  if (typeof originalLoader === "function") {
    window.chargerDilemmeIA = function () {
      var result = originalLoader.apply(this, arguments);
      resetDilemmeVisualState();
      return result;
    };
  }

  function lancerParticules(button) {
    if (!button || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var symbols = ["✦", "✧", "✺", "·", "✦", "✧", "✷", "·"];
    symbols.forEach(function (symbol, index) {
      var particle = document.createElement("span");
      var angle = (Math.PI * 2 * index) / symbols.length;
      var distance = 42 + (index % 3) * 13;
      particle.className = "omni-dilemme-particle";
      particle.setAttribute("aria-hidden", "true");
      particle.textContent = symbol;
      particle.style.setProperty("--omni-dx", Math.round(Math.cos(angle) * distance) + "px");
      particle.style.setProperty("--omni-dy", Math.round(Math.sin(angle) * distance) + "px");
      button.appendChild(particle);
      window.setTimeout(function () { particle.remove(); }, 900);
    });
  }

  var originalVoter = window.voterDilemme;
  if (typeof originalVoter === "function") {
    window.voterDilemme = function (choice) {
      var options = document.getElementById("dilemme-options");
      var card = document.querySelector("#page-dilemme .omni-dilemme-card");
      var button = document.getElementById(choice === 1 ? "opt-1" : "opt-2");
      var other = document.getElementById(choice === 1 ? "opt-2" : "opt-1");
      if (!options || !button || options.dataset.answered === "true") return;
      options.dataset.answered = "true";

      var result = originalVoter.call(this, choice);

      options.style.removeProperty("display");
      options.classList.add("has-answer");
      button.classList.add("is-picked");
      button.classList.remove("is-muted");
      button.setAttribute("aria-pressed", "true");
      if (other) {
        other.classList.add("is-muted");
        other.setAttribute("aria-pressed", "false");
      }
      if (card) card.classList.add("has-answer");

      var results = document.getElementById("dilemme-resultats");
      if (results) {
        results.setAttribute("role", "status");
        results.setAttribute("aria-live", "polite");
        results.dataset.choice = choice === 1 ? "A" : "B";
        var kicker = results.querySelector(".omni-dilemme-result-kicker");
        if (kicker) kicker.textContent = "✦ TON CHOIX : OPTION " + (choice === 1 ? "A" : "B");
      }
      lancerParticules(button);
      return result;
    };
  }

  function synchroniserNavigation() {
    var activePage = document.querySelector("main.content .page.active");
    if (!activePage) return;
    var pageName = activePage.id.replace(/^page-/, "");
    document.body.dataset.omniPage = pageName;
    document.querySelectorAll(".bottom-nav [id^='btn-']").forEach(function (button) {
      if (button.id === "btn-" + pageName) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    var moreToggle = document.querySelector(".bottom-nav .more-toggle");
    var primaryTabs = ["home", "clicker", "arcade", "progression"];
    if (moreToggle) {
      var moreIsCurrent = primaryTabs.indexOf(pageName) === -1;
      moreToggle.classList.toggle("active", moreIsCurrent);
      if (moreIsCurrent) moreToggle.setAttribute("aria-current", "page");
      else moreToggle.removeAttribute("aria-current");
    }
  }

  var main = document.querySelector("main.content");
  if (main && "MutationObserver" in window) {
    var observer = new MutationObserver(synchroniserNavigation);
    observer.observe(main, { subtree: true, attributes: true, attributeFilter: ["class"] });
  }
  synchroniserNavigation();

  /* Le titre garde son secret cliquable, mais fonctionne aussi au clavier. */
  var mainTitle = document.getElementById("main-title");
  if (mainTitle) {
    mainTitle.setAttribute("tabindex", "0");
    mainTitle.setAttribute("aria-label", "Titre OMNI-APP interactif");
    mainTitle.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (typeof window.compterClicsTitre === "function") window.compterClicsTitre();
      }
    });
  }

  document.addEventListener("keydown", function (event) {
    var page = document.getElementById("page-dilemme");
    if (!page || !page.classList.contains("active")) return;
    var target = event.target;
    if (target && target.closest && target.closest("input, textarea, select, button, a, [contenteditable='true']")) return;

    var key = String(event.key || "").toLowerCase();
    var options = document.getElementById("dilemme-options");
    if (!options) return;
    if ((key === "a" || key === "1") && options.dataset.answered !== "true") {
      event.preventDefault();
      if (typeof window.voterDilemme === "function") window.voterDilemme(1);
    } else if ((key === "b" || key === "2") && options.dataset.answered !== "true") {
      event.preventDefault();
      if (typeof window.voterDilemme === "function") window.voterDilemme(2);
    } else if ((key === "enter" || key === " ") && options.dataset.answered === "true") {
      event.preventDefault();
      if (typeof window.prochainDilemmeIA === "function") window.prochainDilemmeIA();
    }
  });

  var hint = document.querySelector("#page-dilemme .omni-dilemme-pick-heading span:last-child");
  if (hint) hint.textContent = "CLAVIER : A / B OU 1 / 2";
  var resultNote = document.querySelector("#page-dilemme .omni-dilemme-vote-note");
  if (resultNote) resultNote.textContent = "Aucun mauvais choix : le plus intéressant, c’est ton avis. Prêt pour le prochain duel ?";

  function installerAnimationsGlobales() {
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    document.addEventListener("pointerdown", function (event) {
      if (reduced) return;
      var target = event.target && event.target.closest
        ? event.target.closest("button:not(:disabled), [role='button']:not([aria-disabled='true'])")
        : null;
      if (!target) return;
      target.classList.remove("omni-global-tap");
      void target.offsetWidth;
      target.classList.add("omni-global-tap");
    }, { passive: true });

    document.addEventListener("animationend", function (event) {
      if (event.animationName === "omniGlobalTapPulse" && event.target.classList) {
        event.target.classList.remove("omni-global-tap");
      }
    });

    if (reduced || !("IntersectionObserver" in window)) return;

    var selector = ".omni-feature-card, .omni-stat-card, .omni-game-card, .card, .omni-panel, .omni-daily-mission-card, .omni-community-topic-card, .cosmetic-card, .omni-profile-gallery-card";
    var observed = new WeakSet();
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.setAttribute("data-omni-revealed", "true");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });

    function observeNode(node) {
      if (!node || node.nodeType !== 1) return;
      var candidates = [];
      if (node.matches && node.matches(selector)) candidates.push(node);
      if (node.querySelectorAll) candidates.push.apply(candidates, node.querySelectorAll(selector));
      candidates.forEach(function (element) {
        if (observed.has(element)) return;
        observed.add(element);
        element.classList.add("omni-reveal-candidate");
        observer.observe(element);
      });
    }

    observeNode(document.body);
    var mutationObserver = new MutationObserver(function (records) {
      records.forEach(function (record) {
        record.addedNodes.forEach(observeNode);
      });
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });
  }

  installerAnimationsGlobales();

})();
