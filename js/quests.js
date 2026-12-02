/* ═══════════════════════════════════════════════════════════
   Quêtes de la semaine (du lundi au dimanche) : trois missions, calculées
   depuis l'historique. Une quête faite se récupère en un bouton (+20 points spé,
   et +20 si les trois sont faites), jusqu'à la fin de la semaine suivante.
   Noté dans la liste des achats : quest:<lundi>:<quête> { gift: { kind: "quest", ps } }.
   ═══════════════════════════════════════════════════════════ */
import { DB } from "./db.js?v=20261202g";
import { i18n } from "./i18n.js?v=20261202g";
import { localKey } from "./streak.js?v=20261202g";
import { digest, mondayOf, weekKeys, recordsBetween, isSession } from "./history.js?v=20261202g";
import { openSheet, sheetHead, esc } from "./potes-ui.js?v=20261202g";
import { showToast } from "./utils.js?v=20261202g";

export const QUEST_PS = 20;
const FIRST_WEEK = "2026-11-30";
// la troisième quête change chaque semaine
const ROTATION = ["record", "sets", "weekend", "variety", "combo"];

const TEXT = {
  fr: {
    title: "Quêtes de la semaine", step: "Du lundi au dimanche", line: "Quêtes de la semaine",
    lineSub: "{done} sur 3 faites", lineGet: "{n} à récupérer", lineAll: "Les 3 sont faites, bravo !",
    intro: "Trois missions par semaine. Chaque quête faite rapporte {ps} points spé, et les trois ensemble {ps} de plus.",
    sessions: "Faire {n} séances", weigh: "Te peser {n} jours", record: "Battre un record", sets: "Faire {n} séries", weekend: "T'entraîner le week-end", variety: "Faire {n} exercices différents", combo: "{n} jours avec pesée et séance", all: "Les trois quêtes",
    get: "Récupérer", got: "Récupéré", toast: "+{ps} points spé !", last: "La semaine dernière", left: "Encore {n} jours", leftOne: "Dernier jour", notSaved: "Pas enregistré : réessaie."
  },
  en: {
    title: "Weekly quests", step: "Monday to Sunday", line: "Weekly quests",
    lineSub: "{done} of 3 done", lineGet: "{n} to collect", lineAll: "All 3 done, well played!",
    intro: "Three missions a week. Each one gives {ps} spec points, and all three give {ps} more.",
    sessions: "Do {n} workouts", weigh: "Weigh in on {n} days", record: "Beat a record", sets: "Do {n} sets", weekend: "Train at the weekend", variety: "Do {n} different exercises", combo: "{n} days with weigh-in and workout", all: "All three quests",
    get: "Collect", got: "Collected", toast: "+{ps} spec points!", last: "Last week", left: "{n} days left", leftOne: "Last day", notSaved: "Not saved: try again."
  }
};
const T = () => TEXT[i18n.getLanguage() === "en" ? "en" : "fr"];
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const tag = (week, id) => `quest:${week}:${id}`;
const weekNumber = monday => Math.round((Date.UTC(monday.getFullYear(), monday.getMonth(), monday.getDate()) - Date.UTC(2026, 10, 30)) / (7 * 86400000));

/** Les quêtes d'une semaine : [{ id, target, value, done, claimed }] + la récompense des trois */
export function questsOf(monday, { logs, weightLog, purchases, weeklyGoal = 3 }) {
  const week = localKey(monday);
  const keys = new Set(weekKeys(monday));
  const inWeek = ts => keys.has(localKey(ts));
  const weekLogs = (logs || []).filter(log => inWeek(log.date));
  const d = digest(weekLogs, (weightLog || []).filter(w => inWeek(w.date)));
  const n = weekNumber(monday);
  const third = ROTATION[((n % ROTATION.length) + ROTATION.length) % ROTATION.length];
  const start = new Date(monday); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 7);
  const value = {
    sessions: d.sessions.length, weigh: d.weighed.size, sets: d.sets, variety: d.exercises.size, combo: d.perfect,
    record: third === "record" ? recordsBetween(logs, start.getTime(), end.getTime()).length : 0,
    weekend: weekLogs.filter(log => isSession(log) && [0, 6].includes(new Date(log.date).getDay())).length
  };
  const target = { sessions: Math.max(2, Math.min(6, Math.round(Number(weeklyGoal) || 3))), weigh: 5, sets: 50, variety: 12, combo: 2, record: 1, weekend: 1 };
  const have = new Set((purchases || []).map(p => p.id));
  const list = ["sessions", "weigh", third].map(id => ({ id, target: target[id], value: Math.min(target[id], value[id]), done: value[id] >= target[id], claimed: have.has(tag(week, id)) }));
  // une quête déjà récupérée reste faite, même si une séance est supprimée ensuite
  list.forEach(q => { if (q.claimed) { q.done = true; q.value = q.target; } });
  const done = list.filter(q => q.done).length;
  return { week, list: [...list, { id: "all", target: 3, value: done, done: done === 3, claimed: have.has(tag(week, "all")) }] };
}

