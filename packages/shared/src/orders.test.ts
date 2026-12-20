import { describe, expect, it } from 'vitest';
import {
  assertOrderTransition,
  canRoleTransitionOrder,
  canTransitionOrder,
} from './orders.js';

describe('order state machine', () => {
  it('permits valid lifecycle transitions', () => {
    expect(canTransitionOrder('draft', 'pending_payment')).toBe(true);
    expect(canTransitionOrder('pending_payment', 'paid')).toBe(true);
    expect(canTransitionOrder('paid', 'accepted_by_seller')).toBe(true);
    expect(canTransitionOrder('accepted_by_seller', 'in_progress')).toBe(true);
    expect(canTransitionOrder('in_progress', 'shipped')).toBe(true);
    expect(canTransitionOrder('shipped', 'delivered')).toBe(true);
  });

  it('blocks illegal transitions and terminal states', () => {
    expect(canTransitionOrder('draft', 'shipped')).toBe(false);
    expect(canTransitionOrder('cancelled', 'paid')).toBe(false);
    expect(canTransitionOrder('refunded', 'delivered')).toBe(false);
  });

  it('enforces role authorization on transitions', () => {
    expect(canRoleTransitionOrder('draft', 'pending_payment', 'buyer')).toBe(true);
    expect(canRoleTransitionOrder('draft', 'pending_payment', 'seller')).toBe(false);
    expect(canRoleTransitionOrder('paid', 'accepted_by_seller', 'seller')).toBe(true);
    expect(canRoleTransitionOrder('paid', 'accepted_by_seller', 'buyer')).toBe(false);
    expect(canRoleTransitionOrder('pending_payment', 'paid', 'admin')).toBe(true);
    expect(canRoleTransitionOrder('pending_payment', 'paid', 'buyer')).toBe(false);
    expect(() => assertOrderTransition('paid', 'refunded', 'buyer')).toThrow();
    expect(assertOrderTransition('in_progress', 'shipped', 'seller')).toBe('shipped');
  });
});
