{
const $=i=>document.getElementById(i),page=document.querySelector('main');

const KEY='investimento-v1',TX='investimento-aforro';
let S={f:null,d:{},pag:'sim',ct:'todas',tab:'afo',v:'1000',q:20,p:{v:'1000',m:'50',j:'3',q:10,i:40,c:1,b:1}};
// Certificados de Aforro, Série F. A taxa de cada mês vem do ficheiro aforro.json; esta é a de reserva.
const AF={taxa:2.5,mes:'2026-12',max:2.5,irs:28};
// Prémio de permanência: [do ano, ao ano, pontos percentuais]
const PREMIO=[[1,1,0],[2,5,.25],[6,9,.5],[10,11,1],[12,13,1.5],[14,15,1.75]];
const load=d=>{if(d&&typeof d==='object')S={...S,...d,p:{...S.p,...d.p}}};
try{load(JSON.parse(localStorage.getItem(KEY)))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({...S,f:null,d:{}}))}catch{}};

const parse=t=>{
  t=t.replace(/[\s']/g,'').replace('−','-');
  if(t.includes(','))t=t.replace(/\./g,'').replace(',','.');
  else if(t.split('.').length>2)t=t.replace(/\./g,'');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t)?+t:NaN};
const nf=o=>new Intl.NumberFormat('pt-PT',{useGrouping:'always',...o});
// Fora de edição, os campos mostram o valor formatado; ao tocar, volta o que foi escrito.
const paint=(id,raw)=>{
  const e=$(id),n=parse(raw);
  if(document.activeElement!==e)e.value=isNaN(n)?raw:nf({minimumFractionDigits:2,maximumFractionDigits:12}).format(n)};
// Formato contabilidade: começa em 0,00 e os algarismos entram pelos cêntimos (1, 2, 5, 0 → 12,50).
const cash=(id,{set,leave,dec=()=>2})=>{
  const e=$(id);let c='',neg=false,d=2;
  const put=()=>{
    e.value=(neg?'-':'')+nf({minimumFractionDigits:d,maximumFractionDigits:d}).format(+c/10**d);
    if(e.selectionStart!==e.value.length)e.setSelectionRange(e.value.length,e.value.length)};
  const add=()=>{
    c=c.replace(/^0+/,'').slice(0,13);
    set((neg&&c?'-':'')+(c?c.padStart(d+1,'0').replace(new RegExp(`(\\d{${d}})$`),',$1'):'0'));
    put();draw()};
  e.onfocus=()=>{d=dec();c='';neg=false;put()};
  e.onblur=leave;
  e.onkeydown=v=>{if(v.key==='Enter')e.blur()};
  e.addEventListener('beforeinput',v=>{
    if(!v.cancelable)return;
    const t=v.inputType,s=v.data??v.dataTransfer?.getData('text/plain')??'';
    if(t.startsWith('delete'))c=e.selectionStart!==e.selectionEnd?'':c.slice(0,-1);
    else if(t==='insertFromPaste'){const n=parse(s);if(!isNaN(n))c=String(Math.round(Math.abs(n)*10**d))}
    else if(t.startsWith('insert')&&t!=='insertLineBreak')c+=s.replace(/\D/g,'');
    else return;
    v.preventDefault();add()});
  e.oninput=()=>{c=e.value.replace(/\D/g,'');add()};
  return()=>{neg=!neg;add()}};
const sup=n=>String(n).replace(/./g,c=>c==='-'?'⁻':'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
const fmt=(n,money)=>{
  if(!isFinite(n))return'—';
  const a=Math.abs(n);
  if(a<1e-11)return money?'0,00':'0';
  if(a>=1e15||a<1e-6){const[m,e]=n.toExponential(4).split('e');return nf({maximumFractionDigits:4}).format(+m)+' × 10'+sup(+e)}
  if(money&&a>=.01)return nf({minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
  return a>=1000?nf({maximumFractionDigits:2}).format(n):nf({maximumSignificantDigits:6}).format(n)};

const show=(eq,res,rate)=>{
  $('eq').textContent=eq;$('res').textContent=res;$('rate').textContent=rate;
  $('res').style.setProperty('--fs',Math.min(14,150/res.length)+'vw');};

// Usa a taxa mais recente já em vigor: a do mês seguinte só conta quando esse mês começa.
// Taxa base da Série F em cada mês (IGCP), para calcular o valor dos certificados já subscritos.
const HX={};
for(let y=2023,m=6;y<2025||m<4;m===12?(y++,m=1):m++)HX[`${y}-${String(m).padStart(2,'0')}`]=2.5;
Object.assign(HX,{'2025-04':2.415,'2025-05':2.216,'2025-06':2.07,'2025-07':2.011,'2025-08':1.987,'2025-09':2.028,'2025-10':2.009,'2025-11':2.044,'2025-12':2.057,'2026-01':2.046,'2026-02':2.031,'2026-03':2.012,'2026-04':2.138,'2026-05':2.195,'2026-06':2.215,'2026-07':2.356,'2026-08':2.474,'2026-09':2.5,'2026-10':2.5,'2026-11':2.5,'2026-12':2.5});
const useAf=d=>{
  for(const[k,v]of Object.entries(d?.taxas||{}))if(/^\d{4}-(0[1-9]|1[0-2])$/.test(k)&&typeof v==='number'&&v>=0&&v<=AF.max)HX[k]=v;
  const n=new Date(),now=`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}`;
  const m=Object.keys(d?.taxas||{}).filter(k=>/^\d{4}-(0[1-9]|1[0-2])$/.test(k)&&k<=now&&typeof d.taxas[k]==='number'&&d.taxas[k]>=0&&d.taxas[k]<=AF.max).sort().pop();
  if(m&&m>=AF.mes){AF.mes=m;AF.taxa=d.taxas[m];return true}};
try{useAf(JSON.parse(localStorage.getItem(TX)))}catch{}
// A taxa é atualizada todos os meses no repositório da app Conversor; o ficheiro local serve de reserva.
const TAXAS=['https://raw.githubusercontent.com/gtsf82-wq/Conversor-/main/aforro.json','aforro.json'];
async function refreshAf(){
  for(const url of TAXAS){
    const ctl=new AbortController(),k=setTimeout(()=>ctl.abort(),8000);
    try{
      const q=await fetch(url,{cache:'no-cache',signal:ctl.signal});
      if(!q.ok)continue;
      const d=await q.json();
      if(useAf(d)){try{localStorage.setItem(TX,JSON.stringify(d))}catch{}draw();break}
    }catch{}finally{clearTimeout(k)}}}
function drawAf(){
  const v=parse(S.v)||0,t=AF.taxa,q=+S.q,e=n=>nf({minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
  paint('afv',S.v);$('aft').textContent=e(t)+' %';$('afq').value=q;
  const bad=v&&v<100?'O mínimo para começar é 100 €.':v>250000?'O máximo na Série F é 250 000 €.':'';
  $('msg').textContent=bad;$('msg').hidden=!bad;
  // Juros trimestrais: retira-se o IRS e o resto junta-se ao capital.
  let total=v,base=0;const extra=PREMIO.map(()=>0);
  for(let i=1;i<=q;i++){
    const ano=Math.ceil(i/4),k=PREMIO.findIndex(x=>ano<=x[1]),jb=total*t/400,jp=total*PREMIO[k][2]/400;
    base+=jb;extra[k]+=jp;total+=(jb+jp)*(1-AF.irs/100)}
  // Parcelas ao cêntimo, para as somas baterem certo.
  const c=n=>Math.round(n*100)/100,bonus=extra.reduce((s,n)=>s+c(n),0),gross=c(base)+bonus;
  const net=c(total-v),ok=v>0,time=$('afq').selectedOptions?.[0]?.textContent||'';
  show(ok?`${e(v)} € em ${time} =`:'Escreve o valor a investir',ok?e(total)+' €':'—',ok?`Juros líquidos: ${e(net)} €`:'');
  [e(gross)+' €',e(gross-net)+' €',e(net)+' €',fmt(((total/v)**(4/q)-1)*100>0?Math.round(((total/v)**(4/q)-1)*1e4)/100:0)+'%',e(base)+' €',e(bonus)+' €'].forEach((s,i)=>$('a'+(i+1)).textContent=ok?s:'—');
  $('apr').innerHTML=PREMIO.map(([de,ate,pp],k)=>{
    const on=q>(de-1)*4;
    return`<p class="${on?'':'off'}"><span>${de===ate?`${de}.º ano`:`${de}.º ao ${ate}.º ano`}<small>${pp?`+${e(pp)}% por ano`:'Sem prémio'}</small></span><b>${ok&&on?e(extra[k])+' €':'—'}</b></p>`}).join('');
  $('afn').textContent=`Taxa de ${new Date(+AF.mes.slice(0,4),+AF.mes.slice(5)-1,1).toLocaleDateString('pt-PT',{month:'long',year:'numeric'})} · Fonte: IGCP`;
  save()}

// Regras do PPR (2026): imposto sobre os ganhos e limite anual da dedução no IRS por idade.
const PPR={lei:8,fora:q=>q<5?21.5:q<8?17.2:8.6,limite:i=>i<35?400:i<=50?350:300,dedu:20,multa:10};
function drawPpr(){
  const p=S.p,c=n=>Math.round((n+Math.sign(n)*1e-9)*100)/100,e=n=>nf({minimumFractionDigits:2,maximumFractionDigits:2}).format(n)+' €';
  const v=parse(p.v)||0,m=parse(p.m)||0,j=parse(p.j)||0,q=+p.q,lei=+p.c,ben=+p.b;
  paint('pv',p.v);paint('pr',p.m);paint('pj',p.j);
  $('pq').value=q;$('pi').value=p.i;$('pc').value=lei;$('pb').value=ben;
  const bad=j>15?'Um rendimento acima de 15% por ano não é realista.':'';
  $('pmsg').textContent=bad;$('pmsg').hidden=!bad;
  // O reforço entra no início de cada mês; o rendimento acumula mês a mês.
  const k=(1+j/100)**(1/12),pago=c(v+m*12*q);let saldo=v;
  for(let i=0;i<q*12;i++)saldo=(saldo+m)*k;
  // Benefício de cada ano; fora da lei devolve-se com mais 10% por cada ano decorrido.
  let b1=0,soma=0,dev=0;
  for(let a=0;a<q&&ben;a++){
    const b=c(Math.min((m*12+(a?0:v))*PPR.dedu/100,PPR.limite(+p.i+a)));
    if(!a)b1=b;
    soma+=b;if(!lei)dev+=b*(1+PPR.multa/100*(q-a))}
  soma=c(soma);dev=c(dev);
  const tx=lei?PPR.lei:PPR.fora(q),juro=c(saldo-pago),imp=c(juro*tx/100),fim=c(pago+juro-imp-dev),ganho=c(fim-pago+soma),ok=pago>0&&!bad;
  const curto=n=>nf({minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2}).format(n)+' €',anos=q===1?'1 ano':q+' anos';
  show(ok?`${[v?curto(v):'',m?curto(m)+'/mês':''].filter(Boolean).join(' + ')} em ${anos} =`:bad?'Revê o rendimento':'Escreve o valor a investir',ok?e(fim):'—',ok?`${ganho<0?'Perda':'Ganho'}${ben?' com o IRS':''}: ${e(Math.abs(ganho))}`:'');
  $('p3l').textContent=`Imposto sobre o ganho (${nf({maximumFractionDigits:1}).format(tx)}%)`;
  $('p4r').hidden=lei||!ben;$('pben').hidden=!ben;
  [pago,juro,imp,dev,fim,b1,soma,ganho].forEach((n,i)=>$('p'+(i+1)).textContent=ok?e(n):'—');
  $('pcn').textContent=!lei?'O imposto é 21,5% antes dos 5 anos, 17,2% dos 5 aos 8 e 8,6% a partir dos 8.'+(ben?' Também devolves o benefício do IRS, com mais 10% por cada ano.':'')
    :q<5?'Antes dos 5 anos, só em casos como desemprego de longa duração, incapacidade permanente, doença grave ou morte.'
    :'Por exemplo: reforma por velhice, a partir dos 60 anos, prestações da casa, desemprego de longa duração ou doença grave.';
  save()}

const NOME={afo:'Aforro',ppr:'PPR'};

// ---------- Carteiras: registos reais ----------
const LOCAL='investimento-carteira';
let R={},estado='espera',falha='',col=null;
const copia=x=>JSON.parse(JSON.stringify(x));
async function abrir(){
  if(!window.claude?.use){
    try{R=JSON.parse(localStorage.getItem(LOCAL))||{}}catch{}
    estado='local';return draw()}
  const t=setTimeout(()=>{if(estado==='espera'){estado='lento';draw()}},10000);
  try{
    const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]),id=await user?.id();
    if(!db||!id)throw 0;
    col='data/users/'+id;
    db.collection(col).onSnapshot(q=>{
      R=Object.fromEntries(q.docs.map(d=>[d.id,d.data()]));
      if(!q.metadata?.fromCache){clearTimeout(t);estado='ok'}
      draw()},()=>{clearTimeout(t);estado='erro';draw()});
  }catch{clearTimeout(t);estado='erro';draw()}}
const pronto=()=>estado==='ok'||estado==='local';
async function gravar(id,doc){
  if(!pronto())return false;
  try{
    if(estado==='local'){
      const n={...R};if(doc)n[id]=copia(doc);else delete n[id];
      localStorage.setItem(LOCAL,JSON.stringify(n));R=n}
    else{
      const x=(await claude.use('db')).doc(col+'/'+id);
      doc?await x.set(copia(doc)):await x.delete();
      if(doc)R={...R,[id]:copia(doc)};else{R={...R};delete R[id]}}
    falha='';draw();return true
  }catch{falha='Não consegui guardar. Verifica a ligação e tenta de novo.';draw();return false}}

const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const eu=n=>nf({minimumFractionDigits:2,maximumFractionDigits:2}).format(n)+' €';
const pc=(n,d=2)=>nf({minimumFractionDigits:d,maximumFractionDigits:d}).format(n)+'%';
const ct=n=>Math.round((n+Math.sign(n)*1e-9)*100)/100;
const soma=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const hoje=()=>iso(new Date());
const dia=t=>t.split('-').reverse().join('/');
const dias=(a,b)=>(Date.parse(b)-Date.parse(a))/864e5;
// Soma meses; se o dia não existir nesse mês, passa para o dia 1 do seguinte (regra dos certificados).
const mais=(t,n)=>{
  const[y,m,d]=t.split('-').map(Number),k=y*12+m-1+n,fim=new Date(Math.floor(k/12),k%12+1,0).getDate();
  return iso(d>fim?new Date(Math.floor(k/12),k%12+1,1):new Date(Math.floor(k/12),k%12,d))};

// ---------- Certificados de Aforro ----------
const SERIE={
  F:{de:'2023-06-05',ate:null,min:10,trim:60,premio:PREMIO,max:250000},
  E:{de:'2017-10-30',ate:'2023-06-02',min:100,trim:40,premio:[[1,1,0],[2,5,.5],[6,10,1]],max:250000}};
const TOTAL=500000,CONTA=100;
const taxaMes=(s,ym)=>{
  const k=HX[ym]!==undefined?ym:Object.keys(HX).filter(x=>x<ym).sort().pop(),f=HX[k];
  return{t:s==='F'?f:f>=2.5?3.5:f+1,est:k!==ym}};
// Valor de uma unidade: juros trimestrais, 28% de IRS, arredondados à 5.ª casa como na tabela oficial.
const unidade=(d,em)=>{
  const s=SERIE[d.s];let u=d.ref?d.ref.u:1,i=1,est=false;
  const taxa=i=>{
    const[y,m]=d.dt.split('-').map(Number),k=y*12+m-1+3*(i-1),b=taxaMes(d.s,`${Math.floor(k/12)}-${String(k%12+1).padStart(2,'0')}`);
    return{t:b.t+s.premio.find(x=>Math.ceil(i/4)<=x[1])[2],est:b.est}};
  const passo=(u,t)=>Math.round(u*(1+t*.72/400)*1e5)/1e5;
  for(;i<=s.trim;i++){
    const f=mais(d.dt,3*i);
    if(f>em)break;
    if(d.ref&&f<=d.ref.dt)continue;
    const x=taxa(i);est=est||x.est;u=passo(u,x.t)}
  if(i>s.trim)return{u,fim:true,est};
  const x=taxa(i);
  return{u,taxa:x.t,est:est||x.est,prox:mais(d.dt,3*i),nu:passo(u,x.t)}};
const cert=(d,em=hoje())=>{
  const q=unidade(d,em),un=d.un-soma(d.res||[],x=>x.un),v=ct(un*q.u);
  const rec=soma(d.res||[],x=>ct(x.un*unidade(d,x.dt).u));
  return{...q,un,v,rec,juros:ct(v+rec-d.un),ganha:q.fim?0:ct(un*q.nu)-v}};
const lista=k=>Object.entries(R).filter(([,d])=>d.k===k).map(([id,d])=>({id,...d}));
const unSerie=(s,fora)=>soma(lista('ca').filter(d=>d.s===s&&d.id!==fora),d=>d.un-soma(d.res||[],x=>x.un));

const abertos=new Set();
const seta='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const linha=(a,b)=>`<p><span>${a}</span><b>${b}</b></p>`;
const item=(id,nome,sub,val,det)=>`<details data-id="${esc(id)}"${abertos.has(id)?' open':''}><summary><span>${nome}<small>${sub}</small></span><b>${val}</b>${seta}</summary><div class="det">${det}</div></details>`;
let aApagar='';
const acts=(id,...g)=>`<div class="acts">${g.flat().map(([a,t])=>`<button type="button" data-a="${a}" data-id="${esc(id)}">${t}</button>`).join('')}<button type="button" data-a="apagar" data-id="${esc(id)}">${aApagar===id?'Confirmar: apagar tudo':'Apagar'}</button></div>`;
const topo=(a,t)=>`${falha?`<p class="aviso" role="alert" style="margin:0 0 14px">${falha}</p>`:''}<button class="bt" type="button" data-a="${a}">${t}</button>`;
const onde=()=>`<p class="note">${estado==='local'?'Registos guardados só neste aparelho e neste navegador.':'Registos guardados em privado na tua conta Claude.'}</p>`;
const espera=e=>{
  if(pronto())return false;
  show('Valor hoje','—','');
  e.innerHTML=`<p class="note" role="status">${estado==='erro'?'Não consegui abrir a tua carteira. Confirma que tens sessão iniciada, fecha a app e volta a abrir.':estado==='lento'?'Está a demorar mais do que o normal. Verifica a ligação à internet.':'A abrir a tua carteira…'}</p>`;
  return true};

// ---------- Gráficos ----------
const sg=n=>(n>=.005?'+':n<=-.005?'−':'')+eu(Math.abs(n));
const sp=n=>(n>=.005?'+':n<=-.005?'−':'')+pc(Math.abs(n));
const cor=n=>n<0?'var(--loss)':'var(--gain)';
const vesp=t=>{const[y,m,d]=t.split('-').map(Number);return iso(new Date(y,m-1,d-1))};
// f(data) devolve {i: investido, v: valor, g: ganho acumulado}; marcos são os dias em que entra ou sai dinheiro.
let GR=null;
const graficos=(id,marcos,f,prop,itens,nota='')=>{
  const h=hoje(),a=[...marcos].sort()[0];GR=null;
  if(!a)return'';
  let o='';
  if(dias(a,h)>=1){
    const meses=Math.ceil(dias(a,h)/30.4),passo=Math.max(1,Math.ceil(meses/48)),D=new Set([a,h]);
    for(let k=passo;mais(a,k)<h;k+=passo)D.add(mais(a,k));
    for(const m of marcos){D.add(m);if(m>a)D.add(vesp(m))}
    const P=[...D].sort().map(t=>({t,...f(t)}));
    // Por mês até 18 meses de registos; depois, por ano.
    const mensal=meses<=18,B=[];let ant=0;
    for(let y=+a.slice(0,4),m=mensal?+a.slice(5,7):12;;){
      let fim=iso(new Date(y,m,0));if(fim>h)fim=h;
      const x=f(fim);B.push({n:mensal?`${String(m).padStart(2,'0')}/${y}`:String(y),c:mensal?String(m):String(y).slice(2),x,d:ct(x.g-ant)});ant=x.g;
      if(fim===h)break;
      if(mensal&&m<12)m++;else{y++;if(mensal)m=1}}
    GR={P,B,mensal};
    o+=`<div class="gr"><h2>Evolução</h2><p class="ler" id="ler1" aria-live="polite"></p><svg class="pl" id="g1" height="190" tabindex="0" role="img" aria-label="Valor e dinheiro investido ao longo do tempo. Usa as setas para ver cada data."></svg><p class="leg"><span><i style="background:var(--gain)"></i>Valor</span><span><i class="l"></i>Investido</span></p></div>`
      +`<div class="gr"><h2>Ganhos e perdas por ${mensal?'mês':'ano'}</h2><p class="ler" id="ler2" aria-live="polite"></p><svg class="pl" id="g2" height="170" tabindex="0" role="img" aria-label="Ganhos e perdas por ${mensal?'mês':'ano'}. Usa as setas para ver cada período."></svg><p class="leg"><span><i style="background:var(--gain)"></i>Ganho</span><span><i style="background:var(--loss)"></i>Perda</span></p></div>`
      +`<details data-id="tab-${id}"${abertos.has('tab-'+id)?' open':''}><summary><span>Ver os valores em tabela</span>${seta}</summary><div class="scroll"><table><thead><tr><th>${mensal?'Mês':'Ano'}</th><th>Investido</th><th>Valor</th><th>Ganho</th></tr></thead><tbody>${B.map(b=>`<tr><th>${b.n}</th><td>${eu(b.x.i)}</td><td>${eu(b.x.v)}</td><td>${sg(b.d)}</td></tr>`).join('')}</tbody></table></div></details>`}
  else o+='<div class="gr"><h2>Evolução</h2><p class="note" style="margin-top:0">Os gráficos de evolução aparecem a partir de amanhã, quando houver mais de um dia para comparar.</p></div>';
  // Proporção: que parte do valor é dinheiro teu e que parte é crescimento (ou que parte se perdeu).
  const{i,v}=prop,g=ct(v-i);
  if(i>0&&v>0){
    const T=Math.max(i,v),A=g<0?v:i,p=Math.abs(g)/T*100;
    o+=`<div class="gr par"><h2>Proporção de crescimento</h2><div class="pbar" aria-hidden="true"><i style="flex:1 1 0;background:var(--mute)"></i>${g?`<i style="width:${p}%;background:${cor(g)}"></i>`:''}</div>`
      +`<p><span><i style="background:var(--mute)"></i>${g<0?'Valor que resta':'Investido'}</span><b>${eu(A)} · ${pc(100-p,1)}</b></p><p><span><i style="background:${cor(g)}"></i>${g<0?'Perda':'Crescimento'}</span><b>${eu(Math.abs(g))} · ${pc(p,1)}</b></p></div>`}
  if(itens.length>1){
    const X=itens.sort((a,b)=>b.p-a.p),hi=Math.max(0,...X.map(x=>x.p)),lo=Math.min(0,...X.map(x=>x.p)),w=hi-lo||1;
    o+=`<div class="gr cres"><h3 style="margin-top:0">Crescimento de cada investimento</h3>${X.map(x=>`<div><p><span>${x.n}</span><b>${sp(x.p)}</b></p><div class="eixo" aria-hidden="true"><i style="left:${(Math.min(0,x.p)-lo)/w*100}%;width:${Math.abs(x.p)/w*100}%;background:${cor(x.p)}"></i></div></div>`).join('')}</div>`}
  return o+(nota?`<p class="note">${nota}</p>`:'')};
const escala=(lo,hi)=>{
  if(hi-lo<1e-9){hi+=1;lo-=lo>0?1:0}
  const q=(hi-lo)/3,m=10**Math.floor(Math.log10(q)),st=[1,2,2.5,5,10].find(x=>x*m>=q)*m,a=Math.floor(lo/st+1e-9)*st,t=[];
  for(let x=a;x<hi+st*.999;x+=st)t.push(x);
  return{lo:a,hi:t[t.length-1],t,f:x=>nf({maximumFractionDigits:st<1?2:st<10?1:0}).format(Math.abs(x)<1e-9?0:x)}};
const desenhar=()=>{
  const s1=$('g1'),s2=$('g2');if(!GR||!s1)return;
  const{P,B}=GR,W=s1.clientWidth;if(!W)return;
  {
    const H=190,vs=P.flatMap(p=>[p.i,p.v]),E=escala(Math.min(...vs),Math.max(...vs)),L=Math.max(...E.t.map(t=>E.f(t).length))*7.6+8,t0=Date.parse(P[0].t),t1=Date.parse(P[P.length-1].t);
    const x=p=>L+(Date.parse(p.t)-t0)/(t1-t0)*(W-L-8),y=v=>H-26-(v-E.lo)/(E.hi-E.lo)*(H-38);
    const cam=k=>P.map((p,i)=>(i?'L':'M')+x(p).toFixed(1)+' '+y(p[k]).toFixed(1)).join('');
    let f='';
    for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],g=a.v-a.i+b.v-b.i;if(Math.abs(g)>.005)f+=`<path d="M${x(a)} ${y(a.i)}L${x(a)} ${y(a.v)}L${x(b)} ${y(b.v)}L${x(b)} ${y(b.i)}Z" fill="${cor(g)}" opacity=".16"/>`}
    s1.setAttribute('viewBox',`0 0 ${W} ${H}`);
    s1.innerHTML=E.t.map(t=>`<line x1="${L}" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="${L-6}" y="${y(t)+4}" text-anchor="end">${E.f(t)}</text>`).join('')+f
      +`<path d="${cam('i')}" fill="none" stroke="var(--mute)" stroke-width="2" stroke-dasharray="5 4"/><path d="${cam('v')}" fill="none" stroke="var(--gain)" stroke-width="2" stroke-linejoin="round"/>`
      +`<text x="${L}" y="${H-4}">${P[0].t.slice(5,7)}/${P[0].t.slice(0,4)}</text><text x="${W}" y="${H-4}" text-anchor="end">Hoje</text><line id="c1" y1="10" y2="${H-26}" stroke="var(--soft)"/><circle id="gp" r="5" fill="var(--gain)" stroke="var(--graf)" stroke-width="2"/>`;
    const ver=k=>{
      const p=P[k],X=x(p),g=ct(p.g);$('c1').setAttribute('x1',X);$('c1').setAttribute('x2',X);$('gp').setAttribute('cx',X);$('gp').setAttribute('cy',y(p.v));
      $('ler1').innerHTML=`<b>${eu(p.v)}</b> · ${g<0?'Perda':'Ganho'}: ${sg(g)}<small>${k===P.length-1?'Hoje':dia(p.t)} · Investido: ${eu(p.i)}</small>`};
    tocar(s1,P.length,px=>P.reduce((m,p,k)=>Math.abs(x(p)-px)<Math.abs(x(P[m])-px)?k:m,0),ver,P.length-1)}
  {
    const H=170,E=escala(Math.min(0,...B.map(b=>b.d)),Math.max(0,...B.map(b=>b.d))),L=Math.max(...E.t.map(t=>E.f(t).length))*7.6+8,w=(W-L)/B.length,bw=Math.min(24,w-2),y=v=>H-26-(v-E.lo)/(E.hi-E.lo)*(H-38);
    const barra=(b,k)=>{
      if(!b.d)return'';
      const X=L+w*k+(w-bw)/2,z=y(0),t=y(b.d),q=Math.min(4,bw/2,Math.abs(t-z)),n=b.d>0?1:-1;
      return`<path data-k="${k}" d="M${X} ${z}V${t+q*n}Q${X} ${t} ${X+q} ${t}H${X+bw-q}Q${X+bw} ${t} ${X+bw} ${t+q*n}V${z}Z" fill="${cor(b.d)}"/>`};
    const cada=Math.ceil(30/w);
    s2.setAttribute('viewBox',`0 0 ${W} ${H}`);
    s2.innerHTML=E.t.map(t=>`<line x1="${L}" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="${Math.abs(t)<1e-9?'var(--mute)':'var(--line)'}"/><text x="${L-6}" y="${y(t)+4}" text-anchor="end">${E.f(t).replace('-','−')}</text>`).join('')
      +B.map(barra).join('')+B.map((b,k)=>(B.length-1-k)%cada?'':`<text x="${L+w*(k+.5)}" y="${H-6}" text-anchor="middle">${GR.mensal||w<40?b.c:b.n}</text>`).join('');
    const ver=k=>{
      s2.querySelectorAll('[data-k]').forEach(e=>e.setAttribute('opacity',+e.dataset.k===k?1:.55));
      const b=B[k],n=b.d;$('ler2').innerHTML=`<b>${sg(n)}</b><small>${b.n}${k===B.length-1?', até hoje':''}</small>`};
    tocar(s2,B.length,px=>Math.max(0,Math.min(B.length-1,Math.floor((px-L)/w))),ver,B.length-1)}};
const tocar=(s,n,de,ver,ini)=>{
  let k=ini;ver(k);
  const ir=e=>{k=de(e.clientX-s.getBoundingClientRect().left);ver(k)};
  s.onpointerdown=s.onpointermove=ir;
  s.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();k=Math.max(0,Math.min(n-1,k+d));ver(k)}}};
