/* ═══════════════════════════════════════════════════════════
   « Ton année » : un résumé en pages, du 20 décembre au 31 janvier.
   Calculé dans le téléphone depuis l'historique ; jamais de poids du corps dedans.
   ═══════════════════════════════════════════════════════════ */
import { DB } from "./db.js?v=20261202g";
import { i18n } from "./i18n.js?v=20261202g";
import { Shop } from "./shop.js?v=20261202g";
import { levelOf } from "./rpg.js?v=20261202g";
import { computeStreak } from "./streak.js?v=20261202g";
import { digest, recordsBetween, doneSets } from "./history.js?v=20261202g";
import { heroSummary, headHtml } from "./avatar3-ui.js?v=20261202g";
import { className } from "./rpg.js?v=20261202g";
import { openShareCard } from "./share-card.js?v=20261202g";
import { openSheet, esc, Bridge, reducedMotion } from "./potes-ui.js?v=20261202g";

const TEXT = {
  fr: {
    line: "Ton année {y} est prête", lineSub: "Séances, kilos, records… en images", title: "Ton année {y}", hello: "Voilà ce que tu as fait cette année.", start: "C'est parti", next: "Suivant", back: "Retour", close: "Fermer", page: "Page {n} sur {all}",
    sessions: "séances", session: "séance", hours: "{n} h à la salle", day: "Ton jour préféré : le {day}", sets: "{n} séries validées",
    kilos: "kilos soulevés", like: "C'est comme {n} {thing}.", things: [["éléphants", "éléphant", 6000], ["voitures", "voiture", 1200], ["pianos", "piano", 400], ["pandas", "panda", 100]], best: "Ta plus grosse séance : {n} kg",
    fav: "Ton exercice de l'année", favSets: "{n} séries", variety: "{n} exercices différents essayés",
    records: "records battus", record: "record battu", top: "Le plus gros bond : {name}, +{n} kg", noRecord: "Pas de record cette année : le premier t'attend.",
    streak: "jours de pesée d'affilée", weighs: "{n} pesées en tout",
    hero: "Niveau {n}", heroSub: "Ton héros finit l'année en {cls}.", heroSub0: "Ton héros finit l'année prêt pour la suite.", share: "Partager mon année", shareSub: "Mon année à la salle", perfect: "{n} jours parfaits (pesée et séance)",
    cardTop: "Mes plus gros records"
  },
  en: {
    line: "Your {y} is ready", lineSub: "Workouts, kilos, records… in pictures", title: "Your {y}", hello: "Here is what you did this year.", start: "Let's go", next: "Next", back: "Back", close: "Close", page: "Page {n} of {all}",
    sessions: "workouts", session: "workout", hours: "{n} h at the gym", day: "Your favourite day: {day}", sets: "{n} sets done",
    kilos: "kilos lifted", like: "That is {n} {thing}.", things: [["elephants", "elephant", 6000], ["cars", "car", 1200], ["pianos", "piano", 400], ["pandas", "panda", 100]], best: "Your biggest workout: {n} kg",
    fav: "Your exercise of the year", favSets: "{n} sets", variety: "{n} different exercises tried",
    records: "records beaten", record: "record beaten", top: "Biggest jump: {name}, +{n} kg", noRecord: "No record this year: the first one awaits.",
    streak: "weigh-in days in a row", weighs: "{n} weigh-ins in all",
    hero: "Level {n}", heroSub: "Your hero ends the year as: {cls}.", heroSub0: "Your hero ends the year ready for more.", share: "Share my year", shareSub: "My year at the gym", perfect: "{n} perfect days (weigh-in and workout)",
    cardTop: "My biggest records"
  }
};
const lang = () => (i18n.getLanguage() === "en" ? "en" : "fr");
const T = () => TEXT[lang()];
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const num = (n, d = 0) => Number(n).toLocaleString(i18n.getLocale(), { maximumFractionDigits: d });

