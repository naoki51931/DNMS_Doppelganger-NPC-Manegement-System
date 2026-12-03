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
 if(!q)return [];const shared=new Set(s.shared.map(r=>r.id));return s.episodes.filter(e=>(e.from===owner||e.to===owner||shared.has(e.id))&&e.text.toLowerCase().includes(q)).slice(-Math.max(1,Math.min(20,limit))).reverse();
}
