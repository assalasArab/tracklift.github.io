/* ═══════════════════════════════════════════════════════════
   Avatar « corps entier » (préprod).
   Un seul corps, une seule forme de tête ; on choisit les yeux, la bouche,
   la coupe, et les couleurs de peau, de cheveux et d'yeux.
   Pièces : assets/avatar3/ (pages « maj skin », _bench/avatar3-build.py).
   Cheveux et sourcils : une image par couleur (teinte, saturation et
   luminosité changées), reflets à part en blanc neutre.

   Ordre de dessin : fond → arme portée dans le dos → corps → tenue (un slip si rien) →
   arme portée devant (grimoire à la ceinture) → bouche → yeux → cheveux.
   Une « skin » se pose sur l'emplacement de son équipement : elle remplace
   le dessin, les bonus restent ceux de l'équipement.
   ═══════════════════════════════════════════════════════════ */
import { ART3 } from "./avatar3-art.js?v=20261227a";
import { SKINS, HAIR_COLORS, EYE_COLORS } from "./avatar-parts.js?v=20261227a";
import { COSMETIC_BACKGROUNDS, AURAS, cosmeticById, GEAR_ART, DEFAULT_OUTFIT, decorUrl, PRIZE_EYES } from "./cosmetics.js?v=20261227a";

// à changer chaque fois qu'un dessin existant est remplacé sous le même nom (sinon les téléphones gardent l'ancien)
const VERSION = "13";
const a3 = file => `./assets/avatar3/${file}.png?a=${VERSION}`;
const pick = (list, id, fallback) => (list.find(item => item.id === id) || list.find(item => item.id === fallback) || list[0]);
let serial = 0;

// regards à gagner au Coffre des cadeaux (js/cosmetics.js PRIZE_EYES) : pas dans la liste libre
const HELD_EYES = new Set(PRIZE_EYES.map(e => e.id));
const ALL_EYES = Object.keys(ART3.eyes || {});

export const FACE_OPTIONS = {
  eyes: Object.keys(ART3.eyes || {}).filter(k => !HELD_EYES.has(k)),
  mouth: Object.keys(ART3.mouth || {}),
  hair: Object.keys(ART3.hair || {}),
  // cicatrices du visage (facultatives : sans cicatrice par défaut)
  scar: Object.keys(ART3.scar || {})
};

/** Par défaut : les yeux, la bouche et la coupe du premier dessin */
export const DEFAULT_LOOK = { skin: "s2", hairColor: "roux", eyeColor: "bleu", bg: "menthe", eyes: "e4", mouth: "m5", hair: "h5" };

export function normalizeLook(look) {
  const l = { ...DEFAULT_LOOK, ...(look || {}) };
  // cicatrice : « scar » dans son propre look ; dans le profil public elle voyage dans « face » (clé déjà permise par les règles)
  const scar = l.scar !== undefined ? l.scar : l.face;
  // yeux : un regard gagné au coffre reste valable (il n'est pas dans la liste libre)
  const option = key => ((key === "eyes" ? ALL_EYES : FACE_OPTIONS[key]).includes(l[key]) ? l[key] : FACE_OPTIONS[key].includes(DEFAULT_LOOK[key]) ? DEFAULT_LOOK[key] : FACE_OPTIONS[key][0]);
  return {
    skin: pick(SKINS, l.skin, DEFAULT_LOOK.skin).id,
    hairColor: pick(HAIR_COLORS, l.hairColor, DEFAULT_LOOK.hairColor).id,
    eyeColor: pick(EYE_COLORS, l.eyeColor, DEFAULT_LOOK.eyeColor).id,
    bg: pick(COSMETIC_BACKGROUNDS, l.bg, DEFAULT_LOOK.bg).id,
    eyes: option("eyes"), mouth: option("mouth"), hair: option("hair"),
    scar: ART3.scar?.[scar] ? scar : null,
    costume: l.costume || null,
    weaponSkin: l.weaponSkin || null,
    offhandSkin: l.offhandSkin || null,
    companion: l.companion || null,
    aura: l.aura || null,
    hat: l.hat || null,
    // couvre-chef publié dans le profil (vu par les potes, rangé dans « accessory »)
    hatArt: ART3.hat?.[l.hatArt || l.accessory] ? (l.hatArt || l.accessory) : null,
    // arme vue par les potes (héros partagé)
    weaponArt: ART3.weapon?.[l.weaponArt] ? l.weaponArt : null,
    offhandArt: ART3.weapon?.[l.offhandArt] ? l.offhandArt : null,
    // compagnon vu par les potes (héros partagé)
    companionArt: ART3.companion?.[l.companionArt] ? l.companionArt : null,
    // aura vue par les potes (héros partagé)
    auraArt: AURAS[l.auraArt] ? l.auraArt : null,
    // tenue visible publiée dans le profil (avatar vu par les potes)
    outfitArt: ART3.outfit?.[l.outfitArt || l.outfit] ? (l.outfitArt || l.outfit) : null
  };
}

const center = box => [box[0] + box[2] / 2, box[1] + box[3] / 2];
const at = ([x, y, w, h]) => `x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"`;
const img = (file, box) => `<image href="${a3(file)}" ${at(box)}/>`;

/** Teinte d'une cicatrice : la peau tirée vers un rose brun (plus claire sur les peaux foncées, plus rose sur les claires) */
function scarTone(skin) {
  const c = [1, 3, 5].map(i => parseInt(skin.slice(i, i + 2), 16));
  const t = [176, 92, 96];
  return `#${c.map((v, i) => Math.round(v * 0.55 + t[i] * 0.45).toString(16).padStart(2, "0")).join("")}`;
}

