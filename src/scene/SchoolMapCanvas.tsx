import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OVERVIEW_VIEW, SCHOOL_LOCATIONS } from '../data/locations';
import { buildAllCampusStructures } from './buildings';
import { buildCampusEnvironment } from './environment';
import { createCampusMaterials } from './materials';

export interface CameraCommand {
  id: string; // location id or 'overview'
  nonce: number;
}

interface SchoolMapCanvasProps {
  timeOfDay: number; // 5.0 to 23.0 hours
  cameraCommand: CameraCommand;
  showLabels: boolean;
  labelRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  onSelectLocation: (id: string) => void;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _vec3 = new THREE.Vector3();
const _skyDay = new THREE.Color(0x8fd3fe);
const _skySunset = new THREE.Color(0xf4976c);
const _skyNight = new THREE.Color(0x0c152b);
const _skyCurrent = new THREE.Color();

const _sunDay = new THREE.Color(0xfff5d6);
const _sunSunset = new THREE.Color(0xff8c42);
const _sunNight = new THREE.Color(0x8bb8ff);
const _sunCurrent = new THREE.Color();

const _hemiSkyDay = new THREE.Color(0xbae6fd);
const _hemiSkyNight = new THREE.Color(0x1e3a8a);
const _hemiSkyCur = new THREE.Color();

const _hemiGroundDay = new THREE.Color(0x4d7c0f);
const _hemiGroundNight = new THREE.Color(0x0f172a);
const _hemiGroundCur = new THREE.Color();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getLightingWeights(hour: number) {
  // Dawn around 5.5 - 7.0, Day 7.0 - 16.5, Sunset 16.5 - 19.0, Night 19.0 - 23.0 & <5.5
  const morningLight = smoothstep(5.2, 7.2, hour);
  const eveningDark = smoothstep(17.0, 19.2, hour);
  const dayFactor = morningLight * (1 - eveningDark);
  const nightFactor = 1 - dayFactor;

  const dawnWarmth = Math.sin(Math.PI * smoothstep(5.3, 7.5, hour)) * (hour < 10 ? 1 : 0);
  const duskWarmth = Math.sin(Math.PI * smoothstep(16.4, 19.2, hour)) * (hour > 14 ? 1 : 0);
  const sunsetFactor = Math.min(1, dawnWarmth + duskWarmth);

  return { dayFactor, nightFactor, sunsetFactor };
}

export const SchoolMapCanvas: React.FC<SchoolMapCanvasProps> = ({
  timeOfDay,
  cameraCommand,
  showLabels,
  labelRefs,
  onSelectLocation,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Mutable refs read inside the WebGL loop without tearing down the scene
  const timeRef = useRef(timeOfDay);
  const showLabelsRef = useRef(showLabels);
  const onSelectRef = useRef(onSelectLocation);
  const flyTargetRef = useRef<{
    cam: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    cam: new THREE.Vector3(...OVERVIEW_VIEW.cameraPos),
    target: new THREE.Vector3(...OVERVIEW_VIEW.targetPos),
    active: false,
  });

  useEffect(() => {
    timeRef.current = timeOfDay;
  }, [timeOfDay]);

  useEffect(() => {
    showLabelsRef.current = showLabels;
  }, [showLabels]);

  useEffect(() => {
    onSelectRef.current = onSelectLocation;
  }, [onSelectLocation]);

  useEffect(() => {
    if (cameraCommand.nonce === 0) return;
    if (cameraCommand.id === 'overview') {
      flyTargetRef.current.cam.set(...OVERVIEW_VIEW.cameraPos);
      flyTargetRef.current.target.set(...OVERVIEW_VIEW.targetPos);
      flyTargetRef.current.active = true;
    } else {
      const loc = SCHOOL_LOCATIONS.find((l) => l.id === cameraCommand.id);
      if (loc) {
        flyTargetRef.current.cam.set(...loc.cameraPos);
        flyTargetRef.current.target.set(...loc.targetPos);
        flyTargetRef.current.active = true;
      }
    }
  }, [cameraCommand]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const mountEl: HTMLDivElement = container;

    // Detect software WebGL (SwiftShader / llvmpipe / WARP) for rendering cost adaptation
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8fd3fe);
    scene.fog = new THREE.FogExp2(0x8fd3fe, 0.0048);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 360);
    camera.position.set(...OVERVIEW_VIEW.cameraPos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    // Mandatory studio environment reflection map on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.85;
    pmremGenerator.dispose();

    // Controls (smooth 360 orbit, zoom, pan)
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...OVERVIEW_VIEW.targetPos);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.minDistance = 9;
    controls.maxDistance = 125;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minPolarAngle = 0.14;
    controls.update();

