/* ═══════════════════════════════════════════════════════════
   Suivi, dans Progression : objectifs datés, mensurations, séries par muscle.
   Des chiffres seulement : l'appli ne donne ni conseil ni date estimée.
   profile.goals    { <id>: { kind: "lift" | "weight" | "sessions", exerciseId, target, start, by, at, gone } }
   profile.measures { <AAAA-MM-JJ>: { <mesure>: cm } }
   ═══════════════════════════════════════════════════════════ */
import { DB, localDayKey } from "./db.js?v=20261228b";
import { i18n } from "./i18n.js?v=20261228b";
import { uid, showToast } from "./utils.js?v=20261228b";
import { mondayOf, weekKeys, isSession, doneSets } from "./history.js?v=20261228b";
import { openSheet, sheetHead, confirmSheet, esc, sparkline, Bridge } from "./potes-ui.js?v=20261228b";

const TEXT = {
  fr: {
    goals: "Mes objectifs", goalAdd: "Ajouter un objectif", goalNone: "Une charge, un poids ou un nombre de séances, avec une date.",
    goalTitle: "Nouvel objectif", goalStep: "Une charge, un poids ou des séances", kinds: { lift: "Une charge", weight: "Mon poids", sessions: "Des séances" },
    exercise: "Exercice", exercisePh: "Cherche un exercice", target: { lift: "Charge visée (kg)", weight: "Poids visé (kg)", sessions: "Nombre de séances" }, by: "Pour le", save: "Enregistrer",
    needExercise: "Choisis un exercice.", needTarget: "Tape un nombre.", needDate: "Choisis une date à venir.", needWeight: "Pèse-toi d'abord une fois.", already: "Tu y es déjà !", maxGoals: "8 objectifs au maximum.",
    liftName: "{name} à {n} kg", weightName: "{n} kg sur la balance", sessionsName: "{n} séances", done: "Atteint !", late: "Date passée", days: "encore {n} jours", day: "encore 1 jour", today: "c'est aujourd'hui", remove: "Supprimer", removeTitle: "Supprimer cet objectif ?", keep: "Garder",
    measureEmpty: "Pas encore notées", lastOn: "le {date}", onlyYou: "Toi seul les vois",
    sleepShort: "{h} en moyenne sur 7 nuits", sleepEmpty: "Aucune nuit notée", sleepStep: "Les 14 dernières nuits",
    goalsAllDone: "Tous atteints ({n}) !", goalsMore: "+{n} autre(s)",
    measures: "Mensurations", measureAdd: "Noter mes mensurations", measureNone: "Bras, taille, cuisses… Note-les de temps en temps pour voir la courbe. Toi seul les vois.",
    measureTitle: "Mensurations", measureStep: "En centimètres, remplis ce que tu veux", parts: { bras: "Bras", poitrine: "Poitrine", taille: "Taille", hanches: "Hanches", cuisse: "Cuisse", mollet: "Mollet", cou: "Cou", epaules: "Épaules" },
    since: "depuis le {date}", invalid: "Entre 10 et 250 cm.", nothing: "Remplis au moins une case.", saved: "C'est noté.",
    sleep: "Sommeil", sleepAvg: "Moyenne des 7 dernières nuits", sleepNone: "Note ta nuit sur la carte de pesée, ou connecte Santé : elle arrive toute seule.", sleepNights: "Nuits notées : {n} sur 14",
    muscles: "Séries par muscle", week: "Cette semaine", lastWeek: "Semaine dernière", average: "Moyenne 4 semaines", musclesNone: "Aucune série cette semaine.", musclesHint: "Séries de travail faites (sans l'échauffement), comptées pour les muscles principaux.",
    groups: { pecs: "Pectoraux", dos: "Dos", epaules: "Épaules", biceps: "Biceps", triceps: "Triceps", avant_bras: "Avant-bras", abdos: "Abdos", quadriceps: "Quadriceps", ischios: "Ischios", fessiers: "Fessiers", mollets: "Mollets", autres: "Autres" }
  },
  en: {
    goals: "My goals", goalAdd: "Add a goal", goalNone: "A lift, a body weight or a number of workouts, with a date.",
    goalTitle: "New goal", goalStep: "A lift, a body weight or workouts", kinds: { lift: "A lift", weight: "My weight", sessions: "Workouts" },
    exercise: "Exercise", exercisePh: "Search an exercise", target: { lift: "Target load (kg)", weight: "Target weight (kg)", sessions: "Number of workouts" }, by: "By", save: "Save",
    needExercise: "Pick an exercise.", needTarget: "Type a number.", needDate: "Pick a date to come.", needWeight: "Weigh in once first.", already: "You are already there!", maxGoals: "8 goals at most.",
    liftName: "{name} at {n} kg", weightName: "{n} kg on the scale", sessionsName: "{n} workouts", done: "Reached!", late: "Date passed", days: "{n} days left", day: "1 day left", today: "it is today", remove: "Delete", removeTitle: "Delete this goal?", keep: "Keep",
    measureEmpty: "Not logged yet", lastOn: "on {date}", onlyYou: "Only you can see them",
    sleepShort: "{h} on average over 7 nights", sleepEmpty: "No night logged", sleepStep: "The last 14 nights",
    goalsAllDone: "All reached ({n})!", goalsMore: "+{n} more",
    measures: "Measurements", measureAdd: "Log my measurements", measureNone: "Arms, waist, thighs… Log them now and then to see the curve. Only you can see them.",
    measureTitle: "Measurements", measureStep: "In centimetres, fill in what you want", parts: { bras: "Arm", poitrine: "Chest", taille: "Waist", hanches: "Hips", cuisse: "Thigh", mollet: "Calf", cou: "Neck", epaules: "Shoulders" },
    since: "since {date}", invalid: "Between 10 and 250 cm.", nothing: "Fill in at least one box.", saved: "Saved.",
    sleep: "Sleep", sleepAvg: "Average of the last 7 nights", sleepNone: "Log your night on the weigh-in card, or connect Health: it comes in on its own.", sleepNights: "Nights logged: {n} of 14",
    muscles: "Sets per muscle", week: "This week", lastWeek: "Last week", average: "4-week average", musclesNone: "No sets this week.", musclesHint: "Working sets done (warm-ups left out), counted for the main muscles.",
    groups: { pecs: "Chest", dos: "Back", epaules: "Shoulders", biceps: "Biceps", triceps: "Triceps", avant_bras: "Forearms", abdos: "Abs", quadriceps: "Quads", ischios: "Hamstrings", fessiers: "Glutes", mollets: "Calves", autres: "Others" }
  }
};
const T = () => TEXT[i18n.getLanguage() === "en" ? "en" : "fr"];
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const num = (n, d = 1) => Number(n).toLocaleString(i18n.getLocale(), { maximumFractionDigits: d });
const parse = text => Number(String(text ?? "").trim().replace(",", "."));
const dateText = key => new Date(`${key}T12:00:00`).toLocaleDateString(i18n.getLocale(), { day: "numeric", month: "short", year: "numeric" });