/** Couleur à plat dans un masque (peau, iris) */
function tinted(id, file, box, color) {
  return {
    defs: `<mask id="${id}" maskUnits="userSpaceOnUse" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}">${img(file, box)}</mask>`,
    body: `<rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="${color}" mask="url(#${id})"/>`
  };
}

/** Dessin de la tenue et de l'arme : la skin d'abord, puis l'équipement porté, puis la tenue de base */
function wornPieces(l, gear = {}) {
  const outfit = cosmeticById(l.costume)?.art?.outfit || GEAR_ART[gear.outfit]?.outfit || l.outfitArt || DEFAULT_OUTFIT;
  const weapon = cosmeticById(l.weaponSkin)?.art?.weapon || GEAR_ART[gear.weapon]?.weapon || l.weaponArt || null;
  const hat = cosmeticById(l.hat)?.art?.hat || l.hatArt || null;
  const offhand = cosmeticById(l.offhandSkin)?.art?.weapon || GEAR_ART[gear.offhand]?.weapon || l.offhandArt || null;
  const companion = cosmeticById(l.companion)?.art?.companion || l.companionArt || null;
  const aura = cosmeticById(l.aura)?.art?.aura || l.auraArt || null;
  return { outfit, weapon, offhand: offhand && offhand !== weapon ? offhand : null, hat: ART3.hat?.[hat] ? hat : null, companion: ART3.companion?.[companion] ? companion : null, aura: AURAS[aura] ? aura : null };
}
/** Couvre-chef visible (pour le profil public) */
export const visibleHat = look => wornPieces(normalizeLook(look)).hat;
/** Arme visible (dessin), pour le héros partagé avec les potes */
export const visibleWeapon = (look, gear) => wornPieces(normalizeLook(look), gear).weapon;
/** Compagnon visible, pour le héros partagé avec les potes */
export const visibleCompanion = look => wornPieces(normalizeLook(look)).companion;
/** Aura visible, pour le héros partagé avec les potes */
export const visibleAura = look => wornPieces(normalizeLook(look)).aura;
/** Seconde main visible (bouclier), pour le héros partagé avec les potes */
export const visibleOffhand = (look, gear) => wornPieces(normalizeLook(look), gear).offhand;

/** Vignette d'une aura (une image de l'aura autour d'une silhouette, pour les icônes) */
export const auraThumbUrl = name => `./assets/avatar3/aura-${name}-mini.webp?a=${VERSION}`;
/** Dessin d'un accessoire (il ne se porte pas sur le héros : seulement dans le sac et la boutique), sinon null */
const ACC_DRAWN = new Set(["bracelet", "plume", "anneau", "pendentif", "talisman", "couronne", "ceinture", "chrono", "amulette", "chevaliere", "monocle", "plumePhenix", "couronneEternelle"]);
export const accThumbUrl = id => (ACC_DRAWN.has(id) ? `./assets/avatar3/thumb-acc-${id}.webp?a=${VERSION}` : null);
/** Adresse du dessin d'une pièce */
export const pieceUrl = (cat, name) => (ART3[cat]?.[name] ? a3(`${cat}-${name}`) : null);
/** Miniature d'une pièce pour les icônes (thumb : dessin à part, ex. arme du dos aux deux morceaux rapprochés, dague sans sa sangle) */
export const thumbUrl = (cat, name) => (ART3[cat]?.[name]?.thumb ? a3(`thumb-${cat}-${name}`) : pieceUrl(cat, name));

/** Nom du dessin de tenue visible (pour le profil public) */
export const visibleOutfit = (look, gear) => wornPieces(normalizeLook(look), gear).outfit;

/** Couvre-chef et coupe ensemble. Réglage propre à chaque coupe (outil _bench/calibre) :
    ART3.hat[chapeau].fit[coupe] = { box (place du chapeau), hairBox (place de la coupe dessous),
    hair : "show" | "hide" | "brim" (cachée au-dessus du bord) | "mask" (cachée là où c'est peint), back (derrière les cheveux) } */
/* coupes longues : sous cette ligne (vers la bouche), les mèches passent derrière la tenue
   (cachées là où elle est peinte), sinon elles recouvrent les épaulières des armures */
const HAIR_BEHIND = { h19: 390, h20: 390 };

function headwear(l, worn) {
  const Ht = (worn.hat && ART3.hat?.[worn.hat]) || null;
  const Hh = ART3.hair?.[l.hair] || null;
  const fit = (Ht && Ht.fit?.[l.hair]) || {};
  let mode = fit.hair || (Ht?.hideHair ? "hide" : Ht?.hairMask ? "brim" : "show");
  if (mode === "brim" && !Ht?.hairMask) mode = "show";
  return { Ht, Hh, fit, hatBox: Ht ? fit.box || Ht.box : null, hairBox: Hh ? fit.hairBox || Hh.box : null, mode: Hh ? mode : "hide", back: fit.back ?? !!Ht?.back };
}

/* Lumière du décor (COSMETIC_BACKGROUNDS[].light) posée sur le héros et sur son compagnon :
   une ombre teintée côté opposé à la lumière (multiply), un voile clair côté éclairé (screen)
   et un liseré de lumière sur les bords tournés vers elle. Chaque calque ne touche que la silhouette
   (masque = le dessin lui-même). Une ombre douce au sol pose les deux sur le décor. */
const LIGHT_FROM = { tl: [-0.7, -0.7], t: [0, -1], tr: [0.7, -0.7], l: [-1, -0.2], r: [1, -0.2] };
// pieds du héros (bas du corps, milieu des deux pieds)
const FEET = [492, 995];

