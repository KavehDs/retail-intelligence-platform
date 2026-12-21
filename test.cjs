const E=require('./engine.js'),assert=require('node:assert/strict');
const demo=require('./demo.json'), {rounds}=require('./results/rounds.json');
assert.deepEqual(rounds[0],demo);
assert.equal(new Set(demo.map(r=>r.store+':'+r.sku)).size,599);
assert.equal(new Set(demo.map(r=>r.store)).size,67);
const inputs=structuredClone(demo);
const base=E.plan(inputs);
assert.deepEqual(inputs,demo);
assert.equal(E.sum(base.map(r=>r.q)),3095);
for(const r of base){
  assert(Number.isSafeInteger(r.q)&&r.q>=0);
  assert(r.after.risk<=r.none.risk && r.delta>=-1e-10);
  // A brute-force check on all potentially useful integer order quantities.
  for(let i=0;i<=Math.max(1,r.z.at(-1)+1);i++){
    assert(E.evaluate(r.z,i,E.defaults).cost>=r.after.cost-1e-9);
  }
}
const test={...demo[0],stock:1,a:1,b:2,f:[3,3,3],h:Array(52).fill(3),flags:Array(52).fill(1)};
let [r]=E.plan([test]);
assert.equal(r.early,1);
assert.equal(r.q,3); // lost demand cannot become a backorder
assert.equal(r.after.cost,0);
[r]=E.plan([{...test,stock:10}]);
assert.equal(r.q,0);assert.equal(r.after.left,4);
for(const lost of [.3,1,3]){
  for(let k=0;k<15;k++){
    const c={hold:.2,lost,shock:1,cap:k+1};
    const [a,b]=E.plan([demo[3*k],demo[3*k+1]],c);
    assert(a.q+b.q<=c.cap);
    for(let i=0;i<=c.cap;i++) for(let j=0;j<=c.cap-i;j++){
      assert(E.evaluate(a.z,i,c).cost+E.evaluate(b.z,j,c).cost>=a.after.cost+b.after.cost-1e-8);
    }
  }
}
assert.throws(()=>E.plan(demo,{...E.defaults,cap:-1}));
const {base:ref,model}=require('./results/audit.json');
assert.equal(ref.cost,4334);assert.equal(model.cost,3978.6);
assert.equal(model.lost-ref.lost,76);
for(const plan of [model,ref]) {
  let balance=E.sum(demo.map(r=>r.stock+r.a+r.b));
  for(const w of plan.weeks)balance+=w.order+w.lost-w.units;
  assert.equal(balance,plan.weeks.at(-1).held);
}
console.log("Passed snapshot, risk, per-line optimum, capacity, accounting and replay checks.");
