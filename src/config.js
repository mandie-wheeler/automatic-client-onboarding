// Settings come from environment variables only. Nothing secret lives in the code.
// Copy .env.example to .env (or set the same names in your hosting dashboard).

export function loadConfig(env = process.env) {
  const dryRun = env.DRY_RUN !== 'false';

  const config = {
    dryRun,
    apiBase: env.GHL_API_BASE || 'https://services.leadconnectorhq.com',
    apiVersion: env.GHL_API_VERSION || '2021-07-28',
    agencyToken: env.GHL_AGENCY_TOKEN || '',
    companyId: env.GHL_COMPANY_ID || '',
    snapshotId: env.GHL_SNAPSHOT_ID || '',
    welcomeWorkflowId: env.GHL_WELCOME_WORKFLOW_ID || '',
    webhookSecret: env.ONBOARDING_WEBHOOK_SECRET || '',
    defaultTimezone: env.DEFAULT_TIMEZONE || 'America/New_York',
  };

  if (!dryRun) {
    const missing = ['agencyToken', 'companyId', 'snapshotId', 'welcomeWorkflowId', 'webhookSecret']
      .filter((key) => !config[key]);
    if (missing.length) {
      throw new Error(`Missing settings for a live run: ${missing.join(', ')}`);
    }
  }

  return config;
}
