import {test} from 'node:test';import assert from 'node:assert/strict';import {parseClause} from './grammar.ts';
test('roles',()=>{const c=parseClause('奈央が本を読む。');assert.deepEqual(c.roles.map(r=>[r.role,r.text]),[['agent','奈央'],['object','本']]);assert.equal(c.predicate,'読む');});
test('modality',()=>{const c=parseClause('もし身体があるなら何をする？');assert.equal(c.hypothetical,true);assert.equal(c.question,true);assert.equal(parseClause('本を読まない。').negative,true);});
