
const CATEGORY=[
["Authentication",/\b(login|sign ?up|register|authentication|password|otp|identity)\b/i],
["Payments",/\b(payment|checkout|billing|subscription|razorpay|stripe|upi)\b/i],
["Roles & access",/\b(admin|role|permission|access control|moderator)\b/i],
["Notifications",/\b(notification|email|sms|push alert|reminder)\b/i],
["Search & discovery",/\b(search|filter|sort|discover)\b/i],
["Analytics & reporting",/\b(dashboard|analytics|report|metric|chart)\b/i],
["Mobile experience",/\b(mobile|android|ios|responsive)\b/i],
["Files & media",/\b(upload|file|image|video|document)\b/i],
["Data management",/\b(database|save|store|manage|profile|record|inventory)\b/i],
["Performance",/\b(fast|latency|response time|performance|scalable)\b/i],
["Security",/\b(secure|security|encryption|privacy|compliance)\b/i]
];
const VAGUE=[
[/\b(quickly|soon|asap|fast)\b/i,"Timeline","What is the target launch date, and which milestones are fixed?"],
[/\b(modern|beautiful|intuitive|user-friendly|easy to use)\b/i,"Experience quality","Which user tasks and measurable acceptance criteria define a successful experience?"],
[/\b(scalable|high performance|secure|robust)\b/i,"Non-functional target","What traffic, response-time, availability and security targets are required?"],
[/\b(cheap|low cost|budget-friendly|affordable)\b/i,"Budget","What budget range covers development, hosting and ongoing maintenance?"],
[/\b(and so on|etc\.?|and more|other features)\b/i,"Scope boundary","Which exact features are included in the first release?"]
];
const split=s=>(s.match(/[^.!?\n]+[.!?]?/g)||[]).map(x=>x.trim()).filter(Boolean);
const id=(prefix,n)=>`${prefix}-${String(n).padStart(3,"0")}`;
const norm=s=>s.toLowerCase().replace(/[^a-z0-9\s]/g," ").replace(/\s+/g," ").trim();
const tokens=s=>new Set(norm(s).split(" ").filter(x=>x.length>3&&!["that","this","with","from","must","should","will","need","have","they","their","them","into","also","then","when","where","which","what","would","could","user","users","system"].includes(x)));
function overlap(a,b){const A=tokens(a),B=tokens(b);if(!A.size||!B.size)return 0;let n=0;for(const x of A)if(B.has(x))n++;return n/Math.sqrt(A.size*B.size)}
function contradictions(req){
 const rules=[
  {a:/guest|without account|no login|anonymous/i,b:/must log in|login required|authentication required|account required/i,msg:"Guest access conflicts with mandatory authentication."},
  {a:/no payment|offline payment|cash only/i,b:/online payment|card payment|upi|online checkout/i,msg:"Offline-only payment wording conflicts with online payment requirements."},
  {a:/public|anyone can view|publicly visible/i,b:/private|restricted access|admin only|confidential/i,msg:"Public visibility conflicts with restricted or private access."},
  {a:/do not store|no data collection|delete all data/i,b:/save profile|store user|collect data|analytics|retain records/i,msg:"Data minimisation wording may conflict with storage or analytics."},
  {a:/no notifications|without alerts/i,b:/send notifications|email alerts|push notifications|sms alerts/i,msg:"A no-notification constraint conflicts with notification features."}
 ];
 const out=[];for(let i=0;i<req.length;i++)for(let j=i+1;j<req.length;j++)for(const r of rules)if((r.a.test(req[i].text)&&r.b.test(req[j].text))||(r.b.test(req[i].text)&&r.a.test(req[j].text)))out.push({id:`CON-${out.length+1}`,title:"Potential contradiction",detail:r.msg,requirements:[req[i].id,req[j].id],evidence:[req[i].sourceQuote,req[j].sourceQuote],severity:"Review",status:"unresolved"});
 return out;
}
export function analyzeLocal(request){
 const sentences=split(request);
 const requirements=sentences.map((s,i)=>{
  if(s.length<12||!/\b(need|must|should|required|allow|enable|support|include|provide|build|create|customers can|users can|user can|guests can|admin can|system should|system must|will)\b/i.test(s))return null;
  const category=CATEGORY.find(x=>x[1].test(s))?.[0]||"Core functionality";
  const critical=/payment|security|auth|data|admin/i.test(category+" "+s);
  return {id:id("REQ",i+1),text:s,sourceQuote:s,status:"unclear",category,importance:critical?5:3,impact:critical?4:2,owner:"Unassigned",rationale:"Extracted from the original request. Confirm wording, scope and acceptance criteria with the requester."};
 }).filter(Boolean);
 const decisions=[];
 for(const [re,topic,question] of VAGUE)if(re.test(request))decisions.push({id:id("DEC",decisions.length+1),topic,question,priority:"High",status:"open",answer:"",sourceQuote:sentences.find(s=>re.test(s))||request});
 const defaultQs=[["Target users","Who are the primary user groups and their highest-priority workflows?"],["MVP boundary","Which capabilities are essential for the first release, and what can be deferred?"],["Acceptance criteria","What observable test proves each critical feature is complete?"],["Integrations","Are any payment, identity, messaging or third-party integrations mandatory?"],["Operational constraints","What are the hosting, privacy, compliance, budget and maintenance constraints?"]];
 for(const [topic,question] of defaultQs){if(decisions.length>=9)break;if(!decisions.some(x=>x.topic===topic))decisions.push({id:id("DEC",decisions.length+1),topic,question,priority:topic==="MVP boundary"?"High":"Medium",status:"open",answer:"",sourceQuote:"Generated clarification — no direct source statement."});}
 const deliverables=[
 ["Approved scope baseline","Reviewed requirements, exclusions and open decisions."],
 ["Core user journey","Primary end-to-end workflow with success and failure states."],
 ["Data model and API contract","Entities, permissions, validation and integration boundaries."],
 ["Acceptance test plan","Testable acceptance criteria for critical requirements."],
 ["Deployment and handover","Environment, monitoring, backup and handover notes."]
 ].map((x,i)=>({id:id("DEL",i+1),title:x[0],detail:x[1],done:false,linkedRequirementIds:[]}));
 const graph={nodes:[{id:"SRC-001",type:"source",label:"Original request",metadata:{quote:request}}],edges:[]};
 requirements.forEach(r=>{graph.nodes.push({id:r.id,type:"requirement",label:r.category,metadata:{text:r.text,status:r.status}});graph.edges.push({from:"SRC-001",to:r.id,type:"derived_from",evidence:r.sourceQuote,confidence:1});});
 decisions.forEach(d=>{graph.nodes.push({id:d.id,type:"decision",label:d.topic,metadata:{question:d.question,status:d.status}});});
 deliverables.forEach(d=>graph.nodes.push({id:d.id,type:"deliverable",label:d.title,metadata:{detail:d.detail}}));
 // Infer only conservative, explainable dependency edges from explicit language or strong lexical overlap.
 for(let i=0;i<requirements.length;i++)for(let j=0;j<requirements.length;j++)if(i!==j){
  const a=requirements[i],b=requirements[j],txt=a.text;
  const explicit=new RegExp(`\\b(after|before|requires|depends on|only when|once)\\b.{0,90}\\b${b.category.split(" ")[0]}\\b`,"i").test(txt);
  const sim=overlap(a.text,b.text);
  if(explicit)graph.edges.push({from:b.id,to:a.id,type:"depends_on",evidence:txt,confidence:.82});
  else if(sim>=.34)graph.edges.push({from:a.id,to:b.id,type:"related_to",evidence:`Shared terms: ${[...tokens(a.text)].filter(t=>tokens(b.text).has(t)).join(", ")}`,confidence:Number(sim.toFixed(2))});
 }
 decisions.forEach(d=>requirements.forEach(r=>{if(overlap(d.question,r.text)>=.12)graph.edges.push({from:r.id,to:d.id,type:"may_affect",evidence:"Question is lexically related to this requirement; review relationship.",confidence:.45})}));
 deliverables.forEach(d=>requirements.forEach(r=>{if(overlap(d.title+" "+d.detail,r.text)>=.16)graph.edges.push({from:r.id,to:d.id,type:"realised_by",evidence:"Deliverable text overlaps requirement language; review link.",confidence:.5})}));
 const conflicts=contradictions(requirements);
 const summary=`Identified ${requirements.length} candidate requirements, ${decisions.length} clarification questions and ${conflicts.length} potential contradiction(s). AI extraction and inferred relationships require human review.`;
 return {projectTitle:(sentences[0]||"Untitled project").slice(0,65),originalRequest:request,summary,requirements,decisions,deliverables,clientQuestions:decisions.map(x=>x.question),contradictions:conflicts,graph,warnings:["Local extraction, contradiction checks and inferred relationships are heuristic signals, not formal verification."],engine:"IntentGraph deterministic analysis"};
}

