import { describe, expect, it } from 'vitest';
import { GiftDetailsSchema } from '@crochet-studio/shared';
import {
  assertCanReadGiftRecipientPii,
  canAccessConversation,
  MAX_ATTACHMENT_BYTES,
  redactGiftDetailsForCaller,
  validateAttachmentUpload,
} from './giftingAuthz.js';
import { HttpError } from './http.js';

const sampleGift = GiftDetailsSchema.parse({
  isGift: true,
  recipientName: 'Priya',
  recipientAddress: {
    fullName: 'Priya Sen',
    line1: '42 Lavender Street',
    city: 'Pune',
    state: 'MH',
    postalCode: '411001',
    phone: '9876543210',
  },
  recipientContact: '9876543210',
  giftMessage: 'Enjoy!',
  giftWrappingRequested: true,
  giftWrappingPrice: 9900,
  hidePrice: true,
  anonymousGift: true,
  giftPreparationStatus: 'accepted',
});

describe('gifting privacy, messaging access, and attachment guards', () => {
  it('blocks seller B, other customers, and anonymous users from reading recipient address/contact', () => {
    const ctx = { customerSub: 'cust-a', sellerSub: 'seller-a', status: 'accepted' as const, gift: sampleGift };

    expect(redactGiftDetailsForCaller(null, ctx).recipientAddress).toBeNull();
    expect(
      redactGiftDetailsForCaller({ sub: 'seller-b', groups: ['seller'] }, ctx).recipientAddress,
    ).toBeNull();
    expect(
      redactGiftDetailsForCaller({ sub: 'cust-b', groups: ['customer'] }, ctx).recipientContact,
    ).toBeNull();

    // Never expose on list endpoints even to owner
    expect(
      redactGiftDetailsForCaller({ sub: 'cust-a', groups: ['customer'] }, ctx, {
        isListEndpoint: true,
      }).recipientAddress,
    ).toBeNull();

    // Ordering customer & assigned seller (after acceptance) may read
    expect(
      redactGiftDetailsForCaller({ sub: 'cust-a', groups: ['customer'] }, ctx).recipientAddress,
    ).not.toBeNull();
    expect(
      redactGiftDetailsForCaller({ sub: 'seller-a', groups: ['seller'] }, ctx).recipientAddress,
    ).not.toBeNull();

    // Assigned seller does NOT get address before acceptance
    expect(
      redactGiftDetailsForCaller(
        { sub: 'seller-a', groups: ['seller'] },
        { ...ctx, status: 'pending' },
      ).recipientAddress,
    ).toBeNull();

    expect(() =>
      assertCanReadGiftRecipientPii({ sub: 'seller-b', groups: ['seller'] }, ctx),
    ).toThrow(HttpError);
  });

  it('restricts conversations strictly to customer, order seller, and support group', () => {
    const conv = { customerSub: 'cust-a', sellerSub: 'seller-a' };
    expect(canAccessConversation({ sub: 'cust-a', groups: ['customer'] }, conv)).toBe(true);
    expect(canAccessConversation({ sub: 'seller-a', groups: ['seller'] }, conv)).toBe(true);
    expect(canAccessConversation({ sub: 'mod-1', groups: ['support'] }, conv)).toBe(true);
    expect(canAccessConversation({ sub: 'cust-b', groups: ['customer'] }, conv)).toBe(false);
    expect(canAccessConversation({ sub: 'seller-b', groups: ['seller'] }, conv)).toBe(false);
    expect(canAccessConversation(null, conv)).toBe(false);
  });

  it('enforces attachment MIME allowlist and 5 MB limit', () => {
    expect(() => validateAttachmentUpload('image/jpeg', 1024)).not.toThrow();
    expect(() => validateAttachmentUpload('image/png', 2048)).not.toThrow();
    expect(() => validateAttachmentUpload('image/webp', 4096)).not.toThrow();
    expect(() => validateAttachmentUpload('image/svg+xml', 1024)).toThrow(HttpError);
    expect(() => validateAttachmentUpload('image/png', MAX_ATTACHMENT_BYTES + 1)).toThrow(HttpError);
  });
});
