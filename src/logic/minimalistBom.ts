export type VehicleBuildArchitecture =
  | 'minimalist_direct_drive'
  | 'legal_pedal_ebike'
  | 'full_emoto';

export type BomDisposition = 'eliminated' | 'molded_in' | 'core_required';

export type BomSubsystemId =
  | 'battery_power'
  | 'motor_electronics'
  | 'cockpit_sensors'
  | 'drivetrain'
  | 'frame_suspension_body'
  | 'wheels_tires'
  | 'braking'
  | 'lighting_accessories';

export interface BomPartAuditItem {
  id: string;
  subsystem: BomSubsystemId;
  name: string;
  /** Number of discrete BOM parts on a traditional bike/emoto */
  traditionalCount: number;
  /** Disposition under each architecture */
  disposition: Record<VehicleBuildArchitecture, BomDisposition>;
  /** Concise engineering note explaining why eliminated, molded-in, or irreducible */
  rationale: string;
  /** Hard safety or regulatory lock flag */
  safetyOrLegalLock?: boolean;
}

export interface SubsystemSummary {
  id: BomSubsystemId;
  label: string;
  traditionalParts: number;
  remainingCoreParts: number;
  moldedInParts: number;
  eliminatedParts: number;
}

export interface MinimalistBomSummary {
  architecture: VehicleBuildArchitecture;
  traditionalTotalParts: number;
  coreRequiredParts: number;
  moldedInFeatures: number;
  eliminatedParts: number;
  reductionPct: number;
  bySubsystem: SubsystemSummary[];
  items: Array<BomPartAuditItem & { activeDisposition: BomDisposition }>;
}

export const BOM_SUBSYSTEM_LABELS: Record<BomSubsystemId, string> = {
  battery_power: '1. Battery & Power System',
  motor_electronics: '2. Motor & Drive Electronics',
  cockpit_sensors: '3. Cockpit, Controls & Sensors',
  drivetrain: '4. Drivetrain & Transmission',
  frame_suspension_body: '5. Frame, Suspension & Bodywork',
  wheels_tires: '6. Wheels & Tires',
  braking: '7. Braking System',
  lighting_accessories: '8. Lighting, Safety & Accessories',
};

export const ARCHITECTURE_META: Record<
  VehicleBuildArchitecture,
  { label: string; shortLabel: string; withBbMandrel: boolean; subtitle: string }
> = {
  minimalist_direct_drive: {
    label: 'Minimalist Direct-Drive (OpenSpoke + Mold)',
    shortLabel: 'Minimalist',
    withBbMandrel: false,
    subtitle: 'Zero chain/gears; monocoque frame & fork molds absorb housings, ducts & guards.',
  },
  legal_pedal_ebike: {
    label: 'Legal Pedal E-Bike (Single-Speed + Mold)',
    shortLabel: 'Pedal E-Bike',
    withBbMandrel: true,
    subtitle: 'Adds drop-in BSA 68mm BB mandrel, single-speed crank & torque sensor for EPAC/Class 1–3.',
  },
  full_emoto: {
    label: 'Full Street E-Moto (Mid-Drive + Mold)',
    shortLabel: 'Full E-Moto',
    withBbMandrel: true,
    subtitle: 'Keeps mid-drive transmission, suspension & street-legal signals with molded monocoque body.',
  },
};

