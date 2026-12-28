/* ═══════════════════════════════════════════════════════════
   Surcharge progressive : ce que la séance suivante propose pour un exercice.
   - Fourchette de reps : celle choisie dans Réglages (profile.repRange { min, max }),
     sinon la recommandée (reps du programme, sinon selon l'objectif).
   - On regarde toutes les séries de la dernière fois ENSEMBLE (pas série contre série) :
     haut de la fourchette partout (ou facile jusqu'au bout partout) → charge en plus, retour en bas ;
     dans la fourchette → même charge, quelques reps de plus là où c'était le plus faible ;
     sous la fourchette deux fois de suite → un peu moins lourd.
   - Ressenti : set.easy = reps faites avant que ça devienne dur (= reps : facile jusqu'au bout).
   - Propreté : exercice.form = "fix" → même charge, on soigne le mouvement avant de monter.
   ═══════════════════════════════════════════════════════════ */
import { i18n } from "./i18n.js?v=20261228a";

const DAY = 86400000;
export const BREAK_DAYS = 21;
export const REP_PRESETS = { force: { min: 3, max: 6 }, muscle: { min: 8, max: 12 }, endurance: { min: 12, max: 20 } };
const GOAL_RANGE = { force: { min: 4, max: 6 }, muscle: { min: 8, max: 12 }, seche: { min: 8, max: 12 }, forme: { min: 10, max: 15 } };

/** De combien monte le poids : selon ce qu'on soulève (relevé sur les séances : poulies surtout +2,5, haltères de 2 en 2) */
export function weightStep(exercise) {
  const kind = exercise?.equipment;
  if (kind === "halteres") return 2;
  if (kind === "kettlebell") return 4;
  if (kind === "machine") return 5;
  return 2.5;
}

/** Le pas de la salle de la personne : sa dernière hausse sur cet exercice, s'il y en a une raisonnable */
export function learnedStep(exercise, history) {
  const base = weightStep(exercise);
  const tops = (history || []).map(h => Math.max(0, ...workSets(h.ex).filter(s => s.status === "done").map(s => Number(s.weight) || 0)));
  for (let i = 0; i + 1 < tops.length; i++) {
    const diff = Math.round((tops[i] - tops[i + 1]) * 100) / 100;
    if (diff >= 0.5 && diff <= base * 2) return diff;
  }
  return base;
}

/** gainage, positions tenues : on compte des secondes, pas des répétitions */
export const isTimedExercise = exercise => exercise?.contraction_type === "isometrique";

const cleanRange = r => {
  const min = Math.round(Number(r?.min)), max = Math.round(Number(r?.max));
  if (!(min >= 1) || !(max >= min) || max > 50) return null;
  return { min, max };
};

/** La fourchette choisie par la personne (null = recommandée) */
export const customRange = profile => cleanRange(profile?.repRange);

/** Fourchette de reps d'un exercice : choisie, sinon programme, sinon objectif, sinon 8 à 12 */
export function repRangeFor({ profile, planned } = {}) {
  const own = customRange(profile);
  if (own) return { ...own, from: "custom" };
  const r = Math.round(Number(planned?.reps));
  if (r >= 1 && r <= 30) return { min: r, max: r + (r <= 6 ? 2 : r >= 12 ? 3 : 4), from: "program" };
  const goal = GOAL_RANGE[profile?.trainingProfile?.goal];
  return { ...(goal || REP_PRESETS.muscle), from: goal ? "goal" : "default" };
}

const roundTo = (value, step) => Math.max(0, Math.round(value / step) * step);
const kgText = v => String(Math.round(v * 100) / 100).replace(".", i18n.getLanguage() === "en" ? "." : ",");
const isWork = s => s && !s.added && s.kind !== "warmup" && s.kind !== "drop";
const workSets = ex => (ex?.sets || []).filter(isWork);
const dropFrom = w => {
  const step = w >= 20 ? 2.5 : 0.5;
  return w > 0 ? Math.max(step, Math.floor((w * 0.8) / step) * step) : 0;
};

/** La séance d'avant n'avait que des séries sous la fourchette, à la même charge ? */
function lowTwice(before, last, range) {
  const prev = workSets(before).filter(s => s.status === "done");
  if (!prev.length) return false;
  const lastTop = Math.max(...workSets(last).map(s => Number(s.weight) || 0));
  const prevTop = Math.max(...prev.map(s => Number(s.weight) || 0));
  return prevTop >= lastTop && prev.filter(s => (Number(s.reps) || 0) < range.min).length * 2 >= prev.length;
}

