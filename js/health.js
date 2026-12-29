/* ═══════════════════════════════════════════════════════════
   Santé et applis : les pas et les kcal du jour se remplissent tout seuls.
   - Appli Android : Health Connect, lu par l'appli (window.TrackLiftAndroid.health).
   - iPhone : un site n'a pas le droit de lire Santé. Un Raccourci lit Santé (où Yazio
     écrit les kcal) et dépose les chiffres dans healthDrops/<code secret> ;
     l'appli les prend et les range dans le jour. Le code permet de déposer, jamais de lire.
   Les chiffres finissent dans users/<uid>/days/<jour> : personne d'autre ne les voit.
   Sur Android, en plus : la pesée de la balance, les kcal dépensées et les activités faites
   ailleurs (gardées sur le téléphone), le cœur pendant la séance (rangé dans la séance),
   et chaque séance TrackLift envoyée à Santé Connect si on l'autorise.
   ═══════════════════════════════════════════════════════════ */
import { firestore } from "./firebase-config.js?v=20261228b";
import { DB, localDayKey } from "./db.js?v=20261228b";
import { i18n } from "./i18n.js?v=20261228b";
import { openSheet, sheetHead, confirmSheet, timeAgo, esc } from "./potes-ui.js?v=20261228b";
import { parseAmount, parseSleep } from "./health-data.js?v=20261228b";

/** Lien iCloud du Raccourci tout prêt (vide : on montre comment le créer) */
const SHORTCUT_LINK = "";
const SHORTCUT_NAME = "TrackLift";

