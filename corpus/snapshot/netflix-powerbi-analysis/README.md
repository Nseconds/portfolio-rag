# Netflix Catalogue Analysis: Power BI, A to Z

An end-to-end Power BI project on the Netflix titles dataset: raw CSV → Power Query cleaning → star-style data model → DAX measures → a 4-page report → written findings.
Every number in the report was checked against an independent Python answer key (`qa/answer_key.py`).

| Overview | Content & Genres |
|---|---|
| ![Overview](docs/images/1_overview.png) | ![Content](docs/images/2_content_genres.png) |
| **Growth & Strategy** | **Title Explorer** |
| ![Growth](docs/images/3_growth_strategy.png) | ![Explorer](docs/images/4_title_explorer.png) |

---

## 0. The data

| Item | Value |
|---|---|
| Source | Kaggle, *Netflix Movies and TV Shows* (`shivamb/netflix-shows`), licence CC0 |
| File | `data/raw/netflix_titles.csv`: 8,807 rows, 12 columns, UTF-8 |
| Coverage | Titles on Netflix (US catalogue) added up to **25 Sep 2021** |
| Columns | show_id, type, title, director, cast, country, date_added, release_year, rating, duration, listed_in, description |

**Data profiling before touching Power BI.** This is the step most people skip. I loaded the CSV in Python first and listed every problem:

| Problem | Rows | Fix |
|---|---|---|
| Duration typed into the `rating` column (Louis C.K. specials: s5542, s5795, s5814) | 3 | Move the value to `duration`, set rating to null |
| `date_added` has leading spaces (" August 4, 2017") | many | Trim, then parse as a date |
| `date_added` missing | 10 | Keep the rows, leave the date blank |
| `country` missing | 831 | Show as "Unknown" |
| `country`, `listed_in`, `director` and `cast` hold **several values in one cell** ("India, United States") | most | Split into separate *bridge* tables |
| Ratings `NR`, `UR` and blanks all mean "not rated" | ~90 | Merge into "Not Rated" |

> **Lesson:** multi-valued cells are the main trap in this dataset. If you count countries straight from the `country` column, "United States, India" is one "country" and every total is wrong.

---

## 1. Project setup (PBIP format)

The project is saved as a **Power BI Project (.pbip)**, not a single .pbix file.
`File → Save as → Power BI project files (*.pbip)`. (On older versions, first turn on *Options → Preview features → Power BI Project save option*.)

```
Netflix.pbip                      ← double-click to open
Netflix.SemanticModel/definition  ← the model as TMDL text files (tables, measures, relationships)
Netflix.Report/definition         ← the report as JSON (one folder per page and per visual)
powerquery/  dax/  qa/  data/     ← readable copies of the M code, DAX and checks
```

Why PBIP: every table, measure and visual is a text file, so Git shows exactly what changed. This is how teams version Power BI.

**Parameter.** `DataFolder` is a Power Query *parameter* that holds the folder path. If you move the project, change only this one value: *Transform data → Manage parameters*.

---

## 2. Power Query (the "T" in ETL)

Open with **Home → Transform data**. There are 7 queries:

| Query | Loads to model? | Purpose |
|---|---|---|
| `DataFolder` | No (parameter) | Folder path |
| `Raw` | No (staging) | Reads the CSV once; all other queries reference it |
| `Titles` | Yes | One row per title (the "fact-like" main table) |
| `TitleCountry` | Yes | One row per title × country |
| `TitleGenre` | Yes | One row per title × genre, plus a Genre Group |
| `TitleDirector` | Yes | One row per title × director |
| `TitleCast` | Yes | One row per title × cast member |

### 2.1 `Raw`: staging query (`powerquery/01_Raw.pq`)
1. `Csv.Document(File.Contents(DataFolder & "netflix_titles.csv"), [Encoding=65001, QuoteStyle=QuoteStyle.Csv])`. 65001 = UTF-8, so names like *Tetê* or *Noël* stay correct. `QuoteStyle.Csv` handles commas inside quoted descriptions.
2. **Use First Row as Headers** (`Table.PromoteHeaders`).
3. **Change Type**: release_year = whole number, everything else = text.
4. **Replace Values** "" → `null` on director, cast, country, date_added, rating and duration. A real null is counted as missing; an empty string is not.

UI tip: right-click `Raw` → uncheck **Enable load**, so it stays a staging query.

### 2.2 `Titles` (`powerquery/02_Titles.pq`)
Right-click `Raw` → **Reference**, then:

