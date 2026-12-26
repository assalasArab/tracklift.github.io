/* ═══════════════════════════════════════════════════════════
   Coffre des cadeaux (ex-roue) : un code cadeau donne des coffres à ouvrir.
   Le gain est tiré d'abord (spinOnce), puis une bande de cartes défile et s'arrête dessus.
   - Les codes se créent à la main dans la console Firebase :
     giftCodes/<CODE> { active: true, spins: 1 } ; l'appli peut lire un code
     qu'on connaît, jamais la liste des codes (firestore.rules).
   - Un code ne sert qu'une fois par compte.
   - Gains : costumes (25 % en tout, du moins rare au plus rare : Infini,
     Nuages rouges, Aura dorée), points spé (comptés aussi pour le niveau),
     bons de réduction pour la boutique, teinture offerte.
   Tout est noté dans la liste des achats (fusionnée entre appareils) :
     code:<CODE>  { spins }   code utilisé
     wheel:<id>   { gift }    un tour joué et son gain (gift.ps compte dans js/flames.js)
     eyes:<id>    regard gagné (yeux e19–e23, js/cosmetics.js PRIZE_EYES)
     un achat payé avec un bon porte coupon: <id du tour>
   ═══════════════════════════════════════════════════════════ */
import { firestore } from "./firebase-config.js?v=20261226g";
import { DB } from "./db.js?v=20261226g";
import { Shop } from "./shop.js?v=20261226g";
import { Social } from "./social.js?v=20261226g";
import { i18n } from "./i18n.js?v=20261226g";
import { COSMETICS, COSMETIC_BACKGROUNDS, cosmeticById, lookTag, prizeEye, eyesTag, decorUrl } from "./cosmetics.js?v=20261226g";
import { SKIN_CATS } from "./skin-cats.js?v=20261226g";
import { HAIR_COLORS, EYE_COLORS, priceOf } from "./avatar-parts.js?v=20261226g";
import { figureSvg, pieceUrl, thumbUrl, auraThumbUrl } from "./avatar3.js?v=20261226g";
import { rarityByKey } from "./rpg-art.js?v=20261226g";
import { xpForLevel, MAX_LEVEL, STATS, findClass, pathTo } from "./rpg.js?v=20261226g";
import { ownsLook, ownsEyes, currentLook, saveLook, wornGear, syncProfileAvatar, lookCount, nextLookTag } from "./avatar3-ui.js?v=20261226g";
import { openHero } from "./hero.js?v=20261226g";
import { openSheet, esc, reducedMotion } from "./potes-ui.js?v=20261226g";

/* ─── Les saisons : chacune a sa roue (100 parts en tout, la taille d'une case = sa chance) ───
   Dates en heure du téléphone. Une saison terminée : ses costumes ne se gagnent plus,
   ceux déjà gagnés restent ; les tours non joués servent à la saison suivante. */
// un lot déjà à soi (costume, teinture) rend seulement le prix d'un tour (js/flames.js DUP_REFUND)
const S2_START = new Date(2026, 10, 22, 0, 0, 0).getTime();
const S3_START = new Date(2026, 11, 2, 0, 0, 0).getTime();
export const SEASONS = [
  {
    id: 1, ends: S2_START,
    until: { fr: "jusqu'au dimanche 22\u00a0novembre", en: "until Sunday 22 November", frShort: "jusqu'au dim. 22 nov.", enShort: "until Sun 22 Nov" },
    wheel: [
      { key: "ps50", kind: "ps", ps: 50, weight: 22, color: "#bee7b8" },
      { key: "infini", kind: "costume", item: "costume-infini", weight: 13 },
      { key: "coupon20", kind: "coupon", pct: 20, weight: 15, color: "#fbe39a" },
      { key: "ps100", kind: "ps", ps: 100, weight: 15, color: "#d3dcbc" },
      { key: "nuages", kind: "costume", item: "costume-nuages", weight: 8 },
      { key: "dye", kind: "dye", weight: 10, color: "#f8d0d6" },
      { key: "coupon40", kind: "coupon", pct: 40, weight: 8, color: "#ffd5b0" },
      { key: "aura", kind: "costume", item: "costume-aura", weight: 4 },
      { key: "ps250", kind: "ps", ps: 250, weight: 5, color: "#cde4ee" }
    ]
  },
  {
    id: 2, starts: S2_START, ends: S3_START,
    wheel: [
      { key: "ps50", kind: "ps", ps: 50, weight: 16, color: "#bee7b8" },
      { key: "bonnet", kind: "costume", item: "bonnet-heros", weight: 6 },
      { key: "bois", kind: "costume", item: "costume-heros-bois", weight: 13 },
      { key: "coupon20", kind: "coupon", pct: 20, weight: 15, color: "#fbe39a" },
      { key: "ps100", kind: "ps", ps: 100, weight: 10, color: "#d3dcbc" },
      { key: "lame", kind: "costume", item: "skin-lame-legende", weight: 5 },
      { key: "temps", kind: "costume", item: "costume-heros-temps", weight: 8 },
      { key: "dye", kind: "dye", weight: 10, color: "#f8d0d6" },
      { key: "coupon40", kind: "coupon", pct: 40, weight: 8, color: "#ffd5b0" },
      { key: "confrerie", kind: "costume", item: "costume-confrerie", weight: 4 },
      { key: "ps250", kind: "ps", ps: 250, weight: 5, color: "#cde4ee" }
    ]
  },
  {
    // le Coffre de l'hiver : les skins de la saison 2 restent (sauf la Confrérie), les 6 nouveaux arrivent
    id: 3, starts: S3_START,
    wheel: [
      { key: "ps50", kind: "ps", ps: 50, weight: 7, color: "#bee7b8" },
      { key: "coupon20", kind: "coupon", pct: 20, weight: 5, color: "#fbe39a" },
      { key: "ps100", kind: "ps", ps: 100, weight: 7, color: "#d3dcbc" },
      { key: "dye", kind: "dye", weight: 8, color: "#f8d0d6" },
      { key: "coupon40", kind: "coupon", pct: 40, weight: 5, color: "#ffd5b0" },
      { key: "ps250", kind: "ps", ps: 250, weight: 4, color: "#cde4ee" },
      { key: "bonnet", kind: "costume", item: "bonnet-heros", weight: 3 },
      { key: "bois", kind: "costume", item: "costume-heros-bois", weight: 4 },
      { key: "capuche", kind: "costume", item: "capuche-aigle", weight: 4 },
      { key: "casque", kind: "costume", item: "casque-spartan", weight: 3 },
      { key: "bouclier", kind: "costume", item: "skin-bouclier-royaume", weight: 4 },
      { key: "physicien", kind: "costume", item: "costume-physicien", weight: 4 },
      { key: "temps", kind: "costume", item: "costume-heros-temps", weight: 4 },
      { key: "lame", kind: "costume", item: "skin-lame-legende", weight: 3 },
      { key: "aigle", kind: "costume", item: "costume-aigle", weight: 4 },
      { key: "lameroi", kind: "costume", item: "skin-lame-roi", weight: 3 },
      { key: "spartan", kind: "costume", item: "costume-spartan", weight: 3 },
      { key: "portecle", kind: "costume", item: "costume-porte-cle", weight: 3 },
      { key: "clelumiere", kind: "costume", item: "skin-cle-lumiere", weight: 3 },
      { key: "abysse", kind: "costume", item: "costume-abysse", weight: 3 },
      { key: "lameabysse", kind: "costume", item: "skin-lame-abysse", weight: 3 },
      { key: "paladin", kind: "costume", item: "costume-paladin-sacre", weight: 3 },
      { key: "loup", kind: "costume", item: "costume-loup-blanc", weight: 4 },
      { key: "roi", kind: "costume", item: "costume-roi-dechu", weight: 3 },
      { key: "rage", kind: "costume", item: "costume-rage", weight: 3 },
      // 9 décembre : à régler après la revue
      { key: "costume-demon", kind: "costume", item: "costume-demon", weight: 1 },
      { key: "costume-survet-eleve", kind: "costume", item: "costume-survet-eleve", weight: 1 },
      { key: "costume-chauve-souris", kind: "costume", item: "costume-chauve-souris", weight: 1 },
      { key: "costume-faucon-blanc", kind: "costume", item: "costume-faucon-blanc", weight: 1 },
      { key: "costume-voyageur", kind: "costume", item: "costume-voyageur", weight: 1 },
      { key: "costume-acier", kind: "costume", item: "costume-acier", weight: 1 },
      { key: "costume-disciple", kind: "costume", item: "costume-disciple", weight: 1 },
      { key: "costume-vengeur", kind: "costume", item: "costume-vengeur", weight: 1 },
      { key: "costume-prodige", kind: "costume", item: "costume-prodige", weight: 1 },
      { key: "costume-berserker", kind: "costume", item: "costume-berserker", weight: 1 },
      { key: "costume-pirate", kind: "costume", item: "costume-pirate", weight: 1 },
      { key: "costume-alchimiste", kind: "costume", item: "costume-alchimiste", weight: 1 },
      { key: "costume-faucheur", kind: "costume", item: "costume-faucheur", weight: 1 },
      { key: "costume-goule", kind: "costume", item: "costume-goule", weight: 1 },
      { key: "costume-eclair", kind: "costume", item: "costume-eclair", weight: 1 },
      { key: "costume-invincible", kind: "costume", item: "costume-invincible", weight: 1 },
      { key: "costume-prince", kind: "costume", item: "costume-prince", weight: 1 },
      { key: "costume-rouge-gorge", kind: "costume", item: "costume-rouge-gorge", weight: 1 },
      { key: "costume-chasseur-vert", kind: "costume", item: "costume-chasseur-vert", weight: 1 },
      { key: "costume-bretteur", kind: "costume", item: "costume-bretteur", weight: 1 },
      { key: "costume-noir", kind: "costume", item: "costume-noir", weight: 1 },
      { key: "skin-epee-fourreau", kind: "costume", item: "skin-epee-fourreau", weight: 1 },
      { key: "skin-rapiere", kind: "costume", item: "skin-rapiere", weight: 1 },
      { key: "skin-lame-jade", kind: "costume", item: "skin-lame-jade", weight: 1 },
      { key: "skin-lame-croissant", kind: "costume", item: "skin-lame-croissant", weight: 1 },
      { key: "skin-lame-de-fer", kind: "costume", item: "skin-lame-de-fer", weight: 1 },
      { key: "comp-fee-bleue", kind: "costume", item: "comp-fee-bleue", weight: 1 },
      { key: "comp-renard", kind: "costume", item: "comp-renard", weight: 1 },
      { key: "comp-drone", kind: "costume", item: "comp-drone", weight: 1 },
      { key: "comp-aigle", kind: "costume", item: "comp-aigle", weight: 1 },
      { key: "comp-jarre", kind: "costume", item: "comp-jarre", weight: 1 },
      { key: "comp-griffon", kind: "costume", item: "comp-griffon", weight: 1 },
      { key: "comp-renne", kind: "costume", item: "comp-renne", weight: 1 },
      { key: "comp-esprit-feuille", kind: "costume", item: "comp-esprit-feuille", weight: 1 },
      { key: "comp-chat-bouffon", kind: "costume", item: "comp-chat-bouffon", weight: 1 },
      { key: "comp-dragon", kind: "costume", item: "comp-dragon", weight: 1 },
      { key: "comp-fee-lumiere", kind: "costume", item: "comp-fee-lumiere", weight: 1 },
      { key: "comp-loup-feu", kind: "costume", item: "comp-loup-feu", weight: 1 },
      { key: "comp-chat-volant", kind: "costume", item: "comp-chat-volant", weight: 1 },
      { key: "comp-esprit-violet", kind: "costume", item: "comp-esprit-violet", weight: 1 },
      { key: "comp-chevalier-spectre", kind: "costume", item: "comp-chevalier-spectre", weight: 1 },
      // 26 décembre : les regards (yeux e19–e23), dans tous les coffres comme les lots
      { key: "regard-e19", kind: "eyes", eyes: "e19", weight: 1 },
      { key: "regard-e20", kind: "eyes", eyes: "e20", weight: 2 },
      { key: "regard-e21", kind: "eyes", eyes: "e21", weight: 1 },
      { key: "regard-e22", kind: "eyes", eyes: "e22", weight: 2 },
      { key: "regard-e23", kind: "eyes", eyes: "e23", weight: 2 }
    ]
  }
];
/** La saison en cours (null entre deux saisons) */
export const currentSeason = (now = Date.now()) => SEASONS.find(x => (!x.starts || now >= x.starts) && (!x.ends || now < x.ends)) || null;
export const wheelOpen = (now = Date.now()) => !!currentSeason(now);
/** Texte « jusqu'au… » de la saison en cours ("" si pas de date de fin) */
export const seasonUntil = (short = false) => { const u = currentSeason()?.until; return u ? u[(lang() === "en" ? "en" : "fr") + (short ? "Short" : "")] : ""; };
// tous les lots de la saison en cours (sinon de la dernière), avec les skins ajoutés par l'outil de réglage ;
// chances réglées avec l'outil (js/skin-cats.js : edit[skin].weight, lots[clé]) ; 0 = plus dans le coffre
const seasonWheel = () => {
  const wheel = (currentSeason() || SEASONS[SEASONS.length - 1]).wheel;
  const extra = [...(SKIN_CATS.extra || []).map(x => ({ key: x.id, kind: "costume", item: x.id, weight: x.weight ?? 1 })), ...CASE_EXTRAS()]
    .filter(x => !wheel.some(seg => seg.item === x.item));
  const weightOf = seg => (seg.kind === "costume" ? SKIN_CATS.edit?.[seg.item]?.weight : SKIN_CATS.lots?.[seg.key]) ?? seg.weight;
  return [...wheel, ...extra].map(seg => ({ ...seg, weight: Math.max(0, Number(weightOf(seg)) || 0) })).filter(seg => seg.weight > 0);
};
/** 26 décembre : les auras et les décors payants ne s'achètent plus, ils se gagnent dans les caisses
    (ceux déjà achetés restent). Chance : aura épique 1, légendaire 0,8, mythique 0,5 ; décor peint 1, dégradé 1,5 */
