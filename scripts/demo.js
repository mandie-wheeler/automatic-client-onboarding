// Runs a full onboarding for the sample client in dry run mode and prints
// every call that would go to GoHighLevel. No account, token or internet needed.
//
//   npm run demo

import { readFile } from 'node:fs/promises';
import { loadConfig } from '../src/config.js';
import { createGhlClient } from '../src/ghl.js';
import { createMemoryStore } from '../src/store.js';
import { runOnboarding } from '../src/onboard.js';

const sample = JSON.parse(await readFile(new URL('../examples/sample-client.json', import.meta.url), 'utf8'));
const config = loadConfig({ DRY_RUN: 'true' });
const ghl = createGhlClient(config, { log: (line) => console.log(`  -> ${line}`) });
const store = createMemoryStore();

console.log(`Onboarding ${sample.submission.businessName}\n`);
const record = await runOnboarding({
  id: sample.onboardingId,
  submission: sample.submission,
  ghl,
  store,
  config,
  log: (line) => console.log(line),
});

console.log(`\nStatus: ${record.status}`);
console.log(`Steps done: ${record.stepsDone.join(', ')}`);
console.log(`Calls made: ${ghl.calls.length}`);

console.log('\nRunning it a second time (safe to repeat):');
const again = await runOnboarding({ id: sample.onboardingId, submission: sample.submission, ghl, store, config, log: (line) => console.log(line) });
console.log(`Status: ${again.status}, calls made in total: ${ghl.calls.length}`);
