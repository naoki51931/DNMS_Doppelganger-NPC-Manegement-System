import http from 'node:http';
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
import {createHash,timingSafeEqual} from 'node:crypto';
import {resolve} from 'node:path';
const token=process.env.DNMS_SYNC_TOKEN;
if(!token||token.length<32)throw Error('DNMS_SYNC_TOKEN must contain at least 32 characters');
const origin=process.env.DNMS_SYNC_ORIGIN||'https://naoki51931.github.io';
const dir=resolve(process.env.DNMS_SYNC_DIR||'config/doppelganger/sync');
await mkdir(dir,{recursive:true});
const file=resolve(dir,'episodes.json');
let records;
try{records=JSON.parse(await readFile(file,'utf8'));if(!Array.isArray(records))throw Error('Invalid storage');}catch(e){if(e.code!=='ENOENT')throw e;records=[];}
const hash=s=>createHash('sha256').update(s).digest();
let queue=Promise.resolve();
const server=http.createServer(async(req,res)=>{
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 if(req.headers.origin&&req.headers.origin!==origin)return send(403,{error:'origin'});
 res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
 if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
 if(req.url!=='/v1/memory/sync'||req.method!=='POST')return send(404,{error:'route'});
 if(!timingSafeEqual(hash(req.headers.authorization||''),hash('Bearer '+token)))return send(401,{error:'auth'});
 try{
 let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>8*1024*1024)return send(413,{error:'size'});chunks.push(chunk);}
 const body=JSON.parse(Buffer.concat(chunks).toString());
 if(!Array.isArray(body.episodes)||body.episodes.length>20000)return send(400,{error:'episodes'});
 const incoming=body.episodes.map(e=>{
 if(!e||!Number.isSafeInteger(e.at)||e.at<0||!Number.isInteger(e.from)||e.from<0||e.from>256||!Number.isInteger(e.to)||e.to<0||e.to>256||typeof e.text!=='string'||e.text.length>240)throw Error('Invalid episode');
 const data={at:e.at,from:e.from,to:e.to,text:e.text};return {...data,key:hash(JSON.stringify(data)).toString('hex')};
 });
 const job=queue.then(async()=>{const merged=new Map(records.map(e=>[e.key,e]));for(const e of incoming)merged.set(e.key,e);const next=[...merged.values()];await writeFile(file+'.tmp',JSON.stringify(next),{mode:0o600});await rename(file+'.tmp',file);records=next;return records.filter(e=>e.at>=Date.now()-5*86400000);});queue=job.catch(()=>{});send(200,{episodes:await job});
 }catch(e){send(400,{error:'sync failed'});}
});
server.listen(Number(process.env.DNMS_SYNC_PORT||8787),'127.0.0.1');
