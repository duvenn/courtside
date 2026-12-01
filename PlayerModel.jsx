import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const PLAYER_GLB = "https://models.vinish.dev/animations/mannequin-man.glb";

function makeFallbackPlayer() {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0x95694f, roughness: 0.82 });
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

export default function PlayerModel({ compact = false }) {
  const host = useRef(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;

    let disposed = false;
    let frame = 0;
    let player = null;
    let mixer = null;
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
    player = makeFallbackPlayer();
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
        player.traverse((obj) => {
          if (!obj.isMesh) return;
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((mat) => {
              if ("roughness" in mat) mat.roughness = Math.min(mat.roughness ?? 0.7, 0.78);
              if ("metalness" in mat) mat.metalness = 0;
            });
          }
        });
        scene.add(player);
        mixer = new THREE.AnimationMixer(player);
        const idle = gltf.animations.find((clip) => /idle/i.test(clip.name)) || gltf.animations[0];
        if (idle) {
          const action = mixer.clipAction(idle);
          action.reset();
          action.setLoop(THREE.LoopRepeat);
          action.play();
        }
      },
      undefined,
      (error) => {
        console.warn("Courtside rig unavailable; keeping local player fallback.", error);
      }
    );

    const render = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      if (mixer) mixer.update(delta);
      if (player === fallbackPlayer) player.rotation.y = Math.sin(performance.now() * 0.00025) * 0.035;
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
  }, [compact]);

  return <div className={compact ? "player-model player-model-compact" : "player-model"} ref={host} aria-label="Basketball player preview" />;
}
