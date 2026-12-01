import * as THREE from 'three';
import { CampusMaterialLibrary } from './materials';

export interface EnvironmentObjects {
  root: THREE.Group;
  pointLights: THREE.PointLight[];
  clouds: { group: THREE.Group; speed: number; limit: number }[];
  stars: THREE.Points;
  moon: THREE.Mesh;
  dispose: () => void;
}

export function buildCampusEnvironment(mats: CampusMaterialLibrary): EnvironmentObjects {
  const root = new THREE.Group();
  const pointLights: THREE.PointLight[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // 1. Extended countryside terrain + campus base ground
  const outerGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(340, 340)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x86efac,
        roughness: 0.95,
        metalness: 0.0,
      })
    )
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  outerGround.receiveShadow = true;
  root.add(outerGround);

  // Campus inner ground courtyard pad
  const campusPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(84, 0.08, 72)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbbf7d0,
        roughness: 0.92,
        flatShading: true,
      })
    )
  );
  campusPad.position.set(1, -0.02, 0.5);
  campusPad.receiveShadow = true;
  root.add(campusPad);

  // Connecting walkways (cross-paths between buildings)
  const backWalkway = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(62, 0.12, 4.0)),
    mats.walkwayStone
  );
  backWalkway.position.set(0, 0.06, -19.2);
  backWalkway.receiveShadow = true;
  root.add(backWalkway);

  const rightWalkway = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14, 0.12, 3.6)),
    mats.walkwayStone
  );
  rightWalkway.position.set(16.5, 0.06, 1.5);
  rightWalkway.receiveShadow = true;
  root.add(rightWalkway);

  // Covered walkway awning connecting Main Building -> Canteen
  const canopyPosts = trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 2.7, 6));
  for (const side of [-1.2, 1.2]) {
    for (const pz of [-16.2, -19.2, -22.2]) {
      const p = new THREE.Mesh(canopyPosts, mats.metalWhite);
      p.position.set(side, 1.35, pz);
      p.castShadow = true;
      root.add(p);
    }
  }
  const coveredAwning = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.1, 0.16, 7.6)),
    mats.roofGreen
  );
  coveredAwning.position.set(0, 2.78, -19.2);
  coveredAwning.castShadow = true;
  root.add(coveredAwning);

  // 2. Perimeter Fence around campus (excluding entrance opening at South X = -5.5..+5.5)
  const addFenceRun = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);

    const fenceGroup = new THREE.Group();
    fenceGroup.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    fenceGroup.rotation.y = angle;

    const wallBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.45, 0.75, len)),
      mats.wallCream
    );
    wallBase.position.y = 0.375;
    wallBase.castShadow = true;
    fenceGroup.add(wallBase);

    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.9, len)),
      mats.roofGreenTrim
    );
    rail.position.y = 1.2;
    fenceGroup.add(rail);

    const postCount = Math.max(2, Math.floor(len / 5));
    const postGeo = trackGeo(new THREE.BoxGeometry(0.6, 1.85, 0.6));
    for (let i = 0; i <= postCount; i++) {
      const z = -len / 2 + (i / postCount) * len;
      const post = new THREE.Mesh(postGeo, mats.brickWall);
      post.position.set(0, 0.925, z);
      post.castShadow = true;
      fenceGroup.add(post);
    }

    root.add(fenceGroup);
  };

  // South front walls (left & right of gate)
  addFenceRun(-41, 35.6, -5.8, 35.6);
  addFenceRun(5.8, 35.6, 43, 35.6);
  // West, East, North perimeter fences
  addFenceRun(-41, -35.5, -41, 35.6);
  addFenceRun(43, -35.5, 43, 35.6);
  addFenceRun(-41, -35.5, 43, -35.5);

  // 3. Distant low-poly hills outside campus for natural horizon framing
  const hillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      roughness: 0.95,
      flatShading: true,
    })
  );
  const hillCoords: [number, number, number, number][] = [
    [-78, -68, 26, 14],
    [-35, -82, 34, 18],
    [22, -85, 38, 20],
    [78, -65, 28, 15],
    [-82, 12, 24, 12],
    [85, 8, 26, 13],
  ];
  for (const [hx, hz, hr, hh] of hillCoords) {
    const hill = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(hr, hh, 7)), hillMat);
    hill.position.set(hx, hh / 2 - 1, hz);
    hill.rotation.y = hx * 0.1;
    root.add(hill);
  }

  // 4. Instanced Low-Poly Trees & Flowering Thai Trees
  const treePositions: { x: number; z: number; scale: number; kind: 'green' | 'lime' | 'pink' | 'gold' }[] = [
    // Front avenue & corners
    { x: -34, z: 30, scale: 1.15, kind: 'green' },
    { x: -27, z: 31, scale: 0.95, kind: 'gold' },
    { x: -19, z: 31, scale: 1.05, kind: 'pink' },
    { x: 14, z: 31, scale: 1.0, kind: 'gold' },
    { x: 23, z: 31, scale: 1.15, kind: 'green' },
    { x: 34, z: 30, scale: 1.1, kind: 'pink' },
    // Along road
    { x: -38, z: 38.2, scale: 0.9, kind: 'lime' },
    { x: -24, z: 38.2, scale: 0.95, kind: 'green' },
    { x: 20, z: 38.2, scale: 0.95, kind: 'pink' },
    { x: 36, z: 38.2, scale: 0.9, kind: 'gold' },
    // Center park & flanks
    { x: 10, z: 22, scale: 1.0, kind: 'pink' },
    { x: 17, z: 16, scale: 1.1, kind: 'green' },
    { x: 11, z: 10, scale: 0.95, kind: 'gold' },
    { x: -32, z: 16, scale: 1.2, kind: 'green' },
    { x: -33, z: 4, scale: 1.05, kind: 'lime' },
    { x: -31, z: -10, scale: 1.15, kind: 'pink' },
    // Right zone around Building 4
    { x: 37, z: 18, scale: 1.1, kind: 'green' },
    { x: 38, z: -12, scale: 1.15, kind: 'gold' },
    // Rear corners
    { x: -37, z: -26, scale: 1.2, kind: 'green' },
    { x: -13, z: -31, scale: 1.0, kind: 'lime' },
    { x: 13, z: -31, scale: 1.0, kind: 'pink' },
    { x: 38, z: -28, scale: 1.2, kind: 'green' },
  ];

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.34, 1.9, 6));
  const crownGeo = trackGeo(new THREE.IcosahedronGeometry(1.55, 1));
  const upperCrownGeo = trackGeo(new THREE.IcosahedronGeometry(1.05, 0));

  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.woodWarm, treePositions.length);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;

  const crownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      flatShading: true,
    })
  );
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
  crownInst.castShadow = true;
  crownInst.receiveShadow = true;

  const upperCrownInst = new THREE.InstancedMesh(upperCrownGeo, crownMat, treePositions.length);
  upperCrownInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  const paletteMap = {
    green: 0x16a34a,
    lime: 0x65a30d,
    pink: 0xf472b6,
    gold: 0xfacc15,
  };

  treePositions.forEach((t, i) => {
    dummy.position.set(t.x, 0.95 * t.scale, t.z);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x, 2.75 * t.scale, t.z);
    dummy.scale.set(t.scale, t.scale * 0.95, t.scale);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x + 0.35 * t.scale, 3.8 * t.scale, t.z - 0.25 * t.scale);
    dummy.scale.setScalar(t.scale * 0.95);
    dummy.updateMatrix();
    upperCrownInst.setMatrixAt(i, dummy.matrix);

    cColor.setHex(paletteMap[t.kind]);
    crownInst.setColorAt(i, cColor);
    upperCrownInst.setColorAt(i, cColor);
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  upperCrownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  if (upperCrownInst.instanceColor) upperCrownInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  upperCrownInst.computeBoundingSphere();
  root.add(trunkInst, crownInst, upperCrownInst);

  // 5. Streetlights & Campus Lamps (Glow + PointLights at night!)
  const lampCoords: { x: number; z: number; rotY: number; hasPointLight?: boolean }[] = [
    // Along South Highway
    { x: -32, z: 38.6, rotY: 0 },
    { x: -16, z: 38.6, rotY: 0, hasPointLight: true },
    { x: 16, z: 38.6, rotY: 0, hasPointLight: true },
    { x: 32, z: 38.6, rotY: 0 },
    // Along central plaza & promenade
    { x: -4.2, z: 29, rotY: Math.PI / 2 },
    { x: 4.2, z: 29, rotY: -Math.PI / 2 },
    { x: -3.2, z: 14, rotY: Math.PI / 2, hasPointLight: true },
    { x: 3.2, z: 14, rotY: -Math.PI / 2 },
    // East & Back courtyard
    { x: 18, z: 3.5, rotY: 0, hasPointLight: true },
    { x: -12, z: -18.5, rotY: 0, hasPointLight: true },
    { x: 12, z: -18.5, rotY: 0, hasPointLight: true },
  ];

  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 4.4, 8));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.1, 0.85));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 8));

  for (const l of lampCoords) {
    const lamp = new THREE.Group();
    lamp.position.set(l.x, 0, l.z);
    lamp.rotation.y = l.rotY;

    const post = new THREE.Mesh(poleGeo, mats.metalDark);
    post.position.y = 2.2;
    post.castShadow = true;
    lamp.add(post);

    const arm = new THREE.Mesh(armGeo, mats.metalDark);
    arm.position.set(0, 4.35, 0.35);
    lamp.add(arm);

    const bulb = new THREE.Mesh(bulbGeo, mats.lampBulb);
    bulb.position.set(0, 4.18, 0.72);
    lamp.add(bulb);

    if (l.hasPointLight) {
      const pt = new THREE.PointLight(0xffcf70, 0, 26, 1.5);
      pt.position.set(0, 4.0, 0.75);
      lamp.add(pt);
      pointLights.push(pt);
    }

    root.add(lamp);
  }

  // Dedicated warm night PointLights inside Dome, Main Building facade, and Canteen
  const addAccentNightLight = (x: number, y: number, z: number, color: number, distance: number) => {
    const pt = new THREE.PointLight(color, 0, distance, 1.4);
    pt.position.set(x, y, z);
    root.add(pt);
    pointLights.push(pt);
  };

  addAccentNightLight(0, 6.8, 1.5, 0xfef08a, 28); // Dome court overhead light
  addAccentNightLight(0, 4.2, -26.5, 0xfdba74, 24); // Canteen warm glow
  addAccentNightLight(0, 5.5, -5.2, 0xfde68a, 24); // Main building front glow
  addAccentNightLight(22, 5.5, 1.5, 0xfde68a, 22); // Building 4 courtyard glow
  addAccentNightLight(-24, 4.5, -21.5, 0xbae6fd, 22); // Science building front glow
  addAccentNightLight(25, 5.5, -21.5, 0xfde68a, 22); // Building 5 front glow
  addAccentNightLight(-11.5, 2.8, 38.2, 0xfef3c7, 16); // School sign spotlight

  // 6. Cute Low-Poly Clouds
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    })
  );
  const clouds: { group: THREE.Group; speed: number; limit: number }[] = [];
  const puffGeo = trackGeo(new THREE.DodecahedronGeometry(2.4, 0));

  for (let i = 0; i < 6; i++) {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(puffGeo, cloudMat);
    const p2 = new THREE.Mesh(puffGeo, cloudMat);
    p2.scale.setScalar(0.78);
    p2.position.set(-2.1, -0.35, 0.2);
    const p3 = new THREE.Mesh(puffGeo, cloudMat);
    p3.scale.setScalar(0.72);
    p3.position.set(2.1, -0.4, -0.2);
    cg.add(p1, p2, p3);

    cg.position.set(-60 + i * 24, 29 + (i % 3) * 4, -38 + (i % 2) * 28);
    root.add(cg);
    clouds.push({ group: cg, speed: 0.8 + (i % 3) * 0.35, limit: 85 });
  }

  // 7. Night Starfield Dome & Moon
  const starCount = 260;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 135;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 8;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 1.4,
      transparent: true,
      opacity: 0,
      fog: false,
    })
  );
  const stars = new THREE.Points(starGeo, starMat);
  root.add(stars);

  const moonMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      fog: false,
    })
  );
  const moon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(4.2, 14, 12)), moonMat);
  moon.position.set(-55, 62, -75);
  root.add(moon);

  return {
    root,
    pointLights,
    clouds,
    stars,
    moon,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