const TEXT = {
  fr: {
    title: "Santé et applis", step: "Pas et kcal automatiques", close: "Fermer",
    intro: "Tes pas, tes kcal mangées et ta nuit de sommeil se remplissent tout seuls. Personne d'autre ne les voit. Les kcal que tu tapes toi-même ne sont jamais remplacées.",
    connect: "Connecter", connecting: "Connexion…", refresh: "Actualiser", refreshing: "Lecture…", manage: "Gérer les autorisations",
    connected: "Connecté", today: "Aujourd'hui", steps: "Pas", kcal: "Kcal mangées", sleep: "Nuit", sleepAsk: "Autoriser aussi le sommeil", none: "rien reçu", notAllowed: "pas autorisé",
    weight: "Poids", burned: "Kcal dépensées", moreAsk: "Autoriser aussi poids, activités et cœur",
    moreText: "Avec ces autorisations : ta balance remplit ton poids, tes courses et sorties vélo apparaissent dans l'historique, ton cœur pendant la séance est noté, et tes séances partent dans Samsung Health.",
    last: "Dernière réception : {when}", never: "Rien reçu pour l'instant",
    cut: "Couper la connexion", cutTitle: "Couper la connexion ?", cutText: "Le code du raccourci ne marchera plus. Les pas et les kcal déjà reçus restent.", cutOk: "Couper", stay: "Annuler",
    error: "Ça n'a pas marché, réessaie plus tard.", copied: "Copié", copy: "Copier",
    // Android
    hcNo: "Ton téléphone ne propose pas Santé Connect (il faut Android 9 ou plus récent).",
    hcInstall: "Il manque Santé Connect (Health Connect), l'appli de Google qui réunit tes données de santé.", hcInstallBtn: "Installer Santé Connect",
    hcExplain: "TrackLift lit tes pas, tes kcal, ton sommeil, ton poids, tes autres activités et ton cœur dans Santé Connect (Health Connect), le carnet de santé d'Android, où Samsung Health et ta montre envoient leurs données. Il n'y écrit que tes séances de muscu, si tu l'autorises.",
    hcDenied: "Rien n'a été autorisé. Si la fenêtre ne s'ouvre plus, passe par « Gérer les autorisations ».",
    srcTitle: "D'où viennent les chiffres ?",
    srcSteps: "Les pas : de ton téléphone, Samsung Health, Google Fit, ta montre… Dans leurs réglages, active Santé Connect.",
    srcSamsung: "Samsung Health : ouvre-le, menu ⋮ › Paramètres › Santé Connect, et autorise-le à partager. Ta montre Galaxy et ta balance passent par lui.",
    srcKcal: "Les kcal : d'une appli de repas qui envoie la nutrition à Santé Connect, par exemple Samsung Health ou Lifesum.",
    srcYazio: "Yazio sur Android n'envoie pas les kcal à Santé Connect. Sur un Samsung, relie Yazio à Samsung Health, puis Samsung Health à Santé Connect. Sinon, tape tes kcal à la main.",
    // iPhone
    iosExplain: "Un raccourci iPhone lit Santé et envoie tes chiffres à TrackLift. Yazio y met tes kcal.",
    ios1: "Relie Yazio à Santé", ios1Text: "Dans Yazio, ouvre ton profil, choisis Apple Santé et autorise tout.",
    ios2: "Crée ton code", ios2Text: "Il relie le raccourci à ton compte. Ne le donne à personne.", makeCode: "Créer mon code", copyCode: "Copier mon code",
    ios3: "Ajoute le raccourci", ios3Link: "Installe-le, puis colle ton code dans la première case Texte.", install: "Installer le raccourci",
    ios3Make: "Dans l'app Raccourcis, touche + et ajoute ces 5 actions, dans l'ordre :",
    make1: "« Texte » : colle ton code.",
    make2: "« Rechercher des échantillons de santé » (tape « santé » dans la recherche) : type Pas, date de début est aujourd'hui, regrouper par Jour.",
    make3: "La même action avec le type Énergie alimentaire (les kcal mangées, en kcal).",
    make4: "« Texte » : colle le modèle, puis remplace MONCODE, MESPAS et MESKCAL par les résultats des actions 1, 2 et 3.", copyModel: "Copier le modèle",
    make5: "« Obtenir le contenu de l'URL » : colle l'adresse, méthode POST, corps de la requête Fichier, fichier = le Texte de l'action 4.", copyUrl: "Copier l'adresse",
    makeSleep: "Pour le sommeil (facultatif) : ajoute « Rechercher des échantillons de santé », type Analyse du sommeil, date de début dans les dernières 24 heures, puis « Calculer des statistiques » : Somme de la Durée. Dans le modèle, remplace MONSOMMEIL par ce résultat.",
    makeName: "Appelle-le « {name} ».",
    ios4: "Essaie", ios4Text: "Autorise tout ce que l'iPhone demande. Le résultat s'affiche en haut de cette page.", run: "Lancer le raccourci",
    ios5: "Rends-le automatique", ios5Text: "Raccourcis › Automatisation › + › App : choisis Yazio, « est fermée » et « Exécuter immédiatement », puis le raccourci {name}. À chaque fois que tu notes un repas, TrackLift se met à jour.",
    // autre
    other: "Ouvre TrackLift sur ton téléphone pour le connecter : sur iPhone avec un raccourci qui lit Santé, sur Android avec l'appli TrackLift."
  },
  en: {
    title: "Health and apps", step: "Automatic steps and calories", close: "Close",
    intro: "Your steps, calories eaten and night's sleep fill in on their own. Nobody else sees them. Calories you type yourself are never replaced.",
    connect: "Connect", connecting: "Connecting…", refresh: "Refresh", refreshing: "Reading…", manage: "Manage permissions",
    connected: "Connected", today: "Today", steps: "Steps", kcal: "Calories eaten", sleep: "Night", sleepAsk: "Also allow sleep", none: "nothing yet", notAllowed: "not allowed",
    weight: "Weight", burned: "Calories burned", moreAsk: "Also allow weight, activities and heart",
    moreText: "With these permissions: your scale fills in your weight, your runs and rides show in your history, your heart rate during the workout is saved, and your workouts go to Samsung Health.",
    last: "Last received: {when}", never: "Nothing received yet",
    cut: "Disconnect", cutTitle: "Disconnect?", cutText: "The shortcut's code will stop working. Steps and calories already received stay.", cutOk: "Disconnect", stay: "Cancel",
    error: "That didn't work, try again later.", copied: "Copied", copy: "Copy",
    hcNo: "Your phone doesn't offer Health Connect (Android 9 or newer is needed).",
    hcInstall: "Health Connect is missing: it's the Google app that gathers your health data.", hcInstallBtn: "Install Health Connect",
    hcExplain: "TrackLift reads your steps, calories, sleep, weight, other activities and heart rate from Health Connect, Android's health record, where Samsung Health and your watch send their data. It only writes your strength workouts there, if you allow it.",
    hcDenied: "Nothing was allowed. If the window no longer opens, use “Manage permissions”.",
    srcTitle: "Where do the numbers come from?",
    srcSteps: "Steps: from your phone, Samsung Health, Google Fit, your watch… Turn on Health Connect in their settings.",
    srcSamsung: "Samsung Health: open it, menu ⋮ › Settings › Health Connect, and allow sharing. Your Galaxy Watch and scale go through it.",
    srcKcal: "Calories: from a food app that sends nutrition to Health Connect, such as Samsung Health or Lifesum.",
    srcYazio: "Yazio on Android doesn't send calories to Health Connect. On a Samsung, link Yazio to Samsung Health, then Samsung Health to Health Connect. Otherwise, type your calories.",
    iosExplain: "An iPhone shortcut reads Health and sends your numbers to TrackLift. Yazio puts your calories there.",
    ios1: "Link Yazio to Health", ios1Text: "In Yazio, open your profile, choose Apple Health and allow everything.",
    ios2: "Create your code", ios2Text: "It links the shortcut to your account. Don't give it to anyone.", makeCode: "Create my code", copyCode: "Copy my code",
    ios3: "Add the shortcut", ios3Link: "Install it, then paste your code in the first Text box.", install: "Install the shortcut",
    ios3Make: "In the Shortcuts app, tap + and add these 5 actions, in order:",
    make1: "“Text”: paste your code.",
    make2: "“Find Health Samples”: type Steps, start date is today, group by Day.",
    make3: "The same action with the type Dietary Energy (in kcal).",
    make4: "“Text”: paste the template, then replace MONCODE, MESPAS and MESKCAL with the results of actions 1, 2 and 3.", copyModel: "Copy the template",
    make5: "“Get Contents of URL”: paste the address, method POST, request body File, file = the Text from action 4.", copyUrl: "Copy the address",
    makeSleep: "For sleep (optional): add “Find Health Samples”, type Sleep Analysis, start date in the last 24 hours, then “Calculate Statistics”: Sum of Duration. In the template, replace MONSOMMEIL with that result.",
    makeName: "Name it “{name}”.",
    ios4: "Try it", ios4Text: "Allow everything the iPhone asks. The result shows at the top of this page.", run: "Run the shortcut",
    ios5: "Make it automatic", ios5Text: "Shortcuts › Automation › + › App: choose Yazio, “Is Closed” and “Run Immediately”, then the {name} shortcut. Each time you log a meal, TrackLift updates.",
    other: "Open TrackLift on your phone to connect it: on iPhone with a shortcut that reads Health, on Android with the TrackLift app."
  }
};
const T = () => TEXT[i18n.getLanguage() === "en" ? "en" : "fr"];
const nf = n => new Intl.NumberFormat(i18n.getLocale(), { maximumFractionDigits: 0 }).format(n);
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

