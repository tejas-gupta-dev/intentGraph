
import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {timingSafeEqual} from "node:crypto";
import {analyzeLocal,simulateScope} from "./analyzer.js";
import {saveProject,getProject,listProjects,deleteProject,listVersions,restoreVersion,db} from "./db.js";
import {llmJson} from "./intelligence.js";
import {randomUUID} from "node:crypto";

const app=express(),port=Number(process.env.PORT||4000);
const allowedOrigin=(process.env.APP_ORIGIN||"").trim();
const appPassword=(process.env.APP_PASSWORD||"").trim();
const maxRequests=Number(process.env.RATE_LIMIT_PER_MINUTE||60);
const hits=new Map();

app.disable("x-powered-by");
app.use((req,res,next)=>{
 res.setHeader("X-Content-Type-Options","nosniff");
 res.setHeader("Referrer-Policy","strict-origin-when-cross-origin");
 res.setHeader("X-Frame-Options","DENY");
 res.setHeader("Permissions-Policy","camera=(), microphone=(), geolocation=()");
 if(process.env.NODE_ENV==="production")res.setHeader("Strict-Transport-Security","max-age=31536000; includeSubDomains");
 next();
});
app.use(cors({origin:allowedOrigin||false,credentials:false}));
app.use(express.json({limit:"256kb"}));
app.use((req,res,next)=>{
 const key=req.ip||"unknown",now=Date.now(),prior=hits.get(key)||[];
 const fresh=prior.filter(t=>now-t<60000);
 if(fresh.length>=maxRequests)return res.status(429).json({error:"Too many requests. Please wait and try again."});
 fresh.push(now);hits.set(key,fresh);next();
});
function safeEqual(a,b){
 const x=Buffer.from(a),y=Buffer.from(b);
 return x.length===y.length&&timingSafeEqual(x,y);
}
app.use((req,res,next)=>{
 if(!appPassword||req.path==="/api/health")return next();
 const header=req.headers.authorization||"";
 if(!header.startsWith("Basic "))return res.status(401).set("WWW-Authenticate",'Basic realm="IntentGraph X"').json({error:"Authentication required. Configure APP_PASSWORD and sign in."});
 let decoded="";
 try{decoded=Buffer.from(header.slice(6),"base64").toString("utf8")}catch{}
 const supplied=decoded.includes(":")?decoded.slice(decoded.indexOf(":")+1):"";
 if(!safeEqual(supplied,appPassword))return res.status(401).set("WWW-Authenticate",'Basic realm="IntentGraph X"').json({error:"Incorrect password."});
 next();
});
app.get("/api/health",(_,res)=>res.json({ok:true,service:"IntentGraph X",database:"SQLite",auth:!!appPassword}));
app.post("/api/analyze",(req,res)=>{
 const request=typeof req.body?.request==="string"?req.body.request.trim():"";
 if(request.length<20)return res.status(400).json({error:"Paste a request with at least 20 characters."});
 if(request.length>12000)return res.status(400).json({error:"Maximum request length is 12,000 characters."});
 try{return res.json(analyzeLocal(request))}catch(e){console.error("analysis_error",e);return res.status(500).json({error:"Analysis failed. Please retry with a shorter or clearer request."})}
});
app.get("/api/projects",(_,res)=>res.json(listProjects()));
app.post("/api/projects",(req,res)=>{
 const d=req.body?.data,id=typeof req.body?.id==="string"&&/^[a-zA-Z0-9_-]{1,100}$/.test(req.body.id)?req.body.id:undefined;
 if(!d||typeof d.originalRequest!=="string"||d.originalRequest.length>12000||!Array.isArray(d.requirements)||!Array.isArray(d.decisions)||!Array.isArray(d.deliverables)||!d.graph||!Array.isArray(d.graph.nodes)||!Array.isArray(d.graph.edges))return res.status(400).json({error:"Invalid project payload."});
 if(d.requirements.length>300||d.decisions.length>300||d.deliverables.length>300||d.graph.nodes.length>1000||d.graph.edges.length>3000)return res.status(413).json({error:"Project exceeds supported complexity limits."});
 try{const projectId=saveProject(d,id);return res.status(201).json({id:projectId,project:getProject(projectId)})}catch(e){console.error("project_save_error",e);return res.status(400).json({error:"Could not save project. Check node and edge references."})}
});
app.get("/api/projects/:id",(req,res)=>{const p=getProject(req.params.id);if(!p)return res.status(404).json({error:"Project not found."});res.json(p)});
app.get("/api/projects/:id/versions",(req,res)=>res.json(listVersions(req.params.id)));
app.post("/api/projects/:id/versions/:versionId/restore",(req,res)=>{
 const versionId=Number(req.params.versionId);
 if(!Number.isSafeInteger(versionId)||versionId<1)return res.status(400).json({error:"Invalid version id."});
 const restored=restoreVersion(req.params.id,versionId);
 if(!restored)return res.status(404).json({error:"Project version not found."});
 res.json({restored:true,project:getProject(req.params.id)});
});
app.delete("/api/projects/:id",(req,res)=>res.json({deleted:deleteProject(req.params.id)}));