    const handleControlStart = () => {
      // Immediately yield camera control when user interacts manually
      flyTargetRef.current.active = false;
    };
    controls.addEventListener('start', handleControlStart);

    // 3-Point Warm/Cool Outdoor Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x4d7c0f, 0.72);
    hemiLight.position.set(0, 60, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5d6, 1.85);
    sunLight.position.set(42, 58, 36);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 180;
    const d = 56;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.45);
    rimLight.position.set(-40, 28, -45);
    scene.add(rimLight);

    // Build Materials, Campus Buildings & Environment
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    const materials = createCampusMaterials();
    const { root: campusRoot, animated } = buildAllCampusStructures(materials, anisotropy);
    scene.add(campusRoot);

    const env = buildCampusEnvironment(materials);
    scene.add(env.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting for clicking 3D buildings directly
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return; // Ignore orbit/pan drags

      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(campusRoot.children, true);
      if (hits.length > 0) {
        const locId = hits[0].object.userData?.locationId;
        if (typeof locId === 'string') {
          onSelectRef.current(locId);
        }
      }
    };

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointerup', handlePointerUp);

    // Context loss resilience
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // Resize handling
    const handleResize = () => {
      const w = mountEl.clientWidth || window.innerWidth;
      const h = mountEl.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', handleResize);

    // Animation loop
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let currentSmoothedHour = timeRef.current;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateProjectedLabels(w: number, h: number) {
      const visible = showLabelsRef.current;
      for (const loc of SCHOOL_LOCATIONS) {
        const el = labelRefs.current[loc.id];
        if (!el) continue;
        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        _vec3.set(loc.labelPos[0], loc.labelPos[1], loc.labelPos[2]);
        _vec3.project(camera);

        if (_vec3.z > 1 || _vec3.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const sx = (_vec3.x * 0.5 + 0.5) * w;
        const sy = (-_vec3.y * 0.5 + 0.5) * h;

        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      }
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // 1. Smooth Camera Fly-To Transition
      if (flyTargetRef.current.active) {
        const lambda = 4.6;
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          flyTargetRef.current.cam.x,
          lambda,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          flyTargetRef.current.cam.y,
          lambda,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          flyTargetRef.current.cam.z,
          lambda,
          dt
        );

        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          flyTargetRef.current.target.x,
          lambda,
          dt
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          flyTargetRef.current.target.y,
          lambda,
          dt
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          flyTargetRef.current.target.z,
          lambda,
          dt
        );

        const camDist = camera.position.distanceTo(flyTargetRef.current.cam);
        const tgtDist = controls.target.distanceTo(flyTargetRef.current.target);
        if (camDist < 0.15 && tgtDist < 0.15) {
          flyTargetRef.current.active = false;
        }
      }

      controls.update();

      // 2. Smooth Day / Night Cycle
      currentSmoothedHour = THREE.MathUtils.damp(
        currentSmoothedHour,
        timeRef.current,
        5.5,
        dt
      );
      const { dayFactor, nightFactor, sunsetFactor } = getLightingWeights(currentSmoothedHour);

      // Sky & Fog color
      _skyCurrent.copy(_skyDay).lerp(_skyNight, nightFactor);
      if (sunsetFactor > 0.01) {
        _skyCurrent.lerp(_skySunset, sunsetFactor * 0.85);
      }
      (scene.background as THREE.Color).copy(_skyCurrent);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_skyCurrent);
      }

      // Sun / Moon arc position
      const sunAngle = ((currentSmoothedHour - 6) / 12) * Math.PI;
      if (nightFactor < 0.85) {
        sunLight.position.set(
          Math.cos(sunAngle) * -58,
          Math.max(14, Math.sin(sunAngle) * 68),
          34
        );
      } else {
        sunLight.position.set(-40, 52, -32);
      }

      _sunCurrent.copy(_sunDay).lerp(_sunNight, nightFactor);
      if (sunsetFactor > 0.01) {
        _sunCurrent.lerp(_sunSunset, sunsetFactor * 0.9);
      }
      sunLight.color.copy(_sunCurrent);
      sunLight.intensity = THREE.MathUtils.lerp(1.9, 0.45, nightFactor);

      _hemiSkyCur.copy(_hemiSkyDay).lerp(_hemiSkyNight, nightFactor);
      _hemiGroundCur.copy(_hemiGroundDay).lerp(_hemiGroundNight, nightFactor);
      hemiLight.color.copy(_hemiSkyCur);
      hemiLight.groundColor.copy(_hemiGroundCur);
      hemiLight.intensity = THREE.MathUtils.lerp(0.75, 0.35, nightFactor);
      rimLight.intensity = THREE.MathUtils.lerp(0.45, 0.22, nightFactor);

      scene.environmentIntensity = THREE.MathUtils.lerp(0.85, 0.2, nightFactor);

      // Building Windows, Streetlights, Dome Floods & Canteen Lanterns glow at night!
      const nightGlow = smoothstep(0.25, 0.85, nightFactor);
      materials.windowDayNight.emissiveIntensity = nightGlow * 1.45;
      materials.labWindowDayNight.emissiveIntensity = nightGlow * 1.55;
      materials.lampBulb.emissiveIntensity = 0.1 + nightGlow * 2.8;
      materials.domeFloodBulb.emissiveIntensity = 0.08 + nightGlow * 2.4;
      materials.canteenLantern.emissiveIntensity = 0.08 + nightGlow * 2.5;
      materials.signGlowPanel.emissiveIntensity = 0.04 + nightGlow * 0.65;
      animated.vehicleHeadlights.emissiveIntensity = 0.15 + nightGlow * 2.5;

      for (let i = 0; i < env.pointLights.length; i++) {
        env.pointLights[i].intensity = nightGlow * 24;
      }

      // Stars, Moon & Clouds
      (env.stars.material as THREE.PointsMaterial).opacity = nightGlow * 0.95;
      (env.moon.material as THREE.MeshBasicMaterial).opacity = nightGlow * 0.95;

      for (let i = 0; i < env.clouds.length; i++) {
        const c = env.clouds[i];
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > c.limit) {
          c.group.position.x = -c.limit;
        }
        const firstMesh = c.group.children[0] as THREE.Mesh;
        (firstMesh.material as THREE.MeshStandardMaterial).opacity =
          THREE.MathUtils.lerp(0.92, 0.22, nightFactor);
      }

      // 3. Waving Thai National Flag (vertex ripple pinned at mast x = -1.6)
      const flagPos = animated.flagMesh.geometry.attributes.position;
      const base = animated.flagBasePositions;
      for (let i = 0; i < flagPos.count; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const distFromMast = (bx + 1.6) / 3.2; // 0 at mast, 1 at tip
        const wave =
          Math.sin(distFromMast * 5.5 - elapsed * 4.2 + by * 1.2) *
          0.16 *
          distFromMast;
        flagPos.setZ(i, wave);
      }
      flagPos.needsUpdate = true;
      animated.flagMesh.geometry.computeVertexNormals();

      // 4. Gentle Road Vehicles
      for (let i = 0; i < animated.vehicles.length; i++) {
        const v = animated.vehicles[i];
        v.group.position.x += v.speed * v.dir * dt;
        if (v.dir > 0 && v.group.position.x > v.limit) v.group.position.x = -v.limit;
        if (v.dir < 0 && v.group.position.x < -v.limit) v.group.position.x = v.limit;
      }

      // 5. Render & Project Floating Thai Labels
      renderer.render(scene, camera);
      updateProjectedLabels(
        mountEl.clientWidth || window.innerWidth,
        mountEl.clientHeight || window.innerHeight
      );

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('resize', handleResize);

      animated.disposeTextures();
      env.dispose();
      materials.dispose();
      envTex.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else if (mesh.material) {
            mesh.material.dispose();
          }
        }
      });

      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-900/90 text-white">
          <div className="rounded-2xl border border-white/15 bg-slate-800 px-6 py-5 text-center shadow-xl">
            <p className="font-display text-lg font-semibold">กำลังกู้คืนการแสดงผล 3 มิติ</p>
            <p className="mt-1 text-sm text-slate-300">กรุณารอสักครู่หรือรีเฟรชหน้าเว็บ</p>
          </div>
        </div>
      )}
    </div>
  );
};
