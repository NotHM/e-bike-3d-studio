import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { MODEL_ORDER } from '../../src/data/models';
import { getPartCatalogEntry } from '../../src/data/partCatalog';
import { buildAVReverseTrike } from '../../src/three/builders/buildAVReverseTrike';
import { buildAWWCargoMoped } from '../../src/three/builders/buildAWWCargoMoped';
import { buildBigniuChopper } from '../../src/three/builders/buildBigniuChopper';
import { buildGekkoTrike } from '../../src/three/builders/buildGekkoTrike';
import { buildMT1DirtBike } from '../../src/three/builders/buildMT1DirtBike';
import { buildS7Moped } from '../../src/three/builders/buildS7Moped';
import { buildStealthTrike } from '../../src/three/builders/buildStealthTrike';
import { buildStructuralWheel00 } from '../../src/three/builders/buildStructuralWheel00';
import { buildTamobykeT73 } from '../../src/three/builders/buildTamobykeT73';
import { buildVergeTS } from '../../src/three/builders/buildVergeTS';
import type {
  BuildContext,
  PartCostAndSubcomponents,
  SteeringTargetSpec,
} from '../../src/three/geometryHelpers';
import { createStudioMaterials, disposeStudioMaterials } from '../../src/three/materials';
import { auditAllBikeModels } from './geometryAudit';
import { resolveSafeThreeSourcePath } from './modelRepairAgent';
import { resolveSafeImagePath } from './visualObserver';

test('all 9 e-bike & reverse-trike 3D models pass headless geometry connectivity, grounding, and topology audit (structural hub ON and OFF)', () => {
  for (const structuralHubMode of [true, false]) {
    const reports = auditAllBikeModels({ structuralHubMode });
    for (const [modelId, report] of Object.entries(reports)) {
      assert.equal(
        report.criticalCount,
        0,
        `Expected 0 critical findings for ${modelId} (structuralHub=${structuralHubMode}), got: ${JSON.stringify(report.findings)}`
      );
      assert.equal(
        report.warningCount,
        0,
        `Expected 0 warning findings for ${modelId} (structuralHub=${structuralHubMode}), got: ${JSON.stringify(report.findings)}`
      );
      assert.equal(report.passed, true, `Expected ${modelId} audit to pass`);
    }
  }
});

test('agent path guards confine source patches to src/three/*.ts and images to public/assets or .playwright-cli', () => {
  assert.throws(() => resolveSafeThreeSourcePath('src/App.tsx'));
  assert.throws(() => resolveSafeThreeSourcePath('../package.json'));
  assert.throws(() => resolveSafeThreeSourcePath('src/three/builders/readme.md'));
  assert.ok(resolveSafeThreeSourcePath('src/three/builders/buildS7Moped.ts').endsWith('buildS7Moped.ts'));

  assert.throws(() => resolveSafeImagePath('../package.json'));
  assert.throws(() => resolveSafeImagePath('src/App.tsx'));
  assert.throws(() => resolveSafeImagePath('public/assets/evil.html'));
  assert.ok(resolveSafeImagePath('.playwright-cli/test.png').endsWith('test.png'));
});

test('every component and subcomponent across all 9 bikes (1-seater & 2-seater) has descriptions and itemized USD pricing', () => {
  const g = globalThis as unknown as { document?: unknown };
  if (typeof g.document === 'undefined') {
    const noopCtx = new Proxy(
      {
        fillStyle: '#000',
        strokeStyle: '#000',
        lineWidth: 1,
        font: '12px sans-serif',
        textAlign: 'left',
        textBaseline: 'alphabetic',
        createLinearGradient: () => ({ addColorStop: () => undefined }),
        createRadialGradient: () => ({ addColorStop: () => undefined }),
      },
      { get: (t, p) => (p in t ? (t as Record<string | symbol, unknown>)[p] : () => undefined) }
    );
    g.document = {
      createElement: () => ({ width: 256, height: 256, getContext: () => noopCtx }),
    };
  }

  const materials = createStudioMaterials(1);
  try {
    for (const twoSeaterMode of [false, true]) {
      for (const modelId of MODEL_ORDER) {
        const seenParts: Array<{ id: string; name: string; desc: string; details?: PartCostAndSubcomponents }> = [];
        const root = new THREE.Group();
        const ctx: BuildContext = {
          mat: materials,
          lightsOn: false,
          twoSeaterMode,
          registerPart: (id, name, _cat, desc, group, _exp, _fits, details) => {
            root.add(group);
            seenParts.push({ id, name, desc, details });
          },
          setFrontWheelSpin: () => undefined,
          setRearWheelSpin: () => undefined,
          setCrankSpin: () => undefined,
          addPedalCounter: () => undefined,
          addHeadlightLens: () => undefined,
          addTaillightLens: () => undefined,
          setHeadlightBeam: () => undefined,
        };

        if (modelId === 'wheel_00') buildStructuralWheel00(ctx);
        else if (modelId === 'scrambler_01') buildTamobykeT73(ctx);
        else if (modelId === 'cruiser_02') buildBigniuChopper(ctx);
        else if (modelId === 'moped_03') buildS7Moped(ctx);
        else if (modelId === 'pitbike_04') buildMT1DirtBike(ctx);
        else if (modelId === 'cargo_05') buildAWWCargoMoped(ctx);
        else if (modelId === 'rtrike_06') buildAVReverseTrike(ctx);
        else if (modelId === 'rtrike_07') buildStealthTrike(ctx);
        else if (modelId === 'hubless_09') buildVergeTS(ctx);
        else buildGekkoTrike(ctx);

        assert.ok(seenParts.length >= 7, `Expected >= 7 parts for ${modelId}`);
        for (const part of seenParts) {
          assert.ok(part.desc.trim().length > 15, `Missing description for ${part.id}`);
          const entry = part.details ?? getPartCatalogEntry(part.id);
          assert.ok(entry, `Missing catalog entry for ${part.id} (twoSeater=${twoSeaterMode})`);
          assert.ok(entry.priceUsd > 0, `Expected positive priceUsd for ${part.id}`);
          assert.ok(
            entry.subcomponents.length >= 2,
            `Expected >= 2 subcomponents for ${part.id}, got ${entry.subcomponents.length}`
          );
          let subSum = 0;
          for (const sub of entry.subcomponents) {
            assert.ok(sub.name.trim().length > 0, `Missing subcomponent name in ${part.id}`);
            assert.ok(sub.role.trim().length > 10, `Missing subcomponent role description in ${part.id}:${sub.id}`);
            assert.ok(sub.priceUsd > 0, `Expected positive subcomponent price in ${part.id}:${sub.id}`);
            subSum += sub.priceUsd;
          }
          assert.equal(entry.priceUsd, subSum, `Price mismatch on ${part.id}`);
        }
      }
    }
  } finally {
    disposeStudioMaterials(materials);
  }
});

