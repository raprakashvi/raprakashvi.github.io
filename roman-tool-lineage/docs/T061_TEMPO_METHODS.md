# T061: method notes for testing gradual vs punctuated change in dated museum records

Written 2026-12-12 (DeepSeek) for T-061. Companion: `agents/reports/T-061.md` (literature review and the
three recommended tests). This file holds the operational detail: definitions, statistics, null models,
sampling controls, power, and the pre-registration template. Nothing here has been run on project data
except the counts and simulations named. No code, release, pipeline or site file is touched.

## 1. What "gradual vs punctuated" can mean, and why it must be split

The phrase hides three different claims. They have different units, different nulls and different data.

| Claim | Unit | Statistic | Literature model | Test family |
|---|---|---|---|---|
| **A. Abrupt shift in a property** (e.g. organic handles give way to metal within a few years) | dated record with a binary/ordinal outcome | break location and shape of the outcome curve | diffusion vs step; E5 hinge; E7 material shares | step vs logistic vs smooth models (Tests 1–2) |
| **B. Bursts in the rate of new forms** (many new types in a short window, then stasis) | type/form with a first-appearance date | rate of origination, clustering of first appearances | birth–death rate shifts (Gjesfjeld), punctuated equilibrium (Valverde & Solé), correlated novelties (Tria) | rate-shift / changepoint / burstiness (Test 3) |
| **C. Innovations cluster in the external chronology** | dated innovation event (T-060) | inter-arrival clustering | Kolodny's model; patent recombination (Youn); adoption lags (Comin & Hobijn) | Poisson/scan/change-point tests on the event list |

A finding for A says nothing about B. A museum can show a sharp material break (adoption of a new material
that already existed) while the rate of new instrument forms is smooth, and vice versa. The report therefore
recommends one test per claim, not one global "punctuated?" test.

**Decision rule used throughout.** "Punctuated" is only claimed when a model with a break beats a smooth
model by a pre-registered margin, the break survives the sampling controls in §4, and it replicates in a
museum or collection not used to find it. Otherwise the result is reported as "timing not resolved", as T-058
E5 already does for asepsis.

## 2. Statistics

### 2.1 Shape comparison on a binary outcome (recommended primary)

For records with a production year $t_i$ (range midpoint) and outcome $y_i \in \{0,1\}$ (e.g. non-organic
handle material), compare four models by BIC (or marginal likelihood):

1. **Constant:** $p(y=1)=p_0$.
2. **Logistic (gradual diffusion):** $\mathrm{logit}\,p = \alpha + \beta t$.
3. **Step (abrupt):** $p = p_1$ for $t<b$, $p = p_2$ for $t \ge b$; $b$ searched on a grid.
4. **Two-step or logistic + step:** only if 3 beats 2; extra parameters must earn their keep.

ΔBIC = BIC(smooth) − BIC(abrupt); positive values favour the abrupt model. Report the break location with a
bootstrap CI over records (2,000 resamples), and the fitted shares either side.

**Why a step, not a hinge.** The obvious "breakpoint" in a logistic (a change in slope at $b$, as in T-058 E5)
is a weak test: it is close to a single logistic unless the slope change is severe. In the simulations in §5
a true step was detected 98 % of the time at n = 900 by the step-vs-logistic comparison, while a hinge test on
the same data detected a slope change only 8 % of the time. E5's wide breakpoint CI (1870–1923) is what a
low-power hinge test produces; it is not evidence that the process was gradual.

### 2.2 Adoption curve and lag (recommended for Test 1)

For each innovation with an independent date $t_0$ (T-060) and an outcome that marks its use (material class,
mechanism, type), fit a monotone adoption curve to the records:

- logistic: $p(t) = 1/(1+\exp(-(t-\mu)/s))$;
- or Gompertz if the approach to the ceiling is asymmetric.

Statistics: adoption midpoint $\mu$ (year at 50 % of the fitted ceiling), 10–90 % duration $= 4.39s$ (logistic),
and **lag** $L=\mu-t_0$. Pool lags across innovations and museums with a hierarchical model (partial pooling;
innovation and museum as random effects) so that thinly represented innovations borrow strength. Report the
median lag, its 95 % interval, and the between-innovation SD. Compare with Comin & Hobijn's cross-country
average of 45 years (15 technologies, 166 countries) as a benchmark, not as a null.

