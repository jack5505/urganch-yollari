// ---- shaped lamps / grilles projected onto the car body ----
// A decal is an outline drawn in a reference plane (front view, rear view or side view, metres).
// Each outline vertex (plus rings towards the centroid) is shot as a ray along `dir` onto the
// painted body; hits become a thin shell lifted off the paint. That lets headlights sweep around
// corners and up onto the wings the way real ones do, which plain bands on the body can't.
const honeyTex=canvasTex(64,64,x=>{x.fillStyle='#0b0c0d';x.fillRect(0,0,64,64);x.strokeStyle='#3a3d40';x.lineWidth=3;
  const h=(cx,cy)=>{x.beginPath();for(let k=0;k<6;k++){const a=Math.PI/3*k+Math.PI/6;x.lineTo(cx+Math.cos(a)*9,cy+Math.sin(a)*9)}x.closePath();x.stroke()};
  for(let j=-1;j<5;j++)for(let i=-1;i<5;i++)h(i*16+(j%2?8:0),j*14)});
honeyTex.wrapS=honeyTex.wrapT=THREE.RepeatWrapping;
CM.grille=stdM({color:0xffffff,map:honeyTex,metalness:0.4,roughness:0.55});
CM.lens=stdM({color:0x0e1216,metalness:0.95,roughness:0.04,emissive:0xfff2d2,emissiveIntensity:0.04},true); // headlight glass (shares night glow via CM.head)
function chaikin(p,n){for(let k=0;k<n;k++){const q=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];q.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75])}p=q}return p}
function circ(cx,cy,rx,ry,n){const p=[];n=n||20;for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*(ry||rx)])}return p}
function rectP(x0,y0,x1,y1){return[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]}
// shrink an outline towards its centroid (for a lens inside a chrome surround)
function insetP(p,d){let cx=0,cy=0;for(const q of p){cx+=q[0];cy+=q[1]}cx/=p.length;cy/=p.length;
  return p.map(q=>{const dx=q[0]-cx,dy=q[1]-cy,l=Math.hypot(dx,dy)||1;return[q[0]-dx/l*d,q[1]-dy/l*d]})}

