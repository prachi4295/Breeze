import {
  getStitchDefinition,
  type PatternPart,
  type StitchCode,
} from '@crochet-studio/shared';

export interface StitchNode3D {
  id: string;
  partId: string;
  rowIndex: number;
  stitchIndexInRow: number;
  globalIndex: number;
  code: StitchCode;
  position: [number, number, number];
  rotationY: number;
  height: number;
  radius: number;
  colorHex: string;
}

export interface ProceduralLayoutResult {
  nodes: StitchNode3D[];
  totalRows: number;
  totalStitches: number;
  boundingRadius: number;
}

function expandRowStitches(part: PatternPart): Array<{ rowIndex: number; code: StitchCode }> {
  const expanded: Array<{ rowIndex: number; code: StitchCode }> = [];

  for (const row of part.rows) {
    // Expand repeat groups deterministically.
    const repeats = new Map<string, StitchCode[]>();
    const nonRepeat: StitchCode[] = [];

    for (const step of row.steps) {
      if (step.repeatGroup) {
        const key = `${step.repeatGroup.times}|${step.repeatGroup.label ?? ''}`;
        const list = repeats.get(key) ?? [];
        for (let c = 0; c < step.count; c++) {
          list.push(step.stitch);
        }
        repeats.set(key, list);
      } else {
        for (let c = 0; c < step.count; c++) {
          nonRepeat.push(step.stitch);
        }
      }
    }

    for (const code of nonRepeat) {
      expanded.push({ rowIndex: row.index, code });
    }

    for (const [key, groupCodes] of repeats.entries()) {
      const times = Number.parseInt(key.split('|')[0] ?? '1', 10);
      for (let t = 0; t < times; t++) {
        for (const code of groupCodes) {
          expanded.push({ rowIndex: row.index, code });
        }
      }
    }
  }

  return expanded;
}

/**
 * Pure procedural 3D stitch coordinate generator (NO physics engine).
 * Converts a PatternPart into deterministic 3D torus/loop node coordinates
 * for React Three Fiber rendering and the accessible 2D/text fallback.
 */
export function buildProceduralLayout(part: PatternPart): ProceduralLayoutResult {
  const baseColor = part.colorHex ?? '#D99BA6';
  const flatStitches = expandRowStitches(part);
  const byRow = new Map<number, StitchCode[]>();

  for (const item of flatStitches) {
    const list = byRow.get(item.rowIndex) ?? [];
    list.push(item.code);
    byRow.set(item.rowIndex, list);
  }

  const rowIndices = Array.from(byRow.keys()).sort((a, b) => a - b);
  const nodes: StitchNode3D[] = [];
  let globalIndex = 0;
  let maxDist = 1;
  let yCursor = 0;

  const stitchSpacing = 0.42;
  const ringStep = 0.44;

  for (let rIdx = 0; rIdx < rowIndices.length; rIdx++) {
    const rowIndex = rowIndices[rIdx] ?? rIdx + 1;
    const codes = byRow.get(rowIndex) ?? [];
    const count = Math.max(1, codes.length);
    const avgHeight =
      codes.reduce((sum, code) => sum + getStitchDefinition(code).heightUnits, 0) / count;

    if (part.construction === 'flat') {
      const rowWidth = (count - 1) * stitchSpacing;
      const reverse = rIdx % 2 === 1;

      for (let sIdx = 0; sIdx < codes.length; sIdx++) {
        const code = codes[sIdx] ?? 'sc';
        const def = getStitchDefinition(code);
        const col = reverse ? count - 1 - sIdx : sIdx;
        const x = col * stitchSpacing - rowWidth / 2;
        const y = yCursor + def.heightUnits * 0.16;
        const z = (rIdx % 2) * 0.04;
        const dist = Math.hypot(x, y, z);
        if (dist > maxDist) maxDist = dist;

        nodes.push({
          id: `${part.id}-r${rowIndex}-s${sIdx}`,
          partId: part.id,
          rowIndex,
          stitchIndexInRow: sIdx,
          globalIndex,
          code,
          position: [x, y, z],
          rotationY: reverse ? Math.PI : 0,
          height: def.heightUnits * 0.24 + 0.1,
          radius: 0.14,
          colorHex: baseColor,
        });
        globalIndex += 1;
      }
      yCursor += Math.max(0.28, avgHeight * 0.32);
    } else {
      // Spiral or concentric round construction in XZ plane with subtle lift
      const baseRadius = (rIdx + 0.65) * ringStep;

      for (let sIdx = 0; sIdx < codes.length; sIdx++) {
        const code = codes[sIdx] ?? 'sc';
        const def = getStitchDefinition(code);
        const t = sIdx / count;
        const angle = t * Math.PI * 2 + rIdx * 0.2;
        const spiralOffset = part.construction === 'spiral' ? t * ringStep * 0.85 : 0;
        const r = code === 'mr' ? 0.08 : baseRadius + spiralOffset;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        const y =
          part.construction === 'spiral'
            ? rIdx * 0.12 + t * 0.08
            : rIdx * 0.14;
        const dist = Math.hypot(x, y, z);
        if (dist > maxDist) maxDist = dist;

        nodes.push({
          id: `${part.id}-r${rowIndex}-s${sIdx}`,
          partId: part.id,
          rowIndex,
          stitchIndexInRow: sIdx,
          globalIndex,
          code,
          position: [x, y, z],
          rotationY: -angle + Math.PI / 2,
          height: def.heightUnits * 0.22 + 0.09,
          radius: code === 'mr' ? 0.12 : code === 'inc' ? 0.165 : 0.135,
          colorHex: baseColor,
        });
        globalIndex += 1;
      }
    }
  }

  return {
    nodes,
    totalRows: rowIndices.length,
    totalStitches: nodes.length,
    boundingRadius: maxDist + 0.5,
  };
}
