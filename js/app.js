import { $, $all, formatDate, formatDuration, showToast, showLoading, openModal, closeModal, loadExerciseImage, applyImageFallback, illustrationHtml, exerciseThumb, uid } from "./utils.js?v=20261229a";
import { DB, localDayKey } from "./db.js?v=20261229a";
import { Auth } from "./auth.js?v=20261229a";
import { i18n } from "./i18n.js?v=20261229a";
import { EXERCISE_ALIASES } from "./exercise-aliases.js?v=20261229a";
import { muscleName } from "./muscles.js?v=20261229a";
import { openCustomExerciseForm } from "./custom-exercise.js?v=20261229a";
import { getAllMuscleFocus, getAllMusclePortion, getAllContractionTypes, getExerciseById, getSimilarExercises } from "./exercises.js?v=20261229a";
import { ExerciseDBAPI } from "./exercisedb-api.js?v=20261229a";
import { buildWorkoutFromExercises, buildWorkoutFromRecentLog, completeCurrentSet, skipCurrentSet, skipCurrentExercise, replaceCurrentExercise, buildSessionLogFromWorkout, getCurrentBlock, getCurrentSet, isWorkoutComplete, findLatestExerciseLog, goToBlock, reopenBlock, updateSet, addDoneDropSet, dropWeightFrom, dropRepsFrom, lastStep, stepBack, removeBlock, moveBlock, setNumber, workSetCount, addDoneSet, addExercise, toggleSuperset, supersetPartner, sessionChanges, applyChanges, setProfileSource, setFeel, setForm } from "./workout.js?v=20261229a";
import { weightStep, adviceText, feelText, px, wouldGoUp } from "./progression.js?v=20261229a";
import { openRepRange, repRangeLabel } from "./rep-range.js?v=20261229a";
import { openWorkoutMap, closeWorkoutMap, refreshWorkoutMap, isWorkoutMapOpen } from "./workout-map.js?v=20261229a";
import { openLogEditor } from "./log-editor.js?v=20261229a";
import { openIdeaBox } from "./idea-box.js?v=20261229a";
import { Health } from "./health.js?v=20261229a";
import { dailyBackup, openBackups } from "./backups.js?v=20261229a";
import { maybeShowPatchNotes } from "./patch-notes.js?v=20261229a";
import { renderWeightChart, weightPeriods } from "./charts.js?v=20261229a";
import { loadLib, whenLib } from "./libs.js?v=20261229a";
import { mountNutrition, unmountNutrition } from "./nutrition.js?v=20261229a";
import { openProgramWizard } from "./program-wizard.js?v=20261229a";
import { muscleMapHtml, muscleChipsHtml, primaryMusclesLabel } from "./muscle-map.js?v=20261229a";
import { bodyMapHtml, exerciseInZone, zoneName, zoneRank } from "./body-map.js?v=20261229a";
import { openIntro } from "./onboarding.js?v=20261229a";
import { openNotionImport, captureNotionRedirect } from "./notion-import.js?v=20261229a";
import { computeStreak, STREAK_MILESTONES } from "./streak.js?v=20261229a";
import { Phone } from "./telephone.js?v=20261229a";
import { Social } from "./social.js?v=20261229a";
import { mountPotes, unmountPotes, resetPotesView, bindPotes, editMyAvatar, setInvite, showPotesTab } from "./potes.js?v=20261229a";
import { avatarSvg } from "./avatar.js?v=20261229a";
import { Bridge, openSheet } from "./potes-ui.js?v=20261229a";
import { mountBell, watchLive, renderHomeLine, bindHomeLine } from "./potes-notifs.js?v=20261229a";
import { renderBilanLine, openBilan } from "./bilan.js?v=20261229a";
import { renderPersoLine, announceLevel, currentLevel } from "./rpg-ui.js?v=20261229a";
import { Groups } from "./group-sessions.js?v=20261229a";
import { headHtml, warmHero, syncProfileAvatar, migrateLook, restoreLook, heroSummary, arenaCode } from "./avatar3-ui.js?v=20261229a";
import { openHero, ARENA_SITE, keepArena } from "./hero.js?v=20261229a";
import { openWheel } from "./gift-wheel.js?v=20261229a";
import { pushAllPerfs, publishMyPerfs } from "./potes-perfs.js?v=20261229a";
import { openFriendPage, openMyProfileAsFriend } from "./potes-friend.js?v=20261229a";
import "./potes-person.js?v=20261229a";
import { openSettings } from "./potes-settings.js?v=20261229a";
import { openProgramShare, openProgramPreview, openProgramCompetition, openCommunity } from "./potes-programs.js?v=20261229a";
import { SharedPrograms } from "./community.js?v=20261229a";
import { applyTheme, onThemeChange } from "./theme.js?v=20261229a";
import { Shop, openShop, formatMult } from "./shop.js?v=20261229a";
import { nextTier as nextBonusTier } from "./flames.js?v=20261229a";
import { buildSharedItems, findRecord, weekSessions, recordHistory, monthKey, programStats } from "./social-stats.js?v=20261229a";
import { renderPlates, renderNote, Awake } from "./gym.js?v=20261229a";
import { openLayer } from "./back.js?v=20261229a";
import { renderAdventLine, openAdvent, adventOpen } from "./advent.js?v=20261229a";
import { renderQuestLine, openQuests, setQuestGoal } from "./quests.js?v=20261229a";
import { openTrophies, announceTrophies } from "./trophies.js?v=20261229a";
import { renderTracking } from "./tracking.js?v=20261229a";
import { mealChipsHtml, handleMealClick, mealList } from "./meals.js?v=20261229a";
import { openShareCard } from "./share-card.js?v=20261229a";
import { renderYearLine, openYear } from "./year.js?v=20261229a";
import { autoGift } from "./gift-wheel.js?v=20261229a";
import { Plans, renderPlanLine, openPlanning, nextItem, whoOf } from "./planning.js?v=20261229a";
import { Duels } from "./duel.js?v=20261229a";
import { parseSleep } from "./health-data.js?v=20261229a";
import { openCreate } from "./plan-create.js?v=20261229a";

// Retour de la page d'autorisation Notion (#notion_auth=…) : lu avant tout, puis l'URL est nettoyée
let notionReturn = captureNotionRedirect();

// Liens de la partie Potes : ?pote=<pseudo> (invitation) et ?programme=<id> (programme partagé)
if (new URLSearchParams(location.search).has("maj")) {
  const clean = new URLSearchParams(location.search);
  clean.delete("maj");
  history.replaceState(null, "", location.pathname + (clean.toString() ? `?${clean}` : "") + location.hash);
}

const potesLink = (() => {
  const query = new URLSearchParams(location.search);
  const link = { pote: query.get("pote"), programme: query.get("programme") };
  if (link.pote || link.programme) history.replaceState(null, "", location.pathname + location.hash);
  return link;
})();

const state = {
  user: null,
  profile: null,
  programs: [],
  exercises: [],
  sessionLogs: [],
  weightLog: [],
  workout: null,
  activeView: "home",
  restInterval: null,
  restRemaining: 0,
  restEndsAt: 0,
  launcherTab: "free",
  currentProgramId: null,
  currentEditSessionId: null
};

function t(key, variables = {}) {
  return i18n.t(key, variables);
}

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function formatDateForUi(input) {
  return formatDate(input, i18n.getLocale());
}

function getExerciseName(exercise) {
  if (!exercise) return "";
  return (i18n.getLanguage() === "fr" && exercise.name_fr) || exercise.name;
}

function exerciseNameById(id) {
  return getExerciseName(getExerciseById(id, state.exercises));
}

/* Ancienne base (free-exercise-db) → RepDB : on renomme les identifiants dans les programmes et l'historique */
const EXERCISE_DB_VERSION = "repdb-1";
function migrateExerciseIds(data) {
  if (data.exerciseDb === EXERCISE_DB_VERSION) return;
  const map = id => EXERCISE_ALIASES[id] || id;
  (data.programs || []).forEach(program => (program.sessions || []).forEach(session => {
    session.exerciseIds = [...new Set((session.exerciseIds || []).map(map))];
    if (session.plan) session.plan = Object.fromEntries(Object.entries(session.plan).map(([id, plan]) => [map(id), plan]));
  }));
  (data.sessionLogs || []).forEach(log => (log.exercises || []).forEach(ex => { ex.exerciseId = map(ex.exerciseId); }));
  data.exerciseDb = EXERCISE_DB_VERSION;
  DB.saveData(data);
}

function translateExerciseValue(category, value) {
  return i18n.translateValue(category, value);
}

function getSessionTypeLabel(type) {
  return translateExerciseValue("type", type) || type || "";
}

function getExerciseMeta(exercise) {
  return {
    type: translateExerciseValue("type", exercise?.type),
    muscleFocus: translateExerciseValue("muscle_focus", exercise?.muscle_focus),
    musclePortion: exercise?.muscle_portion ? muscleName(exercise.muscle_portion, i18n.getLanguage()) : "",
    contractionType: translateExerciseValue("contraction_type", exercise?.contraction_type),
    equipment: translateExerciseValue("equipment", exercise?.equipment),
    difficulty: translateExerciseValue("difficulty", exercise?.difficulty)
  };
}

function buildExerciseSearchText(exercise) {
  const meta = getExerciseMeta(exercise);
  return normalizeText([
    exercise?.id,
    exercise?.name,
    getExerciseName(exercise),
    exercise?.type,
    meta.type,
    exercise?.muscle_focus,
    meta.muscleFocus,
    exercise?.muscle_portion,
    meta.musclePortion,
    exercise?.name_fr,
    primaryMusclesLabel(exercise, "fr"),
    primaryMusclesLabel(exercise, "en"),
    exercise?.contraction_type,
    meta.contractionType,
    exercise?.equipment,
    meta.equipment,
    exercise?.difficulty,
    meta.difficulty
  ].filter(Boolean).join(" "));
}

function updateSyncBadge() {
  const badge = $("#sync-badge");
  if (!badge) return;
  badge.textContent = state.user ? t("syncCloud") : t("syncLocal");
}

function applyStaticTranslations() {
  document.title = t("appTitle");

  $all("[data-i18n]").forEach(node => {
    node.textContent = t(node.dataset.i18n);
  });

  $all("[data-i18n-placeholder]").forEach(node => {
    node.placeholder = t(node.dataset.i18nPlaceholder);
  });

  $all("[data-i18n-aria]").forEach(node => {
    node.setAttribute("aria-label", t(node.dataset.i18nAria));
  });

  $all("[data-i18n-title]").forEach(node => {
    node.title = t(node.dataset.i18nTitle);
  });

  updateSyncBadge();
}

/** « À faire » : visible seulement s'il reste quelque chose à faire */
function watchTodo() {
  const card = $("#todo-card");
  if (!card) return;
  const update = () => card.classList.toggle("hidden", !card.querySelector(".todo-row:not(.hidden)"));
  new MutationObserver(update).observe(card, { subtree: true, attributes: true, attributeFilter: ["class"] });
  update();
}

/** Copie du code sur le téléphone (sw.js) : l'appli s'ouvre sans tout retélécharger.
    Pas sur le PC de test (sauf ?sw=1) ni dans l'appli Android, déjà installée. */
function registerCodeCache() {
  if (!("serviceWorker" in navigator)) return;
  const local = /^(localhost|127\.0\.0\.1|10\.|192\.168\.)/.test(location.hostname) || !!window.Capacitor;
  if (local && !new URLSearchParams(location.search).has("sw")) return;
  const v = new URL(import.meta.url).searchParams.get("v") || "0";
  const go = () => navigator.serviceWorker.register(`./sw.js?v=${v}`, { scope: "./" }).catch(() => {});
  if (document.readyState === "complete") go();
  else window.addEventListener("load", go, { once: true });
}

function init() {
  registerCodeCache();
  watchTodo();
  applyStaticTranslations();
  bindGlobalEvents();
  // mode nuit : choix gardé sur l'appareil ; les graphiques se redessinent aux bonnes couleurs
  applyTheme();
  document.addEventListener("click", event => {
    const choice = event.target.closest("[data-theme-set]");
    if (choice) applyTheme(choice.dataset.themeSet);
  });
  onThemeChange(() => { if (state.activeView === "progress") renderProgress(); });
  DB.onSaveState = onSaveState;
  // un enregistrement raté repart dès que le réseau revient
  window.addEventListener("online", () => DB.sendPending());
  // retour dans l'appli (gardée ouverte en arrière-plan) et passage de minuit : nouveau jour, nouvelle pesée
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") onReturn(); });
  window.addEventListener("focus", onReturn);
  window.addEventListener("pageshow", onReturn);
  setInterval(refreshDay, 30000);
  showLoading(true);
  reloadIfNewVersion({ starting: true });

  Auth.onAuthStateChanged(async firebaseUser => {
    if (firebaseUser) {
      await loadApp(firebaseUser);
      return;
    }

    state.user = null;
    state.profile = null;
    state.programs = [];
    state.exercises = [];
    state.sessionLogs = [];
    state.weightLog = [];
    state.workout = null;
    DB.stopListening();
    Health.stop();
    unmountNutrition();
    unmountPotes();
    resetPotesView();
    Social.reset();
    showLoading(false);
    updateSyncBadge();
    closeProfileDrawer();
    $("#app-screen").classList.add("hidden");
    $("#auth-screen").classList.remove("hidden");
  });
}

function bindGlobalEvents() {
  $("#google-signin-btn").addEventListener("click", handleGoogleSignIn);
$("#email-signin-btn").addEventListener("click", handleEmailSignIn);
  $("#email-signup-btn").addEventListener("click", handleEmailSignUp);
  $("#forgot-password-btn").addEventListener("click", async () => {
    const email = $("#auth-email-input").value.trim();
    if (!email) { showToast(t("resetNeedEmail")); $("#auth-email-input").focus(); return; }
    try { await Auth.resetPassword(email); showToast(t("resetSent")); }
    catch { showToast(t("resetError")); }
  });

  $("#profile-btn").addEventListener("click", openProfileDrawer);
  $("#drawer-close-btn").addEventListener("click", closeProfileDrawer);
  $("#drawer-back-btn").addEventListener("click", () => showDrawerPage("home"));
  $all("#profile-drawer [data-drawer-go]").forEach(button => button.addEventListener("click", () => showDrawerPage(button.dataset.drawerGo)));
  $("#drawer-overlay").addEventListener("click", closeProfileDrawer);
  $("#drawer-logout-btn").addEventListener("click", () => { closeProfileDrawer(); handleLogout(); });
  $("#drawer-language-btn").addEventListener("click", () => openModal("modal-language"));
  setProfileSource(() => state.profile);
  // appli Android : notifications (carte de séance, repos, rappels)
  $("#drawer-notifs-btn")?.classList.toggle("hidden", !Phone.available());
  $("#drawer-notifs-btn")?.addEventListener("click", () => { closeProfileDrawer(); Phone.openSettings(); });
  Phone.onAction(onPhoneAction);
  Phone.onOpen(onPhoneOpen);
  $("#drawer-reprange-btn")?.addEventListener("click", () => {
    closeProfileDrawer();
    openRepRange({ profile: state.profile, save: patch => (state.profile = DB.updateProfile(patch)), onDone: showToast });
  });
  $("#drawer-progress-btn").addEventListener("click", () => { closeProfileDrawer(); setView("progress"); });
  // partie Potes et avatar
  $("#drawer-potes-btn").addEventListener("click", () => { closeProfileDrawer(); setView("potes"); });
  // la boutique est dans la barre du bas (elle s'ouvre par-dessus la page)
  // la fenêtre du héros laisse la barre du bas : « Boutique » y ouvre l'onglet, les autres boutons la ferment
  $("#nav-shop-btn").addEventListener("click", () => {
    const tab = document.querySelector(".tl-sheet.hx [data-hx-tab=\"shop\"]");
    if (tab) tab.click();
    else openMyCharacterWindow("shop");
  });
  // « Arène » : le héros part vers le jeu 3D (dépôt à part) dans le lien, et reste gardé dans le compte (rpg.arena)
  $("#nav-arena-btn").addEventListener("click", () => {
    if (!state.user) return;
    const code = arenaCode();
    keepArena(code);
    const a = document.createElement("a");
    a.href = `${ARENA_SITE}#tla=${code}`; a.target = "_blank"; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
  });
  $all("[data-plan-create]").forEach(button => button.addEventListener("click", openCreateMenu));
  $("#drawer-morpho-btn").addEventListener("click", () => { closeProfileDrawer(); openMorphoScan(); });
  $("#drawer-idea-btn").addEventListener("click", () => { closeProfileDrawer(); if (state.user) openIdeaBox({ uid: state.user.id }); });
  $("#drawer-backups-btn").addEventListener("click", () => { closeProfileDrawer(); if (state.user) openBackups({ onDone: () => showToast(t("backupRestored")) }); });
  $("#drawer-health-btn").addEventListener("click", () => { closeProfileDrawer(); if (state.user) Health.open(); });
  // le logo ramène à l'accueil (la séance en cours reste accessible par son bandeau)
  $("#topbar-home").addEventListener("click", () => { closeProfileDrawer(); setView("home"); });
  // code cadeau : tours de la Roue des cadeaux (js/gift-wheel.js)
  $("#drawer-code-btn").addEventListener("click", () => { closeProfileDrawer(); openWheel({ onChange: () => { renderMyAvatar(); if (state.activeView === "home") renderHome(); } }); });
  $("#drawer-bilan-btn").addEventListener("click", () => { closeProfileDrawer(); openWeeklyBilan(); });
  $("#drawer-perso-btn").addEventListener("click", () => { closeProfileDrawer(); openMyCharacter(); });
  $("#drawer-planning-btn").addEventListener("click", () => { closeProfileDrawer(); openPlanningSheet(); });
  Plans.onChange(() => { if (state.activeView === "home") renderHomeExtras(); });
  Plans.onBonus = () => { if (state.activeView === "home") renderHome(); };
  $("#drawer-quests-btn").addEventListener("click", () => { closeProfileDrawer(); openQuests({ onChange: () => renderHomeExtras() }); });
  $("#drawer-advent-btn").addEventListener("click", () => { closeProfileDrawer(); openAdvent({ onChange: () => renderHomeExtras() }); });
  // « Nouveau » : seulement sur les nouveautés pas encore ouvertes
  $all("#profile-drawer [data-new]").forEach(button => button.addEventListener("click", () => {
    try { localStorage.setItem(`tl-menu-seen-${button.dataset.new}`, "1"); } catch { /* stockage indisponible */ }
  }));
  $("#drawer-trophies-btn").addEventListener("click", () => { closeProfileDrawer(); openTrophies({ onChange: () => Social.queuePublish() }); });
  setQuestGoal(() => Social.weeklyGoal || 3);
  // une pièce débloquée : la réserve affichée sur la carte flamme suit
  Shop.onChange(() => renderStreak());
  // le personnage (corps entier) : visage, couleurs, équipement, apparence
  ["#drawer-avatar", "#drawer-avatar-link"].forEach(sel => $(sel).addEventListener("click", () => {
    closeProfileDrawer();
    openMyCharacterWindow();
  }));
  bindPotes($("#view-potes"));
  setupPotesBridge();
  mountBell($("#bell-btn"));
  watchLive();
  bindHomeLine($("#potes-line"));
  $("#programs-list").addEventListener("click", event => {
    if (event.target.closest("[data-groups-go]")) { event.stopPropagation(); goToGroups(); return; }
    const share = event.target.closest("[data-share-program]");
    const update = event.target.closest("[data-program-update]");
    if (share) { event.stopPropagation(); openProgramShare(share.dataset.shareProgram); }
    if (update) { event.stopPropagation(); openProgramPreview(update.dataset.programUpdate); }
  }, true);
  Social.onChange(onSocialChange);
  // bonus d'une séance de groupe : la réserve de points de l'accueil suit
  Groups.onBonus = () => { if (state.activeView === "home") renderHome(); };
  $("#drawer-about-btn").addEventListener("click", toggleDrawerAbout);
  $("#drawer-exercisedb-btn").addEventListener("click", toggleDrawerExerciseDB);
  $("#progress-back-btn").addEventListener("click", () => setView("home"));

  $all(".drawer-tab").forEach(tab => {
    tab.addEventListener("click", () => switchAboutTab(tab.dataset.aboutTab));
  });
  $("#lang-fr").addEventListener("click", () => {
    i18n.setLanguage("fr");
    closeModal("modal-language");
    updateUILanguage();
    showToast(t("languageActivated"));
  });
  $("#lang-en").addEventListener("click", () => {
    i18n.setLanguage("en");
    closeModal("modal-language");
    updateUILanguage();
    showToast(t("languageActivated"));
  });

  $("#perf-card").addEventListener("click", event => {
    if (event.target.closest("[data-open-wizard]")) openWizard();
  });
  $("#drawer-wizard-btn").addEventListener("click", () => { closeProfileDrawer(); openWizard(); });
  $("#drawer-notion-btn").addEventListener("click", () => { closeProfileDrawer(); openNotion(); });
  $("#drawer-intro-btn").addEventListener("click", () => { closeProfileDrawer(); openIntroFlow({ replay: true }); });

  $("#perf-card").addEventListener("change", event => {
    if (event.target.id !== "perf-program") return;
    setPerfProgramId(event.target.value);
    renderPerfCard();
  });

  // Progression : trois catégories (Poids · Entraînement · Exercices), flèches du clavier entre les onglets
  const progTabs = $all("[data-prog-tab]");
  progTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => setProgressTab(tab.dataset.progTab));
    tab.addEventListener("keydown", event => {
      const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const next = progTabs[(index + step + progTabs.length) % progTabs.length];
      setProgressTab(next.dataset.progTab);
      next.focus();
    });
  });
  $all("[data-ex-chart]").forEach(btn => btn.addEventListener("click", () => {
    progressExChart = btn.dataset.exChart;
    renderProgressCharts();
  }));

  $("#open-launcher-btn").addEventListener("click", openLauncher);
  $("#open-planning-btn").addEventListener("click", () => openPlanningSheet());
  $("#open-weight-btn").addEventListener("click", openWeightModal);
  $("#hero-start-btn").addEventListener("click", startHeroSession);
  $("#recent-more-btn").addEventListener("click", () => { state.showAllSessions = !state.showAllSessions; renderRecentSessions(); });
  $("#streak-pill").addEventListener("click", () => openMyCharacter());
  $("#streak-card").addEventListener("click", event => {
    if (event.target.closest("[data-streak-save]")) saveStreakWeight();
    if (event.target.closest("[data-streak-edit]")) { state.streakEditing = true; renderStreak(); focusField("#streak-input"); }
    if (event.target.closest("[data-streak-cancel]")) { state.streakEditing = false; renderStreak(); }
    if (event.target.closest("[data-kcal-save]")) saveKcal();
    if (event.target.closest("[data-kcal-edit]")) { state.kcalEditing = true; renderStreak(); focusField("#kcal-input"); }
    if (event.target.closest("[data-kcal-cancel]")) { state.kcalEditing = false; renderStreak(); }
    if (event.target.closest("[data-open-health]")) Health.open();
    if (event.target.closest("[data-streak-history]")) openWeightModal();
    if (event.target.closest("[data-open-shop]")) openMyCharacterWindow("shop");
    if (event.target.closest("[data-open-perso]")) openMyCharacter();
    handleMealClick(event, () => { state.kcalEditing = false; renderStreak(); });
    if (event.target.closest("[data-sleep-edit]")) { state.sleepEditing = true; renderStreak(); focusField("#sleep-input"); }
    const tileBtn = event.target.closest("[data-tile]");
    if (tileBtn) {
      const key = tileBtn.dataset.tile;
      if (key === "steps") Health.open();
      else {
        const was = { weight: state.streakEditing, kcal: state.kcalEditing, sleep: state.sleepEditing }[key];
        state.streakEditing = key === "weight" ? !was : false;
        state.kcalEditing = key === "kcal" ? !was : false;
        state.sleepEditing = key === "sleep" ? !was : false;
        renderStreak();
        if (!was) focusField({ weight: "#streak-input", kcal: "#kcal-input", sleep: "#sleep-input" }[key]);
      }
    }
    if (event.target.closest("[data-sleep-cancel]")) { state.sleepEditing = false; renderStreak(); }
    if (event.target.closest("[data-sleep-save]")) saveSleep();
  });
  $("#streak-card").addEventListener("keydown", event => {
    if (event.key === "Enter" && event.target.id === "streak-input") saveStreakWeight();
    if (event.key === "Enter" && event.target.id === "kcal-input") saveKcal();
    if (event.key === "Enter" && event.target.id === "sleep-input") saveSleep();
    if (event.key === "Escape" && (state.streakEditing || state.kcalEditing || state.sleepEditing)) { state.streakEditing = state.kcalEditing = state.sleepEditing = false; renderStreak(); }
  });
  $("#save-weight-btn").addEventListener("click", saveWeight);
  $("#open-export-btn").addEventListener("click", () => { closeProfileDrawer(); openModal("modal-export"); loadLib("xlsx").catch(() => {}); });
  $("#export-perf-btn").addEventListener("click", () => { closeModal("modal-export"); exportPerfExcel(); });
  $("#export-programs-btn").addEventListener("click", () => { closeModal("modal-export"); exportProgramsExcel(); });
  $("#export-gmail-btn").addEventListener("click", () => { closeModal("modal-export"); exportAndSendGmail(); });
  $("#export-json-btn").addEventListener("click", () => { closeModal("modal-export"); exportData(); });
  $("#import-file-input").addEventListener("change", handleImportFile);
  $("#save-program-btn").addEventListener("click", createProgram);

  const backProgramsButton = $("#back-programs-btn");
  if (backProgramsButton) backProgramsButton.addEventListener("click", () => setView("programs"));

  const addProgramSessionButton = $("#add-prog-session-btn");
  if (addProgramSessionButton) addProgramSessionButton.addEventListener("click", () => openModal("modal-add-prog-session"));

  const saveProgramSessionButton = $("#save-prog-session-btn");
  if (saveProgramSessionButton) saveProgramSessionButton.addEventListener("click", saveProgSession);

  const deleteProgramButton = $("#delete-program-btn");
  if (deleteProgramButton) deleteProgramButton.addEventListener("click", deleteCurrentProgram);

  const searchManageExercises = $("#search-manage-exercises");
  if (searchManageExercises) searchManageExercises.addEventListener("input", renderManageExercisesList);

  $("#launch-free-btn").addEventListener("click", launchFreeWorkout);
  $("#launch-program-btn").addEventListener("click", launchProgramWorkout);
  $("#program-select").addEventListener("change", renderProgramSessionOptions);
  $("#launcher-add-program-btn").addEventListener("click", launcherAddProgram);
  $("#launcher-add-session-btn").addEventListener("click", launcherAddSession);

  $all(".launcher-tab").forEach(button => {
    button.addEventListener("click", () => switchLauncherTab(button.dataset.launcherTab));
  });

  // chaque nouvelle recherche ou filtre repart des 30 premiers résultats
  const resetExerciseList = () => { state.exerciseLimit = EXERCISE_PAGE; renderExerciseList(); };
  $("#exercise-search").addEventListener("input", resetExerciseList);
  ["#filter-type", "#filter-portion", "#filter-contraction"].forEach(sel => $(sel).addEventListener("change", () => { state.exerciseLimit = EXERCISE_PAGE; }));
  $("#filter-muscle").addEventListener("change", () => { state.exerciseLimit = EXERCISE_PAGE; });
  $("#filters-toggle").addEventListener("click", () => {
    const panel = $("#ex-filters");
    panel.hidden = !panel.hidden;
    $("#filters-toggle").setAttribute("aria-expanded", String(!panel.hidden));
  });
  // carte du corps : toucher un muscle filtre la liste, le retoucher l'enlève
  const pickZone = key => {
    state.bodyZone = state.bodyZone === key ? null : key;
    resetExerciseList();
    // sur téléphone la liste est sous la carte : on descend jusqu'au muscle choisi et ses exercices
    const list = $("#exercise-list");
    if (state.bodyZone && list.getBoundingClientRect().top > window.innerHeight - 160) {
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      $("#body-zone-bar").scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
    }
  };
  $("#body-map").addEventListener("click", event => {
    const zone = event.target.closest("[data-zone]");
    if (zone) pickZone(zone.dataset.zone);
  });
  $("#body-map").addEventListener("keydown", event => {
    const zone = event.target.closest("[data-zone]");
    if (!zone || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    pickZone(zone.dataset.zone);
  });
  $("#body-zone-clear").addEventListener("click", () => pickZone(null));
  $("#filters-reset").addEventListener("click", () => {
    state.bodyZone = null;
    ["#filter-type", "#filter-muscle", "#filter-portion", "#filter-contraction"].forEach(sel => { $(sel).value = ""; });
    renderExerciseFilters();
    resetExerciseList();
  });
  $("#exercise-more-btn").addEventListener("click", () => { state.exerciseLimit += EXERCISE_PAGE; renderExerciseList(); });
  $("#exercise-list").addEventListener("click", event => {
    const row = event.target.closest("[data-details-id]");
    if (row) showExerciseDetails(row.dataset.detailsId);
  });
  $("#filter-type").addEventListener("change", renderExerciseList);
  $("#filter-muscle").addEventListener("change", () => {
    updatePortionFilter();
    renderExerciseList();
  });
  $("#filter-portion").addEventListener("change", renderExerciseList);
  $("#filter-contraction").addEventListener("change", renderExerciseList);

  $("#next-btn").addEventListener("click", handleNext);
  $("#skip-open-btn").addEventListener("click", () => openModal("modal-skip"));
  $("#skip-set-btn").addEventListener("click", () => {
    closeModal("modal-skip");
    skipSetFlow();
  });
  $("#skip-exercise-btn").addEventListener("click", () => {
    closeModal("modal-skip");
    skipExerciseFlow();
  });
  $("#similar-btn").addEventListener("click", () => openExercisePicker("replace"));
  $("#details-btn").addEventListener("click", openExerciseDetails);
  $("#stop-workout-btn").addEventListener("click", () => {
    const anyDone = state.workout?.blocks.some(block => block.sets.some(set => set.status === "done"));
    $("#finish-save-btn").classList.toggle("hidden", !anyDone);
    $("#confirm-stop-btn").textContent = t(anyDone ? "abandonWorkout" : "quitWorkout");
    openModal("modal-stop");
  });
  $("#confirm-stop-btn").addEventListener("click", stopWorkout);
  $("#workout-map-btn").addEventListener("click", openSessionMap);
  $("#workout-save-btn").addEventListener("click", event => {
    if (!state.workout) return;
    saveWorkoutToAccount();
    const btn = event.currentTarget;
    btn.classList.add("is-saved");
    setTimeout(() => btn.classList.remove("is-saved"), 1600);
    showToast(t("workoutSaved"));
  });
  // ce qu'on tape avant de valider la série est gardé aussi
  let draftTimer = null;
  ["#guided-reps-input", "#guided-weight-input"].forEach(selector => $(selector).addEventListener("input", () => {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(persistWorkout, 400);
  }));
  $("#guided-weight-input").addEventListener("input", renderWorkoutTools);
  // la page passe en arrière-plan (autre appli, écran verrouillé) : dernière copie sur le téléphone
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") persistWorkout(); else tickRest(); });
  window.addEventListener("focus", tickRest);
  window.addEventListener("pageshow", tickRest);
  document.addEventListener("click", event => {
    const go = event.target.closest("[data-view-go]");
    if (go) setView(go.dataset.viewGo);
  });
  $("#finish-save-btn").addEventListener("click", () => {
    closeModal("modal-stop");
    const anyDone = state.workout?.blocks.some(block => block.sets.some(set => set.status === "done"));
    if (anyDone) askBeforeFinish(() => finishWorkout()); else stopWorkout();
  });
  $("#view-workout").addEventListener("click", event => {
    const btn = event.target.closest("[data-step-for]");
    // après un appui long, le clic qui suit ne compte pas une fois de plus
    if (btn && !btn.dataset.held) stepInput(btn.dataset.stepFor, Number(btn.dataset.step));
    if (btn) delete btn.dataset.held;
  });
  // garder le doigt sur + ou − : la valeur défile
  let holdTimer = null, holdRepeat = null;
  const stopHold = () => { clearTimeout(holdTimer); clearInterval(holdRepeat); holdTimer = holdRepeat = null; };
  document.addEventListener("pointerdown", event => {
    const btn = event.target.closest("[data-step-for]");
    if (!btn) return;
    stopHold();
    holdTimer = setTimeout(() => {
      btn.dataset.held = "1";
      holdRepeat = setInterval(() => stepInput(btn.dataset.stepFor, Number(btn.dataset.step)), 110);
    }, 450);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(type => document.addEventListener(type, event => { if (type !== "pointerleave" || event.target.closest?.("[data-step-for]")) stopHold(); }, true));
  // Échap ferme la petite fenêtre ouverte (comme les grandes)
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || document.querySelector(".tl-sheet, .recap")) return;
    const open = [...document.querySelectorAll(".modal:not(.hidden)")].pop();
    if (open && !open.classList.contains("wz-modal")) closeModal(open);
  });
  $("#rest-skip-btn").addEventListener("click", stopRest);
  // « Revenir » à la série d'avant ; « mouvement propre ? » en fin d'exercice (js/progression.js)
  $("#set-undo-btn")?.addEventListener("click", goBackSet);
  $all("[data-form-set]").forEach(button => button.addEventListener("click", () => onFormSet(button.dataset.formSet)));
  // pendant la saisie : jauge de difficulté (série et séries secondaires), séries secondaires
  const guided = $("#view-workout .guided-card");
  guided?.addEventListener("input", event => {
    if (event.target.id === "guided-reps-input") { renderMainGauge(); return; }
    onBonusInput(event);
  });
  guided?.addEventListener("pointerdown", event => {
    const bar = event.target.closest("[data-gauge-bar]");
    if (bar) startGaugeDrag(event, bar);
  });
  guided?.addEventListener("keydown", event => {
    const bar = event.target.closest("[data-gauge-bar]");
    if (bar) gaugeKey(event, bar);
  });
  guided?.addEventListener("click", event => {
    if (event.target.closest("#bonus-toggle, #bonus-more")) { addBonus(); return; }
    if (event.target.closest("#bonus-remove")) { removeBonus(); return; }
    const del = event.target.closest("[data-bonus-del]");
    if (del) removeBonus(Number(del.dataset.bonusDel));
  });
  $("#rest-add-btn").addEventListener("click", () => addRest(30));
  document.addEventListener("click", event => {
    const btn = event.target.closest("[data-weight-period]");
    if (!btn) return;
    try { localStorage.setItem("tl-weight-period", btn.dataset.weightPeriod); } catch { /* stockage indisponible */ }
    renderWeightProgress();
  });

  $all("[data-view]").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelector(".tl-sheet.hx [data-sheet-close]")?.click();
      setView(button.dataset.view);
    });
  });
  // hauteur de la barre du bas : la fenêtre du héros s'arrête juste au-dessus
  const bottomNav = $(".bottom-nav");
  if (bottomNav && "ResizeObserver" in window) new ResizeObserver(() => document.documentElement.style.setProperty("--nav-h", `${bottomNav.offsetHeight}px`)).observe(bottomNav);
  // pendant la séance : la barre du bas grandit (repos, série à noter) → la page garde la place de la voir en entier
  const dock = $(".guided-dock");
  if (dock && "ResizeObserver" in window) new ResizeObserver(() => { if (dock.offsetHeight) document.documentElement.style.setProperty("--dock-h", `${dock.offsetHeight}px`); }).observe(dock);

  $all("[data-close]").forEach(button => {
    button.addEventListener("click", () => closeModal(button.dataset.close));
  });

  // clic sur le fond : ferme la fenêtre, sauf la création de programme (trop facile de tout perdre)
  document.addEventListener("click", event => {
    if (event.target.classList.contains("modal") && !event.target.classList.contains("wz-modal")) {
      closeModal(event.target);
    }
  });

  // ExerciseDB API key & sync
  const exercisedbKeyInput = $("#exercisedb-api-key");
  if (exercisedbKeyInput) {
    exercisedbKeyInput.value = ExerciseDBAPI.getApiKey();
    exercisedbKeyInput.addEventListener("change", () => {
      ExerciseDBAPI.setApiKey(exercisedbKeyInput.value);
      showToast(t("apiKeySaved"));
    });
  }

  const syncBtn = $("#exercisedb-sync-btn");
  if (syncBtn) syncBtn.addEventListener("click", syncExerciseDB);

  const clearBtn = $("#exercisedb-clear-btn");
  if (clearBtn) clearBtn.addEventListener("click", () => {
    ExerciseDBAPI.clearCache();
    state.exercises.forEach(ex => { delete ex.gifUrl; });
    updateExerciseDBStatus();
    showToast(t("exercisedbCacheCleared"));
  });

  updateExerciseDBStatus();
}

