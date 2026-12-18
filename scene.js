import * as THREE from './three.module.min.js';

const canvas = document.getElementById('scene');
const stage  = document.getElementById('stage');
const wrapEl = document.getElementById('heroWrap');
const fallback = document.getElementById('fallback');
const heroText = document.getElementById('heroText');
const hint = document.getElementById('scrollHint');

let renderer = null;
try{
  if(!window.WebGLRenderingContext) throw new Error('no webgl');
  renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, powerPreference:'high-performance'});
  if(!renderer.getContext()) throw new Error('no context');
}catch(err){ renderer = null; }

if(!renderer){
  if(canvas) canvas.style.display = 'none';
  if(fallback) fallback.hidden = false;
} else {
  start();
}

function start(){
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = Math.min(window.innerWidth, window.innerHeight) < 620;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  const target = new THREE.Vector3(0, 0.95, 0);
  camera.position.set(0, 1.15, 6.4);

  renderer.setClearAlpha(0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  scene.add(new THREE.HemisphereLight(0xffeaf1, 0x3a2028, 1.5));
  scene.add(new THREE.AmbientLight(0xffdfe6, 0.45));
  const key = new THREE.DirectionalLight(0xfff6ee, 2.3); key.position.set(2.6, 4.6, 4.8); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffd9e2, 1.15); fill.position.set(-4.6, 2.2, 2.2); scene.add(fill);
  const rim  = new THREE.DirectionalLight(0xd6e8ff, 1.0); rim.position.set(-1.6, 1.4, -5.0); scene.add(rim);

  const bouquet = new THREE.Group();
  bouquet.position.y = -0.34;
  scene.add(bouquet);

  function softShadowTexture(){
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(64,64,3,64,64,62);
    rg.addColorStop(0,'rgba(0,0,0,0.5)'); rg.addColorStop(.5,'rgba(0,0,0,0.2)'); rg.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0,0,128,128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.4,3.4),
    new THREE.MeshBasicMaterial({map:softShadowTexture(), transparent:true, depthWrite:false, opacity:.8}));
  shadow.rotation.x = -Math.PI/2; shadow.position.y = -1.62;
  scene.add(shadow);

  /* بتلة وردة: عريضة، مقعّرة، قمتها مستديرة */
  function petalGeometry(w, h, seg){
    const g = new THREE.PlaneGeometry(w, h, seg, seg);
    const pos = g.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x = pos.getX(i), y = pos.getY(i);
      const u = x/(w/2);
      const t = (y + h/2)/h;
      const wprof = t < 0.42
        ? 0.44 + 0.56*Math.sin(Math.PI/2*(t/0.42))
        : 1 - 0.17*Math.pow((t-0.42)/0.58, 2.1);
      const cup = 0.24*w*(1-u*u)*(0.55 + 0.45*t);
      const curl = 0.16*h*Math.pow(t,2.4);
      pos.setXYZ(i, u*(w/2)*wprof, y, cup + curl);
    }
    g.computeVertexNormals();
    g.translate(0, h/2, 0);
    return g;
  }

  const ROSES = [
    {p:[0.00, 0.62, 0.12], s:1.00, c:0},
    {p:[0.42, 0.46, 0.30], s:0.92, c:1},
    {p:[-0.44, 0.50, 0.26], s:0.90, c:2},
    {p:[0.10, 0.42, 0.56], s:0.86, c:1},
    {p:[-0.16, 0.36, 0.62], s:0.84, c:3},
    {p:[0.58, 0.20, -0.12], s:0.82, c:4},
    {p:[-0.60, 0.22, -0.08], s:0.80, c:0},
    {p:[0.30, 0.16, -0.50], s:0.78, c:2},
    {p:[-0.34, 0.14, -0.46], s:0.78, c:1},
    {p:[0.66, 0.48, 0.44], s:0.74, c:3},
    {p:[-0.70, 0.44, 0.36], s:0.72, c:4},
    {p:[0.02, 0.30, -0.66], s:0.74, c:0}
  ];
  const COLORS = [0xcf2f52, 0xe4577a, 0xf19cb2, 0xfae6e0, 0xa61f3c];
  const basePt = new THREE.Vector3(0, -1.46, 0);
  const roses = ROSES.map(r=>{
    const pos = new THREE.Vector3(r.p[0], r.p[1], r.p[2]);
    const dir = pos.clone().sub(basePt).normalize().multiplyScalar(0.55).add(new THREE.Vector3(0,0.85,0)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), dir);
    return {
      pos, dir, scale:r.s, color:COLORS[r.c],
      matrix:new THREE.Matrix4().compose(pos, q, new THREE.Vector3(r.s,r.s,r.s))
    };
  });

  const GOLDEN = 2.399963229728653;
  const HEAD_R = 0.40;
  roses.forEach((r,i)=>{
    r.petals = [];
    const N = 26;
    for(let k=0;k<N;k++){
      const yy = Math.max(-0.42, 1 - ((k+0.5)/N)*1.38);
      const theta = Math.acos(Math.min(1, yy));
      const rr = Math.sin(theta);
      const phi = k*GOLDEN + i*0.55;
      const nrm = new THREE.Vector3(Math.cos(phi)*rr, yy, Math.sin(phi)*rr).normalize();
      const pos = nrm.clone().multiplyScalar(HEAD_R*0.55);
      const up = new THREE.Vector3(0,1,0);
      const tangent = up.clone().sub(nrm.clone().multiplyScalar(up.dot(nrm)));
      if(tangent.lengthSq() < 0.001) tangent.set(0,0,1);
      tangent.normalize();
      const xAxis = new THREE.Vector3().crossVectors(tangent, nrm).normalize();
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, tangent, nrm));
      r.petals.push({
        pos, q,
        size: 0.30 + 0.26*(1 - yy*0.55),
        shade: 0.68 + 0.40*(yy*0.5 + 0.5)
      });
    }
  });
  const total = roses.reduce((s,r)=>s+r.petals.length,0);

  const petals = new THREE.InstancedMesh(
    petalGeometry(1, 0.82, 4),
    new THREE.MeshStandardMaterial({roughness:0.5, metalness:0.0, side:THREE.DoubleSide}),
    total
  );
  petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const colors = new Float32Array(total*3);
  const tmpC = new THREE.Color();
  let ci = 0;
  roses.forEach(r=>{
    tmpC.setHex(r.color);
    r.petals.forEach(pt=>{
      colors[ci*3] = Math.min(1, tmpC.r*pt.shade);
      colors[ci*3+1] = Math.min(1, tmpC.g*pt.shade);
      colors[ci*3+2] = Math.min(1, tmpC.b*pt.shade);
      ci++;
    });
  });
  petals.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
  bouquet.add(petals);

  const coreGeo = new THREE.SphereGeometry(0.062, 10, 8);
  const coreMat = new THREE.MeshStandardMaterial({color:0x9c2140, roughness:0.85});
  roses.forEach(r=>{
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.copy(r.pos).add(new THREE.Vector3(0, 0.05, 0));
    core.scale.setScalar(r.scale);
    bouquet.add(core);
  });

  const stemMat = new THREE.MeshStandardMaterial({color:0x4c7a46, roughness:0.88});
  const leafMat = new THREE.MeshStandardMaterial({color:0x3c6639, roughness:0.82, side:THREE.DoubleSide});
  const leafGeo = petalGeometry(0.22, 0.42, 3);

  roses.forEach((r,i)=>{
    const mid = basePt.clone().lerp(r.pos, 0.5).add(new THREE.Vector3((i%2?0.06:-0.06), -0.12, 0));
    const curve = new THREE.CatmullRomCurve3([basePt.clone(), mid, r.pos.clone().multiplyScalar(0.94)]);
    bouquet.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.016, 4, false), stemMat));
    r.leaves = [];
    for(let l=0;l<2;l++){
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.copy(curve.getPoint(0.62 + l*0.18));
      leaf.rotation.set(-Math.PI/2 + 0.75, i*1.9 + l*2.6, (l?0.5:-0.5));
      leaf.scale.setScalar(0.85 + (i%3)*0.14);
      bouquet.add(leaf);
      r.leaves.push(leaf);
    }
  });

  const wrapProfile = [[0.02,-1.56],[0.12,-1.50],[0.28,-1.16],[0.46,-0.78],[0.62,-0.40],[0.74,-0.06]]
    .map(p=>new THREE.Vector2(p[0],p[1]));

  function sheet(color, scale, phiStart, phiLen, segs){
    const geo = new THREE.LatheGeometry(wrapProfile, segs, phiStart, phiLen);
    const mat = new THREE.MeshStandardMaterial({color, roughness:0.97, metalness:0, side:THREE.DoubleSide, flatShading:true});
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(scale,1,scale);
    return mesh;
  }
  const wrapGroup = new THREE.Group();
  wrapGroup.add(sheet(0xe9cdb6, 0.99, 0, Math.PI*2, 11));
  wrapGroup.add(sheet(0xf7e9da, 1.0, 0.35, Math.PI*1.25, 7));
  wrapGroup.add(sheet(0xfdf3e8, 1.02, Math.PI*1.18, Math.PI*0.9, 6));
  wrapGroup.add(sheet(0xdcb79c, 0.96, Math.PI*0.55, Math.PI*0.75, 5));
  bouquet.add(wrapGroup);

  const ribbonMat = new THREE.MeshStandardMaterial({color:0xc02347, roughness:0.5, metalness:0.06, side:THREE.DoubleSide});
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.038, 8, 24), ribbonMat);
  band.rotation.x = Math.PI/2; band.position.y = -0.44; band.scale.set(1,1,0.94);
  bouquet.add(band);

  const bow = new THREE.Group();
  for(const s of [-1,1]){
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.038, 8, 20), ribbonMat);
    loop.scale.set(1, 0.62, 0.55);
    loop.rotation.z = s*0.42;
    loop.position.set(s*0.17, 0.03, 0);
    bow.add(loop);
    const tail = new THREE.Mesh(petalGeometry(0.14, 0.5, 3), ribbonMat);
    tail.position.set(s*0.08, -0.04, 0.02);
    tail.rotation.set(-0.25, 0, s*0.34 + Math.PI);
    bow.add(tail);
  }
  bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), ribbonMat));
  bow.position.set(0, -0.40, 0.60);
  bouquet.add(bow);

  const dustCount = isSmall ? 34 : 60;
  const dustPos = new Float32Array(dustCount*3);
  for(let i=0;i<dustCount;i++){
    dustPos[i*3] = (Math.random()-0.5)*6;
    dustPos[i*3+1] = (Math.random()-0.5)*4.6;
    dustPos[i*3+2] = (Math.random()-0.5)*3 - 0.4;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos,3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color:0xffdbe4, size:0.02, transparent:true, opacity:0.45, depthWrite:false, blending:THREE.AdditiveBlending
  }));
  scene.add(dust);

  const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
  const ease = t => t*t*(3-2*t);
  const AXIS_X = new THREE.Vector3(1,0,0);
  const AXIS_Y = new THREE.Vector3(0,1,0);

  const mTmp = new THREE.Matrix4(), mLocal = new THREE.Matrix4();
  const qTilt = new THREE.Quaternion(), qSpin = new THREE.Quaternion(), qOut = new THREE.Quaternion();
  const vPos = new THREE.Vector3(), vScale = new THREE.Vector3();

  function layoutPetals(open){
    let idx = 0;
    for(const r of roses){
      const eo = ease(clamp(open*1.2 - 0.12, 0, 1));
      for(const pt of r.petals){
        vPos.copy(pt.pos).multiplyScalar(0.55 + 0.55*eo);
        const sc = pt.size*(0.38 + 0.62*eo)*r.scale;
        vScale.set(sc, sc, sc);
        mLocal.compose(vPos, pt.q, vScale);
        mTmp.multiplyMatrices(r.matrix, mLocal);
        petals.setMatrixAt(idx++, mTmp);
      }
    }
    petals.instanceMatrix.needsUpdate = true;
  }

  let camY = 1.0;
  let panX = 0;

  function resize(){
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, isSmall ? 1.75 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    const aspect = w/h;
    camera.aspect = aspect;

    let scale, z, ty;
    panX = 0;
    if(aspect < 0.8){ scale = 0.72; z = 7.2; ty = 0.30; camY = 0.60; }
    else if(aspect < 1.25){ scale = 0.76; z = 6.8; ty = 0.34; camY = 0.66; }
    else { scale = 0.72; z = 6.4; ty = 0.40; camY = 0.70; }

    if(h < 780) scale *= 0.86;
    bouquet.scale.setScalar(scale);
    target.set(panX, ty, 0);
    camera.position.z = z;
    camera.position.y = camY;
    camera.position.x = panX;
    camera.updateProjectionMatrix();
    renderFrame();
  }

  const clock = new THREE.Clock();
  let intro = reduce ? 1 : 0;
  let progress = 0, rotX = 0, rotY = 0, tRotX = 0, tRotY = 0;

  function scrollProgress(){
    const total = wrapEl.offsetHeight - window.innerHeight;
    if(total <= 0) return 0;
    return clamp(-wrapEl.getBoundingClientRect().top / total, 0, 1);
  }

  function renderFrame(){
    const open = clamp(intro*0.82 + progress*0.46, 0, 1.04);
    layoutPetals(open);

    bouquet.rotation.y = progress*1.5 + intro*0.3 + rotY*0.5;
    bouquet.rotation.x = -0.04 + rotX*0.14;
    bouquet.position.y = -0.34 + Math.sin(clock.elapsedTime*0.7)*0.02;

    const grow = ease(clamp(progress*2.4 + intro*0.4, 0, 1));
    wrapGroup.scale.setScalar(0.66 + 0.34*grow);
    band.scale.set(0.66 + 0.34*grow, 0.66 + 0.34*grow, (0.66 + 0.34*grow)*0.94);
    bow.scale.setScalar(clamp((grow - 0.4)/0.6, 0.001, 1));

    const orbit = progress*0.75;
    camera.position.x = panX + Math.sin(orbit)*1.15 + rotX*0.45;
    camera.position.y = camY + Math.sin(orbit*0.8)*0.22 - progress*0.05;
    camera.lookAt(target);

    if(heroText){
      heroText.style.opacity = clamp(1 - progress*1.5, 0, 1);
      heroText.style.transform = 'translateY(' + (-progress*36) + 'px)';
    }
    if(hint) hint.style.opacity = clamp(1 - progress*3.4, 0, 1);

    renderer.render(scene, camera);
  }

  let running = true, visible = true;
  function loop(){
    requestAnimationFrame(loop);
    if(!running || !visible) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    progress += (scrollProgress() - progress) * Math.min(1, dt*6);
    if(intro < 1) intro = Math.min(1, intro + dt*0.6);
    rotX += (tRotX - rotX) * Math.min(1, dt*4);
    rotY += (tRotY - rotY) * Math.min(1, dt*4);
    dust.rotation.y += dt*0.02;
    renderFrame();
  }

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', ()=>setTimeout(resize, 250));

  if(reduce){
    progress = 0.42; intro = 1;
    renderFrame();
    window.addEventListener('scroll', ()=>{ progress = scrollProgress(); renderFrame(); }, {passive:true});
  } else {
    loop();
    new IntersectionObserver(es=>{ visible = es.some(e=>e.isIntersecting); }, {threshold:0}).observe(stage);
    document.addEventListener('visibilitychange', ()=>{ running = !document.hidden; clock.getDelta(); });
    window.addEventListener('pointermove', e=>{
      tRotX = (e.clientX/window.innerWidth - 0.5)*0.5;
      tRotY = (e.clientY/window.innerHeight - 0.5)*0.4;
    }, {passive:true});
  }

  resize();
}