addEventListener('resize',()=>desenhar());

// Situação de um certificado numa data passada.
const certEm=(d,t)=>{
  if(t<d.dt)return{i:0,v:0,g:0};
  const u=t=>d.ref&&t<d.ref.dt?1+(d.ref.u-1)*dias(d.dt,t)/Math.max(1,dias(d.dt,d.ref.dt)):unidade(d,t).u;
  const R=(d.res||[]).filter(x=>x.dt<=t),i=d.un-soma(R,x=>x.un),v=ct(i*u(t));
  return{i,v,g:v+soma(R,x=>ct(x.un*u(x.dt)))-d.un}};
// Situação de um PPR numa data: entre dois valores registados, o ganho segue em linha reta.
const pprEm=(d,t)=>{
  const inv=t=>soma(d.ent.filter(x=>x.dt<=t),x=>x.v),a=d.ent.map(x=>x.dt).sort()[0];
  if(t<a)return{i:0,v:0,g:0};
  const Q=[{dt:a,g:0},...(d.hist||[d.val]).filter(x=>x.dt>a||x.dt===a).map(x=>({dt:x.dt,g:x.v-inv(x.dt)})).sort((x,y)=>x.dt<y.dt?-1:1)];
  const k=Q.findLastIndex?Q.findLastIndex(q=>q.dt<=t):Q.map(q=>q.dt<=t).lastIndexOf(true),p=Q[k],n=Q[k+1],i=inv(t);
  const g=n?p.g+(n.g-p.g)*dias(p.dt,t)/dias(p.dt,n.dt):p.g;
  return{i,v:ct(i+g),g:ct(g)}};
