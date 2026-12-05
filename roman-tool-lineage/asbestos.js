// T-046: "Asbestos flagging" under Analyse → AI methods.  Every number on this page is a measurement from
// results/tables/asbestos_ai.json, exported as one file by scripts/web/unified/build.py
// (data/unified/<version>/asbestos.json, from scripts/analysis/asbestos_models.py).  This module draws that file;
// it does not score, train or fetch anything else.
//
// Lead's direction (2026-11-19): be direct.  The page leads with the call and how often it is right, in the
// order function / function + material / material, then shows the museum's own verdict beside the model's call for
// each of the 88 tested objects.  The frozen DINOv2/SigLIP probes are in the published table but are not charted.
import {mount} from './depot3d.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fmt = n => Number(n).toLocaleString('en');
const pct = (v, d = 1) => v == null ? '–' : (100 * Number(v)).toFixed(d) + ' %';
const f2 = v => Number(v).toFixed(2);
const words = s => String(s || '').replace(/_/g, ' ');

async function load() {
  const cur = await (await fetch('data/unified/current.json', {cache: 'no-store'})).json();
  const r = await fetch('data/unified/' + cur.version + '/asbestos.json');
  if (!r.ok) throw Error('The asbestos view is not in this build (' + r.status + ').');
  return {...await r.json(), version: cur.version};
}

export async function render(context) {
  const host = context.root().querySelector('#ai-content');
  host.innerHTML = '<p role="status">Loading the asbestos table…</p>';
  try {
    const d = await load();
    host.innerHTML = view(d);
    mount(host.querySelector('#asb-map'), depotSpec(d.depot));
  } catch (e) {
    host.innerHTML = `<div class="empty" role="alert"><h2>The asbestos view could not load</h2><p>${esc(e.message)}</p></div>`;
  }
}

function view(d) {
  const c = d.counts, dec = d.decision, dp = d.depot, cl = d.classifier, ca = d.candidates;
  const best = dec.models.find(x => x.key === 'combination');
  const reference = {label: 'Always say "no"', sub: 'nothing contains asbestos; the number to beat',
    n: c.labelled, n_positive: c.positive, correct: dec.always_negative.correct,
    wrong: c.labelled - dec.always_negative.correct, accuracy: dec.always_negative.accuracy,
    accuracy_ci: null, sensitivity: 0, specificity: 1, best: null, auroc: 0.5};
  const main = cl.models.find(x => x.name === cl.primary);
  const steps = [
    ['data', 'Museum records', `${fmt(dp.records)} objects: name, description, period`],
    ['data', 'Reference database', `${fmt(dp.reference.entries)} asbestos products; which parts they are`],
    ['trained', 'Classifier tried', `on ${fmt(main.n)} lab-sampled objects it is no better than guessing, so it does not pick`],
    ['output', 'Objects to check', 'each one has a written reason, shown on its card'],
  ];
  return `<div class="ai-asb">
  <div class="ai-toolbar"><div><h2>Asbestos flagging</h2><p>Which Museum Boerhaave objects might the asbestos inventory have missed?</p></div></div>
  <ol class="ai-flow" aria-label="How objects are picked">${steps.map(([k, h, s]) =>
    `<li data-kind="${k}"><small>${{data: 'Input', trained: 'AI trained here', output: 'Output'}[k]}</small><span><b>${esc(h)}</b><br>${esc(s)}</span></li>`).join('')}</ol>
  <p class="ai-caution">A list of what to inspect first: not a test result, not prevalence, not a safety clearance; unknown is not negative.</p>

  ${candidateSection(ca)}
  ${depotSection(dp, c)}
  ${qualitySection(cl, dp.reference.validation)}

  <details class="ai-exp-details asb-earlier"><summary>Earlier model: lab-tested objects only (it needs the materials noted at inspection)</summary>
   <p class="ai-asb-note">With the object's function and the materials written down at inspection, it gets ${fmt(best.correct)} of ${fmt(c.labelled)} tested objects right; always saying no gets ${fmt(dec.always_negative.correct)}. Those materials exist almost only for inspected objects, so it cannot search the rest of the collection. <a href="figures/asbestos_by_function.pdf">Figure (PDF)</a> · <a href="data/unified/${esc(d.version)}/asbestos.json">all numbers and lists (JSON)</a></p>
   ${accuracyTable([...dec.models, reference], c)}
   ${testedTable(dec.tested)}
   ${barLegend()}
   ${functionBars(d.functions, c.objects)}
  </details>
  </div>`;
}