/* ─── Objectifs ────────────────────────────────────────── */
const bestLift = (logs, id) => Math.max(0, ...(logs || []).flatMap(log => log.exercises || []).filter(ex => ex.exerciseId === id).flatMap(doneSets).map(set => Number(set.weight) || 0));
const lastWeight = () => DB.getWeightLog().slice(-1)[0]?.weight ?? null;

export function goalList() {
  const goals = Object.entries(DB.getProfile()?.goals || {}).filter(([, g]) => g && !g.gone);
  const logs = DB.getSessionLogs();
  return goals.map(([id, g]) => {
    const now = g.kind === "lift" ? bestLift(logs, g.exerciseId) : g.kind === "weight" ? lastWeight() : logs.filter(log => isSession(log) && log.date >= g.at).length;
    const start = Number(g.start) || 0, target = Number(g.target);
    const down = g.kind === "weight" && target < start;
    const reached = now != null && (down ? now <= target : now >= target);
    const span = target - start;
    const share = reached ? 1 : !span || now == null ? 0 : Math.max(0, Math.min(1, (now - start) / span));
    const days = Math.round((new Date(`${g.by}T12:00:00`) - new Date(`${localDayKey()}T12:00:00`)) / 86400000);
    return { id, ...g, now, start, target, reached, share, days };
  }).sort((a, b) => a.reached - b.reached || a.days - b.days || a.at - b.at);
}
function goalName(g) {
  const t = T();
  return g.kind === "lift" ? fill(t.liftName, { name: Bridge.nameOf?.(g.exerciseId) || g.name || "?", n: num(g.target) })
    : g.kind === "weight" ? fill(t.weightName, { n: num(g.target) }) : fill(t.sessionsName, { n: num(g.target, 0) });
}

