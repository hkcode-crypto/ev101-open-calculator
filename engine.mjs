import PLANS from './plans.mjs';
import { percent, bpi, ei, childStats, directDelta, pioneer } from './rules.mjs';

export const supportedPlans=Object.freeze(Object.keys(PLANS));
const own=(obj,key)=>Object.hasOwn(obj,key);
const amount=(v,name)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>1e12)throw new Error(name+' 必須係已核對嘅非負數字（0 唔等於未知）'); return v;};
const roundEV=v=>Math.round(v*100)/100;
const ev=(v,name)=>{amount(v,name);if(Math.abs(roundEV(v)-v)>1e-8)throw new Error(name+' 最多兩位小數');return v;};
function prep(input){
  const plan=Object.hasOwn(PLANS,input.plan)?structuredClone(PLANS[input.plan]):null;
  if(!plan)throw new Error('未支援 '+String(input.plan)+'：不可用其他 Plan 或獎金門檻代替');
  if(input.xSide!==undefined&&!(input.plan==='2000EV'&&['A','B'].includes(input.xSide)))throw new Error('xSide 只適用於 2000EV，必須是 A 或 B');
  if(input.xSide==='B'){delete plan.children.A;plan.children.B=['X'];}
  const accounts={};
  if(!input.accounts || Object.keys(input.accounts).length!==plan.nodes.length)throw new Error('請提供此 Plan 所有固定戶口');
  for(const n of plan.nodes){
    const a=own(input.accounts,n)?input.accounts[n]:null;
    if(!a)throw new Error('缺少固定戶口 '+n);
    accounts[n]={personal:ev(a.personal,n+'.personal'),vip:ev(a.vip,n+'.vip')};
  }
  if(!Array.isArray(input.branches)||input.branches.length>100)throw new Error('請提供分支列表（最多 100 條）');
  const branches=new Map();
  for(const b of input.branches){
    if(!b||typeof b.id!=='string'||!b.id.trim()||branches.has(b.id))throw new Error('普通分支標記唔可以缺漏或重複');
    const allowed=b.allowedZones===undefined?plan.zones:b.allowedZones;
    if(!Array.isArray(allowed)||!allowed.length||allowed.some(n=>!plan.zones.includes(n)))throw new Error('無效 allowedZones：'+b.id);
    if(b.zone!==undefined&&!allowed.includes(b.zone))throw new Error('原有位置唔喺可用位置：'+b.id);
    branches.set(b.id,{id:b.id,ev:ev(b.ev,b.id+'.ev'),zone:b.zone,allowed:[...new Set(allowed)]});
  }
  const support=input.support??{};
  if(!support||typeof support!=='object'||Array.isArray(support))throw new Error('support 須為物件');
  for(const [p,c] of Object.entries(support))if(!plan.families.some(([parent,a,b])=>p===parent&&[a,b].includes(c)))throw new Error('不可跨組支援：'+p);
  const optional=input.other??{};
  const sales=[3,5,10].reduce((sum,p)=>sum+amount(optional['sales'+p+'HKD']??0,'sales')*p/100/7.8,0);
  const opening=[50,100,500,1000].reduce((sum,n)=>{const k=amount(optional['pioneer'+n]??0,'pioneer'); if(!Number.isInteger(k))throw new Error('開拓獎件數必須係整數');return sum+pioneer(n)*k;},0);
  return {plan,accounts,branches,support,sales,opening};
}
function choices({plan,accounts,support},all){
  const out=Object.fromEntries(plan.nodes.map(n=>[n,accounts[n].personal>=15]));
  const ambiguous=[], applied={};
  for(const [p,a,b] of plan.families){
    const needs=[a,b].filter(n=>!out[n]);
    const spare=Math.max(0,Math.floor(accounts[p].personal/15)-1);
    if(spare>=needs.length){
      for(const n of needs)out[n]=true;
      if(needs.length)applied[p]=needs;
    }else if(spare===1&&needs.length===2){
      if(own(support,p)){out[support[p]]=true;applied[p]=[support[p]];}
      else ambiguous.push([p,a,b]);
    }
  }
  if(ambiguous.length&&!all)throw new Error('請選擇額外 15 eV 支援：'+ambiguous.map(a=>a[0]).join(', '));
  let variants=[{eligible:out,supportApplied:applied}];
  for(const [p,a,b] of ambiguous)variants=variants.flatMap(v=>[a,b].map(n=>({eligible:{...v.eligible,[n]:true},supportApplied:{...v.supportApplied,[p]:[n]}})));
  return variants;
}
function evaluate(ctx,placement,qual){
  const {plan,accounts,branches,sales,opening}=ctx,{eligible,supportApplied}=qual;
  const seen=new Set(), lists=Object.fromEntries(plan.nodes.map(n=>[n,[accounts[n].vip].filter(v=>v>0)]));
  if(!Array.isArray(placement))throw new Error('placement 必須係列表');
  for(const {zone,ids} of placement){
    if(!plan.zones.includes(zone)||!Array.isArray(ids)||!ids.length)throw new Error('無效分支組或排線位置');
    let sum=0;
    for(const id of ids){
      const b=branches.get(id);
      if(!b||seen.has(id)||!b.allowed.includes(zone))throw new Error('分支重複、未知或位置不獲允許：'+id);
      seen.add(id);sum+=b.ev;
    }
    if(sum>0)lists[zone].push(roundEV(sum));
  }
  for(const b of branches.values())if(b.ev>0&&!seen.has(b.id))throw new Error('有 eV 的分支未排線：'+b.id);
  const sums={},pct={};
  function total(n){
    sums[n]=roundEV(accounts[n].personal+lists[n].reduce((s,v)=>s+v,0)+(plan.children[n]??[]).reduce((s,c)=>s+total(c),0));
    pct[n]=percent(sums[n]);return sums[n];
  }
  total('MAIN');
  const breakdown={};
  for(const n of plan.nodes){
    const linked=plan.children[n]??[];
    const delta=directDelta(lists[n],pct[n])+linked.reduce((s,c)=>s+sums[c]*(pct[n]-pct[c])/100,0);
    const family=plan.families.find(f=>f[0]===n), weaker=family?Math.min(sums[family[1]],sums[family[2]]):null;
    const bonus=family?{bpi:bpi(weaker),ei:ei(weaker)}:childStats([...lists[n],...linked.map(c=>sums[c])]);
    const rawUSD=accounts[n].personal*pct[n]/100+delta+bonus.bpi+bonus.ei;
    breakdown[n]={totalEV:sums[n],rate:pct[n],eligible:eligible[n],...bonus,deltaUSD:delta,personalUSD:accounts[n].personal*pct[n]/100,rawUSD,qualifiedUSD:eligible[n]?rawUSD:0};
  }
  const coreUSD=Object.values(breakdown).reduce((s,n)=>s+n.qualifiedUSD,0);
  const totalUSD=coreUSD+sales+opening;
  return {coreUSD,salesUSD:sales,pioneerUSD:opening,totalUSD,totalHKD:totalUSD*7.8,breakdown,supportApplied,supportUsed:Object.fromEntries(Object.entries(supportApplied).filter(([, children])=>children.length===1).map(([p, children])=>[p,children[0]]))};
}
const baseline=(ctx)=>[...ctx.branches.values()].filter(b=>b.zone!==undefined).map(b=>({zone:b.zone,ids:[b.id]}));
export function calculate(input){
  const ctx=prep(input);
  return evaluate(ctx,input.placement??baseline(ctx),choices(ctx,false)[0]);
}
export function optimize(input,{allowMerge=false,limit=100000,top=3}={}){
  if(typeof allowMerge!=='boolean'||!Number.isInteger(limit)||limit<1||limit>1000000||!Number.isInteger(top)||top<1||top>20)throw new Error('無效搜尋設定');
  const ctx=prep(input), quals=choices(ctx,true);
  const bs=[...ctx.branches.values()].filter(b=>b.ev>0), groups=[], best=[];
  let tested=0,complete=true;
  const snapshot=()=>groups.map(g=>({zone:g.zone,ids:[...g.ids]}));
  const remember=(candidate)=>{
    const value=candidate.result.totalUSD;
    const i=best.findIndex(b=>b.result.totalUSD<value-1e-9);
    if(i!==-1)best.splice(i,0,candidate);
    else if(best.length<top)best.push(candidate);
    if(best.length>top)best.pop();
  };
  const currentPlacement=input.placement??baseline(ctx);
  let current=null,currentScenarios=[];
  if(input.placement!==undefined || bs.every(b=>b.zone!==undefined)){
    const variants=quals.map(q=>evaluate(ctx,currentPlacement,q));
    if(variants.length===1)current=variants[0];
    else currentScenarios=variants;
  }
  function visit(i){
    if(!complete)return;
    if(i===bs.length){
      for(const q of quals){
        if(tested>=limit){complete=false;return;}
        tested++;
        const result=evaluate(ctx,groups,q);
        if(best.length<top||result.totalUSD>best.at(-1).result.totalUSD+1e-9)remember({placement:snapshot(),result});
      }
      return;
    }
    const b=bs[i], zones=b.zone?[b.zone,...b.allowed.filter(n=>n!==b.zone)]:b.allowed;
    for(const zone of zones){
      groups.push({zone,ids:[b.id]});visit(i+1);groups.pop();
      if(!complete)return;
      if(allowMerge)for(const g of groups){
        if(g.zone!==zone)continue;
        g.ids.push(b.id);visit(i+1);g.ids.pop();
        if(!complete)return;
      }
    }
  }
  visit(0);
  return {complete,tested,allowMerge,current,currentScenarios,currentSupportCompared:currentScenarios.length>1,best:best.map(b=>({...b,changeHKD:current?b.result.totalHKD-current.totalHKD:null}))};
}