| Step | What it does | UI equivalent |
|---|---|---|
| FixDuration / FixRating | if rating ends with " min", move it to duration | Add Column → Custom Column, then remove/rename |
| Rating clean | null, NR, UR → "Not Rated" | Replace Values |
| **Date Added** | `try Date.FromText(Text.Trim([date_added]), [Culture="en-US"]) otherwise null` | Custom Column |
| Year Added | `Date.Year([Date Added])` | Add Column → Date → Year |
| Duration Value | number before the first space ("90 min" → 90, "2 Seasons" → 2) | Split Column by delimiter |
| Duration Unit | "Minutes" or "Seasons" | Conditional Column |
| **Audience** | Kids / Teens / Adults / Not Rated from the rating (table below) | Conditional Column |
| Content Age (yrs) | Year Added − Release Year: how old a title was when Netflix added it | Custom Column |
| Primary Country | first listed country, or "Unknown" | Extract → Text Before Delimiter |
| Rename / select | friendly column names | Choose Columns, Rename |

Audience mapping:
- **Kids**: TV-Y, TV-Y7, TV-Y7-FV, G, TV-G.
- **Teens**: PG, TV-PG, PG-13, TV-14.
- **Adults**: R, TV-MA, NC-17.

> **Why `Culture="en-US"`?** The model's locale is en-IN. "August 4, 2017" is an English month name; stating the culture makes parsing work on any PC locale. `try … otherwise null` stops one bad value from failing the whole refresh.

### 2.3 Bridge tables (`03_TitleCountry.pq`, `04_TitleGenre.pq`, `05_TitlePeople.pq`)
The same 5-step pattern for each:
1. Reference `Raw`, keep `show_id` plus the multi-value column.
2. **Split Column → By Delimiter "," → Advanced → Split into Rows**. This is the key step.
3. **Trim** the text (", India" → "India").
4. Remove blanks and **Remove Duplicates**.
5. Rename to `Show ID` and `Country` (or `Genre`, `Director`, `Cast Member`).

`TitleGenre` also gets **Genre Group**. Kaggle's 42 genres are grouped into 12 groups (Drama, Comedy, Documentary, International, …) with `Text.Contains` rules, so charts stay readable.

---

## 3. Data model

```
TitleCountry ─┐
TitleGenre   ─┤ (many) ──► Titles[Show ID] (one)      Calendar[Date] (one) ◄── Titles[Date Added] (many)
TitleDirector─┤          cross-filter: BOTH
TitleCast    ─┘
```

- **Titles** is one row per title. Every measure counts `DISTINCTCOUNT(Titles[Show ID])`.
- **Bridge tables** are joined 1 → * on Show ID with **both-direction** filtering. So when you click "India" in a country chart, the filter flows TitleCountry → Titles and every visual shows only Indian titles.
  - Why both directions here: it is a simple model with one fact table, so it is safe. In big models, bi-directional filters can make results ambiguous; use them on purpose, not by default.
- **Calendar** is a DAX date table, marked as a date table (*Table tools → Mark as date table*). This is required for time intelligence (`SAMEPERIODLASTYEAR`).
- Show ID columns in the bridges are **hidden**, so report builders don't use the wrong one.
- *Auto date/time* is **off** (`File → Options → Current file → Data load`). The Calendar table replaces the hidden auto date tables, which keeps the model smaller.

How to create a relationship in the UI: **Model view** → drag `TitleCountry[Show ID]` onto `Titles[Show ID]` → set *Cross filter direction = Both*.

---

## 4. DAX

### 4.1 Calendar table (Modeling → New table)
```DAX
Calendar =
ADDCOLUMNS (
    CALENDAR ( DATE ( 2008, 1, 1 ), DATE ( 2021, 12, 31 ) ),
    "Year", YEAR ( [Date] ),
    "Month No", MONTH ( [Date] ),
    "Month", FORMAT ( [Date], "MMM" ),
    "Quarter", "Q" & QUARTER ( [Date] )
)
```
Then select `Month` → **Sort by column → Month No**. Without this, months sort alphabetically (Apr, Aug, Dec…).

### 4.2 Measures (all in the `Titles` table, in display folders)