/** Ajoute `extra` reps aux séries les plus faibles d'abord, sans dépasser `cap` par série */
function spreadReps(targets, extra, cap) {
  const out = [...targets];
  for (let n = 0; n < extra; n++) {
    let pick = -1;
    out.forEach((v, i) => { if (v < cap && (pick < 0 || v < out[pick])) pick = i; });
    if (pick < 0) break;
    out[pick] += 1;
  }
  return out;
}

/**
 * Séries proposées à partir de l'historique de l'exercice.
 * history : [{ ex, date }] du plus récent au plus ancien (dans la même séance d'abord).
 * Renvoie { sets, advice } ; advice = { k, … } (voir adviceText), null s'il n'y a rien à dire.
 */
export function planNext({ exercise, history, range, position = null, now = Date.now() }) {
  const last = history?.[0]?.ex;
  const before = history?.[1]?.ex;
  const all = (last?.sets || []).filter(s => !s.added);
  const work = all.filter(isWork);
  const done = work.filter(s => s.status === "done");
  const timed = isTimedExercise(exercise);
  const step = learnedStep(exercise, history);
  const days = history?.[0]?.date ? Math.floor((now - history[0].date) / DAY) : 0;

  // ce qui a été fait (ou visé, pour une série passée) devient la base
  const base = work.map(s => ({
    weight: Number(s.weight) || 0,
    reps: Math.max(1, Number(s.status === "done" ? s.reps : (s.targetReps ?? s.reps)) || 1),
    kind: s.kind
  }));
  let weights = base.map(s => s.weight);
  let targets = base.map(s => s.reps);
  let advice = null;
  const loaded = weights.some(w => w > 0);
  const knownFeel = done.filter(s => Number.isFinite(Number(s.easy)) && s.easy != null);
  const allEasy = done.length > 0 && knownFeel.length === done.length && done.every(s => Number(s.easy) >= (Number(s.reps) || 0));
  const hardEarly = knownFeel.filter(s => Number(s.easy) < (Number(s.reps) || 0) * 0.6).length * 2 > Math.max(1, done.length);
  const everyDone = done.length === work.length && done.length > 0;

  if (!done.length) {
    // tout passé la dernière fois : on repropose pareil
    advice = null;
  } else if (days > BREAK_DAYS) {
    advice = { k: "break", d: days };
  } else if (last.form === "fix") {
    targets = base.map((s, i) => Math.max(s.reps, Number(work[i].targetReps) || 0));
    advice = { k: "form" };
  } else if (timed) {
    const reached = everyDone && done.every(s => (Number(s.reps) || 0) >= (Number(s.targetReps) || 0));
    if (reached && !hardEarly) {
      // +5 s sur la série la plus courte
      const low = base.reduce((m, s, i) => (s.reps < base[m].reps ? i : m), 0);
      targets = base.map((s, i) => s.reps + (i === low ? 5 : 0));
      advice = { k: "secs", n: 5 };
    } else advice = { k: hardEarly ? "hard" : "hold" };
  } else {
    const repsDone = done.map(s => Number(s.reps) || 0);
    // haut de la fourchette : en moyenne à 1 rep du haut, aucune série sous le milieu
    // (les reps baissent souvent de série en série : « le haut partout » n'arrive presque jamais)
    const mid = Math.ceil((range.min + range.max) / 2);
    const avg = repsDone.reduce((a, r) => a + r, 0) / Math.max(1, repsDone.length);
    const atTop = everyDone && avg >= range.max - 1 && repsDone.every(r => r >= mid);
    const easyEnough = everyDone && allEasy && repsDone.every(r => r >= range.min);
    const lowCount = repsDone.filter(r => r < range.min).length;
    // 1 rep de plus pour la séance, +1 par série facile jusqu'au bout, sur les séries les plus faibles
    const easyCount = knownFeel.filter(s => Number(s.easy) >= (Number(s.reps) || 0)).length;
    const moreReps = (cap, bw = false) => {
      const next = spreadReps(targets, Math.min(work.length, 1 + easyCount), cap);
      const added = next.reduce((a, v, i) => a + v - targets[i], 0);
      targets = next;
      return added > 0 ? { k: bw ? "repsBw" : "reps", n: added } : { k: "hold" };
    };
    if (!loaded) {
      // poids du corps : pas de fourchette, on gagne des reps tant que tout est fait
      advice = everyDone && !hardEarly ? moreReps(Infinity, true) : { k: hardEarly ? "hardBw" : "holdBw" };
    } else if (atTop || easyEnough) {
      weights = weights.map(w => (w > 0 ? roundTo(w + step, 0.25) : w));
      // après une hausse, on perd en général 1 ou 2 reps : on vise 2 de moins, jamais sous la fourchette
      targets = targets.map(r => Math.max(range.min, r - 2));
      advice = { k: atTop ? "up" : "upEasy", kg: step, lo: range.min, hi: range.max };
    } else if (lowCount * 2 >= done.length) {
      if (lowTwice(before, last, range)) {
        weights = weights.map(w => (w > 0 ? roundTo(w - step, 0.25) : w));
        targets = targets.map(() => range.min);
        advice = { k: "down", kg: step, lo: range.min };
      } else {
        targets = targets.map(r => Math.max(r, range.min));
        advice = { k: "low", lo: range.min };
      }
    } else if (hardEarly) {
      advice = { k: "hard" };
    } else {
      advice = moreReps(range.max);
    }
  }

  // fait bien plus tard dans la séance la dernière fois (au moins 2 exercices de plus avant lui) :
  // moins de reps, c'était la fatigue, pas un recul → jamais de charge en moins, on reprend la même
  const lateLast = last?.pos != null && Number.isFinite(Number(last.pos)) && Number.isFinite(position) && Number(last.pos) >= position + 2;
  if (lateLast && advice && ["down", "low", "hard"].includes(advice.k)) {
    if (advice.k === "down") weights = base.map(s => s.weight);
    targets = targets.map((r, i) => Math.max(r, base[i].reps, range.min));
    advice = { k: "late", n: Number(last.pos) + 1 };
  }

  // séries de travail, puis chauffe et baisses de charge à leur place d'origine
  const sets = [];
  let w = 0;
  let lastWork = null;
  for (const s of all) {
    if (s.kind === "warmup") {
      sets.push({ targetReps: s.targetReps || s.reps, reps: s.reps, weight: s.weight, status: "pending", kind: "warmup" });
    } else if (s.kind === "drop") {
      const changed = lastWork && lastWork.weight !== lastWork.before;
      const weight = changed ? dropFrom(lastWork.weight) : (Number(s.weight) || 0);
      sets.push({ targetReps: s.reps || s.targetReps, reps: s.reps || s.targetReps, weight, status: "pending", kind: "drop" });
      if (lastWork) lastWork = { weight, before: Number(s.weight) || 0 };
    } else {
      const target = targets[w];
      const weight = weights[w];
      sets.push({ targetReps: target, reps: target, weight, status: "pending" });
      lastWork = { weight, before: base[w].weight };
      w += 1;
    }
  }
  return { sets, advice };
}

