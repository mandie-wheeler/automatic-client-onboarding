// Checks the welcome form before anything is built.
// A bad phone number or a missing email is cheaper to catch here than to fix
// by hand in a live account later.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HEX_COLOUR = /^#[0-9a-fA-F]{6}$/;
const SUBDOMAIN = /^[a-z0-9]([a-z0-9-]{1,30}[a-z0-9])?$/;

const REQUIRED = [
  'businessName',
  'contactFirstName',
  'contactLastName',
  'contactEmail',
  'phone',
  'addressLine',
  'city',
  'region',
  'postalCode',
  'country',
  'subdomain',
];

export function validateSubmission(input) {
  const errors = [];
  const data = {};

  if (!input || typeof input !== 'object') {
    return { ok: false, errors: ['The form arrived empty.'], data: null };
  }

  for (const field of REQUIRED) {
    const value = typeof input[field] === 'string' ? input[field].trim() : '';
    if (!value) errors.push(`${field} is required.`);
    data[field] = value;
  }

  if (data.contactEmail && !EMAIL.test(data.contactEmail)) {
    errors.push('contactEmail does not look like an email address.');
  }
  data.contactEmail = data.contactEmail.toLowerCase();

  const digits = data.phone.replace(/[^\d+]/g, '');
  if (digits && digits.replace('+', '').length < 10) {
    errors.push('phone needs at least 10 digits, including the area code.');
  }
  data.phone = digits;

  data.subdomain = data.subdomain.toLowerCase();
  if (data.subdomain && !SUBDOMAIN.test(data.subdomain)) {
    errors.push('subdomain can only use lower case letters, numbers and hyphens.');
  }

  data.country = data.country.toUpperCase();
  if (data.country && data.country.length !== 2) {
    errors.push('country must be a two letter code, for example US or IE.');
  }

  data.brandColour = (input.brandColour || '#22878d').trim();
  if (!HEX_COLOUR.test(data.brandColour)) {
    errors.push('brandColour must look like #22878d.');
  }

  data.logoUrl = (input.logoUrl || '').trim();
  if (data.logoUrl && !data.logoUrl.startsWith('https://')) {
    errors.push('logoUrl must be an https link.');
  }

  data.website = (input.website || '').trim();
  data.timezone = (input.timezone || '').trim();
  data.staff = Array.isArray(input.staff)
    ? input.staff
        .map((person) => ({
          firstName: String(person.firstName || '').trim(),
          lastName: String(person.lastName || '').trim(),
          email: String(person.email || '').trim().toLowerCase(),
        }))
        .filter((person) => person.firstName && EMAIL.test(person.email))
    : [];

  return { ok: errors.length === 0, errors, data };
}