| Folder | Measure | DAX | What to learn |
|---|---|---|---|
| 1 Core | Total Titles | `DISTINCTCOUNT ( Titles[Show ID] )` | Base measure; all others build on it |
| | Movies | `CALCULATE ( [Total Titles], Titles[Type] = "Movie" )` | **CALCULATE** changes the filter context |
| | % Movies | `DIVIDE ( [Movies], [Total Titles] )` | Use `DIVIDE`, not `/`: it returns blank instead of an error when dividing by 0 |
| | Countries | `DISTINCTCOUNT ( TitleCountry[Country] )` | Counts from the bridge table |
| | Selection Label | `"Showing " & FORMAT([Total Titles],"#,0") & …` | Dynamic text that reacts to slicers |
| 2 Strategy | % Non-US Titles | `DIVIDE ( CALCULATE([Total Titles], Titles[Primary Country] <> "United States", Titles[Primary Country] <> "Unknown"), CALCULATE([Total Titles], Titles[Primary Country] <> "Unknown") )` | "Unknown" is removed from **both** the numerator and the denominator, so missing data doesn't bias the % |
| | Median Content Age | `MEDIAN ( Titles[Content Age (yrs)] )` | Median, not average: a few 50-year-old classics would distort an average |
| 3 Format | Avg Movie Minutes | `CALCULATE ( AVERAGE ( Titles[Duration Value] ), Titles[Type] = "Movie" )` | |
| | % TV Shows With 1 Season | `DIVIDE ( CALCULATE([Total Titles], Titles[Type]="TV Show", Titles[Duration Value]=1), [TV Shows] )` | |
| 4 Time | Titles Added PY | `CALCULATE ( [Total Titles], SAMEPERIODLASTYEAR ( 'Calendar'[Date] ) )` | Time intelligence; needs the marked date table |
| | YoY Growth % | `DIVIDE ( [Total Titles] - [Titles Added PY], [Titles Added PY] )` | |
| | Catalogue Size (Running) | `CALCULATE ( [Total Titles], FILTER ( ALL ( 'Calendar'[Date] ), 'Calendar'[Date] <= MAX ( 'Calendar'[Date] ) ) )` | Running-total pattern: remove the date filter with `ALL`, then keep dates up to the current one |
| 5 Ranking | Country Rank | `IF ( ISINSCOPE ( TitleCountry[Country] ), RANKX ( ALLSELECTED ( TitleCountry[Country] ), [Total Titles], , DESC, DENSE ) )` | **RANKX** + **ISINSCOPE** (no rank on the total row) + **ALLSELECTED** (rank inside the slicer selection) |
| | Top 10 Countries | `IF ( [Country Rank] <= 10, [Total Titles] )` | Returns blank outside the top 10, so the chart drops those countries. A dynamic Top N that still respects slicers |

The full list is in `dax/measures.dax`. The same code is in `Netflix.SemanticModel/definition/tables/Titles.tmdl`.

> **Filter context in one sentence:** a measure is evaluated once per cell of a visual, and the filters for that cell (the row's year, the slicer's type, a clicked country) are its *filter context*. `CALCULATE` adds to or overrides that context.

---

## 5. Report pages

Canvas size is 1920 × 1080 (*Format page → Canvas settings*).

| Page | Visuals | Question it answers |
|---|---|---|
| **Overview** | 5 KPI cards; stacked column chart (titles added per year by type); donut (movies vs TV); bar charts (Top 10 countries, Top 10 genres); slicers for Type and Year added | How big is the catalogue, and where does it come from? |
| **Content & Genres** | 4 cards (genres, avg movie minutes, avg seasons, % 1-season shows); bar chart by genre group; donut by audience; column chart by rating × type | What kind of content is it? |
| **Growth & Strategy** | Line: % non-US titles by year; line: % TV shows by year (both 2014 onwards); running catalogue size; matrix year × month | How did the content strategy change over time? |
| **Title Explorer** | Dynamic selection label; 5 dropdown slicers; table of titles, newest first | Look up any title |

Design choices:
- The **line charts start in 2014** (a visual-level filter: Year Added ≥ 2014). Before 2014 Netflix added only 1–24 titles a year, so one title moved the % by up to 50 points. That is noise, not a trend.
- The 10 titles with no date show in the matrix as a **blank Year row**. They are kept rather than hidden, so the matrix total still equals 8,807.
- The Top 10 charts use the `Top 10 …` measures rather than the visual's Top N filter, so the logic lives in the model and can be reused.

---

## 6. Validation (how I know the numbers are right)

`qa/answer_key.py` recomputes every headline number in pandas, independently of Power BI. The report matches it:

