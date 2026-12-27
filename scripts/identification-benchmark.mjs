// Node 24+. Default validates only. Score a frozen release candidate with --rc.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';
import { candidates } from '../app/src/core/key.ts';
import { buildMatrix, diagnose, matrixVersion } from '../app/src/core/diagnosis.ts';

const file = name => new URL('../' + name, import.meta.url);
const raw = name => readFileSync(file(name), 'utf8').replaceAll('\r\n', '\n');
const read = name => JSON.parse(raw('app/public/data/' + name + '.json'));
const sha = value => createHash('sha256').update(value).digest('hex');
const ranks = ['order', 'family', 'genus', 'species'];
const atlas = read('atlas');
const media = read('media');
const suites = [
  ['v1', 'e1eb4f8a32ad0db1e2393b84a9e432534889f95c5cfafdd52698206491c8aa8a', 20, 4],
  ['v2', '136f815a037e6575eb4f20f3ba2a83203c362fceaa3250694b84e3a607fc9e3f', 160, 12],
].map(([name, hash, n, controls]) => {
  const source = raw('data/review/identification-' + name + '.json');
  assert.equal(sha(source), hash, name + ' frozen inputs changed');
  const data = JSON.parse(source);
  assert.equal(data.cases.length, n);
  assert.equal(data.controls.length, controls);
  assert.equal(new Set([...data.cases, ...data.controls].map(x => x.case)).size, n + controls);
  return {name, hash, ...data};
});
assert.equal(sha(raw('app/src/core/key.ts')), '39c6237c2c61dc0b3631b39da8e2b8500f797177b7f3cf96c22d5d4e7c57ddb9');
assert.equal(sha(JSON.stringify(atlas.key)), 'cc42f651746cd420d09d3abb538d6f66db21956db333b46fd1685b641d751006');
for (const row of suites[0].cases) {
  assert(row.baselineYes.every(t => atlas.key.some(k => k.trait_id === t)));
}

// Enforce the observation split, including multiple photographs and derived bytes.
// The public corpus may contain different encounters with the same taxon.
const oldAssets = raw('docs/audit/naturalis/evaluation-v1-assets.json');
assert.equal(sha(oldAssets), 'fddc13b06ef25011d9509aa96fbfeec1c59d4f0549c78d4f552392773ede67b0');
const original = JSON.parse(oldAssets);
assert.deepEqual(original.map(r => r.photo), suites[0].cases.map(r => r.photo));
const reserved = [...suites[0].cases.map((r,i) => ({...r, ...original[i]})), ...suites[1].cases];

// Reconstruct the sealed image-only pass, including all pre-score exclusions.
// Post-unblinding exclusions must retain their original blind annotations.
const {selection, cases:expanded} = suites[1];
const ledger = new Map(JSON.parse(raw(selection.ledger)).map(r => [r.photo,r]));
const blind = Array.from({length:selection.eligibility.eligible}, (_,i) => selection.excluded[i+1]);
for (const position of Object.keys(selection.afterUnblinding)) {
  assert(blind[position-1]?.features);
}
for (const row of expanded) {
  const i = Number(row.case.slice(1)) - 1;
  assert(!blind[i] && Number.isInteger(i) && i >= 0 && i < blind.length);
  blind[i] = {features:row.features, notes:row.notes};
  const ref = ledger.get(row.photo);
  assert.equal(ref.decision, selection.decision);
  for (const k of ['observation','taxon','sha256','full','thumb']) assert.equal(row[k], ref[k]);
}
assert.equal(sha(JSON.stringify(blind)+'\n'), selection.blindSha256);
for (const field of ['taxon','col']) assert.equal(new Set(expanded.map(r => r[field])).size, expanded.length);

