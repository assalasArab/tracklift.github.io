/* ═══════════════════════════════════════════════════════════
   À la salle, pendant la séance :
   - les disques à mettre de chaque côté de la barre, sous le poids ;
   - une note par exercice (réglage du banc, prise…), réaffichée à chaque fois ;
   - l'écran reste allumé pendant la séance.
   Tout est rangé dans le profil : profile.gym { bars, plates, awake }
   et profile.exNotes { <exercice>: { text, at } }.
   ═══════════════════════════════════════════════════════════ */
import { DB } from "./db.js?v=20261202i";
import { i18n } from "./i18n.js?v=20261202i";
import { openSheet, sheetHead, esc } from "./potes-ui.js?v=20261202i";

const TEXT = {
  fr: {
    each: "De chaque côté : {list}", barOnly: "La barre seule ({kg} kg)", under: "Moins que la barre ({kg} kg)",
    missing: "il manque {kg} kg", change: "Barre et disques",
    setTitle: "Barre et disques", setStep: "Pour afficher quoi mettre de chaque côté",
    barOf: { barre: "Barre droite", barre_ez: "Barre EZ", smith: "Barre guidée (Smith)" },
    barHint: "0 kg : tu notes seulement les disques, sans compter la barre.",
    platesTitle: "Disques de ta salle", awakeTitle: "Écran allumé", awake: "Garder l'écran allumé pendant la séance",
    awakeNo: "Ton navigateur ne le permet pas.", done: "C'est bon",
    note: "Ajouter une note", noteTitle: "Note", noteHint: "Réglage du banc, prise, machine… Elle revient à chaque fois que tu fais cet exercice, et toi seul la vois.",
    notePh: "Banc cran 4, prise large", noteSave: "Enregistrer", noteDelete: "Effacer la note", noteLabel: "Note de l'exercice"
  },
  en: {
    each: "Each side: {list}", barOnly: "Just the bar ({kg} kg)", under: "Less than the bar ({kg} kg)",
    missing: "{kg} kg short", change: "Bar and plates",
    setTitle: "Bar and plates", setStep: "To show what to load on each side",
    barOf: { barre: "Straight bar", barre_ez: "EZ bar", smith: "Smith machine bar" },
    barHint: "0 kg: you log the plates only, without the bar.",
    platesTitle: "Plates at your gym", awakeTitle: "Screen on", awake: "Keep the screen on during the workout",
    awakeNo: "Your browser does not allow it.", done: "Done",
    note: "Add a note", noteTitle: "Note", noteHint: "Bench setting, grip, machine… It comes back every time you do this exercise, and only you can see it.",
    notePh: "Bench notch 4, wide grip", noteSave: "Save", noteDelete: "Delete the note", noteLabel: "Exercise note"
  }
};
const T = () => TEXT[i18n.getLanguage() === "en" ? "en" : "fr"];
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const num = n => Number(n).toLocaleString(i18n.getLocale(), { maximumFractionDigits: 2 });

/* ─── Disques ──────────────────────────────────────────── */
export const ALL_PLATES = [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5];
const DEFAULT_PLATES = [20, 15, 10, 5, 2.5, 1.25];
const DEFAULT_BARS = { barre: 20, barre_ez: 10, smith: 15 };
const BAR_CHOICES = { barre: [0, 10, 15, 20, 25], barre_ez: [0, 6, 8, 10, 12], smith: [0, 6, 10, 15, 20] };

export function gymPrefs(profile = DB.getProfile()) {
  const g = profile?.gym || {};
  const plates = ALL_PLATES.filter(p => (g.plates ? g.plates[String(p).replace(".", "_")] : DEFAULT_PLATES.includes(p)));
  return { bars: { ...DEFAULT_BARS, ...(g.bars || {}) }, plates, awake: g.awake !== false };
}

/** Disques d'un côté, du plus lourd au plus léger ; rest : kg impossibles à mettre (en tout) */
export function platesFor(weight, bar, plates) {
  const total = Math.round(Number(weight) * 100);
  let side = Math.round((total - Math.round(bar * 100)) / 2);
  if (!(side > 0)) return { list: [], rest: 0, under: total < Math.round(bar * 100) };
  const list = [];
  for (const p of [...plates].sort((a, b) => b - a)) {
    const unit = Math.round(p * 100);
    while (side >= unit && list.length < 12) { list.push(p); side -= unit; }
  }
  return { list, rest: side * 2 / 100, under: false };
}

