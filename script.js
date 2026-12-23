// Fitts's Law Experiment — Lab 2 & Homework 2
// 20 trials, W = 16 / 32 / 64 px, fit MT = a + b(ID)

const TOTAL_TRIALS = 20;
const WIDTH_OPTIONS = [16, 32, 64]; // px
const MIN_DISTANCE = 100; // px minimum distance from last click

// DOM Elements
const arena = document.getElementById("arena");
const startOverlay = document.getElementById("start-overlay");
const startBtn = document.getElementById("start-btn");
const resetBtn = document.getElementById("reset-btn");
const targetBtn = document.getElementById("target");
const trialCounterEl = document.getElementById("trial-counter");
const currentWidthEl = document.getElementById("current-width");
const missCounterEl = document.getElementById("miss-counter");

const resultsSection = document.getElementById("results-section");
const equationTextEl = document.getElementById("equation-text");
const metricAEl = document.getElementById("metric-a");
const metricBEl = document.getElementById("metric-b");
const metricR2El = document.getElementById("metric-r2");
const metricTpEl = document.getElementById("metric-tp");
const resultsTbody = document.getElementById("results-tbody");
const chartCanvas = document.getElementById("regression-chart");
const exportCsvBtn = document.getElementById("export-csv-btn");
const runAgainBtn = document.getElementById("run-again-btn");

// Experiment State
let trialWidths = [];
let currentTrialIndex = 0;
let startTime = 0;
let lastClickPos = { x: 0, y: 0 };
let currentTarget = { x: 0, y: 0, width: 32, distance: 0 };
let misses = 0;
let isRunning = false;
let results = [];

/**
 * Create a balanced, shuffled list of 20 target widths across 16, 32, and 64 px.
 */
function buildTrialSchedule() {
  const schedule = [];
  for (let i = 0; i < TOTAL_TRIALS; i++) {
    schedule.push(WIDTH_OPTIONS[i % WIDTH_OPTIONS.length]);
  }
  // Fisher-Yates shuffle
  for (let i = schedule.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [schedule[i], schedule[j]] = [schedule[j], schedule[i]];
  }
  return schedule;
}

/**
 * Pick a random (x, y) inside the arena at least MIN_DISTANCE away from lastClickPos.
 */
function pickTargetPosition(width) {
  const rect = arena.getBoundingClientRect();
  const padding = width / 2 + 16;
  const minX = padding;
  const maxX = rect.width - padding;
  const minY = padding;
  const maxY = rect.height - padding;

  let x = (minX + maxX) / 2;
  let y = (minY + maxY) / 2;
  let distance = 0;

  for (let attempt = 0; attempt < 50; attempt++) {
    x = minX + Math.random() * (maxX - minX);
    y = minY + Math.random() * (maxY - minY);
    distance = Math.hypot(x - lastClickPos.x, y - lastClickPos.y);
    if (distance >= MIN_DISTANCE) break;
  }

  return { x, y, distance };
}

/**
 * Show the next target and start the high-resolution timer.
 */
function spawnNextTarget() {
  const width = trialWidths[currentTrialIndex];
  const { x, y, distance } = pickTargetPosition(width);

  currentTarget = { x, y, width, distance };

  targetBtn.style.width = `${width}px`;
  targetBtn.style.height = `${width}px`;
  targetBtn.style.left = `${x}px`;
  targetBtn.style.top = `${y}px`;
  targetBtn.classList.remove("hidden");

  trialCounterEl.textContent = `${currentTrialIndex + 1} / ${TOTAL_TRIALS}`;
  currentWidthEl.textContent = `${width} px`;

  startTime = performance.now();
}

/**
 * Start a fresh 20-trial session.
 */
function startExperiment(event) {
  const rect = arena.getBoundingClientRect();
  // Use the click position on the Start button as the initial cursor reference
  lastClickPos = {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };

  trialWidths = buildTrialSchedule();
  currentTrialIndex = 0;
  misses = 0;
  results = [];
  isRunning = true;

  missCounterEl.textContent = "0";
  startOverlay.classList.add("hidden");
  resultsSection.classList.add("hidden");

  spawnNextTarget();
}

