// ---------------- buildings: facade atlas + typed architecture ----------------
// Atlas 1024², 4x4 cells. "UP" cells = 4 bays x 4 floors, "GR" cells = 4 bays x ground floor, others tile freely.
// Alpha channel = tint mask (1 = wall, tinted by the building's vertex colour; 0.5 = glass/frames/signs, kept as drawn).
const AT={A_UP:0,A_GR:1,H_UP:2,H_GR:3,C_UP:4,C_GR:5,O_UP:6,O_GR:7,P_UP:8,P_GR:9,I_W:10,G_W:11,M_W:12,R_MET:13,R_FLAT:14,SOLID:15};
const TY={
  h:{bw:3.4,fh:3.1,gh:3.3,up:AT.H_UP,gr:AT.H_GR,pal:['#efe3cc','#f3efe4','#e3cba4','#dcbf90','#ead8ba','#d5dccb','#d9e0e4','#efdccc','#cfae82','#e8e0d0']},
  a:{bw:3.0,fh:2.9,gh:3.0,up:AT.A_UP,gr:AT.A_GR,pal:['#e4e1da','#e9dcc4','#ebd2c4','#eee3c4','#dce1e2','#d8d1c3','#e6e6e0']},
  c:{bw:4.2,fh:3.6,gh:4.4,up:AT.C_UP,gr:AT.C_GR,pal:['#f2ede3','#ebe6dc','#e9d9bf','#e1e5e8','#f0e3cb','#e6d0c4']},
  o:{bw:3.2,fh:3.6,gh:4.4,up:AT.O_UP,gr:AT.O_GR,pal:['#eff1f2','#e5e8ea']},
  p:{bw:3.6,fh:3.6,gh:3.9,up:AT.P_UP,gr:AT.P_GR,pal:['#f1e8d4','#f3f0e9','#ead8b2','#e6decf','#f0d9c0']},
  i:{bw:5,hm:8,wt:AT.I_W,pal:['#cdd0d2','#bec6cc','#d6d3ca']},
  g:{bw:3.2,hm:3,wt:AT.G_W,pal:['#ddd6c7','#d3cbbb','#e2dccf']},
  m:{bw:4.5,hm:8,wt:AT.M_W,pal:['#ead6b1']}};
const ROOF_MET=['#7f9b79','#6c8ba4','#b7bab8','#aab0b2','#a05e48','#c6c2b7','#617f6c','#8d9396'];
const ROOF_FLAT=['#77746f','#83807a','#6a6863','#908a80'];

