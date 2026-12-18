# T-058: three surgical experiments for the paper (protocol, written before any result)

Started 2026-12-11 by Claude (supervisor). Lead's request: with a focus on surgical tool evolution and
gaps, find two or three exemplary experiments that show what a multi-museum record, kept in one intake
format, makes possible, and that support a conversation with the Pitt Rivers Museum about adding its
collection. Results are appended under each experiment. A result is not changed after it is seen.
If a threshold is changed, the reason is recorded under "Changes".

## Rules that apply to all three

- **Ground truth is never the AI's own output.** Labels come from the museums' own fields: object
  names, SMG categories, dates, the Boerhaave catalogue's designer attributions ("volgens X") and lock
  descriptions. The family crosswalk is a fixed keyword rule (`morph_meta.classify_text` for English
  intakes, `boerhaave_layer.BRANCH_RULES` / release families for Boerhaave), not an embedding.
- **Bet 1 seal kept.** No per-decade disparity or variety statistic on Boerhaave, Teylers or SMG.
  E2 uses counts only; E3 uses design identity, not variety over time.
- **No unseen-species estimate (Bet 2).** E3 scores gate 3 (match recall) only if ≥ 20 cross-museum
  eponym pairs have vectors, as `NATURE_BETS.md` requires.
- **Museums are counted once.** Names are folded with `bet2_common.museum_key`; the curated research
  corpus is not a museum and is excluded from every cross-museum count.
- **Data added in this task.** A targeted fetch of SMG thumbnails (`scripts/ingest/smg_fill_images.py`,
  rule and seed in its header and `results/tables/t058/smg_fill_selection.json`), then the normal
  offline intake replay and the normal `embed_all` path. Selection was fixed before any analysis.
- Seeds 20261211. Heavy work through `scripts/run_limited.sh`.

## E1: adding a museum, measured (the ingestion experiment)

**Question.** What does it cost to add one museum in the intake format, and what does the record gain?
Science Museum Group (SMG) is the natural experiment: it entered late (T-043 vectors, T-049 site),
and this task adds about 3,900 more of its photographs through the same path.

**Measures.**
1. *Cost.* Records, requests, wall time, failures, duplicates, licence classes, lines of
   source-specific code (the SMG source file plus its YAML).
2. *Placement.* For each museum with ≥ 50 photographed surgical objects in a shared family, hold it out
   and retrieve its objects' 10 nearest neighbours among *other* museums (frozen SigLIP 2 image vectors,
   museum-centred). Score precision at 10 on the shared family. Baselines: the same retrieval with
   family labels shuffled within the candidate pool (1,000 shuffles), and the family prior (share of
   the majority family). Bootstrap 95 % CI over held-out objects (2,000 resamples).
3. *What it adds.* Family × period cells newly populated (from E2), cross-museum mutual-nearest pairs
   gained, eponym cross-museum pairs (Bet 2 gate 3: 10 before).
4. *Minimum intake format.* The fields each measure actually read.

**Kill.** If SMG's held-out P@10 is not above the shuffled baseline's 95 % upper bound, the claim
"a new museum's objects land next to the right objects elsewhere without training" fails for SMG,
and E1 reports cost and coverage only.

## E2: where the surgical record has gaps, and who fills them

**Question.** For six instrument families shared across museums, which periods are held by many
museums, which by one, and which by none? How much of each family's timeline depends on one museum?

**Unit.** Included records of every surgical intake, plus the Boerhaave catalogue's medical records
(replacing the 544-record Boerhaave intake, which they contain). Metadata only: a record counts with
or without a photograph; a second table repeats everything for photographed records.

**Families.** Obstetric forceps; specula and dilators; scalpels and knives; lithotomy; probes,
spatulas and spoons; grasping forceps and tweezers (clamp forceps included). Mortars, pestles, ear
cleaners and every record whose function is `other` are excluded and counted.

**Periods.** Before 500 BCE; 500 BCE–499 CE; 500–1499; then 50-year bins 1500–1999. A record enters
the bin holding the midpoint of its date range if the range is ≤ 100 years (after 1500) or ≤ 500 years
(before 1500). Records with wider ranges or no date are counted, not placed.

**Measures.** Museums per cell; share of populated cells held by a single museum; for each museum,
cells lost if it is removed; accumulation of populated cells as museums are added in random order
(1,000 orders) against the largest-first order; empty cells inside each family's first and last
populated period.

**Kill.** If one museum holds ≥ 90 % of populated cells in every family, the record is not
complementary and E2 becomes a one-paragraph note.

## E3: obstetric forceps — are named designs recognised across museums?

**Question.** Obstetric forceps are documented as a lineage of named designs (Smellie, Levret,
Baudelocque, Naegele, Simpson, Tarnier, Barnes, and others). Do photographs of a design held in one
museum find the same design in another museum, without training?

**Labels.** Boerhaave: the catalogue's designer attribution (`boerhaave_obstetric_forceps.csv`,
`people` with role designer) and the Bet 2 eponym rule on the title. SMG and others: the Bet 2 eponym
rule (attributive matches only). Only designs present in ≥ 2 museums with ≥ 3 photographed objects
in total are scored.

**Measure.** For every labelled object, rank the labelled objects of the *other* museums by cosine
(frozen SigLIP 2 image and DINOv2-L, museum-centred). Report top-1 and top-5 design accuracy and
mean reciprocal rank. Baseline: labels shuffled among the other museum's objects (1,000 shuffles).
Second, inside Boerhaave only: lock type (English / French / German and variants, from the catalogue
text) predicted by leave-one-out 5-nearest-neighbours, against the majority class.

**Gate.** Cross-museum scoring runs only with ≥ 20 cross-museum same-design pairs (Bet 2 gate 3).

**Kill.** Top-1 cross-museum accuracy within the shuffled baseline's 95 % interval: designs are not
recognisable from photographs across museums; report as a null.

