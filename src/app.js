'use strict';
const $=id=>document.getElementById(id),M=MatchFlow;let tables=[null,null],results=[],suggestions=[],financial=[],runVersion=0,loads=[0,0],books=[null,null],fileNames=['',''],activeWorker=null,smartReport=null,workPhase='',reviewPage=0,exportWorker=null,summaryCache=null,importWorkers=[null,null],sessionLoad=0,profileLoad=0;const statusLabels={matched:'Matched',difference:'Amount difference',onlyA:'Only in A',onlyB:'Only in B',duplicate:'Duplicate key',invalid:'Invalid data'};const esLabels={matched:'Coincide',difference:'Diferencia',onlyA:'Solo en A',onlyB:'Solo en B',duplicate:'Clave duplicada',invalid:'Dato inválido'};const ptLabels={matched:'Coincide',difference:'Diferença de valor',onlyA:'Somente em A',onlyB:'Somente em B',duplicate:'Chave duplicada',invalid:'Dado inválido'};let lang='en';const labels=()=>lang==='pt'?ptLabels:lang==='es'?esLabels:statusLabels;const say=(en,es,pt)=>lang==='pt'?(pt??en):lang==='es'?es:en;const demo=['Invoice,Amount\nINV-001,120.00\nINV-002,75.50\nINV-003,200.00\nINV-004,99.00\nINV-005,15.00\nINV-005,15.00\nINV-007,invalid','Reference,Paid\nINV-001,120.00\nINV-002,70.00\nINV-003,200.00\nINV-006,49.00\nINV-005,15.00'];
function reset(){runVersion++;stopExport();summaryCache=null;if(activeWorker){activeWorker.terminate();activeWorker=null}workPhase='';$('workStatus').hidden=true;$('cancel').hidden=true;results=[];suggestions=[];financial=[];smartReport=null;reviewPage=0;$('financeReport').hidden=true;$('smartReport').hidden=true;$('output').hidden=true;$('download').disabled=true;$('excel').disabled=true;$('saveSession').disabled=true;$('sessionMessage').textContent='';$('message').textContent='';$('exportMessage').textContent='';const both=tables.every(Boolean),k2A=$('key2A').value,k2B=$('key2B').value,composite=Boolean(k2A||k2B);$('smart').disabled=composite;if(composite)$('smart').checked=false;const invalid=Boolean(k2A)!==Boolean(k2B)||['A','B'].some(l=>$('key'+l).value===$('amount'+l).value)||composite&&['A','B'].some(l=>new Set(['key','key2','amount'].map(k=>$(k+l).value)).size!==3);$('run').disabled=!both||invalid;syncVisual();$('saveProfile').disabled=!both||invalid;$('openProfile').disabled=!both;$('profileMessage').textContent='';if(both&&invalid)$('message').textContent=say('Choose distinct key, second key and amount columns in both files, or remove both second keys.','Elegí columnas distintas de clave, segunda clave e importe en ambos archivos, o quitá ambas segundas claves.',"Escolha colunas distintas para chave, segunda chave e valor em ambos os arquivos, ou remova as segundas chaves.")}
function clearPreview(letter){$('preview'+letter).hidden=true;$('previewTable'+letter).replaceChildren();$('quality'+letter).textContent=''}
function populate(i,t,name){fileNames[i]=name;tables[i]=t;const letter=i?'B':'A';$('name'+letter).textContent=name+' · '+t.rows.length.toLocaleString()+' rows'+(t.sheet?' · '+t.sheet:'');for(const kind of ['key','amount']){const select=$(kind+letter);select.replaceChildren();for(const h of t.headers){const o=document.createElement('option');o.value=h;o.textContent=h;select.append(o)}select.selectedIndex=kind==='amount'?Math.max(0,t.headers.findIndex(h=>/amount|paid|total|importe|monto|valor|saldo/i.test(h))):Math.max(0,t.headers.findIndex(h=>/id|invoice|reference|factura|referencia/i.test(h)))}const second=$('key2'+letter);second.replaceChildren();const none=document.createElement('option');none.value='';none.textContent=say('None','Ninguna',"Nenhuma");second.append(none);for(const h of t.headers){const o=document.createElement('option');o.value=h;o.textContent=h;second.append(o)}if(t.sheet)$('format'+letter).value='dot';reset();preview(i)}
function preview(i){
 const t=tables[i],l=i?'B':'A';if(!t){clearPreview(l);return}
 const table=$('previewTable'+l),indices=[...new Set([t.headers.indexOf($('key'+l).value),t.headers.indexOf($('key2'+l).value),t.headers.indexOf($('amount'+l).value),...t.headers.map((_,j)=>j)])].filter(j=>j>=0).slice(0,8);
 table.replaceChildren();const head=document.createElement('thead'),tr=document.createElement('tr');
 for(const j of indices){const th=document.createElement('th');th.textContent=t.headers[j];tr.append(th)}head.append(tr);table.append(head);
 const body=document.createElement('tbody');for(const r of t.rows.slice(0,5)){const row=document.createElement('tr');for(const j of indices){const td=document.createElement('td');td.textContent=r[j]??'';row.append(td)}body.append(row)}table.append(body);
 const k=t.headers.indexOf($('key'+l).value),k2=t.headers.indexOf($('key2'+l).value),v=t.headers.indexOf($('amount'+l).value),fmt=$('format'+l).value;
 let missing=0,invalid=0;for(const r of t.rows){if(!r[k]?.trim()||(k2>=0&&!r[k2]?.trim()))missing++;if(M.cents(r[v],fmt)===null)invalid++}
 $('quality'+l).textContent=say(t.rows.length+' records · '+t.headers.length+' columns · '+missing+' missing keys · '+invalid+' invalid amounts'+(k===v?' · Warning: same key and amount column':''),t.rows.length+' registros · '+t.headers.length+' columnas · '+missing+' claves vacías · '+invalid+' importes inválidos'+(k===v?' · Atención: misma columna de clave e importe':''),t.rows.length+' registros · '+t.headers.length+' colunas · '+missing+' chaves vazias · '+invalid+' valores inválidos'+(k===v?' · Atenção: mesma coluna de chave e valor':''));
 $('preview'+l).hidden=false;
}
function hideBook(i){const l=i?'B':'A';books[i]=null;$('sheetWrap'+l).hidden=true;$('sheet'+l).replaceChildren()}
async function chooseSheet(i,index){
 const book=books[i],l=i?'B':'A';if(!book)return;const ver=++loads[i];tables[i]=null;clearPreview(l);$('name'+l).textContent=fileNames[i];reset();
 try{const t=await book.readSheet(index);if(ver===loads[i])populate(i,t,fileNames[i])}catch(e){if(ver===loads[i])$('message').textContent=e.message}
}
function stopImport(i){const l=i?'B':'A';if(importWorkers[i]){importWorkers[i].terminate();importWorkers[i]=null}$('importStatus'+l).hidden=true;$('cancelImport'+l).hidden=true}
function renderImportStatus(i){const l=i?'B':'A';if(!importWorkers[i])return;$('importStatus'+l).textContent=say('Reading delimited file locally…','Leyendo archivo de texto localmente…','Lendo arquivo de texto localmente…')}
async function startDelimitedImport(i,file,ver){
 const l=i?'B':'A',url=URL.createObjectURL(new Blob([MATCHFLOW_WORKER_SOURCE],{type:'text/javascript'}));let worker;
 try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
 importWorkers[i]=worker;$('importStatus'+l).hidden=false;$('cancelImport'+l).hidden=false;renderImportStatus(i);
 const fail=message=>{if(ver!==loads[i]||worker!==importWorkers[i])return;stopImport(i);$('message').textContent=message};
 worker.onerror=()=>fail(say('File import failed. Try a smaller file.','Falló la importación. Probá un archivo más pequeño.','Falha na importação. Tente um arquivo menor.'));
 worker.onmessageerror=()=>fail(say('Could not read imported data.','No se pudieron leer los datos importados.','Não foi possível ler os dados importados.'));
 worker.onmessage=({data})=>{if(ver!==loads[i]||worker!==importWorkers[i])return;if(data.phase==='error'){fail(data.message);return}if(data.phase==='imported'){stopImport(i);populate(i,data.table,file.name)}};
 try{const buffer=await file.arrayBuffer();if(ver!==loads[i]||worker!==importWorkers[i])return;worker.postMessage({action:'importDelimited',buffer},[buffer])}catch(e){fail(e.message)}
}
function cancelImport(i){const l=i?'B':'A';if(!importWorkers[i])return;loads[i]++;stopImport(i);tables[i]=null;fileNames[i]='';$('file'+l).value='';$('name'+l).textContent='CSV · TSV · XLSX';clearPreview(l);reset();$('message').textContent=say('Import cancelled. Select a file to continue.','Importación cancelada. Elegí un archivo para continuar.','Importação cancelada. Escolha um arquivo para continuar.')}
async function load(i,file){
 if(!file)return;stopImport(i);const ver=++loads[i],l=i?'B':'A';tables[i]=null;hideBook(i);clearPreview(l);fileNames[i]=file.name;$('name'+l).textContent=file.name;reset();
 try{
  if(file.size>20*1024*1024)throw Error('Maximum file size: 20 MB');
  if(/\.xlsx$/i.test(file.name)){
   const book=await openXlsx(await file.arrayBuffer());if(ver!==loads[i])return;books[i]=book;
   for(const [j,name] of book.sheetNames.entries()){const o=document.createElement('option');o.value=String(j);o.textContent=name;$('sheet'+l).append(o)}
   $('sheetWrap'+l).hidden=false;await chooseSheet(i,0);
  }else if(/\.(csv|tsv|txt)$/i.test(file.name)){await startDelimitedImport(i,file,ver)}
  else throw Error('Use CSV, TSV or XLSX');
 }catch(e){if(ver===loads[i])$('message').textContent=e.message}
}
for(const [i,l] of ['A','B'].entries()){$('cancelImport'+l).onclick=()=>cancelImport(i);$('file'+l).addEventListener('change',e=>load(i,e.target.files[0]));const drop=$('drop'+l);drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('drag')});drop.addEventListener('dragleave',()=>drop.classList.remove('drag'));drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('drag');load(i,e.dataTransfer.files[0])});$('sheet'+l).addEventListener('change',()=>chooseSheet(i,Number($('sheet'+l).value)));for(const id of ['key','key2','amount','format'])$(id+l).addEventListener('change',()=>{reset();preview(i)})}
$('demo').onclick=()=>{loads=loads.map(x=>x+1);$('fileA').value=$('fileB').value='';for(let i=0;i<2;i++){stopImport(i);hideBook(i);populate(i,M.parseDelimited(demo[i]),i?'payments.csv':'invoices.csv')}$('formatA').value=$('formatB').value='dot';preview(0);preview(1);$('tolerance').value='0.00';$('ignoreCase').checked=false;$('smart').checked=false;$('finance').checked=false;run()};
function renderWorkStatus(){syncVisual();const phrases={starting:say('Preparing local processing…','Preparando procesamiento local…',"Preparando processamento local…"),exact:say('Comparing records…','Comparando registros…',"Comparando registros…"),review:say('Preparing review reports…','Preparando informes de revisión…',"Preparando relatórios de revisão…")};$('workStatus').textContent=phrases[workPhase]||''}
function run(restoredReviews=null){
 reset();if($('run').disabled)return;
 try{
  const tolerance=M.cents($('tolerance').value,'dot');if(tolerance===null||tolerance<0)throw Error('Tolerance must be a nonnegative amount, e.g. 0.01');
  if(typeof Worker!=='function')throw Error(say('Web Workers are unavailable. Use a modern browser.','Web Workers no disponibles. Usá un navegador moderno.',"Web Workers indisponíveis. Use um navegador moderno."));
  const options={keyA:$('keyA').value,keyB:$('keyB').value,key2A:$('key2A').value,key2B:$('key2B').value,amountA:$('amountA').value,amountB:$('amountB').value,formatA:$('formatA').value,formatB:$('formatB').value,tolerance,ignoreCase:$('ignoreCase').checked};
  const url=URL.createObjectURL(new Blob([MATCHFLOW_WORKER_SOURCE],{type:'text/javascript'}));
  let worker;try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  activeWorker=worker;const version=runVersion;workPhase='starting';$('run').disabled=true;$('cancel').hidden=false;$('workStatus').hidden=false;renderWorkStatus();
  const fail=message=>{if(version!==runVersion||worker!==activeWorker)return;reset();$('message').textContent=message};
  worker.onerror=()=>fail(say('Local processing failed. Try smaller files or another modern browser.','Falló el procesamiento local. Probá archivos más pequeños u otro navegador moderno.',"Falha no processamento local. Tente arquivos menores ou outro navegador moderno."));
  worker.onmessageerror=()=>fail(say('Could not read the local result.','No se pudo leer el resultado local.',"Não foi possível ler o resultado local."));
  worker.onmessage=({data})=>{
   if(version!==runVersion||worker!==activeWorker)return;
   if(data.phase==='error'){fail(data.message);return}
   if(data.phase!=='done'){workPhase=data.phase;renderWorkStatus();return}
   worker.terminate();activeWorker=null;workPhase='';$('workStatus').hidden=true;$('cancel').hidden=true;$('run').disabled=false;
   results=data.results;smartReport=data.smartReport;financial=data.financial;if(restoredReviews!==null){const restored=MatchFlowSession.restoreReviews(smartReport?.suggestions||[],restoredReviews);if(smartReport)smartReport.suggestions=restored.suggestions;$('sessionMessage').textContent=say('Session recalculated. '+restored.applied+' decisions restored; '+restored.unapplied+' could not be reapplied.','Sesión recalculada. '+restored.applied+' decisiones recuperadas; '+restored.unapplied+' no se pudieron recuperar.','Sessão recalculada. '+restored.applied+' decisões recuperadas; '+restored.unapplied+' não puderam ser recuperadas.')} $('output').hidden=false;$('download').disabled=false;$('excel').disabled=false;$('saveSession').disabled=false;$('filter').value=document.body.dataset.mode==='easy'?'review':'all';$('search').value='';render();renderSmart();renderFinance();if(document.body.dataset.mode==='easy')$('output').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  worker.postMessage({tables,options,smart:$('smart').checked,finance:$('finance').checked});
 }catch(e){reset();$('message').textContent=e.message}
}
$('cancel').onclick=()=>{reset();$('message').textContent=say('Processing cancelled. No partial results retained.','Procesamiento cancelado. No se conservaron resultados parciales.',"Processamento cancelado. Nenhum resultado parcial foi mantido.")};
$('run').onclick=()=>run();for(const id of ['tolerance','ignoreCase','smart','finance'])$(id).addEventListener('change',reset);$('filter').onchange=render;$('search').oninput=render;
function render(){const lab=labels(),summary=summaryCache??(summaryCache=MatchFlowReport.summarize(results)),counts=summary.counts;renderSummary(summary);renderVisual(summary);$('metrics').replaceChildren();for(const [k,v] of Object.entries(counts)){const div=document.createElement('div');div.className='metric '+k;const strong=document.createElement('strong');strong.textContent=v.toLocaleString();const span=document.createElement('span');span.textContent=lab[k];div.append(strong,span);$('metrics').append(div)}const current=$('filter').value,query=$('search').value.toLowerCase(),filtered=results.filter(r=>(current==='all'||current==='review'&&r.status!=='matched'||r.status===current)&&r.key.toLowerCase().includes(query));$('rows').replaceChildren();for(const r of filtered.slice(0,300)){const tr=document.createElement('tr');const format=a=>a.map(x=>x.raw||'—').join(' · ')||'—';for(const [i,s] of [r.key||'—',lab[r.status],format(r.a),format(r.b),r.delta===null?'—':M.formatCents(r.delta),[r.a.map(x=>x.row).join(', '),r.b.map(x=>x.row).join(', ')].join(' / ')].entries()){const td=document.createElement('td');td.textContent=s;if(i===1)td.className=r.status;tr.append(td)}$('rows').append(tr)}$('shown').textContent=say(`Showing ${Math.min(300,filtered.length)} of ${filtered.length} results. Export includes all ${results.length}.`,`Mostrando ${Math.min(300,filtered.length)} de ${filtered.length} resultados. La exportación incluye los ${results.length}.`,`Exibindo ${Math.min(300,filtered.length)} de ${filtered.length} resultados. A exportação inclui todos os ${results.length}.`)}
function renderSummary(s){const panel=$('totals');panel.replaceChildren();for(const [name,value] of [[say('Valid total A','Total válido A',"Total válido A"),s.totalA],[say('Valid total B','Total válido B',"Total válido B"),s.totalB],[say('A minus B','A menos B',"A menos B"),s.difference],[say('Invalid amounts A / B','Importes inválidos A / B',"Valores inválidos A / B"),s.invalidA+' / '+s.invalidB]]){const div=document.createElement('div');div.className='metric';const strong=document.createElement('strong');strong.textContent=value;const label=document.createElement('span');label.textContent=name;div.append(strong,label);panel.append(div)}const bars=$('statusBars');bars.replaceChildren();for(const [k,v] of Object.entries(s.counts)){const row=document.createElement('div');row.className='bar-row';const label=document.createElement('span');label.textContent=labels()[k];const track=document.createElement('div');track.className='bar-track';const fill=document.createElement('div');fill.className='bar-fill '+k;fill.style.width=(s.groups?v/s.groups*100:0)+'%';track.append(fill);const n=document.createElement('span');n.textContent=String(v);row.append(label,track,n);bars.append(row)}}
function exportButtons(busy){const ready=!$('output').hidden;$('excel').disabled=busy||!ready;$('saveSession').disabled=busy||!ready;$('download').disabled=busy||!ready;$('smartDownload').disabled=busy||!ready||!suggestions.length;$('financeDownload').disabled=busy||!ready||!financial.length;$('cancelExport').hidden=!busy;$('exportStatus').hidden=!busy;if(busy)$('exportStatus').textContent=say('Preparing local download…','Preparando descarga local…','Preparando download local…')}
function stopExport(){if(exportWorker){exportWorker.terminate();exportWorker=null}exportButtons(false)}
function startExport(kind){
 if(exportWorker||$('output').hidden)return;
 try{
  const meta={sourceA:$('nameA').textContent,sourceB:$('nameB').textContent,smartState:$('smart').checked?(smartReport?.limited?'comparison limit reached':'enabled'):'disabled',financeState:$('finance').checked?'enabled':'disabled',keyA:$('keyA').value,keyB:$('keyB').value,key2A:$('key2A').value,key2B:$('key2B').value,amountA:$('amountA').value,amountB:$('amountB').value,formatA:$('formatA').value,formatB:$('formatB').value,tolerance:$('tolerance').value,ignoreCase:String($('ignoreCase').checked)};
  const url=URL.createObjectURL(new Blob([MATCHFLOW_WORKER_SOURCE],{type:'text/javascript'}));let worker;try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  exportWorker=worker;const version=runVersion;exportButtons(true);$('exportMessage').textContent='';
  const fail=message=>{if(exportWorker!==worker||version!==runVersion)return;stopExport();$('exportMessage').textContent=message};
  worker.onerror=()=>fail(say('Export failed. Try smaller files.','Falló la exportación. Probá archivos más pequeños.','Falha na exportação. Tente arquivos menores.'));
  worker.onmessageerror=()=>fail(say('Could not read exported data.','No se pudieron leer los datos exportados.','Não foi possível ler os dados exportados.'));
  worker.onmessage=({data})=>{
   if(exportWorker!==worker||version!==runVersion)return;
   if(data.phase==='error'){fail(data.message);return}if(data.phase!=='exported')return;
   stopExport();
   const names={xlsx:'matchflow-report.xlsx',results:'matchflow-results.csv',smart:'matchflow-suggestions.csv',financial:'matchflow-financial-review.csv',session:'matchflow-session.json'};
   try{const blob=new Blob([data.bytes],{type:kind==='xlsx'?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':kind==='session'?'application/json':'text/csv;charset=utf-8'}),download=URL.createObjectURL(blob),link=document.createElement('a');link.href=download;link.download=names[kind];link.click();setTimeout(()=>URL.revokeObjectURL(download),1000)}catch(e){$('exportMessage').textContent=e.message}
  };
  const session=kind==='session'?{tables,names:fileNames.slice(),options:{keyA:meta.keyA,keyB:meta.keyB,key2A:meta.key2A,key2B:meta.key2B,amountA:meta.amountA,amountB:meta.amountB,formatA:meta.formatA,formatB:meta.formatB,tolerance:M.cents(meta.tolerance,'dot'),ignoreCase:$('ignoreCase').checked},smart:$('smart').checked,finance:$('finance').checked,reviews:suggestions.filter(x=>x.reviewedAt)}:null;
  worker.postMessage({action:'export',kind,session,results:kind==='xlsx'||kind==='results'?results:[],suggestions:kind==='xlsx'||kind==='smart'?suggestions:[],financial:kind==='xlsx'||kind==='financial'?financial:[],meta});
 }catch(e){stopExport();$('exportMessage').textContent=e.message}
}
function currentProfile(){
 const options={};for(const l of ['A','B'])for(const k of ['key','key2','amount','format'])options[k+l]=$(k+l).value;
 options.tolerance=M.cents($('tolerance').value,'dot');options.ignoreCase=$('ignoreCase').checked;
 return{name:$('profileName').value,options,smart:$('smart').checked,finance:$('finance').checked};
}
$('saveProfile').onclick=()=>{
 try{
  if(!tables.every(Boolean))throw Error('Import both datasets first');
  const raw=MatchFlowProfile.encode(currentProfile()),profile=MatchFlowProfile.decode(raw);
  if(MatchFlowProfile.missingColumns(profile,tables[0].headers,tables[1].headers).length)throw Error('Missing mapped columns');
  const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='matchflow-profile.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  $('profileMessage').textContent=say('Profile exported. No source rows or review notes included.','Perfil exportado. No incluye registros ni notas de revisión.','Perfil exportado. Não inclui registros nem notas de revisão.');
 }catch(e){$('profileMessage').textContent=e.message}
};
$('openProfile').onclick=()=>$('profileFile').click();
$('profileFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;const version=++profileLoad,runAtStart=runVersion;
 try{
  if(!tables.every(Boolean))throw Error('Import both datasets first');
  if(file.size>MatchFlowProfile.MAX_BYTES)throw Error('Profile exceeds 128 KiB');
  const p=MatchFlowProfile.decode(await file.text());if(version!==profileLoad||runAtStart!==runVersion)return;
  const missing=MatchFlowProfile.missingColumns(p,tables[0].headers,tables[1].headers);
  if(missing.length){$('profileMessage').textContent=say('Missing columns: ','Faltan columnas: ','Colunas ausentes: ')+missing.map(x=>x.side+' / '+x.column).join('; ');return}
  if((activeWorker||!$('output').hidden)&&!window.confirm(say('Apply this profile and clear current results? Export them first if needed.','¿Aplicar este perfil y limpiar los resultados actuales? Exportalos primero si es necesario.','Aplicar este perfil e limpar os resultados atuais? Exporte-os antes, se necessário.')))return;
  for(const l of ['A','B'])for(const k of ['key','key2','amount','format'])$(k+l).value=p.options[k+l];
  $('profileName').value=p.name;$('tolerance').value=M.formatCents(p.options.tolerance);$('ignoreCase').checked=p.options.ignoreCase;$('smart').checked=p.smart;$('finance').checked=p.finance;
  reset();preview(0);preview(1);
  $('profileMessage').textContent=say('Profile applied. Check the mappings and run reconciliation.','Perfil aplicado. Revisá las columnas y ejecutá la conciliación.','Perfil aplicado. Confira as colunas e execute a conciliação.');
 }catch(error){if(version===profileLoad&&runAtStart===runVersion)$('profileMessage').textContent=String(error.message||error)}
};
$('excel').onclick=()=>startExport('xlsx');
$('saveSession').onclick=()=>startExport('session');
$('openSession').onclick=()=>$('sessionFile').click();
$('sessionFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;const version=++sessionLoad;
 try{
  if(file.size>MatchFlowSession.MAX_BYTES)throw Error('Session file exceeds 64 MiB');
  const state=MatchFlowSession.decode(await file.text());if(version!==sessionLoad)return;
  const tolerance=M.formatCents(state.options.tolerance);if(M.cents(tolerance,'dot')!==state.options.tolerance)throw Error('Session tolerance outside supported range');
  if((tables.some(Boolean)||activeWorker||importWorkers.some(Boolean))&&!window.confirm(say('Replace the current work with this session? Save your current work first if needed.','¿Reemplazar el trabajo actual con esta sesión? Guardá el trabajo actual primero si lo necesitás.','Substituir o trabalho atual por esta sessão? Salve o trabalho atual primeiro se necessário.')))return;
  loads=loads.map(x=>x+1);$('fileA').value=$('fileB').value='';reset();
  for(const [i,l] of ['A','B'].entries()){stopImport(i);hideBook(i);populate(i,state.tables[i],state.names[i]);}
  for(const [i,l] of ['A','B'].entries())for(const k of ['key','key2','amount','format'])$(k+l).value=state.options[k+l];
  $('tolerance').value=tolerance;$('ignoreCase').checked=state.options.ignoreCase;$('smart').checked=state.smart;$('finance').checked=state.finance;
  preview(0);preview(1);run(state.reviews);
 }catch(error){if(version===sessionLoad)$('sessionMessage').textContent=String(error.message||error)}
};
$('cancelExport').onclick=()=>{stopExport();$('exportMessage').textContent=say('Export cancelled. Results retained.','Exportación cancelada. Resultados conservados.','Exportação cancelada. Resultados mantidos.')};
function renderSmart(){
 const enabled=$('smart').checked;$('smartReport').hidden=!enabled;if(!enabled){suggestions=[];return}
 const report=smartReport;if(!report){suggestions=[];return}
 suggestions=report.suggestions;$('smartRows').replaceChildren();$('smartDownload').disabled=Boolean(exportWorker)||!suggestions.length;
 const pageSize=50,pages=Math.max(1,Math.ceil(suggestions.length/pageSize));reviewPage=Math.max(0,Math.min(reviewPage,pages-1));
 const accepted=suggestions.filter(x=>x.decision==='accepted').length,rejected=suggestions.filter(x=>x.decision==='rejected').length,pending=suggestions.length-accepted-rejected;
 $('smartSummary').textContent=report.limited?say('Comparison limit reached. No partial suggestions shown. Split files into smaller batches.','Se alcanzó el límite de comparación. No se muestran sugerencias parciales. Dividí los archivos en lotes más pequeños.',"Limite de comparação atingido. Nenhuma sugestão parcial exibida. Divida os arquivos em lotes menores."):say(accepted+' accepted · '+rejected+' rejected · '+pending+' pending. Exact results are unchanged.',accepted+' aceptadas · '+rejected+' rechazadas · '+pending+' pendientes. La conciliación exacta no cambia.',accepted+' aceitas · '+rejected+' rejeitadas · '+pending+' pendentes. A conciliação exata não muda.');
 $('reviewPage').textContent=say('Page ','Página ',"Página ")+(reviewPage+1)+' / '+pages;
 $('reviewPrev').disabled=reviewPage===0;$('reviewNext').disabled=reviewPage>=pages-1;
 for(const [offset,x] of suggestions.slice(reviewPage*pageSize,(reviewPage+1)*pageSize).entries()){
  const index=reviewPage*pageSize+offset,tr=document.createElement('tr');
  for(const v of [x.keyA,x.keyB,M.formatCents(x.cents),x.rowA+' / '+x.rowB,x.reason==='normalized_key'?say('Formatting / accent difference','Diferencia de formato o acento',"Diferença de formato ou acento"):say('One character difference','Diferencia de un carácter',"Diferença de um caractere")]){const td=document.createElement('td');td.textContent=v;tr.append(td)}
  const decisionCell=document.createElement('td'),select=document.createElement('select');
  select.setAttribute('aria-label',say('Review decision','Decisión de revisión',"Decisão de revisão")+' '+(index+1));
  for(const [value,label] of [['pending',say('Pending','Pendiente',"Pendente")],['accepted',say('Accept suggestion','Aceptar sugerencia',"Aceitar sugestão")],['rejected',say('Reject suggestion','Rechazar sugerencia',"Rejeitar sugestão")]]){const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o)}
  select.value=x.decision||'pending';decisionCell.append(select);tr.append(decisionCell);
  const noteCell=document.createElement('td'),note=document.createElement('input');note.type='text';note.maxLength=500;note.value=x.note||'';note.placeholder=say('Optional note','Nota opcional',"Nota opcional");note.setAttribute('aria-label',say('Review note','Nota de revisión',"Nota de revisão")+' '+(index+1));noteCell.append(note);tr.append(noteCell);
  const update=()=>{suggestions[index]=M.reviewSuggestion(suggestions[index],select.value,note.value);const a=suggestions.filter(z=>z.decision==='accepted').length,b=suggestions.filter(z=>z.decision==='rejected').length;$('smartSummary').textContent=say(a+' accepted · '+b+' rejected · '+(suggestions.length-a-b)+' pending. Exact results are unchanged.',a+' aceptadas · '+b+' rechazadas · '+(suggestions.length-a-b)+' pendientes. La conciliación exacta no cambia.',a+' aceitas · '+b+' rejeitadas · '+(suggestions.length-a-b)+' pendentes. A conciliação exata não muda.')};
  select.onchange=update;note.oninput=update;$('smartRows').append(tr);
 }
}
$('reviewPrev').onclick=()=>{reviewPage--;renderSmart()};
$('reviewNext').onclick=()=>{reviewPage++;renderSmart()};
function renderFinance(){
 const enabled=$('finance').checked;$('financeReport').hidden=!enabled;
 if(!enabled){financial=[];return}
 $('financeRows').replaceChildren();$('financeDownload').disabled=Boolean(exportWorker)||!financial.length;
 const labels={equal_totals:say('Equal totals — review','Totales iguales — revisar',"Totais iguais — revisar"),possible_partial_payment:say('Possible partial payment','Posible pago parcial',"Possível pagamento parcial"),possible_overpayment:say('Possible overpayment','Posible pago excedente',"Possível pagamento excedente"),signed_adjustment:say('Signed adjustment — review','Ajuste con signo — revisar',"Ajuste com sinal — revisar"),zero_total_review:say('Zero total — review','Total cero — revisar',"Total zero — revisar")};
 $('financeSummary').textContent=say(financial.length+' groups to review; showing up to 300. Export includes every group.',financial.length+' grupos para revisar; se muestran hasta 300. La exportación incluye todos.',financial.length+' grupos para revisar; exibindo até 300. A exportação inclui todos.');
 for(const x of financial.slice(0,300)){const tr=document.createElement('tr');for(const v of [x.key,labels[x.status],x.rowsA.length+':'+x.rowsB.length,x.amountA,x.amountB,x.difference,x.rowsA.join(', ')+' / '+x.rowsB.join(', ')]){const td=document.createElement('td');td.textContent=v;tr.append(td)}$('financeRows').append(tr)}
}
$('financeDownload').onclick=()=>startExport('financial');
$('smartDownload').onclick=()=>startExport('smart');
$('download').onclick=()=>startExport('results');
$('language').onchange=()=>{lang=$('language').value;document.documentElement.lang=lang==='pt'?'pt-BR':lang;for(const el of document.querySelectorAll('[data-en][data-es]'))el.textContent=el.dataset[lang]??el.dataset.en;for(const option of $('filter').options)if(!['all','review'].includes(option.value))option.textContent=labels()[option.value];for(const l of ['A','B'])if($('key2'+l).options.length)$('key2'+l).options[0].textContent=say('None','Ninguna',"Nenhuma");preview(0);preview(1);syncVisual();renderImportStatus(0);renderImportStatus(1);if(activeWorker)renderWorkStatus();if(exportWorker)exportButtons(true);if(!$('output').hidden){render();renderSmart();renderFinance()}};

function syncVisual(){
 const count=tables.filter(Boolean).length,done=!$('output').hidden,step=done?3:count===2?2:1;
 $('fileCount').textContent=count+' / 2';
 for(const [i,l] of ['A','B'].entries())$('card'+l).dataset.loaded=String(Boolean(tables[i]));
 for(const link of $('visualSteps').querySelectorAll('a')){const n=Number(link.dataset.step);link.classList.toggle('is-current',n===step);link.classList.toggle('is-done',n<step);if(n===step)link.setAttribute('aria-current','step');else link.removeAttribute('aria-current')}
 $('resultStep').setAttribute('aria-disabled',String(!done));
 $('readyLabel').textContent=activeWorker?say('Processing…','Procesando…','Processando…'):count<2?say('Add both files','Cargá los dos archivos','Adicione os dois arquivos'):$('run').disabled?say('Check columns','Revisá las columnas','Confira as colunas'):say('Files ready','Archivos listos','Arquivos prontos');
 const advanced=$('key2A').value||$('key2B').value||$('ignoreCase').checked||$('smart').checked||$('finance').checked||M.cents($('tolerance').value,'dot')!==0;
 $('easyHint').textContent=advanced?say('Advanced rules are active. Check Professional mode before comparing.','Hay reglas avanzadas activas. Revisá el modo Profesional antes de comparar.','Há regras avançadas ativas. Confira o modo Profissional antes de comparar.'):say('Check the reference, amount and numeric format in each file.','Confirmá la referencia, el importe y el formato numérico de cada archivo.','Confirme a referência, o valor e o formato numérico de cada arquivo.');
}
function renderVisual(s){
 const matched=s.counts.matched,review=s.groups-matched,p=s.groups?matched/s.groups*100:0,percent=s.groups?Math.round(p)+'%':'—';
 $('visualPercent').textContent=percent;$('visualMatched').textContent=matched.toLocaleString();$('visualReview').textContent=review.toLocaleString();
 $('visualGroupCount').textContent=s.groups.toLocaleString()+' '+say('groups','grupos','grupos');
 $('visualRing').style.setProperty('--match-percent',p+'%');$('visualRing').classList.toggle('empty-ring',!s.groups);
 $('visualRing').setAttribute('aria-label',percent+' '+say('matched groups','grupos coincidentes','grupos coincidentes'));
 $('visualExplanation').textContent=say('Percent of reference groups, not money. Duplicates, missing and invalid records need review.','Porcentaje de grupos de referencia, no de dinero. Revisá duplicados, faltantes y datos inválidos.','Percentual de grupos de referência, não de dinheiro. Revise duplicidades, ausências e dados inválidos.');
 $('showReview').setAttribute('aria-pressed',String($('filter').value==='review'));$('showAll').setAttribute('aria-pressed',String($('filter').value==='all'));syncVisual();
}
function setMode(){const pro=$('mode').value==='pro';document.body.dataset.mode=pro?'pro':'easy';for(const l of ['A','B'])$('preview'+l).open=pro;syncVisual();if(!$('output').hidden)render()}
$('mode').onchange=setMode;
$('showReview').onclick=()=>{$('filter').value='review';render()};
$('showAll').onclick=()=>{$('filter').value='all';render()};
$('resultStep').onclick=e=>{if($('output').hidden)e.preventDefault()};
$('language').value=navigator.language?.toLowerCase().startsWith('es')?'es':navigator.language?.toLowerCase().startsWith('pt')?'pt':'en';
$('language').onchange();setMode();
