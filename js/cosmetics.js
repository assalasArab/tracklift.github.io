/* ═══════════════════════════════════════════════════════════
   Apparence du personnage (préprod) : ce qui se voit, sans bonus.
   - costume    : tenue entière, posée sur l'emplacement « Tenue »
   - weaponSkin : skin d'arme, posée sur l'emplacement « Arme »
   - hat        : couvre-chef (chapeau, capuche, casque…), sans bonus
   - companion  : compagnon à côté du personnage
   - bg         : fond derrière le personnage
   Une skin garde les bonus de l'équipement qu'elle recouvre.
   Dessins : pages « maj skin », découpées par _bench/avatar3-build.py
   (art.outfit / art.weapon = nom de la pièce dans js/avatar3-art.js).
   ═══════════════════════════════════════════════════════════ */

/** Emplacements d'apparence, et l'emplacement d'équipement que chacun recouvre */
export const LOOK_SLOTS = [
  { key: "costume", covers: "outfit" },
  { key: "weaponSkin", covers: "weapon" },
  { key: "offhandSkin", covers: "offhand" },
  { key: "hat", covers: null },
  { key: "companion", covers: null },
  { key: "bg", covers: null }
];

/** Fonds : couleurs unies (libres) et dégradés (à débloquer avec des points spé) */
export const COSMETIC_BACKGROUNDS = [
  { id: "menthe", color: "#bee7b8", price: 0, fr: "Menthe", en: "Mint" },
  { id: "sauge", color: "#d3dcbc", price: 0, fr: "Sauge", en: "Sage" },
  { id: "creme", color: "#fbf0dc", price: 0, fr: "Crème", en: "Cream" },
  { id: "peche", color: "#ffd5b0", price: 0, fr: "Pêche", en: "Peach" },
  { id: "ciel", color: "#cde4ee", price: 0, fr: "Ciel", en: "Sky" },
  { id: "aube", stops: ["#ffd5b0", "#f8d0d6", "#cde4ee"], color: "#f8d0d6", price: 120, fr: "Aube", en: "Dawn" },
  { id: "foret", stops: ["#d3dcbc", "#8fb38a", "#4e7a52"], color: "#8fb38a", price: 160, fr: "Forêt", en: "Forest" },
  { id: "crepuscule", stops: ["#2c3e66", "#7b5cd6", "#ff8a3d"], color: "#7b5cd6", price: 220, fr: "Crépuscule", en: "Dusk" },
  { id: "arene", stops: ["#fbe39a", "#ff8a3d", "#c43c1e"], color: "#ff8a3d", price: 260, fr: "Arène", en: "Arena" }
];

/** Skins dessinées (apparence seule).
    wheel : costume qu'on ne trouve qu'à la Roue des cadeaux (js/gift-wheel.js) ; rarity : sa rareté */
