import * as THREE from "three";

const standard = (color, roughness = 0.72, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const mesh = (geometry, material, name) => {
  const item = new THREE.Mesh(geometry, material);
  item.name = name;
  item.castShadow = true;
  item.receiveShadow = true;
  return item;
};

function findBone(root, pattern) {
  let found = null;
  root.traverse((node) => {
    if (!found && node.isBone && pattern.test(node.name)) found = node;
  });
  return found;
}

function addFaceAndHair(root, { skinTone, hairColor, hairStyle }) {
  const head = findBone(root, /mixamorigHead$/i) || findBone(root, /head$/i);
  if (!head) return;

  const skin = standard(skinTone, 0.78);
  const hair = standard(hairColor, 0.94);
  const brow = standard(hairColor, 0.92);
  const eyeWhite = standard("#f4eee5", 0.35);
  const iris = standard("#4a3024", 0.34);
  const pupil = standard("#111315", 0.24);
  const lip = standard("#5d302a", 0.75);

  const face = new THREE.Group();
  face.name = "Courtside face details";
  head.add(face);

  // Soft facial plane follows the head bone so the features remain aligned in motion.
  const facePlane = mesh(new THREE.SphereGeometry(0.074, 24, 18), skin, "Face plane");
  facePlane.scale.set(0.84, 1.02, 0.25);
  facePlane.position.set(0, 0.072, 0.066);
  face.add(facePlane);

  [-1, 1].forEach((side) => {
    const ear = mesh(new THREE.SphereGeometry(0.018, 14, 12), skin, "Ear");
    ear.scale.set(0.68, 1.12, 0.65);
    ear.position.set(side * 0.075, 0.065, 0.005);
    face.add(ear);

    const eyeSocket = mesh(new THREE.SphereGeometry(0.014, 16, 12), eyeWhite, "Eye");
    eyeSocket.scale.set(1.08, 0.72, 0.62);
    eyeSocket.position.set(side * 0.031, 0.091, 0.084);
    face.add(eyeSocket);

    const irisMesh = mesh(new THREE.SphereGeometry(0.0074, 12, 10), iris, "Iris");
    irisMesh.position.set(side * 0.031, 0.09, 0.094);
    face.add(irisMesh);

    const pupilMesh = mesh(new THREE.SphereGeometry(0.0038, 10, 8), pupil, "Pupil");
    pupilMesh.position.set(side * 0.031, 0.09, 0.1);
    face.add(pupilMesh);

    const eyebrow = mesh(new THREE.BoxGeometry(0.034, 0.006, 0.008), brow, "Eyebrow");
    eyebrow.position.set(side * 0.031, 0.112, 0.086);
    eyebrow.rotation.z = side * -0.055;
    face.add(eyebrow);
  });

  const nose = mesh(new THREE.SphereGeometry(0.014, 14, 12), skin, "Nose");
  nose.scale.set(0.72, 1.1, 0.85);
  nose.position.set(0, 0.061, 0.095);
  face.add(nose);

  const mouthCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.018, 0.027, 0.083),
    new THREE.Vector3(0, 0.024, 0.088),
    new THREE.Vector3(0.018, 0.027, 0.083),
  ]);
  const mouth = mesh(new THREE.TubeGeometry(mouthCurve, 12, 0.0027, 5, false), lip, "Mouth");
  face.add(mouth);

  // A fitted scalp cap and short textured curls create a readable silhouette from gameplay distance.
  const cap = mesh(
    new THREE.SphereGeometry(0.09, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hair,
    "Hair cap"
  );
  cap.scale.set(1.02, 0.82, 1.08);
  cap.position.set(0, 0.125, -0.004);
  face.add(cap);

  if (hairStyle === "short-curls") {
    const curlGeo = new THREE.SphereGeometry(0.012, 10, 8);
    for (let row = 0; row < 4; row += 1) {
      for (let col = -3; col <= 3; col += 1) {
        const x = col * 0.019 + (row % 2) * 0.008;
        const z = 0.045 - row * 0.026;
        if ((x * x) / 0.0062 + (z * z) / 0.0062 > 0.92) continue;
        const curl = mesh(curlGeo, hair, "Hair curl");
        curl.scale.set(1, 0.9, 0.86);
        curl.position.set(x, 0.185 - Math.abs(x) * 0.08 - row * 0.002, z);
        face.add(curl);
      }
    }
    for (let i = -2; i <= 2; i += 1) {
      const curl = mesh(new THREE.SphereGeometry(0.011, 10, 8), hair, "Front hairline");
      curl.position.set(i * 0.025, 0.108 + Math.abs(i) * 0.002, 0.068);
      face.add(curl);
    }
  } else if (hairStyle === "waves") {
    for (let row = 0; row < 4; row += 1) {
      const z = 0.044 - row * 0.027;
      const points = [];
      for (let step = 0; step <= 12; step += 1) {
        const x = -0.069 + step * 0.0115;
        const y = 0.176 - (x * x) * 1.2 + Math.sin(step * 1.2 + row * 0.6) * 0.003;
        points.push(new THREE.Vector3(x, y, z));
      }
      const ridge = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.004, 5, false), brow, "Hair wave");
      face.add(ridge);
    }
  }
}