function CASE_EXTRAS() {
  return [
    ...COSMETICS.filter(c => c.slot === "aura").map(c => ({ key: c.id, kind: "costume", item: c.id, weight: { epic: 1, legendary: 0.8, mythic: 0.5 }[c.rarity] ?? 0.8 })),
    ...COSMETIC_BACKGROUNDS.filter(b => b.price).map(b => ({ key: `bg-${b.id}`, kind: "bg", item: b.id, weight: b.img ? 1 : 1.5 }))
  ];
}
/** L'objet se gagne-t-il au coffre de la saison en cours ? */
export const inSeason = id => !!currentSeason() && seasonWheel().some(seg => seg.item === id);

/* ─── Les caisses à thème (26 décembre) ───
   Chaque skin, aura ou décor est rangé dans une caisse ; points, bons, teintures et regards sont dans toutes.
   Un coffre à ouvrir sert pour n'importe quelle caisse. Le rangement de l'outil de réglage (SKIN_CATS.of) passe avant ;
   un objet rangé nulle part se gagne dans toutes les caisses. */
export const CASES = [
  { id: "anime", fr: "Caisse Animé", en: "Anime case", color: "#f4b6c2" },
  { id: "jeux", fr: "Caisse Jeux vidéo", en: "Video game case", color: "#a9cbe8" },
  { id: "comics", fr: "Caisse Super-héros", en: "Superhero case", color: "#f6d06b" }
];
const THEMES = {
  anime: [
    "costume-infini", "costume-nuages", "costume-aura", "costume-survet-eleve", "costume-faucon-blanc", "costume-voyageur", "costume-disciple",
    "costume-vengeur", "costume-prodige", "costume-berserker", "costume-pirate", "costume-alchimiste", "costume-faucheur", "costume-goule",
    "costume-prince", "costume-chasseur-vert", "costume-bretteur",
    "skin-epee-fourreau", "skin-rapiere", "skin-lame-jade", "skin-lame-croissant", "skin-lame-de-fer",
    "comp-renard", "comp-renne", "comp-chat-volant", "comp-esprit-violet",
    "aura-flamme", "aura-foudre", "aura-vent",
    "cerisiers", "dojo-montagne", "toits-ville", "navire", "plateau-rocheux", "domaine-maudit", "arene-celeste", "cite-alchimie", "eclipse", "aube"
  ],
  jeux: [
    "costume-heros-bois", "costume-heros-temps", "costume-confrerie", "costume-roi-dechu", "costume-physicien", "costume-aigle", "costume-spartan",
    "costume-porte-cle", "costume-abysse", "costume-paladin-sacre", "costume-rage", "costume-demon", "costume-loup-blanc",
    "bonnet-heros", "capuche-aigle", "casque-spartan", "chapeau-berzerk",
    "skin-lame-legende", "skin-bouclier-royaume", "skin-lame-roi", "skin-cle-lumiere", "skin-lame-abysse",
    "comp-fee-bleue", "comp-drone", "comp-aigle", "comp-jarre", "comp-griffon", "comp-chat-bouffon", "comp-dragon", "comp-fee-lumiere",
    "comp-loup-feu", "comp-chevalier-spectre",
    "aura-givre", "aura-fumee",
    "foret-ruines", "temple-sacre", "citadelle-glace", "abime", "foret", "arene"
  ],
  comics: [
    "costume-acier", "costume-chauve-souris", "costume-eclair", "costume-invincible", "costume-rouge-gorge", "costume-noir",
    "aura-energie", "aura-vapeur",
    "ville-nuit", "station", "ciel-infini", "crepuscule"
  ]
};
const THEME_OF = Object.fromEntries(Object.entries(THEMES).flatMap(([chest, ids]) => ids.map(id => [id, chest])));
const casesOf = id => (SKIN_CATS.of?.[id]?.length ? SKIN_CATS.of[id] : THEME_OF[id] ? [THEME_OF[id]] : []);
const themed = seg => seg.kind === "costume" || seg.kind === "bg";
const chestWheel = chest => seasonWheel().filter(seg => !themed(seg) || !casesOf(seg.item).length || casesOf(seg.item).includes(chest));
/** Les caisses qui ont au moins un objet (celles de l'outil de réglage à la suite) */
export const chestList = () => [...CASES, ...(SKIN_CATS.chests || []).filter(c => !CASES.some(x => x.id === c.id))]
  .filter(c => chestWheel(c.id).some(seg => themed(seg) && casesOf(seg.item).includes(c.id)));
