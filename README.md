# IntentGraph X
### Engineering the Uncertainty Out of Software Development.

<p align="center">
  <strong>From unstructured client intent to evidence-linked, dependency-aware engineering specifications.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/AI-Assisted%20Engineering-6366F1?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Architecture-Graph--Based-0EA5E9?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Decision%20Model-Human--Adjudicated-16A34A?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Deployment-Docker%20%7C%20Render-64748B?style=for-the-badge" />
</p>

**IntentGraph X** is an AI-assisted requirement intelligence platform designed to address one of the most persistent sources of software engineering failure: uncertainty in requirements and the inability to reliably trace the consequences of changing them.

It transforms informal client requests into structured, evidence-linked requirements and models their relationships through a **Requirement Uncertainty Graph (RUG)**.

Rather than treating requirements as isolated statements in static documents, IntentGraph X represents the engineering specification as an interconnected system of requirements, decisions, evidence, constraints, deliverables and acceptance criteria.

The result is an inspectable engineering workflow in which requirement changes can be analyzed against recorded dependencies, potential contradictions can be surfaced, and engineering decisions can be reviewed before implementation.

---

# 01 — The Engineering Problem

Software projects rarely begin with complete, unambiguous specifications.

They begin with conversations, messages, incomplete briefs and evolving expectations.

This creates several interconnected engineering problems:

| Problem | Engineering consequence |
|---|---|
| Ambiguous client intent | Incomplete or misinterpreted requirements |
| Undocumented decisions | Untraceable assumptions |
| Contradictory requirements | Conflicting implementation expectations |
| Hidden dependencies | Unexpected downstream changes |
| Scope evolution | Uncontrolled specification drift |
| Weak acceptance criteria | Difficult verification and sign-off |

Traditional requirement-management tools primarily organize requirements and tasks. IntentGraph X focuses on the relationships and uncertainty that exist underneath those records.

**Core engineering question:**

*When a requirement changes, what else might need to change, why does it need to change, and which evidence supports that conclusion?*

---

# 02 — System Design and Core Innovation

## The Requirement Uncertainty Graph (RUG)

The central architectural concept is a typed, evidence-linked requirement graph.

Instead of representing a project as a flat requirement list, the system models its engineering knowledge as a graph:

\[
G = (V,E,\tau_V,\tau_E,P)
\]

Where:

- \(V\): Requirement and engineering entities.
- \(E\): Relationships between entities.
- \(\tau_V\): Node-type mapping.
- \(\tau_E\): Relationship-type mapping.
- \(P\): Provenance and supporting evidence associated with graph records.

### Graph node taxonomy

| Node type | Representation |
|---|---|
| Requirement | Functional or non-functional requirement |
| Decision | Explicit or unresolved engineering decision |
| Evidence | Original client statement or supporting quotation |
| Deliverable | Expected engineering output |
| Acceptance criterion | Verifiable condition of completion |

### Typed relationship taxonomy

| Relationship | Engineering meaning |
|---|---|
| `derived_from` | Requirement originates from evidence |
| `depends_on` | One requirement depends on another |
| `conflicts_with` | Potentially incompatible requirements |
| `constrains` | Requirement limits another engineering element |
| `may_affect` | Potential downstream impact |

The graph provides a structured foundation for requirement traceability and explainable change-impact exploration.

Importantly, inferred relationships are treated as reviewable suggestions rather than unquestionable facts.

---

# 03 — Technical Intelligence Pipeline

The platform follows a staged workflow:

```text
Unstructured Client Request
            |
            v
     Request Preservation
            |
            v
    Requirement Extraction
            |
            v
 Evidence & Provenance Mapping
            |
            v
  Candidate Requirement Model
            |
            v
 Semantic / Rule-Based Analysis
            |
            v
 Contradiction & Dependency Review
            |
            v
     Human Adjudication
            |
            v
   Requirement Uncertainty Graph
            |
            v
     Scope Change Simulation
            |
            v
 Versioned Engineering Specification
```

Each stage preserves the distinction between extracted information, inferred relationships and human-approved engineering decisions.

## 3.1 Evidence-linked requirement extraction

The system transforms informal project descriptions into candidate requirement records.

Each candidate can contain:

- Stable requirement identifier.
- Original source quotation.
- Requirement category.
- Importance and ownership.
- Review status.
- Downstream-impact metadata.

