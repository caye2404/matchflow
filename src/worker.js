/* Local reconciliation worker. Never makes network requests. */
'use strict';
self.onmessage=({data})=>{
 try{
  const {tables,options,smart,finance}=data;
  self.postMessage({phase:'exact'});
  const results=MatchFlow.reconcile(...tables,options);
  self.postMessage({phase:'review'});
  const smartReport=smart?MatchFlow.suggestMatches(results):null;
  const financial=finance?MatchFlow.financialReview(results):[];
  self.postMessage({phase:'done',results,smartReport,financial});
 }catch(error){self.postMessage({phase:'error',message:String(error?.message||error)})}
};