const validChest = id => (chestList().some(c => c.id === id) ? id : chestList()[0]?.id ?? "");
/** Nom de la caisse où se gagne un objet ("" s'il n'y en a pas) */
export const caseNameOf = id => { const c = chestList().find(x => x.id === chestOf(id)); return c ? c[lang()] || c.fr : ""; };
/** La caisse où se gagne un objet (skin, aura, décor) */
export const chestOf = id => validChest(casesOf(id).find(c => chestList().some(x => x.id === c)) || "");
let CHEST = "";
// le coffre affiché
const WHEEL = () => chestWheel(CHEST);
const TOTAL = () => WHEEL().reduce((n, x) => n + x.weight, 0);
const MAX_SPINS = 10;
/** Ouvrir plusieurs coffres d'un coup : un peu plus de chances d'objet (skin, aura, décor, regard) */
export const MULTI = [1, 3, 5, 10];
export const MULTI_BONUS = { 1: 0, 3: 0.1, 5: 0.15, 10: 0.25 };
const RARE_KINDS = new Set(["costume", "bg", "eyes"]);
const weightWith = (seg, bonus) => seg.weight * (bonus && RARE_KINDS.has(seg.kind) ? 1 + bonus : 1);
/** Prix d'un tour acheté avec les points spé (en plus des codes cadeaux) */
export const SPIN_PRICE = 70;

const TEXT = {
  fr: {
    kicker: "Comptoir de la Fonte", title: "Coffre des cadeaux", close: "Fermer", chestsLabel: "Choisir la caisse", chestMain: "Classique",
    caseCount: "{n} objets", openLabel: "Ouvrir des coffres", openOne: "Ouvrir 1 coffre", openMany: "Ouvrir {n} coffres", free: "Offert", purse: "points spé",
    bonus: "chances d'objet plus {n} %", bonusShort: "+{n} % d'objets",
    haulTitle: "Tes {n} lots", haulNewOne: "1 nouvel objet", haulNew: "{n} nouveaux objets", haulPs: "+{n} points spé", haulNone: "Pas de nouvel objet cette fois.", dupBack: "Doublon : +{n}",
    closedTitle: "Le coffre est vide", closedText: "Cette collection est terminée : une nouvelle arrive bientôt au Comptoir. Tes costumes et tes bons restent à toi.",
    kept: "Tes {n} coffres sont gardés pour la prochaine collection.", keptOne: "Ton coffre est gardé pour la prochaine collection.",
    codeLabel: "Code cadeau", codeHolder: "Ex. : FONTE-2026", validate: "Valider", checking: "Vérification…",
    ok: "Code accepté : +{n} coffres !", okOne: "Code accepté : +1 coffre !",
    okAdjust: "Compte réglé : niveau {level}, {n} points spé.", okAdjustPs: "Compte réglé : {n} points spé.",
    dupFreeName: "Déjà à toi",
    days: "Ta flamme est réparée : {n} jours de pesée remis.", daysOne: "Ta flamme est réparée : 1 jour de pesée remis.", okHero: "Ton héros est de retour : stats et classe remises.",
    errors: {
      format: "Ce code n'a pas la bonne forme : lettres, chiffres et tirets seulement.",
      used: "Tu as déjà utilisé ce code.",
      unknown: "Code inconnu. Vérifie l'orthographe.",
      expired: "Ce code a expiré.",
      wait: "Trop d'essais : attends une minute.",
      network: "Pas de réseau : réessaie dans un instant.",
      closed: "Les codes cadeaux ne sont pas encore ouverts.",
      save: "Impossible d'enregistrer pour l'instant, réessaie."
    },
    spins: "{n} coffres à ouvrir", spinsOne: "1 coffre à ouvrir", spinsNone: "Aucun coffre : entre un code ou achète un coffre.", buySpin: "Acheter un coffre", buyShort: "Il te manque {n} points spé pour un coffre.",
    spin: "Ouvrir le coffre", spinning: "Le coffre s'ouvre…", again: "Ouvrir encore",
    win: "Tu gagnes", odds: "Dans cette caisse", card: { ps: "Points spé", coupon: "Bon de réduction" }, cancel: "Annuler",
    forgeTitle: "La Forge", forgeText: "Fonds 3 skins de même rareté : tu reçois un skin de la rareté au-dessus, au hasard parmi ceux du coffre que tu n'as pas encore. Les 3 skins fondus disparaissent de ton sac.",
    forgeTab: { epic: "Épique → Légendaire", legendary: "Légendaire → Mythique" },
    forgeNone: "Tu n'as aucun skin de rareté {r} pour l'instant.", forgeFew: "Il te faut 3 skins de rareté {r} : tu en as {n}.",
    forgeFull: "Tu as déjà tous les skins de rareté {r} du coffre : rien à forger.", forgeBtn: "Fondre 3 skins ({n}/3)",
    forgeWarn: "Les 3 skins choisis vont disparaître de ton sac.", forgeConfirm: "Oui, les fondre", worn: "Porté",
    forgeDetail: "Forgé avec 3 de tes skins. Il t'attend dans Mon héros › Apparence.", oddsSum: "Chance d'avoir un objet (skin, aura, décor, regard) : {n} %",
    seg: { ps: "+{n} points spé", coupon: "Bon de réduction −{n} %", dye: "Teinture offerte" },
    detail: {
      costume: "Nouveau costume ! Il t'attend dans Mon héros › Apparence.",
      aura: "Nouvelle aura ! Elle t'attend dans Mon héros › Apparence.", bg: "Nouveau décor ! Il t'attend dans Mon héros › Apparence.",
      costumeDup: "Déjà à toi : le marchand te rend le prix du coffre ({n} points spé).", costumeDupFree: "Déjà à toi : pas de doublon, ce coffre était offert.", dyeDupFree: "Tu as déjà toutes les teintures : ce coffre offert ne donne rien de plus.",
      ps: "Ajoutés à ta réserve, et ils comptent pour ton niveau.",
      coupon: "À utiliser au moment d'acheter à la Boutique.",
      dye: "À toi dans Mon héros › Apparence › Teintures.",
      dyeDup: "Tu as déjà toutes les teintures : le prix du coffre t'est rendu ({n} points spé).",
      eyes: "Nouveau regard ! Il t'attend dans Mon héros › Apparence › Yeux.",
      eyesDup: "Déjà à toi : le marchand te rend le prix du coffre ({n} points spé)."
    },
    see: { aura: "Essayer mon aura", bg: "Essayer mon décor", costume: "Essayer mon costume", eyes: "Essayer mon regard", dye: "Voir ma teinture", coupon: "Aller à la Boutique", ps: "Voir mon héros" },
    costumeShare: "Costumes"
  },
  en: {
    kicker: "The Iron Counter", title: "Gift chest", close: "Close", chestsLabel: "Choose the case", chestMain: "Classic",
    caseCount: "{n} items", openLabel: "Open chests", openOne: "Open 1 chest", openMany: "Open {n} chests", free: "Free", purse: "spec points",
    bonus: "item chance plus {n}%", bonusShort: "+{n}% items",
    haulTitle: "Your {n} prizes", haulNewOne: "1 new item", haulNew: "{n} new items", haulPs: "+{n} spec points", haulNone: "No new item this time.", dupBack: "Duplicate: +{n}",
    closedTitle: "The chest is empty", closedText: "This collection is over: a new one is coming soon to the Counter. Your costumes and coupons stay yours.",
    kept: "Your {n} chests are kept for the next collection.", keptOne: "Your chest is kept for the next collection.",
    codeLabel: "Gift code", codeHolder: "E.g. IRON-2026", validate: "Confirm", checking: "Checking…",
    ok: "Code accepted: +{n} chests!", okOne: "Code accepted: +1 chest!",
    okAdjust: "Account set: level {level}, {n} spec points.", okAdjustPs: "Account set: {n} spec points.",
    dupFreeName: "Already yours",
    days: "Your streak is repaired: {n} weigh-in days restored.", daysOne: "Your streak is repaired: 1 weigh-in day restored.", okHero: "Your hero is back: stats and class restored.",
    errors: {
      format: "This code doesn't look right: letters, digits and dashes only.",
      used: "You have already used this code.",
      unknown: "Unknown code. Check the spelling.",
      expired: "This code has expired.",
      wait: "Too many tries: wait a minute.",
      network: "No connection: try again in a moment.",
      closed: "Gift codes are not open yet.",
      save: "Can't save right now, try again."
    },
    spins: "{n} chests to open", spinsOne: "1 chest to open", spinsNone: "No chest: enter a code or buy a chest.", buySpin: "Buy a chest", buyShort: "You need {n} more spec points for a chest.",
    spin: "Open the chest", spinning: "The chest is opening…", again: "Open another",
    win: "You win", odds: "In this case", card: { ps: "Spec points", coupon: "Voucher" }, cancel: "Cancel",
    forgeTitle: "The Forge", forgeText: "Melt 3 skins of the same rarity: you get a skin of the rarity above, at random among the chest's skins you don't have yet. The 3 melted skins leave your bag.",
    forgeTab: { epic: "Epic → Legendary", legendary: "Legendary → Mythic" },
    forgeNone: "You have no {r} skin yet.", forgeFew: "You need 3 {r} skins: you have {n}.",
    forgeFull: "You already have every {r} skin in the chest: nothing to forge.", forgeBtn: "Melt 3 skins ({n}/3)",
    forgeWarn: "The 3 chosen skins will leave your bag.", forgeConfirm: "Yes, melt them", worn: "Worn",
    forgeDetail: "Forged from 3 of your skins. It's waiting in My hero › Look.", oddsSum: "Chance of an item (skin, aura, background, gaze): {n}%",
    seg: { ps: "+{n} spec points", coupon: "−{n} % voucher", dye: "Free dye" },
    detail: {
      costume: "New costume! It's waiting in My hero › Look.",
      aura: "New aura! It's waiting in My hero › Look.", bg: "New background! It's waiting in My hero › Look.",
      costumeDup: "Already yours: the merchant gives back the chest price ({n} spec points).", costumeDupFree: "Already yours: no duplicate, this chest was free.", dyeDupFree: "You already have every dye: this free chest gives nothing more.",
      ps: "Added to your reserve, and they count for your level.",
      coupon: "Use it when buying at the Shop.",
      dye: "Yours in My hero › Look › Dyes.",
      dyeDup: "You already have every dye: the chest price is given back ({n} spec points).",
      eyes: "New gaze! It's waiting in My hero › Look › Eyes.",
      eyesDup: "Already yours: the merchant gives back the chest price ({n} spec points)."
    },
    see: { aura: "Try my aura", bg: "Try my background", costume: "Try my costume", eyes: "Try my gaze", dye: "See my dye", coupon: "Go to the Shop", ps: "See my hero" },
    costumeShare: "Costumes"
  }
};
const lang = () => (i18n.getLanguage() === "en" ? "en" : "fr");
const T = () => TEXT[lang()];
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const num = n => Number(n).toLocaleString(i18n.getLocale(), { maximumFractionDigits: 1 });
const randomInt = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;

