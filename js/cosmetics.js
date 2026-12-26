/* ═══════════════════════════════════════════════════════════
   Apparence du personnage (préprod) : ce qui se voit, sans bonus.
   - costume    : tenue entière, posée sur l'emplacement « Tenue »
   - weaponSkin : skin d'arme, posée sur l'emplacement « Arme »
   - hat        : couvre-chef (chapeau, capuche, casque…), sans bonus
   - companion  : compagnon à côté du personnage
   - aura       : aura animée autour du personnage (à acheter au Comptoir)
   - bg         : fond derrière le personnage
   Une skin garde les bonus de l'équipement qu'elle recouvre.
   Dessins : pages « maj skin », découpées par _bench/avatar3-build.py
   (art.outfit / art.weapon = nom de la pièce dans js/avatar3-art.js).
   ═══════════════════════════════════════════════════════════ */
import { SKIN_CATS } from "./skin-cats.js?v=20261226f";

/** Emplacements d'apparence, et l'emplacement d'équipement que chacun recouvre */
export const LOOK_SLOTS = [
  { key: "costume", covers: "outfit" },
  { key: "weaponSkin", covers: "weapon" },
  { key: "offhandSkin", covers: "offhand" },
  { key: "hat", covers: null },
  { key: "companion", covers: null },
  { key: "aura", covers: null },
  { key: "bg", covers: null }
];

/** Fonds : couleurs unies (libres), dégradés et décors de monde (à débloquer avec des points spé).
    img : décor peint (assets/decors/<img>.webp, et <img>-mini.webp pour les icônes) ; color : sa teinte moyenne, le temps qu'il charge */
