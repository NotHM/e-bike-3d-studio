import * as THREE from 'three';
import {
  createCableHarness,
  createCoilShock,
  createTrussPlateWithCutouts,
  createTubeBetween,
  registerLabelAnchor,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import type { StudioMaterialLibrary } from '../materials';
import { attachHublessStructuralRimBattery } from '../structuralBatteryHub';
import {
  createInternalRoutingGrommet,
  createOringSealRing,
  createStandardFastenerBolt,
} from './tubeRoutingAndHardware';

export interface HublessMaterialSet {
  glossBodyMat: THREE.MeshPhysicalMaterial;
  anodizedGold: THREE.MeshStandardMaterial;
  bearingGoldMat: THREE.MeshStandardMaterial;
  copperMat: THREE.MeshStandardMaterial;
  magnetRedMat: THREE.MeshStandardMaterial;
  magnetBlueMat: THREE.MeshStandardMaterial;
  hublessRimMat: THREE.MeshStandardMaterial;
  orangeCableMat: THREE.MeshStandardMaterial;
  rimHaloMat: THREE.MeshStandardMaterial;
  smokedCargoGlassMat: THREE.MeshPhysicalMaterial;
}

export function createHublessMaterials(): HublessMaterialSet {
  return {
    glossBodyMat: new THREE.MeshPhysicalMaterial({
      color: 0x161a23,
      metalness: 0.54,
      roughness: 0.22,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    }),
    anodizedGold: new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.86,
      roughness: 0.22,
    }),
    bearingGoldMat: new THREE.MeshStandardMaterial({
      color: 0xd4a024,
      metalness: 0.82,
      roughness: 0.26,
    }),
    copperMat: new THREE.MeshStandardMaterial({
      color: 0xd97736,
      metalness: 0.86,
      roughness: 0.24,
      emissive: 0x9a3412,
      emissiveIntensity: 0,
    }),
    magnetRedMat: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.55,
      roughness: 0.35,
    }),
    magnetBlueMat: new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.55,
      roughness: 0.35,
    }),
    hublessRimMat: new THREE.MeshStandardMaterial({
      color: 0x222831,
      metalness: 0.78,
      roughness: 0.28,
    }),
    orangeCableMat: new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.38,
      metalness: 0.12,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.25,
    }),
    rimHaloMat: new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.75,
      roughness: 0.24,
    }),
    smokedCargoGlassMat: new THREE.MeshPhysicalMaterial({
      color: 0x64748b,
      metalness: 0.0,
      roughness: 0.05,
      transmission: 0.48,
      transparent: true,
      opacity: 0.32,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    }),
  };
}

export function scaleGeometryUvs(geo: THREE.BufferGeometry, sx: number, sy: number): void {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute | undefined;
  if (!uv) return;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
  }
  uv.needsUpdate = true;
}

export interface HublessDonutWheelOptions {
  /** Part ID prefix, e.g. 'm09' or 'v10' */
  prefix: string;
  /** World center of the rear hubless wheel (outer tire radius = 0.340 m, so y = 0.34 grounds cleanly!) */
  rearCenter: Vec3Tuple;
  /** Optional world coordinates where the 3-phase orange HV cables terminate inside the chassis/battery */
  cableTerminalWorld: Vec3Tuple;
  /** Radial smoothness for tire/stator/rotor (48 for Moto, 64 for high-poly Velomobile) */
  curveSegments?: number;
  /** Show glowing orange rim halo rings on both rim faces */
  showRimHalos?: boolean;
  /** Attach structural rim-wall solid-state battery cutaway rings when structuralHubMode is enabled */
  enableStructuralRimBattery?: boolean;
}

/**
 * Shared Standalone 7-Layer Hubless Direct-Drive Donut Motor & Wheel Assembly.
 * Directly reused by both Model 09 (Hubless Moto) and Model 10 (Hubless Velomobile):
 *   1. Stationary Stator Core + 36 Copper Coils + 48 Radial Cooling Fins
 *   2. 3-Phase Shielded Orange HV Power Cables (with live energy pulses)
 *   3. Crossed-Roller Slewing Bearing (44 alternating steel/gold rollers)
 *   4. Rotating Rotor Carrier + 48 Neodymium N/S Arc Magnets
 *   5. Detachable CNC Outer Rim + 200mm LatheGeometry Sport Tire + Rim Halos
 *   6. 24-Lobe Wavy Perimeter Brake Disc + 12 Floating Bobbins
 *   7. Stationary Inner 4-Piston Radial Hydraulic Brake Caliper
 */
