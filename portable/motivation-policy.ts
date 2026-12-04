export type Mood={fatigue:number;curiosity:number;joy:number;fear:number;trust:number};
export type Goal='rest'|'learn'|'socialize'|'explore'|'safety';
export type Relationship={trust:number;affinity:number;interactions:number;lastAt:number};
export type Motivation={goal:Goal|null;relationships:Record<string,Relationship>};
export function newMotivation():Motivation{return {goal:null,relationships:{}};}
const clamp=(n:number)=>Number.isFinite(n)?Math.max(0,Math.min(100,n)):0;
export function chooseGoal(m:Mood,previous:Goal|null=null):Goal{
 const scores:Record<Goal,number>={rest:clamp(m.fatigue),learn:clamp(m.curiosity),socialize:clamp(m.trust)*.7+(100-clamp(m.joy))*.3,explore:clamp(m.joy)*.7,safety:clamp(m.fear)};
 if(previous)scores[previous]+=5;
 return (Object.keys(scores) as Goal[]).sort((a,b)=>scores[b]-scores[a])[0];
}
export function interact(state:Motivation,other:number,outcome:'positive'|'negative'|'neutral',at=Date.now()):Relationship|null{
 if(!Number.isInteger(other)||other<1||other>256)return null;
 const r=state.relationships[other]??{trust:50,affinity:50,interactions:0,lastAt:0};
 const delta=outcome==='positive'?2:outcome==='negative'?-3:0;
 const next={trust:clamp(r.trust+delta),affinity:clamp(r.affinity+delta),interactions:Math.min(Number.MAX_SAFE_INTEGER,r.interactions+1),lastAt:at};
 state.relationships[other]=next;return next;
}

export type SensorySnapshot={enabled:boolean;signals:Record<string,Partial<Record<'cold'|'warmth'|'pain',number>>|undefined>};
export function embodiedGoal(m:Mood,previous:Goal|null,body?:SensorySnapshot):Goal{
 if(!body?.enabled)return chooseGoal(m,previous);
 const signals=Object.values(body.signals);const peak=(key:'cold'|'warmth'|'pain')=>Math.max(0,...signals.map(s=>clamp(s?.[key]??0)));
 if(peak('pain')>=40||peak('cold')>=60||peak('warmth')>=60)return 'safety';
 return chooseGoal(m,previous);
}

export type GoalAction={kind:'rest'|'pause'|'observe'|'plan';fatigueDelta:number;description:string};
export function planGoalAction(goal:Goal):GoalAction{
 switch(goal){case 'rest':return {kind:'rest',fatigueDelta:-3,description:'仮想休息'};case 'safety':return {kind:'pause',fatigueDelta:0,description:'安全確認のため活動を中断'};case 'learn':return {kind:'observe',fatigueDelta:0,description:'学習対象を確認'};default:return {kind:'plan',fatigueDelta:0,description:goal==='socialize'?'交流を計画':'探索を計画'};}
}
