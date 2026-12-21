"use strict";
const Engine = (() => {
  const defaults = {hold:0.2, lost:1, shock:1, cap:0};
  const sum = a => a.reduce((x,y)=>x+y,0);
  const pos = n => Math.max(0,n);
  function paths(r,shock) {
    // All 50 ordered 3-week blocks. Replace flagged observations with a conservative floor.
    const history=r.h.map((x,i)=>r.flags[i]?x:Math.max(x,sum(r.f)/3));
    const means=r.f.map((_,j)=>sum(history.slice(j,j+50))/50);
    return Array.from({length:50},(_,i)=>r.f.map((f,j)=>{
      const typical=means[j];
      // Retain absolute fluctuations, shrinking the scale adjustment for sparse histories.
      const level=(f+0.35)/(typical+0.35);
      const value=shock*(history[i+j]*level + pos(f-typical*level));
      const u=((i*37+j*17+13)%50+.5)/50;
      return Math.floor(value+u);
    }));
  }
  function evaluate(z,q,c) {
    const miss=sum(z.map(v=>pos(v-q)))/z.length;
    const left=sum(z.map(v=>pos(q-v)))/z.length;
    const risk=z.filter(v=>v>q).length/z.length;
    return {miss,left,risk,cost:miss*c.lost+left*c.hold};
  }
  function plan(rows,c=defaults) {
    if(!(c.hold>0 && c.lost>0 && c.shock>0 && Number.isSafeInteger(c.cap) && c.cap>=0))
      throw Error("Invalid policy settings");
    const plan=rows.map(r=>{
      let early=0;
      const z=paths(r,c.shock).map(([x,y,d])=>{
        const m=r.stock+r.a-x;
        const n=pos(m)+r.b-y;
        if(m<0||n<0) early++;
        return d-pos(n);
      }).sort((a,b)=>a-b);
      const target=pos(z[Math.ceil(z.length*c.lost/(c.lost+c.hold))-1]);
      return {...r,z,early:early/z.length,target,q:target};
    });
    if(c.cap && sum(plan.map(r=>r.q))>c.cap) {
      // Each consecutive block of units has the same marginal benefit.
      const blocks=[];
      for(const r of plan) {
        r.q=0;
        let prev=0;
        r.z.forEach((v,i)=>{
          if(v<=prev || v>r.target) return;
          blocks.push({r,n:v-prev,value:(r.z.length-i)*c.lost-i*c.hold});
          prev=v;
        });
      }
      blocks.sort((a,b)=>b.value-a.value);
      let left=c.cap;
      for(const b of blocks){
        const n=Math.min(left,b.n);
        b.r.q+=n;
        left-=n;
        if(!left) break;
      }
    }
    for(const r of plan){
      r.base=evaluate(r.z,r.ref,c);
      r.none=evaluate(r.z,0,c);
      r.after=evaluate(r.z,r.q,c);
      r.delta=r.base.cost-r.after.cost;
    }
    return plan;
  }
  return {plan,defaults,sum,evaluate,paths};
})();
if(typeof module!=="undefined") module.exports=Engine;
