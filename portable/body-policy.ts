export const parts=['head','torso','leftHand','rightHand','leftFoot','rightFoot'] as const;
export type Part=typeof parts[number];
export type Sense='touch'|'warmth'|'cold'|'pain'|'position';
export type SensoryEvent={at:number;part:Part;sense:Sense;input:number;perceived:number};
export type Body={sensitivity?:number;enabled:boolean;signals:Partial<Record<Part,Partial<Record<Sense,number>>>>;memory:SensoryEvent[]};
export function newBody():Body{return {enabled:false,signals:{},memory:[]};}
const clamp=(n:number)=>Number.isFinite(n)?Math.max(0,Math.min(100,n)):0;
export function stimulate(b:Body,part:Part,sense:Sense,intensity:number,duration:number,at=Date.now()):SensoryEvent|null{
 if(!b.enabled||!parts.includes(part)||!['touch','warmth','cold','pain','position'].includes(sense)||!Number.isFinite(duration)||duration<=0)return null;
 const input=clamp(intensity),state=b.signals[part]??(b.signals[part]={}),previous=state[sense]??0;
 const threshold=sense==='pain'?40:10;
 const perceived=clamp(Math.max(0,input-threshold)*(sense==='touch'||sense==='warmth'||sense==='cold'?Math.max(1,Math.min(1.5,b.sensitivity??1)):1)*(1-Math.exp(-duration/1000))*(1-previous/200));
 state[sense]=perceived;const event={at,part,sense,input,perceived};b.memory.push(event);if(b.memory.length>1000)b.memory.splice(0,b.memory.length-1000);return event;
}
export function decayBody(b:Body,elapsedMs:number){if(!Number.isFinite(elapsedMs)||elapsedMs<=0)return;for(const state of Object.values(b.signals))if(state)for(const sense of Object.keys(state) as Sense[])state[sense]=clamp((state[sense]??0)*Math.exp(-elapsedMs/5000));}

export function calibrateSense(b:Body,active:boolean,input:string):boolean{if(!active){b.sensitivity=1;return false;}if(!b.enabled)return false;if(input.normalize('NFKC').replace(/@NPC\d{3}/gi,'').trim()==='感覚が鋭くなる'){b.sensitivity=1.5;return true;}return false;}