const observations = new Set(), photos = new Set(), digests = new Set();
for (const row of reserved) {
  const hashes = [row.sha256, row.full, ...(row.thumb ? [row.thumb] : [])];
  assert(Number.isSafeInteger(row.observation) && !observations.has(String(row.observation)));
  assert(Number.isSafeInteger(row.photo) && !photos.has(String(row.photo)));
  observations.add(String(row.observation));
  photos.add(String(row.photo));
  for (const h of hashes) {
    assert(/^[0-9a-f]{64}$/.test(h) && !digests.has(h));
    digests.add(h);
  }
  assert.equal(row.source, 'https://www.inaturalist.org/observations/' + row.observation);
  assert([row.license, row.recordLicense].every(k => ['cc0','cc-by'].includes(k)));
  assert(ranks.every(k => row.expected[k]));
}
for (const m of media) {
  assert(!observations.has(String(m.source_record_id)), 'Held observation in gallery');
  assert(!photos.has(String(m.source_photo_id)), 'Held photo in gallery');
  for (const h of [m.integrity.sha256_original, m.files.full_sha256, m.files.thumb_sha256]) {
    assert(!digests.has(h), 'Held bytes in gallery');
  }
}
const banned = JSON.parse(raw('data/intake/quarantine.json'));
for (const row of [...banned.excluded, ...banned.withdrawn]) {
  assert(!photos.has(String(row.photo)), 'Withdrawn or rejected photo');
}
// Historical average hash. As in intake, refer distances of at most eight bits
// for review. Identity and SHA checks above remain independent of similarity.
function bits(h) {
  assert(/^[a-f0-9]{16}$/.test(h));
  return BigInt('0x' + h);
}
const comparison = media.map(m => bits(m.phash));
let nearPairs = 0;
for (const row of reserved) {
  const x = bits(row.phash);
  for (const y of comparison) {
    let diff = x ^ y;
    for (let n = 0; n < 8 && diff; n++) diff &= diff - 1n;
    if (!diff) nearPairs++;
  }
  comparison.push(x);
}
assert.equal(nearPairs, 0, 'Review cross-split or internal image similarities before scoring');
const development = ['app/public/data', 'app/src', 'app/tests', 'tests', 'data/morphology', 'data/quizzes'];
const checked = {};
for (const dir of development) {
  const files = readdirSync(file(dir), {recursive:true}).filter(name => /\.(?:json|tsx?|m?js|py)$/.test(name));
  checked[dir] = files.length;
  for (const name of files) {
    const path = dir + '/' + name.replaceAll('\\', '/');
    const code = raw(path);
    // This intake test reads reserved identifiers to assert their rejection.
    if (path !== 'tests/test_harvest.py') assert(!/identification-v[12]\.json/.test(code), 'Evaluation import in ' + path);
    // In media only, consume the validated 64-bit image hashes as whole hex
    // values. Decimal fragments of these values are not observation IDs.
    // Their full Hamming distances have already been checked above.
    const references = path === 'app/public/data/media.json'
      ? code.replace(/"phash"\s*:\s*"[a-f0-9]{16}"/g, ' ')
      : code;
    for (const [token] of references.matchAll(/\b[a-f0-9]{64}\b|(?<!\d)\d+(?!\d)/g)) {
      assert(!photos.has(token) && !observations.has(token) && !digests.has(token), 'Evaluation reference in ' + path);
    }
  }
}
const split = {observations: observations.size, photos: photos.size, digests: digests.size,
  developmentFiles: checked, gallery: media.length, collisions: 0, nearPairs, blindDigest:selection.blindSha256};
const identity = {baseline:suites[0].baseline, benchmark:suites[0].hash, observations:20, controls:4,
  extension:{benchmark:suites[1].hash, observations:suites[1].cases.length, controls:suites[1].controls.length}, split};
// Compare the independently reviewed propositions with the release candidate
// without calling the engine or reading case answers. New cells remain ungraded.
const morphology = read('morphology');
const matrix = JSON.parse(raw('data/morphology/character-matrix.json'));
const auditFile = 'docs/audit/naturalis/evaluation-sources.json';
const audit = JSON.parse(raw(auditFile));
const claimIndex = new Map(morphology.claims.map(c => [c.id, c]));
function reviewed(id, order, state) {
  const source = audit.claims[id], claim = claimIndex.get(id);
  return source?.states.includes(state) && claim?.order === order &&
    claim.status === 'source_checked' && source.sources.length > 0 && source.sources.every(key =>
      claim.sources.some(s => s.id === key && s.url === audit.sources[key]?.url));
}
const cells = [...matrix.adult, ...matrix.immature].map(([order,state,suffix]) =>
  ({order, state, claim:'claim.order.' + order.toLowerCase() + '.' + suffix}));
