import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { addPlayerAppearance } from "./playerAppearance.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const PLAYER_GLB = `${import.meta.env.BASE_URL}models/courtside-player.glb`;

function makeFallbackPlayer(skinTone = "#805640", jerseyNumber = "23", hairColor = "#171514", includeBall = true, hairStyle = "short-curls", jerseyColor = "#c93635", shortsColor = "#202a35", shoeColor = "#e8e5dc", sockColor = "#f2e9dc") {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.82 });
  const jersey = new THREE.MeshStandardMaterial({ color: jerseyColor, roughness: 0.72 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xf2e9dc, roughness: 0.7 });
  const shorts = new THREE.MeshStandardMaterial({ color: shortsColor, roughness: 0.8 });
  const shoes = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.65 });
  const hair = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.95 });
  const socks = new THREE.MeshStandardMaterial({ color: sockColor, roughness: 0.9 });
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

  // A readable fallback player, including a proper face, hair texture, socks and shoe details.
  sphere("head", 0, 3.42, 0, 0.235, 0.29, 0.22, skin);
  sphere("ear left", -0.226, 3.42, 0.002, 0.046, 0.074, 0.045, skin);
  sphere("ear right", 0.226, 3.42, 0.002, 0.046, 0.074, 0.045, skin);
  sphere("hair", 0, 3.61, -0.015, 0.245, hairStyle === "buzz" ? 0.105 : hairStyle === "waves" ? 0.17 : 0.15, 0.23, hair);
  sphere("left eye white", -0.082, 3.47, 0.205, 0.052, 0.032, 0.018, trim);
  sphere("right eye white", 0.082, 3.47, 0.205, 0.052, 0.032, 0.018, trim);
  sphere("left iris", -0.082, 3.468, 0.222, 0.019, 0.023, 0.009, hair);
  sphere("right iris", 0.082, 3.468, 0.222, 0.019, 0.023, 0.009, hair);
  capsule("left eyebrow", [-0.135,3.526,0.202], [-0.035,3.53,0.205], 0.012, hair);
  capsule("right eyebrow", [0.035,3.53,0.205], [0.135,3.526,0.202], 0.012, hair);
  sphere("nose", 0, 3.405, 0.22, 0.031, 0.048, 0.03, skin);
  capsule("mouth", [-0.055,3.345,0.205], [0.055,3.345,0.205], 0.009, seam);
  if (hairStyle === "short-curls") {
    for (let i = -3; i <= 3; i += 1) {
      sphere("hair curl", i * 0.058, 3.69 - Math.abs(i) * 0.003, 0.105, 0.045, 0.05, 0.043, hair);
    }
  } else if (hairStyle === "waves") {
    for (let i = -2; i <= 2; i += 1) {
      capsule("hair wave", [-0.17,3.69+i*.018,.105], [0.17,3.69+i*.018,.105], .012, hair);
    }
  }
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
  capsule("left sock", [-0.24,0.39,0.02], [-0.24,0.66,0.02], 0.105, socks);
  capsule("right sock", [0.24,0.39,0.02], [0.24,0.66,0.02], 0.105, socks);
  sphere("left sneaker", -0.27, 0.19, 0.11, 0.2, 0.12, 0.34, shoes);
  sphere("right sneaker", 0.27, 0.19, 0.11, 0.2, 0.12, 0.34, shoes);
  sphere("left sole", -0.27, 0.112, 0.13, 0.205, 0.035, 0.345, trim);
  sphere("right sole", 0.27, 0.112, 0.13, 0.205, 0.035, 0.345, trim);
  if (includeBall) {
    sphere("basketball", 0.91, 1.94, 0.1, 0.23, 0.23, 0.23, ballMat);
    const ballLine1 = new THREE.Mesh(new THREE.TorusGeometry(0.231, 0.008, 6, 40), seam);
    ballLine1.position.set(0.91,1.94,0.1);
    group.add(ballLine1);
    const ballLine2 = new THREE.Mesh(new THREE.TorusGeometry(0.231, 0.008, 6, 40), seam);
    ballLine2.position.set(0.91,1.94,0.1);
    ballLine2.rotation.y = Math.PI / 2;
    group.add(ballLine2);
  }
  // Real two-sided jersey number decal for the local fallback model.
  const numberCanvas=document.createElement("canvas");
  numberCanvas.width=256;numberCanvas.height=256;
  const numberContext=numberCanvas.getContext("2d");
  numberContext.clearRect(0,0,256,256);
  numberContext.textAlign="center";numberContext.textBaseline="middle";
  numberContext.font="900 190px Arial, sans-serif";
  numberContext.lineJoin="round";numberContext.lineWidth=14;
  numberContext.strokeStyle="#642326";
  numberContext.strokeText(String(jerseyNumber).slice(0,2),128,134);
  numberContext.fillStyle="#fffaf0";
  numberContext.fillText(String(jerseyNumber).slice(0,2),128,134);
  const numberTexture=new THREE.CanvasTexture(numberCanvas);
  numberTexture.colorSpace=THREE.SRGBColorSpace;
  const numberMaterial=new THREE.MeshBasicMaterial({map:numberTexture,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  const numberFront=new THREE.Mesh(new THREE.PlaneGeometry(.19,.25),numberMaterial);
  numberFront.position.set(0,2.61,.253);group.add(numberFront);
  const numberBack=new THREE.Mesh(new THREE.PlaneGeometry(.19,.25),numberMaterial);
  numberBack.position.set(0,2.61,-.253);numberBack.rotation.y=Math.PI;group.add(numberBack);
  return group;
}


export function createFallbackCourtPlayer(player = {}) {
  const fallback = makeFallbackPlayer(
    player.skinTone || "#805640",
    player.jerseyNumber || "23",
    player.hairColor || "#171514",
    false,
    player.hairStyle || "short-curls",
    player.jerseyColor || "#c93635",
    player.shortsColor || "#202a35",
    player.shoeColor || "#e8e5dc",
    player.sockColor || "#f2e9dc"
  );
  const bounds = new THREE.Box3().setFromObject(fallback);
  const height = bounds.getSize(new THREE.Vector3()).y || 4.05;
  fallback.scale.setScalar(1.92 / height);
  return fallback;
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

export default function PlayerModel({ compact = false, skinTone = "#805640", jerseyNumber = "23", hairColor = "#171514", hairStyle = "short-curls", jerseyColor = "#b92f32", shortsColor = "#171c22", shoeColor = "#f3f1eb", sockColor = "#f4f0e8" }) {
  const host = useRef(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    element.replaceChildren();

    let disposed = false;
    let frame = 0;
    let pageVisible = document.visibilityState !== "hidden";
    let inViewport = true;
    let rendererReleased = false;
    let compactSnapshotCreated = false;
    let player = null;
    let animateRig = null;
    let mixer = null;
    let activeAction = null;
    const clock = new THREE.Clock();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(compact ? 29 : 32, 1, 0.1, 100);
    camera.position.set(0, 2.15, compact ? 7.5 : 7.0);
    camera.lookAt(0, 2.05, 0);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !compact, preserveDrawingBuffer: compact });
    } catch (error) {
      console.error("Courtside WebGL unavailable:", error);
      element.classList.add("player-model-unavailable");
      return () => element.classList.remove("player-model-unavailable");
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1 : 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const disposePreviewScene = () => {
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
      scene.clear();
    };
    const finalizeCompactSnapshot = () => {
      if (!compact || compactSnapshotCreated || disposed || rendererReleased) return;
      renderer.render(scene, camera);
      try {
        const image = document.createElement("img");
        image.className = "player-model-snapshot";
        image.alt = "";
        image.decoding = "async";
        renderer.domElement.toBlob((blob) => {
          if (!blob || disposed) {
            if (blob) URL.revokeObjectURL(URL.createObjectURL(blob));
            return;
          }
          const snapshotUrl = URL.createObjectURL(blob);
          image.onload = () => URL.revokeObjectURL(snapshotUrl);
          image.src = snapshotUrl;
          element.replaceChildren(image);
          compactSnapshotCreated = true;
          renderer.domElement.remove();
          renderer.dispose();
          rendererReleased = true;
          observer.disconnect();
          disposePreviewScene();
        }, "image/png");
      } catch (error) {
        console.warn("Compact player snapshot failed; retaining the still WebGL preview.", error);
      }
    };
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !compact;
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
    player = makeFallbackPlayer(skinTone, jerseyNumber, hairColor, true, hairStyle, jerseyColor, shortsColor, shoeColor, sockColor);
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
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.filter(Boolean).forEach((mat) => {
            if ("roughness" in mat) mat.roughness = Math.min(mat.roughness ?? 0.7, 0.88);
            if ("metalness" in mat) mat.metalness = 0;
          });
        });
        addPlayerAppearance(player, { skinTone, jerseyNumber, hairColor, hairStyle, jerseyColor, shortsColor, shoeColor, sockColor, showBall: true });
        scene.add(player);
        if (gltf.animations?.length) {
          mixer = new THREE.AnimationMixer(player);
          const idle = gltf.animations.find((clip) => /idle|standing/i.test(clip.name)) || gltf.animations[0];
          activeAction = mixer.clipAction(idle);
          activeAction.play();
          mixer.update(1 / 60);
        } else if (!compact) {
          animateRig = createCourtsideIdle(player);
        }
        // Compact cards are captured after the real rig and cosmetics are ready.
        if (compact) finalizeCompactSnapshot();
      },
      undefined,
      (error) => {
        console.warn("Courtside rig unavailable; keeping local player fallback.", error);
        if (compact) finalizeCompactSnapshot();
      }
    );

    const render = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      if (mixer) mixer.update(delta);
      else if (animateRig) animateRig(elapsed);
      if (player === fallbackPlayer && !compact) {
        player.rotation.y = Math.sin(elapsed * 0.32) * 0.018;
        player.position.y = Math.sin(elapsed * 1.35) * 0.012;
      }
      if (!rendererReleased) renderer.render(scene, camera);
      if (!compact && pageVisible && inViewport) frame = requestAnimationFrame(render);
    };
    const resumeRender = () => {
      if (!compact && pageVisible && inViewport && !frame) frame = requestAnimationFrame(render);
      else if ((!pageVisible || !inViewport) && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    const onVisibilityChange = () => {
      pageVisible = document.visibilityState !== "hidden";
      resumeRender();
    };
    const intersectionObserver = !compact && "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => {
          inViewport = entries.some((entry) => entry.isIntersecting);
          resumeRender();
        }, { threshold: 0.01 })
      : null;
    intersectionObserver?.observe(element);
    document.addEventListener("visibilitychange", onVisibilityChange);
    render();

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      intersectionObserver?.disconnect();
      cancelAnimationFrame(frame);
      observer.disconnect();
      if (!rendererReleased) {
        renderer.dispose();
        if (renderer.domElement.parentNode === element) element.removeChild(renderer.domElement);
      }
      if (!compactSnapshotCreated) disposePreviewScene();
    };
  }, [compact, skinTone, jerseyNumber, hairColor, hairStyle, jerseyColor, shortsColor, shoeColor, sockColor]);

  return <div className={compact ? "player-model player-model-compact" : "player-model"} ref={host} aria-label="Basketball player preview" />;
}
