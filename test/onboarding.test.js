import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateSubmission } from '../src/validate.js';
import { signBody, verifySignature } from '../src/signature.js';
import { createGhlClient } from '../src/ghl.js';
import { createMemoryStore } from '../src/store.js';
import { runOnboarding } from '../src/onboard.js';
import { loadConfig } from '../src/config.js';

const sample = JSON.parse(await readFile(new URL('../examples/sample-client.json', import.meta.url), 'utf8'));
const config = loadConfig({ DRY_RUN: 'true' });

test('a complete form passes the checks', () => {
  const result = validateSubmission(sample.submission);
  assert.equal(result.ok, true, result.errors.join(' '));
  assert.equal(result.data.contactEmail, 'alex@example.com');
});

test('a short phone number and a bad email are caught', () => {
  const result = validateSubmission({ ...sample.submission, phone: '555 01', contactEmail: 'not-an-email' });
  assert.equal(result.ok, false);
  assert.equal(result.errors.length, 2);
});

test('only correctly signed requests are accepted', () => {
  const body = JSON.stringify(sample);
  const good = signBody(body, 'shared-secret');
  assert.equal(verifySignature(body, good, 'shared-secret'), true);
  assert.equal(verifySignature(body, good, 'wrong-secret'), false);
  assert.equal(verifySignature(body, '', 'shared-secret'), false);
  assert.equal(verifySignature(body + ' ', good, 'shared-secret'), false);
});

test('a full run builds, brands, staffs and welcomes', async () => {
  const ghl = createGhlClient(config);
  const store = createMemoryStore();
  const record = await runOnboarding({ id: 'test-1', submission: sample.submission, ghl, store, config });

  assert.equal(record.status, 'complete');
  assert.deepEqual(record.stepsDone, ['validated', 'account', 'branding', 'staff', 'welcome']);
  assert.equal(ghl.calls.filter((c) => c.path === '/locations/').length, 1);
  assert.equal(ghl.calls.filter((c) => c.path === '/users/').length, 3);
});

test('running the same onboarding twice never builds a second account', async () => {
  const ghl = createGhlClient(config);
  const store = createMemoryStore();
  await runOnboarding({ id: 'test-2', submission: sample.submission, ghl, store, config });
  const callsAfterFirst = ghl.calls.length;
  await runOnboarding({ id: 'test-2', submission: sample.submission, ghl, store, config });
  assert.equal(ghl.calls.length, callsAfterFirst);
});

test('a run that fails halfway picks up where it stopped', async () => {
  const store = createMemoryStore();
  let failOnce = true;
  const ghl = createGhlClient(config);
  const realCreateUser = ghl.createUser;
  ghl.createUser = async (...args) => {
    if (failOnce) {
      failOnce = false;
      throw new Error('timeout');
    }
    return realCreateUser(...args);
  };

  const first = await runOnboarding({ id: 'test-3', submission: sample.submission, ghl, store, config });
  assert.equal(first.status, 'failed');
  assert.ok(first.stepsDone.includes('branding'));

  const second = await runOnboarding({ id: 'test-3', submission: sample.submission, ghl, store, config });
  assert.equal(second.status, 'complete');
  assert.equal(ghl.calls.filter((c) => c.path === '/locations/').length, 1);
});
