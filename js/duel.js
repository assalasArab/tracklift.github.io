/* ═══════════════════════════════════════════════════════════
   Duel de la semaine, entre deux potes : chacun est comparé à lui-même.
   Score = séries de travail de la semaine ÷ sa moyenne des 4 semaines d'avant (au moins 8), en %.
   Un débutant peut donc battre un costaud. Gagner rapporte 30 points spé, une égalité 15 chacun,
   à récupérer après le dimanche (duel:<id> dans la liste des achats).
   duels/<lundi>_<uidA>_<uidB> (firestore.rules) : un seul duel par paire et par semaine.
   ═══════════════════════════════════════════════════════════ */
import { firestore } from "./firebase-config.js?v=20261228a";
import { DB, localDayKey } from "./db.js?v=20261228a";
import { Social, pairId } from "./social.js?v=20261228a";
import { i18n } from "./i18n.js?v=20261228a";
import { showToast } from "./utils.js?v=20261228a";
import { mondayOf, weekKeys, doneSets } from "./history.js?v=20261228a";
import { esc, personAvatar, nameOf } from "./potes-ui.js?v=20261228a";

export const DUEL_WIN = 30, DUEL_TIE = 15;
const TEXT = {
  fr: {
    title: "Duel de la semaine", intro: "Chacun contre sa propre moyenne des 4 dernières semaines : un débutant peut battre un costaud. Gagner : +{win} points spé.",
    pick: "Défier un pote", noFriends: "Ajoute des potes pour lancer un duel.",
    vs: "Toi contre {name}", waitThem: "En attente de {name}", invited: "{name} te lance un duel", accept: "Accepter", refuse: "Refuser", cancel: "Annuler",
    left: "Encore {n} jours", leftOne: "Dernier jour", me: "Toi", last: "Semaine dernière", won: "Gagné !", lost: "Perdu", tie: "Égalité", get: "Récupérer +{n}", got: "Récupéré",
    how: "{sets} séries cette semaine, ta moyenne : {avg}", sent: "Duel lancé !", toast: "+{n} points spé : duel {result} !", error: "Pas enregistré : vérifie ta connexion.", newDuel: "{name} te lance un duel cette semaine"
  },
  en: {
    title: "Weekly duel", intro: "Each of you against your own average of the last 4 weeks: a beginner can beat a strong lifter. Winning: +{win} spec points.",
    pick: "Challenge a friend", noFriends: "Add friends to start a duel.",
    vs: "You vs {name}", waitThem: "Waiting for {name}", invited: "{name} challenges you to a duel", accept: "Accept", refuse: "Decline", cancel: "Cancel",
    left: "{n} days left", leftOne: "Last day", me: "You", last: "Last week", won: "Won!", lost: "Lost", tie: "Tie", get: "Collect +{n}", got: "Collected",
    how: "{sets} sets this week, your average: {avg}", sent: "Duel started!", toast: "+{n} spec points: duel {result}!", error: "Not saved: check your connection.", newDuel: "{name} challenges you to a duel this week"
  }
};
const T = () => TEXT[i18n.getLanguage() === "en" ? "en" : "fr"];
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const num = n => Number(n).toLocaleString(i18n.getLocale(), { maximumFractionDigits: 0 });
const weekOf = (date = Date.now(), shift = 0) => localDayKey(mondayOf(date, shift));

/** Séries de travail faites ces jours-là */
function setsIn(keys, logs) {
  const days = new Set(keys);
  return (logs || []).filter(log => days.has(localDayKey(log.date))).reduce((n, log) => n + (log.exercises || []).reduce((m, ex) => m + doneSets(ex).filter(s => s.kind !== "warmup").length, 0), 0);
}
/** Mon score d'une semaine (lundi AAAA-MM-JJ) : { pct, sets, avg } */
export function duelScore(week, logs = DB.getSessionLogs()) {
  const monday = new Date(`${week}T12:00:00`);
  const sets = setsIn(weekKeys(monday), logs);
  const before = [1, 2, 3, 4].map(i => setsIn(weekKeys(mondayOf(monday, -i)), logs));
  const avg = Math.max(8, before.reduce((a, b) => a + b, 0) / 4);
  return { pct: Math.min(10000, Math.round((sets / avg) * 1000) / 10), sets, avg: Math.round(avg * 10) / 10 };
}

