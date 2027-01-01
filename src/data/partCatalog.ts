import type { BikeSubcomponentMeta } from '../types/studio';

export interface PartCatalogEntry {
  priceUsd: number;
  subcomponents: BikeSubcomponentMeta[];
}

function entry(
  prefix: string,
  items: Array<[suffix: string, name: string, role: string, priceUsd: number]>
): PartCatalogEntry {
  const subcomponents: BikeSubcomponentMeta[] = items.map(([suffix, name, role, priceUsd]) => ({
    id: `${prefix}_${suffix}`,
    name,
    role,
    priceUsd,
  }));
  const priceUsd = subcomponents.reduce((sum, item) => sum + item.priceUsd, 0);
  return { priceUsd, subcomponents };
}

/**
 * Complete itemized descriptions and estimated OEM/replacement pricing (USD)
 * for every component and subcomponent across all 9 studio models.
 */
export const PART_CATALOG: Record<string, PartCatalogEntry> = {
  // =========================================================================
  // 0. THE WHEEL — STANDALONE CF/Si STRUCTURAL BATTERY HUB MOTOR (14 SUB-PARTS)
  // =========================================================================
  w00_spokes_busbars: entry('w00_spokes_busbars', [
    ['rim_frame', 'Sealed T800 2×2 Twill CF Box-Section Rim & Hub Barrel', 'Closed-sidewall carbon-fiber monocoque rim casing sealing the solid-state battery stack and compact hub drum.', 245],
    ['ribs', '6 Sculpted Filleted Monocoque CFRP Aero Spokes', 'Smoothly filleted tapered carbon-fiber blades flowing seamlessly from hub-spider collar into the inner rim liner.', 195],
    ['busbars', '6 Recessed Internal Copper Rim-to-Hub Power Busbars', 'Enclosed high-current DC conductors routed inside each carbon spoke core to the hub BMS (revealed on Cutaway/Explode).', 75],
  ]),
  w00_tire_rim: entry('w00_tire_rim', [
    ['carcass', '20" × 4.0" All-Terrain Knobby Fat Tire', 'Dual-compound silica carcass with 40 chevron center & shoulder cornering tread blocks.', 82],
    ['pinstripes', 'Dual Amber Sidewall Accent Pinstripes', 'High-visibility amber sidewall rings framing the deep carbon rim bed.', 14],
    ['valve', 'Centered Brass Schrader Valve Stem & Grommet', 'Corrosion-resistant brass valve stem with rubber grommet centered midway between bottom spokes.', 8],
  ]),
  w00_led_halos: entry('w00_led_halos', [
    ['tracks', 'Dual Flush-Recessed Anodized Inner-Rim LED Tracks', 'CNC aluminum heatsink U-channels recessed cleanly along both inner rim edges clear of spokes.', 38],
    ['cob_rings', 'Switchable Smoked-Ruby COB LED Diffuser Rings', 'Stealth dark smoked diffusers when off; crisp glare-free crimson COB rings when Lights are enabled.', 54],
  ]),
  w00_battery_anode: entry('w00_battery_anode', [
    ['laminate', 'Rim-Wall Si/C Structural Anode Ring', '3,580 mAh/g silicon-carbon composite anode laminated beneath the outer rim bed (~3.8× area).', 195],
    ['channels', '24 Axial Copper Cooling & Busbar Grooves', 'Distributes radial current evenly while conducting heat into the outer rim bed.', 38],
    ['trim', 'Dual Copper Collector Trim Rings', 'Bonds outer anode laminate cleanly into the rim electrical bus.', 26],
  ]),
  w00_electrolyte: entry('w00_electrolyte', [
    ['separator', 'Rim-Wall Solid-State Polymer Electrolyte', 'Bicontinuous epoxy-ionic-liquid solid separator maximizing Li+ flux under structural load.', 165],
    ['insulation', 'High-Dielectric Circumferential Wall', 'Prevents thermal runaway and shorting across the 500 mm structural rim stack.', 28],
  ]),
  w00_cathode: entry('w00_cathode', [
    ['laminate', 'Rim-Wall Carbon-Fiber Structural Cathode', 'LFP-coated PAN carbon-fiber inner wall forming the 52V / 32Ah rim-wall pack.', 175],
    ['tabs', 'Aluminum Seating Collar & 6 Copper Collector Tabs', 'Feeds cathode current directly into all 6 recessed copper spoke busbars.', 48],
  ]),
  w00_halbach_rotor: entry('w00_halbach_rotor', [
    ['magnets', '24-Pole N52SH Halbach Neodymium Array', 'Alternating N/S arc-segment magnets concentrating flux radially inward for 115 N·m peak torque.', 145],
    ['back_iron', 'Silicon-Steel Flux Return Ring', 'Completes the outer magnetic circuit inside the carbon-fiber hub barrel.', 45],
  ]),
  w00_stator_coils: entry('w00_stator_coils', [
    ['core', '18-Slot Laminated 0.35mm Silicon-Steel Stator', 'Stationary 18-tooth T-shoe electromagnetic core minimizing eddy-current losses.', 105],
    ['windings', '18 High-Fill 3-Phase Enameled Copper Coils', '1500W nominal 3-phase FOC windings driven directly by the annular BMS.', 118],
  ]),
  w00_bms_pcb: entry('w00_bms_pcb', [
    ['pcb', 'FR4 4-Layer Annular Smart BMS Board', '80A concentric battery management PCB with Hall sensing and cell balancing.', 95],
    ['components', '12 Balancing ICs, 12 Gold Capacitors & 6 C110 Copper Busbars', 'Receives rim-wall power from spoke busbars and feeds the 3-phase stator.', 82],
  ]),
  w00_hub_barrel: entry('w00_hub_barrel', [
    ['cover', 'Non-Drive Forged Carbon-Fiber Endcap', 'IP67 hermetic left hub cover plate with integral bearing boss and stiffening ring.', 68],
    ['bolts', '6 Countersunk Titanium M5 Fasteners', 'Secures the non-drive endcap cleanly onto the hub barrel perimeter.', 22],
  ]),
  w00_endcaps: entry('w00_endcaps', [
    ['cover', 'Drive-Side Carbon-Fiber Service Endcap', 'Structural right cover plate with slide-out service access to the BMS & stator.', 68],
    ['flange', 'Machined 7075-T6 Scalloped 6-Bolt Rotor Flange', 'ISO 44mm 6-bolt scalloped brake rotor mount with 6 perimeter titanium screws.', 54],
  ]),
  w00_brake_disc: entry('w00_brake_disc', [
    ['bearings', 'Dual 6004-2RS Hybrid Ceramic Hub Bearings', 'Si3N4 ceramic balls with 440C hardened steel races and low-drag blue lip seals.', 64],
    ['spacer', 'Precision Inner Bearing Preload Sleeve', 'Maintains exact axial bearing alignment under high dropout clamping torque.', 18],
  ]),
  w00_bearings_axle: entry('w00_bearings_axle', [
    ['shaft', 'Hollow 4140 Chromoly M14×1.5 Torque Axle', 'Heat-treated slotted shaft with internal phase-harness wire conduit.', 52],
    ['nuts', 'Flanged M14 Anti-Rotation Locknuts', 'Locks the stationary stator & axle rigidly into frame dropouts.', 16],
  ]),
  w00_cassette: entry('w00_cassette', [
    ['trunk', 'Axle-Exit Aluminum Collar, 4-Rib Strain Boot & Trunk Cable', 'Keyed anti-rotation collar and sweeping TPE-jacketed 3-phase/BMS loom exiting the hollow chromoly axle.', 34],
    ['pigtail', 'Coaxial IP67 Waterproof Julet 9-Pin Gold-Contact Connector', 'Tangent-aligned molded 9-pin connector with crimson silicone O-ring seal and 3 phase + 6 Hall/BMS gold pins.', 22],
  ]),

  // =========================================================================
  // 1. MODEL 01 — TRAIL SCRAMBLER
  // =========================================================================
  m01_frame: entry('m01_frame', [
    ['cradle', 'Double-Cradle Steel Tubes', 'Carries rider, battery, and suspension loads across twin welded rails.', 195],
    ['headtube', 'Gusseted Steering Headtube', 'Supports fork steerer bearings and absorbs front braking impact.', 55],
    ['tray', 'Battery Tray & Controller Skid Cage', 'Anchors the 48V pack and shields the sine-wave controller underneath.', 65],
    ['plates', 'Model 01 Side Number Plates & BB Shell', 'Provides scrambler styling badges and houses the threaded bottom bracket.', 45],
  ]),
  m01_swingarm: entry('m01_swingarm', [
    ['arms', 'Box-Section Swingarm Arms & Pivot', 'Pivots behind the bottom bracket to track rear bumps smoothly.', 85],
    ['dropouts', 'Forged Axle Dropouts', 'Clamps the 175mm rear hub motor axle with anti-rotation torque slots.', 35],
    ['caliper', 'Left Hydraulic Rear Brake Caliper', 'Clamps the 180mm steel rear disc rotor for controlled rear stopping.', 55],
  ]),
  m01_tank: entry('m01_tank', [
    ['shell', 'Molded Faux Tank Fairing', 'Gives cafe-scrambler ergonomics and shields upper wiring harness.', 65],
    ['mounts', 'Rubber Vibration Isolation Mounts', 'Secures the cowl flush onto the top frame rails without rattling.', 15],
    ['cap', 'Billet Aluminum Filler Accent Cap', 'Covers the top recess and dresses the scrambler tank contour.', 15],
  ]),
  m01_battery: entry('m01_battery', [
    ['cells', '48V 15.6Ah Lithium Cell Pack', 'Stores 748Wh of energy for 35–55 miles of pedal-assist range.', 380],
    ['bms', '30A Smart BMS & Keylock Switch', 'Balances cell voltages, prevents overcurrent, and locks the pack to the tray.', 75],
    ['enclosure', 'Weather-Sealed ABS Case & Graphics', 'Protects cells from rain/dust and carries white-label side branding.', 45],
  ]),
  m01_seat: entry('m01_seat', [
    ['foam', 'Ribbed Dual-Density Foam Core', 'Absorbs trail chatter along an extended upright scrambler seating posture.', 48],
    ['cover', 'Weather-Resistant Vinyl Cover', 'Seals out water with stitched ribbed seams for rider grip.', 32],
    ['pan', 'Molded Composite Seat Pan', 'Bolts the saddle directly onto the upper rear frame rails.', 25],
  ]),
  m01_fork: entry('m01_fork', [
    ['stanchions', 'Chrome Upper Fork Stanchions & Steerer', 'Slides smoothly inside lower legs to absorb front terrain impacts.', 110],
    ['sliders', 'Black Hydraulic Lower Sliders & Wipers', 'Houses internal damping cartridges, seals out dust, and grips the axle.', 85],
    ['clamps', 'Dual-Crown Aluminum Triple Clamps', 'Locks both fork legs rigidly to the steering stem for moto precision.', 55],
    ['caliper', 'Front Hydraulic Disc Caliper', 'Delivers primary front stopping power onto the 180mm disc rotor.', 55],
  ]),
  m01_shocks: entry('m01_shocks', [
    ['dampers', 'Twin Hydraulic Coil-Over Dampers', 'Controls rear suspension rebound and compresses smoothly on landings.', 90],
    ['springs', 'Progressive Helical Steel Springs', 'Supports rider weight and keeps rear tire planted over rough ground.', 40],
    ['collars', 'Red Anodized Preload Collars', 'Allows tool-free spring preload tuning for single or heavy cargo loads.', 20],
  ]),
  m01_front_wheel: entry('m01_front_wheel', [
    ['tire', '20×4.0" Puncture-Resistant Knobby Tire', 'Provides wide sand, snow, and dirt grip with low-pressure cushion.', 68],
    ['rim', '5-Split-Spoke Cast Alloy Mag Rim', 'Eliminates spoke truing while resisting hard off-road impacts.', 92],
    ['rotor', '180mm Cross-Drilled Steel Rotor', 'Dissipates heat during steep descents under hydraulic caliper clamping.', 35],
    ['hardware', 'Sealed Hub, Axle & Spoke Reflector', 'Minimizes rolling drag and adds lateral night visibility.', 25],
  ]),
  m01_rear_wheel: entry('m01_rear_wheel', [
    ['motor', 'CF/Si Structural Hub: 18-Slot Stator & 24-Pole Halbach Rotor', 'Compact 3-phase copper stator inside a 24-pole N/S Halbach rotor with dual 6004-2RS ceramic bearings.', 285],
    ['rim_battery', 'Rim-Wall Si/C Anode & Solid-State Polymer Electrolyte', 'Laminated rim-wall anode and solid electrolyte rings deliver low-CG structural energy storage.', 220],
    ['cathode_bus', 'CF Structural Cathode, 6-Spoke Busbars & Annular BMS', 'Twin-rib carbon-fiber spokes embed copper busbars feeding a 12-IC annular green FR4 BMS.', 165],
    ['led_halo', 'Dual Inner-Rim Red COB LED Halo Rings', 'Sealed inner-rim crimson COB LED rings add 360° lateral visibility and pulse with lights.', 48],
    ['cassette', '7-Speed Freewheel Cassette & 180mm Rotor', 'ISO 12.70 mm freewheel gearing paired with a ventilated steel rear brake disc.', 73],
  ]),
  m01_bars: entry('m01_bars', [
    ['bars', 'High-Rise BMX Steel Crossbar Handlebar', 'Positions rider wrists upright for confident trail steering leverage.', 45],
    ['stem_grips', 'CNC Direct-Mount Stem, Throttle & Grips', 'Clamps bars to upper crown and houses half-twist throttle & rubber grips.', 40],
    ['levers', 'Motor-Cutoff Hydraulic Brake Levers', 'Simultaneously actuates hydraulic pistons and cuts motor drive.', 35],
    ['lcd', 'Center Backlit LCD Telemetry Display', 'Shows real-time MPH, PAS level, odometer, and battery state of charge.', 65],
  ]),
  m01_lights: entry('m01_lights', [
    ['headlamp', 'Retro Caged LED Projector Headlamp', 'Projects a focused night beam while a steel grill shields the lens.', 68],
    ['taillight', 'Integrated Rear LED Tail & Brake Lamp', 'Alerts trailing traffic during braking and dark rides.', 28],
    ['brackets', 'Fork-Clamp Stays & Wiring Loom', 'Secures headlamp alignment and connects lights to the 48V DC converter.', 18],
  ]),
  m01_drivetrain: entry('m01_drivetrain', [
    ['crankset', '48T Alloy Chainring, Bash Guard & Spindle', 'Transfers rider pedal torque cleanly without dropping the chain.', 58],
    ['chain', 'ISO 12.70 mm Pitch Anti-Rust Roller Chain', 'Links front chainring to rear 7-speed freewheel under motor assist.', 24],
    ['derailleur', '7-Speed Rear Index Derailleur', 'Maintains chain tension across bumpy terrain and shifts gears cleanly.', 36],
    ['pedals', 'Wide Alloy Platform Pedals w/ Reflectors', 'Supports booted feet with grippy traction pins and sealed spindles.', 28],
  ]),
  m01_fenders: entry('m01_fenders', [
    ['front_fender', 'Extruded Front Steel Mudguard & Stay', 'Blocks mud and water spray from reaching the downtube and rider.', 32],
    ['rear_fender', 'Wrap-Around Rear Mudguard & Stays', 'Anchors to swingarm dropouts to keep the saddle dry in rain.', 36],
    ['kickstand', 'Heavy-Duty Left Side Kickstand', 'Supports the 75+ lb fat-tire scrambler upright on paved or soft ground.', 26],
  ]),

  // =========================================================================
  // 2. MODEL 02 — FAT-TIRE CRUISER
  // =========================================================================
  m02_frame: entry('m02_frame', [
    ['spine', 'Hydroformed Sweeping Chopper Frame', 'Delivers stretched cruiser geometry with curved downtube and twin rails.', 265],
    ['headtube', 'Raked Steering Headtube & Open Cradle', 'Supports extended chopper fork angles with a clean open-triangle frame.', 75],
    ['bb_shell', 'Forward Cruiser Bottom Bracket Shell', 'Positions pedal crank forward for relaxed stretched-leg cruising.', 38],
  ]),
  m02_swingarm: entry('m02_swingarm', [
    ['arms', 'Contoured Twin-Tube Cruiser Swingarm', 'Links the low cradle pivot to the rear axle while clearing the chainline.', 92],
    ['dropouts', 'Slotted Axle Dropouts & Torque Plates', 'Captures the 1200W hub axle securely under high launch torque.', 35],
    ['caliper', 'Rear Hydraulic Disc Caliper', 'Provides rear stopping force paired with the large cruiser rotor.', 55],
  ]),
  m02_tank: entry('m02_tank', [
    ['shell', 'Candy-Red Teardrop Metal Tank Fairing', 'Creates classic chopper silhouette and conceals controller wiring.', 115],
    ['cap', 'Polished Chrome Filler Cap Assembly', 'Finishes the upper tank crown with authentic motorcycle detailing.', 22],
    ['decals', 'Neutral Seamless Graphics & Rail Mounts', 'Identifies the cruiser model and bolts the tank snug onto the backbone.', 28],
  ]),
  m02_seat: entry('m02_seat', [
    ['cushion', 'Extended Overhang Diamond-Quilted Saddle', 'Extends past the rear tire above the fender with dual-density cruiser foam.', 88],
    ['subframe', 'Cantilevered Under-Seat Tubular Rails', 'Supports the overhanging tail section cleanly above the rear candy-red fender.', 64],
  ]),
  m02_sissybar: entry('m02_sissybar', [
    ['backrest', 'Fold-Down Handlebar-Height Sissy Bar & Cushion', 'Matches the 1.34m ape-hanger height on CNC billet folding hinges with red quick-release pins.', 135],
    ['molle', 'Laser-Cut PALS Plate & 32 3D MOLLE Loops', 'Folds 96° forward into a flat cargo deck with 24 rear and 8 side ballistic-webbing MOLLE loops.', 82],
  ]),
  m02_fork: entry('m02_fork', [
    ['legs', 'Extended-Rake Telescopic Chopper Legs', 'Absorbs road bumps at a stretched 30° chopper rake angle.', 135],
    ['clamps', 'Forged Aluminum Triple Trees & Steerer', 'Maintains steering stiffness despite long fork tubes.', 65],
    ['caliper', 'Front Hydraulic Disc Brake Caliper', 'Clamps the front rotor to rein in heavy cruiser momentum.', 55],
  ]),
  m02_shocks: entry('m02_shocks', [
    ['dampers', 'Dual Coil-Over Chopper Dampers', 'Smooths pavement seams for plush long-distance cruiser comfort.', 105],
    ['reservoirs', 'Copper-Anodized Piggyback Gas Chambers', 'Increases oil volume to prevent damping fade on warm rides.', 48],
  ]),
  m02_front_wheel: entry('m02_front_wheel', [
    ['rim_battery', 'Thickened 3-Layer Structural Rim Battery Stack', '2.2× thicker laminated Si/C anode, solid-state electrolyte, and CF cathode inside the 20×4.0" rim.', 325],
    ['hub_battery', '28-Cell All-Battery Hub Core & Smart BMS (Motorless)', 'Enlarged CF hub drum packed strictly with concentric 21700 cells, copper busbars, and balancing BMS.', 345],
    ['spokes_rotor', '6-Spoke Copper Busbars & 220mm Disc Rotor', 'Transfers parallel DC current between rim and hub packs while carrying front hydraulic braking torque.', 115],
  ]),
  m02_rear_wheel: entry('m02_rear_wheel', [
    ['motor', 'CF/Si Structural Hub: 18-Slot Stator & 24-Pole Halbach Rotor', 'Direct-drive 3-phase copper stator inside a 24-pole Halbach rotor with hollow torque axle.', 335],
    ['rim_battery', 'Rim-Wall Si/C Anode, Electrolyte & CF Cathode Stack', 'Concentric laminated structural cells integrated directly inside the candy-red rim bed.', 235],
    ['spokes_bms', '6-Spoke Twin-Rib CF Busbars, Annular BMS & COB LED Halos', 'Copper-core carbon spokes bridge rim cathode power to the annular BMS with red inner-rim halos.', 185],
    ['cassette_rotor', '6-Speed Freewheel & 180mm Disc Rotor', 'Enables natural pedaling cadence alongside reliable rear braking.', 62],
  ]),
  m02_bars: entry('m02_bars', [
    ['bars', 'Swept Ape-Hanger Cruiser Handlebars', 'Sets an iconic upright laid-back arm posture for relaxed steering.', 58],
    ['flyscreen', 'Tinted Smoked-Acrylic Wind Deflector', 'Deflects chest wind pressure at 25–31 MPH cruising speeds.', 46],
    ['controls', 'CNC Stem, Grips & Cutoff Levers', 'Secures bars to the triple tree and houses throttle and brake actuation.', 44],
  ]),
  m02_lights: entry('m02_lights', [
    ['headlight', 'Chrome-Caged Round LED Headlamp', 'Throws a bright wide street beam housed in a polished chrome bucket.', 72],
    ['fork_bag', 'Leather Front Fork Tool Bag', 'Stores everyday essentials strapped neatly beneath the headlamp.', 42],
    ['taillight', 'Fender-Mounted Rear LED Brake Lamp', 'Signals braking clearly from behind the swept rear mudguard.', 26],
  ]),
  m02_drivetrain: entry('m02_drivetrain', [
    ['crankset', 'Forward Cruiser Crankset & Bash Guard', 'Delivers effortless cadence from a reclined cruiser riding stance.', 56],
    ['chain_der', 'Long-Span Roller Chain & Derailleur', 'Bridges the forward bottom bracket back to the rear cassette cleanly.', 54],
    ['pedals', 'Wide Alloy Cruiser Pedals', 'Provides stable foot placement with amber safety reflectors.', 28],
  ]),
  m02_fenders: entry('m02_fenders', [
    ['fenders', 'Candy-Red Steel Front & Rear Mudguards', 'Matches the teardrop tank while shielding rider from road splash.', 84],
    ['stays', 'Tubular Fork & Swingarm Stays', 'Prevents mudguard vibration over expansion joints.', 24],
    ['kickstand', 'Forward-Cradle Steel Kickstand', 'Supports the cruiser at a natural lean angle clear of the rear wheel.', 28],
  ]),

  // =========================================================================
  // 3. MODEL 03 — CAFE CARGO MOPED
  // =========================================================================
  m03_frame: entry('m03_frame', [
    ['rails', 'Sloped Cafe-Moped Tubular Steel Rails', 'Creates a low step-over top profile with red racing accent stripe.', 215],
    ['cradle', 'Lower Downtube & Basket Bay Rails', 'Supports the center cargo basket and bottom bracket shell.', 72],
    ['headtube', 'Reinforced Moped Headtube', 'Handles urban curb hops and front suspension loads.', 48],
  ]),
  m03_swingarm: entry('m03_swingarm', [
    ['arms', 'Dual-Tube Rear Moped Swingarm', 'Connects bottom bracket pivot to rear motor hub with chain clearance.', 82],
    ['dropouts', 'Forged Dropouts & Hydraulic Caliper', 'Locks rear axle alignment and houses the rear disc brake caliper.', 78],
  ]),
  m03_phone_pod: entry('m03_phone_pod', [
    ['housing', 'Sculpted Top-Tube Lockable Storage Pod', 'Stores wallet, keys, and charger cable right at rider reach.', 78],
    ['cradle', 'Integrated Smartphone Mount & Sun Visor', 'Displays live GPS turn-by-turn navigation & Smart Cockpit telemetry.', 48],
    ['clamps', 'Rubber-Lined Frame Saddle Brackets', 'Secures the pod rigidly along the sloped twin top rails.', 18],
  ]),
  m03_battery: entry('m03_battery', [
    ['cells', '48V 15Ah (720Wh) Lithium Wedge Pack', 'Feeds smooth commuter power for 45 miles of urban range.', 365],
    ['enclosure', 'Contoured Under-Rail Case & Brackets', 'Keeps mass centered low under the saddle out of sight.', 58],
    ['bms', 'Smart App Telemetry BMS', 'Streams cell health and remaining range to the cockpit phone pod.', 62],
  ]),
  m03_basket: entry('m03_basket', [
    ['liner', 'Perforated Steel Cargo Side Liners', 'Keeps small parcels, locks, and groceries securely inside the frame.', 44],
    ['ribs', 'Welded Louvered Steel Cage Ribs', 'Protects cargo from impacts while adding signature cafe-moped styling.', 42],
    ['floor_mounts', 'Heavy Steel Floor Pan & Frame Clamps', 'Transfers cargo weight cleanly onto the lower cradle rails.', 28],
  ]),
  m03_seat: entry('m03_seat', [
    ['foam', 'Contoured Cafe Bench Cushion', 'Matches the rearward-sloping frame angle for agile urban riding.', 45],
    ['cover', 'Textured Weatherproof Leatherette Cover', 'Resists sun and rain during daily city commuting.', 32],
  ]),
  m03_fork: entry('m03_fork', [
    ['legs', 'Blacked-Out Dual-Crown Telescopic Legs', 'Soaks up potholes and cobblestone streets with zero flex.', 125],
    ['clamps', 'Triple Clamps, Reflectors & Front Caliper', 'Anchors steering column, adds fork reflectors, and houses front brake.', 95],
  ]),
  m03_shocks: entry('m03_shocks', [
    ['dampers', 'Matched Twin Rear Coil-Over Units', 'Balances commuter plushness with cargo basket load capacity.', 88],
    ['sleeves', 'Brushed Silver Aluminum Upper Sleeves', 'Shields damper shafts from road grit and brightens the rear silhouette.', 36],
  ]),
  m03_front_wheel: entry('m03_front_wheel', [
    ['tire', '20×4.0" Urban All-Weather Fat Tire', 'Absorbs tram tracks and potholes effortlessly across city streets.', 65],
    ['rim', 'Split-5 Cast Rim w/ Machined Silver Lip', 'Delivers crisp street styling with zero spoke maintenance.', 95],
    ['rotor', '180mm Cross-Drilled Steel Disc Rotor', 'Provides predictable one-finger commuter braking modulation.', 35],
  ]),
  m03_rear_wheel: entry('m03_rear_wheel', [
    ['motor', 'CF/Si Structural Hub: 18-Slot Stator & 24-Pole Halbach Rotor', 'Compact 3-phase stator and Halbach rotor engineered for quiet urban hill climbing.', 255],
    ['rim_battery', 'Rim-Wall Si/C Anode, Electrolyte & CF Cathode Stack', 'Integrates secondary structural cell rings cleanly inside the 20×4" fat rim wall.', 215],
    ['spokes_bms', '6-Spoke Twin-Rib CF Busbars, Annular BMS & COB LED Halos', 'Embedded spoke busbars route power to the annular BMS alongside dual crimson LED halos.', 170],
    ['cassette_rotor', '7-Speed Freewheel & 180mm Rotor', 'Offers wide pedaling gearing plus reliable rear mechanical stopping.', 65],
  ]),
  m03_bars: entry('m03_bars', [
    ['bars', 'Swept Moped Riser Bars & CNC Stem', 'Keeps posture relaxed and upright for clear urban traffic sightlines.', 48],
    ['controls', 'Thumb Throttle, Grips & Brake Cutoffs', 'Provides intuitive speed modulation and instant motor cutoff.', 42],
    ['lcd', 'Compact Center LCD Status Display', 'Shows backup speed, PAS assist, and trip telemetry.', 55],
  ]),
  m03_lights: entry('m03_lights', [
    ['headlamp', 'Y-DRL Round LED Projector Headlamp', 'Combines signature 3-spoke daytime running light with bright night beam.', 74],
    ['taillight', 'Rear Integrated LED Tail & Brake Bar', 'Illuminates bright red when coasting or braking in city traffic.', 28],
  ]),
  m03_drivetrain: entry('m03_drivetrain', [
    ['crankset', 'Alloy Crankset & Chainring Bash Guard', 'Keeps trouser cuffs clean while pedaling in commuter attire.', 52],
    ['chain_der', '7-Speed Roller Chain & Derailleur', 'Delivers crisp pedal assist engagement up to 25 MPH.', 58],
    ['pedals', 'Platform Commuter Pedals w/ Reflectors', 'Offers wide slip-resistant footing in rain.', 26],
  ]),
  m03_fenders: entry('m03_fenders', [
    ['fenders', 'Extruded Matte-Black Front & Rear Mudguards', 'Keeps water off shoes and back during wet city commutes.', 68],
    ['kickstand', 'Left-Side Parking Kickstand', 'Parks the moped steadily on sidewalks and bike racks.', 26],
  ]),

  // =========================================================================
  // 4. MODEL 04 — ELECTRIC PIT BIKE
  // =========================================================================
  m04_frame: entry('m04_frame', [
    ['uloop', 'Continuous Tubular U-Loop Perimeter Frame', 'Wraps the vertical battery tower for maximum torsional dirt stiffness.', 245],
    ['subframe', 'Slotted Model 04 Truss Rear Subframe & Grab Loop', 'Supports jump landings and provides a rear lift handle.', 88],
    ['pegs', 'Welded Knurled Moto Footpegs', 'Anchors standing trail posture without fragile bicycle pedals.', 42],
  ]),
  m04_swingarm: entry('m04_swingarm', [
    ['arms', 'Tapered Twin-Arm Dirt Swingarm', 'Articulates smoothly around the central pivot under heavy trail bumps.', 92],
    ['dropouts', 'Forged Axle Plates & Rear Brake Caliper', 'Captures the 1500W rear axle and houses the rear disc caliper.', 85],
  ]),
  m04_battery: entry('m04_battery', [
    ['cells', '52V 20.8Ah (1080Wh) High-Discharge Pack', 'Feeds sustained 1500W peak bursts on steep dirt climbs.', 540],
    ['tower', 'Vertical Aluminum Tower & Cradle Tray', 'Centers heavy battery mass forward between the rider knees.', 85],
    ['rgb', 'Dual Vertical Edge RGB Light Bars', 'Adds signature night visibility and custom pit-bike accent glow.', 48],
  ]),
  m04_side_pod: entry('m04_side_pod', [
    ['shell', 'Molded Utility Side Utility Enclosure', 'Fills the upper U-loop triangle with weather-resistant storage.', 55],
    ['audio', 'Integrated Bluetooth Speaker & Grille', 'Provides trailside audio playback powered by the auxiliary 12V rail.', 68],
  ]),
  m04_tank: entry('m04_tank', [
    ['cowl', 'Sculpted Matte-Black Upper Tank Cowl', 'Blends smoothly into the MX saddle for knees-in cornering grip.', 78],
    ['ignition', 'Recessed Key Ignition Switch Cylinder', 'Prevents unauthorized power-on and locks the pit bike controller.', 28],
  ]),
  m04_seat: entry('m04_seat', [
    ['foam', 'High-Rebound Sloped MX Saddle Foam', 'Lets riders slide forward into corners and back on steep drops.', 52],
    ['cover', 'Ribbed Non-Slip Dirt Vinyl Upholstery', 'Holds rider position under aggressive dirt acceleration.', 36],
  ]),
  m04_fork: entry('m04_fork', [
    ['uppers', 'Brushed Silver Inverted USD Outer Tubes', 'Places rigid large-diameter tubes at the triple clamps to resist twist.', 165],
    ['sliders', 'Black Lower Sliders, Wipers & Caliper', 'Provides plush long-travel stroke with radial front brake clamping.', 145],
    ['clamps', 'Billet Aluminum Upper & Lower Triple Trees', 'Clamps the USD forks rigidly to the steering headtube.', 68],
  ]),
  m04_shocks: entry('m04_shocks', [
    ['damper', 'Central Hydraulic Coil-Over Monoshock', 'Absorbs jumps and ruts directly along the swingarm centerline.', 115],
    ['reservoir', 'External Anodized Piggyback Reservoir', 'Separates nitrogen gas and oil to prevent cavitation on rough trails.', 55],
    ['clevises', 'Upper & Lower Forged Mounting Clevises', 'Anchors shock eyes cleanly between truss frame and swingarm.', 24],
  ]),
  m04_front_wheel: entry('m04_front_wheel', [
    ['tire', '16" Aggressive Deep-Lug MX Knobby Tire', 'Bites into loose dirt, gravel, and ruts for confident front traction.', 62],
    ['rim_spokes', 'Heavy-Duty Black Rim & Chrome Wire Spokes', 'Flexes slightly on hard landings to prevent rim cracks.', 105],
    ['rotor', 'Oversized 220mm Cross-Drilled MX Rotor', 'Delivers strong one-finger front braking leverage off-road.', 44],
  ]),
  m04_rear_wheel: entry('m04_rear_wheel', [
    ['motor', 'CF/Si Structural Hub: 18-Slot Stator & 24-Pole Halbach Rotor', 'High-torque 12-inch 3-phase copper stator and Halbach rotor for trail launch punch.', 360],
    ['rim_battery', 'Rim-Wall Si/C Anode, Electrolyte & CF Cathode Stack', 'Hardened rim-wall laminated battery stack sized for compact 12-inch MX rims.', 210],
    ['spokes_bms', '6-Spoke Twin-Rib CF Busbars, Annular BMS & COB LED Halos', 'Reinforced carbon twin-rib spokes with copper busbars, sealed BMS, and crimson rim halos.', 175],
    ['rotor', '190mm Drilled Rear Brake Rotor', 'Provides crisp rear trail-braking modulation into corners.', 36],
  ]),
  m04_bars: entry('m04_bars', [
    ['bars', 'Motocross Riser Bars & Billet Clamp', 'Offers wide off-road leverage for standing control.', 54],
    ['controls', 'Twist Throttle, Grips & Hydraulic Levers', 'Gives tactile feedback in gloved hands on rough singletrack.', 46],
    ['dash', 'Wide-Format Angled Digital LCD Dash', 'Displays speed, battery percentage, drive mode, and trip meter.', 75],
  ]),
  m04_lights: entry('m04_lights', [
    ['headlamp', 'High-Output Rectangular LED Flood Pod', 'Illuminates trails well ahead of the front tire at dusk.', 65],
    ['taillight', 'Under-Tail Integrated LED Brake Strip', 'Tucks safely under the rear grab loop out of roost and mud.', 28],
  ]),
  m04_fenders: entry('m04_fenders', [
    ['beak', 'High-Mount MX Front Beak Mudguard', 'Clears mud buildup above the knobby front wheel.', 36],
    ['hugger', 'Rear Swingarm Splash Guard & Stays', 'Keeps rear wheel roost off the central monoshock shaft.', 34],
    ['kickstand', 'Forged Steel Trail Side Stand', 'Keeps the pit bike upright on uneven dirt staging areas.', 26],
  ]),

  // =========================================================================
  // 5. MODEL 05 — MODULAR UTILITY MOPED
  // =========================================================================
  m05_frame: entry('m05_frame', [
    ['pan', 'Charcoal Monocoque Lower Chassis Pan', 'Forms a rigid step-through tub supporting modular cargo loads.', 255],
    ['floor', 'Textured Non-Slip Cargo Floorboard', 'Provides flat tie-down deck space inside the open center bay.', 65],
    ['centerstand', 'Heavy-Duty Dual-Leg Parking Center Stand', 'Holds the cargo scooter completely upright during loading.', 48],
    ['pegs', 'Folding Rider & Passenger Footpegs', 'Tucks flush when parked and locks open for two-up urban riding.', 34],
  ]),
  m05_body_shell: entry('m05_body_shell', [
    ['arch', 'Pearl-White Composite Monocoque C-Arch', 'Forms the iconic continuous weather-protective cargo frame.', 185],
    ['organizer', 'Coral-Red Top Modular Organizer Tray', 'Holds small devices, gloves, and urban essentials right at hand.', 45],
    ['lid', 'Hinged Top Hatch Access Cover', 'Seals the top organizer compartment cleanly flush with the body.', 38],
  ]),
  m05_cargo_doors: entry('m05_cargo_doors', [
    ['panels', 'Twin Hinged Pearl-White Cargo Bay Doors', 'Converts the open step-through bay into a locked weatherproof trunk.', 135],
    ['hardware', 'Latch Hardware & Neutral Trim Plates', 'Secures doors tightly over bumps with sleek monochrome badges.', 35],
  ]),
  m05_seat: entry('m05_seat', [
    ['saddle', 'Contoured Two-Up Light-Gray Saddle', 'Accommodates solo commuters or rider + passenger comfortably.', 92],
    ['grab_bar', 'Charcoal Rear Passenger Grab Rail', 'Provides a sturdy passenger handhold and rear lifting handle.', 38],
  ]),
  m05_swingarm: entry('m05_swingarm', [
    ['arms', 'Cast Aluminum Rear Cargo Swingarm', 'Supports heavy rear rack and dual-rider loads cleanly.', 105],
    ['caps_caliper', 'Axle Hub Caps & Rear Brake Caliper', 'Encloses axle nuts cleanly and provides hydraulic stopping power.', 68],
  ]),
  m05_shocks: entry('m05_shocks', [
    ['dampers', 'Dual Progressive Heavy-Load Dampers', 'Prevents bottoming out when carrying full rear rack cargo.', 110],
    ['clevises', 'Forged Upper & Lower Shock Brackets', 'Distributes suspension loads cleanly into the rear chassis skirt.', 32],
  ]),
  m05_fork: entry('m05_fork', [
    ['fork', 'Reinforced Telescopic Cargo Scooter Fork', 'Resists nose-dive under heavy front braking with loaded bays.', 145],
    ['caliper', 'Front Hydraulic Brake Caliper', 'Clamps the front ventilated rotor for short urban stopping distances.', 55],
  ]),
  m05_front_wheel: entry('m05_front_wheel', [
    ['tire', '14" Wide Urban Street Tire', 'Delivers nimble low-center-of-gravity cornering and wet grip.', 58],
    ['disc_cover', 'Aero-Disc Solid Wheel Cover & 5-Lug Hub', 'Reduces aerodynamic drag and protects spokes from urban debris.', 95],
    ['rotor', '180mm Drilled Stainless Brake Rotor', 'Provides crisp braking feel matched to urban cargo weights.', 35],
  ]),
  m05_rear_wheel: entry('m05_rear_wheel', [
    ['motor', 'CF/Si Structural Hub: 18-Slot Stator & 24-Pole Halbach Rotor', 'Whisper-quiet beltless direct-drive hub core engineered for heavy utility loads.', 310],
    ['rim_battery', 'Rim-Wall Si/C Anode, Electrolyte & CF Cathode Stack', 'Adds low-CG structural reserve capacity inside the 14-inch rear cargo wheel.', 225],
    ['spokes_bms', '6-Spoke Twin-Rib CF Busbars, Annular BMS & COB LED Halos', 'Twin-rib CF spokes route rim-wall power inward to the 12-IC BMS with dual red LED halos.', 175],
    ['rotor', '180mm Ventilated Rear Brake Rotor', 'Works alongside electronic regen braking on city hills.', 35],
  ]),
  m05_bars: entry('m05_bars', [
    ['bars', 'Swept Commuter Handlebars & Stem', 'Keeps steering light and responsive even with a loaded cargo bay.', 52],
    ['windscreen', 'Tall Contoured Clear Touring Windscreen', 'Shields the rider torso from wind chill and rain spray.', 78],
    ['controls', 'Grips, Hydraulic Levers & Mount Hardware', 'Includes cutoff brake levers and billet windshield brackets.', 44],
  ]),
  m05_lights: entry('m05_lights', [
    ['headlamp', 'Vertical Flush LED Headlamp Blade', 'Integrates cleanly into the front cowl for crisp modern visibility.', 72],
    ['taillight', 'Rear LED Tail Bar & Rear Tag Bracket', 'Illuminates the cantilevered rear tail-tidy and plate mount.', 42],
  ]),
  m05_cargo_rack: entry('m05_cargo_rack', [
    ['deck', 'Perforated Steel Rear Cargo Deck', 'Provides modular tie-down slots for top boxes or delivery crates.', 82],
    ['wings', 'Side Perforated Pannier Carrier Wings', 'Supports side saddlebags or hard cases along the rear flank.', 56],
    ['fenders', 'Wrap-Around Urban Mudguards & Stays', 'Keeps road grime off the white monocoque bodywork.', 48],
  ]),

  // =========================================================================
  // 6. MODEL 06 — CRUISER REVERSE TRIKE
  // =========================================================================
  m06_frame: entry('m06_frame', [
    ['tubes', 'Hand-Bent Double-Curve Cruiser Steel Frame', 'Creates an ultra-low stretched tadpole stance with sweeping twin rails.', 395],
    ['boom', 'Forward Twin-Tube Suspension Boom', 'Transfers front double-wishbone loads back into the main cockpit.', 115],
    ['center_shock', 'Center Coil-Over Mid-Chassis Shock', 'Absorbs frame flex and smooths harsh pavement chatter.', 95],
    ['rear_caliper', 'Rear Hydraulic Disc Caliper & BB Shell', 'Houses crank bearings and provides rear wheel braking control.', 68],
  ]),
  m06_front_suspension: entry('m06_front_suspension', [
    ['bulkhead', 'CNC Milled Aluminum Front Bulkhead', 'Anchors all four front A-arm pivots and shock rockers rigidly.', 165],
    ['arms', 'Upper & Lower Fabricated Steel A-Arms', 'Guides independent front wheel travel with minimal camber change.', 145],
    ['pushrods', 'Bellcrank Rockers & Horizontal Coil Shocks', 'Converts vertical wheel bumps into smooth horizontal inboard damping.', 135],
    ['knuckles', 'Billet Uprights, Tie-Rods & Dual Calipers', 'Delivers responsive steering geometry and dual-wheel front braking.', 135],
  ]),
  m06_front_wheel_left: entry('m06_front_wheel_left', [
    ['tire', '20" Wide Street Cruiser Tire', 'Maximizes dry asphalt cornering grip on the left front wheel.', 58],
    ['rim_hub', 'Wire-Spoked Rim & Tapered Billet Hub Cap', 'Combines classic spoked strength with machined alloy hub styling.', 115],
    ['rotor', '175mm Drilled Inboard Disc Rotor', 'Provides fade-free front left braking performance.', 34],
  ]),
  m06_front_wheel_right: entry('m06_front_wheel_right', [
    ['tire', '20" Wide Street Cruiser Tire', 'Maximizes dry asphalt cornering grip on the right front wheel.', 58],
    ['rim_hub', 'Wire-Spoked Rim & Tapered Billet Hub Cap', 'Combines classic spoked strength with machined alloy hub styling.', 115],
    ['rotor', '175mm Drilled Inboard Disc Rotor', 'Provides fade-free front right braking performance.', 34],
  ]),
  m06_rear_wheel: entry('m06_rear_wheel', [
    ['hub_motor', 'CF/Si Structural Hub: 18-Slot Stator & 24-Pole Halbach Rotor', 'Supplies high-torque 3-phase electric drive inside a compact carbon-barreled rear hub.', 440],
    ['rim_battery', 'Rim-Wall Si/C Anode, Electrolyte & CF Cathode Stack', 'Concentric laminated structural battery rings mounted inside the 26-inch cruiser rim.', 245],
    ['spokes_bms', '6-Spoke Twin-Rib CF Busbars, Annular BMS & COB LED Halos', 'Embedded copper spoke busbars feed the annular BMS alongside dual crimson LED halos.', 185],
    ['cassette_rotor', '6-Speed Drive Cassette & 190mm Disc Rotor', 'Accepts secondary chain differential pedal drive alongside rear disc braking.', 68],
  ]),
  m06_drivetrain: entry('m06_drivetrain', [
    ['chain_diff', 'CNC Machined Chain Differential & Jackshaft', 'Steps pedal cadence across twin coaxial freewheel sprockets for clean stretched-wheelbase tension.', 165],
    ['tensioner', 'Dual-Pulley Spring Chain Tensioner', 'Maintains zero-slap chain engagement across both primary and secondary drive runs.', 54],
    ['crankset', 'Forward Cruiser Crankset & Pedals', 'Allows relaxed recumbent-style pedaling alongside rear hub electric assist.', 68],
    ['chains', 'Dual-Stage Primary & Secondary Chains', 'Couples forward cranks to the mid-frame differential and back to the 6-speed rear cassette.', 56],
  ]),
  m06_seat: entry('m06_seat', [
    ['pan', 'Sculpted Brushed-Aluminum Tractor Saddle', 'Delivers low-slung hot-rod cruiser styling with contoured lip support.', 115],
    ['clamp', 'Billet Mast Rail Clamp Assembly', 'Secures the aluminum saddle pan firmly to the rear seatpost mast.', 32],
  ]),
  m06_bars: entry('m06_bars', [
    ['bars', 'Long-Reach Swept Bullhorn Handlebars', 'Extends steering grips back to a natural laid-back rider posture.', 72],
    ['levers_grips', 'Alloy Brake Levers, Grips & Neck Stem', 'Provides clean ergonomic braking control from the swept bars.', 48],
  ]),
  m06_lights: entry('m06_lights', [
    ['headlamp', 'Minimalist Neck-Mounted Bullet LED Lamp', 'Tucks cleanly beneath the steering stem for focused forward light.', 48],
    ['taillight', 'Compact Rear Frame LED Tail Strip', 'Keeps the stretched rear cruiser tail visible in low light.', 24],
  ]),

  // =========================================================================
  // 7. MODEL 07 — TRAIL REVERSE TRIKE
  // =========================================================================
  m07_frame: entry('m07_frame', [
    ['headstock', 'Vertical Headstock & Twin-Plate A-Arm Tower', 'Supports tall trail steering column and double-A-arm front end.', 185],
    ['backbone', 'Twin-Rail MTB Tubular Trail Backbone', 'Links headstock, triangle battery bay, and rear swingarm pivot.', 165],
    ['kickstand', 'Grounded Steel Trail Side Stand', 'Keeps the reverse trike stable on uneven off-road terrain.', 28],
  ]),
  m07_front_suspension: entry('m07_front_suspension', [
    ['arms', 'Long-Travel Fabricated Dual A-Arms', 'Maintains flat tire contact over rocks, roots, and off-camber turns.', 155],
    ['shocks', 'Twin Diagonal Coil-Over Front Shocks', 'Damps heavy front impacts across rough singletrack.', 125],
    ['knuckles', 'Red Anodized Billet Uprights & Tie-Rods', 'Connects ball joints to wheel hubs with agile trail steering geometry.', 115],
    ['calipers', 'Twin Front Hydraulic Disc Calipers', 'Provides synchronized left/right hydraulic stopping power.', 95],
  ]),
  m07_front_wheel_left: entry('m07_front_wheel_left', [
    ['tire', '24" Trail Knobby Off-Road Tire', 'Claws through mud, gravel, and loose forest dirt on the left track.', 62],
    ['rim_rotor', '24" Wire-Spoked Rim & 180mm Drilled Rotor', 'Combines compliant wire spokes with ventilated trail braking.', 125],
  ]),
  m07_front_wheel_right: entry('m07_front_wheel_right', [
    ['tire', '24" Trail Knobby Off-Road Tire', 'Claws through mud, gravel, and loose forest dirt on the right track.', 62],
    ['rim_rotor', '24" Wire-Spoked Rim & 180mm Drilled Rotor', 'Combines compliant wire spokes with ventilated trail braking.', 125],
  ]),
  m07_swingarm: entry('m07_swingarm', [
    ['arms', 'Triangulated Rear Trail Swingarm', 'Resists lateral twisting when cornering hard on three wheels.', 98],
    ['caliper', 'Rear Hydraulic Disc Caliper & Dropouts', 'Secures the 1200W motor axle and clamps the rear rotor.', 78],
  ]),
  m07_shocks: entry('m07_shocks', [
    ['damper', 'Central Hydraulic Coil-Over Monoshock', 'Cushions rear wheel hits from trails and curb drops.', 95],
    ['collar', 'Red Anodized Preload Adjustment Ring', 'Lets riders stiffen or soften rear sag in seconds.', 22],
  ]),
  m07_rear_wheel: entry('m07_rear_wheel', [
    ['motor', 'CF/Si Structural Hub: 18-Slot Stator & 24-Pole Halbach Rotor', 'High-torque 3-phase rear drive core built for sand, mud, and steep trail climbs.', 325],
    ['rim_battery', 'Rim-Wall Si/C Anode, Electrolyte & CF Cathode Stack', 'Adds low-slung structural energy rings inside the 24-inch knobby trail rim.', 230],
    ['spokes_bms', '6-Spoke Twin-Rib CF Busbars, Annular BMS & COB LED Halos', 'Copper-core carbon spokes feed the sealed annular BMS with dual crimson rim halos.', 180],
    ['cassette_rotor', '7-Speed Cassette & 180mm Disc Rotor', 'Supports human cadence assist and mechanical rear braking.', 64],
  ]),
  m07_battery: entry('m07_battery', [
    ['cells', '48V 17.5Ah (840Wh) Lithium Trail Pack', 'Supplies extended trail mileage in a low-profile triangle case.', 425],
    ['straps', 'Wrap-Around Cradle Bands & Weather Case', 'Holds the battery firmly inside the main frame under bumpy drops.', 48],
  ]),
  m07_seat: entry('m07_seat', [
    ['saddle', 'Contoured Ergonomic Trail Saddle', 'Supports comfortable seated trail pedaling with padded relief.', 46],
    ['rails', 'Twin Chromoly Saddle Rails & Clamp', 'Provides fore-aft adjustment and absorbs high-frequency trail buzz.', 24],
  ]),
  m07_bars: entry('m07_bars', [
    ['bars', 'Wide MTB Riser Bars & Lock-On Grips', 'Features red anodized lock-on collars and hydraulic brake levers.', 64],
    ['guide', 'Tapered Headstock Cable Guide & Cables', 'Routes dual front brake hoses cleanly down the steering tower.', 36],
  ]),
  m07_drivetrain: entry('m07_drivetrain', [
    ['crankset', 'Trail Alloy Crankset & Bash Guard', 'Protects chainring teeth over logs and rocks.', 54],
    ['chain_der', 'Roller Chain, Rear Derailleur & Pedals', 'Keeps pedal drive smooth across all 7 rear gears.', 68],
  ]),
  m07_lights: entry('m07_lights', [
    ['headlamp', 'Compact Trail LED Flood Headlamp', 'Lights wide trail edges ahead of both front tires.', 54],
    ['taillight', 'Seatpost-Mounted Rear LED Brake Lamp', 'Alerts trail riders behind in dusk or dusty conditions.', 26],
  ]),
  m07_fenders: entry('m07_fenders', [
    ['mudguard', 'High-Clearance Rear Knobby Mudguard', 'Blocks roost spray from reaching the rider back and saddle.', 38],
    ['stays', 'Twin Angled Steel Dropout Stays', 'Anchors the mudguard rigidly against trail vibration.', 22],
  ]),

  // =========================================================================
  // 8. MODEL 08 — FOLDING RECUMBENT TRIKE
  // =========================================================================
  m08_frame: entry('m08_frame', [
    ['spine', 'Acid-Lime Hydroformed Aluminum Cross-Frame', 'Delivers stiff yet lightweight folding tadpole chassis geometry.', 485],
    ['kingpins', 'Steered Kingpins, Stub Axles & Calipers', 'Connects the transverse crossbeam to left/right front disc brakes.', 165],
    ['stays', 'Folding Rear Triangle Stays & Decals', 'Anchors the rear 26" hub motor wheel with quick-fold hinge geometry.', 125],
  ]),
  m08_front_wheel_left: entry('m08_front_wheel_left', [
    ['tire', '20" Low-Resistance Reflective Street Tire', 'Minimizes rolling resistance with 360° reflective safety sidewalls.', 48],
    ['rim_rotor', 'Wire-Spoked Alloy Rim & 160mm Rotor', 'Provides crisp lightweight steering response and hydraulic braking.', 112],
  ]),
  m08_front_wheel_right: entry('m08_front_wheel_right', [
    ['tire', '20" Low-Resistance Reflective Street Tire', 'Minimizes rolling resistance with 360° reflective safety sidewalls.', 48],
    ['rim_rotor', 'Wire-Spoked Alloy Rim & 160mm Rotor', 'Provides crisp lightweight steering response and hydraulic braking.', 112],
  ]),
  m08_rear_wheel: entry('m08_rear_wheel', [
    ['motor', 'CF/Si Structural Hub: 18-Slot Stator & 24-Pole Halbach Rotor', 'Whisper-quiet 3-phase rear hub core with ceramic bearings for effortless touring climbs.', 265],
    ['rim_battery', 'Rim-Wall Si/C Anode, Electrolyte & CF Cathode Stack', 'Concentric rim-wall structural cells balance recumbent trike rear traction weight.', 235],
    ['spokes_bms', '6-Spoke Twin-Rib CF Busbars, Annular BMS & COB LED Halos', 'Embedded spoke busbars connect rim cathode power to the annular BMS with red LED halos.', 180],
    ['cassette_rotor', '10-Speed Cassette & 180mm Disc Rotor', 'Offers wide touring gear range plus parking/hill braking control.', 74],
  ]),
  m08_seat: entry('m08_seat', [
    ['frame', 'Tubular Aluminum Folding Seat Frame', 'Folds flat for trunk transport while supporting reclined posture.', 110],
    ['mesh', 'Breathable Tensioned Mesh Backrest & Bolsters', 'Keeps rider back cool with ergonomic ergonomic lumbar support.', 125],
    ['cushion', 'Contoured Lower Seat Pan Cushion', 'Prevents recumbent butt-slip and relieves pressure on long tours.', 55],
  ]),
  m08_bars: entry('m08_bars', [
    ['joysticks', 'Dual Under-Seat Side-Stick Steering Grips', 'Allows relaxed arms-at-your-side steering with zero shoulder strain.', 88],
    ['linkage', 'Cross Steering Bridge & Direct Tie-Rods', 'Translates joystick rotation directly to both front steering kingpins.', 64],
    ['levers', 'Vertical Hydraulic Brake Levers & Grips', 'Places left/right front brakes naturally under the rider fingertips.', 52],
  ]),
  m08_drivetrain: entry('m08_drivetrain', [
    ['boom', 'Telescoping Aluminum Crank Boom', 'Slides in/out to adjust leg reach cleanly for any rider height.', 85],
    ['crankset', 'Forward Alloy Crankset & Bash Guard', 'Transfers smooth spinning cadence from reclined pedals.', 68],
    ['chain_tubes', 'Full-Length Enclosed Chain Guide & Idler', 'Protects rider calves from grease along the long recumbent chain run.', 72],
    ['derailleur', '10-Speed Touring Rear Derailleur', 'Delivers crisp wide-range shifting across steep grades.', 48],
  ]),
  m08_battery: entry('m08_battery', [
    ['cells', '48V 15Ah (720Wh) Under-Spine Lithium Pack', 'Keeps center of gravity ultra-low for stable high-speed cornering.', 380],
    ['mount', 'Quick-Release Frame Cradle & Lock', 'Allows indoor charging while holding the pack tight under the spine.', 58],
  ]),
  m08_lights: entry('m08_lights', [
    ['headlamp', 'Crank-Boom Mounted LED Projector Lamp', 'Sits high ahead of the pedals for unobstructed night road beam.', 52],
    ['taillight', 'Headrest-Top High-Visibility Rear Lamp', 'Places red braking visibility at eye level for trailing drivers.', 32],
  ]),

  // =========================================================================
  // 9. MODEL 09 — HUBLESS SUPERMOTO
  // =========================================================================
  m09_frame: entry('m09_frame', [
    ['monocoque', 'Cast Aluminum Battery Monocoque & Pack Core', 'Acts as both structural motorcycle chassis and 20.2 kWh energy enclosure.', 4200],
    ['armor', 'Hexagonal Side Armor Plates & Cooling Scoops', 'Channels airflow over inverter/battery plates while defining the silhouette.', 380],
    ['belly_tail', 'Trellis Belly Skid, Steering Neck & Tail Subframe', 'Anchors the front triple clamps, belly shield, and cantilevered tail.', 540],
    ['rearsets', 'CNC Billet Rider Rearsets & Footpegs', 'Positions rider boots cleanly for aggressive sport-naked cornering.', 180],
  ]),
  m09_tank: entry('m09_tank', [
    ['cowl', 'Aerodynamic Gloss-Black Upper Spine Cowl', 'Shapes rider knee grip and houses onboard fast-charge electronics.', 340],
    ['charge_port', 'CCS / Type-2 Fast-Charge Hatch & Trim', 'Enables 35-minute DC fast charging directly at public stations.', 220],
  ]),
  m09_seat: entry('m09_seat', [
    ['foam', 'Dual-Zone Sport Saddle Cushioning', 'Supports spirited cornering while absorbing high-speed tarmac buzz.', 165],
    ['pan_cover', 'Weatherproof Suede-Grip Cover & Subframe Pan', 'Locks flush onto the cantilevered tail for clean rider ergonomics.', 155],
  ]),
  m09_swingarm: entry('m09_swingarm', [
    ['beams', 'CNC-Milled Tapered Aluminum Swingarm Beams', 'Routes wide around the 200mm tire without obstructing the open wheel bore.', 560],
    ['yokes', 'Billet Stator Clamp Yokes & Pivot Shaft', 'Bolts rigidly to the stationary stator core to carry all rear axle loads.', 220],
  ]),
  m09_shocks: entry('m09_shocks', [
    ['damper', 'Adjustable Rear Monoshock Damper', 'Controls compression and rebound damping under 1,000 Nm wheel torque.', 680],
    ['reservoir', 'Anodized Gold Piggyback Nitrogen Reservoir', 'Prevents thermal damping fade during sustained canyon riding.', 280],
  ]),
  m09_stator: entry('m09_stator', [
    ['ring', 'Structural Aluminum Stator Axle Ring', 'Carries the entire rear vehicle weight while remaining completely stationary.', 720],
    ['teeth', '36 Laminated Silicon-Steel Stator Poles', 'Focuses rotating electromagnetic flux with minimal eddy-current loss.', 640],
    ['coils', '3-Phase High-Temp Copper Windings & Terminal', 'Converts 400V inverter AC current into massive rim-radius torque.', 860],
    ['fins', '48 Passive Inner Bore Cooling Fins', 'Dumps stator heat straight into open air inside the hollow wheel center.', 230],
  ]),
  m09_cables: entry('m09_cables', [
    ['leads', '3-Phase High-Voltage Shielded Orange Leads', 'Delivers high-amperage inverter AC power directly to the stationary stator.', 240],
    ['glands', 'Waterproof IP67 Strain-Relief Terminal Glands', 'Seals phase connections against rain, grit, and thermal expansion.', 80],
  ]),
  m09_bearing: entry('m09_bearing', [
    ['races', 'Hardened Inner & Outer Slewing Bearing Races', 'Maintains an exact 0.5–1.5mm air gap between stator shoes and rotor magnets.', 640],
    ['rollers', '44 Crossed-Orientation Cylindrical Rollers', 'Handles radial weight, cornering thrust, and tipping moments in one ring.', 540],
  ]),
  m09_rotor: entry('m09_rotor', [
    ['carrier', 'High-Permeability Back-Iron Rotor Ring & Flange', 'Completes the outer magnetic flux loop and bolts to the slewing bearing.', 680],
    ['magnets', '48 Curved N52 Neodymium Arc Magnets', 'Generates relentless tangential electromagnetic force at rim radius.', 960],
  ]),
  m09_rear_wheel: entry('m09_rear_wheel', [
    ['rim', 'CNC Detachable Aluminum Outer Rim Barrel', 'Unbolts laterally from the rotor ring so tires swap without opening the motor.', 640],
    ['tire', '200/50R17 Sport Donut Pneumatic Tire', 'Delivers superbike cornering traction and absorbs pothole shock loads.', 340],
    ['rim_battery', 'Rim-Wall Si/C Anode, Electrolyte & CF Cathode Bands', 'Ultra-slim laminated structural battery bands integrated around the outer hubless rim.', 320],
    ['led_halo', 'Dual Inner-Rim Red COB LED Halo Rings', 'Clear-bore crimson COB LED halo rings provide 360° side illumination.', 85],
  ]),
  m09_brake_disc: entry('m09_brake_disc', [
    ['ring', '24-Lobe Ventilated Perimeter Brake Ring', 'Maximizes mechanical stopping leverage at the outer rim perimeter.', 340],
    ['bobbins', '12 Floating Stainless Carrier Bobbins', 'Allows thermal expansion without warping under hard track braking.', 80],
  ]),
  m09_caliper: entry('m09_caliper', [
    ['body', '4-Piston Radial Inner Hydraulic Caliper', 'Clamps the perimeter wavy rotor inside the open hubless cavity.', 260],
    ['hanger', 'Billet Stator-Anchored Caliper Hanger Arm', 'Transfers braking torque straight into the stationary stator axle.', 80],
  ]),
  m09_fork: entry('m09_fork', [
    ['uppers', 'Adjustable Gold Inverted USD Outer Tubes', 'Delivers razor-sharp superbike front-end stiffness and feedback.', 980],
    ['sliders', 'Chrome Lower Sliders, Seals & Axle Feet', 'Handles rapid suspension stroke with leading-axle radial caliper mounts.', 520],
    ['calipers', 'Dual Radial 4-Piston Front Brake Calipers', 'Provides ferocious front stopping power alongside rear regen braking.', 350],
  ]),
  m09_front_wheel: entry('m09_front_wheel', [
    ['rim', '17" Split-5 Cast Alloy Front Sport Wheel', 'Minimizes unsprung rotational inertia for effortless lean transitions.', 440],
    ['tire', '120/70ZR17 Sport Front Radial Tire', 'Maintains crisp turn-in grip and wet pavement channeling.', 210],
    ['rotors', 'Dual 320mm Cross-Drilled Floating Rotors', 'Dissipates extreme kinetic heat from repeated high-speed braking.', 240],
  ]),
  m09_bars: entry('m09_bars', [
    ['bars', 'Tapered Streetfighter Bars & Billet Risers', 'Offers wide, aggressive naked-bike leverage and rider control.', 185],
    ['dash', 'High-Brightness Cockpit TFT Instrument Pod', 'Shows live speed, SOC, riding mode, and regen level.', 195],
    ['mirrors', 'Utility Aerodynamic Mirrors & CNC Levers', 'Provides vibration-free rear view and adjustable hydraulic lever reach.', 110],
  ]),
  m09_lights: entry('m09_lights', [
    ['headlight', 'Faceted Dual-Projector LED Headlight Mask', 'Carves a bright, wide beam across dark roads with signature DRL strip.', 290],
    ['taillight', '360° Circular Ring LED Taillight & Bezel', 'Frames the cantilevered tail with signature glowing halo.', 120],
  ]),
  m09_fenders: entry('m09_fenders', [
    ['hugger', 'Swingarm-Mounted Rear Tire-Hugger Fender', 'Keeps rear tire spray off the monoshock and tail cowl.', 95],
    ['plate_mount', 'Twin-Arm Billet License Bracket & Reflector', 'Holds the rear plate cleanly behind the open hubless wheel.', 65],
    ['kickstand', 'Forged Steel Side Stand & Foot Pad', 'Anchors the bike safely upright when parked.', 50],
  ]),

  // =========================================================================
  // 11. MODEL 11 — LONG-JOHN CARGO (CLASSIC FRONT-LOADER)
  // =========================================================================
  c11_frame: entry('c11_frame', [
    ['chassis', 'Brushed Chromoly Lugged Main Frame & Violet Lock-Lugs', 'Raw-alloy front-loader diamond & twin cargo rails with CNC anodized violet headset and seat-cluster lugs.', 780],
    ['cargo_deck', '20-Slat Tubular Aluminum Forward Cargo Deck', '668 × 390 mm low-CG flat tubular front platform with 4 perimeter tie-down rings.', 245],
    ['linkage', 'Under-Deck Indirect Chromoly Steering Linkage', 'Connects rear steering mast pitman arm forward to the 20" front fork steerer arm.', 115],
    ['kickstand', 'Retractable Double-Leg Center Cargo Kickstand', 'Fold-down twin-foot stand stabilizing heavy front loads cleanly while parked.', 75],
  ]),
  c11_fork: entry('c11_fork', [
    ['blades', 'Curved-Blade Chromoly 20" Cargo Fork', 'Swept steel fork blades tuned for front cargo load stability and disc braking.', 195],
    ['brake_lamp', 'Front Hydraulic Caliper & Dynamo Micro-Headlamp', 'Provides confident loaded braking and low-profile night illumination.', 95],
  ]),
  c11_front_wheel: entry('c11_front_wheel', [
    ['rim_tire', '20" Deep-V Aero Rim & Urban Slick Tire', 'Compact high-load front wheel tucked cleanly ahead of the cargo deck.', 145],
    ['hub_rotor', 'Anodized Violet High-Flange Hub & 150 mm Rotor', 'Sealed cartridge bearings laced with 24 stainless spokes.', 110],
  ]),
  c11_rear_wheel: entry('c11_rear_wheel', [
    ['rim_tire', '700c × 28mm Deep-V Aero Rear Wheel', 'Fast-rolling 42 mm deep-section rear road wheel for effortless cargo cruising.', 185],
    ['hub_rotor', 'Anodized Violet Track Hub, 16T Cog & Disc Rotor', 'High-flange CNC rear hub laced 3-cross with 28 stainless spokes.', 125],
  ]),
  c11_seat: entry('c11_seat', [
    ['saddle', 'Contoured Black Performance Road Saddle', 'Chromoly rails and slim sculpted shell atop an integrated seat mast.', 88],
    ['clamp', 'Violet CNC Seat-Mast Topper & Rear Safety LED', 'Precision mast clamp paired with a subtle under-saddle taillight.', 42],
  ]),
  c11_bars: entry('c11_bars', [
    ['bar', '640 mm Swept Brushed-Alloy Riser Bar', 'Positions rider hands ergonomically over the rear steering column.', 68],
    ['controls', 'Violet Stem Clamp, Knurled Grips & Hydraulic Levers', 'Direct steering leverage with tactile lock-on grips and 2-finger levers.', 84],
  ]),
  c11_drivetrain: entry('c11_drivetrain', [
    ['crankset', 'Anodized Violet 46T Cutout Track Chainring & Alloy Cranks', 'Crisp single-speed crankset with sealed BSA 68 mm bottom bracket.', 165],
    ['chain_pedals', 'Gold ISO 12.70 mm Roller Chain & Platform Pedals', 'Corrosion-resistant titanium-nitride gold roller chain with sealed flat pedals.', 78],
  ]),

  // =========================================================================
  // 12. MODEL 12 — CLASSIC TANDEM (TWIN-RIDER PEDAL)
  // =========================================================================
  t12_frame: entry('t12_frame', [
    ['chassis', 'Brushed Raw-Alloy Double-Diamond Tandem Frame', 'Continuous horizontal top tube, 73° head tube, twin 74° integrated seat masts and CNC lock-lugs.', 1180],
    ['boom', '44 mm Oversized Horizontal Bottom Boom Tube', 'Torsionally rigid bottom spine linking eccentric Captain BB to Stoker BB.', 260],
    ['rear_end', 'Paired Stays, CNC Dropouts & Rear Disc Caliper', 'Tandem-duty rear triangle engineered for twin-rider torque and braking.', 190],
  ]),
  t12_fork: entry('t12_fork', [
    ['blades', 'Matte-Black Unidirectional Carbon Aero Fork', 'Tapered bladed front fork balancing tandem braking stiffness with crisp road feel.', 340],
    ['brake_lamp', 'Front Hydraulic Caliper & Crown Micro-Headlamp', 'High-leverage front braking caliper and clean under-crown headlamp.', 98],
  ]),
  t12_front_wheel: entry('t12_front_wheel', [
    ['rim_tire', '700c × 28mm Deep-V Aero Front Wheel', '44 mm deep-section matte-black rim with fast road slick tire.', 195],
    ['hub_rotor', 'Sealed Black High-Flange Hub & Disc Rotor', '28-spoke 3-cross tandem-rated wheel build.', 115],
  ]),
  t12_rear_wheel: entry('t12_rear_wheel', [
    ['rim_tire', '700c × 28mm Deep-V Aero Rear Wheel', 'Matching 44 mm deep-section rear rim built for two-rider sprints.', 205],
    ['hub_rotor', 'Tandem-Duty Sealed Rear Hub, 16T Cog & Rotor', 'High-torque rear hub with ventilated stainless disc rotor.', 135],
  ]),
  t12_seats: entry('t12_seats', [
    ['saddles', 'Matched Captain & Stoker Performance Road Saddles', 'Dual chromoly-rail sport saddles clamped atop twin 74° integrated seat masts.', 176],
    ['stoker_bar', 'Seatpost-Clamped Alloy Stoker Stem & Swept Bars', 'Adjustable stoker cockpit anchored directly to the Captain seat mast.', 118],
  ]),
  t12_bars: entry('t12_bars', [
    ['bar', '560 mm Brushed-Silver Captain Swept Sport Bar', 'Crisp front steering control with balanced sport reach.', 72],
    ['controls', 'CNC Stem, Lock-On Grips & Dual Hydraulic Levers', 'Direct-feel front cockpit controlling both disc brakes.', 92],
  ]),
  t12_drivetrain: entry('t12_drivetrain', [
    ['cranksets', 'In-Phase Captain & Stoker Alloy Cranksets (36T + 48T)', 'Synchronized twin cranksets with 36T timing rings and 48T cutout drive ring.', 310],
    ['chains', 'Dual Gold ISO 12.70 mm Timing & Rear Drive Chains', 'Full-boom gold timing chain plus 48T/16T gold rear drive chain.', 112],
  ]),
};

export function getPartCatalogEntry(partId: string): PartCatalogEntry | undefined {
  return PART_CATALOG[partId];
}
