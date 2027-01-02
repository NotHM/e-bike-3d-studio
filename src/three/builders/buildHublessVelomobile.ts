import * as THREE from 'three';
import { createTubeBetween, type BuildContext, type Vec3Tuple } from '../geometryHelpers';
import {
  buildAeroModularBodyKit,
  type AeroBodyStyle,
} from '../modules/aeroModularKit';
import {
  buildRecumbentCore,
  RECUMBENT_SHARED_DATUMS,
} from '../modules/recumbentCoreModule';
import {
  createInternalRoutingGrommet,
  createOringSealRing,
  createStandardFastenerBolt,
} from '../modules/tubeRoutingAndHardware';

interface VelomobileStylePalette {
  primaryColorHex: number;
  secondaryColorHex: number;
  accentColorHex: number;
}

/**
 * Curated flagship motorsport automotive colorways for the 400V Hubless Velomobile
 * across all 4 bolt-on Class-A modular body styles (calm photorealistic PBR, 100% white-label).
 */
const VELOMOBILE_STYLE_PALETTES: Record<AeroBodyStyle, VelomobileStylePalette> = {
  panoramic: {
    primaryColorHex: 0x1f252e, // Stealth Obsidian
    secondaryColorHex: 0x13171e, // Deep Graphite
    accentColorHex: 0xd97706, // Anodized Copper
  },
  roadster: {
    primaryColorHex: 0x961924, // Racing Crimson
    secondaryColorHex: 0xe6dfd0, // Warm Champagne Cream
    accentColorHex: 0x94a3b8, // Satin Titanium
  },
  streamliner: {
    primaryColorHex: 0xe8edf3, // Titanium Silver-White
    secondaryColorHex: 0x0d3b54, // Midnight Ocean Teal
    accentColorHex: 0xd97706, // Anodized Copper
  },
  touring: {
    primaryColorHex: 0xc88a18, // Solar Racing Ochre
    secondaryColorHex: 0x181d24, // Carbon Slate
    accentColorHex: 0xd97706, // Anodized Copper
  },
};

/**
 * 400V Hubless Direct-Drive Velomobile (`velomobile_10`) — 1P Solo & 2P Inline Tandem.
 *
 * Built strictly on the SINGLE unified modular skateboard / T-spine chassis
 * (`recumbentCoreModule.ts`, shared verbatim with Classic Recumbent `rtrike_08`
 * and Model Y `model_y_14`) configured with:
 *   - Bolt-on `rearDrivetrainMode: 'hubless_400v'` (400V hubless donut rim-motor,
 *     CNC rear swingarm + piggyback monoshock, cutaway 2RS pivot & slew-ring bearings,
 *     and under-spine finned 400V floor battery pack)
 *   - Bolt-on 4-style Class-A modular bodywork, diamond-quilted bucket seats, shared
 *     OLED cockpit interior, and razor LED optics (`aeroModularKit.ts`) anchored cleanly
 *     to the 6 `RECUMBENT_FAIRING_HARDPOINTS` + standardized rear touring rack bosses.
 */
