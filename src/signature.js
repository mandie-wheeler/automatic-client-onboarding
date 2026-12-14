// Only the payment and form system may start an onboarding run.
// Each request carries an HMAC signature of its body, made with a shared secret.
// Anything unsigned, or signed with the wrong secret, is turned away.

import { createHmac, timingSafeEqual } from 'node:crypto';

export function signBody(rawBody, secret) {
  return createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
}

export function verifySignature(rawBody, signature, secret) {
  if (!secret || typeof signature !== 'string' || !signature) return false;

  const expected = Buffer.from(signBody(rawBody, secret), 'hex');
  const received = Buffer.from(signature.replace(/^sha256=/, ''), 'hex');

  if (expected.length !== received.length) return false;
  return timingSafeEqual(expected, received);
}