function buildDecals(sp,B,hz,W){
  // triangle soup of the painted body
  let n=0;for(const g of B.paint)n+=g.attributes.position.count;
  const TP=new Float32Array(n*3),TN=new Float32Array(n*3);let o=0;
  for(const g of B.paint){TP.set(g.attributes.position.array,o*3);TN.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count}
  const nt=n/3;
  const hw=W/2;
  for(const dc of sp.look.decals){
    const sides=dc.sym===false?[1]:[1,-1];
    for(const sg of sides){
      let d=dc.dir||(dc.ref==='r'?[0,0,1]:dc.ref==='s'?[-1,0,0]:[0,0,-1]);d=[d[0]*sg,d[1],d[2]];const dl=Math.hypot(...d);d=d.map(v=>v/dl);
      // outline -> 3D point on the reference plane
      const P0=(u,v)=>dc.ref==='s'?[sg*hw,v,u]:[sg*u,v,dc.ref==='r'?-hz:hz];
      let pts=chaikin(dc.p,dc.sm==null?2:dc.sm);
      // basis perpendicular to d for 2D prefiltering
      const up=Math.abs(d[1])>0.9?[1,0,0]:[0,1,0];let e1=[up[1]*d[2]-up[2]*d[1],up[2]*d[0]-up[0]*d[2],up[0]*d[1]-up[1]*d[0]];const l1=Math.hypot(...e1);e1=e1.map(v=>v/l1);
      const e2=[d[1]*e1[2]-d[2]*e1[1],d[2]*e1[0]-d[0]*e1[2],d[0]*e1[1]-d[1]*e1[0]];
      const pr=(x,y,z)=>[x*e1[0]+y*e1[1]+z*e1[2],x*e2[0]+y*e2[1]+z*e2[2]];
      const R=dc.rings||5,cx=pts.reduce((a,q)=>a+q[0],0)/pts.length,cy=pts.reduce((a,q)=>a+q[1],0)/pts.length;
      const grid=[];for(let r=0;r<=R;r++){const t=r/R;grid.push(pts.map(q=>[cx+(q[0]-cx)*t,cy+(q[1]-cy)*t]))}
      // candidate triangles: 2D bbox overlap with the decal footprint
      let bx0=1e9,bx1=-1e9,by0=1e9,by1=-1e9;for(const q of pts){const a=pr(...P0(q[0],q[1]));bx0=Math.min(bx0,a[0]);bx1=Math.max(bx1,a[0]);by0=Math.min(by0,a[1]);by1=Math.max(by1,a[1])}
      const cand=[];
      for(let t=0;t<nt;t++){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let k=0;k<3;k++){const i=(t*3+k)*3,a=pr(TP[i],TP[i+1],TP[i+2]);if(a[0]<x0)x0=a[0];if(a[0]>x1)x1=a[0];if(a[1]<y0)y0=a[1];if(a[1]>y1)y1=a[1]}
        if(x1>=bx0-0.01&&x0<=bx1+0.01&&y1>=by0-0.01&&y0<=by1+0.01)cand.push(t)}
      const hit=(u,v)=>{const p=P0(u,v),O=[p[0]-d[0]*3,p[1]-d[1]*3,p[2]-d[2]*3];let best=1e9,bt=-1,bu=0,bv=0;
        for(const t of cand){const i=t*9,ax=TP[i],ay=TP[i+1],az=TP[i+2];const E1=[TP[i+3]-ax,TP[i+4]-ay,TP[i+5]-az],E2=[TP[i+6]-ax,TP[i+7]-ay,TP[i+8]-az];
          const pv=[d[1]*E2[2]-d[2]*E2[1],d[2]*E2[0]-d[0]*E2[2],d[0]*E2[1]-d[1]*E2[0]],det=E1[0]*pv[0]+E1[1]*pv[1]+E1[2]*pv[2];if(Math.abs(det)<1e-9)continue;
          const inv=1/det,tv=[O[0]-ax,O[1]-ay,O[2]-az],uu=(tv[0]*pv[0]+tv[1]*pv[1]+tv[2]*pv[2])*inv;if(uu<0||uu>1)continue;
          const qv=[tv[1]*E1[2]-tv[2]*E1[1],tv[2]*E1[0]-tv[0]*E1[2],tv[0]*E1[1]-tv[1]*E1[0]],vv=(d[0]*qv[0]+d[1]*qv[1]+d[2]*qv[2])*inv;if(vv<0||uu+vv>1)continue;
          const tt=(E2[0]*qv[0]+E2[1]*qv[1]+E2[2]*qv[2])*inv;if(tt>0&&tt<best){best=tt;bt=t;bu=uu;bv=vv}}
        if(bt<0)return null;const i=bt*9,w=1-bu-bv;let nx=TN[i]*w+TN[i+3]*bu+TN[i+6]*bv,ny=TN[i+1]*w+TN[i+4]*bu+TN[i+7]*bv,nz=TN[i+2]*w+TN[i+5]*bu+TN[i+8]*bv;
        const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;if(nx*d[0]+ny*d[1]+nz*d[2]>0){nx=-nx;ny=-ny;nz=-nz}
        const off=dc.off||0.006;return[O[0]+d[0]*best+nx*off,O[1]+d[1]*best+ny*off,O[2]+d[2]*best+nz*off,nx,ny,nz]};
      const V=grid.map(row=>row.map(q=>hit(q[0],q[1])));
      const pos=[],nor=[],uv=[],S=dc.uvS||6;
      const push=(r,i)=>{const h=V[r][i],q=grid[r][i];pos.push(h[0],h[1],h[2]);nor.push(h[3],h[4],h[5]);uv.push(q[0]*S*sg,q[1]*S)};
      const tri=(a,b,c)=>{const A=V[a[0]][a[1]],Bv=V[b[0]][b[1]],C=V[c[0]][c[1]];if(!A||!Bv||!C)return;
        const ux=Bv[0]-A[0],uy=Bv[1]-A[1],uz=Bv[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2];const fx=uy*vz-uz*vy,fy=uz*vx-ux*vz,fz=ux*vy-uy*vx;
        if(fx*A[3]+fy*A[4]+fz*A[5]<0){push(...a);push(...c);push(...b)}else{push(...a);push(...b);push(...c)}};
      const N=pts.length;
      for(let r=0;r<R;r++)for(let i=0;i<N;i++){const j=(i+1)%N;tri([r,i],[r+1,i],[r+1,j]);tri([r,i],[r+1,j],[r,j])}
      if(!pos.length)continue;
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      (B[dc.m]=B[dc.m]||[]).push(g);
    }
  }
}
// helper: a lamp = chrome/black surround + lens + optional inner pieces, all sharing one outline
function lampSet(ref,dir,outline,lensMat,surround,extra){
  const L=[{ref,dir,p:outline,m:surround||'trim',off:0.005,sm:1},{ref,dir,p:insetP(outline,0.014),m:lensMat,off:0.008,sm:1}];
  for(const e of extra||[])L.push(Object.assign({ref,dir,off:0.011},e));return L;
}