export function buildHublessVelomobile(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const style: AeroBodyStyle = ctx.aeroBodyStyle ?? 'panoramic';
  const palette = VELOMOBILE_STYLE_PALETTES[style];
  const isTwoSeater = Boolean(ctx.twoSeaterMode);
  const stretch = isTwoSeater ? RECUMBENT_SHARED_DATUMS.tandemStretchM : 0;

  // Sleek Round 2 rear swingarm-to-fuselage filler shrouds + stainless fasteners + grommet interface ties
  const buildRearSwingarmFillerShroud = (accentColorHex: number): THREE.Group => {
    const sx = -stretch;
    const pivotX = -0.34 + sx;
    const rearEdgeX = style === 'streamliner' ? -0.418 + sx : -0.465 + sx;
    const shroudFrontX = pivotX + 0.032; // -0.308 + sx
    const shroudG = new THREE.Group();
    shroudG.name = 'v10_rear_swingarm_filler_shroud';

    const epdmTrimMat = new THREE.MeshStandardMaterial({
      color: 0x14171c,
      metalness: 0.03,
      roughness: 0.9,
    });
    const archTrimMat = new THREE.MeshStandardMaterial({
      color: accentColorHex,
      metalness: 0.78,
      roughness: 0.26,
    });

    // Teardrop bulkhead-to-swingarm profile cleared ahead of 200 mm tire (-0.480 + sx)
    const shroudShape = new THREE.Shape();
    shroudShape.moveTo(shroudFrontX, 0.22);
    shroudShape.lineTo(rearEdgeX, 0.27);
    shroudShape.quadraticCurveTo(rearEdgeX - 0.008, 0.34, rearEdgeX, 0.41);
    shroudShape.lineTo(shroudFrontX, 0.452);
    shroudShape.quadraticCurveTo(shroudFrontX + 0.012, 0.336, shroudFrontX, 0.22);
    shroudShape.closePath();

    // Recessed pivot inspection window clearing pivBrg outer radius (0.030) by 6 mm
    const pivotCut = new THREE.Path();
    pivotCut.absarc(pivotX, 0.34, 0.036, 0, Math.PI * 2, true);
    shroudShape.holes.push(pivotCut);

    const shroudGeo = new THREE.ExtrudeGeometry(shroudShape, {
      depth: 0.01,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 1,
      curveSegments: 6,
    });
    shroudGeo.translate(0, 0, -0.005);

    ([-1, 1] as const).forEach((side) => {
      const sideTag = side > 0 ? 'hv' : 'brake';
      const panelZ = side * 0.186; // spans ±0.179..±0.193 -> >=7 mm clear of pivBrg ±0.172 and beam ±0.1615

      const panel = new THREE.Mesh(shroudGeo, m.carbonTwill);
      panel.name = `v10_filler_shroud_${sideTag}`;
      panel.position.z = panelZ;
      panel.castShadow = true;
      panel.receiveShadow = true;
      panel.userData.budgetTier = 'standard';
      shroudG.add(panel);

      // Machined copper/titanium accent collar framing the swingarm pivot window
      const pivotArch = new THREE.Mesh(
        new THREE.TorusGeometry(0.041, 0.0034, 5, 14, Math.PI * 1.45),
        archTrimMat
      );
      pivotArch.position.set(pivotX, 0.34, side * 0.1945);
      pivotArch.rotation.z = -Math.PI * 0.725;
      pivotArch.userData.budgetTier = 'standard';
      shroudG.add(pivotArch);

      // EPDM trailing-edge weather seal beading lip (clears tire & outer body wall)
      const trimCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(shroudFrontX, 0.453, panelZ),
        new THREE.Vector3(rearEdgeX, 0.411, panelZ),
        new THREE.Vector3(rearEdgeX - 0.007, 0.34, panelZ),
        new THREE.Vector3(rearEdgeX, 0.269, panelZ),
      ]);
      const trimLip = new THREE.Mesh(new THREE.TubeGeometry(trimCurve, 10, 0.0028, 5, false), epdmTrimMat);
      trimLip.name = `v10_filler_shroud_epdm_lip_${sideTag}`;
      trimLip.userData.budgetTier = 'background';
      trimLip.userData.isNonSolidHelper = true;
      shroudG.add(trimLip);

      // Twin CNC billet tie struts anchoring shroud cleanly to rear bulkhead spars (clear above/below swingarm)
      const upperAnchor: Vec3Tuple = [pivotX + 0.025, 0.435, side * 0.095];
      const upperPad: Vec3Tuple = [pivotX + 0.014, 0.422, side * 0.179];
      shroudG.add(createTubeBetween(upperAnchor, upperPad, 0.006, m.cncBillet, 6, false));
      const lowerAnchor: Vec3Tuple = [pivotX + 0.018, 0.26, side * 0.072];
      const lowerPad: Vec3Tuple = [pivotX + 0.014, 0.258, side * 0.179];
      shroudG.add(createTubeBetween(lowerAnchor, lowerPad, 0.006, m.cncBillet, 6, false));

      // Three M5 ISO 4762 fasteners with stainless DIN 125 washers pinning filler shroud to bulkhead
      const boltCoords: Array<[number, number]> = [
        [shroudFrontX - 0.016, 0.426],
        [rearEdgeX + 0.018, 0.39],
        [shroudFrontX - 0.016, 0.246],
      ];
      boltCoords.forEach(([bx, by], bIdx) => {
        shroudG.add(
          createStandardFastenerBolt({
            size: 'M5',
            pos: [bx, by, side * 0.193],
            axis: [0, 0, side],
            lengthMm: 14,
            withWasher: true,
            name: `v10_filler_shroud_m5_${sideTag}_${bIdx}`,
          })
        );
      });

      // Dual-bore PTFE-sleeved grommet interface tie & Viton O-ring seal where HV loom (+Z) / brake line (-Z) pass bulkhead
      const gX = pivotX - 0.018;
      const gY = 0.404;
      shroudG.add(
        createOringSealRing({
          radius: 0.012,
          tubeR: 0.0011,
          pos: [gX, gY, side * 0.1942],
          axis: [0, 0, side],
          name: `v10_bulkhead_grommet_oring_${sideTag}`,
        })
      );
      shroudG.add(
        createInternalRoutingGrommet({
          pos: [gX, gY, side * 0.193],
          normal: [0, 0, side],
          tangent: [1, 0, 0],
          boreCount: 2,
          withSleeve: true,
          label: `v10_bulkhead_interface_grommet_${sideTag}`,
        })
      );
    });

    return shroudG;
  };

  // 1. SINGLE UNIFIED MODULAR SKATEBOARD / T-SPINE CHASSIS + 400V HUBLESS REAR MODULE
  // Rename the chainless 400V telescoping dead-pedal boom `v10_drivetrain` -> `v10_footrest_boom`
  // so direct-drive hubless builds do not falsely identify as chain drivetrains in telemetry/audits.
  const coreCtx: BuildContext = {
    ...ctx,
    registerPart: (id, name, category, desc, group, explodeVec, mechanicalFits, details) => {
      if (id === 'v10_frame') {
        group.add(buildRearSwingarmFillerShroud(palette.accentColorHex));
      }
      const mappedId = id === 'v10_drivetrain' ? 'v10_footrest_boom' : id;
      let mappedFits = mechanicalFits;
      if (mechanicalFits && 'v10_drivetrain' in mechanicalFits) {
        mappedFits = { ...mechanicalFits };
        mappedFits.v10_footrest_boom = mappedFits.v10_drivetrain;
        delete mappedFits.v10_drivetrain;
      }
      ctx.registerPart(mappedId, name, category, desc, group, explodeVec, mappedFits, details);
    },
    addLabelAnchor: ctx.addLabelAnchor
      ? (spec) => {
          ctx.addLabelAnchor?.(
            spec.partId === 'v10_drivetrain' ? { ...spec, partId: 'v10_footrest_boom' } : spec
          );
        }
      : undefined,
  };

  const core = buildRecumbentCore(coreCtx, {
    prefix: 'v10',
    chassisMat: m.anodizedGunmetal,
    couplerAccentMat: m.copperAnodized,
    electricRearHub: true,
    rearDrivetrainMode: 'hubless_400v',
    structuralBatteryHub: true,
    narrowCockpitZ: 0.215,
    stickBaseX: -0.05,
    stickGripX: -0.045,
    stickGripY: 0.5,
    aeroRecline: true,
    includeFairingPylons: true,
    aeroWheelPants: false,
    aeroWheelCovers: style !== 'roadster',
    hideDefaultSeats: true,
    hideFrontFenders: style === 'streamliner',
    hideRearFender: true,
    includeHublessFloorBattery: true,
    includeFrameDecals: false,
    framePartName: isTwoSeater
      ? 'Shared 2P Tandem Skateboard Chassis & 400V Hubless Bulkhead'
      : 'Shared Modular Skateboard Chassis & 400V Hubless Bulkhead',
    framePartDesc: isTwoSeater
      ? 'Unified hydroformed gunmetal skateboard T-spine stretched +620 mm via twin copper-accented CNC tandem couplers, bolted to the 400V hubless swingarm bulkhead and 8 modular fairing hardpoints.'
      : 'Unified hydroformed gunmetal skateboard T-spine with copper-accented mid-frame CNC coupler, Ackermann steering crossbeam, bolted 400V hubless swingarm bulkhead, and 6 modular fairing hardpoints.',
    extraFrameFits: {
      v10_aero_shell: { maxSocketOverlap: 0.04, alignmentTolerance: 0.08, slideAxis: [0, 1, 0] },
      v10_interior: { maxSocketOverlap: 0.03, alignmentTolerance: 0.08, slideAxis: [0, 1, 0] },
      v10_seat: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      ...(style === 'touring'
        ? {
            v10_touring_luggage: {
              maxSocketOverlap: 0.02,
              alignmentTolerance: 0.06,
              slideAxis: [-1, 0, 0],
            },
          }
        : {}),
    },
  });

  // 2. BOLT-ON CLASS-A 4-STYLE MODULAR BODYWORK, QUILTED SEATS, INTERIOR & LIGHTING
  // Map primary canopy hatch compartment ID `v10_canopy_front` -> `v10_canopy_lid`
  // so the top-center `Open Canopy / Close Canopy` UI toggle animates seamlessly.
  const kitCtx: BuildContext = {
    ...ctx,
    addCompartmentTarget: ctx.addCompartmentTarget
      ? (spec) => {
          ctx.addCompartmentTarget?.(
            spec.id === 'v10_canopy_front' ? { ...spec, id: 'v10_canopy_lid' } : spec
          );
        }
      : undefined,
  };

  buildAeroModularBodyKit(kitCtx, {
    prefix: 'v10',
    style,
    twoSeater: isTwoSeater,
    stretch: core.stretch,
    isHublessRear: true,
    primaryColorHex: palette.primaryColorHex,
    secondaryColorHex: palette.secondaryColorHex,
    accentColorHex: palette.accentColorHex,
  });
}
