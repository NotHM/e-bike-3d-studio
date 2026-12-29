import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { MODEL_ORDER } from '../../src/data/models';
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
import {
  smoothstep01,
  type BuildContext,
  type LabelAnchorSpec,
  type SubgroupExplodeSpec,
  type Vec3Tuple,
  type WheelViewState,
} from '../../src/three/geometryHelpers';
import { createStudioMaterials, disposeStudioMaterials } from '../../src/three/materials';
import type { BikeModelId, PartCategory } from '../../src/types/studio';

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
        measureText: (txt: string) => ({ width: txt.length * 8 }),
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
        return { width: 256, height: 256, getContext: () => makeNoopCtx() };
      }
      return {};
    },
  };
}

const BUILDERS: Record<BikeModelId, (ctx: BuildContext) => void> = {
  wheel_00: buildStructuralWheel00,
  scrambler_01: buildTamobykeT73,
  cruiser_02: buildBigniuChopper,
  moped_03: buildS7Moped,
  pitbike_04: buildMT1DirtBike,
  cargo_05: buildAWWCargoMoped,
  rtrike_06: buildAVReverseTrike,
  rtrike_07: buildStealthTrike,
  rtrike_08: buildGekkoTrike,
  hubless_09: buildVergeTS,
};

const BANNED_BRAND_RE =
  /tamobyke|bigniu|gekko|verge|aww|schwalbe|ohlins|öhlins|sram|boa-g|bosozoku|\bhp\b/i;

function buildForExplodeAndLabelCheck(modelId: BikeModelId) {
  installHeadlessCanvasShim();
  const mat = createStudioMaterials(1);
  const root = new THREE.Group();
  const parts: Array<{
    id: string;
    name: string;
    category: PartCategory;
    group: THREE.Group;
    basePos: THREE.Vector3;
    explodeVec: THREE.Vector3;
  }> = [];
  const labelAnchors: LabelAnchorSpec[] = [];
  const subgroupExplodes: SubgroupExplodeSpec[] = [];
  const explodeCallbacks: Array<(r: number) => void> = [];
  const viewStateCallbacks: Array<(state: WheelViewState) => void> = [];
  let lightsOnState = false;
  let cutawayOnState = false;

  const ctx: BuildContext = {
    mat,
    registerPart: (id, name, category, _desc, group, explodeVec: Vec3Tuple) => {
      root.add(group);
      parts.push({
        id,
        name,
        category,
        group,
        basePos: group.position.clone(),
        explodeVec: new THREE.Vector3(...explodeVec),
      });
    },
    setFrontWheelSpin: () => undefined,
    setRearWheelSpin: () => undefined,
    addFrontWheelSpin: () => undefined,
    addRearWheelSpin: () => undefined,
    addAnimatedCallback: () => undefined,
    addSteeringTarget: () => undefined,
    addCompartmentTarget: () => undefined,
    addLabelAnchor: (spec) => labelAnchors.push(spec),
    addSubgroupExplode: (spec) => subgroupExplodes.push(spec),
    setCrankSpin: () => undefined,
    addPedalCounter: () => undefined,
    addHeadlightLens: () => undefined,
    addTaillightLens: () => undefined,
    setHeadlightBeam: () => undefined,
    addExplodeCallback: (fn) => explodeCallbacks.push(fn),
    addViewStateCallback: (fn) => viewStateCallbacks.push(fn),
    getLightsOn: () => lightsOnState,
    getCutawayOn: () => cutawayOnState,
    lightsOn: false,
    twoSeaterMode: false,
    structuralHubMode: true,
  };

  BUILDERS[modelId](ctx);

  const setViewState = (patch: Partial<WheelViewState>) => {
    if (patch.lightsOn !== undefined) lightsOnState = patch.lightsOn;
    if (patch.cutawayOn !== undefined) cutawayOnState = patch.cutawayOn;
    const full: WheelViewState = {
      cutawayOn: cutawayOnState,
      explodeRatio: patch.explodeRatio ?? 0,
      compartmentOpen: patch.compartmentOpen ?? 0,
      lightsOn: lightsOnState,
      selectedPartId: patch.selectedPartId ?? null,
    };
    for (const cb of viewStateCallbacks) cb(full);
    root.updateMatrixWorld(true);
  };

  const applyExplode = (ratio: number) => {
    const isWheelOnly = modelId === 'wheel_00';
    const macroRatio = isWheelOnly ? ratio : smoothstep01(0.0, 0.58, ratio);
    const detailRatio = isWheelOnly ? ratio : smoothstep01(0.38, 1.0, ratio);
    root.position.y = isWheelOnly ? 0 : 0.34 * macroRatio;
    for (const p of parts) {
      p.group.position.copy(p.basePos).addScaledVector(p.explodeVec, macroRatio);
    }
    for (const sub of subgroupExplodes) {
      const f = sub.stage === 'macro' ? macroRatio : detailRatio;
      sub.group.position.set(
        sub.restPos[0] + sub.offset[0] * f,
        sub.restPos[1] + sub.offset[1] * f,
        sub.restPos[2] + sub.offset[2] * f
      );
    }
    for (const cb of explodeCallbacks) cb(ratio);
    setViewState({ explodeRatio: ratio });
    root.updateMatrixWorld(true);
  };

  return {
    root,
    parts,
    labelAnchors,
    subgroupExplodes,
    applyExplode,
    setViewState,
    dispose: () => disposeStudioMaterials(mat),
  };
}