function projectExists(id){return !!db.prepare("SELECT id FROM projects WHERE id=?").get(id)}
app.post("/api/projects/:id/intelligence/suggest",async(req,res)=>{
 const p=getProject(req.params.id);if(!p)return res.status(404).json({error:"Project not found."});
 try{
  const input={requirements:p.requirements.map(x=>({id:x.id,text:x.text,sourceQuote:x.sourceQuote})),decisions:p.decisions.map(x=>({id:x.id,question:x.question}))};
  const out=await llmJson("You are a cautious requirements analyst. Return JSON only: {relationships:[{from,to,type,evidence,confidence,rationale}],contradictions:[{leftId,rightId,leftQuote,rightQuote,explanation,severity}],acceptanceTests:[{requirementId,title,preconditions,steps,expectedResult}]}. Only use supplied IDs. Never invent source evidence. If evidence is insufficient, omit the item. Confidence is a subjective model estimate, not calibrated probability. Relationship types: depends_on, conflicts_with, constrains, may_affect, derived_from.",JSON.stringify(input));
  if(!out.available)return res.status(503).json({error:out.reason,needsApiKey:true});
  const result=out.result||{};const saved=[];const now=new Date().toISOString();
  for(const kind of ["relationship","contradiction","acceptance_test"]){const arr=kind==="relationship"?(result.relationships||[]):kind==="contradiction"?(result.contradictions||[]):(result.acceptanceTests||[]);for(const item of arr){const rid=randomUUID();db.prepare("INSERT INTO reviews(id,project_id,kind,payload,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").run(rid,req.params.id,kind,JSON.stringify(item),"pending",now,now);saved.push({id:rid,kind,status:"pending",...item});}}
  res.json({provider:out.model,notice:"LLM suggestions are unvalidated candidates. Human adjudication is required; confidence is not calibrated.",suggestions:saved});
 }catch(e){console.error("intelligence_error",e);res.status(502).json({error:"LLM suggestion failed. Check provider settings and retry."})}
});
app.get("/api/projects/:id/reviews",(req,res)=>{if(!projectExists(req.params.id))return res.status(404).json({error:"Project not found."});res.json(db.prepare("SELECT * FROM reviews WHERE project_id=? ORDER BY created_at DESC").all(req.params.id).map(x=>({...x,payload:JSON.parse(x.payload)})))});
app.post("/api/projects/:id/reviews/:reviewId/adjudicate",(req,res)=>{if(!projectExists(req.params.id))return res.status(404).json({error:"Project not found."});const status=req.body?.status;if(!["accepted","rejected","edited"].includes(status))return res.status(400).json({error:"Status must be accepted, rejected or edited."});const row=db.prepare("SELECT * FROM reviews WHERE id=? AND project_id=?").get(req.params.reviewId,req.params.id);if(!row)return res.status(404).json({error:"Suggestion not found."});const now=new Date().toISOString(),payload=req.body?.payload??JSON.parse(row.payload);db.prepare("UPDATE reviews SET status=?,reviewer=?,note=?,payload=?,updated_at=? WHERE id=?").run(status,String(req.body?.reviewer||"Project reviewer").slice(0,120),String(req.body?.note||"").slice(0,2000),JSON.stringify(payload),now,row.id);if(status==="accepted"&&row.kind==="relationship"){const x=payload;const nodes=db.prepare("SELECT id FROM graph_nodes WHERE project_id=?").all(req.params.id);const localIds=new Set(nodes.map(n=>n.id.slice(req.params.id.length+2)));if(localIds.has(x.from)&&localIds.has(x.to)){db.prepare("INSERT OR IGNORE INTO graph_edges(id,project_id,from_id,to_id,type,evidence,confidence) VALUES(?,?,?,?,?,?,?)").run(randomUUID(),req.params.id,`${req.params.id}::${x.from}`,`${req.params.id}::${x.to}`,x.type||"may_affect",x.evidence||"Human accepted LLM suggestion",Math.max(0,Math.min(1,Number(x.confidence)||0.5)));}}
 res.json({ok:true,id:row.id,status});});
