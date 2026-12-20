import * as React from 'react';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  canRoleTransitionOrder,
  formatMoneyINR,
  type OrderStatus,
} from '@crochet-studio/shared';
import { Send } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/common';
import { appConfig } from '@/config/env';
import { services } from '@/services';

const SELLER_NEXT_STEPS: ReadonlyArray<{ status: OrderStatus; label: string }> = [
  { status: 'accepted_by_seller', label: 'Accept Order' },
  { status: 'in_progress', label: 'Mark In Progress' },
  { status: 'shipped', label: 'Mark Shipped' },
];

export function SellerPortalPage(): React.JSX.Element {
  const queryClient = useQueryClient();
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const { data: listings = [] } = useQuery({
    queryKey: ['listings'],
    queryFn: () => services.data.listListings(),
    enabled: appConfig.demoMode,
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['orders'],
    queryFn: () => services.data.listOrders(),
    enabled: appConfig.demoMode,
  });

  const toggleMutation = useMutation({
    mutationFn: (listingId: string) => services.data.toggleListingActive(listingId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['listings'] });
    },
  });

  const transitionMutation = useMutation({
    mutationFn: ({ orderId, nextStatus }: { orderId: string; nextStatus: OrderStatus }) =>
      services.data.transitionOrder(orderId, nextStatus, 'seller'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  const replyMutation = useMutation({
    mutationFn: ({ orderId, body }: { orderId: string; body: string }) =>
      services.data.addOrderMessage(orderId, 'seller', body),
    onSuccess: (_, vars) => {
      setReplyDrafts((prev) => ({ ...prev, [vars.orderId]: '' }));
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="sage">Seller Portal</Badge>
            <Badge variant="rose">Demo Seller View (Not AWS)</Badge>
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-charcoal">Seller Portal</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Manage your storefront, products &amp; inventory, and incoming fulfillment orders.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button size="sm" variant="outline" disabled>
                  Payouts &amp; Tax
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>Coming in Phase 10 (Payments &amp; payouts).</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button size="sm" variant="outline" disabled>
                  Analytics
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>Coming in Phase 11 (Seller analytics).</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {!appConfig.demoMode ? (
        <Card>
          <CardHeader>
            <CardTitle>AWS Authorization Pending</CardTitle>
            <CardDescription>
              Seller Portal requires verified Cognito <code>seller</code> group membership and
              ownership checks. Set <code>VITE_DEMO_MODE=true</code> to preview locally.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Seller Overview</TabsTrigger>
            <TabsTrigger value="gifts">Gift Orders</TabsTrigger>
            <TabsTrigger value="products">Products &amp; Inventory</TabsTrigger>
            <TabsTrigger value="settings">Store Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Active Listings</CardDescription>
                  <CardTitle className="text-3xl font-bold">
                    {listings.filter((l) => l.active).length}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Incoming Orders</CardDescription>
                  <CardTitle className="text-3xl font-bold">{orders.length}</CardTitle>
                </CardHeader>
              </Card>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-xl font-bold text-charcoal">Incoming Orders</h2>
              {orders.length === 0 ? (
                <Card>
                  <CardContent className="py-6 text-center text-sm text-charcoal-muted">
                    No incoming orders yet.
                  </CardContent>
                </Card>
              ) : (
                orders.map((order) => {
                  const draft = replyDrafts[order.id] ?? '';
                  return (
                    <Card key={order.id}>
                      <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                          <CardTitle className="text-base">{order.listingTitle}</CardTitle>
                          <Badge variant="lavender" className="capitalize">
                            {order.status.replaceAll('_', ' ')}
                          </Badge>
                        </div>
                        <CardDescription>
                          {order.id} · Qty {order.quantity} · {formatMoneyINR(order.total)}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex flex-wrap gap-2">
                          {SELLER_NEXT_STEPS.filter((step) =>
                            canRoleTransitionOrder(order.status, step.status, 'seller'),
                          ).map((step) => (
                            <Button
                              key={step.status}
                              size="sm"
                              disabled={transitionMutation.isPending}
                              onClick={() =>
                                transitionMutation.mutate({
                                  orderId: order.id,
                                  nextStatus: step.status,
                                })
                              }
                            >
                              {step.label}
                            </Button>
                          ))}
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            aria-label={`Reply to buyer for order ${order.id}`}
                            placeholder="Reply to buyer…"
                            value={draft}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            className="flex-1 rounded-xl border border-charcoal/20 bg-ivory px-3 py-1.5 text-xs text-charcoal"
                          />
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={!draft.trim() || replyMutation.isPending}
                            onClick={() => replyMutation.mutate({ orderId: order.id, body: draft })}
                          >
                            <Send className="h-3.5 w-3.5" aria-hidden="true" />
                            Reply
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </TabsContent>

          <TabsContent value="gifts" className="space-y-3">
            {orders.filter((o) => o.gift.isGift).length === 0 ? (
              <Card>
                <CardContent className="py-6 text-center text-sm text-charcoal-muted">
                  No gift orders yet.
                </CardContent>
              </Card>
            ) : (
              orders
                .filter((o) => o.gift.isGift)
                .map((order) => (
                  <Card key={`gift-${order.id}`} className="bg-muted-pink/25">
                    <CardHeader>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <CardTitle className="text-base">{order.listingTitle}</CardTitle>
                        <div className="flex gap-1.5">
                          <Badge variant="rose">Gift Order</Badge>
                          <Badge variant="lavender">Hide Price Ready</Badge>
                        </div>
                      </div>
                      <CardDescription>
                        Order {order.id} · Recipient: {order.gift.recipientName || '—'} · Wrap fee:{' '}
                        {formatMoneyINR(order.gift.giftWrapFee)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 text-xs text-charcoal">
                      <p>
                        <strong>Gift message:</strong> {order.gift.message || '(None)'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="secondary" onClick={() => window.print()}>
                          Print Price-Free Packing Slip
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!canRoleTransitionOrder(order.status, 'in_progress', 'seller')}
                          onClick={() =>
                            transitionMutation.mutate({
                              orderId: order.id,
                              nextStatus: 'in_progress',
                            })
                          }
                        >
                          Mark Packaging In Progress
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
            )}
          </TabsContent>

          <TabsContent value="products" className="space-y-3">
            {listings.map((listing) => (
              <Card key={listing.id}>
                <CardContent className="flex items-center justify-between gap-3 pt-5">
                  <div>
                    <p className="text-sm font-semibold text-charcoal">{listing.title}</p>
                    <p className="text-xs text-charcoal-muted">
                      {formatMoneyINR(listing.price)} · Stock: {listing.stock} ·{' '}
                      {listing.sellerName}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={listing.active ? 'secondary' : 'outline'}
                    disabled={toggleMutation.isPending}
                    onClick={() => toggleMutation.mutate(listing.id)}
                  >
                    {listing.active ? 'Active' : 'Paused'}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>Store Settings</CardTitle>
                <CardDescription>
                  Storefront profile, shipping lead time, and gift wrap policies persist in DynamoDB
                  once deployed.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-charcoal-muted">
                Backend ownership guard verified via <code>sellerAuthz.ts</code> unit tests: sellers
                may only edit their own storefront and products, and cannot self-approve into the{' '}
                <code>seller</code> Cognito group.
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