export const EXHAUSTIVE_BOM_ITEMS: BomPartAuditItem[] = [
  // 1. Battery & Power System
  {
    id: 'bat_cells_bms',
    subsystem: 'battery_power',
    name: 'Lithium cells, interconnects, BMS & thermistors',
    traditionalCount: 4,
    disposition: {
      minimalist_direct_drive: 'core_required',
      legal_pedal_ebike: 'core_required',
      full_emoto: 'core_required',
    },
    rationale: 'Irreducible energy storage and mandatory thermal/overcurrent protection.',
    safetyOrLegalLock: true,
  },
  {
    id: 'bat_fuse_dcdc',
    subsystem: 'battery_power',
    name: 'Main fuse/contactor, charge port & 48V→12V DC-DC',
    traditionalCount: 4,
    disposition: {
      minimalist_direct_drive: 'core_required',
      legal_pedal_ebike: 'core_required',
      full_emoto: 'core_required',
    },
    rationale: 'Primary short-circuit protection and isolated 12V/5V aux supply cannot be removed.',
    safetyOrLegalLock: true,
  },
  {
    id: 'bat_case_cradle',
    subsystem: 'battery_power',
    name: 'External battery case, rail cradle, latch & key cylinder',
    traditionalCount: 5,
    disposition: {
      minimalist_direct_drive: 'molded_in',
      legal_pedal_ebike: 'molded_in',
      full_emoto: 'molded_in',
    },
    rationale: 'Replaced by sealed internal monocoque bay (or OpenSpoke rim-wall cavity) with molded seal lip.',
  },
  {
    id: 'bat_onboard_j1772',
    subsystem: 'battery_power',
    name: 'Onboard Level-2 (J1772) charger module',
    traditionalCount: 2,
    disposition: {
      minimalist_direct_drive: 'eliminated',
      legal_pedal_ebike: 'eliminated',
      full_emoto: 'core_required',
    },
    rationale: 'Off-board external charger saves weight and mold volume on light e-bikes/emotos.',
  },

  // 2. Motor & Drive Electronics
  {
    id: 'motor_core_esc',
    subsystem: 'motor_electronics',
    name: 'Brushless stator, rotor, magnets, bearings, Hall/encoder & ESC',
    traditionalCount: 7,
    disposition: {
      minimalist_direct_drive: 'core_required',
      legal_pedal_ebike: 'core_required',
      full_emoto: 'core_required',
    },
    rationale: 'Irreducible electromechanical propulsion and inverter commutation brain.',
    safetyOrLegalLock: true,
  },
  {
    id: 'motor_gears_liquid',
    subsystem: 'motor_electronics',
    name: 'Planetary gears, one-way clutch, liquid jacket & radiator',
    traditionalCount: 4,
    disposition: {
      minimalist_direct_drive: 'eliminated',
      legal_pedal_ebike: 'eliminated',
      full_emoto: 'eliminated',
    },
    rationale: 'Direct-drive hub/hubless motor + conduction chill-plate eliminate gears and liquid loops.',
  },
  {
    id: 'esc_box_loom_clips',
    subsystem: 'motor_electronics',
    name: 'Bolt-on ESC enclosure, cooling brackets & exposed wire clips',
    traditionalCount: 4,
    disposition: {
      minimalist_direct_drive: 'molded_in',
      legal_pedal_ebike: 'molded_in',
      full_emoto: 'molded_in',
    },
    rationale: 'Co-bonded 6061-T6 belly chill-plate and internal molded conduit tunnels integrate cleanly.',
  },

  // 3. Cockpit, Controls & Sensors
  {
    id: 'cockpit_bars_controls',
    subsystem: 'cockpit_sensors',
    name: 'Handlebars, grips, stem/triple clamps, throttle & brake cutoffs',
    traditionalCount: 6,
    disposition: {
      minimalist_direct_drive: 'core_required',
      legal_pedal_ebike: 'core_required',
      full_emoto: 'core_required',
    },
    rationale: 'Core steering interface and safety-mandatory motor brake cutoff switches.',
    safetyOrLegalLock: true,
  },
  {
    id: 'cockpit_pedal_sensor',
    subsystem: 'cockpit_sensors',
    name: 'Cadence / torque pedal sensor ring & pickup',
    traditionalCount: 2,
    disposition: {
      minimalist_direct_drive: 'eliminated',
      legal_pedal_ebike: 'core_required',
      full_emoto: 'eliminated',
    },
    rationale: 'Required legally for pedal-assist e-bikes; unnecessary on throttle-driven direct-drive emotos.',
  },
  {
    id: 'cockpit_pods_key_imu',
    subsystem: 'cockpit_sensors',
    name: 'Separate key ignition, multi-switch pods, standalone speed sensor & dash housing',
    traditionalCount: 6,
    disposition: {
      minimalist_direct_drive: 'eliminated',
      legal_pedal_ebike: 'eliminated',
      full_emoto: 'molded_in',
    },
    rationale: 'Speed derives free from motor Hall/encoder; BLE/NFC + flush top-tube OLED pocket remove bulky pods.',
  },

  // 4. Drivetrain & Transmission
  {
    id: 'dt_pedals_gears',
    subsystem: 'drivetrain',
    name: 'Pedals, cranks, BB, chainring, chain, cassette, derailleur, hanger & shifter',
    traditionalCount: 10,
    disposition: {
      minimalist_direct_drive: 'eliminated',
      legal_pedal_ebike: 'core_required',
      full_emoto: 'eliminated',
    },
    rationale: 'Direct-drive hub/hubless eliminates all chain/derailleur wear items unless legally required as pedals.',
  },
  {
    id: 'dt_emoto_jackshaft',
    subsystem: 'drivetrain',
    name: 'Primary belt/gearbox, jackshaft, final chain, guide, slider & tensioner blocks',
    traditionalCount: 7,
    disposition: {
      minimalist_direct_drive: 'eliminated',
      legal_pedal_ebike: 'eliminated',
      full_emoto: 'core_required',
    },
    rationale: 'Eliminated completely by direct-drive rear wheel motor; only needed on high-power mid-drives.',
  },
  {
    id: 'dt_footpegs',
    subsystem: 'drivetrain',
    name: 'Rider footpegs & integrated keel bosses',
    traditionalCount: 2,
    disposition: {
      minimalist_direct_drive: 'core_required',
      legal_pedal_ebike: 'eliminated',
      full_emoto: 'core_required',
    },
    rationale: 'Footpeg bosses mold directly into lower monocoque keel when pedals are removed.',
  },

  // 5. Frame, Suspension & Bodywork
  {
    id: 'frame_monocoque_fork',
    subsystem: 'frame_suspension_body',
    name: 'Composite main frame, front fork, headset bearings & saddle cushion',
    traditionalCount: 5,
    disposition: {
      minimalist_direct_drive: 'core_required',
      legal_pedal_ebike: 'core_required',
      full_emoto: 'core_required',
    },
    rationale: 'Primary structural chassis fabricated from the Frame & Fork clamshell molds.',
    safetyOrLegalLock: true,
  },
  {
    id: 'body_plastics_skid',
    subsystem: 'frame_suspension_body',
    name: 'Number plate, side shrouds, battery lid, frame guards, tail plastics & skid plate',
    traditionalCount: 7,
    disposition: {
      minimalist_direct_drive: 'molded_in',
      legal_pedal_ebike: 'molded_in',
      full_emoto: 'molded_in',
    },
    rationale: 'Monocoque frame & fork molds unify exterior bodywork, belly bash guard, and shrouds into 1 cured part.',
  },
  {
    id: 'rear_susp_linkage',
    subsystem: 'frame_suspension_body',
    name: 'Rear swingarm pivot, multi-link rocker & piggyback coil shock',
    traditionalCount: 4,
    disposition: {
      minimalist_direct_drive: 'eliminated',
      legal_pedal_ebike: 'eliminated',
      full_emoto: 'core_required',
    },
    rationale: 'Fat-tire compliance + compliant carbon stays remove linkage maintenance on minimalist builds.',
  },

  // 6. Wheels & Tires
  {
    id: 'wheels_rims_tires',
    subsystem: 'wheels_tires',
    name: 'Rims/cast-or-molded wheels, hubs, sealed bearings, thru-axles & tubeless tires',
    traditionalCount: 6,
    disposition: {
      minimalist_direct_drive: 'core_required',
      legal_pedal_ebike: 'core_required',
      full_emoto: 'core_required',
    },
    rationale: 'Irreducible rolling hardware; dropout & thru-axle bosses co-bond inside the molds.',
    safetyOrLegalLock: true,
  },
  {
    id: 'wheels_tubes_spokes',
    subsystem: 'wheels_tires',
    name: 'Inner tubes, rim tape, rim locks & loose spoke-nipple truing maintenance',
    traditionalCount: 4,
    disposition: {
      minimalist_direct_drive: 'eliminated',
      legal_pedal_ebike: 'eliminated',
      full_emoto: 'eliminated',
    },
    rationale: 'Replaced by tubeless rims/sealant and one-piece cast or 6-spoke OpenSpoke molded wheels.',
  },

  // 7. Braking System
  {
    id: 'brakes_hydraulic_core',
    subsystem: 'braking',
    name: 'Dual hydraulic levers, hoses, 2/4-piston calipers, pads & steel rotors',
    traditionalCount: 6,
    disposition: {
      minimalist_direct_drive: 'core_required',
      legal_pedal_ebike: 'core_required',
      full_emoto: 'core_required',
    },
    rationale: 'NEVER remove mechanical brakes; regen fails at 100% SOC or BMS trip. Post-mount bosses mold directly in.',
    safetyOrLegalLock: true,
  },
  {
    id: 'brakes_cables_foot_regen',
    subsystem: 'braking',
    name: 'Mechanical brake cables, separate rear foot master cylinder & standalone regen thumb lever',
    traditionalCount: 3,
    disposition: {
      minimalist_direct_drive: 'eliminated',
      legal_pedal_ebike: 'eliminated',
      full_emoto: 'eliminated',
    },
    rationale: 'Variable regen blends into initial hydraulic lever pull; dual bar levers eliminate rear foot pedal linkage.',
  },

  // 8. Lighting, Safety & Accessories
  {
    id: 'lights_core_safety',
    subsystem: 'lighting_accessories',
    name: 'Headlight, active tail/brake light, electric horn & reflectors',
    traditionalCount: 4,
    disposition: {
      minimalist_direct_drive: 'core_required',
      legal_pedal_ebike: 'core_required',
      full_emoto: 'core_required',
    },
    rationale: 'Essential night visibility and safety; lamp housings recess into frame/fork mold pockets.',
    safetyOrLegalLock: true,
  },
  {
    id: 'acc_fenders_mounts',
    subsystem: 'lighting_accessories',
    name: 'Bolt-on fender stays, bell, permanent rack brackets & phone clamp hardware',
    traditionalCount: 4,
    disposition: {
      minimalist_direct_drive: 'molded_in',
      legal_pedal_ebike: 'molded_in',
      full_emoto: 'molded_in',
    },
    rationale: 'Short splash lips + universal threaded M5 mold inserts let racks/bags snap on only when needed.',
  },
  {
    id: 'lights_street_moto',
    subsystem: 'lighting_accessories',
    name: 'Turn signals, license plate light & rearview mirrors',
    traditionalCount: 3,
    disposition: {
      minimalist_direct_drive: 'eliminated',
      legal_pedal_ebike: 'eliminated',
      full_emoto: 'core_required',
    },
    rationale: 'Only legally mandated on street-registered motorcycles/mopeds; removable for bicycle/off-road class.',
  },
];

