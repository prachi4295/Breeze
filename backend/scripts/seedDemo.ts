/**
 * Clearly labelled DEMO seed payload generator for Crochet Studio AI.
 * Safe by default: prints JSON items to stdout and refuses to write to AWS
 * unless explicit --apply --table=<name> --profile=<profile> flags are supplied.
 */

export function buildDemoSeedItems() {
  const now = new Date().toISOString();
  return [
    {
      PK: 'USER#demo-customer-01',
      SK: 'PROFILE',
      GSI1PK: 'USERS',
      GSI1SK: `${now}#demo-customer-01`,
      label: 'DEMO_FIXTURE',
      displayName: 'Demo Customer',
      role: 'customer',
      skillLevel: 'beginner',
    },
    {
      PK: 'USER#demo-seller-01',
      SK: 'PROFILE',
      GSI1PK: 'USERS',
      GSI1SK: `${now}#demo-seller-01`,
      label: 'DEMO_FIXTURE',
      displayName: 'Demo Approved Seller',
      role: 'seller',
    },
    {
      PK: 'VENDOR#demo-vendor-01',
      SK: 'PROFILE',
      GSI1PK: 'VENDORS#ACTIVE',
      GSI1SK: 'Jaipur#demo-vendor-01',
      label: 'DEMO_FIXTURE',
      storeName: 'Ananya Knotworks (Sample)',
      storeType: 'local_vendor',
      approved: true,
    },
    {
      PK: 'VENDOR#demo-vendor-01',
      SK: 'PRODUCT#demo-prod-teddy',
      GSI1PK: 'PRODUCTS#finished_goods',
      GSI1SK: '0000089900#demo-prod-teddy',
      label: 'DEMO_FIXTURE',
      title: 'Handmade Pastel Teddy Bear (Sample)',
      pricePaise: 89900,
      currency: 'INR',
      stock: 5,
      giftWrappingEnabled: true,
      giftWrapPricePaise: 9900,
    },
    {
      PK: 'USER#demo-customer-01',
      SK: 'PROJECT#demo-proj-01',
      GSI1PK: 'USER#demo-customer-01#PROJECTS',
      GSI1SK: `${now}#demo-proj-01`,
      label: 'DEMO_FIXTURE',
      title: 'Spiral Cotton Coaster (Sample)',
      status: 'in_progress',
      progressPct: 50,
    },
  ];
}

if (process.argv[1]?.endsWith('seedDemo.ts') || process.argv[1]?.endsWith('seedDemo.js')) {
  const items = buildDemoSeedItems();
  console.log(JSON.stringify({ mode: 'dry_run', count: items.length, items }, null, 2));
}
