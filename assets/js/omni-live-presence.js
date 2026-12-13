(() => {
  "use strict";

  const countNodes = () => document.querySelectorAll("[data-omni-online-count]");
  const statusNodes = () => document.querySelectorAll("[data-omni-presence-status]");

  function updateStatus(message) {
    statusNodes().forEach(node => { node.textContent = message; });
  }

  function showUnavailable(message) {
    countNodes().forEach(node => { node.textContent = "—"; });
    updateStatus(message);
  }

  function getBrowserPresenceKey() {
    // sessionStorage isolates tabs while keeping the same id through a refresh.
    const storageKey = "omni-presence-session-id";
    try {
      let id = window.sessionStorage.getItem(storageKey);
      if (!id) {
        id = window.crypto && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : "omni-session-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
        window.sessionStorage.setItem(storageKey, id);
      }
      return id;
    } catch (error) {
      return window.crypto && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : "omni-session-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
  }

  async function startPresence() {
    const config = window.OMNI_PRESENCE_CONFIG || {};
    const url = typeof config.supabaseUrl === "string" ? config.supabaseUrl.trim() : "";
    const key = typeof config.supabasePublishableKey === "string" ? config.supabasePublishableKey.trim() : "";

    if (!url || !key) {
      showUnavailable("Compteur non connecté : aucune donnée en direct n'est encore disponible.");
      return;
    }
    if (!/^https:\/\/[a-z0-9.-]+$/.test(url) || key.length < 20) {
      showUnavailable("Configuration de présence invalide : aucun nombre n'est affiché.");
      return;
    }

    try {
      updateStatus("Connexion au service de présence…");
      let client = window.OMNI_SUPABASE_CLIENT_PROMISE
        ? await window.OMNI_SUPABASE_CLIENT_PROMISE
        : null;
      if (!client) {
        const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm");
        client = createClient(url, key, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        });
      }
      if (!client) throw new Error("Client Supabase indisponible.");
      const browserKey = getBrowserPresenceKey();
      const channel = client.channel("omni-presence-global", {
        config: { presence: { key: browserKey } }
      });

      channel.on("presence", { event: "sync" }, () => {
        const presence = channel.presenceState();
        const activeBrowserSessions = Object.keys(presence).length;
        countNodes().forEach(node => {
          node.textContent = activeBrowserSessions.toLocaleString("fr-FR");
        });
        updateStatus("Sessions de navigateur connectées • actualisé en temps réel. Une personne sur plusieurs appareils peut compter plusieurs fois.");
      });

      channel.subscribe(async status => {
        if (status === "SUBSCRIBED") {
          try {
            await channel.track({ online: true });
          } catch (error) {
            showUnavailable("La connexion existe, mais le comptage de présence a échoué.");
          }
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          showUnavailable("Service de présence indisponible pour le moment.");
        }
      });

      window.addEventListener("pagehide", () => {
        try { client.removeChannel(channel); } catch (error) {}
      }, { once: true });
    } catch (error) {
      showUnavailable("Impossible de joindre le service de présence. Aucun chiffre n'est estimé.");
      console.warn("OMNI presence:", error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startPresence, { once: true });
  } else {
    startPresence();
  }
})();