function goalsHtml() {
  const t = T(), list = goalList();
  const when = g => (g.reached ? t.done : g.days < 0 ? t.late : g.days === 0 ? t.today : g.days === 1 ? t.day : fill(t.days, { n: g.days }));
  const unit = g => (g.kind === "sessions" ? "" : " kg");
  return `${list.length ? `<ul class="qt-list">${list.map(g => `<li class="qt-item${g.reached ? " is-done" : ""}"><div class="qt-text"><p class="qt-name">${esc(goalName(g))}</p>
      <div class="qt-bar" role="progressbar" aria-label="${esc(goalName(g))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(g.share * 100)}"><i style="width:${Math.round(g.share * 100)}%"></i></div>
      <p class="qt-meta">${g.now == null ? "—" : num(g.now)}${unit(g)} → ${num(g.target)}${unit(g)} · ${esc(when(g))}</p></div>
      <button type="button" class="icon-btn tk-x" data-goal-del="${esc(g.id)}" aria-label="${esc(`${t.remove} : ${goalName(g)}`)}">✕</button></li>`).join("")}</ul>` : `<p class="small-meta">${esc(t.goalNone)}</p>`}`;
}

function openGoalForm(onChange, onClose) {
  const t = T();
  if (goalList().length >= 8) { showToast(t.maxGoals); return; }
  const { sheet, close } = openSheet({ onClose });
  const form = { kind: "lift", exerciseId: null, name: "", query: "", target: "", by: "" };
  const min = localDayKey(Date.now() + 86400000), max = localDayKey(Date.now() + 730 * 86400000);
  const read = () => {
    form.target = sheet.querySelector("[data-target]")?.value ?? form.target;
    form.by = sheet.querySelector("[data-by]")?.value ?? form.by;
    form.query = sheet.querySelector("[data-query]")?.value ?? form.query;
  };
  const found = () => (form.query.trim().length < 2 || form.exerciseId ? [] : Bridge.findExercises?.(form.query) || []).slice(0, 6);
  const draw = () => {
    sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.goalTitle, t.goalStep)}
      <div class="tk-chips" role="radiogroup" aria-label="${esc(t.goalTitle)}">${Object.entries(t.kinds).map(([k, label]) => `<button type="button" class="weight-chip${form.kind === k ? " active" : ""}" role="radio" aria-checked="${form.kind === k}" data-kind="${k}">${esc(label)}</button>`).join("")}</div>
      ${form.kind === "lift" ? `<label class="label" for="tk-ex">${esc(t.exercise)}</label><input id="tk-ex" class="input" type="search" autocomplete="off" data-query placeholder="${esc(t.exercisePh)}" value="${esc(form.exerciseId ? form.name : form.query)}"><div class="tk-found" data-found></div>` : ""}
      <label class="label" for="tk-target">${esc(t.target[form.kind])}</label><input id="tk-target" class="input" type="text" inputmode="decimal" data-target value="${esc(form.target)}">
      <label class="label" for="tk-by">${esc(t.by)}</label><input id="tk-by" class="input" type="date" data-by min="${min}" max="${max}" value="${esc(form.by)}">
      <button type="button" class="btn btn-primary btn-block mt-12" data-save>${esc(t.save)}</button></div>`;
    drawFound();
  };
  const drawFound = () => {
    const box = sheet.querySelector("[data-found]");
    if (box) box.innerHTML = found().map(ex => `<button type="button" class="weight-chip" data-ex="${esc(ex.id)}" data-name="${esc(ex.name)}">${esc(ex.name)}</button>`).join("");
  };
  draw();
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.addEventListener("input", event => {
    if (!event.target.matches("[data-query]")) return;
    form.exerciseId = null;
    form.query = event.target.value;
    drawFound();
  });
  sheet.addEventListener("click", event => {
    const kind = event.target.closest("[data-kind]"), ex = event.target.closest("[data-ex]");
    if (kind) { read(); form.kind = kind.dataset.kind; draw(); sheet.querySelector(`[data-kind="${form.kind}"]`)?.focus(); return; }
    if (ex) { read(); form.exerciseId = ex.dataset.ex; form.name = ex.dataset.name; draw(); sheet.querySelector("[data-target]")?.focus(); return; }
    if (!event.target.closest("[data-save]")) return;
    read();
    const target = parse(form.target);
    if (form.kind === "lift" && !form.exerciseId) { showToast(t.needExercise); return; }
    if (!(target > 0) || target > 2000) { showToast(t.needTarget); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.by) || form.by < min || form.by > max) { showToast(t.needDate); return; }
    const start = form.kind === "lift" ? bestLift(DB.getSessionLogs(), form.exerciseId) : form.kind === "weight" ? lastWeight() : 0;
    if (start == null) { showToast(t.needWeight); return; }
    if (form.kind === "lift" ? start >= target : form.kind === "weight" && start === target) { showToast(t.already); return; }
    const goals = { ...(DB.getProfile()?.goals || {}) };
    goals[`g${uid()}`.replace(/[^\w-]/g, "")] = { kind: form.kind, ...(form.kind === "lift" ? { exerciseId: form.exerciseId, name: form.name } : {}), target: form.kind === "sessions" ? Math.round(target) : target, start, by: form.by, at: Date.now() };
    DB.updateProfile({ goals });
    close();
    onChange?.();
  });
}
async function removeGoal(id, onChange) {
  const t = T();
  if (!(await confirmSheet({ title: t.removeTitle, text: "", confirmLabel: t.remove, cancelLabel: t.keep }))) return;
  const goals = { ...(DB.getProfile()?.goals || {}) };
  if (!goals[id]) return;
  // marqué comme retiré plutôt qu'effacé : un autre appareil ne peut pas le faire revenir
  goals[id] = { ...goals[id], gone: true };
  DB.updateProfile({ goals });
  onChange?.();
}

/* ─── Mensurations ─────────────────────────────────────── */
const PARTS = ["bras", "epaules", "poitrine", "taille", "hanches", "cuisse", "mollet", "cou"];
function measureSeries(part) {
  return Object.entries(DB.getProfile()?.measures || {}).filter(([key, m]) => /^\d{4}-\d{2}-\d{2}$/.test(key) && Number(m?.[part]) > 0)
    .sort(([a], [b]) => a.localeCompare(b)).map(([key, m]) => ({ key, v: Number(m[part]) }));
}
function measuresHtml() {
  const t = T();
  const rows = PARTS.map(part => ({ part, list: measureSeries(part) })).filter(x => x.list.length);
  return `${rows.length ? `<ul class="tk-measures">${rows.map(({ part, list }) => {
      const first = list[0], last = list[list.length - 1], delta = Math.round((last.v - first.v) * 10) / 10;
      return `<li><div><span>${esc(t.parts[part])}</span><b>${num(last.v)} cm</b>${list.length > 1 ? `<small>${delta > 0 ? "+" : delta < 0 ? "−" : ""}${num(Math.abs(delta))} cm ${esc(fill(t.since, { date: dateText(first.key) }))}</small>` : `<small>${esc(dateText(last.key))}</small>`}</div>${sparkline(list.map((p, i) => ({ t: i, v: p.v })))}</li>`;
    }).join("")}</ul>` : `<p class="small-meta">${esc(t.measureNone)}</p>`}`;
}
function openMeasureForm(onChange, onClose) {
  const t = T(), key = localDayKey(), today = DB.getProfile()?.measures?.[key] || {};
  const { sheet, close } = openSheet({ onClose });
  sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.measureTitle, t.measureStep)}
    <div class="tk-form">${PARTS.map(part => {
      const last = measureSeries(part).slice(-1)[0];
      return `<div><label class="label" for="tk-${part}">${esc(t.parts[part])}</label><input id="tk-${part}" class="input" type="text" inputmode="decimal" data-part="${part}" value="${today[part] ? num(today[part]) : ""}" placeholder="${last ? num(last.v) : ""}"></div>`;
    }).join("")}</div>
    <button type="button" class="btn btn-primary btn-block mt-12" data-save>${esc(t.save)}</button></div>`;
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.querySelector("[data-save]").addEventListener("click", () => {
    const next = { ...today };
    for (const input of sheet.querySelectorAll("[data-part]")) {
      const raw = input.value.trim();
      if (!raw) { next[input.dataset.part] = null; continue; }
      const v = Math.round(parse(raw) * 10) / 10;
      if (!(v >= 10 && v <= 250)) { showToast(t.invalid); input.focus(); return; }
      next[input.dataset.part] = v;
    }
    if (!Object.values(next).some(v => Number(v) > 0) && !Object.values(today).some(v => Number(v) > 0)) { showToast(t.nothing); return; }
    DB.updateProfile({ measures: { ...(DB.getProfile()?.measures || {}), [key]: next } });
    close();
    showToast(t.saved);
    onChange?.();
  });
}

