"""Extract auditable section commitments. Only curated encodings reach the UI."""
import argparse
import hashlib
import html
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET

from . import harvest

CACHE = Path('data/cache/scope')
OUTPUT = Path('data/morphology/family-evidence.json')
BASE = 'https://genent.cals.ncsu.edu/insect-identification/'
TREATMENT = 'https://tb.plazi.org/GgServer/xml/8C4CE845A6DEE6FDFD1600A70D5BC71B'


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def section(raw):
    text = re.sub(r'<(script|style).*?</\1>', '', raw.decode(), flags=re.S)
    text = ' '.join(html.unescape(re.sub('<[^>]+>', ' ', text)).split())
    match = re.search(r'Spot ID Key Characters:\s*(.*?)\s*(?:Return To:|General Entomology NC State University)', text)
    if not match or not match[1]:
        raise ValueError('Missing spot ID section')
    return match[1]


def treatments(raw):
    if len(raw)>4000000 or b'<!' in raw or b'\0' in raw:
        raise ValueError('Unexpected XML')
    doc = ET.fromstring(raw)
    sections = []
    for node in doc.iter('subSubSection'):
        text = ' '.join(' '.join(node.itertext()).split())
        flags = dict(diagnosis='diagnosis|diagnostic', comparison='similar|differ|distinguish|compare',
                     variation='variab|variation|varies', sexStage='male|female|worker|queen|larva',
                     geography='distribution|locality|range', exception='except|rarely|sometimes',
                     material='holotype|paratype|specimen', illustration=r'fig\.|plate',
                     character='mandible|scape|antenna|head|wing|petiole')
        sections.append(dict(section=node.get('id'),page=node.get('pageNumber'),kind=node.get('type'),
                             sha256=digest(text),signals=[k for k,v in flags.items() if re.search(v,text,re.I)],
                             names=sorted({n.get('genus') for n in node.iter('taxonomicName') if n.get('genus')}),
                             objects=[n.get('id') for n in node.iter() if n.tag in
                                      ('materialsCitation','figureCitation','figure','table','treatmentCitation')]))
    return dict(source=TREATMENT,doi=doc.get('ID-DOI'),title=doc.get('masterDocTitle'),taxon=doc.get('docTitle'),
                status='unreviewed section locators only',sections=sections)


def verify(rows, online=False):
    known, urls = set(), set()
    client = harvest.Client()
    for row in rows:
        name = row['family']
        url = BASE+'order-'+('hemiptera-suborder-heteroptera' if row['order']=='Hemiptera' else row['order'].lower())+'/family-'+name.lower()+'/'
        if (not re.fullmatch('[A-Z][a-z]+idae',name) or name in known or url in urls or row['url']!=url
                or len(set(row['checks']))!=len(row['checks']) or len(row['checks'])<2):
            raise ValueError(name)
        known.add(name)
        urls.add(url)
        path = CACHE/'nc'/('family-'+name.lower())
        raw = client.get(url).content if online else path.read_bytes()
        if digest(section(raw))!=row['sectionSHA256']:
            raise ValueError('Review source drift '+name)


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--online',action='store_true')
    parser.add_argument('--treatment',action='store_true')
    args = parser.parse_args()
    if args.treatment:
        print(json.dumps(treatments(harvest.Client().get(TREATMENT).content),indent=2))
    else:
        verify(harvest.read(OUTPUT)['profiles'],args.online)

