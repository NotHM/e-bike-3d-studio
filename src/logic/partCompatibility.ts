import {
  getEffectivePowerClass,
  MODEL_ORDER,
} from '../data/models';
import {
  PART_LIBRARY,
  PART_LIBRARY_BY_ID,
  VEHICLE_INTERFACE_PROFILES,
  type PartLibraryItem,
  type ScadModuleRef,
  type VehicleInterfaceProfile,
} from '../data/partLibrary';
import { resolveEffectiveBbShell } from './frameShellPresets';
import type { BikeModelId } from '../types/studio';

export type CompatibilityStatus = 'compatible' | 'adapter_needed' | 'incompatible';

export interface AdapterSpec {
  name: string;
  dimensions: string;
  estCostUsd: number;
  estMassG: number;
  scadRef?: ScadModuleRef;
}

export interface CompatibilityOptions {
  cruiserPowerMode?: 'pedal' | 'electric';
}

export interface CompatibilityResult {
  partId: string;
  modelId: BikeModelId;
  context: { cruiserPowerMode: 'pedal' | 'electric' };
  status: CompatibilityStatus;
  reasons: string[];
  adapters: AdapterSpec[];
  pairingBadge?: 'recommended' | 'avoid';
  clearanceDeltasMm?: Record<string, number>;
  weightDeltaG?: number;
  costDeltaUsd?: number;
  replacesPartId?: string;
}

export interface VehicleCompatibilitySummary {
  modelId: BikeModelId;
  compatibleCount: number;
  adapterCount: number;
  incompatibleCount: number;
  results: CompatibilityResult[];
}

const SEVERITY: Record<CompatibilityStatus, number> = {
  compatible: 0,
  adapter_needed: 1,
  incompatible: 2,
};

function escalate(
  current: CompatibilityStatus,
  next: CompatibilityStatus
): CompatibilityStatus {
  return SEVERITY[next] > SEVERITY[current] ? next : current;
}

function finalizeResult(
  part: PartLibraryItem,
  vehicle: VehicleInterfaceProfile,
  cruiserPowerMode: 'pedal' | 'electric',
  status: CompatibilityStatus,
  reasons: string[],
  adapters: AdapterSpec[],
  clearanceDeltasMm?: Record<string, number>,
  pairingBadge?: 'recommended' | 'avoid'
): CompatibilityResult {
  const adapterCost = adapters.reduce((sum, a) => sum + a.estCostUsd, 0);
  const adapterMass = adapters.reduce((sum, a) => sum + a.estMassG, 0);
  const hasDeltas = clearanceDeltasMm && Object.keys(clearanceDeltasMm).length > 0;
  return {
    partId: part.id,
    modelId: vehicle.modelId,
    context: { cruiserPowerMode },
    status,
    reasons,
    adapters,
    ...(pairingBadge ? { pairingBadge } : {}),
    ...(hasDeltas ? { clearanceDeltasMm } : {}),
    weightDeltaG: part.massG + adapterMass,
    costDeltaUsd: part.costUsd + adapterCost,
    ...(part.preview.partIdRef ? { replacesPartId: part.preview.partIdRef } : {}),
  };
}

/**
 * Evaluates a single open-source Part Library item against any of the 13 active studio targets
 * (`wheel_00` + all 12 vehicles), enforcing Classics non-electric rules first and returning
 * exact dimensional reasons, pairing badges, or adapter/shim specs.
 */
