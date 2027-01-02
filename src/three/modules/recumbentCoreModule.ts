import * as THREE from 'three';
import {
  buildSprocketGeometry,
  createCableHarness,
  createChamferedEnclosure,
  createCurvedTube,
  createFatWheel,
  createFenderArc,
  createHardwareFasteners,
  createHydraulicCaliper,
  createTrussPlateWithCutouts,
  createTubeBetween,
  registerLabelAnchor,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import {
  createFrictionBrakePadPair,
  createGreaseFilmCollar,
  createPrecisionBallBearing,
  createSweptRotorBurnishOverlay,
} from './bearingAndTribology';
import {
  createInternalRoutingGrommet,
  createOringSealRing,
  createStandardFastenerBolt,
  createTubeInternalSleeveCollar,
} from './tubeRoutingAndHardware';
import {
  buildHublessDonutWheelAssembly,
  buildHublessFloorBatteryMesh,
  buildHublessSwingarmAndShock,
  createHublessMaterials,
} from './hublessModules';
import type { MechanicalFitRule } from '../../types/studio';

export const RECUMBENT_SHARED_DATUMS = {
  frontX: 0.36,
  frontY: 0.26,
  trackHalf: 0.445,
  kingpinHalf: 0.345,
  rearDropHalf: 0.108,
  couplerX: -0.22,
  couplerY: 0.285,
  tandemStretchM: 0.62,
  rearAxle1P: [-0.78, 0.33, 0] as Vec3Tuple,
  rearAxle2P: [-1.4, 0.33, 0] as Vec3Tuple,
  frontWheelOuterR: 0.26,
  rearWheelOuterR: 0.33,
  crankCenter: [0.56, 0.38, 0] as Vec3Tuple,
  crankRadius: 0.1395,
  boomSlope: 0.375,
  chainZ: 0.068,
} as const;

export interface RecumbentFairingHardpoint {
  id:
    | 'front_crossbeam_left'
    | 'front_crossbeam_right'
    | 'mid_coupler_left'
    | 'mid_coupler_right'
    | 'rear_seatstay_left'
    | 'rear_seatstay_right';
  label: string;
  zone: 'front_crossbeam' | 'mid_coupler' | 'rear_seatstay';
  side: 1 | -1;
  /** Exact bolt-on fairing pad datum [x, y, z] in world meters */
  pos: Vec3Tuple;
  /** Corresponding welded chassis boss anchor [x, y, z] on the shared Recumbent frame */
  frameAnchor: Vec3Tuple;
  /** Outward bolt normal */
  normal: Vec3Tuple;
}

/**
 * Computes the 6 exact chassis bolt-on hardpoints (2 forward crossbeam pylons,
 * 2 mid-coupler outriggers, 2 rear seatstay brackets) parameterized by 1P/2P stretch.
 */
export function getRecumbentFairingHardpoints(stretch = 0): RecumbentFairingHardpoint[] {
  const sx = -stretch;
  return [
    {
      id: 'front_crossbeam_left',
      label: 'Forward Crossbeam Pylon (+Z)',
      zone: 'front_crossbeam',
      side: 1,
      pos: [0.308, 0.245, 0.195],
      frameAnchor: [0.308, 0.285, 0.175],
      normal: [0, 0, 1],
    },
    {
      id: 'front_crossbeam_right',
      label: 'Forward Crossbeam Pylon (-Z)',
      zone: 'front_crossbeam',
      side: -1,
      pos: [0.308, 0.245, -0.195],
      frameAnchor: [0.308, 0.285, -0.175],
      normal: [0, 0, -1],
    },
    {
      id: 'mid_coupler_left',
      label: 'Mid-Coupler Outrigger (+Z)',
      zone: 'mid_coupler',
      side: 1,
      pos: [-0.22, 0.205, 0.245],
      frameAnchor: [-0.22, 0.285, 0.032],
      normal: [0, 0, 1],
    },
    {
      id: 'mid_coupler_right',
      label: 'Mid-Coupler Outrigger (-Z)',
      zone: 'mid_coupler',
      side: -1,
      pos: [-0.22, 0.205, -0.245],
      frameAnchor: [-0.22, 0.285, -0.032],
      normal: [0, 0, -1],
    },
    {
      id: 'rear_seatstay_left',
      label: 'Rear Seatstay Fairing Bracket (+Z)',
      zone: 'rear_seatstay',
      side: 1,
      pos: [-0.46 + sx, 0.575, 0.175],
      frameAnchor: [-0.42 + sx, 0.56, 0.055],
      normal: [0, 0, 1],
    },
    {
      id: 'rear_seatstay_right',
      label: 'Rear Seatstay Fairing Bracket (-Z)',
      zone: 'rear_seatstay',
      side: -1,
      pos: [-0.46 + sx, 0.575, -0.175],
      frameAnchor: [-0.42 + sx, 0.56, -0.055],
      normal: [0, 0, -1],
    },
  ];
}

/** Authoritative 1P solo 6-point fairing bolt-on hardpoints shared with Model Y & mold/shell tooling */
export const RECUMBENT_FAIRING_HARDPOINTS: readonly RecumbentFairingHardpoint[] =
  getRecumbentFairingHardpoints(0);

/**
 * Standardized rear luggage rack bolt-boss pair (y = 0.48 m, z = ±0.105 m) shared across
 * spoked & 400V hubless rear bulkheads so Touring modular luggage subframes bolt directly on.
 */
export function getRecumbentRearRackHardpoints(stretch = 0): [Vec3Tuple, Vec3Tuple] {
  const sx = -stretch;
  return [
    [-0.44 + sx, 0.48, 0.105],
    [-0.44 + sx, 0.48, -0.105],
  ];
}

export type RecumbentRearDrivetrainMode = 'spoked_classic' | 'spoked_ebike' | 'hubless_400v';

export interface RecumbentCoreOptions {
  prefix: 'm08' | 'my14' | 'v10';
  chassisMat: THREE.Material;
  couplerAccentMat?: THREE.Material;
  electricRearHub: boolean;
  /** Unified rear drivetrain architecture (defaults from `electricRearHub` when omitted) */
  rearDrivetrainMode?: RecumbentRearDrivetrainMode;
  structuralBatteryHub?: boolean;
  /** Side-stick cockpit half-width Z (0.268 open trike; 0.215 enclosed Model Y / Velomobile) */
  narrowCockpitZ?: number;
  stickBaseX?: number;
  stickGripX?: number;
  stickGripY?: number;
  /** When true (enclosed canopy), mount shared seat rails in lower aero-recline pin setting */
  aeroRecline?: boolean;
  /** When true, bolt full CNC fairing hardpoint outriggers onto the 6 shared frame bosses */
  includeFairingPylons?: boolean;
  /** When true, mount steerable satin-carbon aero wheel-pant mudguards on the 20" front wheels */
  aeroWheelPants?: boolean;
  /** When true, snap lightweight domed carbon aero disc covers onto both outer 20" front wheels */
  aeroWheelCovers?: boolean;
  /** When true, retain standardized seat mounting rails + clevises on frame and skip default mesh cushions */
  hideDefaultSeats?: boolean;
  /** When true, omit any rear fender arc (e.g. streamliner enclosed tail or hubless_400v rear) */
  hideRearFender?: boolean;
  /** When true, omit front wheel-pant fenders (e.g. streamliner skirted wheel wells) */
  hideFrontFenders?: boolean;
  /** When true (default in hubless_400v mode), mount shared 400V finned floor battery pack below spine */
  includeHublessFloorBattery?: boolean;
  /** Optional subtle side decals on the front spine (true for open rtrike_08) */
  includeFrameDecals?: boolean;
  framePartName?: string;
  framePartDesc?: string;
  extraFrameFits?: Record<string, MechanicalFitRule>;
}

export interface RecumbentCoreResult {
  stretch: number;
  isTwoSeater: boolean;
  rearDrivetrainMode: RecumbentRearDrivetrainMode;
  rearAxle: Vec3Tuple;
  hardpoints: RecumbentFairingHardpoint[];
  rearRackBosses: [Vec3Tuple, Vec3Tuple];
  pilotHeadrestTop: Vec3Tuple;
  stokerHeadrestTop?: Vec3Tuple;
}

interface ChainPulleySpec {
  cx: number;
  cy: number;
  r: number;
  /** -1 = CW wrap (chain rides over/outside), +1 = CCW wrap (chain deflects under/inside) */
  dir: 1 | -1;
  spinMesh?: THREE.Object3D;
}

interface ChainArcSeg {
  type: 'arc';
  cx: number;
  cy: number;
  r: number;
  a0: number;
  sweep: number;
  s0: number;
  len: number;
}

interface ChainLineSeg {
  type: 'line';
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  angle: number;
  s0: number;
  len: number;
}

type ChainPathSeg = ChainArcSeg | ChainLineSeg;

/**
 * Exact multi-pulley tangent ISO 606 (12.70 mm pitch) closed-loop roller chain
 * for 1P dual-idler & 2P triple-idler under-seat recumbent drivetrains. Every straight
 * run is solved analytically tangent to both adjacent pitch circles with zero CatmullRom drift.
 */
function createRecumbentMultiIdlerChainLoop(
  pulleys: ChainPulleySpec[],
  z: number,
  plateMat: THREE.Material,
  rollerMat: THREE.Material,
  rearWheelRadius: number,
  isTwoSeater: boolean,
  animatedCtx?: BuildContext
): THREE.Group {
  const g = new THREE.Group();
  const n = pulleys.length;
  const isoPitch = 0.0127;
  const twoPi = Math.PI * 2;

  const tanAngles: number[] = [];
  const pOut: Array<[number, number]> = [];
  const pIn: Array<[number, number]> = [];

  for (let i = 0; i < n; i++) {
    const a = pulleys[i];
    const b = pulleys[(i + 1) % n];
    const dx = b.cx - a.cx;
    const dy = b.cy - a.cy;
    const dist = Math.hypot(dx, dy);
    const phi = Math.atan2(dy, dx);
    const sinArg = Math.max(
      -0.98,
      Math.min(0.98, (a.dir * a.r - b.dir * b.r) / Math.max(1e-5, dist))
    );
    const alpha = phi + Math.asin(sinArg);
    tanAngles.push(alpha);

    const nA = alpha - a.dir * (Math.PI * 0.5);
    const nB = alpha - b.dir * (Math.PI * 0.5);
    pOut.push([a.cx + Math.cos(nA) * a.r, a.cy + Math.sin(nA) * a.r]);
    pIn.push([b.cx + Math.cos(nB) * b.r, b.cy + Math.sin(nB) * b.r]);
  }

  const segments: ChainPathSeg[] = [];
  let totalLen = 0;
  for (let i = 0; i < n; i++) {
    const p = pulleys[i];
    const prevIdx = (i - 1 + n) % n;
    const aIn = tanAngles[prevIdx] - p.dir * (Math.PI * 0.5);
    const aOut = tanAngles[i] - p.dir * (Math.PI * 0.5);
    let sweep: number;
    if (p.dir === 1) {
      sweep = (((aOut - aIn) % twoPi) + twoPi) % twoPi;
    } else {
      sweep = -((((aIn - aOut) % twoPi) + twoPi) % twoPi);
    }
    const arcLen = p.r * Math.abs(sweep);
    if (arcLen > 1e-5) {
      segments.push({
        type: 'arc',
        cx: p.cx,
        cy: p.cy,
        r: p.r,
        a0: aIn,
        sweep,
        s0: totalLen,
        len: arcLen,
      });
      totalLen += arcLen;
    }

    const [x0, y0] = pOut[i];
    const [x1, y1] = pIn[i];
    const lineLen = Math.hypot(x1 - x0, y1 - y0);
    if (lineLen > 1e-5) {
      segments.push({
        type: 'line',
        x0,
        y0,
        x1,
        y1,
        angle: tanAngles[i],
        s0: totalLen,
        len: lineLen,
      });
      totalLen += lineLen;
    }
  }

  const sampleAt = (sRaw: number, out: { x: number; y: number; angle: number }) => {
    const s = ((sRaw % totalLen) + totalLen) % totalLen;
    let seg = segments[segments.length - 1];
    for (let k = 0; k < segments.length; k++) {
      if (s <= segments[k].s0 + segments[k].len) {
        seg = segments[k];
        break;
      }
    }
    const f = Math.max(0, Math.min(1, (s - seg.s0) / Math.max(1e-6, seg.len)));
    if (seg.type === 'arc') {
      const a = seg.a0 + seg.sweep * f;
      out.x = seg.cx + Math.cos(a) * seg.r;
      out.y = seg.cy + Math.sin(a) * seg.r;
      out.angle = a + (seg.sweep >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
    } else {
      out.x = seg.x0 + (seg.x1 - seg.x0) * f;
      out.y = seg.y0 + (seg.y1 - seg.y0) * f;
      out.angle = seg.angle;
    }
  };

  const corePts: THREE.Vector3[] = [];
  const tmpSample = { x: 0, y: 0, angle: 0 };
  for (const seg of segments) {
    if (seg.type === 'arc') {
      const steps = Math.max(3, Math.ceil((Math.abs(seg.sweep) * 14) / Math.PI));
      for (let k = 0; k < steps; k++) {
        const a = seg.a0 + seg.sweep * (k / steps);
        corePts.push(new THREE.Vector3(seg.cx + Math.cos(a) * seg.r, seg.cy + Math.sin(a) * seg.r, z));
      }
    } else {
      const steps = Math.max(2, Math.ceil(seg.len / 0.16));
      for (let k = 0; k < steps; k++) {
        const f = k / steps;
        corePts.push(
          new THREE.Vector3(seg.x0 + (seg.x1 - seg.x0) * f, seg.y0 + (seg.y1 - seg.y0) * f, z)
        );
      }
    }
  }
  const coreCurve = new THREE.CatmullRomCurve3(corePts, true, 'chordal', 0.05);
  const coreTube = new THREE.Mesh(
    new THREE.TubeGeometry(coreCurve, isTwoSeater ? 56 : 42, 0.0022, 4, true),
    plateMat
  );
  coreTube.castShadow = true;
  g.add(coreTube);

  const maxLinks = isTwoSeater ? 304 : 228;
  const linkCount = Math.max(48, Math.min(maxLinks, 2 * Math.round(totalLen / (2 * isoPitch))));
  const linkPlateMat = rollerMat.clone();
  linkPlateMat.side = THREE.DoubleSide;
  const plateGeo = new THREE.PlaneGeometry(isoPitch * 0.94, 0.0098);
  const plateInst = new THREE.InstancedMesh(plateGeo, linkPlateMat, linkCount * 2);
  plateInst.userData.isNonSolidHelper = true;

  const rollerGeo = new THREE.CylinderGeometry(0.00388, 0.00388, 0.0038, 4, 1, true);
  rollerGeo.rotateX(Math.PI / 2);
  const rollerInst = new THREE.InstancedMesh(rollerGeo, plateMat, linkCount);
  rollerInst.userData.isNonSolidHelper = true;

  const dummy = new THREE.Object3D();

  const updateChainLinks = (phaseS: number) => {
    let pIdx = 0;
    for (let i = 0; i < linkCount; i++) {
      const s = (i / linkCount) * totalLen + phaseS;
      sampleAt(s, tmpSample);
      const zOffset = i % 2 === 0 ? 0.0028 : 0.0041;

      dummy.position.set(tmpSample.x, tmpSample.y, z);
      dummy.rotation.set(0, 0, tmpSample.angle);
      dummy.updateMatrix();
      rollerInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tmpSample.x, tmpSample.y, z + zOffset);
      dummy.updateMatrix();
      plateInst.setMatrixAt(pIdx++, dummy.matrix);

      dummy.position.set(tmpSample.x, tmpSample.y, z - zOffset);
      dummy.updateMatrix();
      plateInst.setMatrixAt(pIdx++, dummy.matrix);
    }
    plateInst.instanceMatrix.needsUpdate = true;
    rollerInst.instanceMatrix.needsUpdate = true;
  };

  updateChainLinks(0);
  plateInst.computeBoundingSphere();
  rollerInst.computeBoundingSphere();
  g.add(plateInst, rollerInst);

  if (animatedCtx?.addAnimatedCallback) {
    let chainPhaseS = 0;
    animatedCtx.addAnimatedCallback((dt, _elapsed, speedMph) => {
      if (speedMph <= 0.05) return;
      const wheelDeltaRad = -speedMph * 0.51 * dt;
      const linearTravel = -wheelDeltaRad * rearWheelRadius;
      chainPhaseS = (chainPhaseS + linearTravel) % totalLen;
      updateChainLinks(chainPhaseS);
      for (const p of pulleys) {
        if (p.spinMesh) {
          p.spinMesh.rotation.z += p.dir * (linearTravel / p.r);
        }
      }
    });
  }

  return g;
}

/**
 * Shared reclined breathable mesh recumbent bucket seat unit (supports upright touring
 * pin setting on open `rtrike_08` AND lower aero-recline pin setting on enclosed `model_y_14`,
 * reused identically for both 1P pilot and 2P inline tandem stoker!).
 */
function buildRecumbentMeshBucketSeatUnit(
  seatG: THREE.Group,
  m: BuildContext['mat'],
  cfg: {
    dx: number;
    dy: number;
    spineY: number;
    rearAnchorX: number;
    rearAnchorY: number;
    rearAnchorZ: number;
    aeroRecline: boolean;
  }
): Vec3Tuple {
  const { dx, dy, spineY, rearAnchorX, rearAnchorY, rearAnchorZ, aeroRecline } = cfg;

  // Seat geometry in upright touring vs aero-recline pin setting (shared bucket hull)
  const panPos: [number, number] = aeroRecline ? [-0.05 + dx, 0.305 + dy] : [-0.08 + dx, 0.308 + dy];
  const panRotZ = aeroRecline ? -0.14 : -0.1;
  const lumbarPos: [number, number] = aeroRecline ? [-0.185 + dx, 0.33 + dy] : [-0.215 + dx, 0.335 + dy];
  const backPos: [number, number] = aeroRecline ? [-0.365 + dx, 0.48 + dy] : [-0.36 + dx, 0.56 + dy];
  const backRotZ = aeroRecline ? 0.92 : 0.52;
  const headPos: [number, number] = aeroRecline ? [-0.55 + dx, 0.625 + dy] : [-0.485 + dx, 0.785 + dy];
  const railFront: [number, number] = aeroRecline ? [0.08 + dx, 0.312 + dy] : [0.06 + dx, 0.31 + dy];
  const railMid: [number, number] = aeroRecline ? [-0.12 + dx, 0.292 + dy] : [-0.14 + dx, 0.29 + dy];
  const railHip: [number, number] = aeroRecline ? [-0.24 + dx, 0.35 + dy] : [-0.26 + dx, 0.36 + dy];
  const railTop: [number, number] = aeroRecline ? [-0.545 + dx, 0.62 + dy] : [-0.48 + dx, 0.78 + dy];
  const strutAttach: [number, number] = aeroRecline ? [-0.41 + dx, 0.515 + dy] : [-0.39 + dx, 0.6 + dy];

  // Tubular aluminum side seat rails anchored cleanly to main spine & rear support bridge
  [-0.132, 0.132].forEach((z) => {
    seatG.add(
      createCurvedTube(
        [
          [railFront[0], railFront[1], z],
          [railMid[0], railMid[1], z],
          [railHip[0], railHip[1], z],
          [railTop[0], railTop[1], z * 0.88],
        ],
        0.01,
        m.frameBlack,
        12,
        6
      )
    );
    // Lower spine mount cross-arm (bridges directly into spine tube)
    seatG.add(createTubeBetween([railMid[0], spineY, 0], [railMid[0], railMid[1], z], 0.01, m.frameBlack, 8, false));
    // Upper rear recline stay strut from rear bridge/mast to side rail
    seatG.add(
      createTubeBetween(
        [rearAnchorX, rearAnchorY, Math.sign(z) * rearAnchorZ],
        [strutAttach[0], strutAttach[1], z * 0.92],
        0.0095,
        m.frameBlack,
        8,
        false
      )
    );
  });
  // Top & front cross-tubes unifying both rails
  seatG.add(createTubeBetween([railTop[0], railTop[1], -0.116], [railTop[0], railTop[1], 0.116], 0.01, m.frameBlack, 8, false));
  seatG.add(createTubeBetween([railFront[0], railFront[1], -0.132], [railFront[0], railFront[1], 0.132], 0.0095, m.frameBlack, 8, false));
  // Lower spine clamping saddle block ensuring solid connectivity to spine
  const spineBracket = new THREE.Mesh(new THREE.BoxGeometry(0.044, Math.max(0.024, Math.abs(railMid[1] - spineY) + 0.018), 0.056), m.cncBillet);
  spineBracket.position.set(railMid[0], (railMid[1] + spineY) * 0.5, 0);
  seatG.add(spineBracket);
  ([-0.012, 0.012] as const).forEach((bx, bi) => {
    seatG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [railMid[0] + bx, (railMid[1] + spineY) * 0.5, 0.028],
        axis: [0, 0, 1],
        lengthMm: 58,
        withWasher: true,
        withNylocNut: true,
        name: `seat_spine_clamp_m6_${bi}`,
      })
    );
  });
  ([-1, 1] as const).forEach((side) => {
    seatG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [railHip[0], railHip[1], side * 0.142],
        axis: [0, 0, side],
        lengthMm: 22,
        withWasher: true,
        withNylocNut: true,
        name: `seat_rail_hip_m6_${side > 0 ? 'l' : 'r'}`,
      })
    );
  });

  // Contoured beveled recumbent seat pan + continuous lumbar bridge
  const panShape = new THREE.Shape();
  panShape.moveTo(-0.13, 0.0);
  panShape.lineTo(0.12, 0.0);
  panShape.quadraticCurveTo(0.14, 0.024, 0.07, 0.026);
  panShape.lineTo(-0.1, 0.024);
  panShape.quadraticCurveTo(-0.15, 0.02, -0.13, 0.0);
  panShape.closePath();
  const panGeo = new THREE.ExtrudeGeometry(panShape, {
    depth: 0.236,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
    curveSegments: 5,
  });
  panGeo.translate(0, 0, -0.118);
  const panMesh = new THREE.Mesh(panGeo, m.seatLeather);
  panMesh.position.set(panPos[0], panPos[1], 0);
  panMesh.rotation.z = panRotZ;
  panMesh.castShadow = true;
  seatG.add(panMesh);

  const lumbarBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.238, 9), m.seatLeather);
  lumbarBridge.rotation.x = Math.PI / 2;
  lumbarBridge.position.set(lumbarPos[0], lumbarPos[1], 0);
  lumbarBridge.castShadow = true;
  seatG.add(lumbarBridge);

  // Contoured S-curved breathable mesh backrest
  const backShape = new THREE.Shape();
  backShape.moveTo(-0.014, -0.24);
  backShape.lineTo(0.014, -0.24);
  backShape.quadraticCurveTo(0.03, -0.1, 0.01, 0.04);
  backShape.quadraticCurveTo(-0.012, 0.16, 0.02, 0.25);
  backShape.quadraticCurveTo(0.01, 0.27, -0.012, 0.26);
  backShape.quadraticCurveTo(-0.032, 0.15, -0.014, 0.035);
  backShape.quadraticCurveTo(0.008, -0.1, -0.014, -0.24);
  backShape.closePath();

  const backGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.236,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 6,
  });
  backGeo.translate(0, 0, -0.118);
  const backMesh = new THREE.Mesh(backGeo, m.recumbentMeshSeat);
  backMesh.position.set(backPos[0], backPos[1], 0);
  backMesh.rotation.z = backRotZ;
  backMesh.castShadow = true;
  seatG.add(backMesh);

  // Curved headrest top cushion & CNC clamp bracket
  const headrest = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.205, 9), m.seatLeather);
  headrest.rotation.x = Math.PI / 2;
  headrest.position.set(headPos[0], headPos[1], 0);
  seatG.add(headrest);

  const headrestClamp = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.02, 0.09), m.cncBillet);
  headrestClamp.position.set(headPos[0] + 0.006, headPos[1] - 0.006, 0);
  seatG.add(headrestClamp);

  // Curved side lumbar bolsters wrapping breathable backrest
  [-0.12, 0.12].forEach((z) => {
    const bPts: Vec3Tuple[] = aeroRecline
      ? [
          [-0.205 + dx, 0.34 + dy, z],
          [-0.31 + dx, 0.425 + dy, z],
          [-0.43 + dx, 0.525 + dy, z * 0.96],
          [headPos[0], headPos[1], z * 0.9],
        ]
      : [
          [-0.23 + dx, 0.34 + dy, z],
          [-0.31 + dx, 0.48 + dy, z],
          [-0.41 + dx, 0.64 + dy, z * 0.96],
          [headPos[0], headPos[1], z * 0.9],
        ];
    seatG.add(createCurvedTube(bPts, 0.013, m.seatLeather, 10, 6));
  });

  // Model Y Luxury Cabin Comfort Enhancement: sculpted matte satin charcoal lumbar pad
  // & ventilated ergonomic headrest bolster cushion (roughness 0.84, zero shiny plastic glare)
  if (aeroRecline) {
    const comfortCharcoalMat = new THREE.MeshStandardMaterial({
      color: 0x22262e,
      roughness: 0.84,
      metalness: 0.04,
    });
    const ventTrimMat = new THREE.MeshStandardMaterial({
      color: 0x353c48,
      roughness: 0.78,
      metalness: 0.08,
    });

    const lumbarCushion = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.115, 0.195), comfortCharcoalMat);
    lumbarCushion.position.set(-0.27 + dx, 0.405 + dy, 0);
    lumbarCushion.rotation.z = backRotZ;
    lumbarCushion.userData.budgetTier = 'hero';
    seatG.add(lumbarCushion);

    // Subtle lumbar center breathability rib
    const lumbarRib = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.088, 0.042), ventTrimMat);
    lumbarRib.position.set(-0.256 + dx, 0.418 + dy, 0);
    lumbarRib.rotation.z = backRotZ;
    lumbarRib.userData.budgetTier = 'standard';
    seatG.add(lumbarRib);

    // Sculpted ventilated headrest bolster wrapping the upper headrest cylinder
    const headBolster = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.072, 0.165), comfortCharcoalMat);
    headBolster.position.set(headPos[0] + 0.022, headPos[1] + 0.014, 0);
    headBolster.rotation.z = 0.62;
    headBolster.userData.budgetTier = 'hero';
    seatG.add(headBolster);

    // Twin ventilated headrest ear wings
    ([-1, 1] as const).forEach((hz) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.056, 0.022), ventTrimMat);
      ear.position.set(headPos[0] + 0.034, headPos[1] + 0.02, hz * 0.072);
      ear.rotation.z = 0.62;
      ear.rotation.y = hz * -0.22;
      ear.userData.budgetTier = 'standard';
      seatG.add(ear);
    });
  }

  return [headPos[0], headPos[1], 0];
}

