import {newConsent,type ConsentState} from './consent-policy.ts';
// DNMS authoritative portable offline decision policy. No world or DOM dependencies.
export type Emotion={joy:number;trust:number;fear:number;fatigue:number;anger:number;sadness:number;curiosity:number;arousal?:number};
export type Actor={consent?:ConsentState;suggestionActive?:boolean;emotion?:Emotion;action:string;mined:number;auto:boolean;items:Record<string,number>;stored?:Record<string,number>};
export type ChatEntry={tick:number;from:number;to?:number;text:string};
export const feelings=(n:Actor)=>{const e=n.emotion??(n.emotion={joy:50,trust:60,fear:10,fatigue:0,anger:0,sadness:0,curiosity:65});if(!Number.isFinite(e.arousal))e.arousal=0;return e;};
export const adjust=(n:Actor,k:keyof Emotion,d:number)=>{const e=feelings(n);e[k]=Math.max(0,Math.min(100,(e[k]??0)+d));};
export const tickEmotion=(n:Actor)=>{adjust(n,'fatigue',n.auto?1:-3);adjust(n,'fear',-1);};
export const recipients=(value:string,count:number,selected:number)=>{const ids=[...new Set(Array.from(value.matchAll(/@NPC(\d{3})(?!\d)/gi),m=>Number(m[1])).filter(id=>id>=1&&id<=count))];return ids.length?ids:/@プレイヤー|@NPC/i.test(value)?[]:[selected];};
export function decideChat(n:Actor,value:string):{reply:string;call?:'forced'|'normal';hold?:boolean;resume?:boolean}{
 const e=feelings(n),forced=value.includes('プレイヤー命令');
 if(/再開|待機解除|もう行っていい|仕事に戻|採掘に戻/.test(value))return {resume:true,reply:'待機を解除し、元の活動に戻ります。'};
 if(/留ま|とどま|待機|待って|そばにいて|近くにいて|動かないで/.test(value))return {call:forced?'forced':'normal',hold:true,reply:'近くに移動し、次の指示まで待機します。'};
 if(forced||/来て|おいで|集合|こっち|こちらへ/.test(value)){
 if(!forced&&(e.fatigue>85||e.trust<25))return {reply:'少し休んでからでもいいですか？'};
 return {call:forced?'forced':'normal',reply:forced?'プレイヤー命令を受領。直ちに向かいます。':'わかりました。そちらへ向かいます。'};
 }
 if(/ありがとう|お疲れ|すごい/.test(value)){adjust(n,'joy',10);adjust(n,'trust',4);return {reply:'ありがとうございます。嬉しいです。'};}
 if(/ダイヤ/.test(value))return {reply:'ダイヤは所持'+(n.items.DIAMOND_ORE??0)+'個、保管'+(n.stored?.DIAMOND_ORE??0)+'個です。'};
 return {reply:/何して|状況|現在|今何/.test(value)?'現在は'+n.action+'です。':'指示の意味を理解できませんでした。もう少し具体的に教えてください。'};
}
export function exchange(a:Actor,b:Actor):[string,string]{const diamonds=(a.items.DIAMOND_ORE??0)+(a.stored?.DIAMOND_ORE??0);return ['現在は'+a.action+'。採掘累計'+a.mined+'個、ダイヤ'+diamonds+'個です。','了解。こちらは'+b.action+'です。安全な帰還経路を確保しましょう。'];}
export function appendChat(chat:ChatEntry[],entry:ChatEntry){chat.push({...entry,text:entry.text.slice(0,240)});if(chat.length>500)chat.splice(0,chat.length-500);}
export const wantedResource=(tier:number,logs:number)=>tier===0||logs<1?'LOG':tier===1?'STONE':tier===2?'IRON_ORE':'DIAMOND_ORE';
export const shouldReturn=(items:Record<string,number>)=>Object.values(items).reduce((a,b)=>a+b,0)>=64||(items.DIAMOND_ORE??0)>=3;

export function updateSuggestion(n:Actor,input:string):boolean|null{const q=input.normalize('NFKC').replace(/@NPC\d{3}/gi,'').trim();if(q==='催眠解除'){n.suggestionActive=false;return false;}if(q==='催眠'){n.suggestionActive=true;return true;}return null;}

export function consentFor(n:Actor):ConsentState{return n.consent??(n.consent=newConsent());}
