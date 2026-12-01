import * as THREE from 'three';
import { CampusMaterialLibrary } from './materials';
import {
  createBuildingPlaqueTexture,
  createDomeCourtTexture,
  createFootballFieldTexture,
  createPlazaTileTexture,
  createRoadTexture,
  createSchoolSignTexture,
} from './textures';

export interface AnimatedCampusParts {
  flagMesh: THREE.Mesh;
  flagBasePositions: Float32Array;
  vehicles: { group: THREE.Group; speed: number; dir: number; limit: number }[];
  vehicleHeadlights: THREE.MeshStandardMaterial;
  disposeTextures: () => void;
}

function tagInteractive(group: THREE.Object3D, locationId: string) {
  group.userData.locationId = locationId;
  group.traverse((child) => {
    child.userData.locationId = locationId;
  });
}

function createHippedRoof(
  width: number,
  depth: number,
  height: number,
  roofMat: THREE.Material,
  trimMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const overhang = 0.9;
  const w = width + overhang * 2;
  const d = depth + overhang * 2;
  const hw = w / 2;
  const hd = d / 2;

  // Fascia trim
  const trim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), trimMat);
  trim.position.y = 0.12;
  trim.castShadow = true;
  trim.receiveShadow = true;
  group.add(trim);

  // Ridge along the longer axis
  const alongX = w >= d;
  const ridgeHalf = alongX ? Math.max(0.4, hw - hd * 0.72) : Math.max(0.4, hd - hw * 0.72);

  const p0 = [-hw, 0.24, hd];
  const p1 = [hw, 0.24, hd];
  const p2 = [hw, 0.24, -hd];
  const p3 = [-hw, 0.24, -hd];
  const r0 = alongX ? [-ridgeHalf, height, 0] : [0, height, ridgeHalf];
  const r1 = alongX ? [ridgeHalf, height, 0] : [0, height, -ridgeHalf];

  let positions: number[];
  if (alongX) {
    positions = [
      // Front slope
      ...p0, ...p1, ...r1,
      ...p0, ...r1, ...r0,
      // Back slope
      ...p2, ...p3, ...r0,
      ...p2, ...r0, ...r1,
      // Right hip
      ...p1, ...p2, ...r1,
      // Left hip
      ...p3, ...p0, ...r0,
    ];
  } else {
    positions = [
      // Right slope
      ...p1, ...p2, ...r1,
      ...p1, ...r1, ...r0,
      // Left slope
      ...p3, ...p0, ...r0,
      ...p3, ...r0, ...r1,
      // Front hip
      ...p0, ...p1, ...r0,
      // Back hip
      ...p2, ...p3, ...r1,
    ];
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();

  const roofMesh = new THREE.Mesh(geo, roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Ridge cap bar
  const ridgeLen = ridgeHalf * 2 + 0.2;
  const ridgeGeo = alongX
    ? new THREE.BoxGeometry(ridgeLen, 0.16, 0.22)
    : new THREE.BoxGeometry(0.22, 0.16, ridgeLen);
  const ridgeCap = new THREE.Mesh(ridgeGeo, trimMat);
  ridgeCap.position.y = height;
  ridgeCap.castShadow = true;
  group.add(ridgeCap);

  return group;
}

function createMultiStorySchoolBuilding(options: {
  locationId: string;
  title: string;
  plaqueColor: string;
  width: number;
  depth: number;
  floors: number;
  floorHeight: number;
  wallMat: THREE.Material;
  roofMat: THREE.Material;
  windowMat: THREE.Material;
  mats: CampusMaterialLibrary;
  anisotropy: number;
  texturesToDispose: THREE.Texture[];
  addGableCrest?: boolean;
}): THREE.Group {
  const {
    locationId,
    title,
    plaqueColor,
    width,
    depth,
    floors,
    floorHeight,
    wallMat,
    roofMat,
    windowMat,
    mats,
    anisotropy,
    texturesToDispose,
    addGableCrest = false,
  } = options;

  const group = new THREE.Group();
  const plinthH = 0.45;
  const totalBodyH = floors * floorHeight;

  // Base plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.6, plinthH, depth + 0.6),
    mats.plinthConcrete
  );
  plinth.position.y = plinthH / 2;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // Main rear classroom core (recessed slightly from front corridor)
  const corridorDepth = 1.65;
  const coreDepth = depth - corridorDepth;
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(width, totalBodyH, coreDepth),
    wallMat
  );
  core.position.set(0, plinthH + totalBodyH / 2, -corridorDepth / 2);
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  // Corridor floor slabs & front columns + railings per floor
  const bayCount = Math.max(4, Math.floor(width / 3.4));
  const bayStep = (width - 1.2) / bayCount;

  for (let f = 0; f < floors; f++) {
    const floorY = plinthH + f * floorHeight;

    // Slab
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.2, 0.2, corridorDepth + 0.2),
      mats.wallWarmWhite
    );
    slab.position.set(0, floorY + 0.1, depth / 2 - corridorDepth / 2);
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);

    // Balcony railing on upper floors
    if (f > 0) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(width - 0.3, 0.85, 0.14),
        wallMat
      );
      rail.position.set(0, floorY + 0.62, depth / 2 - 0.1);
      rail.castShadow = true;
      group.add(rail);

      const railTop = new THREE.Mesh(
        new THREE.BoxGeometry(width - 0.2, 0.1, 0.2),
        roofMat
      );
      railTop.position.set(0, floorY + 1.06, depth / 2 - 0.1);
      group.add(railTop);
    }

    // Columns along front corridor
    for (let i = 0; i <= bayCount; i++) {
      const colX = -width / 2 + 0.6 + i * bayStep;
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, floorHeight, 0.28),
        mats.wallWarmWhite
      );
      col.position.set(colX, floorY + floorHeight / 2, depth / 2 - 0.18);
      col.castShadow = true;
      group.add(col);
    }

    // Classroom windows (front & back)
    const winCount = Math.max(4, Math.floor(width / 2.6));
    const winStep = (width - 2.4) / winCount;
    for (let w = 0; w <= winCount; w++) {
      const wx = -width / 2 + 1.2 + w * winStep;
      // Front window
      const fWin = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 1.45, 0.12),
        windowMat
      );
      fWin.position.set(wx, floorY + floorHeight * 0.56, depth / 2 - corridorDepth + 0.04);
      group.add(fWin);

      // Back window
      const bWin = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 1.45, 0.12),
        windowMat
      );
      bWin.position.set(wx, floorY + floorHeight * 0.56, -depth / 2 - 0.02);
      group.add(bWin);
    }
  }

  // Side stairwells
  for (const side of [-1, 1]) {
    const stairTower = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, totalBodyH + 0.3, depth * 0.72),
      mats.wallWarmWhite
    );
    stairTower.position.set(side * (width / 2 + 0.85), plinthH + totalBodyH / 2, -0.3);
    stairTower.castShadow = true;
    stairTower.receiveShadow = true;
    group.add(stairTower);

    const stairRoof = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 1.3, 4),
      roofMat
    );
    stairRoof.rotation.y = Math.PI / 4;
    stairRoof.position.set(side * (width / 2 + 0.85), plinthH + totalBodyH + 0.85, -0.3);
    stairRoof.castShadow = true;
    group.add(stairRoof);
  }

  // Central entrance portico steps + plaque
  const porticoW = 4.6;
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(porticoW - s * 0.25, 0.15, 0.45),
      mats.plinthConcrete
    );
    step.position.set(0, s * 0.15 + 0.075, depth / 2 + 0.9 - s * 0.3);
    step.receiveShadow = true;
    group.add(step);
  }

  const plaqueTex = createBuildingPlaqueTexture(title, plaqueColor, anisotropy);
  texturesToDispose.push(plaqueTex);
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.45,
    metalness: 0.05,
  });
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 0.14), plaqueMat);
  plaque.position.set(0, plinthH + floorHeight + 0.08, depth / 2 + 0.04);
  group.add(plaque);

  // Hipped roof
  const roof = createHippedRoof(width + 0.6, depth + 0.4, 3.6, roofMat, mats.wallWarmWhite);
  roof.position.y = plinthH + totalBodyH;
  group.add(roof);

  // Optional central Thai gable pediment for the main building
  if (addGableCrest) {
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-3.4, 0);
    gableShape.lineTo(3.4, 0);
    gableShape.lineTo(0, 3.1);
    gableShape.closePath();

    const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
      depth: 1.5,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
    });
    const gableMesh = new THREE.Mesh(gableGeo, mats.wallCream);
    gableMesh.position.set(0, plinthH + totalBodyH + 0.2, depth / 2 - 0.6);
    gableMesh.castShadow = true;
    group.add(gableMesh);

    // Roof cap over gable
    const gableTrimL = new THREE.Mesh(
      new THREE.BoxGeometry(4.7, 0.28, 1.85),
      roofMat
    );
    gableTrimL.position.set(-1.75, plinthH + totalBodyH + 1.85, depth / 2 + 0.12);
    gableTrimL.rotation.z = Math.atan2(3.1, 3.4);
    gableTrimL.castShadow = true;
    group.add(gableTrimL);

    const gableTrimR = new THREE.Mesh(
      new THREE.BoxGeometry(4.7, 0.28, 1.85),
      roofMat
    );
    gableTrimR.position.set(1.75, plinthH + totalBodyH + 1.85, depth / 2 + 0.12);
    gableTrimR.rotation.z = -Math.atan2(3.1, 3.4);
    gableTrimR.castShadow = true;
    group.add(gableTrimR);

    // Gold emblem medallion on gable
    const crest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.16, 16),
      mats.goldAccent
    );
    crest.rotation.x = Math.PI / 2;
    crest.position.set(0, plinthH + totalBodyH + 1.45, depth / 2 + 0.96);
    group.add(crest);
  }

  tagInteractive(group, locationId);
  return group;
}

