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
const f1 = v => Number(v).toFixed(1);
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
    mount(host.querySelector('#asb-map'), depotSpec(d.depot, d.hotspots), {onPick: p => showPlaces(host, d.hotspots, p)});
    host.querySelector('#asb-all').addEventListener('click', () => showPlaces(host, d.hotspots, null));
  } catch (e) {
    host.innerHTML = `<div class="empty" role="alert"><h2>The asbestos view could not load</h2><p>${esc(e.message)}</p></div>`;
  }
}

function view(d) {
  const c = d.counts, dec = d.decision, dp = d.depot, cl = d.classifier, ca = d.candidates, hs = d.hotspots;
  const best = dec.models.find(x => x.key === 'combination');
  const reference = {label: 'Always say "no"', sub: 'nothing contains asbestos; the number to beat',
    n: c.labelled, n_positive: c.positive, correct: dec.always_negative.correct,
    wrong: c.labelled - dec.always_negative.correct, accuracy: dec.always_negative.accuracy,
    accuracy_ci: null, sensitivity: 0, specificity: 1, best: null, auroc: 0.5};
  return `<div class="ai-asb">
  <div class="ai-toolbar"><div><h2>Where is asbestos likely to be in storage?</h2><p>Museum Boerhaave. Darker and numbered means: be careful there first.</p></div></div>
  <p class="ai-caution">A guide for what to inspect first: not a test result, not prevalence, not a safety clearance; unknown is not negative.</p>
  ${mapSection(dp, hs)}
  ${placesSection(dp, hs)}
  ${candidateSection(ca)}
  ${trustSection(d)}

  <details class="ai-exp-details asb-earlier"><summary>For specialists: the older model for objects that were already inspected</summary>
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
   <h3 class="ai-asb-h" id="asb-cand-h">Objects to check, with photos</h3>
   <p class="ai-asb-note">Left: the museum's object. Right, where there is one: a product with the same kind of part from <a href="https://www.asbestos-database.com/" ${outside}>asbestos-database.com</a> (not this object).</p>
   ${group(`A. The record mentions asbestos, but the object is not on the asbestos list (${fmt(ca.mentions.length)})`, 'Check these first. What the record says is shown on each card.', ca.mentions, 4)}
   ${group(`B. On the asbestos list and marked hazardous, but never tested (${fmt(ca.marked_numbers)})`, `Counted by inventory number; parts of one object share a card${ca.marked_without_record ? `, and ${fmt(ca.marked_without_record)} is not in the export` : ''}.`, ca.marked, 4)}
   ${group(`C. Has a kind of part that often contained asbestos (${fmt(ca.part_eligible)})`, `Weakest reason: burners, stoves, heating elements, switch gear and the like that may date from before the ${ca.ban_year} Dutch ban. The first ${fmt(ca.parts.length)} are here.`, ca.parts, 4)}
  </section>`;
}

