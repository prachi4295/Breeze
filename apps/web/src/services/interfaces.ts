import type {
  AiDesignRequest,
  AiDesignResult,
  CrochetPattern,
  CrochetProject,
  MarketplaceListing,
  MarketplaceOrder,
  OrderStatus,
  UserRole,
} from '@crochet-studio/shared';
import type { DashboardSummary, SkillLevel, UserProfile } from '@/types/auth';

export type SessionUser = UserProfile;

export interface AuthService {
  readonly mode: 'demo' | 'aws';
  getCurrentUser(): Promise<SessionUser | null>;
  signIn(input: { email: string; password: string; role?: UserRole }): Promise<SessionUser>;
  signUp(input: {
    displayName: string;
    email: string;
    password: string;
    role: UserRole;
  }): Promise<SessionUser>;
  signOut(): Promise<void>;
  updateProfile(patch: Partial<Pick<UserProfile, 'displayName' | 'role' | 'preferredYarnWeight'>>): Promise<SessionUser>;
  completeOnboarding(input: {
    skillLevel: SkillLevel;
    interests: string[];
    preferredYarnWeight: string;
  }): Promise<SessionUser>;
}

export interface DashboardService {
  readonly mode: 'demo' | 'aws';
  getSummary(): Promise<DashboardSummary>;
}

export interface DataService {
  readonly mode: 'demo' | 'aws';
  listPatterns(): Promise<readonly CrochetPattern[]>;
  savePattern(pattern: CrochetPattern): Promise<CrochetPattern>;
  deletePattern(patternId: string): Promise<void>;
  listProjects(): Promise<readonly CrochetProject[]>;
  saveProject(project: CrochetProject): Promise<CrochetProject>;
  listListings(): Promise<readonly MarketplaceListing[]>;
  toggleListingActive(listingId: string): Promise<MarketplaceListing>;
  listOrders(): Promise<readonly MarketplaceOrder[]>;
  placeOrder(input: {
    listingId: string;
    quantity: number;
    isGift: boolean;
    recipientName: string;
    giftMessage: string;
  }): Promise<MarketplaceOrder>;
  transitionOrder(orderId: string, nextStatus: OrderStatus, role: UserRole): Promise<MarketplaceOrder>;
  addOrderMessage(orderId: string, senderRole: UserRole, body: string): Promise<MarketplaceOrder>;
}

export interface AIService {
  readonly mode: 'demo' | 'aws';
  isAvailable(): boolean;
  describeStatus(): string;
  generateDesign(request: AiDesignRequest): Promise<AiDesignResult>;
}

export interface PaymentService {
  readonly mode: 'demo' | 'aws';
  isAvailable(): boolean;
  describeStatus(): string;
}

export interface AppServices {
  auth: AuthService;
  dashboard: DashboardService;
  data: DataService;
  ai: AIService;
  payments: PaymentService;
}