export function buildHublessDonutWheelAssembly(
  ctx: BuildContext,
  hm: HublessMaterialSet,
  opts: HublessDonutWheelOptions
): void {
  const { mat: m } = ctx;
  const {
    prefix,
    rearCenter,
    cableTerminalWorld,
    curveSegments = 48,
    showRimHalos = true,
    enableStructuralRimBattery = true,
  } = opts;

  const darkAlumMat = m.anodizedGunmetal;
  const machinedAlumMat = m.cncBillet;

  const statorId = `${prefix}_stator`;
  const cablesId = `${prefix}_cables`;
  const bearingId = `${prefix}_bearing`;
  const rotorId = `${prefix}_rotor`;
  const rearWheelId = `${prefix}_rear_wheel`;
  const brakeDiscId = `${prefix}_brake_disc`;
  const caliperId = `${prefix}_caliper`;

  // ===========================================================================
  // LAYER 1: STATIONARY STATOR CORE + 36 COILS + 48 COOLING FINS
  // ===========================================================================
  const statorG = new THREE.Group();
  statorG.position.set(rearCenter[0], rearCenter[1], rearCenter[2]);

  const innerRingShape = new THREE.Shape();
  innerRingShape.absarc(0, 0, 0.186, 0, Math.PI * 2, false);
  const innerHole = new THREE.Path();
  innerHole.absarc(0, 0, 0.156, 0, Math.PI * 2, true);
  innerRingShape.holes.push(innerHole);

  const innerRingGeo = new THREE.ExtrudeGeometry(innerRingShape, {
    depth: 0.125,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments,
  });
  innerRingGeo.translate(0, 0, -0.0625);
  const innerRingMesh = new THREE.Mesh(innerRingGeo, darkAlumMat);
  innerRingMesh.castShadow = true;
  statorG.add(innerRingMesh);

  // 48 radial passive air-cooling fins facing the open hubless bore
  const finCount = 48;
  const finGeo = new THREE.BoxGeometry(0.018, 0.0045, 0.118);
  for (let i = 0; i < finCount; i++) {
    const angle = (i / finCount) * Math.PI * 2;
    const fin = new THREE.Mesh(finGeo, machinedAlumMat);
    fin.position.set(Math.cos(angle) * 0.151, Math.sin(angle) * 0.151, 0);
    fin.rotation.z = angle;
    statorG.add(fin);
  }

  // 36 Laminated Silicon-Steel Stator Teeth + Copper Windings
  const slotCount = 36;
  const toothGeo = new THREE.BoxGeometry(0.032, 0.012, 0.092);
  const coilGeo = new THREE.BoxGeometry(0.022, 0.02, 0.104);
  const shoeGeo = new THREE.BoxGeometry(0.006, 0.024, 0.092);

  for (let i = 0; i < slotCount; i++) {
    const angle = (i / slotCount) * Math.PI * 2;
    const toothGroup = new THREE.Group();
    toothGroup.rotation.z = angle;

    const tooth = new THREE.Mesh(toothGeo, m.steel);
    tooth.position.x = 0.201;
    toothGroup.add(tooth);

    const coil = new THREE.Mesh(coilGeo, hm.copperMat);
    coil.position.x = 0.2;
    toothGroup.add(coil);

    const shoe = new THREE.Mesh(shoeGeo, m.steel);
    shoe.position.x = 0.217;
    toothGroup.add(shoe);

    statorG.add(toothGroup);
  }

  // Forward Stator Terminal Block (clears magnet airgap & bearing cleanly)
  const terminalBlock = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.062, 0.106), darkAlumMat);
  terminalBlock.position.set(0.184, 0, 0);
  statorG.add(terminalBlock);

  const silverPlate = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.052, 0.096), machinedAlumMat);
  silverPlate.position.set(0.146, 0, 0);
  statorG.add(silverPlate);

  // Standardized ISO 4762 M6 stator-retention bolts (r=0.173 clears cooling fins <=0.160 and bearing >=0.186)
  // Skipping 0 deg where terminalBlock/clampPlate sit on the forward stator quadrant
  const statorBoltAnglesDeg = [45, 135, 225, 315];
  ([-1, 1] as const).forEach((side) => {
    statorBoltAnglesDeg.forEach((deg) => {
      const rad = (deg * Math.PI) / 180;
      statorG.add(
        createStandardFastenerBolt({
          size: 'M6',
          pos: [Math.cos(rad) * 0.173, Math.sin(rad) * 0.173, side * 0.0665],
          axis: [0, 0, side],
          lengthMm: 18,
          withWasher: true,
          name: `${prefix}_stator_m6_bolt_${side > 0 ? 'p' : 'n'}_${deg}`,
        })
      );
    });
  });

  registerLabelAnchor(ctx, {
    id: `${prefix}_stator_fins`,
    partId: statorId,
    label: 'Stationary Stator & 48 Cooling Fins',
    detail: 'Inner open-bore aluminum stator housing with 48 radial cooling fins.',
    category: 'Powertrain',
    targetObject: statorG,
    localOffset: [0, 0.16, 0.05],
    leaderDir: [0, 0.9, 0.4],
  });
  registerLabelAnchor(ctx, {
    id: `${prefix}_stator_coils`,
    partId: statorId,
    label: '36 Copper Stator Windings',
    detail: 'Silicon-steel electromagnetic poles driving 1,000 Nm direct rim torque.',
    category: 'Powertrain',
    targetObject: statorG,
    localOffset: [-0.21, 0, 0.04],
    leaderDir: [-0.9, 0.2, 0.4],
  });

  ctx.registerPart(
    statorId,
    'Donut Stator, 36 Coils & Cooling Fins',
    'Powertrain',
    'Stationary structural stator ring bolted rigidly to the swingarm, housing 36 laminated silicon-steel poles with copper windings and 48 passive cooling fins.',
    statorG,
    [-0.14, 0, 0],
    {
      [cablesId]: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06 },
      [bearingId]: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      [caliperId]: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 0, -1] },
    }
  );

  // ===========================================================================
  // LAYER 2: 3-PHASE HIGH-VOLTAGE ORANGE POWER CABLES
  // ===========================================================================
  const cablesG = new THREE.Group();
  cablesG.position.set(rearCenter[0], rearCenter[1], rearCenter[2]);

  const termDx = cableTerminalWorld[0] - rearCenter[0];
  const termDy = cableTerminalWorld[1] - rearCenter[1];
  const termDz = cableTerminalWorld[2] - rearCenter[2];

  const cablePulseMeshes: Array<{
    mesh: THREE.Mesh;
    curve: THREE.CatmullRomCurve3;
    offset: number;
  }> = [];

  const yOffsets = [0.022, 0.0, -0.022];
  yOffsets.forEach((yo, idx) => {
    const mid1X = 0.162 + (termDx - 0.162) * 0.4;
    const mid2X = 0.162 + (termDx - 0.162) * 0.74;
    // Route strictly inboard (z = 0.092..0.104) to clear widened swingarm beams (inner face z = ±0.138)
    const pts: Vec3Tuple[] = [
      [0.162, yo, 0.048],
      [0.162, yo, 0.094],
      [mid1X, yo + termDy * 0.3 + 0.036, 0.104],
      [mid2X, yo + termDy * 0.65 + 0.022, Math.min(0.102, Math.max(0.075, termDz + 0.015))],
      [termDx, termDy + yo * 0.45, Math.min(0.102, termDz)],
    ];
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    cablesG.add(
      createCableHarness(
        pts,
        0.0095,
        hm.orangeCableMat,
        idx === 1
          ? [
              [mid1X, yo + termDy * 0.3 + 0.036, 0.104],
              [mid2X, yo + termDy * 0.65 + 0.022, Math.min(0.102, Math.max(0.075, termDz + 0.015))],
            ]
          : undefined,
        machinedAlumMat
      )
    );

    const pulseGeo = new THREE.SphereGeometry(0.014, 8, 8);
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const pulse = new THREE.Mesh(pulseGeo, pulseMat);
    pulse.userData.isNonSolidHelper = true;
    pulse.visible = false;
    pulse.position.copy(curve.getPointAt(0.5));
    cablesG.add(pulse);
    cablePulseMeshes.push({ mesh: pulse, curve, offset: idx / 3 });
  });

  ctx.addAnimatedCallback?.((_dt, elapsedSec, speedMph, maxSpeed) => {
    const driveRatio = Math.min(1, speedMph / Math.max(1, maxSpeed));
    hm.copperMat.emissiveIntensity = driveRatio * 0.55;
    for (const p of cablePulseMeshes) {
      p.mesh.visible = driveRatio > 0.04;
      if (p.mesh.visible) {
        const t = (elapsedSec * (0.45 + driveRatio * 1.4) + p.offset) % 1;
        p.mesh.position.copy(p.curve.getPointAt(1 - t));
      }
    }
  });

  ctx.registerPart(
    cablesId,
    '3-Phase High-Voltage Cables',
    'Powertrain',
    'Three shielded heavy-gauge orange AC phase leads routing power directly from the chassis inverter into the stationary stator terminal block.',
    cablesG,
    [-0.04, 0, 0.16]
  );

  // ===========================================================================
  // LAYER 3: CROSSED-ROLLER SLEWING BEARING
  // ===========================================================================
  const bearingG = new THREE.Group();
  bearingG.position.set(rearCenter[0], rearCenter[1], rearCenter[2] + 0.068);

  const bInnerShape = new THREE.Shape();
  bInnerShape.absarc(0, 0, 0.204, 0, Math.PI * 2, false);
  const bInnerHole = new THREE.Path();
  bInnerHole.absarc(0, 0, 0.186, 0, Math.PI * 2, true);
  bInnerShape.holes.push(bInnerHole);
  const bInnerGeo = new THREE.ExtrudeGeometry(bInnerShape, {
    depth: 0.026,
    bevelEnabled: false,
    curveSegments,
  });
  bInnerGeo.translate(0, 0, -0.013);
  bearingG.add(new THREE.Mesh(bInnerGeo, m.steel));

  const bOuterShape = new THREE.Shape();
  bOuterShape.absarc(0, 0, 0.232, 0, Math.PI * 2, false);
  const bOuterHole = new THREE.Path();
  bOuterHole.absarc(0, 0, 0.216, 0, Math.PI * 2, true);
  bOuterShape.holes.push(bOuterHole);
  const bOuterGeo = new THREE.ExtrudeGeometry(bOuterShape, {
    depth: 0.026,
    bevelEnabled: false,
    curveSegments,
  });
  bOuterGeo.translate(0, 0, -0.013);
  bearingG.add(new THREE.Mesh(bOuterGeo, machinedAlumMat));

  const rollersSpinGroup = new THREE.Group();
  const rollerCount = 44;
  const rollerGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.014, 6);
  for (let i = 0; i < rollerCount; i++) {
    const angle = (i / rollerCount) * Math.PI * 2;
    const roller = new THREE.Mesh(rollerGeo, i % 2 === 0 ? machinedAlumMat : hm.bearingGoldMat);
    roller.position.set(Math.cos(angle) * 0.21, Math.sin(angle) * 0.21, 0);
    roller.rotation.z = angle;
    roller.rotation.x = i % 2 === 0 ? Math.PI / 4 : -Math.PI / 4;
    rollersSpinGroup.add(roller);
  }
  bearingG.add(rollersSpinGroup);
  ctx.addRearWheelSpin?.(rollersSpinGroup, 0.5);

  // Viton moisture barrier O-ring seals on slew-ring inner & outer race shoulders
  // Inboard seals sit at world z=0.0535 (r=0.201 >= 5.9 mm clear of clampPlate max r=0.194; r=0.2175 clears rotor flange >=0.220)
  // Outboard seals sit at world z=0.0825 (clearing bearing face 0.081, v10 slewCollar 0.188..0.231, and clampPlate 0.054 by >=27 mm)
  bearingG.add(
    createOringSealRing({
      radius: 0.201,
      tubeR: 0.0011,
      pos: [0, 0, -0.0145],
      axis: [0, 0, 1],
      name: `${prefix}_slew_oring_inner_inboard`,
    })
  );
  bearingG.add(
    createOringSealRing({
      radius: 0.2175,
      tubeR: 0.001,
      pos: [0, 0, -0.0145],
      axis: [0, 0, 1],
      name: `${prefix}_slew_oring_outer_inboard`,
    })
  );
  bearingG.add(
    createOringSealRing({
      radius: 0.1862,
      tubeR: 0.001,
      pos: [0, 0, 0.0145],
      axis: [0, 0, 1],
      name: `${prefix}_slew_oring_inner_outboard`,
    })
  );
  bearingG.add(
    createOringSealRing({
      radius: 0.2335,
      tubeR: 0.0012,
      pos: [0, 0, 0.0145],
      axis: [0, 0, 1],
      name: `${prefix}_slew_oring_outer_outboard`,
    })
  );

  registerLabelAnchor(ctx, {
    id: `${prefix}_bearing_rollers`,
    partId: bearingId,
    label: '44 Crossed Bearing Rollers',
    detail: 'RU-series thin-section slewing bearing supporting radial & axial thrust.',
    category: 'Drivetrain',
    targetObject: bearingG,
    localOffset: [0, 0.215, 0.014],
    leaderDir: [0.1, 0.8, 0.6],
  });

  ctx.registerPart(
    bearingId,
    'Crossed-Roller Slewing Bearing',
    'Drivetrain',
    'Precision RU-series thin-section crossed-roller bearing carrying vertical weight, cornering thrust, and braking torque simultaneously.',
    bearingG,
    [-0.14, 0, 0.26],
    {
      [rotorId]: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // ===========================================================================
  // LAYER 4: ROTATING ROTOR CARRIER + 48 NEODYMIUM ARC MAGNETS
  // ===========================================================================
  const rotorG = new THREE.Group();
  rotorG.position.set(rearCenter[0], rearCenter[1], rearCenter[2]);

  const rotorSpinGroup = new THREE.Group();
  rotorG.add(rotorSpinGroup);

  const rotorShape = new THREE.Shape();
  rotorShape.absarc(0, 0, 0.2455, 0, Math.PI * 2, false);
  const rotorHole = new THREE.Path();
  rotorHole.absarc(0, 0, 0.236, 0, Math.PI * 2, true);
  rotorShape.holes.push(rotorHole);
  const rotorGeo = new THREE.ExtrudeGeometry(rotorShape, {
    depth: 0.115,
    bevelEnabled: false,
    curveSegments,
  });
  rotorGeo.translate(0, 0, -0.0575);
  rotorSpinGroup.add(new THREE.Mesh(rotorGeo, m.steel));

  const flangeShape = new THREE.Shape();
  flangeShape.absarc(0, 0, 0.2455, 0, Math.PI * 2, false);
  const flangeHole = new THREE.Path();
  flangeHole.absarc(0, 0, 0.22, 0, Math.PI * 2, true);
  flangeShape.holes.push(flangeHole);
  const flangeGeo = new THREE.ExtrudeGeometry(flangeShape, {
    depth: 0.01,
    bevelEnabled: false,
    curveSegments,
  });
  flangeGeo.translate(0, 0, 0.054);
  rotorSpinGroup.add(new THREE.Mesh(flangeGeo, machinedAlumMat));

  const poleCount = 48;
  const magGeo = new THREE.BoxGeometry(0.012, 0.022, 0.098);
  for (let i = 0; i < poleCount; i++) {
    const angle = (i / poleCount) * Math.PI * 2;
    const mag = new THREE.Mesh(magGeo, i % 2 === 0 ? hm.magnetRedMat : hm.magnetBlueMat);
    mag.position.set(Math.cos(angle) * 0.2305, Math.sin(angle) * 0.2305, 0);
    mag.rotation.z = angle;
    rotorSpinGroup.add(mag);
  }

  const boltCount = 12;
  const boltGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.012, 6);
  boltGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < boltCount; i++) {
    const angle = (i / boltCount) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, machinedAlumMat);
    bolt.position.set(Math.cos(angle) * 0.239, Math.sin(angle) * 0.239, 0.065);
    rotorSpinGroup.add(bolt);
  }

  ctx.addRearWheelSpin?.(rotorSpinGroup, 1.0);

  registerLabelAnchor(ctx, {
    id: `${prefix}_rotor_magnets`,
    partId: rotorId,
    label: '48 Neodymium Arc Magnets',
    detail: 'Alternating N/S permanent magnet ring inside the rotating rotor carrier.',
    category: 'Powertrain',
    targetObject: rotorG,
    localOffset: [0, 0.235, 0.055],
    leaderDir: [0.2, 0.7, 0.7],
  });

  ctx.registerPart(
    rotorId,
    'Rotor Carrier & 48 Magnets',
    'Powertrain',
    'High-permeability back-iron rotor ring lined with 48 alternating N/S neodymium arc magnets at rim radius for 1,000 Nm direct-drive torque.',
    rotorG,
    [-0.14, 0, 0.56],
    {
      [rearWheelId]: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // ===========================================================================
  // LAYER 5: DETACHABLE OUTER RIM + 200mm FAT SPORT TIRE (rear_wheel)
  // ===========================================================================
  const rimTireG = new THREE.Group();
  rimTireG.position.set(rearCenter[0], rearCenter[1], rearCenter[2]);

  const rimTireSpinGroup = new THREE.Group();
  rimTireG.add(rimTireSpinGroup);

  const rimShape = new THREE.Shape();
  rimShape.absarc(0, 0, 0.262, 0, Math.PI * 2, false);
  const rimHole = new THREE.Path();
  rimHole.absarc(0, 0, 0.2485, 0, Math.PI * 2, true);
  rimShape.holes.push(rimHole);
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: 0.185,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.002,
    bevelSegments: 1,
    curveSegments,
  });
  rimGeo.translate(0, 0, -0.0925);

  const hublessClip = ctx.cutawayPlanes ?? (ctx.cutawayPlane ? [ctx.cutawayPlane] : []);
  const hublessQuarter = Boolean(ctx.cutawayPlanes && ctx.cutawayPlanes.length >= 2);
  const rimCutMat = hublessClip.length > 0 ? hm.hublessRimMat.clone() : hm.hublessRimMat;
  if (hublessClip.length > 0) {
    rimCutMat.clippingPlanes = hublessClip;
    rimCutMat.clipIntersection = hublessQuarter;
    rimCutMat.clipShadows = true;
    rimCutMat.side = THREE.DoubleSide;
  }
  const rimMesh = new THREE.Mesh(rimGeo, rimCutMat);
  rimMesh.castShadow = true;
  rimTireSpinGroup.add(rimMesh);

  if (showRimHalos) {
    [-0.095, 0.095].forEach((z) => {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.256, 0.0048, 6, curveSegments),
        hm.rimHaloMat
      );
      halo.position.z = z;
      rimTireSpinGroup.add(halo);
    });
  }

  const tirePoints = [
    new THREE.Vector2(0.258, -0.095),
    new THREE.Vector2(0.285, -0.118),
    new THREE.Vector2(0.318, -0.112),
    new THREE.Vector2(0.336, -0.065),
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.336, 0.065),
    new THREE.Vector2(0.318, 0.112),
    new THREE.Vector2(0.285, 0.118),
    new THREE.Vector2(0.258, 0.095),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePoints, curveSegments);
  tireGeo.rotateX(Math.PI / 2);
  const tireCutMat = hublessClip.length > 0 ? m.tireRubber.clone() : m.tireRubber;
  if (hublessClip.length > 0) {
    tireCutMat.clippingPlanes = hublessClip;
    tireCutMat.clipIntersection = hublessQuarter;
    tireCutMat.clipShadows = true;
    tireCutMat.side = THREE.DoubleSide;
  }
  const tireMesh = new THREE.Mesh(tireGeo, tireCutMat);
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  rimTireSpinGroup.add(tireMesh);

  if (enableStructuralRimBattery && ctx.structuralHubMode !== false) {
    attachHublessStructuralRimBattery(rimTireSpinGroup, ctx, {
      rimInnerR: 0.2465,
      rimOuterR: 0.262,
      halfWidth: 0.092,
      partId: rearWheelId,
    });
  }

  const treadCount = 28;
  const treadGeo = new THREE.BoxGeometry(0.011, 0.0035, 0.072);
  for (let i = 0; i < treadCount; i++) {
    const angle = (i / treadCount) * Math.PI * 2;
    const tread = new THREE.Mesh(treadGeo, m.matteBlack);
    tread.position.set(Math.cos(angle) * 0.3385, Math.sin(angle) * 0.3385, 0);
    tread.rotation.z = angle + Math.PI / 2;
    tread.rotation.y = i % 2 === 0 ? 0.22 : -0.22;
    rimTireSpinGroup.add(tread);
  }

  ctx.setRearWheelSpin(rimTireSpinGroup);

  registerLabelAnchor(ctx, {
    id: `${prefix}_rw_tire`,
    partId: rearWheelId,
    label: '200mm Hubless Sport Tire',
    detail: 'Low-profile 200mm rear tire with chevron center tread & orange rim halos.',
    category: 'Wheels',
    targetObject: rimTireSpinGroup,
    localOffset: [0, 0.335, 0],
    leaderDir: [-0.2, 0.9, 0.4],
  });

  ctx.registerPart(
    rearWheelId,
    'Hubless Rim & 200mm Donut Tire',
    'Wheels',
    'CNC detachable outer rim bolted laterally onto the rotor ring with a low-profile 200mm sport tire and luminous rim accents.',
    rimTireG,
    [-0.14, 0, 0.94],
    {
      [brakeDiscId]: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 0, -1] },
    }
  );

  // ===========================================================================
  // LAYER 6: PERIMETER WAVY BRAKE DISC (24-lobe ventilated + 12 bobbins)
  // ===========================================================================
  const brakeDiscG = new THREE.Group();
  brakeDiscG.position.set(rearCenter[0], rearCenter[1], rearCenter[2] - 0.082);

  const brakeDiscSpinGroup = new THREE.Group();
  brakeDiscG.add(brakeDiscSpinGroup);

  const waveShape = new THREE.Shape();
  const waveSegs = 96;
  const lobes = 24;
  for (let i = 0; i <= waveSegs; i++) {
    const a = (i / waveSegs) * Math.PI * 2;
    const rOuter = 0.238 + Math.sin(a * lobes) * 0.005;
    const x = Math.cos(a) * rOuter;
    const y = Math.sin(a) * rOuter;
    if (i === 0) waveShape.moveTo(x, y);
    else waveShape.lineTo(x, y);
  }
  const waveInner = new THREE.Path();
  for (let i = waveSegs; i >= 0; i--) {
    const a = (i / waveSegs) * Math.PI * 2;
    const rInner = 0.204 + Math.cos(a * lobes) * 0.004;
    const x = Math.cos(a) * rInner;
    const y = Math.sin(a) * rInner;
    if (i === waveSegs) waveInner.moveTo(x, y);
    else waveInner.lineTo(x, y);
  }
  waveShape.holes.push(waveInner);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const hole = new THREE.Path();
    hole.absarc(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.0055, 0, Math.PI * 2, true);
    waveShape.holes.push(hole);
  }

  const discGeo = new THREE.ExtrudeGeometry(waveShape, {
    depth: 0.006,
    bevelEnabled: false,
    curveSegments: 6,
  });
  discGeo.translate(0, 0, -0.003);
  brakeDiscSpinGroup.add(new THREE.Mesh(discGeo, m.steel));

  const bobbinGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.008, 8);
  bobbinGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 48;
    const bobbin = new THREE.Mesh(bobbinGeo, machinedAlumMat);
    bobbin.position.set(Math.cos(a) * 0.2405, Math.sin(a) * 0.2405, 0);
    brakeDiscSpinGroup.add(bobbin);
  }

  ctx.addRearWheelSpin?.(brakeDiscSpinGroup, 1.0);

  ctx.registerPart(
    brakeDiscId,
    'Perimeter Wavy Brake Disc',
    'Drivetrain',
    '24-lobe ventilated perimeter brake ring mounted on 12 floating bobbins along the inner rim lip for maximum braking leverage.',
    brakeDiscG,
    [-0.14, 0, -0.34]
  );

  // ===========================================================================
  // LAYER 7: STATIONARY INNER 4-PISTON HYDRAULIC CALIPER
  // ===========================================================================
  const caliperG = new THREE.Group();
  caliperG.position.set(rearCenter[0], rearCenter[1], rearCenter[2]);

  const rearCalPivot = new THREE.Group();
  rearCalPivot.position.set(-0.2, 0.086, -0.082);
  rearCalPivot.rotation.z = Math.atan2(0.086, -0.2);
  caliperG.add(rearCalPivot);

  const rearCheekGeo = new THREE.BoxGeometry(0.047, 0.07, 0.015);
  const rearPistonGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.004, 10);
  rearPistonGeo.rotateX(Math.PI / 2);
  const rearAccentGeo = new THREE.BoxGeometry(0.015, 0.044, 0.004);
  [-1, 1].forEach((sz) => {
    const cheek = new THREE.Mesh(rearCheekGeo, m.matteBlack);
    cheek.position.set(-0.0095, 0, sz * 0.011);
    cheek.castShadow = true;
    rearCalPivot.add(cheek);

    const accent = new THREE.Mesh(rearAccentGeo, m.orangeAccent);
    accent.position.set(-0.004, 0, sz * 0.0195);
    rearCalPivot.add(accent);

    [-0.017, 0.017].forEach((py) => {
      const piston = new THREE.Mesh(rearPistonGeo, machinedAlumMat);
      piston.position.set(-0.004, py, sz * 0.0195);
      rearCalPivot.add(piston);
    });
  });

  const rearBridge = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.064, 0.037), m.matteBlack);
  rearBridge.position.set(-0.0275, 0, 0);
  rearBridge.castShadow = true;
  rearCalPivot.add(rearBridge);

  caliperG.add(
    createTubeBetween([-0.156, 0.067, -0.058], [-0.172, 0.074, -0.08], 0.01, darkAlumMat, 10)
  );

  ctx.registerPart(
    caliperId,
    'Inner Hydraulic Brake Caliper',
    'Drivetrain',
    'Stationary radial-mount 4-piston hydraulic caliper anchored to the inner stator ring inside the open hubless cavity.',
    caliperG,
    [-0.14, 0, -0.18]
  );
}

