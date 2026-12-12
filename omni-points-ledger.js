(() => {
  "use strict";
  const STORAGE_KEY = "omni_points_ledger_v1";
  const MAX_ENTRIES = 100;
  let ledger = { version: 1, lastBalance: 0, entries: [] };
  let activeReason = "";
  let pendingWheelReason = "";
  let pendingWheelToken = 0;
  let filter = "all";
  let initialized = false;

  function safeBalance(value) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? Math.floor(number) : 0;
  }
  function cleanText(value, fallback, maximum = 100) {
    const text = String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, maximum);
    return text || fallback;
  }
  function createTransaction(before, after, reason, createdAt, id) {
    const previous = safeBalance(before);
    const current = safeBalance(after);
    const timestamp = Number(createdAt);
    const safeId = String(id || "").trim();
    if (previous === current || !/^[a-z0-9-]{1,70}$/i.test(safeId)) return null;
    return {
      id: safeId,
      type: current > previous ? "gain" : "spend",
      amount: Math.abs(current - previous),
      before: previous,
      after: current,
      reason: cleanText(reason, current > previous ? "Gain de Points OMNI" : "Dépense de Points OMNI"),
      createdAt: Number.isFinite(timestamp) && timestamp > 0 ? Math.floor(timestamp) : 0
    };
  }
  function normalizeTransaction(entry) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
    const transaction = createTransaction(entry.before, entry.after, entry.reason, entry.createdAt, entry.id);
    if (!transaction) return null;
    if (entry.type && entry.type !== transaction.type) return null;
    if (entry.amount !== undefined && Number(entry.amount) !== transaction.amount) return null;
    return transaction;
  }
  function normalizeLedger(raw, currentBalance = 0) {
    let source = raw;
    if (typeof source === "string") {
      try { source = JSON.parse(source); } catch { source = null; }
    }
    const fallbackBalance = safeBalance(currentBalance);
    if (!source || typeof source !== "object" || Array.isArray(source) || source.version !== 1) {
      return { version: 1, lastBalance: fallbackBalance, entries: [] };
    }
    const seen = new Set();
    const entries = (Array.isArray(source.entries) ? source.entries : [])
      .map(normalizeTransaction)
      .filter(entry => {
        if (!entry || seen.has(entry.id)) return false;
        seen.add(entry.id);
        return true;
      })
      .slice(0, MAX_ENTRIES);
    return { version: 1, lastBalance: safeBalance(source.lastBalance), entries };
  }
  function summarize(entries, now = Date.now()) {
    const list = Array.isArray(entries) ? entries : [];
    const date = new Date(Number(now) || Date.now());
    const month = date.getMonth();
    const year = date.getFullYear();
    return list.reduce((summary, item) => {
      if (!item || (item.type !== "gain" && item.type !== "spend")) return summary;
      summary[item.type === "gain" ? "totalGains" : "totalSpends"] += safeBalance(item.amount);
      const created = new Date(Number(item.createdAt) || 0);
      if (created.getFullYear() === year && created.getMonth() === month) {
        summary[item.type === "gain" ? "monthGains" : "monthSpends"] += safeBalance(item.amount);
      }
      return summary;
    }, { totalGains: 0, totalSpends: 0, monthGains: 0, monthSpends: 0, count: list.length });
  }
  function safeRead() {
    try { return window.localStorage.getItem(STORAGE_KEY); }
    catch (error) {
      console.warn("OMNI Points : lecture de l'historique indisponible.", error);
      return null;
    }
  }
  function safeWrite() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ledger));
      return true;
    } catch (error) {
      console.warn("OMNI Points : enregistrement de l'historique indisponible.", error);
      return false;
    }
  }
  function getCurrentBalance() {
    const state = window.OMNI_STATE;
    return safeBalance(state && state.omniPoints);
  }
  function updateStatus(message) {
    const status = document.getElementById("omni-points-status");
    if (status) status.textContent = message;
  }
  function formatPoints(value) {
    return safeBalance(value).toLocaleString("fr-FR") + " ⭐";
  }
  function formatDate(value) {
    if (!Number(value)) return "Date inconnue";
    return new Date(Number(value)).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
  }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text);
    return node;
  }
  function render() {
    const balanceNode = document.getElementById("omni-points-current-balance");
    const countNode = document.getElementById("omni-points-history-count");
    const totalGainsNode = document.getElementById("omni-points-total-gains");
    const totalSpendsNode = document.getElementById("omni-points-total-spends");
    const monthGainsNode = document.getElementById("omni-points-month-gains");
    const monthSpendsNode = document.getElementById("omni-points-month-spends");
    const list = document.getElementById("omni-points-transactions");
    const select = document.getElementById("omni-points-filter");
    if (!list) return;
    const summary = summarize(ledger.entries);
    if (balanceNode) balanceNode.textContent = formatPoints(getCurrentBalance());
    if (countNode) countNode.textContent = ledger.entries.length + " / " + MAX_ENTRIES + " opérations";
    if (totalGainsNode) totalGainsNode.textContent = formatPoints(summary.totalGains);
    if (totalSpendsNode) totalSpendsNode.textContent = formatPoints(summary.totalSpends);
    if (monthGainsNode) monthGainsNode.textContent = formatPoints(summary.monthGains);
    if (monthSpendsNode) monthSpendsNode.textContent = formatPoints(summary.monthSpends);
    if (select && select.value !== filter) select.value = filter;
    list.replaceChildren();
    const visible = ledger.entries.filter(entry => filter === "all" || entry.type === filter);
    if (!visible.length) {
      list.append(element("p", "omni-points-empty", filter === "all"
        ? "Aucune variation de Points OMNI enregistrée pour le moment."
        : filter === "gain" ? "Aucun gain enregistré pour ce filtre." : "Aucune dépense enregistrée pour ce filtre."));
      return;
    }
    visible.forEach(entry => {
      const row = element("article", "omni-points-transaction omni-points-" + entry.type);
      const marker = element("span", "omni-points-transaction-marker", entry.type === "gain" ? "＋" : "−");
      marker.setAttribute("aria-hidden", "true");
      const copy = element("div", "omni-points-transaction-copy");
      copy.append(
        element("strong", "", entry.reason),
        element("small", "", formatDate(entry.createdAt)),
        element("small", "omni-points-transaction-balance", formatPoints(entry.before) + " → " + formatPoints(entry.after))
      );
      const amount = element("strong", "omni-points-transaction-amount", (entry.type === "gain" ? "+" : "−") + entry.amount.toLocaleString("fr-FR") + " ⭐");
      row.append(marker, copy, amount);
      list.append(row);
    });
  }
  function recordPersistedBalance(reason) {
    const current = getCurrentBalance();
    if (current === ledger.lastBalance) return false;
    const before = ledger.lastBalance;
    const id = "points-" + Date.now().toString(36) + "-" + (ledger.entries.length + 1).toString(36);
    const entry = createTransaction(before, current, reason, Date.now(), id);
    if (!entry) return false;
    ledger.entries.unshift(entry);
    ledger.entries = ledger.entries.slice(0, MAX_ENTRIES);
    ledger.lastBalance = current;
    const stored = safeWrite();
    render();
    updateStatus(stored
      ? (entry.type === "gain" ? "Gain enregistré dans ton historique Points OMNI." : "Dépense enregistrée dans ton historique Points OMNI.")
      : "Le solde du jeu est sauvegardé, mais le navigateur n’a pas pu conserver l’historique des Points OMNI.");
    return stored;
  }
  function withReason(reason, original, self, args) {
    const previousReason = activeReason;
    activeReason = cleanText(reason, "Activité OMNI", 100);
    try { return original.apply(self, args); }
    finally { activeReason = previousReason; }
  }
  function wrapReasonedFunction(name, makeReason) {
    const original = window[name];
    if (typeof original !== "function" || original.__omniPointsLedgerWrapped) return;
    const wrapped = function () {
      return withReason(makeReason(Array.from(arguments)), original, this, arguments);
    };
    wrapped.__omniPointsLedgerWrapped = true;
    window[name] = wrapped;
  }
  function installSaveObserver() {
    const original = window.sauvegarderDonnees;
    if (typeof original !== "function" || original.__omniPointsLedgerWrapped) return;
    const wrapped = function () {
      const result = original.apply(this, arguments);
      if (result === true) {
        const reason = activeReason || pendingWheelReason || "Activité OMNI";
        recordPersistedBalance(reason);
        if (pendingWheelReason) {
          pendingWheelReason = "";
          pendingWheelToken++;
        }
      }
      return result;
    };
    wrapped.__omniPointsLedgerWrapped = true;
    window.sauvegarderDonnees = wrapped;
  }
  function installReasonHooks() {
    wrapReasonedFunction("reclamerContratQuotidien", args => "Contrat quotidien — " + cleanText(args[0], "récompense", 50));
    wrapReasonedFunction("acheterCosmetique", args => "Boutique — " + cleanText(args[0], "cosmétique", 30) + " / " + cleanText(args[1], "objet", 40));
    wrapReasonedFunction("acheterOuChangerRouePremium", () => "Déblocage du style de roue premium");
    const spin = window.tournerLaGrandeRoue;
    if (typeof spin === "function" && !spin.__omniPointsLedgerWrapped) {
      const wrappedSpin = function () {
        const button = document.getElementById("wheel-open-btn");
        const alreadyUsed = typeof window.roueDejaUtiliseeAujourdHui === "function" && window.roueDejaUtiliseeAujourdHui();
        const eligible = !alreadyUsed && button && !button.disabled;
        const result = spin.apply(this, arguments);
        if (eligible) {
          pendingWheelReason = "Roue OMNI quotidienne";
          const token = ++pendingWheelToken;
          window.setTimeout(() => {
            if (pendingWheelToken === token) pendingWheelReason = "";
          }, 12000);
        }
        return result;
      };
      wrappedSpin.__omniPointsLedgerWrapped = true;
      window.tournerLaGrandeRoue = wrappedSpin;
    }
  }
  function initialize() {
    if (initialized) return;
    initialized = true;
    const root = document.getElementById("page-points");
    const select = document.getElementById("omni-points-filter");
    if (!root || !select) return;
    const currentBalance = getCurrentBalance();
    ledger = normalizeLedger(safeRead(), currentBalance);
    if (ledger.lastBalance !== currentBalance) {
      const reconciliation = createTransaction(
        ledger.lastBalance, currentBalance,
        "Synchronisation après restauration ou sauvegarde précédente",
        Date.now(), "points-sync-" + Date.now().toString(36)
      );
      if (reconciliation) ledger.entries.unshift(reconciliation);
      ledger.entries = ledger.entries.slice(0, MAX_ENTRIES);
      ledger.lastBalance = currentBalance;
      safeWrite();
    }
    installSaveObserver();
    installReasonHooks();
    select.addEventListener("change", () => {
      filter = ["all", "gain", "spend"].includes(select.value) ? select.value : "all";
      render();
    });
    render();
    updateStatus("Historique local privé : seules les variations confirmées par une sauvegarde réussie sont affichées. Les montants des jeux ne sont jamais recalculés.");
  }

  window.OMNI_POINTS_LEDGER_API = Object.freeze({
    version: 1,
    storageKey: STORAGE_KEY,
    maxEntries: MAX_ENTRIES,
    safeBalance,
    createTransaction,
    normalizeTransaction,
    normalizeLedger,
    summarize
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();
