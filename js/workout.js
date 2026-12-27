import { uid } from "./utils.js?v=20261227a";
import { getExerciseById } from "./exercises.js?v=20261227a";
import { planNext, repRangeFor, isTimedExercise } from "./progression.js?v=20261227a";
function getRestBase(exercise) {
  const focus = exercise?.muscle_focus;
  const type = exercise?.type;
  if (type === "legs") return 120;
  if (focus === "quadriceps" || focus === "dos") return 105;
  if (focus === "pectoraux" || focus === "epaules") return 90;
  if (focus === "triceps" || focus === "biceps") return 75;
  if (focus === "abdominaux") return 45;
  return 75;
}
/* Qui donne la fourchette de reps (profil de la personne), branché par app.js */
let profileSource = () => null;
export function setProfileSource(fn) { profileSource = typeof fn === "function" ? fn : () => null; }
/* ─── Série secondaire (baisse de charge) ───
   Juste après une série : environ 20 % de charge en moins, la moitié des répétitions visées,
   enchaînée sans repos. */
export function dropWeightFrom(weight) {
  const w = Number(weight) || 0;
  if (w <= 0) return 0;
  const step = w >= 20 ? 2.5 : 0.5;
  return Math.max(step, Math.floor((w * 0.8) / step) * step);
}
export const dropRepsFrom = reps => Math.max(3, Math.round((Number(reps) || 0) / 2));

/** Ordre dans lequel les exercices ont vraiment été faits (heure de leur première série faite ; sinon leur place)
    → Map(place dans la séance → rang 0, 1, 2…), seulement pour les exercices avec au moins une série faite */
/** Numéro affiché d'une série : les séries secondaires ne comptent pas (S1, Sec., Sec., S2…) */
export function setNumber(block, index) {
  return (block?.sets || []).slice(0, index + 1).filter(set => set.kind !== "drop").length;
}

export const workSetCount = block => (block?.sets || []).filter(set => set.kind !== "drop").length;

export function exerciseOrder(workout) {
  const started = (workout?.blocks || []).map((block, index) => {
    const times = block.sets.filter(set => set.status === "done").map(set => Number(set.at) || 0);
    return times.length ? { index, at: Math.min(...times) || Infinity } : null;
  }).filter(Boolean);
  started.sort((a, b) => (a.at - b.at) || (a.index - b.index));
  return new Map(started.map((item, rank) => [item.index, rank]));
}

/** Un enchaînement n'a de sens qu'entre deux exercices voisins */
function tidySupersets(workout) {
  const blocks = workout.blocks;
  blocks.forEach((block, i) => {
    if (block.superset && blocks[i - 1]?.superset !== block.superset && blocks[i + 1]?.superset !== block.superset) delete block.superset;
  });
}

/** Vue d'ensemble : retirer un exercice (jamais le dernier) ; la séance reprend au bon endroit */
export function removeBlock(workout, index) {
  const blocks = workout?.blocks;
  if (!blocks?.[index] || blocks.length < 2) return false;
  const current = blocks[workout.currentExerciseIndex] || null;
  blocks.splice(index, 1);
  tidySupersets(workout);
  delete workout.chain;
  if (current && blocks.includes(current)) workout.currentExerciseIndex = blocks.indexOf(current);
  else moveToNextPending(workout, index - 1);
  return true;
}

/** Vue d'ensemble : changer l'ordre des exercices ; l'exercice en cours reste celui en cours */
export function moveBlock(workout, from, to) {
  const blocks = workout?.blocks;
  if (!blocks?.[from] || to < 0 || to >= blocks.length || from === to) return false;
  const current = blocks[workout.currentExerciseIndex] || null;
  const [block] = blocks.splice(from, 1);
  blocks.splice(to, 0, block);
  tidySupersets(workout);
  if (current) workout.currentExerciseIndex = blocks.indexOf(current);
  return true;
}

