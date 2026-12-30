
import test from "node:test";
import assert from "node:assert/strict";
import {analyzeLocal,simulateScope,detectContradictions} from "./analyzer.js";
test("preserves evidence and builds typed graph",()=>{
 const d=analyzeLocal("Customers must create accounts. Customers can pay online. Admins must manage inventory.");
 assert.equal(d.originalRequest,"Customers must create accounts. Customers can pay online. Admins must manage inventory.");
 assert.ok(d.requirements.length>=2);
 assert.ok(d.graph.nodes.some(n=>n.type==="source"));
 assert.ok(d.graph.edges.every(e=>e.from&&e.to&&e.type));
 assert.ok(d.requirements.every(r=>r.sourceQuote===r.text&&r.status==="unclear"));
});
test("detects contradictory guest and mandatory login statements",()=>{
 const d=analyzeLocal("Guests can browse without an account. All customers must log in and authentication is required.");
 assert.ok(d.contradictions.length>0);
});
test("traverses outgoing and incoming dependency edges",()=>{
 const d=analyzeLocal("Customers can browse products. Product search depends on the product catalogue. Admins must manage inventory.");
 const [a,b]=d.requirements;
 d.graph.edges.push({from:a.id,to:b.id,type:"depends_on",evidence:"Test dependency",confidence:1});
 const out=simulateScope(d,a.text);
 assert.ok(out.seeds.includes(a.id));
 assert.ok(out.paths.some(x=>x.id===b.id));
});
test("does not report contradiction without two conflicting evidence items",()=>{
 assert.equal(detectContradictions([{id:"1",text:"A secure website",sourceQuote:"A secure website"}]).length,0);
});
