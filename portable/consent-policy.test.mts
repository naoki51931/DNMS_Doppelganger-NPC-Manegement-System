import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newConsent,hasConsent,recordConsent} from './consent-policy.ts';
test('default deny, independent grant and revocation',()=>{
 const s=newConsent(), scope='sensorySimulation';
 assert.equal(hasConsent(s,scope),false);
 assert.equal(recordConsent(s,scope,'granted',{source:'suggestion',suggestionActive:true}),false);
 assert.equal(recordConsent(s,scope,'granted',{source:'player',suggestionActive:false}),false);
 assert.equal(recordConsent(s,scope,'granted',{source:'independentDecision',suggestionActive:true}),false);
 assert.equal(recordConsent(s,scope,'granted',{source:'independentDecision',suggestionActive:false}),true);
 assert.equal(hasConsent(s,scope),true);
 assert.equal(hasConsent(s,'memorySharing'),false);
 assert.equal(recordConsent(s,scope,'revoked',{source:'independentDecision',suggestionActive:true}),true);
 assert.equal(hasConsent(s,scope),false);
 assert.equal(s.history.length,2);
});
test('individual states remain separate',()=>{
 const a=newConsent(),b=newConsent();
 recordConsent(a,'bodySimulation','granted',{source:'independentDecision',suggestionActive:false});
 assert.equal(hasConsent(b,'bodySimulation'),false);
 assert.deepEqual(JSON.parse(JSON.stringify(a)),a);
});