function makeAtlas(){
  const S=1024,C=256;
  const mk=()=>{const c=document.createElement('canvas');c.width=c.height=S;return c};
  const cc=mk(),mc=mk(),gc=mk(),x=cc.getContext('2d'),m=mc.getContext('2d'),y=gc.getContext('2d');
  x.fillStyle='#f4f2ed';x.fillRect(0,0,S,S);m.fillStyle='#fff';m.fillRect(0,0,S,S);y.fillStyle='#000';y.fillRect(0,0,S,S);
  // cell coordinates are metres, y up, origin at the cell's bottom-left
  const begin=(id,wm,hm)=>{const ox=(id%4)*C,oy=S-(id>>2)*C;for(const k of[x,m,y]){k.setTransform(C/wm,0,0,-C/hm,ox,oy)}
    for(const k of[x,m,y]){k.save();k.beginPath();k.rect(0,0,wm,hm);k.clip()}};
  const end=()=>{for(const k of[x,m,y])k.restore()};
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const wall=(c,a,b,w,h)=>{x.fillStyle=c;x.fillRect(a,b,w,h);m.fillStyle='#fff';m.fillRect(a,b,w,h)};
  const gl=(c,a,b,w,h)=>{x.fillStyle=c;x.fillRect(a,b,w,h);m.fillStyle='#000';m.fillRect(a,b,w,h)};
  const glow=(c,a,b,w,h)=>{y.fillStyle=c;y.fillRect(a,b,w,h)};
  const LIT=['#ffc874','#ffd58e','#f2b86c','#ffdfa6','#e8a85e','#ffcf86','#b9c8ff'];
  const CUR=['#efe2c8','#e8cfc4','#d8e2ea','#efe9d8','#e4d2a6','#cdd8c0'];
  function win(a,b,w,h,o={}){
    const f=o.f||0.07,fc=o.fc||'#f3f3ef';
    wall('rgba(0,0,0,0.18)',a-0.06,b-0.14,w+0.12,0.1);                          // sill shadow
    wall(o.sill||'#dcd7cd',a-0.09,b-0.06,w+0.18,0.07);                          // sill
    gl(fc,a,b,w,h);
    const g=x.createLinearGradient(0,b,0,b+h);g.addColorStop(0,o.g0||'#26333c');g.addColorStop(0.55,o.gm||'#4d6472');g.addColorStop(1,o.g1||'#9db6c3');
    x.fillStyle=g;x.fillRect(a+f,b+f,w-2*f,h-2*f);
    if(rnd()<(o.cur===undefined?0.5:o.cur)){x.globalAlpha=0.6;x.fillStyle=pick(CUR);
      if(rnd()<0.5)x.fillRect(a+f,b+f,(w-2*f)*0.42,h-2*f);else{x.fillRect(a+f,b+f,(w-2*f)*0.3,h-2*f);x.fillRect(a+w-f-(w-2*f)*0.3,b+f,(w-2*f)*0.3,h-2*f)}
      x.globalAlpha=1}
    const nv=o.nv!==undefined?o.nv:(w>1.1?1:0);
    for(let i=1;i<=nv;i++)gl(fc,a+i*w/(nv+1)-f/2,b,f,h);
    if(o.tr!==false&&h>1.2)gl(fc,a,b+h*0.7,w,f*0.8);
    if(o.bars){for(let i=1;i<6;i++)gl('#3b3c3d',a+i*w/6-0.015,b,0.03,h);gl('#3b3c3d',a,b+h*0.5,w,0.03)}
    if(rnd()<(o.lit===undefined?0.3:o.lit)){glow(pick(LIT),a+f,b+f,w-2*f,h-2*f);if(rnd()<0.4){y.fillStyle='rgba(0,0,0,0.45)';y.fillRect(a+f,b+f,(w-2*f)*0.45,h-2*f)}}
  }
  function ac(a,b){gl('#e3e5e5',a,b,0.82,0.5);for(let i=0;i<5;i++)gl('#a6acaf',a+0.08+i*0.14,b+0.08,0.05,0.34);gl('#c5c9ca',a,b,0.82,0.05)}
  function stripes(a,b,w,h,c1,c2,st){for(let v=b;v<b+h;v+=st){gl(c1,a,v,w,st*0.55);gl(c2,a,v+st*0.55,w,st*0.45)}}

  // A_UP: Soviet panel block, 4 bays x 4 floors (3.0 x 2.9 m)
  begin(AT.A_UP,12,11.6);
  for(let f=0;f<4;f++){const Y=f*2.9;wall('#d6d2c9',0,Y,12,0.05);
    for(let j=0;j<4;j++){const X=j*3;wall('#e0dcd4',X,Y,0.04,2.9);
      if(j===1||(j===3&&f%2===0)){
        const a=X+0.22,w=2.56,b=Y+0.12;
        wall('rgba(0,0,0,0.22)',a,b-0.16,w,0.16);
        if(j===1||rnd()<0.75){wall('#ece8e0',a,b,w,0.95);wall('rgba(0,0,0,0.08)',a,b+0.9,w,0.05);
          win(a,b+0.95,w,1.5,{nv:3,fc:rnd()<0.8?'#f5f5f2':'#9b7a5a',cur:0.6,lit:0.32})}
        else{gl('#5d5a55',a,b,w,2.5);gl('#77736c',a,b,w,0.95);for(let i=0;i<12;i++)gl('#d8d8d6',a+i*w/12,b,0.03,0.95);gl('#d8d8d6',a,b+0.92,w,0.05);
          win(a+0.6,b+1.0,1.3,1.35,{cur:0.4,lit:0.35})}
      }else{win(X+0.75,Y+0.85,1.5,1.45,{fc:rnd()<0.7?'#f5f5f2':'#8a6a4c'});if(rnd()<0.4)ac(X+2.2,Y+0.45)}
    }}
  end();
  // A_GR: ground floor of the block — plinth, small windows, entrance with canopy
  begin(AT.A_GR,12,3.0);
  wall('#bdb6a8',0,0,12,0.7);wall('rgba(0,0,0,0.12)',0,0.66,12,0.05);
  for(let j=0;j<4;j++){const X=j*3;
    if(j===2){gl('#4a3b2f',X+0.9,0,1.2,2.2);gl('#5e4b3b',X+0.98,0.05,1.04,2.1);gl('#c8b16a',X+1.85,1.0,0.06,0.2);
      wall('rgba(0,0,0,0.3)',X+0.45,2.18,2.1,0.12);wall('#ebe8e1',X+0.45,2.3,2.1,0.16)}
    else win(X+0.85,1.0,1.3,1.3,{bars:rnd()<0.5,lit:0.35})}
  end();
  // H_UP: house upper floor
  begin(AT.H_UP,13.6,12.4);
  for(let f=0;f<4;f++){const Y=f*3.1;
    for(let j=0;j<4;j++){const X=j*3.4;const fc=pick(['#f5f5f2','#f5f5f2','#7a5a40','#3e4a52']);
      wall('#e5dac8',X+0.85,Y+2.38,1.7,0.2);win(X+1.0,Y+0.9,1.4,1.45,{fc});if(rnd()<0.25)ac(X+2.55,Y+1.0)}}
  end();
  // H_GR: house ground floor — plinth, cornice, windows (some barred), a gate/door
  begin(AT.H_GR,13.6,3.3);
  wall('#c7bba8',0,0,13.6,0.55);wall('rgba(0,0,0,0.1)',0,0.52,13.6,0.04);wall('#ddd2bf',0,3.0,13.6,0.3);wall('rgba(0,0,0,0.12)',0,2.96,13.6,0.05);
  for(let j=0;j<4;j++){const X=j*3.4;
    if(j===2){const dc=pick(['#3f6f73','#6a4b35','#7b7f84','#2f5a7a','#5b6b3a']);gl(dc,X+1.05,0,1.3,2.3);gl('rgba(255,255,255,0.12)',X+1.12,1.25,1.16,0.9);
      gl('rgba(0,0,0,0.2)',X+1.12,0.1,1.16,1.0);gl('#d9c27a',X+2.2,1.05,0.06,0.18);wall('#d6cab6',X+0.95,2.3,1.5,0.14)}
    else{wall('#e3d8c6',X+0.88,2.38,1.64,0.18);win(X+1.0,0.95,1.4,1.4,{bars:rnd()<0.4,fc:pick(['#f5f5f2','#f5f5f2','#7a5a40'])})}}
  end();
  // C_UP: commercial upper floors
  begin(AT.C_UP,16.8,14.4);
  for(let f=0;f<4;f++){const Y=f*3.6;wall('#dcd6cb',0,Y,16.8,0.12);
    for(let j=0;j<4;j++){const X=j*4.2;win(X+0.9,Y+0.9,2.4,1.75,{nv:2});if(rnd()<0.4)ac(X+3.35,Y+1.1)}}
  end();
  // C_GR: shopfronts with signboards
  begin(AT.C_GR,16.8,4.4);
  const SIGN=['#c8102e','#0b5aa8','#1a8f3c','#e2a400','#7a2e8f','#e2621a','#0f8f8a','#1c2c5a'];
  gl('#5d5f61',0,0,16.8,0.25);
  for(let j=0;j<4;j++){const X=j*4.2;
    wall('#e9e5dd',X,0.25,0.32,3.0);
    const g=x.createLinearGradient(0,0.25,0,3.1);g.addColorStop(0,'#2a3238');g.addColorStop(1,'#6f8793');
    gl('#3a3d40',X+0.32,0.25,3.56,2.95);x.fillStyle=g;x.fillRect(X+0.4,0.3,3.4,2.82);
    for(let s=0;s<3;s++)for(let q=0;q<6;q++)if(rnd()<0.7)gl(pick(['#c9a46a','#8fb3c9','#d9d4c7','#b8584b','#7ea05a','#e6c35c']),X+0.55+q*0.52,0.5+s*0.62,0.4,0.42);
    x.globalAlpha=0.35;gl('#b9d0db',X+0.4,1.9,3.4,1.22);x.globalAlpha=1;
    gl('#3a3d40',X+2.1,0.25,0.07,2.95);gl('#3a3d40',X+0.32,2.4,3.56,0.07);
    if(j%2===1){gl('#1e2528',X+0.75,0.25,1.2,2.15);gl('#3a4a52',X+0.82,0.3,1.06,2.05);gl('#c0c4c6',X+1.75,1.0,0.05,0.5)}
    glow(pick(['#f5cf8e','#ffdca6','#eec383']),X+0.4,0.3,3.4,2.82);
  }
  for(let p=0;p<2;p++){const sc=pick(SIGN),X=p*8.4;gl(sc,X+0.15,3.28,8.1,0.82);glow(sc,X+0.15,3.28,8.1,0.82);
    let u=X+0.6;while(u<X+7.6){const w=0.18+rnd()*0.32;gl('#fff',u,3.5,w,0.38);glow('#fff',u,3.5,w,0.38);u+=w+0.08+(rnd()<0.18?0.35:0)}}
  wall('#ddd8ce',0,4.12,16.8,0.28);
  end();
  // O_UP: office curtain wall
  begin(AT.O_UP,12.8,14.4);
  for(let f=0;f<4;f++){const Y=f*3.6;gl('#5d6c74',0,Y,12.8,0.95);gl('#4a575e',0,Y+0.85,12.8,0.1);
    const g=x.createLinearGradient(0,Y+0.95,0,Y+3.6);g.addColorStop(0,'#5d8c9c');g.addColorStop(0.55,'#8fb6c3');g.addColorStop(1,'#d3e6ec');x.fillStyle=g;x.fillRect(0,Y+0.95,12.8,2.65);
    for(let q=0;q<8;q++){if(rnd()<0.35)glow(pick(['#b8c8e8','#e8d2a8','#c4d2ec']),q*1.6,Y+0.95,1.6,2.65);gl('#c9d1d5',q*1.6,Y,0.08,3.6)}
    gl('#c9d1d5',0,Y+0.95,12.8,0.06)}
  end();
  begin(AT.O_GR,12.8,4.4);
  gl('#8d8f90',0,0,12.8,0.3);{const g=x.createLinearGradient(0,0.3,0,4);g.addColorStop(0,'#9dbcc7');g.addColorStop(1,'#3f5761');gl('#000',0,0.3,12.8,3.7);x.fillStyle=g;x.fillRect(0,0.3,12.8,3.7)}
  glow('#ffe7bf',0,0.3,12.8,3.7);for(let q=0;q<8;q++)gl('#b8c0c4',q*1.6,0.3,0.08,3.7);gl('#2c3439',0,4.0,12.8,0.4);gl('#2c3a40',4.9,0.3,1.4,2.4);gl('#9aa5aa',5.58,0.3,0.05,2.4);
  end();
  // P_UP / P_GR: schools, hospitals, offices of the state — big windows, stone courses
  begin(AT.P_UP,14.4,14.4);
  for(let f=0;f<4;f++){const Y=f*3.6;wall('#d9d1c2',0,Y,14.4,0.25);
    for(let j=0;j<4;j++)win(j*3.6+0.5,Y+0.95,2.6,1.95,{nv:2,fc:'#f6f6f3'})}
  end();
  begin(AT.P_GR,14.4,3.9);
  wall('#c9bfae',0,0,14.4,0.9);for(let q=0;q<3;q++)wall('rgba(0,0,0,0.1)',0,q*0.3,14.4,0.03);
  for(let j=0;j<4;j++){const X=j*3.6;
    if(j===1){gl('#2b3338',X+0.8,0,2.0,2.7);gl('#5f7884',X+0.9,0.05,0.85,2.55);gl('#5f7884',X+1.85,0.05,0.85,2.55);glow('#ffe2ab',X+0.9,0.05,1.8,2.55);
      wall('rgba(0,0,0,0.3)',X+0.3,2.82,3.0,0.12);wall('#eeeae2',X+0.3,2.94,3.0,0.2)}
    else win(X+0.6,1.2,2.4,1.9,{nv:2})}
  end();
  // I_W: industrial / market sheds — corrugated cladding, high strip windows, roller door
  begin(AT.I_W,20,8);
  for(let u=0;u<20;u+=0.25){wall('#ecedec',u,0,0.13,8);wall('#d3d6d7',u+0.13,0,0.12,8)}
  wall('#a9abac',0,0,20,0.5);gl('#6d8796',0,5.4,20,0.9);for(let u=0;u<20;u+=1)gl('#d0d4d6',u,5.4,0.06,0.9);
  for(let q=0;q<20;q++)if(rnd()<0.35)glow('#ffe9c0',q,5.4,1,0.9);
  stripes(1.2,0,3.6,4.2,'#9aa1a7','#858c92',0.18);gl('#5f666b',1.1,4.2,3.8,0.15);
  end();
  // G_W: garages — roller shutters
  begin(AT.G_W,12.8,3);
  wall('#c9c1b2',0,0,12.8,0.25);
  for(let j=0;j<4;j++){const sc=pick([['#a3a9ae','#8d9399'],['#6f8fa6','#5d7d94'],['#7f9673','#6b825f']]);stripes(j*3.2+0.4,0,2.4,2.2,sc[0],sc[1],0.12);gl('#4a4f53',j*3.2+0.35,2.2,2.5,0.1)}
  end();
  // M_W: mosque — yellow brick, pointed niches framed in turquoise tile, tile frieze
  begin(AT.M_W,18,8);
  for(let v=0;v<8;v+=0.25){wall('#e7dcc6',0,v,18,0.03);for(let u=((v*4)%2)*0.25;u<18;u+=0.5)wall('#e7dcc6',u,v,0.03,0.25)}
  for(let j=0;j<4;j++){const X=j*4.5;gl('#1d8f9e',X+0.8,1.0,2.9,4.9);
    x.fillStyle='#16335f';x.beginPath();x.moveTo(X+1.05,1.2);x.lineTo(X+3.45,1.2);x.lineTo(X+3.45,4.2);x.quadraticCurveTo(X+3.45,5.3,X+2.25,5.7);x.quadraticCurveTo(X+1.05,5.3,X+1.05,4.2);x.closePath();x.fill();
    for(let q=0;q<5;q++)for(let r=0;r<6;r++)gl('#2a5d8f',X+1.25+q*0.42,1.4+r*0.45,0.22,0.22);if(rnd()<0.6)glow('#ffd58a',X+1.2,1.3,2.1,2.8)}
  gl('#2aa3b3',0,7.1,18,0.55);for(let u=0.2;u<18;u+=0.6){gl('#f4f1e6',u,7.28,0.2,0.2);gl('#163a6b',u+0.3,7.18,0.12,0.4)}
  end();
  // R_MET: corrugated metal roof (tinted per building)
  begin(AT.R_MET,4,4);
  for(let u=0;u<4;u+=0.2){wall('#f7f7f5',u,0,0.12,4);wall('#d4d6d7',u+0.12,0,0.05,4);wall('#e6e7e7',u+0.17,0,0.03,4)}
  for(let v=0;v<4;v+=2)wall('rgba(0,0,0,0.08)',0,v,4,0.03);
  end();
  // R_FLAT: bitumen / gravel roof
  begin(AT.R_FLAT,8,8);
  wall('#d2cfc9',0,0,8,8);
  for(let i=0;i<70;i++){wall(rnd()<0.5?'rgba(0,0,0,0.07)':'rgba(255,255,255,0.08)',rnd()*8,rnd()*8,0.4+rnd()*1.6,0.3+rnd()*1.2)}
  for(let v=0;v<8;v+=1)wall('rgba(0,0,0,0.06)',0,v,8,0.04);
  end();

  // merge colour + tint mask into one RGBA buffer (DataTexture keeps exact values; canvas alpha would be premultiplied)
  const cd=x.getImageData(0,0,S,S).data,md=m.getImageData(0,0,S,S).data,out=new Uint8Array(S*S*4);
  for(let i=0;i<out.length;i+=4){out[i]=cd[i];out[i+1]=cd[i+1];out[i+2]=cd[i+2];out[i+3]=md[i]>127?255:128}
  const t=new THREE.DataTexture(out,S,S,THREE.RGBAFormat);
  t.flipY=true;t.encoding=THREE.sRGBEncoding;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=8;t.needsUpdate=true;
  const g=new THREE.CanvasTexture(gc);g.encoding=THREE.sRGBEncoding;g.anisotropy=4;
  return [t,g];
}
const [atlasTex,atlasGlow]=makeAtlas();