/**
 * Lightweight domed carbon-weave snap-on aerodynamic front wheel disc cover with flush
 * center hub bezel and valve cutout notch. Seated >= 2.5 mm outboard of the rim face
 * and keeping the center 2RS hub bearing bore unobstructed for zero Gate 11 Z-fighting.
 */
function createSnapOnFrontAeroDiscCover(
  sideSign: 1 | -1,
  carbonMat: THREE.Material,
  hubCapMat: THREE.Material,
  accentMat: THREE.Material,
  name: string
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  // Smooth domed aerodynamic disc profile from center bearing bore (r=0.034) out to rim bead lip (r=0.219).
  // Clears hub flange (r=0.041, z=0.0425) by >= 3.0 mm, spokes by >= 4.0 mm, rim outer face (z=0.0216) by >= 2.6 mm,
  // stays inside tire bead (r=0.221), and keeps outboard 2RS hub bearing (z=0.066) completely unobstructed.
  const pts = [
    new THREE.Vector2(0.034, 0.0485),
    new THREE.Vector2(0.068, 0.0465),
    new THREE.Vector2(0.132, 0.0405),
    new THREE.Vector2(0.194, 0.033),
    new THREE.Vector2(0.219, 0.0272),
    new THREE.Vector2(0.219, 0.0242),
    new THREE.Vector2(0.194, 0.03),
    new THREE.Vector2(0.132, 0.0375),
    new THREE.Vector2(0.068, 0.0435),
    new THREE.Vector2(0.034, 0.0455),
    new THREE.Vector2(0.034, 0.0485),
  ];
  const domeGeo = new THREE.LatheGeometry(pts, 24);
  domeGeo.rotateX(sideSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
  domeGeo.computeVertexNormals();
  const domeMesh = new THREE.Mesh(domeGeo, carbonMat);
  domeMesh.name = `${name}_carbon_shell`;
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  domeMesh.userData.budgetTier = 'hero';
  g.add(domeMesh);

  // Flush anodized center hub retaining bezel ring framing the exposed 2RS hub bearing
  const hubBezel = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0026, 6, 18), hubCapMat);
  hubBezel.position.z = sideSign * 0.05;
  hubBezel.userData.budgetTier = 'standard';
  g.add(hubBezel);

  // Subtle perimeter rim accent ring seated inside rim bead lip (r=0.216 < 0.221)
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(0.216, 0.0022, 5, 24), accentMat);
  outerTrim.position.z = sideSign * 0.0295;
  outerTrim.userData.budgetTier = 'standard';
  g.add(outerTrim);

  // Recessed dark valve-access cutout pocket at r = 0.180 m (+1.3 mm proud of shell -> 0 Z-fighting)
  const valveMat = new THREE.MeshStandardMaterial({
    color: 0x0f1217,
    roughness: 0.88,
    metalness: 0.05,
  });
  const valveNotch = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 0.0024), valveMat);
  valveNotch.position.set(0.18, 0, sideSign * 0.0372);
  valveNotch.userData.budgetTier = 'standard';
  valveNotch.userData.isNonSolidHelper = true;
  g.add(valveNotch);

  return g;
}

