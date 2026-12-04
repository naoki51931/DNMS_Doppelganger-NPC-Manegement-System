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

// Rule-based simulated preference, not human consent. Only ordinary diagnostic scopes.
export function decideDiagnosticConsent(state:ConsentState,scope:'bodySimulation'|'sensorySimulation',context:{suggestionActive:boolean;fatigue:number;fear:number}):boolean{
 if(context.suggestionActive||state.decisions[scope]==='revoked'||state.decisions[scope]==='denied')return false;
 if(!Number.isFinite(context.fatigue)||!Number.isFinite(context.fear))return false;
 if(scope==='sensorySimulation'&&!hasConsent(state,'bodySimulation'))return false;
 if(hasConsent(state,scope))return true;
 const willing=context.fatigue<70&&context.fear<40;recordConsent(state,scope,willing?'granted':'denied',{source:'independentDecision',suggestionActive:false});return willing;
}
