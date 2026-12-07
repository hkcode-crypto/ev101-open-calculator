import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calculate,optimize,supportedPlans} from './engine.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
const sample=JSON.parse(readFileSync(new URL('example.json',import.meta.url),'utf8'));
const single=(branches,personal=15)=>({plan:'500EV',accounts:{MAIN:{personal,vip:0}},branches:branches.map(([id,ev])=>({id,ev,zone:'MAIN'}))});
test('500EV: omit exactly one largest branch, thresholds, percentage delta',()=>{
  const r=calculate(single([['P1',1500],['P2',500],['P3',500],['P4',499.99]]));
  assert.equal(r.breakdown.MAIN.totalEV,3014.99);assert.equal(r.breakdown.MAIN.bpi,40);assert.equal(r.breakdown.MAIN.ei,50);
  near(r.breakdown.MAIN.deltaUSD,79.9996);
});
test('1000EV: fixed weaker child sets BPI and EI; exact optimizer improves baseline',()=>{
  const r=calculate(sample),rank=optimize(sample);
  near(r.totalUSD,85.15); assert.equal(r.breakdown.MAIN.bpi,0);
  assert.equal(rank.tested,8);assert.equal(rank.complete,true);
  assert.equal(rank.best[0].result.breakdown.MAIN.bpi,40);
  assert.equal(rank.best[0].result.breakdown.MAIN.ei,100);
  near(rank.best[0].result.totalUSD,180.15);
  near(rank.best[0].changeHKD,741);
});
test('2500EV: root personal does not qualify X or M; local X split applies',()=>{
  const accounts=Object.fromEntries(['MAIN','A','A1','A2','B','B1','B2'].map(n=>[n,{personal:n==='MAIN'?45:n==='A'?30:0,vip:0}]));
  const input={plan:'2500EV',accounts,branches:[{id:'P',ev:500,zone:'A1'}]};
  assert.throws(()=>calculate(input),/支援/);
  const r=calculate({...input,support:{A:'A1'}});
  assert.equal(r.breakdown.A1.eligible,true);assert.equal(r.breakdown.A2.eligible,false);
  assert.equal(r.breakdown.B.eligible,false);assert.equal(r.breakdown.A.totalEV,530);
  assert.equal(r.breakdown.MAIN.totalEV,575);
});
test('supports 2000EV with X attached under B',()=>{
  const accounts=Object.fromEntries(['MAIN','A','B','X','X1','X2'].map(n=>[n,{personal:15,vip:0}]));
  const x={plan:'2000EV',xSide:'B',accounts,branches:[{id:'P',ev:500,zone:'X1'}]};
  const r=calculate(x);assert.equal(r.breakdown.B.totalEV,560);assert.equal(r.breakdown.A.totalEV,15);
});
test('opt-in merge evaluates an actual grouped threshold and keeps each branch once',()=>{
  const input=single([['P1',1000],['P2',250],['P3',250]]);
  const no=optimize(input),yes=optimize(input,{allowMerge:true});
  assert.equal(no.tested,1);assert.equal(yes.tested,5);
  const b=yes.best[0];assert.equal(b.result.breakdown.MAIN.bpi,20);
  assert.equal(b.result.breakdown.MAIN.ei,25);
  assert.deepEqual(b.placement.flatMap(p=>p.ids).sort(),['P1','P2','P3']);
  near(b.result.totalUSD,50.9);
});
test('lock zones, reject duplicate or unknown IDs, and do not infer unknown as zero',()=>{
  const input=structuredClone(sample);input.branches[0].allowedZones=['A'];
  assert.ok(optimize(input).best.every(b=>b.placement.some(p=>p.zone==='A'&&p.ids.includes('P1'))));
  assert.throws(()=>calculate({...input,placement:[{zone:'A',ids:['P1','P1']}]}),/分支重複/);
  assert.throws(()=>calculate({...input,placement:[{zone:'A',ids:['P9']}]}),/未知/);
  input.accounts.A.vip=null;assert.throws(()=>calculate(input),/已核對/);
});
test('truncated and exact search report distinct status',()=>{
  assert.equal(optimize(sample,{limit:2}).complete,false);
  assert.equal(optimize(sample,{limit:8}).complete,true);
});
test('zero-eV unplaced branch does not prevent calculation; 5000EV fails closed',()=>{
  const s=single([['zero',0]]);delete s.branches[0].zone;
  assert.equal(calculate(s).totalHKD,0);
  assert.equal(supportedPlans.length,6);
  assert.throws(()=>optimize({...sample,plan:'5000EV'}),/未支援 5000EV/);
});
test('optional commissions and pioneer payouts are additive and preserve core ranking',()=>{
  const x={...sample,other:{sales3HKD:7800,pioneer1000:1}};
  const r=calculate(x);near(r.coreUSD,calculate(sample).coreUSD);near(r.totalUSD-r.coreUSD,235);
});

test('unknown original support does not turn a hypothetical current payout into a gain',()=>{
  const x=structuredClone(sample);x.accounts.MAIN.personal=30;x.accounts.A.personal=14;x.accounts.B.personal=0;
  const r=optimize(x);
  assert.equal(r.complete,true);assert.equal(r.current,null);assert.equal(r.currentSupportCompared,true);
  assert.equal(r.best[0].changeHKD,null);
  assert.deepEqual(r.currentScenarios.map(s=>s.supportApplied),[{MAIN:['A']},{MAIN:['B']}]);
  near(r.currentScenarios[0].totalHKD,663.624);near(r.currentScenarios[1].totalHKD,86.58);
  const confirmed=optimize({...x,support:{MAIN:'B'}});
  near(confirmed.current.totalHKD,86.58);assert.equal(typeof confirmed.best[0].changeHKD,'number');
});
test('support output reports automatic recipients, not unused requests',()=>{
  const x=structuredClone(sample);x.accounts.MAIN.personal=30;x.accounts.B.personal=0;x.support={MAIN:'A'};
  const r=calculate(x);assert.deepEqual(r.supportApplied,{MAIN:['B']});assert.deepEqual(r.supportUsed,{MAIN:'B'});assert.equal(r.breakdown.B.eligible,true);
  x.accounts.MAIN.personal=15;x.accounts.A.personal=0;
  assert.deepEqual(calculate(x).supportApplied,{});assert.deepEqual(calculate(x).supportUsed,{});
  x.accounts.MAIN.personal=45;
  assert.deepEqual(calculate(x).supportApplied,{MAIN:['A','B']});
});