/**
 * Builds ONLY the standardized bolt-on tubular aluminum seat mounting rails, lower spine
 * saddle clamp, and rear recline mounting clevises (used when `hideDefaultSeats: true` so
 * `aeroModularKit.ts` can bolt diamond-quilted seats directly onto the shared frame rails!).
 */
function buildStandardSeatMountRails(
  targetG: THREE.Group,
  m: BuildContext['mat'],
  cfg: {
    dx: number;
    dy: number;
    spineY: number;
    rearAnchorX: number;
    rearAnchorY: number;
    rearAnchorZ: number;
    aeroRecline: boolean;
  }
): Vec3Tuple {
  const { dx, dy, spineY, rearAnchorX, rearAnchorY, rearAnchorZ, aeroRecline } = cfg;
  const headPos: [number, number] = aeroRecline ? [-0.55 + dx, 0.625 + dy] : [-0.485 + dx, 0.785 + dy];
  const railFront: [number, number] = aeroRecline ? [0.08 + dx, 0.312 + dy] : [0.06 + dx, 0.31 + dy];
  const railMid: [number, number] = aeroRecline ? [-0.12 + dx, 0.292 + dy] : [-0.14 + dx, 0.29 + dy];
  const railHip: [number, number] = aeroRecline ? [-0.24 + dx, 0.35 + dy] : [-0.26 + dx, 0.36 + dy];
  const railTop: [number, number] = aeroRecline ? [-0.545 + dx, 0.62 + dy] : [-0.48 + dx, 0.78 + dy];
  const strutAttach: [number, number] = aeroRecline ? [-0.41 + dx, 0.515 + dy] : [-0.39 + dx, 0.6 + dy];

  [-0.132, 0.132].forEach((z) => {
    targetG.add(
      createCurvedTube(
        [
          [railFront[0], railFront[1], z],
          [railMid[0], railMid[1], z],
          [railHip[0], railHip[1], z],
          [railTop[0], railTop[1], z * 0.88],
        ],
        0.0095,
        m.frameBlack,
        10,
        6
      )
    );
    targetG.add(createTubeBetween([railMid[0], spineY, 0], [railMid[0], railMid[1], z], 0.0095, m.frameBlack, 7, false));
    targetG.add(
      createTubeBetween(
        [rearAnchorX, rearAnchorY, Math.sign(z) * rearAnchorZ],
        [strutAttach[0], strutAttach[1], z * 0.92],
        0.009,
        m.frameBlack,
        7,
        false
      )
    );
    // Standardized CNC quick-release seat mounting clevis tabs
    const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, 0.018), m.cncBillet);
    clevis.position.set(railHip[0], railHip[1] + 0.006, z);
    clevis.userData.budgetTier = 'standard';
    targetG.add(clevis);
    const side = z >= 0 ? 1 : -1;
    targetG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [railHip[0], railHip[1] + 0.006, z + side * 0.009],
        axis: [0, 0, side],
        lengthMm: 20,
        withWasher: true,
        withNylocNut: true,
        name: `seat_rail_clevis_m6_${side > 0 ? 'l' : 'r'}`,
      })
    );
  });

  const spineBracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.044, Math.max(0.024, Math.abs(railMid[1] - spineY) + 0.018), 0.056),
    m.cncBillet
  );
  spineBracket.position.set(railMid[0], (railMid[1] + spineY) * 0.5, 0);
  spineBracket.userData.budgetTier = 'standard';
  targetG.add(spineBracket);
  ([-0.012, 0.012] as const).forEach((bx, bi) => {
    targetG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [railMid[0] + bx, (railMid[1] + spineY) * 0.5, 0.028],
        axis: [0, 0, 1],
        lengthMm: 58,
        withWasher: true,
        withNylocNut: true,
        name: `seat_rail_saddle_m6_${bi}`,
      })
    );
  });

  return [headPos[0], headPos[1], 0];
}

/**
 * Shared 1P Solo & 2P Inline Tandem Universal Modular Recumbent Skateboard / T-Spine Core.
 * Consumed verbatim by `buildGekkoTrike` (`rtrike_08`, Classic pedal),
 * `buildModelYAeromobile` (`model_y_14`, Electric Aeromobile), and
 * `buildHublessVelomobile` (`velomobile_10`, 400V Hubless Velomobile).
 */