## E5: when did surgical instruments become sterilisable? (discovery candidate, protocol fixed 2026-12-11)

**Why this one.** The lead asked what the discovery is. E1–E3 are method evidence. The direction of E5 is known to
historians (organic handles gave way to all-metal instruments after antisepsis and heat sterilisation), so the
direction is not the claim. The claim to test is the **timing and lag**: when the switch happened, how long after
Lister (1867) and steam sterilisation (Schimmelbusch, c. 1886–1891), whether it differs by country of manufacture,
and whether independent museums agree. Measured from museum text, with photographs as an independent check.

**What has already been seen.** A probe on 2026-12-11 over all included SMG records (every function, so mortars and
pharmacy ware were mixed in) showed a non-metal share of about 0.5–0.65 up to the 1890s, then 0.31 (1900s) and 0.12
(1930s). SMG is therefore the **discovery set**. Confirmation sets, not yet looked at by decade: Smithsonian NMAH,
the Boerhaave catalogue, and the aggregator museums. On them only coverage counts may be computed until the code
below is frozen.

**Unit.** Included records of the six E2 families plus handled instruments named by the museum: scissors, saws,
trephines, elevators, curettes, needle holders (name regex `scissor|saw\b|trephin|trepan|elevator|curette|needle
holder`). Production range ≤ 25 years; year = midpoint; 1800–1959.

**Outcome.** Non-metal handle material: the museum's material field matches
`ebony|ivory|bone|horn|wood|tortoise|mother.of.pearl|shagreen|whalebone|leather|ebonite|vulcanite|gutta`
(organic plus hard rubber, none of which survive heat sterilisation). Sensitivity: organic only (no ebonite,
vulcanite or gutta-percha). Records with no material field are counted, not used.

**Breakpoint.** Logistic regression of the outcome on year with a hinge at year b (slope allowed to change at b),
b searched over 1840–1930 in 1-year steps by maximum likelihood; 95 % CI from 2,000 bootstrap resamples of
objects (seed 20261211). Reported with T½: the year the fitted share falls to half its value at b.

**Country.** SMG `place` folded to United Kingdom (London, England, Great Britain, Scotland, Sheffield, Edinburgh),
France (Paris, France), Germany (Germany, Tuttlingen, Berlin), United States; breakpoint per country with ≥ 150
dated records.

**Photograph check.** On photographed objects with a material field, predict non-metal versus metal from the
frozen SigLIP 2 image vector (leave-one-out 15-nearest-neighbours). Report balanced accuracy against the
catalogue, and the breakpoint of the photo-predicted share.

**Kill.**
1. Material recording drifts: the share of records with any material differs by > 20 points between the 20 years
   before and after the SMG breakpoint → stop, cataloguing artefact.
2. Confirmation museums (each with ≥ 150 eligible records): breakpoint more than 15 years from SMG's with
   non-overlapping CIs → the timing is museum-specific, not a property of the instruments.
3. Photograph check: balanced accuracy ≤ 0.6, or no drop in the photo-predicted share → the text signal is not
   visible in the objects.

**Amendment (2026-12-11, before any E5 result beyond the probe above).** The lead lifted the Bet 1 seal for E5
("go ahead with sealed set rule") and said no full SMG download is needed. Confirmation sets:
1. *Boerhaave text.* Catalogue description (Dutch), joined by catalogue id. Non-metal handle when a material word
   (`ebben|ivo+r|benen|been|hoorn|hout|schildpad|parelmoer|ebonie?t|vulcani|gutta|leder|leren`) occurs within three
   words of a handle word (`handvat|handvatten|heft|greep|handgreep`), in either order; metal handle when a handle
   word occurs with no such material word nearby; otherwise unknown (not used).
2. *Photographs.* A 15-nearest-neighbour classifier on frozen SigLIP 2 vectors (museum-centred), labelled by SMG's
   material field, scored leave-one-out on SMG; then applied unchanged to every photographed Boerhaave object of the
   E5 unit, checked against the Boerhaave text label where one exists, and its predicted share fitted with the same
   hinge model.
Kill 2 applies to each confirmation series separately.

## E6: which surgical forms persisted from antiquity? (protocol fixed 2026-12-12, before any result)

**Question.** For each family, does an ancient instrument (made before 500 CE) look like the same family made after
1700, more than chance, and does this differ between families? Persistence of form over 1,200+ years is the
evolutionary question; the families give a ranking from conserved to changed.

**Unit.** E1's pool (photographed, family by fixed rule, frozen SigLIP 2 image vectors centred per museum). Ancient:
date midpoint < 500 CE and range ≤ 500 years. Modern: midpoint ≥ 1700 and range ≤ 100 years.

**Measures.**
1. *Ancient → modern.* For each ancient object, the share of its 10 nearest modern objects in the same family
   (P@10). Baseline: modern family labels shuffled (1,000 times); bootstrap 95 % CI over ancient objects.
2. *Persistence ratio per family.* Ancient → modern P@10 divided by modern → modern P@10 (modern objects of that family
   against modern objects of other museums). Near 1: ancient objects are as recognisable as modern ones from another
   museum (form conserved); near the family prior: form changed. Families with ≥ 15 ancient objects only.
3. *Photography control.* The same ancient → modern test inside SMG only (one museum photographed both).
4. *Look.* For the median ancient object of each family, its nearest modern neighbour shown as a photo pair.

**Kill.** Overall ancient → modern P@10 not above the shuffled 95 % upper bound, or above it in all museums together
but not inside SMG alone → no evidence of persistence beyond photography.

**Seal.** The lead lifted the Bet 1 seal for T-058's surgical experiments (2026-12-11); E6 uses no disparity statistic.

### E6 result (2026-12-12; `results/tables/t058/e6_persistence.json`): persistence shown; families differ

- **Pool.** 650 ancient objects (644 SMG, mostly the Sforza/Wellcome Roman set; 3 Met, 2 Valkhof, 1 PAS) and 3,700+
  modern (1700–1999). No ancient obstetric forceps or lithotomy objects.
