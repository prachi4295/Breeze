import { describe, expect, it } from 'vitest';
import {
  canEditGiftDetails,
  GiftDetailsSchema,
  proposeWrappingAlternative,
  sanitizeGiftMessage,
  validateRequestedDeliveryDate,
} from './gifting.js';

describe('giftDetails schema, sanitisation, and domain rules', () => {
  it('sanitises HTML tags and control characters in gift messages', () => {
    expect(sanitizeGiftMessage('  <script>hi</script> Happy Birthday! \x07 ')).toBe(
      'scripthi/script Happy Birthday!',
    );
  });

  it('allows gift edits only before preparing status', () => {
    expect(canEditGiftDetails('pending')).toBe(true);
    expect(canEditGiftDetails('confirmed')).toBe(true);
    expect(canEditGiftDetails('preparing')).toBe(false);
    expect(canEditGiftDetails('gift_wrapping')).toBe(false);
    expect(canEditGiftDetails('dispatched')).toBe(false);
  });

  it('validates requested delivery date against lead time', () => {
    const now = new Date('2026-12-20T00:00:00.000Z');
    expect(validateRequestedDeliveryDate('2026-12-21', 3, now).valid).toBe(false);
    expect(validateRequestedDeliveryDate('2026-12-25', 3, now).valid).toBe(true);
  });

  it('moves order to awaiting_customer_response when seller proposes wrapping alternative', () => {
    const base = GiftDetailsSchema.parse({
      isGift: true,
      recipientName: 'Priya',
      giftWrappingRequested: true,
      giftWrappingPrice: 9900,
      hidePrice: true,
      anonymousGift: false,
      giftPreparationStatus: 'pending_review',
    });

    const out = proposeWrappingAlternative(base, {
      proposedPricePaise: 14900,
      note: 'Handmade cotton box',
    });
    expect(out.nextOrderStatus).toBe('awaiting_customer_response');
    expect(out.nextGift.giftPreparationStatus).toBe('alternative_proposed');
    // Original fixed price is NOT silently overwritten before customer approval.
    expect(out.nextGift.giftWrappingPrice).toBe(9900);
  });
});
