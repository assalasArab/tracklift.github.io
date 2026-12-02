/* ═══════════════════════════════════════════════════════════
   Geste « retour » (bouton retour d'Android, balayage depuis le bord sur iPhone) :
   il ferme la fenêtre ouverte (feuille, petite fenêtre, menu) au lieu de quitter la page.
   Chaque fenêtre ouverte ajoute une étape à l'historique du navigateur ;
   la fermer autrement (✕, fond, Échap) retire cette étape.
   Une fenêtre qui en remplace une autre juste après (menu → Trophées) reprend son étape :
   le retour en arrière est donc attendu un court instant avant d'être fait.
   ═══════════════════════════════════════════════════════════ */
const stack = [];          // [{ id, close, done }] : la dernière ouverte en haut
let skipPops = 0;          // retours provoqués par nous-mêmes : à ignorer
let pendingBack = null;    // retour en arrière prévu (annulé si une fenêtre s'ouvre entre-temps)
let serial = 0;

window.addEventListener("popstate", () => {
  if (skipPops > 0) { skipPops--; return; }
  const top = stack.pop();
  if (!top) return;
  // fermée par le geste : plus d'étape à retirer
  top.done = true;
  try { top.close(); } catch (err) { console.warn("[TrackLift] retour :", err); }
});

/** Une fenêtre s'ouvre ; close() la ferme. Renvoie { done(), take(close) } */
export function openLayer(close) {
  const entry = { id: ++serial, close, done: false };
  try {
    if (pendingBack) {
      // une fenêtre vient de se fermer : la nouvelle prend sa place dans l'historique
      clearTimeout(pendingBack);
      pendingBack = null;
      history.replaceState({ ...(history.state || {}), tlLayer: entry.id }, "");
    } else history.pushState({ ...(history.state || {}), tlLayer: entry.id }, "");
  } catch { return { done() {}, take() { return null; } }; }
  stack.push(entry);
  return {
    /** La fenêtre a été fermée autrement (✕, fond, Échap) : on retire son étape */
    done() {
      if (entry.done) return;
      entry.done = true;
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      if (history.state?.tlLayer !== entry.id) return;
      clearTimeout(pendingBack);
      pendingBack = setTimeout(() => {
        pendingBack = null;
        if (history.state?.tlLayer !== entry.id) return;
        skipPops++;
        history.back();
      }, 80);
    },
    /** Une autre fenêtre prend sa place tout de suite : elle garde la même étape */
    take(nextClose) {
      if (entry.done) return null;
      entry.close = nextClose;
      return this;
    }
  };
}
