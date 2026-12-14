// Keeps one record per onboarding, with every finished step written down.
// If a run stops halfway (a timeout, a bad token), running it again picks up
// where it stopped instead of building a second account.
//
// This version keeps records in memory. In production the same four functions
// sit on a database table (Supabase or Airtable both work well).

export function createMemoryStore() {
  const records = new Map();

  return {
    async get(id) {
      return records.get(id) || null;
    },

    async create(id, submission) {
      const record = {
        id,
        status: 'received',
        submission,
        locationId: null,
        stepsDone: [],
        error: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      records.set(id, record);
      return record;
    },

    async markStep(id, step, patch = {}) {
      const record = records.get(id);
      if (!record.stepsDone.includes(step)) record.stepsDone.push(step);
      Object.assign(record, patch, { updatedAt: new Date().toISOString() });
      return record;
    },

    async fail(id, message) {
      const record = records.get(id);
      Object.assign(record, { status: 'failed', error: message, updatedAt: new Date().toISOString() });
      return record;
    },
  };
}
