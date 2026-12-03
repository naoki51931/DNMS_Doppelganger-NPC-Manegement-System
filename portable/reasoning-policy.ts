export type Fact={word:string;meaning:string;teacher:number};
export type Context={id:number;facts:Fact[];history:{from:number;text:string}[]};
export function reason(input:string,c:Context):string|null{
 const q=input.replace(/@NPC\d{3}/gi,'').normalize('NFKC').trim();
 const self=/君|あなた|自分|自身|外観|見た目|容姿|身体|体つき|体について/.test(q);
 if(self&&/外観|見た目|容姿|身体|体つき|体について|身長|髪|顔|服装|体型/.test(q)){
 return '私はNPC'+String(c.id).padStart(3,'0')+'だよ。ここは会話専用の環境だから、今は物理的な身体を持っていないんだ。身長、髪型、顔立ち、服装などの外観データも設定されていないよ。ほかのNPCとは初期人格を共有しているけれど、外見についてはまだ具体的に説明できないんだ。';
 }
 if(/何ができ|能力|得意/.test(q)&&self)return '会話をしたり、教わった言葉の意味を共有記憶に登録したり、会話から概念の仮説を作ったりできるよ。身体を使う行動はこの環境ではできないんだ。';
 const matches=c.facts.filter(f=>f.word.length>=2&&q.includes(f.word)).sort((a,b)=>b.word.length-a.word.length).slice(0,3);
 if(matches.length&&/どう|なぜ|説明|関係|考え|教えて/.test(q))return matches.map(f=>f.word+'については「'+f.meaning+'」'+(f.teacher===0?'と教わっているよ。':'という仮説があるよ。')).join('')+' 今の知識から説明できるのはここまでだよ。';
 if(/なぜ|理由|どうして/.test(q)){const prev=c.history.filter(t=>t.from===c.id).slice(-1)[0];if(prev)return '直前に私は「'+prev.text.slice(0,160)+'」と話したね。ただ、その理由を裏付ける十分な知識はまだないよ。';}
 if(/教えて|説明|何|どんな|詳しく|どう|なぜ|？|\?/.test(q))return null;
 return null;
}