const junta=(L,f)=>t=>L.reduce((s,d)=>{const x=f(d,t);return{i:s.i+x.i,v:s.v+x.v,g:s.g+x.g}},{i:0,v:0,g:0});

// Secções da carteira que começam fechadas.
const seccao=(id,t,sub,det)=>`<details class="sec" data-id="sec-${id}"${abertos.has('sec-'+id)?' open':''}><summary><span>${t}${sub?`<small>${sub}</small>`:''}</span>${seta}</summary><div class="dentro">${det}</div></details>`;
const plural=(n,a,b)=>`${n} ${n===1?a:b}`;

// Carteiras do Aforro: grupos de subscrições com nome à escolha. A primeira existe sempre.
const BASE='cart-1',base=()=>({k:'cart',n:'Carteira 1',o:0});
const carteiras=()=>{
  const L=lista('cart');
  if(!L.some(c=>c.id===BASE))L.push({id:BASE,...base()});
  return L.sort((a,b)=>a.o-b.o)};
const daCart=d=>d.c&&R[d.c]?.k==='cart'?d.c:BASE;
const escolhida=()=>{const C=carteiras();return C.length<2?C[0]:C.find(c=>c.id===S.ct)||null};

let ctAberta=false;
function cartAf(){
  const e=$('gafo');if(espera(e))return;
  const C=carteiras(),sel=escolhida(),T=lista('ca').sort((a,b)=>b.dt<a.dt?-1:1).map(d=>({...d,c:cert(d),ct:daCart(d)}));
  const L=sel?T.filter(d=>d.ct===sel.id):T,A=L.filter(d=>d.c.un>0),nome=id=>esc(C.find(c=>c.id===id).n);
  const v=soma(A,d=>d.c.v),j=soma(L,d=>d.c.juros),inv=soma(A,d=>d.c.un),F=unSerie('F'),E=unSerie('E');
  show(sel?sel.n:'Todas as carteiras',eu(v),L.length?`Juros líquidos: ${eu(j)}`:'');
  const op=(id,n,val,on)=>`<button type="button" data-ct="${esc(id)}" aria-current="${on}"><span>${n}</span><small>${eu(val)}</small></button>`;
  const valor=X=>soma(X,d=>d.c.v);
  let h=`<div class="esc"><span class="rot" id="ctl">Carteira</span><button class="campo" id="ctb" type="button" data-campo${sel?` data-lp="${esc(sel.id)}"`:''} aria-expanded="${ctAberta}" aria-controls="cto" aria-labelledby="ctl ctb"><span>${sel?esc(sel.n):'Todas as carteiras'}</span>${seta}</button><div class="ops" id="cto"${ctAberta?'':' hidden'}>${C.length>1?op('todas','Todas as carteiras',valor(T),!sel):''}${C.map(c=>op(c.id,esc(c.n),valor(T.filter(d=>d.ct===c.id)),c.id===sel?.id)).join('')}<button type="button" data-a="nc">+ Nova carteira</button></div></div>`;
  h+=topo('ca','Registar subscrição');
  if(sel&&sel.id!==BASE&&!L.length)h+=`<div class="acts leve"><button type="button" data-a="apagar" data-id="${esc(sel.id)}">${aApagar===sel.id?'Confirmar: apagar':'Apagar carteira'}</button></div>`;
  if(!sel&&T.length)h+=`<div class="fin"><h2>Carteiras</h2>${C.map(c=>{const X=T.filter(d=>d.ct===c.id);return linha(`${esc(c.n)}<small>${plural(X.length,'subscrição','subscrições')}</small>`,eu(soma(X,d=>d.c.v)))}).join('')}</div>`;
  if(!L.length)h+=T.length?'<p class="note">Esta carteira ainda não tem subscrições. Regista uma nova, ou passa para aqui uma que já tenhas com “Mudar de carteira”.</p>':'<p class="note">Regista cada subscrição de Certificados de Aforro com a data e as unidades. A app calcula o valor de hoje com as taxas do IGCP, o prémio de permanência e o IRS.</p>';
  else{
    const vivos=A.filter(d=>!d.c.fim).sort((a,b)=>a.c.prox<b.c.prox?-1:1),p=vivos[0],vv=soma(vivos,d=>d.c.v);
    h+=`<div class="fin"><h2>Resumo</h2>${linha('Investido agora',eu(inv))}${linha('Juros líquidos já ganhos',eu(j))}${vv?linha('Taxa bruta média',pc(soma(vivos,d=>d.c.v*d.c.taxa)/vv)):''}${p?linha(`Próximos juros<small>${dia(p.c.prox)}</small>`,'+'+eu(soma(vivos.filter(d=>d.c.prox===p.c.prox),d=>d.c.ganha))):''}${linha(C.length>1?'Ainda podes subscrever<small>Em todas as carteiras</small>':'Ainda podes subscrever',eu(Math.max(0,Math.min(SERIE.F.max-F,TOTAL-F-E))))}</div>`;
    h+=seccao('an-afo','Análise','Evolução, ganhos e proporção',graficos('afo',L.flatMap(d=>[d.dt,...(d.res||[]).map(x=>x.dt)]),junta(L,certEm),{i:inv,v},sel?A.map(d=>({n:`Série ${d.s} · ${dia(d.dt)}`,p:(d.c.u-1)*100})):C.flatMap(c=>{const X=A.filter(d=>d.ct===c.id),i=soma(X,d=>d.c.un);return i?[{n:esc(c.n),p:(soma(X,d=>d.c.v)/i-1)*100}]:[]}),L.some(d=>d.ref)?'Na Série E, a evolução até ao dia em que a registaste é uma linha aproximada.':''));
    h+=seccao('li-afo','Subscrições',plural(L.length,'registo','registos'),L.map(d=>{
      const c=d.c,s=SERIE[d.s];
      const det=(c.un?[linha('Unidades',nf({}).format(c.un)),linha('Valor por unidade',nf({minimumFractionDigits:5,maximumFractionDigits:5}).format(c.u)+' €')]:[]).concat(
        linha('Juros líquidos já ganhos',eu(c.juros)),
        c.un&&!c.fim?[linha('Taxa bruta atual',pc(c.taxa,3)),linha('Próximos juros líquidos','+'+eu(c.ganha)),linha('Data dos próximos juros',dia(c.prox))]:[],
        linha('Fim do prazo',dia(mais(d.dt,s.trim*3))),
        mais(d.dt,3)>hoje()?linha('Resgate possível desde',dia(mais(d.dt,3))):[]).join('')
        +(d.res?.length?'<h3>Resgates</h3>'+d.res.map((x,i)=>`<p><span>${dia(x.dt)}, ${nf({}).format(x.un)} unidades</span><b>${eu(x.un*unidade(d,x.dt).u)} <button class="x" type="button" data-a="anular" data-i="${i}" data-id="${esc(d.id)}">Anular</button></b></p>`).join(''):'')
        +acts(d.id,[['ed','Editar']],c.un&&mais(d.dt,3)<=hoje()?[['re','Resgatar']]:[],C.length>1?[['mv','Mudar de carteira']]:[]);
      return item(d.id,`Série ${d.s}`,`${sel?'':nome(d.ct)+' · '}${dia(d.dt)} · ${eu(d.un)}${c.un?c.fim?' · Prazo terminado':'':' · Resgatado'}`,c.un?eu(c.v):'—',det)}).join(''));
    if(A.some(d=>d.c.est))h+='<p class="note">Falta a taxa oficial de um ou mais meses. Até ser atualizada, a app usa a última conhecida, por isso o valor é uma estimativa.</p>'}
  e.innerHTML=h+onde();
  desenhar()}

