/* ═══════════════════════════════════════════════════════════
   Planning : prévoir ses séances (jour, heure, lieu), seul ou avec des potes.
   - seul : profile.plans { <id>: { title, day, time, place, weekly, skip { jour: true }, at, gone } }
     (« chaque semaine » : le même jour de la semaine, à partir de « day ») ;
   - avec des potes : plans/<id> (firestore.rules) ; chacun répond J'y vais / Peut-être / Non,
     peut proposer une autre heure ; l'auteur change l'heure, et tout le monde répond à nouveau.
   - le jour venu, une vraie séance (3 séries ou plus) valide la séance prévue ;
     +15 points spé par pote qui a dit « J'y vais » et qui est venu (jusqu'à +45) : plan:<id>:<pote>.
   Remplace les séances de groupe (js/group-sessions.js : les anciennes restent visibles jusqu'à leur fin).
   Le calendrier montre aussi les séances faites. « Ajouter à mon agenda » : un fichier .ics, le téléphone fait le rappel.
   ═══════════════════════════════════════════════════════════ */
import { firestore } from "./firebase-config.js?v=20261229a";
import { DB, localDayKey } from "./db.js?v=20261229a";
import { Social } from "./social.js?v=20261229a";
import { i18n } from "./i18n.js?v=20261229a";
import { uid as newId, showToast } from "./utils.js?v=20261229a";
import { Groups } from "./group-sessions.js?v=20261229a";
import { isSession } from "./history.js?v=20261229a";
import { openSheet, sheetHead, confirmSheet, esc, personAvatar, nameOf, Bridge, personRow, personAvatarBtn } from "./potes-ui.js?v=20261229a";

export const PLAN_BONUS = 15;
const MAX_OTHERS = 3, MAX_INVITES = 5, KEEP_DAYS = 14;
const TEXT = {
  fr: {
    title: "Planning", add: "Prévoir une séance", week: "Semaine", month: "Mois", prev: "Semaine d'avant", next: "Semaine d'après", prevM: "Mois d'avant", nextM: "Mois d'après",
    today: "Aujourd'hui", tomorrow: "Demain", nothing: "Rien de prévu ce jour-là.", done: "Séance faite", minutes: "{n} min",
    invites: "Invitations", invitedBy: "{name} t'invite", yes: "J'y vais", maybe: "Peut-être", no: "Non", me: "Toi",
    propose: "Proposer une autre heure", proposeSend: "Proposer", proposed: "{name} propose {time}", take: "Choisir {time}", proposeSent: "Proposition envoyée",
    start: "Démarrer", agenda: "Ajouter à mon agenda", move: "Décaler à demain", skip: "Pas cette semaine", edit: "Modifier", remove: "Supprimer", leave: "Ne plus y aller",
    removeTitle: "Supprimer cette séance ?", leaveTitle: "Ne plus aller à cette séance ?", sure: "Tu pourras en prévoir une autre quand tu veux.", stay: "Garder",
    weekly: "Chaque semaine", legacy: "Séance de groupe", bonus: "+{n} points spé : {name} est venu aussi !",
    form: "Prévoir une séance", formEdit: "Modifier la séance", what: "Quoi ?", whatPh: "Push, jambes, footing…", day: "Quel jour ?", time: "À quelle heure ?", place: "Où ? (facultatif)", placePh: "Basic-Fit centre",
    repeat: "Chaque semaine, ce jour-là", repeatNo: "Pas avec des potes : prévois une séance à la fois.", who: "Avec qui ? (jusqu'à {n})", noFriends: "Rejoins la partie Potes pour inviter des potes.",
    save: "Enregistrer", saving: "Enregistrement…", saved: "C'est prévu !", again: "Tes potes devront répondre à nouveau.", needTitle: "Dis ce que tu fais.", needWhen: "Choisis un jour et une heure.", past: "Ce moment est déjà passé.", error: "Pas enregistré : vérifie ta connexion.", tooMany: "{n} potes au maximum.",
    line: "Planning", lineNext: "{when} {time} : {title}", lineWith: " avec {names}", lineInvites: "{n} invitation", lineInvitesMany: "{n} invitations", lineEmpty: "Prévois tes séances de la semaine",
    card: "Planning", cardText: "Invite tes potes : +{n} points spé pour chaque pote qui vient.", startToday: "Démarrer",
    newInvite: "{name} t'invite : {title}, {when} à {time}", cal: "Séance TrackLift", calTitle: "{title} (TrackLift)"
  },
  en: {
    title: "Planner", add: "Plan a workout", week: "Week", month: "Month", prev: "Previous week", next: "Next week", prevM: "Previous month", nextM: "Next month",
    today: "Today", tomorrow: "Tomorrow", nothing: "Nothing planned that day.", done: "Workout done", minutes: "{n} min",
    invites: "Invitations", invitedBy: "{name} invites you", yes: "I'm in", maybe: "Maybe", no: "No", me: "You",
    propose: "Suggest another time", proposeSend: "Suggest", proposed: "{name} suggests {time}", take: "Pick {time}", proposeSent: "Suggestion sent",
    start: "Start", agenda: "Add to my calendar", move: "Move to tomorrow", skip: "Not this week", edit: "Edit", remove: "Delete", leave: "Not going anymore",
    removeTitle: "Delete this workout?", leaveTitle: "Stop going to this workout?", sure: "You can plan another one whenever you like.", stay: "Keep",
    weekly: "Every week", legacy: "Group workout", bonus: "+{n} spec points: {name} came too!",
    form: "Plan a workout", formEdit: "Edit the workout", what: "What?", whatPh: "Push, legs, run…", day: "Which day?", time: "What time?", place: "Where? (optional)", placePh: "Downtown gym",
    repeat: "Every week, that day", repeatNo: "Not with friends: plan one workout at a time.", who: "With whom? (up to {n})", noFriends: "Join the Friends area to invite friends.",
    save: "Save", saving: "Saving…", saved: "It's planned!", again: "Your friends will have to answer again.", needTitle: "Say what you'll do.", needWhen: "Pick a day and a time.", past: "That time has already passed.", error: "Not saved: check your connection.", tooMany: "{n} friends at most.",
    line: "Planner", lineNext: "{when} {time}: {title}", lineWith: " with {names}", lineInvites: "{n} invitation", lineInvitesMany: "{n} invitations", lineEmpty: "Plan your workouts for the week",
    card: "Planner", cardText: "Invite your friends: +{n} spec points for each friend who comes.", startToday: "Start",
    newInvite: "{name} invites you: {title}, {when} at {time}", cal: "TrackLift workout", calTitle: "{title} (TrackLift)"
  }
};
const lang = () => (i18n.getLanguage() === "en" ? "en" : "fr");
const T = () => TEXT[lang()];
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const two = n => String(n).padStart(2, "0");
const keyAt = (key, days) => { const [y, m, d] = key.split("-").map(Number); return localDayKey(new Date(y, m - 1, d + days, 12)); };
const dateOf = key => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d, 12); };
const weekday = key => dateOf(key).getDay();
const mondayKey = key => keyAt(key, -((weekday(key) + 6) % 7));
const timeOk = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || ""));
const clip = (v, n) => String(v || "").trim().slice(0, n);