identity.literature = {
  review:sha(raw(auditFile)), matrix:matrix.version,
  sources:Object.keys(audit.sources).length, claims:new Set(cells.map(c => c.claim)).size,
  adult:matrix.adult.length, immature:matrix.immature.length,
  unverified:cells.filter(c => !reviewed(c.claim, c.order, c.state))
};
// Optional local evidence replay. Clean checkouts do not carry image bytes.
function verifyCache() {
  const path = 'data/cache/expansion/';
  const unavailableLarge = [];
  for (const row of reserved) {
    const {photo:p,media:m,taxon:t,match:x} = JSON.parse(raw(path+'candidate-'+row.photo+'.json'));
    assert.equal(p.photo, row.photo);
    assert.equal(p.observation, row.observation);
    assert.equal(p.checked, row.checked);
    assert.equal(p.license, row.license);
    assert.equal(p.observation_license, row.recordLicense);
    assert.equal(m.attribution.creator, row.credit);
    assert.equal(m.source_page_url, row.source);
    assert.equal(m.phash, row.phash);
    assert.equal(p.grade, 'research');
    assert.equal(p.disagreements, 0);
    assert.equal(t.id, p.taxon);
    assert(t.active && !t.provisional && !t.unresolved_flags);
    assert(x.exact && x.usage.status === 'ACCEPTED' && x.usage.rank === 'SPECIES');
    assert.equal(x.doi, suites[1].authority.doi);
    assert.equal(p.name, row.expected.species);
    assert.equal(t.name, x.usage.canonicalName);
    assert.equal(t.name, row.expected.species);
    for (const rank of ['order','family','genus']) {
      const value = t.ancestors[rank][1];
      assert.equal(x.classification[rank], value);
      assert.equal(suites[1].authority.orderNormalization[value] ?? value, row.expected[rank]);
    }
    if (row.col) {
      assert.equal(row.col, x.usage.key);
      assert.equal(row.taxon, t.id);
      assert.equal(row.observer, p.observer);
      assert.equal(row.stageAnnotation, p.stage);
      assert.equal(row.image, m.source_original_url.replace('/original.', '/large.'));
    }
    assert.equal(p.sha256_large, row.sha256);
    assert.equal(m.integrity.sha256_original, row.sha256);
    assert.equal(sha(readFileSync(file(path+'assets/full/med_'+row.photo+'.webp'))),row.full);
    assert.equal(sha(readFileSync(file(path+'assets/thumbs/med_'+row.photo+'.webp'))),row.thumb);
    const large = file('data/cache/harvest/sha256/'+row.sha256);
    // The first eight v1 images predate the content-addressed cache.
    if (!row.col && row.case <= 8 && !existsSync(large)) unavailableLarge.push(row.case);
    else assert.equal(sha(readFileSync(large)), row.sha256);
  }
  for (const [key, source] of Object.entries(audit.sources)) {
    const base = 'data/cache/claims06/_sources/' + key;
    const log = JSON.parse(raw(base + '.json'));
    assert.equal(log.status, 200);
    for (const field of ['url', 'sha256', 'checked']) assert.equal(log[field],source[field]);
    assert(raw(base + '.txt').trim().length > 0);
  }
  return {sourceLogs:Object.keys(audit.sources).length, metadata:reserved.length, webp:reserved.length*2,
    large:reserved.length-unavailableLarge.length, unavailableLargeV1:unavailableLarge};
}
if (process.argv.includes('--cache')) identity.localEvidence = verifyCache();
if (!process.argv.includes('--rc')) {
  console.log(JSON.stringify({...identity, scored:false}));
  process.exit(0);
}

const startedAt = new Date().toISOString();
const forms = buildMatrix(atlas, morphology);
const orders = new Set(forms.map(c => c.order));
const collection = new Set(media.map(m => m.species));
const equivalents = new Map([['wing:net','veins:net'],['wing:hairy','surface:hairy']]);
const unencoded = new Set(['wing:clear','wing:roof','wing:pattern']);
const label = cell => cell.axis + ':' + cell.value;
const orderOf = c => c.order;