function addBasketballUniform(root, { jerseyNumber, jerseyColor, shortsColor, trimColor }) {
  const uniform = new THREE.Group();
  uniform.name = "Courtside basketball uniform";
  root.add(uniform);

  const jerseyMat = standard(jerseyColor, 0.68, 0.02);
  const shortsMat = standard(shortsColor, 0.78);
  const trimMat = standard(trimColor, 0.56);

  const jersey = mesh(new THREE.CylinderGeometry(0.245, 0.215, 0.66, 36, 2, true), jerseyMat, "Jersey");
  jersey.position.set(0, 1.17, 0);
  uniform.add(jersey);

  const hem = mesh(new THREE.TorusGeometry(0.216, 0.012, 8, 40), trimMat, "Jersey hem");
  hem.rotation.x = Math.PI / 2;
  hem.position.set(0, 0.84, 0);
  uniform.add(hem);

  const collar = mesh(new THREE.TorusGeometry(0.086, 0.012, 8, 32), trimMat, "Jersey collar");
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.49, 0);
  uniform.add(collar);

  // Shoulder straps and side inserts give the jersey a basketball cut instead of a plain tube.
  [-1, 1].forEach((side) => {
    const strap = mesh(new THREE.BoxGeometry(0.07, 0.19, 0.025), trimMat, "Jersey shoulder trim");
    strap.position.set(side * 0.185, 1.405, 0.105);
    uniform.add(strap);

    const sidePanel = mesh(new THREE.BoxGeometry(0.018, 0.48, 0.018), trimMat, "Jersey side panel");
    sidePanel.position.set(side * 0.22, 1.17, 0.1);
    uniform.add(sidePanel);
  });

  const shorts = mesh(new THREE.CylinderGeometry(0.225, 0.205, 0.36, 36, 2, true), shortsMat, "Basketball shorts");
  shorts.position.set(0, 0.68, 0);
  uniform.add(shorts);

  const waistband = mesh(new THREE.TorusGeometry(0.218, 0.018, 8, 40), trimMat, "Shorts waistband");
  waistband.rotation.x = Math.PI / 2;
  waistband.position.set(0, 0.86, 0);
  uniform.add(waistband);

  [-1, 1].forEach((side) => {
    const stripe = mesh(new THREE.BoxGeometry(0.018, 0.3, 0.014), trimMat, "Shorts side stripe");
    stripe.position.set(side * 0.205, 0.68, 0.09);
    uniform.add(stripe);
  });

  // Readable jersey numbers on front and back.
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = "#f7f1e8";
  ctx.font = "900 164px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(jerseyNumber).slice(0, 2), 128, 132);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const numberMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
  const frontNumber = mesh(new THREE.PlaneGeometry(0.19, 0.2), numberMat, "Jersey front number");
  frontNumber.position.set(0, 1.19, 0.249);
  uniform.add(frontNumber);

  const backNumber = mesh(new THREE.PlaneGeometry(0.19, 0.2), numberMat, "Jersey back number");
  backNumber.position.set(0, 1.19, -0.249);
  backNumber.rotation.y = Math.PI;
  uniform.add(backNumber);
}

