// Shared conversation memory policy. Original messages are stored once; MIP publishes references.
export type Episode={id:number;at:number;from:number;to:number;text:string};
export type MemoryRef={id:number;owner:number;kind:'instruction'|'promise'|'knowledge'|'conversation';summary:string};
export type MemoryState={next:number;episodes:Episode[];shared:MemoryRef[];logs:{at:number;count:number;added:number}[];lastDay:string};
export const newMemory=():MemoryState=>({next:1,episodes:[],shared:[],logs:[],lastDay:''});
export function remember(s:MemoryState,from:number,to:number,text:string,at=Date.now()){
 const e={id:s.next++,at,from,to,text:text.slice(0,240)};s.episodes.push(e);return e.id;
}
export function classify(text:string):MemoryRef['kind']{
 if(/してね|してくれ|してください|命令|留ま|待機|戻って|しないで/.test(text))return 'instruction';
 if(/約束|必ず|誓う/.test(text))return 'promise';
 if(/とは|という|覚えて|知って/.test(text))return 'knowledge';
 return 'conversation';
}
export function integrate(s:MemoryState,day:string,at=Date.now()){
 const seen=new Set(s.shared.map(r=>r.id));let added=0;
 for(const e of s.episodes){if(seen.has(e.id))continue;const kind=classify(e.text);s.shared.push({id:e.id,owner:e.from||e.to,kind,summary:e.text.replace(/@NPC\d{3}/gi,'').trim().slice(0,120)});added++;}
 s.lastDay=day;s.logs.push({at,count:s.shared.length,added});if(s.logs.length>365)s.logs.shift();return added;
}
export function recall(s:MemoryState,owner:number,topic:string,limit=5){
 const q=topic.replace(/@NPC\d{3}/gi,'').replace(/覚えてる|覚えていますか|記憶|教えて|について|[？?。\s]/g,'').trim().toLowerCase();
 if(!q)return [];const shared=new Set(s.shared.map(r=>r.id));return s.episodes.filter(e=>e.at>=Date.now()-RETENTION_MS&&(e.from===owner||e.to===owner||shared.has(e.id))&&e.text.toLowerCase().includes(q)).slice(-Math.max(1,Math.min(20,limit))).reverse();
}

// ZIP archive (stored entries, UTF-8). Compression is supplied by the host.
export const RETENTION_MS=5*24*60*60*1000;
export function expiredEpisodes(s:MemoryState,now=Date.now()){return s.episodes.filter(e=>e.at<now-RETENTION_MS);}
export function retireEpisodes(s:MemoryState,ids:readonly number[]){const set=new Set(ids);s.episodes=s.episodes.filter(e=>!set.has(e.id));s.shared=s.shared.filter(e=>!set.has(e.id));}
export async function archiveExpired(s:MemoryState,persist:(name:string,zip:Uint8Array)=>Promise<void>,now=Date.now()){
 const old=expiredEpisodes(s,now);if(!old.length)return 0;
 const ids=old.map(e=>e.id),set=new Set(ids);
 const raw=new TextEncoder().encode(JSON.stringify({episodes:old,shared:s.shared.filter(r=>set.has(r.id))}));
 const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'));
 const compressed=new Uint8Array(await new Response(stream).arrayBuffer());
 const name=new TextEncoder().encode('memory.json');let crc=0xffffffff;
 for(const b of raw){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}crc=(crc^0xffffffff)>>>0;
 const local=30+name.length,central=46+name.length,offset=local+compressed.length;
 const zip=new Uint8Array(offset+central+22),v=new DataView(zip.buffer);
 const u16=(p:number,n:number)=>v.setUint16(p,n,true),u32=(p:number,n:number)=>v.setUint32(p,n,true);
 u32(0,0x04034b50);u16(4,20);u16(8,8);u16(12,33);u32(14,crc);u32(18,compressed.length);u32(22,raw.length);u16(26,name.length);zip.set(name,30);zip.set(compressed,local);
 u32(offset,0x02014b50);u16(offset+4,20);u16(offset+6,20);u16(offset+10,8);u16(offset+14,33);u32(offset+16,crc);u32(offset+20,compressed.length);u32(offset+24,raw.length);u16(offset+28,name.length);zip.set(name,offset+46);
 const end=offset+central;u32(end,0x06054b50);u16(end+8,1);u16(end+10,1);u32(end+12,central);u32(end+16,offset);
 await persist('memory-'+ids[0]+'-'+ids[ids.length-1]+'.zip',zip);
 retireEpisodes(s,ids);return old.length;
}

export function storeArchive(namespace:string,name:string,zip:Uint8Array):Promise<void>{
 return new Promise((resolve,reject)=>{const req=indexedDB.open('dnms-memory-archives',1);req.onupgradeneeded=()=>req.result.createObjectStore('archives');req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result;const tx=db.transaction('archives','readwrite');tx.oncomplete=()=>{db.close();resolve();};tx.onabort=()=>{db.close();reject(tx.error);};tx.objectStore('archives').put(zip,namespace+'/'+name);};});
}
