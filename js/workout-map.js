/* ═══════════════════════════════════════════════════════════
   Vue d'ensemble de la séance (« dézoomer ») : chaque exercice est
   une carte reliée à la suivante, avec ses séries en petits carrés.
   Toucher une carte montre ses séries : on corrige un poids ou des
   répétitions déjà validés, on valide une série passée par erreur,
   ou on passe directement à cet exercice.
   Glisser une carte vers la gauche la retire de la séance ; la poignée ⋮⋮ la déplace
   (doigt posé dessus, ou flèches du clavier) ; « + » en haut ajoute un exercice.
   ═══════════════════════════════════════════════════════════ */
import { i18n } from "./i18n.js?v=20261228b";
import { openLayer } from "./back.js?v=20261228b";

const t = (key, vars) => i18n.t(key, vars);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const kg = value => String(Number(value) || 0).replace(".", i18n.getLanguage() === "fr" ? "," : ".");
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const CHECK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>`;
const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>`;
const GRIP = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>`;
const BIN = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>`;
const PLUS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;

let map = null;

export const isWorkoutMapOpen = () => Boolean(map);

/**
 * opts : { container, layout, getWorkout(), exerciseOf(id) → { name, image, fallback, timed },
 *          onEdit(blockIndex, setIndex, patch), onAddSet(blockIndex) → setIndex, onAddExercise(), onSuperset(blockIndex),
 *          onJump(blockIndex), onReopen(blockIndex), onRemove(blockIndex), onMove(from, to),
 *          onDetails(exerciseId), onClose() }
 * Le minuteur de repos reste visible en bas de l'écran pendant la vue d'ensemble.
 */
export function openWorkoutMap(opts) {
  if (map) return;
  const workout = opts.getWorkout();
  if (!workout) return;
  const el = document.createElement("section");
  el.className = "wmap";
  el.setAttribute("aria-labelledby", "wmap-title");
  opts.container.appendChild(el);
  map = { el, opts, open: new Set([workout.blocks[workout.currentExerciseIndex]].filter(Boolean)) };
  // geste retour : ferme la vue d'ensemble
  map.layer = openLayer(() => closeWorkoutMap({ fromBack: true }));
  document.body.classList.add("workout-map-open");
  bind();
  render();
  // l'exercice en cours « rétrécit » et la séance entière apparaît
  const layout = opts.layout;
  const swap = () => { layout.hidden = true; layout.classList.remove("is-leaving"); };
  if (reducedMotion()) swap();
  else { layout.classList.add("is-leaving"); setTimeout(swap, 180); }
  window.scrollTo(0, 0);
  requestAnimationFrame(() => {
    el.querySelector(".wm-item.is-now")?.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
    el.querySelector("[data-wm-close]")?.focus({ preventScroll: true });
  });
}

/** silent : on quitte l'écran de séance, on range tout sans animation ni rappel */
export function closeWorkoutMap({ silent = false, fromBack = false } = {}) {
  if (!map) return;
  const { el, opts, layer } = map;
  map = null;
  if (!fromBack) layer?.done();
  document.body.classList.remove("workout-map-open");
  const layout = opts.layout;
  if (silent) {
    el.remove();
    layout.hidden = false;
    layout.classList.remove("is-leaving", "is-entering");
    return;
  }
  const done = () => {
    el.remove();
    layout.hidden = false;
    if (!reducedMotion()) {
      layout.classList.add("is-entering");
      setTimeout(() => layout.classList.remove("is-entering"), 260);
    }
    window.scrollTo(0, 0);
    opts.onClose?.();
  };
  if (reducedMotion()) done();
  else { el.classList.add("is-leaving"); setTimeout(done, 160); }
}

/** à appeler quand la séance change pendant que la vue est ouverte */
export function refreshWorkoutMap() { if (map) render(); }

