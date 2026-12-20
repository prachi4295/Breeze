import { describe, expect, it } from 'vitest';
import {
  applyAsSeller,
  approveSellerApplication,
  updateSellerProduct,
} from './sellerAuthz.js';

const validProduct = {
  title: 'Pastel Rose Coaster Set',
  description: 'Handmade combed cotton coasters in dusty rose.',
  category: 'finished_goods',
  pricePaise: 89900,
  stock: 5,
  leadTimeDays: 3,
  customisationOptions: ['Colour'],
  giftWrappingEnabled: true,
  giftWrapPricePaise: 9900,
  imageKeys: ['products/s1/coaster.jpg'],
};

function jwtEvent(sub: string, groups: string[], body?: unknown, id?: string) {
  return {
    requestContext: {
      authorizer: {
        jwt: {
          claims: {
            sub,
            'cognito:groups': `[${groups.join(' ')}]`,
          },
        },
      },
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    pathParameters: id ? { id } : undefined,
  };
}

describe('seller onboarding, admin approval, and ownership authorisation', () => {
  it('allows customer to apply but never grants seller role', async () => {
    const res = await applyAsSeller(
      jwtEvent('cust-1', ['customer'], {
        storeName: 'Yarn Corner',
        storeType: 'local_vendor',
        location: 'Jaipur',
        description: 'Hand-dyed cotton yarns and gift kits.',
        policies: 'Ships within 3 business days.',
      }),
    );
    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body) as { status: string };
    expect(body.status).toBe('pending_review');
  });

  it('blocks customers and sellers from self-approving; allows admin only', async () => {
    expect((await approveSellerApplication(jwtEvent('c1', ['customer'], undefined, 'app-1'))).statusCode).toBe(403);
    expect((await approveSellerApplication(jwtEvent('s1', ['seller'], undefined, 'app-1'))).statusCode).toBe(403);
    expect((await approveSellerApplication(jwtEvent('a1', ['admin'], undefined, 'app-1'))).statusCode).toBe(200);
  });

  it('enforces seller role AND ownership (seller A cannot edit seller B product)', async () => {
    // Customer denied
    expect(
      (await updateSellerProduct(jwtEvent('cust-1', ['customer'], validProduct, 'p1'), 'seller-a')).statusCode,
    ).toBe(403);

    // Seller B denied editing Seller A product
    expect(
      (await updateSellerProduct(jwtEvent('seller-b', ['seller'], validProduct, 'p1'), 'seller-a')).statusCode,
    ).toBe(403);

    // Seller A allowed editing own product
    expect(
      (await updateSellerProduct(jwtEvent('seller-a', ['seller'], validProduct, 'p1'), 'seller-a')).statusCode,
    ).toBe(200);

    // Float price rejected by integer paise schema
    expect(
      (
        await updateSellerProduct(
          jwtEvent('seller-a', ['seller'], { ...validProduct, pricePaise: 123.45 }, 'p1'),
          'seller-a',
        )
      ).statusCode,
    ).toBe(400);
  });
});