**Nulls.** (i) $L=0$: museum production dates equal invention dates. (ii) A common lag shared by all
innovations, tested against innovation-specific lags. (iii) A parametric bootstrap from a constant-share model
with the observed exposure (no adoption at all). The informative comparison is (ii) vs innovation-specific
lags: if all lags are equal, the "lag" is a property of the recording system, not of the technology.

**Left truncation.** A museum can only record an innovation after the museum or the class existed. Model
exposure from the first dated record of the class in that museum, and exclude cells with no exposure.

### 2.3 Rate shifts and burstiness (Test 3)

For the sequence of first appearances of new forms (normalised type names or a curated family vocabulary):

- **Rate-shift model.** Treat each form as a lineage with first and last museum date (range data). Fit a
  constant-rate vs multi-rate birth–death model (PyRate/LiteRate as in Gjesfjeld et al.; RJMCMC, Bayes factors
  for rate shifts). Range data avoid the preservation model that occurrence data need.
- **Simpler alternative when n is small.** Poisson regression of first appearances per period with a
  piecewise-constant rate (PELT changepoint on the log rate, Killick & Eckley) and a penalty chosen by
  simulation, not by eye. Report the number and location of changes and the improvement over one rate.
- **Burstiness without segmentation.** Coefficient of variation of inter-arrival times (Poisson ⇒ CV = 1),
  and a scan statistic over windows. These are cheap and robust to binning choices; use them as a screen
  before any segmentation.

**Null.** A sampling-matched Poisson process: expected first-appearance rate proportional to the number of
dated records available in that period (exposure), drawing forms from the observed vocabulary with
replacement. This null encodes "new names appear because more objects were catalogued", which is the main
alternative to a real burst. Rejecting it is necessary but not sufficient: name synonyms also inflate
apparent origination, so the vocabulary must be normalised and a synonym audit reported.

### 2.4 Neutral nulls for form change

Three ready-made nulls, in increasing order of realism:

1. **Random copying (drift).** Bentley et al.: variant frequencies follow power laws under random copying;
   the null predicts turnover without selection. Use for frequency distributions of makers/types.
2. **Accumulated copying error (ACE).** Kempe et al.: metric variation grows as a random walk with copying
   error SD ≈ 0.034 per transmission; with generation time and dated sequence length, this gives an expected
   spread. Observed spread below prediction ⇒ standardisation/selection; above ⇒ diversification.
3. **Time-varying neutral model.** Kandler & Shennan: population size and mutation rate change over time;
   the probability of the observed assemblage under neutrality is the test statistic. This is the right null
   for museum series, whose acquisition rate is not constant.

Lycett's inversion (test neutrality first, claim selection only when it is rejected) is the ordering to use.
Do not start from "there was a rupture"; start from "a constant process with this exposure would produce
what we see".

## 3. What the data can carry (measured 2026-12-12)

Counted here from `data/intake/*` with the intake flags as stored. "Narrow" = date range ≤ 25 years.

| Source | Records | Included | Dated | Exact year | Narrow ≤25 y | Material | Maker | Place |
|---|---|---|---|---|---|---|---|---|
| Science Museum Group | 30,535 | 25,989 | 22,403 | 604 | 3,246 | 25,162 (96.8 %) | 2,998 | 12,279 |
| Boerhaave catalogue sample | 14,000 | 14,000 | 11,063 | 2,987 | 6,631 | 246 (1.8 %) | 6,215 | 6,655 |
| NEMO catalogue | 22,063 | 22,063 | 13,287 | 3,688 | 7,840 | 21,709 (98.4 %) | 22,051 | 575 |
| Teylers catalogue | 14,000 | 14,000 | 7,949 | 4,596 | 5,833 | 8,267 (59.0 %) | 8,307 | 2,067 |
| Boerhaave intake (platform) | 544 | 479 | 479 | 59 | 254 | 5 (1.0 %) | 378 | 235 |

