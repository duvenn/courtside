import * as THREE from "three";

const standard = (color, roughness = 0.78, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function findBone(root, pattern) {
  let found = null;
  root.traverse((node) => {
    if (!found && node.isBone && pattern.test(node.name)) found = node;
  });
  return found;
}

function measureHeadInBoneSpace(root, head) {
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  const point = new THREE.Vector3();
  let samples = 0;
  root.traverse((node) => {
    if (!node.isSkinnedMesh || !node.skeleton) return;
    node.skeleton.update();
    const boneIndex = node.skeleton.bones.indexOf(head);
    const indices = node.geometry?.getAttribute("skinIndex");
    const weights = node.geometry?.getAttribute("skinWeight");
    if (boneIndex < 0 || !indices || !weights) return;
    for (let i = 0; i < indices.count; i += 1) {
      let influence = 0;
      for (let j = 0; j < 4; j += 1) {
        if (indices.getComponent(i, j) === boneIndex) influence = Math.max(influence, weights.getComponent(i, j));
      }
      if (influence < 0.2) continue;
      node.getVertexPosition(i, point);
      node.localToWorld(point);
      head.worldToLocal(point);
      bounds.expandByPoint(point);
      samples += 1;
    }
  });
  if (samples < 8 || bounds.isEmpty()) {
    return {
      min: new THREE.Vector3(-0.075, -0.095, -0.06),
      max: new THREE.Vector3(0.075, 0.105, 0.075),
    };
  }
  return { min: bounds.min.clone(), max: bounds.max.clone() };
}

function makeFaceTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 512, 512);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Clean, visible facial features rather than tiny floating geometry.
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
  ctx.strokeStyle = "rgba(245,219,204,.62)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(224, 340); ctx.quadraticCurveTo(256, 349, 288, 340); ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function addAthleteFaceAndHair(root, { hairColor, hairStyle }) {
  const head = findBone(root, /^(mixamorig)?head$/i);
  if (!head) return;
  const { min, max } = measureHeadInBoneSpace(root, head);
  const width = Math.max(0.11, max.x - min.x);
  const height = Math.max(0.14, max.y - min.y);
  const depth = Math.max(0.11, max.z - min.z);
  const cx = (min.x + max.x) * 0.5;
  const cz = (min.z + max.z) * 0.5;

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.78, height * 0.60),
    new THREE.MeshBasicMaterial({
      map: makeFaceTexture(),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  face.name = "Courtside fitted face";
  face.position.set(cx, min.y + height * 0.54, max.z + 0.002);
  head.add(face);

  const hairMat = standard(hairColor || "#171514", 0.95);
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  cap.name = "Courtside fitted hair cap";
  cap.scale.set(width * 0.56, height * (hairStyle === "buzz" ? 0.25 : 0.32), depth * 0.57);
  cap.position.set(cx, max.y - height * 0.13, cz);
  head.add(cap);

  if (hairStyle === "short-curls") {
    const curlGeometry = new THREE.SphereGeometry(Math.max(0.005, width * 0.055), 10, 8);
    for (let row = 0; row < 3; row += 1) {
      for (let col = -3; col <= 3; col += 1) {
        const curl = new THREE.Mesh(curlGeometry, hairMat);
        const x = cx + col * width * 0.105;
        const z = cz + (row - 1) * depth * 0.22;
        const dome = Math.max(0, 1 - (col * col) / 13 - ((row - 1) ** 2) * 0.2);
        curl.position.set(x, max.y - height * 0.02 + dome * height * 0.035, z);
        head.add(curl);
      }
    }
  } else if (hairStyle === "waves") {
    for (let row = 0; row < 3; row += 1) {
      const points = [];
      for (let step = 0; step <= 12; step += 1) {
        const x = cx - width * 0.48 + (step / 12) * width * 0.96;
        const y = max.y - height * 0.045 + Math.sin(step * 1.25 + row * 0.7) * height * 0.018;
        const z = cz + (row - 1) * depth * 0.19;
        points.push(new THREE.Vector3(x, y, z));
      }
      const ridge = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, Math.max(0.002, width * 0.018), 5, false),
        hairMat
      );
      ridge.name = "Courtside wave ridge";
      head.add(ridge);
    }
  }
}

