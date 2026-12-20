import { create } from 'zustand';
import { services } from '@/services';
import type { SkillLevel, UserProfile } from '@/types/auth';
import type { UserRole } from '@crochet-studio/shared';

interface AuthState {
  user: UserProfile | null;
  initialized: boolean;
  hydrate: () => Promise<void>;
  signIn: (input: { email: string; password: string; role?: UserRole }) => Promise<UserProfile>;
  signUp: (input: {
    displayName: string;
    email: string;
    password: string;
    role: UserRole;
  }) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  updateProfile: (
    patch: Partial<Pick<UserProfile, 'displayName' | 'role' | 'preferredYarnWeight'>>,
  ) => Promise<UserProfile>;
  completeOnboarding: (input: {
    skillLevel: SkillLevel;
    interests: string[];
    preferredYarnWeight: string;
  }) => Promise<UserProfile>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  initialized: false,
  async hydrate() {
    const user = await services.auth.getCurrentUser();
    set({ user, initialized: true });
  },
  async signIn(input) {
    const user = await services.auth.signIn(input);
    set({ user, initialized: true });
    return user;
  },
  async signUp(input) {
    const user = await services.auth.signUp(input);
    set({ user, initialized: true });
    return user;
  },
  async signOut() {
    await services.auth.signOut();
    set({ user: null, initialized: true });
  },
  async updateProfile(patch) {
    const user = await services.auth.updateProfile(patch);
    set({ user });
    return user;
  },
  async completeOnboarding(input) {
    const user = await services.auth.completeOnboarding(input);
    set({ user });
    return user;
  },
}));