function showAuthError(message) {
  const node = $("#auth-error");
  node.textContent = message;
  node.classList.remove("hidden");
}

async function handleGoogleSignIn() {
  try {
    showLoading(true);
    await Auth.signInWithGoogle();
  } catch (error) {
    showLoading(false);
    showAuthError(error.message || t("authError"));
  }
}

async function handleEmailSignIn() {
  const email = $("#auth-email-input").value.trim();
  const password = $("#auth-password-input").value;
  if (!email || !password) { showAuthError(t("emailRequired")); return; }
  try {
    showLoading(true);
    await Auth.signInWithEmail(email, password);
  } catch (error) {
    showLoading(false);
    showAuthError(error.message || t("authError"));
  }
}

async function handleEmailSignUp() {
  const email = $("#auth-email-input").value.trim();
  const password = $("#auth-password-input").value;
  if (!email || !password) { showAuthError(t("emailRequired")); return; }
  if (password.length < 6) { showAuthError(t("passwordTooShort")); return; }
  try {
    showLoading(true);
    await Auth.signUpWithEmail(email, password);
  } catch (error) {
    showLoading(false);
    showAuthError(error.message || t("authError"));
  }
}

async function handleLogout() {
  stopRest();
  state.workout = null;
  Phone.signOut();
  await Auth.signOut();
}

let drawerLayer = null;
/** Le menu : « Nouveau » s'efface une fois l'élément ouvert ; le calendrier de l'Avent seulement en décembre */
function refreshDrawerBadges() {
  $all("#profile-drawer [data-new]").forEach(button => {
    let seen = false;
    try { seen = !!localStorage.getItem(`tl-menu-seen-${button.dataset.new}`); } catch { /* stockage indisponible */ }
    button.querySelector(".drawer-new")?.classList.toggle("hidden", seen);
  });
  $("#drawer-advent-btn")?.classList.toggle("hidden", !adventOpen());
  // un thème du menu dit « Nouveau » tant qu'une de ses nouveautés n'a pas été ouverte
  $all("#profile-drawer [data-drawer-go]").forEach(button => {
    const page = $(`#profile-drawer [data-drawer-page="${button.dataset.drawerGo}"]`);
    const fresh = [...(page?.querySelectorAll("[data-new]") || [])].some(item => !item.classList.contains("hidden") && !item.querySelector(".drawer-new")?.classList.contains("hidden"));
    button.querySelector(".drawer-new")?.classList.toggle("hidden", !fresh);
  });
}

/* Menu : l'accueil montre les thèmes (Moi, Suivi, Programmes, Mes données, Réglages),
   chaque thème ouvre sa page ; la flèche ou le geste retour ramène aux thèmes */
let drawerPage = "home";
function showDrawerPage(page = "home", { focus = true } = {}) {
  const from = drawerPage;
  drawerPage = page;
  const home = page === "home";
  $all("#profile-drawer [data-drawer-page]").forEach(node => node.classList.toggle("hidden", node.dataset.drawerPage !== page));
  const title = $("#drawer-title");
  title.dataset.i18n = home ? "profile" : $(`#profile-drawer [data-drawer-go="${page}"]`)?.dataset.title || "profile";
  title.textContent = t(title.dataset.i18n);
  $("#drawer-back-btn").classList.toggle("hidden", home);
  $("#profile-drawer").scrollTop = 0;
  if (!focus) return;
  const target = home ? $(`#profile-drawer [data-drawer-go="${from}"]`) : $(`#profile-drawer [data-drawer-page="${page}"] .drawer-menu-item:not(.hidden)`);
  target?.focus({ preventScroll: true });
}
function onDrawerBack() {
  // dans une page : le retour ramène aux thèmes, le menu reste ouvert
  if (drawerPage !== "home") { showDrawerPage("home"); drawerLayer = openLayer(onDrawerBack); return; }
  closeProfileDrawer({ fromBack: true });
}

function openProfileDrawer() {
  refreshDrawerBadges();
  const rr = $("#drawer-reprange-value");
  if (rr) { $("#drawer-reprange-label").textContent = px("setting"); rr.textContent = repRangeLabel(state.profile); }
  showDrawerPage("home", { focus: false });
  drawerLayer?.done();
  drawerLayer = openLayer(onDrawerBack);
  $("#profile-drawer").inert = false;
  $("#profile-drawer").removeAttribute("aria-hidden");
  $("#drawer-overlay").classList.remove("hidden");
  requestAnimationFrame(() => {
    $("#drawer-overlay").classList.add("open");
    $("#profile-drawer").classList.add("open");
  });
}

function closeProfileDrawer({ fromBack = false } = {}) {
  if (!fromBack) drawerLayer?.done();
  drawerLayer = null;
  $("#drawer-overlay").classList.remove("open");
  $("#profile-drawer").classList.remove("open");
  $("#profile-drawer").inert = true;
  $("#profile-drawer").setAttribute("aria-hidden", "true");
  setTimeout(() => $("#drawer-overlay").classList.add("hidden"), 300);
}

function toggleDrawerAbout() {
  const section = $("#drawer-about-section");
  section.classList.toggle("hidden");
  if (!section.classList.contains("hidden")) {
    renderAboutCurrentStats();
  }
}

function toggleDrawerExerciseDB() {
  const section = $("#drawer-exercisedb-section");
  if (section) {
    section.classList.toggle("hidden");
    if (!section.classList.contains("hidden")) {
      updateExerciseDBStatus();
      const keyInput = $("#exercisedb-api-key");
      if (keyInput) keyInput.value = ExerciseDBAPI.getApiKey();
    }
  }
}

function switchAboutTab(tab) {
  $all(".drawer-tab").forEach(btn => btn.classList.toggle("active", btn.dataset.aboutTab === tab));
  $("#about-tab-current").classList.toggle("hidden", tab !== "current");
  $("#about-tab-radar").classList.toggle("hidden", tab !== "radar");
  if (tab === "current") renderAboutCurrentStats();
  if (tab === "radar") renderRadarChart();
}

function renderAboutCurrentStats() {
  const totalSessions = state.sessionLogs.length;
  const totalVolume = state.sessionLogs.reduce((sum, log) => {
    return sum + (log.exercises || []).reduce((exSum, ex) => {
      return exSum + (ex.sets || []).filter(s => s.status === "done").reduce((sSum, s) => sSum + (s.reps || 0) * (s.weight || 0), 0);
    }, 0);
  }, 0);
  const lastWeight = state.weightLog.length ? state.weightLog[state.weightLog.length - 1].weight + " kg" : "-";

  $("#about-current-stats").innerHTML = `
    <div class="stat-box"><div class="stat-value">${totalSessions}</div><div class="stat-label">${t("sessionsCompleted")}</div></div>
    <div class="stat-box"><div class="stat-value">${Math.round(totalVolume / 1000)}t</div><div class="stat-label">${t("totalVolumeStat")}</div></div>
    <div class="stat-box"><div class="stat-value">${lastWeight}</div><div class="stat-label">${t("weightLabel")}</div></div>
    <div class="stat-box"><div class="stat-value">${state.exercises.length}</div><div class="stat-label">${t("exercisesLabel")}</div></div>
  `;

  const topExercises = {};
  for (const log of state.sessionLogs) {
    for (const ex of (log.exercises || [])) {
      const maxW = Math.max(...(ex.sets || []).filter(s => s.status === "done").map(s => s.weight || 0), 0);
      const name = exerciseNameById(ex.exerciseId) || ex.exerciseName || ex.exerciseId;
      topExercises[name] = Math.max(topExercises[name] || 0, maxW);
    }
  }
  const topList = Object.entries(topExercises).sort((a, b) => b[1] - a[1]).slice(0, 5);
  $("#about-top-exercises").innerHTML = topList.length ? `
    <div class="drawer-section-title" style="font-size:16px; margin-top:12px;">${t("topExercises")}</div>
    ${topList.map(([name, w]) => `
      <div class="about-top-item">
        <span class="about-top-name">${name}</span>
        <span class="about-top-weight">${w} kg</span>
      </div>
    `).join("")}
  ` : "";
}

function computeMuscleGroupScores() {
  const groups = {};
  for (const log of state.sessionLogs) {
    for (const ex of (log.exercises || [])) {
      const exercise = state.exercises.find(e => e.id === ex.exerciseId);
      const muscle = exercise?.muscle_focus || ex.muscleFocus || "other";
      if (!groups[muscle]) groups[muscle] = { volume: 0, maxWeight: 0, sessions: 0 };
      const doneSets = (ex.sets || []).filter(s => s.status === "done");
      if (doneSets.length === 0) continue;
      groups[muscle].sessions++;
      groups[muscle].maxWeight = Math.max(groups[muscle].maxWeight, ...doneSets.map(s => s.weight || 0));
      groups[muscle].volume += doneSets.reduce((sum, s) => sum + (s.reps || 0) * (s.weight || 0), 0);
    }
  }

  const maxVolume = Math.max(...Object.values(groups).map(g => g.volume), 1);
  const result = {};
  for (const [muscle, data] of Object.entries(groups)) {
    result[muscle] = Math.min(100, Math.round((data.volume / maxVolume) * 100));
  }
  return result;
}

function scoreToRank(score) {
  if (score >= 90) return "S";
  if (score >= 70) return "A";
  if (score >= 50) return "B";
  if (score >= 30) return "C";
  if (score >= 15) return "D";
  return "E";
}

function renderRadarChart() {
  const scores = computeMuscleGroupScores();
  const muscles = Object.keys(scores);
  if (muscles.length === 0) {
    $("#radar-chart").parentElement.innerHTML = `<div class="card" style="text-align:center;padding:24px;"><div class="item-subtitle">${t("noPreviousSessions")}</div></div>`;
    $("#radar-legend").innerHTML = "";
    $("#radar-overall").innerHTML = "";
    return;
  }

  const labels = muscles.map(m => translateExerciseValue("muscle_focus", m) || m);
  const values = muscles.map(m => scores[m]);

  if (!window.Chart) { whenLib("chart", renderRadarChart); return; }
  const canvas = document.getElementById("radar-chart");
  const existingChart = Chart.getChart(canvas);
  if (existingChart) existingChart.destroy();

  new Chart(canvas.getContext("2d"), {
    type: "radar",
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: "rgba(122,132,80,0.3)",
        borderColor: "#7a8450",
        borderWidth: 2,
        pointBackgroundColor: "#ff7a00",
        pointBorderColor: "#ff7a00",
        pointRadius: 4
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        r: {
          min: 0,
          max: 100,
          ticks: { display: false, stepSize: 20 },
          grid: { color: "rgba(76,46,5,0.12)" },
          angleLines: { color: "rgba(76,46,5,0.12)" },
          pointLabels: { color: "#6b5232", font: { family: "Poppins", size: 11 } }
        }
      }
    }
  });

  $("#radar-legend").innerHTML = muscles.map((m, i) => {
    const rank = scoreToRank(values[i]);
    return `
      <div class="radar-legend-item">
        <span class="radar-legend-name">${labels[i]}</span>
        <span class="radar-legend-rank rank-${rank}">${rank}</span>
      </div>
    `;
  }).join("");

  const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const overallRank = scoreToRank(avg);
  $("#radar-overall").innerHTML = `
    <div class="radar-overall-rank rank-${overallRank}">${overallRank}</div>
    <div class="radar-overall-label">${t("overallRank")}</div>
  `;
}

async function loadApp(firebaseUser) {
  try {
    showLoading(true);
    await DB.initCloud(firebaseUser.uid);

    const migrated = await DB.migrateFromLocal();
    if (migrated) {
      showToast(t("localDataMigrated"));
    }

    const data = DB.getData();
    migrateExerciseIds(data);
    const profile = {
      ...(data.profile || {}),
      id: firebaseUser.uid,
      email: firebaseUser.email,
      name: firebaseUser.displayName || firebaseUser.email,
      photoURL: firebaseUser.photoURL || null,
      createdAt: data.profile?.createdAt || Date.now(),
      onboardingDone: data.profile?.onboardingDone || false,
      trainingProfile: data.profile?.trainingProfile || null,
      introSeen: data.profile?.introSeen || false
    };
    // on n'écrit au démarrage que si le profil a vraiment changé (une vieille fenêtre ne réécrit plus tout)
    if (JSON.stringify(profile) !== JSON.stringify(data.profile)) {
      data.profile = profile;
      DB.saveData(data);
    }
    if (DB.loadFailed) setTimeout(() => showToast(t("dataLoadFailed")), 600);

    state.user = { id: firebaseUser.uid, email: firebaseUser.email, name: firebaseUser.displayName };
    state.profile = DB.getProfile();
    state.programs = DB.getPrograms();
    state.exercises = DB.getExercises();
    state.sessionLogs = DB.getSessionLogs();
    state.weightLog = DB.getWeightLog();

    renderMyAvatar();
    $("#drawer-name").textContent = firebaseUser.displayName || "";
    $("#drawer-email").textContent = firebaseUser.email || "";
    const createdAt = data.profile?.createdAt;
    if (createdAt) {
      $("#drawer-since").textContent = `${t("memberSince")} ${formatDateForUi(createdAt)}`;
    }
    $("#auth-screen").classList.add("hidden");
    $("#app-screen").classList.remove("hidden");

    // L'API ExerciseDB gratuite ne renvoie plus que 25 exercices : on purge les GIF mal associés.
    // Les illustrations viennent désormais de free-exercise-db (voir utils.js).
    ExerciseDBAPI.clearCache();

    applyStaticTranslations();
    renderAll();
    // changements faits dans une autre fenêtre ou sur un autre appareil : repris en direct
    DB.listen(onRemoteData);
    // pas et kcal automatiques (Health Connect, Raccourci iPhone)
    Health.start(firebaseUser.uid, refreshHealth);
    // une sauvegarde par jour, une fois l'appli bien ouverte
    setTimeout(() => dailyBackup(firebaseUser.uid), 8000);
    // partie Potes : chargée à côté, sans retarder l'appli ; une erreur la laisse simplement de côté
    Social.load(firebaseUser.uid);

    const resumed = resumeSavedWorkout();
    if (notionReturn) {
      const back = notionReturn;
      notionReturn = null;
      if (back.ok) {
        DB.setNotion(back.connection);
        showToast(t("notionConnected"));
      }
      if (!state.profile?.onboardingDone) state.profile = DB.updateProfile({ onboardingDone: true });
      setTimeout(() => openNotion(back.ok ? "" : back.error), 300);
    } else if (resumed) {
      // une séance pas finie a été reprise (ou proposée) : rien d'autre à l'ouverture
    } else if (!state.sessionLogs.length && !state.programs.length && !state.profile?.onboardingDone) {
      // première connexion : présentation de l'appli, puis création du programme
      maybeShowPatchNotes({ firstVisit: true });
      setTimeout(() => (state.profile?.introSeen ? openWizard() : openIntroFlow()), 450);
    } else {
      const streak = computeStreak(state.weightLog);
      if (streak.atRisk) setTimeout(() => showToast(t("streakRisk", { count: streak.current })), 900);
      // nouveautés de la mise à jour, une seule fois
      setTimeout(() => maybeShowPatchNotes(), 600);
    }
  } catch (error) {
    showAuthError(`${t("loadErrorPrefix")}: ${error.message}`);
  } finally {
    showLoading(false);
  }
}

/** Données changées ailleurs (autre fenêtre, autre appareil) : on se remet à jour sans rien perdre */
function onRemoteData(kind) {
  state.profile = DB.getProfile();
  state.programs = DB.getPrograms();
  state.exercises = DB.getExercises();
  state.sessionLogs = DB.getSessionLogs();
  state.weightLog = DB.getWeightLog();
  const view = state.activeView;
  if (view === "home") renderHome();
  else renderStreak();
  if (view === "programs") { renderPrograms(); renderRecentSessions(); }
  if (view === "program-detail") {
    const program = state.programs.find(item => item.id === state.currentProgramId);
    if (program) renderProgSessions(program);
  }
  if (view === "progress") renderProgress();
  if (kind === "main" || kind === "days") Social.queuePublish();
  if (kind === "main") Duels.push();
}

/** Pas ou kcal reçus : la carte suit, sans effacer ce qui est en train d'être tapé */
function refreshHealth() {
  if (!state.user) return;
  // le cœur arrive dans les séances, les activités d'ailleurs sous l'historique
  state.sessionLogs = DB.getSessionLogs();
  if (state.activeView === "programs") renderRecentSessions();
  const typing = document.activeElement;
  if (typing?.matches?.("#streak-input, #kcal-input, #sleep-input") && typing.value) return;
  renderStreak();
}

/** Enregistrement impossible : on le dit (une seule fois), et on réessaie au retour du réseau */
let saveWarned = false;
function onSaveState(stateName, error) {
  if (stateName === "ok") { if (saveWarned) showToast(t("dataSavedAgain")); saveWarned = false; return; }
  if (saveWarned) return;
  saveWarned = true;
  if (stateName === "blocked") showToast(t("dataLoadFailed"));
  else showToast(t("dataSaveFailed", { code: error?.code || "?" }));
}

function renderAll() {
  setView("home");
  renderHome();
  renderPrograms();
  renderExerciseFilters();
  renderExerciseList();
}

function setView(view) {
  if (view !== "workout" && isWorkoutMapOpen()) closeWorkoutMap({ silent: true });
  state.activeView = view;
  document.body.classList.toggle("in-workout", view === "workout");
  Awake.set(view === "workout");
  // chaque onglet s'ouvre en haut de page
  window.scrollTo(0, 0);

  $all(".view").forEach(node => node.classList.remove("active"));
  // Mon plan : Programmes, Exercices et Nutrition sont trois onglets du même bouton
  const navView = view === "exercises" || view === "program-detail" || view === "nutrition" ? "programs" : view;
  $all(".nav-btn").forEach(node => node.classList.toggle("active", node.dataset.view === navView));

  const activeNode = document.getElementById(`view-${view}`);
  if (activeNode) activeNode.classList.add("active");

  if (view === "home") renderHome();
  if (view === "programs") { renderPrograms(); renderRecentSessions(); }
  if (view === "exercises") renderExerciseList();
  if (view === "progress") renderProgress();
  if (view === "workout") renderWorkout();
  if (view === "nutrition") renderNutrition();
  if (view === "potes") mountPotes($("#view-potes"));
  else unmountPotes();
  renderWorkoutReturn();
}

/* ─── Séance en cours pendant qu'on regarde autre chose : un bandeau pour y revenir ─── */
function workoutInProgress() { return Boolean(state.workout && !isWorkoutComplete(state.workout)); }
function renderWorkoutReturn() {
  let bar = document.getElementById("workout-return");
  const show = workoutInProgress() && state.activeView !== "workout";
  if (!show) { bar?.remove(); return; }
  if (!bar) {
    bar = document.createElement("button");
    bar.type = "button";
    bar.id = "workout-return";
    bar.className = "workout-return";
    bar.addEventListener("click", () => { closeProfileDrawer(); setView("workout"); });
    document.body.appendChild(bar);
  }
  bar.innerHTML = `<span class="workout-return-dot" aria-hidden="true"></span><span class="workout-return-text"><b>${escapeHtml(t("workoutRunning"))}</b><small>${escapeHtml(state.workout.sessionName)}<span class="workout-return-rest">${state.restInterval ? escapeHtml(t("restLeft", { time: formatDuration(state.restRemaining * 1000) })) : ""}</span></small></span><span class="workout-return-go">${escapeHtml(t("workoutResume"))}</span>`;
}
/** Démarrer une autre séance alors qu'une est en cours : on retourne à celle en cours */
function returnToRunningWorkout() {
  if (!workoutInProgress()) return false;
  closeModal("modal-launcher");
  setView("workout");
  showToast(t("workoutAlreadyRunning"));
  return true;
}

/* ─── Changements de la dernière fois (exercice remplacé ou ajouté, séries en plus) : proposés ─── */
function offerLastChanges() {
  const workout = state.workout;
  if (!workout?.programId) return;
  const last = state.sessionLogs
    .filter(log => log.programId === workout.programId && log.sessionName === workout.sessionName)
    .sort((a, b) => (b.date || 0) - (a.date || 0))[0];
  const changes = sessionChanges(last);
  if (!changes.length) return;
  const nameOf = id => exerciseNameById(id) || id;
  const label = change => change.kind === "replaced" ? t("changeReplaced", { to: nameOf(change.exerciseId), from: nameOf(change.from) })
    : change.kind === "added" ? t("changeAdded", { name: nameOf(change.exerciseId) })
    : t(change.sets.some(set => set.kind === "drop") ? "changeDrops" : "changeSets", { count: change.sets.length, name: nameOf(change.exerciseId) });
  const { sheet, close } = openSheet({ small: true });
  sheet.innerHTML = `
    <div class="tl-sheet-inner lc-sheet">
      <div class="tl-sheet-head">
        <div><p class="tl-sheet-step">${escapeHtml(t("lastChangesKicker"))}</p><h2 id="tl-sheet-title" class="tl-sheet-title" tabindex="-1">${escapeHtml(t("lastChangesTitle"))}</h2></div>
        <button type="button" class="icon-btn" data-sheet-close aria-label="${escapeHtml(t("close"))}">✕</button>
      </div>
      <p class="pt-text">${escapeHtml(t("lastChangesText"))}</p>
      <ul class="lc-list">${changes.map((change, i) => `<li><label class="lc-item"><input type="checkbox" data-lc="${i}" checked><span>${escapeHtml(label(change))}</span></label></li>`).join("")}</ul>
      <div class="pt-leave-actions">
        <button type="button" class="btn btn-surface btn-block" data-lc-skip>${escapeHtml(t("lastChangesSkip"))}</button>
        <button type="button" class="btn btn-primary btn-block" data-lc-keep>${escapeHtml(t("lastChangesKeep"))}</button>
      </div>
    </div>`;
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.querySelector("[data-lc-skip]").addEventListener("click", () => close());
  sheet.querySelector("[data-lc-keep]").addEventListener("click", () => {
    const picked = changes.filter((_, i) => sheet.querySelector(`[data-lc="${i}"]`)?.checked);
    if (state.workout && picked.length) {
      applyChanges(state.workout, picked, state.exercises, state.sessionLogs);
      persistWorkout();
      renderWorkout();
      showToast(t("lastChangesApplied"));
    }
    close();
  });
}