/** L'année à montrer en ce moment (20 décembre → 31 janvier), sinon null */
export function yearNow(now = Date.now()) {
  const d = new Date(now);
  if (d.getMonth() === 11 && d.getDate() >= 20) return d.getFullYear();
  if (d.getMonth() === 0) return d.getFullYear() - 1;
  return null;
}
export function yearStats(year) {
  const from = new Date(year, 0, 1).getTime(), to = new Date(year + 1, 0, 1).getTime();
  const all = DB.getSessionLogs(), weights = DB.getWeightLog().filter(w => w.date >= from && w.date < to);
  const d = digest(all.filter(log => log.date >= from && log.date < to), weights);
  const records = recordsBetween(all, from, to);
  const days = Array(7).fill(0);
  d.sessions.forEach(log => { days[new Date(log.date).getDay()] += 1; });
  const setsBy = new Map();
  for (const log of d.sessions) for (const ex of log.exercises || []) { const n = doneSets(ex).length; if (n) setsBy.set(ex.exerciseId, (setsBy.get(ex.exerciseId) || 0) + n); }
  const fav = [...setsBy.entries()].sort((a, b) => b[1] - a[1])[0] || null;
  // un seul record par exercice, le plus gros bond
  const byExercise = new Map();
  for (const r of records) if (!byExercise.has(r.exerciseId) || r.gain > byExercise.get(r.exerciseId).gain) byExercise.set(r.exerciseId, r);
  return { ...d, year, records: records.length, top: [...byExercise.values()].sort((a, b) => b.gain - a.gain).slice(0, 3), day: days.indexOf(Math.max(...days)), fav, streak: computeStreak(weights).best, weighs: d.weighed.size, level: levelOf(Shop.wallet().earned) };
}
export const yearReady = () => { const y = yearNow(); return y && DB.getSessionLogs().some(log => new Date(log.date).getFullYear() === y) ? y : null; };

