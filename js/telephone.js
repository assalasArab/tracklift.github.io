/* ═══════════════════════════════════════════════════════════
   Appli Android seulement : la séance sur l'écran verrouillé (carte avec
   « Série validée » et « +30 s »), la fin du repos, les rappels (séances prévues,
   flamme, bilan de la semaine), le widget de l'écran d'accueil et leurs réglages.
   Le téléphone fait le travail (outils/android.js de l'appli Android) ;
   sur le site, window.TrackLiftAndroid n'existe pas et rien ne se passe.
   ═══════════════════════════════════════════════════════════ */
import { DB, localDayKey } from "./db.js?v=20261228a";
import { i18n } from "./i18n.js?v=20261228a";
import { computeStreak } from "./streak.js?v=20261228a";
import { itemsOn } from "./planning.js?v=20261228a";
import { bilanPrefs } from "./bilan.js?v=20261228a";
import { Social } from "./social.js?v=20261228a";
import { weekKey } from "./social-stats.js?v=20261228a";
import { openSheet, sheetHead, esc } from "./potes-ui.js?v=20261228a";

const TEXT = {
  fr: {
    title: "Notifications", intro: "Ce que ton téléphone te montre, même appli fermée ou téléphone verrouillé.",
    off: "Les notifications de TrackLift sont coupées sur ce téléphone.", allow: "Autoriser les notifications",
    card: "Séance sur l'écran verrouillé", cardD: "Exercice, série et repos qui défile, avec « Série validée » et « +30 s » sans déverrouiller.",
    rest: "Fin du repos", restD: "Son et vibration quand le repos est fini (avec la séance sur l'écran verrouillé).",
    plans: "Séances prévues", plansD: "30 min avant une séance de ton planning.",
    flame: "Flamme en danger", flameD: "À 20 h, si tu ne t'es pas pesé et que ta flamme s'éteint à minuit.",
    bilan: "Bilan de la semaine", bilanD: "Au jour et à l'heure choisis pour ton bilan.",
    planSoon: "Séance à {time}", planToday: "Séance prévue aujourd'hui",
    flameTitle: "Ta flamme de {n} jours s'éteint à minuit", flameText: "Une pesée et elle repart pour un jour de plus.",
    bilanTitle: "Ton bilan de la semaine est prêt", bilanText: "Tes séances, tes records et ta progression de la semaine.",
    done: "Série validée", skip: "Passer", restOver: "Repos fini, à toi !",
    setLine: "Série {n} sur {total} · {what}", restLine: "Repos · ensuite {what}", next: "Ensuite : {name}",
    allDone: "Séance terminée", allDoneText: "Ouvre TrackLift pour l'enregistrer.",
    restLabel: "Repos", afterRest: "À suivre : {what}",
    // widget
    wFlame: "jours de flamme", wFlame1: "jour de flamme", wFlame0: "flamme éteinte",
    wWeighed: "Pesée faite aujourd'hui ✓", wWeighKeep: "Pèse-toi aujourd'hui pour la garder", wWeighStart: "Une pesée pour l'allumer",
    wToday: "aujourd'hui", wTomorrow: "demain",
    wWeek: "{n} séances cette semaine", wWeek1: "1 séance cette semaine", wWeek0: "Aucune séance cette semaine",
    wSignedOut: "Connecte-toi à TrackLift"
  },
  en: {
    title: "Notifications", intro: "What your phone shows you, even with the app closed or the phone locked.",
    off: "TrackLift notifications are turned off on this phone.", allow: "Allow notifications",
    card: "Workout on the lock screen", cardD: "Exercise, set and rest countdown, with « Set done » and « +30 s » without unlocking.",
    rest: "Rest over", restD: "Sound and vibration when rest is over (with the workout on the lock screen).",
    plans: "Planned workouts", plansD: "30 min before a workout from your planning.",
    flame: "Streak in danger", flameD: "At 8 pm, if you haven't weighed in and your streak ends at midnight.",
    bilan: "Weekly report", bilanD: "On the day and time chosen for your report.",
    planSoon: "Workout at {time}", planToday: "Workout planned today",
    flameTitle: "Your {n}-day streak ends at midnight", flameText: "One weigh-in and it goes on for another day.",
    bilanTitle: "Your weekly report is ready", bilanText: "Your workouts, records and progress of the week.",
    done: "Set done", skip: "Skip", restOver: "Rest over, your turn!",
    setLine: "Set {n} of {total} · {what}", restLine: "Rest · then {what}", next: "Next: {name}",
    allDone: "Workout finished", allDoneText: "Open TrackLift to save it.",
    restLabel: "Rest", afterRest: "Up next: {what}",
    wFlame: "day streak", wFlame1: "day streak", wFlame0: "no streak yet",
    wWeighed: "Weighed in today ✓", wWeighKeep: "Weigh in today to keep it", wWeighStart: "One weigh-in to start it",
    wToday: "today", wTomorrow: "tomorrow",
    wWeek: "{n} workouts this week", wWeek1: "1 workout this week", wWeek0: "No workout this week yet",
    wSignedOut: "Sign in to TrackLift"
  }
};
const T = () => TEXT[i18n.getLanguage() === "en" ? "en" : "fr"];
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const bridge = () => window.TrackLiftAndroid || null;

