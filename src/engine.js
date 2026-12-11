/* MatchFlow core — dependency-free, deterministic reconciliation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MatchFlow=api;})(globalThis,()=>{
'use strict';
function parseDelimited(text,delimiter){text=text.replace(/^\uFEFF/,'');if(!delimiter){const counts=[',',';','\t'].map(d=>{let n=0,q=false;for(const c of text.trimStart()){if(c==='"')q=!q;else if(!q&&(c==='\n'||c==='\r'))break;else if(!q&&c===d)n++;}return[d,n]});delimiter=counts.sort((a,b)=>b[1]-a[1])[0][0];}const rows=[],positions=[];let row=[],cell='',quoted=false,closed=false,line=1,start=1;const push=()=>{row.push(cell);cell='';closed=false};const end=()=>{push();if(row.some(v=>v!=='')){rows.push(row);positions.push(start)}row=[]};for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else{cell+=c;if(c==='\n'||c==='\r'&&text[i+1]!=='\n')line++}continue}if(c===delimiter){push();continue}if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;end();line++;start=line;continue}if(closed)throw Error('Unexpected character after closing quote');if(c==='"'){if(cell!=='')throw Error('Unexpected quote');quoted=true}else cell+=c}if(quoted)throw Error('Unclosed quoted field');if(cell!==''||row.length||closed)end();return table(rows,positions)}
function table(rows,positions){if(!rows.length)throw Error('Empty file');if(positions&&positions.length!==rows.length)throw Error('Invalid source row positions');const headers=rows[0].map(v=>String(v).trim());if(headers.some(v=>!v)||new Set(headers).size!==headers.length)throw Error('Column names must be nonempty and unique');const data=[],rowNumbers=[];for(let i=1;i<rows.length;i++){const r=rows[i];if(!r.some(v=>String(v)!==''))continue;if(r.length>headers.length)throw Error('A row has more cells than the header');data.push(headers.map((_,j)=>String(r[j]??'')));rowNumbers.push(positions?.[i]??i+1)}return{headers,rows:data,rowNumbers};}
function cents(raw,format='dot'){let s=String(raw??'').trim().replace(/^[\u00a0\s]+|[\u00a0\s]+$/g,'');if(!s)return null;let neg=false;if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1).trim()}if(s.startsWith('-')){if(neg)return null;neg=true;s=s.slice(1)}else if(s.startsWith('+'))s=s.slice(1);s=s.replace(/^(?:USD|ARS|EUR|BRL|GBP|\$|€|£)\s*/i,'').trim();const d=format==='comma'?',':'.',g=d==='.'?',':'.';const esc=x=>x==='.'?'\\.':x;const pattern=new RegExp('^(?:\\d+|\\d{1,3}(?:'+esc(g)+'\\d{3})+)(?:'+esc(d)+'\\d{1,2})?$');if(!pattern.test(s))return null;const [whole,frac='']=s.split(d);const v=BigInt(whole.split(g).join(''))*100n+BigInt(frac.padEnd(2,'0'));if(v>BigInt(Math.floor(Number.MAX_SAFE_INTEGER/2)))return null;return Number(neg?-v:v)}
function reconcile(a,b,o){const {keyA,keyB,key2A='',key2B='',amountA,amountB,formatA='dot',formatB='dot',tolerance=0,ignoreCase=false}=o;if(!Number.isSafeInteger(tolerance)||tolerance<0)throw Error('Invalid tolerance');const composite=Boolean(key2A);if(composite!==Boolean(key2B))throw Error('Select a second key column in both files or neither');const map=(t,k,k2,v,f)=>{const ki=t.headers.indexOf(k),ki2=composite?t.headers.indexOf(k2):-1,vi=t.headers.indexOf(v);if(ki<0||vi<0||ki===vi||(composite&&(ki2<0||ki2===ki||ki2===vi||ki===vi)))throw Error('Select distinct valid key and amount columns');const groups=new Map(),invalid=[];t.rows.forEach((r,i)=>{const parts=(composite?[r[ki],r[ki2]]:[r[ki]]).map(v=>{const s=v.trim();return ignoreCase?s.toLowerCase():s});const key=parts.some(p=>!p)?'':composite?JSON.stringify(parts):parts[0];const item={row:t.rowNumbers?.[i]??i+2,key,raw:r[vi],cents:cents(r[vi],f)};if(!key){invalid.push(item);return}if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item)});return{groups,invalid}};const A=map(a,keyA,key2A,amountA,formatA),B=map(b,keyB,key2B,amountB,formatB),out=[];const add=(key,status,aa,bb)=>{const x=aa.length===1?aa[0].cents:null,y=bb.length===1?bb[0].cents:null;out.push({key,status,a:aa,b:bb,delta:x!==null&&y!==null?x-y:null,...(composite?{composite:true}:{})})};for(const key of new Set([...A.groups.keys(),...B.groups.keys()])){const aa=A.groups.get(key)||[],bb=B.groups.get(key)||[];let status;if(aa.length>1||bb.length>1)status='duplicate';else if([...aa,...bb].some(x=>x.cents===null))status='invalid';else if(!aa.length)status='onlyB';else if(!bb.length)status='onlyA';else status=Math.abs(aa[0].cents-bb[0].cents)<=tolerance?'matched':'difference';add(key,status,aa,bb)}for(const x of A.invalid)add('','invalid',[x],[]);for(const x of B.invalid)add('','invalid',[],[x]);return out}
function exportCSV(rows){const safe=x=>{let s=String(x??'');if(/^[\s\u0000-\u001f]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};const amount=x=>x===null?'':formatCents(x);return '\uFEFF'+[['key','status','rows_A','rows_B','amounts_A','amounts_B','difference_A_minus_B'],...rows.map(r=>[r.key,r.status,r.a.map(x=>x.row).join('; '),r.b.map(x=>x.row).join('; '),r.a.map(x=>x.raw).join('; '),r.b.map(x=>x.raw).join('; '),amount(r.delta)])].map(r=>r.map(safe).join(',')).join('\r\n')}

/* Suggestions are separate from the accounting report; never promote a candidate to matched. */
function normalizedKey(s){return s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[\s\p{P}]/gu,'')}
function oneEdit(a,b){if(a===b||Math.abs(a.length-b.length)>1)return false;if(a.length>b.length)[a,b]=[b,a];let i=0,j=0,edits=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++edits>1)return false;if(a.length===b.length)i++;j++}return edits+(b.length-j)===1}
function suggestMatches(rows,{maxComparisons=50000}={}){
 if(!Number.isSafeInteger(maxComparisons)||maxComparisons<1||maxComparisons>50000)throw Error('Invalid comparison limit');
 const valid=(r,status,side)=>!r.composite&&r.status===status&&r[side].length===1&&Number.isSafeInteger(r[side][0].cents)&&r.key.length<=128;
 const left=rows.filter(r=>valid(r,'onlyA','a')).map(r=>({r,n:normalizedKey(r.key)}));
 const right=rows.filter(r=>valid(r,'onlyB','b')).map(r=>({r,n:normalizedKey(r.key)}));
 const groups=new Map();for(const b of right){const c=b.r.b[0].cents;if(!groups.has(c))groups.set(c,[]);groups.get(c).push(b)}
 const countsA=new Map(),countsB=new Map(),candidates=[];let comparisons=0;
 for(const a of left){if(a.n.length<5||a.n.length>128)continue;for(const b of groups.get(a.r.a[0].cents)||[]){
  if(++comparisons>maxComparisons)return{suggestions:[],limited:true,comparisons:comparisons-1};
  if(b.n.length<5||b.n.length>128)continue;
  const reason=a.n===b.n?'normalized_key':oneEdit(a.n,b.n)?'one_edit':null;if(!reason)continue;
  countsA.set(a,(countsA.get(a)||0)+1);countsB.set(b,(countsB.get(b)||0)+1);
  candidates.push({a,b,reason});
 }}
 const suggestions=candidates.filter(c=>countsA.get(c.a)===1&&countsB.get(c.b)===1).map(({a,b,reason})=>({keyA:a.r.key,keyB:b.r.key,rowA:a.r.a[0].row,rowB:b.r.b[0].row,cents:a.r.a[0].cents,reason}));
 return{suggestions,limited:false,comparisons};
}
function reviewSuggestion(item,decision,note='',at=new Date().toISOString()){if(!['pending','accepted','rejected'].includes(decision))throw Error('Invalid review decision');if(typeof note!=='string'||note.length>500)throw Error('Review note exceeds 500 characters');if(typeof at!=='string'||!Number.isFinite(Date.parse(at)))throw Error('Invalid review date');return {...item,decision,note,reviewedAt:at}};
function exportSuggestionsCSV(items){const safe=x=>{let s=String(x??'');if(/^[\s\u0000-\u001f]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};return '\uFEFF'+[['key_A','key_B','row_A','row_B','amount','reason','decision','note','reviewed_at','status'],...items.map(x=>[x.keyA,x.keyB,x.rowA,x.rowB,formatCents(x.cents),x.reason,x.decision||'pending',x.note||'',x.reviewedAt||'','suggestion_only'])].map(r=>r.map(safe).join(',')).join('\r\n')}

/* Financial review: same-key groups only, no cross-key allocations or automatic confirmations. */
function formatCents(n){if(!Number.isSafeInteger(n))throw Error('Invalid integer cents');return moneyString(BigInt(n))}
function moneyString(n){const sign=n<0n?'-':'';if(n<0n)n=-n;return sign+(n/100n).toString()+'.'+(n%100n).toString().padStart(2,'0')}
function financialReview(rows){
 const out=[];
 for(const r of rows){
  if(!r.key||!r.a.length||!r.b.length||!['difference','duplicate'].includes(r.status))continue;
  const items=[...r.a,...r.b];if(items.some(x=>!Number.isSafeInteger(x.cents)))continue;
  const total=xs=>xs.reduce((s,x)=>s+BigInt(x.cents),0n);
  const a=total(r.a),b=total(r.b),delta=a-b,negative=items.some(x=>x.cents<0);
  const shape=r.a.length===1&&r.b.length===1?'one_to_one':r.a.length===1?'one_to_many':r.b.length===1?'many_to_one':'many_to_many';
  const status=negative?'signed_adjustment':a<=0n||b<=0n?'zero_total_review':delta===0n?'equal_totals':delta>0n?'possible_partial_payment':'possible_overpayment';
  out.push({key:r.key,shape,status,amountA:moneyString(a),amountB:moneyString(b),difference:moneyString(delta),rowsA:r.a.map(x=>x.row),rowsB:r.b.map(x=>x.row),negative});
 }
 return out;
}
function exportFinancialCSV(items){
 const safe=x=>{let s=String(x??'');if(/^[\s\u0000-\u001f]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 return '\uFEFF'+[['key','group_shape','review_reason','total_A','total_B','A_minus_B','rows_A','rows_B','status'],...items.map(x=>[x.key,x.shape,x.status,x.amountA,x.amountB,x.difference,x.rowsA.join('; '),x.rowsB.join('; '),'review_only'])].map(r=>r.map(safe).join(',')).join('\r\n');
}
return{parseDelimited,table,cents,formatCents,reconcile,exportCSV,suggestMatches,exportSuggestionsCSV,reviewSuggestion,financialReview,exportFinancialCSV};});
