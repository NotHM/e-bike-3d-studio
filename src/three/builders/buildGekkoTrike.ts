import * as THREE from 'three';
import {
  attachHeadlightBeam,
  createChamferedEnclosure,
  createHardwareFasteners,
  createTubeBetween,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  registerSubgroupExplode,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import {
  createGreaseFilmCollar,
  createPrecisionBallBearing,
} from '../modules/bearingAndTribology';
import { buildRecumbentCore } from '../modules/recumbentCoreModule';
import { createStandardFastenerBolt } from '../modules/tubeRoutingAndHardware';

/**
 * Classic Folding Recumbent Tadpole Trike (`rtrike_08`).
 * Built directly on the shared 1P Solo & 2P Inline Tandem `recumbentCoreModule.ts`
 * platform (also shared verbatim by Model Y Electric Aeromobile `model_y_14`).
 */
export function buildGekkoTrike(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const isClassic = Boolean(ctx.classicNonElectric);

  // 1-6. Shared 1P/2P Recumbent Core (Frame, 20" Front Wheels, 26" Rear Wheel,
  // True 1P/2P Mesh Bucket Seat(s), Side-Stick Steering + 3-Wheel Clamped Brakes,
  // Telescoping 'm08_crank_boom' + Multi-Idler ISO 606 Chain Drive — already carries shared
  // Sparky v8 routing grommets, Viton O-rings, bore sleeves & ISO 4762 fasteners)
  const core = buildRecumbentCore(ctx, {
    prefix: 'm08',
    chassisMat: m.limeAnodized,
    couplerAccentMat: m.cncBillet,
    electricRearHub: !isClassic,
    structuralBatteryHub: !isClassic,
    narrowCockpitZ: 0.268,
    stickBaseX: -0.02,
    stickGripX: 0.015,
    stickGripY: 0.55,
    aeroRecline: false,
    includeFairingPylons: false,
    aeroWheelPants: false,
    includeFrameDecals: true,
    framePartName: ctx.twoSeaterMode
      ? 'Hydroformed Lime 2P Tandem Cross-Frame'
      : 'Hydroformed Lime Cross-Frame',
    framePartDesc: ctx.twoSeaterMode
      ? 'Acid-lime hydroformed aluminum recumbent cross-frame stretched +620 mm via twin CNC billet tandem couplers (1,760 mm WB) with 6 fairing hardpoints.'
      : 'Acid-lime folding hydroformed aluminum cross-frame with bowed transverse steering beam, CNC mid-frame coupler, and 6 fairing hardpoints.',
    extraFrameFits: isClassic
      ? {
          m08_toolbox: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, -1] },
        }
      : {
          m08_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, -1, 0] },
        },
  });

  const sx = -core.stretch;

  // 7. Pure Non-Electric Classic Touring Tool Box OR Side-Rail Battery Pack (shifted cleanly with 2P stretch!)
  if (!isClassic) {
    const batG = new THREE.Group();

    const lowerClampXs = [
      { x: -0.555 + sx, yLow: 0.3349, zLow: -0.0904 },
      { x: -0.635 + sx, yLow: 0.3332, zLow: -0.0967 },
    ];
    lowerClampXs.forEach(({ x, yLow, zLow }) => {
      const clampPad = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.026, 0.016), m.frameBlack);
      clampPad.position.set(x, yLow, zLow - 0.018);
      batG.add(clampPad);

      const upperLip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.02), m.frameBlack);
      upperLip.position.set(x, yLow + 0.015, zLow - 0.012);
      batG.add(upperLip);

      const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.02), m.frameBlack);
      lowerLip.position.set(x, yLow - 0.015, zLow - 0.012);
      batG.add(lowerLip);

      batG.add(createTubeBetween([x, yLow, zLow - 0.022], [x, yLow, -0.132], 0.01, m.silverAluminum, 8, false));
      batG.add(createTubeBetween([x, yLow, -0.132], [x, 0.395, -0.132], 0.01, m.silverAluminum, 8, false));
      // PTFE anti-seize collar at rear-stay mount standoff pin
      const stayGrease = createGreaseFilmCollar({
        radius: 0.0105,
        width: 0.012,
        color: 0x2b74b8,
        name: `m08_bat_standoff_grease_${Math.round(Math.abs(x) * 100)}`,
      });
      stayGrease.position.set(x, yLow, (zLow - 0.022 - 0.132) * 0.5);
      batG.add(stayGrease);
    });

    batG.add(createTubeBetween([-0.555 + sx, 0.335, -0.112], [-0.635 + sx, 0.388, -0.132], 0.009, m.silverAluminum, 8, false));
    batG.add(createTubeBetween([-0.635 + sx, 0.333, -0.118], [-0.555 + sx, 0.388, -0.132], 0.009, m.silverAluminum, 8, false));

    const railPlate = new THREE.Mesh(new THREE.BoxGeometry(0.282, 0.086, 0.01), m.silverAluminum);
    railPlate.position.set(-0.682 + sx, 0.386, -0.131);
    railPlate.castShadow = true;
    batG.add(railPlate);
    [-0.78 + sx, -0.584 + sx].forEach((bx, idx) => {
      batG.add(
        createStandardFastenerBolt({
          size: 'M6',
          pos: [bx, 0.386, -0.1365],
          axis: [0, 0, -1],
          lengthMm: 16,
          withWasher: true,
          name: `m08_bat_rail_m6_${idx}`,
        })
      );
    });

    const bottomShelf = new THREE.Mesh(new THREE.BoxGeometry(0.282, 0.012, 0.076), m.frameBlack);
    bottomShelf.position.set(-0.682 + sx, 0.338, -0.165);
    bottomShelf.castShadow = true;
    batG.add(bottomShelf);

    [-0.82 + sx, -0.544 + sx].forEach((ex) => {
      const endStop = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.08, 0.074), m.frameBlack);
      endStop.position.set(ex, 0.38, -0.165);
      batG.add(endStop);
    });

    const batShape = new THREE.Shape();
    batShape.moveTo(-0.81 + sx, 0.348);
    batShape.lineTo(-0.554 + sx, 0.348);
    batShape.lineTo(-0.554 + sx, 0.422);
    batShape.lineTo(-0.578 + sx, 0.442);
    batShape.lineTo(-0.786 + sx, 0.438);
    batShape.lineTo(-0.81 + sx, 0.416);
    batShape.closePath();

    const batGeo = new THREE.ExtrudeGeometry(batShape, {
      depth: 0.058,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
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
      pivotLocal: [-0.682 + sx, 0.39, -0.165],
      slideVec: [0, 0, -0.22],
      motionType: 'slide',
    });

    const limeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.032, 0.006), m.limeAnodized);
    limeStripe.position.set(-0.682 + sx, 0.394, -0.204);
    batSlideG.add(limeStripe);

    const statusCap = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.011, 0.006), m.anodizedGunmetal);
    statusCap.position.set(-0.682 + sx, 0.422, -0.204);
    batSlideG.add(statusCap);
    batSlideG.add(
      createHardwareFasteners(
        [
          { pos: [-0.79 + sx, 0.362, -0.202], dir: [0, 0, -1] },
          { pos: [-0.574 + sx, 0.362, -0.202], dir: [0, 0, -1] },
          { pos: [-0.79 + sx, 0.422, -0.202], dir: [0, 0, -1] },
          { pos: [-0.574 + sx, 0.422, -0.202], dir: [0, 0, -1] },
        ],
        0.0038,
        0.0036,
        m.cncBillet
      )
    );

    const keyLock = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 10), m.chrome);
    keyLock.rotation.x = Math.PI / 2;
    keyLock.position.set(-0.576 + sx, 0.428, -0.204);
    batSlideG.add(keyLock);

    const chargePort = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 10), m.frameBlack);
    chargePort.rotation.x = Math.PI / 2;
    chargePort.position.set(-0.78 + sx, 0.368, -0.204);
    batSlideG.add(chargePort);

    registerLabelAnchor(ctx, {
      id: 'm08_bat_slide',
      partId: 'm08_battery',
      label: 'Side-Rail 48V 15Ah Pack',
      detail: 'Slide-out lithium pack locked onto left non-chain rear stay rail.',
      category: 'Powertrain',
      targetObject: batSlideG,
      localOffset: [-0.68 + sx, 0.4, -0.2],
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
    // Pure non-electric Classic Touring Tool Box anchored flush to left upper rear stay
    const toolG = new THREE.Group();
    toolG.add(createTubeBetween([-0.74 + sx, 0.356, -0.102], [-0.74 + sx, 0.368, -0.155], 0.009, m.cncBillet, 8, false));
    toolG.add(createTubeBetween([-0.58 + sx, 0.458, -0.079], [-0.58 + sx, 0.422, -0.155], 0.009, m.cncBillet, 8, false));
    const toolCase = createChamferedEnclosure(0.22, 0.075, 0.07, 0.012, m.matteBlack, { bevel: 0.004 });
    toolCase.position.set(-0.66 + sx, 0.395, -0.175);
    toolG.add(toolCase);
    [-0.74 + sx, -0.58 + sx].forEach((bx, idx) => {
      toolG.add(
        createStandardFastenerBolt({
          size: 'M6',
          pos: [bx, 0.395, -0.2105],
          axis: [0, 0, -1],
          lengthMm: 16,
          withWasher: true,
          name: `m08_toolbox_m6_${idx}`,
        })
      );
    });

    // PTFE anti-seize collars on toolbox standoff pins + precision lid hinge bearing
    const tbGreaseA = createGreaseFilmCollar({
      radius: 0.0095,
      width: 0.012,
      color: 0x2b74b8,
      name: 'm08_toolbox_pin_grease_rear',
    });
    tbGreaseA.position.set(-0.74 + sx, 0.362, -0.128);
    toolG.add(tbGreaseA);
    const tbHingeBrg = createPrecisionBallBearing({
      outerR: 0.012,
      innerR: 0.0055,
      width: 0.006,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: 'm08_toolbox_hinge_bearing',
    });
    tbHingeBrg.rotation.y = Math.PI / 2;
    tbHingeBrg.position.set(-0.556 + sx, 0.432, -0.145);
    toolG.add(tbHingeBrg);

    const toolLidPivot = new THREE.Group();
    toolLidPivot.position.set(-0.66 + sx, 0.432, -0.145);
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

  // 8. Boom LED Headlamp & Headrest Tail Lamp
  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  lightG.add(hlExpG);
  registerSubgroupExplode(ctx, hlExpG, [0.38, 0.22, 0], 'macro');
  hlExpG.add(createTubeBetween([0.56, 0.39, 0], [0.63, 0.455, 0], 0.008, m.frameBlack, 8, false));
  const hlPivotGrease = createGreaseFilmCollar({
    radius: 0.0085,
    width: 0.012,
    color: 0x2b74b8,
    name: 'm08_headlamp_mount_grease',
  });
  hlPivotGrease.rotation.y = Math.PI / 2;
  hlPivotGrease.position.set(0.615, 0.442, 0);
  hlExpG.add(hlPivotGrease);

  const hlBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.048, 14), m.frameBlack);
  hlBody.rotation.z = Math.PI / 2;
  hlBody.position.set(0.65, 0.465, 0);
  hlExpG.add(hlBody);
  hlExpG.add(
    createStandardFastenerBolt({
      size: 'M5',
      pos: [0.65, 0.465, 0.027],
      axis: [0, 0, 1],
      lengthMm: 12,
      withWasher: true,
      name: 'm08_headlight_m5',
    })
  );

  const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 14), m.ledDiffuser);
  hlLens.rotation.z = Math.PI / 2;
  hlLens.position.set(0.675, 0.465, 0);
  hlExpG.add(hlLens);
  ctx.addHeadlightLens(hlLens);

  const hlVisor = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0035, 6, 14), m.smokedPolycarbonate);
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
  const hrTop = core.stokerHeadrestTop ?? core.pilotHeadrestTop;
  const tlAnchor: Vec3Tuple = [hrTop[0] - 0.045, hrTop[1] - 0.01, 0];
  tlExpG.add(
    createTubeBetween(
      [hrTop[0], hrTop[1] - 0.01, 0],
      [tlAnchor[0] + 0.008, tlAnchor[1], 0],
      0.007,
      m.frameBlack,
      8,
      false
    )
  );
  const tlBezel = createChamferedEnclosure(0.024, 0.028, 0.082, 0.008, m.matteBlack, { bevel: 0.003 });
  tlBezel.position.set(tlAnchor[0] + 0.006, tlAnchor[1], tlAnchor[2]);
  tlExpG.add(tlBezel);
  tlExpG.add(
    createStandardFastenerBolt({
      size: 'M5',
      pos: [tlAnchor[0] + 0.006, tlAnchor[1], tlAnchor[2] + 0.0415],
      axis: [0, 0, 1],
      lengthMm: 12,
      withWasher: true,
      name: 'm08_taillight_m5',
    })
  );
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.068), tlMat);
  tl.position.set(tlAnchor[0] - 0.004, tlAnchor[1], tlAnchor[2]);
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
    detail: 'High-mounted red LED brake lamp behind rear headrest.',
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
