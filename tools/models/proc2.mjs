// usage: node proc2.mjs in.gltf out.glb ratio err cfg.json [noSeats]
// cfg: {wheelMats:[...], dropMats:[...], dropNodes:"regex", seatMats:[...]}
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld,simplify,simplifyPrimitive,join,prune,dedup,meshopt,transformMesh,getBounds,normals} from '@gltf-transform/functions';
import {MeshoptSimplifier,MeshoptEncoder} from 'meshoptimizer';
import fs from 'fs';
const [,,inp,out,ratioS,errS,cfgP,noSeats]=process.argv;const ratio=+ratioS,err=+errS;const cfg=JSON.parse(fs.readFileSync(cfgP));
await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const doc=await io.read(inp);const root=doc.getRoot();const scene=root.listScenes()[0];
// drop textures entirely: the game assigns its own materials by name
for(const t of root.listTextures())t.dispose();
const groups={};const grp=k=>groups[k]||(groups[k]=doc.createNode(k));
const dropN=cfg.dropNodes?new RegExp(cfg.dropNodes):null;
const meshNodes=root.listNodes().filter(n=>n.getMesh());
// bake everything first, split primitives into separate nodes by role
const pending=[];const renamed={};const nodeMats=Object.entries(cfg.nodeMats||{}).map(([r,m])=>[new RegExp(r),m]);
for(const n of meshNodes){
  if(dropN&&dropN.test(n.getName())){n.setMesh(null);continue}
  const M=n.getWorldMatrix();const src=n.getMesh();
  for(const p of src.listPrimitives()){
    const mn=p.getMaterial()?.getName()||'';
    if(cfg.dropMats.includes(mn))continue;
    if(noSeats&&cfg.seatMats.includes(mn))continue;
    const pc=p.clone();for(const [re,nm] of nodeMats)if(re.test(n.getName())){pc.setMaterial(renamed[nm]||(renamed[nm]=doc.createMaterial(nm)));break}
    const mesh=doc.createMesh(n.getName()).addPrimitive(pc);transformMesh(mesh,M);
    const kind=(cfg.wheelMats.includes(mn)||(cfg.wheelNodes&&new RegExp(cfg.wheelNodes).test(n.getName())))?'wheel':cfg.seatMats.includes(mn)?'seats':'body';
    pending.push({mesh,kind,name:n.getName()});
  }
  n.setMesh(null);
}
let zMin=1e9,zMax=-1e9,xMin=1e9,xMax=-1e9;for(const it of pending){if(it.kind!=='wheel')continue;const b=getBounds(doc.createNode('tmp').setMesh(it.mesh));zMin=Math.min(zMin,b.min[2]);zMax=Math.max(zMax,b.max[2]);xMin=Math.min(xMin,b.min[0]);xMax=Math.max(xMax,b.max[0])}const czMid=(zMin+zMax)/2,cxMid=(xMin+xMax)/2;
const corner=cfg.lenAxis==='x'?(x,z)=>'w_'+(z>czMid?(x>cxMid?'a':'b'):(x>cxMid?'c':'d')):(x,z)=>'w_'+(x>cxMid?(z>czMid?'a':'b'):(z>czMid?'c':'d'));
const extra=[];
for(const it of pending){if(it.kind!=='wheel')continue;
  const p=it.mesh.listPrimitives()[0],pos=p.getAttribute('POSITION');let idx=p.getIndices();
  const n=pos.getCount(),ia=idx?idx.getArray():Uint32Array.from({length:n},(_,i)=>i);
  const buckets={};const v=[0,0,0],a=[0,0,0];
  for(let t=0;t<ia.length;t+=3){let sx=0,sz=0;for(let k=0;k<3;k++){pos.getElement(ia[t+k],v);sx+=v[0];sz+=v[2]}
    const c=corner(sx/3,sz/3);(buckets[c]=buckets[c]||[]).push(ia[t],ia[t+1],ia[t+2])}
  const keys=Object.keys(buckets);if(keys.length<2){it.corner=keys[0];continue}
  it.skip=true;
  for(const c of keys){const q=p.clone();q.setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from(buckets[c])));
    extra.push({mesh:doc.createMesh(it.name+'_'+c).addPrimitive(q),kind:'wheel',name:it.name+'_'+c,corner:c})}
}
pending.push(...extra);
for(const it of pending){if(it.skip)continue;
  let g=it.kind;
  if(g==='wheel'){if(it.corner)g=it.corner;else{const b=getBounds(doc.createNode('tmp').setMesh(it.mesh));g=corner((b.min[0]+b.max[0])/2,(b.min[2]+b.max[2])/2)}}
  grp(g).addChild(doc.createNode(it.name).setMesh(it.mesh));
}
for(const c of scene.listChildren())scene.removeChild(c);
for(const k in groups)scene.addChild(groups[k]);
// keep only positions: uv/normal seams block welding and the game ignores textures (normals are rebuilt later)
for(const m of root.listMeshes())for(const p of m.listPrimitives())for(const sem of p.listSemantics())if(sem!=='POSITION')p.setAttribute(sem,null);
await doc.transform(prune(),dedup(),join({keepNamed:false}),weld({tolerance:0.0001}),
  simplify({simplifier:MeshoptSimplifier,ratio,error:err,lockBorder:false}),
  (d)=>{const wr=cfg.wheelRatio||0;if(!wr)return;for(const k in groups)if(k.startsWith('w_'))groups[k].traverse(x=>{const m=x.getMesh();if(m)for(const p of m.listPrimitives()){
      // rims are many loose pieces, so use sloppy (topology-ignoring) simplification
      const pos=p.getAttribute('POSITION'),ia=p.getIndices();if(!ia)continue;const P=new Float32Array(pos.getCount()*3),v=[0,0,0];for(let i=0;i<pos.getCount();i++){pos.getElement(i,v);P.set(v,i*3)}
      const I=Uint32Array.from(ia.getArray());const target=Math.max(3,Math.floor(I.length*wr/3)*3);
      const [out]=MeshoptSimplifier.simplifySloppy(I,P,3,null,target,cfg.wheelErr||0.01);if(out.length>=3)ia.setArray(Uint32Array.from(out))}})},
  normals({overwrite:true}),weld({tolerance:0.00001}),prune());
let tot=0;for(const k in groups){let t=0;groups[k].traverse(x=>{const m=x.getMesh();if(m)for(const p of m.listPrimitives())t+=(p.getIndices()?p.getIndices().getCount():p.getAttribute('POSITION').getCount())/3});tot+=t;console.log(k,Math.round(t))}
console.log('total',Math.round(tot));
await doc.transform(meshopt({encoder:MeshoptEncoder,level:'high'}));
await io.write(out,doc);
