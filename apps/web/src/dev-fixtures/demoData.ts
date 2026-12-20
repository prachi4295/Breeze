import {
  createMoney,
  parsePatternText,
  type CrochetPattern,
  type CrochetProject,
  type MarketplaceListing,
  type MarketplaceOrder,
} from '@crochet-studio/shared';

/**
 * MOCK / DEV FIXTURE DATA
 * Used ONLY when VITE_DEMO_MODE=true.
 * Never persisted in AWS.
 */
export const DEMO_USER = {
  id: 'demo-user-01',
  displayName: 'Demo Maker',
  role: 'buyer' as const,
};

export const DEMO_PATTERNS: readonly CrochetPattern[] = [
  {
    id: 'demo-pat-coaster-01',
    title: 'Spiral Cotton Coaster',
    description: 'Quick cotton coaster worked in continuous spiral rounds.',
    difficulty: 'beginner',
    hookSizeMm: 4,
    yarnWeight: 'worsted',
    schemaVersion: 1,
    createdAt: '2026-12-20T08:00:00.000Z',
    updatedAt: '2026-12-20T08:00:00.000Z',
    parts: [
      {
        id: 'part-base',
        name: 'Coaster Base',
        construction: 'spiral',
        colorHex: '#D99BA6',
        rows: parsePatternText(
          [
            'Round 1: mr, sc 6 (6)',
            'Round 2: *inc* x6 (12)',
            'Round 3: *sc 1, inc 1* x6 (18)',
            'Round 4: *sc 2, inc 1* x6 (24)',
          ].join('\n'),
        ).rows,
      },
    ],
  },
  {
    id: 'demo-pat-dishcloth-02',
    title: 'Textured Sage Dishcloth',
    description: 'Flat cotton square alternating single and half-double crochet rows.',
    difficulty: 'beginner',
    hookSizeMm: 4.5,
    yarnWeight: 'dk',
    schemaVersion: 1,
    createdAt: '2026-12-19T12:00:00.000Z',
    updatedAt: '2026-12-20T07:30:00.000Z',
    parts: [
      {
        id: 'part-square',
        name: 'Dishcloth Panel',
        construction: 'flat',
        colorHex: '#C7D4C0',
        rows: parsePatternText(
          [
            'Row 1: ch 20 (20)',
            'Row 2: sc 20 (20)',
            'Row 3: hdc 20 (20)',
            'Row 4: sc 20 (20)',
          ].join('\n'),
        ).rows,
      },
    ],
  },
  {
    id: 'demo-pat-pouch-03',
    title: 'Lavender Earbud Pouch',
    description: 'Compact pouch with a magic ring base and straight body rounds.',
    difficulty: 'intermediate',
    hookSizeMm: 3.5,
    yarnWeight: 'dk',
    schemaVersion: 1,
    createdAt: '2026-12-18T10:00:00.000Z',
    updatedAt: '2026-12-19T18:15:00.000Z',
    parts: [
      {
        id: 'part-pouch-body',
        name: 'Pouch Body',
        construction: 'round',
        colorHex: '#DCD4EF',
        rows: parsePatternText(
          [
            'Round 1: mr, sc 8 (8)',
            'Round 2: *inc* x8 (16)',
            'Round 3: sc 16 (16)',
            'Round 4: sc 16 (16)',
            'Round 5: sc 16 (16)',
          ].join('\n'),
        ).rows,
      },
    ],
  },
];

export const DEMO_PROJECTS: readonly CrochetProject[] = [
  {
    id: 'demo-proj-01',
    patternId: 'demo-pat-coaster-01',
    patternTitle: 'Spiral Cotton Coaster',
    status: 'in_progress',
    currentPartIndex: 0,
    currentRowIndex: 2,
    totalRows: 4,
    yarnLabel: 'Combed Cotton 4-ply — Dusty Rose',
    notes: 'Testing tighter tension on Round 2 increases.',
    updatedAt: '2026-12-20T08:10:00.000Z',
  },
  {
    id: 'demo-proj-02',
    patternId: 'demo-pat-dishcloth-02',
    patternTitle: 'Textured Sage Dishcloth',
    status: 'completed',
    currentPartIndex: 0,
    currentRowIndex: 4,
    totalRows: 4,
    yarnLabel: 'Mercerized Cotton — Sage',
    notes: 'Finished border cleanly; ready to block.',
    updatedAt: '2026-12-19T19:00:00.000Z',
  },
];

