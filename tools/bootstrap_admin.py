"""Create the single admin after running schema.sql. Password is entered privately."""
import getpass
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from api.index import remote, admin_email

if __name__ == '__main__':
    existing = remote('/rest/v1/profiles', service=True, params={'role': 'eq.admin'})
    if existing:
        sys.exit('Admin profile already exists. Use password recovery to regain access.')
    password = getpass.getpass('Admin password (minimum 10 characters): ')
    if len(password) < 10:
        sys.exit('Use at least 10 characters.')
    if password != getpass.getpass('Confirm password: '):
        sys.exit('Passwords do not match.')
    user = remote('/auth/v1/admin/users', 'POST', {'email': admin_email(), 'password': password, 'email_confirm': True}, service=True)
    try:
        remote('/rest/v1/profiles', 'POST', {'id': user['id'], 'username': 'admin', 'name': 'Administrator', 'role': 'admin'}, service=True)
    except Exception:
        remote('/auth/v1/admin/users/' + user['id'], 'DELETE', service=True)
        raise
    print('Admin created. Sign in with username: admin')