/* ─── État : tours, bons ─────────────────────────────── */
const codeTag = code => `code:${code}`;
export function wheelState() {
  const list = DB.getPurchases();
  // tours gagnés : codes cadeaux, et tours achetés (spin:<id>, 1 tour chacun)
  const won = list.filter(p => String(p.id).startsWith("code:") || String(p.id).startsWith("spin:")).reduce((n, p) => n + Math.max(0, Math.min(MAX_SPINS, Math.floor(Number(p.spins) || 0))), 0);
  const played = list.filter(p => String(p.id).startsWith("wheel:"));
  const used = new Set(list.map(p => p.coupon).filter(Boolean));
  const coupons = played
    .filter(p => p.gift?.kind === "coupon" && !used.has(p.id))
    .map(p => ({ id: p.id, pct: Math.floor(Number(p.gift.pct) || 0) }))
    .filter(c => c.pct > 0 && c.pct < 100)
    .sort((a, b) => b.pct - a.pct);
  return { spins: Math.max(0, won - played.length), coupons };
}
/** Prix après un bon de réduction (arrondi au point près) */
export const discounted = (price, coupon) => (coupon ? Math.max(0, Math.round((price * (100 - coupon.pct)) / 100)) : price);

/* ─── Codes ──────────────────────────────────────────── */
export const normalizeCode = raw => String(raw || "").toUpperCase().replace(/\s+/g, "");
const CODE_RE = /^[A-Z0-9-]{3,32}$/;
/** Codes intégrés à l'appli : ils marchent même sans document dans la console */
const BUILT_IN = {
  TRACKLIFT10: { active: true, spins: 1 },
  // pesée du 29 novembre perdue à cause d'un bug : remise toute seule sur ce compte (autoGift), jusqu'à fin décembre
  "FLAMME-STAIN": { active: true, spins: 1, fillFrom: "2026-11-29", fillTo: "2026-11-29", builtIn: true, who: "stain", until: new Date(2027, 0, 1).getTime() },
  // compte effacé par le bug du 30 novembre : niveau 19 (les points de stats sont à placer soi-même, la réserve ne change pas)
  // et tous les skins sauf le Bonnet du Héros et l'Épée de légende ; donné tout seul à l'ouverture (autoGift)
  "HEROS-YAIKI": {
    active: true, builtIn: true, who: "yaikiteiru", level: 19, until: new Date(2027, 0, 1).getTime(),
    looks: ["tenue-armure", "tenue-robe", "skin-faux",
      "costume-infini", "costume-nuages", "costume-aura", "costume-heros-bois", "costume-heros-temps", "costume-confrerie"]
  }
};
let fails = [];
/** Vérifie un code et donne ses tours ; renvoie { ok, spins } ou { ok: false, reason } */
export async function redeemCode(raw) {
  const code = normalizeCode(raw);
  if (!CODE_RE.test(code)) return { ok: false, reason: "format" };
  if (DB.getPurchases().some(p => p.id === codeTag(code))) return { ok: false, reason: "used" };
  const now = Date.now();
  fails = fails.filter(t => now - t < 60000);
  if (fails.length >= 5) return { ok: false, reason: "wait" };
  // le code est cherché en majuscules, puis tel qu'il a pu être créé en minuscules dans la console ;
  // un code intégré à l'appli marche sans la console (un document du même nom le remplace)
  let data = null;
  try {
    for (const id of new Set([code, code.toLowerCase()])) {
      const snap = await firestore.doc(`giftCodes/${id}`).get();
      if (snap.exists) { data = snap.data() || {}; break; }
    }
  } catch (err) {
    if (!BUILT_IN[code]) return { ok: false, reason: err?.code === "permission-denied" ? "closed" : "network" };
  }
  if (!data) data = BUILT_IN[code] || null;
  if (!data) { fails.push(now); return { ok: false, reason: "unknown" }; }
  // code réservé à un seul compte : pour les autres, il n'existe pas
  if (data.uid && data.uid !== DB.currentUserId) { fails.push(now); return { ok: false, reason: "unknown" }; }
  if (data.who && data.who !== Social.profile?.usernameLower) { fails.push(now); return { ok: false, reason: "unknown" }; }
  if (data.active === false || (data.until && now > data.until)) return { ok: false, reason: "expired" };
  // réglage d'un compte (réservé à un seul compte : uid, ou pseudo pour un code intégré) : { level, balance } → niveau et réserve de points spé visés
  const locked = !!data.uid || (!!data.builtIn && !!data.who);
  const adjusting = locked && (data.level != null || data.balance != null);
  const hero = heroGift(data, locked);
  // skins offertes (looks : identifiants de js/cosmetics.js), seulement celles qu'on n'a pas encore
  const looks = locked && Array.isArray(data.looks)
    ? [...new Set(data.looks.map(String))].filter(id => cosmeticById(id) && lookCount(id) <= 0)
    : [];
  const spins = (adjusting || hero || looks.length) && !Number(data.spins) ? 0 : Math.max(1, Math.min(MAX_SPINS, Math.floor(Number(data.spins) || 1)));
  if (!DB.getData() || DB.loadFailed) return { ok: false, reason: "save" };
  // geste commercial : les jours de pesée perdus sont remis d'abord (ils comptent dans le niveau réglé ensuite)
  const days = (data.uid || data.builtIn) && data.fillFrom && data.fillTo ? DB.fillMissingDays(String(data.fillFrom), String(data.fillTo)) : 0;
  let adjust = null;
  let target = null;
  if (adjusting) {
    const w = Shop.wallet();
    const level = data.level != null ? Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(data.level) || 1))) : null;
    const earned = level ? xpForLevel(level) : w.earned;
    const balance = data.balance != null ? Math.max(0, Math.floor(Number(data.balance) || 0)) : Math.max(0, w.earned - w.spent);
    adjust = { earned: earned - w.earned, spent: earned - balance - w.spent };
    target = { level: level || null, balance };
  }
  const gifts = looks.map(id => ({ id: nextLookTag(id), price: 0, at: now, from: "gift" }));
  if (!DB.addPurchases([...gifts, { id: codeTag(code), price: 0, at: now, spins, ...(adjust ? { adjust } : {}) }])) return { ok: false, reason: DB.getData() ? "used" : "save" };
  if (hero) DB.saveRpg({ ...(DB.getRpg() || {}), ...hero });
  return { ok: true, spins, days, adjusted: target, hero: !!hero, looks: looks.length };
}

/** Cadeau réservé à un pseudo : donné tout seul à l'ouverture, une fois (renvoie { days, spins } ou null) */
let autoDone = false;
export async function autoGift() {
  grantSplitShield();
  const who = Social.profile?.usernameLower;
  if (autoDone || !who || !DB.confirmed || DB.loadFailed || !DB._daysKnown) return null;
  const code = Object.keys(BUILT_IN).find(key => BUILT_IN[key].who === who && Date.now() < BUILT_IN[key].until);
  if (!code || DB.getPurchases().some(p => p.id === codeTag(code))) return null;
  autoDone = true;
  const result = await redeemCode(code);
  return result.ok ? result : null;
}

