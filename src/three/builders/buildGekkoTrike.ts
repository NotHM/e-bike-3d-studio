import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildExtendedTwoSeater,
  buildSprocketGeometry,
  createCableHarness,
  createChamferedEnclosure,
  createCurvedTube,
  createFatWheel,
  createHardwareFasteners,
  createHydraulicCaliper,
  createTrussPlateWithCutouts,
  createTubeBetween,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  registerSteerableSubgroup,
  registerSubgroupExplode,
  wrapPartSteerPivot,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';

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
 * for dual-idler under-seat recumbent drivetrains. Every straight run is solved
 * analytically tangent to both adjacent pitch circles with zero CatmullRom drift.
 */
function createRecumbentMultiIdlerChainLoop(
  pulleys: ChainPulleySpec[],
  z: number,
  plateMat: THREE.Material,
  rollerMat: THREE.Material,
  rearWheelRadius: number,
  animatedCtx?: BuildContext
): THREE.Group {
  const g = new THREE.Group();
  const n = pulleys.length;
  const isoPitch = 0.0127;
  const twoPi = Math.PI * 2;

  // Solve exact tangent angle & entry/exit contact points between consecutive pulleys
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
    const sinArg = Math.max(-0.98, Math.min(0.98, (a.dir * a.r - b.dir * b.r) / Math.max(1e-5, dist)));
    const alpha = phi + Math.asin(sinArg);
    tanAngles.push(alpha);

    const nA = alpha - a.dir * (Math.PI * 0.5);
    const nB = alpha - b.dir * (Math.PI * 0.5);
    pOut.push([a.cx + Math.cos(nA) * a.r, a.cy + Math.sin(nA) * a.r]);
    pIn.push([b.cx + Math.cos(nB) * b.r, b.cy + Math.sin(nB) * b.r]);
  }

  // Build piecewise exact arc + straight-line segments around the full closed loop
  const segments: ChainPathSeg[] = [];
  let totalLen = 0;
  for (let i = 0; i < n; i++) {
    const p = pulleys[i];
    const prevIdx = (i - 1 + n) % n;
    const aIn = tanAngles[prevIdx] - p.dir * (Math.PI * 0.5);
    const aOut = tanAngles[i] - p.dir * (Math.PI * 0.5);
    let sweep: number;
    if (p.dir === 1) {
      sweep = ((aOut - aIn) % twoPi + twoPi) % twoPi;
    } else {
      sweep = -(((aIn - aOut) % twoPi + twoPi) % twoPi);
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

  // Sample exact piecewise path for continuous inner structural core tube
  const corePts: THREE.Vector3[] = [];
  const tmpSample = { x: 0, y: 0, angle: 0 };
  for (const seg of segments) {
    if (seg.type === 'arc') {
      const steps = Math.max(3, Math.ceil((Math.abs(seg.sweep) * 18) / Math.PI));
      for (let k = 0; k < steps; k++) {
        const a = seg.a0 + seg.sweep * (k / steps);
        corePts.push(new THREE.Vector3(seg.cx + Math.cos(a) * seg.r, seg.cy + Math.sin(a) * seg.r, z));
      }
    } else {
      const steps = Math.max(2, Math.ceil(seg.len / 0.14));
      for (let k = 0; k < steps; k++) {
        const f = k / steps;
        corePts.push(
          new THREE.Vector3(
            seg.x0 + (seg.x1 - seg.x0) * f,
            seg.y0 + (seg.y1 - seg.y0) * f,
            z
          )
        );
      }
    }
  }
  const coreCurve = new THREE.CatmullRomCurve3(corePts, true, 'chordal', 0.05);
  const coreTube = new THREE.Mesh(
    new THREE.TubeGeometry(coreCurve, 72, 0.0022, 4, true),
    plateMat
  );
  coreTube.castShadow = true;
  g.add(coreTube);

  // Even integer ISO 12.70 mm roller link count (lean instanced geometry)
  const linkCount = Math.max(48, Math.min(320, 2 * Math.round(totalLen / (2 * isoPitch))));
  const plateGeo = new THREE.BoxGeometry(isoPitch * 0.94, 0.0098, 0.0012);
  const plateInst = new THREE.InstancedMesh(plateGeo, rollerMat, linkCount * 2);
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

export function buildGekkoTrike(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const frontX = 0.36;
  const frontY = 0.26;
  const trackHalf = 0.445;
  const kingpinHalf = 0.345;
  const rearDropHalf = 0.108;
  const rearAxle: Vec3Tuple = [-0.78, 0.33, 0];

  // 1. Acid-Lime Hydroformed Aluminum Cross-Frame
  const frameG = new THREE.Group();
  // Main hydroformed spine boom sloping forward toward telescoping crank boom & back to seat pivot
  frameG.add(
    createCurvedTube(
      [
        [0.48, 0.345, 0],
        [0.34, 0.3, 0],
        [-0.14, 0.27, 0],
        [-0.34, 0.34, 0],
      ],
      0.03,
      m.limeAnodized,
      26,
      14
    )
  );

  // Rearward-bowed transverse hydroformed front crossbeam + forward kingpin clevis arms
  // Clears both 20" front wheels & 180mm inward rotors cleanly at 0° AND ±25° steering lock
  frameG.add(
    createCurvedTube(
      [
        [frontX - 0.045, 0.265, -0.32],
        [0.305, 0.295, 0],
        [frontX - 0.045, 0.265, 0.32],
      ],
      0.021,
      m.limeAnodized,
      22,
      12
    )
  );

  // Forward kingpin clevis arms, steerable kingpin knuckles, Ackermann arms, stub axles & slotted disc calipers
  [-1, 1].forEach((side) => {
    const zKing = side * kingpinHalf;
    // Short forward-outward machined clevis arm from bowed crossbeam to kingpin pivot
    frameG.add(
      createTubeBetween(
        [frontX - 0.045, 0.265, side * 0.32],
        [frontX, 0.265, zKing],
        0.013,
        m.limeAnodized,
        8
      )
    );

    const knuckleSteerG = new THREE.Group();
    frameG.add(knuckleSteerG);
    registerSteerableSubgroup(
      ctx,
      knuckleSteerG,
      [frontX, frontY, zKing],
      [-0.015, 0.1, 0],
      0.85
    );
    // Kingpin steering barrel (100mm inboard of wheel center, cleanly clearing 60mm tire & 180mm rotor)
    knuckleSteerG.add(
      createTubeBetween(
        [frontX, 0.22, zKing],
        [frontX - 0.015, 0.32, zKing],
        0.013,
        m.matteBlack,
        10
      )
    );
    // Stub axle out to front wheel hub
    knuckleSteerG.add(
      createTubeBetween(
        [frontX, frontY, zKing],
        [frontX, frontY, side * trackHalf],
        0.012,
        m.matteBlack,
        10
      )
    );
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
    // CNC inboard brake caliper bracket arm from kingpin barrel to caliper mount ears (stays inboard of rotor)
    knuckleSteerG.add(
      createTubeBetween(
        [frontX - 0.009, frontY + 0.048, zKing],
        [frontX - 0.054, frontY + 0.058, side * (trackHalf - 0.082)],
        0.006,
        m.matteBlack,
        8,
        false
      )
    );
    // Slotted twin-piston hydraulic caliper straddling inward 180mm rotor at z = ±(trackHalf - 0.072), r = 0.083m
    const fCal = createHydraulicCaliper(m.matteBlack, m.steel);
    fCal.position.set(frontX - 0.058, frontY + 0.0595, side * (trackHalf - 0.072));
    fCal.rotation.z = Math.atan2(0.0595, -0.058) - Math.PI / 2;
    knuckleSteerG.add(fCal);
  });

  // Widened acid-lime rear triangle stays (±0.108m dropouts) + chainstay yoke & folding hinge bridge
  frameG.add(createTubeBetween([-0.32, 0.34, -0.072], [-0.32, 0.34, 0.072], 0.016, m.limeAnodized, 10));
  [-1, 1].forEach((side) => {
    const zDrop = side * rearDropHalf;
    frameG.add(
      createTubeBetween([-0.32, 0.34, side * 0.072], [rearAxle[0], rearAxle[1], zDrop], 0.016, m.limeAnodized, 10)
    );
    frameG.add(
      createTubeBetween([-0.42, 0.56, side * 0.055], [rearAxle[0], rearAxle[1], zDrop], 0.013, m.limeAnodized, 10)
    );
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.044, 0.012), m.limeAnodized);
    drop.position.set(rearAxle[0], rearAxle[1], zDrop);
    frameG.add(drop);
  });
  frameG.add(createTubeBetween([-0.42, 0.56, -0.055], [-0.42, 0.56, 0.055], 0.014, m.limeAnodized));
  frameG.add(createTubeBetween([-0.34, 0.34, 0], [-0.42, 0.56, -0.055], 0.014, m.limeAnodized));
  frameG.add(createTubeBetween([-0.34, 0.34, 0], [-0.42, 0.56, 0.055], 0.014, m.limeAnodized));

  // Laser-cut hydroformed acid-lime gussets at crossbeam T-junction & rear folding hinge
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
    0.092,
    m.limeAnodized
  );
  frontGusset.position.set(0.31, 0.295, 0);
  frameG.add(frontGusset);

  const rearGusset = createTrussPlateWithCutouts(
    [
      [-0.05, -0.038],
      [0.048, -0.038],
      [0.034, 0.048],
      [-0.038, 0.044],
    ],
    [
      [
        [-0.016, -0.012],
        [0.016, -0.012],
        [0.01, 0.016],
        [-0.012, 0.014],
      ],
    ],
    0.064,
    m.limeAnodized
  );
  rearGusset.position.set(-0.37, 0.42, 0);
  frameG.add(rearGusset);

  // Folding hinge hardware fasteners
  frameG.add(
    createHardwareFasteners(
      [
        { pos: [-0.37, 0.42, 0.034], dir: [0, 0, 1] },
        { pos: [-0.37, 0.42, -0.034], dir: [0, 0, -1] },
        { pos: [0.31, 0.295, 0.048], dir: [0, 0, 1] },
        { pos: [0.31, 0.295, -0.048], dir: [0, 0, -1] },
      ],
      0.0052,
      0.0048,
      m.anodizedGunmetal
    )
  );

  // Signature Model 08 graphics along main front boom & rear stays
  [-0.031, 0.031].forEach((z) => {
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.038), m.neutralPlateLight);
    decal.userData.isDecal = true;
    decal.position.set(0.49, 0.338, z);
    decal.rotation.z = 0.25;
    if (z < 0) decal.rotation.y = Math.PI;
    frameG.add(decal);
  });

  // Rear IS-mount brake caliper bracket + slotted hydraulic caliper aligned cleanly to z = -0.072
  frameG.add(
    createTubeBetween(
      [-0.715, 0.372, -0.098],
      [rearAxle[0] + 0.052, rearAxle[1] + 0.071, -0.082],
      0.006,
      m.matteBlack,
      8,
      false
    )
  );
  const rCal = createHydraulicCaliper(m.matteBlack, m.steel);
  rCal.position.set(rearAxle[0] + 0.052, rearAxle[1] + 0.071, -0.072);
  rCal.rotation.z = Math.atan2(0.071, 0.052) - Math.PI / 2;
  frameG.add(rCal);

  registerLabelAnchor(ctx, {
    id: 'm08_frame_spine',
    partId: 'm08_frame',
    label: 'Hydroformed Lime Spine',
    detail: 'Main central aluminum spine tube supporting rider and crank boom.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.1, 0.28, 0],
    leaderDir: [0.2, -0.8, 0.5],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_frame_crossbeam',
    partId: 'm08_frame',
    label: 'Transverse Steering Beam',
    detail: 'Curved front crossbeam out to left and right steering kingpins.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.34, 0.285, 0.2],
    leaderDir: [0.4, 0.4, 0.8],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_frame_hinge',
    partId: 'm08_frame',
    label: 'Folding Hinge Gusset',
    detail: 'Laser-cut reinforced folding pivot junction behind the seat.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.37, 0.42, 0.036],
    leaderDir: [-0.2, 0.6, 0.8],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_frame_stays',
    partId: 'm08_frame',
    label: 'Rear Stay Triangle',
    detail: 'Triangulated lime rear dropouts with hydraulic disc caliper.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.58, 0.44, 0.065],
    leaderDir: [-0.6, 0.5, 0.6],
  });

  ctx.registerPart(
    'm08_frame',
    'Hydroformed Lime Cross-Frame',
    'Chassis',
    'Iconic acid-lime folding hydroformed aluminum cross-frame with transverse steering beam and triangulated rear stays.',
    frameG,
    [0, 0.08, 0],
    {
      m08_front_wheel_left: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m08_front_wheel_right: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, -1] },
      m08_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m08_seat: { maxSocketOverlap: 0.018, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m08_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m08_drivetrain: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m08_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, -1, 0] },
    }
  );

  // 2. Left & Right 20" Spoked Street Front Wheels
  [-1, 1].forEach((side) => {
    const isLeft = side > 0;
    const fwG = new THREE.Group();
    fwG.position.set(frontX, frontY, side * trackHalf);
    const fwSpin = createFatWheel(
      {
        outerR: 0.26,
        tubeR: 0.03,
        rimColorMat: m.rimBlack,
        spokeStyle: 'wire',
        treadStyle: 'street',
        hasMotor: false,
        discSide: isLeft ? -1 : 1,
        discR: 0.09,
        showReflector: false,
        showSidewallStripe: true,
        partId: isLeft ? 'm08_front_wheel_left' : 'm08_front_wheel_right',
        labelCategory: 'Wheels',
        ctx,
      },
      m
    );
    fwG.add(fwSpin);
    ctx.setFrontWheelSpin(fwSpin);
    wrapPartSteerPivot(
      ctx,
      fwG,
      [frontX, frontY, side * trackHalf],
      [frontX, frontY, side * kingpinHalf],
      [-0.015, 0.1, 0],
      0.85
    );
    ctx.registerPart(
      isLeft ? 'm08_front_wheel_left' : 'm08_front_wheel_right',
      isLeft ? 'Front Left 20" Street Wheel' : 'Front Right 20" Street Wheel',
      'Wheels',
      '20-inch lightweight wire-spoked recumbent wheel with low-resistance reflective sidewall tire and disc rotor.',
      fwG,
      [0.34, 0.02, side * 0.42]
    );
  });

  const isClassic = Boolean(ctx.classicNonElectric);

  // 3. Rear 26" Spoked Drive Wheel (Non-Electric Classic Cassette OR Electric Hub Motor)
  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.33,
      tubeR: 0.032,
      rimColorMat: m.rimBlack,
      spokeStyle: 'wire',
      treadStyle: 'street',
      hasMotor: !isClassic,
      discSide: -1,
      discR: 0.095,
      showReflector: false,
      showSidewallStripe: true,
      structuralBatteryHub: !isClassic,
      partId: 'm08_rear_wheel',
      labelCategory: isClassic ? 'Wheels' : 'Powertrain',
      ctx,
    },
    m
  );
  rwG.add(rwSpin);
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'm08_rear_wheel',
    isClassic ? 'Rear 26" Classic Cassette Drive Wheel' : 'Rear 26" Hub Motor Drive Wheel',
    isClassic ? 'Wheels' : 'Powertrain',
    isClassic
      ? 'Pure non-electric 26-inch wire-laced recumbent rear wheel with mechanical 10-speed freehub cassette and disc rotor.'
      : '26-inch wire-laced rear drive wheel with brushless hub motor, reflective street sidewall, and 10-speed cassette.',
    rwG,
    [-0.54, 0.0, 0],
    {
      m08_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // 4. Reclined Breathable Mesh Recumbent Bucket Seat (or Extended 2-Seater)
  if (ctx.twoSeaterMode) {
    buildExtendedTwoSeater(ctx, {
      id: 'm08_seat',
      ox: -0.2,
      oy: 0.455,
      riderLen: 0.24,
      passLen: 0.56,
      stepY: 0.3,
      backHeight: 0.26,
      backLean: -0.22,
      frontLift: 0.04,
      pipingMat: m.limeAnodized,
      cowlMat: m.matteBlack,
      supportMounts: [
        [
          [-0.2, 0.295, -0.09],
          [-0.2, 0.295, 0.09],
        ],
        [
          [-0.2, 0.295, -0.09],
          [-0.2, 0.445, -0.09],
        ],
        [
          [-0.2, 0.295, 0.09],
          [-0.2, 0.445, 0.09],
        ],
        [
          [-0.78, 0.33, -0.112],
          [-0.78, 0.742, -0.112],
        ],
        [
          [-0.78, 0.33, 0.112],
          [-0.78, 0.742, 0.112],
        ],
        [
          [-0.78, 0.742, -0.112],
          [-0.78, 0.742, -0.09],
        ],
        [
          [-0.78, 0.742, 0.112],
          [-0.78, 0.742, 0.09],
        ],
        [
          [-0.42, 0.56, -0.055],
          [-0.72, 0.742, -0.09],
        ],
        [
          [-0.42, 0.56, 0.055],
          [-0.72, 0.742, 0.09],
        ],
        [
          [-0.42, 0.56, -0.055],
          [-0.48, 0.741, -0.09],
        ],
        [
          [-0.42, 0.56, 0.055],
          [-0.48, 0.741, 0.09],
        ],
        [
          [-0.5, 0.336, -0.086],
          [-0.5, 0.34, -0.135],
        ],
        [
          [-0.5, 0.336, 0.086],
          [-0.5, 0.34, 0.135],
        ],
      ],
      pegPos: [-0.5, 0.34, 0.135],
      mechanicalFits: {
        m08_frame: { maxSocketOverlap: 0.018, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else {
    const seatG = new THREE.Group();
    // Tubular aluminum side seat frame rails anchored to main spine & rear seatstay bridge
    [-0.135, 0.135].forEach((z) => {
      seatG.add(
        createCurvedTube(
          [
            [0.06, 0.31, z],
            [-0.14, 0.29, z],
            [-0.26, 0.36, z],
            [-0.48, 0.78, z * 0.88],
          ],
          0.011,
          m.frameBlack,
          20,
          10
        )
      );
      seatG.add(createTubeBetween([-0.14, 0.28, 0], [-0.14, 0.29, z], 0.01, m.frameBlack));
      seatG.add(createTubeBetween([-0.42, 0.56, z * 0.4], [-0.39, 0.6, z * 0.92], 0.01, m.frameBlack));
    });
    seatG.add(createTubeBetween([-0.48, 0.78, -0.118], [-0.48, 0.78, 0.118], 0.011, m.frameBlack));
    seatG.add(createTubeBetween([0.06, 0.31, -0.135], [0.06, 0.31, 0.135], 0.01, m.frameBlack));

    // Contoured beveled recumbent mesh seat pan & ergonomic curved backrest with side bolsters
    const panShape = new THREE.Shape();
    panShape.moveTo(-0.13, 0.0);
    panShape.lineTo(0.12, 0.0);
    panShape.quadraticCurveTo(0.14, 0.024, 0.07, 0.026);
    panShape.lineTo(-0.1, 0.024);
    panShape.quadraticCurveTo(-0.15, 0.02, -0.13, 0.0);
    panShape.closePath();
    const panGeo = new THREE.ExtrudeGeometry(panShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    panGeo.translate(0, 0, -0.12);
    // Continuous seamless seat pan + lumbar transition bridge (eliminates pan/backrest gap)
    const panMesh = new THREE.Mesh(panGeo, m.seatLeather);
    panMesh.position.set(-0.08, 0.308, 0);
    panMesh.rotation.z = -0.1;
    panMesh.castShadow = true;
    seatG.add(panMesh);

    const lumbarBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.242, 14), m.seatLeather);
    lumbarBridge.rotation.x = Math.PI / 2;
    lumbarBridge.position.set(-0.215, 0.335, 0);
    lumbarBridge.castShadow = true;
    seatG.add(lumbarBridge);

    // Contoured S-curved breathable mesh backrest + curved headrest profile (matches Recumbent photo)
    const backShape = new THREE.Shape();
    backShape.moveTo(-0.014, -0.245);
    backShape.lineTo(0.014, -0.245);
    backShape.quadraticCurveTo(0.032, -0.1, 0.01, 0.04);
    backShape.quadraticCurveTo(-0.012, 0.16, 0.022, 0.255);
    backShape.quadraticCurveTo(0.012, 0.275, -0.012, 0.265);
    backShape.quadraticCurveTo(-0.034, 0.15, -0.014, 0.035);
    backShape.quadraticCurveTo(0.008, -0.1, -0.014, -0.245);
    backShape.closePath();

    const backGeo = new THREE.ExtrudeGeometry(backShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 16,
    });
    backGeo.translate(0, 0, -0.12);
    const backMesh = new THREE.Mesh(backGeo, m.recumbentMeshSeat);
    backMesh.position.set(-0.36, 0.56, 0);
    backMesh.rotation.z = 0.52;
    backMesh.castShadow = true;
    seatG.add(backMesh);

    // Curved headrest top cushion & CNC clamp bracket
    const headrest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.21, 14),
      m.seatLeather
    );
    headrest.rotation.x = Math.PI / 2;
    headrest.position.set(-0.485, 0.785, 0);
    seatG.add(headrest);

    const headrestClamp = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.022, 0.095), m.cncBillet);
    headrestClamp.position.set(-0.478, 0.778, 0);
    seatG.add(headrestClamp);

    // Curved side lumbar bolsters wrapping breathable backrest
    [-0.122, 0.122].forEach((z) => {
      seatG.add(
        createCurvedTube(
          [
            [-0.23, 0.34, z],
            [-0.285, 0.46, z],
            [-0.365, 0.57, z * 0.98],
            [-0.445, 0.695, z * 0.94],
            [-0.485, 0.785, z * 0.9],
          ],
          0.014,
          m.seatLeather,
          16,
          8
        )
      );
    });

    registerLabelAnchor(ctx, {
      id: 'm08_seat_mesh',
      partId: 'm08_seat',
      label: 'Reclined Mesh Bucket Seat',
      detail: 'Breathable S-curved recumbent seat with padded headrest & bolsters.',
      category: 'Bodywork',
      targetObject: seatG,
      localOffset: [-0.36, 0.58, 0],
      leaderDir: [-0.4, 0.9, 0.2],
    });
    ctx.registerPart(
      'm08_seat',
      'Ergonomic Mesh Recumbent Seat',
      'Bodywork',
      'Reclined breathable mesh recumbent bucket seat with lightweight tubular rails and integrated lumbar support.',
      seatG,
      [-0.16, 0.38, 0]
    );
  }

  // 5. Direct Side-Stick Steering Joysticks & Tie-Rod Linkage
  const barG = new THREE.Group();
  // Cross steering bridge under seat pan + dual tie-rods out to kingpins
  barG.add(createTubeBetween([-0.02, 0.275, -0.25], [-0.02, 0.275, 0.25], 0.011, m.frameBlack));
  barG.add(createTubeBetween([-0.02, 0.275, 0], [-0.02, 0.295, 0], 0.012, m.frameBlack));

  [-1, 1].forEach((side) => {
    // Bellcrank pivot tab & direct steering tie-rod routed cleanly behind kingpin Ackermann arm
    barG.add(
      createTubeBetween(
        [-0.02, 0.275, side * 0.22],
        [0.0, 0.275, side * 0.22],
        0.008,
        m.frameBlack,
        8,
        false
      )
    );
    barG.add(
      createTubeBetween(
        [0.0, 0.275, side * 0.22],
        [frontX - 0.055, 0.25, side * 0.335],
        0.007,
        m.matteBlack,
        8,
        false
      )
    );
    const heimCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.012, 8),
      m.cncBillet
    );
    heimCollar.position.set(frontX - 0.055, 0.25, side * 0.335);
    barG.add(heimCollar);
    // Upright joystick handlebar rising beside rider hips (pivots cleanly on side-stick bearing)
    const joySteerG = new THREE.Group();
    barG.add(joySteerG);
    registerSteerableSubgroup(ctx, joySteerG, [-0.02, 0.275, side * 0.25], [0, 1, 0], 0.85);
    joySteerG.add(
      createCurvedTube(
        [
          [-0.02, 0.275, side * 0.25],
          [-0.01, 0.44, side * 0.275],
          [0.02, 0.59, side * 0.265],
        ],
        0.012,
        m.frameBlack,
        16,
        10
      )
    );
    const foamGrip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.13, 12),
      m.knurledGrip
    );
    foamGrip.rotation.z = -0.18;
    foamGrip.position.set(0.015, 0.55, side * 0.268);
    joySteerG.add(foamGrip);

    const gripCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.017, 0.012, 12),
      m.cncBillet
    );
    gripCap.rotation.z = -0.18;
    gripCap.position.set(0.026, 0.614, side * 0.268);
    joySteerG.add(gripCap);

    const brakeLever = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.016), m.anodizedGunmetal);
    brakeLever.position.set(0.055, 0.54, side * 0.268);
    brakeLever.rotation.z = -0.45;
    joySteerG.add(brakeLever);
    joySteerG.add(
      createHardwareFasteners(
        [{ pos: [0.025, 0.552, side * 0.278], dir: [0, 0, side] }],
        0.0042,
        0.004,
        m.cncBillet
      )
    );
  });

  registerLabelAnchor(ctx, {
    id: 'm08_bars_sticks',
    partId: 'm08_bars',
    label: 'Side-Stick Steering Grips',
    detail: 'Dual direct under-seat joysticks with vertical brake levers.',
    category: 'Cockpit',
    targetObject: barG,
    localOffset: [0.02, 0.56, 0.27],
    leaderDir: [0.2, 0.8, 0.6],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_bars_tierods',
    partId: 'm08_bars',
    label: 'Steering Tie-Rod Linkage',
    detail: 'Twin tie-rods linking cockpit pivots to left & right front kingpins.',
    category: 'Cockpit',
    targetObject: barG,
    localOffset: [0.18, 0.26, -0.28],
    leaderDir: [0.3, -0.3, -0.9],
  });

  ctx.registerPart(
    'm08_bars',
    'Direct Side-Stick Steering Grips',
    'Cockpit',
    'Ergonomic dual side-stick recumbent steering joysticks with foam grips, vertical brake levers, and direct tie-rod linkage.',
    barG,
    [0.08, 0.34, 0]
  );

  // 6. Telescoping Front Boom (calibrated to ergonomic 175cm rider leg reach), 5-Arm Crankset & Chain Tubes
  const dtG = new THREE.Group();
  // Black telescoping front boom sliding cleanly out of the acid-lime main spine
  dtG.add(createTubeBetween([0.44, 0.335, 0], [0.56, 0.38, 0], 0.024, m.matteBlack, 14));

  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.095, 16), m.matteBlack);
  bb.rotation.x = Math.PI / 2;
  bb.position.set(0.56, 0.38, 0);
  dtG.add(bb);

  const chainZ = 0.068;
  const armZ = 0.098;
  const pedalZ = 0.145;
  const crankSpin = new THREE.Group();
  crankSpin.position.set(0.56, 0.38, 0);
  dtG.add(crankSpin);
  ctx.setCrankSpin(crankSpin);

  const spindle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, armZ * 2 + 0.01, 12),
    m.steel
  );
  spindle.rotation.x = Math.PI / 2;
  crankSpin.add(spindle);

  // Exact ISO 606 48T toothed front chainring mounted on crankSpin
  const isoPitch = 0.0127;
  const gFrontR = isoPitch / (2 * Math.sin(Math.PI / 48));
  const gRearR = isoPitch / (2 * Math.sin(Math.PI / 16));
  const gIdlerR = isoPitch / (2 * Math.sin(Math.PI / 10)); // 10T toothed power idler (~20.55 mm pitch R)
  const gJockeyR = isoPitch / (2 * Math.sin(Math.PI / 8)); // 8T derailleur/return jockey (~16.59 mm pitch R)

  const ring = new THREE.Mesh(buildSprocketGeometry(gFrontR, 48, 0.0032), m.matteBlack);
  ring.position.z = chainZ;
  ring.castShadow = true;
  crankSpin.add(ring);

  // 5-arm cutout crank spider & chainring bolts (matching Recumbent photo)
  const spiderArms = 5;
  const spiderOuter: Array<[number, number]> = [];
  for (let i = 0; i < spiderArms * 2; i++) {
    const a = (i / (spiderArms * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.078 : 0.036;
    spiderOuter.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const spiderHoles: Array<Array<[number, number]>> = [];
  const centerHole: Array<[number, number]> = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    centerHole.push([Math.cos(a) * 0.018, Math.sin(a) * 0.018]);
  }
  spiderHoles.push(centerHole);
  const spiderMesh = createTrussPlateWithCutouts(spiderOuter, spiderHoles, 0.006, m.anodizedGunmetal);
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
  crankSpin.add(createHardwareFasteners(ringBolts, 0.0045, 0.004, m.cncBillet));

  const ringBash = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.005, 8, 26), m.cncBillet);
  ringBash.position.z = chainZ + 0.005;
  crankSpin.add(ringBash);

  [1, -1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.145, 0.012), m.frameBlack);
    arm.position.set(0, side * 0.065, side * armZ);
    crankSpin.add(arm);

    const pSpindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, Math.abs(pedalZ - armZ) + 0.02, 10),
      m.steel
    );
    pSpindle.rotation.x = Math.PI / 2;
    pSpindle.position.set(0, side * 0.13, side * ((armZ + pedalZ) * 0.5));
    crankSpin.add(pSpindle);

    const pPivot = new THREE.Group();
    pPivot.position.set(0, side * 0.13, side * pedalZ);
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.078), m.matteBlack);
    pBody.castShadow = true;
    pPivot.add(pBody);
    crankSpin.add(pPivot);
    ctx.addPedalCounter(pPivot);
  });

  // Real dual-idler under-seat ISO 606 (12.70 mm pitch) recumbent roller chain routing
  // Routes power run cleanly BELOW transverse crossbeam, steering bridge & seat pan,
  // and routes return run cleanly below power run via flanged guide pulley + PTFE sleeves.
  const frontIdlerPos: [number, number] = [0.34, 0.245];
  const midIdlerPos: [number, number] = [-0.18, 0.235];
  const retPulleyPos: [number, number] = [0.24, 0.192];
  const derTopPos: [number, number] = [rearAxle[0] + 0.012, rearAxle[1] - 0.058];
  const derBotPos: [number, number] = [rearAxle[0] + 0.028, rearAxle[1] - 0.116];

  // Rear 16T toothed active cassette sprocket
  const rearSprocket = new THREE.Mesh(buildSprocketGeometry(gRearR, 16, 0.0028), m.matteBlack);
  rearSprocket.position.set(rearAxle[0], rearAxle[1], chainZ);
  rearSprocket.castShadow = true;
  rearSprocket.userData.isNonSolidHelper = true;
  dtG.add(rearSprocket);

  // Helper to mount a CNC machined toothed power idler + keeper flanges + billet spine bracket
  const mountPowerIdler = (
    ix: number,
    iy: number,
    spineY: number
  ): THREE.Group => {
    const idlerSpin = new THREE.Group();
    idlerSpin.position.set(ix, iy, chainZ);
    const toothWheel = new THREE.Mesh(buildSprocketGeometry(gIdlerR, 10, 0.003), m.matteBlack);
    toothWheel.castShadow = true;
    idlerSpin.add(toothWheel);
    // Dual anodized aluminum chain-keeper side flanges
    [-0.0055, 0.0055].forEach((fz) => {
      const flange = new THREE.Mesh(
        new THREE.CylinderGeometry(gIdlerR + 0.0045, gIdlerR + 0.0045, 0.002, 12),
        m.cncBillet
      );
      flange.rotation.x = Math.PI / 2;
      flange.position.z = fz;
      idlerSpin.add(flange);
    });
    dtG.add(idlerSpin);

    // Lean CNC billet bracket: spine collar lug + inboard drop arm (z=0.040) + hardened axle stub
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
  const midIdlerSpin = mountPowerIdler(midIdlerPos[0], midIdlerPos[1], 0.275);

  // Lower return chain guide pulley + CNC billet drop-hanger bracket (passes inboard at z=0.040, zero power-chain clash)
  const retPulleySpin = new THREE.Group();
  retPulleySpin.position.set(retPulleyPos[0], retPulleyPos[1], chainZ);
  const retRollerWheel = new THREE.Mesh(buildSprocketGeometry(gJockeyR, 8, 0.003), m.matteBlack);
  retPulleySpin.add(retRollerWheel);
  [-0.005, 0.005].forEach((fz) => {
    const fl = new THREE.Mesh(
      new THREE.CylinderGeometry(gJockeyR + 0.0035, gJockeyR + 0.0035, 0.0018, 12),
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

  // Low-friction PTFE return chain guide tubes (anchored cleanly via inboard billet guide clips, clear of power run)
  // Rear return sleeve along lower return run from x=-0.42 to x=0.18
  dtG.add(
    createTubeBetween(
      [-0.42, 0.188, chainZ],
      [0.18, 0.176, chainZ],
      0.0082,
      m.matteBlack,
      8,
      false
    )
  );
  // CNC inboard guide clips anchoring rear PTFE sleeve to mid-idler hanger (passes strictly inboard of power run)
  const rearClipV = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.06, 0.008), m.cncBillet);
  rearClipV.position.set(midIdlerPos[0], 0.209, 0.04);
  dtG.add(rearClipV);
  const rearClipH = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, chainZ - 0.035), m.cncBillet);
  rearClipH.position.set(midIdlerPos[0], 0.183, (0.04 + chainZ) * 0.5);
  dtG.add(rearClipH);

  // Forward return sleeve from return pulley toward crank bottom
  dtG.add(
    createTubeBetween(
      [0.36, 0.205, chainZ],
      [0.47, 0.242, chainZ],
      0.0082,
      m.matteBlack,
      8,
      false
    )
  );
  const fwdClipV = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.048, 0.008), m.cncBillet);
  fwdClipV.position.set(0.35, 0.225, 0.04);
  dtG.add(fwdClipV);
  const fwdClipH = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.01, chainZ - 0.035), m.cncBillet);
  fwdClipH.position.set(0.36, 0.205, (0.04 + chainZ) * 0.5);
  dtG.add(fwdClipH);

  // Rear 10-speed derailleur hanger, parallelogram body, outer cage & twin toothed jockey pulleys
  dtG.add(createTubeBetween([rearAxle[0], rearAxle[1], rearDropHalf], [rearAxle[0] + 0.008, rearAxle[1] - 0.032, 0.095], 0.007, m.cncBillet, 6, false));
  dtG.add(createTubeBetween([rearAxle[0] + 0.008, rearAxle[1] - 0.032, 0.095], [derTopPos[0], derTopPos[1], chainZ + 0.012], 0.008, m.matteBlack, 6, false));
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

  // Closed-loop segmented tangent ISO 606 roller chain around all 6 pulleys:
  // Crank (CW) -> Return Pulley (CW) -> Derailleur Tension (CW) -> Derailleur Guide (CCW) -> Rear 16T (CW) -> Mid Under-Seat Idler (CCW) -> Front Under-Crossbeam Idler (CCW) -> Crank
  dtG.add(
    createRecumbentMultiIdlerChainLoop(
      [
        { cx: 0.56, cy: 0.38, r: gFrontR, dir: -1 },
        { cx: retPulleyPos[0], cy: retPulleyPos[1], r: gJockeyR, dir: -1, spinMesh: retPulleySpin },
        { cx: derBotPos[0], cy: derBotPos[1], r: gJockeyR, dir: -1, spinMesh: derBotSpin },
        { cx: derTopPos[0], cy: derTopPos[1], r: gJockeyR, dir: 1, spinMesh: derTopSpin },
        { cx: rearAxle[0], cy: rearAxle[1], r: gRearR, dir: -1, spinMesh: rearSprocket },
        { cx: midIdlerPos[0], cy: midIdlerPos[1], r: gIdlerR, dir: 1, spinMesh: midIdlerSpin },
        { cx: frontIdlerPos[0], cy: frontIdlerPos[1], r: gIdlerR, dir: 1, spinMesh: frontIdlerSpin },
      ],
      chainZ,
      m.matteBlack,
      m.steel,
      gRearR,
      ctx
    )
  );

  // Routed boom cable harness (derailleur housing + power loom along boom -> spine -> rear derailleur)
  dtG.add(
    createCableHarness(
      [
        [0.54, 0.355, 0.024],
        [0.44, 0.315, 0.028],
        [0.32, 0.282, 0.032],
        [-0.14, 0.252, 0.032],
        [-0.36, 0.312, 0.046],
        [rearAxle[0] + 0.014, rearAxle[1] - 0.03, chainZ + 0.008],
      ],
      0.0036,
      m.matteBlack,
      [
        [0.44, 0.315, 0.028],
        [0.32, 0.282, 0.032],
        [-0.14, 0.252, 0.032],
      ],
      m.cncBillet
    )
  );

  registerLabelAnchor(ctx, {
    id: 'm08_dt_boom',
    partId: 'm08_drivetrain',
    label: 'Telescoping Front Boom',
    detail: 'Length-adjustable anodized front boom for rider leg-length fit.',
    category: 'Drivetrain',
    targetObject: dtG,
    localOffset: [0.51, 0.36, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_dt_crank',
    partId: 'm08_drivetrain',
    label: '48T Forward Crankset',
    detail: '5-arm CNC spider crankset with bash guard and platform pedals.',
    category: 'Drivetrain',
    targetObject: dtG,
    localOffset: [0.56, 0.38, 0.08],
    leaderDir: [0.8, 0.4, 0.4],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_dt_chain',
    partId: 'm08_drivetrain',
    label: 'Dual-Idler Under-Seat Chain Drive',
    detail: 'ISO 12.7mm roller chain routed cleanly below crossbeam and seat via twin toothed billet idlers and PTFE return sleeves.',
    category: 'Drivetrain',
    targetObject: dtG,
    localOffset: [0.34, 0.245, chainZ],
    leaderDir: [0.1, -0.6, 0.8],
  });

  ctx.registerPart(
    'm08_drivetrain',
    'Telescoping Boom & Long-Chain Drive',
    'Drivetrain',
    'Forward-mounted alloy crankset on telescoping derailleur boom with full-length enclosed chain guide tubes and 10-speed derailleur.',
    dtG,
    [0.36, 0.04, 0.28]
  );

  // 7. Non-Chain Left-Side Rear-Stay Cradle Battery Pack (omitted in Non-Electric Classics view!)
  if (!isClassic) {
  const batG = new THREE.Group();

  // CNC billet outer-face frame clamps & standoffs gripping widened left (-Z) acid-lime lower stay (zero air gap, zero tire/rotor/2P-seat overlap)
  // Widened lower stay: [-0.32, 0.34, -0.072] -> [-0.78, 0.33, -0.108] (r=0.016)
  const lowerClampXs = [
    { x: -0.555, yLow: 0.3349, zLow: -0.0904 },
    { x: -0.635, yLow: 0.3332, zLow: -0.0967 },
  ];
  lowerClampXs.forEach(({ x, yLow, zLow }) => {
    // Half-saddle clamp hugging outer (-Z) side of widened lower stay (~6mm seat overlap, <15mm socket limit, 0mm air gap)
    const clampPad = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.026, 0.016), m.frameBlack);
    clampPad.position.set(x, yLow, zLow - 0.018);
    batG.add(clampPad);

    const upperLip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.02), m.frameBlack);
    upperLip.position.set(x, yLow + 0.015, zLow - 0.012);
    batG.add(upperLip);

    const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.02), m.frameBlack);
    lowerLip.position.set(x, yLow - 0.015, zLow - 0.012);
    batG.add(lowerLip);

    // Outboard standoff arm + vertical gusset up to side-rail carrier at z = -0.132 (y <= 0.398 clears 2P seat)
    batG.add(createTubeBetween([x, yLow, zLow - 0.022], [x, yLow, -0.132], 0.01, m.silverAluminum, 10));
    batG.add(createTubeBetween([x, yLow, -0.132], [x, 0.395, -0.132], 0.01, m.silverAluminum, 10));
  });

  // Diagonal X-brace stabilizing struts between the two lower-stay clamps & outer carrier rail (y <= 0.398)
  batG.add(createTubeBetween([-0.555, 0.335, -0.112], [-0.635, 0.388, -0.132], 0.009, m.silverAluminum, 10));
  batG.add(createTubeBetween([-0.635, 0.333, -0.118], [-0.555, 0.388, -0.132], 0.009, m.silverAluminum, 10));

  // Machined aluminum side-rail carrier plate & lower support tray outside 2P seat (-0.124) and axle nut (-0.102)
  const railPlate = new THREE.Mesh(new THREE.BoxGeometry(0.282, 0.086, 0.01), m.silverAluminum);
  railPlate.position.set(-0.682, 0.386, -0.131);
  railPlate.castShadow = true;
  batG.add(railPlate);

  const bottomShelf = new THREE.Mesh(new THREE.BoxGeometry(0.282, 0.012, 0.076), m.frameBlack);
  bottomShelf.position.set(-0.682, 0.338, -0.165);
  bottomShelf.castShadow = true;
  batG.add(bottomShelf);

  [-0.82, -0.544].forEach((ex) => {
    const endStop = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.08, 0.074), m.frameBlack);
    endStop.position.set(ex, 0.38, -0.165);
    batG.add(endStop);
  });

  // Contoured 48V 15Ah side-rail lithium enclosure (y in [0.344, 0.448], z in [-0.203, -0.133])
  const batShape = new THREE.Shape();
  batShape.moveTo(-0.81, 0.348);
  batShape.lineTo(-0.554, 0.348);
  batShape.lineTo(-0.554, 0.422);
  batShape.lineTo(-0.578, 0.442);
  batShape.lineTo(-0.786, 0.438);
  batShape.lineTo(-0.81, 0.416);
  batShape.closePath();

  const batGeo = new THREE.ExtrudeGeometry(batShape, {
    depth: 0.058,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 3,
  });
  batGeo.translate(0, 0, -0.197);
  const batSlideG = new THREE.Group();
  const batBody = new THREE.Mesh(batGeo, m.matteBlack);
  batBody.castShadow = true;
  batBody.receiveShadow = true;
  batSlideG.add(batBody);
  batG.add(batSlideG);
  registerCompartmentSubgroup(ctx, {
    id: 'm08_battery_slide',
    partId: 'm08_battery',
    label: 'Side Battery Pack',
    group: batSlideG,
    pivotLocal: [-0.682, 0.39, -0.165],
    slideVec: [0, 0, -0.22],
    motionType: 'slide',
  });

  // Acid-lime Model 08 accent side badge, status strip, keylock cylinder & charge port on outer -Z face
  const limeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.032, 0.006), m.limeAnodized);
  limeStripe.position.set(-0.682, 0.394, -0.205);
  batG.add(limeStripe);

  const statusCap = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.011, 0.006), m.anodizedGunmetal);
  statusCap.position.set(-0.682, 0.422, -0.205);
  batG.add(statusCap);
  batG.add(
    createHardwareFasteners(
      [
        { pos: [-0.79, 0.362, -0.203], dir: [0, 0, -1] },
        { pos: [-0.574, 0.362, -0.203], dir: [0, 0, -1] },
        { pos: [-0.79, 0.422, -0.203], dir: [0, 0, -1] },
        { pos: [-0.574, 0.422, -0.203], dir: [0, 0, -1] },
      ],
      0.0038,
      0.0036,
      m.cncBillet
    )
  );

  const keyLock = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 12), m.chrome);
  keyLock.rotation.x = Math.PI / 2;
  keyLock.position.set(-0.576, 0.428, -0.205);
  batG.add(keyLock);

  const chargePort = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 12), m.frameBlack);
  chargePort.rotation.x = Math.PI / 2;
  chargePort.position.set(-0.78, 0.368, -0.205);
  batG.add(chargePort);

  registerLabelAnchor(ctx, {
    id: 'm08_bat_slide',
    partId: 'm08_battery',
    label: 'Side-Rail 48V 15Ah Pack',
    detail: 'Slide-out lithium pack locked onto left non-chain rear stay rail.',
    category: 'Powertrain',
    targetObject: batSlideG,
    localOffset: [-0.68, 0.4, -0.2],
    leaderDir: [-0.3, 0.3, -0.9],
  });

  ctx.registerPart(
    'm08_battery',
    'Side-Rail 48V 15Ah Lithium Pack',
    'Powertrain',
    'Low-CG 48V 15Ah lithium battery pack locked onto a CNC left rear-stay side rail completely clear of the chainline and steering linkage.',
    batG,
    [0, 0.06, -0.36],
    undefined,
    {
      priceUsd: 438,
      subcomponents: [
        {
          id: 'cells',
          name: '48V 15Ah (720Wh) Side-Rail Lithium Pack',
          role: 'Keeps center of gravity low along the left rear triangle for stable high-speed cornering.',
          priceUsd: 380,
        },
        {
          id: 'mount',
          name: 'Quick-Release Rear-Stay Side Rail & Lock',
          role: 'Clamps cleanly to the non-chain left rear stays with billet standoffs and keyed release lock.',
          priceUsd: 58,
        },
      ],
    }
  );
  } else {
    // Pure non-electric Classic Touring Tool Box mounted on left rear stay with hinged lid
    const toolG = new THREE.Group();
    toolG.add(createTubeBetween([-0.74, 0.365, -0.105], [-0.74, 0.365, -0.155], 0.009, m.cncBillet, 8));
    toolG.add(createTubeBetween([-0.58, 0.425, -0.092], [-0.58, 0.425, -0.155], 0.009, m.cncBillet, 8));
    const toolCase = createChamferedEnclosure(0.22, 0.075, 0.07, 0.012, m.matteBlack, { bevel: 0.005 });
    toolCase.position.set(-0.66, 0.395, -0.175);
    toolG.add(toolCase);

    const toolLidPivot = new THREE.Group();
    toolLidPivot.position.set(-0.66, 0.432, -0.145);
    toolG.add(toolLidPivot);
    const toolLid = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.012, 0.068), m.limeAnodized);
    toolLid.position.set(0, 0.006, -0.032);
    toolLidPivot.add(toolLid);
    registerCompartmentSubgroup(ctx, {
      id: 'm08_classic_toolbox',
      partId: 'm08_toolbox',
      label: 'Classic Tool Box',
      group: toolLidPivot,
      pivotLocal: [0, 0, 0],
      axisLocal: [-1, 0, 0],
      maxAngleDeg: 78,
      motionType: 'hinge',
    });
    ctx.registerPart(
      'm08_toolbox',
      'Classic Touring Tool & Spare Tube Box',
      'Accessories',
      'Lightweight non-electric anodized touring tool box clamped to the left rear stay with hinged lid.',
      toolG,
      [0, 0.06, -0.3]
    );
  }

  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  lightG.add(hlExpG);
  registerSubgroupExplode(ctx, hlExpG, [0.38, 0.22, 0], 'macro');
  hlExpG.add(createTubeBetween([0.56, 0.39, 0], [0.63, 0.455, 0], 0.008, m.frameBlack));
  const hlBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.048, 16), m.frameBlack);
  hlBody.rotation.z = Math.PI / 2;
  hlBody.position.set(0.65, 0.465, 0);
  hlExpG.add(hlBody);

  const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 16), m.ledDiffuser);
  hlLens.rotation.z = Math.PI / 2;
  hlLens.position.set(0.675, 0.465, 0);
  hlExpG.add(hlLens);
  ctx.addHeadlightLens(hlLens);
  const hlVisor = new THREE.Mesh(
    new THREE.TorusGeometry(0.025, 0.0035, 6, 16),
    m.smokedPolycarbonate
  );
  hlVisor.rotation.y = Math.PI / 2;
  hlVisor.position.set(0.68, 0.465, 0);
  hlExpG.add(hlVisor);

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.36, 0.24, 0], 'macro');
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const tlAnchor: Vec3Tuple = ctx.twoSeaterMode ? [-0.945, 0.815, 0] : [-0.53, 0.77, 0];
  if (ctx.twoSeaterMode) {
    tlExpG.add(createTubeBetween([-0.89, 0.815, 0], [-0.935, 0.815, 0], 0.007, m.frameBlack, 8, false));
  } else {
    tlExpG.add(createTubeBetween([-0.48, 0.77, 0], [-0.52, 0.77, 0], 0.007, m.frameBlack, 8, false));
  }
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.075), tlMat);
  tl.position.set(tlAnchor[0], tlAnchor[1], tlAnchor[2]);
  tlExpG.add(tl);
  ctx.addTaillightLens(tl);

  attachHeadlightBeam(ctx, hlExpG, 0.68, 0.465, 0);

  registerLabelAnchor(ctx, {
    id: 'm08_lights_part',
    partId: 'm08_lights',
    tier: 'part',
    label: 'Boom LED Headlamp & Headrest Tail Lamp',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.66, 0.47, 0],
    leaderDir: [0.9, 0.5, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_lights_hl',
    partId: 'm08_lights',
    label: 'Boom LED Headlamp',
    detail: 'Forward crank-boom LED projector with smoked visor.',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.66, 0.47, 0],
    leaderDir: [0.9, 0.5, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_lights_tl',
    partId: 'm08_lights',
    label: 'Headrest Tail Lamp',
    detail: 'High-mounted red LED brake lamp behind headrest.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: tlAnchor,
    leaderDir: [-0.9, 0.5, 0],
  });

  ctx.registerPart(
    'm08_lights',
    'Boom LED Headlamp & Headrest Tail Lamp',
    'Lighting',
    'Forward crank-boom LED headlamp and high-visibility headrest-mounted rear brake light.',
    lightG,
    [0, 0, 0]
  );
}
