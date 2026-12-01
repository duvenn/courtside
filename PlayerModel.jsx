import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Free rigged base character by vinish.dev.
// CC BY 4.0: credit is included in the Courtside credits panel.
const PLAYER_GLB = "https://models.vinish.dev/animations/mannequin-man.glb";

export default function PlayerModel({ compact = false }) {
  const host = useRef(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;

    let disposed = false;
    let frame = 0;
    let player = null;
    let mixer = null;
    let clock = new THREE.Clock();
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(compact ? 29 : 32, 1, 0.1, 100);
    camera.position.set(0, 2.15, compact ? 7.5 : 7.0);
    camera.lookAt(0, 2.05, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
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

    // A subtle floor shadow gives the imported character visual grounding.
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
        player = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(player);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const targetHeight = compact ? 3.55 : 4.05;
        const scale = targetHeight / Math.max(size.y, 0.001);
        player.scale.setScalar(scale);
        player.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
        player.rotation.y = 0;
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
        console.error("Courtside player model failed to load:", error);
      }
    );

    const render = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      if (mixer) mixer.update(delta);
      if (player) player.rotation.y = Math.sin(performance.now() * 0.00025) * 0.035;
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

  return <div className={compact ? "player-model player-model-compact" : "player-model"} ref={host} aria-label="Animated rigged 3D basketball player" />;
}
