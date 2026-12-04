import {parseClause} from './grammar.ts';
export type Pattern={particles:string[];count:number;examples:string[]};
export type GrammarMemory={patterns:Record<string,Pattern>};
export function newGrammar():GrammarMemory{return {patterns:{}};}
export function observeGrammar(m:GrammarMemory,text:string):boolean{
 const c=parseClause(text);
 if(c.question||c.hypothetical||c.negative||!c.roles.length||c.roles.length>5||!c.predicate)return false;
 const particles=c.roles.map(r=>r.particle),key=particles.join('|');
 let p=m.patterns[key];
 if(!p){if(Object.keys(m.patterns).length>=128)return false;p=m.patterns[key]={particles,count:0,examples:[]};}
 p.count=Math.min(1000000,p.count+1);
 const example=text.slice(0,120);if(!p.examples.includes(example)&&p.examples.length<3)p.examples.push(example);
 return true;
}
export function assemble(m:GrammarMemory,slots:Record<string,string>,predicate:string):string|null{
 if(!predicate.trim())return null;
 const p=Object.values(m.patterns).filter(p=>p.count>=2&&p.particles.length===Object.keys(slots).length&&new Set(p.particles).size===p.particles.length&&p.particles.every(k=>typeof slots[k]==='string'&&slots[k].trim())).sort((a,b)=>b.count-a.count)[0];
 return p?p.particles.map(k=>slots[k]+k).join('')+predicate.replace(/[。]+$/,'')+'。':null;
}
