"""Rebuild the selected, bilingual ontology subset from pinned CC BY OBO files."""
import argparse
import hashlib
import json
import re
from pathlib import Path

from . import config
from .atlas import ATLAS
from .intake import require

SOURCES = {
    'A': ('AISM', '2026-02-14', '851ab282d76bcb20b13a94fc339d9a4d2309bb89058da2f048a7ee4af6bbab32'),
    'C': ('COLAO', '2024-06-21', 'b31e68c040b5fedc0a3bb984d4a83c9ceaf48dabf423be85d93c6dba9fcc722f')
}


def pair(zh, en):
    return {'zh-CN': zh, 'en': en}


def parse(folder, spec):
    name, date, digest = spec
    raw = (folder / (name.lower()+'.obo')).read_bytes()
    require(hashlib.sha256(raw).hexdigest() == digest, 'ontology changed')
    head, *terms = raw.decode().split('\n[Term]\n')
    require(f'data-version: releases/{date}\n' in head and
            'license https://creativecommons.org/licenses/by/4.0' in head, 'check date or rights')
    result = {}
    for term in terms:
        if not term.startswith('id: '+name+':') or 'is_obsolete: true' in term:
            continue
        lines = term.splitlines()
        key = lines[0][4:]
        definition = re.search(r'^def: "(.*?)" \[', term, re.M)
        if definition and lines[1].startswith('name: '):
            require(key not in result, key)
            result[key] = (lines[1][6:].split(' {')[0], definition[1].replace(r'\"','"').replace(r'\n',' '))
    return result


def generate(folder):
    data = {key: parse(folder, spec) for key,spec in SOURCES.items()}
    atlas = json.loads(ATLAS.read_bytes())
    atlas['traits'] = [r for r in atlas['traits'] if 'ontology' not in r]
    atlas['sources'] = {k:v for k,v in atlas['sources'].items() if not k.startswith('obo.')}
    for line in ATLAS.with_name('ontology.zh-CN.tsv').read_text(encoding='utf8').splitlines():
        abbr, zh, summary = line.split('\t')
        db, date, sha = SOURCES[abbr[0]]
        code = db + ':' + abbr[1:].zfill(7)
        label, definition = data[abbr[0]][code]
        term = code.lower().replace(':','.')
        ref = 'obo.'+term
        atlas['sources'][ref] = dict(title=f'{code} · {label} · {date} · CC BY 4.0',
            url='https://purl.obolibrary.org/obo/'+code.replace(':','_'))
        atlas['traits'].append(dict(id=term, name=pair(zh,label), aliases=[code],
            ontology=dict(id=code, version=date, sha256=sha, license='https://creativecommons.org/licenses/by/4.0/'),
            group='anatomy', scope=pair('昆虫骨骼肌肉系统','Insect skeletal and muscular system') if db=='AISM'
            else pair('鞘翅目解剖结构','Beetle anatomy'), definition=pair(summary+'。',definition),
            limit=pair('中文为编译简释。内部及细微结构通常无法从整虫照片确认。',
                       'Chinese labels and summaries are editorial. Whole-body photographs rarely resolve internal or microscopic structures.'),
            positive=pair(zh+' · '+code,label+' · '+code),
            negative=pair('未能辨清该结构的照片不能证明缺失。','An obscured view cannot establish absence.'),
            sources=[ref], grade='auxiliary', verification='source-checked',confidence='teaching'))
    return atlas


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('directory', type=Path)
    args.add_argument('--write',action='store_true')
    opts = args.parse_args()
    result = generate(opts.directory)
    if opts.write:
        ATLAS.write_bytes((json.dumps(result,ensure_ascii=False,indent=2)+'\n').encode())
    else:
        require(result == json.loads(ATLAS.read_bytes()), 'atlas drift')
    print('Atlas terms:',len(result['traits']))

