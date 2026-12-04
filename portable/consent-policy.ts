export type ConsentScope = 'bodySimulation' | 'sensorySimulation' | 'suggestionSimulation' | 'memorySharing';
export type ConsentDecision = 'granted' | 'denied' | 'revoked';
export type ConsentEvent = {scope:ConsentScope;decision:ConsentDecision;at:number};
export type ConsentState = {decisions:Partial<Record<ConsentScope,ConsentDecision>>;history:ConsentEvent[]};
export function newConsent():ConsentState{return {decisions:{},history:[]};}
export function hasConsent(state:ConsentState,scope:ConsentScope):boolean{return state.decisions[scope]==='granted';}
export function recordConsent(state:ConsentState,scope:ConsentScope,decision:ConsentDecision,context:{source:'independentDecision'|'suggestion'|'player';suggestionActive:boolean}):boolean{
 if(decision!=='revoked'&&(context.source!=='independentDecision'||context.suggestionActive))return false;
 state.decisions[scope]=decision;
 state.history.push({scope,decision,at:Date.now()});
 return true;
}
