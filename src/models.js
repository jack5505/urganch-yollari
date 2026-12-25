// ---------------- real 3D car models (glTF) ----------------
// Cars listed in MODEL_SRC are drawn from glTF files when they load; everything else (and the
// low graphics profile, or a failed download) keeps the procedural bodies. Files come pre-processed
// by the model pipeline: groups `body`, `seats`, `w_a`..`w_d` (one per wheel), geometry baked in
// car space, meshopt-compressed. Here each file is turned into shared per-role geometries once.
const MODEL_SRC={
  matiz:{hi:'models/matiz_hi.glb',lo:'models/matiz_lo.glb',flip:true,
    credit:'«Daewoo Matiz» — nyranarod, Sketchfab Standard',
    roles:{Car_Paint:'paint',black:'trim',Car_windshield_glass:'glass',Car_windshield_glass_rearlights:'tail',rear_light_glass:'tail',rear_lamp:'tail',rear_brake_light:'tail',
      rear_turn_signals:'amber',turn_signals:'amber',front_turn_signals:'amber',Chrome:'chrome',Car_antichrome:'chrome',mirrors:'chrome',material_15:'chrome',
      Material:'lens',body:'trim','body.7':'trim','chassis.001':'trim',material:'tail',Car_plastic_dark:'trim','Material.011':'trim',
      fail:'cabin',material_30:'cabin',material_32:'trim',Leather_base:'cabin',interior_carbon:'cabin',material_35:'trim',material_36:'trim'},
    wheelRoles:{wheelrim:'rim',tire:'tire',Brake_disck_coroded:'trim','Brake_disck_coroded.001':'trim','Brake_disck_coroded.002':'trim','Brake_disck_coroded.003':'trim',
      brake_disc1:'trim','brake_disc1.001':'trim','brake_disc1.002':'trim','brake_disc1.003':'trim'},
    plateF:0.36,plateR:0.62},
  lazur:{hi:'models/cobalt_hi.glb',lo:'models/cobalt_lo.glb',flip:true,
    credit:'«Chevrolet Cobalt LTZ 2014» — Q.SARDOR, CC-BY-4.0',
    // glTF material name -> role
    roles:{Realistic_Car_Paint:'paint',Car_windshield_glass:'glass',left_front_light:'lens',right_front_light:'lens',
      'right_rear_light.001':'tail',left_rear_light:'tail','escape.008':'chrome','roda.026':'rim','roda.043':'rim',
      'painel.1':'cabin','steering_ok.0':'cabin','bancos.4':'cabin','bump_front_ok.014':'trim',TAIL_LENS:'tail'},
    wheelRoles:{'bump_front_ok.014':'tire','escape.008':'trim'},
    plateF:0.42,plateR:0.78}, // plate heights (m) after scaling
  uchqun:{hi:'models/spark_hi.glb',lo:'models/spark_lo.glb',flip:false,
    credit:'«Chevrolet Spark» — Q.SARDOR, Sketchfab Standard',
    roles:{Chevrolet_Beat_2010_carpaint:'paint',Chevrolet_Beat_2010_black:'trim',Chevrolet_Beat_2010_interior:'cabin',
      Chevrolet_Beat_2010_redglass:'tail',Chevrolet_Beat_2010_orangeglass:'amber',Chevrolet_Beat_2010_glossymetal:'chrome',
      Chevrolet_Beat_2010_chrome:'chrome',Chevrolet_Beat_2010_greenglass:'glass',Chevrolet_Beat_2010_darkglass:'trim',
      Chevrolet_Beat_2010_clearglass:'clear',Chevrolet_Beat_2010_mirror:'chrome',HEAD_LENS:'lens'},
    wheelRoles:{Chevrolet_Beat_2010_rim:'rim',Chevrolet_Beat_2010_tire:'tire',Chevrolet_Beat_2010_brakedisk:'trim'},
    plateF:0.4,plateR:0.64},
  turon:{hi:'models/malibu13_hi.glb',lo:'models/malibu13_lo.glb',rotY:-Math.PI/2,
    credit:'«Chevrolet Malibu 2013» — Q.SARDOR, Sketchfab Standard',
    roles:{carpaint:'paint',black:'trim',chrome:'chrome',gold:'amber',clearglass:'clear',redglass:'tail',orangeglass:'amber',
      'Glass.001':'glass',windowglass:'glass',white:'glass',darkglass:'glass',HEAD_COVER:'clear',HEAD_LENS:'lens',
      AR3DMat_Procedural_Realistic_Mirror:'chrome',blue:'trim',green:'trim'},
    wheelRoles:{Tire:'tire',material_21:'rim',Wheel_Brake_Disk:'rim',brakedisk:'trim',black:'trim',chrome:'chrome'},
    plateF:0.42,plateR:0.62},
  bahodir:{hi:'models/g900_hi.glb',lo:'models/g900_lo.glb',flip:false,
    credit:'«Brabus G900 Rocket Edition» — Black Snow, CC-BY-4.0',
    roles:{"red_b": "accent", "door_red": "accent", "brabus_front_bumber_red": "accent", "G900_rocket_FB_red": "accent", "plastic3": "accent", "red_b.004": "accent", "material": "accent", "G900_rocket_urus_27__PAINT_2": "accent", "urus_27__PAINT_2": "accent", "vehicle_generic_smallspecmap__PAINT_2": "accent", "G900_rocket_red_int": "accent", "G-class_foglights": "accent", "Car_paint": "paint", "ExtWindows": "glass", "IntWindows": "glass", "IntWindows_tint": "glass", "IntWindows_front_tint": "glass", "G-class_glass.005": "glass", "G-class_glass": "clear", "lamp_alpha": "clear", "G-class_headlight": "lens", "G-class_lightled": "lens", "nlightsf20": "lens", "G-class_taillight_1": "tail", "G-class_chmsl": "tail", "AMG_silver": "chrome", "radiator_silver": "chrome", "material_31": "chrome", "exhausts_silver": "chrome", "Akrapovic": "chrome"},
    wheelRoles:{G900_rocket_wheel_color:'rim','Scene_-_Root.002':'tire',G900_rocket_carbon_wheel:'trim',G900_rocket_wheel_red:'accent','amdb11_caliper.002':'accent','amdb11_brake.002':'trim'},
    plateF:0.6,plateR:0.7},
  sardor:{hi:'models/malibu_hi.glb',lo:'models/malibu_lo.glb',flip:false,
    credit:'«2019 Chevrolet Malibu Premier» — Ddiaz Design, CC-BY-NC-SA-4.0',
    roles:{carpaint_mat:'paint',glass:'glass',glass_norm:'clear',chrome_mat:'chrome',chrome_light:'chrome',light_SQ:'lens',
      orange:'amber',yellow1:'amber',red_sq:'tail',red_metal:'tail',black_P:'trim',black_glass1:'trim',plastic_B:'trim',chassis1:'trim',manuf:'trim',
      cuero_Bei:'cabin',phong17:'cabin',tela:'cabin',seatb:'cabin'},
    wheelRoles:{tyre:'tire',material:'rim'},
    plateF:0.49,plateR:0.82},
};
const MODELS={};
CM.accent=stdM({color:0xc4141a,metalness:0.5,roughness:0.3},true); // red trim of the rocket edition
CM.clear=(()=>{const m=new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:0,roughness:0.02,clearcoat:1,transparent:true,opacity:0.12,depthWrite:false});if(envDay){m.envMap=envDay;m.envMapIntensity=1.2;m.userData.envI=1.2;envMats.push(m)}return m})();        // id -> {hi:prep, lo:prep}
const useModels=GFX.q!=='low';
function floatAttr(a){
  const n=a.count,k=a.itemSize,o=new Float32Array(n*k),arr=a.isInterleavedBufferAttribute?a.data.array:a.array;
  const sc=!a.normalized?1:arr instanceof Int16Array?1/32767:arr instanceof Int8Array?1/127:arr instanceof Uint16Array?1/65535:arr instanceof Uint8Array?1/255:1;
  for(let i=0;i<n;i++){o[i*k]=a.getX(i)*sc;if(k>1)o[i*k+1]=a.getY(i)*sc;if(k>2)o[i*k+2]=a.getZ(i)*sc;if(k>3)o[i*k+3]=a.getW(i)*sc}
  if(a.normalized&&sc!==1)for(let i=0;i<o.length;i++)if(o[i]<-1)o[i]=-1;
  return new THREE.BufferAttribute(o,k);
}
function plainGeo(src,mat){
  let g=new THREE.BufferGeometry();
  g.setAttribute('position',floatAttr(src.attributes.position));
  if(src.attributes.normal)g.setAttribute('normal',floatAttr(src.attributes.normal));
  if(src.index)g.setIndex(Array.from(src.index.array));
  g.applyMatrix4(mat);
  g=g.index?g.toNonIndexed():g;
  if(!g.attributes.normal)g.computeVertexNormals();
  g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  return g;
}
function prepModel(gltf,sp,cfg){
  const root=gltf.scene;root.updateMatrixWorld(true);
  const body={},wheels={};
  root.traverse(o=>{
    if(!o.isMesh)return;
    let w=null;for(let p=o;p;p=p.parent)if(/^w_[a-d]$/.test(p.name)){w=p.name;break}
    const mn=(o.material&&o.material.name)||'';
    const role=(w&&cfg.wheelRoles[mn])||cfg.roles[mn]||'trim';
    const g=plainGeo(o.geometry,o.matrixWorld);
    const bucket=w?(wheels[w]=wheels[w]||{}):body;(bucket[role]=bucket[role]||[]).push(g);
  });
  // normalise: face +z, length = sp.len, wheels on the ground, centred
  const all=[];for(const k in body)all.push(...body[k]);for(const w in wheels)for(const k in wheels[w])all.push(...wheels[w][k]);
  const M=new THREE.Matrix4();if(cfg.rotY!=null)M.makeRotationY(cfg.rotY);else if(cfg.flip)M.makeRotationY(Math.PI);
  for(const g of all)g.applyMatrix4(M);
  const bb=new THREE.Box3();for(const g of all){g.computeBoundingBox();bb.union(g.boundingBox)}
  // length from the painted body only (mirrors/antenna don't count)
  const pb=new THREE.Box3();for(const g of body.paint||all)pb.union(g.boundingBox);
  const s=sp.len/(pb.max.z-pb.min.z);
  const T=new THREE.Matrix4().makeScale(s,s,s).premultiply(new THREE.Matrix4().makeTranslation(-(pb.min.x+pb.max.x)/2*s,-bb.min.y*s,-(pb.min.z+pb.max.z)/2*s));
  for(const g of all)g.applyMatrix4(T);
  const out={parts:{},wheels:[],top:(bb.max.y-bb.min.y)*s,roofY:(pb.max.y-bb.min.y)*s,wid:(pb.max.x-pb.min.x)*s};
  for(const k in body)out.parts[k]=mergeGeos(body[k]);
  // how far the body sticks out front/back at plate height, so plates sit on the bumper surface
  out.plateZ=(y,front)=>{let best=front?-1e9:1e9;for(const k in out.parts){const pa=out.parts[k].attributes.position;for(let i=0;i<pa.count;i++){if(Math.abs(pa.getX(i))>0.28||Math.abs(pa.getY(i)-y)>0.07)continue;const z=pa.getZ(i);if(front?z>best:z<best)best=z}}return Math.abs(best)<1e8?best:(front?sp.len/2:-sp.len/2)};
  // body half-width along the car at door height (police stripe follows it)
  {const NB=48,hw=new Float32Array(NB),pa=out.parts.paint&&out.parts.paint.attributes.position;out.stripeY=sp.f.r+sp.f.ar+0.06;
   if(pa)for(let i=0;i<pa.count;i++){const y=pa.getY(i);if(y<out.stripeY-0.05||y>out.stripeY+0.2)continue;const b=Math.min(NB-1,Math.max(0,Math.floor((pa.getZ(i)/sp.len+0.5)*NB)));hw[b]=Math.max(hw[b],Math.abs(pa.getX(i)))}
   out.hwAt=z=>{const b=Math.min(NB-1,Math.max(0,Math.floor((z/sp.len+0.5)*NB)));return hw[b]||sp.wid/2}}
  for(const w in wheels){
    const parts={},wb=new THREE.Box3();for(const k in wheels[w]){parts[k]=mergeGeos(wheels[w][k]);parts[k].computeBoundingBox();wb.union(parts[k].boundingBox)}
    const c=wb.getCenter(new THREE.Vector3());for(const k in parts)parts[k].translate(-c.x,-c.y,-c.z);
    out.wheels.push({c,parts,r:(wb.max.y-wb.min.y)/2});
  }
  return out;
}
function loadModels(onProgress){
  if(!useModels||!THREE.GLTFLoader)return Promise.resolve();
  const loader=new THREE.GLTFLoader();if(typeof MeshoptDecoder!=='undefined')loader.setMeshoptDecoder(MeshoptDecoder);
  const jobs=[];
  for(const id in MODEL_SRC){const cfg=MODEL_SRC[id],sp=CAR_BY(id);if(!sp)continue;MODELS[id]={};
    for(const lv of['hi','lo']){const url=(window.__modelURL&&window.__modelURL[cfg[lv]])||cfg[lv];
      jobs.push(new Promise(res=>loader.load(url,gl=>{try{MODELS[id][lv]=prepModel(gl,sp,cfg)}catch(e){console.warn('model',id,e)}if(onProgress)onProgress();res()},undefined,e=>{console.warn('model load',url,e);res()})))}}
  return Promise.all(jobs);
}
function modelFor(sp,lite){const m=MODELS[sp.id];if(!m)return null;return (lite?m.lo||m.hi:m.hi||m.lo)||null}
function buildModelCar(sp,color,opts,M){
  const cfg=MODEL_SRC[sp.id],g=new THREE.Group(),paint=paintM(color,opts.unique);
  for(const k in M.parts){
    const mat=k==='paint'?paint:k==='tail'?(opts.unique?CM.tail.clone():CM.tail):(CM[k]||CM.trim);
    const m=new THREE.Mesh(M.parts[k],mat);if(opts.shadow&&(k==='paint'||k==='glass'))m.castShadow=true;g.add(m);if(k==='tail')g.userData.tail=m;
  }
  const blob=new THREE.Mesh(new THREE.PlaneGeometry(sp.wid+0.9,sp.len+0.9),blobM);blob.rotation.x=-Math.PI/2;blob.position.y=0.11;blob.renderOrder=1;g.add(blob);
  const pm=new THREE.MeshStandardMaterial({map:plateTex(),roughness:0.5,metalness:0.1});
  const pf=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.115),pm);pf.position.set(0,cfg.plateF,(M.pfz??(M.pfz=M.plateZ(cfg.plateF,true)))+0.012);g.add(pf);
  const pr=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.115),pm);pr.position.set(0,cfg.plateR,(M.prz??(M.prz=M.plateZ(cfg.plateR,false)))-0.012);pr.rotation.y=Math.PI;g.add(pr);
  if(opts.sign){
    const sm=[new THREE.MeshBasicMaterial({color:0xf3c623}),new THREE.MeshBasicMaterial({color:0xf3c623}),new THREE.MeshBasicMaterial({color:0xf3c623}),darkM,new THREE.MeshBasicMaterial({map:signTex}),new THREE.MeshBasicMaterial({map:signTex})];
    const sg=new THREE.Mesh(new THREE.BoxGeometry(0.62,0.2,0.14),sm);sg.position.set(0,M.roofY+0.1,(sp.f.xrf+sp.f.xrr)/2);g.add(sg);g.userData.sign=sg;
  }
  const wheels=[],steer=[];
  for(const W of M.wheels){
    const piv=new THREE.Group();piv.position.copy(W.c);const w=new THREE.Group();
    for(const k in W.parts){const m=new THREE.Mesh(W.parts[k],CM[k]||CM.trim);if(opts.shadow&&k==='tire')m.castShadow=true;w.add(m)}
    piv.add(w);g.add(piv);wheels.push(w);if(W.c.z>0)steer.push(piv);
  }
  g.userData.wheels=wheels;g.userData.steer=steer;g.userData.bodyM=paint;g.userData.model=true;g.userData.M=M;
  return g;
}
