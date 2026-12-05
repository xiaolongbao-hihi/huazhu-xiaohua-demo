"""Schema and cross-record validation for the synthetic member dataset."""
import json
from datetime import date, datetime
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[1]
schema = json.loads((ROOT/'data/member-data.schema.json').read_text())
validator = Draft202012Validator(schema, format_checker=FormatChecker())
profiles = json.loads((ROOT/'data/members.json').read_text())
ledger = json.loads((ROOT/'data/member-events.json').read_text())
for document in (profiles, ledger):
    validator.validate(document)
assert profiles['meta'] == ledger['meta']
members = {m['member_id']: m for m in profiles['members']}
events = ledger['events']
assert len(members) == len(profiles['members'])
assert len({e['event_id'] for e in events}) == len(events)
assert events == sorted(events, key=lambda e:(e['occurred_at'],e['event_id']))
snapshot = datetime.fromisoformat(profiles['meta']['snapshot_at'])
orders, seen_registration, issues = {}, set(), {}
consents = {mid:dict(personalization='unknown',marketing='unknown') for mid in members}
preferences = {mid:dict(cities=None,brands=None,travel_purpose=None,budget_range=None) for mid in members}
for e in events:
    mid, kind, d = e['member_id'], e['event_type'], e['details']
    assert mid in members
    when = datetime.fromisoformat(e['occurred_at'])
    assert when <= snapshot
    assert when.date() >= date.fromisoformat(members[mid]['registered_on'])
    if kind == 'member_registered':
        assert mid not in seen_registration
        seen_registration.add(mid)
    else:
        assert mid in seen_registration
    if kind == 'consent_changed': consents[mid][d['purpose']] = d['status']
    if kind == 'preference_declared': preferences[mid] = d
    if kind in ('stay_booked', 'stay_completed'):
        start, end = date.fromisoformat(d['check_in']), date.fromisoformat(d['check_out'])
        assert (end-start).days == d['nights'] > 0
        oid = d['order_id']
        if kind == 'stay_booked':
            assert oid not in orders
            assert when.date() <= start
            orders[oid] = dict(member=mid, state='booked', details=d)
        else:
            assert oid in orders and orders[oid]['member'] == mid and orders[oid]['state'] == 'booked'
            assert d == orders[oid]['details'] and end <= when.date()
            orders[oid]['state'] = 'completed'
    if kind == 'booking_cancelled':
        order=orders[d['order_id']]
        assert order['member']==mid and order['state']=='booked'
        order['state']='cancelled'
    if kind == 'service_issue_opened':
        assert d['status']=='open' and d['issue_id'] not in issues
        issues[d['issue_id']]=mid
    if kind == 'service_issue_resolved':
        assert d['status']=='resolved' and issues.pop(d['issue_id'])==mid
assert seen_registration == set(members)
for mid, m in members.items():
    assert consents[mid] == m['consent']
    assert preferences[mid] == m['declared_preferences']
    assert m['snapshot_at'] == profiles['meta']['snapshot_at']
    for pref in [m['declared_preferences']] + [e['details'] for e in events if e['member_id']==mid and e['event_type']=='preference_declared']:
        budget = pref['budget_range']
        if budget is not None:
            assert budget['min'] <= budget['max'], 'budget minimum exceeds maximum'
print(f'PASS: 2 schema documents; {len(members)} members; {len(events)} events; identity, dates, order lifecycle, consent and preference consistency')
