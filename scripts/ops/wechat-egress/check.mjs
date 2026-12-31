// Run against the three public URLs only. No credentials, signatures or user data in the output.
import { readFileSync } from 'node:fs';
import { hub, inviteURL } from '../../../src/shared/school-address.cjs';
const invitations = JSON.parse(readFileSync(new URL('../../../src/shared/invites.json', import.meta.url)));
const messages = { unconfigured: 'missing production settings', unavailable: 'check project function logs' };
for (const card of invitations) {
  const url = inviteURL(card);
  const path = new URL(url).pathname;
  try {
    const res = await fetch(hub + '/api/wechat', {
      method: 'POST',
      redirect: 'error',
      headers: { Origin: hub, 'Content-Type': 'application/json', 'X-Yuss': 'share-v1' },
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(20000),
    });
    const data = await res.json();
    const valid = res.ok &&
      Object.keys(data).sort().join(',') === 'appId,nonceStr,signature,timestamp' &&
      /^wx[a-z0-9]{16}$/i.test(data.appId) && /^[a-f0-9]{32}$/.test(data.nonceStr) &&
      /^[a-f0-9]{40}$/.test(data.signature) && Number.isInteger(data.timestamp) &&
      Math.abs(Date.now() / 1000 - data.timestamp) < 300;
    const message = Object.hasOwn(messages, data.error) ? messages[data.error] : 'invalid response';
    console.log(path, res.status, valid ? 'signed' : message);
    if (!valid) {
      process.exitCode = 1;
      break;
    }
  } catch {
    console.error(path, 'service unreachable');
    process.exitCode = 1;
    break;
  }
}