export const COSMETICS = [
  { id: "tenue-tracklift", slot: "costume", fr: "Tenue TrackLift", en: "TrackLift outfit", price: 0, art: { outfit: "casual" } },
  { id: "tenue-armure", slot: "costume", fr: "Armure", en: "Armour", price: 300, art: { outfit: "armor" } },
  { id: "tenue-robe", slot: "costume", fr: "Robe de mage", en: "Mage robe", price: 300, art: { outfit: "robe" } },
  { id: "skin-faux", slot: "weaponSkin", fr: "Faux", en: "Scythe", price: 300, art: { weapon: "scythe" } },
  // costumes de la Roue des cadeaux (du moins rare au plus rare)
  { id: "costume-infini", slot: "costume", fr: "Tenue de l'Infini", en: "Infinity outfit", price: 0, wheel: true, rarity: "epic", art: { outfit: "gojo" } },
  { id: "costume-nuages", slot: "costume", fr: "Manteau des Nuages rouges", en: "Red Cloud cloak", price: 0, wheel: true, rarity: "legendary", art: { outfit: "akatsuki" } },
  { id: "costume-aura", slot: "costume", fr: "Kimono de l'Aura dorée", en: "Golden Aura gi", price: 0, wheel: true, rarity: "mythic", art: { outfit: "dbz" } },
  // saison 2 (dessins faits avec Gemini, installés par _bench/gemini-import.py)
  { id: "costume-heros-bois", slot: "costume", fr: "Tunique du Héros des Bois", en: "Woodland Hero tunic", price: 0, wheel: true, rarity: "epic", art: { outfit: "heros-bois" } },
  { id: "costume-heros-temps", slot: "costume", fr: "Tunique du Héros du Temps", en: "Hero of Time tunic", price: 0, wheel: true, rarity: "legendary", art: { outfit: "heros-temps" } },
  { id: "skin-lame-legende", slot: "weaponSkin", fr: "Épée de légende", en: "Legend sword", price: 0, wheel: true, rarity: "legendary", art: { weapon: "lame-legende" } },
  { id: "skin-bouclier-royaume", slot: "weaponSkin", offhand: true, fr: "Bouclier du Royaume", en: "Kingdom shield", price: 0, wheel: true, rarity: "epic", art: { weapon: "bouclier-royaume" } },
  { id: "bonnet-heros", slot: "hat", fr: "Bonnet du Héros", en: "Hero's cap", price: 0, wheel: true, rarity: "epic", art: { hat: "bonnet-heros" } },
  { id: "costume-confrerie", slot: "costume", fr: "Tenue de la Confrérie", en: "Brotherhood attire", price: 0, wheel: true, rarity: "mythic", art: { outfit: "confrerie" } },
  // décembre 2026, Coffre de l'hiver (dossier « new skin » : une skin avec coupe ou capuche est séparée en deux pièces)
  { id: "costume-roi-dechu", slot: "costume", fr: "Manteau du Roi déchu", en: "Fallen King's coat", price: 0, wheel: true, rarity: "mythic", art: { outfit: "roi-dechu" } },
  { id: "skin-lame-roi", slot: "weaponSkin", fr: "Lame du Roi déchu", en: "Fallen King's blade", price: 0, wheel: true, rarity: "legendary", art: { weapon: "lame-roi" } },
  { id: "costume-physicien", slot: "costume", fr: "Combinaison du physicien", en: "Physicist's suit", price: 0, wheel: true, rarity: "epic", art: { outfit: "physicien" } },
  { id: "costume-aigle", slot: "costume", fr: "Tenue de l'Aigle blanc", en: "White Eagle attire", price: 0, wheel: true, rarity: "legendary", art: { outfit: "aigle" } },
  { id: "capuche-aigle", slot: "hat", fr: "Capuche de l'Aigle blanc", en: "White Eagle hood", price: 0, wheel: true, rarity: "epic", art: { hat: "capuche-aigle" } },
  { id: "costume-spartan", slot: "costume", fr: "Armure du Spartan", en: "Spartan armour", price: 0, wheel: true, rarity: "legendary", art: { outfit: "spartan" } },
  { id: "casque-spartan", slot: "hat", fr: "Casque du Spartan", en: "Spartan helmet", price: 0, wheel: true, rarity: "epic", art: { hat: "casque-spartan" } },
  { id: "skin-cle-lumiere", slot: "weaponSkin", fr: "Clé de lumière", en: "Key of light", price: 0, wheel: true, rarity: "legendary", art: { weapon: "cle-lumiere" } },
  { id: "costume-porte-cle", slot: "costume", fr: "Tenue du Porteur de Clé", en: "Keybearer outfit", price: 0, wheel: true, rarity: "legendary", art: { outfit: "porte-cle" } },
  { id: "costume-abysse", slot: "costume", fr: "Armure de l'Abîme", en: "Abyss armour", price: 0, wheel: true, rarity: "legendary", art: { outfit: "abysse" } },
  { id: "skin-lame-abysse", slot: "weaponSkin", fr: "Grande épée de l'Abîme", en: "Abyss greatsword", price: 0, wheel: true, rarity: "legendary", art: { weapon: "lame-abysse" } },
  { id: "costume-paladin-sacre", slot: "costume", fr: "Armure du Paladin sacré", en: "Holy paladin armour", price: 0, wheel: true, rarity: "legendary", art: { outfit: "paladin-sacre" } },
  { id: "costume-rage", slot: "costume", fr: "Armure de la Rage", en: "Armour of Rage", price: 0, wheel: true, rarity: "mythic", art: { outfit: "rage" } },
  { id: "costume-loup-blanc", slot: "costume", fr: "Armure du Loup blanc", en: "White Wolf armour", price: 0, wheel: true, rarity: "mythic", art: { outfit: "loup-blanc" } }
];

