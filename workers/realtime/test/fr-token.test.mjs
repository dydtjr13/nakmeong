// v294: 친구 서명 표 (게시판 API 가 서명 → 실시간 워커가 확인)
import test from 'node:test';
import assert from 'node:assert/strict';
import { frSign, frVerify } from '../src/fr-token.mjs';
import { parseClient } from '../src/protocol.js';

test('친구 표: 맞는 표만 통과', async () => {
  const s = 'test-secret';
  const tok = await frSign(s, { k: 'fu', u: 'abcdef012345', e: Date.now() + 60e3 });
  assert.equal((await frVerify(s, tok, 'fu')).u, 'abcdef012345');
  assert.equal(await frVerify(s, tok, 'fp'), null, '종류가 다르면 안 돼요');
  assert.equal(await frVerify('other', tok, 'fu'), null, '다른 비밀로 서명한 표');
  assert.equal(await frVerify(s, tok.slice(0, -2) + '00', 'fu'), null, '고친 표');
  const old = await frSign(s, { k: 'fu', u: 'abcdef012345', e: Date.now() - 1 });
  assert.equal(await frVerify(s, old, 'fu'), null, '시간이 지난 표');
  assert.equal(await frVerify('', tok, 'fu'), null, '비밀이 없으면 막아요');
});

test('fk 메시지 읽기', () => {
  assert.deepEqual(parseClient(JSON.stringify({ t: 'fk', tok: 'a.b' })), { t: 'fk', tok: 'a.b' });
  assert.equal(parseClient(JSON.stringify({ t: 'fk', tok: 'x'.repeat(900) })), null);
});
