"""Regression coverage for restart boundaries, rights, holdouts and the new codec."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch, Mock

import imagecodecs
import numpy as np
import requests

from pipeline import admit, atlas, harvest, rescreen
from pipeline.validation import quality


class BatchTests(unittest.TestCase):
    def test_concurrent_downloads_share_one_checked_cache_entry(self):
        from concurrent.futures import ThreadPoolExecutor
        from threading import Barrier
        from contextlib import closing
        import sqlite3
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            with closing(harvest.connect(root)) as db:
                db.executemany('INSERT INTO jobs(pid) VALUES(?)',[(p,) for p in range(1,6)])
                db.commit()
            barrier=Barrier(5)
            def download(pid):
                client=Mock()
                client.get.side_effect=lambda url: (barrier.wait(10),Mock(content=b'cache-body'))[1]
                with closing(sqlite3.connect(root/'jobs.sqlite')) as worker:
                    return harvest.download(worker,client,dict(photo=pid),root=root)
            with ThreadPoolExecutor(max_workers=5) as pool:
                self.assertEqual(list(pool.map(download,range(1,6))),[b'cache-body']*5)
            self.assertEqual([p.name for p in (root/'sha256').iterdir()],[quality.sha256_bytes(b'cache-body')])

    def test_stage_discovery_is_scoped_to_cited_cycles(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(harvest,'ROOT',Path(tmp)):
            cycles=harvest.read(harvest.config.ROOT/'app/public/data/ecology.json')['ontogeny']['cycles']
            c=next(c for c in cycles if c['scientific_name']=='Aedes albopictus')
            profile=dict(taxon=c['taxon_id'],order='Diptera',cycleSource=c['id'],
                         missingDocumentedStages=['larva'],gaps=[])
            path=Path(tmp)/'coverage.json'
            path.write_text(json.dumps({'priorities':[profile]}))
            self.assertEqual(harvest.discovery_targets(True),[(47822,62984,6)])
            profile['missingDocumentedStages']=['nymph']
            path.write_text(json.dumps({'priorities':[profile]}))
            with self.assertRaisesRegex(ValueError,'unbound stage'):
                harvest.discovery_targets(True)

    def test_wrong_stage_returned_by_api_stays_out_of_queue(self):
        obs=dict(id=1,taxon=dict(rank='species'),license_code='cc0',photos=[dict(id=2)])
        with patch.object(harvest.intake,'credit'),patch.object(harvest.intake,'project_photo',
                return_value=dict(taxon=62984,order=47822,stage=2)):
            self.assertEqual(harvest.enqueue(None,obs,47822,'url',set(),set(),(62984,6)),
                             'stage_or_species_mismatch')

    def test_supplement_prioritises_documented_gaps_and_isolates_synonyms(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(harvest,'ROOT',Path(tmp)):
            db=harvest.connect(Path(tmp))
            reference={'taxon':'inat:48484','priority':10,'sex':[],'gaps':[],
                       'missingDocumentedStages':['egg']}
            (Path(tmp)/'coverage.json').write_text(json.dumps({'priorities':[reference]}))
            selected=harvest.read(harvest.config.DATA/'review/identification-v1.json')['cases'][0]
            for pid,oid,name,stage in [(1,1,'Harmonia axyridis',2),(2,2,'Harmonia axyridis',7),
                                       (3,3,'Labidura truncata',7),(4,selected['observation'],'Harmonia axyridis',7),
                                       (selected['photo'],5,'Harmonia axyridis',7)]:
                item=dict(photo=pid,observation=oid,name=name,taxon=48484,order=47208,stage=stage,sex=None)
                db.execute("INSERT INTO jobs(pid,oid,payload) VALUES(?,?,?)",(pid,oid,json.dumps(item)))
            result=harvest.plan(db,10,10,True,staged=[])
            self.assertEqual([p['photo'] for p in result],[2,1])
            db.execute("UPDATE jobs SET state='retry', attempts=1 WHERE pid IN (1,3,4)")
            result=harvest.plan(db,10,10,True,staged=[],retry_only=True)
            self.assertEqual([p['photo'] for p in result],[1])
            db.close()

    def test_approved_staging_files_are_no_longer_opened(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(harvest,'REVIEW',Path(tmp)):
            (Path(tmp)/'candidate-123.json').write_text('no longer needed')
            (Path(tmp)/'candidate-12.json').write_text('{"photo":{"photo":12}}')
            self.assertEqual(harvest.pending_reviews([{'photo':123}]),[{'photo':{'photo':12}}])

    def test_withdrawal_isolated_to_requested_ids(self):
        api=Mock()
        api.get.return_value.json.return_value={'results':[{'id':3}]}
        self.assertEqual(harvest.project_batch(api,'taxa',[2,3,3]),{3:{'id':3}})
        with self.assertRaisesRegex(ValueError,'unrequested'):
            harvest.project_batch(api,'observations',[1,2])
        with self.assertRaisesRegex(ValueError,'batch scope'):
            harvest.project_batch(api,'observations',range(26))

    def test_limited_hosts_and_retry(self):
        client = harvest.Client()
        limited = Mock(status_code=429, headers={'Retry-After':'120'})
        good = Mock(status_code=200,headers={})
        good.iter_content.return_value=[b'{}']
        with patch('pipeline.harvest.time.sleep') as sleep, patch.object(client.http,'get',
                side_effect=[requests.Timeout(), good, limited]) as get:
            self.assertIs(client.get('https://example.com/terms'),good)
            self.assertTrue(any(call.args[0]>=1.5 for call in sleep.call_args_list))
            with self.assertRaises(harvest.RateLimit):
                client.get('https://example.com/terms')
            self.assertEqual(get.call_count,3)
            good.close.assert_called_once()
            limited.close.assert_called_once()

    def test_oversized_downloads_never_enter_cache(self):
        for headers in ({'Content-Length':'16000001'},{},{'Content-Length':'3'}):
            response=Mock(status_code=200,headers=headers)
            response.iter_content.return_value=[b'a'*8_000_001]*2
            api=harvest.Client()
            with patch.object(api.http,'get',return_value=response),self.assertRaisesRegex(ValueError,'large'):
                api.get(harvest.inat.photo_size_url(1234))
            response.close.assert_called_once()

    def test_resume_content_addressed_download(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(harvest,'ROOT',Path(folder)):
            db=harvest.connect(Path(folder))
            p={'photo':1234}
            db.execute("INSERT INTO jobs(pid,oid) VALUES(1234,1)")
            db.commit()
            client=Mock()
            client.get.return_value.content=b'jpeg input'
            first=harvest.download(db,client,p)
            db.close()
            db=harvest.connect(Path(folder))
            self.assertEqual(harvest.download(db,client,p),first)
            self.assertEqual(client.get.call_count,1)
            (Path(folder)/'sha256'/quality.sha256_bytes(first)).write_bytes(b'interrupted')
            self.assertEqual(harvest.download(db,client,p),first)
            self.assertEqual(client.get.call_count,2)
            db.close()

    def test_pause_on_repeated_outage_and_reset_after_success(self):
        api=harvest.Client()
        registry=harvest.Client(api.stop)
        good=Mock(status_code=200,headers={})
        good.iter_content.return_value=[b'{}']
        fail=requests.exceptions.SSLError('handshake')
        with patch('pipeline.harvest.config.MAX_RETRIES',0), patch('pipeline.harvest.time.sleep'), \
                patch.object(api.http,'get',side_effect=[fail,good,fail,fail]) as get:
            url='https://example.com/terms'
            with self.assertRaises(requests.exceptions.SSLError):
                api.get(url)
            self.assertIs(api.get(url),good)
            for paused in (False,True):
                with self.assertRaises(requests.exceptions.SSLError):
                    api.get(url)
                self.assertEqual(api.stop.is_set(),paused)
            with self.assertRaises(harvest.SourceUnavailable):
                registry.get('https://example.org/taxa')
            self.assertEqual(get.call_count,4)

    def test_review_replay_and_tamper(self):
        ledger=json.loads(Path('docs/audit/naturalis/visual-4.json').read_bytes())
        self.assertEqual(admit.prepare(ledger),[])
        selected=next(item for item in ledger if item['decision']=='collection')
        with self.assertRaises(ValueError):
            admit.prepare([{**selected,'sha256':'0'*64}])
        for key in ('observation','taxon','full','thumb','review'):
            with self.subTest(key=key), self.assertRaises(ValueError):
                admit.prepare([{**selected,key:None}])

    def test_duplicate_rejected_before_derivation(self):
        pixels=np.full((720,920,3),127,dtype=np.uint8)
        data=imagecodecs.jpeg8_encode(pixels)
        p=dict(photo=1,observation=2,rank='species',grade='research',disagreements=0,
               license='cc0',observation_license='cc0',observer='observer',credit='no rights reserved')
        with tempfile.TemporaryDirectory() as tmp,patch.object(quality,'to_webp_bytes') as webp:
            with self.assertRaisesRegex(ValueError,'near_duplicate'):
                harvest.encode(p,data,'timestamp',Path(tmp),exclude_hashes=[quality.phash(quality.decode(data))])
            webp.assert_not_called()
            self.assertEqual(list(Path(tmp).iterdir()),[])

    def test_sensitive_records_fail_closed(self):
        for data in [{'geoprivacy':'obscured'}, {'mappable':False}, {'taxon':{}}]:
            row=rescreen.project(dict({'obscured':False,'mappable':True,'geoprivacy':None,
                'taxon_geoprivacy':None, 'taxon':{'threatened':False}}, **data),[])
            self.assertTrue(row['withheld'])
            self.assertIsNone(row['month'])
            self.assertIsNone(row['continent'])
        self.assertIn('protection_unknown',rescreen.blocks({'flag_counts':{'unresolved':0}}))

    def test_ontology_binding(self):
        a=atlas.load_atlas()
        a['traits'][-1]['ontology']['id']='AISM:0000000'
        with self.assertRaisesRegex(ValueError,'ontology provenance'):
            atlas.validate_atlas(a,[])

    def test_codec_and_dimensions(self):
        self.assertIsNone(quality.decode(b'not an image'))
        self.assertIsNone(quality.decode(b'\xff\xd8\xff\xd9'))
        for w,h in [(1024,500),(500,1024)]:
            pixels=np.zeros((h,w,3),dtype=np.uint8)
            pixels[:h//2,:,0]=255
            img=quality.decode(imagecodecs.jpeg8_encode(pixels))
            self.assertEqual(img.size,(w,h))
            self.assertTrue(quality.dimension_ok(img))
            encoded=quality.to_webp_bytes(img,420,78)
            thumb=imagecodecs.webp_decode(encoded)
            self.assertEqual(thumb.shape[:2],(round(h*420/1024),round(w*420/1024)))
            self.assertGreater(thumb[0,0,0],240)
            self.assertLess(thumb[-1,-1,0],15)
            self.assertEqual(len(quality.phash(img)),16)