/** La dernière série validée ou passée, la plus récente : { b, s, at, group } (group : ses séries validées
    ou passées au même moment, séries secondaires comprises), sinon null */
export function lastStep(workout) {
  const blocks = workout?.blocks || [];
  let best = null;
  blocks.forEach((block, b) => block.sets.forEach((set, s) => {
    if (set.status !== "pending" && Number(set.at) > 0 && (!best || set.at > best.at)) best = { b, s, at: set.at };
  }));
  if (best) {
    const sets = blocks[best.b].sets;
    const group = sets.map((set, s) => (set.at === best.at && set.status !== "pending" ? s : -1)).filter(s => s >= 0);
    return { ...best, s: group[0], group };
  }
  // séance commencée avant cette version (pas d'heure) : la série juste avant celle en cours
  let b = Math.min(workout.currentExerciseIndex, blocks.length - 1);
  let s = workout.currentExerciseIndex >= blocks.length ? (blocks[b]?.sets.length || 0) : workout.currentSetIndex;
  while (b >= 0) {
    for (let i = s - 1; i >= 0; i--) if (blocks[b].sets[i].status !== "pending") return { b, s: i, at: 0, group: [i] };
    b -= 1;
    s = blocks[b]?.sets.length || 0;
  }
  return null;
}

/** « Revenir à la série précédente » : la dernière série validée ou passée redevient la série en cours,
    avec ce qui avait été noté (reps, poids, difficulté) pour le corriger, la refaire ou la passer.
    Les séries secondaires validées avec elle reviennent dans son panneau. Peut se répéter série après série. */
export function stepBack(workout) {
  const blocks = workout?.blocks || [];
  const best = lastStep(workout);
  if (!best) return null;
  const block = blocks[best.b];
  const group = best.group.map(s => block.sets[s]);
  // séries secondaires ajoutées avec elle : retirées de la liste, remises dans le panneau
  const extras = group.filter((set, i) => i > 0 && set.kind === "drop" && set.added && set.status === "done");
  // difficulté notée (reps faciles) → rep où c'est devenu dur, comme sur la jauge (0 = facile jusqu'au bout)
  const hardOf = set => (Number.isFinite(set.easy) ? (set.easy >= (Number(set.reps) || 0) ? 0 : set.easy + 1) : null);
  const bonus = extras.map(set => ({ reps: Number(set.reps) || 0, weight: Number(set.weight) || 0, ...(hardOf(set) != null ? { hard: hardOf(set) } : {}) }));
  block.sets = block.sets.filter(set => !extras.includes(set));
  let first = -1;
  for (const set of group) {
    if (extras.includes(set)) continue;
    if (set.status === "done") {
      set.draft = { reps: Number(set.reps) || 0, weight: Number(set.weight) || 0 };
      if (hardOf(set) != null) set.hard = hardOf(set);
    }
    set.status = "pending";
    delete set.at;
    delete set.easy;
    if (first < 0) first = block.sets.indexOf(set);
  }
  if (bonus.length && first >= 0) block.sets[first].bonus = bonus;
  delete workout.chain;
  delete workout.endAsked;
  workout.currentExerciseIndex = best.b;
  workout.currentSetIndex = Math.max(0, first);
  return { block: best.b, set: workout.currentSetIndex };
}

/** Série secondaire notée en même temps que la série en cours : ajoutée, déjà faite, juste après elle */
export function addDoneDropSet(workout, blockIndex, afterIndex, { weight, reps, easy, at } = {}) {
  const block = workout?.blocks?.[blockIndex];
  const r = Math.max(0, Math.round(Number(reps) || 0));
  if (!block?.sets?.[afterIndex] || !r) return null;
  const set = { targetReps: r, reps: r, weight: Math.max(0, Number(weight) || 0), status: "done", kind: "drop", added: true, at: Number(at) || Date.now() };
  if (Number.isFinite(easy)) set.easy = Math.max(0, Math.min(r, Math.round(easy)));
  block.sets.splice(afterIndex + 1, 0, set);
  // la série en cours glisse d'un cran si elle était après
  if (workout.currentExerciseIndex === blockIndex && workout.currentSetIndex > afterIndex) workout.currentSetIndex += 1;
  return set;
}

