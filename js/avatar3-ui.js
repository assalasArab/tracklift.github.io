/* ═══════════════════════════════════════════════════════════
   Apparence du personnage : enregistrée avec le personnage
   (users/<uid> → rpg.look), publiée dans le profil des Potes.
   La fenêtre (équipement, apparence, boutique) est dans js/hero.js.
   ═══════════════════════════════════════════════════════════ */
import { figureSvg, normalizeLook, visibleOutfit, visibleHat, visibleWeapon, visibleOffhand, visibleCompanion, visibleAura, DEFAULT_LOOK } from "./avatar3.js?v=20261229a";
import { Social } from "./social.js?v=20261229a";
import { normalizeAvatar } from "./avatar.js?v=20261229a";
import { COSMETIC_BACKGROUNDS, COSMETICS, GEAR_ART, DEFAULT_OUTFIT, lookTag, cosmeticById, prizeEye, eyesTag } from "./cosmetics.js?v=20261229a";
import { rpgState } from "./rpg-ui.js?v=20261229a";
import { DB } from "./db.js?v=20261229a";
import { GEAR, gearTag, STATS } from "./rpg.js?v=20261229a";
import { openHero } from "./hero.js?v=20261229a";
import { wornTitle } from "./trophies.js?v=20261229a";

/* ─── Données : apparence enregistrée avec le personnage (users/<uid> → rpg.look) ─── */
export function currentLook() { return normalizeLook((DB.getRpg() || {}).look); }
export function saveLook(patch) {
  const rpg = DB.getRpg() || {};
  DB.saveRpg({ ...rpg, look: { ...(rpg.look || {}), ...patch } });
}
/** Ces yeux sont-ils à toi ? (libres, ou regard gagné au coffre) */
export const ownsEyes = id => !prizeEye(id) || DB.getPurchases().some(p => p.id === eyesTag(id));
/** Combien de fois ce skin est à toi : gagné ou acheté (look:<id>, puis look:<id>#2… s'il revient) moins fondu à la Forge */
export function lookCount(id) {
  const tag = lookTag(id);
  let n = 0;
  for (const p of DB.getPurchases()) {
    const pid = String(p.id);
    if (pid === tag || pid.startsWith(`${tag}#`)) n += 1;
    else if (pid.startsWith("forge:")) n -= (p.forge?.used || []).filter(u => u === id).length;
  }
  return n;
}
/** Étiquette d'achat pour un skin (une nouvelle s'il a déjà été à toi puis fondu) */
export function nextLookTag(id) {
  const tag = lookTag(id);
  const taken = new Set(DB.getPurchases().map(p => String(p.id)));
  if (!taken.has(tag)) return tag;
  let i = 2;
  while (taken.has(`${tag}#${i}`)) i += 1;
  return `${tag}#${i}`;
}
/** Apparence à toi : gratuite, ou débloquée (un costume du Coffre des cadeaux se gagne toujours) */
export const ownsLook = (id, price) => (!price && !cosmeticById(id)?.wheel) || lookCount(id) > 0;

/** L'avatar publié dans le profil (vu par les potes) : visage, couleurs, fond et tenue visible */
export function profileAvatar() {
  const look = currentLook();
  return normalizeAvatar({ v: 3, ...look, outfit: visibleOutfit(look, wornGear()), hatArt: visibleHat(look) });
}

/** Le héros partagé avec les potes (si l'interrupteur « Mon héros » est allumé) : niveau, classe et dessins portés */
export function heroSummary() {
  const { ch } = rpgState();
  const look = currentLook();
  const gear = wornGear();
  return { level: ch.level, cls: ch.cls.id, outfit: visibleOutfit(look, gear), weapon: visibleWeapon(look, gear) || null, offhand: visibleOffhand(look, gear) || null, companion: visibleCompanion(look) || null, aura: visibleAura(look) || null, hat: visibleHat(look) || null, title: wornTitle() };
}

/** Met à jour le profil public si le personnage a changé (seulement dans la partie Potes) */
export async function syncProfileAvatar() {
  if (!Social.joined) return;
  Social.queuePublish();
  const next = profileAvatar();
  if (JSON.stringify(next) === JSON.stringify(normalizeAvatar(Social.avatar))) return;
  try { await Social.saveAvatar(next); } catch (err) { console.warn("[TrackLift] personnage :", err?.code || err); }
}

/** Première fois : le nouveau personnage reprend les couleurs de l'ancien avatar */
const OLD_BG = new Set(COSMETIC_BACKGROUNDS.filter(b => !b.price).map(b => b.id));
export function migrateLook(oldAvatar) {
  const rpg = DB.getRpg() || {};
  if (rpg.look || !oldAvatar || oldAvatar.v === 3 || DB.loadFailed) return false;
  const look = normalizeLook({
    skin: oldAvatar.skin, hairColor: oldAvatar.hairColor, eyeColor: oldAvatar.eyeColor,
    bg: OLD_BG.has(oldAvatar.bg) ? oldAvatar.bg : undefined
  });
  DB.saveRpg({ ...rpg, look });
  return true;
}

/**
 * Héros revenu au personnage par défaut (bug corrigé fin novembre 2026 : une vieille fenêtre pouvait
 * remettre d'anciennes données) : son apparence est reprise de son profil Potes, qui, lui, l'a gardée.
 */