export const COSMETIC_BACKGROUNDS = [
  { id: "menthe", color: "#bee7b8", price: 0, fr: "Menthe", en: "Mint" },
  { id: "sauge", color: "#d3dcbc", price: 0, fr: "Sauge", en: "Sage" },
  { id: "creme", color: "#fbf0dc", price: 0, fr: "Crème", en: "Cream" },
  { id: "peche", color: "#ffd5b0", price: 0, fr: "Pêche", en: "Peach" },
  { id: "ciel", color: "#cde4ee", price: 0, fr: "Ciel", en: "Sky" },
  { id: "aube", stops: ["#ffd5b0", "#f8d0d6", "#cde4ee"], color: "#f8d0d6", price: 120, fr: "Aube", en: "Dawn" },
  { id: "foret", stops: ["#d3dcbc", "#8fb38a", "#4e7a52"], color: "#8fb38a", price: 160, fr: "Forêt", en: "Forest" },
  { id: "crepuscule", stops: ["#2c3e66", "#7b5cd6", "#ff8a3d"], color: "#7b5cd6", price: 220, fr: "Crépuscule", en: "Dusk" },
  { id: "arene", stops: ["#fbe39a", "#ff8a3d", "#c43c1e"], color: "#ff8a3d", price: 260, fr: "Arène", en: "Arena" },
  // décors de monde (12/12/2026), un par famille de tenues
  // light : la lumière du décor posée sur le héros et le compagnon (avatar3.js, lightLayers)
  //   from : d'où elle vient (tl haut gauche, t haut, tr haut droite) ; key / k : teinte et force côté éclairé (soft-light) ;
  //   shade / s0 / s1 : teinte de l'ombre et sa force côté éclairé puis côté opposé ; rim / r : liseré de lumière sur les bords
  // fx : ce qui passe devant le héros (avatar3.js, FX : pétales, neige, braises…) ; grass : touffes d'herbe floues au premier plan, de cette couleur
  { id: "foret-ruines", img: "foret-ruines", color: "#687955", price: 350, fr: "Forêt des ruines", en: "Forest of ruins",
    light: { from: "tr", key: "#ffe08a", k: 0.5, shade: "#4f7a6a", s0: 0, s1: 0.45, rim: "#fff1b0", r: 1 }, fx: ["fireflies", "leaves"], grass: "#2f4a26" },
  { id: "cerisiers", img: "cerisiers", color: "#afa89b", price: 350, fr: "Jardin des cerisiers", en: "Cherry garden",
    light: { from: "tl", key: "#ffd6e4", k: 0.4, shade: "#a77aa8", s0: 0, s1: 0.35, rim: "#ffe0ec", r: 0.9 }, fx: ["petals"], grass: "#3d5a2e" },
  { id: "dojo-montagne", img: "dojo-montagne", color: "#988f7d", price: 350, fr: "Dojo de montagne", en: "Mountain dojo",
    light: { from: "tl", key: "#ffe2b0", k: 0.45, shade: "#7d7a9a", s0: 0, s1: 0.4, rim: "#fff0d0", r: 0.9 }, fx: ["leaves", "dust"], grass: "#3f4f2c" },
  { id: "toits-ville", img: "toits-ville", color: "#bc9a7f", price: 350, fr: "Toits de la vieille ville", en: "Old town rooftops",
    light: { from: "tr", key: "#ffb066", k: 0.6, shade: "#8a5a8a", s0: 0.05, s1: 0.45, rim: "#ffc07a", r: 1 }, fx: ["dust"] },
  { id: "navire", img: "navire", color: "#929794", price: 350, fr: "Pont du navire", en: "Ship deck",
    light: { from: "tl", key: "#fff4d0", k: 0.4, shade: "#4f86b8", s0: 0, s1: 0.35, rim: "#ffffff", r: 0.9 }, fx: ["spray", "sparkles"] },
  { id: "temple-sacre", img: "temple-sacre", color: "#c8c4b7", price: 350, fr: "Temple sacré", en: "Sacred temple",
    light: { from: "t", key: "#ffe7a0", k: 0.6, shade: "#c9a97a", s0: 0, s1: 0.25, rim: "#fff4c8", r: 1 }, fx: ["feathers", "sparkles"] },
  { id: "citadelle-glace", img: "citadelle-glace", color: "#afc1ce", price: 350, fr: "Citadelle de glace", en: "Ice citadel",
    light: { from: "tl", key: "#e6f6ff", k: 0.45, shade: "#6d95c9", s0: 0.05, s1: 0.45, rim: "#c8f4ff", r: 1 }, fx: ["snow"] },
  { id: "ville-nuit", img: "ville-nuit", color: "#3c4a5a", price: 350, fr: "Ville de nuit", en: "Night city",
    light: { from: "tr", key: "#9ec2ff", k: 0.35, shade: "#34508f", s0: 0.35, s1: 0.6, rim: "#b8d4ff", r: 1 }, fx: ["rain"] },
  { id: "station", img: "station", color: "#77868f", price: 350, fr: "Station spatiale", en: "Space station",
    light: { from: "t", key: "#d0f4ff", k: 0.4, shade: "#4f7a96", s0: 0.1, s1: 0.4, rim: "#9ef0ff", r: 1 }, fx: ["holo"] },
  { id: "abime", img: "abime", color: "#473e40", price: 350, fr: "Royaume de l'Abîme", en: "Abyss kingdom",
    light: { from: "t", key: "#ff9a6a", k: 0.35, shade: "#4a3060", s0: 0.3, s1: 0.6, rim: "#ff9a66", r: 0.9 }, fx: ["ash", "embers"] },
  { id: "eclipse", img: "eclipse", color: "#724536", price: 350, fr: "Plaine de l'éclipse", en: "Eclipse plain",
    light: { from: "t", key: "#ff6a40", k: 0.55, shade: "#7a2418", s0: 0.25, s1: 0.55, rim: "#ff6a3a", r: 1 }, fx: ["embers", "ash"] },
  { id: "ciel-infini", img: "ciel-infini", color: "#323353", price: 350, fr: "Ciel infini", en: "Infinite sky",
    light: { from: "tl", key: "#c8b0ff", k: 0.4, shade: "#3a3480", s0: 0.3, s1: 0.55, rim: "#c9b0ff", r: 1 }, fx: ["stars"] },
  // décors du 26/12/2026, inspirés de quatre séries animées (aucun nom, aucun personnage)
  { id: "plateau-rocheux", img: "plateau-rocheux", color: "#9e948c", price: 350, fr: "Plateau des rochers", en: "Rock plateau",
    light: { from: "tl", key: "#ffe6b0", k: 0.5, shade: "#7f9ac0", s0: 0, s1: 0.4, rim: "#fff2d0", r: 0.9 }, fx: ["dust"] },
  { id: "domaine-maudit", img: "domaine-maudit", color: "#3c3744", price: 350, fr: "Ruelle maudite", en: "Cursed alley",
    light: { from: "t", key: "#c9a0ff", k: 0.35, shade: "#3a2a6a", s0: 0.3, s1: 0.6, rim: "#b88cff", r: 1 } },
  { id: "arene-celeste", img: "arene-celeste", color: "#c3ac90", price: 350, fr: "Arène céleste", en: "Sky arena",
    light: { from: "t", key: "#ffd89a", k: 0.55, shade: "#a08a9a", s0: 0, s1: 0.35, rim: "#ffe6b0", r: 1 } },
  { id: "cite-alchimie", img: "cite-alchimie", color: "#877262", price: 350, fr: "Place de l'alchimie", en: "Alchemy square",
    light: { from: "tr", key: "#ffc48a", k: 0.5, shade: "#5f7fb8", s0: 0.05, s1: 0.4, rim: "#9fd8ff", r: 1 }, fx: ["sparkles"] }
];
// à changer si un décor est redessiné sous le même nom (sinon les téléphones gardent l'ancien)
const DECOR_VERSION = "1";
/** Adresse d'un décor peint (mini : petite image pour les icônes de la boutique) */
export const decorUrl = (img, mini = false) => `./assets/decors/${img}${mini ? "-mini" : ""}.webp?d=${DECOR_VERSION}`;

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
  // 9 décembre (dossier « new skin v2 ») : tenues, armes, couvre-chefs, compagnons
  { id: "costume-demon", slot: "costume", fr: "Armure démoniaque", en: "Demonic armour", price: 0, wheel: true, rarity: "mythic", art: { outfit: "demon" } },
  { id: "costume-survet-eleve", slot: "costume", fr: "Veste de l'élève", en: "Student jacket", price: 0, wheel: true, rarity: "epic", art: { outfit: "survet-eleve" } },
  { id: "costume-chauve-souris", slot: "costume", fr: "Tenue de la Chauve-souris", en: "Bat suit", price: 0, wheel: true, rarity: "legendary", art: { outfit: "chauve-souris" } },
  { id: "costume-faucon-blanc", slot: "costume", fr: "Armure du Faucon blanc", en: "White Hawk armour", price: 0, wheel: true, rarity: "legendary", art: { outfit: "faucon-blanc" } },
  { id: "costume-voyageur", slot: "costume", fr: "Veste du Voyageur du futur", en: "Future traveller's jacket", price: 0, wheel: true, rarity: "epic", art: { outfit: "voyageur" } },
  { id: "costume-acier", slot: "costume", fr: "Tenue de l'Homme d'acier", en: "Man of Steel suit", price: 0, wheel: true, rarity: "legendary", art: { outfit: "acier" } },
  { id: "costume-disciple", slot: "costume", fr: "Tenue du Disciple", en: "Disciple's gi", price: 0, wheel: true, rarity: "epic", art: { outfit: "disciple" } },
  { id: "costume-vengeur", slot: "costume", fr: "Tenue du Vengeur", en: "Avenger's outfit", price: 0, wheel: true, rarity: "epic", art: { outfit: "vengeur" } },
  { id: "costume-prodige", slot: "costume", fr: "Tenue du Prodige", en: "Prodigy's outfit", price: 0, wheel: true, rarity: "epic", art: { outfit: "prodige" } },
  { id: "costume-berserker", slot: "costume", fr: "Armure du Berserker noir", en: "Black Berserker armour", price: 0, wheel: true, rarity: "mythic", art: { outfit: "berserker" } },
  { id: "costume-pirate", slot: "costume", fr: "Tenue du Pirate au chapeau de paille", en: "Straw hat pirate outfit", price: 0, wheel: true, rarity: "legendary", art: { outfit: "pirate" } },
  { id: "costume-alchimiste", slot: "costume", fr: "Manteau de l'Alchimiste", en: "Alchemist's coat", price: 0, wheel: true, rarity: "legendary", art: { outfit: "alchimiste" } },
  { id: "costume-faucheur", slot: "costume", fr: "Kimono du Faucheur", en: "Reaper's kimono", price: 0, wheel: true, rarity: "legendary", art: { outfit: "faucheur" } },
  { id: "costume-goule", slot: "costume", fr: "Tenue de la Goule", en: "Ghoul's suit", price: 0, wheel: true, rarity: "epic", art: { outfit: "goule" } },
  { id: "costume-eclair", slot: "costume", fr: "Tenue de l'Éclair", en: "Lightning suit", price: 0, wheel: true, rarity: "legendary", art: { outfit: "eclair" } },
  { id: "costume-invincible", slot: "costume", fr: "Tenue de l'Invincible", en: "Invincible suit", price: 0, wheel: true, rarity: "epic", art: { outfit: "invincible" } },
  { id: "costume-prince", slot: "costume", fr: "Armure du Prince guerrier", en: "Warrior prince armour", price: 0, wheel: true, rarity: "legendary", art: { outfit: "prince" } },
  { id: "costume-rouge-gorge", slot: "costume", fr: "Tenue du Rouge-gorge", en: "Red bird suit", price: 0, wheel: true, rarity: "epic", art: { outfit: "rouge-gorge" } },
  { id: "costume-chasseur-vert", slot: "costume", fr: "Veste du Petit chasseur", en: "Young hunter's jacket", price: 0, wheel: true, rarity: "epic", art: { outfit: "chasseur-vert" } },
  { id: "costume-bretteur", slot: "costume", fr: "Tenue du Bretteur", en: "Swordsman's outfit", price: 0, wheel: true, rarity: "legendary", art: { outfit: "bretteur" } },
  { id: "costume-noir", slot: "costume", fr: "Costume noir", en: "Black suit", price: 0, wheel: true, rarity: "epic", art: { outfit: "costume-noir" } },
  { id: "skin-epee-fourreau", slot: "weaponSkin", fr: "Épée au fourreau rouge", en: "Red-sheathed sword", price: 0, wheel: true, rarity: "epic", art: { weapon: "epee-fourreau" } },
  { id: "skin-rapiere", slot: "weaponSkin", fr: "Rapière d'argent", en: "Silver rapier", price: 0, wheel: true, rarity: "epic", art: { weapon: "rapiere" } },
  { id: "skin-lame-jade", slot: "weaponSkin", fr: "Lame de jade", en: "Jade blade", price: 0, wheel: true, rarity: "legendary", art: { weapon: "lame-jade" } },
  { id: "skin-lame-croissant", slot: "weaponSkin", fr: "Lame du Croissant", en: "Crescent cleaver", price: 0, wheel: true, rarity: "legendary", art: { weapon: "lame-croissant" } },
  { id: "skin-lame-de-fer", slot: "weaponSkin", fr: "Grande lame de fer", en: "Iron greatsword", price: 0, wheel: true, rarity: "legendary", art: { weapon: "lame-de-fer" } },
  { id: "comp-fee-bleue", slot: "companion", fr: "Petite fée bleue", en: "Little blue fairy", price: 0, wheel: true, rarity: "epic", art: { companion: "fee-bleue" } },
  { id: "comp-renard", slot: "companion", fr: "Renard à neuf queues", en: "Nine-tailed fox", price: 0, wheel: true, rarity: "mythic", art: { companion: "renard" } },
  { id: "comp-drone", slot: "companion", fr: "Drone sentinelle", en: "Sentinel drone", price: 0, wheel: true, rarity: "epic", art: { companion: "drone" } },
  { id: "comp-aigle", slot: "companion", fr: "Aigle encapuchonné", en: "Hooded eagle", price: 0, wheel: true, rarity: "epic", art: { companion: "aigle" } },
  { id: "comp-jarre", slot: "companion", fr: "Guerrier jarre", en: "Jar warrior", price: 0, wheel: true, rarity: "legendary", art: { companion: "jarre" } },
  { id: "comp-griffon", slot: "companion", fr: "Petit griffon", en: "Little griffin", price: 0, wheel: true, rarity: "legendary", art: { companion: "griffon" } },
  { id: "comp-renne", slot: "companion", fr: "Petit renne docteur", en: "Little doctor reindeer", price: 0, wheel: true, rarity: "epic", art: { companion: "renne" } },
  { id: "comp-esprit-feuille", slot: "companion", fr: "Esprit des feuilles", en: "Leaf spirit", price: 0, wheel: true, rarity: "epic", art: { companion: "esprit-feuille" } },
  { id: "comp-chat-bouffon", slot: "companion", fr: "Chat bouffon", en: "Jester cat", price: 0, wheel: true, rarity: "epic", art: { companion: "chat-bouffon" } },
  { id: "comp-dragon", slot: "companion", fr: "Petit dragon", en: "Little dragon", price: 0, wheel: true, rarity: "legendary", art: { companion: "dragon" } },
  { id: "comp-fee-lumiere", slot: "companion", fr: "Fée de lumière", en: "Light fairy", price: 0, wheel: true, rarity: "legendary", art: { companion: "fee-lumiere" } },
  { id: "comp-loup-feu", slot: "companion", fr: "Loup de feu", en: "Fire wolf", price: 0, wheel: true, rarity: "legendary", art: { companion: "loup-feu" } },
  { id: "comp-chat-volant", slot: "companion", fr: "Chat volant", en: "Flying cat", price: 0, wheel: true, rarity: "epic", art: { companion: "chat-volant" } },
  { id: "comp-esprit-violet", slot: "companion", fr: "Esprit guerrier violet", en: "Violet warrior spirit", price: 0, wheel: true, rarity: "mythic", art: { companion: "esprit-violet" } },
  { id: "comp-chevalier-spectre", slot: "companion", fr: "Chevalier spectral", en: "Spectral knight", price: 0, wheel: true, rarity: "mythic", art: { companion: "chevalier-spectre" } },
  { id: "costume-loup-blanc", slot: "costume", fr: "Armure du Loup blanc", en: "White Wolf armour", price: 0, wheel: true, rarity: "mythic", art: { outfit: "loup-blanc" } },
  // auras (12/12/2026) : à acheter au Comptoir, chacune avec sa façon de bouger, rendue dans Blender (png/aura)
  // art.aura : assets/avatar3/aura-<nom>.webp ; color : sa teinte (liseré sur le héros, lueur au sol, étincelles) ;
  // double : image en deux moitiés [derrière | devant] (simulation, png/aura/sim) ; blend : "screen" pour celles
  // qui brillent ; devant : force de ce qui passe devant le héros ; sol : "lumiere" ou "ombre" à ses pieds ;
  // sparks: false : pas d'étincelles ; rim: false : pas de liseré
  { id: "aura-flamme", slot: "aura", fr: "Aura de flamme dorée", en: "Golden flame aura", price: 600, rarity: "legendary", art: { aura: "flamme" }, color: "#ffc23a", double: true, devant: 0.8, sol: "lumiere" },
  { id: "aura-fumee", slot: "aura", fr: "Aura de fumée noire", en: "Black smoke aura", price: 800, rarity: "mythic", art: { aura: "fumee" }, color: "#b04dff", double: true, devant: 0.75, sol: "ombre" },
  { id: "aura-energie", slot: "aura", fr: "Aura d'énergie néon", en: "Neon energy aura", price: 600, rarity: "legendary", art: { aura: "energie" }, color: "#ff4fd8", double: true, devant: 0.8, sol: "lumiere" },
  { id: "aura-foudre", slot: "aura", fr: "Aura de foudre", en: "Lightning aura", price: 800, rarity: "mythic", art: { aura: "foudre" }, color: "#5fc8ff", double: true, devant: 0.85, sol: "lumiere" },
  { id: "aura-givre", slot: "aura", fr: "Aura de givre", en: "Frost aura", price: 450, rarity: "epic", art: { aura: "givre" }, color: "#cfeeff", devant: 0.55 },
  { id: "aura-vapeur", slot: "aura", fr: "Aura de vapeur noire", en: "Black vapour aura", price: 700, rarity: "legendary", art: { aura: "vapeur" }, color: "#4a4652", sparks: false, devant: 0.35 },
  { id: "aura-vent", slot: "aura", fr: "Aura du vent", en: "Wind aura", price: 450, rarity: "epic", art: { aura: "vent" }, color: "#5fe8a0", devant: 0.8 },
  // skins ajoutés avec l'outil de réglage (js/skin-cats.js) : gagnés au coffre
  ...(SKIN_CATS.extra || []).map(({ weight, ...item }) => ({ price: 0, wheel: true, rarity: "epic", ...item }))
];
// 26 décembre : auras et décors payants ne s'achètent plus, ils se gagnent dans les caisses (js/gift-wheel.js) ;
// ceux déjà achetés restent (achat noté comme un skin gagné : look:<id>)
for (const c of COSMETICS) if (c.slot === "aura") c.wheel = true;
for (const b of COSMETIC_BACKGROUNDS) if (b.price) b.wheel = true;
// nom et rareté changés avec l'outil de réglage (js/skin-cats.js « edit »)
for (const [id, edit] of Object.entries(SKIN_CATS.edit || {})) {
  const item = COSMETICS.find(c => c.id === id);
  if (item) for (const key of ["fr", "en", "rarity"]) if (edit[key]) item[key] = edit[key];
}

