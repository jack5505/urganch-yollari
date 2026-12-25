// ---------------- cockpit (interior driver view) ----------------
// Built per car from its body profile: dashboard, gauge cluster with live needles, centre screen showing the
// minimap, steering wheel with the driver's hands, pillars, roof liner, doors, mirrors (live rear view on desktop).
let cockpit=null,ckGauge=null,ckGaugeCtx=null,ckScreenTex=null,ckMirrorRT=null,ckMirCam=null,ckN=0,ckLookYaw=0,ckLookPitch=0,ckDrag=null;
const ckV=new THREE.Vector3(),ckV2=new THREE.Vector3(),ckQ=new THREE.Quaternion(),ckY=new THREE.Vector3(0,1,0);
function ckMat(c,o){return new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.85,metalness:0.05},o||{}))}
function buildCockpit(sp){
  const f=sp.f,hw=sp.wid/2,g=new THREE.Group();g.name='cockpit';
  const ex=hw*0.42,ey=Math.min(f.roof-0.27,f.belt+0.33),ez=Math.min(f.xrf-0.38,f.xa-0.9);
  g.userData.eye=new THREE.Vector3(ex,ey+0.04,ez-0.2);
  const M={dash:ckMat('#1c1d20',{side:THREE.DoubleSide}),dashTop:ckMat('#26282c',{roughness:0.95}),trim:ckMat('#121314',{roughness:0.6}),door:ckMat('#4a4b4f',{emissive:'#141416'}),fabric:ckMat('#56534d',{roughness:1}),
    liner:ckMat('#d6d1c6',{roughness:1,emissive:'#4a4740'}),chrome:ckMat('#b9bcc0',{metalness:0.8,roughness:0.3}),skin:ckMat('#c8956c',{roughness:0.8}),sleeve:ckMat('#2f3e5a',{roughness:0.95}),
    wheel:ckMat('#151515',{roughness:0.55}),glassD:null};
  {const mc=document.createElement('canvas');mc.width=64;mc.height=32;const x=mc.getContext('2d'),gr=x.createLinearGradient(0,0,0,32);gr.addColorStop(0,'#cfe2ef');gr.addColorStop(0.55,'#8fb0c6');gr.addColorStop(0.62,'#6f7a72');gr.addColorStop(1,'#4c5552');x.fillStyle=gr;x.fillRect(0,0,64,32);
   const t=new THREE.CanvasTexture(mc);t.encoding=THREE.sRGBEncoding;M.glassD=new THREE.MeshBasicMaterial({map:t})}
  const add=(geo,m,x,y,z,rx,ry,rz)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);g.add(o);return o};
  const beam=(a,b,t,m)=>{const d=new THREE.Vector3().subVectors(b,a),L=d.length(),o=new THREE.Mesh(new THREE.BoxGeometry(t,L,t*1.4),m);
    o.position.copy(a).addScaledVector(d,0.5);o.quaternion.setFromUnitVectors(ckY,d.normalize());g.add(o);return o};
  // dashboard: profile in (z,y) extruded across the cabin width
  const W=sp.wid-0.12,b=f.belt,sh=new THREE.Shape();
  sh.moveTo(f.xa+0.08,b+0.03);sh.lineTo(f.xa-0.2,b+0.1);sh.quadraticCurveTo(ez+0.78,b+0.12,ez+0.72,b+0.05);sh.lineTo(ez+0.7,b-0.1);sh.lineTo(ez+0.8,b-0.4);sh.lineTo(f.xa+0.08,b-0.4);sh.closePath();
  const dg=new THREE.ExtrudeGeometry(sh,{depth:W,bevelEnabled:false,curveSegments:6});dg.rotateY(-Math.PI/2);dg.translate(W/2,0,0);
  add(dg,M.dash,0,0,0);
  add(new THREE.BoxGeometry(W,0.012,Math.max(0.05,f.xa-0.2-(ez+0.75))),M.dashTop,0,b+0.105,(f.xa-0.2+ez+0.75)/2);
  // instrument binnacle and gauge face (canvas texture redrawn live)
  const bin=new THREE.CylinderGeometry(0.2,0.2,0.16,16,1,true,-Math.PI/2,Math.PI);bin.rotateX(Math.PI/2);bin.scale(1,0.45,1);
  add(bin,M.dash,ex,b+0.06,ez+0.66);
  const gc=document.createElement('canvas');gc.width=512;gc.height=200;ckGaugeCtx=gc.getContext('2d');ckGauge=new THREE.CanvasTexture(gc);ckGauge.encoding=THREE.sRGBEncoding;
  const gp=new THREE.Mesh(new THREE.PlaneGeometry(0.36,0.14),new THREE.MeshBasicMaterial({map:ckGauge}));gp.position.set(ex,b+0.03,ez+0.71);gp.rotation.set(-0.25,Math.PI,0);g.add(gp);
  // centre console screen shows the live minimap
  ckScreenTex=new THREE.CanvasTexture($('mini'));ckScreenTex.encoding=THREE.sRGBEncoding;
  add(new THREE.BoxGeometry(0.24,0.16,0.03),M.trim,0,b-0.06,ez+0.77,-0.2);
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(0.15,0.15),new THREE.MeshBasicMaterial({map:ckScreenTex}));scr.position.set(0,b-0.06,ez+0.753);scr.rotation.set(-0.2,Math.PI,0);g.add(scr);
  for(const sx of[-0.09,0.09])add(new THREE.BoxGeometry(0.06,0.035,0.02),M.chrome,sx*1.2,b-0.17,ez+0.76,-0.2);
  // air vents
  for(const vx of[-hw*0.7,-0.08,0.08,hw*0.7]){add(new THREE.BoxGeometry(0.11,0.045,0.02),M.trim,vx,b-0.0,ez+0.715,0);for(let k=0;k<3;k++)add(new THREE.BoxGeometry(0.1,0.004,0.025),M.chrome,vx,b-0.012+k*0.012,ez+0.705,0)}
  // centre tunnel, gear lever, handbrake
  add(new THREE.BoxGeometry(0.22,0.22,0.8),M.dash,0,b-0.45,ez+0.25);
  const lev=add(new THREE.CylinderGeometry(0.012,0.012,0.16,8),M.chrome,0,b-0.28,ez+0.36,-0.2);add(new THREE.SphereGeometry(0.03,10,8),M.trim,0,b-0.2,ez+0.38);
  add(new THREE.BoxGeometry(0.04,0.03,0.2),M.trim,0,b-0.33,ez+0.05,0.25);
  // steering wheel group (rotates with steering) with hands on it
  const sw=new THREE.Group();sw.position.set(ex,b-0.02,ez+0.46);sw.rotation.x=-0.42;g.add(sw);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(0.185,0.018,10,40),M.wheel);sw.add(rim);
  for(const a of[Math.PI/2*3,Math.PI*0.17,Math.PI*0.83]){const sp2=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.16,0.016),M.wheel);sp2.position.set(Math.cos(a)*0.09,Math.sin(a)*0.09,0);sp2.rotation.z=a-Math.PI/2;sw.add(sp2)}
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.065,0.05,16),M.wheel);hub.rotation.x=Math.PI/2;sw.add(hub);
  const logo=new THREE.Mesh(new THREE.CircleGeometry(0.018,16),M.chrome);logo.position.z=-0.027;logo.rotation.y=Math.PI;sw.add(logo);
  const col=add(new THREE.CylinderGeometry(0.03,0.04,0.3,10),M.trim,ex,b-0.08,ez+0.6,Math.PI/2-0.42);
  const hands=[];
  for(const s of[-1,1]){const hnd=new THREE.Mesh(new THREE.SphereGeometry(0.035,10,8),M.skin);hnd.scale.set(1.15,0.9,1.3);const a=s<0?Math.PI*0.85:Math.PI*0.15;hnd.position.set(Math.cos(a)*0.185,Math.sin(a)*0.185,-0.01);sw.add(hnd);
    const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.05,1,10),M.sleeve);g.add(arm);hands.push({hnd,arm,sh:new THREE.Vector3(ex+s*0.21,ey-0.2,ez-0.3)})}
  g.userData.wheel=sw;g.userData.hands=hands;
  // A-pillars, windscreen header, B-pillars, roof liner
  for(const s of[-1,1]){
    beam(new THREE.Vector3(s*(hw-0.06),b+0.04,f.xa),new THREE.Vector3(s*(hw-0.16),f.roof-0.05,f.xrf),0.055,M.door);
    beam(new THREE.Vector3(s*(hw-0.06),b,ez-0.45),new THREE.Vector3(s*(hw-0.14),f.roof-0.05,ez-0.45),0.09,M.door);
  }
  add(new THREE.BoxGeometry(sp.wid-0.3,0.07,0.14),M.liner,0,f.roof-0.06,f.xrf-0.02);
  const lin=new THREE.Mesh(new THREE.PlaneGeometry(sp.wid-0.28,Math.max(0.6,f.xrf-(f.xrr+0.1))),M.liner);lin.rotation.x=Math.PI/2;lin.position.set(0,f.roof-0.07,(f.xrf+f.xrr+0.1)/2);g.add(lin);
  add(new THREE.BoxGeometry(0.16,0.012,0.13),M.liner,ex,f.roof-0.085,f.xrf-0.12,0.35); // sun visor
  // doors: panel, armrest, sill, window frame
  for(const s of[-1,1]){const x=s*(hw-0.03),z0=f.xa,z1=ez-0.48,L=z0-z1,zc=(z0+z1)/2;
    add(new THREE.BoxGeometry(0.04,0.46,L),M.door,x,b-0.21,zc);
    add(new THREE.BoxGeometry(0.06,0.04,L),M.trim,x-s*0.01,b+0.03,zc);
    add(new THREE.BoxGeometry(0.09,0.04,L*0.45),M.fabric,x-s*0.05,b-0.2,zc-L*0.1);
    // side mirror outside the window
    const mx=s*(hw+0.11),my=b+0.12,mz=f.xa-0.06;add(new THREE.BoxGeometry(0.17,0.11,0.07),carObj?carObj.userData.bodyM:M.trim,mx,my,mz);
    add(new THREE.PlaneGeometry(0.15,0.09),M.glassD,mx,my,mz-0.036,0,Math.PI,0);add(new THREE.BoxGeometry(0.1,0.03,0.04),M.trim,s*(hw+0.02),my-0.03,mz);
  }
  // seats (passenger and the edge of the driver's)
  for(const s of[-1,1]){const sx=s*ex;add(new THREE.BoxGeometry(0.48,0.12,0.5),M.fabric,sx,b-0.42,ez+0.05);add(new THREE.BoxGeometry(0.48,0.6,0.12),M.fabric,sx,b-0.08,ez-0.25,-0.15);
    add(new THREE.BoxGeometry(0.26,0.16,0.1),M.fabric,sx,b+0.32,ez-0.32,-0.15)}
  // rear-view mirror (live render target on desktop)
  add(new THREE.CylinderGeometry(0.008,0.008,0.07,6),M.trim,0,f.roof-0.1,f.xrf-0.1);
  add(new THREE.BoxGeometry(0.25,0.075,0.025),M.trim,0,f.roof-0.15,f.xrf-0.12,0.1);
  let mm=M.glassD;
  if(!isTouch){if(!ckMirrorRT){ckMirrorRT=new THREE.WebGLRenderTarget(320,96);ckMirCam=new THREE.PerspectiveCamera(42,320/96,0.3,260)}
    const tx=ckMirrorRT.texture;tx.repeat.x=-1;tx.offset.x=1;mm=new THREE.MeshBasicMaterial({map:tx})}
  add(new THREE.PlaneGeometry(0.23,0.06),mm,0,f.roof-0.15,f.xrf-0.134,0.1,Math.PI,0);
  // hood visible through the windscreen + wipers
  const hl=f.xf+0.55-f.xa,hood=new THREE.Mesh(new THREE.PlaneGeometry(sp.wid-0.18,hl),carObj?carObj.userData.bodyM:M.dash);
  hood.rotation.x=-Math.PI/2+Math.atan2(f.hood-f.nose,hl);hood.position.set(0,(f.hood+f.nose)/2+0.01,f.xa+hl/2);g.add(hood);
  for(const s of[-1,1])add(new THREE.BoxGeometry(0.5,0.012,0.012),M.trim,s*0.25+0.05,f.hood+0.02,f.xa+0.06,0,0,s*0.05);
  g.visible=false;linearizeObj(g);
  g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
  return g;
}
function drawGauges(kmh,rpm,gear){
  const c=ckGaugeCtx,W=512,H=200;if(!c)return;
  c.fillStyle='#07090c';c.fillRect(0,0,W,H);
  const dial=(cx,cy,r,max,step,val,lbl,red)=>{
    c.save();c.translate(cx,cy);
    c.strokeStyle='#1d2a33';c.lineWidth=3;c.beginPath();c.arc(0,0,r,0,7);c.stroke();
    const a0=Math.PI*0.75,a1=Math.PI*2.25;
    for(let v=0;v<=max+1e-6;v+=step/2){const a=a0+(a1-a0)*v/max,maj=Math.abs(v/step-Math.round(v/step))<0.01;
      c.strokeStyle=red&&v>=red?'#ff4a3a':'#e8eef2';c.lineWidth=maj?3:1.5;c.beginPath();c.moveTo(Math.cos(a)*(r-4),Math.sin(a)*(r-4));c.lineTo(Math.cos(a)*(r-(maj?16:10)),Math.sin(a)*(r-(maj?16:10)));c.stroke();
      if(maj){c.fillStyle='#cfd8de';c.font='bold 15px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(Math.round(v)),Math.cos(a)*(r-30),Math.sin(a)*(r-30))}}
    const a=a0+(a1-a0)*Math.min(1,val/max);c.strokeStyle='#ff5a2a';c.lineWidth=4;c.beginPath();c.moveTo(-Math.cos(a)*10,-Math.sin(a)*10);c.lineTo(Math.cos(a)*(r-12),Math.sin(a)*(r-12));c.stroke();
    c.fillStyle='#2a2e33';c.beginPath();c.arc(0,0,9,0,7);c.fill();
    c.fillStyle='#8fa3ad';c.font='12px Arial';c.textAlign='center';c.fillText(lbl,0,r*0.45);c.restore()};
  dial(110,104,92,8,1,rpm/1000,'x1000 об/мин',6);
  dial(402,104,92,200,20,kmh,'км/ч');
  c.fillStyle='#66e0ff';c.font='bold 30px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(Math.round(kmh)),256,82);
  c.fillStyle='#9fb3bd';c.font='bold 18px Arial';c.fillText(P.fwd<-0.5?'R':gear?String(gear):'N',256,122);
  c.fillStyle=night?'#4ade80':'#2b3a2f';c.beginPath();c.arc(236,160,5,0,7);c.fill(); // lights indicator
  c.fillStyle=P.nitro<0.2?'#ff4a3a':'#3a4a52';c.fillRect(276,155,30,8);
  ckGauge.needsUpdate=true;
}
function setCockpitVisible(on){
  if(!carObj)return;const sign=carObj.userData.sign;
  for(const ch of carObj.children){if(ch===cockpit)ch.visible=on;else if(ch.isLight||ch===headlight.target)continue;else ch.visible=on?false:(ch===sign?S.taxi:true)}
}
function stepCockpit(dt,kmh){
  if(!cockpit||!cockpit.visible)return;
  ckN++;
  const sw=cockpit.userData.wheel;sw.rotation.z=-P.steer*5;
  // forearms: from shoulder to the hand on the rim
  cockpit.updateMatrixWorld(true);
  for(const h of cockpit.userData.hands){h.hnd.getWorldPosition(ckV);cockpit.worldToLocal(ckV);const d=ckV2.subVectors(ckV,h.sh),L=d.length();
    h.arm.position.copy(h.sh).addScaledVector(d,0.5);h.arm.scale.set(1,L,1);h.arm.quaternion.setFromUnitVectors(ckY,d.normalize())}
  if(ckN%2===0){const rpm=eng?eng.rpm:900+kmh*30;drawGauges(kmh,rpm,eng?eng.gear:1)}
  if(ckN%3===0&&ckScreenTex)ckScreenTex.needsUpdate=true;
  if(!ckDrag){ckLookYaw*=Math.exp(-dt*2.5);ckLookPitch*=Math.exp(-dt*2.5)}
}
function cockpitCamera(dt,kmh){
  const e=cockpit.userData.eye,vib=Math.min(1,kmh/120)*(P.offroad?0.012:0.0025);
  ckV.set(e.x+(rnd()-0.5)*vib,e.y+(rnd()-0.5)*vib,e.z);carObj.localToWorld(ckV);camera.position.copy(ckV);
  if(P.shake>0){camera.position.y+=(rnd()-0.5)*P.shake*0.08;P.shake=Math.max(0,P.shake-dt*2.5)}
  const yaw=ckLookYaw+P.steer*0.3*Math.min(1,Math.abs(P.fwd)/8),pitch=-0.07+ckLookPitch;
  ckV2.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  carObj.getWorldQuaternion(ckQ);ckV2.applyQuaternion(ckQ);
  camera.up.set(0,1,0).applyQuaternion(ckQ);
  camera.lookAt(ckV.add(ckV2));
}
function renderMirror(){
  if(!ckMirrorRT||!cockpit||!cockpit.visible||ckN%3!==0)return;
  const f=spec().f;ckV.set(0,f.roof-0.25,f.xrr-0.05);carObj.localToWorld(ckV);ckMirCam.position.copy(ckV);
  ckV2.set(0,f.roof-0.6,f.xrr-30);carObj.localToWorld(ckV2);ckMirCam.lookAt(ckV2);
  const au=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;
  renderer.setRenderTarget(ckMirrorRT);renderer.render(scene,ckMirCam);renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate=au;
}
// drag (mouse or finger on the 3D view) to look around inside the cabin
(function(){
  const el=renderer.domElement;
  el.addEventListener('pointerdown',e=>{if(camMode!==2)return;ckDrag={x:e.clientX,y:e.clientY,yaw:ckLookYaw,pitch:ckLookPitch}});
  addEventListener('pointermove',e=>{if(!ckDrag)return;ckLookYaw=Math.max(-2.3,Math.min(2.3,ckDrag.yaw-(e.clientX-ckDrag.x)*0.006));ckLookPitch=Math.max(-0.6,Math.min(0.5,ckDrag.pitch-(e.clientY-ckDrag.y)*0.005))});
  addEventListener('pointerup',()=>{ckDrag=null});addEventListener('pointercancel',()=>{ckDrag=null});
})();
const CAM_NAMES=['Камера: сзади','Камера: дальняя','Вид из салона · потяните, чтобы осмотреться'];
function cycleCam(){camMode=(camMode+1)%3;setCockpitVisible(camMode===2);ckLookYaw=ckLookPitch=0;toast(CAM_NAMES[camMode])}
