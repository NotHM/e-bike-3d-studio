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
 * for every component and subcomponent across all 13 studio models (wheel hub + 12 vehicles).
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
  // 1. MODEL T (scrambler_01) — TRAIL SCRAMBLER (3 TRIMS + HARVESTED PODS)
  // =========================================================================
  m01_frame: entry('m01_frame', [
    ['cradle', 'Double-Cradle Steel Tubes & CNC Bash Plate', 'Carries rider, battery, and suspension loads with front deflector skid plate.', 215],
    ['headtube', 'Gusseted Steering Headtube', 'Supports USD fork triple clamps and absorbs front braking impact.', 55],
    ['tray', 'Battery Tray & Controller Skid Cage', 'Anchors the 48V pack and shields the sine-wave controller underneath.', 65],
    ['subframe', 'Slotted Rear Truss Subframe, Grab Loop & MX Pegs', 'Harvested truss tail with integrated lift loop and knurled billet footpegs.', 85],
  ]),
  m01_swingarm: entry('m01_swingarm', [
    ['arms', 'Box-Section Swingarm Arms & Pivot', 'Pivots behind the bottom bracket to track rear bumps smoothly.', 85],
    ['dropouts', 'Forged Axle Dropouts', 'Clamps the 175mm rear hub motor axle with anti-rotation torque slots.', 35],
    ['caliper', 'Left Hydraulic Rear Brake Caliper', 'Clamps the 180mm steel rear disc rotor for controlled rear stopping.', 55],
  ]),
  m01_tank: entry('m01_tank', [
    ['shell', 'Molded Faux Tank Fairing', 'Gives cafe-scrambler ergonomics and shields upper wiring harness.', 65],
    ['phone_pod', 'Hinged Top-Tank Phone Storage Pod & Visor', 'Harvested 58° flip-lid pod with CNC ball-joint cradle and glare visor.', 68],
    ['cap', 'Aft Billet Aluminum Filler Accent Cap', 'Covers the rear tank recess and dresses the Model T contour.', 18],
  ]),
  m01_side_pod: entry('m01_side_pod', [
    ['enclosure', 'Hinged Rear Truss Side Utility Enclosure', 'Harvested 78° hinged locker bolted cleanly inside the slotted rear truss.', 58],
    ['audio', 'Integrated Bluetooth Speaker & Mesh Grille', 'Provides trailside audio powered from the auxiliary 12V rail.', 68],
  ]),
  m01_basket: entry('m01_basket', [
    ['cage', 'Laser-Cut Slotted Tail Cargo Basket', 'Harvested cafe-cargo trim basket mounted over rear tail or 2P rack.', 86],
    ['mounts', 'Vibration-Isolated Frame Clamps & Floor Pan', 'Locks cargo load securely clear of rear fender sweep.', 28],
  ]),
  m01_battery: entry('m01_battery', [
    ['cells', '48V 15.6Ah Lithium Cell Pack', 'Stores 748Wh of energy for 35–55 miles of pedal-assist range.', 380],
    ['bms', '30A Smart BMS & Keylock Switch', 'Balances cell voltages, prevents overcurrent, and locks the pack to the tray.', 75],
    ['enclosure', 'Weather-Sealed ABS Case & Graphics', 'Protects cells from rain/dust and carries white-label side branding.', 45],
  ]),
  m01_seat: entry('m01_seat', [
    ['foam', 'Ribbed Dual-Density Foam Core', 'Standard bench, tapered MX trail saddle, or short cafe bench per trim.', 48],
    ['cover', 'Weather-Resistant Vinyl Cover', 'Seals out water with stitched ribbed seams for rider grip.', 32],
    ['pan', 'Molded Composite Seat Pan', 'Bolts the saddle directly onto the upper rear frame rails.', 25],
  ]),
  m01_fork: entry('m01_fork', [
    ['stanchions', 'Inverted USD Outer Tubes & Steerer', 'Rigid oversized upper tubes at the triple clamps resist trail twist.', 165],
    ['sliders', 'Lower Sliders, Billet Axle Lugs & Roost Guards', 'Chamfered roost guards with brake-hose guide clip and radial mounts.', 125],
    ['clamps', 'Dual-Crown Billet Triple Clamps', 'Locks both fork legs rigidly to the steering stem for moto precision.', 68],
    ['caliper', 'Radial Twin-Strut Hydraulic Disc Caliper', 'Delivers primary front stopping power onto the 180mm disc rotor.', 65],
  ]),
  m01_shocks: entry('m01_shocks', [
    ['dampers', 'Twin Hydraulic Coil-Over Dampers', 'Controls rear suspension rebound and compresses smoothly on landings.', 95],
    ['reservoirs', 'External Piggyback Nitrogen Reservoirs', 'Prevents damping fade over sustained off-road chatter.', 52],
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
  // 5. UTILITY CARGO (cargo_05) — HYDROFORMED STEP-THROUGH MOPED (16" CARGO)
  // =========================================================================
  m05_frame: entry('m05_frame', [
    ['keel', 'Hydroformed Step-Through Keel Chassis', 'Low-CG reinforced twin-wall spine supporting dual battery packs and heavy utility loads.', 315],
    ['headtube', 'Gusseted Headtube & Center-Mount Rack Yoke', 'Separates front cargo rack loads from fork steering sweep (38 mm @ ±28°).', 78],
    ['centerstand', 'Grounded Double-Leg Parking Center Stand', 'Dual-foot steel stand stabilizing loaded utility deliveries flush at ground Y = 0.', 64],
    ['pegs', 'Folding Rider & Passenger Footpegs', 'Tucks cleanly when parked and supports upright 1P or 2P urban riding.', 38],
  ]),
  m05_battery: entry('m05_battery', [
    ['cells', 'Dual 48V 15Ah (1,440Wh) Hot-Swap Keel Packs', 'Twin low-CG slide-out packs housed below the deck for 70+ mile cargo range.', 680],
    ['tray', 'Slide-Out IP66 EPDM Keel Drawer & Dual-BMS Rail', '260 mm lateral slide drawer with sealed contacts and load-sharing balancing.', 160],
  ]),
  m05_body_shell: entry('m05_body_shell', [
    ['shrouds', 'Sculpted Utility Fairing Shrouds & Deck', 'Protects internal brake/HV conduits while shedding road splash cleanly.', 185],
    ['glovebox', 'Flush Keel Glovebox & Hinged Top Hatch', '75° weather-sealed top utility compartment for cables, tools & small gear.', 68],
  ]),
  m05_cargo_doors: entry('m05_cargo_doors', [
    ['lockers', 'Recessed 28L Twin Side Pannier Lockers', 'Twin flush side compartments integrated inside the rear utility hips.', 145],
    ['doors', '75° Hinged Clam-Doors & Seal Latches', 'Lockable dust-resistant doors with EPDM lips and anodized pulls.', 58],
  ]),
  m05_seat: entry('m05_seat', [
    ['bench', 'Sculpted Dark Hinged Rider Bench (58°)', 'Opens 58° for under-seat access with weatherproof dual-density foam.', 112],
    ['backrest', 'Optional 2P Pillion Extension & Backrest', 'Snaps neatly onto the rear deck rail for passenger stability.', 62],
  ]),
  m05_swingarm: entry('m05_swingarm', [
    ['arms', 'Tapered Cast-Alloy Box Swingarm', 'High-stiffness hollow-section rear arm sized for heavy utility loads.', 128],
    ['caliper', 'Torque Dropouts & Hydraulic Rear Caliper', 'Secures the 16" hub motor axle and clamps the 180 mm rear rotor.', 74],
  ]),
  m05_shocks: entry('m05_shocks', [
    ['dampers', 'Dual Heavy-Load Progressive Coil-Overs', 'Tuned spring rate prevents bottoming under full rack + 2P weight.', 124],
    ['clevises', 'Forged Upper & Lower Shock Brackets', 'Transfers suspension loads cleanly into the hydroformed rear keel.', 34],
  ]),
  m05_fork: entry('m05_fork', [
    ['fork', 'Dual-Crown Utility Suspension Fork', '98 mm half-stance telescopic legs resisting dive under loaded front stops.', 198],
    ['caliper', 'Front Hydraulic Disc Caliper & Hose Guides', 'Clamps the 180 mm front rotor with clamped crown hose routing.', 64],
  ]),
  m05_front_wheel: entry('m05_front_wheel', [
    ['tire', '16 × 3.5" High-Load Cast Street Tire', 'Wide puncture-resistant urban casing tuned for low-CG cargo grip.', 68],
    ['rim', 'Cast Split-5 Alloy Utility Rim', 'Eliminates spoke truing across curbs and heavy delivery routes.', 112],
    ['rotor', '180 mm Ventilated Stainless Disc Rotor', 'Consistent wet and loaded front stopping power.', 38],
  ]),
  m05_rear_wheel: entry('m05_rear_wheel', [
    ['motor', '16" Direct-Drive CF/Si Structural Hub (1000W)', 'High-torque silent hub core engineered for heavy stop-start hills.', 325],
    ['rim_battery', 'Rim-Wall Solid-State Reserve Laminate', 'Concentric structural battery layer complementing dual keel packs.', 225],
    ['spokes_bms', '6-Spoke Carbon Busbars, BMS & COB Halos', 'Sealed power conductors and dual crimson inner-rim safety rings.', 175],
    ['rotor', '180 mm Rear Ventilated Brake Disc', 'Works alongside blended regenerative braking on descents.', 38],
  ]),
  m05_bars: entry('m05_bars', [
    ['bars', 'Utility Riser Cockpit & Lock-On Grips', 'Upright neutral reach keeping slow-speed loaded steering effortless.', 58],
    ['console', 'Center TFT Telemetry Console & Switches', 'Displays live MPH, dual-pack SOC, cargo mode & lighting state.', 92],
    ['mirrors', 'Wide-View Stalked Mirrors & Cutoff Levers', 'Clear rear urban sightlines plus motor-cutoff hydraulic levers.', 48],
  ]),
  m05_lights: entry('m05_lights', [
    ['headlamp', 'Rack-Nose Twin-Projector LED Headlamp', 'Integrated high-output low/high beam tucked neatly in the front rack shroud.', 94],
    ['taillight', 'Full-Width Rear LED Tail & Brake Bar', 'Flush rack-end braking signal visible above rear cargo boxes.', 44],
  ]),
  m05_cargo_rack: entry('m05_cargo_rack', [
    ['front_deck', 'Headtube-Mounted Slatted Front Cargo Deck', 'Frame-fixed load platform completely isolated from fork steering.', 98],
    ['rear_deck', 'Modular Slatted Rear Utility Deck', 'Accepts quick-lock crates, panniers, or 2P pillion pad.', 92],
    ['fenders', '16" Full-Coverage Urban Mudguards & Stays', 'Keeps spray off shoes, lockers, and cargo loads.', 54],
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
  // 10. MODEL 10 — HUBLESS VELOMOBILE (RECUMBENT AERO)
  // =========================================================================
  v10_frame: entry('v10_frame', [
    ['keel', 'Carbon-Alloy Floor Keel & Rocker Spine', 'Forms the structural monocoque tub linking front suspension bulkhead to rear swingarm pivot.', 1450],
    ['a_arms', 'Dual-Wishbone Front Suspension & Kingpins', 'Guides independent 20" front wheel travel with inboard coil-overs and tie-rod steering.', 540],
    ['hoop', 'Integrated Cockpit Roll Hoop & Bulkhead', 'Provides occupant rollover protection and anchors the hinged canopy seam.', 280],
  ]),
  v10_body_shell: entry('v10_body_shell', [
    ['shell', 'Continuous Teardrop Carbon Aero Monocoque', 'Low-drag full-length carbon shell streamlining nose, cockpit, and Kammback tail.', 2650],
    ['trunk_lid', 'Hinged Rear Aero Trunk Hatch', 'Opens 62° for weatherproof gear access tucked above the rear hubless wheel.', 240],
  ]),
  v10_canopy: entry('v10_canopy', [
    ['bubble', 'Smoked Polycarbonate Fighter Canopy Bubble', 'Flip-up curved polycarbonate canopy providing wide wrap-around visibility and rain protection.', 420],
    ['frame', 'CNC Hinge Frame & Flush Latch Hardware', 'Secures single-bay or twin-bay tandem canopy halves neatly along the roll-hoop arch.', 145],
  ]),
  v10_battery: entry('v10_battery', [
    ['pack', '400V Floor-Mounted Structural Cell Array', '20.4 kWh (1P) / 24.8 kWh (2P) low-CG under-seat lithium module with thermal louver fins.', 4850],
    ['hatch', 'Flush Nose CCS / Type-2 Fast-Charge Hatch', 'Seals the DC fast-charge inlet seamlessly along the upper nose slope.', 240],
  ]),
  v10_seat: entry('v10_seat', [
    ['shell', 'Reclined Carbon-Bucket Recumbent Seat Shell', 'Distributes rider load across the spine for long-distance aero touring comfort.', 340],
    ['bolster', 'Breathable Lumbar Pad & Outboard Rail Mounts', 'Anchors seat frames cleanly clear of the floor battery enclosure.', 165],
  ]),
  v10_swingarm: entry('v10_swingarm', [
    ['beams', 'CNC-Milled Wide-Clearance Billet Swingarm', 'Clears the 200mm rear tire while clamping the stationary hubless stator core.', 580],
    ['pivot', 'Sealed Chassis Pivot Shaft & Stator Yokes', 'Transfers road and torque reactions directly into the carbon keel.', 220],
  ]),
  v10_shocks: entry('v10_shocks', [
    ['damper', 'Adjustable Rear Coil-Over Monoshock', 'Controls rear suspension travel under enclosed aerodynamic chassis loads.', 640],
    ['reservoir', 'Gold Piggyback Nitrogen Reservoir', 'Prevents damping fade on sustained highway and canyon descents.', 260],
  ]),
  v10_stator: entry('v10_stator', [
    ['ring', 'Structural Aluminum Stator Axle Ring', 'Carries rear vehicle weight while remaining stationary inside the open bore.', 720],
    ['coils', '36-Pole Silicon-Steel Core & Copper Windings', 'Delivers silent 3-phase high-torque direct drive at rim radius.', 1480],
    ['fins', '48 Inner-Bore Radial Cooling Fins', 'Radiates inverter and stator heat straight into the open hubless airflow.', 240],
  ]),
  v10_cables: entry('v10_cables', [
    ['leads', '3-Phase High-Voltage Shielded Orange Leads', 'Routes AC inverter power cleanly inboard of the right swingarm to the stator.', 240],
    ['glands', 'IP67 Strain-Relief Terminal Glands', 'Seals phase entries against road spray and vibration.', 80],
  ]),
  v10_bearing: entry('v10_bearing', [
    ['races', 'Hardened Crossed-Roller Slewing Bearing Races', 'Holds the exact 1.0 mm electromagnetic air gap under cornering thrust.', 640],
    ['rollers', '44 Alternating Steel & Bronze Rollers', 'Handles combined radial, axial, and tipping moments in a single compact ring.', 540],
  ]),
  v10_rotor: entry('v10_rotor', [
    ['carrier', 'Flux-Return Steel Rotor Carrier & Flange', 'Completes the magnetic circuit and bolts straight to the slewing bearing outer race.', 680],
    ['magnets', '48 N52 Neodymium Curved Arc Magnets', 'Generates high rim-radius tangential torque with zero transmission loss.', 960],
  ]),
  v10_rear_wheel: entry('v10_rear_wheel', [
    ['rim', 'Detachable CNC Outer Rim & 200mm Donut Tire', 'Allows lateral tire swaps without opening the motor or bearing assembly.', 980],
    ['halos', 'Dual Inner-Rim Amber COB Halo Rings', 'Adds high-visibility lateral signature illumination framing the hollow wheel.', 85],
  ]),
  v10_brake_disc: entry('v10_brake_disc', [
    ['ring', '24-Lobe Ventilated Perimeter Wave Rotor', 'Maximizes braking leverage around the open inner wheel bore.', 340],
    ['bobbins', '12 Floating Stainless Carrier Bobbins', 'Allows thermal expansion without warping under repeated high-speed stops.', 80],
  ]),
  v10_caliper: entry('v10_caliper', [
    ['body', '4-Piston Radial Inner Hydraulic Caliper', 'Clamps the wavy perimeter disc inside the stationary stator cavity.', 260],
    ['hanger', 'Billet Stator-Anchored Caliper Bracket', 'Paths mechanical brake torque directly into the stationary axle ring.', 80],
  ]),
  v10_front_wheel_l: entry('v10_front_wheel_l', [
    ['wheel', '20" Split-5 Aero Front Wheel & Street Tire', 'Low-rolling-resistance tire paired with a streamlined carbon cycle fender.', 245],
    ['rotor', '160mm Inboard Disc Rotor & Steerable Caliper', 'Steers cleanly with the left kingpin upright and wheel knuckle.', 115],
  ]),
  v10_front_wheel_r: entry('v10_front_wheel_r', [
    ['wheel', '20" Split-5 Aero Front Wheel & Street Tire', 'Low-rolling-resistance tire paired with a streamlined carbon cycle fender.', 245],
    ['rotor', '160mm Inboard Disc Rotor & Steerable Caliper', 'Steers cleanly with the right kingpin upright and wheel knuckle.', 115],
  ]),
  v10_bars: entry('v10_bars', [
    ['sticks', 'Dual Under-Seat Side-Stick Steering Grips', 'Ergonomic low-effort USS cockpit grips with anodized lock collars and hydraulic levers.', 195],
    ['hud', 'Hooded Wide-Format Cockpit TFT HUD', 'Displays speed, SOC, drive mode, canopy status, and trip telemetry inside the nose.', 265],
  ]),
  v10_lights: entry('v10_lights', [
    ['headlamps', 'Recessed Twin-Blade Nose LED Projectors', 'High-output flush aero headlights tucked inside the leading nose cone.', 260],
    ['taillight', 'Kammback Rear LED Tail & Brake Bar', 'Full-width high-mounted rear light strip keeping the tail visible at speed.', 110],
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

  // =========================================================================
  // 13. ROAD BIKE (road_aero_13) — AERO BEAM TT (PURE PEDAL CARBON)
  // =========================================================================
  r13_frame: entry('r13_frame', [
    ['beam', 'Cantilever UD Carbon Aero Beam Chassis', 'Zero-downtube, zero-seatstay monocoque beam with Kammback vertical seat tower.', 1680],
    ['bento_pod', 'Hinged Matte-Orange Top Nutrition Bento Pod', '68° flip-up aero storage lid housing gels cleanly behind the bayonet stem.', 145],
    ['tool_bay', 'Vertical Seat-Tower Tool Bay & Direct-Mount Brake', '85° hinged rear hatch carrying CO₂/lever plus hidden under-BB aero caliper.', 165],
  ]),
  r13_fork: entry('r13_fork', [
    ['blades', 'Bayonet NACA Bladed Carbon Aero Fork', 'Twin 68×24 mm airfoil blades with 45 mm rake and tapered crown fairing.', 420],
    ['caliper', 'Hidden Behind-Crown Direct-Mount Aero Caliper', 'Tucks mechanical brake hardware out of the leading airflow.', 95],
  ]),
  r13_front_wheel: entry('r13_front_wheel', [
    ['rim_tire', '80 mm Deep-Section Carbon Front Wheel & 25 mm Slick', 'Aero clincher carbon rim with threaded Presta valve locknut.', 540],
    ['spokes_hub', '20 Bladed Stealth Spokes & Ceramic Front Hub', 'Low-drag radial lacing inside a 100 mm aero hub flange.', 165],
  ]),
  r13_rear_wheel: entry('r13_rear_wheel', [
    ['disc', '700c Solid Lenticular UD Carbon Rear Disc Wheel', 'Full-face rear aerodynamic disc eliminating upper spoke turbulence.', 920],
    ['cassette', 'Recessed 11-Speed 11–28T Stepped Cassette', '3.74 mm cog pitch seated flush inside the drive-side freehub well.', 185],
  ]),
  r13_seat: entry('r13_seat', [
    ['post', 'Kammback Bladed Carbon Seatpost & Wedge Clamp', 'Internal seat-tower wedge adjusts height with zero external collar drag.', 135],
    ['saddle', 'Split-Nose Aero TT Saddle (Titanium Rails)', 'Relieves soft-tissue pressure in aggressive flat-back aero tuck.', 165],
  ]),
  r13_bars: entry('r13_bars', [
    ['basebar', '410 mm Bayonet Wing Carbon Pursuit Basebar', 'Airfoil basebar with integrated pursuit levers and internal stem routing.', 310],
    ['extensions', 'Elevated Riser Towers, EVA Pads & S-Bend Extensions', 'Orange-piped forearm cups with Ø22.2 mm carbon ski-bend shifters.', 245],
  ]),
  r13_drivetrain: entry('r13_drivetrain', [
    ['crankset', 'Hollow 2× Aero Crankset (52/36T, 165 mm)', 'Solid 4-arm spider guard, BSA 68 mm spindle & clipless aero pedals.', 340],
    ['chain_rd', 'ISO 12.70 mm Chain & Carbon-Cage 11sp Derailleur', '11T/13T jockey pulleys with crisp narrow-profile rear shifting.', 215],
  ]),
  r13_lights: entry('r13_lights', [
    ['headlamp', 'Flush Nose Micro-LED Safety Headlamp (0V)', 'USB-rechargeable aero nose beam clear of bayonet steering sweep.', 52],
    ['taillight', 'Vertical Kammback Seat-Tower Tail LED Bar', 'Seated flush above the rear tool bay hatch for road visibility.', 38],
  ]),

  // =========================================================================
  // 14. MODEL Y (model_y_14) — 1P/2P ELECTRIC AEROMOBILE (SHARED RECUMBENT CORE)
  // =========================================================================
  my14_frame: entry('my14_frame', [
    ['spine', 'Shared 1P/2P Hydroformed Recumbent Spine & Coupler', 'Identical folding spine as Recumbent; +620 mm tandem stretch sleeve in 2P.', 540],
    ['crossbeam', 'Bowed 890 mm Ackermann Crossbeam & Kingpins', '12° KPI / 8° caster front axle beam with 6 bolt-on fairing hardpoints.', 380],
    ['boom', 'Telescoping BSA 68 mm Front Crank Boom', '120 mm Bike-Fit sliding boom syncing leg reach across 160–195 cm riders.', 120],
  ]),
  my14_front_wheel_left: entry('my14_front_wheel_left', [
    ['wheel', '20" Reflective Street Wheel & 180 mm Rotor', 'Stub-axle 20" front wheel paired with inboard hydraulic kingpin caliper.', 160],
    ['pant', 'Steerable Satin-Carbon Aero Wheel-Pant Mudguard', 'Rotates cleanly with the left kingpin to cut front wheel drag.', 75],
  ]),
  my14_front_wheel_right: entry('my14_front_wheel_right', [
    ['wheel', '20" Reflective Street Wheel & 180 mm Rotor', 'Stub-axle 20" front wheel paired with inboard hydraulic kingpin caliper.', 160],
    ['pant', 'Steerable Satin-Carbon Aero Wheel-Pant Mudguard', 'Rotates cleanly with the right kingpin to cut front wheel drag.', 75],
  ]),
  my14_rear_wheel: entry('my14_rear_wheel', [
    ['motor', '26" CF/Si Structural Hub Motor (1000W)', 'Whisper-quiet direct-drive rear hub powering both 1P and 2P builds.', 340],
    ['rim_battery', 'Rim-Wall Solid-State Laminate & 10-Spd Cassette', 'Low-CG rim energy storage paired with wide-range touring gears.', 265],
    ['halos', '6-Spoke Carbon Busbars, BMS & COB LED Halos', 'Sealed hub conductors and dual crimson inner-rim visibility halos.', 175],
  ]),
  my14_seat: entry('my14_seat', [
    ['bucket', 'Shared S-Curved Carbon/Mesh Bucket Seat(s)', 'Single-mold aero-recline pilot seat; +30 mm elevated stoker bucket in 2P.', 245],
    ['rails', 'Aluminum Rail Mounts & 2P Folding Footrests', 'Quick-clamp frame mounting clear of the keel battery enclosure.', 85],
  ]),
  my14_bars: entry('my14_bars', [
    ['sticks', 'Narrow 430 mm USS Side-Stick Steering Handles', 'Ergonomic low-effort cockpit grips tucked cleanly inside the fairing tub.', 115],
    ['linkage', 'Live Ackermann Tie-Rods & 3-Wheel Brake Lines', 'P-clamped continuous hydraulic hoses to both kingpins and rear stay.', 140],
  ]),
  my14_drivetrain: entry('my14_drivetrain', [
    ['crankset', 'Forward 48T Crankset & Dual/Triple Power Idlers', 'Analytic multi-idler ISO 606 chain routing spanning 1P or +620 mm 2P.', 225],
    ['guides', 'PTFE Enclosed Chain Sleeve & 10-Spd Derailleur', 'Keeps calves grease-free inside the enclosed aeromobile cockpit.', 115],
  ]),
  my14_aero_shell: entry('my14_aero_shell', [
    ['fairing', 'Bolt-On 3-Pc Sandwich Carbon Teardrop Fairing', 'Nose cone, center tub (+620 mm 2P insert) & Kammback tail on 6 hardpoints.', 1180],
    ['trunk', 'Hinged Kammback Rear Trunk Hatch (58°)', 'EPDM-sealed cargo access with 4 diffuser strakes & NACA nose duct.', 210],
  ]),
  my14_canopy: entry('my14_canopy', [
    ['front_bubble', 'Smoked Polycarbonate Pilot Canopy (62° Gas Struts)', 'Crown y = 1.03 m delivering +79 mm helmet clearance & EPDM coaming seal.', 295],
    ['rear_bay', '2P Carbon Targa Roll-Hoop & Stoker Canopy (58°)', 'Modular rear passenger arch and bubble crown y = 1.06 m (+95 mm headroom).', 235],
  ]),
  my14_battery: entry('my14_battery', [
    ['pack', '48V 20Ah (960Wh) Low-CG Under-Spine Keel Pack', 'Slide-out IP66 EPDM-sealed drawer centered clear of the +Z chainline.', 520],
    ['thermal', '6061-T6 ESC Belly Chill-Plate & NACA Ducts', '145×76×8 mm conduction plate cooled by nose ram-air & belly gills.', 100],
  ]),
  my14_lights: entry('my14_lights', [
    ['headlamp', 'Flush Twin-Projector Nose LED & U-DRL Bar', 'High-output aero nose lighting paired with stalkless fairing mirrors.', 145],
    ['taillight', 'Full-Width Kammback Rear LED Brake Bar', 'Instant-on high-visibility tail bar framing the rear diffuser edge.', 72],
  ]),
};

export function getPartCatalogEntry(partId: string): PartCatalogEntry | undefined {
  return PART_CATALOG[partId];
}