const native = () => window.TrackLiftAndroid?.health || null;
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const platform = () => (native() ? "android" : isIos() ? "ios" : "other");

/* ─── Le Raccourci iPhone ─── */
const projectId = () => firestore.app?.options?.projectId || "trackliftbdd";
const dropUrl = () => `https://firestore.googleapis.com/v1/projects/${projectId()}/databases/(default)/documents:commit`;
/** Ce que le Raccourci envoie : deux textes et l'heure du serveur, dans une boîte qui existe déjà */
const dropModel = () => JSON.stringify({
  writes: [{
    update: {
      name: `projects/${projectId()}/databases/(default)/documents/healthDrops/MONCODE`,
      fields: { pas: { stringValue: "MESPAS" }, kcal: { stringValue: "MESKCAL" }, sommeil: { stringValue: "MONSOMMEIL" } }
    },
    updateMask: { fieldPaths: ["pas", "kcal", "sommeil"] },
    updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }],
    currentDocument: { exists: true }
  }]
});
function newCode() {
  const letters = "abcdefghijklmnopqrstuvwxyz0123456789";
  let code = "";
  while (code.length < 40) for (const n of crypto.getRandomValues(new Uint8Array(64))) if (n < 252 && code.length < 40) code += letters[n % 36];
  return code;
}

