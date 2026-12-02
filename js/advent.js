/* ═══════════════════════════════════════════════════════════
   Calendrier de l'Avent (décembre 2026) : une case par jour, du 1er au 24.
   Une case s'ouvre à partir de son jour, si on s'est pesé ou entraîné le jour où on l'ouvre ;
   les cases ratées restent ouvrables jusqu'au 31 décembre.
   Chaque case ouverte est notée dans la liste des achats (fusionnée entre appareils) :
     avent:2026:<jour>       { gift: { kind: "avent", ps } } (compté dans js/flames.js)
     spin:avent-2026-<jour>  { spins: 1 }                    (un coffre du Coffre des cadeaux)
   ═══════════════════════════════════════════════════════════ */
import { DB } from "./db.js?v=20261202k";
import { i18n } from "./i18n.js?v=20261202k";
import { localKey } from "./streak.js?v=20261202k";
import { sessionDays } from "./flames.js?v=20261202k";
import { openSheet, sheetHead, esc } from "./potes-ui.js?v=20261202k";
import { showToast } from "./utils.js?v=20261202k";

const YEAR = 2026;
const FIRST = new Date(YEAR, 11, 1).getTime();
const END = new Date(YEAR + 1, 0, 1).getTime();
const two = n => String(n).padStart(2, "0");
/** Le cadeau de chaque jour : points spé et / ou un tour de roue */
export const GIFTS = {
  1: { ps: 10 }, 2: { ps: 10 }, 3: { ps: 15 }, 4: { ps: 10 }, 5: { ps: 15 }, 6: { spin: 1 },
  7: { ps: 10 }, 8: { ps: 15 }, 9: { ps: 20 }, 10: { ps: 10 }, 11: { ps: 15 }, 12: { spin: 1 },
  13: { ps: 20 }, 14: { ps: 10 }, 15: { ps: 20 }, 16: { ps: 25 }, 17: { ps: 15 }, 18: { spin: 1 },
  19: { ps: 20 }, 20: { ps: 25 }, 21: { ps: 20 }, 22: { ps: 25 }, 23: { ps: 30 }, 24: { ps: 100, spin: 1 }
};
/** Les cases mélangées, toujours dans le même ordre */
const ORDER = [7, 18, 3, 12, 21, 1, 15, 9, 24, 5, 11, 20, 2, 16, 8, 23, 13, 4, 19, 10, 6, 22, 14, 17];

const TEXT = {
  fr: {
    title: "Calendrier de l'Avent", step: "Jusqu'au 24 décembre",
    line: "Calendrier de l'Avent", lineOpen: "{n} case à ouvrir", lineOpens: "{n} cases à ouvrir", lineNeed: "Pèse-toi ou entraîne-toi pour ouvrir", lineTomorrow: "Prochaine case demain", lineEnd: "{n} sur 24 ouvertes",
    intro: "Une case par jour. Pour l'ouvrir : une pesée ou une séance dans la journée. Les cases ratées restent ouvrables jusqu'au 31 décembre.",
    need: "Pèse-toi ou fais une séance aujourd'hui (3 séries ou plus), puis reviens ouvrir ta case.",
    ready: "C'est bon pour aujourd'hui : ouvre tes cases !", count: "Cases ouvertes : {n} sur 24",
    box: "Case {n}", open: "Ouvrir la case {n}", later: "Case {n}, pas encore", opened: "Case {n} : {gift}",
    ps: "{n} points spé", spin: "un coffre à ouvrir", won: "Case {n} : {gift} !", and: " et ", wait: "La case {n} s'ouvre le {n} décembre.", notSaved: "Pas enregistré : réessaie."
  },
  en: {
    title: "Advent calendar", step: "Until 24 December",
    line: "Advent calendar", lineOpen: "{n} box to open", lineOpens: "{n} boxes to open", lineNeed: "Weigh in or train to open", lineTomorrow: "Next box tomorrow", lineEnd: "{n} of 24 opened",
    intro: "One box a day. To open it: a weigh-in or a workout that day. Missed boxes can be opened until 31 December.",
    need: "Weigh in or do a workout today (3 sets or more), then come back to open your box.",
    ready: "You are good for today: open your boxes!", count: "Boxes opened: {n} of 24",
    box: "Box {n}", open: "Open box {n}", later: "Box {n}, not yet", opened: "Box {n}: {gift}",
    ps: "{n} spec points", spin: "a chest to open", won: "Box {n}: {gift}!", and: " and ", wait: "Box {n} opens on {n} December.", notSaved: "Not saved: try again."
  }
};
const T = () => TEXT[i18n.getLanguage() === "en" ? "en" : "fr"];
const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const tag = day => `avent:${YEAR}:${two(day)}`;
const spinTag = day => `spin:avent-${YEAR}-${two(day)}`;
const PS = `<svg class="av-ps" viewBox="0 0 24 24" aria-hidden="true"><use href="#ps-icon"/></svg>`;
const WHEEL = `<svg class="av-wheel" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11V8.5A4.5 4.5 0 0 1 7.5 4h9A4.5 4.5 0 0 1 21 8.5V11z"/><rect x="3" y="11" width="18" height="9" rx="1.6"/><rect x="10.3" y="9.2" width="3.4" height="4.4" rx="1"/></svg>`;
const BOX = `<svg class="av-gift" viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><rect x="6" y="16" width="28" height="19" rx="4" fill="#bee7b8" stroke="#2b2620" stroke-width="2"/><rect x="4" y="11" width="32" height="8" rx="3" fill="#ff7a00" stroke="#2b2620" stroke-width="2"/><path d="M20 11v24" stroke="#2b2620" stroke-width="2"/><path d="M20 11c-3-6-10-6-9-1.500C11.500 11 16 11 20 11zm0 0c3-6 10-6 9-1.500C28.500 11 24 11 20 11z" fill="#fbf3e4" stroke="#2b2620" stroke-width="2" stroke-linejoin="round"/></svg>`;

