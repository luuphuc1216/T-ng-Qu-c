import * as THREE from 'three';

/**
 * Articulated Realistic 3D Character for Minh Quốc
 * - Photorealistic fabric/fold/stitch textures on Portugal #7 RONALDO jersey & cream cargo pants
 * - Two-block black hair with strand texture + distinct dark-rimmed eyeglasses
 * - Articulated neck/head cursor tracking (turns head & shoulders smoothly toward mouse!)
 * - Articulated hip/knee/shoulder/elbow stride for real running on meadow & walking in museum
 */

function createJerseyMap() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Rich Portugal red-orange gradient
  const bg = ctx.createLinearGradient(0, 0, 0, 1024);
  bg.addColorStop(0, '#D43B2D');
  bg.addColorStop(0.55, '#C42F24');
  bg.addColorStop(1, '#9E231A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  // Micro-rib knit + soft fabric fold creases
  ctx.fillStyle = 'rgba(255, 225, 205, 0.04)';
  for (let y = 0; y < 1024; y += 12) ctx.fillRect(0, y, 1024, 3);

  // Subtle vertical & diagonal cloth creases for realistic depth
  const folds = [180, 320, 690, 830];
  for (const fx of folds) {
    const fg = ctx.createLinearGradient(fx - 26, 0, fx + 26, 0);
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(0.45, 'rgba(40, 8, 5, 0.16)');
    fg.addColorStop(0.65, 'rgba(255, 190, 160, 0.09)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(fx - 26, 360, 52, 660);
  }

  // Light sky-teal collar trim
  ctx.fillStyle = '#74A6BC';
  ctx.fillRect(0, 0, 1024, 42);

  // FRONT centered at x = 256 (mapped to +Z via rotateY(-Math.PI / 2))
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(178, 385, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F7F5EE';
  ctx.beginPath();
  ctx.roundRect(236, 355, 40, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#1E466E';
  ctx.fillRect(244, 365, 24, 20);

  ctx.fillStyle = '#1B5E3A';
  ctx.beginPath();
  ctx.roundRect(318, 360, 34, 44, 7);
  ctx.fill();
  ctx.fillStyle = '#F2C94C';
  ctx.fillRect(327, 370, 16, 24);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 142px Oswald, "Arial Narrow", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('7', 256, 575);

  // BACK centered at x = 768 (mapped to -Z via rotateY(-Math.PI / 2))
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 74px Oswald, "Arial Narrow", sans-serif';
  ctx.fillText('RONALDO', 768, 375);

  ctx.lineWidth = 12;
  ctx.strokeStyle = '#74A6BC';
  ctx.font = 'bold 265px Oswald, "Arial Narrow", sans-serif';
  ctx.strokeText('7', 768, 600);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('7', 768, 600);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createPantsTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#ECE7DD');
  g.addColorStop(0.55, '#E4DED2');
  g.addColorStop(1, '#D6CFC2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Cotton twill micro-grain & subtle horizontal knee/hem creases
  ctx.fillStyle = 'rgba(80, 70, 55, 0.04)';
  for (let y = 0; y < 512; y += 6) ctx.fillRect(0, y, 512, 2);

  for (const cy of [210, 255, 420]) {
    const cg = ctx.createLinearGradient(0, cy - 18, 0, cy + 18);
    cg.addColorStop(0, 'rgba(0,0,0,0)');
    cg.addColorStop(0.5, 'rgba(65, 58, 46, 0.12)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, cy - 18, 512, 36);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHairTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#15141a';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(62, 58, 72, 0.35)' : 'rgba(10, 10, 14, 0.5)';
    ctx.lineWidth = 1.5;
    const x = (i / 180) * 256;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + Math.sin(i) * 6, 128, x, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMinhQuocCharacter() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0c2a3, roughness: 0.56, metalness: 0.02 });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xd08c7a, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ map: createHairTexture(), roughness: 0.58, metalness: 0.05 });
  const jerseyMat = new THREE.MeshStandardMaterial({ map: createJerseyMap(), roughness: 0.68, metalness: 0.02 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xc93428, roughness: 0.66 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0x74a6bc, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ map: createPantsTexture(), roughness: 0.84 });
  const pocketMat = new THREE.MeshStandardMaterial({ color: 0xddd7ca, roughness: 0.86 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x222128, roughness: 0.52 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf5f3ee, roughness: 0.48 });
  const glassFrameMat = new THREE.MeshStandardMaterial({ color: 0x1c181d, roughness: 0.25, metalness: 0.35 });
  const glassLensMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f3ff,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    clearcoat: 1.0,
  });

  // Hip / Pelvis bridge
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.168, 0.16, 24), pantsMat);
  pelvis.position.y = 0.84;
  pelvis.scale.set(1.12, 1, 0.72);
  body.add(pelvis);

  // Torso pivot
  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 0.90;
  body.add(torsoPivot);

  const torsoPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.144, 0.01),
    new THREE.Vector2(0.148, 0.16),
    new THREE.Vector2(0.172, 0.36),
    new THREE.Vector2(0.164, 0.49),
    new THREE.Vector2(0.085, 0.53),
    new THREE.Vector2(0.01, 0.53),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 32);
  torsoGeo.rotateY(-Math.PI / 2);
  const torsoMesh = new THREE.Mesh(torsoGeo, jerseyMat);
  torsoMesh.scale.set(1.14, 1, 0.72);
  torsoPivot.add(torsoMesh);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.017, 12, 28), cuffMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.515;
  torsoPivot.add(collar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.10, 18), skinMat);
  neck.position.y = 0.555;
  torsoPivot.add(neck);

  // Head pivot (smoothly rotates to follow mouse cursor!)
  const headPivot = new THREE.Group();
  headPivot.position.y = 0.70;
  torsoPivot.add(headPivot);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.124, 28, 24), skinMat);
  cranium.scale.set(0.92, 1.07, 0.96);
  headPivot.add(cranium);

  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.022, 6, 10), skinMat);
  nose.position.set(0, -0.012, 0.118);
  nose.rotation.x = 0.25;
  headPivot.add(nose);

  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 8, 16, Math.PI * 0.75), lipMat);
  mouth.position.set(0, -0.048, 0.106);
  mouth.rotation.set(0.2, 0, Math.PI * 1.12);
  headPivot.add(mouth);

  const browGeo = new THREE.CapsuleGeometry(0.005, 0.032, 4, 8);
  const browL = new THREE.Mesh(browGeo, hairMat);
  browL.position.set(-0.042, 0.036, 0.112);
  browL.rotation.z = Math.PI / 2 - 0.08;
  headPivot.add(browL);
  const browR = new THREE.Mesh(browGeo, hairMat);
  browR.position.set(0.042, 0.036, 0.112);
  browR.rotation.z = Math.PI / 2 + 0.08;
  headPivot.add(browR);

  const earGeo = new THREE.SphereGeometry(0.023, 12, 12);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.55, 1, 0.8);
  earL.position.set(-0.114, -0.008, 0);
  headPivot.add(earL);
  const earR = new THREE.Mesh(earGeo, skinMat);
  earR.scale.set(0.55, 1, 0.8);
  earR.position.set(0.114, -0.008, 0);
  headPivot.add(earR);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65),
    hairMat
  );
  hairCrown.scale.set(0.96, 1.05, 1.02);
  hairCrown.position.set(0, 0.016, -0.012);
  hairCrown.rotation.x = -0.24;
  headPivot.add(hairCrown);

  for (let i = -3; i <= 3; i++) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.055, 6, 10), hairMat);
    const angle = i * 0.19;
    lock.position.set(Math.sin(angle) * 0.095, 0.072 - Math.abs(i) * 0.004, Math.cos(angle) * 0.095);
    lock.rotation.set(0.35, angle * 0.5, -i * 0.07);
    headPivot.add(lock);
  }

  // Eyeglasses
  const glasses = new THREE.Group();
  glasses.position.set(0, 0.008, 0.121);
  headPivot.add(glasses);

  const rimGeo = new THREE.TorusGeometry(0.031, 0.005, 10, 28);
  const rimL = new THREE.Mesh(rimGeo, glassFrameMat);
  rimL.position.x = -0.041;
  rimL.scale.set(1.08, 0.94, 1);
  glasses.add(rimL);

  const rimR = new THREE.Mesh(rimGeo, glassFrameMat);
  rimR.position.x = 0.041;
  rimR.scale.set(1.08, 0.94, 1);
  glasses.add(rimR);

  const lensGeo = new THREE.CircleGeometry(0.029, 24);
  const lensL = new THREE.Mesh(lensGeo, glassLensMat);
  lensL.position.set(-0.041, 0, 0.001);
  glasses.add(lensL);
  const lensR = new THREE.Mesh(lensGeo, glassLensMat);
  lensR.position.set(0.041, 0, 0.001);
  glasses.add(lensR);

  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.022, 8), glassFrameMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.y = 0.006;
  glasses.add(bridge);

  const templeGeo = new THREE.CapsuleGeometry(0.003, 0.11, 4, 8);
  const templeL = new THREE.Mesh(templeGeo, glassFrameMat);
  templeL.rotation.x = Math.PI / 2;
  templeL.position.set(-0.073, 0.006, -0.056);
  glasses.add(templeL);
  const templeR = new THREE.Mesh(templeGeo, glassFrameMat);
  templeR.rotation.x = Math.PI / 2;
  templeR.position.set(0.073, 0.006, -0.056);
  glasses.add(templeR);

  const eyeGeo = new THREE.SphereGeometry(0.0115, 12, 12);
  const eyeL = new THREE.Mesh(eyeGeo, hairMat);
  eyeL.position.set(-0.041, 0.008, 0.109);
  headPivot.add(eyeL);
  const eyeR = new THREE.Mesh(eyeGeo, hairMat);
  eyeR.position.set(0.041, 0.008, 0.109);
  headPivot.add(eyeR);

  // Arms
  function buildArm(sideSign) {
    const arm = new THREE.Group();
    arm.position.set(sideSign * 0.215, 0.455, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 14), sleeveMat);
    arm.add(shoulder);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.18, 20), sleeveMat);
    sleeve.position.y = -0.085;
    arm.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.063, 0.009, 10, 24), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.175;
    arm.add(cuff);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = -0.22;
    arm.add(elbowPivot);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.21, 8, 16), skinMat);
    forearm.position.y = -0.11;
    elbowPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.039, 14, 12), skinMat);
    hand.scale.set(0.85, 1.15, 0.72);
    hand.position.y = -0.245;
    elbowPivot.add(hand);

    arm.userData.elbowPivot = elbowPivot;
    return arm;
  }

  const armL = buildArm(-1);
  const armR = buildArm(1);
  torsoPivot.add(armL);
  torsoPivot.add(armR);

  // Legs with knee articulation
  function buildLeg(sideSign) {
    const leg = new THREE.Group();
    leg.position.set(sideSign * 0.095, 0.84, 0);

    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 14), pantsMat);
    leg.add(hipCap);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.076, 0.40, 24), pantsMat);
    thigh.position.y = -0.20;
    leg.add(thigh);

    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.13, 0.10), pocketMat);
    pocket.position.set(sideSign * 0.072, -0.22, 0);
    leg.add(pocket);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.40;
    leg.add(kneePivot);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), pantsMat);
    kneePivot.add(kneeCap);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.071, 0.38, 24), pantsMat);
    shin.position.y = -0.19;
    kneePivot.add(shin);

    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.11, 8, 16), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(1.05, 1, 0.72);
    shoe.position.set(0, -0.405, 0.04);
    kneePivot.add(shoe);

    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.115, 6, 14), soleMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.06, 1, 0.34);
    sole.position.set(0, -0.435, 0.04);
    kneePivot.add(sole);

    leg.userData.kneePivot = kneePivot;
    return leg;
  }

  const legL = buildLeg(-1);
  const legR = buildLeg(1);
  body.add(legL);
  body.add(legR);

  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  // Smoothed animation state
  let curHeadYaw = 0;
  let curHeadPitch = 0;
  let curTorsoYaw = 0;
  let curBodyYaw = Math.PI;
  let walkPhase = 0;

  return {
    root,
    body,
    torsoPivot,
    headPivot,
    armL,
    armR,
    legL,
    legR,

    /** Full articulated running cycle across the meadow toward the portal */
    setRunPose(seqTime, yaw) {
      root.rotation.set(0, yaw, 0);
      body.position.set(0, Math.abs(Math.sin(seqTime * 11.0)) * 0.065, 0);
      body.rotation.set(0.18, 0, 0);
      torsoPivot.rotation.set(0, Math.sin(seqTime * 11.0) * 0.08, 0);
      headPivot.rotation.set(-0.10, 0, 0);

      const stride = Math.sin(seqTime * 11.0);
      legL.rotation.set(stride * 0.92, 0, 0);
      legL.userData.kneePivot.rotation.x = Math.max(0, -stride) * 1.15 + 0.15;
      legR.rotation.set(-stride * 0.92, 0, 0);
      legR.userData.kneePivot.rotation.x = Math.max(0, stride) * 1.15 + 0.15;

      armL.rotation.set(-stride * 0.88, 0, -0.08);
      armL.userData.elbowPivot.rotation.set(-0.95, 0, 0);
      armR.rotation.set(stride * 0.88, 0, 0.08);
      armR.userData.elbowPivot.rotation.set(-0.95, 0, 0);
    },

    /** Museum visitor pose: cursor head-tracking + smooth walking stride when scrolling/browsing */
    setMuseumPose(t, dt, targetBodyYaw, lookYaw, lookPitch, walkSpeed = 0) {
      const k = Math.min(1, dt * 8.5);
      curBodyYaw += (targetBodyYaw - curBodyYaw) * Math.min(1, dt * 5.0);
      curHeadYaw += (lookYaw - curHeadYaw) * k;
      curHeadPitch += (lookPitch - curHeadPitch) * k;
      curTorsoYaw += (lookYaw * 0.34 - curTorsoYaw) * Math.min(1, dt * 5.5);

      root.rotation.set(0, curBodyYaw, 0);
      body.rotation.set(0, 0, 0);

      const stepAmp = Math.min(1, Math.abs(walkSpeed) * 2.2);
      if (stepAmp > 0.02) {
        walkPhase += dt * (4.5 + stepAmp * 4.5);
      }

      const stride = Math.sin(walkPhase) * stepAmp;
      body.position.set(0, Math.abs(stride) * 0.025, 0);

      torsoPivot.rotation.set(Math.sin(t * 1.4) * 0.012, curTorsoYaw, 0);
      headPivot.rotation.set(curHeadPitch, curHeadYaw * 0.72, 0);

      legL.rotation.set(stride * 0.42, 0, -0.03);
      legL.userData.kneePivot.rotation.x = Math.max(0, -stride) * 0.48 + 0.04;
      legR.rotation.set(-stride * 0.42, 0, 0.03);
      legR.userData.kneePivot.rotation.x = Math.max(0, stride) * 0.48 + 0.04;

      armL.rotation.set(0.06 - stride * 0.34, 0, -0.09);
      armL.userData.elbowPivot.rotation.set(-0.18 - stepAmp * 0.15, 0, 0);
      armR.rotation.set(0.06 + stride * 0.34, 0, 0.09);
      armR.userData.elbowPivot.rotation.set(-0.18 - stepAmp * 0.15, 0, 0);
    },
  };
}
