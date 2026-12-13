/* OMNI WORLD THEMES — liaison des aperçus de boutique et accessibilité */
(function () {
  "use strict";

  function synchroniserApercusThemes() {
    var active = document.body && document.body.dataset.omniTheme
      ? document.body.dataset.omniTheme
      : "midnight";

    document.documentElement.dataset.omniTheme = active;
    document.querySelectorAll(".omni-shop-theme-preview").forEach(function (preview) {
      var previewTheme = Array.from(preview.classList).find(function (name) {
        return name.indexOf("preview-") === 0;
      });
      var isActive = previewTheme === "preview-" + active;
      preview.setAttribute("aria-label", isActive ? "Aperçu du thème actuellement équipé" : "Aperçu du thème " + (previewTheme || "").replace("preview-", ""));
      preview.classList.toggle("is-active-theme", isActive);
    });
  }

  document.addEventListener("omni:themechange", synchroniserApercusThemes);
  window.addEventListener("load", synchroniserApercusThemes);
  document.addEventListener("click", function (event) {
    var tab = event.target && event.target.closest
      ? event.target.closest('[data-shop-category="themes"]')
      : null;
    if (tab) window.setTimeout(synchroniserApercusThemes, 0);
  });

  synchroniserApercusThemes();
})();