/** Séries secondaires prévues dans le programme (plan.drops) : placées après la dernière série de travail */
function applyPlannedDrops(sets, planned) {
  const count = Number(planned?.drops);
  if (!Number.isFinite(count) || planned?.drops == null) return sets;
  const base = sets.filter(set => set.kind !== "drop");
  const lastWork = [...base].reverse().find(set => set.kind !== "warmup");
  if (!lastWork || !(Number(lastWork.weight) > 0)) return base;
  // baisses déjà proposées (charge suivie si la série de travail a monté)
  const previousDrops = sets.filter(set => set.kind === "drop");
  const drops = [];
  let from = lastWork;
  for (let i = 0; i < Math.min(5, Math.max(0, Math.round(count))); i++) {
    const before = previousDrops[i];
    const weight = before && Number(before.weight) > 0 ? Number(before.weight) : dropWeightFrom(from.weight);
    const reps = before ? Number(before.reps) || dropRepsFrom(lastWork.targetReps) : dropRepsFrom(lastWork.targetReps);
    const set = { targetReps: reps, reps, weight, status: "pending", kind: "drop" };
    drops.push(set);
    from = set;
  }
  return [...base, ...drops];
}

/** Séries proposées pour un exercice + la phrase qui explique pourquoi (advice) et la fourchette de reps */
function suggestBlock(exercise, sessionLogs, context, planned, position = null) {
  const range = repRangeFor({ profile: profileSource(), planned });
  const history = findExerciseHistory(exercise?.id, sessionLogs, context, 8);
  // les séries ajoutées pendant une séance (série oubliée, série secondaire en plus) ne deviennent pas la règle
  const usable = history.length && (history[0].ex.sets || []).some(item => !item.added);
  if (usable) {
    const { sets, advice } = planNext({ exercise, history, range, position });
    return { sets: applyPlannedDrops(sets, planned), advice, range };
  }
  return { sets: applyPlannedDrops(firstSets(exercise, planned, range), planned), advice: null, range };
}

/** Première fois : le programme, sinon un départ selon le muscle */
function firstSets(exercise, planned, range) {
  if (planned?.setList?.length) {
    // séries détaillées (import Notion) : chauffe, travail et baisses de charge
    return planned.setList.map(item => ({ targetReps: item.reps || planned.reps || 10, reps: item.reps || planned.reps || 10, weight: item.weight || 0, status: "pending", ...(item.kind && item.kind !== "work" ? { kind: item.kind } : {}) }));
  }
  if (planned) {
    return Array.from({ length: planned.sets || 3 }, () => ({ targetReps: planned.reps || 10, reps: planned.reps || 10, weight: planned.weight || 0, status: "pending" }));
  }
  const presetByFocus = { quadriceps: { sets: 4, reps: 8, weight: 20 }, pectoraux: { sets: 4, reps: 8, weight: 20 }, dos: { sets: 4, reps: 10, weight: 20 }, epaules: { sets: 3, reps: 12, weight: 10 }, triceps: { sets: 3, reps: 12, weight: 10 }, biceps: { sets: 3, reps: 12, weight: 10 }, ischio_jambiers: { sets: 4, reps: 10, weight: 20 }, fessiers: { sets: 4, reps: 10, weight: 20 }, abdominaux: { sets: 3, reps: 15, weight: 0 } };
  let preset = presetByFocus[exercise?.muscle_focus] || { sets: 3, reps: 10, weight: 10 };
  // fourchette choisie par la personne : on part du bas
  if (range?.from === "custom") preset = { ...preset, reps: range.min };
  // gainage et positions tenues : la « répétition » est une durée en secondes
  if (isTimedExercise(exercise)) preset = { sets: 3, reps: 30, weight: 0 };
  // poids du corps : pas de charge par défaut
  else if (exercise?.bodyweight) preset = { ...preset, weight: 0 };
  return Array.from({ length: preset.sets }, () => ({ targetReps: preset.reps, reps: preset.reps, weight: preset.weight, status: "pending" }));
}

