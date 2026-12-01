/* ═══════════════════════════════════════════════════════════
   Pas et kcal venus d'ailleurs (sans Firebase ni écran) :
   lire un nombre écrit par le Raccourci iPhone, et décider ce qui change dans le jour.
   ═══════════════════════════════════════════════════════════ */

export const MAX_STEPS = 200000;
export const MAX_KCAL = 20000;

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

/**
 * Ce qui change dans le jour, ou null.
 * - les pas d'un jour ne font que monter (un deuxième téléphone resté sur la table ne les fait pas baisser) ;
 * - des kcal tapées à la main ne sont jamais remplacées.
 */
export function autoPatch(day, { steps, kcal } = {}) {
  const patch = {};
  const s = Math.round(Number(steps));
  if (s > 0 && s <= MAX_STEPS && s > (day?.steps || 0)) patch.steps = s;
  const k = Math.round(Number(kcal));
  const typed = day?.kcal != null && !day.kcalAuto;
  if (k > 0 && k <= MAX_KCAL && !typed && day?.kcal !== k) {
    patch.kcal = k;
    patch.kcalAuto = true;
  }
  return Object.keys(patch).length ? patch : null;
}
