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
        good = Mock(status_code=200)
        with patch('pipeline.harvest.time.sleep') as sleep, patch.object(client.http,'get',
                side_effect=[requests.Timeout(), good, limited]) as get:
            self.assertIs(client.get('https://example.com/terms'),good)
            self.assertTrue(any(call.args[0]>=1.5 for call in sleep.call_args_list))
            with self.assertRaises(harvest.RateLimit):
                client.get('https://example.com/terms')
            self.assertEqual(get.call_count,3)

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

