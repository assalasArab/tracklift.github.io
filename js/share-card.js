/* ═══════════════════════════════════════════════════════════
   Carte à partager : une image (1080 × 1350) avec le héros, les chiffres et les records.
   Dessinée dans le téléphone, rien n'est envoyé : c'est la personne qui choisit où la partager.
   Ni e-mail ni nom Google : seulement le pseudo, le niveau et le titre.
   ═══════════════════════════════════════════════════════════ */
import { i18n } from "./i18n.js?v=20261213a";
import { Social } from "./social.js?v=20261213a";
import { figureSvg } from "./avatar3.js?v=20261213a";
import { currentLook, wornGear, heroSummary } from "./avatar3-ui.js?v=20261213a";
import { className } from "./rpg.js?v=20261213a";
import { titleText } from "./trophies.js?v=20261213a";
import { openSheet, sheetHead, esc } from "./potes-ui.js?v=20261213a";

const TEXT = {
  fr: { title: "Partager", step: "Une image de ta séance", making: "Je dessine ta carte…", share: "Partager", save: "Enregistrer l'image", hold: "Tu peux aussi garder le doigt sur l'image pour l'enregistrer.", error: "L'image n'a pas pu être faite. Réessaie.", level: "Niveau {n}", alt: "Carte de ta séance", file: "tracklift" },
  en: { title: "Share", step: "A picture of your workout", making: "Drawing your card…", share: "Share", save: "Save the picture", hold: "You can also press and hold the picture to save it.", error: "The picture could not be made. Try again.", level: "Level {n}", alt: "Your workout card", file: "tracklift" }
};
const T = () => TEXT[i18n.getLanguage() === "en" ? "en" : "fr"];
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const W = 1080, H = 1350;

const dataUrl = async url => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url);
  const blob = await res.blob();
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
};
const loadImage = src => new Promise((ok, no) => { const img = new Image(); img.onload = () => ok(img); img.onerror = no; img.src = src; });

