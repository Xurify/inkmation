// Pose the open hand model by its joints, look at it from any side, get depth and part maps.
import fs from 'node:fs';import zlib from 'node:zlib';
const b=fs.readFileSync(new URL('./model/right.glb',import.meta.url)),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n);
const acc=(i)=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],N={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],T={5121:['readUInt8',1],5123:['readUInt16LE',2],5125:['readUInt32LE',4],5126:['readFloatLE',4]}[a.componentType],st=v.byteStride||N*T[1],o=(v.byteOffset||0)+(a.byteOffset||0);return Array.from({length:a.count},(_,k)=>Array.from({length:N},(_,c)=>bin[T[0]](o+k*st+c*T[1])));};
const P=j.meshes[0].primitives[0],pos=acc(P.attributes.POSITION),wt=acc(P.attributes.WEIGHTS_0),jt=acc(P.attributes.JOINTS_0),idx=acc(P.indices).map(x=>x[0]),ibm=acc(j.skins[0].inverseBindMatrices);
// column-major 4x4
export const mul=(a,b)=>{const r=Array(16).fill(0);for(let c=0;c<4;c++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)r[c*4+i]+=a[k*4+i]*b[c*4+k];return r;};
const trs=(t=[0,0,0],[x,y,z,w]=[0,0,0,1])=>[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0,2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0,2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0,...t,1];
const inv=(m)=>{const r=[m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0,0,0,0,1],t=[m[12],m[13],m[14]];for(let i=0;i<3;i++)r[12+i]=-(r[i]*t[0]+r[4+i]*t[1]+r[8+i]*t[2]);return r;};
const D=Math.PI/180;export const rot=(ax,d)=>{const s=Math.sin(d*D/2),q=[0,0,0,Math.cos(d*D/2)];q['xyz'.indexOf(ax)]=s;return trs([0,0,0],q);};
export const ap=(m,[x,y,z])=>[0,1,2].map(i=>m[i]*x+m[4+i]*y+m[8+i]*z+m[12+i]);
const joints=j.skins[0].joints,W0=j.nodes.slice(0,25).map(x=>trs(x.translation,x.rotation));
const par=[-1,0,1,2,3,0,5,6,7,8,0,10,11,12,13,0,15,16,17,18,0,20,21,22,23];
export const partOf=(i)=>i<=0?0:i<=1?0:i<=4?1:[5,10,15,20].includes(i)?0:Math.floor((i-5)/5)+2;
/** pose: {joint number: [flex, spread, twist]} in degrees */
export function posed(pose={},quick){
  const W=[];for(let i=0;i<25;i++){const L=par[i]<0?W0[i]:mul(inv(W0[par[i]]),W0[i]);const [f=0,s=0,t=0]=pose[i]||[];W[i]=mul(par[i]<0?L:mul(W[par[i]],L),mul(rot('y',s),mul(rot('x',-f),rot('z',t))));}
  if(quick){const h=inv(W0[0]);return {J:W.map(w=>mul(h,w))};}
  const S=W.map((w,i)=>mul(w,ibm[i]));
  // Skin in the wrist's own frame: x across, y towards the back of the hand, -z towards the fingers.
  const home=inv(W0[0]);const V=pos.map((p,k)=>{const r=[0,0,0];jt[k].forEach((q,c)=>{const w=wt[k][c];if(!w)return;const a=ap(S[q],p);r[0]+=w*a[0];r[1]+=w*a[1];r[2]+=w*a[2];});return ap(home,r);});
  return {V,J:W.map(w=>mul(home,w))};
}
export const main=wt.map((w,k)=>jt[k][w.indexOf(Math.max(...w))]);
/** view: matrix from wrist frame to screen (x right, y down, z towards us). Fingers point right. */
export const BASE=[0,0,1,0, 0,0,0,0, 0,0,0,0, 0,0,0,1];
export function view({turn=0,tilt=0,spin=0}={}){
  // start: palm away, back of hand to us, fingers right: -z -> +x, y -> +z, x -> +y or -y (right hand: thumb is at -x)
  const start=[0,-1*-1,0,0, 0,0,1,0, -1,0,0,0, 0,0,0,1];
  return mul(rot('z',spin),mul(rot('y',tilt),mul(rot('x',turn),start)));
}
export function render({V},M,{W=900,H=640,ppm=4200,ox=170,oy=320,only,more=[]}={}){
  const z=new Float32Array(W*H).fill(-1e9),id=new Int8Array(W*H).fill(-1),jn=new Int8Array(W*H).fill(-1),sh=new Float32Array(W*H);
  const Q=V.map(v=>{const a=ap(M,v);return [ox+a[0]*ppm,oy+a[1]*ppm,a[2]*ppm];});
  if(V.length)for(let t=0;t<idx.length;t+=3){const I=[idx[t],idx[t+1],idx[t+2]],[A,B,C]=I.map(i=>Q[i]);
    const ps=I.map(i=>partOf(main[i])),pt=ps[1]===ps[2]?ps[1]:ps[0];if(only&&!only.includes(pt))continue;
    const ar=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(Math.abs(ar)<1e-6)continue;
    const u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],nn=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],nl=Math.abs(nn[2])/Math.hypot(...nn);
    const x0=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0]))),x1=Math.min(W-1,Math.ceil(Math.max(A[0],B[0],C[0]))),y0=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1]))),y1=Math.min(H-1,Math.ceil(Math.max(A[1],B[1],C[1])));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const w1=((x-A[0])*(C[1]-A[1])-(y-A[1])*(C[0]-A[0]))/ar,w2=((B[0]-A[0])*(y-A[1])-(B[1]-A[1])*(x-A[0]))/ar,w0=1-w1-w2;if(w0<-1e-4||w1<-1e-4||w2<-1e-4)continue;const d=w0*A[2]+w1*B[2]+w2*C[2],k=y*W+x;if(d>z[k]){z[k]=d;id[k]=pt;sh[k]=nl;const m=[w0,w1,w2];jn[k]=main[I[m.indexOf(Math.max(...m))]];}}}
  // Whatever the hand holds, and the arm it is on: other solids in the same space, so each hides what is behind it.
  for(const {V:mv,T,part}of more){const q=mv.map(v=>{const a=ap(M,v);return [ox+a[0]*ppm,oy+a[1]*ppm,a[2]*ppm];});
    for(let t=0;t<T.length;t+=3){const A=q[T[t]],B=q[T[t+1]],C=q[T[t+2]],ar=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(Math.abs(ar)<1e-6)continue;
      const u=B.map((v,i)=>v-A[i]),v=C.map((w,i)=>w-A[i]),nn=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],ar],nl=Math.abs(ar)/Math.hypot(...nn);
      const y1=Math.min(H-1,Math.max(A[1],B[1],C[1])),x1=Math.min(W-1,Math.max(A[0],B[0],C[0]));
      for(let y=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1])));y<=y1;y++)for(let x=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0])));x<=x1;x++){const w1=((x-A[0])*(C[1]-A[1])-(y-A[1])*(C[0]-A[0]))/ar,w2=((B[0]-A[0])*(y-A[1])-(B[1]-A[1])*(x-A[0]))/ar,w0=1-w1-w2;if(w0<-1e-4||w1<-1e-4||w2<-1e-4)continue;const d=w0*A[2]+w1*B[2]+w2*C[2],k=y*W+x;if(d>z[k]){z[k]=d;id[k]=part;sh[k]=nl;jn[k]=0;}}}}
  return {W,H,z,id,jn,sh,Q,ppm,ox,oy};
}
export function png(file,W,H,rgb){const crcT=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;}),crc=(b)=>{let c=0xffffffff;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;},ch=(t,d)=>{const h=Buffer.alloc(4);h.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]),e=Buffer.alloc(4);e.writeUInt32BE(crc(td));return Buffer.concat([h,td,e]);};
  const raw=Buffer.alloc((W*3+1)*H);for(let y=0;y<H;y++)for(let x=0;x<W*3;x++)raw[y*(W*3+1)+1+x]=rgb[y*W*3+x];const I=Buffer.alloc(13);I.writeUInt32BE(W,0);I.writeUInt32BE(H,4);I[8]=8;I[9]=2;fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',I),ch('IDAT',zlib.deflateSync(raw)),ch('IEND',Buffer.alloc(0))]));}
