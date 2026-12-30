import { detectContradictions } from "./analyzer.js";
import { randomUUID } from "node:crypto";

import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
const file=process.env.DATABASE_PATH||"./data/intentgraph.sqlite";
fs.mkdirSync(path.dirname(path.resolve(file)),{recursive:true});
export const db=new Database(file);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(`
CREATE TABLE IF NOT EXISTS projects(
 id TEXT PRIMARY KEY, name TEXT NOT NULL, original_request TEXT NOT NULL,
 summary TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS requirements(
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 text TEXT NOT NULL, source_quote TEXT NOT NULL, category TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'unclear', importance INTEGER NOT NULL DEFAULT 3,
 impact INTEGER NOT NULL DEFAULT 2, owner TEXT NOT NULL DEFAULT '',
 rationale TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS decisions(
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 topic TEXT NOT NULL, question TEXT NOT NULL, priority TEXT NOT NULL DEFAULT 'Medium',
 status TEXT NOT NULL DEFAULT 'open', answer TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS deliverables(
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 title TEXT NOT NULL, detail TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS graph_nodes(
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 type TEXT NOT NULL, label TEXT NOT NULL, metadata TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS project_versions(
 id INTEGER PRIMARY KEY AUTOINCREMENT, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 snapshot TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS graph_edges(
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 from_id TEXT NOT NULL REFERENCES graph_nodes(id) ON DELETE CASCADE,
 to_id TEXT NOT NULL REFERENCES graph_nodes(id) ON DELETE CASCADE,
 type TEXT NOT NULL, evidence TEXT NOT NULL DEFAULT '', confidence REAL NOT NULL DEFAULT 0.5,
 UNIQUE(project_id,from_id,to_id,type)
);
CREATE INDEX IF NOT EXISTS idx_req_project ON requirements(project_id);
CREATE INDEX IF NOT EXISTS idx_dec_project ON decisions(project_id);
CREATE INDEX IF NOT EXISTS idx_edge_project ON graph_edges(project_id);
CREATE TABLE IF NOT EXISTS reviews(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, kind TEXT NOT NULL, payload TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', reviewer TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS comments(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, target_type TEXT NOT NULL, target_id TEXT NOT NULL, author TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS approvals(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, approver TEXT NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS impact_reports(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, version INTEGER NOT NULL, change_text TEXT NOT NULL, report_json TEXT NOT NULL, reviewer TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_reviews_project ON reviews(project_id,created_at);
CREATE INDEX IF NOT EXISTS idx_comments_project ON comments(project_id,created_at);
CREATE INDEX IF NOT EXISTS idx_reports_project ON impact_reports(project_id,version);
`);
const key=(projectId,localId)=>`${projectId}::${localId}`;
const local=(projectId,storedId)=>storedId.startsWith(`${projectId}::`)?storedId.slice(projectId.length+2):storedId;
export function saveProject(data,id=randomUUID()){
 const now=new Date().toISOString();
 const tx=db.transaction(()=>{
  db.prepare(`INSERT INTO projects(id,name,original_request,summary,created_at,updated_at)
  VALUES(@id,@name,@original_request,@summary,@created_at,@updated_at)
  ON CONFLICT(id) DO UPDATE SET name=excluded.name,original_request=excluded.original_request,summary=excluded.summary,updated_at=excluded.updated_at`).run({
   id,name:data.projectTitle||"Untitled project",original_request:data.originalRequest,summary:data.summary,created_at:now,updated_at:now
  });
  // Preserve a recoverable project snapshot before replacing its child records.
  const previous=db.prepare("SELECT * FROM projects WHERE id=?").get(id);
  if(previous){
   const latest=db.prepare("SELECT created_at FROM project_versions WHERE project_id=? ORDER BY id DESC LIMIT 1").get(id);
   // Avoid producing a version for every autosave keystroke; preserve at most one snapshot per 30 seconds.
   if(!latest||Date.now()-Date.parse(latest.created_at)>30000){
    const snapshot={
     project:previous,
     requirements:db.prepare("SELECT * FROM requirements WHERE project_id=?").all(id),
     decisions:db.prepare("SELECT * FROM decisions WHERE project_id=?").all(id),
     deliverables:db.prepare("SELECT * FROM deliverables WHERE project_id=?").all(id),
     nodes:db.prepare("SELECT * FROM graph_nodes WHERE project_id=?").all(id),
     edges:db.prepare("SELECT * FROM graph_edges WHERE project_id=?").all(id)
    };
    db.prepare("INSERT INTO project_versions(project_id,snapshot,created_at) VALUES(?,?,?)").run(id,JSON.stringify(snapshot),now);
    db.prepare("DELETE FROM project_versions WHERE project_id=? AND id NOT IN (SELECT id FROM project_versions WHERE project_id=? ORDER BY id DESC LIMIT 50)").run(id,id);
   }
  }
  // Delete edges before nodes to respect foreign-key constraints.
  for(const t of ["graph_edges","graph_nodes","requirements","decisions","deliverables"])db.prepare(`DELETE FROM ${t} WHERE project_id=?`).run(id);
  const insReq=db.prepare(`INSERT INTO requirements VALUES(@id,@project_id,@text,@source_quote,@category,@status,@importance,@impact,@owner,@rationale,@created_at,@updated_at)`);
  for(const x of data.requirements||[])insReq.run({id:key(id,x.id),project_id:id,text:x.text,source_quote:x.sourceQuote,category:x.category,status:x.status,importance:x.importance||3,impact:x.impact||2,owner:x.owner||"",rationale:x.rationale||"",created_at:now,updated_at:now});
  const insDec=db.prepare(`INSERT INTO decisions VALUES(@id,@project_id,@topic,@question,@priority,@status,@answer,@created_at,@updated_at)`);
  for(const x of data.decisions||[])insDec.run({id:key(id,x.id),project_id:id,topic:x.topic,question:x.question,priority:x.priority,status:x.status||"open",answer:x.answer||"",created_at:now,updated_at:now});
  const insDel=db.prepare(`INSERT INTO deliverables VALUES(@id,@project_id,@title,@detail,@done,@created_at,@updated_at)`);
  for(const x of data.deliverables||[])insDel.run({id:key(id,x.id),project_id:id,title:x.title,detail:x.detail,done:x.done?1:0,created_at:now,updated_at:now});
  const insNode=db.prepare(`INSERT INTO graph_nodes VALUES(@id,@project_id,@type,@label,@metadata)`);
  for(const x of data.graph?.nodes||[])insNode.run({id:key(id,x.id),project_id:id,type:x.type,label:x.label,metadata:JSON.stringify(x.metadata||{})});
  const insEdge=db.prepare(`INSERT INTO graph_edges VALUES(@id,@project_id,@from_id,@to_id,@type,@evidence,@confidence)`);
  for(const [i,x] of (data.graph?.edges||[]).entries())insEdge.run({id:`${id}-E${i+1}`,project_id:id,from_id:key(id,x.from),to_id:key(id,x.to),type:x.type,evidence:x.evidence||"",confidence:x.confidence??0.5});
 });
 tx();return id;
}
export function getProject(id){
 const p=db.prepare("SELECT * FROM projects WHERE id=?").get(id);if(!p)return null;
 const requirements=db.prepare("SELECT * FROM requirements WHERE project_id=?").all(id).map(x=>({...x,id:local(id,x.id),sourceQuote:x.source_quote,source_quote:undefined}));
 const decisions=db.prepare("SELECT * FROM decisions WHERE project_id=?").all(id).map(x=>({...x,id:local(id,x.id)}));
 const deliverables=db.prepare("SELECT * FROM deliverables WHERE project_id=?").all(id).map(x=>({...x,id:local(id,x.id),done:!!x.done}));
 const nodes=db.prepare("SELECT * FROM graph_nodes WHERE project_id=?").all(id).map(x=>({...x,id:local(id,x.id),metadata:JSON.parse(x.metadata)}));
 const edges=db.prepare("SELECT id,from_id,to_id,type,evidence,confidence FROM graph_edges WHERE project_id=?").all(id).map(x=>({...x,from:local(id,x.from_id),to:local(id,x.to_id),from_id:undefined,to_id:undefined}));
 return {...p,projectTitle:p.name,originalRequest:p.original_request,requirements,decisions,deliverables,graph:{nodes,edges},contradictions:detectContradictions(requirements),clientQuestions:decisions.map(x=>x.question)};
}
export function listProjects(){return db.prepare("SELECT id,name,created_at,updated_at FROM projects ORDER BY updated_at DESC").all()}
export function listVersions(id){return db.prepare("SELECT id,created_at FROM project_versions WHERE project_id=? ORDER BY id DESC LIMIT 50").all(id)}
export function restoreVersion(projectId,versionId){
 const row=db.prepare("SELECT snapshot FROM project_versions WHERE id=? AND project_id=?").get(versionId,projectId);
 if(!row)return false;
 const snap=JSON.parse(row.snapshot),now=new Date().toISOString();
 const data={projectTitle:snap.project.name,originalRequest:snap.project.original_request,summary:snap.project.summary,
 requirements:snap.requirements.map(x=>({...x,id:local(projectId,x.id),sourceQuote:x.source_quote})),decisions:snap.decisions.map(x=>({...x,id:local(projectId,x.id)})),deliverables:snap.deliverables.map(x=>({...x,id:local(projectId,x.id),done:!!x.done})),
 graph:{nodes:snap.nodes.map(x=>({...x,id:local(projectId,x.id),metadata:JSON.parse(x.metadata)})),edges:snap.edges.map(x=>({from:local(projectId,x.from_id),to:local(projectId,x.to_id),type:x.type,evidence:x.evidence,confidence:x.confidence}))}};
 saveProject(data,projectId);return true;
}
export function deleteProject(id){return db.prepare("DELETE FROM projects WHERE id=?").run(id).changes>0}