/** Dessin de chaque équipement (en attendant un dessin par objet, plusieurs partagent le même) */
export const GEAR_ART = {
  survet: { outfit: "casual" },
  cuir: { outfit: "armor" }, mailles: { outfit: "mail" }, cape: { outfit: "ornate" }, armureCeleste: { outfit: "seraph" },
  robe: { outfit: "robe" }, habit: { outfit: "habit" }, tenueArchimage: { outfit: "archimage" }, combiMecha: { outfit: "mecha" },
  baton: { weapon: "staff" }, batonAstral: { weapon: "staff" }, batonSauvage: { weapon: "staff" }, batonComete: { weapon: "staff" }, batonChene: { weapon: "staff" },
  epee: { weapon: "sword" },
  dague: { weapon: "dagger" }, lames: { weapon: "dagger" }, lameOmbre: { weapon: "dagger" },
  bouclier: { weapon: "shield" }, egide: { weapon: "shield" },
  faux: { weapon: "scythe" }, fauxAmes: { weapon: "scythe" },
  grimoire: { weapon: "grimoire" },
  sceptre: { weapon: "scepter" }, masse: { weapon: "scepter" }, relique: { weapon: "scepter" },
  cle: { weapon: "wrench" }, tourelle: { weapon: "wrench" }, canon: { weapon: "wrench" },
  // objets ajoutés en novembre 2026 (dessins existants)
  debardeur: { outfit: "casual" }, kimono: { outfit: "kimono" }, togeEtoiles: { outfit: "robe" },
  plates: { outfit: "plates" }, armureAzur: { outfit: "azur" }, manteauRodeur: { outfit: "rodeur" }, armureTitan: { outfit: "titan" }, armureLegende: { outfit: "legende" },
  rempart: { weapon: "shield" }, crocsNuit: { weapon: "dagger" }, murmure: { weapon: "dagger" },
  batonNova: { weapon: "staff" }, batonMonde: { weapon: "staff" }, fauxEclipse: { weapon: "scythe" },
  marteauAube: { weapon: "scepter" }, sceptreSoleil: { weapon: "scepter" }, codexInfini: { weapon: "grimoire" },
  railgun: { weapon: "wrench" }, cleMaitresse: { weapon: "wrench" }, lameTitans: { weapon: "lame-titans" },
  // armes dessinées avec Gemini (saison 2)
  hache: { weapon: "hache" }, fendeuse: { weapon: "fendeuse" }, briseMonts: { weapon: "brise-monts" },
  barre: { weapon: "barre" }, arc: { weapon: "arc" }, arcFaucon: { weapon: "arc-faucon" }
};

/** Quand rien d'autre n'est mis : un slip (le personnage n'est jamais tout nu) */
export const DEFAULT_OUTFIT = "underwear";

export const cosmeticById = id => (id ? COSMETICS.find(item => item.id === id) || null : null);
export const cosmeticsFor = slot => COSMETICS.filter(item => item.slot === slot);
export const lookTag = id => `look:${id}`;
/** Skin qui se porte aussi en seconde main (bouclier) */
export const canOffhand = item => !!item?.offhand;
