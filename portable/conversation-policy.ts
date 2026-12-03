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
