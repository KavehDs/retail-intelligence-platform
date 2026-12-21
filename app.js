"use strict";
const $=s=>document.querySelector(s), page=$('#page'), dialog=$('#dialog');
const fmt=(x,n=0)=>x.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n});
const eur=(x,n=2)=>(x<0?'−':'')+'€'+fmt(Math.abs(x),n), pct=(x,n=0)=>fmt(100*x,n)+'%';
const total=(a,f)=>Engine.sum(a.map(f)), uniq=(a,k)=>[...new Set(a.map(r=>r[k]))].sort((a,b)=>a-b);
const teal='#008675', coral='#dc694a', amber='#edae47', blue='#5374cf', slate='#a5b7c9';
const dot=(color,s)=>'<span><i class="dot" style="background:'+color+'"></i>'+s+'</span>';
const names=['Overview','Order queue','Scenario lab','Replay audit'];
const icons=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M3 6h2m4 0h12M3 12h2m4 0h12M3 18h2m4 0h12','M3 7h6m4 0h8M3 17h10m4 0h4M9 4h4v6H9zM13 14h4v6h-4z','M3 12a9 9 0 1 1 3 6M3 5v7h6M12 7v5l4 2'];
let data=demo,c={...Engine.defaults},plan=Engine.plan(data,c),tab=0,idx=0,view=[],custom=false;
const card=(title,val,sub)=>`<div class="box metric"><p>${title}</p><strong>${val}</strong><span>${sub}</span></div>`;
const risk=p=>`<span class="pill ${p>=.5?'high':p>=.2?'mid':''}">${pct(p)}</span>`;
const heading=(t,s,extra='')=>`<div class="heading"><div><h1>${t}</h1><p>${s}</p></div>${extra}</div>`;
const table=(heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.map(a=>'<tr>'+a.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
function chart(hist,f,labels){
 const a=hist.concat(f),w=620,h=212,b=181,top=18,max=Math.max(1,...a),step=Math.ceil(max/4),x=i=>52+i*550/(a.length-1),y=v=>b-v/(4*step)*(b-top);
 const pts=(arr,start)=>arr.map((v,i)=>x(i+start)+','+y(v)).join(' ');
 const j=hist.length-1,ticks=[0,1,2,3,4].map(i=>`<path d="M50 ${y(i*step)}H605" stroke="#e5ebef" stroke-dasharray="4 4"/><text x="42" y="${y(i*step)+4}" text-anchor="end">${fmt(i*step)}</text>`).join('');
 return `<svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="Weekly sales and projected units" font-size="12" fill="#617388"><defs><linearGradient id="wash" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#08a58c" stop-opacity=".25"/><stop offset="1" stop-color="#08a58c" stop-opacity=".01"/></linearGradient></defs>
 <rect x="${x(j)}" y="12" width="${610-x(j)}" height="169" fill="#f2f5ff"/>${ticks}
 <polygon points="52,181 ${pts(hist,0)} ${x(j)},181" fill="url(#wash)"/>
 <polyline points="${pts(hist,0)}" fill="none" stroke="${teal}" stroke-linejoin="round" stroke-width="3"/>
 <polyline points="${pts([hist[j],...f],j)}" fill="none" stroke="${blue}" stroke-width="3" stroke-dasharray="6 4"/>
 ${a.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${i>j?blue:teal}" stroke="white" stroke-width="1.5"><title>${labels[i]} · ${fmt(v,1)} units</title></circle>${i%2===0||i===a.length-1?`<text x="${x(i)}" y="203" text-anchor="middle">${labels[i]}</text>`:''}`).join('')}</svg>`;
}
function trend(rows){
 const h=Array.from({length:12},(_,i)=>total(rows,r=>r.h[40+i]));
 const f=[0,1,2].map(i=>total(rows,r=>r.f[i]*c.shock));
 const labels=Array.from({length:15},(_,i)=>custom?(i<12?'W'+(i-11):'W+'+(i-11)):new Date(Date.UTC(2024,0,22+i*7)).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}));
 return chart(h,f,labels);
}
function lines(rows){
 return table(['Product','Store','On hand','Inbound','Early risk','Risk if skipped','Order','After order',''],rows.map(r=>[
 '<b>SKU '+r.sku+'</b>',r.store,fmt(r.stock),fmt(r.a+r.b),risk(r.early),risk(r.none.risk),'<b>'+fmt(r.q)+'</b>',risk(r.after.risk),`<button class="link" data-item="${plan.indexOf(r)}">Inspect ↗</button>`]));
}
const legend='<div class="legend">'+dot(teal,'Sales history')+dot(blue,'Forecast')+'</div>';
function overview(){
 const high=plan.filter(r=>r.none.risk>=.5).length,low=plan.filter(r=>r.none.risk<.2).length,n=plan.length;
 const urgent=plan.filter(r=>r.early>=.5).length,mid=n-high-low;
 const list=[...plan].sort((a,b)=>b.early-a.early||b.none.miss-a.none.miss).slice(0,6);
 page.innerHTML=heading('Inventory outlook',custom?'Imported snapshot · Weekly review · Delivery in week 3':'15 Apr 2024  /  Weekly review  /  Delivery on 29 Apr', '<button data-tab="2">Adjust assumptions ↗</button>')+
 `<section class="cards">${card('Recommended order',fmt(total(plan,r=>r.q)),plan.filter(r=>r.q>0).length+' order lines · units')}${card('Early alerts',fmt(urgent),'≥ 50% risk before delivery')}${card('Expected cost',eur(total(plan,r=>r.after.cost)),'Holding + shortage · week 3')}${card('Cost reduction',eur(total(plan,r=>r.delta)),'Estimated vs reference · W3')}</section>
 <div class="pair"><section class="box"><div class="between"><h2>Weekly demand</h2><span class="pill">Units</span></div>${legend}${trend(plan)}
 <p class="note">12 observed weeks and 3 projected weeks across ${uniq(plan,'store').length} stores. Hover over points for units.</p></section>
 <section class="box"><h2>Shortage exposure</h2><p>Delivery week if this order is skipped</p>
 <div class="ringwrap"><div class="ring" style="background:conic-gradient(${coral} 0 ${pct(high/n,4)},${amber} 0 ${pct((high+mid)/n,4)},${teal} 0)"><div><strong>${fmt(n)}</strong>Store items</div></div>
 <div class="list">${[[coral,'High',high],[amber,'Watch',mid],[teal,'Low',low]].map(([col,t,v])=>`<div class="between">${dot(col,t)}<b>${v}</b></div>`).join('')}</div></div>
 <p class="note">High ≥ 50% · Watch 20–49% · Low &lt; 20%<br>With the plan, <b>${plan.filter(r=>r.after.risk>=.5).length}</b> items remain high risk.</p></section></div>
 <section class="box"><div class="between"><h2>Early shortage alerts</h2><button class="link" data-tab="1">All ${n} items →</button></div><p>Highest risks before delivery. Check transfers or expedited supply separately.</p>${lines(list)}</section>`;
}
function queue(){
 idx=0;
 const options=k=>uniq(plan,k).map(v=>'<option>'+v+'</option>').join('');
 page.innerHTML=heading('Order queue','Risk means at least one unit of unmet demand. Inbound includes both scheduled deliveries.')+
 `<section class="box"><h2>Review store items</h2><div class="filters"><input aria-label="Product ID" id="search" placeholder="Find SKU number"><select aria-label="Store" id="store"><option value="">All stores</option>${options('store')}</select><select id="dept" aria-label="Department"><option value="">All departments</option>${options('dept')}</select><select aria-label="Show" id="show"><option>All items</option><option>Order needed</option><option>Early alerts</option><option>Capacity cuts</option><option>High residual risk</option></select><select id="sort" aria-label="Sort"><option>Order units</option><option>Early risk</option><option>Cost reduction</option><option>Residual risk</option></select></div><div id="rows"></div></section>`;
 for(const el of document.querySelectorAll('.filters>*')) el.oninput=()=>{idx=0;filter()};
 filter();
}
function filter(){
 const field=k=>$('#'+k),val=k=>field(k).value;
 view=plan.filter(r=>String(r.sku).includes(val('search').trim())&&['store','dept'].every(k=>!val(k)||String(r[k])===val(k))&&[true,r.q>0,r.early>=.5,r.q<r.target,r.after.risk>=.5][field('show').selectedIndex]);
 const score=r=>[r.q,r.early,r.delta,r.after.risk][field('sort').selectedIndex];
 view.sort((a,b)=>score(b)-score(a));
 $('#rows').innerHTML=lines(view.slice(idx,idx+12))+`<div class="between foot"><span>${view.length?idx+1:0}–${Math.min(view.length,idx+12)} of ${view.length} · ${fmt(total(view,r=>r.q))} units</span><button class="link" id="subset" ${view.length?'':'disabled'}>Export filtered CSV</button><div><button id="prev" ${idx?'':'disabled'}>Previous</button> <button id="next" ${idx+12<view.length?'':'disabled'}>Next</button></div></div>`;
 $('#next').onclick=()=>{idx+=12;filter()};$('#prev').onclick=()=>{idx-=12;filter()};$('#subset').onclick=()=>exportPlan(view);
}
function modal(title,html){
 dialog.innerHTML='<div class="between"><h2>'+title+'</h2><button id="close" aria-label="Close">✕</button></div>'+html;
 $('#close').onclick=()=>dialog.close();dialog.showModal();
}
function inspect(r){
 const row=(name,q,x)=>[name,q,pct(x.risk),fmt(x.miss,2),fmt(x.left,2),eur(x.cost)];
 modal('SKU '+r.sku+' · Store '+r.store,`<p>Department ${r.dept} · ${r.stock} on hand · ${r.a} due W1 · ${r.b} due W2</p>
 <div class="cards">${card('Order units',r.q,'Unconstrained target '+r.target)}${card('Early risk',pct(r.early),'Before W3 receipt')}</div>
 ${legend}${trend([r])}
 ${table(['Week 3','Order','Risk','Lost','Left','Cost'],[row('Skip',0,r.none),row('Reference',r.ref,r.base),row('Plan',r.q,r.after)])}
 <p class="note">Expected units and cost across 50 scenarios. The cost ratio targets the ${pct(c.lost/(c.hold+c.lost),1)} quantile of demand after usable inventory. ${r.target>r.q?'Capacity limits this order.':''} ${r.early>=.5?'Check a transfer before week 3.':''} ${r.flags.filter(x=>!x).length} of 52 history weeks flagged for potential stockouts.</p>`);
}
function compare(items){
 const max=Math.max(1,...items.map(x=>x[1]+x[2]));
 return '<div class="legend">'+dot(teal,'Holding')+dot(coral,'Shortage')+'</div><div class="space">'+items.map(([t,h,l])=>`<div class="between"><b>${t}</b><b>${eur(h+l)}</b></div><div class="bar"><i style="width:${pct(h/max,4)};background:${teal}"></i><i style="width:${pct(l/max,4)};background:${coral}"></i></div>`).join('')+'</div>';
}
function lab(){
 const agg=(name,k,fn)=>[name,total(plan,r=>r[k].left)*c.hold,total(plan,r=>r[k].miss)*c.lost,total(plan,fn),total(plan,r=>r[k].miss),total(plan,r=>r[k].left)];
 const rows=[agg('Skip','none',()=>0),agg('Reference','base',r=>r.ref),agg('Plan','after',r=>r.q)];
 const field=(k,label,lo,hi,step)=>`<label>${label}<input required type="number" id="${k}" min="${lo}" max="${hi}" step="${step}" value="${c[k]}"></label>`;
 const stress=[.8,1,1.2].map(m=>{
  const run=Engine.plan(data,{...c,shock:c.shock*m});
  const fixed=total(run,(r,i)=>Engine.evaluate(r.z,plan[i].q,c).cost);
  return [pct(m),eur(total(run,r=>r.base.cost)),eur(fixed),fmt(total(run,r=>r.q)),eur(total(run,r=>r.after.cost))];
 });
 page.innerHTML=heading('Scenario lab','Estimate the cost of one delivery week under different planning assumptions.')+
 `<div class="pair"><section class="box"><h2>Financial exposure · W3</h2>${compare(rows)}
 ${table(['Choice','Units ordered','Holding','Shortage','Lost units','Units left'],rows.map(([t,h,l,q,m,v])=>[t,fmt(q),eur(h),eur(l),fmt(m,1),fmt(v,1)]))}
 <p class="note">Reference quantities stay fixed. Capacity applies only to the plan. A negative reduction means the plan costs more than the reference.</p></section>
 <section class="box"><h2>Policy assumptions</h2><form id="settings"><div class="fields">
 ${field('hold','€ / unit held per week',.01,10000,.01)}${field('lost','€ / lost unit',.01,10000,.01)}
 ${field('shock','Demand multiplier',.1,3,.01)}${field('cap','Unit cap · 0 = unlimited',0,100000000,1)}</div>
 <div class="actions"><button class="primary">Apply & recalculate</button><button type="button" id="reset">Reset</button></div></form>
 <p class="note">Order now for W3. Lost sales do not carry over. The optimizer allocates scarce units to the greatest remaining cost reduction. ${plan.filter(r=>r.target>r.q).length} lines are constrained.</p></section></div>
 <section class="box"><h2>Demand sensitivity</h2><p>Stress the applied demand level. Compare holding the current order fixed with replanning under each scenario.</p>
 ${table(['Demand vs applied','Reference cost','Fixed plan cost','Replanned units','Replanned cost'],stress)}
 <p class="note">Model-based estimates only. Costs exclude procurement, transport, setup fees and expiry. The demand change affects all three weeks. Values are rounded after aggregation.</p></section>`;
 $('#settings').onsubmit=e=>{e.preventDefault();for(const k of Object.keys(c))c[k]=Number($('#'+k).value);refresh()};
 $('#reset').onclick=()=>{c={...Engine.defaults};refresh()};
}
function evidence(){
 const {model:m,base:b}=audit, weeks=m.weeks.slice(2);
 const bin=m.bins.filter(x=>x.n);
 page.innerHTML=heading('Historical replay','VN2 · 29 Apr – 3 Jun 2024 · Six delivery weeks · Fixed competition settings')+
 `<section class="cards">${card('Simulated cost',eur(m.cost,1),'vs '+eur(b.cost,1)+' reference')}${card('Cost reduction',pct(1-m.cost/b.cost,1),eur(b.cost-m.cost,1)+' in six weeks')}${card('Fill rate',pct(m.fill,2),'Reference '+pct(b.fill,2))}${card('Lost sales',fmt(m.lost),'+'+(m.lost-b.lost)+' units vs reference')}</section>
 <div class="pair"><section class="box"><h2>Where cost changed</h2>${compare([['Official benchmark',b.held*.2,b.lost],['Proposed policy',m.held*.2,m.lost]])}
 <p>Holding fell by ${eur((b.held-m.held)*.2)}. Shortage cost rose by ${eur(m.lost-b.lost)}. Decide whether this service trade-off fits your stores.</p></section>
 <section class="box stack"><h2>Risk check · 3,594 decisions</h2><p>Mean predicted shortage risk <b>${pct(Engine.sum(bin.map(v=>v.p))/3594,2)}</b><br>Observed shortage frequency <b>${pct(Engine.sum(bin.map(v=>v.events))/3594,2)}</b><br>Brier score <b>${fmt(m.brier,4)}</b> · lower is better</p><p>All post-order estimates were below 20%. Aggregate agreement cannot establish high-risk calibration.</p></section></div>
 <section class="box"><h2>Weekly cost ledger</h2><p>Holding at €0.20 per unit-week and shortage at €1 per lost unit.</p>${table(['Delivery','Sales demand','Units left','Lost units','Holding','Shortage','Total','Reference'],weeks.map((w,i)=>[['29 Apr','06 May','13 May','20 May','27 May','03 Jun'][i],fmt(w.units),fmt(w.held),w.lost,eur(w.held*.2),eur(w.lost),eur(w.cost),eur(b.weeks[i+2].cost)]))}
 <p class="note">Setup weeks 1–2 cost €913.80 under both policies and are excluded. This retrospective replay uses historical sales as demand. It is independent of the current scenario and any imported file. No realized customer savings are claimed.</p></section>
 <div class="box space"><h2>Source & method</h2><p>Adapted from Nicolas Vandeput, VN2 Inventory Planning Challenge (2025), SupChains. Sponsored by Flieber, Daybreak and SupChains. <a href="https://github.com/SupChains/VN2/tree/v1.0.1" target="_blank" rel="noopener">Source</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Weekly forecasts blend CatBoost and LightGBM with recent sales and seasonal adjustments. The engine replays 50 historical three-week demand paths per item. New orders arrive after two weeks.</p></div>`;
}
const schema=['store','sku','dept','stock','due_w1','due_w2','reference','forecast_w1','forecast_w2','forecast_w3',...Array.from({length:52},(_,i)=>'sales_'+(i+1)),...Array.from({length:52},(_,i)=>'available_'+(i+1))];
function download(name,rows){
 const a=document.createElement('a');a.download=name;
 a.href=URL.createObjectURL(new Blob([rows.map(x=>x.join(',')).join('\r\n')+'\r\n'],{type:'text/csv'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function exportPlan(rows){
 download(custom?'client-plan.csv':'vn2-plan.csv',[['store','sku','dept','stock','due_w1','due_w2','reference','order','unconstrained','early_risk','risk_if_skipped','risk_after','expected_lost','expected_left','holding_eur','shortage_eur','reference_eur','delta_eur','holding_rate','shortage_rate','demand_factor','cap_zero_unlimited'],
 ...rows.map(r=>[r.store,r.sku,r.dept,r.stock,r.a,r.b,r.ref,r.q,r.target,r.early,r.none.risk,r.after.risk,r.after.miss,r.after.left,(r.after.left*c.hold).toFixed(6),(r.after.miss*c.lost).toFixed(6),r.base.cost.toFixed(6),r.delta.toFixed(6),c.hold,c.lost,c.shock,c.cap])]);
}
function parse(text){
 const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
 if(lines.shift()!==schema.join(','))throw Error('Use the exact template header and comma delimiter.');
 if(!lines.length||lines.length>5000)throw Error('Supply 1 to 5,000 store items.');
 const seen=new Set();
 return lines.map((line,i)=>{
  const cells=line.split(',');
  const bad=cells.findIndex((v,j)=>!(j>=7&&j<10?/^(0|[1-9]\d*)(\.\d+)?$/:/^(0|[1-9]\d*)$/).test(v)||Number(v)>(j<3?999999999:j>=62?1:100000));
  if(cells.length!==schema.length||bad!==-1)throw Error('Row '+(i+2)+' has invalid '+(schema[bad]||'column count')+'.');
  const v=cells.map(Number),[store,sku,dept,stock,a,b,ref]=v,key=store+'-'+sku;
  if(seen.has(key))throw Error('Duplicate store and SKU on row '+(i+2)+'.');
  seen.add(key);
  return {store,sku,dept,stock,a,b,ref,f:v.slice(7,10),h:v.slice(10,62),flags:v.slice(62)};
 });
}
$('#data').onclick=()=>{
 modal('Load planning data',`<div class="stack space"><p>Use a numeric CSV with up to 5,000 unique store and product pairs. Include 52 weekly sales and availability flags oldest first, three weekly forecasts, inventory, two inbound deliveries and a reference order.</p>
 <button id="template">Download example CSV</button><p>Use 1 for available and 0 for potentially stock-constrained. IDs must be integers without leading zeros. Imported forecasts replace the demo model. Costs reset to defaults. Files stay in this browser session. Use anonymized demonstration data on the public site.</p>
 <input id="file" type="file" accept=".csv" aria-label="CSV file"><p class="warn" role="alert" id="error"></p><button id="restore">Restore VN2 demo</button></div>`);
 $('#template').onclick=()=>download('example.csv',[schema,...demo.slice(0,12).map(r=>[r.store,r.sku,r.dept,r.stock,r.a,r.b,r.ref,...r.f,...r.h,...r.flags])]);
 $('#restore').onclick=()=>loadRows(demo,false);
 $('#file').onchange=async e=>{try{
 const file=e.target.files[0];if(!file)return;if(file.size>8000000)throw Error('File exceeds 8 MB.');
 const rows=parse(await file.text());if(dialog.open&&e.target.isConnected)loadRows(rows,true);
 }catch(err){$('#error').textContent=err.message}};
};
function loadRows(rows,mode){data=rows;custom=mode;c={...Engine.defaults};dialog.close();tab=0;refresh()}
function refresh(){plan=Engine.plan(data,c);render()}
function render(){
 $('nav').innerHTML=names.map((name,i)=>`<button data-tab="${i}" class="${i===tab?'active':''}"><svg viewBox="0 0 24 24"><path d="${icons[i]}"/></svg>${name}</button>`).join('');
 $('#source').innerHTML='<strong>'+(custom?'Imported snapshot':'VN2 · Demo data')+'</strong>'+fmt(plan.length)+' store items<br>Local calculations';
 $('#crumb').textContent=tab===3?'VN2  /  Historical replay':(custom?'Client CSV':'VN2 demo')+'   /   '+names[tab]+'   ·   Demand ×'+c.shock+'   ·   Cap '+(c.cap||'off');
 $('#export').hidden=tab===3;
 [overview,queue,lab,evidence][tab]();
}
$('#export').onclick=()=>exportPlan(plan);
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab!==undefined){tab=Number(b.dataset.tab);render();window.scrollTo(0,0)}
 if(b.dataset.item!==undefined)inspect(plan[Number(b.dataset.item)]);
});
render();
