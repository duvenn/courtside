import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const PLAYER_GLB = "/models/courtside-player.glb";

function makeFallbackPlayer(skinTone = "#805640", jerseyNumber = "23") {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.82 });
  const jersey = new THREE.MeshStandardMaterial({ color: 0xc93635, roughness: 0.72 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xf2e9dc, roughness: 0.7 });
  const shorts = new THREE.MeshStandardMaterial({ color: 0x202a35, roughness: 0.8 });
  const shoes = new THREE.MeshStandardMaterial({ color: 0xe8e5dc, roughness: 0.65 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x171514, roughness: 0.95 });
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xc87532, roughness: 0.8 });
  const seam = new THREE.MeshStandardMaterial({ color: 0x211a16, roughness: 0.9 });

  const sphere = (name, x, y, z, sx, sy, sz, material) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const capsule = (name, a, b, radius, material) => {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const delta = new THREE.Vector3().subVectors(end, start);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(0.01, delta.length() - radius * 2), 6, 14), material);
    mesh.name = name;
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // A fully connected, visible fallback player while the external rig loads.
  sphere("head", 0, 3.42, 0, 0.235, 0.29, 0.22, skin);
  sphere("hair", 0, 3.61, -0.015, 0.245, 0.15, 0.23, hair);
  capsule("neck", [0,3.12,0], [0,3.27,0], 0.105, skin);
  sphere("jersey torso", 0, 2.57, 0, 0.43, 0.58, 0.25, jersey);
  sphere("jersey hem", 0, 2.12, 0, 0.39, 0.12, 0.24, jersey);
  capsule("left upper arm", [-0.42,2.91,0], [-0.58,2.46,0.01], 0.115, skin);
  capsule("left forearm", [-0.58,2.46,0.01], [-0.53,2.04,0.09], 0.09, skin);
  sphere("left hand", -0.52, 1.97, 0.1, 0.105, 0.14, 0.08, skin);
  capsule("right upper arm", [0.42,2.91,0], [0.57,2.49,0.02], 0.115, skin);
  capsule("right forearm", [0.57,2.49,0.02], [0.77,2.19,0.1], 0.09, skin);
  sphere("right hand", 0.8, 2.13, 0.1, 0.105, 0.14, 0.08, skin);
  sphere("shorts", 0, 1.92, 0, 0.39, 0.3, 0.24, shorts);
  capsule("left thigh", [-0.19,1.83,0], [-0.22,1.17,0.015], 0.145, skin);
  capsule("left shin", [-0.22,1.17,0.015], [-0.24,0.38,0.03], 0.105, skin);
  capsule("right thigh", [0.19,1.83,0], [0.22,1.17,0.015], 0.145, skin);
  capsule("right shin", [0.22,1.17,0.015], [0.24,0.38,0.03], 0.105, skin);
  sphere("left sneaker", -0.27, 0.19, 0.11, 0.2, 0.12, 0.34, shoes);
  sphere("right sneaker", 0.27, 0.19, 0.11, 0.2, 0.12, 0.34, shoes);
  sphere("basketball", 0.91, 1.94, 0.1, 0.23, 0.23, 0.23, ballMat);
  const ballLine1 = new THREE.Mesh(new THREE.TorusGeometry(0.231, 0.008, 6, 40), seam);
  ballLine1.position.set(0.91,1.94,0.1);
  group.add(ballLine1);
  const ballLine2 = new THREE.Mesh(new THREE.TorusGeometry(0.231, 0.008, 6, 40), seam);
  ballLine2.position.set(0.91,1.94,0.1);
  ballLine2.rotation.y = Math.PI / 2;
  group.add(ballLine2);
  // Small jersey number plate and collar/side accents.
  const number = new THREE.Mesh(new THREE.PlaneGeometry(0.24,0.32), trim);
  number.position.set(0,2.61,0.253);
  group.add(number);
  const numberText = new THREE.Mesh(new THREE.PlaneGeometry(0.13,0.22), new THREE.MeshBasicMaterial({color:0xc93635}));
  numberText.position.set(0,2.61,0.256);
  group.add(numberText);
  return group;
}


