"""
Merge Census ACS 1-year DP03 data (2019 pre-pandemic baseline vs. 2024 current)
with BLS LAUS metro unemployment data for 12 stratified metro areas, and build
a clean analysis file.

Sources:
- data/raw/DP03_2019_2024/ (Census ACS 1-Year Estimates, Selected Economic
  Characteristics, downloaded live from data.census.gov for both vintages)
- data/raw/cleveland_2019/ (Cleveland's 2019 ACS record under its pre-2023
  CBSA boundary, "Cleveland-Elyria, OH" / CBSA 17460 -- the OMB redefined
  Cleveland's metro boundary in 2023, dropping the Elyria/Lorain County
  portion, so the 2024 vintage uses a different CBSA code, 17410, than the
  2019 vintage. Both records are pulled and merged under one "Cleveland, OH"
  label; the boundary difference is small (one county) and is noted here
  rather than hidden.
- data/processed/bls_unemployment_annual.csv (BLS LAUS, not seasonally
  adjusted, current metro-area boundary definitions applied retroactively
  by BLS to its own historical series, so no vintage mismatch on this side)
"""
import pandas as pd

RAW = "data/raw/DP03_2019_2024"
CLEVELAND_2019 = "data/raw/cleveland_2019"

WFH = "DP03_0024PE"          # % worked from home
UNEMP_ACS = "DP03_0009PE"    # ACS employment-status unemployment rate (secondary, for reference)
MEDIAN_HH_INCOME = "DP03_0062E"
MEDIAN_EARNINGS = "DP03_0092E"

METRO_LABELS = {
    "Atlanta-Sandy Springs-Roswell, GA Metro Area": "Atlanta",
    "Atlanta-Sandy Springs-Alpharetta, GA Metro Area": "Atlanta",
    "Austin-Round Rock-San Marcos, TX Metro Area": "Austin",
    "Austin-Round Rock-Georgetown, TX Metro Area": "Austin",
    "Boston-Cambridge-Newton, MA-NH Metro Area": "Boston",
    "Chicago-Naperville-Elgin, IL-IN Metro Area": "Chicago",
    "Chicago-Naperville-Elgin, IL-IN-WI Metro Area": "Chicago",
    "Cleveland, OH Metro Area": "Cleveland",
    "Cleveland-Elyria, OH Metro Area": "Cleveland",
    "Dallas-Fort Worth-Arlington, TX Metro Area": "Dallas",
    "Denver-Aurora-Centennial, CO Metro Area": "Denver",
    "Denver-Aurora-Lakewood, CO Metro Area": "Denver",
    "New York-Newark-Jersey City, NY-NJ Metro Area": "New York",
    "New York-Newark-Jersey City, NY-NJ-PA Metro Area": "New York",
    "Phoenix-Mesa-Chandler, AZ Metro Area": "Phoenix",
    "Pittsburgh, PA Metro Area": "Pittsburgh",
    "San Francisco-Oakland-Fremont, CA Metro Area": "San Francisco",
    "San Francisco-Oakland-Berkeley, CA Metro Area": "San Francisco",
    "Seattle-Tacoma-Bellevue, WA Metro Area": "Seattle",
}

TIER = {
    "San Francisco": "Tech", "Seattle": "Tech", "Austin": "Tech",
    "New York": "Finance/Professional", "Boston": "Finance/Professional", "Chicago": "Finance/Professional",
    "Phoenix": "Sun Belt Growth", "Dallas": "Sun Belt Growth", "Atlanta": "Sun Belt Growth",
    "Denver": "Diversified/Legacy", "Pittsburgh": "Diversified/Legacy", "Cleveland": "Diversified/Legacy",
}


def load_dp03(path, year):
    df = pd.read_csv(f"{path}/ACSDP1Y{year}.DP03-Data.csv", low_memory=False, skiprows=[1])
    df["metro"] = df["NAME"].map(METRO_LABELS)
    return df.set_index("metro")[[WFH, UNEMP_ACS, MEDIAN_HH_INCOME, MEDIAN_EARNINGS]]


d2019 = load_dp03(RAW, 2019)
d2024 = load_dp03(RAW, 2024)

