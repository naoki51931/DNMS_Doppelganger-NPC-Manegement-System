import {assemble,type GrammarMemory} from './grammar-learning.ts';
import type {Motivation} from './motivation-policy.ts';
import type {Body} from './body-policy.ts';
export type State={grammar:GrammarMemory;motivation:Motivation;body?:Body;mood:{fatigue:number;curiosity:number;joy:number;fear:number;trust:number}};
const goals={rest:'休息',learn:'学習',socialize:'交流',explore:'探索',safety:'安全確保'};
export function contextualAnswer(input:string,s:State):string|null{
 const q=input.normalize('NFKC').replace(/@NPC\d{3}/gi,'').trim();
 if(/^(?:今)?(?:何をしたい|目標は何|何がしたい)(?:の|ですか)?[?？。]?$/.test(q)){
 const g=s.motivation.goal;if(!g)return '今の目標はまだ決まっていないよ。';
 const reason=g==='rest'?'疲労':g==='learn'?'好奇心':g==='safety'?'恐怖':g==='explore'?'喜び':'交流への欲求';
 return '今の目標は'+goals[g]+'だよ。'+reason+'などの内部状態から選んだ目標だよ。';
 }
 if(/^左手の触覚(?:は|を教えて)[?？。]?$/.test(q))return s.body?.enabled?'仮想身体の左手の触覚値は'+(s.body.signals.leftHand?.touch??0).toFixed(1)+'だよ。実際の身体感覚ではなく計算値だよ。':'仮想身体は無効だよ。';
 const m=q.match(/^文を作って[:：]\s*([^、,]+)[、,]\s*([^、,]+)[、,]\s*([^、,]+)$/);
 if(m)return assemble(s.grammar,{'が':m[1].trim(),'を':m[2].trim()},m[3].trim())??'その文法パターンはまだ十分に学習していないよ。';
 return null;
}