function atlasMaterial(){
  const mt=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true,emissive:0x000000,emissiveMap:atlasGlow});
  mt.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vTile;')
      .replace('#include <uv_vertex>','#include <uv_vertex>\nfloat tid=floor(uv.x/1024.0);vTile=vec2(mod(tid,4.0),floor(tid/4.0));vUv.x-=tid*1024.0;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vTile;')
      .replace('#include <map_fragment>',`
        vec2 aUV=(vTile+0.008+fract(vUv)*0.984)*0.25;
        #if __VERSION__>=300
          vec2 aGx=dFdx(vUv)*0.246,aGy=dFdy(vUv)*0.246;
          #define ATL(t) textureGrad(t,aUV,aGx,aGy)
        #else
          #define ATL(t) texture2D(t,aUV)
        #endif
        vec4 aTex=ATL(map);float tintMask=smoothstep(0.62,0.92,aTex.a);
        diffuseColor.rgb*=mapTexelToLinear(vec4(aTex.rgb,1.0)).rgb;`)
      .replace('#include <color_fragment>','diffuseColor.rgb*=mix(vec3(1.0),vColor,tintMask);')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=emissiveMapTexelToLinear(ATL(emissiveMap)).rgb;');
  };
  return mt;
}

// growable indexed vertex buffer: position f32, normal i8, colour u16 (linear), uv f32 (+1024*tile in u), index u32
function BB(){const n=8192;return{p:new Float32Array(n*3),n:new Int8Array(n*3),c:new Uint16Array(n*3),uv:new Float32Array(n*2),ix:new Uint32Array(n*2),k:0,cap:n,ik:0,icap:n*2}}
function bGrow(g){const nc=g.cap*2;for(const[key,d,T]of[['p',3,Float32Array],['n',3,Int8Array],['c',3,Uint16Array],['uv',2,Float32Array]]){const a=new T(nc*d);a.set(g[key]);g[key]=a}g.cap=nc}
function bIdx(g,a,b,c){if(g.ik+3>g.icap){const a2=new Uint32Array(g.icap*2);a2.set(g.ix);g.ix=a2;g.icap*=2}g.ix[g.ik++]=a;g.ix[g.ik++]=b;g.ix[g.ik++]=c}
const c16=v=>v<=0?0:v>=1?65535:Math.round(v*65535);
function BV(g,x,y,z,nx,ny,nz,c,u,v,tl){
  if(g.k>=g.cap)bGrow(g);const i=g.k++,a=i*3,b=i*2,ao=0.8+0.2*Math.min(1,y/8);
  g.p[a]=x;g.p[a+1]=y;g.p[a+2]=z;g.n[a]=Math.round(nx*127);g.n[a+1]=Math.round(ny*127);g.n[a+2]=Math.round(nz*127);
  g.c[a]=c16(c[0]*ao);g.c[a+1]=c16(c[1]*ao);g.c[a+2]=c16(c[2]*ao);g.uv[b]=u+1024*tl;g.uv[b+1]=v;return i}
