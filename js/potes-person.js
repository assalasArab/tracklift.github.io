/* ═══════════════════════════════════════════════════════════
   Fiche d'une personne vue ailleurs (programme commun, séance de groupe, planning, défi) :
   on touche son avatar ou sa ligne, une petite carte s'ouvre par-dessus, sans quitter la page.
   Pas encore potes : « Ajouter en pote ». Déjà potes : « Voir sa page ».
   Seul le pseudo et le héros sont montrés, comme partout ailleurs.
   ═══════════════════════════════════════════════════════════ */
import { showToast } from "./utils.js?v=20261228a";
import { Social } from "./social.js?v=20261228a";
import { t, esc, personAvatar, nameOf } from "./potes-ui.js?v=20261228a";
import { openLayer } from "./back.js?v=20261228a";
import { openFriendPage } from "./potes-friend.js?v=20261228a";

let current = null; // { uid, close }

export function openPersonCard(uid, from = null) {
  if (!uid || uid === Social.uid || !Social.joined) return;
  current?.close();
  const opener = from || document.activeElement;
  const pop = document.createElement("div");
  pop.className = "pp-pop";
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-modal", "true");
  pop.setAttribute("aria-labelledby", "pp-name");
  document.body.appendChild(pop);

  let layer = openLayer(() => close(true));
  let off = null;
  function close(fromBack = false) {
    if (!pop.isConnected) return;
    pop.remove();
    if (!fromBack) layer.done();
    off?.();
    document.removeEventListener("keydown", onKey, true);
    if (current?.uid === uid) current = null;
    if (opener?.isConnected) opener.focus?.({ preventScroll: true });
  }
  // Échap ferme la carte seulement, pas la page en dessous
  const onKey = event => {
    if (event.key !== "Escape") return;
    event.stopImmediatePropagation();
    event.preventDefault();
    close();
  };
  document.addEventListener("keydown", onKey, true);
  current = { uid, close };

  let busy = false;
  function draw() {
    const profile = Social.profileOf(uid);
    const name = nameOf(profile);
    const friend = Social.isFriend(uid);
    const incoming = Social.requestsIn.some(r => r.from === uid);
    const outgoing = Social.requestsOut.some(r => r.to === uid);
    const blocked = Social.isBlocked(uid);
    const status = friend ? t("ppFriends") : blocked ? t("ppBlocked", { name }) : incoming ? t("ppAsksYou", { name })
      : outgoing ? t("ppWaiting", { name }) : t("ppNotYet", { name });
    const action = friend ? `<button type="button" class="btn btn-primary btn-block" data-pp="page">${esc(t("ppSeePage"))}</button>`
      : blocked ? `<button type="button" class="btn btn-surface btn-block" data-pp="unblock">${esc(t("ppUnblock"))}</button>`
      : outgoing ? `<p class="pp-sent">${esc(t("pqPending"))}</p><button type="button" class="hero-other pp-link" data-pp="cancel">${esc(t("ppCancel"))}</button>`
      : `<button type="button" class="btn btn-primary btn-block" data-pp="add">${esc(t(incoming ? "pqAcceptTheirs" : "ppAdd"))}</button>`;
    const focusInside = pop.contains(document.activeElement);
    pop.innerHTML = `
      <div class="pp-card">
        <button type="button" class="icon-btn pp-close" data-pp="close" aria-label="${esc(t("close"))}">✕</button>
        <div class="pp-av">${personAvatar(profile, 104, { decorative: false })}</div>
        <h2 id="pp-name" class="pp-name" tabindex="-1">${esc(name)}</h2>
        <p class="pp-status">${esc(status)}</p>
        <div class="pp-actions">${action}</div>
      </div>`;
    if (!focusInside || !pop.contains(document.activeElement)) (pop.querySelector("[data-pp='add'], [data-pp='page']") || pop.querySelector("#pp-name"))?.focus({ preventScroll: true });
  }

  pop.addEventListener("click", async event => {
    if (event.target === pop) return close();
    const btn = event.target.closest("[data-pp]");
    if (!btn || busy) return;
    const action = btn.dataset.pp;
    if (action === "close") return close();
    if (action === "page") { close(); openFriendPage(uid); return; }
    const name = nameOf(Social.profileOf(uid));
    busy = true;
    btn.disabled = true;
    try {
      if (action === "add") {
        const result = await Social.sendRequest(uid);
        showToast(t(result === "accepted" ? "pqAccepted" : result === "pending" ? "pqPending" : "pqSent", { name }));
      }
      if (action === "cancel") { await Social.cancelRequest(uid); showToast(t("pqCancelled")); }
      if (action === "unblock") { await Social.unblock(uid); showToast(t("pqUnblocked", { name })); }
    } catch (err) {
      console.error("[TrackLift] fiche :", err);
      showToast(t(err?.code === "offline" || navigator.onLine === false ? "potesNeedOnline" : "pqFailed"));
    }
    busy = false;
    if (pop.isConnected) draw();
  });

  off = Social.onChange(() => { if (pop.isConnected && !busy) draw(); });
  draw();
  // pseudo pas encore connu (quelqu'un d'un groupe) : on le charge
  if (!Social.profileOf(uid)) Social._fetchProfiles?.([uid])?.then?.(() => { if (pop.isConnected) draw(); });
}

/* Toucher une ligne ou un avatar marqué data-person, partout dans l'appli.
   Écouté avant la page : la ligne d'une séance du planning ne s'ouvre pas en même temps. */
document.addEventListener("click", event => {
  const target = event.target.closest?.("[data-person]");
  if (!target || target.closest(".pp-pop")) return;
  // un autre bouton dans la ligne (Annuler, Rejoindre…) garde son rôle
  const other = event.target.closest("button, a, input, label, select, textarea");
  if (other && other !== target && !other.hasAttribute("data-person") && target.contains(other)) return;
  const uid = target.dataset.person;
  if (!uid || uid === Social.uid || !Social.joined) return;
  event.stopPropagation();
  event.preventDefault();
  // en refermant, le clavier revient sur l'avatar de la ligne touchée
  openPersonCard(uid, target.matches(".person-av") ? target : target.querySelector(".person-av"));
}, true);
