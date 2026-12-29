import {posed,ap} from './lab.mjs';
const sub=(a,b)=>a.map((v,i)=>v-b[i]),len=(a)=>Math.hypot(...a),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k);
export const pad=(J,d,y=-0.008)=>ap(J[d],[0,y,-0.012]);           // the soft pad on the palm side of a fingertip
const dir=(m,c)=>[m[c*4],m[c*4+1],m[c*4+2]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
let seed=7;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
/** free: {joint:[[lo,hi],[lo,hi]?,[lo,hi]?]}, cost(J) in metres-ish */
export function solve(base,free,cost,rounds=2600){seed=7;
  const P=structuredClone(base),keys=[];for(const [k,r] of Object.entries(free)){P[k]=[0,1,2].map(i=>P[k]?.[i]??0);r.forEach((b,i)=>b&&keys.push([k,i,b]));}
  const home=structuredClone(P),full=(p)=>cost(posed(p,true).J)+keys.reduce((s,[k,i])=>s+((p[k][i]-home[k][i])/60)**2,0)*0.0012;
  let best=full(P);for(let n=0;n<rounds;n++){const q=structuredClone(P),s=25*(1-n/rounds)+0.7;for(let m=0;m<1+(n%3);m++){const [k,i,[lo,hi]]=keys[Math.floor(rnd()*keys.length)];q[k][i]=Math.min(hi,Math.max(lo,q[k][i]+(rnd()*2-1)*s));}const c=full(q);if(c<best){best=c;P[0]=q[0];Object.assign(P,q);}}
  delete P[0];for(const k in P)P[k]=P[k].map(v=>Math.round(v*10)/10);return {pose:P,cost:best};}
export {sub,len,add,dir,dot};
