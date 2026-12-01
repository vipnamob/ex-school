import * as THREE from 'three';

export interface CampusMaterialLibrary {
  wallCream: THREE.MeshStandardMaterial;
  wallWarmWhite: THREE.MeshStandardMaterial;
  wallMint: THREE.MeshStandardMaterial;
  wallSand: THREE.MeshStandardMaterial;
  plinthConcrete: THREE.MeshStandardMaterial;
  walkwayStone: THREE.MeshStandardMaterial;
  roofGreen: THREE.MeshStandardMaterial;
  roofGreenTrim: THREE.MeshStandardMaterial;
  roofCoral: THREE.MeshStandardMaterial;
  roofSkyBlue: THREE.MeshStandardMaterial;
  roofAmber: THREE.MeshStandardMaterial;
  roofIndigo: THREE.MeshStandardMaterial;
  roofDome: THREE.MeshStandardMaterial;
  metalWhite: THREE.MeshStandardMaterial;
  metalDark: THREE.MeshStandardMaterial;
  goldAccent: THREE.MeshStandardMaterial;
  brickWall: THREE.MeshStandardMaterial;
  woodWarm: THREE.MeshStandardMaterial;
  windowDayNight: THREE.MeshStandardMaterial;
  labWindowDayNight: THREE.MeshStandardMaterial;
  lampBulb: THREE.MeshStandardMaterial;
  domeFloodBulb: THREE.MeshStandardMaterial;
  canteenLantern: THREE.MeshStandardMaterial;
  signGlowPanel: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createCampusMaterials(): CampusMaterialLibrary {
  const all: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    all.push(m);
    return m;
  };

  const wallCream = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      roughness: 0.78,
      metalness: 0.02,
      flatShading: true,
    })
  );

  const wallWarmWhite = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.75,
      metalness: 0.03,
      flatShading: true,
    })
  );

  const wallMint = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6f7f2,
      roughness: 0.75,
      metalness: 0.02,
      flatShading: true,
    })
  );

  const wallSand = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.78,
      metalness: 0.02,
      flatShading: true,
    })
  );

  const plinthConcrete = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.88,
      metalness: 0.05,
      flatShading: true,
    })
  );

  const walkwayStone = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.85,
      metalness: 0.04,
      flatShading: true,
    })
  );

  const roofGreen = track(
    new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.52,
      metalness: 0.12,
      flatShading: true,
    })
  );

  const roofGreenTrim = track(
    new THREE.MeshStandardMaterial({
      color: 0x047857,
      roughness: 0.48,
      metalness: 0.15,
      flatShading: true,
    })
  );

  const roofCoral = track(
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.52,
      metalness: 0.12,
      flatShading: true,
    })
  );

  const roofSkyBlue = track(
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.5,
      metalness: 0.14,
      flatShading: true,
    })
  );

  const roofAmber = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.52,
      metalness: 0.12,
      flatShading: true,
    })
  );

  const roofIndigo = track(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.5,
      metalness: 0.14,
      flatShading: true,
    })
  );

  const roofDome = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.42,
      metalness: 0.18,
      flatShading: true,
      side: THREE.DoubleSide,
    })
  );

  const metalWhite = track(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.35,
      metalness: 0.55,
      flatShading: true,
    })
  );

  const metalDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.38,
      metalness: 0.65,
      flatShading: true,
    })
  );

  const goldAccent = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.25,
      metalness: 0.85,
      flatShading: true,
    })
  );

  const brickWall = track(
    new THREE.MeshStandardMaterial({
      color: 0xc2410c,
      roughness: 0.82,
      metalness: 0.04,
      flatShading: true,
    })
  );

  const woodWarm = track(
    new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.78,
      metalness: 0.03,
      flatShading: true,
    })
  );

  // Night-reactive emissive materials
  const windowDayNight = track(
    new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      roughness: 0.18,
      metalness: 0.25,
      emissive: new THREE.Color(0xffd27d),
      emissiveIntensity: 0,
      flatShading: true,
    })
  );

  const labWindowDayNight = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.16,
      metalness: 0.25,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0,
      flatShading: true,
    })
  );

  const lampBulb = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      roughness: 0.25,
      metalness: 0.1,
      emissive: new THREE.Color(0xfde047),
      emissiveIntensity: 0.15,
    })
  );

  const domeFloodBulb = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.2,
      metalness: 0.1,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 0.1,
    })
  );

  const canteenLantern = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.3,
      metalness: 0.05,
      emissive: new THREE.Color(0xfdba74),
      emissiveIntensity: 0.1,
    })
  );

  const signGlowPanel = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.05,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.05,
    })
  );

  return {
    wallCream,
    wallWarmWhite,
    wallMint,
    wallSand,
    plinthConcrete,
    walkwayStone,
    roofGreen,
    roofGreenTrim,
    roofCoral,
    roofSkyBlue,
    roofAmber,
    roofIndigo,
    roofDome,
    metalWhite,
    metalDark,
    goldAccent,
    brickWall,
    woodWarm,
    windowDayNight,
    labWindowDayNight,
    lampBulb,
    domeFloodBulb,
    canteenLantern,
    signGlowPanel,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}
