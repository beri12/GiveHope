import { createHmac, timingSafeEqual } from 'crypto';
import { InvalidSignatureError } from './provider';

/** Stripe-style signature header: "t=<unix>,v1=<hex hmac-sha256 of `${t}.${body}`>". */
export function sign(secret: string, body: string, t = Math.floor(Date.now() / 1000)) {
  return `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}`;
}

export function verify(secret: string, header: string | undefined, body: Buffer, toleranceSec = 300) {
  if (!header) throw new InvalidSignatureError('Missing signature');
  const parts = Object.fromEntries(header.split(',').map((kv) => kv.split('=') as [string, string]));
  const t = Number(parts.t);
  const sigs = header.split(',').filter((p) => p.startsWith('v1=')).map((p) => p.slice(3));
  if (!t || !sigs.length) throw new InvalidSignatureError('Malformed signature');
  if (Math.abs(Date.now() / 1000 - t) > toleranceSec) throw new InvalidSignatureError('Signature timestamp outside tolerance');
  const expected = Buffer.from(createHmac('sha256', secret).update(`${t}.${body.toString('utf8')}`).digest('hex'));
  const ok = sigs.some((s) => {
    const got = Buffer.from(s);
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
  if (!ok) throw new InvalidSignatureError('Signature mismatch');
}
