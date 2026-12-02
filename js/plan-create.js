/* ═══════════════════════════════════════════════════════════
   « Créer » (page Mon plan) : un seul bouton, puis le choix :
   programme guidé ou vide, séance, exercice, programme nutrition, import.
   L'appli donne les actions (act.wizard, act.empty, act.session(id)…).
   ═══════════════════════════════════════════════════════════ */
import { openSheet, sheetHead, esc, t, tn } from "./potes-ui.js?v=20261202f";

const option = (go, title, sub, extra = "") => `
  <button type="button" class="drawer-menu-item drawer-cat" data-create="${go}"${extra}>
    <span class="drawer-cat-name">${esc(title)}</span>
    ${sub ? `<span class="drawer-cat-sub">${esc(sub)}</span>` : ""}
  </button>`;

/** programs : [{ id, name, sessions }] ; community : la partie Potes est rejointe */
export function openCreate({ programs = [], community = false, act = {} } = {}) {
  const { sheet, close } = openSheet({ small: true });

  function home() {
    sheet.innerHTML = `<div class="tl-sheet-inner create-sheet">${sheetHead(t("createTitle"))}
      <h3 class="drawer-group-title">${esc(t("createTraining"))}</h3>
      <nav class="drawer-menu" aria-label="${esc(t("createTraining"))}">
        ${option("wizard", t("createWizard"), t("createWizardSub"))}
        ${option("empty", t("createEmpty"), t("createEmptySub"))}
        ${option("session", t("createSession"), t("createSessionSub"))}
        ${option("exercise", t("createExercise"), t("createExerciseSub"))}
        ${community ? option("community", t("cmTitle"), t("createCommunitySub")) : ""}
      </nav>
      <h3 class="drawer-group-title">${esc(t("nutrition"))}</h3>
      <nav class="drawer-menu" aria-label="${esc(t("nutrition"))}">
        ${option("nutrition", t("createNutrition"), t("createNutritionSub"))}
      </nav>
      <h3 class="drawer-group-title">${esc(t("createImport"))}</h3>
      <div class="create-import">
        <button type="button" class="btn btn-surface" data-create="notion">Notion</button>
        <button type="button" class="btn btn-surface" data-create="excel">Excel</button>
      </div>
    </div>`;
    sheet.querySelector("#tl-sheet-title").focus();
  }

  // une séance va dans un programme : on demande lequel
  function pickProgram() {
    const list = programs.length
      ? `<nav class="drawer-menu" aria-label="${esc(t("createPickProgram"))}">${programs.map(p => option("pick", p.name, tn("sessionsCount", (p.sessions || []).length), ` data-id="${esc(p.id)}"`)).join("")}</nav>`
      : `<p class="create-empty">${esc(t("createNoProgram"))}</p>
         <nav class="drawer-menu">${option("wizard", t("createWizard"), t("createWizardSub"))}${option("empty", t("createEmpty"), t("createEmptySub"))}</nav>`;
    sheet.innerHTML = `<div class="tl-sheet-inner create-sheet">${sheetHead(t("createPickProgram"))}
      ${list}
      <button type="button" class="hero-other create-back" data-create="back">${esc(t("createBack"))}</button>
    </div>`;
    sheet.querySelector("#tl-sheet-title").focus();
  }

  sheet.addEventListener("click", event => {
    const btn = event.target.closest("[data-create]");
    if (!btn) return;
    const go = btn.dataset.create;
    if (go === "back") return home();
    if (go === "session" && programs.length !== 1) return pickProgram();
    close();
    if (go === "session") act.session?.(programs[0].id);
    else if (go === "pick") act.session?.(btn.dataset.id);
    else act[go]?.();
  });
  home();
}