export function restoreLook() {
  const avatar = Social.joined ? Social.profile?.avatar : null;
  if (avatar?.v !== 3 || DB.loadFailed || !DB.confirmed) return false;
  const rpg = DB.getRpg() || {};
  const now = normalizeLook(rpg.look);
  const untouched = Object.entries(DEFAULT_LOOK).every(([key, value]) => now[key] === value)
    && !now.costume && !now.weaponSkin && !now.companion && !now.aura && !now.hat;
  if (!untouched) return false;
  const saved = normalizeLook(avatar);
  const look = Object.fromEntries(Object.keys(DEFAULT_LOOK).map(key => [key, saved[key]]));
  const art = saved.outfitArt && saved.outfitArt !== DEFAULT_OUTFIT ? saved.outfitArt : null;
  const costume = art && COSMETICS.find(c => c.slot === "costume" && c.art?.outfit === art && ownsLook(c.id, c.price));
  if (costume) look.costume = costume.id;
  const hat = saved.hatArt && COSMETICS.find(c => c.slot === "hat" && c.art?.hat === saved.hatArt && ownsLook(c.id, c.price));
  if (hat) look.hat = hat.id;
  if (Object.entries(look).every(([key, value]) => now[key] === value)) return false; // rien à reprendre
  const gear = { ...(rpg.gear || {}) };
  if (art && !costume && !gear.outfit) {
    const worn = Object.keys(GEAR).find(id => GEAR_ART[id]?.outfit === art && DB.getPurchases().some(p => p.id === gearTag(id)));
    if (worn) gear.outfit = worn;
  }
  DB.saveRpg({ ...rpg, look: { ...(rpg.look || {}), ...look }, ...(Object.keys(gear).length ? { gear } : {}) });
  return true;
}

/** Vignette de la tête (profil) ; size en px */
export function headHtml(size = 76, label = "") { return figureSvg(currentLook(), { view: "head", size, label }); }

/* La fenêtre du héros montre le personnage en entier (tenue, arme, compagnon, décor) : ces dessins
   se téléchargent en fond quand le téléphone ne fait rien, pour qu'il apparaisse d'un coup à l'ouverture. */
let warmed = "";
export function warmHero() {
  const look = currentLook();
  const html = figureSvg(look, { view: "full", size: 190, frame: false, scene: look.bg, gear: wornGear() });
  const urls = [...new Set([...html.matchAll(/(?:href="|url\(["']?)([^"')]+\.(?:png|webp)[^"')]*)/g)].map(m => m[1].replace(/&amp;/g, "&")))];
  const key = urls.join("|");
  if (!urls.length || key === warmed) return;
  warmed = key;
  const load = () => urls.forEach(url => { const img = new Image(); img.decoding = "async"; img.fetchPriority = "low"; img.src = url; });
  if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 5000 });
  else setTimeout(load, 2000);
}

/** Équipement porté (acheté), pour dessiner la tenue et l'arme sur le personnage */
export function wornGear() {
  const { ch } = rpgState();
  return { outfit: ch.gear.outfit?.id || null, weapon: ch.gear.weapon?.id || null, offhand: ch.gear.offhand?.id || null };
}

/** Code du perso pour l'Arène de Fonte (le jeu 3D) : niveau, classe, stats, apparence et objets à toi.
 *  Ni nom, ni e-mail, ni identifiant : le jeu ne reçoit que ce qu'il faut pour habiller et régler le héros. */
export function arenaCode() {
  const { ch } = rpgState();
  const look = currentLook();
  const gear = wornGear();
  const owned = id => DB.getPurchases().some(p => p.id === gearTag(id));
  const data = {
    v: 1, lv: ch.level, cls: ch.cls.id,
    st: Object.fromEntries(STATS.map(s => [s, ch.stats[s]])),
    look: { skin: look.skin, hairColor: look.hairColor, eyeColor: look.eyeColor, eyes: look.eyes, mouth: look.mouth, hair: look.hair },
    worn: { costume: look.costume, outfit: visibleOutfit(look, gear), weapon: visibleWeapon(look, gear) || null, aura: visibleAura(look) || null, gearWeapon: gear.weapon, gearOutfit: gear.outfit },
    cos: COSMETICS.filter(c => ["costume", "weaponSkin", "offhandSkin", "aura"].includes(c.slot) && ownsLook(c.id, c.price)).map(c => [c.id, c.art?.outfit || c.art?.weapon || c.art?.aura || null]),
    gear: Object.entries(GEAR).filter(([id, g]) => (g.slot === "weapon" || g.slot === "outfit") && owned(id)).map(([id, g]) => [id, GEAR_ART[id]?.weapon || GEAR_ART[id]?.outfit || g.art || null])
  };
  let bin = "";
  for (const b of new TextEncoder().encode(JSON.stringify(data))) bin += String.fromCharCode(b);
  return `TLA1.${btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

/* ─── La fenêtre du personnage : maintenant la fenêtre du héros (js/hero.js) ─── */
/** tab : "gear" (équipement) ou "look" (apparence) ; les autres onglets de la fenêtre du héros marchent aussi */
export function openCharacterWindow({ onChange, tab = "gear" } = {}) {
  openHero({ tab: tab === "gear" ? "hero" : tab, onChange });
}