function lightDefs(id, L) {
  const [lx, ly] = LIGHT_FROM[L.from] || LIGHT_FROM.t;
  const d = 10;
  // liseré : les pixels du dessin dont le voisin côté lumière est vide
  return `<filter id="${id}-rim" x="-300" y="-300" width="1624" height="1624" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">`
    + `<feOffset in="SourceAlpha" dx="${(-lx * d).toFixed(1)}" dy="${(-ly * d).toFixed(1)}" result="o"/>`
    + `<feComposite in="SourceAlpha" in2="o" operator="out" result="b"/>`
    + `<feGaussianBlur in="b" stdDeviation="1.6" result="bb"/>`
    + `<feComposite in="bb" in2="SourceAlpha" operator="in" result="bi"/>`
    + `<feFlood flood-color="${L.rim}" flood-opacity="${L.r}"/><feComposite in2="bi" operator="in"/></filter>`
    + `<radialGradient id="${id}-gs"><stop offset="0" stop-color="${L.shade}" stop-opacity="0.6"/><stop offset="0.6" stop-color="${L.shade}" stop-opacity="0.25"/><stop offset="1" stop-color="${L.shade}" stop-opacity="0"/></radialGradient>`;
}

/** Calques de lumière d'une silhouette (ref : id du dessin à éclairer, box : sa place, pour le sens du dégradé ;
    area : zone couverte, par défaut la même — le héros a des armes qui dépassent de sa place) */
function lightLayers(id, key, ref, box, L, area = box) {
  const [lx, ly] = LIGHT_FROM[L.from] || LIGHT_FROM.t;
  const [x, y, w, h] = box;
  const cx = x + w / 2, cy = y + h / 2;
  const ends = `x1="${(cx + lx * w / 2).toFixed(1)}" y1="${(cy + ly * h / 2).toFixed(1)}" x2="${(cx - lx * w / 2).toFixed(1)}" y2="${(cy - ly * h / 2).toFixed(1)}"`;
  const g = `${id}-${key}`;
  // l'ombre ne commence qu'après le milieu ; la lumière s'éteint aux deux tiers
  const defs = `<linearGradient id="${g}-s" gradientUnits="userSpaceOnUse" ${ends}><stop offset="0" stop-color="${L.shade}" stop-opacity="${L.s0}"/><stop offset="0.45" stop-color="${L.shade}" stop-opacity="${L.s0}"/><stop offset="1" stop-color="${L.shade}" stop-opacity="${L.s1}"/></linearGradient>`
    + `<linearGradient id="${g}-k" gradientUnits="userSpaceOnUse" ${ends}><stop offset="0" stop-color="${L.key}" stop-opacity="${L.k}"/><stop offset="0.7" stop-color="${L.key}" stop-opacity="0"/></linearGradient>`
    + `<mask id="${g}-m" maskUnits="userSpaceOnUse" x="-300" y="-300" width="1624" height="1624" style="mask-type:alpha"><use href="#${ref}"/></mask>`;
  const r = `x="${area[0]}" y="${area[1]}" width="${area[2]}" height="${area[3]}"`;
  const body = `<rect ${r} fill="url(#${g}-s)" mask="url(#${g}-m)" style="mix-blend-mode:multiply"/>`
    + `<rect ${r} fill="url(#${g}-k)" mask="url(#${g}-m)" style="mix-blend-mode:soft-light"/>`
    + `<use href="#${ref}" filter="url(#${id}-rim)" style="mix-blend-mode:screen"/>`;
  return { defs, body };
}

/* Ce qui passe devant le héros dans un décor peint (COSMETIC_BACKGROUNDS[].fx) : des particules qui bougent
   (styles.css .av3-fx-p), trois grosses floues tout près pour la profondeur, des touffes d'herbe floues
   au premier plan (grass) et une vignette qui assombrit les bords. Tirage fixe par décor (même dessin à chaque fois).
   size : taille dans le repère 1024 ; dur : secondes pour une traversée ; dx : dérive de côté ; spin : tours (degrés) */