function bind() {
  const { el } = map;
  el.addEventListener("click", event => {
    if (event.target.closest("[data-wm-close]")) return closeWorkoutMap();
    // un glissé vient de finir : ce n'est pas un appui
    if (map.swiped) { map.swiped = false; return; }
    const toggle = event.target.closest("[data-wm-toggle]");
    if (toggle) {
      const index = Number(toggle.dataset.wmToggle);
      const block = map.opts.getWorkout()?.blocks[index];
      if (map.open.has(block)) map.open.delete(block); else map.open.add(block);
      render();
      el.querySelector(`[data-wm-toggle="${index}"]`)?.focus({ preventScroll: true });
      return;
    }
    const jump = event.target.closest("[data-wm-jump]");
    if (jump) {
      const index = Number(jump.dataset.wmJump);
      const { opts } = map;
      closeWorkoutMap();
      opts.onJump?.(index);
      return;
    }
    const reopen = event.target.closest("[data-wm-reopen]");
    if (reopen) {
      const index = Number(reopen.dataset.wmReopen);
      const { opts } = map;
      closeWorkoutMap();
      opts.onReopen?.(index);
      return;
    }
    if (event.target.closest("[data-wm-addex]")) return map.opts.onAddExercise?.();
    const remove = event.target.closest("[data-wm-remove]");
    if (remove) return removeAt(Number(remove.dataset.wmRemove));
    const superset = event.target.closest("[data-wm-superset]");
    if (superset) {
      const b = Number(superset.dataset.wmSuperset);
      map.opts.onSuperset?.(b);
      const blocks = map.opts.getWorkout()?.blocks || [];
      [blocks[b], blocks[b + 1]].forEach(block => block && map.open.add(block));
      render();
      el.querySelector(`[data-wm-superset="${b}"]`)?.focus();
      return;
    }
    const addSet = event.target.closest("[data-wm-addset]");
    if (addSet) {
      const b = Number(addSet.dataset.wmAddset);
      const s = map.opts.onAddSet?.(b);
      if (s == null || s < 0) return;
      const block = map.opts.getWorkout()?.blocks[b];
      if (block) map.open.add(block);
      render();
      el.querySelector(`[data-wm-edit="${b}:${s}:reps"]`)?.focus();
      return;
    }
    const details = event.target.closest("[data-wm-details]");
    if (details) return map.opts.onDetails?.(details.dataset.wmDetails);
    const didIt = event.target.closest("[data-wm-didit]");
    if (didIt) {
      const [b, s] = didIt.dataset.wmDidit.split(":").map(Number);
      const set = map.opts.getWorkout()?.blocks[b]?.sets[s];
      if (!set) return;
      map.opts.onEdit?.(b, s, { markDone: true, reps: set.targetReps ?? set.reps, weight: set.weight });
      render();
      el.querySelector(`[data-wm-edit="${b}:${s}:reps"]`)?.focus();
    }
  });
  el.addEventListener("change", event => {
    const input = event.target.closest("[data-wm-edit]");
    if (!input) return;
    const [b, s, field] = input.dataset.wmEdit.split(":");
    const value = Number(String(input.value).replace(",", "."));
    if (!Number.isFinite(value) || value < 0) { render(); return; }
    map.opts.onEdit?.(Number(b), Number(s), { [field]: value });
    render();
  });
  // poignée au clavier : flèches haut / bas
  el.addEventListener("keydown", event => {
    const grip = event.target.closest("[data-wm-grip]");
    if (!grip || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
    event.preventDefault();
    const from = Number(grip.dataset.wmGrip);
    const to = from + (event.key === "ArrowUp" ? -1 : 1);
    if (!map.opts.onMove?.(from, to)) return;
    render();
    el.querySelector(`[data-wm-grip="${to}"]`)?.focus();
  });
  el.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    const grip = event.target.closest("[data-wm-grip]");
    if (grip) { startDrag(event, grip); return; }
    const head = event.target.closest(".wm-card-head");
    if (head) startSwipe(event, head);
  });
}

/** Retirer un exercice (glissé ou bouton) : la carte part vers la gauche, puis la liste se redessine */
function removeAt(index, card = null) {
  const workout = map.opts.getWorkout();
  if (!workout) return;
  const done = () => { if (map && map.opts.onRemove?.(index)) render(); else if (map) render(); };
  if (card && !reducedMotion()) {
    card.style.transition = "transform 180ms ease-in";
    card.style.transform = "translateX(-110%)";
    setTimeout(done, 170);
  } else done();
}

