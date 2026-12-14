# Automatic client onboarding

**Payment in, client account built, branded, staffed and trained, with nobody copying details from one system to another.**

I built this pattern for a United States healthcare education company that sells a software and training package to clinics. Before, every new clinic took about **8 hours** of hands-on setup spread over several days. After, it takes about **90 minutes**, and most of that is the clinic watching its training videos.

This repository is a clean rebuild of that pattern with sample data, so you can see how it works. It holds no client code, names or records.

## What happens when a new client pays

```mermaid
flowchart LR
    A[Client pays] --> B[Welcome form<br/>logo, colours, staff, address]
    B --> C{Checks<br/>email, phone, web address}
    C -- problem --> D[Record marked failed<br/>with the reason]
    C -- all good --> E[Own account built<br/>from the master template]
    E --> F[Branded<br/>name, logo, colour, phone]
    F --> G[Staff added<br/>as users]
    G --> H[Welcome workflow<br/>login email, training videos, check ins]
    H --> I[Complete]
```

| Step | What it does | Why it matters |
|---|---|---|
| Checks | Validates the welcome form before anything is built | A wrong phone number caught here takes seconds. Caught in a live account, it takes an afternoon. |
| Account | Builds the client's own GoHighLevel sub-account from a snapshot (the master template) | Every client starts with the same tested pipelines, calendars, emails and pages |
| Branding | Writes the client's name, logo, colour, phone and portal address as custom values | Every email, page and reminder in the template picks them up automatically |
| Staff | Adds the main contact as an admin and the rest of the team as users | Nobody waits for a login |
| Welcome | Puts the main contact into the welcome workflow | Login email, then short training videos in order, then check in reminders |

## Built to be safe to run twice

Real systems time out and tokens expire. Every step is written down as it finishes, so if a run stops halfway you just run it again. It skips what is already done and **never builds a second account** for the same client. The tests prove both cases.

## Built to keep strangers out

The endpoint only accepts requests signed with a shared secret (HMAC SHA-256, compared in constant time). Anything unsigned or signed with the wrong secret is turned away before it touches the form data. Tokens and secrets come from environment variables only, never from the code.

## Try it

You need Node 20 or newer. No account, token or internet connection is needed for the demo.

```bash
npm run demo   # onboards a sample dental practice in dry run mode and prints every call
npm test       # 6 tests: checks, signatures, full run, repeat run, recovery after a failure
```

Sample output:

```
Onboarding Bright Smile Family Dental (sample)

  -> POST /locations/
Account built: dry-run-1
  -> POST /locations/dry-run-1/customValues   (x6, the branding)
  -> POST /users/                             (x3, the staff)
  -> POST /contacts/upsert
  -> POST /contacts/dry-run-11/workflow/welcome-workflow
Onboarding demo-0001 complete.
```

To run it for real, copy `.env.example` to `.env`, fill in your own agency token, company, snapshot and workflow, and set `DRY_RUN=false`.

## What's in here

| Path | What it is |
|---|---|
| `api/onboard.js` | The serverless endpoint (Vercel style) the payment and form system calls |
| `src/onboard.js` | The onboarding run, step by step |
| `src/validate.js` | The welcome form checks |
| `src/signature.js` | Request signing and checking |
| `src/ghl.js` | A small GoHighLevel API v2 client with a dry run mode |
| `src/store.js` | The record of each onboarding. In memory here; Supabase or Airtable in production |
| `examples/sample-client.json` | A made up dental practice |

## The parts that aren't code

The code is the smaller half of this. What made the difference for the real client was:

* mapping all 26 steps of the old onboarding and finding that 21 of them were done by hand
* deciding which steps a person should still own, and which a system should
* short training videos for each part of the system, made with AI, with voice and captions, so every clinic gets the same training without anyone filming
* a written guide for clinics, and a test plan run before any real clinic went through it

---

Built by [Mandie Wheeler](https://www.linkedin.com/in/mandie-wheeler/), [Optimal Operations](https://optimaloperations.ie). I implement AI using automation, agents and processes.