let uid = null;
let unsub = null;
let drop = null;            // { code, pas, kcal, at } : boîte du Raccourci
let hc = null;              // { available, steps, kcal } : état de Health Connect
let known = false;          // état de la connexion connu (sinon on ne propose rien)
let lastRead = 0;
let reading = null;
let onChange = null;        // les chiffres du jour ont changé
let onState = null;         // la feuille ouverte se redessine
const burnedByDay = new Map(); // jour → kcal dépensées (gardées en mémoire, jamais sur le compte)
const ACT_DAYS = 30;
const actKey = () => `tl-activities-${uid}`;
const hrKey = () => `tl-hr-tried-${uid}`;
const readJson = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; } };
const writeJson = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* stockage plein */ } };
/** Les nouvelles autorisations (poids, activités, cœur, envoi) ne sont pas toutes données */
const missingMore = () => !!hc && ["weight", "burned", "activities", "heart", "write"].some(k => hc[k] === false);

export const Health = {
  /** À l'ouverture de l'appli (une fois les jours chargés) */
  start(userId, changed) {
    this.stop();
    uid = userId;
    onChange = changed;
    unsub = firestore.collection("healthDrops").where("uid", "==", uid).limit(1).onSnapshot(snap => {
      const doc = snap.docs[0];
      drop = doc ? { code: doc.id, ...doc.data() } : null;
      takeDrop();
      settled();
    }, err => console.warn("[TrackLift] boîte du Raccourci :", err?.code || err));
    this.sync();
  },

  stop() {
    unsub?.();
    unsub = null;
    uid = null;
    drop = null;
    hc = null;
    known = false;
    lastRead = 0;
    onChange = null;
    burnedByDay.clear();
  },

  /** Retour dans l'appli : on relit Health Connect (une fois par minute au plus) */
  async sync({ force = false } = {}) {
    const bridge = native();
    if (!bridge || !uid) return;
    if (reading) return reading;
    if (!force && Date.now() - lastRead < 60000) return;
    const me = uid;
    reading = (async () => {
      try {
        hc = await bridge.status();
        if (uid !== me || !(hc?.steps || hc?.kcal || hc?.sleep)) return;
        const { days } = await bridge.read(7);
        lastRead = Date.now();
        let changed = false;
        for (const day of days || []) {
          if (uid !== me) break;
          if (DB.setDayAuto(day.day, day)) changed = true;
          if (day.burned > 0) burnedByDay.set(day.day, day.burned);
        }
        if (hc.activities && bridge.activities && uid === me) {
          const { list } = await bridge.activities(ACT_DAYS);
          const before = localStorage.getItem(actKey());
          writeJson(actKey(), (list || []).filter(a => a.end > a.start).sort((a, b) => b.start - a.start).slice(0, 60));
          if (localStorage.getItem(actKey()) !== before) changed = true;
        }
        if (hc.heart && bridge.heart && uid === me) await fillHeart(bridge, me);
        if (changed) onChange?.();
      } catch (err) {
        console.warn("[TrackLift] Health Connect :", err?.message || err);
      }
    })();
    await reading;
    reading = null;
    if (uid === me) settled();
  },

  connected() { return !!(drop || hc?.steps || hc?.kcal || hc?.sleep); },
  /** Kcal dépensées un jour (Android, gardées en mémoire) */
  burned(key = localDayKey()) { return burnedByDay.get(key) ?? null; },
  /** Course, vélo… faits avec une autre appli (30 derniers jours, sur ce téléphone) */
  activities() { return uid && native() ? readJson(actKey(), []) : []; },

  /** Séance finie : envoyée à Santé Connect, puis le cœur si la montre l'a déjà donné */
  async afterWorkout(log) {
    const bridge = native();
    if (!bridge || !uid || !log?.id) return;
    try {
      if (!hc) hc = await bridge.status();
      const end = Number(log.date);
      const start = end - (Number(log.durationMs) || 0);
      if (hc?.write && bridge.writeSession && end > start) {
        await bridge.writeSession({ id: String(log.id), start, end, title: String(log.sessionName || "TrackLift").slice(0, 80) });
      }
      if (hc?.heart && bridge.heart) await fillHeart(bridge, uid);
    } catch (err) {
      console.warn("[TrackLift] Santé Connect, séance :", err?.message || err);
    }
  },
  /** La nuit arrive toute seule (Santé Connect autorisé, ou Raccourci qui l'envoie) */
  sleepAuto() { return !!(hc?.sleep || parseSleep(drop?.sommeil)); },
  /** Le téléphone sait se connecter, et ne l'est pas encore */
  canConnect() { return known && !this.connected() && (platform() === "ios" || (platform() === "android" && !!hc && hc.available !== "no")); },

  open() { openHealth(); }
};

