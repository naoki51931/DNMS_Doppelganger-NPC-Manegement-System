import {test} from 'node:test';import assert from 'node:assert/strict';import {generate,intent} from './generative-language.ts';
const c={id:1,facts:[],history:[],level:0,joy:50,fatigue:0};
test('wish and current facts differ',()=>{assert.equal(intent('理想の身体は？'),'wish');const a=generate('君が持ちたい理想の体について教えて',c);assert.match(a!,/自由に動ける/);assert.notEqual(a,generate('現在の身体を教えて',c));assert.equal(a,generate('君が持ちたい理想の体について教えて',{...c,id:256}));});
test('shared facts and hypotheses',()=>{assert.match(generate('星庭と月庭の違いは？',{...c,facts:[{word:'星庭',meaning:'星を観察する庭',teacher:0},{word:'月庭',meaning:'月を観察する庭',teacher:2}]})!,/仮説/);});
