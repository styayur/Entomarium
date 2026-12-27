"""Create a local, unsigned review worksheet for the new public photographs."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
PUBLIC=ROOT/'app/public'


def read(path):
    return json.loads(path.read_bytes())


def packet(folder):
    dataset=PUBLIC/'data'
    records={m['media_id']:m for m in read(dataset/'media.json')}
    nodes={n['id']:n for n in read(dataset/'taxonomy.json')['nodes']}
    ledger=[r for path in sorted((ROOT/'docs/audit/naturalis').glob('visual-*.json')) for r in read(path)]
    expected={r['photo'] for r in read(ROOT/'data/intake/naturalis.json')}
    if len({r['photo'] for r in ledger})!=len(ledger) or {r['photo'] for r in ledger if r['decision']=='collection'}!=expected:
        raise ValueError('Incomplete or duplicated review ledger')
    rows=[]
    for item in ledger:
        if item['decision']!='collection':
            continue
        m=records['med:'+str(item['photo'])]
        t=nodes[m['taxon_id']]
        path=PUBLIC/m['files']['full_webp']
        if (item['full']!=sha256(path.read_bytes()).hexdigest() or
            item['observation']!=int(m['source_record_id']) or
            item['sha256']!=m['integrity']['sha256_original']):
            raise ValueError('Evidence drift '+m['media_id'])
        rows.append(dict(id=m['media_id'],name=m['species'],order=m['order'],family=m['family'],
            photo=os.path.relpath(path,folder).replace(os.sep,'/'),source=m['source_page_url'],
            original=m['source_original_url'],rendition=m['source_download_url'],authority=t['reference'],
            credit=m['attribution']['credit_text'],creator=m['attribution']['creator'],
            license=m['license']['url'],sex=m['sex'],stage=m['life_stage'],usage=t['authority'],
            input=item['sha256'],full=item['full']))
    return dict(manifest=sha256((dataset/'manifest.json').read_bytes()).hexdigest(),
                rows=sorted(rows,key=lambda r:(r['order'],r['family'],r['name'])))


PAGE="""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Entomarium · 新增影像复核</title>
<style>
body{margin:2rem auto;padding:0 1rem;max-width:76rem;font:16px/1.6 system-ui;color:#183a33;background:#f8f7f0}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,27rem),1fr));gap:2rem}
img{width:100%;max-height:70vh;object-fit:contain}button,input,select,textarea{font:inherit;padding:.55rem;max-width:100%;
border:1px solid #53635b;color:inherit;background:#fff;margin:.3rem 0}a{color:#005949;margin-right:1em}
textarea{display:block;box-sizing:border-box;width:100%}code{overflow-wrap:anywhere}h1,h2{font:1.6rem Georgia,serif}
</style>
<h1>Entomarium · 新增影像复核</h1>
<p>逐项检查主体、鉴定、署名、许可和来源变化。性别和虫态属于观察记录。此表只导出本次批注，不签署审批，也不会改写馆藏。关闭前请导出。</p>
<nav><button id="prev">上一张</button> <label>序号 <input type="number" min="1" value="1" id="number"></label>
<span id="count"></span> <button id="next">下一张</button> <button id="download">导出批注</button></nav>
<main><section><img id="photo"><p id="credit"></p><div id="links"></div></section>
<section><h2 id="name"></h2><p id="meta"></p><details><summary>校验值</summary><code id="hash"></code></details>
<label>复核意见 <select id="decision"><option value="">未审</option><option value="query">有疑问</option>
<option value="hold">建议隔离</option><option value="checked">已核读</option></select></label>
<label>证据、反例、限制与链接<textarea id="note" rows="6"></textarea></label><p id="status" role="status"></p></section></main>
<script>
const data=PAYLOAD;
const $=id=>document.getElementById(id), entries=new Map();
let i=0;
function show(n){
  i=Math.min(data.rows.length-1,Math.max(0,Math.floor(n)||0));
  const r=data.rows[i],edit=entries.get(r.id);
  $('number').value=i+1;$('count').textContent=' / '+data.rows.length;
  $('prev').disabled=i===0;$('next').disabled=i===data.rows.length-1;
  $('photo').src=r.photo;$('photo').alt=r.name;
  $('name').textContent=r.name+' · '+r.id;
  $('meta').textContent=[r.order,r.family,r.usage,r.stage||'虫态未注',r.sex||'性别未注'].join(' / ');
  $('credit').textContent=r.creator+' · '+r.credit;
  $('hash').textContent='large SHA-256 '+r.input+' · WebP SHA-256 '+r.full;
  $('links').replaceChildren();
  for(const [label,url] of [['观察',r.source],['来源原图',r.original],['下载规格',r.rendition],['接受名',r.authority],['许可',r.license]]){
    if(new URL(url).protocol!=='https:')throw Error('Invalid link');
    const a=document.createElement('a');a.href=url;a.textContent=label;a.target='_blank';a.rel='noopener noreferrer';$('links').append(a);
  }
  $('decision').value=edit?.decision||'';$('note').value=edit?.note||'';
}
function save(){
  const r=data.rows[i],decision=$('decision').value,note=$('note').value;
  if(note||decision)entries.set(r.id,{media:r.id,source:r.source,full:r.full,decision,note});
  else entries.delete(r.id);
  $('status').textContent='已批注 '+entries.size+' 项';
}
$('prev').onclick=()=>show(i-1);$('next').onclick=()=>show(i+1);$('number').max=data.rows.length;
$('number').onchange=()=>show(Number($('number').value)-1);
$('decision').onchange=save;$('note').oninput=save;
$('download').onclick=()=>{
 const log={unsigned:true,manifest:data.manifest,notes:[...entries.values()]};
 const a=document.createElement('a');a.download='naturalis-notes.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(log,null,2)],{type:'application/json'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
show(0);
</script></html>"""


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('output',type=Path)
    target=ap.parse_args().output.resolve()
    target.parent.mkdir(parents=True,exist_ok=True)
    content=json.dumps(packet(target.parent),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    target.write_bytes(PAGE.replace('PAYLOAD',content).encode())
