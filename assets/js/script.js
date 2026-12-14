let omniStorageWarningShown = false;

function omniWarnStorage(error) {
  if (omniStorageWarningShown) return;
  omniStorageWarningShown = true;
  console.warn("Le stockage local OMNI-APP est indisponible dans ce navigateur.", error || "");
}

function omniStorageGet(key, fallback = null) {
  try {
    const value = window.localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch (error) {
    omniWarnStorage(error);
    return fallback;
  }
}

function omniStorageSet(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
    return true;
  } catch (error) {
    omniWarnStorage(error);
    return false;
  }
}

function omniStorageRemove(key) {
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch (error) {
    omniWarnStorage(error);
    return false;
  }
}

const state = {
  username: "Joueur Cyber", userAvatar: "🤖", profileImage: "",
  profileGallery: [], unlockedProfileSlots: [],
  pizzas: 0, clickPower: 1, pizzasPerSec: 0, omniPoints: 0,
  pizzaClicks: 0,
  dailyContracts: null,
  premiumWheelUnlocked: false, activeWheelTheme: "classic",
  activeSkin: "🍕", unlockedSkins: ["🍕"],
  cardsCollection: {},
  activeEffect: "cyan", unlockedEffects: ["cyan"],
  activeTheme: "midnight", unlockedThemes: ["midnight"],
  unlockedAvatars: ["🤖"],
  discoveries: [],
  secrets: [], capsules: [], titleClicks: 0, matrixMode: false, raveMode: false, crtMode: false
};

// Pont contrôlé vers les modules OMNI chargés après le moteur principal.
window.OMNI_STATE = state;

let bonusHorsLigne = 0;
let dernierTickProduction = Date.now();
let dernierAutosaveAt = Date.now();
let productionFractionnaire = 0;
const OMNI_AUTOSAVE_INTERVAL = 15000;
const OMNI_MAX_PRODUCTION_SECONDS = 8 * 60 * 60;

function appliquerProductionEcoulee(instant = Date.now()) {
  const maintenant = Number.isFinite(instant) ? instant : Date.now();
  const ecoule = Math.max(0, Math.min(
    (maintenant - dernierTickProduction) / 1000,
    OMNI_MAX_PRODUCTION_SECONDS
  ));
  dernierTickProduction = maintenant;
  if (ecoule <= 0) return;

  state.playTimeSeconds = Math.max(0, Number(state.playTimeSeconds) || 0) + ecoule;
  const cadence = Math.max(0, Number(state.pizzasPerSec) || 0);
  if (cadence <= 0) return;

  const production = cadence * ecoule + productionFractionnaire;
  const gagne = Math.floor(production);
  productionFractionnaire = production - gagne;
  if (gagne > 0) {
    state.pizzas += gagne;
    rafraichirAffichagePizza();
  }
}

function chargerDonnees() {
  const save = omniStorageGet("omni_app_full_save");

  if (save) {
    try {
      const donnees = JSON.parse(save);
      const derniereSauvegarde = Number(donnees.lastSavedAt);
      const { offresBoutique, ...donneesEtat } = donnees;

      Object.assign(state, donneesEtat);

      // Vérifier les champs sauvegardés avant de les utiliser.
      if (!Array.isArray(state.secrets)) state.secrets = [];
      if (!Array.isArray(state.capsules)) state.capsules = [];
      if (!Array.isArray(state.unlockedSkins)) state.unlockedSkins = ["🍕"];
      if (!Array.isArray(state.unlockedEffects)) state.unlockedEffects = ["cyan"];
      if (!Array.isArray(state.unlockedThemes)) state.unlockedThemes = ["midnight"];
      if (!Array.isArray(state.unlockedAvatars)) state.unlockedAvatars = ["🤖"];
      if (!Array.isArray(state.discoveries)) state.discoveries = [];
      if (typeof state.profileImage !== "string" ||
          state.profileImage.length > 850000 ||
          !/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(state.profileImage)) {
        state.profileImage = "";
      }
      if (!Array.isArray(state.unlockedProfileSlots)) state.unlockedProfileSlots=[];
      const validProfileSlotIds=PROFILE_GALLERY_SLOTS.map(item=>item.id);
      state.unlockedProfileSlots=[...new Set(state.unlockedProfileSlots.filter(id=>validProfileSlotIds.includes(id)))];
      if (!Array.isArray(state.profileGallery)) state.profileGallery=[];
      if (state.profileImage && !state.profileGallery.some(photo=>photo && photo.data===state.profileImage)) {
        state.profileGallery.unshift({id:"profile-photo-legacy",name:"Photo de profil",data:state.profileImage});
      }
      if ((state.profileImage || state.profileGallery.length>0) && state.unlockedProfileSlots.length===0) {
        state.unlockedProfileSlots.push("profile-slot-1");
      }
      state.profileGallery=state.profileGallery
        .filter(photo=>photo && typeof photo.id==="string" && typeof photo.name==="string" &&
          typeof photo.data==="string" && photo.data.length<=850000 &&
          /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(photo.data))
        .slice(0,state.unlockedProfileSlots.length);
      if (state.profileImage && !state.profileGallery.some(photo=>photo.data===state.profileImage)) state.profileImage="";
      if (!Number.isSafeInteger(state.titleClicks) || state.titleClicks < 0 || state.titleClicks > 4) state.titleClicks = 0;
      if (typeof state.matrixMode !== "boolean") state.matrixMode = false;
      if (typeof state.raveMode !== "boolean") state.raveMode = false;
      if (typeof state.crtMode !== "boolean") state.crtMode = false;
      if (!Number.isSafeInteger(state.pizzaClicks) || state.pizzaClicks < 0) state.pizzaClicks = 0;
      if (typeof state.premiumWheelUnlocked !== "boolean") state.premiumWheelUnlocked = false;
      if (state.activeWheelTheme !== "classic" && state.activeWheelTheme !== "premium") state.activeWheelTheme = "classic";
      if (!state.premiumWheelUnlocked) state.activeWheelTheme = "classic";
      if (typeof state.userAvatar === "string" && AVATARS_LIST.some(item => item.id === state.userAvatar) &&
          !state.unlockedAvatars.includes(state.userAvatar)) state.unlockedAvatars.push(state.userAvatar);
      state.unlockedSkins = state.unlockedSkins.filter(id => SKINS_LIST.some(item => item.id === id));
      state.unlockedEffects = state.unlockedEffects.filter(id => EFFECTS_LIST.some(item => item.id === id));
      state.unlockedThemes = state.unlockedThemes.filter(id => THEMES_LIST.some(item => item.id === id));
      state.unlockedAvatars = state.unlockedAvatars.filter(id => AVATARS_LIST.some(item => item.id === id));
      state.discoveries = [...new Set(state.discoveries.filter(id => typeof id === "string" && /^[a-z0-9-]{1,48}$/.test(id)))];
      if (!state.unlockedSkins.includes("🍕")) state.unlockedSkins.unshift("🍕");
      if (!state.unlockedEffects.includes("cyan")) state.unlockedEffects.unshift("cyan");
      if (!state.unlockedThemes.includes("midnight")) state.unlockedThemes.unshift("midnight");
      if (!state.unlockedAvatars.includes("🤖")) state.unlockedAvatars.unshift("🤖");
      if (!state.unlockedSkins.includes(state.activeSkin)) state.activeSkin = "🍕";
      if (!state.unlockedEffects.includes(state.activeEffect)) state.activeEffect = "cyan";
      if (!state.unlockedThemes.includes(state.activeTheme)) state.activeTheme = "midnight";
      if (!state.unlockedAvatars.includes(state.userAvatar)) state.userAvatar = "🤖";
      const collectionSauvee = state.cardsCollection && typeof state.cardsCollection === "object" && !Array.isArray(state.cardsCollection)
        ? state.cardsCollection
        : {};
      const collectionValide = {};
      ["mini-bot-neon","renard-pixel","matrix-hacker","soucoupe-neon","dragon-cyber","pizza-quantique"].forEach(id => {
        const count = Number(collectionSauvee[id]);
        if (Number.isSafeInteger(count) && count > 0 && count <= 1000000) {
          collectionValide[id] = count;
        }
      });
      state.cardsCollection = collectionValide;

      ["pizzas", "clickPower", "pizzasPerSec", "omniPoints"].forEach(cle => {
        if (!Number.isFinite(state[cle]) || state[cle] < 0) {
          state[cle] = cle === "clickPower" ? 1 : 0;
        }
      });

      state.secrets = state.secrets
        .filter(texte => typeof texte === "string")
        .slice(0, 50);
      state.capsules = state.capsules
        .filter(capsule =>
          capsule &&
          typeof capsule.text === "string" &&
          Number.isFinite(capsule.unlockTime)
        )
        .slice(0, 50);

      // Production hors ligne plafonnée à 8 heures.
      if (
        Number.isFinite(derniereSauvegarde) &&
        derniereSauvegarde > 0 &&
        Date.now() > derniereSauvegarde &&
        state.pizzasPerSec > 0
      ) {
        const secondesAbsence = Math.min(
          (Date.now() - derniereSauvegarde) / 1000,
          8 * 60 * 60
        );
        bonusHorsLigne = Math.floor(state.pizzasPerSec * secondesAbsence);
        state.pizzas += bonusHorsLigne;
      }

      // Récupère les prix sauvegardés de la boutique
      if (Array.isArray(offresBoutique)) {
        offresBoutique.forEach(offreSauvee => {
          const offre = OFFRES_BOUTIQUE.find(
            item => item.id === offreSauvee.id
          );

          if (offre && Number.isFinite(offreSauvee.cost) && offreSauvee.cost > 0) {
            offre.cost = offreSauvee.cost;
          }
        });
      }
    } catch (erreur) {
      console.error("Erreur de chargement :", erreur);
    }
  }

  dernierTickProduction = Date.now();
  dernierAutosaveAt = dernierTickProduction;
  productionFractionnaire = 0;
  sauvegarderDonnees();
}


function sauvegarderDonnees() {
  try {
    state.lastSavedAt = Date.now();
    dernierAutosaveAt = state.lastSavedAt;
    const donnees = {
      ...state,
      offresBoutique: OFFRES_BOUTIQUE.map(item => ({
        id: item.id,
        cost: item.cost
      }))
    };

    const sauvegardeOK = omniStorageSet("omni_app_full_save", JSON.stringify(donnees));
    if (!sauvegardeOK) {
      const statut = document.getElementById("app-save-status");
      if (statut) statut.textContent = "⚠️ Sauvegarde indisponible : vérifie les réglages de stockage de ton navigateur.";
      return false;
    }
    return true;
  } catch (erreur) {
    console.warn("La sauvegarde locale OMNI-APP a échoué :", erreur);
    const statut = document.getElementById("app-save-status");
    if (statut) statut.textContent = "⚠️ Sauvegarde impossible : vérifie l'espace disponible du navigateur.";
    return false;
  }
}


const OMNI_BACKUP_FORMAT = "omni-app-backup";
const OMNI_BACKUP_VERSION = 1;
const OMNI_BACKUP_ROLLBACK_KEY = "omni_app_backup_before_import";

function validerEnveloppeSauvegardeOMNI(enveloppe) {
  if (
    !enveloppe ||
    typeof enveloppe !== "object" ||
    Array.isArray(enveloppe) ||
    enveloppe.format !== OMNI_BACKUP_FORMAT ||
    enveloppe.version !== OMNI_BACKUP_VERSION ||
    enveloppe.app !== "OMNI-APP"
  ) {
    throw new Error("Ce fichier n’est pas une sauvegarde OMNI-APP reconnue.");
  }

  const sauvegarde = enveloppe.save;
  const tableauxRequis = [
    "unlockedAvatars", "unlockedSkins", "unlockedEffects",
    "unlockedThemes", "discoveries", "secrets", "capsules",
    "profileGallery", "unlockedProfileSlots"
  ];
  if (
    !sauvegarde ||
    typeof sauvegarde !== "object" ||
    Array.isArray(sauvegarde) ||
    typeof sauvegarde.username !== "string" ||
    !Number.isFinite(Number(sauvegarde.pizzas)) ||
    Number(sauvegarde.pizzas) < 0 ||
    !Number.isFinite(Number(sauvegarde.omniPoints)) ||
    Number(sauvegarde.omniPoints) < 0 ||
    !tableauxRequis.every(cle => Array.isArray(sauvegarde[cle])) ||
    sauvegarde.profileGallery.length > 6
  ) {
    throw new Error("La sauvegarde est incomplète ou contient des données invalides.");
  }

  return sauvegarde;
}

function afficherStatutSauvegardeOMNI(message, erreur = false) {
  const statut = document.getElementById("omni-backup-status");
  if (!statut) return;
  statut.textContent = message;
  statut.classList.toggle("is-error", Boolean(erreur));
}

function exporterSauvegardeOMNI() {
  try {
    if (!sauvegarderDonnees()) {
      afficherStatutSauvegardeOMNI("⚠️ La sauvegarde locale a échoué. Vérifie l’espace disponible avant l’export.", true);
      return;
    }

    const sauvegardeBrute = omniStorageGet("omni_app_full_save");
    if (!sauvegardeBrute) {
      afficherStatutSauvegardeOMNI("⚠️ Aucune progression locale à exporter.", true);
      return;
    }

    const enveloppe = {
      format: OMNI_BACKUP_FORMAT,
      version: OMNI_BACKUP_VERSION,
      app: "OMNI-APP",
      exportedAt: new Date().toISOString(),
      save: JSON.parse(sauvegardeBrute)
    };
    const blob = new Blob([JSON.stringify(enveloppe, null, 2)], {
      type: "application/json;charset=utf-8"
    });
    const url = window.URL.createObjectURL(blob);
    const lien = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    lien.href = url;
    lien.download = `omni-app-sauvegarde-${date}.json`;
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);

    afficherStatutSauvegardeOMNI("✅ Sauvegarde téléchargée. Garde ce fichier dans un endroit sûr : il contient ta progression et les photos de ta galerie.");
  } catch (erreur) {
    console.warn("Export de sauvegarde OMNI impossible :", erreur);
    afficherStatutSauvegardeOMNI("⚠️ Impossible de créer le fichier de sauvegarde dans ce navigateur.", true);
  }
}

async function importerSauvegardeOMNI(event) {
  const champ = event && event.target;
  const fichier = champ && champ.files && champ.files[0];
  if (!fichier) return;

  try {
    if (fichier.size > 12 * 1024 * 1024) {
      throw new Error("Le fichier dépasse la limite de 12 Mo.");
    }

    const contenu = await fichier.text();
    const enveloppe = JSON.parse(contenu);
    const sauvegarde = validerEnveloppeSauvegardeOMNI(enveloppe);

    const confirmation = window.confirm(
      "Importer cette sauvegarde va remplacer la progression actuellement enregistrée sur cet appareil. La sauvegarde actuelle sera conservée pour permettre une annulation. Continuer ?"
    );
    if (!confirmation) return;

    const sauvegardeActuelle = omniStorageGet("omni_app_full_save");
    if (
      sauvegardeActuelle &&
      !omniStorageSet(OMNI_BACKUP_ROLLBACK_KEY, sauvegardeActuelle)
    ) {
      throw new Error("Impossible de conserver une copie de la progression actuelle. Rien n’a été remplacé.");
    }

    sauvegarde.lastSavedAt = Date.now();
    if (!omniStorageSet("omni_app_full_save", JSON.stringify(sauvegarde))) {
      throw new Error("Le navigateur n’a pas pu enregistrer cette sauvegarde. La progression actuelle est restée en place.");
    }

    afficherStatutSauvegardeOMNI("✅ Sauvegarde importée. OMNI-APP va recharger ta progression.");
    if (champ) champ.value = "";
    window.location.reload();
  } catch (erreur) {
    console.warn("Import de sauvegarde OMNI impossible :", erreur);
    afficherStatutSauvegardeOMNI(`⚠️ ${erreur.message || "Fichier invalide ou illisible."}`, true);
    if (champ) champ.value = "";
  }
}

function restaurerAvantImportOMNI() {
  const sauvegardePrecedente = omniStorageGet(OMNI_BACKUP_ROLLBACK_KEY);
  if (!sauvegardePrecedente) {
    afficherStatutSauvegardeOMNI("Aucune sauvegarde précédente à restaurer.", true);
    return;
  }

  const confirmation = window.confirm(
    "Restaurer la progression qui était présente juste avant le dernier import ? La progression importée sera remplacée."
  );
  if (!confirmation) return;

  if (!omniStorageSet("omni_app_full_save", sauvegardePrecedente)) {
    afficherStatutSauvegardeOMNI("⚠️ La restauration a échoué : le stockage local est indisponible.", true);
    return;
  }

  omniStorageRemove(OMNI_BACKUP_ROLLBACK_KEY);
  window.location.reload();
}

function actualiserBoutonRestaurationOMNI() {
  const bouton = document.getElementById("omni-backup-undo-btn");
  if (bouton) bouton.hidden = !omniStorageGet(OMNI_BACKUP_ROLLBACK_KEY);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", actualiserBoutonRestaurationOMNI, { once: true });
} else {
  actualiserBoutonRestaurationOMNI();
}


function reinitialiserTout() {
  const confirmation = confirm(
    "Attention ! Cette action efface uniquement la progression locale de cet appareil. La sauvegarde cloud de ton compte OMNI, si elle existe, reste intacte et pourra être restaurée ensuite. Continuer ?"
  );

  if (!confirmation) {
    return;
  }

  try {
    // Supprime uniquement la sauvegarde d'OMNI-APP
    const clesOMNI = [
      "omni_app_full_save",
      "omni_local_save_owner_v1",
      "omni_cloud_sync_enabled_v1",
      "omni_audio_preferences",
      "omni_simon_best_score",
      "omni_snake_best",
      "omni_memory_best_moves",
      "omni_memory_last_back_motif",
      "omni_reflex_best",
      "omni_2048_best",
      "omni_space_best",
      "omni_quiz_best",
      "omni_wheel_last_spin_date"
    ];
    const suppressionOK = clesOMNI.every(cle => omniStorageRemove(cle));
    if (!suppressionOK) {
      alert("Le navigateur n'autorise pas la suppression des données locales. Vérifie ses réglages et réessaie.");
      return;
    }

    // Recharge l'application avec les valeurs de départ
    window.location.reload();
  } catch (erreur) {
    console.error("Erreur lors de la réinitialisation :", erreur);
    alert("Impossible de réinitialiser OMNI-APP. Réessaie.");
  }
}


// MOTEUR AUDIO OMNI — SONS ORIGINAUX ET RADIO SYNTHÉTIQUE
let audioCtx = null;
let omniMasterGain = null;
let omniSfxGain = null;
let omniMusicGain = null;
let omniSfxEnabled = true;
let omniSfxVolume = 0.78;
let omniMusicVolume = 0.32;
let audioPreferencesLoaded = false;
let radioIsPlaying = false;
let radioTimer = null;
let radioStep = 0;
let radioNextStepAt = 0;
let radioStationIndex = 0;

const OMNI_RADIO_STATIONS = [
  { name:"NEON DRIVE", style:"Synthwave cinématique • 112 BPM", bpm:112, root:55,
    scale:[0,2,3,7,9,10,12,14], chords:[[0,3,7],[5,8,12],[3,7,10],[7,10,14]],
    bass:[0,5,3,7], melody:[0,2,4,7,4,2,5,7,0,2,4,9,7,5,4,2], lead:"triangle", bassWave:"sawtooth", drums:{kick:.7,snare:.28,hat:.23} },
  { name:"SPACE DREAMS", style:"Ambient spatial • 76 BPM", bpm:76, root:49,
    scale:[0,2,5,7,9,12,14,17], chords:[[0,4,7],[2,5,9],[5,9,12],[7,11,14]],
    bass:[0,2,5,7], melody:[0,null,2,null,4,null,7,null,5,null,4,null,2,null,0,null], lead:"sine", bassWave:"triangle", drums:{kick:.12,snare:0,hat:.08} },
  { name:"ARCADE RUSH", style:"Chiptune rétro • 132 BPM", bpm:132, root:65.41,
    scale:[0,2,4,7,9,12,14,16], chords:[[0,4,7],[7,11,14],[5,9,12],[3,7,10]],
    bass:[0,7,5,3], melody:[0,4,7,4,2,5,9,5,0,4,7,12,9,7,4,2], lead:"square", bassWave:"triangle", drums:{kick:.72,snare:.38,hat:.42} },
  { name:"RAVE CIRCUIT", style:"Electro rave • 128 BPM", bpm:128, root:73.42,
    scale:[0,2,3,6,7,9,10,12], chords:[[0,3,7],[3,6,10],[5,9,12],[7,10,14]],
    bass:[0,0,5,3], melody:[0,3,6,7,3,6,9,7,0,3,6,10,9,7,6,3], lead:"sawtooth", bassWave:"square", drums:{kick:1,snare:.82,hat:.68} },
  { name:"MIDNIGHT PULSE", style:"Deep house nocturne • 118 BPM", bpm:118, root:46.25,
    scale:[0,2,3,7,9,10,12,14], chords:[[0,3,7],[5,9,12],[3,7,10],[7,10,14]],
    bass:[0,0,5,3], melody:[0,null,3,5,7,null,5,3,0,null,3,7,9,null,7,5], lead:"sine", bassWave:"triangle", drums:{kick:.92,snare:.52,hat:.5} },
  { name:"QUANTUM BLOOM", style:"Future bass lumineux • 104 BPM", bpm:104, root:55,
    scale:[0,2,4,7,9,11,12,16], chords:[[0,4,7],[2,5,9],[7,11,14],[4,7,11]],
    bass:[0,2,7,4], melody:[0,4,7,9,7,4,2,4,0,4,9,12,11,9,7,4], lead:"triangle", bassWave:"sawtooth", drums:{kick:.68,snare:.32,hat:.34} }
];

function chargerPreferencesAudio() {
  if (audioPreferencesLoaded) return;
  audioPreferencesLoaded = true;
  try {
    const prefs = JSON.parse(omniStorageGet("omni_audio_preferences") || "{}");
    if (typeof prefs.sfxEnabled === "boolean") omniSfxEnabled = prefs.sfxEnabled;
    if (Number.isFinite(prefs.sfxVolume)) omniSfxVolume = Math.max(0,Math.min(1,prefs.sfxVolume));
    if (Number.isFinite(prefs.musicVolume)) omniMusicVolume = Math.max(0, Math.min(.6, prefs.musicVolume));
    if (Number.isInteger(prefs.station) && prefs.station >= 0 && prefs.station < OMNI_RADIO_STATIONS.length) {
      radioStationIndex = prefs.station;
    }
  } catch (error) {
    console.warn("Préférences audio indisponibles :", error);
  }
}

function sauvegarderPreferencesAudio() {
  try {
    omniStorageSet("omni_audio_preferences", JSON.stringify({
      sfxEnabled: omniSfxEnabled, sfxVolume: omniSfxVolume, musicVolume: omniMusicVolume, station: radioStationIndex
    }));
  } catch (error) {
    console.warn("Impossible de sauvegarder les préférences audio :", error);
  }
}

function initAudio() {
  chargerPreferencesAudio();
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
      omniMasterGain = audioCtx.createGain();
      omniSfxGain = audioCtx.createGain();
      omniMusicGain = audioCtx.createGain();
      omniSfxGain.connect(omniMasterGain);
      omniMusicGain.connect(omniMasterGain);
      omniMasterGain.connect(audioCtx.destination);
      omniMasterGain.gain.value = .82;
      appliquerVolumesAudio();
    }
    if (audioCtx.state === "suspended") {
      const resumed = audioCtx.resume();
      if (resumed && typeof resumed.catch === "function") resumed.catch(() => {});
    }
    return true;
  } catch (error) {
    console.warn("Le moteur audio OMNI n'est pas disponible :", error);
    return false;
  }
}

function appliquerVolumesAudio() {
  if (!audioCtx || !omniSfxGain || !omniMusicGain) return;
  const now = audioCtx.currentTime;
  omniSfxGain.gain.setTargetAtTime(omniSfxEnabled ? omniSfxVolume : .0001, now, .035);
  omniMusicGain.gain.setTargetAtTime(radioIsPlaying ? omniMusicVolume : .0001, now, .09);
}

function jouerOscillateur(freq, duration, volume, wave="sine", destination=null, when=null, endFreq=null) {
  if (!audioCtx && !initAudio()) return;
  if (!audioCtx) return;
  const start = Number.isFinite(when) ? when : audioCtx.currentTime;
  const length = Math.max(.035, duration);
  const osc = audioCtx.createOscillator();
  const env = audioCtx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(Math.max(1, freq), start);
  if (Number.isFinite(endFreq) && endFreq > 0 && endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, start + length);
  }
  env.gain.setValueAtTime(.0001, start);
  env.gain.linearRampToValueAtTime(Math.max(.0001, volume), start + Math.min(.018, length * .35));
  env.gain.exponentialRampToValueAtTime(.0001, start + length);
  osc.connect(env);
  env.connect(destination || omniSfxGain || audioCtx.destination);
  osc.start(start);
  osc.stop(start + length + .025);
}

function jouerNote(freq, duration=.08, vol=.1) {
  if (!omniSfxEnabled) return;
  jouerOscillateur(freq, duration, Math.min(.12, vol), "sine", omniSfxGain);
}

function jouerEffetSonore(type="click") {
  if (!omniSfxEnabled || !initAudio() || !audioCtx) return;
  const now = audioCtx.currentTime;
  const patterns = {
    click:[[740,.045,.025,"sine",0]],
    nav:[[540,.06,.025,"sine",0],[820,.07,.018,"triangle",.045]],
    pizza:[[430,.055,.045,"triangle",0],[690,.07,.025,"sine",.045]],
    purchase:[[590,.08,.035,"triangle",0],[790,.09,.035,"sine",.075],[1040,.12,.025,"sine",.15]],
    success:[[523,.12,.04,"sine",0],[659,.13,.04,"sine",.09],[784,.18,.035,"triangle",.18]],
    error:[[290,.12,.04,"triangle",0],[210,.17,.035,"sawtooth",.1]],
    booster:[[310,.1,.035,"triangle",0],[420,.1,.04,"triangle",.09],[620,.13,.045,"sine",.18],[880,.2,.035,"sine",.3]],
    legendary:[[392,.18,.05,"sine",0],[523,.2,.05,"sine",.12],[659,.22,.05,"triangle",.24],[784,.28,.05,"sine",.37],[1046,.42,.035,"sine",.52]],
    flip:[[530,.055,.025,"triangle",0],[760,.06,.018,"sine",.035]],
    match:[[660,.09,.035,"sine",0],[880,.13,.04,"triangle",.08]],
    bubble:[[360,.055,.045,"sine",0,210]],
    coin:[[700,.07,.035,"sine",0],[1050,.11,.035,"sine",.07]],
    bounce:[[240,.055,.025,"triangle",0],[480,.06,.018,"sine",.025]],
    merge:[[460,.07,.025,"triangle",0],[690,.09,.035,"sine",.05],[920,.12,.03,"sine",.12]],
    tile:[[390,.045,.018,"sine",0]],
    tap:[[420,.04,.025,"triangle",0]],
    signal:[[880,.16,.04,"sine",0],[1175,.18,.025,"sine",.1]],
    start:[[330,.09,.03,"triangle",0],[494,.12,.03,"sine",.09]],
    crash:[[260,.17,.045,"sawtooth",0,95],[160,.2,.025,"triangle",.08,70]],
    win:[[523,.13,.035,"sine",0],[659,.13,.04,"sine",.11],[784,.18,.04,"triangle",.22],[1046,.3,.035,"sine",.36]],
    wheel:[[260,.09,.022,"sawtooth",0,500],[420,.1,.028,"triangle",.1,720],[620,.14,.025,"sine",.2,1000]],
    raveOn:[[392,.09,.022,"sawtooth",0],[587,.11,.026,"square",.065],[784,.13,.025,"triangle",.13],[1175,.18,.018,"sine",.22],[1568,.22,.012,"triangle",.34]],
    raveOff:[[880,.075,.018,"sine",0],[659,.11,.02,"triangle",.07],[494,.19,.016,"sine",.16]],
    crt:[[180,.07,.025,"square",0],[420,.09,.022,"triangle",.06]],
    matrix:[[520,.055,.018,"square",0,1600],[1040,.045,.018,"square",.055,520],[1560,.05,.014,"triangle",.11,780],[2080,.075,.012,"sine",.17,1040]],
    whoosh:[[520,.18,.028,"sawtooth",0,120]],
    open:[[460,.1,.03,"sine",0],[690,.13,.025,"triangle",.1]],
    paint:[[520,.045,.035,"triangle",0],[780,.055,.018,"sine",.025]],
    brush:[[540,.11,.028,"sawtooth",0,260]],
    message:[[660,.06,.025,"sine",0],[880,.075,.024,"triangle",.055]],
    delete:[[340,.07,.03,"triangle",0,190],[210,.1,.02,"sine",.055]],
    choice:[[490,.08,.025,"triangle",0],[620,.1,.03,"sine",.075]],
    equip:[[540,.08,.03,"sine",0],[760,.11,.035,"triangle",.075],[980,.14,.025,"sine",.16]]
  };
  if (type.startsWith("simon-")) {
    const n = [392,494,587,784][(Number(type.split("-")[1]) || 0) % 4];
    jouerOscillateur(n,.16,.035,"sine",omniSfxGain,now);
    return;
  }
  (patterns[type] || patterns.click).forEach(note => {
    jouerOscillateur(note[0],note[1],Math.min(.12,note[2]*2.1),note[3],omniSfxGain,now+note[4],note[5]);
  });
}

function actualiserInterfaceRadio() {
  const station = OMNI_RADIO_STATIONS[radioStationIndex] || OMNI_RADIO_STATIONS[0];
  const nom = document.getElementById("radio-current-station");
  const style = document.getElementById("radio-current-style");
  const play = document.getElementById("radio-play-btn");
  const status = document.getElementById("radio-status");
  const visualizer = document.getElementById("omni-radio-visualizer");
  const select = document.getElementById("radio-station-select");
  const volume = document.getElementById("radio-volume");
  const volumeValue = document.getElementById("radio-volume-value");
  const sfx = document.getElementById("omni-sfx-toggle-btn");
  const sfxVolume = document.getElementById("radio-sfx-volume");
  const sfxVolumeValue = document.getElementById("radio-sfx-volume-value");
  if (nom) nom.textContent = station.name;
  if (style) style.textContent = station.style + (radioIsPlaying ? " • EN DIRECT" : " • En pause");
  if (play) {
    play.textContent = radioIsPlaying ? "Ⅱ" : "▶";
    play.setAttribute("aria-label",radioIsPlaying ? "Mettre la radio en pause" : "Lancer la radio");
  }
  if (status) status.textContent = radioIsPlaying
    ? "DIFFUSION EN DIRECT — " + station.name
    : "RADIO EN VEILLE — Appuie sur lecture pour lancer la musique.";
  if (visualizer) visualizer.classList.toggle("is-playing",radioIsPlaying);
  if (select) select.value = String(radioStationIndex);
  if (volume) volume.value = String(Math.round(omniMusicVolume*100));
  if (volumeValue) volumeValue.textContent = Math.round(omniMusicVolume*100)+"%";
  if (sfx) {
    sfx.textContent = omniSfxEnabled ? "🔊 SONS ON" : "🔇 SONS OFF";
    sfx.setAttribute("aria-pressed",String(omniSfxEnabled));
  }
  if (sfxVolume) sfxVolume.value = String(Math.round(omniSfxVolume*100));
  if (sfxVolumeValue) sfxVolumeValue.textContent = Math.round(omniSfxVolume*100)+"%";
}

function programmerNoteRadio(freq,duration,volume,wave,when,endFreq=null) {
  if (!audioCtx || !omniMusicGain) return;
  jouerOscillateur(freq,duration,Math.min(.085,volume*2.4),wave,omniMusicGain,when,endFreq);
}

let radioNoiseBuffer = null;
function obtenirBruitRadio() {
  if (!audioCtx) return null;
  if (radioNoiseBuffer) return radioNoiseBuffer;
  const taille = Math.max(256, Math.floor(audioCtx.sampleRate * .28));
  radioNoiseBuffer = audioCtx.createBuffer(1, taille, audioCtx.sampleRate);
  const donnees = radioNoiseBuffer.getChannelData(0);
  for (let i=0;i<taille;i++) donnees[i] = (Math.random()*2-1) * (1-i/taille);
  return radioNoiseBuffer;
}

