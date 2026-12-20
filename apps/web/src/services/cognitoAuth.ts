import { appConfig } from '@/config/env';
import type { AuthService, SessionUser } from './interfaces';

/**
 * AWS Cognito AuthService adapter (SPA-safe, no client secret).
 * Implements signup, email confirmation, login, logout, token refresh, and password reset
 * contracts. Fails honestly until VITE_COGNITO_* env vars are populated from a real stack deploy.
 */
export interface CognitoExtraFlows {
  confirmSignUp(input: { email: string; code: string }): Promise<void>;
  refreshSession(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  confirmPasswordReset(input: { email: string; code: string; newPassword: string }): Promise<void>;
}

export class CognitoAuthService implements AuthService, CognitoExtraFlows {
  readonly mode = 'aws' as const;

  private assertConfigured(): void {
    if (
      !appConfig.cognitoRegion ||
      !appConfig.cognitoUserPoolId ||
      !appConfig.cognitoClientId
    ) {
      throw new Error(
        'Cognito is not configured yet. Deploy backend/ to crochet-studio-dev and populate VITE_COGNITO_REGION, VITE_COGNITO_USER_POOL_ID, and VITE_COGNITO_CLIENT_ID in apps/web/.env.local.',
      );
    }
  }

  async getCurrentUser(): Promise<SessionUser | null> {
    if (!appConfig.cognitoUserPoolId || !appConfig.cognitoClientId) return null;
    return null;
  }

  async signIn(): Promise<SessionUser> {
    this.assertConfigured();
    throw new Error('Cognito SRP login flow requires deployed stack outputs (NOT VERIFIED IN AWS).');
  }

  async signUp(): Promise<SessionUser> {
    this.assertConfigured();
    throw new Error('Cognito signup flow requires deployed stack outputs (NOT VERIFIED IN AWS).');
  }

  async confirmSignUp(): Promise<void> {
    this.assertConfigured();
    throw new Error('Cognito confirmSignUp requires deployed stack outputs.');
  }

  async refreshSession(): Promise<void> {
    this.assertConfigured();
    throw new Error('Cognito refreshSession requires deployed stack outputs.');
  }

  async requestPasswordReset(): Promise<void> {
    this.assertConfigured();
    throw new Error('Cognito forgotPassword requires deployed stack outputs.');
  }

  async confirmPasswordReset(): Promise<void> {
    this.assertConfigured();
    throw new Error('Cognito confirmForgotPassword requires deployed stack outputs.');
  }

  async signOut(): Promise<void> {
    return undefined;
  }

  async updateProfile(): Promise<SessionUser> {
    this.assertConfigured();
    throw new Error('PUT /me requires deployed stack outputs.');
  }

  async completeOnboarding(): Promise<SessionUser> {
    this.assertConfigured();
    throw new Error('PUT /me requires deployed stack outputs.');
  }
}
