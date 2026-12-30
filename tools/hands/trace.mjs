import {solid} from './fit.mjs';
// Visible edges of a posed hand as smooth pen strokes, and the flesh between them as filled shapes.
import {posed,render,ap} from './lab.mjs';
const PPM=9000,SCALE=165,U=PPM/SCALE;                 // drawing units to a metre: `size` 22 is the wrist to a pinch, an open hand is 31
const gauss=(pts,s,closed)=>{const r=Math.ceil(s*2.5),K=Array.from({length:2*r+1},(_,i)=>Math.exp(-(((i-r)/s)**2)/2)),n=pts.length;return pts.map((p,i)=>{if(!closed&&(i===0||i===n-1))return p;const lim=closed?r:Math.min(r,i,n-1-i);let x=0,y=0,w=0;for(let d=-lim;d<=lim;d++){const q=pts[closed?(((i+d)%n)+n)%n:i+d],k=K[d+r];x+=q[0]*k;y+=q[1]*k;w+=k;}return [x/w,y/w];});};
const rdp=(p,e)=>{if(p.length<3)return p;const [a,b]=[p[0],p.at(-1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-9;let m=0,at=0;for(let i=1;i<p.length-1;i++){const d=L<1e-6?Math.hypot(p[i][0]-a[0],p[i][1]-a[1]):Math.abs((b[0]-a[0])*(a[1]-p[i][1])-(a[0]-p[i][0])*(b[1]-a[1]))/L;if(d>m){m=d;at=i;}}return m>e?[...rdp(p.slice(0,at+1),e).slice(0,-1),...rdp(p.slice(at),e)]:[a,b];};
const along=(p)=>p.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0);
/** Points close enough together that a spline through them keeps the shape, far enough apart that the pen stays loose. */
const settle=(p,e,most)=>{const k=rdp(p,e),o=[k[0]];for(let i=1;i<k.length;i++){const a=o.at(-1),b=k[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/most);if(n>1){const i0=p.indexOf(k[i-1]),i1=p.lastIndexOf(b);for(let c=1;c<n;c++)o.push(p[Math.round(i0+(i1-i0)*c/n)]);}o.push(b);}return o;};
export function trace({pose,M,thing},{front,edge,quiet,skip=[],nails:shown=[1,2,3,4,5],cut=0.012,step=0.0042,least=1.5,soft=0.42,onto=0}={}){
  const hand=posed(pose),o={W:2100,H:1700,ppm:PPM,ox:260,oy:850,only:[0,1,2,3,4,5].filter(q=>!skip.includes(q))},r=render(hand,M,o),{W,H,z,id,jn}=r,wristX=ap(M,[0,0,-cut]),N=W*H;
  // Cut the hand off square at the wrist: the arm carries on from there.
  const ax=[M[8],M[9]].map(v=>-v),al=Math.hypot(...ax),A=ax.map(v=>v/al),w0=[o.ox+wristX[0]*PPM,o.oy+wristX[1]*PPM];
  const off=(x,y)=>(x-w0[0])*A[0]+(y-w0[1])*A[1];
  const inHand=new Uint8Array(N);for(let k=0;k<N;k++)inHand[k]=id[k]>=0&&off(k%W,Math.floor(k/W))>=0?1:0;
  const O=[(w0[0]-o.ox)/U,(w0[1]-o.oy)/U],F=new Uint8Array(N);if(front)for(let k=0;k<N;k++)if(inHand[k])F[k]=+front({part:id[k],joint:jn[k],x:((k%W)-o.ox)/U-O[0],y:(Math.floor(k/W)-o.oy)/U-O[1],z:z[k]/PPM,J:hand.J,M});
  // Round a real thing, what is in front is what the eye finds nearer than the thing: each finger from there to where it goes behind.
  if(thing){const only=render({V:[]},M,{...o,only:[-9],more:[solid(thing)]}).z,seen=(k)=>inHand[k]&&(only[k]<-1e8||z[k]>only[k]),mine=(k)=>id[k]>0||(id[k]===0&&jn[k]===1&&only[k]>-1e8),todo=[];
    for(let k=0;k<N;k++)if(mine(k)&&seen(k)&&only[k]>-1e8){F[k]=1;todo.push(k);}
    while(todo.length){const k=todo.pop();for(const q of [k-1,k+1,k-W,k+W])if(!F[q]&&id[q]===id[k]&&mine(q)&&seen(q)&&Math.abs(z[q]-z[k])<step*PPM){F[q]=1;todo.push(q);}}}
  // Leaving a finger out can open a hole in the hand that is not there: fill it, and draw no edge round it.
  const hole=new Uint8Array(N);if(skip.length){const all=render(hand,M,{...o,only:undefined}).id,out=new Uint8Array(N),todo=[0];out[0]=1;while(todo.length){const k=todo.pop(),x=k%W;for(const q of [x&&k-1,x<W-1&&k+1,k-W,k+W])if(q>0&&q<N&&!out[q]&&id[q]<0){out[q]=1;todo.push(q);}}
    for(let k=0;k<N;k++)if(id[k]<0&&!out[k]&&all[k]>=0)hole[k]=inHand[k]=1;}
  const s=step*PPM,Z=(k)=>z[k],crease=(k,q,d)=>{const e=7*d,a=k-e,b=q+e;return a>0&&b<N&&id[a]===id[k]&&id[b]===id[q]&&(Z(a)+Z(b))-(Z(k)+Z(q))>0.0009*PPM;};
  const tip=(j)=>j===3||j===4||(j>5&&j%5>=3);
  // Two fingers that press together have a line between them from the first joint on, even where neither is in front.
  const past=(j)=>j===3||j===4||(j>5&&j%5>=2)||j===2;
  const inkAt=(k,q,d)=>{if(hole[k]||hole[q])return hole[k]!==hole[q]&&id[hole[k]?q:k]===1;if(inHand[k]!==inHand[q]){const out=inHand[k]?q:k;return id[out]<0;}if(!inHand[k])return false;if(Math.abs(Z(k)-Z(q))>s)return true;
    // A curled fingertip that lies on the palm still has an outline.
    if(!id[k]!==!id[q]&&tip(id[k]?jn[k]:jn[q]))return true;return id[k]>0&&id[q]>0&&id[k]!==id[q]&&(crease(k,q,d)||(past(jn[k])&&past(jn[q])));};
  // Cracks between pixels, as a graph on pixel corners.
  const build=(keep)=>{const G=new Map(),CW=W+1,link=(a,b)=>{(G.get(a)||G.set(a,[]).get(a)).push(b);(G.get(b)||G.set(b,[]).get(b)).push(a);};
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const k=y*W+x;if(keep(k,k+1,1))link(y*CW+x+1,(y+1)*CW+x+1);if(keep(k,k+W,W))link((y+1)*CW+x,(y+1)*CW+x+1);}return G;};
  const xy=(c)=>[((c%(W+1))-o.ox)/U,(Math.floor(c/(W+1))-o.oy)/U];
  const chains=(G)=>{const used=new Set(),out=[],e=(a,b)=>a<b?a+'_'+b:b+'_'+a,go=(a,b)=>{const c=[a,b];used.add(e(a,b));while(true){const n=c.at(-1),L=G.get(n);if(L.length!==2||n===c[0])break;const m=L[0]===c.at(-2)?L[1]:L[0];if(used.has(e(n,m)))break;used.add(e(n,m));c.push(m);}return c;};
    for(const [n,L] of G)if(L.length!==2)for(const m of L)if(!used.has(e(n,m)))out.push(go(n,m));for(const [n,L] of G)for(const m of L)if(!used.has(e(n,m)))out.push(go(n,m));return out;};
  const strokes=(keep)=>{let C=chains(build(keep));
    // At a junction the pen carries on along whichever two strokes run straightest into each other.
    const lenU=(c)=>c.length/U;
    const ends=()=>{const m=new Map();C.forEach((c,i)=>{if(c[0]===c.at(-1))return;[[c[0],0],[c.at(-1),1]].forEach(([n,s])=>(m.get(n)||m.set(n,[]).get(n)).push([i,s]));});return m;};
    const dir=(c,s)=>{const q=s?[...c].reverse():c,a=xy(q[Math.min(4,q.length-1)]),b=xy(q[Math.min(60,q.length-1)]);const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
    const join=()=>{for(let again=true;again;){again=false;for(const [,L] of ends()){if(L.length<2)continue;let best=null;for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){if(L[a][0]===L[b][0])continue;const p=dir(C[L[a][0]],L[a][1]),q=dir(C[L[b][0]],L[b][1]),d=p[0]*q[0]+p[1]*q[1];if(!best||d<best[0])best=[d,L[a],L[b]];}
      if(best&&(best[0]<-0.45||L.length===2)){const [,[i,si],[j,sj]]=best,a=si?C[i]:[...C[i]].reverse(),b=sj?[...C[j]].reverse():C[j];C=C.filter((_,n)=>n!==i&&n!==j);C.push([...a,...b.slice(1)]);again=true;break;}}}};
    join();for(const small of [0.25,0.6]){const m=ends();C=C.filter(c=>c[0]===c.at(-1)?lenU(c)>1.2:lenU(c)>small||(m.get(c[0]).length>1&&m.get(c.at(-1)).length>1));join();}
    const near=0.42,out=[];
    // Two lines closer together than the pen is wide are one line: the longer keeps its way, the other stops where they meet.
    for(const g of C.map(c=>{const closed=c[0]===c.at(-1),p=(closed?c.slice(0,-1):c).map(xy),g=gauss(p,soft*U,closed);if(closed)g.push(g[0]);return g;}).sort((a,b)=>b.length-a.length)){
      const bin=new Set();for(const o of out)for(const [x,y] of o)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)bin.add(Math.round(x/near)+a+'_'+(Math.round(y/near)+b));
      const pts=out.flat(),hit=([x,y])=>bin.has(Math.round(x/near)+'_'+Math.round(y/near))&&pts.some(q=>Math.abs(q[0]-x)<near&&Math.hypot(q[0]-x,q[1]-y)<near);
      const h=g.map(hit),run=[];let from=0;const pad=Math.round(U*0.5);
      for(let i=0;i<=g.length;i++)if(i===g.length||h[i]){let j=i;while(j<g.length&&h[j])j++;if(i===g.length||j-i>U*1.3){run.push([from,i===g.length?i:Math.min(g.length,i+pad>j?j:i+Math.min(pad,j-i))]);from=Math.max(i,j-pad);}i=j;if(j>=g.length){if(run.length===0||run.at(-1)[0]!==from)if(g.length-from>U*1.3+pad||!run.length)run.push([from,g.length]);break;}}
      for(const [a,b] of run)if(b-a>U*0.45)out.push(g.slice(a,b));}
    // Ends that nearly meet and point at each other are one stroke the pen never lifted from.
    const tail=(g,e)=>{const q=e?g:[...g].reverse(),a=q.at(-1),b=q[Math.max(0,q.length-1-Math.round(U*0.8))],l=Math.hypot(a[0]-b[0],a[1]-b[1])||1;return [a,[(a[0]-b[0])/l,(a[1]-b[1])/l]];};
    for(let again=true;again;){again=false;let best=null;for(let i=0;i<out.length;i++)for(let j=i+1;j<out.length;j++)for(const e of [0,1])for(const f of [0,1]){const [a,u]=tail(out[i],e),[b,v]=tail(out[j],f),d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d>1.5||u[0]*v[0]+u[1]*v[1]>-0.6)continue;if(d>0.25&&((b[0]-a[0])*u[0]+(b[1]-a[1])*u[1])/d<0.55)continue;if(!best||d<best[0])best=[d,i,j,e,f];}
      if(best){const [,i,j,e,f]=best,a=e?out[i]:[...out[i]].reverse(),b=f?[...out[j]].reverse():out[j],keep=out.filter((_,n)=>n!==i&&n!==j),bridge=[a.at(-1),b[0]],n=Math.max(1,Math.round(best[0]*U));const mid=Array.from({length:n},(_,k)=>[0,1].map(c=>bridge[0][c]+(bridge[1][c]-bridge[0][c])*(k+1)/(n+1)));out.length=0;out.push(...keep,gauss([...a,...mid,...b],soft*U*0.7,false));again=true;}}
    return out.map(g=>settle(g,0.035,2.2)).filter(c=>along(c)>least);};
  const fills=(mask)=>{const G=build((k,q)=>mask[k]!==mask[q]);let C=chains(G);
    // Pixels that touch only at a corner break an outline in two: tie the ends together again.
    for(let i;(i=C.findIndex(c=>c[0]!==c.at(-1)))>=0;){const a=C[i],j=C.findIndex((c,n)=>n!==i&&c[0]!==c.at(-1)&&(c[0]===a.at(-1)||c.at(-1)===a.at(-1)));if(j<0){C.splice(i,1);continue;}const b=C[j][0]===a.at(-1)?C[j]:[...C[j]].reverse();C=C.filter((_,n)=>n!==i&&n!==j);C.push([...a,...b.slice(1)]);}
    const loops=C.filter(c=>c.length>U*3).map(c=>{const p=gauss(c.slice(0,-1).map(xy),soft*U,true);return settle([...p,p[0]],0.05,3).slice(0,-1);});
    const area=(p)=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2,inside=([x,y],p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c;};
    const L=loops.map(p=>({p,in:loops.filter(q=>q!==p&&inside(p[0],q)).length}));
    return L.filter(l=>l.in%2===0).map(({p})=>{let out=area(p)>0?p:[...p].reverse();for(const h of L.filter(l=>l.in%2===1&&inside(l.p[0],p))){const q=area(h.p)<0?h.p:[...h.p].reverse();let b=[1e9];out.forEach((a,i)=>q.forEach((c,j)=>{const d=Math.hypot(a[0]-c[0],a[1]-c[1]);if(d<b[0])b=[d,i,j];}));out=[...out.slice(0,b[1]+1),...q.slice(b[2]),...q.slice(0,b[2]+1),...out.slice(b[1])];}return out;});};
  // Everything turned about the wrist so the wrist sits at the origin.
  const mv=(l)=>l.map(p=>p.map(([x,y])=>[+(x-O[0]).toFixed(2),+(y-O[1]).toFixed(2)]));
  const at=(v)=>{const q=ap(M,v);return [q[0]*SCALE-O[0],q[1]*SCALE-O[1]].map(n=>+n.toFixed(2));};
  const nails=[[3,1],[8,2],[13,3],[18,4],[23,5]].flatMap(([d,p])=>{const big=p===1?1.25:1,ring=[[0.0042,-0.003],[0.0047,-0.010],[0.003,-0.0145],[0,-0.0158],[-0.003,-0.0145],[-0.0047,-0.010],[-0.0042,-0.003]].map(([x,q])=>[x*big,p===1?0.0088-Math.abs(x)*0.55:0.0074-Math.abs(x)*0.55,q*big-0.001]).map(v=>ap(hand.J[d],v)),n=[4,5].map(i=>hand.J[d][i]),up=M[2]*n[0]+M[6]*n[1]+M[10]*hand.J[d][6];
    if(up<0.35||!shown.includes(p))return [];const mid=ap(M,ap(hand.J[d],[0,0.006,-0.009])),k=Math.round(o.oy+mid[1]*PPM)*W+Math.round(o.ox+mid[0]*PPM);return id[k]===p&&Math.abs(Z(k)-mid[2]*PPM)<0.008*PPM?[{part:p,front:F[k],line:ring.map(at)}]:[];});
  const own=(k,q)=>Math.max(F[k],F[q]),cutLine=(k,q)=>edge&&inHand[k]&&inHand[q]&&F[k]!==F[q]&&edge({x:((k%W)-o.ox)/U-O[0],g:own(k,q),joints:[jn[k],jn[q]]});
  const piece=(g,mask)=>({fill:mv(fills(mask)),lines:mv(strokes((k,q,d)=>own(k,q)===g&&!(quiet&&quiet(jn[k],jn[q],g))&&(inkAt(k,q,d)||cutLine(k,q)))),nails:nails.filter(n=>n.front===g).map(n=>n.line)});
  const back=piece(0,inHand),A2=[-A[1],A[0]];
  // The two lines that run out over the wrist, turned to start there: the arm is drawn on into them.
  const outs=[];back.lines.forEach((l,i)=>{for(const e of [0,1]){const p=e?l.at(-1):l[0];if(Math.abs(p[0]*A[0]+p[1]*A[1])<1.3)outs.push([p[0]*A2[0]+p[1]*A2[1],i,e]);}});outs.sort((a,b)=>a[0]-b[0]);
  if(outs.length<2)throw new Error('no wrist');const ends=[outs[0],outs.at(-1)];for(const [,i,e] of ends)if(e)back.lines[i].reverse();
  const groups=front||thing?[...new Set(F)].filter(Boolean).sort():[];
  const wrist=ends.map(e=>e[1]),pieces=groups.map(g=>piece(g,F.map(v=>v===g?1:0)));
  // Where a wrist line runs straight on into a piece in front, the pen does not lift: that stroke waits and is drawn whole.
  const on=wrist.map((w,n)=>{if(n!==onto)return null;const end=back.lines[w].at(-1);if(thing&&end[0]>ap(M,thing.at)[0]*SCALE-O[0])return null;for(const [i,q] of pieces.slice(0,1).entries())for(const [j,l] of q.lines.entries())for(const e of [0,1]){const c=e?l.at(-1):l[0];if(Math.hypot(c[0]-end[0],c[1]-end[1])<2.4){if(e)l.reverse();return [i,j];}}return null;});
  return {...back,wrist,on,front:pieces,at,J:hand.J};
}
