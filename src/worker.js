/* Local reconciliation worker. Never makes network requests. */
'use strict';
self.onmessage=({data})=>{
 try{
  if(data.action==='export'){
   const {kind,results,suggestions,financial,meta}=data;
   self.postMessage({phase:'export'});
   let bytes;
   if(kind==='xlsx')bytes=MatchFlowReport.buildWorkbook(MatchFlowReport.reportSheets(results,suggestions,financial,meta));
   else {const csv=kind==='results'?MatchFlow.exportCSV(results):kind==='smart'?MatchFlow.exportSuggestionsCSV(suggestions):kind==='financial'?MatchFlow.exportFinancialCSV(financial):null;if(csv===null)throw Error('Unknown export type');bytes=new TextEncoder().encode(csv)}
   self.postMessage({phase:'exported',bytes},[bytes.buffer]);return;
  }
  const {tables,options,smart,finance}=data;
  self.postMessage({phase:'exact'});
  const results=MatchFlow.reconcile(...tables,options);
  self.postMessage({phase:'review'});
  const smartReport=smart?MatchFlow.suggestMatches(results):null;
  const financial=finance?MatchFlow.financialReview(results):[];
  self.postMessage({phase:'done',results,smartReport,financial});
 }catch(error){self.postMessage({phase:'error',message:String(error?.message||error)})}
};