export function simulateScope(data,change){
 const q=norm(change),nodes=data.graph?.nodes||[],edges=data.graph?.edges||[],reqs=data.requirements||[];
 const seeds=reqs.filter(r=>overlap(q,r.text)>=.12||[...tokens(r.text)].some(t=>q.includes(t))).map(r=>r.id);
 const visited=new Set(seeds),queue=seeds.map(id=>({id,path:[id],edgePath:[]})),paths=seeds.map(id=>({id,path:[id],edgePath:[],reason:"Direct lexical match to proposed change"}));
 const adjacency=new Map();
 for(const e of edges){
  if(!["depends_on","may_affect","related_to","realised_by","constrains","conflicts_with"].includes(e.type))continue;
  for(const [from,to,direction] of [[e.from,e.to,"forward"],[e.to,e.from,"reverse"]]){
   if(!adjacency.has(from))adjacency.set(from,[]);
   adjacency.get(from).push({to,edge:e,direction});
  }
 }
 while(queue.length){
  const cur=queue.shift();
  for(const link of adjacency.get(cur.id)||[]){
   if(visited.has(link.to))continue;
   visited.add(link.to);
   const next={id:link.to,path:[...cur.path,link.to],edgePath:[...cur.edgePath,{type:link.edge.type,direction:link.direction,evidence:link.edge.evidence||"",confidence:link.edge.confidence??.5}]};
   queue.push(next);paths.push({...next,reason:`Reached via ${link.edge.type} (${link.direction})`});
  }
 }
 const affectedReqs=reqs.filter(r=>visited.has(r.id));
 const affectedDecisions=(data.decisions||[]).filter(x=>visited.has(x.id));
 const affectedDeliverables=(data.deliverables||[]).filter(x=>visited.has(x.id));
 return {change,seeds,affectedRequirementIds:affectedReqs.map(x=>x.id),affectedDecisionIds:affectedDecisions.map(x=>x.id),affectedDeliverableIds:affectedDeliverables.map(x=>x.id),paths,nodes:nodes.filter(n=>visited.has(n.id)),notice:"Candidate impact only. Traversal follows stored relationships in both directions; verify every relationship and downstream consequence with the project team."};
}

export async function analyzeRequest(request){return analyzeLocal(request)}

export function detectContradictions(requirements){return contradictions(requirements)}