/**
 * Le cœur pendant les séances des 3 derniers jours, rangé dans la séance (moyenne et max).
 * La montre envoie parfois ses mesures plus tard : on réessaie jusqu'à 2 jours après la séance.
 */
async function fillHeart(bridge, me) {
  const now = Date.now();
  const tried = readJson(hrKey(), {});
  for (const id of Object.keys(tried)) if (now - tried[id] > 4 * 86400000) delete tried[id];
  const logs = DB.getSessionLogs().filter(log => !log.hr && log.id && Number(log.date) > now - 3 * 86400000 && (Number(log.durationMs) || 0) > 60000);
  for (const log of logs.slice(0, 5)) {
    if (uid !== me) return;
    const end = Number(log.date);
    if (now - end > 2 * 86400000 && tried[log.id]) continue;
    const { avg, max, count } = await bridge.heart(end - Number(log.durationMs), end);
    tried[log.id] = end;
    if (count > 0 && avg > 0 && uid === me) {
      DB.updateSessionLog({ ...log, hr: { avg: Math.round(avg), max: Math.round(max) } });
      onChange?.();
    }
  }
  writeJson(hrKey(), tried);
}

/** L'état de la connexion est connu : la carte d'accueil et la feuille ouverte suivent */
function settled() {
  const first = !known;
  known = native() ? !!hc : true;
  if (first && known) onChange?.();
  onState?.();
}

/** Ce que le Raccourci a déposé, rangé dans le jour où il l'a déposé */
function takeDrop() {
  const at = drop?.at?.toMillis?.();
  if (!at) return;
  const amounts = { steps: parseAmount(drop.pas, "steps"), kcal: parseAmount(drop.kcal, "kcal"), sleep: parseSleep(drop.sommeil) };
  if (DB.setDayAuto(localDayKey(at), amounts)) onChange?.();
}

async function createDrop() {
  if (drop || !uid) return;
  await firestore.collection("healthDrops").doc(newCode()).set({ uid, createdAt: Date.now() });
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* vieux navigateur : méthode d'avant */ }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.cssText = "position:fixed;opacity:0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  return ok;
}

