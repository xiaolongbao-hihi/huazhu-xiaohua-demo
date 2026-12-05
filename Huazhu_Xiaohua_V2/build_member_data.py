"""Reproducible classroom fixtures. Does not read or change real member records."""
import json
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SNAPSHOT = date(2026, 12, 3)
STAMP = '2026-12-03T12:00:00+08:00'
VERSION = 'member-demo-1.1.0'

def day(offset):
    return (SNAPSHOT + timedelta(days=offset)).isoformat()

members, events = [], []

def event(mid, kind, offset, details):
    eid = f'EV-{len(events)+1:04d}'
    events.append(dict(event_id=eid, member_id=mid, event_type=kind,
                       occurred_at=day(offset)+'T10:00:00+08:00', details=details,
                       is_simulated=True, source='classroom_fixture', version=VERSION))
    return eid

def member(number, scenario, tier, personal='granted', marketing='granted', registered=-400):
    mid = f'SIM-M{number:03d}'
    members.append(dict(member_id=mid, display_name=f'模拟会员{number:02d}',
        scenario=scenario, membership_tier=tier, points_balance=None,
        registered_on=day(registered), snapshot_at=STAMP, timezone='Asia/Shanghai',
        consent=dict(personalization=personal, marketing=marketing),
        declared_preferences=dict(cities=None, brands=None, travel_purpose=None, budget_range=None),
        is_simulated=True, source='classroom_fixture', version=VERSION))
    event(mid, 'member_registered', registered, {})
    for purpose, status in [('personalization', personal), ('marketing', marketing)]:
        if status != 'unknown':
            event(mid, 'consent_changed', registered, dict(purpose=purpose, status=status))
    return mid

def stay(mid, checkout, city='上海', brand='全季', purpose='business', nights=1):
    order = f'SIM-ORDER-{len(events)+1:04d}'
    details = dict(order_id=order, city=city, brand=brand, property_id=None,
        check_in=day(checkout-nights), check_out=day(checkout), nights=nights,
        travel_purpose=purpose, booking_channel='simulated_app',
        amount_paid_cny=360*nights, price_mode='simulated')
    event(mid, 'stay_booked', checkout-nights-7, details)
    event(mid, 'stay_completed', checkout, details)

m = member(1, '过去活跃；120天无已完成入住；上海商务及全季偏好', '金会员')
for d in [-165, -150, -135, -120]: stay(m, d)
m = member(2, '近期活跃的商务会员', '铂金会员')
for d in [-70, -35, -7]: stay(m, d, city='深圳', brand='桔子')
m = member(3, '新注册；无入住；偏好未知', None, registered=-3)
m = member(4, '休闲出游；用户明确偏好优先于历史', '银会员')
for d in [-90, -30]: stay(m, d, city='杭州', purpose='leisure', nights=2)
pref = dict(cities=['成都'], brands=['桔子'], travel_purpose='leisure', budget_range=dict(min=350, max=500, currency='CNY', unit='per_room_night'))
members[-1]['declared_preferences'] = pref
event(m, 'preference_declared', -5, pref)
m = member(5, '120天无入住；明确拒绝营销', '金会员', marketing='denied')
for d in [-165, -150, -135, -120]: stay(m, d)
m = member(6, '授权未知；不得视为已同意', None, personal='unknown', marketing='unknown')
stay(m, -130, city='广州', brand='汉庭')
m = member(7, '120天无已完成入住；但已有未来订单', '金会员')
for d in [-165, -150, -135, -120]: stay(m, d)
event(m, 'stay_booked', -2, dict(order_id='SIM-FUTURE-001', city='上海', brand='全季',
    property_id=None, check_in=day(10), check_out=day(12), nights=2,
    travel_purpose='business', booking_channel='simulated_app',
    amount_paid_cny=None, price_mode='simulated'))
m = member(8, '存在未解决服务问题；已撤回营销授权', '金会员')
stay(m, -10)
event(m, 'service_issue_opened', -8, dict(issue_id='SIM-ISSUE-001',
    category='benefit_dispute', user_statement='用户称早餐权益被拒，等待核查', status='open'))
event(m, 'consent_changed', -2, dict(purpose='marketing', status='withdrawn'))
members[-1]['consent']['marketing'] = 'withdrawn'
# A cancelled booking must never become a completed stay or a future active booking.
event(m, 'stay_booked', -6, dict(order_id='SIM-CANCEL-001', city='北京', brand='汉庭',
    property_id=None, check_in=day(20), check_out=day(21), nights=1,
    travel_purpose='business', booking_channel='simulated_app',
    amount_paid_cny=None, price_mode='simulated'))
event(m, 'booking_cancelled', -4, dict(order_id='SIM-CANCEL-001', reason='用户取消（模拟）'))

# Explicitly declared classroom preferences, not inferred from spend or membership tier.
# Append new events to preserve existing event IDs across this version change.
for number, low, high in [(1,300,450), (2,400,650), (5,300,450), (7,300,450), (8,250,400)]:
    profile = members[number-1]
    pref = dict(profile['declared_preferences'])
    pref['budget_range'] = dict(min=low, max=high, currency='CNY', unit='per_room_night')
    profile['declared_preferences'] = pref
    event(profile['member_id'], 'preference_declared', -3, pref)

meta = dict(version=VERSION, snapshot_at=STAMP, timezone='Asia/Shanghai',
    data_mode='simulated', description='完全虚构的课堂数据；不代表华住真实会员、房价或营销规则')
events.sort(key=lambda x: (x['occurred_at'], x['event_id']))
for name, key, data in [('members.json','members',members), ('member-events.json','events',events)]:
    (ROOT/'data'/name).write_text(json.dumps(dict(meta=meta, **{key:data}), ensure_ascii=False, indent=2)+'\n')
print(f'Generated {len(members)} simulated members and {len(events)} events; snapshot {STAMP}')