export function buildRecumbentCore(
  ctx: BuildContext,
  opts: RecumbentCoreOptions
): RecumbentCoreResult {
  const { mat: m } = ctx;
  const pfx = opts.prefix;
  const isTwoSeater = Boolean(ctx.twoSeaterMode);
  const stretch = isTwoSeater ? RECUMBENT_SHARED_DATUMS.tandemStretchM : 0;
  const sx = -stretch;

  const rearDrivetrainMode: RecumbentRearDrivetrainMode =
    opts.rearDrivetrainMode ?? (opts.electricRearHub ? 'spoked_ebike' : 'spoked_classic');
  const isHublessRear = rearDrivetrainMode === 'hubless_400v';
  const useElectricRear = rearDrivetrainMode !== 'spoked_classic';
  const hideDefaultSeats = Boolean(opts.hideDefaultSeats);
  const hideFrontFenders = Boolean(opts.hideFrontFenders);
  const _hideRearFender = Boolean(opts.hideRearFender);
  void _hideRearFender;

  const {
    frontX,
    frontY,
    trackHalf,
    kingpinHalf,
    rearDropHalf,
    couplerX,
    couplerY,
    chainZ,
  } = RECUMBENT_SHARED_DATUMS;
  const hublessPivotX = -0.34 + sx;
  const rearAxle: Vec3Tuple = isHublessRear
    ? [-0.82 + sx, 0.34, 0]
    : [-0.78 + sx, 0.33, 0];

  const chassisMat = opts.chassisMat;
  const couplerAccentMat = opts.couplerAccentMat ?? m.cncBillet;
  const narrowCockpitZ = opts.narrowCockpitZ ?? 0.268;
  const stickBaseX = opts.stickBaseX ?? -0.02;
  const stickGripX = opts.stickGripX ?? 0.015;
  const stickGripY = opts.stickGripY ?? 0.55;
  const aeroRecline = Boolean(opts.aeroRecline);
  const hardpoints = getRecumbentFairingHardpoints(stretch);
  const rearRackBosses = getRecumbentRearRackHardpoints(stretch);

  // =========================================================================
  // 1. SHARED HYDROFORMED CROSS-FRAME, 2P TANDEM STRETCH SPINE & HARDPOINTS
  // =========================================================================
  const frameG = new THREE.Group();

  // Forward hydroformed main spine from front boom receiver back to mid-coupler (x = -0.22)
  frameG.add(
    createCurvedTube(
      [
        [0.48, 0.345, 0],
        [0.34, 0.3, 0],
        [0.04, 0.275, 0],
        [couplerX, couplerY, 0],
      ],
      0.03,
      chassisMat,
      14,
      10
    )
  );

  // Mid-frame CNC folding / tandem stretch coupler collar at x = -0.22
  const addCouplerCollar = (cx: number) => {
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0365, 0.0365, 0.044, 12),
      m.cncBillet
    );
    collar.rotation.z = Math.PI / 2;
    collar.position.set(cx, couplerY, 0);
    collar.castShadow = true;
    frameG.add(collar);

    // Subtle anodized accent ring(s) showing modular Recumbent coupler lineage
    [-0.016, 0.016].forEach((ox) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0365, 0.0036, 5, 14), couplerAccentMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(cx + ox, couplerY, 0);
      frameG.add(ring);
    });

    // Twin pinch-bolt clamping flange boss on top of coupler
    const pinchBoss = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.018, 0.022), m.anodizedGunmetal);
    pinchBoss.position.set(cx, couplerY + 0.035, 0);
    frameG.add(pinchBoss);

    // Machined CNC internal sleeve collar + Viton O-ring sealing the folding/tandem coupler bore
    const couplerTag = cx < -0.5 ? '2p' : '1p';
    frameG.add(
      createTubeInternalSleeveCollar({
        pos: [cx - 0.025, couplerY, 0],
        axis: [1, 0, 0],
        outerR: 0.0335,
        innerR: 0.0302,
        length: 0.015,
        withOring: couplerTag === '1p',
        name: `${pfx}_coupler_sleeve_${couplerTag}`,
      })
    );

    // Standardized ISO 4762 M8 pinch-bolt pair with DIN 125 washers & DIN 985 Nyloc nuts
    ([-0.0085, 0.0085] as const).forEach((bx, bi) => {
      frameG.add(
        createStandardFastenerBolt({
          size: 'M8',
          pos: [cx + bx, couplerY + 0.035, 0.011],
          axis: [0, 0, 1],
          lengthMm: 24,
          withWasher: true,
          withNylocNut: true,
          name: `${pfx}_coupler_m8_${couplerTag}_${bi}`,
        })
      );
    });

    // Dual-bore sleeved internal routing grommets through the mid-coupler flanks
    ([-1, 1] as const).forEach((gSide) => {
      frameG.add(
        createInternalRoutingGrommet({
          pos: [cx, couplerY, gSide * 0.0365],
          normal: [0, 0, gSide],
          tangent: [1, 0, 0],
          boreCount: 2,
          withSleeve: true,
          label: `${pfx}_coupler_grommet_${couplerTag}_${gSide > 0 ? 'r' : 'l'}`,
        })
      );
    });

    // Anti-seize synthetic PTFE grease collar along spine receiver seam beside coupler
    const couplerGrease = createGreaseFilmCollar({
      radius: 0.0306,
      width: 0.011,
      color: 0x2b74b8,
      name: `${pfx}_coupler_grease_${couplerTag}`,
    });
    couplerGrease.rotation.y = Math.PI / 2;
    couplerGrease.position.set(cx + 0.029, couplerY, 0);
    frameG.add(couplerGrease);
  };
  addCouplerCollar(couplerX);

  // In 2P Inline Tandem: insert 620 mm hydroformed tandem extension spine at x = -0.22..-0.84 + rear collar clamp
  if (isTwoSeater) {
    frameG.add(
      createTubeBetween(
        [couplerX, couplerY, 0],
        [couplerX + sx, couplerY, 0],
        0.03,
        chassisMat,
        12,
        false
      )
    );
    addCouplerCollar(couplerX + sx);

    // Dedicated CNC A-frame pilot seat backrest mast anchored on the 2P stretch spine
    const pilotMastX = aeroRecline ? -0.44 : -0.42;
    const pilotMastTopY = aeroRecline ? 0.49 : 0.56;
    frameG.add(createTubeBetween([pilotMastX + 0.04, couplerY, 0], [pilotMastX, pilotMastTopY, -0.055], 0.013, chassisMat, 9, false));
    frameG.add(createTubeBetween([pilotMastX + 0.04, couplerY, 0], [pilotMastX, pilotMastTopY, 0.055], 0.013, chassisMat, 9, false));
    frameG.add(createTubeBetween([pilotMastX, pilotMastTopY, -0.055], [pilotMastX, pilotMastTopY, 0.055], 0.013, chassisMat, 8, false));
    // Rear diagonal triangulation strut from pilot mast down to stretch spine
    frameG.add(createTubeBetween([pilotMastX, pilotMastTopY, 0], [pilotMastX - 0.16, couplerY, 0], 0.012, chassisMat, 8, false));
  }

  // Rear spine transition from rear coupler plane into rear stay yoke
  frameG.add(
    createCurvedTube(
      [
        [couplerX + sx, couplerY, 0],
        [-0.28 + sx, 0.305, 0],
        [-0.34 + sx, 0.34, 0],
      ],
      0.029,
      chassisMat,
      10,
      11
    )
  );

  // Rearward-bowed transverse hydroformed front axle crossbeam
  frameG.add(
    createCurvedTube(
      [
        [frontX - 0.045, 0.265, -0.32],
        [0.305, 0.295, 0],
        [frontX - 0.045, 0.265, 0.32],
      ],
      0.021,
      chassisMat,
      14,
      9
    )
  );

  // Forward kingpin clevis arms, steerable kingpin knuckles, Ackermann arms, stub axles & calipers
  ([-1, 1] as const).forEach((side) => {
    const zKing = side * kingpinHalf;
    frameG.add(
      createTubeBetween(
        [frontX - 0.045, 0.265, side * 0.32],
        [frontX, 0.265, zKing],
        0.013,
        chassisMat,
        8,
        false
      )
    );

    const knuckleSteerG = new THREE.Group();
    frameG.add(knuckleSteerG);
    const axLen = Math.hypot(-0.015, 0.1);
    ctx.addSteeringTarget?.({
      group: knuckleSteerG,
      pivotLocal: [frontX, frontY, zKing],
      axisLocal: [-0.015 / axLen, 0.1 / axLen, 0],
      gain: 0.85,
      role: 'fork',
    });

    // Kingpin steering barrel (100 mm inboard of wheel center)
    knuckleSteerG.add(
      createTubeBetween([frontX, 0.22, zKing], [frontX - 0.015, 0.32, zKing], 0.013, m.matteBlack, 10)
    );
    // Upper exposed sealed angular-contact kingpin bearing (2RS blue nitrile seal + PTFE grease) + lower dust cap
    const kpAxis = new THREE.Vector3(-0.015, 0.1, 0).normalize();
    const kpQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), kpAxis);
    const kpBearingTop = createPrecisionBallBearing({
      outerR: 0.0168,
      innerR: 0.009,
      width: 0.006,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      name: `${pfx}_kingpin_bearing_${side > 0 ? 'l' : 'r'}_top`,
    });
    kpBearingTop.position.set(frontX - 0.0158, 0.3245, zKing);
    kpBearingTop.quaternion.copy(kpQuat);
    knuckleSteerG.add(kpBearingTop);

    // Matte Viton O-ring lip seal protecting the exposed upper kingpin bearing race
    knuckleSteerG.add(
      createOringSealRing({
        radius: 0.0142,
        tubeR: 0.0011,
        pos: [frontX - 0.0163, 0.3282, zKing],
        axis: [kpAxis.x, kpAxis.y, kpAxis.z],
        name: `${pfx}_kingpin_oring_${side > 0 ? 'l' : 'r'}`,
      })
    );

    const kpLowerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0145, 0.005, 10), m.anodizedGunmetal);
    kpLowerCap.position.set(frontX + 0.0007, 0.2155, zKing);
    kpLowerCap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), kpAxis);
    knuckleSteerG.add(kpLowerCap);

    // Stub axle out to front wheel hub + marine PTFE anti-seize collar at inner shoulder
    knuckleSteerG.add(
      createTubeBetween([frontX, frontY, zKing], [frontX, frontY, side * trackHalf], 0.012, m.matteBlack, 9, false)
    );
    const stubGrease = createGreaseFilmCollar({
      radius: 0.0124,
      width: 0.01,
      color: 0x2b74b8,
      name: `${pfx}_stub_axle_grease_${side > 0 ? 'l' : 'r'}`,
    });
    stubGrease.position.set(frontX, frontY, side * (kingpinHalf + 0.02));
    knuckleSteerG.add(stubGrease);
    // Rearward-inward Ackermann steering arm connecting kingpin to tie-rod heim joint
    knuckleSteerG.add(
      createTubeBetween(
        [frontX, 0.25, zKing],
        [frontX - 0.055, 0.25, side * 0.335],
        0.008,
        m.matteBlack,
        8,
        false
      )
    );
    // CNC inboard brake caliper bracket arm
    knuckleSteerG.add(
      createTubeBetween(
        [frontX - 0.009, frontY + 0.048, zKing],
        [frontX - 0.054, frontY + 0.058, side * (trackHalf - 0.082)],
        0.006,
        m.matteBlack,
        7,
        false
      )
    );
    // Slotted twin-piston hydraulic caliper + sintered copper-bronze pads straddling 180 mm rotor
    const fCal = createHydraulicCaliper(m.matteBlack, m.steel);
    fCal.position.set(frontX - 0.058, frontY + 0.0595, side * (trackHalf - 0.072));
    fCal.rotation.z = Math.atan2(0.0595, -0.058) - Math.PI / 2;
    ([-0.017, 0.017] as const).forEach((bx, bi) => {
      fCal.add(
        createStandardFastenerBolt({
          size: 'M5',
          pos: [bx, 0.008, side * 0.013],
          axis: [0, 0, side],
          lengthMm: 26,
          withWasher: true,
          name: `${pfx}_front_caliper_m5_${side > 0 ? 'l' : 'r'}_${bi}`,
        })
      );
    });
    knuckleSteerG.add(fCal);

    const fPads = createFrictionBrakePadPair({
      radius: 0.09,
      thickness: 0.004,
      padWidth: 0.025,
      angleRad: Math.atan2(0.0595, -0.058),
      sideZ: side * (trackHalf - 0.072),
      name: `${pfx}_front_brake_pads_${side > 0 ? 'l' : 'r'}`,
    });
    fPads.position.set(frontX, frontY, side * (trackHalf - 0.072));
    knuckleSteerG.add(fPads);
  });

  // Rear bulkhead / triangle assembly: branches cleanly between spoked rear triangle & bolt-on 400V hubless bulkhead
  if (isHublessRear) {
    // Standardized CNC Modular Hubless Rear Swingarm Bulkhead (Z faces at ±0.128 -> 6.5 mm clear inside beveled swingarm beams ±0.1345!)
    const hubBulkhead = createChamferedEnclosure(0.095, 0.29, 0.256, 0.012, m.anodizedGunmetal, {
      bevel: 0.004,
    });
    hubBulkhead.position.set(hublessPivotX + 0.025, 0.365, 0);
    hubBulkhead.userData.budgetTier = 'hero';
    frameG.add(hubBulkhead);

    // Upper monoshock clevis mount + triangulation struts tying to rear seatstay fairing anchor [-0.42 + sx, 0.56, ±0.055]
    const shockTopX = hublessPivotX - 0.09;
    const shockClevis = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.04, 0.062), m.anodizedGunmetal);
    shockClevis.position.set(shockTopX, 0.56, 0);
    shockClevis.userData.budgetTier = 'standard';
    frameG.add(shockClevis);

    ([-1, 1] as const).forEach((side) => {
      frameG.add(createTubeBetween([hublessPivotX + 0.025, 0.505, side * 0.095], [shockTopX, 0.56, 0], 0.013, chassisMat, 8, false));
      frameG.add(createTubeBetween([hublessPivotX + 0.025, 0.505, side * 0.095], [-0.42 + sx, 0.56, side * 0.055], 0.012, chassisMat, 8, false));

      // Swingarm pivot boss (z = ±0.110..±0.130 -> 4.5 mm clear inboard of swingarm beam inner bevel ±0.1345!)
      const pivBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12), m.cncBillet);
      pivBoss.rotation.x = Math.PI / 2;
      pivBoss.position.set(hublessPivotX, 0.34, side * 0.12);
      pivBoss.userData.budgetTier = 'standard';
      frameG.add(pivBoss);

      // Precision sealed 2RS swingarm pivot bearing outboard of swingarm beam (±0.164..±0.172 -> 2.5 mm clear of outer bevel ±0.1615!)
      const pivBrg = createPrecisionBallBearing({
        outerR: 0.03,
        innerR: 0.016,
        width: 0.008,
        sealColor: 0xd95f18,
        showGrease: true,
        greaseColor: 0xc88b2e,
        showCutawayBalls: true,
        name: `${pfx}_hubless_pivot_bearing_${side > 0 ? 'l' : 'r'}`,
      });
      pivBrg.position.set(hublessPivotX, 0.34, side * 0.168);
      if (side < 0) pivBrg.rotation.y = Math.PI;
      frameG.add(pivBrg);

      // Matte Viton O-ring seal guarding the outboard swingarm pivot bearing
      frameG.add(
        createOringSealRing({
          radius: 0.0265,
          tubeR: 0.0012,
          pos: [hublessPivotX, 0.34, side * 0.1725],
          axis: [0, 0, side],
          name: `${pfx}_hubless_pivot_oring_${side > 0 ? 'l' : 'r'}`,
        })
      );

      const pivGrease = createGreaseFilmCollar({
        radius: 0.0244,
        width: 0.014,
        color: 0x2b74b8,
        name: `${pfx}_hubless_pivot_grease_${side > 0 ? 'l' : 'r'}`,
      });
      pivGrease.position.set(hublessPivotX, 0.34, side * 0.102);
      frameG.add(pivGrease);
    });
    // Standardized M8 thru-bolts (with washers & Nyloc nuts) fastening rear hubless bulkhead flange
    ([
      [0.255, 0.105],
      [0.255, -0.105],
      [0.465, 0.105],
      [0.465, -0.105],
    ] as Array<[number, number]>).forEach(([by, bz], bi) => {
      frameG.add(
        createStandardFastenerBolt({
          size: 'M8',
          pos: [hublessPivotX + 0.0725, by, bz],
          axis: [1, 0, 0],
          lengthMm: 98,
          withWasher: true,
          withNylocNut: true,
          name: `${pfx}_hubless_bulkhead_m8_${bi}`,
        })
      );
    });
    // Dual-bore sleeved rear bulkhead cable/hose exit ports (brake -Z, 400V motor loom +Z)
    frameG.add(
      createInternalRoutingGrommet({
        pos: [hublessPivotX - 0.0225, 0.396, -0.116],
        normal: [-1, 0, 0],
        tangent: [0, 1, 0],
        boreCount: 2,
        withSleeve: true,
        label: `${pfx}_bulkhead_exit_grommet_l`,
      })
    );
    frameG.add(
      createInternalRoutingGrommet({
        pos: [hublessPivotX - 0.0225, 0.28, 0.09],
        normal: [-1, 0, 0],
        tangent: [0, 1, 0],
        boreCount: 2,
        withSleeve: true,
        label: `${pfx}_bulkhead_exit_grommet_r`,
      })
    );
    frameG.add(createTubeBetween([-0.42 + sx, 0.56, -0.055], [-0.42 + sx, 0.56, 0.055], 0.013, chassisMat, 8, false));
  } else {
    // Widened rear triangle stays (±0.108 m dropouts) + chainstay yoke & folding hinge bridge
    frameG.add(createTubeBetween([-0.32 + sx, 0.34, -0.072], [-0.32 + sx, 0.34, 0.072], 0.016, chassisMat, 9, false));
    ([-1, 1] as const).forEach((side) => {
      const zDrop = side * rearDropHalf;
      frameG.add(
        createTubeBetween([-0.32 + sx, 0.34, side * 0.072], [rearAxle[0], rearAxle[1], zDrop], 0.0155, chassisMat, 10, false)
      );
      frameG.add(
        createTubeBetween([-0.42 + sx, 0.56, side * 0.055], [rearAxle[0], rearAxle[1], zDrop], 0.013, chassisMat, 9, false)
      );
      const drop = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.044, 0.012), chassisMat);
      // Offset +2 mm outboard so inner dropout face clears rear hub cap cleanly (zero Z-fighting)
      drop.position.set(rearAxle[0], rearAxle[1], side * (rearDropHalf + 0.002));
      frameG.add(drop);
      // Dual-bore sleeved rear stay exit port (brake + HV motor cable on -Z; shift + light lead on +Z)
      frameG.add(
        createInternalRoutingGrommet({
          pos: [-0.36 + sx, 0.339, side * 0.0906],
          normal: [0, 0, side],
          tangent: [-1, 0, 0],
          boreCount: 2,
          withSleeve: true,
          label: `${pfx}_rear_stay_grommet_${side > 0 ? 'r' : 'l'}`,
        })
      );
    });
    frameG.add(createTubeBetween([-0.42 + sx, 0.56, -0.055], [-0.42 + sx, 0.56, 0.055], 0.014, chassisMat, 9, false));
    frameG.add(createTubeBetween([-0.34 + sx, 0.34, 0], [-0.42 + sx, 0.56, -0.055], 0.014, chassisMat, 9, false));
    frameG.add(createTubeBetween([-0.34 + sx, 0.34, 0], [-0.42 + sx, 0.56, 0.055], 0.014, chassisMat, 9, false));
  }

  // Laser-cut hydroformed gusset at crossbeam T-junction
  const frontGusset = createTrussPlateWithCutouts(
    [
      [-0.068, -0.018],
      [0.068, -0.018],
      [0.056, 0.024],
      [-0.056, 0.024],
    ],
    [
      [
        [-0.032, -0.006],
        [-0.008, -0.006],
        [-0.008, 0.01],
        [-0.028, 0.01],
      ],
      [
        [0.008, -0.006],
        [0.032, -0.006],
        [0.028, 0.01],
        [0.008, 0.01],
      ],
    ],
    0.09,
    chassisMat
  );
  frontGusset.position.set(0.31, 0.295, 0);
  frameG.add(frontGusset);

  // Twin dual-bore sleeved internal routing grommets at central T-spine / front crossbeam junction
  ([-1, 1] as const).forEach((gSide) => {
    frameG.add(
      createInternalRoutingGrommet({
        pos: [0.31, 0.282, gSide * 0.045],
        normal: [0, 0, gSide],
        tangent: [1, 0, 0],
        boreCount: 2,
        withSleeve: true,
        label: `${pfx}_front_tjunction_grommet_${gSide > 0 ? 'l' : 'r'}`,
      })
    );
  });

  // Dual-bore sleeved internal routing grommet at the telescoping boom receiver entry
  frameG.add(
    createInternalRoutingGrommet({
      pos: [0.452, 0.337, 0.03],
      normal: [0, 0, 1],
      tangent: [0.936, 0.351, 0],
      boreCount: 2,
      withSleeve: true,
      label: `${pfx}_boom_entry_grommet`,
    })
  );

  // CNC internal bore sleeve collar + Viton O-ring sealing the telescoping boom clamp receiver
  frameG.add(
    createTubeInternalSleeveCollar({
      pos: [0.478, 0.349, 0],
      axis: [0.936, 0.351, 0],
      outerR: 0.0295,
      innerR: 0.0244,
      length: 0.018,
      withOring: true,
      name: `${pfx}_boom_clamp_sleeve`,
    })
  );
  // Boom clamp pinch-tab ears & twin standardized M6 bolts/washers/Nyloc nuts
  const boomClampTab = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, 0.022), m.anodizedGunmetal);
  boomClampTab.position.set(0.478, 0.376, 0);
  boomClampTab.rotation.z = Math.atan2(0.045, 0.12);
  frameG.add(boomClampTab);
  ([-0.0085, 0.0085] as const).forEach((bx, bi) => {
    frameG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [0.478 + bx, 0.376, 0.011],
        axis: [0, 0, 1],
        lengthMm: 24,
        withWasher: true,
        withNylocNut: true,
        name: `${pfx}_boom_clamp_m6_${bi}`,
      })
    );
  });

  // Twin slim 10 mm laser-cut folding-hinge side plates + billet latch lever (spoked folding rear)
  if (!isHublessRear) {
    [-0.028, 0.028].forEach((gz) => {
      const rearGussetPlate = createTrussPlateWithCutouts(
        [
          [-0.046, -0.034],
          [0.044, -0.034],
          [0.03, 0.042],
          [-0.034, 0.038],
        ],
        [
          [
            [-0.013, -0.011],
            [0.013, -0.011],
            [0.009, 0.013],
            [-0.011, 0.011],
          ],
        ],
        0.01,
        chassisMat
      );
      rearGussetPlate.position.set(-0.37 + sx, 0.42, gz);
      frameG.add(rearGussetPlate);
    });
    const hingeLatch = createChamferedEnclosure(0.042, 0.012, 0.014, 0.003, m.cncBillet, { bevel: 0.002 });
    hingeLatch.position.set(-0.37 + sx, 0.448, 0.04);
    hingeLatch.rotation.z = -0.25;
    frameG.add(hingeLatch);

    // Precision sealed folding-hinge pivot bearing (2RS orange nitrile seal + amber PTFE grease, 1.5 mm clear of +0.033 gusset plate)
    const hingeBrg = createPrecisionBallBearing({
      outerR: 0.0155,
      innerR: 0.0078,
      width: 0.0065,
      sealColor: 0xd95f18,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `${pfx}_folding_hinge_bearing`,
    });
    hingeBrg.position.set(-0.37 + sx, 0.42, 0.038);
    frameG.add(hingeBrg);

    // Matte Viton O-ring seal guarding the folding-hinge pivot bearing
    frameG.add(
      createOringSealRing({
        radius: 0.0135,
        tubeR: 0.0011,
        pos: [-0.37 + sx, 0.42, 0.0418],
        axis: [0, 0, 1],
        name: `${pfx}_folding_hinge_oring`,
      })
    );
  }

  // Standardized Rear Luggage Rack Bolt-Boss Pair (y = 0.48 m, z = ±0.105 m) for Touring modular subframe
  rearRackBosses.forEach((rb) => {
    const rSide = rb[2] >= 0 ? 1 : -1;
    const anchor: Vec3Tuple = isHublessRear
      ? [hublessPivotX + 0.025, 0.48, rSide * 0.105]
      : [-0.42 + sx, 0.56, rSide * 0.055];
    frameG.add(createTubeBetween(anchor, rb, 0.0075, m.cncBillet, 7, false));
    const rackBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8), m.cncBillet);
    rackBoss.rotation.x = Math.PI / 2;
    rackBoss.position.set(rb[0], rb[1], rb[2]);
    rackBoss.userData.budgetTier = 'standard';
    frameG.add(rackBoss);
  });

  // 6 Shared Fairing Bolt-On Hardpoint Bosses (plus full CNC bolt-on outrigger pylons when includeFairingPylons is true)
  const hardpointBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [
    ...(isHublessRear
      ? []
      : ([
          { pos: [-0.37 + sx, 0.42, 0.034], dir: [0, 0, 1] },
          { pos: [-0.37 + sx, 0.42, -0.034], dir: [0, 0, -1] },
        ] as Array<{ pos: Vec3Tuple; dir: Vec3Tuple }>)),
    { pos: [0.31, 0.295, 0.047], dir: [0, 0, 1] },
    { pos: [0.31, 0.295, -0.047], dir: [0, 0, -1] },
    { pos: [rearRackBosses[0][0], rearRackBosses[0][1], rearRackBosses[0][2] + 0.007], dir: [0, 0, 1] },
    { pos: [rearRackBosses[1][0], rearRackBosses[1][1], rearRackBosses[1][2] - 0.007], dir: [0, 0, -1] },
  ];

  for (const hp of hardpoints) {
    // Low-profile CNC threaded weld boss on the shared frame (present on BOTH rtrike_08 & model_y_14!)
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 0.014, 10), m.cncBillet);
    boss.rotation.x = Math.PI / 2;
    boss.position.set(hp.frameAnchor[0], hp.frameAnchor[1], hp.frameAnchor[2]);
    frameG.add(boss);

    if (opts.includeFairingPylons) {
      // Bolt-on CNC billet outrigger arm bridging frameAnchor -> exact fairing pad pos (0 mm air gap!)
      frameG.add(createTubeBetween(hp.frameAnchor, hp.pos, 0.0095, m.cncBillet, 8, false));
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, 0.012), m.anodizedGunmetal);
      pad.position.set(hp.pos[0], hp.pos[1], hp.pos[2]);
      frameG.add(pad);
      // Standardized ISO 4762 M5 fairing pad bolt with DIN 125 stainless washer
      frameG.add(
        createStandardFastenerBolt({
          size: 'M5',
          pos: [hp.pos[0], hp.pos[1], hp.pos[2] + hp.side * 0.006],
          axis: hp.normal,
          lengthMm: 16,
          withWasher: true,
          name: `${pfx}_fairing_pad_m5_${hp.id}`,
        })
      );
    } else {
      frameG.add(
        createStandardFastenerBolt({
          size: 'M5',
          pos: [hp.frameAnchor[0], hp.frameAnchor[1], hp.frameAnchor[2] + hp.side * 0.007],
          axis: hp.normal,
          lengthMm: 14,
          withWasher: true,
          name: `${pfx}_fairing_boss_m5_${hp.id}`,
        })
      );
    }
  }
  // Extra rear-coupler fairing floor outriggers in 2P Model Y mode for full-length tub rigidity
  if (opts.includeFairingPylons && isTwoSeater) {
    ([-1, 1] as const).forEach((side) => {
      const a0: Vec3Tuple = [couplerX + sx, couplerY, side * 0.032];
      const a1: Vec3Tuple = [couplerX + sx, 0.205, side * 0.245];
      frameG.add(createTubeBetween(a0, a1, 0.0095, m.cncBillet, 8, false));
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, 0.012), m.anodizedGunmetal);
      pad.position.set(a1[0], a1[1], a1[2]);
      frameG.add(pad);
      frameG.add(
        createStandardFastenerBolt({
          size: 'M5',
          pos: [a1[0], a1[1], a1[2] + side * 0.006],
          axis: [0, 0, side],
          lengthMm: 16,
          withWasher: true,
          name: `${pfx}_fairing_pad_2p_m5_${side > 0 ? 'l' : 'r'}`,
        })
      );
    });
  }

  frameG.add(createHardwareFasteners(hardpointBolts, 0.0046, 0.0042, m.anodizedGunmetal));

  if (opts.includeFrameDecals) {
    [-0.031, 0.031].forEach((z) => {
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.038), m.neutralPlateLight);
      decal.userData.isDecal = true;
      decal.position.set(0.49, 0.338, z);
      decal.rotation.z = 0.25;
      if (z < 0) decal.rotation.y = Math.PI;
      frameG.add(decal);
    });
  }

  // Rear IS-mount brake caliper bracket + slotted hydraulic caliper + sintered pads (spoked rear only; hubless_400v uses donut inner caliper)
  if (!isHublessRear) {
    frameG.add(
      createTubeBetween(
        [rearAxle[0] + 0.065, 0.372, -0.098],
        [rearAxle[0] + 0.052, rearAxle[1] + 0.071, -0.082],
        0.006,
        m.matteBlack,
        7,
        false
      )
    );
    const rCal = createHydraulicCaliper(m.matteBlack, m.steel);
    rCal.position.set(rearAxle[0] + 0.052, rearAxle[1] + 0.071, -0.072);
    rCal.rotation.z = Math.atan2(0.071, 0.052) - Math.PI / 2;
    ([-0.017, 0.017] as const).forEach((bx, bi) => {
      rCal.add(
        createStandardFastenerBolt({
          size: 'M5',
          pos: [bx, 0.008, -0.013],
          axis: [0, 0, -1],
          lengthMm: 26,
          withWasher: true,
          name: `${pfx}_rear_caliper_m5_${bi}`,
        })
      );
    });
    frameG.add(rCal);

    // Sintered copper-bronze rear brake pads straddling 190 mm rear rotor cleanly inside rCal
    const rPads = createFrictionBrakePadPair({
      radius: 0.095,
      thickness: 0.004,
      padWidth: 0.028,
      angleRad: Math.atan2(0.071, 0.052),
      sideZ: -0.072,
      name: `${pfx}_rear_brake_pads`,
    });
    rPads.position.set(rearAxle[0], rearAxle[1], -0.072);
    frameG.add(rPads);
  }

  // When hideDefaultSeats is enabled, bolt standardized tubular seat rails + CNC mounting clevises
  // directly onto frameG so aeroModularKit.ts can bolt diamond-quilted seats cleanly onto the frame!
  let pilotHeadrestTop: Vec3Tuple = aeroRecline ? [-0.55, 0.625, 0] : [-0.485, 0.785, 0];
  let stokerHeadrestTop: Vec3Tuple | undefined;
  if (hideDefaultSeats) {
    pilotHeadrestTop = buildStandardSeatMountRails(frameG, m, {
      dx: 0,
      dy: 0,
      spineY: 0.28,
      rearAnchorX: isTwoSeater ? (aeroRecline ? -0.44 : -0.42) : -0.42,
      rearAnchorY: isTwoSeater && aeroRecline ? 0.49 : 0.56,
      rearAnchorZ: 0.055,
      aeroRecline,
    });
    if (isTwoSeater) {
      stokerHeadrestTop = buildStandardSeatMountRails(frameG, m, {
        dx: -0.61,
        dy: 0.03,
        spineY: couplerY,
        rearAnchorX: -0.42 + sx,
        rearAnchorY: 0.56,
        rearAnchorZ: 0.055,
        aeroRecline,
      });
    }
  }

  registerLabelAnchor(ctx, {
    id: `${pfx}_frame_spine`,
    partId: `${pfx}_frame`,
    label: isTwoSeater ? 'Hydroformed 2P Tandem Spine' : 'Hydroformed Recumbent Spine',
    detail: isTwoSeater
      ? 'Shared aluminum spine with 620 mm bolt-in tandem stretch coupler (1,760 mm WB).'
      : 'Shared central aluminum spine with CNC mid-frame coupler & 6 fairing hardpoints.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.1, 0.28, 0],
    leaderDir: [0.2, -0.8, 0.5],
  });
  registerLabelAnchor(ctx, {
    id: `${pfx}_frame_crossbeam`,
    partId: `${pfx}_frame`,
    label: 'Transverse Steering Beam',
    detail: 'Bowed front axle crossbeam out to left and right kingpin knuckles.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.34, 0.285, 0.2],
    leaderDir: [0.4, 0.4, 0.8],
  });
  registerLabelAnchor(ctx, {
    id: `${pfx}_frame_coupler`,
    partId: `${pfx}_frame`,
    label: isTwoSeater ? 'Twin 2P Tandem Stretch Couplers' : 'Mid-Frame CNC Coupler',
    detail: 'Machined billet collar junction at x = -0.22 m supporting folding & 620 mm 2P stretch.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [couplerX, couplerY + 0.02, 0.036],
    leaderDir: [-0.2, 0.6, 0.8],
  });

  ctx.registerPart(
    `${pfx}_frame`,
    opts.framePartName ??
      (isTwoSeater ? 'Hydroformed 2P Tandem Recumbent Cross-Frame' : 'Hydroformed Recumbent Cross-Frame'),
    'Chassis',
    opts.framePartDesc ??
      (isTwoSeater
        ? 'Shared modular hydroformed aluminum recumbent chassis extended by a 620 mm twin-collar tandem spine (1,760 mm wheelbase) with 6 fairing hardpoints.'
        : 'Shared hydroformed aluminum folding recumbent cross-frame with bowed transverse steering beam, CNC mid-frame coupler, and 6 fairing hardpoints.'),
    frameG,
    [0, 0.08, 0],
    {
      [`${pfx}_front_wheel_left`]: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      [`${pfx}_front_wheel_right`]: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, -1] },
      ...(isHublessRear
        ? {
            [`${pfx}_swingarm`]: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
            [`${pfx}_battery`]: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, -1, 0] },
          }
        : {
            [`${pfx}_rear_wheel`]: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
          }),
      [`${pfx}_seat`]: { maxSocketOverlap: 0.018, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      [`${pfx}_bars`]: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      [`${pfx}_drivetrain`]: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      ...opts.extraFrameFits,
    }
  );

  // =========================================================================
  // 2. LEFT & RIGHT 20" SPOKED STREET FRONT WHEELS (+ OPTIONAL AERO WHEEL-PANTS)
  // =========================================================================
  ([-1, 1] as const).forEach((side) => {
    const isLeft = side > 0;
    const partId = isLeft ? `${pfx}_front_wheel_left` : `${pfx}_front_wheel_right`;
    const fwG = new THREE.Group();
    fwG.position.set(frontX, frontY, side * trackHalf);
    const fwSpin = createFatWheel(
      {
        outerR: RECUMBENT_SHARED_DATUMS.frontWheelOuterR,
        tubeR: 0.03,
        rimColorMat: m.rimBlack,
        spokeStyle: 'wire',
        treadStyle: 'street',
        hasMotor: false,
        discSide: isLeft ? -1 : 1,
        discR: 0.09,
        showReflector: false,
        showSidewallStripe: true,
        partId,
        labelCategory: 'Wheels',
        ctx,
      },
      m
    );
    if (side < 0) ctx.setFrontWheelSpin(fwSpin);
    else if (ctx.addFrontWheelSpin) ctx.addFrontWheelSpin(fwSpin, 1);
    else ctx.setFrontWheelSpin(fwSpin);

    const carrier = new THREE.Group();
    carrier.add(fwSpin);

    // Concentric swept brake-pad burnish wear track on both faces of the 180 mm front rotor
    const fBurnish = createSweptRotorBurnishOverlay({
      outerR: 0.0885,
      innerR: 0.0685,
      zOffset: 0.00225,
      name: `${partId}_rotor_burnish`,
    });
    fBurnish.position.z = (isLeft ? -1 : 1) * 0.072;
    fwSpin.add(fBurnish);

    // Exposed outboard sealed 6902-2RS precision cartridge hub bearing (+side*0.066 — >= 2.5 mm clear of hub/nut)
    const fHubBrg = createPrecisionBallBearing({
      outerR: 0.0235,
      innerR: 0.0114,
      width: 0.0068,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `${partId}_hub_bearing_out`,
    });
    fHubBrg.position.z = side * 0.066;
    carrier.add(fHubBrg);

    // Matte Viton O-ring endcap seal protecting outboard front hub bearing
    carrier.add(
      createOringSealRing({
        radius: 0.0195,
        tubeR: 0.0011,
        pos: [0, 0, side * 0.07],
        axis: [0, 0, side],
        name: `${partId}_hub_endcap_oring`,
      })
    );

    // Optional domed carbon-weave snap-on aerodynamic wheel disc cover (+2.5 mm outboard -> 0 Z-fighting)
    if (opts.aeroWheelCovers) {
      fwSpin.add(
        createSnapOnFrontAeroDiscCover(
          side,
          m.carbonTwill,
          m.cncBillet,
          couplerAccentMat,
          `${partId}_aero_disc_cover`
        )
      );
    }

    // Steerable satin-carbon aero wheel-pant mudguards (omitted when hideFrontFenders is true for skirted streamliners)
    const showFrontPants = Boolean(opts.aeroWheelPants) && !hideFrontFenders;
    if (showFrontPants) {
      const pantArc = createFenderArc(
        0,
        0,
        0.276,
        0.088,
        Math.PI * 0.08,
        Math.PI * 0.88,
        m.carbonTwill,
        0.009
      );
      carrier.add(pantArc);

      // Subtle lime anodized aerodynamic edge accent bead on outer face
      const pantEdge = new THREE.Mesh(
        new THREE.TorusGeometry(0.274, 0.003, 6, 22, Math.PI * 0.78),
        couplerAccentMat
      );
      pantEdge.rotation.z = Math.PI * 0.09;
      pantEdge.position.z = side * 0.044;
      carrier.add(pantEdge);

      // Twin slim anodized stays bolting wheel-pant directly to kingpin barrel (0 mm gap!)
      const kpLocalZ = side * (kingpinHalf - trackHalf);
      carrier.add(createTubeBetween([0, 0.025, kpLocalZ], [-0.11, 0.25, side * -0.015], 0.0055, m.anodizedGunmetal, 7, false));
      carrier.add(createTubeBetween([0, 0.025, kpLocalZ], [0.11, 0.25, side * -0.015], 0.0055, m.anodizedGunmetal, 7, false));
      // Small kingpin collar anchor ensuring stay connects cleanly to kingpin/axle cluster
      const kpCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.022, 10), m.anodizedGunmetal);
      kpCollar.position.set(0, 0.02, kpLocalZ);
      carrier.add(kpCollar);
    }

    fwG.add(carrier);
    const axLen = Math.hypot(-0.015, 0.1);
    ctx.addSteeringTarget?.({
      group: carrier,
      pivotLocal: [0, 0, side * (kingpinHalf - trackHalf)],
      axisLocal: [-0.015 / axLen, 0.1 / axLen, 0],
      gain: 0.85,
      role: 'wheel',
    });

    const wheelTitle = showFrontPants
      ? '20" Aero-Pant Wheel'
      : opts.aeroWheelCovers
        ? '20" Carbon Aero-Disc Wheel'
        : '20" Street Wheel';
    const wheelDesc = showFrontPants
      ? 'Reused 20-inch wire-spoked recumbent front wheel fitted with steerable satin-carbon aero wheel-pant mudguard and 180 mm disc rotor.'
      : opts.aeroWheelCovers
        ? '20-inch wire-spoked recumbent front wheel fitted with snap-on domed carbon aerodynamic disc cover, valve access cutout, and 180 mm disc rotor.'
        : '20-inch lightweight wire-spoked recumbent wheel with low-resistance reflective sidewall tire and 180 mm disc rotor.';

    ctx.registerPart(
      partId,
      isLeft ? `Front Left ${wheelTitle}` : `Front Right ${wheelTitle}`,
      'Wheels',
      wheelDesc,
      fwG,
      [0.34, 0.02, side * 0.42]
    );
  });

  // =========================================================================
  // 3. MODULAR REAR DRIVETRAIN: 400V HUBLESS DONUT MOTOR OR 26" SPOKED WHEEL
  // =========================================================================
  if (isHublessRear) {
    const hm = createHublessMaterials();
    buildHublessSwingarmAndShock(ctx, hm, {
      prefix: pfx,
      pivotX: hublessPivotX,
      pivotY: 0.34,
      rearCenter: rearAxle,
      shockTopWorld: [hublessPivotX - 0.09, 0.56, 0],
    });

    // Attach precision v6 cutaway 2RS slew-ring inspection bearing (>= 2 mm clear) & swept rotor burnish overlay
    const hublessTribologyCtx: BuildContext = {
      ...ctx,
      registerPart: (id, name, category, desc, group, explodeVec, mechanicalFits, details) => {
        if (id === `${pfx}_bearing`) {
          const slewCollar = createPrecisionBallBearing({
            outerR: 0.231,
            innerR: 0.188,
            width: 0.01,
            sealColor: 0xd95f18,
            showGrease: true,
            greaseColor: 0xc88b2e,
            showCutawayBalls: true,
            name: `${pfx}_hubless_slew_cutaway_bearing`,
          });
          slewCollar.position.z = 0.02;
          group.add(slewCollar);
        } else if (id === `${pfx}_brake_disc`) {
          const rearBurnish = createSweptRotorBurnishOverlay({
            outerR: 0.233,
            innerR: 0.208,
            zOffset: 0.00335,
            name: `${pfx}_rear_perimeter_rotor_burnish`,
          });
          group.add(rearBurnish);
        }
        ctx.registerPart(id, name, category, desc, group, explodeVec, mechanicalFits, details);
      },
    };

    buildHublessDonutWheelAssembly(hublessTribologyCtx, hm, {
      prefix: pfx,
      rearCenter: rearAxle,
      cableTerminalWorld: [hublessPivotX + 0.06, 0.28, 0.09],
      curveSegments: 40,
      showRimHalos: true,
      enableStructuralRimBattery: true,
    });

    // Optional shared 400V finned horizontal floor structural battery slab tucked below the T-spine
    // bottomY=0.160 + heightY=0.054 + top BMS/LED=0.0205 => maxY=0.2345 (>= 12.5 mm clear of spine bottom 0.247!)
    if (opts.includeHublessFloorBattery !== false) {
      const batG = buildHublessFloorBatteryMesh(m, hm, {
        centerX: -0.06 - stretch * 0.5,
        bottomY: 0.16,
        lengthX: 0.56 + stretch * 0.65,
        heightY: 0.054,
        widthZ: 0.24,
        finCount: isTwoSeater ? 14 : 10,
      });
      // Twin side CNC saddle hanger straps straddling the T-spine sides (±0.036, 2 mm clear of spine radius 0.028)
      [-0.2, 0.1].forEach((cx) => {
        ([-0.036, 0.036] as const).forEach((hz) => {
          const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.038, 0.012), m.cncBillet);
          hanger.position.set(cx, 0.233, hz);
          hanger.userData.budgetTier = 'standard';
          batG.add(hanger);
        });
      });
      ctx.registerPart(
        `${pfx}_battery`,
        isTwoSeater ? '400V 24.8 kWh Under-Spine Floor Battery Pack' : '400V 20.4 kWh Under-Spine Floor Battery Pack',
        'Powertrain',
        'Shared high-density 400V finned horizontal structural floor battery slab suspended cleanly below the universal modular T-spine.',
        batG,
        [0, -0.22, 0]
      );
    }
  } else {
    const rwG = new THREE.Group();
    rwG.position.set(rearAxle[0], rearAxle[1], 0);
    const useSbh = useElectricRear && (opts.structuralBatteryHub ?? true);
    const rwSpin = createFatWheel(
      {
        outerR: RECUMBENT_SHARED_DATUMS.rearWheelOuterR,
        tubeR: 0.032,
        rimColorMat: m.rimBlack,
        spokeStyle: 'wire',
        treadStyle: 'street',
        hasMotor: useElectricRear,
        discSide: -1,
        discR: 0.095,
        showReflector: false,
        showSidewallStripe: true,
        showCassette: true,
        structuralBatteryHub: useSbh,
        partId: `${pfx}_rear_wheel`,
        labelCategory: useElectricRear ? 'Powertrain' : 'Wheels',
        ctx,
      },
      m
    );
    rwG.add(rwSpin);
    ctx.setRearWheelSpin(rwSpin);

    // Concentric swept brake-pad burnish wear track on 190 mm rear disc rotor (spins with wheel!)
    const rBurnish = createSweptRotorBurnishOverlay({
      outerR: 0.0935,
      innerR: 0.072,
      zOffset: 0.00225,
      name: `${pfx}_rear_rotor_burnish`,
    });
    rBurnish.position.z = -0.072;
    rwSpin.add(rBurnish);

    // Precision rear hub cartridge bearing (6805-2RS on electric hub / 6902-2RS on classic hub) + drive-side PTFE grease collar
    const rHubBrgNds = createPrecisionBallBearing({
      outerR: useElectricRear ? 0.0275 : 0.0235,
      innerR: 0.0114,
      width: 0.0068,
      sealColor: 0xd95f18,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `${pfx}_rear_hub_bearing_nds`,
    });
    rHubBrgNds.position.z = -0.0815;
    rwG.add(rHubBrgNds);

    // Matte Viton O-ring endcap seal protecting rear hub cartridge bearing
    rwG.add(
      createOringSealRing({
        radius: useElectricRear ? 0.024 : 0.02,
        tubeR: 0.0012,
        pos: [0, 0, -0.0855],
        axis: [0, 0, -1],
        name: `${pfx}_rear_hub_endcap_oring`,
      })
    );

    const rAxleGrease = createGreaseFilmCollar({
      radius: 0.0115,
      width: 0.008,
      color: 0x2b74b8,
      name: `${pfx}_rear_axle_grease_ds`,
    });
    rAxleGrease.position.z = useElectricRear ? 0.0985 : 0.066;
    rwG.add(rAxleGrease);
    ctx.registerPart(
      `${pfx}_rear_wheel`,
      useElectricRear ? 'Rear 26" Structural Hub Motor & 10sp Cassette' : 'Rear 26" Classic Cassette Drive Wheel',
      useElectricRear ? 'Powertrain' : 'Wheels',
      useElectricRear
        ? '26-inch structural-battery hub motor rear wheel with 10-speed pedal-assist cassette and 190 mm disc rotor.'
        : 'Pure non-electric 26-inch wire-laced recumbent rear wheel with mechanical 10-speed freehub cassette and 190 mm disc rotor.',
      rwG,
      [-0.54, 0.0, 0],
      {
        [`${pfx}_drivetrain`]: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      }
    );
  }

  // =========================================================================
  // 4. TRUE 1P & 2P INLINE TANDEM RECLINED BREATHABLE MESH BUCKET SEAT(S)
  //    (Skipped cleanly when hideDefaultSeats=true so aeroModularKit bolts its quilted seats on!)
  // =========================================================================
  if (!hideDefaultSeats) {
    const seatG = new THREE.Group();
    pilotHeadrestTop = buildRecumbentMeshBucketSeatUnit(seatG, m, {
      dx: 0,
      dy: 0,
      spineY: 0.28,
      rearAnchorX: isTwoSeater ? (aeroRecline ? -0.44 : -0.42) : -0.42,
      rearAnchorY: isTwoSeater && aeroRecline ? 0.49 : 0.56,
      rearAnchorZ: 0.055,
      aeroRecline,
    });

    if (isTwoSeater) {
      // Matching 2nd inline recumbent mesh bucket seat behind pilot (+30 mm elevated stadium sightline!)
      stokerHeadrestTop = buildRecumbentMeshBucketSeatUnit(seatG, m, {
        dx: -0.61,
        dy: 0.03,
        spineY: couplerY,
        rearAnchorX: -0.42 + sx,
        rearAnchorY: 0.56,
        rearAnchorZ: 0.055,
        aeroRecline,
      });

      // Stoker lateral grab handles mounted cleanly to the 2nd seat rails (tucked inside ±0.295 m Model Y waist!)
      const grabZ = aeroRecline ? 0.195 : 0.21;
      ([-1, 1] as const).forEach((side) => {
        const gz = side * grabZ;
        const railZ = side * 0.132;
        seatG.add(createTubeBetween([-0.63, 0.52, gz], [-0.79, 0.52, gz], 0.011, m.knurledGrip, 10, false));
        seatG.add(createTubeBetween([-0.63, 0.52, gz], [-0.63, 0.36, railZ], 0.0085, m.cncBillet, 8, false));
        seatG.add(createTubeBetween([-0.79, 0.52, gz], [-0.79, 0.38, railZ], 0.0085, m.cncBillet, 8, false));
      });

      // Stoker folding billet footrests / pedals clamped cleanly to mid-coupler (x = -0.22 -> -0.16, y = 0.33, z = ±0.175)
      seatG.add(createTubeBetween([couplerX, couplerY, -0.165], [couplerX, couplerY, 0.165], 0.011, m.anodizedGunmetal, 9, false));
      ([-1, 1] as const).forEach((side) => {
        seatG.add(createTubeBetween([couplerX, couplerY, side * 0.165], [-0.16, 0.33, side * 0.17], 0.0095, m.cncBillet, 8, false));
        const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.018), m.anodizedGunmetal);
        clevis.position.set(-0.16, 0.33, side * 0.17);
        seatG.add(clevis);
        const footPad = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.015, 0.056), m.knurledGrip);
        footPad.position.set(-0.16, 0.33, side * 0.198);
        footPad.rotation.z = -0.42;
        footPad.castShadow = true;
        seatG.add(footPad);
      });
    }

    registerLabelAnchor(ctx, {
      id: `${pfx}_seat_mesh`,
      partId: `${pfx}_seat`,
      label: isTwoSeater ? '2P Inline Tandem Mesh Bucket Seats' : 'Reclined Mesh Bucket Seat',
      detail: isTwoSeater
        ? 'Matching pilot + elevated (+30 mm) stoker breathable mesh recumbent buckets with grab handles & folding footrests.'
        : 'Breathable S-curved recumbent mesh bucket with padded headrest & aluminum side rails.',
      category: 'Bodywork',
      targetObject: seatG,
      localOffset: isTwoSeater ? [-0.78, 0.56, 0] : [-0.36, aeroRecline ? 0.52 : 0.58, 0],
      leaderDir: [-0.4, 0.9, 0.2],
    });
    ctx.registerPart(
      `${pfx}_seat`,
      isTwoSeater ? '2P Inline Tandem Mesh Recumbent Seats' : 'Ergonomic Mesh Recumbent Seat',
      isTwoSeater ? 'Custom 2-Seater' : 'Bodywork',
      isTwoSeater
        ? 'Inline dual reclined breathable mesh recumbent bucket seats (+30 mm stadium stoker elevation) with aluminum rails, side grab handles, and folding footrests.'
        : 'Reclined breathable mesh recumbent bucket seat with lightweight tubular rails and integrated lumbar support.',
      seatG,
      [-0.16, 0.38, 0]
    );
  }

  // =========================================================================
  // 5. UNDER-SEAT SIDE-STICK STEERING, LIVE ACKERMANN TIE-RODS & 3-WHEEL BRAKE LINES
  // =========================================================================
  const barG = new THREE.Group();
  const bridgeHalfZ = Math.max(0.185, narrowCockpitZ - 0.018);
  barG.add(createTubeBetween([stickBaseX, 0.275, -bridgeHalfZ], [stickBaseX, 0.275, bridgeHalfZ], 0.011, m.frameBlack, 9, false));
  barG.add(createTubeBetween([stickBaseX, 0.275, 0], [stickBaseX, 0.295, 0], 0.012, m.frameBlack, 9, false));

  const tieRods: Array<{
    mesh: THREE.Mesh;
    bellPivot: Vec3Tuple;
    bellArmLocal: Vec3Tuple;
    kpPivot: Vec3Tuple;
    kpArmLocal: Vec3Tuple;
    collar: THREE.Mesh;
  }> = [];

  ([-1, 1] as const).forEach((s) => {
    const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 1, 8), m.matteBlack);
    rodMesh.castShadow = true;
    barG.add(rodMesh);
    const heimCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.012, 8), m.cncBillet);
    barG.add(heimCollar);
    tieRods.push({
      mesh: rodMesh,
      bellPivot: [stickBaseX, 0.275, s * bridgeHalfZ],
      bellArmLocal: [0.02, 0, -s * 0.03],
      kpPivot: [frontX, frontY, s * kingpinHalf],
      kpArmLocal: [-0.055, -0.01, -s * 0.01],
      collar: heimCollar,
    });

    // Upright joystick handlebar rising beside rider hips (explicit bar_left / bar_right role)
    const joySteerG = new THREE.Group();
    barG.add(joySteerG);
    ctx.addSteeringTarget?.({
      group: joySteerG,
      pivotLocal: [stickBaseX, 0.275, s * bridgeHalfZ],
      axisLocal: [0, 1, 0],
      gain: 0.85,
      role: s > 0 ? 'bar_left' : 'bar_right',
    });

    // Bellcrank arm linking joystick base to tie-rod heim
    joySteerG.add(
      createTubeBetween(
        [stickBaseX, 0.275, s * bridgeHalfZ],
        [stickBaseX + 0.02, 0.275, s * (bridgeHalfZ - 0.03)],
        0.008,
        m.frameBlack,
        8,
        false
      )
    );
    const midY = (0.275 + stickGripY) * 0.5;
    joySteerG.add(
      createCurvedTube(
        [
          [stickBaseX, 0.275, s * bridgeHalfZ],
          [(stickBaseX + stickGripX) * 0.5, midY, s * (narrowCockpitZ + 0.006)],
          [stickGripX, stickGripY + 0.04, s * narrowCockpitZ],
        ],
        0.0115,
        m.frameBlack,
        10,
        7
      )
    );
    const foamGrip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0155, 0.0155, 0.125, 8),
      m.knurledGrip
    );
    foamGrip.rotation.z = -0.18;
    foamGrip.position.set(stickGripX, stickGripY, s * narrowCockpitZ);
    joySteerG.add(foamGrip);

    const gripCap = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 5), m.cncBillet);
    gripCap.scale.set(1, 0.55, 1);
    gripCap.position.set(stickGripX + 0.011, stickGripY + 0.062, s * narrowCockpitZ);
    joySteerG.add(gripCap);

    // Master cylinder reservoir collar & ergonomic hydraulic brake lever
    const leverClamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.016, 10),
      m.anodizedGunmetal
    );
    leverClamp.rotation.z = -0.18;
    leverClamp.position.set(stickGripX + 0.003, stickGripY - 0.01, s * narrowCockpitZ);
    joySteerG.add(leverClamp);

    const masterBody = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 0.016), m.anodizedGunmetal);
    masterBody.position.set(stickGripX + 0.016, stickGripY - 0.012, s * narrowCockpitZ);
    joySteerG.add(masterBody);

    joySteerG.add(
      createCurvedTube(
        [
          [stickGripX + 0.017, stickGripY - 0.008, s * narrowCockpitZ],
          [stickGripX + 0.047, stickGripY - 0.025, s * narrowCockpitZ],
          [stickGripX + 0.057, stickGripY - 0.058, s * narrowCockpitZ],
        ],
        0.0048,
        m.cncBillet,
        8,
        6,
        false
      )
    );

    // CONTINUOUS FRONT HYDRAULIC BRAKE LINE:
    // Master cylinder -> down side-stick -> P-clamped along crossbeam -> front kingpin caliper banjo [0.294, 0.346, ±0.373]
    barG.add(
      createCableHarness(
        [
          [stickGripX + 0.018, stickGripY - 0.018, s * narrowCockpitZ],
          [stickBaseX + 0.016, 0.335, s * (bridgeHalfZ - 0.018)],
          [0.16, 0.282, s * 0.125],
          [0.275, 0.292, s * 0.155],
          [0.312, 0.278, s * 0.275],
          [0.304, 0.322, s * 0.348],
          [0.294, 0.346, s * (trackHalf - 0.072)],
        ],
        0.0028,
        m.matteBlack,
        [
          [0.275, 0.292, s * 0.155],
          [0.312, 0.278, s * 0.275],
        ],
        m.cncBillet
      )
    );

    joySteerG.add(
      createHardwareFasteners(
        [{ pos: [stickGripX + 0.01, stickGripY + 0.002, s * (narrowCockpitZ + 0.01)], dir: [0, 0, s] }],
        0.004,
        0.0038,
        m.cncBillet
      )
    );
  });

  // CONTINUOUS REAR HYDRAULIC BRAKE LINE (non-drive -Z side):
  // Left-side (-Z) lever master port -> spine flank P-clamps -> 2P coupler clamps -> left rear stay -> rear caliper banjo [-0.703 + sx, 0.413, -0.072]
  const rearBrakePts: Vec3Tuple[] = [
    [stickGripX + 0.015, stickGripY - 0.022, -narrowCockpitZ],
    [stickBaseX - 0.008, 0.315, -(bridgeHalfZ - 0.022)],
    [-0.1, 0.278, -0.036],
    [couplerX, couplerY, -0.045],
  ];
  const rearBrakeClamps: Vec3Tuple[] = [
    [-0.1, 0.278, -0.036],
    [couplerX, couplerY, -0.045],
  ];
  if (isTwoSeater) {
    rearBrakePts.push([-0.53, couplerY, -0.036], [couplerX + sx, couplerY, -0.045]);
    rearBrakeClamps.push([-0.53, couplerY, -0.036], [couplerX + sx, couplerY, -0.045]);
  }
  if (isHublessRear) {
    // Route cleanly >= 14 mm above hubless swingarm top (y=0.379) & clear of bulkhead/pivot bearings -> inner stator caliper banjo
    rearBrakePts.push(
      [hublessPivotX - 0.031, 0.396, -0.116],
      [(hublessPivotX + rearAxle[0]) * 0.5, 0.396, -0.12],
      [rearAxle[0] - 0.209, rearAxle[1] + 0.055, -0.082]
    );
    rearBrakeClamps.push([(hublessPivotX + rearAxle[0]) * 0.5, 0.396, -0.12]);
  } else {
    rearBrakePts.push(
      [-0.36 + sx, 0.339, -0.099],
      [-0.58 + sx, 0.344, -0.098],
      [rearAxle[0] + 0.092, 0.368, -0.098],
      [rearAxle[0] + 0.077, 0.413, -0.072]
    );
    rearBrakeClamps.push([-0.58 + sx, 0.344, -0.098]);
  }
  barG.add(createCableHarness(rearBrakePts, 0.0028, m.matteBlack, rearBrakeClamps, m.cncBillet));

  const gUp = new THREE.Vector3(0, 1, 0);
  const gP0 = new THREE.Vector3();
  const gP1 = new THREE.Vector3();
  const gDir = new THREE.Vector3();
  const updateLinkage = (steerRad: number) => {
    const theta = steerRad * 0.85;
    const ca = Math.cos(theta);
    const sa = Math.sin(theta);
    for (const r of tieRods) {
      gP0.set(
        r.bellPivot[0] + r.bellArmLocal[0] * ca + r.bellArmLocal[2] * sa,
        r.bellPivot[1] + r.bellArmLocal[1],
        r.bellPivot[2] - r.bellArmLocal[0] * sa + r.bellArmLocal[2] * ca
      );
      gP1.set(
        r.kpPivot[0] + r.kpArmLocal[0] * ca + r.kpArmLocal[2] * sa,
        r.kpPivot[1] + r.kpArmLocal[1],
        r.kpPivot[2] - r.kpArmLocal[0] * sa + r.kpArmLocal[2] * ca
      );
      r.collar.position.copy(gP1);
      gDir.subVectors(gP1, gP0);
      r.mesh.position.copy(gP0).add(gP1).multiplyScalar(0.5);
      r.mesh.scale.set(1, Math.max(0.01, gDir.length()), 1);
      r.mesh.quaternion.setFromUnitVectors(gUp, gDir.normalize());
    }
  };
  updateLinkage(0);
  ctx.addLinkageCallback?.(updateLinkage);

  registerLabelAnchor(ctx, {
    id: `${pfx}_bars_sticks`,
    partId: `${pfx}_bars`,
    label: narrowCockpitZ < 0.24 ? 'Narrow-Cockpit USS Side-Sticks' : 'Side-Stick Steering Grips',
    detail: 'Dual under-seat steering joysticks with 3-wheel clamped hydraulic brake lines.',
    category: 'Cockpit',
    targetObject: barG,
    localOffset: [stickGripX, stickGripY, narrowCockpitZ],
    leaderDir: [0.2, 0.8, 0.6],
  });
  registerLabelAnchor(ctx, {
    id: `${pfx}_bars_tierods`,
    partId: `${pfx}_bars`,
    label: 'Ackermann Tie-Rod Linkage',
    detail: 'Live dual tie-rods linking cockpit bellcranks to left & right front kingpins.',
    category: 'Cockpit',
    targetObject: barG,
    localOffset: [0.18, 0.26, -0.26],
    leaderDir: [0.3, -0.3, -0.9],
  });

  ctx.registerPart(
    `${pfx}_bars`,
    narrowCockpitZ < 0.24 ? 'Narrow-Cockpit USS Side-Sticks & 3-Wheel Brakes' : 'Direct Side-Stick Steering Grips',
    'Cockpit',
    'Ergonomic dual under-seat side-stick steering joysticks with live Ackermann tie-rods and continuous P-clamped 3-wheel hydraulic brake lines.',
    barG,
    [0.08, 0.34, 0]
  );

  // =========================================================================
  // 6. TELESCOPING CRANK BOOM & ISO 606 CHAIN (OR 400V DIRECT-DRIVE FOOTREST BOOM)
  // =========================================================================
  if (isHublessRear) {
    const dtG = new THREE.Group();
    const boomG = new THREE.Group();
    boomG.name = `${pfx}_crank_boom`;
    dtG.add(boomG);

    boomG.add(createTubeBetween([0.44, 0.335, 0], [0.56, 0.38, 0], 0.024, m.matteBlack, 12, false));
    const boomDir = new THREE.Vector3(0.12, 0.045, 0).normalize();
    const boomGrease = createGreaseFilmCollar({
      radius: 0.0246,
      width: 0.015,
      color: 0x2b74b8,
      name: `${pfx}_boom_sleeve_grease`,
    });
    boomGrease.position.set(0.494, 0.355, 0);
    boomGrease.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), boomDir);
    boomG.add(boomGrease);

    // Billet dead-pedal footrest crossbar & twin knurled pedal pads aligned to crankCenter [0.56, 0.38, ±0.14]
    boomG.add(createTubeBetween([0.56, 0.38, -0.145], [0.56, 0.38, 0.145], 0.014, m.cncBillet, 10, false));
    ([-0.135, 0.135] as const).forEach((pz) => {
      const deadPad = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.014, 0.078), m.cncBillet);
      deadPad.position.set(0.562, 0.384, pz);
      deadPad.rotation.z = -0.38;
      deadPad.userData.budgetTier = 'standard';
      boomG.add(deadPad);

      const gripStrip = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.004, 0.064), m.knurledGrip);
      gripStrip.position.set(0.558, 0.391, pz);
      gripStrip.rotation.z = -0.38;
      gripStrip.userData.budgetTier = 'standard';
      boomG.add(gripStrip);
    });

    ctx.registerPart(
      `${pfx}_drivetrain`,
      'Telescoping Front Footrest Boom & Billet Dead-Pedals',
      'Drivetrain',
      'Length-adjustable forward receiver boom with CNC billet footrest crossbar and anti-slip dead-pedals for 400V direct-drive hubless propulsion.',
      dtG,
      [0.36, 0.04, 0]
    );
  } else {
  const dtG = new THREE.Group();
  const boomG = new THREE.Group();
  boomG.name = `${pfx}_crank_boom`;
  dtG.add(boomG);

  boomG.add(createTubeBetween([0.44, 0.335, 0], [0.56, 0.38, 0], 0.024, m.matteBlack, 12, false));

  // Synthetic anti-seize PTFE grease collar on telescoping crank-boom slip sleeve
  const boomDir = new THREE.Vector3(0.12, 0.045, 0).normalize();
  const boomGrease = createGreaseFilmCollar({
    radius: 0.0246,
    width: 0.015,
    color: 0x2b74b8,
    name: `${pfx}_boom_sleeve_grease`,
  });
  boomGrease.position.set(0.494, 0.355, 0);
  boomGrease.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), boomDir);
  boomG.add(boomGrease);

  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.095, 10), m.matteBlack);
  bb.rotation.x = Math.PI / 2;
  bb.position.set(0.56, 0.38, 0);
  boomG.add(bb);

  // Sealed BSA68/T47 bottom-bracket cartridge bearing (exposed non-drive side) + anti-seize PTFE grease collar (drive side)
  const bbBrgNds = createPrecisionBallBearing({
    outerR: 0.0272,
    innerR: 0.0114,
    width: 0.007,
    sealColor: 0x1d4ed8,
    showGrease: true,
    greaseColor: 0xc88b2e,
    name: `${pfx}_bb_bearing_nds`,
  });
  bbBrgNds.position.set(0.56, 0.38, -0.0525);
  boomG.add(bbBrgNds);

  // Matte Viton O-ring seal guarding the BB shell bearing interface
  boomG.add(
    createOringSealRing({
      radius: 0.025,
      tubeR: 0.0012,
      pos: [0.56, 0.38, -0.0565],
      axis: [0, 0, -1],
      name: `${pfx}_bb_shell_oring`,
    })
  );

  const bbGreaseDs = createGreaseFilmCollar({
    radius: 0.0272,
    width: 0.0075,
    color: 0x2b74b8,
    name: `${pfx}_bb_sleeve_grease_ds`,
  });
  bbGreaseDs.position.set(0.56, 0.38, 0.0525);
  boomG.add(bbGreaseDs);

  const armZ = 0.098;
  const pedalZ = 0.145;
  const crankSpin = new THREE.Group();
  crankSpin.position.set(0.56, 0.38, 0);
  boomG.add(crankSpin);
  ctx.setCrankSpin(crankSpin);

  const spindle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, armZ * 2 + 0.01, 10),
    m.steel
  );
  spindle.rotation.x = Math.PI / 2;
  crankSpin.add(spindle);

  const isoPitch = 0.0127;
  const gFrontR = isoPitch / (2 * Math.sin(Math.PI / 48));
  const gRearR = isoPitch / (2 * Math.sin(Math.PI / 16));
  const gIdlerR = isoPitch / (2 * Math.sin(Math.PI / 10));
  const gJockeyR = isoPitch / (2 * Math.sin(Math.PI / 8));

  const ring = new THREE.Mesh(buildSprocketGeometry(gFrontR, 48, 0.0032), m.matteBlack);
  ring.position.z = chainZ;
  ring.castShadow = true;
  crankSpin.add(ring);

  // 5-arm cutout crank spider & chainring bolts
  const spiderArms = 5;
  const spiderOuter: Array<[number, number]> = [];
  for (let i = 0; i < spiderArms * 2; i++) {
    const a = (i / (spiderArms * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.078 : 0.036;
    spiderOuter.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const centerHole: Array<[number, number]> = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    centerHole.push([Math.cos(a) * 0.018, Math.sin(a) * 0.018]);
  }
  const spiderMesh = createTrussPlateWithCutouts(spiderOuter, [centerHole], 0.006, m.anodizedGunmetal);
  spiderMesh.position.z = chainZ + 0.005;
  crankSpin.add(spiderMesh);

  const ringBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  for (let i = 0; i < spiderArms; i++) {
    const a = (i / spiderArms) * Math.PI * 2;
    ringBolts.push({
      pos: [Math.cos(a) * 0.064, Math.sin(a) * 0.064, chainZ + 0.009],
      dir: [0, 0, 1],
    });
  }
  crankSpin.add(createHardwareFasteners(ringBolts, 0.0042, 0.0038, m.cncBillet));

  const ringBash = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.0048, 5, 16), m.cncBillet);
  ringBash.position.z = chainZ + 0.005;
  crankSpin.add(ringBash);

  const gArmLen = 0.155;
  ([1, -1] as const).forEach((side) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.024, gArmLen, 0.012), m.frameBlack);
    arm.position.set(0, side * (gArmLen * 0.45), side * armZ);
    crankSpin.add(arm);

    const pSpindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, Math.abs(pedalZ - armZ) + 0.02, 8),
      m.steel
    );
    pSpindle.rotation.x = Math.PI / 2;
    pSpindle.position.set(0, side * (gArmLen * 0.9), side * ((armZ + pedalZ) * 0.5));
    crankSpin.add(pSpindle);

    const pPivot = new THREE.Group();
    pPivot.position.set(0, side * (gArmLen * 0.9), side * pedalZ);
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.078), m.matteBlack);
    pBody.castShadow = true;
    pPivot.add(pBody);
    crankSpin.add(pPivot);
    ctx.addPedalCounter(pPivot);
  });

  // Under-seat multi-idler ISO 606 roller chain routing (scales cleanly to 2P stretch!)
  const frontIdlerPos: [number, number] = [0.34, 0.245];
  const midIdlerPos: [number, number] = [-0.18, 0.235];
  const tandemIdlerPos: [number, number] = [-0.78, 0.235];
  const retPulleyPos: [number, number] = [0.24, 0.192];
  const derTopPos: [number, number] = [rearAxle[0] + 0.012, rearAxle[1] - 0.058];
  const derBotPos: [number, number] = [rearAxle[0] + 0.028, rearAxle[1] - 0.116];

  const rearSprocket = new THREE.Mesh(buildSprocketGeometry(gRearR, 16, 0.0028), m.matteBlack);
  rearSprocket.position.set(rearAxle[0], rearAxle[1], chainZ);
  rearSprocket.castShadow = true;
  rearSprocket.userData.isNonSolidHelper = true;
  dtG.add(rearSprocket);

  const mountPowerIdler = (ix: number, iy: number, spineY: number): THREE.Group => {
    const idlerSpin = new THREE.Group();
    idlerSpin.position.set(ix, iy, chainZ);
    const toothWheel = new THREE.Mesh(buildSprocketGeometry(gIdlerR, 10, 0.003), m.matteBlack);
    toothWheel.castShadow = true;
    idlerSpin.add(toothWheel);
    [-0.0055, 0.0055].forEach((fz) => {
      const flange = new THREE.Mesh(
        new THREE.CylinderGeometry(gIdlerR + 0.0045, gIdlerR + 0.0045, 0.002, 10),
        m.cncBillet
      );
      flange.rotation.x = Math.PI / 2;
      flange.position.z = fz;
      idlerSpin.add(flange);
    });
    dtG.add(idlerSpin);

    const spineLug = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.046), m.cncBillet);
    spineLug.position.set(ix, spineY, 0.02);
    dtG.add(spineLug);
    const dropH = Math.abs(spineY - iy) + 0.018;
    const dropArm = new THREE.Mesh(new THREE.BoxGeometry(0.018, dropH, 0.012), m.cncBillet);
    dropArm.position.set(ix, (spineY + iy) * 0.5, 0.04);
    dtG.add(dropArm);
    const stubAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, chainZ - 0.034 + 0.012, 8), m.steel);
    stubAxle.rotation.x = Math.PI / 2;
    stubAxle.position.set(ix, iy, (0.04 + chainZ + 0.01) * 0.5);
    dtG.add(stubAxle);
    return idlerSpin;
  };

  const frontIdlerSpin = mountPowerIdler(frontIdlerPos[0], frontIdlerPos[1], 0.3);
  const midIdlerSpin = mountPowerIdler(midIdlerPos[0], midIdlerPos[1], 0.28);
  const tandemIdlerSpin = isTwoSeater ? mountPowerIdler(tandemIdlerPos[0], tandemIdlerPos[1], couplerY) : null;

  // Lower return chain guide pulley + inboard billet hanger
  const retPulleySpin = new THREE.Group();
  retPulleySpin.position.set(retPulleyPos[0], retPulleyPos[1], chainZ);
  retPulleySpin.add(new THREE.Mesh(buildSprocketGeometry(gJockeyR, 8, 0.003), m.matteBlack));
  [-0.005, 0.005].forEach((fz) => {
    const fl = new THREE.Mesh(
      new THREE.CylinderGeometry(gJockeyR + 0.0035, gJockeyR + 0.0035, 0.0018, 10),
      m.anodizedGunmetal
    );
    fl.rotation.x = Math.PI / 2;
    fl.position.z = fz;
    retPulleySpin.add(fl);
  });
  dtG.add(retPulleySpin);
  const retLug = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, 0.046), m.cncBillet);
  retLug.position.set(retPulleyPos[0], 0.286, 0.02);
  dtG.add(retLug);
  const retDrop = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.286 - retPulleyPos[1] + 0.016, 0.01), m.cncBillet);
  retDrop.position.set(retPulleyPos[0], (0.286 + retPulleyPos[1]) * 0.5, 0.04);
  dtG.add(retDrop);
  const retAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, chainZ - 0.034 + 0.01, 8), m.steel);
  retAxle.rotation.x = Math.PI / 2;
  retAxle.position.set(retPulleyPos[0], retPulleyPos[1], (0.04 + chainZ + 0.009) * 0.5);
  dtG.add(retAxle);

  // Low-friction PTFE return chain guide tubes (extends cleanly along 2P stretch!)
  dtG.add(createTubeBetween([-0.42 + sx, 0.188, chainZ], [0.18, 0.176, chainZ], 0.008, m.matteBlack, 8, false));
  const clipXs = isTwoSeater ? [midIdlerPos[0], tandemIdlerPos[0]] : [midIdlerPos[0]];
  clipXs.forEach((cx) => {
    const clipV = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.06, 0.008), m.cncBillet);
    clipV.position.set(cx, 0.209, 0.04);
    dtG.add(clipV);
    const clipH = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, chainZ - 0.035), m.cncBillet);
    clipH.position.set(cx, 0.183, (0.04 + chainZ) * 0.5);
    dtG.add(clipH);
  });

  dtG.add(createTubeBetween([0.36, 0.205, chainZ], [0.47, 0.242, chainZ], 0.008, m.matteBlack, 8, false));
  const fwdClipV = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.048, 0.008), m.cncBillet);
  fwdClipV.position.set(0.35, 0.225, 0.04);
  dtG.add(fwdClipV);
  const fwdClipH = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.01, chainZ - 0.035), m.cncBillet);
  fwdClipH.position.set(0.36, 0.205, (0.04 + chainZ) * 0.5);
  dtG.add(fwdClipH);

  // Rear 10-speed derailleur hanger, parallelogram body, outer cage & twin toothed jockey pulleys
  dtG.add(
    createTubeBetween(
      [rearAxle[0], rearAxle[1], rearDropHalf],
      [rearAxle[0] + 0.008, rearAxle[1] - 0.032, 0.095],
      0.007,
      m.cncBillet,
      6,
      false
    )
  );
  dtG.add(
    createTubeBetween(
      [rearAxle[0] + 0.008, rearAxle[1] - 0.032, 0.095],
      [derTopPos[0], derTopPos[1], chainZ + 0.012],
      0.008,
      m.matteBlack,
      6,
      false
    )
  );
  const derCage = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.072, 0.008), m.matteBlack);
  derCage.position.set((derTopPos[0] + derBotPos[0]) * 0.5, (derTopPos[1] + derBotPos[1]) * 0.5, chainZ + 0.01);
  derCage.rotation.z = 0.27;
  dtG.add(derCage);

  const derTopSpin = new THREE.Mesh(buildSprocketGeometry(gJockeyR, 8, 0.0028), m.matteBlack);
  derTopSpin.position.set(derTopPos[0], derTopPos[1], chainZ);
  dtG.add(derTopSpin);

  const derBotSpin = new THREE.Mesh(buildSprocketGeometry(gJockeyR, 8, 0.0028), m.matteBlack);
  derBotSpin.position.set(derBotPos[0], derBotPos[1], chainZ);
  dtG.add(derBotSpin);

  const pulleyChain: ChainPulleySpec[] = [
    { cx: 0.56, cy: 0.38, r: gFrontR, dir: -1 },
    { cx: retPulleyPos[0], cy: retPulleyPos[1], r: gJockeyR, dir: -1, spinMesh: retPulleySpin },
    { cx: derBotPos[0], cy: derBotPos[1], r: gJockeyR, dir: -1, spinMesh: derBotSpin },
    { cx: derTopPos[0], cy: derTopPos[1], r: gJockeyR, dir: 1, spinMesh: derTopSpin },
    { cx: rearAxle[0], cy: rearAxle[1], r: gRearR, dir: -1, spinMesh: rearSprocket },
    ...(isTwoSeater && tandemIdlerSpin
      ? [{ cx: tandemIdlerPos[0], cy: tandemIdlerPos[1], r: gIdlerR, dir: 1 as const, spinMesh: tandemIdlerSpin }]
      : []),
    { cx: midIdlerPos[0], cy: midIdlerPos[1], r: gIdlerR, dir: 1, spinMesh: midIdlerSpin },
    { cx: frontIdlerPos[0], cy: frontIdlerPos[1], r: gIdlerR, dir: 1, spinMesh: frontIdlerSpin },
  ];

  dtG.add(
    createRecumbentMultiIdlerChainLoop(
      pulleyChain,
      chainZ,
      m.matteBlack,
      m.steel,
      gRearR,
      isTwoSeater,
      ctx
    )
  );

  // Routed shift housing loom through boom entry, front T-junction, coupler & rear stay grommets
  const shiftPts: Vec3Tuple[] = [
    [0.54, 0.355, 0.024],
    [0.452, 0.337, 0.038],
    [0.31, 0.282, 0.053],
    [couplerX, couplerY - 0.002, 0.045],
  ];
  const shiftClamps: Vec3Tuple[] = [
    [0.31, 0.282, 0.053],
    [couplerX, couplerY - 0.002, 0.045],
  ];
  if (isTwoSeater) {
    shiftPts.push([-0.55, 0.262, 0.032], [couplerX + sx, couplerY - 0.002, 0.045]);
    shiftClamps.push([-0.55, 0.262, 0.032], [couplerX + sx, couplerY - 0.002, 0.045]);
  }
  shiftPts.push(
    [-0.36 + sx, 0.339, 0.099],
    [rearAxle[0] + 0.014, rearAxle[1] - 0.03, chainZ + 0.008]
  );
  dtG.add(createCableHarness(shiftPts, 0.0032, m.matteBlack, shiftClamps, m.cncBillet));

  registerLabelAnchor(ctx, {
    id: `${pfx}_dt_boom`,
    partId: `${pfx}_drivetrain`,
    label: 'Telescoping Front Boom',
    detail: 'Length-adjustable anodized front boom synced to live Bike Fit leg length.',
    category: 'Drivetrain',
    targetObject: dtG,
    localOffset: [0.51, 0.36, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  registerLabelAnchor(ctx, {
    id: `${pfx}_dt_crank`,
    partId: `${pfx}_drivetrain`,
    label: '48T Forward Crankset',
    detail: '5-arm CNC spider crankset with bash guard and platform pedals.',
    category: 'Drivetrain',
    targetObject: dtG,
    localOffset: [0.56, 0.38, 0.08],
    leaderDir: [0.8, 0.4, 0.4],
  });
  registerLabelAnchor(ctx, {
    id: `${pfx}_dt_chain`,
    partId: `${pfx}_drivetrain`,
    label: isTwoSeater ? 'Triple-Idler 2P Chain Drive' : 'Dual-Idler Under-Seat Chain Drive',
    detail: 'ISO 12.7 mm roller chain routed below crossbeam & seat(s) via CNC toothed idlers and PTFE sleeves.',
    category: 'Drivetrain',
    targetObject: dtG,
    localOffset: [0.34, 0.245, chainZ],
    leaderDir: [0.1, -0.6, 0.8],
  });

  ctx.registerPart(
    `${pfx}_drivetrain`,
    isTwoSeater ? 'Telescoping Boom & 2P Long-Chain Drive' : 'Telescoping Boom & Long-Chain Drive',
    'Drivetrain',
    'Forward-mounted 48T alloy crankset on telescoping Bike-Fit boom with under-seat toothed CNC idlers, PTFE return sleeves, and 10-speed rear derailleur.',
    dtG,
    [0.36, 0.04, 0.28]
  );
  }

  return {
    stretch,
    isTwoSeater,
    rearDrivetrainMode,
    rearAxle,
    hardpoints,
    rearRackBosses,
    pilotHeadrestTop,
    stokerHeadrestTop,
  };
}