export function evaluatePartCompatibility(
  partOrId: PartLibraryItem | string,
  modelId: BikeModelId,
  options: CompatibilityOptions = {}
): CompatibilityResult {
  const part = typeof partOrId === 'string' ? PART_LIBRARY_BY_ID[partOrId] : partOrId;
  if (!part) {
    throw new Error(`Unknown Part Library ID: ${String(partOrId)}`);
  }
  const vehicle = VEHICLE_INTERFACE_PROFILES[modelId];
  const cruiserPowerMode = options.cruiserPowerMode ?? 'electric';
  const effectivePowerClass = getEffectivePowerClass(modelId, cruiserPowerMode);
  const isClassicPedal = effectivePowerClass === 'non_electric';
  const specs = part.specs;

  let status: CompatibilityStatus = 'compatible';
  const reasons: string[] = [];
  const adapters: AdapterSpec[] = [];
  const clearanceDeltasMm: Record<string, number> = {};
  let pairingBadge: 'recommended' | 'avoid' | undefined;

  if (specs.recommendedModels?.includes(modelId)) pairingBadge = 'recommended';
  else if (specs.avoidModels?.includes(modelId)) pairingBadge = 'avoid';

  // 0. Standalone structural hub (`wheel_00`) only accepts hub-internal / fixture / matching rotor/tire parts
  if (vehicle.isStandaloneHub) {
    const allowedOnHub =
      Boolean(specs.isStandaloneHubInternal) ||
      part.id === 'fixture_8020_alignment_jig' ||
      part.id === 'fixture_wheel00_rim_mold' ||
      part.id === 'fixture_wheel00_spider_mold' ||
      part.id === 'hw_iso_fastener_kit' ||
      part.id === 'brk_rotor_180_6bolt' ||
      part.id === 'brk_caliper_hydraulic_2p' ||
      part.id === 'light_cob_rim_halos_12v' ||
      part.id === 'shell_hardware_shell_kit';
    if (!allowedOnHub) {
      return finalizeResult(
        part,
        vehicle,
        cruiserPowerMode,
        'incompatible',
        ['Standalone hub wheel (wheel_00) has no frame, fork, cockpit, or seat interface.'],
        [],
        undefined,
        pairingBadge
      );
    }
    return finalizeResult(part, vehicle, cruiserPowerMode, 'compatible', [], [], undefined, pairingBadge);
  }

  // 1. CLASSICS NON-ELECTRIC GATE (highest precedence!)
  const partV = specs.voltageClassV ?? 0;
  const isElectricPart =
    part.category === 'power_batteries' ||
    (specs.powerWatts ?? 0) > 0 ||
    partV > 0 ||
    Boolean(specs.isElectricControl);

  if (isClassicPedal && isElectricPart) {
    if (vehicle.dualModeElectric && modelId === 'cruiser_02') {
      if (partV === 48 || partV === 12) {
        status = escalate(status, 'adapter_needed');
        reasons.push(
          'Model H is in Classic Pedal mode; switch to E-Bike mode to enable electric power/lighting.'
        );
        adapters.push({
          name: 'Model H E-Bike Mode Conversion Harness',
          dimensions: '48V power mode toggle + controller loom',
          estCostUsd: 0,
          estMassG: 0,
        });
      } else {
        status = escalate(status, 'incompatible');
        reasons.push(
          `Classic pedal build (${vehicle.displayName}) prohibits ${partV || 48}V propulsion, battery, or HV wiring.`
        );
      }
    } else {
      status = escalate(status, 'incompatible');
      reasons.push(
        `Classic pedal build (${vehicle.displayName}) prohibits electric propulsion, battery, or powered lighting (${partV}V / ${specs.powerWatts ?? 0}W).`
      );
    }
    if (status === 'incompatible') {
      return finalizeResult(part, vehicle, cruiserPowerMode, status, reasons, adapters, undefined, pairingBadge);
    }
  }

  // 2. VOLTAGE & POWER CLASS CHECK (electric models)
  if (!isClassicPedal && isElectricPart) {
    const vehV = vehicle.nominalVoltageV;
    if (partV === 12) {
      status = escalate(status, 'adapter_needed');
      reasons.push(`12V accessory on ${vehV}V vehicle bus requires isolated step-down converter.`);
      adapters.push({
        name: `${vehV}V → 12V Isolated DC-DC Buck Converter`,
        dimensions: '62 × 36 × 22 mm IP67 potted module (5A)',
        estCostUsd: 22,
        estMassG: 85,
      });
    } else if (partV > 0 && partV !== vehV) {
      status = escalate(status, 'incompatible');
      reasons.push(
        `Voltage mismatch: part is ${partV}V nominal, ${vehicle.displayName} runs a ${vehV}V bus (BMS/LVC incompatible).`
      );
    }
  }

  // 2b. SHARED PLATFORM LOCK (e.g. Recumbent ↔ Model Y bolt-on items)
  if (
    part.sharedAcross &&
    part.sharedAcross.length > 0 &&
    part.id.startsWith('my14_') &&
    !part.sharedAcross.includes(modelId)
  ) {
    return finalizeResult(
      part,
      vehicle,
      cruiserPowerMode,
      'incompatible',
      [`${part.shortLabel} bolts exclusively onto the Model Y shared recumbent platform hardpoints.`],
      [],
      undefined,
      pairingBadge
    );
  }
  if (
    part.id.startsWith('rec_') &&
    part.sharedAcross &&
    !part.sharedAcross.includes(modelId)
  ) {
    return finalizeResult(
      part,
      vehicle,
      cruiserPowerMode,
      'incompatible',
      [`${part.shortLabel} is part of the shared Recumbent / Model Y 1P/2P folding spine platform.`],
      [],
      undefined,
      pairingBadge
    );
  }

  // 3. FIXTURES & MOLDS (bench tooling)
  if (part.category === 'fixtures') {
    if (part.id === 'fixture_8020_alignment_jig' || part.id === 'fixture_bespoke_bag_pattern') {
      return finalizeResult(part, vehicle, cruiserPowerMode, 'compatible', [], []);
    }
    if (part.id === 'fixture_wheel00_rim_mold' || part.id === 'fixture_wheel00_spider_mold') {
      if (vehicle.rearWheelDiameterIn !== 20 && vehicle.frontWheelDiameterIn !== 20) {
        return finalizeResult(
          part,
          vehicle,
          cruiserPowerMode,
          'incompatible',
          [`20" structural wheel tooling does not match ${vehicle.displayName} wheel diameters.`],
          []
        );
      }
      return finalizeResult(part, vehicle, cruiserPowerMode, 'compatible', [], []);
    }
    if (part.id === 'fixture_hubless_wheel_molds' && !vehicle.isHubless) {
      return finalizeResult(
        part,
        vehicle,
        cruiserPowerMode,
        'incompatible',
        [`Hubless stator/airgap molds apply exclusively to Hubless Moto & Hubless Velomobile.`],
        []
      );
    }
    if (part.id === 'fixture_trike_aarm_mold' && !vehicle.isTrike) {
      return finalizeResult(
        part,
        vehicle,
        cruiserPowerMode,
        'incompatible',
        [`Wishbone A-arm compression die requires a reverse-trike front end.`],
        []
      );
    }
    if (part.id === 'fixture_recumbent_spine_mold' && !part.sharedAcross?.includes(modelId)) {
      return finalizeResult(
        part,
        vehicle,
        cruiserPowerMode,
        'incompatible',
        [`Shared 1P/2P Recumbent/Model Y spine die targets rtrike_08 and model_y_14.`],
        []
      );
    }
    if (part.id === 'fixture_triple_clamp_mold' && vehicle.headtubeStandard !== 'moto_triple_55') {
      return finalizeResult(
        part,
        vehicle,
        cruiserPowerMode,
        'incompatible',
        [`Triple-clamp fixture expects 55 mm moto neck; ${vehicle.displayName} uses ${vehicle.headtubeStandard}.`],
        []
      );
    }
    if (vehicle.isTrike || vehicle.isTandem || vehicle.isCargoFront) {
      status = escalate(status, 'adapter_needed');
      reasons.push(
        `${vehicle.displayName} chassis envelope exceeds standard 2-wheeler mold length; requires extended 220 mm dovetail FDM tiles.`
      );
      adapters.push({
        name: 'Extended 220 mm Dovetail FDM Tile Array + Tie-Rods',
        dimensions: '6 additional 220 × 220 mm interlocking tiles',
        estCostUsd: 48,
        estMassG: 1800,
        scadRef: {
          file: 'hardware/scad/ebike_scad/molds/mold_core.scad',
          moduleName: 'eb_mold_tile_220',
        },
      });
    }
    return finalizeResult(part, vehicle, cruiserPowerMode, status, reasons, adapters);
  }

  // 4. PRE-MADE FRAMEBUILDING SHELLS
  if (part.category === 'frame_shells' && specs.frameShellPresetId) {
    const presetId = specs.frameShellPresetId;
    if (!vehicle.supportedShellFamilies.includes(presetId)) {
      status = escalate(status, 'incompatible');
      reasons.push(
        `Shell family '${part.shortLabel}' does not match ${vehicle.displayName} chassis geometry.`
      );
      return finalizeResult(part, vehicle, cruiserPowerMode, status, reasons, adapters);
    }
    const effectiveBb = resolveEffectiveBbShell(presetId, modelId, cruiserPowerMode);
    if (isClassicPedal && specs.bbShell === 'direct_drive_spine' && effectiveBb !== 'direct_drive_spine') {
      status = escalate(status, 'adapter_needed');
      reasons.push(
        `Classic pedal trike requires threaded ${effectiveBb.toUpperCase()} bottom-bracket mandrel instead of ESC spine.`
      );
      adapters.push({
        name: `${effectiveBb.toUpperCase()} Drop-In Threaded BB Mandrel Shell`,
        dimensions: '68 mm wide × Ø40 mm bonded 6061/brass sleeve',
        estCostUsd: 38,
        estMassG: 185,
        scadRef: {
          file: 'hardware/scad/ebike_scad/molds/frame_shells.scad',
          moduleName: 'eb_shell_bb',
        },
      });
    }
    return finalizeResult(part, vehicle, cruiserPowerMode, status, reasons, adapters);
  }

  // 5. HANDLEBARS (all 15 archetypes: mount type, clamp OD, recommended/avoid pairings, USS/tiller, canopy)
  if (part.category === 'handlebars') {
    const mountType = specs.cockpitMountType ?? 'steerer_stem';
    const barClamp = specs.clampOdMm ?? 31.8;

    // 5a. Special cockpit mount types
    if (mountType === 'fork_clipon') {
      if (!vehicle.isHubless) {
        status = escalate(status, 'incompatible');
        reasons.push('Ø46 mm split fork-stanchion clip-ons require exposed USD superbike fork tubes (Hubless Moto).');
      }
      return finalizeResult(part, vehicle, cruiserPowerMode, status, reasons, adapters, undefined, pairingBadge);
    }
    if (mountType === 'uss_underseat' || mountType === 'tiller_center') {
      if (!vehicle.hasUnderSeatSteering) {
        status = escalate(status, 'incompatible');
        reasons.push(
          `${part.shortLabel} requires recumbent/aeromobile under-seat or center-tiller steering linkage.`
        );
      } else if (mountType === 'tiller_center' && barClamp !== (vehicle.stemClampOdMm ?? 22.2)) {
        status = escalate(status, 'adapter_needed');
        reasons.push(
          `Center tiller uses Ø${barClamp.toFixed(1)} mm U-joint column vs Ø${(vehicle.stemClampOdMm ?? 22.2).toFixed(1)} mm USS mount.`
        );
        adapters.push({
          name: 'Folding Center-Tiller U-Joint Steerer Column',
          dimensions: 'Ø25.4 mm pivoting column + kingpin pushrod clevis',
          estCostUsd: 42,
          estMassG: 265,
        });
      }
      return finalizeResult(part, vehicle, cruiserPowerMode, status, reasons, adapters, undefined, pairingBadge);
    }
    if (mountType === 'bayonet_aero') {
      if (!vehicle.isAeroBeam) {
        status = escalate(status, 'incompatible');
        reasons.push(
          'Bayonet Aero TT basebar integrates into the Road Bike cantilever headtube shroud.'
        );
        return finalizeResult(part, vehicle, cruiserPowerMode, status, reasons, adapters, undefined, pairingBadge);
      }
      return finalizeResult(part, vehicle, cruiserPowerMode, 'compatible', [], [], undefined, pairingBadge);
    }

    // 5b. Standard stem / moto fatbar on USS trikes -> incompatible
    if (vehicle.hasUnderSeatSteering) {
      status = escalate(status, 'incompatible');
      reasons.push(
        `${vehicle.displayName} uses under-seat side-stick (USS) / tiller steering; upright/drop bars cannot mount.`
      );
      return finalizeResult(part, vehicle, cruiserPowerMode, status, reasons, adapters, undefined, pairingBadge);
    }

    // 5c. Clamp OD compatibility (22.2 / 25.4 / 28.6 / 31.8 / 35.0 mm)
    const stemBore = vehicle.stemClampOdMm ?? 31.8;
    if (barClamp > stemBore) {
      status = escalate(status, 'incompatible');
      reasons.push(`Bar clamp OD ${barClamp.toFixed(1)} mm exceeds stem bore ${stemBore.toFixed(1)} mm.`);
    } else if (barClamp < stemBore) {
      status = escalate(status, 'adapter_needed');
      reasons.push(
        `Bar clamp OD ${barClamp.toFixed(1)} mm is smaller than ${stemBore.toFixed(1)} mm stem bore; split shim required.`
      );
      adapters.push({
        name: `CNC Split Stem Shim (${barClamp.toFixed(1)} → ${stemBore.toFixed(1)} mm)`,
        dimensions: `ID ${barClamp.toFixed(1)} mm / OD ${stemBore.toFixed(1)} mm × 44 mm wide`,
        estCostUsd: 12,
        estMassG: 18,
      });
    }

    if (vehicle.maxBarWidthMm && specs.barWidthMm && specs.barWidthMm.default > vehicle.maxBarWidthMm) {
      clearanceDeltasMm.barWidthOverCanopyMm = specs.barWidthMm.default - vehicle.maxBarWidthMm;
      status = escalate(status, 'incompatible');
      reasons.push(
        `Bar width ${specs.barWidthMm.default} mm exceeds enclosed canopy clearance (${vehicle.maxBarWidthMm} mm).`
      );
    }
    if (
      vehicle.hasIndirectSteeringMast &&
      (part.id === 'bar_road_drop' || part.id === 'bar_classic_drop' || part.id === 'bar_bullhorn')
    ) {
      status = escalate(status, 'adapter_needed');
      reasons.push('Long-John indirect steering mast benefits from high-rise spacer to clear forward cargo deck.');
      adapters.push({
        name: '60 mm Steerer Mast Extension & Cable Guide',
        dimensions: 'Ø28.6 mm × 60 mm CNC alloy riser',
        estCostUsd: 24,
        estMassG: 112,
      });
    }
    if (pairingBadge === 'avoid' && status === 'compatible') {
      status = escalate(status, 'adapter_needed');
      reasons.push(
        `${part.shortLabel} ergonomics are not recommended for ${vehicle.displayName} riding posture.`
      );
      adapters.push({
        name: 'Offset Reach/Rise Ergonomic Stem Adapter',
        dimensions: '±35 mm rise / 45–90 mm reach adjustable CNC stem',
        estCostUsd: 38,
        estMassG: 165,
      });
    }
  }

  // 6. FORKS & HEADTUBE / STEERER
  if (part.category === 'forks') {
    if (Boolean(specs.isAeroBeamComponent) && !vehicle.isAeroBeam) {
      status = escalate(status, 'incompatible');
      reasons.push('Bayonet NACA fork fairing integrates specifically into the Aero Beam headtube nose.');
    } else if (Boolean(specs.isTrikeComponent) !== vehicle.isTrike) {
      status = escalate(status, 'incompatible');
      reasons.push(
        specs.isTrikeComponent
          ? `Dual-A-arm trike front suspension cannot fit 2-wheeled ${vehicle.displayName}.`
          : `Single 2-wheeler fork cannot mount to reverse-trike kingpin front end (${vehicle.displayName}).`
      );
    } else if (specs.headtubeStandard && specs.headtubeStandard !== vehicle.headtubeStandard) {
      if (
        specs.headtubeStandard === 'moto_triple_55' ||
        vehicle.headtubeStandard === 'moto_triple_55'
      ) {
        status = escalate(status, 'incompatible');
        reasons.push(
          `Headtube mismatch: fork uses ${specs.headtubeStandard}, frame uses ${vehicle.headtubeStandard}.`
        );
      } else if (
        specs.steererOdMm === 28.6 &&
        (vehicle.headtubeStandard === 'zs44_56_tapered' ||
          vehicle.headtubeStandard === 'is42_52_tapered')
      ) {
        status = escalate(status, 'adapter_needed');
        reasons.push(
          `Straight 28.6 mm steerer in tapered ${vehicle.headtubeStandard} headtube needs a crown-race reducer.`
        );
        adapters.push({
          name: '1-1/8" to 1.5" Tapered Crown-Race Reducer',
          dimensions: 'ID 30.0 mm / OD 40.0 mm, 45° chamfer',
          estCostUsd: 18,
          estMassG: 28,
        });
      } else if (
        specs.headtubeStandard === 'zs44_56_tapered' &&
        vehicle.headtubeStandard === 'ec44_straight'
      ) {
        status = escalate(status, 'adapter_needed');
        reasons.push(
          `Tapered fork requires lower external EC44/40 cup to clear straight ${vehicle.headtubeStandard} headtube.`
        );
        adapters.push({
          name: 'EC44/40 Lower External Headset Cup',
          dimensions: 'Press OD 44.0 mm / 1.5" sealed bearing',
          estCostUsd: 34,
          estMassG: 62,
        });
      }
    }
    if (
      !vehicle.isTrike &&
      specs.wheelDiameterIn &&
      Math.abs(specs.wheelDiameterIn - vehicle.frontWheelDiameterIn) > 2
    ) {
      clearanceDeltasMm.wheelDiameterDeltaMm = Math.round(
        (specs.wheelDiameterIn - vehicle.frontWheelDiameterIn) * 25.4
      );
      status = escalate(status, 'incompatible');
      reasons.push(
        `Fork wheel size ${specs.wheelDiameterIn}" differs from vehicle front ${vehicle.frontWheelDiameterIn}" (geometry & ground clearance violation).`
      );
    }
  }

  // 7. WHEELS (axle, dropout spacing, diameter, tire width, hubless bore, road disc)
  if (part.category === 'wheels') {
    const useFront = specs.wheelAxlePosition === 'front';
    const vehAxle = useFront ? vehicle.frontAxleStandard : vehicle.rearAxleStandard;
    const vehSpacing = useFront ? vehicle.frontDropoutSpacingMm : vehicle.rearDropoutSpacingMm;
    const vehDiam = useFront ? vehicle.frontWheelDiameterIn : vehicle.rearWheelDiameterIn;
    const vehMaxTire = useFront ? vehicle.frontMaxTireWidthIn : vehicle.rearMaxTireWidthIn;

    if (Boolean(specs.isHublessComponent) && !vehicle.isHubless) {
      status = escalate(status, 'incompatible');
      reasons.push(
        `300 mm hubless slewing wheel cannot fit standard axle dropouts on ${vehicle.displayName}.`
      );
    } else if (!specs.isHublessComponent && vehicle.isHubless && !useFront) {
      status = escalate(status, 'incompatible');
      reasons.push(
        `Axle-hub wheel cannot mount inside ${vehicle.displayName}'s open 300 mm hubless rear swingarm.`
      );
    } else {
      const partSpacing = specs.dropoutSpacingMm ?? vehSpacing;
      const spacingDelta = partSpacing - vehSpacing;
      if (spacingDelta !== 0) {
        clearanceDeltasMm.dropoutSpacingDeltaMm = spacingDelta;
      }

      if (specs.axleStandard === 'qr_9x100' && vehAxle === 'thru_15x110') {
        status = escalate(status, 'adapter_needed');
        reasons.push('9×100 mm QR hub in 15×110 mm Boost fork needs endcap conversion sleeve.');
        adapters.push({
          name: '15×110 Boost → 9×100 QR Endcap & 5 mm Rotor Spacer',
          dimensions: 'Ø15→9 mm bore + 2×5 mm axle spacers',
          estCostUsd: 24,
          estMassG: 34,
        });
      } else if (specs.axleStandard === 'thru_15x110' && vehAxle === 'qr_9x100') {
        status = escalate(status, 'incompatible');
        reasons.push('15×110 mm Boost thru-axle hub cannot fit narrower 9×100 mm QR dropouts (+10 mm).');
      } else if (specs.axleStandard === 'hub_m14x135_torque' && vehSpacing > 135) {
        const gap = vehSpacing - 135;
        status = escalate(status, 'adapter_needed');
        reasons.push(
          `135 mm torque hub in ${vehSpacing} mm frame dropout needs ${gap} mm total spacer stack + torque arm.`
        );
        adapters.push({
          name: `M14 Axle Spacer Stack (${gap / 2} mm/side) + Torque Arm`,
          dimensions: `10×14 mm flat bore, ${gap} mm total width`,
          estCostUsd: 32,
          estMassG: 145,
          scadRef: {
            file: 'hardware/scad/ebike_scad/hardware/billet_plates.scad',
            moduleName: 'eb_torque_arm',
          },
        });
      } else if (spacingDelta > 0) {
        status = escalate(status, 'incompatible');
        reasons.push(
          `Dropout width mismatch: wheel hub is ${partSpacing} mm > frame ${vehSpacing} mm (+${spacingDelta} mm).`
        );
      } else if (
        specs.axleStandard &&
        specs.axleStandard !== vehAxle &&
        !(specs.axleStandard === 'hub_m14x135_torque' && vehAxle === 'hub_m14x175_torque')
      ) {
        status = escalate(status, 'incompatible');
        reasons.push(`Axle standard mismatch: wheel uses ${specs.axleStandard}, frame expects ${vehAxle}.`);
      }

      if (specs.wheelDiameterIn && Math.abs(specs.wheelDiameterIn - vehDiam) > 1) {
        clearanceDeltasMm.wheelDiameterDeltaMm = Math.round((specs.wheelDiameterIn - vehDiam) * 25.4);
        status = escalate(status, 'incompatible');
        reasons.push(
          `Wheel diameter ${specs.wheelDiameterIn}" incompatible with frame ${vehDiam}" clearance (${clearanceDeltasMm.wheelDiameterDeltaMm > 0 ? '+' : ''}${clearanceDeltasMm.wheelDiameterDeltaMm} mm).`
        );
      }

      if (specs.maxTireWidthIn && specs.maxTireWidthIn > vehMaxTire + 0.05) {
        clearanceDeltasMm.tireWidthOverMm = Math.round((specs.maxTireWidthIn - vehMaxTire) * 25.4);
        status = escalate(status, 'incompatible');
        reasons.push(
          `Tire width ${specs.maxTireWidthIn.toFixed(2)}" exceeds frame stay clearance ${vehMaxTire.toFixed(2)}" (+${clearanceDeltasMm.tireWidthOverMm} mm).`
        );
      }
    }
  }

  // 8. DRIVETRAINS & BB SHELL
  if (part.category === 'drivetrains') {
    if (specs.isPedalPod) {
      if (!(vehicle.isEnclosed && vehicle.isHubless)) {
        status = escalate(status, 'incompatible');
        reasons.push(`Nose pedal-generator pod is sized for enclosed Hubless Velomobile keel, not ${vehicle.displayName}.`);
      } else {
        status = escalate(status, 'adapter_needed');
        reasons.push('Optional velomobile pedal pod bolts onto forward keel with 400V regen bridge.');
        adapters.push({
          name: 'Keel Clamp Saddle & 400V Regen DC-DC Bridge',
          dimensions: '140 mm keel bracket + CAN cadence module',
          estCostUsd: 65,
          estMassG: 320,
        });
      }
    } else if (vehicle.bbShell === 'direct_drive_spine') {
      status = escalate(status, 'incompatible');
      reasons.push(
        `${vehicle.displayName} has a direct-drive spine (no bottom bracket shell or derailleur hanger).`
      );
    } else if (specs.bbShell && specs.bbShell !== vehicle.bbShell) {
      if (vehicle.bbShell === 't47_86' && specs.bbShell === 'bsa_68') {
        status = escalate(status, 'adapter_needed');
        reasons.push('BSA 68 mm unit in oversized T47 86.5 mm shell requires threaded reducer shell.');
        adapters.push({
          name: 'T47 → BSA 68 mm Threaded Reducer Shell',
          dimensions: 'M47×1.0 OD / 1.37"×24 TPI ID',
          estCostUsd: 36,
          estMassG: 95,
          scadRef: {
            file: 'hardware/scad/ebike_scad/molds/frame_shells.scad',
            moduleName: 'eb_shell_bb',
          },
        });
      } else if (vehicle.bbShell === 'bsa_73' && specs.bbShell === 'bsa_68') {
        status = escalate(status, 'adapter_needed');
        reasons.push('BSA 68 mm crank/motor in 73 mm MTB shell requires 2.5 mm spindle spacer check.');
        adapters.push({
          name: 'BSA 68↔73 mm Bottom-Bracket Spacer Set',
          dimensions: '2× 2.5 mm CNC 6061 cup spacers',
          estCostUsd: 9,
          estMassG: 14,
        });
      } else if (vehicle.bbShell === 'eccentric_tandem_54' && specs.bbShell === 'bsa_68') {
        status = escalate(status, 'adapter_needed');
        reasons.push('Single-rider drivetrain covers rear drive only; Captain/Stoker still require 36T timing rings.');
        adapters.push({
          name: '54 mm Eccentric Insert & 36T Timing Ring Pair',
          dimensions: 'Ø54 mm eccentric sleeve + ISO 606 timing chain',
          estCostUsd: 84,
          estMassG: 620,
        });
      } else {
        status = escalate(status, 'incompatible');
        reasons.push(`BB shell mismatch: part expects ${specs.bbShell}, frame has ${vehicle.bbShell}.`);
      }
    }
  }

  // 9. SEATS & SEATPOST OD
  if (part.category === 'seats') {
    if (vehicle.isTrike && (vehicle.hasUnderSeatSteering || vehicle.isEnclosed)) {
      if (!specs.isRecumbentSeat) {
        status = escalate(status, 'incompatible');
        reasons.push(
          `${vehicle.displayName} requires a reclined recumbent mesh/bucket shell, not an upright post saddle.`
        );
      }
    } else if (specs.isRecumbentSeat) {
      status = escalate(status, 'incompatible');
      reasons.push(`Recumbent mesh bucket frame cannot clamp to upright seatpost on ${vehicle.displayName}.`);
    } else if (part.id === 'seat_sissybar_molle' && !vehicle.hasSissybar) {
      status = escalate(status, 'adapter_needed');
      reasons.push('PALS/MOLLE folding backrest requires bolt-on rear sissybar upright stays.');
      adapters.push({
        name: 'Universal Rear Subframe Sissybar Upright Kit',
        dimensions: 'Twin Ø22.2 mm chromoly stays + CNC clamp ears',
        estCostUsd: 58,
        estMassG: 720,
      });
    } else if (
      specs.seatpostOdMm &&
      vehicle.seatpostOdMm &&
      specs.seatpostOdMm !== vehicle.seatpostOdMm
    ) {
      if (specs.seatpostOdMm < vehicle.seatpostOdMm) {
        status = escalate(status, 'adapter_needed');
        reasons.push(
          `Seatpost ${specs.seatpostOdMm} mm fits ${vehicle.seatpostOdMm} mm tube using a reducer shim.`
        );
        adapters.push({
          name: `Alloy Seatpost Shim (${specs.seatpostOdMm} → ${vehicle.seatpostOdMm} mm)`,
          dimensions: `ID ${specs.seatpostOdMm} mm / OD ${vehicle.seatpostOdMm} mm × 100 mm`,
          estCostUsd: 11,
          estMassG: 22,
        });
      } else {
        clearanceDeltasMm.seatpostOverMm = Math.round((specs.seatpostOdMm - vehicle.seatpostOdMm) * 10) / 10;
        status = escalate(status, 'incompatible');
        reasons.push(
          `Seatpost OD ${specs.seatpostOdMm} mm exceeds frame seat tube ${vehicle.seatpostOdMm} mm (+${clearanceDeltasMm.seatpostOverMm} mm).`
        );
      }
    }
  }

  // 10. BRAKES & HARDWARE
  if (part.category === 'brakes_hardware') {
    if (specs.isHublessComponent && !vehicle.isHubless) {
      status = escalate(status, 'incompatible');
      reasons.push(`Hubless component (${part.shortLabel}) requires a 300 mm slewing ring chassis.`);
    } else if (specs.rotorSizeMm && vehicle.rotorMount === 'none') {
      status = escalate(status, 'incompatible');
      reasons.push(`${vehicle.displayName} uses hidden direct-mount aero calipers (no disc rotor tabs).`);
    } else if (specs.rotorSizeMm) {
      if (specs.rotorMount === 'perimeter_bobbins_12' && vehicle.rotorMount !== 'perimeter_bobbins_12') {
        status = escalate(status, 'incompatible');
        reasons.push('12-bobbin perimeter wave disc mounts exclusively on hubless donut rims.');
      } else {
        if (specs.rotorSizeMm > vehicle.maxRotorMm) {
          clearanceDeltasMm.rotorOverMm = specs.rotorSizeMm - vehicle.maxRotorMm;
          status = escalate(status, 'incompatible');
          reasons.push(
            `Rotor ${specs.rotorSizeMm} mm exceeds ${vehicle.displayName} max clearance (${vehicle.maxRotorMm} mm).`
          );
        } else if (
          specs.rotorSizeMm > vehicle.frontRotorMm &&
          specs.rotorSizeMm > vehicle.rearRotorMm
        ) {
          const baseRotor = Math.max(vehicle.frontRotorMm, vehicle.rearRotorMm);
          const diff = specs.rotorSizeMm - baseRotor;
          status = escalate(status, 'adapter_needed');
          reasons.push(
            `Rotor ${specs.rotorSizeMm} mm is +${diff} mm over stock (${baseRotor} mm); requires caliper spacer.`
          );
          adapters.push({
            name: `CNC Post-Mount +${diff} mm Caliper Spacer`,
            dimensions: `74 mm PM spacing, +${Math.round(diff * 0.5)} mm radial lift + M6 bolts`,
            estCostUsd: 14,
            estMassG: 24,
          });
        }
        if (specs.rotorMount === 'centerlock' && vehicle.rotorMount === 'iso_6bolt_44') {
          status = escalate(status, 'adapter_needed');
          reasons.push('Centerlock splined rotor requires spline-to-6-bolt adapter for ISO 44 mm hubs.');
          adapters.push({
            name: 'Centerlock → ISO 6-Bolt Rotor Adapter',
            dimensions: '35 mm spline ring + locknut (44 mm BCD)',
            estCostUsd: 16,
            estMassG: 30,
          });
        }
      }
    }
  }

  // 11. FRAMES
  if (part.category === 'frames') {
    if (Boolean(specs.isAeroBeamComponent) && !vehicle.isAeroBeam) {
      status = escalate(status, 'incompatible');
      reasons.push(`Cantilever Aero Beam chassis is dedicated to ${VEHICLE_INTERFACE_PROFILES.road_aero_13.displayName}.`);
    } else if (Boolean(specs.isHublessComponent) !== vehicle.isHubless) {
      status = escalate(status, 'incompatible');
      reasons.push(`Frame architecture (${part.shortLabel}) mismatches ${vehicle.displayName}.`);
    } else if (Boolean(specs.isTrikeComponent) !== vehicle.isTrike) {
      status = escalate(status, 'incompatible');
      reasons.push(
        specs.isTrikeComponent
          ? `Reverse-trike frame is incompatible with 2-wheeled ${vehicle.displayName}.`
          : `2-wheel frame is incompatible with tadpole trike ${vehicle.displayName}.`
      );
    } else if (part.id === 'frame_tandem_double' && !vehicle.isTandem) {
      status = escalate(status, 'incompatible');
      reasons.push('Double-diamond inline tandem frame requires dual-rider geometry.');
    } else if (part.id === 'frame_longjohn_cargo' && !vehicle.isCargoFront) {
      status = escalate(status, 'incompatible');
      reasons.push('Long-John front-loader chassis requires indirect steering mast & 20" front wheel.');
    }
  }

  return finalizeResult(
    part,
    vehicle,
    cruiserPowerMode,
    status,
    reasons,
    adapters,
    clearanceDeltasMm,
    pairingBadge
  );
}