// ---------- PPR ----------
const beneficio=ano=>{
  const n=R.cfg?.nasc,t=soma(lista('ppr'),d=>soma(d.ent.filter(x=>x.ded&&x.dt.slice(0,4)===String(ano)),x=>x.v));
  const lim=n?PPR.limite(ano-n-1):0;
  return{t,lim,b:ct(Math.min(t*PPR.dedu/100,lim))}};
// Rentabilidade anual, tendo em conta a data de cada entrega.
const anual=d=>{
  const a=d.ent.map(x=>x.dt).sort()[0];
  if(dias(a,d.val.dt)<90||!(d.val.v>0))return null;
  const f=i=>soma(d.ent,x=>x.v*(1+i)**(Math.max(0,dias(x.dt,d.val.dt))/365))-d.val.v;
  let lo=-.99,hi=10;if(f(lo)>0||f(hi)<0)return null;
  for(let k=0;k<80;k++){const m=(lo+hi)/2;f(m)>0?hi=m:lo=m}
  return lo*100};
const plano=d=>{
  const h=hoje(),a=d.ent.map(x=>x.dt).sort()[0],inv=soma(d.ent,x=>x.v),g=ct(d.val.v-inv);
  const meio=iso(new Date((Date.parse(a)+Date.parse(h))/2)),r35=soma(d.ent.filter(x=>x.dt<=meio),x=>x.v)>=inv*.35;
  const c5=mais(a,60)<=h,c8=mais(a,96)<=h,tx=c5&&r35?c8?8.6:17.2:21.5,ano=+h.slice(0,4);
  let dev=0;
  for(const y of new Set(d.ent.filter(x=>x.ded).map(x=>+x.dt.slice(0,4))))if(y<ano){
    const b=beneficio(y),meu=soma(d.ent.filter(x=>x.ded&&+x.dt.slice(0,4)===y),x=>x.v);
    if(b.t)dev+=b.b*meu/b.t*(1+PPR.multa/100*(ano-y))}
  dev=ct(dev);
  return{a,inv,g,c5,r35,tx,dev,lei:ct(d.val.v-Math.max(0,g)*PPR.lei/100),fora:ct(d.val.v-Math.max(0,g)*tx/100-dev)}};