export interface HublessSwingarmOptions {
  prefix: string;
  pivotX: number;
  pivotY: number;
  rearCenter: Vec3Tuple;
  shockTopWorld: Vec3Tuple;
  /** Optional extra mechanical fit rules */
  extraFits?: Record<string, { maxSocketOverlap: number; alignmentTolerance: number; slideAxis?: Vec3Tuple }>;
}

/**
 * Shared CNC-Milled Tapered Billet Hubless Swingarm + Adjustable Gold Piggyback Monoshock.
 * Reused directly across Hubless Moto (m09) and Hubless Velomobile 1P & 2P (v10).
 */
export function buildHublessSwingarmAndShock(
  ctx: BuildContext,
  hm: HublessMaterialSet,
  opts: HublessSwingarmOptions
): void {
  const { mat: m } = ctx;
  const { prefix, pivotX, pivotY, rearCenter, shockTopWorld, extraFits } = opts;
  const darkAlumMat = m.anodizedGunmetal;
  const machinedAlumMat = m.cncBillet;

  const swingId = `${prefix}_swingarm`;
  const shockId = `${prefix}_shocks`;
  const statorId = `${prefix}_stator`;
  const clampX = rearCenter[0] + 0.168;
  const shockLowX = pivotX - 0.065;
  const shockLowY = pivotY + 0.015;

  const swingG = new THREE.Group();

  const pivotShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.312, 12),
    darkAlumMat
  );
  pivotShaft.rotation.x = Math.PI / 2;
  pivotShaft.position.set(pivotX, pivotY, 0);
  swingG.add(pivotShaft);

  const armBeamShape = new THREE.Shape();
  armBeamShape.moveTo(pivotX, pivotY - 0.03);
  armBeamShape.lineTo(clampX - 0.018, rearCenter[1] - 0.025);
  armBeamShape.lineTo(clampX - 0.018, rearCenter[1] + 0.025);
  armBeamShape.lineTo(pivotX, pivotY + 0.035);
  armBeamShape.closePath();

  // Slimmed 20mm billet beam centered at z = ±0.148 (inner face ±0.138 => 20mm tire clearance!)
  const armBeamGeo = new THREE.ExtrudeGeometry(armBeamShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.0035,
    bevelSize: 0.0035,
    bevelSegments: 1,
  });

  const midArmX = (pivotX + clampX) * 0.5;
  const midArmY = (pivotY + rearCenter[1]) * 0.5;
  const armSpan = Math.max(0.18, Math.abs(pivotX - clampX));
  const halfInlay = Math.min(0.125, armSpan * 0.36);

  // Exact top-face geometry for swingarm routing grommets (beam bevel = 0.0035)
  const beamEndX = clampX - 0.018;
  const beamTopStartY = pivotY + 0.035 + 0.0035;
  const beamTopEndY = rearCenter[1] + 0.025 + 0.0035;
  const beamDx = beamEndX - pivotX;
  const beamDy = beamTopEndY - beamTopStartY;
  const beamLen = Math.hypot(beamDx, beamDy);
  // Outward +Y normal (beamDx < 0, so [beamDy, -beamDx] points strictly upward)
  const beamTopNormal: Vec3Tuple = [beamDy / beamLen, -beamDx / beamLen, 0];
  const beamTopTangent: Vec3Tuple = [-beamDx / beamLen, -beamDy / beamLen, 0];

  [-0.148, 0.148].forEach((z) => {
    const beam = new THREE.Mesh(armBeamGeo, darkAlumMat);
    beam.position.z = z - 0.01;
    beam.castShadow = true;
    swingG.add(beam);

    const inlay = createTrussPlateWithCutouts(
      [
        [-halfInlay, -0.016],
        [halfInlay, -0.016],
        [halfInlay * 0.96, 0.016],
        [-halfInlay * 0.96, 0.016],
      ],
      [
        [
          [-halfInlay * 0.68, -0.007],
          [-halfInlay * 0.12, -0.007],
          [-halfInlay * 0.12, 0.007],
          [-halfInlay * 0.68, 0.007],
        ],
        [
          [halfInlay * 0.12, -0.007],
          [halfInlay * 0.68, -0.007],
          [halfInlay * 0.68, 0.007],
          [halfInlay * 0.12, 0.007],
        ],
      ],
      0.006,
      m.carbonTwill
    );
    scaleGeometryUvs(inlay.geometry, 5.5, 5.5);
    inlay.position.set(midArmX, midArmY + 0.002, z > 0 ? z + 0.012 : z - 0.012);
    swingG.add(inlay);

    const outDir = z > 0 ? 1 : -1;
    const sideTag = z > 0 ? 'hv' : 'brake';

    // Dual-bore PTFE-sleeved internal routing grommets where 3-phase HV loom (+Z) & rear brake line (-Z) enter/exit
    ([0.18, 0.8] as const).forEach((t, gIdx) => {
      const gx = pivotX + beamDx * t;
      const gy = beamTopStartY + beamDy * t;
      swingG.add(
        createInternalRoutingGrommet({
          pos: [gx, gy, z],
          normal: beamTopNormal,
          tangent: beamTopTangent,
          boreCount: 2,
          withSleeve: true,
          label: `${prefix}_swingarm_${sideTag}_grommet_${gIdx === 0 ? 'entry' : 'exit'}`,
        })
      );
    });

    // Standardized M6 truss inlay retention bolts with DIN 125 stainless washers
    [midArmX - halfInlay * 0.85, midArmX + halfInlay * 0.85].forEach((bx, bIdx) => {
      swingG.add(
        createStandardFastenerBolt({
          size: 'M6',
          pos: [bx, midArmY + 0.002, z + outDir * 0.015],
          axis: [0, 0, outDir],
          lengthMm: 16,
          withWasher: true,
          name: `${prefix}_swingarm_inlay_m6_${sideTag}_${bIdx}`,
        })
      );
    });

    // Standardized M8 billet swingarm pivot endcap bolt (washerR=0.008 clears pivBrg bore r=0.016/0.022)
    swingG.add(
      createStandardFastenerBolt({
        size: 'M8',
        pos: [pivotX, pivotY, z + outDir * 0.014],
        axis: [0, 0, outDir],
        lengthMm: 28,
        withWasher: true,
        name: `${prefix}_swingarm_pivot_m8_${sideTag}`,
      })
    );

    // Offset +Z clampPlate inward to z=0.047 (spans 0.040..0.054) clearing bearing race (0.055..0.081) by >=1.0mm
    const zIn = z > 0 ? 0.047 : -0.062;
    swingG.add(createTubeBetween([clampX, rearCenter[1], z], [clampX, rearCenter[1], zIn], 0.016, darkAlumMat, 12));
    const clampPlate = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.056, 0.014), machinedAlumMat);
    clampPlate.position.set(clampX, rearCenter[1], zIn);
    swingG.add(clampPlate);

    // Standardized M6 stator-clamp thru-bolts with stainless washers
    ([0.018, -0.018] as const).forEach((dy, cIdx) => {
      swingG.add(
        createStandardFastenerBolt({
          size: 'M6',
          pos: [clampX, rearCenter[1] + dy, zIn + outDir * 0.007],
          axis: [0, 0, outDir],
          lengthMm: 22,
          withWasher: true,
          name: `${prefix}_stator_clamp_m6_${sideTag}_${cIdx}`,
        })
      );
    });
  });

  // Cross-bridge & clevis ears tying monoshock solidly into twin swingarm beams
  swingG.add(createTubeBetween([shockLowX, pivotY, -0.148], [shockLowX, pivotY, 0.148], 0.016, m.matteBlack, 10));
  const shockLowerClevis = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.042, 0.065), darkAlumMat);
  shockLowerClevis.position.set(shockLowX, shockLowY, 0);
  swingG.add(shockLowerClevis);

  ctx.registerPart(
    swingId,
    'Tapered Billet Donut Swingarm',
    'Chassis',
    'CNC-milled tapered aluminum twin-arm swingarm with carbon truss inlays clearing the 200mm rear tire and clamping solidly onto the stationary donut stator.',
    swingG,
    [-0.24, -0.08, 0],
    {
      [statorId]: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      [shockId]: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06 },
      ...(extraFits ?? {}),
    }
  );

  const shockG = new THREE.Group();
  shockG.add(createCoilShock(shockTopWorld, [shockLowX, shockLowY, 0], hm.anodizedGold, m, true));

  // Monoshock eyelet Viton moisture seals + standardized M8 thru-bolts with stainless washers & DIN 985 Nyloc nuts
  const shockVecX = shockLowX - shockTopWorld[0];
  const shockVecY = shockLowY - shockTopWorld[1];
  const upperEye: Vec3Tuple = [
    shockTopWorld[0] + shockVecX * 0.02,
    shockTopWorld[1] + shockVecY * 0.02,
    0,
  ];
  const lowerEye: Vec3Tuple = [
    shockLowX - shockVecX * 0.02,
    shockLowY - shockVecY * 0.02,
    0,
  ];
  const upperClevisHalfZ = prefix === 'm09' ? 0.036 : 0.031;
  const lowerClevisHalfZ = 0.0325;

  const shockEyeConfigs: Array<{ tag: string; pos: Vec3Tuple; halfZ: number }> = [
    { tag: 'upper', pos: upperEye, halfZ: upperClevisHalfZ },
    { tag: 'lower', pos: lowerEye, halfZ: lowerClevisHalfZ },
  ];
  shockEyeConfigs.forEach(({ tag, pos, halfZ }) => {
    shockG.add(
      createOringSealRing({
        radius: 0.0102,
        tubeR: 0.0011,
        pos: [pos[0], pos[1], 0.0134],
        axis: [0, 0, 1],
        name: `${prefix}_shock_eye_oring_${tag}`,
      })
    );
    // Seat M8 bolt head + washer 0.6 mm proud of +halfZ and DIN 985 Nyloc nut flange 0.7 mm proud of -halfZ
    const thruLengthMm = Math.round((2 * halfZ + 0.0089) * 1000);
    shockG.add(
      createStandardFastenerBolt({
        size: 'M8',
        pos: [pos[0], pos[1], halfZ],
        axis: [0, 0, 1],
        lengthMm: thruLengthMm,
        withWasher: true,
        withNylocNut: true,
        name: `${prefix}_shock_eye_m8_${tag}`,
      })
    );
  });

  ctx.registerPart(
    shockId,
    'Adjustable Piggyback Monoshock',
    'Suspension',
    'Adjustable rear coil-over monoshock with anodized gold piggyback gas reservoir bridging the frame bulkhead and billet donut swingarm.',
    shockG,
    [-0.14, 0.18, 0.28]
  );
}

