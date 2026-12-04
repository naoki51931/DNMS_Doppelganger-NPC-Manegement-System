export type Role='topic'|'agent'|'object'|'recipient'|'location'|'instrument'|'source'|'goal'|'modifier';
export type Clause={roles:{role:Role;text:string;particle:string}[];predicate:string;negative:boolean;hypothetical:boolean;question:boolean};
const particles:Record<string,Role>={'は':'topic','が':'agent','を':'object','に':'recipient','へ':'goal','で':'instrument','から':'source','まで':'goal'};
export function parseClause(input:string):Clause{
 const q=input.normalize('NFKC').replace(/@NPC\d{3}/gi,'').trim().slice(0,1000);
 const roles:Clause['roles']=[];let start=0;
 // Conservative boundary recognition; ambiguous particles remain heuristic.
 const re=/(から|まで|[はがをにへで])(?=[\p{Script=Han}\p{Script=Katakana}\s])/gu;
 for(const m of q.matchAll(re)){const at=m.index!;const phrase=q.slice(start,at).trim();if(phrase)roles.push({role:particles[m[0]],text:phrase,particle:m[0]});start=at+m[0].length;}
 const predicate=q.slice(start).replace(/[。?!？]+$/g,'').trim();
 return {roles,predicate,negative:/(?:ない|ません|なかった|ではない)(?:[。?？]|$)/.test(q),hypothetical:/もし|仮に|なら|としたら|だったら/.test(q),question:/[?？]|どう|何|なぜ|教えて/.test(q)};
}