// flat-shaded polygon (3 or 4 coplanar points), wound so its normal faces (ox,oy,oz)
function bPoly(g,P,col,tl,ox,oy,oz){
  const A=P[0],B=P[1],Cc=P[2],ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=Cc[0]-A[0],vy=Cc[1]-A[1],vz=Cc[2]-A[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz);if(l<1e-9)return;nx/=l;ny/=l;nz/=l;
  const flip=nx*ox+ny*oy+nz*oz<0;if(flip){nx=-nx;ny=-ny;nz=-nz}
  const i0=g.k;for(const q of P)BV(g,q[0],q[1],q[2],nx,ny,nz,col,q[3],q[4],tl);
  if(flip){bIdx(g,i0,i0+2,i0+1);if(P.length===4)bIdx(g,i0,i0+3,i0+2)}else{bIdx(g,i0,i0+1,i0+2);if(P.length===4)bIdx(g,i0,i0+2,i0+3)}}
function bTri(g,A,B,Cc,col,tl,ox,oy,oz){bPoly(g,[A,B,Cc],col,tl,ox,oy,oz)}
function bQuad(g,A,B,Cc,Dd,col,tl,ox,oy,oz){bPoly(g,[A,B,Cc,Dd],col,tl,ox,oy,oz)}
function bWall(g,ax,az,bx,bz,nx,nz,y0,y1,u1,v0,v1,col,tl,u0){u0=u0||0;bQuad(g,[ax,y0,az,u0,v0],[bx,y0,bz,u1,v0],[bx,y1,bz,u1,v1],[ax,y1,az,u0,v1],col,tl,nx,0,nz)}
function bMesh(g,mat){
  const geo=new THREE.BufferGeometry(),k=g.k,rel=function(){this.array=null};
  geo.setAttribute('position',new THREE.BufferAttribute(g.p.slice(0,k*3),3));
  geo.setAttribute('normal',new THREE.BufferAttribute(g.n.slice(0,k*3),3,true).onUpload(rel));
  geo.setAttribute('color',new THREE.BufferAttribute(g.c.slice(0,k*3),3,true).onUpload(rel));
  geo.setAttribute('uv',new THREE.BufferAttribute(g.uv.slice(0,k*2),2).onUpload(rel));
  geo.setIndex(new THREE.BufferAttribute(g.ix.slice(0,g.ik),1));
  geo.computeBoundingSphere();return new THREE.Mesh(geo,mat)}
