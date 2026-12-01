/* ═══════════════════════════════════════════════════════════
   Fusion du document de l'utilisateur (sans Firebase ni écran).
   Un appareil n'envoie jamais « tout son document » : il envoie seulement
   ce qu'il a changé depuis la dernière version reçue (makePatch), posé sur
   la version du serveur (applyPatch). Une vieille fenêtre qui se réveille ne
   peut donc plus remettre un ancien héros, ni effacer des séances ou des achats.
   - listes (programmes, séances, achats…) : élément par élément, par identifiant ;
   - le reste (profil, nutrition, personnage…) : champ par champ ;
   - même champ changé des deux côtés : le changement le plus récent gagne ;
   - même programme changé des deux côtés : fusionné séance par séance ;
   - « rev » monte à chaque enregistrement : s'il recule, une vieille version de l'appli a
     réécrit tout le compte, et la bonne version (celle de l'appareil) est remise (restore).
   ═══════════════════════════════════════════════════════════ */

export const LIST_KEYS = ["programs", "sessionLogs", "weightLog", "customExercises", "purchases"];
const FIELD_KEYS = ["profile", "nutrition", "exerciseDb", "notion", "morpho", "rpg", "activeWorkout"];
// remplacés d'un bloc : mélanger deux séances en cours ou deux scans n'aurait pas de sens
const WHOLE = new Set(["notion", "morpho", "activeWorkout"]);
// listes où le plus récent se met devant
const NEWEST_FIRST = new Set(["customExercises"]);

const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);

/** Retire les undefined (refusés par Firestore) et les nombres impossibles ; renvoie une copie */
export function clean(value) {
  if (Array.isArray(value)) return value.map(item => (item === undefined ? null : clean(item)));
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, item] of Object.entries(value)) if (item !== undefined) out[key] = clean(item);
    return out;
  }
  if (typeof value === "number" && !Number.isFinite(value)) return null;
  return value;
}

