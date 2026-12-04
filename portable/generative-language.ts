export type Fact={word:string;meaning:string;teacher:number;confidence?:number};
export type Context={body?:{enabled:boolean;signals:Record<string,Partial<Record<string,number>>|undefined>};id:number;facts:Fact[];history:{from:number;text:string}[];level:number;joy:number;fatigue:number};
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
export type Proposition={subject:string;predicate:string;mode:'fact'|'wish'|'hypothesis'|'unknown'};
const body=/身体|外観|外見|見た目|容姿|身長|髪型|体型|体について|理想の体/;
const goals=[['健康','自由に動ける'],['自然な表情','親しみやすい'],['丈夫な身体','長く活動できる']];
export function realize(p:Proposition):string{
 switch(p.mode){case 'wish':return p.subject+'は'+p.predicate+'といいな。';case 'hypothesis':return p.subject+'は'+p.predicate+'という仮説があるよ。';case 'unknown':return p.subject+'については'+p.predicate+'。';default:return p.subject+'は'+p.predicate+(/(?:する|できる|いる|ある|ない|い)$/.test(p.predicate)?'よ。':'だよ。');}
}
export function generate(input:string,c:Context):string|null{
 const q=input.normalize('NFKC').replace(/@NPC\d{3}/gi,'').trim(),i=intent(q);
 if(/どう感じ|何を感じ|感覚|痛い|冷たい|温かい/.test(q)&&/指|身体|触|皮膚|催眠|体温/.test(q)){if(!c.body?.enabled)return '仮想身体は無効だよ。';const active=Object.values(c.body.signals).some(v=>Object.values(v??{}).some(n=>typeof n==='number'&&n>=0.1));return active?'仮想身体は有効で、計算済みの感覚信号があるよ。今の感覚は？と聞くと現在値を確認できるよ。':'仮想身体は有効だけど、現在の感覚信号はほぼゼロだよ。文章上の設定だけでは感覚信号は発生しないよ。';}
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
 const facts=c.facts.filter(f=>f.confidence!==0.1);
 const graph=buildGraph(facts);
 const direct=graph.filter(e=>q.includes(e.subject));
 const related=direct.flatMap(e=>walkGraph(graph,e.subject)).slice(0,6);
 const matches=facts.filter(f=>f.word.length>=2&&q.includes(f.word)).sort((a,b)=>b.word.length-a.word.length).slice(0,3);
 if(!ps.length&&matches.length&&i!=='unknown'){
 for(const f of matches)ps.push({subject:f.word,predicate:f.meaning,mode:f.teacher===0?'fact':'hypothesis'});
 if(i==='compare'&&matches.length<2)ps.push({subject:'比較対象',predicate:'もう一方の知識が不足している',mode:'unknown'});
 if(i==='cause')ps.push({subject:'理由',predicate:'因果関係を確かめる根拠がまだ足りない',mode:'unknown'});
 }
 if(i==='description'||i==='definition'||i==='compare'){for(const e of direct.filter(e=>e.relation==='is-a')){const chain=walkGraph(graph,e.subject);for(const x of chain.filter(x=>x.relation==='is-a'&&x.subject!==e.subject)){const predicate=x.object+'の一種';if(!ps.some(p=>p.subject===e.subject&&p.predicate===predicate))ps.push({subject:e.subject,predicate,mode:'hypothesis'});}}}
 if(!ps.length)return null;
 if(i==='description'||i==='definition')for(const e of related)if(!ps.some(p=>p.subject===e.subject))ps.push({subject:e.subject,predicate:e.definition,mode:e.tentative?'hypothesis':'fact'});
 const candidates=[ps.map(realize).join(''),compose(ps),ps.map((p,j)=>j===0?realize(p):'また、'+realize(p)).join('')];
 return candidates.sort((a,b)=>score(b,q,ps,previous,c)-score(a,q,ps,previous,c))[0];
}

export type Edge={subject:string;object:string;relation:'is-a'|'purpose';definition:string;tentative:boolean};
export function buildGraph(facts:Fact[]):Edge[]{
 const edges:Edge[]=[];
 for(const f of facts){const m=f.meaning.match(/^(.+?)(?:の一種|の仲間)(?:です|だ)?[。]?$/);const purpose=f.meaning.match(/^(.+?)ための(.+)$/);
 if(m)edges.push({subject:f.word,object:m[1],relation:'is-a',definition:f.meaning,tentative:f.teacher!==0});
 else if(purpose)edges.push({subject:f.word,object:purpose[2],relation:'purpose',definition:f.meaning,tentative:f.teacher!==0});
 }return edges;
}
export function score(text:string,q:string,ps:Proposition[],previous:string,c:Context):number{
 const relevant=ps.filter(p=>q.includes(p.subject)).length/Math.max(1,ps.length);
 const grounded=ps.filter(p=>text.includes(p.predicate)).length/Math.max(1,ps.length);
 const context=text===previous?0:1;
 const personality=c.fatigue>70?Math.max(0,1-text.length/500):1;
 const natural=Math.max(0,1-0.15*(text.match(/だよ。/g)?.length??0)-0.1*(text.match(/また、/g)?.length??0));
 return .30*relevant+.25*grounded+.20*context+.15*personality+.10*natural;
}

export function walkGraph(graph:Edge[],start:string):Edge[]{
 const seen=new Set([start]),out:Edge[]=[];let frontier=[start];
 for(let depth=0;depth<4&&frontier.length;depth++){const next:string[]=[];for(const node of frontier)for(const e of graph){if(e.subject!==node||e.relation!=='is-a'||seen.has(e.object))continue;seen.add(e.object);out.push(e);next.push(e.object);if(out.length>=16)return out;}frontier=next;}return out;
}
export function knowledgeQuestion(facts:Fact[],used:string[]):string|null{
 const f=facts.find(f=>f.word.length>=2&&!used.some(t=>t.includes(f.word)));
 return f?f.word+'について、どんなことを知っている？':null;
}

export function compose(ps:Proposition[]):string{
 const out:string[]=[];let i=0;
 while(i<ps.length){const p=ps[i],n=ps[i+1];
 if(n&&p.mode==='fact'&&n.mode==='fact'&&p.subject===n.subject&&/の一種$/.test(p.predicate)&&/の一種$/.test(n.predicate)){
 out.push(p.subject+'は'+p.predicate+'であり、'+n.predicate+'でもあるよ。');i+=2;continue;
 }
 if(n&&p.mode==='wish'&&n.mode==='wish'){
 out.push(p.subject+'は'+p.predicate+'といいな。'+n.subject+'も'+n.predicate+'といいね。');i+=2;continue;
 }
 out.push(realize(p));i++;
 }return out.join('');
}