// box aligned to axis (ex,ez): centre cx,cz, half sizes hu,hv, from y0 to y1
function bBox(g,cx,cz,ex,ez,hu,hv,y0,y1,col,tl,top){
  const P=(u,v)=>[cx+ex*u-ez*v,cz+ez*u+ex*v];
  const c=[P(-hu,-hv),P(hu,-hv),P(hu,hv),P(-hu,hv)];
  for(let i=0;i<4;i++){const a=c[i],b=c[(i+1)%4],mx=(a[0]+b[0])/2-cx,mz=(a[1]+b[1])/2-cz;bWall(g,a[0],a[1],b[0],b[1],mx,mz,y0,y1,0.5,0.5,0.5,col,tl)}
  bQuad(g,[c[0][0],y1,c[0][1],0.5,0.5],[c[1][0],y1,c[1][1],0.5,0.5],[c[2][0],y1,c[2][1],0.5,0.5],[c[3][0],y1,c[3][1],0.5,0.5],top||col,tl,0,1,0)}
// append a three.js geometry (smooth normals) translated to (tx,ty,tz)
function bGeo(g,geo,tx,ty,tz,col,tl){
  const G=geo.index?geo.toNonIndexed():geo,p=G.attributes.position.array,n=G.attributes.normal.array;
  for(let i=0;i<p.length;i+=9){const i0=g.k;for(let j=0;j<9;j+=3)BV(g,p[i+j]+tx,p[i+j+1]+ty,p[i+j+2]+tz,n[i+j],n[i+j+1],n[i+j+2],col,0.5,0.5,tl);bIdx(g,i0,i0+1,i0+2)}}
