import {test} from 'node:test';import assert from 'node:assert/strict';import {chooseGoal,newMotivation,interact} from './motivation-policy.ts';
test('fatigue prioritizes rest',()=>assert.equal(chooseGoal({fatigue:100,curiosity:30,joy:50,fear:0,trust:50}),'rest'));
test('relationships are individual and bounded',()=>{const a=newMotivation(),b=newMotivation();for(let i=0;i<100;i++)interact(a,2,'positive');assert.equal(a.relationships[2].trust,100);assert.equal(b.relationships[2],undefined);assert.equal(interact(a,257,'positive'),null);});

import {embodiedGoal} from './motivation-policy.ts';
test('environmental safety priority',()=>{const mood={fatigue:0,curiosity:90,joy:50,fear:0,trust:50};const body={enabled:true,signals:{leftHand:{cold:80}}};assert.equal(embodiedGoal(mood,null,body),'safety');body.enabled=false;assert.equal(embodiedGoal(mood,null,body),'learn');});