const PREFS_KEY = "tl-notifs";
const ASKED_KEY = "tl-notifs-asked";
const DEFAULTS = { card: true, rest: true, plans: true, flame: true, bilan: true };
export function notifPrefs() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") }; } catch { return { ...DEFAULTS }; }
}
function savePrefs(prefs) {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* stockage indisponible */ }
}

let lastCard = "";
let lastReminders = "";
let remindTimer = null;
const warn = what => err => console.warn(`[TrackLift] ${what} :`, err?.message || err);

export const Phone = {
  /** L'appli Android sait afficher la séance et les rappels */
  available: () => !!bridge()?.workout,

  /** Textes de la carte (dans la langue de l'appli) */
  text: key => T()[key],
  fill,

  /** La carte de la séance en cours ; null : plus de séance */
  card(card) {
    const b = bridge();
    if (!b?.workout) return;
    const prefs = notifPrefs();
    const next = card && prefs.card ? JSON.stringify({ ...card, restAlert: prefs.rest }) : "";
    if (next === lastCard) return;
    lastCard = next;
    const done = next ? b.workout.show(JSON.parse(next)) : b.workout.hide();
    done?.catch?.(warn("carte de séance"));
  },

  /** Bouton touché sur la carte : "done", "rest30", "skipRest" */
  onAction(fn) { window.addEventListener("tracklift-native", event => fn(event.detail?.action)); },

  /** Appli ouverte depuis une notification : "workout", "planning", "flame", "bilan" */
  onOpen(fn) {
    window.addEventListener("tracklift-open", event => {
      if (window.TrackLiftAndroid) window.TrackLiftAndroid.pendingOpen = null;
      fn(event.detail?.target);
    });
    const waiting = window.TrackLiftAndroid?.pendingOpen;
    if (waiting) {
      window.TrackLiftAndroid.pendingOpen = null;
      setTimeout(() => fn(waiting), 0);
    }
  },

  /** Première séance dans l'appli : Android demande une fois s'il peut afficher des notifications */
  async askOnce() {
    const b = bridge();
    if (!b?.notifications) return;
    try {
      if (localStorage.getItem(ASKED_KEY)) return;
      localStorage.setItem(ASKED_KEY, "1");
      const state = await b.notifications.status();
      if (!state?.granted && state?.canAsk) await b.notifications.ask();
    } catch (err) { warn("notifications")(err); }
  },

  /** Les rappels et le widget sont recalculés (2 s après le dernier changement) */
  refresh() {
    if (!bridge()?.reminders && !bridge()?.widget) return;
    clearTimeout(remindTimer);
    remindTimer = setTimeout(() => { sendReminders(); sendWidget(); }, 2000);
  },

  /** Déconnexion : plus de carte, plus de rappels pour ce compte */
  signOut() {
    clearTimeout(remindTimer);
    this.card(null);
    const b = bridge();
    if (b?.widget) {
      lastWidget = "";
      b.widget({ day: "", flame: "", flameLabel: "TrackLift", status: "", stale: "", next: T().wSignedOut, week: "" })?.catch?.(warn("widget"));
    }
    if (!b?.reminders) return;
    lastReminders = "[]";
    b.reminders([])?.catch?.(warn("rappels"));
  },

  openSettings() { openSettings(); }
};