test('all 9 bikes and trikes register steering rigs and explicit batteries in both 1P and 2P modes', () => {
  const g = globalThis as unknown as { document?: unknown };
  if (typeof g.document === 'undefined') {
    const noopCtx = new Proxy(
      {
        fillStyle: '#000',
        strokeStyle: '#000',
        lineWidth: 1,
        font: '12px sans-serif',
        textAlign: 'left',
        textBaseline: 'alphabetic',
        createLinearGradient: () => ({ addColorStop: () => undefined }),
        createRadialGradient: () => ({ addColorStop: () => undefined }),
      },
      { get: (t, p) => (p in t ? (t as Record<string | symbol, unknown>)[p] : () => undefined) }
    );
    g.document = {
      createElement: () => ({ width: 256, height: 256, getContext: () => noopCtx }),
    };
  }

  const materials = createStudioMaterials(1);
  try {
    for (const twoSeaterMode of [false, true]) {
      for (const modelId of MODEL_ORDER) {
        const steeringTargets: SteeringTargetSpec[] = [];
        const partIds: string[] = [];
        const root = new THREE.Group();
        const ctx: BuildContext = {
          mat: materials,
          lightsOn: false,
          twoSeaterMode,
          registerPart: (id, _n, _c, _d, group) => {
            root.add(group);
            partIds.push(id);
          },
          addSteeringTarget: (spec) => steeringTargets.push(spec),
          setFrontWheelSpin: () => undefined,
          setRearWheelSpin: () => undefined,
          setCrankSpin: () => undefined,
          addPedalCounter: () => undefined,
          addHeadlightLens: () => undefined,
          addTaillightLens: () => undefined,
          setHeadlightBeam: () => undefined,
        };

        if (modelId === 'wheel_00') buildStructuralWheel00(ctx);
        else if (modelId === 'scrambler_01') buildTamobykeT73(ctx);
        else if (modelId === 'cruiser_02') buildBigniuChopper(ctx);
        else if (modelId === 'moped_03') buildS7Moped(ctx);
        else if (modelId === 'pitbike_04') buildMT1DirtBike(ctx);
        else if (modelId === 'cargo_05') buildAWWCargoMoped(ctx);
        else if (modelId === 'rtrike_06') buildAVReverseTrike(ctx);
        else if (modelId === 'rtrike_07') buildStealthTrike(ctx);
        else if (modelId === 'hubless_09') buildVergeTS(ctx);
        else buildGekkoTrike(ctx);

        if (modelId === 'cruiser_02') {
          assert.ok(
            !partIds.includes('m02_battery') && partIds.includes('m02_rear_wheel'),
            `Expected open-frame Cruiser with structural wheel battery (no m02_battery) on ${modelId}`
          );
        } else {
          assert.ok(
            partIds.some((id) => id.includes('battery')),
            `Expected an explicit battery part on ${modelId} (twoSeater=${twoSeaterMode})`
          );
        }
        if (modelId !== 'wheel_00') {
          assert.ok(
            steeringTargets.length >= 3,
            `Expected >= 3 steerable subassemblies on ${modelId} (twoSeater=${twoSeaterMode}), got ${steeringTargets.length}`
          );
        }

        const steerAxis = new THREE.Vector3();
        const steerQuat = new THREE.Quaternion();
        const steerPivot = new THREE.Vector3();
        for (const t of steeringTargets) {
          const angle = ((24 * Math.PI) / 180) * (t.gain ?? 1);
          steerAxis.set(t.axisLocal[0], t.axisLocal[1], t.axisLocal[2]);
          assert.ok(Math.abs(steerAxis.length() - 1) < 1e-3, `Expected normalized axis on ${modelId}`);
          steerQuat.setFromAxisAngle(steerAxis, angle);
          steerPivot.set(t.pivotLocal[0], t.pivotLocal[1], t.pivotLocal[2]);
          t.group.quaternion.copy(steerQuat);
          t.group.position.copy(steerPivot).applyQuaternion(steerQuat).negate().add(steerPivot);
          assert.ok(Number.isFinite(t.group.position.x) && Number.isFinite(t.group.quaternion.w));
        }
      }
    }
  } finally {
    disposeStudioMaterials(materials);
  }
});