const COLORS = { 25: "#c4402f", 20: "#3f87c0", 15: "#e2a92e", 10: "#6f9a4c", 5: "#f8fcf6", 2.5: "#2b2620", 2: "#95969d", 1.25: "#aebd93", 1: "#f0c987", 0.5: "#dcecd6" };
/** Une vraie barre vue de face : les mêmes disques de chaque côté, les plus lourds près du centre */
function barSvg(list) {
  const W = 300, H = 50, mid = H / 2;
  const sizes = list.map(p => ({ p, h: Math.min(46, 18 + Math.sqrt(p) * 5.4), w: p >= 10 ? 9 : p >= 2.5 ? 7 : 5.5 }));
  const room = 92;   // place pour les disques de chaque côté
  const need = sizes.reduce((n, x) => n + x.w + 1.5, 0);
  const k = need > room ? room / need : 1;
  const plates = side => {
    let x = side < 0 ? 104 : W - 104;
    return sizes.map(({ p, h, w }) => {
      const width = w * k;
      const left = side < 0 ? x - width : x;
      x += side * (width + 1.5 * k);
      return `<rect x="${left.toFixed(1)}" y="${(mid - h / 2).toFixed(1)}" width="${width.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${COLORS[p]}" stroke="#2b2620" stroke-width="1.5"/>`;
    }).join("");
  };
  return `<svg class="pd-bar" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">
    <rect x="4" y="${mid - 3}" width="${W - 8}" height="6" rx="3" fill="#c9ccc4" stroke="#2b2620" stroke-width="1.5"/>
    <rect x="104" y="${mid - 5}" width="${W - 208}" height="10" rx="3" fill="#95969d" stroke="#2b2620" stroke-width="1.5"/>
    <rect x="100" y="${mid - 9}" width="6" height="18" rx="2" fill="#95969d" stroke="#2b2620" stroke-width="1.5"/>
    <rect x="${W - 106}" y="${mid - 9}" width="6" height="18" rx="2" fill="#95969d" stroke="#2b2620" stroke-width="1.5"/>
    ${plates(-1)}${plates(1)}</svg>`;
}

/** La charge sous le poids (vide si l'exercice n'utilise pas de barre) */
export function renderPlates(el, { exercise, weight, onChange } = {}) {
  if (!el) return;
  const kind = exercise?.equipment;
  if (!DEFAULT_BARS[kind] || !(Number(weight) > 0)) { el.innerHTML = ""; el.hidden = true; return; }
  const t = T(), prefs = gymPrefs(), bar = prefs.bars[kind];
  const { list, rest, under } = platesFor(weight, bar, prefs.plates);
  const groups = [];
  for (const p of list) { const last = groups[groups.length - 1]; if (last?.p === p) last.n += 1; else groups.push({ p, n: 1 }); }
  const text = under ? fill(t.under, { kg: num(bar) })
    : [list.length ? fill(t.each, { list: groups.map(g => (g.n > 1 ? `${g.n} × ${num(g.p)}` : num(g.p))).join(" + ") }) : fill(t.barOnly, { kg: num(bar) }), rest ? fill(t.missing, { kg: num(rest) }) : ""].filter(Boolean).join(" · ");
  el.hidden = false;
  el.classList.toggle("is-text", under);
  // poids sous la barre : pas de dessin, seulement le texte (et le réglage de la barre)
  el.innerHTML = `${under ? "" : barSvg(list)}<p class="pd-load">${esc(text)}</p>
    <button type="button" class="pd-set" aria-label="${esc(t.change)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/></svg></button>`;
  el.querySelector(".pd-set").addEventListener("click", () => openGymSettings({ kind, onChange }));
}

function saveGym(patch) { DB.updateProfile({ gym: { ...(DB.getProfile()?.gym || {}), ...patch } }); }