const FX = {
  petals: { n: 16, move: "fall", shape: "petal", colors: ["#ffc3d6", "#ffd9e6", "#f7a8c4"], size: [13, 20], dur: [9, 15], dx: 160, spin: 540 },
  snow: { n: 26, move: "fall", shape: "dot", colors: ["#ffffff"], size: [5, 11], dur: [8, 14], dx: 70, o: 0.9 },
  leaves: { n: 9, move: "fall", shape: "leaf", colors: ["#8fae5a", "#c9a24a", "#6f8f45"], size: [13, 19], dur: [10, 16], dx: 170, spin: 420 },
  fireflies: { n: 14, move: "float", shape: "glow", colors: ["#f4ffb0", "#e3ff7a"], size: [7, 11], dur: [3, 6], dx: 50 },
  embers: { n: 18, move: "up", shape: "glow", colors: ["#ffb347", "#ff7a2f", "#ffd27a"], size: [5, 9], dur: [6, 11], dx: 90 },
  ash: { n: 14, move: "up", shape: "dot", colors: ["#c9b8d8", "#8f7aa3"], size: [3, 6], dur: [9, 15], dx: 100, o: 0.6 },
  rain: { n: 30, move: "fall", shape: "streak", colors: ["#bcd6ff"], size: [50, 80], dur: [0.7, 1.1], dx: -70, o: 0.45 },
  dust: { n: 16, move: "float", shape: "glow", colors: ["#fff2c8"], size: [4, 8], dur: [5, 9], dx: 60, o: 0.7 },
  feathers: { n: 8, move: "fall", shape: "feather", colors: ["#ffffff", "#fff6dc"], size: [16, 24], dur: [12, 18], dx: 170, spin: 300 },
  sparkles: { n: 12, move: "float", shape: "star", colors: ["#ffffff", "#fff3b0"], size: [8, 14], dur: [2, 4], dx: 12 },
  holo: { n: 14, move: "up", shape: "square", colors: ["#9ef0ff", "#c8fbff"], size: [5, 9], dur: [7, 12], dx: 30, o: 0.75 },
  stars: { n: 18, move: "float", shape: "star", colors: ["#ffffff", "#d9c8ff", "#a8d8ff"], size: [6, 13], dur: [2, 5], dx: 10 },
  spray: { n: 12, move: "float", shape: "glow", colors: ["#ffffff"], size: [5, 9], dur: [3, 6], dx: 70, o: 0.6 }
};
// tirage pseudo-aléatoire fixe (même graine = mêmes particules)
function seeded(text) {
  let a = 2166136261;
  for (const ch of text) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const n1 = v => Math.round(v * 10) / 10;
// particules et herbe dessinées en attendant les vraies (dessinées dans Gemini) : coupées pour l'instant, la vignette reste
const DRAWN_FX = false;

/** Particules d'un genre dans une zone [x, y, w, h] ; big : grosses floues tout près ; grads : couleurs des lueurs (rempli au passage) */
function particles(id, spec, [x, y, w, h], rnd, grads, { count = spec.n, big = false } = {}) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const s = (spec.size[0] + rnd() * (spec.size[1] - spec.size[0])) * (big ? 3.2 : 1);
    const c = spec.colors[Math.floor(rnd() * spec.colors.length)];
    const px = big ? (rnd() < 0.5 ? x + rnd() * w * 0.18 : x + w * (0.82 + rnd() * 0.18)) : x + rnd() * w;
    const py = y + rnd() * h;
    const dur = (spec.dur[0] + rnd() * (spec.dur[1] - spec.dur[0])) * (big ? 1.6 : 1);
    const o = (spec.o ?? 1) * (big ? 0.55 : 1);
    let shape;
    if (spec.shape === "petal") shape = `<ellipse rx="${n1(s)}" ry="${n1(s * 0.55)}" fill="${c}"`;
    else if (spec.shape === "dot") shape = `<circle r="${n1(s)}" fill="${c}"`;
    else if (spec.shape === "leaf") shape = `<path d="M0 ${n1(-s)}Q${n1(s * 0.8)} 0 0 ${n1(s)}Q${n1(-s * 0.8)} 0 0 ${n1(-s)}Z" fill="${c}"`;
    // plume : une feuille longue et courbée
    else if (spec.shape === "feather") shape = `<path d="M0 ${n1(-s)}Q${n1(s * 0.55)} ${n1(-s * 0.3)} ${n1(s * 0.12)} ${n1(s)}Q${n1(-s * 0.2)} ${n1(s * 0.1)} 0 ${n1(-s)}Z" fill="${c}"`;
    else if (spec.shape === "square") shape = `<rect x="${n1(-s / 2)}" y="${n1(-s / 2)}" width="${n1(s)}" height="${n1(s)}" fill="${c}"`;
    else if (spec.shape === "streak") shape = `<line x1="0" y1="0" x2="${n1(spec.dx * 0.12)}" y2="${n1(s)}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"`;
    else if (spec.shape === "star") {
      const k = s * 0.22;
      shape = `<path d="M0 ${n1(-s)}L${n1(k)} ${n1(-k)}L${n1(s)} 0L${n1(k)} ${n1(k)}L0 ${n1(s)}L${n1(-k)} ${n1(k)}L${n1(-s)} 0L${n1(-k)} ${n1(-k)}Z" fill="${c}"`;
    } else {
      // lueur douce : disque en dégradé de la couleur vers rien
      if (!grads.has(c)) grads.set(c, `${id}-fxg${grads.size}`);
      shape = `<circle r="${n1(s * 2.2)}" fill="url(#${grads.get(c)})"`;
    }
    let style;
    if (spec.move === "float") {
      style = `--dx:${n1((rnd() * 2 - 1) * spec.dx)}px;--dy:${n1((rnd() * 2 - 1) * spec.dx)}px`;
    } else {
      // une traversée complète de la zone, quel que soit le point de départ
      style = `--a:${n1(y - py - 30)}px;--b:${n1(y + h - py + 30)}px;--dx:${n1((rnd() * 2 - 1) * Math.abs(spec.dx) + (spec.shape === "streak" ? spec.dx : 0))}px`;
      if (spec.spin) style += `;--r:${Math.round((rnd() < 0.5 ? -1 : 1) * spec.spin * (0.5 + rnd()))}deg`;
    }
    style += `;--o:${o};animation-duration:${n1(dur)}s;animation-delay:${n1(-rnd() * dur)}s`;
    const cls = `av3-fx-p${spec.move === "up" ? " is-up" : spec.move === "float" ? " is-float" : ""}`;
    out += `<g transform="translate(${n1(px)} ${n1(py)})"${big ? ` filter="url(#${id}-fxb)"` : ""}>${shape} opacity="${o}" class="${cls}" style="${style}"/></g>`;
  }
  return out;
}
const glowDefs = grads => [...grads].map(([c, gid]) => `<radialGradient id="${gid}"><stop offset="0" stop-color="${c}"/><stop offset="0.35" stop-color="${c}" stop-opacity="0.6"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join("");

/** Touffes d'herbe floues au premier plan, dans les deux coins du bas */
function grassTufts([x, y, w, h], color, rnd) {
  let d = "";
  const by = y + h + 6;
  for (const side of [0, 1]) {
    for (let i = 0; i < 16; i++) {
      const bx = side ? x + w * (0.84 + rnd() * 0.18) : x - w * 0.02 + rnd() * w * 0.18;
      const hg = 45 + rnd() * 85, lean = (rnd() * 2 - 1) * 30 + (side ? -8 : 8), wd = 7 + rnd() * 6;
      d += `M${n1(bx - wd / 2)} ${n1(by)}Q${n1(bx + lean * 0.4)} ${n1(by - hg * 0.6)} ${n1(bx + lean)} ${n1(by - hg)}Q${n1(bx + lean * 0.3 + wd * 0.2)} ${n1(by - hg * 0.5)} ${n1(bx + wd / 2)} ${n1(by)}Z`;
    }
  }
  return `<path d="${d}" fill="${color}"/>`;
}

/** Tout ce qui passe devant le héros pour ce décor (bg : l'entrée de COSMETIC_BACKGROUNDS, box : le cadre ;
    clip : découpé dans le cadre arrondi du décor, sinon c'est le conteneur qui coupe) */
function fxLayers(id, bg, box, clip = true) {
  const rnd = seeded(bg.id);
  const grads = new Map();
  let body = "";
  if (DRAWN_FX && bg.grass) body += `<g filter="url(#${id}-fxb2)" opacity="0.92">${grassTufts(box, bg.grass, rnd)}</g>`;
  for (const kind of DRAWN_FX ? bg.fx || [] : []) {
    const spec = FX[kind];
    if (!spec) continue;
    body += particles(id, spec, box, rnd, grads);
  }
  // grosses particules floues tout près (pas pour la pluie ni les étoiles fixes)
  const near = (DRAWN_FX ? bg.fx || [] : []).map(k => FX[k]).find(sp => sp && sp.move !== "float" && sp.shape !== "streak");
  if (near) body += particles(id, near, box, rnd, grads, { count: 3, big: true });
  // vignette : les bords plus sombres, plus fort dans les décors sombres
  const vig = 0.22 + 0.4 * (bg.light?.s0 || 0);
  const [x, y, w, h] = box;
  const defs = glowDefs(grads)
    + `<filter id="${id}-fxb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>`
    + `<filter id="${id}-fxb2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2"/></filter>`
    + `<radialGradient id="${id}-vg" cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${n1(vig * 10) / 10}"/></radialGradient>`;
  body += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}-vg)"/>`;
  return { defs, body: `<g${clip ? ` clip-path="url(#${id}-bgc)"` : ""} pointer-events="none">${body}</g>` };
}