/** Glisser une carte vers la gauche : le fond rouge « Retirer » apparaît ; au-delà d'un tiers, l'exercice est retiré */
function startSwipe(event, head) {
  const item = head.closest(".wm-item");
  const card = item?.querySelector(".wm-card");
  if (!card || item.classList.contains("is-solo")) return;
  const x0 = event.clientX, y0 = event.clientY;
  let dx = 0, active = false;
  const move = e => {
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (!active) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { end(); return; }
      if (mx > -12 || Math.abs(mx) < Math.abs(my) * 1.5) return;
      active = true;
      item.classList.add("is-swiping");
      card.style.transition = "none";
    }
    dx = Math.min(0, mx);
    card.style.transform = `translateX(${dx}px)`;
    item.classList.toggle("is-armed", -dx > card.offsetWidth * 0.33);
  };
  const end = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
  };
  const back = () => {
    card.style.transition = "transform 200ms cubic-bezier(.2,.8,.2,1)";
    card.style.transform = "";
    item.classList.remove("is-swiping", "is-armed");
  };
  const up = () => {
    end();
    if (!active) return;
    map.swiped = true;
    setTimeout(() => { if (map) map.swiped = false; }, 400);
    if (-dx > card.offsetWidth * 0.33) removeAt(Number(item.dataset.wmIndex), card);
    else back();
  };
  const cancel = () => { end(); if (active) back(); };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
}

/** Poignée ⋮⋮ : la carte suit le doigt, les autres s'écartent ; au lâcher, l'exercice prend sa nouvelle place */
function startDrag(event, grip) {
  event.preventDefault();
  const item = grip.closest(".wm-item");
  const list = item?.parentElement;
  if (!item || !list) return;
  const items = [...list.children];
  const from = items.indexOf(item);
  const rects = items.map(li => li.getBoundingClientRect());
  const gap = items.length > 1 ? rects[1].top - rects[0].bottom : 0;
  const size = rects[from].height + gap;
  const y0 = event.clientY, scroll0 = window.scrollY;
  let to = from, lastY = event.clientY, raf = 0;
  item.classList.add("is-dragging");
  list.classList.add("is-sorting");
  try { grip.setPointerCapture(event.pointerId); } catch { /* pointeur déjà relâché */ }
  const place = () => {
    const dy = lastY - y0 + (window.scrollY - scroll0);
    item.style.transform = `translateY(${dy}px)`;
    // nouvelle place : le centre de la carte tenue passe le centre d'une voisine
    const center = rects[from].top + rects[from].height / 2 + dy - (window.scrollY - scroll0);
    to = from;
    // une voisine ouverte (haute) : pas besoin d'aller jusqu'à son milieu, entrer de 48 px suffit
    const shiftY = window.scrollY - scroll0;
    items.forEach((li, i) => {
      if (i === from) return;
      const top = rects[i].top - shiftY, bottom = rects[i].bottom - shiftY, mid = (top + bottom) / 2;
      if (i < from && center < Math.max(mid, bottom - 48)) to = Math.min(to, i);
      if (i > from && center > Math.min(mid, top + 48)) to = Math.max(to, i);
    });
    items.forEach((li, i) => {
      if (i === from) return;
      const shift = from < to && i > from && i <= to ? -size : to < from && i >= to && i < from ? size : 0;
      li.style.transform = shift ? `translateY(${shift}px)` : "";
    });
  };
  // près du haut ou du bas de l'écran : la page défile toute seule
  const edge = () => {
    const margin = 70;
    const speed = lastY < margin ? -(margin - lastY) / 4 : lastY > window.innerHeight - margin ? (lastY - (window.innerHeight - margin)) / 4 : 0;
    if (speed) { window.scrollBy(0, speed); place(); }
    raf = requestAnimationFrame(edge);
  };
  raf = requestAnimationFrame(edge);
  const move = e => { lastY = e.clientY; place(); };
  const finish = commit => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    items.forEach(li => { li.style.transform = ""; });
    item.classList.remove("is-dragging");
    list.classList.remove("is-sorting");
    if (commit && to !== from && map?.opts.onMove?.(from, to)) render();
  };
  const up = () => finish(true);
  const cancel = () => finish(false);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
}

function blockState(workout, block, index) {
  if (index === workout.currentExerciseIndex) return "now";
  const pending = block.sets.some(set => set.status === "pending");
  if (pending) return "next";
  return block.sets.some(set => set.status === "done") ? "done" : "skipped";
}

