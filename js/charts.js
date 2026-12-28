import { i18n } from "./i18n.js?v=20261228a";
import { isDark } from "./theme.js?v=20261228a";
import { whenLib } from "./libs.js?v=20261228a";

export function buildProgressSummary(sessionLogs, weightLog) {
  const sessions = sessionLogs || [];
  const weights = weightLog || [];
  const lastWeight = weights.length ? weights[weights.length - 1].weight : "-";
  const totalSets = sessions.reduce((acc, log) => acc + (log.exercises || []).reduce((sum, ex) => sum + (ex.sets || []).length, 0), 0);
  const totalDone = sessions.reduce((acc, log) => acc + (log.exercises || []).reduce((sum, ex) => sum + (ex.sets || []).filter(set => set.status === "done").length, 0), 0);
  const topExercises = {};

  for (const log of sessions) {
    for (const ex of log.exercises || []) {
      const maxWeight = Math.max(...(ex.sets || []).map(item => item.weight || 0), 0);
      topExercises[ex.exerciseName] = Math.max(topExercises[ex.exerciseName] || 0, maxWeight);
    }
  }

  const topList = Object.entries(topExercises).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return { sessionsCount: sessions.length, lastWeight, totalSets, totalDone, topList };
}

let charts = {};

/* axes et grille aux couleurs du thème (clair ou nuit), relues à chaque dessin */
function axis() {
  const dark = isDark();
  return {
    grid: { color: dark ? "rgba(243,234,216,0.12)" : "rgba(76,46,5,0.12)" },
    ticks: { color: dark ? "#cbbca2" : "#6b5232", font: { family: "Poppins", size: 11 } }
  };
}
const baseOptions = () => ({
  responsive: true,
  plugins: { legend: { display: false } },
  scales: { x: axis(), y: axis() }
});

function destroyChart(id) {
  if (!charts[id]) return;
  charts[id].destroy();
  delete charts[id];
}

function formatChartDate(input) {
  return new Date(input || Date.now()).toLocaleDateString(i18n.getLocale(), { day: "2-digit", month: "short" });
}

function getExerciseLabel(exercise) {
  if (!exercise) return "";
  return (i18n.getLanguage() === "fr" && exercise.name_fr) || exercise.name;
}

