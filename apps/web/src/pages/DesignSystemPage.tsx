import * as React from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  EmptyState,
  ErrorState,
  Input,
  ProgressBar,
  Select,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/common';
import { useToastStore } from '@/stores/toastStore';

const SWATCHES = [
  { name: 'Ivory', hex: '#FFF9F2', role: 'Primary surface' },
  { name: 'Cream', hex: '#F7EFE5', role: 'Card surface' },
  { name: 'Dusty Rose', hex: '#D99BA6', role: 'Primary accent' },
  { name: 'Muted Pink', hex: '#EBC6CC', role: 'Soft highlight' },
  { name: 'Lavender', hex: '#DCD4EF', role: 'Secondary accent' },
  { name: 'Sage', hex: '#C7D4C0', role: 'Success surface' },
  { name: 'Charcoal', hex: '#343239', role: 'Body & heading text' },
] as const;

export function DesignSystemPage(): React.JSX.Element {
  const pushToast = useToastStore((s) => s.push);

  return (
    <div className="space-y-8 crochet-texture rounded-3xl p-4 sm:p-6">
      <div className="space-y-2">
        <Badge variant="lavender">Dev Only Route (/dev/design-system)</Badge>
        <h1 className="font-display text-3xl font-bold text-charcoal sm:text-4xl">
          Design System
        </h1>
        <p className="text-sm text-charcoal-muted">
          Self-hosted fonts: <strong>Playfair Display</strong> (headings) &amp;{' '}
          <strong>Inter</strong> (body). Charcoal text on pastel surfaces for WCAG AA contrast.
        </p>
      </div>

      <div className="crochet-divider" />

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-charcoal">Color Palette</h2>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {SWATCHES.map((swatch) => (
            <div
              key={swatch.hex}
              className="overflow-hidden rounded-2xl border border-charcoal/12 bg-ivory"
            >
              <div className="h-16" style={{ backgroundColor: swatch.hex }} />
              <div className="p-3 text-xs">
                <p className="font-semibold text-charcoal">{swatch.name}</p>
                <p className="font-mono text-charcoal-muted">{swatch.hex}</p>
                <p className="text-charcoal-muted">{swatch.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Buttons &amp; Badges</CardTitle>
            <CardDescription>Rounded tactile controls with visible focus rings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button>Default</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="accent">Accent</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button disabled>Disabled</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="cream">Cream</Badge>
              <Badge variant="rose">Rose</Badge>
              <Badge variant="lavender">Lavender</Badge>
              <Badge variant="sage">Sage</Badge>
              <Badge variant="charcoal">Charcoal</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Form Inputs &amp; ProgressBar</CardTitle>
            <CardDescription>Accessible labels, hints, and alert errors</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input label="Project Title" placeholder="Spiral Cotton Coaster" hint="Max 120 chars" />
            <Input
              label="With Validation Error"
              defaultValue="x"
              error="Must be at least 3 characters."
            />
            <Select label="Yarn Weight" defaultValue="worsted">
              <option value="dk">DK (3)</option>
              <option value="worsted">Worsted (4)</option>
              <option value="bulky">Bulky (5)</option>
            </Select>
            <ProgressBar value={68} label="Pattern Progress" />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Dialog, Tabs &amp; Toast</CardTitle>
            <CardDescription>Interactive overlay and notification primitives</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="secondary">Open Dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogTitle>Save Pattern Draft</DialogTitle>
                  <DialogDescription>
                    This modal uses Radix Dialog primitives with full keyboard trap and Escape
                    handling.
                  </DialogDescription>
                  <div className="mt-5 flex justify-end gap-2">
                    <DialogClose asChild>
                      <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button
                        onClick={() =>
                          pushToast({
                            title: 'Pattern saved',
                            description: 'Demo toast triggered from dialog.',
                            variant: 'success',
                          })
                        }
                      >
                        Confirm
                      </Button>
                    </DialogClose>
                  </div>
                </DialogContent>
              </Dialog>

              <Button
                variant="outline"
                onClick={() =>
                  pushToast({
                    title: 'Info Toast',
                    description: 'Self-hosted fonts loaded locally.',
                    variant: 'info',
                  })
                }
              >
                Trigger Info Toast
              </Button>
              <Button
                variant="accent"
                onClick={() =>
                  pushToast({
                    title: 'Error Toast',
                    description: 'Example validation notification.',
                    variant: 'error',
                  })
                }
              >
                Trigger Error Toast
              </Button>
            </div>

            <Tabs defaultValue="stitches">
              <TabsList>
                <TabsTrigger value="stitches">Stitches</TabsTrigger>
                <TabsTrigger value="yarn">Yarn</TabsTrigger>
                <TabsTrigger value="notes">Notes</TabsTrigger>
              </TabsList>
              <TabsContent value="stitches" className="text-sm text-charcoal-muted">
                US stitch definitions power validation and 3D layout.
              </TabsContent>
              <TabsContent value="yarn" className="text-sm text-charcoal-muted">
                Yarn weights map to recommended hook sizes and skein yardage.
              </TabsContent>
              <TabsContent value="notes" className="text-sm text-charcoal-muted">
                Keep personal tension and dye-lot notes with every project.
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Loading Skeletons</CardTitle>
            <CardDescription>Displayed while async queries resolve</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <EmptyState
          title="No saved patterns yet"
          description="Create your first pattern in Pattern Studio to see it listed here."
          action={<Button size="sm">Create Pattern</Button>}
        />
        <ErrorState
          message="Could not load dashboard metrics. Please try again."
          onRetry={() =>
            pushToast({ title: 'Retried', description: 'Triggered retry callback.', variant: 'info' })
          }
        />
      </section>
    </div>
  );
}
