export type Meaning={word:string;meaning:string;teacher:number;learner:number;at:number};
export type SemanticMemory={entries:Meaning[]};
export const newSemantic=():SemanticMemory=>({entries:[]});
const norm=(s:string)=>s.normalize('NFKC').trim();
export function teach(s:SemanticMemory,text:string,learner:number,teacher=0):Meaning|null{
 if(teacher!==0)return null;
 const m=norm(text.replace(/@NPC\d{3}/gi,'')).match(/^([^\s、。！？?]{1,40})(?:とは|という言葉は|の意味は)(.+?)(?:という意味(?:です|だよ|だ)?|のこと(?:です|だよ|だ)?)[。！!]?$/);
 if(!m)return null;const word=norm(m[1]),meaning=norm(m[2]);if(!meaning||meaning.length>180||/[?？]/.test(meaning))return null;
 const old=s.entries.find(e=>e.word===word&&e.meaning===meaning);if(old)return old;
 if(s.entries.length>=10000)return null;
 const entry={word,meaning,teacher,learner,at:Date.now()};s.entries.push(entry);return entry;
}
export function semanticAnswer(s:SemanticMemory,text:string):string|null{
 const m=norm(text.replace(/@NPC\d{3}/gi,'')).match(/^(.+?)(?:とは(?:何|なに)?|って(?:何|なに)|の意味(?:は)?)[?？。]*$/);if(!m)return null;
 const word=norm(m[1]),matches=s.entries.filter(e=>e.word===word);
 if(!matches.length)return null;
 return matches.length===1?word+'は「'+matches[0].meaning+'」という意味だと教わったよ。':word+'には複数の説明を教わっているよ。'+matches.map(e=>e.meaning).join(' / ')+'。どの意味か確認したいな。';
}
export function restoreSemantic(value:unknown):SemanticMemory{
 const s=value as SemanticMemory|null;if(!s||!Array.isArray(s.entries))return newSemantic();
 return {entries:s.entries.filter(e=>e&&typeof e.word==='string'&&e.word.length<=40&&typeof e.meaning==='string'&&e.meaning.length<=180&&e.teacher===0&&Number.isInteger(e.learner)&&Number.isFinite(e.at)).slice(0,10000)};
}
