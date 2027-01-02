import * as THREE from 'three';
import {
  attachHeadlightBeam,
  createCableHarness,
  createChamferedEnclosure,
  createCoilShock,
  createCurvedTube,
  createFatWheel,
  createFenderArc,
  createHardwareFasteners,
  createHydraulicCaliper,
  createLoftedHull,
  createTubeBetween,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  registerSubgroupExplode,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import {
  createFrictionBrakePadPair,
  createGreaseFilmCollar,
  createPrecisionBallBearing,
  createSweptRotorBurnishOverlay,
} from '../modules/bearingAndTribology';
import {
  buildHublessDonutWheelAssembly,
  buildHublessFloorBatteryMesh,
  buildHublessSwingarmAndShock,
  createHublessMaterials,
} from '../modules/hublessModules';

/**
 * Smooth aerodynamic closed fuselage cross-section in the YZ plane
 * spanning exact belly `yBot` to upper deck `yTop` with half-width `halfZ`.
 */
function fuselageSectionYZ(
  yBot: number,
  yTop: number,
  halfZ: number,
  segs = 36
): Array<[number, number]> {
  const cy = (yBot + yTop) * 0.5;
  const ry = Math.max(0.015, (yTop - yBot) * 0.5);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const yPow = ca < 0 ? 0.66 : 0.86;
    const zPow = ca < 0 ? 0.74 : 0.82;
    const y = cy + Math.sign(ca) * Math.pow(Math.abs(ca), yPow) * ry;
    const z = Math.sign(sa) * Math.pow(Math.abs(sa), zPow) * halfZ;
    pts.push([y, z]);
  }
  return pts;
}

/**
 * Seamless open-top U-tub cross-section in YZ for cockpit waist continuity.
 */
function cockpitTubSectionYZ(
  yBot: number,
  ySill: number,
  halfZ: number,
  wall = 0.026,
  arcSteps = 18
): Array<[number, number]> {
  const ry = Math.max(0.05, ySill - yBot);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= arcSteps; i++) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * halfZ;
    const y = ySill - Math.pow(Math.sin(theta), 0.72) * ry;
    pts.push([y, z]);
  }
  const innerZ = Math.max(0.06, halfZ - wall);
  const innerBot = yBot + wall * 0.85;
  const innerRy = Math.max(0.04, ySill - innerBot);
  for (let i = arcSteps; i >= 0; i--) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * innerZ;
    const y = ySill - Math.pow(Math.sin(theta), 0.72) * innerRy;
    pts.push([y, z]);
  }
  return pts;
}

/**
 * Optical polycarbonate fighter-canopy dome arch seated flush on cockpit sills.
 */
function canopyDomeSectionYZ(
  ySill: number,
  yCrown: number,
  halfZ: number,
  wall = 0.011,
  arcSteps = 18
): Array<[number, number]> {
  const rise = Math.max(0.012, yCrown - ySill);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= arcSteps; i++) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * halfZ;
    const y = ySill + Math.pow(Math.sin(theta), 0.84) * rise;
    pts.push([y, z]);
  }
  const innerZ = Math.max(0.02, halfZ - wall);
  const innerRise = Math.max(0.008, rise - wall);
  for (let i = arcSteps; i >= 0; i--) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * innerZ;
    const y = ySill + Math.pow(Math.sin(theta), 0.84) * innerRise;
    pts.push([y, z]);
  }
  return pts;
}

/**
 * Generates a crisp high-contrast, 100% white-label OLED glass instrument cluster
 * CanvasTexture displaying speed, range, efficiency (Wh/mi), state-of-charge, and
 * bi-directional aero regen / power telemetry. Safely degrades in headless audits.
 */
function createVelomobileOledTexture(isDouble: boolean): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 224;
    const c = canvas.getContext('2d');
    if (!c) return null;

    // Deep obsidian OLED background with subtle radial cockpit vignette
    c.fillStyle = '#05080f';
    c.fillRect(0, 0, 512, 224);

    // Subtle matte hairline bezel frame
    c.strokeStyle = '#1e293b';
    c.lineWidth = 4;
    c.strokeRect(6, 6, 500, 212);

    // Top telemetry status bar
    c.fillStyle = '#0f172a';
    c.fillRect(10, 10, 492, 30);
    c.fillStyle = '#94a3b8';
    c.font = '600 13px system-ui, -apple-system, sans-serif';
    c.textAlign = 'left';
    c.fillText(isDouble ? 'CABIN 2P · AERO DRIVE' : 'CABIN 1P · AERO DRIVE', 22, 30);
    c.fillStyle = '#38bdf8';
    c.textAlign = 'right';
    c.fillText('HVAC 21°C · REGEN MAX', 490, 30);

    // Center hero speed readout
    c.fillStyle = '#f8fafc';
    c.font = '700 84px system-ui, -apple-system, sans-serif';
    c.textAlign = 'center';
    c.fillText('42', 256, 128);
    c.fillStyle = '#64748b';
    c.font = '600 16px system-ui, -apple-system, sans-serif';
    c.fillText('MPH', 256, 152);

    // Left panel: Range & Efficiency
    c.textAlign = 'left';
    c.fillStyle = '#64748b';
    c.font = '600 12px system-ui, -apple-system, sans-serif';
    c.fillText('EST. RANGE', 26, 74);
    c.fillStyle = '#e2e8f0';
    c.font = '700 28px system-ui, -apple-system, sans-serif';
    c.fillText(isDouble ? '210 MI' : '184 MI', 26, 104);

    c.fillStyle = '#64748b';
    c.font = '600 12px system-ui, -apple-system, sans-serif';
    c.fillText('EFFICIENCY', 26, 132);
    c.fillStyle = '#34d399';
    c.font = '700 22px system-ui, -apple-system, sans-serif';
    c.fillText('18 Wh/mi', 26, 156);

    // Right panel: Battery SOC + segmented bar
    c.textAlign = 'right';
    c.fillStyle = '#64748b';
    c.font = '600 12px system-ui, -apple-system, sans-serif';
    c.fillText('STATE OF CHARGE', 486, 74);
    c.fillStyle = '#f8fafc';
    c.font = '700 28px system-ui, -apple-system, sans-serif';
    c.fillText('86%', 486, 104);

    const cellW = 11;
    const cellGap = 4;
    const totalCells = 10;
    const barStartX = 486 - (totalCells * cellW + (totalCells - 1) * cellGap);
    for (let i = 0; i < totalCells; i++) {
      c.fillStyle = i < 9 ? (i < 7 ? '#10b981' : '#38bdf8') : '#1e293b';
      c.fillRect(barStartX + i * (cellW + cellGap), 118, cellW, 18);
    }

    c.fillStyle = '#94a3b8';
    c.font = '600 13px system-ui, -apple-system, sans-serif';
    c.fillText('400V · 28°C', 486, 156);

    // Bottom bi-directional Aero Regen / Power bar
    c.fillStyle = '#0f172a';
    c.fillRect(26, 178, 460, 14);
    // Center tick
    c.fillStyle = '#475569';
    c.fillRect(255, 174, 2, 22);
    // Active regen green segment (left of center)
    c.fillStyle = '#10b981';
    c.fillRect(164, 180, 88, 10);
    // Active aero power cyan segment (right of center)
    c.fillStyle = '#38bdf8';
    c.fillRect(260, 180, 124, 10);

    c.fillStyle = '#10b981';
    c.font = '600 11px system-ui, -apple-system, sans-serif';
    c.textAlign = 'left';
    c.fillText('◀ AERO REGEN', 26, 208);
    c.fillStyle = '#38bdf8';
    c.textAlign = 'right';
    c.fillText('DRIVE OUTPUT ▶', 486, 208);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  } catch {
    return null;
  }
}

interface LuxurySeatMaterials {
  shellCarbon: THREE.Material;
  alcantara: THREE.Material;
  bolsterLeather: THREE.Material;
  pipingAccent: THREE.Material;
}

/**
 * Ergonomic bolstered luxury bucket seat with carbon monocoque backing shell,
 * satin charcoal perforated Alcantara center cushions, contoured thigh & rib
 * side bolsters, dedicated lumbar cushion, adjustable headrest on twin chrome
 * posts, and machined billet floor slide rails.
 */
