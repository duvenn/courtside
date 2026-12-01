import * as THREE from "three";

const mat = (color, roughness = 0.82) => new THREE.MeshStandardMaterial({ color, roughness });

function findBone(root, name) {
  let result = null;
  root.traverse((node) => {
    if (!result && node.isBone && node.name.toLowerCase() === name.toLowerCase()) result = node;
  });
  return result;
}

function getBoneBounds(root, bone) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  let count = 0;
  root.traverse((node) => {
    if (!node.isSkinnedMesh || !node.skeleton) return;
    const index = node.skeleton.bones.indexOf(bone);
    const skinIndex = node.geometry.getAttribute("skinIndex");
    const skinWeight = node.geometry.getAttribute("skinWeight");
    if (index < 0 || !skinIndex || !skinWeight) return;
    for (let i = 0; i < skinIndex.count; i += 1) {
      let weight = 0;
      for (let j = 0; j < 4; j += 1) {
        if (skinIndex.getComponent(i, j) === index) weight += skinWeight.getComponent(i, j);
      }
      if (weight < 0.2) continue;
      node.getVertexPosition(i, v);
      node.localToWorld(v);
      bone.worldToLocal(v);
      box.expandByPoint(v);
      count += 1;
    }
  });
  if (count < 8 || box.isEmpty()) {
    return { min: new THREE.Vector3(-0.075, -0.095, -0.06), max: new THREE.Vector3(0.075, 0.105, 0.075) };
  }
  return { min: box.min.clone(), max: box.max.clone() };
}

function makeFaceTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 512, 512);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.fillStyle = "#f5eee6";
  ctx.beginPath(); ctx.ellipse(178, 210, 34, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(334, 210, 34, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#281c18";
  ctx.beginPath(); ctx.ellipse(180, 212, 14, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(332, 212, 14, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#0d1012";
  ctx.beginPath(); ctx.arc(182, 211, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(334, 211, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#211813";
  ctx.lineWidth = 18;
  ctx.beginPath(); ctx.moveTo(136, 167); ctx.quadraticCurveTo(178, 144, 218, 168); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(294, 168); ctx.quadraticCurveTo(335, 145, 376, 167); ctx.stroke();
  ctx.strokeStyle = "rgba(55,31,25,.78)";
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(256, 218); ctx.quadraticCurveTo(245, 262, 255, 277); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(248, 279); ctx.quadraticCurveTo(256, 285, 264, 279); ctx.stroke();
  ctx.strokeStyle = "#54251f";
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(206, 339); ctx.quadraticCurveTo(256, 363, 306, 339); ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function addHairStyle(root, hairColor, hairStyle) {
  const head = findBone(root, "Head");
  if (!head) return;
  const bounds = getBoneBounds(root, head);
  const width = Math.max(0.11, bounds.max.x - bounds.min.x);
  const height = Math.max(0.14, bounds.max.y - bounds.min.y);
  const depth = Math.max(0.11, bounds.max.z - bounds.min.z);
  // Hide the source pack's default cut only; its face, skin, jersey and shoes remain intact.
  root.traverse((node) => {
    if (!node.isMesh || !node.material) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      if ((material.name || "").toLowerCase() === "hair_black") material.visible = false;
    });
  });
  const hair = mat(hairColor || "#171514", 0.94);
  const capHeight = hairStyle === "buzz" ? 0.20 : hairStyle === "waves" ? 0.34 : 0.31;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), hair);
  cap.name = "Courtside custom hairstyle";
  cap.scale.set(width * 0.56, height * capHeight, depth * 0.56);
  cap.position.set((bounds.min.x + bounds.max.x) * .5, bounds.max.y - height * .12, (bounds.min.z + bounds.max.z) * .5);
  head.add(cap);
  if (hairStyle === "short-curls") {
    const geometry = new THREE.SphereGeometry(Math.max(.004, width * .047), 10, 8);
    for (let row = 0; row < 3; row += 1) {
      for (let col = -3; col <= 3; col += 1) {
        const curl = new THREE.Mesh(geometry, hair);
        const dome = Math.max(0, 1 - col * col / 13 - (row - 1) ** 2 * .2);
        curl.position.set(cap.position.x + col * width * .105, bounds.max.y - height * .035 + dome * height * .045, cap.position.z + (row - 1) * depth * .19);
        head.add(curl);
      }
    }
  } else if (hairStyle === "waves") {
    for (let row = 0; row < 3; row += 1) {
      const points = [];
      for (let step = 0; step <= 14; step += 1) {
        const px = cap.position.x - width * .48 + step / 14 * width * .96;
        const py = bounds.max.y - height * .025 + Math.sin(step * 1.25 + row * .7) * height * .018;
        points.push(new THREE.Vector3(px, py, cap.position.z + (row - 1) * depth * .18));
      }
      head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, Math.max(.002, width * .014), 5, false), hair));
    }
  }
}


