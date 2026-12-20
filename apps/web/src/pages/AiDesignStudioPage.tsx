import * as React from 'react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CreateDesignRequestSchema,
  type AiDesignResult,
  type CreateDesignRequest,
  type DesignSize,
  type DesignStyle,
} from '@crochet-studio/shared';
import { Flag, FolderPlus, Loader2, ShieldAlert, Sparkles, Wand2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/common';
import { appConfig } from '@/config/env';
import { services } from '@/services';
import { useToastStore } from '@/stores/toastStore';

const PALETTE_SWATCHES = [
  { label: 'Dusty Rose', hex: '#D99BA6' },
  { label: 'Muted Pink', hex: '#EBC6CC' },
  { label: 'Lavender', hex: '#DCD4EF' },
  { label: 'Sage', hex: '#C7D4C0' },
  { label: 'Ivory', hex: '#FFF9F2' },
] as const;

export function AiDesignStudioPage(): React.JSX.Element {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const [jobState, setJobState] = useState<'idle' | 'queued' | 'polling' | 'completed'>('idle');
  const [gallery, setGallery] = useState<Array<{ id: string; result: AiDesignResult; style: DesignStyle; size: DesignSize }>>([]);
  const [selectedPalette, setSelectedPalette] = useState<string[]>(['#D99BA6', '#FFF9F2']);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CreateDesignRequest>({
    resolver: zodResolver(CreateDesignRequestSchema),
    defaultValues: {
      prompt: 'Pastel spiral coaster set inspired by rose petals',
      style: 'minimalist',
      colourPalette: ['#D99BA6', '#FFF9F2'],
      difficulty: 'beginner',
      size: 'small',
      ipAcknowledged: false,
    },
  });

  const togglePaletteSwatch = (hex: string): void => {
    const next = selectedPalette.includes(hex)
      ? selectedPalette.length > 1
        ? selectedPalette.filter((c) => c !== hex)
        : selectedPalette
      : selectedPalette.length < 5
        ? [...selectedPalette, hex]
        : selectedPalette;
    setSelectedPalette(next);
    setValue('colourPalette', next, { shouldValidate: true });
  };

  const onSubmit = async (values: CreateDesignRequest): Promise<void> => {
    if (!services.ai.isAvailable()) {
      pushToast({
        title: 'AWS Bedrock not deployed',
        description: services.ai.describeStatus(),
        variant: 'error',
      });
      return;
    }

    setJobState('queued');
    await new Promise((r) => window.setTimeout(r, 250));
    setJobState('polling');
    const result = await services.ai.generateDesign({
      prompt: values.prompt,
      construction: values.style === 'amigurumi_kawaii' ? 'spiral' : 'round',
      difficulty: values.difficulty,
      yarnWeight: values.size === 'large' ? 'bulky' : 'worsted',
      colorHex: values.colourPalette[0] ?? '#D99BA6',
    });
    setJobState('completed');
    setGallery((prev) => [
      { id: `design-${Date.now()}`, result, style: values.style, size: values.size },
      ...prev,
    ]);
    pushToast({
      title: 'Draft ready (Demo Mock)',
      description: 'Labeled AI-generated mock draft — NOT AWS Bedrock.',
      variant: 'success',
    });
  };

  const saveProjectMutation = useMutation({
    mutationFn: (result: AiDesignResult) =>
      services.data.saveProject({
        id: `proj-ai-${Date.now()}`,
        patternId: result.pattern.id,
        patternTitle: result.pattern.title,
        status: 'not_started',
        currentPartIndex: 0,
        currentRowIndex: 1,
        totalRows: Math.max(1, result.pattern.parts[0]?.rows.length ?? 1),
        yarnLabel: `${result.pattern.yarnWeight} weight`,
        notes: 'Saved from AI Design Studio.',
        updatedAt: new Date().toISOString(),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
      navigate('/my-projects');
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="sage">AI Design Studio</Badge>
            {services.ai.mode === 'demo' ? (
              <Badge variant="rose">Demo Mock (Not Bedrock)</Badge>
            ) : (
              <Badge variant="lavender">Bedrock Not Deployed</Badge>
            )}
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-charcoal">AI Design Studio</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Async job workflow (`POST /designs`, `GET /designs/&#123;id&#125;`) with prompt-safety
            delimiters, daily quota support, and IP protection.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            pushToast({
              title: 'Report recorded (demo)',
              description: 'IP / safety report flagged for moderator review.',
              variant: 'info',
            })
          }
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          Report IP Concern
        </Button>
      </div>

      {/* IP Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-charcoal/15 bg-lavender/40 p-4 text-xs text-charcoal">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          <strong>Intellectual Property Notice:</strong> Do not upload or prompt to copy another
          designer’s copyrighted crochet pattern. All generated concepts carry an{' '}
          <strong>AI-generated</strong> label.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              Design Request
            </CardTitle>
            <CardDescription>
              Daily quota and Bedrock Guardrails apply in deployed AWS environments.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4" noValidate>
              <div className="space-y-1">
                <label htmlFor="design-prompt" className="block text-xs font-medium text-charcoal">
                  Describe your crochet idea (10–500 chars)
                </label>
                <textarea
                  id="design-prompt"
                  rows={4}
                  className="w-full rounded-xl border border-charcoal/20 bg-ivory p-3 text-sm text-charcoal"
                  {...register('prompt')}
                />
                {errors.prompt?.message && (
                  <p role="alert" className="text-xs font-medium text-charcoal">
                    {errors.prompt.message}
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Select label="Style" {...register('style')}>
                  <option value="minimalist">Minimalist</option>
                  <option value="cottagecore">Cottagecore</option>
                  <option value="amigurumi_kawaii">Amigurumi Kawaii</option>
                  <option value="boho_textured">Boho Textured</option>
                  <option value="heirloom_lace">Heirloom Lace</option>
                </Select>
                <Select label="Difficulty" {...register('difficulty')}>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </Select>
                <Select label="Size" {...register('size')}>
                  <option value="tiny">Tiny</option>
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                </Select>
              </div>

              <div>
                <span className="text-xs font-medium text-charcoal">
                  Colour Palette ({selectedPalette.length}/5)
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PALETTE_SWATCHES.map((swatch) => {
                    const active = selectedPalette.includes(swatch.hex);
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        aria-label={`Toggle ${swatch.label}`}
                        aria-pressed={active}
                        onClick={() => togglePaletteSwatch(swatch.hex)}
                        className={`h-8 w-8 rounded-full border-2 cursor-pointer ${
                          active ? 'border-charcoal scale-110' : 'border-charcoal/20'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                        title={swatch.label}
                      />
                    );
                  })}
                </div>
              </div>

              <label className="flex items-start gap-2 text-xs text-charcoal cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-charcoal"
                  {...register('ipAcknowledged')}
                />
                <span>
                  I confirm this prompt is original and does not ask to copy another designer’s
                  copyrighted pattern.
                </span>
              </label>
              {errors.ipAcknowledged?.message && (
                <p role="alert" className="text-xs font-medium text-charcoal">
                  {errors.ipAcknowledged.message}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={jobState === 'queued' || jobState === 'polling'}>
                {jobState === 'queued' || jobState === 'polling' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {jobState === 'queued' ? 'Job queued…' : 'Polling status…'}
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Submit Design Job
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-charcoal">Design Gallery</h2>
          {gallery.length === 0 ? (
            <Card className="bg-cream/60">
              <CardContent className="py-10 text-center text-sm text-charcoal-muted">
                Submitted designs will appear here with their AI-generated label and metadata.
              </CardContent>
            </Card>
          ) : (
            gallery.map((item) => (
              <Card key={item.id} className="bg-cream">
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="lavender">AI-generated</Badge>
                    <Badge variant="cream" className="capitalize">
                      {item.style.replaceAll('_', ' ')}
                    </Badge>
                    <Badge variant="cream" className="capitalize">
                      {item.size}
                    </Badge>
                  </div>
                  <CardTitle className="mt-2">{item.result.pattern.title}</CardTitle>
                  <CardDescription>{item.result.designBrief}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-1.5">
                    {item.result.colorPalette.map((hex) => (
                      <span
                        key={hex}
                        className="h-5 w-5 rounded-full border border-charcoal/20"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-charcoal-muted">{item.result.notes}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={!appConfig.demoMode || saveProjectMutation.isPending}
                      onClick={() => saveProjectMutation.mutate(item.result)}
                    >
                      <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      Save to My Projects
                    </Button>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span>
                          <Button size="sm" variant="secondary" disabled>
                            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Generate pattern from this design
                          </Button>
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>
                        Hands off to Pattern Studio AI generation (arriving in Prompt 7).
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
