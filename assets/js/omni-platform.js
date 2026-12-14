(() => {
  "use strict";

  const config = window.OMNI_SUPABASE_CONFIG || {};
  const validConfig = typeof config.url === "string" &&
    /^https:\/\/[a-z0-9.-]+$/.test(config.url.trim()) &&
    typeof config.publishableKey === "string" &&
    config.publishableKey.trim().startsWith("sb_publishable_");

  const clientPromise = (async () => {
    if (!validConfig) return null;
    try {
      const library = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm");
      return library.createClient(config.url.trim(), config.publishableKey.trim(), {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: "pkce"
        },
        realtime: { params: { eventsPerSecond: 6 } }
      });
    } catch (error) {
      console.warn("OMNI Supabase client could not be loaded:", error);
      return null;
    }
  })();

  window.OMNI_SUPABASE_CLIENT_PROMISE = clientPromise;

  const $ = id => document.getElementById(id);
  const localSyncKey = "omni_cloud_sync_enabled_v1";
  const localOwnerKey = "omni_local_save_owner_v1";
  const rollbackKey = "omni_app_backup_before_import";

  function storeCloudSyncPreference(enabled) {
    if (!session || !session.user || !session.user.id) return false;
    try {
      if (enabled) window.localStorage.setItem(localSyncKey, session.user.id);
      else window.localStorage.removeItem(localSyncKey);
      return true;
    } catch (error) {
      console.warn("OMNI cloud-sync preference could not be stored:", error);
      return false;
    }
  }

  function isCloudSyncEnabledForCurrentUser() {
    if (!session || !session.user || !session.user.id) return false;
    try {
      return window.localStorage.getItem(localSyncKey) === session.user.id;
    } catch (error) {
      console.warn("OMNI cloud-sync preference could not be read:", error);
      return false;
    }
  }

  function localSaveBelongsToCurrentUser() {
    if (!session || !session.user || !session.user.id) return false;
    try {
      const owner = window.localStorage.getItem(localOwnerKey) || window.localStorage.getItem(localSyncKey) || "";
      return !owner || owner === session.user.id;
    } catch (error) {
      return false;
    }
  }

  function claimLocalSaveForCurrentUser() {
    if (!session || !session.user || !session.user.id) return false;
    try {
      window.localStorage.setItem(localOwnerKey, session.user.id);
      return true;
    } catch (error) {
      console.warn("OMNI local save ownership could not be stored:", error);
      return false;
    }
  }

  const photoBucket = "omni-profile-photos";
  let googleOAuthEnabled = false;
  let supabase = null;
  let session = null;
  let authMode = "signup";
  let syncEnabled = false;
  let syncBusy = false;
  let syncQueued = false;
  let syncTimer = null;
  let activeUserId = "";
  let cloudSaveExists = false;
  let cloudSaveUpdatedAt = "";
  let activeChannelId = "";
  let communityReady = false;
  let communityChannel = null;
  let communityReplyTo = null;
  let currentMessages = [];
  let currentFriends = [];
  let staffMode = false;
  let communityLoading = false;

  function setText(id, value) {
    const node = $(id);
    if (node) node.textContent = String(value == null ? "" : value);
  }

  function show(node, visible) {
    if (node) node.hidden = !visible;
  }

  function setAccountStatus(message, error) {
    const node = $("omni-account-status");
    if (!node) return;
    node.textContent = message;
    node.classList.toggle("is-error", Boolean(error));
  }

  function setCloudStatus(message, error) {
    const node = $("omni-cloud-sync-status");
    if (!node) return;
    node.textContent = message;
    node.classList.toggle("is-error", Boolean(error));
  }

  function setCommunityStatus(message, error) {
    const node = $("omni-community-runtime-status");
    if (!node) return;
    node.textContent = message;
    node.classList.toggle("is-error", Boolean(error));
  }

  function cleanNickname(value) {
    return String(value || "")
      .replace(/[<>@/]/g, "")
      .replace(/https?:\/\/|www\./gi, "")
      .trim()
      .slice(0, 20);
  }

  function formatError(error, fallback) {
    const message = error && typeof error.message === "string" ? error.message.trim() : "";
    return message ? message.slice(0, 220) : fallback;
  }

  function readLocalSnapshot() {
    try {
      const raw = window.localStorage.getItem("omni_app_full_save");
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.warn("OMNI local save could not be parsed:", error);
      return null;
    }
  }

  function writeLocalSnapshot(snapshot) {
    try {
      window.localStorage.setItem("omni_app_full_save", JSON.stringify(snapshot));
      return true;
    } catch (error) {
      console.warn("OMNI local save could not be written:", error);
      return false;
    }
  }

  function hashString(value) {
    let hash = 2166136261;
    const input = String(value || "");
    for (let i = 0; i < input.length; i++) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16);
  }

  function dataUrlToBlob(dataUrl) {
    const match = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ""));
    if (!match) throw new Error("Une photo de la galerie n’a pas un format valide.");
    const binary = window.atob(match[2]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: match[1] });
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Une photo cloud n’a pas pu être lue."));
      reader.readAsDataURL(blob);
    });
  }

  function extensionForMime(type) {
    if (type === "image/webp") return "webp";
    if (type === "image/png") return "png";
    return "jpg";
  }

  async function uploadPrivateImage(path, dataUrl) {
    const blob = dataUrlToBlob(dataUrl);
    if (blob.size > 1024 * 1024) throw new Error("Une photo dépasse la limite privée de 1 Mo.");
    const result = await supabase.storage.from(photoBucket).upload(path, blob, {
      upsert: true,
      contentType: blob.type,
      cacheControl: "3600"
    });
    if (result.error) throw result.error;
    return path;
  }

  async function downloadPrivateImage(path, userId) {
    if (typeof path !== "string" || !path.startsWith(userId + "/") || path.includes("..")) {
      throw new Error("Le chemin d’une photo cloud n’est pas autorisé.");
    }
    const result = await supabase.storage.from(photoBucket).download(path);
    if (result.error) throw result.error;
    return blobToDataUrl(result.data);
  }

  function renderGoogleOAuthState(available, verificationFailed = false) {
    googleOAuthEnabled = Boolean(available);
    const button = $("omni-auth-google-btn");
    const note = $("omni-auth-google-note");
    if (button) {
      button.disabled = !googleOAuthEnabled;
      button.setAttribute("aria-disabled", String(!googleOAuthEnabled));
      button.textContent = googleOAuthEnabled ? "Continuer avec Google" : "Google • activation requise";
      button.title = googleOAuthEnabled
        ? "Ouvrir la connexion Google sécurisée"
        : "Google doit être activé dans Supabase Auth par un responsable.";
    }
    if (note) {
      note.textContent = googleOAuthEnabled
        ? "✅ Google est activé dans Supabase. Ton profil OMNI et ta sauvegarde restent séparés de ton compte Google."
        : verificationFailed
          ? "OMNI n’a pas pu vérifier le fournisseur Google. Le bouton reste désactivé pour éviter une connexion qui échoue."
          : "Google sera activé ici automatiquement après sa configuration dans Supabase. Aucun abonnement payant n’est nécessaire pour OAuth.";
    }
  }

  async function configureOAuthButtons() {
    renderGoogleOAuthState(false);
    if (!validConfig || typeof window.fetch !== "function") {
      renderGoogleOAuthState(false, true);
      return;
    }
    try {
      const response = await window.fetch(config.url.trim() + "/auth/v1/settings", {
        method: "GET",
        headers: { apikey: config.publishableKey.trim() },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("Auth settings status " + response.status);
      const settings = await response.json();
      renderGoogleOAuthState(Boolean(supabase && settings && settings.external && settings.external.google === true));
    } catch (error) {
      console.warn("OMNI could not verify Google OAuth availability:", error);
      renderGoogleOAuthState(false, true);
    }
  }

  async function signInWithGoogle() {
    if (!supabase) {
      setAccountStatus("Le service de compte OMNI n’est pas encore disponible.", true);
      return;
    }
    if (!googleOAuthEnabled) {
      setAccountStatus("Google n’est pas encore activé dans Supabase. Aucun compte n’a été modifié.", true);
      return;
    }
    setAccountStatus("Redirection sécurisée vers Google…");
    const result = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + window.location.pathname,
        queryParams: { prompt: "select_account" }
      }
    });
    if (result.error) {
      setAccountStatus("Connexion Google impossible : " + formatError(result.error, "vérifie la configuration OAuth et l’URL de retour"), true);
    }
  }

  function togglePasswordVisibility(inputId, buttonId) {
    const input = $(inputId);
    const button = $(buttonId);
    if (!input || !button) return;
    const visible = input.type === "password";
    input.type = visible ? "text" : "password";
    button.textContent = visible ? "Masquer" : "Afficher";
    button.setAttribute("aria-pressed", String(visible));
    button.setAttribute(
      "aria-label",
      visible ? "Masquer le mot de passe" : "Afficher le mot de passe"
    );
  }

  function hidePasswordVisibility(inputId, buttonId) {
    const input = $(inputId);
    const button = $(buttonId);
    if (!input || !button) return;
    input.type = "password";
    button.textContent = "Afficher";
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", "Afficher le mot de passe");
  }

  function updateAuthPasswordGuidance() {
    const input = $("omni-auth-password");
    const meter = $("omni-auth-password-meter");
    const output = $("omni-auth-password-strength-label");
    if (!input || !meter || !output) return;

    const length = Array.from(input.value || "").length;
    const level = length < 10 ? 0 : length < 14 ? 1 : length < 20 ? 2 : 3;
    const messages = [
      "10 caractères minimum.",
      "Minimum atteint. Une phrase plus longue est préférable.",
      "Bonne longueur. Garde ce mot de passe unique.",
      "Très bonne longueur. Ne le réutilise pas sur un autre compte."
    ];
    meter.value = level;
    meter.setAttribute("aria-valuetext", messages[level]);
    if (output.textContent !== messages[level]) output.textContent = messages[level];
  }

  function setAuthMode(mode) {
    authMode = mode === "login" ? "login" : "signup";
    const signup = $("omni-auth-mode-signup");
    const login = $("omni-auth-mode-login");
    if (signup) {
      signup.classList.toggle("is-active", authMode === "signup");
      signup.setAttribute("aria-pressed", String(authMode === "signup"));
    }
    if (login) {
      login.classList.toggle("is-active", authMode === "login");
      login.setAttribute("aria-pressed", String(authMode === "login"));
    }
    show($("omni-auth-nickname-wrap"), authMode === "signup");
    const password = $("omni-auth-password");
    if (password) password.autocomplete = authMode === "signup" ? "new-password" : "current-password";
    hidePasswordVisibility("omni-auth-password", "omni-auth-password-toggle");
    const passwordGuidance = $("omni-auth-password-guidance");
    if (passwordGuidance) passwordGuidance.hidden = authMode !== "signup";
    updateAuthPasswordGuidance();
    setText("omni-auth-submit", authMode === "signup" ? "✨ Créer mon compte OMNI" : "↗ Se connecter");
  }

  function renderAuthState(currentSession) {
    session = currentSession || null;
    const loggedIn = Boolean(session && session.user && session.user.id);
    show($("omni-account-logged-out"), !loggedIn);
    show($("omni-account-logged-in"), loggedIn);
    show($("omni-community-login-needed"), !loggedIn);
    show($("omni-community-app"), loggedIn && communityReady);
    show($("omni-community-admin-gate"), loggedIn && !communityReady);
    const chip = $("omni-account-connection");
    if (chip) {
      chip.classList.toggle("is-online", loggedIn);
      chip.classList.toggle("is-offline", !loggedIn);
      chip.textContent = loggedIn ? "COMPTE CONNECTÉ" : "NON CONNECTÉ";
    }
    if (!loggedIn) {
      setText("omni-account-nickname", "Joueur OMNI");
      syncEnabled = false;
      cloudSaveExists = false;
      show($("omni-cloud-sync-choices"), false);
      show($("omni-cloud-disable-btn"), false);
      setText("omni-cloud-sync-status", "Connecte-toi pour choisir une sauvegarde cloud.");
    }
  }

  async function updatePublicProfileFromForm() {
    if (!session) return;
    const nickname = cleanNickname($("omni-profile-nickname") && $("omni-profile-nickname").value);
    const bio = String($("omni-profile-bio") && $("omni-profile-bio").value || "").trim().slice(0, 120);
    const isPublic = Boolean($("omni-profile-public") && $("omni-profile-public").checked);
    if (nickname.length < 2) {
      setAccountStatus("Choisis un pseudonyme de 2 à 20 caractères.", true);
      return;
    }
    const profile = window.OMNI_STATE || {};
    const avatar = String(profile.userAvatar || "🤖").slice(0, 16);
    const result = await supabase.from("omni_profiles").upsert({
      id: session.user.id,
      nickname,
      avatar,
      bio,
      is_public: isPublic,
      updated_at: new Date().toISOString()
    }, { onConflict: "id" });
    if (result.error) {
      setAccountStatus("Profil non enregistré : " + formatError(result.error, "erreur inconnue"), true);
      return;
    }
    setText("omni-account-nickname", nickname);
    setAccountStatus("✅ Ton pseudonyme et tes réglages de visibilité ont été enregistrés.");
    if (window.OMNI_STATE) window.OMNI_STATE.username = nickname;
    if (typeof window.sauvegarderDonnees === "function") window.sauvegarderDonnees();
    if (typeof window.actualiserApercuProfilOMNI === "function") window.actualiserApercuProfilOMNI();
  }

  async function loadOwnProfile() {
    if (!session) return;
    const result = await supabase.from("omni_profiles")
      .select("nickname,avatar,bio,is_public")
      .eq("id", session.user.id)
      .maybeSingle();
    if (result.error) {
      setAccountStatus("Compte connecté, profil en attente : " + formatError(result.error, "lecture indisponible"), true);
      return;
    }
    const data = result.data || {};
    const nickname = cleanNickname(data.nickname || (window.OMNI_STATE && window.OMNI_STATE.username) || "Joueur OMNI");
    if ($("omni-profile-nickname")) $("omni-profile-nickname").value = nickname;
    if ($("omni-profile-bio")) $("omni-profile-bio").value = data.bio || "";
    if ($("omni-profile-public")) $("omni-profile-public").checked = data.is_public === true;
    setText("omni-account-nickname", nickname);
    const avatar = $("omni-account-logged-in") && $("omni-account-logged-in").querySelector(".omni-account-avatar");
    if (avatar) avatar.textContent = data.avatar || "🤖";
    if (typeof window.actualiserApercuProfilOMNI === "function") window.actualiserApercuProfilOMNI();
  }

  function displaySyncChoices(hasCloud, localExists) {
    cloudSaveExists = Boolean(hasCloud);
    show($("omni-cloud-sync-choices"), true);
    const upload = $("omni-cloud-upload-btn");
    const restore = $("omni-cloud-restore-btn");
    if (upload) {
      upload.hidden = !localExists || !localSaveBelongsToCurrentUser();
      upload.textContent = hasCloud ? "⬆️ Remplacer le cloud par cette progression" : "⬆️ Envoyer cette progression au cloud";
    }
    if (restore) restore.hidden = !hasCloud;
    show($("omni-cloud-disable-btn"), syncEnabled);
  }

  async function inspectCloudSave() {
    if (!session) return;
    const local = readLocalSnapshot();
    const result = await supabase.from("omni_player_saves")
      .select("schema_version,save_data,updated_at")
      .eq("user_id", session.user.id)
      .maybeSingle();
    if (result.error) {
      setCloudStatus("La sauvegarde cloud n’a pas pu être lue : " + formatError(result.error, "erreur inconnue"), true);
      displaySyncChoices(false, Boolean(local));
      return;
    }
    const cloud = result.data;
    cloudSaveExists = Boolean(cloud && cloud.save_data);
    cloudSaveUpdatedAt = cloud && cloud.updated_at || "";
    if (!cloudSaveExists) {
      if (local && !localSaveBelongsToCurrentUser()) {
        setCloudStatus("Une progression locale semble appartenir à un autre compte OMNI. Elle ne sera pas envoyée à ce compte. Exporte-la ou restaure d’abord la sauvegarde de ce compte.", true);
        displaySyncChoices(false, true);
        return;
      }
      if (syncEnabled && local) {
        setCloudStatus("Aucune sauvegarde cloud n’existe encore. Envoi de ta progression locale…");
        await syncLocalToCloud(true);
      } else {
        setCloudStatus(local
          ? "Une progression locale est présente. Choisis explicitement de l’envoyer au cloud."
          : "Aucune sauvegarde trouvée. Joue localement, puis envoie ta première sauvegarde.");
        displaySyncChoices(false, Boolean(local));
      }
      return;
    }

    if (syncEnabled && local) {
      const localTime = Number(local.lastSavedAt) || 0;
      const cloudTime = Date.parse(cloud.updated_at || "") || 0;
      if (cloudTime > localTime + 3000) {
        syncEnabled = false;
        storeCloudSyncPreference(false);
        setCloudStatus("Une sauvegarde cloud plus récente existe. Choisis de la restaurer ou de remplacer le cloud : rien ne sera écrasé automatiquement.", true);
        displaySyncChoices(true, true);
      } else {
        setCloudStatus("✅ Synchronisation cloud activée sur cet appareil.");
        show($("omni-cloud-sync-choices"), false);
        show($("omni-cloud-disable-btn"), true);
        queueCloudSave();
      }
    } else {
      const time = cloud.updated_at ? new Date(cloud.updated_at).toLocaleString("fr-FR") : "date inconnue";
      const localAllowed = Boolean(local) && localSaveBelongsToCurrentUser();
      setCloudStatus(local && !localAllowed
        ? "Sauvegarde cloud disponible (" + time + "). La progression locale appartient à un autre compte : seule la restauration de ce compte est proposée."
        : "Sauvegarde cloud disponible (" + time + "). Choisis de la restaurer ou d’envoyer la progression de cet appareil.");
      displaySyncChoices(true, Boolean(local));
    }
  }

  async function createCloudSnapshot(localSnapshot) {
    const userId = session.user.id;
    const snapshot = JSON.parse(JSON.stringify(localSnapshot));
    const gallery = Array.isArray(snapshot.profileGallery) ? snapshot.profileGallery : [];
    const state = window.OMNI_STATE || {};
    const existingPaths = [];

    for (const photo of gallery) {
      if (!photo || typeof photo.data !== "string") {
        throw new Error("Une photo de ta galerie locale est incomplète. Vérifie ton album avant la synchronisation.");
      }
      const id = String(photo.id || "");
      const safeId = /^[a-zA-Z0-9_-]{1,90}$/.test(id) ? id : "photo-" + hashString(photo.data);
      const signature = hashString(photo.data);
      let path = typeof photo.cloudPath === "string" && photo.cloudPath.startsWith(userId + "/") ? photo.cloudPath : "";
      if (!path || photo.cloudHash !== signature) {
        const blob = dataUrlToBlob(photo.data);
        path = userId + "/" + safeId + "." + extensionForMime(blob.type);
        await uploadPrivateImage(path, photo.data);
        photo.cloudPath = path;
        photo.cloudHash = signature;
        const livePhoto = (state.profileGallery || []).find(item => item && item.id === photo.id);
        if (livePhoto && livePhoto.data === photo.data) {
          livePhoto.cloudPath = path;
          livePhoto.cloudHash = signature;
        }
      }
      photo.cloudPath = path;
      photo.cloudHash = signature;
      existingPaths.push(path);
    }

    const activePhoto = gallery.find(photo => photo && photo.data && photo.data === snapshot.profileImage);
    const activeProfilePhotoId = activePhoto ? activePhoto.id : null;
    let profileAvatarPath = "";
    if (snapshot.profileImage && !activePhoto) {
      const signature = hashString(snapshot.profileImage);
      profileAvatarPath = userId + "/profile-avatar." + extensionForMime(dataUrlToBlob(snapshot.profileImage).type);
      if (state.profileAvatarCloudHash !== signature || state.profileAvatarCloudPath !== profileAvatarPath) {
        await uploadPrivateImage(profileAvatarPath, snapshot.profileImage);
        state.profileAvatarCloudPath = profileAvatarPath;
        state.profileAvatarCloudHash = signature;
      }
      existingPaths.push(profileAvatarPath);
    } else {
      state.profileAvatarCloudPath = "";
      state.profileAvatarCloudHash = "";
    }

    snapshot.profileGallery = gallery.map(photo => ({
      id: photo.id,
      name: String(photo.name || "Photo OMNI").slice(0, 32),
      cloudPath: photo.cloudPath,
      cloudHash: photo.cloudHash
    }));
    snapshot.profileImage = "";
    snapshot.activeProfilePhotoId = activeProfilePhotoId;
    snapshot.profileAvatarCloudPath = profileAvatarPath;
    delete snapshot.profileAvatarCloudHash;
    if (typeof window.sauvegarderDonnees === "function") {
      // Keep local cloud-path metadata so unchanged photos are not uploaded again.
      window.sauvegarderDonnees();
    }
    return { snapshot, existingPaths };
  }

  async function syncLocalToCloud(silent) {
    if (!session || !syncEnabled) return;
    if (!localSaveBelongsToCurrentUser()) {
      syncEnabled = false;
      storeCloudSyncPreference(false);
      setCloudStatus("Synchronisation mise en pause : la progression locale appartient à un autre compte OMNI.", true);
      return;
    }
    if (syncBusy) {
      syncQueued = true;
      return;
    }
    syncBusy = true;
    try {
      do {
        syncQueued = false;
        const local = readLocalSnapshot();
        if (!local) throw new Error("Aucune progression locale à envoyer.");
        const old = await supabase.from("omni_player_saves")
          .select("save_data,updated_at")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (old.error) throw old.error;

        const built = await createCloudSnapshot(local);
        const state = window.OMNI_STATE || {};
        const nickname = cleanNickname(state.username || local.username || "Joueur OMNI");
        const avatar = String(state.userAvatar || local.userAvatar || "🤖").slice(0, 16);
        const profileResult = await supabase.from("omni_profiles").update({
          nickname: nickname.length >= 2 ? nickname : "Joueur OMNI",
          avatar: avatar || "🤖",
          updated_at: new Date().toISOString()
        }).eq("id", session.user.id);
        if (profileResult.error) throw profileResult.error;

        const nextUpdatedAt = new Date().toISOString();
        let saveResult;
        if (old.data) {
          saveResult = await supabase.from("omni_player_saves")
            .update({
              schema_version: 1,
              save_data: built.snapshot,
              updated_at: nextUpdatedAt
            })
            .eq("user_id", session.user.id)
            .eq("updated_at", old.data.updated_at)
            .select("user_id")
            .maybeSingle();
          if (saveResult.error) throw saveResult.error;
          if (!saveResult.data) {
            syncEnabled = false;
            storeCloudSyncPreference(false);
            throw new Error("Une autre sauvegarde vient d’être enregistrée depuis un autre appareil. La synchronisation est mise en pause pour éviter d’écraser cette version. Actualise puis choisis explicitement la version à conserver.");
          }
        } else {
          saveResult = await supabase.from("omni_player_saves").insert({
            user_id: session.user.id,
            schema_version: 1,
            save_data: built.snapshot,
            updated_at: nextUpdatedAt
          });
          if (saveResult.error) throw saveResult.error;
        }

        const oldData = old.data && old.data.save_data || {};
        const oldPaths = [];
        (Array.isArray(oldData.profileGallery) ? oldData.profileGallery : []).forEach(photo => {
          if (photo && typeof photo.cloudPath === "string" && photo.cloudPath.startsWith(session.user.id + "/")) oldPaths.push(photo.cloudPath);
        });
        if (oldData.profileAvatarCloudPath && oldData.profileAvatarCloudPath.startsWith(session.user.id + "/")) oldPaths.push(oldData.profileAvatarCloudPath);
        const stale = [...new Set(oldPaths)].filter(path => !built.existingPaths.includes(path));
        if (stale.length) {
          const removed = await supabase.storage.from(photoBucket).remove(stale);
          if (removed.error) console.warn("Old OMNI private photos could not be removed:", removed.error);
        }
        claimLocalSaveForCurrentUser();
        cloudSaveExists = true;
        cloudSaveUpdatedAt = nextUpdatedAt;
        setCloudStatus("✅ Progression synchronisée avec ton compte OMNI.");
        if (!silent) setAccountStatus("✅ Ta progression est maintenant sauvegardée sur ton compte OMNI.");
      } while (syncQueued && session);
    } catch (error) {
      setCloudStatus("Synchronisation impossible : " + formatError(error, "réessaie plus tard"), true);
      if (!silent) setAccountStatus("⚠️ La sauvegarde cloud a échoué. Ta progression locale est conservée.", true);
    } finally {
      syncBusy = false;
      if (syncQueued && syncEnabled && session) queueCloudSave();
    }
  }

  function queueCloudSave() {
    if (!syncEnabled || !session) return;
    if (syncTimer) window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(() => syncLocalToCloud(true), 2200);
  }

  async function downloadCloudSnapshot() {
    if (!session) throw new Error("Connecte-toi pour restaurer une sauvegarde.");
    const result = await supabase.from("omni_player_saves")
      .select("schema_version,save_data")
      .eq("user_id", session.user.id)
      .maybeSingle();
    if (result.error) throw result.error;
    if (!result.data || !result.data.save_data) throw new Error("Aucune sauvegarde cloud n’existe pour ce compte.");
    if (Number(result.data.schema_version) !== 1) throw new Error("Cette version de sauvegarde nécessite une mise à jour OMNI avant restauration.");

    const snapshot = result.data.save_data;
    const galleryData = Array.isArray(snapshot.profileGallery) ? snapshot.profileGallery : [];
    const gallery = [];
    for (const photo of galleryData) {
      if (!photo || !photo.cloudPath) throw new Error("Une photo de la sauvegarde cloud est incomplète.");
      const data = await downloadPrivateImage(photo.cloudPath, session.user.id);
      gallery.push({
        id: String(photo.id || "cloud-photo-" + gallery.length),
        name: String(photo.name || "Photo OMNI").slice(0, 32),
        data,
        cloudPath: photo.cloudPath,
        cloudHash: photo.cloudHash || hashString(data)
      });
    }
    const restored = Object.assign({}, snapshot, {
      profileGallery: gallery,
      profileImage: "",
      lastSavedAt: Date.now()
    });
    const active = gallery.find(photo => photo.id === snapshot.activeProfilePhotoId);
    if (active) restored.profileImage = active.data;
    else if (snapshot.profileAvatarCloudPath) {
      restored.profileImage = await downloadPrivateImage(snapshot.profileAvatarCloudPath, session.user.id);
    }
    delete restored.activeProfilePhotoId;
    if (!Array.isArray(restored.unlockedAvatars) ||
        !Array.isArray(restored.unlockedSkins) ||
        !Array.isArray(restored.unlockedEffects) ||
        !Array.isArray(restored.unlockedThemes)) {
      throw new Error("La sauvegarde cloud ne contient pas les données de progression attendues.");
    }
    return restored;
  }

  async function restoreCloudToLocal() {
    if (!session) return;
    if (!window.confirm("Restaurer la sauvegarde cloud va remplacer la progression de cet appareil. La progression locale actuelle sera conservée pour permettre une annulation. Continuer ?")) return;
    try {
      setCloudStatus("Téléchargement de ta sauvegarde et de tes photos privées…");
      const restored = await downloadCloudSnapshot();
      const current = window.localStorage.getItem("omni_app_full_save");
      if (current) window.localStorage.setItem(rollbackKey, current);
      if (!writeLocalSnapshot(restored)) throw new Error("Le navigateur n’a pas pu enregistrer la sauvegarde restaurée.");
      claimLocalSaveForCurrentUser();
      syncEnabled = storeCloudSyncPreference(true);
      setCloudStatus(syncEnabled
        ? "✅ Restauration prête. OMNI va recharger ta progression."
        : "Sauvegarde restaurée localement ; la synchronisation automatique n’a pas pu être activée.");
      window.location.reload();
    } catch (error) {
      setCloudStatus("Restauration impossible : " + formatError(error, "erreur inconnue") + ". Ta progression locale n’a pas été remplacée.", true);
    }
  }

  async function enableCloudFromLocal() {
    if (!session) return;
    if (!localSaveBelongsToCurrentUser()) {
      setCloudStatus("Cette progression locale appartient à un autre compte OMNI. Elle ne sera pas envoyée. Restaure la sauvegarde du compte connecté ou utilise un export séparé.", true);
      return;
    }
    if (!storeCloudSyncPreference(true)) {
      setCloudStatus("Impossible d’enregistrer le choix de synchronisation sur cet appareil. Rien n’a été envoyé.", true);
      return;
    }
    syncEnabled = true;
    setCloudStatus("Envoi sécurisé de la progression et de l’album privé…");
    await syncLocalToCloud(false);
    if (cloudSaveExists) {
      show($("omni-cloud-sync-choices"), false);
      show($("omni-cloud-disable-btn"), true);
    } else {
      syncEnabled = false;
      storeCloudSyncPreference(false);
    }
  }

  function pauseCloudSync() {
    syncEnabled = false;
    storeCloudSyncPreference(false);
    show($("omni-cloud-sync-choices"), false);
    show($("omni-cloud-disable-btn"), false);
    setCloudStatus("Synchronisation automatique en pause. Ta sauvegarde cloud existante reste conservée.");
  }

  async function loadNotifications() {
    if (!session) return;
    const host = $("omni-notifications-list");
    if (!host) return;
    const result = await supabase.from("omni_notifications")
      .select("id,kind,title,body,reference_id,is_read,created_at")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(12);
    host.replaceChildren();
    if (result.error) {
      const p = document.createElement("p");
      p.className = "omni-account-empty";
      p.textContent = "Notifications indisponibles pour le moment.";
      host.appendChild(p);
      return;
    }
    if (!result.data || !result.data.length) {
      const p = document.createElement("p");
      p.className = "omni-account-empty";
      p.textContent = "Tu n’as pas encore de notification.";
      host.appendChild(p);
      return;
    }
    result.data.forEach(item => {
      const row = document.createElement("article");
      row.className = "omni-notification-row" + (item.is_read ? "" : " is-unread");
      const main = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = item.title || "Notification OMNI";
      const body = document.createElement("p");
      body.textContent = item.body || "";
      const time = document.createElement("small");
      time.textContent = item.created_at ? new Date(item.created_at).toLocaleString("fr-FR") : "";
      main.append(title, body, time);
      row.appendChild(main);
      if (!item.is_read) {
        const mark = document.createElement("button");
        mark.type = "button";
        mark.className = "music-btn";
        mark.textContent = "Marquer lu";
        mark.addEventListener("click", async () => {
          const update = await supabase.from("omni_notifications").update({ is_read: true }).eq("id", item.id);
          if (update.error) setAccountStatus("Impossible de marquer cette notification comme lue.", true);
          else loadNotifications();
        });
        row.appendChild(mark);
      }
      host.appendChild(row);
    });
  }

  async function signOut() {
    if (!supabase) return;
    const result = await supabase.auth.signOut();
    if (result.error) setAccountStatus("Déconnexion impossible : " + formatError(result.error, "erreur inconnue"), true);
    else setAccountStatus("Tu es déconnecté. Ta progression locale reste sur cet appareil.");
  }

  async function handleSession(currentSession, authEvent) {
    const nextUserId = currentSession && currentSession.user && currentSession.user.id || "";
    const changedUser = nextUserId !== activeUserId;
    session = currentSession || null;
    if (changedUser) {
      activeUserId = nextUserId;
      syncEnabled = false;
      communityReady = false;
      staffMode = false;
      currentMessages = [];
      currentFriends = [];
      communityReplyTo = null;
      if (syncTimer) window.clearTimeout(syncTimer);
      if (communityChannel) {
        try { await supabase.removeChannel(communityChannel); } catch (error) {}
        communityChannel = null;
      }
      activeChannelId = "";
    }
    renderAuthState(session);
    if (!session) {
      setAccountStatus("Connecte-toi pour activer ton compte OMNI et retrouver ta progression sur plusieurs appareils.");
      show($("omni-password-recovery"), false);
      return;
    }

    syncEnabled = isCloudSyncEnabledForCurrentUser();
    await loadOwnProfile();
    await loadNotifications();
    await inspectCloudSave();
    if (authEvent === "PASSWORD_RECOVERY") show($("omni-password-recovery"), true);
    if (document.getElementById("page-community") && document.getElementById("page-community").classList.contains("active")) {
      await loadCommunity();
    }
  }

  async function submitAuthForm(event) {
    event.preventDefault();
    if (!supabase) return;
    const email = String($("omni-auth-email") && $("omni-auth-email").value || "").trim();
    const password = String($("omni-auth-password") && $("omni-auth-password").value || "");
    const nickname = cleanNickname($("omni-auth-nickname") && $("omni-auth-nickname").value);
    if (!email || !password) {
      setAccountStatus("Renseigne ton adresse e-mail et ton mot de passe.", true);
      return;
    }
    if (authMode === "signup") {
      if (Array.from(password).length < 10) {
        setAccountStatus("Choisis un mot de passe d’au moins 10 caractères.", true);
        return;
      }
      if (nickname.length < 2) {
        setAccountStatus("Choisis un pseudonyme public de 2 à 20 caractères.", true);
        return;
      }
      setAccountStatus("Création du compte OMNI…");
      const result = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { nickname },
          emailRedirectTo: window.location.origin + window.location.pathname
        }
      });
      if (result.error) {
        setAccountStatus("Création impossible : " + formatError(result.error, "erreur inconnue"), true);
      } else if (result.data.session) {
        setAccountStatus("✅ Compte créé et connecté. Choisis maintenant comment synchroniser ta progression.");
      } else {
        setAccountStatus("✅ Demande de création envoyée. Vérifie l’e-mail de confirmation puis reviens te connecter. Ton adresse reste privée.");
      }
    } else {
      setAccountStatus("Connexion à ton compte OMNI…");
      const result = await supabase.auth.signInWithPassword({ email, password });
      if (result.error) setAccountStatus("Connexion impossible : " + formatError(result.error, "vérifie tes identifiants"), true);
      else setAccountStatus("✅ Connexion réussie. Vérification de ta sauvegarde…");
    }
  }

  async function requestPasswordReset() {
    if (!supabase) return;
    const email = String($("omni-auth-email") && $("omni-auth-email").value || "").trim();
    if (!email) {
      setAccountStatus("Entre d’abord l’adresse e-mail associée à ton compte.", true);
      return;
    }
    const result = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + window.location.pathname
    });
    if (result.error) setAccountStatus("Envoi du lien impossible : " + formatError(result.error, "erreur inconnue"), true);
    else setAccountStatus("Si cette adresse correspond à un compte, un e-mail de réinitialisation va être envoyé.");
  }

  async function updatePassword() {
    if (!supabase) return;
    const password = String($("omni-recovery-password") && $("omni-recovery-password").value || "");
    if (Array.from(password).length < 10) {
      setAccountStatus("Le nouveau mot de passe doit contenir au moins 10 caractères.", true);
      return;
    }
    const result = await supabase.auth.updateUser({ password });
    if (result.error) setAccountStatus("Mot de passe non modifié : " + formatError(result.error, "erreur inconnue"), true);
    else {
      hidePasswordVisibility("omni-recovery-password", "omni-recovery-password-toggle");
      show($("omni-password-recovery"), false);
      setAccountStatus("✅ Ton mot de passe a été modifié.");
    }
  }

  function makeButton(text, className, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className || "music-btn";
    button.textContent = text;
    button.addEventListener("click", action);
    return button;
  }

  function appendEmpty(host, text) {
    const p = document.createElement("p");
    p.className = "omni-account-empty";
    p.textContent = text;
    host.replaceChildren(p);
  }

  function escapeIlike(value) {
    return String(value || "").replace(/[%_*(),]/g, "").trim().slice(0, 20);
  }

  async function fetchProfiles(ids) {
    const distinct = [...new Set((ids || []).filter(Boolean))].slice(0, 80);
    if (!distinct.length) return {};
    const result = await supabase.from("omni_profiles")
      .select("id,nickname,avatar,is_public")
      .in("id", distinct);
    if (result.error) return {};
    const map = {};
    (result.data || []).forEach(profile => { map[profile.id] = profile; });
    return map;
  }

  function formatTime(value) {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
  }

  async function toggleReaction(messageId, emoji) {
    if (!session) return;
    const existing = await supabase.from("omni_reactions")
      .select("emoji")
      .eq("message_id", messageId)
      .eq("user_id", session.user.id)
      .eq("emoji", emoji)
      .maybeSingle();
    if (existing.error) {
      setCommunityStatus("Réaction indisponible : " + formatError(existing.error, "erreur"), true);
      return;
    }
    const result = existing.data
      ? await supabase.from("omni_reactions").delete().eq("message_id", messageId).eq("user_id", session.user.id).eq("emoji", emoji)
      : await supabase.from("omni_reactions").insert({ message_id: messageId, user_id: session.user.id, emoji });
    if (result.error) setCommunityStatus("Réaction non enregistrée : " + formatError(result.error, "erreur"), true);
    else await loadCommunityMessages();
  }

  function selectReply(message) {
    communityReplyTo = message.id;
    setText("omni-community-reply-label", "Réponse à " + (message.nickname || "un membre") + " • " + String(message.content || "").slice(0, 72));
    show($("omni-community-reply-context"), true);
    const input = $("omni-community-message-input");
    if (input) input.focus();
  }

  async function reportMessage(message) {
    if (!session || !message || message.author_id === session.user.id) return;
    const choice = window.prompt("Motif du signalement : harcèlement, infos personnelles, spam, contenu inapproprié ou autre.", "autre");
    if (!choice) return;
    const lower = choice.toLowerCase();
    let reason = "other";
    if (lower.includes("harc") || lower.includes("intimid")) reason = "harassment";
    else if (lower.includes("person") || lower.includes("adresse") || lower.includes("coord")) reason = "personal_info";
    else if (lower.includes("spam")) reason = "spam";
    else if (lower.includes("inappropr") || lower.includes("choquant")) reason = "inappropriate";
    const result = await supabase.from("omni_reports").insert({
      reporter_id: session.user.id,
      reported_user_id: message.author_id,
      message_id: message.id,
      reason,
      details: "Signalement envoyé depuis le salon OMNI."
    });
    if (result.error) setCommunityStatus("Signalement non envoyé : " + formatError(result.error, "erreur"), true);
    else setCommunityStatus("✅ Signalement transmis à l’équipe de modération.");
  }

  async function blockMember(message) {
    if (!session || !message || message.author_id === session.user.id) return;
    if (!window.confirm("Bloquer ce membre ? Ses messages ne seront plus affichés pour toi. Il ne recevra pas de notification de blocage.")) return;
    const result = await supabase.from("omni_user_blocks").insert({
      blocker_id: session.user.id,
      blocked_id: message.author_id
    });
    if (result.error && !String(result.error.code || "").includes("23505")) {
      setCommunityStatus("Blocage impossible : " + formatError(result.error, "erreur"), true);
    } else {
      setCommunityStatus("Membre bloqué. Ses messages ne seront plus affichés.");
      await loadCommunityMessages();
    }
  }

  function renderCommunityMessages(messages, profiles, reactions) {
    const host = $("omni-community-messages");
    if (!host) return;
    host.replaceChildren();
    if (!messages.length) {
      appendEmpty(host, "Aucun message dans ce salon. Tu peux être le premier à écrire un message respectueux.");
      return;
    }
    const messageById = {};
    messages.forEach(message => { messageById[message.id] = message; });
    messages.forEach(message => {
      const profile = profiles[message.author_id] || {};
      message.nickname = profile.nickname || (message.author_id === session.user.id ? "Moi" : "Membre OMNI");
      const card = document.createElement("article");
      card.className = "omni-community-message" + (message.author_id === session.user.id ? " is-own" : "");
      const header = document.createElement("div");
      header.className = "omni-community-message-header";
      const avatar = document.createElement("span");
      avatar.className = "omni-community-message-avatar";
      avatar.textContent = profile.avatar || "🤖";
      const meta = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = message.nickname;
      const time = document.createElement("small");
      time.textContent = formatTime(message.created_at) + (message.edited_at ? " • modifié" : "");
      meta.append(name, time);
      header.append(avatar, meta);
      const content = document.createElement("p");
      content.className = "omni-community-message-content";
      content.textContent = message.content;
      card.append(header);
      if (message.parent_message_id && messageById[message.parent_message_id]) {
        const parent = document.createElement("p");
        parent.className = "omni-community-message-reply";
        const parentProfile = profiles[messageById[message.parent_message_id].author_id] || {};
        parent.textContent = "↪ Réponse à " + (parentProfile.nickname || "un membre");
        card.appendChild(parent);
      }
      card.append(content);

      const actions = document.createElement("div");
      actions.className = "omni-community-message-actions";
      const reactionCounts = {};
      (reactions || []).filter(item => item.message_id === message.id).forEach(item => {
        reactionCounts[item.emoji] = (reactionCounts[item.emoji] || 0) + 1;
      });
      ["👍","❤️","😂","✨","💡"].forEach(emoji => {
        const react = makeButton(emoji + (reactionCounts[emoji] ? " " + reactionCounts[emoji] : ""), "omni-reaction-btn", () => toggleReaction(message.id, emoji));
        react.setAttribute("aria-label", "Réagir avec " + emoji);
        actions.appendChild(react);
      });
      if (message.author_id !== session.user.id) {
        actions.appendChild(makeButton("↩ Répondre", "omni-message-action", () => selectReply(message)));
        actions.appendChild(makeButton("⚑ Signaler", "omni-message-action", () => reportMessage(message)));
        actions.appendChild(makeButton("⊘ Bloquer", "omni-message-action is-danger", () => blockMember(message)));
      }
      card.append(actions);
      host.appendChild(card);
    });
  }

  async function loadCommunityMessages() {
    if (!session || !activeChannelId || !communityReady) return;
    const host = $("omni-community-messages");
    appendEmpty(host, "Chargement des messages…");
    const result = await supabase.from("omni_messages")
      .select("id,channel_id,author_id,parent_message_id,content,is_deleted,created_at,edited_at")
      .eq("channel_id", activeChannelId)
      .eq("is_deleted", false)
      .order("created_at", { ascending: true })
      .limit(80);
    if (result.error) {
      setCommunityStatus("Messages indisponibles : " + formatError(result.error, "erreur"), true);
      appendEmpty(host, "Le salon n’a pas pu être chargé.");
      return;
    }
    currentMessages = result.data || [];
    const ids = currentMessages.map(message => message.author_id);
    const messageIds = currentMessages.map(message => message.id);
    const [profiles, reactions] = await Promise.all([
      fetchProfiles(ids),
      messageIds.length ? supabase.from("omni_reactions").select("message_id,user_id,emoji").in("message_id", messageIds) : Promise.resolve({ data: [], error: null })
    ]);
    if (reactions.error) {
      setCommunityStatus("Les réactions sont temporairement indisponibles.", true);
    }
    renderCommunityMessages(currentMessages, profiles, reactions.data || []);
  }

  async function sendCommunityMessage(event) {
    event.preventDefault();
    if (!session || !activeChannelId || !communityReady) return;
    const input = $("omni-community-message-input");
    const content = String(input && input.value || "").trim();
    if (!content || content.length > 500) return;
    if (/(https?:\/\/|www\.|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i.test(content)) {
      setCommunityStatus("Les liens et adresses e-mail ne sont pas autorisés dans les salons OMNI.", true);
      return;
    }
    const result = await supabase.from("omni_messages").insert({
      channel_id: activeChannelId,
      author_id: session.user.id,
      parent_message_id: communityReplyTo,
      content
    });
    if (result.error) {
      setCommunityStatus("Message non envoyé : " + formatError(result.error, "erreur"), true);
      return;
    }
    if (input) input.value = "";
    setText("omni-community-char-count", "0 / 500");
    communityReplyTo = null;
    show($("omni-community-reply-context"), false);
    await loadCommunityMessages();
  }

  function subscribeCommunityRealtime() {
    if (!session || communityChannel) return;
    communityChannel = supabase.channel("omni-community-" + session.user.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "omni_messages" }, async payload => {
        if (!activeChannelId || !payload.new || !payload.new.channel_id || payload.new.channel_id === activeChannelId) {
          await loadCommunityMessages();
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "omni_reactions" }, async () => {
        if (activeChannelId) await loadCommunityMessages();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "omni_notifications", filter: "user_id=eq." + session.user.id }, async () => {
        await Promise.all([loadNotifications(), loadFriends(), loadFriendChallenges()]);
      })
      .subscribe(status => {
        if (status === "SUBSCRIBED") setCommunityStatus("Connecté au flux communautaire temps réel.");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setCommunityStatus("Flux temps réel indisponible. Le bouton Actualiser reste disponible.", true);
      });
  }

  async function loadCommunityChannels() {
    const select = $("omni-community-channel");
    const result = await supabase.from("omni_channels")
      .select("id,slug,title,description,position")
      .eq("is_active", true)
      .order("position", { ascending: true });
    if (result.error) throw result.error;
    const channels = result.data || [];
    window.OMNI_COMMUNITY_CHANNELS = channels;
    select.replaceChildren();
    channels.forEach(channel => {
      const option = document.createElement("option");
      option.value = channel.id;
      option.textContent = channel.title;
      select.appendChild(option);
    });
    if (!channels.length) {
      activeChannelId = "";
      appendEmpty($("omni-community-messages"), "Aucun salon n’est disponible pour le moment.");
      return;
    }
    const selected = channels.find(channel => channel.id === activeChannelId) || channels[0];
    activeChannelId = selected.id;
    select.value = selected.id;
    setText("omni-community-channel-title", selected.title);
    setText("omni-community-channel-description", selected.description || "Discussions publiques et respectueuses.");
    await loadCommunityMessages();
  }

  async function loadFriends() {
    if (!session) return;
    const host = $("omni-friend-list");
    appendEmpty(host, "Chargement des amis…");
    const uid = session.user.id;
    const result = await supabase.from("omni_friend_requests")
      .select("id,requester_id,recipient_id,status,created_at")
      .or("requester_id.eq." + uid + ",recipient_id.eq." + uid)
      .order("created_at", { ascending: false })
      .limit(80);
    if (result.error) {
      appendEmpty(host, "Liste d’amis indisponible.");
      return;
    }
    const requests = result.data || [];
    const otherIds = requests.map(row => row.requester_id === uid ? row.recipient_id : row.requester_id);
    const profiles = await fetchProfiles(otherIds);
    currentFriends = requests.filter(row => row.status === "accepted").map(row => ({
      id: row.requester_id === uid ? row.recipient_id : row.requester_id,
      nickname: (profiles[row.requester_id === uid ? row.recipient_id : row.requester_id] || {}).nickname || "Ami OMNI"
    }));
    host.replaceChildren();
    const incoming = requests.filter(row => row.recipient_id === uid && row.status === "pending");
    const outgoing = requests.filter(row => row.requester_id === uid && row.status === "pending");
    if (!requests.length) appendEmpty(host, "Tu n’as pas encore d’ami OMNI. Cherche un pseudonyme public pour envoyer une demande.");
    incoming.forEach(row => {
      const profile = profiles[row.requester_id] || {};
      const card = document.createElement("article");
      card.className = "omni-social-result";
      const title = document.createElement("strong");
      title.textContent = (profile.avatar || "🤖") + " " + (profile.nickname || "Joueur OMNI") + " • demande reçue";
      card.appendChild(title);
      card.append(
        makeButton("Accepter", "music-btn", async () => {
          const update = await supabase.from("omni_friend_requests").update({ status: "accepted" }).eq("id", row.id);
          if (update.error) setCommunityStatus("Demande non acceptée : " + formatError(update.error, "erreur"), true);
          else { setCommunityStatus("✅ Demande acceptée."); await loadFriends(); }
        }),
        makeButton("Refuser", "omni-message-action", async () => {
          const update = await supabase.from("omni_friend_requests").update({ status: "declined" }).eq("id", row.id);
          if (update.error) setCommunityStatus("Impossible de refuser cette demande.", true);
          else loadFriends();
        })
      );
      host.appendChild(card);
    });
    currentFriends.forEach(friend => {
      const row = document.createElement("p");
      row.className = "omni-social-friend";
      row.textContent = "🤝 " + friend.nickname;
      host.appendChild(row);
    });
    outgoing.forEach(row => {
      const profile = profiles[row.recipient_id] || {};
      const p = document.createElement("p");
      p.className = "omni-social-pending";
      p.textContent = "⏳ Demande envoyée à " + (profile.nickname || "un membre");
      host.appendChild(p);
    });
    const friendSelect = $("omni-challenge-friend");
    if (friendSelect) {
      friendSelect.replaceChildren();
      if (!currentFriends.length) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "Ajoute d'abord un ami";
        friendSelect.appendChild(option);
      } else {
        currentFriends.forEach(friend => {
          const option = document.createElement("option");
          option.value = friend.id;
          option.textContent = friend.nickname;
          friendSelect.appendChild(option);
        });
      }
    }
    await loadFriendChallenges();
  }

  async function searchFriends(event) {
    event.preventDefault();
    const term = escapeIlike($("omni-friend-search") && $("omni-friend-search").value);
    const host = $("omni-friend-search-results");
    if (term.length < 2) {
      appendEmpty(host, "Entre au moins deux caractères.");
      return;
    }
    const result = await supabase.from("omni_profiles")
      .select("id,nickname,avatar")
      .eq("is_public", true)
      .ilike("nickname", term + "%")
      .neq("id", session.user.id)
      .limit(8);
    if (result.error) {
      appendEmpty(host, "Recherche indisponible.");
      return;
    }
    host.replaceChildren();
    const matches = result.data || [];
    if (!matches.length) {
      appendEmpty(host, "Aucun profil public trouvé pour ce pseudonyme.");
      return;
    }
    matches.forEach(profile => {
      const row = document.createElement("article");
      row.className = "omni-social-result";
      const label = document.createElement("strong");
      label.textContent = (profile.avatar || "🤖") + " " + profile.nickname;
      row.appendChild(label);
      row.appendChild(makeButton("Envoyer une demande", "music-btn", async () => {
        const sent = await supabase.from("omni_friend_requests").insert({
          requester_id: session.user.id,
          recipient_id: profile.id
        });
        if (sent.error) setCommunityStatus("Demande non envoyée : " + formatError(sent.error, "erreur"), true);
        else {
          setCommunityStatus("✅ Demande d’ami envoyée à " + profile.nickname + ".");
          await loadFriends();
        }
      }));
      host.appendChild(row);
    });
  }

  async function loadFriendChallenges() {
    const host = $("omni-friend-challenges");
    if (!session) return;
    const uid = session.user.id;
    const result = await supabase.from("omni_friend_challenges")
      .select("id,creator_id,opponent_id,game_id,title,target_score,status,created_at,ends_at")
      .or("creator_id.eq." + uid + ",opponent_id.eq." + uid)
      .order("created_at", { ascending: false })
      .limit(30);
    if (result.error) {
      appendEmpty(host, "Défis entre amis indisponibles.");
      return;
    }
    const rows = result.data || [];
    const profiles = await fetchProfiles(rows.map(row => row.creator_id === uid ? row.opponent_id : row.creator_id));
    host.replaceChildren();
    if (!rows.length) appendEmpty(host, "Aucun défi entre amis pour le moment.");
    rows.forEach(row => {
      const otherId = row.creator_id === uid ? row.opponent_id : row.creator_id;
      const profile = profiles[otherId] || {};
      const card = document.createElement("article");
      card.className = "omni-social-result";
      const title = document.createElement("strong");
      title.textContent = row.title + " • " + (profile.nickname || "Ami OMNI");
      const detail = document.createElement("p");
      detail.textContent = row.game_id + " • objectif " + Number(row.target_score).toLocaleString("fr-FR") + " • " + row.status;
      card.append(title, detail);
      if (row.opponent_id === uid && row.status === "pending") {
        card.append(
          makeButton("Accepter", "music-btn", async () => {
            const update = await supabase.from("omni_friend_challenges").update({ status: "accepted" }).eq("id", row.id);
            if (update.error) setCommunityStatus("Défi non accepté : " + formatError(update.error, "erreur"), true);
            else loadFriendChallenges();
          }),
          makeButton("Refuser", "omni-message-action", async () => {
            const update = await supabase.from("omni_friend_challenges").update({ status: "declined" }).eq("id", row.id);
            if (update.error) setCommunityStatus("Impossible de refuser ce défi.", true);
            else loadFriendChallenges();
          })
        );
      }
      host.appendChild(card);
    });
  }

  async function createFriendChallenge(event) {
    event.preventDefault();
    const opponent = $("omni-challenge-friend") && $("omni-challenge-friend").value;
    const game = $("omni-challenge-game") && $("omni-challenge-game").value;
    const target = Number($("omni-challenge-target") && $("omni-challenge-target").value);
    const validGames = ["pizza","snake","simon","memory","pong","2048","space","quiz"];
    if (!opponent || !validGames.includes(game) || !Number.isInteger(target) || target < 1 || target > 1000000000) {
      setCommunityStatus("Choisis un ami, un jeu et un objectif valide.", true);
      return;
    }
    const result = await supabase.from("omni_friend_challenges").insert({
      creator_id: session.user.id,
      opponent_id: opponent,
      game_id: game,
      title: "Défi " + game.toUpperCase(),
      target_score: target
    });
    if (result.error) setCommunityStatus("Défi non créé : " + formatError(result.error, "vérifie que vous êtes amis"), true);
    else {
      setCommunityStatus("✅ Défi envoyé à ton ami.");
      loadFriendChallenges();
    }
  }

  async function loadWeeklyChallenges() {
    const host = $("omni-weekly-challenges");
    const result = await supabase.from("omni_weekly_challenges")
      .select("id,slug,title,description,game_id,target_value,starts_at,ends_at")
      .eq("is_active", true)
      .gt("ends_at", new Date().toISOString())
      .order("ends_at", { ascending: true });
    if (result.error) {
      appendEmpty(host, "Défis hebdomadaires indisponibles.");
      return;
    }
    host.replaceChildren();
    const rows = result.data || [];
    if (!rows.length) appendEmpty(host, "Aucun défi hebdomadaire actif pour le moment.");
    for (const item of rows) {
      const membership = await supabase.from("omni_challenge_members")
        .select("challenge_id")
        .eq("challenge_id", item.id)
        .eq("user_id", session.user.id)
        .maybeSingle();
      const card = document.createElement("article");
      card.className = "omni-social-result";
      const title = document.createElement("strong");
      title.textContent = item.title;
      const detail = document.createElement("p");
      detail.textContent = item.description + " • fin " + formatTime(item.ends_at);
      card.append(title, detail);
      if (membership.data) {
        const joined = document.createElement("span");
        joined.className = "omni-social-joined";
        joined.textContent = "✓ Tu participes";
        card.appendChild(joined);
      } else {
        card.appendChild(makeButton("Rejoindre", "music-btn", async () => {
          const joined = await supabase.from("omni_challenge_members").insert({
            challenge_id: item.id,
            user_id: session.user.id
          });
          if (joined.error) setCommunityStatus("Impossible de rejoindre ce défi : " + formatError(joined.error, "erreur"), true);
          else loadWeeklyChallenges();
        }));
      }
      host.appendChild(card);
    }
  }

  async function loadEvents() {
    const host = $("omni-events-list");
    const result = await supabase.from("omni_events")
      .select("id,title,description,starts_at,ends_at")
      .eq("is_active", true)
      .gt("ends_at", new Date().toISOString())
      .order("starts_at", { ascending: true });
    if (result.error) {
      appendEmpty(host, "Événements indisponibles.");
      return;
    }
    host.replaceChildren();
    if (!result.data || !result.data.length) appendEmpty(host, "Aucun événement annoncé pour le moment. Les dates ne seront affichées que lorsqu’un événement réel sera programmé.");
    (result.data || []).forEach(item => {
      const card = document.createElement("article");
      card.className = "omni-social-result";
      const title = document.createElement("strong");
      title.textContent = item.title;
      const description = document.createElement("p");
      description.textContent = item.description + " • " + formatTime(item.starts_at);
      card.append(title, description);
      host.appendChild(card);
    });
  }

  async function loadBlockedUsers() {
    if (!session) return;
    const host = $("omni-blocked-list");
    const result = await supabase.from("omni_user_blocks")
      .select("blocked_id")
      .eq("blocker_id", session.user.id);
    if (result.error) {
      appendEmpty(host, "Liste des blocages indisponible.");
      return;
    }
    const ids = (result.data || []).map(row => row.blocked_id);
    const profiles = await fetchProfiles(ids);
    host.replaceChildren();
    if (!ids.length) appendEmpty(host, "Aucun membre bloqué.");
    ids.forEach(id => {
      const profile = profiles[id] || {};
      const row = document.createElement("article");
      row.className = "omni-social-result";
      const label = document.createElement("strong");
      label.textContent = (profile.nickname || "Membre OMNI");
      row.append(label, makeButton("Débloquer", "omni-message-action", async () => {
        const remove = await supabase.from("omni_user_blocks").delete().eq("blocker_id", session.user.id).eq("blocked_id", id);
        if (remove.error) setCommunityStatus("Déblocage impossible.", true);
        else { setCommunityStatus("Membre débloqué."); loadBlockedUsers(); }
      }));
      host.appendChild(row);
    });
  }

  async function loadModeration() {
    const flag = await supabase.rpc("omni_is_moderator");
    if (flag.error || flag.data !== true) {
      staffMode = false;
      show($("omni-moderation-panel"), false);
      return;
    }
    staffMode = true;
    show($("omni-moderation-panel"), true);
    const host = $("omni-moderation-reports");
    const result = await supabase.from("omni_reports")
      .select("id,reporter_id,reported_user_id,message_id,reason,details,status,created_at")
      .in("status", ["open","reviewing"])
      .order("created_at", { ascending: true })
      .limit(50);
    if (result.error) {
      appendEmpty(host, "Les signalements ne peuvent pas être chargés.");
      return;
    }
    const rows = result.data || [];
    const profiles = await fetchProfiles(rows.map(row => row.reported_user_id).filter(Boolean));
    host.replaceChildren();
    if (!rows.length) appendEmpty(host, "Aucun signalement en attente.");
    rows.forEach(report => {
      const card = document.createElement("article");
      card.className = "omni-social-result";
      const title = document.createElement("strong");
      title.textContent = "Signalement • " + report.reason + " • " + (profiles[report.reported_user_id] || {}).nickname;
      const detail = document.createElement("p");
      detail.textContent = report.details || "Aucun détail supplémentaire.";
      card.append(title, detail);
      if (report.message_id) {
        card.appendChild(makeButton("Masquer le message", "omni-message-action is-danger", async () => {
          const hidden = await supabase.from("omni_messages").update({ is_deleted: true }).eq("id", report.message_id);
          if (hidden.error) setCommunityStatus("Modération impossible : " + formatError(hidden.error, "erreur"), true);
          else { setCommunityStatus("Message masqué."); loadModeration(); loadCommunityMessages(); }
        }));
      }
      card.appendChild(makeButton("Prendre en charge", "music-btn", async () => {
        const updated = await supabase.from("omni_reports").update({ status: "reviewing" }).eq("id", report.id);
        if (updated.error) setCommunityStatus("Impossible de prendre ce signalement.", true);
        else loadModeration();
      }));
      card.appendChild(makeButton("Clôturer", "omni-message-action", async () => {
        const updated = await supabase.from("omni_reports").update({ status: "actioned" }).eq("id", report.id);
        if (updated.error) setCommunityStatus("Impossible de clôturer ce signalement.", true);
        else loadModeration();
      }));
      if (report.reported_user_id) {
        card.appendChild(makeButton("Suspendre 24 h", "omni-message-action is-danger", async () => {
          const until = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
          let suspended = await supabase.from("omni_member_suspensions").insert({
            user_id: report.reported_user_id,
            reason_code: "community_rules",
            suspended_until: until
          });
          if (suspended.error && String(suspended.error.code || "") === "23505") {
            suspended = await supabase.from("omni_member_suspensions")
              .update({ suspended_until: until, reason_code: "community_rules" })
              .eq("user_id", report.reported_user_id);
          }
          if (suspended.error) setCommunityStatus("Suspension non appliquée : " + formatError(suspended.error, "erreur"), true);
          else setCommunityStatus("Compte suspendu pour 24 heures.");
        }));
      }
      host.appendChild(card);
    });
  }

  async function loadCommunity() {
    if (!session || communityLoading) return;
    communityLoading = true;
    try {
      const ready = await supabase.rpc("omni_community_ready");
      if (ready.error) throw ready.error;
      communityReady = ready.data === true;
      renderAuthState(session);
      if (!communityReady) {
        setCommunityStatus("Les salons attendent la désignation d’un administrateur OMNI.");
        return;
      }
      await loadCommunityChannels();
      subscribeCommunityRealtime();
      await Promise.all([
        loadFriends(),
        loadWeeklyChallenges(),
        loadEvents(),
        loadModeration()
      ]);
    } catch (error) {
      setCommunityStatus("Communauté indisponible : " + formatError(error, "erreur inconnue"), true);
    } finally {
      communityLoading = false;
    }
  }

  function bindEvents() {
    $("omni-auth-google-btn")?.addEventListener("click", signInWithGoogle);
    $("omni-auth-password-toggle")?.addEventListener("click", () =>
      togglePasswordVisibility("omni-auth-password", "omni-auth-password-toggle")
    );
    $("omni-auth-password")?.addEventListener("input", updateAuthPasswordGuidance);
    $("omni-recovery-password-toggle")?.addEventListener("click", () =>
      togglePasswordVisibility("omni-recovery-password", "omni-recovery-password-toggle")
    );
    $("omni-auth-mode-signup")?.addEventListener("click", () => setAuthMode("signup"));
    $("omni-auth-mode-login")?.addEventListener("click", () => setAuthMode("login"));
    $("omni-auth-form")?.addEventListener("submit", submitAuthForm);
    $("omni-auth-reset-btn")?.addEventListener("click", requestPasswordReset);
    $("omni-recovery-submit")?.addEventListener("click", updatePassword);
    $("omni-profile-save")?.addEventListener("click", updatePublicProfileFromForm);
    $("omni-account-signout")?.addEventListener("click", signOut);
    $("omni-cloud-upload-btn")?.addEventListener("click", enableCloudFromLocal);
    $("omni-cloud-restore-btn")?.addEventListener("click", restoreCloudToLocal);
    $("omni-cloud-disable-btn")?.addEventListener("click", pauseCloudSync);
    $("omni-notifications-refresh")?.addEventListener("click", loadNotifications);
    $("omni-community-refresh")?.addEventListener("click", async () => {
      await loadCommunityMessages();
      await Promise.all([loadFriends(), loadWeeklyChallenges(), loadEvents(), loadNotifications()]);
    });
    $("omni-community-channel")?.addEventListener("change", async event => {
      const channel = (window.OMNI_COMMUNITY_CHANNELS || []).find(item => item.id === event.target.value);
      activeChannelId = event.target.value;
      if (channel) {
        setText("omni-community-channel-title", channel.title);
        setText("omni-community-channel-description", channel.description);
      }
      await loadCommunityMessages();
    });
    $("omni-community-message-form")?.addEventListener("submit", sendCommunityMessage);
    $("omni-community-message-input")?.addEventListener("input", event => {
      setText("omni-community-char-count", String(event.target.value.length) + " / 500");
    });
    $("omni-community-reply-cancel")?.addEventListener("click", () => {
      communityReplyTo = null;
      show($("omni-community-reply-context"), false);
    });
    $("omni-friend-search-form")?.addEventListener("submit", searchFriends);
    $("omni-friend-challenge-form")?.addEventListener("submit", createFriendChallenge);
    $("omni-blocks-refresh")?.addEventListener("click", loadBlockedUsers);
  }

  function wrapLocalSave() {
    const originalSave = window.sauvegarderDonnees;
    if (typeof originalSave !== "function" || originalSave.__omniCloudWrapped) return;
    const wrapped = function () {
      const result = originalSave.apply(this, arguments);
      if (result && syncEnabled && !syncBusy) queueCloudSave();
      return result;
    };
    wrapped.__omniCloudWrapped = true;
    window.sauvegarderDonnees = wrapped;
  }

  function wrapProfileSave() {
    const original = window.sauvegarderProfil;
    if (typeof original !== "function" || original.__omniCloudWrapped) return;
    const wrapped = function () {
      const result = original.apply(this, arguments);
      if (session) {
        const name = cleanNickname(window.OMNI_STATE && window.OMNI_STATE.username);
        if (name.length >= 2) supabase.from("omni_profiles").update({
          nickname: name,
          avatar: String(window.OMNI_STATE.userAvatar || "🤖").slice(0, 16),
          updated_at: new Date().toISOString()
        }).eq("id", session.user.id).then(response => {
          if (response.error) console.warn("OMNI public profile sync:", response.error);
        });
      }
      return result;
    };
    wrapped.__omniCloudWrapped = true;
    window.sauvegarderProfil = wrapped;
  }

  async function initialize() {
    bindEvents();
    renderGoogleOAuthState(false);
    setAuthMode("signup");
    if (!validConfig) {
      renderGoogleOAuthState(false, true);
      show($("omni-account-connection"), true);
      setAccountStatus("Compte cloud non configuré. Le stockage local et l’export restent disponibles.", true);
      setText("omni-account-connection", "NON CONFIGURÉ");
      return;
    }
    setText("omni-account-connection", "CONNEXION…");
    supabase = await clientPromise;
    if (!supabase) {
      renderGoogleOAuthState(false, true);
      setAccountStatus("Impossible de charger le service de compte. Vérifie ta connexion internet puis actualise OMNI.", true);
      setText("omni-account-connection", "SERVICE INDISPONIBLE");
      return;
    }
    await configureOAuthButtons();
    window.OMNI_SUPABASE_CLIENT = supabase;
    wrapLocalSave();
    wrapProfileSave();
    const auth = supabase.auth.onAuthStateChange((event, nextSession) => {
      Promise.resolve().then(() => handleSession(nextSession, event));
    });
    const current = await supabase.auth.getSession();
    if (current.error) setAccountStatus("Lecture de la session impossible : " + formatError(current.error, "erreur"), true);
    await handleSession(current.data && current.data.session, "INITIAL_SESSION");
    setText("omni-account-connection", session ? "COMPTE CONNECTÉ" : "SERVICE CONNECTÉ");
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && syncEnabled && session) syncLocalToCloud(true);
  });
  window.addEventListener("pagehide", () => {
    if (syncEnabled && session) syncLocalToCloud(true);
  });
  const switchTabOriginal = window.switchTab;
  if (typeof switchTabOriginal === "function") {
    window.switchTab = function (tabId) {
      const result = switchTabOriginal.apply(this, arguments);
      if (tabId === "community" && session) loadCommunity();
      return result;
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