/* ─── Séries par muscle ────────────────────────────────── */
const GROUP = {
  pectoralis_major: "pecs", pectoraux: "pecs", serratus_anterior: "autres",
  latissimus_dorsi: "dos", rhomboids: "dos", trapezius: "dos", erector_spinae: "dos", quadratus_lumborum: "dos", dos: "dos", bas_dos: "dos", trapeces: "dos",
  anterior_deltoid: "epaules", lateral_deltoid: "epaules", posterior_deltoid: "epaules", supraspinatus: "epaules", epaules: "epaules",
  biceps_brachii: "biceps", brachialis: "biceps", biceps: "biceps", triceps_brachii: "triceps", triceps: "triceps",
  brachioradialis: "avant_bras", forearm_flexors: "avant_bras", forearm_extensors: "avant_bras", forearms: "avant_bras", avant_bras: "avant_bras",
  rectus_abdominis: "abdos", obliques: "abdos", transverse_abdominis: "abdos", abdominaux: "abdos",
  quadriceps: "quadriceps", hip_flexors: "autres", flechisseurs_hanche: "autres", hamstrings: "ischios", ischio_jambiers: "ischios",
  gluteus_maximus: "fessiers", gluteus_medius: "fessiers", fessiers: "fessiers", abductors: "fessiers", abducteurs: "fessiers", adductors: "autres", adducteurs: "autres",
  gastrocnemius: "mollets", soleus: "mollets", tibialis_anterior: "mollets", mollets: "mollets"
};
const GROUPS = ["pecs", "dos", "epaules", "biceps", "triceps", "avant_bras", "abdos", "quadriceps", "ischios", "fessiers", "mollets", "autres"];

