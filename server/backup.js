
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import {db} from "./db.js";
const source=process.env.DATABASE_PATH||"./data/intentgraph.sqlite";
const target=process.argv[2]||`./backups/intentgraph-${new Date().toISOString().replace(/[:.]/g,"-")}.sqlite`;
fs.mkdirSync(path.dirname(path.resolve(target)),{recursive:true});
await db.backup(target);
console.log(`SQLite backup written to ${path.resolve(target)}`);
db.close();
