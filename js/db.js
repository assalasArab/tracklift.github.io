import { uid } from "./utils.js?v=20261202d";
import { EXERCISE_SEED } from "./exercises.js?v=20261202d";
import { EXTRA_EXERCISES } from "./exercises-extra.js?v=20261202d";
import { firestore, queueCheck } from "./firebase-config.js?v=20261202d";
import { autoPatch } from "./health-data.js?v=20261202d";
import { getCopy, putCopy, deleteCopy, listCopies } from "./copies.js?v=20261202d";
import { clean, makePatch, isEmptyPatch, applyPatch, mergeRemote, rescue, restore, rolledBack, same, sameDoc } from "./doc-merge.js?v=20261202d";

/* ═══════════════════════════════════════════════════════════
   Données de l'utilisateur.
   - users/<uid> : un document (programmes, séances, nutrition…), gardé en mémoire.
   - users/<uid>/days/<AAAA-MM-JJ> : un petit document par jour (pesée, kcal, pas).
     Une pesée ne peut donc plus être effacée par une autre fenêtre qui réécrit le gros document.
   Protections :
   - chaque fenêtre ouverte écoute le document : un changement fait ailleurs arrive tout seul ;
   - on n'envoie que ce qu'on a changé, posé sur la version du serveur (js/doc-merge.js) :
     une vieille fenêtre qui se réveille ne remet jamais ses anciennes données ;
   - ce qui n'est pas encore envoyé est gardé sur le téléphone et repart tout seul ;
   - chaque appareil garde la dernière bonne version (js/copies.js) : si le compte recule
     (« rev » plus petit), une vieille version de l'appli l'a réécrit, et on le remet ;
   - si le chargement a échoué, on n'écrit rien (jamais un document vide à la place des données) ;
   - les valeurs « undefined » sont retirées (Firestore refuse tout le document sinon).
   ═══════════════════════════════════════════════════════════ */

