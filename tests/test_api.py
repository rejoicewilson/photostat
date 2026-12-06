from datetime import date, timedelta
from unittest.mock import patch
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from api.index import app, bounds, IST, config, remote

client = TestClient(app)


def test_ist_bounds_include_whole_end_day():
    start, end = bounds(date(2026, 12, 6), date(2026, 12, 6))
    assert start == '2026-12-06T00:00:00+05:30'
    assert end == '2026-12-07T00:00:00+05:30'


def test_reversed_dates_rejected():
    with pytest.raises(Exception) as exc:
        bounds(date(2026, 12, 7), date(2026, 12, 6))
    assert exc.value.status_code == 400


def test_staff_cannot_read_other_staff_via_query():
    own, other = str(uuid4()), str(uuid4())
    with patch('api.index.identity', return_value=('jwt', {'id': own, 'role': 'staff'})), patch('api.index.remote', return_value=[]) as remote:
        response = client.get(f'/api/entries?start=2026-12-06&end=2026-12-06&staff_id={other}')
        assert response.status_code == 200
        assert remote.call_args.kwargs['params']['staff_id'] == 'eq.' + own


def test_report_fetches_more_than_supabase_row_limit():
    with patch('api.index.identity', return_value=('jwt', {'id': str(uuid4()), 'role': 'admin'})), patch('api.index.remote', side_effect=[[{}] * 500, [{}] * 500, [{}] * 7]) as remote:
        response = client.get('/api/entries?start=2026-12-06&end=2026-12-06')
        assert len(response.json()) == 1007
        assert [c.kwargs['params']['offset'] for c in remote.call_args_list] == [0, 500, 1000]


@pytest.mark.parametrize('amount', ['0', '-1', '1.001', '10000000'])
def test_invalid_money_rejected(amount):
    response = client.post('/api/entries', json={'category_id': str(uuid4()), 'description': 'Pen', 'amount': amount, 'payment': 'Cash'})
    assert response.status_code == 422


def test_admin_cannot_create_entry():
    with patch('api.index.identity', return_value=('jwt', {'id': str(uuid4()), 'role': 'admin'})):
        response = client.post('/api/entries', json={'category_id': str(uuid4()), 'description': 'Pen', 'amount': '10', 'payment': 'Cash'})
        assert response.status_code == 403


def test_conflicting_edit_does_not_succeed():
    with patch('api.index.identity', return_value=('jwt', {'id': str(uuid4()), 'role': 'staff'})), patch('api.index.remote', return_value=[]):
        response = client.patch('/api/entries/' + str(uuid4()), json={'category_id': str(uuid4()), 'description': 'Pen', 'amount': '10', 'payment': 'Cash', 'version': 1})
        assert response.status_code == 409


def test_login_normalizes_username_and_maps_admin_email(monkeypatch):
    monkeypatch.setenv('ADMIN_RECOVERY_EMAIL', 'owner@example.com')
    with patch('api.index.remote', return_value={'access_token': 'a', 'refresh_token': 'r'}) as remote:
        response = client.post('/api/login', json={'username': 'ADMIN', 'password': 'secret'})
        assert response.status_code == 200
        assert remote.call_args.args[2]['email'] == 'owner@example.com'


def test_staff_admin_route_forbidden():
    with patch('api.index.identity', return_value=('jwt', {'id': str(uuid4()), 'role': 'staff'})):
        assert client.get('/api/staff').status_code == 403
        assert client.get('/api/activity').status_code == 403


def test_no_public_signup_endpoint():
    assert client.post('/api/signup', json={}).status_code == 404


def test_entries_require_authentication():
    assert client.get('/api/entries?start=2026-12-06&end=2026-12-06').status_code == 401


@pytest.mark.parametrize('service,token,key', [(False, None, 'sb_publishable_test'), (True, None, 'sb_secret_test'), (False, 'user-jwt', 'sb_publishable_test')])
def test_modern_keys_use_apikey_header(monkeypatch, service, token, key):
    monkeypatch.setenv('SUPABASE_URL', 'https://example.supabase.co')
    monkeypatch.setenv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test')
    monkeypatch.setenv('SUPABASE_SECRET_KEY', 'sb_secret_test')
    with patch('api.index.httpx.request') as request:
        request.return_value.is_error = False
        request.return_value.content = b'{}'
        request.return_value.json.return_value = {}
        remote('/rest/v1/profiles', service=service, token=token)
        headers = request.call_args.kwargs['headers']
        assert headers['apikey'] == key
        if token:
            assert headers['Authorization'] == 'Bearer user-jwt'
        else:
            assert 'Authorization' not in headers


def test_legacy_key_fallback(monkeypatch):
    monkeypatch.delenv('SUPABASE_PUBLISHABLE_KEY', raising=False)
    monkeypatch.delenv('SUPABASE_SECRET_KEY', raising=False)
    monkeypatch.setenv('SUPABASE_URL', 'https://example.supabase.co')
    monkeypatch.setenv('SUPABASE_ANON_KEY', 'legacy-anon')
    monkeypatch.setenv('SUPABASE_SERVICE_ROLE_KEY', 'legacy-service')
    assert config() == ['https://example.supabase.co', 'legacy-anon', 'legacy-service']
