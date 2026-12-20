import type { FulfillmentStatus, GiftDetails } from '@crochet-studio/shared';
import type { VerifiedIdentity } from './auth.js';
import { HttpError } from './http.js';

/**
 * Privacy, conversation access, and attachment validation guards (Prompt 12).
 */

const ALLOWED_ATTACHMENT_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

const ADDRESS_VISIBLE_AFTER_ACCEPTANCE: ReadonlySet<FulfillmentStatus> = new Set([
  'accepted',
  'confirmed',
  'preparing',
  'gift_wrapping',
  'ready_for_pickup',
  'ready_for_dispatch',
  'dispatched',
  'delivered',
]);

export interface GiftOrderAccessContext {
  customerSub: string;
  sellerSub: string;
  status: FulfillmentStatus;
  gift: GiftDetails;
}

/**
 * Strips recipientAddress and recipientContact unless caller is:
 * (a) the ordering customer, OR
 * (b) the assigned seller AND the order has been accepted (or admin).
 * Never returns private recipient info to seller B, other customers, or anonymous callers.
 */
export function redactGiftDetailsForCaller(
  identity: VerifiedIdentity | null,
  ctx: GiftOrderAccessContext,
  options: { isListEndpoint?: boolean } = {},
): GiftDetails {
  const strip = (): GiftDetails => ({
    ...ctx.gift,
    recipientAddress: null,
    recipientContact: null,
  });

  if (!identity || options.isListEndpoint) return strip();
  if (identity.groups.includes('admin')) return ctx.gift;
  if (identity.sub === ctx.customerSub) return ctx.gift;
  if (identity.sub === ctx.sellerSub && ADDRESS_VISIBLE_AFTER_ACCEPTANCE.has(ctx.status)) {
    return ctx.gift;
  }

  return strip();
}

export function assertCanReadGiftRecipientPii(
  identity: VerifiedIdentity | null,
  ctx: GiftOrderAccessContext,
): void {
  if (!identity) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Authentication required.');
  }
  const allowed =
    identity.groups.includes('admin') ||
    identity.sub === ctx.customerSub ||
    identity.sub === ctx.sellerSub;
  if (!allowed) {
    throw new HttpError(403, 'FORBIDDEN', 'Not authorised to read recipient details.');
  }
}

export function canAccessConversation(
  identity: VerifiedIdentity | null,
  conversation: { customerSub: string; sellerSub: string },
): boolean {
  if (!identity) return false;
  if (identity.groups.includes('support') || identity.groups.includes('admin')) return true;
  return identity.sub === conversation.customerSub || identity.sub === conversation.sellerSub;
}

export function validateAttachmentUpload(contentType: string, sizeBytes: number): void {
  if (!ALLOWED_ATTACHMENT_TYPES.has(contentType.toLowerCase())) {
    throw new HttpError(
      400,
      'INVALID_ATTACHMENT_TYPE',
      'Only image/jpeg, image/png, and image/webp attachments are allowed.',
    );
  }
  if (!Number.isInteger(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_ATTACHMENT_BYTES) {
    throw new HttpError(
      400,
      'INVALID_ATTACHMENT_SIZE',
      `Attachment size must be between 1 byte and ${MAX_ATTACHMENT_BYTES} bytes (5 MB).`,
    );
  }
}