let list = [];
let unsub = null, startedFor = null;
const listeners = new Set();
const emit = () => listeners.forEach(fn => { try { fn(); } catch (err) { console.error(err); } });
const other = d => (d.from === Social.uid ? d.to : d.from);
const profileOf = uid => Social.friends.get(uid)?.profile || Social.profileOf?.(uid) || null;

export const Duels = {
  get list() { return list; },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  start() {
    if (!Social.joined || !Social.uid) { this.stop(); return; }
    if (unsub && startedFor === Social.uid) return;
    this.stop();
    startedFor = Social.uid;
    let first = true;
    unsub = firestore.collection("duels").where("members", "array-contains", Social.uid).onSnapshot(snap => {
      const before = new Set(list.map(d => d.id));
      list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (!first) list.filter(d => !before.has(d.id) && d.to === Social.uid && d.status === "pending").forEach(d => showToast(fill(T().newDuel, { name: nameOf(profileOf(d.from)) })));
      first = false;
      this.push();
      emit();
    }, err => console.warn("[TrackLift] duels :", err?.code || err));
  },
  stop() { unsub?.(); unsub = null; startedFor = null; list = []; },
  /** Mon score de la semaine, envoyé s'il a changé (après une séance, à l'ouverture) */
  push() {
    if (!Social.uid || DB.loadFailed) return;
    const week = weekOf();
    for (const d of list.filter(x => x.status === "on" && x.week === week)) {
      const { pct } = duelScore(week);
      if (d.scores?.[Social.uid] !== pct) firestore.doc(`duels/${d.id}`).update({ [`scores.${Social.uid}`]: pct }).catch(err => console.warn("[TrackLift] duel :", err?.code || err));
    }
  },
  pending() { return list.filter(d => d.to === Social.uid && d.status === "pending" && d.week === weekOf()); }
};

function result(d) {
  const a = Number(d.scores?.[Social.uid]) || 0, b = Number(d.scores?.[other(d)]) || 0;
  return a > b ? "won" : a < b ? "lost" : "tie";
}
const claimable = d => d.status === "on" && d.week < weekOf() && d.week >= weekOf(Date.now(), -2) && result(d) !== "lost";
const claimed = d => DB.getPurchases().some(p => p.id === `duel:${d.id}`);

