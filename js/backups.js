/* ═══════════════════════════════════════════════════════════
   Mes sauvegardes : une copie du compte par jour, gardée une semaine.
   - sur le serveur : users/<uid>/backups/d0…d6 (un par jour de la semaine), le propriétaire seulement ;
   - sur l'appareil : js/copies.js.
   Récupérer une sauvegarde remet ce qu'elle contient et garde ce qui a été ajouté depuis.
   Les pesées, kcal et pas ont leurs propres documents : ils ne sont pas concernés.
   ═══════════════════════════════════════════════════════════ */
import { firestore } from "./firebase-config.js?v=20261202i";
import { DB, localDayKey } from "./db.js?v=20261202i";
import { listCopies } from "./copies.js?v=20261202i";
import { i18n } from "./i18n.js?v=20261202i";
import { openSheet, sheetHead, confirmSheet, esc } from "./potes-ui.js?v=20261202i";

const TEXT = {
  fr: {
    title: "Mes sauvegardes", step: "Une par jour, pendant une semaine",
    intro: "Il te manque quelque chose ? Récupère la sauvegarde d'un jour où tout allait bien. Ce que tu as ajouté depuis est gardé ; ce que tu as supprimé depuis revient.",
    loading: "Recherche des sauvegardes…", empty: "Pas encore de sauvegarde. La première se fait aujourd'hui, toute seule.",
    today: "Aujourd'hui", device: "cet appareil", get: "Récupérer",
    sessions: "{n} séances", session: "{n} séance", programs: "{n} programmes", program: "{n} programme",
    confirmTitle: "Récupérer cette sauvegarde ?", confirmText: "Tes programmes, tes séances et ton héros reviennent comme {day}. Ce que tu as ajouté depuis est gardé.", ok: "Récupérer", stay: "Annuler"
  },
  en: {
    title: "My backups", step: "One a day, for a week",
    intro: "Something missing? Restore the backup from a day when all was well. What you added since is kept; what you deleted since comes back.",
    loading: "Looking for backups…", empty: "No backup yet. The first one is made today, on its own.",
    today: "Today", device: "this device", get: "Restore",
    sessions: "{n} workouts", session: "{n} workout", programs: "{n} programs", program: "{n} program",
    confirmTitle: "Restore this backup?", confirmText: "Your programs, workouts and hero go back to {day}. What you added since is kept.", ok: "Restore", stay: "Cancel"
  }
};
const T = () => TEXT[i18n.getLanguage() === "en" ? "en" : "fr"];
const fill = (s, vars) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const col = uid => firestore.collection("users").doc(uid).collection("backups");
const MAX_SIZE = 950000;

/** Une fois par jour et par appareil ; sans effet si une sauvegarde du jour existe déjà */
export async function dailyBackup(uid) {
  const today = localDayKey();
  const key = `tl-backup-${uid}`;
  try { if (localStorage.getItem(key) === today) return; } catch { return; }
  if (DB.currentUserId !== uid || !DB.confirmed || DB.loadFailed) return;
  const json = JSON.stringify(DB.backupData());
  if (json.length > MAX_SIZE) return;
  try {
    const ref = col(uid).doc(`d${new Date().getDay()}`);
    const snap = await ref.get();
    if (!snap.exists || snap.data().day !== today) await ref.set({ at: Date.now(), day: today, rev: DB._baseRev || 0, json });
    localStorage.setItem(key, today);
  } catch (err) {
    console.warn("[TrackLift] sauvegarde du jour :", err?.code || err);
  }
}

async function findBackups(uid) {
  const found = [];
  try {
    (await col(uid).get()).forEach(doc => {
      const b = doc.data();
      try { found.push({ day: b.day, at: b.at, data: JSON.parse(b.json), device: false }); } catch { /* illisible : ignorée */ }
    });
  } catch (err) { console.warn("[TrackLift] sauvegardes :", err?.code || err); }
  const days = new Set(found.map(b => b.day));
  for (const copy of await listCopies(`${uid}:day:`)) {
    const day = copy.id.slice(-10);
    if (copy.data && !days.has(day)) found.push({ day, at: copy.at, data: copy.data, device: true });
  }
  return found.sort((a, b) => b.day.localeCompare(a.day) || b.at - a.at);
}

export function openBackups({ onDone } = {}) {
  const uid = DB.currentUserId;
  const t = T();
  const { sheet } = openSheet();
  let list = null;
  const dayName = b => (b.day === localDayKey() ? t.today : new Date(`${b.day}T12:00:00`).toLocaleDateString(i18n.getLocale(), { weekday: "long", day: "numeric", month: "long" }));
  const count = (n, one, many) => fill(n === 1 ? one : many, { n });
  const draw = () => {
    if (!sheet.isConnected) return;
    const body = !list ? `<p class="pt-text" role="status">${esc(t.loading)}</p>` : !list.length ? `<p class="pt-text">${esc(t.empty)}</p>` : `
      <ul class="bk-list">${list.map((b, i) => `
        <li class="bk-item"><div>
          <p class="bk-day">${esc(dayName(b))}</p>
          <p class="bk-what">${esc([
            new Date(b.at).toLocaleTimeString(i18n.getLocale(), { timeStyle: "short" }),
            count((b.data.sessionLogs || []).length, t.session, t.sessions),
            count((b.data.programs || []).length, t.program, t.programs),
            b.device ? t.device : ""
          ].filter(Boolean).join(" · "))}</p></div>
          <button type="button" class="btn btn-surface btn-sm" data-bk="${i}">${esc(t.get)}</button></li>`).join("")}</ul>`;
    sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.title, t.step)}<p class="pt-text">${esc(t.intro)}</p>${body}</div>`;
  };
  draw();
  sheet.querySelector("#tl-sheet-title")?.focus();
  findBackups(uid).then(found => { list = found; draw(); });
  sheet.addEventListener("click", async event => {
    const button = event.target.closest("[data-bk]");
    const backup = button && list[Number(button.dataset.bk)];
    if (!backup) return;
    const yes = await confirmSheet({ title: t.confirmTitle, text: fill(t.confirmText, { day: dayName(backup).toLowerCase() }), confirmLabel: t.ok, cancelLabel: t.stay, danger: false });
    if (yes && DB.currentUserId === uid && DB.restoreFrom(backup.data)) onDone?.();
  });
}