for (const modelId of MODEL_ORDER) {
  test(`${modelId}: zero floor sink at 100% explode, split lighting separation, and white-labeled wheel/frame callouts`, () => {
    const rig = buildForExplodeAndLabelCheck(modelId);
    try {
      const isWheelOnly = modelId === 'wheel_00';

      // 1. Check rest-pose (0%) label anchor validity & white-label compliance
      rig.applyExplode(0);
      const worldPt = new THREE.Vector3();
      for (const a of rig.labelAnchors) {
        assert.equal(BANNED_BRAND_RE.test(a.id), false, `White-label violation in anchor id ${a.id}`);
        assert.equal(BANNED_BRAND_RE.test(a.label), false, `White-label violation in label "${a.label}"`);
        if (a.detail) {
          assert.equal(BANNED_BRAND_RE.test(a.detail), false, `White-label violation in detail "${a.detail}"`);
        }

        worldPt.set(a.localOffset[0], a.localOffset[1], a.localOffset[2]);
        a.targetObject.localToWorld(worldPt);
        assert.ok(
          Number.isFinite(worldPt.x) && Number.isFinite(worldPt.y) && Number.isFinite(worldPt.z),
          `Non-finite rest anchor ${a.id}`
        );
      }

      const computeSolidBox = (group: THREE.Object3D): THREE.Box3 => {
        const b = new THREE.Box3();
        group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh && !obj.userData.isNonSolidHelper && !obj.userData.isDecal) {
            b.expandByObject(obj);
          }
        });
        return b;
      };

      const isVisibleInTree = (obj: THREE.Object3D): boolean => {
        let cur: THREE.Object3D | null = obj;
        while (cur) {
          if (!cur.visible) return false;
          cur = cur.parent;
        }
        return true;
      };

      // 1b. Verify internal wheel layers are hidden by default at rest (Cutaway=OFF, Explode=0%)
      if (isWheelOnly) {
        const internalIds = [
          'w00_battery_anode',
          'w00_electrolyte',
          'w00_cathode',
          'w00_halbach_rotor',
          'w00_stator_coils',
          'w00_bms_pcb',
          'w00_brake_disc',
        ];
        for (const id of internalIds) {
          const anchor = rig.labelAnchors.find((a) => a.partId === id);
          assert.ok(anchor, `Missing anchor for ${id}`);
          assert.equal(
            isVisibleInTree(anchor.targetObject),
            false,
            `${id} must be sealed/hidden by default at rest`
          );
        }

        // Lights OFF by default: zero PointLight intensity and zero glowing halos
        const ledPart = rig.parts.find((p) => p.id === 'w00_led_halos');
        assert.ok(ledPart);
        let ptCount = 0;
        ledPart.group.traverse((o) => {
          if ((o as THREE.PointLight).isPointLight) {
            ptCount++;
            assert.equal((o as THREE.PointLight).intensity, 0, 'LED PointLight must be 0 when Lights = OFF');
          }
        });
        assert.ok(ptCount >= 1, 'Expected localized rim PointLights on wheel_00');

        // Single continuous axle-exit cable (zero detached floating extLead stick beyond x > 0.085m)
        const cablePart = rig.parts.find((p) => p.id === 'w00_cassette');
        assert.ok(cablePart);
        const cableBox = new THREE.Box3().setFromObject(cablePart.group);
        assert.ok(
          cableBox.max.x < 0.095,
          `Detached cable lead detected on w00_cassette (maxX=${cableBox.max.x.toFixed(3)}m)`
        );

        // Toggle Lights ON -> controlled crimson illumination
        rig.setViewState({ lightsOn: true });
        ledPart.group.traverse((o) => {
          if ((o as THREE.PointLight).isPointLight) {
            const inten = (o as THREE.PointLight).intensity;
            assert.ok(inten > 0.2 && inten <= 0.6, `Expected controlled LED PointLight intensity (0.2..0.6), got ${inten}`);
          }
        });
        rig.setViewState({ lightsOn: false });

        // Toggle Open Bays -> hub internals revealed while rim stack stays sealed
        rig.setViewState({ compartmentOpen: 0.6 });
        const bmsAnchor = rig.labelAnchors.find((a) => a.partId === 'w00_bms_pcb')!;
        const anodeAnchor = rig.labelAnchors.find((a) => a.partId === 'w00_battery_anode')!;
        assert.equal(isVisibleInTree(bmsAnchor.targetObject), true, 'Open Bays should reveal hub BMS');
        assert.equal(isVisibleInTree(anodeAnchor.targetObject), false, 'Open Bays should keep rim battery sealed');
        rig.setViewState({ compartmentOpen: 0 });

        // Toggle Cutaway ON -> all internal rim & hub layers revealed!
        rig.setViewState({ cutawayOn: true });
        for (const id of internalIds) {
          const anchor = rig.labelAnchors.find((a) => a.partId === id)!;
          assert.equal(isVisibleInTree(anchor.targetObject), true, `${id} should be visible when Cutaway = ON`);
        }
        rig.setViewState({ cutawayOn: false });
      } else {
        // On bikes, internal wheel battery layers must also be hidden at rest and revealed on Cutaway!
        const wheelBatteryAnchors = rig.labelAnchors.filter(
          (a) =>
            a.id.includes('_lbl_anode') ||
            a.id.includes('_lbl_electrolyte') ||
            a.id.includes('_lbl_cathode') ||
            a.id.includes('_lbl_rim_anode')
        );
        assert.ok(wheelBatteryAnchors.length > 0, `${modelId} missing structural wheel battery anchors`);
        for (const a of wheelBatteryAnchors) {
          assert.equal(
            isVisibleInTree(a.targetObject),
            false,
            `${modelId}:${a.id} must be hidden by default at rest`
          );
        }
        rig.setViewState({ cutawayOn: true });
        for (const a of wheelBatteryAnchors) {
          assert.equal(
            isVisibleInTree(a.targetObject),
            true,
            `${modelId}:${a.id} must reveal when Cutaway = ON`
          );
        }
        rig.setViewState({ cutawayOn: false });
      }

      // Capture rest-pose headlight/taillight span and wheel Z-spans
      const lightsPart = rig.parts.find((p) => p.id.endsWith('_lights'));
      const lightsRestBox = lightsPart ? computeSolidBox(lightsPart.group) : null;
      const wheelParts = rig.parts.filter((p) => p.id.includes('wheel'));
      const wheelRestSpanZ = new Map<string, number>();
      for (const wp of wheelParts) {
        const b = computeSolidBox(wp.group);
        wheelRestSpanZ.set(wp.id, b.max.z - b.min.z);
      }

      // 2. Apply full 100% 2-stage explode (including +0.34m chassis lift on bikes)
      rig.applyExplode(1.0);

      // Zero solid part meshes may sink below floor y = 0
      const box = new THREE.Box3();
      for (const p of rig.parts) {
        p.group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh && !obj.userData.isNonSolidHelper && !obj.userData.isDecal) {
            box.setFromObject(obj);
            if (!box.isEmpty()) {
              assert.ok(
                box.min.y >= -0.015,
                `${modelId}:${p.id} sank below floor at 100% explode (minY=${box.min.y.toFixed(3)}m)`
              );
            }
          }
        });
      }

      // All label anchors remain finite at 100% explode
      for (const a of rig.labelAnchors) {
        worldPt.set(a.localOffset[0], a.localOffset[1], a.localOffset[2]);
        a.targetObject.localToWorld(worldPt);
        assert.ok(
          Number.isFinite(worldPt.x) && Number.isFinite(worldPt.y) && Number.isFinite(worldPt.z),
          `Non-finite exploded anchor ${a.id}`
        );
      }

      if (isWheelOnly) {
        const partAnchors = rig.labelAnchors.filter((a) => a.tier === 'part');
        assert.ok(partAnchors.length >= 14, `Expected >=14 wheel_00 part anchors, got ${partAnchors.length}`);
      } else {
        assert.ok(rig.parts.length >= 9, `Expected >=9 parts on ${modelId}, got ${rig.parts.length}`);
        const subparts = rig.labelAnchors.filter((a) => a.tier === 'subpart');
        assert.ok(
          subparts.length >= 18,
          `Expected >=18 subpart anchors on ${modelId}, got ${subparts.length}`
        );

        assert.ok(
          subparts.some((a) => a.partId.includes('wheel')),
          `${modelId} missing wheel subpart anchors`
        );
        assert.ok(
          subparts.some((a) => a.partId.endsWith('_frame')),
          `${modelId} missing frame subpart anchors`
        );

        // Stage-2 wheel axial explodes must physically widen wheel layers along Z on every bike
        let maxWheelAxialGain = 0;
        for (const wp of wheelParts) {
          const restZ = wheelRestSpanZ.get(wp.id) ?? 0;
          const expB = computeSolidBox(wp.group);
          const gain = expB.max.z - expB.min.z - restZ;
          if (gain > maxWheelAxialGain) maxWheelAxialGain = gain;
        }
        assert.ok(
          maxWheelAxialGain >= 0.15,
          `${modelId} wheel layers did not separate axially in Stage 2 (maxGainZ=${maxWheelAxialGain.toFixed(3)}m)`
        );

        // Split lights check: headlight goes forward (+X) and taillight goes rearward (-X)
        if (lightsPart && lightsRestBox) {
          const expBox = computeSolidBox(lightsPart.group);
          const restSpan = lightsRestBox.max.x - lightsRestBox.min.x;
          const expSpan = expBox.max.x - expBox.min.x;
          assert.ok(
            expSpan - restSpan >= 0.65,
            `${modelId}: lights did not split front/rear cleanly (deltaSpan=${(expSpan - restSpan).toFixed(3)}m)`
          );
        }
      }
    } finally {
      rig.dispose();
    }
  });
}
