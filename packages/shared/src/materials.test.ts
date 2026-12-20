import { describe, expect, it } from 'vitest';
import { estimateMaterials, splitYarnByColour, YARN_WEIGHT_SPECS } from './materials.js';

describe('material calculator engine', () => {
  it('estimates yarn length, grams, skeins, notions, and exact integer paise INR cost', () => {
    const result = estimateMaterials({
      yarnWeight: 'worsted',
      totalStitches: 2000,
      metersPerSkein: 100,
      gramsPerSkein: 100,
      bufferPercent: 10,
      pricePerSkeinPaise: 24950,
    });

    // 2000 * 4.8cm / 100 = 96m; default buffer 10% = ceil(9.6) = 10m; total = 106m -> 2 skeins
    expect(result.baseMeters).toBe(96);
    expect(result.bufferMeters).toBe(10);
    expect(result.totalMeters).toBe(106);
    expect(result.totalGrams).toBe(106);
    expect(result.skeinsNeeded).toBe(2);
    expect(result.estimatedCost).toEqual({ amountPaise: 49900, currency: 'INR' });
    expect(result.recommendedHookRange).toBe('5–6 mm');
    expect(result.notions.length).toBeGreaterThan(0);

    const perColour = splitYarnByColour(result.totalMeters, result.totalGrams, [
      { colourLabel: 'Dusty Rose', hex: '#D99BA6', sharePercent: 60 },
      { colourLabel: 'Ivory', hex: '#FFF9F2', sharePercent: 40 },
    ]);
    expect(perColour[0]?.meters).toBe(64);
    expect(perColour[1]?.grams).toBe(43);
  });

  it('rejects negative prices or invalid buffer percentages', () => {
    expect(() =>
      estimateMaterials({
        yarnWeight: 'dk',
        totalStitches: 100,
        metersPerSkein: YARN_WEIGHT_SPECS.dk.typicalMetersPerSkein,
        bufferPercent: 80,
        pricePerSkeinPaise: 15000,
      }),
    ).toThrow();
    expect(() =>
      estimateMaterials({
        yarnWeight: 'dk',
        totalStitches: 100,
        metersPerSkein: 240,
        bufferPercent: 10,
        pricePerSkeinPaise: -50,
      }),
    ).toThrow();
  });
});
