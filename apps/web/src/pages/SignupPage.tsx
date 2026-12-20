import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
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

const SignupSchema = z.object({
  displayName: z.string().trim().min(2, 'Enter at least 2 characters.'),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  role: z.enum(['buyer', 'seller']),
});

type SignupFormValues = z.infer<typeof SignupSchema>;

export function SignupPage(): React.JSX.Element {
  const navigate = useNavigate();
  const signUp = useAuthStore((s) => s.signUp);
  const pushToast = useToastStore((s) => s.push);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(SignupSchema),
    defaultValues: {
      displayName: '',
      email: '',
      password: '',
      role: 'buyer',
    },
  });

  const onSubmit = async (values: SignupFormValues): Promise<void> => {
    try {
      await signUp(values);
      pushToast({
        title: 'Account created (Demo)',
        description: 'Next, personalize your studio preferences.',
        variant: 'success',
      });
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setError('root', { message: err instanceof Error ? err.message : 'Signup failed.' });
    }
  };

  return (
    <div className="min-h-screen crochet-texture flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-ivory">
        <CardHeader>
          <Badge variant={appConfig.demoMode ? 'rose' : 'lavender'}>
            {appConfig.demoMode ? 'Demo Signup Adapter' : 'AWS Cognito Pending'}
          </Badge>
          <CardTitle className="mt-2 font-display text-2xl">Create Account</CardTitle>
          <CardDescription>Join Crochet Studio AI as a customer or seller.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4" noValidate>
            <Input
              label="Display Name"
              autoComplete="name"
              error={errors.displayName?.message}
              {...register('displayName')}
            />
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
              autoComplete="new-password"
              hint="Minimum 8 characters"
              error={errors.password?.message}
              {...register('password')}
            />
            <Select label="Account Role" {...register('role')}>
              <option value="buyer">Customer</option>
              <option value="seller">Seller</option>
            </Select>

            {errors.root?.message && (
              <div role="alert" className="rounded-xl bg-muted-pink/60 px-3 py-2 text-xs text-charcoal">
                {errors.root.message}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating account…' : 'Sign Up'}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-charcoal-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-charcoal underline">
              Log in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