/** L'Épée de légende venait avec le Bouclier du Royaume : qui l'avait avant le 3 décembre reçoit aussi le bouclier, une fois */
const SPLIT_BEFORE = new Date(2026, 11, 3, 0, 0, 0).getTime();
let shieldDone = false;
function grantSplitShield() {
  if (shieldDone || !DB.confirmed || DB.loadFailed || !DB.getData()) return;
  shieldDone = true;
  const list = DB.getPurchases();
  const sword = list.find(p => String(p.id) === lookTag("skin-lame-legende"));
  const shieldTag = lookTag("skin-bouclier-royaume");
  if (!sword || (Number(sword.at) || 0) >= SPLIT_BEFORE || list.some(p => String(p.id) === shieldTag || String(p.id).startsWith(`${shieldTag}#`))) return;
  DB.addPurchase({ id: shieldTag, price: 0, at: Date.now(), from: "split" });
}

/* ─── La Forge : 3 skins de même rareté fondus → 1 skin de la rareté au-dessus ───
   Ce qu'on reçoit : au hasard (chances du coffre) parmi les skins de la rareté au-dessus du coffre en cours
   qu'on n'a pas encore. Noté forge:<id> { forge: { used: [3 ids], got } } + look:<got> ; les skins fondus ne sont plus à soi. */
export const FORGE_UP = { epic: "legendary", legendary: "mythic" };
// les auras se gagnent dans les caisses mais ne passent pas à la Forge
const forgeSkin = c => !!c && c.slot !== "aura";
/** Les skins du coffre (toutes saisons) qu'on a, d'une rareté */
export const forgeable = rarity => COSMETICS.filter(c => c.wheel && forgeSkin(c) && c.rarity === rarity && lookCount(c.id) > 0);
/** Ce que la Forge peut donner pour cette rareté */
export const forgePool = rarity => seasonWheel().filter(seg => seg.kind === "costume" && forgeSkin(cosmeticById(seg.item)) && cosmeticById(seg.item)?.rarity === FORGE_UP[rarity] && lookCount(seg.item) <= 0);
export function forge(ids) {
  if (!wheelOpen() || !Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3) return null;
  const items = ids.map(id => cosmeticById(id));
  if (items.some(item => !item?.wheel || !forgeSkin(item) || lookCount(item.id) <= 0)) return null;
  const rarity = items[0].rarity;
  if (!FORGE_UP[rarity] || items.some(item => item.rarity !== rarity)) return null;
  const pool = forgePool(rarity);
  if (!pool.length) return null;
  const total = pool.reduce((n, seg) => n + seg.weight, 0);
  let r = randomInt(Math.round(total * 1000)) / 1000;
  let seg = pool[pool.length - 1];
  for (const x of pool) { r -= x.weight; if (r < 0) { seg = x; break; } }
  const at = Date.now();
  const id = `forge:${at.toString(36)}${randomInt(1e6).toString(36)}`;
  if (!DB.addPurchases([{ id, price: 0, at, forge: { used: ids, got: seg.item } }, { id: nextLookTag(seg.item), price: 0, at, from: "forge" }])) return null;
  // un skin fondu qu'on portait est retiré
  const look = currentLook();
  const off = {};
  for (const item of items) if (look[item.slot] === item.id) off[item.slot] = null;
  if (Object.keys(off).length) saveLook(off);
  const reel = seasonWheel().filter(x => x.kind === "costume" && forgeSkin(cosmeticById(x.item)) && cosmeticById(x.item)?.rarity === FORGE_UP[rarity]);
  return { seg, gift: { kind: "costume", seg: seg.key, item: seg.item, forged: true }, reel };
}

const POINTS_MAX = 5 * MAX_LEVEL;
/** Héros rendu par un code réservé à un compte : stats (fce, agi, int, vol, vit) et classe (nom ou identifiant) */
function heroGift(data, locked = !!data.uid) {
  if (!locked) return null;
  const out = {};
  if (STATS.some(s => Number(data[s]) >= 0 && data[s] != null)) out.alloc = Object.fromEntries(STATS.map(s => [s, Math.max(0, Math.min(POINTS_MAX, Math.floor(Number(data[s]) || 0)))]));
  const cls = findClass(data.classe);
  if (cls && cls !== "novice") out.path = pathTo(cls);
  return Object.keys(out).length ? out : null;
}

/* ─── Un tour de roue : le gain est tiré puis enregistré ─── */
function pick(bonus = 0) {
  const wheel = WHEEL();
  const total = wheel.reduce((n, seg) => n + weightWith(seg, bonus), 0);
  let r = randomInt(Math.max(1, Math.round(total * 1000))) / 1000;
  for (const seg of wheel) { r -= weightWith(seg, bonus); if (r < 0) return seg; }
  return wheel[0];
}
/** paid : ce tour vient d'être acheté (un doublon rend alors son prix) ; bonus : ouverture multiple */
export function spinOnce({ paid = false, bonus = 0 } = {}) {
  if (!wheelOpen() || wheelState().spins <= 0) return null;
  const seg = pick(bonus);
  const at = Date.now();
  const id = `wheel:${at.toString(36)}${randomInt(1e6).toString(36)}`;
  const extra = [];
  let gift;
  if (seg.kind === "ps") gift = { kind: "ps", seg: seg.key, ps: seg.ps };
  else if (seg.kind === "coupon") gift = { kind: "coupon", seg: seg.key, pct: seg.pct };
  else if (seg.kind === "eyes") {
    if (ownsEyes(seg.eyes)) gift = { kind: "eyes", seg: seg.key, eyes: seg.eyes, dup: true, refund: paid ? SPIN_PRICE : 0 };
    else { gift = { kind: "eyes", seg: seg.key, eyes: seg.eyes }; extra.push({ id: eyesTag(seg.eyes), price: 0, at, from: "wheel" }); }
  } else if (seg.kind === "costume") {
    const item = cosmeticById(seg.item);
    if (ownsLook(item.id, item.price)) gift = { kind: "costume", seg: seg.key, item: item.id, dup: true, refund: paid ? SPIN_PRICE : 0 };
    else { gift = { kind: "costume", seg: seg.key, item: item.id }; extra.push({ id: nextLookTag(item.id), price: 0, at, from: "wheel" }); }
  } else if (seg.kind === "bg") {
    const bg = COSMETIC_BACKGROUNDS.find(b => b.id === seg.item);
    if (ownsLook(bg.id, bg.price)) gift = { kind: "bg", seg: seg.key, item: bg.id, dup: true, refund: paid ? SPIN_PRICE : 0 };
    else { gift = { kind: "bg", seg: seg.key, item: bg.id }; extra.push({ id: nextLookTag(bg.id), price: 0, at, from: "wheel" }); }
  } else {
    const dyes = [...HAIR_COLORS.map(c => ["hairColor", c.id]), ...EYE_COLORS.map(c => ["eyeColor", c.id])]
      .filter(([key, color]) => priceOf(key, color) && !Shop.owned(key, color));
    if (dyes.length) {
      const [key, color] = dyes[randomInt(dyes.length)];
      gift = { kind: "dye", seg: seg.key, item: `${key === "hairColor" ? "hair" : "eyes"}:${color}` };
      extra.push({ id: `${key}:${color}`, price: 0, at, from: "wheel" });
    } else gift = { kind: "dye", seg: seg.key, dup: true, refund: paid ? SPIN_PRICE : 0 };
  }
  if (!DB.addPurchases([...extra, { id, price: 0, at, gift }])) return null;
  return { seg, gift };
}

/** Ouvre n coffres d'un coup (les paid derniers achetés à l'instant) ; null si rien n'a pu s'ouvrir */
export function openMany(n, paid = 0) {
  const bonus = MULTI_BONUS[n] || 0;
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const res = spinOnce({ paid: i < paid, bonus });
    if (!res) break;
    out.push(res);
  }
  return out.length ? out : null;
}

/* ─── Le coffre : des cartes qui défilent et s'arrêtent sur le gain ──────── */
const STAR = `<path d="M0-9c.7 4.4 3.6 7.3 8 8-4.4.7-7.3 3.6-8 8-.7-4.4-3.6-7.3-8-8 4.4-.7 7.3-3.6 8-8z"/>`;
const PS = `<svg class="hx-ps" viewBox="0 0 24 24" aria-hidden="true"><use href="#ps-icon"/></svg>`;
const POTION = `<path d="M-3-9h6v5c3.7 1.4 6 4.6 6 8.1a9 9 0 0 1-18 0c0-3.5 2.3-6.7 6-8.1z"/>`;
// rareté des lots sans dessin (points, bons, teinture) : la couleur de leur carte
const LOT_RARITY = { ps50: "common", coupon20: "common", ps100: "uncommon", dye: "uncommon", coupon40: "rare", ps250: "rare" };
const bgById = id => COSMETIC_BACKGROUNDS.find(b => b.id === id);
const segRarity = seg => rarityByKey(seg.kind === "costume" ? cosmeticById(seg.item)?.rarity : seg.kind === "eyes" ? prizeEye(seg.eyes)?.rarity
  : seg.kind === "bg" ? (bgById(seg.item)?.img ? "epic" : "rare") : LOT_RARITY[seg.key] || "common");
