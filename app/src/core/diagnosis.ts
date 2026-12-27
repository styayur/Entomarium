import type { Atlas, MorphologyPayload, TeachingClaim } from './types';

export const matrixVersion = '1.2.0';
export type Evidence = 'observed'|'literature'|'variable'|'unknown'|'inapplicable'|'disputed';
type Pair = [string,string];
interface Character { name:Pair; values:Record<string,Pair>; exclusive?:boolean }
// Separate axes whenever two states might describe the same wing.
export const characters:Record<string,Character> = {
  stage:{name:['虫态','Stage'], values:{adult:['成虫','Adult'],immature:['未成虫','Immature'],unknown:['未确定','Unconfirmed']}},
  prolegs:{name:['幼虫腹部','Larval abdomen'],values:{present:['可见肉质腹足','Fleshy abdominal prolegs visible']}},
  thoracicLegs:{name:['幼虫胸部','Larval thorax'],values:{absent:['胸部完整可见，无分节胸足','Entire thorax visible, no jointed thoracic legs']}},
  immatureHabit:{name:['幼体观察','Immature observation'],values:{
    aquatic:['水生稚虫','Aquatic nymph'],predator:['幼虫捕食','Predatory larva']}},
  wing:{name:['前翅构造','Forewing structure'],exclusive:true,values:{
    covers:['硬鞘沿直缝闭合','Rigid covers meeting at a straight seam'],
    half:['基半部硬化、端部膜质','Hardened base and membranous tip'],
    leather:['革质、保留可见翅脉','Leathery with visible veins'],
    membrane:['全翅膜质','Membranous throughout']}},
  pairs:{name:['发达的飞行翅','Developed flight wings'],exclusive:true,values:{
    one:['一对，后方平衡棒可见','One pair with visible halteres'],two:['两对可辨','Two distinct pairs']}},
  surface:{name:['翅面覆盖物','Wing surface'],values:{scales:['大部有鳞片','Extensive scales'],hairy:['明显有毛','Hairy']}},
  veins:{name:['翅脉','Venation'],values:{net:['网状翅脉','Net venation'],costal:['前缘多横脉','Many costal crossveins']}},
  coupling:{name:['翅的联结','Wing coupling'],values:{hooks:['翅钩列','Row of hamuli']}},
  antenna:{name:['触角','Antennae'],exclusive:true,values:{
    short:['极短刚毛状','Very short and bristle-like'],long:['长丝状','Long and thread-like'],beaded:['念珠状','Beaded'],club:['棒状','Clubbed']}},
  mouth:{name:['口器','Mouthparts'],exclusive:true,values:{pierce:['分节刺吸喙','Segmented piercing beak'],
    chew:['咀嚼式','Chewing'],coil:['卷曲虹吸管','Coiled siphon'],sponge:['舐吸式','Sponging']}},
  eyes:{name:['头部','Head'],values:{large:['显著大复眼','Large compound eyes'],triangle:['三角形可动头部','Mobile triangular head']}},
  neck:{name:['前胸','Prothorax'],values:{long:['前胸延长','Elongate prothorax']}},
  tail:{name:['腹端','Abdominal tip'],values:{pincers:['一对粗壮尾钳','Paired stout pincers']}},
  body:{name:['体形','Body form'],values:{shield:['扁椭圆，背板遮头','Flat oval body, pronotum covers head'],
    twig:['枝条状','Twig-like'],leaf:['叶状','Leaf-like'],waist:['胸腹之间明显缢缩','Narrow waist']}},
  foreleg:{name:['前足','Forelegs'],values:{grasp:['有刺、可折合捕捉','Spiny folding grasping legs']}},
  hindleg:{name:['后足','Hind legs'],values:{jump:['后足股节膨大','Enlarged hind femur']}},
  habit:{name:['观察到的取食','Observed feeding'],values:{predator:['捕食','Predation'],plant:['取食植物','Plant feeding']}},
};

// Representative adults only. Multiple or variable states cannot eliminate.
// The third column binds each state to a reviewed claim in morphology.json.
type Row = [string,string,string,'variable'?];
// These clues can point to reading material only. No exhaustive immature key.
const immatureRows:Row[] = [
  ['Lepidoptera','prolegs:present','prolegs'],
  ['Diptera','thoracicLegs:absent','development'],
  ['Odonata','immatureHabit:aquatic','development'],
  ['Neuroptera','immatureHabit:predator','feeding'],
];
export const immatureAxes=new Set(immatureRows.map(r=>r[1].split(':')[0]));
const rows:Row[] = [
  ['Lepidoptera','surface:scales','scales'],['Lepidoptera','pairs:two','scales'],
  ['Lepidoptera','mouth:coil','proboscis','variable'],
  ['Hymenoptera','coupling:hooks','hamuli'],['Hymenoptera','pairs:two','hamuli'],
  ['Hymenoptera','body:waist','waist','variable'],['Hymenoptera','mouth:chew','mouthparts','variable'],
  ['Coleoptera','wing:covers','elytra'],['Coleoptera','mouth:chew','mouthparts'],
  ['Diptera','pairs:one','halteres'],['Diptera','mouth:sponge','mouthparts','variable'],
  ['Odonata','veins:net','eyes'],['Odonata','antenna:short','eyes'],['Odonata','eyes:large','eyes'],
  ['Odonata','pairs:two','eyes'],['Odonata','mouth:chew','feeding'],['Odonata','habit:predator','feeding'],
  ['Orthoptera','hindleg:jump','hindleg'],['Orthoptera','wing:leather','hindleg'],
  ['Hemiptera','mouth:pierce','beak'],['Hemiptera','wing:half','hemelytra','variable'],
  ['Mantodea','eyes:triangle','forelegs'],['Mantodea','foreleg:grasp','forelegs'],
  ['Mantodea','neck:long','prothorax','variable'],['Mantodea','habit:predator','feeding'],
  ['Blattodea','body:shield','shield'],['Blattodea','antenna:long','antennae','variable'],
  ['Blattodea','antenna:beaded','termites','variable'],
  ['Phasmatodea','body:twig','form','variable'],['Phasmatodea','body:leaf','form','variable'],
  ['Phasmatodea','habit:plant','feeding'],
  ['Neuroptera','wing:membrane','venation'],['Neuroptera','veins:costal','venation'],
  ['Neuroptera','antenna:long','antennae','variable'],['Neuroptera','antenna:club','antennae','variable'],
  ['Dermaptera','tail:pincers','forceps'],['Dermaptera','wing:leather','forewings','variable'],
];

