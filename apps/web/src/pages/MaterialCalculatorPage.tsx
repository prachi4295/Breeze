import * as React from 'react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  estimateMaterials,
  formatMoneyINR,
  parseRupeesToPaise,
  splitYarnByColour,
  YARN_WEIGHT_SPECS,
  type YarnWeight,
} from '@crochet-studio/shared';
import { Calculator, ShoppingBag } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/common';

export function MaterialCalculatorPage(): React.JSX.Element {
  const [yarnWeight, setYarnWeight] = useState<YarnWeight>('worsted');
  const [totalStitches, setTotalStitches] = useState('1200');
  const [metersPerSkein, setMetersPerSkein] = useState(
    String(YARN_WEIGHT_SPECS.worsted.typicalMetersPerSkein),
  );
  const [gramsPerSkein, setGramsPerSkein] = useState('100');
  const [bufferPercent, setBufferPercent] = useState('10');
  const [priceRupees, setPriceRupees] = useState('249.50');

  const computed = useMemo(() => {
    try {
      const stitches = Number.parseInt(totalStitches, 10);
      const meters = Number.parseFloat(metersPerSkein);
      const grams = Number.parseFloat(gramsPerSkein);
      const buffer = Number.parseInt(bufferPercent, 10);
      const pricePaise = parseRupeesToPaise(priceRupees || '0');

      const estimate = estimateMaterials({
        yarnWeight,
        totalStitches: stitches,
        metersPerSkein: meters,
        gramsPerSkein: grams,
        bufferPercent: buffer,
        pricePerSkeinPaise: pricePaise,
      });

      const byColour = splitYarnByColour(estimate.totalMeters, estimate.totalGrams, [
        { colourLabel: 'Main Colour (Dusty Rose)', hex: '#D99BA6', sharePercent: 70 },
        { colourLabel: 'Accent Colour (Ivory)', hex: '#FFF9F2', sharePercent: 30 },
      ]);

      return { ok: true as const, estimate, byColour };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Invalid input values.',
      };
    }
  }, [yarnWeight, totalStitches, metersPerSkein, gramsPerSkein, bufferPercent, priceRupees]);

  const handleWeightChange = (next: YarnWeight): void => {
    setYarnWeight(next);
    setMetersPerSkein(String(YARN_WEIGHT_SPECS[next].typicalMetersPerSkein));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="sage">Estimate (+{bufferPercent}% safety margin)</Badge>
            <Badge variant="cream">Exact INR Integer Paise</Badge>
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-charcoal">
            Material Calculator
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Estimate yarn per colour (metres &amp; grams), hook size, notions, and exact INR cost.
          </p>
        </div>

        <Button asChild variant="secondary">
          <Link to="/marketplace">
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            Find these supplies
          </Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" aria-hidden="true" />
              Project Inputs
            </CardTitle>
            <CardDescription>
              Default safety margin is +10% (editable from 0% to 50%).
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-charcoal sm:col-span-2">
              Yarn Weight
              <select
                value={yarnWeight}
                onChange={(e) => handleWeightChange(e.target.value as YarnWeight)}
                className="mt-1 w-full rounded-xl border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
              >
                {Object.values(YARN_WEIGHT_SPECS).map((spec) => (
                  <option key={spec.code} value={spec.code}>
                    {spec.label} — Hook {spec.recommendedHookMinMm}–{spec.recommendedHookMaxMm} mm
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-charcoal">
              Total Stitches
              <input
                type="number"
                min="1"
                max="1000000"
                step="1"
                value={totalStitches}
                onChange={(e) => setTotalStitches(e.target.value)}
                className="mt-1 w-full rounded-xl border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
              />
            </label>

            <label className="block text-xs font-medium text-charcoal">
              Safety Margin (%)
              <input
                type="number"
                min="0"
                max="50"
                step="1"
                value={bufferPercent}
                onChange={(e) => setBufferPercent(e.target.value)}
                className="mt-1 w-full rounded-xl border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
              />
            </label>

            <label className="block text-xs font-medium text-charcoal">
              Meters per Skein
              <input
                type="number"
                min="1"
                max="5000"
                step="1"
                value={metersPerSkein}
                onChange={(e) => setMetersPerSkein(e.target.value)}
                className="mt-1 w-full rounded-xl border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
              />
            </label>

            <label className="block text-xs font-medium text-charcoal">
              Grams per Skein
              <input
                type="number"
                min="1"
                max="1000"
                step="1"
                value={gramsPerSkein}
                onChange={(e) => setGramsPerSkein(e.target.value)}
                className="mt-1 w-full rounded-xl border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
              />
            </label>

            <label className="block text-xs font-medium text-charcoal sm:col-span-2">
              Price per Skein (INR)
              <input
                type="text"
                inputMode="decimal"
                placeholder="249.50"
                value={priceRupees}
                onChange={(e) => setPriceRupees(e.target.value)}
                className="mt-1 w-full rounded-xl border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
              />
            </label>
          </CardContent>
        </Card>

        <Card className="bg-cream">
          <CardHeader>
            <CardTitle>Estimate Breakdown</CardTitle>
            <CardDescription>
              Formula: <code>ceil(stitches × cmPerSC / 100) × (1 + margin%)</code>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!computed.ok ? (
              <div role="alert" className="rounded-xl bg-muted-pink/70 px-4 py-3 text-sm text-charcoal">
                {computed.error}
              </div>
            ) : (
              <>
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-charcoal/10 bg-ivory p-3.5">
                    <dt className="text-xs text-charcoal-muted">Total Yarn (Estimate)</dt>
                    <dd className="mt-1 text-xl font-bold text-charcoal">
                      {computed.estimate.totalMeters} m · {computed.estimate.totalGrams} g
                    </dd>
                  </div>
                  <div className="rounded-xl border border-charcoal/10 bg-sage/50 p-3.5">
                    <dt className="text-xs text-charcoal">Estimated Cost ({computed.estimate.skeinsNeeded} skein(s))</dt>
                    <dd className="mt-1 text-xl font-bold text-charcoal">
                      {formatMoneyINR(computed.estimate.estimatedCost)}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-charcoal">Estimated Yarn per Colour</h3>
                  {computed.byColour.map((c) => (
                    <div
                      key={c.colourLabel}
                      className="flex items-center justify-between rounded-xl border border-charcoal/10 bg-ivory px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="h-4 w-4 rounded-full border border-charcoal/25"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.colourLabel} ({c.sharePercent}%)
                      </span>
                      <span className="font-semibold text-charcoal">
                        {c.meters} m · {c.grams} g
                      </span>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-charcoal/10 bg-lavender/40 p-3 text-xs text-charcoal">
                  <strong>Recommended Hook:</strong> {computed.estimate.recommendedHookRange}
                  <br />
                  <strong>Notions:</strong> {computed.estimate.notions.join(', ')}
                </div>

                <p className="text-[11px] text-charcoal-muted">
                  <strong>Assumptions:</strong> Single-crochet baseline length per stitch by yarn
                  weight; actual consumption varies with tension, stitch height, and swatch gauge.
                  Always buy an extra skein from the same dye lot for larger wearables.
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
