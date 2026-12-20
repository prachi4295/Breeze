import { z } from 'zod';

/**
 * Deterministic order state machine for the multi-vendor marketplace.
 */

export const OrderStatusSchema = z.enum([
  'draft',
  'pending_payment',
  'paid',
  'accepted_by_seller',
  'in_progress',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
]);

export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const UserRoleSchema = z.enum(['buyer', 'seller', 'admin']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const ALLOWED_ORDER_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  draft: ['pending_payment', 'cancelled'],
  pending_payment: ['paid', 'cancelled'],
  paid: ['accepted_by_seller', 'cancelled', 'refunded'],
  accepted_by_seller: ['in_progress', 'cancelled', 'refunded'],
  in_progress: ['shipped', 'cancelled', 'refunded'],
  shipped: ['delivered', 'refunded'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
};

export interface TransitionRule {
  from: OrderStatus;
  to: OrderStatus;
  allowedRoles: readonly UserRole[];
}

export const ROLE_TRANSITION_MATRIX: readonly TransitionRule[] = [
  { from: 'draft', to: 'pending_payment', allowedRoles: ['buyer'] },
  { from: 'draft', to: 'cancelled', allowedRoles: ['buyer', 'admin'] },
  { from: 'pending_payment', to: 'paid', allowedRoles: ['admin'] },
  { from: 'pending_payment', to: 'cancelled', allowedRoles: ['buyer', 'admin'] },
  { from: 'paid', to: 'accepted_by_seller', allowedRoles: ['seller', 'admin'] },
  { from: 'paid', to: 'cancelled', allowedRoles: ['buyer', 'seller', 'admin'] },
  { from: 'paid', to: 'refunded', allowedRoles: ['admin'] },
  { from: 'accepted_by_seller', to: 'in_progress', allowedRoles: ['seller', 'admin'] },
  { from: 'accepted_by_seller', to: 'cancelled', allowedRoles: ['seller', 'admin'] },
  { from: 'accepted_by_seller', to: 'refunded', allowedRoles: ['admin'] },
  { from: 'in_progress', to: 'shipped', allowedRoles: ['seller', 'admin'] },
  { from: 'in_progress', to: 'cancelled', allowedRoles: ['admin'] },
  { from: 'in_progress', to: 'refunded', allowedRoles: ['admin'] },
  { from: 'shipped', to: 'delivered', allowedRoles: ['buyer', 'seller', 'admin'] },
  { from: 'shipped', to: 'refunded', allowedRoles: ['admin'] },
  { from: 'delivered', to: 'refunded', allowedRoles: ['admin'] },
];

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}

export function canRoleTransitionOrder(
  from: OrderStatus,
  to: OrderStatus,
  role: UserRole,
): boolean {
  return ROLE_TRANSITION_MATRIX.some(
    (rule) => rule.from === from && rule.to === to && rule.allowedRoles.includes(role),
  );
}

export function assertOrderTransition(
  from: OrderStatus,
  to: OrderStatus,
  role: UserRole,
): OrderStatus {
  if (!canTransitionOrder(from, to)) {
    throw new Error(`Invalid order transition from "${from}" to "${to}"`);
  }
  if (!canRoleTransitionOrder(from, to, role)) {
    throw new Error(`Role "${role}" is not authorized to transition order from "${from}" to "${to}"`);
  }
  return to;
}