/** Les mêmes effets en calque à part, pour une scène dont le décor est en CSS (fenêtre du héros, boutique) :
    un SVG qui couvre toute la scène, posé par-dessus le héros (styles.css .av3-scene-fx). Vide sans décor peint. */
export function sceneFxSvg(bgId) {
  const decor = COSMETIC_BACKGROUNDS.find(b => b.id === bgId && b.img);
  if (!decor?.fx) return "";
  const id = `av3fx-${++serial}`;
  const fx = fxLayers(id, decor, [0, 0, 600, 900], false);
  return `<svg class="av3-scene-fx" viewBox="0 0 600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><defs>${fx.defs}</defs>${fx.body}</svg>`;
}

/* Aura (emplacement « aura », achetée au Comptoir ; les potes la voient aussi) : chacune bouge à sa façon.
   Les nouvelles (double) sortent d'une vraie simulation de feu ou de fumée dans Blender autour d'un corps 3D
   à la forme du héros (png/aura/sim : prep_corps.py, sim.py, montage.py) : une image animée qui boucle, en deux
   moitiés, à gauche ce qui est derrière le héros, à droite ce qui passe devant lui (déjà effacé sur sa tête) ;
   la même image pour les deux, donc toujours synchronisées. Les anciennes (png/aura : aura-blender.py) : une
   seule image derrière lui, recopiée devant sur ses bords et ses jambes. Image fixe si l'appareil demande moins
   d'animations. Autour : un liseré de sa couleur sur son contour (lumière venue de derrière), une lueur ou une
   ombre au sol à ses pieds, des étincelles qui montent. */
