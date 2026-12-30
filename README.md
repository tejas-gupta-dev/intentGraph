# IntentGraph X — deployable single-workspace product

IntentGraph X turns informal project requests into evidence-linked candidate requirements, review decisions, deliverables and a traceable requirement graph. This repository is a deployable, password-protected, single-workspace product build.

## What is implemented
- Request intake with preserved original wording.
- Candidate requirement extraction with stable IDs, exact source quotations, category, status, owner, importance and downstream-impact fields.
- Human confirmation workflow: extraction never auto-approves requirements.
- Decision room with answers and open/resolved state.
- Rule-based contradiction signals with both source quotations.
- Typed graph nodes and edges stored in SQLite.
- Scope-change impact simulation: lexical seed matching followed by breadth-first traversal of stored dependency relationships in both directions, with explainable paths.
- Deliverables checklist and editable engineering brief export.
- Persistent project list and autosave.
- Project version snapshots and restore API.
- SQLite online backup command.
- Basic password gate, request-size limits, rate limiting and security headers.
- Health endpoint and Docker/Render deployment configuration.

## Local setup
Requirements: Node.js 20 LTS or later.

```bash
npm install
cp .env.example .env
```
Set a strong `APP_PASSWORD` in `.env` before exposing the app on a network. Then run:

```bash
npm run dev
```
Open http://localhost:5173. API runs on port 4000. SQLite database is created automatically at `DATABASE_PATH`.

Production local run:
```bash
npm run build
npm start
```
Open http://localhost:4000.

## Password protection
Set `APP_PASSWORD` to a long unique secret. The server protects the frontend and API with HTTP Basic authentication. Your browser will request credentials; use any username and the configured password. This is a simple private single-workspace gate, not a multi-user identity system. Use HTTPS in deployment. Do not use a shared or weak password.

## API
- `GET /api/health`
- `POST /api/analyze` — `{ "request": "..." }`
- `GET /api/projects`
- `POST /api/projects` — `{ "id": "optional", "data": { ...analysis result... } }`
- `GET /api/projects/:id`
- `DELETE /api/projects/:id`
- `GET /api/projects/:id/versions`
- `POST /api/projects/:id/versions/:versionId/restore`
- `POST /api/projects/:id/simulate` — `{ "change": "..." }`

## Database and backups
SQLite uses WAL mode and foreign keys. The database, graph and version snapshots are persisted on disk. Back up the database regularly:

```bash
npm run backup
```
Or choose a path:
```bash
node server/backup.js ./backups/pre-deploy.sqlite
```

For Render, the included `render.yaml` provisions a persistent disk at `/app/data`. Set a strong `APP_PASSWORD` in the dashboard. SQLite is suitable for a small, single-instance workspace. Do not run multiple app instances against the same SQLite file. For multi-user collaboration, migrate to PostgreSQL and add per-user authorization.

## Docker
```bash
docker build -t intentgraph-x .
docker run -p 4000:4000 -e APP_PASSWORD='use-a-long-random-secret' -v intentgraph-data:/app/data intentgraph-x
```

## Tests
```bash
npm test
```

## Important product limitations
- Local requirement extraction is deterministic and heuristic. It is not a substitute for client review.
- Contradiction detection is rule-based and may miss conflicts or produce false positives.
- Scope simulation performs real graph traversal, but seed matching and inferred graph edges are heuristic. The result is a candidate impact map, not a causal or safety guarantee.
- Some inferred relationships are weakly supported lexical relationships. Inspect evidence and confidence before relying on them.
- The browser interface is a single-workspace interface. Basic Auth is not multi-user authentication, and there is no role-based access control or collaboration.
- This release does not include a hosted LLM integration. No API key is required for local analysis.
- Production readiness still requires a real deployment, HTTPS, a strong password, backups, monitoring, dependency updates and acceptance testing against actual user workflows.

Do not claim measured reduction in rework, validated prediction accuracy or fully automated requirements correctness.

## Final-round intelligence and collaboration upgrade

- Optional OpenAI-compatible LLM suggestions for semantic requirement relationships, possible contradictions and acceptance tests.
- Every generated item is stored as `pending`; reviewers explicitly accept or reject it. Accepted relationship suggestions are inserted into the graph only after adjudication.
- Client approval states (`approved`, `changes_requested`, `rejected`) and comments are persisted with reviewer/author attribution.
- Scope simulation results can be saved as sequential, versioned impact reports.
- LLM confidence is an uncalibrated model estimate, not a validated probability. Suggestions are not automatically accepted and do not establish causal impact.

Configure on the server in `.env`:

```env
OPENAI_API_KEY=your_provider_api_key
LLM_MODEL=gpt-4.1-mini
# Optional for a compatible provider:
# LLM_BASE_URL=https://api.openai.com/v1
```

Restart the API after changing `.env`. Never put the key in React/Vite variables, browser code, GitHub, screenshots or a public repository. Use a restricted project key, usage limits and billing alerts. If no key is configured, the existing deterministic workflow remains usable and the semantic suggestion endpoint returns a clear configuration message.

New endpoints:
- `POST /api/projects/:id/intelligence/suggest`
- `GET /api/projects/:id/reviews`
- `POST /api/projects/:id/reviews/:reviewId/adjudicate`
- `POST /api/projects/:id/comments` and `GET /api/projects/:id/comments`
- `POST /api/projects/:id/approvals` and `GET /api/projects/:id/approvals`
- `POST /api/projects/:id/impact-reports` and `GET /api/projects/:id/impact-reports`

**Collaboration limitation:** reviewer names are attribution fields behind the existing shared Basic Auth gate, not independently authenticated identities. This is a single-workspace prototype, not secure multi-tenant client collaboration. Add real accounts, role-based permissions, invitation flow, audit controls and PostgreSQL before exposing sensitive client projects to multiple organisations.

**Evaluation requirement:** before presenting semantic quality as evaluated, create a labelled benchmark of requirement pairs and contradiction cases, split it into development and held-out test sets, and report precision, recall and F1 with reviewer agreement. No such benchmark is bundled, so no NLP quality score is claimed.


## Adaption Labs integration

IntentGraph X can use the Adaption Labs Responses API for semantic relationship suggestions, contradiction candidates and acceptance-test drafts. The integration runs only on the Express server; the API key is never sent to the browser.

1. Sign in to [Adaption](https://adaptionlabs.ai/).
2. Open **Settings → API keys**, create a key and copy it immediately (the key is not shown again).
3. Put it in `.env` as `ADAPTION_API_KEY=...`.
4. Set `ADAPTION_MODEL=qwen3.5-397b` or another model identifier available to your Adaption account.
5. Restart the server and open **Client & AI review → Generate semantic suggestions + acceptance tests**.

The server calls `POST https://api.adaptionlabs.ai/api/v1/responses` with bearer authentication. Adaption is preferred when `ADAPTION_API_KEY` is set. If it is absent, the existing OpenAI-compatible integration can be used through `OPENAI_API_KEY`. The LLM outputs remain unvalidated suggestions: reviewers must verify evidence and adjudicate each item. Model confidence is not a calibrated probability.

Official references: [Adaption Inference Stacks quickstart](https://docs.adaptionlabs.ai/inference-stacks/quickstart/) and [Responses API](https://docs.adaptionlabs.ai/api/resources/responses/methods/create).
#   i n t e n t G r a p h  
 #   i n t e n t G r a p h  
 #   i n t e n t G r a p h  
 