function buildBolsteredBucketSeat(
  seatG: THREE.Group,
  m: BuildContext['mat'],
  sm: LuxurySeatMaterials,
  panX: number,
  panY: number
): void {
  // Structural carbon monocoque under-shell pan + reclined backrest backing
  const panShell = createChamferedEnclosure(0.37, 0.022, 0.345, 0.018, sm.shellCarbon, {
    bevel: 0.005,
  });
  panShell.position.set(panX, panY - 0.014, 0);
  panShell.rotation.z = 0.14;
  seatG.add(panShell);

  const backShell = createChamferedEnclosure(0.024, 0.45, 0.335, 0.018, sm.shellCarbon, {
    bevel: 0.005,
  });
  backShell.position.set(panX - 0.244, panY + 0.186, 0);
  backShell.rotation.z = 0.58;
  seatG.add(backShell);

  // Contoured satin charcoal Alcantara seat cushion pan (ergonomic 2-zone pad)
  const seatPan = createChamferedEnclosure(0.335, 0.036, 0.256, 0.018, sm.alcantara, {
    bevel: 0.008,
  });
  seatPan.position.set(panX + 0.006, panY + 0.008, 0);
  seatPan.rotation.z = 0.14;
  seatG.add(seatPan);

  // Front knee-support thigh bolster roll
  const thighRoll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.275, 10),
    sm.bolsterLeather
  );
  thighRoll.rotation.x = Math.PI / 2;
  thighRoll.position.set(panX + 0.172, panY + 0.032, 0);
  seatG.add(thighRoll);

  // Reclined Alcantara backrest center insert
  const seatBack = createChamferedEnclosure(0.038, 0.415, 0.245, 0.016, sm.alcantara, {
    bevel: 0.007,
  });
  seatBack.position.set(panX - 0.222, panY + 0.198, 0);
  seatBack.rotation.z = 0.58;
  seatG.add(seatBack);

  // Dedicated ergonomic contoured lumbar support cushion across lower spine
  const lumbarPad = createChamferedEnclosure(0.044, 0.115, 0.235, 0.018, sm.bolsterLeather, {
    bevel: 0.009,
  });
  lumbarPad.position.set(panX - 0.145, panY + 0.095, 0);
  lumbarPad.rotation.z = 0.58;
  seatG.add(lumbarPad);

  // Sculpted thigh & upper rib/shoulder lateral bolsters + subtle contrast stitch piping
  [-1, 1].forEach((side) => {
    const zThigh = side * 0.146;
    const thighBolster = createChamferedEnclosure(0.325, 0.056, 0.044, 0.016, sm.bolsterLeather, {
      bevel: 0.008,
    });
    thighBolster.position.set(panX + 0.005, panY + 0.03, zThigh);
    thighBolster.rotation.z = 0.14;
    thighBolster.rotation.x = -side * 0.16;
    seatG.add(thighBolster);

    // Subtle piping seam running along inner bolster ridge
    const panPipe = new THREE.Mesh(
      new THREE.BoxGeometry(0.285, 0.005, 0.005),
      sm.pipingAccent
    );
    panPipe.position.set(panX + 0.006, panY + 0.054, side * 0.125);
    panPipe.rotation.z = 0.14;
    seatG.add(panPipe);

    // Sculpted upper torso/rib lateral bolster cradling the pilot in high-G corners
    const ribBolster = createChamferedEnclosure(0.058, 0.365, 0.046, 0.016, sm.bolsterLeather, {
      bevel: 0.008,
    });
    ribBolster.position.set(panX - 0.205, panY + 0.202, side * 0.142);
    ribBolster.rotation.z = 0.58;
    ribBolster.rotation.y = side * 0.18;
    seatG.add(ribBolster);

    const backPipe = new THREE.Mesh(
      new THREE.BoxGeometry(0.005, 0.31, 0.005),
      sm.pipingAccent
    );
    backPipe.position.set(panX - 0.18, panY + 0.214, side * 0.122);
    backPipe.rotation.z = 0.58;
    seatG.add(backPipe);
  });

  // Adjustable contoured headrest mounted on twin chrome height-adjuster slide posts
  const headRest = createChamferedEnclosure(0.056, 0.122, 0.188, 0.02, sm.bolsterLeather, {
    bevel: 0.01,
  });
  headRest.position.set(panX - 0.355, panY + 0.398, 0);
  headRest.rotation.z = 0.4;
  seatG.add(headRest);

  const headPad = createChamferedEnclosure(0.016, 0.088, 0.135, 0.008, sm.alcantara, {
    bevel: 0.004,
  });
  headPad.position.set(panX - 0.327, panY + 0.41, 0);
  headPad.rotation.z = 0.4;
  seatG.add(headPad);

  [-0.046, 0.046].forEach((pz) => {
    seatG.add(
      createTubeBetween(
        [panX - 0.305, panY + 0.33, pz],
        [panX - 0.348, panY + 0.388, pz],
        0.0055,
        m.chrome,
        8,
        false
      )
    );
  });

  // Billet outboard flank slide rails & mount stanchions clearing the 400V floor battery (z = ±0.16)
  [-0.182, 0.182].forEach((rz) => {
    const rzIn = rz > 0 ? 0.148 : -0.148;
    seatG.add(
      createTubeBetween(
        [panX + 0.12, 0.204, rz],
        [panX - 0.16, 0.204, rz],
        0.009,
        m.anodizedGunmetal,
        8,
        false
      )
    );
    seatG.add(
      createTubeBetween([panX + 0.08, 0.202, rz], [panX + 0.08, panY - 0.008, rzIn], 0.01, m.cncBillet, 8, false)
    );
    seatG.add(
      createTubeBetween([panX - 0.12, 0.202, rz], [panX - 0.12, panY + 0.012, rzIn], 0.01, m.cncBillet, 8, false)
    );
  });
}

/**
 * Adds a two-stage articulated pneumatic gas-strut canopy lift cylinder + chrome piston
 * rod + clevis end fittings inside a canopy pivot group so it rotates cleanly with the dome.
 */
function addPneumaticGasStrut(
  parent: THREE.Group,
  pAnchor: Vec3Tuple,
  pCanopy: Vec3Tuple,
  m: BuildContext['mat'],
  cylinderMat: THREE.Material
): void {
  const v0 = new THREE.Vector3(pAnchor[0], pAnchor[1], pAnchor[2]);
  const v1 = new THREE.Vector3(pCanopy[0], pCanopy[1], pCanopy[2]);
  const mid = new THREE.Vector3().lerpVectors(v0, v1, 0.56);
  // Pressurized matte-black nitrogen damper barrel (upper 56%)
  parent.add(
    createTubeBetween(
      [v0.x, v0.y, v0.z],
      [mid.x, mid.y, mid.z],
      0.0075,
      cylinderMat,
      8,
      false
    )
  );
  // Chrome telescopic piston rod (lower 44%)
  parent.add(
    createTubeBetween(
      [mid.x, mid.y, mid.z],
      [v1.x, v1.y, v1.z],
      0.004,
      m.chrome,
      8,
      false
    )
  );
  // Seal gland collar between barrel and piston rod
  const glandDir = new THREE.Vector3().subVectors(v1, v0).normalize();
  const gland = new THREE.Mesh(new THREE.CylinderGeometry(0.0086, 0.0086, 0.008, 8), m.cncBillet);
  gland.position.copy(mid);
  gland.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), glandDir);
  parent.add(gland);
}

/**
 * Model 10 — Aerodynamic Grand-Touring Single (1P) & Tandem (2P) Hubless Velomobile.
 *
 * Directly reuses shared Hubless Direct-Drive modules (`hublessModules.ts`):
 *   - Full 7-layer Hubless Direct-Drive Donut Rear Wheel (`v10_stator`..`v10_caliper`)
 *   - Shared CNC Billet Hubless Swingarm & Gold Piggyback Monoshock (`v10_swingarm`, `v10_shocks`)
 *   - Shared Finned 400V Horizontal Floor Battery Module (`v10_battery`, 20.4 kWh 1P / 24.8 kWh 2P)
 * Upgraded with motorsport aerodynamic surfacing (carbon front splitter, corner bargeboard
 * diveplanes, recessed NACA upper cooling duct with ESC heatsink, 5-strake rear Venturi
 * diffuser & Gurney-flap rear spoiler, EPDM perimeter canopy seal, razor front/rear LED
 * lightbars), crystal-clear low-glare canopy, bespoke luxury ergonomic cabin (Alcantara
 * bolstered bucket seats with lumbar & headrest, center console with dual cupholders &
 * covered storage pocket, louvered HVAC dash vent, padded armrests, ribbed floor mat &
 * aluminum dead-pedals, aircraft steering yoke + OLED instrument cluster, warm-white
 * ambient door-sill strips, pneumatic gas struts), and precision cartridge ball bearings,
 * synthetic PTFE grease collars, cutaway hubless slew-ring inspection bearing, swept rotor
 * burnish tracks, and sintered copper-bronze brake pad pairs.
 */
