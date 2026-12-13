(() => {
  "use strict";

  function normalizeProfilePreview(profile) {
    const source = profile && typeof profile === "object" ? profile : {};
    const nickname = String(source.nickname || "Joueur OMNI")
      .replace(/[<>@/]/g, "")
      .replace(/https?:\/\/|www\./gi, "")
      .trim()
      .slice(0, 20) || "Joueur OMNI";
    const bio = String(source.bio || "").trim().slice(0, 120);
    const isPublic = source.isPublic !== false;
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
      isPublic: publicInput ? publicInput.checked : true,
      avatar: accountAvatar && accountAvatar.textContent || state.userAvatar || "🤖"
    });

    const avatarNode = document.getElementById("omni-profile-preview-avatar");
    const nicknameNode = document.getElementById("omni-profile-preview-nickname");
    const bioNode = document.getElementById("omni-profile-preview-bio");
    const visibilityNode = document.getElementById("omni-profile-preview-visibility");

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

    nickname && nickname.addEventListener("input", renderProfilePreview);
    bio && bio.addEventListener("input", renderProfilePreview);
    visibility && visibility.addEventListener("change", renderProfilePreview);

    window.actualiserApercuProfilOMNI = renderProfilePreview;
    renderProfilePreview();
  }

  window.OMNI_PROFILE_PREVIEW_API = {
    version: 1,
    normalizeProfilePreview
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeProfilePreview, { once: true });
  } else {
    initializeProfilePreview();
  }
})();