/** Dessin de chaque équipement (en attendant un dessin par objet, plusieurs partagent le même) */
export const GEAR_ART = {
  survet: { outfit: "casual" },
  cuir: { outfit: "armor" }, mailles: { outfit: "mail" }, cape: { outfit: "ornate" }, armureCeleste: { outfit: "seraph" },
  robe: { outfit: "robe" }, habit: { outfit: "habit" }, tenueArchimage: { outfit: "archimage" }, combiMecha: { outfit: "mecha" },
  baton: { weapon: "staff" }, batonAstral: { weapon: "baton-astral" }, batonSauvage: { weapon: "baton-sauvage" }, batonComete: { weapon: "baton-comete" }, batonChene: { weapon: "baton-chene" },
  epee: { weapon: "sword" },
  dague: { weapon: "dagger" }, lames: { weapon: "lames-jumelles" }, lameOmbre: { weapon: "lame-ombre" },
  bouclier: { weapon: "shield" }, egide: { weapon: "egide" },
  faux: { weapon: "scythe" }, fauxAmes: { weapon: "faux-ames" },
  grimoire: { weapon: "grimoire" },
  sceptre: { weapon: "scepter" }, masse: { weapon: "masse-sacree" }, relique: { weapon: "relique-sainte" },
  cle: { weapon: "wrench" }, tourelle: { weapon: "tourelle" }, canon: { weapon: "canon-meca" }, kettlebell: { weapon: "kettlebell" },
  // objets ajoutés en novembre 2026 (dessins existants)
  debardeur: { outfit: "casual" }, kimono: { outfit: "kimono" }, togeEtoiles: { outfit: "robe" },
  plates: { outfit: "plates" }, armureAzur: { outfit: "azur" }, manteauRodeur: { outfit: "rodeur" }, armureTitan: { outfit: "titan" }, armureLegende: { outfit: "legende" },
  rempart: { weapon: "shield" }, crocsNuit: { weapon: "crocs-nuit" }, murmure: { weapon: "dagger" },
  batonNova: { weapon: "baton-nova" }, batonMonde: { weapon: "baton-monde" }, fauxEclipse: { weapon: "scythe" },
  marteauAube: { weapon: "marteau-aube" }, sceptreSoleil: { weapon: "scepter" }, codexInfini: { weapon: "grimoire" },
  railgun: { weapon: "wrench" }, cleMaitresse: { weapon: "wrench" }, lameTitans: { weapon: "lame-titans" },
  // armes dessinées avec Gemini (saison 2)
  hache: { weapon: "hache" }, fendeuse: { weapon: "fendeuse" }, briseMonts: { weapon: "brise-monts" },
  barre: { weapon: "barre" }, arc: { weapon: "arc" }, arcFaucon: { weapon: "arc-faucon" },
  // armes entre les rangs (26 décembre 2026), dessinées seules avec Gemini
  epeeVeteran: { weapon: "epee-veteran" }, daguePisteur: { weapon: "dague-pisteur" }, grimoireRunes: { weapon: "grimoire-runes" },
  sceptrePelerin: { weapon: "sceptre-pelerin" }, lanceRivets: { weapon: "lance-rivets" },
  pavois: { weapon: "pavois" }, hacheCarnage: { weapon: "hache-carnage" }, kriss: { weapon: "kriss" }, arcSylvestre: { weapon: "arc-sylvestre" },
  batonCristal: { weapon: "baton-cristal" }, fauxOs: { weapon: "faux-os" }, etoileMatin: { weapon: "etoile-matin" },
  batonSaisons: { weapon: "baton-saisons" }, foreuse: { weapon: "foreuse" }
};

