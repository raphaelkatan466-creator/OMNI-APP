/* OMNI-APP — objectifs personnels facultatifs, privés et uniquement locaux. */
(() => {
  "use strict";

  const STORAGE_KEY = "omni_personal_goals_v1";
  const MAX_GOALS = 12;
  const MAX_TITLE = 80;
  const MAX_DESCRIPTION = 180;

  function parseArray(raw) {
    let candidate = raw;
    if (typeof candidate === "string") {
      try { candidate = JSON.parse(candidate); } catch { candidate = null; }
    }
    return Array.isArray(candidate) ? candidate : [];
  }

  function isValidDateOnly(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }

  function validTimestamp(value) {
    return typeof value === "string" && Number.isFinite(Date.parse(value))
      ? new Date(value).toISOString()
      : null;
  }

  function normalizeGoals(raw) {
    const seen = new Set();
    return parseArray(raw).reduce((result, item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return result;
      const id = typeof item.id === "string" ? item.id.trim().slice(0, 60) : "";
      const title = typeof item.title === "string" ? item.title.trim().slice(0, MAX_TITLE) : "";
      if (!/^[a-z0-9-]{1,60}$/i.test(id) || !title || seen.has(id) || result.length >= MAX_GOALS) return result;
      const dueDate = isValidDateOnly(item.dueDate) ? item.dueDate : "";
      const completed = item.completed === true;
      seen.add(id);
      result.push({
        id,
        title,
        description: typeof item.description === "string" ? item.description.trim().slice(0, MAX_DESCRIPTION) : "",
        dueDate,
        completed,
        createdAt: validTimestamp(item.createdAt),
        completedAt: completed ? validTimestamp(item.completedAt) : null
      });
      return result;
    }, []);
  }

  function createGoal(input, now = new Date()) {
    const source = input && typeof input === "object" ? input : {};
    const title = typeof source.title === "string" ? source.title.trim().slice(0, MAX_TITLE) : "";
    const description = typeof source.description === "string" ? source.description.trim().slice(0, MAX_DESCRIPTION) : "";
    const dueDate = typeof source.dueDate === "string" && source.dueDate ? source.dueDate : "";
    if (!title || (dueDate && !isValidDateOnly(dueDate))) return null;
    const timestamp = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
    const id = "goal-" + timestamp.getTime().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    return {
      id,
      title,
      description,
      dueDate,
      completed: false,
      createdAt: timestamp.toISOString(),
      completedAt: null
    };
  }

  function setGoalCompleted(rawGoals, id, completed, now = new Date()) {
    const list = normalizeGoals(rawGoals);
    const timestamp = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
    return list.map(goal => goal.id === id
      ? { ...goal, completed: completed === true, completedAt: completed === true ? timestamp.toISOString() : null }
      : goal
    );
  }

  function removeGoal(rawGoals, id) {
    return normalizeGoals(rawGoals).filter(goal => goal.id !== id);
  }

  const api = Object.freeze({
    version: 1,
    storageKey: STORAGE_KEY,
    maxGoals: MAX_GOALS,
    maxTitle: MAX_TITLE,
    maxDescription: MAX_DESCRIPTION,
    isValidDateOnly,
    normalizeGoals,
    createGoal,
    setGoalCompleted,
    removeGoal
  });
  window.OMNI_PERSONAL_GOALS_API = api;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text);
    return node;
  }

  function formatDate(value) {
    if (!isValidDateOnly(value)) return "";
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day, 12).toLocaleDateString("fr-FR", {
      day: "numeric", month: "long", year: "numeric"
    });
  }

  function initialize() {
    const root = document.getElementById("omni-personal-goals");
    if (!root || root.dataset.initialized === "true") return;
    root.dataset.initialized = "true";

    const form = root.querySelector("#omni-personal-goal-form");
    const titleInput = root.querySelector("#omni-personal-goal-title");
    const descriptionInput = root.querySelector("#omni-personal-goal-description");
    const dateInput = root.querySelector("#omni-personal-goal-date");
    const listNode = root.querySelector("#omni-personal-goals-list");
    const filter = root.querySelector("#omni-personal-goals-filter");
    const countNode = root.querySelector("#omni-personal-goals-count");
    const statusNode = root.querySelector("#omni-personal-goals-status");
    const submitButton = root.querySelector("#omni-personal-goal-submit");
    if (!form || !titleInput || !descriptionInput || !dateInput || !listNode || !filter || !countNode || !statusNode || !submitButton) return;

    let goals = [];
    let storageAvailable = true;
    try {
      goals = normalizeGoals(window.localStorage.getItem(STORAGE_KEY));
    } catch (error) {
      storageAvailable = false;
      console.warn("OMNI Objectifs : lecture locale indisponible.", error);
    }

    function announce(message) {
      statusNode.textContent = message;
    }

    function persist() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
        storageAvailable = true;
        return true;
      } catch (error) {
        storageAvailable = false;
        console.warn("OMNI Objectifs : enregistrement local impossible.", error);
        return false;
      }
    }

    function updateSummary() {
      const completed = goals.filter(goal => goal.completed).length;
      const active = goals.length - completed;
      countNode.textContent = active + " en cours • " + completed + " terminés • " + goals.length + "/" + MAX_GOALS;
      submitButton.disabled = goals.length >= MAX_GOALS;
      submitButton.textContent = goals.length >= MAX_GOALS ? "Limite atteinte" : "＋ Ajouter mon objectif";
    }

    function makeGoalCard(goal) {
      const card = element("article", "omni-personal-goal-card" + (goal.completed ? " is-complete" : ""));
      const header = element("div", "omni-personal-goal-header");
      const title = element("h4", "omni-personal-goal-title", goal.title);
      header.append(title);
      if (goal.completed) header.append(element("span", "omni-personal-goal-complete-label", "✓ Terminé"));
      card.append(header);

      if (goal.description) card.append(element("p", "omni-personal-goal-description", goal.description));
      if (goal.dueDate) {
        const dateCopy = element("p", "omni-personal-goal-date", "Échéance : " + formatDate(goal.dueDate));
        card.append(dateCopy);
      }

      const actions = element("div", "omni-personal-goal-actions");
      const label = element("label", "omni-personal-goal-toggle");
      const checkbox = element("input");
      checkbox.type = "checkbox";
      checkbox.checked = goal.completed;
      checkbox.setAttribute("aria-label", (goal.completed ? "Rouvrir " : "Marquer comme terminé : ") + goal.title);
      checkbox.addEventListener("change", () => {
        const previous = goals;
        goals = api.setGoalCompleted(goals, goal.id, checkbox.checked);
        if (!persist()) {
          goals = previous;
          render();
          announce("Enregistrement impossible : ton objectif n’a pas été modifié.");
          return;
        }
        render();
        announce(checkbox.checked ? "Objectif marqué comme terminé." : "Objectif rouvert.");
      });
      label.append(checkbox, element("span", "", goal.completed ? "Rouvrir" : "Terminé"));
      const removeButton = element("button", "omni-personal-goal-delete", "Supprimer");
      removeButton.type = "button";
      removeButton.addEventListener("click", () => {
        const previous = goals;
        goals = api.removeGoal(goals, goal.id);
        if (!persist()) {
          goals = previous;
          render();
          announce("Enregistrement impossible : ton objectif a été conservé.");
          return;
        }
        render();
        announce("Objectif supprimé.");
      });
      actions.append(label, removeButton);
      card.append(actions);
      return card;
    }

    function render() {
      const completed = goals.filter(goal => goal.completed).length;
      const active = goals.length - completed;
      updateSummary();
      listNode.replaceChildren();
      const selected = filter.value;
      const visible = goals.filter(goal =>
        selected === "all" || (selected === "active" && !goal.completed) || (selected === "completed" && goal.completed)
      );
      if (!visible.length) {
        const message = selected === "completed"
          ? "Aucun objectif terminé pour le moment."
          : selected === "active"
            ? "Aucun objectif en cours. Tu peux en ajouter un juste au-dessus."
            : "Ton espace est vide. Crée un premier objectif quand tu en as envie.";
        listNode.append(element("p", "omni-personal-goals-empty", message));
      } else {
        visible.forEach(goal => listNode.append(makeGoalCard(goal)));
      }
      root.dataset.activeCount = String(active);
      root.dataset.completedCount = String(completed);
    }

    form.addEventListener("submit", event => {
      event.preventDefault();
      if (goals.length >= MAX_GOALS) {
        announce("Tu as atteint la limite de " + MAX_GOALS + " objectifs. Supprime-en un pour libérer une place.");
        updateSummary();
        return;
      }
      const goal = api.createGoal({
        title: titleInput.value,
        description: descriptionInput.value,
        dueDate: dateInput.value
      });
      if (!goal) {
        announce("Vérifie le titre et la date d’échéance.");
        titleInput.focus();
        return;
      }
      const previous = goals;
      goals = api.normalizeGoals([...goals, goal]);
      if (!persist()) {
        goals = previous;
        render();
        announce("Stockage local indisponible : l’objectif n’a pas été ajouté.");
        return;
      }
      form.reset();
      render();
      titleInput.focus();
      announce(storageAvailable ? "Objectif ajouté et enregistré sur cet appareil." : "Objectif ajouté temporairement.");
    });

    filter.addEventListener("change", render);
    window.addEventListener("storage", event => {
      if (event.key !== STORAGE_KEY) return;
      goals = normalizeGoals(event.newValue);
      render();
      announce("Tes objectifs ont été actualisés depuis un autre onglet.");
    });

    render();
    if (!storageAvailable) announce("Le stockage local est indisponible : les objectifs ne seront pas conservés après fermeture.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
