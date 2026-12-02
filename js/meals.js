/* ═══════════════════════════════════════════════════════════
   Repas favoris : « mon petit-déj, 600 kcal » ajouté aux kcal du jour en un appui.
   profile.meals { <id>: { name, kcal, at, gone } }. Aucun conseil : c'est toi qui tapes les chiffres.
   Cachés quand les kcal du jour viennent toutes seules de Santé (ils se compteraient deux fois).
   ═══════════════════════════════════════════════════════════ */
import { DB } from "./db.js?v=20261202g";
import { i18n } from "./i18n.js?v=20261202g";
import { uid, showToast } from "./utils.js?v=20261202g";
import { openSheet, sheetHead, esc } from "./potes-ui.js?v=20261202g";

const TEXT = {
  fr: { add: "Repas favori", edit: "Modifier mes repas", title: "Mes repas favoris", step: "Un appui ajoute les kcal à ta journée", none: "Pas encore de repas. Ajoute ceux que tu manges souvent.", name: "Nom", namePh: "Petit-déj", kcal: "Kcal", save: "Ajouter", remove: "Retirer", added: "{name} : +{kcal} kcal", undo: "Annuler", bad: "Un nom et des kcal entre 1 et 5 000.", max: "12 repas au maximum." },
  en: { add: "Favourite meal", edit: "Edit my meals", title: "My favourite meals", step: "One tap adds the calories to your day", none: "No meal yet. Add the ones you eat often.", name: "Name", namePh: "Breakfast", kcal: "Kcal", save: "Add", remove: "Remove", added: "{name}: +{kcal} kcal", undo: "Undo", bad: "A name and calories between 1 and 5,000.", max: "12 meals at most." }
};
const T = () => TEXT[i18n.getLanguage() === "en" ? "en" : "fr"];
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const num = n => Number(n).toLocaleString(i18n.getLocale());

export const mealList = () => Object.entries(DB.getProfile()?.meals || {}).filter(([, m]) => m && !m.gone && m.kcal > 0).map(([id, m]) => ({ id, ...m })).sort((a, b) => a.at - b.at);

/** Les pastilles sous les kcal du jour */
export function mealChipsHtml(day) {
  if (day?.kcalAuto) return "";
  const t = T(), list = mealList();
  return `<div class="ml-chips">${list.map(m => `<button type="button" class="ml-chip" data-meal="${esc(m.id)}">${esc(m.name)} <b>+${num(m.kcal)}</b></button>`).join("")}<button type="button" class="ml-chip is-add" data-meal-edit aria-label="${esc(list.length ? t.edit : t.add)}">+${list.length ? "" : ` ${esc(t.add)}`}</button></div>`;
}

/** Appui sur une pastille ; vrai si l'appui était pour nous */
export function handleMealClick(event, onChange) {
  if (event.target.closest("[data-meal-edit]")) { openMeals(onChange); return true; }
  const chip = event.target.closest("[data-meal]");
  if (!chip) return false;
  const meal = mealList().find(m => m.id === chip.dataset.meal);
  if (!meal) return true;
  const before = DB.getDay()?.kcal ?? null;
  const next = Math.min(20000, (before || 0) + meal.kcal);
  DB.setDayKcal(next);
  onChange?.();
  showToast(fill(T().added, { name: meal.name, kcal: num(meal.kcal) }), {
    label: T().undo,
    // seulement si rien d'autre n'a changé entre-temps
    onClick: () => { if (DB.getDay()?.kcal === next) { DB.setDayKcal(before); onChange?.(); } }
  });
  return true;
}

function openMeals(onChange) {
  const t = T();
  const { sheet } = openSheet({ onClose: () => onChange?.() });
  const draw = () => {
    const list = mealList();
    sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.title, t.step)}
      ${list.length ? `<ul class="bk-list">${list.map(m => `<li class="bk-item"><div><p class="bk-day">${esc(m.name)}</p><p class="bk-what">${num(m.kcal)} kcal</p></div><button type="button" class="btn btn-surface btn-sm" data-del="${esc(m.id)}" aria-label="${esc(`${t.remove} : ${m.name}`)}">${esc(t.remove)}</button></li>`).join("")}</ul>` : `<p class="pt-text">${esc(t.none)}</p>`}
      <div class="ml-form"><div><label class="label" for="ml-name">${esc(t.name)}</label><input id="ml-name" class="input" type="text" maxlength="24" autocomplete="off" placeholder="${esc(t.namePh)}"></div>
      <div><label class="label" for="ml-kcal">${esc(t.kcal)}</label><input id="ml-kcal" class="input" type="text" inputmode="numeric" autocomplete="off" placeholder="600"></div></div>
      <button type="button" class="btn btn-primary btn-block mt-12" data-add>${esc(t.save)}</button></div>`;
  };
  const save = meals => DB.updateProfile({ meals });
  draw();
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.addEventListener("click", event => {
    const del = event.target.closest("[data-del]");
    const meals = { ...(DB.getProfile()?.meals || {}) };
    if (del) { meals[del.dataset.del] = { ...meals[del.dataset.del], gone: true }; save(meals); draw(); return; }
    if (!event.target.closest("[data-add]")) return;
    const name = sheet.querySelector("#ml-name").value.trim().slice(0, 24);
    const kcal = Math.round(Number(sheet.querySelector("#ml-kcal").value.trim().replace(/\s/g, "").replace(",", ".")));
    if (!name || !(kcal >= 1 && kcal <= 5000)) { showToast(t.bad); return; }
    if (mealList().length >= 12) { showToast(t.max); return; }
    meals[`m${uid()}`.replace(/[^\w-]/g, "")] = { name, kcal, at: Date.now() };
    save(meals);
    draw();
    sheet.querySelector("#ml-name")?.focus();
  });
}