/* ─── Les séances prévues avec des potes (Firestore) ──── */
let list = [];
let unsub = null;
let startedFor = null;
const profiles = new Map();
const listeners = new Set();
const emit = () => listeners.forEach(fn => { try { fn(); } catch (err) { console.error(err); } });
const SEEN = () => `tl-plans-seen-${Social.uid}`;

function profileOf(uid) {
  if (uid === Social.uid) return Social.profile;
  const friend = Social.friends.get(uid);
  if (friend?.profile) return friend.profile;
  if (!profiles.has(uid)) {
    profiles.set(uid, null);
    firestore.doc(`profiles/${uid}`).get().then(snap => { if (snap.exists) { profiles.set(uid, snap.data()); emit(); } }).catch(() => {});
  }
  return profiles.get(uid) || null;
}

/** Potes qui ont dit « J'y vais » et sont venus (dans l'ordre), pour le bonus */
const othersCame = p => (p.members || []).filter(u => u !== Social.uid && p.answers?.[u] === "yes" && Number(p.done?.[u]))
  .sort((a, b) => p.done[a] - p.done[b]).slice(0, MAX_OTHERS);
function claimBonuses() {
  const have = new Set(DB.getPurchases().map(p => p.id));
  const add = [];
  for (const p of list) {
    if (!Number(p.done?.[Social.uid]) || p.answers?.[Social.uid] !== "yes") continue;
    for (const u of othersCame(p)) {
      const id = `plan:${p.id}:${u}`;
      if (!have.has(id)) add.push({ id, price: 0, at: Date.now(), gift: { kind: "group", ps: PLAN_BONUS, plan: p.id } });
    }
  }
  if (!add.length || DB.loadFailed || !DB.addPurchases(add)) return;
  showToast(fill(T().bonus, { n: add.length * PLAN_BONUS, name: nameOf(profileOf(add[0].id.split(":")[2])) }));
  Plans.onBonus?.();
}
function announce() {
  let seen;
  try { seen = new Set(JSON.parse(localStorage.getItem(SEEN()) || "[]")); } catch { seen = new Set(); }
  let changed = false;
  for (const p of list) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    changed = true;
    if (p.owner !== Social.uid && !p.answers?.[Social.uid] && p.day >= localDayKey()) showToast(fill(T().newInvite, { name: nameOf(profileOf(p.owner)), title: p.title, when: dayName(p.day).toLowerCase(), time: p.time }));
  }
  if (changed) try { localStorage.setItem(SEEN(), JSON.stringify([...seen].slice(-80))); } catch { /* stockage indisponible */ }
}