/** Séries de travail faites par groupe de muscles, entre ces jours */
export function setsByMuscle(logs, keys, exerciseOf) {
  const out = Object.fromEntries(GROUPS.map(g => [g, 0]));
  const days = new Set(keys);
  for (const log of logs || []) {
    if (!days.has(localDayKey(log.date))) continue;
    for (const ex of log.exercises || []) {
      const n = doneSets(ex).filter(set => set.kind !== "warmup").length;
      if (!n) continue;
      const exercise = exerciseOf(ex.exerciseId);
      const muscles = exercise?.primary_muscles?.length ? exercise.primary_muscles : [exercise?.muscle_portion || exercise?.muscle_focus || ex.muscleFocus];
      for (const g of new Set(muscles.map(m => GROUP[m] || "autres"))) out[g] += n;
    }
  }
  return out;
}
function musclesHtml(state) {
  const t = T(), logs = DB.getSessionLogs(), exerciseOf = id => Bridge.exercise?.(id);
  const monday = mondayOf(Date.now());
  const weeks = [0, -1, -2, -3, -4].map(w => setsByMuscle(logs, weekKeys(mondayOf(monday, w)), exerciseOf));
  const average = Object.fromEntries(GROUPS.map(g => [g, weeks.slice(1).reduce((n, w) => n + w[g], 0) / 4]));
  const data = state.period === "week" ? weeks[0] : state.period === "last" ? weeks[1] : average;
  const rows = GROUPS.filter(g => g !== "autres" || data[g] > 0).map(g => ({ g, n: data[g] }));
  const max = Math.max(1, ...rows.map(r => r.n));
  const chip = (key, label) => `<button type="button" class="weight-chip${state.period === key ? " active" : ""}" role="radio" aria-checked="${state.period === key}" data-sets-period="${key}">${esc(label)}</button>`;
  return `<h2 class="section-title tk-title">${esc(t.muscles)}</h2>
    <div class="tk-chips" role="radiogroup" aria-label="${esc(t.muscles)}">${chip("week", t.week)}${chip("last", t.lastWeek)}${chip("avg", t.average)}</div>
    <ul class="tk-muscles">${rows.map(r => `<li class="${r.n ? "" : "is-zero"}"><span>${esc(t.groups[r.g])}</span><i aria-hidden="true"><b style="width:${Math.round((r.n / max) * 100)}%"></b></i><em>${num(r.n)}</em></li>`).join("")}</ul>
    <p class="small-meta">${esc(t.musclesHint)}</p>`;
}

