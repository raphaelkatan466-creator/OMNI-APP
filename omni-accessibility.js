(() => {
  "use strict";

  const STORAGE_KEY = "omni_accessibility_preferences_v1";
  const DEFAULTS = Object.freeze({
    textSize: "normal",
    highContrast: false,
    reduceMotion: false,
    hideAmbience: false,
    motionStyle: "dynamic"
  });
  const TEXT_SIZES = Object.freeze(["normal", "large", "xlarge"]);
  const MOTION_STYLES = Object.freeze(["soft", "dynamic", "cinematic"]);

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
      motionStyle: MOTION_STYLES.includes(source.motionStyle) ? source.motionStyle : DEFAULTS.motionStyle
    };
  }

  function applyPreferences(preferences) {
    const safe = normalizePreferences(preferences);
    const root = document.documentElement;
    const body = document.body;
    if (root) {
      root.dataset.omniTextSize = safe.textSize;
      root.dataset.omniMotionStyle = safe.motionStyle;
    }
    if (body && body.classList) {
      body.classList.toggle("omni-high-contrast", safe.highContrast);
      body.classList.toggle("omni-reduce-motion", safe.reduceMotion);
      body.classList.toggle("omni-hide-ambience", safe.hideAmbience);
    }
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
    const status = document.getElementById("omni-accessibility-status");
    if (!panel || !toggle || !size || !contrast || !motion || !ambience || !motionStyle) return;

    let preferences = readStoredPreferences();

    function updateControls() {
      size.value = preferences.textSize;
      contrast.checked = preferences.highContrast;
      motion.checked = preferences.reduceMotion;
      ambience.checked = preferences.hideAmbience;
      motionStyle.value = preferences.motionStyle;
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
        motionStyle: motionStyle.value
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
    [size, contrast, motion, ambience, motionStyle].forEach(control => {
      control.addEventListener("change", saveFromControls);
    });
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
    normalizePreferences,
    applyPreferences
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
