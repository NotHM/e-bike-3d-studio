import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { MODEL_ORDER } from '../src/data/models';
import { BIKE_FRAME_SPECS } from '../src/logic/frameGeometry';
import {
  generateMaker2dFabPack,
  type Maker2dPartKind,
} from '../src/logic/maker2dFab';
import { solveVehicleFrameStructure } from '../src/logic/engineeringAnalysis';
import { initSparkyWasm } from '../src/wasm/wasmBridge';
import type { BikeModelId } from '../src/types/studio';

function parseArg(flag: string, fallback: string): string {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  return fallback;
}

async function main(): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log(`Sparky Maker.js 2D Laser / Waterjet / CNC Flat-Pack Exporter

Usage:
  npm run export:2d -- [options]

Options:
  --model <id|all>      Bike model ID (default: road_aero_13) or "all"
  --part <kind>         sheet | dropouts | jig | gussets | led_rings (default: sheet)
  --kerf <mm>           Laser/plasma kerf compensation in mm (default: 0.15)
  --bit-mm <mm>         CNC router bit diameter for dogbone fillets in mm (default: 3.175)
  --thickness <mm>      Plate thickness for companion OpenSCAD wrapper (default: 6)
  --out <dir>           Output directory (default: exports/2d)
`);
    return;
  }

  const modelArg = parseArg('--model', 'road_aero_13');
  const part = parseArg('--part', 'sheet') as Maker2dPartKind;
  const kerfMm = Number(parseArg('--kerf', '0.15'));
  const cncBitDiaMm = Number(parseArg('--bit-mm', '3.175'));
  const plateThicknessMm = Number(parseArg('--thickness', '6'));
  const outRoot = resolve(parseArg('--out', 'exports/2d'));

  await initSparkyWasm();

  const targets: Array<Exclude<BikeModelId, 'wheel_00'>> =
    modelArg === 'all'
      ? (MODEL_ORDER.filter((m) => m !== 'wheel_00') as Array<Exclude<BikeModelId, 'wheel_00'>>)
      : ([modelArg] as Array<Exclude<BikeModelId, 'wheel_00'>>);

  for (const id of targets) {
    if (!(id in BIKE_FRAME_SPECS)) {
      console.error(`[export:2d] Unknown frame model "${id}".`);
      process.exitCode = 1;
      return;
    }

    const structuralReport = solveVehicleFrameStructure(id, 'iso_vertical', 80);
    const res = await generateMaker2dFabPack(id, {
      part,
      kerfMm: Number.isFinite(kerfMm) ? kerfMm : 0.15,
      cncBitDiaMm: Number.isFinite(cncBitDiaMm) ? cncBitDiaMm : 3.175,
      plateThicknessMm: Number.isFinite(plateThicknessMm) ? plateThicknessMm : 6,
      structuralReport,
    });

    const dir = join(outRoot, id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `sparky_${id}_2d_${part}.dxf`), res.dxf, 'utf8');
    writeFileSync(join(dir, `sparky_${id}_2d_${part}.svg`), res.svg, 'utf8');
    writeFileSync(join(dir, `sparky_${id}_2d_${part}.scad`), res.scad25dWrapper, 'utf8');

    console.log(
      `[export:2d] ${id.padEnd(15)} ${part.padEnd(10)} ${res.boundingMm.width}x${res.boundingMm.height}mm (${res.parts.length} parts, util=${res.sheetUtilizationPct}%, kerf=${res.kerfMm}mm, bit=${res.cncBitDiaMm}mm) -> ${dir}`
    );
  }
}

void main();
