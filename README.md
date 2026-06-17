# ConvergeSync

A multi-source data sync pipeline that pulls records from **HubSpot (CRM)**, **Stripe (payments)**, and **Google Calendar (events)**, normalizes them into one schema, and stores them idempotently.

The pipeline is designed to:

- **Not lie or duplicate data** — same record synced twice updates in place, never creates a second row
- **Recover from stale cursors** — falls back to a full backfill when incremental tokens expire (e.g. HTTP 410)
- **Keep going when one source fails** — HubSpot, payments, and calendar sync independently; one failure does not block the others

---

## Table of contents

- [Quick start (no API keys)](#quick-start-no-api-keys)
- [Prerequisites](#prerequisites)
- [Project structure](#project-structure)
- [Environment variables](#environment-variables)
- [Running the app](#running-the-app)
- [Connecting real data sources](#connecting-real-data-sources)
- [Normalized record schema](#normalized-record-schema)
- [How the pipeline works](#how-the-pipeline-works)
- [HTTP API](#http-api)
- [Troubleshooting](#troubleshooting)

---

## Quick start (no API keys)

You can run the full pipeline immediately using built-in sample data.

```powershell
cd converge-sync
npm install
copy .env.example .env
npm run sync
```

Expected output: **9 records** synced (3 contacts + 3 payments + 3 events).

Run sync again — the total should stay at **9** (idempotent upsert, no duplicates).

```powershell
npm run sync
```

---

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 18+ recommended |
| npm | Comes with Node |

Optional (for live APIs):

- [HubSpot developer account](https://developers.hubspot.com/) — free CRM source
- [Stripe account](https://stripe.com/) — test-mode payments source
- [Google Cloud project](https://console.cloud.google.com/) with Calendar API enabled

---

## Project structure

```
converge-sync/
├── app.js                    # Express HTTP server
├── logger.js                 # Winston logging
├── config/
│   └── env.js                # Reads all settings from .env
├── controllers/
│   └── syncController.js     # HTTP request handlers
├── models/
│   ├── NormalizedRecord.js   # Unified record shape
│   ├── SyncCursor.js         # Per-source incremental cursors
│   └── RecordStore.js        # Idempotent JSON file store
├── routes/
│   └── syncRoutes.js         # /sync/* routes
├── services/
│   ├── syncPipeline.js       # Orchestrates all sources
│   ├── mockData.js           # Sample data for local dev
│   ├── sources/              # Fetch logic per API
│   │   ├── hubspotService.js
│   │   ├── paymentsService.js
│   │   └── calendarService.js
│   └── normalizers/          # Source shape → unified schema
├── scripts/                  # CLI entry points
│   ├── fetch-hubspot.js
│   ├── fetch-payments.js
│   ├── fetch-calendar.js
│   └── run-sync.js
├── data/                     # Generated at runtime (gitignored)
│   ├── records.json          # Normalized records
│   └── cursors.json          # Incremental sync state
├── .env                      # Your local config (do not commit secrets)
└── .env.example              # Template for .env
```

**MVC flow**

| Layer | Role |
|-------|------|
| **Routes** | Map HTTP paths to controllers |
| **Controllers** | Handle requests, return JSON |
| **Services** | Fetch from APIs, normalize, run pipeline |
| **Models** | Schema, cursors, and persistent storage |

---

## Environment variables

Copy the example file and edit values:

```powershell
copy .env.example .env
```

| Variable | Required | Description |
|----------|----------|-------------|
| `USE_MOCK_SOURCES` | No | `true` = use sample data (default for local dev) |
| `PORT` | No | HTTP server port (default `3001`) |
| `DATA_DIR` | No | Where records and cursors are saved (default `./data`) |
| `HUBSPOT_ACCESS_TOKEN` | Live mode | HubSpot private app access token |
| `STRIPE_SECRET_KEY` | Live mode | Stripe test secret key (`sk_test_...`) |
| `GOOGLE_CLIENT_ID` | Live mode | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Live mode | Google OAuth client secret |
| `GOOGLE_REFRESH_TOKEN` | Live mode | Google OAuth refresh token |
| `GOOGLE_CALENDAR_ID` | No | Calendar to sync (default `primary`) |
| `STALE_CURSOR_STATUS_CODES` | No | Status codes that trigger full backfill (default `410,401`) |

When `USE_MOCK_SOURCES=true`, API keys are not required.

To use real APIs, set:

```env
USE_MOCK_SOURCES=false
```

and fill in the credentials below.

---

## Running the app

### CLI scripts

| Command | Description |
|---------|-------------|
| `npm run sync` | Incremental sync for all 3 sources |
| `npm run sync:full` | Full backfill for all 3 sources |
| `npm run fetch:hubspot` | Sync HubSpot contacts only |
| `npm run fetch:payments` | Sync Stripe payment intents only |
| `npm run fetch:calendar` | Sync Google Calendar events only |
| `npm start` | Start the HTTP API server |

Add `--full` to any individual fetch script for a full backfill:

```powershell
node scripts/fetch-hubspot.js --full
```

### HTTP server

```powershell
npm start
```

Server runs at `http://localhost:3001` (or your `PORT` value).

---

## Connecting real data sources

### 1. HubSpot (CRM)

1. Go to [HubSpot Developers](https://developers.hubspot.com/) and create a free developer account.
2. Create a **Private App** with scopes:
   - `crm.objects.contacts.read`
3. Copy the **Access Token** into `.env`:

   ```env
   HUBSPOT_ACCESS_TOKEN=pat-na1-xxxxxxxx
   ```

4. Seed sample contacts in HubSpot (Contacts → Create contact) — add a few with name and email.

### 2. Stripe (payments)

1. Create a [Stripe account](https://dashboard.stripe.com/register).
2. Switch to **Test mode** in the dashboard.
3. Copy the **Secret key** (`sk_test_...`) into `.env`:

   ```env
   STRIPE_SECRET_KEY=sk_test_xxxxxxxx
   ```

4. Create a few test payment intents via the Stripe dashboard or CLI so there is data to sync.

### 3. Google Calendar (events)

1. Create a project in [Google Cloud Console](https://console.cloud.google.com/).
2. Enable the **Google Calendar API**.
3. Create **OAuth 2.0 credentials** (Desktop app or Web application).
4. Obtain a **refresh token** using the OAuth playground or a one-time auth script.
5. Add to `.env`:

   ```env
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret
   GOOGLE_REFRESH_TOKEN=your-refresh-token
   GOOGLE_CALENDAR_ID=primary
   ```

6. Add a few events to your Google Calendar.

### Switch to live mode

```env
USE_MOCK_SOURCES=false
```

Then run:

```powershell
npm run sync:full
```

---

## Normalized record schema

Every source is mapped to the same shape before storage:

```json
{
  "id": "hubspot:1001",
  "source": "hubspot",
  "sourceId": "1001",
  "type": "contact",
  "title": "Alice Nguyen",
  "email": "alice@example.com",
  "amount": null,
  "currency": null,
  "status": "customer",
  "startAt": null,
  "endAt": null,
  "updatedAt": "2025-06-10T08:00:00.000Z",
  "syncedAt": "2026-06-17T05:34:18.500Z",
  "raw": { }
}
```

| Field | HubSpot | Stripe | Calendar |
|-------|---------|--------|----------|
| `type` | `contact` | `payment` | `event` |
| `title` | first + last name | payment description | event summary |
| `email` | contact email | receipt email | organizer email |
| `amount` | — | amount in dollars | — |
| `startAt` / `endAt` | — | — | event start / end |

The `id` field (`source:sourceId`) is the unique key used for idempotent upserts.

---

## How the pipeline works

```
┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│   HubSpot   │   │   Stripe    │   │  G Calendar │
│  (contacts) │   │ (payments)  │   │   (events)  │
└──────┬──────┘   └──────┬──────┘   └──────┬──────┘
       │                 │                 │
       ▼                 ▼                 ▼
   Fetcher           Fetcher            Fetcher
   (incr/full)       (incr/full)        (incr/full)
       │                 │                 │
       ▼                 ▼                 ▼
   Normalizer        Normalizer         Normalizer
       │                 │                 │
       └────────────┬────┴────────────────┘
                    ▼
            RecordStore (upsert)
                    │
                    ▼
            data/records.json
```

### Incremental sync

Each source stores a cursor in `data/cursors.json`:

- **HubSpot** — timestamp of last modified contact
- **Stripe** — Unix timestamp of last payment intent
- **Calendar** — sync token or updated timestamp

On the next run, only records changed since the cursor are fetched.

### Stale cursor → full backfill

If an incremental request fails with a stale/expired token (HTTP 410, 401, or invalid Google sync token), the pipeline automatically retries with a **full fetch** instead of crashing or silently skipping data.

### Idempotent writes

`RecordStore.upsertRecords()` uses `id` (`source:sourceId`) as the key. Running sync twice updates existing rows — no duplicate records.

### Fault isolation

`syncPipeline.syncAll()` wraps each source in its own try/catch. If HubSpot is down, Stripe and Calendar still sync and their results are returned.

---

## HTTP API

Base URL: `http://localhost:3001`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/sync/run` | Sync all sources (incremental) |
| `POST` | `/sync/run?full=true` | Full backfill all sources |
| `POST` | `/sync/run/:source` | Sync one source (`hubspot`, `payments`, `calendar`) |
| `GET` | `/sync/records` | List all normalized records |
| `GET` | `/sync/records?source=hubspot` | Filter records by source |
| `GET` | `/sync/cursors` | View stored incremental cursors |

**Examples (PowerShell)**

```powershell
# Sync all sources
Invoke-RestMethod -Method POST -Uri http://localhost:3001/sync/run

# Full backfill
Invoke-RestMethod -Method POST -Uri "http://localhost:3001/sync/run?full=true"

# List records
Invoke-RestMethod -Uri http://localhost:3001/sync/records
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `Missing env for hubspot: HUBSPOT_ACCESS_TOKEN` | Set `USE_MOCK_SOURCES=true` or add the API key to `.env` |
| Sync returns 0 records on second run | Expected for incremental — only changed records are returned |
| Total records unchanged after re-sync | Expected — idempotent upsert updates in place |
| Google Calendar auth errors | Regenerate refresh token; ensure Calendar API is enabled |
| HubSpot 401 | Regenerate private app access token |
| Stripe 401 | Use test-mode secret key (`sk_test_...`) |

**Reset local data**

```powershell
Remove-Item -Recurse -Force .\data
npm run sync:full
```

---

## License

ISC
