// The onboarding run, step by step.
//
//   1. Check the welcome form
//   2. Build the client's own account from the master template (snapshot)
//   3. Brand it: name, logo, colour, phone, web address, all as custom values
//   4. Add the client's staff as users
//   5. Put the main contact into the welcome workflow (welcome email,
//      login details, training videos in order, check-in reminders)
//
// Every step is recorded as it finishes, so a run that stops can be started
// again safely and will skip what is already done.

import { validateSubmission } from './validate.js';

export const STEPS = ['validated', 'account', 'branding', 'staff', 'welcome'];

export async function runOnboarding({ id, submission, ghl, store, config, log = () => {} }) {
  let record = (await store.get(id)) || (await store.create(id, submission));

  if (record.status === 'complete') {
    log(`Onboarding ${id} already complete. Nothing to do.`);
    return record;
  }

  const done = (step) => record.stepsDone.includes(step);

  try {
    const check = validateSubmission(record.submission);
    if (!check.ok) {
      await store.fail(id, check.errors.join(' '));
      return await store.get(id);
    }
    const client = check.data;
    if (!done('validated')) record = await store.markStep(id, 'validated', { status: 'building' });

    if (!done('account')) {
      const locationId = await ghl.createSubAccount(client);
      record = await store.markStep(id, 'account', { locationId });
      log(`Account built: ${locationId}`);
    }
    const { locationId } = record;

    if (!done('branding')) {
      const values = {
        'Business Name': client.businessName,
        'Business Phone': client.phone,
        'Brand Colour': client.brandColour,
        'Logo URL': client.logoUrl,
        'Portal Address': `https://${client.subdomain}.example-portal.com`,
        'Main Contact First Name': client.contactFirstName,
      };
      for (const [name, value] of Object.entries(values)) {
        if (value) await ghl.setCustomValue(locationId, name, value);
      }
      record = await store.markStep(id, 'branding');
    }

    if (!done('staff')) {
      const people = [
        { firstName: client.contactFirstName, lastName: client.contactLastName, email: client.contactEmail, role: 'admin' },
        ...client.staff,
      ];
      const seen = new Set();
      for (const person of people) {
        if (seen.has(person.email)) continue;
        seen.add(person.email);
        await ghl.createUser(locationId, person);
      }
      record = await store.markStep(id, 'staff');
    }

    if (!done('welcome')) {
      const contactId = await ghl.upsertContact(locationId, {
        firstName: client.contactFirstName,
        lastName: client.contactLastName,
        email: client.contactEmail,
        phone: client.phone,
        tags: ['onboarding-started'],
      });
      await ghl.addToWorkflow(contactId, config.welcomeWorkflowId || 'welcome-workflow');
      record = await store.markStep(id, 'welcome', { status: 'complete' });
    }

    log(`Onboarding ${id} complete.`);
    return record;
  } catch (error) {
    await store.fail(id, error.message);
    log(`Onboarding ${id} stopped: ${error.message}`);
    return await store.get(id);
  }
}