/* ─── Partie Potes : branchements avec le reste de l'appli ─── */
/** Textes venus d'autres utilisateurs (programmes, exercices) : sans balises, avant d'entrer dans tes données */
function cleanForeign(value, max = 80) {
  return String(value ?? "").replace(/[<>"'`&]/g, "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
}
const SESSION_TYPES = ["push", "pull", "legs", "full", "other"];
const cleanList = list => (Array.isArray(list) ? list : []).map(item => cleanForeign(item, 30)).filter(Boolean).slice(0, 8);

/** Exercice venu d'un autre (communauté ou programme partagé) → exercice perso */
function foreignExercise(ex, extra) {
  return {
    id: `custom-${uid()}`,
    name: cleanForeign(ex.name, 60) || "exercice",
    name_fr: cleanForeign(ex.name, 60) || "exercice",
    type: SESSION_TYPES.includes(ex.type) ? ex.type : "other",
    muscle_focus: cleanForeign(ex.muscle_focus, 30) || "autre",
    muscle_portion: ex.muscle_portion ? cleanForeign(ex.muscle_portion, 30) : null,
    contraction_type: ex.contraction_type ? cleanForeign(ex.contraction_type, 30) : null,
    primary_muscles: cleanList(ex.primary_muscles),
    secondary_muscles: cleanList(ex.secondary_muscles),
    secondary_detail: [],
    equipment: cleanForeign(ex.equipment, 30) || "autre",
    difficulty: "intermediaire",
    bodyweight: !!ex.bodyweight,
    unilateral: false,
    description: cleanForeign(ex.description, 400),
    instructions: [],
    tips: [],
    img: null,
    similar_exercises: [],
    custom: true,
    createdAt: Date.now(),
    ...extra
  };
}

/** Séances d'un programme partagé → séances locales (exercices inconnus écartés, charges à régler) */
function sessionsFromShared(shared) {
  const idFor = {};
  for (const custom of shared.customs || []) {
    const tag = `${shared.id}:${custom.id}`;
    const existing = DB.getCustomExercises().find(ex => ex.sharedFrom === tag);
    idFor[custom.id] = (existing || DB.saveCustomExercise(foreignExercise(custom, { sharedFrom: tag }))).id;
  }
  state.exercises = DB.getExercises();
  const known = id => idFor[id] || (getExerciseById(id, state.exercises) ? id : null);
  return (shared.sessions || []).slice(0, 14).map(session => {
    const exerciseIds = [];
    const plan = {};
    for (const id of session.exerciseIds || []) {
      const real = known(id);
      if (!real || exerciseIds.includes(real)) continue;
      exerciseIds.push(real);
      const p = session.plan?.[id];
      if (p) plan[real] = {
        sets: Math.min(12, Math.max(1, Number(p.sets) || 3)),
        reps: Math.min(100, Math.max(1, Number(p.reps) || 10)),
        weight: 0,
        ...(Array.isArray(p.setList) ? { setList: p.setList.slice(0, 12).map(item => ({ reps: Number(item.reps) || 0, weight: 0, kind: ["warmup", "drop", "work"].includes(item.kind) ? item.kind : "work" })) } : {})
      };
    }
    return { id: uid(), name: cleanForeign(session.name, 40) || t("session"), type: SESSION_TYPES.includes(session.type) ? session.type : "other", exerciseIds, plan };
  });
}

function joinSharedProgram(shared) {
  const saved = { id: uid(), name: cleanForeign(shared.name) || t("program"), description: cleanForeign(shared.description, 300), createdAt: Date.now(), sessions: sessionsFromShared(shared) };
  DB.addProgram(saved);
  state.programs = DB.getPrograms();
  renderPrograms();
  return saved.id;
}

function updateProgramCopy(localId, shared) {
  const data = DB.getData();
  const program = data.programs.find(p => p.id === localId);
  if (!program) return;
  program.name = cleanForeign(shared.name) || program.name;
  program.description = cleanForeign(shared.description, 300);
  program.sessions = sessionsFromShared(shared);
  DB.saveData(data);
  state.programs = DB.getPrograms();
  state.programUpdates?.delete(localId);
  renderPrograms();
}

/** Mes chiffres du classement, calculés sur mes données (les mêmes que ceux publiés) */
function mySocialStats() {
  const month = monthKey(Date.now());
  return {
    sessions: weekSessions(state.sessionLogs).length,
    streak: computeStreak(state.weightLog).current,
    records: recordHistory(state.sessionLogs).filter(r => monthKey(r.date) === month).length
  };
}

function setupPotesBridge() {
  Object.assign(Bridge, {
    nameOf: id => exerciseNameById(id) || id,
    getPrograms: () => state.programs,
    getCustomExercises: () => DB.getCustomExercises(),
    translate: (category, value) => translateExerciseValue(category, value),
    sessionTypeLabel: type => getSessionTypeLabel(type),
    myStats: mySocialStats,
    programStats: localId => programStats(state.sessionLogs, localId),
    openFriend: openFriendPage,
    openSettings,
    openMyProfile: openMyProfileAsFriend,
    openProgram: openProgramPreview,
    goPotes: tab => { setView("potes"); if (tab) showPotesTab(tab); },
    openProgramDetail: localId => { if (state.programs.some(p => p.id === localId)) openProgramDetail(localId); },
    newProgram: then => openWizard({ afterCreate: then }),
    joinProgram: joinSharedProgram,
    updateProgramCopy,
    addCommunityExercise: ex => { DB.saveCustomExercise(foreignExercise(ex, { communityId: ex.id })); refreshExercises(); },
    refresh: () => { renderPrograms(); renderHome(); },
    getLogs: () => state.sessionLogs,
    openPlanning: () => openPlanningSheet(),
    startPlan: title => startByTitle(title),
    exercise: id => getExerciseById(id, state.exercises),
    findExercises: query => {
      const q = normalizeText(query);
      // ceux déjà faits d'abord
      const used = new Set(getUsedExerciseIds());
      return state.exercises.filter(e => normalizeText(getExerciseName(e)).includes(q) || normalizeText(e.name).includes(q))
        .sort((a, b) => used.has(b.id) - used.has(a.id)).slice(0, 12).map(e => ({ id: e.id, name: getExerciseName(e) }));
    },
    allExercises: () => state.exercises.map(e => ({ id: e.id, name: getExerciseName(e), bodyweight: !!e.bodyweight }))
  });
  // le résumé partagé : SEULEMENT ce que l'utilisateur a choisi de montrer
  Social.summaryProvider = () => buildSharedItems({
    share: Social.share,
    board: Social.board,
    weeklyGoal: Social.weeklyGoal,
    logs: state.sessionLogs,
    weightLog: state.weightLog,
    program: getNextSession()?.program || state.programs[0] || null,
    nutrition: DB.getNutrition(),
    sharedPrograms: SharedPrograms.publishedList(state.programs),
    nameOf: id => exerciseNameById(id) || id,
    hero: Social.share.hero ? heroSummary() : null,
    live: Social.share.live && workoutInProgress() ? { since: state.workout.startedAt || Date.now(), name: state.workout.sessionName } : null
  });
}

let socialSignature = "";
function onSocialChange() {
  renderMyAvatar();
  if (Social.loaded && !Social.error) autoGift().then(result => {
    if (!result) return;
    state.weightLog = DB.getWeightLog();
    renderHome();
    renderMyAvatar();
    if (result.adjusted?.level) showToast(t("giftHeroToast", { level: result.adjusted.level, n: result.looks || 0 }));
    else showToast(t("giftBackToast", { n: computeStreak(state.weightLog).current }));
  }).catch(() => {});
  // séances de groupe : écoutées dès qu'on est dans la partie Potes (bonus notés même hors de la page)
  if (Social.loaded && Social.joined) { Groups.start(); Plans.start(); Duels.start(); } else if (Social.loaded) { Groups.stop(); Plans.stop(); Duels.stop(); }
  if (Social.loaded && !Social.error && Social.avatar && !DB.getProfile()?.shopGranted) Shop.grantWorn(Social.avatar);
  if (state.activeView === "home") renderHomeLine($("#potes-line"));
  // perfs : si un pote a le droit de les voir, elles sont tenues à jour (rien n'est écrit sinon)
  if (Social.joined && Social.perfViewers.length) publishMyPerfs().catch(() => {});
  // nouveau personnage : reprend les couleurs de l'ancien avatar, puis le profil public suit
  if (Social.loaded && !Social.error) {
    if (migrateLook(Social.avatar) || restoreLook()) { renderMyAvatar(); if (state.activeView === "home") renderHome(); }
    if (Social.joined && Social.avatar?.v !== 3) syncProfileAvatar();
  }
  // programmes : étiquettes de partage seulement si elles ont changé
  const signature = JSON.stringify([Social.loaded, Social.joined, SharedPrograms.shares, SharedPrograms.joined, SharedPrograms.competing, Social.invitesIn.length]);
  if (signature !== socialSignature) {
    socialSignature = signature;
    renderPrograms();
    checkProgramUpdates();
    // page d'un programme ouverte : la carte « compétition » suit
    const open = state.activeView === "program-detail" && state.programs.find(item => item.id === state.currentProgramId);
    if (open) renderProgSessions(open);
  }
  // liens ouverts avant la connexion : traités une fois la partie Potes chargée
  if (Social.loaded && (potesLink.pote || potesLink.programme)) {
    const { pote, programme } = potesLink;
    potesLink.pote = potesLink.programme = null;
    if (pote && !Social.error) { setView("potes"); setInvite(pote); }
    if (programme) setTimeout(() => openProgramPreview(programme), pote ? 400 : 0);
  }
}

/** Programmes suivis : une nouvelle version chez l'auteur ? (vérifié une fois par ouverture) */
async function checkProgramUpdates() {
  if (!Social.joined) return;
  state.programUpdates = state.programUpdates || new Set();
  state.programChecked = state.programChecked || new Set();
  for (const [id, entry] of Object.entries(SharedPrograms.joined)) {
    if (state.programChecked.has(id)) continue;
    state.programChecked.add(id);
    const shared = await SharedPrograms.get(id);
    if (shared && shared.version > entry.version) { state.programUpdates.add(entry.localId); renderPrograms(); }
  }
}

/** Après une séance : records et objectif de la semaine pour les potes (si partagés), puis résumé à jour */
function shareSessionWithPotes(recap) {
  if (!Social.joined) return;
  for (const record of recap.records.slice(0, 5)) Social.postEvent("record", { name: String(record.name || "").slice(0, 60), weight: record.weight, gain: record.gain });
  const count = weekSessions(state.sessionLogs).length;
  if (count === Social.weeklyGoal) Social.postEvent("weekGoal", { count, goal: Social.weeklyGoal });
  Social.queuePublish();
  pushCompetitionStats();
  pushAllPerfs(sharedProgramExercises);
}

/** Exercices de mon exemplaire d'un programme en commun (pour les perfs du groupe) */
function sharedProgramExercises(shareId) {
  const localId = SharedPrograms.localIdOf(shareId);
  const program = state.programs.find(p => p.id === localId);
  return program ? (program.sessions || []).flatMap(s => s.exerciseIds || []) : null;
}

/** Compétitions de programmes partagés : mes chiffres (nombres seulement) à jour */
function pushCompetitionStats() {
  if (!Social.joined || !Object.keys(SharedPrograms.competing).length) return;
  SharedPrograms.pushStats(shareId => {
    const localId = SharedPrograms.localIdOf(shareId);
    return localId ? programStats(state.sessionLogs, localId) : null;
  }).catch(() => {});
}

/** Avatar dans le bouton profil et le tiroir ; la lettre du nom tant qu'il n'y a pas d'avatar */
function renderMyAvatar() {
  {
    // gros plan sur la tête du personnage
    $("#profile-btn").classList.add("has-avatar");
    $("#drawer-avatar").classList.add("has-avatar");
    $("#profile-btn").innerHTML = headHtml(38);
    $("#drawer-avatar").innerHTML = headHtml(84);
    warmHero();
    $("#drawer-avatar-link").textContent = i18n.getLanguage() === "en" ? "My hero" : "Mon héros";
    return;
  }
  const avatar = Social.avatar;
  const initial = String(state.user?.name || state.user?.email || "t").slice(0, 1);
  const btn = $("#profile-btn");
  const drawerAvatar = $("#drawer-avatar");
  btn.classList.toggle("has-avatar", !!avatar);
  drawerAvatar.classList.toggle("has-avatar", !!avatar);
  btn.setAttribute("aria-label", t("profile"));
  if (avatar) {
    btn.innerHTML = avatarSvg(avatar, { size: 38 });
    drawerAvatar.innerHTML = avatarSvg(avatar, { size: 84 });
  } else {
    btn.textContent = initial;
    drawerAvatar.textContent = initial;
  }
  $("#drawer-avatar-link").textContent = t(avatar ? "avatarEdit" : "avatarCreate");
  const pseudo = $("#drawer-pseudo");
  pseudo.classList.toggle("hidden", !Social.joined);
  pseudo.textContent = Social.joined ? t("potesPseudo", { name: Social.username }) : "";
}

function renderNutrition() {
  mountNutrition($("#nutrition-root"), {
    load: () => DB.getNutrition(),
    save: profile => DB.saveNutrition(profile),
    getLatestWeight: () => {
      const last = state.weightLog[state.weightLog.length - 1];
      return last ? last.weight : null;
    }
  });
}

// ─── Performances moyennes (par programme) ──────────────
const PERF_PROGRAM_KEY = "tracklift_perf_program";

function getPerfProgramId() {
  try { return localStorage.getItem(PERF_PROGRAM_KEY) || ""; } catch { return ""; }
}

function setPerfProgramId(id) {
  try { localStorage.setItem(PERF_PROGRAM_KEY, id); } catch { /* stockage indisponible */ }
}

// Les séances récentes portent leur programId ; les plus anciennes sont rattachées par le nom de séance.
function logBelongsToProgram(log, program) {
  if (log.programId) return log.programId === program.id;
  const target = normalizeText(log.sessionName);
  return (program.sessions || []).some(session => normalizeText(session.name) === target);
}

/** une séance compte dans les statistiques à partir de 3 séries faites (pas les essais ni les abandons) */
function countsInStats(log) {
  return (log.exercises || []).reduce((n, ex) => n + (ex.sets || []).filter(set => set.status === "done").length, 0) >= 3;
}

function computePerformance(logs) {
  logs = logs.filter(countsInStats);
  if (!logs.length) return null;
  let doneSets = 0, totalSets = 0, totalReps = 0, loadSum = 0, loadCount = 0, durationSum = 0, durationCount = 0;

  const perSession = logs.map(log => {
    let volume = 0, sets = 0;
    (log.exercises || []).forEach(exercise => (exercise.sets || []).forEach(set => {
      totalSets++;
      if (set.status !== "done") return;
      const reps = Number(set.reps) || 0;
      const weight = Number(set.weight) || 0;
      sets++;
      totalReps += reps;
      volume += reps * weight;
      if (weight > 0) { loadSum += weight; loadCount++; }
    }));
    doneSets += sets;
    if ((log.durationMs || 0) > 60000) { durationSum += log.durationMs; durationCount++; }
    return { date: log.date, volume, sets, name: log.sessionName };
  }).sort((a, b) => a.date - b.date);

  const n = perSession.length;
  const weeks = Math.max(1, (Date.now() - perSession[0].date) / (7 * 864e5));
  const avg = list => list.reduce((sum, item) => sum + item.volume, 0) / Math.max(1, list.length);
  const third = Math.max(1, Math.floor(n / 3));
  const firstAvg = avg(perSession.slice(0, third));
  const progression = n >= 4 && firstAvg > 0 ? (avg(perSession.slice(-third)) - firstAvg) / firstAvg * 100 : null;

  return {
    sessions: n,
    perWeek: n / weeks,
    avgDurationMs: durationCount ? durationSum / durationCount : null,
    avgVolume: avg(perSession),
    avgSets: doneSets / n,
    avgLoad: loadCount ? loadSum / loadCount : null,
    avgReps: doneSets ? totalReps / doneSets : null,
    completion: totalSets ? doneSets / totalSets : null,
    progression,
    series: perSession.slice(-12)
  };
}

function formatNumber(value, digits = 0) {
  return Number(value).toLocaleString(i18n.getLocale(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function perfSparkline(series) {
  if (series.length < 2) return "";
  const W = 300, H = 56, gap = 3;
  const max = Math.max(...series.map(item => item.volume), 1);
  const barW = (W - gap * (series.length - 1)) / series.length;
  const bars = series.map((item, index) => {
    const h = Math.max(3, item.volume / max * (H - 4));
    const x = index * (barW + gap);
    const label = `${formatDateForUi(item.date)} · ${item.name} · ${formatNumber(item.volume)} kg`;
    return `<rect class="perf-bar${index === series.length - 1 ? " perf-bar-last" : ""}" x="${x.toFixed(1)}" y="${(H - h).toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="3"><title>${escapeHtml(label)}</title></rect>`;
  }).join("");
  return `<svg class="perf-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${t("perfTrend", { count: series.length })}">${bars}</svg>`;
}

function renderPerfCard() {
  const container = $("#perf-card");
  if (!container) return;

  let programId = getPerfProgramId();
  const program = state.programs.find(item => item.id === programId);
  if (!program) programId = "";
  const logs = program ? state.sessionLogs.filter(log => logBelongsToProgram(log, program)) : state.sessionLogs;
  const perf = computePerformance(logs);
  const levelLabel = state.profile?.trainingProfile?.levelLabel || "";

  const options = [`<option value="">${t("perfAllPrograms")}</option>`]
    .concat(state.programs.map(item => `<option value="${escapeHtml(item.id)}" ${item.id === programId ? "selected" : ""}>${escapeHtml(item.name)}</option>`))
    .join("");

  const head = `
    <div class="perf-head">
      <div>
        <div class="perf-title">${t("perfTitle")}</div>
        <div class="perf-sub">${perf ? t("perfSessionsCount", { count: perf.sessions }) : t("perfAverages")}</div>
        ${levelLabel ? `<span class="level-chip">${t("levelChip", { level: levelLabel })}</span>` : ""}
      </div>
      <select id="perf-program" class="perf-select" aria-label="${t("program")}">${options}</select>
    </div>`;

  if (!perf) {
    const hasPrograms = state.programs.length > 0;
    container.innerHTML = `${head}
      <div class="perf-empty">${hasPrograms ? t("perfNoData") : t("perfStartIntro")}</div>
      <div class="perf-cta">
        <button class="btn ${hasPrograms ? "btn-ghost" : "btn-primary"} btn-sm" data-open-wizard>${hasPrograms ? t("wizardRedo") : t("wizardStart")}</button>
      </div>`;
    return;
  }

  const dash = "—";
  const tiles = [
    { label: t("perfPerWeek"), value: formatNumber(perf.perWeek, 1), unit: "" },
    { label: t("perfDuration"), value: perf.avgDurationMs ? formatNumber(perf.avgDurationMs / 60000) : dash, unit: perf.avgDurationMs ? "min" : "" },
    { label: t("perfVolume"), value: formatNumber(perf.avgVolume), unit: "kg" },
    { label: t("perfCompletion"), value: perf.completion !== null ? formatNumber(perf.completion * 100) : dash, unit: perf.completion !== null ? "%" : "" }
  ];

  let progressHtml = "";
  if (perf.progression !== null) {
    const up = perf.progression >= 0;
    progressHtml = `<span class="perf-progress ${up ? "up" : "down"}">${up ? "▲" : "▼"} ${up ? "+" : ""}${formatNumber(perf.progression)} %</span>`;
  }

  container.innerHTML = `
    ${head}
    <div class="perf-grid">
      ${tiles.map(tile => `
        <div class="perf-tile">
          <div class="perf-value">${tile.value}${tile.unit ? `<small>${tile.unit}</small>` : ""}</div>
          <div class="perf-label">${tile.label}</div>
        </div>`).join("")}
    </div>
    ${perf.series.length >= 2 ? `
    <div class="perf-trend">
      <div class="perf-trend-head">
        <span>${t("perfTrend", { count: perf.series.length })}</span>
        ${progressHtml ? `<span class="perf-trend-right">${t("perfProgress")} ${progressHtml}</span>` : ""}
      </div>
      ${perfSparkline(perf.series)}
    </div>` : ""}
  `;
}

function openWizard({ afterCreate } = {}) {
  const last = state.weightLog[state.weightLog.length - 1];
  openProgramWizard({
    exercises: state.exercises,
    nameOf: getExerciseName,
    bodyweight: last ? last.weight : "",
    createExercise: (name, done) => openCustomExercise({ name, onCreated: done }),
    onNotion: () => setTimeout(() => openNotion(), 50),
    // brouillon propre à chaque compte (un téléphone peut servir à plusieurs personnes)
    draftKey: state.user ? `tl-wizard-draft-${state.user.id}` : null,
    showDetails: exerciseId => {
      const detailsModal = $("#modal-details");
      if (detailsModal) detailsModal.style.zIndex = "60";
      showExerciseDetails(exerciseId);
    },
    onCreate: (generated, answers) => {
      const program = {
        id: uid(),
        name: generated.name,
        description: generated.description,
        createdAt: Date.now(),
        generated: true,
        sessions: generated.sessions.map(session => ({ id: uid(), ...session }))
      };
      DB.addProgram(program);
      state.profile = DB.updateProfile({ onboardingDone: true, trainingProfile: answers });
      state.programs = DB.getPrograms();
      // le poids saisi dans le questionnaire allume la flamme du jour
      const bodyweight = Number(answers.bodyweight);
      if (bodyweight >= 20 && bodyweight <= 300 && !computeStreak(state.weightLog).doneToday) logWeight(bodyweight, { silent: true });
      setPerfProgramId(program.id);
      renderHome();
      renderPrograms();
      showToast(t("wizardCreated"));
      // créé depuis « mettre un programme en commun » : on enchaîne sur la mise en commun
      if (afterCreate) setTimeout(() => afterCreate(program.id), 300);
    },
    onDismiss: () => {
      if (!state.profile?.onboardingDone) state.profile = DB.updateProfile({ onboardingDone: true });
    }
  });
}

// ─── Exercices personnels ───────────────────────────────
function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
}

function refreshExercises() {
  state.exercises = DB.getExercises();
  state.programs = DB.getPrograms();
  renderExerciseFilters();
  renderExerciseList();
}

/** opts: { exercise (à modifier), name (pré-rempli), onCreated(exercise) } */
function openCustomExercise(opts = {}) {
  openCustomExerciseForm({
    exercise: opts.exercise || null,
    name: opts.name || "",
    lang: i18n.getLanguage(),
    t,
    translate: translateExerciseValue,
    onSave: exercise => {
      DB.saveCustomExercise(exercise);
      refreshExercises();
      showToast(t("customSaved"));
      const details = $("#modal-details");
      if (opts.exercise && details && !details.classList.contains("hidden")) renderExerciseDetails(exercise);
      opts.onCreated && opts.onCreated(exercise);
    },
    onDelete: exercise => {
      DB.deleteCustomExercise(exercise.id);
      refreshExercises();
      closeModal("modal-details");
      if (state.currentProgramId) {
        const program = state.programs.find(item => item.id === state.currentProgramId);
        if (program) renderProgSessions(program);
      }
      showToast(t("customDeleted"));
    }
  });
}

/** Présentation de l'appli ; « Créer mon programme » ou « Passer » enchaînent sur le questionnaire */
function openIntroFlow({ replay = false } = {}) {
  openIntro({
    onFinish: result => {
      state.profile = DB.updateProfile({ introSeen: true });
      if (result === "start" || (result === "skip" && !replay && !state.programs.length)) setTimeout(openWizard, 150);
      else if (!state.profile?.onboardingDone) state.profile = DB.updateProfile({ onboardingDone: true });
    }
  });
}

/* Fenêtre du héros ; tab : "hero", "stats", "look" (apparence), "shop" (boutique) ou "path" (voie) */
/* Mon plan : un seul bouton « Créer », qui mène vers programme, séance, exercice, nutrition, import */
function openCreateMenu() {
  openCreate({
    programs: state.programs,
    community: Social.joined,
    act: {
      wizard: () => openWizard(),
      empty: () => openModal("modal-create-program"),
      session: programId => { state.currentProgramId = programId; openModal("modal-add-prog-session"); },
      exercise: () => openCustomExercise(),
      community: () => openCommunity(),
      nutrition: () => setView("nutrition"),
      notion: () => openNotion(),
      excel: () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".xlsx,.xls";
        input.addEventListener("change", handleImportFile);
        input.click();
      }
    }
  });
}

function openMyCharacterWindow(tab = "hero") {
  openHero({ tab, onChange: () => { renderMyAvatar(); if (state.activeView === "home") renderHome(); } });
}

/* Mon héros : niveau, classe, points à répartir, équipement (points spé) */
function openMyCharacter() { openMyCharacterWindow("hero"); }

/* Bilan de la semaine : comparaison avec la semaine d'avant, conseils, choix appli / e-mail */
function openWeeklyBilan() {
  // nom actuel de l'exercice, dans la langue de l'appli
  const logs = state.sessionLogs.map(log => ({ ...log, exercises: (log.exercises || []).map(ex => {
    const exercise = getExerciseById(ex.exerciseId, state.exercises);
    return exercise ? { ...ex, exerciseName: getExerciseName(exercise) } : ex;
  }) }));
  openBilan({
    logs,
    profile: state.profile,
    email: state.user?.email || "",
    saveProfile: patch => (state.profile = DB.updateProfile(patch)),
    onSeen: () => { if (state.activeView === "home") renderBilanLine($("#bilan-line"), { logs: state.sessionLogs, profile: state.profile, onOpen: openWeeklyBilan }); },
    onChange: () => { if (state.activeView === "home") renderBilanLine($("#bilan-line"), { logs: state.sessionLogs, profile: state.profile, onOpen: openWeeklyBilan }); }
  });
}

/* Scan morpho : module chargé seulement quand on l'ouvre (il ne ralentit pas le démarrage) */
async function openMorphoScan() {
  try {
    const { openMorpho } = await import("./morpho.js?v=20261229a");
    openMorpho({
      load: () => DB.getMorpho(),
      save: result => DB.saveMorpho(result),
      prefill: morphoPrefill(),
      exercise: id => {
        const exercise = getExerciseById(id, state.exercises);
        if (!exercise) return null;
        const image = loadExerciseImage(exercise, "start");
        return { name: getExerciseName(exercise), image: image.urls[0] || "", fallback: image.fallback };
      },
      showDetails: id => {
        const detailsModal = $("#modal-details");
        if (detailsModal) detailsModal.style.zIndex = "60";
        showExerciseDetails(id);
      }
    });
  } catch (err) {
    console.error("[Morpho] ouverture", err);
    showToast(t("morphoLoadError"));
  }
}

/* taille et sexe déjà donnés dans Nutrition : le scan les reprend */
function morphoPrefill() {
  const nutrition = DB.getNutrition();
  if (!nutrition?.s?.quizDone) return {};
  const height = Math.round(Number(nutrition.f?.height));
  return {
    heightCm: height >= 120 && height <= 230 ? height : undefined,
    sex: nutrition.s.sex === "f" ? "female" : "male"
  };
}

function openNotion(error = "") {
  openNotionImport({
    exercises: state.exercises,
    nameOf: getExerciseName,
    existingIds: new Set(state.sessionLogs.map(log => log.id)),
    connection: DB.getNotion(),
    saveConnection: connection => DB.setNotion(connection),
    error,
    onImport: logs => {
      DB.addSessionLogs(logs);
      state.sessionLogs = DB.getSessionLogs();
      renderHome();
      showToast(t("importSuccess", { count: logs.length }));
    },
    onCreateProgram: createProgramFromNotion
  });
}

/** Programme lu dans Notion : crée les exercices perso manquants puis le programme */
function createProgramFromNotion({ program, customs }) {
  const idFor = {};
  for (const item of customs) {
    const existing = DB.getCustomExercises().find(ex => normalizeText(ex.name).replace(/[^a-z0-9]+/g, " ").trim() === item.key);
    const exercise = existing || DB.saveCustomExercise({
      id: `custom-${uid()}`,
      name: item.name,
      name_fr: item.name,
      type: item.type || "other",
      muscle_focus: "autre",
      muscle_portion: null,
      contraction_type: null,
      primary_muscles: [],
      secondary_muscles: [],
      secondary_detail: [],
      equipment: "autre",
      difficulty: "intermediaire",
      bodyweight: false,
      unilateral: false,
      description: "Importé de Notion",
      instructions: [],
      tips: [],
      img: null,
      similar_exercises: [],
      custom: true,
      source: "notion",
      createdAt: Date.now()
    });
    idFor[`custom:${item.key}`] = exercise.id;
  }
  const sessions = program.sessions.map(session => {
    const plan = {};
    const exerciseIds = session.exerciseIds.map(id => {
      const realId = idFor[id] || id;
      plan[realId] = session.plan[id];
      return realId;
    });
    return { id: uid(), name: session.name, type: session.type, exerciseIds, plan };
  });
  const saved = { id: uid(), name: program.name, description: program.description, createdAt: Date.now(), source: "notion", sessions };
  DB.addProgram(saved);
  state.exercises = DB.getExercises();
  state.programs = DB.getPrograms();
  if (!state.profile?.onboardingDone) state.profile = DB.updateProfile({ onboardingDone: true });
  setPerfProgramId(saved.id);
  renderAll();
  showToast(t("notionProgramCreated", { name: saved.name }));
}

/** Prochaine séance du programme en cours : celle qui suit la dernière faite */
function getNextSession() {
  const lastProgramLog = state.sessionLogs.find(log => log.programId && state.programs.some(p => p.id === log.programId));
  const program = state.programs.find(p => p.id === lastProgramLog?.programId) || state.programs.find(p => (p.sessions || []).some(s => s.exerciseIds?.length));
  const sessions = (program?.sessions || []).filter(s => s.exerciseIds?.length);
  if (!program || !sessions.length) return null;
  const lastIndex = lastProgramLog ? sessions.findIndex(s => s.name === lastProgramLog.sessionName) : -1;
  return { program, session: sessions[(lastIndex + 1) % sessions.length] };
}

/** La séance prévue aujourd'hui dans le planning (pas encore passée), sinon null */
function todayPlan() {
  const item = nextItem();
  return item && item.day === localDayKey() ? item : null;
}

/** Démarre la séance du programme qui porte ce nom (sinon le choix d'une séance) */
function startByTitle(title) {
  const name = String(title || "").trim().toLowerCase();
  for (const program of state.programs) {
    const session = (program.sessions || []).find(s => String(s.name || "").trim().toLowerCase() === name && s.exerciseIds?.length);
    if (session) { state.currentProgramId = program.id; launchSpecificProgSession(session.id); return; }
  }
  openLauncher();
}

function renderHero() {
  const next = getNextSession();
  const plan = todayPlan();
  const title = $("#hero-title"), sub = $("#hero-subtitle");
  $("#hero-card").classList.toggle("has-next", !!(next || plan));
  $("#hero-card").classList.toggle("has-plan", !!plan);
  if (plan) {
    title.textContent = plan.title;
    sub.textContent = t("heroPlanned", { time: plan.time }) + whoOf(plan);
  } else if (next) {
    title.textContent = next.session.name;
    sub.textContent = t("nextSessionMeta", { count: next.session.exerciseIds.length });
  } else {
    title.textContent = t("newSession");
    sub.textContent = t("guideModeSubtitle");
  }
}

function startHeroSession() {
  const plan = todayPlan();
  if (plan) { startByTitle(plan.title); return; }
  const next = getNextSession();
  if (!next) { openLauncher(); return; }
  state.currentProgramId = next.program.id;
  launchSpecificProgSession(next.session.id);
}

function renderHome() {
  Phone.refresh();
  const displayName = String(state.profile?.name || "").trim() || t("athlete");
  $("#home-title").textContent = t("homeGreeting", { name: displayName });

  renderStreak();
  renderHomeExtras();
  renderHomeLine($("#potes-line"));
  renderPersoLine($("#perso-line"), { onOpen: openMyCharacter });
  renderBilanLine($("#bilan-line"), { logs: state.sessionLogs, profile: state.profile, onOpen: openWeeklyBilan });

  renderRecentSessions();
}

/** Séances précédentes (en bas de Mon plan · Programmes) : 3 dernières, le reste derrière « voir tout » */
/* Course, vélo… venus de Santé Connect (Android) : montrés sous les séances, gardés sur le téléphone */
const ACTIVITY_NAMES = {
  fr: { 8: "Vélo", 9: "Vélo d'appartement", 11: "Boxe", 16: "Danse", 25: "Elliptique", 36: "Fractionné", 37: "Randonnée", 44: "Arts martiaux", 48: "Pilates", 53: "Aviron", 54: "Rameur", 56: "Course", 57: "Course sur tapis", 64: "Foot", 5: "Basket", 68: "Escaliers", 71: "Étirements", 73: "Natation", 74: "Natation", 76: "Tennis", 79: "Marche", 83: "Yoga", 13: "Callisthénie", 10: "Bootcamp", 70: "Muscu", 81: "Haltérophilie" },
  en: { 8: "Cycling", 9: "Indoor cycling", 11: "Boxing", 16: "Dancing", 25: "Elliptical", 36: "HIIT", 37: "Hiking", 44: "Martial arts", 48: "Pilates", 53: "Rowing", 54: "Rowing machine", 56: "Running", 57: "Treadmill", 64: "Football", 5: "Basketball", 68: "Stairs", 71: "Stretching", 73: "Swimming", 74: "Swimming", 76: "Tennis", 79: "Walking", 83: "Yoga", 13: "Calisthenics", 10: "Bootcamp", 70: "Strength", 81: "Weightlifting" }
};
const ACTIVITY_APPS = { "com.sec.android.app.shealth": "Samsung Health", "com.google.android.apps.fitness": "Google Fit", "com.strava": "Strava", "com.garmin.android.apps.connectmobile": "Garmin", "com.fitbit.FitbitMobile": "Fitbit", "com.huawei.health": "Huawei Santé", "com.xiaomi.wearable": "Mi Fitness", "com.mi.health": "Mi Fitness", "com.nike.plusgps": "Nike Run Club", "com.adidas.app": "adidas Running", "com.polar.beat": "Polar", "com.withings.wiscale2": "Withings" };
/** « 45 min », « 1 h 05 » */
function activityLength(ms) {
  const min = Math.max(1, Math.round(ms / 60000));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`;
}
function renderOtherActivities() {
  const box = $("#other-activities");
  if (!box) return;
  const list = Health.activities().slice(0, state.showAllSessions ? 20 : 4);
  box.classList.toggle("hidden", !list.length);
  if (!list.length) return;
  const names = ACTIVITY_NAMES[i18n.getLanguage() === "en" ? "en" : "fr"];
  $("#other-activities-list").innerHTML = `<p class="small-meta">${escapeHtml(t("otherActivitiesHint"))}</p>` + list.map(item => {
    const name = String(item.title || "").trim() || names[item.type] || (i18n.getLanguage() === "en" ? "Activity" : "Activité");
    const app = ACTIVITY_APPS[item.app] || "";
    return `<div class="session-item session-item-other">
      <div class="item-title">${escapeHtml(name)}</div>
      <div class="item-subtitle">${formatDateForUi(item.start)} · ${activityLength(item.end - item.start)}${app ? ` · ${escapeHtml(app)}` : ""}</div>
    </div>`;
  }).join("");
}

function renderRecentSessions() {
  const recent = state.sessionLogs.slice(0, state.showAllSessions ? 20 : 3);
  const moreBtn = $("#recent-more-btn");
  moreBtn.classList.toggle("hidden", state.sessionLogs.length <= 3);
  moreBtn.textContent = t(state.showAllSessions ? "seeLess" : "seeAll");
  $("#recent-sessions-list").innerHTML = recent.length ? recent.map(log => {
    const completedSets = (log.exercises || []).reduce((total, exercise) => {
      return total + (exercise.sets || []).filter(set => set.status === "done").length;
    }, 0);

    const exerciseDetails = (log.exercises || []).map(ex => {
      const doneSets = (ex.sets || []).filter(s => s.status === "done");
      const maxWeight = doneSets.length ? Math.max(...doneSets.map(s => s.weight || 0)) : 0;
      const totalSets = doneSets.length;
      const bestReps = doneSets.length ? doneSets.reduce((best, s) => (s.weight || 0) >= maxWeight ? s.reps : best, 0) : 0;
      const name = exerciseNameById(ex.exerciseId) || ex.exerciseName || ex.exerciseId;
      return { name, maxWeight, totalSets, bestReps };
    }).filter(ex => ex.totalSets > 0);

    const exerciseListHtml = `
      <div class="session-exercise-details hidden" data-details-for="${log.id}">
        ${exerciseDetails.map(ex => `
          <div class="session-exercise-row">
            <span class="session-exercise-name">${escapeHtml(ex.name)}</span>
            <span class="session-exercise-stats">${ex.totalSets}×${ex.bestReps}${ex.maxWeight ? ` · ${ex.maxWeight} kg` : ""}</span>
          </div>
        `).join("")}
        <button type="button" class="btn btn-surface btn-sm session-edit" data-edit-log="${log.id}">${escapeHtml(t("editSession"))}</button>
        <button type="button" class="btn btn-surface btn-sm session-edit" data-share-log="${log.id}">${escapeHtml(t("shareSession"))}</button>
        <button type="button" class="text-danger-btn session-delete" data-delete-log="${log.id}">${escapeHtml(t("deleteSession"))}</button>
      </div>
    `;

    return `
      <div class="session-item" data-toggle-details="${log.id}" style="cursor:pointer;">
        <div class="session-item-head">
          <div>
            <div class="item-title">${escapeHtml(log.sessionName)}</div>
            <div class="item-subtitle">${formatDateForUi(log.date)} · ${getSessionTypeLabel(log.type)}</div>
            <div class="small-meta">${t("validatedSetsCount", { count: completedSets })} · ${formatDuration(log.durationMs || 0)}${log.hr?.avg ? ` · ♥ ${Number(log.hr.avg)} bpm` : ""}</div>
          </div>
          <button class="btn btn-ghost btn-sm" data-repeat="${log.id}">${t("replay")}</button>
        </div>
        ${exerciseListHtml}
      </div>
    `;
  }).join("") : `<div class="card">${t("noPreviousSessions")}</div>`;
  renderOtherActivities();

  $all("[data-toggle-details]").forEach(item => {
    item.addEventListener("click", (e) => {
      if (e.target.closest("[data-repeat], [data-delete-log], [data-edit-log], [data-share-log]")) return;
      const details = item.querySelector("[data-details-for]");
      if (details) details.classList.toggle("hidden");
    });
  });

  $all("[data-repeat]").forEach(button => {
    button.addEventListener("click", () => repeatWorkout(button.dataset.repeat));
  });
  $all("[data-share-log]").forEach(button => {
    button.addEventListener("click", () => { const log = state.sessionLogs.find(item => item.id === button.dataset.shareLog); if (log) shareSession(log); });
  });

  // séance passée : corriger une série, en ajouter une oubliée
  $all("[data-edit-log]").forEach(button => {
    button.addEventListener("click", () => {
      const log = state.sessionLogs.find(item => item.id === button.dataset.editLog);
      if (!log) return;
      openLogEditor({
        log,
        title: log.sessionName,
        nameOf: (id, fallback) => exerciseNameById(id) || fallback || id,
        isTimed: id => { const exercise = getExerciseById(id, state.exercises); return exercise ? isTimed(exercise) : false; },
        findExercises: query => {
          const norm = text => String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          const q = norm(query).trim();
          if (!q) return [];
          return state.exercises.filter(exercise => norm(getExerciseName(exercise)).includes(q) || norm(exercise.name).includes(q)).slice(0, 12)
            .map(exercise => ({ id: exercise.id, name: getExerciseName(exercise), muscleFocus: exercise.muscle_focus || "other", type: exercise.type || "other", timed: isTimed(exercise), thumb: exerciseThumb(exercise) }));
        },
        onSave: edited => {
          if (!DB.updateSessionLog(edited)) return;
          state.sessionLogs = DB.getSessionLogs();
          renderHome();
          Social.queuePublish();
          pushCompetitionStats();
          showToast(t("sessionEdited"));
        }
      });
    });
  });

  $all("[data-delete-log]").forEach(button => {
    button.addEventListener("click", () => {
      const removed = DB.deleteSessionLog(button.dataset.deleteLog);
      if (!removed) return;
      state.sessionLogs = DB.getSessionLogs();
      renderHome();
      Social.queuePublish();
      pushCompetitionStats();
      showToast(t("sessionDeleted"), {
        label: t("undo"),
        onClick: () => {
          DB.saveSessionLog(removed);
          state.sessionLogs = DB.getSessionLogs();
          renderHome();
          Social.queuePublish();
          pushCompetitionStats();
        }
      });
    });
  });
}

/** Lignes de l'accueil : « Ton année », calendrier de l'Avent, quêtes de la semaine */
function renderHomeExtras() {
  const again = () => { renderHomeExtras(); renderStreak(); renderPersoLine($("#perso-line"), { onOpen: openMyCharacter }); };
  renderPlanLine($("#plan-line"), { onOpen: () => openPlanningSheet() });
  renderHero();
  renderYearLine($("#year-line"), { onOpen: () => openYear({ onChange: again }) });
  renderAdventLine($("#advent-line"), { onOpen: () => openAdvent({ onChange: again }) });
  renderQuestLine($("#quest-line"), { onOpen: () => openQuests({ onChange: again }) });
}

/** Le planning ; « Démarrer » lance la séance du programme qui a ce nom (sinon le choix d'une séance) */
function openPlanningSheet(day = null) {
  openPlanning({
    day,
    onChange: () => { if (state.activeView === "home") renderHomeExtras(); },
    onStart: startByTitle
  });
}

/** Séance finie ou pesée : trophées, lignes de l'accueil */
function afterProgress() {
  announceTrophies();
  if (state.activeView === "home") renderHomeExtras();
}

function openWeightModal() {
  const today = computeStreak(state.weightLog).todayEntry;
  $("#weight-input").value = today ? String(today.weight).replace(".", ",") : "";
  $("#weight-history").innerHTML = DB.getRecentDays(10).map(day => `
    <div class="progress-item weight-day">
      <div class="item-subtitle">${formatDateForUi(new Date(`${day.key}T12:00:00`).getTime())}</div>
      <div class="weight-day-values">
        <b>${day.weight != null ? `${formatNumber(day.weight, 1)} kg` : "—"}</b>
        <span>${[day.kcal != null ? `${formatNumber(day.kcal, 0)} kcal` : "", day.steps != null ? t("stepsCount", { count: formatNumber(day.steps, 0) }) : ""].filter(Boolean).join(" · ")}</span>
      </div>
    </div>
  `).join("");
  openModal("modal-weight");
}

/** Nombre tapé avec une virgule ou un point */
function parseDecimal(value) {
  return Number(String(value ?? "").trim().replace(/\s/g, "").replace(",", "."));
}

function focusField(selector) {
  setTimeout(() => { const input = $(selector); input?.focus(); input?.select?.(); }, 30);
}

function saveWeight() {
  const weight = parseDecimal($("#weight-input").value);
  if (!weight || weight < 20 || weight > 300) {
    showToast(t("invalidWeight"));
    return;
  }
  closeModal("modal-weight");
  logWeight(weight);
}

// ─── Flamme de pesée ────────────────────────────────────
/** Enregistre la pesée du jour, met à jour la flamme et félicite aux paliers */
function logWeight(weight, { silent = false } = {}) {
  const before = computeStreak(state.weightLog);
  const levelBefore = currentLevel();
  DB.setDayWeight(weight);
  state.weightLog = DB.getWeightLog();
  state.streakEditing = false;
  const after = computeStreak(state.weightLog);
  renderHome();
  if (state.activeView === "progress") renderProgress();
  // partie Potes : palier de flamme (si partagée) et résumé à jour
  if (!before.doneToday && STREAK_MILESTONES.includes(after.current)) Social.postEvent("streak", { days: after.current });
  Social.queuePublish();
  setTimeout(() => announceLevel(levelBefore), 2600);
  setTimeout(afterProgress, 4800);
  if (silent) return;

  if (before.doneToday) {
    showToast(t("weightSaved"));
    return;
  }
  const wallet = Shop.wallet();
  const gain = ` · ${t("shopGainToast", { gain: wallet.todayGain, mult: formatMult(wallet.mult) })}`;
  if (STREAK_MILESTONES.includes(after.current)) {
    showToast(t("streakMilestone", { count: after.current }) + gain);
    const card = $("#streak-card");
    card?.classList.add("streak-celebrate");
    setTimeout(() => card?.classList.remove("streak-celebrate"), 1600);
  } else {
    showToast((after.current > 1 ? t("streakLit", { count: after.current }) : t("streakFirst")) + gain);
  }
}

function saveStreakWeight() {
  const input = $("#streak-input");
  const weight = parseDecimal(input?.value);
  if (!weight || weight < 20 || weight > 300) {
    showToast(t("invalidWeight"));
    input?.focus();
    return;
  }
  logWeight(weight);
}

/** Kcal mangées aujourd'hui (champ vide = effacer) */
function saveKcal() {
  const input = $("#kcal-input");
  const raw = String(input?.value || "").trim();
  const kcal = raw === "" ? null : Math.round(parseDecimal(raw));
  if (kcal !== null && (!Number.isFinite(kcal) || kcal < 0 || kcal > 20000)) {
    showToast(t("kcalInvalid"));
    input?.focus();
    return;
  }
  DB.setDayKcal(kcal);
  state.kcalEditing = false;
  renderStreak();
  showToast(t(kcal === null ? "kcalCleared" : "kcalSaved"));
}

/** Nuit tapée à la main (vide = effacer) */
function saveSleep() {
  const input = $("#sleep-input");
  const raw = String(input?.value || "").trim();
  const minutes = raw === "" ? null : parseSleep(raw);
  if (raw !== "" && minutes == null) { showToast(t("sleepInvalid")); input?.focus(); return; }
  DB.setDaySleep(minutes);
  state.sleepEditing = false;
  renderStreak();
  showToast(t(minutes === null ? "sleepCleared" : "sleepSaved"));
}

function focusStreakCard() {
  if (state.activeView !== "home") setView("home");
  $("#streak-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
  setTimeout(() => $("#streak-input")?.focus({ preventScroll: true }), 350);
}

const FLAME_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ps-icon"/></svg>`;
const JOKER_SVG = `<svg class="joker-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l7 3v5.2c0 4.400-3 7.600-7 8.800-4-1.200-7-4.400-7-8.800V6.500z"/><path d="M8.800 12.200l2.200 2.200 4.300-4.600"/></svg>`;

/* ─── Nouveau jour ───────────────────────────────────────
   Sur iPhone, l'appli reste en mémoire d'un jour à l'autre : sans ça, la carte affichait
   encore « Pesée faite aujourd'hui » le lendemain, et le jour était raté sans le savoir. */
let shownDay = null; // jour affiché par la carte de pesée
function onReturn() {
  if (!state.user) return;
  DB.sendPending();
  refreshDay();
  Health.sync();
  reloadIfNewVersion();
}
function refreshDay() {
  if (!state.user || !shownDay || shownDay === localDayKey() || document.visibilityState === "hidden") return;
  // on n'efface pas ce qui est en train d'être tapé
  const typing = document.activeElement;
  if (typing?.matches?.("#streak-input, #kcal-input, #sleep-input") && typing.value) return;
  state.streakEditing = state.kcalEditing = state.sleepEditing = false;
  onRemoteData("days");
  const streak = computeStreak(state.weightLog);
  if (streak.atRisk) showToast(t("streakRisk", { count: streak.current }));
  reloadIfNewVersion();
}

/**
 * Nouvelle version en ligne ? On la prend : à l'ouverture, puis à chaque retour dans l'appli (toutes les 5 min au plus).
 * L'appli sur l'écran d'accueil de l'iPhone garde sa propre copie de la page, même refermée :
 * on ouvre donc une adresse neuve (?maj=…), que le téléphone ne peut pas avoir gardée.
 * Jamais pendant une séance, une fenêtre ouverte ou une saisie.
 */
let lastVersionCheck = 0;
async function reloadIfNewVersion({ starting = false } = {}) {
  const mine = new URL(import.meta.url).searchParams.get("v");
  const busy = () => !starting && (workoutInProgress() || state.activeView === "workout" || document.querySelector(".tl-sheet, .modal:not(.hidden), .recap") || document.activeElement?.matches?.("input, textarea"));
  if (!mine || busy() || navigator.onLine === false || document.visibilityState === "hidden") return;
  // ouverte par un lien d'invitation ou au retour de Notion : on ne perd pas ce lien, la mise à jour attendra
  if (notionReturn || potesLink.pote || potesLink.programme) return;
  if (!starting && Date.now() - lastVersionCheck < 5 * 60000) return;
  lastVersionCheck = Date.now();
  const started = Date.now();
  try {
    const html = await (await fetch(`./index.html?c=${Date.now()}`, { cache: "no-store" })).text();
    const live = /js\/app\.js\?v=([0-9a-z]+)/.exec(html)?.[1];
    if (!live || live === mine || busy() || Date.now() - started > 6000) return;
    if (sessionStorage.getItem("tl-reloaded-for") === live) return; // une seule fois par version
    sessionStorage.setItem("tl-reloaded-for", live);
    location.replace(`${location.pathname}?maj=${encodeURIComponent(live)}${location.hash}`);
  } catch { /* hors ligne, ou stockage indisponible : on verra la prochaine fois */ }
}

function renderStreak() {
  const card = $("#streak-card");
  if (!card) return;
  shownDay = localDayKey();
  const s = computeStreak(state.weightLog);
  const lit = s.doneToday;

  const pill = $("#streak-pill");
  pill.classList.toggle("off", !lit);
  pill.classList.toggle("risk", s.atRisk);
  $("#streak-pill-count").textContent = Shop.wallet().balance;

  const week = s.week.map(day => `
    <div class="streak-day${day.done ? " done" : ""}${day.joker ? " joker" : ""}${day.isToday ? " today" : ""}">
      ${day.joker ? JOKER_SVG : FLAME_SVG}
      <span>${day.date.toLocaleDateString(i18n.getLocale(), { weekday: "narrow" })}</span>
    </div>`).join("");

  // la pesée du matin : le champ reste en vue tant qu'elle n'est pas faite
  const message = lit ? "" : s.savedYesterday ? t("streakJokerSaved") : s.atRisk ? t("streakPromptKeep", { count: s.current }) : t("streakPromptStart");
  const weighForm = !lit || state.streakEditing ? `
    <div class="streak-form">
      <input id="streak-input" class="streak-input" type="text" inputmode="decimal" value="${lit ? formatNumber(s.todayEntry.weight, 1) : ""}" placeholder="${s.previousEntry ? formatNumber(s.previousEntry.weight, 1) : "75"}" aria-label="${t("weightToday")}">
      <span class="streak-unit">kg</span>
      <button class="btn btn-primary btn-sm" data-streak-save>${t("streakSave")}</button>
    </div>
    ${lit ? `<button type="button" class="hero-other streak-cancel" data-streak-cancel>${t("streakCancel")}</button>` : ""}` : "";

  // aujourd'hui en cases : un appui pour noter ou corriger
  const today = DB.getDay();
  const kcal = today?.kcal ?? null, sleep = today?.sleep ?? null, steps = today?.steps ?? null;
  const hm = minutes => `${Math.floor(minutes / 60)}<small>h</small>${String(minutes % 60).padStart(2, "0")}`;
  const delta = lit && s.previousEntry ? s.todayEntry.weight - s.previousEntry.weight : null;
  const tile = (key, label, value, extra = "", auto = false) => `
    <button type="button" class="day-tile${value === null ? " is-empty" : ""}" data-tile="${key}" aria-label="${escapeHtml(label)}">
      <span class="day-tile-label">${escapeHtml(label)}${auto ? ` <i>${t("healthAuto")}</i>` : ""}</span>
      <b class="day-tile-value">${value === null ? "—" : value}</b>${extra}
    </button>`;
  const tiles = [
    lit && !state.streakEditing ? tile("weight", t("tileWeight"), `${formatNumber(s.todayEntry.weight, 1)}<small>kg</small>`, delta === null ? "" : `<span class="day-tile-sub">${delta > 0 ? "+" : ""}${formatNumber(delta, 1)} kg</span>`) : "",
    tile("kcal", t("tileKcal"), kcal === null ? null : formatNumber(kcal, 0), "", !!today?.kcalAuto),
    tile("sleep", t("tileSleep"), sleep === null ? null : hm(sleep), "", !!today?.sleepAuto),
    steps !== null ? tile("steps", t("tileSteps"), formatNumber(steps, 0), "", true) : ""
  ].filter(Boolean);

  // saisie ouverte d'une case (kcal ou nuit)
  const kcalForm = state.kcalEditing ? `
    <div class="streak-kcal">
      <label class="streak-kcal-label" for="kcal-input">${t("kcalLabel")}</label>
      <div class="streak-form streak-form-kcal">
        <input id="kcal-input" class="streak-input" type="text" inputmode="numeric" value="${kcal ?? ""}" placeholder="${t("kcalPlaceholder")}">
        <span class="streak-unit">kcal</span>
        <button class="btn btn-ghost btn-sm" data-kcal-save>${t("kcalSave")}</button>
      </div>
      ${mealChipsHtml(null)}
      <button type="button" class="hero-other streak-cancel" data-kcal-cancel>${t("streakCancel")}</button>
    </div>` : "";
  const sleepForm = state.sleepEditing ? `
    <div class="streak-kcal">
      <label class="streak-kcal-label" for="sleep-input">${t("sleepLabel")}</label>
      <div class="streak-form streak-form-kcal">
        <input id="sleep-input" class="streak-input" type="text" inputmode="decimal" value="${sleep !== null ? `${Math.floor(sleep / 60)}h${String(sleep % 60).padStart(2, "0")}` : ""}" placeholder="${t("sleepPlaceholder")}">
        <button class="btn btn-ghost btn-sm" data-sleep-save>${t("kcalSave")}</button>
      </div>
      <button type="button" class="hero-other streak-cancel" data-sleep-cancel>${t("streakCancel")}</button>
    </div>` : "";
  // repas favoris : un appui ajoute les kcal (cachés si les kcal arrivent toutes seules)
  const meals = !state.kcalEditing && mealList().length ? mealChipsHtml(today) : "";

  // série, jokers, points : une ligne
  const wallet = Shop.wallet();
  const tier = s.next ? nextBonusTier(s.current) : null;
  const nextText = s.next && tier && tier.from === s.next
    ? t("streakNextBonus", { count: s.next - s.current, target: s.next, mult: formatMult(tier.mult) })
    : s.next ? t("streakNext", { count: s.next - s.current, target: s.next }) : "";
  const jokers = s.jokers ? `<span class="streak-chip" title="${escapeHtml(t("streakJokerNone"))}">${JOKER_SVG}${s.jokers}</span>` : "";

  // des pas ou des kcal peuvent arriver pendant la saisie : on la garde
  const field = document.activeElement;
  const typed = field?.matches?.("#streak-input, #kcal-input, #sleep-input") && card.contains(field) && field.value
    ? { id: field.id, value: field.value, from: field.selectionStart, to: field.selectionEnd } : null;
  card.classList.toggle("lit", lit);
  card.classList.toggle("risk", s.atRisk);
  card.innerHTML = `
    <div class="streak-head">
      <div class="streak-flame${lit ? "" : " off"}">${FLAME_SVG}</div>
      <div class="streak-count">
        <b>${s.current}</b>
        <span>${s.current > 1 ? t("streakDaysMany") : t("streakDaysOne")}</span>
      </div>
      <div class="streak-chips">${jokers}<span class="streak-best">${t("streakBest", { count: s.best })}</span></div>
    </div>
    ${message ? `<div class="streak-msg">${message}</div>` : ""}
    ${weighForm}
    <div class="day-tiles n${tiles.length}">${tiles.join("")}</div>
    ${kcalForm}${sleepForm}${meals}
    ${Health.canConnect() ? `<button type="button" class="hero-other streak-history" data-open-health>${t("healthFill")}</button>` : ""}
    <div class="streak-week">${week}</div>
    <div class="streak-foot">
      <button type="button" class="streak-wallet-link" data-open-shop>${FLAME_SVG}<span><b>${wallet.balance}</b> ${t("shopFlamesShort")}${wallet.run ? ` · ${t("shopBonus", { mult: formatMult(wallet.mult) })}` : ""}</span></button>
      ${nextText ? `<p class="streak-next-text">${nextText}</p>` : ""}
    </div>
    <button type="button" class="hero-other streak-history" data-streak-history>${t("weightHistory")}</button>`;
  const input = typed && card.querySelector(`#${typed.id}`);
  if (input) {
    input.value = typed.value;
    input.focus({ preventScroll: true });
    input.setSelectionRange(typed.from, typed.to);
  }
}

function exportData() {
  const data = DB.exportCurrentData();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  downloadBlob(blob, "tracklift_data.json");
  showToast(t("exportDownloaded"));
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function buildPerfRows() {
  const rows = [];
  for (const log of state.sessionLogs) {
    const dateStr = new Date(log.date).toLocaleDateString(i18n.getLocale());
    for (const ex of (log.exercises || [])) {
      const doneSets = (ex.sets || []).filter(s => s.status === "done");
      if (doneSets.length === 0) continue;
      const exercise = state.exercises.find(e => e.id === ex.exerciseId);
      const name = exercise ? getExerciseName(exercise) : ex.exerciseName || ex.exerciseId;
      const muscle = exercise ? translateExerciseValue("muscle_focus", exercise.muscle_focus) : "";
      for (const s of doneSets) {
        rows.push({
          [t("colDate")]: dateStr,
          [t("colSession")]: log.sessionName,
          [t("colType")]: getSessionTypeLabel(log.type),
          [t("colMuscleGroup")]: muscle,
          [t("colExercise")]: name,
          [t("colReps")]: s.reps || 0,
          [t("colWeight")]: s.weight || 0,
          [t("colVolume")]: (s.reps || 0) * (s.weight || 0)
        });
      }
    }
  }
  return rows;
}

function buildMuscleGroupRows() {
  const groups = {};
  for (const log of state.sessionLogs) {
    for (const ex of (log.exercises || [])) {
      const exercise = state.exercises.find(e => e.id === ex.exerciseId);
      const muscle = exercise?.muscle_focus || "other";
      const label = translateExerciseValue("muscle_focus", muscle) || muscle;
      if (!groups[label]) groups[label] = { volume: 0, bestWeight: 0, sessions: 0 };
      const doneSets = (ex.sets || []).filter(s => s.status === "done");
      if (doneSets.length === 0) continue;
      groups[label].sessions++;
      groups[label].bestWeight = Math.max(groups[label].bestWeight, ...doneSets.map(s => s.weight || 0));
      groups[label].volume += doneSets.reduce((sum, s) => sum + (s.reps || 0) * (s.weight || 0), 0);
    }
  }
  return Object.entries(groups).map(([label, data]) => ({
    [t("colMuscleGroup")]: label,
    [t("colBestWeight")]: data.bestWeight,
    [t("colTotalVolume")]: data.volume,
    [t("colSessionCount")]: data.sessions
  }));
}

function buildPRRows() {
  const prs = {};
  for (const log of state.sessionLogs) {
    for (const ex of (log.exercises || [])) {
      const doneSets = (ex.sets || []).filter(s => s.status === "done");
      if (doneSets.length === 0) continue;
      const exercise = state.exercises.find(e => e.id === ex.exerciseId);
      const name = exercise ? getExerciseName(exercise) : ex.exerciseName || ex.exerciseId;
      const maxW = Math.max(...doneSets.map(s => s.weight || 0));
      if (!prs[name] || maxW > prs[name].weight) {
        prs[name] = { weight: maxW, date: log.date };
      }
    }
  }
  return Object.entries(prs)
    .sort((a, b) => b[1].weight - a[1].weight)
    .map(([name, data]) => ({
      [t("colExercise")]: name,
      [t("colPR")]: data.weight,
      [t("colPRDate")]: new Date(data.date).toLocaleDateString(i18n.getLocale())
    }));
}

function exportPerfExcel() {
  if (!window.XLSX) { withXlsx(exportPerfExcel); return; }
  const wb = XLSX.utils.book_new();

  const perfRows = buildPerfRows();
  if (perfRows.length) {
    const ws1 = XLSX.utils.json_to_sheet(perfRows);
    XLSX.utils.book_append_sheet(wb, ws1, t("sheetSessions"));
  }

  const muscleRows = buildMuscleGroupRows();
  if (muscleRows.length) {
    const ws2 = XLSX.utils.json_to_sheet(muscleRows);
    XLSX.utils.book_append_sheet(wb, ws2, t("sheetByMuscle"));
  }

  const prRows = buildPRRows();
  if (prRows.length) {
    const ws3 = XLSX.utils.json_to_sheet(prRows);
    XLSX.utils.book_append_sheet(wb, ws3, t("sheetPRs"));
  }

  const data = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  downloadBlob(new Blob([data], { type: "application/octet-stream" }), "tracklift_performances.xlsx");
  showToast(t("exportPerfDone"));
}

function exportProgramsExcel() {
  if (!window.XLSX) { withXlsx(exportProgramsExcel); return; }
  const wb = XLSX.utils.book_new();

  for (const program of state.programs) {
    const rows = [];
    for (const session of (program.sessions || [])) {
      for (const exId of (session.exerciseIds || [])) {
        const exercise = state.exercises.find(e => e.id === exId);
        const name = exercise ? getExerciseName(exercise) : exId;
        const muscle = exercise ? translateExerciseValue("muscle_focus", exercise.muscle_focus) : "";
        const type = exercise ? translateExerciseValue("type", exercise.type) : "";
        rows.push({
          [t("colSession")]: session.name,
          [t("colType")]: getSessionTypeLabel(session.type),
          [t("colExercise")]: name,
          [t("colMuscleGroup")]: muscle,
          "Type exo": type
        });
      }
    }
    if (rows.length) {
      const sheetName = program.name.slice(0, 31).replace(/[\\/*?:\[\]]/g, "");
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    }
  }

  if (wb.SheetNames.length === 0) {
    const ws = XLSX.utils.json_to_sheet([{ Info: t("noProgramsYet") }]);
    XLSX.utils.book_append_sheet(wb, ws, "Info");
  }

  const data = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  downloadBlob(new Blob([data], { type: "application/octet-stream" }), "tracklift_programmes.xlsx");
  showToast(t("exportProgramsDone"));
}

function exportAndSendGmail() {
  if (!window.XLSX) { withXlsx(exportAndSendGmail); return; }
  const wb = XLSX.utils.book_new();

  const perfRows = buildPerfRows();
  if (perfRows.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(perfRows), t("sheetSessions"));
  const muscleRows = buildMuscleGroupRows();
  if (muscleRows.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(muscleRows), t("sheetByMuscle"));
  const prRows = buildPRRows();
  if (prRows.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(prRows), t("sheetPRs"));

  const data = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  downloadBlob(new Blob([data], { type: "application/octet-stream" }), "tracklift_performances.xlsx");

  const name = state.profile?.name || "Athlete";
  const date = new Date().toLocaleDateString(i18n.getLocale());
  const subject = encodeURIComponent(`TrackLift - ${t("sheetSessions")} ${date}`);
  const body = encodeURIComponent(
    `${t("homeGreeting", { name })}\n\n` +
    `${t("sheetSessions")}: ${perfRows.length} ${t("colSets").toLowerCase()}\n` +
    `${t("sheetPRs")}: ${prRows.length} ${t("colExercise").toLowerCase()}\n\n` +
    `---\nTrackLift`
  );
  window.open(`https://mail.google.com/mail/?view=cm&fs=1&su=${subject}&body=${body}`, "_blank");
  showToast(t("gmailSent"));
}

/** Excel : la bibliothèque se charge au premier export ou import */
function withXlsx(fn) {
  loadLib("xlsx").then(() => fn(), () => showToast(t("libOffline")));
}

function handleImportFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (!window.XLSX) { withXlsx(() => handleImportFile(event)); return; }

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
      const sheetName = wb.SheetNames.find(n => n === t("sheetSessions") || n === "Seances" || n === "Sessions") || wb.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName]);

      if (!rows.length) {
        showToast(t("importNoData"));
        return;
      }

      const sessionMap = {};
      for (const row of rows) {
        const sessionName = row[t("colSession")] || row["Seance"] || row["Session"] || "Import";
        const dateStr = row[t("colDate")] || row["Date"] || "";
        const key = `${sessionName}_${dateStr}`;

        if (!sessionMap[key]) {
          sessionMap[key] = {
            id: uid(),
            sessionName,
            type: row[t("colType")] || row["Type"] || "other",
            date: parseDateStr(dateStr),
            durationMs: 0,
            exercises: {}
          };
        }

        const exName = row[t("colExercise")] || row["Exercice"] || row["Exercise"] || "";
        if (!exName) continue;

        if (!sessionMap[key].exercises[exName]) {
          const match = state.exercises.find(ex => getExerciseName(ex) === exName || ex.name === exName);
          sessionMap[key].exercises[exName] = {
            exerciseId: match?.id || exName.toLowerCase().replace(/\s+/g, "_"),
            exerciseName: exName,
            muscleFocus: match?.muscle_focus || "other",
            type: match?.type || "other",
            sets: [],
            restSeconds: 90
          };
        }

        sessionMap[key].exercises[exName].sets.push({
          reps: Number(row[t("colReps")] || row["Reps"] || 0),
          weight: Number(row[t("colWeight")] || row["Charge (kg)"] || row["Weight (kg)"] || 0),
          targetReps: Number(row[t("colReps")] || row["Reps"] || 0),
          status: "done"
        });
      }

      let count = 0;
      for (const session of Object.values(sessionMap)) {
        const log = {
          id: session.id,
          sessionName: session.sessionName,
          type: session.type,
          date: session.date,
          durationMs: 0,
          exercises: Object.values(session.exercises)
        };
        DB.saveSessionLog(log);
        count++;
      }

      state.sessionLogs = DB.getSessionLogs();
      renderHome();
      showToast(t("importSuccess", { count }));
    } catch (err) {
      console.error("[TrackLift] import error:", err);
      showToast(t("importError"));
    }
    event.target.value = "";
  };
  reader.readAsArrayBuffer(file);
}

function parseDateStr(str) {
  if (!str) return Date.now();
  const parts = str.split(/[/.\-]/);
  if (parts.length === 3) {
    const [a, b, c] = parts.map(Number);
    if (a > 31) return new Date(a, b - 1, c).getTime();
    if (c > 31) return new Date(c, b - 1, a).getTime();
    return new Date(c, a - 1, b).getTime();
  }
  const parsed = Date.parse(str);
  return isNaN(parsed) ? Date.now() : parsed;
}

/** Carte « programmes en commun » en tête de l'onglet Programmes */
function groupsEntryHtml() {
  if (!Social.loaded || Social.error) return "";
  if (!Social.joined) return `
    <div class="card gr-entry">
      <div><b>${escapeHtml(t("grEntryTitle"))}</b><small>${escapeHtml(t("grEntryJoin"))}</small></div>
      <button type="button" class="btn btn-ghost btn-sm" data-groups-go>${escapeHtml(t("grEntryJoinBtn"))}</button>
    </div>`;
  const groups = SharedPrograms.myGroups(state.programs).length;
  const invites = Social.invitesIn.length;
  const line = invites ? t("grEntryInvites", { count: invites }) : groups ? t("grEntryCount", { count: groups }) : t("grEntryEmpty");
  return `
    <div class="card gr-entry${invites ? " has-news" : ""}">
      <div><b>${escapeHtml(t("grEntryTitle"))}</b><small>${escapeHtml(line)}</small></div>
      <button type="button" class="btn btn-ghost btn-sm" data-groups-go>${escapeHtml(t(invites ? "grEntrySeeInvites" : "grEntrySee"))}</button>
    </div>`;
}

function goToGroups() {
  setView("potes");
  showPotesTab(Social.joined ? "programs" : "friends");
}

function renderPrograms() {
  // partie Potes : étiquette « partagé » / « programme d'un pote » et bouton « en commun » (seulement si rejoint)
  const followed = Object.entries(Social.joined ? SharedPrograms.joined : {});
  $("#programs-list").innerHTML = groupsEntryHtml() + (state.programs.length ? state.programs.map(program => {
    const shared = Social.joined && SharedPrograms.shares[program.id];
    const follow = followed.find(([, entry]) => entry.localId === program.id);
    const update = follow && state.programUpdates?.has(program.id);
    return `
    <div class="program-item" style="cursor:pointer;" data-program-id="${program.id}">
      <div class="program-item-head">
        <div>
          <div class="item-title">${escapeHtml(program.name)}</div>
          <div class="item-subtitle">${escapeHtml(program.description || "")}</div>
          <div class="small-meta">${t("sessionsCount", { count: program.sessions.length })}</div>
          ${shared ? `<span class="prog-tag">${escapeHtml(t("spTagShared"))}</span>` : follow ? `<span class="prog-tag">${escapeHtml(t("spTagFollowed"))}</span>` : ""}
          ${update ? `<button type="button" class="prog-update" data-program-update="${escapeHtml(follow[0])}">${escapeHtml(t("spUpdateAvailable"))}</button>` : ""}
        </div>
        ${Social.joined && !follow ? `<button type="button" class="btn btn-surface btn-sm" data-share-program="${program.id}">${escapeHtml(t(shared ? "grShortOpen" : "grShareShort"))}</button>` : ""}
      </div>
    </div>`;
  }).join("") : `<div class="card">${t("noProgramsYet")}</div>`);

  $all("[data-program-id]").forEach(card => {
    card.addEventListener("click", () => openProgramDetail(card.dataset.programId));
  });
}

function createProgram() {
  const name = $("#program-name-input").value.trim();
  const description = $("#program-desc-input").value.trim();

  if (!name) {
    showToast(t("nameRequired"));
    return;
  }

  DB.createProgram({ name, description });
  state.programs = DB.getPrograms();
  $("#program-name-input").value = "";
  $("#program-desc-input").value = "";
  closeModal("modal-create-program");
  renderPrograms();

  const launcher = $("#modal-launcher");
  if (launcher && !launcher.classList.contains("hidden")) {
    const latestProgram = state.programs[state.programs.length - 1];
    renderProgramSelectOptions();
    if (latestProgram) {
      $("#program-select").value = latestProgram.id;
    }
    renderProgramSessionOptions();
  }

  showToast(t("programCreated"));
}

function openProgramDetail(id) {
  state.currentProgramId = id;
  const program = state.programs.find(item => item.id === id);
  if (!program) return;

  $("#detail-program-title").textContent = program.name;
  $("#detail-program-desc").textContent = program.description || "";
  renderProgSessions(program);
  setView("program-detail");
}

function renderProgSessions(program) {
  const container = $("#prog-sessions-list");
  if (!container) return;

  if (!program.sessions || program.sessions.length === 0) {
    container.innerHTML = `<div class="card"><div class="item-subtitle text-center">${t("noSessionsYet")}</div></div>`;
    return;
  }

  // programme partagé (le mien) ou suivi : la compétition entre membres
  const shareId = Social.joined ? (SharedPrograms.shares[program.id]
    || Object.entries(SharedPrograms.joined).find(([, entry]) => entry.localId === program.id)?.[0]) : null;
  const competeCard = shareId ? `
    <div class="card cp-card">
      <div><b>${escapeHtml(t("cpCardTitle"))}</b><small>${escapeHtml(t(SharedPrograms.competing[shareId] ? "cpCardIn" : "cpCardOut"))}</small></div>
      <button type="button" class="btn btn-ghost btn-sm" data-open-compete="${escapeHtml(shareId)}">${escapeHtml(t("cpCardBtn"))}</button>
    </div>` : "";

  container.innerHTML = competeCard + program.sessions.map(session => `
    <div class="program-item card">
      <div class="program-item-head">
        <div>
          <div class="item-title">${escapeHtml(session.name)}</div>
          <span class="badge mt-12">${getSessionTypeLabel(session.type)}</span>
          <div class="small-meta mt-4">${t("configuredExercisesCount", { count: (session.exerciseIds || []).length })}</div>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-surface btn-sm" data-edit-sess="${session.id}">${t("manageExercises")}</button>
          <button class="btn btn-primary btn-sm" data-play-sess="${session.id}">${t("play")}</button>
        </div>
      </div>
      ${sessionExercisesHtml(session)}
    </div>
  `).join("");

  $all("[data-edit-sess]").forEach(button => {
    button.addEventListener("click", event => {
      event.stopPropagation();
      openManageExercises(event.target.dataset.editSess);
    });
  });
  container.querySelector("[data-open-compete]")?.addEventListener("click", event => openProgramCompetition(event.currentTarget.dataset.openCompete));

  $all("[data-play-sess]").forEach(button => {
    button.addEventListener("click", event => {
      event.stopPropagation();
      launchSpecificProgSession(event.target.dataset.playSess);
    });
  });
}

function saveProgSession() {
  const name = $("#prog-sess-name").value.trim();
  const type = $("#prog-sess-type").value;

  if (!name) {
    showToast(t("nameRequired"));
    return;
  }

  if (!state.currentProgramId) return;

  const data = DB.getData();
  const program = data.programs.find(item => item.id === state.currentProgramId);
  if (!program) return;

  if (!program.sessions) {
    program.sessions = [];
  }

  const newSession = { id: uid(), name, type, exerciseIds: [] };
  program.sessions.push(newSession);
  DB.saveData(data);
  state.programs = DB.getPrograms();

  $("#prog-sess-name").value = "";
  closeModal("modal-add-prog-session");

  const updatedProgram = state.programs.find(item => item.id === state.currentProgramId);
  if (updatedProgram) {
    renderProgSessions(updatedProgram);
  }

  const launcher = $("#modal-launcher");
  if (launcher && !launcher.classList.contains("hidden")) {
    renderProgramSessionOptions();
  }

  showToast(t("sessionCreatedAddExercises"));
  setTimeout(() => openManageExercises(newSession.id), 300);
}

function deleteCurrentProgram() {
  if (!state.currentProgramId) return;
  if (!confirm(t("deleteProgramConfirm"))) return;

  DB.deleteProgram(state.currentProgramId);

  state.programs = DB.getPrograms();
  state.currentProgramId = null;
  setView("programs");
  showToast(t("programDeleted"));
}

/** Prévu pour un exercice : « 4 × 8 · 60 kg » */
function planLabel(plan) {
  if (!plan) return "";
  const work = plan.setList?.filter(item => !item.kind || item.kind === "work");
  const sets = work?.length || plan.sets;
  const reps = work?.[0]?.reps || plan.reps;
  const weight = Number(plan.weight) || Number(work?.[0]?.weight) || 0;
  const drops = plan.drops ?? plan.setList?.filter(item => item.kind === "drop").length ?? 0;
  return `${sets || 3} × ${reps || 10}${weight ? ` · ${String(weight).replace(".", ",")} kg` : ""}${drops ? ` ${t("planDrops", { n: drops })}` : ""}`;
}

/** Liste des exercices d'une séance, dans l'ordre, sur la page du programme */
function sessionExercisesHtml(session) {
  const ids = session.exerciseIds || [];
  if (!ids.length) return "";
  return `<ol class="ps-ex">${ids.map(id => {
    const exercise = getExerciseById(id, state.exercises);
    const name = exercise ? getExerciseName(exercise) : id;
    const plan = planLabel(session.plan?.[id]);
    return `<li><span>${escapeHtml(name)}</span>${plan ? `<small>${escapeHtml(plan)}</small>` : ""}</li>`;
  }).join("")}</ol>`;
}

function currentEditSession() {
  const program = state.programs.find(item => item.id === state.currentProgramId);
  return program?.sessions.find(item => item.id === state.currentEditSessionId) || null;
}

/** Modifie la séance en cours d'édition et enregistre */
function updateEditSession(change) {
  const data = DB.getData();
  const dbProgram = data.programs.find(item => item.id === state.currentProgramId);
  const dbSession = dbProgram?.sessions.find(item => item.id === state.currentEditSessionId);
  if (!dbSession) return;
  dbSession.exerciseIds = dbSession.exerciseIds || [];
  change(dbSession);
  DB.saveData(data);
  state.programs = DB.getPrograms();
  const program = state.programs.find(item => item.id === state.currentProgramId);
  if (program) renderProgSessions(program);
}

function openManageExercises(sessionId) {
  state.currentEditSessionId = sessionId;
  $("#search-manage-exercises").value = "";
  renderManageSession();
  renderManageExercisesList();
  openModal("modal-manage-exercises");
  bindManageSession();
}

/** Les exercices de la séance : ordre, séries, reps, charge, détails, retrait */
function renderManageSession(flashId = null) {
  const session = currentEditSession();
  const box = $("#manage-session-items");
  if (!session || !box) return;
  const ids = session.exerciseIds || [];
  const rows = ids.map((id, i) => {
    const exercise = getExerciseById(id, state.exercises);
    const label = exercise ? getExerciseName(exercise) : id;
    const name = escapeHtml(label);
    const plan = session.plan?.[id] || {};
    const work = plan.setList?.filter(item => !item.kind || item.kind === "work");
    const sets = work?.length || plan.sets || 3;
    const reps = work?.[0]?.reps || plan.reps || 10;
    const weight = plan.weight ?? work?.[0]?.weight ?? "";
    const drops = plan.drops ?? plan.setList?.filter(item => item.kind === "drop").length ?? 0;
    return `
      <li class="wz-item${flashId === id ? " is-new" : ""}" data-ms-item="${escapeHtml(id)}">
        <div class="wz-item-h">
          <span class="wz-item-n">${i + 1}</span>
          <span class="wz-item-name">${name}</span>
          <span class="wz-item-tools">
            <button type="button" class="wz-tool" data-ms-act="info" data-ms-id="${escapeHtml(id)}" aria-label="${escapeHtml(t("msDetailsOf", { name: label }))}">i</button>
            <button type="button" class="wz-tool" data-ms-act="up" data-ms-i="${i}" aria-label="${escapeHtml(t("msUp", { name: label }))}"${i === 0 ? " disabled" : ""}>↑</button>
            <button type="button" class="wz-tool" data-ms-act="down" data-ms-i="${i}" aria-label="${escapeHtml(t("msDown", { name: label }))}"${i === ids.length - 1 ? " disabled" : ""}>↓</button>
            <button type="button" class="wz-tool wz-tool-x" data-ms-act="remove" data-ms-id="${escapeHtml(id)}" aria-label="${escapeHtml(t("msRemove", { name: label }))}">✕</button>
          </span>
        </div>
        <div class="wz-item-f">
          <label><em>${t("msSets")}</em><input type="number" inputmode="numeric" min="1" max="20" data-ms-field="sets" data-ms-id="${escapeHtml(id)}" value="${escapeHtml(sets)}"></label>
          <label><em>${t("msReps")}</em><input type="number" inputmode="numeric" min="1" max="100" data-ms-field="reps" data-ms-id="${escapeHtml(id)}" value="${escapeHtml(reps)}"></label>
          <label><em>${t("msWeight")}</em><input type="number" inputmode="decimal" min="0" max="500" step="0.5" placeholder="—" data-ms-field="weight" data-ms-id="${escapeHtml(id)}" value="${escapeHtml(weight || "")}"></label>
          <label title="${escapeHtml(t("msDropsTitle"))}"><em>${t("msDrops")}</em><input type="number" inputmode="numeric" min="0" max="5" data-ms-field="drops" data-ms-id="${escapeHtml(id)}" value="${escapeHtml(drops || 0)}" aria-label="${escapeHtml(t("msDropsTitle"))}"></label>
        </div>
      </li>`;
  }).join("");
  box.innerHTML = `
    <h4 class="ms-title">${t("msInSession", { count: ids.length })}</h4>
    ${ids.length ? `<ol class="wz-items ms-items">${rows}</ol><p class="ms-hint">${t("msPlanHint")}</p>` : `<p class="ms-empty">${t("msEmpty")}</p>`}`;
}

let manageBound = false;
function bindManageSession() {
  if (manageBound) return;
  manageBound = true;
  const box = $("#manage-session-items");
  box.addEventListener("click", event => {
    const btn = event.target.closest("[data-ms-act]");
    if (!btn) return;
    const act = btn.dataset.msAct;
    if (act === "info") {
      const detailsModal = $("#modal-details");
      if (detailsModal) detailsModal.style.zIndex = "60";
      showExerciseDetails(btn.dataset.msId);
      return;
    }
    if (act === "remove") {
      const id = btn.dataset.msId;
      updateEditSession(session => {
        session.exerciseIds = session.exerciseIds.filter(item => item !== id);
        if (session.plan) delete session.plan[id];
      });
      renderManageSession();
      renderManageExercisesList();
      return;
    }
    const from = Number(btn.dataset.msI);
    const to = act === "up" ? from - 1 : from + 1;
    updateEditSession(session => {
      if (to < 0 || to >= session.exerciseIds.length) return;
      [session.exerciseIds[from], session.exerciseIds[to]] = [session.exerciseIds[to], session.exerciseIds[from]];
    });
    renderManageSession();
    // le focus suit l'exercice déplacé
    const same = box.querySelector(`[data-ms-act="${act}"][data-ms-i="${to}"]`);
    const other = box.querySelector(`[data-ms-act="${act === "up" ? "down" : "up"}"][data-ms-i="${to}"]`);
    (same && !same.disabled ? same : other)?.focus();
  });
  // séries / reps / charge prévues : enregistrées quand on quitte le champ
  box.addEventListener("change", event => {
    const input = event.target.closest("[data-ms-field]");
    if (!input) return;
    const { msField: field, msId: id } = input.dataset;
    const value = input.value === "" ? 0 : Number(input.value);
    if (!Number.isFinite(value) || value < 0) return;
    updateEditSession(session => {
      session.plan = session.plan || {};
      const plan = { sets: 3, reps: 10, weight: 0, ...(session.plan[id] || {}) };
      plan[field] = field === "weight" ? Math.round(value * 2) / 2 : field === "drops" ? Math.min(5, Math.max(0, Math.round(value))) : Math.max(1, Math.round(value));
      // les séries détaillées (import) ne collent plus si on change séries ou reps
      if (field === "sets" || field === "reps") delete plan.setList;
      session.plan[id] = plan;
    });
  });
}

function renderManageExercisesList() {
  const session = currentEditSession();
  if (!session) return;

  const selectedIds = session.exerciseIds || [];
  const search = normalizeText($("#search-manage-exercises").value);
  // le catalogue ne montre que ce qui n'est pas déjà dans la séance (la séance est listée au-dessus)
  const filtered = state.exercises.filter(exercise => !selectedIds.includes(exercise.id) && (!search || buildExerciseSearchText(exercise).includes(search)));
  const query = $("#search-manage-exercises").value.trim();
  const createRow = query && !filtered.some(exercise => normalizeText(getExerciseName(exercise)) === search)
    ? `<button type="button" class="create-row" data-create-ex>+ ${t("customCreateNamed", { name: escapeHtml(query) })}</button>`
    : "";

  $("#manage-exercises-list").innerHTML = createRow + filtered.map(exercise => {
    const isSelected = selectedIds.includes(exercise.id);
    const meta = getExerciseMeta(exercise);

    return `
      <div class="exercise-item" style="display:flex; justify-content:space-between; align-items:center; padding: 12px; background: var(--surface2); border-radius: 12px;">
        <div class="ex-row">
          ${illustrationHtml(exercise, "thumb")}
          <div class="ex-row-text">
            <div class="item-title" style="font-size: 14px;">${getExerciseName(exercise)}</div>
            <div class="item-subtitle" style="font-size: 11px;">${meta.muscleFocus}</div>
          </div>
        </div>
        <div style="display:flex; gap: 8px;">
          <button class="btn btn-surface btn-sm" data-manage-details="${exercise.id}">${t("details")}</button>
          <button class="btn ${isSelected ? "btn-danger" : "btn-ghost"} btn-sm" data-toggle-ex="${exercise.id}">
            ${isSelected ? `x ${t("remove")}` : `+ ${t("add")}`}
          </button>
        </div>
      </div>
    `;
  }).join("");

  $all("[data-toggle-ex]").forEach(button => {
    button.addEventListener("click", event => {
      toggleExerciseInSession(event.target.dataset.toggleEx);
    });
  });

  $("#manage-exercises-list [data-create-ex]")?.addEventListener("click", () => {
    openCustomExercise({ name: query, onCreated: exercise => {
      if (!(currentEditSession()?.exerciseIds || []).includes(exercise.id)) toggleExerciseInSession(exercise.id);
      $("#search-manage-exercises").value = "";
      renderManageExercisesList();
    } });
  });

  $all("[data-manage-details]").forEach(button => {
    button.addEventListener("click", event => {
      const detailsModal = $("#modal-details");
      if (detailsModal) detailsModal.style.zIndex = "60";
      showExerciseDetails(event.target.dataset.manageDetails);
    });
  });
}

function toggleExerciseInSession(exerciseId) {
  let added = false;
  updateEditSession(session => {
    if (session.exerciseIds.includes(exerciseId)) {
      session.exerciseIds = session.exerciseIds.filter(id => id !== exerciseId);
    } else {
      session.exerciseIds.push(exerciseId);
      added = true;
    }
  });
  renderManageSession(added ? exerciseId : null);
  renderManageExercisesList();
  // l'exercice ajouté apparaît en bas de la séance, à l'écran
  if (added) $(`#manage-session-items [data-ms-item="${CSS.escape(exerciseId)}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function launchSpecificProgSession(sessionId) {
  // une séance déjà commencée n'est jamais écrasée : on y retourne
  if (returnToRunningWorkout()) return;
  const program = state.programs.find(item => item.id === state.currentProgramId);
  const session = program?.sessions.find(item => item.id === sessionId);
  if (!session || !session.exerciseIds?.length) {
    showToast(t("addExercisesFirst"));
    return;
  }

  state.workout = buildWorkoutFromExercises({
    sessionName: session.name,
    type: session.type,
    exerciseIds: session.exerciseIds,
    exercises: state.exercises,
    sessionLogs: state.sessionLogs,
    plan: session.plan,
    programId: program.id
  });
  state.workout.programId = program.id;

  setView("workout");
  offerLastChanges();
}

function renderExerciseFilters() {
  const selectedMuscle = $("#filter-muscle").value;
  const selectedContraction = $("#filter-contraction").value;
  const muscles = getAllMuscleFocus(state.exercises);
  const contractions = getAllContractionTypes(state.exercises);

  $("#filter-muscle").innerHTML = `<option value="">${t("all")}</option>` + muscles.map(item => {
    return `<option value="${item}">${translateExerciseValue("muscle_focus", item)}</option>`;
  }).join("");

  $("#filter-contraction").innerHTML = `<option value="">${t("all")}</option>` + contractions.map(item => {
    return `<option value="${item}">${translateExerciseValue("contraction_type", item)}</option>`;
  }).join("");

  if (selectedMuscle && muscles.includes(selectedMuscle)) {
    $("#filter-muscle").value = selectedMuscle;
  }

  if (selectedContraction && contractions.includes(selectedContraction)) {
    $("#filter-contraction").value = selectedContraction;
  }

  updatePortionFilter();
}

function updatePortionFilter() {
  const selectedMuscle = $("#filter-muscle").value;
  const currentPortion = $("#filter-portion").value;
  const source = selectedMuscle
    ? state.exercises.filter(exercise => exercise.muscle_focus === selectedMuscle)
    : state.exercises;
  const portions = getAllMusclePortion(source);

  $("#filter-portion").innerHTML = `<option value="">${t("allFeminine")}</option>` + portions.map(item => {
    return `<option value="${item}">${muscleName(item, i18n.getLanguage())}</option>`;
  }).join("");

  if (currentPortion && portions.includes(currentPortion)) {
    $("#filter-portion").value = currentPortion;
    return;
  }

  $("#filter-portion").value = "";
}

const EXERCISE_PAGE = 30;

/** Carte du corps : dessinée une fois par langue, puis on ne change que la sélection. */
function renderBodyMap(searching = false) {
  const lang = i18n.getLanguage();
  const map = $("#body-map");
  if (map.dataset.lang !== lang) {
    map.innerHTML = bodyMapHtml(state.bodyZone, { lang, labels: { front: t("bodyFront"), back: t("bodyBack") } });
    map.dataset.lang = lang;
  }
  map.querySelectorAll(".bm-zone").forEach(zone => {
    const on = zone.dataset.zone === state.bodyZone;
    zone.classList.toggle("is-on", on);
    zone.setAttribute("aria-pressed", String(on));
  });
  map.classList.toggle("has-pick", Boolean(state.bodyZone));
  // pendant une recherche, la carte se replie pour laisser la place aux résultats
  $("#body-map-card").classList.toggle("is-searching", searching);
  $("#body-zone-bar").classList.toggle("hidden", !state.bodyZone);
  $("#body-zone-name").textContent = state.bodyZone ? zoneName(state.bodyZone, lang) : "";
}

function renderExerciseList() {
  // page cachée : dessinée en l'ouvrant (setView), pas au démarrage
  if (state.activeView !== "exercises") return;
  if (!state.exerciseLimit) state.exerciseLimit = EXERCISE_PAGE;
  const search = normalizeText($("#exercise-search").value);
  const filterType = $("#filter-type").value;
  const filterMuscle = $("#filter-muscle").value;
  const filterPortion = $("#filter-portion").value;
  const filterContraction = $("#filter-contraction").value;

  const filtered = state.exercises.filter(exercise => {
    const matchesSearch = !search || buildExerciseSearchText(exercise).includes(search);
    const matchesType = !filterType || exercise.type === filterType;
    const matchesMuscle = !filterMuscle || exercise.muscle_focus === filterMuscle;
    const matchesPortion = !filterPortion || exercise.muscle_portion === filterPortion;
    const matchesContraction = !filterContraction || exercise.contraction_type === filterContraction;
    const matchesZone = !state.bodyZone || exerciseInZone(exercise, state.bodyZone);
    return matchesSearch && matchesType && matchesMuscle && matchesPortion && matchesContraction && matchesZone;
  });
  renderBodyMap(Boolean(search));

  const activeFilters = [filterType, filterMuscle, filterPortion, filterContraction].filter(Boolean).length;
  const badge = $("#filters-count");
  badge.textContent = activeFilters;
  badge.classList.toggle("hidden", !activeFilters);
  $("#exercise-count").textContent = filtered.length === 1 ? t("exerciseCountOne") : t("exerciseCount", { count: filtered.length });

  const rank = state.bodyZone ? exercise => zoneRank(exercise, state.bodyZone) : () => 0;
  filtered.sort((a, b) => (b.custom ? 1 : 0) - (a.custom ? 1 : 0) || rank(a) - rank(b) || getExerciseName(a).localeCompare(getExerciseName(b), i18n.getLocale()));
  const shown = filtered.slice(0, state.exerciseLimit);
  const more = $("#exercise-more-btn");
  more.classList.toggle("hidden", filtered.length <= shown.length);
  more.textContent = t("showMore", { count: filtered.length - shown.length });

  if (!filtered.length) {
    $("#exercise-list").innerHTML = `<p class="empty-state">${t("noExerciseFound")}</p>`;
    return;
  }

  $("#exercise-list").innerHTML = shown.map(exercise => {
    const meta = getExerciseMeta(exercise);
    const subtitle = [exercise.type === "other" ? "" : meta.type, primaryMusclesLabel(exercise, i18n.getLanguage())].filter(Boolean).join(" · ");
    const smallMeta = [...new Set([meta.equipment, meta.difficulty, meta.contractionType].filter(Boolean))].join(" · ");

    return `
      <button type="button" class="exercise-item exercise-row" data-details-id="${exercise.id}">
        <span class="ex-row">
          ${illustrationHtml(exercise, "thumb").replace(/<div/g, "<span").replace(/<\/div>/g, "</span>")}
          <span class="ex-row-text">
            <span class="item-title">${getExerciseName(exercise)}${exercise.custom ? ` <span class="custom-tag">${t("customBadge")}</span>` : ""}</span>
            <span class="item-subtitle">${subtitle}</span>
            <span class="small-meta">${smallMeta}</span>
          </span>
        </span>
        <svg class="row-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
      </button>
    `;
  }).join("");
}

const CHART_COLORS = [
  "#7a8450", "#ff7a00", "#5aa86a", "#95969d", "#b5762c",
  "#aebd93", "#3f6b3a", "#6d6e75", "#c9a227", "#8fa36a"
];

let progressActiveExercises = new Set();
let progressChartInstances = { exercise: null, volume: null };

function getUsedExerciseIds() {
  const counts = new Map();
  for (const log of state.sessionLogs) {
    for (const ex of (log.exercises || [])) {
      const hasDone = (ex.sets || []).some(s => s.status === "done");
      if (hasDone) counts.set(ex.exerciseId, (counts.get(ex.exerciseId) || 0) + 1);
    }
  }
  // les exercices les plus pratiqués d'abord
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

/** Graphique du poids : chaque pesée, ou la moyenne par semaine ou par mois (choix gardé sur le téléphone) */
function weightPeriod() {
  try { const p = localStorage.getItem("tl-weight-period"); return ["day", "week", "month"].includes(p) ? p : "day"; } catch { return "day"; }
}
function renderWeightProgress() {
  const period = weightPeriod();
  $all("[data-weight-period]").forEach(btn => {
    const on = btn.dataset.weightPeriod === period;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-checked", String(on));
  });
  renderWeightChart(state.weightLog, "chart-weight", period);
  const kg = n => String(n).replace(".", i18n.getLanguage() === "en" ? "." : ",");
  const out = $("#weight-avg");
  if (!out) return;
  let text = "";
  if (period === "day") {
    // moyenne des 7 derniers jours
    const since = Date.now() - 7 * 86400000;
    const recent = state.weightLog.filter(item => item.date >= since && Number(item.weight));
    if (recent.length) text = t("weightAvg7", { avg: kg(Math.round(recent.reduce((s, i) => s + Number(i.weight), 0) / recent.length * 10) / 10) });
  } else {
    const points = weightPeriods(state.weightLog, period);
    const last = points[points.length - 1];
    const prev = points[points.length - 2];
    if (last) {
      text = t(period === "week" ? "weightAvgWeek" : "weightAvgMonth", { avg: kg(last.avg) });
      if (prev) {
        const diff = Math.round((last.avg - prev.avg) * 10) / 10;
        text += ` · ${t(period === "week" ? "weightVsWeek" : "weightVsMonth", { diff: `${diff > 0 ? "+" : diff < 0 ? "−" : "±"}${kg(Math.abs(diff))}` })}`;
      }
    }
  }
  out.textContent = text;
  out.classList.toggle("hidden", !text);
}

/* Progression en trois catégories : seule celle affichée est dessinée (les graphiques ont besoin d'être visibles) */
let progressTab = "body";
let progressExChart = "max";
const PROGRESS_TABS = ["body", "training", "exercises"];

function setProgressTab(tab) {
  if (!PROGRESS_TABS.includes(tab)) return;
  progressTab = tab;
  renderProgress();
}

function renderProgress() {
  for (const tab of PROGRESS_TABS) {
    const on = tab === progressTab;
    const button = $(`[data-prog-tab="${tab}"]`);
    button?.classList.toggle("active", on);
    button?.setAttribute("aria-selected", String(on));
    button?.setAttribute("tabindex", on ? "0" : "-1");
    $(`#prog-pane-${tab}`)?.classList.toggle("hidden", !on);
  }
  if (progressTab === "body") {
    renderWeightProgress();
    renderTracking({ bodyRows: $("#body-rows") });
  } else if (progressTab === "training") {
    renderPerfCard();
    renderTracking({ goalsRow: $("#goals-row"), muscles: $("#muscles-card") });
  } else {
    renderProgressExercises();
  }
}

function renderProgressExercises() {
  const usedIds = getUsedExerciseIds();

  // un seul exercice suivi à la fois : le plus pratiqué par défaut
  const kept = [...progressActiveExercises].find(id => usedIds.includes(id));
  // par défaut : l'exercice avec charge le plus pratiqué (un record « 0 kg » ne dit rien)
  const weighted = usedIds.find(id => state.sessionLogs.some(log => (log.exercises || []).some(e => e.exerciseId === id && (e.sets || []).some(s => s.status === "done" && Number(s.weight) > 0))));
  progressActiveExercises = new Set(kept ? [kept] : [weighted || usedIds[0]].filter(Boolean));

  renderProgressChips(usedIds);
  renderProgressCharts();

  const search = $("#progress-exercise-search");
  search.oninput = () => renderProgressChips(usedIds, search.value);
}

function renderProgressChips(usedIds, filter = "") {
  const normalized = normalizeText(filter);
  const container = $("#progress-exercise-chips");

  // sans recherche : les 8 exercices les plus pratiqués (+ celui suivi)
  const visible = normalized ? usedIds : usedIds.filter((id, i) => i < 8 || progressActiveExercises.has(id));
  const chips = visible.map(id => {
    const ex = state.exercises.find(e => e.id === id);
    const name = ex ? getExerciseName(ex) : id;
    if (normalized && !normalizeText(name).includes(normalized)) return "";
    const active = progressActiveExercises.has(id);
    return `<button class="exercise-chip ${active ? "active" : ""}" data-chip-id="${id}" aria-pressed="${active}">${name}</button>`;
  }).join("");

  container.innerHTML = chips;

  $all(".exercise-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      progressActiveExercises = new Set([chip.dataset.chipId]);
      $all(".exercise-chip").forEach(c => {
        const on = c === chip;
        c.classList.toggle("active", on);
        c.setAttribute("aria-pressed", String(on));
      });
      renderProgressCharts();
    });
  });
}

function renderProgressCharts() {
  if (progressChartInstances.exercise) progressChartInstances.exercise.destroy();
  if (progressChartInstances.volume) progressChartInstances.volume.destroy();
  progressChartInstances = { exercise: null, volume: null };

  const activeIds = [...progressActiveExercises];
  const statsCard = $("#exercise-stats-card");

  if (activeIds.length === 0) {
    statsCard.innerHTML = "";
    return;
  }

  const allDates = new Set();
  const exerciseData = {};

  const chronological = [...state.sessionLogs].sort((a, b) => a.date - b.date);
  for (const id of activeIds) {
    exerciseData[id] = {};
    for (const log of chronological) {
      const exEntry = (log.exercises || []).find(e => e.exerciseId === id);
      if (!exEntry) continue;
      const doneSets = (exEntry.sets || []).filter(s => s.status === "done");
      if (doneSets.length === 0) continue;
      const dateKey = new Date(log.date).toLocaleDateString(i18n.getLocale(), { day: "2-digit", month: "short" });
      allDates.add(dateKey);
      const maxW = Math.max(...doneSets.map(s => s.weight || 0));
      const vol = doneSets.reduce((sum, s) => sum + (s.reps || 0) * (s.weight || 0), 0);
      const maxReps = Math.max(...doneSets.map(s => Number(s.reps) || 0));
      exerciseData[id][dateKey] = { maxWeight: maxW, volume: vol, maxReps, date: log.date };
    }
  }

  const labels = [...allDates];

  const weightDatasets = activeIds.map((id, i) => {
    const ex = state.exercises.find(e => e.id === id);
    const name = ex ? getExerciseName(ex) : id;
    const color = CHART_COLORS[i % CHART_COLORS.length];
    const values = labels.map(d => exerciseData[id][d]?.maxWeight ?? null);
    // un point orange plus gros chaque fois que la charge dépasse tout ce qui précède
    let best = -Infinity;
    const isRecord = values.map((v, k) => { if (v === null) return false; const rec = k > 0 && v > best; best = Math.max(best, v); return rec; });
    return {
      label: name,
      data: values,
      borderColor: color,
      backgroundColor: color + "22",
      fill: false,
      tension: 0.4,
      pointRadius: isRecord.map(r => r ? 6 : 3),
      pointHoverRadius: isRecord.map(r => r ? 8 : 5),
      pointBackgroundColor: isRecord.map(r => r ? "#ff7a00" : color),
      pointBorderColor: isRecord.map(r => r ? "#c94400" : color),
      pointBorderWidth: isRecord.map(r => r ? 2 : 1),
      borderWidth: 2,
      spanGaps: true
    };
  });

  const volumeDatasets = activeIds.map((id, i) => {
    const ex = state.exercises.find(e => e.id === id);
    const name = ex ? getExerciseName(ex) : id;
    const color = CHART_COLORS[i % CHART_COLORS.length];
    return {
      label: name,
      data: labels.map(d => exerciseData[id][d]?.volume ?? null),
      backgroundColor: color + "88",
      borderRadius: 3
    };
  });

  const chartOpts = {
    responsive: true,
    plugins: {
      legend: { display: activeIds.length > 1, labels: { color: "#6b5232", font: { family: "Poppins", size: 11 }, boxWidth: 12 } }
    },
    scales: {
      x: { grid: { color: "rgba(76,46,5,0.12)" }, ticks: { color: "#6b5232", font: { family: "Poppins", size: 11 } } },
      y: { grid: { color: "rgba(76,46,5,0.12)" }, ticks: { color: "#6b5232", font: { family: "Poppins", size: 11 } } }
    }
  };

  // un seul graphique à la fois : charge max ou volume
  const showVolume = progressExChart === "volume";
  $all("[data-ex-chart]").forEach(btn => {
    const on = btn.dataset.exChart === progressExChart;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-checked", String(on));
  });
  $all("[data-ex-pane]").forEach(pane => pane.classList.toggle("hidden", pane.dataset.exPane !== progressExChart));
  const note = $("#ex-chart-note");
  if (note) note.textContent = showVolume ? `${t("totalVolume")} · ${t("totalVolumeFormula")}` : t("maxWeightBySession");

  statsCard.innerHTML = activeIds.map(id => winCardHtml(id, Object.values(exerciseData[id]))).join("");

  if (!window.Chart) { whenLib("chart", renderProgressCharts); return; }
  if (!showVolume) {
    progressChartInstances.exercise = new Chart(document.getElementById("chart-exercise").getContext("2d"), {
      type: "line",
      data: { labels, datasets: weightDatasets },
      options: chartOpts
    });
  } else {
    progressChartInstances.volume = new Chart(document.getElementById("chart-volume").getContext("2d"), {
      type: "bar",
      data: { labels, datasets: volumeDatasets },
      options: { ...chartOpts, scales: { ...chartOpts.scales, y: { ...chartOpts.scales.y, beginAtZero: true } } }
    });
  }
}

/** « +10 kg sur Développé couché depuis le 29 sept. » : le progrès en une phrase, avec la mascotte */
function winCardHtml(id, points) {
  if (!points.length) return "";
  const ex = state.exercises.find(e => e.id === id);
  const name = ex ? getExerciseName(ex) : id;
  const loaded = points.some(p => p.maxWeight > 0);
  const timed = isTimed(ex);
  const value = p => loaded ? p.maxWeight : p.maxReps;
  const unit = loaded ? "kg" : timed ? "s" : t("recapRepsShort");
  const num = v => Number(v).toLocaleString(i18n.getLocale(), { maximumFractionDigits: 1 });
  const first = points[0];
  const record = Math.max(...points.map(value));
  const gain = record - value(first);
  const since = new Date(first.date).toLocaleDateString(i18n.getLocale(), { day: "numeric", month: "short" });
  const big = gain > 0 ? `+${num(gain)}<small> ${escapeHtml(unit)}</small>` : `${num(record)}<small> ${escapeHtml(unit)}</small>`;
  const line = points.length === 1 ? t("winFirstLine", { exercise: name })
    : gain > 0 ? t("winGainLine", { exercise: name, date: since })
    : t("winHoldLine", { exercise: name });
  const meta = t("winMeta", { record: `${num(record)} ${unit}`, count: points.length, plural: points.length > 1 ? "s" : "" });
  return `<div class="win-card${gain > 0 ? " is-up" : ""}">
      <div class="win-text">
        <p class="win-big">${big}</p>
        <p class="win-line">${escapeHtml(line)}</p>
        <p class="win-meta">${escapeHtml(meta)}</p>
        ${loaded && points.length > 2 ? `<p class="win-legend"><i aria-hidden="true"></i>${escapeHtml(t("winRecordDot"))}</p>` : ""}
      </div>
      <img class="win-illu" src="./assets/illustrations/intro-03-progres.webp" alt="" width="84" height="140">
    </div>`;
}

function openLauncher() {
  renderLauncher();
  openModal("modal-launcher");
}

function switchLauncherTab(tab) {
  state.launcherTab = tab;
  $all(".launcher-tab").forEach(button => {
    button.classList.toggle("active", button.dataset.launcherTab === tab);
  });
  $("#launcher-free").classList.toggle("hidden", tab !== "free");
  $("#launcher-program").classList.toggle("hidden", tab !== "program");
  $("#launcher-recent").classList.toggle("hidden", tab !== "recent");
}

function renderProgramSelectOptions() {
  const currentProgramId = $("#program-select").value;
  $("#program-select").innerHTML = `<option value="">${t("select")}</option>` + state.programs.map(program => {
    return `<option value="${escapeHtml(program.id)}">${escapeHtml(program.name)}</option>`;
  }).join("");

  // sinon : le programme suivi dans la carte performances, ou le seul programme existant
  const fallbackId = state.programs.some(program => program.id === getPerfProgramId())
    ? getPerfProgramId()
    : (state.programs.length === 1 ? state.programs[0].id : "");
  const selectedId = state.programs.some(program => program.id === currentProgramId) ? currentProgramId : fallbackId;
  if (selectedId) $("#program-select").value = selectedId;
}

function renderLauncher() {
  switchLauncherTab(state.launcherTab);
  renderProgramSelectOptions();
  renderProgramSessionOptions();

  const recentLogs = state.sessionLogs.slice(0, 6);
  $("#recent-launch-list").innerHTML = recentLogs.length ? recentLogs.map(log => `
    <div class="session-item">
      <div class="session-item-head">
        <div>
          <div class="item-title">${escapeHtml(log.sessionName)}</div>
          <div class="item-subtitle">${formatDateForUi(log.date)} · ${getSessionTypeLabel(log.type)}</div>
        </div>
        <button class="btn btn-primary btn-sm" data-repeat-launch="${log.id}">${t("startWorkout")}</button>
      </div>
    </div>
  `).join("") : `<div class="card">${t("noRecentSessions")}</div>`;

  $all("[data-repeat-launch]").forEach(button => {
    button.addEventListener("click", () => {
      closeModal("modal-launcher");
      repeatWorkout(button.dataset.repeatLaunch);
    });
  });
}

function renderProgramSessionOptions() {
  const select = $("#program-session-select");
  const programId = $("#program-select").value;
  const program = state.programs.find(item => item.id === programId);
  const sessions = program?.sessions || [];
  const currentSessionId = select.value;

  select.innerHTML = sessions.length ? sessions.map(session => {
    return `<option value="${escapeHtml(session.id)}">${escapeHtml(session.name)}</option>`;
  }).join("") : `<option value="">${t("noSessionsYet")}</option>`;

  if (currentSessionId && sessions.some(session => session.id === currentSessionId)) {
    select.value = currentSessionId;
  }
}

function launcherAddProgram() {
  openModal("modal-create-program");
}

function launcherAddSession() {
  const programId = $("#program-select").value;
  if (!programId) {
    showToast(t("chooseProgramFirst"));
    return;
  }

  state.currentProgramId = programId;
  openModal("modal-add-prog-session");
}

function launchFreeWorkout() {
  // une séance déjà commencée n'est jamais écrasée : on y retourne
  if (returnToRunningWorkout()) return;
  const sessionName = $("#free-session-name").value.trim() || t("freeSessionFallback");
  const type = $("#free-session-type").value;
  const exerciseIds = state.exercises.filter(item => item.type === type).slice(0, 5).map(item => item.id);

  if (!exerciseIds.length) {
    showToast(t("noCompatibleExercise"));
    return;
  }

  state.workout = buildWorkoutFromExercises({
    sessionName,
    type,
    exerciseIds,
    exercises: state.exercises,
    sessionLogs: state.sessionLogs
  });

  closeModal("modal-launcher");
  setView("workout");
}

function launchProgramWorkout() {
  // une séance déjà commencée n'est jamais écrasée : on y retourne
  if (returnToRunningWorkout()) return;
  const programId = $("#program-select").value;
  if (!programId) {
    showToast(t("chooseProgram"));
    return;
  }

  const program = state.programs.find(item => item.id === programId);
  const session = program?.sessions?.find(item => item.id === $("#program-session-select").value);
  if (!session || !session.exerciseIds?.length) {
    showToast(t("noProgrammedSession"));
    return;
  }

  state.workout = buildWorkoutFromExercises({
    sessionName: session.name,
    type: session.type,
    exerciseIds: session.exerciseIds,
    exercises: state.exercises,
    sessionLogs: state.sessionLogs,
    plan: session.plan,
    programId: program.id
  });
  state.workout.programId = program.id;

  closeModal("modal-launcher");
  setView("workout");
  offerLastChanges();
}

function repeatWorkout(logId) {
  // une séance déjà commencée n'est jamais écrasée : on y retourne
  if (returnToRunningWorkout()) return;
  const log = state.sessionLogs.find(item => item.id === logId);
  if (!log) return;
  state.workout = buildWorkoutFromRecentLog(log, state.exercises);
  state.workout.programId = log.programId || null;
  setView("workout");
}

function renderWorkout() {
  if (!state.workout) {
    setView("home");
    return;
  }

  if (isWorkoutComplete(state.workout)) {
    askBeforeFinish(() => finishWorkout(), { always: true });
    return;
  }

  const block = getCurrentBlock(state.workout);
  const currentSet = getCurrentSet(state.workout);
  const exercise = getExerciseById(block.exerciseId, state.exercises);
  const meta = getExerciseMeta(exercise);
  // les conseils RepDB n'existent qu'en anglais : on ne les montre pas en français
  const displayTip = i18n.getLanguage() === "fr" ? "" : (exercise?.tips || [])[0] || "";

  $("#guided-session-name").textContent = state.workout.sessionName;
  $("#guided-progress").textContent = t("exerciseProgress", {
    current: state.workout.currentExerciseIndex + 1,
    total: state.workout.blocks.length
  });
  $("#guided-type-badge").textContent = meta.type || getSessionTypeLabel("other");
  $("#guided-muscle-badge").textContent = meta.muscleFocus || t("muscle");
  $("#guided-exercise-name").textContent = exercise ? getExerciseName(exercise) : t("exerciseFallback");
  // enchaînement avec un autre exercice : rappel sous le nom
  const partner = supersetPartner(state.workout, state.workout.currentExerciseIndex);
  let chainNote = $("#guided-superset");
  if (!chainNote) {
    $("#guided-exercise-name").insertAdjacentHTML("afterend", `<p id="guided-superset" class="guided-superset"></p>`);
    chainNote = $("#guided-superset");
  }
  chainNote.textContent = partner >= 0 ? t("supersetWith", { name: exerciseNameById(state.workout.blocks[partner].exerciseId) }) : "";
  chainNote.hidden = partner < 0;
  const illuBox = $("#guided-illu");
  if (illuBox && illuBox.dataset.exerciseId !== (exercise?.id || "")) {
    illuBox.dataset.exerciseId = exercise?.id || "";
    // petite vignette : l'image en grand et la carte des muscles sont dans « en savoir plus »
    illuBox.innerHTML = illustrationHtml(exercise, "thumb");
  }
  $("#guided-exercise-tip").textContent = displayTip;
  $("#guided-last").textContent = lastTimeText(exercise?.id);
  const advice = $("#guided-advice");
  if (advice) {
    // pourquoi cette charge et ces reps : sur la première série de l'exercice, ou tant que rien n'est fait
    const range = block.range && !isTimed(exercise) && block.sets.some(s => Number(s.weight) > 0) ? px("range", { lo: block.range.min, hi: block.range.max }) : "";
    const text = block.sets.some(s => s.status === "done") ? "" : (adviceText(block.advice) || range);
    advice.textContent = text;
    advice.hidden = !text;
  }
  const allSets = state.workout.blocks.flatMap(b => b.sets);
  const doneShare = allSets.length ? allSets.filter(s => s.status !== "pending").length / allSets.length : 0;
  $("#guided-progressbar-fill").style.width = `${Math.round(doneShare * 100)}%`;
  $(".guided-progressbar").setAttribute("aria-valuenow", String(Math.round(doneShare * 100)));
  const setKind = currentSet?.kind === "warmup" ? ` · ${t("setWarmup")}` : currentSet?.kind === "drop" ? ` · ${t("dropShort")}` : "";
  $("#guided-set-progress").textContent = t("setProgress", {
    current: setNumber(block, state.workout.currentSetIndex),
    total: workSetCount(block)
  }) + setKind;
  const timed = isTimed(exercise);
  $("#guided-target-label").textContent = t(timed ? "targetSeconds" : "targetReps");
  $("#guided-reps-label").textContent = t(timed ? "fillSeconds" : "fillReps");
  $all('[data-step-unit="reps"]').forEach(button => {
    const up = Number(button.dataset.step) > 0;
    button.dataset.step = String((up ? 1 : -1) * (timed ? 5 : 1));
    button.setAttribute("aria-label", t(timed ? (up ? "moreSeconds" : "lessSeconds") : (up ? "moreReps" : "lessReps")));
  });
  $("#guided-target-reps").textContent = currentSet?.targetReps ?? currentSet?.reps ?? "-";
  const kgStep = weightStep(exercise);
  $all('[data-step-for="guided-weight-input"], [data-step-for="bonus-weight-input"]').forEach(button => {
    const up = Number(button.dataset.step) > 0;
    button.dataset.step = String(up ? kgStep : -kgStep);
    button.setAttribute("aria-label", t(up ? "moreWeightN" : "lessWeightN", { kg: String(kgStep).replace(".", ",") }));
  });
  renderSetChips(block, state.workout.currentSetIndex, timed);
  renderSetCheck();
  $("#rest-time-value").textContent = `${block.restSeconds} s`;
  // série sur laquelle on est revenu : ce qui avait été noté
  $("#guided-reps-input").value = currentSet?.draft?.reps ?? currentSet?.targetReps ?? currentSet?.reps ?? 0;
  $("#guided-weight-input").value = currentSet?.draft?.weight ?? currentSet?.weight ?? 0;
  renderMainGauge();
  renderBonus(block, currentSet, timed, kgStep);
  renderWorkoutTools();
  if (Social.share.live) Social.queuePublish();
  persistWorkout();
  refreshWorkoutMap();
  syncPhoneCard();
}

/** Sous l'exercice : sa note ; sous le poids : les disques à mettre */
function renderWorkoutTools() {
  const block = state.workout && getCurrentBlock(state.workout);
  const exercise = block && getExerciseById(block.exerciseId, state.exercises);
  renderNote($("#ex-note"), { exerciseId: exercise?.id, name: exercise ? getExerciseName(exercise) : "", onChange: renderWorkoutTools });
  renderPlates($("#plates-line"), { exercise: isTimed(exercise) ? null : exercise, weight: $("#guided-weight-input")?.value, onChange: renderWorkoutTools });
}

/** gainage, positions tenues : on compte des secondes, pas des répétitions */
function isTimed(exercise) {
  return exercise?.contraction_type === "isometrique";
}

/** « 9 × 20 kg », « 30 s », « 12 » : une série en clair */
function setLabel(set, timed) {
  const kg = String(Number(set.weight) || 0).replace(".", ",");
  const amount = timed ? `${set.reps} s` : String(set.reps);
  return Number(set.weight) ? `${amount} × ${kg} kg` : amount;
}

/** Les séries de l'exercice en cours : faites (avec le détail), passées, en cours, à venir */
function renderSetChips(block, currentIndex, timed) {
  const list = $("#guided-sets");
  if (!list) return;
  list.classList.toggle("hidden", block.sets.length < 2);
  list.innerHTML = block.sets.map((set, index) => {
    const n = set.kind === "drop" ? t("dropShort") : `S${setNumber(block, index)}`;
    if (set.status === "done") return `<li class="set-chip is-done"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg><span>${n}</span> ${escapeHtml(setLabel(set, timed))}</li>`;
    if (set.status === "skipped") return `<li class="set-chip is-skipped"><span>${n}</span> ${escapeHtml(t("setChipSkipped"))}</li>`;
    if (index === currentIndex) return `<li class="set-chip is-now" aria-current="step"><span>${n}</span> ${escapeHtml(t("setChipNow"))}</li>`;
    return `<li class="set-chip"><span>${n}</span></li>`;
  }).join("");
}

/** « la dernière fois : 4 × 8 à 80 kg » (séries faites lors de la dernière séance de cet exercice) */
function lastTimeText(exerciseId) {
  if (!exerciseId) return "";
  const last = findLatestExerciseLog(exerciseId, state.sessionLogs, state.workout ? { sessionName: state.workout.sessionName, programId: state.workout.programId } : null);
  const done = (last?.sets || []).filter(set => set.status === "done" && set.kind !== "warmup");
  if (!done.length) return "";
  const timed = isTimed(getExerciseById(exerciseId, state.exercises));
  const unit = timed ? " s" : "";
  const kg = value => String(value).replace(".", ",");
  const sameReps = done.every(set => set.reps === done[0].reps);
  const sameWeight = done.every(set => set.weight === done[0].weight);
  let text;
  if (sameReps && sameWeight) text = `${done.length} × ${done[0].reps}${unit}${done[0].weight ? ` à ${kg(done[0].weight)} kg` : ""}`;
  else text = done.map(set => `${set.reps}${unit}${set.weight ? ` × ${kg(set.weight)}` : ""}`).join(" · ") + (done.some(set => set.weight) ? " kg" : "");
  return t("lastTime", { sets: text });
}

/** + / − sur les répétitions et le poids */
function stepInput(inputId, delta) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const next = Math.max(0, Math.round(((Number(input.value) || 0) + delta) * 10) / 10);
  input.value = String(next);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

// copie de la séance juste avant la dernière action, pour pouvoir l'annuler
function snapshotWorkout() {
  return JSON.parse(JSON.stringify(state.workout));
}

function offerUndo(snapshot, message) {
  // la séance est finie : le récap a pris le relais, plus rien à annuler
  if (!state.workout || isWorkoutComplete(state.workout)) return;
  showToast(message, {
    label: t("undo"),
    onClick: () => {
      if (!state.workout) return;
      state.workout = snapshot;
      clearSetCheck();
      stopRest();
      renderWorkout();
    }
  });
}

/* ─── Pendant qu'on note la série : sa difficulté, et ses séries secondaires ───
   La jauge « à quelle rep c'est devenu dur ? » se remplit avant d'appuyer sur « Série validée ».
   Sur la série en cours (gardé avec la séance, rechargement compris) :
   - set.hard : rep où c'est devenu dur (1…reps), 0 = facile jusqu'au bout, absent = pas noté ;
   - set.bonus : [{ reps, weight, hard }] séries secondaires (dégressif : chacune plus légère que la précédente) ;
   - set.draft : { reps, weight } déjà notés, quand on est revenu sur cette série. */
const MAX_BONUS = 4;
const easyFromHard = (hard, reps) => (hard == null ? null : hard === 0 ? reps : Math.max(0, Math.min(hard, reps) - 1));

/** Position dans la jauge : 1 … reps (dur à partir de cette rep), reps + 1 = facile jusqu'au bout */
const gaugePos = (hard, reps) => (hard == null ? null : hard === 0 ? reps + 1 : Math.max(1, Math.min(hard, reps)));
const gaugeText = (hard, reps) => (hard == null ? px("feelAsk") : feelText(easyFromHard(hard, reps), reps));

/** Les cases : 1 … reps, puis ✓. La rep choisie en orange plein, les suivantes en orange clair */
function gaugeSegs(reps, hard) {
  const many = reps > 12;
  const on = gaugePos(hard, reps);
  return Array.from({ length: reps + 1 }, (_, i) => {
    const pos = i + 1;
    const end = pos > reps;
    const label = end ? "✓" : many && pos !== 1 && pos !== reps && pos % 5 ? "" : String(pos);
    let cls = end ? " gb-end" : "";
    if (on === pos) cls += " is-on";
    else if (on != null && !end) cls += on > reps ? " is-easy" : pos > on ? " is-hard" : "";
    return `<span class="gb-seg${cls}">${label}</span>`;
  }).join("");
}

function gaugeHtml(key, reps, hard) {
  const text = gaugeText(hard, reps);
  const pos = gaugePos(hard, reps);
  return `<p class="gauge-value${hard != null ? " is-set" : ""}">${escapeHtml(text)}</p>
    <div class="gauge-bar${reps > 12 ? " is-many" : ""}" data-gauge-bar="${key}" role="slider" tabindex="0" aria-label="${escapeHtml(px("feelQ"))}" aria-valuemin="1" aria-valuemax="${reps + 1}"${pos ? ` aria-valuenow="${pos}"` : ""} aria-valuetext="${escapeHtml(text)}">${gaugeSegs(reps, hard)}</div>`;
}

/** Met la jauge à jour sans remplacer la barre (le doigt qui glisse dessus ne la perd pas) */
function paintGauge(box, key, reps, hard) {
  if (!box) return;
  if (!(reps > 0)) { box.innerHTML = ""; return; }
  const bar = box.querySelector(".gauge-bar");
  if (!bar || Number(bar.getAttribute("aria-valuemax")) !== reps + 1) { box.innerHTML = gaugeHtml(key, reps, hard); return; }
  const text = gaugeText(hard, reps);
  const pos = gaugePos(hard, reps);
  if (pos) bar.setAttribute("aria-valuenow", String(pos)); else bar.removeAttribute("aria-valuenow");
  bar.setAttribute("aria-valuetext", text);
  bar.innerHTML = gaugeSegs(reps, hard);
  const value = box.querySelector(".gauge-value");
  value.textContent = text;
  value.classList.toggle("is-set", hard != null);
}

/** Toucher une case, ou glisser le doigt le long de la barre (un geste vertical laisse défiler la page) */
function startGaugeDrag(event, bar) {
  if (event.button > 0) return;
  const key = bar.dataset.gaugeBar;
  const x0 = event.clientX, y0 = event.clientY;
  let moved = false, last = null;
  const pick = x => {
    const r = bar.getBoundingClientRect();
    const n = bar.children.length;
    const pos = Math.min(n, Math.max(1, Math.floor(((x - r.left) / r.width) * n) + 1));
    if (pos !== last) { last = pos; onGauge(key, pos); }
  };
  const stop = () => { bar.removeEventListener("pointermove", move); bar.removeEventListener("pointerup", up); bar.removeEventListener("pointercancel", stop); };
  const move = e => {
    if (!moved && (Math.abs(e.clientX - x0) < 6 || Math.abs(e.clientX - x0) < Math.abs(e.clientY - y0))) return;
    moved = true;
    pick(e.clientX);
  };
  const up = e => { stop(); if (!moved) pick(e.clientX); };
  try { bar.setPointerCapture(event.pointerId); } catch { /* rien à capturer */ }
  bar.addEventListener("pointermove", move);
  bar.addEventListener("pointerup", up);
  bar.addEventListener("pointercancel", stop);
}

function gaugeKey(event, bar) {
  const n = bar.children.length;
  const now = Number(bar.getAttribute("aria-valuenow")) || n;
  const next = { ArrowLeft: now - 1, ArrowDown: now - 1, ArrowRight: now + 1, ArrowUp: now + 1, Home: 1, End: n }[event.key];
  if (next == null) return;
  event.preventDefault();
  onGauge(bar.dataset.gaugeBar, Math.min(n, Math.max(1, next)));
}

function feelAllowed(set, timed) { return !!set && !timed && set.kind !== "warmup"; }

/** Jauge de la série en cours, sous les reps et le poids */
function renderMainGauge() {
  const box = $("#set-feel");
  if (!box || !state.workout) return;
  const block = getCurrentBlock(state.workout);
  const set = getCurrentSet(state.workout);
  const exercise = block && getExerciseById(block.exerciseId, state.exercises);
  const reps = Math.max(0, Math.round(Number($("#guided-reps-input").value) || 0));
  const show = feelAllowed(set, isTimed(exercise)) && reps > 0;
  box.hidden = !show;
  if (show) paintGauge(box, "main", reps, set.hard);
}

function bonusAllowed(block, set, timed) {
  if (!block || !set || timed || set.kind === "warmup" || set.kind === "drop") return false;
  // une série secondaire est déjà prévue juste après (programme) : pas besoin d'en ajouter une
  const next = block.sets[state.workout.currentSetIndex + 1];
  return !(next && next.kind === "drop" && next.status === "pending");
}

const bonusList = set => (Array.isArray(set?.bonus) ? set.bonus : set?.bonus ? [set.bonus] : []);

function renderBonus(block, set, timed, kgStep = 2.5) {
  const box = $("#bonus-set");
  if (!box) return;
  const allowed = bonusAllowed(block, set, timed);
  box.classList.toggle("hidden", !allowed);
  const list = allowed ? bonusList(set) : [];
  const open = list.length > 0;
  $("#bonus-toggle").hidden = open;
  $("#bonus-toggle").setAttribute("aria-expanded", String(open));
  $("#bonus-body").hidden = !open;
  if (!open) { $("#bonus-list").innerHTML = ""; return; }
  const many = list.length > 1;
  $("#bonus-title").textContent = t(many ? "bonusTitleMany" : "bonusTitle");
  const step = String(kgStep);
  $("#bonus-list").innerHTML = list.map((item, i) => `<div class="bonus-row" data-bonus-row="${i}">
      <div class="bonus-row-head"><b>${escapeHtml(many ? t("bonusN", { n: i + 1 }) : t("bonusShort"))}</b>
        <button type="button" class="bonus-x" data-bonus-del="${i}" aria-label="${escapeHtml(t("bonusRemoveN", { n: i + 1 }))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
      <div class="bonus-inputs">
        <div class="stepper-field"><label class="label" for="bonus-reps-${i}">${escapeHtml(t("fillReps"))}</label>
          <div class="stepper stepper-sm">
            <button type="button" class="stepper-btn" data-step-for="bonus-reps-${i}" data-step="-1" aria-label="${escapeHtml(t("lessReps"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>
            <input id="bonus-reps-${i}" class="input input-big" type="number" inputmode="numeric" min="0" step="1" value="${Number(item.reps) || 0}" data-bonus-field="${i}:reps">
            <button type="button" class="stepper-btn" data-step-for="bonus-reps-${i}" data-step="1" aria-label="${escapeHtml(t("moreReps"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
          </div></div>
        <div class="stepper-field"><label class="label" for="bonus-weight-${i}">${escapeHtml(t("fillWeight"))}</label>
          <div class="stepper stepper-sm">
            <button type="button" class="stepper-btn" data-step-for="bonus-weight-${i}" data-step="-${step}" aria-label="${escapeHtml(t("lessWeightN", { kg: step.replace(".", ",") }))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>
            <input id="bonus-weight-${i}" class="input input-big" type="number" inputmode="decimal" min="0" step="0.5" value="${Number(item.weight) || 0}" data-bonus-field="${i}:weight">
            <button type="button" class="stepper-btn" data-step-for="bonus-weight-${i}" data-step="${step}" aria-label="${escapeHtml(t("moreWeightN", { kg: step.replace(".", ",") }))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
          </div></div>
      </div>
      <div class="gauge gauge-sm" data-gauge="b${i}">${Number(item.reps) > 0 ? gaugeHtml(`b${i}`, Number(item.reps), item.hard) : ""}</div>
    </div>`).join("");
  $("#bonus-more").hidden = list.length >= MAX_BONUS;
}

function rerenderBonus() {
  const block = getCurrentBlock(state.workout);
  const set = getCurrentSet(state.workout);
  const exercise = block && getExerciseById(block.exerciseId, state.exercises);
  renderBonus(block, set, isTimed(exercise), weightStep(exercise));
}

/** + : une série secondaire de plus, plus légère que la dernière (dégressif) ; 0 : tout retirer */
function addBonus() {
  const set = state.workout && getCurrentSet(state.workout);
  if (!set) return;
  const list = bonusList(set);
  if (list.length >= MAX_BONUS) return;
  const from = list[list.length - 1];
  const reps = from ? Number(from.reps) : (Number($("#guided-reps-input").value) || Number(set.targetReps) || 0);
  const weight = from ? Number(from.weight) : (Number($("#guided-weight-input").value) || 0);
  set.bonus = [...list, { reps: from ? Math.max(3, reps) : dropRepsFrom(reps), weight: dropWeightFrom(weight) }];
  persistWorkout();
  rerenderBonus();
  $(`#bonus-reps-${set.bonus.length - 1}`)?.closest(".bonus-row")?.querySelector(".bonus-x")?.focus({ preventScroll: true });
}

function removeBonus(index = null) {
  const set = state.workout && getCurrentSet(state.workout);
  if (!set) return;
  const list = bonusList(set).filter((_, i) => index != null && i !== index);
  if (list.length) set.bonus = list; else delete set.bonus;
  persistWorkout();
  rerenderBonus();
  if (!list.length) $("#bonus-toggle")?.focus({ preventScroll: true });
}

function onBonusInput(event) {
  const field = event.target.closest("[data-bonus-field]");
  const set = state.workout && getCurrentSet(state.workout);
  if (!field || !set) return;
  const [i, key] = field.dataset.bonusField.split(":");
  const list = bonusList(set);
  const item = list[Number(i)];
  if (!item) return;
  const value = Math.max(0, Number(field.value) || 0);
  item[key] = key === "reps" ? Math.round(value) : value;
  set.bonus = list;
  persistWorkout();
  // le nombre de reps change la jauge de cette série
  if (key === "reps") paintGauge($(`[data-gauge="b${i}"]`), `b${i}`, item.reps, item.hard);
}

/** Jauge touchée (série en cours ou série secondaire) : position 1…reps = dur à partir de cette rep, reps + 1 = facile */
function onGauge(key, position) {
  const set = state.workout && getCurrentSet(state.workout);
  if (!set) return;
  if (key === "main") {
    const reps = Math.max(0, Math.round(Number($("#guided-reps-input").value) || 0));
    if (!reps) return;
    set.hard = Number(position) > reps ? 0 : Math.max(1, Number(position));
    persistWorkout();
    renderMainGauge();
  } else {
    const i = Number(key.slice(1));
    const list = bonusList(set);
    const item = list[i];
    if (!item || !(item.reps > 0)) return;
    item.hard = Number(position) > item.reps ? 0 : Math.max(1, Number(position));
    set.bonus = list;
    persistWorkout();
    paintGauge($(`[data-gauge="b${i}"]`), key, item.reps, item.hard);
  }
}

function handleNext() {
  if (!state.workout) return;

  const reps = Number($("#guided-reps-input").value);
  const weight = Number($("#guided-weight-input").value);
  const exerciseBefore = state.workout.currentExerciseIndex;
  const setBefore = state.workout.currentSetIndex;
  const current = getCurrentSet(state.workout);
  const hard = current?.hard;
  const bonus = bonusList(current).filter(item => Number(item.reps) > 0);
  if (current) { delete current.bonus; delete current.hard; delete current.draft; }
  completeCurrentSet(state.workout, reps, weight);
  const doneSet = state.workout.blocks[exerciseBefore]?.sets?.[setBefore];
  // la difficulté notée pendant la saisie
  if (doneSet && hard != null && reps > 0) setFeel(state.workout, exerciseBefore, setBefore, easyFromHard(hard, reps));
  // les séries secondaires ouvertes sous la série : enregistrées tout de suite, juste après elle, dans l'ordre
  bonus.forEach((item, i) => addDoneDropSet(state.workout, exerciseBefore, setBefore + i, {
    reps: item.reps, weight: item.weight, easy: item.hard == null ? null : easyFromHard(item.hard, Number(item.reps) || 0), at: doneSet?.at
  }));
  const doneBlock = state.workout.blocks[exerciseBefore];
  const doneExercise = doneBlock && getExerciseById(doneBlock.exerciseId, state.exercises);
  state.formFor = doneBlock && !doneBlock.sets.some(s => s.status === "pending")
    && wouldGoUp({ exercise: doneExercise, block: doneBlock, range: doneBlock.range || { min: 8, max: 12 } }) ? exerciseBefore : null;
  if (state.workout.currentExerciseIndex !== exerciseBefore && !isWorkoutComplete(state.workout)) saveWorkoutToAccount();
  // une baisse de charge, ou le second exercice d'un enchaînement, se fait sans repos
  if (isWorkoutComplete(state.workout) || state.workout.chain || getCurrentSet(state.workout)?.kind === "drop") stopRest();
  else startRest(getCurrentBlock(state.workout)?.restSeconds || 60);
  // pas de message « série enregistrée » : la ligne « série précédente » en bas le montre déjà
  renderWorkout();
}

function skipSetFlow() {
  if (!state.workout) return;
  const current = getCurrentSet(state.workout);
  if (current) { delete current.bonus; delete current.hard; delete current.draft; }
  skipCurrentSet(state.workout);
  renderWorkout();
}

function skipExerciseFlow() {
  if (!state.workout) return;
  const snapshot = snapshotWorkout();
  skipCurrentExercise(state.workout);
  if (!isWorkoutComplete(state.workout)) saveWorkoutToAccount();
  renderWorkout();
  offerUndo(snapshot, t("exerciseSkipped"));
}

/* Le repos se calcule à partir de son heure de fin : le téléphone peut mettre
   l'appli en pause (écran éteint, autre appli), le temps continue quand même. */
function startRest(seconds) {
  stopRest();
  document.body.classList.add("resting");
  state.restEndsAt = Date.now() + seconds * 1000;
  state.restStartedAt = Date.now();
  $("#rest-bar").classList.remove("hidden");
  renderSetCheck();
  state.restInterval = setInterval(tickRest, 500);
  tickRest();
  syncPhoneCard();
}

function tickRest() {
  if (!state.restInterval) return;
  state.restRemaining = Math.max(0, Math.ceil((state.restEndsAt - Date.now()) / 1000));
  updateRestUi();
  if (state.restRemaining <= 0) {
    stopRest();
    showToast(t("restFinished"));
    restOver();
  }
}

/** Repos fini : le téléphone vibre (Android) et le bouton « Série validée » s'allume */
function restOver() {
  if (document.visibilityState !== "visible") return;
  try { navigator.vibrate?.([220, 120, 220]); } catch { /* sans vibreur */ }
  document.body.classList.remove("rest-over");
  void document.body.offsetWidth;
  document.body.classList.add("rest-over");
  setTimeout(() => document.body.classList.remove("rest-over"), 2400);
}

function updateRestUi() {
  const text = formatDuration(state.restRemaining * 1000);
  $("#rest-countdown").textContent = text;
  // hors de l'écran de séance : le bandeau « Séance en cours » montre aussi le repos
  const rest = document.querySelector("#workout-return .workout-return-rest");
  if (rest) rest.textContent = state.restInterval ? t("restLeft", { time: text }) : "";
}

function stopRest() {
  document.body.classList.remove("resting");
  clearInterval(state.restInterval);
  state.restInterval = null;
  state.restEndsAt = 0;
  $("#rest-bar").classList.add("hidden");
  const rest = document.querySelector("#workout-return .workout-return-rest");
  if (rest) rest.textContent = "";
  syncPhoneCard();
}

/* ─── En bas : la série précédente, et « Revenir » ───
   Dès la première série, une ligne rappelle la série d'avant (et sa difficulté) avec « Revenir » :
   elle redevient la série en cours, pour la corriger, la refaire ou la passer. Ça se répète série après série.
   Après la dernière série d'un exercice qui monterait de charge : « mouvement propre ? ». */

function clearSetCheck() {
  state.formFor = null;
}

function setTitle(blockIndex, setIndex) {
  const block = state.workout?.blocks?.[blockIndex];
  const set = block?.sets?.[setIndex];
  if (!set) return "";
  const exercise = getExerciseById(block.exerciseId, state.exercises);
  const n = set.kind === "drop" ? t("dropShort") : `S${setNumber(block, setIndex)}`;
  const what = set.status === "skipped" ? t("setChipSkipped") : setLabel(set, isTimed(exercise));
  // l'exercice est fini : on rappelle duquel on parle
  const name = blockIndex !== state.workout.currentExerciseIndex ? `${exerciseNameById(block.exerciseId)} · ` : "";
  return `${name}${n} · ${what}`;
}

/** « S2 · 9 × 110 kg · dur à partir de la rep 6 + 2 séries secondaires » */
function stepTitle(step) {
  const block = state.workout?.blocks?.[step.b];
  const set = block?.sets?.[step.s];
  if (!set) return "";
  const drops = step.group.length - 1;
  const feel = set.status === "done" && Number.isFinite(set.easy) ? ` · ${feelText(set.easy, Number(set.reps) || 0)}` : "";
  const more = drops > 0 ? ` + ${drops} ${t("dropShort")}` : "";
  return `${setTitle(step.b, step.s)}${more}${feel}`;
}

function renderSetCheck() {
  const box = $("#set-check");
  if (!box) return;
  const w = state.workout;
  const prev = w && !isWorkoutComplete(w) ? lastStep(w) : null;
  const showForm = state.formFor != null && !!w?.blocks?.[state.formFor];
  const show = !!w && (!!prev || showForm);
  box.classList.toggle("hidden", !show);
  if (!show) return;
  $("#set-check-kicker").hidden = !prev;
  $("#set-check-title").textContent = prev ? stepTitle(prev) : "";
  $("#set-undo-btn").classList.toggle("hidden", !prev);

  const form = $("#rest-form");
  form.classList.toggle("hidden", !showForm);
  if (showForm) {
    $("#rest-form-q").textContent = px("formQ");
    $("#rest-form-hint").textContent = px("formHint");
    $("[data-form-set=\"ok\"]").textContent = px("formOk");
    $("[data-form-set=\"fix\"]").textContent = px("formFix");
    w.blocks[state.formFor].formAsked = true;
    const current = w.blocks[state.formFor].form;
    $all("[data-form-set]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.formSet === current)));
  }
}

/** « Revenir » : la série d'avant redevient la série en cours, avec ce qui avait été noté */
function goBackSet() {
  if (!state.workout || !stepBack(state.workout)) return;
  clearSetCheck();
  stopRest();
  persistWorkout();
  if (state.activeView !== "workout") setView("workout");
  renderWorkout();
  const card = $("#view-workout .guided-card");
  if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

/** Avant d'enregistrer la séance : « mouvement propre ? » pour les exercices qui ont gagné une charge
    sans que la question ait pu être posée, et « Revenir à la série précédente » si on a validé par erreur.
    always : juste après la dernière série (on peut encore revenir) ; sinon (bouton Arrêter) seulement s'il y a une question. */
function askBeforeFinish(done, { always = false } = {}) {
  const w = state.workout;
  if (!w || state.endSheetOpen) return;
  if (w.endAsked) { done(); return; }
  const forms = w.blocks.map((block, index) => ({ block, index })).filter(({ block }) => !block.form && !block.formAsked
    && block.sets.some(set => set.status === "done")
    && wouldGoUp({ exercise: getExerciseById(block.exerciseId, state.exercises), block, range: block.range || { min: 8, max: 12 } }));
  const canBack = !!lastStep(w);
  if (!forms.length && !(always && canBack)) { done(); return; }
  w.endAsked = true;
  persistWorkout();
  state.endSheetOpen = true;
  let finished = false;
  const { sheet, close } = openSheet({ small: true, labelledBy: "end-q-title", onClose: () => {
    state.endSheetOpen = false;
    if (!finished) { finished = true; done(); }
  } });
  const name = block => escapeHtml(exerciseNameById(block.exerciseId));
  sheet.innerHTML = `<div class="tl-sheet-inner end-q">
    <h2 id="end-q-title" class="tl-sheet-title" tabindex="-1">${escapeHtml(px("endTitle"))}</h2>
    ${forms.length ? `<p class="end-q-sub">${escapeHtml(px("formQ"))} <span>${escapeHtml(px("formHint"))}</span></p>
    <ul class="end-q-forms">${forms.map(({ block, index }) => `<li class="rest-form"><b class="end-q-ex">${name(block)}</b>
      <span class="rest-form-btns"><button type="button" class="btn btn-surface btn-sm" data-end-form="${index}" data-v="ok" aria-pressed="false">${escapeHtml(px("formOk"))}</button><button type="button" class="btn btn-surface btn-sm" data-end-form="${index}" data-v="fix" aria-pressed="false">${escapeHtml(px("formFix"))}</button></span></li>`).join("")}</ul>` : ""}
    <button type="button" class="btn btn-primary btn-grow end-q-done">${escapeHtml(px("endDone"))}</button>
    ${canBack ? `<button type="button" class="set-undo end-q-undo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg><span>${escapeHtml(t("backToPrev"))}</span></button>` : ""}
  </div>`;
  sheet.querySelector("#end-q-title")?.focus();
  sheet.addEventListener("click", event => {
    if (event.target.closest(".end-q-undo")) {
      finished = true;
      close();
      goBackSet();
      return;
    }
    const button = event.target.closest("[data-end-form]");
    if (button) {
      setForm(w, Number(button.dataset.endForm), button.dataset.v);
      sheet.querySelectorAll(`[data-end-form="${button.dataset.endForm}"]`).forEach(b => b.setAttribute("aria-pressed", String(b === button)));
      return;
    }
    if (event.target.closest(".end-q-done")) close();
  });
}

function onFormSet(value) {
  if (state.formFor == null || !state.workout) return;
  setForm(state.workout, state.formFor, value);
  persistWorkout();
  showToast(px(value === "fix" ? "formSavedFix" : "formSavedOk"));
  state.formFor = null;
  renderSetCheck();
}

function addRest(seconds) {
  if (!state.restInterval) return;
  state.restEndsAt = Math.max(Date.now(), state.restEndsAt + seconds * 1000);
  tickRest();
  syncPhoneCard();
}

/* ─── Appli Android : la séance sur l'écran verrouillé (js/telephone.js) ───
   La carte suit la séance : exercice, série à faire, repos qui défile ; ses boutons
   « Série validée », « +30 s » et « Passer » font comme ceux de l'appli. */
function syncPhoneCard() {
  if (!Phone.available()) return;
  const workout = state.workout;
  if (!workout) { Phone.card(null); return; }
  Phone.askOnce();
  const tx = Phone.text;
  if (isWorkoutComplete(workout)) {
    Phone.card({ title: tx("allDone"), text: tx("allDoneText"), startedAt: workout.startedAt || 0 });
    return;
  }
  const block = getCurrentBlock(workout);
  const exercise = block && getExerciseById(block.exerciseId, state.exercises);
  if (!block) { Phone.card(null); return; }
  const name = exercise ? getExerciseName(exercise) : exerciseNameById(block.exerciseId);
  const reps = $("#guided-reps-input")?.value || "0";
  const kg = Number($("#guided-weight-input")?.value) || 0;
  const what = isTimed(exercise) ? `${reps} s` : kg ? `${reps} × ${new Intl.NumberFormat(i18n.getLocale(), { maximumFractionDigits: 2 }).format(kg)} kg` : `${reps} reps`;
  const line = Phone.fill(tx("setLine"), { n: setNumber(block, workout.currentSetIndex), total: workSetCount(block), what });
  const nextBlock = workout.blocks.find((b, i) => i > workout.currentExerciseIndex && b.sets.some(set => set.status === "pending"));
  const resting = !!state.restInterval && state.restEndsAt > Date.now();
  Phone.card({
    title: name,
    text: line,
    next: nextBlock ? Phone.fill(tx("next"), { name: exerciseNameById(nextBlock.exerciseId) }) : "",
    restEndsAt: resting ? state.restEndsAt : 0,
    restFrom: resting ? state.restStartedAt || 0 : 0,
    startedAt: workout.startedAt || 0,
    doneLabel: tx("done"),
    moreLabel: "+30 s",
    skipLabel: tx("skip"),
    restText: Phone.fill(tx("restLine"), { what: line }),
    restLabel: tx("restLabel"),
    afterRest: Phone.fill(tx("afterRest"), { what: line }),
    alertTitle: tx("restOver"),
    alertText: `${name} · ${line}`
  });
}

/** Boutons de la carte sur l'écran verrouillé */
function onPhoneAction(action) {
  if (!state.workout) return;
  if (action === "done") handleNext();
  else if (action === "rest30") addRest(30);
  else if (action === "skipRest") stopRest();
}

/** Appli ouverte depuis une notification */
function onPhoneOpen(target) {
  if (!state.user) return;
  if (target === "workout" && state.workout) { setView("workout"); return; }
  setView("home");
  if (target === "flame") setTimeout(focusStreakCard, 300);
}

/* Changer d'exercice (similaire ou n'importe lequel) ou en ajouter un pendant la séance */
let pickerMode = "replace";
function openExercisePicker(mode = "replace") {
  if (!state.workout) return;
  pickerMode = mode;
  const head = $("#modal-similar .modal-head h3");
  if (head) head.textContent = t(mode === "add" ? "pickerAddTitle" : "similarExercises");
  let search = $("#similar-search");
  if (!search) {
    $("#similar-list").insertAdjacentHTML("beforebegin", `<input id="similar-search" class="input similar-search" type="search" autocomplete="off">`);
    search = $("#similar-search");
    search.addEventListener("input", () => openSimilarModal());
  }
  search.placeholder = t("pickerSearch");
  search.value = "";
  openSimilarModal();
}

function pickExercise(exerciseId) {
  closeModal("modal-similar");
  if (pickerMode === "add") {
    const index = addExercise(state.workout, exerciseId, state.exercises, state.sessionLogs);
    if (index < 0) return;
    persistWorkout();
    if (isWorkoutMapOpen()) refreshWorkoutMap();
    else renderWorkout();
    showToast(t("exerciseAdded", { name: exerciseNameById(exerciseId) }));
    return;
  }
  replaceCurrentExercise(state.workout, exerciseId, state.exercises, state.sessionLogs);
  persistWorkout();
  renderWorkout();
  showToast(t("exerciseReplaced"));
}

function openSimilarModal() {
  if (!state.workout) return;

  const block = getCurrentBlock(state.workout);
  const currentExercise = getExerciseById(block.exerciseId, state.exercises);
  const query = ($("#similar-search")?.value || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const norm = text => String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  // sans recherche : les similaires (pour changer) ou ceux du même type (pour ajouter) ; avec : tous les exercices
  const list = query
    ? state.exercises.filter(exercise => norm(getExerciseName(exercise)).includes(query) || norm(exercise.name).includes(query)).slice(0, 30)
    : pickerMode === "add"
      ? state.exercises.filter(exercise => exercise.type === state.workout.type && !state.workout.blocks.some(b => b.exerciseId === exercise.id)).slice(0, 8)
      : getSimilarExercises(currentExercise, state.exercises, 8);

  $("#similar-list").innerHTML = list.length ? list.map(exercise => {
    const meta = getExerciseMeta(exercise);
    return `
      <div class="exercise-item">
        <div class="exercise-item-head">
          <div class="ex-row">
            ${exerciseThumb(exercise)}
            <div class="ex-row-text">
              <div class="item-title">${getExerciseName(exercise)}</div>
              <div class="item-subtitle">${[meta.type, meta.muscleFocus].filter(Boolean).join(" · ")}</div>
              <div class="small-meta">${[meta.equipment, meta.difficulty].filter(Boolean).join(" · ")}</div>
            </div>
          </div>
          <button class="btn btn-primary btn-sm" data-replace-id="${exercise.id}">${t("choose")}</button>
        </div>
      </div>
    `;
  }).join("") : `<div class="card">${t("noSimilarExercises")}</div>`;
  // aucun ne convient : créer son propre exercice, qui remplace celui-ci
  $("#similar-list").insertAdjacentHTML("beforeend", `<button type="button" class="btn btn-surface btn-block similar-create" data-similar-create>${escapeHtml(t("similarCreate"))}</button>`);
  $("#similar-list [data-similar-create]").addEventListener("click", () => {
    closeModal("modal-similar");
    const mode = pickerMode;
    openCustomExercise({ name: $("#similar-search")?.value || "", onCreated: exercise => {
      if (!state.workout) return;
      pickerMode = mode;
      pickExercise(exercise.id);
    } });
  });

  $all("[data-replace-id]").forEach(button => {
    button.addEventListener("click", () => pickExercise(button.dataset.replaceId));
  });

  openModal("modal-similar");
}

function openExerciseDetails() {
  if (!state.workout) return;
  const block = getCurrentBlock(state.workout);
  const exercise = getExerciseById(block.exerciseId, state.exercises);
  if (!exercise) return;
  renderExerciseDetails(exercise);
  openModal("modal-details");
}

function showExerciseDetails(exerciseId) {
  const exercise = getExerciseById(exerciseId, state.exercises);
  if (!exercise) return;
  renderExerciseDetails(exercise);
  openModal("modal-details");
}

function renderExerciseDetails(exercise) {
  const startImage = loadExerciseImage(exercise, "start");
  const endImage = loadExerciseImage(exercise, "end");
  const similarExercises = getSimilarExercises(exercise, state.exercises, 6);
  const lang = i18n.getLanguage();
  // exercices ajoutés par TrackLift : textes en français (repli sur le français si l'anglais manque)
  const frText = Boolean(exercise.description_fr);
  const pickText = (fr, en) => (lang === "fr" && fr?.length ? fr : (en?.length ? en : fr));
  const englishOnly = lang === "fr" && !exercise.custom && !frText;
  const description = pickText(exercise.description_fr, exercise.description) || "-";
  const instructions = pickText(exercise.instructions_fr, exercise.instructions) || [];
  const instructionsHtml = instructions.length ? `<ol class="tips-list">${instructions.map(item => `<li>${item}</li>`).join("")}</ol>` : "-";
  const tips = pickText(exercise.tips_fr, exercise.tips) || [];
  const tipsHtml = tips.length ? `<ul class="tips-list">${tips.map(item => `<li>${item}</li>`).join("")}</ul>` : "-";
  const meta = getExerciseMeta(exercise);
  const exerciseDisplayName = getExerciseName(exercise);
  const musclesLabel = primaryMusclesLabel(exercise, lang);

  const detailsModal = $("#modal-details");
  if (detailsModal) detailsModal.dataset.currentExerciseId = exercise.id;

  // Use GIF from ExerciseDB if available, otherwise fall back to static images
  const hasGif = false;
  // pas d'illustration (exercices ajoutés sans dessin) : on n'affiche pas deux cadres vides
  const imageHtml = !startImage.urls.length ? "" : hasGif
    ? `<div class="detail-gif-container mb-12">
        <div class="detail-block">
          <div class="meta-label">${t("animatedDemo")}</div>
          <img class="detail-gif" src="${exercise.gifUrl}" alt="${exerciseDisplayName}" loading="lazy">
        </div>
      </div>`
    : `<div class="detail-grid mb-12">
        <div class="detail-block">
          <div class="meta-label">${t("startMovement")}</div>
          <img class="detail-photo" id="img-detail-start" alt="${t("startMovement")} ${exerciseDisplayName}">
        </div>
        <div class="detail-block">
          <div class="meta-label">${t("endMovement")}</div>
          <img class="detail-photo" id="img-detail-end" alt="${t("endMovement")} ${exerciseDisplayName}">
        </div>
      </div>`;

  $("#exercise-details").innerHTML = `
    ${exercise.custom ? `<div class="section-actions mb-12"><span class="custom-tag">${t("customBadge")}</span><button type="button" class="btn btn-surface btn-sm" data-edit-custom>${t("customEdit")}</button></div>` : ""}
    <div class="detail-block">
      <div class="item-title">${exerciseDisplayName}</div>
      <div class="item-subtitle">${[meta.type, musclesLabel].filter(Boolean).join(" · ")}</div>
      <div class="small-meta">${[meta.equipment, meta.difficulty, meta.contractionType].filter(Boolean).join(" · ")}</div>
    </div>
    ${imageHtml}
    ${(exercise.primary_muscles || []).length ? `<div class="detail-block">
      <div class="meta-label">${t("musclesWorked")}</div>
      ${muscleMapHtml(exercise, { size: "md", label: musclesLabel })}
      ${muscleChipsHtml(exercise, { lang, labels: { primary: t("primaryMuscles"), secondary: t("secondaryMuscles") } })}
      <div class="mm-credit">${t("muscleMapCredit")}</div>
    </div>` : ""}
    ${englishOnly ? `<p class="detail-note">${t("noFrenchText")}</p>` : `
    <div class="detail-block">
      <div class="meta-label">${t("description")}</div>
      <div class="description-text">${description}</div>
    </div>
    <div class="detail-block">
      <div class="meta-label">${t("instructions")}</div>
      <div>${instructionsHtml}</div>
    </div>
    <div class="detail-block">
      <div class="meta-label">${t("tips")}</div>
      <div>${tipsHtml}</div>
    </div>`}
    <div class="detail-block">
      <div class="meta-label">${t("similar")}</div>
      <div class="detail-list">${similarExercises.map(item => `<span class="badge badge-link" data-similar-id="${item.id}">${getExerciseName(item)}</span>`).join("") || "-"}</div>
    </div>
  `;

  // Apply static image fallbacks only when not using GIF
  if (!hasGif) {
    applyImageFallback($("#img-detail-start"), startImage.urls, startImage.fallback);
    applyImageFallback($("#img-detail-end"), endImage.urls, endImage.fallback);
  }

  $("#exercise-details [data-edit-custom]")?.addEventListener("click", () => openCustomExercise({ exercise }));

  $("#exercise-details").querySelectorAll("[data-similar-id]").forEach(badge => {
    badge.addEventListener("click", () => {
      const similarExercise = getExerciseById(badge.dataset.similarId, state.exercises);
      if (similarExercise) renderExerciseDetails(similarExercise);
    });
  });
}

function updateUILanguage() {
  applyStaticTranslations();
  if (state.user) renderMyAvatar();
  if (state.activeView === "potes") mountPotes($("#view-potes"));

  if (state.profile) {
    renderHome();
    renderPrograms();
    renderExerciseFilters();
    renderExerciseList();
    renderProgress();

    if (state.currentProgramId) {
      const currentProgram = state.programs.find(item => item.id === state.currentProgramId);
      if (currentProgram) {
        $("#detail-program-title").textContent = currentProgram.name;
        $("#detail-program-desc").textContent = currentProgram.description || "";
        renderProgSessions(currentProgram);
      }
    }
  }

  if (state.workout) {
    renderWorkout();
  }

  const detailsModal = $("#modal-details");
  if (detailsModal && !detailsModal.classList.contains("hidden")) {
    const currentExerciseId = detailsModal.dataset.currentExerciseId;
    if (currentExerciseId) {
      const exercise = getExerciseById(currentExerciseId, state.exercises);
      if (exercise) renderExerciseDetails(exercise);
    }
  }

  const similarModal = $("#modal-similar");
  if (similarModal && !similarModal.classList.contains("hidden")) {
    openSimilarModal();
  }
  renderWorkoutReturn();

  const launcherModal = $("#modal-launcher");
  if (launcherModal && !launcherModal.classList.contains("hidden")) {
    renderLauncher();
  }

  const weightModal = $("#modal-weight");
  if (weightModal && !weightModal.classList.contains("hidden")) {
    openWeightModal();
  }

  const manageModal = $("#modal-manage-exercises");
  if (manageModal && !manageModal.classList.contains("hidden")) {
    renderManageExercisesList();
  }
}

function stopWorkout() {
  clearSavedWorkout();
  state.workout = null;
  Social.queuePublish();
  stopRest();
  closeModal("modal-stop");
  setView("home");
  showToast(t("sessionStopped"));
}

function finishWorkout({ endedAt } = {}) {
  // les séries pas encore faites comptent comme passées
  state.workout.blocks.forEach(block => block.sets.forEach(set => { if (set.status === "pending") set.status = "skipped"; }));
  const previousLogs = state.sessionLogs;
  const log = buildSessionLogFromWorkout(state.workout, state.exercises, endedAt);
  // la copie de secours part avec le même enregistrement que la séance
  clearSavedWorkout({ save: false });
  const recap = buildRecap(log, previousLogs);
  const levelBefore = currentLevel();
  DB.saveSessionLog(log);
  state.sessionLogs = DB.getSessionLogs();
  Health.afterWorkout(log);
  // vraie séance (3 séries ou plus) : les séances de groupe de ce jour sont validées
  const doneSets = (log.exercises || []).reduce((n, ex) => n + (ex.sets || []).filter(set => set.status === "done").length, 0);
  if (doneSets >= 3) { Groups.markDone(localDayKey(log.date)); Plans.markDone(localDayKey(log.date)); }
  Duels.push();
  shareSessionWithPotes(recap);
  state.workout = null;
  stopRest();
  renderHome();
  setView("home");
  openRecap({ ...recap, log });
  setTimeout(() => announceLevel(levelBefore), 1200);
  setTimeout(afterProgress, 3600);
}

/* ─── Séance en cours : jamais perdue ───
   Gardée sur le téléphone à chaque changement (Safari peut recharger la page quand on change
   d'appli), et sur le compte avec « Sauvegarder » ou à la fin de chaque exercice. */
const WORKOUT_AUTO_RESUME = 3 * 3600000;   // moins de 3 h : on reprend directement
const WORKOUT_MAX_AGE = 7 * 86400000;      // plus d'une semaine : oubliée
const workoutKey = () => (state.user ? `tl-workout-${state.user.id}` : null);

function workoutEntry() {
  return {
    workout: state.workout,
    savedAt: Date.now(),
    restEndsAt: state.restInterval ? state.restEndsAt : null,
    draft: {
      exercise: state.workout.currentExerciseIndex,
      set: state.workout.currentSetIndex,
      reps: $("#guided-reps-input")?.value ?? "",
      weight: $("#guided-weight-input")?.value ?? ""
    }
  };
}

function persistWorkout() {
  const key = workoutKey();
  if (!key || !state.workout || isWorkoutComplete(state.workout)) return;
  try { localStorage.setItem(key, JSON.stringify(workoutEntry())); }
  catch (err) { console.warn("[Séance] copie locale impossible", err); }
}

function saveWorkoutToAccount() {
  if (!state.workout || isWorkoutComplete(state.workout)) return;
  persistWorkout();
  DB.setActiveWorkout(JSON.parse(JSON.stringify(workoutEntry())));
}

function clearSavedWorkout({ save = true } = {}) {
  const key = workoutKey();
  if (key) { try { localStorage.removeItem(key); } catch { /* rien à effacer */ } }
  if (DB.getActiveWorkout()) DB.setActiveWorkout(null, { save });
}

/** Au démarrage : une séance pas finie ? Récente, on la reprend ; plus ancienne, on demande. */
function resumeSavedWorkout() {
  const key = workoutKey();
  let local = null;
  try { local = JSON.parse(localStorage.getItem(key) || "null"); } catch { local = null; }
  const valid = entry => Array.isArray(entry?.workout?.blocks) && entry.workout.blocks.length && Number.isFinite(entry.savedAt);
  const entry = [local, DB.getActiveWorkout()].filter(valid).sort((a, b) => b.savedAt - a.savedAt)[0];
  if (!entry) return false;
  const age = Date.now() - entry.savedAt;
  const finishedElsewhere = state.sessionLogs.some(log => log.workoutId && log.workoutId === entry.workout.id);
  if (age > WORKOUT_MAX_AGE || finishedElsewhere || isWorkoutComplete(entry.workout)) {
    clearSavedWorkout();
    return false;
  }
  if (age < WORKOUT_AUTO_RESUME) {
    applySavedWorkout(entry);
    setTimeout(() => showToast(t("workoutResumed")), 400);
  } else openResumePrompt(entry);
  return true;
}

function applySavedWorkout(entry) {
  state.workout = entry.workout;
  setView("workout");
  const draft = entry.draft;
  if (draft && draft.exercise === state.workout.currentExerciseIndex && draft.set === state.workout.currentSetIndex) {
    if (draft.reps !== "" && draft.reps != null) $("#guided-reps-input").value = draft.reps;
    if (draft.weight !== "" && draft.weight != null) $("#guided-weight-input").value = draft.weight;
    renderMainGauge();
    renderWorkoutTools();
  }
  const restLeft = entry.restEndsAt ? Math.round((entry.restEndsAt - Date.now()) / 1000) : 0;
  if (restLeft > 0) startRest(restLeft);
}

function openResumePrompt(entry) {
  const workout = entry.workout;
  const sets = workout.blocks.flatMap(block => block.sets);
  const total = sets.length;
  const done = sets.filter(set => set.status === "done").length;
  const anyDone = done > 0;
  const started = new Date(workout.startedAt || entry.savedAt);
  const locale = i18n.getLocale();
  const text = t("resumeText", {
    name: workout.sessionName,
    date: started.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" }),
    time: started.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }),
    done, total
  });
  const el = document.createElement("div");
  el.className = "modal resume-modal";
  el.innerHTML = `<div class="modal-card resume-card" role="dialog" aria-modal="true" aria-labelledby="resume-title">
      <div class="modal-head"><h3 id="resume-title">${escapeHtml(t("resumeTitle"))}</h3></div>
      <p class="resume-text">${escapeHtml(text)}</p>
      <div class="resume-actions">
        <button type="button" class="btn btn-primary btn-block" data-resume="go">${escapeHtml(t("resumeGo"))}</button>
        ${anyDone ? `<button type="button" class="btn btn-surface btn-block" data-resume="finish">${escapeHtml(t("resumeFinish"))}</button>` : ""}
        <button type="button" class="btn btn-surface btn-block" data-resume="drop">${escapeHtml(t("resumeDrop"))}</button>
      </div>
    </div>`;
  document.body.appendChild(el);
  el.querySelector('[data-resume="go"]').focus();
  el.addEventListener("click", event => {
    const action = event.target.closest("[data-resume]")?.dataset.resume;
    if (!action) return;
    el.remove();
    if (action === "go") applySavedWorkout(entry);
    else if (action === "finish") {
      // enregistrée avec l'heure de la dernière série, pas celle d'aujourd'hui
      state.workout = entry.workout;
      finishWorkout({ endedAt: entry.savedAt });
    } else {
      clearSavedWorkout();
      showToast(t("resumeDropped"));
    }
  });
}

/* ─── Vue d'ensemble de la séance ─── */
function openSessionMap() {
  if (!state.workout || isWorkoutComplete(state.workout)) return;
  openWorkoutMap({
    container: $("#view-workout"),
    layout: $("#view-workout .guided-layout"),
    getWorkout: () => state.workout,
    exerciseOf: id => {
      const exercise = getExerciseById(id, state.exercises);
      return exercise ? { name: getExerciseName(exercise), timed: isTimed(exercise) } : null;
    },
    onEdit: (blockIndex, setIndex, patch) => {
      if (!updateSet(state.workout, blockIndex, setIndex, patch)) return;
      persistWorkout();
      showToast(t("wmEdited", { n: setNumber(state.workout.blocks[blockIndex], setIndex) }));
    },
    onAddExercise: () => openExercisePicker("add"),
    onRemove: blockIndex => {
      if (!state.workout) return false;
      if (state.workout.blocks.length < 2) { showToast(t("wmKeepOne")); return false; }
      const snapshot = snapshotWorkout();
      const name = exerciseNameById(state.workout.blocks[blockIndex]?.exerciseId);
      if (!removeBlock(state.workout, blockIndex)) return false;
      clearSetCheck();
      persistWorkout();
      showToast(t("wmRemoved", { name }), { label: t("undo"), onClick: () => { state.workout = snapshot; persistWorkout(); refreshWorkoutMap(); } });
      return true;
    },
    onMove: (from, to) => {
      if (!state.workout || !moveBlock(state.workout, from, to)) return false;
      persistWorkout();
      return true;
    },
    onSuperset: blockIndex => {
      if (!state.workout) return;
      const on = toggleSuperset(state.workout, blockIndex);
      persistWorkout();
      showToast(t(on ? "supersetOn" : "supersetOff"));
    },
    onAddSet: blockIndex => {
      const setIndex = addDoneSet(state.workout, blockIndex);
      if (setIndex < 0) return -1;
      persistWorkout();
      showToast(t("wmSetAdded"));
      return setIndex;
    },
    onJump: blockIndex => {
      if (!state.workout || !goToBlock(state.workout, blockIndex)) return;
      persistWorkout();
      const exercise = getExerciseById(getCurrentBlock(state.workout)?.exerciseId, state.exercises);
      showToast(t("wmJumped", { name: exercise ? getExerciseName(exercise) : t("exerciseFallback") }));
    },
    onReopen: blockIndex => {
      if (!state.workout || !reopenBlock(state.workout, blockIndex)) return;
      persistWorkout();
      const exercise = getExerciseById(getCurrentBlock(state.workout)?.exerciseId, state.exercises);
      showToast(t("wmJumped", { name: exercise ? getExerciseName(exercise) : t("exerciseFallback") }));
    },
    onDetails: id => {
      const detailsModal = $("#modal-details");
      if (detailsModal) detailsModal.style.zIndex = "60";
      showExerciseDetails(id);
    },
    onClose: () => { if (state.activeView === "workout") renderWorkout(); }
  });
}

/** Durée, séries, volume et records battus par rapport aux séances précédentes */
function buildRecap(log, previousLogs) {
  let sets = 0, volume = 0, reps = 0;
  const records = [];
  const compare = [];
  for (const ex of log.exercises) {
    const done = ex.sets.filter(set => set.status === "done");
    sets += done.length;
    reps += done.reduce((sum, set) => sum + (Number(set.reps) || 0), 0);
    volume += done.reduce((sum, set) => sum + (Number(set.reps) || 0) * (Number(set.weight) || 0), 0);
    const line = compareWithLastTime(ex, done, previousLogs, log);
    if (line) compare.push(line);
    // règle commune avec la partie Potes (records du mois, notifications) : js/social-stats.js
    const record = findRecord(ex, previousLogs);
    if (record) {
      const exercise = getExerciseById(ex.exerciseId, state.exercises);
      records.push({ name: exercise ? getExerciseName(exercise) : ex.exerciseName, weight: record.weight, gain: record.gain });
    }
  }
  return { duration: log.durationMs, sets, volume: Math.round(volume), reps, records, compare, name: log.sessionName };
}

/** Meilleure série du jour contre la dernière fois : charge si chargé, sinon répétitions (ou secondes) */
function compareWithLastTime(ex, done, previousLogs, log = null) {
  const work = done.filter(set => set.kind !== "warmup");
  if (!work.length) return null;
  const exercise = getExerciseById(ex.exerciseId, state.exercises);
  const timed = isTimed(exercise);
  const loaded = work.some(set => Number(set.weight) > 0);
  const score = set => loaded ? Number(set.weight) || 0 : Number(set.reps) || 0;
  const best = work.reduce((a, b) => (score(b) > score(a) || (score(b) === score(a) && (Number(b.reps) || 0) > (Number(a.reps) || 0)) ? b : a));
  const last = findLatestExerciseLog(ex.exerciseId, previousLogs, log ? { sessionName: log.sessionName, programId: log.programId } : null);
  const lastWork = (last?.sets || []).filter(set => set.status === "done" && set.kind !== "warmup");
  const lastBest = lastWork.length ? Math.max(...lastWork.map(score)) : null;
  // fait bien plus tard dans la séance que la dernière fois : un peu moins, c'est normal
  const later = ex.pos != null && last?.pos != null && Number(ex.pos) >= Number(last.pos) + 2;
  return {
    name: exercise ? getExerciseName(exercise) : ex.exerciseName,
    best: setLabel(best, timed),
    later,
    delta: lastBest === null ? null : score(best) - lastBest,
    unit: loaded ? "kg" : timed ? "s" : t("recapRepsShort")
  };
}

/** Image d'une séance : durée, séries, kilos et records (comparés aux séances d'avant) */
function shareSession(log) {
  const before = state.sessionLogs.filter(item => item.id !== log.id && item.date < log.date);
  const recap = buildRecap(log, before);
  const kg = value => Number(value).toLocaleString(i18n.getLocale(), { maximumFractionDigits: 1 });
  const min = Math.max(1, Math.round((recap.duration || 0) / 60000));
  const date = new Date(log.date).toLocaleDateString(i18n.getLocale(), { weekday: "long", day: "numeric", month: "long" });
  const list = recap.records.length
    ? recap.records.map(r => ({ left: r.name, right: `${kg(r.weight)} kg` }))
    : recap.compare.filter(c => c.delta > 0).map(c => ({ left: c.name, right: `+${kg(c.delta)} ${c.unit}` }));
  openShareCard({
    name: recap.name || t("session"), sub: t("shareSessionSub", { date }),
    stats: [
      { value: min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}` : String(min), unit: min >= 60 ? "" : "min", label: t("recapDuration") },
      { value: String(recap.sets), label: t("recapSets") },
      recap.volume > 0 ? { value: kg(recap.volume), unit: "kg", label: t("recapVolume") } : { value: String(recap.reps), label: t("recapReps") }
    ],
    listTitle: recap.records.length ? t("recapRecords", { plural: recap.records.length > 1 ? "s" : "" }) : t("recapVsLast"),
    list
  });
}