function addAthleteFace(root, skinTone, hairColor) {
  const head = findBone(root, "Head");
  if (!head) return;
  const bounds = getBoneBounds(root, head);
  const width = Math.max(0.11, bounds.max.x - bounds.min.x);
  const height = Math.max(0.14, bounds.max.y - bounds.min.y);
  const depth = Math.max(0.11, bounds.max.z - bounds.min.z);
  const cx = (bounds.min.x + bounds.max.x) * 0.5;
  const frontZ = bounds.max.z + depth * 0.045;
  const eyeY = bounds.min.y + height * 0.62;
  const mouthY = bounds.min.y + height * 0.27;
  const skin = mat(skinTone || "#805640", 0.86);
  const eyeWhite = new THREE.MeshStandardMaterial({ color: "#f4eee7", roughness: 0.52 });
  const iris = new THREE.MeshStandardMaterial({ color: "#34251d", roughness: 0.45 });
  const pupil = new THREE.MeshStandardMaterial({ color: "#090909", roughness: 0.32 });
  const brow = mat(hairColor || "#171514", 0.98);
  const lip = mat("#512820", 0.76);

  const addOval = (name, material, x, y, z, sx, sy, sz) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), material);
    mesh.name = name;
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    head.add(mesh);
    return mesh;
  };

  [-1, 1].forEach((side) => {
    const ex = cx + side * width * 0.215;
    addOval("Courtside eye white", eyeWhite, ex, eyeY, frontZ, width * 0.095, height * 0.042, depth * 0.035);
    addOval("Courtside iris", iris, ex + side * width * 0.012, eyeY, frontZ + depth * 0.032, width * 0.041, height * 0.042, depth * 0.022);
    addOval("Courtside pupil", pupil, ex + side * width * 0.014, eyeY, frontZ + depth * 0.05, width * 0.021, height * 0.028, depth * 0.013);
    const browPoints = [
      new THREE.Vector3(ex - width * 0.10, eyeY + height * 0.105, frontZ + depth * 0.025),
      new THREE.Vector3(ex, eyeY + height * 0.13, frontZ + depth * 0.035),
      new THREE.Vector3(ex + width * 0.10, eyeY + height * 0.105, frontZ + depth * 0.025)
    ];
    const browCurve = new THREE.CatmullRomCurve3(browPoints);
    const browMesh = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 12, width * 0.018, 6, false), brow);
    browMesh.name = "Courtside eyebrow";
    head.add(browMesh);

    const ear = addOval(
      "Courtside ear",
      skin,
      cx + side * width * 0.51,
      bounds.min.y + height * 0.48,
      (bounds.min.z + bounds.max.z) * 0.5,
      width * 0.085,
      height * 0.115,
      depth * 0.07
    );
  });

  addOval("Courtside nose bridge", skin, cx, bounds.min.y + height * 0.47, frontZ + depth * 0.035, width * 0.052, height * 0.115, depth * 0.048);
  addOval("Courtside nose tip", skin, cx, bounds.min.y + height * 0.39, frontZ + depth * 0.08, width * 0.07, height * 0.05, depth * 0.055);

  const mouthPoints = [
    new THREE.Vector3(cx - width * 0.16, mouthY + height * 0.01, frontZ + depth * 0.035),
    new THREE.Vector3(cx, mouthY - height * 0.015, frontZ + depth * 0.045),
    new THREE.Vector3(cx + width * 0.16, mouthY + height * 0.01, frontZ + depth * 0.035)
  ];
  const mouth = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mouthPoints), 14, width * 0.017, 6, false), lip);
  mouth.name = "Courtside mouth";
  head.add(mouth);
}

function addBoneAlignedSocks(root, sockColor) {
  const sockMaterial = mat(sockColor || "#f4f0e8", 0.9);
  ["L", "R"].forEach((side) => {
    const lowerLeg = findBone(root, "LowerLeg_" + side);
    const foot = findBone(root, "Foot_" + side);
    if (!lowerLeg || !foot) return;

    const bounds = getBoneBounds(root, lowerLeg);
    const ankle = lowerLeg.worldToLocal(foot.getWorldPosition(new THREE.Vector3()));
    const kneeDirection = bounds.min.clone().add(bounds.max).multiplyScalar(0.5).sub(ankle);
    const segmentLength = kneeDirection.length();
    if (!Number.isFinite(segmentLength) || segmentLength < 0.04) return;
    kneeDirection.normalize();

    const sockLength = Math.min(0.19, Math.max(0.12, segmentLength * 0.64));
    const center = ankle.clone().addScaledVector(kneeDirection, sockLength * 0.55);
    const radius = 0.043;
    const sock = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.98, radius * 1.04, sockLength, 20, 2, false),
      sockMaterial
    );
    sock.name = "Courtside sock " + side;
    sock.position.copy(center);
    sock.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), kneeDirection);
    lowerLeg.add(sock);

    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.98, 0.0032, 6, 24),
      mat("#d8d3ca", 0.92)
    );
    cuff.name = "Courtside sock cuff " + side;
    cuff.position.copy(center).addScaledVector(kneeDirection, sockLength * 0.48);
    cuff.quaternion.copy(sock.quaternion);
    lowerLeg.add(cuff);
  });
}

