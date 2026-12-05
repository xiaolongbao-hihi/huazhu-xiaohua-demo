"""Integrity and evidence checks for the Member 2 catalogue; not official verification."""
import hashlib
import json
import re
import unittest
from datetime import date
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
PROJECT=ROOT.parent
D=json.loads((ROOT/'data/member2-catalogue.json').read_text())
EX=json.loads((PROJECT/'output/hotel-brand-data/成员2资料原文索引.json').read_text())

class CatalogueTests(unittest.TestCase):
    def test_unique_identifiers_and_foreign_keys(self):
        for group,key in [('brands','brand_id'),('hotels','hotel_id'),('price_observations','price_id'),('conflicts','conflict_id')]:
            self.assertEqual(len(D[group]),len({r[key] for r in D[group]}))
        brands={b['brand_id'] for b in D['brands']};hotels={h['hotel_id'] for h in D['hotels']}
        self.assertTrue(all(h['brand_id'] in brands for h in D['hotels']))
        self.assertTrue(all(p['hotel_id'] in hotels for p in D['price_observations']))

    def test_source_bytes_are_current(self):
        for s in D['sources']:
            self.assertEqual(hashlib.sha256((PROJECT/s['source_file']).read_bytes()).hexdigest(),s['sha256'])

    def test_all_locators_resolve_to_exact_quotes(self):
        refs=[]
        def walk(v):
            if isinstance(v,dict):
                if 'source_quote' in v:refs.append(v)
                for x in v.values():walk(x)
            elif isinstance(v,list):
                for x in v:walk(x)
        walk(D)
        self.assertGreater(len(refs),30)
        for r in refs:
            m=re.search(r'body block (\d+)',r['source_locator'])
            b=next(b for b in EX['extracts'][r['doc_id']] if b['block_index']==int(m[1]))
            row=re.search(r'/ row (\d+)',r['source_locator'])
            col=re.search(r'/ column (\d+)',r['source_locator'])
            quote=b['text'] if not row else ' | '.join(b['rows'][int(row[1])-1])
            if col:quote=b['rows'][int(row[1])-1][int(col[1])-1]
            self.assertEqual(quote,r['source_quote'])

    def test_brand_names_and_positioning_are_sourced(self):
        self.assertEqual(len(D['brands']),19)
        for b in D['brands']:
            self.assertIn(b['brand_name'],b['source_refs'][0]['source_quote'])
            self.assertEqual(b['positioning_status'],'team_interpretation')
            self.assertIsNone(b['facilities'])
            self.assertIsNone(b['collected_at'])

    def test_only_identifiable_samples_are_in_directory(self):
        self.assertEqual(len(D['hotels']),4)
        for h in D['hotels']:
            self.assertIsNone(h['official_property_id'])
            self.assertIsNone(h['source_url'])
            self.assertIsNone(h['current_availability'])
            self.assertIsNone(h['executable_cancellation_policy'])

    def test_historical_prices_keep_query_conditions(self):
        for p in D['price_observations']:
            c=p['query_conditions']
            self.assertEqual(p['data_mode'],'historical_observation')
            self.assertEqual(p['observed_at'],'2026-11-29')
            self.assertEqual((date.fromisoformat(c['check_out'])-date.fromisoformat(c['check_in'])).days,c['nights'])
            self.assertEqual(c['adults'],1);self.assertEqual(c['membership_tier'],'星会员')
            self.assertEqual(c['city'],'深圳');self.assertEqual(c['district'],'福田')
            self.assertEqual(c['budget_max'],350)
            self.assertIsNone(c['rooms']);self.assertIsNone(c['room_type']);self.assertIsNone(p['price_unit'])
            self.assertIsNone(c['budget_unit'])
            self.assertIn(str(p['amount']),p['source_refs'][0]['source_quote'])

    def test_prices_not_assigned_to_unidentified_properties(self):
        self.assertEqual(len(D['price_observations']),5)
        self.assertEqual({p['hotel_id'] for p in D['price_observations']},{'hist-huaqiangbei','hist-huazhong'})
        self.assertNotIn(297,[p['amount'] for p in D['price_observations']])

    def test_raw_precision_differences_not_silently_collapsed(self):
        amounts={p['amount'] for p in D['price_observations'] if p['hotel_id']=='hist-huaqiangbei'}
        self.assertEqual(amounts,{362,369,361.62})
        self.assertTrue(any(c['topic']=='display_price_precision' for c in D['conflicts']))

    def test_legacy_locations_stay_in_difference_log(self):
        conflict=[c for c in D['conflicts'] if c['topic']=='sample_location']
        self.assertEqual(len(conflict),2)
        for c in conflict:
            self.assertEqual(c['status'],'unresolved_sample_identity')
            self.assertEqual(c['old_source']['doc_id'],'M2-OLD')
        for h in D['hotels']:
            if h['hotel_id'].startswith('m2-sample'):
                self.assertIsNone(h['district']);self.assertIsNone(h['full_property_name'])
                self.assertIn('outside Futian',h['location_description'])

    def test_facilities_are_property_specific(self):
        h={x['hotel_id']:x for x in D['hotels']}
        self.assertIsNone(h['hist-huazhong']['facilities'])
        self.assertIn('自助洗衣',h['hist-huaqiangbei']['facilities'])
        self.assertIn('免费橙汁',h['m2-sample-orange-shanglilang']['facilities'])
        self.assertNotIn('会员免费早餐',h['m2-sample-ji-hehua']['facilities'])

    def test_original_evidence_never_claimed_verified(self):
        for group in ['brands','hotels','price_observations','sources']:
            self.assertTrue(all(x['verification_status']=='team_summary_pending_original' for x in D[group]))
        self.assertTrue(all(s['original_screenshots_verified'] is False for s in D['sources']))

    def test_reported_result_counts_not_filled_with_invented_hotels(self):
        r=D['search_observations'][0]
        self.assertEqual(r['result_count_reported'],4)
        self.assertEqual(r['within_budget_count_reported'],3)
        self.assertEqual(len(r['identifiable_priced_hotel_ids']),2)

if __name__=='__main__':unittest.main(verbosity=2)
