import * as THREE from 'three';
import type { AeroBodyStyle } from '../../types/studio';
import {
  createCableHarness,
  createChamferedEnclosure,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import { buildAeroModularBodyKit } from '../modules/aeroModularKit';
import { buildRecumbentCore } from '../modules/recumbentCoreModule';
import {
  createInternalRoutingGrommet,
  createOringSealRing,
  createStandardFastenerBolt,
} from '../modules/tubeRoutingAndHardware';

interface ModelYStylePalette {
  primaryColorHex: number;
  secondaryColorHex: number;
  accentColorHex: number;
}

/**
 * Curated calm automotive two-tone color palettes per `AeroBodyStyle` for Model Y (`model_y_14`).
 */
const MODEL_Y_STYLE_PALETTES: Record<AeroBodyStyle, ModelYStylePalette> = {
  panoramic: {
    primaryColorHex: 0xedf1f6, // Satin Arctic Pearl
    secondaryColorHex: 0x1e242c, // Matte Graphite
    accentColorHex: 0x84cc16, // Electric Lime
  },
  roadster: {
    primaryColorHex: 0x9e1b28, // Deep Crimson
    secondaryColorHex: 0xe9e2d0, // Warm Porcelain Cream
    accentColorHex: 0xd1d5db, // Brushed Silver
  },
  streamliner: {
    primaryColorHex: 0xf1f5f9, // Glacier White
    secondaryColorHex: 0x0e4d64, // Deep Ocean Teal
    accentColorHex: 0xcbd5e1, // Crisp Silver
  },
  touring: {
    primaryColorHex: 0xd99b1e, // Solar Amber Gold
    secondaryColorHex: 0x1e242c, // Matte Slate
    accentColorHex: 0x84cc16, // Electric Lime
  },
};

const OEM_PEARL_SHELL_WHITE_HEX = 0xe8eaef;
const OEM_ORANGE_ACCENT_HEX = 0xf97316;

/**
 * Model Y (`model_y_14`) — Modular Electric Aeromobile (1P Solo & 2P Inline Tandem).
 *
 * Built verbatim on the SINGLE unified modular skateboard / T-spine chassis
 * (`recumbentCoreModule.ts`) shared across Classic Recumbent (`rtrike_08`),
 * Model Y (`model_y_14`), and Hubless Velomobile (`velomobile_10`) — reusing the exact
 * hydroformed spine, mid-frame CNC coupler (+620 mm 2P stretch), transverse Ackermann
 * crossbeam, steerable 20" front wheels, telescoping crank boom (`my14_crank_boom`),
 * multi-idler ISO 606 drivetrain, standardized bolt-on seat rails, and 6 fairing hardpoints,
 * paired with:
 *   - 26" Structural Battery Hub Motor rear wheel + 10-speed pedal-assist cassette
 *   - Low-CG 48V 20Ah (960Wh) under-spine keel slide-out battery bay (`my14_battery`)
 *   - Reusable 4-style Class-A modular body kit (`aeroModularKit.ts`):
 *     `'panoramic'` | `'roadster'` | `'streamliner'` | `'touring'`
 */
export function buildModelYAeromobile(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const style: AeroBodyStyle = ctx.aeroBodyStyle ?? 'panoramic';
  const palette = MODEL_Y_STYLE_PALETTES[style];

  // Respect active Paint Shop frame/accent overrides seamlessly without mutating OEM palettes
  const pearlHex = m.pearlShellWhite.color.getHex();
  const accentMatHex = m.orangeAccent.color.getHex();
  const hasPaintShopFrameOverride = pearlHex !== OEM_PEARL_SHELL_WHITE_HEX;
  const hasPaintShopAccentOverride = accentMatHex !== OEM_ORANGE_ACCENT_HEX;

  const primaryColorHex = hasPaintShopFrameOverride ? pearlHex : palette.primaryColorHex;
  const accentColorHex = hasPaintShopAccentOverride ? accentMatHex : palette.accentColorHex;
  const couplerAccentMat =
    hasPaintShopFrameOverride || style === 'panoramic' || style === 'touring'
      ? m.limeAnodized
      : m.cncBillet;

  // =========================================================================
  // 1-6. SINGLE UNIFIED 1P/2P MODULAR RECUMBENT SKATEBOARD CHASSIS CORE
  // =========================================================================
  const core = buildRecumbentCore(ctx, {
    prefix: 'my14',
    chassisMat: m.anodizedGunmetal,
    couplerAccentMat,
    rearDrivetrainMode: 'spoked_ebike',
    electricRearHub: true,
    structuralBatteryHub: true,
    narrowCockpitZ: 0.215,
    stickBaseX: -0.05,
    stickGripX: -0.045,
    stickGripY: 0.5,
    aeroRecline: true,
    includeFairingPylons: true,
    aeroWheelPants: style !== 'streamliner',
    aeroWheelCovers: style !== 'roadster',
    hideDefaultSeats: true,
    hideFrontFenders: style === 'streamliner',
    hideRearFender: style === 'streamliner',
    includeFrameDecals: false,
    framePartName: ctx.twoSeaterMode
      ? 'Shared 2P Tandem Modular Recumbent Skateboard'
      : 'Shared Modular Recumbent Skateboard Chassis',
    framePartDesc: ctx.twoSeaterMode
      ? 'Universal hydroformed gunmetal T-spine skateboard extended by a 620 mm twin-collar tandem splice, Ackermann crossbeam, standardized seat rails, rear rack bosses, and 8 bolted fairing hardpoints.'
      : 'Universal hydroformed gunmetal T-spine skateboard with CNC mid-coupler, Ackermann crossbeam, standardized seat rails, rear rack bosses, and 6 bolted fairing hardpoints.',
    extraFrameFits: {
      my14_aero_shell: { maxSocketOverlap: 0.04, alignmentTolerance: 0.08, slideAxis: [0, 1, 0] },
      my14_interior: { maxSocketOverlap: 0.03, alignmentTolerance: 0.08, slideAxis: [0, 1, 0] },
      my14_battery: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, -1, 0] },
      ...(style === 'touring'
        ? {
            my14_touring_luggage: {
              maxSocketOverlap: 0.03,
              alignmentTolerance: 0.08,
              slideAxis: [-1, 0, 0],
            },
          }
        : {}),
    },
  });

  const { isTwoSeater, stretch, rearAxle } = core;
  const sx = -stretch;

  // =========================================================================
  // 7. CLASS-A 4-STYLE MODULAR BODY KIT (SEATS, INTERIOR, SHELL, CANOPY, LIGHTS)
  // =========================================================================
  buildAeroModularBodyKit(ctx, {
    prefix: 'my14',
    style,
    twoSeater: isTwoSeater,
    stretch,
    isHublessRear: false,
    primaryColorHex,
    secondaryColorHex: palette.secondaryColorHex,
    accentColorHex,
  });

  // =========================================================================
  // 8. LOW-CG 48V 20Ah (960Wh) UNDER-SPINE KEEL SLIDE-OUT BATTERY (`my14_battery`)
  //    Clears inner aero tub floor (y=0.1575) by +12.5 mm, left carpet mat (z=-0.126)
  //    by >= 2 mm, and +Z chainline (z=+0.068) by +50 mm with 0 Z-fighting!
  // =========================================================================
  const batG = new THREE.Group();

  const batAccentMat = new THREE.MeshStandardMaterial({
    color: accentColorHex,
    metalness: 0.65,
    roughness: 0.3,
  });

  // Fixed CNC spine clamp hangers gripping the lower half of the shared T-spine (y = 0.240..0.276 -> 6 mm clear below interior console saddle y=0.282!)
  const clampXs = [-0.28, -0.07, 0.14];
  clampXs.forEach((cx, ci) => {
    const saddleClamp = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.066), m.cncBillet);
    saddleClamp.position.set(cx, 0.258, 0);
    saddleClamp.userData.budgetTier = 'standard';
    batG.add(saddleClamp);

    // Twin standardized ISO 4762 M6 clamp bolts with DIN 125 washers & DIN 985 Nyloc nuts
    ([-0.0085, 0.0085] as const).forEach((bx, bi) => {
      batG.add(
        createStandardFastenerBolt({
          size: 'M6',
          pos: [cx + bx, 0.246, 0.033],
          axis: [0, 0, 1],
          lengthMm: 70,
          withWasher: true,
          withNylocNut: true,
          name: `my14_keel_clamp_m6_${ci}_${bi}`,
        })
      );
    });

    // Lateral keel rail cross-bridge extending strictly to -Z side (z = -0.116..+0.016)
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.01, 0.132), m.anodizedGunmetal);
    crossBar.position.set(cx, 0.242, -0.05);
    crossBar.userData.budgetTier = 'standard';
    batG.add(crossBar);
  });

  // Dual-bore sleeved internal routing grommet for the spine HV battery disconnect conduit
  batG.add(
    createInternalRoutingGrommet({
      pos: [-0.28, 0.262, -0.033],
      normal: [0, 0, -1],
      tangent: [1, 0, 0],
      boreCount: 2,
      withSleeve: true,
      label: 'my14_hv_disconnect_grommet',
    })
  );

  // Longitudinal keel battery guide rails (fixed to spine cradle)
  [-0.11, 0.01].forEach((rz) => {
    const guideRail = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.008, 0.012), m.silverAluminum);
    guideRail.position.set(-0.07, 0.24, rz);
    guideRail.userData.budgetTier = 'standard';
    batG.add(guideRail);
  });

  // Slide-out 48V 20Ah (960Wh) Lithium Keel Pack (`my14_battery_slide`, y = 0.170..0.236, z = -0.118..+0.018)
  const batSlideG = new THREE.Group();
  batG.add(batSlideG);

  const keelPack = createChamferedEnclosure(0.56, 0.066, 0.132, 0.011, m.matteBlack, {
    bevel: 0.004,
    louvers: 4,
    seamMat: m.anodizedGunmetal,
  });
  keelPack.position.set(-0.07, 0.203, -0.05);
  keelPack.userData.budgetTier = 'hero';
  batSlideG.add(keelPack);

  // Weatherproof EPDM stadium gasket collar wrapping the slide-out 48V 960Wh drawer bezel
  // (built directly via createOringSealRing then elongated horizontally with uniform cord radius)
  const drawerGasket = createOringSealRing({
    radius: 0.0335,
    tubeR: 0.0021,
    pos: [-0.07, 0.203, -0.114],
    axis: [0, 0, -1],
    colorHex: 0x16191f,
    name: 'my14_battery_epdm_gasket',
  });
  const gasketMesh = drawerGasket.children[0] as THREE.Mesh | undefined;
  if (gasketMesh?.geometry) {
    const posAttr = gasketMesh.geometry.getAttribute('position');
    const halfStraight = 0.2465;
    for (let i = 0; i < posAttr.count; i++) {
      const gx = posAttr.getX(i);
      posAttr.setX(i, gx >= 0 ? gx + halfStraight : gx - halfStraight);
    }
    posAttr.needsUpdate = true;
    gasketMesh.geometry.computeVertexNormals();
    gasketMesh.geometry.computeBoundingSphere();
  }
  batSlideG.add(drawerGasket);

  // Clean BMS status stripe, recessed billet pull handle & keylock on outer -Z service face (z <= -0.123 -> clear of -0.126 carpet mat!)
  const batBadge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.004), batAccentMat);
  batBadge.position.set(-0.07, 0.205, -0.118);
  batBadge.userData.budgetTier = 'standard';
  batSlideG.add(batBadge);

  const pullHandle = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.011, 0.008), m.cncBillet);
  pullHandle.position.set(-0.25, 0.203, -0.12);
  pullHandle.userData.budgetTier = 'standard';
  batSlideG.add(pullHandle);

  const lockCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 10), m.chrome);
  lockCyl.rotation.x = Math.PI / 2;
  lockCyl.position.set(0.15, 0.212, -0.118);
  lockCyl.userData.budgetTier = 'standard';
  batSlideG.add(lockCyl);

  // High-voltage power feed loom routed cleanly from drawer top through the -0.28 HV disconnect grommet & lower-left (-Z) spine flank (y = 0.256 -> 26 mm clear below 2P console saddle y = 0.282!)
  const hvPts: Vec3Tuple[] = [
    [-0.28, 0.236, -0.042],
    [-0.28, 0.262, -0.042],
    [-0.38, 0.256, -0.044],
    ...(isTwoSeater ? ([[-0.78, 0.256, -0.044]] as Vec3Tuple[]) : []),
    [-0.42 + sx, 0.34, -0.075],
    [rearAxle[0] + 0.04, rearAxle[1] + 0.01, -0.088],
  ];
  batG.add(createCableHarness(hvPts, 0.0042, m.orangeAccent, [[-0.42 + sx, 0.34, -0.075]], m.cncBillet));

  registerCompartmentSubgroup(ctx, {
    id: 'my14_battery_slide',
    partId: 'my14_battery',
    label: 'Under-Spine 960Wh Keel Battery',
    group: batSlideG,
    pivotLocal: [-0.07, 0.203, -0.05],
    slideVec: [0, 0, -0.26],
    motionType: 'slide',
  });

  registerLabelAnchor(ctx, {
    id: 'my14_bat_keel',
    partId: 'my14_battery',
    label: '48V 20Ah (960Wh) Keel Battery',
    detail: 'Slide-out under-spine lithium drawer clamped below the shared T-spine, clear of +Z chainline.',
    category: 'Powertrain',
    targetObject: batSlideG,
    localOffset: [-0.07, 0.203, -0.12],
    leaderDir: [-0.2, -0.5, -0.8],
  });

  ctx.registerPart(
    'my14_battery',
    '48V 20Ah (960Wh) Under-Spine Keel Battery',
    'Powertrain',
    'Low-CG 48V 20Ah (960Wh) slide-out lithium keel battery pack clamped directly beneath the shared modular T-spine and clear of the +Z chainline.',
    batG,
    [0, -0.22, -0.28],
    undefined,
    {
      priceUsd: 620,
      subcomponents: [
        {
          id: 'keel_pack',
          name: '48V 20Ah (960Wh) 21700 Lithium Keel Module',
          role: 'Ultra-low center of gravity under-spine pack powering the 26-inch structural rear hub motor.',
          priceUsd: 540,
        },
        {
          id: 'keel_cradle',
          name: 'CNC Spine Saddle Clamps & Slide-Out Tray',
          role: 'Clamps cleanly below the shared T-spine with left-side non-chain slide removal.',
          priceUsd: 80,
        },
      ],
    }
  );
}
