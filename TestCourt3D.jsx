import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { addPlayerAppearance } from "./playerAppearance.js";
import { createFallbackCourtPlayer } from "./PlayerModel.jsx";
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

function makeCourt(scene, touchDevice = false) {
  const court = new THREE.Group();
  scene.add(court);
  const wood = new THREE.MeshStandardMaterial({ color: 0xb98250, roughness: 0.58, metalness: 0.01 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(COURT_W, COURT_L), wood);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  court.add(floor);

  const plankMat = new THREE.LineBasicMaterial({ color: 0x805735, transparent: true, opacity: 0.24 });
  for (let x = -7; x <= 7; x += 0.75) line([[x,0.012,-14],[x,0.012,14]], plankMat, court);

  const lanePaint = new THREE.MeshStandardMaterial({ color: 0x9b5e42, roughness: 0.72, transparent: true, opacity: 0.78 });
  [-1,1].forEach(side => {
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(4.9,5.7),lanePaint);
    lane.rotation.x=-Math.PI/2; lane.position.set(0,.018,side*10.5); court.add(lane);
  });
  const paint = new THREE.LineBasicMaterial({ color: 0xf2e7d7, transparent: true, opacity: 0.98 });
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
      arcPts.push([Math.cos(a)*6.65,.03,hoopZ-side*Math.sin(a)*6.65]);
    }
    line(arcPts,paint,court);
    line([[-6.65,.03,side*13.35],[-6.65,.03,side*8.4]],paint,court);
    line([[6.65,.03,side*13.35],[6.65,.03,side*8.4]],paint,court);
    // Use the authored basketball hoop model for the glass, steel rim, pole and base.
    // Its origin is calibrated so the rim center sits at regulation 10 ft / our 3.05 m.
    const hoop = new THREE.Group();
    hoop.name = `COURTSIDE_HOOP_${side}`;
    hoop.position.set(0,0,side*13.58);
    hoop.rotation.y = side === 1 ? Math.PI : 0;
    court.add(hoop);
    const hoopLoader = new GLTFLoader();
    hoopLoader.load("/models/courtside-hoop.glb", (gltf) => {
      const model = gltf.scene;
      model.traverse((node) => {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        materials.filter(Boolean).forEach((material) => {
          if ((material.name || "").toLowerCase() === "hoop_net") material.visible = false;
          if ((material.name || "").toLowerCase() === "backboard") {
            material.transparent = true;
            material.opacity = .28;
            material.side = THREE.DoubleSide;
            material.roughness = .2;
          }
        });
      });
      hoop.add(model);
    }, undefined, (error) => {
      console.warn("Using procedural hoop fallback", error);
      const steel = new THREE.MeshStandardMaterial({color:0x343a40,metalness:.72,roughness:.34});
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.83,1.06,.075),new THREE.MeshPhysicalMaterial({color:0xd9e8ed,transparent:true,opacity:.24,roughness:.16,side:THREE.DoubleSide}));
      board.position.set(0,3.43,.55); hoop.add(board);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(.23,.018,12,64),new THREE.MeshStandardMaterial({color:0xe64a36,metalness:.48,roughness:.28}));
      rim.rotation.x=Math.PI/2; rim.position.set(0,3.05,.86); hoop.add(rim);
      const pole = new THREE.Mesh(new THREE.BoxGeometry(.16,3.1,.16),steel);
      pole.position.set(0,1.55,-.55); hoop.add(pole);
    });
    const netGroup = new THREE.Group();
    netGroup.name = `NET_${side}`;
    netGroup.position.z = .86;
    hoop.add(netGroup);
    const netMat = new THREE.MeshStandardMaterial({color:0xf4f1e9,roughness:.86,side:THREE.DoubleSide});
    const ringMat = new THREE.MeshStandardMaterial({color:0xd8d5cf,roughness:.9});
    for(let n=0;n<20;n++){
      const a=(n/20)*Math.PI*2;
      const pts=[
        new THREE.Vector3(Math.cos(a)*.218,3.035,0),
        new THREE.Vector3(Math.cos(a)*.19,2.88,0),
        new THREE.Vector3(Math.cos(a)*.15,2.69,0),
        new THREE.Vector3(Math.cos(a)*.12,2.53,0)
      ];
      netGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),18,.0035,5,false),netMat));
    }
    [[3.0,.214],[2.85,.185],[2.68,.15],[2.53,.12]].forEach(([y,r])=>{
      const ring=new THREE.Mesh(new THREE.TorusGeometry(r,.003,5,48),ringMat);
      ring.rotation.x=Math.PI/2; ring.position.y=y; netGroup.add(ring);
    });
    hoop.userData.netGroup=netGroup;
    court.userData.hoops = court.userData.hoops || [];
    court.userData.hoops.push(hoop);
  });
  const centerLogo = new THREE.Mesh(new THREE.RingGeometry(1.15,1.2,64),new THREE.MeshBasicMaterial({color:0xf0dfc7,transparent:true,opacity:.6,side:THREE.DoubleSide}));
  centerLogo.rotation.x=-Math.PI/2; centerLogo.position.y=.035; court.add(centerLogo);

  // Modern indoor arena bowl: lower/upper decks, seat rows, crowd, LED ribbons and roof trusses.
  const shellMat=new THREE.MeshStandardMaterial({color:0x141d27,roughness:.94,side:THREE.DoubleSide});
  const shellParts=[
    [new THREE.BoxGeometry(43,12,1.4),[0,5.3,-21.5]],
    [new THREE.BoxGeometry(43,12,1.4),[0,5.3,21.5]],
    [new THREE.BoxGeometry(1.4,12,43),[-21.5,5.3,0]],
    [new THREE.BoxGeometry(1.4,12,43),[21.5,5.3,0]]
  ];
  shellParts.forEach(([geo,pos])=>{const m=new THREE.Mesh(geo,shellMat);m.position.set(...pos);scene.add(m);});
  const upperDeckMat=new THREE.MeshStandardMaterial({color:0x222d38,roughness:.9});
  const seatGeo=new THREE.BoxGeometry(.46,.2,.42);
  const seatMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.82});
  const seatCount=2*12*38+2*10*22;
  const seats=new THREE.InstancedMesh(seatGeo,seatMat,seatCount);
  const seatDummy=new THREE.Object3D();
  const seatColors=[0x343f4a,0x3e4a56,0x293440,0x4a3034,0x60666a,0x293b4b];
  let seatIndex=0;
  for(const side of [-1,1]){
    for(let row=0;row<12;row++){
      for(let col=0;col<38;col++){
        seatDummy.position.set(side*(8.35+row*.48),1.08+row*.32,-16.2+col*.86);
        seatDummy.rotation.set(0,side===1?-Math.PI/2:Math.PI/2,0);
        seatDummy.scale.set(1,1+row*.008,1);seatDummy.updateMatrix();
        seats.setMatrixAt(seatIndex,seatDummy.matrix);
        const color=seatColors[(row*7+col*3+(side===1?1:4))%seatColors.length];
        seats.setColorAt(seatIndex,new THREE.Color(color));seatIndex++;
      }
    }
    for(let row=0;row<10;row++){
      for(let col=0;col<22;col++){
        seatDummy.position.set(-8.8+col*.84,1.08+row*.32,side*(14.8+row*.48));
        seatDummy.rotation.set(0,side===1?Math.PI:0,0);
        seatDummy.scale.set(1,1,1);seatDummy.updateMatrix();
        seats.setMatrixAt(seatIndex,seatDummy.matrix);
        seats.setColorAt(seatIndex,new THREE.Color(seatColors[(row*5+col*2+2)%seatColors.length]));seatIndex++;
      }
    }
  }
  seats.count=seatIndex;seats.instanceMatrix.needsUpdate=true;if(seats.instanceColor)seats.instanceColor.needsUpdate=true;scene.add(seats);
  // Crowd silhouettes are intentionally restrained so they read as people without overwhelming the court.
  const crowdBodyGeo=new THREE.BoxGeometry(.17,.38,.15);
  const crowdHeadGeo=new THREE.SphereGeometry(.085,8,8);
  const crowdBodyMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});
  const crowdHeadMat=new THREE.MeshStandardMaterial({color:0xc49a78,roughness:1});
  const crowdCount=2*10*35+2*8*20;
  const bodies=new THREE.InstancedMesh(crowdBodyGeo,crowdBodyMat,crowdCount);
  const heads=new THREE.InstancedMesh(crowdHeadGeo,crowdHeadMat,crowdCount);
  const crowdColors=[0x65717a,0x9b3438,0xddd4c5,0x273d55,0x7c858b,0x4b5360,0xb18b67];
  let crowdIndex=0;
  for(const side of [-1,1]){
    for(let row=0;row<10;row++){
      for(let col=0;col<35;col++){
        const x=side*(8.08+row*.48),y=1.45+row*.32,z=-15.8+col*.91;
        seatDummy.position.set(x,y,z);seatDummy.rotation.set(0,side===1?-Math.PI/2:Math.PI/2,0);seatDummy.scale.set(1,1,1);seatDummy.updateMatrix();bodies.setMatrixAt(crowdIndex,seatDummy.matrix);
        seatDummy.position.set(x,y+.25,z);seatDummy.updateMatrix();heads.setMatrixAt(crowdIndex,seatDummy.matrix);
        bodies.setColorAt(crowdIndex,new THREE.Color(crowdColors[(row*11+col*7)%crowdColors.length]));
        crowdIndex++;
      }
    }
    for(let row=0;row<8;row++){
      for(let col=0;col<20;col++){
        const x=-8.3+col*.88,y=1.45+row*.32,z=side*(14.55+row*.48);
        seatDummy.position.set(x,y,z);seatDummy.rotation.set(0,side===1?Math.PI:0,0);seatDummy.scale.set(1,1,1);seatDummy.updateMatrix();bodies.setMatrixAt(crowdIndex,seatDummy.matrix);
        seatDummy.position.set(x,y+.25,z);seatDummy.updateMatrix();heads.setMatrixAt(crowdIndex,seatDummy.matrix);
        bodies.setColorAt(crowdIndex,new THREE.Color(crowdColors[(row*5+col*3+1)%crowdColors.length]));crowdIndex++;
      }
    }
  }
  bodies.count=crowdIndex;heads.count=crowdIndex;bodies.instanceMatrix.needsUpdate=true;heads.instanceMatrix.needsUpdate=true;if(bodies.instanceColor)bodies.instanceColor.needsUpdate=true;scene.add(bodies,heads);
  for(let deck=0;deck<2;deck++){
    const wall=new THREE.Mesh(new THREE.BoxGeometry(42,.42,1.2),upperDeckMat);
    wall.position.set(0,5.15+deck*2.5,-20.55);scene.add(wall);
    const wall2=wall.clone();wall2.position.z=20.55;scene.add(wall2);
    const sideWall=new THREE.Mesh(new THREE.BoxGeometry(1.2,.42,40),upperDeckMat);
    sideWall.position.set(-20.55,5.15+deck*2.5,0);scene.add(sideWall);
    const sideWall2=sideWall.clone();sideWall2.position.x=20.55;scene.add(sideWall2);
  }
  const ledMat=new THREE.MeshStandardMaterial({color:0x26181b,emissive:0x9c252a,emissiveIntensity:1.5,metalness:.25,roughness:.4});
  [[-7.78,.78,0,.18,.82,27.2],[7.78,.78,0,.18,.82,27.2],[0,.78,-13.72,14.8,.82,.18],[0,.78,13.72,14.8,.82,.18]].forEach(([x,y,z,w,h,d])=>{
    const panel=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),ledMat);panel.position.set(x,y,z);scene.add(panel);
  });
  const fascia=new THREE.Mesh(new THREE.BoxGeometry(39,.3,.45),new THREE.MeshStandardMaterial({color:0x151d26,emissive:0x253b51,emissiveIntensity:.7,metalness:.35,roughness:.4}));
  fascia.position.set(0,8.2,-20.3);scene.add(fascia);
  const fascia2=fascia.clone();fascia2.position.z=20.3;scene.add(fascia2);
  // Center-hung scoreboard and roof grid.
  const boardCore=new THREE.Mesh(new THREE.BoxGeometry(3.8,1.8,2.4),new THREE.MeshStandardMaterial({color:0x0b1117,metalness:.65,roughness:.34}));
  boardCore.position.set(0,9.3,0);scene.add(boardCore);
  const boardScreenMat=new THREE.MeshBasicMaterial({color:0x762b32});
  for(const z of [-1.22,1.22]){
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(3.2,1.15),boardScreenMat);
    screen.position.set(0,9.35,z);if(z<0)screen.rotation.y=Math.PI;scene.add(screen);
  }
  const roof=new THREE.Mesh(new THREE.BoxGeometry(45,.65,45),new THREE.MeshStandardMaterial({color:0x090f15,metalness:.45,roughness:.72}));
  // Keep the ceiling above the tall portrait camera so it never occludes the court.
  roof.position.y=16.6;scene.add(roof);
  for(let i=0;i<6;i++){
    const beam=new THREE.Mesh(new THREE.BoxGeometry(44,.12,.13),new THREE.MeshStandardMaterial({color:0x52606d,metalness:.72,roughness:.34}));
    beam.position.set(0,11.7,-18+i*7.2);scene.add(beam);
  }
  const ceilingLightCount=touchDevice?4:8;
  for(let i=0;i<ceilingLightCount;i++){
    const x=-16+i*(32/Math.max(1,ceilingLightCount-1));
    const housing=new THREE.Mesh(new THREE.BoxGeometry(1.2,.2,.48),new THREE.MeshStandardMaterial({color:0x202a32,metalness:.55,roughness:.34}));
    housing.position.set(x,11.95,0);scene.add(housing);
    const lamp=new THREE.SpotLight(0xffe6cb,touchDevice?58:95,34,Math.PI/4,.65,1.1);
    lamp.position.set(x,11.5,0);lamp.target.position.set(x,0,0);scene.add(lamp,lamp.target);
  }
  return court;
}

