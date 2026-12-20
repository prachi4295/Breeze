import { describe, expect, it } from 'vitest';
import {
  canFulfillmentTransition,
  FulfillmentStatusSchema,
  transitionFulfillmentOrder,
  type FulfillmentOrder,
} from './fulfillmentOrders.js';

function makeOrder(status: FulfillmentOrder['status'] = 'pending'): FulfillmentOrder {
  const now = '2026-12-20T10:00:00.000Z';
  return {
    id: 'ord-1',
    customerSub: 'cust-1',
    sellerSub: 'seller-1',
    items: [
      {
        quantity: 2,
        snapshot: {
          productId: 'prod-1',
          title: 'Rose Coaster Set',
          unitPricePaise: 49900,
          sellerSub: 'seller-1',
          sellerName: 'Ananya Knotworks',
          imageKey: 'products/seller-1/coaster.jpg',
        },
        lineTotalPaise: 99800,
      },
    ],
    subtotalPaise: 99800,
    giftWrapPaise: 0,
    totalPaise: 99800,
    currency: 'INR',
    shippingAddress: {
      fullName: 'Maya Rao',
      line1: '12 Rose Lane',
      city: 'Bengaluru',
      state: 'KA',
      postalCode: '560001',
      phone: '9876543210',
    },
    giftDetails: null,
    status,
    statusHistory: [{ status, timestamp: now, updatedBy: 'cust-1' }],
    paymentStatus: 'paid',
    razorpayOrderId: null,
    sellerPrivateNotes: '',
    prepDaysConfirmed: null,
    createdAt: now,
    updatedAt: now,
  };
}

describe('exhaustive 12-status fulfillment order state machine', () => {
  it('supports the full happy path and appends status history', () => {
    let o = makeOrder('pending');
    o = transitionFulfillmentOrder(o, 'accepted', 'seller-1', 'seller', 'In stock');
    o = transitionFulfillmentOrder(o, 'confirmed', 'seller-1', 'seller');
    o = transitionFulfillmentOrder(o, 'preparing', 'seller-1', 'seller');
    o = transitionFulfillmentOrder(o, 'gift_wrapping', 'seller-1', 'seller');
    o = transitionFulfillmentOrder(o, 'ready_for_dispatch', 'seller-1', 'seller');
    o = transitionFulfillmentOrder(o, 'dispatched', 'seller-1', 'seller');
    o = transitionFulfillmentOrder(o, 'delivered', 'cust-1', 'customer');

    expect(o.status).toBe('delivered');
    expect(o.statusHistory).toHaveLength(8);
  });

  it('rejects every illegal transition after dispatched except delivered', () => {
    const allStatuses = FulfillmentStatusSchema.options;
    for (const target of allStatuses) {
      if (target === 'delivered') {
        expect(canFulfillmentTransition('dispatched', target, 'seller')).toBe(true);
        expect(canFulfillmentTransition('dispatched', target, 'customer')).toBe(true);
        expect(canFulfillmentTransition('dispatched', target, 'admin')).toBe(true);
      } else {
        expect(canFulfillmentTransition('dispatched', target, 'seller')).toBe(false);
        expect(canFulfillmentTransition('dispatched', target, 'customer')).toBe(false);
        expect(canFulfillmentTransition('dispatched', target, 'admin')).toBe(false);
      }
    }
  });

  it('enforces terminal states and role permissions', () => {
    for (const target of FulfillmentStatusSchema.options) {
      expect(canFulfillmentTransition('delivered', target, 'admin')).toBe(false);
      expect(canFulfillmentTransition('rejected', target, 'admin')).toBe(false);
      expect(canFulfillmentTransition('cancelled', target, 'admin')).toBe(false);
    }

    expect(canFulfillmentTransition('pending', 'accepted', 'customer')).toBe(false);
    expect(canFulfillmentTransition('pending', 'rejected', 'customer')).toBe(false);
    expect(canFulfillmentTransition('pending', 'cancelled', 'customer')).toBe(true);
    expect(() =>
      transitionFulfillmentOrder(makeOrder('pending'), 'dispatched', 'seller-1', 'seller'),
    ).toThrow();
  });
});
