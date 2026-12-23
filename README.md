# Lab 2 & Homework 2 — Fitts's Law Experiment

An interactive JavaScript experiment that measures pointing performance across **20 trials** with target widths **W = 16 px, 32 px, and 64 px**, and fits Fitts's Law:

$$MT = a + b \cdot ID \quad \text{where} \quad ID = \log_2\left(\frac{D}{W} + 1\right)$$

## How to Run

1. Open `index.html` in any modern web browser (no build step or server required).
2. Click **Start 20 Trials** and click each red circular target as quickly and accurately as possible.
3. After trial 20, the page displays your fitted `a` (intercept), `b` (slope), `R²`, a scatter plot with the regression line, and a downloadable CSV of your trials.

## My Calculated Results

- **Intercept (`a`):** `485.1 ms`
- **Slope (`b`):** `103.1 ms/bit`
- **Goodness of Fit (`R²`):** `0.240`
- **Throughput (`1000 / b`):** `9.70 bits/s`
- **Misses:** `1` (across 20 trials)
- **Fitted Equation:** `MT = 485.1 + 103.1(ID)`

### Brief Interpretation

- **`a = 485.1 ms`:** Base reaction/startup time before cursor travel scales with difficulty.
- **`b = 103.1 ms/bit`:** Each +1 bit increase in Index of Difficulty adds about 103 ms of movement time.
- **Trend:** Larger targets (`W = 64 px`, green) clustered faster (~605–853 ms), while small, distant targets (`W = 16 px` at `ID > 5`, red) took the longest (~1122–1156 ms), matching Fitts's Law.
- **Why `R² = 0.240`:** Trial 1 (`1307.8 ms` at `ID = 2.96`) was a warm-up outlier (and 1 miss occurred), which adds variance in a small 20-trial sample.

## Project Files

- `index.html` — Experiment UI, metrics summary, chart canvas, and data table.
- `styles.css` — Layout and target styling.
- `script.js` — 20-trial scheduler, `performance.now()` timing, Shannon `ID` calculation, linear regression (`a`, `b`, `R²`), canvas plot, and CSV export.
- `gestalt-audit.md` — Template for the 2-screen mobile Gestalt UX audit.

## How to Submit to GitHub

```bash
git init
git add .
git commit -m "Add Lab 2 Fitts's Law experiment and Gestalt audit"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```