export function buildHublessVelomobile(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const isDouble = Boolean(ctx.twoSeaterMode);
  const stretch = isDouble ? 0.56 : 0;

  const frontAxleX = 0.66;
  const frontAxleY = 0.26;
  const frontTrackZ = 0.42;

  const cockpitRearX = -0.34 - stretch;
  const pivotX = -0.32 - stretch;
  const rearAxle: Vec3Tuple = [-0.8 - stretch, 0.34, 0];
  const tailTipX = -1.18 - stretch;

  const hm = createHublessMaterials();

  // Calm satin automotive surfacing & luxury cabin material palette (disposal-safe local instances)
  const aeroShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x262c36,
    metalness: 0.5,
    roughness: 0.28,
    clearcoat: 0.48,
    clearcoatRoughness: 0.2,
  });
  const carbonTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0x161920,
    metalness: 0.22,
    roughness: 0.44,
    clearcoat: 0.28,
    clearcoatRoughness: 0.34,
  });
  const canopyGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    metalness: 0.04,
    roughness: 0.12,
    transmission: 0.36,
    transparent: true,
    opacity: 0.38,
    clearcoat: 0.38,
    clearcoatRoughness: 0.16,
    side: THREE.DoubleSide,
  });
  const epdmSealMat = new THREE.MeshStandardMaterial({
    color: 0x111317,
    metalness: 0.02,
    roughness: 0.9,
  });
  const alcantaraMat = new THREE.MeshStandardMaterial({
    color: 0x20242c,
    metalness: 0.04,
    roughness: 0.84,
  });
  const bolsterLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x171a21,
    metalness: 0.05,
    roughness: 0.68,
  });
  const satinStitchAccentMat = new THREE.MeshStandardMaterial({
    color: 0xc26d2d,
    metalness: 0.16,
    roughness: 0.54,
  });
  const carpetRibMat = new THREE.MeshStandardMaterial({
    color: 0x14171d,
    metalness: 0.02,
    roughness: 0.94,
  });
  const ambientSillMat = new THREE.MeshStandardMaterial({
    color: 0xfff3dc,
    emissive: 0xffd79a,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });

  // ===========================================================================
  // 1. MONOCOQUE CARBON-ALLOY FLOOR KEEL, ROLL HOOP(S), DOUBLE-WISHBONES & BEARINGS
  // ===========================================================================
  const chassisG = new THREE.Group();

  const keelLen = 1.32 + stretch;
  const keelCenterX = 0.24 - stretch * 0.5;
  // Inset keel strictly inside cockpitTub bottom curve (yBot 0.160..0.184) so zero flat slab pokes below belly
  const floorKeel = createChamferedEnclosure(keelLen, 0.032, 0.34, 0.018, m.anodizedGunmetal, {
    seamMat: m.matteBlack,
    boltMat: m.cncBillet,
    bevel: 0.006,
  });
  floorKeel.position.set(keelCenterX, 0.182, 0);
  chassisG.add(floorKeel);

  // Twin longitudinal alloy perimeter box-rails tucked inside monocoque wall (z = ±0.175)
  [-0.175, 0.175].forEach((z) => {
    chassisG.add(createTubeBetween([0.86, 0.196, z * 0.72], [0.46, 0.205, z], 0.015, m.frameBlack, 10, false));
    chassisG.add(createTubeBetween([0.46, 0.205, z], [pivotX - 0.04, 0.215, z * 0.78], 0.015, m.frameBlack, 10, false));
  });

  // Structural rear swingarm pivot towers, precision pivot bearings & upper monoshock bulkhead
  const rearBulkhead = createChamferedEnclosure(0.11, 0.36, 0.295, 0.014, m.anodizedGunmetal, {
    bevel: 0.005,
  });
  rearBulkhead.position.set(pivotX + 0.02, 0.36, 0);
  chassisG.add(rearBulkhead);
  [-1, 1].forEach((side) => {
    const z = side * 0.138;
    const pivBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.026, 14), m.cncBillet);
    pivBoss.rotation.x = Math.PI / 2;
    pivBoss.position.set(pivotX, 0.34, z);
    chassisG.add(pivBoss);

    // Precision 2RS swingarm pivot cartridge bearing mounted cleanly outboard of swingarm arm face (±0.1615 -> ±0.168)
    const swingBearing = createPrecisionBallBearing({
      outerR: 0.033,
      innerR: 0.018,
      width: 0.009,
      sealColor: 0xd95f18,
      showGrease: true,
      greaseColor: 0xc88b2e,
      showCutawayBalls: true,
      name: side < 0 ? 'v10_swingarm_pivot_bearing_l' : 'v10_swingarm_pivot_bearing_r',
    });
    swingBearing.position.set(pivotX, 0.34, side * 0.168);
    if (side < 0) swingBearing.rotation.y = Math.PI; // Cutaway faces outward on both left & right sides
    chassisG.add(swingBearing);

    // Waterproof PTFE marine grease collar along inner swingarm pivot shaft (inboard of pivBoss at ±0.125)
    const pivGrease = createGreaseFilmCollar({
      radius: 0.0245,
      width: 0.016,
      color: 0x2b74b8,
      name: side < 0 ? 'v10_swingarm_pivot_grease_l' : 'v10_swingarm_pivot_grease_r',
    });
    pivGrease.position.set(pivotX, 0.34, side * 0.114);
    chassisG.add(pivGrease);
  });

  const shockTopX = pivotX - 0.11;
  chassisG.add(createTubeBetween([pivotX + 0.02, 0.54, -0.11], [shockTopX, 0.58, 0], 0.014, m.anodizedGunmetal, 8, false));
  chassisG.add(createTubeBetween([pivotX + 0.02, 0.54, 0.11], [shockTopX, 0.58, 0], 0.014, m.anodizedGunmetal, 8, false));
  const shockUpperClevis = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.044, 0.068), m.anodizedGunmetal);
  shockUpperClevis.position.set(shockTopX, 0.58, 0);
  chassisG.add(shockUpperClevis);

  // Pilot safety roll-hoop arch (plus passenger hoop in 2P) sized to clear raised canopies (>=40mm helmet headroom)
  const hoopXs = isDouble ? [-0.28, cockpitRearX + 0.04] : [cockpitRearX + 0.06];
  hoopXs.forEach((hx, idx) => {
    const topY = isDouble && idx === 1 ? 0.995 : isDouble ? 0.945 : 0.935;
    [-1, 1].forEach((side) => {
      chassisG.add(
        createTubeBetween([hx + 0.02, 0.215, side * 0.17], [hx, topY - 0.14, side * 0.14], 0.014, m.frameBlack, 8, false)
      );
    });
    chassisG.add(
      createCurvedTube(
        [
          [hx, topY - 0.14, -0.14],
          [hx - 0.02, topY - 0.025, -0.09],
          [hx - 0.026, topY, 0],
          [hx - 0.02, topY - 0.025, 0.09],
          [hx, topY - 0.14, 0.14],
        ],
        0.014,
        m.anodizedGunmetal,
        18,
        10
      )
    );
  });

  // Forward billet foot-rest crossbar & brushed aluminum dead-pedal heel-rests (aligns with Rider Fit IK!)
  chassisG.add(createTubeBetween([0.62, 0.26, -0.16], [0.62, 0.26, 0.16], 0.013, m.cncBillet, 10, false));
  [-0.14, 0.14].forEach((z) => {
    const deadPedal = createChamferedEnclosure(0.088, 0.012, 0.084, 0.008, m.cncBillet, {
      bevel: 0.003,
    });
    deadPedal.position.set(0.615, 0.268, z);
    deadPedal.rotation.z = -0.35;
    chassisG.add(deadPedal);

    // Anti-slip rubber friction grip strips across aluminum dead-pedal face
    [-0.022, 0, 0.022].forEach((dx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.004, 0.068), epdmSealMat);
      strip.position.set(0.615 + dx * 0.94, 0.276 - dx * 0.34, z);
      strip.rotation.z = -0.35;
      chassisG.add(strip);
    });

    chassisG.add(createTubeBetween([0.62, 0.26, z], [0.62, 0.195, z], 0.01, m.frameBlack, 8, false));
  });

  // Independent Front Double-Wishbone Suspension, Steering Tie-Rods, Kingpin Bearings & Gold Coilovers
  const frontBulkhead = createChamferedEnclosure(0.12, 0.25, 0.34, 0.014, m.anodizedGunmetal, {
    bevel: 0.006,
  });
  frontBulkhead.position.set(frontAxleX, 0.295, 0);
  chassisG.add(frontBulkhead);

  // Steering rack tube bridging forward bulkhead + animated Ackermann tie-rods
  const steerRackMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.31, 10),
    m.cncBillet
  );
  steerRackMesh.rotation.x = Math.PI / 2;
  steerRackMesh.position.set(frontAxleX - 0.055, 0.25, 0);
  chassisG.add(steerRackMesh);

  // Under-floor steering column linking USS cockpit shaft (x=0.08) to front rack pinion
  chassisG.add(
    createTubeBetween([0.08, 0.215, 0], [frontAxleX - 0.055, 0.25, 0], 0.009, m.anodizedGunmetal, 8, false)
  );

  const v10TieRods: Array<{
    mesh: THREE.Mesh;
    side: 1 | -1;
    kpWorld: Vec3Tuple;
    armLocal: Vec3Tuple;
    rackAnchorZ: number;
  }> = [];

  [-1, 1].forEach((side) => {
    const s = side as 1 | -1;
    const kpZ = s * (frontTrackZ - 0.058);
    // Upper & lower triangulated billet A-arms
    chassisG.add(createTubeBetween([frontAxleX + 0.09, 0.345, s * 0.155], [frontAxleX, 0.335, kpZ], 0.011, m.frameBlack, 8, false));
    chassisG.add(createTubeBetween([frontAxleX - 0.09, 0.345, s * 0.155], [frontAxleX, 0.335, kpZ], 0.011, m.frameBlack, 8, false));
    chassisG.add(createTubeBetween([frontAxleX + 0.1, 0.2, s * 0.155], [frontAxleX, 0.205, kpZ], 0.012, m.frameBlack, 8, false));
    chassisG.add(createTubeBetween([frontAxleX - 0.1, 0.2, s * 0.155], [frontAxleX, 0.205, kpZ], 0.012, m.frameBlack, 8, false));

    // Dynamic Ackermann steering tie-rod updated live in addLinkageCallback
    const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 1, 8), m.cncBillet);
    chassisG.add(rodMesh);
    v10TieRods.push({
      mesh: rodMesh,
      side: s,
      kpWorld: [frontAxleX, frontAxleY, kpZ],
      armLocal: [-0.04, -0.01, 0],
      rackAnchorZ: s * 0.148,
    });

    // Fixed kingpin bearing post + upper & lower precision kingpin cartridge bearings + grease collar
    chassisG.add(createTubeBetween([frontAxleX, 0.345, kpZ], [frontAxleX, 0.195, kpZ], 0.013, m.cncBillet, 10, false));

    [0.312, 0.228].forEach((ky, kIdx) => {
      const kpBearing = createPrecisionBallBearing({
        outerR: 0.02,
        innerR: 0.0132,
        width: 0.008,
        sealColor: 0x1a1f26,
        showGrease: true,
        greaseColor: 0xc88b2e,
        name: `v10_kingpin_bearing_${s < 0 ? 'l' : 'r'}_${kIdx === 0 ? 'upper' : 'lower'}`,
      });
      kpBearing.rotation.x = Math.PI / 2;
      kpBearing.position.set(frontAxleX, ky, kpZ);
      chassisG.add(kpBearing);
    });

    const kpGrease = createGreaseFilmCollar({
      radius: 0.0134,
      width: 0.016,
      color: 0xc88b2e,
      name: `v10_kingpin_grease_${s < 0 ? 'l' : 'r'}`,
    });
    kpGrease.rotation.x = Math.PI / 2;
    kpGrease.position.set(frontAxleX, 0.27, kpZ);
    chassisG.add(kpGrease);

    // Anodized gold inclined front suspension coilover shock
    chassisG.add(
      createCoilShock(
        [frontAxleX, 0.42, s * 0.152],
        [frontAxleX, 0.24, s * 0.33],
        hm.anodizedGold,
        m,
        false
      )
    );
  });

  // Kinematic update keeping tie-rods & rack pinned to rotating wheel knuckles
  const v10Up = new THREE.Vector3(0, 1, 0);
  const v10P0 = new THREE.Vector3();
  const v10P1 = new THREE.Vector3();
  const v10Dir = new THREE.Vector3();
  const updateV10Steering = (steerRad: number) => {
    steerRackMesh.position.z = Math.sin(steerRad) * 0.042;
    for (const r of v10TieRods) {
      const ca = Math.cos(steerRad);
      const sa = Math.sin(steerRad);
      const rx = r.armLocal[0] * ca + r.armLocal[2] * sa;
      const rz = -r.armLocal[0] * sa + r.armLocal[2] * ca;
      v10P0.set(frontAxleX - 0.055, 0.25, r.rackAnchorZ + steerRackMesh.position.z);
      v10P1.set(r.kpWorld[0] + rx, r.kpWorld[1] + r.armLocal[1], r.kpWorld[2] + rz);
      v10Dir.subVectors(v10P1, v10P0);
      r.mesh.position.copy(v10P0).add(v10P1).multiplyScalar(0.5);
      r.mesh.scale.set(1, Math.max(0.01, v10Dir.length()), 1);
      r.mesh.quaternion.setFromUnitVectors(v10Up, v10Dir.normalize());
    }
  };
  updateV10Steering(0);
  ctx.addLinkageCallback?.(updateV10Steering);

  // Continuous clamped hydraulic brake hoses: USS master cylinder -> front bulkhead -> aft of lower A-arm & rotor sweep -> front caliper banjos
  [-1, 1].forEach((side) => {
    const s = side as 1 | -1;
    chassisG.add(
      createCableHarness(
        [
          [0.08, 0.23, s * 0.15],
          [0.34, 0.212, s * 0.158],
          [frontAxleX - 0.105, 0.215, s * 0.158],
          [frontAxleX - 0.115, 0.255, s * 0.248],
          [frontAxleX - 0.098, frontAxleY + 0.058, s * 0.315],
          [frontAxleX - 0.056, frontAxleY + 0.054, s * (frontTrackZ - 0.072)],
        ],
        0.0032,
        m.matteBlack,
        [
          [0.34, 0.212, s * 0.158],
          [frontAxleX - 0.115, 0.255, s * 0.248],
        ],
        m.cncBillet
      )
    );
  });
  // Continuous clamped rear hydraulic brake line along left floor keel -> swingarm -> hubless caliper banjo
  chassisG.add(
    createCableHarness(
      [
        [0.08, 0.23, -0.15],
        [-0.12 - stretch * 0.5, 0.212, -0.156],
        [pivotX, 0.34, -0.132],
        [(pivotX + rearAxle[0]) * 0.5, 0.342, -0.126],
        [rearAxle[0] - 0.209, rearAxle[1] + 0.055, -0.082],
      ],
      0.0034,
      m.matteBlack,
      [
        [-0.12 - stretch * 0.5, 0.212, -0.156],
        [(pivotX + rearAxle[0]) * 0.5, 0.342, -0.126],
      ],
      m.cncBillet
    )
  );

  registerLabelAnchor(ctx, {
    id: 'v10_chassis_keel',
    partId: 'v10_frame',
    label: isDouble ? '2P Tandem Carbon-Alloy Keel & A-Arms' : 'Monocoque Floor Keel & Dual A-Arms',
    detail: 'Low-CG keel with double-wishbones, 2RS kingpin & swingarm pivot bearings, and coilovers.',
    category: 'Chassis',
    targetObject: chassisG,
    localOffset: [0.66, 0.32, 0.24],
    leaderDir: [0.5, 0.4, 0.8],
  });

  ctx.registerPart(
    'v10_frame',
    isDouble
      ? 'Tandem 2P Velomobile Keel & Double-Wishbone Chassis'
      : 'Carbon-Alloy Velomobile Keel & A-Arms',
    'Chassis',
    isDouble
      ? 'Elongated 2P tandem structural floor keel with twin safety roll hoops, sealed 2RS kingpin & swingarm pivot bearings, independent front double-wishbones, tie-rods, and gold coilovers.'
      : 'Low center-of-gravity structural floor keel with rear shock bulkhead, roll hoop, sealed 2RS kingpin & swingarm pivot bearings, independent front double-wishbones, and gold coilovers.',
    chassisG,
    [0, -0.1, 0],
    {
      v10_body_shell: { maxSocketOverlap: 0.04, alignmentTolerance: 0.08, slideAxis: [0, 1, 0] },
      v10_battery: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      v10_seat: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      v10_swingarm: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      v10_bars: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      v10_front_wheel_l: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, -1] },
      v10_front_wheel_r: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // ===========================================================================
  // 2. AERODYNAMIC MONOCOQUE BODY SHELL, MOTORSPORT AERO & LUXURY CABIN (`v10_body_shell`)
  // ===========================================================================
  const shellG = new THREE.Group();

  // A) Calm satin 36-seg teardrop shark-nose aero hood (x = 1.22 -> 0.42)
  const noseStations: Array<[number, number, number, number]> = [
    [1.22, 0.302, 0.348, 0.054],
    [1.16, 0.258, 0.402, 0.118],
    [1.06, 0.215, 0.452, 0.162],
    [0.94, 0.186, 0.492, 0.186],
    [0.82, 0.172, 0.522, 0.172],
    [0.7, 0.166, 0.546, 0.162],
    [0.58, 0.162, 0.568, 0.178],
    [0.48, 0.162, 0.582, 0.25],
    [0.42, 0.162, 0.59, 0.27],
  ];
  const noseLoft = createLoftedHull(
    noseStations.map(([x, yBot, yTop, halfZ]) => ({
      x,
      points: fuselageSectionYZ(yBot, yTop, halfZ, 36),
    })),
    true,
    aeroShellMat
  );
  shellG.add(noseLoft);

  // Dark carbon wishbone pocket boots framing suspension arm roots cleanly on both nose flanks
  [-1, 1].forEach((side) => {
    const pocket = createChamferedEnclosure(0.24, 0.19, 0.022, 0.014, carbonTrimMat, { bevel: 0.005 });
    pocket.position.set(frontAxleX, 0.285, side * 0.162);
    shellG.add(pocket);
  });

  // Sculpted Motorsport Carbon Front Splitter Wing + Billet Tie-Rods + Corner Bargeboard Diveplanes
  // Kept strictly forward of x = 0.96 so full ±28° steered front wheels & fenders have >=40 mm clearance
  const splitterShape = new THREE.Shape();
  splitterShape.moveTo(0.955, -0.182);
  splitterShape.lineTo(1.135, -0.205);
  splitterShape.quadraticCurveTo(1.205, -0.115, 1.205, 0);
  splitterShape.quadraticCurveTo(1.205, 0.115, 1.135, 0.205);
  splitterShape.lineTo(0.955, 0.182);
  splitterShape.closePath();
  const splitterGeo = new THREE.ExtrudeGeometry(splitterShape, {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 10,
  });
  splitterGeo.rotateX(Math.PI / 2);
  const frontSplitter = new THREE.Mesh(splitterGeo, carbonTrimMat);
  frontSplitter.position.set(0, 0.214, 0);
  frontSplitter.rotation.z = 0.075;
  frontSplitter.castShadow = true;
  frontSplitter.receiveShadow = true;
  shellG.add(frontSplitter);

  // Subtle motorsport satin-copper leading-edge splitter pinstripe + twin CNC tie-rod struts + corner diveplanes
  [-1, 1].forEach((side) => {
    shellG.add(
      createTubeBetween(
        [1.145, 0.228, side * 0.115],
        [1.115, 0.278, side * 0.098],
        0.0036,
        m.cncBillet,
        6,
        false
      )
    );

    // Corner bargeboard diveplane wing & outer vertical aero endplate channeling airflow around front suspension
    const diveplane = createChamferedEnclosure(0.115, 0.009, 0.056, 0.006, carbonTrimMat, {
      bevel: 0.002,
    });
    diveplane.position.set(1.035, 0.268, side * 0.172);
    diveplane.rotation.y = side * -0.26;
    diveplane.rotation.z = 0.22;
    diveplane.rotation.x = side * 0.12;
    shellG.add(diveplane);

    const endplate = createChamferedEnclosure(0.145, 0.058, 0.007, 0.005, carbonTrimMat, {
      bevel: 0.002,
    });
    endplate.position.set(1.04, 0.244, side * 0.198);
    endplate.rotation.y = side * -0.14;
    shellG.add(endplate);
  });

  // Lower nose intake grille louvers feeding front ESC & brake cooling ducts
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.007, 0.145 - i * 0.018), carbonTrimMat);
    slat.position.set(1.175 - i * 0.018, 0.268 + i * 0.012, 0);
    shellG.add(slat);
  }

  // Recessed NACA Aero Cooling Duct on Upper Nosecone feeding cockpit HVAC plenum & ESC heatsink
  const nacaG = new THREE.Group();
  nacaG.position.set(0.76, 0.538, 0);
  nacaG.rotation.z = -0.235;
  shellG.add(nacaG);

  // Diverging carbon NACA perimeter shroud lip (stands cleanly proud of hood curvature -> zero Z-fighting)
  const nacaRimShape = new THREE.Shape();
  nacaRimShape.moveTo(0.095, -0.022);
  nacaRimShape.lineTo(-0.088, -0.068);
  nacaRimShape.lineTo(-0.088, 0.068);
  nacaRimShape.lineTo(0.095, 0.022);
  nacaRimShape.closePath();
  const nacaHole = new THREE.Path();
  nacaHole.moveTo(0.072, -0.014);
  nacaHole.lineTo(-0.074, -0.052);
  nacaHole.lineTo(-0.074, 0.052);
  nacaHole.lineTo(0.072, 0.014);
  nacaHole.closePath();
  nacaRimShape.holes.push(nacaHole);
  const nacaRimGeo = new THREE.ExtrudeGeometry(nacaRimShape, {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
  });
  nacaRimGeo.rotateX(Math.PI / 2);
  const nacaRim = new THREE.Mesh(nacaRimGeo, carbonTrimMat);
  nacaRim.position.y = 0.006;
  nacaG.add(nacaRim);

  // Dark internal diverging intake throat ramp + twin flow vanes + visible CNC aluminum ESC heatsink fins
  const nacaFloor = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.004, 0.104), epdmSealMat);
  nacaFloor.position.set(-0.004, -0.003, 0);
  nacaFloor.rotation.z = 0.08;
  nacaG.add(nacaFloor);
  [-0.022, 0.022].forEach((vz) => {
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.009, 0.003), carbonTrimMat);
    vane.position.set(-0.018, 0.001, vz);
    nacaG.add(vane);
  });
  for (let i = -3; i <= 3; i++) {
    const escFin = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.008, 0.0025), m.cncBillet);
    escFin.position.set(-0.058, 0.001, i * 0.011);
    nacaG.add(escFin);
  }

  // B) Seamless U-channel open-cockpit monocoque waist (scales cleanly for 1P vs 2P Tandem!)
  const tubStations: Array<[number, number, number, number]> = isDouble
    ? [
        [0.44, 0.162, 0.582, 0.268],
        [0.28, 0.16, 0.556, 0.282],
        [0.08, 0.16, 0.544, 0.288],
        [-0.12, 0.162, 0.548, 0.288],
        [-0.3, 0.164, 0.562, 0.286],
        [-0.5, 0.166, 0.576, 0.282],
        [-0.7, 0.172, 0.594, 0.272],
        [cockpitRearX, 0.184, 0.635, 0.254],
      ]
    : [
        [0.44, 0.162, 0.582, 0.268],
        [0.28, 0.16, 0.554, 0.282],
        [0.12, 0.16, 0.544, 0.288],
        [-0.04, 0.162, 0.544, 0.288],
        [-0.2, 0.168, 0.568, 0.276],
        [cockpitRearX, 0.184, 0.625, 0.254],
      ];
  const cockpitTub = createLoftedHull(
    tubStations.map(([x, yBot, ySill, halfZ]) => ({
      x,
      points: cockpitTubSectionYZ(yBot, ySill, halfZ, 0.026, 18),
    })),
    true,
    aeroShellMat
  );
  shellG.add(cockpitTub);

  // Continuous Matte-Dark EPDM Perimeter Canopy Seal Gasket framing cockpit sill (proud +4mm -> 0 Z-fighting)
  [-1, 1].forEach((side) => {
    const sillPts: Vec3Tuple[] = tubStations.map(([x, , ySill, halfZ]) => [
      x,
      ySill + 0.004,
      side * (halfZ - 0.013),
    ]);
    shellG.add(createCurvedTube(sillPts, 0.006, epdmSealMat, isDouble ? 24 : 18, 8));
  });
  // Transverse forward cowl & rear bulkhead EPDM seal gaskets
  shellG.add(createTubeBetween([0.438, 0.586, -0.252], [0.438, 0.586, 0.252], 0.006, epdmSealMat, 8, false));
  const rearSillY = isDouble ? 0.639 : 0.629;
  shellG.add(
    createTubeBetween([cockpitRearX + 0.004, rearSillY, -0.238], [cockpitRearX + 0.004, rearSillY, 0.238], 0.006, epdmSealMat, 8, false)
  );

  // ===========================================================================
  // LUXURY ERGONOMIC INTERIOR: RIBBED FOOTWELL CARPET, CENTER CONSOLE, ARMRESTS,
  // LOUVERED HVAC DASH VENT & WARM-WHITE AMBIENT DOOR-SILL ACCENT STRIPS
  // ===========================================================================
  // Ribbed dark carpet floor mat spanning cockpit & pilot footwell
  const carpetLen = 0.84 + stretch;
  const carpetCenterX = 0.11 - stretch * 0.5;
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(carpetLen, 0.01, 0.41),
    carpetRibMat
  );
  carpet.position.set(carpetCenterX, 0.199, 0);
  shellG.add(carpet);

  // Raised acoustic carpet tread ribs inside forward pilot footwell (clear of frontBulkhead x=0.60, z=±0.17)
  for (let i = 0; i < 6; i++) {
    const rx = 0.525 + i * 0.013;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.004, 0.312), epdmSealMat);
    rib.position.set(rx, 0.206, 0);
    shellG.add(rib);
  }

  // Sleek Raised Center Console / Tunnel Spine ahead of pilot seat pan (x = 0.21..0.44, z = ±0.048, clears legs!)
  const consoleX = isDouble ? 0.335 : 0.315;
  const consoleBase = createChamferedEnclosure(0.245, 0.064, 0.096, 0.014, bolsterLeatherMat, {
    bevel: 0.006,
  });
  consoleBase.position.set(consoleX, 0.314, 0);
  shellG.add(consoleBase);

  // Satin-carbon center console deck plate
  const consoleDeck = createChamferedEnclosure(0.228, 0.006, 0.084, 0.01, carbonTrimMat, {
    bevel: 0.002,
  });
  consoleDeck.position.set(consoleX, 0.349, 0);
  shellG.add(consoleDeck);

  // Recessed Dual Cup / Bottle Holder Rings with brushed CNC aluminum bezels
  [consoleX - 0.068, consoleX + 0.006].forEach((cx) => {
    const cupWell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.029, 0.026, 0.012, 14),
      epdmSealMat
    );
    cupWell.position.set(cx, 0.348, 0);
    shellG.add(cupWell);

    const cupBezel = new THREE.Mesh(
      new THREE.TorusGeometry(0.031, 0.0028, 6, 16),
      m.cncBillet
    );
    cupBezel.rotation.x = Math.PI / 2;
    cupBezel.position.set(cx, 0.354, 0);
    shellG.add(cupBezel);
  });

  // Covered Glove / Smartphone Storage Pocket with flush magnetic Nappa lid & satin chrome pull tab
  const gloveLid = createChamferedEnclosure(0.072, 0.011, 0.074, 0.008, alcantaraMat, {
    bevel: 0.003,
  });
  gloveLid.position.set(consoleX + 0.078, 0.356, 0);
  shellG.add(gloveLid);
  const gloveLatch = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.004, 0.028), m.cncBillet);
  gloveLatch.position.set(consoleX + 0.044, 0.362, 0);
  shellG.add(gloveLatch);

  // Secondary 2P Rear Passenger Center Console Cupholder & Phone Cubby (between pilot backrest & stoker knees)
  if (isDouble) {
    const pConsole = createChamferedEnclosure(0.14, 0.056, 0.088, 0.012, bolsterLeatherMat, {
      bevel: 0.005,
    });
    pConsole.position.set(-0.29, 0.31, 0);
    shellG.add(pConsole);
    const pCupWell = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.025, 0.01, 12), epdmSealMat);
    pCupWell.position.set(-0.31, 0.339, 0);
    shellG.add(pCupWell);
    const pCupRing = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0025, 6, 14), m.cncBillet);
    pCupRing.rotation.x = Math.PI / 2;
    pCupRing.position.set(-0.31, 0.344, 0);
    shellG.add(pCupRing);
  }

  // Forward Louvered HVAC Fresh-Air Dash Vent beneath front cowl fed by upper nose NACA duct
  const hvacHousing = createChamferedEnclosure(0.028, 0.038, 0.215, 0.008, carbonTrimMat, {
    bevel: 0.003,
  });
  hvacHousing.position.set(0.415, 0.514, 0);
  hvacHousing.rotation.z = -0.18;
  shellG.add(hvacHousing);

  const hvacBezel = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.028, 0.198), epdmSealMat);
  hvacBezel.position.set(0.401, 0.512, 0);
  hvacBezel.rotation.z = -0.18;
  shellG.add(hvacBezel);

  // 4 horizontal directional anodized HVAC louver blades
  [-0.009, -0.003, 0.003, 0.009].forEach((ly) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0022, 0.186), m.cncBillet);
    blade.position.set(0.398, 0.512 + ly, 0);
    blade.rotation.z = -0.18;
    shellG.add(blade);
  });

  // Sculpted Side Padded Armrests + Subtle Warm-White Interior Door-Sill Ambient Accent Strips
  const armLen = isDouble ? 0.94 : 0.44;
  const armCenterX = isDouble ? -0.21 : 0.02;
  [-1, 1].forEach((side) => {
    const armPad = createChamferedEnclosure(armLen, 0.036, 0.032, 0.012, bolsterLeatherMat, {
      bevel: 0.006,
    });
    armPad.position.set(armCenterX, 0.445, side * 0.238);
    shellG.add(armPad);

    const armStitch = new THREE.Mesh(
      new THREE.BoxGeometry(armLen - 0.04, 0.004, 0.004),
      satinStitchAccentMat
    );
    armStitch.position.set(armCenterX, 0.464, side * 0.226);
    shellG.add(armStitch);

    // Subtle warm-white architectural ambient LED sill strip recessed along inner cockpit flank
    const sillChannel = new THREE.Mesh(
      new THREE.BoxGeometry(armLen - 0.06, 0.011, 0.008),
      carbonTrimMat
    );
    sillChannel.position.set(armCenterX, 0.495, side * 0.252);
    shellG.add(sillChannel);

    const ambientStrip = new THREE.Mesh(
      new THREE.BoxGeometry(armLen - 0.075, 0.0045, 0.004),
      ambientSillMat
    );
    ambientStrip.position.set(armCenterX, 0.495, side * 0.246);
    shellG.add(ambientStrip);
  });

  // C) Smooth 36-seg teardrop rear aero tail arching cleanly over the 0.34m Hubless Donut Wheel!
  const tailStartX = cockpitRearX + 0.02;
  const rearDeckTop = isDouble ? 0.905 : 0.865;
  const tailStations: Array<[number, number, number, number]> = [
    [tailStartX, 0.195, rearDeckTop, 0.252],
    [tailStartX - 0.12, 0.38, rearDeckTop - 0.008, 0.224],
    [tailStartX - 0.24, 0.61, rearDeckTop - 0.022, 0.19],
    [tailStartX - 0.36, 0.705, rearDeckTop - 0.04, 0.158],
    [tailStartX - 0.52, 0.712, rearDeckTop - 0.062, 0.126],
    [tailStartX - 0.68, 0.715, rearDeckTop - 0.085, 0.092],
    [tailTipX, 0.718, rearDeckTop - 0.11, 0.058],
  ];
  const tailLoft = createLoftedHull(
    tailStations.map(([x, yBot, yTop, halfZ]) => ({
      x,
      points: fuselageSectionYZ(yBot, yTop, halfZ, 36),
    })),
    true,
    aeroShellMat
  );
  shellG.add(tailLoft);

  // Inner rear wheel-well carbon splash liner arching over the 200mm rear donut tire
  shellG.add(
    createFenderArc(
      rearAxle[0],
      rearAxle[1],
      0.362,
      0.256,
      Math.PI * 0.06,
      Math.PI * 0.82,
      carbonTrimMat,
      0.009
    )
  );

  // Sculpted Rear Underbody Carbon Venturi Diffuser Floor + 5 Tapered Vertical Strakes
  const diffuserFloor = createChamferedEnclosure(0.24, 0.008, 0.168, 0.006, carbonTrimMat, {
    bevel: 0.002,
  });
  diffuserFloor.position.set(tailTipX + 0.135, 0.708, 0);
  diffuserFloor.rotation.z = -0.05;
  shellG.add(diffuserFloor);

  [-0.072, -0.036, 0, 0.036, 0.072].forEach((dz) => {
    const finLen = Math.abs(dz) > 0.05 ? 0.175 : 0.22;
    const strake = new THREE.Mesh(new THREE.BoxGeometry(finLen, 0.03, 0.0055), carbonTrimMat);
    strake.position.set(tailTipX + 0.125, 0.696, dz);
    strake.rotation.z = -0.06;
    shellG.add(strake);
  });

  // Subtle Carbon Gurney-Flap Rear Deck Aero Lip Spoiler across Boat-Tail Trailing Edge
  const gurneyY = rearDeckTop - 0.1;
  const gurneyLip = createChamferedEnclosure(0.022, 0.015, 0.134, 0.004, carbonTrimMat, {
    bevel: 0.002,
  });
  gurneyLip.position.set(tailTipX + 0.024, gurneyY, 0);
  gurneyLip.rotation.z = 0.36;
  shellG.add(gurneyLip);
  [-0.066, 0.066].forEach((ez) => {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.005), carbonTrimMat);
    tab.position.set(tailTipX + 0.028, gurneyY - 0.002, ez);
    shellG.add(tab);
  });

  // Articulated Hinged Rear Tail Aero Trunk Hatch (`v10_trunk_lid`, opens 62°!)
  const trunkPivot = new THREE.Group();
  trunkPivot.position.set(tailStartX - 0.18, rearDeckTop - 0.014, 0);
  shellG.add(trunkPivot);
  const trunkLid = createChamferedEnclosure(0.28, 0.014, 0.19, 0.014, carbonTrimMat, { bevel: 0.004 });
  trunkLid.position.set(-0.15, -0.014, 0);
  trunkLid.rotation.z = 0.095;
  trunkPivot.add(trunkLid);
  const trunkTab = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.006, 0.055), satinStitchAccentMat);
  trunkTab.position.set(-0.27, -0.018, 0);
  trunkPivot.add(trunkTab);

  registerCompartmentSubgroup(ctx, {
    id: 'v10_trunk_lid',
    partId: 'v10_body_shell',
    label: 'Rear Aero Trunk',
    group: trunkPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 62,
    motionType: 'hinge',
  });

  // Sweeping restrained copper-orange flank signature beltline, lower carbon rocker blades & aero wing mirrors
  const mirrorShape = new THREE.Shape();
  mirrorShape.moveTo(-0.048, -0.016);
  mirrorShape.lineTo(0.044, -0.02);
  mirrorShape.lineTo(0.05, 0.018);
  mirrorShape.lineTo(-0.036, 0.022);
  mirrorShape.closePath();
  const mirrorGeo = new THREE.ExtrudeGeometry(mirrorShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  mirrorGeo.translate(0, 0, -0.007);
  mirrorGeo.rotateY(Math.PI / 2);

  const flankBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-1, 1].forEach((side) => {
    shellG.add(
      createCurvedTube(
        [
          [1.08, 0.375, side * 0.152],
          [0.74, 0.485, side * 0.158],
          [0.42, 0.525, side * 0.252],
          [0.04, 0.48, side * 0.288],
          [cockpitRearX, 0.54, side * 0.256],
          [tailStartX - 0.34, 0.755, side * 0.162],
          [tailTipX + 0.08, 0.742, side * 0.072],
        ],
        0.006,
        satinStitchAccentMat,
        32,
        8
      )
    );

    // Lower carbon rocker aero skirt blade along chine
    shellG.add(
      createCurvedTube(
        [
          [0.46, 0.212, side * 0.232],
          [0.05 - stretch * 0.5, 0.205, side * 0.25],
          [cockpitRearX + 0.06, 0.222, side * 0.225],
        ],
        0.016,
        carbonTrimMat,
        18,
        8
      )
    );

    // Sculpted aero side-view wing mirror on swept billet stalk
    shellG.add(
      createTubeBetween(
        [0.41, 0.575, side * 0.255],
        [0.42, 0.635, side * 0.345],
        0.0065,
        m.cncBillet,
        8,
        false
      )
    );
    const mShell = new THREE.Mesh(mirrorGeo, carbonTrimMat);
    mShell.position.set(0.42, 0.642, side * 0.352);
    mShell.rotation.y = side * -0.24;
    shellG.add(mShell);
    const mGlass = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.032, 0.078), m.chrome);
    mGlass.position.set(0.412, 0.642, side * 0.352);
    mGlass.rotation.y = side * -0.24;
    shellG.add(mGlass);

    [0.24, -0.02, cockpitRearX + 0.14].forEach((bx) => {
      flankBolts.push({ pos: [bx, 0.36, side * 0.282], dir: [0, 0, side] });
    });
  });
  shellG.add(createHardwareFasteners(flankBolts, 0.004, 0.0035, m.cncBillet));

  registerLabelAnchor(ctx, {
    id: 'v10_shell_aero',
    partId: 'v10_body_shell',
    label: isDouble ? '2P Aero Teardrop Shell & Luxury Cabin' : 'Aero Teardrop Shell & Luxury Cabin',
    detail: 'Front carbon splitter & diveplanes, NACA HVAC duct, 5-strake Venturi diffuser, Gurney lip, EPDM sill seal & center console.',
    category: 'Bodywork',
    targetObject: shellG,
    localOffset: [0.06, 0.42, 0.29],
    leaderDir: [0.2, 0.5, 0.8],
  });

  ctx.registerPart(
    'v10_body_shell',
    isDouble
      ? '2P Tandem Aero Velomobile Body Shell & Cabin'
      : 'Aerodynamic Velomobile Body Shell & Cabin',
    'Bodywork',
    'Satin liquid-graphite monocoque shell with carbon front splitter, corner bargeboard diveplanes, recessed NACA HVAC cooling duct, EPDM perimeter seal, 5-strake rear Venturi diffuser, Gurney lip spoiler, and luxury center-console cabin.',
    shellG,
    [0, 0.36, 0],
    {
      v10_canopy: { maxSocketOverlap: 0.03, alignmentTolerance: 0.08, slideAxis: [0, 1, 0] },
      v10_lights: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06 },
    }
  );

  // ===========================================================================
  // 3. CRYSTAL-CLEAR LOW-GLARE FLIP-UP CANOPY & DUAL PNEUMATIC GAS STRUTS (`v10_canopy`)
  // ===========================================================================
  const canopyG = new THREE.Group();
  const canopyPivot = new THREE.Group();
  canopyPivot.position.set(0.44, 0.582, 0);
  canopyG.add(canopyPivot);

  // Raised fighter canopy domes (>=40mm helmet headroom) with fixed 80mm T-bar bulkhead in 2P mode
  const frontSpan = isDouble ? 0.68 : 0.78;
  const frontDomeStations: Array<[number, number, number, number]> = [
    [0.0, -0.004, 0.04, 0.246],
    [-0.08, -0.018, 0.19, 0.266],
    [-0.18, -0.03, 0.31, 0.276],
    [-0.3, -0.036, 0.385, 0.281],
    [-0.44, -0.038, 0.414, 0.282],
    [-0.56, -0.024, 0.402, 0.275],
    [-frontSpan, isDouble ? -0.012 : 0.04, isDouble ? 0.38 : 0.365, isDouble ? 0.272 : 0.246],
  ];
  const bubbleLoft = createLoftedHull(
    frontDomeStations.map(([x, ySill, yCrown, halfZ]) => ({
      x,
      points: canopyDomeSectionYZ(ySill, yCrown, halfZ, 0.011, 18),
    })),
    true,
    canopyGlassMat
  );
  canopyPivot.add(bubbleLoft);

  // Fixed 80mm carbon T-bar roll-hoop fairing bulkhead & EPDM seal lips separating front & rear 2P domes
  if (isDouble) {
    const tBarStations: Array<[number, number, number, number]> = [
      [-0.24, 0.565, 0.962, 0.276],
      [-0.28, 0.565, 0.972, 0.278],
      [-0.32, 0.57, 0.968, 0.274],
    ];
    canopyG.add(
      createLoftedHull(
        tBarStations.map(([x, ySill, yCrown, halfZ]) => ({
          x,
          points: canopyDomeSectionYZ(ySill, yCrown, halfZ, 0.022, 16),
        })),
        true,
        carbonTrimMat
      )
    );
  }

  [-1, 1].forEach((side) => {
    canopyPivot.add(
      createCurvedTube(
        [
          [0.0, 0.0, side * 0.245],
          [-0.22, -0.032, side * 0.278],
          [-0.46, -0.036, side * 0.282],
          [-frontSpan, isDouble ? -0.012 : 0.04, side * (isDouble ? 0.272 : 0.246)],
        ],
        0.0105,
        carbonTrimMat,
        20,
        8
      )
    );

    // CNC billet hinge knuckles + two-stage articulating pneumatic gas-strut canopy lift spring
    const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.028, 10), m.cncBillet);
    knuckle.rotation.x = Math.PI / 2;
    knuckle.position.set(0.44, 0.582, side * 0.12);
    canopyG.add(knuckle);

    addPneumaticGasStrut(
      canopyPivot,
      [-0.025, 0.002, side * 0.238],
      [-0.26, 0.018, side * 0.26],
      m,
      epdmSealMat
    );
  });

  // Rear arch frame hoop & recessed flush pull latch on pilot canopy
  const archSillY = isDouble ? -0.012 : 0.04;
  const archTopY = isDouble ? 0.38 : 0.365;
  const archHalfZ = isDouble ? 0.272 : 0.246;
  canopyPivot.add(
    createCurvedTube(
      [
        [-frontSpan, archSillY, -archHalfZ],
        [-frontSpan, archSillY + (archTopY - archSillY) * 0.72, -archHalfZ * 0.68],
        [-frontSpan, archTopY, 0],
        [-frontSpan, archSillY + (archTopY - archSillY) * 0.72, archHalfZ * 0.68],
        [-frontSpan, archSillY, archHalfZ],
      ],
      0.0105,
      carbonTrimMat,
      16,
      8
    )
  );
  const pullTab = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.008, 0.048), satinStitchAccentMat);
  pullTab.position.set(-frontSpan, archTopY + 0.002, 0);
  canopyPivot.add(pullTab);

  registerCompartmentSubgroup(ctx, {
    id: 'v10_canopy_lid',
    partId: 'v10_canopy',
    label: isDouble ? 'Pilot Front Canopy' : 'Fighter Canopy',
    group: canopyPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 64,
    motionType: 'hinge',
  });

  // Independent Rear Passenger Low-Glare Canopy in 2P Tandem Mode! (hinges cleanly rearward +64°!)
  if (isDouble) {
    const rearCanopyPivot = new THREE.Group();
    rearCanopyPivot.position.set(cockpitRearX + 0.02, 0.635, 0);
    canopyG.add(rearCanopyPivot);

    const rearSpan = 0.56;
    const rearDomeStations: Array<[number, number, number, number]> = [
      [rearSpan, -0.065, 0.335, 0.272],
      [rearSpan * 0.76, -0.06, 0.395, 0.276],
      [rearSpan * 0.5, -0.048, 0.41, 0.274],
      [rearSpan * 0.24, -0.028, 0.388, 0.266],
      [0.0, 0.0, 0.325, 0.248],
    ];
    const rearBubble = createLoftedHull(
      rearDomeStations.map(([x, ySill, yCrown, halfZ]) => ({
        x,
        points: canopyDomeSectionYZ(ySill, yCrown, halfZ, 0.011, 18),
      })),
      true,
      canopyGlassMat
    );
    rearCanopyPivot.add(rearBubble);

    [-1, 1].forEach((side) => {
      rearCanopyPivot.add(
        createCurvedTube(
          [
            [rearSpan, -0.065, side * 0.272],
            [rearSpan * 0.5, -0.048, side * 0.274],
            [0.0, 0.0, side * 0.248],
          ],
          0.0105,
          carbonTrimMat,
          16,
          8
        )
      );
      const rKnuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.028, 10), m.cncBillet);
      rKnuckle.rotation.x = Math.PI / 2;
      rKnuckle.position.set(cockpitRearX + 0.02, 0.635, side * 0.12);
      canopyG.add(rKnuckle);

      addPneumaticGasStrut(
        rearCanopyPivot,
        [0.03, 0.008, side * 0.236],
        [0.24, 0.004, side * 0.256],
        m,
        epdmSealMat
      );
    });
    const rTab = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.008, 0.048), satinStitchAccentMat);
    rTab.position.set(rearSpan, 0.337, 0);
    rearCanopyPivot.add(rTab);

    registerCompartmentSubgroup(ctx, {
      id: 'v10_canopy_rear',
      partId: 'v10_canopy',
      label: 'Passenger Rear Canopy',
      group: rearCanopyPivot,
      pivotLocal: [0, 0, 0],
      axisLocal: [0, 0, 1],
      maxAngleDeg: 64,
      motionType: 'hinge',
    });
  }

  registerLabelAnchor(ctx, {
    id: 'v10_canopy_bubble',
    partId: 'v10_canopy',
    label: isDouble ? 'Twin-Bay Optical Canopies (2P)' : 'Crystal-Clear Flip-Up Canopy',
    detail: isDouble
      ? 'Low-glare optical polycarbonate canopies with dual pneumatic gas struts opening 64°.'
      : 'Low-glare optical polycarbonate canopy lifting 64° on dual pneumatic gas-strut hinges.',
    category: 'Bodywork',
    targetObject: canopyPivot,
    localOffset: [-0.4, 0.27, 0],
    leaderDir: [0.1, 1, 0.3],
  });

  ctx.registerPart(
    'v10_canopy',
    isDouble ? 'Twin-Bay Optical Fighter Canopies (2P)' : 'Low-Glare Optical Fighter Canopy',
    'Bodywork',
    isDouble
      ? 'Dual independent low-glare optical polycarbonate fighter canopies (pilot forward-hinged + passenger rear-hinged) with carbon framing and articulating two-stage pneumatic gas-strut lift hinges.'
      : 'Flush-seated crystal-clear low-glare polycarbonate canopy framed in carbon hoops with forward CNC hinges and two-stage pneumatic gas struts opening 64°.',
    canopyG,
    [0.12, 0.56, 0]
  );

  // ===========================================================================
  // 4. SHARED FINNED 400V FLOOR BATTERY PACK & FLUSH NOSE CCS HATCH (`v10_battery`)
  // ===========================================================================
  const batG = buildHublessFloorBatteryMesh(m, hm, {
    centerX: 0.14 - stretch * 0.5,
    bottomY: 0.198,
    lengthX: 0.76 + stretch,
    heightY: 0.082,
    widthZ: 0.32,
    finCount: isDouble ? 20 : 14,
  });

  const chargePivot = new THREE.Group();
  chargePivot.position.set(0.98, 0.468, 0);
  batG.add(chargePivot);

  const chargeLid = createChamferedEnclosure(0.11, 0.012, 0.115, 0.01, carbonTrimMat, { bevel: 0.003 });
  chargeLid.position.set(-0.052, 0.006, 0);
  chargeLid.rotation.z = -0.245;
  chargePivot.add(chargeLid);

  const ccsTrim = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.004, 0.088), satinStitchAccentMat);
  ccsTrim.position.set(-0.05, 0.013, 0);
  ccsTrim.rotation.z = -0.245;
  chargePivot.add(ccsTrim);

  registerCompartmentSubgroup(ctx, {
    id: 'v10_charge_hatch',
    partId: 'v10_battery',
    label: 'CCS Charge Hatch',
    group: chargePivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 62,
    motionType: 'hinge',
  });

  ctx.registerPart(
    'v10_battery',
    isDouble
      ? '24.8 kWh Tandem Floor Battery & CCS Hatch'
      : '20.4 kWh Floor Battery & CCS Hatch',
    'Powertrain',
    'Shared finned 400V floor-pan structural lithium battery pack with orange HV busbars, BMS LED meter, and flush hinged nose CCS fast-charge port.',
    batG,
    [0.0, -0.26, 0]
  );

  // ===========================================================================
  // 5. LUXURY BOLSTERED ALCANTARA BUCKET SEAT(S) (1P Solo OR 2P Inline Tandem!)
  // ===========================================================================
  const seatG = new THREE.Group();
  const seatMats: LuxurySeatMaterials = {
    shellCarbon: carbonTrimMat,
    alcantara: alcantaraMat,
    bolsterLeather: bolsterLeatherMat,
    pipingAccent: satinStitchAccentMat,
  };
  buildBolsteredBucketSeat(seatG, m, seatMats, isDouble ? 0.02 : -0.04, 0.305);

  if (isDouble) {
    // True inline stadium-seating rear passenger bolstered bucket seat + footwell bar & padded grab rails!
    buildBolsteredBucketSeat(seatG, m, seatMats, -0.52, 0.355);
    seatG.add(createTubeBetween([-0.24, 0.28, -0.15], [-0.24, 0.28, 0.15], 0.012, m.cncBillet, 10, false));
    [-0.14, 0.14].forEach((z) => {
      seatG.add(createTubeBetween([-0.24, 0.28, z], [-0.24, 0.198, z], 0.009, m.frameBlack, 8, false));
    });
    [-0.22, 0.22].forEach((gz) => {
      seatG.add(createTubeBetween([-0.42, 0.52, gz], [-0.58, 0.52, gz], 0.01, bolsterLeatherMat, 8, false));
      seatG.add(createTubeBetween([-0.42, 0.52, gz], [-0.42, 0.38, gz * 0.85], 0.008, m.cncBillet, 6, false));
      seatG.add(createTubeBetween([-0.58, 0.52, gz], [-0.58, 0.38, gz * 0.85], 0.008, m.cncBillet, 6, false));
    });
  }

  ctx.registerPart(
    'v10_seat',
    isDouble
      ? '2P Tandem Bolstered Alcantara Bucket Seats'
      : 'Bolstered Alcantara Ergonomic Bucket Seat',
    'Bodywork',
    isDouble
      ? 'Inline dual 34° reclined carbon-shell luxury bucket seats upholstered in satin charcoal Alcantara with thigh & rib bolsters, lumbar cushions, adjustable headrests, stadium rear elevation, and passenger footwell bar.'
      : '34° reclined carbon-shell ergonomic bucket seat upholstered in perforated satin charcoal Alcantara with sculpted thigh & rib bolsters, contoured lumbar support, adjustable chrome-post headrest, and billet floor slide rails.',
    seatG,
    [-0.1, 0.42, 0]
  );

  // ===========================================================================
  // 6. SHARED HUBLESS BILLET SWINGARM, MONOSHOCK & FULL 7-LAYER DONUT WHEEL
  //    + CUTAWAY HUBLESS SLEW-RING BEARING COLLAR & REAR ROTOR BURNISH TRACK!
  // ===========================================================================
  buildHublessSwingarmAndShock(ctx, hm, {
    prefix: 'v10',
    pivotX,
    pivotY: 0.34,
    rearCenter: rearAxle,
    shockTopWorld: [shockTopX, 0.58, 0],
  });

  // Intercept v10_bearing and v10_brake_disc cleanly so precision tribology overlays
  // travel with their parent parts in exploded view without altering hublessModules.ts.
  const hublessTribologyCtx: BuildContext = {
    ...ctx,
    registerPart: (id, name, category, desc, group, explodeVec, mechanicalFits, details) => {
      if (id === 'v10_bearing') {
        // Large-diameter hubless slew-ring inspection bearing collar seated cleanly +2.0mm outboard of existing race (+0.013 -> +0.020)
        const slewCollar = createPrecisionBallBearing({
          outerR: 0.231,
          innerR: 0.188,
          width: 0.01,
          sealColor: 0xd95f18,
          showGrease: true,
          greaseColor: 0xc88b2e,
          showCutawayBalls: true,
          name: 'v10_hubless_slew_cutaway_bearing',
        });
        slewCollar.position.z = 0.02;
        group.add(slewCollar);
      } else if (id === 'v10_brake_disc') {
        // Swept concentric sintered pad wear overlay on the 6mm rear wavy perimeter brake disc (±0.0033 clears ±0.003 face!)
        const rearBurnish = createSweptRotorBurnishOverlay({
          outerR: 0.233,
          innerR: 0.208,
          zOffset: 0.00335,
          name: 'v10_rear_perimeter_rotor_burnish',
        });
        group.add(rearBurnish);
      }
      ctx.registerPart(id, name, category, desc, group, explodeVec, mechanicalFits, details);
    },
  };

  buildHublessDonutWheelAssembly(hublessTribologyCtx, hm, {
    prefix: 'v10',
    rearCenter: rearAxle,
    cableTerminalWorld: [pivotX + 0.06, 0.28, 0.09],
    curveSegments: 48,
    showRimHalos: true,
    enableStructuralRimBattery: true,
  });

  // ===========================================================================
  // 7. FRONT LEFT & RIGHT STEERABLE 20" SPLIT-5 AERO WHEELS, 2RS HUB BEARINGS,
  //    SINTERED BRAKE PADS, SWEPT ROTOR BURNISH & CARBON CYCLE FENDERS
  // ===========================================================================
  ([-1, 1] as const).forEach((side) => {
    const fwG = new THREE.Group();
    const pos: Vec3Tuple = [frontAxleX, frontAxleY, side * frontTrackZ];
    fwG.position.set(pos[0], pos[1], pos[2]);

    const rotorZ = -side * 0.072;
    const wheelSpin = createFatWheel(
      {
        outerR: 0.26,
        tubeR: 0.044,
        rimColorMat: m.rimBlack,
        spokeStyle: 'split5_silver',
        treadStyle: 'street',
        hasMotor: false,
        discSide: side > 0 ? -1 : 1,
        discR: 0.1,
        showReflector: false,
        partId: side < 0 ? 'v10_front_wheel_l' : 'v10_front_wheel_r',
        labelCategory: 'Wheels',
        ctx,
      },
      m
    );
    if (side < 0) ctx.setFrontWheelSpin(wheelSpin);
    else ctx.addFrontWheelSpin?.(wheelSpin, 1);

    // Subtle perimeter rim accent ring tying front wheels cleanly into the rear Hubless Donut
    const frontRimAccent = new THREE.Mesh(
      new THREE.TorusGeometry(0.214, 0.003, 6, 32),
      hm.rimHaloMat
    );
    frontRimAccent.position.z = side * 0.036;
    wheelSpin.add(frontRimAccent);

    // Concentric brushed brake-pad swept burnish track overlay spinning cleanly with front rotor
    const frontBurnish = createSweptRotorBurnishOverlay({
      outerR: 0.097,
      innerR: 0.068,
      zOffset: 0.00215,
      name: side < 0 ? 'v10_front_rotor_burnish_l' : 'v10_front_rotor_burnish_r',
    });
    frontBurnish.position.z = rotorZ;
    wheelSpin.add(frontBurnish);

    const steerWrap = new THREE.Group();
    steerWrap.add(wheelSpin);

    // Outboard wheel hub precision 2RS cartridge bearing (cutaway facing outward!) + waterproof marine grease collar
    // Hub shell ends at ±0.060, locknut starts at ±0.090 -> bearing at ±0.068 (±0.063..±0.073), grease collar at ±0.081
    const outHubBearing = createPrecisionBallBearing({
      outerR: 0.031,
      innerR: 0.0125,
      width: 0.009,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      showCutawayBalls: true,
      name: side < 0 ? 'v10_front_hub_bearing_l' : 'v10_front_hub_bearing_r',
    });
    outHubBearing.position.z = side * 0.068;
    if (side < 0) outHubBearing.rotation.y = Math.PI;
    steerWrap.add(outHubBearing);

    const outHubGrease = createGreaseFilmCollar({
      radius: 0.0115,
      width: 0.011,
      color: 0x2b74b8,
      name: side < 0 ? 'v10_front_hub_grease_l' : 'v10_front_hub_grease_r',
    });
    outHubGrease.position.z = side * 0.081;
    steerWrap.add(outHubGrease);

    // Inboard stub-axle cartridge bearing seated cleanly behind CNC knuckle block (ends at -side*0.074 -> -side*0.082)
    const inKnuckleBearing = createPrecisionBallBearing({
      outerR: 0.023,
      innerR: 0.012,
      width: 0.008,
      sealColor: 0x1a1f26,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: side < 0 ? 'v10_front_knuckle_bearing_l' : 'v10_front_knuckle_bearing_r',
    });
    inKnuckleBearing.position.z = -side * 0.082;
    steerWrap.add(inKnuckleBearing);

    // Steerable CNC knuckle block, steering arm, radial hydraulic caliper & sintered copper-bronze brake pads
    const knuckleBlock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, 0.032), m.cncBillet);
    knuckleBlock.position.set(0, 0, -side * 0.058);
    steerWrap.add(knuckleBlock);
    steerWrap.add(
      createTubeBetween(
        [-0.018, -0.01, -side * 0.058],
        [-0.04, -0.01, -side * 0.058],
        0.008,
        m.cncBillet,
        8,
        false
      )
    );
    const fCal = createHydraulicCaliper(hm.anodizedGold, m.cncBillet);
    fCal.position.set(-0.056, 0.052, rotorZ);
    fCal.rotation.z = -0.8;
    steerWrap.add(fCal);

    // Motorsport sintered copper-bronze friction brake pad pair straddling the front disc cleanly at caliper angle
    const fPads = createFrictionBrakePadPair({
      radius: 0.1,
      thickness: 0.004,
      padWidth: 0.026,
      angleRad: Math.atan2(0.052, -0.056),
      sideZ: rotorZ,
      name: side < 0 ? 'v10_front_brake_pads_l' : 'v10_front_brake_pads_r',
    });
    steerWrap.add(fPads);

    const cycleFender = createFenderArc(
      0,
      0,
      0.278,
      0.104,
      Math.PI * 0.14,
      Math.PI * 0.86,
      carbonTrimMat
    );
    steerWrap.add(cycleFender);
    steerWrap.add(
      createTubeBetween(
        [0, 0.03, -side * 0.058],
        [-0.06, 0.272, -side * 0.02],
        0.0065,
        m.anodizedGunmetal,
        8,
        false
      )
    );
    steerWrap.add(
      createTubeBetween(
        [0, 0.03, -side * 0.058],
        [0.09, 0.262, -side * 0.02],
        0.0065,
        m.anodizedGunmetal,
        8,
        false
      )
    );
    fwG.add(steerWrap);
    ctx.addSteeringTarget?.({
      group: steerWrap,
      pivotLocal: [0, 0, -side * 0.058],
      axisLocal: [0, 1, 0],
      gain: 1,
      role: 'wheel',
    });

    ctx.registerPart(
      side < 0 ? 'v10_front_wheel_l' : 'v10_front_wheel_r',
      side < 0 ? 'Front Left 20" Aero Wheel' : 'Front Right 20" Aero Wheel',
      'Wheels',
      'Steerable 20-inch split-5 alloy velomobile front wheel with carbon cycle fender, sealed 2RS hub bearings, waterproof PTFE grease collar, brushed brake rotor, sintered copper-bronze pads, and radial caliper.',
      fwG,
      [0.42, 0.0, side * 0.44]
    );
  });

  // ===========================================================================
  // 8. AIRCRAFT-INSPIRED STEERING YOKE / TILLER & RECESSED OLED GLASS CLUSTER (`v10_bars`)
  // ===========================================================================
  const barG = new THREE.Group();
  const barSteer = new THREE.Group();
  barG.add(barSteer);

  // Under-seat forged titanium-gray steering yoke crossbar
  barSteer.add(
    createTubeBetween([0.08, 0.23, -0.195], [0.08, 0.23, 0.195], 0.013, m.anodizedGunmetal, 10, false)
  );
  // Central steering pivot boss collar
  const steerHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021, 0.021, 0.036, 12),
    m.cncBillet
  );
  steerHub.position.set(0.08, 0.23, 0);
  barSteer.add(steerHub);

  [-1, 1].forEach((side) => {
    // Swept aircraft-inspired sculpted carbon-alloy steering tiller arm
    barSteer.add(
      createCurvedTube(
        [
          [0.08, 0.23, side * 0.185],
          [0.082, 0.34, side * 0.208],
          [0.064, 0.44, side * 0.196],
          [0.056, 0.495, side * 0.188],
        ],
        0.0115,
        carbonTrimMat,
        16,
        8
      )
    );

    // Ergonomic sculpted yoke grip wrapped in satin charcoal Nappa leather with thumb contour
    const gripCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0155, 0.0165, 0.105, 12),
      bolsterLeatherMat
    );
    gripCore.position.set(0.06, 0.455, side * 0.195);
    gripCore.rotation.z = 0.24;
    barSteer.add(gripCore);

    // Upper thumb-rest horn wing & anodized micro scroll-wheel dial (clean tactile control!)
    const thumbHorn = createChamferedEnclosure(0.024, 0.016, 0.036, 0.005, carbonTrimMat, {
      bevel: 0.003,
    });
    thumbHorn.position.set(0.048, 0.506, side * 0.182);
    thumbHorn.rotation.z = 0.24;
    barSteer.add(thumbHorn);

    const scrollWheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.011, 10),
      m.cncBillet
    );
    scrollWheel.rotation.x = Math.PI / 2;
    scrollWheel.position.set(0.046, 0.508, side * 0.168);
    barSteer.add(scrollWheel);

    // Restrained copper-satin grip trim collar
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0172, 0.0172, 0.007, 12),
      satinStitchAccentMat
    );
    collar.position.set(0.05, 0.498, side * 0.193);
    collar.rotation.z = 0.24;
    barSteer.add(collar);

    // Machined two-finger CNC hydraulic brake lever + master cylinder body
    const masterCyl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.028, 0.022), m.anodizedGunmetal);
    masterCyl.position.set(0.075, 0.482, side * 0.196);
    masterCyl.rotation.z = 0.22;
    barSteer.add(masterCyl);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.068, 0.018), m.cncBillet);
    lever.position.set(0.09, 0.456, side * 0.196);
    lever.rotation.z = 0.18;
    barSteer.add(lever);
  });

  // Recessed Floating OLED Glass Instrument Cluster inside Low-Glare Carbon Hooded Binnacle
  const hudBinnacle = createChamferedEnclosure(0.042, 0.088, 0.205, 0.012, carbonTrimMat, {
    bevel: 0.005,
  });
  hudBinnacle.position.set(0.338, 0.556, 0);
  hudBinnacle.rotation.z = -0.38;
  barG.add(hudBinnacle);

  // Subtle upper glare visor lip shielding the recessed OLED glass from zenith sunlight
  const hudVisor = createChamferedEnclosure(0.024, 0.007, 0.198, 0.004, epdmSealMat, {
    bevel: 0.002,
  });
  hudVisor.position.set(0.312, 0.59, 0);
  hudVisor.rotation.z = -0.38;
  barG.add(hudVisor);

  // Dual machined billet binnacle support spars anchored cleanly into front cowl
  [-0.055, 0.055].forEach((sz) => {
    barG.add(createTubeBetween([0.355, 0.542, sz], [0.432, 0.562, sz], 0.0085, m.cncBillet, 8, false));
  });

  const oledTex = createVelomobileOledTexture(isDouble);
  const oledScreenMat = new THREE.MeshStandardMaterial({
    color: oledTex ? 0xffffff : 0x0b1220,
    map: oledTex ?? undefined,
    emissive: oledTex ? 0xe0f2fe : 0x38bdf8,
    emissiveMap: oledTex ?? undefined,
    emissiveIntensity: oledTex ? 0.92 : 0.45,
    roughness: 0.14,
    metalness: 0.08,
  });
  // Recessed OLED glass panel (proud +1.2 mm ahead of binnacle front face -> zero Z-fighting!)
  const hudScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.184, 0.072), oledScreenMat);
  hudScreen.position.set(0.315, 0.565, 0);
  hudScreen.rotation.order = 'YXZ';
  hudScreen.rotation.y = -Math.PI / 2;
  hudScreen.rotation.x = 0.38;
  barG.add(hudScreen);

  ctx.addSteeringTarget?.({
    group: barSteer,
    pivotLocal: [0.08, 0.23, 0],
    axisLocal: [0, 1, 0],
    gain: 0.45,
    role: 'bars',
  });
  ctx.registerPart(
    'v10_bars',
    'Aircraft Steering Yoke & OLED Instrument Cluster',
    'Cockpit',
    'Ergonomic swept carbon-alloy under-seat steering yoke with contoured Nappa leather grips, tactile billet scroll dials, CNC hydraulic brake levers, and recessed high-contrast OLED glass instrument cluster.',
    barG,
    [0.08, 0.38, 0]
  );

  // ===========================================================================
  // 9. FLUSH HORIZONTAL RAZOR LED HEADLIGHT BAR & FULL-WIDTH REAR LIGHTBAR (`v10_lights`)
  // ===========================================================================
  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  lightG.add(hlExpG);
  registerSubgroupExplode(ctx, hlExpG, [0.44, 0.12, 0], 'macro');

  // Calm restrained emissive intensities (<= 1.35 -> zero bloom blowout!)
  const hlBarMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xeff6ff,
    emissiveIntensity: 1.22,
    roughness: 0.14,
  });

  // Recessed matte-dark aluminum optical trough wrapping cleanly around nose prow
  hlExpG.add(
    createCurvedTube(
      [
        [1.142, 0.344, -0.12],
        [1.186, 0.346, -0.064],
        [1.202, 0.348, 0],
        [1.186, 0.346, 0.064],
        [1.142, 0.344, 0.12],
      ],
      0.011,
      carbonTrimMat,
      20,
      8
    )
  );

  // Continuous horizontal razor LED optical lightbar seated cleanly ahead of trough
  const razorFrontMesh = createCurvedTube(
    [
      [1.148, 0.344, -0.116],
      [1.192, 0.346, -0.062],
      [1.21, 0.348, 0],
      [1.192, 0.346, 0.062],
      [1.148, 0.344, 0.116],
    ],
    0.0065,
    hlBarMat,
    20,
    8
  );
  hlExpG.add(razorFrontMesh);
  if (razorFrontMesh instanceof THREE.Mesh) {
    ctx.addHeadlightLens(razorFrontMesh);
  }

  // Twin recessed micro-projector LED optics tucked cleanly inside outer lightbar wings
  [-0.078, 0.078].forEach((z) => {
    const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.01, 0.014, 12), m.cncBillet);
    optic.rotation.z = Math.PI / 2;
    optic.rotation.y = z > 0 ? -0.34 : 0.34;
    optic.position.set(1.178, 0.345, z);
    hlExpG.add(optic);
  });
  attachHeadlightBeam(ctx, hlExpG, 1.235, 0.345, 0);

  // Full-width flush Kammback rear razor LED tail / brake lightbar recessed in dark carbon bezel
  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.46, 0.16, 0], 'macro');

  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 1.28,
    roughness: 0.18,
  });
  const tlY = Math.max(0.738, rearDeckTop - 0.095);
  const tlBezel = createChamferedEnclosure(0.018, 0.022, 0.132, 0.006, carbonTrimMat, {
    bevel: 0.003,
  });
  tlBezel.position.set(tailTipX - 0.002, tlY, 0);
  tlExpG.add(tlBezel);

  const tlBar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.009, 0.122), tlMat);
  tlBar.position.set(tailTipX - 0.01, tlY, 0);
  tlExpG.add(tlBar);
  ctx.addTaillightLens(tlBar);

  ctx.registerPart(
    'v10_lights',
    'Horizontal Razor LED Headlight & Tail Lightbar',
    'Lighting',
    'Flush full-width horizontal razor LED headlight bar with twin micro-projector optics in the nose cone paired with a recessed full-width Kammback rear LED brake lightbar.',
    lightG,
    [0, 0, 0]
  );
}