function programmerKickRadio(when,intensite=.7) {
  if (!audioCtx || !omniMusicGain) return;
  const oscillateur = audioCtx.createOscillator();
  const enveloppe = audioCtx.createGain();
  oscillateur.type = "sine";
  oscillateur.frequency.setValueAtTime(118,when);
  oscillateur.frequency.exponentialRampToValueAtTime(43,when+.145);
  enveloppe.gain.setValueAtTime(.0001,when);
  enveloppe.gain.linearRampToValueAtTime(.105*intensite,when+.006);
  enveloppe.gain.exponentialRampToValueAtTime(.0001,when+.19);
  oscillateur.connect(enveloppe);
  enveloppe.connect(omniMusicGain);
  oscillateur.start(when);
  oscillateur.stop(when+.205);
}

function programmerBruitRadio(when,duree,volume,filtre="highpass",frequence=6500) {
  if (!audioCtx || !omniMusicGain) return;
  const buffer = obtenirBruitRadio();
  if (!buffer) return;
  const source = audioCtx.createBufferSource();
  const filter = audioCtx.createBiquadFilter();
  const enveloppe = audioCtx.createGain();
  source.buffer = buffer;
  filter.type = filtre;
  filter.frequency.setValueAtTime(frequence,when);
  filter.Q.setValueAtTime(.7,when);
  enveloppe.gain.setValueAtTime(.0001,when);
  enveloppe.gain.linearRampToValueAtTime(Math.max(.0001,volume),when+.004);
  enveloppe.gain.exponentialRampToValueAtTime(.0001,when+duree);
  source.connect(filter);
  filter.connect(enveloppe);
  enveloppe.connect(omniMusicGain);
  source.start(when);
  source.stop(when+duree+.012);
}

function programmerPasRadio(station,step,when) {
  const position = step % 64;
  const bar = Math.floor(position/16) % station.chords.length;
  const beat = position % 16;
  const root = station.root;
  const stepDuration = 60 / station.bpm / 4;
  const drums = station.drums || {};

  if (beat===0 || beat===8) {
    station.chords[bar].forEach((interval,index) => {
      const freq = root*4*Math.pow(2,interval/12);
      programmerNoteRadio(freq,1.15,index===0?.014:.009,"sine",when);
    });
  }

  if (beat%4===0) {
    const bass = station.bass[bar] || 0;
    const freq = root*2*Math.pow(2,bass/12);
    programmerNoteRadio(freq,.26,.034,station.bassWave,when,freq*.985);
    if (drums.kick>0) programmerKickRadio(when,drums.kick);
  }

  if ((beat===4 || beat===12) && drums.snare>0) {
    programmerBruitRadio(when,.105,.032*drums.snare,"bandpass",1750);
    programmerNoteRadio(185,.085,.012*drums.snare,"triangle",when,115);
  }

  if (beat%2===0 && drums.hat>0) {
    programmerBruitRadio(when,.035,.017*drums.hat,"highpass",7800);
  }

  const melody = station.melody[beat];
  if (melody!==null && melody!==undefined) {
    const degree = station.scale[melody%station.scale.length];
    const freq = root*8*Math.pow(2,degree/12);
    programmerNoteRadio(freq,station.lead==="square"?.075:.12,station.lead==="square"?.009:.016,station.lead,when);
  }

  if (station.name==="RAVE CIRCUIT" && (beat===2 || beat===6 || beat===10 || beat===14)) {
    programmerNoteRadio(root*16,.045,.009,"square",when,root*20);
  }
  if (station.name==="QUANTUM BLOOM" && (beat===6 || beat===14)) {
    const shimmer = root*16*Math.pow(2,station.scale[(bar+2)%station.scale.length]/12);
    programmerNoteRadio(shimmer,.19,.012,"sine",when);
  }
  return stepDuration;
}

function programmerBoucleRadio() {
  if (!radioIsPlaying || !audioCtx) return;
  const station = OMNI_RADIO_STATIONS[radioStationIndex];
  const horizon = audioCtx.currentTime+.22;
  let guard = 0;
  while (radioNextStepAt<horizon && guard<12) {
    radioNextStepAt += programmerPasRadio(station,radioStep,radioNextStepAt);
    radioStep++;
    guard++;
  }
}

function lancerRadioCyber() {
  if (!initAudio()) {
    const status = document.getElementById("radio-status");
    if (status) status.textContent = "Audio indisponible dans ce navigateur.";
    return;
  }
  radioIsPlaying = true;
  appliquerVolumesAudio();
  radioStep = 0;
  radioNextStepAt = audioCtx.currentTime+.06;
  if (radioTimer!==null) clearInterval(radioTimer);
  programmerBoucleRadio();
  radioTimer = setInterval(programmerBoucleRadio,70);
  actualiserInterfaceRadio();
}

function mettreRadioEnPause() {
  radioIsPlaying = false;
  if (radioTimer!==null) clearInterval(radioTimer);
  radioTimer = null;
  appliquerVolumesAudio();
  actualiserInterfaceRadio();
}

function toggleCyberRadioPlayback() {
  if (radioIsPlaying) mettreRadioEnPause();
  else lancerRadioCyber();
}

function changerStationRadio(value) {
  const index = Number(value);
  if (!Number.isInteger(index) || index<0 || index>=OMNI_RADIO_STATIONS.length) return;
  radioStationIndex = index;
  jouerEffetSonore("open");
  sauvegarderPreferencesAudio();
  if (radioIsPlaying) {
    mettreRadioEnPause();
    lancerRadioCyber();
  } else actualiserInterfaceRadio();
}

function modifierVolumeRadio(value) {
  const volume = Number(value);
  if (!Number.isFinite(volume)) return;
  omniMusicVolume = Math.max(0,Math.min(.6,volume/100));
  appliquerVolumesAudio();
  sauvegarderPreferencesAudio();
  actualiserInterfaceRadio();
}

function modifierVolumeEffets(value) {
  const volume = Number(value);
  if (!Number.isFinite(volume)) return;
  omniSfxVolume = Math.max(0,Math.min(1,volume/100));
  appliquerVolumesAudio();
  sauvegarderPreferencesAudio();
  actualiserInterfaceRadio();
}

function toggleCyberRadioPanel() {
  const panel = document.getElementById("omni-radio-settings");
  const button = document.getElementById("omni-radio-settings-btn");
  if (!panel) return;
  panel.hidden = !panel.hidden;
  if (button) button.setAttribute("aria-expanded",String(!panel.hidden));
  jouerEffetSonore("click");
}

function toggleSoundEffects() {
  omniSfxEnabled = !omniSfxEnabled;
  appliquerVolumesAudio();
  sauvegarderPreferencesAudio();
  actualiserInterfaceRadio();
  if (omniSfxEnabled) jouerEffetSonore("success");
}

window.addEventListener("click",initAudio,{once:true});
window.addEventListener("touchstart",initAudio,{once:true,passive:true});
// MATRIX / RAVE / CRT — moteurs visuels pilotés par les préférences locales.
let matrixCanvas, matrixCtx, matrixInterval = null;
let matrixLastFrameAt = 0;
let matrixDrops = [];
let matrixColumnSpeeds = [];
let matrixColumnLengths = [];
let matrixColumnWidth = 17;
let matrixFontSize = 14;
let matrixSpeedMultiplier = .9;
let matrixConfigKey = "";
let raveEmojiInterval = null;
const matrixChars = "01アイウエオカキクケコサシスセソナニヌネノハヒフヘホマミムメモヤユヨラリルレロワABCDEFGHIJKLMNOPQRSTUVWXYZ";

function omniVisualPreference(name, fallback) {
  const root = document.documentElement;
  const value = root && root.dataset ? root.dataset[name] : "";
  return typeof value === "string" && value ? value : fallback;
}

function omniMotionAllowed() {
  const manual = Boolean(document.body && document.body.classList.contains("omni-reduce-motion"));
  let system = false;
  try {
    system = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  } catch (error) {
    system = false;
  }
  return !manual && !system;
}

function omniAmbienceVisible() {
  return !document.hidden &&
    !(document.body && document.body.classList.contains("omni-hide-ambience"));
}

function omniVisualEffectsAllowed() {
  return omniAmbienceVisible() && omniMotionAllowed();
}

function getMatrixConfiguration() {
  const density = omniVisualPreference("omniMatrixDensity", "normal");
  const speed = omniVisualPreference("omniMatrixSpeed", "normal");
  const densityOptions = {
    sparse: { column: 27, font: 14, trail: 2 },
    normal: { column: 17, font: 14, trail: 3 },
    dense: { column: 12, font: 12, trail: 4 }
  };
  const speedOptions = { calm: .52, normal: .9, fast: 1.28 };
  return {
    density: densityOptions[density] ? density : "normal",
    speed: speedOptions[speed] ? speed : "normal",
    ...(densityOptions[density] || densityOptions.normal),
    multiplier: speedOptions[speed] || speedOptions.normal
  };
}

function getRaveConfiguration() {
  const intensity = omniVisualPreference("omniRaveIntensity", "balanced");
  const options = {
    soft: { interval: 1180, limit: 9, duration: [7.2, 9.2], opacity: [.28, .5], size: [15, 21] },
    balanced: { interval: 820, limit: 16, duration: [6.4, 8.3], opacity: [.38, .68], size: [17, 26] },
    vivid: { interval: 650, limit: 22, duration: [6.2, 8.1], opacity: [.48, .76], size: [19, 29] }
  };
  return options[intensity] || options.balanced;
}

function dessinerFondMatrixStatique() {
  if (!matrixCtx || !matrixCanvas || !omniAmbienceVisible()) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  matrixCtx.clearRect(0, 0, width, height);
  matrixCtx.font = matrixFontSize + "px monospace";
  matrixCtx.textAlign = "center";
  matrixCtx.shadowBlur = 0;
  for (let column = 0; column < matrixDrops.length; column++) {
    const x = column * matrixColumnWidth + matrixColumnWidth / 2;
    const startY = 3 + Math.random() * Math.max(1, height / matrixFontSize - 3);
    const count = 4 + Math.floor(Math.random() * 7);
    for (let row = 0; row < count; row++) {
      const y = startY * matrixFontSize - row * matrixFontSize;
      const symbol = matrixChars.charAt(Math.floor(Math.random() * matrixChars.length));
      matrixCtx.globalAlpha = Math.max(.15, .82 - row * .08);
      matrixCtx.fillStyle = row === 0 ? "#d5ffe2" : row < 3 ? "#39ff83" : "#10a64e";
      matrixCtx.shadowColor = row === 0 ? "#baffd0" : "#00e85c";
      matrixCtx.shadowBlur = row === 0 ? 8 : 2;
      matrixCtx.fillText(symbol, x, y);
    }
  }
  matrixCtx.globalAlpha = 1;
  matrixCtx.shadowBlur = 0;
  matrixCtx.textAlign = "start";
}

function initMatrixEngine(force = false) {
  matrixCanvas = document.getElementById("matrix-canvas");
  if (!matrixCanvas) return false;
  matrixCtx = matrixCanvas.getContext("2d");
  if (!matrixCtx) return false;

  const config = getMatrixConfiguration();
  const nextConfigKey = config.density + ":" + config.speed;
  if (!force && matrixCanvas.width && matrixConfigKey === nextConfigKey) return true;
  matrixConfigKey = nextConfigKey;
  matrixColumnWidth = config.column;
  matrixFontSize = config.font;
  matrixSpeedMultiplier = config.multiplier;

  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, config.density === "dense" ? 1.2 : 1.5);
  matrixCanvas.width = Math.floor(width * pixelRatio);
  matrixCanvas.height = Math.floor(height * pixelRatio);
  matrixCanvas.style.width = width + "px";
  matrixCanvas.style.height = height + "px";
  matrixCtx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  const columns = Math.ceil(width / matrixColumnWidth);
  matrixDrops = [];
  matrixColumnSpeeds = [];
  matrixColumnLengths = [];
  for (let i = 0; i < columns; i++) {
    matrixDrops[i] = Math.floor(Math.random() * -48);
    matrixColumnSpeeds[i] = (.55 + Math.random() * .8) * matrixSpeedMultiplier;
    matrixColumnLengths[i] = 12 + Math.floor(Math.random() * 26);
  }
  matrixLastFrameAt = 0;
  return true;
}

function drawMatrixFrame(timestamp = performance.now()) {
  matrixInterval = null;
  if (!state.matrixMode || !matrixCtx || !omniVisualEffectsAllowed()) return;

  if (timestamp - matrixLastFrameAt < 32) {
    matrixInterval = requestAnimationFrame(drawMatrixFrame);
    return;
  }
  const delta = matrixLastFrameAt
    ? Math.min((timestamp - matrixLastFrameAt) / 33.333, 2)
    : 1;
  matrixLastFrameAt = timestamp;

  const width = window.innerWidth;
  const height = window.innerHeight;
  matrixCtx.fillStyle = "rgba(0,4,2,.15)";
  matrixCtx.fillRect(0, 0, width, height);
  matrixCtx.font = matrixFontSize + "px monospace";
  matrixCtx.textAlign = "center";

  const config = getMatrixConfiguration();
  const trailCount = config.trail;
  for (let i = 0; i < matrixDrops.length; i++) {
    const x = i * matrixColumnWidth + matrixColumnWidth / 2;
    const y = matrixDrops[i] * matrixFontSize;
    const length = matrixColumnLengths[i] || 20;
    const symbol = matrixChars.charAt(Math.floor(Math.random() * matrixChars.length));

    matrixCtx.shadowBlur = 0;
    matrixCtx.fillStyle = "rgba(0,150,65,.4)";
    matrixCtx.fillText(symbol, x, y - length * matrixFontSize);
    matrixCtx.shadowColor = "#00ff70";
    matrixCtx.shadowBlur = 8;
    matrixCtx.fillStyle = "#b9ffd0";
    matrixCtx.fillText(symbol, x, y);
    matrixCtx.shadowBlur = 0;

    matrixCtx.fillStyle = "rgba(20,255,115,.72)";
    for (let trail = 1; trail <= trailCount; trail++) {
      matrixCtx.globalAlpha = .68 / trail;
      matrixCtx.fillText(
        matrixChars.charAt(Math.floor(Math.random() * matrixChars.length)),
        x,
        y - trail * matrixFontSize
      );
    }
    matrixCtx.globalAlpha = 1;

    if (y > height + length * matrixFontSize && Math.random() > .975) {
      matrixDrops[i] = -Math.random() * 28;
      matrixColumnSpeeds[i] = (.55 + Math.random() * .8) * matrixSpeedMultiplier;
      matrixColumnLengths[i] = 12 + Math.floor(Math.random() * 26);
    } else {
      matrixDrops[i] += matrixColumnSpeeds[i] * delta;
    }
  }
  matrixCtx.textAlign = "start";
  matrixInterval = requestAnimationFrame(drawMatrixFrame);
}

function setMatrixButtonState() {
  const button = document.getElementById("matrix-toggle-btn");
  if (!button) return;
  button.textContent = state.matrixMode ? "🟢 Mode Matrix : ON" : "🟢 Mode Matrix : OFF";
  button.setAttribute("aria-pressed", String(state.matrixMode));
}

function toggleMatrix() {
  jouerEffetSonore("matrix");
  state.matrixMode = !state.matrixMode;
  document.body.classList.toggle("matrix-mode", state.matrixMode);
  setMatrixButtonState();
  if (state.matrixMode) {
    initMatrixEngine(true);
    synchroniserEffetsAmbiants();
    if (!omniVisualEffectsAllowed() && omniAmbienceVisible()) dessinerFondMatrixStatique();
  } else {
    if (matrixInterval !== null) cancelAnimationFrame(matrixInterval);
    matrixInterval = null;
    if (matrixCtx && matrixCanvas) matrixCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
  sauvegarderDonnees();
}

function compterClicsTitre() {
  jouerEffetSonore("click");
  if (!Number.isSafeInteger(state.titleClicks) || state.titleClicks < 0 || state.titleClicks > 4) {
    state.titleClicks = 0;
  }
  state.titleClicks += 1;
  if (state.titleClicks >= 5) {
    state.titleClicks = 0;
    enregistrerDecouverte("matrix-hacker");
    toggleMatrix();
  }
}

function creerParticuleRave() {
  if (!state.raveMode || !omniVisualEffectsAllowed()) return;
  const container = document.getElementById("rave-emoji-container");
  if (!container) return;

  const symbols = ["✦", "✧", "⚡", "♫", "◆", "✺", "💠", "★", "♬", "◇", "✷", "❖"];
  const colors = ["#a5f3fc", "#c4b5fd", "#f0abfc", "#86efac", "#fde68a"];
  const particle = document.createElement("span");
  const kinds = ["rave-particle-fall", "rave-particle-drift", "rave-particle-orbit"];
  const config = getRaveConfiguration();
  const duration = config.duration[0] + Math.random() * (config.duration[1] - config.duration[0]);
  const size = config.size[0] + Math.random() * (config.size[1] - config.size[0]);
  const opacity = config.opacity[0] + Math.random() * (config.opacity[1] - config.opacity[0]);

  particle.className = "rave-emoji " + kinds[Math.floor(Math.random() * kinds.length)];
  particle.textContent = symbols[Math.floor(Math.random() * symbols.length)];
  particle.style.setProperty("--rave-x", (4 + Math.random() * 92) + "vw");
  particle.style.setProperty("--rave-y", (-8 - Math.random() * 25) + "vh");
  particle.style.setProperty("--rave-duration", duration.toFixed(2) + "s");
  particle.style.setProperty("--rave-delay", (Math.random() * .35).toFixed(2) + "s");
  particle.style.setProperty("--rave-size", size.toFixed(0) + "px");
  particle.style.setProperty("--rave-drift", (12 + Math.random() * 54).toFixed(0) + "px");
  particle.style.setProperty("--rave-color", colors[Math.floor(Math.random() * colors.length)]);
  particle.style.opacity = String(opacity);

  while (container.childElementCount >= config.limit) {
    container.firstElementChild?.remove();
  }
  container.appendChild(particle);
  particle.addEventListener("animationend", () => particle.remove(), { once: true });
  window.setTimeout(() => particle.remove(), Math.ceil((duration + 1) * 1000));
}

function setRaveButtonState() {
  const button = document.getElementById("rave-btn");
  if (!button) return;
  button.textContent = state.raveMode ? "🟣 Mode Rave : ON" : "🔴 Mode Rave : OFF";
  button.setAttribute("aria-pressed", String(state.raveMode));
}

function setCRTButtonState() {
  const button = document.getElementById("crt-toggle-btn");
  const overlay = document.getElementById("crt-overlay");
  if (overlay) overlay.style.display = state.crtMode ? "block" : "none";
  if (button) {
    button.textContent = state.crtMode ? "📺 Filtre CRT : ON" : "📺 Filtre CRT";
    button.setAttribute("aria-pressed", String(state.crtMode));
  }
}

function toggleRaveMode() {
  state.raveMode = !state.raveMode;
  document.body.classList.toggle("rave-active", state.raveMode);
  setRaveButtonState();
  if (raveEmojiInterval !== null) {
    clearInterval(raveEmojiInterval);
    raveEmojiInterval = null;
  }
  if (state.raveMode) {
    enregistrerDecouverte("rave-circuit");
    jouerEffetSonore("raveOn");
    synchroniserEffetsAmbiants();
  } else {
    jouerEffetSonore("raveOff");
    const container = document.getElementById("rave-emoji-container");
    if (container) container.replaceChildren();
  }
  sauvegarderDonnees();
}

function toggleCRTMode() {
  state.crtMode = !state.crtMode;
  setCRTButtonState();
  jouerEffetSonore("crt");
  sauvegarderDonnees();
}

function actualiserAvatarProfil() {
  const avatar=document.getElementById("profile-avatar");
  const removePhotoButton=document.getElementById("profile-photo-remove-btn");
  if (!avatar) return;

  avatar.replaceChildren();
  if (state.profileImage) {
    const image=document.createElement("img");
    image.src=state.profileImage;
    image.alt="Photo de profil personnalisée";
    image.decoding="async";
    avatar.appendChild(image);
    avatar.classList.add("has-custom-photo");
    avatar.setAttribute("aria-label","Photo de profil. Clique pour revenir à tes avatars OMNI.");
    avatar.title="Clique pour revenir à tes avatars OMNI débloqués";
  } else {
    avatar.textContent=state.userAvatar || "🤖";
    avatar.classList.remove("has-custom-photo");
    avatar.setAttribute("aria-label","Changer parmi les avatars OMNI débloqués");
    avatar.title="Clique pour faire défiler tes avatars débloqués";
  }

  if (removePhotoButton) removePhotoButton.hidden=!state.profileImage;
}

function compterEmplacementsGalerieProfil() {
  return Math.min(6,Math.max(0,Array.isArray(state.unlockedProfileSlots) ? state.unlockedProfileSlots.length : 0));
}

function actualiserGalerieProfil() {
  const grid=document.getElementById("profile-gallery-grid");
  const count=document.getElementById("profile-gallery-count");
  const slotsLabel=document.getElementById("profile-gallery-slots");
  const photos=Array.isArray(state.profileGallery) ? state.profileGallery : [];
  const capacity=compterEmplacementsGalerieProfil();
  if (count) count.textContent=photos.length+" photo"+(photos.length>1?"s":"")+" enregistrée"+(photos.length>1?"s":"");
  if (slotsLabel) slotsLabel.textContent=capacity+" / 6 emplacement"+(capacity>1?"s":"")+" débloqué"+(capacity>1?"s":"");

  if (!grid) {
    actualiserAvatarProfil();
    return;
  }
  grid.replaceChildren();
  if (!photos.length) {
    const empty=document.createElement("p");
    empty.className="omni-profile-gallery-empty";
    empty.textContent="Ta galerie est vide. Ajoute ta première image !";
    grid.appendChild(empty);
  } else {
    photos.forEach(photo=>{
      const card=document.createElement("article");
      card.className="omni-profile-gallery-card";
      const image=document.createElement("img");
      image.src=photo.data;
      image.alt=photo.name || "Photo de la galerie";
      image.loading="lazy";
      const info=document.createElement("div");
      info.className="omni-profile-gallery-photo-info";
      const name=document.createElement("strong");
      name.textContent=photo.name || "Souvenir OMNI";
      const status=document.createElement("span");
      status.textContent=state.profileImage===photo.data ? "● PHOTO DE PROFIL" : "DANS LA GALERIE";
      info.append(name,status);
      const actions=document.createElement("div");
      actions.className="omni-profile-gallery-photo-actions";
      const use=document.createElement("button");
      use.type="button";
      use.className="music-btn";
      use.textContent=state.profileImage===photo.data ? "✓ Affichée" : "Utiliser";
      use.disabled=state.profileImage===photo.data;
      use.addEventListener("click",()=>choisirPhotoGalerieProfil(photo.id));
      const remove=document.createElement("button");
      remove.type="button";
      remove.className="music-btn is-danger";
      remove.textContent="Supprimer";
      remove.addEventListener("click",()=>retirerPhotoGalerieProfil(photo.id));
      actions.append(use,remove);
      card.append(image,info,actions);
      grid.appendChild(card);
    });
  }
  const add=document.getElementById("profile-gallery-add-btn");
  if (add) {
    add.disabled=photos.length>=capacity;
    add.textContent=photos.length>=capacity ? "Galerie complète" : "📷 Ajouter des photos";
  }
  actualiserAvatarProfil();
}

function choisirPhotoGalerieProfil(id) {
  const photo=(state.profileGallery||[]).find(item=>item.id===id);
  if (!photo) return false;
  state.profileImage=photo.data;
  actualiserGalerieProfil();
  sauvegarderDonnees();
  mettreAJourStatutPhotoProfil("Photo choisie ! Elle s’affiche maintenant sur ton profil.");
  jouerEffetSonore("equip");
  return true;
}

function retirerPhotoGalerieProfil(id) {
  const photo=(state.profileGallery||[]).find(item=>item.id===id);
  if (!photo) return false;
  const wasActive=state.profileImage===photo.data;
  state.profileGallery=state.profileGallery.filter(item=>item.id!==id);
  if (wasActive) state.profileImage=state.profileGallery[0]?.data || "";
  actualiserGalerieProfil();
  const saved=sauvegarderDonnees();
  if (!saved) {
    state.profileGallery.push(photo);
    if (wasActive) state.profileImage=photo.data;
    actualiserGalerieProfil();
    mettreAJourStatutPhotoProfil("Impossible de sauvegarder cette modification : le stockage de cet appareil est plein.");
    return false;
  }
  mettreAJourStatutPhotoProfil(wasActive ? "Photo supprimée. Une autre photo de ta galerie prend sa place." : "Photo supprimée de ta galerie.");
  jouerEffetSonore("tap");
  return true;
}

function choisirPhotoProfil() {
  const capacity=compterEmplacementsGalerieProfil();
  const remaining=capacity-(Array.isArray(state.profileGallery)?state.profileGallery.length:0);
  if (remaining<=0) {
    mettreAJourStatutPhotoProfil("Ta galerie est complète. Débloque un emplacement supplémentaire dans la boutique avec tes ⭐ Points OMNI.");
    ouvrirBoutiqueCategorie("gallery");
    return;
  }
  const input=document.getElementById("profile-image-input");
  if (input) input.click();
}

function creerEntreePhotoGalerie(fichier,index) {
  return new Promise((resolve,reject)=>{
    const typesAutorises=["image/jpeg","image/png","image/webp","image/gif"];
    if (!typesAutorises.includes(fichier.type)) return reject(new Error("Format refusé pour "+fichier.name));
    if (fichier.size>6*1024*1024) return reject(new Error("Fichier trop volumineux : "+fichier.name));
    const lecteur=new FileReader();
    lecteur.onerror=()=>reject(new Error("Lecture impossible : "+fichier.name));
    lecteur.onload=()=>{
      const image=new Image();
      image.onerror=()=>reject(new Error("Image illisible : "+fichier.name));
      image.onload=()=>{
        try {
          const taille=256;
          const canvas=document.createElement("canvas");
          canvas.width=taille;
          canvas.height=taille;
          const context=canvas.getContext("2d");
          if (!context) throw new Error("Canvas non disponible.");
          context.fillStyle="#101a2d";
          context.fillRect(0,0,taille,taille);
          const ratio=Math.max(taille/image.naturalWidth,taille/image.naturalHeight);
          const largeur=image.naturalWidth*ratio;
          const hauteur=image.naturalHeight*ratio;
          context.drawImage(image,(taille-largeur)/2,(taille-hauteur)/2,largeur,hauteur);
          let data=context.canvas.toDataURL("image/webp",.76);
          if (!data.startsWith("data:image/webp;")) data=context.canvas.toDataURL("image/jpeg",.74);
          if (data.length>220000) {
            canvas.width=192;
            canvas.height=192;
            const compact=canvas.getContext("2d");
            if (!compact) throw new Error("Compression impossible.");
            compact.fillStyle="#101a2d";
            compact.fillRect(0,0,192,192);
            const miniRatio=Math.max(192/image.naturalWidth,192/image.naturalHeight);
            const miniWidth=image.naturalWidth*miniRatio;
            const miniHeight=image.naturalHeight*miniRatio;
            compact.drawImage(image,(192-miniWidth)/2,(192-miniHeight)/2,miniWidth,miniHeight);
            data=compact.canvas.toDataURL("image/webp",.66);
            if (!data.startsWith("data:image/webp;")) data=compact.canvas.toDataURL("image/jpeg",.64);
          }
          if (data.length>220000) {
            canvas.width=160;
            canvas.height=160;
            const compact=canvas.getContext("2d");
            if (!compact) throw new Error("Compression impossible.");
            compact.fillStyle="#101a2d";
            compact.fillRect(0,0,160,160);
            const miniRatio=Math.max(160/image.naturalWidth,160/image.naturalHeight);
            const miniWidth=image.naturalWidth*miniRatio;
            const miniHeight=image.naturalHeight*miniRatio;
            compact.drawImage(image,(160-miniWidth)/2,(160-miniHeight)/2,miniWidth,miniHeight);
            data=compact.canvas.toDataURL("image/webp",.56);
            if (!data.startsWith("data:image/webp;")) data=compact.canvas.toDataURL("image/jpeg",.54);
          }
          if (data.length>220000) throw new Error("Image trop volumineuse après compression.");
          const name=String(fichier.name||"Photo OMNI").replace(/\.[^.]+$/,"").slice(0,32) || "Photo OMNI";
          resolve({id:"profile-photo-"+Date.now()+"-"+index+"-"+Math.random().toString(36).slice(2,7),name,data});
        } catch(error) { reject(error); }
      };
      image.src=String(lecteur.result||"");
    };
    lecteur.readAsDataURL(fichier);
  });
}

async function importerPhotosGalerieProfil(event) {
  const input=event && event.target;
  const files=Array.from(input && input.files ? input.files : []);
  if (!files.length) return;
  const capacity=compterEmplacementsGalerieProfil();
  const existing=Array.isArray(state.profileGallery) ? state.profileGallery : [];
  const remaining=Math.max(0,capacity-existing.length);
  if (!remaining) {
    mettreAJourStatutPhotoProfil("Galerie complète ! Débloque un emplacement supplémentaire dans la boutique.");
    if (input) input.value="";
    return;
  }
  const selected=files.slice(0,remaining);
  const added=[];
  const errors=[];
  for (let index=0;index<selected.length;index++) {
    try { added.push(await creerEntreePhotoGalerie(selected[index],index)); }
    catch(error) { errors.push(error.message); }
  }
  if (input) input.value="";
  if (!added.length) {
    mettreAJourStatutPhotoProfil(errors[0] || "Aucune photo valide n’a été importée.");
    return;
  }

  const previousGallery=existing.slice();
  const previousImage=state.profileImage;
  state.profileGallery=previousGallery.concat(added);
  if (!state.profileImage) state.profileImage=added[0].data;
  const saved=sauvegarderDonnees();
  if (!saved) {
    state.profileGallery=previousGallery;
    state.profileImage=previousImage;
    actualiserGalerieProfil();
    mettreAJourStatutPhotoProfil("Le stockage de ton appareil est plein. Supprime une photo ou essaie une image plus légère.");
    return;
  }
  enregistrerDecouverte("first-gallery-photo");
  actualiserGalerieProfil();
  const skipped=files.length-selected.length;
  const message=added.length+" photo"+(added.length>1?"s ajoutées":" ajoutée")+" à ta galerie."+
    (skipped ? " "+skipped+" fichier(s) non importé(s) : débloque d’autres emplacements." : "")+
    (errors.length ? " "+errors.length+" fichier(s) refusé(s)." : "");
  mettreAJourStatutPhotoProfil("✅ "+message);
  jouerEffetSonore("equip");
}

function importerPhotoProfil(event) {
  return importerPhotosGalerieProfil(event);
}

function retirerPhotoProfil() {
  state.profileImage="";
  actualiserGalerieProfil();
  sauvegarderDonnees();
  mettreAJourStatutPhotoProfil("Ton avatar de jeu est de nouveau affiché. Tes photos restent dans ta galerie.");
  jouerEffetSonore("tap");
}

function mettreAJourStatutPhotoProfil(message) {
  const status=document.getElementById("profile-photo-status");
  if (status) status.textContent=message;
}

function choisirPhotoProfil() {
  const input=document.getElementById("profile-image-input");
  if (input) input.click();
}

function importerPhotoProfil(event) {
  const input=event && event.target;
  const fichier=input && input.files && input.files[0];
  if (!fichier) return;

  const typesAutorises=["image/jpeg","image/png","image/webp","image/gif"];
  if (!typesAutorises.includes(fichier.type)) {
    mettreAJourStatutPhotoProfil("Format non pris en charge. Choisis une image JPG, PNG, WEBP ou GIF.");
    input.value="";
    return;
  }
  if (fichier.size>6*1024*1024) {
    mettreAJourStatutPhotoProfil("Cette image est trop volumineuse. La limite est de 6 Mo.");
    input.value="";
    return;
  }

  const lecteur=new FileReader();
  lecteur.onerror=() => {
    mettreAJourStatutPhotoProfil("Impossible de lire ce fichier. Essaie une autre image.");
    input.value="";
  };
  lecteur.onload=() => {
    const image=new Image();
    image.onerror=() => {
      mettreAJourStatutPhotoProfil("Cette image ne peut pas être ouverte. Essaie un autre fichier.");
      input.value="";
    };
    image.onload=() => {
      try {
        const taille=384;
        const canvas=document.createElement("canvas");
        canvas.width=taille;
        canvas.height=taille;
        const context=canvas.getContext("2d");
        if (!context) throw new Error("Canvas non disponible.");

        context.fillStyle="#101a2d";
        context.fillRect(0,0,taille,taille);
        const ratio=Math.max(taille/image.naturalWidth,taille/image.naturalHeight);
        const largeur=image.naturalWidth*ratio;
        const hauteur=image.naturalHeight*ratio;
        context.drawImage(image,(taille-largeur)/2,(taille-hauteur)/2,largeur,hauteur);

        let imageCompressee=canvas.toDataURL("image/webp",.82);
        if (!imageCompressee.startsWith("data:image/webp;")) {
          imageCompressee=canvas.toDataURL("image/jpeg",.8);
        }
        if (imageCompressee.length>850000) {
          canvas.width=256;
          canvas.height=256;
          const compact=canvas.getContext("2d");
          if (!compact) throw new Error("Compression impossible.");
          compact.fillStyle="#101a2d";
          compact.fillRect(0,0,256,256);
          const miniRatio=Math.max(256/image.naturalWidth,256/image.naturalHeight);
          const miniW=image.naturalWidth*miniRatio;
          const miniH=image.naturalHeight*miniRatio;
          compact.drawImage(image,(256-miniW)/2,(256-miniH)/2,miniW,miniH);
          imageCompressee=compact.toDataURL("image/webp",.72);
          if (!imageCompressee.startsWith("data:image/webp;")) {
            imageCompressee=compact.toDataURL("image/jpeg",.72);
          }
        }
        if (imageCompressee.length>850000) throw new Error("Image trop lourde après compression.");

        state.profileImage=imageCompressee;
        actualiserAvatarProfil();
        sauvegarderDonnees();
        mettreAJourStatutPhotoProfil("✅ Photo de profil enregistrée sur cet appareil. Tes avatars achetés restent dans ta collection.");
        jouerEffetSonore("equip");
      } catch (error) {
        console.warn("Import de photo OMNI impossible :",error);
        mettreAJourStatutPhotoProfil("Impossible d'enregistrer cette image. Vérifie l'espace disponible puis réessaie.");
      } finally {
        input.value="";
      }
    };
    image.src=String(lecteur.result || "");
  };
  lecteur.readAsDataURL(fichier);
}

function retirerPhotoProfil() {
  state.profileImage="";
  actualiserAvatarProfil();
  sauvegarderDonnees();
  mettreAJourStatutPhotoProfil("Photo retirée. Ton avatar OMNI est de nouveau affiché.");
  jouerEffetSonore("tap");
}

function changerAvatar() {
  const possedes=AVATARS_LIST.filter(item => Array.isArray(state.unlockedAvatars) && state.unlockedAvatars.includes(item.id));
  const photoWasActive=Boolean(state.profileImage);

  if (photoWasActive) state.profileImage="";
  if (!possedes.length) {
    state.userAvatar="🤖";
    actualiserAvatarProfil();
    sauvegarderDonnees();
    return;
  }

  const index=possedes.findIndex(item => item.id===state.userAvatar);
  if (possedes.length>1) {
    state.userAvatar=possedes[(index+1+possedes.length)%possedes.length].id;
    jouerEffetSonore("equip");
    genererBoutiqueCosmetique();
  } else if (index<0) {
    state.userAvatar=possedes[0].id;
    jouerEffetSonore("equip");
  } else if (!photoWasActive) {
    actualiserAvatarProfil();
    sauvegarderDonnees();
    mettreAJourStatutPhotoProfil("Débloque d'autres avatars dans la Mega Store avec tes points OMNI pour les faire défiler ici.");
    jouerEffetSonore("tap");
    return;
  }

  actualiserAvatarProfil();
  sauvegarderDonnees();
  if (photoWasActive) {
    mettreAJourStatutPhotoProfil("Photo retirée. Tu peux maintenant faire défiler tes avatars achetés.");
  }
}
function sauvegarderProfil() {
  const input=document.getElementById("username-input");
  state.username=(input?.value||"Joueur Cyber").trim().slice(0,24)||"Joueur Cyber";
  if (input) input.value=state.username;
  sauvegarderDonnees();
  jouerEffetSonore("success");
}


// ============================================
// PIZZA CLICKER — NEXOR ULTIMATE EDITION
// ============================================

// EFFET VISUEL AU POINT EXACT DU CLIC

function afficherEffetClicPizza(e) {
  const pizzaEl = document.getElementById("pizza-gigante");
  if (!pizzaEl) return;

  const rect = pizzaEl.getBoundingClientRect();

  const x = Number.isFinite(e?.clientX)
    ? e.clientX
    : rect.left + rect.width / 2;

  const y = Number.isFinite(e?.clientY)
    ? e.clientY
    : rect.top + rect.height / 2;

  const effect = document.createElement("div");
  const effetChoisi = EFFECTS_LIST.some(item => item.id === state.activeEffect) ? state.activeEffect : "cyan";
  effect.className = "omni-click-effect fx-" + effetChoisi;
  effect.style.left = `${x}px`;
  effect.style.top = `${y}px`;
  effect.setAttribute("aria-hidden", "true");

  // Cercle lumineux
  const ring = document.createElement("span");
  ring.className = "omni-click-ring";
  effect.appendChild(ring);

  // Nombre exact de pizzas gagnées
  const number = document.createElement("span");
  number.className = "omni-click-number";
  number.textContent =
    `+${state.clickPower.toLocaleString("fr-FR")} 🍕`;
  effect.appendChild(number);

  // Six particules lumineuses
  for (let i = 0; i < 6; i++) {
    const particle = document.createElement("span");
    particle.className = "omni-click-particle";

    particle.style.setProperty(
      "--particle-angle",
      `${i * 60}deg`
    );

    effect.appendChild(particle);
  }

  document.body.appendChild(effect);

  // Nettoyage automatique de l'effet
  setTimeout(() => effect.remove(), 950);
}


// CLIQUER SUR LA PIZZA

function cliquerPizza(e) {
  state.pizzaClicks = Math.max(0,Number(state.pizzaClicks)||0)+1;
  ajouterProgressionContratOMNI("pizza");
  if (state.pizzaClicks >= 100) enregistrerDecouverte("pizza-centurion");

  // Ajouter les pizzas gagnées
  state.pizzas += state.clickPower;

  // Afficher l'effet au niveau du curseur
  afficherEffetClicPizza(e);

  // Actualiser les statistiques
  rafraichirAffichagePizza();

  // Sauvegarder la progression
  sauvegarderDonnees();

  // Son du clic
  jouerEffetSonore("pizza");

  // Animation de la pizza
  const pizzaEl = document.getElementById("pizza-gigante");

  if (pizzaEl) {
    pizzaEl.classList.add("clicked");

    setTimeout(() => {
      pizzaEl.classList.remove("clicked");
    }, 100);
  }
}


// ACTUALISATION DES STATISTIQUES

function rafraichirAffichagePizza() {

  const score = document.getElementById("score-pieces");
  const production = document.getElementById("pieces-par-seconde");
  const puissance = document.getElementById("click-power-display");
  const points = document.getElementById("omni-points-display");

  if (score) {
    score.innerText = Math.floor(state.pizzas).toLocaleString("fr-FR");
  }

  if (production) {
    production.innerText = state.pizzasPerSec.toLocaleString("fr-FR");
  }

  if (puissance) {
    puissance.innerText = state.clickPower.toLocaleString("fr-FR");
  }

  if (points) {
    points.innerText = state.omniPoints.toLocaleString("fr-FR");
  }

  actualiserBoutiqueInterface();
}


// ============================================
// 16 TYPES D'AMÉLIORATIONS
// ============================================

const OFFRES_BOUTIQUE = [

  // DÉBUTANT

  {
    id: 1,
    icon: "👆",
    type: "PUISSANCE DE CLIC",
    name: "Super Clic",
    cost: 15,
    power: 1,
    cps: 0,
    desc: "+1 pizza par clic"
  },

  {
    id: 2,
    icon: "🚴",
    type: "PRODUCTION AUTOMATIQUE",
    name: "Livreur à Vélo",
    cost: 50,
    power: 0,
    cps: 1,
    desc: "+1 pizza par seconde"
  },

  {
    id: 3,
    icon: "🧀",
    type: "PUISSANCE DE CLIC",
    name: "Sauce Premium",
    cost: 150,
    power: 2,
    cps: 0,
    desc: "+2 pizzas par clic"
  },

  {
    id: 4,
    icon: "🔥",
    type: "PRODUCTION AUTOMATIQUE",
    name: "Four à Bois Turbo",
    cost: 500,
    power: 0,
    cps: 5,
    desc: "+5 pizzas par seconde"
  },

  // INTERMÉDIAIRE

  {
    id: 5,
    icon: "🍕",
    type: "PUISSANCE DE CLIC",
    name: "Double Mozzarella",
    cost: 1200,
    power: 6,
    cps: 0,
    desc: "+6 pizzas par clic"
  },

  {
    id: 6,
    icon: "🛵",
    type: "PRODUCTION AUTOMATIQUE",
    name: "Scooter Turbo",
    cost: 3200,
    power: 0,
    cps: 15,
    desc: "+15 pizzas par seconde"
  },

  {
    id: 7,
    icon: "⚙️",
    type: "PUISSANCE DE CLIC",
    name: "Presse Quantique",
    cost: 8000,
    power: 25,
    cps: 0,
    desc: "+25 pizzas par clic"
  },

  {
    id: 8,
    icon: "🌋",
    type: "PRODUCTION AUTOMATIQUE",
    name: "Four Plasma",
    cost: 22000,
    power: 0,
    cps: 70,
    desc: "+70 pizzas par seconde"
  },

  // AVANCÉ

  {
    id: 9,
    icon: "👨‍🍳",
    type: "PUISSANCE DE CLIC",
    name: "Chef Cyber",
    cost: 60000,
    power: 150,
    cps: 0,
    desc: "+150 pizzas par clic"
  },

  {
    id: 10,
    icon: "🏭",
    type: "PRODUCTION AUTOMATIQUE",
    name: "Usine à Pizzas",
    cost: 180000,
    power: 0,
    cps: 450,
    desc: "+450 pizzas par seconde"
  },

  {
    id: 11,
    icon: "🤖",
    type: "PUISSANCE DE CLIC",
    name: "Clone Cuisinier",
    cost: 500000,
    power: 900,
    cps: 0,
    desc: "+900 pizzas par clic"
  },

  {
    id: 12,
    icon: "🌀",
    type: "PRODUCTION AUTOMATIQUE",
    name: "Portail Interdimensionnel",
    cost: 1500000,
    power: 0,
    cps: 3500,
    desc: "+3 500 pizzas par seconde"
  },

  // LÉGENDAIRE

  {
    id: 13,
    icon: "🛰️",
    type: "PUISSANCE DE CLIC",
    name: "Satellite Gastronomique",
    cost: 5000000,
    power: 8000,
    cps: 0,
    desc: "+8 000 pizzas par clic"
  },

  {
    id: 14,
    icon: "🌌",
    type: "PRODUCTION AUTOMATIQUE",
    name: "Dimension Fromagère",
    cost: 18000000,
    power: 0,
    cps: 45000,
    desc: "+45 000 pizzas par seconde"
  },

  {
    id: 15,
    icon: "👑",
    type: "PUISSANCE DE CLIC",
    name: "Empire Galactique",
    cost: 65000000,
    power: 100000,
    cps: 0,
    desc: "+100 000 pizzas par clic"
  },

  {
    id: 16,
    icon: "⚛️",
    type: "PRODUCTION AUTOMATIQUE",
    name: "Réacteur Quantique",
    cost: 250000000,
    power: 0,
    cps: 700000,
    desc: "+700 000 pizzas par seconde"
  }

];


// ============================================
// AFFICHAGE DE LA BOUTIQUE
// ============================================

function genererInterfaceBoutique() {

  const grid = document.getElementById("shop-container");
  if (!grid) return;

  grid.innerHTML = OFFRES_BOUTIQUE.map(item => {

    const canAfford = state.pizzas >= item.cost;

    return `
      <article class="shop-item ${canAfford ? "available" : ""}" data-upgrade-card="${item.id}">

        <div class="shop-item-details">

          <div class="shop-item-icon">
            ${item.icon}
          </div>

          <div class="shop-item-copy">

            <span class="shop-item-type">
              ${item.type}
            </span>

            <strong>${item.name}</strong>

            <small>${item.desc}</small>

            <span class="shop-item-cost" data-upgrade-cost="${item.id}">
              ${item.cost.toLocaleString("fr-FR")} 🍕
            </span>

          </div>

        </div>

        <button
          class="shop-buy-btn"
          data-upgrade-buy="${item.id}"
          ${canAfford ? "" : "disabled"}
          onclick="acheterObjet(${item.id})">

          ${canAfford ? "ACHETER" : "VERROUILLÉ"}

        </button>

      </article>
    `;

  }).join("");

}

function actualiserBoutiqueInterface() {
  const grid = document.getElementById("shop-container");
  if (!grid) return;

  if (grid.querySelectorAll("[data-upgrade-card]").length !== OFFRES_BOUTIQUE.length) {
    genererInterfaceBoutique();
    return;
  }

  OFFRES_BOUTIQUE.forEach(item => {
    const carte = grid.querySelector('[data-upgrade-card="' + item.id + '"]');
    if (!carte) return;
    const bouton = carte.querySelector("[data-upgrade-buy]");
    const prix = carte.querySelector("[data-upgrade-cost]");
    const disponible = state.pizzas >= item.cost;
    carte.classList.toggle("available", disponible);
    if (bouton) {
      bouton.disabled = !disponible;
      bouton.textContent = disponible ? "ACHETER" : "VERROUILLÉ";
    }
    if (prix) prix.textContent = item.cost.toLocaleString("fr-FR") + " 🍕";
  });
}


// ============================================
// ACHETER UNE AMÉLIORATION
// ============================================

function acheterObjet(id) {
  const item = OFFRES_BOUTIQUE.find(i => i.id === id);
  if (!item) return;
  if (state.pizzas < item.cost) { jouerEffetSonore("error"); return; }

  const previous = {
    pizzas: state.pizzas,
    clickPower: state.clickPower,
    pizzasPerSec: state.pizzasPerSec,
    cost: item.cost
  };

  state.pizzas -= item.cost;
  state.clickPower += item.power;
  state.pizzasPerSec += item.cps;
  item.cost = Math.floor(item.cost * 1.25);

  if (!sauvegarderDonnees()) {
    state.pizzas = previous.pizzas;
    state.clickPower = previous.clickPower;
    state.pizzasPerSec = previous.pizzasPerSec;
    item.cost = previous.cost;
    rafraichirAffichagePizza();
    afficherStatutSauvegardeOMNI("Achat annulé : la sauvegarde locale est indisponible. Aucun coût ni bonus n’a été appliqué.", true);
    jouerEffetSonore("error");
    return;
  }

  rafraichirAffichagePizza();
  jouerEffetSonore("purchase");
}


// CARTES RARES — BOOSTERS À CHOIX ET COLLECTION PERSISTANTE
const cardsList = [
  {id:"mini-bot-neon",name:"Mini-Bot Néon",rarity:"COMMUNE",icon:"🤖",weight:38},
  {id:"renard-pixel",name:"Renard Pixel",rarity:"COMMUNE",icon:"🦊",weight:27},
  {id:"matrix-hacker",name:"Matrix Hacker",rarity:"RARE",icon:"⚡",weight:18},
  {id:"soucoupe-neon",name:"Soucoupe Volante Néon",rarity:"ÉPIQUE",icon:"🛸",weight:10},
  {id:"dragon-cyber",name:"Dragon Cybernétique",rarity:"LÉGENDAIRE",icon:"🐉",weight:5},
  {id:"pizza-quantique",name:"Pizza Quantique d'Or",rarity:"MYTHIQUE",icon:"🍕",weight:2}
];
let boosterEnCours = [];
let ouvertureBoosterEnCours = false;

function tirerCarteCosmique() {
  const total = cardsList.reduce((sum,card)=>sum+card.weight,0);
  let draw = Math.random()*total;
  for (const card of cardsList) {
    draw -= card.weight;
    if (draw<0) return card;
  }
  return cardsList[0];
}

function tirerTroisCartesCosmiques() {
  const pool = [...cardsList];
  const selection = [];
  while (selection.length < 3 && pool.length) {
    const total = pool.reduce((sum,card)=>sum+card.weight,0);
    let draw = Math.random()*total;
    let index = 0;
    for (;index<pool.length-1;index++) {
      draw -= pool[index].weight;
      if (draw < 0) break;
    }
    selection.push(pool.splice(index,1)[0]);
  }
  return selection;
}

function classeRareteCarte(rarete) {
  return "rarity-"+String(rarete||"commune").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z]/g,"");
}

