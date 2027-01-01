import * as THREE from 'three';
import type { PartLibraryItem } from '../data/partLibrary';
import {
  buildDrivetrainAssembly,
  createCoilShock,
  createDiscBrake,
  createFatWheel,
  createHydraulicCaliper,
  createLeatherToolRoll,
  type BuildContext,
} from './geometryHelpers';
import { HandlebarSwapRig } from './handlebarRig';
import {
  createStudioMaterials,
  disposeStudioMaterials,
  type StudioMaterialLibrary,
} from './materials';
import {
  createClassicRoadSaddle,
  createClassicRoadWheel,
} from './modules/classicRoadModules';
import {
  buildHublessDonutWheelAssembly,
  createHublessMaterials,
} from './modules/hublessModules';
import { createStructuralBatteryHubWheel } from './structuralBatteryHub';

export interface BuiltPartPreview {
  group: THREE.Group;
  dispose: () => void;
}

function createNoopBuildContext(
  mat: StudioMaterialLibrary,
  collected: THREE.Group
): BuildContext {
  const noop = () => {};
  return {
    mat,
    registerPart: (_id, _name, _cat, _desc, group) => {
      collected.add(group);
    },
    setFrontWheelSpin: noop,
    setRearWheelSpin: noop,
    setCrankSpin: noop,
    addPedalCounter: noop,
    addHeadlightLens: noop,
    addTaillightLens: noop,
    setHeadlightBeam: noop,
    lightsOn: false,
    twoSeaterMode: false,
    structuralHubMode: true,
    classicNonElectric: false,
  };
}

function buildPlaceholderMesh(key: string, m: StudioMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    g.add(mesh);
  };
  const addCyl = (
    rTop: number,
    rBot: number,
    h: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rotX = 0,
    rotZ = 0
  ) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 24), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rotX, 0, rotZ);
    mesh.castShadow = true;
    g.add(mesh);
  };

  if (key.startsWith('placeholder:battery_')) {
    const is400 = key.includes('400v');
    const is52 = key.includes('52v');
    const w = is400 ? 0.56 : is52 ? 0.16 : 0.24;
    const h = is400 ? 0.11 : is52 ? 0.34 : 0.108;
    const d = is400 ? 0.32 : is52 ? 0.12 : 0.046;
    addBox(w, h, d, 0, h * 0.5, 0, m.anodizedGunmetal);
    addBox(w * 0.88, 0.014, d + 0.008, 0, h * 0.72, 0, m.orangeAccent);
  } else if (key.startsWith('placeholder:lamp_')) {
    addCyl(0.068, 0.068, 0.088, 0, 0.072, 0, m.anodizedGunmetal, 0, Math.PI / 2);
    addCyl(0.056, 0.056, 0.012, 0.045, 0.072, 0, m.chrome, 0, Math.PI / 2);
  } else if (key === 'placeholder:halo_ring') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.011, 14, 48), m.redAnodized);
    ring.position.y = 0.2;
    g.add(ring);
  } else if (key === 'placeholder:tail_bar') {
    addBox(0.022, 0.032, 0.16, 0, 0.04, 0, m.anodizedGunmetal);
    addBox(0.008, 0.018, 0.145, 0.012, 0.04, 0, m.redAnodized);
  } else if (key === 'placeholder:bms_pcb') {
    addCyl(0.095, 0.095, 0.014, 0, 0.04, 0, m.bmsPcb);
    addCyl(0.062, 0.062, 0.018, 0, 0.042, 0, m.copperBusbar);
  } else if (key === 'placeholder:bearing' || key === 'placeholder:slewing') {
    const r = key === 'placeholder:slewing' ? 0.18 : 0.045;
    const t = key === 'placeholder:slewing' ? 0.02 : 0.012;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t, 14, 40), m.chrome);
    ring.position.y = r + t;
    g.add(ring);
  } else if (key.startsWith('placeholder:fork_')) {
    const legH = 0.52;
    for (const s of [-0.095, 0.095]) {
      addCyl(0.021, 0.018, legH, 0, legH * 0.5, s, m.chrome, 0, -0.22);
    }
    addBox(0.06, 0.032, 0.24, -0.055, legH * 0.9, 0, m.anodizedGunmetal);
    addBox(0.05, 0.026, 0.23, -0.02, legH * 0.56, 0, m.orangeAccent);
  } else if (key.startsWith('placeholder:seat_')) {
    const len = key.includes('bench') || key.includes('mx') ? 0.44 : 0.28;
    addBox(len, 0.06, 0.17, 0, 0.07, 0, m.seatLeather);
    addBox(len * 0.58, 0.012, 0.07, 0, 0.028, 0, m.chrome);
  } else if (key.startsWith('placeholder:frame_')) {
    // Minimalist structural diamond silhouette stand-in on pedestal
    const len = key.includes('tandem') ? 0.86 : 0.58;
    addBox(len, 0.038, 0.038, 0, 0.34, 0, m.anodizedGunmetal);
    addBox(len * 0.72, 0.044, 0.044, 0.04, 0.16, 0, m.anodizedGunmetal);
    addCyl(0.024, 0.024, 0.38, -len * 0.35, 0.2, 0, m.chrome, 0, 0.28);
    addCyl(0.028, 0.028, 0.24, len * 0.38, 0.28, 0, m.orangeAccent, 0, -0.32);
  } else {
    // Generic precision hardware display puck (connectors, torque arms, fastener kit, pedal pod)
    addBox(0.18, 0.06, 0.12, 0, 0.04, 0, m.anodizedGunmetal);
    addCyl(0.028, 0.028, 0.024, 0, 0.08, 0, m.orangeAccent);
  }
  return g;
}

