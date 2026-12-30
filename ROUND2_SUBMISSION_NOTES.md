# Round 2 implementation notes

## Completed in this source package
- Evidence-preserving requirement extraction and human confirmation.
- Typed graph node and edge model persisted in SQLite.
- Scope-change simulation that seeds candidate requirements and traverses outgoing graph relationships using breadth-first search.
- Potential contradiction detection with the two conflicting source quotations.
- Persistent projects, requirements, decisions, deliverables, graph nodes and graph edges.
- Decision room, transparent priority heuristic and deliverables.
- Project list and server-backed project loading/autosave.

## Three Round 3 improvements
1. Replace SQLite with PostgreSQL for multi-user deployment and add authentication/authorization.
2. Improve semantic relation and contradiction detection with evaluated NLP/LLM suggestions and human adjudication.
3. Build client approval, comments, decision ownership, acceptance-test generation and versioned change-impact reports.

## Limitations
Text similarity and rule-based contradiction checks remain heuristics. Scope impact is graph traversal over available edges; completeness depends on graph quality. Do not claim causal prediction or validated risk scoring.
