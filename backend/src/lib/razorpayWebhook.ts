import { createHmac, timingSafeEqual } from 'node:crypto';
import { HttpError } from './http.js';

/**
 * Razorpay TEST-mode webhook signature verification, idempotent replay guard,
 * and conditional stock decrement helpers.
 *
 * Keys are read strictly from AWS Secrets Manager / SSM environment variables — NEVER committed.
 * Multi-vendor settlement/payout (e.g., Razorpay Route) is NOT implemented in v1.
 */

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  webhookSecret: string,
): boolean {
  if (!signatureHeader || !webhookSecret) return false;
  const expectedHex = createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const actualBuf = Buffer.from(signatureHeader.trim(), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}

export async function processIdempotentWebhook(
  idempotencyKey: string,
  seenKeys: Set<string>,
  onFirstProcess: () => Promise<void>,
): Promise<{ status: 'processed' | 'duplicate'; idempotent: boolean }> {
  if (seenKeys.has(idempotencyKey)) {
    return { status: 'duplicate', idempotent: true };
  }
  await onFirstProcess();
  seenKeys.add(idempotencyKey);
  return { status: 'processed', idempotent: false };
}

/**
 * Conditional stock decrement matching DynamoDB ConditionExpression: `stock >= :qty`.
 * Prevents overselling under concurrent checkout attempts.
 */
export function decrementStockAtomic(
  inventory: Map<string, number>,
  productId: string,
  quantity: number,
): number {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new HttpError(400, 'INVALID_QUANTITY', 'Quantity must be a positive integer.');
  }
  const current = inventory.get(productId);
  if (current === undefined) {
    throw new HttpError(404, 'PRODUCT_NOT_FOUND', `Product "${productId}" not found.`);
  }
  if (current < quantity) {
    throw new HttpError(
      409,
      'OUT_OF_STOCK',
      `Insufficient stock for "${productId}": requested ${quantity}, available ${current}.`,
    );
  }
  const next = current - quantity;
  inventory.set(productId, next);
  return next;
}
