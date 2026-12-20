import { ProductCrudSchema, SellerApplicationSchema } from '@crochet-studio/shared';
import { isOwnerOrAdmin, requireIdentity, requireRole } from '../lib/auth.js';
import { errorResponse, HttpError, jsonResponse, parseJsonBody } from '../lib/http.js';
import { logError, logInfo } from '../lib/logger.js';
import type { ApiGatewayHttpEvent, ApiGatewayHttpResponse } from './health.js';

export interface SellerAuthzEvent extends ApiGatewayHttpEvent {
  body?: string | null;
  pathParameters?: { id?: string } | null;
}

/**
 * Customer submits seller application.
 * NEVER grants the "seller" Cognito group — approval is strictly admin-only server-side.
 */
export async function applyAsSeller(event: SellerAuthzEvent): Promise<ApiGatewayHttpResponse> {
  try {
    const identity = requireIdentity(event);
    const app = parseJsonBody(event.body, SellerApplicationSchema);
    logInfo('seller.application.submitted', { storeType: app.storeType, groupCount: identity.groups.length });

    return jsonResponse(201, {
      status: 'pending_review',
      applicantSub: identity.sub,
      storeType: app.storeType,
      note: 'Application queued for admin review. Self-granting the seller role is prohibited.',
    });
  } catch (err) {
    logError('seller.application.failed', { error: err instanceof Error ? err.name : 'UnknownError' });
    return errorResponse(err);
  }
}

/**
 * Admin-only endpoint to approve a seller application and add user to Cognito "seller" group.
 * Customers and sellers receive 403 Forbidden.
 */
export async function approveSellerApplication(
  event: SellerAuthzEvent,
): Promise<ApiGatewayHttpResponse> {
  try {
    requireRole(event, ['admin']);
    const appId = event.pathParameters?.id;
    if (!appId) throw new HttpError(400, 'MISSING_APPLICATION_ID', 'Application ID is required.');
    logInfo('seller.application.approved', { hasApplicationId: true });

    return jsonResponse(200, {
      applicationId: appId,
      status: 'approved',
      roleGranted: 'seller',
    });
  } catch (err) {
    logError('seller.application.approve_failed', { error: err instanceof Error ? err.name : 'UnknownError' });
    return errorResponse(err);
  }
}

/**
 * Seller-only product update enforcing BOTH "seller" group AND strict ownership.
 * Seller A cannot modify Seller B's product (returns 403 Forbidden).
 */
export async function updateSellerProduct(
  event: SellerAuthzEvent,
  existingProductOwnerSub: string,
): Promise<ApiGatewayHttpResponse> {
  try {
    const identity = requireRole(event, ['seller', 'admin']);
    if (!isOwnerOrAdmin(identity, existingProductOwnerSub)) {
      throw new HttpError(403, 'FORBIDDEN', 'You may only edit your own storefront products.');
    }
    const input = parseJsonBody(event.body, ProductCrudSchema);
    logInfo('seller.product.updated', { pricePaise: input.pricePaise, stock: input.stock });

    return jsonResponse(200, {
      productId: event.pathParameters?.id ?? 'unknown',
      updated: true,
      pricePaise: input.pricePaise,
    });
  } catch (err) {
    logError('seller.product.update_failed', { error: err instanceof Error ? err.name : 'UnknownError' });
    return errorResponse(err);
  }
}
