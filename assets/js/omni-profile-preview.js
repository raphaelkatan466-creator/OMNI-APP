(() => {
  "use strict";

  const STORAGE_PROFILE_THEME = "omni_profile_preview_theme_v1";
  const PROFILE_THEMES = Object.freeze(["cyber", "aurora", "sunset", "mono"]);
  const DEFAULT_PROFILE_THEME = "cyber";
  let selectedProfileTheme = DEFAULT_PROFILE_THEME;

  function normalizeProfileTheme(value) {
    return PROFILE_THEMES.includes(value) ? value : DEFAULT_PROFILE_THEME;
  }

  function readProfileTheme() {
    try {
      return normalizeProfileTheme(window.localStorage.getItem(STORAGE_PROFILE_THEME));
    } catch (error) {
      console.warn("OMNI Profil : préférence visuelle locale indisponible.", error);
      return DEFAULT_PROFILE_THEME;
    }
  }

  function saveProfileTheme(value) {
    try {
      window.localStorage.setItem(STORAGE_PROFILE_THEME, normalizeProfileTheme(value));
      return true;
    } catch (error) {
      console.warn("OMNI Profil : impossible d'enregistrer le thème local.", error);
      return false;
    }
  }

  function normalizeProfilePreview(profile) {
    const source = profile && typeof profile === "object" ? profile : {};
    const nickname = String(source.nickname || "Joueur OMNI")
      .replace(/[<>@/]/g, "")
      .replace(/https?:\/\/|www\./gi, "")
      .trim()
      .slice(0, 20) || "Joueur OMNI";
    const bio = String(source.bio || "").trim().slice(0, 120);
    const isPublic = source.isPublic === true;
    const avatar = String(source.avatar || "🤖").trim().slice(0, 16) || "🤖";

    return {
      nickname,
      bio,
      avatar,
      isPublic,
      visibleBio: isPublic ? bio : "",
      visibilityLabel: isPublic
        ? "Visible dans la communauté"
        : "Profil masqué dans la communauté"
    };
  }

  function renderProfilePreview() {
    const nicknameInput = document.getElementById("omni-profile-nickname");
    const bioInput = document.getElementById("omni-profile-bio");
    const publicInput = document.getElementById("omni-profile-public");
    const accountAvatar = document.querySelector("#omni-account-logged-in .omni-account-avatar");
    const state = window.OMNI_STATE || {};
    const preview = normalizeProfilePreview({
      nickname: nicknameInput && nicknameInput.value || state.username,
      bio: bioInput && bioInput.value,
      isPublic: publicInput ? publicInput.checked : false,
      avatar: accountAvatar && accountAvatar.textContent || state.userAvatar || "🤖"
    });

    const avatarNode = document.getElementById("omni-profile-preview-avatar");
    const nicknameNode = document.getElementById("omni-profile-preview-nickname");
    const bioNode = document.getElementById("omni-profile-preview-bio");
    const visibilityNode = document.getElementById("omni-profile-preview-visibility");
    const previewCard = document.getElementById("omni-profile-preview-card");
    const themeInput = document.getElementById("omni-profile-preview-theme");
    const theme = normalizeProfileTheme(selectedProfileTheme);

    if (previewCard) previewCard.setAttribute("data-profile-theme", theme);
    if (themeInput && themeInput.value !== theme) themeInput.value = theme;
    if (avatarNode) avatarNode.textContent = preview.avatar;
    if (nicknameNode) nicknameNode.textContent = preview.nickname;
    if (bioNode) {
      bioNode.textContent = preview.visibleBio;
      bioNode.hidden = !preview.visibleBio;
    }
    if (visibilityNode) visibilityNode.textContent = preview.visibilityLabel;
  }

  function initializeProfilePreview() {
    const nickname = document.getElementById("omni-profile-nickname");
    const bio = document.getElementById("omni-profile-bio");
    const visibility = document.getElementById("omni-profile-public");
    const themeInput = document.getElementById("omni-profile-preview-theme");
    const themeStatus = document.getElementById("omni-profile-preview-theme-status");

    selectedProfileTheme = readProfileTheme();
    nickname && nickname.addEventListener("input", renderProfilePreview);
    bio && bio.addEventListener("input", renderProfilePreview);
    visibility && visibility.addEventListener("change", renderProfilePreview);
    themeInput && themeInput.addEventListener("change", () => {
      selectedProfileTheme = normalizeProfileTheme(themeInput.value);
      const saved = saveProfileTheme(selectedProfileTheme);
      if (themeStatus) {
        themeStatus.textContent = saved
          ? "Thème enregistré uniquement sur cet appareil."
          : "Aperçu modifié, mais le navigateur n’a pas pu mémoriser ce choix.";
      }
      renderProfilePreview();
    });

    window.actualiserApercuProfilOMNI = renderProfilePreview;
    renderProfilePreview();
  }

  window.OMNI_PROFILE_PREVIEW_API = Object.freeze({
    version: 2,
    normalizeProfilePreview,
    normalizeProfileTheme,
    profileThemes: PROFILE_THEMES,
    defaultProfileTheme: DEFAULT_PROFILE_THEME
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeProfilePreview, { once: true });
  } else {
    initializeProfilePreview();
  }
})();