function recolorKit(root, options) {
  // The new Vinish Basketball Player GLB already contains authored face, hair,
  // jersey, socks and sneakers. Preserve its face texture and recolor by the
  // source material names instead of tinting every blue-looking mesh.
  const materialColors = {
    skin_5: options.skinTone,
    hair_black: options.hairColor,
    kit_purple: options.jerseyColor,
    kit_gold: options.trimColor,
    jersey: options.jerseyColor,
    shorts: options.shortsColor,
    sneaker_white: options.shoeColor,
    sole_white: options.soleColor,
    sole_black: options.soleColor,
    sock_white: options.sockColor,
    band_white: options.trimColor,
  };
  root.traverse((node) => {
    if (!node.isMesh || !node.material) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      if (!material.color) return;
      const key = (material.name || node.name || "").toLowerCase();
      const nextColor = materialColors[key];
      if (nextColor) material.color.set(nextColor);
      if (material.map) material.map.colorSpace = THREE.SRGBColorSpace;
      material.needsUpdate = true;
    });
  });
}

function addJerseyNumbers(root, jerseyNumber) {
  const chest = findBone(root, "Chest") || findBone(root, "Spine2") || findBone(root, "mixamorigSpine2");
  if (!chest) return;
  const bounds = getBoneBounds(root, chest);
  const width = Math.max(0.20, bounds.max.x - bounds.min.x);
  const height = Math.max(0.12, bounds.max.y - bounds.min.y);
  const textureCanvas = document.createElement("canvas");
  textureCanvas.width = 256;
  textureCanvas.height = 256;
  const ctx = textureCanvas.getContext("2d");
  ctx.clearRect(0, 0, 256, 256);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 174px Arial, sans-serif";
  ctx.lineJoin = "round";
  ctx.lineWidth = 14;
  ctx.strokeStyle = "#642326";
  ctx.strokeText(String(jerseyNumber || "23").slice(0, 2), 128, 134);
  ctx.fillStyle = "#fffaf0";
  ctx.fillText(String(jerseyNumber || "23").slice(0, 2), 128, 134);
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const planeWidth = Math.min(0.24, width * 0.42);
  const planeHeight = Math.min(0.20, height * 0.40);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(planeWidth, planeHeight), material);
  front.name = "Courtside jersey number front";
  front.position.set(0, bounds.min.y + height * 0.56, bounds.max.z + 0.004);
  front.renderOrder = 5;
  chest.add(front);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(planeWidth, planeHeight), material);
  back.name = "Courtside jersey number back";
  back.position.set(0, bounds.min.y + height * 0.56, bounds.min.z - 0.004);
  back.rotation.y = Math.PI;
  back.renderOrder = 5;
  chest.add(back);
}

function addSocks(root, trimColor) {
  const sockMaterial = mat(trimColor, 0.9);
  const legNames = ["LeftLeg", "RightLeg"];
  legNames.forEach((name) => {
    const side = name === "LeftLeg" ? "L" : "R";
    const leg = findBone(root, "LowerLeg_" + side) || findBone(root, name) || findBone(root, "mixamorig" + name);
    if (!leg) return;
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.048, 0.17, 18, 2, false), sockMaterial);
    sock.name = "Courtside " + name + " sock";
    sock.position.set(0, -0.085, 0);
    leg.add(sock);
  });
}

function addLegacyFace(root, options) {
  const head = findBone(root, "mixamorigHead");
  if (!head) return;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.13, 0.14),
    new THREE.MeshBasicMaterial({ map: makeFaceTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide })
  );
  face.position.set(0, 0.065, 0.105);
  head.add(face);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(options.hairColor, 0.95));
  hair.scale.set(1.1, 0.78, 1.08);
  hair.position.set(0, 0.125, -0.004);
  head.add(hair);
}

export function addPlayerAppearance(root, options = {}) {
  const config = {
    skinTone: options.skinTone || "#805640",
    hairColor: options.hairColor || "#171514",
    hairStyle: options.hairStyle || "short-curls",
    jerseyNumber: options.jerseyNumber || "23",
    jerseyColor: options.jerseyColor || "#b92f32",
    shortsColor: options.shortsColor || "#171c22",
    trimColor: options.trimColor || "#f0e9dc",
    shoeColor: options.shoeColor || "#f3f1eb",
    soleColor: options.soleColor || "#24282d",
    sockColor: options.sockColor || "#f4f0e8",
    showBall: options.showBall ?? false,
  };
  const athleteRig = !!(findBone(root, "Head") && findBone(root, "Hips"));
  if (athleteRig) {
    recolorKit(root, config);
    // Fit facial features and cosmetic hair directly to the athlete's Head bone.
    addAthleteFace(root, config.skinTone, config.hairColor);
    addHairStyle(root, config.hairColor, config.hairStyle);
    addBoneAlignedSocks(root, config.sockColor);
    addJerseyNumbers(root, config.jerseyNumber);
    root.traverse((node) => {
      if (/ball/i.test(node.name) && !config.showBall) node.visible = false;
      if (!node.material || config.showBall) return;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.forEach((material) => {
        const name = (material.name || "").toLowerCase();
        if (name === "ball_orange" || name === "seam_black") material.visible = false;
      });
    });
  } else {
    addLegacyFace(root, config);
  }
  return root;
}