function cartPpr(){
  const e=$('gppr');if(espera(e))return;
  const L=lista('ppr').map(d=>({...d,c:plano(d)})).sort((a,b)=>a.c.a<b.c.a?-1:1),v=soma(L,d=>d.val.v),inv=soma(L,d=>d.c.inv),g=ct(v-inv);
  show('Valor hoje',eu(v),L.length?`${g<0?'Perda':'Ganho'}: ${eu(Math.abs(g))}${inv?` (${g>0?'+':''}${pc(g/inv*100)})`:''}`:'');
  let h=topo('pp','Registar PPR');
  if(!L.length)h+='<p class="note">Regista cada PPR com as entregas que fizeste e o valor atual. A app calcula o ganho, a rentabilidade por ano, o benefício no IRS e quanto receberias se levantasses hoje.</p>';
  else{
    const n=R.cfg?.nasc,ano=+hoje().slice(0,4),b=beneficio(ano),falta=Math.max(0,ct(b.lim*100/PPR.dedu-b.t));
    h+=`<div class="fin"><h2>Resumo</h2>${linha('Total entregue',eu(inv))}${linha(g<0?'Perda até hoje':'Ganho até hoje',eu(Math.abs(g)))}${linha('Se levantasses nas condições da lei',eu(soma(L,d=>d.c.lei)))}${linha('Se levantasses fora das condições',n||!L.some(d=>d.ent.some(x=>x.ded))?eu(soma(L,d=>d.c.fora)):'—')}</div>`;
    h+=seccao('an-ppr','Análise','Evolução, ganhos e perdas, proporção',graficos('ppr',L.flatMap(d=>d.ent.map(x=>x.dt)),junta(L,pprEm),{i:inv,v},L.map(d=>({n:esc(d.n),p:d.c.inv?d.c.g/d.c.inv*100:0})),'Os gráficos usam os valores que registas. Entre dois registos, a linha é aproximada: quanto mais vezes atualizares, mais fiéis ficam.'));
    const velhos=L.filter(d=>dias(d.val.dt,hoje())>31).length;
    h+=seccao('li-ppr','Os teus PPR',plural(L.length,'registo','registos')+(velhos?` · ${velhos} por atualizar`:''),L.map(d=>{
      const c=d.c,i=anual(d),velho=dias(d.val.dt,hoje())>31;
      return item(d.id,esc(d.n),`${d.tp==='fundo'?'Fundo':'Seguro'} · Valor de ${dia(d.val.dt)}${velho?' · Atualiza':''}`,eu(d.val.v),
        linha('Total entregue',eu(c.inv))+linha(c.g<0?'Perda':'Ganho',eu(Math.abs(c.g)))+(i===null?'':linha('Rentabilidade por ano',pc(i)))
        +(d.tp==='fundo'&&d.val.up?linha('Unidades',nf({maximumFractionDigits:4}).format(d.val.up))+linha('Cotação',nf({minimumFractionDigits:4,maximumFractionDigits:4}).format(d.val.cot)+' €'):'')
        +linha('Primeira entrega',dia(c.a))+linha('Regra dos 5 anos',c.c5?c.r35?'Cumprida':'Só nas entregas com 5 anos':'Desde '+dia(mais(c.a,60)))
        +linha('Imposto fora das condições',pc(c.tx,1))+(c.dev?linha('Benefício a devolver fora das condições',eu(c.dev)):'')
        +'<h3>Entregas</h3>'+d.ent.map((x,k)=>({x,k})).sort((a,b)=>a.x.dt<b.x.dt?1:-1).map(({x,k})=>`<p><span>${dia(x.dt)}${x.ded?', no IRS':''}</span><b>${eu(x.v)}${d.ent.length>1?` <button class="x" type="button" data-a="tirar" data-i="${k}" data-id="${esc(d.id)}">Apagar</button>`:''}</b></p>`).join('')
        +(d.hist?.length>1?'<h3>Valores registados</h3>'+d.hist.map((x,k)=>({x,k})).reverse().map(({x,k})=>`<p><span>${dia(x.dt)}</span><b>${eu(x.v)} <button class="x" type="button" data-a="tirarv" data-i="${k}" data-id="${esc(d.id)}">Apagar</button></b></p>`).join(''):'')
        +acts(d.id,[['va','Atualizar valor'],['en','Nova entrega']]))}).join(''));
    h+=seccao('irs',`IRS de ${ano}`,n?`Benefício previsto: ${eu(b.b)}`:'Falta escolheres o ano de nascimento',`<div class="fin"><label for="nasc">Ano de nascimento</label><select id="nasc"><option value="">Escolher</option>${Array.from({length:83},(_,i)=>ano-18-i).map(y=>`<option${y===n?' selected':''}>${y}</option>`).join('')}</select>`
      +linha(`Entregue em ${ano} com dedução`,eu(b.t))+(n?linha('Benefício previsto',eu(b.b))+linha('Falta entregar para o máximo',eu(falta)):'<p><span>Escolhe o ano para calcular o benefício e o que terias de devolver.</span></p>')+'</div>');
    h+='<p class="note">Estimativa com as regras fiscais de 2026. O benefício pode ser menor, conforme o teu IRS e o teto das deduções. Pode haver comissões de resgate. Ainda não dá para registar levantamentos parciais.</p>'}
  e.innerHTML=h+onde();desenhar()}

