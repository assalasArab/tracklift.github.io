/* ═══════════════════════════════════════════════════════════
   Pas et kcal venus d'ailleurs (sans Firebase ni écran) :
   lire un nombre écrit par le Raccourci iPhone, et décider ce qui change dans le jour.
   ═══════════════════════════════════════════════════════════ */

export const MAX_STEPS = 200000;
export const MAX_KCAL = 20000;
export const MAX_SLEEP = 1440;

/** « 8 123 », « 2 145,6 », « 1,234.5 » → nombre (l'iPhone écrit selon la langue du téléphone) */
function toNumber(raw, kind) {
  const text = raw.replace(/[\s  '’]/g, "").replace(/[.,]+$/, "");
  const seps = text.match(/[.,]/g) || [];
  if (!seps.length) return Number(text);
  const last = Math.max(text.lastIndexOf(","), text.lastIndexOf("."));
  const asInteger = Number(text.replace(/[.,]/g, ""));
  if (new Set(seps).size === 2) return Number(`${text.slice(0, last).replace(/[.,]/g, "")}.${text.slice(last + 1)}`);
  if (seps.length > 1) return asInteger; // 1.234.567
  if (text.length - last - 1 === 3) {
    // « 8,123 » : milliers pour des pas ; pour des kcal, seulement si ça ressemble à une journée
    if (kind === "steps" || (asInteger >= 500 && asInteger <= 9999)) return asInteger;
  }
  return Number(text.replace(",", "."));
}

/** Texte déposé par le Raccourci (une valeur par ligne, additionnées) → entier, ou null */
export function parseAmount(text, kind) {
  let total = 0;
  let found = false;
  for (const line of String(text ?? "").split(/[\r\n|;]+/)) {
    const match = /\d[\d\s  '’.,]*/.exec(line);
    const value = match ? toNumber(match[0], kind) : NaN;
    if (!Number.isFinite(value)) continue;
    total += value;
    found = true;
  }
  const rounded = Math.round(total);
  return found && rounded <= (kind === "steps" ? MAX_STEPS : MAX_KCAL) ? rounded : null;
}

/** La nuit en minutes : « 7,5 » ou « 7 h 30 » (heures), « 450 » (minutes), « 27000 » (secondes) ; null sinon */
export function parseSleep(text) {
  const raw = String(text ?? "").trim();
  if (!raw) return null;
  const hm = /(\d{1,2})\s*(?:h|:)\s*(\d{1,2})?/i.exec(raw);
  let minutes;
  if (hm) minutes = Number(hm[1]) * 60 + Number(hm[2] || 0);
  else {
    const match = /\d[\d\s  '’.,]*/.exec(raw);
    const value = match ? toNumber(match[0], "sleep") : NaN;
    if (!Number.isFinite(value)) return null;
    minutes = value <= 24 ? value * 60 : value <= MAX_SLEEP ? value : value / 60;
  }
  minutes = Math.round(minutes);
  return minutes > 0 && minutes <= MAX_SLEEP ? minutes : null;
}

/**
 * Ce qui change dans le jour, ou null.
 * - les pas d'un jour ne font que monter (un deuxième téléphone resté sur la table ne les fait pas baisser) ;
 * - des kcal tapées à la main ne sont jamais remplacées ;
 * - une pesée déjà notée n'est jamais remplacée par la balance.
 */
export function autoPatch(day, { steps, kcal, sleep, weight, weighedAt } = {}) {
  const patch = {};
  // une pesée de balance remplit le jour seulement s'il n'y en a pas déjà une
  const w = Math.round(Number(weight) * 10) / 10;
  if (day?.weight == null && w >= 20 && w <= 300) {
    patch.weight = w;
    const at = Math.round(Number(weighedAt));
    if (at > 0) patch.weighedAt = at;
  }
  const s = Math.round(Number(steps));
  if (s > 0 && s <= MAX_STEPS && s > (day?.steps || 0)) patch.steps = s;
  const k = Math.round(Number(kcal));
  const typed = day?.kcal != null && !day.kcalAuto;
  if (k > 0 && k <= MAX_KCAL && !typed && day?.kcal !== k) {
    patch.kcal = k;
    patch.kcalAuto = true;
  }
  // la nuit tapée à la main n'est jamais remplacée
  const z = Math.round(Number(sleep));
  const sleepTyped = day?.sleep != null && !day.sleepAuto;
  if (z > 0 && z <= MAX_SLEEP && !sleepTyped && day?.sleep !== z) {
    patch.sleep = z;
    patch.sleepAuto = true;
  }
  return Object.keys(patch).length ? patch : null;
}
