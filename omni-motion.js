(() => {
  "use strict";
  const STYLES = Object.freeze(["soft","dynamic","cinematic"]);
  const EFFECTS = Object.freeze(["page","reveal","hover","tap","pop","pulse","glow","shake","float","shimmer","reward","sparkle","confetti","unlock"]);
  const PARTICLES = Object.freeze(["✦","✧","✺","◆","•","✷","✹","❖"]);
  const DURATION = Object.freeze({
    soft: Object.freeze({ page: 420, tap: 220, reward: 780 }),
    dynamic: Object.freeze({ page: 560, tap: 260, reward: 1050 }),
    cinematic: Object.freeze({ page: 760, tap: 330, reward: 1450 })
  });
  let intersectionObserver = null;
  let mutationObserver = null;
  let installed = false;

  function normalizeStyle(value) {
    return STYLES.includes(value) ? value : "dynamic";
  }
  function normalizeEffect(value) {
    return EFFECTS.includes(value) ? value : "pop";
  }
  function isMotionReduced(manualPreference, systemPreference) {
    return manualPreference === true || systemPreference === true;
  }
  function isReduced() {
    const manual = Boolean(document.body && document.body.classList && document.body.classList.contains("omni-reduce-motion"));
    let system = false;
    try {
      system = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (error) {
      system = false;
    }
    return isMotionReduced(manual, system);
  }
  function getStyle() {
    const root = document.documentElement;
    return normalizeStyle(root && root.dataset ? root.dataset.omniMotionStyle : "dynamic");
  }
  function clearEffect(node, className, duration) {
    const cleanup = () => node.classList.remove(className);
    node.addEventListener("animationend", cleanup, { once: true });
    window.setTimeout(cleanup, duration + 100);
  }
  function effectDuration(effect, style) {
    const chosen = normalizeStyle(style);
    if (effect === "page") return DURATION[chosen].page;
    if (["reward","sparkle","confetti","unlock"].includes(effect)) return DURATION[chosen].reward;
    const durations = {
      tap: 220,
      hover: 440,
      pop: 540,
      pulse: 760,
      glow: 760,
      shake: 440,
      float: 3800,
      shimmer: 1250,
      reveal: 620
    };
    return durations[effect] || DURATION[chosen].tap;
  }
  function animate(type, target) {
    const effect = normalizeEffect(type);
    const node = target && target.classList ? target : document.body;
    if (!node || isReduced()) return false;
    const className = "omni-motion-" + effect;
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
    const style = getStyle();
    const duration = effectDuration(effect, style);
    clearEffect(node, className, duration);
    return true;
  }
  function emitParticles(target, kind = "sparkle") {
    const host = target && target.appendChild ? target : document.body;
    if (!host || isReduced()) return 0;
    const style = getStyle();
    const count = style === "cinematic" ? 16 : style === "soft" ? 7 : 11;
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < count; index++) {
      const particle = document.createElement("span");
      particle.className = "omni-motion-particle omni-motion-particle-" + kind;
      particle.setAttribute("aria-hidden", "true");
      particle.textContent = PARTICLES[index % PARTICLES.length];
      const angle = (Math.PI * 2 * index) / count;
      const distance = style === "cinematic" ? 78 : style === "soft" ? 42 : 60;
      particle.style.setProperty("--omni-particle-x", Math.round(Math.cos(angle) * distance) + "px");
      particle.style.setProperty("--omni-particle-y", Math.round(Math.sin(angle) * distance) + "px");
      particle.style.setProperty("--omni-particle-delay", (index * 18) + "ms");
      fragment.appendChild(particle);
      window.setTimeout(() => particle.remove(), DURATION[style].reward + 200);
    }
    host.classList.add("omni-motion-particle-host");
    host.appendChild(fragment);
    return count;
  }
  function play(type, target) {
    const effect = normalizeEffect(type);
    const host = target && target.classList ? target : document.body;
    const didAnimate = animate(effect, host);
    if (didAnimate && ["reward","sparkle","confetti","unlock"].includes(effect)) {
      emitParticles(host, effect === "confetti" ? "confetti" : "sparkle");
    }
    return didAnimate;
  }
  function revealElement(node) {
    if (!node || !node.classList || node.dataset.omniMotionDecorated === "true") return;
    node.dataset.omniMotionDecorated = "true";
    node.classList.add("omni-motion-reveal");
    if (intersectionObserver) intersectionObserver.observe(node);
    else node.classList.add("is-in-view");
  }
  function decorate(root) {
    if (!root || !root.querySelectorAll) return;
    const selector = ".omni-feature-card,.omni-home-dashboard-card,.omni-game-card,.omni-shop-cosmetic,.omni-outfit-card,.omni-purchase-history-entry,.omni-points-ledger-stat,.omni-points-transaction,.omni-logic-cell,.omni-universe-zone,.omni-codex-card,.omni-achievement-card,.omni-arcade-stat-card,.omni-arcade-stat-summary-card";
    if (root.matches && root.matches(selector)) revealElement(root);
    root.querySelectorAll(selector).forEach(revealElement);
  }
  function animateActivePage(page) {
    if (!page || isReduced()) return;
    page.classList.remove("omni-motion-page-enter");
    void page.offsetWidth;
    page.classList.add("omni-motion-page-enter");
    clearEffect(page, "omni-motion-page-enter", DURATION[getStyle()].page);
    decorate(page);
  }
  function watchDynamicContent() {
    if (typeof window.MutationObserver !== "function" || !document.body) return;
    mutationObserver = new window.MutationObserver(records => {
      records.forEach(record => {
        if (record.type === "childList") {
          record.addedNodes.forEach(node => {
            if (node && node.nodeType === 1) decorate(node);
          });
        } else if (record.type === "attributes" &&
          record.target.classList &&
          record.target.classList.contains("page") &&
          record.target.classList.contains("active") &&
          !String(record.oldValue || "").split(/\s+/).includes("active")) {
          animateActivePage(record.target);
        }
      });
      records.forEach(record => {
        if (record.type !== "attributes" || !record.target || !record.target.getAttribute) return;
        const isInvalid = record.attributeName === "aria-invalid" && record.target.getAttribute("aria-invalid") === "true";
        const isErrorTone = record.attributeName === "data-tone" && record.target.getAttribute("data-tone") === "error";
        if ((isInvalid || isErrorTone) && !record.target.dataset.omniMotionErrorSeen) {
          record.target.dataset.omniMotionErrorSeen = "true";
          play("shake", record.target);
        } else if (!isInvalid && !isErrorTone && record.target.dataset && record.target.dataset.omniMotionErrorSeen) {
          delete record.target.dataset.omniMotionErrorSeen;
        }
      });
      const wheel = document.getElementById("wheel-result");
      if (wheel && wheel.classList.contains("is-visible") && !wheel.dataset.omniMotionCelebrated) {
        wheel.dataset.omniMotionCelebrated = "true";
        play("confetti", wheel);
      } else if (wheel && !wheel.classList.contains("is-visible")) {
        delete wheel.dataset.omniMotionCelebrated;
      }
      const achievement = document.getElementById("omni-achievement-toast");
      if (achievement && !achievement.hidden && !achievement.dataset.omniMotionCelebrated) {
        achievement.dataset.omniMotionCelebrated = "true";
        play("reward", achievement);
      } else if (achievement && achievement.hidden) {
        delete achievement.dataset.omniMotionCelebrated;
      }
    });
    mutationObserver.observe(document.body, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ["class","data-tone","aria-invalid"], attributeOldValue: true
    });
  }
  function installObservers() {
    if (typeof window.IntersectionObserver === "function") {
      intersectionObserver = new window.IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in-view");
            intersectionObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
    }
    decorate(document);
    watchDynamicContent();
  }
  function installInteractionHooks() {
    document.addEventListener("click", event => {
      const button = event.target && event.target.closest
        ? event.target.closest("button,.btn,.music-btn,.menu-btn,.omni-home-dashboard-shortcut,.omni-home-dashboard-chip")
        : null;
      if (button && !button.disabled) play("tap", button);
    }, true);
    document.addEventListener("pointerover", event => {
      const card = event.target && event.target.closest
        ? event.target.closest(".omni-feature-card,.omni-home-dashboard-card,.omni-game-card,.omni-shop-cosmetic")
        : null;
      if (card && !card.contains(event.relatedTarget)) play("hover", card);
    }, { passive: true });

    document.addEventListener("focusin", event => {
      const control = event.target && event.target.closest
        ? event.target.closest("button,input,select,textarea,[role='button'],summary")
        : null;
      if (control && !control.disabled) play("glow", control);
    });
    document.addEventListener("omni:achievement-unlocked", () => {
      const toast = document.getElementById("omni-achievement-toast");
      play("reward", toast || document.getElementById("page-home"));
    });
    document.addEventListener("omni:points-transaction", event => {
      const detail = event && event.detail || {};
      const target = document.getElementById("omni-points-current-balance") ||
        document.getElementById("shop-points-value");
      play(detail.type === "spend" ? "pulse" : "reward", target);
    });
    document.addEventListener("omni:validation-error", event => {
      const detail = event && event.detail || {};
      const target = typeof detail.targetId === "string"
        ? document.getElementById(detail.targetId.slice(0, 80))
        : document.activeElement;
      play("shake", target || document.getElementById("app-save-status"));
    });

    const originalSave = window.sauvegarderDonnees;
    if (typeof originalSave === "function" && !originalSave.__omniMotionWrapped) {
      const wrappedSave = function () {
        const before = Number(window.OMNI_STATE && window.OMNI_STATE.omniPoints) || 0;
        const result = originalSave.apply(this, arguments);
        const after = Number(window.OMNI_STATE && window.OMNI_STATE.omniPoints) || 0;
        if (result === true && after !== before) {
          const balanceNodes = [
            document.getElementById("shop-points-value"),
            document.getElementById("wheel-omni-balance"),
            document.getElementById("omni-points-current-balance")
          ].filter(Boolean);
          balanceNodes.forEach(node => play(after > before ? "glow" : "pulse", node));
          if (after > before) play("reward", document.getElementById("omni-points-current-balance") || document.getElementById("shop-feedback"));
        }
        return result;
      };
      wrappedSave.__omniMotionWrapped = true;
      window.sauvegarderDonnees = wrappedSave;
    }

    const originalPurchase = window.acheterCosmetique;
    if (typeof originalPurchase === "function" && !originalPurchase.__omniMotionWrapped) {
      const wrappedPurchase = function (category, id) {
        const state = window.OMNI_STATE || {};
        const keys = {
          skins: "unlockedSkins", effects: "unlockedEffects",
          themes: "unlockedThemes", avatars: "unlockedAvatars",
          gallery: "unlockedProfileSlots"
        };
        const key = keys[category];
        const before = key && Array.isArray(state[key]) ? state[key].includes(id) : true;
        const result = originalPurchase.apply(this, arguments);
        const afterState = window.OMNI_STATE || {};
        const after = key && Array.isArray(afterState[key]) ? afterState[key].includes(id) : before;
        if (result === true && !before && after) {
          const cards = [...document.querySelectorAll("#page-shop .omni-shop-cosmetic")];
          const card = cards.find(node =>
            node.dataset.omniShopCategory === category &&
            node.dataset.omniShopItemId === id
          );
          play("unlock", card || document.getElementById("shop-feedback"));
        }
        return result;
      };
      wrappedPurchase.__omniMotionWrapped = true;
      window.acheterCosmetique = wrappedPurchase;
    }
  }
  function initialize() {
    if (installed) return;
    installed = true;
    if (document.body) document.body.classList.add("omni-motion-ready");
    installObservers();
    installInteractionHooks();
    const active = document.querySelector(".page.active");
    if (active) animateActivePage(active);
  }

  window.OMNI_MOTION_API = Object.freeze({
    version: 1,
    styles: STYLES,
    effects: EFFECTS,
    normalizeStyle,
    normalizeEffect,
    effectDuration,
    isMotionReduced,
    play,
    emitParticles,
    decorate,
    getStyle
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();
