import { z } from 'zod';
import { MoneySchema } from './money.js';
import { OrderStatusSchema, UserRoleSchema } from './orders.js';

/**
 * Shared schemas for Multi-Vendor Marketplace, gifting, My Orders, and Seller Portal.
 * All money values are integer minor units (paise), currency INR.
 */

export const ListingCategorySchema = z.enum([
  'finished_goods',
  'patterns',
  'yarn_kits',
  'tools',
]);
export type ListingCategory = z.infer<typeof ListingCategorySchema>;

export const MarketplaceListingSchema = z.object({
  id: z.string().min(1).max(64),
  sellerId: z.string().min(1).max(64),
  sellerName: z.string().min(1).max(80),
  title: z.string().min(1).max(120),
  description: z.string().max(600),
  category: ListingCategorySchema,
  price: MoneySchema,
  stock: z.number().int().nonnegative(),
  accentHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#EBC6CC'),
  active: z.boolean().default(true),
});
export type MarketplaceListing = z.infer<typeof MarketplaceListingSchema>;

export const GiftOptionsSchema = z.object({
  isGift: z.boolean().default(false),
  recipientName: z.string().max(80).default(''),
  message: z.string().max(300).default(''),
  giftWrapFee: MoneySchema,
});
export type GiftOptions = z.infer<typeof GiftOptionsSchema>;

export const OrderMessageSchema = z.object({
  id: z.string().min(1).max(64),
  orderId: z.string().min(1).max(64),
  senderRole: UserRoleSchema,
  senderName: z.string().min(1).max(80),
  body: z.string().trim().min(1).max(500),
  sentAt: z.string().datetime(),
});
export type OrderMessage = z.infer<typeof OrderMessageSchema>;

export const MarketplaceOrderSchema = z.object({
  id: z.string().min(1).max(64),
  buyerId: z.string().min(1).max(64),
  sellerId: z.string().min(1).max(64),
  sellerName: z.string().min(1).max(80),
  listingId: z.string().min(1).max(64),
  listingTitle: z.string().min(1).max(120),
  quantity: z.number().int().positive().max(20),
  unitPrice: MoneySchema,
  subtotal: MoneySchema,
  gift: GiftOptionsSchema,
  total: MoneySchema,
  status: OrderStatusSchema,
  messages: z.array(OrderMessageSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type MarketplaceOrder = z.infer<typeof MarketplaceOrderSchema>;

export const GIFT_WRAP_FEE_PAISE = 9900 as const; // ₹99.00 integer paise