const outside = 'target="_blank" rel="noopener noreferrer"';
const picture = (src, alt) => src ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : '<span class="asb-nophoto">no photo</span>';
const period = p => !p ? 'period not recorded' : p[0] === p[1] ? String(p[0]) : `${p[0]}–${p[1]}`;

function card(t) {
  const r = t.reference;
  return `<li class="asb-card"><div class="asb-pair">
    <figure>${picture(t.photo, t.name)}<figcaption>Museum object</figcaption></figure>
    <figure>${r ? `<a href="${esc(r.url)}" ${outside}>${picture(r.photo, r.entry)}</a><figcaption>Database: <a href="${esc(r.url)}" ${outside}>${esc(r.entry)}</a></figcaption>` : '<span class="asb-nophoto">no listed part</span><figcaption>Database: no match</figcaption>'}</figure>
   </div><b>${esc(t.name)}</b><small>${esc(t.objectnr)} · ${period(t.period)}</small><small class="asb-why">${esc(t.reason)}</small><small>Location <code>${esc(t.where)}</code></small></li>`;
}

function group(title, note, cards, shown) {
  const rest = cards.slice(shown);
  return `<h4 class="asb-group">${title}</h4><p class="ai-asb-note">${note}</p>
   <ol class="asb-cards">${cards.slice(0, shown).map(card).join('')}</ol>
   ${rest.length ? `<details class="ai-exp-details"><summary>Show ${fmt(rest.length)} more</summary><ol class="asb-cards">${rest.map(card).join('')}</ol></details>` : ''}`;
}