/** Le héros en image : tous les dessins sont mis dans le SVG (un SVG dans une image ne peut rien aller chercher) */
async function heroImage(height) {
  const holder = document.createElement("div");
  holder.innerHTML = figureSvg(currentLook(), { view: "full", size: 400, frame: false, gear: wornGear() });
  const svg = holder.querySelector("svg");
  const images = [...svg.querySelectorAll("image")];
  // une photo : l'aura en image fixe (l'animée pèse bien plus lourd)
  images.forEach(el => el.setAttribute("href", el.getAttribute("href").replace(/aura-([a-z]+)(-fixe)?\.webp/, "aura-$1-fixe.webp")));
  const urls = [...new Set(images.map(el => el.getAttribute("href")))];
  const found = new Map(await Promise.all(urls.map(async url => [url, await dataUrl(url).catch(() => "")])));
  images.forEach(el => { const data = found.get(el.getAttribute("href")); if (data) el.setAttribute("href", data); else el.remove(); });
  const [, , vw, vh] = svg.getAttribute("viewBox").split(" ").map(Number);
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  svg.setAttribute("height", String(height));
  svg.setAttribute("width", String(Math.round(height * vw / vh)));
  const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`);
  await img.decode?.().catch(() => {});
  // Safari dessine parfois les images du SVG un peu après : on lui laisse le temps
  await new Promise(r => setTimeout(r, 180));
  return img;
}

function fit(ctx, text, font, size, max, min = 22) {
  let s = size;
  do { ctx.font = font(s); if (ctx.measureText(text).width <= max) break; s -= 2; } while (s > min);
  let out = text;
  while (ctx.measureText(out).width > max && out.length > 2) out = `${out.slice(0, -2).trimEnd()}…`;
  return out;
}
const title = s => `400 ${s}px "Bagel Fat One", Poppins, sans-serif`;
const body = (s, w = 500) => `${w} ${s}px Poppins, sans-serif`;
const hand = s => `700 ${s}px Caveat, cursive`;
function round(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }

/** { name, sub, stats: [{ value, unit, label }], listTitle, list: [{ left, right }] } → canvas */
export async function drawCard({ name, sub, stats = [], listTitle = "", list = [] }) {
  await Promise.all(['60px "Bagel Fat One"', '700 40px Caveat', '600 30px Poppins', '500 30px Poppins'].map(f => document.fonts?.load?.(f).catch(() => {})));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const [hero, logo] = await Promise.all([heroImage(760).catch(() => null), loadImage("./assets/brand/logo.webp").catch(() => null)]);
  ctx.fillStyle = "#eef6ea";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#bee7b8";
  ctx.beginPath();
  ctx.ellipse(790, 640, 330, 430, 0, 0, Math.PI * 2);
  ctx.fill();
  if (hero) { ctx.drawImage(hero, 790 - hero.width / 2, 250); }
  // en-tête
  if (logo) ctx.drawImage(logo, 64, 56, 92, 92);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ff7a00";
  ctx.strokeStyle = "#c94400";
  ctx.lineWidth = 3;
  ctx.font = title(60);
  ctx.strokeText("TrackLift", 172, 122);
  ctx.fillText("TrackLift", 172, 122);
  // titre
  ctx.fillStyle = "#2b2620";
  let text = fit(ctx, name, title, 84, W - 128, 40);
  ctx.fillText(text, 64, 252);
  ctx.fillStyle = "#55602c";
  text = fit(ctx, sub, hand, 46, W - 128);
  ctx.fillText(text, 64, 308);
  // chiffres
  stats.slice(0, 4).forEach((s, i) => {
    const y = 352 + i * 138;
    ctx.fillStyle = "rgba(248,252,246,0.94)";
    round(ctx, 64, y, 372, 120, 30);
    ctx.fill();
    ctx.fillStyle = "#2b2620";
    const value = fit(ctx, String(s.value), title, 60, s.unit ? 240 : 320, 30);
    ctx.fillText(value, 94, y + 62);
    if (s.unit) { const w = ctx.measureText(value).width; ctx.font = body(28, 600); ctx.fillText(s.unit, 94 + w + 10, y + 62); }
    ctx.fillStyle = "#6b5a45";
    const label = fit(ctx, s.label, n => body(n), 26, 320, 18);
    ctx.fillText(label, 94, y + 100);
  });
  // records ou liste
  const rows = list.slice(0, 3);
  const top = 1010;
  if (rows.length) {
    const h = 78 + rows.length * 58;
    ctx.fillStyle = "#f8fcf6";
    round(ctx, 64, top, W - 128, h, 34);
    ctx.fill();
    ctx.fillStyle = "#c94400";
    ctx.fillText(fit(ctx, listTitle, hand, 42, W - 200), 98, top + 54);
    rows.forEach((r, i) => {
      const y = top + 108 + i * 58;
      ctx.fillStyle = "#55602c";
      ctx.font = title(34);
      const rw = ctx.measureText(r.right).width;
      ctx.fillText(r.right, W - 98 - rw, y);
      ctx.fillStyle = "#2b2620";
      ctx.fillText(fit(ctx, r.left, n => body(n, 600), 32, W - 240 - rw, 24), 98, y);
    });
  }
  // pied : pseudo, niveau, classe, titre
  const s = heroSummary(), L = i18n.getLanguage() === "en" ? "en" : "fr";
  const foot = [Social.joined ? Social.username : "", fill(T().level, { n: s.level }), s.cls && s.cls !== "novice" ? className(s.cls, L) : "", titleText(s.title)].filter(Boolean).join(" · ");
  ctx.fillStyle = "#2b2620";
  ctx.fillText(fit(ctx, foot, n => body(n, 600), 32, W - 128), 64, H - 56);
  return canvas;
}
const toBlob = canvas => new Promise((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error("image"))), "image/png"));

/** Ouvre la feuille « Partager » avec l'image */
export async function openShareCard(opts) {
  const t = T();
  let url = null;
  const { sheet } = openSheet({ onClose: () => { if (url) URL.revokeObjectURL(url); } });
  const head = sheetHead(opts.sheetTitle || t.title, opts.sheetStep || t.step);
  sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${head}<p class="pt-loading" role="status">${esc(t.making)}</p></div>`;
  sheet.querySelector("#tl-sheet-title")?.focus();
  let blob = null;
  try { blob = await toBlob(await drawCard(opts)); } catch (err) { console.warn("[TrackLift] carte :", err); }
  if (!sheet.isConnected) return;
  if (!blob) { sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${head}<p class="pt-text" role="alert">${esc(t.error)}</p></div>`; return; }
  url = URL.createObjectURL(blob);
  const file = new File([blob], `${t.file}.png`, { type: "image/png" });
  const can = !!navigator.canShare?.({ files: [file] });
  sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${head}
    <img class="sc-img" src="${url}" alt="${esc(opts.alt || t.alt)}" width="${W}" height="${H}">
    ${can ? `<button type="button" class="btn btn-primary btn-block mt-12" data-share>${esc(t.share)}</button>` : ""}
    <a class="btn ${can ? "btn-surface" : "btn-primary"} btn-block mt-12 sc-save" href="${url}" download="${esc(file.name)}">${esc(t.save)}</a>
    <p class="small-meta sc-hold">${esc(t.hold)}</p></div>`;
  sheet.querySelector("[data-share]")?.addEventListener("click", () => { navigator.share({ files: [file] }).catch(() => { /* annulé */ }); });
  (sheet.querySelector("[data-share]") || sheet.querySelector(".sc-save"))?.focus({ preventScroll: true });
}
