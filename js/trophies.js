/* ═══════════════════════════════════════════════════════════
   Trophées et titres : calculés depuis tout l'historique (les anciennes séances comptent).
   Trois paliers par trophée ; le deuxième et le troisième débloquent un titre à porter.
   profile.title « <trophée>:<palier> » : le titre choisi (montré aux potes avec « Ton héros »)
   profile.trophies { <trophée>: palier déjà annoncé }
   ═══════════════════════════════════════════════════════════ */
import { DB } from "./db.js?v=20261202g";
import { i18n } from "./i18n.js?v=20261202g";
import { Shop } from "./shop.js?v=20261202g";
import { levelOf } from "./rpg.js?v=20261202g";
import { computeStreak } from "./streak.js?v=20261202g";
import { recordHistory } from "./social-stats.js?v=20261202g";
import { digest, startOf } from "./history.js?v=20261202g";
import { openSheet, sheetHead, esc } from "./potes-ui.js?v=20261202g";
import { showToast } from "./utils.js?v=20261202g";

const hour = log => new Date(startOf(log)).getHours();
/* tiers : paliers ; unit « t » : tonnes ; titles : titres des paliers 2 et 3 */
export const TROPHIES = [
  { id: "seances", tiers: [10, 50, 150], value: c => c.sessions.length, fr: ["Séances", "séances", ["Fidèle de la salle", "Pilier de la salle"]], en: ["Workouts", "workouts", ["Gym regular", "Pillar of the gym"]] },
  { id: "serie", tiers: [7, 30, 100], value: c => c.streak, fr: ["Série de pesées", "jours d'affilée", ["Volonté de fer", "Flamme éternelle"]], en: ["Weigh-in streak", "days in a row", ["Iron will", "Eternal flame"]] },
  { id: "records", tiers: [10, 40, 100], value: c => c.records, fr: ["Records", "records battus", ["Chasse aux records", "Plafond crevé"]], en: ["Records", "records beaten", ["Record hunt", "Through the roof"]] },
  { id: "tonnes", tiers: [50, 250, 1000], value: c => Math.floor(c.volume / 1000), fr: ["Tonnes soulevées", "tonnes en tout", ["Grue de chantier", "Force de la nature"]], en: ["Tonnes lifted", "tonnes in all", ["Building crane", "Force of nature"]] },
  { id: "jour", tiers: [3, 6, 10], value: c => Math.floor(c.bestVolume / 1000), fr: ["Grosse séance", "tonnes en une séance", ["Bête de somme", "Titan de fonte"]], en: ["Big session", "tonnes in one workout", ["Beast of burden", "Iron titan"]] },
  { id: "parfait", tiers: [10, 40, 120], value: c => c.perfect, fr: ["Jours parfaits", "jours avec pesée et séance", ["Double effort", "Discipline totale"]], en: ["Perfect days", "days with weigh-in and workout", ["Double effort", "Total discipline"]] },
  { id: "jambes", tiers: [5, 20, 60], value: c => c.sessions.filter(log => log.type === "legs").length, fr: ["Jour des jambes", "séances jambes", ["Jambes solides", "Colonnes du temple"]], en: ["Leg day", "leg workouts", ["Solid legs", "Temple columns"]] },
  { id: "variete", tiers: [15, 35, 60], value: c => c.exercises.size, fr: ["Variété", "exercices différents", ["Touche-à-tout", "Encyclopédie vivante"]], en: ["Variety", "different exercises", ["Jack of all lifts", "Living encyclopedia"]] },
  { id: "matin", tiers: [3, 10, 30], value: c => c.sessions.filter(log => hour(log) >= 4 && hour(log) < 9).length, fr: ["Avant 9 h", "séances commencées avant 9 h", ["Lève-tôt", "Soleil levant"]], en: ["Before 9 am", "workouts started before 9 am", ["Early bird", "Rising sun"]] },
  { id: "nuit", tiers: [3, 10, 30], value: c => c.sessions.filter(log => hour(log) >= 21 || hour(log) < 4).length, fr: ["Après 21 h", "séances commencées après 21 h", ["Oiseau de nuit", "Créature nocturne"]], en: ["After 9 pm", "workouts started after 9 pm", ["Night owl", "Creature of the night"]] },
  { id: "longue", tiers: [1, 5, 20], value: c => c.sessions.filter(log => Number(log.durationMs) >= 90 * 60000 && Number(log.durationMs) < 5 * 3600000).length, fr: ["Marathon", "séances de 1 h 30 ou plus", ["Souffle long", "Marathon de fonte"]], en: ["Marathon", "workouts of 90 min or more", ["Long breath", "Iron marathon"]] },
  { id: "groupe", tiers: [2, 10, 30], value: c => c.group, fr: ["Entre potes", "bonus de séance à plusieurs", ["Esprit d'équipe", "Âme de la bande"]], en: ["With friends", "group workout bonuses", ["Team spirit", "Soul of the crew"]] },
  { id: "niveau", tiers: [10, 30, 60], value: c => c.level, fr: ["Niveau", "niveau du héros", ["Espoir des Terres de Fonte", "Légende des Terres de Fonte"]], en: ["Level", "hero level", ["Hope of the Iron Lands", "Legend of the Iron Lands"]] },
  { id: "avent", tiers: [6, 12, 24], value: c => c.advent, fr: ["Avent 2026", "cases ouvertes", ["Lutin de la salle", "Esprit de Noël"]], en: ["Advent 2026", "boxes opened", ["Gym elf", "Christmas spirit"]] }
];
const TEXT = {
  fr: { title: "Trophées", step: "{n} paliers sur {all}", intro: "Tes anciennes séances comptent. Le deuxième et le troisième palier donnent un titre, à porter sous ton héros.", mine: "Ton titre", none: "Sans titre", choose: "Touche un titre pour le porter.", noTitle: "Débloque le deuxième palier d'un trophée pour gagner un titre.", max: "Palier max", next: "{v} / {n}", won: "Trophée : {name} !", wonTitle: "Trophée : {name} ! Titre « {title} » débloqué.", worn: "Titre « {title} » porté.", tiers: ["bronze", "argent", "or"] },
  en: { title: "Trophies", step: "{n} tiers of {all}", intro: "Your past workouts count. The second and third tiers give a title to wear under your hero.", mine: "Your title", none: "No title", choose: "Tap a title to wear it.", noTitle: "Reach the second tier of a trophy to win a title.", max: "Top tier", next: "{v} / {n}", won: "Trophy: {name}!", wonTitle: "Trophy: {name}! Title “{title}” unlocked.", worn: "Title “{title}” worn.", tiers: ["bronze", "silver", "gold"] }
};
const lang = () => (i18n.getLanguage() === "en" ? "en" : "fr");
const T = () => TEXT[lang()];
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