Original client wording is preserved to maintain traceability between the source request and the resulting engineering specification.

Requirement extraction does not automatically imply requirement approval.

## 3.2 Semantic relationship intelligence

An optional LLM integration generates candidate relationships between requirements.

Potential relationships include dependency, constraint, derivation and possible conflict.

Each suggestion is subject to reviewer adjudication:

\[
S_i \in \{\text{Pending},\text{Accepted},\text{Rejected}\}
\]

Accepted relationships can be incorporated into the graph. Rejected suggestions remain excluded from the approved graph.

This separates model-generated hypotheses from accepted engineering knowledge.

## 3.3 Contradiction analysis

IntentGraph X combines deterministic rule-based checks with optional LLM-assisted contradiction suggestions.

For example:

**Requirement A:** Customers must complete authentication before purchasing.

**Requirement B:** Customers must be able to purchase without registering or logging in.

The system can identify these as potentially incompatible requirements and expose the original supporting statements.

The platform does not silently resolve contradictions. It preserves them for explicit human review.

## 3.4 Scope-change impact analysis

This is one of the central engineering capabilities of IntentGraph X.

Given a proposed change, the system:

1. Processes the proposed change.
2. Identifies candidate matching requirement nodes through lexical matching.
3. Uses those nodes as traversal seeds.
4. Performs breadth-first traversal across stored graph relationships.
5. Produces potentially affected nodes and explainable dependency paths.

For a graph \(G=(V,E)\), let \(S\) represent the matching seed nodes.

The candidate reachable set is:

\[
R(S)=\{v\in V\mid \exists s\in S,\;s\leadsto v\}
\]

The implementation also considers relationships in the reverse direction when traversing stored dependencies.

The resulting impact map is intended to expose potentially relevant engineering dependencies, not establish causal relationships.

### Impact review dimensions

- Functional requirements.
- Technical dependencies.
- Security and privacy.
- Budget implications.
- Delivery constraints.
- Acceptance criteria.
- Affected deliverables.

The project owner must review inferred relationships and decide which consequences should be incorporated into the revised specification.

---

# 04 — Human-Adjudicated Engineering Workflow

IntentGraph X follows an assisted-intelligence model rather than an autonomous approval model.

| System responsibility | Human responsibility |
|---|---|
| Extract candidate requirements | Verify interpretation |
| Suggest semantic relationships | Accept or reject relationships |
| Surface possible contradictions | Resolve conflicting expectations |
| Generate acceptance-test drafts | Verify test completeness |
| Identify potential impact paths | Approve actual scope changes |
| Prepare engineering reports | Sign off on the revised specification |

### Review and approval lifecycle

```text
Candidate
    |
    v
Pending Review
    |
    +----------+-------------+
    |          |             |
    v          v             v
 Accepted   Changes       Rejected
            Requested
    |
    v
 Approved Engineering Record
```

Client approval states include:

- `approved`
- `changes_requested`
- `rejected`

Reviewer attribution and comments are persisted within the single-workspace application.

---

# 05 — Acceptance-Test Intelligence

IntentGraph X can generate draft acceptance criteria and test scenarios from project requirements.

The generation workflow can cover:

- Positive test scenarios.
- Negative test scenarios.
- Boundary conditions.
- Expected system behaviour.
- Requirement-to-test traceability.

Example:

**Requirement:** Customers must be able to complete guest checkout.

Potential acceptance scenarios:

| Scenario | Expected behaviour |
|---|---|
| Valid guest checkout | Order is created successfully |
| Invalid payment | Transaction failure is handled |
| Missing mandatory delivery information | Validation error is displayed |
| Guest order tracking | Secure tracking mechanism is available |

Generated tests are drafts and require engineering review before being treated as authoritative acceptance criteria.

---

# 06 — Versioned Specification and Change Intelligence

Requirements evolve. IntentGraph X maintains project versions and supports restoration of previously saved project states.

Scope-impact reports can be stored sequentially to preserve a record of proposed changes and reviewed consequences.

The objective is to maintain a traceable history of:

- Original client request.
- Candidate requirements.
- Human decisions.
- Graph relationships.
- Proposed scope changes.
- Reviewed impact results.
- Revised engineering specifications.

This creates a foundation for change governance and engineering accountability.

---

# 07 — System Architecture

