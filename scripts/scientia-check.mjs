// Offline checks only. No predictions and no import into the browser bundle.
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
import {compileKey} from '../app/src/core/scientia.ts';
import {indexGraph} from '../app/src/core/ontology.ts';
import {dimensions} from '../app/src/core/vision.ts';

const file=name=>new URL('../'+name,import.meta.url);
const bytes=name=>readFileSync(file(name));
const raw=name=>bytes(name).toString('utf8').replaceAll('\r\n','\n');
const sha=data=>createHash('sha256').update(data).digest('hex');
const read=name=>JSON.parse(raw(name));
const gallery=name=>read('app/public/data/'+name+'.json');
const data=name=>read('data/morphology/'+name+'.json');
const suite=raw('data/review/scientia-sample.json');
const blind=raw('data/review/scientia-blind.json');
const context=raw('data/review/scientia-context.json');
assert.equal(sha(context),'1280fc3e13b5fec1064de3f679b1418d1c505b0f833d001d2f12f7e388883234');
assert.equal(sha(suite),'40a8b63e234c7d5f3569845ba0640853c5c03dd1aabd1e56ee63d110c0102e3a');
assert.equal(sha(blind),'49eecf36ea316720be201818174c6f7db57795ec1968b51ca01dabc0aad587c3');
const {cases}=JSON.parse(suite), annotations=JSON.parse(blind);
const replica=raw('data/review/scientia-replication.json');
const replicaBlind=raw('data/review/scientia-replication-blind.json');
assert.equal(sha(replica),'9346259b60ca05788868bb60cb8adb792f5c508532fc908d1f461d2c3d02c136');
assert.equal(sha(replicaBlind),'9969b43073394d703a9cd4cdf6801b92ed9e3d478964e49ef1715ef219536a0a');
const extra=JSON.parse(replica).cases;
assert.deepEqual(extra.map(r=>r.case),JSON.parse(replicaBlind).map(r=>r.case));
const transfer=raw('data/review/scientia-transfer.json');
const clarity=raw('data/review/scientia-transfer-quality.json');
assert.equal(sha(transfer),'daad941da448d7d5a40ee5a3f15c5cb2e4c811a402a17c2f7407021ca3821e94');
assert.equal(sha(clarity),'c62b29372023746e95e74f21864283f7f5230dd3c5f633145f1348a1bba71eed');
const followUp=JSON.parse(transfer).cases;
assert.deepEqual(followUp.map(c=>c.case),JSON.parse(clarity).map(c=>c.case));
assert.equal(sha(bytes('data/review/scientia-transfer.bin')),'0bde2f2973b5012e612e96ab7ceac06d589aab6b71f6ce72938c32c4ad88a0b9');
const reserved=[...cases,...extra,...followUp];
const queryRoot='data/review/scientia-queries/';
const credits=read(queryRoot+'ATTRIBUTIONS.json');
const privateIds=new Set(['S005','S045','S057']);
assert.deepEqual(readdirSync(file(queryRoot)).sort(),['ATTRIBUTIONS.json',...cases.filter(r=>!privateIds.has(r.case)).map(r=>r.case+'.webp')].sort());
assert.equal(credits.length,cases.length-privateIds.size);
for(const r of cases.filter(r=>!privateIds.has(r.case))){
  const c=credits.find(x=>x.file===r.case+'.webp');
  assert.equal(c.author,r.credit);assert.equal(c.sha256,r.thumb);
  assert.equal(c.source,r.source);assert.equal(sha(bytes(queryRoot+c.file)),r.thumb);
}
const key=compileKey(gallery('atlas'),gallery('morphology'));
assert.deepEqual(cases.map(r=>r.case),annotations.map(r=>r.case));
assert.deepEqual(Object.keys(JSON.parse(context).records).sort(),cases.map(r=>r.case));
for(const r of annotations)assert(r.features.every(f=>key.labels.has(f)),'unresolved feature '+r.case);
const graph=indexGraph(data('knowledge')['@graph']);
const media=gallery('media'),tax=gallery('taxonomy');
const ids=new Map(media.map(m=>[m.media_id,m]));
const accepted=new Set(tax.nodes.filter(n=>n.rank==='species'&&n.status==='aligned').map(n=>n.id));
const index=data('visual-index'),vectors=bytes('app/public/visual.bin');
assert.equal(sha(raw('data/morphology/visual-index.json')),'d97cdf0d73fbdac0b5438fd694b51734f8c5d9756d5bfb00f2567ec01ef123b2');
const semantic=bytes('app/public/semantic.bin');
assert.equal(semantic.length,index.keys.length*384*4);
assert.equal(sha(semantic),'47b36c8b5b8c8905fac7b38fb1e1be9de4c205d38a620c0e43cae519a683f1c4');
assert.equal(sha(vectors),index.sha256);
assert.equal(vectors.length,index.keys.length*dimensions);
assert.equal(index.keys.length,new Set(index.keys).size);
for(const id of index.keys){
  const m=ids.get(id);
  assert(m&&accepted.has(m.taxon_id)&&m.identification_confidence==='research_grade');
  assert.notEqual(tax.imageObservations[id]?.view,'trace');
}
const refs=new Set(),hashes=[];
function add(p,o,b,h){
  for(const id of [p,o,...b].filter(Boolean)){
    assert(!refs.has(String(id)),'overlap '+id);refs.add(String(id));
  }
  assert(/^[0-9a-f]{16}$/.test(h));hashes.push(BigInt('0x'+h));
}
for(const r of reserved){
  assert([r.license,r.recordLicense].every(x=>['cc0','cc-by'].includes(x)));
  assert(r.credit&&r.source==='https://www.inaturalist.org/observations/'+r.observation);
  assert(r.expected.species.startsWith(r.expected.genus+' '));
  add(r.photo,r.observation,[r.sha256,r.thumb,r.full],r.phash);
}
function check(p,o,b,h){
  for(const id of [p,o,...b].filter(Boolean))assert(!refs.has(String(id)),'reserved '+id);
  for(const x of hashes){
    let bits=x^BigInt('0x'+h);
    for(let i=0;i<8&&bits;i++)bits&=bits-1n;
    assert(bits,'near duplicate '+p);
  }
}
for(const r of reserved){
  const x=hashes.shift();
  hashes.push(x);
  assert(!hashes.slice(0,-1).some(y=>{
    let b=x^y;for(let i=0;i<8&&b;i++)b&=b-1n;return !b;
  }),r.case);
}
const v1=read('docs/audit/naturalis/evaluation-v1-assets.json');
for(const v of [1,2])for(const [i,row] of read('data/review/identification-v'+v+'.json').cases.entries()){
  const r=v===1?{...row,...v1[i]}:row;
  check(r.photo,r.observation,[r.sha256,r.thumb,r.full],r.phash);
}
for(const m of media)check(m.source_photo_id,m.source_record_id,[m.integrity.sha256_original,m.files.full_sha256,m.files.thumb_sha256],m.phash);
const quarantine=read('data/intake/quarantine.json');
for(const r of [...quarantine.excluded,...quarantine.withdrawn]){
  for(const id of [r.photo,r.observation,r.sha256])assert(!refs.has(String(id)));
}
const plates=data('plates'),museum=data('museum');
assert.equal(new Set(museum.map(r=>r.original)).size,museum.length);
const specimens=new Map();
for(const p of museum){
  assert(p.original.startsWith('https://data.nhm.ac.uk/media/')&&p.catalogNumber.startsWith('NHMUK'));
  assert.equal(p.license,'https://creativecommons.org/licenses/by/4.0/');
  assert.equal(sha(bytes('app/public/'+p.path)),p.webpSHA256);
  assert.equal(specimens.get(p.catalogNumber)??p.occurrenceID,p.occurrenceID);
  specimens.set(p.catalogNumber,p.occurrenceID);
  check(null,null,[p.sha256,p.webpSHA256],p.phash);
}
assert.equal(specimens.size,new Set(specimens.values()).size);
const credited=new Set();
for(const p of plates){
  assert(!credited.has(p.page)&&p.creator&&p.url.startsWith('https://commons.wikimedia.org/wiki/File:'));
  credited.add(p.page);
  assert.equal(p.license,'https://creativecommons.org/licenses/by/4.0/');
  assert.equal(p.independentObservation,false);
  assert.equal(sha(bytes('app/public/'+p.path)),p.webpSHA256);
  check(null,null,[p.sha256,p.webpSHA256],p.phash);
}
for(const dir of ['app/src','app/tests','app/public/data','data/morphology','data/quizzes']){
  for(const name of readdirSync(file(dir),{recursive:true}).filter(n=>/\.(?:json|tsx?|m?js)$/.test(n))){
    const text=raw(dir+'/'+name);
    assert(!/scientia-(?:sample|blind|replication(?:-blind)?|transfer(?:-quality)?)\.(?:json|bin)/.test(text),'evaluation import '+name);
    for(const [token] of text.matchAll(/\b[a-f0-9]{64}\b|(?<!\d)\d+(?!\d)/g))
      assert(!refs.has(token),'possible evaluation reference '+name+' '+token);
  }
}
for(const rule of key.rules){
  const form=[...graph.nodes.values()].find(n=>n['@type']==='ReferenceForm'&&n.order===rule.order&&
    n['has-state'].includes('ent:state/'+rule.feature)&&n['applicable-to'].includes('ent:state/stage:'+rule.stage));
  assert(form?.['supported-by']?.length,rule.feature);
  if(rule.conditions)assert.equal(form.scope,rule.conditions.en);
  if(rule.scope)assert.equal(form.scope,rule.scope);
  if(rule.sex)assert.equal(form.sex,rule.sex);
}
for(const node of graph.nodes.values()){
  if(node['@type']==='Image')assert.equal(ids.get(node.media).files.full_sha256,node.sha256);
}
console.log(JSON.stringify({cases:cases.length,replication:extra.length,transfer:followUp.length,orders:new Set(cases.map(r=>r.expected.order)).size,
  quality:Object.fromEntries(Object.entries(Object.groupBy(annotations,r=>r.quality)).map(([k,v])=>[k,v.length])),
  comparisons:key.rules.length,signatures:key.signatures.length,graph:graph.nodes.size,
  plates:plates.length,crossPostFlags:plates.filter(p=>p.crossPostFlag).length,
  museumImages:museum.length,specimens:specimens.size,vectors:index.keys.length,scored:false}));