// ---------- Formulários ----------
const SN=[['1','Sim'],['0','Não']];
const VAL=[
  {k:'up',l:'Total de unidades de participação',t:'num',d:4,se:d=>d.tp==='fundo'},
  {k:'cot',l:'Cotação de cada unidade',t:'num',d:4,u:'€',se:d=>d.tp==='fundo'},
  {k:'val',l:'Valor atual do PPR',t:'num',d:2,u:'€',se:d=>d.tp!=='fundo'},
  {k:'vdt',l:'Data deste valor',t:'data'}];
const N=x=>parse(String(x??''))||0;
const lerVal=d=>{
  const v=d.tp==='fundo'?ct(N(d.up)*N(d.cot)):N(d.val);
  if(!(v>0))return[d.tp==='fundo'?'Escreve as unidades e a cotação que vês no extrato.':'Escreve o valor atual do PPR.'];
  if(!d.vdt||d.vdt>hoje())return['A data do valor não pode ser futura.'];
  return['',{v,dt:d.vdt,...(d.tp==='fundo'?{up:N(d.up),cot:N(d.cot)}:{})}]};
// Guarda o histórico de valores; o valor atual é sempre o de data mais recente.
const comVal=(x,v)=>{
  x.hist=[...(x.hist||(x.val?[x.val]:[])).filter(y=>y.dt!==v.dt),v].sort((a,b)=>a.dt<b.dt?-1:1);
  x.val=x.hist[x.hist.length-1];return x};
const lerEnt=d=>!d.dt||d.dt>hoje()||d.dt<'1989-01-01'?['Escolhe uma data de entrega que não seja futura.']:!(N(d.qt)>0)?['Escreve o valor da entrega.']:['',{dt:d.dt,v:N(d.qt),ded:d.ded==='1'}];
const doVal=x=>({tp:x.tp,up:String(x.val.up||0).replace('.',','),cot:String(x.val.cot||0).replace('.',','),val:String(x.val.v).replace('.',','),vdt:hoje()});
const novo=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const INTEIRAS='As unidades são inteiras: as duas casas depois da vírgula têm de ser 00.';
const opcoes=()=>carteiras().map(c=>[c.id,c.n]);
const lerNome=(n,id)=>{
  const t=n.trim().slice(0,30);
  return!t?['Escreve o nome da carteira.']:t.toLowerCase()==='todas'||carteiras().some(c=>c.id!==id&&c.n.toLowerCase()===t.toLowerCase())?['Já existe uma carteira com esse nome.']:['',t]};
const SUB=[{k:'c',l:'Carteira',t:'sel',o:opcoes,se:()=>carteiras().length>1},{k:'s',l:'Série',t:'sel',o:[['F','Série F (desde junho de 2023)'],['E','Série E (2017 a 2023)']]},{k:'dt',l:'Data da subscrição',t:'data'},{k:'un',l:'Unidades (1 unidade = 1 €)',t:'num',d:2},{k:'va',l:'Valor hoje, no AforroNet',t:'num',d:2,u:'€',se:d=>d.s==='E'&&!d.fixo}];
const notaSub=d=>d.fixo?'Esta subscrição já tem resgates. Escreve as unidades que subscreveste no início, sem descontar os resgates.':d.s==='E'?'Na Série E, a app parte do valor que vês hoje no AforroNet e continua o cálculo a partir daí. Se já resgataste uma parte, regista só as unidades que ainda tens.':'Encontras a data e as unidades no AforroNet ou no talão da subscrição.';
// Regras de uma subscrição, nova (sem x) ou editada; na edição, a própria não conta para os limites.
const erroSub=(d,x,id)=>{
  const s=SERIE[d.s],un=N(d.un),va=N(d.va),R1=x?.res||[],fora=soma(R1,r=>r.un),fica=un-fora,tem=unSerie(d.s,id),outra=unSerie(d.s==='F'?'E':'F',id);
  if(!d.dt||d.dt>hoje())return'A data não pode ser futura.';
  if(d.dt<s.de||s.ate&&d.dt>s.ate)return d.s==='F'?'A Série F só existe desde 05/06/2023. Antes disso, escolhe a Série E.':'A Série E só se vendeu de 30/10/2017 a 02/06/2023.';
  if(un%1)return INTEIRAS;
  if(un<s.min)return`O mínimo por subscrição na Série ${d.s} é de ${s.min} unidades.`;
  if(R1.length){
    if(d.s!==x.s)return'Para mudares a série, anula primeiro os resgates desta subscrição.';
    if(fica<0)return`Já resgataste ${nf({}).format(fora)} unidades, por isso não podem ser menos do que essas.`;
    const p=R1.map(r=>r.dt).sort()[0];
    if(mais(d.dt,3)>p)return`Tens um resgate em ${dia(p)}. A subscrição tem de ser pelo menos 3 meses antes.`}
  if(tem+fica>0&&tem+fica<CONTA)return x?'Têm de ficar pelo menos 100 unidades na conta.':'A primeira subscrição tem de ter pelo menos 100 unidades.';
  if(tem+fica>s.max)return`O máximo na Série ${d.s} é de 250 000 unidades. Já tens ${nf({}).format(tem)}${x?' noutras subscrições':''}.`;
  if(tem+outra+fica>TOTAL)return'O máximo das Séries E e F juntas é de 500 000 unidades.';
  if(d.s==='E'&&!d.fixo&&(va<un||va>un*1.6))return'O valor de hoje tem de ser igual ou maior do que as unidades. Confirma no AforroNet.';
  return''};
const FORMS={
  nc:{nome:'Nova carteira',ini:()=>({n:''}),campos:[{k:'n',l:'Nome da carteira',t:'txt'}],nota:()=>'Por exemplo: Reforma, Casa ou o nome de um filho. Para mudares o nome mais tarde, mantém o dedo em cima da carteira.',
    ok(d){const[e,n]=lerNome(d.n);return e||[novo(),{k:'cart',n,o:Date.now()}]}},
  rn:{nome:'Mudar o nome',ini:x=>({n:x.n}),campos:[{k:'n',l:'Nome da carteira',t:'txt'}],nota:()=>'As subscrições desta carteira não mudam.',
    ok(d,x,id){const[e,n]=lerNome(d.n,id);if(e)return e;x.n=n;return[id,x]}},
  mv:{nome:'Mudar de carteira',ini:x=>({c:daCart(x)}),campos:[{k:'c',l:'Carteira',t:'sel',o:opcoes}],nota:(d,x)=>`Série ${x.s} de ${dia(x.dt)}, ${eu(x.un)}.`,
    ok(d,x,id){x.c=d.c;return[id,x]}},
  ca:{nome:'Registar subscrição',ini:()=>({c:escolhida()?.id||BASE,s:'F',dt:hoje(),un:'0',va:'0'}),campos:SUB,nota:notaSub,
    ok:d=>erroSub(d)||[novo(),{k:'ca',c:d.c,s:d.s,dt:d.dt,un:N(d.un),res:[],...(d.s==='E'?{ref:{dt:hoje(),u:N(d.va)/N(d.un)}}:{})}]},
  ed:{nome:'Editar subscrição',ini:x=>{const va=x.s==='E'?String(cert(x).v).replace('.',','):'0';return{c:daCart(x),s:x.s,dt:x.dt,un:String(x.un),va,va0:va,fixo:!!x.res?.length}},campos:SUB,nota:notaSub,
    ok(d,x,id){
      const e=erroSub(d,x,id);if(e)return e;
      const un=N(d.un);
      // Na Série E, só se recomeça do valor de hoje se as unidades ou o valor mudarem; com resgates, mantém-se o ponto de partida.
      if(d.s!=='E')delete x.ref;
      else if(!d.fixo&&(x.s!=='E'||un!==x.un||N(d.va)!==N(d.va0)))x.ref={dt:hoje(),u:N(d.va)/un};
      Object.assign(x,{c:d.c,s:d.s,dt:d.dt,un});return[id,x]}},
  re:{nome:'Registar resgate',ini:()=>({dt:hoje(),un:'0'}),
    campos:[{k:'dt',l:'Data do resgate',t:'data'},{k:'un',l:'Unidades resgatadas',t:'num',d:2}],
    nota:(d,x)=>`Tens ${nf({}).format(cert(x).un)} unidades nesta subscrição. O valor recebido é calculado à data do resgate.`,
    ok(d,x,id){
      const un=N(d.un),tem=cert(x).un,min=x.ref&&x.ref.dt>mais(x.dt,3)?x.ref.dt:mais(x.dt,3),resto=unSerie(x.s)-un;
      if(!d.dt||d.dt>hoje())return'A data não pode ser futura.';
      if(d.dt<min)return`Só podes registar resgates desde ${dia(min)}.`;
      if(un%1)return INTEIRAS;
      if(!(un>0)||un>tem)return`Escreve entre 1 e ${nf({}).format(tem)} unidades.`;
      if(resto>0&&resto<CONTA)return'Têm de ficar pelo menos 100 unidades na conta, ou então resgatas tudo.';
      x.res=[...(x.res||[]),{dt:d.dt,un}].sort((a,b)=>a.dt<b.dt?-1:1);return[id,x]}},
  pp:{nome:'Registar PPR',ini:()=>({n:'',tp:'fundo',dt:hoje(),qt:'0',ded:'1',up:'0',cot:'0',val:'0',vdt:hoje()}),
    campos:[{k:'n',l:'Nome do PPR',t:'txt'},{k:'tp',l:'Tipo',t:'sel',o:[['fundo','Fundo (com unidades e cotação)'],['seguro','Seguro']]},{k:'dt',l:'Data da primeira entrega',t:'data'},{k:'qt',l:'Valor dessa entrega',t:'num',d:2,u:'€'},{k:'ded',l:'Deduzir esta entrega no IRS',t:'sel',o:SN},...VAL],
    nota:()=>'Se já fizeste mais entregas, junta-as depois em “Nova entrega”. O valor atual e a cotação estão no site ou no extrato da entidade.',
    ok(d){
      if(!d.n.trim())return'Escreve o nome do PPR.';
      const[a,x]=lerEnt(d),[b,v]=lerVal(d);
      return a||b||[novo(),comVal({k:'ppr',n:d.n.trim().slice(0,60),tp:d.tp,ent:[x]},v)]}},
  en:{nome:'Nova entrega',ini:x=>({dt:hoje(),qt:'0',ded:'1',...doVal(x)}),
    campos:[{k:'dt',l:'Data da entrega',t:'data'},{k:'qt',l:'Valor da entrega',t:'num',d:2,u:'€'},{k:'ded',l:'Deduzir esta entrega no IRS',t:'sel',o:SN},...VAL],
    nota:()=>'Confirma também o valor atual, já com esta entrega incluída. Sem isso, o ganho fica errado.',
    ok(d,x,id){const[a,n]=lerEnt(d),[b,v]=lerVal(d);if(a||b)return a||b;x.ent=[...x.ent,n];return[id,comVal(x,v)]}},
  va:{nome:'Atualizar valor',ini:doVal,campos:VAL,nota:()=>'Vê o valor no site ou no extrato da entidade. Também podes registar valores de datas antigas, para completar os gráficos.',
    ok(d,x,id){const[b,v]=lerVal(d);if(b)return b;return[id,comVal(x,v)]}}};