function afficherCollectionCartes() {
  // La collection unique est affichée dans le Codex, pour éviter deux inventaires parallèles.
  actualiserCodex();
}
function ouvrirBooster() {
  if (ouvertureBoosterEnCours) return;
  const booster = document.getElementById("booster-container");
  const selection = document.getElementById("cards-selection-container");
  const pack = booster?.querySelector(".booster-pack");
  if (!booster || !selection || !pack) return;
  ouvertureBoosterEnCours = true;
  boosterEnCours = tirerTroisCartesCosmiques();
  pack.classList.add("is-opening");
  jouerEffetSonore("booster");

  setTimeout(() => {
    booster.style.display = "none";
    selection.style.display = "block";
    selection.classList.add("is-visible");
    document.querySelectorAll("[data-card-choice]").forEach((button,index) => {
      button.disabled = false;
      button.classList.remove("is-revealed","is-selected");
      button.dataset.rarity = "";
      const symbol = button.querySelector(".card-back-symbol");
      const label = button.querySelector("small");
      if (symbol) symbol.textContent = index===1?"✧":"✦";
      if (label) label.textContent = "OMNI • 0"+(index+1);
    });
    ouvertureBoosterEnCours = false;
  },360);
}

function revelerCarte(id) {
  if (ouvertureBoosterEnCours || !Number.isInteger(Number(id))) return;
  const index = Number(id)-1;
  const card = boosterEnCours[index];
  if (!card) return;

  document.querySelectorAll("[data-card-choice]").forEach(button=>button.disabled=true);
  const selection = document.getElementById("cards-selection-container");
  const result = document.getElementById("card-result");
  const icon = document.getElementById("card-result-icon");
  const name = document.getElementById("card-result-name");
  const rarity = document.getElementById("card-result-rarity");
  if (!result || !icon || !name || !rarity) return;

  const selectedButton = document.querySelector('[data-card-choice="'+(index+1)+'"]');
  if (selectedButton) {
    selectedButton.classList.add("is-revealed","is-selected",classeRareteCarte(card.rarity));
    const symbol = selectedButton.querySelector(".card-back-symbol");
    const label = selectedButton.querySelector("small");
    if (symbol) symbol.textContent = card.icon;
    if (label) label.textContent = card.rarity;
  }
  if (!state.cardsCollection || typeof state.cardsCollection!=="object" || Array.isArray(state.cardsCollection)) {
    state.cardsCollection = {};
  }
  const previousCount = Number(state.cardsCollection[card.id]) || 0;
  const previousDiscoveries = Array.isArray(state.discoveries) ? [...state.discoveries] : [];
  const duplicate = previousCount > 0;
  state.cardsCollection[card.id] = previousCount + 1;
  enregistrerDecouverte("first-card", false);
  if (cardsList.every(item => Number(state.cardsCollection[item.id]) > 0)) {
    enregistrerDecouverte("full-card-set", false);
  }
  if (!sauvegarderDonnees()) {
    if (previousCount > 0) state.cardsCollection[card.id] = previousCount;
    else delete state.cardsCollection[card.id];
    state.discoveries = previousDiscoveries;
    actualiserCodex();
    document.querySelectorAll("[data-card-choice]").forEach(button => { button.disabled = false; });
    icon.textContent = "⚠️";
    icon.className = "omni-card-result-icon";
    name.textContent = "Carte non attribuée";
    rarity.textContent = "La sauvegarde locale a échoué. Ta collection est inchangée : tu peux réessayer.";
    result.style.display = "grid";
    result.classList.remove("is-revealing");
    return;
  }
  if (selection) selection.style.display = "none";

  icon.textContent = card.icon;
  icon.className = "omni-card-result-icon "+classeRareteCarte(card.rarity);
  name.textContent = card.name;
  rarity.textContent = card.rarity+(duplicate?" • DOUBLON AJOUTÉ À LA COLLECTION":" • NOUVELLE CARTE !");
  result.style.display = "grid";
  result.classList.remove("is-revealing");
  void result.offsetWidth;
  result.classList.add("is-revealing");
  if (typeof window.CustomEvent === "function") {
    document.dispatchEvent(new window.CustomEvent("omni:card-revealed", {
      detail: {
        targetId: "card-result",
        cardId: card.id,
        rarity: card.rarity,
        duplicate
      }
    }));
  }

  jouerEffetSonore(card.rarity==="LÉGENDAIRE"||card.rarity==="MYTHIQUE"?"legendary":duplicate?"coin":"success");
  afficherCollectionCartes();
  actualiserCodex();
}

function reinitialiserBooster() {
  const booster = document.getElementById("booster-container");
  const selection = document.getElementById("cards-selection-container");
  const result = document.getElementById("card-result");
  const pack = booster?.querySelector(".booster-pack");
  if (booster) booster.style.display = "flex";
  if (selection) { selection.style.display = "none"; selection.classList.remove("is-visible"); }
  if (result) result.style.display = "none";
  if (pack) pack.classList.remove("is-opening");
  document.querySelectorAll("[data-card-choice]").forEach(button => {
    button.disabled = false;
    button.classList.remove("is-revealed","is-selected","rarity-commune","rarity-rare","rarity-epique","rarity-legendaire","rarity-mythique");
  });
  boosterEnCours = [];
  ouvertureBoosterEnCours = false;
  jouerEffetSonore("open");
}

// SIMON SAYS — COMPTEUR ET RECORD PERSONNEL

let simonSeq = [];
let simonUserStep = 0;
let simonPlaying = false;

let simonCurrentScore = 0;
let simonBestScore = 0;

let simonInterval = null;
let simonSequenceTimeout = null;

// Charger le record sauvegardé
function initialiserScoresSimon() {
  try {
    const sauvegarde = Number.parseInt(
      omniStorageGet("omni_simon_best_score") || "0",
      10
    );

    simonBestScore = Number.isFinite(sauvegarde)
      ? Math.max(0, sauvegarde)
      : 0;
  } catch (error) {
    simonBestScore = 0;
  }

  actualiserAffichageScoresSimon();
}

// Actualiser les deux compteurs
function actualiserAffichageScoresSimon() {
  const scoreElement = document.getElementById("simon-round-score");
  const recordElement = document.getElementById("simon-best-score");

  if (scoreElement) {
    scoreElement.textContent = simonCurrentScore;
  }

  if (recordElement) {
    recordElement.textContent = simonBestScore;
  }
}

// Enregistrer un nouveau record
function enregistrerRecordSimon() {
  if (simonCurrentScore > simonBestScore) {
    simonBestScore = simonCurrentScore;

    try {
      omniStorageSet(
        "omni_simon_best_score",
        String(simonBestScore)
      );
    } catch (error) {
      // Le record reste disponible pendant cette session.
    }
  }

  actualiserAffichageScoresSimon();
}

// Démarrer une nouvelle partie
function demarrerSimonGame() {
  jouerEffetSonore("start");

  if (simonInterval) clearInterval(simonInterval);
  if (simonSequenceTimeout) clearTimeout(simonSequenceTimeout);

  simonSeq = [Math.floor(Math.random() * 4)];
  simonUserStep = 0;
  simonCurrentScore = 0;

  actualiserAffichageScoresSimon();
  jouerSequenceSimon();
}

// Montrer la séquence
function jouerSequenceSimon() {
  simonPlaying = false;

  if (simonInterval) clearInterval(simonInterval);

  const status = document.getElementById("simon-status");

  if (status) {
    status.innerText = "👀 OBSERVE LA SÉQUENCE...";
  }

  let i = 0;

  simonInterval = setInterval(() => {
    flasherBoutonSimon(simonSeq[i]);
    i++;

    if (i >= simonSeq.length) {
      clearInterval(simonInterval);
      simonInterval = null;

      simonSequenceTimeout = setTimeout(() => {
        simonPlaying = true;
        simonSequenceTimeout = null;

        if (status) {
          status.innerText = "👉 À TON TOUR !";
        }
      }, 500);
    }
  }, 700);
}

// Faire clignoter un bouton
function flasherBoutonSimon(id) {
  const btn = document.getElementById("simon-" + id);

  if (!btn) return;
  jouerEffetSonore("simon-" + id);

  btn.style.opacity = "0.3";

  setTimeout(() => {
    btn.style.opacity = "1";
  }, 300);
}

// Vérifier les réponses du joueur
function cliquerSimon(id) {
  if (!simonPlaying) return;

  flasherBoutonSimon(id);

  if (id === simonSeq[simonUserStep]) {
    simonUserStep++;

    // Séquence entièrement réussie !
    if (simonUserStep >= simonSeq.length) {

      simonCurrentScore++;

      // Vérifier et sauvegarder le record
      enregistrerRecordSimon();

      simonUserStep = 0;

      // Ajouter une nouvelle couleur
      simonSeq.push(Math.floor(Math.random() * 4));

      simonPlaying = false;

      simonSequenceTimeout = setTimeout(() => {
        simonSequenceTimeout = null;
        jouerSequenceSimon();
      }, 800);
    }

  } else {
    // Mauvaise réponse : fin de partie
    jouerEffetSonore("error");
    simonPlaying = false;

    if (simonInterval) {
      clearInterval(simonInterval);
      simonInterval = null;
    }

    if (simonSequenceTimeout) {
      clearTimeout(simonSequenceTimeout);
      simonSequenceTimeout = null;
    }

    const status = document.getElementById("simon-status");

    if (status) {
      status.innerText = "💥 PARTIE TERMINÉE !";
    }

    alert(
      "💥 Partie terminée !\n" +
      "🎯 Ton score : " + simonCurrentScore + "\n" +
      "🏆 Ton record : " + simonBestScore
    );
  }
}

// Afficher le record dès le chargement
initialiserScoresSimon();


// ROBOT IA — DÉMO LOCALE SANS ENVOI DE DONNÉES
function envoyerMessageIA() {
  const input = document.getElementById("ai-user-input");
  const chatBox = document.getElementById("ai-chat-box");
  if (!input || !chatBox) return;

  const text = input.value.trim().slice(0, 500);
  if (!text) return;

  const userMsg = document.createElement("div");
  userMsg.style.cssText = "background:var(--neon-blue); color:#0f172a; font-weight:bold; padding:8px 12px; border-radius:8px; align-self:flex-end; max-width:80%; font-size:13px; overflow-wrap:anywhere;";
  userMsg.textContent = text;
  chatBox.appendChild(userMsg);
  jouerEffetSonore("message");
  input.value = "";

  setTimeout(() => {
    const aiMsg = document.createElement("div");
    aiMsg.style.cssText = "background:#1e293b; padding:8px 12px; border-radius:8px; align-self:flex-start; max-width:80%; font-size:13px; overflow-wrap:anywhere;";
    aiMsg.textContent = "🤖 Cyber-Bot (démo) : J’ai reçu ton message. Cette version fonctionne localement et ne contacte pas un service d’IA.";
    chatBox.appendChild(aiMsg);
    jouerEffetSonore("open");
    chatBox.scrollTop = chatBox.scrollHeight;
  }, 350);
}

// PAPIER BULLE & PIXEL ART — INTERACTIONS POINTEUR / TACTILE
let isSwipingBubble = false;
let bubblePointerId = null;

function initPapierBulle() {
  const container = document.getElementById("bubble-wrap-container");
  if (!container) return;
  container.replaceChildren();
  container.style.touchAction = "none";

  const faireEclater = bubble => {
    if (!bubble || !bubble.classList.contains("bubble-item") || bubble.classList.contains("popped")) return;
    bubble.classList.add("popped");
    const label = bubble.getAttribute("aria-label") || "Bulle";
    bubble.setAttribute("aria-label", label + " — éclatée");
    jouerEffetSonore("bubble");
  };

  for (let i = 0; i < 40; i++) {
    const bubble = document.createElement("button");
    bubble.type = "button";
    bubble.className = "bubble-item";
    bubble.setAttribute("aria-label", "Faire éclater une bulle " + (i + 1));
    bubble.addEventListener("click", () => faireEclater(bubble));
    container.appendChild(bubble);
  }

  if (container.dataset.pointerReady === "true") return;
  container.dataset.pointerReady = "true";

  container.addEventListener("pointerdown", event => {
    const bubble = event.target.closest(".bubble-item");
    if (!bubble || event.button > 0) return;
    bubblePointerId = event.pointerId;
    isSwipingBubble = true;
    event.preventDefault();
    faireEclater(bubble);
    try { container.setPointerCapture(event.pointerId); } catch (error) {}
  });

  container.addEventListener("pointermove", event => {
    if (!isSwipingBubble || event.pointerId !== bubblePointerId) return;
    const element = document.elementFromPoint(event.clientX, event.clientY);
    const bubble = element && element.closest ? element.closest(".bubble-item") : null;
    if (bubble && container.contains(bubble)) faireEclater(bubble);
  });

  const terminerGlissement = event => {
    if (event && bubblePointerId !== null && event.pointerId !== bubblePointerId) return;
    isSwipingBubble = false;
    bubblePointerId = null;
  };
  container.addEventListener("pointerup", terminerGlissement);
  container.addEventListener("pointercancel", terminerGlissement);
  container.addEventListener("lostpointercapture", terminerGlissement);
}

let currentColor = "#38bdf8";
let isDrawingPixel = false;
let dernierSonPixel = 0;
const colorsList = ["#38bdf8","#ef4444","#22c55e","#eab308","#a855f7","#ec4899","#ffffff","#0f172a"];
function jouerSonPixelArt() {
  const now = performance.now();
  if (now-dernierSonPixel<65) return;
  dernierSonPixel=now;
  jouerEffetSonore("paint");
}
function initPixelArtPro() {
  const palette = document.getElementById("palette-container");
  if (!palette) return;
  palette.replaceChildren();

  colorsList.forEach(color => {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "color-swatch" + (color === currentColor ? " active" : "");
    swatch.style.background = color;
    swatch.setAttribute("aria-label", "Choisir la couleur " + color);
    swatch.setAttribute("aria-pressed", String(color === currentColor));
    if (color === "#0f172a") swatch.style.border = "1px solid #64748b";
    swatch.addEventListener("click", () => {
      palette.querySelectorAll(".color-swatch").forEach(node => {
        node.classList.remove("active");
        node.setAttribute("aria-pressed", "false");
      });
      swatch.classList.add("active");
      swatch.setAttribute("aria-pressed", "true");
      currentColor = color;
      jouerEffetSonore("tap");
    });
    palette.appendChild(swatch);
  });

  const grid = document.getElementById("pixel-grid");
  if (!grid) return;
  grid.replaceChildren();
  grid.style.touchAction = "none";

  const peindre = cell => {
    if (!cell || !cell.classList.contains("omni-pixel-cell")) return;
    if (cell.dataset.color === currentColor) return;
    cell.dataset.color = currentColor;
    cell.style.background = currentColor;
    cell.setAttribute("aria-label", cell.dataset.label + " peint");
    jouerSonPixelArt();
  };

  for (let index = 0; index < 144; index++) {
    const cell = document.createElement("div");
    cell.className = "omni-pixel-cell";
    cell.style.width = "18px";
    cell.style.height = "18px";
    cell.style.background = "#1e293b";
    cell.style.borderRadius = "3px";
    cell.dataset.label = "Pixel " + (index + 1);
    cell.setAttribute("role", "button");
    cell.setAttribute("tabindex", "0");
    cell.setAttribute("aria-label", cell.dataset.label);
    cell.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        peindre(cell);
      }
    });
    grid.appendChild(cell);
  }

  if (grid.dataset.pointerReady === "true") return;
  grid.dataset.pointerReady = "true";
  let pointerActif = null;

  grid.addEventListener("pointerdown", event => {
    const cell = event.target.closest(".omni-pixel-cell");
    if (!cell || event.button > 0) return;
    pointerActif = event.pointerId;
    isDrawingPixel = true;
    event.preventDefault();
    peindre(cell);
    try { grid.setPointerCapture(event.pointerId); } catch (error) {}
  });

  grid.addEventListener("pointermove", event => {
    if (!isDrawingPixel || event.pointerId !== pointerActif) return;
    const element = document.elementFromPoint(event.clientX, event.clientY);
    const cell = element && element.closest ? element.closest(".omni-pixel-cell") : null;
    if (cell && grid.contains(cell)) peindre(cell);
  });

  const terminerPeinture = event => {
    if (event && pointerActif !== null && event.pointerId !== pointerActif) return;
    isDrawingPixel = false;
    pointerActif = null;
  };
  grid.addEventListener("pointerup", terminerPeinture);
  grid.addEventListener("pointercancel", terminerPeinture);
  grid.addEventListener("lostpointercapture", terminerPeinture);
}

