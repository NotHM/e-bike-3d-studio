import type { PartCategory, ProjectedCallout } from '../types/studio';

export interface RawProjectedAnchor {
  id: string;
  partId: string;
  tier: 'part' | 'subpart';
  label: string;
  detail?: string;
  priceUsd?: number;
  category: PartCategory;
  anchorX: number;
  anchorY: number;
  /** Optional projected 2D outward bias vector (unit or scaled) */
  biasX?: number;
  biasY?: number;
  depth: number;
  selected: boolean;
  dimmed: boolean;
}

export interface LabelLayoutViewport {
  width: number;
  height: number;
  marginTop?: number;
  marginBottom?: number;
  marginLeft?: number;
  marginRight?: number;
}

interface LayoutNode {
  raw: RawProjectedAnchor;
  x: number;
  y: number;
  w: number;
  h: number;
  homeX: number;
  homeY: number;
}

function estimatePillSize(label: string, tier: 'part' | 'subpart'): { w: number; h: number } {
  const charW = tier === 'part' ? 6.6 : 5.9;
  const padX = tier === 'part' ? 24 : 18;
  const w = Math.max(tier === 'part' ? 64 : 52, Math.min(210, Math.round(label.length * charW + padX)));
  const h = tier === 'part' ? 24 : 20;
  return { w, h };
}

/**
 * Pure deterministic 2D callout layout solver:
 * - Fans callouts radially outward from the projected model centroid (honoring optional leader biases).
 * - Resolves pill-to-pill bounding-box overlaps over multiple relaxation passes.
 * - Clamps every pill cleanly inside viewport safe margins (clearing TopBar, ControlDock, and Drawer).
 * - Computes crisp orthogonal elbow bend coordinates for technical CAD SVG leader lines.
 */
export function layoutCalloutLabels(
  anchors: RawProjectedAnchor[],
  viewport: LabelLayoutViewport
): ProjectedCallout[] {
  if (anchors.length === 0 || viewport.width < 120 || viewport.height < 120) return [];

  const mTop = viewport.marginTop ?? 70;
  const mBottom = viewport.marginBottom ?? 82;
  const mLeft = viewport.marginLeft ?? 16;
  const mRight = viewport.marginRight ?? 16;

  const minX = mLeft;
  const maxX = Math.max(minX + 80, viewport.width - mRight);
  const minY = mTop;
  const maxY = Math.max(minY + 60, viewport.height - mBottom);

  // Centroid of visible projected anchors (used to push labels cleanly outward from bike core)
  let cx = 0;
  let cy = 0;
  for (const a of anchors) {
    cx += a.anchorX;
    cy += a.anchorY;
  }
  cx /= anchors.length;
  cy /= anchors.length;

  const nodes: LayoutNode[] = anchors.map((raw, idx) => {
    const { w, h } = estimatePillSize(raw.label, raw.tier);
    let dx = raw.biasX ?? raw.anchorX - cx;
    let dy = raw.biasY ?? raw.anchorY - cy;
    const len = Math.hypot(dx, dy);
    if (len < 1e-3) {
      const fallbackAngle = (idx / Math.max(1, anchors.length)) * Math.PI * 2 - Math.PI * 0.5;
      dx = Math.cos(fallbackAngle);
      dy = Math.sin(fallbackAngle);
    } else {
      dx /= len;
      dy /= len;
    }

    const offsetDist = raw.tier === 'part' ? 38 : 30;
    const homeX = Math.max(minX + w * 0.5, Math.min(maxX - w * 0.5, raw.anchorX + dx * offsetDist));
    const homeY = Math.max(minY + h * 0.5, Math.min(maxY - h * 0.5, raw.anchorY + dy * offsetDist));

    return {
      raw,
      x: homeX,
      y: homeY,
      w,
      h,
      homeX,
      homeY,
    };
  });

  // Sort deterministically top-to-bottom so tie-breaking never flickers frame-to-frame
  nodes.sort((a, b) => a.y - b.y || a.x - b.x || a.raw.id.localeCompare(b.raw.id));

  const pad = 5;
  const iterations = nodes.length > 20 ? 24 : 18;

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const minDx = (a.w + b.w) * 0.5 + pad;
        const minDy = (a.h + b.h) * 0.5 + pad;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const overlapX = minDx - Math.abs(dx);
        const overlapY = minDy - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          // Push primarily along Y for compact vertical stacking, fallback to X when rows are tight
          if (overlapY <= overlapX * 1.35) {
            const sy = dy >= 0 ? 1 : -1;
            const push = overlapY * 0.54;
            a.y -= sy * push;
            b.y += sy * push;
            // Subtle horizontal separation if directly stacked
            if (Math.abs(dx) < 8) {
              const sx = i % 2 === 0 ? -1 : 1;
              a.x += sx * 2.5;
              b.x -= sx * 2.5;
            }
          } else {
            const sx = dx >= 0 ? 1 : -1;
            const push = overlapX * 0.52;
            a.x -= sx * push;
            b.x += sx * push;
          }
        }
      }
    }

    // Gentle spring back toward home anchor during early passes; pure overlap-clearing in final 5 passes
    const spring = iter < iterations - 6 ? 0.08 : iter < iterations - 4 ? 0.02 : 0;
    for (const n of nodes) {
      if (spring > 0) {
        n.x += (n.homeX - n.x) * spring;
        n.y += (n.homeY - n.y) * spring;
      }
      const hw = n.w * 0.5;
      const hh = n.h * 0.5;
      if (n.x < minX + hw) n.x = minX + hw;
      if (n.x > maxX - hw) n.x = maxX - hw;
      if (n.y < minY + hh) n.y = minY + hh;
      if (n.y > maxY - hh) n.y = maxY - hh;
    }
  }

  return nodes.map((n) => {
    const isRight = n.x >= n.raw.anchorX;
    const edgeX = isRight ? n.x - n.w * 0.5 : n.x + n.w * 0.5;
    // Crisp 45-degree-style orthogonal CAD elbow point between anchor dot and pill edge
    const dx = edgeX - n.raw.anchorX;
    const dy = n.y - n.raw.anchorY;
    const diag = Math.min(Math.abs(dx) * 0.45, Math.abs(dy));
    const elbowX = n.raw.anchorX + Math.sign(dx || (isRight ? 1 : -1)) * diag;
    const elbowY = n.y;

    return {
      id: n.raw.id,
      partId: n.raw.partId,
      tier: n.raw.tier,
      label: n.raw.label,
      detail: n.raw.detail,
      priceUsd: n.raw.priceUsd,
      category: n.raw.category,
      anchorX: Math.round(n.raw.anchorX * 10) / 10,
      anchorY: Math.round(n.raw.anchorY * 10) / 10,
      labelX: Math.round(n.x * 10) / 10,
      labelY: Math.round(n.y * 10) / 10,
      elbowX: Math.round(elbowX * 10) / 10,
      elbowY: Math.round(elbowY * 10) / 10,
      width: n.w,
      height: n.h,
      align: isRight ? 'left' : 'right',
      depth: n.raw.depth,
      selected: n.raw.selected,
      dimmed: n.raw.dimmed,
    };
  });
}