const alvo=()=>S.f?.id?R[S.f.id]?copia(R[S.f.id]):S.f.id===BASE?base():null:null;
const visiveis=()=>{
  const f=FORMS[S.f.t];
  for(const c of f.campos)$('l_'+c.k).hidden=!!c.se&&!c.se(S.d);
  $('fnota').textContent=f.nota(S.d,alvo())};
function montar(){
  if(!S.f)return;
  if(!FORMS[S.f.t]||S.f.id&&!alvo()){S.f=null;return draw()}
  const f=FORMS[S.f.t],id=k=>'f_'+k;
  $('form').innerHTML=f.campos.map(c=>`<div id="l_${c.k}"><label for="${id(c.k)}">${c.l}</label>${
    c.t==='sel'?`<select id="${id(c.k)}">${(typeof c.o==='function'?c.o():c.o).map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>`
    :c.t==='num'?`<div class="fld"><input id="${id(c.k)}" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="done">${c.u?`<span>${c.u}</span>`:''}</div>`
    :c.t==='data'?`<div class="fld data"><b id="${id(c.k)}_v" aria-hidden="true"></b><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M8 3v4M16 3v4"/></svg><input id="${id(c.k)}" type="date" max="${hoje()}"></div>`:`<input id="${id(c.k)}" type="text" maxlength="60" autocomplete="off" enterkeyhint="done">`}</div>`).join('')
    +'<p id="ferr" role="alert" hidden></p><button class="bt" id="fok" type="submit">Guardar</button><button class="bt alt" id="fno" type="button" style="margin-top:10px">Cancelar</button><p class="note" id="fnota"></p>';
  for(const c of f.campos){
    const e=$(id(c.k));
    if(c.t==='num'){
      const mostra=()=>{e.value=nf({minimumFractionDigits:c.d,maximumFractionDigits:c.d}).format(N(S.d[c.k]))};
      cash(id(c.k),{set:v=>S.d[c.k]=v,leave:mostra,dec:()=>c.d});mostra()}
    else{
      // A data nativa segue a língua do aparelho; por cima mostra-se sempre dia/mês/ano.
      const ver=()=>{if(c.t==='data')$(id(c.k)+'_v').textContent=e.value?dia(e.value):'dd/mm/aaaa'};
      e.value=S.d[c.k];ver();
      e.oninput=e.onchange=()=>{S.d[c.k]=e.value;ver();visiveis()};
      if(c.t==='data')e.onclick=()=>{if(matchMedia('(pointer:fine)').matches)try{e.showPicker()}catch{}}}}
  $('fno').onclick=()=>{S.f=null;page.scrollTop=0;draw()};
  visiveis()}
const abrirForm=(t,id)=>{ctAberta=false;S.f={t,id};S.d=FORMS[t].ini(alvo());falha='';montar();page.scrollTop=0;draw()};
$('form').onsubmit=async e=>{
  e.preventDefault();
  const f=S.f,erro=t=>{$('ferr').textContent=t;$('ferr').hidden=!t};
  const x=FORMS[f.t].ok(S.d,alvo(),f.id);
  if(typeof x==='string')return erro(x);
  erro('');$('fok').disabled=true;
  const ok=await gravar(...x);
  if(ok){
    if(x[1].k==='cart')S.ct=x[0];
    else{abertos.add('sec-li-'+S.pag);if(f.id)abertos.add(f.id);if(x[1].k==='ca'&&S.ct!=='todas')S.ct=x[1].c||BASE}
    S.f=null;page.scrollTop=0;draw()}
  else if($('fok')){$('fok').disabled=false;erro(falha)}};
// Pressão longa numa carteira (ou botão direito, ou F2) abre a mudança de nome.
{
  let t=0,x=0,y=0;
  const z=$('gafo'),larga=()=>clearTimeout(t),qual=e=>{const q={ct:e.target.closest?.('[data-ct]')?.dataset.ct,lp:e.target.closest?.('[data-lp]')?.dataset.lp},i=q.ct||q.lp;return i&&i!=='todas'?i:''};
  const abre=i=>{larga();navigator.vibrate?.(12);abrirForm('rn',i)};
  z.addEventListener('pointerdown',e=>{larga();const i=qual(e);if(i&&e.isPrimary&&!e.button){x=e.clientX;y=e.clientY;t=setTimeout(()=>abre(i),500)}});
  z.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>10)larga()});
  for(const n of['pointerup','pointercancel','pointerleave'])z.addEventListener(n,larga);
  z.addEventListener('contextmenu',e=>{const i=qual(e);if(i){e.preventDefault();abre(i)}});
  z.addEventListener('keydown',e=>{const i=e.key==='F2'&&qual(e);if(i)abre(i)})}
// A lista de carteiras fecha ao tocar fora dela ou com Escape.
const fechaCt=()=>{ctAberta=false;if($('cto')){$('cto').hidden=true;$('ctb').setAttribute('aria-expanded',false)}};
document.addEventListener('pointerdown',e=>{if(ctAberta&&!e.target.closest('.esc'))fechaCt()});
document.addEventListener('keydown',e=>{if(ctAberta&&e.key==='Escape'){fechaCt();$('ctb')?.focus()}});
const accao=async e=>{
  if(e.target.closest('[data-campo]')){ctAberta=!ctAberta;$('cto').hidden=!ctAberta;$('ctb').setAttribute('aria-expanded',ctAberta);return}
  const ch=e.target.closest('[data-ct]');
  if(ch){S.ct=ch.dataset.ct;aApagar='';ctAberta=false;draw();if(e.detail===0)$('ctb')?.focus();return}
  const b=e.target.closest('[data-a]');if(!b)return;
  const{a,id,i}=b.dataset;
  if(FORMS[a])return abrirForm(a,id);
  if(a==='apagar'){
    if(aApagar!==id){aApagar=id;return draw()}
    aApagar='';b.disabled=true;await gravar(id,null);return}
  const x=copia(R[id]);b.disabled=true;
  if(a==='anular')x.res.splice(+i,1);else if(a==='tirar')x.ent.splice(+i,1);else if(a==='tirarv'){x.hist.splice(+i,1);x.val=x.hist[x.hist.length-1]}
  await gravar(id,x)};
for(const p of['gafo','gppr']){
  $(p).onclick=accao;
  $(p).addEventListener('toggle',e=>{const id=e.target.dataset.id;e.target.open?abertos.add(id):abertos.delete(id);if(e.target.open&&id?.startsWith('sec-an-'))desenhar()},true)}
$('gppr').onchange=e=>{if(e.target.id==='nasc')gravar('cfg',{k:'cfg',nasc:+e.target.value||null})};

const draw=()=>{
  const g=NOME[S.pag]?S.pag:'sim';
  $('sim').hidden=g!=='sim';$('gafo').hidden=g!=='afo';$('gppr').hidden=g!=='ppr';
  for(const p of['afo','ppr'])if(p!==g)$('g'+p).innerHTML='';
  const f=g!=='sim'&&S.f;
  document.body.classList.toggle('frm',!!f);$('form').hidden=!f;
  if(f){$('gafo').hidden=$('gppr').hidden=true;show('',FORMS[S.f.t].nome,'');$('res').style.setProperty('--fs','7.5vw');return}
  for(const b of $('menu').children)b.dataset.g===g?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
  if(g!=='sim'){g==='afo'?cartAf():cartPpr();return save()}
  const p=S.tab==='ppr';
  $('afo').hidden=p;$('ppr').hidden=!p;$('tafo').setAttribute('aria-pressed',!p);$('tppr').setAttribute('aria-pressed',p);
  p?drawPpr():drawAf()};

