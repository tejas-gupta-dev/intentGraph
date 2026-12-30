PRAGMA foreign_keys = ON;
CREATE TABLE projects (id TEXT PRIMARY KEY, name TEXT NOT NULL, original_request TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE requirements (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, text TEXT NOT NULL, source_quote TEXT NOT NULL, category TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'unclear', importance INTEGER NOT NULL DEFAULT 3, impact INTEGER NOT NULL DEFAULT 2, owner TEXT NOT NULL DEFAULT '', rationale TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE decisions (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, topic TEXT NOT NULL, question TEXT NOT NULL, priority TEXT NOT NULL DEFAULT 'Medium', status TEXT NOT NULL DEFAULT 'open', answer TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE deliverables (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, title TEXT NOT NULL, detail TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE graph_nodes (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, type TEXT NOT NULL, label TEXT NOT NULL, metadata TEXT NOT NULL DEFAULT '{}');
CREATE TABLE graph_edges (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, from_id TEXT NOT NULL REFERENCES graph_nodes(id) ON DELETE CASCADE, to_id TEXT NOT NULL REFERENCES graph_nodes(id) ON DELETE CASCADE, type TEXT NOT NULL, evidence TEXT NOT NULL DEFAULT '', confidence REAL NOT NULL DEFAULT 0.5);

CREATE TABLE project_versions (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, snapshot TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE INDEX idx_versions_project ON project_versions(project_id, id DESC);
CREATE INDEX idx_graph_nodes_project ON graph_nodes(project_id);
