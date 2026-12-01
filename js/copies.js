/* ═══════════════════════════════════════════════════════════
   Copies de secours sur l'appareil (IndexedDB « tl-copies »), à part du cache de Firebase
   qui, lui, est toujours remplacé par ce que dit le serveur.
   Rien ici ne doit jamais bloquer l'appli : en cas de souci, on répond « rien ».
   ═══════════════════════════════════════════════════════════ */

let opening = null;

function openDb() {
  opening ||= new Promise((resolve, reject) => {
    const request = indexedDB.open("tl-copies", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("copies", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("bloqué"));
  });
  return opening;
}

/** Sur iPhone, IndexedDB peut ne jamais répondre : on n'attend pas plus de 3 secondes */
async function run(mode, action, fallback) {
  let timer;
  const late = new Promise(resolve => { timer = setTimeout(() => resolve(fallback), 3000); });
  const work = (async () => {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const request = action(db.transaction("copies", mode).objectStore("copies"));
      request.onsuccess = () => resolve(request.result ?? fallback);
      request.onerror = () => reject(request.error);
    });
  })().catch(err => {
    opening = null;
    console.warn("[TrackLift] copie de secours :", err?.message || err);
    return fallback;
  });
  const result = await Promise.race([work, late]);
  clearTimeout(timer);
  return result;
}

export const getCopy = id => run("readonly", store => store.get(id), null);
export const putCopy = (id, copy) => run("readwrite", store => store.put({ ...copy, id }), null);
export const deleteCopy = id => run("readwrite", store => store.delete(id), null);
/** Copies dont le nom commence par « prefix » */
export const listCopies = prefix => run("readonly", store => store.getAll(IDBKeyRange.bound(prefix, `${prefix}￿`)), []);
