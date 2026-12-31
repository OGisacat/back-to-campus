"""Anonymous visitor serials and aggregate sessions. No form or network data."""
import base64
import hashlib
import json
import os
import re
import socket
import sqlite3
import time
from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

MESSAGE = b'yuss121/arrival/v1\n'
VISIT_WINDOW = 30 * 60

class Ledger:
    def __init__(self, path):
        self.db = sqlite3.connect(path, timeout=2)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.execute("PRAGMA synchronous=FULL")
        self.db.execute("PRAGMA cache_size=-512")
        self.db.execute("PRAGMA wal_autocheckpoint=128")
        self.db.execute("CREATE TABLE IF NOT EXISTS arrivals (serial INTEGER PRIMARY KEY,"
                        " digest BLOB NOT NULL UNIQUE CHECK(length(digest)=32))")

        # A first visit is already recorded by each serial, including on
        # upgrade. Only repeat admissions need a new persistent counter.
        self.db.execute("CREATE TABLE IF NOT EXISTS revisits (id INTEGER PRIMARY KEY CHECK(id=1),"
                        " count INTEGER NOT NULL CHECK(count>=0))")
        # Short-lived duplicate suppression is separate from the lifetime
        # ordinal ledger. Keep neither a history nor a serial on these rows.
        self.db.execute("CREATE TABLE IF NOT EXISTS cooldown (tag BLOB PRIMARY KEY,"
                        " until_s INTEGER NOT NULL) WITHOUT ROWID")
        self.db.execute("CREATE INDEX IF NOT EXISTS expires ON cooldown(until_s)")
        with self.db:
            self.db.execute("INSERT OR IGNORE INTO revisits VALUES (1,0)")

    def visit(self, token, now=None):
        # Exactly one process drains the socket. SQLite enforces uniqueness
        # even after a timeout or a restart between committing and replying.
        with self.db:
            result = {}
            if token != b'total':
                if not re.fullmatch(b'[a-f0-9]{64}',token):
                    raise ValueError('invalid digest')
                key = bytes.fromhex(token.decode('ascii'))
                now = int(time.time()) if now is None else now
                tag = hashlib.sha256(b'yuss121:recent:' + key).digest()[:16]
                created = self.db.execute('INSERT INTO arrivals (digest) VALUES (?) ON CONFLICT(digest) DO NOTHING',
                                          (key,)).rowcount
                self.db.execute('DELETE FROM cooldown WHERE until_s <= ?', (now,))
                fresh = self.db.execute('INSERT OR IGNORE INTO cooldown VALUES (?,?)',
                                        (tag,now+VISIT_WINDOW)).rowcount
                if fresh and not created:
                    self.db.execute('UPDATE revisits SET count=count+1 WHERE id=1')
                result['number'] = self.db.execute('SELECT serial FROM arrivals WHERE digest=?', (key,)).fetchone()[0]
            result['total'] = self.db.execute('SELECT COALESCE(MAX(serial),0) FROM arrivals').fetchone()[0]
            result['sessions'] = result['total'] + self.db.execute(
                'SELECT count FROM revisits WHERE id=1').fetchone()[0]
            return result


def authorized(data, verifier):
    if len(data)>1024 or not data.endswith(b'\r\n\r\n'):
        return None
    lines=data[:-4].split(b'\r\n')
    if lines[0]!=b'POST /v1/arrivals HTTP/1.1':
        return None
    headers={}
    for line in lines[1:]:
        name,sep,value=line.partition(b':')
        name=name.lower().strip()
        if not sep or name in headers:
            return None
        headers[name]=value.strip()
    key=headers.get(b'x-yuss-arrival',b'')
    if not re.fullmatch(rb'total|[0-9a-f]{64}',key):
        return None
    if headers.get(b'content-length',b'0')!=b'0' or b'transfer-encoding' in headers:
        return None
    m=re.fullmatch(rb'([0-9]{10})\.([0-9a-f]{32})\.([A-Za-z0-9+/]{86}==)',headers.get(b'x-yuss-proof',b''))
    if not m:
        return None
    stamp,nonce,sig=m.groups()
    if abs(time.time()-int(stamp))>25:
        return None
    try:
        verifier.verify(base64.b64decode(sig,validate=True),MESSAGE+stamp+b'.'+nonce+b'\n'+key)
    except (ValueError,InvalidSignature):
        return None
    # Replaying a signed request, even while valid, can only return the same
    # ordinal. The action and digest are part of the signed message.
    return key


def answer(client, ledger, verifier):
    raw=bytearray()
    while not raw.endswith(b'\r\n\r\n') and len(raw)<=1024:
        piece=client.recv(1024)
        if not piece:
            return
        raw.extend(piece)
    key=authorized(bytes(raw),verifier)
    if key is None:
        status=b'403 Forbidden'
        data=b'{}'
    else:
        status=b'200 OK'
        data=json.dumps(ledger.visit(key),separators=(',',':')).encode('ascii')
    client.sendall(b'HTTP/1.1 '+status+b'\r\nConnection: close\r\nCache-Control: no-store\r\n'
                   b'Content-Type: application/json\r\nContent-Length: '+str(len(data)).encode()+b'\r\n\r\n'+data)


def serve():
    if os.getenv('LISTEN_PID')!=str(os.getpid()) or os.getenv('LISTEN_FDS')!='1':
        raise RuntimeError('systemd socket required')
    with open('/opt/yuss-visit/edgeone.pub','rb') as src:
        verifier=Ed25519PublicKey.from_public_bytes(src.read())
    listener=socket.socket(fileno=3)
    if listener.family!=socket.AF_UNIX:
        raise RuntimeError('unix socket required')
    listener.settimeout(35)
    ledger=Ledger('/var/lib/yuss-visit/visits.sqlite')
    try:
        while True:
            try:
                client,_=listener.accept()
            except TimeoutError:
                break
            with client:
                client.settimeout(.6)
                try:
                    answer(client,ledger,verifier)
                except (OSError,sqlite3.Error,ValueError):
                    # Do not log tokens, proof headers or network details.
                    continue
    finally:
        ledger.db.close()


if __name__=='__main__':
    serve()