export const adventOpen = (now = Date.now()) => now >= FIRST && now < END;

export function adventState(now = Date.now()) {
  const have = new Set(DB.getPurchases().map(p => p.id));
  const opened = Object.keys(GIFTS).map(Number).filter(day => have.has(tag(day)));
  const d = new Date(now);
  const today = now < FIRST ? 0 : d.getMonth() === 11 && d.getFullYear() === YEAR ? Math.min(24, d.getDate()) : 24;
  const waiting = Object.keys(GIFTS).map(Number).filter(day => day <= today && !have.has(tag(day)));
  const key = localKey(now);
  const earned = DB.getWeightLog().some(w => localKey(w.date) === key) || sessionDays(DB.getSessionLogs()).has(key);
  return { today, opened, waiting, earned };
}

const giftText = gift => [gift.ps ? fill(T().ps, { n: gift.ps }) : "", gift.spin ? T().spin : ""].filter(Boolean).join(T().and);

/** Ouvre une case ; vrai si le cadeau est noté */
export function openBox(day, now = Date.now()) {
  const s = adventState(now);
  const gift = GIFTS[day];
  if (!adventOpen(now) || !gift || !s.earned || !s.waiting.includes(day) || DB.loadFailed) return false;
  return DB.addPurchases([
    { id: tag(day), price: 0, at: now, gift: { kind: "avent", ...(gift.ps ? { ps: gift.ps } : {}) } },
    ...(gift.spin ? [{ id: spinTag(day), price: 0, at: now, spins: gift.spin }] : [])
  ]);
}

/* ─── Ligne sur l'accueil ──────────────────────────────── */
export function renderAdventLine(el, { onOpen } = {}) {
  if (!el) return;
  const s = adventState();
  const done = s.opened.length === 24;
  if (!adventOpen() || DB.loadFailed || done || !s.waiting.length) { el.innerHTML = ""; el.classList.add("hidden"); return; }
  const t = T(), n = s.waiting.length;
  const sub = !n ? (s.today < 24 ? t.lineTomorrow : fill(t.lineEnd, { n: s.opened.length })) : s.earned ? fill(n === 1 ? t.lineOpen : t.lineOpens, { n }) : t.lineNeed;
  el.classList.remove("hidden");
  el.innerHTML = `<button type="button" class="pl-main" data-av-open>${BOX}<span class="pl-text"><b>${esc(t.line)}</b><br><span class="bl-sub">${esc(sub)}</span></span>
    ${n && s.earned ? `<span class="line-dot" aria-hidden="true"></span>` : ""}<svg class="pl-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
  el.querySelector("[data-av-open]").addEventListener("click", () => onOpen?.());
}

/* ─── La fenêtre ───────────────────────────────────────── */
export function openAdvent({ onChange } = {}) {
  const { sheet } = openSheet();
  const t = T();
  const boxHtml = (day, i, s, fresh) => {
    const gift = GIFTS[day];
    const isOpen = s.opened.includes(day);
    const can = s.earned && s.waiting.includes(day);
    const label = isOpen ? fill(t.opened, { n: day, gift: giftText(gift) }) : can ? fill(t.open, { n: day }) : fill(t.later, { n: day });
    const inside = isOpen ? `<span class="av-in">${gift.spin ? WHEEL : ""}${gift.ps ? `${PS}<b>${gift.ps}</b>` : ""}</span>` : `<span class="av-num">${day}</span>`;
    return `<li><button type="button" class="av-box c${i % 4}${isOpen ? " is-open" : ""}${can ? " is-ready" : ""}${!isOpen && day > s.today ? " is-later" : ""}${day === 24 ? " is-big" : ""}${fresh === day ? " is-fresh" : ""}" data-box="${day}" aria-label="${esc(label)}">${inside}</button></li>`;
  };
  const draw = fresh => {
    const s = adventState();
    const hint = s.waiting.length ? (s.earned ? t.ready : t.need) : "";
    sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(t.title, t.step)}
      <p class="pt-text">${esc(t.intro)}</p>
      ${hint ? `<p class="av-hint${s.earned ? " is-good" : ""}" role="status">${esc(hint)}</p>` : ""}
      <ol class="av-grid">${ORDER.map((day, i) => boxHtml(day, i, s, fresh)).join("")}</ol>
      <p class="small-meta av-count">${esc(fill(t.count, { n: s.opened.length }))}</p></div>`;
  };
  draw();
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.addEventListener("click", event => {
    const button = event.target.closest("[data-box]");
    if (!button) return;
    const day = Number(button.dataset.box);
    const s = adventState();
    if (s.opened.includes(day)) return;
    if (day > s.today) { showToast(fill(t.wait, { n: day })); return; }
    if (!s.earned) { showToast(t.need); return; }
    if (!openBox(day)) { showToast(t.notSaved); return; }
    const top = sheet.scrollTop;
    draw(day);
    sheet.scrollTop = top;
    sheet.querySelector(`[data-box="${day}"]`)?.focus({ preventScroll: true });
    showToast(fill(t.won, { n: day, gift: giftText(GIFTS[day]) }));
    onChange?.();
  });
}
