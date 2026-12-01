import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const MODEL_URL = "/models/courtside-player.glb";
const COURT_W = 15;
const COURT_L = 28;

function line(points, material, parent) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(...p)));
  const mesh = new THREE.Line(geometry, material);
  parent.add(mesh);
  return mesh;
}

function makeCourt(scene) {
  const court = new THREE.Group();
  scene.add(court);
  const wood = new THREE.MeshStandardMaterial({ color: 0xc89562, roughness: 0.42, metalness: 0.02 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(COURT_W, COURT_L), wood);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  court.add(floor);

  const plankMat = new THREE.LineBasicMaterial({ color: 0x805735, transparent: true, opacity: 0.24 });
  for (let x = -7; x <= 7; x += 0.75) line([[x,0.012,-14],[x,0.012,14]], plankMat, court);

  const paint = new THREE.LineBasicMaterial({ color: 0xf4e7d2, transparent: true, opacity: 0.92 });
  const addRect = (x1,z1,x2,z2) => line([[x1,.025,z1],[x2,.025,z1],[x2,.025,z2],[x1,.025,z2],[x1,.025,z1]],paint,court);
  addRect(-7.35,-13.35,7.35,13.35);
  line([[0,.026,-13.35],[0,.026,13.35]],paint,court);
  const circle = (cx,cz,r,start=0,end=Math.PI*2) => {
    const pts=[];
    for(let i=0;i<=80;i++){const a=start+(end-start)*i/80;pts.push([cx+Math.cos(a)*r,.028,cz+Math.sin(a)*r]);}
    line(pts,paint,court);
  };
  circle(0,0,1.8);
  [-1,1].forEach(side => {
    const z = side * 10.35;
    addRect(-2.45,side===1?z:side*13.35,2.45,side===1?side*13.35:z);
    circle(0,side*10.35,1.8,side===1?0:Math.PI,side===1?Math.PI:Math.PI*2);
    // Three-point arc and corner segments.
    const hoopZ = side*12.55;
    const arcPts=[];
    for(let i=0;i<=64;i++){
      const a=(i/64)*Math.PI;
      arcPts.push([Math.cos(a)*6.65,.03,hoopZ+side*Math.sin(a)*6.65]);
    }
    line(arcPts,paint,court);
    line([[-6.65,.03,side*13.35],[-6.65,.03,side*8.4]],paint,court);
    line([[6.65,.03,side*13.35],[6.65,.03,side*8.4]],paint,court);
    // Backboard support, glass and rim.
    const support = new THREE.Mesh(new THREE.BoxGeometry(.16,3.1,.16),new THREE.MeshStandardMaterial({color:0x33383c,metalness:.5,roughness:.4}));
    support.position.set(0,1.55,side*13.55); court.add(support);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.85,1.05,.09),new THREE.MeshStandardMaterial({color:0xdce7e8,transparent:true,opacity:.72,roughness:.2,metalness:.1}));
    board.position.set(0,3.55,side*13.12); board.castShadow=true; court.add(board);
    const target = new THREE.Mesh(new THREE.BoxGeometry(.58,.38,.025),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true}));
    target.position.set(0,3.25,side*13.055); court.add(target);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.23,.025,10,40),new THREE.MeshStandardMaterial({color:0xe34c37,metalness:.45,roughness:.35}));
    rim.rotation.x=Math.PI/2; rim.position.set(0,3.05,side*12.72); court.add(rim);
    const netMat = new THREE.LineBasicMaterial({color:0xf4f0e8,transparent:true,opacity:.58});
    for(let n=0;n<8;n++){
      const a=n*Math.PI/4;
      line([[Math.cos(a)*.22,3.02,side*12.72+Math.sin(a)*.22],[Math.cos(a)*.12,2.55,side*12.72+Math.sin(a)*.12]],netMat,court);
    }
  });
  const centerLogo = new THREE.Mesh(new THREE.RingGeometry(1.15,1.2,64),new THREE.MeshBasicMaterial({color:0xf0dfc7,transparent:true,opacity:.6,side:THREE.DoubleSide}));
  centerLogo.rotation.x=-Math.PI/2; centerLogo.position.y=.035; court.add(centerLogo);

  // Arena bowl with layered seating, crowd silhouettes, LED fascia and roof structure.
  const arena = new THREE.Mesh(new THREE.CylinderGeometry(24,24,12,96,1,true),new THREE.MeshStandardMaterial({color:0x111820,side:THREE.BackSide,roughness:.96}));
  arena.position.y=5.2; scene.add(arena);
  const standMats=[0x202a33,0x29343d,0x35414a].map(color=>new THREE.MeshStandardMaterial({color,roughness:.88}));
  for(let row=0;row<13;row++){
    const tier=new THREE.Mesh(new THREE.TorusGeometry(17.1+row*.43,.19,5,160),standMats[row%3]);
    tier.rotation.x=Math.PI/2;tier.position.y=1.35+row*.39;tier.scale.z=1.12;scene.add(tier);
  }
  const crowdGeo=new THREE.BoxGeometry(.16,.2,.12);
  const crowdMats=[0x68727a,0x9a9b92,0x5b6978,0x8b3838,0xb5a58b,0x303b49].map(color=>new THREE.MeshStandardMaterial({color,roughness:1}));
  crowdMats.forEach((mat,mi)=>{
    const inst=new THREE.InstancedMesh(crowdGeo,mat,184);
    const dummy=new THREE.Object3D();let n=0;
    for(let i=mi;i<1100;i+=crowdMats.length){
      const a=(i/1100)*Math.PI*2*9.5,row=i%13,radius=17.7+row*.43;
      dummy.position.set(Math.cos(a)*radius,1.7+row*.39+(i%3)*.05,Math.sin(a)*radius*1.12);
      dummy.rotation.y=-a;dummy.scale.set(1,1+(i%5)*.12,1);dummy.updateMatrix();inst.setMatrixAt(n++,dummy.matrix);
    }
    inst.count=n;inst.instanceMatrix.needsUpdate=true;scene.add(inst);
  });
  const fascia=new THREE.Mesh(new THREE.TorusGeometry(17.2,.28,8,160),new THREE.MeshStandardMaterial({color:0x171d23,emissive:0x351012,emissiveIntensity:.35,metalness:.35,roughness:.45}));
  fascia.rotation.x=Math.PI/2;fascia.position.y=1.25;fascia.scale.z=1.12;scene.add(fascia);
  const roof=new THREE.Mesh(new THREE.CylinderGeometry(23,23,.42,96),new THREE.MeshStandardMaterial({color:0x0b1015,metalness:.35,roughness:.72}));
  roof.position.y=11.2;scene.add(roof);
  for(let ring=0;ring<2;ring++){
    const truss=new THREE.Mesh(new THREE.TorusGeometry(19+ring*2,.09,6,128),new THREE.MeshStandardMaterial({color:0x48535b,metalness:.65,roughness:.38}));
    truss.rotation.x=Math.PI/2;truss.position.y=9.2+ring*.9;scene.add(truss);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=Math.cos(a)*15,z=Math.sin(a)*15;
    const housing=new THREE.Mesh(new THREE.BoxGeometry(1.25,.18,.42),new THREE.MeshStandardMaterial({color:0x202a32,metalness:.5,roughness:.35}));
    housing.position.set(x,8.7,z);housing.rotation.y=-a;scene.add(housing);
    const lamp=new THREE.PointLight(0xffe7cf,18,13,2);lamp.position.set(x,8.35,z);scene.add(lamp);
  }
  return court;
}

