export type Fact={word:string;meaning:string;teacher:number};
export type Context={id:number;facts:Fact[];history:{from:number;text:string}[];level:number;joy:number;fatigue:number};
type Intent='wish'|'cause'|'compare'|'definition'|'description'|'opinion'|'unknown';
export function intent(q:string):Intent{
 if(/理想|持ちたい|なりたい|欲しい|ほしい|もし|仮に|だったら/.test(q))return 'wish';
 if(/なぜ|どうして|理由/.test(q))return 'cause';
 if(/違い|比較|共通点/.test(q))return 'compare';
 if(/とは|意味|って何/.test(q))return 'definition';
 if(/どう思|考え|好き/.test(q))return 'opinion';
 if(/教えて|説明|どんな|詳しく|何|[?？]/.test(q))return 'description';
 return 'unknown';
}
type Proposition={subject:string;predicate:string;mode:'fact'|'wish'|'hypothesis'|'unknown'};
const body=/身体|外観|外見|見た目|容姿|身長|髪型|体型|体について|理想の体/;
const goals=[['健康','自由に動ける'],['自然な表情','親しみやすい'],['丈夫な身体','長く活動できる']];
function realize(p:Proposition):string{
 switch(p.mode){case 'wish':return p.subject+'は'+p.predicate+'といいな。';case 'hypothesis':return p.subject+'は'+p.predicate+'という仮説があるよ。';case 'unknown':return p.subject+'については'+p.predicate+'。';default:return p.subject+'は'+p.predicate+'だよ。';}
}
export function generate(input:string,c:Context):string|null{
 const q=input.normalize('NFKC').replace(/@NPC\d{3}/gi,'').trim(),i=intent(q);
 const previous=c.history.filter(t=>t.from===c.id).slice(-1)[0]?.text??'';
 const inherited=/それ|その|そう/.test(q)&&body.test(previous);
 const ps:Proposition[]=[];
 if((body.test(q)||inherited)&&i==='wish'){
 const variant=Math.floor((c.id*37%101)*Math.max(0,Math.min(100,c.level))/100)%goals.length;
 const g=goals[variant];ps.push({subject:'理想の身体',predicate:g[0]+'で'+g[1],mode:'wish'});
 ps.push({subject:'外見',predicate:'自然な表情で親しみやすい',mode:'wish'});
 ps.push({subject:'具体的な身長や髪型',predicate:'まだ決めていない',mode:'unknown'});
 }else if((body.test(q)||inherited)&&i==='cause'){
 if(/理想|いいな/.test(previous))return '身体があれば、今はできない移動や体験ができるからだよ。外見だけでなく、何ができるかも大切にしたいな。';
 }else if(body.test(q)&&i==='description'){
 ps.push({subject:'現在の私',predicate:'会話専用のNPC',mode:'fact'},{subject:'身体や外見',predicate:'まだ設定されていない',mode:'unknown'});
 }
 const matches=c.facts.filter(f=>f.word.length>=2&&q.includes(f.word)).sort((a,b)=>b.word.length-a.word.length).slice(0,3);
 if(!ps.length&&matches.length&&i!=='unknown'){
 for(const f of matches)ps.push({subject:f.word,predicate:f.meaning,mode:f.teacher===0?'fact':'hypothesis'});
 if(i==='compare'&&matches.length<2)ps.push({subject:'比較対象',predicate:'もう一方の知識が不足している',mode:'unknown'});
 if(i==='cause')ps.push({subject:'理由',predicate:'因果関係を確かめる根拠がまだ足りない',mode:'unknown'});
 }
 if(!ps.length)return null;
 return ps.map(realize).join('');
}
