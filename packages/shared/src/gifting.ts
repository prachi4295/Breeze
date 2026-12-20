import { z } from 'zod';
import {
  ShippingAddressSchema,
  type FulfillmentStatus,
} from './fulfillmentOrders.js';
import { PaiseSchema } from './money.js';

/**
 * Full giftDetails schema & domain rules (Prompt 12).
 * - Wrapping price is a fixed integer paise amount set by the seller beforehand.
 * - "Hide price" produces a price-free packing slip.
 * - "Anonymous gift" hides sender from recipient ONLY (seller always sees sender).
 * - Requested delivery date is validated against lead time (never promised).
 * - Permitted gift edits allowed ONLY before status reaches "preparing".
 */

export const GiftPreparationStatusSchema = z.enum([
  'not_applicable',
  'pending_review',
  'accepted',
  'declined_refund_due',
  'alternative_proposed',
  'wrapping_in_progress',
  'packaging_complete',
]);
export type GiftPreparationStatus = z.infer<typeof GiftPreparationStatusSchema>;

export const GiftDetailsSchema = z.object({
  isGift: z.boolean(),
  recipientName: z.string().trim().max(80).default(''),
  recipientAddress: ShippingAddressSchema.nullable().default(null),
  recipientContact: z.string().trim().max(20).nullable().default(null),
  giftMessage: z.string().max(300).default(''),
  giftWrappingRequested: z.boolean().default(false),
  giftWrappingAccepted: z.boolean().nullable().default(null),
  /** Fixed seller price in integer paise (INR). Seller can never silently raise it. */
  giftWrappingPrice: PaiseSchema.default(0),
  hidePrice: z.boolean().default(false),
  anonymousGift: z.boolean().default(false),
  requestedDeliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null),
  giftInstructions: z.string().max(300).default(''),
  giftPreparationStatus: GiftPreparationStatusSchema.default('not_applicable'),
});
export type GiftDetails = z.infer<typeof GiftDetailsSchema>;

/** Strips HTML angle brackets and ASCII control chars from gift messages. */
export function sanitizeGiftMessage(raw: string): string {
  let out = '';
  for (const ch of raw) {
    const code = ch.charCodeAt(0);
    if (code >= 0 && code <= 31 && ch !== '\n') continue;
    if (ch === '<' || ch === '>') continue;
    out += ch;
  }
  return out.trim().slice(0, 300);
}

const PRE_PREPARING_STATUSES: ReadonlySet<FulfillmentStatus> = new Set([
  'pending',
  'accepted',
  'awaiting_customer_response',
  'confirmed',
]);

export function canEditGiftDetails(status: FulfillmentStatus): boolean {
  return PRE_PREPARING_STATUSES.has(status);
}

export function validateRequestedDeliveryDate(
  isoDate: string,
  leadTimeDays: number,
  now: Date = new Date(),
): { valid: boolean; earliestDate: string; reason?: string } {
  const earliest = new Date(now.getTime() + leadTimeDays * 86_400_000);
  const earliestDate = earliest.toISOString().slice(0, 10);
  if (isoDate < earliestDate) {
    return {
      valid: false,
      earliestDate,
      reason: `Requested date must be on or after ${earliestDate} (product lead time: ${leadTimeDays} day(s)). Delivery dates are requests, not guarantees.`,
    };
  }
  return { valid: true, earliestDate };
}

export interface WrappingProposal {
  proposedPricePaise: number;
  note: string;
}

/**
 * Seller cannot silently raise wrapping price: any change moves the order
 * to "awaiting_customer_response" and requires explicit customer approval.
 */
export function proposeWrappingAlternative(
  current: GiftDetails,
  proposal: WrappingProposal,
): { nextGift: GiftDetails; nextOrderStatus: 'awaiting_customer_response' } {
  return {
    nextGift: {
      ...current,
      giftPreparationStatus: 'alternative_proposed',
      giftInstructions: `${current.giftInstructions ? current.giftInstructions + ' | ' : ''}Proposed wrap: ${proposal.note} (${proposal.proposedPricePaise} paise)`,
    },
    nextOrderStatus: 'awaiting_customer_response',
  };
}