const RARITY_ORDER = ["mythic", "legendary", "epic", "rare", "uncommon", "common"];

function cardArt(seg) {
  if (seg.kind === "ps") return `<svg class="gc-icon gc-star" viewBox="-11 -11 22 22" aria-hidden="true" focusable="false">${STAR}</svg><b class="gc-amount">+${seg.ps}</b>`;
  if (seg.kind === "coupon") return `<span class="gw-ticket gc-ticket" aria-hidden="true">−${seg.pct}%</span>`;
  if (seg.kind === "dye") return `<svg class="gc-icon gc-potion" viewBox="-12 -12 24 24" aria-hidden="true" focusable="false">${POTION}</svg>`;
  if (seg.kind === "eyes") return `<span class="gc-face">${figureSvg({ ...currentLook(), eyes: seg.eyes }, { view: "face", size: 80 })}</span>`;
  if (seg.kind === "bg") {
    const bg = bgById(seg.item);
    const css = bg.img ? `url(${decorUrl(bg.img, true)}) center bottom / cover no-repeat ${bg.color}` : bg.stops ? `linear-gradient(180deg, ${bg.stops.join(", ")})` : bg.color;
    return `<span class="gc-decor" style="background:${css}" aria-hidden="true"></span>`;
  }
  const art = cosmeticById(seg.item).art;
  if (art.aura) return `<img class="gc-img gc-aura" src="${auraThumbUrl(art.aura)}" alt="" decoding="async">`;
  const src = art.outfit ? pieceUrl("outfit", art.outfit) : art.hat ? pieceUrl("hat", art.hat) : art.companion ? pieceUrl("companion", art.companion) : thumbUrl("weapon", art.weapon);
  return `<img class="gc-img" src="${src}" alt="" decoding="async">`;
}
const card = (seg, attrs = "") => {
  const r = segRarity(seg);
  // points et bons : le montant est déjà dessiné, la carte dit seulement ce que c'est
  const label = seg.kind === "ps" ? T().card.ps : seg.kind === "coupon" ? T().card.coupon : segLabel(seg);
  return `<div class="gc-card r-${r.key}" style="--rc:${r.color}"${attrs}><div class="gc-art">${cardArt(seg)}</div><span class="gc-name">${esc(label)}</span></div>`;
};
/** Un lot au hasard, avec les mêmes chances que le tirage (pour remplir la bande) */
const pickLook = () => {
  let r = Math.random() * TOTAL();
  for (const seg of WHEEL()) { r -= seg.weight; if (r < 0) return seg; }
  return WHEEL()[0];
};
const CARD_W = 104;
const STEP = 112;          // carte + espace
const REEL_LEN = 54;
const WIN_AT = 47;         // la carte gagnante, vers la fin de la bande
const START_AT = 2;        // carte au centre avant l'ouverture
const reelCards = (win, pick = pickLook) => Array.from({ length: REEL_LEN }, (_, i) => card(win && i === WIN_AT ? win : pick(), i === WIN_AT ? " data-gc-win" : "")).join("");

function segLabel(seg) {
  const t = T();
  if (seg.kind === "ps") return fill(t.seg.ps, { n: seg.ps });
  if (seg.kind === "coupon") return fill(t.seg.coupon, { n: seg.pct });
  if (seg.kind === "dye") return t.seg.dye;
  if (seg.kind === "eyes") return prizeEye(seg.eyes)?.[lang()] || "";
  if (seg.kind === "bg") return bgById(seg.item)?.[lang()] || "";
  return cosmeticById(seg.item)[lang()];
}

