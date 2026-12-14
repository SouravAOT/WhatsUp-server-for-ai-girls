# WhatsUp AI Backend

A separate Node.js service for the WhatsUp app's fictional AI characters. This repository is **not** the Android app and does not replace the existing user-to-user messaging server.

## Important behaviour and limitations

- Character profiles are AI/virtual characters. The app must disclose this clearly in profile details.
- Chat history and long-term user memory should remain on the user's device. The app sends only the current message plus the relevant local conversation context/memory needed for a reply.
- This service stores pending scheduled-reply jobs on its mounted persistent disk. It does not store full chat history.
- The queue can survive a server restart when the Render persistent disk is active.
- A reply cannot be delivered to a fully closed app by ordinary HTTP polling. To deliver while the app is closed, the Android app must register an FCM token and this server needs a securely configured Firebase service account. FCM delivery is intentionally left unconfigured until credentials and app-side notification handling are supplied.
- Do not commit `.env`, API keys, Firebase service-account JSON, or private credentials to GitHub.

## Local setup

1. Install Node.js 20 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and fill in `GROQ_API_KEY` and a strong `APP_API_TOKEN`.
4. Run `npm start`.
5. Check `GET /health`.

## Render setup

1. Create a new, separate GitHub repository and upload the extracted contents of this ZIP.
2. Create a new Render Web Service from that repository.
3. Add `GROQ_API_KEY` and `APP_API_TOKEN` as secret environment variables.
4. Ensure the persistent disk is attached at `/var/data`.
5. Deploy and test `GET /health`.

The Render persistent disk may require a paid Render plan. Without persistent storage, queued jobs can be lost when the instance restarts.

## API

All `/v1/*` endpoints require:

`Authorization: Bearer YOUR_APP_API_TOKEN`

- `GET /health` — health check.
- `GET /v1/bots` — public bot profile metadata.
- `POST /v1/chat` — generate a response and schedule its delivery.
- `GET /v1/jobs/:jobId` — check a scheduled reply's status.
- `GET /v1/jobs?userId=...` — list pending/completed jobs for one user.
- `POST /v1/jobs/:jobId/ack` — acknowledge that the app received the reply.

### POST /v1/chat body

```json
{
  "userId": "app-user-id",
  "botId": "sanzana",
  "message": "Hi",
  "conversationHistory": [
    {"role": "user", "content": "Hello"},
    {"role": "assistant", "content": "Hey"}
  ],
  "localMemory": ["The user prefers short replies"],
  "isFirstMessage": true,
  "rapportLevel": 0
}
```

The app should keep `conversationHistory` and `localMemory` locally. Send only the minimum relevant context. `rapportLevel` is a client-calculated integer from 0 to 100; never use it to pressure users or simulate dependency.

The response includes `jobId`, `scheduledFor`, and `delaySeconds`. The app can poll the job endpoint while open. FCM delivery needs a separate app-side integration.

## Character timing configuration

Timings are randomized on the server:
- Sanzana: first response 12–20 minutes; later responses 1–2 minutes.
- Shreya: 1–3 minutes.
- Payel: first/return-after-long-gap 1–5 hours; active conversation 10–15 minutes.
- Cutie Megha: normal 1–12 hours; after sustained friendly rapport (rapportLevel >= 80) 5–10 minutes.

These are fictional pacing settings, not claims that a real person is typing. Users should be able to see and control delayed-reply behaviour.

## Folder layout

- `src/server.js` — Express server and API routes.
- `src/auth.js` — shared-token API protection.
- `src/bots.js` — bot configuration loader.
- `src/groq.js` — Groq chat completion.
- `src/scheduler.js` — durable JSON-file job queue.
- `src/storage.js` — queue persistence.
- `bots/*/personality.json` — each character's profile and prompt.