app.post("/api/projects/:id/comments",(req,res)=>{if(!projectExists(req.params.id))return res.status(404).json({error:"Project not found."});const body=String(req.body?.body||"").trim();if(!body||body.length>4000)return res.status(400).json({error:"Comment must contain 1–4,000 characters."});const id=randomUUID();db.prepare("INSERT INTO comments VALUES(?,?,?,?,?,?,?)").run(id,req.params.id,String(req.body?.targetType||"project"),String(req.body?.targetId||"project"),String(req.body?.author||"Reviewer").slice(0,120),body,new Date().toISOString());res.status(201).json({id});});
app.get("/api/projects/:id/comments",(req,res)=>{if(!projectExists(req.params.id))return res.status(404).json({error:"Project not found."});res.json(db.prepare("SELECT * FROM comments WHERE project_id=? ORDER BY created_at DESC").all(req.params.id))});
app.post("/api/projects/:id/approvals",(req,res)=>{if(!projectExists(req.params.id))return res.status(404).json({error:"Project not found."});const status=req.body?.status;if(!["approved","changes_requested","rejected"].includes(status))return res.status(400).json({error:"Invalid approval status."});const id=randomUUID();db.prepare("INSERT INTO approvals VALUES(?,?,?,?,?,?)").run(id,req.params.id,String(req.body?.approver||"Client").slice(0,120),status,String(req.body?.note||"").slice(0,2000),new Date().toISOString());res.status(201).json({id,status});});
app.get("/api/projects/:id/approvals",(req,res)=>{if(!projectExists(req.params.id))return res.status(404).json({error:"Project not found."});res.json(db.prepare("SELECT * FROM approvals WHERE project_id=? ORDER BY created_at DESC").all(req.params.id))});
app.post("/api/projects/:id/impact-reports",(req,res)=>{if(!projectExists(req.params.id))return res.status(404).json({error:"Project not found."});const change=String(req.body?.change||"").trim();if(change.length<5||change.length>4000)return res.status(400).json({error:"Change description must be 5–4,000 characters."});const report=req.body?.report;if(!report||typeof report!=="object")return res.status(400).json({error:"Reviewed simulation report is required."});const next=db.prepare("SELECT COALESCE(MAX(version),0)+1 AS v FROM impact_reports WHERE project_id=?").get(req.params.id).v;const id=randomUUID();db.prepare("INSERT INTO impact_reports VALUES(?,?,?,?,?,?,?)").run(id,req.params.id,next,change,JSON.stringify(report),String(req.body?.reviewer||"Project reviewer").slice(0,120),new Date().toISOString());res.status(201).json({id,version:next});});
app.get("/api/projects/:id/impact-reports",(req,res)=>{if(!projectExists(req.params.id))return res.status(404).json({error:"Project not found."});res.json(db.prepare("SELECT id,version,change_text,reviewer,created_at,report_json FROM impact_reports WHERE project_id=? ORDER BY version DESC").all(req.params.id).map(x=>({...x,report:JSON.parse(x.report_json)})))});

app.post("/api/projects/:id/simulate",(req,res)=>{
 const p=getProject(req.params.id);if(!p)return res.status(404).json({error:"Project not found."});
 const change=typeof req.body?.change==="string"?req.body.change.trim():"";
 if(change.length<5||change.length>4000)return res.status(400).json({error:"Describe the proposed scope change in 5–4,000 characters."});
 try{return res.json(simulateScope(p,change))}catch(e){console.error("simulation_error",e);return res.status(500).json({error:"Impact simulation failed."})}
});
const dir=path.dirname(fileURLToPath(import.meta.url));
app.use(express.static(path.join(dir,"../dist"),{index:false,maxAge:process.env.NODE_ENV==="production"?"1h":0}));
app.get("*",(req,res)=>res.sendFile(path.join(dir,"../dist/index.html"),e=>{if(e)res.status(404).send("Frontend build not found. Run npm run build first.")}));
app.listen(port,()=>console.log(`IntentGraph X listening on port ${port}`));
