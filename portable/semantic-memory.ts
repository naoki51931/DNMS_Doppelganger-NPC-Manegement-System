export type Meaning={word:string;meaning:string;teacher:number;learner:number;at:number;confidence?:number;evidence?:string};
export type SemanticMemory={entries:Meaning[]};
export const newSemantic=():SemanticMemory=>({entries:[]});
const norm=(s:string)=>s.normalize('NFKC').trim();
export function teach(s:SemanticMemory,text:string,learner:number,teacher=0):Meaning|null{
 if(teacher!==0)return null;
 const m=norm(text.replace(/@NPC\d{3}/gi,'')).match(/^([^\s、。！？?]{1,40})(?:とは|という言葉は|の意味は)(.+?)(?:という意味(?:です|だよ|だ)?|のこと(?:です|だよ|だ)?)[。！!]?$/);
 if(!m)return null;const word=norm(m[1]),meaning=norm(m[2]);if(!meaning||meaning.length>180||/[?？]/.test(meaning))return null;
 const old=s.entries.find(e=>e.word===word&&e.meaning===meaning);if(old){if(old.teacher!==0){old.teacher=0;old.learner=learner;old.confidence=undefined;old.at=Date.now();}return old;}
 if(s.entries.length>=10000)return null;
 const entry={word,meaning,teacher,learner,at:Date.now()};s.entries.push(entry);return entry;
}
export function semanticAnswer(s:SemanticMemory,text:string):string|null{
 const m=norm(text.replace(/@NPC\d{3}/gi,'')).match(/^(.+?)(?:とは(?:何|なに)?|って(?:何|なに)|の意味(?:は)?)[?？。]*$/);if(!m)return null;
 const word=norm(m[1]),matches=s.entries.filter(e=>e.word===word);
 if(!matches.length)return null;
 if(review({entries:s.entries}).some(r=>r.word===word&&r.status==='conflict'))return word+'については矛盾する説明があるから、今は断定できないよ。';
 return matches.length===1?word+'は「'+matches[0].meaning+'」'+(matches[0].teacher===0?'という意味だと教わったよ。':'という意味かもしれない。会話からの仮説だよ。'):word+'には複数の説明を教わっているよ。'+matches.map(e=>e.meaning).join(' / ')+'。どの意味か確認したいな。';
}
export function restoreSemantic(value:unknown):SemanticMemory{
 const s=value as SemanticMemory|null;if(!s||!Array.isArray(s.entries))return newSemantic();
 return {entries:s.entries.filter(e=>e&&typeof e.word==='string'&&e.word.length<=40&&typeof e.meaning==='string'&&e.meaning.length<=180&&Number.isInteger(e.teacher)&&e.teacher>=0&&e.teacher<=256&&Number.isInteger(e.learner)&&Number.isFinite(e.at)).slice(0,10000)};
}

export function infer(s:SemanticMemory,from:number,to:number,text:string,previous:string):Meaning|null{
 if(from<1||to<1||from===to||s.entries.length>=10000)return null;
 const q=norm(text);if(/[？?]/.test(q)||/仮説|教わった|かもしれない/.test(q))return null;
 const m=q.match(/^([^、。！？\s]{1,40})(?:とは|という言葉は)(.+?)(?:という意味(?:だよ|です|だ)?|のこと(?:だよ|です|だ)?)[。！!]?$/);
 if(!m)return null;const word=norm(m[1]),meaning=norm(m[2]);if(!meaning||meaning.length>180||word===meaning||s.entries.some(e=>e.word===word&&e.meaning===meaning))return null;
 const entry={word,meaning,teacher:from,learner:to,at:Date.now(),confidence:0.35,evidence:previous.slice(0,240)+' / '+q.slice(0,240)};s.entries.push(entry);return entry;
}
// Derive a tentative abstract concept from two distinct conversational observations.
export function reflect(s:SemanticMemory,topic:string,observations:string[],from:number,to:number):string|null{
 if(observations.length<2)return null;
 const rules=[{word:'視点の多様性',a:/解釈|感じ方/,b:/経験|記憶/,meaning:'経験や記憶によって同じ出来事の捉え方が異なること'},{word:'相互理解',a:/意見/,b:/理由|聞いて/,meaning:'異なる意見の理由を聞き合い理解を深めること'},{word:'休息の役割',a:/休む|休息/,b:/整理|備え/,meaning:'気持ちを整理して次の活動に備えること'},{word:'気分調整',a:/音楽/,b:/気分|静か/,meaning:'音楽などを通じて気分を整えること'}];
 for(const r of rules){if(s.entries.some(e=>e.word===r.word))continue;const a=observations.findIndex(x=>r.a.test(x)),b=observations.findIndex((x,i)=>i!==a&&r.b.test(x));if(a<0||b<0)continue;const text=r.word+'とは'+r.meaning+'という意味だよ。';if(infer(s,from,to,text,topic+'：'+observations[a]+' / '+observations[b]))return '今の話から、'+r.word+'という考え方を思いついたよ。'+r.meaning+'と考えられそうだね。';}return null;
}

export type Review={word:string;meaning:string;status:'taught'|'supported'|'tentative'|'conflict';confidence:number;roots:string[]};
export function review(s:SemanticMemory):Review[]{
 const taught=s.entries.filter(e=>e.teacher===0);
 const index=new Map<string,Meaning[]>();for(const e of taught){const a=index.get(e.word)??[];a.push(e);index.set(e.word,a);}
 const negative=(x:string)=>x.replace(/ではない$|でない$|ではありません$/,'');
 const isNegative=(x:string)=>/ではない$|でない$|ではありません$/.test(x);
 const classify=(x:string)=>x.match(/^(.+?)の一種$/)?.[1];
 return s.entries.map(e=>{
 const opposite=(index.get(e.word)??[]).some(x=>negative(x.meaning)===negative(e.meaning)&&isNegative(x.meaning)!==isNegative(e.meaning));
 const target=classify(e.meaning);const roots:string[]=[];
 if(target&&e.teacher!==0){const queue=[{word:e.word,path:[] as string[]}],seen=new Set([e.word]);for(let i=0;i<queue.length&&i<64;i++){const n=queue[i];if(n.path.length>=4)continue;for(const f of index.get(n.word)??[]){const next=classify(f.meaning);if(!next||seen.has(next))continue;const path=[...n.path,f.word+'→'+next];if(next===target){roots.push(...path);break;}seen.add(next);queue.push({word:next,path});}if(roots.length)break;}}
 const status=opposite?'conflict':e.teacher===0?'taught':roots.length?'supported':'tentative';
 return {word:e.word,meaning:e.meaning,status,confidence:status==='conflict'?0.1:status==='supported'?0.7:status==='taught'?1:0.35,roots};
 });
}
