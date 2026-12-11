/* Portable reconciliation mappings only; no imported records. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MatchFlowProfile=api;})(globalThis,()=>{
'use strict';
const FORMAT='matchflow-profile',VERSION=1,MAX_BYTES=128*1024,MAX_TOLERANCE=Math.floor(Number.MAX_SAFE_INTEGER/2);
const fail=s=>{throw Error('Invalid profile: '+s)},obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function validate(x){
 if(!obj(x)||x.format!==FORMAT||x.version!==VERSION||!obj(x.options))fail('unsupported format or version');
 if(typeof x.name!=='string'||!x.name.trim()||x.name.trim().length>80)fail('name must contain 1–80 characters');
 const options={};
 for(const l of ['A','B']){
  for(const k of ['key','key2','amount']){const n=k+l,v=x.options[n];if(typeof v!=='string'||v.length>32767||v.trim()!==v||(!v&&k!=='key2'))fail(n);options[n]=v}
  const fields=[options['key'+l],options['key2'+l],options['amount'+l]].filter(Boolean);if(new Set(fields).size!==fields.length)fail('overlapping columns');
  const n='format'+l,v=x.options[n];if(!['dot','comma'].includes(v))fail(n);options[n]=v;
 }
 if(Boolean(options.key2A)!==Boolean(options.key2B))fail('incomplete composite key');
 if(!Number.isSafeInteger(x.options.tolerance)||x.options.tolerance<0||x.options.tolerance>MAX_TOLERANCE)fail('tolerance');
 options.tolerance=x.options.tolerance;
 for(const n of ['ignoreCase','smart','finance']){if(typeof x[n==='ignoreCase'?'options':n]=== 'undefined')fail(n);const v=n==='ignoreCase'?x.options.ignoreCase:x[n];if(typeof v!=='boolean')fail(n);if(n==='ignoreCase')options.ignoreCase=v}
 if(x.smart&&options.key2A)fail('Smart Match does not support composite keys');
 return{format:FORMAT,version:VERSION,name:x.name.trim(),options,smart:x.smart,finance:x.finance};
}
function encode(x){const s=JSON.stringify(validate({...x,format:FORMAT,version:VERSION}));if(new TextEncoder().encode(s).length>MAX_BYTES)fail('file exceeds 128 KiB');return s}
function decode(s){if(typeof s!=='string'||s.length>MAX_BYTES||new TextEncoder().encode(s).length>MAX_BYTES)fail('file exceeds 128 KiB');let x;try{x=JSON.parse(s)}catch{fail('malformed JSON')}return validate(x)}
function missingColumns(profile,headersA,headersB){const p=validate(profile);if(!Array.isArray(headersA)||!Array.isArray(headersB))fail('two datasets required');const missing=[];for(const [i,l] of ['A','B'].entries()){const headers=i?headersB:headersA;for(const k of ['key','key2','amount']){const column=p.options[k+l];if(column&&!headers.includes(column))missing.push({side:l,column})}}return missing}
return{FORMAT,VERSION,MAX_BYTES,validate,encode,decode,missingColumns};
});