// No row metadata, reference truth, image link or answer key crosses this boundary.
function infer(features) {
  const trail = [], unsupported = [], trace = [];
  let result;
  for (const entry of features.length ? features : [null]) {
    if (unencoded.has(entry)) unsupported.push(entry);
    else if (entry) {
      const [axis,value] = (equivalents.get(entry) ?? entry).split(':');
      trail.push({axis, value, evidence:'observed'});
    }
    const start = performance.now();
    result = diagnose(forms, trail);
    const elapsedMs = performance.now() - start;
    trace.push({step:entry ? trace.length + 1 : 0, order:result.tentative, ms:elapsedMs,
      conflicts:result.candidates.filter(c => c.conflicts.length).map(orderOf),
      supported:result.supported.map(orderOf)});
  }
  const facts = new Map(trail.map(a => [a.axis,a.value]));
  const reasons = [];
  function record(kind, cell, order=cell.claim.order) {
    reasons.push({kind, order, input:cell.axis + ':' + facts.get(cell.axis), state:label(cell),
      claim:cell.claim.id, evidence:cell.evidence});
  }
  for (const c of result.candidates) {
    c.matches.forEach(cell => record('match',cell,c.order));
    c.conflicts.forEach(cell => record('conflict',cell,c.order));
  }
  result.reading.forEach(cell => record('reading',cell));
  return {steps:features.length, ms:trace.reduce((n,t) => n + t.ms,0), trace, unsupported, reasons,
    order:result.tentative, ranked:result.ranked, supported:trace.at(-1).supported, excluded:trace.at(-1).conflicts,
    invalid:result.invalid, applicable:result.applicable};
}
function baseline(yes) {
  const trail = atlas.key.map(k => yes.includes(k.trait_id) ? 'yes' : 'unknown');
  const start = performance.now();
  const {supported} = candidates(atlas.key, trail);
  return {ms:performance.now()-start, steps:trail.length, supported, order:supported.length === 1 ? supported[0] : null, excluded:[]};
}

function rate(rows, predicate) {
  const n = rows.length, hits = rows.filter(predicate).length;
  return {n, hits, rate:n ? hits/n : null};
}
function timing(rows) {
  const ms = rows.map(r => r.ms).sort((a,b) => a-b);
  const n = rows.length;
  const mean = xs => n ? xs.reduce((a,b) => a+b,0)/n : null;
  return {n, meanSteps:mean(rows.map(r => r.steps)), meanMs:mean(ms),
    p50Ms:ms[Math.ceil(n*0.5)-1] ?? null, p95Ms:ms[Math.ceil(n*0.95)-1] ?? null};
}
function summarize(rows, key) {
  const scope = rows.filter(r => r.inScope);
  const required = rows.filter(r => r.shouldAbstain);
  const byRank = {};
  for (const rank of ranks) {
    const answered = rows.filter(r => r[key][rank]);
    const correct = r => r[key][rank] === r.expected[rank];
    byRank[rank] = {all:rate(rows,correct), whenAnswered:rate(answered,correct)};
  }
  // No alphabetical tie-breaking. An unresolved tie straddling k is a miss.
  const topK = [1,3,5].map(k => ({k, ...rate(rows, r => {
    const answer = r[key];
    const list = answer.ranked ?? answer.supported.map(order => ({order, axes:1}));
    const hit = list.find(c => c.order === r.expected.order);
    return hit && list.filter(c => c.axes >= hit.axes).length <= k;
  })}));
  return {ranks:byRank, abstention:rate(rows,r => !r[key].order),
    requiredRefusal:rate(required,r => !r[key].order),
    falseExclusion:rate(scope,r => r[key].excluded.includes(r.expected.order)),
    topK, timing:timing(rows.map(r => r[key]))};
}
function classifyFailure(row) {
  const r = row.current;
  if (r.invalid) return 'rejected_input';
  if (r.order && r.order !== row.expected.order) return 'wrong_order';
  if (row.shouldAbstain && r.order) return 'unwarranted_answer';
  if (r.order) return 'correct_order';
  if (!row.inScope) return 'outside_matrix';
  if (!r.applicable) return 'stage_gate';
  if (r.excluded.includes(row.expected.order)) return 'true_form_conflict';
  if (!r.supported.length) return 'no_supported_form';
  if (!r.supported.includes(row.expected.order)) return 'missing_true_form';
  return r.supported.length > 1 ? 'ambiguous_support' : 'insufficient_for_order';
}