const AURA_BOX = [150, -230, 724, 1240];
const calme = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
function auraLayers(id, name) {
  const { color, blend, devant, sparks: withSparks, double, sol, rim } = AURAS[name];
  const grads = new Map();
  const sparks = !withSparks ? "" : particles(id + "-au", { n: 10, move: "up", shape: "glow", colors: [color, "#ffffff"], size: [4, 7], dur: [2.5, 5], dx: 40 }, [FEET[0] - 190, 150, 380, 850], seeded(color), grads);
  const file = `./assets/avatar3/aura-${name}${calme() ? "-fixe" : ""}.webp?a=${VERSION}`;
  const mix = blend === "normal" ? "" : ` style="mix-blend-mode:${blend}"`;
  // une moitié de l'image double, posée sur la zone de l'aura
  const half = k => `<svg ${at(AURA_BOX)} viewBox="${k} 0 1 1" preserveAspectRatio="none" overflow="hidden"><image href="${file}" width="2" height="1" preserveAspectRatio="none"/></svg>`;
  let defs = `<filter id="${id}-ar" x="-300" y="-300" width="1624" height="1624" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">`
    + `<feMorphology in="SourceAlpha" operator="erode" radius="${double ? 3 : 5}" result="e"/>`
    + `<feComposite in="SourceAlpha" in2="e" operator="out" result="edge"/>`
    + `<feGaussianBlur in="edge" stdDeviation="${double ? 2 : 3}" result="b"/>`
    + `<feComposite in="b" in2="SourceAlpha" operator="in" result="m"/>`
    + `<feFlood flood-color="${color}"/><feComposite in2="m" operator="in"/></filter>`;
  // au sol : la lumière de l'aura (ou l'ombre de la fumée) sous ses pieds
  let ground = "";
  if (sol) {
    const glow = sol === "lumiere";
    defs += `<radialGradient id="${id}-asl"><stop offset="0" stop-color="${glow ? color : "#120c18"}" stop-opacity="${glow ? 0.75 : 0.55}"/><stop offset="1" stop-color="${glow ? color : "#120c18"}" stop-opacity="0"/></radialGradient>`;
    ground = `<ellipse cx="${FEET[0]}" cy="${FEET[1] - 4}" rx="210" ry="44" fill="url(#${id}-asl)" style="mix-blend-mode:${glow ? "screen" : "multiply"}"/>`;
  }
  let back, front = "";
  if (double) {
    back = `${ground}<g class="av3-aura-d"${mix}>${half(0)}</g>`;
    front = `<g opacity="${devant ?? 1}"${mix}>${half(1)}</g>`;
  } else {
    // ancienne aura : la même image recopiée devant, sur les bords du héros et ses jambes, jamais sur la tête
    const r = `x="${FEET[0] - 300}" y="0" width="600" height="1024"`;
    defs += `<filter id="${id}-afb" x="-300" y="-300" width="1624" height="1624" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">`
      + `<feMorphology in="SourceAlpha" operator="erode" radius="24" result="e"/>`
      + `<feComposite in="SourceAlpha" in2="e" operator="out" result="band"/>`
      + `<feGaussianBlur in="band" stdDeviation="10" result="b"/>`
      + `<feComposite in="b" in2="SourceAlpha" operator="in" result="m"/>`
      + `<feFlood flood-color="#fff"/><feComposite in2="m" operator="in"/></filter>`
      + `<filter id="${id}-afw" x="-300" y="-300" width="1624" height="1624" filterUnits="userSpaceOnUse"><feFlood flood-color="#fff"/><feComposite in2="SourceAlpha" operator="in"/></filter>`
      + `<linearGradient id="${id}-afz" x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0.9"/></linearGradient>`
      + `<linearGradient id="${id}-afg" x1="0" y1="0" x2="0" y2="1"><stop offset="0.46" stop-color="#000" stop-opacity="1"/><stop offset="0.66" stop-color="#000" stop-opacity="0"/></linearGradient>`
      + `<mask id="${id}-afzm" maskUnits="userSpaceOnUse" x="-300" y="-300" width="1624" height="1624"><rect ${r} fill="url(#${id}-afz)"/></mask>`
      + `<mask id="${id}-afm" maskUnits="userSpaceOnUse" x="-300" y="-300" width="1624" height="1624">`
      + `<use href="#${id}-who" filter="url(#${id}-afb)"/><use href="#${id}-who" filter="url(#${id}-afw)" mask="url(#${id}-afzm)"/>`
      + `<rect ${r} fill="url(#${id}-afg)"/></mask>`;
    back = `${ground}<g class="av3-aura"${mix}><image href="${file}" ${at(AURA_BOX)}/></g>`;
    if (devant) front = `<g mask="url(#${id}-afm)" opacity="${devant}"${mix}><image href="${file}" ${at(AURA_BOX)}/></g>`;
  }
  return {
    defs: defs + glowDefs(grads),
    back,
    tint: rim === false ? "" : `<use href="#${id}-who" filter="url(#${id}-ar)" opacity="${double ? 0.5 : 0.85}" style="mix-blend-mode:screen"/>`,
    front: `<g pointer-events="none">${front}${sparks}</g>`
  };
}