function addBasketballUniform(player, jerseyNumber = "23") {
  const jerseyMat = new THREE.MeshStandardMaterial({ color: 0xb92f32, roughness: 0.68, metalness: 0.02 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: 0x171c22, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf0e9dc, roughness: 0.55 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.58 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x28201b, roughness: 0.8 });
  const uniform = new THREE.Group();
  uniform.name = "Courtside basketball uniform";

  // Open-ended jersey shell leaves the neck and arms clear while covering the mannequin torso.
  const jersey = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.205, 0.62, 32, 1, true), jerseyMat);
  jersey.position.set(0, 1.17, 0);
  jersey.castShadow = true;
  jersey.receiveShadow = true;
  uniform.add(jersey);

  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.207, 0.012, 8, 40), trimMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.set(0, 0.86, 0);
  uniform.add(hem);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 32), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.485, 0);
  uniform.add(collar);

  // Two narrow side panels give the jersey a finished athletic cut.
  [-1, 1].forEach((side) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.48, 0.018), trimMat);
    stripe.position.set(side * 0.205, 1.17, 0.105);
    uniform.add(stripe);
  });

  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.205, 0.34, 32, 1, true), shortsMat);
  shorts.position.set(0, 0.68, 0);
  shorts.castShadow = true;
  shorts.receiveShadow = true;
  uniform.add(shorts);

  const waistband = new THREE.Mesh(new THREE.TorusGeometry(0.211, 0.018, 8, 40), trimMat);
  waistband.rotation.x = Math.PI / 2;
  waistband.position.set(0, 0.85, 0);
  uniform.add(waistband);

  // Simple molded sneaker shells sit over the feet, with a visible sole and lace strip.
  [-1, 1].forEach((side) => {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.095, 0.29), shoeMat);
    shoe.position.set(side * 0.105, 0.055, 0.065);
    shoe.castShadow = true;
    shoe.receiveShadow = true;
    uniform.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.176, 0.022, 0.295), darkMat);
    sole.position.set(side * 0.105, 0.012, 0.065);
    uniform.add(sole);
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.009, 0.095), trimMat);
    lace.position.set(side * 0.105, 0.108, 0.09);
    uniform.add(lace);
  });

  // A crisp, readable jersey number on the front.
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = "#f5eee3";
  ctx.font = "900 164px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(jerseyNumber).slice(0, 2), 128, 132);
  const numberTexture = new THREE.CanvasTexture(canvas);
  numberTexture.colorSpace = THREE.SRGBColorSpace;
  const number = new THREE.Mesh(
    new THREE.PlaneGeometry(0.19, 0.2),
    new THREE.MeshBasicMaterial({ map: numberTexture, transparent: true, side: THREE.DoubleSide })
  );
  number.position.set(0, 1.19, 0.228);
  uniform.add(number);

  player.add(uniform);

  // Attach the ball to the right hand when the rig exposes a Mixamo-style hand bone.
  const rightHand = [];
  player.traverse((node) => {
    if (node.isBone && /right.?hand/i.test(node.name)) rightHand.push(node);
  });
  const ballHolder = rightHand[0] || player;
  const ball = new THREE.Group();
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xc87936, roughness: 0.82 });
  const seamMat = new THREE.MeshStandardMaterial({ color: 0x2b211b, roughness: 0.9 });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.125, 32, 24), ballMat);
  sphere.castShadow = true;
  sphere.receiveShadow = true;
  ball.add(sphere);
  const seamA = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.0045, 6, 48), seamMat);
  ball.add(seamA);
  const seamB = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.0045, 6, 48), seamMat);
  seamB.rotation.y = Math.PI / 2;
  ball.add(seamB);
  const seamC = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.0045, 6, 48), seamMat);
  seamC.rotation.x = Math.PI / 2;
  ball.add(seamC);
  if (rightHand[0]) {
    ball.position.set(0, -0.015, 0.13);
  } else {
    ball.position.set(0.34, 0.82, 0.12);
  }
  ballHolder.add(ball);
}


