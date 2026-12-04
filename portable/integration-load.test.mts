import {test} from 'node:test';import assert from 'node:assert/strict';import {performance} from 'node:perf_hooks';
import {newBody,stimulate,decayBody} from './body-policy.ts';
import {newMotivation,chooseGoal,interact} from './motivation-policy.ts';
import {newGrammar,observeGrammar} from './grammar-learning.ts';
import {contextualAnswer} from './context-generation.ts';
import {selectAnswer} from './answer-evaluation.ts';
for(const count of [24,64,128,256])test('integrated load '+count,()=>{
 const mood={fatigue:20,curiosity:65,joy:50,fear:10,trust:60};
 const actors=Array.from({length:count},()=>({body:newBody(),motivation:newMotivation(),grammar:newGrammar(),mood:{...mood}}));
 const start=performance.now(),samples:number[]=[];const cpu=process.cpuUsage();
 for(let tick=0;tick<100;tick++){const t=performance.now();for(let i=0;i<count;i++){const a=actors[i];a.body.enabled=true;stimulate(a.body,'leftHand','touch',50,1000,tick*1000);decayBody(a.body,1000);a.motivation.goal=chooseGoal(a.mood,a.motivation.goal);interact(a.motivation,(i+1)%count+1,'neutral',tick);observeGrammar(a.grammar,'奈央が本を読む。');const answer=contextualAnswer('何をしたい？',a);assert.ok(answer);assert.equal(selectAnswer([{text:answer!,source:'state',grounded:true}],[],0),answer);}samples.push(performance.now()-t);}
 const json=JSON.stringify(actors),restored=JSON.parse(json);assert.equal(restored.length,count);assert.equal(restored[0].body.memory.length,100);assert.equal(restored[0].grammar.patterns['が|を'].count,100);assert.notEqual(actors[0].body,actors[1].body);
 const elapsed=performance.now()-start,used=process.cpuUsage(cpu);samples.sort((a,b)=>a-b);console.log(JSON.stringify({count,ticks:100,elapsedMs:elapsed,p95TickMs:samples[94],cpuMs:(used.user+used.system)/1000,heapBytes:process.memoryUsage().heapUsed,serializedBytes:Buffer.byteLength(json)}));
});