SMG morphological families (included / narrow-dated): grasping 4,837 / 626; probe, spatula, spoon 2,226 / 160;
blade 1,743 / 170; speculum, dilator 1,468 / 131; other 15,715 / 2,159. T-058's surgical pool is 10,148
records; the four families above hold 10,274 included records, of which 1,087 are narrow-dated.

T-030 codebook families (`data/evidence/catalogue/principles_A.jsonl`, joined to the catalogue records):
3,272 families; 180 with ≥ 30 records; 77 with ≥ 30 narrow-dated; 40 with ≥ 30 narrow-dated **and** records in
≥ 2 museums. Surgical families are thin: forceps 176 (83 narrow), obstetric forceps 30 (23), speculum 63 (30),
syringe 89 (32), catheter 51 (19), scalpel 45 (9). The codebook is an AI product: per T-058 rules it cannot
serve as ground truth for a headline claim, only as a stratification or a candidate vocabulary.

Material classes already exist for SMG in `results/tables/t058/material_classes.csv` and `e7_fields.json`
(18,156 tokens, 1.1 % unmapped; stainless steel 162, vulcanite/ebonite/plastic/rubber 436, nickel-plated
1,466, ivory/bone/tortoiseshell/horn 1,389, wood 2,173). Those counts are the natural input to Test 1.

**Binding constraint.** The limit is not record count but narrow dating and field coverage. SMG has 3,246
narrow-dated records in total and 1,087 in the surgical families. Boerhaave has almost no material field
(246 of 14,000), so a material-based test cannot be replicated there from catalogue text; Teylers (59 %) is
the only other collection with material at scale, but its objects are scientific, not surgical.

## 4. Sampling and collecting bias: required controls

Museum series are a record of acquisition as much as of production. Boakes et al. show how recording effort
distorts apparent trends; the same holds for catalogues. For every tempo statistic:

1. **Exposure.** Count dated records per period per museum; use it as an offset or weight. Report the exposure
   series next to every result.
2. **Composition.** Standardise the outcome to a fixed family/class mix (T-058 E7 found a raw 1890s→1900s step
   that was 61 % grasping forceps). Use direct standardisation or family fixed effects.
3. **Date width.** Prefer range ≤ 25 y; sensitivity at ≤ 10 y and ≤ 50 y. Weight by 1/width when using all dated
   records; report how many records are lost at each threshold.
4. **Batch dating.** Check for blocks of identical ranges (E7: 65 of 94 records in one decade shared 1890–1910).
   Cluster-robust or batch-level bootstrap, and report the largest batches.
5. **Accession blocks and donors.** Check whether a period's records come from one donor/collection
   (accession prefixes, `raw` provenance). Rerun with at most k records per accession block.