/** Where a pen would draw: the outline, one part in front of another, two fingers touching. */
export function inked(r,step=14){const {W,H,z,id}=r,e=new Uint8Array(W*H);for(let y=0;y<H-1;y++)for(let x=0;x<W-1;x++){const k=y*W+x;for(const q of [k+1,k+W]){if(id[k]<0&&id[q]<0)continue;const gap=Math.abs(z[k]-z[q])>step,two=id[k]!==id[q]&&id[k]>0&&id[q]>0;if(gap||two)e[k]=1;}}return e;}
export function sheet(file,rs,cols=3,s=1){const {W,H}=rs[0],rows=Math.ceil(rs.length/cols),TW=W*cols,TH=H*rows,o=new Uint8Array(TW*TH*3).fill(250);const C=[[238,214,190],[250,190,170],[200,225,190],[190,210,240],[240,225,160],[220,195,235],[224,176,96]];
  rs.forEach((r,n)=>{const e=inked(r),X=(n%cols)*W,Y=Math.floor(n/cols)*H;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,q=((Y+y)*TW+X+x)*3;if(r.id[k]>=0)for(let c=0;c<3;c++)o[q+c]=C[r.id[k]][c]*(0.55+0.45*r.sh[k]);if(e[k]||(x&&e[k-1])||(y&&e[k-W]))o[q]=o[q+1]=o[q+2]=20;}});png(file,TW,TH,o);}
