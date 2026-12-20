import { z } from 'zod';
import { ListingCategorySchema } from './marketplace.js';
import { PaiseSchema } from './money.js';

/**
 * Shared schemas for Seller Onboarding, Admin Approval, Storefronts, and Product CRUD.
 * All prices are integer minor units (paise), currency INR.
 */

export const StoreTypeSchema = z.enum(['local_vendor', 'independent_creator']);
export type StoreType = z.infer<typeof StoreTypeSchema>;

export const SellerApplicationSchema = z.object({
  storeName: z.string().trim().min(2).max(80),
  storeType: StoreTypeSchema,
  location: z.string().trim().min(2).max(80),
  description: z.string().trim().min(10).max(600),
  policies: z.string().trim().min(10).max(600),
});
export type SellerApplication = z.infer<typeof SellerApplicationSchema>;

export const ProductCrudSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(800),
  category: ListingCategorySchema,
  pricePaise: PaiseSchema,
  stock: z.number().int().nonnegative().max(10_000),
  leadTimeDays: z.number().int().nonnegative().max(120),
  customisationOptions: z.array(z.string().trim().min(1).max(60)).max(10),
  giftWrappingEnabled: z.boolean(),
  giftWrapPricePaise: PaiseSchema,
  imageKeys: z.array(z.string().min(1).max(256)).max(8),
});
export type ProductCrudInput = z.infer<typeof ProductCrudSchema>;
