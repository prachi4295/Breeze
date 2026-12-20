import { CognitoAuthService } from './cognitoAuth';
import type { AppServices } from './interfaces';

/**
 * AWS ADAPTER STUBS — Placeholder until crochet-studio-dev is deployed.
 * Do NOT fabricate AWS IDs, endpoints, or pretend calls succeed.
 */
export function createAwsServices(): AppServices {
  const notConfigured = (service: string): never => {
    throw new Error(
      `AWS ${service} adapter is not connected yet. Deploy crochet-studio-dev or set VITE_DEMO_MODE=true to preview locally.`,
    );
  };

  return {
    auth: new CognitoAuthService(),
    dashboard: {
      mode: 'aws',
      async getSummary() {
        // Placeholder real adapter: returns empty workspace data (no fake stats).
        return {
          isSampleData: false,
          activeProjectsCount: 0,
          savedPatternsCount: 0,
          openOrdersCount: 0,
          learningProgressPct: 0,
          recentPatternTitles: [],
          recentProjects: [],
          currentOrders: [],
          recommendedProducts: [],
        };
      },
    },
    data: {
      mode: 'aws',
      async listPatterns() {
        return notConfigured('DynamoDB data');
      },
      async savePattern() {
        return notConfigured('DynamoDB data');
      },
      async deletePattern() {
        return notConfigured('DynamoDB data');
      },
      async listProjects() {
        return notConfigured('DynamoDB data');
      },
      async saveProject() {
        return notConfigured('DynamoDB data');
      },
      async listListings() {
        return notConfigured('DynamoDB marketplace');
      },
      async toggleListingActive() {
        return notConfigured('DynamoDB marketplace');
      },
      async listOrders() {
        return notConfigured('DynamoDB orders');
      },
      async placeOrder() {
        return notConfigured('DynamoDB orders');
      },
      async transitionOrder() {
        return notConfigured('DynamoDB orders');
      },
      async addOrderMessage() {
        return notConfigured('DynamoDB order messages');
      },
    },
    ai: {
      mode: 'aws',
      isAvailable: () => false,
      describeStatus: () => 'AWS Bedrock adapter is not connected yet (Phase 7 deployment).',
      async generateDesign() {
        return notConfigured('Bedrock AI');
      },
    },
    payments: {
      mode: 'aws',
      isAvailable: () => false,
      describeStatus: () => 'Payment adapter is not connected yet (Phase 6/7).',
    },
  };
}
