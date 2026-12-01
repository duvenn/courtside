import React, { useEffect, useRef } from "react";
import * as THREE from "three";

function capsule(radius, length, material, position, rotation = [0, 0, 0], parent) {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, 12), material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(radius, material, position, scale, parent) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), material);
  mesh.position.set(...position);
  if (scale) mesh.scale.set(...scale);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildPlayer(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const skin = new THREE.MeshStandardMaterial({ color: 0x925f46, roughness: .82 });
  const skinLight = new THREE.MeshStandardMaterial({ color: 0xa87558, roughness: .8 });
  const jersey = new THREE.MeshStandardMaterial({ color: 0xc93632, roughness: .72 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xf0e8dc, roughness: .6 });
  const shorts = new THREE.MeshStandardMaterial({ color: 0x20262c, roughness: .8 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0xe8e3d9, roughness: .55 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x171413, roughness: .95 });
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xb96a32, roughness: .85 });
  const ballLine = new THREE.MeshStandardMaterial({ color: 0x34251b, roughness: 1 });

  // Athletic torso and jersey
  sphere(.48, skin, [0, 2.68, 0], [1.08, 1.15, .58], root);
  const jerseyMesh = new THREE.Mesh(new THREE.CylinderGeometry(.43, .52, 1.16, 32, 1, false), jersey);
  jerseyMesh.position.set(0, 2.62, 0);
  jerseyMesh.castShadow = true;
  root.add(jerseyMesh);
  capsule(.12, .23, skin, [0, 3.32, 0], [0, 0, 0], root);

  // Shoulder caps, arms, forearms and hands
  for (const side of [-1, 1]) {
    sphere(.25, skin, [side * .52, 3.08, 0], [.95, 1.05, .9], root);
    capsule(.145, .54, skin, [side * .68, 2.72, 0], [0, 0, side * -.13], root);
    capsule(.125, .53, skinLight, [side * .76, 2.08, -.01], [0, 0, side * .05], root);
    sphere(.14, skin, [side * .79, 1.69, -.02], [.8, 1.05, .65], root);
    // Jersey arm opening trim
    const band = new THREE.Mesh(new THREE.TorusGeometry(.16, .025, 8, 24), trim);
    band.position.set(side * .53, 3.12, 0);
    band.rotation.x = Math.PI / 2;
    root.add(band);
  }

  // Neck, head, ears, face and textured hair
  capsule(.12, .22, skin, [0, 3.42, 0], [0, 0, 0], root);
  sphere(.29, skinLight, [0, 3.82, 0], [.88, 1.08, .82], root);
  for (const side of [-1, 1]) {
    sphere(.065, skin, [side * .255, 3.81, 0], [1, 1.25, .7], root);
    sphere(.027, dark, [side * .105, 3.85, .247], [1, .7, .45], root);
  }
  const hairCap = sphere(.3, dark, [0, 4.02, -.015], [1.02, .62, .95], root);
  hairCap.rotation.z = -.08;
  for (let i = 0; i < 9; i++) {
    const angle = (i / 8) * Math.PI;
    sphere(.09, dark, [Math.cos(angle) * .22, 4.07 + Math.sin(angle) * .06, .04], [1, .85, .9], root);
  }
  capsule(.025, .11, skin, [0, 3.77, .25], [Math.PI / 2, 0, 0], root);

  // Jersey number and collar detail
  const numberCanvas = document.createElement("canvas");
  numberCanvas.width = 256; numberCanvas.height = 256;
  const ctx = numberCanvas.getContext("2d");
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = "#f7eee4";
  ctx.font = "900 154px Arial";
  ctx.textAlign = "center";
  ctx.fillText("23", 128, 177);
  const numberTexture = new THREE.CanvasTexture(numberCanvas);
  const number = new THREE.Mesh(
    new THREE.PlaneGeometry(.48, .48),
    new THREE.MeshBasicMaterial({ map: numberTexture, transparent: true, side: THREE.DoubleSide })
  );
  number.position.set(0, 2.68, .267);
  root.add(number);

  // Shorts with separate leg openings
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(.47, .48, .25, 28), shorts);
  waist.position.set(0, 1.94, 0); root.add(waist);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.24, .22, .58, 20), shorts);
    leg.position.set(side * .245, 1.61, 0); leg.castShadow = true; root.add(leg);
    capsule(.13, .78, skin, [side * .25, .91, 0], [0, 0, side * .025], root);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .22, 16), trim);
    sock.position.set(side * .25, .38, 0); root.add(sock);
    const sneaker = new THREE.Mesh(new THREE.BoxGeometry(.31, .16, .52), shoe);
    sneaker.position.set(side * .25, .22, .09); sneaker.castShadow = true; root.add(sneaker);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(.32, .045, .53), dark);
    sole.position.set(side * .25, .135, .09); root.add(sole);
  }

  // Basketball held at the player's right hip
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.27, 32, 24), ballMat);
  ball.position.set(.99, 1.98, .12); ball.castShadow = true; root.add(ball);
  const seam1 = new THREE.Mesh(new THREE.TorusGeometry(.271, .009, 6, 48), ballLine);
  seam1.position.copy(ball.position); seam1.rotation.y = Math.PI / 2; root.add(seam1);
  const seam2 = new THREE.Mesh(new THREE.TorusGeometry(.271, .009, 6, 48), ballLine);
  seam2.position.copy(ball.position); root.add(seam2);
  root.scale.setScalar(.98);
  root.rotation.y = -.12;
  return root;
}

export default function PlayerModel({ compact = false }) {
  const host = useRef(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, .1, 50);
    camera.position.set(0, 2.15, compact ? 8.2 : 7.1);
    camera.lookAt(0, 2.05, 0);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    element.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xdce5ff, 0x3a241b, 2.1));
    const key = new THREE.DirectionalLight(0xffe8d8, 3.1);
    key.position.set(-3, 7, 5); key.castShadow = true; scene.add(key);
    const rim = new THREE.DirectionalLight(0xe4433e, 2.2);
    rim.position.set(3, 4, -3); scene.add(rim);
    const player = buildPlayer(scene);
    const resize = () => {
      const w = Math.max(1, element.clientWidth);
      const h = Math.max(1, element.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    let frame;
    const render = () => {
      player.rotation.y = -.12 + Math.sin(performance.now() * .00035) * .035;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    render();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.dispose();
      element.removeChild(renderer.domElement);
      scene.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach(mat => { if (mat.map) mat.map.dispose(); mat.dispose(); });
        }
      });
    };
  }, [compact]);
  return <div className={compact ? "player-model player-model-compact" : "player-model"} ref={host} aria-label="3D basketball player model"/>;
}