- **Ancient → modern P@10 0.529 [0.505, 0.551]**; shuffled 95 % upper bound 0.253. **SMG only: 0.373 [0.356, 0.391]** vs
  0.275. Neither kill clause is triggered: ancient instruments find their modern family above chance even when one museum
  photographed both.
- **Per family (persistence ratio = ancient→modern ÷ modern→modern):** probes/spatulas 1.28 (n = 520), scalpels/knives
  0.91 (n = 19, CI 0.45–0.67 on the ancient value), forceps/tweezers 0.60 (n = 71; ancient 0.44 against a 0.36 prior).
  Reading: probe and blade forms are as recognisable after 1,500 years as across modern museums; grasping instruments
  changed most (Roman depilatory tweezers versus hinged, ratcheted modern forceps).
- **Withdrawn:** specula/dilators (90 % of the ancient set are retractors; see Changes).
- **Limits.** The ancient set is essentially one collection in one museum, so "persistence" is shown for Roman vs
  post-1700 European instruments as SMG holds them. Probe ratio > 1 partly reflects the simple, uniform shape of probes
  (modern→modern is lowered by heterogeneous modern probe kits). No ancient set from a second museum is large enough
  (Pitt Rivers, BM or the Naples collection would be).

## E7–E10: material, size and shape, specialisation, place (protocol fixed 2026-12-12, before any result)

All four use **catalogue fields written by curators**, not AI output, except the silhouette measures in E8b and the
place test in E10b. Field analyses use every Science Museum Group (SMG) surgical record (10,148); image analyses use only
the photographed subset, which the photo fill selected, so the two are kept apart in claims. NMAH (405 records with
material) and Berlin (94 with length) are the only other museums with these fields at any scale: the material and size
results are mostly SMG's, and the doc says so.

**E7 Material.** Material tokens are mapped to classes by a fixed table
(`results/tables/t058/material_classes.csv`): plain steel, plated steel (nickel / chrome / unspecified), copper alloy,
iron, silver, wood (incl. ebony), ivory/bone/tortoiseshell, vulcanite/celluloid/plastic, glass, leather, other. Part
prefixes ("handle, ebony") give part-specific material. The unmapped share is reported.
- *Test against the literature.* Published histories date the replacement of ebony, ivory and tortoiseshell handles by
  metal to the 1880s and the dominance of all-metal instruments to the 1890s–1930s (NYAM Center for the History of
  Medicine, after J. Edmonson; Tizzano, PBS 2016). We measure the decade share of records with any organic material,
  95 % Wilson intervals, per family. Hypothesis H7: the share is at least halved between the 1870s and the 1890s.
- *Check (falsifiable).* Commercial nickel plating starts with I. Adams Jr.'s US patent 93,157 (3 August 1869). Kill:
  if > 2 % of records dated to end before 1860 carry "nickel" plating, the material field or the dates are not
  trustworthy and E7 is withdrawn.

**E8 Size and shape.** (a) Stated length (mm) from the parsed dimensions, by family and period (ancient < 500 CE,
1700–1849, 1850–1899, 1900–1999); cases, sets and kits are excluded by name ("case", "set", "kit", "box", "pocket").
Kill: if length is missing non-randomly by period (coverage differing by > 30 points between periods) the comparison is
not reported. (b) From photographs (scale-free, independent of rotation): elongation (long/short side of the
minimum-area rectangle) and solidity (area / convex-hull area) of the segmented silhouette. Segmentation is checked by
eye on 48 images first; if more than 10 % fail, E8b is not run.

**E9 Specialisation.** Distinct object names (normalised: lower case, material and maker words removed) per
50-year period, **rarefied** to equal sample sizes (100 records, 500 draws), overall and per family. H9: the number of
distinct instrument types per 100 records rises from 1750–1799 to 1900–1949. Kill: if the same rise appears with the
names shuffled across periods, it is a sampling artefact.

**E10 Place.** (a) Countries of manufacture (place folded to country by a fixed table) by period: share made in
Britain, France, Germany, other Europe, outside Europe. (b) Do instruments made outside Europe (China, India, Africa)
differ in form from European instruments of the same family? Image vectors: precision at 10 for the label
"European / non-European" within a family against a shuffled baseline. Kill: not above the shuffled 95 % bound.

**Amendment to E10b (2026-12-12, before running it).** Only 27 instruments made outside Europe are photographed, too few
for the image test. Replaced by a catalogue-field comparison: for records dated 1800–1999, material classes and stated
length of instruments made outside Europe (395 records; China 172, India 76, Algeria 38, Africa 30, Japan 19) against
British/European-made instruments of the same family. Fisher exact tests per material class, Mann-Whitney on length;
Holm correction. No kill; reported as description.

### E7–E10 results (2026-12-12; `e7_fields.json`, `e7_robust.json`, `e8b_shape.csv`, `e8b_summary.json`, `e10b_place_fields.json`)

**E7 Material (revised 2026-12-12 after review; `e7_standardised.json`).** 18,156 tokens, 1.1 % unmapped; nickel
check passed (13 of 2,208 records before 1860, 0.6 %). The raw 1890s → 1900s step (0.30 → 0.10) is **not** a result:
the 1900s decade is 61 % grasping forceps (about 2 % organic in every decade), and 65 of its 94 records carry the exact
range 1890–1910 (one dating batch). Family-standardised (fixed 1850–1939 mix): organic 0.29 (1870s), 0.29 (1880s),
0.25 (1890s), 0.18 (1900s), 0.04 (1910s); plated 0.20, 0.37, 0.60, 0.65, 0.53. **Defensible reading: plating rose
from the 1880s and was in most records by the 1890s; organic handle materials declined gradually and fell below
0.1 only in the 1910s.** H7 (halved between the 1870s and 1890s) is rejected, but any comparison with dates in published
histories is post hoc and the histories cited so far are not scholarly sources; it is not claimed. Consistent with E5
(timing not identified). The ≤ 10-year date subset has no records 1880–1910 and cannot resolve the timing.

