export type Word={form:string;reading:string;pos:string[];meaning:string[]};
export class Language {
 private index=new Map<string,Word>();
 private segmenter=new Intl.Segmenter('ja',{granularity:'word'});
 constructor(words:Word[]){for(const w of words){this.index.set(w.form,w);if(!this.index.has(w.reading))this.index.set(w.reading,w);}}
 analyze(text:string){return Array.from(this.segmenter.segment(text.normalize('NFKC')),s=>({text:s.segment,word:this.index.get(s.segment),offset:s.index})).filter(s=>s.text.trim());}
 answer(text:string):string|null{const q=text.replace(/@NPC\d{3}/gi,'').trim();const m=q.match(/^(.+?)(?:とは(?:何|なに)?|って(?:何|なに)|の意味(?:は)?|の読み方(?:は)?|の品詞(?:は)?)[？?。]*$/);if(!m)return null;const w=this.index.get(m[1].trim());if(!w)return null;if(q.includes('読み方'))return w.form+'の読み方は「'+w.reading+'」だよ。';if(q.includes('品詞'))return w.form+'の辞書上の品詞は '+w.pos.join(', ')+' だよ。';return w.form+'（'+w.reading+'）の英語の辞書訳は '+w.meaning.join(' / ')+' だよ。';}
}
