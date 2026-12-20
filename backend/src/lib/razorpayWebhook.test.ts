import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { HttpError } from './http.js';
import {
  decrementStockAtomic,
  processIdempotentWebhook,
  verifyRazorpayWebhookSignature,
} from './razorpayWebhook.js';

describe('Razorpay webhook verification, idempotency, and oversell prevention', () => {
  it('verifies valid HMAC-SHA256 webhook signature and rejects tampered body', () => {
    const secret = 'unit_test_webhook_secret_placeholder';
    const rawBody = JSON.stringify({ event: 'payment.captured', orderId: 'order_1' });
    const sig = createHmac('sha256', secret).update(rawBody).digest('hex');

    expect(verifyRazorpayWebhookSignature(rawBody, sig, secret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(rawBody + ' ', sig, secret)).toBe(false);
    expect(verifyRazorpayWebhookSignature(rawBody, undefined, secret)).toBe(false);
  });

  it('processes webhook event idempotently on replay', async () => {
    const seen = new Set<string>();
    const markPaid = vi.fn(async () => undefined);

    const first = await processIdempotentWebhook('evt_123', seen, markPaid);
    expect(first).toEqual({ status: 'processed', idempotent: false });
    expect(markPaid).toHaveBeenCalledTimes(1);

    const replay = await processIdempotentWebhook('evt_123', seen, markPaid);
    expect(replay).toEqual({ status: 'duplicate', idempotent: true });
    expect(markPaid).toHaveBeenCalledTimes(1);
  });

  it('prevents overselling via conditional stock decrement', () => {
    const inv = new Map<string, number>([['prod-1', 2]]);
    expect(decrementStockAtomic(inv, 'prod-1', 2)).toBe(0);
    expect(() => decrementStockAtomic(inv, 'prod-1', 1)).toThrow(HttpError);
    expect(inv.get('prod-1')).toBe(0);
  });
});