export function buildAllCampusStructures(
  mats: CampusMaterialLibrary,
  anisotropy: number
): { root: THREE.Group; animated: AnimatedCampusParts } {
  const root = new THREE.Group();
  const texturesToDispose: THREE.Texture[] = [];

  // -------------------------------------------------------
  // 1. MAIN ROAD (SOUTH) & ANIMATED VEHICLES
  // -------------------------------------------------------
  const roadGroup = new THREE.Group();
  const roadTex = createRoadTexture(anisotropy);
  texturesToDispose.push(roadTex);
  const roadSurfaceMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.85,
    metalness: 0.05,
  });

  const roadMesh = new THREE.Mesh(new THREE.BoxGeometry(160, 0.18, 10.5), roadSurfaceMat);
  roadMesh.position.set(0, 0.09, 44.5);
  roadMesh.receiveShadow = true;
  roadGroup.add(roadMesh);

  // Sidewalks along road
  for (const sz of [38.7, 50.3]) {
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(160, 0.24, 1.5),
      mats.plinthConcrete
    );
    sidewalk.position.set(0, 0.12, sz);
    sidewalk.receiveShadow = true;
    roadGroup.add(sidewalk);
  }

  // Zebra crosswalk at entrance (x = 0)
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  for (let i = -3; i <= 3; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.04, 8.6), stripeMat);
    stripe.position.set(i * 1.45, 0.2, 44.5);
    stripe.receiveShadow = true;
    roadGroup.add(stripe);
  }

  // Cute low-poly vehicles driving on the South highway
  const vehicleHeadlights = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 0.2,
    roughness: 0.2,
  });

  const createLowPolyVehicle = (
    bodyColor: number,
    isBus: boolean
  ): THREE.Group => {
    const v = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.35,
      metalness: 0.2,
      flatShading: true,
    });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

    const len = isBus ? 5.2 : 3.2;
    const h = isBus ? 1.55 : 0.85;
    const w = isBus ? 1.9 : 1.55;

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(len, h, w), bodyMat);
    chassis.position.y = 0.45 + h / 2;
    chassis.castShadow = true;
    v.add(chassis);

    if (!isBus) {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.72, 1.38), mats.wallWarmWhite);
      cabin.position.set(-0.1, 0.45 + h + 0.34, 0);
      cabin.castShadow = true;
      v.add(cabin);
    } else {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(len - 0.3, 0.22, w - 0.15), mats.wallWarmWhite);
      roof.position.y = 0.45 + h + 0.1;
      v.add(roof);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.25, w + 0.04), mats.roofGreen);
      stripe.position.y = 0.45 + h * 0.45;
      v.add(stripe);
    }

    // Wheels
    const wheelOffsets = isBus
      ? [
          [-1.6, 0.36, w / 2],
          [1.6, 0.36, w / 2],
          [-1.6, 0.36, -w / 2],
          [1.6, 0.36, -w / 2],
        ]
      : [
          [-1.0, 0.32, w / 2],
          [1.0, 0.32, w / 2],
          [-1.0, 0.32, -w / 2],
          [1.0, 0.32, -w / 2],
        ];
    for (const [wx, wy, wz] of wheelOffsets) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.35, 0.24, 10),
        wheelMat
      );
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, wy, wz);
      wheel.castShadow = true;
      v.add(wheel);
    }

    // Headlights (+X front)
    for (const hz of [-w * 0.32, w * 0.32]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.26), vehicleHeadlights);
      hl.position.set(len / 2 + 0.02, 0.78, hz);
      v.add(hl);
    }

    return v;
  };

  const bus = createLowPolyVehicle(0xfacc15, true);
  bus.position.set(-28, 0, 42.2);
  roadGroup.add(bus);

  const car1 = createLowPolyVehicle(0xef4444, false);
  car1.position.set(22, 0, 46.8);
  car1.rotation.y = Math.PI;
  roadGroup.add(car1);

  const car2 = createLowPolyVehicle(0x38bdf8, false);
  car2.position.set(-48, 0, 46.8);
  car2.rotation.y = Math.PI;
  roadGroup.add(car2);

  tagInteractive(roadGroup, 'road');
  root.add(roadGroup);

  // -------------------------------------------------------
  // 2. FRONT GATE & SCHOOL NAME MONUMENT (SOUTH)
  // -------------------------------------------------------
  const gateGroup = new THREE.Group();

  // Entrance driveway apron connecting Highway to Flagpole plaza
  const driveway = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.14, 15.5),
    mats.walkwayStone
  );
  driveway.position.set(0, 0.07, 34);
  driveway.receiveShadow = true;
  gateGroup.add(driveway);

  // Two grand gate pillars
  for (const side of [-1, 1]) {
    const pillarBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.8, 1.7),
      mats.brickWall
    );
    pillarBase.position.set(side * 5.2, 0.4, 35.6);
    pillarBase.castShadow = true;
    gateGroup.add(pillarBase);

    const pillarShaft = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 4.1, 1.25),
      mats.wallCream
    );
    pillarShaft.position.set(side * 5.2, 2.85, 35.6);
    pillarShaft.castShadow = true;
    gateGroup.add(pillarShaft);

    const pillarCap = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 1.35, 4),
      mats.roofGreen
    );
    pillarCap.rotation.y = Math.PI / 4;
    pillarCap.position.set(side * 5.2, 5.55, 35.6);
    pillarCap.castShadow = true;
    gateGroup.add(pillarCap);

    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 10, 8),
      mats.goldAccent
    );
    finial.position.set(side * 5.2, 6.35, 35.6);
    gateGroup.add(finial);

    // Open gate wing
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 2.2, 3.6),
      mats.roofGreenTrim
    );
    wing.position.set(side * 4.5, 1.35, 33.4);
    wing.castShadow = true;
    gateGroup.add(wing);
  }

  // Overhead decorative gate arch beam
  const archBeam = new THREE.Mesh(
    new THREE.BoxGeometry(11.8, 0.65, 0.8),
    mats.roofGreen
  );
  archBeam.position.set(0, 4.75, 35.6);
  archBeam.castShadow = true;
  gateGroup.add(archBeam);

  // Guardhouse (ป้อมยาม) on the right inside gate
  const guardGroup = new THREE.Group();
  guardGroup.position.set(8.2, 0, 33.2);
  const guardBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.5, 2.6),
    mats.wallCream
  );
  guardBody.position.y = 1.25;
  guardBody.castShadow = true;
  guardGroup.add(guardBody);

  const guardWin = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 1.1, 2.7),
    mats.windowDayNight
  );
  guardWin.position.y = 1.55;
  guardGroup.add(guardWin);

  const guardRoof = createHippedRoof(2.8, 2.8, 1.2, mats.roofGreen, mats.wallWarmWhite);
  guardRoof.position.y = 2.5;
  guardGroup.add(guardRoof);
  gateGroup.add(guardGroup);

  // Prominent School Name Sign ("โรงเรียนน้ำโสมพิทยาคม") on the left front
  const signGroup = new THREE.Group();
  signGroup.position.set(-11.5, 0, 36.8);

  const flowerPlanter = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.55, 2.4),
    mats.brickWall
  );
  flowerPlanter.position.y = 0.275;
  flowerPlanter.castShadow = true;
  flowerPlanter.receiveShadow = true;
  signGroup.add(flowerPlanter);

  // Colorful low-poly flowers in planter
  const flowerColors = [0xf43f5e, 0xfbbf24, 0xf97316, 0xec4899];
  for (let i = 0; i < 8; i++) {
    const fMat = new THREE.MeshStandardMaterial({
      color: flowerColors[i % flowerColors.length],
      roughness: 0.7,
      flatShading: true,
    });
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), fMat);
    bush.position.set(-3.8 + i * 1.08, 0.78, 0.65);
    bush.castShadow = true;
    signGroup.add(bush);
  }

  const signBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 3.0, 0.55),
    mats.wallCream
  );
  signBackWall.position.set(0, 2.0, -0.15);
  signBackWall.castShadow = true;
  signGroup.add(signBackWall);

  const signTex = createSchoolSignTexture(anisotropy);
  texturesToDispose.push(signTex);
  const signFaceMat = mats.signGlowPanel.clone();
  signFaceMat.map = signTex;
  signFaceMat.emissiveMap = signTex;
  signFaceMat.needsUpdate = true;

  const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 2.55), signFaceMat);
  signBoard.position.set(0, 2.02, 0.14);
  signGroup.add(signBoard);

  // Sign top cap
  const signCap = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 0.3, 0.8),
    mats.goldAccent
  );
  signCap.position.set(0, 3.6, -0.15);
  signGroup.add(signCap);

  gateGroup.add(signGroup);
  tagInteractive(gateGroup, 'gate');
  root.add(gateGroup);

  // -------------------------------------------------------
  // 3. FLAGPOLE & ASSEMBLY PLAZA (CENTER SOUTH)
  // -------------------------------------------------------
  const flagGroup = new THREE.Group();
  flagGroup.position.set(0, 0, 24);

  const plazaTex = createPlazaTileTexture(anisotropy);
  texturesToDispose.push(plazaTex);
  const plazaMat = new THREE.MeshStandardMaterial({
    map: plazaTex,
    roughness: 0.82,
    metalness: 0.04,
  });

  const plazaDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(6.8, 7.0, 0.18, 24),
    plazaMat
  );
  plazaDisc.position.y = 0.09;
  plazaDisc.receiveShadow = true;
  flagGroup.add(plazaDisc);

  // Tiered octagonal pedestal
  for (let step = 0; step < 3; step++) {
    const r = 2.5 - step * 0.55;
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r + 0.12, 0.42, 8),
      mats.wallWarmWhite
    );
    ped.position.y = 0.18 + step * 0.42 + 0.21;
    ped.castShadow = true;
    ped.receiveShadow = true;
    flagGroup.add(ped);
  }

  // Flagpole mast
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.18, 11.4, 12),
    mats.metalWhite
  );
  pole.position.y = 1.44 + 5.7;
  pole.castShadow = true;
  flagGroup.add(pole);

  // Gold top finial
  const poleOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 10),
    mats.goldAccent
  );
  poleOrb.position.y = 12.95;
  flagGroup.add(poleOrb);

  // Thai National Flag (Vertex-colored 5 horizontal stripes for crisp waving)
  const flagGeo = new THREE.PlaneGeometry(3.2, 2.0, 14, 10);
  const posAttr = flagGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cRed = new THREE.Color(0xef4444);
  const cWhite = new THREE.Color(0xf8fafc);
  const cBlue = new THREE.Color(0x1e3a8a);

  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i); // -1 to +1
    const normY = (y + 1) / 2; // 0 (bottom) to 1 (top)
    let c = cRed;
    if (normY > 1 / 6 && normY <= 2 / 6) c = cWhite;
    else if (normY > 2 / 6 && normY <= 4 / 6) c = cBlue;
    else if (normY > 4 / 6 && normY <= 5 / 6) c = cWhite;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  flagGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const flagBasePositions = new Float32Array(posAttr.array as Float32Array);

  const flagMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(1.65, 11.55, 0);
  flagMesh.castShadow = true;
  flagGroup.add(flagMesh);

  tagInteractive(flagGroup, 'flagpole');
  root.add(flagGroup);

  // -------------------------------------------------------
  // 4. CENTRAL LAWN & SPORTS FIELD (CENTER LEFT)
  // -------------------------------------------------------
  const lawnGroup = new THREE.Group();
  lawnGroup.position.set(-14, 0, 13);

  const trackMat = new THREE.MeshStandardMaterial({
    color: 0xd97757,
    roughness: 0.9,
    flatShading: true,
  });
  const trackBase = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.12, 14.5), trackMat);
  trackBase.position.y = 0.06;
  trackBase.receiveShadow = true;
  lawnGroup.add(trackBase);

  const pitchTex = createFootballFieldTexture(anisotropy);
  texturesToDispose.push(pitchTex);
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchTex,
    roughness: 0.88,
  });
  const pitchMesh = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.16, 11.8), pitchMat);
  pitchMesh.position.y = 0.09;
  pitchMesh.receiveShadow = true;
  lawnGroup.add(pitchMesh);

  // Mini Goalposts
  for (const side of [-1, 1]) {
    const gx = side * 9.0;
    const gPost1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.7, 8), mats.metalWhite);
    gPost1.position.set(gx, 0.95, -1.6);
    const gPost2 = gPost1.clone();
    gPost2.position.set(gx, 0.95, 1.6);
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.3, 8), mats.metalWhite);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(gx, 1.78, 0);
    lawnGroup.add(gPost1, gPost2, crossbar);
  }

  // Sideline wooden benches
  for (const bx of [-4.5, 4.5]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 0.7), mats.woodWarm);
    bench.position.set(bx, 0.35, 7.6);
    bench.castShadow = true;
    lawnGroup.add(bench);
  }

  tagInteractive(lawnGroup, 'lawn');
  root.add(lawnGroup);

  // Symmetric green manicured lawn park on center-right balancing the promenade
  const parkLawn = new THREE.Mesh(
    new THREE.BoxGeometry(15.5, 0.12, 12.5),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.9, flatShading: true })
  );
  parkLawn.position.set(12.5, 0.06, 14.5);
  parkLawn.receiveShadow = true;
  root.add(parkLawn);

  // Central stone promenade from Flagpole to Dome
  const promenade = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.14, 15.5),
    mats.walkwayStone
  );
  promenade.position.set(0, 0.07, 13);
  promenade.receiveShadow = true;
  root.add(promenade);

  // -------------------------------------------------------
  // 5. MULTI-PURPOSE DOME (CENTER FRONT OF MAIN BUILDING)
  // -------------------------------------------------------
  const domeGroup = new THREE.Group();
  domeGroup.position.set(0, 0, 1.5);

  const courtTex = createDomeCourtTexture(anisotropy);
  texturesToDispose.push(courtTex);
  const courtMat = new THREE.MeshStandardMaterial({
    map: courtTex,
    roughness: 0.65,
    metalness: 0.05,
  });

  const courtBase = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.28, 11.4), courtMat);
  courtBase.position.y = 0.14;
  courtBase.receiveShadow = true;
  domeGroup.add(courtBase);

  // Steel support pillars (4 on front, 4 on back)
  for (const sz of [-5.2, 5.2]) {
    for (const sx of [-8.4, -2.8, 2.8, 8.4]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.26, 5.1, 8),
        mats.metalWhite
      );
      col.position.set(sx, 2.65, sz);
      col.castShadow = true;
      domeGroup.add(col);
    }
  }

  // Curved barrel-vault dome canopy along X axis
  const domeRadius = 5.85;
  const domeShellGeo = new THREE.CylinderGeometry(
    domeRadius,
    domeRadius,
    18.8,
    16,
    1,
    true,
    -Math.PI / 2,
    Math.PI
  );
  domeShellGeo.rotateZ(Math.PI / 2);
  domeShellGeo.scale(1, 0.56, 1);

  const domeCanopy = new THREE.Mesh(domeShellGeo, mats.roofDome);
  domeCanopy.position.set(0, 4.95, 0);
  domeCanopy.castShadow = true;
  domeCanopy.receiveShadow = true;
  domeGroup.add(domeCanopy);

  // Arch truss ribs
  for (const rx of [-8.4, -2.8, 2.8, 8.4]) {
    const archGeo = new THREE.TorusGeometry(domeRadius, 0.14, 6, 16, Math.PI);
    archGeo.rotateY(Math.PI / 2);
    archGeo.scale(1, 0.56, 1);
    const arch = new THREE.Mesh(archGeo, mats.metalWhite);
    arch.position.set(rx, 4.95, 0);
    domeGroup.add(arch);
  }

  // Basketball hoops at both ends
  for (const side of [-1, 1]) {
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8),
      mats.metalDark
    );
    stand.position.set(side * 8.4, 1.7, 0);
    domeGroup.add(stand);

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.15, 1.65),
      mats.wallWarmWhite
    );
    board.position.set(side * 8.0, 3.25, 0);
    domeGroup.add(board);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.04, 6, 12),
      mats.roofCoral
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(side * 7.65, 2.95, 0);
    domeGroup.add(rim);
  }

  // Overhead dome floodlights
  for (const lx of [-4.5, 4.5]) {
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 0.7), mats.domeFloodBulb);
    bulb.position.set(lx, 7.6, 0);
    domeGroup.add(bulb);
  }

  tagInteractive(domeGroup, 'dome');
  root.add(domeGroup);

  // -------------------------------------------------------
  // 6. MAIN 3-STORY ACADEMIC BUILDING (GREEN ROOF)
  // -------------------------------------------------------
  const mainBuilding = createMultiStorySchoolBuilding({
    locationId: 'main-building',
    title: 'อาคารเรียนหลัก 3 ชั้น',
    plaqueColor: '#047857',
    width: 28,
    depth: 9.2,
    floors: 3,
    floorHeight: 3.15,
    wallMat: mats.wallCream,
    roofMat: mats.roofGreen,
    windowMat: mats.windowDayNight,
    mats,
    anisotropy,
    texturesToDispose,
    addGableCrest: true,
  });
  mainBuilding.position.set(0, 0, -10.5);
  root.add(mainBuilding);

  // -------------------------------------------------------
  // 7. BUILDING 4 (RIGHT / EAST ZONE)
  // -------------------------------------------------------
  const building4 = createMultiStorySchoolBuilding({
    locationId: 'building-4',
    title: 'อาคาร 4',
    plaqueColor: '#c2410c',
    width: 21,
    depth: 8.4,
    floors: 3,
    floorHeight: 3.05,
    wallMat: mats.wallCream,
    roofMat: mats.roofCoral,
    windowMat: mats.windowDayNight,
    mats,
    anisotropy,
    texturesToDispose,
  });
  building4.rotation.y = -Math.PI / 2;
  building4.position.set(28, 0, 1.5);
  root.add(building4);

  // -------------------------------------------------------
  // 8. SCIENCE BUILDING 2-STORY (BACK LEFT)
  // -------------------------------------------------------
  const scienceBuilding = createMultiStorySchoolBuilding({
    locationId: 'science-building',
    title: 'ตึกวิทย์ 2 ชั้น',
    plaqueColor: '#0284c7',
    width: 18.5,
    depth: 8.8,
    floors: 2,
    floorHeight: 3.25,
    wallMat: mats.wallMint,
    roofMat: mats.roofSkyBlue,
    windowMat: mats.labWindowDayNight,
    mats,
    anisotropy,
    texturesToDispose,
  });
  // Rooftop solar panels & mini science dome accent
  const solarFrame = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 0.16, 2.2),
    mats.roofIndigo
  );
  solarFrame.position.set(-4.5, 9.4, 1.5);
  solarFrame.rotation.x = 0.35;
  scienceBuilding.add(solarFrame);

  const miniDomeBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.4, 0.8, 12),
    mats.wallWarmWhite
  );
  miniDomeBase.position.set(5.2, 9.1, 0);
  scienceBuilding.add(miniDomeBase);

  const miniDomeCap = new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    mats.metalWhite
  );
  miniDomeCap.position.set(5.2, 9.5, 0);
  scienceBuilding.add(miniDomeCap);

  scienceBuilding.position.set(-24, 0, -27);
  root.add(scienceBuilding);

  // -------------------------------------------------------
  // 9. SCHOOL CANTEEN (BACK CENTER)
  // -------------------------------------------------------
  const canteenGroup = new THREE.Group();
  canteenGroup.position.set(0, 0, -28);

  const canteenFloor = new THREE.Mesh(
    new THREE.BoxGeometry(19.5, 0.35, 11.8),
    mats.plinthConcrete
  );
  canteenFloor.position.y = 0.175;
  canteenFloor.receiveShadow = true;
  canteenFloor.castShadow = true;
  canteenGroup.add(canteenFloor);

  // Rear food stall counter wall
  const stallBack = new THREE.Mesh(
    new THREE.BoxGeometry(18.2, 3.2, 1.6),
    mats.wallSand
  );
  stallBack.position.set(0, 1.95, -4.6);
  stallBack.castShadow = true;
  canteenGroup.add(stallBack);

  const counterBar = new THREE.Mesh(
    new THREE.BoxGeometry(17.5, 1.05, 0.9),
    mats.roofAmber
  );
  counterBar.position.set(0, 0.85, -3.4);
  canteenGroup.add(counterBar);

  // Support pillars
  for (const px of [-8.6, -4.3, 0, 4.3, 8.6]) {
    for (const pz of [-4.8, 0, 4.8]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.22, 4.3, 8),
        mats.metalWhite
      );
      col.position.set(px, 2.5, pz);
      col.castShadow = true;
      canteenGroup.add(col);
    }
  }

  // Colorful dining table sets inside
  const tableColors = [0x38bdf8, 0xfbbf24, 0xfb7185, 0x34d399];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const tx = -5.5 + col * 5.5;
      const tz = 0.2 + row * 2.8;
      const tMat = new THREE.MeshStandardMaterial({
        color: tableColors[(row * 3 + col) % tableColors.length],
        roughness: 0.55,
        flatShading: true,
      });
      const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 1.15), tMat);
      tableTop.position.set(tx, 1.08, tz);
      tableTop.castShadow = true;
      canteenGroup.add(tableTop);

      const bench1 = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.14, 0.4), mats.woodWarm);
      bench1.position.set(tx, 0.72, tz - 0.85);
      const bench2 = bench1.clone();
      bench2.position.set(tx, 0.72, tz + 0.85);
      canteenGroup.add(bench1, bench2);
    }
  }

  // Double-tier Thai canteen roof
  const lowerRoof = createHippedRoof(19.6, 11.8, 2.4, mats.roofAmber, mats.wallWarmWhite);
  lowerRoof.position.y = 4.55;
  canteenGroup.add(lowerRoof);

  const upperVentRoof = createHippedRoof(12.2, 5.2, 1.6, mats.roofCoral, mats.wallWarmWhite);
  upperVentRoof.position.y = 6.2;
  canteenGroup.add(upperVentRoof);

  // Hanging lanterns & plaque
  for (const lx of [-5.5, 0, 5.5]) {
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 8),
      mats.canteenLantern
    );
    lantern.position.set(lx, 3.9, 1.5);
    canteenGroup.add(lantern);
  }

  const canteenPlaqueTex = createBuildingPlaqueTexture('โรงอาหาร', '#d97706', anisotropy);
  texturesToDispose.push(canteenPlaqueTex);
  const canteenPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.95, 0.14),
    new THREE.MeshStandardMaterial({ map: canteenPlaqueTex, roughness: 0.45 })
  );
  canteenPlaque.position.set(0, 4.4, 5.95);
  canteenGroup.add(canteenPlaque);

  tagInteractive(canteenGroup, 'canteen');
  root.add(canteenGroup);

  // -------------------------------------------------------
  // 10. BUILDING 5 (3-STORY, BACK RIGHT)
  // -------------------------------------------------------
  const building5 = createMultiStorySchoolBuilding({
    locationId: 'building-5',
    title: 'ตึก 5 อาคาร 3 ชั้น',
    plaqueColor: '#1d4ed8',
    width: 19.5,
    depth: 8.8,
    floors: 3,
    floorHeight: 3.1,
    wallMat: mats.wallSand,
    roofMat: mats.roofIndigo,
    windowMat: mats.windowDayNight,
    mats,
    anisotropy,
    texturesToDispose,
  });
  building5.position.set(25, 0, -27);
  root.add(building5);

  return {
    root,
    animated: {
      flagMesh,
      flagBasePositions,
      vehicles: [
        { group: bus, speed: 6.2, dir: 1, limit: 74 },
        { group: car1, speed: 9.0, dir: -1, limit: 74 },
        { group: car2, speed: 8.0, dir: -1, limit: 74 },
      ],
      vehicleHeadlights,
      disposeTextures: () => {
        texturesToDispose.forEach((t) => t.dispose());
      },
    },
  };
}