export function computeMinimalistBomSummary(
  architecture: VehicleBuildArchitecture
): MinimalistBomSummary {
  const subsystemOrder: BomSubsystemId[] = [
    'battery_power',
    'motor_electronics',
    'cockpit_sensors',
    'drivetrain',
    'frame_suspension_body',
    'wheels_tires',
    'braking',
    'lighting_accessories',
  ];

  const buckets = new Map<BomSubsystemId, SubsystemSummary>();
  for (const id of subsystemOrder) {
    buckets.set(id, {
      id,
      label: BOM_SUBSYSTEM_LABELS[id],
      traditionalParts: 0,
      remainingCoreParts: 0,
      moldedInParts: 0,
      eliminatedParts: 0,
    });
  }

  let traditionalTotalParts = 0;
  let coreRequiredParts = 0;
  let moldedInFeatures = 0;
  let eliminatedParts = 0;

  const items = EXHAUSTIVE_BOM_ITEMS.map((item) => {
    const activeDisposition = item.disposition[architecture];
    const b = buckets.get(item.subsystem)!;
    traditionalTotalParts += item.traditionalCount;
    b.traditionalParts += item.traditionalCount;

    if (activeDisposition === 'core_required') {
      coreRequiredParts += item.traditionalCount;
      b.remainingCoreParts += item.traditionalCount;
    } else if (activeDisposition === 'molded_in') {
      moldedInFeatures += item.traditionalCount;
      b.moldedInParts += item.traditionalCount;
    } else {
      eliminatedParts += item.traditionalCount;
      b.eliminatedParts += item.traditionalCount;
    }

    return { ...item, activeDisposition };
  });

  const reductionPct = Math.round(
    ((traditionalTotalParts - coreRequiredParts) / Math.max(1, traditionalTotalParts)) * 100
  );

  return {
    architecture,
    traditionalTotalParts,
    coreRequiredParts,
    moldedInFeatures,
    eliminatedParts,
    reductionPct,
    bySubsystem: subsystemOrder.map((id) => buckets.get(id)!),
    items,
  };
}