/* ─── Sommeil : les 14 dernières nuits ─────────────────── */
const hm = minutes => `${Math.floor(minutes / 60)} h ${String(Math.round(minutes % 60)).padStart(2, "0")}`;
function sleepHtml() {
  const t = T();
  const nights = new Map(DB.getSleepDays().map(d => [d.key, d.sleep]));
  const keys = Array.from({ length: 14 }, (_, i) => localDayKey(Date.now() - (13 - i) * 86400000));
  const values = keys.map(key => nights.get(key) ?? null);
  const known = values.filter(v => v != null);
  const last7 = values.slice(7).filter(v => v != null);
  if (!known.length) return `<p class="small-meta">${esc(t.sleepNone)}</p>`;
  const max = Math.max(600, ...known);
  const label = key => new Date(`${key}T12:00:00`).toLocaleDateString(i18n.getLocale(), { weekday: "narrow" });
  return `${last7.length ? `<p class="tk-sleep-avg"><b>${esc(hm(last7.reduce((a, b) => a + b, 0) / last7.length))}</b> <span>${esc(t.sleepAvg)}</span></p>` : ""}
    <div class="tk-sleep" role="img" aria-label="${esc(keys.map((key, i) => `${dateText(key)} : ${values[i] != null ? hm(values[i]) : "—"}`).join(", "))}">
      ${keys.map((key, i) => `<span class="tk-night${values[i] == null ? " is-none" : ""}"><i style="height:${values[i] == null ? 4 : Math.max(8, Math.round((values[i] / max) * 100))}%"></i><small>${esc(label(key))}</small></span>`).join("")}
    </div>
    <p class="small-meta">${esc(fill(t.sleepNights, { n: known.length }))}</p>`;
}

/* ─── Lignes à toucher : Mensurations, Sommeil, Objectifs s'ouvrent dans une feuille ─── */
const ICONS = {
  measures: `<path d="M3 8.5h18v7H3z"/><path d="M7 8.5v3M11 8.5v4M15 8.5v3M19 8.5v4"/>`,
  sleep: `<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>`,
  goals: `<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".9" fill="currentColor"/>`
};
const rowHtml = (key, title, sub) => `<button type="button" class="prog-row" data-track-open="${key}">
    <span class="prog-row-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[key]}</svg></span>
    <span class="prog-row-text"><b>${esc(title)}</b><small>${esc(sub)}</small></span>
    <svg class="prog-row-go" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>
  </button>`;