function render() {
  const workout = map.opts.getWorkout();
  if (!workout) { closeWorkoutMap(); return; }
  const total = workout.blocks.length;
  const finished = workout.blocks.filter(block => block.sets.every(set => set.status !== "pending")).length;
  const scroll = window.scrollY;
  map.el.innerHTML = `
    <div class="wm-head">
      <div>
        <h2 id="wmap-title" class="wm-title">${esc(t("wmTitle"))}</h2>
        <p class="wm-summary">${esc(workout.sessionName)} · ${esc(t("wmSummary", { done: finished, total }))}</p>
      </div>
      <div class="wm-head-actions">
        <button type="button" class="wm-add" data-wm-addex aria-label="${esc(t("wmAddExercise"))}">${PLUS}</button>
        <button type="button" class="btn btn-surface btn-sm wm-close" data-wm-close>${esc(t("wmBack"))}</button>
      </div>
    </div>
    <p class="wm-hint">${esc(t(total > 1 ? "wmHint" : "wmHintOne"))}</p>
    <ol class="wm-list">${workout.blocks.map((block, index) => card(workout, block, index)).join("")}</ol>
    <button type="button" class="btn btn-surface btn-block wm-addex" data-wm-addex>+ ${esc(t("wmAddExercise"))}</button>
    <p id="wmap-hint-keys" class="sr-only">${esc(t("wmMoveKeys"))}</p>`;
  window.scrollTo(0, scroll);
}

function card(workout, block, index) {
  const exercise = map.opts.exerciseOf(block.exerciseId) || { name: t("exerciseFallback"), timed: false };
  const state = blockState(workout, block, index);
  const open = map.open.has(block);
  const solo = workout.blocks.length < 2;
  // les séries secondaires font partie de leur série : on ne compte que les vraies séries
  const work = block.sets.filter(set => set.kind !== "drop");
  const doneSets = work.filter(set => set.status === "done").length;
  // commencé puis laissé de côté : « à finir » plutôt que « à venir »
  const tag = state === "next" && doneSets ? t("wmToFinish") : { now: t("wmNow"), next: t("wmUpNext"), done: t("wmDone"), skipped: t("wmSkippedExercise") }[state];
  const squares = block.sets.map((set, s) => {
    if (set.kind === "drop") return "";
    const isNow = state === "now" && s === workout.currentSetIndex;
    const cls = isNow ? "is-now" : set.status === "done" ? "is-done" : set.status === "skipped" ? "is-skipped" : "";
    return `<i class="wm-sq ${cls}">${work.indexOf(set) + 1}</i>`;
  }).join("");
  const count = work.length === 1 ? t("wmOneSet") : t("wmSetsCount", { count: work.length });
  const doneText = doneSets === 0 ? t("wmSetsDoneNone") : doneSets === 1 ? t("wmSetsDoneOne") : t("wmSetsDone", { count: doneSets });
  const meta = state === "next" || state === "now" ? `${count} · ${doneText}` : count;
  const marker = state === "done" ? CHECK : String(index + 1);
  // enchaîné avec le suivant (superset) : même identifiant que l'exercice voisin
  const chainedNext = Boolean(block.superset && workout.blocks[index + 1]?.superset === block.superset);
  const chainedPrev = Boolean(block.superset && workout.blocks[index - 1]?.superset === block.superset);
  /* toujours visible, sans ouvrir la carte : faire cet exercice avant les autres */
  const skippedSets = block.sets.some(set => set.status === "skipped");
  const quick = state === "next"
    ? `<div class="wm-quick"><button type="button" class="wm-now-btn" data-wm-jump="${index}" aria-label="${esc(t("wmGoHere"))} : ${esc(exercise.name)}">${PLAY}${esc(t("wmDoNow"))}</button></div>`
    : (state === "skipped" || state === "done") && skippedSets
      ? `<div class="wm-quick"><button type="button" class="wm-now-btn is-soft" data-wm-reopen="${index}">${PLAY}${esc(t(state === "done" ? "wmDoSkipped" : "wmDoAnyway"))}<span class="sr-only"> : ${esc(exercise.name)}</span></button></div>`
      : "";
  return `<li class="wm-item is-${state}${open ? " is-open" : ""}${chainedNext ? " is-chained" : ""}${chainedPrev ? " is-chained-prev" : ""}${solo ? " is-solo" : ""}" data-wm-index="${index}">
    ${solo ? "" : `<div class="wm-swipe-bg" aria-hidden="true">${BIN}<span>${esc(t("wmRemove"))}</span></div>`}
    <div class="wm-card">
      ${solo ? "" : `<button type="button" class="wm-grip" data-wm-grip="${index}" aria-label="${esc(t("wmMove", { name: exercise.name }))}" aria-describedby="wmap-hint-keys">${GRIP}</button>`}
      <button type="button" class="wm-card-head" data-wm-toggle="${index}" aria-expanded="${open}" aria-controls="wm-body-${index}">
        <span class="wm-marker" aria-hidden="true">${marker}</span>
        <span class="wm-card-text">
          <span class="wm-name">${esc(exercise.name)}</span>
          <span class="wm-meta"><span class="wm-tag">${esc(tag)}</span>${chainedNext || chainedPrev ? `<span class="wm-tag is-chain">${esc(t("wmChained"))}</span>` : ""}${esc(meta)}</span>
          <span class="wm-squares" aria-hidden="true">${squares}</span>
        </span>
      </button>
      ${quick}
      <div class="wm-body" id="wm-body-${index}"${open ? "" : " hidden"}>
        ${block.sets.map((set, s) => setRow(workout, state, index, set, s, exercise.timed)).join("")}
        <div class="wm-actions">
          ${state === "now" ? `<button type="button" class="btn btn-primary btn-sm" data-wm-close>${esc(t("wmContinue"))}</button>` : ""}
          <button type="button" class="btn btn-surface btn-sm" data-wm-addset="${index}">+ ${esc(t("wmAddSet"))}</button>
          ${index < workout.blocks.length - 1 ? `<button type="button" class="btn btn-surface btn-sm" data-wm-superset="${index}">${esc(t(chainedNext ? "wmUnchain" : "wmChain"))}</button>` : ""}
          <button type="button" class="btn btn-surface btn-sm" data-wm-details="${esc(block.exerciseId)}">${esc(t("wmDetails"))}</button>
          ${solo ? "" : `<button type="button" class="btn btn-surface btn-sm wm-remove" data-wm-remove="${index}">${esc(t("wmRemove"))}</button>`}
        </div>
      </div>
    </div>
  </li>`;
}

