import { z } from 'zod';
import { PaiseSchema } from './money.js';

/**
 * Exhaustive 12-status Order Model & State Machine (Prompt 10).
 * Reserves nullable giftDetails (defined fully in Prompt 12).
 * All money values are integer minor units (paise), currency INR.
 */

export const FulfillmentStatusSchema = z.enum([
  'pending',
  'accepted',
  'rejected',
  'awaiting_customer_response',
  'confirmed',
  'preparing',
  'gift_wrapping',
  'ready_for_pickup',
  'ready_for_dispatch',
  'dispatched',
  'delivered',
  'cancelled',
]);
export type FulfillmentStatus = z.infer<typeof FulfillmentStatusSchema>;

export const FulfillmentRoleSchema = z.enum(['customer', 'seller', 'admin']);
export type FulfillmentRole = z.infer<typeof FulfillmentRoleSchema>;

export const ProductSnapshotSchema = z.object({
  productId: z.string().min(1),
  title: z.string().min(1),
  unitPricePaise: PaiseSchema,
  sellerSub: z.string().min(1),
  sellerName: z.string().min(1),
  imageKey: z.string().nullable(),
});
export type ProductSnapshot = z.infer<typeof ProductSnapshotSchema>;

export const OrderLineItemSchema = z.object({
  quantity: z.number().int().positive(),
  snapshot: ProductSnapshotSchema,
  lineTotalPaise: PaiseSchema,
});

export const StatusHistoryEntrySchema = z.object({
  status: FulfillmentStatusSchema,
  timestamp: z.string().datetime(),
  updatedBy: z.string().min(1),
  explanation: z.string().max(400).optional(),
});
export type StatusHistoryEntry = z.infer<typeof StatusHistoryEntrySchema>;

export const ShippingAddressSchema = z.object({
  fullName: z.string().min(2),
  line1: z.string().min(3),
  city: z.string().min(2),
  state: z.string().min(2),
  postalCode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit Indian PIN code.'),
  phone: z.string().min(10).max(15),
});

export const FulfillmentOrderSchema = z.object({
  id: z.string().min(1),
  customerSub: z.string().min(1),
  sellerSub: z.string().min(1),
  items: z.array(OrderLineItemSchema).min(1),
  subtotalPaise: PaiseSchema,
  giftWrapPaise: PaiseSchema,
  totalPaise: PaiseSchema,
  currency: z.literal('INR'),
  shippingAddress: ShippingAddressSchema,
  /** Reserved for full gift details schema in Prompt 12. */
  giftDetails: z.record(z.string(), z.unknown()).nullable(),
  status: FulfillmentStatusSchema,
  statusHistory: z.array(StatusHistoryEntrySchema).min(1),
  paymentStatus: z.enum(['unpaid', 'paid', 'refunded']),
  razorpayOrderId: z.string().nullable(),
  sellerPrivateNotes: z.string().max(1000).default(''),
  prepDaysConfirmed: z.number().int().positive().nullable().default(null),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type FulfillmentOrder = z.infer<typeof FulfillmentOrderSchema>;

export interface FulfillmentTransitionRule {
  readonly from: FulfillmentStatus;
  readonly to: FulfillmentStatus;
  readonly allowedRoles: readonly FulfillmentRole[];
}

export const FULFILLMENT_TRANSITIONS: readonly FulfillmentTransitionRule[] = [
  { from: 'pending', to: 'accepted', allowedRoles: ['seller', 'admin'] },
  { from: 'pending', to: 'rejected', allowedRoles: ['seller', 'admin'] },
  { from: 'pending', to: 'awaiting_customer_response', allowedRoles: ['seller', 'admin'] },
  { from: 'pending', to: 'cancelled', allowedRoles: ['customer', 'admin'] },

  { from: 'awaiting_customer_response', to: 'confirmed', allowedRoles: ['customer', 'seller', 'admin'] },
  { from: 'awaiting_customer_response', to: 'cancelled', allowedRoles: ['customer', 'seller', 'admin'] },

  { from: 'accepted', to: 'confirmed', allowedRoles: ['seller', 'admin'] },
  { from: 'accepted', to: 'preparing', allowedRoles: ['seller', 'admin'] },
  { from: 'accepted', to: 'cancelled', allowedRoles: ['seller', 'admin'] },

  { from: 'confirmed', to: 'preparing', allowedRoles: ['seller', 'admin'] },
  { from: 'confirmed', to: 'cancelled', allowedRoles: ['seller', 'admin'] },

  { from: 'preparing', to: 'gift_wrapping', allowedRoles: ['seller', 'admin'] },
  { from: 'preparing', to: 'ready_for_pickup', allowedRoles: ['seller', 'admin'] },
  { from: 'preparing', to: 'ready_for_dispatch', allowedRoles: ['seller', 'admin'] },
  { from: 'preparing', to: 'cancelled', allowedRoles: ['admin'] },

  { from: 'gift_wrapping', to: 'ready_for_pickup', allowedRoles: ['seller', 'admin'] },
  { from: 'gift_wrapping', to: 'ready_for_dispatch', allowedRoles: ['seller', 'admin'] },

  { from: 'ready_for_pickup', to: 'delivered', allowedRoles: ['seller', 'customer', 'admin'] },
  { from: 'ready_for_dispatch', to: 'dispatched', allowedRoles: ['seller', 'admin'] },

  // STRICT: After dispatched, ONLY delivered is permitted.
  { from: 'dispatched', to: 'delivered', allowedRoles: ['seller', 'customer', 'admin'] },
];

export function canFulfillmentTransition(
  from: FulfillmentStatus,
  to: FulfillmentStatus,
  role: FulfillmentRole,
): boolean {
  return FULFILLMENT_TRANSITIONS.some(
    (rule) => rule.from === from && rule.to === to && rule.allowedRoles.includes(role),
  );
}

export function transitionFulfillmentOrder(
  order: FulfillmentOrder,
  to: FulfillmentStatus,
  actorSub: string,
  role: FulfillmentRole,
  explanation?: string,
): FulfillmentOrder {
  if (!canFulfillmentTransition(order.status, to, role)) {
    throw new Error(
      `Illegal order transition from "${order.status}" to "${to}" for role "${role}".`,
    );
  }
  const now = new Date().toISOString();
  return {
    ...order,
    status: to,
    updatedAt: now,
    statusHistory: [
      ...order.statusHistory,
      {
        status: to,
        timestamp: now,
        updatedBy: actorSub,
        ...(explanation ? { explanation } : {}),
      },
    ],
  };
}