```text
                    CLIENT
                      |
                      v
             REACT APPLICATION
                      |
                      v
               EXPRESS API
                      |
         +------------+------------+
         |                         |
         v                         v
  REQUIREMENT ENGINE          AI ADAPTER
         |                         |
         |                  +------+
         |                  |
         |             ADAPTION LABS
         |             RESPONSES API
         |                  |
         |             OPTIONAL
         |             OPENAI-COMPATIBLE
         |             PROVIDER
         |                  |
         +---------+--------+
                   |
                   v
          HUMAN ADJUDICATION
                   |
                   v
        REQUIREMENT GRAPH MODEL
                   |
          +--------+---------+
          |        |         |
          v        v         v
       Decisions Deliverables Reviews
          |
          v
      GRAPH TRAVERSAL
          |
          v
    IMPACT REPORT ENGINE
          |
          v
       SQLITE STORAGE
```

### Architectural components

| Component | Responsibility |
|---|---|
| React + Vite | Requirement review and project interface |
| Express.js | API orchestration and application logic |
| Requirement analyzer | Candidate requirement extraction |
| AI provider adapter | Optional LLM inference |
| Graph model | Typed dependency and provenance records |
| Traversal engine | Candidate change-impact exploration |
| Adjudication workflow | Human approval and rejection |
| SQLite | Persistent project and graph storage |
| Docker | Containerized deployment |
| Render | Hosted application deployment |

---

# 08 — Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite |
| Backend | Node.js, Express.js |
| Database | SQLite, WAL mode |
| Graph processing | Typed graph model, BFS traversal |
| AI inference | Adaption Labs Responses API, OpenAI-compatible provider |
| Infrastructure | Docker, Render |
| Application security | HTTP Basic Authentication, rate limiting, security headers |

---

# 09 — Installation and Execution

### Prerequisites

- Node.js 20 LTS or later.
- npm.
- Git.

### Clone repository

```bash
git clone https://github.com/tejas-gupta-dev/intentGraph.git

cd intentGraph

npm install
```

### Configure environment

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Set a unique password:

```env
APP_PASSWORD=your_strong_unique_password
```

### Start development

```bash
npm run dev
```

Application:

```text
http://localhost:5173
```

Backend:

```text
http://localhost:4000
```

### Production execution

```bash
npm run build
npm start
```

Production application:

```text
http://localhost:4000
```

---

# 10 — AI Provider Configuration

## Adaption Labs

IntentGraph X supports the Adaption Labs Responses API as an optional inference provider.

Configure server-side environment variables:

```env
ADAPTION_API_KEY=your_adaption_api_key
ADAPTION_MODEL=your_supported_model_identifier
```

The backend sends requests to:

```text
POST https://api.adaptionlabs.ai/api/v1/responses
```

Official documentation:

- https://docs.adaptionlabs.ai/inference-stacks/quickstart/
- https://docs.adaptionlabs.ai/api/resources/responses/methods/create

## OpenAI-compatible provider

```env
OPENAI_API_KEY=your_provider_api_key
LLM_MODEL=gpt-4.1-mini
LLM_BASE_URL=https://api.openai.com/v1
```

Provider credentials are stored exclusively on the backend.

The deterministic workflow remains available without an external AI key.

LLM-generated content remains subject to human review.

---

# 11 — API Surface

### Core project operations

| Method | Endpoint |
|---|---|
| GET | `/api/health` |
| POST | `/api/analyze` |
| GET | `/api/projects` |
| POST | `/api/projects` |
| GET | `/api/projects/:id` |
| DELETE | `/api/projects/:id` |
| GET | `/api/projects/:id/versions` |
| POST | `/api/projects/:id/versions/:versionId/restore` |
| POST | `/api/projects/:id/simulate` |

### Intelligence and review operations

| Method | Endpoint |
|---|---|
| POST | `/api/projects/:id/intelligence/suggest` |
| GET | `/api/projects/:id/reviews` |
| POST | `/api/projects/:id/reviews/:reviewId/adjudicate` |
| POST | `/api/projects/:id/comments` |
| GET | `/api/projects/:id/comments` |
| POST | `/api/projects/:id/approvals` |
| GET | `/api/projects/:id/approvals` |
| POST | `/api/projects/:id/impact-reports` |
| GET | `/api/projects/:id/impact-reports` |

