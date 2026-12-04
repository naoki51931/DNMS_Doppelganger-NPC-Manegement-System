export type Candidate={text:string;source:'state'|'knowledge'|'recall'|'inference'|'fallback';grounded:boolean};
export type Evaluation={candidate:Candidate;score:number;reasons:string[]};
export function evaluateAnswers(candidates:Candidate[],previous:string[],fatigue:number):Evaluation[]{
 const norm=(s:string)=>s.normalize('NFKC').replace(/\s+/g,'').trim();
 const recent=new Set(previous.slice(-5).map(norm));
 return candidates.filter(c=>c.text.trim()).map(candidate=>{
 const reasons:string[]=[];let score=candidate.grounded?60:20;
 if(candidate.source==='state'||candidate.source==='knowledge')score+=20;
 if(candidate.source==='fallback')score-=10;
 if(recent.has(norm(candidate.text))){score-=15;reasons.push('recent repetition');}
 if(!candidate.grounded){reasons.push('unverified');if(candidate.source==='inference')score-=15;}
 if(fatigue>70&&candidate.text.length>180){score-=5;reasons.push('long answer under fatigue');}
 return {candidate,score,reasons};
 }).sort((a,b)=>b.score-a.score);
}
export function selectAnswer(candidates:Candidate[],previous:string[],fatigue:number):string|null{
 return evaluateAnswers(candidates,previous,fatigue)[0]?.candidate.text??null;
}