function measuresSummary() {
  const t = T();
  const rows = PARTS.map(part => ({ part, last: measureSeries(part).slice(-1)[0] })).filter(x => x.last);
  if (!rows.length) return t.measureEmpty;
  const lastKey = rows.map(x => x.last.key).sort().slice(-1)[0];
  return `${rows.slice(0, 2).map(x => `${t.parts[x.part]} ${num(x.last.v)} cm`).join(" · ")} · ${fill(t.lastOn, { date: dateText(lastKey) })}`;
}
function sleepSummary() {
  const t = T();
  const nights = new Map(DB.getSleepDays().map(d => [d.key, d.sleep]));
  const last7 = Array.from({ length: 7 }, (_, i) => nights.get(localDayKey(Date.now() - i * 86400000))).filter(v => v != null);
  return last7.length ? fill(t.sleepShort, { h: hm(last7.reduce((a, b) => a + b, 0) / last7.length) }) : t.sleepEmpty;
}
function goalsSummary() {
  const t = T(), list = goalList();
  if (!list.length) return t.goalNone;
  const next = list.find(g => !g.reached);
  if (!next) return fill(t.goalsAllDone, { n: list.length });
  const more = list.length > 1 ? ` · ${fill(t.goalsMore, { n: list.length - 1 })}` : "";
  return `${goalName(next)} · ${Math.round(next.share * 100)} %${more}`;
}

/** Feuilles détaillées : chaque formulaire revient sur sa feuille une fois fermé */
function openMeasuresSheet(again) {
  const t = T();
  const { sheet } = openSheet();
  sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.measures, t.onlyYou)}${measuresHtml()}
    <button type="button" class="btn btn-primary btn-block mt-12" data-measure-add>+ ${esc(t.measureAdd)}</button></div>`;
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.querySelector("[data-measure-add]").addEventListener("click", () => openMeasureForm(again, () => openMeasuresSheet(again)));
}
function openSleepSheet() {
  const t = T();
  const { sheet } = openSheet();
  sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.sleep, t.sleepStep)}${sleepHtml()}</div>`;
  sheet.querySelector("#tl-sheet-title")?.focus();
}
function openGoalsSheet(again) {
  const t = T();
  const { sheet } = openSheet();
  sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.goals, t.goalStep)}${goalsHtml()}
    <button type="button" class="btn btn-primary btn-block mt-12" data-goal-add>+ ${esc(t.goalAdd)}</button></div>`;
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.addEventListener("click", async event => {
    const del = event.target.closest("[data-goal-del]");
    if (event.target.closest("[data-goal-add]")) openGoalForm(again, () => openGoalsSheet(again));
    else if (del) { await removeGoal(del.dataset.goalDel, again); openGoalsSheet(again); }
  });
}

/* ─── Dans Progression ─────────────────────────────────── */
const view = { period: "week" };
export function renderTracking({ bodyRows, goalsRow, muscles }) {
  const t = T();
  const again = () => renderTracking({ bodyRows, goalsRow, muscles });
  if (bodyRows) bodyRows.innerHTML = rowHtml("measures", t.measures, measuresSummary()) + rowHtml("sleep", t.sleep, sleepSummary());
  if (goalsRow) goalsRow.innerHTML = rowHtml("goals", t.goals, goalsSummary());
  if (muscles) muscles.innerHTML = musclesHtml(view);
  for (const el of [bodyRows, goalsRow, muscles]) {
    if (!el || el.dataset.bound) continue;
    el.dataset.bound = "1";
    el.addEventListener("click", event => {
      const open = event.target.closest("[data-track-open]")?.dataset.trackOpen, period = event.target.closest("[data-sets-period]");
      if (open === "measures") openMeasuresSheet(again);
      else if (open === "sleep") openSleepSheet();
      else if (open === "goals") openGoalsSheet(again);
      else if (period) { view.period = period.dataset.setsPeriod; again(); muscles?.querySelector(`[data-sets-period="${view.period}"]`)?.focus({ preventScroll: true }); }
    });
  }
}
