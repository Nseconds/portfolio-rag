# Who Is Switching to Clean Power? (Tableau)

A data story on the global electricity transition, 2000–2025, with a close look at the **UAE** and **India**.
Data: **Our World in Data** energy dataset (built from Ember and the Energy Institute Statistical Review), CC BY 4.0.

> **Status:** data prep, findings and the story design are done. The Tableau workbook itself is being built from them; the images below are Python previews of each story point.

![World](docs/preview/1_world.png)

## Key findings
All numbers come from `prep.py` (see `docs/findings.json`). 2024 is the latest year with full country coverage.

| Finding | Number |
|---|---|
| World electricity from low-carbon sources | **33.5% (2015) → 40.9% (2024)** |
| World solar + wind share | **4.5% → 15.0%** |
| **UAE** low-carbon share | **0.2% → 31.7%**: 5th-fastest gain of 106 countries |
| UAE carbon intensity of electricity | **675 → 468 gCO₂/kWh** (−31%) |
| **India** solar share | **0.5% → 7.0%** of electricity |
| India coal share | **76.8% → 74.5%**: still three-quarters of the power |
| India electricity use per person | **+42%** since 2015 |

**So what:** the UAE shows how fast a country can change when it builds nuclear (Barakah) and utility-scale solar together. India is adding solar faster than almost anyone, but demand is growing so fast that coal's share barely moves.

![UAE](docs/preview/3_uae.png)

## The story (5 points)
1. **The world is switching: slowly.** Global mix 2000–2025.
2. **Who moved fastest since Paris?** Leaderboard of low-carbon gains, 2015–2024.
3. **UAE:** from 100% gas to one-third clean in nine years.
4. **India:** the solar boom is real, but coal still rules.
5. **Explore any country:** parameter-driven explorer with a carbon-intensity map.

## Files
| File | What |
|---|---|
| `prep.py` | Downloads OWID data, cleans it and writes Tableau-ready CSVs (country-year, long mix, leaderboard) |
| `data/tableau/*.csv` | Ready to connect: no Python needed |
| `docs/BUILD_GUIDE.md` | Step-by-step Tableau build: relationships, LOD expressions, table calcs, parameters, story, publishing |
| `docs/preview/` | Previews of each story point, rendered in Python from the same CSVs |

## Run
```bash
pip install -r requirements.txt
python prep.py      # refresh data from Our World in Data
python preview.py   # optional previews
```

## Credits
Our World in Data, energy dataset (github.com/owid/energy-data), CC BY 4.0. Electricity data from Ember (Yearly Electricity Data, 2026) and the Energy Institute Statistical Review of World Energy (2025).

## License
Code: MIT, see [LICENSE](LICENSE). Data keeps its original licence (see above).