export const Plans = {
  onBonus: null,
  get list() { return list; },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  start() {
    if (!Social.joined || !Social.uid) { this.stop(); return; }
    if (unsub && startedFor === Social.uid) return;
    this.stop();
    startedFor = Social.uid;
    unsub = firestore.collection("plans").where("members", "array-contains", Social.uid).onSnapshot(snap => {
      list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      announce();
      claimBonuses();
      // l'auteur range ses vieilles séances
      const old = keyAt(localDayKey(), -KEEP_DAYS);
      list.filter(p => p.owner === Social.uid && p.day < old).forEach(p => firestore.doc(`plans/${p.id}`).delete().catch(() => {}));
      emit();
    }, err => console.warn("[TrackLift] planning :", err?.code || err));
  },
  stop() { unsub?.(); unsub = null; startedFor = null; list = []; },
  /** Fin d'une vraie séance : les séances prévues avec des potes ce jour-là sont validées */
  async markDone(day) {
    if (!Social.joined || !Social.uid) return;
    await Promise.all(list.filter(p => p.day === day && !Number(p.done?.[Social.uid]))
      .map(p => firestore.doc(`plans/${p.id}`).update({ [`done.${Social.uid}`]: Date.now() }).catch(err => console.warn("[TrackLift] planning :", err?.code || err))));
  },
  /** Invitations sans réponse (à venir) */
  pending() { return list.filter(p => p.owner !== Social.uid && !p.answers?.[Social.uid] && p.day >= localDayKey()); }
};

/* ─── Mes séances prévues seul (dans le profil) ───────── */
const mine = () => Object.entries(DB.getProfile()?.plans || {}).filter(([, p]) => p && !p.gone).map(([id, p]) => ({ id, ...p }));
function savePersonal(id, patch) {
  const plans = { ...(DB.getProfile()?.plans || {}) };
  plans[id] = { ...(plans[id] || {}), ...patch };
  DB.updateProfile({ plans });
}

/** Tout ce qui est prévu un jour donné, trié par heure */
export function itemsOn(key) {
  const out = [];
  for (const p of mine()) {
    const on = p.weekly ? key >= p.day && weekday(key) === weekday(p.day) && !p.skip?.[key] : p.day === key;
    if (on) out.push({ kind: "mine", id: p.id, title: p.title, time: p.time, place: p.place || "", weekly: !!p.weekly, day: key, raw: p });
  }
  for (const p of list) if (p.day === key && (p.members || []).includes(Social.uid)) out.push({ kind: "shared", id: p.id, title: p.title, time: p.time, place: p.place || "", day: key, raw: p });
  for (const g of Groups.list) if (g.day === key) out.push({ kind: "legacy", id: g.id, title: g.name, time: "", place: "", day: key, raw: g });
  return out.sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
}
const doneOn = key => DB.getSessionLogs().filter(log => isSession(log) && localDayKey(log.date) === key);

/** La prochaine séance prévue (aujourd'hui, pas encore passée depuis plus de 2 h, ou plus tard), sur 7 jours */
export function nextItem(now = new Date()) {
  const today = localDayKey(now);
  const clock = `${two(Math.max(0, now.getHours() - 2))}:${two(now.getMinutes())}`;
  for (let i = 0; i < 7; i++) {
    const key = keyAt(today, i);
    const item = itemsOn(key).find(x => x.kind !== "legacy" && (i > 0 || !x.time || x.time >= clock) && (x.kind !== "shared" || x.raw.answers?.[Social.uid] !== "no"));
    if (item) return item;
  }
  return null;
}

function dayName(key) {
  const t = T(), today = localDayKey();
  if (key === today) return t.today;
  if (key === keyAt(today, 1)) return t.tomorrow;
  return dateOf(key).toLocaleDateString(i18n.getLocale(), { weekday: "long", day: "numeric", month: "long" });
}
const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/* ─── Agenda du téléphone (.ics) ───────────────────────── */
function icsFor(item) {
  const t = T();
  const [y, m, d] = item.day.split("-");
  const [hh, mm] = (item.time || "18:00").split(":");
  const esc2 = s => String(s).replace(/[\\;,]/g, c => `\\${c}`).replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TrackLift//Planning//FR", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${item.id}-${item.day}@tracklift`, `DTSTAMP:${stamp}`, `DTSTART:${y}${m}${d}T${hh}${mm}00`, "DURATION:PT1H30M",
    `SUMMARY:${esc2(fill(t.calTitle, { title: item.title }))}`, ...(item.place ? [`LOCATION:${esc2(item.place)}`] : []),
    ...(item.weekly ? ["RRULE:FREQ=WEEKLY"] : []),
    "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", `DESCRIPTION:${esc2(t.cal)}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"];
  return lines.join("\r\n");
}
function downloadIcs(item) {
  const url = URL.createObjectURL(new Blob([icsFor(item)], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `tracklift-${item.day}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ─── Ligne sur l'accueil ──────────────────────────────── */
const CAL = `<svg class="pn-icon" viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><rect x="5" y="8" width="30" height="27" rx="5" fill="#f8fcf6" stroke="#2b2620" stroke-width="2"/><path d="M5 15h30" stroke="#2b2620" stroke-width="2"/><rect x="5" y="8" width="30" height="7" rx="3" fill="#ff7a00" stroke="#2b2620" stroke-width="2"/><path d="M13 5v6M27 5v6" stroke="#2b2620" stroke-width="2.200" stroke-linecap="round"/><circle cx="14" cy="22" r="2.200" fill="#7a8450"/><circle cx="21" cy="22" r="2.200" fill="#aebd93"/><circle cx="28" cy="22" r="2.200" fill="#aebd93"/><circle cx="14" cy="29" r="2.200" fill="#aebd93"/><path d="M19 29l2 2 4-4" fill="none" stroke="#ff7a00" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function withNames(item) {
  if (item.kind !== "shared") return "";
  const names = (item.raw.members || []).filter(u => u !== Social.uid && item.raw.answers?.[u] !== "no").map(u => nameOf(profileOf(u))).slice(0, 2);
  return names.length ? fill(T().lineWith, { names: names.join(", ") }) : "";
}
/** « avec Said, Inès » pour une séance avec des potes */
export const whoOf = item => withNames(item);

export function renderPlanLine(el, { onOpen } = {}) {
  if (!el) return;
  if (DB.loadFailed) { el.innerHTML = ""; el.classList.add("hidden"); return; }
  const t = T(), pending = Plans.pending(), invites = pending.length;
  if (!invites) { el.innerHTML = ""; el.classList.add("hidden"); return; }
  const first = pending.sort((a, b) => a.day.localeCompare(b.day) || a.time.localeCompare(b.time))[0];
  const sub = fill(t.newInvite, { name: nameOf(profileOf(first.owner)), title: first.title, when: dayName(first.day).toLowerCase(), time: first.time }) + (invites > 1 ? ` · ${fill(t.lineInvitesMany, { n: invites })}` : "");
  el.classList.remove("hidden");
  el.innerHTML = `<button type="button" class="pl-main" data-pn-open>${CAL}<span class="pl-text"><b>${esc(t.line)}</b><br><span class="bl-sub">${esc(sub)}</span></span>
    ${invites ? `<span class="line-dot" aria-hidden="true"></span>` : ""}<svg class="pl-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
  el.querySelector("[data-pn-open]").addEventListener("click", () => onOpen?.());
}