// This independent reading log is consulted only for grading returned reasons.
// Requiring both a matching source URL and a reviewed state prevents automatic
// credit merely because a field called "claim" exists in the production data.
function checkExplanation(r, features) {
  if (!reviewed(r.claim, r.order, r.state)) return false;
  if (!features.includes(r.input) || r.input.endsWith(':undefined')) return false;
  const axis = r.state.split(':')[0];
  if (r.kind === 'reading') return r.input === r.state && features.includes('stage:immature');
  if (!features.includes('stage:adult')) return false;
  if (r.kind === 'match') return r.input === r.state;
  return r.kind === 'conflict' && r.input !== r.state && r.input.split(':')[0] === axis &&
    r.evidence === 'literature' && ['wing','pairs','mouth','antenna'].includes(axis);
}
function tally(rows, fn) {
  return Object.fromEntries(Object.entries(Object.groupBy(rows,fn)).map(([k,v]) => [k,v.length]));
}
function evaluate(suite) {
  const isOriginal = suite.name === 'v1';
  const observations = suite.cases.map(row => {
    const current = infer(row.features);
    const inScope = orders.has(row.expected.order);
    const inGallery = collection.has(row.expected.species);
    const shouldAbstain = isOriginal
      ? ['uncertain_stage','outside','mixed'].includes(row.group)
      : !inScope || row.group !== 'adult';
    const result = {case:row.case, group:row.group, expected:row.expected, inScope, inGallery,
      shouldAbstain, current, ...(isOriginal ? {baseline:baseline(row.baselineYes)} : {})};
    for (const r of current.reasons) {
      r.verified = checkExplanation(r,row.features.map(x => equivalents.get(x) ?? x));
    }
    return {...result, outcome:classifyFailure(result)};
  });
  const controls = suite.controls.map(c => {
    const result = infer(c.features);
    for (const r of result.reasons) r.verified = checkExplanation(r,c.features);
    return {case:c.case, result, expectedInvalid:c.expectInvalid ?? null};
  });
  const groups = Object.groupBy(observations, r => r.group);
  const present = observations.filter(r => r.inScope && r.current.applicable);
  const outside = observations.filter(r => !r.inScope);
  const unknown = observations.filter(r => !r.inGallery);
  const summary = {};
  for (const key of isOriginal ? ['current','baseline'] : ['current']) {
    summary[key] = {overall:summarize(observations,key),
      groups:Object.fromEntries(Object.entries(groups).map(([name,rows]) => [name,summarize(rows,key)]))};
  }
  const facts = observations.flatMap(r => r.current.reasons);
  const explained = observations.filter(r => r.current.reasons.length);
  const answers = observations.filter(r => r.current.order);
  const explanationAudit = {
    emittedReasons:rate(facts,r => r.verified),
    withReasons:rate(observations, r => r.current.reasons.length > 0),
    allReasonsVerified:rate(explained,r => r.current.reasons.every(f => f.verified)),
    answeredWithVerifiedSupport:rate(answers,r =>
      r.current.reasons.some(f => f.order === r.current.order && f.kind === 'match') &&
      r.current.reasons.every(f => f.verified)),
    controlReasons:rate(controls.flatMap(r => r.result.reasons),r => r.verified)
  };
  return {protocol:suite.protocol, byOrder:tally(observations,r => r.expected.order),
    distinct:Object.fromEntries(ranks.map(rank => [rank,new Set(observations.map(r => r.expected[rank])).size])),
    summary, applicableInScope:summarize(present,'current'),
    outsideMatrixRefusal:rate(outside,r => !r.current.order),
    absentSpeciesRefusal:rate(unknown,r => !r.current.species),
    outcomes:tally(observations,r => r.outcome), explanations:explanationAudit,
    controlRefusal:rate(controls,c => !c.result.order),
    controlValidity:rate(controls.filter(c => c.expectedInvalid !== null),
      c => c.result.invalid === c.expectedInvalid),
    controls, cases:observations};
}

console.log(JSON.stringify({...identity, scored:true, startedAt, node:process.version, matrixVersion,
  manifest:sha(raw('app/public/data/manifest.json')),
  hashes:Object.fromEntries(['scripts/identification-benchmark.mjs', 'app/src/core/diagnosis.ts',
    'data/morphology/character-matrix.json', 'app/public/data/morphology.json', auditFile].map(p => [p,sha(raw(p))])),
  scope:'General multi-entry order key. Never convert an order into family, genus or species. No specialized key receives the target to choose its own scope. Null conditional rates mean there were no answers.',
  baselineInterpretation:'Only v1 has precommitted responses for the historical twelve-form key. A sole yes is counted as the prior candidate. Unmentioned answers remain unknown.',
  steps:'All supplied observations, including unencoded inputs. An empty control still calls the engine once. Baseline submits all twelve answers. Wall time sums individual inference calls, excluding parsing, reading, rendering and grading.',
  v1:evaluate(suites[0]), v2:evaluate(suites[1])}, null, 2));
