import {posed,view,mul,ap} from './lab.mjs';import {solve,pad,sub,len,add,dir,dot} from './solve.mjs';
const MIR=[1,0,0,0, 0,-1,0,0, 0,0,1,0, 0,0,0,1];export const V=(o)=>mul(MIR,view(o));
const F=(a,b,c,s=[0,0,0,0])=>({6:[a,s[0]],7:[b],8:[c],11:[a,s[1]],12:[b],13:[c],16:[a,s[2]],17:[b],18:[c],21:[a,s[3]],22:[b],23:[c]});
const TH={1:[[-10,45],[-20,45],[-25,25]],2:[[-5,55],[-10,10]],3:[[-10,60]]};
// thumb and first finger, pads apart by `gap`, the pads facing each other
// The middle finger bends tighter than the rest, so its end stays behind the thumb.
const curled={...F(62,85,45,[0,2,8,16]),11:[48,0],12:[100],13:[60]};
const pinched=(gap,index,turned)=>solve({...curled,6:[index[0],0],7:[index[1]],8:[index[2]],1:[14,24],2:[8],3:[10]},{...TH,6:[[index[0]-10,index[0]+12],[-6,6]],7:[[index[1]-10,index[1]+10]],8:[[index[2]-6,index[2]+8]]},(J)=>{
  const a=pad(J,8),b=pad(J,3),d=sub(a,b);return Math.abs(len(d)-gap)*3+(1+dot(dir(J[8],1),dir(J[3],1)))*0.012*turned+Math.abs(d[0])*2;}).pose;
const shut=pinched(0.003,[40,50,22],1),wide={...pinched(0.042,[24,52,22],1),11:[75,0],12:[100],13:[70]};
export const pinch=(u)=>Object.fromEntries(Object.keys(shut).map(k=>[k,[0,1,2].map(i=>(shut[k][i]??0)*(1-u)+(wide[k][i]??0)*u)]));
export const point=()=>solve({6:[2],7:[6],8:[4],11:[72,2],12:[98],13:[60],16:[73,0],17:[98],18:[60],21:[74,-4],22:[98],23:[60],1:[25,25],2:[25],3:[12]},{...TH,3:[[-5,40]]},(J)=>{
  const on=ap(J[12],[0,0.010,-0.014]);return len(sub(pad(J,3),on))*3;}).pose;
export const fist=()=>solve({...F(66,82,42,[0,4,11,20]),16:[66,9],21:[56,28],22:[88],23:[46],1:[20,28],2:[40],3:[25]},{1:TH[1],2:[[-5,60],[-10,10]],3:[[0,45]]},(J)=>{
  const on=ap(J[7],[0.002,0.0085,-0.026]);return len(sub(pad(J,3),on))*3;}).pose;
// What each hold looks like, from where, and which of it lies in front of the thing it holds.
const steps=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1)));
const spread=(u)=>F(5,6,5,[-1-3*u,1-1*u,4-7*u,4-12*u]);
export const HOLDS={
 grip:[{pose:fist(),M:V({turn:169}),front:({part,joint})=>part>0&&joint!==21,edge:({joints})=>joints.includes(21)&&joints.some(j=>j>21),quiet:(a,b,g)=>!g&&(a===21||b===21),nails:[3,4,5]}],
 // In front: the thumb with the ball of it, and the end of each finger, which slides to wherever the far edge is.
 clasp:[{pose:{...F(8,84,62,[-4,1,3,10]),16:[8,8,10],21:[2,15,15],22:[78],23:[80],1:[26,14],2:[10],3:[4]},M:V({turn:182}),front:({part,joint,x,z,J,M})=>part===1||joint===1?+(x>6.6&&z>ap(M,ap(J[2],[0,0,0.008]))[2]-0.004):part>1&&joint%5>=2?part:0,edge:({x,g})=>g>1||x>8,quiet:(a,b,g)=>g>1&&a%5>1&&b%5>1&&Math.floor(a/5)===Math.floor(b/5),nails:[2,3,4,5]}],
 pinch:steps(9,(u)=>({pose:pinch(u),skip:[4,5],quiet:(a,b)=>[a,b].some(j=>j===15||j===16)&&![a,b].some(j=>j>0&&j<5)||!u&&[a,b].some(j=>j>4&&j<10)&&[a,b].some(j=>j>9&&j<15),least:2.4,nails:[1],M:V({turn:-124,spin:20-5*u}),front:({part,joint})=>part===1||joint===1})),
 down:steps(5,(u)=>({pose:{...spread(u),1:[14-14*u]},M:V({turn:0})})),
 // From the palm side, where the three folded fingers show as three and the thumb lies over them.
 point:[{pose:point(),least:2.2,nails:[],M:V({turn:-172})}],
 flat:[{pose:{...F(10,18,14,[0,0,2,4]),1:[0,-8],2:[4]},least:2.4,nails:[],M:view({turn:-145}),front:({part})=>part===1}],
};
