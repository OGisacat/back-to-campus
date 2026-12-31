"""Offline acceptance check for the local transport. No contact with WeChat."""
import base64
import runpy
import secrets
import time
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

bridge = runpy.run_path(str(Path(__file__).with_name('connection.py')))
signer = Ed25519PrivateKey.generate()
verifier = signer.public_key()

def request(skew=0):
    timestamp = str(int(time.time()) + skew).encode('ascii')
    suffix = secrets.token_hex(16).encode('ascii')
    token = timestamp + b'.' + suffix
    signature = signer.sign(bridge['MESSAGE'] + token)
    return (b'GET /v1/wechat HTTP/1.1\r\nUpgrade: yuss-wx/1\r\nX-Yuss-Proof: ' +
            token + b'.' + base64.b64encode(signature) + b'\r\n\r\n')

allowed = bridge['authorized']
assert bridge['SKEW'] * 2 < bridge['IDLE']
assert bridge['TARGET'] == 'api.weixin.qq.com'
pkt = request()
assert not allowed(pkt, Ed25519PrivateKey.generate().public_key())
assert not allowed(pkt.replace(b'/v1/wechat', b'/another'), verifier)
assert not allowed(pkt.replace(b'GET ', b'POST '), verifier)
assert not allowed(pkt.replace(b'X-Yuss-Proof:', b'Content-Length: 1\r\nX-Yuss-Proof:'), verifier)
assert not allowed(pkt + b'x', verifier)
assert not allowed(request(-35), verifier)
assert not allowed(request(35), verifier)
assert allowed(pkt, verifier)
assert not allowed(pkt, verifier)
print('OK: origin, key, replay, timestamp, request path and framing')