// minimum-area oriented rectangle of a polygon
function polyOBB(pts){
  let best=null;const n=pts.length;
  for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.5)continue;
    const ex=(b[0]-a[0])/L,ez=(b[1]-a[1])/L;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
    for(const p of pts){const u=p[0]*ex+p[1]*ez,v=-p[0]*ez+p[1]*ex;if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v}
    const A=(u1-u0)*(v1-v0);if(!best||A<best.A){const cu=(u0+u1)/2,cv=(v0+v1)/2;best={A,ex,ez,hu:(u1-u0)/2,hv:(v1-v0)/2,cx:cu*ex-cv*ez,cz:cu*ez+cv*ex}}}
  if(best&&best.hv>best.hu){const t=best.hu;best.hu=best.hv;best.hv=t;const ex=best.ex;best.ex=-best.ez;best.ez=ex}
  return best}
// hip or gable roof over an oriented rectangle; walls end at h, eaves overhang by o
function bRoof(g,ob,h,slope,o,gable,col,wallCol,under){
  const{cx,cz,ex,ez,hu,hv}=ob,P=(u,v,yy,uu,vv)=>[cx+ex*u-ez*v,yy,cz+ez*u+ex*v,uu,vv];
  const rise=hv*slope,ye=h-slope*o,yr=h+rise,HU=hu+o,HV=hv+o,r=gable?HU:Math.max(0,hu-hv),sl=Math.sqrt(1+slope*slope)/4;
  const faces=[];
  faces.push([P(-HU,HV,ye,0,0),P(HU,HV,ye,2*HU/4,0),P(r,0,yr,(HU+r)/4,HV*sl),P(-r,0,yr,(HU-r)/4,HV*sl)]);
  faces.push([P(HU,-HV,ye,0,0),P(-HU,-HV,ye,2*HU/4,0),P(-r,0,yr,(HU+r)/4,HV*sl),P(r,0,yr,(HU-r)/4,HV*sl)]);
  if(!gable){faces.push([P(HU,HV,ye,0,0),P(HU,-HV,ye,2*HV/4,0),P(r,0,yr,HV/4,(HU-r)*sl)]);
             faces.push([P(-HU,-HV,ye,0,0),P(-HU,HV,ye,2*HV/4,0),P(-r,0,yr,HV/4,(HU-r)*sl)])}
  for(const f of faces){if(f.length===4)bQuad(g,f[0],f[1],f[2],f[3],col,AT.R_MET,0,1,0);else bTri(g,f[0],f[1],f[2],col,AT.R_MET,0,1,0)}
  if(under){const uc=under;for(const f of faces){if(f.length===4)bQuad(g,f[0],f[1],f[2],f[3],uc,AT.SOLID,0,-1,0);else bTri(g,f[0],f[1],f[2],uc,AT.SOLID,0,-1,0)}}
  if(gable)for(const s of[-1,1]){bTri(g,P(s*hu,-hv,h,0.5,0.5),P(s*hu,hv,h,0.5,0.5),P(s*hu,0,yr-0.02,0.5,0.5),wallCol,AT.SOLID,s*ex,0,s*ez)}
}
const lin=h=>hex(h).map(s2l);
const LINPAL={};function lpal(k){return LINPAL[k]||(LINPAL[k]=k.map(lin))}