**E8a Length.** Coverage 82–97 % in every period (kill not triggered). Median stated length, Roman vs 1850–1899:
forceps and tweezers 87 mm [79, 93] vs 165 [163, 166]; scalpels and knives 93 [70, 118] vs 158 [140, 167]; probes and
spatulas 137 [133, 140] vs 165 [154, 185]. Obstetric forceps shorten from 315 mm (before 1850) to 284 mm (1900s).

**E8b Shape (photographs; revised 2026-12-12 after review).** 4,529 of 4,605 images segmented (1.7 % failed; 3 of 48
wrong in the eye check); 4,456 after removing cases, sets and kits by name. The earlier family-level result (scalpels
2.8 → 10.0) was mostly a change of contents: before 1850 the family is dominated by lancets and scarificators
(length ÷ width 2.3–2.4). Scalpels matched by name become moderately more slender: 8.2 (1700–1849) → 9.5 → 10.9
(1900s) at SMG, 8.4 → 11.7 at Boerhaave; consistent with the detachable-blade scalpel of 1914 (Parker; ACS Bulletin
2018), not tested. Roman tweezers (SMG, n = 33) have outline area ÷ convex hull 0.78 [0.73, 0.82]; tweezers of the 1900s
(Boerhaave, n = 107) 0.61; ring-handled forceps of the 1900s 0.47 (SMG, n = 257) and 0.40 (Boerhaave, n = 133). The Roman
vs modern tweezer comparison crosses museums and photography; only the ring-forceps difference is within-museum.

**E9 Specialisation.** Distinct object names (normalised: lower case, material and maker words removed) per
50-year period, **rarefied** to equal sample sizes (100 records, 500 draws), overall and per family. H9: the number of
distinct instrument types per 100 records rises from 1750–1799 to 1900–1949. Kill: if the same rise appears with the
names shuffled across periods, it is a sampling artefact.

**E10 Place.** (a) Countries of manufacture (place folded to country by a fixed table) by period: share made in
Britain, France, Germany, other Europe, outside Europe. (b) Do instruments made outside Europe (China, India, Africa)
differ in form from European instruments of the same family? Image vectors: precision at 10 for the label
"European / non-European" within a family against a shuffled baseline. Kill: not above the shuffled 95 % bound.

**Amendment to E10b (2026-12-12, before running it).** Only 27 instruments made outside Europe are photographed, too few
for the image test. Replaced by a catalogue-field comparison: for records dated 1800–1999, material classes and stated
length of instruments made outside Europe (395 records; China 172, India 76, Algeria 38, Africa 30, Japan 19) against
British/European-made instruments of the same family. Fisher exact tests per material class, Mann-Whitney on length;
Holm correction. No kill; reported as description.

### E7–E10 results (2026-12-12; `e7_fields.json`, `e7_robust.json`, `e8b_shape.csv`, `e8b_summary.json`, `e10b_place_fields.json`)

**E7 Material (revised 2026-12-12 after review; `e7_standardised.json`).** 18,156 tokens, 1.1 % unmapped; nickel
check passed (13 of 2,208 records before 1860, 0.6 %). The raw 1890s → 1900s step (0.30 → 0.10) is **not** a result:
the 1900s decade is 61 % grasping forceps (about 2 % organic in every decade), and 65 of its 94 records carry the exact
range 1890–1910 (one dating batch). Family-standardised (fixed 1850–1939 mix): organic 0.29 (1870s), 0.29 (1880s),
0.25 (1890s), 0.18 (1900s), 0.04 (1910s); plated 0.20, 0.37, 0.60, 0.65, 0.53. **Defensible reading: plating rose
from the 1880s and was in most records by the 1890s; organic handle materials declined gradually and fell below
0.1 only in the 1910s.** H7 (halved between the 1870s and 1890s) is rejected, but any comparison with dates in published
histories is post hoc and the histories cited so far are not scholarly sources; it is not claimed. Consistent with E5
(timing not identified). The ≤ 10-year date subset has no records 1880–1910 and cannot resolve the timing.

**E8a Length.** Coverage 82–97 % in every period (kill not triggered). Median stated length, Roman vs 1850–1899:
forceps and tweezers 87 mm [79, 93] vs 165 [163, 166]; scalpels and knives 93 [70, 118] vs 158 [140, 167]; probes and
spatulas 137 [133, 140] vs 165 [154, 185]. Obstetric forceps shorten from 315 mm (before 1850) to 284 mm (1900s).

**E8b Shape (photographs).** 4,529 of 4,605 images segmented (1.7 % failed; 3 of 48 wrong in the eye check).
Scalpels and knives become more slender: length ÷ width 2.8 (1700–1849) → 7.1 → 10.0 (1900s) at SMG and 2.0 → 7.6 →
10.7 at Boerhaave, replicated in two museums photographed differently (folding lancets with guards give way to one-piece
scalpels). Roman grasping instruments are solid strips (outline area ÷ convex hull 0.78) against open ring-handled
forceps after 1850 (0.47; Mann-Whitney p ≈ 2 × 10⁻¹⁹, rank-biserial 0.70). Roman probes are more slender than modern
(17.6 vs 8.6), because modern probes carry handles.

**E9 Specialisation.** Rarefied to 50 records: 29 distinct types (1750–99), 35, 38, 38 (1900–49). Rise 8.9 against a
shuffled 95 % range of −5.1 to 5.6: H9 supported, but the rise is over by 1850 (diversity saturates in this collection).

**E10a Place.** 45 % of SMG records name a place; 78–95 % of those are British in every period after 1800: this measures
the collection's history (Wellcome/SMG), not where instruments were made, and is not used as a result.