function candidateSection(ca) {
  return `<section aria-labelledby="asb-cand-h">
   <h3 class="ai-asb-h" id="asb-cand-h">Objects to check</h3>
   <p class="ai-asb-note">Photographs on the right come from <a href="https://www.asbestos-database.com/" ${outside}>asbestos-database.com</a> and show a product with the same kind of part, not this object.</p>
   ${group(`1. Asbestos is written in the record, but the object is not on the inventory (${fmt(ca.mentions.length)})`, 'The strongest reason. Documentation to verify, not a test result.', ca.mentions, 8)}
   ${group(`2. On the inventory, marked hazardous by the museum, never sampled (${fmt(ca.marked_numbers)} inventory numbers)`, `The marker is the museum's own. Sub-numbers of one object share a card${ca.marked_without_record ? `; ${fmt(ca.marked_without_record)} is not in the export` : ''}.`, ca.marked, 4)}
   ${group(`3. The record names a part that the database lists (${fmt(ca.part_eligible)})`, `The weakest reason. Only objects that may date from before the ${ca.ban_year} Dutch ban, at most ${ca.per_name} with the same name; the first ${fmt(ca.parts.length)} are shown.`, ca.parts, 8)}
  </section>`;
}

function qualitySection(cl, v) {
  const label = {words: 'Name and description', period: 'Period only', parts: 'Database part types only', 'words + period': 'Name, description, period', 'words + period + parts': 'All three'};
  const k = cl.checks.unlisted_naming_asbestos;
  return `<section aria-labelledby="asb-q-h">
   <h3 class="ai-asb-h" id="asb-q-h">Why a classifier does not pick the objects (yet)</h3>
   <p class="ai-asb-note">Scored on lab-sampled objects the model had not seen. <b>0.50 is guessing</b>, 1.00 is perfect.</p>
   <div class="table-wrap"><table class="ai-asb-table asb-quality"><thead><tr><th scope="col">What the model reads</th><th scope="col">Score (AUROC, 95 %)</th><th scope="col">Right</th></tr></thead>
   <tbody>${cl.models.filter(m => label[m.name]).map(m => `<tr><th scope="row">${esc(label[m.name])}</th><td>${f2(m.auroc)} <small>${f2(m.auroc_ci[0])}–${f2(m.auroc_ci[1])}</small></td><td>${fmt(m.correct)} of ${fmt(m.n)}</td></tr>`).join('')}</tbody></table></div>
   <p class="ai-asb-note">It also misses what is already written: with the word hidden, ${fmt(k.in_top_20pct)} of the ${fmt(k.n)} unlisted records naming asbestos rank in its top fifth (chance: ${fmt(Math.round(k.n / 5))}). The database part words do not separate the samples either (${v.rules_flag_positive} of ${v.positives} positives, ${v.rules_flag_negative} of ${v.negatives} negatives). The public records give no usable material. What would help: material per object, and more lab results.</p>
  </section>`;
}

const levelName = l => l == null ? 'level not coded' : 'level ' + l;
const share = s => s ? `${pct(s.mean, 0)} (95 % interval ${pct(s.lo, 0)}–${pct(s.hi, 0)})` : 'nothing sampled';

function depotSpec(dp) {
  const areas = [...new Set(dp.cells.map(x => x.area))];
  const plates = dp.cells.map(x => {
    const n = x.asbestos_positive + x.sampled_negative;
    return {area: x.area, level: x.level, title: `Area ${x.area}, ${levelName(x.level)}`,
      values: {objects: x.objects, asbestos_positive: x.asbestos_positive, share: x.positive_share?.mean ?? null, not_sampled: x.not_sampled, mention_unlisted: x.mention_unlisted, similar: x.similar},
      heat: x.heat, similar: x.similar,
      sure: x.positive_share ? 1 - (x.positive_share.hi - x.positive_share.lo) : 0,
      tip: {objects: `${fmt(x.objects)} catalogue objects; ${fmt(x.inventory)} on the asbestos inventory.`,
        asbestos_positive: `${x.asbestos_positive} tested positive, ${x.sampled_negative} tested negative.`,
        share: `${x.asbestos_positive} of ${n} sampled contained asbestos. Posterior share ${share(x.positive_share)}.`,
        not_sampled: `${x.not_sampled} inventory objects never sampled (unknown).`,
        mention_unlisted: `${x.mention_unlisted} records mention asbestos but are not on the inventory.`,
        similar: `${fmt(x.similar)} unlisted objects name a part type that the reference database lists. Not a hazard finding.`}};
  });
  return {areas, plates, layers: [
    {key: 'asbestos_positive', label: 'Tested positive', color: '#D55E00'},
    {key: 'share', label: 'Probability among sampled', color: '#D55E00', max: 1, fade: p => Math.max(0.15, p.sure), format: v => pct(v, 0), note: 'Beta posterior (Jeffreys); a wide interval fades the plate. Not prevalence.'},
    {key: 'not_sampled', label: 'Never sampled', color: '#94603c', note: 'Unknown, not negative.'},
    {key: 'mention_unlisted', label: 'Unlisted mentions', color: '#E69F00', note: 'Records naming asbestos that the inventory does not hold.'},
    {key: 'similar', label: 'Part in reference list', color: '#CC79A7', note: 'Unlisted objects naming a part type the reference database lists; a lead to check, not a finding.'},
    {key: 'objects', label: 'All objects', color: '#52648b', log: true},
  ]};
}

function depotSection(dp) {
  const inv = dp.inventory, off = dp.off_grid;
  return `<section class="ai-asb-depot" aria-labelledby="asb-map-h">
   <h3 class="ai-asb-h" id="asb-map-h">Where it is: a 3D map of storage</h3>
   <p class="ai-asb-note"><b>Schematic, not a floor plan.</b> Areas and levels are read from the storage codes. Codes shown here are replacements (e.g. <code>ZC-0-F-07</code>): same shelf, same code.</p>
   <div id="asb-map"></div>
   <p class="asb-marker"><b>Not on the map:</b> ${fmt(off.inventory || 0)} of the ${fmt(inv.objects)} inventory objects, among them ${fmt(off.asbestos_positive || 0)} that tested positive: their location has no area-and-level code, or they are not in the export (${fmt(inv.objects - inv.with_location)}).</p>
   <details class="ai-exp-details"><summary>The same numbers as a table</summary><div class="table-wrap"><table class="ai-asb-table asb-cells"><thead><tr><th scope="col">Area, level</th><th scope="col">All objects</th><th scope="col">Inventory</th><th scope="col">Positive</th><th scope="col">Negative</th><th scope="col">Never sampled</th><th scope="col">Unlisted mentions</th><th scope="col">Posterior share of sampled</th></tr></thead>
   <tbody>${[...dp.cells, {...off, area: null}].map(x => `<tr><th scope="row">${x.area ? `${x.area}, ${levelName(x.level)}` : 'not on the map'}</th><td>${fmt(x.objects || 0)}</td><td>${x.inventory || 0}</td><td>${x.asbestos_positive || 0}</td><td>${x.sampled_negative || 0}</td><td>${x.not_sampled || 0}</td><td>${x.mention_unlisted || 0}</td><td>${x.area ? share(x.positive_share) : '–'}</td></tr>`).join('')}</tbody></table></div></details>
  </section>`;
}

function accuracyTable(rows, c) {
  return `<div class="table-wrap"><table class="ai-asb-table ai-asb-acc"><caption>At a 0.5 cut-off on the ${fmt(c.labelled)} tested objects. The interval is the 95 % group bootstrap over object numbers; "flags containing" counts the ${fmt(c.positive)} that contain asbestos, "clears clean" the ${fmt(c.negative)} that do not.</caption>
  <thead><tr><th scope="col">Model</th><th scope="col">Right</th><th scope="col">Accuracy (95 % CI)</th><th scope="col">Flags containing</th><th scope="col">Clears clean</th><th scope="col">At its best cut-off</th><th scope="col">AUROC</th></tr></thead>
  <tbody>${rows.map(r => `<tr${r.label === 'Function + material' ? ' class="picked"' : ''}>
    <th scope="row">${esc(r.label)}<small>${esc(r.sub)}</small></th>
    <td>${fmt(r.correct)} of ${fmt(r.n)}</td>
    <td><b>${pct(r.accuracy)}</b>${r.accuracy_ci ? ` <small>${pct(r.accuracy_ci[0])}–${pct(r.accuracy_ci[1])}</small>` : ''}</td>
    <td>${fmt(Math.round(r.sensitivity * r.n_positive))} of ${fmt(r.n_positive)}</td>
    <td>${fmt(Math.round(r.specificity * (r.n - r.n_positive)))} of ${fmt(r.n - r.n_positive)}</td>
    <td>${r.best ? `${pct(r.best.accuracy)} <small>at ${f2(r.best.threshold)}</small>` : '–'}</td>
    <td>${f2(r.auroc)}</td></tr>`).join('')}
  </tbody></table></div>`;
}

function testedTable(tested) {
  const order = t => (t.label === 'asbestos_positive' ? 0 : 1);
  const rows = [...tested].sort((a, b) => order(a) - order(b) || b.p - a.p);
  const right = rows.filter(t => t.correct).length;
  return `<div class="table-wrap"><table class="ai-asb-table ai-asb-tested"><caption>${fmt(right)} of ${fmt(rows.length)} calls right. "The museum's sample" is the inspection result; "the model's call" is function + material at 0.5.</caption>
  <thead><tr><th scope="col">Object</th><th scope="col">Function</th><th scope="col">The museum's sample</th><th scope="col">The model's call</th><th scope="col">p</th><th scope="col">Right?</th></tr></thead>
  <tbody>${rows.map(t => `<tr>
    <td><b>${esc(t.objectnr)}</b><small>${esc(t.name)}</small></td>
    <td>${esc(words(t.function))}</td>
    <td><span class="asb-verdict ${t.label === 'asbestos_positive' ? 'pos' : 'neg'}">${t.label === 'asbestos_positive' ? 'contained asbestos' : 'no asbestos found'}</span></td>
    <td><span class="asb-verdict ${t.call === 'contains' ? 'pos' : 'neg'}">${t.call === 'contains' ? 'contains' : 'not'}</span></td>
    <td class="ai-asb-score">${Number(t.p).toFixed(2)}</td>
    <td><span class="asb-verdict ${t.correct ? 'ok' : 'bad'}">${t.correct ? 'right' : 'wrong'}</span></td></tr>`).join('')}
  </tbody></table></div>`;
}

function barLegend() {
  return '<p class="ai-asb-legend" aria-hidden="true"><span><i class="sw pos"></i>asbestos-containing</span><span><i class="sw neg"></i>sampled, not asbestos</span>' +
    '<span><i class="sw unk"></i>never sampled (unknown)</span><span><i class="sw vis"></i>seen as a copy by eye</span></p>';
}
function functionBars(functions, total) {
  const rows = [...functions].sort((a, b) => (a.function === 'no catalogue record') - (b.function === 'no catalogue record') || b.objects - a.objects);
  const max = Math.max(...rows.map(r => r.objects));
  return `<ul class="ai-asb-bars">${rows.map(r => {
    const seg = [['pos', r.positive, 'asbestos-containing'], ['neg', r.sampled_negative, 'sampled, not asbestos'],
      ['unk', r.unknown, 'never sampled (unknown)'], ['vis', r.visual_copy, 'seen as a copy by eye']]
      .filter(([, v]) => v).map(([k, v, t]) => `<i class="${k}" style="width:${v / max * 100}%" title="${v} ${t}"></i>`).join('');
    return `<li><span class="ai-asb-fn">${esc(r.function)}${r.function === 'no catalogue record' ? ' <small>(not a function)</small>' : ''}</span>
      <span class="ai-asb-stack" role="img" aria-label="${esc(r.function)}: ${r.objects} objects, ${r.positive} asbestos-containing, ${r.sampled_negative} sampled not asbestos, ${r.unknown} never sampled, ${r.visual_copy} seen as a copy">${seg}</span>
      <b>${r.objects}</b></li>`;
  }).join('')}</ul>
  <details class="ai-exp-details"><summary>Counts, and the positive share among sampled objects</summary>
  <div class="table-wrap"><table class="ai-asb-table"><caption>${fmt(total)} objects in 16 rows, including "no catalogue record". The share is among objects the museum sampled, with a Wilson 95 % interval.</caption>
  <thead><tr><th scope="col">Function</th><th scope="col">Objects</th><th scope="col">Asbestos-containing</th><th scope="col">Sampled negative</th><th scope="col">Never sampled</th><th scope="col">Seen as copy</th><th scope="col">Share of sampled (95 % CI)</th></tr></thead>
  <tbody>${rows.map(r => `<tr><th scope="row">${esc(r.function)}</th><td>${r.objects}</td><td>${r.positive}</td><td>${r.sampled_negative}</td><td>${r.unknown}</td><td>${r.visual_copy}</td>
    <td>${r.positive_rate_among_sampled == null ? '–' : `${pct(r.positive_rate_among_sampled)} <small>(${pct(r.positive_rate_ci95[0])}–${pct(r.positive_rate_ci95[1])})</small>`}</td></tr>`).join('')}</tbody></table></div></details>`;
}
