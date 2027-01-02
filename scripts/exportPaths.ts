import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as THREE from 'three';
import { MODEL_ORDER } from '../src/data/models';
import { BIKE_FRAME_SPECS } from '../src/logic/frameGeometry';
import {
  buildEditablePathBundle,
  exportMeshCreaseWireframeToDXF,
  exportPrintPathsToGCode,
  exportPrintPathsToJSON,
  exportSkeletonToDXF,
} from '../src/logic/pathAndSkeletonExporter';
import { initSparkyWasm } from '../src/wasm/wasmBridge';
import { buildAVReverseTrike } from '../src/three/builders/buildAVReverseTrike';
import { buildAeroRoadClassic } from '../src/three/builders/buildAeroRoadClassic';
import { buildBigniuChopper } from '../src/three/builders/buildBigniuChopper';
import { buildCargoFrontClassic } from '../src/three/builders/buildCargoFrontClassic';
import { buildClassicTandem } from '../src/three/builders/buildClassicTandem';
import { buildGekkoTrike } from '../src/three/builders/buildGekkoTrike';
import { buildHublessVelomobile } from '../src/three/builders/buildHublessVelomobile';
import { buildModelYAeromobile } from '../src/three/builders/buildModelYAeromobile';
import { buildStealthTrike } from '../src/three/builders/buildStealthTrike';
import { buildStructuralWheel00 } from '../src/three/builders/buildStructuralWheel00';
import { buildTamobykeT73 } from '../src/three/builders/buildTamobykeT73';
import { buildUtilityCargoMoped } from '../src/three/builders/buildUtilityCargoMoped';
import { buildVergeTS } from '../src/three/builders/buildVergeTS';
import type { BuildContext, Vec3Tuple } from '../src/three/geometryHelpers';
import { createStudioMaterials, disposeStudioMaterials } from '../src/three/materials';
import type { BikeModelId, StructuralLoadCase } from '../src/types/studio';

function installHeadlessCanvasShim(): void {
  const g = globalThis as unknown as { document?: unknown };
  if (typeof g.document !== 'undefined') return;
  const makeNoopCtx = () => {
    const gradient = { addColorStop: () => undefined };
    return new Proxy(
      {
        fillStyle: '#000',
        strokeStyle: '#000',
        lineWidth: 1,
        font: '12px sans-serif',
        textAlign: 'left',
        textBaseline: 'alphabetic',
        createLinearGradient: () => gradient,
        createRadialGradient: () => gradient,
        createImageData: (w: number, h: number) => ({
          data: new Uint8ClampedArray(Math.max(1, w * h * 4)),
          width: w,
          height: h,
        }),
        getImageData: (_x: number, _y: number, w: number, h: number) => ({
          data: new Uint8ClampedArray(Math.max(1, w * h * 4)),
          width: w,
          height: h,
        }),
        measureText: (txt: string) => ({ width: txt.length * 7 }),
      },
      {
        get(target, prop) {
          if (prop in target) return (target as Record<string | symbol, unknown>)[prop];
          return () => undefined;
        },
      }
    );
  };
  g.document = {
    createElement: (tag: string) => {
      if (tag === 'canvas') {
        return {
          width: 256,
          height: 256,
          getContext: () => makeNoopCtx(),
          toDataURL: () => 'data:image/png;base64,',
        };
      }
      return {};
    },
  };
}

function buildHeadlessBikeGroup(modelId: BikeModelId): {
  root: THREE.Group;
  dispose: () => void;
} {
  installHeadlessCanvasShim();
  const root = new THREE.Group();
  const materials = createStudioMaterials(1);
  const ctx: BuildContext = {
    mat: materials,
    registerPart: (id, _name, _category, _description, group, _explodeVec: Vec3Tuple) => {
      group.userData.partId = id;
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.partId = id;
        }
      });
      root.add(group);
    },
    addSteeringTarget: () => undefined,
    addLinkageCallback: () => undefined,
    addCompartmentTarget: () => undefined,
    setFrontWheelSpin: () => undefined,
    setRearWheelSpin: () => undefined,
    setCrankSpin: () => undefined,
    addPedalCounter: () => undefined,
    addHeadlightLens: () => undefined,
    addTaillightLens: () => undefined,
    setHeadlightBeam: () => undefined,
    lightsOn: false,
    twoSeaterMode: false,
    structuralHubMode: true,
    classicNonElectric:
      modelId === 'road_aero_13' ||
      modelId === 'cargo_front_11' ||
      modelId === 'tandem_12' ||
      modelId === 'rtrike_07' ||
      modelId === 'rtrike_08',
    chainlessDirectDrive: false,
    cruiserDrivetrainMode: 'hub_chain',
    cruiserTankMode: 'battery',
    modelTTrim: 'standard',
    aeroBodyStyle: 'panoramic',
  };

  if (modelId === 'wheel_00') buildStructuralWheel00(ctx);
  else if (modelId === 'scrambler_01') buildTamobykeT73(ctx);
  else if (modelId === 'cruiser_02') buildBigniuChopper(ctx);
  else if (modelId === 'cargo_05') buildUtilityCargoMoped(ctx);
  else if (modelId === 'rtrike_06') buildAVReverseTrike(ctx);
  else if (modelId === 'rtrike_07') buildStealthTrike(ctx);
  else if (modelId === 'hubless_09') buildVergeTS(ctx);
  else if (modelId === 'velomobile_10') buildHublessVelomobile(ctx);
  else if (modelId === 'cargo_front_11') buildCargoFrontClassic(ctx);
  else if (modelId === 'tandem_12') buildClassicTandem(ctx);
  else if (modelId === 'road_aero_13') buildAeroRoadClassic(ctx);
  else if (modelId === 'model_y_14') buildModelYAeromobile(ctx);
  else buildGekkoTrike(ctx);

  return {
    root,
    dispose: () => {
      disposeStudioMaterials(materials);
    },
  };
}