function trustSection(d) {
  const k = d.hotspots.test, r = d.hotspots.rates, cl = d.classifier, v = d.depot.reference.validation;
  const label = {words: 'Name and description', period: 'Period only', parts: 'Kinds of part only', 'words + period': 'Name, description, period', 'words + period + parts': 'All three'};
  const steps = [
    ['data', 'Known results', `${fmt(d.hotspots.totals.confirmed)} objects tested positive; records and museum marks that say hazardous`],
    ['data', 'Museum records', `${fmt(d.depot.records)} objects: name, description, period, storage code`],
    ['trained', 'AI trained here', 'finds objects that resemble those on the asbestos list'],
    ['output', 'Places ranked', 'expected number of objects with asbestos in each storage place'],
  ];
  return `<section class="asb-trust" aria-labelledby="asb-q-h">
   <h3 class="ai-asb-h" id="asb-q-h">How this was worked out, and how far to trust it</h3>
   <ol class="ai-flow" aria-label="How places are ranked">${steps.map(([kind, h, s]) =>
    `<li data-kind="${kind}"><small>${{data: 'Input', trained: 'AI trained here', output: 'Output'}[kind]}</small><span><b>${esc(h)}</b><br>${esc(s)}</span></li>`).join('')}</ol>
   <ul class="asb-plain">
    <li><b>Counting:</b> a tested-positive object, or an unlisted record that states or suspects asbestos, counts 1. A listed, untested object counts ${f2(r.marked.mean)} if the museum marked it hazardous and ${f2(r.unmarked.mean)} if not: the shares found among tested objects. The AI adds a small estimate for the rest.</li>
    <li><b>What the AI can do:</b> with whole storage places hidden from it, the 5 % of places it ranked highest held ${pct(k.captured_by_model, 0)} of the hidden listed objects (picking the fullest places: ${pct(k.captured_by_size, 0)}).</li>
    <li><b>What it cannot do:</b> tell from a description whether an object really contains asbestos. Only a test can.</li>
   </ul>
   <details class="ai-exp-details"><summary>The test that failed: predicting the lab result from the record</summary>
    <p class="ai-asb-note">Scored on tested objects the model had not seen. <b>0.50 is guessing</b>. The database's part words do no better (${v.rules_flag_positive} of ${v.positives} positives, ${v.rules_flag_negative} of ${v.negatives} negatives). Material per object and more lab results would be needed.</p>
    <div class="table-wrap"><table class="ai-asb-table asb-quality"><thead><tr><th scope="col">What the model reads</th><th scope="col">Score (95 % range)</th><th scope="col">Right</th></tr></thead>
    <tbody>${cl.models.filter(m => label[m.name]).map(m => `<tr><th scope="row">${esc(label[m.name])}</th><td>${f2(m.auroc)} <small>${f2(m.auroc_ci[0])}–${f2(m.auroc_ci[1])}</small></td><td>${fmt(m.correct)} of ${fmt(m.n)}</td></tr>`).join('')}</tbody></table></div>
   </details>
  </section>`;
}

const levelName = l => l == null ? 'level not coded' : 'level ' + l;
const share = s => s ? `${pct(s.mean, 0)} (95 % interval ${pct(s.lo, 0)}–${pct(s.hi, 0)})` : 'nothing sampled';

function depotSpec(dp, hs) {
  const spot = x => hs.cells.find(y => y.area === x.area && y.level === x.level);
  const areas = [...new Set(dp.cells.map(x => x.area))];
  const plates = dp.cells.map(x => {
    const s = spot(x), heat = {...x.heat};
    if (s?.heat) heat.hotspot = s.heat;
    return {area: x.area, level: x.level, title: `Area ${x.area}, ${levelName(x.level)}`,
      values: {hotspot: Math.round(s?.expected ?? 0), asbestos_positive: x.asbestos_positive, mention_unlisted: x.mention_unlisted, not_sampled: x.not_sampled, objects: x.objects},
      heat, pins: hs.top.slice(0, 10).filter(p => p.area === x.area && p.level === x.level).map(p => ({x: p.x, y: p.y, label: p.rank})),
      tip: {hotspot: s ? `about ${fmt(Math.round(s.expected))} objects with asbestos expected (${s.confirmed} tested positive, ${s.written} written in records, ${s.marked + s.unmarked} listed and untested). Its places are listed below.` : 'nothing recorded here. That is not a clearance.',
        asbestos_positive: `${x.asbestos_positive} objects tested positive; ${x.sampled_negative} tested with nothing found.`,
        mention_unlisted: `${x.mention_unlisted} records mention asbestos but are not on the asbestos list.`,
        not_sampled: `${x.not_sampled} objects on the asbestos list were never tested.`,
        objects: `${fmt(x.objects)} objects stored; ${fmt(x.inventory)} of them on the asbestos list.`}};
  });
  return {areas, plates, layers: [
    {key: 'hotspot', label: 'Where to be careful', color: '#a31621', pins: true, format: v => '≈' + fmt(v), note: '“L1: ≈23” = level 1, about 23 objects with asbestos expected. Pins 1–10: the places listed below. An even, faint tint is the AI estimate alone. Pale means less evidence, not safe.'},
    {key: 'asbestos_positive', label: 'Tested: has asbestos', color: '#D55E00'},
    {key: 'mention_unlisted', label: 'Mentioned, not listed', color: '#E69F00'},
    {key: 'not_sampled', label: 'Listed, never tested', color: '#94603c'},
    {key: 'objects', label: 'Everything stored', color: '#52648b', log: true},
  ]};
}

