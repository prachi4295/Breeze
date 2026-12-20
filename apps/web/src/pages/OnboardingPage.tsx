import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { YARN_WEIGHT_SPECS } from '@crochet-studio/shared';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
} from '@/components/common';
import { useAuthStore } from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';

const INTEREST_OPTIONS = [
  'coasters',
  'amigurumi',
  'wearables',
  'bags',
  'home decor',
  'gift sets',
] as const;

const OnboardingSchema = z.object({
  skillLevel: z.enum(['beginner', 'intermediate', 'advanced']),
  preferredYarnWeight: z.string().min(1),
  interests: z.array(z.string()).min(1, 'Pick at least one interest.'),
});

type OnboardingValues = z.infer<typeof OnboardingSchema>;

export function OnboardingPage(): React.JSX.Element {
  const navigate = useNavigate();
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);
  const pushToast = useToastStore((s) => s.push);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingValues>({
    resolver: zodResolver(OnboardingSchema),
    defaultValues: {
      skillLevel: 'beginner',
      preferredYarnWeight: 'worsted',
      interests: ['coasters'],
    },
  });

  const selectedInterests = watch('interests');

  const toggleInterest = (interest: string): void => {
    const next = selectedInterests.includes(interest)
      ? selectedInterests.filter((item) => item !== interest)
      : [...selectedInterests, interest];
    setValue('interests', next, { shouldValidate: true });
  };

  const onSubmit = async (values: OnboardingValues): Promise<void> => {
    await completeOnboarding(values);
    pushToast({
      title: 'Preferences saved',
      description: 'Your Crochet Studio workspace is ready.',
      variant: 'success',
    });
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen crochet-texture flex items-center justify-center p-4">
      <Card className="w-full max-w-lg bg-ivory">
        <CardHeader>
          <Badge variant="lavender">Personalize Workspace</Badge>
          <CardTitle className="mt-2 font-display text-2xl">Welcome! Tell us what you love</CardTitle>
          <CardDescription>
            Choose your skill level, preferred yarn weight, and crochet interests.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-5" noValidate>
            <Select label="Skill Level" {...register('skillLevel')}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </Select>

            <Select label="Preferred Yarn Weight" {...register('preferredYarnWeight')}>
              {Object.values(YARN_WEIGHT_SPECS).map((spec) => (
                <option key={spec.code} value={spec.code}>
                  {spec.label}
                </option>
              ))}
            </Select>

            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-charcoal">Interests</legend>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((interest) => {
                  const active = selectedInterests.includes(interest);
                  return (
                    <Button
                      key={interest}
                      type="button"
                      size="sm"
                      variant={active ? 'default' : 'outline'}
                      aria-pressed={active}
                      onClick={() => toggleInterest(interest)}
                      className="capitalize"
                    >
                      {interest}
                    </Button>
                  );
                })}
              </div>
              {errors.interests?.message && (
                <p role="alert" className="text-xs font-medium text-charcoal">
                  {errors.interests.message}
                </p>
              )}
            </fieldset>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Finish Setup'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
