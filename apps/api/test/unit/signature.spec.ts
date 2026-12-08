import { sign, verify } from '../../src/payments/providers/signature';

describe('webhook signatures', () => {
  const secret = 'whsec_test';
  const body = JSON.stringify({ id: 'evt_1', type: 'payment.succeeded' });
  it('accepts a valid signature', () => {
    expect(() => verify(secret, sign(secret, body), Buffer.from(body))).not.toThrow();
  });
  it('rejects a missing header', () => {
    expect(() => verify(secret, undefined, Buffer.from(body))).toThrow('Missing signature');
  });
  it('rejects a tampered body', () => {
    expect(() => verify(secret, sign(secret, body), Buffer.from(body.replace('evt_1', 'evt_2')))).toThrow('Signature mismatch');
  });
  it('rejects the wrong secret', () => {
    expect(() => verify(secret, sign('other', body), Buffer.from(body))).toThrow('Signature mismatch');
  });
  it('rejects stale timestamps (replay)', () => {
    const old = Math.floor(Date.now() / 1000) - 3600;
    expect(() => verify(secret, sign(secret, body, old), Buffer.from(body))).toThrow('tolerance');
  });
  it('rejects malformed headers', () => {
    expect(() => verify(secret, 'garbage', Buffer.from(body))).toThrow('Malformed');
  });
});