/** Texte comparable : l'ordre des champs ne compte pas */
export function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (isObj(value)) return `{${Object.keys(value).filter(k => value[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${stable(value[k])}`).join(",")}}`;
  if (value === undefined || (typeof value === "number" && !Number.isFinite(value))) return "null";
  return JSON.stringify(value);
}
export const same = (a, b) => stable(a ?? null) === stable(b ?? null);
const comparable = doc => Object.fromEntries([...LIST_KEYS, ...FIELD_KEYS, "deletedIds"].map(k => [k, doc?.[k] ?? null]));
export const sameDoc = (a, b) => stable(comparable(a)) === stable(comparable(b));

/* ─── Supprimés : gardés quelques mois pour qu'une fusion ne les fasse pas revenir ─── */
export function tombstones(...docs) {
  const map = new Map();
  for (const doc of docs) for (const item of doc?.deletedIds || []) {
    if (item?.id) map.set(item.id, Math.max(map.get(item.id) || 0, Number(item.at) || 0));
  }
  return map;
}
export function pruneTombstones(map) {
  const limit = Date.now() - 120 * 86400000;
  return [...map.entries()].filter(([, at]) => at >= limit).sort((a, b) => a[1] - b[1]).slice(-300).map(([id, at]) => ({ id, at }));
}

/* ─── Ce qui a changé entre « base » (dernière version reçue) et « local » ─── */
function diffInto(path, before, after, out, whole = false) {
  if (same(before, after)) return;
  // rien avant, un objet maintenant : champ par champ aussi (ne pas remplacer tout ce qu'un autre appareil y a mis)
  if (!whole && isObj(after) && (isObj(before) || before == null)) {
    const old = before || {};
    for (const key of new Set([...Object.keys(old), ...Object.keys(after)])) diffInto([...path, key], old[key], after[key], out);
    return;
  }
  out.push({ path, value: clean(after) ?? null, was: clean(before) ?? null, ...(after === undefined ? { gone: true } : {}) });
}

export function makePatch(base, local, at = Date.now()) {
  const patch = { at, lists: {}, set: [], deleted: [], restored: [] };
  for (const key of LIST_KEYS) {
    const known = new Map();
    for (const item of base?.[key] || []) if (item?.id) known.set(item.id, [...(known.get(item.id) || []), stable(item)]);
    const changed = [];
    for (const item of local?.[key] || []) {
      if (!item?.id) continue;
      const versions = known.get(item.id);
      if (versions?.includes(stable(item))) continue;
      changed.push({ item: clean(item), was: versions ? versions[0] : null });
    }
    // anciens éléments sans identifiant : la liste entière
    const loose = doc => (doc?.[key] || []).filter(item => item && !item.id);
    const looseChanged = !same(loose(base), loose(local));
    if (changed.length || looseChanged) patch.lists[key] = { changed, ...(looseChanged ? { loose: clean(loose(local)) } : {}) };
  }
  for (const key of FIELD_KEYS) diffInto([key], base?.[key] ?? null, local?.[key] ?? null, patch.set, WHOLE.has(key));
  const tombBase = tombstones(base);
  const tombLocal = tombstones(local);
  for (const [id, when] of tombLocal) if (!tombBase.has(id)) patch.deleted.push({ id, at: when });
  // suppression annulée : l'élément est de nouveau dans une liste
  const alive = new Set(LIST_KEYS.flatMap(key => (local?.[key] || []).map(item => item?.id).filter(Boolean)));
  for (const id of tombBase.keys()) if (!tombLocal.has(id) && alive.has(id)) patch.restored.push(id);
  return patch;
}

export const isEmptyPatch = patch => !patch || (!Object.keys(patch.lists || {}).length && !patch.set?.length && !patch.deleted?.length && !patch.restored?.length);

/* ─── Même élément changé des deux côtés : fusion à trois (avant, moi, l'autre) ─── */
const allIds = list => list.every(x => isObj(x) && x.id);
const allPlain = list => list.every(x => typeof x === "string" || typeof x === "number");
const byId = list => new Map(list.map(x => [x.id, x]));

function mergeIdLists(was, mine, theirs, mineWins) {
  const w = byId(was), m = byId(mine), t = byId(theirs);
  const order = mineWins ? [...m.keys(), ...t.keys()] : [...t.keys(), ...m.keys()];
  const out = [];
  for (const id of new Set(order)) {
    if (m.has(id) && t.has(id)) out.push(merge3(w.get(id), m.get(id), t.get(id), mineWins));
    // présent d'un seul côté : ajouté (ou changé) → gardé ; là avant et pas touché → l'autre l'a retiré
    else {
      const only = m.get(id) ?? t.get(id);
      if (!w.has(id) || !same(w.get(id), only)) out.push(clean(only));
    }
  }
  return out;
}
function mergeSets(was, mine, theirs, mineWins) {
  const w = new Set(was), m = new Set(mine), t = new Set(theirs);
  const order = mineWins ? [...m, ...t] : [...t, ...m];
  return [...new Set(order)].filter(x => (m.has(x) && t.has(x)) || !w.has(x));
}

export function merge3(was, mine, theirs, mineWins) {
  if (same(mine, theirs) || same(was, mine)) return clean(theirs);
  if (same(was, theirs)) return clean(mine);
  if (isObj(mine) && isObj(theirs)) {
    const out = {};
    for (const key of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
      const value = merge3(isObj(was) ? was[key] : undefined, mine[key], theirs[key], mineWins);
      if (value !== undefined) out[key] = value;
    }
    return out;
  }
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    const before = Array.isArray(was) ? was : [];
    const all = [...before, ...mine, ...theirs];
    if (allIds(all)) return mergeIdLists(before, mine, theirs, mineWins);
    if (allPlain(all)) return mergeSets(before, mine, theirs, mineWins);
  }
  return clean(mineWins ? mine : theirs);
}

/**
 * Pose un changement sur une version du document (souvent plus récente que celle d'où il vient).
 * remoteAt : date de cette version ; si un même champ a changé des deux côtés, le plus récent gagne.
 */
export function applyPatch(remote, patch, remoteAt = 0) {
  const out = clean(remote);
  if (!patch) return out;
  const mineWins = (Number(patch.at) || 0) >= (Number(remoteAt) || 0);
  const tomb = tombstones(remote, { deletedIds: patch.deleted });
  for (const id of patch.restored || []) tomb.delete(id);
  for (const key of LIST_KEYS) {
    const mine = patch.lists?.[key];
    const list = (out[key] || []).filter(item => !(item?.id && tomb.has(item.id)));
    const index = new Map(list.map((item, i) => [item?.id, i]));
    const added = [];
    for (const { item, was } of mine?.changed || []) {
      if (!item?.id || tomb.has(item.id)) continue;
      const i = index.get(item.id);
      if (i === undefined) added.push(clean(item));
      else list[i] = merge3(was ? JSON.parse(was) : null, item, list[i], mineWins);
    }
    let next = NEWEST_FIRST.has(key) ? [...added, ...list] : [...list, ...added];
    if (mine?.loose) next = [...next.filter(item => item?.id), ...clean(mine.loose)];
    out[key] = next;
  }
  for (const { path, value, was, gone } of patch.set || []) {
    let node = out;
    for (const key of path.slice(0, -1)) {
      if (!isObj(node[key])) node[key] = {};
      node = node[key];
    }
    const last = path[path.length - 1];
    // champ absent chez moi et rempli « à vide » (0, faux) : ce que l'autre appareil a mis reste
    if (was == null && (value === 0 || value === false || value === "") && node[last] != null) continue;
    if (!same(node[last], was) && !mineWins) continue;
    if (gone && path.length > 1) delete node[last];
    else node[last] = clean(value);
  }
  out.deletedIds = pruneTombstones(tomb);
  return out;
}

/** Ce qui manque dans « mine » est pris dans « other » ; rien de ce qui y est n'est changé */
function fillIn(mine, other) {
  if (mine == null) return clean(other);
  if (isObj(mine) && isObj(other)) {
    const out = {};
    for (const key of new Set([...Object.keys(mine), ...Object.keys(other)])) {
      const value = fillIn(mine[key], other[key]);
      if (value !== undefined) out[key] = value;
    }
    return out;
  }
  if (Array.isArray(mine) && Array.isArray(other) && other.length && allIds([...mine, ...other])) {
    const o = byId(other), m = byId(mine);
    return [...mine.map(x => fillIn(x, o.get(x.id))), ...other.filter(x => !m.has(x.id)).map(clean)];
  }
  return clean(mine);
}

/** La version « remote » est-elle un retour en arrière par rapport à ce qu'on connaît ? */
export function rolledBack(remote, known) {
  const r = Number(remote?.rev) || 0, k = Number(known?.rev) || 0;
  if (r || k) return r < k;
  return (Number(remote?.savedAt) || 0) < (Number(known?.savedAt) || 0);
}

/**
 * Une vieille version a réécrit le compte (ou on revient à une sauvegarde) : « mine » est la bonne version.
 * Ce que l'autre a en plus (une séance faite entre-temps…) est gardé aussi.
 */
export function restore(mine, other) {
  const out = clean(mine);
  const tomb = tombstones(mine, other);
  for (const key of LIST_KEYS) for (const item of mine?.[key] || []) if (item?.id) tomb.delete(item.id);
  for (const key of LIST_KEYS) {
    const own = mine?.[key] || [];
    const have = new Set(own.map(item => item?.id).filter(Boolean));
    const theirs = byId((other?.[key] || []).filter(item => item?.id));
    const list = own.map(item => (key === "programs" && item?.id && theirs.has(item.id) ? fillIn(item, theirs.get(item.id)) : clean(item)));
    const extra = [...theirs.values()].filter(item => !have.has(item.id) && !tomb.has(item.id)).map(clean);
    out[key] = NEWEST_FIRST.has(key) ? [...extra, ...list] : [...list, ...extra];
  }
  for (const key of FIELD_KEYS) {
    const a = mine?.[key] ?? null, b = other?.[key] ?? null;
    if (key === "activeWorkout") out[key] = clean(a);
    else if (WHOLE.has(key)) out[key] = clean(a ?? b);
    else if (key === "rpg") out[key] = isObj(a) ? { ...clean(b || {}), ...Object.fromEntries(Object.entries(clean(a)).filter(([, v]) => v != null)) } : clean(b);
    else out[key] = fillIn(a, b) ?? null;
  }
  out.deletedIds = pruneTombstones(tomb);
  return out;
}

/** Séances de programme que la version a perdues, remises depuis « kept » */
function fillPrograms(out, kept) {
  const mine = byId((kept?.programs || []).filter(p => p?.id));
  out.programs = (out.programs || []).map(p => (p?.id && mine.has(p.id) ? fillIn(p, mine.get(p.id)) : p));
  return out;
}

/**
 * Version reçue du serveur + ce que cet appareil a (local) et veut envoyer (patch).
 * info : { rev, savedAt } de la version reçue ; known : ceux de la dernière version connue ici.
 */
export function mergeRemote(remote, info, local, patch, known) {
  if (rolledBack(info, known)) return restore(local, remote);
  const out = reconcile(remote, local, patch, Number(info.savedAt) || 0);
  // même numéro mais autre contenu : deux appareils ont réparé le compte chacun de leur côté
  const fork = !!info.rev && info.rev === known.rev && info.savedAt !== known.savedAt;
  return fork ? fillPrograms(out, local) : out;
}

const sumOf = alloc => Object.values(alloc || {}).reduce((n, v) => n + (Number(v) || 0), 0);
/**
 * Récupération (une fois par appareil) : « kept » est la copie que l'appareil avait gardée d'avant.
 * On remet ce qui a disparu du serveur sans avoir été supprimé : séances, achats, programmes, parties du héros.
 * Stats et voie : seulement si celles du serveur sont une version plus ancienne (les points placés ne font que monter ;
 * une remise à zéro voulue laisse une répartition vide, qu'on respecte).
 */
export function rescue(server, kept) {
  const out = fillPrograms(reconcile(server, kept, null), kept);
  const now = server?.rpg, old = kept?.rpg;
  if (isObj(now) && isObj(old)) {
    const a = now.alloc, b = old.alloc;
    if (isObj(a) && isObj(b) && sumOf(a) > 0 && sumOf(b) > sumOf(a) && Object.keys(a).every(k => (Number(b[k]) || 0) >= (Number(a[k]) || 0))) out.rpg.alloc = clean(b);
    const p = now.path, q = old.path;
    if (Array.isArray(p) && Array.isArray(q) && p.length && q.length > p.length && p.every((id, i) => q[i] === id)) out.rpg.path = [...q];
  }
  return out;
}

/**
 * Version du serveur + mes changements, sans rien perdre de ce que j'ai :
 * une vieille version de l'appli peut encore réécrire tout le document ;
 * ce qui a disparu sans avoir été supprimé (séance, achat, apparence du héros) est remis.
 */
export function reconcile(remote, local, patch, remoteAt = 0) {
  const out = applyPatch(remote, patch, remoteAt);
  const tomb = tombstones(out);
  for (const key of LIST_KEYS) {
    const have = new Set((out[key] || []).map(item => item?.id).filter(Boolean));
    const lost = (local?.[key] || []).filter(item => item?.id && !have.has(item.id) && !tomb.has(item.id)).map(clean);
    if (lost.length) out[key] = [...(out[key] || []), ...lost];
  }
  // le personnage : une partie absente n'est jamais un choix (changer de voie laisse une liste vide)
  if (isObj(local?.rpg)) {
    const rpg = isObj(out.rpg) ? out.rpg : {};
    for (const [key, value] of Object.entries(local.rpg)) if (value != null && rpg[key] == null) rpg[key] = clean(value);
    out.rpg = rpg;
  }
  return out;
}