export const DEMO_LISTINGS: readonly MarketplaceListing[] = [
  {
    id: 'demo-list-01',
    sellerId: 'seller-ananya',
    sellerName: 'Ananya Knotworks',
    title: 'Hand-Crocheted Rose Coaster Set (4 pcs)',
    description: 'Combed cotton coasters in dusty rose and ivory, gift-ready.',
    category: 'finished_goods',
    price: createMoney(89900),
    stock: 6,
    accentHex: '#D99BA6',
    active: true,
  },
  {
    id: 'demo-list-02',
    sellerId: 'seller-meera',
    sellerName: 'Meera Yarn Studio',
    title: 'Pastel Cotton Yarn Kit — 4 Skeins',
    description: 'Curated DK weight cotton skeins in ivory, sage, lavender, and muted pink.',
    category: 'yarn_kits',
    price: createMoney(124900),
    stock: 12,
    accentHex: '#DCD4EF',
    active: true,
  },
  {
    id: 'demo-list-03',
    sellerId: 'seller-ananya',
    sellerName: 'Ananya Knotworks',
    title: 'Ergonomic Lavender Hook Set (3–6 mm)',
    description: 'Smooth aluminum shafts with soft-grip pastel handles.',
    category: 'tools',
    price: createMoney(64950),
    stock: 9,
    accentHex: '#C7D4C0',
    active: true,
  },
];

export const DEMO_ORDERS: readonly MarketplaceOrder[] = [
  {
    id: 'demo-order-01',
    buyerId: 'demo-user-01',
    sellerId: 'seller-ananya',
    sellerName: 'Ananya Knotworks',
    listingId: 'demo-list-01',
    listingTitle: 'Hand-Crocheted Rose Coaster Set (4 pcs)',
    quantity: 1,
    unitPrice: createMoney(89900),
    subtotal: createMoney(89900),
    gift: {
      isGift: true,
      recipientName: 'Priya',
      message: 'Happy housewarming!',
      giftWrapFee: createMoney(9900),
    },
    total: createMoney(99800),
    status: 'paid',
    messages: [
      {
        id: 'demo-msg-01',
        orderId: 'demo-order-01',
        senderRole: 'buyer',
        senderName: 'Demo Maker',
        body: 'Could you include a sage ribbon on the gift wrap?',
        sentAt: '2026-12-20T08:05:00.000Z',
      },
    ],
    createdAt: '2026-12-20T08:00:00.000Z',
    updatedAt: '2026-12-20T08:05:00.000Z',
  },
];

export interface SampleVendor {
  id: string;
  name: string;
  city: string;
  specialty: string;
  accentHex: string;
}

export interface SampleCreator {
  id: string;
  name: string;
  focus: string;
  accentHex: string;
}

export interface SampleTestimonial {
  id: string;
  quote: string;
  author: string;
  role: string;
}

export const DEMO_VENDORS: readonly SampleVendor[] = [
  {
    id: 'vendor-1',
    name: 'Ananya Knotworks',
    city: 'Jaipur',
    specialty: 'Hand-dyed cotton coasters & homeware',
    accentHex: '#D99BA6',
  },
  {
    id: 'vendor-2',
    name: 'Meera Yarn Studio',
    city: 'Bengaluru',
    specialty: 'Curated pastel DK & worsted yarn kits',
    accentHex: '#DCD4EF',
  },
  {
    id: 'vendor-3',
    name: 'Saffron & Stitch',
    city: 'Pune',
    specialty: 'Ergonomic hooks & beginner gift boxes',
    accentHex: '#C7D4C0',
  },
];

export const DEMO_CREATORS: readonly SampleCreator[] = [
  {
    id: 'creator-1',
    name: 'Kavya Nair',
    focus: 'Amigurumi & spiral geometry patterns',
    accentHex: '#EBC6CC',
  },
  {
    id: 'creator-2',
    name: 'Riya Deshmukh',
    focus: 'Textured cotton dishcloths & home accents',
    accentHex: '#C7D4C0',
  },
  {
    id: 'creator-3',
    name: 'Neha Verma',
    focus: 'Soft pastel wearables & tote bags',
    accentHex: '#DCD4EF',
  },
];

export const DEMO_TESTIMONIALS: readonly SampleTestimonial[] = [
  {
    id: 'test-1',
    quote:
      'Checking my stitch counts row by row before picking up a hook saved me from frogging an entire bag.',
    author: 'Sample Maker A',
    role: 'Hobbyist (Sample content)',
  },
  {
    id: 'test-2',
    quote:
      'The material calculator gives exact yarn estimates and keeps my handmade gift orders organized.',
    author: 'Sample Maker B',
    role: 'Independent Creator (Sample content)',
  },
  {
    id: 'test-3',
    quote:
      'Switching to the non-3D stitch map on my phone makes following tricky rounds effortless.',
    author: 'Sample Maker C',
    role: 'Learner (Sample content)',
  },
];