let goal = () => 3;
const context = () => ({ logs: DB.getSessionLogs(), weightLog: DB.getWeightLog(), purchases: DB.getPurchases(), weeklyGoal: goal() });
export function setQuestGoal(fn) { goal = fn; }
const current = () => questsOf(mondayOf(Date.now()), context());
function previous() {
  const monday = mondayOf(Date.now(), -1);
  return localKey(monday) >= FIRST_WEEK ? questsOf(monday, context()) : null;
}
const toClaim = q => (q ? q.list.filter(x => x.done && !x.claimed) : []);

function claim(week, id) {
  return DB.addPurchases([{ id: tag(week, id), price: 0, at: Date.now(), gift: { kind: "quest", ps: QUEST_PS } }]);
}

const SCROLL = `<svg class="qt-icon" viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><path d="M9 7h19a4 4 0 0 1 4 4v19H13a4 4 0 0 1-4-4z" fill="#fbf3e4" stroke="#2b2620" stroke-width="2" stroke-linejoin="round"/><path d="M9 26a4 4 0 0 0 4 4h19a4 4 0 0 0 4-4" fill="#f0c987" stroke="#2b2620" stroke-width="2" stroke-linejoin="round"/><path d="M14 14l2 2 4-4M14 21l2 2 4-4" fill="none" stroke="#ff7a00" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 14.500h5M23 21.500h5" stroke="#2b2620" stroke-width="2" stroke-linecap="round"/></svg>`;

/* ─── Ligne sur l'accueil ──────────────────────────────── */
export function renderQuestLine(el, { onOpen } = {}) {
  if (!el) return;
  // pas encore de séance ni de pesée : rien à montrer
  if (DB.loadFailed || (!DB.getSessionLogs().length && !DB.getWeightLog().length)) { el.innerHTML = ""; el.classList.add("hidden"); return; }
  const t = T(), now = current(), ready = toClaim(now).length + toClaim(previous()).length;
  // sur l'accueil seulement quand il y a quelque chose à récupérer (sinon : menu › Quêtes)
  if (!ready) { el.innerHTML = ""; el.classList.add("hidden"); return; }
  const done = now.list[3].value;
  const sub = [done === 3 && !ready ? t.lineAll : fill(t.lineSub, { done }), ready ? fill(t.lineGet, { n: ready }) : ""].filter(Boolean).join(" · ");
  el.classList.remove("hidden");
  el.innerHTML = `<button type="button" class="pl-main" data-qt-open>${SCROLL}<span class="pl-text"><b>${esc(t.line)}</b><br><span class="bl-sub">${esc(sub)}</span></span>
    ${ready ? `<span class="line-dot" aria-hidden="true"></span>` : ""}<svg class="pl-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
  el.querySelector("[data-qt-open]").addEventListener("click", () => onOpen?.());
}

/* ─── La fenêtre ───────────────────────────────────────── */
export function openQuests({ onChange } = {}) {
  const { sheet } = openSheet();
  const t = T();
  const label = q => fill(t[q.id], { n: q.target });
  const row = (q, week) => `
    <li class="qt-item${q.done ? " is-done" : ""}">
      <div class="qt-text"><p class="qt-name">${esc(label(q))}</p>
        <div class="qt-bar" role="progressbar" aria-label="${esc(label(q))}" aria-valuemin="0" aria-valuemax="${q.target}" aria-valuenow="${q.value}"><i style="width:${Math.round((q.value / q.target) * 100)}%"></i></div>
        <p class="qt-meta">${q.value} / ${q.target}</p></div>
      ${q.claimed ? `<span class="qt-got">${esc(t.got)}</span>` : q.done ? `<button type="button" class="btn btn-sm qt-claim" data-claim="${week}|${q.id}">${esc(t.get)} +${QUEST_PS}</button>` : `<span class="qt-ps">+${QUEST_PS}</span>`}
    </li>`;
  const draw = () => {
    const now = current(), before = previous(), old = toClaim(before);
    const left = 7 - ((new Date().getDay() + 6) % 7);
    sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.title, left === 1 ? t.leftOne : fill(t.left, { n: left }))}
      <p class="pt-text">${esc(fill(t.intro, { ps: QUEST_PS }))}</p>
      <ul class="qt-list">${now.list.map(q => row(q, now.week)).join("")}</ul>
      ${old.length ? `<h3 class="hl-title tk-sub">${esc(t.last)}</h3><ul class="qt-list">${old.map(q => row(q, before.week)).join("")}</ul>` : ""}</div>`;
  };
  draw();
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.addEventListener("click", event => {
    const button = event.target.closest("[data-claim]");
    if (!button) return;
    const [week, id] = button.dataset.claim.split("|");
    // on vérifie encore : seules les quêtes vraiment faites se récupèrent
    const ok = [current(), previous()].some(q => q?.week === week && toClaim(q).some(x => x.id === id));
    if (!ok || DB.loadFailed || !claim(week, id)) { showToast(t.notSaved); return; }
    const top = sheet.scrollTop;
    draw();
    sheet.scrollTop = top;
    sheet.querySelector("[data-claim], #tl-sheet-title")?.focus({ preventScroll: true });
    showToast(fill(t.toast, { ps: QUEST_PS }));
    onChange?.();
  });
}
