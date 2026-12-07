export const GROUP_A={50:2,150:3,300:4,500:5,1000:6,2000:7,3000:8,4000:9,6000:10,8000:11,10000:12,12500:13,15000:14,17500:15,20000:16,22500:17,25000:18,30000:19,35000:20,40000:21,45000:22,50000:23};
export const GROUP_B={0:0,500:20,1000:40,1500:60,2000:80,2500:100,3000:125,3500:150,4000:200,4500:250,5000:300,5500:375,6500:450,8000:525,10000:600,12500:675,15000:750,17500:825,20000:900,22500:1000,25000:1100,27500:1200,30000:1300,35000:1400,40000:1600,45000:1800,50000:2000,60000:2500,70000:3000,80000:3500,90000:4000,100000:5000,125000:6000,150000:7000,200000:8000,250000:9000,300000:10000};
export const GROUP_C={0:0,500:25,1000:100,1500:200,2000:300,3000:350,4000:400,5000:450,6000:500,7000:550,8000:600,9000:650,10000:700,12000:750,14000:800,16000:850,18000:900,20000:1000,25000:1100,30000:1200,35000:1400,40000:1600,45000:1800,50000:2000};
const num=v=>Number.isFinite(v)&&v>0?v:0;
function lookup(obj,n){let out=0;Object.keys(obj).map(Number).sort((a,b)=>a-b).forEach(k=>{if(n>=k)out=obj[k]});return out||0}
export function percent(v){return lookup(GROUP_A,num(v))}export function bpi(v){v=num(v);return v>300000?10000+Math.floor((v-300000)/100000)*1000:lookup(GROUP_B,v)}export function ei(v){return lookup(GROUP_C,num(v))}
function childStats(values){const sorted=values.map(num).filter(v=>v>0).sort((a,b)=>a-b);if(sorted.length<=1)return{bpi:0,ei:0};sorted.pop();return{bpi:sorted.filter(v=>v>=500).reduce((s,v)=>s+bpi(v),0),ei:sorted.filter(v=>v>=500).reduce((s,v)=>s+ei(v),0)}}
function directDelta(values,pct){return values.reduce((s,v)=>s+v*(pct-percent(v))/100,0)}
function pioneer(ev){if(ev<50)return 0;const tiers=[{min:50,max:99.9,p:.02,x:5},{min:100,max:499.9,p:.02,x:11},{min:500,max:999.9,p:.05,x:57},{min:1000,max:1000,p:.06,x:145}],v=Math.min(ev,1000),t=tiers.find(x=>v>=x.min&&v<=x.max);return t?v*t.p+t.x:0}
export { childStats,directDelta,pioneer };