function recolorAthleteKit(root, { skinTone, jerseyColor, shortsColor, trimColor }) {
  root.traverse((node) => {
    if (!node.isMesh || !node.material) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      if (!material.color) return;
      const role = `${node.name} ${material.name}`.toLowerCase();
      if (/skin|body|face|arm|leg|head/.test(role)) {
        material.color.set(skinTone || "#805640");
      } else if (/jersey|uniform|shirt|top/.test(role)) {
        material.color.set(jerseyColor || "#b92f32");
      } else if (/short/.test(role)) {
        material.color.set(shortsColor || "#171c22");
      } else if (/trim|stripe|band|waist/.test(role)) {
        material.color.set(trimColor || "#f0e9dc");
      } else {
        const c = material.color;
        // The published athlete kit is purple/gold. Remap those two palette families,
        // while leaving skin, white footwear and neutral details untouched.
        if (c.b > c.r * 1.18 && c.b > c.g * 1.08) c.set(jerseyColor || "#b92f32");
        else if (c.r > 0.48 && c.g > 0.32 && c.b < 0.30 && Math.abs(c.r - c.g) < 0.34) c.set(trimColor || "#f0e9dc");
      }
      material.needsUpdate = true;
    });
  });
}

function addAthleteSocks(root, trimColor = "#f0e9dc") {
  const sockMaterial = standard(trimColor, 0.9);
  ["L", "R"].forEach((side) => {
    const lowerLeg =
      findBone(root, new RegExp(`^LowerLeg_${side}import * as THREE from "three";

const standard = (color, roughness = 0.78, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function findBone(root, pattern) {
  let found = null;
  root.traverse((node) => {
    if (!found && node.isBone && pattern.test(node.name)) found = node;
  });
  return found;
}

function measureHeadInBoneSpace(root, head) {
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  const point = new THREE.Vector3();
  let samples = 0;
  root.traverse((node) => {
    if (!node.isSkinnedMesh || !node.skeleton) return;
    node.skeleton.update();
    const boneIndex = node.skeleton.bones.indexOf(head);
    const indices = node.geometry?.getAttribute("skinIndex");
    const weights = node.geometry?.getAttribute("skinWeight");
    if (boneIndex < 0 || !indices || !weights) return;
    for (let i = 0; i < indices.count; i += 1) {
      let influence = 0;
      for (let j = 0; j < 4; j += 1) {
        if (indices.getComponent(i, j) === boneIndex) influence = Math.max(influence, weights.getComponent(i, j));
      }
      if (influence < 0.2) continue;
      node.getVertexPosition(i, point);
      node.localToWorld(point);
      head.worldToLocal(point);
      bounds.expandByPoint(point);
      samples += 1;
    }
  });
  if (samples < 8 || bounds.isEmpty()) {
    return {
      min: new THREE.Vector3(-0.075, -0.095, -0.06),
      max: new THREE.Vector3(0.075, 0.105, 0.075),
    };
  }
  return { min: bounds.min.clone(), max: bounds.max.clone() };
}

function makeFaceTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 512, 512);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Clean, visible facial features rather than tiny floating geometry.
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
  ctx.strokeStyle = "rgba(245,219,204,.62)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(224, 340); ctx.quadraticCurveTo(256, 349, 288, 340); ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function addAthleteFaceAndHair(root, { hairColor, hairStyle }) {
  const head = findBone(root, /^(mixamorig)?head$/i);
  if (!head) return;
  const { min, max } = measureHeadInBoneSpace(root, head);
  const width = Math.max(0.11, max.x - min.x);
  const height = Math.max(0.14, max.y - min.y);
  const depth = Math.max(0.11, max.z - min.z);
  const cx = (min.x + max.x) * 0.5;
  const cz = (min.z + max.z) * 0.5;

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.78, height * 0.60),
    new THREE.MeshBasicMaterial({
      map: makeFaceTexture(),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  face.name = "Courtside fitted face";
  face.position.set(cx, min.y + height * 0.54, max.z + 0.002);
  head.add(face);

  const hairMat = standard(hairColor || "#171514", 0.95);
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  cap.name = "Courtside fitted hair cap";
  cap.scale.set(width * 0.56, height * (hairStyle === "buzz" ? 0.25 : 0.32), depth * 0.57);
  cap.position.set(cx, max.y - height * 0.13, cz);
  head.add(cap);

  if (hairStyle === "short-curls") {
    const curlGeometry = new THREE.SphereGeometry(Math.max(0.005, width * 0.055), 10, 8);
    for (let row = 0; row < 3; row += 1) {
      for (let col = -3; col <= 3; col += 1) {
        const curl = new THREE.Mesh(curlGeometry, hairMat);
        const x = cx + col * width * 0.105;
        const z = cz + (row - 1) * depth * 0.22;
        const dome = Math.max(0, 1 - (col * col) / 13 - ((row - 1) ** 2) * 0.2);
        curl.position.set(x, max.y - height * 0.02 + dome * height * 0.035, z);
        head.add(curl);
      }
    }
  } else if (hairStyle === "waves") {
    for (let row = 0; row < 3; row += 1) {
      const points = [];
      for (let step = 0; step <= 12; step += 1) {
        const x = cx - width * 0.48 + (step / 12) * width * 0.96;
        const y = max.y - height * 0.045 + Math.sin(step * 1.25 + row * 0.7) * height * 0.018;
        const z = cz + (row - 1) * depth * 0.19;
        points.push(new THREE.Vector3(x, y, z));
      }
      const ridge = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, Math.max(0.002, width * 0.018), 5, false),
        hairMat
      );
      ridge.name = "Courtside wave ridge";
      head.add(ridge);
    }
  }
}

function recolorAthleteKit(root, { skinTone, jerseyColor, shortsColor, trimColor }) {
  root.traverse((node) => {
    if (!node.isMesh || !node.material) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      if (!material.color) return;
      const role = `${node.name} ${material.name}`.toLowerCase();
      if (/skin|body|face|arm|leg|head/.test(role)) {
        material.color.set(skinTone || "#805640");
      } else if (/jersey|uniform|shirt|top/.test(role)) {
        material.color.set(jerseyColor || "#b92f32");
      } else if (/short/.test(role)) {
        material.color.set(shortsColor || "#171c22");
      } else if (/trim|stripe|band|waist/.test(role)) {
        material.color.set(trimColor || "#f0e9dc");
      } else {
        const c = material.color;
        // The published athlete kit is purple/gold. Remap those two palette families,
        // while leaving skin, white footwear and neutral details untouched.
        if (c.b > c.r * 1.18 && c.b > c.g * 1.08) c.set(jerseyColor || "#b92f32");
        else if (c.r > 0.48 && c.g > 0.32 && c.b < 0.30 && Math.abs(c.r - c.g) < 0.34) c.set(trimColor || "#f0e9dc");
      }
      material.needsUpdate = true;
    });
  });
}

function addAthleteSocks(root, trimColor = "#f0e9dc") {
  const sockMaterial = standard(trimColor, 0.9);
  ["L", "R"].forEach((side) => {
, "i")) ||
      findBone(root, new RegExp(`^mixamorig${side === "L" ? "Left" : "Right"}Legimport * as THREE from "three";

const standard = (color, roughness = 0.78, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function findBone(root, pattern) {
  let found = null;
  root.traverse((node) => {
    if (!found && node.isBone && pattern.test(node.name)) found = node;
  });
  return found;
}

function measureHeadInBoneSpace(root, head) {
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  const point = new THREE.Vector3();
  let samples = 0;
  root.traverse((node) => {
    if (!node.isSkinnedMesh || !node.skeleton) return;
    node.skeleton.update();
    const boneIndex = node.skeleton.bones.indexOf(head);
    const indices = node.geometry?.getAttribute("skinIndex");
    const weights = node.geometry?.getAttribute("skinWeight");
    if (boneIndex < 0 || !indices || !weights) return;
    for (let i = 0; i < indices.count; i += 1) {
      let influence = 0;
      for (let j = 0; j < 4; j += 1) {
        if (indices.getComponent(i, j) === boneIndex) influence = Math.max(influence, weights.getComponent(i, j));
      }
      if (influence < 0.2) continue;
      node.getVertexPosition(i, point);
      node.localToWorld(point);
      head.worldToLocal(point);
      bounds.expandByPoint(point);
      samples += 1;
    }
  });
  if (samples < 8 || bounds.isEmpty()) {
    return {
      min: new THREE.Vector3(-0.075, -0.095, -0.06),
      max: new THREE.Vector3(0.075, 0.105, 0.075),
    };
  }
  return { min: bounds.min.clone(), max: bounds.max.clone() };
}

function makeFaceTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 512, 512);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Clean, visible facial features rather than tiny floating geometry.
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
  ctx.strokeStyle = "rgba(245,219,204,.62)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(224, 340); ctx.quadraticCurveTo(256, 349, 288, 340); ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function addAthleteFaceAndHair(root, { hairColor, hairStyle }) {
  const head = findBone(root, /^(mixamorig)?head$/i);
  if (!head) return;
  const { min, max } = measureHeadInBoneSpace(root, head);
  const width = Math.max(0.11, max.x - min.x);
  const height = Math.max(0.14, max.y - min.y);
  const depth = Math.max(0.11, max.z - min.z);
  const cx = (min.x + max.x) * 0.5;
  const cz = (min.z + max.z) * 0.5;

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.78, height * 0.60),
    new THREE.MeshBasicMaterial({
      map: makeFaceTexture(),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  face.name = "Courtside fitted face";
  face.position.set(cx, min.y + height * 0.54, max.z + 0.002);
  head.add(face);

  const hairMat = standard(hairColor || "#171514", 0.95);
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  cap.name = "Courtside fitted hair cap";
  cap.scale.set(width * 0.56, height * (hairStyle === "buzz" ? 0.25 : 0.32), depth * 0.57);
  cap.position.set(cx, max.y - height * 0.13, cz);
  head.add(cap);

  if (hairStyle === "short-curls") {
    const curlGeometry = new THREE.SphereGeometry(Math.max(0.005, width * 0.055), 10, 8);
    for (let row = 0; row < 3; row += 1) {
      for (let col = -3; col <= 3; col += 1) {
        const curl = new THREE.Mesh(curlGeometry, hairMat);
        const x = cx + col * width * 0.105;
        const z = cz + (row - 1) * depth * 0.22;
        const dome = Math.max(0, 1 - (col * col) / 13 - ((row - 1) ** 2) * 0.2);
        curl.position.set(x, max.y - height * 0.02 + dome * height * 0.035, z);
        head.add(curl);
      }
    }
  } else if (hairStyle === "waves") {
    for (let row = 0; row < 3; row += 1) {
      const points = [];
      for (let step = 0; step <= 12; step += 1) {
        const x = cx - width * 0.48 + (step / 12) * width * 0.96;
        const y = max.y - height * 0.045 + Math.sin(step * 1.25 + row * 0.7) * height * 0.018;
        const z = cz + (row - 1) * depth * 0.19;
        points.push(new THREE.Vector3(x, y, z));
      }
      const ridge = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, Math.max(0.002, width * 0.018), 5, false),
        hairMat
      );
      ridge.name = "Courtside wave ridge";
      head.add(ridge);
    }
  }
}

function recolorAthleteKit(root, { skinTone, jerseyColor, shortsColor, trimColor }) {
  root.traverse((node) => {
    if (!node.isMesh || !node.material) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      if (!material.color) return;
      const role = `${node.name} ${material.name}`.toLowerCase();
      if (/skin|body|face|arm|leg|head/.test(role)) {
        material.color.set(skinTone || "#805640");
      } else if (/jersey|uniform|shirt|top/.test(role)) {
        material.color.set(jerseyColor || "#b92f32");
      } else if (/short/.test(role)) {
        material.color.set(shortsColor || "#171c22");
      } else if (/trim|stripe|band|waist/.test(role)) {
        material.color.set(trimColor || "#f0e9dc");
      } else {
        const c = material.color;
        // The published athlete kit is purple/gold. Remap those two palette families,
        // while leaving skin, white footwear and neutral details untouched.
        if (c.b > c.r * 1.18 && c.b > c.g * 1.08) c.set(jerseyColor || "#b92f32");
        else if (c.r > 0.48 && c.g > 0.32 && c.b < 0.30 && Math.abs(c.r - c.g) < 0.34) c.set(trimColor || "#f0e9dc");
      }
      material.needsUpdate = true;
    });
  });
}

function addAthleteSocks(root, trimColor = "#f0e9dc") {
  const sockMaterial = standard(trimColor, 0.9);
  ["L", "R"].forEach((side) => {
, "i"));
    if (!lowerLeg) return;
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.048, 0.17, 16, 1, true), sockMaterial);
    sock.name = `Courtside ${side} sock`;
    sock.position.set(0, -0.085, 0);
    lowerLeg.add(sock);
  });
}