export interface Cell {axis:string;value:string;evidence:Evidence;claim:TeachingClaim}
export interface Form {order:string;trait:string;cells:Cell[];immature:Cell[]}
export function buildMatrix(atlas:Atlas, morphology:MorphologyPayload):Form[] {
  const claims=new Map(morphology.claims.map(c=>[c.id,c]));
  return atlas.key.map(key=>{
    const bind=(data:Row[])=>data.filter(r=>r[0]===key.order).map(([order,input,suffix,status]):Cell=>{
      const [axis,value]=input.split(':');
      const claim=claims.get('claim.order.'+order.toLowerCase()+'.'+suffix);
      if(!claim || claim.order!==order || claim.status!=='source_checked' || !claim.sources.length
          || !characters[axis]?.values[value])throw Error('Unbound character '+input);
      return {axis,value,claim,evidence:status??'literature'};
    });
    const cells=bind(rows);
    if(!cells.length)throw Error('No cited form for '+key.order);
    return {order:key.order,trait:key.trait_id,cells,immature:bind(immatureRows)};
  });
}

export interface Judgment {axis:string;value:string;evidence:'observed'|'unknown'|'inapplicable'|'disputed'}
export function diagnose(forms:Form[], trail:Judgment[]) {
  const facts=new Map<string,string>();
  let invalid=false;
  for(const {axis,value,evidence} of trail){
    if(evidence!=='observed')continue;
    if(!Object.hasOwn(characters,axis)||!Object.hasOwn(characters[axis].values,value)||
      (facts.has(axis)&&facts.get(axis)!==value))invalid=true;
    else facts.set(axis,value);
  }
  const stage=facts.get('stage');
  const applicable=stage==='adult'&&!invalid;
  const candidates=forms.map(form=>{
    const matches:Cell[]=[],conflicts:Cell[]=[];
    const unresolved:string[]=[];
    if(applicable)for(const [axis,value] of facts){
      if(axis==='stage'||immatureAxes.has(axis))continue;
      const cells=form.cells.filter(c=>c.axis===axis&&['literature','observed','variable'].includes(c.evidence));
      const hit=cells.find(c=>c.value===value);
      if(hit)matches.push(hit);
      else if(characters[axis].exclusive && cells.length===1 && cells[0].evidence!=='variable')conflicts.push(cells[0]);
      else unresolved.push(axis);
    }
    return {...form,matches,conflicts,unresolved};
  });
  const retained=candidates.filter(c=>!c.conflicts.length);
  const supported=retained.filter(c=>c.matches.some(m=>m.axis!=='habit'));
  // A shared state or behaviour alone never establishes even an order.
  const leading=supported.filter(c=>c.matches.filter(m=>m.axis!=='habit'&&m.evidence!=='variable').length>=2);
  const tentative=leading.length===1 && supported.length===1 ? leading[0].order : null;
  const skipped=new Set(trail.map(a=>a.axis));
  const coverage=Object.keys(characters).filter(k=>!skipped.has(k)&&k!=='habit'&&k!=='stage').map(axis=>{
    const cells=retained.flatMap(c=>c.cells.filter(f=>f.axis===axis&&f.evidence==='literature'));
    // Only count pairs for which the two supported reference forms have
    // incompatible documented states. No priors or missing-data penalties.
    const contrast=characters[axis].exclusive?supported.flatMap(form=>{
      const row=form.cells.filter(c=>c.axis===axis);
      return row.length===1&&row[0].evidence==='literature'?[{order:form.order,cell:row[0]}]:[];
    }):[];
    const splitPairs=contrast.reduce((n,a,i)=>n+contrast.slice(i+1).filter(b=>b.cell.value!==a.cell.value).length,0);
    return {axis,known:cells.length,states:new Set(cells.map(c=>c.value)).size,splitPairs,
      contrast:splitPairs?contrast:[]};
  }).filter(c=>c.known>0).sort((a,b)=>b.splitPairs-a.splitPairs||b.states-a.states||b.known-a.known);
  const reading=stage==='immature'&&!invalid?forms.flatMap(form=>
    form.immature.filter(c=>facts.get(c.axis)===c.value)):[];
  return {applicable,invalid,tentative,supported,retained,candidates,reading,next:applicable?coverage[0]:undefined};
}