/** Les dernières fois qu'un exercice a été fait (n au plus), avec leur date : d'abord dans CETTE séance */
export function findExerciseHistory(exerciseId, sessionLogs, context = null, n = 2) {
  const out = [];
  const name = String(context?.sessionName || "").trim().toLowerCase();
  const sameSession = log => name && String(log.sessionName || "").trim().toLowerCase() === name
    && (!context.programId || !log.programId || log.programId === context.programId);
  const take = filter => {
    for (const log of sessionLogs || []) {
      if (out.length >= n) return;
      if (!filter(log)) continue;
      const ex = (log.exercises || []).find(item => item.exerciseId === exerciseId);
      if (ex && !out.some(o => o.ex === ex)) out.push({ ex, date: Number(log.date) || 0 });
    }
  };
  take(sameSession);
  if (!out.length) take(() => true);
  return out;
}

/**
 * Dernière fois qu'un exercice a été fait. Avec context { sessionName, programId } :
 * d'abord la dernière fois dans CETTE séance (ex. Pec fly en Push ≠ Pec fly en Upper),
 * sinon la dernière fois tout court.
 */
export function findLatestExerciseLog(exerciseId, sessionLogs, context = null) {
  const pick = log => (log.exercises || []).find(item => item.exerciseId === exerciseId);
  const name = String(context?.sessionName || "").trim().toLowerCase();
  if (name) {
    const sameSession = log => String(log.sessionName || "").trim().toLowerCase() === name
      && (!context.programId || !log.programId || log.programId === context.programId);
    for (const log of sessionLogs || []) {
      if (!sameSession(log)) continue;
      const found = pick(log);
      if (found) return found;
    }
  }
  for (const log of sessionLogs || []) {
    const found = pick(log);
    if (found) return found;
  }
  return null;
}
export function buildWorkoutFromExercises({ sessionName, type, exerciseIds, exercises, sessionLogs, plan, programId = null }) {
  const orderedExercises = exerciseIds.map(id => getExerciseById(id, exercises)).filter(Boolean);
  const blocks = orderedExercises.map((exercise, position) => {
    const { sets, advice, range } = suggestBlock(exercise, sessionLogs, { sessionName, programId }, plan?.[exercise.id], position);
    return { exerciseId: exercise.id, restSeconds: getRestBase(exercise), sets, ...(advice ? { advice } : {}), range: { min: range.min, max: range.max } };
  });
  return { id: uid(), sessionName, type, mode: "guided", currentExerciseIndex: 0, currentSetIndex: 0, startedAt: Date.now(), blocks };
}
export function buildWorkoutFromRecentLog(log, exercises) { const exerciseIds = (log?.exercises || []).map(item => item.exerciseId); return buildWorkoutFromExercises({ sessionName: log?.sessionName || "seance", type: log?.type || "other", exerciseIds, exercises, sessionLogs: [log] }); }
export function getCurrentBlock(workout) { return workout?.blocks?.[workout.currentExerciseIndex] || null; }
export function getCurrentSet(workout) { const block = getCurrentBlock(workout); return block?.sets?.[workout.currentSetIndex] || null; }
export function isWorkoutComplete(workout) { return workout.currentExerciseIndex >= workout.blocks.length; }
const firstPendingSet = block => (block ? block.sets.findIndex(set => set.status === "pending") : -1);
/* Exercice suivant qui a encore des séries à faire : d'abord après l'exercice donné, puis depuis le début
   (on peut faire les exercices dans le désordre depuis la vue d'ensemble). Plus rien : la séance est finie. */
