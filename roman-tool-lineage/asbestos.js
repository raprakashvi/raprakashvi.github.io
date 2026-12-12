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

async function load() {
  const cur = await (await fetch('data/unified/current.json', {cache: 'no-store'})).json();
  const r = await fetch('data/unified/' + cur.version + '/asbestos.json', {cache: 'no-cache'});   // revalidate: the file changes without a new version (T-059)
  if (!r.ok) throw Error('The asbestos view is not in this build (' + r.status + ').');
  const d = {...await r.json(), version: cur.version};
  d.realState = await unlockReal(d);
  return d;
}

// ---- T-059: the real storage locations travel encrypted (data/unified/<version>/asbestos_real.enc.json).  The key is derived at
// sign-in (gate.js) from the visitor's own credentials and kept in this tab's session; without it the page shows replacement codes.
const hexBytes = h => Uint8Array.from(h.match(/../g), n => parseInt(n, 16));
const b64Bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
async function unlockReal(d) {
  if (!d.sealed) return 'none';
  try {
    const gate = await (await fetch(new URL('gate-config.json', location.href), {cache: 'no-store'})).json();
    const hex = sessionStorage.getItem('tool-atlas-data:' + gate.verifier);
    if (!hex) return 'locked';
    const r = await fetch('data/unified/' + d.version + '/' + d.sealed.file);
    if (!r.ok) return 'locked';
    const enc = await r.json();
    if (enc.gate_salt !== gate.salt) return 'stale';
    const key = await crypto.subtle.importKey('raw', hexBytes(hex), 'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv: b64Bytes(enc.iv), additionalData: new TextEncoder().encode('vestigium-asbestos-real-v1')}, key, b64Bytes(enc.ct));
    applyReal(d, JSON.parse(new TextDecoder().decode(plain)));
    return 'open';
  } catch { return 'locked'; }
}

// Rewrite the page's data from replacement codes to the real ones, once, before anything is drawn.  Everything downstream
// reads code, area, level, row, pos, x and y, so it needs no other change.
function applyReal(d, R) {
  REAL = true;
  const A = R.areas, at = code => R.places[code], plateOf = (area, level) => `${area}|${level}`;
  for (const c of d.depot.cells) c.area = A[c.area] ?? c.area;
  for (const c of d.hotspots.cells) { const h = R.heat[plateOf(c.area, c.level)]; c.area = A[c.area] ?? c.area; if (c.heat) c.heat = h || c.heat; }
  for (const p of d.hotspots.top) { const L = p.area && at(p.place); if (L) Object.assign(p, {place: L.l, area: L.a, x: L.x, y: L.y}); }
  for (const p of d.places.places) { const L = at(p.place); if (L) Object.assign(p, {place: L.l, area: L.a, row: L.r, pos: L.p, x: L.x, y: L.y}); }
  for (const pl of d.places.plates) pl.area = A[pl.area] ?? pl.area;
  const rel = d.related, moved = {};
  for (const [code, v] of Object.entries(rel.at)) { const L = at(code); if (L) moved[L.l] = [L.a, v[1], L.x, L.y]; }
  rel.at = moved;
  for (const o of rel.objs) o[2] = at(o[2])?.l ?? o[2];
  for (const k of ['mentions', 'siblings', 'marked', 'sample', 'parts']) for (const c of d.candidates[k] || []) if (at(c.where)) c.where = at(c.where).l;
  d.realLoc = R.objects || {};
}

export async function render(context) {
  const host = context.root().querySelector('#ai-content');
  host.innerHTML = '<p role="status">Loading the asbestos table…</p>';
  try {
    const d = await load();
    host.innerHTML = view(d);
    const map = mount(host.querySelector('#asb-map'), depotSpec(d.depot, d.hotspots), {onPick: p => inside.plate(`${p.area}|${p.level}`)});
    const inside = insideView(host, d, map);
    host.__asb = inside;   // the browser checks open any box by its code
    host.querySelector('#asb-all').addEventListener('click', () => inside.plate(null));
    host.querySelector('#asb-unlock')?.addEventListener('click', async () => { (await import('./gate.js')).signOut(); });
    host.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) inside.place(b.dataset.go); });
    inside.start();
  } catch (e) {
    host.innerHTML = `<div class="empty" role="alert"><h2>The asbestos view could not load</h2><p>${esc(e.message)}</p></div>`;
  }
}