function setRow(workout, state, b, set, s, timed) {
  const n = workout.blocks[b].sets.slice(0, s + 1).filter(x => x.kind !== "drop").length;
  const label = `<span class="wm-set-n">${esc(set.kind === "drop" ? t("dropShort") : t("wmSetShort", { n }))}</span>`;
  const target = `${set.targetReps ?? set.reps}${timed ? " s" : ""}${Number(set.weight) ? ` × ${kg(set.weight)} kg` : ""}`;
  if (set.status === "done") {
    return `<div class="wm-set is-done">${label}
      <input class="input wm-input" type="number" inputmode="numeric" min="0" step="1" value="${esc(set.reps)}" data-wm-edit="${b}:${s}:reps" aria-label="${esc(t(timed ? "wmSecondsOf" : "wmRepsOf", { n }))}">
      <span class="wm-unit">${timed ? "s" : t("wmRepsUnit")}</span>
      <span class="wm-x" aria-hidden="true">×</span>
      <input class="input wm-input" type="number" inputmode="decimal" min="0" step="0.5" value="${esc(set.weight)}" data-wm-edit="${b}:${s}:weight" aria-label="${esc(t("wmWeightOf", { n }))}">
      <span class="wm-unit">kg</span>
      <span class="wm-check" aria-hidden="true">${CHECK}</span>
    </div>`;
  }
  if (set.status === "skipped") {
    return `<div class="wm-set is-skipped">${label}<span class="wm-set-text">${esc(t("wmSkipped"))}</span>
      <button type="button" class="wm-link" data-wm-didit="${b}:${s}">${esc(t("wmDidIt"))}</button></div>`;
  }
  const isNow = state === "now" && s === workout.currentSetIndex;
  return `<div class="wm-set${isNow ? " is-now" : ""}">${label}<span class="wm-set-text">${esc(isNow ? `${t("wmNow")} · ${t("wmTarget", { target })}` : t("wmTarget", { target }))}</span></div>`;
}
