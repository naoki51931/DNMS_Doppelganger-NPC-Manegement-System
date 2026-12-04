import {test} from 'node:test';import assert from 'node:assert/strict';import {selectAnswer} from './answer-evaluation.ts';
test('grounded answer wins',()=>assert.equal(selectAnswer([{text:'推測',source:'inference',grounded:false},{text:'記録',source:'knowledge',grounded:true}],[],0),'記録'));
test('avoid repeated equivalent candidate',()=>assert.equal(selectAnswer([{text:'同じ',source:'state',grounded:true},{text:'別の回答',source:'state',grounded:true}],['同じ'],0),'別の回答'));
