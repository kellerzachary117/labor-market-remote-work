# Labor Market Impact of Remote Work

Comparative analysis of the 2019→2024 shift toward remote work across 12 US
metro areas, and whether that shift correlates with real earnings growth and
unemployment trends.

## Data

- **Remote-work share and earnings**: US Census Bureau, ACS 1-Year Estimates,
  Table DP03 (Selected Economic Characteristics), 2019 and 2024 vintages,
  downloaded live from [data.census.gov](https://data.census.gov). Variables:
  % of workers who worked from home, median household income, median
  earnings for workers.
- **Unemployment**: US Bureau of Labor Statistics, [Local Area Unemployment
  Statistics (LAUS)](https://www.bls.gov/lau/), metro-area not-seasonally-
  adjusted monthly unemployment rate, averaged to annual, 2019 and 2024.
- **Inflation adjustment**: BLS CPI-U (series `CUUR0000SA0`), annual average,
  used to convert 2019 dollar figures into 2024-equivalent dollars so income
  and earnings comparisons reflect real, not just nominal, growth.

## Sample

12 metro areas, stratified by economic profile so the sample spans real
variation in both industry mix and how much remote work actually shifted,
rather than 12 metros that all moved the same way:

| Tier | Metros |
|---|---|
| Tech | San Francisco, Seattle, Austin |
| Finance/Professional Services | New York, Boston, Chicago |
| Sun Belt Growth | Phoenix, Dallas, Atlanta |
| Diversified/Legacy | Denver, Pittsburgh, Cleveland |

**A real data wrinkle, handled rather than hidden**: OMB redrew Cleveland's
metro-area boundary in 2023, dropping the Elyria/Lorain County portion. The
2019 vintage ACS file uses the old boundary (CBSA 17460, "Cleveland-Elyria"),
the 2024 vintage uses the new one (CBSA 17410, "Cleveland"). Both records were
pulled under their correct vintage-specific code and merged under one
"Cleveland" label — the difference is one county and doesn't materially
affect the metro's economic profile, but it's a real methodological note, not
an assumption. BLS's own LAUS series is retroactively revised to current
boundaries, so no equivalent issue exists on the unemployment side.

## Method

`scripts/build_dataset.py` merges the Census and BLS sources, computes the
2019→2024 change in work-from-home share per metro, and converts 2019 income/
earnings figures to real 2024 dollars using the CPI-U factor. `scripts/
analysis.py` runs the statistical models in Python (statsmodels, OLS with
heteroskedasticity-robust standard errors — appropriate here since it's a
correlation study, not a designed experiment) and builds the visualizations.

Three models:
1. Real earnings growth on the WFH share change alone
2. Unemployment change on the WFH share change alone
3. Real earnings growth on the WFH share change **and** each metro's 2019
   baseline WFH level, to test whether the shift itself matters or whether
   it's really just standing in for metro type

## Findings

- **Every one of the 12 metros saw a large WFH increase** (2019→2024), from
  +8.1 points (New York) to +13.5 points (Denver) — this wasn't close to
  uniform, but the direction was universal.
- **On its own, a bigger WFH shift is associated with higher real earnings
  growth** (Model 1: coefficient 1.73, p = 0.001, R² = 0.42) and with a
  larger increase in unemployment (Model 2: coefficient 0.24, p = 0.017,
  R² = 0.25) — a genuinely mixed picture, not a clean "remote work is good"
  or "remote work is bad" story.
- **The real finding is in Model 3.** Once a metro's 2019 baseline WFH level
  is added alongside the 2019→2024 change, the change itself stops being
  significant (p = 0.664) while the 2019 baseline becomes the significant
  predictor (coefficient 1.79, p = 0.023, R² rises to 0.66). In plain terms:
  it isn't how much a metro's remote-work share moved that predicts earnings
  growth — it's whether that metro already had an elevated, tech/high-skill-
  leaning remote-work baseline before the pandemic. The shift looks like it's
  standing in for metro type (Austin, Denver, Seattle, San Francisco already
  led on WFH in 2019), not doing independent work of its own.
- This is a real correlation-vs-causation caveat worth stating plainly: this
  is a 12-metro cross-sectional comparison, not a natural experiment. It
  identifies a genuine pattern in the data, not a causal claim that shifting
  to remote work itself raises earnings.

See `results/analysis_log.txt` for the full model output and `results/*.png`
for the charts.

## Reproducing this

```bash
python3 scripts/build_dataset.py   # rebuild the merged CSV
python3 scripts/analysis.py        # rerun the models and regenerate charts
```

Requires `pandas`, `statsmodels`, and `matplotlib`.