function makeBall() {
  const group=new THREE.Group();
  const orange=new THREE.MeshStandardMaterial({color:0xc87936,roughness:.78});
  const seam=new THREE.MeshStandardMaterial({color:0x2b211b,roughness:.9});
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(.12,32,24),orange);
  sphere.castShadow=true; sphere.receiveShadow=true; group.add(sphere);
  [0,Math.PI/2].forEach(rot=>{
    const t=new THREE.Mesh(new THREE.TorusGeometry(.122,.003,6,48),seam);
    t.rotation.y=rot; group.add(t);
  });
  const t=new THREE.Mesh(new THREE.TorusGeometry(.122,.003,6,48),seam);
  t.rotation.x=Math.PI/2; group.add(t);
  return group;
}

export default function TestCourt3D({ player, onExit }) {
  const mountRef=useRef(null);
  const gameRef=useRef(null);
  const [status,setStatus]=useState("READY");
  const [action,setAction]=useState("IDLE");
  const [help,setHelp]=useState(()=>!(navigator.maxTouchPoints>0 && window.matchMedia?.("(pointer: coarse)").matches));
  const [renderError,setRenderError]=useState("");
  const [shotMeter,setShotMeter]=useState(0);
  const [shotTempo,setShotTempo]=useState(100);
  const [score,setScore]=useState(0);
  const [shotResult,setShotResult]=useState("");
  const [adrenaline,setAdrenaline]=useState(100);
  const [stamina,setStamina]=useState(100);
  const [inputMode,setInputMode]=useState(()=>((navigator.maxTouchPoints>0 && window.matchMedia?.("(pointer: coarse)").matches) ? "touch" : "keyboard"));

  useEffect(()=>{
    const onPointer=(event)=>{ if(event.pointerType==="touch") setInputMode("touch"); };
    const onKey=(event)=>{ if(event.isTrusted && !["Shift","Control","Alt","Meta","CapsLock","Tab"].includes(event.key)) setInputMode("keyboard"); };
    const onGamepad=()=>setInputMode("controller");
    const onGamepadDisconnect=()=>{
      const connected=Array.from(navigator.getGamepads?.()||[]).some(pad=>pad&&pad.connected);
      if(!connected)setInputMode(window.matchMedia?.("(pointer: coarse)").matches?"touch":"keyboard");
    };
    window.addEventListener("pointerdown",onPointer,{passive:true});
    window.addEventListener("keydown",onKey);
    window.addEventListener("gamepadconnected",onGamepad);
    window.addEventListener("gamepaddisconnected",onGamepadDisconnect);
    return()=>{
      window.removeEventListener("pointerdown",onPointer);
      window.removeEventListener("keydown",onKey);
      window.removeEventListener("gamepadconnected",onGamepad);
      window.removeEventListener("gamepaddisconnected",onGamepadDisconnect);
    };
  },[]);

  useEffect(()=>{
    const host=mountRef.current;
    if(!host) return;
    let disposed=false, raf=0, mixer=null, activeAction=null, playerRoot=null, rig=null, clips=[], lastStatus="", bones=[], leftHandBone=null, rightHandBone=null;
    const clock=new THREE.Clock();
    const scene=new THREE.Scene();
    scene.background=new THREE.Color(0x101923);
    scene.fog=new THREE.Fog(0x101923,48,105);
    const camera=new THREE.PerspectiveCamera(64,1,.1,180);
    const touchDevice=window.matchMedia?.("(pointer: coarse)").matches||navigator.maxTouchPoints>0;
    let renderer;
    try {
      renderer=new THREE.WebGLRenderer({antialias:!touchDevice,alpha:false,powerPreference:"high-performance",failIfMajorPerformanceCaveat:false});
    } catch(error) {
      console.error("Courtside could not create a WebGL renderer",error);
      setRenderError("3D graphics could not start on this browser. Try reloading the court or opening it in a browser with WebGL enabled.");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,touchDevice?1:1.5));
    renderer.shadowMap.enabled=!touchDevice;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.18;
    renderer.setClearColor(0x101923,1);
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe7f0ff,0x493021,2.65));
    const key=new THREE.DirectionalLight(0xffe8d2,3.25); key.position.set(-8,16,7); key.castShadow=true; key.shadow.mapSize.set(touchDevice?1024:1536, touchDevice?1024:1536); key.shadow.camera.left=-22; key.shadow.camera.right=22; key.shadow.camera.top=22; key.shadow.camera.bottom=-22; scene.add(key);
    const fill=new THREE.DirectionalLight(0xb7d6ff,1.9); fill.position.set(10,10,-10); scene.add(fill);
    const rimLight=new THREE.DirectionalLight(0xffc1aa,1.35);rimLight.position.set(0,9,18);scene.add(rimLight);
    const arenaLightCount=touchDevice?3:6;
    for(let i=0;i<arenaLightCount;i++){
      const x=-11+i*(22/Math.max(1,arenaLightCount-1));
      const l=new THREE.SpotLight(0xffffff,touchDevice?78:125,38,Math.PI/5,.72,1.2);
      l.position.set(x,8,0);l.target.position.set(x,0,0);scene.add(l,l.target);
    }
    const floorShadow=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x111820,roughness:1}));
    floorShadow.rotation.x=-Math.PI/2;floorShadow.position.y=-.08;floorShadow.receiveShadow=true;scene.add(floorShadow);
    const court=makeCourt(scene,touchDevice);

    const playerGroup=new THREE.Group(); scene.add(playerGroup); playerRoot=playerGroup;
    const fallback=createFallbackCourtPlayer(player);
    playerGroup.add(fallback);
    const ball=makeBall(); scene.add(ball);
    const state={x:0,z:5,vx:0,vz:0,heading:Math.PI,attackDirection:1,cameraSide:1,cameraYaw:Math.PI,inputYaw:Math.PI,dribble:false,dribbleMode:false,handSide:1,crossFrom:1,crossTo:-1,crossTimer:0,crossDuration:.38,moveType:"",moveTimer:0,burstTimer:0,spinTimer:0,spinStart:0,spinAngle:Math.PI,moveHistory:[],lastDribbleKey:"",lastDribbleAt:0,shot:false,looseBall:false,shotTime:0,shotKind:"shoot",shotScored:false,shotQuality:1,shotOrigin:new THREE.Vector3(),shotCharge:0,chargeStart:0,isChargingShot:false,gatherApproachSpeed:0,gatherStridePhase:0,previousBallY:0,jumpTimer:0,jumpDuration:.56,jumpPower:.48,poseHold:0,cutTimer:0,cutSign:0,adrenaline:100,stamina:100,score:0,netPulse:0,netKickX:0,netKickZ:0,netContact:false,ballVelocity:new THREE.Vector3(),ballOwned:true,moveX:0,moveZ:0,sprint:false,protect:false,anim:"",pose:"idle",poseTime:0};
    gameRef.current={state,scene,camera,playerGroup};
    const initialPortrait=host.clientWidth/Math.max(1,host.clientHeight)<.82;
    const initialDistance=initialPortrait?11:8.3;
    const initialHeight=initialPortrait?7.5:6;
    const initialLookAhead=initialPortrait?5.5:4.3;
    camera.position.set(0,initialHeight,state.z-initialDistance);
    camera.lookAt(0,1.2,state.z+initialLookAhead);
    const loader=new GLTFLoader();
    // Use a real pebbled basketball with modeled seam channels; keep the procedural ball as fallback.
    loader.load("/models/courtside-basketball.glb",gltf=>{
      if(disposed)return;
      const model=gltf.scene;
      const bounds=new THREE.Box3().setFromObject(model);
      const dimensions=bounds.getSize(new THREE.Vector3());
      const center=bounds.getCenter(new THREE.Vector3());
      const scale=.24/Math.max(dimensions.x,dimensions.y,dimensions.z,.001);
      model.scale.setScalar(scale);
      model.position.copy(center).multiplyScalar(-scale);
      ball.clear();
      ball.add(model);
      model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    },undefined,err=>console.warn("Using procedural basketball fallback",err));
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
        mats.filter(Boolean).forEach(m=>{m.roughness=Math.min(m.roughness??.72,.88);m.metalness=0;});
      });
      addPlayerAppearance(rig, { skinTone: player.skinTone, jerseyNumber: player.jerseyNumber, hairColor: player.hairColor, hairStyle: player.hairStyle, jerseyColor: player.jerseyColor, shortsColor: player.shortsColor, shoeColor: player.shoeColor, sockColor: player.sockColor, showBall: false });
      playerGroup.add(rig);
      clips=gltf.animations||[];
      rig.traverse(o=>{
        if(!o.isBone)return;
        const boneName=o.name.toLowerCase();
        if(/right.?hand|hand.?r$/.test(boneName))rightHandBone=o;
        if(/left.?hand|hand.?l$/.test(boneName))leftHandBone=o;
        if(/hips|pelvis|spine|chest|upperarm|lowerarm|forearm|hand|shoulder|neck|head|upperleg|lowerleg|foot/i.test(o.name))bones.push({bone:o,name:boneName,base:o.rotation.clone()});
      });
      if(clips.length){
        mixer=new THREE.AnimationMixer(rig);
        const idle=gltf.animations.find(c=>/idle|standing/i.test(c.name))||gltf.animations[0];
        activeAction=mixer.clipAction(idle);activeAction.play();state.anim=idle.name;
      }
    },undefined,err=>console.warn("Player model failed to load in test court",err));

    const down=new Set();
    const previousPadButtons=new Map();
    let controllerPadId=null;
    let controllerMoveActive=false;
    let controllerHandleReady=true;
    let lastChargePaint=0;
    const releaseAllInputs=()=>{
      down.clear();
      state.moveX=0;state.moveZ=0;state.sprint=false;state.protect=false;
      if(state.isChargingShot){
        state.isChargingShot=false;state.shotCharge=0;setShotMeter(0);
      }
      if(state.pose==="protect"||state.pose==="gather"){
        state.pose=state.ballOwned&&state.dribble?"dribble":"idle";
        state.poseTime=0;
      }
      document.querySelectorAll(".court3d-stick-knob,.court3d-handle-knob").forEach(node=>{
        node.style.transform="translate(0,0)";
      });
    };
    const handleVisibilityChange=()=>{if(document.hidden)releaseAllInputs();};
    const beginShot=(kind="shoot")=>{
      if(!state.ballOwned||state.shot||state.isChargingShot)return;
      const hoopZ=state.attackDirection*12.72;
      const basketVector=new THREE.Vector3(-state.x,0,hoopZ-state.z);
      const basketDistance=basketVector.length();
      const approachSpeed=Math.hypot(state.vx,state.vz);
      const forward=new THREE.Vector3(-Math.sin(state.heading),0,-Math.cos(state.heading));
      const attackingBasket=basketDistance>.001&&forward.dot(basketVector.normalize())>.52;
      // Hold-to-shoot is context-sensitive: while driving into the restricted
      // area it gathers a layup, otherwise it gathers a jump shot.
      if(kind==="shoot"&&basketDistance<5.8&&approachSpeed>1.05&&attackingBasket)kind="layup";
      if(kind==="layup"&&basketDistance>5.8){
        setAction("TOO FAR · DRIVE CLOSER TO THE RIM");
        return;
      }
      setShotResult("");
      state.moveTimer=0;
      state.isChargingShot=true;
      state.shotKind=kind;
      state.chargeStart=clock.elapsedTime;
      state.gatherApproachSpeed=Math.hypot(state.vx,state.vz);
      state.gatherStridePhase=state.gatherApproachSpeed>.35
        ? clock.elapsedTime*(state.sprint||down.has("shift")?12:8.4)
        : 0;
      setShotTempo(0);
      state.pose="gather";
      state.poseTime=0;
      setAction(kind==="layup"?"GATHERING · FINISH":"GATHERING · RELEASE TO SHOOT");
    };
    const launchBall=(kind,charge=.64)=>{
      if(!state.ballOwned||state.shot)return;
      setShotResult("");
      const right=new THREE.Vector3(Math.cos(state.heading),0,-Math.sin(state.heading));
      const forward=new THREE.Vector3(-Math.sin(state.heading),0,-Math.cos(state.heading));
      state.jumpDuration=kind==="dunk"?.52:kind==="layup"?.48:kind==="pass"?0:.56;
      state.jumpPower=kind==="dunk"?.94:kind==="layup"?.78:kind==="pass"?0:.46;
      state.jumpTimer=state.jumpDuration;
      state.poseHold=kind==="pass"?.32:kind==="dunk"?.56:.78;
      state.shotOrigin.set(state.x,0,state.z);
      const start=new THREE.Vector3(state.x,(kind==="dunk"?1.72:kind==="layup"?1.32:1.36)+state.jumpPower*(kind==="dunk"?.80:.72),state.z)
        .addScaledVector(right,.34*state.handSide)
        .addScaledVector(forward,.22);
      const releaseHand=state.handSide>0?rightHandBone:leftHandBone;
      if(releaseHand&&rig){
        rig.updateWorldMatrix(true,true);
        const handPosition=releaseHand.getWorldPosition(new THREE.Vector3());
        start.x=handPosition.x+forward.x*.11;
        start.z=handPosition.z+forward.z*.11;
        // Keep the hand-derived release point, but lift it above the neutral
        // A-pose hand height into the jump-shot/layup gather window.
        start.y=Math.max(start.y,handPosition.y+(kind==="dunk"?.66:kind==="layup"?.38:.34));
      }
      let target;
      let flightTime;
      let quality=1;
      let timingQuality=1;
      let tempoQuality=1;
      if(kind==="pass"){
        target=start.clone().addScaledVector(forward,8.8);
        target.y=1.25;
        flightTime=.62;
        setShotTempo(100);
      }else if(kind==="dunk"){
        // A dunk is a direct finish animation, not a jump-shot timing check.
        target=new THREE.Vector3(0,3.02,state.attackDirection*12.72);
        flightTime=.46;
        quality=1;
        timingQuality=1;
        tempoQuality=1;
        setShotTempo(100);
      }else{
        // Courtside's two-part release model: hold duration controls timing,
        // while approach pace + foot-plant phase control shot tempo. They are
        // independent so a perfectly-timed release can still be off-balance.
        const idealRelease=.66;
        timingQuality=THREE.MathUtils.clamp(1-Math.abs(charge-idealRelease)*1.5,.42,1);
        const approach=state.gatherApproachSpeed;
        const idealApproach=kind==="layup"?4.0:(approach>.85?2.25:.20);
        const approachQuality=THREE.MathUtils.clamp(1-Math.abs(approach-idealApproach)/7.5,.58,1);
        const plantQuality=1-Math.abs(Math.sin(state.gatherStridePhase))*.07;
        tempoQuality=THREE.MathUtils.clamp(approachQuality*plantQuality,.55,1);
        quality=timingQuality*tempoQuality;
        setShotTempo(Math.round(tempoQuality*100));
        const distance=Math.hypot(state.x,state.z-state.attackDirection*12.72);
        const aimError=(1-quality)*.54;
        target=new THREE.Vector3(state.handSide*aimError,3.02,state.attackDirection*12.72);
        flightTime=THREE.MathUtils.clamp(distance/(kind==="layup"?8.8:8.25),kind==="layup"?.58:.82,kind==="layup"?1.12:1.52);
      }
      state.pose=kind==="pass"?"pass":kind==="dunk"?"dunk":kind==="layup"?"layup":"shoot";
      state.poseTime=0;
      state.shot=true;
      state.shotTime=0;
      state.shotKind=kind;
      state.shotScored=false;
      state.netContact=false;
      state.shotQuality=quality;
      state.previousBallY=start.y;
      state.ballOwned=false;
      state.isChargingShot=false;
      state.shotCharge=0;
      setAction(kind==="pass"?"PASS RELEASE":kind==="dunk"?(state.dunkStyle==="standing"?"STANDING DUNK":"DRIVING DUNK"):quality>.92?"GREEN RELEASE · ON TEMPO":tempoQuality<.72?"OFF-TEMPO RELEASE":quality>.76?"GOOD RELEASE":"EARLY / LATE RELEASE");
      if(kind!=="pass")setStatus(kind==="dunk"?"FINISH":quality>.92?"GREEN":tempoQuality<.72?"OFF TEMPO":"SHOT");
      state.ballVelocity.set(
        (target.x-start.x)/flightTime,
        (target.y-start.y+4.905*flightTime*flightTime)/flightTime,
        (target.z-start.z)/flightTime
      );
      ball.position.copy(start);
    };
    const getActiveBallSide=()=>{
      if(state.crossTimer<=0)return state.handSide;
      const progress=THREE.MathUtils.clamp(1-state.crossTimer/(state.crossDuration||.38),0,1);
      const from=state.crossFrom;
      const opposite=-Math.sign(from||state.handSide);
      if(state.moveType==="double"){
        if(progress<.5)return THREE.MathUtils.lerp(from,opposite,THREE.MathUtils.smoothstep(progress,0,.5));
        return THREE.MathUtils.lerp(opposite,state.crossTo,THREE.MathUtils.smoothstep(progress,.5,1));
      }
      return THREE.MathUtils.lerp(from,state.crossTo,progress*progress*(3-2*progress));
    };
    const moveCross=(style="crossover")=>{
      if(!state.ballOwned||state.shot||state.isChargingShot)return;
      // Let the next input interrupt an in-flight move. Start from the hand
      // the ball is travelling toward so combos stay continuous.
      const currentSide=getActiveBallSide();
      const startHand=Math.sign(currentSide)||state.handSide;
      state.handSide=startHand;
      state.moveTimer=0;
      state.poseHold=0;
      state.crossFrom=currentSide;
      state.crossTo=style==="double"?startHand:-startHand;
      state.crossTimer=style==="behind-back"?.42:style==="explosive"?.31:style==="tween"?.44:style==="double"?.56:.38;
      state.crossDuration=state.crossTimer;
      state.moveType=style;
      state.moveTimer=state.crossTimer;
      state.pose=style==="behind-back"?"behind-back":"cross";
      state.poseTime=0;
      if(state.sprint||down.has("shift")){
        const forward=new THREE.Vector3(-Math.sin(state.heading),0,-Math.cos(state.heading));
        // 2K-style move-then-burst: a handle input creates a short acceleration
        // window when the player immediately commits to the left-stick drive.
        state.burstTimer=.42;
        state.vx+=forward.x*1.05;
        state.vz+=forward.z*1.05;
      }
      const labels={"behind-back":"BEHIND THE BACK","explosive":"EXPLOSIVE CROSS","tween":"BETWEEN THE LEGS","double":"DOUBLE CROSSOVER","misdirection":"MISDIRECTION"};
      setAction(labels[style]||"CROSSOVER");
    };
    const handleMove=(key)=>{
      if(!state.ballOwned||state.shot)return;
      const now=clock.elapsedTime;
      if(state.crossTimer>0){
        state.handSide=Math.sign(getActiveBallSide())||state.handSide;
        state.crossTimer=0;
        state.moveTimer=0;
      }
      const moving=Math.hypot(state.vx,state.vz)>.5;
      const sprint=(state.sprint||down.has("shift"))&&state.stamina>0;
      state.poseHold=0;
      const moveCost=key==="v"?13:key==="x"?10:8;
      if(state.adrenaline<moveCost){setAction("ADRENALINE LOW · RESET YOUR HANDLE");return;}
      state.adrenaline=Math.max(0,state.adrenaline-moveCost);
      setAdrenaline(state.adrenaline);
      state.moveHistory=(state.moveHistory||[]).filter(item=>now-item.time<.48);
      state.moveHistory.push({key,time:now});
      state.moveHistory=state.moveHistory.slice(-3);
      const sequence=state.moveHistory.map(item=>item.key).join("");
      if(sequence==="zxc"||sequence==="cxz"){
        state.crossTimer=0;
        state.moveTimer=0;
        state.spinTimer=.62;
        state.spinDuration=.62;
        state.spinStart=state.heading;
        state.spinAngle=Math.PI*2;
        state.pose="spin";
        state.poseTime=0;
        state.moveType="combo-spin";
        setAction("COMBINATION SPIN");
      }else if(key==="c"||key==="z"){
        if(state.lastDribbleKey==="x"&&now-state.lastDribbleAt<.34){
          moveCross("behind-back");
        }else if(state.lastDribbleKey==="v"&&now-state.lastDribbleAt<.34){
          moveCross("tween");
          setAction("DOUBLE TWEEN · BETWEEN THE LEGS");
        }else if((state.lastDribbleKey==="c"||state.lastDribbleKey==="z")&&state.lastDribbleKey!==key&&now-state.lastDribbleAt<.30){
          moveCross("tween");
          setAction("BETWEEN THE LEGS");
        }else{
          const hesiKey=state.handSide>0?"c":"z";
          const doubleTap=state.lastDribbleKey===key&&now-state.lastDribbleAt<.34;
          const lateralInput=(down.has("d")?1:0)-(down.has("a")?1:0)+state.moveX;
          if(sprint&&Math.abs(lateralInput)>.25){
            const right=new THREE.Vector3(Math.cos(state.heading),0,-Math.sin(state.heading));
            const forward=new THREE.Vector3(-Math.sin(state.heading),0,-Math.cos(state.heading));
            const direction=Math.sign(lateralInput);
            moveCross("misdirection");
            state.vx+=right.x*direction*2.5+forward.x*1.05;
            state.vz+=right.z*direction*2.5+forward.z*1.05;
            setAction("MISDIRECTION · BURST");
          }else if(key!==hesiKey){
            moveCross(sprint?"explosive":"crossover");
          }else if(doubleTap){
            moveCross("double");
          }else{
            state.moveType=sprint?"push-hesi":moving?"moving-hesi":"hesi";
            state.moveTimer=.34;
            state.pose="hesi";
            state.poseTime=0;
            state.vx*=sprint?.76:.52;
            state.vz*=sprint?.76:.52;
            setAction(sprint?"EXPLOSIVE HESITATION":"HESITATION");
          }
        }
      }else if(key==="x"){
        const combo=state.lastDribbleKey==="c"||state.lastDribbleKey==="z";
        if(combo&&now-state.lastDribbleAt<.28){
          moveCross("behind-back");
        }else{
          const doubleTap=state.lastDribbleKey==="x"&&now-state.lastDribbleAt<.38;
          const forward=new THREE.Vector3(-Math.sin(state.heading),0,-Math.cos(state.heading));
          const power=doubleTap?4.5:3.2;
          state.vx-=forward.x*power;
          state.vz-=forward.z*power;
          state.moveType=doubleTap?"snatchback":"stepback";
          state.moveTimer=doubleTap?.48:.38;
          state.pose=doubleTap?"snatchback":"stepback";
          state.poseTime=0;
          setAction(doubleTap?"SNATCHBACK":"STEPBACK");
        }
      }else if(key==="v"){
        const doubleTap=state.lastDribbleKey==="v"&&now-state.lastDribbleAt<.38;
        const lateralInput=(down.has("d")?1:0)-(down.has("a")?1:0)+state.moveX;
        if(doubleTap){
          state.crossFrom=state.handSide;
          state.crossTo=state.handSide;
          state.crossDuration=.54;
          state.crossTimer=.54;
          state.moveTimer=.54;
          state.moveType="shammgod";
          state.pose="cross";
          state.poseTime=0;
          setAction("SHAMMGOD");
        }else if(sprint&&Math.abs(lateralInput)>.25){
          const right=new THREE.Vector3(Math.cos(state.heading),0,-Math.sin(state.heading));
          const direction=Math.sign(lateralInput);
          state.moveType="curry-slide";
          state.moveTimer=.48;
          state.pose="stepback";
          state.poseTime=0;
          state.vx+=right.x*direction*3.35;
          state.vz+=right.z*direction*3.35;
          setAction("CURRY SLIDE");
        }else{
          state.moveType="half-spin";
          state.spinTimer=.42;
          state.spinDuration=.42;
          state.spinStart=state.heading;
          state.spinAngle=Math.PI;
          state.pose="spin";
          state.poseTime=0;
          setAction("HALF SPIN");
        }
      }
      state.lastDribbleKey=key;
      state.lastDribbleAt=now;
    };
    const switchBallHand=()=>{
      if(!state.ballOwned||state.shot||state.crossTimer>0)return;
      state.moveTimer=0;
      state.poseHold=0;
      state.crossFrom=state.handSide;
      state.crossTo=-state.handSide;
      state.crossDuration=.24;
      state.crossTimer=.24;
      state.moveTimer=.24;
      state.moveType="switch-hand";
      state.pose="cross";
      state.poseTime=0;
      setAction("SWITCH HAND");
    };
    const keyDown=e=>{
      const key=e.key.toLowerCase();
      if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(key))e.preventDefault();
      const movementKeys=["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"];
      if(movementKeys.includes(key)&&![...down].some(k=>movementKeys.includes(k)))state.inputYaw=state.cameraYaw;
      if(down.has(key))return;
      down.add(key);
      // Shot cancel: any fresh basketball action can break the gather before
      // release, then flow directly into the next movement or dribble input.
      if(state.isChargingShot&&!["e","f","shift"].includes(key)){
        state.isChargingShot=false;
        state.shotCharge=0;
        state.pose=state.dribble?"dribble":"idle";
        state.poseTime=0;
        state.poseHold=0;
        setShotMeter(0);
        setAction("SHOT CANCELLED · PLAY ON");
      }
      if(key===" "){
        const hoopZ=state.attackDirection*12.72;
        const distance=Math.hypot(state.x,state.z-hoopZ);
        const speed=Math.hypot(state.vx,state.vz);
        const forward=new THREE.Vector3(-Math.sin(state.heading),0,-Math.cos(state.heading));
        const toHoop=new THREE.Vector3(-state.x,0,hoopZ-state.z);
        const attacking=toHoop.length()>.001&&forward.dot(toHoop.clone().normalize())>.30;
        const standingDunk=distance<2.15&&speed<.85;
        const drivingDunk=(state.sprint||down.has("shift"))&&distance<4.25&&speed>.75&&attacking;
        if(standingDunk||drivingDunk){
          if(standingDunk&&!attacking)state.heading=Math.atan2(-toHoop.x,-toHoop.z);
          state.dunkStyle=standingDunk?"standing":"driving";
          state.gatherApproachSpeed=speed;
          state.gatherStridePhase=clock.elapsedTime*12;
          launchBall("dunk");
        }else if(state.sprint||down.has("shift")){
          setAction("DUNK ATTEMPT · GET CLOSER AND DRIVE AT THE RIM");
        }else{
          state.dribbleMode=!state.dribbleMode;
          if(state.ballOwned&&!state.dribbleMode)state.pose="idle";
          setAction(state.dribbleMode?"CONTROLLED DRIBBLE":"BALL GATHERED");
        }
      }
      if(key==="e")beginShot("shoot");
      if(key==="f"){
        const hoopZ=state.attackDirection*12.72;
        const toHoop=new THREE.Vector3(-state.x,0,hoopZ-state.z);
        const distance=toHoop.length();
        const speed=Math.hypot(state.vx,state.vz);
        const forward=new THREE.Vector3(-Math.sin(state.heading),0,-Math.cos(state.heading));
        const attacking=distance>.001&&forward.dot(toHoop.clone().normalize())>.30;
        const standingDunk=distance<2.15&&speed<.85;
        const drivingDunk=(state.sprint||down.has("shift"))&&distance<4.25&&speed>.75&&attacking;
        if(standingDunk||drivingDunk){
          if(standingDunk&&!attacking)state.heading=Math.atan2(-toHoop.x,-toHoop.z);
          state.dunkStyle=standingDunk?"standing":"driving";
          state.gatherApproachSpeed=speed;
          state.gatherStridePhase=clock.elapsedTime*12;
          launchBall("dunk");
        }else beginShot("layup");
      }
      if(key==="q")launchBall("pass");
      if(key==="j"&&state.ballOwned&&!state.shot&&!state.isChargingShot){
        state.dribbleMode=true;
        state.moveType="size-up";
        state.moveTimer=.82;
        state.pose="dribble";
        state.poseTime=0;
        setAction("CONTROLLED SIZE-UP");
      }
      if(key==="h")switchBallHand();
      if(key==="g"&&state.ballOwned){state.protect=true;state.pose="protect";setAction("QUICK PROTECT · SHIELD THE BALL");}
      if(key==="c"||key==="z"||key==="x"||key==="v")handleMove(key);
    };
    const keyUp=e=>{
      const key=e.key.toLowerCase();
      down.delete(key);
      if(key==="g"){state.protect=false;state.pose=state.dribble?"dribble":"idle";}
      if(key==="e"||key==="f"){
        if(state.isChargingShot){
          const charge=Math.max(0,clock.elapsedTime-state.chargeStart);
          const kind=state.shotKind;
          state.isChargingShot=false;
          if(charge<.16){
            state.pose="pump-fake";
            state.poseTime=0;
            state.poseHold=.38;
            setShotTempo(100);
            setAction("PUMP FAKE");
          }else{
            launchBall(kind,charge);
          }
        }
      }
      const movementKeys=["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"];
      if(![...down].some(k=>movementKeys.includes(k)))state.inputYaw=state.cameraYaw;
    };
    window.addEventListener("keydown",keyDown);
    window.addEventListener("keyup",keyUp);
    window.addEventListener("blur",releaseAllInputs);
    document.addEventListener("visibilitychange",handleVisibilityChange);

    const resize=()=>{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<.58?84:w/h<.9?70:52;camera.updateProjectionMatrix();};
    const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;observer?.observe(host);window.addEventListener("resize",resize);resize();

    const animate=()=>{
      const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;
      const gamepads=navigator.getGamepads?Array.from(navigator.getGamepads()):[];
      const controller=gamepads.find(pad=>pad&&pad.connected)||null;
      if(controller){
        if(controllerPadId!==controller.index){
          controllerPadId=controller.index;
          previousPadButtons.clear();
          controllerMoveActive=false;
          controllerHandleReady=true;
          setInputMode("controller");
        }
        const deadzone=(value,zone=.14)=>Math.abs(value)<zone?0:Math.sign(value)*(Math.abs(value)-zone)/(1-zone);
        const moveX=deadzone(controller.axes?.[0]||0);
        const moveZ=deadzone(controller.axes?.[1]||0);
        const movingStick=Math.hypot(moveX,moveZ)>.08;
        if(movingStick&&!controllerMoveActive)state.inputYaw=state.cameraYaw;
        state.moveX=moveX;
        state.moveZ=moveZ;
        controllerMoveActive=movingStick;
        if(!movingStick)state.inputYaw=state.cameraYaw;
        // Standard gamepad: right trigger sprints.
        state.sprint=!!controller.buttons?.[7]?.pressed;

        // Standard layout: A/Cross pass, B/Circle protect, X/Square shoot,
        // Y/Triangle finish, LB/L1 switch hand, RB/R1 size-up.
        const actions=[["q",0],["g",1],["e",2],["f",3]];
        actions.forEach(([key,index])=>{
          const pressed=!!controller.buttons?.[index]?.pressed;
          const wasPressed=!!previousPadButtons.get(index);
          if(pressed&&!wasPressed)keyDown({key,preventDefault(){}});
          else if(!pressed&&wasPressed)keyUp({key});
          previousPadButtons.set(index,pressed);
        });
        [4,5].forEach((index)=>{
          const pressed=!!controller.buttons?.[index]?.pressed;
          const wasPressed=!!previousPadButtons.get(index);
          const key=index===4?"h":"j";
          if(pressed&&!wasPressed)keyDown({key,preventDefault(){}});
          else if(!pressed&&wasPressed)keyUp({key});
          previousPadButtons.set(index,pressed);
        });

        // Right-stick flicks are discrete moves. Re-centering arms the next
        // flick so chained dribble inputs can be made without a button menu.
        const handleX=deadzone(controller.axes?.[2]||0,.22);
        const handleY=deadzone(controller.axes?.[3]||0,.22);
        const controllerActivity=controller.buttons?.some(button=>button.pressed)
          ||(controller.axes||[]).some(axis=>Math.abs(axis)>.24);
        if(controllerActivity)setInputMode("controller");

        // Practical's current reference supports both D-pad sequences and
        // right-stick gestures. Handle each D-pad press edge once so rapid
        // sequences feed the same move-history buffer as keyboard inputs.
        const dpadMoves=[[12,"v"],[13,"x"],[14,"z"],[15,"c"]];
        dpadMoves.forEach(([index,key])=>{
          const pressed=!!controller.buttons?.[index]?.pressed;
          const wasPressed=!!previousPadButtons.get(index);
          if(pressed&&!wasPressed)handleMove(key);
          previousPadButtons.set(index,pressed);
        });

        // Right-stick flicks are the alternate move path. Holding RT while
        // combining left-stick direction converts compatible moves to bursts.
        const handleMagnitude=Math.hypot(handleX,handleY);
        if(handleMagnitude<.28)controllerHandleReady=true;
        else if(handleMagnitude>.68&&controllerHandleReady){
          const key=Math.abs(handleX)>Math.abs(handleY)
            ?(handleX>0?"c":"z")
            :(handleY>0?"x":"v");
          handleMove(key);
          controllerHandleReady=false;
        }
      }else if(controllerPadId!==null){
        previousPadButtons.forEach((pressed,index)=>{
          if(!pressed)return;
          const keys={0:"q",1:"g",2:"e",3:"f",4:"h",5:"j"};
          if(keys[index])keyUp({key:keys[index]});
        });
        previousPadButtons.clear();
        controllerPadId=null;
        controllerMoveActive=false;
        controllerHandleReady=true;
        state.moveX=0;
        state.moveZ=0;
        state.sprint=false;
        state.inputYaw=state.cameraYaw;
        setInputMode(window.matchMedia?.("(pointer: coarse)").matches?"touch":"keyboard");
      }
      const forward=(down.has("w")||down.has("arrowup")?1:0)-(down.has("s")||down.has("arrowdown")?1:0)-state.moveZ;
      const sideways=(down.has("d")||down.has("arrowright")?1:0)-(down.has("a")||down.has("arrowleft")?1:0)+state.moveX;
      const shotPlant=(state.isChargingShot&&state.shotKind!=="layup")||(state.shot&&(state.shotKind==="shoot"||state.shotKind==="pass"));
      const moving=!shotPlant&&Math.hypot(forward,sideways)>.05;
      let sprint=(down.has("shift")||state.sprint)&&state.stamina>0;
      if(sprint)state.stamina=Math.max(0,state.stamina-dt*8.5);
      else state.stamina=Math.min(100,state.stamina+dt*6.5);
      if(Math.abs(state.stamina-(state._lastStaminaUI??100))>2.5){
        state._lastStaminaUI=state.stamina;
        setStamina(state.stamina);
      }
      const canRegenAdrenaline=state.moveTimer<=0&&state.crossTimer<=0&&state.spinTimer<=0&&!sprint;
      if(canRegenAdrenaline){
        state.adrenaline=Math.min(100,state.adrenaline+dt*15);
        if(Math.abs(state.adrenaline-(state._lastAdrenalineUI??100))>2.5){
          state._lastAdrenalineUI=state.adrenaline;
          setAdrenaline(state.adrenaline);
        }
      }
      const wasDribbling=state.dribble;
      state.dribble=state.ballOwned&&!state.isChargingShot&&(moving||state.dribbleMode);
      if(state.dribble&&!wasDribbling&&state.pose==="idle")state.pose="dribble";
      if(!state.dribble&&wasDribbling&&state.pose==="dribble")state.pose="idle";
      if(state.burstTimer>0)state.burstTimer=Math.max(0,state.burstTimer-dt);
      const burstActive=state.burstTimer>0&&moving&&!state.protect;
      const speed=state.protect?2.35:(sprint?7.15:4.2)*(burstActive?1.18:1);
      const len=Math.hypot(sideways,forward)||1;
      const inputRightX=Math.cos(state.inputYaw),inputRightZ=-Math.sin(state.inputYaw);
      const inputForwardX=-Math.sin(state.inputYaw),inputForwardZ=-Math.cos(state.inputYaw);
      const targetX=shotPlant?0:((inputRightX*sideways+inputForwardX*forward)/len)*speed;
      const targetZ=shotPlant?0:((inputRightZ*sideways+inputForwardZ*forward)/len)*speed;
      state.vx=THREE.MathUtils.damp(state.vx,targetX,moving?10:7.5,dt);
      state.vz=THREE.MathUtils.damp(state.vz,targetZ,moving?10:7.5,dt);
      state.x=THREE.MathUtils.clamp(state.x+state.vx*dt,-6.5,6.5);
      state.z=THREE.MathUtils.clamp(state.z+state.vz*dt,-12.4,12.4);
      if(moving&&!state.isChargingShot){
        const targetHeading=Math.atan2(state.vx,-state.vz);
        const turnDelta=Math.atan2(Math.sin(targetHeading-state.heading),Math.cos(targetHeading-state.heading));
        if(Math.abs(turnDelta)>.72&&Math.hypot(state.vx,state.vz)>1.6&&state.cutTimer<.04){
          state.cutTimer=.24;
          state.cutSign=Math.sign(turnDelta);
        }
        state.heading+=turnDelta*(1-Math.exp(-9.5*dt));
        const nextStatus=sprint?"SPRINTING":"MOVING";
        if(nextStatus!==lastStatus){lastStatus=nextStatus;setStatus(nextStatus);}
      }
      else if(!state.shot&&lastStatus!=="READY"){lastStatus="READY";setStatus("READY");}

      if(state.cutTimer>0)state.cutTimer=Math.max(0,state.cutTimer-dt);
      if(state.moveTimer>0){
        state.moveTimer=Math.max(0,state.moveTimer-dt);
        if(state.moveTimer===0&&state.crossTimer<=0&&state.spinTimer<=0){
          state.moveType="";
          state.pose=state.dribble?"dribble":"idle";
          state.poseTime=0;
        }
      }
      if(state.crossTimer>0){
        state.crossTimer=Math.max(0,state.crossTimer-dt);
        if(state.crossTimer===0){
          state.handSide=state.crossTo;
          if(state.moveTimer<=0){state.moveType="";state.pose=state.dribble?"dribble":"idle";}
        }
      }
      if(state.spinTimer>0){
        state.spinTimer=Math.max(0,state.spinTimer-dt);
        const p=1-state.spinTimer/(state.spinDuration||.58);
        state.heading=state.spinStart+p*state.spinAngle;
        if(state.spinTimer===0){
          state.moveType="";
          state.pose=state.dribble?"dribble":"idle";
        }
      }
      let jumpHeight=0;
      if(state.jumpTimer>0){
        state.jumpTimer=Math.max(0,state.jumpTimer-dt);
        const p=1-state.jumpTimer/state.jumpDuration;
        jumpHeight=state.jumpPower*4*p*(1-p);
      }
      if(state.poseHold>0){
        state.poseHold=Math.max(0,state.poseHold-dt);
        if(state.poseHold===0&&!state.isChargingShot){
          state.pose=state.ballOwned&&state.dribble?"dribble":"idle";
          state.poseTime=0;
        }
      }
      playerGroup.position.set(state.x,jumpHeight,state.z);
      playerGroup.rotation.y=state.heading+Math.PI;

      // Remove last frame's additive offsets before the animation mixer writes
      // the new clip pose. This keeps locomotion clips as the base layer.
      if(rig&&bones.length){
        bones.forEach(({bone})=>{
          const previousOffset=bone.userData.courtsideOffsetQuat;
          if(previousOffset)bone.quaternion.multiply(previousOffset.clone().invert());
        });
      }
      if(mixer){
        const next=state.isChargingShot&&state.shotKind!=="layup"?"idle":moving?(sprint?"run":"walk"):"idle";
        const clip=gltfClipName(next);
        if(clip&&state.anim!==clip.name){
          const a=mixer.clipAction(clip);
          a.reset().fadeIn(.16).play();
          if(activeAction)activeAction.fadeOut(.16);
          activeAction=a;
          state.anim=clip.name;
        }
        mixer.update(dt);
      }else if(rig){
        rig.position.y=Math.abs(Math.sin(t*(moving?9.5:1.5)))*(moving?.025:.006);
      }

      // Procedural upper-body layer is additive on top of the rigged Idle/Walk/Run clips.
      // One complete dribble cycle is a hand-to-floor-to-hand arc. The ball
      // is released near the hand, accelerates toward the floor, rebounds,
      // then briefly reconnects at the top of the next cycle.
      const dribbleCycle=(t*(sprint?2.05:1.72))%1;
      const dribblePhase=dribbleCycle*Math.PI*2+(state.handSide<0?Math.PI:0);
      if(rig&&bones.length){
        state.poseTime+=dt;
        const dribbleLift=Math.sin(dribbleCycle*Math.PI);
        const moveBlend=state.moveTimer>0?Math.min(1,state.moveTimer/.18):0;
        const cutProgress=state.cutTimer>0?1-state.cutTimer/.24:0;
        const cutBlend=Math.sin(cutProgress*Math.PI);
        bones.forEach(({bone,name})=>{
          const previous=bone.userData.courtsideOffset||[0,0,0];
          let ox=0,oy=0,oz=0;
          const isLeft=/_l$|left/.test(name);
          const activeHand=state.handSide>0?!isLeft:isLeft;
          if(/upperarm|shoulder/.test(name)){
            if(state.pose==="dunk")ox=activeHand?-1.32:-.94;
            else if(state.pose==="shoot"||state.pose==="layup")ox=activeHand?-.95:-.48;
            else if(state.pose==="gather")ox=activeHand?-.78:-.28;
            else if(state.pose==="pump-fake")ox=activeHand?-.58:-.24;
            else if(state.pose==="pass")ox=activeHand?-.74:-.22;
            else if(state.pose==="protect")ox=activeHand?-.42:-.22;
            else if(state.pose==="dribble")ox=activeHand?-.38+dribbleLift*.09:-.07;
            else if(state.pose==="cross"||state.pose==="behind-back")oz=(isLeft?1:-1)*.32;
            else if(state.pose==="hesi")ox=activeHand?-.46:-.08;
            else if(state.pose==="stepback"||state.pose==="snatchback")ox=activeHand?-.20:.08;
            else if(state.pose==="spin")oz=(isLeft?1:-1)*.2;
            else if(moving)ox=-Math.sin(t*(sprint?12:8.4))*.17;
          }
          if(/forearm|lowerarm/.test(name)){
            if(state.pose==="dunk")ox=activeHand?-1.42:-1.02;
            else if(state.pose==="shoot"||state.pose==="layup")ox=activeHand?-1.05:-.62;
            else if(state.pose==="gather")ox=activeHand?-.86:-.44;
            else if(state.pose==="pump-fake")ox=activeHand?-.72:-.30;
            else if(state.pose==="pass")ox=activeHand?-.72:-.24;
            else if(state.pose==="protect")ox=activeHand?.28:-.18;
            else if(state.pose==="dribble")ox=activeHand?.26+(1-dribbleLift)*.34:.035;
            else if(state.pose==="cross"||state.pose==="behind-back")ox=-.42;
            else if(state.pose==="hesi")ox=activeHand?-.55:-.08;
            else if(state.pose==="stepback"||state.pose==="snatchback")ox=activeHand?-.38:0;
          }
          if(/hand/.test(name)){
            if(state.pose==="dunk"){
              ox=activeHand?-.48:-.18;
              oy=activeHand?-.08:.02;
            }else if(state.pose==="shoot"||state.pose==="layup"){
              ox=activeHand?-.30:-.08;
              oy=activeHand?.08:0;
            }else if(state.pose==="gather"){
              ox=activeHand?-.16:-.05;
            }else if(state.pose==="pass"){
              ox=activeHand?-.24:-.08;
            }else if(state.pose==="dribble"){
              ox=activeHand?.12+dribbleLift*.12:0;
            }else if(state.pose==="protect"){
              ox=activeHand?-.12:0;
            }
          }
          if(/spine|chest/.test(name)){
            if(state.pose==="dunk")ox=-.22;
            else if(state.pose==="shoot"||state.pose==="layup")ox=-.18;
            else if(state.pose==="gather")ox=-.12;
            else if(state.pose==="dribble")ox=.10;
            else if(state.pose==="hesi")ox=-.08;
            else if(state.pose==="stepback"||state.pose==="snatchback")ox=.12;
            else if(moving)ox=sprint?.11:.045;
          }
          if(/hips|pelvis/.test(name)){
            if(state.pose==="dribble"||state.pose==="hesi"||state.pose==="gather")ox=.10;
            if(state.pose==="stepback"||state.pose==="snatchback")ox=-.11;
            if(moving)oz=Math.sin(t*(sprint?12:8.5))*.025;
            oz+=state.cutSign*.10*cutBlend;
          }
          if(/upperleg|thigh/.test(name)){
            if(state.pose==="dribble"||state.pose==="hesi")ox=.08+(isLeft?1:-1)*Math.sin(dribblePhase)*.045;
            if(state.pose==="cross"||state.pose==="behind-back")ox=.15;
            if(state.pose==="stepback"||state.pose==="snatchback")ox=-.17;
            if(state.pose==="spin")oz=(isLeft?1:-1)*.11;
            if(cutBlend>0&&(isLeft===(state.cutSign>0)))ox+=.24*cutBlend;
            if(state.jumpTimer>0)ox=-.22;
          }
          if(/lowerleg|calf/.test(name)){
            if(state.pose==="dribble"||state.pose==="hesi")ox=.12+(1-dribbleLift)*.16;
            if(state.pose==="cross"||state.pose==="behind-back")ox=.20;
            if(state.pose==="stepback"||state.pose==="snatchback")ox=.24;
            if(cutBlend>0&&(isLeft===(state.cutSign>0)))ox-=.34*cutBlend;
            if(state.jumpTimer>0)ox=.32;
          }
          if(/foot/.test(name)){
            if(state.pose==="dribble")ox=-.04;
            if(state.pose==="spin")oz=(isLeft?1:-1)*.16;
            if(cutBlend>0&&(isLeft===(state.cutSign>0)))oz-=state.cutSign*.18*cutBlend;
            if(state.jumpTimer>0)ox=-.18;
          }
          if(/head|neck/.test(name)&&moving)oy=Math.sin(t*2.1)*.035;
          // Smooth procedural overrides into and out of animation clips so
          // chained moves transition instead of snapping between static poses.
          const smoothX=THREE.MathUtils.damp(previous[0],ox,17,dt);
          const smoothY=THREE.MathUtils.damp(previous[1],oy,17,dt);
          const smoothZ=THREE.MathUtils.damp(previous[2],oz,17,dt);
          const offsetQuat=new THREE.Quaternion().setFromEuler(new THREE.Euler(smoothX,smoothY,smoothZ));
          bone.quaternion.multiply(offsetQuat);
          bone.userData.courtsideOffset=[smoothX,smoothY,smoothZ];
          bone.userData.courtsideOffsetQuat=offsetQuat;
        });
      }

      if(state.isChargingShot){
        state.shotCharge=THREE.MathUtils.clamp((t-state.chargeStart)/1.05,0,1);
        if(t-lastChargePaint>.045){setShotMeter(state.shotCharge);lastChargePaint=t;}
      }else if(state.shotCharge!==0){
        state.shotCharge=0;
        setShotMeter(0);
      }

      if(state.ballOwned){
        const right=new THREE.Vector3(Math.cos(state.heading),0,-Math.sin(state.heading));
        const forwardBall=new THREE.Vector3(-Math.sin(state.heading),0,-Math.cos(state.heading));
        const crossProgress=state.crossTimer>0?1-state.crossTimer/(state.crossDuration||.38):1;
        const crossEase=crossProgress*crossProgress*(3-2*crossProgress);
        let activeSide=state.crossTimer>0?THREE.MathUtils.lerp(state.crossFrom,state.crossTo,crossEase):state.handSide;
        if(state.crossTimer>0&&state.moveType==="double"){
          const opposite=-Math.sign(state.crossFrom||state.handSide);
          activeSide=crossProgress<.5
            ?THREE.MathUtils.lerp(state.crossFrom,opposite,THREE.MathUtils.smoothstep(crossProgress,0,.5))
            :THREE.MathUtils.lerp(opposite,state.crossTo,THREE.MathUtils.smoothstep(crossProgress,.5,1));
        }
        let ballSide=state.dribble?activeSide*.52:activeSide*.36;
        let ballForward=state.dribble?.30:.20;
        if(state.protect){ballSide=-activeSide*.42;ballForward=-.10;}
        if(state.moveType==="behind-back"){ballSide=activeSide*.45;ballForward=-.16;}
        if(state.moveType==="tween"){ballSide=activeSide*.28;ballForward=.48;}
        if(state.moveType==="shammgod"){
          const p=1-state.crossTimer/(state.crossDuration||.54);
          ballSide=activeSide*.52-activeSide*Math.sin(p*Math.PI)*.78;
          ballForward=.34+Math.sin(p*Math.PI)*.16;
        }
        if(state.moveType==="curry-slide"){ballSide=activeSide*.58;ballForward=-.12;}
        if(state.moveType==="misdirection"){ballSide=activeSide*.40;ballForward=.38;}
        if(state.moveType==="size-up"){
          ballSide=activeSide*(.34+.15*Math.sin(t*6.2));
          ballForward=.35+.10*Math.cos(t*6.2);
        }
        if(state.moveType==="hesi"||state.moveType==="moving-hesi"||state.moveType==="push-hesi")ballForward=.42;
        if(state.spinTimer>0){
          const p=1-state.spinTimer/(state.spinDuration||.58);
          ballSide=Math.cos(p*state.spinAngle)*.44;
          ballForward=.18+Math.sin(p*state.spinAngle)*.34;
        }
        const handContact=THREE.MathUtils.clamp(1-Math.min(dribbleCycle,1-dribbleCycle)/.095,0,1);
        const bouncePhase=dribbleCycle<.5?dribbleCycle*2:(dribbleCycle-.5)*2;
        let ballHeight=state.dribble
          ? (dribbleCycle<.5?1.10-.98*bouncePhase*bouncePhase:.12+.98*(2*bouncePhase-bouncePhase*bouncePhase))
          : 1.13;
        if(state.moveType==="hesi"||state.moveType==="moving-hesi")ballHeight=.78+.10*Math.sin(state.poseTime*11);
        if(state.crossTimer>0){
          if(state.moveType==="tween")ballHeight=.12+.34*Math.sin(crossProgress*Math.PI);
          else if(state.moveType==="shammgod")ballHeight=.14+.42*Math.sin(crossProgress*Math.PI);
          else ballHeight=.18+.5*Math.sin(crossProgress*Math.PI);
        }
        if(state.moveType==="curry-slide")ballHeight=.46+.12*Math.sin(state.poseTime*12);
        if(state.moveType==="misdirection")ballHeight=.22+.42*Math.sin(crossProgress*Math.PI);
        if(state.spinTimer>0)ballHeight=.28+.50*Math.abs(Math.sin((1-state.spinTimer/(state.spinDuration||.58))*state.spinAngle));
        ball.position.set(
          state.x+right.x*ballSide+forwardBall.x*ballForward,
          ballHeight+jumpHeight,
          state.z+right.z*ballSide+forwardBall.z*ballForward
        );
        const activeHandBone=state.handSide>0?rightHandBone:leftHandBone;
        if(activeHandBone&&rig){
          rig.updateWorldMatrix(true,true);
          const handAnchor=activeHandBone.getWorldPosition(new THREE.Vector3());
          handAnchor.y-=.12;
          const specialMove=state.crossTimer>0||state.spinTimer>0||[
            "behind-back","tween","shammgod","curry-slide","misdirection"
          ].includes(state.moveType);
          const handBlend=state.protect?.62:specialMove?.04:state.dribble?.08+handContact*.52:.88;
          ball.position.lerp(handAnchor,handBlend);
        }
        ball.rotation.x+=dt*(state.dribble?11:1.2);
        ball.rotation.z+=dt*(state.dribble?3.2:.45);
      }else if(state.shot){
        state.shotTime+=dt;
        const previous=ball.position.clone();
        ball.position.addScaledVector(state.ballVelocity,dt);
        state.ballVelocity.y-=9.81*dt;
        ball.rotation.x+=dt*10;
        ball.rotation.z+=dt*2.4;

        const hoopZ=state.attackDirection*12.72;
        if(state.shotKind!=="pass"&&!state.shotScored&&previous.y>3.02&&ball.position.y<=3.02&&Math.hypot(ball.position.x,ball.position.z-hoopZ)<.092&&state.ballVelocity.y<0){
          state.shotScored=true;
          const points = Math.hypot(state.shotOrigin.x, state.shotOrigin.z - hoopZ) > 6.65 ? 3 : 2;
          state.score += points;
          state.netPulse=1;
          setScore(state.score);
          setShotResult(points === 3 ? "3 POINTS" : "2 POINTS");
          setStatus("SCORED");
          setAction(points + " POINTS · CLEAN THROUGH THE NET");
        }

        // The net is a physical pass-through zone below the rim. Touching
        // the hanging cloth kicks the woven mesh in the ball's travel direction
        // and trims velocity without turning a clean make into a forced bounce.
        if(!state.netContact&&ball.position.y<2.94&&ball.position.y>2.50){
          const netRadius=THREE.MathUtils.lerp(.21,.12,THREE.MathUtils.clamp((2.94-ball.position.y)/.44,0,1));
          const radialToNet=Math.hypot(ball.position.x,ball.position.z-hoopZ);
          if(radialToNet+0.12>netRadius&&radialToNet<.34){
            state.netContact=true;
            state.netPulse=Math.max(state.netPulse,.82);
            state.netKickX=THREE.MathUtils.clamp(state.ballVelocity.x/12,-1,1);
            state.netKickZ=THREE.MathUtils.clamp(state.ballVelocity.z/12,-1,1);
            state.ballVelocity.multiplyScalar(.965);
          }
        }

        const boardZ=state.attackDirection*13.03;
        const crossedBoard=(previous.z-boardZ)*state.attackDirection<0&&(ball.position.z-boardZ)*state.attackDirection>=0;
        if(state.shotKind!=="pass"&&!state.shotScored&&crossedBoard&&Math.abs(ball.position.x)<.92&&ball.position.y>3.0&&ball.position.y<4.08){
          ball.position.z=boardZ-state.attackDirection*.13;
          state.ballVelocity.z*=-.62;
          state.ballVelocity.y*=.82;
          setAction("BACKBOARD");
        }

        if(state.shotKind!=="pass"&&!state.shotScored){
          // Resolve the rim as a 3D torus instead of an XZ-only radial bounce.
          const dx=ball.position.x;
          const dz=ball.position.z-hoopZ;
          const radial=Math.hypot(dx,dz);
          const radialSafe=Math.max(radial,.0001);
          const ringRadius=.23;
          const ringY=3.05;
          const ballRadius=.12;
          const rimTube=.018;
          const radialDelta=radial-ringRadius;
          const verticalDelta=ball.position.y-ringY;
          const distanceToRing=Math.hypot(radialDelta,verticalDelta);
          const collisionRadius=ballRadius+rimTube;
          if(distanceToRing<collisionRadius){
            const normal=new THREE.Vector3(
              (dx/radialSafe)*radialDelta,
              verticalDelta,
              (dz/radialSafe)*radialDelta
            ).normalize();
            const intoRim=state.ballVelocity.dot(normal);
            if(intoRim<0){
              const penetration=collisionRadius-distanceToRing;
              ball.position.addScaledVector(normal,penetration+.001);
              state.ballVelocity.addScaledVector(normal,-1.72*intoRim);
              state.ballVelocity.multiplyScalar(.94);
              setAction("RIM CONTACT");
            }
          }
        }

        if(ball.position.y<.12){
          ball.position.y=.12;
          if(state.ballVelocity.y<0)state.ballVelocity.y=Math.abs(state.ballVelocity.y)*.48;
          state.ballVelocity.x*=.78;
          state.ballVelocity.z*=.78;
        }
        if(state.shotTime>(state.shotKind==="pass"?1.65:3.2)){
          state.shot=false;
          state.dribble=false;
          state.dribbleMode=false;
          state.pose="idle";
          state.poseHold=0;
          state.moveType="";
          state.handSide=1;
          if(state.shotKind==="pass"){
            state.ballOwned=true;
            state.looseBall=false;
            state.ballVelocity.set(0,0,0);
            setAction("PASS COMPLETE · POSSESSION RESET");
          }else{
            state.ballOwned=false;
            state.looseBall=true;
            if(!state.shotScored){
              setShotResult("MISS");
              setAction("REBOUND · TRACK THE LOOSE BALL");
              setStatus("REBOUND");
            }else{
              setAction("BUCKET · RECOVER THE BALL");
            }
          }
        }
      }else if(state.looseBall){
        state.ballVelocity.y-=9.81*dt;
        ball.position.addScaledVector(state.ballVelocity,dt);
        ball.rotation.x+=dt*9;
        ball.rotation.z+=dt*2;
        if(ball.position.y<.12){
          ball.position.y=.12;
          if(state.ballVelocity.y<0)state.ballVelocity.y=Math.abs(state.ballVelocity.y)*.34;
          state.ballVelocity.x*=.84;
          state.ballVelocity.z*=.84;
          if(Math.abs(state.ballVelocity.y)<.42)state.ballVelocity.y=0;
        }
        state.ballVelocity.x*=Math.exp(-.38*dt);
        state.ballVelocity.z*=Math.exp(-.38*dt);
        ball.position.x=THREE.MathUtils.clamp(ball.position.x,-7.1,7.1);
        ball.position.z=THREE.MathUtils.clamp(ball.position.z,-13.6,13.6);
        if(Math.hypot(ball.position.x-state.x,ball.position.z-state.z)<.76&&ball.position.y<.58){
          state.ballOwned=true;
          state.looseBall=false;
          state.ballVelocity.set(0,0,0);
          state.handSide=1;
          state.pose="idle";
          setAction("BALL RECOVERED · POSSESSION");
          setStatus("READY");
        }
      }

      state.netPulse=Math.max(0,state.netPulse-dt*2.25);
      state.netKickX*=Math.exp(-4.8*dt);
      state.netKickZ*=Math.exp(-4.8*dt);
      (court.userData.hoops||[]).forEach((hoop,i)=>{
        const net=hoop.userData.netGroup;
        if(!net)return;
        const pulse=state.netPulse;
        const wave=Math.sin(t*10+i)*pulse;
        net.rotation.z=wave*.075+state.netKickX*pulse*.19;
        net.rotation.x=Math.cos(t*8+i*.7)*pulse*.04+state.netKickZ*pulse*.10;
        net.position.x=state.netKickX*pulse*.025;
        net.scale.y=1+pulse*.055;
      });
      // 2K Low-style baseline camera: fixed court axis, tracks the ball-handler,
      // and auto-flips only when the player commits to attacking the opposite end.
      // Unlike an orbit camera, lateral movement never changes the camera angle.
      // The 2K camera changes ends when the player crosses half court,
      // never simply because they walk backwards or change direction.
      // Court center is z=0; a small dead band prevents jitter on the line.
      if(state.z < -0.18) state.attackDirection=-1;
      else if(state.z > 0.18) state.attackDirection=1;
      const targetYaw=state.attackDirection>0?Math.PI:0;
      // When the camera changes ends, rotate the control frame with it too.
      // This keeps joystick up/down/left/right relative to the screen and the
      // basket you're now attacking, including if the stick is still held.
      if(state.cameraSide!==state.attackDirection){
        state.cameraSide=state.attackDirection;
        state.inputYaw=targetYaw;
      }
      const yawDelta=Math.atan2(Math.sin(targetYaw-state.cameraYaw),Math.cos(targetYaw-state.cameraYaw));
      state.cameraYaw+=yawDelta*(1-Math.exp(-7.2*dt));
      const cameraForward=new THREE.Vector3(-Math.sin(state.cameraYaw),0,-Math.cos(state.cameraYaw));
      const portrait=host.clientWidth/Math.max(1,host.clientHeight)<.82;
      // A 2K Low-inspired framing: lower than the previous prototype, closer to
      // the action, with enough lead to keep the attacking half-court readable.
      const cameraDistance=portrait?11:8.3;
      const cameraHeight=portrait?7.5:6;
      const lookAhead=portrait?5.5:4.3;
      const cameraTrackX=state.x*.62;
      const lookTrackX=state.x*.42;
      const desiredCamera=new THREE.Vector3(cameraTrackX,cameraHeight,state.z).addScaledVector(cameraForward,-cameraDistance);
      const look=new THREE.Vector3(lookTrackX,1.2,state.z).addScaledVector(cameraForward,lookAhead);
      camera.position.lerp(desiredCamera,1-Math.exp(-4.4*dt));
      camera.lookAt(look);
      try {
        renderer.render(scene,camera);
      } catch(error) {
        console.error("Courtside render loop failed",error);
        setRenderError("The 3D court stopped rendering. Reload the practice court to try again.");
        return;
      }
      raf=requestAnimationFrame(animate);
    };
    const gltfClipName=(term)=>clips.find(c=>c.name.toLowerCase().includes(term))||null;
    animate();

    return()=>{
      disposed=true;cancelAnimationFrame(raf);observer?.disconnect();window.removeEventListener("resize",resize);
      window.removeEventListener("keydown",keyDown);window.removeEventListener("keyup",keyUp);
      window.removeEventListener("blur",releaseAllInputs);document.removeEventListener("visibilitychange",handleVisibilityChange);
      renderer.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map)m.map.dispose();m.dispose();});}});
      if(renderer.domElement.parentNode===host)host.removeChild(renderer.domElement);
    };
  },[player.skinTone,player.jerseyNumber,player.hairColor,player.hairStyle,player.jerseyColor,player.shortsColor,player.shoeColor,player.sockColor]);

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
    const g=gameRef.current;if(g){g.state.moveX=0;g.state.moveZ=0;g.state.inputYaw=g.state.cameraYaw;}
    const knob=e.currentTarget.querySelector(".court3d-stick-knob");
    if(knob)knob.style.transform="translate(0,0)";
  };
  const actionDown=(key)=>{
    window.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true}));
  };
  const actionUp=(key)=>{
    window.dispatchEvent(new KeyboardEvent("keyup",{key,bubbles:true}));
  };
  const actionKey=(key)=>{
    actionDown(key);
    actionUp(key);
  };
  const moveHandleStick=(e)=>{
    const g=gameRef.current;if(!g)return;
    const rect=e.currentTarget.getBoundingClientRect();
    const dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2);
    const radius=rect.width*.32,dist=Math.hypot(dx,dy),scale=dist>radius?radius/dist:1;
    g.state.handleX=(dx*scale)/radius;
    g.state.handleY=(dy*scale)/radius;
    const knob=e.currentTarget.querySelector(".court3d-handle-knob");
    if(knob)knob.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;
  };
  const releaseHandleStick=(e)=>{
    const g=gameRef.current;
    if(g){
      const x=g.state.handleX||0,y=g.state.handleY||0;
      if(Math.hypot(x,y)>.34){
        const move=Math.abs(x)>Math.abs(y)?(x>0?"c":"z"):(y>0?"x":"v");
        actionKey(move);
      }else{
        // Tap the centre to trigger the same size-up move as keyboard / controller.
        actionKey("j");
      }
      g.state.handleX=0;g.state.handleY=0;
    }
    const knob=e.currentTarget.querySelector(".court3d-handle-knob");
    if(knob)knob.style.transform="translate(0,0)";
  };
  const cancelHandleStick=(e)=>{
    const g=gameRef.current;
    if(g){g.state.handleX=0;g.state.handleY=0;}
    const knob=e.currentTarget.querySelector(".court3d-handle-knob");
    if(knob)knob.style.transform="translate(0,0)";
  };
  const startHoldAction=(e,key)=>{
    e.currentTarget.setPointerCapture(e.pointerId);
    actionDown(key);
  };
  const endHoldAction=(key)=>actionUp(key);
  return <div className="court3d-screen" data-input-mode={inputMode}>
    <div className="court3d-topbar"><div className="court3d-brand"><b>COURTSIDE</b><span>LAB / 3D PLAYER TEST</span></div><button onClick={onExit}>← EXIT COURT</button></div>
    <div className="court3d-hud">
      <div className="court3d-player-info"><span>MYCAREER · PRACTICE</span><b>{player.name}</b><small>{player.position} · {player.overall} OVR · #{player.jerseyNumber}</small></div>
      <div className="court3d-score-card"><small>BUCKETS</small><strong>{score.toString().padStart(2,"0")}</strong></div>
      <div className="court3d-resource-bars"><div><span>HANDLE</span><i><b style={{width:`${adrenaline}%`}}/></i></div><div><span>ENERGY</span><i><b style={{width:`${stamina}%`}}/></i></div></div>
      <div className="court3d-readout"><b>{status}</b><span>{action}</span></div>
      <button className="court3d-help-toggle" onClick={()=>setHelp(v=>!v)}>CONTROLS {help?"−":"+"}</button>
    </div>
    <div className="court3d-shot-meter" data-result={shotResult}>
      <div className="court3d-shot-meter-head"><span>RELEASE TIMING</span><b>{shotResult||"HOLD · RELEASE"}</b></div>
      <div className="court3d-shot-meter-track"><i style={{width:`${Math.round(shotMeter*100)}%`}}/><span/></div>
      <div className="court3d-tempo-meter"><span>SHOT TEMPO</span><i><b style={{width:`${shotTempo}%`}}/></i><strong>{shotTempo}%</strong></div>
    </div>
    <div className="court3d-stage" ref={mountRef} aria-label="Interactive 3D basketball court"/>
    {renderError&&<div className="court3d-render-error" role="alert"><b>COURTSIDE 3D UNAVAILABLE</b><span>{renderError}</span></div>}
    {help&&<div className="court3d-controls-legend">
      {inputMode==="controller"?<>
        <span><b>LEFT STICK</b> MOVE · <b>RT / R2</b> SPRINT</span>
        <span><b>D-PAD OR RIGHT STICK</b> DRIBBLE · SEQUENCE INPUTS CHAIN</span>
        <span><b>RT + DIRECTION</b> EXPLOSIVE MOVE VARIANTS</span>
        <span><b>X / □ HOLD</b> SHOOT · RELEASE</span>
        <span><b>Y / △</b> LAYUP / STANDING DUNK · <b>RT + Y/△</b> DRIVING DUNK</span>
        <span><b>A / ✕</b> PASS · <b>B / ○ HOLD</b> PROTECT · <b>LT/L2</b> RESERVED</span>
        <span><b>LB / L1</b> SWITCH HAND · <b>RB / R1</b> SIZE-UP</span>
      </>:inputMode==="touch"?<>
        <span><b>LEFT STICK</b> MOVE · HOLD SPRINT TO BURST</span>
        <span><b>HANDLE FLICK</b> HAND-DEPENDENT HESI / CROSS · <b>TAP CENTER</b> SIZE-UP</span>
        <span><b>RIGHT STICK UP / DOWN</b> STEPBACK OR HALF SPIN</span>
        <span><b>FLICK COMBOS</b> C/Z → X BEHIND BACK · V → C/Z TWEEN</span>
        <span><b>DOUBLE FLICK</b> X SNATCHBACK · V SHAMMGOD</span>
        <span><b>HOLD SHOOT</b> RELEASE AT THE TOP · TAP TO PUMP FAKE</span>
        <span><b>FINISH</b> DRIVE CLOSE · <b>SPRINT + FINISH</b> DUNK · PASS · SWITCH · PROTECT</span>
      </>:<>
        <span><b>W A S D</b> MOVE</span><span><b>SHIFT</b> SPRINT</span>
        <span><b>C / Z</b> HAND-DEPENDENT HESI / CROSS</span><span><b>C/Z → X</b> BEHIND THE BACK</span>
        <span><b>V → C/Z</b> DOUBLE TWEEN · <b>C ↔ Z</b> TWEEN</span><span><b>X / X×2</b> STEPBACK / SNATCH</span>
        <span><b>V / V×2</b> HALF SPIN / SHAMMGOD</span><span><b>SHIFT + LATERAL + V</b> CURRY SLIDE</span>
        <span><b>SHIFT + LATERAL + C/Z</b> MISDIRECTION</span><span><b>Z-X-C / C-X-Z</b> COMBO SPIN</span>
        <span><b>HOLD E</b> SHOOT / DRIVE LAYUP · <b>SPACE</b> STANDING DUNK · <b>SHIFT + SPACE</b> DRIVING DUNK</span>
        <span><b>F</b> FINISH · <b>G</b> PROTECT · <b>H</b> SWITCH · <b>J</b> SIZE-UP · <b>Q</b> PASS</span>
      </>}
    </div>}
    <div className="court3d-mobile">
      <div className="court3d-joystick" onPointerDown={e=>{const g=gameRef.current;if(g)g.state.inputYaw=g.state.cameraYaw;e.currentTarget.setPointerCapture(e.pointerId);moveJoystick(e);}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))moveJoystick(e);}} onPointerUp={releaseJoystick} onPointerCancel={releaseJoystick}>
        <span className="court3d-stick-knob"/><small>MOVE</small>
      </div>
      <div className="court3d-right-controls">
        <div className="court3d-handle-stick" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);moveHandleStick(e);}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))moveHandleStick(e);}} onPointerUp={releaseHandleStick} onPointerCancel={cancelHandleStick}>
          <span className="court3d-handle-knob"/><small>HANDLE</small>
        </div>
        <div className="court3d-mobile-actions">
          <button className="court3d-action-sprint" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);const g=gameRef.current;if(g)g.state.sprint=true;}} onPointerUp={()=>{const g=gameRef.current;if(g)g.state.sprint=false;}} onPointerCancel={()=>{const g=gameRef.current;if(g)g.state.sprint=false;}}>SPRINT</button>
          <button className="court3d-action-shoot" onPointerDown={e=>startHoldAction(e,"e")} onPointerUp={()=>endHoldAction("e")} onPointerCancel={()=>endHoldAction("e")}>SHOOT</button>
          <button onPointerDown={e=>startHoldAction(e,"f")} onPointerUp={()=>endHoldAction("f")} onPointerCancel={()=>endHoldAction("f")}>FINISH</button>
          <button onClick={()=>actionKey("q")}>PASS</button>
          <button onClick={()=>actionKey("h")}>SWITCH</button>
          <button onPointerDown={e=>startHoldAction(e,"g")} onPointerUp={()=>endHoldAction("g")} onPointerCancel={()=>endHoldAction("g")}>PROTECT</button>

        </div>
      </div>
    </div>
    <div className="court3d-footnote"><span className="court3d-live-dot"/> PRACTICE FACILITY <i/> CAMERA FOLLOW <i/> {inputMode==="touch"?"TOUCH CONTROLS":inputMode==="controller"?"CONTROLLER CONNECTED":"KEYBOARD CONTROLS"}</div>
  </div>;
}