/* ─── Les rappels de la semaine à venir ─── */
const at = (date, h, m = 0) => { const d = new Date(date); d.setHours(h, m, 0, 0); return d.getTime(); };
const plusDays = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };

export function buildReminders(prefs = notifPrefs(), now = Date.now()) {
  const t = T();
  const list = [];
  if (prefs.plans) {
    for (let i = 0; i < 14; i++) {
      const day = plusDays(i);
      for (const item of itemsOn(localDayKey(day))) {
        if (item.kind === "legacy") continue;
        if (item.kind === "shared" && item.raw?.answers?.[Social.uid] === "no") continue;
        const time = /^\d{1,2}:\d{2}$/.test(item.time || "") ? item.time.split(":").map(Number) : null;
        list.push({
          at: time ? at(day, time[0], time[1]) - 30 * 60000 : at(day, 9),
          title: time ? fill(t.planSoon, { time: item.time }) : t.planToday,
          text: [item.title, item.place].filter(Boolean).join(" · "),
          open: "planning"
        });
      }
    }
  }
  if (prefs.flame) {
    // la flamme vit jusqu'à minuit du jour qui suit la dernière pesée ; un joker la sauve tout seul
    const streak = computeStreak(DB.getWeightLog());
    if (streak.current > 0 && !streak.jokers) {
      list.push({ at: at(plusDays(streak.doneToday ? 1 : 0), 20), title: fill(t.flameTitle, { n: streak.current }), text: t.flameText, open: "flame" });
    }
  }
  if (prefs.bilan && DB.getSessionLogs().length) {
    const { day, hour } = bilanPrefs(DB.getProfile());
    for (let i = 0, found = 0; i < 15 && found < 2; i++) {
      const date = plusDays(i);
      const when = at(date, hour);
      if (date.getDay() !== day || when <= now) continue;
      list.push({ at: when, title: t.bilanTitle, text: t.bilanText, open: "bilan" });
      found++;
    }
  }
  return list.filter(item => item.at > now + 30000).sort((a, b) => a.at - b.at).slice(0, 40);
}

/* ─── Le widget de l'écran d'accueil (hors séance) ─── */
const dayAt = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
/** Prochaine séance du planning, dite depuis le jour `from` (0 : aujourd'hui, 1 : demain) */
function nextPlanText(from, now) {
  const t = T();
  for (let i = from; i < from + 8; i++) {
    const day = dayAt(i);
    const items = itemsOn(localDayKey(day))
      .filter(item => item.kind !== "legacy" && !(item.kind === "shared" && item.raw?.answers?.[Social.uid] === "no"))
      .filter(item => {
        if (i > 0) return true;
        const time = /^\d{1,2}:\d{2}$/.test(item.time || "") ? item.time.split(":").map(Number) : null;
        return !time || at(day, time[0], time[1]) > now;
      })
      .sort((a, b) => String(a.time || "99").localeCompare(String(b.time || "99")));
    const item = items[0];
    if (!item) continue;
    const when = i === from ? t.wToday : i === from + 1 ? t.wTomorrow
      : new Intl.DateTimeFormat(i18n.getLocale(), { weekday: "short" }).format(day);
    return `${item.title || ""} · ${when}${item.time ? ` ${item.time}` : ""}`.replace(/^ · /, "");
  }
  return "";
}