function recapDuration(ms) {
  const min = Math.max(1, Math.round((ms || 0) / 60000));
  if (min < 60) return `${min}<small> min</small>`;
  return `${Math.floor(min / 60)}<small> h </small>${String(min % 60).padStart(2, "0")}`;
}

function openRecap(recap) {
  document.querySelector(".recap")?.remove();
  const kg = value => Number(value).toLocaleString(i18n.getLocale(), { maximumFractionDigits: 1 });
  const el = document.createElement("div");
  el.className = "recap";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-labelledby", "recap-title");
  const plural = recap.records.length > 1 ? "s" : "";
  const recordNames = new Set(recap.records.map(r => r.name));
  el.innerHTML = `
    <div class="recap-inner">
      <img class="recap-illu" src="./assets/illustrations/intro-03-progres.webp" alt="" width="180" height="300">
      <h2 id="recap-title" class="recap-title">${escapeHtml(t("recapTitle"))}</h2>
      <p class="recap-hand">${escapeHtml(recap.name || "")}</p>
      <div class="recap-stats">
        <div><b>${recapDuration(recap.duration)}</b><span>${escapeHtml(t("recapDuration"))}</span></div>
        <div><b>${recap.sets}</b><span>${escapeHtml(t("recapSets"))}</span></div>
        ${recap.volume > 0
          ? `<div><b>${kg(recap.volume)}<small> kg</small></b><span>${escapeHtml(t("recapVolume"))}</span></div>`
          : `<div><b>${recap.reps}</b><span>${escapeHtml(t("recapReps"))}</span></div>`}
      </div>
      ${recap.compare.length ? `
        <div class="recap-compare">
          <h3 class="recap-subtitle">${escapeHtml(t("recapVsLast"))}</h3>
          <ul>${recap.compare.slice(0, 5).map(c => {
            const tag = c.delta === null ? `<i class="cmp-new">${escapeHtml(t("recapFirst"))}</i>`
              : c.delta > 0 ? `<i class="cmp-up">+${kg(c.delta)} ${escapeHtml(c.unit)}</i>`
              : c.delta < 0 ? `<i class="cmp-down">${kg(c.delta).replace("-", "−")} ${escapeHtml(c.unit)}</i>`
              : `<i class="cmp-same">${escapeHtml(t("recapSame"))}</i>`;
            const record = recordNames.has(c.name) ? `<em class="cmp-record">${escapeHtml(t("recordPr"))}</em>` : "";
            const later = c.later && c.delta !== null && c.delta <= 0 ? `<small class="cmp-later">${escapeHtml(t("recapLater"))}</small>` : "";
            return `<li><span>${escapeHtml(c.name)}${record}${later}</span><b>${escapeHtml(c.best)}</b>${tag}</li>`;
          }).join("")}</ul>
          ${recap.compare.length > 5 ? `<p class="recap-more">${escapeHtml(t("recapMoreExercises", { count: recap.compare.length - 5, plural: recap.compare.length - 5 > 1 ? "s" : "" }))}</p>` : ""}
        </div>` : ""}
      ${recap.records.length && !recap.compare.length ? `
        <div class="recap-records">
          <h3 class="recap-subtitle">${escapeHtml(t("recapRecords", { plural }))}</h3>
          <ul>${recap.records.slice(0, 3).map(r => `<li><span>${escapeHtml(r.name)}</span><b>${kg(r.weight)} kg <small>+${kg(r.gain)} kg</small></b></li>`).join("")}</ul>
          ${recap.records.length > 3 ? `<p class="recap-more">${escapeHtml(t("recordMore", { count: recap.records.length - 3, plural: recap.records.length - 3 > 1 ? "s" : "" }))}</p>` : ""}
        </div>` : recap.records.length ? "" : `<p class="recap-none">${escapeHtml(t("recapNoRecord"))}</p>`}
      <div class="recap-actions">
        <button type="button" class="btn btn-primary btn-block recap-done">${escapeHtml(t("recapDone"))}</button>
        ${recap.log ? `<button type="button" class="btn btn-surface btn-block recap-share">${escapeHtml(t("recapShare"))}</button>` : ""}
        <button type="button" class="recap-link">${escapeHtml(t("seeProgress"))}</button>
      </div>
    </div>`;
  document.body.appendChild(el);
  document.documentElement.classList.add("ob-open");
  const layer = openLayer(() => close(false, true));
  const close = (goProgress, fromBack = false) => {
    if (!el.isConnected) return;
    if (!fromBack) layer.done();
    el.remove();
    document.documentElement.classList.remove("ob-open");
    document.removeEventListener("keydown", onKey);
    if (goProgress) setView("progress");
  };
  const onKey = event => { if (event.key === "Escape") close(false); };
  document.addEventListener("keydown", onKey);
  el.querySelector(".recap-done").addEventListener("click", () => close(false));
  el.querySelector(".recap-link").addEventListener("click", () => close(true));
  el.querySelector(".recap-share")?.addEventListener("click", () => { close(false); shareSession(recap.log); });
  el.querySelector(".recap-done").focus();
}

