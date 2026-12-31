"""Uses temporary ledgers and an ephemeral test key, never production data."""
import base64
import os
import time
import sys
import tempfile
import socket
import sqlite3
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from arrivals import Ledger, authorized, answer, MESSAGE, VISIT_WINDOW
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

secret=Ed25519PrivateKey.generate()
pub=secret.public_key()
def query(key,prefix=MESSAGE,delta=0):
    proof=str(int(time.time())+delta).encode()+b'.'+os.urandom(16).hex().encode()
    sign=secret.sign(prefix+proof+b'\n'+key)
    return b'POST /v1/arrivals HTTP/1.1\r\nX-Yuss-Arrival: '+key+b'\r\nX-Yuss-Proof: '+proof+b'.'+base64.b64encode(sign)+b'\r\n\r\n'

with tempfile.TemporaryDirectory() as folder:
    f=os.path.join(folder,'counter.sqlite')
    key=b'3'*64
    request=query(key)
    assert authorized(request,pub)==key
    assert authorized(query(key,delta=-60),pub) is None
    assert authorized(query(key,prefix=b'other'),pub) is None
    assert authorized(request.replace(key,b'2'*64),pub) is None
    assert authorized(query(b'total'),pub)==b'total'
    assert authorized(query(b'arbitrary'),pub) is None
    a=Ledger(f)
    assert a.visit(b'total')=={'total':0,'sessions':0}
    for _ in range(3):
        x,y=socket.socketpair()
        with x,y:
            x.sendall(request)
            answer(y,a,pub)
            assert x.recv(1024).endswith(b'{"number":1,"total":1,"sessions":1}')
    for i in range(2,102):
        d=os.urandom(32).hex().encode()
        assert a.visit(d)=={'total':i,'number':i,'sessions':i}
        assert a.visit(key)=={'total':i,'number':1,'sessions':i}
    a.db.close()
    b=Ledger(f)
    assert b.visit(key)=={'total':101,'number':1,'sessions':101}
    assert b.visit(b'total')=={'total':101,'sessions':101}
    b.db.close()

    # Upgrade a pre-session database, preserving the anonymous serials.
    old=os.path.join(folder,'legacy.sqlite')
    db=sqlite3.connect(old)
    db.execute("CREATE TABLE arrivals (serial INTEGER PRIMARY KEY,digest BLOB NOT NULL UNIQUE)")
    db.execute('INSERT INTO arrivals VALUES(1,?)',(bytes.fromhex('33'*32),))
    db.commit()
    db.close()
    live=Ledger(old)
    assert live.visit(b'total')=={'total':1,'sessions':1}
    t=1700000000
    assert live.visit(key,t)=={'number':1,'total':1,'sessions':2}
    for i in (0,10,40,VISIT_WINDOW-1):
        assert live.visit(key,t+i)=={'number':1,'total':1,'sessions':2}
    live.db.close()
    live=Ledger(old)
    assert live.visit(key,t+900)['sessions']==2
    assert live.visit(key,t+VISIT_WINDOW)=={'number':1,'total':1,'sessions':3}
    assert live.visit(b'4'*64,t+VISIT_WINDOW*2)=={'number':2,'total':2,'sessions':4}
    for _ in range(20):
        assert live.visit(b'total')=={'total':2,'sessions':4}
    assert live.db.execute('SELECT count(*) FROM cooldown').fetchone()==(1,)
    assert live.db.execute('SELECT count(*) FROM arrivals').fetchone()==(2,)
    live.db.close()
print('Temporary counter, signatures, idempotency, restart, upgrade, repeat sessions and read-only counts passed.')
