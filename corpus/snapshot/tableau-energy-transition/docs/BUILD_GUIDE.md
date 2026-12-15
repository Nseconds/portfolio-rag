# Build the Tableau story: step by step

Tool: **Tableau Public** (free, Windows/Mac: public.tableau.com → "Create" → download Tableau Public desktop).
Time: about 2 hours the first time. The 3 data files are already in `data/tableau/`, so no Python is needed.

---

## 1. Connect the data
1. Open Tableau Public → **Connect → Text file** → `data/tableau/country_year.csv`.
2. On the data source page, drag `electricity_mix.csv` next to it. Tableau creates a **relationship** (the noodle line).
   Click the noodle → set the fields to match: `Iso Code = Iso Code` **and** `Year = Year`.
3. Add `leaderboard.csv` on its own (**Data → New Data Source**). It's already one row per country, so no relationship is needed.
4. Check the field types: `Year` → change to **Number (whole)** and make it a **Dimension**. `Country` → **Geographic role → Country/Region**.

Why: relationships (not joins) keep each table at its own level of detail, so country totals don't get duplicated by the 9 sources.

## 2. Calculated fields
Create these with **Analysis → Create Calculated Field**. Field names are how Tableau displays the CSV columns.

```
// Highlight
IF [Focus] = "UAE" THEN "UAE"
ELSEIF [Focus] = "India" THEN "India"
ELSE "Rest of world" END

// Share of Total (TWh)  -> use with Table Calculation "Compute using: Source"
SUM([Twh]) / TOTAL(SUM([Twh]))

// Low-carbon 2015 (FIXED LOD)
{ FIXED [Iso Code] : MAX(IF [Year] = 2015 THEN [Low Carbon Share Elec] END) }

// Low-carbon 2024 (FIXED LOD)
{ FIXED [Iso Code] : MAX(IF [Year] = 2024 THEN [Low Carbon Share Elec] END) }

// Change since Paris (pts)
[Low-carbon 2024 (FIXED LOD)] - [Low-carbon 2015 (FIXED LOD)]

// YoY change (pts)  -> table calc along Year
ZN(SUM([Low Carbon Share Elec])) - LOOKUP(ZN(SUM([Low Carbon Share Elec])), -1)

// Intensity band
IF [Gco2 Per Kwh] < 100 THEN "1. Very clean (<100 g)"
ELSEIF [Gco2 Per Kwh] < 300 THEN "2. Clean (100-300 g)"
ELSEIF [Gco2 Per Kwh] < 500 THEN "3. Mixed (300-500 g)"
ELSE "4. Dirty (500+ g)" END

// Is Latest Complete Year
[Year] = 2024
```

**Parameter:** right-click in the Data pane → **Create Parameter** → `Pick a country`, type String, list = values from `Country`.
Then the calculated field `Is Picked` = `[Country] = [Pick a country]` → use it as a filter set to True.

Why: FIXED LOD expressions, table calculations and parameters are the three Tableau skills interviewers ask about most.

## 3. Build the sheets (match `docs/preview/`)

| Sheet | Build |
|---|---|
| **World mix** (`1_world.png`) | Columns: `Year`. Rows: `Share of Total` (table calc, compute using Source). Marks: **Area**, Colour = `Source`. Filter `Iso Code = WLD`. Sort Source: Coal, Gas, Oil, Nuclear, Hydro, Solar, Wind, Bioenergy, Other. |
| **KPI tiles** | Text marks: `Low Carbon Share Elec` for WLD, filtered to 2015 and 2024; two more for solar + wind. |
| **Leaderboard** (`2_leaderboard.png`) | Source = leaderboard.csv. Rows: `Country`. Columns: `Low Carbon Change Pts`. Filter: **Top 15** by that field. Colour: `Highlight` (UAE red, India amber). Label: change plus 2015 → 2024. |
| **UAE story** (`3_uae.png`) | Same as World mix, filter `Iso Code = ARE`, Year ≥ 2005. **Annotate → Point** at 2021: "First Barakah unit on the grid". |
| **India story** (`4_india.png`) | Left: the mix area for IND. Right: a line chart of `Twh` for Coal, Solar and Wind with a **logarithmic** Y axis (right-click the axis → Edit Axis → Logarithmic). |
| **Map** | Double-click `Country` → filled map. Colour = `Gco2 Per Kwh` (diverging: green-red, centre 450). Filter `Year` = 2024. Tooltip: country, intensity, low-carbon share, generation. |
| **Explorer** | `Pick a country` parameter + mix area + intensity line, for viewers to try any country. |

## 4. Dashboards and story
1. **Dashboard** size: Fixed **1200 × 800**. One dashboard per sheet pair (e.g. map + KPI tiles).
2. Add **filter actions**: click a country on the map → the Explorer mix updates (Dashboard → Actions → Add Action → Filter).
3. **Story** (New Story): 5 points with these captions:
   1. *The world is switching to clean power: slowly*
   2. *Who moved fastest since Paris?*
   3. *UAE: from 100% gas to one-third clean in nine years*
   4. *India: the solar boom is real, but coal still rules*
   5. *Explore any country*

## 5. Check your numbers
| Check | Expected |
|---|---|
| World low-carbon share 2015 → 2024 | 33.5% → 40.9% |
| World solar share 2024 | 6.9% |
| UAE low-carbon share 2015 → 2024 | 0.2% → 31.7% (nuclear 22.9%, solar 8.6%) |
| UAE rank in leaderboard | 5th of 106 countries |
| India solar share 2015 → 2024 | 0.5% → 7.0% |
| India coal share 2024 | 74.5% |

## 6. Publish
**File → Save to Tableau Public** (free account). You get a public link: add it to the README, your portfolio and LinkedIn.
Tableau Public workbooks are public by design. That's fine here, because the data is open.

## Interview questions this prepares you for
- *Relationship vs join?* A relationship keeps each table's level of detail and joins only at query time, so there's no double counting.
- *What is a FIXED LOD?* It computes at a level you choose (here: per country), whatever is in the view.
- *Table calculation vs calculated field?* Table calcs run on the aggregated results in the view (running totals, YoY). Calculated fields run on the data.
