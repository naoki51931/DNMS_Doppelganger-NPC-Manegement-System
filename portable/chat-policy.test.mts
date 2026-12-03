import test from 'node:test';
import assert from 'node:assert/strict';
import {feelings,adjust,tickEmotion,recipients,decideChat,exchange,appendChat,wantedResource,shouldReturn} from './chat-policy.ts';
const actor=()=>({action:'採掘中',mined:5,auto:true,items:{DIAMOND_ORE:2},stored:{DIAMOND_ORE:3}});
test('priority overrides fatigue and distrust',()=>{const a=actor();feelings(a).fatigue=100;feelings(a).trust=0;assert.equal(decideChat(a,'来て').call,undefined);assert.equal(decideChat(a,'プレイヤー命令 来て').call,'forced');});
test('256 independent actors',()=>{const a=Array.from({length:256},actor);for(const n of a){adjust(n,'joy',100);tickEmotion(n);assert.equal(feelings(n).joy,100);}adjust(a[0],'trust',-100);assert.equal(feelings(a[1]).trust,60);});
test('mentions and resource policy',()=>{assert.deepEqual(recipients('@NPC001 @NPC256 @NPC001',256,2),[1,256]);assert.deepEqual(recipients('@NPC999',24,2),[]);assert.equal(wantedResource(3,1),'DIAMOND_ORE');assert.equal(shouldReturn({DIAMOND_ORE:3}),true);assert.equal(shouldReturn({DIRT:63}),false);});
test('chat history and actual resource counts',()=>{const a=actor();assert.match(decideChat(a,'ダイヤ').reply,/所持2個、保管3個/);assert.match(exchange(a,a)[0],/ダイヤ5個/);const chat=[];for(let i=0;i<600;i++)appendChat(chat,{tick:i,from:1,text:'a'.repeat(300)});assert.equal(chat.length,500);assert.equal(chat[0].tick,100);assert.equal(chat[0].text.length,240);});