function view(d) {
  const dp = d.depot, ca = d.candidates, hs = d.hotspots;
  return `<div class="ai-asb">
  <div class="ai-toolbar"><div><h2>Where to be careful</h2><p>Museum Boerhaave storage: where asbestos is most to be expected.</p></div></div>
  <p class="ai-caution">A guide for where to look first, not a safety clearance: a pale place is not a safe place.</p>
  ${realNote(d.realState)}
  ${mapSection(hs)}
  ${insideSection(d)}
  ${placesSection(hs)}
  ${candidateSection(ca)}
  ${modelSection(d)}
  ${coverageSection(d.coverage)}
  ${methodSection(d)}
  </div>`;
}

let REAL = false;
const outside = 'target="_blank" rel="noopener noreferrer"';
const picture = (src, alt) => src ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : '<span class="asb-nophoto">no photo</span>';
const period = p => !p ? 'period not recorded' : p[0] === p[1] ? String(p[0]) : `${p[0]}–${p[1]}`;

function card(t) {
  const r = t.reference;
  return `<li class="asb-card"><div class="asb-pair">
    <figure>${picture(t.photo, t.name)}<figcaption>Museum object</figcaption></figure>
    ${r ? `<figure><a href="${esc(r.url)}" ${outside}>${picture(r.photo, r.entry)}</a><figcaption>Database: <a href="${esc(r.url)}" ${outside}>${esc(r.entry)}</a></figcaption></figure>` : ''}
   </div><b>${esc(t.name)}</b><small>${esc(t.objectnr)} · ${period(t.period)}</small><small class="asb-why">${esc(t.reason)}</small><small>Location: ${esc(where(t.where))}</small></li>`;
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
   <p class="ai-asb-note">Where a card has two pictures, the second is a similar product from <a href="https://www.asbestos-database.com/" ${outside}>asbestos-database.com</a>.</p>
   ${group(`The record mentions asbestos (${fmt(ca.mentions.length)})`, 'Not on the asbestos list.', ca.mentions, 4)}
   ${group(`Part of a set that tested positive (${fmt(ca.sibling_numbers)})`, 'On the asbestos list, this part never tested.', ca.siblings, 4)}
   ${group(`Marked hazardous, never tested (${fmt(ca.marked_numbers)})`, 'On the asbestos list.', ca.marked, 4)}
   ${group(`AI suggestion: other untested objects (${fmt(ca.sample.length)})`, 'On the asbestos list, no hazard mark. Ranked by AI from photo and record; not shown to do better than just picking the longest records.', ca.sample, 4)}
   ${group(`Same kind of product as in the database (${fmt(ca.part_eligible)})`, `Weakest reason. May date from before the ${ca.ban_year} ban.`, ca.parts, 4)}
  </section>`;
}

function coverageSection(cv) {
  const found = cv.kinds.filter(k => k.in_collection).sort((a, b) => b.to_check - a.to_check);
  const none = cv.kinds.filter(k => !k.in_collection);
  return `<section class="asb-coverage" aria-labelledby="asb-cov-h">
   <h3 class="ai-asb-h" id="asb-cov-h">All ${fmt(cv.entries)} database products, checked against the collection</h3>
   <div class="table-wrap"><table class="ai-asb-table asb-cov"><thead><tr><th scope="col">Kind of product</th><th scope="col">Objects found by name</th><th scope="col">Still to check</th></tr></thead>
   <tbody>${found.map(k => `<tr><th scope="row">${esc(k.kind)}</th><td>${fmt(k.in_collection)}</td><td><b>${fmt(k.to_check)}</b></td></tr>`).join('')}</tbody></table></div>
   <p class="ai-asb-note"><b>No object name found for:</b> ${none.map(k => esc(k.kind.toLowerCase())).join('; ')}. ${cv.not_searched.map(n => `${fmt(n.entries)} products were not searched (${esc(n.why)})`).join('; ')}.</p>
  </section>`;
}

function modelSection(d) {
  const row = (n, label) => { const x = d.website.post_hoc.find(v => v.name === n && v.folds === 'name + storage place'); return `<tr><th scope="row">${label}</th><td><b>${f2(x.auroc)}</b></td><td>${f2(x.auroc_ci[0])}–${f2(x.auroc_ci[1])}</td></tr>`; };
  const w = d.website.post_hoc.find(v => v.name === 'photos + public text' && v.folds === 'name + storage place');
  return `<section class="asb-model" aria-labelledby="asb-model-h">
   <h3 class="ai-asb-h" id="asb-model-h">How well can AI tell, from the museum's photo and record?</h3>
   <p class="ai-asb-note">Tested on ${fmt(w.n)} lab-tested objects (whole sets and storage places held out). 0.50 is guessing, 1.00 is perfect.</p>
   <div class="table-wrap"><table class="ai-asb-table"><thead><tr><th scope="col">Model uses</th><th scope="col">Score</th><th scope="col">Likely range</th></tr></thead><tbody>
    ${row('export words', 'Data export text only')}${row('photos', 'Photo')}${row('full public text', 'Website record text')}${row('photos + public text', '<b>Photo + website record (used on the map)</b>')}${row('record length only', 'Just how long the record is')}
   </tbody></table></div>
  </section>`;
}

function methodSection(d) {
  const k = d.hotspots.test, r = d.hotspots.rates, main = d.classifier.models.find(x => x.name === d.classifier.primary);
  const strict = n => d.website.post_hoc.find(x => x.name === n && x.folds === 'name + storage place');
  const w = strict('photos + public text'), len = strict('record length only');
  return `<details class="ai-exp-details asb-trust"><summary>How this was worked out</summary>
   <ul class="asb-plain">
    <li>A tested-positive object, or an unlisted record that states or suspects asbestos, counts 1. A listed, untested object counts its AI estimate (${fmt(d.hotspots.untested_scored)} objects); parts of a tested set and objects without a public record count ${f2(r.marked.mean)} if marked hazardous and ${f2(r.unmarked.mean)} if not (the shares among tested objects).</li>
    <li>An AI adds a small estimate for objects resembling those on the asbestos list. With whole storage places hidden from it, its top 5 % of places held ${pct(k.captured_by_model, 0)} of the hidden listed objects.</li>
    <li>Record length alone scores ${f2(len.auroc)}, so the AI is not shown to be better than that. The map uses it because the curators asked; treat its numbers as a guide.</li>
    <li>${REAL ? 'Places carry the museum\'s own storage codes (building, level, unit, row, place). The map puts each row and place in its real order, as a diagram of the order, not a scaled floor plan.' : 'Places are shown by area, level, row and place number. These are replacement positions, not a floor plan; the real codes open after sign-in.'}</li>
    <li>A highlighted relative is a lead, not a finding. Each kind of relation was compared with the lab results (see the line under each group when you light up an object); those counts are small.</li>
   </ul>
   <p class="ai-asb-note"><a href="data/unified/${esc(d.version)}/asbestos.json">All numbers and lists (JSON)</a> · <a href="figures/asbestos_by_function.pdf">Figure (PDF)</a></p>
  </details>`;
}

const levelName = l => l == null ? 'level not coded' : 'level ' + l;

// A replacement code ZC-0-T-00 written as a place a person can read.  Real codes appear only after sign-in decrypts them (T-059).
function where(code) {
  const m = /^Z([A-Z])-(\d|x)-([A-Z]{1,2})-(\d+)$/.exec(code || '');
  if (!m) return String(code ?? '');   // a real code (T-059, after sign-in) or a plain word such as "depot, unit not coded"
  return `Area ${m[1]} · ${m[2] === 'x' ? 'level not coded' : 'level ' + m[2]} · row ${m[3]} · ${+m[4] ? 'place ' + m[4] : 'place not coded'}`;
}
const LEVEL = ['confirmed', 'written', 'marked', 'unmarked', 'part', 'related', 'cleared_sample'];
const CLASS = {confirmed: 'pos', written: 'wr', marked: 'wr', unmarked: 'un', part: 'un', related: 'un', cleared_sample: 'neg'};
const strongest = counts => LEVEL.find(k => counts[k]);

function depotSpec(dp, hs) {
  const spot = x => hs.cells.find(y => y.area === x.area && y.level === x.level);
  const areas = [...new Set(dp.cells.map(x => x.area))];
  const plates = dp.cells.map(x => {
    const s = spot(x);
    return {area: x.area, level: x.level, title: `${REAL ? 'Building' : 'Area'} ${x.area}, ${levelName(x.level)}`,
      values: {hotspot: Math.round(s?.expected ?? 0)}, heat: s?.heat ? {hotspot: s.heat} : {},
      pins: hs.top.slice(0, 10).filter(p => p.area === x.area && p.level === x.level).map(p => ({x: p.x, y: p.y, label: p.rank})),
      tip: {hotspot: s ? `about ${fmt(Math.round(s.expected))} objects with asbestos expected.` : 'nothing recorded here.'}};
  });
  return {areas, areaWord: REAL ? 'Building' : 'Area', plates, layers: [
    {key: 'hotspot', label: 'Expected asbestos', color: '#a31621', pins: true, format: v => '≈' + fmt(v), note: '“L1: ≈23” means level 1, about 23 objects. Numbers 1–10 are the places listed below.'},
  ]};
}

function mapSection(hs) {
  return `<section class="ai-asb-depot" aria-label="3D map of storage"><div id="asb-map"></div></section>`;
}

const why = p => [[p.confirmed, 'tested positive'], [p.written, 'mention asbestos'], [p.marked, 'marked hazardous'], [p.unmarked, 'listed, untested']]
  .filter(([n]) => n).map(([n, w]) => `${n} ${w}`).join(' · ') || 'AI estimate only';

function placesSection(hs) {
  return `<section aria-labelledby="asb-map-h">
   <h3 class="ai-asb-h" id="asb-map-h">Places to check first</h3>
   <p class="ai-asb-note"><span id="asb-which" role="status">The ten highest. Click a level on the map to see only its places.</span> <button type="button" id="asb-all" hidden>Show the ten highest</button></p>
   <div class="table-wrap"><table class="ai-asb-table asb-hot"><thead><tr><th scope="col">#</th><th scope="col">Storage place</th><th scope="col">Expected</th><th scope="col">Why</th><th scope="col">What is there</th></tr></thead>
   <tbody>${hs.top.map((p, i) => `<tr data-plate="${p.area}|${p.level}"${i < 10 ? '' : ' hidden'}><td>${p.rank}</td><td>${p.area ? `<button type="button" class="asb-go" data-go="${esc(p.place)}">${esc(where(p.place))}</button>` : esc(p.place)}</td><td><b>≈${Math.round(p.expected)}</b></td><td>${why(p)}</td>
    <td><details><summary>${esc([...new Set(p.examples.map(e => e.name))].slice(0, 2).join(', ') || '–')}</summary><ul>${p.examples.map(e => `<li>${esc(e.objectnr)} ${esc(e.name)}</li>`).join('')}${p.more ? `<li>and ${fmt(p.more)} more</li>` : ''}</ul></details></td></tr>`).join('')}</tbody></table></div>
  </section>`;
}

function showPlaces(host, hs, plate) {
  const rows = [...host.querySelectorAll('.asb-hot tbody tr')];
  const key = plate && `${plate.area}|${plate.level}`;
  let n = 0;
  rows.forEach((r, i) => { r.hidden = key ? r.dataset.plate !== key : i >= 10; n += !r.hidden; });
  host.querySelector('#asb-which').textContent = key ? (n ? `${n} of the ${hs.top.length} highest places are on ${plate.title}.` : `None of the ${hs.top.length} highest places is on ${plate.title}. That is not a clearance.`) : 'The ten highest. Click a level on the map to see only its places.';
  host.querySelector('#asb-all').hidden = !key;
}

// ---- T-057/T-059: boxes (storage places) on a level, what is in them, and what lights up when one object is picked
const WORD = {confirmed: 'Lab test: contains asbestos', cleared_sample: 'Lab test: nothing found (not a clearance)', written: 'Record says asbestos (not on the inspection list)',
  marked: 'Museum marks it hazardous; never tested', unmarked: 'On the inspection list; never tested', related: 'Record mentions a related asbestos item', part: 'No label'};
const SHORT = {confirmed: 'tested positive', cleared_sample: 'tested, nothing found', written: 'record says asbestos', marked: 'marked hazardous', unmarked: 'on the list, untested', related: 'related item', part: 'not labelled'};
const labelled = k => ['confirmed', 'cleared_sample', 'written', 'marked'].includes(k);
const rowIndex = r => r.length === 1 ? r.charCodeAt(0) - 65 : (r.charCodeAt(0) - 64) * 26 + r.charCodeAt(1) - 65;
const plateKey = p => `${p.area}|${p.level}`;
const objectPage = id => 'object.html?id=' + encodeURIComponent(id);
const thumbOf = im => !im ? '' : im[0] === 'S' ? 'science/img/t/' + im.slice(1) + '.jpg' : im[0] === 'C' ? 'img/c/' + im.slice(1, 3) + '/' + im.slice(1) + '.webp' : im;
const SHOWN = 6;

function insideSection(d) {
  return `<section class="asb-in" aria-labelledby="asb-in-h">
   <h3 class="ai-asb-h" id="asb-in-h">Inside the storage</h3>
   <p class="ai-asb-note">Click a level on the map, then a box (one storage place) to see which objects in it have or may have asbestos. Pick any of them to light up related objects, on the map and in the list below it.</p>
   <div id="asb-plate"></div><div id="asb-place" aria-live="polite"></div><div id="asb-rel" aria-live="polite"></div>
  </section>`;
}

function realNote(state) {
  if (state === 'open') return '<p class="asb-real ok" id="asb-real"><b>Real storage codes.</b> Decrypted in this browser with your sign-in; the site holds them only in encrypted form. Positions follow the real row order.</p>';
  if (state === 'locked') return '<p class="asb-real" id="asb-real">Replacement codes are shown. <button type="button" id="asb-unlock">Sign in again to show the real storage codes</button></p>';
  if (state === 'stale') return '<p class="asb-real" id="asb-real">Replacement codes are shown: the access credentials changed after the real codes were prepared, so they need to be prepared again.</p>';
  return '';
}

function insideView(host, d, map) {
  const P = d.places, R = d.related, byCode = new Map(P.places.map(p => [p.place, p]));
  const photo = new Map(P.places.flatMap(p => p.items.filter(t => t.ph).map(t => [t.o, t.ph])));
  const $ = id => host.querySelector(id);
  const state = {plate: null, place: null, source: null};
  const title = k => { const [a, l] = k.split('|'); return `${REAL ? 'Building' : 'Area'} ${a}, ${levelName(l === 'null' ? null : +l)}`; };

  // [index in objs, relation, cosine x 100] -> one record
  const decode = o => {
    const s = R.sources[o];
    if (!s) return null;
    const list = s.list.map(([i, r, c]) => {
      const [on, n, place, k, pr] = R.objs[i], a = R.at[place];
      return {o: on, n, place, k: k == null ? null : R.strength[k], pr, rel: R.order[r], s: c / 100, area: a[0], level: a[1], x: a[2], y: a[3]};
    });
    return {...s, list};
  };
  const related = () => state.source ? decode(state.source.o) : null;

  function lit() {
    const set = new Map(), r = related();
    for (const t of r?.list || []) set.set(t.place, (set.get(t.place) || 0) + 1);
    return set;
  }

  function drawPlate() {
    const box = $('#asb-plate');
    if (!state.plate) { box.innerHTML = ''; return; }
    const here = P.places.filter(p => plateKey(p) === state.plate), rows = new Map();
    here.forEach(p => rows.set(p.row, [...(rows.get(p.row) || []), p]));
    const near = lit();
    box.innerHTML = `<h4 class="asb-group">${esc(title(state.plate))}: ${fmt(here.length)} boxes with something to report</h4>
     <p class="ai-asb-legend"><span><i class="asb-tile pos"></i>tested positive</span><span><i class="asb-tile wr"></i>record or museum says asbestos / hazardous</span><span><i class="asb-tile un"></i>no label, might contain</span><span><i class="asb-tile neg"></i>tested, nothing found</span><span>◉ related to the picked object</span></p>
     ${[...rows].sort((a, b) => rowIndex(a[0]) - rowIndex(b[0])).map(([row, ps]) => `<div class="asb-row"><b>${REAL ? 'Unit ' : 'Row '}${esc(row)}</b><div>${ps.sort((a, b) => a.pos - b.pos).map(p => {
       const k = strongest(p.counts), n = Object.values(p.counts).reduce((a, b) => a + b, 0), r = near.get(p.place);
       return `<button type="button" class="asb-tile ${CLASS[k]}${r ? ' lit' : ''}" data-go="${esc(p.place)}" aria-pressed="${state.place === p.place}" aria-label="${esc(where(p.place))}: ${n} objects, strongest reason: ${esc(WORD[k])}${r ? `, ${r} related to the picked object` : ''}">${p.pos || '–'}<small>${n}${r ? ' ◉' : ''}</small></button>`;
     }).join('')}</div></div>`).join('')}`;
  }

  function item(t) {
    const lab = labelled(t.k), pick = t.k !== 'cleared_sample', on = state.source?.o === t.o, real = d.realLoc?.[t.o];
    const guess = t.part ? `May contain asbestos: the record names a ${esc(t.part)}, a kind of product in <a href="https://www.asbestos-database.com/catalogus/${esc(t.ref)}/" ${outside}>asbestos-database.com</a> (${esc(t.rn)}).`
      : t.est != null ? `Our estimate: about ${Math.round(100 * t.est)} % chance it contains asbestos (AI from photo and record; shaky).` : '';
    return `<li class="asb-item ${CLASS[t.k]}${on ? ' picked' : ''}">
      ${t.ph ? `<img src="${esc(t.ph)}" alt="${esc(t.n)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : '<span class="asb-nophoto">no photo</span>'}
      <div><b>${esc(t.n)}</b> <small>${esc(t.o)}</small>
       <p><span class="asb-verdict ${CLASS[t.k] === 'pos' ? 'pos' : 'neg'}">${lab ? 'Museum label' : 'Not labelled'}</span> ${esc(WORD[t.k])}</p>
       ${!lab && guess ? `<p class="asb-guess">${guess}</p>` : ''}
       ${real ? `<p class="asb-loc">Stored at <code>${esc(real)}</code></p>` : ''}
       ${pick ? `<button type="button" class="asb-light" data-light="${esc(t.o)}" aria-pressed="${on}">${on ? 'Clear the highlight' : 'Light up related objects'}</button>` : ''}
      </div></li>`;
  }

  function drawPlace() {
    const box = $('#asb-place'), p = byCode.get(state.place);
    if (!p) { box.innerHTML = ''; return; }
    const c = p.counts, bits = LEVEL.filter(k => c[k]).map(k => `${c[k]} ${WORD[k].toLowerCase()}`);
    box.innerHTML = `<div class="asb-detail"><h4>${esc(where(p.place))}</h4><p class="ai-asb-note">${bits.join(' · ')}</p>
      <ul class="asb-items">${p.items.map(item).join('')}</ul>${p.more ? `<p class="ai-asb-note">and ${fmt(p.more)} more with weaker reasons</p>` : ''}</div>`;
    box.querySelectorAll('[data-light]').forEach(b => b.addEventListener('click', () => light(b.dataset.light, p)));
  }

  function check(rel) {
    const c = R.check[rel];
    if (!c || !c.pairs_from_positive || !c.pairs_from_negative) return 'Too few lab-tested pairs to check this kind of relation.';
    const pc = v => Math.round(100 * v) + ' %';
    return `Check on lab results: when one tested object was positive, the one joined to it was positive ${pc(c.second_positive_given_positive)} of the time (${c.pairs_from_positive} pairs); when it was negative, ${pc(c.second_positive_given_negative)} (${c.pairs_from_negative} pairs). Few pairs, not independent.`;
  }

  const relRow = t => `<li><button type="button" class="asb-go" data-go="${esc(t.place)}">${esc(where(t.place))}</button>
    ${photo.get(t.o) ? `<img class="asb-mini" src="${esc(photo.get(t.o))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
    <a href="${objectPage('CAT-BOE-' + t.pr)}">${esc(t.n)}</a> <small>${esc(t.o)}</small>
    ${t.k ? `<span class="asb-chip ${CLASS[t.k]}">${esc(SHORT[t.k])}</span>` : ''}${d.realLoc?.[t.o] ? ` <small class="asb-loc"><code>${esc(d.realLoc[t.o])}</code></small>` : ''}</li>`;

  function crossBox(r) {
    const items = (r.cross || []).map(([id, c]) => [id, c, R.cross[id]]).filter(x => x[2]);
    if (!items.length) return '';
    return `<h5>Looks similar, but not in a storage box (${fmt(items.length)})</h5>
      <p class="ai-asb-note">Nearest in the collection graph (photo + title) among objects without a storage place here: other museums, or Boerhaave objects with no location. A resemblance to look at, not evidence of asbestos.</p>
      <ul class="asb-cross">${items.map(([id, c, [t, m, im]]) => `<li><a href="${objectPage(id)}">${im ? `<img src="${esc(thumbOf(im))}" alt="" loading="lazy">` : '<span class="asb-nophoto">no photo</span>'}<b>${esc(t)}</b></a><small>${esc(m)} · closeness ${(c / 100).toFixed(2)}</small></li>`).join('')}</ul>`;
  }

  function drawRel() {
    const box = $('#asb-rel'), s = state.source;
    map.mark(null);
    if (!s) { box.innerHTML = ''; return; }
    const r = related(), list = r?.list || [], at = new Set(), marks = {};
    const add = (area, level, x, y, strong) => (marks[`${area}|${level}`] ||= []).push({x, y, strong});
    add(s.place.area, s.place.level, s.place.x, s.place.y, true);
    for (const t of list) { add(t.area, t.level, t.x, t.y, false); at.add(`${t.area}|${t.level}`); }
    map.mark(marks);
    const groups = R.order.map(k => [k, list.filter(t => t.rel === k)]).filter(([, l]) => l.length);
    box.innerHTML = `<div class="asb-detail asb-relbox"><h4>Related to ${esc(s.n)} <small>${esc(s.o)} · ${esc(SHORT[s.k])}</small></h4>
      <p class="ai-asb-note">${list.length ? `${fmt(list.length)} related objects in ${fmt(new Set(list.map(t => t.place)).size)} boxes on ${fmt(at.size)} levels are lit on the map (the picked object's own box is ringed). Within each group the objects with stronger signs of asbestos come first. They are leads to check, not findings.` : 'No related object with a storage place was found. That says nothing about whether others contain asbestos.'}
       <button type="button" id="asb-clear">Clear the highlight</button></p>
      ${groups.map(([k, l]) => `<h5>${esc(R.labels[k])} (${fmt(r.by[k] ?? l.length)})</h5><p class="ai-asb-note">${esc(check(k))}</p>
       <ul class="asb-relist">${l.slice(0, SHOWN).map(relRow).join('')}</ul>
       ${l.length > SHOWN ? `<details class="ai-exp-details"><summary>Show ${fmt(l.length - SHOWN)} more</summary><ul class="asb-relist">${l.slice(SHOWN).map(relRow).join('')}</ul></details>` : ''}`).join('')}
      ${crossBox(r || {})}</div>`;
    $('#asb-clear').addEventListener('click', () => { state.source = null; refresh(); });
    drawPlate();
  }

  function light(o, p) {
    if (state.source?.o === o) state.source = null;
    else { const t = p.items.find(x => x.o === o); state.source = {o, n: t.n, k: t.k, place: p}; }
    refresh();
  }

  function refresh() { drawPlate(); drawPlace(); drawRel(); }

  function plate(key, filter = true) {
    state.plate = key; state.place = null;
    map.select(key);
    drawPlate(); drawPlace();
    const m = key && {area: key.split('|')[0], level: key.split('|')[1] === 'null' ? null : +key.split('|')[1]};
    if (filter) showPlaces(host, d.hotspots, m ? {...m, title: title(key)} : null);
  }

  function place(code) {
    const p = byCode.get(code);
    if (!p) return;
    if (state.plate !== plateKey(p)) { state.plate = plateKey(p); map.select(state.plate); }
    state.place = code;
    drawPlate(); drawPlace();
    $('#asb-place').scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }

  function start() {
    const first = d.hotspots.cells.filter(c => c.area).sort((a, b) => b.expected - a.expected)[0];
    if (first) plate(`${first.area}|${first.level}`, false);
  }
  return {plate, place, start};
}