/* ─── Le planning : dans la carte de la page Potes ou dans sa fenêtre (même affichage) ─── */
const view = { mode: "week", day: null, month: null, open: "", prop: {} };
const dk = key => ` data-k="${esc(key)}"`;
function ensureDay(day = null) {
  if (day) view.day = day;
  if (!view.day) view.day = localDayKey();
  if (!view.month || day) view.month = view.day.slice(0, 7);
}
const sharedItem = p => ({ kind: "shared", id: p.id, title: p.title, time: p.time, place: p.place || "", day: p.day, raw: p });

function avatarsHtml(p) {
  const t = T();
  return (p.members || []).map(u => {
    const a = p.answers?.[u];
    const badge = a === "yes" ? "✓" : a === "maybe" ? "?" : a === "no" ? "✕" : "…";
    const label = `${u === Social.uid ? t.me : nameOf(profileOf(u))} : ${a ? t[a] : "…"}`;
    const who = u === Social.uid ? null : u;
    return `<li class="pn-who is-${a || "wait"}" title="${esc(label)}"${personRow(who)}>${personAvatarBtn(who, profileOf(u), 30)}<span class="sr-only">${esc(label)}</span><i aria-hidden="true">${badge}</i></li>`;
  }).join("");
}
const actionBtn = (act, item, label, cls = "btn btn-surface btn-sm") => `<button type="button" class="${cls}" data-pn="${act}" data-id="${esc(item.id)}" data-kind="${item.kind}" data-day="${item.day}"${dk(`pn-${act}-${item.id}-${item.day}`)}>${esc(label)}</button>`;