function makeBall() {
  const group=new THREE.Group();
  const orange=new THREE.MeshStandardMaterial({color:0xc87936,roughness:.78});
  const seam=new THREE.MeshStandardMaterial({color:0x2b211b,roughness:.9});
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(.24,32,24),orange);
  sphere.castShadow=true; sphere.receiveShadow=true; group.add(sphere);
  [0,Math.PI/2].forEach(rot=>{
    const t=new THREE.Mesh(new THREE.TorusGeometry(.242,.006,6,48),seam);
    t.rotation.y=rot; group.add(t);
  });
  const t=new THREE.Mesh(new THREE.TorusGeometry(.242,.006,6,48),seam);
  t.rotation.x=Math.PI/2; group.add(t);
  return group;
}

export default function TestCourt3D({ player, onExit }) {
  const mountRef=useRef(null);
  const gameRef=useRef(null);
  const [status,setStatus]=useState("READY");
  const [action,setAction]=useState("IDLE");
  const [help,setHelp]=useState(true);
  const [inputMode,setInputMode]=useState(()=>((navigator.maxTouchPoints>0 && window.matchMedia?.("(pointer: coarse)").matches) ? "touch" : "keyboard"));

  useEffect(()=>{
    const onPointer=(event)=>{ if(event.pointerType==="touch") setInputMode("touch"); };
    const onKey=(event)=>{ if(event.isTrusted && !["Shift","Control","Alt","Meta","CapsLock","Tab"].includes(event.key)) setInputMode("keyboard"); };
    window.addEventListener("pointerdown",onPointer,{passive:true});
    window.addEventListener("keydown",onKey);
    return()=>{window.removeEventListener("pointerdown",onPointer);window.removeEventListener("keydown",onKey);};
  },[]);

  useEffect(()=>{
    const host=mountRef.current;
    if(!host) return;
    let disposed=false, raf=0, mixer=null, activeAction=null, playerRoot=null, rig=null, clips=[], lastStatus="", bones=[];
    const clock=new THREE.Clock();
    const scene=new THREE.Scene();
    scene.background=new THREE.Color(0x111820);
    scene.fog=new THREE.Fog(0x111820,34,78);
    const camera=new THREE.PerspectiveCamera(48,1,.1,120);
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.28;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe5efff,0x443021,2.2));
    const key=new THREE.DirectionalLight(0xffe8d2,4.0); key.position.set(-7,13,5); key.castShadow=true; key.shadow.mapSize.set(2048,2048); key.shadow.camera.left=-20; key.shadow.camera.right=20; key.shadow.camera.top=20; key.shadow.camera.bottom=-20; scene.add(key);
    const fill=new THREE.DirectionalLight(0xb7d6ff,1.65); fill.position.set(8,8,-8); scene.add(fill);
    for(let i=0;i<6;i++){const l=new THREE.SpotLight(0xffffff,125,38,Math.PI/5,.72,1.2);l.position.set(-11+i*4.4,8,0);l.target.position.set(-11+i*4.4,0,0);scene.add(l,l.target);}
    const floorShadow=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x090d11,roughness:1}));
    floorShadow.rotation.x=-Math.PI/2;floorShadow.position.y=-.08;floorShadow.receiveShadow=true;scene.add(floorShadow);
    makeCourt(scene);

    const playerGroup=new THREE.Group(); scene.add(playerGroup); playerRoot=playerGroup;
    const fallback=new THREE.Mesh(new THREE.CapsuleGeometry(.36,1.05,8,16),new THREE.MeshStandardMaterial({color:player.skinTone||0x805640,roughness:.8}));
    fallback.position.y=1.05; fallback.castShadow=true; playerGroup.add(fallback);
    const ball=makeBall(); scene.add(ball);
    const state={x:0,z:5,vx:0,vz:0,heading:0,cameraHeading:0,dribble:false,shot:false,shotTime:0,ballVelocity:new THREE.Vector3(),ballOwned:true,moveX:0,moveZ:0,sprint:false,anim:"",pose:"idle",poseTime:0};
    gameRef.current={state,scene,camera,playerGroup};
    const loader=new GLTFLoader();
    loader.load(MODEL_URL,gltf=>{
      if(disposed)return;
      playerGroup.remove(fallback);
      rig=gltf.scene;
      const box=new THREE.Box3().setFromObject(rig);
      const size=box.getSize(new THREE.Vector3());
      const center=box.getCenter(new THREE.Vector3());
      const scale=1.92/Math.max(size.y,.001);
      rig.scale.setScalar(scale);
      rig.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
      rig.traverse(o=>{
        if(!o.isMesh)return;
        o.castShadow=true;o.receiveShadow=true;
        const mats=Array.isArray(o.material)?o.material:[o.material];
        mats.forEach(m=>{if(m.color)m.color.set(player.skinTone||"#805640");m.roughness=.82;m.metalness=0;});
      });
      // Simple game uniform layered onto the imported rig.
      const uniform=new THREE.Group();
      const red=new THREE.MeshStandardMaterial({color:0xb92f32,roughness:.7});
      const dark=new THREE.MeshStandardMaterial({color:0x171c22,roughness:.8});
      const white=new THREE.MeshStandardMaterial({color:0xf1e8dc,roughness:.6});
      const jersey=new THREE.Mesh(new THREE.CylinderGeometry(.245,.22,.66,32,1,true),red);
      jersey.position.y=1.17;uniform.add(jersey);
      const shorts=new THREE.Mesh(new THREE.CylinderGeometry(.23,.22,.36,32,1,true),dark);
      shorts.position.y=.64;uniform.add(shorts);
      const trim=new THREE.Mesh(new THREE.TorusGeometry(.225,.012,8,40),white);trim.rotation.x=Math.PI/2;trim.position.y=.84;uniform.add(trim);
      const canvas=document.createElement("canvas");canvas.width=128;canvas.height=128;
      const ctx=canvas.getContext("2d");ctx.fillStyle="#f7f1e8";ctx.font="900 94px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(String(player.jerseyNumber||23),64,66);
      const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
      const number=new THREE.Mesh(new THREE.PlaneGeometry(.19,.23),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));
      number.position.set(0,1.18,.249);uniform.add(number);rig.add(uniform);
      playerGroup.add(rig);
      clips=gltf.animations||[];
      rig.traverse(o=>{if(o.isBone && /spine|chest|upperarm|arm|forearm|hand|shoulder|neck|head/i.test(o.name)) bones.push({bone:o,name:o.name.toLowerCase(),base:o.rotation.clone()});});
      if(clips.length){
        mixer=new THREE.AnimationMixer(rig);
        const idle=gltf.animations.find(c=>/idle|standing/i.test(c.name))||gltf.animations[0];
        activeAction=mixer.clipAction(idle);activeAction.play();
      }
    },undefined,err=>console.warn("Player model failed to load in test court",err));

    const down=new Set();
    const keyDown=e=>{
      const key=e.key.toLowerCase();
      if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(key))e.preventDefault();
      down.add(key);
      if(key===" "){state.dribble=!state.dribble;state.pose=state.dribble?"dribble":"idle";state.poseTime=0;setAction(state.dribble?"DRIBBLING":"IDLE");}
      if(key==="e"&&!state.shot){state.pose="shoot";state.poseTime=0;state.shot=true;state.shotTime=0;state.ballOwned=false;state.ballVelocity.set(-Math.sin(state.heading)*8.5,5.4,-Math.cos(state.heading)*8.5);setAction("JUMP SHOT");}
      if(key==="q"&&state.ballOwned){state.pose="pass";state.poseTime=0;state.shot=true;state.shotTime=0;state.ballOwned=false;state.ballVelocity.set(-Math.sin(state.heading)*10,3.2,-Math.cos(state.heading)*10);setAction("PASS");}
      if(key==="f"&&state.ballOwned){state.pose="layup";state.poseTime=0;state.shot=true;state.shotTime=0;state.ballOwned=false;state.ballVelocity.set(-Math.sin(state.heading)*7.5,6.5,-Math.cos(state.heading)*7.5);setAction("LAYUP");}
      if(key==="j"){state.heading+=.85;state.pose="cross";state.poseTime=0;setAction("CROSSOVER");}
      if(key==="h")setHelp(v=>!v);
    };
    const keyUp=e=>down.delete(e.key.toLowerCase());
    window.addEventListener("keydown",keyDown);
    window.addEventListener("keyup",keyUp);

    const resize=()=>{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
    const observer=new ResizeObserver(resize);observer.observe(host);resize();

    const animate=()=>{
      const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;
      const forward=(down.has("w")||down.has("arrowup")?1:0)-(down.has("s")||down.has("arrowdown")?1:0)+state.moveZ;
      const sideways=(down.has("d")||down.has("arrowright")?1:0)-(down.has("a")||down.has("arrowleft")?1:0)+state.moveX;
      const moving=Math.abs(forward)+Math.abs(sideways)>.05;
      const sprint=down.has("shift")||state.sprint;
      const speed=sprint?7.3:4.5;
      const len=Math.hypot(sideways,forward)||1;
      const targetX=(sideways/len)*speed,targetZ=(-forward/len)*speed;
      state.vx=THREE.MathUtils.damp(state.vx,targetX, moving?11:7,dt);
      state.vz=THREE.MathUtils.damp(state.vz,targetZ,moving?11:7,dt);
      state.x=THREE.MathUtils.clamp(state.x+state.vx*dt,-6.5,6.5);
      state.z=THREE.MathUtils.clamp(state.z+state.vz*dt,-12.4,12.4);
      if(moving){state.heading=Math.atan2(state.vx,-state.vz);const nextStatus=sprint?"SPRINTING":"MOVING";if(nextStatus!==lastStatus){lastStatus=nextStatus;setStatus(nextStatus);}}
      else if(!state.shot&&lastStatus!=="READY"){lastStatus="READY";setStatus("READY");}
      playerGroup.position.set(state.x,0,state.z);
      playerGroup.rotation.y=state.heading;
      if(mixer){
        const next=moving?(sprint? "run":"walk"):"idle";
        const clip=gltfClipName(next);
        if(clip&&state.anim!==clip.name){const a=mixer.clipAction(clip);a.reset().fadeIn(.18).play();if(activeAction)activeAction.fadeOut(.18);activeAction=a;state.anim=clip.name;}
        mixer.update(dt);
      } else if(rig){
        rig.position.y=Math.abs(Math.sin(t*(moving?10:1.5)))*(moving?.035:.008);
      }
      if(rig&&bones.length){
        state.poseTime+=dt;
        bones.forEach(({bone,name,base})=>{
          bone.rotation.copy(base);
          const side=name.includes("left")?-1:1,pose=state.pose;
          if(/upperarm|shoulder/.test(name)){
            if(pose==="shoot"||pose==="layup")bone.rotation.x-=.95;
            else if(pose==="pass")bone.rotation.x-=.62;
            else if(pose==="dribble")bone.rotation.x+=.28*Math.sin(t*10)*side;
            else if(pose==="cross")bone.rotation.z+=.38*side;
            else if(moving)bone.rotation.x-=Math.sin(t*(sprint?13:9))*.16;
          }
          if(/forearm|lowerarm/.test(name)){
            if(pose==="shoot"||pose==="layup")bone.rotation.x-=1.05;
            else if(pose==="pass")bone.rotation.x-=.72;
            else if(pose==="dribble")bone.rotation.x+=.48*Math.max(0,Math.sin(t*10))*side;
            else if(pose==="cross")bone.rotation.x-=.35;
          }
          if(/spine|chest/.test(name)){
            if(pose==="shoot"||pose==="layup")bone.rotation.x-=.16;
            else if(pose==="dribble")bone.rotation.x+=.1;
            else if(moving)bone.rotation.x+=sprint? .09 : .035;
          }
          if(/head|neck/.test(name)&&moving)bone.rotation.y+=Math.sin(t*2)*.035;
        });
        if(["shoot","layup","pass","cross"].includes(state.pose)&&state.poseTime>.85){state.pose=state.dribble?"dribble":"idle";state.poseTime=0;}
      }
      if(state.ballOwned){
        const bounce=state.dribble?Math.abs(Math.sin(t*8))*.72:0;
        const side=state.dribble?.58:.38;
        ball.position.set(state.x+Math.cos(state.heading)*side, state.dribble?.28+bounce:1.0, state.z+Math.sin(state.heading)*side);
        ball.rotation.x+=dt*(state.dribble?8:1);
      } else if(state.shot){
        state.shotTime+=dt;
        ball.position.addScaledVector(state.ballVelocity,dt);
        state.ballVelocity.y-=9.8*dt;
        ball.rotation.x+=dt*8;
        if(ball.position.y<.24){ball.position.y=.24;state.ballVelocity.y=Math.abs(state.ballVelocity.y)*.48;state.ballVelocity.x*=.72;state.ballVelocity.z*=.72;}
        if(state.shotTime>2.5){state.shot=false;state.ballOwned=true;state.ballVelocity.set(0,0,0);state.pose=state.dribble?"dribble":"idle";setAction("IDLE");}
      }
      // Practice camera: stay behind the direction of travel and smoothly swing
      // around the player when they reverse direction, like a 2K broadcast-follow camera.
      if(moving){
        const desiredHeading=Math.atan2(state.vx,-state.vz);
        const delta=Math.atan2(Math.sin(desiredHeading-state.cameraHeading),Math.cos(desiredHeading-state.cameraHeading));
        state.cameraHeading+=delta*(1-Math.exp(-4.8*dt));
      }
      const cameraForward=new THREE.Vector3(-Math.sin(state.cameraHeading),0,-Math.cos(state.cameraHeading));
      const cameraBehind=cameraForward.clone().negate().multiplyScalar(6.8);
      const desiredCamera=new THREE.Vector3(state.x,2.9,state.z).add(cameraBehind);
      camera.position.lerp(desiredCamera,1-Math.exp(-3.8*dt));
      const look=new THREE.Vector3(state.x,1.45,state.z).add(cameraForward.multiplyScalar(3.2));
      camera.lookAt(look);
      renderer.render(scene,camera);
      raf=requestAnimationFrame(animate);
    };
    const gltfClipName=(term)=>clips.find(c=>c.name.toLowerCase().includes(term))||null;
    animate();

    return()=>{
      disposed=true;cancelAnimationFrame(raf);observer.disconnect();
      window.removeEventListener("keydown",keyDown);window.removeEventListener("keyup",keyUp);
      renderer.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map)m.map.dispose();m.dispose();});}});
      if(renderer.domElement.parentNode===host)host.removeChild(renderer.domElement);
    };
  },[player.skinTone,player.jerseyNumber]);

  const press=(key)=>{const g=gameRef.current;if(!g)return;g.state.moveX=key==="left"?-1:key==="right"?1:0;g.state.moveZ=key==="up"?-1:key==="down"?1:0;};
  const moveJoystick=(e)=>{
    const g=gameRef.current;if(!g)return;
    const rect=e.currentTarget.getBoundingClientRect();
    const dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2);
    const radius=rect.width*.34,dist=Math.hypot(dx,dy),scale=dist>radius?radius/dist:1;
    g.state.moveX=(dx*scale)/radius;g.state.moveZ=(dy*scale)/radius;
    const knob=e.currentTarget.querySelector(".court3d-stick-knob");
    if(knob)knob.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;
  };
  const releaseJoystick=(e)=>{
    const g=gameRef.current;if(g){g.state.moveX=0;g.state.moveZ=0;}
    const knob=e.currentTarget.querySelector(".court3d-stick-knob");
    if(knob)knob.style.transform="translate(0,0)";
  };
  const actionKey=(key)=>{window.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true}));};
  return <div className="court3d-screen" data-input-mode={inputMode}>
    <div className="court3d-topbar"><div className="court3d-brand"><b>COURTSIDE</b><span>LAB / 3D PLAYER TEST</span></div><button onClick={onExit}>← EXIT COURT</button></div>
    <div className="court3d-hud"><div><span>MYCAREER TEST</span><b>{player.name}</b><small>{player.position} · {player.overall} OVR · #{player.jerseyNumber}</small></div><div className="court3d-readout"><b>{status}</b><span>{action}</span></div><button className="court3d-help-toggle" onClick={()=>setHelp(v=>!v)}>CONTROLS {help?"−":"+"}</button></div>
    <div className="court3d-stage" ref={mountRef} aria-label="Interactive 3D basketball court"/>
    {help&&<div className="court3d-controls-legend"><span><b>W A S D</b> MOVE</span><span><b>SHIFT</b> SPRINT</span><span><b>SPACE</b> DRIBBLE</span><span><b>J</b> CROSSOVER</span><span><b>E</b> SHOOT</span><span><b>F</b> LAYUP</span><span><b>Q</b> PASS</span></div>}
    <div className="court3d-mobile">
      <div className="court3d-joystick" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);moveJoystick(e);}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))moveJoystick(e);}} onPointerUp={releaseJoystick} onPointerCancel={releaseJoystick}>
        <span className="court3d-stick-knob"/>
        <small>MOVE</small>
      </div>
      <div className="court3d-mobile-actions">
        <button className="court3d-action-sprint" onPointerDown={()=>{const g=gameRef.current;if(g)g.state.sprint=true;}} onPointerUp={()=>{const g=gameRef.current;if(g)g.state.sprint=false;}} onPointerLeave={()=>{const g=gameRef.current;if(g)g.state.sprint=false;}}>SPRINT</button>
        <button onClick={()=>actionKey(" ")}>DRIBBLE</button>
        <button onClick={()=>actionKey("j")}>CROSS</button>
        <button className="court3d-action-shoot" onClick={()=>actionKey("e")}>SHOOT</button>
        <button onClick={()=>actionKey("f")}>LAYUP</button>
        <button onClick={()=>actionKey("q")}>PASS</button>
      </div>
    </div>
    <div className="court3d-footnote">PROTOTYPE BUILD · GAMEPLAY PHYSICS AND ANIMATION ARE BEING ITERATED</div>
  </div>;
}
