import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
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
  Input,
  Select,
} from '@/components/common';
import { appConfig } from '@/config/env';
import { useAuthStore } from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';

const ProfileSchema = z.object({
  displayName: z.string().trim().min(2, 'Enter at least 2 characters.'),
  preferredYarnWeight: z.string().min(1),
  role: z.enum(['buyer', 'seller']),
});

type ProfileFormValues = z.infer<typeof ProfileSchema>;

export function ProfilePage(): React.JSX.Element {
  const { user, updateProfile } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: {
      displayName: user?.displayName ?? '',
      preferredYarnWeight: user?.preferredYarnWeight ?? 'worsted',
      role: user?.role === 'seller' ? 'seller' : 'buyer',
    },
  });

  const onSubmit = async (values: ProfileFormValues): Promise<void> => {
    await updateProfile(values);
    pushToast({
      title: 'Profile updated',
      description:
        values.role === 'seller'
          ? 'Seller Portal link is now visible in the navigation sidebar.'
          : 'Switched to Customer view.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="lavender">Profile &amp; Settings</Badge>
        <h1 className="mt-2 font-display text-3xl font-bold text-charcoal">Profile &amp; Settings</h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          Manage your display name, preferred yarn weight, and (in demo mode) active role.
        </p>
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Account Preferences</CardTitle>
          <CardDescription>{user?.email ?? 'Signed in user'}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4" noValidate>
            <Input
              label="Display Name"
              error={errors.displayName?.message}
              {...register('displayName')}
            />
            <Select label="Preferred Yarn Weight" {...register('preferredYarnWeight')}>
              {Object.values(YARN_WEIGHT_SPECS).map((spec) => (
                <option key={spec.code} value={spec.code}>
                  {spec.label}
                </option>
              ))}
            </Select>
            {appConfig.demoMode && (
              <Select label="Demo Role (controls Seller Portal visibility)" {...register('role')}>
                <option value="buyer">Customer</option>
                <option value="seller">Seller</option>
              </Select>
            )}
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