/** Une séance : la ligne (on la touche pour voir les options), « Démarrer » le jour même, la réponse aux invitations */
function itemHtml(item, { withDay = false } = {}) {
  const t = T();
  const p = item.raw;
  if (item.kind === "legacy") {
    const members = (p.members || []).map(u => `<li class="pn-who${Number(p.done?.[u]) ? " is-yes" : ""}"${personRow(u === Social.uid ? null : u)}>${personAvatarBtn(u === Social.uid ? null : u, profileOf(u), 30)}<span class="sr-only">${esc(nameOf(profileOf(u)))}</span></li>`).join("");
    return `<li class="pn-item"><p class="pn-time">${esc(t.legacy)}</p><p class="pn-title">${esc(item.title)}</p><ul class="pn-whos">${members}</ul></li>`;
  }
  const today = item.day === localDayKey();
  const isOwner = item.kind === "mine" || p.owner === Social.uid;
  const myAnswer = item.kind === "shared" ? p.answers?.[Social.uid] : "yes";
  const key = `${item.id}|${item.day}${withDay ? "|i" : ""}`;
  const open = view.open === key;
  const proposals = item.kind === "shared" ? Object.entries(p.propose || {}).filter(([u, v]) => u !== Social.uid && timeOk(v) && v !== p.time) : [];
  const answer = item.kind === "shared" && !isOwner ? `<div class="pn-answer" role="radiogroup" aria-label="${esc(item.title)}">${["yes", "maybe", "no"].map(a => `<button type="button" class="weight-chip${myAnswer === a ? " active" : ""}" role="radio" aria-checked="${myAnswer === a}" data-pn="answer" data-a="${a}" data-id="${esc(item.id)}"${dk(`pn-a-${a}-${item.id}${withDay ? "-i" : ""}`)}>${esc(t[a])}</button>`).join("")}</div>` : "";
  const mineProp = item.kind === "shared" && !isOwner ? p.propose?.[Social.uid] : null;
  const propId = `pn-prop-${item.id}${withDay ? "-i" : ""}`;
  const propose = item.kind === "shared" && !isOwner ? `<div class="pn-propose"><label class="pn-propose-label" for="${esc(propId)}">${esc(t.propose)}</label><div class="pn-propose-row"><input id="${esc(propId)}" class="input" type="time" step="300" value="${esc(view.prop[item.id] || mineProp || p.time)}" data-propose-for="${esc(item.id)}"><button type="button" class="btn btn-surface btn-sm" data-pn="propose" data-id="${esc(item.id)}"${dk(`pn-propose-${item.id}`)}>${esc(t.proposeSend)}</button></div></div>` : "";
  const takes = isOwner && proposals.length ? `<ul class="pn-props">${proposals.map(([u, v]) => `<li>${esc(fill(t.proposed, { name: nameOf(profileOf(u)), time: v }))} <button type="button" class="btn btn-surface btn-sm" data-pn="take" data-id="${esc(item.id)}" data-time="${esc(v)}"${dk(`pn-take-${item.id}-${v}`)}>${esc(fill(t.take, { time: v }))}</button></li>`).join("")}</ul>` : "";
  const actions = [
    actionBtn("agenda", item, t.agenda),
    isOwner ? actionBtn(item.weekly ? "skip" : "move", item, item.weekly ? t.skip : t.move) : "",
    isOwner ? actionBtn("edit", item, t.edit) : "",
    isOwner ? actionBtn("remove", item, t.remove, "hero-other pn-del") : actionBtn("leave", item, t.leave, "hero-other pn-del")
  ].join("");
  const when = [withDay ? cap(dayName(item.day)) : "", item.time, item.weekly ? t.weekly : "", item.kind === "shared" && !isOwner ? fill(t.invitedBy, { name: nameOf(profileOf(p.owner)) }) : ""].filter(Boolean).join(" · ");
  const go = today && myAnswer !== "no" && !withDay ? actionBtn("start", item, t.startToday, "btn btn-primary btn-sm pn-go") : "";
  return `<li class="pn-item${item.kind === "shared" && !myAnswer ? " is-invite" : ""}${open ? " is-open" : ""}">
      <div class="pn-row"><button type="button" class="pn-sum" data-pn-toggle="${esc(key)}" aria-expanded="${open}"${dk(`pn-t-${key}`)}>
        <span class="pn-time">${esc(when)}</span><span class="pn-title">${esc(item.title)}</span>${item.place ? `<span class="pn-place">${esc(item.place)}</span>` : ""}
        <svg class="pn-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>${go}</div>
      ${item.kind === "shared" ? `<ul class="pn-whos">${avatarsHtml(p)}</ul>` : ""}
      ${answer}${takes}${open ? `${propose}<div class="pn-actions">${actions}</div>` : ""}</li>`;
}