/**
 * Lazy-imported Part Library 3D preview factory.
 * Strictly reuses existing builder modules (`geometryHelpers`, `classicRoadModules`,
 * `hublessModules`, `structuralBatteryHub`, `handlebarRig`) with zero duplicated mesh math.
 */
export function buildPartPreviewObject(
  item: PartLibraryItem,
  maxAnisotropy = 4
): BuiltPartPreview {
  const mat = createStudioMaterials(maxAnisotropy);
  const root = new THREE.Group();
  root.name = `preview_${item.id}`;
  const key = item.preview.builderKey ?? '';
  let extraDispose: (() => void) | null = null;

  if (key.startsWith('handlebar:')) {
    const styleId = item.specs.handlebarStyleId;
    if (styleId) {
      const barRig = new HandlebarSwapRig();
      const barGroup = barRig.buildHandlebarGroup(
        styleId,
        item.specs.barWidthMm?.default ?? 640,
        true
      );
      root.add(barGroup);
      extraDispose = () => barRig.dispose();
    }
  } else if (key === 'wheel:structural_hub') {
    const ctx = createNoopBuildContext(mat, root);
    const w = createStructuralBatteryHubWheel(
      { outerR: 0.33, tubeR: 0.068, rimColorMat: mat.anodizedGunmetal, structuralBatteryMode: 'hub_motor' },
      mat,
      ctx
    );
    root.add(w);
  } else if (key === 'wheel:battery_only') {
    const ctx = createNoopBuildContext(mat, root);
    const w = createStructuralBatteryHubWheel(
      {
        outerR: 0.33,
        tubeR: 0.068,
        rimColorMat: mat.candyRed,
        structuralBatteryMode: 'battery_only',
        showCassette: false,
      },
      mat,
      ctx
    );
    root.add(w);
  } else if (key === 'wheel:fat_split5') {
    root.add(
      createFatWheel(
        {
          outerR: 0.33,
          tubeR: 0.068,
          rimColorMat: mat.anodizedGunmetal,
          spokeStyle: 'split5',
          treadStyle: 'knobby',
          discR: 0.09,
        },
        mat
      )
    );
  } else if (key === 'wheel:trail_24') {
    root.add(
      createFatWheel(
        {
          outerR: 0.32,
          tubeR: 0.044,
          rimColorMat: mat.anodizedGunmetal,
          spokeStyle: 'wire',
          treadStyle: 'knobby',
          discR: 0.09,
        },
        mat
      )
    );
  } else if (key === 'wheel:aero_14') {
    root.add(
      createFatWheel(
        {
          outerR: 0.28,
          tubeR: 0.056,
          rimColorMat: mat.anodizedGunmetal,
          spokeStyle: 'aero_disc',
          treadStyle: 'street',
          discR: 0.09,
        },
        mat
      )
    );
  } else if (key === 'wheel:classic_20') {
    root.add(
      createClassicRoadWheel(
        { outerR: 0.255, hubMat: mat.orangeAccent, discR: 0.075, showDisc: true },
        mat
      )
    );
  } else if (key === 'wheel:classic_700c') {
    root.add(
      createClassicRoadWheel(
        { outerR: 0.345, hubMat: mat.anodizedGunmetal, discR: 0.08, showDisc: true },
        mat
      )
    );
  } else if (key === 'wheel:hubless_donut') {
    const hm = createHublessMaterials();
    const ctx = createNoopBuildContext(mat, root);
    buildHublessDonutWheelAssembly(ctx, hm, {
      prefix: 'preview_hbl',
      rearCenter: [0, 0.34, 0],
      cableTerminalWorld: [0.3, 0.42, 0.1],
      curveSegments: 48,
      showRimHalos: true,
    });
  } else if (key === 'seat:classic_road') {
    root.add(createClassicRoadSaddle(mat, mat.chrome));
  } else if (key === 'drivetrain:iso606') {
    const ctx = createNoopBuildContext(mat, root);
    root.add(buildDrivetrainAssembly(ctx, [0.22, 0.22, 0], [-0.24, 0.22, 0], 0.086));
  } else if (key.startsWith('brake:rotor_')) {
    const mm = item.specs.rotorSizeMm ?? 180;
    root.add(createDiscBrake(mm / 2000, mat.chrome, mat.anodizedGunmetal));
  } else if (key === 'brake:caliper') {
    root.add(createHydraulicCaliper(mat.anodizedGunmetal, mat.chrome));
  } else if (key === 'hardware:coil_shock') {
    root.add(createCoilShock([0, 0.24, 0], [0, 0.02, 0], mat.orangeAccent, mat, true));
  } else if (key === 'hardware:tool_roll') {
    root.add(createLeatherToolRoll(mat));
  } else {
    root.add(buildPlaceholderMesh(key, mat));
  }

  return {
    group: root,
    dispose: () => {
      extraDispose?.();
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      disposeStudioMaterials(mat);
    },
  };
}