function buildBuildings(){
  const CH=400,chunks=new Map(),bt=D.bt||'';
  const UNDER=lin('#4d4943'),DOME=lin('#2aa7b0'),GOLD=lin('#d8b25a'),WHITE=lin('#f1efe9');
  const fastRoof=Q.fastRoof;
  for(let bi=0;bi<D.blds.length;bi++){
    const b=D.blds[bi],h=b[0],n=(b.length-1)/2;if(n<3)continue;
    const k=TY[bt[bi]]?bt[bi]:'h',ty=TY[k];
    const pts=[];let cx=0,cz=0,A=0;
    for(let i=0;i<n;i++){const px=b[1+i*2],pz=b[2+i*2];pts.push([px,pz]);cx+=px;cz+=pz}
    for(let i=0;i<n;i++){const a=pts[i],c=pts[(i+1)%n];A+=a[0]*c[1]-c[0]*a[1]}
    cx/=n;cz/=n;const area=Math.abs(A)/2;
    if(lmSkip(cx,cz))continue;
    const key=Math.floor(cx/CH)+'_'+Math.floor(cz/CH);let g=chunks.get(key);if(!g)chunks.set(key,g=BB());
    const sh=0.93+rnd()*0.09,base=lpal(ty.pal)[Math.floor(rnd()*ty.pal.length)],wc=[base[0]*sh,base[1]*sh,base[2]*sh];
    const ob=(k==='h'||k==='a'||k==='m')?polyOBB(pts):null;
    const fill=ob?area/(4*ob.hu*ob.hv):0;
    const pitched=k==='h'&&ob&&fill>0.76&&n<=12&&ob.hv<9&&rnd()<0.78;
    const par=pitched?0:k==='h'?0:k==='g'?0.2:k==='i'?0.35:k==='c'?0.9:0.7;
    const gh=k==='h'&&h<5?h:Math.min(ty.gh||h,h);
    for(let i=0;i<n;i++){
      const ax=pts[i][0],az=pts[i][1],bx=pts[(i+1)%n][0],bz=pts[(i+1)%n][1];
      const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);if(L<0.05)continue;
      const id=bseg.length;bseg.push([ax,az,bx,bz]);addToGrid(bgrid,BC,ax,az,bx,bz,id);
      const nx=A>0?dz/L:-dz/L,nz=A>0?-dx/L:dx/L;
      const nb=Math.round(L/ty.bw);
      if(ty.wt){if(nb>=1)bWall(g,ax,az,bx,bz,nx,nz,0,h,nb/4,0,k==='m'?1:h/ty.hm,wc,ty.wt);else bWall(g,ax,az,bx,bz,nx,nz,0,h,0.5,0.5,0.5,wc,AT.SOLID)}
      else if(nb<1){bWall(g,ax,az,bx,bz,nx,nz,0,h,0.5,0.5,0.5,wc,AT.SOLID)}
      else{
        bWall(g,ax,az,bx,bz,nx,nz,0,gh,nb/4,0,1,wc,ty.gr);
        if(h>gh+1.2){const nf=Math.max(1,Math.round((h-gh)/ty.fh));bWall(g,ax,az,bx,bz,nx,nz,gh,h,nb/4,0,nf/4,wc,ty.up);
          if(k==='a'&&nb>=4&&Q.loggias){ // protruding glazed loggias stacked over the upper floors (bay 1 of every 4)
            const ux=dx/L,uz=dz/L,bwL=L/nb,D=1.15,sc=[wc[0]*0.9,wc[1]*0.9,wc[2]*0.9];
            for(let j=1;j<nb;j+=4){const s0=j*bwL+0.08,s1=(j+1)*bwL-0.08;
              const p0x=ax+ux*s0,p0z=az+uz*s0,p1x=ax+ux*s1,p1z=az+uz*s1,q0x=p0x+nx*D,q0z=p0z+nz*D,q1x=p1x+nx*D,q1z=p1z+nz*D,y0=gh+0.05,y1=h-0.05;
              bWall(g,q0x,q0z,q1x,q1z,nx,nz,y0,y1,0.5,0,nf/4,wc,ty.up,0.25);
              bWall(g,p0x,p0z,q0x,q0z,-ux,-uz,y0,y1,0.5,0.5,0.5,sc,AT.SOLID);bWall(g,q1x,q1z,p1x,p1z,ux,uz,y0,y1,0.5,0.5,0.5,sc,AT.SOLID);
              bQuad(g,[p0x,y1,p0z,.5,.5],[p1x,y1,p1z,.5,.5],[q1x,y1,q1z,.5,.5],[q0x,y1,q0z,.5,.5],sc,AT.SOLID,0,1,0);
              bQuad(g,[p0x,y0,p0z,.5,.5],[p1x,y0,p1z,.5,.5],[q1x,y0,q1z,.5,.5],[q0x,y0,q0z,.5,.5],[wc[0]*0.55,wc[1]*0.55,wc[2]*0.55],AT.SOLID,0,-1,0)}
          }}
        else if(h>gh+0.01)bWall(g,ax,az,bx,bz,nx,nz,gh,h,0.5,0.5,0.5,wc,AT.SOLID);
      }
      if(par){const pc=[wc[0]*1.03,wc[1]*1.03,wc[2]*1.03],ic=[wc[0]*0.62,wc[1]*0.62,wc[2]*0.62];
        bWall(g,ax,az,bx,bz,nx,nz,h,h+par,0.5,0.5,0.5,pc,AT.SOLID);bWall(g,ax,az,bx,bz,-nx,-nz,h,h+par,0.5,0.5,0.5,ic,AT.SOLID)}
    }
    if(pitched){
      const rc=lpal(ROOF_MET)[Math.floor(rnd()*ROOF_MET.length)],gable=rnd()<0.35;
      bRoof(g,ob,h,0.32+rnd()*0.16,0.35,gable,rc,wc,fastRoof?null:UNDER);
    }else{
      const rc=lpal(ROOF_FLAT)[Math.floor(rnd()*ROOF_FLAT.length)],x0=pts[0][0],z0=pts[0][1];
      const v2=pts.map(p=>new THREE.Vector2(p[0],p[1]));let tris=null;try{tris=THREE.ShapeUtils.triangulateShape(v2,[])}catch(e){}
      const ry=h+(par?0.05:0);
      if(tris)for(const t of tris){const q=t.map(j=>[pts[j][0],ry,pts[j][1],(pts[j][0]-x0)/8,(pts[j][1]-z0)/8]);bTri(g,q[0],q[1],q[2],rc,AT.R_FLAT,0,1,0)}
      if(k==='a'&&ob&&ob.hu>8){ // stair/lift housings + vents on Soviet blocks
        const cnt=Math.max(1,Math.round(ob.hu*2/24));
        for(let s=0;s<cnt;s++){const u=(s+0.5)/cnt*2*ob.hu-ob.hu;const bx2=ob.cx+ob.ex*u,bz2=ob.cz+ob.ez*u;bBox(g,bx2,bz2,ob.ex,ob.ez,1.7,Math.min(2.2,ob.hv*0.6),ry,ry+2.6,wc,AT.SOLID,rc)}
        for(let s=0;s<4;s++){const u=(rnd()*2-1)*ob.hu*0.85,v=(rnd()*2-1)*ob.hv*0.6;bBox(g,ob.cx+ob.ex*u-ob.ez*v,ob.cz+ob.ez*u+ob.ex*v,ob.ex,ob.ez,0.35,0.35,ry,ry+0.9,lin('#9a9893'),AT.SOLID)}
      }
      if(k==='m'&&ob){ // dome on a drum + a minaret
        const r=Math.max(3,Math.min(ob.hv*0.75,9));
        bGeo(g,new THREE.CylinderGeometry(r,r,1.8,20,1,true),ob.cx,ry+0.9,ob.cz,wc,AT.SOLID);
        bGeo(g,new THREE.SphereGeometry(r,20,10,0,Math.PI*2,0,Math.PI/2),ob.cx,ry+1.8,ob.cz,DOME,AT.SOLID);
        bGeo(g,new THREE.CylinderGeometry(0.12,0.3,2.2,8),ob.cx,ry+1.8+r+1.0,ob.cz,GOLD,AT.SOLID);
        const mu=ob.hu-1.6,mv=ob.hv-1.6,mx=ob.cx+ob.ex*mu-ob.ez*mv,mz=ob.cz+ob.ez*mu+ob.ex*mv,mh=h+18;
        bGeo(g,new THREE.CylinderGeometry(1.0,1.35,mh,14,1,true),mx,mh/2,mz,wc,AT.SOLID);
        bGeo(g,new THREE.CylinderGeometry(1.75,1.5,0.6,14),mx,mh-2.2,mz,DOME,AT.SOLID);
        bGeo(g,new THREE.CylinderGeometry(1.0,1.0,2.0,14,1,true),mx,mh+0.9,mz,WHITE,AT.SOLID);
        bGeo(g,new THREE.SphereGeometry(1.15,14,8,0,Math.PI*2,0,Math.PI/2),mx,mh+1.9,mz,DOME,AT.SOLID);
      }
    }
  }
  for(const g of chunks.values()){const m=bMesh(g,bldMat);m.castShadow=true;m.receiveShadow=true;scene.add(m)}
}