**E10b Place, catalogue fields.** 1800–1999, instruments made outside Europe (n = 184 dated with material; India 49,
Algeria 38, Africa 29) vs Europe. Holm-corrected p < 0.05: copper alloy probes 0.32 vs 0.08, copper alloy forceps 0.24
vs 0.02, silver forceps 0.08 vs 0.002; nickel plating on forceps 0.04 vs 0.22, on probes 0 vs 0.16; ivory or bone on
probes 0.02 vs 0.18. Reading: outside Europe, cast and wrought copper-alloy and silver instruments continued while
European instruments moved to plated steel. Descriptive; collection selection (missionary and colonial collecting) is
not controlled.

## E4 (proposed, needs Pitt Rivers data): the typological series as ground truth

Pitt Rivers arranged objects into typological series to show how form changes. A catalogue export with
object names, cultures, dates, accession numbers and images would let us test whether embedding order
reproduces the museum's own series, and add non-European surgical and body-care instruments to E2's
gap map. Nothing is harvested for this; it is the subject of the conversation with the museum.

## Results

(appended below as each experiment runs)

### E2 result (2026-12-11, metadata record before the SMG photo fill; `results/tables/t058/e2_gapmap.json`)

Script `scripts/analysis/t058_e2_gapmap.py`; figure `results/figures/t058/e2_gapmap_all.{svg,pdf,png}`.

- **Pool.** 16,236 surgical-family objects from 215 holders after exclusions; 10,845 dated tightly enough to place,
  in **106 museums**. Not placed: 3,747 undated, 1,224 with too wide a range, 45 after 1999. Excluded and counted:
  ear scoops (162), seaweed (119, possibly laminaria tents, kept out to be safe), *Speculum* book and print titles (9),
  and 317 records from archives, ministries and a library (not museums).
- **Kill not triggered.** No museum holds ≥ 90 % of populated cells in every family (largest: SMG, 77 % of cells overall).
- **Complementarity.** 65 of 78 family × period cells are populated; **15 %** rest on one museum (century bins: 4 of 40,
  10 %). Removing Boerhaave loses 5 cells (16th–18th-century obstetric hooks, lithotomy, scalpels, specula); removing SMG
  loses 3; the Portable Antiquities Scheme and the Berlin Ancient Near East museum each hold one cell alone.
- **The photographed record is much thinner.** With photographs only: 2,919 objects, 29 museums, and **66 %** of
  populated cells rest on one museum. The images, not the metadata, are the bottleneck.
- **Gaps that survive pooling** (century bins as well): specula/dilators and lithotomy have **no dated object between
  500 and 1499 CE** in any museum; probes/spatulas none in the 16th century. The 1500–1549 trough in the 50-year view
  is an artefact of SMG's "1501–1600" century convention (midpoint 1550.5) and disappears with century bins.
- **Agreement with documented history.** Before 1680 the only "obstetric" objects in any museum are hooks and crotchets
  (Boerhaave 1550, 1668; an SMG copy of a c. 1580–1620 crotchet); forceps proper first appear 1680–1750 (SMG
  Chamberlen forceps), matching the known secrecy of the Chamberlen instrument until the early 18th century.
- **Data defects found and handled in the loader (not in the shared adapter):** the SMG adapter reads unmarked
  descending ranges ("1870-1830") as BCE (70 records; 11 in the families here are read back as CE); the same Berlin
  museums appear under German and English names via two aggregators (folded).

### Photo fill (2026-12-11)

`scripts/ingest/smg_fill_images.py` selected 3,880 SMG thumbnails (903 eponym records first, then families, then a
tweezer sample). The SMG image host answered **HTTP 403 after 1,816 requests** (about 30 min at 1 request/s); the
fetcher stopped at the first refusal as designed, and **no retry or workaround was attempted**. 1,935 photographs
were added (1,814 fetched, 121 already cached); offline intake replay and `embed_all` gave a store of 48,322
objects (48,208 photographed). A full SMG image download needs the museum's agreement, not a larger budget.

### E2 correction (2026-12-11)

"Photographs are the bottleneck" partly measured our own download cap. Century bins, share of populated cells on
one museum: all records 10 % (4/40); records for which the museum **offers** an image 22 % (8/37, 31 museums);
records whose image we **hold** 57 % before the fill, 34 % after. The museum-side gap is that 75 of 106 museums offer
no image for these objects (mostly aggregator records without media).

### E1 result (after the fill; `results/tables/t058/e1_add_museum.json`, before: `e1_add_museum_before_fill.json`)

Held-out P@10 on family, other museums only, frozen SigLIP 2, museum-centred (95 % bootstrap CI; shuffled 95 %
upper bound): SMG 0.611 [0.597, 0.625] (0.233), n = 2,467; Boerhaave 0.644 [0.631, 0.658] (0.283); Region Skåne
0.753 (0.321); Museum of World Culture 0.615 (0.452); Museum of Ethnography 0.533 (0.423); National Museum of
Antiquities 0.472 [0.392, 0.557] (0.418). **Kill not triggered for any museum.** Before the fill SMG was 0.550 with
842 photographs. The rise is partly selection (the fill favoured eponyms and the six families), so it is not a
clean "more photos, better placement" effect. Cross-museum mutual-nearest pairs involving SMG: 116 → 293
(165 with Boerhaave, 69 with Region Skåne). Source cost: `sciencemuseum.py` plus a 70-line YAML; 0 duplicates.

### E3 result (`results/tables/t058/e3_forceps.json`)

- **Gate passed:** 303 cross-museum same-design pairs (Levret 14 Boerhaave × 7 SMG, Simpson 5 × 29, Smellie 10 × 6).
- **Cross-museum design recognition (SigLIP 2, museum-centred):** top-1 0.718 [0.62, 0.82], top-5 0.972, MRR
  0.828, n = 71 queries; shuffled-label top-1 mean 0.249, 95 % upper 0.451. **Kill not triggered.** Per design:
  Levret 0.81 (21), Simpson 0.71 (34), Smellie 0.62 (16).