const WHERE = {confirmed: 'tested positive', written: 'record mentions asbestos', marked: 'marked hazardous, untested', unmarked: 'listed, untested'};

function mapSection(dp, hs) {
  const off = hs.cells.find(y => y.area === null);
  return `<section class="ai-asb-depot" aria-label="3D map of storage">
   <div id="asb-map"></div>
   <p class="ai-asb-note">A drawing built from the museum's storage codes, not a floor plan: each plate is one level of one storage area. Codes such as <code>ZC-0-T-00</code> are stand-ins for the real shelf codes.${off ? ` About ${fmt(Math.round(off.expected))} expected objects sit in places that cannot be drawn.` : ''}</p>
  </section>`;
}

function placesSection(dp, hs) {
  return `<section aria-labelledby="asb-map-h">
   <h3 class="ai-asb-h" id="asb-map-h">Places to check first</h3>
   <p class="ai-asb-note"><span id="asb-which" role="status">The ten highest places.</span> <button type="button" id="asb-all" hidden>Back to the ten highest</button> Until tested, treat them as if asbestos is present.</p>
   <div class="table-wrap"><table class="ai-asb-table asb-hot"><thead><tr><th scope="col">#</th><th scope="col">Storage place</th><th scope="col">Expected objects with asbestos</th><th scope="col">Tested positive</th><th scope="col">Mentioned, not listed</th><th scope="col">Listed, never tested</th><th scope="col">What is there</th></tr></thead>
   <tbody>${hs.top.map((p, i) => `<tr data-plate="${p.area}|${p.level}"${i < 10 ? '' : ' hidden'}><td>${p.rank}</td><td><code>${esc(p.place)}</code></td><td><b>≈${f1(p.expected)}</b></td><td>${p.confirmed}</td><td>${p.written}</td><td>${p.marked + p.unmarked}${p.marked ? ` <small>${p.marked} marked hazardous</small>` : ''}</td>
    <td><details><summary>${esc([...new Set(p.examples.map(e => e.name))].slice(0, 2).join(', ') || 'only the AI estimate')}</summary><ul>${p.examples.map(e => `<li>${esc(e.objectnr)} ${esc(e.name)} <small>${esc(WHERE[e.kind] || e.kind)}</small></li>`).join('')}${p.more ? `<li>and ${fmt(p.more)} more</li>` : ''}</ul></details></td></tr>`).join('')}</tbody></table></div>
   <details class="ai-exp-details"><summary>Every area and level as a table</summary><div class="table-wrap"><table class="ai-asb-table asb-cells"><thead><tr><th scope="col">Area, level</th><th scope="col">Everything stored</th><th scope="col">On the asbestos list</th><th scope="col">Tested positive</th><th scope="col">Tested, nothing found</th><th scope="col">Never tested</th><th scope="col">Mentioned, not listed</th></tr></thead>
   <tbody>${[...dp.cells, {...dp.off_grid, area: null}].map(x => `<tr><th scope="row">${x.area ? `${x.area}, ${levelName(x.level)}` : 'not on the map'}</th><td>${fmt(x.objects || 0)}</td><td>${x.inventory || 0}</td><td>${x.asbestos_positive || 0}</td><td>${x.sampled_negative || 0}</td><td>${x.not_sampled || 0}</td><td>${x.mention_unlisted || 0}</td></tr>`).join('')}</tbody></table></div></details>
  </section>`;
}

function showPlaces(host, hs, plate) {
  const rows = [...host.querySelectorAll('.asb-hot tbody tr')];
  const key = plate && `${plate.area}|${plate.level}`;
  let n = 0;
  rows.forEach((r, i) => { r.hidden = key ? r.dataset.plate !== key : i >= 10; n += !r.hidden; });
  host.querySelector('#asb-which').textContent = key ? (n ? `${n} of the ${hs.top.length} highest places are on ${plate.title}.` : `None of the ${hs.top.length} highest places is on ${plate.title}. That is not a clearance.`) : 'The ten highest places.';
  host.querySelector('#asb-all').hidden = !key;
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