/** Lundi (heure locale) de la semaine d'une date */
function mondayOf(date) {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/**
 * Pesées regroupées : period "day" (chaque pesée), "week" (moyenne de chaque semaine, du lundi au dimanche)
 * ou "month" (moyenne de chaque mois). → [{ key, label, avg, count, date }] du plus ancien au plus récent
 */
export function weightPeriods(weightLog, period = "day") {
  const list = (weightLog || []).filter(item => Number(item?.weight)).sort((a, b) => a.date - b.date);
  if (period === "day") return list.map(item => ({ key: String(item.date), label: formatChartDate(item.date), avg: Number(item.weight), count: 1, date: item.date }));
  const groups = new Map();
  for (const item of list) {
    const d = new Date(item.date);
    const start = period === "week" ? mondayOf(d) : new Date(d.getFullYear(), d.getMonth(), 1, 12);
    const key = `${start.getFullYear()}-${start.getMonth()}-${start.getDate()}`;
    const g = groups.get(key) || { key, date: start.getTime(), sum: 0, count: 0 };
    g.sum += Number(item.weight);
    g.count += 1;
    groups.set(key, g);
  }
  const locale = i18n.getLocale();
  return [...groups.values()].sort((a, b) => a.date - b.date).map(g => ({
    key: g.key, date: g.date, count: g.count, avg: Math.round((g.sum / g.count) * 10) / 10,
    label: period === "week"
      ? `${i18n.getLanguage() === "en" ? "Wk" : "Sem."} ${new Date(g.date).toLocaleDateString(locale, { day: "2-digit", month: "short" })}`
      : new Date(g.date).toLocaleDateString(locale, { month: "short", year: "2-digit" })
  }));
}

export function renderWeightChart(weightLogArray, canvasId = "chart-weight", period = "day") {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  if (!window.Chart) { whenLib("chart", () => renderWeightChart(weightLogArray, canvasId, period)); return; }

  destroyChart(canvasId);
  const points = weightPeriods(weightLogArray, period);

  charts[canvasId] = new Chart(canvas.getContext("2d"), {
    type: "line",
    data: {
      labels: points.map(item => item.label),
      datasets: [{
        data: points.map(item => item.avg),
        borderColor: "#7a8450",
        backgroundColor: "rgba(122,132,80,0.2)",
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: "#7a8450",
        borderWidth: 2
      }]
    },
    options: baseOptions()
  });
}

export function renderExerciseCharts(sessionLogs, exerciseId, exerciseName) {
  const wrap = document.getElementById("chart-exercise-wrap");
  if (!wrap) return;

  if (!exerciseId) {
    wrap.classList.add("hidden");
    destroyChart("exercise");
    destroyChart("volume");
    return;
  }

  const logsWithExercise = sessionLogs.filter(log => (log.exercises || []).some(exercise => exercise.exerciseId === exerciseId));

  if (logsWithExercise.length === 0) {
    wrap.classList.remove("hidden");
    document.getElementById("chart-exercise-title").textContent = exerciseName.toUpperCase();
    document.getElementById("exercise-stats-card").innerHTML = `<div class="card"><div class="item-subtitle text-center">${i18n.t("noDataForExercise")}</div></div>`;
    destroyChart("exercise");
    destroyChart("volume");
    return;
  }

  const points = [...logsWithExercise].reverse().map(log => {
    const exerciseData = (log.exercises || []).find(item => item.exerciseId === exerciseId);
    const maxWeight = Math.max(...(exerciseData?.sets || []).map(set => set.weight || 0), 0);
    const volume = (exerciseData?.sets || []).reduce((total, set) => total + ((set.reps || 0) * (set.weight || 0)), 0);
    return {
      date: formatChartDate(log.date),
      maxWeight,
      volume
    };
  });

  document.getElementById("chart-exercise-title").textContent = exerciseName.toUpperCase();
  wrap.classList.remove("hidden");

  destroyChart("exercise");
  destroyChart("volume");

  charts.exercise = new Chart(document.getElementById("chart-exercise").getContext("2d"), {
    type: "line",
    data: {
      labels: points.map(point => point.date),
      datasets: [{
        data: points.map(point => point.maxWeight),
        borderColor: "#ff7a00",
        backgroundColor: "rgba(174,189,147,0.3)",
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: "#ff7a00",
        borderWidth: 2
      }]
    },
    options: baseOptions()
  });

  charts.volume = new Chart(document.getElementById("chart-volume").getContext("2d"), {
    type: "bar",
    data: {
      labels: points.map(point => point.date),
      datasets: [{
        data: points.map(point => point.volume),
        backgroundColor: "#7a8450",
        borderRadius: 4
      }]
    },
    options: baseOptions()
  });

  const allWeights = points.map(point => point.maxWeight);
  const record = Math.max(...allWeights);

  document.getElementById("exercise-stats-card").innerHTML = `
    <div class="stat-box"><div class="stat-value">${record}kg</div><div class="stat-label">${i18n.t("recordPr")}</div></div>
    <div class="stat-box"><div class="stat-value">${allWeights.length}</div><div class="stat-label">${i18n.t("sessionsStat")}</div></div>
  `;
}

export function initProgressView(exercisesArray, sessionLogs) {
  const select = document.getElementById("progress-exercise-select");
  if (!select) return;

  const previousValue = select.value;
  select.innerHTML = `<option value="">- ${i18n.t("selectExercisePlaceholder")} -</option>`;

  exercisesArray.forEach(exercise => {
    const option = document.createElement("option");
    option.value = exercise.id;
    option.textContent = getExerciseLabel(exercise);
    select.appendChild(option);
  });

  if (previousValue && [...select.options].some(option => option.value === previousValue)) {
    select.value = previousValue;
  }

  select.onchange = event => {
    const exerciseValue = event.target.value;
    const exerciseText = exerciseValue ? event.target.options[event.target.selectedIndex].text : "";
    renderExerciseCharts(sessionLogs, exerciseValue, exerciseText);
  };

  if (select.value) {
    const selectedText = select.options[select.selectedIndex]?.text || "";
    renderExerciseCharts(sessionLogs, select.value, selectedText);
    return;
  }

  renderExerciseCharts(sessionLogs, "", "");
}

