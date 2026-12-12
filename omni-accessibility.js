(() => {
  "use strict";

  const STORAGE_KEY = "omni_accessibility_preferences_v1";
  const DEFAULTS = Object.freeze({
    textSize: "normal",
    highContrast: false,
    reduceMotion: false,
    hideAmbience: false,
    motionStyle: "dynamic",
    appearance: "system",
    accentColor: "default"
  });
  const TEXT_SIZES = Object.freeze(["normal", "large", "xlarge"]);
  const MOTION_STYLES = Object.freeze(["soft", "dynamic", "cinematic"]);
  const APPEARANCES = Object.freeze(["system", "dark", "light"]);
  const ACCENT_COLORS = Object.freeze({
    default: null,
    cyan: Object.freeze({ primary:"#38bdf8", glow:"rgba(56,189,248,.28)", strong:"rgba(56,189,248,.48)" }),
    violet: Object.freeze({ primary:"#a78bfa", glow:"rgba(167,139,250,.28)", strong:"rgba(167,139,250,.48)" }),
    mint: Object.freeze({ primary:"#34d399", glow:"rgba(52,211,153,.26)", strong:"rgba(52,211,153,.46)" }),
    amber: Object.freeze({ primary:"#fbbf24", glow:"rgba(251,191,36,.26)", strong:"rgba(251,191,36,.46)" })
  });

  function normalizePreferences(candidate) {
    let source = candidate;
    if (typeof source === "string") {
      try { source = JSON.parse(source); } catch { source = {}; }
    }
    if (!source || typeof source !== "object" || Array.isArray(source)) source = {};
    return {
      textSize: TEXT_SIZES.includes(source.textSize) ? source.textSize : DEFAULTS.textSize,
      highContrast: source.highContrast === true,
      reduceMotion: source.reduceMotion === true,
      hideAmbience: source.hideAmbience === true,
      motionStyle: MOTION_STYLES.includes(source.motionStyle) ? source.motionStyle : DEFAULTS.motionStyle,
      appearance: APPEARANCES.includes(source.appearance) ? source.appearance : DEFAULTS.appearance,
      accentColor: Object.prototype.hasOwnProperty.call(ACCENT_COLORS, source.accentColor) ? source.accentColor : DEFAULTS.accentColor
    };
  }

  function systemPrefersLight() {
    try {
      return Boolean(window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches);
    } catch (error) {
      return false;
    }
  }

  function applyAccentColor(body, accentName) {
    if (!body || !body.style) return;
    const accent = ACCENT_COLORS[accentName] || null;
    const properties = ["--neon-blue","--world-accent","--world-glow","--world-glow-strong"];
    if (!accent) {
      properties.forEach(name => body.style.removeProperty && body.style.removeProperty(name));
      return;
    }
    body.style.setProperty("--neon-blue", accent.primary);
    body.style.setProperty("--world-accent", accent.primary);
    body.style.setProperty("--world-glow", accent.glow);
    body.style.setProperty("--world-glow-strong", accent.strong);
  }

  function applyPreferences(preferences) {
    const safe = normalizePreferences(preferences);
    const root = document.documentElement;
    const body = document.body;
    const lightMode = safe.appearance === "light" ||
      (safe.appearance === "system" && systemPrefersLight());
    if (root) {
      root.dataset.omniTextSize = safe.textSize;
      root.dataset.omniMotionStyle = safe.motionStyle;
      root.dataset.omniAppearance = safe.appearance;
      root.dataset.omniAccent = safe.accentColor;
    }
    if (body && body.classList) {
      body.classList.toggle("omni-high-contrast", safe.highContrast);
      body.classList.toggle("omni-reduce-motion", safe.reduceMotion);
      body.classList.toggle("omni-hide-ambience", safe.hideAmbience);
      body.classList.toggle("omni-light-mode", lightMode);
      applyAccentColor(body, safe.accentColor);
    }
    const themeColor = document.querySelector
      ? document.querySelector('meta[name="theme-color"]')
      : null;
    if (themeColor) themeColor.setAttribute("content", lightMode ? "#f4f7fb" : "#0b1020");
    return safe;
  }

  function readStoredPreferences() {
    try {
      return normalizePreferences(window.localStorage.getItem(STORAGE_KEY));
    } catch (error) {
      console.warn("OMNI Accessibilité : préférences locales indisponibles.", error);
      return normalizePreferences(DEFAULTS);
    }
  }

  function writeStoredPreferences(preferences) {
    const safe = normalizePreferences(preferences);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
      return true;
    } catch (error) {
      console.warn("OMNI Accessibilité : impossible d'enregistrer les préférences.", error);
      return false;
    }
  }

  function initialize() {
    const panel = document.getElementById("omni-accessibility-panel");
    const toggle = document.getElementById("omni-accessibility-toggle");
    const close = document.getElementById("omni-accessibility-close");
    const reset = document.getElementById("omni-accessibility-reset");
    const size = document.getElementById("omni-accessibility-text-size");
    const contrast = document.getElementById("omni-accessibility-contrast");
    const motion = document.getElementById("omni-accessibility-motion");
    const ambience = document.getElementById("omni-accessibility-ambience");
    const motionStyle = document.getElementById("omni-accessibility-motion-style");
    const appearance = document.getElementById("omni-accessibility-appearance");
    const accentColor = document.getElementById("omni-accessibility-accent");
    const status = document.getElementById("omni-accessibility-status");
    if (!panel || !toggle || !size || !contrast || !motion || !ambience || !motionStyle || !appearance || !accentColor) return;

    let preferences = readStoredPreferences();

    function updateControls() {
      size.value = preferences.textSize;
      contrast.checked = preferences.highContrast;
      motion.checked = preferences.reduceMotion;
      ambience.checked = preferences.hideAmbience;
      motionStyle.value = preferences.motionStyle;
      appearance.value = preferences.appearance;
      accentColor.value = preferences.accentColor;
    }

    function setPanelOpen(open) {
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      if (open) size.focus();
      else toggle.focus();
    }

    function saveFromControls() {
      preferences = normalizePreferences({
        textSize: size.value,
        highContrast: contrast.checked,
        reduceMotion: motion.checked,
        hideAmbience: ambience.checked,
        motionStyle: motionStyle.value,
        appearance: appearance.value,
        accentColor: accentColor.value
      });
      applyPreferences(preferences);
      const saved = writeStoredPreferences(preferences);
      if (status) {
        status.textContent = saved
          ? "Préférences appliquées et enregistrées sur cet appareil."
          : "Préférences appliquées pour cette session, mais le stockage local est indisponible.";
      }
    }

    updateControls();
    applyPreferences(preferences);
    toggle.addEventListener("click", () => setPanelOpen(panel.hidden));
    close && close.addEventListener("click", () => setPanelOpen(false));
    reset && reset.addEventListener("click", () => {
      preferences = normalizePreferences(DEFAULTS);
      updateControls();
      saveFromControls();
    });
    [size, contrast, motion, ambience, motionStyle, appearance, accentColor].forEach(control => {
      control.addEventListener("change", saveFromControls);
    });
    try {
      const media = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)");
      if (media) {
        const refreshSystemAppearance = () => {
          if (preferences.appearance === "system") applyPreferences(preferences);
        };
        if (typeof media.addEventListener === "function") media.addEventListener("change", refreshSystemAppearance);
        else if (typeof media.addListener === "function") media.addListener(refreshSystemAppearance);
      }
    } catch (error) {
      console.warn("OMNI Apparence : suivi du thème système indisponible.", error);
    }
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !panel.hidden) setPanelOpen(false);
    });
  }

  window.OMNI_ACCESSIBILITY_API = Object.freeze({
    version: 1,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
    textSizes: TEXT_SIZES,
    motionStyles: MOTION_STYLES,
    appearances: APPEARANCES,
    accentColors: Object.freeze(Object.keys(ACCENT_COLORS)),
    normalizePreferences,
    applyPreferences
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
