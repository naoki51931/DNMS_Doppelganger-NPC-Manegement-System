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
 if(/^(?:今の感覚|身体の状態|仮想身体の状態|感覚値)(?:は|を教えて)?[?？。]?$/.test(q)){
 if(!s.body?.enabled)return '仮想身体は無効だよ。';
 const labels={head:'頭',torso:'胴体',leftHand:'左手',rightHand:'右手',leftFoot:'左足',rightFoot:'右足',leftThumb:'左親指',leftIndex:'左人差し指',leftMiddle:'左中指',leftRing:'左薬指',leftLittle:'左小指',rightThumb:'右親指',rightIndex:'右人差し指',rightMiddle:'右中指',rightRing:'右薬指',rightLittle:'右小指'};
 const senses={touch:'触覚',warmth:'温覚',cold:'冷覚',pain:'痛覚',position:'位置感覚'};
 const values=Object.entries(s.body.signals).flatMap(([part,signals])=>Object.entries(signals??{}).filter(([,v])=>Number.isFinite(v)&&v>=0.1).map(([sense,v])=>labels[part as keyof typeof labels]+'の'+senses[sense as keyof typeof senses]+' '+v.toFixed(1)));
 return '仮想身体は有効だよ。'+(values.length?values.join('、'):'現在の感覚信号はほぼゼロ')+'。シミュレーションの計算値だよ。';
 }
 if(/^(?:感覚の記憶|身体の経験|最後の感覚)(?:は|を教えて)?[?？。]?$/.test(q)){
 const e=s.body?.memory.slice(-1)[0];if(!e)return '仮想身体の感覚記録はまだないよ。';
 const labels={head:'頭',torso:'胴体',leftHand:'左手',rightHand:'右手',leftFoot:'左足',rightFoot:'右足',leftThumb:'左親指',leftIndex:'左人差し指',leftMiddle:'左中指',leftRing:'左薬指',leftLittle:'左小指',rightThumb:'右親指',rightIndex:'右人差し指',rightMiddle:'右中指',rightRing:'右薬指',rightLittle:'右小指'};
 const senses={touch:'触覚',warmth:'温覚',cold:'冷覚',pain:'痛覚',position:'位置感覚'};
 return '最後の仮想感覚記録は'+labels[e.part]+'の'+senses[e.sense]+'。入力 '+e.input.toFixed(1)+'、記録時の計算値 '+e.perceived.toFixed(1)+'だよ。現在の感覚値とは別の記録だよ。';
 }
 const m=q.match(/^文を作って[:：]\s*([^、,]+)[、,]\s*([^、,]+)[、,]\s*([^、,]+)$/);
 if(m)return assemble(s.grammar,{'が':m[1].trim(),'を':m[2].trim()},m[3].trim())??'その文法パターンはまだ十分に学習していないよ。';
 return null;
}