/* ─── La feuille ─── */
const hm = minutes => `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
function todayHtml(t, allowed = { steps: true, kcal: true, sleep: true }) {
  const day = DB.getDay();
  const row = (label, value, unit, ok) => `
    <div class="hl-row"><span>${esc(label)}</span><b>${value != null ? `${nf(value)}<small>${esc(unit)}</small>` : `<i>${esc(ok ? t.none : t.notAllowed)}</i>`}</b></div>`;
  return `<div class="card hl-today">
    <p class="hl-kicker">${esc(t.today)}</p>
    ${row(t.steps, day?.steps ?? null, "", allowed.steps)}
    ${row(t.kcal, day?.kcal ?? null, "kcal", allowed.kcal)}
    ${allowed.burned != null ? row(t.burned, Health.burned(), "kcal", allowed.burned) : ""}
    ${allowed.weight != null ? `<div class="hl-row"><span>${esc(t.weight)}</span><b>${day?.weight != null ? `${new Intl.NumberFormat(i18n.getLocale(), { maximumFractionDigits: 1 }).format(day.weight)}<small>kg</small>` : `<i>${esc(allowed.weight ? t.none : t.notAllowed)}</i>`}</b></div>` : ""}
    <div class="hl-row"><span>${esc(t.sleep)}</span><b>${day?.sleep != null ? esc(hm(day.sleep)) : `<i>${esc(allowed.sleep === false ? t.notAllowed : t.none)}</i>`}</b></div>
  </div>`;
}

function androidHtml(t) {
  if (!hc) return `<p class="pt-text">${esc(t.refreshing)}</p>`;
  const sources = `
    <section class="hl-sources"><h3 class="hl-title">${esc(t.srcTitle)}</h3>
      <p class="pt-text">${esc(t.srcSamsung)}</p><p class="pt-text">${esc(t.srcSteps)}</p><p class="pt-text">${esc(t.srcKcal)}</p><p class="pt-text">${esc(t.srcYazio)}</p></section>`;
  if (hc.available === "no") return `<p class="pt-text">${esc(t.hcNo)}</p>`;
  if (hc.available === "install") return `<p class="pt-text">${esc(t.hcInstall)}</p><button type="button" class="btn btn-primary btn-block" data-hl="install">${esc(t.hcInstallBtn)}</button>${sources}`;
  if (!hc.steps && !hc.kcal && !hc.sleep) return `
    <p class="pt-text">${esc(t.hcExplain)}</p>
    <button type="button" class="btn btn-primary btn-block" data-hl="connect">${esc(t.connect)}</button>
    <p class="ib-msg" role="status"></p>
    <button type="button" class="hero-other hl-link" data-hl="settings">${esc(t.manage)}</button>${sources}`;
  return `
    ${todayHtml(t, hc)}
    <button type="button" class="btn btn-primary btn-block" data-hl="refresh">${esc(t.refresh)}</button>
    ${missingMore() ? `<p class="pt-text mt-12">${esc(t.moreText)}</p><button type="button" class="btn btn-surface btn-block" data-hl="connect">${esc(t.moreAsk)}</button>`
      : hc.sleep === false ? `<button type="button" class="btn btn-surface btn-block mt-12" data-hl="connect">${esc(t.sleepAsk)}</button>` : ""}
    <p class="ib-msg" role="status"></p>
    <button type="button" class="hero-other hl-link" data-hl="${hc.steps && hc.kcal && hc.sleep !== false && !missingMore() ? "settings" : "connect"}">${esc(t.manage)}</button>${sources}`;
}

function iosHtml(t) {
  const at = drop?.at?.toMillis?.();
  const status = drop ? `
    ${todayHtml(t)}
    <p class="hl-last">${esc(at ? fill(t.last, { when: timeAgo(at) }) : t.never)}</p>` : `<p class="pt-text">${esc(t.iosExplain)}</p>`;
  const copy = (what, label) => `<button type="button" class="btn btn-surface btn-sm" data-hl-copy="${what}">${esc(label)}</button>`;
  const make = SHORTCUT_LINK ? `
      <p>${esc(t.ios3Link)}</p><a class="btn btn-primary btn-sm" href="${esc(SHORTCUT_LINK)}" target="_blank" rel="noopener">${esc(t.install)}</a>` : `
      <p>${esc(t.ios3Make)}</p>
      <ol class="hl-make">
        <li>${esc(t.make1)} ${copy("code", t.copyCode)}</li>
        <li>${esc(t.make2)}</li>
        <li>${esc(t.make3)}</li>
        <li>${esc(t.make4)} ${copy("model", t.copyModel)}</li>
        <li>${esc(t.make5)} ${copy("url", t.copyUrl)}</li>
      </ol>
      <p>${esc(t.makeSleep)}</p>
      <p>${esc(fill(t.makeName, { name: SHORTCUT_NAME }))}</p>`;
  const rest = drop ? `
    <li><h3 class="hl-title">${esc(t.ios3)}</h3>${make}</li>
    <li><h3 class="hl-title">${esc(t.ios4)}</h3><p>${esc(t.ios4Text)}</p>
      <a class="btn btn-primary btn-sm" href="shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}">${esc(t.run)}</a></li>
    <li><h3 class="hl-title">${esc(t.ios5)}</h3><p>${esc(fill(t.ios5Text, { name: SHORTCUT_NAME }))}</p></li>` : "";
  return `${status}
    <ol class="hl-steps">
      <li><h3 class="hl-title">${esc(t.ios1)}</h3><p>${esc(t.ios1Text)}</p></li>
      <li><h3 class="hl-title">${esc(t.ios2)}</h3><p>${esc(t.ios2Text)}</p>
        ${drop ? copy("code", t.copyCode) : `<button type="button" class="btn btn-primary btn-sm" data-hl="code">${esc(t.makeCode)}</button>`}
        <p class="ib-msg" role="status"></p></li>
      ${rest}
    </ol>
    ${drop ? `<button type="button" class="text-danger-btn hl-cut" data-hl="cut">${esc(t.cut)}</button>` : ""}`;
}

function otherHtml(t) {
  if (!drop) return `<p class="pt-text">${esc(t.other)}</p>`;
  const at = drop.at?.toMillis?.();
  return `${todayHtml(t)}
    <p class="hl-last">${esc(at ? fill(t.last, { when: timeAgo(at) }) : t.never)}</p>
    <button type="button" class="text-danger-btn hl-cut" data-hl="cut">${esc(t.cut)}</button>`;
}

function openHealth() {
  const t = T();
  const draw = () => {
    if (!sheet.isConnected) return;
    const kind = platform();
    const body = kind === "android" ? androidHtml(t) : kind === "ios" ? iosHtml(t) : otherHtml(t);
    const top = sheet.scrollTop;
    sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.title, t.step)}<p class="pt-text">${esc(t.intro)}</p>${body}</div>`;
    sheet.scrollTop = top;
  };
  const { sheet } = openSheet({ onClose: () => { onState = null; } });
  onState = draw;
  draw();
  sheet.querySelector("#tl-sheet-title")?.focus();
  if (native() && !hc) Health.sync({ force: true });

  const say = (text, ok = false) => {
    const msg = sheet.querySelector(".ib-msg");
    if (msg) { msg.className = `ib-msg ${ok ? "is-ok" : "is-error"}`; msg.textContent = text; }
  };
  sheet.addEventListener("click", async event => {
    const copy = event.target.closest("[data-hl-copy]");
    if (copy) {
      const text = { code: drop?.code, model: dropModel(), url: dropUrl() }[copy.dataset.hlCopy];
      if (text && await copyText(text)) {
        const label = copy.textContent;
        copy.textContent = t.copied;
        setTimeout(() => { copy.textContent = label; }, 1600);
      }
      return;
    }
    const button = event.target.closest("[data-hl]");
    if (!button) return;
    const action = button.dataset.hl;
    const bridge = native();
    button.disabled = true;
    try {
      if (action === "code") await createDrop();
      if (action === "install") await bridge.install();
      if (action === "settings") await bridge.settings();
      if (action === "connect") {
        button.textContent = t.connecting;
        hc = await bridge.connect();
        if (hc?.steps || hc?.kcal || hc?.sleep) await Health.sync({ force: true });
        draw();
        if (!hc?.steps && !hc?.kcal && !hc?.sleep) say(t.hcDenied);
        onChange?.();
      }
      if (action === "refresh") { button.textContent = t.refreshing; await Health.sync({ force: true }); draw(); }
      if (action === "cut" && await confirmCut()) {
        await firestore.doc(`healthDrops/${drop.code}`).delete();
        onChange?.();
      }
    } catch (err) {
      console.warn("[TrackLift] santé :", err?.code || err?.message || err);
      draw();
      say(t.error);
    }
    button.disabled = false;
  });

  /** La confirmation prend la place de la feuille : on la rouvre ensuite */
  async function confirmCut() {
    const yes = await confirmSheet({ title: t.cutTitle, text: t.cutText, confirmLabel: t.cutOk, cancelLabel: t.stay });
    setTimeout(openHealth, 0);
    return yes;
  }
}
