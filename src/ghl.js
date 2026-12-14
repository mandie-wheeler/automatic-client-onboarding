// A small GoHighLevel (HighLevel API v2) client with only the calls onboarding needs.
// In dry run mode it records each call instead of sending it, so the whole flow
// can be shown and tested without touching a live account.

export function createGhlClient(config, { fetchImpl = globalThis.fetch, log = () => {} } = {}) {
  const calls = [];
  let fakeId = 0;

  async function request(method, path, body) {
    calls.push({ method, path, body });
    log(`${method} ${path}`);

    if (config.dryRun) {
      fakeId += 1;
      return { id: `dry-run-${fakeId}` };
    }

    const response = await fetchImpl(`${config.apiBase}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${config.agencyToken}`,
        Version: config.apiVersion,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    const text = await response.text();
    const json = text ? JSON.parse(text) : {};
    if (!response.ok) {
      const reason = json.message || response.statusText;
      throw new Error(`${method} ${path} failed (${response.status}): ${reason}`);
    }
    return json;
  }

  return {
    calls,

    async createSubAccount(client) {
      const result = await request('POST', '/locations/', {
        companyId: config.companyId,
        snapshotId: config.snapshotId,
        name: client.businessName,
        phone: client.phone,
        address: client.addressLine,
        city: client.city,
        state: client.region,
        postalCode: client.postalCode,
        country: client.country,
        website: client.website || undefined,
        timezone: client.timezone || config.defaultTimezone,
        prospectInfo: {
          firstName: client.contactFirstName,
          lastName: client.contactLastName,
          email: client.contactEmail,
        },
      });
      return result.location?.id || result.id;
    },

    async setCustomValue(locationId, name, value) {
      return request('POST', `/locations/${locationId}/customValues`, { name, value });
    },

    async createUser(locationId, person) {
      return request('POST', '/users/', {
        companyId: config.companyId,
        firstName: person.firstName,
        lastName: person.lastName,
        email: person.email,
        type: 'account',
        role: person.role || 'user',
        locationIds: [locationId],
      });
    },

    async upsertContact(locationId, contact) {
      const result = await request('POST', '/contacts/upsert', { locationId, ...contact });
      return result.contact?.id || result.id;
    },

    async addToWorkflow(contactId, workflowId) {
      return request('POST', `/contacts/${contactId}/workflow/${workflowId}`, {});
    },
  };
}
