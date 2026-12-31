"""Private YUSS WeChat transport. The only origin is the official IPv4 HTTPS API.

systemd owns the local Unix socket. nginx terminates the outer connection.
After checking the deployment signature, only the opaque inner TLS connection
passes through this process. It never reads HTTP requests to WeChat.
"""
import base64
import os
import re
import selectors
import socket
import sys
import threading
import time
from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

TARGET = 'api.weixin.qq.com'
MESSAGE = b'yuss121/wechat/egress/v1\n'
IDLE = 35
# Keep the entire validity window shorter than the inactivity timeout,
# so an accepted proof cannot be reused after a normal idle shutdown.
SKEW = 15
LIMIT = 128 * 1024
# Multiple simultaneous refreshes on different cloud instances are possible.
MAX_ACTIVE = 6
_lock = threading.Lock()
_used = {}
_active = 0

def authorized(data, verifier):
    if not data.endswith(b'\r\n\r\n') or len(data) > 3072:
        return False
    lines = data[:-4].split(b'\r\n')
    if not lines or lines[0] != b'GET /v1/wechat HTTP/1.1':
        return False
    headers = {}
    for row in lines[1:]:
        name, colon, value = row.partition(b':')
        key = name.lower().strip()
        if not colon or key in headers:
            return False
        headers[key] = value.strip()
    if headers.get(b'upgrade', b'').lower() != b'yuss-wx/1':
        return False
    if headers.get(b'content-length', b'0') != b'0' or b'transfer-encoding' in headers:
        return False
    m = re.fullmatch(rb'([0-9]{10})\.([0-9a-f]{32})\.([A-Za-z0-9+/]{86}==)', headers.get(b'x-yuss-proof', b''))
    if not m:
        return False
    stamp, nonce, sig = m.groups()
    now = time.time()
    if abs(now - int(stamp)) > SKEW:
        return False
    try:
        verifier.verify(base64.b64decode(sig, validate=True), MESSAGE + stamp + b'.' + nonce)
    except (ValueError, InvalidSignature):
        return False
    with _lock:
        for k in [k for k,v in _used.items() if v < now]:
            del _used[k]
        if nonce in _used or len(_used) >= 512:
            return False
        _used[nonce] = int(stamp) + SKEW
    return True

def open_api():
    # The caller cannot select another hostname, address, port or scheme.
    for info in socket.getaddrinfo(TARGET, 443, socket.AF_INET, socket.SOCK_STREAM)[:2]:
        upstream = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        try:
            upstream.settimeout(2.5)
            upstream.connect(info[4])
            return upstream
        except OSError:
            upstream.close()
    raise ConnectionError('origin unavailable')

def reply(conn, code):
    conn.sendall(b'HTTP/1.1 '+code+b'\r\nContent-Length: 0\r\nConnection: close\r\n\r\n')

def handle(client, verifier):
    client.settimeout(3)
    incoming = bytearray()
    while b'\r\n\r\n' not in incoming and len(incoming) <= 3072:
        part = client.recv(2048)
        if not part:
            return
        incoming.extend(part)
    if not authorized(bytes(incoming), verifier):
        return reply(client,b'403 Forbidden')
    try:
        remote = open_api()
    except OSError:
        return reply(client,b'502 Bad Gateway')
    with remote, selectors.DefaultSelector() as sel:
        client.sendall(b'HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: yuss-wx/1\r\n\r\n')
        sel.register(client, selectors.EVENT_READ, remote)
        sel.register(remote, selectors.EVENT_READ, client)
        deadline = time.monotonic()+14
        remaining = LIMIT
        first = True
        while remaining > 0 and time.monotonic() < deadline:
            events = sel.select(min(6, max(.01, deadline-time.monotonic())))
            if not events:
                return
            for key,_ in events:
                part = key.fileobj.recv(16384)
                if not part:
                    return
                if key.fileobj is client and first:
                    if part[0] != 22:  # TLS handshake
                        return
                    first = False
                remaining -= len(part)
                if remaining < 0:
                    return
                key.data.sendall(part)

def worker(client, verifier):
    global _active
    try:
        with client:
            handle(client,verifier)
    except OSError:
        pass
    finally:
        with _lock:
            _active -= 1

def main():
    global _active
    with open('/opt/yuss-wx/edgeone.pub','rb') as stream:
        verifier = Ed25519PublicKey.from_public_bytes(stream.read())
    if os.environ.get('LISTEN_PID') != str(os.getpid()) or os.environ.get('LISTEN_FDS')!='1':
        sys.exit('systemd socket required')
    server = socket.socket(fileno=3)
    if server.family!=socket.AF_UNIX:
        sys.exit('local socket required')
    server.settimeout(IDLE)
    threading.stack_size(512*1024)
    while True:
        try:
            client,_=server.accept()
        except TimeoutError:
            with _lock:
                if not _active:
                    return
            continue
        with _lock:
            if _active>=MAX_ACTIVE:
                client.close()
                continue
            _active+=1
        threading.Thread(target=worker,args=(client,verifier),daemon=True).start()

if __name__=='__main__':
    main()
