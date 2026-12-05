import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { queryOpaAdmission } from './opa-client-candidate.ts';

describe('queryOpaAdmission', () => {
  it('fails closed without endpoint', async () => {
    const result = await queryOpaAdmission({ workOrderId: 'w1', actor: 'a', action: 'admit' });
    assert.equal(result.allow, false);
    assert.equal(result.evidence.status, 'FAIL_CLOSED_NO_ENDPOINT');
  });

  it('fails closed on invalid endpoint', async () => {
    const result = await queryOpaAdmission(
      { workOrderId: 'w1', actor: 'a', action: 'admit' },
      'http://evil.example.com/v1/data',
    );
    assert.equal(result.allow, false);
    assert.equal(result.evidence.status, 'FAIL_CLOSED_INVALID_ENDPOINT');
  });
});