/* ─── La fenêtre ─────────────────────────────────────── */
export function openWheel({ onChange, onClose, item = null } = {}) {
  // ouvert depuis un skin : son coffre ; sinon le dernier coffre choisi
  CHEST = validChest(item ? chestOf(item) : CHEST);
  const { sheet } = openSheet({ onClose });
  sheet.classList.add("hx", "gw");
  const st = { spinning: false, result: null, multi: null, msg: null, forge: { from: "epic", picked: [], confirm: false } };
  const changed = () => { onChange?.(); syncProfileAvatar(); };

  /** Contenu du coffre : chaque lot avec sa chance, du plus rare au plus courant */
  const contents = () => {
    const t = T();
    const share = WHEEL().filter(s => RARE_KINDS.has(s.kind)).reduce((n, s) => n + s.weight, 0);
    const list = [...WHEEL()].sort((x, y) => RARITY_ORDER.indexOf(segRarity(x).key) - RARITY_ORDER.indexOf(segRarity(y).key) || x.weight - y.weight);
    return `<section class="gc-contents" aria-labelledby="gc-contents-title">
      <h3 id="gc-contents-title" class="gc-h">${esc(t.odds)}</h3>
      <ul class="gc-legend">${RARITY_ORDER.filter(k => list.some(seg => segRarity(seg).key === k)).map(k => `<li><i style="background:${rarityByKey(k).color}"></i>${esc(rarityByKey(k)[lang()])}</li>`).join("")}</ul>
      <div class="gc-grid">${list.map(seg => `<div class="gc-cell">${card(seg)}<span class="gc-odds">${num((seg.weight / TOTAL()) * 100)} %</span></div>`).join("")}</div>
      <p class="gc-sum">${esc(fill(t.oddsSum, { n: num((share / TOTAL()) * 100) }))}</p>
    </section>`;
  };

  /** Les caisses à thème : une carte chacune, avec son objet le plus rare en image */
  const chestTabs = () => {
    const list = chestList();
    if (!list.length) return "";
    const t = T();
    return `<div class="gw-cases" role="radiogroup" aria-label="${esc(t.chestsLabel)}">${list.map(c => {
      const items = chestWheel(c.id).filter(seg => themed(seg) && casesOf(seg.item).includes(c.id));
      const cover = [...items].sort((x, y) => RARITY_ORDER.indexOf(segRarity(x).key) - RARITY_ORDER.indexOf(segRarity(y).key))[0];
      const name = c[lang()] || c.fr;
      return `<button type="button" role="radio" class="gw-case" aria-checked="${c.id === CHEST}" data-gw-chest="${esc(c.id)}" style="--case:${c.color || "#d9e4c8"}">
        <span class="gw-case-art" aria-hidden="true">${cover ? cardArt(cover) : ""}</span>
        <b class="gw-case-name">${esc(name)}</b><small class="gw-case-count">${esc(fill(t.caseCount, { n: items.length }))}</small></button>`;
    }).join("")}</div>`;
  };

  sheet.innerHTML = `
    <div class="tl-sheet-inner hx-wrap gw-wrap">
      <header class="hx-top">
        <div class="hx-titles"><p class="hx-kicker">${esc(T().kicker)}</p><h2 id="tl-sheet-title" class="hx-title" tabindex="-1">${esc(T().title)}</h2></div>
        <button type="button" class="icon-btn hx-close" data-sheet-close aria-label="${esc(T().close)}">✕</button>
      </header>
      <form class="hx-frame gw-code" novalidate>
        <label class="gw-code-label" for="gw-code-input">${esc(T().codeLabel)}</label>
        <div class="gw-code-row">
          <input id="gw-code-input" class="input" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" enterkeyhint="done" placeholder="${esc(T().codeHolder)}">
          <button type="submit" class="btn btn-ghost gw-validate">${esc(T().validate)}</button>
        </div>
        <p class="gw-msg" role="status" aria-live="polite"></p>
      </form>
      ${wheelOpen() ? "" : `<div class="hx-frame gw-closed"><p class="gw-closed-title">${esc(T().closedTitle)}</p><p class="hx-text">${esc(T().closedText)}</p></div>`}
      ${wheelOpen() ? `<div class="gw-chests-wrap">${chestTabs()}</div>` : ""}
      <div class="gc-reel"${wheelOpen() ? "" : " hidden"} aria-hidden="true">
        <div class="gc-strip">${reelCards(null)}</div>
        <span class="gc-marker"></span>
      </div>
      <p class="gw-spins" aria-live="polite"></p>
      <div class="gw-result" aria-live="polite"></div>
      <div class="gw-actions"></div>
      ${wheelOpen() ? `<section class="gc-forge" aria-labelledby="gc-forge-title"><h3 id="gc-forge-title" class="gc-h">${esc(T().forgeTitle)}</h3><p class="gc-forge-text">${esc(T().forgeText)}</p><div class="gc-forge-body"></div></section>` : ""}
      <div class="gw-contents">${wheelOpen() ? contents() : ""}</div>
    </div>`;

  const $ = s => sheet.querySelector(s);
  const reel = $(".gc-reel");
  const strip = $(".gc-strip");
  /** décalage de la bande pour que la carte i (plus un petit écart) soit sous le repère */
  const offsetFor = (i, jitter = 0) => reel.clientWidth / 2 - (i * STEP + CARD_W / 2 + jitter);
  const place = x => { strip.style.transition = "none"; strip.style.transform = `translateX(${x}px)`; };
  requestAnimationFrame(() => place(offsetFor(START_AT)));

  const renderBar = () => {
    const t = T();
    const { spins } = wheelState();
    const balance = Shop.wallet().balance;
    if (!wheelOpen()) {
      $(".gw-spins").textContent = spins ? fill(spins === 1 ? t.keptOne : t.kept, { n: spins }) : "";
      $(".gw-actions").innerHTML = "";
      return;
    }
    $(".gw-spins").textContent = (st.spinning ? t.spinning : spins === 1 ? t.spinsOne : spins ? fill(t.spins, { n: spins }) : t.spinsNone) + (st.spinning || !seasonUntil() ? "" : ` · ${seasonUntil()}`);
    $(".gw-spins").classList.toggle("is-lit", spins > 0 && !st.spinning);
    const r = st.result;
    const g = r?.gift;
    const see = g ? (g.kind === "costume" && !g.dup ? (cosmeticById(g.item)?.slot === "aura" ? "aura" : "costume") : g.kind === "bg" && !g.dup ? "bg"
      : g.kind === "eyes" && !g.dup ? "eyes" : g.kind === "dye" && !g.dup ? "dye" : g.kind === "coupon" ? "coupon" : "ps") : null;
    const opts = MULTI.map(n => {
      const cost = Math.max(0, n - spins) * SPIN_PRICE;
      const ok = balance >= cost;
      const bonus = Math.round((MULTI_BONUS[n] || 0) * 100);
      const label = [fill(n === 1 ? t.openOne : t.openMany, { n }), cost ? `${cost} ${t.purse}` : t.free, bonus ? fill(t.bonus, { n: bonus }) : ""].filter(Boolean).join(", ");
      return `<button type="button" class="gw-open${n === 1 ? " is-one" : ""}" data-gw-open="${n}" aria-label="${esc(label)}"${ok ? "" : " disabled"}>
        <b>×${n}</b><span class="gw-open-price">${cost ? `${PS}${cost}` : esc(t.free)}</span>${bonus ? `<small>${esc(fill(t.bonusShort, { n: bonus }))}</small>` : ""}</button>`;
    }).join("");
    $(".gw-actions").innerHTML = st.spinning ? "" : `
      <div class="gw-multi" role="group" aria-label="${esc(t.openLabel)}">${opts}</div>
      ${!spins && balance < SPIN_PRICE ? `<p class="gw-short">${esc(fill(t.buyShort, { n: SPIN_PRICE - balance }))}</p>` : ""}
      ${see ? `<button type="button" class="btn btn-surface btn-block" data-gw-see="${see}">${esc(t.see[see])}</button>` : ""}`;
  };

  const prizeHtml = ({ seg, gift }) => {
    const t = T();
    const L = lang();
    let art;
    let name;
    let detail;
    let rarity = null;
    if (gift.kind === "costume") {
      const item = cosmeticById(gift.item);
      rarity = rarityByKey(item.rarity);
      name = item[L];
      art = `<div class="gw-prize-fig">${figureSvg({ ...currentLook(), [item.slot]: item.id }, { view: "full", size: 112, frame: true, gear: wornGear(), label: name })}</div>`;
      detail = gift.forged ? t.forgeDetail : gift.dup ? (gift.refund ? fill(t.detail.costumeDup, { n: gift.refund }) : t.detail.costumeDupFree) : item.slot === "aura" ? t.detail.aura : t.detail.costume;
    } else if (gift.kind === "bg") {
      const bg = bgById(gift.item);
      rarity = segRarity({ kind: "bg", item: gift.item });
      name = bg[L];
      art = `<div class="gw-prize-fig">${figureSvg({ ...currentLook(), bg: bg.id }, { view: "full", size: 112, frame: true, scene: bg.id, gear: wornGear(), label: name })}</div>`;
      detail = gift.dup ? (gift.refund ? fill(t.detail.costumeDup, { n: gift.refund }) : t.detail.costumeDupFree) : t.detail.bg;
    } else if (gift.kind === "eyes") {
      const eye = prizeEye(gift.eyes);
      rarity = rarityByKey(eye?.rarity);
      name = eye?.[L] || "";
      art = `<div class="gw-prize-fig">${figureSvg({ ...currentLook(), eyes: gift.eyes }, { view: "face", size: 112, frame: true, label: name })}</div>`;
      detail = gift.dup ? (gift.refund ? fill(t.detail.eyesDup, { n: gift.refund }) : t.detail.costumeDupFree) : t.detail.eyes;
    } else if (gift.kind === "ps") {
      name = fill(t.seg.ps, { n: gift.ps });
      art = `<svg class="gw-prize-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#ps-icon"/></svg>`;
      detail = t.detail.ps;
    } else if (gift.kind === "coupon") {
      name = fill(t.seg.coupon, { n: gift.pct });
      art = `<span class="gw-ticket" aria-hidden="true">−${gift.pct}%</span>`;
      detail = t.detail.coupon;
    } else {
      if (gift.dup) {
        name = gift.refund ? fill(t.seg.ps, { n: gift.refund }) : t.dupFreeName;
        art = `<svg class="gw-prize-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#ps-icon"/></svg>`;
        detail = gift.refund ? fill(t.detail.dyeDup, { n: gift.refund }) : t.detail.dyeDupFree;
      } else {
        const [part, color] = gift.item.split(":");
        const key = part === "hair" ? "hairColor" : "eyeColor";
        const c = (part === "hair" ? HAIR_COLORS : EYE_COLORS).find(x => x.id === color);
        const word = i18n.t(`avatarParts.${key}.${color}`);
        name = L === "en" ? `${word.charAt(0).toUpperCase()}${word.slice(1)} ${part === "hair" ? "hair" : "eyes"}` : `${part === "hair" ? "Cheveux" : "Yeux"} ${word}`;
        art = `<svg class="gw-prize-icon gw-prize-potion" viewBox="-12 -12 24 24" aria-hidden="true"><g fill="${c.color}">${POTION}</g></svg>`;
        detail = t.detail.dye;
      }
    }
    void seg;
    const key = rarity ? rarity.key : "common";
    return `
      <article class="gw-prize r-${key}${rarity ? " is-rare" : ""}">
        <div class="gw-prize-art r-${key}">${art}<span class="hx-burst" aria-hidden="true">${Array.from({ length: 12 }, (_, k) => `<i style="--a:${k * 30}deg"></i>`).join("")}</span></div>
        <div class="gw-prize-text">
          <p class="gw-prize-kicker">${esc(t.win)}</p>
          <h3 class="gw-prize-name r-${key}" tabindex="-1">${esc(name)}</h3>
          ${rarity ? `<span class="hx-rchip r-${key}">${esc(rarity[L])}</span>` : ""}
          <p class="hx-muted">${esc(detail)}</p>
        </div>
      </article>`;
  };

  /** Ouverture multiple : tous les lots, le plus rare en premier (il est aussi montré en grand) */
  const multiHtml = list => {
    const t = T();
    const ps = list.reduce((n, r) => n + (r.gift.kind === "ps" ? r.gift.ps : 0) + (r.gift.dup ? r.gift.refund || 0 : 0), 0);
    const fresh = list.filter(r => RARE_KINDS.has(r.gift.kind) && !r.gift.dup).length;
    return `<section class="gw-haul" aria-labelledby="gw-haul-title">
      <h3 id="gw-haul-title" class="gc-h">${esc(fill(t.haulTitle, { n: list.length }))}</h3>
      <p class="gw-haul-sum">${esc([fresh ? fill(fresh === 1 ? t.haulNewOne : t.haulNew, { n: fresh }) : "", ps ? fill(t.haulPs, { n: ps }) : ""].filter(Boolean).join(" · ") || t.haulNone)}</p>
      <div class="gc-grid gw-haul-grid">${list.map((r, i) => `<div class="gw-haul-cell${r.gift.dup ? " is-dup" : ""}" style="--i:${i}">${card(r.seg)}${r.gift.dup ? `<span class="gw-dup">${esc(r.gift.refund ? fill(t.dupBack, { n: r.gift.refund }) : t.dupFreeName)}</span>` : ""}</div>`).join("")}</div>
    </section>`;
  };

  /** La Forge : choisir 3 skins de même rareté, confirmer, puis la bande révèle le skin forgé */
  const renderForge = () => {
    const box = $(".gc-forge-body");
    if (!box) return;
    const t = T();
    const from = st.forge.from;
    const owned = forgeable(from);
    st.forge.picked = st.forge.picked.filter(id => owned.some(c => c.id === id));
    const pool = forgePool(from);
    const look = currentLook();
    const rname = key => rarityByKey(key)[lang()].toLowerCase();
    const tabs = `<div class="hx-chips gc-forge-tabs" role="radiogroup" aria-label="${esc(t.forgeTitle)}">${Object.keys(FORGE_UP).map(k => `<button type="button" role="radio" class="hx-chip" aria-checked="${k === from}" data-gc-from="${k}">${esc(t.forgeTab[k])}</button>`).join("")}</div>`;
    let body;
    if (!pool.length) body = `<p class="gc-forge-note">${esc(fill(t.forgeFull, { r: rname(FORGE_UP[from]) }))}</p>`;
    else if (owned.length < 3) body = `<p class="gc-forge-note">${esc(fill(owned.length ? t.forgeFew : t.forgeNone, { r: rname(from), n: owned.length }))}</p>`;
    else {
      const n = st.forge.picked.length;
      const grid = owned.map(c => {
        const on = st.forge.picked.includes(c.id);
        const worn = look[c.slot] === c.id;
        return `<button type="button" class="gc-pick${on ? " is-on" : ""}" data-gc-pick="${esc(c.id)}" aria-pressed="${on}">${card({ kind: "costume", item: c.id })}${worn ? `<span class="gc-worn">${esc(t.worn)}</span>` : ""}</button>`;
      }).join("");
      const action = st.forge.confirm && n === 3
        ? `<p class="gc-forge-warn" role="alert">${esc(t.forgeWarn)}</p><div class="gc-forge-actions"><button type="button" class="btn btn-primary btn-block" data-gc-forge-go>${esc(t.forgeConfirm)}</button><button type="button" class="btn btn-surface btn-block" data-gc-forge-cancel>${esc(t.cancel)}</button></div>`
        : `<button type="button" class="btn btn-primary btn-block gc-forge-btn" data-gc-forge${n === 3 ? "" : " disabled"}>${esc(fill(t.forgeBtn, { n }))}</button>`;
      body = `<div class="gc-grid gc-forge-grid">${grid}</div>${action}`;
    }
    box.innerHTML = tabs + body;
  };

  const showResult = () => {
    st.spinning = false;
    reel.classList.remove("is-rolling");
    reel.classList.add("is-done");
    $("[data-gc-win]")?.classList.add("is-win");
    $(".gw-result").innerHTML = st.result ? prizeHtml(st.result) + (st.multi ? multiHtml(st.multi) : "") : "";
    renderBar();
    renderForge();
    $(".gw-prize-name")?.focus({ preventScroll: true });
    $(".gw-result")?.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
    try { navigator.vibrate?.([18, 40, 30]); } catch { /* sans vibreur */ }
  };

  const spin = (paid = false) => {
    if (st.spinning) return;
    const res = spinOnce({ paid });
    if (!res) { renderBar(); return; }
    st.result = res;
    st.multi = null;
    st.spinning = true;
    changed();
    roll(res.seg);
  };
  /** Plusieurs coffres : la bande s'arrête sur le plus beau lot, puis tous les lots s'affichent */
  const spinMany = (n, paid) => {
    if (st.spinning) return;
    const list = openMany(n, paid);
    if (!list) { renderBar(); return; }
    const score = r => RARITY_ORDER.indexOf(segRarity(r.seg).key) + (r.gift.dup ? 10 : 0);
    const sorted = [...list].sort((x, y) => score(x) - score(y));
    st.result = sorted[0];
    st.multi = sorted;
    st.spinning = true;
    changed();
    roll(sorted[0].seg);
  };

  /** La bande défile et s'arrête sur le gain (déjà tiré) : carte WIN_AT ; pick remplit le reste */
  const roll = (winSeg, pick = pickLook) => {
    $(".gw-result").innerHTML = "";
    reel.classList.remove("is-done");
    strip.innerHTML = reelCards(winSeg, pick);
    place(offsetFor(START_AT));
    renderBar();
    const target = offsetFor(WIN_AT, (Math.random() - 0.5) * (CARD_W - 28));
    if (reducedMotion()) { place(target); showResult(); return; }
    strip.getBoundingClientRect();   // la position de départ est prise avant l'animation
    reel.classList.add("is-rolling");
    strip.style.transition = "transform 6.2s cubic-bezier(0.1, 0.72, 0.12, 1)";
    strip.style.transform = `translateX(${target}px)`;
    // petit « clic » à chaque carte qui passe sous le repère (téléphones qui vibrent), seulement quand ça ralentit
    let last = 0, lastCard = START_AT, raf = 0;
    const tick = now => {
      if (!st.spinning) return;
      let x = 0;
      try { x = new DOMMatrixReadOnly(getComputedStyle(strip).transform).m41; } catch { /* position inconnue */ }
      const under = Math.floor((reel.clientWidth / 2 - x) / STEP);
      if (under !== lastCard) { lastCard = under; if (now - last > 70) { last = now; try { navigator.vibrate?.(6); } catch { /* sans vibreur */ } } }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    let done = false;
    const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); showResult(); };
    strip.addEventListener("transitionend", finish, { once: true });
    setTimeout(finish, 6800);
  };

  $(".gw-code").addEventListener("submit", async event => {
    event.preventDefault();
    const t = T();
    const input = $("#gw-code-input");
    const btn = $(".gw-validate");
    const msg = $(".gw-msg");
    btn.disabled = true;
    msg.className = "gw-msg";
    msg.textContent = t.checking;
    const res = await redeemCode(input.value);
    btn.disabled = false;
    if (res.ok) {
      msg.className = "gw-msg is-ok";
      msg.textContent = [
        res.adjusted ? fill(res.adjusted.level ? t.okAdjust : t.okAdjustPs, { level: res.adjusted.level, n: res.adjusted.balance })
          : res.spins ? (res.spins === 1 ? t.okOne : fill(t.ok, { n: res.spins })) : "",
        res.hero ? t.okHero : "",
        res.days ? fill(res.days === 1 ? t.daysOne : t.days, { n: res.days }) : ""
      ].filter(Boolean).join(" ");
      input.value = "";
      changed();
      renderBar();
      $("[data-gw-spin]")?.focus();
    } else {
      msg.className = "gw-msg is-error";
      msg.textContent = t.errors[res.reason] || t.errors.network;
      input.focus();
    }
  });

  sheet.addEventListener("click", event => {
    if (!wheelOpen() && event.target.closest("[data-gw-open], [data-gw-chest], [data-gc-from], [data-gc-pick], [data-gc-forge], [data-gc-forge-go]")) return;
    // changer de coffre : la bande et le contenu suivent
    const chestBtn = event.target.closest("[data-gw-chest]");
    if (chestBtn) {
      if (st.spinning) return;
      CHEST = validChest(chestBtn.dataset.gwChest);
      $(".gw-chests-wrap").innerHTML = chestTabs();
      strip.innerHTML = reelCards(null);
      place(offsetFor(START_AT));
      $(".gw-contents").innerHTML = contents();
      $(`[data-gw-chest="${CHEST}"]`)?.focus();
      return;
    }
    // la Forge
    const fromBtn = event.target.closest("[data-gc-from]");
    if (fromBtn) { if (st.spinning) return; st.forge = { from: fromBtn.dataset.gcFrom, picked: [], confirm: false }; renderForge(); $(`[data-gc-from="${st.forge.from}"]`)?.focus(); return; }
    const pickBtn = event.target.closest("[data-gc-pick]");
    if (pickBtn) {
      if (st.spinning) return;
      const id = pickBtn.dataset.gcPick;
      const picked = st.forge.picked;
      st.forge.picked = picked.includes(id) ? picked.filter(x => x !== id) : picked.length < 3 ? [...picked, id] : picked;
      st.forge.confirm = false;
      renderForge();
      $(`[data-gc-pick="${id}"]`)?.focus();
      return;
    }
    if (event.target.closest("[data-gc-forge]")) { if (st.forge.picked.length === 3) { st.forge.confirm = true; renderForge(); $("[data-gc-forge-go]")?.focus(); } return; }
    if (event.target.closest("[data-gc-forge-cancel]")) { st.forge.confirm = false; renderForge(); $("[data-gc-forge]")?.focus(); return; }
    if (event.target.closest("[data-gc-forge-go]")) {
      if (st.spinning) return;
      const res = forge(st.forge.picked);
      st.forge = { from: st.forge.from, picked: [], confirm: false };
      if (!res) { renderForge(); return; }
      st.result = res;
      st.multi = null;
      st.spinning = true;
      changed();
      renderForge();
      reel.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
      roll(res.seg, () => res.reel[randomInt(res.reel.length)]);
      return;
    }
    // ouvrir 1, 3, 5 ou 10 coffres : les coffres offerts d'abord, le reste s'achète avec les points spé
    const openBtn = event.target.closest("[data-gw-open]");
    if (openBtn) {
      const n = Number(openBtn.dataset.gwOpen);
      if (st.spinning || !MULTI.includes(n)) return;
      const need = Math.max(0, n - wheelState().spins);
      if (Shop.wallet().balance < need * SPIN_PRICE) return;
      if (need && !DB.addPurchase({ id: `spin:${Date.now().toString(36)}${randomInt(1e6).toString(36)}`, price: need * SPIN_PRICE, at: Date.now(), spins: need })) return;
      if (need) changed();
      if (n === 1) spin(need > 0);
      else { reel.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" }); spinMany(n, need); }
      return;
    }
    const see = event.target.closest("[data-gw-see]");
    if (see) {
      const tab = { costume: "look", aura: "look", bg: "look", eyes: "look", dye: "look", coupon: "shop", ps: "hero" }[see.dataset.gwSee] || "hero";
      openHero({ tab, onChange });
    }
  });

  renderBar();
  renderForge();
  $("#tl-sheet-title")?.focus();
  return sheet;
}
