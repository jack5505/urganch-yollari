// usage: node proc.mjs in.gltf out.glb ratio
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld,simplify,join,prune,dedup,meshopt,transformMesh,getBounds,normals} from '@gltf-transform/functions';
import {MeshoptSimplifier,MeshoptEncoder} from 'meshoptimizer';
const [,,inp,out,ratioS,errS,noSeats]=process.argv;const ratio=+ratioS||0.1,err=+errS||0.002;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const doc=await io.read(inp);const root=doc.getRoot();const scene=root.listScenes()[0];
const meshNodes=[];root.listNodes().forEach(n=>{if(n.getMesh())meshNodes.push(n)});
const keepWheel={'roda.001':'w_a','roda.004':'w_b','roda.008':'w_c','roda.012':'w_d'};
const drop=/^(painel|pedais|steering|interior_interior|interior_1|lamp_02|Fender_l75)/;
const groups={};const tailMat=doc.createMaterial('TAIL_LENS');const dropAlso=/^(lanterna1_escape)/;const grp=k=>groups[k]||(groups[k]=doc.createNode(k));
for(const n of meshNodes){
  const name=n.getName();const pre=name.split('_')[0];
  let g=null;
  if(/^roda\.\d+$/.test(pre)){g=keepWheel[pre]||null;}
  else if(drop.test(name)){g=null}
  else g=/^bancos/.test(name)?(noSeats?null:'seats'):'body';
  if(g&&dropAlso.test(name))g=null;
  if(!g){n.dispose();continue}
  // bake world transform into the geometry (clone mesh if shared)
  const M=n.getWorldMatrix();let mesh=n.getMesh();
  if(mesh.listParents().filter(p=>p.propertyType==='Node').length>1){mesh=mesh.clone();n.setMesh(mesh)}
  transformMesh(mesh,M);
  if(/^(lanterna_glass|lanternaa)/.test(name))for(const p of mesh.listPrimitives())p.setMaterial(tailMat);
  const nn=doc.createNode(name).setMesh(mesh);grp(g).addChild(nn);n.setMesh(null);
}
// replace scene contents with the groups
for(const c of scene.listChildren())scene.removeChild(c);
for(const k in groups)scene.addChild(groups[k]);
await doc.transform(prune(),dedup(),join({keepNamed:false}),weld({tolerance:0.0005}),
  simplify({simplifier:MeshoptSimplifier,ratio,error:err,lockBorder:false}),normals({overwrite:true}),weld({tolerance:0.0001}),prune());
// report
let tot=0;for(const k in groups){let t=0;groups[k].traverse(x=>{const m=x.getMesh();if(m)for(const p of m.listPrimitives()){t+=(p.getIndices()?p.getIndices().getCount():p.getAttribute('POSITION').getCount())/3}});tot+=t;console.log(k,Math.round(t),'prims',(()=>{let c=0;groups[k].traverse(x=>{const m=x.getMesh();if(m)c+=m.listPrimitives().length});return c})())}
console.log('total',Math.round(tot));
await doc.transform(meshopt({encoder:MeshoptEncoder,level:'high'}));
await io.write(out,doc);
