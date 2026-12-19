import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const COLORS = {
  background: 0x07090e,
  road: 0x0b0e15,
  amber: 0xf2a93b,
  warm: 0xffd896,
  blue: 0x7fb2ff,
  cool: 0xcfe0ff,
};

/** World units driven between two stops. */
const SEGMENT = 36;
const ROAD_HALF_WIDTH = 3.2;
const LAMP_SPACING = 14;
const DASH_SPACING = 7;
const HORIZON_DISTANCE = 170;
/** Looking slightly up keeps the horizon below the text in the middle. */
const CAMERA_PITCH = 0.14;
/** Lamps, dashes and grid all repeat every 28 units, so the side road can loop. */
const LOOP_LENGTH = 28 * 20;
const SIDE_ROAD_SPEED = 3;
/** How far the side road bends away from the main road, in radians. */
const BRANCH_ANGLE = 0.6;
const TURN_DURATION = 1.2;

export type DriveSceneOptions = {
  stopCount: number;
  /** "main" is the scroll-driven drive, "side" the services road that drives itself. */
  variant?: "main" | "side";
  /** Index of the stop where the side road branches off the main road. */
  forkStop?: number;
};

export type DriveScene = {
  setProgress: (progress: number) => void;
  /** Animates the turn onto the side road; resolves when it's done. */
  turn: () => Promise<void>;
  dispose: () => void;
};

/** Vertical gradient texture: transparent → color → transparent. */
function streakTexture(color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 256;
  const context = canvas.getContext("2d")!;
  const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "rgba(0,0,0,0)");
  gradient.addColorStop(0.55, color);
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Soft glow that fades out from the bottom edge upwards. */
function skyGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 128;
  const context = canvas.getContext("2d")!;
  const gradient = context.createLinearGradient(0, canvas.height, 0, 0);
  gradient.addColorStop(0, "rgba(242,169,59,0.9)");
  gradient.addColorStop(0.25, "rgba(242,169,59,0.25)");
  gradient.addColorStop(1, "rgba(242,169,59,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function glowMaterial(options: THREE.MeshBasicMaterialParameters) {
  return new THREE.MeshBasicMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    ...options,
  });
}