function context() {
  const logs = DB.getSessionLogs(), weightLog = DB.getWeightLog(), purchases = DB.getPurchases();
  return {
    ...digest(logs, weightLog),
    streak: computeStreak(weightLog).best,
    records: recordHistory(logs).length,
    level: levelOf(Shop.wallet().earned),
    group: purchases.filter(p => /^(group|plan):/.test(String(p.id))).length,
    advent: purchases.filter(p => String(p.id).startsWith("avent:2026:")).length
  };
}
export function trophyList() {
  const c = context();
  return TROPHIES.map(trophy => {
    const value = Math.max(0, Number(trophy.value(c)) || 0);
    const tier = trophy.tiers.filter(n => value >= n).length;
    return { ...trophy, value, tier, next: trophy.tiers[tier] ?? null };
  });
}

/** Le titre d'un identifiant « seances:3 » ; "" s'il n'existe pas */
export function titleText(id) {
  const [key, tier] = String(id || "").split(":");
  const trophy = TROPHIES.find(x => x.id === key);
  return trophy?.[lang()]?.[2]?.[Number(tier) - 2] || "";
}
/** Le titre porté, s'il est toujours mérité */
export function wornTitle(list = null) {
  const id = DB.getProfile()?.title;
  if (!id) return null;
  const [key, tier] = String(id).split(":");
  const trophy = (list || trophyList()).find(x => x.id === key);
  return trophy && trophy.tier >= Number(tier) && titleText(id) ? id : null;
}