function characterSvg(l, colors, id, gear, light = null, withAura = false) {
  let defs = "";
  let body = "";
  const add = part => { defs += part.defs || ""; body += part.body || ""; };
  const worn = wornPieces(l, gear);
  // compagnon : à gauche du héros, devant lui (au sol, ou à hauteur d'épaule s'il vole), ou derrière (back) ;
  // il bouge tout seul (styles.css .av3-pet : celui qui vole flotte, celui au sol respire)
  const Cp = worn.companion && ART3.companion[worn.companion];
  let pet = "";
  if (Cp) {
    const petImg = `<image id="${id}-pet" href="${a3(`companion-${worn.companion}`)}" ${at(Cp.box)}/>`;
    // ses calques de lumière bougent avec lui (même groupe, même cadre : le point d'appui de l'animation ne change pas)
    const lit = light ? lightLayers(id, "p", `${id}-pet`, Cp.box, light) : null;
    if (lit) defs += lit.defs;
    pet = `<g class="av3-pet${Cp.fly ? " is-fly" : ""}">${petImg}${lit ? lit.body : ""}</g>`;
  }
  if (light) {
    // ombres au sol, sous les pieds du héros et sous le compagnon (plus légère sous celui qui vole)
    body += `<ellipse cx="${FEET[0]}" cy="${FEET[1]}" rx="150" ry="24" fill="url(#${id}-gs)" style="mix-blend-mode:multiply"/>`;
    if (Cp) {
      const [px, py, pw, ph] = Cp.box;
      body += Cp.fly
        ? `<ellipse cx="${px + pw / 2}" cy="${FEET[1] + 2}" rx="${pw * 0.3}" ry="12" fill="url(#${id}-gs)" opacity="0.5" style="mix-blend-mode:multiply"/>`
        : `<ellipse cx="${px + pw / 2}" cy="${Math.min(py + ph, 1004) - 4}" rx="${pw * 0.45}" ry="18" fill="url(#${id}-gs)" style="mix-blend-mode:multiply"/>`;
    }
  }
  if (Cp?.back) body += pet;
  const heroStart = body.length;
  const W = worn.weapon && ART3.weapon?.[worn.weapon];
  const weapon = W ? img(`weapon-${worn.weapon}`, W.box) : "";
  const Wo = worn.offhand && ART3.weapon?.[worn.offhand];
  const offhand = Wo ? img(`weapon-${worn.offhand}`, Wo.box) : "";
  // les armes se portent dans le dos (dessinées avant le corps), sauf celles portées devant ;
  // la seconde main (bouclier) est contre le dos, l'arme principale passe par-dessus
  if (!Wo?.front) body += offhand;
  if (!W?.front) body += weapon;
  const B = ART3.body;
  if (B) {
    add(tinted(`${id}-skin`, "body-skin", B.box, colors.skin));
    body += img("body-shade", B.box) + img("body-blush", B.box) + img("body-base", B.box);
  }
  // cicatrice : sur la peau, sous la tenue (un col ou un masque la cache), les yeux et la bouche passent dessus
  const Sc = l.scar && ART3.scar?.[l.scar];
  if (Sc) {
    add(tinted(`${id}-scar`, `scar-${l.scar}-skin`, Sc.box, scarTone(colors.skin)));
    body += img(`scar-${l.scar}-shade`, Sc.box);
  }
  const O = ART3.outfit?.[worn.outfit];
  if (O) body += img(`outfit-${worn.outfit}`, O.box);
  if (Wo?.front) body += offhand;
  if (W?.front) body += weapon;
  const M = ART3.mouth?.[l.mouth];
  if (M) body += img(`mouth-${l.mouth}`, M.box);
  const E = ART3.eyes?.[l.eyes];
  if (E) {
    add(tinted(`${id}-iris`, `eyes-${l.eyes}-iris`, E.box, colors.iris));
    body += img(`eyes-${l.eyes}-shade`, E.box) + img(`eyes-${l.eyes}-base`, E.box);
    if (E.brow) body += img(`eyes-${l.eyes}-brow-${l.hairColor}`, E.brow) + img(`eyes-${l.eyes}-brow-shine`, E.brow);
  }
  const H = headwear(l, worn);
  // casque, capuche… : les cheveux sont cachés dessous
  // bonnet posé derrière les cheveux (back) : dessiné avant eux, les mèches passent devant
  if (H.Ht && H.back) body += img(`hat-${worn.hat}`, H.hatBox);
  if (H.mode !== "hide") {
    const B = H.hairBox;
    // cheveux qui dépassent sous un bonnet : cachés seulement au-dessus de son bord
    if (H.mode === "brim") defs += `<mask id="${id}-hm" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">${img(`hatmask-${worn.hat}`, [0, 0, 1024, 1024])}</mask>`;
    // cachés là où c'est peint pour ce chapeau et cette coupe (blanc = visible)
    if (H.mode === "mask") defs += `<mask id="${id}-hf" maskUnits="userSpaceOnUse" x="${B[0]}" y="${B[1]}" width="${B[2]}" height="${B[3]}">${img(`hatfit-${worn.hat}-${l.hair}`, B)}</mask>`;
    let hair = img(`hair-${l.hair}-${l.hairColor}`, B) + img(`hair-${l.hair}-shine`, B) + img(`hair-${l.hair}-base`, B);
    const cut = HAIR_BEHIND[l.hair];
    if (cut && O) {
      // la tenue, passée en noir, sert de masque sous la ligne (fondu sur 50 px) : les mèches passent derrière elle
      const all = `x="-512" y="-512" width="2048" height="2048"`;
      defs += `<filter id="${id}-hk"><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/></filter>`
        + `<linearGradient id="${id}-hg" gradientUnits="userSpaceOnUse" x1="0" y1="${cut - 25}" x2="0" y2="${cut + 25}"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>`
        + `<mask id="${id}-hr" maskUnits="userSpaceOnUse" ${all}><rect ${all} fill="url(#${id}-hg)"/></mask>`
        + `<mask id="${id}-ho" maskUnits="userSpaceOnUse" ${all}><rect ${all} fill="#fff"/>`
        + `<g mask="url(#${id}-hr)"><g filter="url(#${id}-hk)">${img(`outfit-${worn.outfit}`, O.box)}</g></g></mask>`;
      hair = `<g mask="url(#${id}-ho)">${hair}</g>`;
    }
    if (H.mode === "brim") body += `<g mask="url(#${id}-hm)">${hair}</g>`;
    else if (H.mode === "mask") body += `<g mask="url(#${id}-hf)">${hair}</g>`;
    else body += hair;
  }
  if (H.Ht && !H.back) body += img(`hat-${worn.hat}`, H.hatBox);
  const aura = withAura ? worn.aura : null;
  if (light || aura) {
    // le héros (corps, tenue, armes, tête) dans un groupe nommé : éclairé d'un bloc, et son aura suit sa silhouette
    let hero = `<g id="${id}-who">${body.slice(heroStart)}</g>`;
    if (light) {
      const lit = lightLayers(id, "h", `${id}-who`, [FEET[0] - 260, 0, 520, 1024], light, [-300, -300, 1624, 1624]);
      hero += lit.body;
      defs += lit.defs;
    }
    if (aura) {
      const a = auraLayers(id, aura);
      hero = a.back + hero + a.tint + a.front;
      defs += a.defs;
    }
    body = body.slice(0, heroStart) + hero;
  }
  if (Cp && !Cp.back) body += pet;
  return { defs, body };
}

