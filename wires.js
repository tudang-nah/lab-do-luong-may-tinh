// Đi dây vuông góc trên panel: tìm đường A* trên lưới 5 đơn vị, tránh chữ, khối và lỗ cắm khác.
// Vào: nối [[từ, đến], ...], J = tọa độ lỗ cắm, OB = các khung chữ nhật cần tránh. Ra: { đường, chỗ đặt số }.
const Wires=(()=>{
const S=5,NX=181,NY=129,N=NX*NY,DX=[1,-1,0,0],DY=[0,0,1,-1];
function rect(x,y,w,h,p,f){for(let i=Math.max(0,Math.floor((x-p)/S)+1);i<=Math.min(NX-1,Math.floor((x+w+p)/S));i++)for(let j=Math.max(0,Math.floor((y-p)/S)+1);j<=Math.min(NY-1,Math.floor((y+h+p)/S));j++)f(j*NX+i)}
// hàng đợi ưu tiên
function Heap(){const a=[];return{size:()=>a.length,push(k,v){let i=a.push([k,v])-1;while(i){const p=(i-1)>>1;if(a[p][0]<=a[i][0])break;[a[p],a[i]]=[a[i],a[p]];i=p}},pop(){const r=a[0],l=a.pop();if(a.length){a[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1][0]<a[c][0])c++;if(a[i][0]<=a[c][0])break;[a[c],a[i]]=[a[i],a[c]];i=c}}return r}}}
function one(A,B,block,uh,uv){
 const free=new Set(),s=Math.round(A[1]/S)*NX+Math.round(A[0]/S),t=Math.round(B[1]/S)*NX+Math.round(B[0]/S),tx=t%NX,ty=(t/NX)|0;
 for(const q of[A,B])rect(q[0]-12,q[1]-12,24,24,2,c=>free.add(c));
 const D=new Float64Array(N*5).fill(1e9),P=new Int32Array(N*5).fill(-1),H=Heap();D[s*5+4]=0;H.push(0,s*5+4);let end=-1;
 while(H.size()){const[f,id]=H.pop(),c=(id/5)|0,d=id%5,co=D[id],x=c%NX,y=(c/NX)|0;if(f>co+Math.abs(x-tx)+Math.abs(y-ty)+1e-6)continue;if(c===t){end=id;break}
  for(let e=0;e<4;e++){if(d<4&&(d^1)===e)continue;const X=x+DX[e],Y=y+DY[e];if(X<1||X>=NX-1||Y<9||Y>=NY-1)continue;const v=Y*NX+X;if(block[v]&&!free.has(v))continue;
   const a=e<2?uh:uv,b=e<2?uv:uh,sd=e<2?NX:1;let k=1+(d<4&&d!==e?8:0);if(a[v])k+=60;else if(b[v])k+=5;if(a[v+sd])k+=12;if(a[v-sd])k+=12;
   const n=v*5+e,nc=co+k;if(nc<D[n]){D[n]=nc;P[n]=id;H.push(nc+Math.abs(X-tx)+Math.abs(Y-ty),n)}}}
 if(end<0)return null;const p=[];for(let q=end;q>=0;q=P[q])p.push((q/5)|0);p.reverse();
 for(let i=1;i<p.length;i++){const u=Math.abs(p[i]-p[i-1])===1?uh:uv;u[p[i]]=u[p[i-1]]=1}
 const c=p.filter((q,i)=>!i||i===p.length-1||p[i+1]-q!==q-p[i-1]).map(q=>[q%NX*S,((q/NX)|0)*S]);
 const n=c.length;if(n>2){if(c[0][1]===c[1][1])c[1][1]=A[1];else c[1][0]=A[0];if(c[n-1][1]===c[n-2][1])c[n-2][1]=B[1];else c[n-2][0]=B[0]}
 c[0]=[...A];c[n-1]=[...B];return c}
const line=p=>{let s=`M${p[0]}`;for(let k=1;k<p.length-1;k++){const a=p[k-1],b=p[k],c=p[k+1],L=(u,v)=>Math.abs(u[0]-v[0])+Math.abs(u[1]-v[1]),r=Math.min(6,L(a,b)/2,L(c,b)/2),u=z=>[b[0]+Math.sign(z[0]-b[0])*r,b[1]+Math.sign(z[1]-b[1])*r];s+=`L${u(a)}Q${b} ${u(c)}`}return s+`L${p[p.length-1]}`};
function run(W,J,OB){
 const block=new Uint8Array(N),uh=new Uint8Array(N),uv=new Uint8Array(N),res=[];
 OB.forEach(r=>rect(...r,3,c=>block[c]=1));rect(0,0,900,40,0,c=>block[c]=1);for(const k in J)rect(J[k][0]-12,J[k][1]-12,24,24,2,c=>block[c]=1);
 const len=([a,b])=>Math.abs(J[a][0]-J[b][0])+Math.abs(J[a][1]-J[b][1]);
 W.map((w,i)=>i).sort((i,j)=>len(W[i])-len(W[j])).forEach(i=>{const[a,b]=W[i];res[i]=one(J[a],J[b],block,uh,uv)||[J[a],J[b]]});
 // chỗ đặt số: điểm cách xa dây khác, chữ và lỗ cắm nhất
 const seg=[];res.forEach((p,i)=>p.slice(1).forEach((q,k)=>seg.push([i,p[k],q])));const tg=[];
 const ds=(x,y,p,q)=>Math.max(Math.min(p[0],q[0])-x,x-Math.max(p[0],q[0]),Math.min(p[1],q[1])-y,y-Math.max(p[1],q[1]),0);
 return res.map((p,i)=>{let bs=[-1e9];for(let k=1;k<p.length;k++){const a=p[k-1],b=p[k],L=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);for(let z=5;z<L;z+=5){const x=a[0]+(b[0]-a[0])*z/L,y=a[1]+(b[1]-a[1])*z/L;let d=14;
  for(const[j,u,v]of seg)if(j!==i)d=Math.min(d,ds(x,y,u,v));for(const r of OB)d=Math.min(d,Math.max(r[0]-x,x-r[0]-r[2],r[1]-y,y-r[1]-r[3]));for(const q in J)d=Math.min(d,Math.max(Math.abs(x-J[q][0]),Math.abs(y-J[q][1]))-12);for(const u of tg)d=Math.min(d,Math.max(Math.abs(x-u[0]),Math.abs(y-u[1]))-9);
  const sc=d+Math.min(L,60)/60;if(sc>bs[0])bs=[sc,x,y,d]}}
  const m=bs.length>1?[bs[1],bs[2],bs[3]]:[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2,0];tg.push(m);return{p,d:line(p),n:m}})}
return{run}})();
