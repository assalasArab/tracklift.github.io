/* ═══════════════════════════════════════════════════════════
   Petits calculs sur l'historique (sans écran ni Firebase) :
   utilisés par les quêtes, les trophées, les séries par muscle et « Ton année ».
   ═══════════════════════════════════════════════════════════ */
import { localKey } from "./streak.js?v=20261202k";
import { sessionDays } from "./flames.js?v=20261202k";
import { recordHistory } from "./social-stats.js?v=20261202k";

export const doneSets = ex => (ex?.sets || []).filter(set => set?.status === "done");
export const setsOf = log => (log?.exercises || []).reduce((n, ex) => n + doneSets(ex).length, 0);
export const volumeOf = log => (log?.exercises || []).reduce((sum, ex) => sum + doneSets(ex).reduce((s, set) => s + (Number(set.reps) || 0) * (Number(set.weight) || 0), 0), 0);
export const startOf = log => (Number(log?.date) || 0) - Math.max(0, Number(log?.durationMs) || 0);
/** Vraie séance : au moins 3 séries faites (comme pour les points spé) */
export const isSession = log => Number.isFinite(Number(log?.date)) && setsOf(log) >= 3;

/** Lundi de la semaine d'une date, à midi, décalé de « weeks » semaines */
export function mondayOf(date, weeks = 0) {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + weeks * 7);
  return d;
}
/** Les 7 clés AAAA-MM-JJ d'une semaine qui commence ce lundi */
export function weekKeys(monday) {
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(d.getDate() + i); return localKey(d); });
}

/** Tout ce qu'on sait d'une suite de séances et de pesées */
export function digest(logs, weightLog) {
  const sessions = (logs || []).filter(isSession);
  const weighed = new Set((weightLog || []).filter(w => Number(w?.weight)).map(w => localKey(w.date)));
  const trained = sessionDays(sessions);
  const names = new Map();
  for (const log of sessions) for (const ex of log.exercises || []) if (doneSets(ex).length) names.set(ex.exerciseId, (names.get(ex.exerciseId) || 0) + 1);
  return {
    sessions, weighed, trained,
    perfect: [...trained].filter(key => weighed.has(key)).length,
    sets: sessions.reduce((n, log) => n + setsOf(log), 0),
    volume: sessions.reduce((n, log) => n + volumeOf(log), 0),
    bestVolume: sessions.reduce((max, log) => Math.max(max, volumeOf(log)), 0),
    minutes: Math.round(sessions.reduce((n, log) => n + Math.min(6 * 3600000, Math.max(0, Number(log.durationMs) || 0)), 0) / 60000),
    exercises: names
  };
}

/** Records battus entre deux dates (comptés sur tout l'historique) */
export function recordsBetween(logs, from, to) {
  return recordHistory(logs || []).filter(r => r.date >= from && r.date < to);
}