function moveToNextPending(workout, fromIndex) {
  const count = workout.blocks.length;
  for (let step = 1; step <= count; step += 1) {
    const index = (fromIndex + step) % count;
    const setIndex = firstPendingSet(workout.blocks[index]);
    if (setIndex >= 0) { workout.currentExerciseIndex = index; workout.currentSetIndex = setIndex; return; }
  }
  workout.currentExerciseIndex = count;
  workout.currentSetIndex = 0;
}
/** Exercice enchaîné avec celui-ci (deux exercices voisins qui partagent le même superset), sinon -1 */
export function supersetPartner(workout, index) {
  const block = workout?.blocks?.[index];
  if (!block?.superset) return -1;
  for (const other of [index + 1, index - 1]) if (workout.blocks[other]?.superset === block.superset) return other;
  return -1;
}
/** Enchaîner un exercice avec le suivant (ou les séparer s'ils l'étaient déjà) */
export function toggleSuperset(workout, index) {
  const a = workout?.blocks?.[index];
  const b = workout?.blocks?.[index + 1];
  if (!a || !b) return false;
  if (a.superset && a.superset === b.superset) { delete a.superset; delete b.superset; return false; }
  // chaque exercice ne fait partie que d'un seul enchaînement
  for (const block of [a, b]) {
    if (!block.superset) continue;
    const id = block.superset;
    workout.blocks.forEach(item => { if (item.superset === id) delete item.superset; });
  }
  const id = uid();
  a.superset = id;
  b.superset = id;
  return true;
}
function goNext(workout) {
  const block = getCurrentBlock(workout);
  if (!block) return;
  delete workout.chain;
  // enchaînement : une série de l'un, une série de l'autre ; le repos vient après le second
  const partner = supersetPartner(workout, workout.currentExerciseIndex);
  if (partner >= 0) {
    const partnerSet = firstPendingSet(workout.blocks[partner]);
    if (partnerSet >= 0) {
      if (partner > workout.currentExerciseIndex) workout.chain = true;
      workout.currentExerciseIndex = partner;
      workout.currentSetIndex = partnerSet;
      return;
    }
  }
  const nextSet = block.sets.findIndex((set, index) => index > workout.currentSetIndex && set.status === "pending");
  if (nextSet >= 0) { workout.currentSetIndex = nextSet; return; }
  moveToNextPending(workout, workout.currentExerciseIndex);
}
/** Vue d'ensemble : passer directement à un exercice qui a encore des séries à faire */
export function goToBlock(workout, blockIndex) {
  const setIndex = firstPendingSet(workout?.blocks?.[blockIndex]);
  if (setIndex < 0) return false;
  workout.currentExerciseIndex = blockIndex;
  workout.currentSetIndex = setIndex;
  return true;
}
/** Vue d'ensemble : faire quand même un exercice passé (ses séries passées redeviennent à faire) */
export function reopenBlock(workout, blockIndex) {
  const block = workout?.blocks?.[blockIndex];
  if (!block) return false;
  let reopened = false;
  for (const set of block.sets) if (set.status === "skipped") { set.status = "pending"; reopened = true; }
  return reopened && goToBlock(workout, blockIndex);
}
/** Vue d'ensemble : ajouter une série oubliée (déjà faite, copiée sur la dernière série faite) ; renvoie sa place */
export function addDoneSet(workout, blockIndex) {
  const block = workout?.blocks?.[blockIndex];
  if (!block) return -1;
  const done = block.sets.filter(set => set.status === "done");
  const model = done[done.length - 1] || block.sets[block.sets.length - 1] || {};
  const reps = Math.max(0, Number(model.reps ?? model.targetReps) || 0);
  let at = -1;
  block.sets.forEach((set, index) => { if (set.status === "done") at = index; });
  block.sets.splice(at + 1, 0, { targetReps: reps, reps, weight: Math.max(0, Number(model.weight) || 0), status: "done", added: true });
  // la série en cours glisse d'un cran si elle était après
  if (workout.currentExerciseIndex === blockIndex && workout.currentSetIndex >= at + 1) workout.currentSetIndex += 1;
  return at + 1;
}
/** Vue d'ensemble : corriger une série faite, ou valider une série passée par erreur */
export function updateSet(workout, blockIndex, setIndex, { reps, weight, markDone = false } = {}) {
  const set = workout?.blocks?.[blockIndex]?.sets?.[setIndex];
  if (!set) return null;
  if (set.status !== "done" && !(markDone && set.status === "skipped")) return null;
  if (reps != null) set.reps = Math.max(0, Number(reps) || 0);
  if (weight != null) set.weight = Math.max(0, Number(weight) || 0);
  if (markDone) set.status = "done";
  return set;
}
export function completeCurrentSet(workout, reps, weight) { const set = getCurrentSet(workout); if (!set) return workout; set.reps = Number(reps) || 0; set.weight = Number(weight) || 0; set.status = "done"; set.at = Date.now(); goNext(workout); return workout; }
export function skipCurrentSet(workout) { const set = getCurrentSet(workout); if (!set) return workout; set.status = "skipped"; set.at = Date.now(); goNext(workout); return workout; }
export function skipCurrentExercise(workout) { const block = getCurrentBlock(workout); if (!block) return workout; const at = Date.now(); block.sets.forEach(set => { if (set.status === "pending") { set.status = "skipped"; set.at = at; } }); moveToNextPending(workout, workout.currentExerciseIndex); return workout; }
export function replaceCurrentExercise(workout, newExerciseId, exercises, sessionLogs) { const nextExercise = getExerciseById(newExerciseId, exercises); const currentBlock = getCurrentBlock(workout); if (!nextExercise || !currentBlock) return workout; if (!currentBlock.added) { const planned = currentBlock.replacedFrom || currentBlock.exerciseId; if (planned === nextExercise.id) delete currentBlock.replacedFrom; else currentBlock.replacedFrom = planned; } currentBlock.exerciseId = nextExercise.id; currentBlock.restSeconds = getRestBase(nextExercise); const next = suggestBlock(nextExercise, sessionLogs, { sessionName: workout.sessionName, programId: workout.programId }); currentBlock.sets = next.sets; if (next.advice) currentBlock.advice = next.advice; else delete currentBlock.advice; currentBlock.range = { min: next.range.min, max: next.range.max }; delete currentBlock.form; workout.currentSetIndex = 0; return workout; }
export function buildSessionLogFromWorkout(workout, exercises, endedAt = Date.now()) {
  const order = exerciseOrder(workout);
  const completedExercises = workout.blocks.map((block, blockIndex) => { const exercise = getExerciseById(block.exerciseId, exercises); return { exerciseId: block.exerciseId, exerciseName: exercise?.name || "exercice", muscleFocus: exercise?.muscle_focus || "other", type: exercise?.type || "other", sets: block.sets.map(item => ({ reps: item.reps, weight: item.weight, targetReps: item.targetReps, status: item.status, ...(item.kind ? { kind: item.kind } : {}), ...(item.added ? { added: true } : {}), ...(Number.isFinite(item.easy) ? { easy: item.easy } : {}) })), restSeconds: block.restSeconds, ...(block.form === "ok" || block.form === "fix" ? { form: block.form } : {}), ...(block.added ? { added: true } : {}), ...(block.replacedFrom ? { replacedFrom: block.replacedFrom } : {}), ...(block.superset ? { superset: block.superset } : {}), ...(order.has(blockIndex) ? { pos: order.get(blockIndex), of: order.size } : {}) }; });
  return { id: uid(), workoutId: workout.id || null, sessionName: workout.sessionName, type: workout.type, programId: workout.programId || null, date: endedAt, durationMs: Math.max(0, endedAt - workout.startedAt), exercises: completedExercises };
}
/** Ajouter un exercice à la séance en cours, juste après l'exercice donné ; renvoie sa place */
export function addExercise(workout, exerciseId, exercises, sessionLogs, afterIndex = workout?.currentExerciseIndex) {
  const exercise = getExerciseById(exerciseId, exercises);
  if (!workout || !exercise) return -1;
  const at = Math.min(workout.blocks.length, Math.max(0, Number(afterIndex) + 1));
  const next = suggestBlock(exercise, sessionLogs, { sessionName: workout.sessionName, programId: workout.programId });
  const block = { exerciseId: exercise.id, restSeconds: getRestBase(exercise), sets: next.sets, ...(next.advice ? { advice: next.advice } : {}), range: { min: next.range.min, max: next.range.max }, added: true };
  workout.blocks.splice(at, 0, block);
  if (workout.currentExerciseIndex >= at && workout.currentExerciseIndex < workout.blocks.length - 1) workout.currentExerciseIndex += 1;
  // séance qui était finie : on enchaîne sur le nouvel exercice
  if (workout.currentExerciseIndex >= workout.blocks.length - 1 && firstPendingSet(getCurrentBlock(workout)) < 0) { workout.currentExerciseIndex = at; workout.currentSetIndex = 0; }
  return at;
}