function createCourtsideIdle(player) {
  const rig = {};
  const base = new Map();
  const findBone = (key, pattern) => {
    player.traverse((node) => {
      if (node.isBone && pattern.test(node.name)) {
        rig[key] = node;
        base.set(node, node.rotation.clone());
      }
    });
  };
  findBone("hips", /hips|pelvis/i);
  findBone("spine", /spine1|spine_01|spine$/i);
  findBone("chest", /spine2|spine_02|chest/i);
  findBone("neck", /neck/i);
  findBone("head", /head$/i);
  findBone("leftShoulder", /leftshoulder|left_clavicle/i);
  findBone("rightShoulder", /rightshoulder|right_clavicle/i);
  findBone("leftArm", /leftarm$/i);
  findBone("rightArm", /rightarm$/i);
  findBone("leftForeArm", /leftforearm/i);
  findBone("rightForeArm", /rightforearm/i);
  findBone("leftUpLeg", /leftupleg|leftthigh/i);
  findBone("rightUpLeg", /rightupleg|rightthigh/i);

  return (time) => {
    const t = time;
    const breath = Math.sin(t * 1.35);
    const settle = Math.sin(t * 0.72 + 0.8);
    const sway = Math.sin(t * 0.82);
    const set = (key, x = 0, y = 0, z = 0) => {
      const bone = rig[key];
      if (!bone) return;
      const original = base.get(bone);
      bone.rotation.set(original.x + x, original.y + y, original.z + z);
    };
    // Low-amplitude, asynchronous movement: a calm athlete waiting for play to resume.
    set("hips", 0.012 * settle, 0.018 * sway, 0.014 * sway);
    set("spine", 0.018 * breath, 0.012 * sway, -0.018 * sway);
    set("chest", -0.012 * breath, 0.008 * sway, -0.012 * sway);
    set("neck", 0.008 * Math.sin(t * 0.48), 0.012 * Math.sin(t * 0.39), 0.006 * sway);
    set("head", 0.009 * Math.sin(t * 0.52 + 0.4), -0.012 * Math.sin(t * 0.34), 0.006 * sway);
    set("leftShoulder", 0.012 * breath, 0, -0.012 * settle);
    set("rightShoulder", -0.012 * breath, 0, 0.012 * settle);
    set("leftArm", 0.018 * sway, 0.012 * settle, -0.014 * sway);
    set("rightArm", -0.016 * sway, -0.01 * settle, 0.012 * sway);
    set("leftForeArm", -0.012 * Math.max(0, breath), 0, 0.008 * sway);
    set("rightForeArm", 0.014 * Math.max(0, -breath), 0, -0.008 * sway);
    set("leftUpLeg", 0.008 * settle, 0, 0.006 * sway);
    set("rightUpLeg", -0.008 * settle, 0, -0.006 * sway);
  };
}

export default function PlayerModel({ compact = false, skinTone = "#805640", jerseyNumber = "23" }) {
  const host = useRef(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;

    let disposed = false;
    let frame = 0;
    let player = null;
    let animateRig = null;
    const clock = new THREE.Clock();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(compact ? 29 : 32, 1, 0.1, 100);
    camera.position.set(0, 2.15, compact ? 7.5 : 7.0);
    camera.lookAt(0, 2.05, 0);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch (error) {
      console.error("Courtside WebGL unavailable:", error);
      element.classList.add("player-model-unavailable");
      return () => element.classList.remove("player-model-unavailable");
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    element.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xeaf0ff, 0x29202a, 2.1));
    const key = new THREE.DirectionalLight(0xffe8d8, 2.6);
    key.position.set(-3, 7, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 1.0);
    fill.position.set(4, 3, 4);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xe4433e, 1.6);
    rim.position.set(3, 4, -3);
    scene.add(rim);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.78, 48),
      new THREE.MeshBasicMaterial({ color: 0x050608, transparent: true, opacity: 0.22 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    scene.add(shadow);

    const resize = () => {
      const width = Math.max(1, element.clientWidth);
      const height = Math.max(1, element.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);

    // Show a locally generated fallback immediately; replace it only after the rig loads.
    player = makeFallbackPlayer(skinTone, jerseyNumber);
    scene.add(player);
    const fallbackPlayer = player;

    const loader = new GLTFLoader();
    loader.load(
      PLAYER_GLB,
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj.geometry) obj.geometry.dispose();
          });
          return;
        }
        scene.remove(fallbackPlayer);
        player = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(player);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const targetHeight = compact ? 3.55 : 4.05;
        const scale = targetHeight / Math.max(size.y, 0.001);
        player.scale.setScalar(scale);
        player.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
        // The source rig is a blue mannequin. Give its exposed body a natural skin tone
        // before adding the uniform so the jersey and shorts keep their own colors.
        player.traverse((obj) => {
          if (!obj.isMesh) return;
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((mat) => {
              if (mat.color) mat.color.set(skinTone);
              if ("roughness" in mat) mat.roughness = Math.min(mat.roughness ?? 0.7, 0.82);
              if ("metalness" in mat) mat.metalness = 0;
            });
          }
        });
        addBasketballUniform(player, jerseyNumber);
        scene.add(player);
        // Courtside-authored procedural idle. This is our own animation layer, not a premade clip.
        animateRig = createCourtsideIdle(player);
      },
      undefined,
      (error) => {
        console.warn("Courtside rig unavailable; keeping local player fallback.", error);
      }
    );

    const render = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      if (animateRig) animateRig(elapsed);
      if (player === fallbackPlayer) {
        player.rotation.y = Math.sin(elapsed * 0.32) * 0.018;
        player.position.y = Math.sin(elapsed * 1.35) * 0.012;
      }
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    render();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.dispose();
      if (renderer.domElement.parentNode === element) element.removeChild(renderer.domElement);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
          materials.forEach((mat) => {
            if (mat.map) mat.map.dispose();
            mat.dispose();
          });
        }
      });
    };
  }, [compact, skinTone, jerseyNumber]);

  return <div className={compact ? "player-model player-model-compact" : "player-model"} ref={host} aria-label="Basketball player preview" />;
}