cle2019 = pd.read_csv(f"{CLEVELAND_2019}/ACSDP1Y2019.DP03-Data.csv", low_memory=False, skiprows=[1])
cle2019["metro"] = cle2019["NAME"].map(METRO_LABELS)
cle2019 = cle2019.set_index("metro")[[WFH, UNEMP_ACS, MEDIAN_HH_INCOME, MEDIAN_EARNINGS]]
d2019 = pd.concat([d2019, cle2019])
assert d2019.index.is_unique, "duplicate metro in 2019 frame"
assert len(d2019) == 12, f"expected 12 metros in 2019, got {len(d2019)}"
assert len(d2024) == 12, f"expected 12 metros in 2024, got {len(d2024)}"

bls = pd.read_csv("data/processed/bls_unemployment_annual.csv")
bls["metro"] = bls["metro"].map(lambda n: METRO_LABELS.get(n + " Metro Area", n.split(",")[0].split("-")[0].strip()))
# direct mapping for the exact BLS labels used
bls_label_map = {
    "Atlanta-Sandy Springs-Roswell, GA": "Atlanta",
    "Austin-Round Rock-San Marcos, TX": "Austin",
    "Boston-Cambridge-Newton, MA-NH": "Boston",
    "Chicago-Naperville-Elgin, IL-IN": "Chicago",
    "Cleveland, OH": "Cleveland",
    "Dallas-Fort Worth-Arlington, TX": "Dallas",
    "Denver-Aurora-Centennial, CO": "Denver",
    "New York-Newark-Jersey City, NY-NJ": "New York",
    "Phoenix-Mesa-Chandler, AZ": "Phoenix",
    "Pittsburgh, PA": "Pittsburgh",
    "San Francisco-Oakland-Fremont, CA": "San Francisco",
    "Seattle-Tacoma-Bellevue, WA": "Seattle",
}
bls = pd.read_csv("data/processed/bls_unemployment_annual.csv")
bls["metro"] = bls["metro"].map(bls_label_map)
bls = bls.set_index("metro")

# CPI-U annual averages (BLS series CUUR0000SA0), verified via BLS public API
CPI_2019 = 255.657
CPI_2024 = 313.689
CPI_FACTOR = CPI_2024 / CPI_2019  # converts 2019 dollars to 2024 dollars

rows = []
for metro in TIER:
    r19, r24 = d2019.loc[metro], d2024.loc[metro]
    wfh_2019, wfh_2024 = r19[WFH], r24[WFH]
    income_2019_nominal, income_2024 = r19[MEDIAN_HH_INCOME], r24[MEDIAN_HH_INCOME]
    earnings_2019_nominal, earnings_2024 = r19[MEDIAN_EARNINGS], r24[MEDIAN_EARNINGS]
    income_2019_real2024 = income_2019_nominal * CPI_FACTOR
    earnings_2019_real2024 = earnings_2019_nominal * CPI_FACTOR
    rows.append({
        "metro": metro,
        "tier": TIER[metro],
        "wfh_share_2019": wfh_2019,
        "wfh_share_2024": wfh_2024,
        "wfh_share_change": round(wfh_2024 - wfh_2019, 1),
        "median_hh_income_2019_real2024usd": round(income_2019_real2024),
        "median_hh_income_2024": income_2024,
        "real_income_growth_pct": round(100 * (income_2024 - income_2019_real2024) / income_2019_real2024, 2),
        "median_earnings_2019_real2024usd": round(earnings_2019_real2024),
        "median_earnings_2024": earnings_2024,
        "real_earnings_growth_pct": round(100 * (earnings_2024 - earnings_2019_real2024) / earnings_2019_real2024, 2),
        "unemployment_2019": bls.loc[metro, "unemployment_2019"],
        "unemployment_2024": bls.loc[metro, "unemployment_2024"],
        "unemployment_change": round(bls.loc[metro, "unemployment_2024"] - bls.loc[metro, "unemployment_2019"], 2),
    })

out = pd.DataFrame(rows).sort_values("wfh_share_change", ascending=False).reset_index(drop=True)
out.to_csv("data/processed/labor_market_remote_work.csv", index=False)
pd.set_option("display.max_columns", None)
pd.set_option("display.width", 200)
print(out.to_string(index=False))
print(f"\nWrote {len(out)} rows to data/processed/labor_market_remote_work.csv")
print(f"CPI-U 2019->2024 adjustment factor: {CPI_FACTOR:.4f}")