/**
 * Evaluates every Part Library item against a single vehicle, sorted:
 * compatible -> adapter_needed -> incompatible, then recommended first, then by name.
 */
export function getCompatiblePartsForVehicle(
  modelId: BikeModelId,
  options: CompatibilityOptions = {}
): VehicleCompatibilitySummary {
  const results = PART_LIBRARY.map((part) => evaluatePartCompatibility(part, modelId, options));
  results.sort((a, b) => {
    const sDiff = SEVERITY[a.status] - SEVERITY[b.status];
    if (sDiff !== 0) return sDiff;
    const pRank = (r: CompatibilityResult) =>
      r.pairingBadge === 'recommended' ? 0 : r.pairingBadge === 'avoid' ? 2 : 1;
    const rDiff = pRank(a) - pRank(b);
    if (rDiff !== 0) return rDiff;
    const pa = PART_LIBRARY_BY_ID[a.partId]?.name ?? a.partId;
    const pb = PART_LIBRARY_BY_ID[b.partId]?.name ?? b.partId;
    return pa.localeCompare(pb);
  });
  return {
    modelId,
    compatibleCount: results.filter((r) => r.status === 'compatible').length,
    adapterCount: results.filter((r) => r.status === 'adapter_needed').length,
    incompatibleCount: results.filter((r) => r.status === 'incompatible').length,
    results,
  };
}

/**
 * Evaluates a single part across all 13 active studio targets (`wheel_00` + 12 vehicles).
 */
export function getCompatibleVehiclesForPart(
  partOrId: PartLibraryItem | string,
  options: CompatibilityOptions = {}
): CompatibilityResult[] {
  return MODEL_ORDER.map((modelId) => evaluatePartCompatibility(partOrId, modelId, options));
}
