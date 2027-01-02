import type { BuildContext } from '../geometryHelpers';
import {
  buildAeroModularBodyKit,
  type AeroBodyStyle,
} from '../modules/aeroModularKit';
import { buildRecumbentCore } from '../modules/recumbentCoreModule';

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

  // 1. SINGLE UNIFIED MODULAR SKATEBOARD / T-SPINE CHASSIS + 400V HUBLESS REAR MODULE
  // Rename the chainless 400V telescoping dead-pedal boom `v10_drivetrain` -> `v10_footrest_boom`
  // so direct-drive hubless builds do not falsely identify as chain drivetrains in telemetry/audits.
  const coreCtx: BuildContext = {
    ...ctx,
    registerPart: (id, name, category, desc, group, explodeVec, mechanicalFits, details) => {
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