/**
 * Reset back to the initial screen.
 */
function resetExperiment() {
  isRunning = false;
  currentTrialIndex = 0;
  misses = 0;
  results = [];

  targetBtn.classList.add("hidden");
  startOverlay.classList.remove("hidden");
  resultsSection.classList.add("hidden");

  trialCounterEl.textContent = `0 / ${TOTAL_TRIALS}`;
  currentWidthEl.textContent = "—";
  missCounterEl.textContent = "0";
}

/**
 * Ordinary Least Squares linear regression: MT = a + b * ID
 */
function fitLinearRegression(data) {
  const n = data.length;
  const meanX = data.reduce((sum, d) => sum + d.id, 0) / n;
  const meanY = data.reduce((sum, d) => sum + d.mt, 0) / n;

  let ssXY = 0;
  let ssXX = 0;
  let ssYY = 0;

  for (const d of data) {
    const dx = d.id - meanX;
    const dy = d.mt - meanY;
    ssXY += dx * dy;
    ssXX += dx * dx;
    ssYY += dy * dy;
  }

  const b = ssXX === 0 ? 0 : ssXY / ssXX;
  const a = meanY - b * meanX;
  const r2 = ssXX === 0 || ssYY === 0 ? 0 : (ssXY * ssXY) / (ssXX * ssYY);

  return { a, b, r2 };
}

/**
 * Draw scatter plot of (ID, MT) and the fitted regression line on the canvas.
 */