6. **Left truncation.** Model exposure from the class's/museum's first dated record; exclude unexposed cells.
7. **Field drift.** Material and place vocabularies change over time (e.g. "nickel-plated" vs "plated").
   Map to fixed classes (existing table), report unmapped share, and test the mapping on pre-1860 nickel records
   (E7's falsification check).
8. **Paper media and registration cards.** Exclude by the existing lists and `image_kind.json`; never let a
   medium word become a function label (T-034 correction).
9. **Replication.** Discovery set and confirmation set fixed before the run; the confirmation museum is not
   looked at while designing. T-058's practice (SMG discovery; others confirmation) is the template.
10. **Seal.** Bet 1 seals Boerhaave and Teylers (and later harvests) against per-decade disparity, variety and
    embedding statistics. Counts of eligible types and decades are allowed. None of the three recommended
    tests needs a disparity statistic; confirm with the supervisor before computing per-decade variety on a
    sealed set.

## 5. Power (simulations run 2026-12-12, seeds 20261212–20261214)

Assumptions: years uniform on 1800–1950; date noise SD 8 y; break searched on a 1-year grid 1830–1940 with the
search cost charged to BIC (2 ln 111); 400 replicates per cell; detection = ΔBIC > 10.

**Step vs logistic (true abrupt change 0.45 → 0.05 at 1900):**

| n | detection | estimated break (mean ± SD) |
|---|---|---|
| 300 | 0.47 | 1901.1 ± 6.3 |
| 900 | 0.98 | 1901.5 ± 3.9 |
| 2,500 | 1.00 | 1901.7 ± 2.9 |

**False positive rate when the truth is a smooth logistic (same n):** 0.00 at 300, 900 and 2,500.

**Hinge test (slope change at 1890; p(1800) = 0.50; slopes −0.012 → −0.035):**

| n | detection (ΔBIC > 10) | break SD |
|---|---|---|
| 300 | 0.02 | 41 y |
| 900 | 0.08 | 34 y |
| 2,500 | 0.48 | 20 y |

**Adoption midpoint precision (logistic, midpoint 1910, scale 8 y, date noise 8 y; binned-CDF fit):**

| n | SD of midpoint |
|---|---|
| 100 | 1.7 y |
| 300 | 1.0 y |
| 1,000 | 0.5 y |
| 3,000 | 0.3 y |

The adoption figure is optimistic (it ignores between-type heterogeneity and acquisition exposure); treat it
as a lower bound on the uncertainty. The step-vs-logistic result is the load-bearing one: with ~900 records a
real abrupt change is found almost always, and a gradual change is not mislabelled as abrupt. With ~300
records the same test is a coin flip, which is why pooling across families is required.

## 6. Pre-registration template (fill before running)

- **Claim.** One sentence, in the form "the share of X changes abruptly / gradually around ___".
- **Unit and population.** Records included by a stated rule; exclusions listed by name.
- **Outcome.** Field(s) and mapping table, frozen; unmapped share reported.
- **Discovery / confirmation sets.** Museums and years; confirmation not inspected during design.
- **Models.** Constant, logistic, step, (two-step). Penalty and comparison statistic (BIC or Bayes factor).
- **Primary statistic and CI.** Break year, adoption midpoint, lag, rate-shift count; bootstrap scheme and seed.
- **Nulls.** Sampling-matched Poisson/logistic; date-shuffle within museum; exposure offset.
- **Sensitivity.** Date width 10/25/50 y; family mix standardised; per-accession cap; paper media excluded.
- **Kill criteria.** e.g. "if the step does not beat the logistic by ΔBIC > 10 in the discovery set, report the
  timing as unresolved"; "if the break lies outside the innovation's availability window, the field is wrong".
- **What would change the paper's claim.** State it before seeing the result.

## 7. Mapping to existing project assets

| Need | Existing asset |
|---|---|
| SMG records, dates, material, length | `data/intake/sciencemuseum/records.jsonl` |
| Boerhaave / NEMO / Teylers catalogue records | `data/intake/catalogue_*/records.jsonl.gz` |
| Material classes and token map | `results/tables/t058/material_classes.csv`, `e7_fields.json` |
| Family-standardised material shares | `results/tables/t058/e7_standardised.json` |
| Hinge/breakpoint code and results (E5) | `scripts/analysis/t058_e5_asepsis.py`, `results/tables/t058/e5_asepsis.json` |
| Family labels (AI, not ground truth) | `data/evidence/catalogue/principles_A.jsonl`, `data/evidence/science-technology/principles/CODEBOOK.md` |
| Curator codes (Boerhaave) | `categories` in `data/intake/catalogue_boerhaave/records.jsonl.gz` |
| Independent innovation dates | `results/tables/t060_innovation_chronology.csv` (105 rows; 83 dated 1500–1950, 22 Roman presence-only; T-060) |
| Museum/collection metadata | `data/intake/*/records.jsonl`, `results/tables/museum_harvest_2026-10-28.json` |

## 8. Limits of this note

- All literature entries were judged from published abstracts (full text read only for Gjesfjeld et al.);
  the report flags this.
- The simulations assume uniform sampling and one clean break; real catalogues are neither. They are used to
  rank tests by power, not to predict a result.
- Nothing here is a result about surgical instruments. It is a design for tests that could produce one, with
  the nulls and kill criteria fixed in advance.