function backgroundSvg(bg, [x, y, w, h], round, id, full) {
  const item = COSMETIC_BACKGROUNDS.find(b => b.id === bg) || COSMETIC_BACKGROUNDS[0];
  const shape = round ? `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${w / 2}"` : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * 0.06}"`;
  if (item.img) {
    // décor peint : posé comme en pied (le sol sous les pieds), même dans le rond de la tête
    const [fx, fy, fw, fh] = full || [x, y, w, h];
    return `<defs><clipPath id="${id}-bgc">${shape}/></clipPath></defs>${shape} fill="${item.color}"/>`
      + `<image href="${decorUrl(item.img)}" x="${fx}" y="${fy}" width="${fw}" height="${fh}" preserveAspectRatio="xMidYMax slice" clip-path="url(#${id}-bgc)"/>`;
  }
  if (!item.stops) return `${shape} fill="${item.color}"/>`;
  const grad = `<linearGradient id="${id}-bg" x1="0" y1="0" x2="0" y2="1">${item.stops.map((c, i) => `<stop offset="${i / (item.stops.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
  return `<defs>${grad}</defs>${shape} fill="url(#${id}-bg)"/>`;
}

/** Cadrages : corps entier, tête (du haut des cheveux au menton) ou visage (vignettes) */
// haut du cadre « en entier » (la plus haute des coupes h1–h16)
const FULL_TOP = 16;
function viewBox(view, l) {
  const B = ART3.body;
  if (!B) return [0, 0, 1024, 1024];
  const H = headwear(l, wornPieces(l));
  // même cadre pour toutes les coupes (le héros garde sa taille) ; une coupe ou un chapeau plus haut l'agrandit
  // coupe cachée par le chapeau : elle ne compte pas
  const wornHairTop = H.mode === "hide" ? B.head.top : H.hairBox[1];
  const hatTop = H.Ht ? H.hatBox[1] : Infinity;
  const hairTop = Math.min(FULL_TOP, wornHairTop, B.head.top, hatTop);
  const eyesBox = ART3.eyes?.[l.eyes]?.box || ART3.eyes?.e4?.box || [400, 240, 220, 130];
  if (view === "face") {
    const mouth = ART3.mouth?.[l.mouth]?.box || [460, 400, 60, 40];
    const y0 = Math.min(eyesBox[1], mouth[1]) - 14, y1 = Math.max(mouth[1] + mouth[3], eyesBox[1] + eyesBox[3]) + 18;
    const size = Math.max(eyesBox[2] + 40, y1 - y0);
    const cx = center(eyesBox)[0];
    return [Math.round(cx - size / 2), Math.round((y0 + y1) / 2 - size / 2), Math.round(size), Math.round(size)];
  }
  if (view === "head") {
    const top = Math.min(wornHairTop, B.head.top, hatTop);
    const size = Math.round(B.head.chin - top + 70);
    const cx = center(eyesBox)[0];
    return [Math.round(cx - size / 2), Math.round(top - 12), size, size];
  }
  const bottom = B.box[1] + B.box[3];
  const h = bottom - hairTop;
  const w = Math.round(h * 0.62);
  const cx = B.box[0] + B.box[2] / 2;
  const box = [Math.round(cx - w / 2), Math.round(hairTop - h * 0.03), w, Math.round(h * 1.06)];
  // un compagnon porté : le cadre s'élargit à gauche, autant de chaque côté (le héros reste au milieu)
  const Cp = ART3.companion?.[wornPieces(l).companion];
  if (Cp) {
    const extra = Math.max(0, box[0] - Cp.box[0] + 12);
    box[0] -= extra;
    box[2] += 2 * extra;
  }
  return box;
}

/**
 * Le personnage en SVG.
 * view : "full" (corps entier), "head" (gros plan sur la tête) ou "face" (vignettes du visage)
 * gear : équipement porté { outfit, weapon } (identifiants de js/rpg.js), pour dessiner la tenue et l'arme
 */
export function figureSvg(look, { view = "full", size = 120, label = "", frame = true, className = "", gear = {}, scene = null } = {}) {
  const l = normalizeLook(look);
  const id = `av3-${++serial}`;
  const colors = { skin: pick(SKINS, l.skin).color, hair: pick(HAIR_COLORS, l.hairColor).color, iris: pick(EYE_COLORS, l.eyeColor).color };
  const box = viewBox(view, l);
  // lumière du décor : seulement en pied, devant un décor peint (pas dans les ronds ni sur la carte à partager)
  // scene : sans cadre, le décor est derrière en CSS (fenêtre du héros) : on prend quand même sa lumière
  const decorId = frame ? l.bg : scene;
  const decor = view === "full" && decorId ? COSMETIC_BACKGROUNDS.find(b => b.id === decorId && b.img) || null : null;
  const light = decor?.light || null;
  // aura des tenues mythiques : en pied seulement (aussi sur la carte à partager)
  const { defs, body } = characterSvg(l, colors, id, gear, light, view === "full");
  // devant le héros : particules, herbe floue, vignette (sans cadre : sceneFxSvg, posé par la scène)
  const fx = decor && frame ? fxLayers(id, decor, box) : null;
  const height = view === "full" ? Math.round(size * box[3] / box[2]) : size;
  const a11y = label ? `role="img" aria-label="${label.replace(/"/g, "&quot;")}"` : `aria-hidden="true"`;
  const clip = view === "head" ? `<clipPath id="${id}-clip"><circle cx="${box[0] + box[2] / 2}" cy="${box[1] + box[3] / 2}" r="${box[2] / 2}"/></clipPath>` : "";
  const back = !frame ? "" : view === "face"
    ? `<rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="${colors.skin}"/>`
    : backgroundSvg(l.bg, box, view === "head", id, view === "head" ? viewBox("full", l) : null);
  return `<svg class="av3 av3-${view}${className ? ` ${className}` : ""}" viewBox="${box.join(" ")}" width="${size}" height="${height}" ${a11y} focusable="false">
    <defs>${defs}${clip}${light ? lightDefs(id, light) : ""}${fx ? fx.defs : ""}</defs>
    ${back}
    <g${view === "head" ? ` clip-path="url(#${id}-clip)"` : ""}>${body}</g>${fx ? fx.body : ""}
  </svg>`;
}