window.addEventListener("pointerup",() => { isSwipingBubble=false; isDrawingPixel=false; bubblePointerId=null; });
window.addEventListener("pointercancel",() => { isSwipingBubble=false; isDrawingPixel=false; bubblePointerId=null; });
window.addEventListener("blur",() => {
  isSwipingBubble=false;
  isDrawingPixel=false;
  isDrawing=false;
});

// GRAFFITI & CHAT — CHAT DE DÉMONSTRATION LOCALE
let gCanvas, gCtx, isDrawing = false;
function initGraffiti() {
  gCanvas=document.getElementById("graffiti-canvas");
  if (!gCanvas) return;
  gCtx=gCanvas.getContext("2d");
  if (!gCtx) return;
  gCtx.strokeStyle="#38bdf8";
  gCtx.lineWidth=4;
  gCtx.lineCap="round";
  gCtx.lineJoin="round";
  gCtx.shadowColor="#38bdf8";
  gCtx.shadowBlur=7;
  gCanvas.style.touchAction="none";
  const position=event => {
    const rect=gCanvas.getBoundingClientRect();
    return {x:(event.clientX-rect.left)*(gCanvas.width/rect.width),y:(event.clientY-rect.top)*(gCanvas.height/rect.height)};
  };
  const startDraw=event => {
    event.preventDefault();
    isDrawing=true;
    const point=position(event);
    gCtx.beginPath();
    gCtx.moveTo(point.x,point.y);
    jouerEffetSonore("brush");
    if (gCanvas.setPointerCapture) {
      try { gCanvas.setPointerCapture(event.pointerId); } catch(error) {}
    }
  };
  const stopDraw=event => {
    isDrawing=false;
    if (gCtx) gCtx.beginPath();
    if (event && gCanvas.releasePointerCapture && gCanvas.hasPointerCapture?.(event.pointerId)) {
      try { gCanvas.releasePointerCapture(event.pointerId); } catch(error) {}
    }
  };
  const draw=event => {
    if (!isDrawing) return;
    const point=position(event);
    gCtx.lineTo(point.x,point.y);
    gCtx.stroke();
    gCtx.beginPath();
    gCtx.moveTo(point.x,point.y);
  };
  gCanvas.addEventListener("pointerdown",startDraw);
  gCanvas.addEventListener("pointermove",draw);
  gCanvas.addEventListener("pointerup",stopDraw);
  gCanvas.addEventListener("pointercancel",stopDraw);
  gCanvas.addEventListener("lostpointercapture",stopDraw);
}
function effacerGraffiti() {
  if (!gCtx || !gCanvas) return;
  jouerEffetSonore("whoosh");
  gCtx.clearRect(0,0,gCanvas.width,gCanvas.height);
}


// CITATIONS & DILEMMES

// CITATIONS & DILEMMES
const aiSubjects = ["L'intelligence artificielle", "La matrice néon", "Le réseau quantique", "La pizza sacrée"];
const aiVerbs = ["illumine", "transcende", "recalibre", "harmonise"];
const aiContexts = ["les réalités virtuelles.", "le futur du Cyber-Espace.", "les possibilités de l'OmniApp."];
function genererCitationIA() {
  const sub = aiSubjects[Math.floor(Math.random() * aiSubjects.length)];
  const verb = aiVerbs[Math.floor(Math.random() * aiVerbs.length)];
  const ctx = aiContexts[Math.floor(Math.random() * aiContexts.length)];
  document.getElementById("citation-display").innerText = `« ${sub} ${verb} ${ctx} »`;
  jouerEffetSonore("open");
}

const dilemmesIADatabase = Array.isArray(window.OMNI_DILEMMES)
  ? window.OMNI_DILEMMES
  : [];
const dilemmeThemesDatabase = Array.isArray(window.OMNI_DILEMMES_THEMES)
  ? window.OMNI_DILEMMES_THEMES
  : [];
const DILEMME_SEEN_STORAGE_KEY = "omni_dilemme_seen_v1";
const dilemmeIdsDisponibles = new Set(dilemmesIADatabase.map(d => d.id));
let dilemmeThemeActif = "all";
let dilemmeActuel = null;
let dilemmeSeenIds = new Set();

try {
  const historiqueDilemmes = JSON.parse(omniStorageGet(DILEMME_SEEN_STORAGE_KEY, "[]"));
  if (Array.isArray(historiqueDilemmes)) {
    dilemmeSeenIds = new Set(
      historiqueDilemmes.filter(id => typeof id === "string" && dilemmeIdsDisponibles.has(id))
    );
  }
} catch (error) {
  console.warn("Historique des dilemmes indisponible :", error);
}

function sauvegarderHistoriqueDilemmes() {
  omniStorageSet(DILEMME_SEEN_STORAGE_KEY, JSON.stringify([...dilemmeSeenIds]));
}

function libelleThemeDilemme(themeId) {
  if (themeId === "all") return "Tous les thèmes";
  const theme = dilemmeThemesDatabase.find(item => item.id === themeId);
  return theme ? theme.icon + " " + theme.name : "Tous les thèmes";
}

function actualiserCompteurDilemmes() {
  const totalCount = dilemmesIADatabase.length;
  const vus = Math.min(dilemmeSeenIds.size, totalCount);
  const pourcentage = totalCount ? Math.round((vus / totalCount) * 100) : 0;
  const compteur = document.getElementById("dilemme-count");
  if (compteur) {
    compteur.textContent = vus.toLocaleString("fr-FR") + " / " +
      totalCount.toLocaleString("fr-FR") + " découverts";
  }
  const valeurProgression = document.getElementById("dilemme-progress-value");
  if (valeurProgression) valeurProgression.textContent = pourcentage + " %";
  const barreProgression = document.getElementById("dilemme-progress-bar");
  if (barreProgression) barreProgression.setAttribute("aria-valuenow", String(vus));
  const remplissage = document.getElementById("dilemme-progress-fill");
  if (remplissage) remplissage.style.width = pourcentage + "%";
  const themeCourant = document.getElementById("dilemme-category");
  if (themeCourant) {
    themeCourant.textContent = dilemmeActuel
      ? dilemmeActuel.icon + " " + dilemmeActuel.themeName
      : libelleThemeDilemme(dilemmeThemeActif);
  }
  const total = document.getElementById("dilemme-total");
  if (total) total.textContent = totalCount.toLocaleString("fr-FR");
}

const DILEMME_EMOJI_KEYWORDS = [
  { terms:["pizza","pancake","chocolat","glace","gateau","patisserie","brunch","repas","dessert","cuisine","plat","recette"], emoji:"🍕" },
  { terms:["chat","chien","panda","renard","pigeon","dauphin","elephant","loutre","papillon","dragon","animal","chiot"], emoji:"🐾" },
  { terms:["voler","aigle","oiseau","ailes","ciel","nuage"], emoji:"🐦" },
  { terms:["invisible","fantome","invisibilite","cache"], emoji:"👻" },
  { terms:["teleporter","teleportation","portail"], emoji:"🌀" },
  { terms:["train","gare","wagon","metro"], emoji:"🚆" },
  { terms:["bateau","voilier","navire","ocean","mer","plage","kayak"], emoji:"🌊" },
  { terms:["avion","drone","vaisseau","fusée","fusée","fusée","rover","satellite"], emoji:"🚀" },
  { terms:["etoile","galaxie","nebuleuse","saturne","planete","lune","espace","asteroide"], emoji:"🌌" },
  { terms:["foret","arbre","jardin","plante","fleur","riviere","cascade","montagne","nature"], emoji:"🌿" },
  { terms:["photo","photograph","camera","film","cinema","video","court-metrage"], emoji:"📸" },
  { terms:["musique","concert","piano","batterie","orchestre","danse","playlist","studio","jazz"], emoji:"🎵" },
  { terms:["jeu","gamer","personnage","puzzle","carte","tournoi","mission","enigme"], emoji:"🎮" },
  { terms:["robot","intelligence artificielle","assistant","hologramme","lunettes","montre","imprimante","technologie"], emoji:"🤖" },
  { terms:["dessin","peindre","peinture","sculpture","bd","bande dessinee","croquis","creativite"], emoji:"🎨" },
  { terms:["ecole","cours","classe","bibliotheque","apprendre","histoire","sciences","expose"], emoji:"📚" },
  { terms:["ami","equipe","groupe","ensemble","partager","collectif"], emoji:"🤝" },
  { terms:["sport","velo","basket","volley","badminton","escalade","skateboard","gymnastique","arc"], emoji:"🏅" },
  { terms:["temps","minute","heure","avenir","futur","epoque","souvenir"], emoji:"⏳" },
  { terms:["detective","enquete","mystere","indice","chateau","secret","carte fragment"], emoji:"🔎" },
  { terms:["lampe","fauteuil","lecture","coussin","repos","detente","dimanche"], emoji:"🏠" },
  { terms:["soleil","reveil","journee","quotidien","agenda","promenade"], emoji:"☀️" }
];

const DILEMME_THEME_EMOJIS = {
  absurde:["😂","🤹","🪄"], gourmandises:["🍕","🍩","🍰"], animaux:["🐾","🦊","🐬"],
  voyages:["🧭","🗺️","🚆"], pouvoirs:["🦸","✨","⚡"], technologie:["🤖","💡","🛰️"],
  ecole:["📚","🧪","✏️"], amitie:["🤝","🎉","💬"], creation:["🎨","🎬","🖌️"],
  jeux:["🎮","🕹️","🏆"], nature:["🌿","🌳","🌈"], sport:["🏅","⚽","🚴"],
  musique:["🎵","🎧","🎹"], temps:["⏳","⌛","🕰️"], detente:["🛋️","☁️","🪴"],
  mysteres:["🕵️","🔎","🗝️"], espace:["🚀","🌌","🪐"], inventions:["🔧","⚙️","💡"],
  quotidien:["☀️","🧩","🗓️"], curiosite:["🧠","🔭","💭"]
};