/* ─── Textes ─── */
const TEXT = {
  fr: {
    up: "+{kg} kg : tu es en haut de ta fourchette ({lo} à {hi} reps). 1 ou 2 reps de moins, c'est normal.",
    upEasy: "+{kg} kg : c'était facile jusqu'au bout sur toutes les séries. 1 ou 2 reps de moins, c'est normal.",
    reps: "Même charge : vise {n} rep de plus sur l'ensemble de la séance.",
    repsN: "Même charge : vise {n} reps de plus sur l'ensemble de la séance.",
    repsBw: "Vise {n} rep de plus sur l'ensemble de la séance.",
    repsBwN: "Vise {n} reps de plus sur l'ensemble de la séance.",
    holdBw: "Mêmes reps : consolide.",
    hardBw: "Mêmes reps : c'est devenu dur tôt la dernière fois.",
    secs: "+{n} s sur la série la plus courte.",
    hold: "Même charge, mêmes reps : consolide.",
    hard: "Même charge, mêmes reps : c'est devenu dur tôt la dernière fois.",
    low: "Même charge : vise {lo} reps sur chaque série.",
    down: "−{kg} kg : deux séances de suite sous {lo} reps. On reconstruit.",
    late: "Même charge : la dernière fois il venait en {n}e position, la fatigue jouait. Cette fois il passe plus tôt.",
    form: "Même charge : on soigne le mouvement avant de monter.",
    break: "Reprise après {d} jours : même charge, mêmes reps.",
    range: "Fourchette {lo} à {hi} reps",
    feelQ: "À quelle rep c'est devenu dur ?",
    feelHint: "Glisse jusqu'à la rep où ça a commencé à piquer",
    feelAt: "Dur à partir de la rep {n}",
    feelEasy: "Facile jusqu'au bout",
    feelNotYet: "Pas encore noté : glisse ou touche le numéro de la rep",
    feelOptional: "touche la rep",
    feelAsk: "Dur à partir de quelle rep ?",
    feelSaved: "Ressenti noté",
    formQ: "Mouvement propre ?",
    formHint: "Sinon, on garde la charge la prochaine fois pour le soigner.",
    formOk: "Propre",
    formFix: "À améliorer",
    formSavedOk: "Noté : charge en plus la prochaine fois",
    formSavedFix: "Noté : même charge la prochaine fois",
    endTitle: "Avant de finir",
    endDone: "Terminer la séance",
    setting: "Fourchette de reps",
    settingRec: "Recommandée",
    title: "Ma fourchette de reps",
    intro: "Tant que tu n'es pas en haut de la fourchette sur la séance, la charge reste la même et TrackLift te fait gagner des reps. Quand c'est fait, la charge monte.",
    recDesc: "Celle de ton programme, sinon selon ton objectif",
    force: "Force", muscle: "Muscle", endurance: "Endurance", custom: "Perso",
    fromTo: "{lo} à {hi} reps", min: "Au moins", max: "Au plus", save: "Enregistrer", saved: "Fourchette enregistrée",
    bad: "Le maximum doit être au moins égal au minimum (1 à 50).",
    note: "Gainage et positions tenues : +5 s quand toutes les séries sont tenues."
  },
  en: {
    up: "+{kg} kg: you're at the top of your range ({lo} to {hi} reps). Losing 1 or 2 reps is normal.",
    upEasy: "+{kg} kg: it felt easy to the end on every set. Losing 1 or 2 reps is normal.",
    reps: "Same weight: aim for {n} more rep across the session.",
    repsN: "Same weight: aim for {n} more reps across the session.",
    repsBw: "Aim for {n} more rep across the session.",
    repsBwN: "Aim for {n} more reps across the session.",
    holdBw: "Same reps: consolidate.",
    hardBw: "Same reps: it got hard early last time.",
    secs: "+{n} s on the shortest set.",
    hold: "Same weight, same reps: consolidate.",
    hard: "Same weight, same reps: it got hard early last time.",
    low: "Same weight: aim for {lo} reps on each set.",
    down: "−{kg} kg: two sessions in a row under {lo} reps. Rebuilding.",
    late: "Same weight: last time it came in position {n}, fatigue played a part. This time it comes earlier.",
    form: "Same weight: clean up the movement before going up.",
    break: "Back after {d} days: same weight, same reps.",
    range: "Range {lo} to {hi} reps",
    feelQ: "At which rep did it get hard?",
    feelHint: "Slide to the rep where it started to burn",
    feelAt: "Hard from rep {n}",
    feelEasy: "Easy to the end",
    feelNotYet: "Not set yet: slide or tap the rep number",
    feelOptional: "tap the rep",
    feelAsk: "Hard from which rep?",
    feelSaved: "Feeling saved",
    formQ: "Clean movement?",
    formHint: "If not, the weight stays the same next time so you can clean it up.",
    formOk: "Clean",
    formFix: "Needs work",
    formSavedOk: "Saved: more weight next time",
    formSavedFix: "Saved: same weight next time",
    endTitle: "Before you finish",
    endDone: "Finish the session",
    setting: "Rep range",
    settingRec: "Recommended",
    title: "My rep range",
    intro: "Until you're at the top of the range over the session, the weight stays the same and TrackLift adds reps. Once you are, the weight goes up.",
    recDesc: "Your program's, otherwise based on your goal",
    force: "Strength", muscle: "Muscle", endurance: "Endurance", custom: "Custom",
    fromTo: "{lo} to {hi} reps", min: "At least", max: "At most", save: "Save", saved: "Range saved",
    bad: "The maximum must be at least the minimum (1 to 50).",
    note: "Planks and holds: +5 s once every set is held."
  }
};
const lang = () => (i18n.getLanguage() === "en" ? "en" : "fr");
export function px(key, vars = {}) {
  const s = TEXT[lang()][key] ?? TEXT.fr[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? (typeof vars[k] === "number" && k === "kg" ? kgText(vars[k]) : String(vars[k])) : ""));
}

/** La phrase affichée sous « la dernière fois » */
export function adviceText(advice) {
  if (!advice?.k) return "";
  if (advice.k === "reps" || advice.k === "repsBw") return px(advice.k + (advice.n > 1 ? "N" : ""), advice);
  return px(advice.k, advice);
}

/** Libellé de la jauge : v = reps faciles (0 → dur dès la 1re), v = reps → facile jusqu'au bout */
export function feelText(easy, reps) {
  if (easy == null) return px("feelHint");
  return easy >= reps ? px("feelEasy") : px("feelAt", { n: easy + 1 });
}

/** Les séries d'un exercice qu'on vient de finir mèneraient-elles à une charge en plus ? */
export function wouldGoUp({ exercise, block, range }) {
  if (!block || isTimedExercise(exercise)) return false;
  const { advice } = planNext({ exercise, history: [{ ex: { sets: block.sets }, date: Date.now() }], range });
  return advice?.k === "up" || advice?.k === "upEasy";
}
