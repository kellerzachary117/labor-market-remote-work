"""
Statistical analysis: does the 2019->2024 shift toward remote work correlate
with labor-market outcomes (real earnings growth, unemployment change) across
12 stratified US metro areas?

n=12 is small; this is a cross-sectional comparative analysis (correlation and
simple OLS with robust SEs), not a claim of causal identification. Findings
are reported with that honesty.
"""
import pandas as pd
import numpy as np
import statsmodels.api as sm
import matplotlib.pyplot as plt

df = pd.read_csv("data/processed/labor_market_remote_work.csv")

log = open("results/analysis_log.txt", "w")


def out(*args):
    s = " ".join(str(a) for a in args)
    print(s)
    log.write(s + "\n")


out("=" * 70)
out("DESCRIPTIVE STATISTICS")
out("=" * 70)
out(df[["wfh_share_2019", "wfh_share_2024", "wfh_share_change",
        "real_earnings_growth_pct", "unemployment_change"]].describe().round(2).to_string())

out("\n" + "=" * 70)
out("BY TIER")
out("=" * 70)
out(df.groupby("tier")[["wfh_share_change", "real_earnings_growth_pct", "unemployment_change"]]
    .mean().round(2).to_string())

out("\n" + "=" * 70)
out("CORRELATIONS")
out("=" * 70)
corr_vars = ["wfh_share_change", "real_earnings_growth_pct", "real_income_growth_pct", "unemployment_change"]
out(df[corr_vars].corr().round(3).to_string())

# ---------------------------------------------------------------------------
# Model 1: does the WFH shift predict real earnings growth?
# ---------------------------------------------------------------------------
out("\n" + "=" * 70)
out("MODEL 1: real earnings growth ~ WFH share change")
out("=" * 70)
X = sm.add_constant(df["wfh_share_change"])
m1 = sm.OLS(df["real_earnings_growth_pct"], X).fit(cov_type="HC1")
out(m1.summary().as_text())

# ---------------------------------------------------------------------------
# Model 2: does the WFH shift predict the change in unemployment?
# ---------------------------------------------------------------------------
out("\n" + "=" * 70)
out("MODEL 2: unemployment change ~ WFH share change")
out("=" * 70)
X = sm.add_constant(df["wfh_share_change"])
m2 = sm.OLS(df["unemployment_change"], X).fit(cov_type="HC1")
out(m2.summary().as_text())

# ---------------------------------------------------------------------------
# Model 3: controlling for starting WFH level (metros with low 2019 WFH had
# more room to shift, so raw pp change may just reflect the starting point)
# ---------------------------------------------------------------------------
out("\n" + "=" * 70)
out("MODEL 3: real earnings growth ~ WFH share change + 2019 baseline level")
out("=" * 70)
X = sm.add_constant(df[["wfh_share_change", "wfh_share_2019"]])
m3 = sm.OLS(df["real_earnings_growth_pct"], X).fit(cov_type="HC1")
out(m3.summary().as_text())

log.close()

# ---------------------------------------------------------------------------
# Visualizations
# ---------------------------------------------------------------------------
plt.style.use("seaborn-v0_8-whitegrid")
TIER_COLORS = {
    "Tech": "#2E86AB", "Finance/Professional": "#A23B72",
    "Sun Belt Growth": "#F18F01", "Diversified/Legacy": "#6B717E",
}

fig, ax = plt.subplots(figsize=(9, 6))
for tier, g in df.groupby("tier"):
    ax.scatter(g["wfh_share_change"], g["real_earnings_growth_pct"],
               label=tier, s=90, color=TIER_COLORS[tier], edgecolor="white", linewidth=0.8, zorder=3)
for _, r in df.iterrows():
    ax.annotate(r["metro"], (r["wfh_share_change"], r["real_earnings_growth_pct"]),
                fontsize=8, xytext=(5, 4), textcoords="offset points", color="#333333")
ax.set_xlabel("Change in work-from-home share, 2019→2024 (percentage points)")
ax.set_ylabel("Real median-earnings growth, 2019→2024 (%, CPI-adjusted)")
ax.set_title("Remote-Work Shift vs. Real Earnings Growth by Metro")
ax.axhline(0, color="#999999", linewidth=0.8, zorder=1)
ax.legend(title="Metro type", fontsize=8, title_fontsize=9)
fig.tight_layout()
fig.savefig("results/wfh_vs_earnings.png", dpi=150)
plt.close(fig)

fig, ax = plt.subplots(figsize=(9, 6))
for tier, g in df.groupby("tier"):
    ax.scatter(g["wfh_share_change"], g["unemployment_change"],
               label=tier, s=90, color=TIER_COLORS[tier], edgecolor="white", linewidth=0.8, zorder=3)
for _, r in df.iterrows():
    ax.annotate(r["metro"], (r["wfh_share_change"], r["unemployment_change"]),
                fontsize=8, xytext=(5, 4), textcoords="offset points", color="#333333")
ax.set_xlabel("Change in work-from-home share, 2019→2024 (percentage points)")
ax.set_ylabel("Change in unemployment rate, 2019→2024 (percentage points, BLS LAUS)")
ax.set_title("Remote-Work Shift vs. Unemployment Change by Metro")
ax.axhline(0, color="#999999", linewidth=0.8, zorder=1)
ax.legend(title="Metro type", fontsize=8, title_fontsize=9)
fig.tight_layout()
fig.savefig("results/wfh_vs_unemployment.png", dpi=150)
plt.close(fig)

fig, ax = plt.subplots(figsize=(10, 6))
d = df.sort_values("wfh_share_change")
ax.barh(d["metro"], d["wfh_share_2019"], color="#B8C4CE", label="2019")
ax.barh(d["metro"], d["wfh_share_change"], left=d["wfh_share_2019"],
        color=[TIER_COLORS[t] for t in d["tier"]], label="2019→2024 increase")
ax.set_xlabel("Work-from-home share of workers (%)")
ax.set_title("Work-From-Home Share by Metro: 2019 vs. 2024")
ax.legend()
fig.tight_layout()
fig.savefig("results/wfh_by_metro.png", dpi=150)
plt.close(fig)

print("\nSaved 3 charts to results/: wfh_vs_earnings.png, wfh_vs_unemployment.png, wfh_by_metro.png")