function normaliserTexteEmojiDilemme(texte) {
  return String(texte || "").toLocaleLowerCase("fr")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function obtenirEmojiDilemme(texte, themeId, index = 0) {
  const normalise = normaliserTexteEmojiDilemme(texte);
  for (const entree of DILEMME_EMOJI_KEYWORDS) {
    if (entree.terms.some(mot => normalise.includes(normaliserTexteEmojiDilemme(mot)))) {
      return entree.emoji;
    }
  }
  const choixTheme = DILEMME_THEME_EMOJIS[themeId] || ["✨","💫","⭐"];
  return choixTheme[Math.abs(index) % choixTheme.length];
}

function creerIllustrationChoixDilemme(emoji, variante) {
  const namespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(namespace, "svg");
  svg.setAttribute("viewBox", "0 0 240 104");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("omni-dilemme-choice-picture");

  const couleurs = variante === 1
    ? { base:"#0d5368", glow:"#38cbe9", light:"#b4f4ff" }
    : { base:"#49326f", glow:"#ae85ff", light:"#e4d3ff" };

  const fond = document.createElementNS(namespace, "rect");
  fond.setAttribute("x","1"); fond.setAttribute("y","1");
  fond.setAttribute("width","238"); fond.setAttribute("height","102");
  fond.setAttribute("rx","16"); fond.setAttribute("fill",couleurs.base);
  svg.appendChild(fond);

  const halo = document.createElementNS(namespace, "ellipse");
  halo.setAttribute("cx", "120"); halo.setAttribute("cy", "52");
  halo.setAttribute("rx", "72"); halo.setAttribute("ry", "38");
  halo.setAttribute("fill", couleurs.glow); halo.setAttribute("opacity", ".17");
  svg.appendChild(halo);

  for (let i = 0; i < 3; i++) {
    const orbite = document.createElementNS(namespace, "ellipse");
    orbite.setAttribute("cx", String(120 + (variante === 1 ? -5 : 5)));
    orbite.setAttribute("cy", "52");
    orbite.setAttribute("rx", String(39 + i * 16));
    orbite.setAttribute("ry", String(19 + i * 7));
    orbite.setAttribute("fill", "none");
    orbite.setAttribute("stroke", couleurs.light);
    orbite.setAttribute("stroke-width", "1");
    orbite.setAttribute("opacity", String(.24 - i * .045));
    svg.appendChild(orbite);
  }

  const etoiles = [[22,24,3],[206,21,2.5],[35,80,2],[218,79,3],[184,14,1.8]];
  etoiles.forEach((point,index) => {
    const etoile = document.createElementNS(namespace, "circle");
    etoile.setAttribute("cx", String(point[0]));
    etoile.setAttribute("cy", String(point[1]));
    etoile.setAttribute("r", String(point[2]));
    etoile.setAttribute("fill", couleurs.light);
    etoile.setAttribute("opacity", index % 2 ? ".55" : ".85");
    svg.appendChild(etoile);
  });

  // Illustration vectorielle indépendante des polices emoji du navigateur.
  const icone = document.createElementNS(namespace, "path");
  icone.setAttribute("d","M120 15 L131 40 L158 52 L131 64 L120 89 L109 64 L82 52 L109 40 Z");
  icone.setAttribute("fill",couleurs.light);
  icone.setAttribute("opacity",".82");
  svg.appendChild(icone);
  const pointCentral = document.createElementNS(namespace, "circle");
  pointCentral.setAttribute("cx","120"); pointCentral.setAttribute("cy","52");
  pointCentral.setAttribute("r","8"); pointCentral.setAttribute("fill",couleurs.glow);
  pointCentral.setAttribute("stroke",couleurs.light); pointCentral.setAttribute("stroke-width","2");
  svg.appendChild(pointCentral);
  return svg;
}

function afficherIllustrationChoixDilemme(bouton, texte, themeId, variante) {
  const emoji = obtenirEmojiDilemme(texte, themeId, variante - 1);
  bouton.replaceChildren();

  const image = document.createElement("span");
  image.className = "omni-dilemme-choice-art";
  image.appendChild(creerIllustrationChoixDilemme(emoji, variante));

  const label = document.createElement("span");
  label.className = "omni-dilemme-choice-label";
  label.textContent = texte;

  const emojiLabel = document.createElement("span");
  emojiLabel.className = "omni-dilemme-choice-emoji";
  emojiLabel.setAttribute("aria-hidden", "true");
  emojiLabel.textContent = emoji;

  bouton.append(image, emojiLabel, label);
  bouton.setAttribute("aria-label", emoji + " " + texte);
  bouton.dataset.dilemmeEmoji = emoji;
}

function chargerDilemmeIA(message = "") {
  const question = document.getElementById("dilemme-question");
  const option1 = document.getElementById("opt-1");
  const option2 = document.getElementById("opt-2");
  if (!question || !option1 || !option2) return;

  if (!dilemmesIADatabase.length) {
    question.textContent = "La bibliothèque des dilemmes n'a pas pu être chargée.";
    option1.disabled = true;
    option2.disabled = true;
    return;
  }

  const candidats = dilemmesIADatabase.filter(d =>
    dilemmeThemeActif === "all" || d.theme === dilemmeThemeActif
  );
  let inedits = candidats.filter(d => !dilemmeSeenIds.has(d.id));

  if (dilemmeSeenIds.size >= dilemmesIADatabase.length) {
    dilemmeSeenIds.clear();
    sauvegarderHistoriqueDilemmes();
    inedits = candidats;
    message = "🏆 Les 1 000 dilemmes ont été découverts ! Une nouvelle série commence.";
  } else if (!inedits.length && candidats.length) {
    candidats.forEach(d => dilemmeSeenIds.delete(d.id));
    sauvegarderHistoriqueDilemmes();
    inedits = candidats;
    message = "✨ Tu as parcouru ce thème en entier ! Il repart dans un nouvel ordre, sans changer ses dilemmes.";
  } else if (!inedits.length) {
    question.textContent = "Aucun dilemme disponible dans ce thème.";
    return;
  }

  const choisi = inedits[Math.floor(Math.random() * inedits.length)];
  dilemmeActuel = choisi;
  dilemmeSeenIds.add(choisi.id);
  sauvegarderHistoriqueDilemmes();

  question.textContent = choisi.q;
  const emojiQuestion = document.getElementById("dilemme-question-emoji");
  if (emojiQuestion) {
    emojiQuestion.textContent = obtenirEmojiDilemme(choisi.q, choisi.theme, 0);
    emojiQuestion.setAttribute("aria-label", "Illustration du dilemme : " + choisi.themeName);
  }
  afficherIllustrationChoixDilemme(option1, choisi.o1, choisi.theme, 1);
  afficherIllustrationChoixDilemme(option2, choisi.o2, choisi.theme, 2);
  [option1, option2].forEach(option => {
    option.disabled = false;
    option.classList.remove("is-picked");
    option.setAttribute("aria-pressed", "false");
  });

  const selecteur = document.getElementById("dilemme-theme-select");
  if (selecteur && selecteur.value !== dilemmeThemeActif) selecteur.value = dilemmeThemeActif;

  const statut = document.getElementById("dilemme-library-status");
  if (statut) {
    statut.textContent = message || "Les dilemmes déjà vus sont mis de côté jusqu'à ce que tu aies parcouru le thème.";
  }
  actualiserCompteurDilemmes();
}

function changerThemeDilemme(themeId) {
  const themeAutorise = themeId === "all" || dilemmeThemesDatabase.some(theme => theme.id === themeId);
  dilemmeThemeActif = themeAutorise ? themeId : "all";
  const options = document.getElementById("dilemme-options");
  const resultats = document.getElementById("dilemme-resultats");
  if (options) options.style.display = "flex";
  if (resultats) resultats.style.display = "none";
  jouerEffetSonore("nav");
  chargerDilemmeIA("Thème : " + libelleThemeDilemme(dilemmeThemeActif) + ".");
}

function voterDilemme(choix) {
  if (!dilemmeActuel || (choix !== 1 && choix !== 2)) return;
  jouerEffetSonore("choice");
  ajouterProgressionContratOMNI("dilemma", dilemmeActuel.id);

  const choixTexte = choix === 1 ? dilemmeActuel.o1 : dilemmeActuel.o2;
  const options = document.getElementById("dilemme-options");
  const resultats = document.getElementById("dilemme-resultats");
  const texte = document.getElementById("res-texte");
  const boutonChoisi = document.getElementById(choix === 1 ? "opt-1" : "opt-2");
  if (boutonChoisi) {
    boutonChoisi.classList.add("is-picked");
    boutonChoisi.setAttribute("aria-pressed", "true");
  }
  if (options) options.style.display = "none";
  if (resultats) resultats.style.display = "block";
  const emojiChoisi = boutonChoisi && boutonChoisi.dataset.dilemmeEmoji
    ? boutonChoisi.dataset.dilemmeEmoji
    : obtenirEmojiDilemme(choixTexte, dilemmeActuel.theme, choix - 1);
  if (texte) texte.textContent = emojiChoisi + " " + choixTexte;
  if (resultats) resultats.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function prochainDilemmeIA() {
  jouerEffetSonore("open");
  const options = document.getElementById("dilemme-options");
  const resultats = document.getElementById("dilemme-resultats");
  if (options) options.style.display = "flex";
  if (resultats) resultats.style.display = "none";
  chargerDilemmeIA();
}

// CAPSULES & NOTES PERSONNELLES — AFFICHAGE SÉCURISÉ
let capsulesRefreshTimer = null;

function creerCapsule() {
  const input = document.getElementById("capsule-text");
  const select = document.getElementById("capsule-delay");
  if (!input || !select) return;

  const txt = input.value.trim().slice(0, 500);
  if (!txt) return;

  const delaisAutorises = [1, 5, 60];
  const delaiDemande = Number(select.value);
  const delay = delaisAutorises.includes(delaiDemande) ? delaiDemande : 1;
  const unlockTime = Date.now() + delay * 60000;

  if (!Array.isArray(state.capsules)) state.capsules = [];
  state.capsules.unshift({ text: txt, unlockTime });
  enregistrerDecouverte("first-time-capsule");
  jouerEffetSonore("success");
  state.capsules = state.capsules.slice(0, 50);

  input.value = "";
  afficherCapsules();
  sauvegarderDonnees();

  const statut = document.getElementById("capsule-status");
  if (statut) statut.textContent = "📦 Capsule créée. Elle se déverrouillera automatiquement à la fin du délai.";
}

function supprimerCapsule(index) {
  if (!Array.isArray(state.capsules) || !Number.isInteger(index)) return;
  if (index < 0 || index >= state.capsules.length) return;
  state.capsules.splice(index, 1);
  jouerEffetSonore("delete");
  afficherCapsules();
  sauvegarderDonnees();
}

function afficherCapsules() {
  const container = document.getElementById("capsules-list");
  if (!container) return;

  if (capsulesRefreshTimer !== null) {
    clearTimeout(capsulesRefreshTimer);
    capsulesRefreshTimer = null;
  }

  if (!Array.isArray(state.capsules)) state.capsules = [];
  container.replaceChildren();

  let prochainDeblocage = Infinity;

  state.capsules.forEach((capsule, index) => {
    if (!capsule || typeof capsule.text !== "string" || !Number.isFinite(capsule.unlockTime)) return;

    const locked = Date.now() < capsule.unlockTime;
    if (locked) prochainDeblocage = Math.min(prochainDeblocage, capsule.unlockTime);

    const card = document.createElement("article");
    card.className = "card omni-private-entry";
    card.style.borderColor = locked ? "#ef4444" : "var(--neon-green)";

    const titre = document.createElement("h4");
    titre.style.color = locked ? "#ef4444" : "var(--neon-green)";
    titre.textContent = locked ? "🔒 Capsule verrouillée" : "🔓 Capsule déverrouillée !";

    const message = document.createElement("p");
    message.textContent = locked ? "Message scellé… Reviens à la fin du compte à rebours." : capsule.text;

    const suppression = document.createElement("button");
    suppression.type = "button";
    suppression.className = "music-btn";
    suppression.textContent = "🗑️ Supprimer";
    suppression.addEventListener("click", () => supprimerCapsule(index));

    card.append(titre, message, suppression);
    container.appendChild(card);
  });

  if (Number.isFinite(prochainDeblocage)) {
    const attente = Math.max(50, Math.min(prochainDeblocage - Date.now() + 50, 2147483000));
    capsulesRefreshTimer = setTimeout(afficherCapsules, attente);
  }
}

function publierSecret() {
  const input = document.getElementById("secret-input");
  if (!input) return;
  const txt = input.value.trim().slice(0, 500);
  if (!txt) return;

  if (!Array.isArray(state.secrets)) state.secrets = [];
  state.secrets.unshift(txt);
  enregistrerDecouverte("first-private-note");
  jouerEffetSonore("success");
  state.secrets = state.secrets.slice(0, 50);
  input.value = "";
  afficherSecrets();
  sauvegarderDonnees();
}

function afficherSecrets() {
  const container = document.getElementById("secrets-list");
  if (!container) return;

  if (!Array.isArray(state.secrets)) state.secrets = [];
  container.replaceChildren();

  state.secrets.forEach((secret, index) => {
    if (typeof secret !== "string") return;

    const card = document.createElement("article");
    card.className = "card omni-private-entry";
    card.style.borderColor = "var(--neon-blue)";

    const message = document.createElement("p");
    message.style.cssText = "font-size:16px; margin:0; overflow-wrap:anywhere;";
    message.textContent = "🤫 “" + secret + "”";

    const suppression = document.createElement("button");
    suppression.type = "button";
    suppression.className = "music-btn";
    suppression.textContent = "🗑️ Supprimer";
    suppression.addEventListener("click", () => supprimerSecret(index));

    card.append(message, suppression);
    container.appendChild(card);
  });
}

function supprimerSecret(index) {
  if (!Array.isArray(state.secrets) || !Number.isInteger(index)) return;
  if (index < 0 || index >= state.secrets.length) return;
  state.secrets.splice(index, 1);
  jouerEffetSonore("delete");
  afficherSecrets();
  sauvegarderDonnees();
}

function detruireSouciGeant() {
  const textarea = document.getElementById("vent-input");
  if (!textarea || !textarea.value.trim()) return;
  if (textarea.dataset.animating === "true") return;
  jouerEffetSonore("whoosh");

  textarea.dataset.animating = "true";
  textarea.style.transition = "transform 0.65s ease, opacity 0.65s ease";
  textarea.style.transform = "scale(0) rotate(360deg)";
  textarea.style.opacity = "0";

  setTimeout(() => {
    textarea.value = "";
    textarea.style.transform = "none";
    textarea.style.opacity = "1";
    textarea.dataset.animating = "false";
  }, 650);
}

// BOUTIQUE COSMÉTIQUE

// BOUTIQUE COSMÉTIQUE
const SKINS_LIST = [
  { id:"🍕", name:"Pizza Classique", cost:0, desc:"La pizza originale du quartier OMNI.", rarity:"COMMUN" },
  { id:"👑", name:"Pizza Royale", cost:50, desc:"Une pizza digne du trône cosmique.", rarity:"RARE" },
  { id:"🌌", name:"Pizza Galaxie", cost:100, desc:"Un goût venu des nébuleuses.", rarity:"ÉPIQUE" },
  { id:"🤖", name:"Pizza Cyber-Bot", cost:180, desc:"Assemblage robotique et croûte futuriste.", rarity:"ÉPIQUE" },
  { id:"🍩", name:"Pizza Donut", cost:260, desc:"Une recette sucrée totalement inattendue.", rarity:"RARE" },
  { id:"🐉", name:"Pizza Dragon", cost:390, desc:"Une apparence légendaire aux reflets ardents.", rarity:"LÉGENDAIRE" },
  { id:"💎", name:"Pizza Cristal", cost:560, desc:"Des facettes lumineuses et précieuses.", rarity:"LÉGENDAIRE" },
  { id:"🌋", name:"Pizza Magma", cost:800, desc:"La puissance du noyau terrestre.", rarity:"MYTHIQUE" }
];

const EFFECTS_LIST = [
  { id:"cyan", name:"Étincelles Cyan", icon:"✨", cost:0, desc:"Une onde lumineuse bleue à chaque clic." },
  { id:"fire", name:"Flammes", icon:"🔥", cost:40, desc:"Des étincelles ardentes et rapides." },
  { id:"purple", name:"Éclat Plasma", icon:"💜", cost:90, desc:"Un anneau violet électrisant." },
  { id:"gold", name:"Poussière Stellaire", icon:"🌟", cost:140, desc:"Des particules dorées scintillantes." },
  { id:"matrix", name:"Code Vert", icon:"💚", cost:190, desc:"Des symboles verts façon hacker." },
  { id:"rainbow", name:"Prisme Arc-en-ciel", icon:"🌈", cost:260, desc:"Un dégradé multicolore en expansion." }
];

const THEMES_LIST = [
  { id:"midnight", name:"Midnight Blue", icon:"🌙", cost:0, rarity:"STYLE DE DÉPART", desc:"L'identité OMNI originale : bleu électrique, violet discret, panneaux gamer et halos cyan." },
  { id:"aurora", name:"Aurore Boréale", icon:"🌌", cost:90, rarity:"MONDE • NIVEAU 1", desc:"Une ambiance polaire : surfaces de verre, turquoise et menthe, bordures givrées et animations douces." },
  { id:"matrix", name:"Matrix Green", icon:"🧬", cost:140, rarity:"MONDE • NIVEAU 2", desc:"Un terminal futuriste : typographie monospace, panneaux carrés, verts phosphorescents et lueurs système." },
  { id:"sunset", name:"Neon Sunset", icon:"🌅", cost:190, rarity:"MONDE • NIVEAU 3", desc:"Un arcade au coucher du soleil : corail, rose et ambre, formes généreuses et reflets chaleureux." },
  { id:"ocean", name:"Deep Ocean", icon:"🌊", cost:240, rarity:"MONDE • NIVEAU 4", desc:"Une plongée bleue : panneaux abyssaux, accents cyan, reliefs profonds et interfaces épurées." },
  { id:"nebula", name:"Nebula Violet", icon:"🪐", cost:320, rarity:"MONDE • ULTIME", desc:"Une galaxie premium : lavande, violet et rose cosmique, halos holographiques et cartes lumineuses." }
];

const AVATARS_LIST = [
  { id:"🤖", name:"Mini-Bot", icon:"🤖", cost:0, desc:"Ton compagnon de départ." },
  { id:"👽", name:"Alien Nova", icon:"👽", cost:60, desc:"Un visiteur venu d’ailleurs." },
  { id:"👑", name:"Roi Cosmique", icon:"👑", cost:100, desc:"Le symbole du commandant OMNI." },
  { id:"🦊", name:"Renard Pixel", icon:"🦊", cost:140, desc:"Rapide, malin et lumineux." },
  { id:"🥷", name:"Ninja Néon", icon:"🥷", cost:180, desc:"Silencieux dans le cyber-espace." },
  { id:"🦁", name:"Lion Stellaire", icon:"🦁", cost:230, desc:"Le gardien de la constellation." },
  { id:"👾", name:"Pixel Invader", icon:"👾", cost:290, desc:"Un classique de l’arcade." },
  { id:"🐉", name:"Dragon Nova", icon:"🐉", cost:380, desc:"Un avatar mythique et rare." }
];

const PROFILE_GALLERY_SLOTS = [
  {id:"profile-slot-1",name:"Album photo • 1re place",icon:"📷",cost:40,rarity:"EXTENSION • DÉPART",desc:"Débloque ton premier emplacement pour importer une photo de profil."},
  {id:"profile-slot-2",name:"Album photo • 2e place",icon:"🖼️",cost:70,rarity:"EXTENSION • NIVEAU 1",desc:"Garde une deuxième image dans ta galerie personnelle."},
  {id:"profile-slot-3",name:"Album photo • 3e place",icon:"🌠",cost:110,rarity:"EXTENSION • NIVEAU 2",desc:"Conserve une troisième image et change de photo quand tu veux."},
  {id:"profile-slot-4",name:"Album photo • 4e place",icon:"💎",cost:180,rarity:"EXTENSION • NIVEAU 3",desc:"Un emplacement de plus pour tes créations et tes images préférées."},
  {id:"profile-slot-5",name:"Album photo • 5e place",icon:"🪩",cost:260,rarity:"EXTENSION • NIVEAU 4",desc:"Agrandis ta collection personnelle avec une cinquième photo."},
  {id:"profile-slot-6",name:"Album photo • 6e place",icon:"👑",cost:380,rarity:"EXTENSION • ULTIME",desc:"Débloque la capacité maximale de ta galerie OMNI."}
];

const SHOP_CATEGORIES = {
  skins:{list:SKINS_LIST,unlockedKey:"unlockedSkins",title:"Skins de pizza",gridId:"pizza-skins-grid"},
  effects:{list:EFFECTS_LIST,unlockedKey:"unlockedEffects",title:"Effets de clic",gridId:"click-effects-grid"},
  themes:{list:THEMES_LIST,unlockedKey:"unlockedThemes",title:"Thèmes de l'univers",gridId:"theme-shop-grid"},
  avatars:{list:AVATARS_LIST,unlockedKey:"unlockedAvatars",title:"Avatars de profil",gridId:"avatar-shop-grid"},
  gallery:{list:PROFILE_GALLERY_SLOTS,unlockedKey:"unlockedProfileSlots",title:"Galerie photo",gridId:"profile-gallery-shop-grid"}
};

let omniShopCategory = "skins";
let omniCodexFilter = "all";
let omniCodexSearch = "";

function enregistrerDecouverte(id, persist = true) {
  if (typeof id!=="string" || !/^[a-z0-9-]{1,48}$/.test(id)) return;
  if (!Array.isArray(state.discoveries)) state.discoveries=[];
  if (state.discoveries.includes(id)) return;
  state.discoveries.push(id);
  if (persist) sauvegarderDonnees();
  if (document.getElementById("codex-grid")) actualiserCodex();
}



// CONTRATS QUOTIDIENS OMNI — OPTIONNELS, LOCAUX ET SANS PERTE DE SÉRIE
function obtenirDateContratsOMNI() {
  const now = new Date();
  const annee = now.getFullYear();
  const mois = String(now.getMonth() + 1).padStart(2, "0");
  const jour = String(now.getDate()).padStart(2, "0");
  return annee + "-" + mois + "-" + jour;
}

function creerContratsQuotidiensOMNI(date) {
  const seed = Number(String(date).replace(/-/g, "")) || 0;
  const pizzaTarget = 15 + (seed % 3) * 5;
  const dilemmaTarget = 1 + (seed % 2);
  const exploreTarget = 2 + ((seed + 1) % 2);
  return [
    { id: "pizza", icon: "🍕", title: "Four en fusion", description: "Effectue " + pizzaTarget + " clics dans Pizza Clicker.", target: pizzaTarget, reward: 15 },
    { id: "dilemma", icon: "⚖️", title: "Le grand choix", description: "Réponds à " + dilemmaTarget + " dilemme(s) différent(s).", target: dilemmaTarget, reward: 20 },
    { id: "explore", icon: "🧭", title: "Explorateur OMNI", description: "Visite " + exploreTarget + " univers de jeu différents.", target: exploreTarget, reward: 20 }
  ];
}

function normaliserDonneesContratsOMNI() {
  if (!state.dailyContracts || typeof state.dailyContracts !== "object" || Array.isArray(state.dailyContracts)) {
    state.dailyContracts = null;
    return;
  }
  const progress = state.dailyContracts.progress && typeof state.dailyContracts.progress === "object"
    ? state.dailyContracts.progress
    : {};
  state.dailyContracts.progress = {
    pizza: Number.isSafeInteger(progress.pizza) ? Math.max(0, Math.min(100000, progress.pizza)) : 0,
    dilemmas: Array.isArray(progress.dilemmas)
      ? [...new Set(progress.dilemmas.filter(id => typeof id === "string").slice(0, 100))]
      : [],
    explore: Array.isArray(progress.explore)
      ? [...new Set(progress.explore.filter(id => typeof id === "string" && /^[a-z0-9-]{1,32}$/.test(id)).slice(0, 30))]
      : []
  };
  state.dailyContracts.claimed = Array.isArray(state.dailyContracts.claimed)
    ? [...new Set(state.dailyContracts.claimed.filter(id => ["pizza", "dilemma", "explore"].includes(id)))]
    : [];
}

function initialiserContratsQuotidiens() {
  const date = obtenirDateContratsOMNI();
  normaliserDonneesContratsOMNI();
  if (!state.dailyContracts || state.dailyContracts.date !== date) {
    state.dailyContracts = {
      date,
      progress: { pizza: 0, dilemmas: [], explore: [] },
      claimed: []
    };
    sauvegarderDonnees();
  }
  actualiserContratsQuotidiens();
}

function obtenirProgressionContratOMNI(mission) {
  const progress = state.dailyContracts.progress;
  if (mission.id === "pizza") return Math.min(mission.target, progress.pizza);
  if (mission.id === "dilemma") return Math.min(mission.target, progress.dilemmas.length);
  return Math.min(mission.target, progress.explore.length);
}

function actualiserContratsQuotidiens() {
  const grid = document.getElementById("omni-daily-mission-grid");
  if (!grid) return;
  if (!state.dailyContracts || state.dailyContracts.date !== obtenirDateContratsOMNI()) {
    initialiserContratsQuotidiens();
    return;
  }
  const missions = creerContratsQuotidiensOMNI(state.dailyContracts.date);
  grid.innerHTML = missions.map(mission => {
    const progress = obtenirProgressionContratOMNI(mission);
    const claimed = state.dailyContracts.claimed.includes(mission.id);
    const complete = progress >= mission.target;
    const percent = Math.round(progress / mission.target * 100);
    const actionLabel = claimed ? "✓ Récompense récupérée" : complete ? "Récupérer +" + mission.reward + " Points OMNI" : "En cours";
    return '<article class="omni-daily-mission-card' + (claimed ? " is-claimed" : complete ? " is-complete" : "") + '">' +
      '<div class="omni-daily-mission-top"><span class="omni-daily-mission-icon">' + mission.icon + '</span><span class="omni-daily-mission-reward">⭐ ' + mission.reward + ' pts</span></div>' +
      '<h3>' + mission.title + '</h3><p>' + mission.description + '</p>' +
      '<div class="omni-daily-mission-progress-copy"><span>PROGRESSION</span><strong>' + progress + ' / ' + mission.target + '</strong></div>' +
      '<div class="omni-daily-mission-track" role="progressbar" aria-label="' + mission.title + '" aria-valuemin="0" aria-valuemax="' + mission.target + '" aria-valuenow="' + progress + '"><span style="width:' + percent + '%"></span></div>' +
      '<button type="button" class="omni-daily-mission-claim" ' + (!complete || claimed ? "disabled" : "") + ' onclick="reclamerContratQuotidien(\'' + mission.id + '\')">' + actionLabel + '</button>' +
      '</article>';
  }).join("");
  const status = document.getElementById("omni-daily-mission-status");
  if (status) {
    const total = state.dailyContracts.claimed.length;
    status.textContent = total === 3
      ? "✨ Les trois contrats du jour sont terminés. Bien joué !"
      : total + " / 3 récompenses récupérées • Contrats facultatifs, sans série à maintenir.";
  }
}

function ajouterProgressionContratOMNI(type, valeur) {
  if (!state.dailyContracts || state.dailyContracts.date !== obtenirDateContratsOMNI()) {
    initialiserContratsQuotidiens();
  }
  const progress = state.dailyContracts.progress;
  const previousProgress = JSON.parse(JSON.stringify(progress));
  let changed = false;
  if (type === "pizza") {
    progress.pizza = Math.min(100000, progress.pizza + 1);
    changed = true;
  } else if (type === "dilemma" && typeof valeur === "string" && valeur.length <= 100) {
    if (!progress.dilemmas.includes(valeur)) {
      progress.dilemmas.push(valeur);
      progress.dilemmas = progress.dilemmas.slice(-100);
      changed = true;
    }
  } else if (type === "explore" && typeof valeur === "string" &&
      /^[a-z0-9-]{1,32}$/.test(valeur) && !["home", "community"].includes(valeur)) {
    if (!progress.explore.includes(valeur)) {
      progress.explore.push(valeur);
      progress.explore = progress.explore.slice(-30);
      changed = true;
    }
  }
  if (changed) {
    if (!sauvegarderDonnees()) {
      state.dailyContracts.progress = previousProgress;
      afficherStatutSauvegardeOMNI("Progression du contrat non enregistrée. Réessaie après avoir vérifié le stockage local.", true);
      actualiserContratsQuotidiens();
      return;
    }
    actualiserContratsQuotidiens();
  }
}

function reclamerContratQuotidien(id) {
  if (!state.dailyContracts || state.dailyContracts.date !== obtenirDateContratsOMNI()) {
    initialiserContratsQuotidiens();
  }
  const mission = creerContratsQuotidiensOMNI(state.dailyContracts.date).find(item => item.id === id);
  if (!mission || state.dailyContracts.claimed.includes(id)) return;
  if (obtenirProgressionContratOMNI(mission) < mission.target) return;
  const previousPoints = state.omniPoints;
  state.dailyContracts.claimed.push(id);
  state.omniPoints = Math.max(0, Number(state.omniPoints) || 0) + mission.reward;
  if (!sauvegarderDonnees()) {
    state.dailyContracts.claimed = state.dailyContracts.claimed.filter(claimedId => claimedId !== id);
    state.omniPoints = previousPoints;
    afficherStatutSauvegardeOMNI("Récompense non attribuée : la sauvegarde a échoué. La mission reste récupérable.", true);
    rafraichirAffichagePizza();
    actualiserContratsQuotidiens();
    jouerEffetSonore("error");
    return;
  }
  rafraichirAffichagePizza();
  actualiserContratsQuotidiens();
  jouerEffetSonore("success");
}


function echapperHTMLOMNI(value) {
  return String(value).replace(/[&<>"']/g,char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[char]);
}

function afficherRetourBoutique(message,tone="success") {
  const feedback=document.getElementById("shop-feedback");
  if (!feedback) return;
  feedback.textContent=message;
  feedback.dataset.tone=tone;
}

function cosmetiquePossede(categorie,id) {
  const config=SHOP_CATEGORIES[categorie];
  return Boolean(config && Array.isArray(state[config.unlockedKey]) && state[config.unlockedKey].includes(id));
}

function cosmetiqueEquipe(categorie,id) {
  if (categorie==="skins") return state.activeSkin===id;
  if (categorie==="effects") return state.activeEffect===id;
  if (categorie==="themes") return state.activeTheme===id;
  if (categorie==="avatars") return state.userAvatar===id;
  return false;
}

function genererCartesCosmetiques(categorie) {
  const config=SHOP_CATEGORIES[categorie];
  const grid=config && document.getElementById(config.gridId);
  if (!config || !grid) return;

  grid.innerHTML=config.list.map((item,index) => {
    const owned=cosmetiquePossede(categorie,item.id);
    const equipped=cosmetiqueEquipe(categorie,item.id);
    const icon=item.icon || item.id;
    const label=categorie==="gallery"
      ? (owned ? "EMPLACEMENT DÉBLOQUÉ ✓" : "AGRANDIR MA GALERIE")
      : equipped ? "ÉQUIPÉ ✓" : owned ? "ÉQUIPER" : "DÉBLOQUER";
    const action=owned
      ? "equiperCosmetique('" + categorie + "','" + item.id + "')"
      : "acheterCosmetique('" + categorie + "','" + item.id + "')";
    const price=owned ? (categorie==="gallery" ? "DÉBLOQUÉ" : "DÉJÀ POSSÉDÉ") : item.cost.toLocaleString("fr-FR") + " ⭐";
    const disabled=(equipped || (categorie==="gallery" && owned)) ? " disabled" : "";
    const themePreview=categorie==="themes"
      ? '<span class="omni-shop-theme-preview preview-' + item.id + '" aria-hidden="true"></span>'
      : "";
    return '<article class="cosmetic-card omni-shop-cosmetic ' + (owned ? "owned" : "locked") + '" data-omni-shop-category="' + echapperHTMLOMNI(categorie) + '" data-omni-shop-item-id="' + echapperHTMLOMNI(item.id) + '" style="--shop-card-index:' + index + '">' +
      themePreview +
      '<span class="omni-shop-item-icon" aria-hidden="true">' + echapperHTMLOMNI(icon) + '</span>' +
      '<span class="omni-shop-rarity">' + echapperHTMLOMNI(item.rarity || "OBJET COSMÉTIQUE") + '</span>' +
      '<h4>' + echapperHTMLOMNI(item.name) + '</h4>' +
      '<p class="omni-shop-item-description">' + echapperHTMLOMNI(item.desc) + '</p>' +
      '<span class="omni-shop-item-price">' + price + '</span>' +
      '<button type="button" class="' + (owned ? "music-btn" : "btn") + '"' + disabled + ' onclick="' + action + '">' + label + '</button>' +
      '</article>';
  }).join("");
}

function compterObjetsPossedes() {
  return Object.entries(SHOP_CATEGORIES).filter(([categorie])=>categorie!=="gallery").reduce((total,entry) => {
    const config=entry[1];
    const owned=Array.isArray(state[config.unlockedKey]) ? state[config.unlockedKey] : [];
    return total + config.list.filter(item => owned.includes(item.id)).length;
  },0);
}

function mettreAJourCompteursBoutique() {
  const points=document.getElementById("shop-points-value");
  const owned=document.getElementById("shop-owned-count");
  if (points) points.textContent=Math.floor(state.omniPoints).toLocaleString("fr-FR");
  if (owned) owned.textContent=compterObjetsPossedes() + " / 28 objets • Galerie " + compterEmplacementsGalerieProfil() + "/6";
  actualiserGalerieProfil();
}

function changerCategorieBoutique(categorie) {
  if (!SHOP_CATEGORIES[categorie]) return;
  omniShopCategory=categorie;
  document.querySelectorAll("[data-shop-category]").forEach(button => {
    const active=button.dataset.shopCategory===categorie;
    button.classList.toggle("active",active);
    button.setAttribute("aria-selected",String(active));
  });
  document.querySelectorAll("[data-shop-panel]").forEach(panel => {
    panel.hidden=panel.dataset.shopPanel!==categorie;
  });
  const title=document.getElementById("shop-category-title");
  if (title) title.textContent=SHOP_CATEGORIES[categorie].title;
  mettreAJourCompteursBoutique();
}

function appliquerThemeOMNI() {
  const themes=THEMES_LIST.map(item => item.id);
  const chosen=themes.includes(state.activeTheme) ? state.activeTheme : "midnight";
  if (!document.body) return;
  document.body.dataset.omniTheme=chosen;
  document.documentElement.dataset.omniTheme=chosen;
  document.dispatchEvent(new CustomEvent("omni:themechange", { detail:{ theme:chosen } }));
  const theme=THEMES_LIST.find(item => item.id===chosen);
  document.documentElement.style.backgroundColor = state.matrixMode ? "#020805" : (({
    midnight:"#0b1020", aurora:"#0a1c20", matrix:"#06140b",
    sunset:"#1d1020", ocean:"#081a2b", nebula:"#160f2c"
  })[chosen] || "#0b1020");
  document.body.classList.remove("omni-theme-switching");
  void document.body.offsetWidth;
  document.body.classList.add("omni-theme-switching");
  window.clearTimeout(window.omniThemeSwitchTimer);
  window.omniThemeSwitchTimer=window.setTimeout(() => {
    document.body.classList.remove("omni-theme-switching");
  }, 820);
  const shopTitle=document.getElementById("shop-category-title");
  if (shopTitle && omniShopCategory==="themes" && theme) shopTitle.textContent="Ambiance active : " + theme.name;
}

function equiperCosmetique(categorie,id,persist=true) {
  if (!cosmetiquePossede(categorie,id)) return false;
  const previous = {
    activeSkin: state.activeSkin,
    activeEffect: state.activeEffect,
    activeTheme: state.activeTheme,
    userAvatar: state.userAvatar,
    profileImage: state.profileImage
  };
  const changed=!cosmetiqueEquipe(categorie,id);

  if (categorie==="skins") {
    state.activeSkin=id;
    const pizza=document.getElementById("pizza-gigante");
    if (pizza) {
      pizza.textContent=id;
      pizza.classList.remove("clicked","skin-equipped");
      void pizza.offsetWidth;
      pizza.classList.add("skin-equipped");
      setTimeout(() => pizza.classList.remove("skin-equipped"),550);
    }
  } else if (categorie==="effects") {
    state.activeEffect=id;
  } else if (categorie==="themes") {
    state.activeTheme=id;
    appliquerThemeOMNI();
  } else if (categorie==="avatars") {
    state.userAvatar=id;
    state.profileImage="";
    actualiserAvatarProfil();
  } else if (categorie==="gallery") {
    actualiserGalerieProfil();
  }

  if (persist && !sauvegarderDonnees()) {
    Object.assign(state, previous);
    if (categorie === "skins") {
      const pizza = document.getElementById("pizza-gigante");
      if (pizza) pizza.textContent = state.activeSkin;
    }
    appliquerThemeOMNI();
    actualiserAvatarProfil();
    actualiserGalerieProfil();
    genererBoutiqueCosmetique();
    afficherRetourBoutique("Équipement annulé : la sauvegarde locale est indisponible.", "error");
    jouerEffetSonore("error");
    return false;
  }
  if (changed) jouerEffetSonore("equip");
  afficherRetourBoutique(changed ? "✨ Objet équipé. Ton univers vient de changer !" : "Cet objet est déjà équipé.");
  genererBoutiqueCosmetique();
  return true;
}

function acheterCosmetique(categorie,id) {
  const config=SHOP_CATEGORIES[categorie];
  const item=config && config.list.find(entry => entry.id===id);
  if (!item) return false;

  if (cosmetiquePossede(categorie,id)) {
    equiperCosmetique(categorie,id);
    return true;
  }
  if (state.omniPoints<item.cost) {
    jouerEffetSonore("error");
    afficherRetourBoutique("Il te manque " + (item.cost-state.omniPoints).toLocaleString("fr-FR") + " ⭐ pour débloquer cet objet.","error");
    return false;
  }

  const previousState = JSON.parse(JSON.stringify(state));
  state.omniPoints-=item.cost;
  state[config.unlockedKey].push(id);
  if (categorie==="skins") enregistrerDecouverte("first-skin", false);
  if (categorie==="effects") enregistrerDecouverte("first-effect", false);
  if (categorie==="themes") enregistrerDecouverte("first-theme", false);
  if (categorie==="avatars") enregistrerDecouverte("first-avatar", false);
  if (categorie==="gallery") enregistrerDecouverte("first-gallery-slot", false);

  equiperCosmetique(categorie,id,false);
  if (!sauvegarderDonnees()) {
    Object.keys(state).forEach(key => { if (!(key in previousState)) delete state[key]; });
    Object.assign(state, previousState);
    appliquerThemeOMNI();
    actualiserAvatarProfil();
    actualiserGalerieProfil();
    rafraichirAffichagePizza();
    actualiserCodex();
    genererBoutiqueCosmetique();
    afficherRetourBoutique("Achat annulé : la sauvegarde est indisponible. Tes Points OMNI et ton inventaire n’ont pas changé.", "error");
    jouerEffetSonore("error");
    return false;
  }

  jouerEffetSonore("purchase");
  afficherRetourBoutique("Débloqué : " + item.name + " ! Il est maintenant dans ton inventaire.","success");
  return true;
}

function acheterSkin(id) { return acheterCosmetique("skins",id); }
function equiperSkin(id) { return equiperCosmetique("skins",id); }

function genererBoutiqueCosmetique() {
  Object.keys(SHOP_CATEGORIES).forEach(genererCartesCosmetiques);
  mettreAJourCompteursBoutique();
  changerCategorieBoutique(omniShopCategory);
}

const CODEX_CHALLENGES = [
  {id:"matrix-hacker",category:"secrets",title:"Matrix Hacker",icon:"🟢",description:"Un vieux signal caché a révélé le mode Matrix."},
  {id:"rave-circuit",category:"secrets",title:"Rave Circuit",icon:"🎛️",description:"Tu as activé l'ambiance Rave pour la première fois."},
  {id:"first-private-note",category:"secrets",title:"Message scellé",icon:"🔒",description:"Tu as écrit ta première note privée. Son contenu reste dans ton carnet."},
  {id:"first-card",category:"challenges",title:"Première découverte",icon:"🎴",description:"Tu as révélé ta première carte cosmique."},
  {id:"full-card-set",category:"challenges",title:"Collection complète",icon:"🏆",description:"Tu as découvert les six cartes cosmiques."},
  {id:"first-skin",category:"challenges",title:"Style personnel",icon:"🍕",description:"Tu as débloqué ton premier skin de pizza."},
  {id:"first-effect",category:"challenges",title:"Effet spécial",icon:"✨",description:"Tu as débloqué ton premier effet de clic."},
  {id:"first-theme",category:"challenges",title:"Architecte d'univers",icon:"🌌",description:"Tu as obtenu un thème supplémentaire."},
  {id:"first-avatar",category:"challenges",title:"Compagnon trouvé",icon:"🤖",description:"Tu as obtenu un avatar supplémentaire."},
  {id:"first-gallery-slot",category:"challenges",title:"Album agrandi",icon:"📸",description:"Tu as débloqué un emplacement supplémentaire pour ta galerie de profil."},
  {id:"first-gallery-photo",category:"challenges",title:"Souvenirs en images",icon:"🖼️",description:"Tu as ajouté ta première image à ta galerie personnelle."},
  {id:"first-time-capsule",category:"challenges",title:"Voyage temporel",icon:"⏳",description:"Tu as scellé ta première capsule temporelle."},
  {id:"pizza-centurion",category:"challenges",title:"Centurion de la pizza",icon:"💯",description:"Tu as cliqué cent fois sur la pizza géante."},
  {id:"first-wheel-spin",category:"challenges",title:"Première chance",icon:"🎡",description:"Tu as tenté ta chance avec la Grande Roue OMNI."}
];

function obtenirEntreesCodex() {
  const entries=[];
  Object.entries(SHOP_CATEGORIES).forEach(([categorie,config]) => {
    config.list.forEach(item => {
      entries.push({
        id:"store-" + categorie + "-" + item.id,
        category:"store",
        title:item.name,
        icon:item.icon || item.id,
        description:item.desc,
        unlocked:cosmetiquePossede(categorie,item.id),
        status:cosmetiqueEquipe(categorie,item.id) ? "ÉQUIPÉ" : "OBJET COSMÉTIQUE"
      });
    });
  });

  cardsList.forEach(card => {
    const quantity=Math.max(0,Number(state.cardsCollection && state.cardsCollection[card.id])||0);
    entries.push({
      id:"card-" + card.id,
      category:"collection",
      title:card.name,
      icon:card.icon,
      description:card.rarity + (quantity>0 ? " • Obtenue ×" + quantity : " • Carte à découvrir"),
      unlocked:quantity>0,
      status:quantity>0 ? "CARTE OBTENUE" : "CARTE VERROUILLÉE"
    });
  });

  CODEX_CHALLENGES.forEach(item => {
    const unlocked=Array.isArray(state.discoveries) && state.discoveries.includes(item.id);
    entries.push({
      id:"discovery-" + item.id,
      category:item.category,
      title:item.title,
      icon:item.icon,
      description:item.description,
      unlocked,
      status:item.category==="secrets" ? "SECRET" : "DÉFI"
    });
  });
  return entries;
}

function actualiserCodex() {
  const grid=document.getElementById("codex-grid");
  if (!grid) return;
  const entries=obtenirEntreesCodex();
  const visibles=entries.filter(item => {
    const categoryMatch=omniCodexFilter==="all" || item.category===omniCodexFilter;
    const searchText=item.unlocked
      ? (item.title + " " + item.description + " " + item.category).toLocaleLowerCase("fr")
      : ("mystere verrouille " + item.category);
    return categoryMatch && searchText.includes(omniCodexSearch);
  });
  const unlocked=entries.filter(item => item.unlocked);
  const setText=(id,value) => {
    const node=document.getElementById(id);
    if (node) node.textContent=String(value);
  };

  setText("codex-unlocked-count",unlocked.length);
  setText("codex-total-count",entries.length);
  setText("codex-secret-count",unlocked.filter(item => item.category==="secrets").length);
  setText("codex-collection-count",entries.filter(item => item.category==="collection" && item.unlocked).length);
  setText("codex-challenge-count",unlocked.filter(item => item.category==="challenges").length);
  setText("codex-reward-count",unlocked.filter(item => item.category==="store").length);
  setText("codex-private-note-count",Array.isArray(state.secrets) ? state.secrets.length : 0);

  const progress=document.getElementById("codex-progress-fill");
  if (progress) progress.style.width=(entries.length ? unlocked.length/entries.length*100 : 0) + "%";
  const label=document.getElementById("codex-progress-label");
  if (label) {
    label.textContent=unlocked.length===0
      ? "Ton aventure commence ici."
      : unlocked.length===entries.length
        ? "Collection complète ! Tu as exploré tous les recoins d'OMNI."
        : unlocked.length + " découvertes réunies. Continue ton exploration.";
  }

  grid.innerHTML=visibles.map(item => {
    const title=item.unlocked ? item.title : "Signal non identifié";
    const description=item.unlocked ? item.description : "Continue d'explorer OMNI pour révéler cette entrée.";
    const icon=item.unlocked ? item.icon : "🔒";
    const status=item.unlocked ? item.status : "VERROUILLÉ";
    return '<article class="omni-codex-item ' + (item.unlocked ? "is-unlocked" : "is-locked") + '" data-category="' + item.category + '">' +
      '<span class="omni-codex-item-icon" aria-hidden="true">' + echapperHTMLOMNI(icon) + '</span>' +
      '<div class="omni-codex-item-copy"><strong>' + echapperHTMLOMNI(title) + '</strong>' +
      '<p>' + echapperHTMLOMNI(description) + '</p><small>' + echapperHTMLOMNI(status) + '</small></div>' +
      '<span class="omni-codex-item-status">' + (item.unlocked ? "✓" : "◈") + '</span></article>';
  }).join("");

  if (!visibles.length) grid.innerHTML='<p class="omni-codex-empty">Aucune entrée ne correspond à cette recherche.</p>';
}

function filtrerCodex(categorie) {
  const allowed=["all","secrets","collection","store","challenges"];
  omniCodexFilter=allowed.includes(categorie) ? categorie : "all";
  document.querySelectorAll("[data-codex-filter]").forEach(button => {
    const active=button.dataset.codexFilter===omniCodexFilter;
    button.classList.toggle("active",active);
    button.setAttribute("aria-pressed",String(active));
  });
  actualiserCodex();
}

function rechercherCodex(value) {
  omniCodexSearch=String(value||"").trim().toLocaleLowerCase("fr").slice(0,80);
  actualiserCodex();
}

// FIN MEGA STORE & CODEX

// ROUE OMNI — MOTEUR 2.0 : GAINS AFFICHÉS, UN TIRAGE GRATUIT PAR JOUR
let wheelCanvas, wheelCtx;
let isSpinning = false;
let wheelRotation = 0;
let wheelSpinTimeout = null;
const OMNI_WHEEL_DATE_KEY = "omni_wheel_last_spin_date";
const OMNI_PREMIUM_WHEEL_COST = 180;

// Tous les segments donnent un gain virtuel. Chaque segment a exactement 1 chance sur 6.
const WHEEL_REWARD_TABLES = {
  classic: [
    { label: "+25 ⭐", type: "omni", amount: 25, description: "25 Points OMNI" },
    { label: "+250 🍕", type: "pizza", amount: 250, description: "250 pizzas" },
    { label: "+50 ⭐", type: "omni", amount: 50, description: "50 Points OMNI" },
    { label: "+350 🍕", type: "pizza", amount: 350, description: "350 pizzas" },
    { label: "+100 ⭐", type: "omni", amount: 100, description: "100 Points OMNI" },
    { label: "+500 🍕", type: "pizza", amount: 500, description: "500 pizzas" }
  ],
  premium: [
    { label: "+50 ⭐", type: "omni", amount: 50, description: "50 Points OMNI" },
    { label: "+500 🍕", type: "pizza", amount: 500, description: "500 pizzas" },
    { label: "+75 ⭐", type: "omni", amount: 75, description: "75 Points OMNI" },
    { label: "+800 🍕", type: "pizza", amount: 800, description: "800 pizzas" },
    { label: "+120 ⭐", type: "omni", amount: 120, description: "120 Points OMNI" },
    { label: "+1 200 🍕", type: "pizza", amount: 1200, description: "1 200 pizzas" }
  ]
};

const WHEEL_PALETTES = {
  classic: ["#176b87", "#7650bd", "#ba4778", "#c77c35", "#278b73", "#315eac"],
  premium: ["#21d4c2", "#7858ef", "#df4e9a", "#f0a83e", "#36a5e8", "#8d5ee8"]
};

function obtenirRecompensesRoue() {
  return state.activeWheelTheme === "premium" && state.premiumWheelUnlocked
    ? WHEEL_REWARD_TABLES.premium
    : WHEEL_REWARD_TABLES.classic;
}

function dateLocaleActuelle() {
  const maintenant = new Date();
  const annee = maintenant.getFullYear();
  const mois = String(maintenant.getMonth() + 1).padStart(2, "0");
  const jour = String(maintenant.getDate()).padStart(2, "0");
  return annee + "-" + mois + "-" + jour;
}

function roueDejaUtiliseeAujourdHui() {
  try {
    return omniStorageGet(OMNI_WHEEL_DATE_KEY) === dateLocaleActuelle();
  } catch (erreur) {
    console.warn("Impossible de lire la date de la roue :", erreur);
    return false;
  }
}

function actualiserInterfaceRouePremium() {
  const bouton = document.getElementById("wheel-premium-btn");
  const statut = document.getElementById("wheel-premium-status");
  const mode = document.getElementById("wheel-mode-label");
  const balance = document.getElementById("wheel-omni-balance");

  if (balance) balance.textContent = Math.floor(Number(state.omniPoints) || 0).toLocaleString("fr-FR");
  if (mode) {
    mode.textContent = state.activeWheelTheme === "premium" && state.premiumWheelUnlocked
      ? "ROUE COSMIQUE • PREMIUM"
      : "ROUE CLASSIQUE";
  }
  if (bouton) {
    bouton.disabled = isSpinning;
    bouton.textContent = state.premiumWheelUnlocked
      ? (state.activeWheelTheme === "premium" ? "↩ Revenir à la roue classique" : "✦ Activer la roue cosmique")
      : "🔓 Débloquer la roue cosmique • " + OMNI_PREMIUM_WHEEL_COST + " ⭐";
  }
  if (statut) {
    statut.textContent = state.premiumWheelUnlocked
      ? "Roue cosmique débloquée définitivement sur cet appareil. Tu peux changer de style quand tu veux."
      : "Déblocage unique : " + OMNI_PREMIUM_WHEEL_COST + " Points OMNI. Cela change le design et les gains affichés, mais n'ajoute aucun tirage.";
  }
}

function acheterOuChangerRouePremium() {
  if (isSpinning) return;

  if (!state.premiumWheelUnlocked) {
    const balance = Math.max(0, Number(state.omniPoints) || 0);
    if (balance < OMNI_PREMIUM_WHEEL_COST) {
      const status = document.getElementById("wheel-premium-status");
      if (status) status.textContent = "Il te manque " + (OMNI_PREMIUM_WHEEL_COST - balance) + " Points OMNI pour débloquer cette apparence.";
      jouerEffetSonore("error");
      return;
    }

    const oldPoints = state.omniPoints;
    const oldUnlocked = state.premiumWheelUnlocked;
    const oldTheme = state.activeWheelTheme;
    state.omniPoints = balance - OMNI_PREMIUM_WHEEL_COST;
    state.premiumWheelUnlocked = true;
    state.activeWheelTheme = "premium";

    if (!sauvegarderDonnees()) {
      state.omniPoints = oldPoints;
      state.premiumWheelUnlocked = oldUnlocked;
      state.activeWheelTheme = oldTheme;
      const status = document.getElementById("wheel-premium-status");
      if (status) status.textContent = "Achat non effectué : la sauvegarde locale est indisponible.";
      jouerEffetSonore("error");
      return;
    }

    jouerEffetSonore("success");
    const status = document.getElementById("wheel-premium-status");
    if (status) status.textContent = "✨ Roue cosmique débloquée ! Son nouveau design et ses récompenses sont maintenant actifs.";
  } else {
    const previousTheme = state.activeWheelTheme;
    state.activeWheelTheme = state.activeWheelTheme === "premium" ? "classic" : "premium";
    if (!sauvegarderDonnees()) {
      state.activeWheelTheme = previousTheme;
      const status = document.getElementById("wheel-premium-status");
      if (status) status.textContent = "Changement annulé : la sauvegarde locale est indisponible. Ton apparence précédente est conservée.";
      jouerEffetSonore("error");
      return;
    }
    jouerEffetSonore("open");
    const status = document.getElementById("wheel-premium-status");
    if (status) status.textContent = state.activeWheelTheme === "premium"
      ? "✨ Apparence cosmique activée. Les gains sont affichés juste en dessous."
      : "Apparence classique activée. Ton déblocage cosmique est conservé.";
  }

  dessinerRoue();
  actualiserInterfaceRouePremium();
  actualiserRoueQuotidienne();
  rafraichirAffichagePizza();
}

function actualiserListeRecompensesRoue() {
  const list = document.getElementById("wheel-reward-list");
  if (!list) return;
  const rewards = obtenirRecompensesRoue();
  list.replaceChildren();

  rewards.forEach((reward, index) => {
    const item = document.createElement("li");
    item.className = "omni-wheel-reward-item";
    const chance = document.createElement("span");
    chance.className = "omni-wheel-reward-chance";
    chance.textContent = "1/6";
    const name = document.createElement("strong");
    name.textContent = reward.label;
    const detail = document.createElement("small");
    detail.textContent = reward.description;
    const left = document.createElement("span");
    left.className = "omni-wheel-reward-copy";
    left.append(name, detail);
    const segment = document.createElement("span");
    segment.className = "omni-wheel-reward-index";
    segment.textContent = String(index + 1).padStart(2, "0");
    item.append(segment, left, chance);
    list.appendChild(item);
  });

  const odds = document.getElementById("wheel-odds-note");
  if (odds) odds.textContent = "6 gains visibles • 1 chance sur 6 pour chaque segment • aucun segment sans récompense.";
}

function actualiserRoueQuotidienne() {
  const dejaUtilisee = roueDejaUtiliseeAujourdHui();
  const bouton = document.getElementById("wheel-open-btn");
  const statut = document.getElementById("wheel-status");
  const statutPage = document.getElementById("wheel-page-status");
  const disponible = !dejaUtilisee && !isSpinning;

  if (bouton) {
    bouton.disabled = !disponible;
    bouton.textContent = isSpinning
      ? "✦ LA ROUE TOURNE…"
      : dejaUtilisee
        ? "✓ TENTATIVE UTILISÉE — REVIENS DEMAIN"
        : "🎡 LANCER MA TENTATIVE GRATUITE";
  }

  if (statut) {
    statut.textContent = isSpinning
      ? "✨ La roue ralentit… observe le segment sous le repère !"
      : dejaUtilisee
        ? "Ta tentative du jour a été utilisée. La prochaine sera disponible demain."
        : "Ta tentative gratuite est prête. Les six récompenses possibles sont affichées et ont la même probabilité.";
  }
  if (statutPage) {
    statutPage.textContent = dejaUtilisee
      ? "✓ Tu as reçu le résultat de ta roue aujourd'hui. Prochaine tentative : demain."
      : "Une tentative gratuite disponible aujourd'hui • aucun achat nécessaire pour tourner.";
  }
  actualiserInterfaceRouePremium();
  actualiserListeRecompensesRoue();
}

function ouvrirGrandeRoue() {
  dessinerRoue();
  actualiserRoueQuotidienne();
  const button = document.getElementById("wheel-open-btn");
  if (button) button.focus();
}

function fermerGrandeRoue() {
  // La roue est maintenant intégrée directement à sa page : il n'y a plus de fenêtre à fermer.
  if (!isSpinning) actualiserRoueQuotidienne();
}

function dessinerRoue() {
  wheelCanvas = document.getElementById("wheel-canvas");
  if (!wheelCanvas) return;

  wheelCtx = wheelCanvas.getContext("2d");
  if (!wheelCtx) return;

  const size = 600;
  const center = size / 2;
  const radius = 278;
  const arcSize = (2 * Math.PI) / 6;
  const rewards = obtenirRecompensesRoue();
  const palette = WHEEL_PALETTES[state.activeWheelTheme === "premium" ? "premium" : "classic"];

  if (wheelCanvas.width !== size || wheelCanvas.height !== size) {
    wheelCanvas.width = size;
    wheelCanvas.height = size;
  }

  wheelCtx.clearRect(0, 0, size, size);
  wheelCtx.save();
  wheelCtx.translate(center, center);

  const halo = wheelCtx.createRadialGradient(0, 0, radius * 0.55, 0, 0, radius + 24);
  halo.addColorStop(0, "rgba(255,255,255,0.02)");
  halo.addColorStop(0.82, state.activeWheelTheme === "premium" ? "rgba(33,212,194,0.10)" : "rgba(255,209,102,0.08)");
  halo.addColorStop(1, "rgba(255,255,255,0.20)");
  wheelCtx.fillStyle = halo;
  wheelCtx.beginPath();
  wheelCtx.arc(0, 0, radius + 19, 0, Math.PI * 2);
  wheelCtx.fill();

  for (let i = 0; i < rewards.length; i++) {
    const start = i * arcSize;
    const end = start + arcSize;
    const gradient = wheelCtx.createLinearGradient(
      Math.cos(start) * radius, Math.sin(start) * radius,
      Math.cos(end) * radius, Math.sin(end) * radius
    );
    gradient.addColorStop(0, palette[i]);
    gradient.addColorStop(1, i % 2 === 0 ? "#172843" : "#18213a");

    wheelCtx.beginPath();
    wheelCtx.moveTo(0, 0);
    wheelCtx.arc(0, 0, radius, start, end);
    wheelCtx.closePath();
    wheelCtx.fillStyle = gradient;
    wheelCtx.shadowColor = state.activeWheelTheme === "premium" ? "#42e8da" : "#ffd166";
    wheelCtx.shadowBlur = 9;
    wheelCtx.fill();
    wheelCtx.shadowBlur = 0;
    wheelCtx.lineWidth = 4;
    wheelCtx.strokeStyle = "rgba(255,255,255,0.72)";
    wheelCtx.stroke();

    const middle = start + arcSize / 2;
    wheelCtx.beginPath();
    wheelCtx.fillStyle = "#fff4d6";
    wheelCtx.arc(Math.cos(middle) * (radius - 23), Math.sin(middle) * (radius - 23), 5, 0, Math.PI * 2);
    wheelCtx.fill();

    wheelCtx.save();
    wheelCtx.rotate(middle);
    wheelCtx.textAlign = "center";
    wheelCtx.textBaseline = "middle";
    wheelCtx.font = "900 23px system-ui, sans-serif";
    wheelCtx.fillStyle = "#ffffff";
    wheelCtx.shadowColor = "rgba(0,0,0,0.55)";
    wheelCtx.shadowBlur = 8;
    wheelCtx.fillText(rewards[i].label, 171, -2, 150);
    wheelCtx.restore();
  }

  wheelCtx.beginPath();
  wheelCtx.arc(0, 0, 78, 0, Math.PI * 2);
  wheelCtx.fillStyle = "#0a1427";
  wheelCtx.shadowColor = state.activeWheelTheme === "premium" ? "#21d4c2" : "#ffd166";
  wheelCtx.shadowBlur = 24;
  wheelCtx.fill();
  wheelCtx.shadowBlur = 0;
  wheelCtx.lineWidth = 8;
  wheelCtx.strokeStyle = state.activeWheelTheme === "premium" ? "#76fff0" : "#ffe19a";
  wheelCtx.stroke();
  wheelCtx.restore();

  wheelCanvas.style.transformOrigin = "50% 50%";
  wheelCanvas.style.transform = "rotate(" + wheelRotation + "deg)";
}

function afficherResultatRoue(reward) {
  const result = document.getElementById("wheel-result");
  if (!result) return;
  result.classList.remove("is-visible", "is-premium");
  result.replaceChildren();

  const heading = document.createElement("strong");
  heading.className = "omni-wheel-result-title";
  heading.textContent = "✨ RÉCOMPENSE OBTENUE";
  const amount = document.createElement("span");
  amount.className = "omni-wheel-result-value";
  amount.textContent = reward.label;
  const detail = document.createElement("small");
  detail.textContent = "Ajouté à ta progression sur cet appareil.";
  result.append(heading, amount, detail);
  result.classList.toggle("is-premium", state.activeWheelTheme === "premium");
  result.classList.add("is-visible");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) {
    for (let i = 0; i < 22; i++) {
      const particle = document.createElement("span");
      particle.className = "omni-wheel-confetti";
      particle.setAttribute("aria-hidden", "true");
      particle.textContent = ["✦", "✧", "•", "✺"][i % 4];
      particle.style.setProperty("--wheel-x", Math.round((Math.random() - 0.5) * 260) + "px");
      particle.style.setProperty("--wheel-y", Math.round(-35 - Math.random() * 150) + "px");
      particle.style.setProperty("--wheel-delay", (Math.random() * 180) + "ms");
      result.appendChild(particle);
      window.setTimeout(() => particle.remove(), 1150);
    }
  }
}

function tournerLaGrandeRoue() {
  if (isSpinning || !wheelCanvas || roueDejaUtiliseeAujourdHui()) {
    actualiserRoueQuotidienne();
    return;
  }

  isSpinning = true;
  const rewards = obtenirRecompensesRoue();
  const rewardIndex = Math.floor(Math.random() * rewards.length);
  const reward = rewards[rewardIndex];
  const segmentAngle = 360 / rewards.length;
  const centerAngle = rewardIndex * segmentAngle + segmentAngle / 2;
  const targetAngle = (270 - centerAngle + 360) % 360;
  const currentAngle = wheelRotation % 360;
  const extraAngle = (targetAngle - currentAngle + 360) % 360;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reduceMotion ? 0 : 5600;

  const result = document.getElementById("wheel-result");
  if (result) {
    result.classList.remove("is-visible");
    result.replaceChildren();
  }

  jouerEffetSonore("wheel");
  wheelRotation += 360 * 9 + extraAngle;
  wheelCanvas.style.transition = duration
    ? "transform " + duration + "ms cubic-bezier(.08,.72,.08,1)"
    : "none";
  wheelCanvas.style.transform = "rotate(" + wheelRotation + "deg)";
  actualiserRoueQuotidienne();

  const terminer = () => {
    wheelSpinTimeout = null;
    const oldPoints = state.omniPoints;
    const oldPizzas = state.pizzas;
    if (reward.type === "omni") state.omniPoints = Math.max(0, Number(state.omniPoints) || 0) + reward.amount;
    else if (reward.type === "pizza") state.pizzas = Math.max(0, Number(state.pizzas) || 0) + reward.amount;

    if (!sauvegarderDonnees()) {
      state.omniPoints = oldPoints;
      state.pizzas = oldPizzas;
      sauvegarderDonnees();
      isSpinning = false;
      const status = document.getElementById("wheel-status");
      if (status) status.textContent = "La récompense n'a pas été attribuée : la sauvegarde est indisponible. Ta tentative reste disponible.";
      jouerEffetSonore("error");
      actualiserRoueQuotidienne();
      return;
    }

    if (!omniStorageSet(OMNI_WHEEL_DATE_KEY, dateLocaleActuelle())) {
      state.omniPoints = oldPoints;
      state.pizzas = oldPizzas;
      sauvegarderDonnees();
      isSpinning = false;
      const status = document.getElementById("wheel-status");
      if (status) status.textContent = "Impossible d'enregistrer la tentative. La récompense a été annulée et tu peux réessayer.";
      jouerEffetSonore("error");
      actualiserRoueQuotidienne();
      return;
    }

    enregistrerDecouverte("first-wheel-spin");
    isSpinning = false;
    jouerEffetSonore("win");
    rafraichirAffichagePizza();
    afficherResultatRoue(reward);
    const status = document.getElementById("wheel-status");
    if (status) status.textContent = "Bien joué ! Le gain est enregistré. Ta prochaine tentative sera disponible demain.";
    actualiserRoueQuotidienne();
  };

  wheelSpinTimeout = window.setTimeout(terminer, duration);
}

const OMNI_PAGE_ROUTES = Object.freeze({
  home: "./index.html",
  profile: "./profile.html",
  progression: "./progression.html",
  clicker: "./clicker.html",
  cards: "./cards.html",
  arcade: "./arcade.html",
  pets: "./pets.html",
  sandbox: "./sandbox.html",
  community: "./community.html",
  dilemme: "./dilemme.html",
  capsule: "./capsule.html",
  secrets: "./secrets.html",
  vent: "./vent.html",
  shop: "./shop.html",
  codex: "./codex.html",
  wheel: "./wheel.html",
  points: "./points.html",
  universe: "./universe.html",
  notifications: "./notifications.html"
});
window.OMNI_PAGE_ROUTES = OMNI_PAGE_ROUTES;

const OMNI_GAME_ROUTES = Object.freeze({
  "2048": "./2048.html",
  "simon": "./simon.html",
  "snake": "./snake.html",
  "memory": "./memory.html",
  "reflex": "./reflexe.html",
  "pong": "./pong.html",
  "morpion": "./morpion.html",
  "space": "./space-dodger.html",
  "quiz": "./quiz.html",
  "word": "./mot-mystere.html",
  "maze": "./labyrinthe.html",
  "math": "./calcul-mental.html",
  "logic": "./puzzle-logique.html",
  "slide": "./puzzle-glissant.html",
  "memory-pro": "./memory-galaxy.html",
  "minesweeper": "./demineur.html",
});
window.OMNI_GAME_ROUTES = OMNI_GAME_ROUTES;


function ouvrirPageOMNI(tabId, fragment = "") {
  const route = OMNI_PAGE_ROUTES[tabId];
  if (!route) return false;

  const anchor = String(fragment || "").replace(/^#/, "");
  if (tabId === "arcade" && anchor.startsWith("game-")) {
    const gameId = anchor.slice(5);
    const gameRoute = OMNI_GAME_ROUTES[gameId];
    if (gameRoute) {
      const gameDestination = new URL(gameRoute, window.location.href);
      if (gameDestination.pathname !== window.location.pathname) window.location.assign(gameDestination.href);
      return true;
    }
  }

  const destination = new URL(route, window.location.href);
  if (anchor) destination.hash = anchor;

  if (destination.pathname === window.location.pathname) {
    if (anchor.startsWith("game-")) {
      const gameId = anchor.slice(5);
      if (typeof window.ouvrirMiniJeu === "function") window.ouvrirMiniJeu(gameId);
    } else if (anchor.startsWith("codex-")) {
      const filter = anchor.slice(6);
      if (typeof window.filtrerCodex === "function") window.filtrerCodex(filter);
      window.history.pushState({ tab: tabId }, "", destination.href);
    } else if (anchor) {
      const target = document.getElementById(anchor);
      if (target && typeof target.scrollIntoView === "function") {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else if (window.location.hash) {
      window.history.pushState({ tab: tabId }, "", destination.pathname);
    }
    return true;
  }

  window.location.assign(destination.href);
  return true;
}
window.ouvrirPageOMNI = ouvrirPageOMNI;

function ouvrirBoutiqueCategorie(categorie) {
  if (!Object.prototype.hasOwnProperty.call(SHOP_CATEGORIES, categorie)) return false;
  const anchor = "shop-category-" + categorie;
  const destination = new URL(OMNI_PAGE_ROUTES.shop, window.location.href);

  if (destination.pathname === window.location.pathname) {
    changerCategorieBoutique(categorie);
    destination.hash = anchor;
    window.history.pushState({ tab: "shop", shopCategory: categorie }, "", destination.href);
    const button = document.querySelector('[data-shop-category="' + categorie + '"]');
    if (button && typeof button.scrollIntoView === "function") {
      const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      button.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    }
    if (button && typeof button.focus === "function") button.focus({ preventScroll: true });
    return true;
  }

  return ouvrirPageOMNI("shop", anchor);
}
window.ouvrirBoutiqueCategorie = ouvrirBoutiqueCategorie;

function actualiserNavigationOMNI(tabId) {
  const activePage = document.querySelector("main.content .page.active");
  const pageTab = activePage && activePage.id.startsWith("page-")
    ? activePage.id.slice(5)
    : "home";
  const activeTab = Object.prototype.hasOwnProperty.call(OMNI_PAGE_ROUTES, tabId)
    ? tabId
    : pageTab;
  const nav = document.querySelector(".bottom-nav");
  if (!nav) return activeTab;

  const primaryTabs = ["home", "clicker", "arcade", "community"];
  let moreMenuActive = false;
  nav.querySelectorAll("button[id^='btn-']").forEach(button => {
    const buttonTab = button.id.slice(4);
    const isActive = buttonTab === activeTab;
    button.classList.toggle("active", isActive);
    if (isActive) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
    if (isActive && !primaryTabs.includes(buttonTab)) moreMenuActive = true;
  });

  const moreToggle = nav.querySelector(".more-toggle");
  if (moreToggle) moreToggle.classList.toggle("active", moreMenuActive);
  return activeTab;
}

function switchTab(tabId, mettreAJourURL = true) {
  if (!OMNI_PAGE_ROUTES[tabId]) return;

  ajouterProgressionContratOMNI("explore", tabId);
  jouerEffetSonore("nav");
  const moreMenu = document.querySelector(".more-nav");
  if (moreMenu && moreMenu.open) {
    const moreToggle = moreMenu.querySelector(".more-toggle");
    const returnFocus = moreMenu.contains(document.activeElement);
    moreMenu.open = false;
    if (returnFocus && moreToggle && typeof moreToggle.focus === "function") {
      moreToggle.focus({ preventScroll: true });
    }
  }

  const currentPage = document.querySelector("main.content .page.active");
  const destination = new URL(OMNI_PAGE_ROUTES[tabId], window.location.href);
  if (destination.pathname === window.location.pathname &&
      currentPage && currentPage.id === "page-" + tabId) {
    actualiserNavigationOMNI(tabId);
    return;
  }

  ouvrirPageOMNI(tabId);
}

window.onload = () => {
  actualiserNavigationOMNI();
  chargerDonnees();
  initialiserContratsQuotidiens();
    // Restaurer le profil sauvegardé
  const usernameInput = document.getElementById("username-input");
  const profileAvatar = document.getElementById("profile-avatar");

  if (usernameInput) {
    usernameInput.value = state.username;
  }

  if (profileAvatar) {
    actualiserAvatarProfil();
    actualiserGalerieProfil();
  }
  appliquerThemeOMNI();
  document.body.classList.toggle("matrix-mode", state.matrixMode);
  document.body.classList.toggle("rave-active", state.raveMode);
  setMatrixButtonState();
  setRaveButtonState();
  setCRTButtonState();
  if (state.matrixMode) initMatrixEngine(true);
  synchroniserEffetsAmbiants();
  initPapierBulle();
  initPixelArtPro();
  initGraffiti();
  chargerDilemmeIA();
  genererBoutiqueCosmetique();
  afficherCollectionCartes();
  actualiserCodex();
  chargerPreferencesAudio();
  actualiserInterfaceRadio();
  afficherCapsules();
  afficherSecrets();
  dessinerRoue();
  actualiserRoueQuotidienne();
  rafraichirAffichagePizza();

  const annonceHorsLigne = document.getElementById("offline-reward-banner");
  if (annonceHorsLigne && bonusHorsLigne > 0) {
    annonceHorsLigne.hidden = false;
    annonceHorsLigne.textContent = "🚀 Bon retour ! Ta production a généré " +
      bonusHorsLigne.toLocaleString("fr-FR") +
      " pizzas pendant ton absence (maximum 8 heures).";
  }
  
  const pizzaEl = document.getElementById("pizza-gigante");
  if(pizzaEl) pizzaEl.innerText = state.activeSkin;

  // Compatibilité avec les anciens liens #page-... et ouverture directe des mini-jeux.
  const activePage = document.querySelector("main.content .page.active");
  const routeMatch = window.location.hash.match(/^#page-([a-z0-9-]+)$/i);
  if (routeMatch && (!activePage || activePage.id !== "page-" + routeMatch[1])) {
    switchTab(routeMatch[1]);
  } else {
    const shopCategoryMatch = window.location.hash.match(/^#shop-category-(skins|effects|themes|avatars|gallery)$/i);
    const codexMatch = window.location.hash.match(/^#codex-(all|secrets|collection|store|challenges)$/i);
    const gameMatch = window.location.hash.match(/^#game-([a-z0-9-]+)$/i);
    const dedicatedGameId = activePage && activePage.dataset ? activePage.dataset.omniGamePage : "";
    if (dedicatedGameId && activePage && activePage.id === "page-arcade" &&
        typeof window.ouvrirMiniJeu === "function") {
      window.ouvrirMiniJeu(dedicatedGameId);
    } else if (shopCategoryMatch && activePage && activePage.id === "page-shop" &&
        typeof changerCategorieBoutique === "function") {
      const category = shopCategoryMatch[1].toLowerCase();
      changerCategorieBoutique(category);
      const button = document.querySelector('[data-shop-category="' + category + '"]');
      if (button && typeof button.scrollIntoView === "function") {
        const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.requestAnimationFrame(() => button.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" }));
      }
    } else if (codexMatch && activePage && activePage.id === "page-codex" &&
        typeof window.filtrerCodex === "function") {
      window.filtrerCodex(codexMatch[1].toLowerCase());
    } else if (gameMatch && activePage && activePage.id === "page-arcade" &&
        typeof window.ouvrirMiniJeu === "function") {
      window.ouvrirMiniJeu(gameMatch[1]);
    } else if (window.location.hash && !routeMatch) {
      const anchorId = decodeURIComponent(window.location.hash.slice(1));
      const target = document.getElementById(anchorId);
      if (target && typeof target.scrollIntoView === "function") {
        window.requestAnimationFrame(() => target.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    }
  }
};

window.addEventListener("resize", () => {
  if (!matrixCanvas) return;
  initMatrixEngine();
  if (state.matrixMode && !matrixInterval && !document.hidden &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    matrixInterval = requestAnimationFrame(drawMatrixFrame);
  }
});

setInterval(() => {
  appliquerProductionEcoulee();
  const maintenant = Date.now();
  if (maintenant - dernierAutosaveAt >= OMNI_AUTOSAVE_INTERVAL) {
    sauvegarderDonnees();
  }
}, 1000);

window.addEventListener("pagehide", () => {
  appliquerProductionEcoulee();
  sauvegarderDonnees();
});

/* ==========================================
   OMNI-APP — ARCADE NAVIGATION + SNAKE CYBER
========================================== */

// Jeux actuellement programmés
const omniJeuxDisponibles = ["simon", "snake", "memory", "reflex", "pong", "2048", "morpion", "space", "quiz", "word", "maze", "math", "logic", "slide", "memory-pro", "minesweeper"];



// Ouvrir un mini-jeu depuis le menu
function ouvrirMiniJeu(nom) {
  if (!omniJeuxDisponibles.includes(nom) || !OMNI_GAME_ROUTES[nom]) {
    alert("🚧 Ce mini-jeu arrive dans une prochaine mise à jour !");
    return;
  }

  const destination = new URL(OMNI_GAME_ROUTES[nom], window.location.href);
  if (destination.pathname !== window.location.pathname) {
    jouerEffetSonore("open");
    destination.hash = "game-" + nom;
    window.location.assign(destination.href);
    return;
  }

  // Arrêter le jeu précédent
  jouerEffetSonore("open");
  arreterMiniJeuActif();

  const menu = document.getElementById("omni-arcade-menu");
  const stage = document.getElementById("omni-game-stage");

  if (!menu || !stage) return;

  menu.hidden = true;
  stage.hidden = false;

  // Cacher tous les panneaux
  document.querySelectorAll("#omni-game-stage .omni-game-panel")
    .forEach(panel => panel.hidden = true);

  // Afficher le jeu sélectionné
  const panneau = document.getElementById("omni-game-" + nom);

  if (panneau) {
    panneau.hidden = false;
  }

  // Initialiser Memory
  if (nom === "memory") {
    demarrerMemory();
  }
  if (nom === "memory-pro" && typeof window.initialiserMemoryGalaxy === "function") {
    window.initialiserMemoryGalaxy();
  }
  if (nom === "minesweeper" && typeof window.initialiserDemineur === "function") {
    window.initialiserDemineur();
  }

  // Initialiser Simon
  if (nom === "simon") {
    initialiserScoresSimon();
  }

  // Initialiser Snake
  if (nom === "snake") {
    chargerRecordSnake();
  }

  if (nom === "reflex") initialiserReflexe();
  if (nom === "pong") dessinerPong();
  if (nom === "2048" && !jeu2048Initialise) demarrer2048();
  if (nom === "morpion") initialiserMorpion();
  if (nom === "space") {
    actualiserScoreSpace();
    dessinerSpaceDodger(false);
  }
  if (nom === "quiz") initialiserQuiz();
  if (nom === "slide" && typeof window.initialiserPuzzleGlissant === "function") window.initialiserPuzzleGlissant();
}


// Revenir au menu de l'Arcade
function retourMenuArcade() {
  jouerEffetSonore("nav");

  arreterMiniJeuActif();

  if (document.querySelector("main.content .omni-arcade-game-page")) {
    window.location.assign(OMNI_PAGE_ROUTES.arcade);
    return;
  }

  const menu = document.getElementById("omni-arcade-menu");
  const stage = document.getElementById("omni-game-stage");

  if (menu) menu.hidden = false;
  if (stage) stage.hidden = true;
}


// Arrêter proprement le jeu actif
function arreterMiniJeuActif() {
  // Arrêter Snake
  arreterSnake(false);

  // Arrêter Simon
  simonPlaying = false;

  if (simonInterval) {
    clearInterval(simonInterval);
    simonInterval = null;
  }

  if (simonSequenceTimeout) {
    clearTimeout(simonSequenceTimeout);
    simonSequenceTimeout = null;
  }

  // Arrêter Memory
  if (typeof arreterMemory === "function") {
    arreterMemory();
  }

  // Couper les animations et minuteries des autres mini-jeux
  if (typeof arreterReflexe === "function") arreterReflexe();
  if (typeof arreterPong === "function") arreterPong();
  if (typeof arreterSpaceDodger === "function") arreterSpaceDodger();
  if (typeof arreterQuiz === "function") arreterQuiz();
}






// SNAKE CYBER — VERSION FLUIDE

const snakeCanvas = document.getElementById("snake-canvas");
const snakeCtx = snakeCanvas ? snakeCanvas.getContext("2d") : null;

if (snakeCanvas) {
  snakeCanvas.width = 720;
  snakeCanvas.height = 720;
  snakeCanvas.style.width = "min(100%, 420px)";
  snakeCanvas.style.height = "auto";
}

const SNAKE_CASE = 36;
const SNAKE_TAILLE = 20;
const SNAKE_VITESSE = 115;

let snakeCorps = [];
let snakeAncienCorps = [];
let snakeDirection = "right";
let snakeProchaineDirection = "right";
let snakeNourriture = { x: 12, y: 10 };
let snakeScore = 0;
let snakeRecord = Number(omniStorageGet("omni_snake_best")) || 0;
let snakeEnCours = false;
let snakeAnimationFrame = null;
let snakeDernierPas = 0;
let snakeGameOver = false;

function chargerRecordSnake() {
  snakeRecord = Number(omniStorageGet("omni_snake_best")) || 0;
  afficherScoreSnake();
}

function afficherScoreSnake() {
  const score = document.getElementById("snake-score");
  const record = document.getElementById("snake-best");

  if (score) score.textContent = snakeScore;
  if (record) record.textContent = snakeRecord;
}

function placerNourritureSnake() {
  let valide = false;

  while (!valide) {
    snakeNourriture = {
      x: Math.floor(Math.random() * SNAKE_TAILLE),
      y: Math.floor(Math.random() * SNAKE_TAILLE)
    };

    valide = !snakeCorps.some(
      morceau =>
        morceau.x === snakeNourriture.x &&
        morceau.y === snakeNourriture.y
    );
  }
}

function demarrerSnake() {
  if (!snakeCanvas || !snakeCtx) return;
  jouerEffetSonore("start");

  arreterSnake();

  snakeCorps = [
    { x: 8, y: 10 },
    { x: 7, y: 10 },
    { x: 6, y: 10 }
  ];

  snakeAncienCorps = snakeCorps.map(p => ({ ...p }));
  snakeDirection = "right";
  snakeProchaineDirection = "right";
  snakeScore = 0;
  snakeGameOver = false;
  snakeEnCours = true;
  snakeDernierPas = 0;

  placerNourritureSnake();
  afficherScoreSnake();

  const status = document.getElementById("snake-status");
  if (status) status.textContent = "À toi de jouer !";

  snakeAnimationFrame = requestAnimationFrame(boucleSnake);
}

function changerDirectionSnake(direction) {
  const opposés = {
    up: "down",
    down: "up",
    left: "right",
    right: "left"
  };

  if (!snakeEnCours) return;
  if (opposés[direction] === snakeDirection) return;
  jouerEffetSonore("tap");

  snakeProchaineDirection = direction;
}

function avancerSnake() {
  snakeDirection = snakeProchaineDirection;

  snakeAncienCorps = snakeCorps.map(p => ({ ...p }));

  const tete = { ...snakeCorps[0] };

  if (snakeDirection === "up") tete.y--;
  if (snakeDirection === "down") tete.y++;
  if (snakeDirection === "left") tete.x--;
  if (snakeDirection === "right") tete.x++;

  const mange = (
    tete.x === snakeNourriture.x &&
    tete.y === snakeNourriture.y
  );

  const corpsCollision = mange
    ? snakeCorps
    : snakeCorps.slice(0, -1);

  const collisionMur =
    tete.x < 0 || tete.x >= SNAKE_TAILLE ||
    tete.y < 0 || tete.y >= SNAKE_TAILLE;

  const collisionCorps = corpsCollision.some(
    p => p.x === tete.x && p.y === tete.y
  );

  if (collisionMur || collisionCorps) {
    terminerSnake();
    return;
  }

  snakeCorps.unshift(tete);

  if (mange) {
    jouerEffetSonore("coin");
    snakeScore += 1;

    if (snakeScore > snakeRecord) {
      snakeRecord = snakeScore;
      omniStorageSet("omni_snake_best", snakeRecord);
    }

    placerNourritureSnake();
    afficherScoreSnake();
  } else {
    snakeCorps.pop();
  }
}

function boucleSnake(temps) {
  if (!snakeEnCours) return;

  if (!snakeDernierPas) snakeDernierPas = temps;

  while (temps - snakeDernierPas >= SNAKE_VITESSE) {
    avancerSnake();
    snakeDernierPas += SNAKE_VITESSE;

    if (!snakeEnCours) return;
  }

  const progression = Math.min(
    1,
    (temps - snakeDernierPas) / SNAKE_VITESSE
  );

  dessinerSnake(progression);

  snakeAnimationFrame = requestAnimationFrame(boucleSnake);
}

function positionSnakeLisse(index, progression) {
  const actuel = snakeCorps[index];
  const ancien = snakeAncienCorps[index] || actuel;

  return {
    x: ancien.x + (actuel.x - ancien.x) * progression,
    y: ancien.y + (actuel.y - ancien.y) * progression
  };
}

function dessinerPommeSnake(x, y, temps) {
  const cx = (x + 0.5) * SNAKE_CASE;
  const cy = (y + 0.5) * SNAKE_CASE;
  const pulse = 1 + Math.sin(temps / 180) * 0.045;

  snakeCtx.save();
  snakeCtx.translate(cx, cy);
  snakeCtx.scale(pulse, pulse);

  snakeCtx.shadowColor = "#ff315f";
  snakeCtx.shadowBlur = 22;

  const pomme = snakeCtx.createRadialGradient(-8, -9, 2, 0, 0, 23);
  pomme.addColorStop(0, "#ffb4c5");
  pomme.addColorStop(0.35, "#ff416d");
  pomme.addColorStop(1, "#a90035");

  snakeCtx.fillStyle = pomme;
  snakeCtx.beginPath();
  snakeCtx.moveTo(0, -5);
  snakeCtx.bezierCurveTo(-22, -22, -25, 4, -12, 17);
  snakeCtx.bezierCurveTo(-5, 25, -1, 19, 0, 18);
  snakeCtx.bezierCurveTo(8, 24, 18, 17, 22, 3);
  snakeCtx.bezierCurveTo(28, -13, 11, -23, 0, -5);
  snakeCtx.fill();

  snakeCtx.shadowBlur = 0;

  snakeCtx.strokeStyle = "#75411f";
  snakeCtx.lineWidth = 5;
  snakeCtx.lineCap = "round";
  snakeCtx.beginPath();
  snakeCtx.moveTo(0, -12);
  snakeCtx.quadraticCurveTo(1, -23, 8, -26);
  snakeCtx.stroke();

  snakeCtx.fillStyle = "#70ef9a";
  snakeCtx.beginPath();
  snakeCtx.ellipse(12, -22, 9, 4, -0.55, 0, Math.PI * 2);
  snakeCtx.fill();

  snakeCtx.fillStyle = "#ffffff99";
  snakeCtx.beginPath();
  snakeCtx.ellipse(-10, -5, 4, 7, -0.5, 0, Math.PI * 2);
  snakeCtx.fill();

  snakeCtx.restore();
}

function dessinerSnake(progression = 1) {
  if (!snakeCanvas || !snakeCtx) return;
  const temps = performance.now();
  const ctx = snakeCtx;
  const taille = snakeCanvas.width;

  ctx.clearRect(0, 0, taille, taille);

  const fond = ctx.createLinearGradient(0, 0, taille, taille);
  fond.addColorStop(0, "#07172a");
  fond.addColorStop(1, "#10112b");
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, taille, taille);

  ctx.strokeStyle = "#38bdf811";
  ctx.lineWidth = 1;

  for (let i = 0; i <= SNAKE_TAILLE; i++) {
    const pos = i * SNAKE_CASE;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, taille);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(taille, pos);
    ctx.stroke();
  }

  dessinerPommeSnake(
    snakeNourriture.x,
    snakeNourriture.y,
    temps
  );

  if (snakeCorps.length === 0) return;

  const positions = snakeCorps.map((_, i) =>
    positionSnakeLisse(i, progression)
  );

  // Corps lumineux et arrondi
  if (positions.length > 1) {
    const gradient = ctx.createLinearGradient(0, 0, taille, taille);
    gradient.addColorStop(0, "#a3ffca");
    gradient.addColorStop(0.5, "#28d98a");
    gradient.addColorStop(1, "#087b70");

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 27;
    ctx.strokeStyle = gradient;
    ctx.shadowColor = "#36ffad";
    ctx.shadowBlur = 16;

    ctx.beginPath();

    positions.forEach((p, i) => {
      const px = (p.x + 0.5) * SNAKE_CASE;
      const py = (p.y + 0.5) * SNAKE_CASE;

      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });

    ctx.stroke();
    ctx.restore();

    // Reflet sur le corps
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#e0fff477";

    ctx.beginPath();

    positions.forEach((p, i) => {
      const px = (p.x + 0.5) * SNAKE_CASE;
      const py = (p.y + 0.5) * SNAKE_CASE;

      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });

    ctx.stroke();
    ctx.restore();
  }

  // Tête
  const tete = positions[0];
  const hx = (tete.x + 0.5) * SNAKE_CASE;
  const hy = (tete.y + 0.5) * SNAKE_CASE;

  const teteGradient = ctx.createRadialGradient(
    hx - 7, hy - 8, 2, hx, hy, 22
  );
  teteGradient.addColorStop(0, "#e2ffe9");
  teteGradient.addColorStop(0.35, "#65ffc0");
  teteGradient.addColorStop(1, "#0da978");

  ctx.save();
  ctx.fillStyle = teteGradient;
  ctx.shadowColor = "#48ffbd";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(hx, hy, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Yeux orientés selon la direction
  let yeux = [];

  if (snakeDirection === "right") yeux = [[7, -7], [7, 7]];
  if (snakeDirection === "left") yeux = [[-7, -7], [-7, 7]];
  if (snakeDirection === "up") yeux = [[-7, -7], [7, -7]];
  if (snakeDirection === "down") yeux = [[-7, 7], [7, 7]];

  yeux.forEach(([ox, oy]) => {
    ctx.fillStyle = "#073b37";
    ctx.beginPath();
    ctx.arc(hx + ox, hy + oy, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(hx + ox - 1, hy + oy - 1, 1.3, 0, Math.PI * 2);
    ctx.fill();
  });

  if (snakeGameOver) {
    ctx.fillStyle = "#050b1dcc";
    ctx.fillRect(0, 0, taille, taille);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 48px Arial";
    ctx.fillText("PARTIE TERMINÉE", taille / 2, taille / 2 - 12);

    ctx.fillStyle = "#63f5ff";
    ctx.font = "26px Arial";
    ctx.fillText(
      "Score : " + snakeScore,
      taille / 2,
      taille / 2 + 35
    );
  }
}

function terminerSnake() {
  jouerEffetSonore("crash");
  snakeEnCours = false;
  snakeGameOver = true;

  if (snakeAnimationFrame) {
    cancelAnimationFrame(snakeAnimationFrame);
  }

  dessinerSnake(1);

  const status = document.getElementById("snake-status");
  if (status) status.textContent = "Partie terminée ! Relance une partie pour rejouer.";
}

function arreterSnake(redessiner = false) {
  snakeEnCours = false;

  if (snakeAnimationFrame) {
    cancelAnimationFrame(snakeAnimationFrame);
    snakeAnimationFrame = null;
  }

  if (redessiner && snakeCanvas) {
    dessinerSnake(1);
  }
}

if (snakeCanvas) {
  // Commandes au pointeur : souris, doigt ou stylet.
  snakeCanvas.style.touchAction = "none";
  function orienterSnakeDepuisPointeur(event) {
    if (!snakeEnCours || snakeCorps.length === 0) return;
    const rect = snakeCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
  
    const x = (event.clientX - rect.left) * (snakeCanvas.width / rect.width);
    const y = (event.clientY - rect.top) * (snakeCanvas.height / rect.height);
    const tete = snakeCorps[0];
    const dx = x - (tete.x + 0.5) * SNAKE_CASE;
    const dy = y - (tete.y + 0.5) * SNAKE_CASE;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  
    if (Math.abs(dx) > Math.abs(dy)) {
      changerDirectionSnake(dx > 0 ? "right" : "left");
    } else {
      changerDirectionSnake(dy > 0 ? "down" : "up");
    }
  }
  snakeCanvas.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch" || event.pointerType === "pen") {
      event.preventDefault();
      orienterSnakeDepuisPointeur(event);
    }
  });
  snakeCanvas.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" && event.buttons === 0) return;
    orienterSnakeDepuisPointeur(event);
  });
}

// Commandes au clavier : flèches et ZQSD
document.addEventListener("keydown", event => {
  const panneau = document.getElementById("omni-game-snake");
  if (event.target && event.target.closest &&
      event.target.closest("input, textarea, select, [contenteditable='true']")) return;

  if (!panneau || panneau.hidden || !snakeEnCours) return;

  const directions = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    z: "up",
    Z: "up",
    s: "down",
    S: "down",
    q: "left",
    Q: "left",
    d: "right",
    D: "right"
  };

  if (directions[event.key]) {
    event.preventDefault();
    changerDirectionSnake(directions[event.key]);
  }
});

chargerRecordSnake();

/* ==========================================
   OMNI-APP — MEMORY MATRIX
========================================== */

let memoryCartes = [];
let memorySelection = [];
let memoryVerrouille = false;

let memoryCoups = 0;
let memoryPairesTrouvees = 0;
let memoryTimeout = null;

let memoryMeilleurScore =
  Number(omniStorageGet("omni_memory_best_moves")) || 0;
// ============================================
// OMNI FUTURE — COLLECTION DE 30 MOTIFS
// ============================================

const MEMORY_MOTIFS = [

  // ⚡ FAMILLE ÉLECTRIQUE
  { id: "electric-01", famille: "electric", primaire: "#38bdf8", secondaire: "#1d4ed8", decoration: "⚡" },
  { id: "electric-02", famille: "electric", primaire: "#00e5ff", secondaire: "#2563eb", decoration: "✦" },
  { id: "electric-03", famille: "electric", primaire: "#60a5fa", secondaire: "#1e40af", decoration: "ϟ" },
  { id: "electric-04", famille: "electric", primaire: "#22d3ee", secondaire: "#0e7490", decoration: "◇" },
  { id: "electric-05", famille: "electric", primaire: "#818cf8", secondaire: "#4338ca", decoration: "✧" },

  // 🌈 FAMILLE HOLOGRAPHIQUE
  { id: "holo-01", famille: "holographic", primaire: "#c084fc", secondaire: "#ec4899", decoration: "✧" },
  { id: "holo-02", famille: "holographic", primaire: "#e879f9", secondaire: "#8b5cf6", decoration: "◇" },
  { id: "holo-03", famille: "holographic", primaire: "#a78bfa", secondaire: "#22d3ee", decoration: "⟡" },
  { id: "holo-04", famille: "holographic", primaire: "#f0abfc", secondaire: "#6366f1", decoration: "❖" },
  { id: "holo-05", famille: "holographic", primaire: "#c4b5fd", secondaire: "#db2777", decoration: "✺" },

  // 💻 FAMILLE TECHNOLOGIQUE
  { id: "tech-01", famille: "circuit", primaire: "#22c55e", secondaire: "#0f766e", decoration: "⌘" },
  { id: "tech-02", famille: "circuit", primaire: "#34d399", secondaire: "#065f46", decoration: "⊞" },
  { id: "tech-03", famille: "circuit", primaire: "#2dd4bf", secondaire: "#155e75", decoration: "▦" },
  { id: "tech-04", famille: "circuit", primaire: "#84cc16", secondaire: "#166534", decoration: "◉" },
  { id: "tech-05", famille: "circuit", primaire: "#38bdf8", secondaire: "#075985", decoration: "⌬" },

  // 🌌 FAMILLE COSMIQUE
  { id: "cosmic-01", famille: "cosmic", primaire: "#818cf8", secondaire: "#312e81", decoration: "✧" },
  { id: "cosmic-02", famille: "cosmic", primaire: "#c084fc", secondaire: "#4c1d95", decoration: "☾" },
  { id: "cosmic-03", famille: "cosmic", primaire: "#60a5fa", secondaire: "#1e3a8a", decoration: "✦" },
  { id: "cosmic-04", famille: "cosmic", primaire: "#e879f9", secondaire: "#701a75", decoration: "◌" },
  { id: "cosmic-05", famille: "cosmic", primaire: "#a5b4fc", secondaire: "#3730a3", decoration: "✺" },

  // 🔥 FAMILLE ÉNERGÉTIQUE
  { id: "energy-01", famille: "energy", primaire: "#f97316", secondaire: "#9a3412", decoration: "✹" },
  { id: "energy-02", famille: "energy", primaire: "#fb7185", secondaire: "#9f1239", decoration: "✧" },
  { id: "energy-03", famille: "energy", primaire: "#facc15", secondaire: "#a16207", decoration: "✴" },
  { id: "energy-04", famille: "energy", primaire: "#ef4444", secondaire: "#7f1d1d", decoration: "⬡" },
  { id: "energy-05", famille: "energy", primaire: "#f472b6", secondaire: "#9d174d", decoration: "❋" },

  // 🪙 FAMILLE MÉTALLIQUE
  { id: "metal-01", famille: "metal", primaire: "#cbd5e1", secondaire: "#475569", decoration: "◈" },
  { id: "metal-02", famille: "metal", primaire: "#94a3b8", secondaire: "#334155", decoration: "✦" },
  { id: "metal-03", famille: "metal", primaire: "#e2e8f0", secondaire: "#64748b", decoration: "⬡" },
  { id: "metal-04", famille: "metal", primaire: "#a1a1aa", secondaire: "#52525b", decoration: "⌘" },
  { id: "metal-05", famille: "metal", primaire: "#f8fafc", secondaire: "#64748b", decoration: "❖" }

];


// MÉMORISER LE MOTIF PRÉCÉDENT
let memoryMotifPrecedent = null;
let memoryMotifActuel = null;


// CHOISIR UN MOTIF SANS RÉPÉTER LE PRÉCÉDENT
function choisirMotifMemory() {

  if (memoryMotifPrecedent === null) {
    try {
      memoryMotifPrecedent =
        omniStorageGet("omni_memory_last_back_motif");
    } catch (erreur) {
      memoryMotifPrecedent = "";
    }
  }

  const motifsDisponibles = MEMORY_MOTIFS.filter(
    motif => motif.id !== memoryMotifPrecedent
  );

  const collection = motifsDisponibles.length
    ? motifsDisponibles
    : MEMORY_MOTIFS;

  const choix = collection[
    Math.floor(Math.random() * collection.length)
  ];

  memoryMotifPrecedent = choix.id;

  try {
    omniStorageSet(
      "omni_memory_last_back_motif",
      choix.id
    );
  } catch (erreur) {
    // Le motif reste utilisable pendant cette session.
  }

  return choix;
}

// AFFICHER LES STATISTIQUES
function actualiserAffichageMemory() {
  const coups = document.getElementById("memory-moves");
  const paires = document.getElementById("memory-pairs");
  const record = document.getElementById("memory-best");

  if (coups) coups.textContent = memoryCoups;
  if (paires) paires.textContent = memoryPairesTrouvees;

  if (record) {
    record.textContent = memoryMeilleurScore
      ? `${memoryMeilleurScore} coups`
      : "--";
  }
}


// MÉLANGER LES CARTES
function melangerCartesMemory(cartes) {
  for (let i = cartes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cartes[i], cartes[j]] = [cartes[j], cartes[i]];
  }

  return cartes;
}


// DÉMARRER UNE NOUVELLE PARTIE
function demarrerMemory() {
  jouerEffetSonore("start");


  const grille = document.getElementById("memory-grid");
  const statut = document.getElementById("memory-status");

  if (!grille) return;

  if (memoryTimeout !== null) {
    clearTimeout(memoryTimeout);
    memoryTimeout = null;
  }

  // Choisir un nouveau dos de carte OMNI
  memoryMotifActuel = choisirMotifMemory();

  // Les 8 cartes originales
  const cartesBase = [
    { symbole: "✦", nom: "NOVA", code: "NX-01", couleur: "#38bdf8" },
    { symbole: "◈", nom: "PHANTOM", code: "NX-02", couleur: "#a855f7" },
    { symbole: "⬡", nom: "PULSE", code: "NX-03", couleur: "#22c55e" },
    { symbole: "⟡", nom: "ORBIT", code: "NX-04", couleur: "#f59e0b" },
    { symbole: "◎", nom: "CORE", code: "NX-05", couleur: "#ec4899" },
    { symbole: "⌘", nom: "GLITCH", code: "NX-06", couleur: "#06b6d4" },
    { symbole: "△", nom: "QUANTUM", code: "NX-07", couleur: "#ef4444" },
    { symbole: "✧", nom: "ECLIPSE", code: "NX-08", couleur: "#c084fc" }
  ];

  // Créer les 16 cartes et les mélanger
  memoryCartes = melangerCartesMemory(
    [...cartesBase, ...cartesBase].map(carte => ({
      ...carte,
      trouvee: false
    }))
  );

  memorySelection = [];
  memoryVerrouille = false;
  memoryCoups = 0;
  memoryPairesTrouvees = 0;

  // Générer les cartes
  grille.innerHTML = memoryCartes.map((carte, index) => {

    const decalageX = Math.round((Math.random() - 0.5) * 220);
    const decalageY = Math.round((Math.random() - 0.5) * 160);
    const rotation = Math.round((Math.random() - 0.5) * 100);

    return `
      <button
        type="button"
        class="omni-memory-card"
        data-memory-index="${index}"
        aria-label="Retourner la carte ${index + 1}"
        style="
          --deal-index: ${index};
          --shuffle-x: ${decalageX}px;
          --shuffle-y: ${decalageY}px;
          --shuffle-rotation: ${rotation}deg;
        "
        onclick="retournerCarteMemory(${index})"
      >

        <span
          class="memory-card-back"
          data-memory-family="${memoryMotifActuel.famille}"
          style="
            --back-primary: ${memoryMotifActuel.primaire};
            --back-secondary: ${memoryMotifActuel.secondaire};
          "
        >
          <span class="memory-back-pattern" aria-hidden="true">
            ${memoryMotifActuel.decoration}
          </span>

          <span class="memory-back-question" aria-hidden="true">
            ?
          </span>
        </span>

        <span
          class="memory-card-symbol"
          style="--card-accent: ${carte.couleur};"
        >
          <span class="memory-trading-card">

            <span class="memory-card-topline">
              <span>${carte.code}</span>
              <span>✦</span>
            </span>

            <span class="memory-card-art">
              ${carte.symbole}
            </span>

            <span class="memory-card-name">
              ${carte.nom}
            </span>

            <span class="memory-card-bottomline">
              OMNI • COLLECTIBLE
            </span>

          </span>
        </span>

      </button>
    `;

  }).join("");

  if (statut) {
    statut.textContent =
      `✨ Nouveau design OMNI : ${memoryMotifActuel.id} ! Trouve les 8 paires.`;
  }

  actualiserAffichageMemory();
}


// RETOURNER UNE CARTE
function retournerCarteMemory(index) {

  if (memoryVerrouille) return;

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= memoryCartes.length
  ) return;

  const carte = memoryCartes[index];

  if (!carte || carte.trouvee) return;
  if (memorySelection.includes(index)) return;
  jouerEffetSonore("flip");

  const grille = document.getElementById("memory-grid");

  const bouton = grille?.querySelector(
    `[data-memory-index="${index}"]`
  );

  if (!bouton) return;

  bouton.classList.add("is-flipped");
  memorySelection.push(index);

  // Deux cartes sont retournées
  if (memorySelection.length === 2) {

    memoryCoups++;
    actualiserAffichageMemory();

    const [premiereIndex, deuxiemeIndex] = memorySelection;

    const premiere = memoryCartes[premiereIndex];
    const deuxieme = memoryCartes[deuxiemeIndex];

    // LES DEUX CARTES SONT IDENTIQUES
    if (premiere.symbole === deuxieme.symbole) {

      premiere.trouvee = true;
      deuxieme.trouvee = true;

      const boutonA = grille.querySelector(
        `[data-memory-index="${premiereIndex}"]`
      );

      const boutonB = grille.querySelector(
        `[data-memory-index="${deuxiemeIndex}"]`
      );

      boutonA?.classList.add("is-flipped", "is-matched");
      boutonB?.classList.add("is-flipped", "is-matched");

      memoryPairesTrouvees++;
      jouerEffetSonore("match");
      memorySelection = [];

      const statut = document.getElementById("memory-status");

      if (statut) {
        statut.textContent = "✨ Paire trouvée ! Elle est conservée !";
      }

      actualiserAffichageMemory();

      if (memoryPairesTrouvees === 8) {
        terminerMemory();
      }

    } else {

      // LES DEUX CARTES SONT DIFFÉRENTES
      jouerEffetSonore("error");
      memoryVerrouille = true;

      const statut = document.getElementById("memory-status");

      if (statut) {
        statut.textContent = "❌ Pas de correspondance. Réessaie !";
      }

      const cartesAretourner = [...memorySelection];

      memoryTimeout = setTimeout(() => {

        cartesAretourner.forEach(carteIndex => {

          const carteBouton = grille.querySelector(
            `[data-memory-index="${carteIndex}"]`
          );

          carteBouton?.classList.remove("is-flipped");

        });

        memorySelection = [];
        memoryVerrouille = false;
        memoryTimeout = null;

        if (statut) {
          statut.textContent = "À toi de jouer ! Trouve les autres paires.";
        }

      }, 800);
    }
  }
}


// FIN DE PARTIE
function terminerMemory() {
  jouerEffetSonore("win");
  const statut = document.getElementById("memory-status");

  let nouveauRecord = false;

  if (
    memoryMeilleurScore === 0 ||
    memoryCoups < memoryMeilleurScore
  ) {
    memoryMeilleurScore = memoryCoups;

    omniStorageSet(
      "omni_memory_best_moves",
      String(memoryMeilleurScore)
    );

    nouveauRecord = true;
  }

  if (statut) {
    statut.textContent = nouveauRecord
      ? `🏆 NOUVEAU RECORD ! ${memoryCoups} coups pour trouver les 8 paires !`
      : `🎉 BRAVO ! Tu as trouvé les 8 paires en ${memoryCoups} coups !`;
  }

  actualiserAffichageMemory();
}


// ARRÊTER LE MEMORY
function arreterMemory() {
  if (memoryTimeout !== null) {
    clearTimeout(memoryTimeout);
    memoryTimeout = null;
  }

  memorySelection = [];
  memoryVerrouille = true;
}


// Arrêter les jeux lorsqu'on quitte l'onglet Arcade
document.addEventListener("click", function(event) {
  const boutonNavigation = event.target.closest(
    ".bottom-nav .nav-item, .more-menu-item"
  );

  if (
    boutonNavigation &&
    boutonNavigation.id !== "btn-arcade"
  ) {
    arreterMiniJeuActif();
  }
});


/* =========================================================
   MINI-JEUX OMNI-APP — RÉFLEXE, PONG, 2048, MORPION,
   SPACE DODGER ET QUIZ
========================================================= */

/* RÉFLEXE NÉON */
let reflexTimer = null;
let reflexEtat = "idle";
let reflexDebut = 0;
let reflexRecord = Number(omniStorageGet("omni_reflex_best")) || 0;

function actualiserReflexe() {
  const best = document.getElementById("reflex-best");
  if (best) best.textContent = reflexRecord ? reflexRecord + " ms" : "--";
}

function initialiserReflexe() {
  if (reflexTimer !== null) clearTimeout(reflexTimer);
  reflexTimer = null;
  reflexEtat = "idle";
  const cible = document.getElementById("reflex-target");
  const statut = document.getElementById("reflex-status");
  const temps = document.getElementById("reflex-time");
  const bouton = document.getElementById("reflex-start");
  if (cible) cible.classList.remove("ready", "waiting");
  if (statut) statut.textContent = "APPUIE SUR DÉMARRER";
  if (temps) temps.textContent = "--";
  if (bouton) bouton.disabled = false;
  actualiserReflexe();
}

function demarrerReflexe() {
  if (reflexTimer !== null) clearTimeout(reflexTimer);
  const cible = document.getElementById("reflex-target");
  const statut = document.getElementById("reflex-status");
  const bouton = document.getElementById("reflex-start");
  const temps = document.getElementById("reflex-time");
  if (!cible || !statut) return;
  jouerEffetSonore("start");

  reflexEtat = "waiting";
  cible.classList.remove("ready");
  cible.classList.add("waiting");
  statut.textContent = "ATTENDS LE SIGNAL VERT…";
  if (temps) temps.textContent = "--";
  if (bouton) bouton.disabled = true;

  const delai = 1300 + Math.random() * 2200;
  reflexTimer = setTimeout(() => {
    if (reflexEtat !== "waiting") return;
    reflexEtat = "ready";
    reflexDebut = performance.now();
    jouerEffetSonore("signal");
    cible.classList.remove("waiting");
    cible.classList.add("ready");
    statut.textContent = "MAINTENANT ! CLIQUE !";
  }, delai);
}

function cliquerReflexe() {
  const cible = document.getElementById("reflex-target");
  const statut = document.getElementById("reflex-status");
  const temps = document.getElementById("reflex-time");
  const bouton = document.getElementById("reflex-start");
  if (!cible || !statut) return;

  if (reflexEtat === "waiting") {
    if (reflexTimer !== null) clearTimeout(reflexTimer);
    reflexTimer = null;
    reflexEtat = "idle";
    jouerEffetSonore("error");
    cible.classList.remove("waiting", "ready");
    statut.textContent = "TROP TÔT ! Recommence.";
    if (bouton) bouton.disabled = false;
    return;
  }

  if (reflexEtat !== "ready") {
    statut.textContent = "Clique d'abord sur DÉMARRER.";
    return;
  }

  const reaction = Math.max(0, Math.round(performance.now() - reflexDebut));
  jouerEffetSonore("success");
  reflexEtat = "idle";
  reflexTimer = null;
  cible.classList.remove("ready", "waiting");
  if (temps) temps.textContent = reaction + " ms";

  if (reflexRecord === 0 || reaction < reflexRecord) {
    reflexRecord = reaction;
    omniStorageSet("omni_reflex_best", String(reflexRecord));
    statut.textContent = "🏆 NOUVEAU RECORD ! " + reaction + " ms";
  } else {
    statut.textContent = reaction < 250 ? "⚡ ÉCLAIR ! " + reaction + " ms" : "Bien joué ! " + reaction + " ms";
  }

  if (bouton) bouton.disabled = false;
  actualiserReflexe();
}

function arreterReflexe() {
  if (reflexTimer !== null) clearTimeout(reflexTimer);
  reflexTimer = null;
  if (reflexEtat === "waiting" || reflexEtat === "ready") {
    reflexEtat = "idle";
    const cible = document.getElementById("reflex-target");
    const statut = document.getElementById("reflex-status");
    const bouton = document.getElementById("reflex-start");
    if (cible) cible.classList.remove("ready", "waiting");
    if (statut) statut.textContent = "Partie arrêtée. Tu peux recommencer.";
    if (bouton) bouton.disabled = false;
  }
}

/* PONG NÉON — RAQUETTES HORIZONTALES ET ADVERSAIRE AUTOMATIQUE */
const PONG_LARGEUR = 480;
const PONG_HAUTEUR = 320;
const PONG_RAQUETTE_L = 88;
const PONG_RAQUETTE_H = 12;
let pongCanvas = null;
let pongCtx = null;
let pongAnimation = null;
let pongEnCours = false;
let pongDerniereImage = 0;
let pongJoueurX = 196;
let pongJoueurCibleX = 196;
let pongRaquetteIdleAnimation = null;
let pongRaquetteIdleDerniereImage = 0;
let pongCpuX = 196;
let pongScoreJoueur = 0;
let pongScoreCpu = 0;
let pongBalle = { x: 240, y: 160, vx: 3.1, vy: 3.4, r: 7 };

function installerCommandesPointeurPong() {
  if (!pongCanvas || pongCanvas.dataset.pointerReady === "true") return;
  pongCanvas.dataset.pointerReady = "true";
  pongCanvas.style.touchAction = "none";

  const positionnerRaquette = event => {
    const rect = pongCanvas.getBoundingClientRect();
    if (!rect.width) return;
    const x = ((event.clientX - rect.left) / rect.width) * PONG_LARGEUR;
    pongJoueurCibleX = Math.max(0, Math.min(
      PONG_LARGEUR - PONG_RAQUETTE_L,
      x - PONG_RAQUETTE_L / 2
    ));
    if (!pongEnCours && pongRaquetteIdleAnimation === null) {
      pongRaquetteIdleDerniereImage = 0;
      pongRaquetteIdleAnimation = requestAnimationFrame(animerRaquettePongHorsJeu);
    }
  };

  pongCanvas.addEventListener("pointerdown", event => {
    if (event.button > 0) return;
    event.preventDefault();
    positionnerRaquette(event);
    try { pongCanvas.setPointerCapture(event.pointerId); } catch (error) {}
  });
  pongCanvas.addEventListener("pointermove", event => {
    if (event.pointerType === "mouse" || event.buttons > 0) positionnerRaquette(event);
  });
}

function obtenirCanvasPong() {
  if (!pongCanvas) {
    pongCanvas = document.getElementById("pong-canvas");
    if (pongCanvas) {
      pongCtx = pongCanvas.getContext("2d");
      installerCommandesPointeurPong();
    }
  }
  return pongCanvas && pongCtx;
}

function mettreAJourScorePong() {
  const joueur = document.getElementById("pong-player-score");
  const cpu = document.getElementById("pong-cpu-score");
  if (joueur) joueur.textContent = String(pongScoreJoueur);
  if (cpu) cpu.textContent = String(pongScoreCpu);
}

function dessinerPong() {
  if (!obtenirCanvasPong()) return;
  const ctx = pongCtx;
  ctx.clearRect(0, 0, PONG_LARGEUR, PONG_HAUTEUR);
  const fond = ctx.createLinearGradient(0, 0, PONG_LARGEUR, PONG_HAUTEUR);
  fond.addColorStop(0, "#101d38");
  fond.addColorStop(1, "#070b18");
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, PONG_LARGEUR, PONG_HAUTEUR);

  ctx.strokeStyle = "#38e8ff55";
  ctx.lineWidth = 2;
  ctx.setLineDash([9, 10]);
  ctx.beginPath();
  ctx.moveTo(0, PONG_HAUTEUR / 2);
  ctx.lineTo(PONG_LARGEUR, PONG_HAUTEUR / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.shadowBlur = 18;
  ctx.shadowColor = "#c084fc";
  ctx.fillStyle = "#c084fc";
  ctx.fillRect(pongCpuX, 18, PONG_RAQUETTE_L, PONG_RAQUETTE_H);
  ctx.shadowColor = "#38e8ff";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#38e8ff";
  ctx.fillRect(pongJoueurX, PONG_HAUTEUR - 30, PONG_RAQUETTE_L, PONG_RAQUETTE_H);

  ctx.beginPath();
  ctx.arc(pongBalle.x, pongBalle.y, pongBalle.r, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#ffffff";
  ctx.shadowBlur = 20;
  ctx.fill();
  ctx.shadowBlur = 0;

  if (!pongEnCours) {
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "bold 17px Arial";
    ctx.fillText("PREMIER À 5 POINTS", PONG_LARGEUR / 2, 155);
  }
}

function lancerBallePong(direction) {
  pongBalle = {
    x: PONG_LARGEUR / 2,
    y: PONG_HAUTEUR / 2,
    vx: (Math.random() > 0.5 ? 1 : -1) * (2.8 + Math.random() * 0.8),
    vy: direction * 3.4,
    r: 7
  };
}

function demarrerPong() {
  jouerEffetSonore("start");

  if (!obtenirCanvasPong() || pongEnCours) return;
  if (pongAnimation !== null) cancelAnimationFrame(pongAnimation);
  pongScoreJoueur = 0;
  pongScoreCpu = 0;
  if (pongRaquetteIdleAnimation !== null) {
    cancelAnimationFrame(pongRaquetteIdleAnimation);
  }
  pongRaquetteIdleAnimation = null;
  pongRaquetteIdleDerniereImage = 0;
  pongJoueurX = (PONG_LARGEUR - PONG_RAQUETTE_L) / 2;
  pongJoueurCibleX = pongJoueurX;
  pongCpuX = pongJoueurX;
  lancerBallePong(Math.random() > 0.5 ? 1 : -1);
  mettreAJourScorePong();
  pongEnCours = true;
  const boutonJouer = document.getElementById("pong-start");
  if (boutonJouer) boutonJouer.disabled = true;
  pongDerniereImage = 0;
  const statut = document.getElementById("pong-status");
  if (statut) statut.textContent = "À toi de renvoyer la balle ! Flèches gauche/droite ou boutons.";
  pongAnimation = requestAnimationFrame(bouclePong);
  dessinerPong();
}

// Quand la partie est au repos, on anime aussi la raquette pour que les
// boutons restent agréables à utiliser avant le lancement d'une manche.
function animerRaquettePongHorsJeu(timestamp) {
  if (pongEnCours) {
    pongRaquetteIdleAnimation = null;
    pongRaquetteIdleDerniereImage = 0;
    return;
  }

  const facteur = pongRaquetteIdleDerniereImage
    ? Math.min((timestamp - pongRaquetteIdleDerniereImage) / 16.67, 2)
    : 1;
  pongRaquetteIdleDerniereImage = timestamp;

  const ecart = pongJoueurCibleX - pongJoueurX;
  pongJoueurX += ecart * (1 - Math.pow(0.82, facteur));

  if (Math.abs(pongJoueurCibleX - pongJoueurX) < 0.35) {
    pongJoueurX = pongJoueurCibleX;
    pongRaquetteIdleAnimation = null;
    pongRaquetteIdleDerniereImage = 0;
    dessinerPong();
    return;
  }

  dessinerPong();
  pongRaquetteIdleAnimation = requestAnimationFrame(animerRaquettePongHorsJeu);
}

function deplacerRaquettePong(direction) {
  jouerEffetSonore("tap");

  const sens = direction === "left" ? -1 : 1;
  // Un clic donne un vrai déplacement, mais la raquette glisse jusqu'à sa cible.
  pongJoueurCibleX = Math.max(
    0,
    Math.min(PONG_LARGEUR - PONG_RAQUETTE_L, pongJoueurCibleX + sens * 90)
  );

  if (!pongEnCours && pongRaquetteIdleAnimation === null) {
    pongRaquetteIdleDerniereImage = 0;
    pongRaquetteIdleAnimation = requestAnimationFrame(animerRaquettePongHorsJeu);
  }
}

function bouclePong(timestamp) {
  if (!pongEnCours) return;
  const facteur = pongDerniereImage ? Math.min((timestamp - pongDerniereImage) / 16.67, 2) : 1;
  pongDerniereImage = timestamp;

  // La raquette suit sa position cible avec une accélération douce.
  const ecartRaquette = pongJoueurCibleX - pongJoueurX;
  pongJoueurX += ecartRaquette * (1 - Math.pow(0.82, facteur));
  if (Math.abs(pongJoueurCibleX - pongJoueurX) < 0.35) {
    pongJoueurX = pongJoueurCibleX;
  }

  pongBalle.x += pongBalle.vx * facteur;
  pongBalle.y += pongBalle.vy * facteur;

  if (pongBalle.x - pongBalle.r <= 0) {
    jouerEffetSonore("bounce");
    pongBalle.x = pongBalle.r;
    pongBalle.vx = Math.abs(pongBalle.vx);
  } else if (pongBalle.x + pongBalle.r >= PONG_LARGEUR) {
    jouerEffetSonore("bounce");
    pongBalle.x = PONG_LARGEUR - pongBalle.r;
    pongBalle.vx = -Math.abs(pongBalle.vx);
  }

  const cibleCpu = Math.max(0, Math.min(PONG_LARGEUR - PONG_RAQUETTE_L, pongBalle.x - PONG_RAQUETTE_L / 2));
  const ecartCpu = cibleCpu - pongCpuX;
  pongCpuX += Math.max(-2.6 * facteur, Math.min(2.6 * facteur, ecartCpu));

  const yJoueur = PONG_HAUTEUR - 30;
  if (pongBalle.vy > 0 &&
      pongBalle.y + pongBalle.r >= yJoueur &&
      pongBalle.y - pongBalle.r <= yJoueur + PONG_RAQUETTE_H &&
      pongBalle.x >= pongJoueurX - pongBalle.r &&
      pongBalle.x <= pongJoueurX + PONG_RAQUETTE_L + pongBalle.r) {
    jouerEffetSonore("bounce");
    pongBalle.y = yJoueur - pongBalle.r;
    pongBalle.vy = -Math.abs(pongBalle.vy) * 1.025;
    const decalage = (pongBalle.x - (pongJoueurX + PONG_RAQUETTE_L / 2)) / (PONG_RAQUETTE_L / 2);
    pongBalle.vx += decalage * 1.05;
  }

  const yCpu = 18 + PONG_RAQUETTE_H;
  if (pongBalle.vy < 0 &&
      pongBalle.y - pongBalle.r <= yCpu &&
      pongBalle.y + pongBalle.r >= yCpu - PONG_RAQUETTE_H &&
      pongBalle.x >= pongCpuX - pongBalle.r &&
      pongBalle.x <= pongCpuX + PONG_RAQUETTE_L + pongBalle.r) {
    jouerEffetSonore("bounce");
    pongBalle.y = yCpu + pongBalle.r;
    pongBalle.vy = Math.abs(pongBalle.vy) * 1.015;
    const decalageCpu = (pongBalle.x - (pongCpuX + PONG_RAQUETTE_L / 2)) / (PONG_RAQUETTE_L / 2);
    pongBalle.vx += decalageCpu * 0.75;
  }

  if (pongBalle.y < -pongBalle.r) {
    jouerEffetSonore("success");
    pongScoreJoueur++;
    mettreAJourScorePong();
    if (pongScoreJoueur >= 5) return terminerPong("🏆 Victoire ! Tu as battu l'ordinateur.");
    lancerBallePong(1);
  } else if (pongBalle.y > PONG_HAUTEUR + pongBalle.r) {
    jouerEffetSonore("error");
    pongScoreCpu++;
    mettreAJourScorePong();
    if (pongScoreCpu >= 5) return terminerPong("🤖 L'ordinateur gagne cette manche. Retente ta chance !");
    lancerBallePong(-1);
  }

  dessinerPong();
  pongAnimation = requestAnimationFrame(bouclePong);
}

function terminerPong(message) {
  jouerEffetSonore(message.includes("Victoire") ? "win" : "crash");
  pongEnCours = false;
  const boutonJouer = document.getElementById("pong-start");
  if (boutonJouer) boutonJouer.disabled = false;
  if (pongAnimation !== null) cancelAnimationFrame(pongAnimation);
  pongAnimation = null;
  const statut = document.getElementById("pong-status");
  if (statut) statut.textContent = message + " Clique sur JOUER pour une revanche.";
  dessinerPong();
}

function arreterPong() {
  const etaitEnCours = pongEnCours;
  pongEnCours = false;
  if (pongAnimation !== null) cancelAnimationFrame(pongAnimation);
  pongAnimation = null;
  if (pongRaquetteIdleAnimation !== null) {
    cancelAnimationFrame(pongRaquetteIdleAnimation);
  }
  pongRaquetteIdleAnimation = null;
  pongRaquetteIdleDerniereImage = 0;
  const boutonJouer = document.getElementById("pong-start");
  if (boutonJouer) boutonJouer.disabled = false;
  const statut = document.getElementById("pong-status");
  if (etaitEnCours && statut) statut.textContent = "Partie interrompue. Clique sur JOUER pour recommencer.";
}

/* 2048 CYBER */
let grille2048 = Array(16).fill(0);
let score2048 = 0;
let meilleur2048 = Number(omniStorageGet("omni_2048_best")) || 0;
let jeu2048Initialise = false;
let jeu2048Actif = false;
let victoire2048 = false;

function statut2048(message) {
  const element = document.getElementById("2048-status");
  if (element) element.textContent = message;
}

function ajouterTuile2048() {
  const casesVides = [];
  grille2048.forEach((valeur, index) => {
    if (valeur === 0) casesVides.push(index);
  });
  if (!casesVides.length) return;
  const index = casesVides[Math.floor(Math.random() * casesVides.length)];
  grille2048[index] = Math.random() < 0.9 ? 2 : 4;
}

function afficher2048() {
  const grille = document.getElementById("2048-grid");
  const score = document.getElementById("2048-score");
  const record = document.getElementById("2048-best");
  if (!grille) return;
  grille.replaceChildren();
  grille2048.forEach((valeur, index) => {
    const tuile = document.createElement("div");
    tuile.dataset.value = String(valeur);
    tuile.textContent = valeur ? String(valeur) : "";
    tuile.setAttribute("aria-label", valeur ? "Case " + (index + 1) + " : " + valeur : "Case vide");
    grille.appendChild(tuile);
  });
  if (score) score.textContent = score2048.toLocaleString("fr-FR");
  if (record) record.textContent = meilleur2048.toLocaleString("fr-FR");
}

function installerGestes2048() {
  const grille = document.getElementById("2048-grid");
  if (!grille || grille.dataset.gesturesReady === "true") return;
  grille.dataset.gesturesReady = "true";
  grille.style.touchAction = "none";
  let debut = null;

  grille.addEventListener("pointerdown", event => {
    if (event.button > 0) return;
    debut = { id: event.pointerId, x: event.clientX, y: event.clientY };
    try { grille.setPointerCapture(event.pointerId); } catch (error) {}
  });
  grille.addEventListener("pointerup", event => {
    if (!debut || event.pointerId !== debut.id) return;
    const dx = event.clientX - debut.x;
    const dy = event.clientY - debut.y;
    debut = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    if (Math.abs(dx) > Math.abs(dy)) deplacer2048(dx > 0 ? "right" : "left");
    else deplacer2048(dy > 0 ? "down" : "up");
  });
  grille.addEventListener("pointercancel", () => { debut = null; });
  grille.addEventListener("lostpointercapture", () => { debut = null; });
}

function demarrer2048() {
  jouerEffetSonore("start");
  installerGestes2048();

  grille2048 = Array(16).fill(0);
  score2048 = 0;
  victoire2048 = false;
  jeu2048Actif = true;
  jeu2048Initialise = true;
  ajouterTuile2048();
  ajouterTuile2048();
  afficher2048();
  statut2048("Fusionne deux tuiles identiques. Utilise les flèches ou les boutons.");
}

function lignes2048(direction) {
  const lignes = [];
  for (let i = 0; i < 4; i++) {
    let indices;
    if (direction === "left" || direction === "right") {
      indices = [i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 3];
    } else {
      indices = [i, i + 4, i + 8, i + 12];
    }
    if (direction === "right" || direction === "down") indices.reverse();
    lignes.push(indices);
  }
  return lignes;
}

function aDesCoups2048() {
  if (grille2048.some(valeur => valeur === 0)) return true;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const index = y * 4 + x;
      if (x < 3 && grille2048[index] === grille2048[index + 1]) return true;
      if (y < 3 && grille2048[index] === grille2048[index + 4]) return true;
    }
  }
  return false;
}

function deplacer2048(direction) {
  if (!jeu2048Actif) return;
  const avant = grille2048.join(",");
  let pointsGagnes = 0;

  lignes2048(direction).forEach(indices => {
    const valeurs = indices.map(index => grille2048[index]).filter(valeur => valeur !== 0);
    const fusion = [];
    for (let i = 0; i < valeurs.length; i++) {
      if (valeurs[i] === valeurs[i + 1]) {
        const nouvelleValeur = valeurs[i] * 2;
        fusion.push(nouvelleValeur);
        pointsGagnes += nouvelleValeur;
        i++;
      } else {
        fusion.push(valeurs[i]);
      }
    }
    while (fusion.length < 4) fusion.push(0);
    indices.forEach((index, position) => {
      grille2048[index] = fusion[position];
    });
  });

  if (avant === grille2048.join(",")) return;
  jouerEffetSonore(pointsGagnes > 0 ? "merge" : "tile");
  score2048 += pointsGagnes;
  if (score2048 > meilleur2048) {
    meilleur2048 = score2048;
    omniStorageSet("omni_2048_best", String(meilleur2048));
  }
  ajouterTuile2048();
  afficher2048();

  if (!victoire2048 && grille2048.some(valeur => valeur >= 2048)) {
    victoire2048 = true;
    jouerEffetSonore("win");
    statut2048("🏆 2048 atteint ! Tu peux continuer à jouer pour battre ton record.");
  } else if (!aDesCoups2048()) {
    jeu2048Actif = false;
    jouerEffetSonore("crash");
    statut2048("Fin de partie ! Score : " + score2048 + ". Clique sur RECOMMENCER.");
  } else if (!victoire2048) {
    statut2048("Bien joué ! Continue à fusionner les tuiles.");
  }
}

/* MORPION CYBER — DEUX JOUEURS SUR LE MÊME ÉCRAN */
let morpionPlateau = Array(9).fill("");
let morpionJoueur = "X";
let morpionTermine = false;
const MORPION_LIGNES_GAGNANTES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

function afficherMorpion(ligneGagnante) {
  const grille = document.getElementById("morpion-grid");
  if (!grille) return;
  const boutons = grille.querySelectorAll("button");
  boutons.forEach((bouton, index) => {
    const valeur = morpionPlateau[index];
    bouton.textContent = valeur;
    bouton.disabled = morpionTermine || Boolean(valeur);
    bouton.classList.toggle("morpion-x", valeur === "X");
    bouton.classList.toggle("morpion-o", valeur === "O");
    bouton.classList.toggle("is-winner", Boolean(ligneGagnante && ligneGagnante.includes(index)));
    bouton.setAttribute("aria-label", "Case " + (index + 1) + (valeur ? " : " + valeur : " vide"));
  });
}

function initialiserMorpion() {
  jouerEffetSonore("start");

  morpionPlateau = Array(9).fill("");
  morpionJoueur = "X";
  morpionTermine = false;
  const statut = document.getElementById("morpion-status");
  if (statut) statut.textContent = "À toi de jouer, joueur X !";
  afficherMorpion(null);
}

function jouerMorpion(index) {
  if (!Number.isInteger(index) || index < 0 || index > 8) return;
  if (morpionTermine || morpionPlateau[index]) return;
  morpionPlateau[index] = morpionJoueur;
  jouerEffetSonore("tap");

  const ligneGagnante = MORPION_LIGNES_GAGNANTES.find(ligne =>
    ligne.every(position => morpionPlateau[position] === morpionJoueur)
  );
  const statut = document.getElementById("morpion-status");

  if (ligneGagnante) {
    jouerEffetSonore("win");
    morpionTermine = true;
    if (statut) statut.textContent = "🏆 Joueur " + morpionJoueur + " remporte la partie !";
    afficherMorpion(ligneGagnante);
    return;
  }

  if (morpionPlateau.every(Boolean)) {
    jouerEffetSonore("success");
    morpionTermine = true;
    if (statut) statut.textContent = "🤝 Égalité ! Bien joué à tous les deux.";
    afficherMorpion(null);
    return;
  }

  morpionJoueur = morpionJoueur === "X" ? "O" : "X";
  if (statut) statut.textContent = "À toi de jouer, joueur " + morpionJoueur + " !";
  afficherMorpion(null);
}

function recommencerMorpion() {
  jouerEffetSonore("start");
  initialiserMorpion();
}

/* SPACE DODGER — ESQUIVE D'ASTÉROÏDES */
let spaceCanvas = null;
let spaceCtx = null;
let spaceAnimation = null;
let spaceEnCours = false;
let spaceDerniereImage = 0;
let spaceTemps = 0;
let spaceScore = 0;
let spaceRecord = Number(omniStorageGet("omni_space_best")) || 0;
let spaceJoueurX = 210;
let spaceJoueurCibleX = 210;
let spaceObstacles = [];
let spaceTempsSpawn = 0;
let spaceEtoiles = Array.from({ length: 42 }, () => ({
  x: Math.random() * 420,
  y: Math.random() * 420,
  taille: 1 + Math.random() * 2,
  vitesse: 12 + Math.random() * 30
}));

function installerCommandesPointeurSpace() {
  if (!spaceCanvas || spaceCanvas.dataset.pointerReady === "true") return;
  spaceCanvas.dataset.pointerReady = "true";
  spaceCanvas.style.touchAction = "none";

  const positionnerVaisseau = event => {
    const rect = spaceCanvas.getBoundingClientRect();
    if (!rect.width) return;
    const x = ((event.clientX - rect.left) / rect.width) * 420;
    spaceJoueurCibleX = Math.max(22, Math.min(398, x));
  };

  spaceCanvas.addEventListener("pointerdown", event => {
    if (!spaceEnCours || event.button > 0) return;
    event.preventDefault();
    positionnerVaisseau(event);
    try { spaceCanvas.setPointerCapture(event.pointerId); } catch (error) {}
  });
  spaceCanvas.addEventListener("pointermove", event => {
    if (spaceEnCours && (event.pointerType === "mouse" || event.buttons > 0)) {
      positionnerVaisseau(event);
    }
  });
}

function obtenirCanvasSpace() {
  if (!spaceCanvas) {
    spaceCanvas = document.getElementById("space-canvas");
    if (spaceCanvas) {
      spaceCtx = spaceCanvas.getContext("2d");
      installerCommandesPointeurSpace();
    }
  }
  return Boolean(spaceCanvas && spaceCtx);
}

function actualiserScoreSpace() {
  const score = document.getElementById("space-score");
  const record = document.getElementById("space-best");
  if (score) score.textContent = String(spaceScore);
  if (record) record.textContent = String(spaceRecord);
}

function dessinerSpaceDodger(fin) {
  if (!obtenirCanvasSpace()) return;
  const ctx = spaceCtx;
  ctx.clearRect(0, 0, 420, 420);
  const fond = ctx.createLinearGradient(0, 0, 420, 420);
  fond.addColorStop(0, "#101b3c");
  fond.addColorStop(1, "#070a18");
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, 420, 420);

  spaceEtoiles.forEach(etoile => {
    ctx.globalAlpha = 0.35 + (etoile.taille / 4);
    ctx.fillStyle = "#dbeafe";
    ctx.fillRect(etoile.x, etoile.y, etoile.taille, etoile.taille);
  });
  ctx.globalAlpha = 1;

  spaceObstacles.forEach(obstacle => {
    ctx.save();
    ctx.shadowColor = "#fb923c";
    ctx.shadowBlur = 13;
    ctx.fillStyle = "#b45309";
    ctx.beginPath();
    ctx.arc(obstacle.x + obstacle.w / 2, obstacle.y + obstacle.h / 2,
      Math.max(obstacle.w, obstacle.h) / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fdba74";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  });

  const joueurY = 360;
  ctx.save();
  ctx.translate(spaceJoueurX, joueurY);
  ctx.shadowColor = "#38e8ff";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#38e8ff";
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(17, 16);
  ctx.lineTo(0, 10);
  ctx.lineTo(-17, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#dbeafe";
  ctx.font = "bold 13px Arial";
  ctx.textAlign = "left";
  ctx.fillText("SCORE " + spaceScore, 14, 22);

  if (fin) {
    ctx.fillStyle = "#050816cc";
    ctx.fillRect(0, 0, 420, 420);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fb7185";
    ctx.font = "bold 27px Arial";
    ctx.fillText("MISSION TERMINÉE", 210, 190);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px Arial";
    ctx.fillText("Score : " + spaceScore, 210, 225);
  }
}

function demarrerSpaceDodger() {
  if (!obtenirCanvasSpace()) return;
  jouerEffetSonore("start");
  if (spaceAnimation !== null) cancelAnimationFrame(spaceAnimation);
  spaceEnCours = true;
  spaceDerniereImage = 0;
  spaceTemps = 0;
  spaceScore = 0;
  spaceTempsSpawn = 0;
  spaceJoueurX = 210;
  spaceJoueurCibleX = 210;
  spaceObstacles = [];
  actualiserScoreSpace();
  const statut = document.getElementById("space-status");
  if (statut) statut.textContent = "Mission lancée ! Évite les astéroïdes.";
  spaceAnimation = requestAnimationFrame(boucleSpaceDodger);
  dessinerSpaceDodger(false);
}

function deplacerVaisseau(direction) {
  const sens = Number(direction);
  if (!Number.isFinite(sens) || !spaceEnCours) return;
  jouerEffetSonore("tap");
  // Le vaisseau rejoint progressivement sa cible au lieu de sauter par à-coups.
  spaceJoueurCibleX = Math.max(22, Math.min(398, spaceJoueurCibleX + sens * 68));
}

function boucleSpaceDodger(timestamp) {
  if (!spaceEnCours) return;
  const delta = spaceDerniereImage ? Math.min((timestamp - spaceDerniereImage) / 1000, 0.035) : 0.016;
  spaceDerniereImage = timestamp;
  spaceTemps += delta;
  spaceTempsSpawn += delta * 1000;
  spaceScore = Math.floor(spaceTemps * 10);

  const ecartVaisseau = spaceJoueurCibleX - spaceJoueurX;
  spaceJoueurX += ecartVaisseau * (1 - Math.exp(-delta / 0.085));
  if (Math.abs(spaceJoueurCibleX - spaceJoueurX) < 0.25) {
    spaceJoueurX = spaceJoueurCibleX;
  }

  const intervalleSpawn = Math.max(300, 850 - spaceTemps * 9);
  if (spaceTempsSpawn >= intervalleSpawn) {
    spaceTempsSpawn = 0;
    const largeur = 20 + Math.random() * 34;
    spaceObstacles.push({
      x: Math.random() * (420 - largeur),
      y: -36,
      w: largeur,
      h: largeur * (0.7 + Math.random() * 0.5),
      speed: 105 + Math.min(spaceTemps * 2.2, 100) + Math.random() * 35
    });
  }

  spaceObstacles.forEach(obstacle => {
    obstacle.y += obstacle.speed * delta;
  });
  spaceObstacles = spaceObstacles.filter(obstacle => obstacle.y < 450);

  const joueur = { x: spaceJoueurX - 13, y: 345, w: 26, h: 30 };
  const collision = spaceObstacles.some(obstacle =>
    joueur.x < obstacle.x + obstacle.w - 5 &&
    joueur.x + joueur.w > obstacle.x + 5 &&
    joueur.y < obstacle.y + obstacle.h - 5 &&
    joueur.y + joueur.h > obstacle.y + 5
  );

  if (collision) return terminerSpaceDodger();
  spaceEtoiles.forEach(etoile => {
    etoile.y += etoile.vitesse * delta;
    if (etoile.y > 420) {
      etoile.y = -3;
      etoile.x = Math.random() * 420;
    }
  });

  actualiserScoreSpace();
  dessinerSpaceDodger(false);
  spaceAnimation = requestAnimationFrame(boucleSpaceDodger);
}

function terminerSpaceDodger() {
  jouerEffetSonore("crash");
  spaceEnCours = false;
  if (spaceAnimation !== null) cancelAnimationFrame(spaceAnimation);
  spaceAnimation = null;
  if (spaceScore > spaceRecord) {
    spaceRecord = spaceScore;
    omniStorageSet("omni_space_best", String(spaceRecord));
  }
  actualiserScoreSpace();
  const statut = document.getElementById("space-status");
  if (statut) statut.textContent = "Fin de mission ! Clique sur DÉCOLLER pour retenter le record.";
  dessinerSpaceDodger(true);
}

function arreterSpaceDodger() {
  const etaitEnCours = spaceEnCours;
  spaceEnCours = false;
  if (spaceAnimation !== null) cancelAnimationFrame(spaceAnimation);
  spaceAnimation = null;
  const statut = document.getElementById("space-status");
  if (etaitEnCours && statut) statut.textContent = "Mission mise en pause. Tu pourras repartir avec DÉCOLLER.";
}

/* QUIZ CYBER — 10 QUESTIONS PAR PARTIE */
const BANQUE_QUESTIONS_QUIZ = [
  { q: "Quel langage structure le contenu d'une page web ?", a: ["HTML", "CSS", "SQL", "Python"], c: 0 },
  { q: "Quelle planète est surnommée la planète rouge ?", a: ["Vénus", "Mars", "Jupiter", "Mercure"], c: 1 },
  { q: "Combien font 8 × 7 ?", a: ["48", "54", "56", "64"], c: 2 },
  { q: "Quel animal est le plus grand parmi ces choix ?", a: ["L'éléphant d'Afrique", "Le loup", "Le panda", "Le renard"], c: 0 },
  { q: "Quelle touche sert généralement à faire un espace ?", a: ["Échap", "Entrée", "Majuscule", "Barre d'espace"], c: 3 },
  { q: "Quel est le symbole chimique de l'eau ?", a: ["CO2", "H2O", "O2", "NaCl"], c: 1 },
  { q: "Combien de côtés possède un hexagone ?", a: ["5", "6", "7", "8"], c: 1 },
  { q: "Quel océan est le plus vaste ?", a: ["Atlantique", "Indien", "Pacifique", "Arctique"], c: 2 },
  { q: "Quel composant exécute les instructions d'un ordinateur ?", a: ["Le processeur", "L'écran", "Le clavier", "La souris"], c: 0 },
  { q: "Quelle est la valeur binaire de 1 + 1 ?", a: ["10", "11", "01", "100"], c: 0 },
  { q: "Quel gaz les plantes absorbent-elles principalement pour la photosynthèse ?", a: ["Oxygène", "Dioxyde de carbone", "Hélium", "Azote"], c: 1 },
  { q: "Combien de minutes y a-t-il dans deux heures ?", a: ["90", "100", "120", "180"], c: 2 },
  { q: "Quel instrument mesure la température ?", a: ["Baromètre", "Thermomètre", "Chronomètre", "Boussole"], c: 1 },
  { q: "Quelle couleur obtient-on en mélangeant du bleu et du jaune ?", a: ["Vert", "Violet", "Orange", "Rose"], c: 0 },
  { q: "Quel est le résultat de 9 au carré ?", a: ["18", "72", "81", "99"], c: 2 }
];
let quizQuestionsPartie = [];
let quizIndex = 0;
let quizScoreValeur = 0;
let quizRecord = Number(omniStorageGet("omni_quiz_best")) || 0;
let quizEnCours = false;
let quizRepondu = false;
let quizTimerSuivant = null;

function initialiserQuiz() {
  if (quizTimerSuivant !== null) clearTimeout(quizTimerSuivant);
  quizTimerSuivant = null;
  quizEnCours = false;
  quizRepondu = false;
  const question = document.getElementById("quiz-question");
  const reponses = document.getElementById("quiz-answers");
  const statut = document.getElementById("quiz-status");
  const bouton = document.getElementById("quiz-start");
  const score = document.getElementById("quiz-score");
  const record = document.getElementById("quiz-best");
  if (question) question.textContent = "Prêt à relever le défi ?";
  if (reponses) reponses.replaceChildren();
  if (statut) statut.textContent = "10 questions • 10 points par bonne réponse.";
  if (bouton) {
    bouton.hidden = false;
    bouton.textContent = "▶ COMMENCER LE QUIZ";
  }
  if (score) score.textContent = "0";
  if (record) record.textContent = String(quizRecord);
}

function demarrerQuiz() {
  jouerEffetSonore("start");

  if (quizTimerSuivant !== null) clearTimeout(quizTimerSuivant);
  quizTimerSuivant = null;
  quizQuestionsPartie = BANQUE_QUESTIONS_QUIZ.slice();
  for (let i = quizQuestionsPartie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [quizQuestionsPartie[i], quizQuestionsPartie[j]] = [quizQuestionsPartie[j], quizQuestionsPartie[i]];
  }
  quizQuestionsPartie = quizQuestionsPartie.slice(0, 10);
  quizIndex = 0;
  quizScoreValeur = 0;
  quizEnCours = true;
  quizRepondu = false;
  const bouton = document.getElementById("quiz-start");
  if (bouton) bouton.hidden = true;
  afficherQuestionQuiz();
}

function afficherQuestionQuiz() {
  if (!quizEnCours) return;
  if (quizIndex >= quizQuestionsPartie.length) return terminerQuiz();

  const item = quizQuestionsPartie[quizIndex];
  const question = document.getElementById("quiz-question");
  const reponses = document.getElementById("quiz-answers");
  const statut = document.getElementById("quiz-status");
  const score = document.getElementById("quiz-score");
  if (!question || !reponses) return;

  quizRepondu = false;
  question.textContent = "QUESTION " + (quizIndex + 1) + "/10 — " + item.q;
  if (statut) statut.textContent = "Choisis la bonne réponse.";
  if (score) score.textContent = String(quizScoreValeur);
  reponses.replaceChildren();

  item.a.forEach((texte, index) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.textContent = texte;
    bouton.addEventListener("click", () => repondreQuiz(index));
    reponses.appendChild(bouton);
  });
}

function repondreQuiz(choix) {
  if (!quizEnCours || quizRepondu) return;
  const item = quizQuestionsPartie[quizIndex];
  const boutons = document.querySelectorAll("#quiz-answers button");
  if (!item || !boutons.length) return;
  quizRepondu = true;

  boutons.forEach((bouton, index) => {
    bouton.disabled = true;
    if (index === item.c) bouton.classList.add("is-correct");
    if (index === choix && choix !== item.c) bouton.classList.add("is-wrong");
  });

  const statut = document.getElementById("quiz-status");
  if (choix === item.c) {
    jouerEffetSonore("success");
    quizScoreValeur += 10;
    if (statut) statut.textContent = "✅ Bonne réponse ! +10 points";
  } else if (statut) {
    jouerEffetSonore("error");
    statut.textContent = "❌ Pas tout à fait. La bonne réponse est : " + item.a[item.c];
  }

  const score = document.getElementById("quiz-score");
  if (score) score.textContent = String(quizScoreValeur);

  quizTimerSuivant = setTimeout(() => {
    quizTimerSuivant = null;
    quizIndex++;
    afficherQuestionQuiz();
  }, 950);
}

function terminerQuiz() {
  jouerEffetSonore("win");
  quizEnCours = false;
  const question = document.getElementById("quiz-question");
  const statut = document.getElementById("quiz-status");
  const bouton = document.getElementById("quiz-start");
  const record = document.getElementById("quiz-best");

  if (quizScoreValeur > quizRecord) {
    quizRecord = quizScoreValeur;
    omniStorageSet("omni_quiz_best", String(quizRecord));
    if (statut) statut.textContent = "🏆 Nouveau record ! " + quizScoreValeur + "/100 points.";
  } else if (statut) {
    statut.textContent = "Défi terminé : " + quizScoreValeur + "/100 points. Tu peux retenter ta chance !";
  }

  if (question) question.textContent = "🎉 Quiz terminé !";
  if (bouton) {
    bouton.hidden = false;
    bouton.textContent = "🔄 REJOUER";
  }
  if (record) record.textContent = String(quizRecord);
}

function arreterQuiz() {
  if (quizTimerSuivant !== null) clearTimeout(quizTimerSuivant);
  quizTimerSuivant = null;
  if (quizEnCours) {
    quizEnCours = false;
    quizRepondu = false;
    const bouton = document.getElementById("quiz-start");
    const statut = document.getElementById("quiz-status");
    if (bouton) {
      bouton.hidden = false;
      bouton.textContent = "▶ REPRENDRE UN QUIZ";
    }
    if (statut) statut.textContent = "Partie interrompue. Tu peux relancer un quiz.";
  }
}


/* Sons discrets des interactions hors mini-jeux */
document.addEventListener("click",function(event){
  const target=event.target && event.target.closest
    ? event.target.closest("button, summary, .color-swatch")
    : null;
  if(!target || target.disabled) return;
  if(target.closest("#omni-radio-player, .omni-game-panel, #omni-game-stage, #wheel-modal")) return;
  if(target.matches("#pizza-gigante, #rave-btn, #crt-toggle-btn, .booster-pack, .card-item, .bubble-item, .omni-pixel-cell")) return;
  if(target.closest(".omni-game-card, [onclick^='switchTab'], #shop-container, #wheel-open-btn")) return;
  if(target.closest('[onclick*="voterHumeur"], [onclick*="publierSecret"], [onclick*="creerCapsule"], [onclick*="supprimerSecret"], [onclick*="supprimerCapsule"], [onclick*="detruireSouciGeant"], [onclick*="effacerGraffiti"], [onclick*="genererCitationIA"], [onclick*="envoyerMessageIA"], [onclick*="envoyerChatCommunautaire"], [onclick*="voterDilemme"], [onclick*="prochainDilemmeIA"], [onclick*="acheterSkin"], [onclick*="equiperSkin"]')) return;
  jouerEffetSonore("click");
},false);

/* COMMANDES AU CLAVIER — ACTIVES UNIQUEMENT DANS LE JEU AFFICHÉ */
document.addEventListener("keydown", function(event) {
  const stage = document.getElementById("omni-game-stage");
  if (!stage || stage.hidden) return;

  const target = event.target;
  if (target && target.closest && target.closest("input, textarea, select, [contenteditable='true']")) return;

  const panneau = document.querySelector("#omni-game-stage .omni-game-panel:not([hidden])");
  if (!panneau) return;

  const touche = event.key.toLowerCase();
  if (panneau.id === "omni-game-2048") {
    const directions = {
      arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right"
    };
    if (directions[touche]) {
      event.preventDefault();
      deplacer2048(directions[touche]);
    }
  } else if (panneau.id === "omni-game-pong") {
    if (touche === "arrowleft" || touche === "a" || touche === "q") {
      event.preventDefault();
      deplacerRaquettePong("left");
    } else if (touche === "arrowright" || touche === "d") {
      event.preventDefault();
      deplacerRaquettePong("right");
    }
  } else if (panneau.id === "omni-game-space") {
    if (touche === "arrowleft" || touche === "a" || touche === "q") {
      event.preventDefault();
      deplacerVaisseau(-1);
    } else if (touche === "arrowright" || touche === "d") {
      event.preventDefault();
      deplacerVaisseau(1);
    }
  }
});


/* GESTION DES ONGLETS, BATTERIE ET ANIMATIONS */
function synchroniserEffetsAmbiants() {
  const ambienceVisible = omniAmbienceVisible();
  const motionAllowed = omniMotionAllowed();
  const pageVisible = !document.hidden;
  const visualMotionAllowed = ambienceVisible && motionAllowed;

  if (!ambienceVisible) {
    if (matrixInterval !== null) cancelAnimationFrame(matrixInterval);
    matrixInterval = null;
    if (matrixCtx && matrixCanvas) matrixCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (raveEmojiInterval !== null) clearInterval(raveEmojiInterval);
    raveEmojiInterval = null;
    const particles = document.getElementById("rave-emoji-container");
    if (particles) particles.replaceChildren();
  } else if (!motionAllowed) {
    if (matrixInterval !== null) cancelAnimationFrame(matrixInterval);
    matrixInterval = null;
    if (state.matrixMode) {
      if (!matrixCtx || !matrixCanvas) initMatrixEngine(true);
      dessinerFondMatrixStatique();
    }
    if (raveEmojiInterval !== null) clearInterval(raveEmojiInterval);
    raveEmojiInterval = null;
    const particles = document.getElementById("rave-emoji-container");
    if (particles) particles.replaceChildren();
  } else {
    if (state.matrixMode) {
      if (!matrixCtx || !matrixCanvas) initMatrixEngine(true);
      const config = getMatrixConfiguration();
      if (matrixCanvas && matrixConfigKey !== config.density + ":" + config.speed) initMatrixEngine(true);
      if (matrixInterval === null && matrixCtx) matrixInterval = requestAnimationFrame(drawMatrixFrame);
    }
    if (state.raveMode && raveEmojiInterval === null) {
      const config = getRaveConfiguration();
      creerParticuleRave();
      raveEmojiInterval = window.setInterval(creerParticuleRave, config.interval);
    }
  }

  if (!pageVisible || !motionAllowed) {
    if (radioTimer !== null) {
      clearInterval(radioTimer);
      radioTimer = null;
    }
    if (audioCtx && radioIsPlaying && audioCtx.state === "running") {
      audioCtx.suspend().catch(() => {});
    }
    return;
  }
  if (radioIsPlaying && audioCtx) {
    audioCtx.resume().then(() => {
      if (!omniVisualEffectsAllowed() || !radioIsPlaying || radioTimer !== null) return;
      radioNextStepAt = audioCtx.currentTime + 0.06;
      programmerBoucleRadio();
      radioTimer = setInterval(programmerBoucleRadio, 70);
    }).catch(error => console.warn("Reprise audio impossible :", error));
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    appliquerProductionEcoulee();
    sauvegarderDonnees();
    document.body.classList.add("omni-page-hidden");
  } else {
    appliquerProductionEcoulee();
    document.body.classList.remove("omni-page-hidden");
  }
  synchroniserEffetsAmbiants();
});

window.addEventListener("omni-accessibility-change", () => {
  matrixConfigKey = "";
  if (state.matrixMode && omniAmbienceVisible()) initMatrixEngine(true);
  if (state.raveMode && raveEmojiInterval !== null) {
    clearInterval(raveEmojiInterval);
    raveEmojiInterval = null;
  }
  synchroniserEffetsAmbiants();
});

const omniMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
if (omniMotionPreference.addEventListener) {
  omniMotionPreference.addEventListener("change", synchroniserEffetsAmbiants);
} else if (omniMotionPreference.addListener) {
  omniMotionPreference.addListener(synchroniserEffetsAmbiants);
}

window.addEventListener("popstate", () => {
  const legacyPageMatch = window.location.hash.match(/^#page-([a-z0-9-]+)$/i);
  if (legacyPageMatch) {
    const activePage = document.querySelector("main.content .page.active");
    if (!activePage || activePage.id !== "page-" + legacyPageMatch[1]) {
      switchTab(legacyPageMatch[1], false);
    }
    return;
  }

  const activePage = document.querySelector("main.content .page.active");
  const activeTab = activePage && activePage.id.startsWith("page-")
    ? activePage.id.slice(5)
    : "home";

  if (activeTab === "shop") {
    const categoryMatch = window.location.hash.match(/^#shop-category-(skins|effects|themes|avatars|gallery)$/i);
    changerCategorieBoutique(categoryMatch ? categoryMatch[1].toLowerCase() : "skins");
    return;
  }

  if (activeTab === "codex") {
    const codexMatch = window.location.hash.match(/^#codex-(all|secrets|collection|store|challenges)$/i);
    if (typeof window.filtrerCodex === "function") {
      window.filtrerCodex(codexMatch ? codexMatch[1].toLowerCase() : "all");
    }
  }
});