export function openGymSettings({ kind = "barre", onChange } = {}) {
  const t = T();
  const { sheet, close } = openSheet({ onClose: () => onChange?.() });
  const draw = () => {
    const prefs = gymPrefs();
    const bars = Object.keys(DEFAULT_BARS).sort((a, b) => (b === kind) - (a === kind)).map(key => `
      <h3 class="hl-title tk-sub">${esc(t.barOf[key])}</h3>
      <div class="tk-chips" role="radiogroup" aria-label="${esc(t.barOf[key])}">${BAR_CHOICES[key].map(v => `
        <button type="button" class="weight-chip${prefs.bars[key] === v ? " active" : ""}" role="radio" aria-checked="${prefs.bars[key] === v}" data-bar="${key}" data-kg="${v}">${num(v)} kg</button>`).join("")}</div>`).join("");
    const plates = `<div class="tk-chips" role="group" aria-label="${esc(t.platesTitle)}">${ALL_PLATES.map(p => {
      const on = prefs.plates.includes(p);
      return `<button type="button" class="weight-chip${on ? " active" : ""}" aria-pressed="${on}" data-plate="${p}">${num(p)}</button>`;
    }).join("")}</div>`;
    const can = "wakeLock" in navigator;
    sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.setTitle, t.setStep)}
      ${bars}<p class="small-meta tk-hint">${esc(t.barHint)}</p>
      <h3 class="hl-title tk-sub">${esc(t.platesTitle)}</h3>${plates}
      <h3 class="hl-title tk-sub">${esc(t.awakeTitle)}</h3>
      <div class="ps-row"><label class="ps-label" for="gym-awake"><span class="ps-name">${esc(t.awake)}</span>${can ? "" : `<span class="ps-hint">${esc(t.awakeNo)}</span>`}</label>
        <input type="checkbox" role="switch" class="ps-switch" id="gym-awake" data-awake${prefs.awake && can ? " checked" : ""}${can ? "" : " disabled"}></div>
      <button type="button" class="btn btn-primary btn-block mt-12" data-done>${esc(t.done)}</button></div>`;
  };
  draw();
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.addEventListener("click", event => {
    const bar = event.target.closest("[data-bar]");
    const plate = event.target.closest("[data-plate]");
    if (bar) saveGym({ bars: { ...(DB.getProfile()?.gym?.bars || {}), [bar.dataset.bar]: Number(bar.dataset.kg) } });
    else if (plate) {
      const p = Number(plate.dataset.plate);
      const now = new Set(gymPrefs().plates);
      if (now.has(p)) now.delete(p); else now.add(p);
      saveGym({ plates: Object.fromEntries(ALL_PLATES.map(x => [String(x).replace(".", "_"), now.has(x)])) });
    } else if (event.target.closest("[data-done]")) { close(); return; } else return;
    const key = bar ? `[data-bar="${bar.dataset.bar}"][data-kg="${bar.dataset.kg}"]` : `[data-plate="${plate.dataset.plate}"]`;
    const top = sheet.scrollTop;
    draw();
    sheet.scrollTop = top;
    sheet.querySelector(key)?.focus({ preventScroll: true });
  });
  sheet.addEventListener("change", event => {
    if (!event.target.matches("[data-awake]")) return;
    saveGym({ awake: event.target.checked });
    Awake.refresh();
  });
}

/* ─── Note par exercice ────────────────────────────────── */
// un identifiant d'exercice sert de clé : jamais vide, jamais réservé par Firestore
const noteKey = id => `n-${id}`;
export const noteOf = id => (id ? DB.getProfile()?.exNotes?.[noteKey(id)]?.text || "" : "");

export function renderNote(el, { exerciseId, name, onChange } = {}) {
  if (!el) return;
  if (!exerciseId) { el.hidden = true; return; }
  const t = T(), text = noteOf(exerciseId);
  el.hidden = false;
  el.className = `ex-note${text ? " has-note" : ""}`;
  el.setAttribute("aria-label", text ? `${t.noteLabel} : ${text}` : t.note);
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.2L16.2 4.6a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19z"/></svg><span>${esc(text || t.note)}</span>`;
  el.onclick = () => openNote({ exerciseId, name, onChange });
}

function openNote({ exerciseId, name, onChange }) {
  const t = T(), text = noteOf(exerciseId);
  const { sheet, close } = openSheet({ labelledBy: "tl-sheet-title", small: true });
  sheet.innerHTML = `<div class="tl-sheet-inner">${sheetHead(t.noteTitle, name || "")}
    <p class="pt-text">${esc(t.noteHint)}</p>
    <textarea class="input ex-note-input" rows="3" maxlength="240" aria-label="${esc(t.noteLabel)}" placeholder="${esc(t.notePh)}">${esc(text)}</textarea>
    <div class="pt-leave-actions"><button type="button" class="btn btn-primary btn-block" data-save>${esc(t.noteSave)}</button>
    ${text ? `<button type="button" class="text-danger-btn" data-clear>${esc(t.noteDelete)}</button>` : ""}</div></div>`;
  const input = sheet.querySelector("textarea");
  input.focus();
  const save = value => {
    const notes = { ...(DB.getProfile()?.exNotes || {}) };
    const clean = value.trim().slice(0, 240);
    notes[noteKey(exerciseId)] = { text: clean, at: Date.now() };
    DB.updateProfile({ exNotes: notes });
    close();
    onChange?.();
  };
  sheet.querySelector("[data-save]").addEventListener("click", () => save(input.value));
  sheet.querySelector("[data-clear]")?.addEventListener("click", () => save(""));
}

/* ─── Écran allumé ─────────────────────────────────────── */
export const Awake = {
  _wanted: false,
  _lock: null,
  _asking: false,
  /** À appeler à chaque changement d'écran : vrai pendant la séance */
  set(wanted) { this._wanted = !!wanted; this.refresh(); },
  async refresh() {
    const on = this._wanted && document.visibilityState === "visible" && gymPrefs().awake && "wakeLock" in navigator;
    if (!on) { const lock = this._lock; this._lock = null; lock?.release?.().catch(() => {}); return; }
    if (this._lock || this._asking) return;
    this._asking = true;
    try {
      const lock = await navigator.wakeLock.request("screen");
      // rendu par le téléphone (batterie faible, onglet caché) : redemandé au retour
      lock.addEventListener("release", () => { if (this._lock === lock) this._lock = null; });
      this._lock = lock;
    } catch { /* refusé (batterie faible) : tant pis */ } finally { this._asking = false; }
    if (!this._wanted) this.refresh();
  }
};
document.addEventListener("visibilitychange", () => Awake.refresh());