function marks(key) {
  const done = doneOn(key).length > 0, planned = itemsOn(key).some(x => x.kind !== "shared" || x.raw.answers?.[Social.uid] !== "no");
  return `${done ? `<i class="pn-dot is-done"></i>` : ""}${planned ? `<i class="pn-dot is-plan"></i>` : ""}`;
}
const dayBtn = (key, label) => `<button type="button" class="pn-day${key === view.day ? " is-on" : ""}${key === localDayKey() ? " is-today" : ""}" data-pn-day="${key}" aria-pressed="${key === view.day}" aria-label="${esc(cap(dayName(key)))}"${dk(`pn-d-${key}`)}>${label}<span class="pn-marks" aria-hidden="true">${marks(key)}</span></button>`;
function weekHtml() {
  const t = T();
  const monday = mondayKey(view.day);
  const days = Array.from({ length: 7 }, (_, i) => keyAt(monday, i));
  const short = key => dateOf(key).toLocaleDateString(i18n.getLocale(), { day: "numeric", month: "short" }).replace(".", "");
  return `<div class="pn-nav"><button type="button" class="icon-btn" data-pn-shift="-7" aria-label="${esc(t.prev)}"${dk("pn-prev")}>‹</button><b>${esc(short(monday))} – ${esc(short(days[6]))}</b><button type="button" class="icon-btn" data-pn-shift="7" aria-label="${esc(t.next)}"${dk("pn-next")}>›</button></div>
      <div class="pn-week">${days.map(key => dayBtn(key, `<small>${esc(dateOf(key).toLocaleDateString(i18n.getLocale(), { weekday: "short" }).replace(".", ""))}</small><b>${dateOf(key).getDate()}</b>`)).join("")}</div>`;
}
function monthHtml() {
  const t = T();
  const [y, m] = view.month.split("-").map(Number);
  const first = `${view.month}-01`;
  const start = mondayKey(first);
  const count = new Date(y, m, 0).getDate();
  const cells = Math.ceil(((weekday(first) + 6) % 7 + count) / 7) * 7;
  const heads = Array.from({ length: 7 }, (_, i) => dateOf(keyAt(start, i)).toLocaleDateString(i18n.getLocale(), { weekday: "narrow" }));
  const title = new Date(y, m - 1, 15).toLocaleDateString(i18n.getLocale(), { month: "long", year: "numeric" });
  return `<div class="pn-nav"><button type="button" class="icon-btn" data-pn-month="-1" aria-label="${esc(t.prevM)}"${dk("pn-prev-m")}>‹</button><b>${esc(cap(title))}</b><button type="button" class="icon-btn" data-pn-month="1" aria-label="${esc(t.nextM)}"${dk("pn-next-m")}>›</button></div>
      <div class="pn-month">${heads.map(h => `<span class="pn-head" aria-hidden="true">${esc(h)}</span>`).join("")}${Array.from({ length: cells }, (_, i) => {
        const key = keyAt(start, i);
        return key.slice(0, 7) === view.month ? dayBtn(key, `<b>${dateOf(key).getDate()}</b>`) : `<span class="pn-out" aria-hidden="true"></span>`;
      }).join("")}</div>`;
}
const modesHtml = () => {
  const t = T();
  return `<div class="tk-chips pn-modes" role="radiogroup" aria-label="${esc(t.title)}">${["week", "month"].map(m => `<button type="button" class="weight-chip${view.mode === m ? " active" : ""}" role="radio" aria-checked="${view.mode === m}" data-pn-mode="${m}"${dk(`pn-m-${m}`)}>${esc(t[m])}</button>`).join("")}</div>`;
};
function bodyHtml() {
  const t = T();
  const invites = Plans.pending().sort((a, b) => a.day.localeCompare(b.day) || a.time.localeCompare(b.time));
  const waiting = new Set(invites.map(p => p.id));
  const items = itemsOn(view.day).filter(x => !(x.kind === "shared" && waiting.has(x.id))), done = doneOn(view.day);
  return `${invites.length ? `<h3 class="hl-title tk-sub pn-sub-first">${esc(t.invites)}</h3><ul class="pn-list">${invites.map(p => itemHtml(sharedItem(p), { withDay: true })).join("")}</ul>` : ""}
      ${view.mode === "week" ? weekHtml() : monthHtml()}
      <h3 class="hl-title tk-sub">${esc(cap(dayName(view.day)))}</h3>
      ${done.length ? `<ul class="pn-done">${done.map(log => `<li><i aria-hidden="true">✓</i>${esc(log.sessionName || t.done)}<small>${esc(fill(t.minutes, { n: Math.max(1, Math.round((Number(log.durationMs) || 0) / 60000)) }))}</small></li>`).join("")}</ul>` : ""}
      ${items.length ? `<ul class="pn-list">${items.map(item => itemHtml(item)).join("")}</ul>` : done.length ? "" : `<p class="small-meta">${esc(t.nothing)}</p>`}
      <button type="button" class="btn btn-primary btn-block mt-12" data-pn="new"${dk("pn-new")}>+ ${esc(t.add)}</button>`;
}

/** La carte de la page Potes : le planning directement utilisable */
export function planCardHtml() {
  const t = T();
  ensureDay();
  return `<section class="card pt-card gs-card pn-inline" aria-labelledby="pn-card-title">
    <div class="gs-head"><h2 id="pn-card-title" class="pt-card-title">${esc(t.card)}</h2>${modesHtml()}</div>
    <p class="pt-text pn-hint">${esc(fill(t.cardText, { n: PLAN_BONUS }))}</p>
    ${bodyHtml()}
  </section>`;
}

/** Ce qu'on tape dans « Proposer une autre heure » survit aux rafraîchissements */
export function handlePlanInput(event) {
  const input = event.target.closest?.("[data-propose-for]");
  if (input) view.prop[input.dataset.proposeFor] = input.value;
}

/** Les clics du planning ; vrai si traité.
    ctx : redraw() après un changement d'affichage, reopen() après une autre fenêtre, close(), onStart(titre) */