/* ─── La carte de la page Potes ────────────────────────── */
export function duelCardHtml() {
  const t = T(), week = weekOf();
  const left = 7 - ((new Date().getDay() + 6) % 7);
  const now = list.filter(d => d.week === week);
  const old = list.filter(d => claimable(d) && !claimed(d));
  const bar = (label, value, max, cls = "") => `<div class="du-row${cls}"><span>${esc(label)}</span><i aria-hidden="true"><b style="width:${Math.round(Math.min(1, value / max) * 100)}%"></b></i><em>${num(value)} %</em></div>`;
  const duelHtml = d => {
    const them = other(d), name = nameOf(profileOf(them));
    if (d.status === "pending") return d.to === Social.uid
      ? `<li class="du-item is-invite">${personAvatar(profileOf(them), 36)}<p>${esc(fill(t.invited, { name }))}</p><div class="du-actions"><button type="button" class="btn btn-sm qt-claim" data-du="accept" data-id="${esc(d.id)}" data-k="du-acc-${esc(d.id)}">${esc(t.accept)}</button><button type="button" class="btn btn-surface btn-sm" data-du="delete" data-id="${esc(d.id)}" data-k="du-ref-${esc(d.id)}">${esc(t.refuse)}</button></div></li>`
      : `<li class="du-item">${personAvatar(profileOf(them), 36)}<p>${esc(fill(t.waitThem, { name }))}</p><div class="du-actions"><button type="button" class="hero-other" data-du="delete" data-id="${esc(d.id)}" data-k="du-can-${esc(d.id)}">${esc(t.cancel)}</button></div></li>`;
    const mine = duelScore(week), a = Number(d.scores?.[Social.uid] ?? mine.pct), b = Number(d.scores?.[them]) || 0, max = Math.max(100, a, b);
    return `<li class="du-item is-on"><p class="du-vs">${esc(fill(t.vs, { name }))}</p>${bar(t.me, a, max, a >= b ? " is-lead" : "")}${bar(name, b, max, b > a ? " is-lead" : "")}<p class="small-meta">${esc(fill(t.how, { sets: num(mine.sets), avg: num(mine.avg) }))}</p></li>`;
  };
  // défier un pote : on touche son avatar, le duel part tout de suite (on peut l'annuler)
  const busy = new Set(now.map(other));
  const free = [...Social.friends.values()].filter(f => f.profile && !busy.has(f.uid));
  const pick = free.length
    ? `<p class="hl-kicker">${esc(t.pick)}</p><ul class="du-friends">${free.map(f => `<li><button type="button" class="du-friend" data-du="challenge" data-to="${esc(f.uid)}" data-k="du-to-${esc(f.uid)}"${sending.has(f.uid) ? " disabled" : ""}>${personAvatar(f.profile, 44)}<span>${esc(nameOf(f.profile))}</span></button></li>`).join("")}</ul>`
    : Social.friends.size ? "" : `<p class="small-meta">${esc(t.noFriends)}</p>`;
  return `<section class="card pt-card gs-card du-card" aria-labelledby="du-title">
    <h2 id="du-title" class="pt-card-title">${esc(t.title)}</h2>
    <p class="pt-text du-hint">${esc(fill(t.intro, { win: DUEL_WIN }))}</p>
    ${now.length ? `<p class="hl-kicker">${esc(left === 1 ? t.leftOne : fill(t.left, { n: left }))}</p><ul class="du-list">${now.map(duelHtml).join("")}</ul>` : ""}
    ${old.length ? `<p class="hl-kicker">${esc(t.last)}</p><ul class="du-list">${old.map(d => { const r = result(d); return `<li class="du-item">${personAvatar(profileOf(other(d)), 36)}<p>${esc(nameOf(profileOf(other(d))))} · <b>${esc(t[r])}</b></p><div class="du-actions"><button type="button" class="btn btn-sm qt-claim" data-du="claim" data-id="${esc(d.id)}" data-k="du-get-${esc(d.id)}">${esc(fill(t.get, { n: r === "won" ? DUEL_WIN : DUEL_TIE }))}</button></div></li>`; }).join("")}</ul>` : ""}
    ${pick}
  </section>`;
}

/** Clics de la carte ; vrai si traité */
export async function handleDuelClick(event) {
  const btn = event.target.closest("[data-du]");
  if (!btn) return false;
  const t = T(), act = btn.dataset.du, d = list.find(x => x.id === btn.dataset.id);
  try {
    if (act === "challenge") await challenge(btn.dataset.to);
    else if (act === "accept" && d) { await firestore.doc(`duels/${d.id}`).update({ status: "on" }); }
    else if (act === "delete" && d) { await firestore.doc(`duels/${d.id}`).delete(); }
    else if (act === "claim" && d && claimable(d) && !claimed(d)) {
      const r = result(d), n = r === "won" ? DUEL_WIN : DUEL_TIE;
      if (DB.addPurchases([{ id: `duel:${d.id}`, price: 0, at: Date.now(), gift: { kind: "duel", ps: n } }])) { showToast(fill(t.toast, { n, result: t[r].toLowerCase().replace("!", "") })); emit(); }
    }
  } catch (err) {
    console.warn("[TrackLift] duel :", err?.code || err);
    showToast(t.error);
  }
  return true;
}

const sending = new Set();
async function challenge(to) {
  const t = T(), week = weekOf();
  if (!to || sending.has(to) || !Social.friends.has(to) || list.some(d => d.week === week && other(d) === to)) return;
  sending.add(to);
  emit();
  try {
    await firestore.doc(`duels/${week}_${pairId(Social.uid, to)}`).set({ from: Social.uid, to, members: [Social.uid, to], week, status: "pending", scores: {}, createdAt: Date.now() });
    showToast(t.sent);
  } finally {
    sending.delete(to);
    emit();
  }
}