/** Quand rien d'autre n'est mis : un slip (le personnage n'est jamais tout nu) */
export const DEFAULT_OUTFIT = "underwear";

/** Regards à gagner au Coffre des cadeaux : pas dans la liste libre de l'Apparence.
    Gagné : noté dans les achats sous eyes:<id> (js/gift-wheel.js, spinOnce) */
export const PRIZE_EYES = [
  { id: "e19", rarity: "legendary", fr: "Regard céleste", en: "Celestial gaze" },
  { id: "e20", rarity: "epic", fr: "Regard du fléau", en: "Scourge glare" },
  { id: "e21", rarity: "legendary", fr: "Regard tournoyant", en: "Spinning gaze" },
  { id: "e22", rarity: "epic", fr: "Regard de l'ermite", en: "Hermit gaze" },
  { id: "e23", rarity: "epic", fr: "Regard limpide", en: "Clear gaze" }
];
export const prizeEye = id => PRIZE_EYES.find(e => e.id === id) || null;
export const eyesTag = id => `eyes:${id}`;

export const cosmeticById = id => (id ? COSMETICS.find(item => item.id === id) || null : null);
export const cosmeticsFor = slot => COSMETICS.filter(item => item.slot === slot);
/** Auras : nom du dessin → réglages (couleur, mélange) */
export const AURAS = Object.fromEntries(COSMETICS.filter(c => c.slot === "aura").map(c => [c.art.aura, { color: c.color, blend: c.blend || "normal", devant: c.devant, sparks: c.sparks !== false, double: !!c.double, sol: c.sol || null, rim: c.rim !== false }]));
export const lookTag = id => `look:${id}`;
/** Skin qui se porte aussi en seconde main (bouclier) */
export const canOffhand = item => !!item?.offhand;
