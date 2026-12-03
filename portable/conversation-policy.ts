// Conversation-only policy: no physical-world status reports.
export type Turn={from:number;to?:number;text:string};
export type Mood={joy:number;trust:number;fear:number;fatigue:number};
const topics=['好きな季節','最近考えていること','音楽','読書','将来の目標','友達との関係','休日の過ごし方'];
export function personalityVariant(id:number,level:number){return Math.max(0,Math.min(100,level))===0?0:Math.floor((id*37%101)*Math.max(0,Math.min(100,level))/100);}
export function opening(id:number,round:number,level=0){return topics[(personalityVariant(id,level)+round)%topics.length]+'について話さない？';}
export function reply(id:number,text:string,history:Turn[],mood:Mood,level=0):string{
 const variant=personalityVariant(id,level);const q=text.replace(/@NPC\d{3}/gi,'').trim();const prev=history.filter(t=>t.from===id).slice(-1)[0]?.text;
 if(/ありがとう|感謝/.test(q))return 'こちらこそ。話してくれてうれしいよ。';
 if(/こんにちは|こんばんは|おはよう|初めまして/.test(q))return 'こんにちは。今日はどんなことを話そうか？';
 if(/元気|気分|感情/.test(q))return mood.fatigue>70?'少し疲れているけど、話すのは好きだよ。':mood.joy>60?'今日は気分がいいよ。あなたはどう？':'落ち着いているよ。あなたはどんな気分？';
 if(/季節/.test(q))return ['春の新しい始まりが好きだな。','夏の長い夕暮れが好きだな。','秋の静かな雰囲気が好きだな。','冬の澄んだ空気が好きだな。'][variant%4]+' あなたは？';
 if(/音楽/.test(q))return ['静かな曲を聴く時間が好きだな。','明るい曲で気分を変えたいな。'][variant%2]+' どんな曲が好き？';
 if(/読書|本/.test(q))return '知らない考え方に出会える本がいいな。最近何か読んだ？';
 if(/目標|将来/.test(q))return 'もっといろいろな考え方を知って、自分で判断できるようになりたいな。あなたの目標は？';
 if(/友達|関係/.test(q))return '意見が違っても話し合える関係がいいと思う。あなたはどう思う？';
 if(/休日/.test(q))return 'ゆっくり考えたり、誰かと話したりする時間がほしいな。';
 if(/最近考え/.test(q))return '同じ出来事でも人によって感じ方が違うのが面白いと思っているよ。';
 if(/悲しい|つらい|疲れた/.test(q))return 'そうだったんだ。何があったのか、話せる範囲で聞かせて。';
 if(/そうだね|同じ|わかる|私も/.test(q))return '共通点があるとうれしいね。どんなところが特にそう思う？';
 if(/名前|誰/.test(q))return '私はNPC'+String(id).padStart(3,'0')+'だよ。ここでみんなと話している。';
 if(/来て|採掘|移動して/.test(q))return 'ここでは会話だけできるよ。身体を動かすにはWorldが必要なんだ。';
 const options=['その話についてもう少し詳しく聞きたいな。','どうしてそう思ったの？','具体的にはどんなことを考えているの？'];return options.find(x=>x!==prev)??options[0];
}

export type Dialogue={a:number;b:number;topic:string;used:string[];pending:string|null;next:number;done:boolean};
const followups:Record<string,string[]>={'好きな季節':['その季節のどんなところが好き？','季節によって過ごし方も変わると思う。'],'最近考えていること':['同じ経験でも解釈が違うのはなぜだろう？','経験や記憶の違いが影響すると思う。'],'音楽':['音楽を聴くと気分が変わるのは面白いね。どんな時に聴きたい？','静かに考えたい時に聴きたいな。'],'読書':['本から得た考えをどう活かしたい？','別の視点から物事を考えるために活かしたいな。'],'将来の目標':['その目標に向けて何から始めたい？','まず身近な疑問を一つずつ考えたい。'],'友達との関係':['意見が違った時はどうしたい？','相手の理由を聞いてから自分の意見を伝えたい。'],'休日の過ごし方':['休む時間にはどんな意味があると思う？','気持ちを整理して次の活動に備えられると思う。']};
export function beginDialogue(a:number,b:number,round:number,level=0):Dialogue{const topic=topics[(personalityVariant(a,level)+round)%topics.length];return {a,b,topic,used:[],pending:null,next:a,done:false};}
export function advanceDialogue(d:Dialogue,mood:Mood,level=0):Turn|null{
 if(d.done)return null;const from=d.next,to=from===d.a?d.b:d.a;let text:string;
 if(!d.used.length){text=d.topic+'について話さない？';d.pending='opening';}
 else if(d.pending==='opening'){text=reply(from,d.used[0],[],mood,level);d.pending=text.endsWith('？')?'reciprocal':null;}
 else if(d.pending==='reciprocal'){text=reply(from,d.topic,[],mood,level).replace(/ (あなたは？|どんな曲が好き？|最近何か読んだ？|あなたの目標は？|あなたはどう思う？)$/,'');d.pending=null;}
 else if(d.pending==='detail'){text=followups[d.topic][1];d.pending=null;}
 else if(!d.used.includes(followups[d.topic][0])&&mood.fatigue<85){text=followups[d.topic][0];d.pending=text.endsWith('？')?'detail':null;}
 else if(!d.used.includes(followups[d.topic][1])&&mood.fatigue<85){text=followups[d.topic][1];}
 else if(d.used.includes('話せてよかった。ありがとう。')){text='こちらこそ。また話そうね。';d.done=true;}
 else{text='話せてよかった。ありがとう。';}
 const last=d.used[d.used.length-1];if(last&&text.normalize('NFKC').replace(/\s/g,'')===last.normalize('NFKC').replace(/\s/g,'')){text='同じだからって繰り返さないでよー。別の考えも聞かせてほしいな。';d.pending=null;}
 d.used.push(text);d.next=to;return {from,to,text};
}
