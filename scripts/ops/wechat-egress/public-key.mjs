import { writeFileSync } from 'node:fs';
import {createPublicKey} from 'node:crypto';
import { hub } from '../../../src/shared/school-address.cjs';
const res = await fetch(hub + '/api/wechat',{headers:{'x-yuss':'origin-public-key-v1'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(17000)});
if(res.status!==200){console.log('Not ready',res.status);process.exit(1)}
const jwk = await res.json();
if(Object.keys(jwk).sort().join()!=='crv,kty,x' || jwk.kty!=='OKP'||jwk.crv!=='Ed25519'||!/^[\w-]{43}$/.test(jwk.x))throw Error('Invalid public identity');
const key = createPublicKey({key:jwk,format:'jwk'});
const buf=Buffer.from(key.export({format:'jwk'}).x,'base64url');
if(buf.length!==32)throw Error('wrong verifier size');
writeFileSync('edgeone.pub',buf,{mode:0o644,flag:'wx'});
console.log('Public identity received and validated over site HTTPS');