// ─── ExerciseDB sync ───────────────────────────────────────────

function updateExerciseDBStatus() {
  const statusEl = $("#exercisedb-status");
  if (!statusEl) return;

  const info = ExerciseDBAPI.getSyncInfo();
  if (info.synced) {
    const date = new Date(info.lastSync).toLocaleDateString();
    statusEl.textContent = `${info.matchCount} GIFs (${date})`;
    statusEl.className = "exercisedb-status synced";
  } else {
    statusEl.textContent = t("exercisedbNotSynced");
    statusEl.className = "exercisedb-status";
  }
}

async function syncExerciseDB() {
  const syncBtn = $("#exercisedb-sync-btn");
  if (syncBtn) syncBtn.disabled = true;

  try {
    showToast(t("exercisedbSyncing"));
    const result = await ExerciseDBAPI.syncExercises(null, state.exercises, (msg) => {
      console.log("[ExerciseDB]", msg);
    });

    // Apply gif URLs to current exercises and re-render
    ExerciseDBAPI.applyGifUrls(state.exercises);
    updateExerciseDBStatus();
    renderExerciseList();
    showToast(`${t("exercisedbSyncDone")} ${result.matchCount}/${state.exercises.length} GIFs`);
  } catch (error) {
    console.error("[ExerciseDB] sync error:", error);
    showToast(`${t("exercisedbSyncError")}: ${error.message}`);
  } finally {
    if (syncBtn) syncBtn.disabled = false;
  }
}

init();
