// Automated sub-gates only. A green result here cannot publish a release.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
const read=p=>JSON.parse(readFileSync(p));
const audit='docs/audit/scientia/';
const protocol=read(audit+'protocol.json'),rules=protocol.gates;
const report=read(process.argv[2]??audit+'scores.json');
assert(!report.exploratory,'Exploratory experiments cannot certify release gates');
const census=read(audit+'collection.json');
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
assert.equal(report.manifest,sha('app/public/data/manifest.json'));
assert.equal(report.index,sha('app/public/visual.bin'));
assert.equal(report.manifest,census.manifestSHA256);
assert.equal(census.errors.length,0);
const coverage=read(process.argv[3]??audit+'coverage.json').priorities;
const specimens=read('data/morphology/museum.json');
const n=new Set(specimens.map(p=>p.catalogNumber)).size;
const censusValues={
  alignedSpecies:census.alignedWithVisibleImages,qualified:census.visibleSpeciesPhotos,
  sources:1+Number(n>0),independentNonINatImages:new Set(specimens.map(p=>p.webpSHA256)).size,
  ontologyIDs:read('data/morphology/knowledge.json')['@graph'].filter(t=>t['@type']==='OntologyTerm').length,
  markedSpecies:coverage.filter(r=>!r.gaps.some(g=>['no_hotspot','missing_confusion_evidence'].includes(g))).length,
  views:coverage.filter(r=>r.views.length>=2).length,multiObservation:coverage.filter(r=>r.observations>=2).length};
const checks=[];
function test(name,value,goal,maximum=false){
  checks.push({name,value,comparison:maximum?'atMost':'atLeast',goal,
    pass:Number.isFinite(value)&&(maximum?value<=goal:value>=goal)});
}
for(const [k,v] of Object.entries(rules.collectionMinimum))test(k,censusValues[k],v);
const [v1,v2]=report.historical;
const h=rules.historical;
test('v1',v1.metrics.order.all.n,h.v1);
test('v2',v2.metrics.order.all.n,h.v2);
test('controls',report.historical.flatMap(v=>v.controls).filter(r=>r.refused).length,h.controlsRefused);
test('v2 correct',v2.metrics.order.all.hits,h.v2MinCorrectOrders);
test('v2 top 5',v2.metrics.order.top[2].hits,h.v2MinTop5);
test('wrong historical decisions',report.historical.reduce((s,v)=>s+v.metrics.order.wrongAll.hits+v.metrics.family.wrongAll.hits,0),h.maxFalseAccepts,true);
test('v2 false exclusions',v2.metrics.falseExclusion.hits,h.maxFalseExclusions,true);
const {fusion,visual,morphology}=report.results;
const real=read('data/review/scientia-blind.json').filter(r=>r.quality==='single').map(r=>r.case);
const labels=read('data/review/scientia-sample.json').cases.filter(r=>real.includes(r.case));
const i=rules.independent,f=fusion.overall,open=fusion.declaredQualityControlRefusal;
assert.equal(f.order.all.n,real.length);
test('independent observations',f.order.all.n,i.minObservations);
test('orders',new Set(labels.map(r=>r.expected.order)).size,i.minOrders);
test('order top 5',f.order.top[2].rate,i.minOrderTop5);
test('correct order coverage',f.order.all.rate,i.minCorrectOrderCoverage);
test('order precision',f.order.conditional.rate,i.minOrderPrecision);
test('correct families',f.family.all.hits,i.minCorrectFamilies);
test('family precision',f.family.conditional.rate,i.minFamilyPrecision);
test('declared controls',open.n,i.minOpenSetControls);
test('declared control accepts',open.n-open.hits,i.maxOpenSetAccepts,true);
test('false exclusion',f.falseExclusion.rate,i.maxFalseExclusionRate,true);
test('structural trace agreement',fusion.traceAgreement.rate,i.minTraceAgreement);
test('fusion additional hits',f.order.top[2].hits-visual.overall.order.top[2].hits,rules.fusion.minAdditionalHits);
test('fusion additional errors',f.order.wrongAll.hits-morphology.overall.order.wrongAll.hits,rules.fusion.maxAdditionalFalseAccepts,true);
const failed=checks.filter(t=>!t.pass).map(t=>t.name);
console.log(JSON.stringify({checks,failed,releaseAuthorized:false,
  limitations:['Review semantic evidence separately. Quality flags are supplied to the workbench.','Manual gates G1–G7 are not certified here.']},null,2));
if(failed.length)process.exitCode=1;