const INSTANCE = `${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;

/** Jour local au format AAAA-MM-JJ */
export function localDayKey(date = Date.now()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const noonOf = key => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d, 12).getTime(); };

function fromRaw(raw) {
  return {
    profile: raw.profile || null,
    programs: raw.programs || [],
    sessionLogs: raw.sessionLogs || [],
    weightLog: raw.weightLog || [],
    nutrition: raw.nutrition || null,
    exerciseDb: raw.exerciseDb || null,
    customExercises: raw.customExercises || [],
    notion: raw.notion || null,
    purchases: raw.purchases || [],
    morpho: raw.morpho || null,
    rpg: raw.rpg || null,
    activeWorkout: raw.activeWorkout || null,
    deletedIds: raw.deletedIds || [],
    createdAt: raw.createdAt || Date.now()
  };
}

const emptyData = () => ({ profile: null, programs: [], sessionLogs: [], weightLog: [], customExercises: [], purchases: [], deletedIds: [], createdAt: Date.now() });

// erreurs de réseau : on réessaie plus tard, sans déranger
const RETRYABLE = new Set(["unavailable", "failed-precondition", "deadline-exceeded", "aborted", "cancelled", "timeout"]);
const WRITE_TIMEOUT = 20000;
const RETRY_DELAYS = [3000, 8000, 20000, 60000];

function withTimeout(promise, ms) {
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => { const err = new Error("timeout"); err.code = "timeout"; reject(err); }, ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}
/** Les données sans les exercices (toujours pris dans l'appli) : une copie */
const docOf = cache => { const { exercises, ...data } = cache || {}; return clean(data); };

export const DB = {
  currentUserId: null,
  _cache: null,
  _days: new Map(),       // AAAA-MM-JJ → { date, weight, kcal, kcalAuto, steps, weighedAt, updatedAt }
  _daysKnown: false,      // les jours ont bien été lus (sinon on ne remplit rien automatiquement)
  loadFailed: false,
  confirmed: false,       // les données viennent bien du serveur (pas d'une vieille copie du téléphone)
  _base: null,            // dernière version du document reçue du serveur (ce qui a changé depuis = ce qu'on enverra)
  _baseSavedAt: 0,        // sa date
  _baseRev: 0,            // son numéro (monte à chaque enregistrement)
  _known: [],             // bonnes versions gardées par cet appareil : [{ data, rev, savedAt }]
  _saving: false,
  _dirty: false,
  _force: false,
  _retry: 0,
  _retryTimer: null,
  _unsubs: [],
  saveError: null,
  onRemoteChange: null,   // (kind) => …  appelé quand une autre fenêtre / un autre appareil a changé les données
  onSaveState: null,      // (state, error) => …  "ok" | "error" | "blocked"

  setUser(userId) { this.currentUserId = userId; },

  _doc() { return firestore.collection("users").doc(this.currentUserId); },
  _daysCol() { return this._doc().collection("days"); },

  /** Charge les données Firestore dans le cache mémoire */
  async initCloud(userId) {
    this.stopListening();
    this.currentUserId = userId;
    this._days = new Map();
    this._daysKnown = false;
    this.loadFailed = false;
    this.confirmed = false;
    this.saveError = null;
    this._base = null;
    this._baseSavedAt = 0;
    this._baseRev = 0;
    this._known = [];
    this._dirty = false;
    this._force = false;
    this._retry = 0;
    clearTimeout(this._retryTimer);
    const docRef = this._doc();
    let resend = false;
    await this._dropOldQueue(docRef);
    this._known = await this._knownCopies(docRef);
    try {
      const doc = await docRef.get();
      if (doc.exists) {
        const raw = doc.data();
        this.confirmed = !doc.metadata?.fromCache;
        // Ne garder que les champs utiles (exclure exercises stockes par erreur)
        this._setBase(fromRaw(raw), raw.savedAt || 0, raw.rev);
        this._cache = this.confirmed ? this._recover(raw) : clean(this._base);
        if (!sameDoc(this._base, this._cache)) resend = true;
        // changements pas encore envoyés (appli fermée ou réseau coupé) : remis, puis renvoyés
        resend = this._takeOutbox() || resend;
        // exercises stocké par erreur, ou compte pas encore numéroté (rev) : réécrit une fois
        if (raw.exercises || !raw.rev) {
          this._force = true;
          resend = true;
        }
      } else if (doc.metadata?.fromCache) {
        // l'appareil ne connaît pas ce compte et le serveur n'a pas répondu : surtout ne pas en créer un vide
        const err = new Error("absent");
        err.code = "unavailable";
        throw err;
      } else await this._createDoc(docRef);
    } catch (err) {
      // chargement impossible : on travaille sur une copie vide MAIS on n'écrit rien
      console.error("[TrackLift] Firestore load error:", err);
      this.loadFailed = true;
      this._cache = emptyData();
    }
    try {
      const days = await this._daysCol().get();
      days.forEach(snap => this._days.set(snap.id, snap.data()));
      this._daysKnown = true;
    } catch (err) {
      console.warn("[TrackLift] jours (pesées, kcal) indisponibles :", err?.code || err);
    }
    this._resendPendingDays();
    // Les exercices viennent toujours du SEED local
    this._cache.exercises = [...EXERCISE_SEED, ...EXTRA_EXERCISES];
    if (resend) this._saveToCloud();
    return this._cache;
  },

  /** Nouveau compte : créé seulement si le serveur confirme qu'il n'existe pas */
  async _createDoc(docRef) {
    const known = this._known[0]?.data;
    const start = known ? clean(known) : emptyData();
    let found = null;
    const savedAt = Date.now();
    await firestore.runTransaction(async tx => {
      const snap = await tx.get(docRef);
      found = snap.exists ? snap.data() : null;
      if (!found) tx.set(docRef, clean({ ...start, savedAt, savedBy: INSTANCE, rev: this._baseRev + 1 }));
    });
    this.confirmed = true;
    if (found) this._setBase(fromRaw(found), found.savedAt || 0, found.rev);
    else this._setBase(fromRaw(start), savedAt, this._baseRev + 1);
    this._cache = clean(this._base);
  },

  /* ─── Vieille copie complète en attente (anciennes versions) : jetée avant qu'elle n'écrase le compte ─── */
  async _dropOldQueue(docRef) {
    if (!queueCheck.needed) return;
    let stopped = false;
    try {
      const snap = await withTimeout(docRef.get({ source: "cache" }), 4000).catch(() => null);
      if (snap?.exists && snap.metadata.hasPendingWrites) {
        // son contenu est gardé : ce qu'il a en plus sera remis (une séance faite hors ligne, par exemple)
        await putCopy(`${this.currentUserId}:queue`, { data: fromRaw(snap.data()), at: Date.now() });
        await withTimeout(firestore.terminate(), 5000);
        stopped = true;
        await withTimeout(firestore.clearPersistence(), 5000);
      }
    } catch (err) {
      console.warn("[TrackLift] file d'attente :", err?.code || err);
    }
    queueCheck.done();
    if (stopped) {
      location.reload();
      await new Promise(() => {}); // la page se recharge
    }
    await firestore.enableNetwork().catch(() => {});
  },

  /** Bonnes versions gardées par cet appareil, la plus récente d'abord */
  async _knownCopies(docRef) {
    const found = [];
    const [last, queue, snap] = await Promise.all([
      getCopy(`${this.currentUserId}:last`),
      getCopy(`${this.currentUserId}:queue`),
      withTimeout(docRef.get({ source: "cache" }), 2500).catch(() => null) // rien dans l'appareil
    ]);
    const add = (raw, meta) => found.push({ data: fromRaw(raw), rev: Number(meta.rev) || 0, savedAt: Number(meta.savedAt) || 0 });
    if (last?.data) add(last.data, last);
    if (snap?.exists && !snap.metadata.hasPendingWrites) add(snap.data(), snap.data());
    found.sort((a, b) => b.rev - a.rev || b.savedAt - a.savedAt);
    this._baseRev = found[0]?.rev || 0;
    this._queueCopy = queue?.data ? fromRaw(queue.data) : null;
    return found;
  },

  /** Version du serveur, plus ce que l'appareil sait et qu'elle a perdu */
  _recover(raw) {
    let out = fromRaw(raw);
    const known = this._known[0];
    const key = `tl-rescue-2-${this.currentUserId}`;
    let once = false;
    try { once = !localStorage.getItem(key); } catch { /* stockage indisponible */ }
    if (known && rolledBack(raw, known)) {
      console.warn("[TrackLift] compte revenu en arrière : remis depuis cet appareil");
      out = restore(known.data, out);
    } else if (once && !raw.rev) {
      // compte d'avant la numérotation : on remet ce qui a disparu, une seule fois par appareil
      for (const copy of this._known) out = rescue(out, copy.data);
    }
    if (this._queueCopy) {
      out = rescue(out, this._queueCopy);
      this._queueCopy = null;
      deleteCopy(`${this.currentUserId}:queue`);
    }
    try { localStorage.setItem(key, "1"); } catch { /* stockage indisponible */ }
    return clean(out);
  },

  /** Garde ce que l'appareil affiche (une fois le compte confirmé par le serveur), et une copie par jour (7 jours) */
  _keepCopy() {
    clearTimeout(this._copyTimer);
    const userId = this.currentUserId;
    this._copyTimer = setTimeout(async () => {
      if (this.currentUserId !== userId || !this.confirmed || this.loadFailed || !this._base) return;
      const copy = { data: docOf(this._cache), rev: this._baseRev, savedAt: this._baseSavedAt, at: Date.now() };
      await putCopy(`${userId}:last`, copy);
      const day = `${userId}:day:${localDayKey()}`;
      if (!(await getCopy(day))) await putCopy(day, copy);
      const days = (await listCopies(`${userId}:day:`)).map(c => c.id).sort();
      for (const id of days.slice(0, -7)) await deleteCopy(id);
    }, 1500);
  },

  /** Sauvegarde de l'appareil ou du serveur remise en place ; ce qui a été ajouté depuis est gardé */
  restoreFrom(data) {
    if (!this._cache || this.loadFailed || !this._base) return false;
    const exercises = this._cache.exercises;
    const now = docOf(this._cache);
    // la connexion Notion et la séance en cours ne sont pas dans les sauvegardes
    this._cache = { ...restore({ ...fromRaw(data), notion: now.notion, activeWorkout: now.activeWorkout }, now), exercises };
    this._saveToCloud();
    this.onRemoteChange?.("main");
    return true;
  },
  /** Ce qu'on met dans une sauvegarde : tout, sauf la connexion Notion et la séance en cours */
  backupData() {
    const { notion, activeWorkout, ...data } = docOf(this._cache);
    return data;
  },

  _setBase(doc, savedAt, rev) {
    this._base = clean(doc);
    this._baseSavedAt = savedAt || 0;
    this._baseRev = Math.max(this._baseRev, Number(rev) || 0);
    this._keepCopy();
  },

  /* ─── Changements pas encore confirmés par le serveur : gardés sur le téléphone ─── */
  _outboxPrefix() { return `tl-doc-pending-${this.currentUserId}-`; },
  _writeOutbox() {
    const key = this._outboxPrefix() + INSTANCE;
    try {
      const patch = this._base ? makePatch(this._base, this._cache) : null;
      if (isEmptyPatch(patch)) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(patch));
    } catch { /* stockage indisponible : l'envoi en cours suffit */ }
  },
  /** Reprend ce qu'une visite précédente n'a pas pu envoyer ; vrai s'il y avait quelque chose */
  _takeOutbox() {
    const prefix = this._outboxPrefix();
    const found = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(prefix)) found.push({ key, patch: JSON.parse(localStorage.getItem(key) || "null") });
      }
    } catch { /* illisible : ignoré */ }
    const usable = found.filter(f => f.patch && !isEmptyPatch(f.patch)).sort((a, b) => a.patch.at - b.patch.at);
    for (const { patch } of usable) this._cache = applyPatch(this._cache, patch, this._baseSavedAt);
    try { found.forEach(f => localStorage.removeItem(f.key)); } catch { /* rien à effacer */ }
    if (usable.length) this._writeOutbox(); // une seule copie, à notre nom
    return usable.length > 0;
  },

  /** Écoute en direct : les changements faits dans une autre fenêtre ou sur un autre appareil arrivent ici */
  listen(onRemoteChange) {
    this.stopListening();
    if (!this.currentUserId) return;
    this.onRemoteChange = onRemoteChange;
    this._unsubs.push(this._doc().onSnapshot(snap => {
      if (!snap.exists || snap.metadata.hasPendingWrites) return;
      const raw = snap.data();
      if (!snap.metadata.fromCache) this.confirmed = true;
      if (raw.savedBy === INSTANCE || ((raw.savedAt || 0) === this._baseSavedAt && (Number(raw.rev) || 0) >= this._baseRev)) return;
      const info = { rev: Number(raw.rev) || 0, savedAt: raw.savedAt || 0 };
      const known = { rev: this._baseRev, savedAt: this._baseSavedAt };
      // copie du téléphone plus ancienne que ce qu'on a déjà : rien à reprendre
      if (snap.metadata.fromCache && this._base && rolledBack(info, known)) return;
      const remote = fromRaw(raw);
      const exercises = this._cache?.exercises || [...EXERCISE_SEED, ...EXTRA_EXERCISES];
      const recovered = this.loadFailed || !this._base;
      // la version reçue, plus nos changements pas encore envoyés
      const local = docOf(this._cache);
      const merged = recovered ? (snap.metadata.fromCache ? clean(remote) : this._recover(raw))
        : mergeRemote(remote, info, local, makePatch(this._base, local), known);
      this._setBase(remote, raw.savedAt || 0, raw.rev);
      if (!raw.rev) this._force = true;
      this._cache = { ...merged, exercises };
      this.loadFailed = false;
      if (recovered) this.onSaveState?.("ok");
      this.onRemoteChange?.("main");
      // une vieille version de l'appli a écrit sans nos derniers ajouts, ou il nous reste des changements à envoyer
      if (this._force || !sameDoc(this._base, this._cache)) this._saveToCloud();
    }, err => console.warn("[TrackLift] écoute des données :", err?.code || err)));
    this._unsubs.push(this._daysCol().onSnapshot(snap => {
      let changed = false;
      snap.docChanges().forEach(change => {
        const before = this._days.get(change.doc.id) || null;
        if (change.type === "removed") this._days.delete(change.doc.id);
        else this._days.set(change.doc.id, change.doc.data());
        if (!same(this._days.get(change.doc.id) || null, before)) changed = true; // l'ordre des champs ne compte pas
      });
      this._daysKnown = true;
      if (changed) this.onRemoteChange?.("days");
    }, err => console.warn("[TrackLift] écoute des jours :", err?.code || err)));
    // anciennes pesées (dans le gros document) recopiées une fois en documents du jour
    this._copyLegacyWeights();
  },

  stopListening() {
    this._unsubs.forEach(fn => fn());
    this._unsubs = [];
  },

  /** Enregistre ce qui a changé (en arrière-plan, sans les exercices) */
  _saveToCloud() {
    if (!this.currentUserId || !this._cache) return;
    if (this.loadFailed || !this._base) { this.onSaveState?.("blocked"); return; }
    this._writeOutbox();
    if (!this._force && sameDoc(this._base, this._cache)) return;
    this._dirty = true;
    if (!this._saving) this._flush();
  },

  /** Un enregistrement à la fois ; ceux demandés pendant ce temps sont regroupés */
  async _flush() {
    this._saving = true;
    clearTimeout(this._retryTimer);
    while (this._dirty) {
      this._dirty = false;
      try {
        await this._write();
        this._retry = 0;
        if (this.saveError) { this.saveError = null; this.onSaveState?.("ok"); }
      } catch (err) {
        // refus : souvent deux appareils qui enregistrent à la même seconde (le numéro « rev » est déjà pris),
        // on réessaie posé sur la nouvelle version ; un vrai refus finit par s'afficher
        if (RETRYABLE.has(err?.code) || (err?.code === "permission-denied" && this._retry < 3)) this._retryLater();
        else {
          console.error("Firestore save error:", err);
          this.saveError = err;
          this.onSaveState?.("error", err);
        }
        break;
      }
    }
    this._saving = false;
  },

  /** Réseau coupé ou capricieux : le changement reste sur le téléphone et repart tout seul */
  _retryLater() {
    clearTimeout(this._retryTimer);
    const delay = RETRY_DELAYS[Math.min(this._retry, RETRY_DELAYS.length - 1)];
    this._retry += 1;
    this._retryTimer = setTimeout(() => this.sendPending(), delay);
  },

  /** Renvoie tout de suite ce qui attend (retour du réseau, retour dans l'appli) */
  sendPending() {
    if (!this.currentUserId || !this._base || this.loadFailed) return;
    if (!sameDoc(this._base, this._cache)) this._saveToCloud();
  },

  async _write() {
    const userId = this.currentUserId;
    const docRef = this._doc();
    if (navigator.onLine === false) { const err = new Error("offline"); err.code = "unavailable"; throw err; }
    const local = docOf(this._cache);
    const patch = makePatch(this._base, local);
    const baseAt = this._baseSavedAt;
    let written = null;
    let merged = false;
    let savedAt = 0;
    let rev = 0;
    const baseRev = this._baseRev;
    await withTimeout(firestore.runTransaction(async tx => {
      const snap = await tx.get(docRef);
      const server = snap.exists ? snap.data() : null;
      // quelqu'un d'autre a enregistré depuis : nos changements sont posés sur sa version
      const serverRev = Number(server?.rev) || 0;
      merged = !!server && ((server.savedAt || 0) !== baseAt || serverRev < baseRev);
      written = merged ? mergeRemote(fromRaw(server), { rev: serverRev, savedAt: server.savedAt || 0 }, local, patch, { rev: baseRev, savedAt: baseAt }) : local;
      savedAt = Math.max(Date.now(), (server?.savedAt || 0) + 1);
      rev = Math.max(serverRev, baseRev) + 1;
      tx.set(docRef, clean({ ...written, savedAt, savedBy: INSTANCE, rev }));
    }), WRITE_TIMEOUT);
    if (this.currentUserId !== userId) return; // autre compte entre-temps
    this._force = false;
    // changements faits pendant l'envoi : posés par-dessus, ils partiront au tour suivant
    const since = makePatch(local, docOf(this._cache));
    this._setBase(fromRaw(written), savedAt, rev);
    if (merged) {
      this._cache = { ...applyPatch(written, since, 0), exercises: this._cache.exercises };
      this.onRemoteChange?.("main");
    }
    this._writeOutbox();
  },

  /** À appeler quand on retire un élément d'une liste (pour qu'une fusion ne le fasse pas revenir) */
  markDeleted(id) {
    if (!id || !this._cache) return;
    const list = (this._cache.deletedIds || []).filter(item => item.id !== id);
    list.push({ id, at: Date.now() });
    this._cache.deletedIds = list.slice(-300);
  },

  /** Élément remis (annulation d'une suppression) */
  unmarkDeleted(id) {
    if (this._cache?.deletedIds) this._cache.deletedIds = this._cache.deletedIds.filter(item => item.id !== id);
  },

  // ─── Lecture (synchrone depuis le cache) ───────────────
  getData()       { return this._cache; },
  getProfile()    { return this._cache?.profile; },
  getPrograms()   { return this._cache?.programs || []; },
  getExercises()  { return [...(this._cache?.customExercises || []), ...(this._cache?.exercises || [])]; },
  getCustomExercises() { return this._cache?.customExercises || []; },
  getSessionLogs(){ return [...(this._cache?.sessionLogs || [])].sort((a, b) => b.date - a.date); },
  getNutrition()  { return this._cache?.nutrition || null; },
  /** Dernier scan morpho : mesures et verdicts seulement, jamais la photo */
  getMorpho()     { return this._cache?.morpho || null; },
  /** Personnage : classes choisies, points répartis, équipement porté */
  getRpg()        { return this._cache?.rpg || null; },
  /** Séance commencée et pas encore finie (copie de secours sur le compte) */
  getActiveWorkout() { return this._cache?.activeWorkout || null; },
  getNotion()     { return this._cache?.notion || null; },
  /** Pièces débloquées dans la boutique : [{ id: "hair:c6", price, at }] */
  getPurchases()  { return this._cache?.purchases || []; },

  /** Pesées, une par jour : documents du jour, complétés par les anciennes pesées du gros document */
  getWeightLog() {
    const byDay = new Map();
    for (const item of this._cache?.weightLog || []) {
      if (!item || !Number(item.weight)) continue;
      const key = localDayKey(item.date);
      const previous = byDay.get(key);
      if (!previous || item.date > previous.date) byDay.set(key, { id: item.id, date: item.date, weight: item.weight });
    }
    for (const [key, day] of this._days) {
      if (day?.weight == null) continue;
      // le nom du document est le jour de la pesée ; l'heure notée dedans ne sert que si elle tombe bien ce jour-là
      const at = day.weighedAt && localDayKey(day.weighedAt) === key ? day.weighedAt : noonOf(key);
      byDay.set(key, { id: `day-${key}`, date: at, weight: day.weight });
    }
    return [...byDay.values()].sort((a, b) => a.date - b.date);
  },

  /** Les nuits notées : [{ key, sleep }] du plus ancien au plus récent */
  getSleepDays() { return [...this._days.entries()].filter(([, d]) => Number(d?.sleep) > 0).map(([key, d]) => ({ key, sleep: Number(d.sleep) })).sort((a, b) => a.key.localeCompare(b.key)); },

  /** Données d'un jour : { weight, kcal, kcalAuto, steps } (null si rien) */
  getDay(key = localDayKey()) { return this._days.get(key) || null; },

  /** Les derniers jours renseignés (pesée, kcal ou pas), du plus récent au plus ancien */
  getRecentDays(count = 14) {
    const keys = new Set([...this._days.keys(), ...this.getWeightLog().map(item => localDayKey(item.date))]);
    const weights = new Map(this.getWeightLog().map(item => [localDayKey(item.date), item.weight]));
    return [...keys].sort().reverse().slice(0, count).map(key => ({
      key, weight: weights.get(key) ?? null, kcal: this._days.get(key)?.kcal ?? null, steps: this._days.get(key)?.steps ?? null
    })).filter(day => day.weight != null || day.kcal != null || day.steps != null);
  },

  /** Enregistre la pesée et / ou les kcal d'un jour (un petit document, jamais écrasé par une autre fenêtre) */
  setDay(key, patch) {
    const next = clean({ ...(this._days.get(key) || {}), ...patch, date: key, updatedAt: Date.now() });
    this._days.set(key, next);
    if (!this.currentUserId) return next;
    this._pendingDay(key, next);
    this._daysCol().doc(key).set(next, { merge: true }).then(() => this._pendingDone(key, next.updatedAt)).catch(err => {
      console.error("[TrackLift] jour non enregistré :", err);
      // règles pas encore mises à jour : la pesée part quand même, dans l'ancien format
      if (err?.code === "permission-denied" && patch.weight != null && this._cache) {
        const list = (this._cache.weightLog || []).filter(item => localDayKey(item.date) !== key);
        list.push({ id: `w-${key}`, date: next.weighedAt || Date.now(), weight: Number(patch.weight) });
        this._cache.weightLog = list;
        this._saveToCloud();
        return;
      }
      this.onSaveState?.("error", err);
    });
    return next;
  },

  /**
   * Geste commercial (code cadeau réservé à un compte) : remet une pesée les jours sans pesée
   * entre deux dates (AAAA-MM-JJ, incluses), avec le poids du dernier jour connu.
   * Renvoie le nombre de jours remis.
   */
  fillMissingDays(from, to) {
    const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
    if (!DAY_RE.test(from) || !DAY_RE.test(to) || from > to || !this.currentUserId) return 0;
    const log = this.getWeightLog();
    const weighed = new Set(log.map(item => localDayKey(item.date)));
    let added = 0;
    for (let at = noonOf(from), n = 0; n < 92; at += 86400000, n++) {
      const key = localDayKey(at);
      if (key > to) break;
      if (weighed.has(key)) continue;
      const before = log.filter(item => item.date < at).pop() || log[0];
      const weight = Number(before?.weight);
      if (!(weight >= 20 && weight <= 300)) continue;
      this.setDay(key, { weight, weighedAt: at });
      added++;
    }
    if (added) this.onRemoteChange?.("days");
    return added;
  },

  /* Copie de secours des jours sur le téléphone : sur iPhone, fermer l'appli juste après
     une pesée peut couper l'envoi. Tant que le serveur n'a pas confirmé, la pesée reste
     ici et repart à la prochaine ouverture. */
  _pendingKey() { return `tl-days-pending-${this.currentUserId}`; },
  _readPending() {
    try { return JSON.parse(localStorage.getItem(this._pendingKey()) || "{}") || {}; } catch { return {}; }
  },
  _writePending(map) {
    try {
      if (Object.keys(map).length) localStorage.setItem(this._pendingKey(), JSON.stringify(map));
      else localStorage.removeItem(this._pendingKey());
    } catch { /* stockage indisponible */ }
  },
  _pendingDay(key, day) { const map = this._readPending(); map[key] = day; this._writePending(map); },
  _pendingDone(key, updatedAt) {
    const map = this._readPending();
    if (map[key] && map[key].updatedAt <= updatedAt) { delete map[key]; this._writePending(map); }
  },
  _resendPendingDays() {
    if (!this.currentUserId) return;
    const map = this._readPending();
    for (const [key, day] of Object.entries(map)) {
      const server = this._days.get(key);
      // déjà arrivé (ou plus récent sur le serveur) : rien à renvoyer
      if (server && (server.updatedAt || 0) >= (day.updatedAt || 0)) { this._pendingDone(key, day.updatedAt); continue; }
      const next = { ...(server || {}), ...day };
      this._days.set(key, next);
      this._daysCol().doc(key).set(next, { merge: true })
        .then(() => this._pendingDone(key, day.updatedAt))
        .catch(err => console.warn("[TrackLift] pesée en attente :", err?.code || err));
    }
  },

  /** Recopie les pesées de l'ancien format vers les documents du jour (une seule fois par jour manquant) */
  _copyLegacyWeights() {
    if (this.loadFailed || !this.currentUserId) return;
    const missing = new Map();
    for (const item of this._cache?.weightLog || []) {
      if (!item || !Number(item.weight)) continue;
      const key = localDayKey(item.date);
      if (this._days.has(key)) continue;
      const previous = missing.get(key);
      if (!previous || item.date > previous.weighedAt) missing.set(key, { date: key, weight: Number(item.weight), weighedAt: item.date, updatedAt: Date.now() });
    }
    const entries = [...missing.entries()];
    for (let i = 0; i < entries.length; i += 400) {
      const batch = firestore.batch();
      entries.slice(i, i + 400).forEach(([key, day]) => {
        this._days.set(key, day);
        batch.set(this._daysCol().doc(key), day, { merge: true });
      });
      batch.commit().catch(err => console.warn("[TrackLift] recopie des pesées :", err?.code || err));
    }
  },

  // ─── Ecriture (cache + Firestore) ─────────────────────
  saveData(data) {
    this._cache = data;
    this._saveToCloud();
  },

  /** Une seule pesée par jour : remplace celle du jour si elle existe déjà */
  setDayWeight(weight) {
    this.setDay(localDayKey(), { weight: Number(weight), weighedAt: Date.now() });
    return this.getWeightLog();
  },

  addWeight(weight) { return this.setDayWeight(weight); },

  /** Kcal mangées aujourd'hui, tapées à la main (null pour effacer) */
  setDayKcal(kcal, key = localDayKey()) {
    this.setDay(key, { kcal: kcal == null ? null : Math.round(Number(kcal)), ...(this._days.get(key)?.kcalAuto ? { kcalAuto: false } : {}) });
  },

  /** Nuit de sommeil (minutes), tapée à la main (null pour effacer) : rangée le jour du réveil */
  setDaySleep(minutes, key = localDayKey()) {
    this.setDay(key, { sleep: minutes == null ? null : Math.round(Number(minutes)), ...(this._days.get(key)?.sleepAuto ? { sleepAuto: false } : {}) });
  },

  /** Pas et kcal venus de Santé ou d'une autre appli ; vrai si quelque chose a changé */
  setDayAuto(key, amounts) {
    if (!this._daysKnown || !this.currentUserId || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    const patch = autoPatch(this._days.get(key), amounts);
    if (patch) this.setDay(key, patch);
    return !!patch;
  },

  /** Débloque une pièce (une seule fois par pièce) */
  addPurchase(item) {
    return this.addPurchases([item]);
  },

  /** Plusieurs entrées d'un coup (un seul enregistrement) ; celles déjà présentes sont ignorées */
  addPurchases(items) {
    const data = this.getData();
    if (!data) return false;
    const have = new Set((data.purchases || []).map(p => p.id));
    const fresh = items.filter(item => item && !have.has(item.id));
    if (!fresh.length) return false;
    data.purchases = [...(data.purchases || []), ...fresh];
    this.saveData(data);
    return true;
  },

  /** Connexion Notion de l'utilisateur (jeton OAuth) ; null = déconnecté. Exclue de l'export JSON. */
  setNotion(connection) {
    const data = this.getData();
    if (!data) return;
    data.notion = connection || null;
    this.saveData(data);
  },

  /** save: false = changé seulement en mémoire, partira avec le prochain enregistrement */
  setActiveWorkout(entry, { save = true } = {}) {
    const data = this.getData();
    if (!data) return;
    data.activeWorkout = entry || null;
    if (save) this.saveData(data);
  },

  saveRpg(rpg) {
    const data = this.getData();
    if (!data) return;
    data.rpg = rpg || null;
    this.saveData(data);
  },

  saveMorpho(result) {
    const data = this.getData();
    if (!data) return;
    data.morpho = result || null;
    this.saveData(data);
  },

  saveNutrition(profile) {
    const data = this.getData();
    if (!data) return;
    data.nutrition = profile || null;
    this.saveData(data);
  },

  /** Ajoute ou remplace un exercice personnel */
  saveCustomExercise(exercise) {
    const data = this.getData();
    const list = (data.customExercises || []).filter(item => item.id !== exercise.id);
    data.customExercises = [exercise, ...list];
    this.saveData(data);
    return exercise;
  },

  /** Supprime un exercice personnel et le retire des séances de programme */
  deleteCustomExercise(id) {
    const data = this.getData();
    this.markDeleted(id);
    data.customExercises = (data.customExercises || []).filter(item => item.id !== id);
    (data.programs || []).forEach(program => (program.sessions || []).forEach(session => {
      session.exerciseIds = (session.exerciseIds || []).filter(item => item !== id);
      if (session.plan) delete session.plan[id];
    }));
    this.saveData(data);
  },

  createProgram({ name, description }) {
    const data = this.getData();
    const program = { id: uid(), name, description, sessions: [], createdAt: Date.now() };
    data.programs.push(program);
    this.saveData(data);
    return program;
  },

  addProgram(program) {
    const data = this.getData();
    data.programs.push(program);
    this.saveData(data);
    return program;
  },

  /** Supprime un programme */
  deleteProgram(id) {
    const data = this.getData();
    this.markDeleted(id);
    data.programs = (data.programs || []).filter(program => program.id !== id);
    this.saveData(data);
  },

  addSessionLogs(logs) {
    const data = this.getData();
    data.sessionLogs.push(...logs);
    this.saveData(data);
    return logs.length;
  },

  updateProfile(patch) {
    const data = this.getData();
    data.profile = { ...(data.profile || {}), ...patch };
    this.saveData(data);
    return data.profile;
  },

  /** Retire une séance de l'historique et la renvoie (pour pouvoir l'annuler) */
  deleteSessionLog(id) {
    const data = this.getData();
    const index = data.sessionLogs.findIndex(log => log.id === id);
    if (index < 0) return null;
    const [removed] = data.sessionLogs.splice(index, 1);
    this.markDeleted(id);
    this.saveData(data);
    return removed;
  },

  /** Séance passée modifiée : remplace celle qui a le même identifiant */
  updateSessionLog(log) {
    const data = this.getData();
    if (!data) return null;
    const index = data.sessionLogs.findIndex(item => item.id === log.id);
    if (index < 0) return null;
    data.sessionLogs = data.sessionLogs.map(item => (item.id === log.id ? log : item));
    this.saveData(data);
    return log;
  },

  saveSessionLog(log) {
    const data = this.getData();
    this.unmarkDeleted(log.id); // séance remise (annulation) : elle peut revenir
    data.sessionLogs.push(log);
    this.saveData(data);
    return log;
  },

  exportCurrentData() {
    const data = this.getData();
    return {
      profile: data.profile,
      programs: data.programs,
      sessionLogs: data.sessionLogs,
      weightLog: this.getWeightLog(),
      days: [...this._days.values()].sort((a, b) => String(a.date).localeCompare(String(b.date))),
      nutrition: data.nutrition || null,
      morpho: data.morpho || null,
      rpg: data.rpg || null,
      customExercises: data.customExercises || [],
      exportDate: new Date().toISOString()
    };
  },

  // ─── Migration localStorage → Firestore ───────────────
  async migrateFromLocal() {
    let migrated = false;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith("tracklift_data_")) continue;
      try {
        const localData = JSON.parse(localStorage.getItem(key));
        if (!localData) continue;
        const data = this.getData();
        if (localData.programs?.length)    data.programs    = [...data.programs, ...localData.programs];
        if (localData.sessionLogs?.length) data.sessionLogs = [...data.sessionLogs, ...localData.sessionLogs];
        if (localData.weightLog?.length)   data.weightLog   = [...data.weightLog, ...localData.weightLog];
        this.saveData(data);
        localStorage.removeItem(key);
        migrated = true;
      } catch { /* ignore corrupt entries */ }
    }
    localStorage.removeItem("tracklift_users");
    localStorage.removeItem("tracklift_session");
    return migrated;
  }
};