export function buildWidget(now = Date.now()) {
  const t = T();
  const streak = computeStreak(DB.getWeightLog());
  const n = streak.current;
  const keep = n > 0 ? t.wWeighKeep : t.wWeighStart;
  const week = DB.getSessionLogs().filter(log => weekKey(Number(log.date)) === weekKey(now)).length;
  return {
    day: localDayKey(now),
    flame: String(n),
    flameLabel: n === 0 ? t.wFlame0 : n === 1 ? t.wFlame1 : t.wFlame,
    status: streak.doneToday ? t.wWeighed : keep,
    // appli pas rouverte depuis minuit : la pesée du jour reste à faire
    stale: n > 0 || streak.doneToday ? t.wWeighKeep : t.wWeighStart,
    next: nextPlanText(0, now),
    nextLater: nextPlanText(1, now),
    week: week === 0 ? t.wWeek0 : week === 1 ? t.wWeek1 : fill(t.wWeek, { n: week })
  };
}

let lastWidget = "";
function sendWidget() {
  const b = bridge();
  if (!b?.widget || !DB.currentUserId) return;
  let data;
  try { data = buildWidget(); } catch (err) { warn("widget")(err); return; }
  const key = JSON.stringify(data);
  if (key === lastWidget) return;
  lastWidget = key;
  b.widget(data)?.catch?.(err => { lastWidget = ""; warn("widget")(err); });
}

function sendReminders() {
  const b = bridge();
  if (!b?.reminders || !DB.currentUserId) return;
  let list;
  try { list = buildReminders(); } catch (err) { warn("rappels")(err); return; }
  const key = JSON.stringify(list);
  if (key === lastReminders) return;
  lastReminders = key;
  b.reminders(list)?.catch?.(err => { lastReminders = ""; warn("rappels")(err); });
}

/* ─── Réglages > Notifications ─── */
async function openSettings() {
  const b = bridge();
  if (!b?.notifications) return;
  const { sheet } = openSheet();
  const option = (prefs, key) => {
    const t = T();
    return `<button type="button" class="wz-option${prefs[key] ? " on" : ""}" data-nf="${key}" aria-pressed="${prefs[key]}">
      <span class="wz-option-l">${esc(t[key])}</span><span class="wz-option-d">${esc(t[`${key}D`])}</span>
    </button>`;
  };
  const draw = async () => {
    const t = T();
    const prefs = notifPrefs();
    let state = { granted: true };
    try { state = await b.notifications.status(); } catch (err) { warn("notifications")(err); }
    if (!sheet.isConnected) return;
    sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.title)}
      <p class="pt-text">${esc(t.intro)}</p>
      ${state?.granted ? "" : `<div class="nf-off"><p class="pt-text">${esc(t.off)}</p>
        <button type="button" class="btn btn-primary btn-grow" data-nf-allow>${esc(t.allow)}</button></div>`}
      <div class="wz-options">${["card", "rest", "plans", "flame", "bilan"].map(key => option(prefs, key)).join("")}</div>
    </div>`;
  };
  await draw();
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.addEventListener("click", async event => {
    if (event.target.closest("[data-nf-allow]")) {
      try { localStorage.setItem(ASKED_KEY, "1"); await b.notifications.ask(); } catch (err) { warn("notifications")(err); }
      await draw();
      return;
    }
    const opt = event.target.closest("[data-nf]");
    if (!opt) return;
    const prefs = notifPrefs();
    prefs[opt.dataset.nf] = !prefs[opt.dataset.nf];
    savePrefs(prefs);
    opt.classList.toggle("on", prefs[opt.dataset.nf]);
    opt.setAttribute("aria-pressed", String(prefs[opt.dataset.nf]));
    lastCard = "";        // la carte se redessine au prochain changement
    Phone.refresh();
  });
  // retour des réglages d'Android : l'état des notifications a pu changer
  const onVisible = () => { if (!sheet.isConnected) { document.removeEventListener("visibilitychange", onVisible); return; } if (document.visibilityState === "visible") draw(); };
  document.addEventListener("visibilitychange", onVisible);
}
