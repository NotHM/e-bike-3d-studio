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
  // 1. TAMOBYKE T73 SCRAMBLER
  // =========================================================================
  t73_frame: entry('t73_frame', [
    ['cradle', 'Double-Cradle Steel Tubes', 'Carries rider, battery, and suspension loads across twin welded rails.', 195],
    ['headtube', 'Gusseted Steering Headtube', 'Supports fork steerer bearings and absorbs front braking impact.', 55],
    ['tray', 'Battery Tray & Controller Skid Cage', 'Anchors the 48V pack and shields the sine-wave controller underneath.', 65],
    ['plates', 'T73 Side Number Plates & BB Shell', 'Provides scrambler styling badges and houses the threaded bottom bracket.', 45],
  ]),
  t73_swingarm: entry('t73_swingarm', [
    ['arms', 'Box-Section Swingarm Arms & Pivot', 'Pivots behind the bottom bracket to track rear bumps smoothly.', 85],
    ['dropouts', 'Forged Axle Dropouts', 'Clamps the 175mm rear hub motor axle with anti-rotation torque slots.', 35],
    ['caliper', 'Left Hydraulic Rear Brake Caliper', 'Clamps the 180mm steel rear disc rotor for controlled rear stopping.', 55],
  ]),
  t73_tank: entry('t73_tank', [
    ['shell', 'Molded Faux Tank Fairing', 'Gives cafe-scrambler ergonomics and shields upper wiring harness.', 65],
    ['mounts', 'Rubber Vibration Isolation Mounts', 'Secures the cowl flush onto the top frame rails without rattling.', 15],
    ['cap', 'Billet Aluminum Filler Accent Cap', 'Covers the top recess and dresses the scrambler tank contour.', 15],
  ]),
  t73_battery: entry('t73_battery', [
    ['cells', '48V 15.6Ah Lithium Cell Pack', 'Stores 748Wh of energy for 35–55 miles of pedal-assist range.', 380],
    ['bms', '30A Smart BMS & Keylock Switch', 'Balances cell voltages, prevents overcurrent, and locks the pack to the tray.', 75],
    ['enclosure', 'Weather-Sealed ABS Case & Graphics', 'Protects cells from rain/dust and carries TAMOBYKE side branding.', 45],
  ]),
  t73_seat: entry('t73_seat', [
    ['foam', 'Ribbed Dual-Density Foam Core', 'Absorbs trail chatter along an extended upright scrambler seating posture.', 48],
    ['cover', 'Weather-Resistant Vinyl Cover', 'Seals out water with stitched ribbed seams for rider grip.', 32],
    ['pan', 'Molded Composite Seat Pan', 'Bolts the saddle directly onto the upper rear frame rails.', 25],
  ]),
  t73_fork: entry('t73_fork', [
    ['stanchions', 'Chrome Upper Fork Stanchions & Steerer', 'Slides smoothly inside lower legs to absorb front terrain impacts.', 110],
    ['sliders', 'Black Hydraulic Lower Sliders & Wipers', 'Houses internal damping cartridges, seals out dust, and grips the axle.', 85],
    ['clamps', 'Dual-Crown Aluminum Triple Clamps', 'Locks both fork legs rigidly to the steering stem for moto precision.', 55],
    ['caliper', 'Front Hydraulic Disc Caliper', 'Delivers primary front stopping power onto the 180mm disc rotor.', 55],
  ]),
  t73_shocks: entry('t73_shocks', [
    ['dampers', 'Twin Hydraulic Coil-Over Dampers', 'Controls rear suspension rebound and compresses smoothly on landings.', 90],
    ['springs', 'Progressive Helical Steel Springs', 'Supports rider weight and keeps rear tire planted over rough ground.', 40],
    ['collars', 'Red Anodized Preload Collars', 'Allows tool-free spring preload tuning for single or heavy cargo loads.', 20],
  ]),
  t73_front_wheel: entry('t73_front_wheel', [
    ['tire', '20×4.0" Puncture-Resistant Knobby Tire', 'Provides wide sand, snow, and dirt grip with low-pressure cushion.', 68],
    ['rim', '5-Split-Spoke Cast Alloy Mag Rim', 'Eliminates spoke truing while resisting hard off-road impacts.', 92],
    ['rotor', '180mm Cross-Drilled Steel Rotor', 'Dissipates heat during steep descents under hydraulic caliper clamping.', 35],
    ['hardware', 'Sealed Hub, Axle & Spoke Reflector', 'Minimizes rolling drag and adds lateral night visibility.', 25],
  ]),
  t73_rear_wheel: entry('t73_rear_wheel', [
    ['motor', '1000W Peak Brushless Geared Hub Motor', 'Converts 48V battery power into high-torque planetary wheel drive.', 285],
    ['tire_rim', '20×4.0" Knobby Tire & Cast Mag Rim', 'Transfers motor torque directly to pavement, gravel, and loose trails.', 155],
    ['cassette', '7-Speed Freewheel Cassette', 'Offers mechanical gear ratios for comfortable human pedaling at any speed.', 38],
    ['rotor', '180mm Ventilated Rear Brake Rotor', 'Works alongside electronic motor cut-off for crisp rear braking.', 35],
  ]),
  t73_bars: entry('t73_bars', [
    ['bars', 'High-Rise BMX Steel Crossbar Handlebar', 'Positions rider wrists upright for confident trail steering leverage.', 45],
    ['stem_grips', 'CNC Direct-Mount Stem, Throttle & Grips', 'Clamps bars to upper crown and houses half-twist throttle & rubber grips.', 40],
    ['levers', 'Motor-Cutoff Hydraulic Brake Levers', 'Simultaneously actuates hydraulic pistons and cuts motor drive.', 35],
    ['lcd', 'Center Backlit LCD Telemetry Display', 'Shows real-time MPH, PAS level, odometer, and battery state of charge.', 65],
  ]),
  t73_lights: entry('t73_lights', [
    ['headlamp', 'Retro Caged LED Projector Headlamp', 'Projects a focused night beam while a steel grill shields the lens.', 68],
    ['taillight', 'Integrated Rear LED Tail & Brake Lamp', 'Alerts trailing traffic during braking and dark rides.', 28],
    ['brackets', 'Fork-Clamp Stays & Wiring Loom', 'Secures headlamp alignment and connects lights to the 48V DC converter.', 18],
  ]),
  t73_drivetrain: entry('t73_drivetrain', [
    ['crankset', '48T Alloy Chainring, Bash Guard & Spindle', 'Transfers rider pedal torque cleanly without dropping the chain.', 58],
    ['chain', 'Heavy-Duty Anti-Rust Roller Chain', 'Links front chainring to rear 7-speed freewheel under motor assist.', 24],
    ['derailleur', '7-Speed Rear Index Derailleur', 'Maintains chain tension across bumpy terrain and shifts gears cleanly.', 36],
    ['pedals', 'Wide Alloy Platform Pedals w/ Reflectors', 'Supports booted feet with grippy traction pins and sealed spindles.', 28],
  ]),
  t73_fenders: entry('t73_fenders', [
    ['front_fender', 'Extruded Front Steel Mudguard & Stay', 'Blocks mud and water spray from reaching the downtube and rider.', 32],
    ['rear_fender', 'Wrap-Around Rear Mudguard & Stays', 'Anchors to swingarm dropouts to keep the saddle dry in rain.', 36],
    ['kickstand', 'Heavy-Duty Left Side Kickstand', 'Supports the 75+ lb fat-tire scrambler upright on paved or soft ground.', 26],
  ]),

  // =========================================================================
  // 2. BIGNIU CHOPPER
  // =========================================================================
  bigniu_frame: entry('bigniu_frame', [
    ['spine', 'Hydroformed Sweeping Chopper Frame', 'Delivers stretched cruiser geometry with curved downtube and twin rails.', 265],
    ['headtube', 'Raked Steering Headtube & Cradle Plate', 'Supports extended chopper fork angles and bolts the lower battery mount.', 75],
    ['bb_shell', 'Forward Cruiser Bottom Bracket Shell', 'Positions pedal crank forward for relaxed stretched-leg cruising.', 38],
  ]),
  bigniu_swingarm: entry('bigniu_swingarm', [
    ['arms', 'Contoured Twin-Tube Cruiser Swingarm', 'Links the low cradle pivot to the rear axle while clearing the chainline.', 92],
    ['dropouts', 'Slotted Axle Dropouts & Torque Plates', 'Captures the 1200W hub axle securely under high launch torque.', 35],
    ['caliper', 'Rear Hydraulic Disc Caliper', 'Provides rear stopping force paired with the large cruiser rotor.', 55],
  ]),
  bigniu_tank: entry('bigniu_tank', [
    ['shell', 'Candy-Red Teardrop Metal Tank Fairing', 'Creates classic chopper silhouette and conceals controller wiring.', 115],
    ['cap', 'Polished Chrome Filler Cap Assembly', 'Finishes the upper tank crown with authentic motorcycle detailing.', 22],
    ['decals', 'BIGNIU Seamless Graphics & Rail Mounts', 'Identifies the cruiser model and bolts the tank snug onto the backbone.', 28],
  ]),
  bigniu_battery: entry('bigniu_battery', [
    ['cells', '48V 20Ah (960Wh) High-Discharge Pack', 'Powers long-range cruising and 1200W acceleration sprints.', 465],
    ['case', 'Candy-Red Enclosure & Lockable Top Cap', 'Protects cells inside the cradle with top key switch and bull emblem.', 65],
    ['bms', '35A Thermal-Protected BMS', 'Monitors pack temperature and regulates regenerative/charging currents.', 75],
  ]),
  bigniu_seat: entry('bigniu_seat', [
    ['cushion', 'Diamond-Quilted Solo Cruiser Foam', 'Distributes rider weight across an extra-wide low-slung profile.', 58],
    ['upholstery', 'Stitched Matte-Black Cruiser Leatherette', 'Provides weather resistance and tactile stitch detailing.', 36],
  ]),
  bigniu_sissybar: entry('bigniu_sissybar', [
    ['backrest', 'Tall Tubular Steel Sissy Bar', 'Gives cruiser passenger/luggage backrest support behind the solo saddle.', 68],
    ['toolroll', 'Twin-Buckle Stitched Leather Tool Roll', 'Holds spare tubes, hex tools, and charger adapter cleanly behind the bar.', 48],
  ]),
  bigniu_fork: entry('bigniu_fork', [
    ['legs', 'Extended-Rake Telescopic Chopper Legs', 'Absorbs road bumps at a stretched 30° chopper rake angle.', 135],
    ['clamps', 'Forged Aluminum Triple Trees & Steerer', 'Maintains steering stiffness despite long fork tubes.', 65],
    ['caliper', 'Front Hydraulic Disc Brake Caliper', 'Clamps the front rotor to rein in heavy cruiser momentum.', 55],
  ]),
  bigniu_shocks: entry('bigniu_shocks', [
    ['dampers', 'Dual Coil-Over Chopper Dampers', 'Smooths pavement seams for plush long-distance cruiser comfort.', 105],
    ['reservoirs', 'Copper-Anodized Piggyback Gas Chambers', 'Increases oil volume to prevent damping fade on warm rides.', 48],
  ]),
  bigniu_front_wheel: entry('bigniu_front_wheel', [
    ['tire', '20×4.0" Street Cruiser Fat Tire', 'Offers smooth low-noise asphalt grip and generous cornering contact patch.', 66],
    ['rim_spokes', 'Candy-Red Rim & 24 Chrome Wire Spokes', 'Provides classic cruiser sparkle with compliant vertical ride feel.', 108],
    ['rotor', '180mm Drilled Stainless Brake Rotor', 'Delivers consistent front braking modulation in wet or dry weather.', 36],
  ]),
  bigniu_rear_wheel: entry('bigniu_rear_wheel', [
    ['motor', '1200W Direct-Drive Rear Hub Motor', 'Delivers silent high-speed cruiser propulsion up to 31 MPH.', 335],
    ['rim_tire', 'Candy-Red Rim, Wire Spokes & 20×4" Tire', 'Handles motor torque while preserving classic chrome-spoked aesthetics.', 165],
    ['cassette_rotor', '6-Speed Freewheel & 180mm Disc Rotor', 'Enables natural pedaling cadence alongside reliable rear braking.', 62],
  ]),
  bigniu_bars: entry('bigniu_bars', [
    ['bars', 'Swept Ape-Hanger Cruiser Handlebars', 'Sets an iconic upright laid-back arm posture for relaxed steering.', 58],
    ['flyscreen', 'Tinted Smoked-Acrylic Wind Deflector', 'Deflects chest wind pressure at 25–31 MPH cruising speeds.', 46],
    ['controls', 'CNC Stem, Grips & Cutoff Levers', 'Secures bars to the triple tree and houses throttle and brake actuation.', 44],
  ]),
  bigniu_lights: entry('bigniu_lights', [
    ['headlight', 'Chrome-Caged Round LED Headlamp', 'Throws a bright wide street beam housed in a polished chrome bucket.', 72],
    ['fork_bag', 'Leather Front Fork Tool Bag', 'Stores everyday essentials strapped neatly beneath the headlamp.', 42],
    ['taillight', 'Fender-Mounted Rear LED Brake Lamp', 'Signals braking clearly from behind the swept rear mudguard.', 26],
  ]),
  bigniu_drivetrain: entry('bigniu_drivetrain', [
    ['crankset', 'Forward Cruiser Crankset & Bash Guard', 'Delivers effortless cadence from a reclined cruiser riding stance.', 56],
    ['chain_der', 'Long-Span Roller Chain & Derailleur', 'Bridges the forward bottom bracket back to the rear cassette cleanly.', 54],
    ['pedals', 'Wide Alloy Cruiser Pedals', 'Provides stable foot placement with amber safety reflectors.', 28],
  ]),
  bigniu_fenders: entry('bigniu_fenders', [
    ['fenders', 'Candy-Red Steel Front & Rear Mudguards', 'Matches the teardrop tank while shielding rider from road splash.', 84],
    ['stays', 'Tubular Fork & Swingarm Stays', 'Prevents mudguard vibration over expansion joints.', 24],
    ['kickstand', 'Forward-Cradle Steel Kickstand', 'Supports the cruiser at a natural lean angle clear of the rear wheel.', 28],
  ]),

  // =========================================================================
  // 3. S7 CARGO MOPED
  // =========================================================================
  s7_frame: entry('s7_frame', [
    ['rails', 'Sloped Cafe-Moped Tubular Steel Rails', 'Creates a low step-over top profile with red racing accent stripe.', 215],
    ['cradle', 'Lower Downtube & Basket Bay Rails', 'Supports the center cargo basket and bottom bracket shell.', 72],
    ['headtube', 'Reinforced Moped Headtube', 'Handles urban curb hops and front suspension loads.', 48],
  ]),
  s7_swingarm: entry('s7_swingarm', [
    ['arms', 'Dual-Tube Rear Moped Swingarm', 'Connects bottom bracket pivot to rear motor hub with chain clearance.', 82],
    ['dropouts', 'Forged Dropouts & Hydraulic Caliper', 'Locks rear axle alignment and houses the rear disc brake caliper.', 78],
  ]),
  s7_phone_pod: entry('s7_phone_pod', [
    ['housing', 'Sculpted Top-Tube Lockable Storage Pod', 'Stores wallet, keys, and charger cable right at rider reach.', 78],
    ['cradle', 'Integrated Smartphone Mount & Sun Visor', 'Displays live GPS turn-by-turn navigation & S7 Smart App telemetry.', 48],
    ['clamps', 'Rubber-Lined Frame Saddle Brackets', 'Secures the pod rigidly along the sloped twin top rails.', 18],
  ]),
  s7_battery: entry('s7_battery', [
    ['cells', '48V 15Ah (720Wh) Lithium Wedge Pack', 'Feeds smooth commuter power for 45 miles of urban range.', 365],
    ['enclosure', 'Contoured Under-Rail Case & Brackets', 'Keeps mass centered low under the saddle out of sight.', 58],
    ['bms', 'Smart App Telemetry BMS', 'Streams cell health and remaining range to the cockpit phone pod.', 62],
  ]),
  s7_basket: entry('s7_basket', [
    ['liner', 'Perforated Steel Cargo Side Liners', 'Keeps small parcels, locks, and groceries securely inside the frame.', 44],
    ['ribs', 'Welded Louvered Steel Cage Ribs', 'Protects cargo from impacts while adding signature S7 cafe styling.', 42],
    ['floor_mounts', 'Heavy Steel Floor Pan & Frame Clamps', 'Transfers cargo weight cleanly onto the lower cradle rails.', 28],
  ]),
  s7_seat: entry('s7_seat', [
    ['foam', 'Contoured Cafe Bench Cushion', 'Matches the rearward-sloping frame angle for agile urban riding.', 45],
    ['cover', 'Textured Weatherproof Leatherette Cover', 'Resists sun and rain during daily city commuting.', 32],
  ]),
  s7_fork: entry('s7_fork', [
    ['legs', 'Blacked-Out Dual-Crown Telescopic Legs', 'Soaks up potholes and cobblestone streets with zero flex.', 125],
    ['clamps', 'Triple Clamps, Reflectors & Front Caliper', 'Anchors steering column, adds fork reflectors, and houses front brake.', 95],
  ]),
  s7_shocks: entry('s7_shocks', [
    ['dampers', 'Matched Twin Rear Coil-Over Units', 'Balances commuter plushness with cargo basket load capacity.', 88],
    ['sleeves', 'Brushed Silver Aluminum Upper Sleeves', 'Shields damper shafts from road grit and brightens the rear silhouette.', 36],
  ]),
  s7_front_wheel: entry('s7_front_wheel', [
    ['tire', '20×4.0" Urban All-Weather Fat Tire', 'Absorbs tram tracks and potholes effortlessly across city streets.', 65],
    ['rim', 'Split-5 Cast Rim w/ Machined Silver Lip', 'Delivers crisp street styling with zero spoke maintenance.', 95],
    ['rotor', '180mm Cross-Drilled Steel Disc Rotor', 'Provides predictable one-finger commuter braking modulation.', 35],
  ]),
  s7_rear_wheel: entry('s7_rear_wheel', [
    ['motor', '750W High-Efficiency Geared Hub Motor', 'Climbs steep urban hills quietly with smooth PAS response.', 255],
    ['rim_tire', 'Split-5 Silver-Lip Rim & 20×4" Fat Tire', 'Handles daily curb impacts while pairing with the front wheel.', 155],
    ['cassette_rotor', '7-Speed Freewheel & 180mm Rotor', 'Offers wide pedaling gearing plus reliable rear mechanical stopping.', 65],
  ]),
  s7_bars: entry('s7_bars', [
    ['bars', 'Swept Moped Riser Bars & CNC Stem', 'Keeps posture relaxed and upright for clear urban traffic sightlines.', 48],
    ['controls', 'Thumb Throttle, Grips & Brake Cutoffs', 'Provides intuitive speed modulation and instant motor cutoff.', 42],
    ['lcd', 'Compact Center LCD Status Display', 'Shows backup speed, PAS assist, and trip telemetry.', 55],
  ]),
  s7_lights: entry('s7_lights', [
    ['headlamp', 'Y-DRL Round LED Projector Headlamp', 'Combines signature 3-spoke daytime running light with bright night beam.', 74],
    ['taillight', 'Rear Integrated LED Tail & Brake Bar', 'Illuminates bright red when coasting or braking in city traffic.', 28],
  ]),
  s7_drivetrain: entry('s7_drivetrain', [
    ['crankset', 'Alloy Crankset & Chainring Bash Guard', 'Keeps trouser cuffs clean while pedaling in commuter attire.', 52],
    ['chain_der', '7-Speed Roller Chain & Derailleur', 'Delivers crisp pedal assist engagement up to 25 MPH.', 58],
    ['pedals', 'Platform Commuter Pedals w/ Reflectors', 'Offers wide slip-resistant footing in rain.', 26],
  ]),
  s7_fenders: entry('s7_fenders', [
    ['fenders', 'Extruded Matte-Black Front & Rear Mudguards', 'Keeps water off shoes and back during wet city commutes.', 68],
    ['kickstand', 'Left-Side Parking Kickstand', 'Parks the moped steadily on sidewalks and bike racks.', 26],
  ]),

  // =========================================================================
  // 4. MT1 PIT BIKE
  // =========================================================================
  mt1_frame: entry('mt1_frame', [
    ['uloop', 'Continuous Tubular U-Loop Perimeter Frame', 'Wraps the vertical battery tower for maximum torsional dirt stiffness.', 245],
    ['subframe', 'Slotted MT1 Truss Rear Subframe & Grab Loop', 'Supports jump landings and provides a rear lift handle.', 88],
    ['pegs', 'Welded Knurled Moto Footpegs', 'Anchors standing trail posture without fragile bicycle pedals.', 42],
  ]),
  mt1_swingarm: entry('mt1_swingarm', [
    ['arms', 'Tapered Twin-Arm Dirt Swingarm', 'Articulates smoothly around the central pivot under heavy trail bumps.', 92],
    ['dropouts', 'Forged Axle Plates & Rear Brake Caliper', 'Captures the 1500W rear axle and houses the rear disc caliper.', 85],
  ]),
  mt1_battery: entry('mt1_battery', [
    ['cells', '52V 20.8Ah (1080Wh) High-Discharge Pack', 'Feeds sustained 1500W peak bursts on steep dirt climbs.', 540],
    ['tower', 'Vertical Aluminum Tower & Cradle Tray', 'Centers heavy battery mass forward between the rider knees.', 85],
    ['rgb', 'Dual Vertical Edge RGB Light Bars', 'Adds signature night visibility and custom pit-bike accent glow.', 48],
  ]),
  mt1_side_pod: entry('mt1_side_pod', [
    ['shell', 'Molded Stealth Side Utility Enclosure', 'Fills the upper U-loop triangle with weather-resistant storage.', 55],
    ['audio', 'Integrated Bluetooth Speaker & Grille', 'Provides trailside audio playback powered by the auxiliary 12V rail.', 68],
  ]),
  mt1_tank: entry('mt1_tank', [
    ['cowl', 'Sculpted Matte-Black Upper Tank Cowl', 'Blends smoothly into the MX saddle for knees-in cornering grip.', 78],
    ['ignition', 'Recessed Key Ignition Switch Cylinder', 'Prevents unauthorized power-on and locks the pit bike controller.', 28],
  ]),
  mt1_seat: entry('mt1_seat', [
    ['foam', 'High-Rebound Sloped MX Saddle Foam', 'Lets riders slide forward into corners and back on steep drops.', 52],
    ['cover', 'Ribbed Non-Slip Dirt Vinyl Upholstery', 'Holds rider position under aggressive dirt acceleration.', 36],
  ]),
  mt1_fork: entry('mt1_fork', [
    ['uppers', 'Brushed Silver Inverted USD Outer Tubes', 'Places rigid large-diameter tubes at the triple clamps to resist twist.', 165],
    ['sliders', 'Black Lower Sliders, Wipers & Caliper', 'Provides plush long-travel stroke with radial front brake clamping.', 145],
    ['clamps', 'Billet Aluminum Upper & Lower Triple Trees', 'Clamps the USD forks rigidly to the steering headtube.', 68],
  ]),
  mt1_shocks: entry('mt1_shocks', [
    ['damper', 'Central Hydraulic Coil-Over Monoshock', 'Absorbs jumps and ruts directly along the swingarm centerline.', 115],
    ['reservoir', 'External Anodized Piggyback Reservoir', 'Separates nitrogen gas and oil to prevent cavitation on rough trails.', 55],
    ['clevises', 'Upper & Lower Forged Mounting Clevises', 'Anchors shock eyes cleanly between truss frame and swingarm.', 24],
  ]),
  mt1_front_wheel: entry('mt1_front_wheel', [
    ['tire', '16" Aggressive Deep-Lug MX Knobby Tire', 'Bites into loose dirt, gravel, and ruts for confident front traction.', 62],
    ['rim_spokes', 'Heavy-Duty Black Rim & Chrome Wire Spokes', 'Flexes slightly on hard landings to prevent rim cracks.', 105],
    ['rotor', 'Oversized 220mm Cross-Drilled MX Rotor', 'Delivers strong one-finger front braking leverage off-road.', 44],
  ]),
  mt1_rear_wheel: entry('mt1_rear_wheel', [
    ['motor', '1500W High-Torque 12" Hub Motor', 'Multiplies torque through a compact 12-inch wheel diameter for wheelie punch.', 360],
    ['rim_tire', '12" Wire-Spoked Rim & MX Knobby Tire', 'Digs aggressively into dirt berms with deep square shoulder lugs.', 135],
    ['rotor', '190mm Drilled Rear Brake Rotor', 'Provides crisp rear trail-braking modulation into corners.', 36],
  ]),
  mt1_bars: entry('mt1_bars', [
    ['bars', 'Motocross Riser Bars & Billet Clamp', 'Offers wide off-road leverage for standing control.', 54],
    ['controls', 'Twist Throttle, Grips & Hydraulic Levers', 'Gives tactile feedback in gloved hands on rough singletrack.', 46],
    ['dash', 'Wide-Format Angled Digital LCD Dash', 'Displays speed, battery percentage, drive mode, and trip meter.', 75],
  ]),
  mt1_lights: entry('mt1_lights', [
    ['headlamp', 'High-Output Rectangular LED Flood Pod', 'Illuminates trails well ahead of the front tire at dusk.', 65],
    ['taillight', 'Under-Tail Integrated LED Brake Strip', 'Tucks safely under the rear grab loop out of roost and mud.', 28],
  ]),
  mt1_fenders: entry('mt1_fenders', [
    ['beak', 'High-Mount MX Front Beak Mudguard', 'Clears mud buildup above the knobby front wheel.', 36],
    ['hugger', 'Rear Swingarm Splash Guard & Stays', 'Keeps rear wheel roost off the central monoshock shaft.', 34],
    ['kickstand', 'Forged Steel Trail Side Stand', 'Keeps the pit bike upright on uneven dirt staging areas.', 26],
  ]),

  // =========================================================================
  // 5. AWW MODULAR CARGO MOPED
  // =========================================================================
  aww_frame: entry('aww_frame', [
    ['pan', 'Charcoal Monocoque Lower Chassis Pan', 'Forms a rigid step-through tub supporting modular cargo loads.', 255],
    ['floor', 'Textured Non-Slip Cargo Floorboard', 'Provides flat tie-down deck space inside the open center bay.', 65],
    ['centerstand', 'Heavy-Duty Dual-Leg Parking Center Stand', 'Holds the cargo scooter completely upright during loading.', 48],
    ['pegs', 'Folding Rider & Passenger Footpegs', 'Tucks flush when parked and locks open for two-up urban riding.', 34],
  ]),
  aww_body_shell: entry('aww_body_shell', [
    ['arch', 'Pearl-White Composite Monocoque C-Arch', 'Forms the iconic continuous weather-protective cargo frame.', 185],
    ['organizer', 'Coral-Red Top Modular Organizer Tray', 'Holds small devices, gloves, and urban essentials right at hand.', 45],
    ['lid', 'Hinged Top Hatch Access Cover', 'Seals the top organizer compartment cleanly flush with the body.', 38],
  ]),
  aww_cargo_doors: entry('aww_cargo_doors', [
    ['panels', 'Twin Hinged Pearl-White Cargo Bay Doors', 'Converts the open step-through bay into a locked weatherproof trunk.', 135],
    ['hardware', 'Latch Hardware & AWW Brand Plates', 'Secures doors tightly over bumps with sleek monochrome badges.', 35],
  ]),
  aww_seat: entry('aww_seat', [
    ['saddle', 'Contoured Two-Up Light-Gray Saddle', 'Accommodates solo commuters or rider + passenger comfortably.', 92],
    ['grab_bar', 'Charcoal Rear Passenger Grab Rail', 'Provides a sturdy passenger handhold and rear lifting handle.', 38],
  ]),
  aww_swingarm: entry('aww_swingarm', [
    ['arms', 'Cast Aluminum Rear Cargo Swingarm', 'Supports heavy rear rack and dual-rider loads cleanly.', 105],
    ['caps_caliper', 'Axle Hub Caps & Rear Brake Caliper', 'Encloses axle nuts cleanly and provides hydraulic stopping power.', 68],
  ]),
  aww_shocks: entry('aww_shocks', [
    ['dampers', 'Dual Progressive Heavy-Load Dampers', 'Prevents bottoming out when carrying full rear rack cargo.', 110],
    ['clevises', 'Forged Upper & Lower Shock Brackets', 'Distributes suspension loads cleanly into the rear chassis skirt.', 32],
  ]),
  aww_fork: entry('aww_fork', [
    ['fork', 'Reinforced Telescopic Cargo Scooter Fork', 'Resists nose-dive under heavy front braking with loaded bays.', 145],
    ['caliper', 'Front Hydraulic Brake Caliper', 'Clamps the front ventilated rotor for short urban stopping distances.', 55],
  ]),
  aww_front_wheel: entry('aww_front_wheel', [
    ['tire', '14" Wide Urban Street Tire', 'Delivers nimble low-center-of-gravity cornering and wet grip.', 58],
    ['disc_cover', 'Aero-Disc Solid Wheel Cover & 5-Lug Hub', 'Reduces aerodynamic drag and protects spokes from urban debris.', 95],
    ['rotor', '180mm Drilled Stainless Brake Rotor', 'Provides crisp braking feel matched to urban cargo weights.', 35],
  ]),
  aww_rear_wheel: entry('aww_rear_wheel', [
    ['motor', '1000W Direct-Drive Hub Motor (1152Wh Ready)', 'Provides whisper-quiet beltless propulsion for heavy cargo loads.', 310],
    ['aero_wheel', '14" Aero-Disc Rear Cover & Street Tire', 'Matches front aero styling while carrying high rear axle loads.', 140],
    ['rotor', '180mm Ventilated Rear Brake Rotor', 'Works alongside electronic regen braking on city hills.', 35],
  ]),
  aww_bars: entry('aww_bars', [
    ['bars', 'Swept Commuter Handlebars & Stem', 'Keeps steering light and responsive even with a loaded cargo bay.', 52],
    ['windscreen', 'Tall Contoured Clear Touring Windscreen', 'Shields the rider torso from wind chill and rain spray.', 78],
    ['controls', 'Grips, Hydraulic Levers & Mount Hardware', 'Includes cutoff brake levers and billet windshield brackets.', 44],
  ]),
  aww_lights: entry('aww_lights', [
    ['headlamp', 'Vertical Flush LED Headlamp Blade', 'Integrates cleanly into the front cowl for crisp modern visibility.', 72],
    ['taillight', 'Rear LED Tail Bar & AWW Tag Bracket', 'Illuminates the cantilevered rear tail-tidy and plate mount.', 42],
  ]),
  aww_cargo_rack: entry('aww_cargo_rack', [
    ['deck', 'Perforated Steel Rear Cargo Deck', 'Provides modular tie-down slots for top boxes or delivery crates.', 82],
    ['wings', 'Side Perforated Pannier Carrier Wings', 'Supports side saddlebags or hard cases along the rear flank.', 56],
    ['fenders', 'Wrap-Around Urban Mudguards & Stays', 'Keeps road grime off the white monocoque bodywork.', 48],
  ]),

  // =========================================================================
  // 6. AV REVERSE CRUISER TRIKE
  // =========================================================================
  av_frame: entry('av_frame', [
    ['tubes', 'Hand-Bent Double-Curve Cruiser Steel Frame', 'Creates an ultra-low stretched tadpole stance with sweeping twin rails.', 395],
    ['boom', 'Forward Twin-Tube Suspension Boom', 'Transfers front double-wishbone loads back into the main cockpit.', 115],
    ['center_shock', 'Center Coil-Over Mid-Chassis Shock', 'Absorbs frame flex and smooths harsh pavement chatter.', 95],
    ['rear_caliper', 'Rear Hydraulic Disc Caliper & BB Shell', 'Houses crank bearings and provides rear wheel braking control.', 68],
  ]),
  av_front_suspension: entry('av_front_suspension', [
    ['bulkhead', 'CNC Milled Aluminum Front Bulkhead', 'Anchors all four front A-arm pivots and shock rockers rigidly.', 165],
    ['arms', 'Upper & Lower Fabricated Steel A-Arms', 'Guides independent front wheel travel with minimal camber change.', 145],
    ['pushrods', 'Bellcrank Rockers & Horizontal Coil Shocks', 'Converts vertical wheel bumps into smooth horizontal inboard damping.', 135],
    ['knuckles', 'Billet Uprights, Tie-Rods & Dual Calipers', 'Delivers responsive steering geometry and dual-wheel front braking.', 135],
  ]),
  av_front_wheel_left: entry('av_front_wheel_left', [
    ['tire', '20" Wide Street Cruiser Tire', 'Maximizes dry asphalt cornering grip on the left front wheel.', 58],
    ['rim_hub', 'Wire-Spoked Rim & Tapered Billet Hub Cap', 'Combines classic spoked strength with machined alloy hub styling.', 115],
    ['rotor', '175mm Drilled Inboard Disc Rotor', 'Provides fade-free front left braking performance.', 34],
  ]),
  av_front_wheel_right: entry('av_front_wheel_right', [
    ['tire', '20" Wide Street Cruiser Tire', 'Maximizes dry asphalt cornering grip on the right front wheel.', 58],
    ['rim_hub', 'Wire-Spoked Rim & Tapered Billet Hub Cap', 'Combines classic spoked strength with machined alloy hub styling.', 115],
    ['rotor', '175mm Drilled Inboard Disc Rotor', 'Provides fade-free front right braking performance.', 34],
  ]),
  av_rear_wheel: entry('av_rear_wheel', [
    ['hub_motor', '1500W Direct-Drive Rear Hub Motor', 'Supplies high-torque silent electric propulsion directly at the rear axle with slotted torque arms.', 440],
    ['tire', '26" Oversized BOA-G Cruiser Drive Tire', 'Provides massive rear contact patch for high-torque electric launch and cornering.', 76],
    ['rim_spokes', 'Heavy-Duty Wire-Spoked Rim & Torque Arms', 'Reinforced wire spokes and steel dropout torque arms handle peak hub thrust.', 145],
    ['cassette_rotor', '6-Speed Drive Cassette & 190mm Disc Rotor', 'Accepts secondary chain differential pedal drive alongside rear disc braking.', 68],
  ]),
  av_drivetrain: entry('av_drivetrain', [
    ['chain_diff', 'CNC Machined Chain Differential & Jackshaft', 'Steps pedal cadence across twin coaxial freewheel sprockets for clean stretched-wheelbase tension.', 165],
    ['tensioner', 'Dual-Pulley Spring Chain Tensioner', 'Maintains zero-slap chain engagement across both primary and secondary drive runs.', 54],
    ['crankset', 'Forward Cruiser Crankset & Pedals', 'Allows relaxed recumbent-style pedaling alongside rear hub electric assist.', 68],
    ['chains', 'Dual-Stage Primary & Secondary Chains', 'Couples forward cranks to the mid-frame differential and back to the 6-speed rear cassette.', 56],
  ]),
  av_seat: entry('av_seat', [
    ['pan', 'Sculpted Brushed-Aluminum Tractor Saddle', 'Delivers low-slung hot-rod cruiser styling with contoured lip support.', 115],
    ['clamp', 'Billet Mast Rail Clamp Assembly', 'Secures the aluminum saddle pan firmly to the rear seatpost mast.', 32],
  ]),
  av_bars: entry('av_bars', [
    ['bars', 'Long-Reach Swept Bullhorn Handlebars', 'Extends steering grips back to a natural laid-back rider posture.', 72],
    ['levers_grips', 'Alloy Brake Levers, Grips & Neck Stem', 'Provides clean ergonomic braking control from the swept bars.', 48],
  ]),
  av_lights: entry('av_lights', [
    ['headlamp', 'Minimalist Neck-Mounted Bullet LED Lamp', 'Tucks cleanly beneath the steering stem for focused forward light.', 48],
    ['taillight', 'Compact Rear Frame LED Tail Strip', 'Keeps the stretched rear cruiser tail visible in low light.', 24],
  ]),

  // =========================================================================
  // 7. STEALTH DUAL-A-ARM TRIKE
  // =========================================================================
  stealth_frame: entry('stealth_frame', [
    ['headstock', 'Vertical Headstock & Twin-Plate A-Arm Tower', 'Supports tall trail steering column and double-A-arm front end.', 185],
    ['backbone', 'Twin-Rail MTB Tubular Trail Backbone', 'Links headstock, triangle battery bay, and rear swingarm pivot.', 165],
    ['kickstand', 'Grounded Steel Trail Side Stand', 'Keeps the reverse trike stable on uneven off-road terrain.', 28],
  ]),
  stealth_front_suspension: entry('stealth_front_suspension', [
    ['arms', 'Long-Travel Fabricated Dual A-Arms', 'Maintains flat tire contact over rocks, roots, and off-camber turns.', 155],
    ['shocks', 'Twin Diagonal Coil-Over Front Shocks', 'Damps heavy front impacts across rough singletrack.', 125],
    ['knuckles', 'Red Anodized Billet Uprights & Tie-Rods', 'Connects ball joints to wheel hubs with agile trail steering geometry.', 115],
    ['calipers', 'Twin Front Hydraulic Disc Calipers', 'Provides synchronized left/right hydraulic stopping power.', 95],
  ]),
  stealth_front_wheel_left: entry('stealth_front_wheel_left', [
    ['tire', '24" Trail Knobby Off-Road Tire', 'Claws through mud, gravel, and loose forest dirt on the left track.', 62],
    ['rim_rotor', '24" Wire-Spoked Rim & 180mm Drilled Rotor', 'Combines compliant wire spokes with ventilated trail braking.', 125],
  ]),
  stealth_front_wheel_right: entry('stealth_front_wheel_right', [
    ['tire', '24" Trail Knobby Off-Road Tire', 'Claws through mud, gravel, and loose forest dirt on the right track.', 62],
    ['rim_rotor', '24" Wire-Spoked Rim & 180mm Drilled Rotor', 'Combines compliant wire spokes with ventilated trail braking.', 125],
  ]),
  stealth_swingarm: entry('stealth_swingarm', [
    ['arms', 'Triangulated Rear Trail Swingarm', 'Resists lateral twisting when cornering hard on three wheels.', 98],
    ['caliper', 'Rear Hydraulic Disc Caliper & Dropouts', 'Secures the 1200W motor axle and clamps the rear rotor.', 78],
  ]),
  stealth_shocks: entry('stealth_shocks', [
    ['damper', 'Central Hydraulic Coil-Over Monoshock', 'Cushions rear wheel hits from trails and curb drops.', 95],
    ['collar', 'Red Anodized Preload Adjustment Ring', 'Lets riders stiffen or soften rear sag in seconds.', 22],
  ]),
  stealth_rear_wheel: entry('stealth_rear_wheel', [
    ['motor', '1200W Brushless Trail Hub Motor', 'Drives the single rear wheel cleanly through sand and climbs.', 325],
    ['rim_tire', '24" Wire-Spoked Rim & Knobby Tire', 'Balances large-diameter rollover ability with high rear traction.', 148],
    ['cassette_rotor', '7-Speed Cassette & 180mm Disc Rotor', 'Supports human cadence assist and mechanical rear braking.', 64],
  ]),
  stealth_battery: entry('stealth_battery', [
    ['cells', '48V 17.5Ah (840Wh) Lithium Trail Pack', 'Supplies extended trail mileage in a low-profile triangle case.', 425],
    ['straps', 'Wrap-Around Cradle Bands & Weather Case', 'Holds the battery firmly inside the main frame under bumpy drops.', 48],
  ]),
  stealth_seat: entry('stealth_seat', [
    ['saddle', 'Contoured Ergonomic Trail Saddle', 'Supports comfortable seated trail pedaling with padded relief.', 46],
    ['rails', 'Twin Chromoly Saddle Rails & Clamp', 'Provides fore-aft adjustment and absorbs high-frequency trail buzz.', 24],
  ]),
  stealth_bars: entry('stealth_bars', [
    ['bars', 'Wide MTB Riser Bars & Lock-On Grips', 'Features red anodized lock-on collars and hydraulic brake levers.', 64],
    ['guide', 'Tapered Headstock Cable Guide & Cables', 'Routes dual front brake hoses cleanly down the steering tower.', 36],
  ]),
  stealth_drivetrain: entry('stealth_drivetrain', [
    ['crankset', 'Trail Alloy Crankset & Bash Guard', 'Protects chainring teeth over logs and rocks.', 54],
    ['chain_der', 'Roller Chain, Rear Derailleur & Pedals', 'Keeps pedal drive smooth across all 7 rear gears.', 68],
  ]),
  stealth_lights: entry('stealth_lights', [
    ['headlamp', 'Compact Trail LED Flood Headlamp', 'Lights wide trail edges ahead of both front tires.', 54],
    ['taillight', 'Seatpost-Mounted Rear LED Brake Lamp', 'Alerts trail riders behind in dusk or dusty conditions.', 26],
  ]),
  stealth_fenders: entry('stealth_fenders', [
    ['mudguard', 'High-Clearance Rear Knobby Mudguard', 'Blocks roost spray from reaching the rider back and saddle.', 38],
    ['stays', 'Twin Angled Steel Dropout Stays', 'Anchors the mudguard rigidly against trail vibration.', 22],
  ]),

  // =========================================================================
  // 8. HP GEKKO RECUMBENT TRIKE
  // =========================================================================
  gekko_frame: entry('gekko_frame', [
    ['spine', 'Acid-Lime Hydroformed Aluminum Cross-Frame', 'Delivers stiff yet lightweight folding tadpole chassis geometry.', 485],
    ['kingpins', 'Steered Kingpins, Stub Axles & Calipers', 'Connects the transverse crossbeam to left/right front disc brakes.', 165],
    ['stays', 'Folding Rear Triangle Stays & Decals', 'Anchors the rear 26" hub motor wheel with quick-fold hinge geometry.', 125],
  ]),
  gekko_front_wheel_left: entry('gekko_front_wheel_left', [
    ['tire', '20" Schwalbe-Style Reflective Street Tire', 'Minimizes rolling resistance with 360° reflective safety sidewalls.', 48],
    ['rim_rotor', 'Wire-Spoked Alloy Rim & 160mm Rotor', 'Provides crisp lightweight steering response and hydraulic braking.', 112],
  ]),
  gekko_front_wheel_right: entry('gekko_front_wheel_right', [
    ['tire', '20" Schwalbe-Style Reflective Street Tire', 'Minimizes rolling resistance with 360° reflective safety sidewalls.', 48],
    ['rim_rotor', 'Wire-Spoked Alloy Rim & 160mm Rotor', 'Provides crisp lightweight steering response and hydraulic braking.', 112],
  ]),
  gekko_rear_wheel: entry('gekko_rear_wheel', [
    ['motor', '750W Whisper-Quiet Rear Hub Motor', 'Assists climbs effortlessly while keeping recumbent cruising silent.', 265],
    ['rim_tire', '26" Spoked Rim & Reflective Street Tire', 'Rolls smoothly over pavement seams at touring speeds.', 125],
    ['cassette_rotor', '10-Speed Cassette & 180mm Disc Rotor', 'Offers wide touring gear range plus parking/hill braking control.', 74],
  ]),
  gekko_seat: entry('gekko_seat', [
    ['frame', 'Tubular Aluminum Folding Seat Frame', 'Folds flat for trunk transport while supporting reclined posture.', 110],
    ['mesh', 'Breathable Tensioned Mesh Backrest & Bolsters', 'Keeps rider back cool with ergonomic HP lumbar support.', 125],
    ['cushion', 'Contoured Lower Seat Pan Cushion', 'Prevents recumbent butt-slip and relieves pressure on long tours.', 55],
  ]),
  gekko_bars: entry('gekko_bars', [
    ['joysticks', 'Dual Under-Seat Side-Stick Steering Grips', 'Allows relaxed arms-at-your-side steering with zero shoulder strain.', 88],
    ['linkage', 'Cross Steering Bridge & Direct Tie-Rods', 'Translates joystick rotation directly to both front steering kingpins.', 64],
    ['levers', 'Vertical Hydraulic Brake Levers & Grips', 'Places left/right front brakes naturally under the rider fingertips.', 52],
  ]),
  gekko_drivetrain: entry('gekko_drivetrain', [
    ['boom', 'Telescoping Aluminum Crank Boom', 'Slides in/out to adjust leg reach cleanly for any rider height.', 85],
    ['crankset', 'Forward Alloy Crankset & Bash Guard', 'Transfers smooth spinning cadence from reclined pedals.', 68],
    ['chain_tubes', 'Full-Length Enclosed Chain Guide & Idler', 'Protects rider calves from grease along the long recumbent chain run.', 72],
    ['derailleur', '10-Speed Touring Rear Derailleur', 'Delivers crisp wide-range shifting across steep grades.', 48],
  ]),
  gekko_battery: entry('gekko_battery', [
    ['cells', '48V 15Ah (720Wh) Under-Spine Lithium Pack', 'Keeps center of gravity ultra-low for stable high-speed cornering.', 380],
    ['mount', 'Quick-Release Frame Cradle & Lock', 'Allows indoor charging while holding the pack tight under the spine.', 58],
  ]),
  gekko_lights: entry('gekko_lights', [
    ['headlamp', 'Crank-Boom Mounted LED Projector Lamp', 'Sits high ahead of the pedals for unobstructed night road beam.', 52],
    ['taillight', 'Headrest-Top High-Visibility Rear Lamp', 'Places red braking visibility at eye level for trailing drivers.', 32],
  ]),

  // =========================================================================
  // 9. VERGE TS HUBLESS ELECTRIC SUPERBIKE
  // =========================================================================
  verge_ts_frame: entry('verge_ts_frame', [
    ['monocoque', 'Cast Aluminum Battery Monocoque & Pack Core', 'Acts as both structural motorcycle chassis and 20.2 kWh energy enclosure.', 4200],
    ['armor', 'Hexagonal Side Armor Plates & Cooling Scoops', 'Channels airflow over inverter/battery plates while defining the silhouette.', 380],
    ['belly_tail', 'Trellis Belly Skid, Steering Neck & Tail Subframe', 'Anchors the front triple clamps, belly shield, and cantilevered tail.', 540],
    ['rearsets', 'CNC Billet Rider Rearsets & Footpegs', 'Positions rider boots cleanly for aggressive sport-naked cornering.', 180],
  ]),
  verge_ts_tank: entry('verge_ts_tank', [
    ['cowl', 'Aerodynamic Gloss-Black Upper Spine Cowl', 'Shapes rider knee grip and houses onboard fast-charge electronics.', 340],
    ['charge_port', 'CCS / Type-2 Fast-Charge Hatch & Trim', 'Enables 35-minute DC fast charging directly at public stations.', 220],
  ]),
  verge_ts_seat: entry('verge_ts_seat', [
    ['foam', 'Dual-Zone Sport Saddle Cushioning', 'Supports spirited cornering while absorbing high-speed tarmac buzz.', 165],
    ['pan_cover', 'Weatherproof Suede-Grip Cover & Subframe Pan', 'Locks flush onto the cantilevered tail for clean rider ergonomics.', 155],
  ]),
  verge_ts_swingarm: entry('verge_ts_swingarm', [
    ['beams', 'CNC-Milled Tapered Aluminum Swingarm Beams', 'Routes wide around the 200mm tire without obstructing the open wheel bore.', 560],
    ['yokes', 'Billet Stator Clamp Yokes & Pivot Shaft', 'Bolts rigidly to the stationary stator core to carry all rear axle loads.', 220],
  ]),
  verge_ts_shocks: entry('verge_ts_shocks', [
    ['damper', 'Öhlins Adjustable Rear Monoshock Damper', 'Controls compression and rebound damping under 1,000 Nm wheel torque.', 680],
    ['reservoir', 'Anodized Gold Piggyback Nitrogen Reservoir', 'Prevents thermal damping fade during sustained canyon riding.', 280],
  ]),
  verge_ts_stator: entry('verge_ts_stator', [
    ['ring', 'Structural Aluminum Stator Axle Ring', 'Carries the entire rear vehicle weight while remaining completely stationary.', 720],
    ['teeth', '36 Laminated Silicon-Steel Stator Poles', 'Focuses rotating electromagnetic flux with minimal eddy-current loss.', 640],
    ['coils', '3-Phase High-Temp Copper Windings & Terminal', 'Converts 400V inverter AC current into massive rim-radius torque.', 860],
    ['fins', '48 Passive Inner Bore Cooling Fins', 'Dumps stator heat straight into open air inside the hollow wheel center.', 230],
  ]),
  verge_ts_cables: entry('verge_ts_cables', [
    ['leads', '3-Phase High-Voltage Shielded Orange Leads', 'Delivers high-amperage inverter AC power directly to the stationary stator.', 240],
    ['glands', 'Waterproof IP67 Strain-Relief Terminal Glands', 'Seals phase connections against rain, grit, and thermal expansion.', 80],
  ]),
  verge_ts_bearing: entry('verge_ts_bearing', [
    ['races', 'Hardened Inner & Outer Slewing Bearing Races', 'Maintains an exact 0.5–1.5mm air gap between stator shoes and rotor magnets.', 640],
    ['rollers', '44 Crossed-Orientation Cylindrical Rollers', 'Handles radial weight, cornering thrust, and tipping moments in one ring.', 540],
  ]),
  verge_ts_rotor: entry('verge_ts_rotor', [
    ['carrier', 'High-Permeability Back-Iron Rotor Ring & Flange', 'Completes the outer magnetic flux loop and bolts to the slewing bearing.', 680],
    ['magnets', '48 Curved N52 Neodymium Arc Magnets', 'Generates relentless tangential electromagnetic force at rim radius.', 960],
  ]),
  verge_ts_rear_wheel: entry('verge_ts_rear_wheel', [
    ['rim', 'CNC Detachable Aluminum Outer Rim Barrel', 'Unbolts laterally from the rotor ring so tires swap without opening the motor.', 640],
    ['tire', '200/50R17 Sport Donut Pneumatic Tire', 'Delivers superbike cornering traction and absorbs pothole shock loads.', 340],
  ]),
  verge_ts_brake_disc: entry('verge_ts_brake_disc', [
    ['ring', '24-Lobe Ventilated Perimeter Brake Ring', 'Maximizes mechanical stopping leverage at the outer rim perimeter.', 340],
    ['bobbins', '12 Floating Stainless Carrier Bobbins', 'Allows thermal expansion without warping under hard track braking.', 80],
  ]),
  verge_ts_caliper: entry('verge_ts_caliper', [
    ['body', '4-Piston Radial Inner Hydraulic Caliper', 'Clamps the perimeter wavy rotor inside the open hubless cavity.', 260],
    ['hanger', 'Billet Stator-Anchored Caliper Hanger Arm', 'Transfers braking torque straight into the stationary stator axle.', 80],
  ]),
  verge_ts_fork: entry('verge_ts_fork', [
    ['uppers', 'Öhlins Gold Inverted USD Outer Tubes', 'Delivers razor-sharp superbike front-end stiffness and feedback.', 980],
    ['sliders', 'Chrome Lower Sliders, Seals & Axle Feet', 'Handles rapid suspension stroke with leading-axle radial caliper mounts.', 520],
    ['calipers', 'Dual Radial 4-Piston Front Brake Calipers', 'Provides ferocious front stopping power alongside rear regen braking.', 350],
  ]),
  verge_ts_front_wheel: entry('verge_ts_front_wheel', [
    ['rim', '17" Split-5 Cast Alloy Front Sport Wheel', 'Minimizes unsprung rotational inertia for effortless lean transitions.', 440],
    ['tire', '120/70ZR17 Sport Front Radial Tire', 'Maintains crisp turn-in grip and wet pavement channeling.', 210],
    ['rotors', 'Dual 320mm Cross-Drilled Floating Rotors', 'Dissipates extreme kinetic heat from repeated high-speed braking.', 240],
  ]),
  verge_ts_bars: entry('verge_ts_bars', [
    ['bars', 'Tapered Streetfighter Bars & Billet Risers', 'Offers wide, aggressive naked-bike leverage and rider control.', 185],
    ['dash', 'High-Brightness Cockpit TFT Instrument Pod', 'Shows live speed, SOC, riding mode, and regen level.', 195],
    ['mirrors', 'Stealth Aerodynamic Mirrors & CNC Levers', 'Provides vibration-free rear view and adjustable hydraulic lever reach.', 110],
  ]),
  verge_ts_lights: entry('verge_ts_lights', [
    ['headlight', 'Faceted Dual-Projector LED Headlight Mask', 'Carves a bright, wide beam across dark roads with signature DRL strip.', 290],
    ['taillight', '360° Circular Ring LED Taillight & Bezel', 'Frames the cantilevered tail with Verge signature glowing halo.', 120],
  ]),
  verge_ts_fenders: entry('verge_ts_fenders', [
    ['hugger', 'Swingarm-Mounted Rear Tire-Hugger Fender', 'Keeps rear tire spray off the monoshock and tail cowl.', 95],
    ['plate_mount', 'Twin-Arm Billet License Bracket & Reflector', 'Holds the rear plate cleanly behind the open hubless wheel.', 65],
    ['kickstand', 'Forged Steel Side Stand & Foot Pad', 'Anchors the bike safely upright when parked.', 50],
  ]),
};

export function getPartCatalogEntry(partId: string): PartCatalogEntry | undefined {
  return PART_CATALOG[partId];
}