/** Après une séance ou une pesée : annonce un palier gagné (la première fois : noté sans rien dire) */
export function announceTrophies() {
  if (DB.loadFailed || !DB.getProfile()) return;
  const list = trophyList();
  const seen = DB.getProfile().trophies || null;
  const now = Object.fromEntries(list.filter(x => x.tier).map(x => [x.id, x.tier]));
  const fresh = seen ? list.filter(x => x.tier > (Number(seen[x.id]) || 0)) : [];
  if (seen && !fresh.length) return;
  DB.updateProfile({ trophies: { ...(seen || {}), ...now } });
  if (!fresh.length) return;
  const x = fresh.sort((a, b) => b.tier - a.tier)[0];
  const title = x.tier >= 2 ? titleText(`${x.id}:${x.tier}`) : "";
  showToast(fill(title ? T().wonTitle : T().won, { name: x[lang()][0], title }));
}

const cup = tier => `<svg class="tr-cup t${tier}" viewBox="0 0 48 48" width="46" height="46" aria-hidden="true"><path d="M12 12H5c0 8 4 12 9 12M36 12h7c0 8-4 12-9 12" fill="none" stroke="#2b2620" stroke-width="2.400" stroke-linecap="round"/><path class="tr-fill" d="M11 7h26v13c0 8-5.500 13-13 13S11 28 11 20z" stroke="#2b2620" stroke-width="2.400" stroke-linejoin="round"/><path class="tr-fill" d="M21 33h6v5h6v5H15v-5h6z" stroke="#2b2620" stroke-width="2.400" stroke-linejoin="round"/><path d="M17 11v9c0 3 1 5 3 6.500" fill="none" stroke="#fff" stroke-opacity="0.75" stroke-width="2.600" stroke-linecap="round"/></svg>`;

export function openTrophies({ onChange } = {}) {
  const { sheet } = openSheet();
  const t = T(), L = lang();
  const nf = n => Number(n).toLocaleString(i18n.getLocale(), { maximumFractionDigits: 0 });
  const draw = () => {
    const list = trophyList();
    const worn = wornTitle(list);
    const titles = list.flatMap(x => [2, 3].filter(tier => x.tier >= tier).map(tier => `${x.id}:${tier}`));
    const total = list.reduce((n, x) => n + x.tier, 0);
    const sorted = [...list].sort((a, b) => b.tier - a.tier || b.value / (b.next || 1) - a.value / (a.next || 1));
    sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.title, fill(t.step, { n: total, all: list.length * 3 }))}
      <p class="pt-text">${esc(t.intro)}</p>
      <section class="card tr-mine"><p class="hl-kicker">${esc(t.mine)}</p>
        ${titles.length ? `<p class="small-meta">${esc(t.choose)}</p><div class="tk-chips" role="radiogroup" aria-label="${esc(t.mine)}">
          ${["", ...titles].map(id => `<button type="button" class="weight-chip${(worn || "") === id ? " active" : ""}" role="radio" aria-checked="${(worn || "") === id}" data-title="${id}">${esc(id ? titleText(id) : t.none)}</button>`).join("")}</div>`
          : `<p class="pt-text">${esc(t.noTitle)}</p>`}</section>
      <ul class="tr-list">${sorted.map(x => {
        const from = x.tier ? x.tiers[x.tier - 1] : 0;
        const pct = x.next ? Math.round(Math.min(1, x.value / x.next) * 100) : 100;
        return `<li class="tr-item${x.tier ? "" : " is-none"}">${cup(x.tier)}<div class="qt-text"><p class="qt-name">${esc(x[L][0])}${x.tier ? `<small>${esc(t.tiers[x.tier - 1])}</small>` : ""}</p>
          <div class="qt-bar" role="progressbar" aria-label="${esc(x[L][0])}" aria-valuemin="${from}" aria-valuemax="${x.next || from}" aria-valuenow="${Math.min(x.value, x.next || x.value)}"><i style="width:${pct}%"></i></div>
          <p class="qt-meta">${x.next ? `${esc(fill(t.next, { v: nf(x.value), n: nf(x.next) }))} ${esc(x[L][1])}` : `${nf(x.value)} ${esc(x[L][1])} · ${esc(t.max)}`}</p></div></li>`;
      }).join("")}</ul></div>`;
  };
  draw();
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.addEventListener("click", event => {
    const button = event.target.closest("[data-title]");
    if (!button) return;
    const id = button.dataset.title;
    DB.updateProfile({ title: id || null });
    const top = sheet.scrollTop;
    draw();
    sheet.scrollTop = top;
    sheet.querySelector(`[data-title="${id}"]`)?.focus({ preventScroll: true });
    if (id) showToast(fill(t.worn, { title: titleText(id) }));
    onChange?.();
  });
}
