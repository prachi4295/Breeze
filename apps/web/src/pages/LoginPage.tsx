import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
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

const LoginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  role: z.enum(['buyer', 'seller']),
});

type LoginFormValues = z.infer<typeof LoginSchema>;

export function LoginPage(): React.JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const signIn = useAuthStore((s) => s.signIn);
  const pushToast = useToastStore((s) => s.push);
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(LoginSchema),
    defaultValues: {
      email: appConfig.demoMode ? 'demo@crochet-studio.local' : '',
      password: appConfig.demoMode ? 'demo1234' : '',
      role: 'buyer',
    },
  });

  const onSubmit = async (values: LoginFormValues): Promise<void> => {
    try {
      await signIn(values);
      pushToast({ title: 'Signed in', description: 'Welcome back to Crochet Studio AI.', variant: 'success' });
      navigate(from, { replace: true });
    } catch (err) {
      setError('root', { message: err instanceof Error ? err.message : 'Sign-in failed.' });
    }
  };

  return (
    <div className="min-h-screen crochet-texture flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-ivory">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <Badge variant={appConfig.demoMode ? 'rose' : 'lavender'}>
              {appConfig.demoMode ? 'Demo Auth Adapter' : 'AWS Cognito Pending'}
            </Badge>
          </div>
          <CardTitle className="mt-2 font-display text-2xl">Log In</CardTitle>
          <CardDescription>
            {appConfig.demoMode
              ? 'Sign in with any valid email/password using the in-memory demo adapter.'
              : 'Cognito authentication adapter will be wired in Prompt 5.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4" noValidate>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password')}
            />
            {appConfig.demoMode && (
              <Select label="Demo Role" {...register('role')}>
                <option value="buyer">Customer</option>
                <option value="seller">Seller (unlocks Seller Portal)</option>
              </Select>
            )}

            {errors.root?.message && (
              <div role="alert" className="rounded-xl bg-muted-pink/60 px-3 py-2 text-xs text-charcoal">
                {errors.root.message}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Log In'}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-charcoal-muted">
            New here?{' '}
            <Link to="/signup" className="font-semibold text-charcoal underline">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
