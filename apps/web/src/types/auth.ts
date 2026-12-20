import type { UserRole } from '@crochet-studio/shared';

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  skillLevel: SkillLevel;
  interests: string[];
  preferredYarnWeight: string;
  onboardingCompleted: boolean;
}

export interface DashboardProjectCard {
  id: string;
  title: string;
  yarnLabel: string;
  progressPct: number;
  accentHex: string;
}

export interface DashboardProductCard {
  id: string;
  title: string;
  sellerName: string;
  pricePaise: number;
  accentHex: string;
  isSample: boolean;
}

export interface DashboardOrderCard {
  id: string;
  title: string;
  status: string;
  totalPaise: number;
}

export interface DashboardSummary {
  isSampleData: boolean;
  activeProjectsCount: number;
  savedPatternsCount: number;
  openOrdersCount: number;
  learningProgressPct: number;
  recentPatternTitles: string[];
  recentProjects: DashboardProjectCard[];
  currentOrders: DashboardOrderCard[];
  recommendedProducts: DashboardProductCard[];
}