- DINOv2-L: 38 queries, only 2 from Boerhaave (release objects lack DINOv2), shuffled upper 0.868, so it is
  **inconclusive**, not support.
- **Lock style inside Boerhaave:** leave-one-out 5-NN 0.711 against majority 0.518 and shuffled 95 % 0.494 (n = 83).
- **Same-era check** (`e3_same_era_check.json`): Simpson (1840s on) differs from Levret and Smellie (mid-1700s) in
  period, so the test was rerun on Levret and Smellie only (37 objects: Boerhaave 14 + 10, SMG 7 + 6). Cross-museum
  top-1 **37/37** (exact binomial 95 % lower bound ≈ 0.92) against a shuffled 95 % upper bound of 0.81. Design, not only
  era, is recognised. These two designs differ conspicuously (pelvic curve and length; Smellie's short leather-covered
  blades), so this shows that distinctive design traits are recognisable, not subtle variants.
- Caveat: maker and photo campaign are not controlled within Boerhaave.

### E5 result (2026-12-11; `results/tables/t058/e5_asepsis.json`): not established

- **Unit.** 939 SMG records (918 with a material field) and 117 Boerhaave catalogue records meet the ≤ 25-year rule.
- **SMG text (discovery).** Non-metal share falls from 0.47 (fitted, 1850) to 0.02 (1950); by decade about 0.35–0.50
  to the 1890s, 0.19 (1900s), 0.26–0.28 (1910s–20s), 0.04–0.06 (1930s–50s). Hinge breakpoint **1919, 95 % CI
  1870–1923**: the timing is poorly identified, and the decade shares suggest two steps (≈ 1900 and ≈ 1930) rather than one.
  Organic-only gives the same breakpoint. UK-made only (n = 359): 1919 [1860, 1929]. France 12, Germany 15, USA 9
  records: not scored.
- **Kill 1 (recording drift): not triggered**: material coverage 98.8 % in the 20 years before the breakpoint, 93.5 % after.
- **Kill 3 (photographs): not triggered** (corrected the same day: the first reading used the hinge model's fitted
  endpoint at 1950, which rests on a post-hinge slope fitted to a sparse tail). Observed decade shares of the
  SMG-trained photo prediction: SMG (LOO, n = 258, balanced accuracy 0.728) about 0.33–0.53 in the 1850s–1870s, 0.14–0.15
  in the 1880s–1890s, 0.04 (1900s), 0.10–0.13 (1910s–1930s); the 1950s value 0.67 rests on 3 objects. Boerhaave (n = 115)
  about 0.1–0.17 before 1900 and 0.03–0.04 in the 1910s and 1930s. The direction is visible in photographs from two museums.
  Caveat: the photographed SMG subset is selected by the fill (eponyms first, any date), so its decade mix is not random.
- **Kill 2 (confirmation): not testable.** Boerhaave text: 13 records with a usable handle description, not scored.
  Boerhaave photo-predicted (n = 115, 8 positives): breakpoint CI 1840–1922, uninformative; agreement with the
  Boerhaave text on 13 objects 0.595.
- **Reading.** The SMG catalogue records a real decline in non-metal handles from the late 19th to the mid-20th century,
  and the photographs of two museums show the same direction. The **timing is not identified** (CI 1870–1923), and no
  second museum's text can confirm it. E5 is not a headline. No threshold was changed after the result. A future test would need a museum with
  dated material fields at scale, or handle material read from high-resolution photographs labelled by hand.

## E11–E13: what the Pitt Rivers Museum (PRM) adds (T-063, protocol fixed 2026-12-17; script `scripts/analysis/t063_pitt_rivers.py`)

Data: curator CSV export (1,000 rows, medicine/surgery query) screened to 180 instruments (`pitt_rivers` intake), object pages and 171 of 180
photographs (IIIF, 9 return 404). PRM dates are "Date made: Before YYYY" upper bounds, so the intake holds **no numeric dates** for PRM and
nothing below is a dated series. Order of events, for the record: the E11 family counts were seen before E12 and E13 were written down;
the organic and plated shares and the collector shares were computed after the rules below were fixed. No threshold was changed afterwards.

- **E11 same practice, two museums.** North African instruments (Algeria, Tunisia, Morocco, Berber; one fixed keyword rule) in PRM and SMG, counted
  by function family from each museum's own words. Reading rule: the practice is "present in both" if a family has ≥ 5 records in each.
- **E12 same decade, different technology.** Share of PRM instruments with an organic part (wood, bamboo, horn, bone, ivory: the E7 definition)
  and with plating (plated, nickel, chrome) in the museum's materials field, against E7 European values for the 1900s and 1910s
  (family-standardised, and the hafted-tools-only organic series as the fairer comparator). Expectation written down: PRM organic share above
  the European 1910s value, plated share near zero. Not a test of timing: "before 1914" does not date the making.
- **E13 collecting structure.** Share of PRM instruments by field collector (inverse Simpson index) and by acquisition year. Descriptive.

### E11–E13 results (2026-12-17; `results/tables/t063_pitt_rivers.json`, `results/figures/t063/pitt_rivers_fit.{svg,pdf,png}`)