async function planAction(event, ctx) {
  const t = T();
  const mode = event.target.closest("[data-pn-mode]"), dayB = event.target.closest("[data-pn-day]");
  const shift = event.target.closest("[data-pn-shift]"), month = event.target.closest("[data-pn-month]");
  const toggle = event.target.closest("[data-pn-toggle]");
  if (mode) { view.mode = mode.dataset.pnMode; view.month = view.day.slice(0, 7); ctx.redraw(); return true; }
  if (dayB) { view.day = dayB.dataset.pnDay; view.open = ""; if (view.mode === "month") view.mode = "week"; ctx.redraw(); return true; }
  if (shift) { view.day = keyAt(view.day, Number(shift.dataset.pnShift)); view.open = ""; ctx.redraw(); return true; }
  if (month) {
    const [y, m] = view.month.split("-").map(Number);
    const d = new Date(y, m - 1 + Number(month.dataset.pnMonth), 1);
    view.month = `${d.getFullYear()}-${two(d.getMonth() + 1)}`;
    ctx.redraw();
    return true;
  }
  if (toggle) { view.open = view.open === toggle.dataset.pnToggle ? "" : toggle.dataset.pnToggle; ctx.redraw(); return true; }
  const btn = event.target.closest("[data-pn]");
  if (!btn) return false;
  const act = btn.dataset.pn, id = btn.dataset.id;
  const item = id ? [...itemsOn(btn.dataset.day || view.day), ...Plans.pending().map(sharedItem)].find(x => x.id === id) : null;
  const shared = id && list.find(p => p.id === id);
  try {
    if (act === "new") { openForm({ day: view.day, onDone: ctx.reopen }); return true; }
    if (act === "answer" && shared) { await firestore.doc(`plans/${id}`).update({ [`answers.${Social.uid}`]: btn.dataset.a }); return true; }
    if (act === "propose" && shared) {
      const value = btn.closest(".pn-propose")?.querySelector("[data-propose-for]")?.value;
      if (!timeOk(value)) { showToast(t.needWhen); return true; }
      await firestore.doc(`plans/${id}`).update({ [`propose.${Social.uid}`]: value });
      delete view.prop[id];
      showToast(t.proposeSent);
      return true;
    }
    if (act === "take" && shared) { await firestore.doc(`plans/${id}`).update({ time: btn.dataset.time, answers: { [Social.uid]: "yes" }, propose: {}, updatedAt: Date.now() }); return true; }
    if (!item) return true;
    if (act === "start") { ctx.close?.(); ctx.onStart?.(item.title); return true; }
    if (act === "agenda") { downloadIcs(item); return true; }
    if (act === "edit") { openForm({ item, onDone: ctx.reopen }); return true; }
    if (act === "skip" && item.kind === "mine") { savePersonal(id, { skip: { ...(item.raw.skip || {}), [item.day]: true } }); view.open = ""; ctx.redraw(); return true; }
    if (act === "move") {
      const next = keyAt(item.day, 1);
      if (item.kind === "mine") savePersonal(id, { day: next });
      else await firestore.doc(`plans/${id}`).update({ day: next, answers: { [Social.uid]: "yes" }, propose: {}, updatedAt: Date.now() });
      view.day = next;
      view.open = `${id}|${next}`;
      ctx.redraw();
      return true;
    }
    if (act === "remove" || act === "leave") {
      const ok = await confirmSheet({ title: act === "remove" ? t.removeTitle : t.leaveTitle, text: t.sure, confirmLabel: act === "remove" ? t.remove : t.leave, cancelLabel: t.stay });
      if (ok) {
        view.open = "";
        if (item.kind === "mine") savePersonal(id, { gone: true });
        else if (act === "remove") await firestore.doc(`plans/${id}`).delete();
        else await firestore.doc(`plans/${id}`).update({ members: (shared?.members || []).filter(u => u !== Social.uid) });
      }
      ctx.reopen();
      return true;
    }
  } catch (err) {
    console.warn("[TrackLift] planning :", err?.code || err);
    showToast(t.error);
  }
  return true;
}

/** Clics de la carte Potes ; vrai si traité */
export function handlePlanClick(event) {
  if (!event.target.closest(".pn-inline")) return Promise.resolve(false);
  return planAction(event, { redraw: emit, reopen: emit, onStart: title => Bridge.startPlan?.(title) });
}

/* ─── La fenêtre du planning (accueil, menu) ───────────── */
export function openPlanning({ day = null, onStart, onChange } = {}) {
  const t = T();
  ensureDay(day || localDayKey());
  const { sheet, close } = openSheet({ onClose: () => { off?.(); onChange?.(); } });
  const draw = () => {
    sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.title, cap(dayName(view.day)))}${modesHtml()}${bodyHtml()}</div>`;
  };
  // garde la place et le bouton touché à travers le rafraîchissement
  const redraw = () => {
    if (!sheet.isConnected) return;
    const top = sheet.scrollTop;
    const active = document.activeElement;
    const key = sheet.contains(active) ? (active.id ? `#${active.id}` : active.dataset?.k ? `[data-k="${active.dataset.k}"]` : "") : "";
    draw();
    sheet.scrollTop = top;
    if (key) sheet.querySelector(key)?.focus({ preventScroll: true });
  };
  const off = Plans.onChange(() => { if (!sheet.contains(document.activeElement) || !document.activeElement.matches("input")) redraw(); });
  // le formulaire et les confirmations prennent la place du planning : il revient ensuite au même jour
  const reopen = () => setTimeout(() => { if (!document.querySelector(".tl-sheet")) openPlanning({ day: view.day, onStart, onChange }); }, 0);
  draw();
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.addEventListener("input", handlePlanInput);
  sheet.addEventListener("click", event => { planAction(event, { redraw, reopen, close, onStart }); });
}