const start=d=>{load(d);montar();draw();abrir()};
$('afq').innerHTML=[[1,'3 meses'],[2,'6 meses'],...Array.from({length:15},(_,i)=>[(i+1)*4,i?`${i+1} anos`:'1 ano'])].map(o=>`<option value="${o[0]}">${o[1]}</option>`).join('');
const openPr=o=>{$('apr').hidden=!o;$('apb').setAttribute('aria-expanded',o);$('apt').textContent=o?'Fechar':'Ver por ano'};
openPr(false);
$('apb').onclick=()=>openPr($('apr').hidden);
$('afq').onchange=e=>{S.q=+e.target.value;draw()};
$('menu').onclick=e=>{const b=e.target.closest('button'),g=b?.dataset.g;if(g){if(e.detail)b.blur();$('menu').classList.remove('fora');S.pag=g;aApagar='';page.scrollTop=0;draw()}};
// O menu esconde-se ao deslizar para baixo e volta ao deslizar para cima; o efeito elástico do iPhone não conta.
let ultimo=0;
document.addEventListener('scroll',e=>{
  const x=e.target;if(x!==page&&x!==document.body)return;
  const y=Math.max(0,Math.min(x.scrollTop,x.scrollHeight-x.clientHeight));
  if(y>8&&Math.abs(y-ultimo)<8)return;
  $('menu').classList.toggle('fora',y>8&&y>ultimo);ultimo=y},{capture:true,passive:true});
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(t){S.tab=t;page.scrollTop=0;draw()}};
$('pq').innerHTML=Array.from({length:40},(_,i)=>`<option value="${i+1}">${i?i+1+' anos':'1 ano'}</option>`).join('');
$('pi').innerHTML=Array.from({length:63},(_,i)=>`<option value="${i+18}">${i+18} anos</option>`).join('');
for(const[i,k]of[['pq','q'],['pi','i'],['pc','c'],['pb','b']])$(i).onchange=e=>{S.p[k]=+e.target.value;draw()};
for(const[i,k]of[['pv','v'],['pr','m'],['pj','j']])cash(i,{set:v=>S.p[k]=v,leave:()=>paint(i,S.p[k])});
cash('afv',{set:v=>S.v=v,leave:()=>paint('afv',S.v)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){draw();refreshAf()}});
window.addEventListener('online',refreshAf);

// Com o teclado aberto, a app ocupa só a parte visível do ecrã. Nada aqui corre ao escrever, para o ecrã não saltar.
// Se a app instalada continuar mais curta do que o ecrã, mostra as medidas junto à versão para se perceber porquê.
const medidas=()=>{
  const curta=document.documentElement.classList.contains('app')&&innerWidth<innerHeight&&!document.body.classList.contains('kb')&&screen.height-innerHeight>8;
  $('ecra').textContent=curta?` · Ecrã ${innerHeight}/${screen.height}`:''};
setTimeout(medidas,2500);addEventListener('resize',()=>setTimeout(medidas,600));
const vv=window.visualViewport,small=matchMedia('(max-height:480px)');
if(vv){
  const fit=()=>{
    if(vv.scale>1.01)return;
    const st=document.body.style,kb=vv.height<innerHeight-80&&!!document.activeElement?.matches?.('input,select');
    document.body.classList.toggle('kb',kb);
    const hh=kb?`${Math.round(vv.height)}px`:'',tt=kb&&vv.offsetTop>.5?`${Math.round(vv.offsetTop)}px`:'';
    if(st.height!==hh){st.height=hh;st.bottom=kb?'auto':''}
    if(st.top!==tt)st.top=tt};
  const reveal=()=>{
    fit();
    const e=document.activeElement;
    if(small.matches||!e?.matches?.('input[type=text]'))return;
    const b=e.getBoundingClientRect(),m=page.getBoundingClientRect();
    if(b.top<m.top+8||b.bottom>m.bottom-8)page.scrollTop+=b.top-m.top-34};
  vv.addEventListener('resize',reveal);
  vv.addEventListener('scroll',fit);
  document.addEventListener('focusin',()=>setTimeout(reveal,400));
  document.addEventListener('focusout',()=>setTimeout(fit,400));
  document.addEventListener('visibilitychange',()=>setTimeout(fit,100))}

// Puxar para atualizar: uma gota estica a partir do cartão, solta-se e roda enquanto atualiza.
const drop=$('drop'),LIMIT=60,REST=58;
if(drop.querySelector){
  const [gota,roda]=[drop.querySelector('path'),drop.querySelector('circle')],wait=t=>new Promise(k=>setTimeout(k,t));
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  // Presa: a base agarra-se ao cartão e o pescoço afina à medida que se puxa.
  const hang=p=>{
    const r=4+p*.15,y=Math.max(p-r-6,0),b=Math.min(p*.9,38-p*.18);
    const n=Math.max(3,r*(.95-p*.0085)),m=(s,a)=>60+s*a;
    gota.setAttribute('d',`M${m(-1,b)} 0C${m(-1,b*.4)} 0 ${m(-1,n)} ${y*.12} ${m(-1,n)} ${y*.38}C${m(-1,n)} ${y*.62} ${m(-1,r)} ${y-r*.75} ${m(-1,r)} ${y}A${r} ${r} 0 0 0 ${m(1,r)} ${y}C${m(1,r)} ${y-r*.75} ${m(1,n)} ${y*.62} ${m(1,n)} ${y*.38}C${m(1,n)} ${y*.12} ${m(1,b*.4)} 0 ${m(1,b)} 0Z`)};
  // Solta: q=1 tem a ponta comprida, q=0 é um círculo.
  const fall=(y,r,q)=>{
    const top=y-r-q*(y-r),k=.55;
    gota.setAttribute('d',`M60 ${top}C${60-r*k*(1-q)} ${top+(y-top)*.5*q} ${60-r} ${y-r*(k+.25*q)} ${60-r} ${y}A${r} ${r} 0 0 0 ${60+r} ${y}C${60+r} ${y-r*(k+.25*q)} ${60+r*k*(1-q)} ${top+(y-top)*.5*q} 60 ${top}Z`);
    roda.setAttribute('cy',y)};
  const anim=(ms,f)=>new Promise(k=>{
    if(calm.matches){f(1);return k()}
    const t0=performance.now(),s=t=>{const x=Math.min(Math.max((t-t0)/ms,0),1);f(1-(1-x)**3);x<1?requestAnimationFrame(s):k()};
    requestAnimationFrame(s)});
  // Toque tátil: Android vibra; no iPhone só até ao iOS 26.4, porque a Apple bloqueou-o a partir do 26.5.
  const tic=document.createElement('label'),sw=document.createElement('input');
  tic.style.display='none';tic.setAttribute('aria-hidden','true');sw.type='checkbox';sw.setAttribute('switch','');tic.append(sw);document.body.append(tic);
  const buzz=()=>{try{navigator.vibrate?navigator.vibrate(12):tic.click()}catch{}};
  let armed=false;
  const move=p=>{page.style.transform=p?`translateY(${p}px)`:''};
  let x0=0,y0=0,ready=false,on=false,run=false,p=0;
  document.addEventListener('touchstart',e=>{
    ready=!run&&!small.matches&&e.touches.length===1&&page.scrollTop<=0;on=false;armed=false;p=0;
    x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
  document.addEventListener('touchmove',e=>{
    if(small.matches)return;
    const dx=e.touches[0].clientX-x0,dy=e.touches[0].clientY-y0;
    // Durante a atualização, puxar de novo não faz nada: sem isto, o efeito elástico do iPhone arrastava o cabeçalho.
    if(!ready||run){
      if(e.cancelable&&e.touches.length===1&&page.scrollTop<=0&&dy>Math.abs(dx))e.preventDefault();
      return}
    if(!on){
      if(!dx&&!dy)return;
      if(dy<=Math.abs(dx)||e.touches.length>1||!e.cancelable){ready=false;return}
      on=true;page.classList.remove('snap');drop.classList.add('on')}
    if(e.cancelable)e.preventDefault();
    p=100*(1-Math.exp(-Math.max(dy,0)/130));
    if(p>=LIMIT!==armed){armed=!armed;if(armed)buzz()}
    move(p);hang(p)},{passive:false});
  const end=async cancel=>{
    if(!on)return;
    on=ready=false;run=true;
    page.classList.add('snap');
    const from=p,back=async()=>{move(0);await anim(250,x=>hang(from*(1-x)))};
    if(cancel||from<LIMIT)await back();
    else{
      const r=4+from*.15,y=from-r-6;
      move(REST);
      await anim(320,x=>fall(y+(REST/2+4-y)*x,r+(15-r)*x,1-x));
      drop.classList.add('spin');
      await Promise.all([refreshAf(),wait(900)]);
      drop.classList.remove('spin');
      move(0);
      await anim(260,x=>fall((REST/2+4)*(1-x)-15*x,15*(1-x*.6),0))}
    drop.classList.remove('on');page.classList.remove('snap');run=false};
  document.addEventListener('touchend',()=>end(false));
  document.addEventListener('touchcancel',()=>end(true))}

const hot=window.claude?.hot;
hot?.snapshot?.(()=>S);
hot?.ready?hot.ready(start):start(hot?.data);
refreshAf();
}
