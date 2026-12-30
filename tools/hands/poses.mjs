import {fit} from './fit.mjs';import {posed,view,mul,ap} from './lab.mjs';import {solve,pad,sub,len,add,dir,dot} from './solve.mjs';
const MIR=[1,0,0,0, 0,-1,0,0, 0,0,1,0, 0,0,0,1];export const V=(o)=>mul(MIR,view(o));
const F=(a,b,c,s=[0,0,0,0])=>({6:[a,s[0]],7:[b],8:[c],11:[a,s[1]],12:[b],13:[c],16:[a,s[2]],17:[b],18:[c],21:[a,s[3]],22:[b],23:[c]});
const TH={1:[[-10,45],[-20,45],[-25,25]],2:[[-5,55],[-10,10]],3:[[-10,60]]};
// Thumb and first finger, pads apart by `gap` and facing each other, the other three fingers loose behind them.
const loose=(k)=>({11:[42-4*k,0],12:[50-6*k],13:[28-4*k],16:[50-4*k,3],17:[56-6*k],18:[32-4*k],21:[56-4*k,6],22:[60-6*k],23:[34-4*k]});
const shut=solve({...loose(0),6:[44,0],7:[50],8:[15],1:[14,34,30],2:[12],3:[10]},{1:[[-10,50],[-5,60],[0,50]],2:[[-5,50],[-10,10]],3:[[-5,45]],6:[[25,70],[-6,6]],7:[[25,75]],8:[[0,40]]},(J)=>Math.abs(len(sub(pad(J,3),pad(J,8)))-0.003)*3+(1+dot(dir(J[8],1),dir(J[3],1)))*0.05).pose;
const wide=solve({...loose(1),6:[36,0],7:[42],8:[18],1:[14,24,30],2:[8],3:[10]},{1:[[-10,50],[-25,55],[-35,35]],2:[[-5,50],[-10,10]],3:[[-10,50]],6:[[15,60],[-6,6]],7:[[20,65]],8:[[5,35]]},(J)=>{const d=sub(pad(J,3),pad(J,8)),l=len(d)||1e-6,u=d.map(v=>v/l);
  return Math.abs(l-0.04)*3+(1+dot(dir(J[8],1),u))*0.03+(1-dot(dir(J[3],1),u))*0.03;}).pose;
// A key is held against the side of the bent first finger, under the flat of the thumb, the hand a loose fist.
export const key=()=>solve({6:[35,0],7:[95],8:[55],11:[45,1],12:[101],13:[55],16:[49,2],17:[103],18:[55],21:[53,3],22:[103],23:[55],1:[20,20],2:[10],3:[5]},{1:[[-10,50],[-25,55],[-35,35]],2:[[-5,50],[-10,10]],3:[[-10,40]]},(J)=>len(sub(pad(J,3),ap(J[7],[-0.0105,0,-0.016])))*4+(1-dot(dir(J[3],1),dir(J[7],0)))*0.004).pose;
// The spare fingers fan out behind, clear of the pinch, so the two that hold can be read.
const fan=(u)=>({11:[26-6*u,2],12:[30-6*u],13:[22-4*u],16:[36-6*u,5],17:[38-6*u],18:[24-4*u],21:[36-6*u,7],22:[34-6*u],23:[24-4*u]});
export const pinch=(u)=>({...Object.fromEntries(Object.keys(shut).map(k=>[k,[0,1,2].map(i=>(shut[k][i]??0)*(1-u)+(wide[k][i]??0)*u)])),...fan(u)});
export const point=()=>solve({6:[2],7:[6],8:[4],11:[72,2],12:[98],13:[60],16:[73,0],17:[98],18:[60],21:[74,-4],22:[98],23:[60],1:[25,25],2:[25],3:[12]},{...TH,3:[[-5,40]]},(J)=>{
  const on=ap(J[12],[0,0.010,-0.014]);return len(sub(pad(J,3),on))*3;}).pose;
// What each hold looks like, from where, and which of it lies in front of the thing it holds.
const steps=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1)));
const spread=(u)=>F(5,6,5,[-1-3*u,1-1*u,4-7*u,4-12*u]);
// Hands closed round real things, from thin to thick, in metres. The kit takes the nearest one to what the scene draws.
const GRIPS=[.004,.006,.008,.010,.012,.015],CUPS=[.019,.022,.025,.028,.031,.034],PACKS=[.026,.029,.032,.035];
const held=(o,turn,nails)=>()=>{const {pose,thing}=fit(o);return {pose,thing,least:1.6,M:V({turn}),nails};};
export const HOLDS={
 grip:GRIPS.map((r)=>held({r,along:[0,6,12],thumb:(t)=>[-.03,t.at[1]-t.r-.008,t.at[2]-.012]},195,[1])),
 clasp:CUPS.map((r)=>held({r,along:[0,6],thumb:(t)=>[-.036,t.at[1]-t.r*1.02,t.at[2]-.002]},184,[1])),
 pack:PACKS.map((b)=>held({box:[.009,b],along:[0,6],thumb:(t)=>[-.034,t.at[1]-t.box[0]-.007,t.at[2]+b*.05]},186,[1])),
 pinch:steps(9,(u)=>({pose:pinch(u),onto:1,least:2.2,nails:[],M:V({turn:-62,spin:10}),front:({part,joint})=>part===1})),
 key:[{pose:key(),least:2.2,nails:[],M:V({turn:-125}),front:({part,joint})=>part===1||joint===1}],
 down:steps(5,(u)=>({pose:{...spread(u),1:[14-14*u]},M:V({turn:0})})),
 // From the palm side, where the three folded fingers show as three and the thumb lies over them.
 point:[{pose:point(),least:2.2,nails:[],M:V({turn:-172})}],
 flat:[{pose:{...F(10,18,14,[0,0,2,4]),1:[0,-8],2:[4]},least:2.4,nails:[],M:view({turn:-145}),front:({part})=>part===1}],
};