- **E11.** PRM 123 and SMG 128 included North African records (SMG copies of the same instruments are already excluded as "not a single
  instrument"). Trepanning 50 vs 18, cautery 28 vs 30, cupping/bleeding/lancets 5 vs 18, forceps and tweezers 8 vs 35, probes and spatulas 13 vs 2,
  knives, razors and saws 5 vs 9. **Five of seven families reach ≥ 5 records in both museums** (all but needles and, in SMG, probes), so the
  same practice is documented in two independent museums at function level. Shape-level matching is not possible yet: PRM photographs held
  121 of 123, SMG 4 of 128 (the SMG image host refused after 1,816 requests; see Photo fill). SMG dates 127 of 128 records, median midpoint 1890.5
  (10th–90th percentile 1813–1900), wide ranges; PRM has none.
- **E12.** PRM (n = 180, every record has a structured materials field): organic part **55.6 %** [48.3, 62.6], plated **0 of 180** [0, 2.1 %].
  Europe (E7, standardised): organic 17.6 % (1900s), 4.3 % (1910s); hafted-tools-only 24.2 % and 10.5 %; plated 64.5 % and 52.8 %. The expectation held:
  the PRM instruments are mostly wood- or horn-handled and none is plated, while about half or more of dated European instruments in the 1900s–1910s
  are plated. Limits: 68 % of the PRM records come from one collector's two lots; the PRM sample is hafted tools of one region; "before 1914" is an
  upper bound, so these instruments may be older; the E7 comparator is standardised to a European family mix. **Observation, not inference about
  technology change**: two documented technologies coexisted around 1914, one industrial and plated, one hand-forged and hafted.
- **E13.** 180 instruments, 23 collectors; **one collector holds 122 (67.8 %)**, the top five 83 %; inverse Simpson index 2.13 (an effective two
  collectors). Two acquisition years (1914: 45 records, 1938: 50) cover more than half the set.
- **Frame check.** The six E2 families cover only part of PRM: 139 of the 180 included PRM records classify as `other` under the shared keyword
  rule (trepanning 50, cautery 28 and cupping have no family). The European-derived family frame under-describes non-European instruments.
- **Fit to the argument.** (1) Collecting skew: a quantified single-collector case. (2) Closeness across museums: a second museum for the same
  practice, which is the route to more cross-museum pairs for Bet 2 gate 3, but only once SMG images are available. (3) Technology: a contemporaneous
  non-plated comparator for E7; it does not extend the tempo analysis because PRM is undated. Not done: E4 (typological series: does embedding order
  reproduce the museum's own series) needs a series label per object that the export does not carry; the embeddings now exist (E14). Image check by eye (16 of 171): subjects match descriptions; 1899.74.7 and 1899.74.11 are the same mounted-set photograph
  (7–8 instruments), 1896.11.2.16.1 shows skull bones, not a cupping tool, and 1914.76.138 is a lead dressing weight.

### E14: do Pitt Rivers instruments find their functional counterparts in the shared shape space? (2026-12-17; `scripts/analysis/t063_pr_embed.py`, `t063_pr_neighbours.py`; `results/tables/t063/`)

Protocol (fixed in the script headers before the neighbour step): clean the Pitt Rivers silhouettes of scale bars with a fixed rule, embed with the
frozen DINOv2-L encoder, take each instrument's 5 nearest neighbours among the release objects of other museums (2,673 silhouettes), and score
precision@5 of the coarse category against 2,000 label permutations. Categories scored: those with ≥ 20 reference objects; Pitt Rivers words mapped
to categories by a fixed keyword rule ("blade" alone is not used: Pitt Rivers describes trepanning and cautery tools as "metal blade in a handle").
- **Segmentation.** 171 photographs segmented with the shared code; the shared mask includes the museum's scale bars and cards, so a cleaning rule
  removed them (checker bars and cards 25, zig-zag scales 85 of 171 images; 3 mounted-set photographs flagged and excluded). By eye, about 3 of 20 images still
  carry a small residual (a colour card, a frame corner); paper tags attached to objects stay in the mask.
- **Result (47 scored instruments).** Overall precision@5 0.387 against a permutation 95th percentile of 0.281. Probes, needles and spatulas (n = 21):
  0.476 against 0.286 (baseline share 0.176): they find European probes. Knives and razors (n = 15): 0.12, no better than chance (0.118). Grasping forceps
  (n = 11): 0.58, not above chance (baseline share 0.51). The 5 nearest neighbours come from Boerhaave (101 of 235), the Met (57) and Skåne (50).
- **Reading.** Observation: only the probe-like Pitt Rivers instruments land among European counterparts above chance. Trepanning and cautery tools,
  most of the set, have no reference category and cannot be scored; that is the frame problem again. n is small and categories are coarse; this is not
  evidence of shared design, and it was not run with a second encoder.

### E12–E13 by dating tier, and placing the undated (T-064, 2026-12-17; `scripts/analysis/t064_dated_e12_e13.py`, `t064_date_from_shape.py`, `t064_verify_quotes.py`; `results/tables/t064_*.json`)

Dating comes from published sources (DeepSeek task T-064, supervised): each accession series has an interval that bounds when the objects were **collected or in use,
never when they were made** (stored as `raw.dating`; `dates.start/end` stay empty). Tiers: A documented two-sided (66 records, 5 series); B = A + inferred
(82, 9 series); C = B + unverified, taken from the title span of Kirkup (1998), whose text is not online (135, 11 series); U upper bound only (45, 17 series), never
pooled into a decade bin. Check: I re-fetched every external source (66 of 74 quotes found verbatim live; the other 8 are fields of the museum's own API, which the
local CSVs do not carry, and none supports a documented interval).

- **E12 by tier (organic / plated, Wilson 95 %).** A: 56.1 % [44.1, 67.4], plated 0 of 66 [0, 5.5 %]. B: 53.7 % [42.9, 64.0], 0 of 82. C: 53.3 % [44.9, 61.5],
  0 of 135 [0, 2.8 %]. U: 62.2 % [47.6, 74.9], 0 of 45. The earlier all-records figure (55.6 %, 0 of 180) does not depend on which records are dated.
  Decade-matched: 58 documented records have an interval midpoint in the 1910s (organic 60.3 % [47.5, 71.9], plated 0 of 58 [0, 6.2 %]) against Europe in the
  1910s (E7: organic 4.3 %, hafted-only 10.5 %, plated 52.8 %). **The expectation holds on dated records.** Reading rule: PRM dates are collection years, E7 dates are
  making; an object collected in 1913 may be older, so this compares "in use by 1913" with "made in the 1910s". It shows two technologies in use at the same time, not
  that one lagged the other.
- **E13 by tier.** The datable part is almost one collector. A: 4 collectors, Hilton-Simpson 62 of 66 (93.9 %), inverse Simpson 1.13. B: 84.1 %, 1.39. C: 90.4 %, 1.22.
  U: 17 collectors, the largest 14 of 45 (31.1 %), inverse Simpson 7.47. So the collection is dated where one person documented his own journeys, and the other
  collectors' objects only have a museum acquisition year (U acquisition decades: 1890s 18, 1900s 6, 1910s 7, 1920s 5, 1930s 1, 1950s 4, 1960s 1, 1990s 3).
  **Collecting skew is therefore also a dating skew**: documented fieldwork is what makes an object datable.
- **Placing the undated records.** (1) Documentary: for four upper-bound-only series (11 records) a lower bound comes from the year the collector took up a post in the region
  (Temple 1871, Crooke 1871, Hutton 1909, Pawsey 1919; `dating_career_window.csv`, quotes re-fetched; stored as `raw.career_window`). These are windows of 7 to 22 years,
  not dates. Hollis (1897) and Mills (1910) were not used: their quotes did not verify against the source page. For the other 30 upper-bound records the only bound is
  the acquisition year. (2) From shape, using other instruments: **not supported.** On the 1,604 dated reference objects (98 % Boerhaave; only 39 from other museums,
  so leave-one-museum-out is nearly leave-all-out) the median date of the 10 nearest neighbours from other institutions has a mean absolute error of 2,207 years
  [2,162, 2,254], worse than the category median (1,702) and the overall median (427 [413, 443]); the errors are huge because the set mixes ancient and modern objects.
  The gain over the category median is −506 years [−584, −424]. Combined with E14 (knives and forceps do not find their counterparts) no date is borrowed from neighbours.
  No shape-based estimate was written to the data. Material gives no bound either: plating would give a post-1869 lower bound, but none of the 180 is plated.
- **Not done.** Dating the other 45 by their typological series (E4) needs the museum's series labels.

## Changes

- 2026-12-17: T-064 dating added to the Pitt Rivers intake as `raw.dating` / `raw.career_window` (collection or use bounds; dates.start/end stay empty); E12 and E13 re-run by tier; shape-based dating tested and rejected.
- 2026-12-17: `scripts/run_limited.sh --gpu` now reads free GPU memory through PyTorch when `nvidia-smi` fails (kernel module 595.99 older than the
  user-space library 595.112 until the next reboot); the CUDA runtime itself works. Nine Pitt Rivers records point at image ids that return 404 on the
  museum's IIIF server (1896.11.2.2, 1899.74.8–10, 12–14, 1941.4.63.3–4): to raise with the curator.
- 2026-12-17: added E11–E13 (Pitt Rivers). PRM intake sets dates empty for "Before YYYY" (shared parser would make a point date).
- 2026-12-12: E9 rarefaction depth changed from 100 (protocol) to 50 after seeing that 1750–99 has 57 records.
- 2026-12-12: Fig. 1e now separates our own errors (date-sign bug, retractor rule) from records flagged for curator
  review; nickel-before-1860 dropped (German nickel baths from 1843); chrome threshold sourced (commercial chromium
  plating 1924, Fink and Eldridge; Dubpernell, Plating 1984). Import scripts read web APIs (JSON/XML), CSV and Adlib XML
  (not LIDO); Fig. 1a corrected.
- 2026-12-12 (review): E7 restated on family-standardised series; "later than histories" withdrawn; Fig. 1e must
  separate our own indexing errors (date-sign bug, retractor rule) from records for curator review, and the plating
  dates need cited sources (German nickel baths existed from 1843); E8b must apply the kit filter.

- 2026-12-12: E6 QC after the first run, from the photo pairs: (1) "modern" capped at 1999, because 20 Museum of Gothenburg
  objects carry a 2001–2100 placeholder date; (2) the ancient "Specula and dilators" row is withdrawn as not interpretable:
  36 of its 40 objects are Roman retractors (the shared keyword rule maps "retractor" to speculum/dilator). No other
  threshold changed.

- 2026-12-11: file created; protocol fixed before any result.
- 2026-12-11 (before E3 was scored): the designer surname list for non-Boerhaave objects is the Bet 2 obstetric
  eponyms plus every designer surname in the Boerhaave curator field (places such as Heidelberg, Parijs, Groningen
  removed). Reason: the Bet 2 list lacks Tarnier, Kielland, Dubois, Pajot and others that the curator names.
- 2026-12-11: E2 adds a century-bin sensitivity run after the 1500–1549 trough was traced to a date convention.
- 2026-12-11: E3 primary encoder is SigLIP 2 only for release objects: DINOv2-L vectors are missing for the 2,830
  surgical-release objects (known since T-043), so DINOv2 is reported where present.
- 2026-12-12, map check (`scripts/analysis/t058_map_check.py`, `results/tables/t058/map_check.json`): on the Fig. 1 t-SNE
  map, 0.88 of an object's 15 nearest neighbours share its museum (0.36 expected from museum sizes); 0.79 share its
  family (0.26 expected). Per-museum centring removes museum means only; projecting out museum discriminant directions
  changes nothing because the means are already zero. The map therefore mixes object type with photography, and the
  cross-museum precision at 10 (E1) remains the test. The three large probe-family clusters are: Science Museum Roman
  combined probes with a scoop or spatula end; Science Museum Roman plain, olive-ended and bifurcated probes (same image
  size and background as the first group, so the split is by shape); Boerhaave probes and curettes (one museum). Smaller
  Science Museum groups of curettes and dental elevators also fall in this family under the keyword rules.
- 2026-12-12, copies: 5 of 849 ancient records (and 40 overall) are described as copies, replicas or reproductions
  (e.g. A646074, Pompeii speculum, "possibly 20th century copy"). They are excluded from the Fig. 2 timeline. Their
  effect on E6/E8 (5 records) is negligible and those results are not rerun. Pompeii copies with source text "199-79" are
  read as 199–79 BC (source date for 199 BC–AD 79).
