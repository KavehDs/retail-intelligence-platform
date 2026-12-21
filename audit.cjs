const E=require('./engine.js'), fs=require('node:fs'), assert=require('node:assert/strict');
const {rounds,demand}=require('./results/rounds.json');
fs.mkdirSync('results/orders',{recursive:true});
function replay(ref){
 const rows=structuredClone(rounds[0]);
 const weeks=[], risks=[];
 const bins=Array.from({length:5},()=>({n:0,p:0,events:0}));
 for(let i=0;i<8;i++){
   let orders=rows.map(()=>0);
   if(i<6){
     const input=rounds[i].map((r,j)=>({...r,stock:rows[j].stock,a:rows[j].a,b:rows[j].b}));
     if(ref) orders=input.map(r=>r.ref);
     else {
       const plan=E.plan(input);
       orders=plan.map(r=>r.q);
       risks.push(plan.map(r=>r.after.risk));
       const date=new Date(Date.UTC(2024,3,15+7*i)).toISOString().slice(0,10);
       fs.writeFileSync('results/orders/Week '+(i+1)+' - '+date+' - Order.csv',
        'Store,Product,Orders\n'+plan.map(r=>[r.store,r.sku,r.q].join(',')).join('\n')+'\n');
     }
   }
   let held=0,lost=0,brier=0;
   rows.forEach((r,j)=>{
     let balance=r.stock+r.a-demand[i][j];
     r.stock=Math.max(0,balance);r.a=r.b;r.b=orders[j];
     held+=r.stock;lost+=Math.max(0,-balance);
     if(!ref && i>=2){
       const p=risks[i-2][j], bin=bins[Math.min(4,Math.floor(p*5))];
       bin.n++;bin.p+=p;bin.events+=Number(balance<0);
       brier+=(p-Number(balance<0))**2;
     }
   });
   weeks.push({week:i+1,held,lost,units:E.sum(demand[i]),order:E.sum(orders),cost:(held+5*lost)/5,brier:brier/rows.length});
 }
 const total=key=>E.sum(weeks.slice(2).map(w=>w[key]));
 return {weeks,bins,cost:(total('held')+5*total('lost'))/5,held:total('held'),lost:total('lost'),fill:1-total('lost')/total('units'),brier:total('brier')/6};
}
const base=replay(true), model=replay(false);
assert.equal(base.cost,4334);
assert.equal(Math.round((model.weeks[0].cost+model.weeks[1].cost)*10),9138);
fs.writeFileSync('results/audit.json',JSON.stringify({base,model},null,2));
console.log(base.cost,model.cost,model.lost,base.lost,model.bins);