export function renderYearLine(el, { onOpen } = {}) {
  if (!el) return;
  const y = yearReady();
  if (!y || DB.loadFailed || DB.getProfile()?.yearSeen === y) { el.innerHTML = ""; el.classList.add("hidden"); return; }
  const t = T();
  el.classList.remove("hidden");
  el.innerHTML = `<button type="button" class="pl-main" data-yr-open><img class="yr-icon" src="./assets/illustrations/intro-03-progres.webp" alt="" width="30" height="50"><span class="pl-text"><b>${esc(fill(t.line, { y }))}</b><br><span class="bl-sub">${esc(t.lineSub)}</span></span><span class="line-dot" aria-hidden="true"></span><svg class="pl-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
  el.querySelector("[data-yr-open]").addEventListener("click", () => onOpen?.());
}

export function openYear({ onChange } = {}) {
  const year = yearReady();
  if (!year) return;
  const t = T(), s = yearStats(year);
  const big = (value, label) => `<p class="yr-big">${value}</p><p class="yr-label">${esc(label)}</p>`;
  const line = text => `<p class="yr-line">${esc(text)}</p>`;
  const thing = t.things.find(x => s.volume >= x[2] * 2) || t.things[t.things.length - 1];
  const count = Math.max(1, Math.round(s.volume / thing[2]));
  const dayName = new Date(2026, 10, 1 + s.day).toLocaleDateString(i18n.getLocale(), { weekday: "long" }); // le 1er novembre 2026 est un dimanche
  const hero = heroSummary();
  const cls = hero.cls && hero.cls !== "novice" ? className(hero.cls, lang()) : "";
  const pages = [
    `<div class="yr-head">${headHtml(150)}</div><h2 id="yr-title" class="yr-title" tabindex="-1">${esc(fill(t.title, { y: year }))}</h2>${line(t.hello)}`,
    big(num(s.sessions.length), s.sessions.length > 1 ? t.sessions : t.session) + line(fill(t.hours, { n: num(s.minutes / 60) })) + (s.sessions.length > 2 ? line(fill(t.day, { day: dayName })) : "") + line(fill(t.sets, { n: num(s.sets) })),
    s.volume > 0 ? big(num(s.volume), t.kilos) + line(fill(t.like, { n: num(count), thing: count > 1 ? thing[0] : thing[1] })) + line(fill(t.best, { n: num(s.bestVolume) })) : "",
    s.fav ? `<p class="yr-label">${esc(t.fav)}</p><p class="yr-name">${esc(Bridge.nameOf?.(s.fav[0]) || s.fav[0])}</p>` + line(fill(t.favSets, { n: num(s.fav[1]) })) + line(fill(t.variety, { n: num(s.exercises.size) })) : "",
    big(num(s.records), s.records > 1 ? t.records : t.record) + line(s.top[0] ? fill(t.top, { name: Bridge.nameOf?.(s.top[0].exerciseId) || "", n: num(s.top[0].gain, 1) }) : t.noRecord),
    s.streak ? big(num(s.streak), t.streak) + line(fill(t.weighs, { n: num(s.weighs) })) + (s.perfect ? line(fill(t.perfect, { n: num(s.perfect) })) : "") : "",
    `<div class="yr-head">${headHtml(170)}</div><p class="yr-name">${esc(fill(t.hero, { n: s.level }))}</p>${line(cls ? fill(t.heroSub, { cls }) : t.heroSub0)}`
  ].filter(Boolean);
  let i = 0;
  const { sheet, close } = openSheet({ labelledBy: "yr-dialog", onClose: () => onChange?.() });
  sheet.classList.add("yr-sheet");
  if (DB.getProfile()?.yearSeen !== year) DB.updateProfile({ yearSeen: year });
  const draw = () => {
    const last = i === pages.length - 1;
    sheet.innerHTML = `<div class="yr-inner c${i % 4}${reducedMotion() ? "" : " is-in"}"><h1 id="yr-dialog" class="sr-only">${esc(fill(t.title, { y: year }))}</h1>
      <div class="yr-top"><div class="yr-dots" role="img" aria-label="${esc(fill(t.page, { n: i + 1, all: pages.length }))}">${pages.map((_, k) => `<i class="${k <= i ? "on" : ""}"></i>`).join("")}</div><button type="button" class="icon-btn" data-sheet-close aria-label="${esc(t.close)}">✕</button></div>
      <div class="yr-page" aria-live="polite">${pages[i]}</div>
      <div class="yr-nav">${last ? `<button type="button" class="btn btn-primary btn-block" data-yr="share">${esc(t.share)}</button><button type="button" class="btn btn-surface btn-block" data-sheet-close>${esc(t.close)}</button>`
        : `<button type="button" class="btn btn-primary btn-block" data-yr="next">${esc(i ? t.next : t.start)}</button>`}
        ${i ? `<button type="button" class="hero-other" data-yr="back">${esc(t.back)}</button>` : ""}</div></div>`;
    sheet.querySelector('[data-yr="next"], [data-yr="share"]')?.focus({ preventScroll: true });
  };
  draw();
  sheet.addEventListener("click", event => {
    const act = event.target.closest("[data-yr]")?.dataset.yr;
    if (act === "next") { i = Math.min(pages.length - 1, i + 1); draw(); }
    else if (act === "back") { i = Math.max(0, i - 1); draw(); }
    else if (act === "share") {
      close();
      openShareCard({
        sheetTitle: fill(t.title, { y: year }), sheetStep: t.shareSub, alt: fill(t.title, { y: year }), name: fill(t.title, { y: year }), sub: t.shareSub,
        stats: [{ value: num(s.sessions.length), label: s.sessions.length > 1 ? t.sessions : t.session }, { value: num(s.volume), unit: "kg", label: t.kilos }, { value: num(s.records), label: s.records > 1 ? t.records : t.record }, ...(s.streak ? [{ value: num(s.streak), label: t.streak }] : [])],
        listTitle: t.cardTop, list: s.top.map(r => ({ left: Bridge.nameOf?.(r.exerciseId) || "", right: `+${num(r.gain, 1)} kg` }))
      });
    }
  });
}