/** Ce qui a changé par rapport au programme lors d'une séance : exercice remplacé, ajouté, séries en plus */
export function sessionChanges(log) {
  const out = [];
  (log?.exercises || []).forEach((ex, index) => {
    if (ex.added) out.push({ kind: "added", index, exerciseId: ex.exerciseId });
    else if (ex.replacedFrom) out.push({ kind: "replaced", index, exerciseId: ex.exerciseId, from: ex.replacedFrom });
    const extra = (ex.sets || []).filter(set => set.added && set.status === "done");
    if (!ex.added && extra.length) {
      out.push({ kind: "sets", index, exerciseId: ex.exerciseId, sets: extra.map(set => ({ reps: set.reps, weight: set.weight, ...(set.kind ? { kind: set.kind } : {}) })) });
    }
  });
  return out;
}

/** Reprendre des changements de la dernière fois dans la séance qui commence */
export function applyChanges(workout, changes, exercises, sessionLogs) {
  for (const change of changes) {
    if (change.kind === "replaced") {
      const index = workout.blocks.findIndex(block => block.exerciseId === change.from);
      if (index < 0) continue;
      const keep = workout.currentExerciseIndex;
      workout.currentExerciseIndex = index;
      replaceCurrentExercise(workout, change.exerciseId, exercises, sessionLogs);
      workout.currentExerciseIndex = keep;
      workout.currentSetIndex = 0;
    } else if (change.kind === "added") {
      addExercise(workout, change.exerciseId, exercises, sessionLogs, Math.min(change.index, workout.blocks.length) - 1);
      workout.currentExerciseIndex = 0;
      workout.currentSetIndex = 0;
    } else if (change.kind === "sets") {
      const block = workout.blocks.find(item => item.exerciseId === change.exerciseId);
      if (!block) continue;
      for (const set of change.sets) block.sets.push({ targetReps: set.reps, reps: set.reps, weight: set.weight, status: "pending", ...(set.kind ? { kind: set.kind } : {}), added: true });
    }
  }
  return workout;
}

/** Ressenti d'une série faite : reps faites avant que ça devienne dur (= reps : facile jusqu'au bout) */
export function setFeel(workout, blockIndex, setIndex, easy) {
  const set = workout?.blocks?.[blockIndex]?.sets?.[setIndex];
  if (!set || set.status !== "done") return false;
  if (easy == null) { delete set.easy; return true; }
  set.easy = Math.max(0, Math.min(Number(set.reps) || 0, Math.round(Number(easy) || 0)));
  return true;
}
/** Propreté du mouvement sur un exercice : "ok", "fix" (même charge la prochaine fois) ou rien */
export function setForm(workout, blockIndex, form) {
  const block = workout?.blocks?.[blockIndex];
  if (!block) return false;
  if (form === "ok" || form === "fix") block.form = form; else delete block.form;
  return true;
}