/* ─── Prévoir / modifier une séance ────────────────────── */
function openForm({ day, item = null, onDone } = {}) {
  const t = T();
  const raw = item?.raw || {};
  const editing = !!item;
  const shared = item?.kind === "shared";
  const friends = Social.joined ? [...Social.friends.values()].filter(f => f.profile) : [];
  const names = [...new Set((Bridge.getPrograms?.() || []).flatMap(p => (p.sessions || []).map(s => s.name)).filter(Boolean))].slice(0, 8);
  const draft = { title: item?.title || "", day: item ? (item.weekly ? raw.day : item.day) : day, time: item?.time || "18:00", place: item?.place || "", weekly: !!item?.weekly, picked: new Set(), busy: false, msg: "" };
  const { sheet, close } = openSheet({ onClose: () => onDone?.() });
  const draw = () => {
    sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(editing ? t.formEdit : t.form)}
      <label class="label" for="pn-what">${esc(t.what)}</label>
      <input id="pn-what" class="input" type="text" maxlength="60" autocomplete="off" placeholder="${esc(t.whatPh)}" value="${esc(draft.title)}">
      ${names.length ? `<div class="tk-found">${names.map(n => `<button type="button" class="weight-chip${draft.title === n ? " active" : ""}" data-pn-name="${esc(n)}">${esc(n)}</button>`).join("")}</div>` : ""}
      <div class="tk-form"><div><label class="label" for="pn-day">${esc(t.day)}</label><input id="pn-day" class="input" type="date" value="${esc(draft.day)}"></div>
      <div><label class="label" for="pn-time">${esc(t.time)}</label><input id="pn-time" class="input" type="time" step="300" value="${esc(draft.time)}"></div></div>
      <label class="label" for="pn-place">${esc(t.place)}</label>
      <input id="pn-place" class="input" type="text" maxlength="60" autocomplete="off" placeholder="${esc(t.placePh)}" value="${esc(draft.place)}">
      ${shared ? `<p class="small-meta mt-12">${esc(t.again)}</p>` : `
      <div class="ps-row mt-12"><label class="ps-label" for="pn-weekly"><span class="ps-name">${esc(t.repeat)}</span>${draft.picked.size ? `<span class="ps-hint">${esc(t.repeatNo)}</span>` : ""}</label>
        <input type="checkbox" role="switch" class="ps-switch" id="pn-weekly"${draft.weekly && !draft.picked.size ? " checked" : ""}${draft.picked.size ? " disabled" : ""}></div>
      ${editing ? "" : `<p class="label">${esc(fill(t.who, { n: MAX_INVITES }))}</p>
      ${friends.length ? `<ul class="gs-pick">${friends.map(f => `<li><label class="gs-friend"><input type="checkbox" data-pn-friend="${esc(f.uid)}"${draft.picked.has(f.uid) ? " checked" : ""}>${personAvatar(f.profile, 34)}<span>${esc(nameOf(f.profile))}</span></label></li>`).join("")}</ul>` : `<p class="small-meta">${esc(t.noFriends)}</p>`}`}`}
      <p class="ib-msg is-error" role="status">${esc(draft.msg)}</p>
      <button type="button" class="btn btn-primary btn-block" data-pn-save${draft.busy ? " disabled" : ""}>${esc(draft.busy ? t.saving : t.save)}</button></div>`;
  };
  const read = () => {
    draft.title = sheet.querySelector("#pn-what")?.value ?? draft.title;
    draft.day = sheet.querySelector("#pn-day")?.value ?? draft.day;
    draft.time = sheet.querySelector("#pn-time")?.value ?? draft.time;
    draft.place = sheet.querySelector("#pn-place")?.value ?? draft.place;
    const weekly = sheet.querySelector("#pn-weekly");
    if (weekly) draft.weekly = weekly.checked;
  };
  draw();
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.addEventListener("change", event => {
    const box = event.target.closest("[data-pn-friend]");
    if (!box) return;
    read();
    if (box.checked && draft.picked.size >= MAX_INVITES) { box.checked = false; draft.msg = fill(t.tooMany, { n: MAX_INVITES }); }
    else { box.checked ? draft.picked.add(box.dataset.pnFriend) : draft.picked.delete(box.dataset.pnFriend); draft.msg = ""; }
    if (draft.picked.size) draft.weekly = false;
    draw();
    sheet.querySelector(`[data-pn-friend="${box.dataset.pnFriend}"]`)?.focus();
  });
  sheet.addEventListener("click", async event => {
    const name = event.target.closest("[data-pn-name]");
    if (name) { read(); draft.title = name.dataset.pnName; draw(); sheet.querySelector("#pn-day")?.focus(); return; }
    if (!event.target.closest("[data-pn-save]") || draft.busy) return;
    read();
    const title = clip(draft.title, 60), place = clip(draft.place, 60);
    const say = msg => { draft.msg = msg; draw(); };
    if (!title) return say(t.needTitle);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.day) || !timeOk(draft.time)) return say(t.needWhen);
    const now = new Date();
    if (!draft.weekly && `${draft.day} ${draft.time}` < `${localDayKey(now)} ${two(now.getHours())}:${two(now.getMinutes())}`) return say(t.past);
    try {
      if (shared) {
        draft.busy = true; draw();
        await firestore.doc(`plans/${item.id}`).update({ title, day: draft.day, time: draft.time, place, answers: { [Social.uid]: "yes" }, propose: {}, updatedAt: Date.now() });
      } else if (draft.picked.size) {
        draft.busy = true; draw();
        const members = [Social.uid, ...[...draft.picked].filter(u => u !== Social.uid)].slice(0, MAX_INVITES + 1);
        await firestore.collection("plans").add({ owner: Social.uid, title, day: draft.day, time: draft.time, ...(place ? { place } : {}), members, answers: { [Social.uid]: "yes" }, propose: {}, done: {}, createdAt: Date.now(), updatedAt: Date.now() });
      } else {
        const id = item?.id || `p${newId()}`.replace(/[^\w-]/g, "");
        savePersonal(id, { title, day: draft.day, time: draft.time, place, weekly: draft.weekly, at: Date.now(), ...(item ? {} : { skip: {} }) });
      }
      showToast(t.saved);
      close();
    } catch (err) {
      console.warn("[TrackLift] planning :", err?.code || err);
      draft.busy = false;
      say(t.error);
    }
  });
}
