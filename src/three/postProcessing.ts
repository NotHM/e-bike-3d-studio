import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { RenderQualityTier } from '../types/studio';

/**
 * Selective HDR Post-Processing Pipeline for Sparky v4.
 *
 * Uses a HalfFloatType MSAA (4x) EffectComposer stack:
 *   RenderPass -> optional GTAOPass ('ultra' only) -> Selective UnrealBloomPass -> OutputPass
 *
 * Strictly selective bloom threshold (1.08) ensures ONLY HDR emissives > 1.08 (active LED
 * lenses, RGB accents, critical stress sleeves) bloom while pearl-white fairings never wash out.
 * Preserves `renderer.localClippingEnabled` (for 90° structural wheel cutaways) and cleanly
 * bypasses directly to `renderer.render()` on software WebGL or performance mode without bloom.
 */
export class StudioPostPipeline {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;

  private quality: RenderQualityTier = 'balanced';
  private bloomEnabled = true;

  private renderTarget: THREE.WebGLRenderTarget | null = null;
  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private gtaoPass: GTAOPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private outputPass: OutputPass | null = null;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
    isSoftwareGl: boolean
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.isSoftwareGl = isSoftwareGl;

    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));

    if (!isSoftwareGl) {
      this.initComposer(w, h);
    }
    this.syncPasses();
  }

  private initComposer(width: number, height: number): void {
    const isWebGL2 = Boolean(this.renderer.capabilities?.isWebGL2);
    const maxSamples = isWebGL2 ? Math.min(4, this.renderer.capabilities.maxSamples || 4) : 0;

    this.renderTarget = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      samples: maxSamples,
    });
    this.composer = new EffectComposer(this.renderer, this.renderTarget);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(width, height);

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    // Optional Ground-Truth Ambient Occlusion pass (enabled strictly in 'ultra' quality)
    try {
      this.gtaoPass = new GTAOPass(this.scene, this.camera, width, height);
      this.gtaoPass.output = GTAOPass.OUTPUT.Default;
      this.gtaoPass.blendIntensity = 0.5;
      this.gtaoPass.updateGtaoMaterial({
        radius: 0.24,
        distanceExponent: 1.5,
        thickness: 0.35,
        distanceFallOff: 0.85,
        scale: 1.15,
        samples: 12,
        screenSpaceRadius: false,
      });
      this.gtaoPass.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 4,
        radiusExponent: 1,
        rings: 2,
        samples: 12,
      });
      this.gtaoPass.enabled = false;
      this.composer.addPass(this.gtaoPass);
    } catch {
      this.gtaoPass = null;
    }

    // Selective HDR UnrealBloomPass (threshold = 1.28 prevents white fairings & specular highlights from washing out!)
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.24, // strength
      0.32, // radius
      1.28 // strict HDR threshold > 1.25
    );
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
  }

  private shouldBypassComposer(): boolean {
    if (this.isSoftwareGl || !this.composer) return true;
    if (this.quality === 'performance' && !this.bloomEnabled) return true;
    // Also skip post blit if both GTAO and Bloom are disabled
    const wantGtao = this.quality === 'ultra' && Boolean(this.gtaoPass);
    return !this.bloomEnabled && !wantGtao;
  }

  private syncPasses(): void {
    if (this.gtaoPass) {
      this.gtaoPass.enabled = !this.isSoftwareGl && this.quality === 'ultra';
    }
    if (this.bloomPass) {
      this.bloomPass.enabled = !this.isSoftwareGl && this.bloomEnabled;
      this.bloomPass.threshold = 1.28;
      this.bloomPass.strength = this.quality === 'ultra' ? 0.28 : 0.24;
      this.bloomPass.radius = 0.32;
    }
  }

  public setQuality(quality: RenderQualityTier, bloomEnabled: boolean): void {
    this.quality = quality;
    this.bloomEnabled = bloomEnabled;
    this.syncPasses();
  }

  public setSize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (!this.composer) return;
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
  }

  public render(): void {
    if (this.shouldBypassComposer() || !this.composer) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Preserve localClippingEnabled across EffectComposer passes for 90° structural wheel cutaways!
    const prevLocalClipping = this.renderer.localClippingEnabled;
    this.renderer.localClippingEnabled = prevLocalClipping;
    try {
      this.composer.render();
    } finally {
      this.renderer.localClippingEnabled = prevLocalClipping;
    }
  }

  public dispose(): void {
    this.gtaoPass?.dispose();
    this.bloomPass?.dispose();
    this.outputPass?.dispose();
    this.renderPass?.dispose();
    this.composer?.dispose();
    this.renderTarget?.dispose();
    this.gtaoPass = null;
    this.bloomPass = null;
    this.outputPass = null;
    this.renderPass = null;
    this.composer = null;
    this.renderTarget = null;
  }
}
