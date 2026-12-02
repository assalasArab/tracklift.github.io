/* ═══════════════════════════════════════════════════════════
   Flamme de pesée : nombre de jours d'affilée avec un poids saisi.
   La série reste vivante jusqu'à minuit du jour suivant la dernière pesée.

   Jokers : un joker gagné tous les 10 jours de série (2 en réserve au plus).
   Une pesée oubliée en utilise un toute seule : la série continue, sans points pour ce jour.
   Rien n'est enregistré : tout est recalculé depuis les pesées (comme les points spé).
   Les jours oubliés avant JOKER_START ne sont pas rattrapés.
   ═══════════════════════════════════════════════════════════ */

export const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365];
export const JOKER_EVERY = 10;
export const JOKER_MAX = 2;
export const JOKER_START = "2026-12-03";

const two = n => String(n).padStart(2, "0");
export function localKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
const dayNumber = key => { const [y, m, d] = key.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
const keyOf = n => new Date(n * 86400000).toISOString().slice(0, 10);
const START = dayNumber(JOKER_START);

function shiftDay(date, offset) {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
}

/**
 * Suit les jours pesés dans l'ordre (clés AAAA-MM-JJ triées, sans doublon).
 * { days: [{ key, run }], saved: jours rattrapés par un joker, jokers: réserve après le dernier jour }
 */
export function walkStreak(keys) {
  let run = 0, prev = null, jokers = 0;
  const days = [], saved = [];
  for (const key of keys) {
    const n = dayNumber(key);
    const gap = prev === null ? 0 : n - prev - 1;
    if (prev === null) run = 1;
    else if (gap <= 0) run += 1;
    else if (gap <= jokers && prev + 1 >= START) {
      for (let i = 1; i <= gap; i++) saved.push(keyOf(prev + i));
      jokers -= gap;
      run += 1;
    } else run = 1;
    if (run % JOKER_EVERY === 0) jokers = Math.min(JOKER_MAX, jokers + 1);
    days.push({ key, run });
    prev = n;
  }
  return { days, saved, jokers };
}

/** Où en est la série aujourd'hui : { run, saved (jours rattrapés), jokers (réserve) } */
export function streakNow(walk, now = new Date()) {
  const last = walk.days[walk.days.length - 1];
  if (!last) return { run: 0, saved: walk.saved, jokers: walk.jokers };
  const from = dayNumber(last.key);
  const missed = dayNumber(localKey(now)) - from - 1;   // jours entièrement passés sans pesée (aujourd'hui n'est pas fini)
  if (missed <= 0) return { run: last.run, saved: walk.saved, jokers: walk.jokers };
  if (missed <= walk.jokers && from + 1 >= START) {
    const saved = Array.from({ length: missed }, (_, i) => keyOf(from + 1 + i));
    return { run: last.run, saved: [...walk.saved, ...saved], jokers: walk.jokers - missed };
  }
  return { run: 0, saved: walk.saved, jokers: walk.jokers };
}

/**
 * weightLog: [{ date, weight }] trié ou non.
 * { current, best, doneToday, atRisk, todayEntry, previousEntry, week: [{ date, done, joker, isToday }], next, jokers, savedYesterday }
 */
export function computeStreak(weightLog, now = new Date()) {
  const sorted = [...(weightLog || [])].sort((a, b) => a.date - b.date);
  const days = new Set(sorted.map(item => localKey(item.date)));
  const walk = walkStreak([...days].sort());
  const state = streakNow(walk, now);
  const doneToday = days.has(localKey(now));
  const current = state.run;
  const best = walk.days.reduce((max, day) => Math.max(max, day.run), 0);
  const saved = new Set(state.saved);

  const week = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDay(now, i - 6);
    const key = localKey(date);
    return { date, done: days.has(key), joker: current > 0 && saved.has(key), isToday: i === 6 };
  });

  const todayEntry = doneToday ? sorted.filter(item => localKey(item.date) === localKey(now)).pop() : null;
  const previousEntry = [...sorted].reverse().find(item => localKey(item.date) !== localKey(now)) || null;
  const next = STREAK_MILESTONES.find(m => m > current) || null;

  return {
    current, best, doneToday, atRisk: !doneToday && current > 0, todayEntry, previousEntry, week, next,
    jokers: state.jokers, savedYesterday: current > 0 && saved.has(localKey(shiftDay(now, -1)))
  };
}