export interface HublessFloorBatteryOptions {
  /** Center X, bottom Y, length X, height Y, width Z */
  centerX: number;
  bottomY: number;
  lengthX: number;
  heightY: number;
  widthZ: number;
  finCount?: number;
}

/**
 * Shared High-Density 400V Finned Horizontal Floor Battery Pack Module.
 * Mounted low in the belly cradle on Hubless Moto (freeing the upper frame as a hollow cargo core!)
 * and mounted flat in the floor keel on Hubless Velomobile (1P 20.4 kWh / 2P 24.8 kWh).
 */
export function buildHublessFloorBatteryMesh(
  m: StudioMaterialLibrary,
  hm: HublessMaterialSet,
  opts: HublessFloorBatteryOptions
): THREE.Group {
  const { centerX, bottomY, lengthX, heightY, widthZ, finCount = 14 } = opts;
  const g = new THREE.Group();
  const cy = bottomY + heightY * 0.5;

  // Main CNC-finned extruded thermal alloy case
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(lengthX, heightY, widthZ),
    m.anodizedGunmetal
  );
  body.position.set(centerX, cy, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Lower mounting rails seated flush at bottomY (recessed inside battery width)
  [-widthZ * 0.42, widthZ * 0.42].forEach((z) => {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(lengthX - 0.01, 0.012, 0.018),
      m.anodizedGunmetal
    );
    rail.position.set(centerX, bottomY + 0.006, z);
    g.add(rail);
  });

  // Recessed anodized gunmetal horizontal aero louver ribs with subtle machined bevel trim
  const louverCount = Math.max(3, Math.min(5, Math.round(heightY / 0.026)));
  [-1, 1].forEach((side) => {
    for (let i = 0; i < louverCount; i++) {
      const ly = bottomY + heightY * (0.2 + (i / Math.max(1, louverCount - 1)) * 0.6);
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(lengthX * 0.9, 0.0075, 0.0055),
        m.matteBlack
      );
      rib.position.set(centerX, ly, side * (widthZ * 0.5 + 0.001));
      g.add(rib);
    }
    // Subtle dark-anodized longitudinal perimeter bezel frame
    const edgeTrim = new THREE.Mesh(
      new THREE.BoxGeometry(lengthX * 0.94, 0.0045, 0.006),
      m.cncBillet
    );
    edgeTrim.position.set(centerX, bottomY + heightY * 0.9, side * (widthZ * 0.5 + 0.0015));
    g.add(edgeTrim);
    // Keep finCount parameter referenced cleanly as subtle vertical internal thermal dividers
    const ventSlots = Math.max(4, Math.min(8, Math.round(finCount * 0.5)));
    for (let i = 0; i < ventSlots; i++) {
      const fx = centerX - lengthX * 0.4 + (i / Math.max(1, ventSlots - 1)) * lengthX * 0.8;
      const divider = new THREE.Mesh(
        new THREE.BoxGeometry(0.005, heightY * 0.56, 0.004),
        m.anodizedGunmetal
      );
      divider.position.set(fx, cy, side * (widthZ * 0.5 + 0.0015));
      g.add(divider);
    }
    const bus = new THREE.Mesh(
      new THREE.BoxGeometry(lengthX * 0.86, 0.012, 0.014),
      hm.orangeCableMat
    );
    bus.position.set(centerX, bottomY + heightY + 0.006, side * (widthZ * 0.34));
    g.add(bus);
  });

  // Top smart 400V BMS controller plate, orange HV disconnect plug & glowing LED SOC bar
  const bms = new THREE.Mesh(
    new THREE.BoxGeometry(lengthX * 0.42, 0.016, widthZ * 0.54),
    m.matteBlack
  );
  bms.position.set(centerX, bottomY + heightY + 0.008, 0);
  g.add(bms);

  const hvPlug = new THREE.Mesh(
    new THREE.BoxGeometry(0.056, 0.016, 0.064),
    hm.orangeCableMat
  );
  hvPlug.position.set(centerX + lengthX * 0.28, bottomY + heightY + 0.01, 0);
  g.add(hvPlug);

  const socLed = new THREE.Mesh(
    new THREE.BoxGeometry(lengthX * 0.22, 0.005, 0.022),
    m.rgbLightStrip
  );
  socLed.position.set(centerX - lengthX * 0.06, bottomY + heightY + 0.018, 0);
  g.add(socLed);

  // Continuous matte Viton lid-perimeter moisture seal O-ring + circular BMS & HV port O-ring barriers
  const lidY = bottomY + heightY + 0.0018;
  const gxHalf = lengthX * 0.485;
  const gzHalf = widthZ * 0.485;
  const cr = 0.012;
  const gasketPts: THREE.Vector3[] = [];
  const corners: Array<[number, number, number]> = [
    [centerX + gxHalf - cr, gzHalf - cr, 0],
    [centerX - gxHalf + cr, gzHalf - cr, Math.PI * 0.5],
    [centerX - gxHalf + cr, -gzHalf + cr, Math.PI],
    [centerX + gxHalf - cr, -gzHalf + cr, Math.PI * 1.5],
  ];
  corners.forEach(([cx, cz, startA]) => {
    for (let s = 0; s <= 3; s++) {
      const a = startA + (s / 3) * (Math.PI * 0.5);
      gasketPts.push(new THREE.Vector3(cx + Math.cos(a) * cr, lidY, cz + Math.sin(a) * cr));
    }
  });
  const gasketCurve = new THREE.CatmullRomCurve3(gasketPts, true, 'catmullrom', 0.15);
  const gasketGeo = new THREE.TubeGeometry(gasketCurve, 24, 0.0018, 5, true);
  const gasketMat = new THREE.MeshStandardMaterial({
    color: 0x14171c,
    metalness: 0.03,
    roughness: 0.9,
  });
  const lidPerimeterSeal = new THREE.Mesh(gasketGeo, gasketMat);
  lidPerimeterSeal.name = 'hubless_battery_lid_perimeter_viton_oring';
  lidPerimeterSeal.userData.budgetTier = 'background';
  lidPerimeterSeal.userData.isNonSolidHelper = true;
  g.add(lidPerimeterSeal);

  // Circular Viton O-ring seals around BMS service breather port & top HV disconnect interface
  g.add(
    createOringSealRing({
      radius: 0.019,
      tubeR: 0.0014,
      pos: [centerX - lengthX * 0.14, bottomY + heightY + 0.0172, 0],
      axis: [0, 1, 0],
      name: 'hubless_battery_bms_port_oring',
    })
  );
  g.add(
    createOringSealRing({
      radius: 0.016,
      tubeR: 0.0013,
      pos: [centerX + lengthX * 0.28, bottomY + heightY + 0.019, 0],
      axis: [0, 1, 0],
      name: 'hubless_battery_hv_port_oring',
    })
  );

  return g;
}
