import type { UserRole } from '@crochet-studio/shared';

export interface NavItem {
  label: string;
  to: string;
  phase: number;
  summary: string;
  roles?: readonly UserRole[];
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    label: 'Dashboard',
    to: '/dashboard',
    phase: 1,
    summary: 'Your workspace overview, active projects, and quick actions.',
  },
  {
    label: 'AI Design Studio',
    to: '/ai-design-studio',
    phase: 5,
    summary: 'Idea and image-to-design exploration powered by Bedrock or demo adapter.',
  },
  {
    label: 'Pattern Studio',
    to: '/pattern-studio',
    phase: 2,
    summary: 'Create, edit, and deterministically validate crochet patterns.',
  },
  {
    label: '3D Crochet Studio',
    to: '/3d-crochet-studio',
    phase: 3,
    summary: 'Procedural 3D crochet simulator with accessible non-3D fallback.',
  },
  {
    label: 'Learning Centre',
    to: '/learning-centre',
    phase: 4,
    summary: 'Guided stitch lessons, gauge tutorials, and practice checklists.',
  },
  {
    label: 'Material Calculator',
    to: '/material-calculator',
    phase: 4,
    summary: 'Yarn weight, yardage, hook size, and INR cost estimator.',
  },
  {
    label: 'Crochet Marketplace',
    to: '/marketplace',
    phase: 6,
    summary: 'Multi-vendor crochet shop with gifting and order messaging.',
  },
  {
    label: 'My Orders',
    to: '/my-orders',
    phase: 6,
    summary: 'View marketplace orders, gift notes, and seller messages.',
  },
  {
    label: 'My Projects',
    to: '/my-projects',
    phase: 2,
    summary: 'Track active works-in-progress, row counters, and yarn notes.',
  },
  {
    label: 'Pattern Library',
    to: '/pattern-library',
    phase: 2,
    summary: 'Browse and organize your saved crochet patterns.',
  },
  {
    label: 'Profile & Settings',
    to: '/profile',
    phase: 1,
    summary: 'Manage display name, yarn preferences, and demo role.',
  },
  {
    label: 'Seller Portal',
    to: '/seller-portal',
    phase: 6,
    summary: 'Manage listings, fulfillment state transitions, and buyer messages.',
    roles: ['seller'],
  },
];