/** Builds the endless night road and returns controls for it. */
export function createDriveScene(
  container: HTMLElement,
  { stopCount, variant = "main", forkStop }: DriveSceneOptions,
): DriveScene {
  const small = container.clientWidth < 768;
  const side = variant === "side";
  const edgeColor = side ? COLORS.blue : COLORS.amber;
  const lampColor = side ? COLORS.cool : COLORS.warm;

  const renderer = new THREE.WebGLRenderer({
    antialias: !small,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1 : 1.5));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.background);
  scene.fog = new THREE.Fog(COLORS.background, 18, 150);

  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
  camera.position.set(0, 1.4, 0);
  // Yaw first, then pitch: turning never tilts the horizon.
  camera.rotation.order = "YXZ";

  const roadLength = side
    ? LOOP_LENGTH + 260
    : (stopCount - 1) * SEGMENT + 260;
  const roadCenterZ = -roadLength / 2 + 20;

  // --- Road surface and glowing edges -------------------------------------
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, roadLength),
    new THREE.MeshBasicMaterial({ color: COLORS.road }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.z = roadCenterZ;
  scene.add(road);

  const edgeGeometry = new THREE.PlaneGeometry(0.07, roadLength);
  const edgeMaterial = new THREE.MeshBasicMaterial({ color: edgeColor });
  for (const direction of [-1, 1]) {
    const edge = new THREE.Mesh(edgeGeometry, edgeMaterial);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(direction * ROAD_HALF_WIDTH, 0.01, roadCenterZ);
    scene.add(edge);
  }

  // --- Centre dashes --------------------------------------------------------
  const dashCount = Math.ceil(roadLength / DASH_SPACING);
  const dashes = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.1, 2.2),
    new THREE.MeshBasicMaterial({ color: lampColor }),
    dashCount,
  );
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  for (let i = 0; i < dashCount; i++) {
    matrix.makeTranslation(0, 0.01, 20 - i * DASH_SPACING).multiply(rotation);
    dashes.setMatrixAt(i, matrix);
  }
  scene.add(dashes);

  // --- Ground grid: cross lines and long lines beside the road ---------------
  const gridPoints: number[] = [];
  for (let z = 20; z > -roadLength; z -= 4) {
    gridPoints.push(-60, 0, z, 60, 0, z);
  }
  for (let x = ROAD_HALF_WIDTH + 2; x < 60; x += 3) {
    for (const direction of [-1, 1]) {
      gridPoints.push(direction * x, 0, 20, direction * x, 0, -roadLength);
    }
  }
  const gridGeometry = new THREE.BufferGeometry();
  gridGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(gridPoints, 3),
  );
  const grid = new THREE.LineSegments(
    gridGeometry,
    new THREE.LineBasicMaterial({
      color: edgeColor,
      transparent: true,
      opacity: 0.07,
    }),
  );
  scene.add(grid);

  // --- Lamps: tall light streaks on both sides ------------------------------
  const lampTexture = streakTexture("rgba(255,216,150,1)");
  const lampCount = Math.ceil(roadLength / LAMP_SPACING) * 2;
  const lampCore = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.12, 5),
    glowMaterial({ map: lampTexture, color: lampColor }),
    lampCount,
  );
  for (let i = 0; i < lampCount; i++) {
    const direction = i % 2 === 0 ? -1 : 1;
    const z = 6 - Math.floor(i / 2) * LAMP_SPACING;
    matrix.makeTranslation(direction * (ROAD_HALF_WIDTH + 2), 2.5, z);
    lampCore.setMatrixAt(i, matrix);
  }
  scene.add(lampCore);

  // --- Fork: a blue side road bending off to the right ----------------------
  const forkZ = forkStop === undefined ? null : -forkStop * SEGMENT - 16;
  if (forkZ !== null) {
    const branch = new THREE.Group();
    branch.position.set(ROAD_HALF_WIDTH, 0, forkZ);
    branch.rotation.y = -BRANCH_ANGLE;
    scene.add(branch);

    const branchLength = 300;
    const branchRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(4, branchLength),
      new THREE.MeshBasicMaterial({ color: COLORS.road }),
    );
    branchRoad.rotation.x = -Math.PI / 2;
    branchRoad.position.set(2, 0.005, -branchLength / 2);
    branch.add(branchRoad);

    const branchEdgeGeometry = new THREE.PlaneGeometry(0.07, branchLength);
    const branchEdgeMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.blue,
    });
    for (const x of [0, 4]) {
      const edge = new THREE.Mesh(branchEdgeGeometry, branchEdgeMaterial);
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(x, 0.015, -branchLength / 2);
      branch.add(edge);
    }
  }

  // --- Horizon: travels with the camera so it never gets closer -------------
  const horizon = new THREE.Group();
  scene.add(horizon);

  const horizonLine = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 0.12),
    new THREE.MeshBasicMaterial({ color: COLORS.amber, fog: false }),
  );
  horizonLine.position.set(0, 0, -HORIZON_DISTANCE);
  horizon.add(horizonLine);

  const skyGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 50),
    glowMaterial({ map: skyGlowTexture(), opacity: 0.22, fog: false }),
  );
  skyGlow.position.set(0, 25, -HORIZON_DISTANCE - 1);
  horizon.add(skyGlow);

  // Distant city: points that drift slowly closer as you drive.
  const cityCount = small ? 280 : 520;
  const cityPositions = new Float32Array(cityCount * 3);
  const cityColors = new Float32Array(cityCount * 3);
  const cityBase = new Float32Array(cityCount);
  for (let i = 0; i < cityCount; i++) {
    const spread = Math.random() - 0.5;
    cityPositions[i * 3] = spread * 460;
    cityPositions[i * 3 + 1] = Math.pow(Math.random(), 2.2) * 28 + 0.4;
    cityPositions[i * 3 + 2] = -HORIZON_DISTANCE + 12 + Math.random() * 10;
    cityBase[i] = 0.35 + Math.random() * 0.65;
  }
  const cityGeometry = new THREE.BufferGeometry();
  cityGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(cityPositions, 3),
  );
  const cityColorAttribute = new THREE.BufferAttribute(cityColors, 3);
  cityGeometry.setAttribute("color", cityColorAttribute);
  const warm = new THREE.Color(COLORS.warm);
  const setCityLight = (i: number, brightness: number) => {
    cityColors[i * 3] = warm.r * brightness;
    cityColors[i * 3 + 1] = warm.g * brightness;
    cityColors[i * 3 + 2] = warm.b * brightness;
  };
  for (let i = 0; i < cityCount; i++) setCityLight(i, cityBase[i]);

  const city = new THREE.Points(
    cityGeometry,
    new THREE.PointsMaterial({
      size: 0.9,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  horizon.add(city);

  // Faint stars high above everything.
  const starCount = small ? 150 : 300;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPositions[i * 3] = (Math.random() - 0.5) * 600;
    starPositions[i * 3 + 1] = 30 + Math.random() * 120;
    starPositions[i * 3 + 2] = -HORIZON_DISTANCE - 20;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(starPositions, 3),
  );
  horizon.add(
    new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({
        size: 0.7,
        color: COLORS.warm,
        transparent: true,
        opacity: 0.35,
        fog: false,
      }),
    ),
  );

  // --- Post-processing: bloom makes the lines actually glow -----------------
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.4, 0.45);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // --- Sizing ---------------------------------------------------------------
  const resize = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    composer.setSize(width, height);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  // --- Input: scroll progress and a little pointer parallax -----------------
  let targetZ = 0;
  let turn: { start: number; from: THREE.Vector3; resolve: () => void } | null =
    null;
  const pointer = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  const onPointerMove = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  // --- Loop -------------------------------------------------------------------
  const timer = new THREE.Timer();
  let frame = 0;

  const render = (timestamp?: number) => {
    frame = requestAnimationFrame(render);
    if (document.hidden) return;

    timer.update(timestamp);
    const delta = Math.min(timer.getDelta(), 0.1);
    const time = timer.getElapsed();
    const ease = 1 - Math.exp(-delta * 6);

    look.x += (pointer.x - look.x) * ease * 0.5;
    look.y += (pointer.y - look.y) * ease * 0.5;

    if (turn && forkZ !== null) {
      // Steer onto the side road: yaw right and drive along the branch.
      const t = Math.min((time - turn.start) / TURN_DURATION, 1);
      const eased = t * t * (3 - 2 * t);
      const end = new THREE.Vector3(
        ROAD_HALF_WIDTH + Math.sin(BRANCH_ANGLE) * 22,
        1.4,
        forkZ - Math.cos(BRANCH_ANGLE) * 22,
      );
      camera.position.lerpVectors(turn.from, end, eased);
      camera.rotation.set(CAMERA_PITCH, -BRANCH_ANGLE * eased, 0);
      if (t >= 1) {
        turn.resolve();
        turn = null;
      }
    } else {
      if (side) {
        targetZ -= SIDE_ROAD_SPEED * delta;
        // Jump back one loop length; everything repeats, so it's seamless.
        if (targetZ < -LOOP_LENGTH) {
          targetZ += LOOP_LENGTH;
          camera.position.z += LOOP_LENGTH;
        }
      }
      camera.position.z += (targetZ - camera.position.z) * ease;
      camera.position.x = Math.sin(time * 0.35) * 0.12;
      camera.position.y = 1.4 + Math.sin(time * 0.6) * 0.03;
      camera.rotation.set(CAMERA_PITCH - look.y * 0.03, -look.x * 0.06, 0);
    }

    // The horizon follows the camera (also when it turns) so it never ends.
    horizon.position.x = camera.position.x;
    horizon.position.z = camera.position.z;
    horizon.rotation.y = camera.rotation.y;
    city.position.z = -camera.position.z * 0.05;

    // A few city lights flicker each frame.
    for (let n = 0; n < 4; n++) {
      const i = Math.floor(Math.random() * cityCount);
      setCityLight(i, Math.random() < 0.15 ? 0.1 : cityBase[i]);
    }
    cityColorAttribute.needsUpdate = true;

    composer.render(delta);
  };
  render();

  return {
    setProgress(progress) {
      if (!side) targetZ = -progress * SEGMENT;
    },
    turn() {
      if (forkZ === null) return Promise.resolve();
      return new Promise((resolve) => {
        turn = {
          start: timer.getElapsed(),
          from: camera.position.clone(),
          resolve,
        };
      });
    },
    dispose() {
      cancelAnimationFrame(frame);
      timer.dispose();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose();
          const material = object.material as THREE.Material & {
            map?: THREE.Texture | null;
          };
          material.map?.dispose();
          material.dispose();
        }
        if (object instanceof THREE.LineSegments) {
          object.geometry.dispose();
          (object.material as THREE.Material).dispose();
        }
      });
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