function addSocksAndShoes(root, { shoeColor, soleColor, sockColor, trimColor }) {
  const socks = standard(sockColor, 0.92);
  const sockStripe = standard(trimColor, 0.75);
  const shoeUpper = standard(shoeColor, 0.6);
  const sole = standard(soleColor, 0.74);
  const accent = standard(trimColor, 0.58);

  [-1, 1].forEach((side) => {
    const sideName = side < 0 ? "Left" : "Right";
    const foot = findBone(root, new RegExp(`mixamorig${sideName}Foot$`, "i"));
    if (!foot) return;

    const sock = new THREE.Group();
    sock.name = `${sideName} crew sock`;
    foot.add(sock);

    const cuff = mesh(new THREE.CylinderGeometry(0.047, 0.052, 0.16, 20, 1, true), socks, "Crew sock");
    cuff.position.set(0, 0.09, -0.006);
    sock.add(cuff);

    const stripe = mesh(new THREE.TorusGeometry(0.048, 0.004, 6, 24), sockStripe, "Sock stripe");
    stripe.position.set(0, 0.155, -0.006);
    sock.add(stripe);

    const shoe = new THREE.Group();
    shoe.name = `${sideName} basketball sneaker`;
    foot.add(shoe);
    shoe.position.set(0, -0.018, 0.012);

    const upper = mesh(new THREE.SphereGeometry(1, 24, 16), shoeUpper, "Sneaker upper");
    upper.scale.set(0.09, 0.06, 0.16);
    upper.position.set(0, -0.025, 0.066);
    shoe.add(upper);

    const heel = mesh(new THREE.BoxGeometry(0.105, 0.065, 0.065), shoeUpper, "Sneaker heel");
    heel.position.set(0, -0.024, -0.01);
    shoe.add(heel);

    const midsole = mesh(new THREE.BoxGeometry(0.178, 0.027, 0.305), sole, "Sneaker midsole");
    midsole.position.set(0, -0.075, 0.065);
    shoe.add(midsole);

    const outsole = mesh(new THREE.BoxGeometry(0.18, 0.012, 0.31), accent, "Sneaker outsole");
    outsole.position.set(0, -0.091, 0.065);
    shoe.add(outsole);

    const tongue = mesh(new THREE.BoxGeometry(0.055, 0.045, 0.075), accent, "Sneaker tongue");
    tongue.position.set(0, 0.012, 0.07);
    shoe.add(tongue);

    for (let lace = 0; lace < 4; lace += 1) {
      const laceBar = mesh(new THREE.BoxGeometry(0.07, 0.006, 0.009), accent, "Sneaker lace");
      laceBar.position.set(0, 0.025 + lace * 0.008, 0.025 + lace * 0.02);
      shoe.add(laceBar);
    }
  });
}

function addHandBall(root) {
  const rightHand = findBone(root, /mixamorigRightHand$/i);
  const holder = rightHand || root;
  const ball = new THREE.Group();
  ball.name = "Preview basketball";

  const ballMat = standard("#c87936", 0.82);
  const seamMat = standard("#2b211b", 0.9);
  const sphere = mesh(new THREE.SphereGeometry(0.125, 32, 24), ballMat, "Basketball");
  ball.add(sphere);

  [0, Math.PI / 2].forEach((angle) => {
    const seam = mesh(new THREE.TorusGeometry(0.126, 0.0045, 6, 48), seamMat, "Basketball seam");
    seam.rotation.y = angle;
    ball.add(seam);
  });
  const seamC = mesh(new THREE.TorusGeometry(0.126, 0.0045, 6, 48), seamMat, "Basketball seam");
  seamC.rotation.x = Math.PI / 2;
  ball.add(seamC);

  if (rightHand) ball.position.set(0, -0.015, 0.13);
  else ball.position.set(0.34, 0.82, 0.12);
  holder.add(ball);
}

export function addPlayerAppearance(root, options = {}) {
  const config = {
    skinTone: options.skinTone || "#805640",
    hairColor: options.hairColor || "#171514",
    hairStyle: options.hairStyle || "short-curls",
    jerseyNumber: options.jerseyNumber ?? "23",
    jerseyColor: options.jerseyColor || "#b92f32",
    shortsColor: options.shortsColor || "#171c22",
    trimColor: options.trimColor || "#f0e9dc",
    shoeColor: options.shoeColor || "#e8e6df",
    soleColor: options.soleColor || "#262b31",
    sockColor: options.sockColor || "#f1f0eb",
    showBall: options.showBall ?? false,
  };

  addFaceAndHair(root, config);
  addBasketballUniform(root, config);
  addSocksAndShoes(root, config);
  if (config.showBall) addHandBall(root);

  return root;
}
