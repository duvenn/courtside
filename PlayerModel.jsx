import React, { useEffect, useRef } from "react";
import * as THREE from "three";

function ellipsoid(parent, material, position, scale, radius = 1) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 28, 20), material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function limb(parent, material, start, end, radius, taper = 1) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const delta = new THREE.Vector3().subVectors(b, a);
  const length = delta.length();
  const geometry = new THREE.CylinderGeometry(radius * taper, radius, length, 20, 1);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  ellipsoid(parent, material, start, [radius, radius, radius]);
  ellipsoid(parent, material, end, [radius * taper, radius * taper, radius * taper]);
  return mesh;
}

function buildPlayer(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const skin = new THREE.MeshStandardMaterial({ color: 0x95654d, roughness: .82 });
  const skinShade = new THREE.MeshStandardMaterial({ color: 0x80533f, roughness: .84 });
  const jersey = new THREE.MeshStandardMaterial({ color: 0xc93632, roughness: .72 });
  const jerseySide = new THREE.MeshStandardMaterial({ color: 0x982b2a, roughness: .78 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xf0e8dc, roughness: .6 });
  const shorts = new THREE.MeshStandardMaterial({ color: 0x20262c, roughness: .8 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0xe8e3d9, roughness: .55 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x171413, roughness: .95 });
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xb96a32, roughness: .85 });
  const ballLine = new THREE.MeshStandardMaterial({ color: 0x34251b, roughness: 1 });
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xf0e7dc, roughness: .55 });
  const iris = new THREE.MeshStandardMaterial({ color: 0x38251d, roughness: .45 });
  const mouth = new THREE.MeshStandardMaterial({ color: 0x4b2923, roughness: .8 });
  const accent = new THREE.MeshStandardMaterial({ color: 0xe8d7c7, roughness: .65 });
  const shoeAccent = new THREE.MeshStandardMaterial({ color: 0xb83230, roughness: .55 });

  // One continuous torso silhouette: broad shoulders tapering into the waist.
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(.39, .48, 1.18, 32, 1, false),
    jersey
  );
  torso.position.set(0, 2.63, 0);
  torso.scale.z = .72;
  torso.castShadow = true;
  root.add(torso);
  ellipsoid(root, jersey, [0, 3.13, 0], [1.16, .45, .72], .43);
  ellipsoid(root, jerseySide, [-.35, 2.62, -.01], [.19, .78, .62], .3);
  ellipsoid(root, jerseySide, [.35, 2.62, -.01], [.19, .78, .62], .3);

  // Neck sits inside the jersey collar; head overlaps neck naturally.
  limb(root, skinShade, [0, 3.12, 0], [0, 3.52, 0], .13, .92);
  ellipsoid(root, skin, [0, 3.84, 0], [.29, .37, .25]);
  ellipsoid(root, dark, [0, 4.04, -.015], [.30, .19, .27]);
  ellipsoid(root, dark, [-.17, 4.00, .04], [.12, .13, .18]);
  ellipsoid(root, dark, [.15, 4.02, .02], [.13, .14, .18]);
  for (const side of [-1, 1]) {
    ellipsoid(root, skinShade, [side * .275, 3.83, 0], [.055, .09, .07]);
    ellipsoid(root, dark, [side * .105, 3.86, .224], [.025, .025, .018]);
  }
  // Simple facial planes so the head reads as a model, not a blank sphere.
  ellipsoid(root, skinShade, [0, 3.73, .235], [.045, .055, .025]);
  // Eyes, brows, nose bridge and mouth give the face readable structure at close range.
  for (const side of [-1, 1]) {
    ellipsoid(root, eyeWhite, [side * .105, 3.875, .216], [.064, .032, .025]);
    ellipsoid(root, iris, [side * .105, 3.875, .239], [.022, .024, .012]);
    ellipsoid(root, dark, [side * .105, 3.925, .214], [.078, .018, .025]);
  }
  ellipsoid(root, skinShade, [0, 3.83, .246], [.035, .085, .035]);
  ellipsoid(root, mouth, [0, 3.70, .232], [.075, .012, .018]);
  ellipsoid(root, accent, [0, 3.675, .23], [.052, .009, .012]);

  // Arms are built as connected upper-arm / forearm segments with overlapping joints.
  for (const side of [-1, 1]) {
    const shoulder = [side * .43, 3.12, 0];
    const elbow = [side * .62, 2.62, .025];
    const wrist = [side * .79, 2.08, .10];
    const hand = [side * .83, 1.91, .14];
    ellipsoid(root, skin, shoulder, [.25, .27, .23]);
    limb(root, skin, shoulder, elbow, .17, .82);
    limb(root, skin, elbow, wrist, .135, .78);
    ellipsoid(root, skin, hand, [.12, .16, .09]);
    // Individual fingers fan naturally from the palm.
    for (let finger = 0; finger < 4; finger++) {
      const spread = (finger - 1.5) * .047;
      limb(root, skin, [hand[0] + spread, hand[1] - .035, hand[2] + .015],
        [hand[0] + spread * 1.18, hand[1] - .13 + Math.abs(finger - 1.5) * .018, hand[2] + .025],
        .025, .72);
    }
    limb(root, skin, [hand[0] + side * .07, hand[1] + .015, hand[2]],
      [hand[0] + side * .12, hand[1] - .055, hand[2] + .035], .032, .78);
    if (side === 1) {
      const wristband = new THREE.Mesh(new THREE.CylinderGeometry(.139, .139, .095, 24), shoeAccent);
      wristband.position.set(side * .79, 2.13, .10);
      wristband.rotation.z = -.20;
      root.add(wristband);
    }
    // Armhole binding sits on top of the shoulder, integrated with the jersey.
    const band = new THREE.Mesh(new THREE.TorusGeometry(.17, .025, 8, 24), trim);
    band.position.set(side * .43, 3.12, 0);
    band.rotation.x = Math.PI / 2;
    band.scale.set(1, .82, 1);
    root.add(band);
  }

  // Shorts overlap the waist and upper thighs so there is no floating hip gap.
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(.46, .47, .30, 32), shorts);
  waist.position.set(0, 1.99, 0);
  waist.scale.z = .75;
  waist.castShadow = true;
  root.add(waist);
  for (const side of [-1, 1]) {
    const hip = [side * .235, 1.88, 0];
    const knee = [side * .27, 1.18, .015];
    const ankle = [side * .285, .43, .025];
    // Shorts leg and the exposed leg begin slightly inside the shorts hem.
    const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(.235, .205, .57, 24), shorts);
    shortLeg.position.set(side * .235, 1.68, 0);
    shortLeg.castShadow = true;
    root.add(shortLeg);
    const shortStripe = new THREE.Mesh(new THREE.BoxGeometry(.035, .48, .012), shoeAccent);
    shortStripe.position.set(side * .40, 1.68, .188);
    root.add(shortStripe);
    limb(root, skin, knee, ankle, .135, .88);
    ellipsoid(root, skin, [side * .255, 1.30, .015], [.16, .25, .15]);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(.125, .13, .23, 20), trim);
    sock.position.set(side * .285, .36, .025);
    root.add(sock);
    const sneaker = new THREE.Mesh(new THREE.BoxGeometry(.32, .17, .53), shoe);
    sneaker.position.set(side * .285, .205, .10);
    sneaker.castShadow = true;
    root.add(sneaker);
    const toeCap = new THREE.Mesh(new THREE.BoxGeometry(.25, .055, .16), shoeAccent);
    toeCap.position.set(side * .285, .285, .285);
    root.add(toeCap);
    for (let lace = 0; lace < 3; lace++) {
      const laceBar = new THREE.Mesh(new THREE.BoxGeometry(.15, .012, .025), accent);
      laceBar.position.set(side * .285, .295 + lace * .022, .13 - lace * .045);
      root.add(laceBar);
    }
    const sole = new THREE.Mesh(new THREE.BoxGeometry(.33, .045, .54), dark);
    sole.position.set(side * .285, .115, .10);
    root.add(sole);
  }

  // Ball held against the outside of the right hip, with the right hand close to it.
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.265, 32, 24), ballMat);
  ball.position.set(.98, 1.91, .16);
  ball.castShadow = true;
  root.add(ball);
  const seamA = new THREE.Mesh(new THREE.TorusGeometry(.267, .009, 6, 48), ballLine);
  seamA.position.copy(ball.position); seamA.rotation.y = Math.PI / 2; root.add(seamA);
  const seamC = new THREE.Mesh(new THREE.TorusGeometry(.267, .009, 6, 48), ballLine);
  seamC.position.copy(ball.position); seamC.rotation.x = Math.PI / 2; root.add(seamC);
  const seamB = new THREE.Mesh(new THREE.TorusGeometry(.267, .009, 6, 48), ballLine);
  seamB.position.copy(ball.position); root.add(seamB);

  // Jersey number is attached flush to the chest.
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f7eee4";
  ctx.font = "900 148px Arial";
  ctx.textAlign = "center";
  ctx.fillText("23", 128, 178);
  const texture = new THREE.CanvasTexture(canvas);
  const number = new THREE.Mesh(
    new THREE.PlaneGeometry(.50, .48),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide })
  );
  number.position.set(0, 2.66, .352);
  root.add(number);

  root.rotation.y = -.10;
  return root;
}

export default function PlayerModel({ compact = false }) {
  const host = useRef(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(compact ? 28 : 32, 1, .1, 50);
    camera.position.set(0, 2.18, compact ? 7.6 : 7.0);
    camera.lookAt(0, 2.05, 0);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    element.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xe3eaff, 0x3a241b, 2.0));
    const key = new THREE.DirectionalLight(0xffe8d8, 3.0);
    key.position.set(-3, 7, 5);
    key.castShadow = true;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 1.1);
    fill.position.set(4, 3, 4);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xe4433e, 1.8);
    rim.position.set(3, 4, -3);
    scene.add(rim);
    const player = buildPlayer(scene);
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
    let frame;
    const render = () => {
      player.rotation.y = -.10 + Math.sin(performance.now() * .0003) * .025;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    render();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.dispose();
      if (renderer.domElement.parentNode === element) element.removeChild(renderer.domElement);
      scene.traverse(object => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => {
            if (material.map) material.map.dispose();
            material.dispose();
          });
        }
      });
    };
  }, [compact]);
  return <div className={compact ? "player-model player-model-compact" : "player-model"} ref={host} aria-label="3D basketball player model"/>;
}
