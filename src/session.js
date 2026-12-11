/* MatchFlow local session format. No storage or network access. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MatchFlowSession=api;})(globalThis,()=>{
'use strict';
const FORMAT='matchflow-session',VERSION=1,MAX_BYTES=64*1024*1024,MAX_CELLS=2000000,MAX_REVIEWS=50000;
const fail=msg=>{throw Error('Invalid session: '+msg)};
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function str(x,max,label){if(typeof x!=='string'||x.length>max)fail(label);return x}
function integer(x,min,max,label){if(!Number.isSafeInteger(x)||x<min||x>max)fail(label);return x}
function boolean(x,label){if(typeof x!=='boolean')fail(label);return x}
function table(t){
 if(!obj(t)||!Array.isArray(t.headers)||!Array.isArray(t.rows)||!Array.isArray(t.rowNumbers))fail('table structure');
 const headers=t.headers.map(h=>str(h,32767,'header'));
 if(!headers.length||headers.length>16384||headers.some(h=>!h||h.trim()!==h)||new Set(headers).size!==headers.length)fail('headers must be distinct and nonempty');
 if(t.rows.length*headers.length>MAX_CELLS||t.rowNumbers.length!==t.rows.length)fail('table exceeds size limit or row references missing');
 let last=0;
 const rowNumbers=t.rowNumbers.map(n=>{integer(n,1,Number.MAX_SAFE_INTEGER,'row number');if(n<=last)fail('row references must increase');last=n;return n});
 const rows=t.rows.map(r=>{if(!Array.isArray(r)||r.length!==headers.length)fail('row width');return r.map(v=>str(v,MAX_BYTES,'cell'))});
 const result={headers,rows,rowNumbers};if(t.sheet!==undefined)result.sheet=str(t.sheet,32767,'worksheet');
 return result;
}
function options(o,tables){
 if(!obj(o))fail('mapping');
 const out={};
 for(const [i,l] of ['A','B'].entries()){
  for(const k of ['key','key2','amount']){const name=k+l;out[name]=str(o[name]??(k==='key2'?'':null),32767,name);if((k!=='key2'||out[name])&&!tables[i].headers.includes(out[name]))fail(name+' not found')}
  if(out['key'+l]===out['amount'+l]||out['key2'+l]&&[out['key'+l],out['amount'+l]].includes(out['key2'+l]))fail('overlapping columns');
  const f=o['format'+l];if(!['dot','comma'].includes(f))fail('number format');out['format'+l]=f;
 }
 if(Boolean(out.key2A)!==Boolean(out.key2B))fail('incomplete composite key');
 out.tolerance=integer(o.tolerance,0,Number.MAX_SAFE_INTEGER,'tolerance');out.ignoreCase=boolean(o.ignoreCase,'ignoreCase');
 return out;
}
function signature(x){return JSON.stringify([x.keyA,x.keyB,x.rowA,x.rowB,x.cents,x.reason])}
function review(x){
 if(!obj(x))fail('review structure');
 const out={keyA:str(x.keyA,128,'key A'),keyB:str(x.keyB,128,'key B'),rowA:integer(x.rowA,1,Number.MAX_SAFE_INTEGER,'row A'),rowB:integer(x.rowB,1,Number.MAX_SAFE_INTEGER,'row B'),cents:integer(x.cents,-Math.floor(Number.MAX_SAFE_INTEGER/2),Math.floor(Number.MAX_SAFE_INTEGER/2),'amount'),reason:x.reason,decision:x.decision,note:str(x.note??'',500,'review note'),reviewedAt:str(x.reviewedAt,40,'review timestamp')};
 if(!['normalized_key','one_edit'].includes(out.reason)||!['accepted','rejected','pending'].includes(out.decision))fail('review status');
 if(!Number.isFinite(Date.parse(out.reviewedAt))||new Date(out.reviewedAt).toISOString()!==out.reviewedAt)fail('review timestamp');
 return out;
}
function validate(x){
 if(!obj(x)||x.format!==FORMAT||x.version!==VERSION)fail('unsupported format/version');
 if(!Array.isArray(x.tables)||x.tables.length!==2||!Array.isArray(x.names)||x.names.length!==2)fail('two datasets required');
 const tables=x.tables.map(table),names=x.names.map(n=>str(n,1024,'source name'));
 if(tables.reduce((n,t)=>n+t.rows.length*t.headers.length,0)>MAX_CELLS)fail('total cell limit');
 const mapping=options(x.options,tables),smart=boolean(x.smart,'smart'),finance=boolean(x.finance,'finance');
 if(smart&&mapping.key2A)fail('Smart Match cannot use composite keys');
 if(!Array.isArray(x.reviews)||x.reviews.length>MAX_REVIEWS)fail('review count');
 const reviews=x.reviews.map(review),keys=new Set(reviews.map(signature));if(keys.size!==reviews.length)fail('duplicate review decisions');
 if(reviews.length&&!smart)fail('reviews require Smart Match');
 return{format:FORMAT,version:VERSION,tables,names,options:mapping,smart,finance,reviews};
}
function encode(state){const validated=validate({...state,format:FORMAT,version:VERSION});const json=JSON.stringify(validated);if(new TextEncoder().encode(json).length>MAX_BYTES)fail('file exceeds 64 MiB');return json}
function decode(text){if(typeof text!=='string'||text.length>MAX_BYTES||new TextEncoder().encode(text).length>MAX_BYTES)fail('file exceeds 64 MiB');let x;try{x=JSON.parse(text)}catch{fail('malformed JSON')}return validate(x)}
function restoreReviews(suggestions,reviews){
 const validated=reviews.map(review),byKey=new Map(validated.map(x=>[signature(x),x]));
 if(byKey.size!==validated.length)fail('duplicate review decisions');
 const matched=new Set(),restored=suggestions.map(x=>{const id=signature(x),r=byKey.get(id);if(!r)return {...x};matched.add(id);return {...x,decision:r.decision,note:r.note,reviewedAt:r.reviewedAt}});
 return {suggestions:restored,applied:matched.size,unapplied:byKey.size-matched.size};
}
return{encode,decode,validate,restoreReviews,FORMAT,VERSION,MAX_BYTES};
});
