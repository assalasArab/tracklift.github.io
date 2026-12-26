/* Réglages > Fourchette de reps : recommandée (programme, sinon objectif) ou choisie (profile.repRange) */
import { openSheet, sheetHead, esc } from "./potes-ui.js?v=20261226d";
import { px, customRange, REP_PRESETS } from "./progression.js?v=20261226d";

const PRESET_KEYS = ["force", "muscle", "endurance"];

/** « Recommandée » ou « 8 à 12 reps » : la valeur affichée dans le menu */
export function repRangeLabel(profile) {
  const own = customRange(profile);
  return own ? px("fromTo", { lo: own.min, hi: own.max }) : px("settingRec");
}

export function openRepRange({ profile, save, onDone } = {}) {
  const { sheet, close } = openSheet();
  const own = customRange(profile);
  let pick = !own ? "rec" : PRESET_KEYS.find(k => REP_PRESETS[k].min === own.min && REP_PRESETS[k].max === own.max) || "custom";
  let lo = own?.min ?? 8, hi = own?.max ?? 12;
  const option = (key, label, desc) => `
    <button type="button" class="wz-option${pick === key ? " on" : ""}" data-rr="${key}" aria-pressed="${pick === key}">
      <span class="wz-option-l">${esc(label)}</span><span class="wz-option-d">${esc(desc)}</span>
    </button>`;
  const stepper = (id, label, value) => `
    <div class="stepper-field">
      <label class="label" for="${id}">${esc(label)}</label>
      <div class="stepper">
        <button type="button" class="stepper-btn" data-rr-step="${id}" data-d="-1" aria-label="−1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>
        <input id="${id}" class="input input-big" type="number" inputmode="numeric" min="1" max="50" step="1" value="${value}">
        <button type="button" class="stepper-btn" data-rr-step="${id}" data-d="1" aria-label="+1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
      </div>
    </div>`;
  const draw = () => {
    sheet.innerHTML = `<div class="tl-sheet-inner hl-wrap">${sheetHead(px("title"))}
      <p class="pt-text">${esc(px("intro"))}</p>
      <div class="wz-options rr-options">
        ${option("rec", px("settingRec"), px("recDesc"))}
        ${PRESET_KEYS.map(k => option(k, px(k), px("fromTo", { lo: REP_PRESETS[k].min, hi: REP_PRESETS[k].max }))).join("")}
        ${option("custom", px("custom"), px("fromTo", { lo, hi }))}
      </div>
      <div class="guided-inputs rr-custom"${pick === "custom" ? "" : " hidden"}>
        ${stepper("rr-min", px("min"), lo)}${stepper("rr-max", px("max"), hi)}
      </div>
      <p class="pt-text rr-note">${esc(px("note"))}</p>
      <p class="pt-text rr-error" role="alert" hidden></p>
      <button type="button" class="btn btn-primary btn-grow rr-save">${esc(px("save"))}</button>
    </div>`;
  };
  draw();
  sheet.querySelector("#tl-sheet-title")?.focus();
  const readCustom = () => {
    lo = Math.round(Number(sheet.querySelector("#rr-min")?.value) || 0);
    hi = Math.round(Number(sheet.querySelector("#rr-max")?.value) || 0);
  };
  sheet.addEventListener("input", event => {
    if (!event.target.closest("#rr-min, #rr-max")) return;
    readCustom();
    const desc = sheet.querySelector('[data-rr="custom"] .wz-option-d');
    if (desc) desc.textContent = px("fromTo", { lo, hi });
  });
  sheet.addEventListener("click", event => {
    const opt = event.target.closest("[data-rr]");
    if (opt) {
      if (pick === "custom") readCustom();
      pick = opt.dataset.rr;
      draw();
      return;
    }
    const step = event.target.closest("[data-rr-step]");
    if (step) {
      const input = sheet.querySelector(`#${step.dataset.rrStep}`);
      input.value = String(Math.max(1, Math.min(50, (Number(input.value) || 0) + Number(step.dataset.d))));
      readCustom();
      const desc = sheet.querySelector('[data-rr="custom"] .wz-option-d');
      if (desc) desc.textContent = px("fromTo", { lo, hi });
      return;
    }
    if (event.target.closest(".rr-save")) {
      let range = null;
      if (pick === "custom") {
        readCustom();
        if (!(lo >= 1 && hi >= lo && hi <= 50)) {
          const error = sheet.querySelector(".rr-error");
          error.textContent = px("bad");
          error.hidden = false;
          return;
        }
        range = { min: lo, max: hi };
      } else if (pick !== "rec") range = { ...REP_PRESETS[pick] };
      save?.({ repRange: range });
      close(true);
      onDone?.(px("saved"));
    }
  });
}
