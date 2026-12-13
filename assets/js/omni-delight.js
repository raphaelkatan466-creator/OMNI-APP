(() => {
  "use strict";
  const EMOJI_PATTERN = /(?:\p{Regional_Indicator}{2}|(?:[#*0-9]\uFE0F?\u20E3)|\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:[\u{1F3FB}-\u{1F3FF}])?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:[\u{1F3FB}-\u{1F3FF}])?)*)/gu;
  const SKIP_TEXT_SELECTOR = "script,style,textarea,input,select,option,pre,code,svg,.omni-emoji";
  const CARD_SELECTOR = [
    ".omni-feature-card",".omni-home-dashboard-card",".omni-game-card",".omni-shop-cosmetic",
    ".omni-outfit-card",".omni-purchase-history-entry",".omni-points-ledger-stat",".omni-points-transaction",
    ".omni-logic-cell",".omni-universe-zone",".omni-codex-card",".omni-achievement-card",
    ".omni-arcade-stat-card",".omni-arcade-stat-summary-card",".omni-periodic-goal",
    ".omni-periodic-history-card",".omni-notification-card",".omni-profile-level-panel",
    ".omni-arcade-guide",".omni-wheel-machine-card",".omni-wheel-rewards-card",".omni-wheel-premium-card",
    ".omni-subpage-banner",".omni-points-balance-card",".omni-social-card",".omni-community-topic-card",
    ".omni-feature-info",".omni-feature-art",".omni-stat-card",".omni-shop-panel",".omni-presence-panel",
    ".omni-community-access-card",".omni-local-notice",".omni-account-empty",".omni-game-stats",
    ".omni-game-status",".omni-periodic-section",".omni-booster-side-card",".omni-simon-score-card",
    ".omni-maze-stat",".omni-math-stat",".omni-logic-stat",".omni-memory-galaxy-stat",
    ".omni-memory-galaxy-board-frame",".omni-dilemme-choice",".omni-profile-gallery-card"
  ].join(",");
  const ICON_RULES = [
    { words: ["avatar","profil","robot"], icon: "🤖" },
    { words: ["pizza"], icon: "🍕" },
    { words: ["jeu","arcade"], icon: "🎮" },
    { words: ["carte","collection"], icon: "🎴" },
    { words: ["galax","univers","espace"], icon: "🌌" },
    { words: ["photo","souvenir","image"], icon: "🖼️" },
    { words: ["logo","illustration"], icon: "✨" }
  ];
  let observer = null;
  let initialized = false;

  function motionReduced() {
    const manual = Boolean(document.body && document.body.classList.contains("omni-reduce-motion"));
    let system = false;
    try {
      system = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (error) {
      system = false;
    }
    return manual || system;
  }

  function fallbackEmoji(alt) {
    const text = String(alt || "").toLowerCase();
    for (const rule of ICON_RULES) {
      if (rule.words.some(word => text.includes(word))) return rule.icon;
    }
    return "✨";
  }

  function showImageFallback(image) {
    if (!image || image.dataset.omniFallbackApplied === "true") return false;
    image.dataset.omniFallbackApplied = "true";
    image.classList.add("omni-media-failed");
    image.hidden = true;
    const host = image.parentElement;
    if (!host) return false;
    host.classList.add("omni-media-host");
    const fallback = document.createElement("span");
    fallback.className = "omni-media-fallback";
    fallback.setAttribute("role", "img");
    fallback.setAttribute("aria-label", image.alt || "Illustration indisponible");
    const emoji = document.createElement("span");
    emoji.className = "omni-emoji";
    emoji.textContent = fallbackEmoji(image.alt);
    fallback.appendChild(emoji);
    image.insertAdjacentElement("afterend", fallback);
    return true;
  }

  function bindImage(image) {
    if (!image || image.tagName !== "IMG" || image.dataset.omniImageBound === "true") return;
    image.dataset.omniImageBound = "true";
    image.addEventListener("load", () => {
      image.classList.add("omni-media-loaded");
      if (image.nextElementSibling && image.nextElementSibling.classList.contains("omni-media-fallback")) {
        image.nextElementSibling.remove();
      }
      image.hidden = false;
      image.classList.remove("omni-media-failed");
    }, { once: true });
    if (image.complete && image.getAttribute("src") && image.naturalWidth === 0) showImageFallback(image);
  }

  function wrapEmojiTextNode(node) {
    if (!node || node.nodeType !== 3 || !node.nodeValue || !node.parentElement) return 0;
    const parent = node.parentElement;
    if (parent.namespaceURI !== "http://www.w3.org/1999/xhtml" || parent.closest(SKIP_TEXT_SELECTOR)) return 0;
    const source = node.nodeValue;
    const matches = [...source.matchAll(new RegExp(EMOJI_PATTERN.source, "gu"))];
    if (!matches.length) return 0;
    const fragment = document.createDocumentFragment();
    let cursor = 0;
    for (const match of matches) {
      if (match.index > cursor) fragment.appendChild(document.createTextNode(source.slice(cursor, match.index)));
      const emoji = document.createElement("span");
      emoji.className = "omni-emoji";
      emoji.textContent = match[0];
      fragment.appendChild(emoji);
      cursor = match.index + match[0].length;
    }
    if (cursor < source.length) fragment.appendChild(document.createTextNode(source.slice(cursor)));
    node.replaceWith(fragment);
    return matches.length;
  }

  function enhanceEmoji(root) {
    if (!root || !document.createTreeWalker) return 0;
    if (root.nodeType === 3) return wrapEmojiTextNode(root);
    const walker = document.createTreeWalker(root, window.NodeFilter ? window.NodeFilter.SHOW_TEXT : 4);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let count = 0;
    nodes.forEach(node => { count += wrapEmojiTextNode(node); });
    return count;
  }

  function decorateCards(root) {
    if (!root) return 0;
    let items = [];
    if (root.nodeType === 1 && root.matches && root.matches(CARD_SELECTOR)) items.push(root);
    if (root.querySelectorAll) items = items.concat([...root.querySelectorAll(CARD_SELECTOR)]);
    let count = 0;
    items.forEach(item => {
      if (!item.classList.contains("omni-delight-card")) {
        item.classList.add("omni-delight-card");
        count += 1;
      }
    });
    return count;
  }

  function handleAddedNode(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      wrapEmojiTextNode(node);
      return;
    }
    if (node.nodeType !== 1) return;
    decorateCards(node);
    if (node.tagName === "IMG") bindImage(node);
    if (node.querySelectorAll) node.querySelectorAll("img").forEach(bindImage);
    enhanceEmoji(node);
  }

  function installPointerLighting() {
    let canTilt = false;
    try {
      canTilt = Boolean(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
    } catch (error) {
      canTilt = false;
    }
    if (!canTilt) return;
    document.addEventListener("pointermove", event => {
      if (event.pointerType === "touch" || motionReduced()) return;
      const card = event.target && event.target.closest ? event.target.closest(".omni-delight-card") : null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
      const rotateY = ((x - 50) / 50) * 2.8;
      const rotateX = ((50 - y) / 50) * 2.4;
      card.style.setProperty("--omni-light-x", x.toFixed(1) + "%");
      card.style.setProperty("--omni-light-y", y.toFixed(1) + "%");
      card.style.setProperty("--omni-tilt-x", rotateX.toFixed(2) + "deg");
      card.style.setProperty("--omni-tilt-y", rotateY.toFixed(2) + "deg");
    }, { passive: true });
    document.addEventListener("pointerout", event => {
      const card = event.target && event.target.closest ? event.target.closest(".omni-delight-card") : null;
      if (!card || (event.relatedTarget && card.contains(event.relatedTarget))) return;
      card.style.setProperty("--omni-tilt-x", "0deg");
      card.style.setProperty("--omni-tilt-y", "0deg");
    }, { passive: true });
  }

  function initialize() {
    if (initialized || !document.body) return;
    initialized = true;
    document.body.classList.add("omni-delight-ready");
    decorateCards(document);
    document.querySelectorAll("img").forEach(bindImage);
    enhanceEmoji(document.body);
    document.addEventListener("error", event => {
      const target = event.target;
      if (target && target.tagName === "IMG") showImageFallback(target);
    }, true);
    if (typeof window.MutationObserver === "function") {
      observer = new window.MutationObserver(records => {
        records.forEach(record => {
          if (record.type === "characterData") wrapEmojiTextNode(record.target);
          else record.addedNodes.forEach(handleAddedNode);
        });
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
    installPointerLighting();
  }

  window.OMNI_DELIGHT_API = Object.freeze({
    version: 1,
    fallbackEmoji,
    showImageFallback,
    wrapEmojiTextNode,
    enhanceEmoji,
    decorateCards,
    motionReduced
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();