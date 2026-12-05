import hashlib
import json
import unittest
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from jsonschema import Draft202012Validator, FormatChecker, ValidationError

ROOT=Path(__file__).resolve().parents[1]
def load(name):return json.loads((ROOT/'data'/name).read_text())
D=load('interaction-events.json');EVENTS=D['events'];LEDGER=load('member-events.json')
VALIDATOR=Draft202012Validator(load('interaction-events.schema.json'),format_checker=FormatChecker())

class InteractionTests(unittest.TestCase):
    def test_schema(self):VALIDATOR.validate(D)
    def test_unique_ids_and_existing_members(self):
        self.assertEqual(len(EVENTS),len({e['event_id'] for e in EVENTS}))
        members={m['member_id'] for m in load('members.json')['members']}
        self.assertEqual({e['member_id'] for e in EVENTS},members)
    def test_dates_sort_and_snapshot(self):
        self.assertEqual(EVENTS,sorted(EVENTS,key=lambda e:(e['occurred_at'],e['event_id'])))
        registered={m['member_id']:m['registered_on'] for m in load('members.json')['members']}
        for e in EVENTS:
            when=datetime.fromisoformat(e['occurred_at'])
            self.assertEqual(e['event_date'],when.astimezone(ZoneInfo('Asia/Shanghai')).date().isoformat())
            self.assertLessEqual(when,datetime.fromisoformat(D['meta']['snapshot_at']))
            self.assertGreaterEqual(e['event_date'],registered[e['member_id']])
    def test_every_source_pointer_and_hash_resolves(self):
        for e in EVENTS:
            ref=e['source_ref'];p=ROOT/ref['source_file']
            self.assertEqual(hashlib.sha256(p.read_bytes()).hexdigest(),ref['sha256'])
            original=json.loads(p.read_text())['events'][int(ref['json_pointer'].split('/')[-1])]
            self.assertEqual(original['event_id'],e['event_id']);self.assertEqual(ref['source_event_id'],e['event_id'])
            self.assertEqual(original['member_id'],e['member_id'])
            self.assertEqual(original['event_type'],e['event_type'])
    def test_ledger_ids_and_context_retained(self):
        projection=[e for e in EVENTS if e['source_tag']=='simulated_member_ledger']
        self.assertEqual(len(projection),71)
        original={e['event_id']:e for e in LEDGER['events']}
        self.assertEqual({e['event_id'] for e in projection},set(original))
        for e in projection:self.assertEqual(e['context'],original[e['event_id']]['details'])
    def test_eight_new_cases(self):
        new=[e for e in EVENTS if e['source_tag']=='simulated_interaction_fixture']
        self.assertEqual(len(new),8);self.assertEqual(len(EVENTS),79)
        self.assertEqual({e['event_type'] for e in new},{'hotel_viewed','stay_feedback','marketing_feedback','benefit_question'})
    def test_spending_completed_once_not_booking_or_cancellation(self):
        original=[e for e in LEDGER['events'] if e['event_type']=='stay_completed']
        paid=[e for e in EVENTS if e['simulated_consumption'] is not None]
        self.assertEqual(len(paid),len(original))
        self.assertEqual(sum(e['simulated_consumption']['amount'] for e in paid),sum(e['details']['amount_paid_cny'] for e in original))
        self.assertEqual(len({e['context']['order_id'] for e in paid}),len(paid))
        self.assertTrue(all(e['event_type']=='stay_completed' for e in paid))
    def test_unknown_brand_and_rating_remain_null(self):
        ix={e['event_id']:e for e in EVENTS}
        self.assertIsNone(ix['IX-003']['brand']);self.assertIsNone(ix['IX-006']['brand'])
        self.assertTrue(all(e['feedback'] is None or e['feedback']['rating'] is None for e in EVENTS))
        self.assertTrue(all(e['brand'] is None for e in EVENTS if e['event_type']=='consent_changed'))
    def test_feedback_is_literal_not_policy_or_sentiment(self):
        for e in EVENTS:
            if e['feedback']:
                self.assertEqual(e['feedback']['text'],e['context']['user_statement'])
                self.assertNotIn('sentiment',e['feedback'])
    def test_stay_feedback_joins_same_member_prior_completed_stay(self):
        byid={e['event_id']:e for e in EVENTS}
        for e in EVENTS:
            if e['event_type']=='stay_feedback':
                s=byid[e['context']['related_event_id']]
                self.assertEqual(s['member_id'],e['member_id']);self.assertEqual(s['event_type'],'stay_completed')
                self.assertLessEqual(s['occurred_at'],e['occurred_at'])
                self.assertEqual(e['brand'],s['brand']);self.assertEqual(e['context']['related_order_id'],s['context']['order_id'])
    def test_new_cases_do_not_change_consent_or_stay_history(self):
        new=[e for e in EVENTS if e['source_tag']=='simulated_interaction_fixture']
        self.assertFalse(any(e['event_type'] in ['consent_changed','stay_completed','stay_booked'] for e in new))
        self.assertFalse(next(e for e in new if e['event_type']=='marketing_feedback')['context']['delivery_or_exposure_recorded'])
        one=[e for e in EVENTS if e['member_id']=='SIM-M001' and e['event_type']=='stay_completed']
        self.assertEqual((datetime.fromisoformat(D['meta']['snapshot_at']).date()-datetime.fromisoformat(max(e['context']['check_out'] for e in one)).date()).days,120)
    def test_all_records_are_simulated(self):
        for e in EVENTS:
            self.assertEqual(e['data_mode'],'simulated');self.assertIs(e['is_simulated'],True)
            self.assertIn(e['source_tag'],['simulated_member_ledger','simulated_interaction_fixture'])
    def test_schema_rejects_consumption_on_browsing(self):
        bad=json.loads(json.dumps(D));e=next(e for e in bad['events'] if e['event_type']=='hotel_viewed')
        e['simulated_consumption']={'amount':100,'currency':'CNY','basis':'completed_stay_total'}
        with self.assertRaises(ValidationError):VALIDATOR.validate(bad)

if __name__=='__main__':unittest.main(verbosity=2)