| Check | Python | Power BI |
|---|---|---|
| Total titles | 8,807 | 8,807 ✅ |
| Movies / TV shows | 6,131 / 2,676 | 6,131 / 2,676 ✅ |
| Countries (distinct) | 122 | 122 ✅ |
| Genres (distinct) | 42 | 42 ✅ |
| % Non-US (first-listed country, known only) | 59.7% | 59.7% ✅ |
| Avg movie length | 99.6 min | 100 (rounded) ✅ |
| Avg TV seasons | 1.76 | 1.76 ✅ |
| TV shows with 1 season | 67.0% | 67.0% ✅ |
| Audience mix: Adults / Teens / Kids | 45.5 / 43.1 / 10.3% | 45.52 / 43.15 / 10.31% ✅ |
| Non-US share 2014 → 2018 | 20.8% → 67.2% | same curve ✅ |
| Matrix grand total | 8,807 | 8,807 ✅ |

---

## 7. Findings

1. **Netflix went global, fast.** Among titles added in 2014, only **21%** had a non-US first country. By 2018 it was **67%**, and it stayed around 53–60% after. India (1,046 titles) is the #2 country after the US (3,690), ahead of the UK (806).
2. **The catalogue grew in a burst, then slowed.** Additions rose from 82 (2015) to a peak of **2,016 in 2019**, then fell to 1,879 (2020) and 1,498 (2021, data only to September).
3. **TV is a growing share of new additions:** 25.0% (2018) → 29.4% → 31.7% → **33.7% (2021)**.
4. **Most TV shows are short-lived.** **67%** of TV shows on Netflix have only **one season**; the average is 1.76.
5. **The catalogue is mostly for adults and teens.** Adults 45.5% and teens 43.1%; kids content is only **10.3%**. TV-MA alone is the biggest rating.
6. **Netflix adds fresh content.** From 2016 onward, the median title was about **1 year old** when added, so this is not mainly an old-library catalogue.
7. **"International" is the biggest genre group.** "International Movies" (2,752) is the #1 Kaggle genre, ahead of Dramas (2,427) and Comedies (1,674).

**Limitations, stated honestly:**
- This is one Kaggle snapshot of the US catalogue; it shows titles **added**, not titles removed or viewed.
- Country = production country as listed. 831 titles (9%) have no country.
- 2021 is a partial year (to 25 Sep).
- No viewing or revenue data, so these findings describe **supply**, not popularity.

---

## 8. How to rebuild it yourself (revision checklist)

1. Get data → Text/CSV → `netflix_titles.csv` → **Transform Data** (never "Load" directly).
2. Create the `DataFolder` parameter; edit the Source step to use it.
3. Clean `Raw`: headers, types, blanks → null. Disable its load.
4. Reference → `Titles`: fix the 3 bad rows, parse dates, add derived columns.
5. Reference → 4 bridge tables using **Split into Rows**.
6. Close & Apply → Model view → create 4 relationships (both directions).
7. New table → `Calendar` → mark as date table → relate to `Titles[Date Added]` → sort Month by Month No.
8. Create the base measure `Total Titles`, then build every other measure on top of it.
9. Build the pages: cards → trend → breakdowns → slicers. Add titles to every visual.
10. Validate against an independent calculation before trusting any number.

### Interview questions this project prepares you for
- *Why a bridge table instead of splitting countries into columns?* Columns (Country1, Country2…) can't be filtered or counted properly; rows can.
- *DISTINCTCOUNT vs COUNTROWS?* Through a bridge table, one title can appear several times; DISTINCTCOUNT on Show ID stops double counting.
- *CALCULATE vs FILTER?* CALCULATE changes the filter context. FILTER is an iterator that returns a table, used inside CALCULATE when the condition is complex (as in the running total).
- *Why mark a date table?* So time-intelligence functions know which column is the continuous date column.
- *Median vs average?* The content-age data is skewed by old classics, so the median shows the typical title better.
- *What is PBIP?* Power BI's text-based project format, used for source control.

---

## Repo layout
```
Netflix.pbip, Netflix.Report/, Netflix.SemanticModel/   Power BI project
data/raw/netflix_titles.csv                             Source data (CC0)
powerquery/*.pq                                         M code, one file per query
dax/measures.dax                                        All DAX
qa/answer_key.py, qa/answer_key.json                    Independent validation
docs/images/                                            Screenshots
```
Built with Power BI Desktop (PBIP / TMDL format). Dataset © its Kaggle author, released under CC0.
