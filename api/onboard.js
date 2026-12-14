// Serverless endpoint (Vercel style) that the payment and form system calls.
// It only accepts signed POST requests, and it answers quickly: the record id
// it returns lets the caller check progress later.

import { loadConfig } from '../src/config.js';
import { verifySignature } from '../src/signature.js';
import { createGhlClient } from '../src/ghl.js';
import { createMemoryStore } from '../src/store.js';
import { runOnboarding } from '../src/onboard.js';

const store = createMemoryStore();

async function readRawBody(req) {
  if (typeof req.body === 'string') return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST.' });
  }

  const config = loadConfig();
  const rawBody = await readRawBody(req);

  if (!verifySignature(rawBody, req.headers['x-signature'], config.webhookSecret)) {
    return res.status(401).json({ error: 'Signature missing or wrong.' });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return res.status(400).json({ error: 'Body is not valid JSON.' });
  }

  if (!payload.onboardingId || !payload.submission) {
    return res.status(400).json({ error: 'onboardingId and submission are both required.' });
  }

  const ghl = createGhlClient(config);
  const record = await runOnboarding({
    id: String(payload.onboardingId),
    submission: payload.submission,
    ghl,
    store,
    config,
  });

  const status = record.status === 'failed' ? 422 : 200;
  return res.status(status).json({
    id: record.id,
    status: record.status,
    stepsDone: record.stepsDone,
    error: record.error,
  });
}