function renderChart(data, { a, b }) {
  const ctx = chartCanvas.getContext("2d");
  const w = chartCanvas.width;
  const h = chartCanvas.height;
  const pad = { top: 24, right: 28, bottom: 52, left: 64 };

  ctx.clearRect(0, 0, w, h);

  const ids = data.map((d) => d.id);
  const mts = data.map((d) => d.mt);

  const minX = Math.max(0, Math.floor(Math.min(...ids) - 0.3));
  const maxX = Math.ceil(Math.max(...ids) + 0.3);
  const minY = 0;
  const maxY = Math.ceil((Math.max(...mts, a + b * maxX) * 1.12) / 50) * 50;

  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const toCanvasX = (x) => pad.left + ((x - minX) / (maxX - minX)) * plotW;
  const toCanvasY = (y) => pad.top + plotH - ((y - minY) / (maxY - minY)) * plotH;

  // Grid lines & ticks
  ctx.strokeStyle = "#e2e8f0";
  ctx.fillStyle = "#475569";
  ctx.font = "12px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
  ctx.lineWidth = 1;

  const ySteps = 5;
  for (let i = 0; i <= ySteps; i++) {
    const val = minY + (i / ySteps) * (maxY - minY);
    const py = toCanvasY(val);
    ctx.beginPath();
    ctx.moveTo(pad.left, py);
    ctx.lineTo(w - pad.right, py);
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillText(`${Math.round(val)}`, pad.left - 10, py + 4);
  }

  const xSteps = 5;
  for (let i = 0; i <= xSteps; i++) {
    const val = minX + (i / xSteps) * (maxX - minX);
    const px = toCanvasX(val);
    ctx.beginPath();
    ctx.moveTo(px, pad.top);
    ctx.lineTo(px, h - pad.bottom);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillText(val.toFixed(1), px, h - pad.bottom + 20);
  }

  // Axes
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, h - pad.bottom);
  ctx.lineTo(w - pad.right, h - pad.bottom);
  ctx.stroke();

  // Axis labels
  ctx.fillStyle = "#0f172a";
  ctx.font = "600 13px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Index of Difficulty, ID = log₂(D / W + 1) [bits]", pad.left + plotW / 2, h - 12);

  ctx.save();
  ctx.translate(18, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("Movement Time, MT [ms]", 0, 0);
  ctx.restore();

  // Regression line
  ctx.strokeStyle = "#0f4c81";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(toCanvasX(minX), toCanvasY(a + b * minX));
  ctx.lineTo(toCanvasX(maxX), toCanvasY(a + b * maxX));
  ctx.stroke();

  // Data points colored by target width
  const widthColors = {
    16: "#e11d48",
    32: "#f59e0b",
    64: "#0d9488",
  };

  for (const d of data) {
    ctx.fillStyle = widthColors[d.width] || "#0f4c81";
    ctx.beginPath();
    ctx.arc(toCanvasX(d.id), toCanvasY(d.mt), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Legend
  const legendItems = [
    { label: "W = 16 px", color: "#e11d48" },
    { label: "W = 32 px", color: "#f59e0b" },
    { label: "W = 64 px", color: "#0d9488" },
  ];
  let lx = pad.left + 12;
  const ly = pad.top + 14;
  ctx.font = "12px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
  ctx.textAlign = "left";
  for (const item of legendItems) {
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(lx, ly, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#334155";
    ctx.fillText(item.label, lx + 10, ly + 4);
    lx += 88;
  }
}

/**
 * Display calculated a, b, R², chart, and full trial table.
 */
function finishExperiment() {
  isRunning = false;
  targetBtn.classList.add("hidden");

  const { a, b, r2 } = fitLinearRegression(results);
  const throughput = b > 0 ? 1000 / b : 0;

  const sign = b >= 0 ? "+" : "-";
  equationTextEl.textContent = `MT = ${a.toFixed(1)} ${sign} ${Math.abs(b).toFixed(1)}(ID)`;
  metricAEl.textContent = `${a.toFixed(1)} ms`;
  metricBEl.textContent = `${b.toFixed(1)} ms/bit`;
  metricR2El.textContent = r2.toFixed(3);
  metricTpEl.textContent = throughput > 0 ? `${throughput.toFixed(2)} bits/s` : "—";

  resultsTbody.innerHTML = results
    .map(
      (r) => `
      <tr>
        <td>${r.trial}</td>
        <td>${r.width}</td>
        <td>${r.distance.toFixed(1)}</td>
        <td>${r.id.toFixed(3)}</td>
        <td>${r.mt.toFixed(1)}</td>
      </tr>`
    )
    .join("");

  resultsSection.classList.remove("hidden");
  renderChart(results, { a, b });
  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

/**
 * Download trial data as a CSV file.
 */
function exportCsv() {
  if (results.length === 0) return;
  const header = "trial,width_px,distance_px,id_bits,mt_ms";
  const rows = results.map(
    (r) => `${r.trial},${r.width},${r.distance.toFixed(2)},${r.id.toFixed(4)},${r.mt.toFixed(2)}`
  );
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "fitts_law_trials.csv";
  link.click();
  URL.revokeObjectURL(url);
}

// Event Listeners
startBtn.addEventListener("click", startExperiment);
resetBtn.addEventListener("click", resetExperiment);
runAgainBtn.addEventListener("click", resetExperiment);
exportCsvBtn.addEventListener("click", exportCsv);

targetBtn.addEventListener("click", (event) => {
  event.stopPropagation(); // Don't count as an arena miss
  if (!isRunning) return;

  // Core Fitts's Law timing measurement
  const mt = performance.now() - startTime;
  const { width, distance } = currentTarget;
  const id = Math.log2(distance / width + 1);

  results.push({
    trial: currentTrialIndex + 1,
    width,
    distance,
    id,
    mt,
  });

  // Update reference position to where the user clicked
  const rect = arena.getBoundingClientRect();
  lastClickPos = {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };

  currentTrialIndex += 1;
  if (currentTrialIndex < TOTAL_TRIALS) {
    spawnNextTarget();
  } else {
    finishExperiment();
  }
});

arena.addEventListener("click", () => {
  if (!isRunning) return;
  misses += 1;
  missCounterEl.textContent = String(misses);
  arena.classList.add("miss-flash");
  setTimeout(() => arena.classList.remove("miss-flash"), 140);
});
