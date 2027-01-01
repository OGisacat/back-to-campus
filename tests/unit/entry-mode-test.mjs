import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { needsOpening } from '../../src/shared/entry-mode.mjs';
import { inviteURL, classInviteURL, schoolBase } from '../../src/shared/school-address.cjs';

function entry(target, cover) {
  const url = new URL(target, schoolBase());
  const signed = url.href;
  const result = needsOpening(url.searchParams, url.pathname, cover);
  assert.equal(url.href, signed);
  return result;
}

test('every published invitation and poster keeps the first gesture and original signing address', () => {
  const cards = JSON.parse(readFileSync(new URL('../../src/shared/invites.json', import.meta.url)));
  for (const card of cards) {
    const url = inviteURL(card);
    for (const suffix of ['', '?from=singlemessage&isappinstalled=0', '?from=timeline&entry=a%2Fb#wechat_redirect']) {
      assert.equal(entry(url + suffix, card.id), true);
      assert.equal(entry(url + suffix), true);
    }
    assert.ok(entry('?share=' + card.id));
    assert.ok(entry('?share=' + card.id + '&opening='));
  }
  for (const alias of ['/track', '/yuss121/classroom/index.html', '/map?school=ydfz', '/yuss121/']) {
    assert.ok(entry(alias));
  }
});

test('class invitation opens in two stages, plain forms and incomplete class details stay direct', () => {
  assert.ok(entry(classInviteURL(2012, 9)));
  assert.ok(entry(classInviteURL(2012, 9) + '&from=groupmessage'));
  for (const suffix of ['', '&year=2012', '&group=6', '&year=2012&group=0', '&year=x&group=1']) {
    assert.equal(entry('?book=card' + suffix), false);
  }
});

test('keep deep links but always play the opening for invitations', () => {
  for (const q of ['spot=gate','walk=second','class=102','room=305','view=2','feedback=1','bells','event=1','book=board','wxcheck=1']) {
    assert.equal(entry('?' + q), false, q);
    assert.equal(entry('?' + q + '&opening=1'), true, q);
  }
  assert.equal(entry('/yuss121/track/?opening=0', 'track'), true);
  assert.equal(entry('?share=gate&opening=0'), true);
  assert.equal(entry('?opening=0'), true);
  assert.equal(entry('?class=302&opening=0'), false);
  assert.equal(entry('?tour=1&opening=1'), false);
});