---

# 12 — Persistence, Deployment and Security

### SQLite

The database uses SQLite with WAL mode and foreign-key enforcement.

Database backup:

```bash
npm run backup
```

Custom backup destination:

```bash
node server/backup.js ./backups/pre-deploy.sqlite
```

### Docker

```bash
docker build -t intentgraph-x .
```

```bash
docker run -p 4000:4000 \
  -e APP_PASSWORD='your-strong-secret' \
  -v intentgraph-data:/app/data \
  intentgraph-x
```

### Render

The project includes Docker and Render deployment configuration.

Deployment requirements:

1. Connect the GitHub repository.
2. Create a Docker Web Service.
3. Configure application secrets.
4. Configure persistent storage at `/app/data`.
5. Deploy and verify the hosted application.

### Security model

The current release implements:

- HTTP Basic Authentication.
- Server-side API credential handling.
- Security headers.
- Request-size limits.
- Rate limiting.
- SQLite persistence and backup support.

This is a password-protected single-workspace deployment, not a multi-tenant security architecture.

Sensitive production workloads require individual user authentication, authorization, access controls and audit logging.

---

# 13 — Evaluation and Verification

IntentGraph X distinguishes implementation capability from experimentally validated performance.

The following evaluation areas are proposed for systematic verification:

| Evaluation area | Measurement approach |
|---|---|
| Requirement extraction | Precision, recall and F1 against annotated requirements |
| Semantic relationships | Labelled relationship-pair evaluation |
| Contradiction detection | Precision, recall and F1 on annotated conflicts |
| Reviewer consistency | Inter-reviewer agreement |
| Impact analysis | Coverage against manually reviewed dependency maps |
| Acceptance-test generation | Requirement coverage and expert review |

A labelled benchmark with development and held-out test sets is required before reporting validated NLP performance.

No calibrated risk probability, causal prediction accuracy or measured reduction in software rework is claimed.

### Known limitations

- Extraction and lexical matching are heuristic.
- Rule-based contradiction detection may miss conflicts.
- LLM suggestions can be incorrect or incomplete.
- Model confidence is not calibrated.
- Impact traversal is limited by the quality and completeness of stored graph relationships.
- Reverse traversal exposes candidate dependencies but does not prove causality.
- The application currently uses SQLite and a shared Basic Auth gate.
- Reviewer attribution does not establish independently authenticated identities.
- Production-grade multi-tenant collaboration is not implemented.

---

# 14 — Engineering Roadmap

### Phase I — Requirement Intelligence
- Evidence-linked requirement extraction.
- Typed requirement graph.
- Deterministic contradiction signals.
- Human confirmation workflow.

### Phase II — Semantic Intelligence
- LLM-assisted relationship discovery.
- Contradiction suggestions.
- Reviewer adjudication.
- Acceptance-test generation.
- Benchmark-driven evaluation.

### Phase III — Change Governance
- Client approval workflows.
- Decision ownership.
- Versioned impact reporting.
- Traceable specification changes.

### Phase IV — Production Evolution
- PostgreSQL migration.
- Multi-user authentication.
- Role-based authorization.
- Organizational workspaces.
- Audit trails.
- Scalable graph and semantic retrieval infrastructure.

---

# 15 — Project Vision

IntentGraph X explores a different way to manage software engineering requirements.

Instead of asking only what the client wants built, it makes the engineering team examine:

- What evidence supports each requirement?
- Which requirements depend on one another?
- Where are the unresolved decisions?
- Which statements may contradict each other?
- What could be affected by a proposed scope change?
- Which acceptance conditions demonstrate completion?

The long-term vision is to build an engineering intelligence layer between human intent and software implementation.

**IntentGraph X does not attempt to replace engineering judgment. It aims to make that judgment more informed, traceable and defensible.**

---

## Project Information

| Field | Details |
|---|---|
| Project | IntentGraph X |
| Developer | Tejas Gupta |
| Repository | [GitHub](https://github.com/tejas-gupta-dev/intentGraph) |
| Domain | AI-Assisted Software Engineering |
| Core innovation | Requirement Uncertainty Graph |
| Deployment | Docker / Render |
| Product stage | Deployable single-workspace prototype |
| AI model integration | Optional Adaption Labs Responses API |

**IntentGraph X — Engineering the uncertainty out of software development.**