function parseArg(flag: string, fallback: string): string {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  return fallback;
}

async function main(): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log(`Sparky Editable Centerlines, Clean Crease Wireframe & Print-Path Exporter

Usage:
  npm run export:paths -- [options]

Options:
  --model <id|all>       Bike model ID (default: road_aero_13) or "all"
  --out <dir>            Output directory (default: exports/paths)
  --load-case <case>     iso_vertical | bump_25g | brake_10g | motor_torque (default: iso_vertical)
  --rider-kg <kg>        Rider load mass in kg (default: 80)
  --wall-scale <mult>    Tube wall thickness multiplier (default: 1.0)
  --od-scale <mult>      Tube outer diameter multiplier (default: 1.0)
  --crease-deg <deg>     Sharp crease threshold in degrees for wireframe DXF (default: 28)
  --bed <mm>             Target print bed XY size in mm for rib G-code (default: 220)
`);
    return;
  }

  const modelArg = parseArg('--model', 'road_aero_13');
  const outRoot = resolve(parseArg('--out', 'exports/paths'));
  const loadCase = parseArg('--load-case', 'iso_vertical') as StructuralLoadCase;
  const riderMassKg = Number(parseArg('--rider-kg', '80')) || 80;
  const wallScale = Number(parseArg('--wall-scale', '1.0')) || 1.0;
  const odScale = Number(parseArg('--od-scale', '1.0')) || 1.0;
  const creaseDeg = Number(parseArg('--crease-deg', '28')) || 28;
  const bedSizeMm = Number(parseArg('--bed', '220')) || 220;

  await initSparkyWasm();

  const targets: BikeModelId[] =
    modelArg === 'all' ? [...MODEL_ORDER] : ([modelArg] as BikeModelId[]);

  for (const id of targets) {
    if (!MODEL_ORDER.includes(id)) {
      console.error(`[export:paths] Unknown model "${id}". Valid: ${MODEL_ORDER.join(', ')}`);
      process.exitCode = 1;
      return;
    }

    const dir = join(outRoot, id);
    mkdirSync(dir, { recursive: true });

    // 1. Clean sharp-crease 3D wireframe DXF (strips smooth diagonal triangle soup)
    const built = buildHeadlessBikeGroup(id);
    const wire = exportMeshCreaseWireframeToDXF(built.root, { thresholdDeg: creaseDeg });
    built.dispose();
    const wirePath = join(dir, `sparky_${id}_crease_wireframe.dxf`);
    writeFileSync(wirePath, wire.dxf, 'utf8');

    if (id === 'wheel_00' || !(id in BIKE_FRAME_SPECS)) {
      console.log(
        `[export:paths] ${id.padEnd(15)} crease_wire=${wire.segmentCount} segs (${wire.layerCount} layers) -> ${dir}`
      );
      continue;
    }

    // 2. Parametric frame centerlines + cable routing + jig datums + stress hotspots + rib G-code
    const bundle = buildEditablePathBundle(id, {
      loadCase,
      riderMassKg,
      solveContext: { tubeWallScale: wallScale, tubeOdScale: odScale },
    });

    writeFileSync(join(dir, `sparky_${id}_centerlines.dxf`), exportSkeletonToDXF(bundle), 'utf8');
    writeFileSync(join(dir, `sparky_${id}_print_paths.json`), exportPrintPathsToJSON(bundle), 'utf8');
    writeFileSync(
      join(dir, `sparky_${id}_rib_toolpath.gcode`),
      exportPrintPathsToGCode(bundle, { bedSizeMm }),
      'utf8'
    );

    console.log(
      `[export:paths] ${id.padEnd(15)} FoS=${bundle.minFos.toFixed(2)} hotspots=${bundle.stressHotspots.length} centerlines=${bundle.frameCenterlines.length} crease_segs=${wire.segmentCount} -> ${dir}`
    );
  }
}

void main();