function addHandBall(root) {
  const rightHand = findBone(root, /^(Hand_R|mixamorigRightHand)$/i);
  const holder = rightHand || root;
  const ball = new THREE.Group();
  ball.name = "Preview basketball";
  const material = standard("#c87936", 0.8);
  const seam = standard("#2b211b", 0.9);
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 24), material);
  ball.add(sphere);
  [0, Math.PI / 2].forEach((rotation) => {
    const line = new THREE.Mesh(new THREE.TorusGeometry(0.121, 0.003, 6, 40), seam);
    line.rotation.y = rotation;
    ball.add(line);
  });
  ball.position.set(0, -0.01, 0.13);
  holder.add(ball);
}

function addLegacyAppearance(root, config) {
  const head = findBone(root, /mixamorigHead$/i);
  if (!head) return;
  const faceTexture = makeFaceTexture();
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.13, 0.14),
    new THREE.MeshBasicMaterial({ map: faceTexture, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  );
  face.name = "Courtside fitted face";
  face.position.set(0, 0.065, 0.105);
  head.add(face);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    standard(config.hairColor, 0.95)
  );
  hair.scale.set(1.1, 0.78, 1.08);
  hair.position.set(0, 0.125, -0.004);
  hair.name = "Courtside hair";
  head.add(hair);
}

export function addPlayerAppearance(root, options = {}) {
  const config = {
    skinTone: options.skinTone || "#805640",
    hairColor: options.hairColor || "#171514",
    hairStyle: options.hairStyle || "short-curls",
    jerseyColor: options.jerseyColor || "#b92f32",
    shortsColor: options.shortsColor || "#171c22",
    trimColor: options.trimColor || "#f0e9dc",
    showBall: options.showBall ?? false,
  };
  const athleteRig = !!findBone(root, /^(Head|Hips|UpperArm_L|UpperArm_R)$/i);
  if (athleteRig) {
    recolorAthleteKit(root, config);
    addAthleteFaceAndHair(root, config);
    addAthleteSocks(root, config.trimColor);
    if (!config.showBall) {
      root.traverse((node) => {
        if (/ball/i.test(node.name) && node.isMesh) node.visible = false;
      });
    }
  } else {
    addLegacyAppearance(root, config);
  }
  if (config.showBall && !athleteRig) addHandBall(root);
  return root;
}
