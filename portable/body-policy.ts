export const parts=['head','torso','leftHand','rightHand','leftFoot','rightFoot','leftThumb','leftIndex','leftMiddle','leftRing','leftLittle','rightThumb','rightIndex','rightMiddle','rightRing','rightLittle'] as const;
export type Part=typeof parts[number];
const fingerParts:Record<string,Part>={'左親指':'leftThumb','左人差し指':'leftIndex','左中指':'leftMiddle','左薬指':'leftRing','左小指':'leftLittle','右親指':'rightThumb','右人差し指':'rightIndex','右中指':'rightMiddle','右薬指':'rightRing','右小指':'rightLittle'};
export type Sense='touch'|'warmth'|'cold'|'pain'|'position';
export type SensoryEvent={at:number;part:Part;sense:Sense;input:number;perceived:number};
export type Body={responseMode?:'normal'|'test';sensitivity?:number;enabled:boolean;signals:Partial<Record<Part,Partial<Record<Sense,number>>>>;memory:SensoryEvent[]};
export function newBody():Body{return {enabled:false,signals:{},memory:[]};}
const clamp=(n:number)=>Number.isFinite(n)?Math.max(0,Math.min(100,n)):0;
export function stimulate(b:Body,part:Part,sense:Sense,intensity:number,duration:number,at=Date.now()):SensoryEvent|null{
 if(!b.enabled||!parts.includes(part)||!['touch','warmth','cold','pain','position'].includes(sense)||!Number.isFinite(duration)||duration<=0)return null;
 const input=clamp(intensity),state=b.signals[part]??(b.signals[part]={}),previous=state[sense]??0;
 const threshold=sense==='pain'?40:10;
 const perceived=clamp(Math.max(0,input-threshold)*(sense==='touch'||sense==='warmth'||sense==='cold'?Math.max(1,Math.min(5,b.sensitivity??1)):1)*(1-Math.exp(-duration/1000))*(1-previous/200));
 state[sense]=perceived;const event={at,part,sense,input,perceived};b.memory.push(event);if(b.memory.length>1000)b.memory.splice(0,b.memory.length-1000);return event;
}
export function decayBody(b:Body,elapsedMs:number){if(!Number.isFinite(elapsedMs)||elapsedMs<=0)return;for(const state of Object.values(b.signals))if(state)for(const sense of Object.keys(state) as Sense[])state[sense]=clamp((state[sense]??0)*Math.exp(-elapsedMs/5000));}

export function calibrateSense(b:Body,active:boolean,input:string):boolean{if(!active){b.sensitivity=1;return false;}if(!b.enabled)return false;if(input.normalize('NFKC').replace(/@NPC\d{3}/gi,'').trim()==='感覚が鋭くなる'){b.sensitivity=5;return true;}return false;}

// Explicit, bounded virtual sensor test commands; no implied physical experience.
export function sensorCommand(b:Body,input:string):SensoryEvent|null{
 const q=input.normalize('NFKC').replace(/@NPC\d{3}/gi,'').trim();
 const m=q.match(/^(左手|右手|左足|右足|左親指|左人差し指|左中指|左薬指|左小指|右親指|右人差し指|右中指|右薬指|右小指)の(触覚|温覚|冷覚)テスト(?:[。！!])?$/);if(!m)return null;
 const p:Record<string,Part>={'左手':'leftHand','右手':'rightHand','左足':'leftFoot','右足':'rightFoot',...fingerParts};
 const senses:Record<string,Sense>={'触覚':'touch','温覚':'warmth','冷覚':'cold'};
 return stimulate(b,p[m[1]],senses[m[2]],50,1000);
}

export function interpretTouch(b:Body,input:string):{event:SensoryEvent;prediction:boolean}|null{
 if(!b.enabled)return null;
 const q=input.normalize('NFKC').replace(/@NPC\d{3}/gi,'').trim();
 const m=q.match(/^(左手|右手|左足|右足|左親指|左人差し指|左中指|左薬指|左小指|右親指|右人差し指|右中指|右薬指|右小指)に(触れる|触れたらどう感じる|触ったらどう感じる)[。?？]?$/);if(!m)return null;
 const p:Record<string,Part>={'左手':'leftHand','右手':'rightHand','左足':'leftFoot','右足':'rightFoot',...fingerParts};
 const prediction=m[2]!=='触れる';const target=prediction?{...b,signals:Object.fromEntries(Object.entries(b.signals).map(([k,v])=>[k,{...v}])),memory:[]}:b;
 const event=stimulate(target,p[m[1]],'touch',50,1000);return event?{event,prediction}:null;
}

export function describeSensor(b:Body,e:SensoryEvent,prediction=false):string{
 if(b.responseMode==='test')return (prediction?'予測値 ':'計算値 ')+e.perceived.toFixed(1)+(prediction?'。身体信号は変更していないよ。':'。');
 const part={head:'頭',torso:'胴体',leftHand:'左手',rightHand:'右手',leftFoot:'左足',rightFoot:'右足',leftThumb:'左親指',leftIndex:'左人差し指',leftMiddle:'左中指',leftRing:'左薬指',leftLittle:'左小指',rightThumb:'右親指',rightIndex:'右人差し指',rightMiddle:'右中指',rightRing:'右薬指',rightLittle:'右小指'}[e.part];
 if(e.perceived<0.1)return prediction?'ほとんど変化はなさそう。':'特に変化はないみたい。';
 if(e.sense==='touch')return prediction?part+'に何か触れたような反応になりそう。':part+'に何か触れたみたい。';
 if(e.sense==='warmth'||e.sense==='cold')return part+'が'+(e.sense==='warmth'?'温かく':'冷たく')+(prediction?'なりそう。':'なったみたい。');
 return '仮想身体に変化があったみたい。';
}

export function imaginedSense(b:Body,active:boolean,input:string):SensoryEvent|null{
 if(!active||!b.enabled)return null;
 const q=input.normalize('NFKC').replace(/@NPC\d{3}/gi,'').trim();
 const m=q.match(/^(左手|右手|左足|右足)(?:が(温かくなる|冷たくなる)|に(風が当たる))(?:と想像してみて)?[。]?(?:どう感じる[?？]?)?$/);if(!m)return null;
 const p:Record<string,Part>={'左手':'leftHand','右手':'rightHand','左足':'leftFoot','右足':'rightFoot',...fingerParts};
 return stimulate(b,p[m[1]],m[2]==='温かくなる'?'warmth':m[2]==='冷たくなる'?'cold':'touch',50,1000);
}
